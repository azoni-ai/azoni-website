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
  const hook = fs.readFileSync(path.join(__dirname, '../src/hooks/useChat.js'), 'utf8');
  assert.equal(hook.match(/^export const DEFAULT_MODEL = '([^']+)';$/m)[1], core.DEFAULT_MODEL);
});

const OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions Bearer unit-test-only';
const OPENAI = 'https://api.openai.com/v1/chat/completions Bearer openai-unit-test-only';

// Sends one question to both endpoints and returns what each asked the model for.
async function modelRequests(model, messages = [{ role: 'user', content: 'What is EmbedRoute?' }], sentTo = OPENROUTER) {
  const requests = [];
  process.env.OPENROUTER_API_KEY = 'unit-test-only';
  global.fetch = async (url, options) => {
    assert.equal(`${url} ${options.headers.Authorization}`, sentTo);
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
  for (const [id, line] of [['openai/gpt-6-luna', 'GPT-6 Luna, a model from OpenAI, writes'], ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5, a model from Anthropic, writes']]) {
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

// The site's own OpenAI key answers for OpenAI's models, which OpenAI knows by other names and settings.
test("with the OpenAI key, OpenAI's models are asked at OpenAI and the others through OpenRouter", async () => {
  process.env.OPENAI_API_KEY = 'openai-unit-test-only';
  try {
    const [{ messages, ...plain }, { messages: streamedMessages, ...streamed }] = await modelRequests('openai/gpt-6-luna', undefined, OPENAI);
    const common = { model: 'gpt-6-luna', max_completion_tokens: 600, reasoning_effort: 'none', temperature: 0.45, store: false };
    assert.deepEqual(plain, common);
    assert.deepEqual(streamed, { ...common, stream: true, stream_options: { include_usage: true } });
    assert.equal(messages[0].content, streamedMessages[0].content);
    for (const request of await modelRequests('anthropic/claude-haiku-5.5', undefined, OPENROUTER)) assert.ok(!('store' in request));
  } finally {
    delete process.env.OPENAI_API_KEY;
  }
});

// For a question about live figures, the model picks a lookup, says it has enough, then writes the answer.
test('a live lookup and the streamed answer both go to OpenAI, and the page gets the model and the full cost', async () => {
  process.env.OPENAI_API_KEY = 'openai-unit-test-only';
  const asked = [];
  const call = { id: 'call_1', type: 'function', function: { name: 'get_fabstats', arguments: '{"query":"players"}' } };
  global.fetch = async (url, options = {}) => {
    if (!String(url).startsWith('https://api.openai.com/')) return new Response(JSON.stringify({ totalPlayers: 77 }), { status: 200 });
    assert.equal(`${url} ${options.headers.Authorization}`, OPENAI);
    const request = JSON.parse(options.body);
    asked.push(request);
    if (!request.stream) return new Response(JSON.stringify({ choices: [{ message: asked.length === 1 ? { role: 'assistant', content: null, tool_calls: [call] } : { role: 'assistant', content: 'Enough.' } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }), { status: 200 });
    // OpenAI sends the token count last, in a part without choices.
    return new Response(['{"choices":[{"delta":{"content":"77 "}}],"usage":null}', '{"choices":[{"delta":{"content":"players."},"finish_reason":"stop"}],"usage":null}', '{"choices":[],"usage":{"prompt_tokens":1000,"completion_tokens":100}}', '[DONE]'].map((part) => `data: ${part}\n\n`).join(''), { status: 200 });
  };
  try {
    const { default: streamHandler } = await import('../netlify/functions/chat-stream.mjs');
    const body = JSON.stringify({ messages: [{ role: 'user', content: 'How many players does FaB Stats have?' }], model: 'openai/gpt-6-luna' });
    const events = await (await streamHandler(new Request('https://example.test/chat-stream', { method: 'POST', body }))).text();
    assert.equal(asked.length, 3);
    // OpenAI turns a lookup down when the model is asked to think first.
    assert.deepEqual([asked[0].tool_choice, asked[0].reasoning_effort, asked[0].max_completion_tokens, asked[0].stream], ['auto', 'none', 1200, undefined]);
    assert.ok(asked[0].tools.some((tool) => tool.function.name === 'get_fabstats'));
    const [assistant, lookup] = asked[2].messages.slice(-2);
    assert.deepEqual(assistant.tool_calls, [call]);
    assert.deepEqual([lookup.role, lookup.tool_call_id], ['tool', 'call_1']);
    const meta = JSON.parse(events.split('\n\n').find((event) => event.startsWith('event: meta')).split('\ndata: ')[1]);
    assert.deepEqual([meta.content, meta.modelName, meta.usage.total_tokens, meta.usage.totalCost], ['77 players.', 'GPT-6 Luna', 3300, '0.000450']);
  } finally {
    delete process.env.OPENAI_API_KEY;
  }
});

test('when OpenAI refuses the default model, the built-in text answers, and the page gets a short reason', async () => {
  process.env.OPENAI_API_KEY = 'openai-unit-test-only';
  let asked = 0;
  global.fetch = async (url) => {
    assert.ok(String(url).startsWith('https://api.openai.com/'), url);
    asked += 1;
    return new Response(JSON.stringify({ error: { message: 'You exceeded your current quota for ACCOUNT_NAME.', type: 'insufficient_quota', code: 'insufficient_quota' } }), { status: 429 });
  };
  const body = JSON.stringify({ messages: [{ role: 'user', content: 'What is EmbedRoute?' }], model: 'openai/gpt-6-luna', fast: true });
  try {
    const plain = (await handler({ httpMethod: 'POST', headers: {}, body })).body;
    assert.equal(asked, 1, 'the backup is the same model, so it is not asked again');
    assert.equal(JSON.parse(plain).modelName, 'GPT-6 Luna unavailable');
    assert.equal(JSON.parse(plain)._rag.reason, 'OpenAI error 429: insufficient_quota');
    const { default: streamHandler } = await import('../netlify/functions/chat-stream.mjs');
    const events = await (await streamHandler(new Request('https://example.test/chat-stream', { method: 'POST', body }))).text();
    assert.match(events, /event: error\ndata: \{"message":"OpenAI stream failed \(429\)"\}/);
    assert.doesNotMatch(plain + events, /ACCOUNT_NAME/);
  } finally {
    delete process.env.OPENAI_API_KEY;
  }
});

// OpenRouter's credit can run out, which used to leave visitors with canned text only.
test('when OpenRouter refuses, the default model answers straight from OpenAI, or the built-in text does without a key', async () => {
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
    assert.deepEqual(sent.map(({ url, key }) => `${url} ${key}`), [OPENROUTER, OPENAI]);
    const { request } = sent[1];
    assert.deepEqual([request.model, request.temperature, request.reasoning_effort], ['gpt-6-luna', 0.45, 'none']);
    assert.ok(!('reasoning' in request), 'OpenAI refuses the setting made for Haiku');
    assert.match(request.messages[0].content, /GPT-6 Luna, a model from OpenAI, writes the answers here/);
    assert.doesNotMatch(request.messages[0].content, /Haiku 5\.5, a model/);
    assert.equal(answer.choices[0].message.content, 'From the backup.');
    assert.deepEqual([answer.model, answer.modelName, answer.provider, answer.usage.totalCost], ['openai/gpt-6-luna', 'GPT-6 Luna (backup)', 'OpenAI', '0.000150']);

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
  assert.match(fs.readFileSync(path.join(__dirname, '../src/pages/Privacy.jsx'), 'utf8'), /If I switch the assistant to another company&rsquo;s model, OpenRouter passes your message to that company, and OpenAI writes the reply only if OpenRouter turns it down\./);
});

// The Work page leaves Row Crew off, so an answer about the work does too.
test('Row Crew is in the prompt only once a visitor brings rowing up', async () => {
  const mentioned = async (...turns) => {
    const messages = turns.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }));
    return (await modelRequests('openai/gpt-6-luna', messages)).map((request) => /Row Crew/.test(request.messages[0].content));
  };
  assert.deepEqual(await mentioned('What has Charlton built?'), [false, false]);
  assert.deepEqual(await mentioned('What is growing fastest in AI?'), [false, false]);
  assert.deepEqual(await mentioned('What is Row Crew?'), [true, true]);
  assert.deepEqual(await mentioned('Is there an app for rowers?', 'Yes, Row Crew.', 'Does it use AI?'), [true, true]);
  assert.equal(core.detectIntent('What is growing fastest in AI?').intent, 'general');
});

// GPT-4o Mini, which OpenAI shuts down on January 14, 2027, may still be the saved setting.
test('a request for a model that left the list goes to the default one', async () => {
  for (const request of await modelRequests('openai/gpt-4o-mini')) assert.equal(request.model, 'openai/gpt-6-luna');
});

test('no function asks for a model that stops that day', () => {
  const folder = path.join(__dirname, '../netlify/functions');
  for (const file of fs.readdirSync(folder).filter((name) => /\.m?js$/.test(name))) {
    assert.doesNotMatch(fs.readFileSync(path.join(folder, file), 'utf8'), /['"/]gpt-4(o|\.1)/, file);
  }
});

test('models that take a temperature still get one, and no effort setting', async () => {
  for (const request of await modelRequests('google/gemini-2.5-flash-lite')) {
    assert.equal(request.model, 'google/gemini-2.5-flash-lite');
    assert.equal(request.temperature, 0.45);
    assert.ok(!('reasoning' in request));
  }
});
