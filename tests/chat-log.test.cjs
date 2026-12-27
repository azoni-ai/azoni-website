// The chat-log function: what it keeps, what it refuses, and its limits.
// Firebase is stubbed; no real data or network is involved.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const FN = path.join(__dirname, '../netlify/functions');

function load() {
  const warnings = [];
  const writes = [];
  const firestore = () => ({
    collection: (name) => ({
      add: async (doc) => {
        // Firestore refuses undefined values, so a row must never carry one.
        for (const [key, value] of Object.entries(doc)) {
          if (value === undefined) throw new Error(`undefined field: ${key}`);
        }
        // The row is built inside the vm sandbox; copy it into this realm so
        // deepStrictEqual compares values, not the sandbox's Object prototype.
        writes.push({ collection: name, doc: JSON.parse(JSON.stringify(doc)) });
        return { id: 'x' };
      },
    }),
  });
  firestore.FieldValue = { serverTimestamp: () => 'SERVER_TIME' };
  const ownerAuth = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(FN, 'owner-auth-util.js'), 'utf8'), { module: ownerAuth, exports: ownerAuth.exports, require, process, Date, Map });
  const mod = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(FN, 'chat-log.js'), 'utf8'), {
    module: mod, exports: mod.exports, JSON, Date, Map, Number, Array,
    process: { env: {} },
    console: { error() {}, warn: (...args) => warnings.push(args.join(' ')) },
    require: (name) => {
      if (name === 'firebase-admin') return { apps: [{}], firestore };
      if (name === './owner-auth-util') return ownerAuth.exports;
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return { handler: mod.exports.handler, writes, warnings };
}

const turn = (overrides = {}) => ({
  sessionId: 'session_1765843200000_abc1234',
  linkedSessionId: null,
  journeyId: 'j_1765843200000_def5678',
  turnId: 't_1765843200000_gh1234',
  userMessage: 'Can you help with our project?',
  assistantMessage: 'Yes. Here is how that could work.',
  mode: 'professional',
  model: 'openai/gpt-5-mini',
  modelName: 'GPT-5 mini',
  usage: { prompt_tokens: 900, completion_tokens: 120, total_tokens: 1020 },
  rag: { enabled: true, intent: 'consulting', chunksUsed: 3 },
  fitness: null,
  latencyMs: 2412.6,
  streamed: true,
  partial: false,
  ...overrides,
});

const post = (body, { ip = '192.0.2.40', type = 'application/json' } = {}) => ({
  httpMethod: 'POST',
  headers: { 'x-nf-client-connection-ip': ip, 'content-type': type },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

test('a turn is stored with the fields the admin tabs read and the server time', async () => {
  const { handler, writes } = load();
  const res = await handler(post(turn()));
  assert.equal(res.statusCode, 200);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].collection, 'chatLogs');
  assert.deepEqual(writes[0].doc, {
    sessionId: 'session_1765843200000_abc1234', linkedSessionId: null, journeyId: 'j_1765843200000_def5678',
    turnId: 't_1765843200000_gh1234', userMessage: 'Can you help with our project?',
    assistantMessage: 'Yes. Here is how that could work.', mode: 'professional', model: 'openai/gpt-5-mini',
    modelName: 'GPT-5 mini', usage: { prompt_tokens: 900, completion_tokens: 120, total_tokens: 1020 },
    rag: { enabled: true, intent: 'consulting', chunksUsed: 3 }, fitness: null, latencyMs: 2413,
    streamed: true, partial: false, timestamp: 'SERVER_TIME',
  });
});

test('fields are trimmed and anything unexpected is dropped', async () => {
  const { handler, writes } = load();
  await handler(post(turn({
    userMessage: 'u'.repeat(20000),
    assistantMessage: 42,
    mode: 'm'.repeat(80),
    linkedSessionId: 'home_1765843200000_zz99zz9',
    turnId: 'not an id!',
    rag: { blob: 'r'.repeat(30000) },
    usage: ['not', 'an', 'object'],
    latencyMs: -5,
    streamed: 'yes',
    timestamp: 'year 3000',
    approved: true,
    extra: 'x'.repeat(1000),
  })));
  const row = writes[0].doc;
  assert.equal(row.userMessage.length, 15000);
  assert.equal(row.assistantMessage, '');
  assert.equal(row.mode.length, 40);
  assert.equal(row.linkedSessionId, 'home_1765843200000_zz99zz9');
  assert.equal(row.turnId, null);
  assert.deepEqual(row.rag, { omitted: true, chars: JSON.stringify({ blob: 'r'.repeat(30000) }).length });
  assert.equal(row.usage, null);
  assert.equal(row.latencyMs, null);
  assert.equal(row.streamed, false);
  assert.equal(row.timestamp, 'SERVER_TIME', 'the caller cannot choose the time');
  assert.equal('approved' in row || 'extra' in row, false);
});

test('requests that are not a JSON turn are refused and write nothing', async () => {
  const { handler, writes } = load();
  assert.equal((await handler({ httpMethod: 'GET', headers: {} })).statusCode, 405);
  assert.equal((await handler(post(turn(), { type: 'text/plain' }))).statusCode, 415);
  assert.equal((await handler(post('{not json'))).statusCode, 400);
  assert.equal((await handler(post('[1,2]'))).statusCode, 400);
  assert.equal((await handler(post(turn({ sessionId: undefined })))).statusCode, 400);
  assert.equal((await handler(post(turn({ sessionId: 'has spaces' })))).statusCode, 400);
  assert.equal((await handler(post(turn({ userMessage: 'x'.repeat(130000) })))).statusCode, 413);
  assert.equal(writes.length, 0);
});

test('a row refused for its sessionId leaves a line in the function log', async () => {
  const { handler, warnings } = load();
  assert.equal((await handler(post(turn({ sessionId: 'has spaces' })))).statusCode, 400);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /sessionId/);
});

test('refused rows count toward the cap, so their log lines stop there', async () => {
  const { handler, warnings, writes } = load();
  const codes = [];
  for (let i = 0; i < 70; i += 1) codes.push((await handler(post({}, { ip: '192.0.2.43' }))).statusCode);
  assert.equal(codes.filter((code) => code === 400).length, 60);
  assert.deepEqual(codes.slice(60), Array(10).fill(429));
  assert.equal(warnings.length, 60);
  assert.equal(writes.length, 0);
});

test('usage keeps only plain counts, names and costs', async () => {
  const { handler, writes } = load();
  await handler(post(turn({
    usage: {
      prompt_tokens: { boom: 1 }, completion_tokens: 12, total_tokens: '30',
      totalCost: { toString: 'x' }, inputCost: '0.000010', outputCost: 0.00002,
      model: 'openai/gpt-5-mini', modelName: { a: 1 }, provider: 'OpenAI',
      prompt_tokens_details: { cached_tokens: 0 }, extra: 'x'.repeat(5000),
    },
  })));
  assert.deepEqual(writes[0].doc.usage, {
    completion_tokens: 12, model: 'openai/gpt-5-mini', provider: 'OpenAI', inputCost: '0.000010', outputCost: '0.000020',
  });
  await handler(post(turn({ usage: { totalCost: 'free', model: '' } })));
  assert.equal(writes[1].doc.usage, null, 'nothing usable is stored as null');
});

test('ids named after built-in object properties are refused', async () => {
  const { handler, writes } = load();
  for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    assert.equal((await handler(post(turn({ sessionId: name })))).statusCode, 400, name);
  }
  await handler(post(turn({ journeyId: 'constructor', turnId: '__proto__', linkedSessionId: 'valueOf' })));
  assert.equal(writes.length, 1);
  assert.equal(writes[0].doc.journeyId, null);
  assert.equal(writes[0].doc.turnId, null);
  assert.equal(writes[0].doc.linkedSessionId, null);
});

test("the ids the site's own generator makes are kept", async () => {
  // src/utils/chatSession.js is what the chat page and the chat button's window use.
  const store = new Map();
  globalThis.sessionStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
  try {
    const session = await import(pathToFileURL(path.join(__dirname, '../src/utils/chatSession.js')).href);
    const ids = {
      sessionId: session.getChatSessionId(),
      journeyId: session.getJourneyId(),
      // The window's own ids until December 2026; tabs from before then still send them.
      linkedSessionId: 'home_1764547200000_a1b2c3d',
    };
    const { handler, writes } = load();
    assert.equal((await handler(post(turn(ids)))).statusCode, 200);
    for (const [key, value] of Object.entries(ids)) assert.equal(writes[0].doc[key], value, key);
  } finally {
    delete globalThis.sessionStorage;
  }
});

test('one address can log 60 turns in the window', async () => {
  const { handler, writes } = load();
  const codes = [];
  for (let i = 0; i < 62; i += 1) codes.push((await handler(post(turn(), { ip: '192.0.2.41' }))).statusCode);
  assert.equal(codes.filter((code) => code === 200).length, 60);
  assert.deepEqual(codes.slice(60), [429, 429]);
  assert.equal((await handler(post(turn(), { ip: '192.0.2.42' }))).statusCode, 200, 'other addresses are unaffected');
  assert.equal(writes.length, 61);
});
