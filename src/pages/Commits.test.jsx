import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Commits, { HIDDEN_MESSAGE, REPO_TO_SITE, SHOWN_REPOSITORIES } from './Commits';
import publicWritingPolicy from '../data/publicWritingPolicy.json';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);

const stats = {
  statsScope: 'github-contributions-with-public-feed', metric: 'contributions', countsAreSample: false,
  totalsAvailable: true, statsYear: 2026, statsDate: '2026-12-11', contributionTimezone: 'America/Los_Angeles',
  today: 3, last7Days: 40, last30Days: 160, thisMonth: 60, thisYear: 2400,
  feedScope: 'public-independent-sample', feedAvailable: true,
  // The server counts AI tags across every public repo it reads.
  commitSplit: { sampleSize: 300, claudeCode: 100, codexCode: 100, both: 50, untagged: 50 },
};

let shaCount = 0;
const commit = (fullName, message, extra = {}) => {
  const [owner, repo] = fullName.split('/');
  shaCount += 1;
  return {
    isPrivate: false, owner, repo, message, sha: `abc${String(shaCount).padStart(4, '0')}`,
    timestamp: '2026-12-11T18:00:00Z', repoUrl: `https://github.com/${fullName}`, ...extra,
  };
};
const repo = (fullName) => {
  const [owner, name] = fullName.split('/');
  return { isPrivate: false, owner, name, url: `https://github.com/${fullName}`, pushedAt: '2026-12-11T18:00:00Z' };
};

let container;
let root;
const previousFetch = global.fetch;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  global.fetch = previousFetch;
});
const render = async (element) => { await act(async () => root.render(element)); };
const respondWith = (data) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, headers: { get: () => 'application/json' }, json: async () => data });
};
const listed = () => [...container.querySelectorAll('.commit-item-msg')].map((node) => node.textContent);

test('the feed lists commits only from the repos of projects the site still lists', async () => {
  expect([...SHOWN_REPOSITORIES].sort()).toEqual([
    'azoni-ai/azoni-website', 'azoni/azoni-mcp', 'azoni/benchonly', 'azoni/claude-usage-meter', 'azoni/fab-stats',
  ]);
  const feed = {
    'azoni-ai/azoni-website': 'Tighten the footer',
    'azoni/azoni-mcp': 'Add a tools endpoint',
    'azoni/fab-stats': 'Add season filters',
    'azoni/benchonly': 'Show the last session',
    'azoni/claude-usage-meter': 'Show the reset time',
    'azoni/azoni-moltbook-agent': 'Post a daily summary',
    'azoni/rowing-tracker': 'Add a landmark',
    'azoni/spell-brigade': 'Balance fire spells',
    'someone/else': 'Change from another account',
  };
  respondWith({
    ...stats,
    recentCommits: Object.entries(feed).map(([fullName, message]) => commit(fullName, message)),
    repos: Object.keys(feed).map(repo),
  });
  await render(<Commits embedded />);

  // The usage meter shows once publicWritingPolicy.json lists its repository.
  const meterIsPublic = publicWritingPolicy.publicRepositoryFullNames.includes('azoni/claude-usage-meter');
  const expected = ['Tighten the footer', 'Add a tools endpoint', 'Add season filters', 'Show the last session'];
  if (meterIsPublic) expected.push('Show the reset time');
  expect(listed().sort()).toEqual(expected.sort());
  for (const left of ['Post a daily summary', 'Add a landmark', 'Balance fire spells', 'Change from another account']) {
    expect(container.textContent).not.toContain(left);
  }
  const buttons = [...container.querySelectorAll('.repo-filter-btn')].map((node) => node.textContent);
  expect(buttons).toEqual(expect.arrayContaining(['All repos', 'azoni-website', 'azoni-mcp', 'fab-stats', 'benchonly']));
  for (const left of ['azoni-moltbook-agent', 'rowing-tracker', 'spell-brigade', 'else']) expect(buttons).not.toContain(left);
});

test('Row Crew commits get no live link, and listed projects keep theirs', async () => {
  expect(REPO_TO_SITE).not.toHaveProperty('rowing-tracker');
  expect(Object.values(REPO_TO_SITE).some((url) => /rowcrew/i.test(url))).toBe(false);
  respondWith({
    ...stats,
    recentCommits: [
      commit('azoni/rowing-tracker', 'Add a landmark'),
      commit('azoni/benchonly', 'Show the last session'),
      commit('azoni/fab-stats', 'Add season filters'),
    ],
    repos: [repo('azoni/rowing-tracker'), repo('azoni/benchonly'), repo('azoni/fab-stats')],
  });
  await render(<Commits embedded />);
  const live = [...container.querySelectorAll('a.commit-item-live')].map((link) => link.getAttribute('href'));
  expect(live.sort()).toEqual(['https://benchpressonly.com', 'https://fabstats.net']);
  expect(container.querySelector('a[href*="rowcrew"]')).toBeNull();
});

test('commits whose messages match the hidden pattern stay off the list', async () => {
  const hidden = [
    'Fix a token leak in the logs', 'Move the API secret to an env var', 'Patch an XSS vulnerability',
    'Stop exposing the admin route', 'Add security headers', 'Rework the password reset',
    'Keep credentials out of the bundle', 'Refresh the auth Token', 'Give each key only the access it needs (#1)',
  ];
  for (const message of hidden) expect(HIDDEN_MESSAGE.test(message)).toBe(true);
  expect(HIDDEN_MESSAGE.test('Add season filters')).toBe(false);
  expect(HIDDEN_MESSAGE.test('Add keyboard shortcuts')).toBe(false);
  respondWith({
    ...stats,
    recentCommits: [...hidden, 'Add season filters'].map((message) => commit('azoni/fab-stats', message)),
    repos: [repo('azoni/fab-stats')],
  });
  await render(<Commits embedded />);
  expect(listed()).toEqual(['Add season filters']);
  expect(container.querySelector('.commits-day-count').textContent).toBe('1 commit');
});

test('the AI-tag split counts the listed commits, and the account-wide totals stay', async () => {
  respondWith({
    ...stats,
    recentCommits: [
      commit('azoni/fab-stats', 'Add season filters', { claudeCode: true }),
      commit('azoni-ai/azoni-website', 'Tighten the footer', { codexCode: true }),
      commit('azoni/azoni-mcp', 'Add a tools endpoint', { claudeCode: true, codexCode: true }),
      commit('azoni/rowing-tracker', 'Add a landmark', { claudeCode: true }),
      commit('azoni/fab-stats', 'Add security headers', { claudeCode: true }),
    ],
    repos: [repo('azoni/fab-stats'), repo('azoni-ai/azoni-website'), repo('azoni/azoni-mcp'), repo('azoni/rowing-tracker')],
  });
  await render(<Commits embedded withCommitStats />);
  expect(listed()).toHaveLength(3);
  expect(container.querySelector('.commit-split-caption').textContent).toBe('AI tags in 3 recent public commits');
  expect([...container.querySelectorAll('.commit-split-legend strong')].map((node) => node.textContent)).toEqual(['1', '1', '1', '0']);
  expect(container.querySelectorAll('.commit-tile-value')[3].textContent).toBe('2,400');
});
