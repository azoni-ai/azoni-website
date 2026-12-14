import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Live from './Live';

let mockSearch = '';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  useSearchParams: () => [new URLSearchParams(mockSearch), () => {}],
}), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
// React hoists a rendered <title> into document.head, so the mock shows the props on a plain element.
jest.mock('../components/Seo', () => ({ title, description, path }) => (
  <span data-seo-title={title} data-seo-description={description} data-seo-path={path} />
));
jest.mock('./Commits', () => ({ withCommitStats }) => <section data-view="commits" data-stats={String(withCommitStats)} />);
jest.mock('./Leaderboard', () => () => <section data-view="traffic" />);
jest.mock('./Activity', () => () => <section data-view="activity" />);
jest.mock('../components/home/HowThisSiteRuns', () => () => <section data-view="stack" />);

let container;
let root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  mockSearch = '';
});
const render = async () => { await act(async () => root.render(<Live />)); };

test('/live is one page called Code changes, with no tabs', async () => {
  await render();
  expect(container.querySelector('h1').textContent).toBe('Code changes');
  expect(container.querySelector('.live-lede').textContent).toBe('GitHub contribution totals for my whole account, private work included, and recent commits from my public projects.');
  const seo = container.querySelector('[data-seo-title]');
  expect(seo.getAttribute('data-seo-title')).toBe('Code changes');
  expect(seo.getAttribute('data-seo-path')).toBe('/live');
  expect(container.querySelector('[role="tablist"]')).toBeNull();
  expect(container.querySelector('[role="tabpanel"]')).toBeNull();
  expect(container.querySelector('.live-viewnote')).toBeNull();
  expect(container.querySelector('[data-view="commits"]').getAttribute('data-stats')).toBe('true');
});

test.each([
  ['no view', ''],
  ['the commits view', '?view=commits'],
  ['the hidden usage view', '?view=traffic'],
  ['the hidden agent operations view', '?view=activity'],
  ['the hidden how-it-runs view', '?view=stack'],
  ['an unknown view', '?view=unknown'],
])('a link with %s opens code changes and mounts nothing else', async (_label, search) => {
  mockSearch = search;
  await render();
  expect([...container.querySelectorAll('[data-view]')].map((node) => node.getAttribute('data-view'))).toEqual(['commits']);
});
