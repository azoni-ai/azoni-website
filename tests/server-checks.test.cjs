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
// never carry over from one test to the next.
function freshOwnerAuth() {
  const mod = { exports: {} };
  vm.runInNewContext(source('owner-auth-util.js'), { module: mod, exports: mod.exports, require, process, Date, Map });
  return mod.exports;
}

// A Firestore stand-in that records writes and answers the reads these
// functions make with empty results.
function fakeAdmin() {
  const writes = [];
  const query = { orderBy: () => query, limit: () => query, get: async () => ({ docs: [] }) };
  const firestore = () => ({
    collection: (name) => ({
      ...query,
      add: async (doc) => { writes.push({ collection: name, doc }); return { id: `doc-${writes.length}` }; },
      doc: () => ({ get: async () => ({ exists: false }) }),
    }),
  });
  firestore.Timestamp = { now: () => ({ toMillis: () => 0 }), fromMillis: (ms) => ({ ms }) };
  firestore.FieldValue = { serverTimestamp: () => 'SERVER_TIME' };
  return { writes, admin: { apps: [{}], firestore, initializeApp() {}, credential: { cert: () => ({}) } } };
}

function load(file, { env = {}, extra = {}, fetch } = {}) {
  const { writes, admin } = fakeAdmin();
  const fetches = [];
  const mod = { exports: {} };
  vm.runInNewContext(source(file), {
    module: mod, exports: mod.exports, Buffer, JSON, Date, Map, Set, Promise, AbortSignal,
    process: { env },
    console: { log() {}, error() {}, warn() {} },
    fetch: fetch || (async (url, init) => { fetches.push({ url, init }); return { ok: true, json: async () => ({}) }; }),
    require: (name) => {
      if (name === 'firebase-admin') return admin;
      if (name === './owner-auth-util') return freshOwnerAuth();
      if (name === 'crypto') return require('node:crypto');
      if (name in extra) return extra[name];
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { handler: mod.exports.handler, writes, fetches };
}

const post = (body, { ip = '192.0.2.10', headers = {} } = {}) => ({
  httpMethod: 'POST',
  headers: { 'x-nf-client-connection-ip': ip, 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

// ---------------------------------------------------------------- owner-auth-util

test('secretMatches fails closed and compares exactly', () => {
  const { secretMatches } = freshOwnerAuth();
  assert.equal(secretMatches('abc', 'abc'), true);
  assert.equal(secretMatches('abd', 'abc'), false);
  assert.equal(secretMatches('abcd', 'abc'), false);
  assert.equal(secretMatches(undefined, undefined), false, 'an unset secret matches nothing, not even a missing one');
  assert.equal(secretMatches('', ''), false);
  assert.equal(secretMatches('abc', ''), false);
  assert.equal(secretMatches(123, '123'), false, 'only strings are compared');
});

test('checkOwner refuses an IP after 10 failures, before comparing, even with the right password', () => {
  const { checkOwner } = freshOwnerAuth();
  const event = { headers: { 'x-nf-client-connection-ip': '192.0.2.20' } };
  const other = { headers: { 'x-nf-client-connection-ip': '192.0.2.21' } };
  assert.equal(checkOwner(event, 'right', 'right'), 'ok');
  for (let i = 0; i < 10; i += 1) assert.equal(checkOwner(event, `guess-${i}`, 'right'), 'denied');
  assert.equal(checkOwner(event, 'right', 'right'), 'throttled');
  assert.equal(checkOwner(event, 'guess', 'right'), 'throttled');
  assert.equal(checkOwner(other, 'right', 'right'), 'ok', 'other IPs are unaffected');
  assert.equal(checkOwner(other, 'right', undefined), 'denied', 'an unset password admits no one');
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

test('log-visit stops recording an IP after 120 visits in the window', async () => {
  const { handler, writes } = await loadVisit();
  for (let i = 0; i < 125; i += 1) await handler(post({ source: 'fabstats' }, { ip: '203.0.113.5' }));
  assert.equal(writes.length, 120);
  await handler(post({ source: 'fabstats' }, { ip: '203.0.113.6' }));
  assert.equal(writes.length, 121, 'other IPs are unaffected');
});
