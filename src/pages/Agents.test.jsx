import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Agents from './Agents';
import { agents, approvals, between, changes, checked, clock, minutes, wrote } from '../data/agentRun';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a> }), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
jest.mock('../components/Seo', () => () => null);

let container;
let root;
beforeEach(async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(<Agents />));
});
afterEach(() => { act(() => root.unmount()); container.remove(); });

test('the day adds up: 21 agents on three changes, six writing and 15 only checking', () => {
  expect([changes.length, agents.length, wrote, checked]).toEqual([3, 21, 6, 15]);
  expect(container.querySelector('.run-note').textContent).toContain('21 agents worked on three changes to this site. Six wrote code, and 15 only checked it.');
  // Work goes out after the first approval, and only checks run after the second.
  const [plan, merge] = approvals.map(({ at }) => minutes(at));
  agents.forEach(({ from, to, did }) => {
    expect(minutes(from)).toBeGreaterThan(plan);
    expect(minutes(to)).toBeGreaterThan(minutes(from));
    if (minutes(to) > merge) expect([minutes(from) > merge, did]).toEqual([true, 'check']);
  });
  // Two agents on the same line of the chart never overlap.
  changes.forEach((change) => [0, 1].forEach((row) => {
    const line = change.agents.filter((agent) => (agent.row || 0) === row);
    line.slice(1).forEach((agent, i) => expect(minutes(agent.from)).toBeGreaterThanOrEqual(minutes(line[i].to)));
  }));
});

test('times read the way people say them', () => {
  expect([clock('09:03'), clock('12:35'), clock('19:17', true)]).toEqual(['9:03 AM', '12:35 PM', '7:17']);
  expect(between({ from: '09:03', to: '09:23' })).toBe('9:03 to 9:23 AM');
  expect(between({ from: '11:18', to: '12:15' })).toBe('11:18 AM to 12:15 PM');
});

test('both charts draw every agent, and the list says what each one did', () => {
  ['.run-wide', '.run-small'].forEach((chart) => {
    expect(container.querySelectorAll(`${chart} .run-agent.is-write`)).toHaveLength(wrote);
    expect(container.querySelectorAll(`${chart} .run-agent.is-check`)).toHaveLength(checked);
  });
  expect(container.querySelector('.run-wide svg').getAttribute('aria-label')).toBe('Timeline of December 16, 2026. Charlton approves the plan at 8:24 AM. 21 agents work on 3 changes to this site: 6 of them change files and 15 only check. Charlton approves the merge at 7:00 PM, and agents then check the live site.');
  const listed = [...container.querySelectorAll('.agents-every li')];
  expect(listed).toHaveLength(agents.length);
  listed.forEach((item, i) => expect(item.textContent).toContain(agents[i].note));
  changes.forEach(({ href }) => expect(container.querySelector(`.agents-every a[href="${href}"]`)).not.toBeNull());
  expect(container.querySelector('.run-note a').getAttribute('href')).toBe('#every-agent');
  expect(container.querySelector('#every-agent')).not.toBeNull();
});

// jsdom has no PointerEvent. React reads pointerout as leaving the chart.
const send = (target, type, pointerType, clientX = 0, clientY = 0) => act(() => {
  target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY }), pointerType && { pointerType }));
});
const note = () => { const read = container.querySelector('.run-read'); return read && read.textContent; };

test('pointing at a bar says what that agent did, until the mouse leaves', () => {
  const svg = container.querySelector('.run-wide svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1296, height: 206 });
  // The first review of the day starts at 9:03, 39 minutes after the plan was approved.
  send(svg, 'pointermove', 'mouse', 212 + 45 * 2.8, 56);
  expect(note()).toBe(`Review, 9:03 to 9:23 AM${changes[0].agents[1].note}`);
  send(svg, 'pointermove', 'mouse', 30, 190);
  expect(note()).toBeNull();
  send(svg, 'pointermove', 'mouse', 212 + 45 * 2.8, 56);
  send(svg, 'pointerout', 'mouse');
  expect(note()).toBeNull();
});

test('a tap keeps its note until the next tap or Escape, and reaches the shortest bar', () => {
  const svg = container.querySelector('.run-small svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 350, height: 186 });
  // Seven minutes long: 11:44 to 11:51, right after a longer check on the same line.
  const short = () => { send(svg, 'pointerdown', 'touch', 193, 140); send(svg, 'pointerout', 'touch', 193, 140); send(svg, 'click', '', 193, 140); };
  short();
  expect(note()).toContain('Confirm, 11:44 to 11:51 AM');
  send(document.body, 'pointerdown', 'touch');
  expect(note()).toBeNull();
  short();
  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  expect(note()).toBeNull();
  // Scrolling past the chart with a finger shows nothing.
  send(svg, 'pointermove', 'touch', 193, 140);
  expect(note()).toBeNull();
});

test('every story and product claim links to something a visitor can open', () => {
  [...container.querySelectorAll('.agents-caught li, .agents-products li')].forEach((item) => expect(item.querySelector('a')).not.toBeNull());
  [...container.querySelectorAll('a[href^="http"]')].forEach((link) => {
    expect(link.getAttribute('href')).toMatch(/^https:\/\/github\.com\/(azoni-ai\/azoni-website|azoni\/(fab-stats|azoni-mcp|claude-usage-meter))(\/|#|$)/);
    expect([link.target, link.rel]).toEqual(['_blank', 'noopener noreferrer']);
  });
  expect(container.textContent).not.toMatch(/\bbest\b|leading|world-class|expert|\d+x faster/i);
});
