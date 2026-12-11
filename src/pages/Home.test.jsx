import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import Home from './Home';
import { placeLabels, skylinePath } from '../components/home/CommitSkyline';
import { fabStatsProof, timeline } from '../data/timeline';
import { GITHUB_STATS_URL } from '../utils/githubTelemetry';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a> }), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
jest.mock('../components/Seo', () => () => null);

const counts = Array.from({ length: 365 }, (_, i) => (i === 100 ? 90 : i % 7));
const stats = {
  statsScope: 'github-contributions-with-public-feed', metric: 'contributions', countsAreSample: false, totalsAvailable: true,
  feedScope: 'public-independent-sample', feedAvailable: true, statsYear: 2026, statsDate: '2026-12-10',
  today: 36, last7Days: 273, thisMonth: 469, thisYear: 6453,
  commitSplit: { sampleSize: 202, claudeCode: 80, codexCode: 0, both: 7, untagged: 115 },
  dailyContributions: { from: '2025-12-11', counts },
};

let container;
let root;
async function renderHome(respond) {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  global.fetch = jest.fn(respond || (() => new Promise(() => {})));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(<Home />));
}
const answers = (data) => () => Promise.resolve({ ok: true, json: async () => data });
afterEach(() => {
  if (root) { act(() => root.unmount()); container.remove(); root = null; }
  delete global.fetch;
});

test('GitHub activity is on the home page: a year of days and all four totals', async () => {
  await renderHome(answers(stats));
  expect(global.fetch).toHaveBeenCalledWith(GITHUB_STATS_URL);
  expect([...container.querySelectorAll('.home-github dd')].map(node => node.textContent)).toEqual(['36', '273', '469', '6,453']);
  expect([...container.querySelectorAll('.home-github dt')].map(node => node.textContent)).toEqual(['contributions today', 'past 7 days', 'this month', 'in 2026']);
  const chart = container.querySelector('.home-top .skyline svg');
  expect(chart.getAttribute('viewBox')).toBe('0 0 365 100');
  expect(chart.getAttribute('aria-label')).toBe('GitHub contributions per day, December 11, 2025 to December 10, 2026. The busiest day was March 21, 2026, with 90 contributions.');
  expect(container.querySelector('.home-github').textContent).toContain('Claude Code is tagged on 87 of 202 recent commits I sampled');
  expect(container.querySelector('.home-github a[href="/live?view=commits"]')).not.toBeNull();
});

test('missing numbers are never shown as zero, and the page still reads without GitHub', async () => {
  await renderHome();
  expect(container.querySelectorAll('[aria-label="Loading"]')).toHaveLength(4);
  act(() => root.unmount()); container.remove();
  await renderHome(() => Promise.reject(new Error('Offline')));
  expect(container.querySelectorAll('[aria-label="Unavailable"]')).toHaveLength(4);
  expect(container.querySelector('.skyline svg')).toBeNull();
  expect(container.querySelector('.home-github').textContent).toContain('GitHub isn’t answering right now');
  act(() => root.unmount()); container.remove();
  await renderHome(answers({ ...stats, dailyContributions: null }));
  expect(container.querySelector('.skyline svg')).toBeNull();
  expect(container.querySelector('.home-github dd').textContent).toBe('36');
});

test('the chart has one step per day, and labels sit above the days they cover', () => {
  const path365 = skylinePath(counts);
  expect(path365.match(/H/g)).toHaveLength(365);
  expect(path365.endsWith('H365V100Z')).toBe(true);
  const daily = { from: '2025-12-11', counts };
  const height = 400;
  const labels = placeLabels(daily, 1440, height);
  expect(labels.map(({ label }) => label)).toEqual(['Agent tool server', 'FaB Stats', 'Claude usage meter']);
  const dayWidth = 1440 / 365;
  labels.forEach(({ start, end, bottom }) => {
    const covered = counts.slice(Math.floor(start / dayWidth), Math.ceil(end / dayWidth));
    expect(bottom).toBeGreaterThan((Math.max(...covered) / 90) * 0.86 * height);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeLessThanOrEqual(1440);
  });
  // Labels older than a year drop off.
  expect(placeLabels({ from: '2026-06-01', counts }, 1440, height).map(({ label }) => label)).toEqual(['Claude usage meter']);
});

test('the intro, the work and its screenshots', async () => {
  await renderHome();
  expect(container.querySelector('h1').textContent).toBe('I build software people use, and I keep it running.');
  expect(container.querySelector('.home-top img')).toBeNull();
  expect([...container.querySelectorAll('.work-item h3')].map(node => node.textContent)).toEqual(['FaB Stats', 'Old Ways Today', 'BumbleJax']);
  timeline.filter(entry => entry.image).forEach(entry => expect(fs.existsSync(path.join(process.cwd(), 'public', entry.image.src))).toBe(true));
  expect(container.textContent).not.toMatch(/Want to talk|Get in touch|Book a call/);
  expect(container.textContent).not.toMatch(/[éÉ]/);
});

test('every AI claim links to something a visitor can open', async () => {
  await renderHome();
  const entries = [...container.querySelectorAll('.home-ai li')];
  expect(entries.map(entry => entry.querySelector('h3').textContent)).toEqual(['December 2024', 'April 2025', 'January 2026', 'February 2026', 'November 2026']);
  entries.forEach(entry => expect(entry.querySelector('.home-links a')).not.toBeNull());
  expect(entries[3].textContent).toContain('Claude co-authored 1,327 of its 1,415 commits');
  expect(fabStatsProof.withClaude).toBeLessThanOrEqual(fabStatsProof.commits);
  expect(container.textContent).not.toMatch(/\bbest\b|leading|world-class|expert/i);
});

test('links go to listed project pages, and start years match them', async () => {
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
  timeline.forEach((entry) => {
    const years = projects.find(project => project.id === entry.id)?.facts?.years;
    if (years) expect(years).toBe(`${entry.start[0]} – present`);
  });
});
