import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AgentChip } from './TaskCard';

// jsdom has neither matchMedia nor the SVG animation methods, so each test puts
// in stand-ins that record their calls, and afterEach takes them out again.
const REDUCE = '(prefers-reduced-motion: reduce)';
const SVG_METHODS = ['pauseAnimations', 'unpauseAnimations', 'setCurrentTime'];
const svgProto = window.SVGSVGElement.prototype;
const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
const originalMethods = SVG_METHODS.map((name) => [name, Object.getOwnPropertyDescriptor(svgProto, name)]);
let calls;
let setting;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  calls = [];
  SVG_METHODS.forEach((name) => {
    svgProto[name] = function record(...args) {
      calls.push({ name, svg: this, args });
    };
  });
});

afterEach(() => {
  originalMethods.forEach(([name, descriptor]) => {
    if (descriptor) Object.defineProperty(svgProto, name, descriptor);
    else delete svgProto[name];
  });
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else delete window.matchMedia;
});

// The reader's motion setting, which a test can change while the chip is shown.
function stubMotion(reduce) {
  const listeners = new Set();
  setting = {
    matches: reduce,
    media: REDUCE,
    listeners,
    addEventListener: jest.fn((type, listener) => { if (type === 'change') listeners.add(listener); }),
    removeEventListener: jest.fn((type, listener) => { if (type === 'change') listeners.delete(listener); }),
    change(next) {
      setting.matches = next;
      listeners.forEach((listener) => listener({ matches: next, media: REDUCE }));
    },
  };
  window.matchMedia = jest.fn((query) => (query === REDUCE ? setting : { matches: false, media: query }));
}

function renderChip() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<AgentChip agentKey="chat" size={18} />));
  return { svg: container.querySelector('.board-agent-chip svg'), cleanup: () => { act(() => root.unmount()); container.remove(); } };
}

const names = () => calls.map(({ name, args }) => [name, ...args]);

test('with reduced motion asked for, the avatar holds its first frame', () => {
  stubMotion(true);
  const { svg, cleanup } = renderChip();
  try {
    expect(window.matchMedia).toHaveBeenCalledWith(REDUCE);
    expect(svg).not.toBeNull();
    expect(names()).toEqual([['pauseAnimations'], ['setCurrentTime', 0]]);
    expect(calls.every((call) => call.svg === svg)).toBe(true);
  } finally {
    cleanup();
  }
});

test('with no preference, the avatar keeps moving', () => {
  stubMotion(false);
  const { cleanup } = renderChip();
  try {
    expect(names()).not.toContainEqual(['pauseAnimations']);
    expect(names()).not.toContainEqual(['setCurrentTime', 0]);
  } finally {
    cleanup();
  }
});

test('changing the setting while the chip is shown pauses the avatar, and changing it back lets it move again', () => {
  stubMotion(false);
  const { svg, cleanup } = renderChip();
  try {
    calls.length = 0;
    act(() => setting.change(true));
    expect(names()).toEqual([['pauseAnimations'], ['setCurrentTime', 0]]);
    calls.length = 0;
    act(() => setting.change(false));
    expect(names()).toEqual([['unpauseAnimations']]);
    expect(calls[0].svg).toBe(svg);
  } finally {
    cleanup();
  }
});

test('a chip that is taken away stops following the setting', () => {
  stubMotion(true);
  const { cleanup } = renderChip();
  expect(setting.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  const [[, listener]] = setting.addEventListener.mock.calls;
  cleanup();
  expect(setting.removeEventListener).toHaveBeenCalledWith('change', listener);
  expect(setting.listeners.size).toBe(0);
});

test('a browser without matchMedia or the SVG methods still shows the avatar', () => {
  SVG_METHODS.forEach((name) => delete svgProto[name]);
  stubMotion(true);
  const withoutMethods = renderChip();
  expect(withoutMethods.svg).not.toBeNull();
  act(() => setting.change(false));
  withoutMethods.cleanup();

  delete window.matchMedia;
  const withoutMatchMedia = renderChip();
  expect(withoutMatchMedia.svg).not.toBeNull();
  withoutMatchMedia.cleanup();
});

test('each chip on the page holds its own avatar', () => {
  stubMotion(true);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<><AgentChip agentKey="chat" /><AgentChip agentKey="orchestrator" /></>));
  const svgs = [...container.querySelectorAll('.board-agent-chip svg')];
  expect(svgs).toHaveLength(2);
  svgs.forEach((svg) => expect(calls.filter((call) => call.name === 'pauseAnimations' && call.svg === svg)).toHaveLength(1));
  act(() => root.unmount());
  container.remove();
});

// Safari 13's MediaQueryList has no addEventListener.
test('a MediaQueryList without addEventListener still holds the avatar', () => {
  window.matchMedia = jest.fn(() => ({ matches: true, media: REDUCE }));
  const { svg, cleanup } = renderChip();
  expect(svg).not.toBeNull();
  expect(names()).toEqual([['pauseAnimations'], ['setCurrentTime', 0]]);
  cleanup();
});

// A layout effect of a later sibling runs after the chip's and before the browser
// paints, so the avatar must already be held by then.
test('the chip holds its avatar before the page is painted', () => {
  stubMotion(true);
  const seen = [];
  function LaterSibling() {
    React.useLayoutEffect(() => { seen.push(calls.length); });
    return null;
  }
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<><AgentChip agentKey="chat" /><LaterSibling /></>));
  expect(seen).toEqual([2]);
  act(() => root.unmount());
  container.remove();
});
