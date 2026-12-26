const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// These tests never reach production services or spend API credits: the model is a stand-in.
for (const key of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'OPENAI_API_KEY', 'OPENROUTER_API_KEY', 'REACT_APP_OPENROUTER_API_KEY']) delete process.env[key];
const core = require('../netlify/functions/chat-core');
const { handler } = require('../netlify/functions/chat');
const originalFetch = global.fetch;
test.after(() => { global.fetch = originalFetch; delete process.env.OPENROUTER_API_KEY; });

test('the chat page and /admin offer the models the chat endpoints accept', () => {
  const accepted = Object.entries(core.MODEL_PRICING).map(([id, { name, provider }]) => `${id} | ${name} | ${provider}`);
  for (const file of ['src/hooks/useChat.js', 'src/pages/Admin.jsx']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const list = source.slice(source.indexOf('const AVAILABLE_MODELS = ['));
    const offered = [...list.slice(0, list.indexOf('];')).matchAll(/id: '([^']+)', name: '([^']+)', provider: '([^']+)'/g)]
      .map(([, id, name, provider]) => `${id} | ${name} | ${provider}`);
    assert.deepEqual(offered, accepted, file);
  }
});

// Sends one question to both endpoints and returns what each asked the model for.
async function modelRequests(model, messages = [{ role: 'user', content: 'What is EmbedRoute?' }]) {
  const requests = [];
  process.env.OPENROUTER_API_KEY = 'unit-test-only';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
    const request = JSON.parse(options.body);
    requests.push(request);
    return request.stream
      ? new Response('data: {"choices":[{"delta":{"content":"Hello."},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n', { status: 200 })
      : new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'Hello.' } }] }), { status: 200 });
  };
  const body = JSON.stringify({ messages, model, fast: true });
  await handler({ httpMethod: 'POST', headers: {}, body });
  const { default: streamHandler } = await import('../netlify/functions/chat-stream.mjs');
  const streamed = await streamHandler(new Request('https://example.test/chat-stream', { method: 'POST', body }));
  assert.doesNotMatch(await streamed.text(), /event: error/);
  assert.equal(requests.length, 2);
  return requests;
}

test('Claude Haiku 5.5 is asked for low effort and gets no temperature, which it rejects', async () => {
  for (const request of await modelRequests('anthropic/claude-haiku-5.5')) {
    assert.equal(request.model, 'anthropic/claude-haiku-5.5');
    assert.deepEqual(request.reasoning, { effort: 'low' });
    assert.ok(!('temperature' in request));
  }
});

// The page names the model under each answer, so the assistant can say it too.
test('each model is told which one it is', async () => {
  for (const [id, line] of [['openai/gpt-4o-mini', 'GPT-4o Mini, a model from OpenAI, writes'], ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5, a model from Anthropic, writes']]) {
    for (const request of await modelRequests(id)) {
      const lines = request.messages[0].content.split('\n').filter((l) => l.startsWith('- Which AI model is this'));
      assert.equal(lines.length, 1);
      assert.ok(lines[0].includes(line), lines[0]);
      assert.match(lines[0], /The chat page shows it under each answer, in "Sources and details"\.$/);
    }
  }
  const details = fs.readFileSync(path.join(__dirname, '../src/pages/Chat.jsx'), 'utf8');
  assert.match(details, /Sources and details/);
});

// The Work page leaves Row Crew off, so an answer about the work does too.
test('Row Crew is in the prompt only once a visitor brings rowing up', async () => {
  const mentioned = async (...turns) => {
    const messages = turns.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }));
    return (await modelRequests('openai/gpt-4o-mini', messages)).map((request) => /Row Crew/.test(request.messages[0].content));
  };
  assert.deepEqual(await mentioned('What has Charlton built?'), [false, false]);
  assert.deepEqual(await mentioned('What is growing fastest in AI?'), [false, false]);
  assert.deepEqual(await mentioned('What is Row Crew?'), [true, true]);
  assert.deepEqual(await mentioned('Is there an app for rowers?', 'Yes, Row Crew.', 'Does it use AI?'), [true, true]);
  assert.equal(core.detectIntent('What is growing fastest in AI?').intent, 'general');
});

test('models that take a temperature still get one, and no effort setting', async () => {
  for (const request of await modelRequests('openai/gpt-4o-mini')) {
    assert.equal(request.model, 'openai/gpt-4o-mini');
    assert.equal(request.temperature, 0.45);
    assert.ok(!('reasoning' in request));
  }
});
