// Owner checks, webhook secrets and the visit log, run against the real
// function files with Firebase and the network stubbed out. No real data,
// secrets or network are involved.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const FN = path.join(__dirname, '../netlify/functions');
const source = (name) => fs.readFileSync(path.join(FN, name), 'utf8');

// A fresh copy of owner-auth-util per loaded function, so failure counts
// never carry over from one test to the next. It sees the same environment
// as the function that loads it (tokenOk reads BOARD_ADMIN_PASSWORD there).
function freshOwnerAuth(env = {}) {
  const mod = { exports: {} };
  vm.runInNewContext(source('owner-auth-util.js'), { module: mod, exports: mod.exports, require, process: { env }, Date, Map });
  return mod.exports;
}

// A Firestore stand-in that records writes and answers the reads these functions make from
// `stored` ({ collection: [row, ...] }), or with empty results.
function fakeAdmin(stored = {}) {
  const writes = [];
  const query = (rows) => ({
    where: (field, op, value) => query(rows.filter((row) => typeof row[field] === typeof value && (op === '>=' ? row[field] >= value : row[field] < value))),
    orderBy: (field, direction) => query([...rows].sort((a, b) => (a[field] < b[field] ? -1 : 1) * (direction === 'desc' ? -1 : 1))),
    limit: (count) => query(rows.slice(0, count)),
    get: async () => ({ docs: rows.map((row) => ({ id: row.id, data: () => row })) }),
  });
  const firestore = () => ({
    collection: (name) => ({
      ...query(stored[name] || []),
      add: async (doc) => { writes.push({ collection: name, doc }); return { id: `doc-${writes.length}` }; },
      doc: () => ({ get: async () => ({ exists: false }) }),
    }),
  });
  firestore.Timestamp = { now: () => ({ toMillis: () => 0 }), fromMillis: (ms) => ({ ms }) };
  firestore.FieldValue = { serverTimestamp: () => 'SERVER_TIME' };
  return { writes, admin: { apps: [{}], firestore, initializeApp() {}, credential: { cert: () => ({}) } } };
}

function load(file, { env = {}, extra = {}, fetch, stored } = {}) {
  const { writes, admin } = fakeAdmin(stored);
  const fetches = [];
  const warnings = [];
  const mod = { exports: {} };
  vm.runInNewContext(source(file), {
    module: mod, exports: mod.exports, Buffer, JSON, Date, Map, Set, Promise, AbortSignal,
    process: { env },
    console: { log() {}, error() {}, warn: (...args) => warnings.push(args.join(' ')) },
    fetch: fetch || (async (url, init) => { fetches.push({ url, init }); return { ok: true, json: async () => ({}) }; }),
    require: (name) => {
      if (name === 'firebase-admin') return admin;
      if (name === './owner-auth-util') return freshOwnerAuth(env);
      if (name === 'crypto') return require('node:crypto');
      if (name in extra) return extra[name];
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { handler: mod.exports.handler, writes, fetches, warnings };
}

const post = (body, { ip = '192.0.2.10', headers = {} } = {}) => ({
  httpMethod: 'POST',
  headers: { 'x-nf-client-connection-ip': ip, 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

// ---------------------------------------------------------------- owner-auth-util

const at = (ip) => ({ headers: { 'x-nf-client-connection-ip': ip } });
// checkOwner's result as one comparable value: 'ok', 401 or 429.
const outcome = (result) => (result.ok ? 'ok' : result.status);

test('secretMatches fails closed and compares exactly', () => {
  const { secretMatches } = freshOwnerAuth();
  assert.equal(secretMatches('abc', 'abc'), true);
  assert.equal(secretMatches('abd', 'abc'), false);
  assert.equal(secretMatches('abcd', 'abc'), false);
  assert.equal(secretMatches(undefined, undefined), false, 'an unset secret matches nothing, not even a missing one');
  assert.equal(secretMatches('undefined', undefined), false, 'nor the text "undefined"');
  assert.equal(secretMatches('null', null), false);
  assert.equal(secretMatches('', ''), false);
  assert.equal(secretMatches('abc', ''), false);
  assert.equal(secretMatches(123, '123'), false, 'only strings are compared');
});

test('checkOwner refuses an address after 10 failures, before comparing, even with the right password', () => {
  const { checkOwner } = freshOwnerAuth();
  const event = at('192.0.2.20');
  const other = at('192.0.2.21');
  assert.equal(outcome(checkOwner(event, 'right', 'right')), 'ok');
  for (let i = 0; i < 10; i += 1) assert.equal(outcome(checkOwner(event, `guess-${i}`, 'right')), 401);
  assert.equal(outcome(checkOwner(event, 'right', 'right')), 429);
  assert.equal(outcome(checkOwner(event, 'guess', 'right')), 429);
  assert.equal(outcome(checkOwner(other, 'right', 'right')), 'ok', 'other addresses are unaffected');
  assert.equal(outcome(checkOwner(other, 'right', undefined)), 401, 'an unset password admits no one');
  assert.equal(outcome(checkOwner(other, 'undefined', undefined)), 401, 'not even with the text "undefined"');
});

test('a wrong password repeated from one address counts once, so a stale tab cannot lock the owner out', () => {
  const { checkOwner } = freshOwnerAuth();
  const event = at('192.0.2.22');
  for (let i = 0; i < 30; i += 1) assert.equal(outcome(checkOwner(event, 'old-password', 'new-password')), 401);
  for (let i = 0; i < 30; i += 1) assert.equal(outcome(checkOwner(event, '', 'new-password')), 401);
  assert.equal(outcome(checkOwner(event, 'new-password', 'new-password')), 'ok');
  for (let i = 0; i < 8; i += 1) checkOwner(event, `guess-${i}`, 'new-password');
  assert.equal(outcome(checkOwner(event, 'new-password', 'new-password')), 429,
    'the old password, the empty one and 8 new guesses make 10 different failures');
});

test('recordFailure without a value counts every call, as before', () => {
  const { recordFailure, throttled } = freshOwnerAuth();
  for (let i = 0; i < 9; i += 1) recordFailure('192.0.2.23');
  assert.equal(throttled('192.0.2.23'), false);
  recordFailure('192.0.2.23');
  assert.equal(throttled('192.0.2.23'), true);
});

test('rateKey counts an IPv6 /64 as one address and keeps IPv4 as it is', () => {
  const { rateKey } = freshOwnerAuth();
  const key = (ip) => rateKey(at(ip));
  assert.equal(key('203.0.113.9'), '203.0.113.9');
  assert.equal(key('::ffff:203.0.113.9'), '203.0.113.9');
  assert.equal(key('2600:1f1c:446:4900::258'), '2600:1f1c:446:4900::/64');
  assert.equal(key('2600:1F1C:0446:4900:0:0:0:259'), '2600:1f1c:446:4900::/64');
  assert.equal(key('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(key('2001:db8:0:1::1'), '2001:db8:0:1::/64');
  assert.equal(key('fe80::1%eth0'), 'fe80:0:0:0::/64');
  assert.equal(key('1:2:3::5:6:1.2.3.4'), '1:2:3:0::/64');
  // IPv6 forms that carry an IPv4 address count per address, not per /64.
  for (const ip of ['64:ff9b::203.0.113.9', '0:0:0:0:0:ffff:203.0.113.9', '::ffff:cb00:7109', '::203.0.113.9', '::1']) {
    assert.equal(key(ip), ip, ip);
  }
  assert.notEqual(key('::ffff:cb00:7109'), key('::ffff:cb00:710a'));
  assert.equal(key('not:an:address'), 'not:an:address');
  assert.equal(key('1::2::3'), '1::2::3');
  assert.equal(rateKey({ headers: { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' } }), '198.51.100.7');
  assert.equal(rateKey({ headers: {} }), 'unknown');
  assert.equal(rateKey({}), 'unknown');
});

test('the failure limit counts a whole IPv6 /64 as one address', () => {
  const { checkOwner } = freshOwnerAuth();
  for (let i = 0; i < 10; i += 1) checkOwner(at(`2001:db8:1:2::${i + 1}`), `guess-${i}`, 'right');
  assert.equal(outcome(checkOwner(at('2001:db8:1:2:aaaa:bbbb:cccc:dddd'), 'right', 'right')), 429);
  assert.equal(outcome(checkOwner(at('2001:db8:1:3::1'), 'right', 'right')), 'ok', 'the next /64 is unaffected');
});

// ---------------------------------------------------------------- admin-data

test('admin-data limits guesses on every action, not only sign-in', async () => {
  const env = { RAG_ADMIN_KEY: 'owner-key', FIREBASE_PROJECT_ID: 'p', FIREBASE_CLIENT_EMAIL: 'e', FIREBASE_PRIVATE_KEY: 'k' };
  const { handler } = load('admin-data.js', { env });
  const asOwner = (token, body, ip) => handler(post(body, { ip, headers: { authorization: `Bearer ${token}` } }));

  assert.equal((await asOwner('owner-key', { action: 'list-chat-logs' }, '192.0.2.30')).statusCode, 200);
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await asOwner(`guess-${i}`, { action: 'list-chat-logs' }, '192.0.2.31')).statusCode, 401);
  }
  assert.equal((await asOwner('owner-key', { action: 'list-chat-logs' }, '192.0.2.31')).statusCode, 429);

  assert.equal((await handler(post({ action: 'auth', password: 'owner-key' }, { ip: '192.0.2.32' }))).statusCode, 200);
  assert.equal((await handler(post({ action: 'auth', password: 'nope' }, { ip: '192.0.2.32' }))).statusCode, 401);
  assert.equal((await handler(post({ action: 'auth', password: 'owner-key' }, { ip: '192.0.2.31' }))).statusCode, 429,
    'sign-in shares the limit with the other actions');
});

test('the chat list shows visitors\' conversations even when a test run fills the newest rows', async () => {
  const env = { RAG_ADMIN_KEY: 'owner-key', FIREBASE_PROJECT_ID: 'p', FIREBASE_CLIENT_EMAIL: 'e', FIREBASE_PRIVATE_KEY: 'k' };
  const at = (minute) => ({ valueOf: () => minute, toDate: () => new Date(Date.UTC(2026, 11, 1, 0, minute)) });
  const row = (id, sessionId, minute) => ({ id, sessionId, timestamp: at(minute), userMessage: id });
  const visitors = [row('home-page', 'home_1764547200000_a', 1), row('chat-page', 'session_1764547260000_b', 2), row('unnamed', 'server_1764547320000', 3)];
  const tests = Array.from({ length: 600 }, (_, i) => row(`test-${i}`, `probe_run_${i}`, 10 + i));
  const list = async (rows, limit) => {
    const { handler, warnings } = load('admin-data.js', { env, stored: { chatLogs: rows } });
    const res = await handler(post({ action: 'list-chat-logs', limit }, { headers: { authorization: 'Bearer owner-key' } }));
    assert.equal(res.statusCode, 200);
    return { ids: JSON.parse(res.body).logs.map((log) => log.id), logs: JSON.parse(res.body).logs, warnings };
  };

  const filled = await list([...visitors, ...tests], 500);
  assert.deepEqual(filled.ids, ['unnamed', 'chat-page', 'home-page'], 'newest first, without the test runs');
  assert.equal(filled.logs[0].timestamp, '2026-12-01T00:03:00.000Z');
  // A session named some other way still shows while it is among the newest, and nothing shows twice.
  assert.deepEqual((await list([...visitors, row('other', 'old-widget', 4)], 500)).ids, ['other', 'unnamed', 'chat-page', 'home-page']);
  assert.deepEqual((await list(visitors, 2)).ids, ['unnamed', 'chat-page']);
});

// Each function maps checkOwner's result itself, so drive every one of them:
// after 10 different wrong passwords from one address, the right password and
// another guess both get 429 there; a tab repeating one old password, any
// number of times, never blocks the owner.
async function ownerLimitHolds(name, send) {
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await send(`guess-${i}`, '192.0.2.60')).statusCode, 401, `${name}: guess ${i}`);
  }
  assert.equal((await send('owner-key', '192.0.2.60')).statusCode, 429, `${name}: right password after 10 guesses`);
  assert.equal((await send('guess-x', '192.0.2.60')).statusCode, 429, `${name}: another guess after 10`);
  for (let i = 0; i < 15; i += 1) {
    assert.equal((await send('old-key', '192.0.2.61')).statusCode, 401, `${name}: stale tab request ${i}`);
  }
  const after = (await send('owner-key', '192.0.2.61')).statusCode;
  assert.ok(after !== 401 && after !== 429, `${name}: right password after a stale tab got ${after}`);
}

test('every owner-checked function holds the limit and lets the owner past a stale tab', async () => {
  const sites = await import(pathToFileURL(path.join(__dirname, '../src/data/sites.js')).href);
  const lib = (name) => require(`../netlify/functions/lib/${name}`);
  const bearer = (handler, body) => (token, ip) => handler(post(body, { ip, headers: { authorization: `Bearer ${token}` } }));
  const panelEnv = { RAG_ADMIN_KEY: 'owner-key', FIREBASE_PROJECT_ID: 'p', FIREBASE_CLIENT_EMAIL: 'e', FIREBASE_PRIVATE_KEY: 'k' };

  const adminData = load('admin-data.js', { env: panelEnv });
  await ownerLimitHolds('admin-data', bearer(adminData.handler, { action: 'list-chat-logs' }));

  const billing = load('billing-admin.js', {
    env: panelEnv,
    extra: {
      './lib/dor-validation': lib('dor-validation'),
      './lib/business-accounts-validation': lib('business-accounts-validation'),
      './lib/tax-workspace-validation': lib('tax-workspace-validation'),
    },
  });
  await ownerLimitHolds('billing-admin', bearer(billing.handler, { action: 'get' }));

  const aiTools = load('ai-tools-admin.js', { env: panelEnv, extra: { '../../src/data/aiToolsSeed': { AI_TOOLS_SEED: [] } } });
  await ownerLimitHolds('ai-tools-admin', bearer(aiTools.handler, { action: 'list' }));

  const meet = load('meet-admin.js', {
    env: panelEnv,
    extra: {
      './lib/meet-config': {},
      './lib/google-calendar': {},
      './lib/meet-settings': { db: null },
      './lib/meet-ics': { busyFromIcs: () => [], fetchFeed: async () => '' },
      './lib/meet-slots': { DAY: 86_400_000 },
    },
  });
  await ownerLimitHolds('meet-admin', bearer(meet.handler, { action: 'status' }));

  const boardEnv = { BOARD_ADMIN_PASSWORD: 'owner-key' };
  const board = load('board-admin.js', { env: boardEnv });
  await ownerLimitHolds('board-admin', (token, ip) => board.handler(post({ action: 'auth', token }, { ip })));

  const hub = load('hub-admin.js', { env: boardEnv, extra: { '../../src/data/sites': sites } });
  await ownerLimitHolds('hub-admin', (token, ip) => hub.handler(post({ action: 'auth', token }, { ip })));

  for (const { writes } of [adminData, billing, aiTools, meet, board, hub]) assert.equal(writes.length, 0);
});

// ---------------------------------------------------------------- webhooks

const embedStub = { './embed-util': { embedAndStore: async () => {} } };

test('log-agent-activity refuses every request when its secret is unset', async () => {
  const { handler, writes } = load('log-agent-activity.js', { env: {}, extra: embedStub });
  for (const body of [{ type: 't', title: 'x' }, { type: 't', title: 'x', secret: '' }, { type: 't', title: 'x', secret: 'anything' }]) {
    assert.equal((await handler(post(body))).statusCode, 401);
  }
  assert.equal(writes.length, 0);
});

test('log-agent-activity records events with the right secret and forwards none of them', async () => {
  const { handler, writes, fetches } = load('log-agent-activity.js', {
    env: { AGENT_WEBHOOK_SECRET: 'hook-secret', MOLTBOOK_ADMIN_KEY: 'set', URL: 'https://example.test' },
    extra: embedStub,
  });
  assert.equal((await handler(post({ type: 't', title: 'x', secret: 'wrong' }))).statusCode, 401);
  for (const body of [
    { type: 'blog_published', title: 'Any title', secret: 'hook-secret' },
    { type: 'error_logged', title: 'Critical', metadata: { severity: 'critical' }, secret: 'hook-secret' },
  ]) {
    assert.equal((await handler(post(body))).statusCode, 200);
  }
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(writes.length, 2);
  assert.deepEqual(fetches, [], 'no request leaves the function');
  assert.equal((await handler(post({ type: 't', title: 'x' }, { headers: { 'x-webhook-secret': 'hook-secret' } }))).statusCode, 200,
    'the header form of the secret still works');
});

test('log-error refuses every request when its secret is unset', async () => {
  const { handler, writes } = load('log-error.js', { env: {} });
  assert.equal((await handler(post({ source: 'chat', error: 'boom' }))).statusCode, 401);
  assert.equal(writes.length, 0);
  const ok = load('log-error.js', { env: { AGENT_WEBHOOK_SECRET: 'hook-secret' } });
  assert.equal((await ok.handler(post({ source: 'chat', error: 'boom', secret: 'hook-secret' }))).statusCode, 200);
  assert.equal(ok.writes.length, 1);
});

// ---------------------------------------------------------------- refresh=1

test('the public cache endpoints no longer read a refresh parameter', () => {
  for (const file of ['hub-summary.js', 'leaderboard.js', 'discord-bots.js', 'extensions.js']) {
    assert.doesNotMatch(source(file), /queryStringParameters\?\.refresh/, file);
  }
});

// ---------------------------------------------------------------- log-visit

async function loadVisit() {
  const sites = await import(pathToFileURL(path.join(__dirname, '../src/data/sites.js')).href);
  return { sites, ...load('log-visit.js', { extra: { '../../src/data/sites': sites } }) };
}

test('log-visit records only the registry sources, and an empty body as azoni.ai', async () => {
  const { sites, handler, writes } = await loadVisit();
  const keys = [...sites.BEACON_SITES, ...sites.LAUNCHPAD_SITES].map((site) => site.key);
  assert.ok(keys.includes('azoni') && keys.includes('fabstats'));
  for (const key of keys) await handler(post({ source: key }, { ip: `198.51.100.${keys.indexOf(key)}` }));
  await handler({ httpMethod: 'POST', headers: { 'x-nf-client-connection-ip': '198.51.100.200' } });
  await handler(post({ source: ' FabStats ' }, { ip: '198.51.100.201' }));
  assert.deepEqual(writes.map((w) => w.doc.source), [...keys, 'azoni', 'fabstats']);

  for (const bad of ['made-up-site', 'Foo Bar', 'x'.repeat(200), 42, { a: 1 }]) {
    const res = await handler(post({ source: bad }, { ip: '198.51.100.202' }));
    assert.equal(res.statusCode, 200, 'callers get the same quiet reply');
  }
  assert.equal(writes.length, keys.length + 2, 'nothing else was written');
});

test('log-visit stops recording an address after 120 visits in the window', async () => {
  const { handler, writes } = await loadVisit();
  for (let i = 0; i < 125; i += 1) await handler(post({ source: 'fabstats' }, { ip: '203.0.113.5' }));
  assert.equal(writes.length, 120);
  await handler(post({ source: 'fabstats' }, { ip: '203.0.113.6' }));
  assert.equal(writes.length, 121, 'other addresses are unaffected');
});

test('log-visit logs unknown sources, up to the cap, and not a missing one', async () => {
  const { handler, writes, warnings } = await loadVisit();
  await handler(post({ source: 'x'.repeat(100) }, { ip: '203.0.113.7' }));
  await handler(post({ source: { a: 1 } }, { ip: '203.0.113.7' }));
  assert.deepEqual(warnings, [`[log-visit] unknown source: "${'x'.repeat(40)}"`, '[log-visit] unknown source: object']);
  for (let i = 0; i < 130; i += 1) await handler(post({ source: 'made-up-site' }, { ip: '203.0.113.8' }));
  assert.equal(warnings.length, 2 + 120, 'the lines stop at the cap');
  await handler(post({ source: 'fabstats' }, { ip: '203.0.113.8' }));
  assert.equal(writes.length, 0, 'unknown sources count toward the cap too');
  await handler(post({}, { ip: '203.0.113.9' }));
  assert.equal(warnings.length, 122, 'a body without a source counts as azoni.ai, unlogged');
  assert.deepEqual(writes.map((w) => w.doc.source), ['azoni']);
});

test('log-visit counts a whole IPv6 /64 toward one cap', async () => {
  const { handler, writes } = await loadVisit();
  for (let i = 0; i < 130; i += 1) {
    await handler(post({ source: 'fabstats' }, { ip: `2001:db8:5:6::${(i + 1).toString(16)}` }));
  }
  assert.equal(writes.length, 120);
  await handler(post({ source: 'fabstats' }, { ip: '2001:db8:5:7::1' }));
  assert.equal(writes.length, 121, 'the next /64 is unaffected');
});
