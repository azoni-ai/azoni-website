import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import Home from './Home';
import { cardArt } from '../components/home/cardArt';
import { monthRows } from '../components/home/YearOfDots';
import { fabStatsProof, hand, homeSections, running, smaller, timeline } from '../data/timeline';
import { changes, checked, wrote } from '../data/agentRun';
import { experience } from '../data/profile';
import { GITHUB_STATS_URL } from '../utils/githubTelemetry';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a> }), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
jest.mock('../components/Seo', () => () => null);

const counts = Array.from({ length: 365 }, (_, i) => (i === 100 ? 90 : i % 7));
const stats = {
  statsScope: 'github-contributions-with-public-feed', metric: 'contributions', countsAreSample: false, totalsAvailable: true,
  feedScope: 'public-independent-sample', feedAvailable: true, statsYear: 2026, statsDate: '2026-12-10',
  today: 36, last7Days: 273, thisMonth: 469, thisYear: 6453,
  // The server's split covers every public repo. The page counts only the commits /live lists.
  commitSplit: { sampleSize: 202, claudeCode: 80, codexCode: 0, both: 7, untagged: 115 },
  recentCommits: [
    { isPrivate: false, owner: 'azoni', repo: 'fab-stats', message: 'Add season filters', claudeCode: true, codexCode: false },
    { isPrivate: false, owner: 'azoni', repo: 'fab-stats', message: 'Show the hero list', claudeCode: true, codexCode: true },
    { isPrivate: false, owner: 'azoni-ai', repo: 'azoni-website', message: 'Tighten the footer', claudeCode: false, codexCode: false },
    { isPrivate: false, owner: 'azoni', repo: 'rowing-tracker', message: 'Add a landmark', claudeCode: true, codexCode: false },
    { isPrivate: false, owner: 'azoni', repo: 'fab-stats', message: 'Move the API secret to an env var', claudeCode: true, codexCode: false },
  ],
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
  expect([...container.querySelectorAll('.home-github dt')].map(node => node.textContent)).toEqual(['today', 'past 7 days', 'this month', 'in 2026']);
  const chart = container.querySelector('.home-github .dots-wide svg');
  expect(chart.querySelectorAll('.dot')).toHaveLength(344);
  expect([...chart.querySelectorAll('.dots-first text')].map(node => node.textContent)).toEqual(['Tool server', 'FaB Stats', 'Usage meter']);
  expect(chart.getAttribute('aria-label')).toBe('GitHub contributions per day, January 1, 2026 to December 10, 2026. The busiest day was March 21, 2026, with 90 contributions.');
  expect(container.querySelector('.home-ai').textContent).toContain('Claude Code is tagged on 2 of 3 recent commits I sampled');
  expect(container.querySelector('.home-github a[href="/live?view=commits"]')).not.toBeNull();
  expect(container.querySelector('.home-github').textContent).not.toContain('missing');
});

test('missing numbers are never shown as zero, and the page still reads without GitHub', async () => {
  await renderHome();
  expect(container.querySelectorAll('[aria-label="Loading"]')).toHaveLength(4);
  act(() => root.unmount()); container.remove();
  await renderHome(() => Promise.reject(new Error('Offline')));
  expect(container.querySelectorAll('[aria-label="Unavailable"]')).toHaveLength(4);
  expect(container.querySelector('.dots svg')).toBeNull();
  expect(container.querySelector('.home-github').textContent).toContain('GitHub isn’t answering right now');
  act(() => root.unmount()); container.remove();
  await renderHome(answers({ ...stats, dailyContributions: null }));
  expect(container.querySelector('.dots svg')).toBeNull();
  expect(container.querySelector('.home-github dd').textContent).toBe('36');
  // Without the dots the page says so. It never leaves them out silently.
  expect(container.querySelector('.home-github').textContent).toContain('so the dots are missing');
  expect(container.querySelector('.home-github').textContent).not.toContain('GitHub isn’t answering');
});

test('the dots cover the last twelve calendar months, one per day', () => {
  const rows = monthRows({ from: '2025-12-11', counts });
  expect(rows).toHaveLength(12);
  expect(rows[0].name).toBe('January');
  expect(rows.map(({ days }) => days.length)).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 10]);
  // December 2025 is left out, so December means the current one.
  expect(rows[11].days[0].iso).toBe('2026-12-01');
  const march21 = rows[2].days[20];
  expect([march21.iso, march21.count]).toEqual(['2026-03-21', 90]);
  rows.forEach(({ days, total }) => expect(total).toBe(days.reduce((sum, { count }) => sum + count, 0)));
});

test('pointing at a day shows its count', async () => {
  await renderHome(answers(stats));
  const svg = container.querySelector('.dots-wide svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1296, height: 697 });
  // February is the second row, and the 23rd is the 23rd column.
  act(() => { svg.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 116 + 22 * 36.2, clientY: 46 + 55 })); });
  expect(container.querySelector('.dots-read').textContent).toContain('4 contributions');
  expect(container.querySelector('.dots-read').textContent).toContain('Monday, February 23');
  expect(container.querySelector('.dots-read').textContent).toContain('First commit of FaB Stats');
});

test('the intro, the hand of cards, and the sections that are switched off', async () => {
  await renderHome();
  expect(container.querySelector('h1').textContent).toBe('Charlton Smith');
  expect(container.querySelector('.home-role').textContent).toBe('Principal AI engineer in the Seattle area');
  expect(container.querySelector('.home-who').textContent).toMatch(/^I build software people use, and I keep it running\. Since 2024 /);
  expect(container.querySelector('.home-top img')).toBeNull();
  expect([...container.querySelectorAll('.hand .hand-name')].map(node => node.textContent)).toEqual(['OLI Fitness', 'T-Mobile', 'Dustbunny', 'Capital One', 'Old Ways Today', 'Row Crew', 'FaB Stats', 'Creator Prints', 'BumbleJax']);
  // The screenshots and the smaller projects are off; their data stays.
  expect(homeSections).toEqual({ running: false, smaller: false });
  expect(container.querySelector('.home-smaller')).toBeNull();
  expect(container.querySelector('.home-running')).toBeNull();
  [...hand, ...smaller].forEach(({ art, to, href }) => {
    expect(cardArt[art]).toBeDefined();
    expect(Boolean(to) !== Boolean(href)).toBe(true);
  });
  hand.forEach(({ art, fact }) => expect(Boolean(fact)).toBe(art !== 'fab-stats'));
  expect(container.querySelector('.hand a[href="/projects/fab-stats"] .hand-fact').textContent).toBe('1,671,711 matches');
  running.forEach(({ image }) => expect(fs.existsSync(path.join(process.cwd(), 'public', image))).toBe(true));
  expect(container.textContent).not.toMatch(/Want to talk|Get in touch|Book a call/);
  expect(container.textContent).not.toMatch(/[éÉ]/);
});

test('the day of agents sits between the intro and the hand, and its heading is the key', async () => {
  await renderHome();
  expect([...container.querySelector('.home-top').children].map(node => node.classList[0])).toEqual(['home-intro', 'run', 'hand']);
  expect(container.querySelector('.run h2').textContent).toBe('Agents write most of my code. Other agents check it. I decide what goes live.');
  expect([...container.querySelectorAll('.run h2 i')].map(node => node.className)).toEqual(['is-write', 'is-check', 'is-me']);
  expect([changes.length, wrote]).toEqual([3, 6]);
  expect(container.querySelector('.run-note').textContent).toBe(`December 16, 2026: 21 agents worked on three changes to this site. Six wrote code, and ${checked} only checked it. How I build with agents`);
  expect(container.querySelector('.run-note a').getAttribute('href')).toBe('/agents');
});

test('the page ends with where it started and links to the rest of the site', async () => {
  await renderHome();
  const sections = [...container.querySelectorAll('.home > section')];
  expect(sections[sections.length - 1].querySelector('h2').textContent).toBe('Where it started');
  expect([...sections[sections.length - 1].querySelectorAll('.home-links a')].map(link => link.textContent)).toEqual(['See all my work', 'More about me', 'Resume', 'GitHub profile (opens in a new tab)']);
});

test('every AI claim links to something a visitor can open', async () => {
  await renderHome();
  expect([...container.querySelectorAll('.home-ai h3')].map(year => year.textContent)).toEqual(['2024', '2025', '2026']);
  const entries = [...container.querySelectorAll('.home-ai li li')];
  expect(entries.map(entry => entry.querySelector('h4').textContent)).toEqual(['My first AI apps', 'An assistant for this site', 'One server for my agents’ tools', 'FaB Stats, mostly written with Claude', 'An assistant that reads your matches', 'A usage meter for Claude Code']);
  entries.forEach(entry => expect(entry.querySelector('a')).not.toBeNull());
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
    expect(['featured', 'other']).toContain(project.visibility);
  });
  timeline.forEach((entry) => {
    const years = projects.find(project => project.id === entry.id)?.facts?.years;
    if (years) expect(years).toBe(`${entry.start[0]} – present`);
  });
});

test('the cards run in time order, by the year each started', () => {
  const started = hand.map(({ years }) => Number(years.match(/\d{4}/)[0]));
  expect(started).toEqual([...started].sort((a, b) => a - b));
});

test('the cards that open About point at an entry there, and their years match its dates', () => {
  const { projects } = jest.requireActual('../data/projects');
  const span = (dates) => dates.match(/\d{4}/g).join(' – ');
  const about = hand.filter(({ to }) => to?.startsWith('/about#'));
  expect(about.map(({ name }) => name)).toEqual(['T-Mobile', 'Capital One']);
  about.forEach(({ name, to, years }) => {
    const entry = experience.find(({ id }) => id === to.slice('/about#'.length));
    expect(entry.company).toBe(name);
    expect(years).toBe(span(entry.period));
  });
  ['dustbunny', 'oli-fitness'].forEach((id) => {
    expect(hand.find(({ art }) => art === id).years).toBe(span(projects.find(project => project.id === id).facts.years));
  });
  // Work that is still running says since when, from its project page.
  ['old-ways-today', 'row-crew', 'fab-stats', 'creator-prints', 'bumblejax'].forEach((id) => {
    expect(hand.find(({ art }) => art === id).years).toBe(`Since ${projects.find(project => project.id === id).facts.years.match(/^\d{4}/)[0]}`);
  });
});
