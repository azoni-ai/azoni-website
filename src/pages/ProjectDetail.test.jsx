import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ProjectDetail, { botReachLine } from './ProjectDetail';
import { projects } from '../data/projects';
import { bookingCta } from '../data/consulting';

let mockId = 'fab-stats';
let mockProjects = [];
let mockReach = null;

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  Navigate: ({ to }) => <p data-navigate={to} />,
  useParams: () => ({ id: mockId }),
}), { virtual: true });
jest.mock('../components/Layout', () => ({ children }) => <main>{children}</main>);
// React hoists a rendered <meta> into document.head, so the mock marks noindex with a plain element.
jest.mock('../components/Seo', () => ({ noIndex }) => (noIndex ? <span data-robots="noindex" /> : null));
jest.mock('../hooks/useProjects', () => ({ useProjects: () => ({ getProject: (id) => mockProjects.find((project) => project.id === id), allProjects: mockProjects }) }));
jest.mock('../hooks/useVisitTracker', () => () => {});
jest.mock('../hooks/useProductMetrics', () => ({ __esModule: true, default: () => null, useBotReach: () => mockReach }));

let container;
let root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  mockId = 'fab-stats';
  mockProjects = projects;
  mockReach = null;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = (id) => {
  mockId = id;
  act(() => root.render(<ProjectDetail />));
};
const headings = () => Array.from(container.querySelectorAll('.project-detail-block-heading')).map((node) => node.textContent);

test('a featured page shows its case study openly, with facts, dated numbers and a closing ask', () => {
  render('fab-stats');
  expect(container.querySelector('details')).toBeNull();
  expect(headings()).toEqual(expect.arrayContaining(['The problem', 'Approach and key decisions', 'The AI assistant', 'The Discord bot', 'Outcomes', 'Built with Claude Code', 'What I’d do differently']));
  const facts = Array.from(container.querySelectorAll('.project-facts dt')).map((node) => node.textContent);
  expect(facts).toEqual(['Dates', 'Role', 'Status', 'Stack', 'Links']);
  expect(container.querySelectorAll('.project-facts-stack li').length).toBeGreaterThan(1);
  expect(container.querySelector('.project-facts').textContent).toContain('2026 – present');
  expect(container.querySelector('.project-proof').textContent).toContain('As of December 10, 2026.');
  expect(container.querySelector('.project-proof').textContent).toContain('3,976');
  expect(container.querySelector('.project-proof').textContent).toContain('1,671,711');
  expect(container.textContent).toContain('Claude co-authored 1,327 of its 1,415 commits, counted December 10, 2026 without merges');
  // The assistant section says what the public README says, and links to it and the code.
  ['https://github.com/azoni/fab-stats/tree/main/netlify/functions/lib/agent', 'https://github.com/azoni/fab-stats#how-ai-is-used'].forEach((href) => expect(container.querySelector(`a[href="${href}"]`)).not.toBeNull());
  // A screenshot of the FaB Stats home page, cropped above the panels that list players.
  expect(container.querySelector('.project-detail-preview img').getAttribute('src')).toBe('/images/home-fabstats.jpg');
  expect(container.querySelector('img[src="/images/work-fabstats.jpg"]')).toBeNull();
  const hrefs = Array.from(container.querySelectorAll('.project-facts-links a')).map((link) => link.getAttribute('href'));
  expect(hrefs).toEqual(['https://fabstats.net', 'https://github.com/azoni/fab-stats']);
  expect(container.querySelector('.project-detail-closing h2').textContent).toBe('Need something like this?');
  expect(container.querySelector('.project-detail-closing .project-detail-cta').getAttribute('href')).toBe(bookingCta.to);
  expect(container.querySelector('[data-robots="noindex"]')).toBeNull();
});

test('the Discord reach line stays off while no public page backs it, and prefers a live report', () => {
  render('fab-stats');
  expect(container.textContent).not.toMatch(/the bot is in \d+ servers?/);
  expect(container.textContent).not.toContain('20+');
  expect(botReachLine(projects[0].discordBot, null)).toBe('As of November 2026, the bot is in 12 servers with 1,309 members.');
  expect(botReachLine(projects[0].discordBot, { servers: 14, members: 1500, reportedAt: '2026-12-03T10:00:00Z' })).toBe('As of December 2026, the bot is in 14 servers with 1,500 members.');
  expect(botReachLine(projects[0].discordBot, { servers: 1, members: null, reportedAt: '2026-12-03T10:00:00Z' })).toBe('As of December 2026, the bot is in 1 server.');
});

test('prev and next stay inside the featured set', () => {
  render('azoni-ai');
  expect(container.querySelector('.project-detail-foot-link').getAttribute('href')).toBe('/projects/dustbunny');
  expect(container.querySelector('.project-detail-foot-link--next').getAttribute('href')).toBe('/projects/fab-stats');
  render('fab-stats');
  expect(container.querySelector('.project-detail-foot-link').getAttribute('href')).toBe('/projects/azoni-ai');
  expect(container.querySelector('.project-detail-foot-link--next')).toBeNull();
});

test('the assistant and tool server page links to the assistant, how the site is built and both codebases, not to /moltbook', () => {
  render('azoni-ai');
  expect(container.querySelector('h1').textContent).toBe('azoni.ai assistant and tool server');
  const hrefs = Array.from(container.querySelectorAll('.project-facts-links a')).map((link) => link.getAttribute('href'));
  expect(hrefs).toEqual(['/chat', '/agents', 'https://github.com/azoni-ai/azoni-website', 'https://github.com/azoni/azoni-mcp']);
  expect(headings()).toEqual(['The problem', 'The assistant and its grounding', 'The tool server', 'Architecture', 'What I’d do differently']);
  // The tool server's own README: three public routes, keys for the rest, 100 a minute and 60 for writes.
  expect(container.textContent).toContain('Its home, health and tool-list routes are public, and every other route needs an access key. It allows 100 requests a minute, and 60 a minute for writes.');
  expect(container.textContent).not.toMatch(/on-the-fly|every weekday|MCP server|Moltbook|every agent I run|on every route|Conductor|Scribe/i);
});

test('sections marked hidden stay in the data but do not render', () => {
  const azoni = projects.find((project) => project.id === 'azoni-ai');
  expect(azoni.caseStudy.sections.filter((section) => section.hidden).map((section) => section.heading)).toEqual(['The Moltbook agent', 'Scheduled agents']);
  render('row-crew');
  expect(headings()).toEqual(['The problem', 'Approach and key decisions']);
  expect(container.textContent).not.toMatch(/15 rowers|814 km/);
});

test('Row Crew is a listed page that says how a row is read and links to the app, not to its code', () => {
  render('row-crew');
  expect(container.querySelector('[data-robots="noindex"]')).toBeNull();
  expect(container.textContent).toContain('Claude reads the meters, the time and the calories, and you can correct them before you save.');
  expect(container.textContent).not.toMatch(/syncs when|anti-cheat/);
  expect(container.querySelector('.project-detail-preview img').getAttribute('src')).toBe('/images/home-rowcrew.jpg');
  const links = Array.from(container.querySelectorAll('.project-facts-links a')).map((link) => link.getAttribute('href'));
  expect(links).toEqual(['https://rowcrew.netlify.app']);
  expect(container.querySelector('a[href*="github.com"]')).toBeNull();
});

test('Old Ways Today describes the code it runs, with a screenshot of the current site', () => {
  render('old-ways-today');
  expect(container.textContent).toContain('Notes are found by pgvector similarity');
  expect(container.textContent).toContain('code adds the links');
  expect(container.textContent).not.toMatch(/every product link/);
  const story = container.querySelector('.project-detail-header').textContent + container.querySelector('.project-facts').textContent + container.querySelector('.project-detail-story').textContent;
  expect(story).not.toMatch(/EmbedRoute|Firestore|agent stack|first time/);
  expect(container.querySelector('.project-detail-preview img').getAttribute('src')).toBe('/images/home-oldways.jpg');
  expect(container.querySelector('.project-detail-preview .work-preview-frame--natural')).not.toBeNull();
  expect(container.querySelector('.project-proof')).toBeNull();
});

test('merged pages redirect to the page that holds their content', () => {
  render('azoni-mcp');
  expect(container.querySelector('[data-navigate]').getAttribute('data-navigate')).toBe('/projects/azoni-ai');
  render('meeplematch');
  expect(container.querySelector('[data-navigate]').getAttribute('data-navigate')).toBe('/projects/launchpad');
  render('fab-stats-bot');
  expect(container.querySelector('[data-navigate]').getAttribute('data-navigate')).toBe('/projects/fab-stats');
});

test('Launchpad shows the merged apps as a gallery', () => {
  render('launchpad');
  const items = Array.from(container.querySelectorAll('.project-gallery-item h3')).map((node) => node.textContent);
  expect(items).toEqual(['MeepleMatch', 'Benchmark', 'RepMatch', 'MacroMarket']);
  expect(container.querySelector('.project-gallery-note a').getAttribute('href')).toBe('/projects/pyroguard');
  expect(container.textContent).not.toMatch(/one prompt|8 shipped|Eight apps/);
  expect(container.querySelector('a[href="https://launchpad-console.netlify.app"]')).toBeNull();
  expect(container.querySelector('.project-detail-closing')).toBeNull();
});

test('the gallery order holds however the project list is sorted', () => {
  const { getMergedInto, projects } = jest.requireActual('../data/projects');
  const byTitle = [...projects].sort((a, b) => a.title.localeCompare(b.title));
  expect(getMergedInto('launchpad', byTitle).map((project) => project.title)).toEqual(['MeepleMatch', 'Benchmark', 'RepMatch', 'MacroMarket']);
});

test('hobby projects skip the consulting close', () => {
  render('spell-brigade');
  expect(container.querySelector('.project-detail-closing')).toBeNull();
  render('bench-only');
  expect(container.querySelector('.project-detail-closing')).not.toBeNull();
});

test('unlisted pages still render, marked noindex, without the outbound link or prev and next', () => {
  render('dayrun');
  expect(container.querySelector('h1').textContent).toBe('Daily');
  expect(container.querySelector('[data-robots="noindex"]')).not.toBeNull();
  expect(container.querySelector('a[href^="https://dayrun"]')).toBeNull();
  expect(container.querySelector('.project-detail-foot-link')).toBeNull();
  expect(container.querySelector('.project-detail-closing')).toBeNull();
});

test('a missing project is a noindex not-found page', () => {
  render('does-not-exist');
  expect(container.querySelector('h1').textContent).toBe('Project not found.');
  expect(container.querySelector('[data-robots="noindex"]')).not.toBeNull();
});

test('the ventures show their dates, a picture and their story, without the consulting close', () => {
  render('dustbunny');
  expect(container.querySelector('.project-facts').textContent).toContain('Sep 2021 – Jun 2022');
  expect(container.querySelector('.project-facts').textContent).toContain('Founder');
  expect(container.querySelector('.project-detail-preview img').getAttribute('src')).toBe('/images/dustbunny-photo.jpg');
  expect(container.querySelector('.project-detail-preview .work-preview-frame--middle')).not.toBeNull();
  expect(headings()).toEqual(['What it did', 'How it ran', 'How it ended']);
  expect(container.textContent).toContain('about 2,500 requests a minute');
  expect(container.textContent).not.toMatch(/24\/7|six months|6 ?mo/);
  expect(container.querySelector('.project-detail-closing')).toBeNull();
  render('oli-fitness');
  expect(container.querySelector('.project-facts').textContent).toContain('Sep 2016 – Mar 2018');
  expect(container.querySelector('.project-facts').textContent).toContain('Co-founder');
  expect(container.querySelector('.project-detail-preview svg[role="img"]').getAttribute('aria-label')).toContain('25 joints');
  expect(headings()).toEqual(['What it did', 'How it started', 'My part', 'Competitions and events', 'What happened next']);
  expect(container.querySelector('.project-facts').textContent).not.toContain('Unity');
  expect(Array.from(container.querySelectorAll('.project-facts-links a')).map((link) => link.textContent.trim())).toEqual(['Read the paper']);
  expect(container.querySelector('.project-detail-closing')).toBeNull();
});

test('OLI Fitness links every section to its sources, and each result to where it was published', () => {
  render('oli-fitness');
  const sources = Array.from(container.querySelectorAll('.cs-sources a'));
  const cites = Array.from(container.querySelectorAll('.cs-cite'));
  expect(sources.length).toBeGreaterThanOrEqual(10);
  [...sources, ...cites].forEach((link) => {
    expect(link.getAttribute('href')).toMatch(/^https:\/\//);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.textContent.trim()).not.toBe('');
  });
  // Every section with prose names its sources, under a visible label.
  const blocks = Array.from(container.querySelectorAll('.project-detail-block'));
  blocks.filter((block) => block.querySelector('.project-detail-prose > p')).forEach((block) => {
    const list = block.querySelector('.cs-sources ul');
    expect(list).not.toBeNull();
    expect(document.getElementById(list.getAttribute('aria-labelledby')).textContent).toBe('Sources');
  });
  const record = Array.from(container.querySelectorAll('.cs-decisions--dated > li'));
  expect(record.map((item) => item.querySelector('.cs-date').textContent)).toEqual(['Feb 2017', 'Apr 2017', 'Apr 2017', 'May 2017', 'May 2017', 'May 2017', 'Jun 2017']);
  record.forEach((item) => expect(item.querySelectorAll('.cs-cite').length).toBeGreaterThan(0));
  expect(container.textContent).toContain('Third place and $2,000');
  expect(container.textContent).toContain('One of 17 projects in the CHI 2017 Student Research Competition');
  // Claims no public source supports stay off the page.
  expect(container.textContent).not.toMatch(/30 ?fps|frames per second|team of five|technical lead|benchmark/i);
  // What the company's site only promised reads as a pitch, not a product.
  expect(container.textContent).not.toMatch(/lived in the gym|moved off the Kinect|offering Oli|weekends at hackathons|My part ended/);
  expect(container.textContent).toContain('OLI’s site pitched it as a unit that would live in the gym');
});

test('every case study source and citation has a label and an https link', () => {
  const links = projects.flatMap((project) => (project.caseStudy?.sections || []).flatMap((section) => [
    ...(section.sources || []),
    ...(section.decisions || []).flatMap((item) => (typeof item === 'string' ? [] : item.cite || [])),
  ]));
  expect(links.length).toBeGreaterThan(0);
  links.forEach((link) => {
    expect(typeof link.label).toBe('string');
    expect(link.label.trim()).not.toBe('');
    expect(link.href).toMatch(/^https:\/\/[^\s]+$/);
  });
});

test('a page with no case study shows its overview', () => {
  render('bench-only');
  expect(headings()).toEqual(['Overview']);
  expect(container.textContent).not.toMatch(/15 users|61 workouts/);
});
