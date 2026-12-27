const { PUBLIC_REPOSITORIES, HISTORY_PER_REPO, buildPublicStats } = require('./lib/public-github');
const { getContributionRanges, buildContributionStats, getDailyRange, buildDailyContributions } = require('./lib/github-contributions');

const STATS_SCOPE = 'github-contributions-with-public-feed';
const FEED_SCOPE = 'public-independent-sample';
const repositoryFields = 'name nameWithOwner isPrivate pushedAt owner { login } defaultBranchRef { name target { ... on Commit { history(first: ' + HISTORY_PER_REPO + ') { nodes { message committedDate oid author { name email user { login } } committer { name email user { login } } } } } } }';

exports.handler = async (event = {}) => {
  const headers = {
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json', 'Cache-Control': 'no-store',
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod && event.httpMethod !== 'GET') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { statusCode: 503, headers, body: JSON.stringify({ error: 'GitHub activity is temporarily unavailable' }) };
  const now = new Date();
  const { ranges } = getContributionRanges(now);
  // Counters query only the user's contribution calendar: never derive an
  // account-wide month/year total from a paginated recent-commit feed.
  const contributionFields = [...ranges, { name: 'daily', ...getDailyRange(now) }].map(range => range.name + ': contributionsCollection(from: ' + JSON.stringify(range.from) + ', to: ' + JSON.stringify(range.to) + ') { contributionCalendar { weeks { contributionDays { date contributionCount } } } }').join('\n');
  const aggregateQuery = 'query { user(login: "azoni") { ' + contributionFields + ' } }';
  // Detailed commits still come only from explicitly approved public projects.
  // No private repository names, messages, or URLs enter the response.
  const selections = [...PUBLIC_REPOSITORIES].filter(name => /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(name)).map((fullName, index) => {
    const [owner, name] = fullName.split('/');
    return 'repo' + index + ': repository(owner: ' + JSON.stringify(owner) + ', name: ' + JSON.stringify(name) + ') { ' + repositoryFields + ' }';
  });
  const ask = async (query, ms) => {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST', headers: { Authorization: 'bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }), signal: AbortSignal.timeout(ms),
    });
    // GitHub says no (401, 403, 429): asking again won't help.
    if (!response.ok) throw Object.assign(new Error('GitHub answered ' + response.status), { final: response.status < 500 });
    const result = await response.json();
    if (result.errors?.length || !result.data) throw Object.assign(new Error('GitHub query incomplete'), { final: result.errors?.some(({ type }) => type === 'RATE_LIMITED') });
    return result.data;
  };
  // Now and then GitHub drops a request. Ask once more if there is time left;
  // both tries together stay within eight seconds.
  const graph = async query => {
    const until = Date.now() + 8000;
    try {
      return await ask(query, 8000);
    } catch (error) {
      const left = until - Date.now();
      if (error.final || left < 2500) throw error;
      await new Promise(resolve => setTimeout(resolve, 300));
      return ask(query, left - 300);
    }
  };
  const getEvents = async () => {
    const response = await fetch('https://api.github.com/users/azoni/events/public?per_page=100', {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'azoni-website-public-github' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Public events unavailable');
    const result = await response.json();
    return Array.isArray(result) ? result : [];
  };
  const [aggregate, feed, events] = await Promise.allSettled([
    graph(aggregateQuery), selections.length ? graph('query { ' + selections.join('\n') + ' }') : Promise.resolve({}), getEvents(),
  ]);
  // The function's log says why numbers are missing. The answer never does.
  for (const [name, { reason }] of [['totals', aggregate], ['commits', feed]]) {
    if (reason) console.warn('github-stats, ' + name + ': ' + reason.message);
  }
  const calendars = aggregate.status === 'fulfilled'
    ? ranges.map(range => aggregate.value.user?.[range.name]?.contributionCalendar) : [];
  const totals = buildContributionStats(calendars, now);
  const dailyContributions = aggregate.status === 'fulfilled'
    ? buildDailyContributions(aggregate.value.user?.daily?.contributionCalendar, now) : null;
  const feedAvailable = feed.status === 'fulfilled';
  const sample = buildPublicStats({
    repositories: feedAvailable ? Object.values(feed.value).filter(Boolean) : [],
    events: events.status === 'fulfilled' ? events.value : [], now,
  });
  if (!totals.totalsAvailable && !feedAvailable) return {
    statusCode: 502, headers, body: JSON.stringify({ error: 'GitHub activity is temporarily unavailable' }),
  };
  // A complete answer is kept at the CDN for five minutes, so the home page
  // doesn't wait on GitHub for every visitor. Browsers still never store it.
  const complete = totals.totalsAvailable && feedAvailable && dailyContributions;
  const cached = complete ? { 'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } : {};
  return { statusCode: 200, headers: { ...headers, ...cached }, body: JSON.stringify({
    ...sample, ...totals, dailyContributions, statsScope: STATS_SCOPE, feedScope: FEED_SCOPE,
    countsAreSample: false, feedAvailable, updatedAt: now.toISOString(),
  }) };
};
