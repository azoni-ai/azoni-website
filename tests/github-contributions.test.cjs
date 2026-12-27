const test = require('node:test');
const assert = require('node:assert/strict');
const { DAILY_DAYS, getContributionRanges, buildContributionStats, getDailyRange, buildDailyContributions } = require('../netlify/functions/lib/github-contributions');

const NOW = new Date('2026-10-16T18:00:00Z');
const metrics = ['today', 'last7Days', 'last30Days', 'thisMonth', 'thisYear'];
function calendar(from, to, count = 1) {
  const contributionDays = [];
  for (let date = Date.parse(`${from}T00:00:00Z`); date <= Date.parse(`${to}T00:00:00Z`); date += 86400000) {
    contributionDays.push({ date: new Date(date).toISOString().slice(0, 10), contributionCount: count });
  }
  return { weeks: [{ contributionDays }] };
}
function assertUnavailable(result) {
  assert.equal(result.totalsAvailable, false);
  for (const key of metrics) assert.equal(result[key], null, key);
}

test('calendar totals cover the full year independently of a 300-commit feed cap', () => {
  const result = buildContributionStats([calendar('2026-01-01', '2026-10-16', 25)], NOW);
  assert.equal(result.totalsAvailable, true);
  assert.deepEqual(metrics.map(key => result[key]), [25, 175, 750, 400, 7225]);
  assert.equal(result.metric, 'contributions');
  assert.equal(result.statsDate, '2026-10-16');
  assert.equal(result.statsYear, 2026);
});

test('January rolling windows include the previous year without adding it to month or year totals', () => {
  const now = new Date('2027-01-01T20:00:00Z');
  const result = buildContributionStats([
    calendar('2026-12-03', '2026-12-31', 2), calendar('2027-01-01', '2027-01-01', 2),
  ], now);
  assert.deepEqual(metrics.map(key => result[key]), [2, 14, 60, 2, 2]);
  assertUnavailable(buildContributionStats([calendar('2027-01-01', '2027-01-01', 2)], now));
});

test('reporting date and query year remain Pacific when UTC has entered a new year', () => {
  const result = getContributionRanges(new Date('2027-01-01T04:00:00Z'));
  assert.equal(result.statsDate, '2026-12-31');
  assert.equal(result.statsYear, 2026);
  assert.deepEqual(result.ranges, [{
    name: 'year', from: '2026-01-01T00:00:00.000Z', to: '2026-12-31T23:59:59.999Z',
  }]);
  const leapYear = getContributionRanges(new Date('2025-01-01T04:00:00Z'));
  assert.equal(leapYear.statsYear, 2024);
  assert.ok(Date.parse(leapYear.ranges[0].to) < Date.parse('2025-01-01T00:00:00Z'));
});

test('January query requests only the previous days needed for a complete 30-day window', () => {
  const result = getContributionRanges(new Date('2027-01-01T20:00:00Z'));
  assert.deepEqual(result.ranges, [
    { name: 'year', from: '2027-01-01T00:00:00.000Z', to: '2027-01-01T20:00:00.000Z' },
    { name: 'previous', from: '2026-12-03T00:00:00.000Z', to: '2026-12-31T23:59:59.999Z' },
  ]);
  assert.equal(getContributionRanges(new Date('2027-01-29T20:00:00Z')).ranges.length, 2);
  assert.equal(getContributionRanges(new Date('2027-01-30T20:00:00Z')).ranges.length, 1);
});

for (const [day, instant] of [
  ['2026-03-08', '2026-03-08T10:30:00Z'],
  ['2026-11-01', '2026-11-01T09:30:00Z'],
  ['2024-03-01', '2024-03-01T20:00:00Z'],
]) {
  test(`inclusive 7/30-day windows survive DST and leap-day boundaries: ${day}`, () => {
    const result = buildContributionStats([calendar(`${day.slice(0, 4)}-01-01`, day)], new Date(instant));
    assert.equal(result.totalsAvailable, true);
    assert.equal(result.today, 1);
    assert.equal(result.last7Days, 7);
    assert.equal(result.last30Days, 30);
    if (day === '2024-03-01') assert.equal(result.thisYear, 61);
  });
}

test('complete zero activity is valid while missing calendars or days are unavailable', () => {
  const zero = buildContributionStats([calendar('2026-01-01', '2026-10-16', 0)], NOW);
  assert.equal(zero.totalsAvailable, true);
  assert.deepEqual(metrics.map(key => zero[key]), [0, 0, 0, 0, 0]);
  for (const calendars of [[], [null], [{ weeks: [] }], [calendar('2026-01-02', '2026-10-16')]]) {
    assertUnavailable(buildContributionStats(calendars, NOW));
  }
  const missingInteriorDay = calendar('2026-01-01', '2026-10-16');
  missingInteriorDay.weeks[0].contributionDays.splice(100, 1);
  assertUnavailable(buildContributionStats([missingInteriorDay], NOW));
});

test('overlapping identical dates are deduplicated but conflicting counts fail closed', () => {
  const full = calendar('2026-01-01', '2026-10-16');
  assert.equal(buildContributionStats([full, calendar('2026-10-10', '2026-10-16')], NOW).thisYear, 289);
  assertUnavailable(buildContributionStats([full, calendar('2026-10-10', '2026-10-16', 2)], NOW));
});

test('invalid date keys and counts cannot inflate otherwise complete calendar totals', () => {
  for (const invalid of [
    { date: '2026-02-30', contributionCount: 1000 },
    { date: '2026-02-02T00:00:00Z', contributionCount: 1 },
    { date: '2026-02-02', contributionCount: -1 },
    { date: '2026-02-02', contributionCount: 1.5 },
    { date: '2026-02-02', contributionCount: '2' },
    { date: '2026-02-02', contributionCount: Number.NaN },
  ]) {
    const full = calendar('2026-01-01', '2026-10-16');
    full.weeks[0].contributionDays.push(invalid);
    assertUnavailable(buildContributionStats([full], NOW));
  }
});

test('calendar padding and future dates do not increase the requested reporting totals', () => {
  const result = buildContributionStats([
    calendar('2025-12-28', '2025-12-31', 100), calendar('2026-01-01', '2026-10-16'),
    calendar('2026-10-17', '2026-10-20', 100),
  ], NOW);
  assert.deepEqual(metrics.map(key => result[key]), [1, 7, 30, 16, 289]);
});

test('the daily series is a full trailing year, oldest first, even in early January', () => {
  const now = new Date('2027-01-02T20:00:00Z');
  const range = getDailyRange(now);
  assert.equal(range.from, '2026-01-03T00:00:00.000Z');
  assert.ok(Date.parse(range.to) - Date.parse(range.from) < 365 * 86400000);
  const source = calendar('2026-01-03', '2027-01-03', 3);
  source.weeks[0].contributionDays.find(day => day.date === '2027-01-02').contributionCount = 9;
  const daily = buildDailyContributions(source, now);
  assert.equal(daily.from, '2026-01-03');
  assert.equal(daily.counts.length, DAILY_DAYS);
  assert.equal(daily.counts.at(-1), 9);
  assert.equal(daily.counts[0], 3);
});

// GitHub's rule, seen on December 26, 2026: it reads the range as UTC dates,
// sends at most one year, and leaves out the oldest days.
function githubCalendar({ from, to }) {
  const last = to.slice(0, 10);
  const oldest = new Date(`${last}T00:00:00Z`);
  oldest.setUTCFullYear(oldest.getUTCFullYear() - 1);
  oldest.setUTCDate(oldest.getUTCDate() + 1);
  const first = [from.slice(0, 10), oldest.toISOString().slice(0, 10)].sort().at(-1);
  return calendar(first, last);
}

for (const [name, midnight] of [
  ['winter', '2026-12-26T08:00:00Z'], ['summer', '2026-07-10T07:00:00Z'],
  ['the last day of the year', '2026-12-31T08:00:00Z'], ['the leap day', '2028-02-29T08:00:00Z'],
  ['clocks go forward', '2027-03-14T08:00:00Z'], ['clocks go back', '2027-11-07T07:00:00Z'],
]) {
  test(`the daily series is complete at every hour of the day in Seattle: ${name}`, () => {
    const day = getContributionRanges(new Date(midnight)).statsDate;
    for (let half = 0; half < 50; half += 1) {
      const now = new Date(Date.parse(midnight) + half * 1800000);
      const { statsDate } = getContributionRanges(now);
      if (statsDate !== day) { assert.ok(half >= 46, 'the day ended early'); break; }
      const range = getDailyRange(now);
      assert.ok(Date.parse(range.to) <= now.getTime(), 'the range ends in the future');
      const daily = buildDailyContributions(githubCalendar(range), now);
      assert.equal(daily?.counts.length, DAILY_DAYS, now.toISOString());
    }
  });
}

test('a partial or invalid daily calendar is withheld, not drawn as quiet days', () => {
  assert.equal(buildDailyContributions(null, NOW), null);
  assert.equal(buildDailyContributions(calendar('2026-01-01', '2026-10-16'), NOW), null);
  assert.equal(buildDailyContributions(calendar('2025-10-01', '2026-10-16', -1), NOW), null);
});
