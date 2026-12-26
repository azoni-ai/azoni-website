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

// OpenRouter's credit can run out, which used to leave visitors with canned text only.
test('when OpenRouter refuses, GPT-4o Mini answers straight from OpenAI, or the built-in text does without a key', async () => {
  const chatFile = require.resolve('../netlify/functions/chat');
  const ask = async ({ key, openAi }) => {
    delete require.cache[chatFile];
    if (key) process.env.OPENAI_API_KEY = key; else delete process.env.OPENAI_API_KEY;
    process.env.OPENROUTER_API_KEY = 'unit-test-only';
    const sent = [];
    global.fetch = async (url, options) => {
      const request = JSON.parse(options.body);
      if (url === 'https://api.openai.com/v1/embeddings') return new Response(JSON.stringify({ data: [{ embedding: [1, 0] }] }), { status: 200 });
      sent.push({ url, request, key: options.headers.Authorization });
      return url.startsWith('https://openrouter.ai/') ? new Response(JSON.stringify({ error: { message: 'Insufficient credits', code: 402 } }), { status: 402 }) : openAi();
    };
    const body = JSON.stringify({ messages: [{ role: 'user', content: 'What is EmbedRoute?' }], model: 'anthropic/claude-haiku-5.5' });
    const res = await require(chatFile).handler({ httpMethod: 'POST', headers: {}, body });
    return { sent, answer: JSON.parse(res.body) };
  };
  const works = () => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'From the backup.' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 100, total_tokens: 1100 } }), { status: 200 });
  try {
    const { sent, answer } = await ask({ key: 'openai-unit-test-only', openAi: works });
    assert.deepEqual(sent.map(({ url, key }) => `${url} ${key}`), ['https://openrouter.ai/api/v1/chat/completions Bearer unit-test-only', 'https://api.openai.com/v1/chat/completions Bearer openai-unit-test-only']);
    const { request } = sent[1];
    assert.equal(request.model, 'gpt-4o-mini');
    assert.equal(request.temperature, 0.45);
    assert.ok(!('reasoning' in request), 'OpenAI refuses the setting made for Haiku');
    assert.match(request.messages[0].content, /GPT-4o Mini, a model from OpenAI, writes the answers here/);
    assert.doesNotMatch(request.messages[0].content, /Haiku 5\.5, a model/);
    assert.equal(answer.choices[0].message.content, 'From the backup.');
    assert.deepEqual([answer.model, answer.modelName, answer.provider, answer.usage.totalCost], ['openai/gpt-4o-mini', 'GPT-4o Mini (backup)', 'OpenAI', '0.000210']);

    const refused = await ask({ key: 'openai-unit-test-only', openAi: () => new Response(JSON.stringify({ error: { message: 'insufficient_quota' } }), { status: 429 }) });
    assert.equal(refused.answer.modelName, 'Claude Haiku 5.5 unavailable');
    assert.match(refused.answer._rag.reason, /^OpenRouter error 402: Insufficient credits/);
    const without = await ask({ openAi: works });
    assert.equal(without.sent.length, 1, 'no key, no second request');
    assert.equal(without.answer.modelName, 'Claude Haiku 5.5 unavailable');
  } finally {
    delete process.env.OPENAI_API_KEY;
    delete require.cache[chatFile];
  }
  assert.match(fs.readFileSync(path.join(__dirname, '../src/pages/Privacy.jsx'), 'utf8'), /If OpenRouter turns it down, your message goes straight to OpenAI, which writes the reply instead\./);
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
