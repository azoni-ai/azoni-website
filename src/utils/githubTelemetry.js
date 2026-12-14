import publicWritingPolicy from '../data/publicWritingPolicy.json';

export const GITHUB_STATS_SCOPE = 'github-contributions-with-public-feed';
export const PUBLIC_FEED_SCOPE = 'public-independent-sample';
export const GITHUB_STATS_URL = '/.netlify/functions/github-stats?scope=contributions-v2';

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

export const isContributionPayload = (data) => data?.statsScope === GITHUB_STATS_SCOPE
  && data.metric === 'contributions' && data.countsAreSample === false;

export function getContributionTiles(data) {
  const valid = isContributionPayload(data);
  const year = valid && Number.isInteger(data.statsYear) ? data.statsYear : null;
  return [
    { key: 'today', label: 'today' },
    { key: 'last7Days', label: 'past 7 days' },
    { key: 'thisMonth', label: 'this month' },
    { key: 'thisYear', label: year ? `in ${year}` : 'this year' },
  ].map((tile) => ({ ...tile, value: valid && data.totalsAvailable === true && isCount(data[tile.key]) ? data[tile.key] : null }));
}

// One count per day, oldest first, for the past year: { from: 'YYYY-MM-DD', counts }.
export function getDailyContributions(data) {
  if (!isContributionPayload(data)) return null;
  const { from, counts } = data.dailyContributions || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !Array.isArray(counts) || counts.length < 2 || !counts.every(isCount)) return null;
  return { from, counts };
}

export function getContributionDate(data) {
  if (!isContributionPayload(data) || !/^\d{4}-\d{2}-\d{2}$/.test(data.statsDate || '')) return null;
  const date = new Date(`${data.statsDate}T12:00:00Z`);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-US', {
    timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
  }) : null;
}

export function getCommitAttribution(data) {
  if (data?.feedScope !== PUBLIC_FEED_SCOPE || data.feedAvailable !== true) return null;
  const split = data.commitSplit;
  if (!split || !isCount(split.sampleSize) || split.sampleSize === 0) return null;
  // Older payloads called untagged commits "solo"; absence of a tag does not
  // establish whether an author used AI, so never present that interpretation.
  const untagged = split.untagged ?? split.solo;
  const segments = [
    { key: 'claude', label: 'Claude Code', value: split.claudeCode },
    { key: 'codex', label: 'Codex', value: split.codexCode },
    { key: 'both', label: 'Both', value: split.both ?? 0 },
    { key: 'solo', label: 'Untagged', value: untagged },
  ];
  if (segments.some(({ value }) => !isCount(value))) return null;
  if (segments.reduce((sum, { value }) => sum + value, 0) !== split.sampleSize) return null;
  return { sampleSize: split.sampleSize, segments };
}

// The policy says which repositories are public. Of those, the site lists only
// the repos of projects it still shows: this site, the tool server, FaB Stats,
// the Claude usage meter and Bench Only. The usage meter's commits appear once
// publicWritingPolicy.json lists its repository.
const PUBLIC_REPOSITORIES = new Set(publicWritingPolicy.publicRepositoryFullNames);
export const SHOWN_REPOSITORIES = new Set([
  'azoni-ai/azoni-website',
  'azoni/azoni-mcp',
  'azoni/fab-stats',
  'azoni/claude-usage-meter',
  'azoni/benchonly',
]);
export const isShownRepository = (fullName) => PUBLIC_REPOSITORIES.has(fullName) && SHOWN_REPOSITORIES.has(fullName);
// Commits whose messages match this pattern stay off the list.
export const HIDDEN_MESSAGE = /leak|secret|vulnerab|expos|security|password|credential|token|\bkeys?\b|permission|xss|csrf/i;
export const isShownCommit = (commit) => commit?.isPrivate === false
  && isShownRepository(`${commit.owner}/${commit.repo}`)
  && !HIDDEN_MESSAGE.test(String(commit.message || ''));

// The AI-tag split, counted from the commits the site lists. The payload's own
// split also covers repos the site leaves out.
export const commitSplitOf = (commits) => commits.reduce((split, commit) => {
  split[commit.claudeCode && commit.codexCode ? 'both' : commit.claudeCode ? 'claudeCode' : commit.codexCode ? 'codexCode' : 'untagged'] += 1;
  return split;
}, { sampleSize: commits.length, claudeCode: 0, codexCode: 0, both: 0, untagged: 0 });
