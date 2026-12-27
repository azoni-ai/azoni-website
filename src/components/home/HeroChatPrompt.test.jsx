import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import HeroChatPrompt from './HeroChatPrompt';
import { DEFAULT_MODEL } from '../../hooks/useChat';

// The real hook runs here; only the network, the settings read and the router are stand-ins.
jest.mock('../../config/firebase', () => ({ db: {} }));
jest.mock('../../utils/chatSession', () => ({ getJourneyId: () => 'test-journey', getChatSessionId: () => 'test-session' }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), getDoc: jest.fn(() => Promise.resolve({ exists: () => false })) }));
jest.mock('react-router-dom', () => ({ Link: ({ to, state, children, ...rest }) => <a href={to} data-state={JSON.stringify(state)} {...rest}>{children}</a> }), { virtual: true });

let container;
let root;
let originalFetch;
let bodies;
let answerWith;
const answer = (content) => ({
  choices: [{ message: { content } }],
  _rag: { enabled: true, topChunks: [{ title: 'Technical Skills Overview' }, { title: 'Technical Skills Overview' }] },
  usage: { modelName: 'GPT-6 Luna' },
});
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  originalFetch = global.fetch;
  bodies = [];
  answerWith = async () => answer('**FaB Stats** and Old Ways Today.\n\nAsk me more.');
  global.fetch = jest.fn(async (url, options) => {
    const name = url.split('/').pop();
    bodies.push({ name, body: JSON.parse(options.body) });
    if (name === 'chat-stream') return { ok: false };
    if (name === 'chat') return { json: answerWith };
    if (name === 'chat-log') return { ok: true };
    throw new Error('Unexpected request: ' + url);
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  global.fetch = originalFetch;
});

const show = () => act(async () => { root.render(<HeroChatPrompt floating />); });
const button = (text) => [...container.querySelectorAll('button')].find((b) => b.textContent === text);
const press = (element) => act(async () => { element.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const log = () => container.querySelector('[role="log"]');

test('opens with its own intro and suggestions, and asks nothing by itself', async () => {
  await show();
  expect(container.textContent).toContain('Hi, I’m Azoni AI.');
  expect(container.textContent).not.toContain('What would you like to explore?');
  expect(container.querySelectorAll('.hero-chat-suggestion')).toHaveLength(3);
  expect(log()).toBeNull();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('a question goes out the way the chat page sends it', async () => {
  await show();
  await press(button('What has Charlton built?'));
  const [stream, plain, row] = bodies;
  expect([stream.name, plain.name, row.name]).toEqual(['chat-stream', 'chat', 'chat-log']);
  for (const { body } of [stream, plain]) {
    expect(body).toMatchObject({ model: DEFAULT_MODEL, sessionId: 'test-session', journeyId: 'test-journey' });
    // The old window asked for a shortened answer with a tight time limit.
    expect(body).not.toHaveProperty('fast');
    expect(body.messages[body.messages.length - 1]).toEqual({ role: 'user', content: 'What has Charlton built?' });
  }
});

test('shows the answer without Markdown marks, with its sources and model', async () => {
  await show();
  await press(button('What has Charlton built?'));
  const lines = [...log().querySelectorAll('.hero-chat-msg-text p')].map((p) => p.textContent);
  expect(lines).toEqual(['FaB Stats and Old Ways Today.', 'Ask me more.']);
  const sources = [...log().querySelectorAll('.hero-chat-msg-source-chip')].map((chip) => chip.textContent);
  expect(sources).toEqual(['Current profile', 'Technical Skills Overview']);
  expect(log().textContent).toContain('Written by GPT-6 Luna');
});

test('the full chat gets the conversation, without the greeting of the chat page', async () => {
  await show();
  await press(button('What has Charlton built?'));
  const link = container.querySelector('.hero-chat-continue');
  expect(link.getAttribute('href')).toBe('/chat');
  expect(JSON.parse(link.dataset.state)).toEqual({ heroThread: [
    { role: 'user', content: 'What has Charlton built?' },
    { role: 'assistant', content: '**FaB Stats** and Old Ways Today.\n\nAsk me more.' },
  ] });
});

test('while an answer is on its way, typing stays possible and sending waits', async () => {
  let arrive;
  answerWith = () => new Promise((resolve) => { arrive = resolve; });
  await show();
  await press(button('What has Charlton built?'));
  expect(log().textContent).toContain('Looking into that…');
  const input = container.querySelector('#hero-chat-input');
  expect(input.disabled).toBe(false);
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'And since then?');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(container.querySelector('.hero-chat-send').disabled).toBe(true);
  await act(async () => { container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  expect(bodies.filter(({ name }) => name === 'chat')).toHaveLength(1);
  await act(async () => arrive(answer('Several products.')));
  expect(log().textContent).toContain('Several products.');
  expect(input.value).toBe('And since then?');
  expect(container.querySelector('.hero-chat-send').disabled).toBe(false);
});

test('when both ways to ask fail, it says so and gives the email address', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  answerWith = async () => ({ error: 'down' });
  await show();
  await press(button('How could AI help my business?'));
  expect(log().textContent).toContain('Sorry, something went wrong. Email charlton@azoni.ai directly.');
  expect(log().querySelector('details')).toBeNull();
  console.error.mockRestore();
});
