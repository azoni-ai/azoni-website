// /live links each listed commit to its page on GitHub. These checks show that
// the feed only carries commit links into repositories on the site's public
// list. Every repository outside that list here is a made-up name.
const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('../src/data/publicWritingPolicy.json');
const { buildPublicStats } = require('../netlify/functions/lib/public-github');
const { handler } = require('../netlify/functions/github-stats');

const LISTED = policy.publicRepositoryFullNames;
const UNLISTED = ['azoni/made-up-notes', 'azoni/made-up-tool', 'made-up-org/made-up-project'];
const sha = (number) => number.toString(16).padStart(40, '0');
const commit = (number, date, message = 'Public update') => ({
  oid: sha(number), message, committedDate: date, author: { user: { login: 'azoni' } },
});
const repository = (fullName, nodes) => {
  const [owner, name] = fullName.split('/');
  return {
    name, nameWithOwner: fullName, owner: { login: owner }, isPrivate: false, pushedAt: nodes[0]?.committedDate || null,
    defaultBranchRef: { name: 'main', target: { history: { nodes } } },
  };
};
const push = (fullName, number, date, message) => ({
  type: 'PushEvent', public: true, repo: { name: fullName }, created_at: date,
  payload: { ref: 'refs/heads/main', commits: [{ sha: sha(number), message }] },
});

// Each commit in the feed is in a listed repository, and its link is that
// commit's own page there.
const assertLinksStayListed = (recentCommits) => {
  for (const item of recentCommits) {
    const fullName = `${item.owner}/${item.repo}`;
    assert.ok(LISTED.includes(fullName), `${fullName} is on the public list`);
    assert.equal(item.isPrivate, false);
    assert.equal(item.url, `https://github.com/${fullName}/commit/${item.fullSha}`);
    assert.equal(item.repoUrl, `https://github.com/${fullName}`);
  }
};

test('made-up names are not on the public list', () => {
  for (const name of UNLISTED) assert.equal(LISTED.includes(name), false);
});

test('commits from repositories outside the public list never reach the feed, so they get no link', () => {
  const now = new Date('2026-10-16T18:00:00Z');
  const date = '2026-10-16T12:00:00Z';
  const repositories = [
    repository(LISTED[0], [commit(1, date, 'LISTED_HISTORY')]),
    ...UNLISTED.map((name, i) => repository(name, [commit(100 + i, date, `UNLISTED_HISTORY_${i}`)])),
  ];
  const events = [
    push(LISTED[0], 2, date, 'LISTED_PUSH'),
    ...UNLISTED.map((name, i) => push(name, 200 + i, date, `UNLISTED_PUSH_${i}`)),
  ];
  const stats = buildPublicStats({ repositories, events, now });
  assert.deepEqual(stats.recentCommits.map((item) => item.message).sort(), ['LISTED_HISTORY', 'LISTED_PUSH']);
  assertLinksStayListed(stats.recentCommits);
  const body = JSON.stringify(stats);
  for (const name of UNLISTED) assert.equal(body.includes(name), false, `${name} appears nowhere in the feed`);
  assert.doesNotMatch(body, /UNLISTED_/);
});

test('the endpoint asks GitHub only about listed repositories and drops anything else it is sent', async (t) => {
  const original = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-only-placeholder';
  const date = new Date(Date.now() - 60000).toISOString();
  const asked = [];
  t.mock.method(global, 'fetch', async (url, options) => {
    if (url.endsWith('/graphql')) {
      const query = JSON.parse(options.body).query;
      if (query.includes('contributionsCollection')) return { ok: true, json: async () => ({ data: { user: null } }) };
      for (const [, owner, name] of query.matchAll(/repository\(owner: "([^"]+)", name: "([^"]+)"\)/g)) asked.push(`${owner}/${name}`);
      // The answer carries the listed repository plus made-up ones it was not asked for.
      const data = { repo0: repository(LISTED[0], [commit(1, date, 'LISTED_HISTORY')]) };
      UNLISTED.forEach((name, i) => { data[`extra${i}`] = repository(name, [commit(100 + i, date, `UNLISTED_HISTORY_${i}`)]); });
      return { ok: true, json: async () => ({ data }) };
    }
    return { ok: true, json: async () => UNLISTED.map((name, i) => push(name, 200 + i, date, `UNLISTED_PUSH_${i}`)) };
  });
  try {
    const response = await handler({ httpMethod: 'GET' });
    assert.equal(response.statusCode, 200);
    assert.ok(asked.length > 0);
    for (const name of asked) assert.ok(LISTED.map((listed) => listed.toLowerCase()).includes(name), `${name} is on the public list`);
    const result = JSON.parse(response.body);
    assert.deepEqual(result.recentCommits.map((item) => item.message), ['LISTED_HISTORY']);
    assertLinksStayListed(result.recentCommits);
    for (const name of UNLISTED) assert.equal(response.body.includes(name), false, `${name} appears nowhere in the response`);
    assert.doesNotMatch(response.body, /UNLISTED_/);
  } finally {
    if (original === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = original;
  }
});
