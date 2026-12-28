// Link previews (netlify/edge-functions/site-og.js) copy each page's title and
// description, because edge code can't import src. These tests run the edge
// handler on public/index.html and check every page it covers against the
// source: the listed project pages against src/data/projects.js and
// workStories.js, the other pages against the <Seo> each one renders. They also
// check og:url, the canonical link and the meta description against what
// src/components/Seo.jsx writes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const load = (file) => import(pathToFileURL(path.join(root, file)).href);

// The main pages that get their own preview; project pages are added from the data.
const MAIN_PAGES = ['/', '/agents', '/meet', '/about', '/resume', '/services', '/contact', '/projects', '/chat', '/live', '/privacy'];

// pageTitle and the canonical from src/components/Seo.jsx.
const seoSource = read('src/components/Seo.jsx');
const constant = (name) => (seoSource.match(new RegExp(`^const ${name} = '([^']+)';\\r?$`, 'm')) || [])[1];
const SITE_NAME = constant('SITE');
const HOME_TITLE = constant('HOME_TITLE');
const BASE_URL = constant('BASE_URL');
const pageTitle = (title) => (!title ? HOME_TITLE : title.includes(SITE_NAME) ? title : `${title} · ${SITE_NAME}`);

// One pass, so "&amp;rsquo;" stays "&rsquo;". Covers what JSX strings and escapeHtml use.
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', mdash: '—', ndash: '–', hellip: '…' };
const decode = (value) => value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name) => {
  if (name[0] !== '#') return ENTITIES[name] ?? match;
  return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10));
});

// The string props of every <Seo path="<route>"> in src/pages.
const pageFiles = fs.readdirSync(path.join(root, 'src/pages')).filter((f) => f.endsWith('.jsx') && !f.endsWith('.test.jsx')).map((f) => `src/pages/${f}`);
const seoFor = (route) => pageFiles.flatMap((file) => [...read(file).matchAll(/<Seo\b([\s\S]*?)\/>/g)].map(([, attrs]) => ({
  file,
  ...Object.fromEntries([...attrs.matchAll(/\b(title|description|path)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)])),
  noIndex: /\bnoIndex(?![=\w])/.test(attrs),
}))).filter((seo) => seo.path === route);

const modules = Promise.all([
  load('src/data/projects.js'),
  load('src/data/workStories.js'),
  load('netlify/edge-functions/site-og.js'),
  load('netlify/edge-functions/noindex-headers.js'),
]);

// What each covered page should preview as: { title, description, noIndex }.
async function expectedPages() {
  const [{ projects, LISTED_VISIBILITIES }, { workStories }] = await modules;
  const pages = {};
  for (const route of MAIN_PAGES) {
    const seos = seoFor(route);
    assert.equal(seos.length, 1, `expected one <Seo path="${route}"> in src/pages, found ${seos.length}`);
    const [seo] = seos;
    assert.ok(seo.description, `the <Seo> for ${route} in ${seo.file} has no plain-string description`);
    pages[route] = { title: pageTitle(seo.title), description: seo.description, noIndex: seo.noIndex };
  }
  for (const project of projects.filter((p) => LISTED_VISIBILITIES.includes(p.visibility) && !p.redirectTo)) {
    pages[`/projects/${project.id}`] = {
      title: pageTitle(project.title),
      description: workStories[project.id]?.summary || project.description || project.tagline,
      noIndex: false,
    };
  }
  return pages;
}

// The build removes HTML comments from index.html, so the edge never sees them; drop
// them here too, so tag-like text in a comment can't stand in for a real tag.
const indexHtml = read('public/index.html').replace(/<!--[\s\S]*?-->/g, '');
const html = (body) => new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
async function preview(pathname) {
  const [, , { default: handler }] = await modules;
  const response = await handler(new Request(`https://azoni.ai${pathname}`), { next: async () => html(indexHtml) });
  return response.text();
}
const all = (out, re) => [...out.matchAll(re)].map((m) => m[0]);
const attr = (tag, name) => decode((tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1] ?? '');
const tagsIn = (out) => ({
  title: [...out.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => decode(m[1])),
  meta: (kind, key) => all(out, new RegExp(`<meta\\s[^>]*?${kind}=["']${key}["'][^>]*>`, 'gi')).map((tag) => attr(tag, 'content')),
  canonical: all(out, /<link\s[^>]*?rel=["']canonical["'][^>]*>/gi).map((tag) => attr(tag, 'href')),
});

test('the parsers read Seo.jsx and the project data', async () => {
  assert.ok(SITE_NAME && HOME_TITLE && BASE_URL, 'could not read SITE, HOME_TITLE and BASE_URL from Seo.jsx');
  assert.ok(seoSource.includes('title.includes(SITE) ? title : `${title} · ${SITE}`'), 'pageTitle in Seo.jsx changed; update site-og.js and this test');
  assert.ok(seoSource.includes('href={`${BASE_URL}${path}`}'), 'the canonical in Seo.jsx changed; update site-og.js and this test');
  const [{ projects }] = await modules;
  assert.ok(projects.length >= 20, `only ${projects.length} projects loaded`);
});

test('project pages take their title and description the way site-og.js copies them', () => {
  const squash = (value) => value.replace(/\s+/g, ' ');
  const seo = [...read('src/pages/ProjectDetail.jsx').matchAll(/<Seo\b([\s\S]*?)\/>/g)].map(([, attrs]) => squash(attrs)).find((attrs) => attrs.includes('title={project.title}'));
  assert.ok(seo, 'ProjectDetail.jsx no longer passes title={project.title} to <Seo>');
  assert.ok(seo.includes('description={story?.summary || project.description || project.tagline}'), 'ProjectDetail.jsx changed the <Seo> description');
  assert.ok(seo.includes("path={'/projects/' + id}"), 'ProjectDetail.jsx changed the <Seo> path');
});

test('site-og.js covers the main pages and every listed project page, and no other page', async () => {
  const [, , { config }] = await modules;
  const pages = await expectedPages();
  assert.deepEqual([...config.path].sort(), Object.keys(pages).sort());
});

test('every listed project previews with its title and the summary its page shows', async () => {
  const pages = await expectedPages();
  const projectPaths = Object.keys(pages).filter((p) => p.startsWith('/projects/'));
  assert.ok(projectPaths.length >= 5, `only ${projectPaths.length} listed projects`);
  for (const pathname of projectPaths) {
    const tags = tagsIn(await preview(pathname));
    assert.deepEqual(tags.title, [pages[pathname].title], `${pathname} title`);
    assert.deepEqual(tags.meta('property', 'og:description'), [pages[pathname].description], `${pathname} og:description`);
    assert.deepEqual(tags.meta('name', 'twitter:description'), [pages[pathname].description], `${pathname} twitter:description`);
  }
});

test('each preview has its own title, description, og:url and canonical', async () => {
  const pages = await expectedPages();
  for (const [pathname, page] of Object.entries(pages)) {
    const tags = tagsIn(await preview(pathname));
    const url = `${BASE_URL}${pathname}`;
    assert.deepEqual(tags.title, [page.title], `${pathname} <title>`);
    assert.deepEqual(tags.meta('property', 'og:title'), [page.title], `${pathname} og:title`);
    assert.deepEqual(tags.meta('name', 'twitter:title'), [page.title], `${pathname} twitter:title`);
    assert.deepEqual(tags.meta('property', 'og:description'), [page.description], `${pathname} og:description`);
    assert.deepEqual(tags.meta('name', 'twitter:description'), [page.description], `${pathname} twitter:description`);
    // For readers that skip JavaScript: exactly one, the page's <Seo> description. src/index.js
    // removes it before React adds Seo.jsx's. /resume is served as before, without one.
    assert.deepEqual(tags.meta('name', 'description'), pathname === '/resume' ? [] : [page.description], `${pathname} meta description`);
    assert.deepEqual(tags.meta('property', 'og:url'), [url], `${pathname} og:url`);
    // Seo.jsx writes this canonical on indexable pages and none on noindex ones.
    assert.deepEqual(tags.canonical, page.noIndex ? [] : [url], `${pathname} canonical`);
    // The static image tags are left alone.
    assert.deepEqual(tags.meta('property', 'og:image'), ['https://azoni.ai/images/og-card.png'], `${pathname} og:image`);
  }
});

test('/resume gets no meta description and no other new meta tag', async () => {
  const out = await preview('/resume');
  assert.deepEqual(tagsIn(out).meta('name', 'description'), []);
  assert.equal(all(out, /<meta\s/gi).length, all(indexHtml, /<meta\s/gi).length);
});

test('src/index.js removes the served canonical and meta description before createRoot', () => {
  const source = read('src/index.js');
  const removal = source.match(/document\.querySelectorAll\('([^']+)'\)\.forEach\(\(node\) => node\.remove\(\)\)/);
  assert.ok(removal, 'src/index.js no longer removes the tags site-og.js writes');
  const selectors = removal[1].split(',').map((selector) => selector.trim());
  for (const selector of ['link[rel="canonical"]', 'meta[name="description"]']) {
    assert.ok(selectors.includes(selector), `src/index.js doesn't remove ${selector}`);
  }
  assert.ok(source.indexOf('createRoot(') > removal.index, 'src/index.js should remove them before createRoot');
});

test('new and changed previews: /projects/fab-stats, /chat, /live, /privacy and the home page', async () => {
  const fab = tagsIn(await preview('/projects/fab-stats'));
  assert.deepEqual(fab.title, ['FaB Stats · Charlton Smith']);
  assert.deepEqual(fab.meta('property', 'og:url'), ['https://azoni.ai/projects/fab-stats']);
  assert.deepEqual(fab.canonical, ['https://azoni.ai/projects/fab-stats']);
  for (const [pathname, title] of [['/chat', 'Ask Azoni AI · Charlton Smith'], ['/live', 'Code changes · Charlton Smith'], ['/privacy', 'Privacy · Charlton Smith']]) {
    const tags = tagsIn(await preview(pathname));
    assert.deepEqual(tags.title, [title]);
    assert.deepEqual(tags.meta('property', 'og:url'), [`https://azoni.ai${pathname}`]);
  }
  const home = tagsIn(await preview('/'));
  assert.deepEqual(home.meta('property', 'og:url'), ['https://azoni.ai/']);
  assert.deepEqual(home.canonical, ['https://azoni.ai/']);
});

test('a trailing slash gets the same preview, with og:url and canonical without it', async () => {
  const tags = tagsIn(await preview('/projects/fab-stats/'));
  assert.deepEqual(tags.title, ['FaB Stats · Charlton Smith']);
  assert.deepEqual(tags.meta('property', 'og:url'), ['https://azoni.ai/projects/fab-stats']);
  assert.deepEqual(tags.canonical, ['https://azoni.ai/projects/fab-stats']);
  assert.deepEqual(tagsIn(await preview('/about/')).meta('property', 'og:url'), ['https://azoni.ai/about']);
});

test('noindex pages get no canonical, in step with noindex-headers.js', async () => {
  const [, , { config }, { config: noindex }] = await modules;
  const pages = await expectedPages();
  for (const pathname of config.path) {
    assert.equal(noindex.path.includes(pathname), pages[pathname].noIndex, `${pathname}: noindex-headers.js and the page's <Seo> disagree`);
  }
  assert.deepEqual(tagsIn(await preview('/meet')).canonical, []);
});

test('other pages and responses that are not HTML pass through untouched', async () => {
  const [, , { default: handler }] = await modules;
  for (const pathname of ['/blog', '/projects/spell-brigade', '/projects/tcgdoku', '/game']) {
    assert.equal(await preview(pathname), indexHtml, `${pathname} was rewritten`);
  }
  const json = new Response('{}', { headers: { 'content-type': 'application/json' } });
  assert.equal(await handler(new Request('https://azoni.ai/'), { next: async () => json }), json);
});
