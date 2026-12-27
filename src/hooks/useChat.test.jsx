import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { getDoc } from 'firebase/firestore';
import { useChat } from './useChat';

jest.mock('../config/firebase', () => ({ db: {} }));
jest.mock('../utils/chatSession', () => ({ getJourneyId: () => 'test-journey', getChatSessionId: () => 'test-session' }));
// Only the settings read goes to Firestore; turns are logged through the chat-log function.
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), getDoc: jest.fn() }));

let container;
let root;
let current;
let resolveSettings;
let originalFetch;
let originalScrollIntoView;
function Harness() {
  current = useChat();
  return <div role="log"><div ref={current.messagesEndRef} /></div>;
}
const snapshot = model => ({ exists: () => true, data: () => ({ model }) });
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  getDoc.mockImplementation(() => new Promise(resolve => { resolveSettings = resolve; }));
  originalFetch = global.fetch;
  global.fetch = jest.fn(() => Promise.reject(new Error('Unexpected network access')));
  originalScrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = jest.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<Harness />));
});
afterEach(() => {
  if (root) act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  global.fetch = originalFetch;
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

test('an offline settings read releases seeded chat after three seconds and ignores late settings', async () => {
  expect(current.modelReady).toBe(false);
  act(() => jest.advanceTimersByTime(2999));
  expect(current.modelReady).toBe(false);
  act(() => jest.advanceTimersByTime(1));
  expect(current.modelReady).toBe(true);
  expect(current.model).toBe('openai/gpt-6-luna');
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.model).toBe('openai/gpt-6-luna');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('a prompt settings result applies an allowed model and cancels the startup timer', async () => {
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.model).toBe('anthropic/claude-haiku-5.5');
  expect(current.modelReady).toBe(true);
  act(() => jest.runAllTicks());
  expect(jest.getTimerCount()).toBe(0);
});

test('a saved model that is no longer in the list leaves the local default ready to use', async () => {
  await act(async () => resolveSettings(snapshot('openai/gpt-4o-mini')));
  expect(current.model).toBe('openai/gpt-6-luna');
  expect(current.modelReady).toBe(true);
});

test('a visitor model choice wins over a pending default setting', async () => {
  act(() => current.changeModel('google/gemini-2.5-flash-lite'));
  expect(current.modelReady).toBe(true);
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.model).toBe('google/gemini-2.5-flash-lite');
  act(() => current.changeModel('unsupported/provider-model'));
  expect(current.model).toBe('google/gemini-2.5-flash-lite');
});

test('a conversation started before settings resolve retains its active model', async () => {
  global.fetch.mockImplementation(async url => {
    if (url.endsWith('/chat-stream')) return { ok: false };
    if (url.endsWith('/chat')) return { json: async () => ({ choices: [{ message: { content: 'Mock response' } }] }) };
    if (url.endsWith('/chat-log')) return { ok: true };
    throw new Error('Unexpected request: ' + url);
  });
  await act(async () => current.sendMessage('Can you help with our project?'));
  // The stream is unavailable, so the answer comes from /chat; then the turn is logged.
  expect(global.fetch.mock.calls.map(([url]) => url.split('/').pop())).toEqual(['chat-stream', 'chat', 'chat-log']);
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.model).toBe('openai/gpt-6-luna');
  expect(current.messages.some(message => message.content === 'Mock response')).toBe(true);
});

test('a finished turn is logged through the chat-log function with the row the admin tabs read', async () => {
  global.fetch.mockImplementation(async url => {
    if (url.endsWith('/chat-stream')) return { ok: false };
    if (url.endsWith('/chat')) return { json: async () => ({ choices: [{ message: { content: 'Mock response' } }] }) };
    if (url.endsWith('/chat-log')) return { ok: true };
    throw new Error('Unexpected request: ' + url);
  });
  await act(async () => current.sendMessage('Can you help with our project?'));
  const logCall = global.fetch.mock.calls.find(([url]) => url === '/.netlify/functions/chat-log');
  expect(logCall[1].method).toBe('POST');
  expect(logCall[1].headers['Content-Type']).toBe('application/json');
  const row = JSON.parse(logCall[1].body);
  expect(row).toMatchObject({
    sessionId: 'test-session', journeyId: 'test-journey', linkedSessionId: null,
    userMessage: 'Can you help with our project?', assistantMessage: 'Mock response',
    streamed: false, partial: false,
  });
  expect(typeof row.turnId).toBe('string');
  expect(typeof row.latencyMs).toBe('number');
  expect(row).not.toHaveProperty('timestamp');
});

test('a failed log request never breaks the conversation', async () => {
  global.fetch.mockImplementation(async url => {
    if (url.endsWith('/chat-stream')) return { ok: false };
    if (url.endsWith('/chat')) return { json: async () => ({ choices: [{ message: { content: 'Mock response' } }] }) };
    throw new Error('offline');
  });
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => current.sendMessage('Can you help with our project?'));
  expect(current.messages.some(message => message.content === 'Mock response')).toBe(true);
  expect(errorSpy).toHaveBeenCalledWith('Error logging chat:', expect.any(Error));
  errorSpy.mockRestore();
});

test('a refused log row is reported with its status', async () => {
  global.fetch.mockImplementation(async url => {
    if (url.endsWith('/chat-stream')) return { ok: false };
    if (url.endsWith('/chat')) return { json: async () => ({ choices: [{ message: { content: 'Mock response' } }] }) };
    if (url.endsWith('/chat-log')) return { ok: false, status: 400 };
    throw new Error('Unexpected request: ' + url);
  });
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => current.sendMessage('Can you help with our project?'));
  expect(current.messages.some(message => message.content === 'Mock response')).toBe(true);
  expect(errorSpy).toHaveBeenCalledWith('Error logging chat:', 400);
  errorSpy.mockRestore();
});

test('seeded conversation locks the model and scrolls only its own log', async () => {
  const log = container.querySelector('[role="log"]');
  Object.defineProperty(log, 'scrollHeight', { value: 900 });
  expect(log.scrollTop).toBe(0);
  expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  act(() => current.seedThread([{ role: 'user', content: 'Earlier project question' }], 'hero-session'));
  expect(log.scrollTop).toBe(900);
  expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.model).toBe('openai/gpt-6-luna');
});

test('unmount clears the deadline and safely ignores a later settings result', async () => {
  expect(jest.getTimerCount()).toBe(1);
  act(() => root.unmount());
  root = null;
  expect(jest.getTimerCount()).toBe(0);
  await act(async () => resolveSettings(snapshot('anthropic/claude-haiku-5.5')));
  expect(current.modelReady).toBe(false);
  expect(global.fetch).not.toHaveBeenCalled();
});
