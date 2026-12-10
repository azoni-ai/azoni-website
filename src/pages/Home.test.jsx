import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import Home from './Home';
import { barSpan, fabStatsProof, publicContributions, timeline, yearFraction } from '../data/timeline';
import { GITHUB_STATS_URL } from '../utils/githubTelemetry';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a> }), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
jest.mock('../components/Seo', () => () => null);

let container;
let root;
async function renderHome(stats) {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  global.fetch = jest.fn(() => (stats ? Promise.resolve({ ok: true, json: async () => stats }) : new Promise(() => {})));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(<Home />));
}
afterEach(() => {
  if (root) { act(() => root.unmount()); container.remove(); root = null; }
  delete global.fetch;
});

test('a short intro, then the timeline with running work first', async () => {
  await renderHome();
  expect(container.querySelector('h1').textContent).toBe('I build software people use, and I keep it running.');
  expect(container.querySelector('.home-intro img')).toBeNull();
  const names = [...container.querySelectorAll('.tl-row .tl-name b')].map(node => node.textContent);
  expect(names).toEqual(['azoni.ai', 'Old Ways Today', 'FaB Stats', 'BumbleJax', 'Crypto scripts and AI apps', 'Capital One', 'Dustbunny', 'T-Mobile', 'OLI Fitness']);
  expect(container.querySelectorAll('.tl-row.is-running')).toHaveLength(4);
  expect(container.querySelector('[data-id="bumblejax"] .tl-sr').textContent).toContain('since 2026, still running');
  expect(container.textContent).not.toMatch(/Want to talk|Get in touch|Book a call/);
  expect(container.textContent).not.toMatch(/[éÉ]/);
});

test('every AI claim links to something a visitor can open', async () => {
  await renderHome();
  const rows = [...container.querySelectorAll('.proof dl > div')];
  expect(rows.map(row => row.querySelector('dt').textContent)).toEqual(['FaB Stats', 'Claude usage meter', 'Agent tool server', 'This site’s assistant']);
  rows.forEach(row => expect(row.querySelector('.proof-links a')).not.toBeNull());
  expect(rows[0].textContent).toContain('Claude co-authored 1,327 of its 1,415 commits');
  expect(fabStatsProof.withClaude).toBeLessThanOrEqual(fabStatsProof.commits);
  expect(container.textContent).not.toMatch(/\bbest\b|leading|world-class|expert/i);
});

test('the private total appears only when GitHub answers', async () => {
  await renderHome();
  expect(global.fetch).toHaveBeenCalledWith(GITHUB_STATS_URL);
  expect(container.querySelector('.proof-note').textContent).not.toContain('With private repositories');
  act(() => root.unmount()); container.remove();
  await renderHome({
    statsScope: 'github-contributions-with-public-feed', metric: 'contributions', countsAreSample: false, totalsAvailable: true,
    feedScope: 'public-independent-sample', statsYear: 2026, today: 1, last7Days: 2, thisMonth: 3, thisYear: 6432,
  });
  expect(container.querySelector('.proof-note').textContent).toContain('With private repositories, my GitHub total in 2026 is 6,432 contributions.');
});

test('running bars reach today, ended bars stop, and start dates match the project pages', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  timeline.forEach((entry) => {
    const { from, to } = barSpan(entry, now);
    expect(from).toBeGreaterThanOrEqual(0);
    expect(to).toBeGreaterThan(from);
    if (entry.end) expect(to).toBeLessThan(1); else expect(to).toBe(1);
  });
  expect(yearFraction([2026, 1, 1])).toBe(2026);
  const { projects } = jest.requireActual('../data/projects');
  timeline.filter(entry => !entry.end).forEach((entry) => {
    const years = projects.find(project => project.id === entry.id)?.facts?.years;
    if (years) expect(years).toBe(`${entry.start[0]} – present`);
  });
  expect(publicContributions.map(([year]) => year)).toEqual([...publicContributions.keys()].map(i => 2016 + i));
});

test('links go to listed project pages and the screenshots exist', async () => {
  const { projects } = jest.requireActual('../data/projects');
  await renderHome();
  const ids = [...container.querySelectorAll('a[href^="/projects/"]')].map(link => link.getAttribute('href').slice('/projects/'.length));
  expect(ids.length).toBeGreaterThan(0);
  ids.forEach((id) => {
    const project = projects.find(p => p.id === id);
    expect(project).toBeDefined();
    expect(project.redirectTo).toBeFalsy();
    expect(['featured', 'other', 'earlier']).toContain(project.visibility);
  });
  timeline.filter(entry => entry.image).forEach(entry => expect(fs.existsSync(path.join(process.cwd(), 'public', entry.image.src))).toBe(true));
});
