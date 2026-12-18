const test = require('node:test');
const assert = require('node:assert/strict');

// The assistant learns whether Old Ways Today is up, and nothing about its usage: those
// counters started again at zero whenever its backend restarted. These tests never reach
// production services or spend API credits: the tool server and the model are stand-ins.
for (const key of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'OPENAI_API_KEY', 'OPENROUTER_API_KEY', 'REACT_APP_OPENROUTER_API_KEY']) delete process.env[key];
const core = require('../netlify/functions/chat-core');
const { handler } = require('../netlify/functions/chat');
const originalFetch = global.fetch;
const noNetwork = async () => { throw new Error('Unexpected network access in chat tests'); };
global.fetch = noNetwork;
test.after(() => { global.fetch = originalFetch; });

// What the tool server can answer, counters included (an older backend sent them with its health
// check), plus a field a later version might add: only status and database may reach the model.
const HEALTH = { status: 'healthy', database: 'connected', timestamp: '2026-12-18T12:00:00', requests_today: 31337, usage: { total_requests: 4242, total_cost: 9.87 } };
const STATS = { totals: { requests: 4242, inputTokens: 777777, outputTokens: 55555, totalCost: 9.87 }, startedAt: '2026-12-18T11:00:00' };
const QUESTION = 'How many requests and tokens has Old Ways Today used?';
const FIGURES = /4242|777777|55555|9\.87|31337|Usage Stats/;

function toolServer(paths, other) {
  return async (url, options) => {
    if (other) {
      const answer = await other(url, options);
      if (answer) return answer;
    }
    const { pathname } = new URL(url);
    paths.push(pathname);
    const body = pathname === '/oldwaystoday/health' ? HEALTH : pathname === '/oldwaystoday/stats' ? STATS : {};
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
}

test('the Old Ways Today lookup says whether it is up, with no usage figures', async () => {
  const paths = [];
  global.fetch = toolServer(paths);
  try {
    const { context, toolsCalled } = await core.getOWTContext(QUESTION);
    assert.deepEqual(paths, ['/oldwaystoday/health']);
    assert.deepEqual(toolsCalled, ['get_owt_health']);
    assert.deepEqual(context, [{ title: 'Old Ways Today Health', data: { status: 'healthy', database: 'connected' } }]);

    const tool = await core.executeToolCall('get_oldwaystoday', { query: 'Old Ways Today usage stats and traffic' });
    assert.doesNotMatch(JSON.stringify(tool), FIGURES);
    assert.ok(!paths.includes('/oldwaystoday/stats'));
    const definition = core.TOOL_DEFINITIONS.find(t => t.function.name === 'get_oldwaystoday');
    assert.match(definition.function.description, /no usage figures/);
  } finally {
    global.fetch = noNetwork;
  }
});

test('the chat function gives the model no Old Ways Today usage figures', async () => {
  const paths = [];
  const prompts = [];
  process.env.OPENROUTER_API_KEY = 'unit-test-only';
  global.fetch = toolServer(paths, async (url, options) => {
    if (!String(url).startsWith('https://openrouter.ai/')) return null;
    prompts.push(JSON.parse(options.body).messages[0].content);
    return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'It is up.' } }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }), { status: 200 });
  });
  try {
    const result = await handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ messages: [{ role: 'user', content: QUESTION }], fast: true }) });
    assert.equal(result.statusCode, 200, result.body);
    assert.ok(paths.includes('/oldwaystoday/health'), 'the health check still runs');
    assert.ok(!paths.includes('/oldwaystoday/stats'));
    assert.ok(prompts.length > 0);
    for (const prompt of prompts) {
      assert.match(prompt, /healthy/);
      assert.doesNotMatch(prompt, FIGURES);
    }
  } finally {
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = noNetwork;
  }
});

test('when the model is unavailable, Old Ways Today questions get no promise of figures', () => {
  for (const question of ['How many requests has Old Ways Today handled?', 'What is Old Ways Today?']) {
    const intent = core.detectIntent(question);
    assert.equal(intent.intent, 'oldways', question);
    const answer = core.buildLocalFallbackAnswer(question, intent);
    assert.match(answer, /don't have usage figures/);
    assert.match(answer, /azoni\.ai\/projects\/old-ways-today/);
    assert.doesNotMatch(answer, /verify current numbers|ask again later/);
    assert.doesNotMatch(answer, /\b(he|him|his|she|her)\b/i);
  }
});
