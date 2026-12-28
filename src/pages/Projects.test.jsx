import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import Projects from './Projects';
import { projects, VISIBILITIES, getWorkGroups } from '../data/projects';
import { selectedExperienceIds, selectedWorkIds, workStories } from '../data/workStories';
import { experience } from '../data/profile';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
jest.mock('../components/Seo', () => () => null);

let container;
let root;

beforeEach(async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(<Projects />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const titles = (selector) => Array.from(container.querySelectorAll(selector)).map((node) => node.textContent);

test('selected work runs in time order, employers and projects together', () => {
  expect(container.querySelector('h1').textContent).toBe('What I’ve built');
  const stories = Array.from(container.querySelectorAll('.projects-story'));
  expect(stories.map((story) => story.querySelector('h3').textContent)).toEqual(['OLI Fitness', 'T-Mobile', 'Dustbunny', 'Capital One', 'azoni.ai assistant and tool server', 'FaB Stats']);
  expect(stories.map((story) => story.querySelector('.projects-story-main').getAttribute('href'))).toEqual([
    '/projects/oli-fitness', '/about#t-mobile', '/projects/dustbunny', '/about#capital-one', '/projects/azoni-ai', '/projects/fab-stats',
  ]);
  const started = stories.map((story) => Number(story.querySelector('.projects-story-links span').textContent.match(/\d{4}/)[0]));
  expect(started).toEqual([...started].sort((a, b) => a - b));
  stories.forEach((story) => expect(story.querySelector('.work-preview img, .work-preview svg')).not.toBeNull());
  expect(stories[1].textContent).toContain('Software Engineer II · Jun 2018 – Apr 2022');
  expect(stories[2].textContent).toContain('Founder · Sep 2021 – Jun 2022');
  expect(stories[5].querySelector('.projects-story-proof').textContent).toBe('3,976 players · 1,671,711 matches tracked, as of December 10, 2026');
  // Every card shows a drawing, not a screenshot.
  stories.forEach((story) => expect(story.querySelector('.work-preview svg')).not.toBeNull());
  expect(stories[5].textContent).not.toMatch(/helps Flesh and Blood players/);
});

test('the page has no telemetry, project count, search or filters', () => {
  const text = container.textContent;
  expect(container.querySelector('input[type="search"]')).toBeNull();
  expect(container.querySelector('.projects-filter')).toBeNull();
  expect(container.querySelector('details')).toBeNull();
  expect(text).not.toMatch(/visitors \/ 7d|last active|full collection|chatbot requests|20\+/i);
  expect(container.querySelector('[aria-label^="Status:"]')).toBeNull();
});

test('more projects are a short list, and unlisted or merged entries stay off the page', () => {
  expect(container.querySelector('#projects-other-heading').textContent).toBe('More projects');
  expect(titles('#other-work .product-card-title')).toEqual(['Old Ways Today', 'Row Crew', 'EmbedRoute', 'Bench Only', 'Creator Prints', 'BumbleJax', 'HashMaps']);
  Array.from(container.querySelectorAll('#other-work .product-card')).forEach((card) => expect(card.getAttribute('href')).toMatch(/^\/projects\//));
  // Old figures with no public source are kept in the data but not shown.
  expect(container.textContent).not.toMatch(/15 users|61 workouts|265 products|22 articles|15 rowers|814 km/);
  const text = container.textContent;
  ['Spell Brigade', 'Launchpad', 'PyroGuard', 'TCGDoku', 'Daily', 'Crypto Tax 2025', 'Polymarket', 'Black Diamond', 'Image Pipeline', 'Scryfall AI', 'Azoni MCP Server', 'Moltbook Agent', 'MeepleMatch', 'RepMatch', 'MacroMarket', 'FaB Stats Discord Bot'].forEach((title) => {
    expect(text).not.toContain(title);
  });
});

test('the full-history strip links to experience and the resume', () => {
  const links = Array.from(container.querySelectorAll('.projects-atwork a')).map((link) => link.getAttribute('href'));
  expect(links).toEqual(['/about#experience', '/resume']);
  expect(container.querySelector('.projects-atwork').textContent).not.toMatch(/open to|looking for|job/i);
});

describe('project data', () => {
  const redirects = fs.readFileSync(path.join(__dirname, '../../public/_redirects'), 'utf8').split(/\r?\n/);
  const catchAll = redirects.findIndex((line) => line.startsWith('/*'));

  test('every project keeps its entry and has a known visibility', () => {
    expect(projects).toHaveLength(28);
    projects.forEach((project) => expect(VISIBILITIES).toContain(project.visibility));
    expect(getWorkGroups().featured.map((project) => project.id)).toEqual(selectedWorkIds);
    selectedWorkIds.forEach((id) => expect(workStories[id]?.summary).toBeTruthy());
    selectedExperienceIds.forEach((id) => expect(experience.find((entry) => entry.id === id)?.summary).toBeTruthy());
  });

  test('every moved page has a 301 above the SPA catch-all', () => {
    const moved = projects.filter((project) => project.redirectTo);
    expect(moved.map((project) => project.id).sort()).toEqual(['azoni-mcp', 'benchmark', 'fab-stats-bot', 'macromarket', 'meeplematch', 'moltbook-agent', 'repmatch', 'tcgdoku']);
    moved.forEach((project) => {
      const index = redirects.findIndex((line) => line.split(/\s+/)[0] === '/projects/' + project.id);
      expect(index).toBeGreaterThan(-1);
      expect(index).toBeLessThan(catchAll);
      expect(redirects[index].split(/\s+/).slice(1, 3)).toEqual([project.redirectTo, '301']);
    });
  });

  test('disproved claims are gone from public copy', () => {
    const listed = projects.filter((project) => project.visibility !== 'merged');
    const copy = JSON.stringify([listed, workStories]);
    expect(copy).not.toMatch(/20\+ servers|2,900\+|1\.2M\+|on-the-fly knowledge|every weekday|wraps an LLM|8 shipped|Eight apps shipped|one prompt|SedonaOffice, the legacy|24\/7 uptime|helps Flesh and Blood players/);
    // Claims no public source backs, or that the code contradicts (December 2026).
    expect(copy).not.toMatch(/six months|6 ?mo|floor sniper|24 slash commands|cite it in meta|no budget|36 hours|in a weekend|EmbedRoute for vector search|through EmbedRoute|Firestore knowledge base|agent stack|every agent I run|authenticated tool API|Auth and rate limits on every route|first time building/i);
  });
});
