// Unknown URLs return HTTP 404 (public/_redirects ends with `/* /index.html 404`),
// so every real route needs its own 200 rule above that line, or a 301 to its page
// when the route only redirects. This test reads the routes from src/App.jsx and the
// project ids from src/data/projects.js and fails when one of them would be served
// as a 404.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { listedPages, pageFile } = require('../scripts/prerender.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const routes = [...read('src/App.jsx').matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]);
const projectIds = [...read('src/data/projects.js').matchAll(/^ {4}id: '([a-z0-9-]+)',\r?$/gm)].map((m) => m[1]);
const rules = read('public/_redirects')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [from, to, status = '301'] = line.split(/\s+/);
    return { from, to, status: status.replace(/!$/, '') };
  });

const catchAllIndex = rules.findIndex((r) => r.from === '/*');
const beforeCatchAll = rules.slice(0, catchAllIndex);
// A page the sitemap lists has its own drawn file (scripts/prerender.cjs). Any other route gets the empty app shell.
const listed = listedPages();
const servedFrom = (page) => (listed.includes(page) ? pageFile(page) : '/index.html');
const appRule = (from) => beforeCatchAll.find((r) => r.from === from && r.to === servedFrom(from) && r.status === '200');
const ruleFor = (from) => beforeCatchAll.find((r) => r.from === from);

test('the parsers found the routes, the project ids and the rules', () => {
  assert.ok(routes.length >= 20, `only ${routes.length} routes parsed from App.jsx`);
  assert.ok(routes.includes('*'), 'App.jsx should keep its NotFound catch-all');
  assert.ok(projectIds.length >= 20, `only ${projectIds.length} project ids parsed from projects.js`);
  assert.ok(rules.length > 0);
});

test('unknown URLs get the app shell with a 404 status, and nothing follows that rule', () => {
  assert.notEqual(catchAllIndex, -1, 'missing the /* catch-all');
  assert.deepEqual(rules[catchAllIndex], { from: '/*', to: '/index.html', status: '404' });
  assert.equal(catchAllIndex, rules.length - 1, 'the /* rule must be the last rule');
  assert.equal(rules.filter((r) => r.from === '/*').length, 1);
});

// Routes that only redirect inside the app (<Navigate to="..." replace />) get a 301 to the
// same page in _redirects, so readers that skip JavaScript are sent there too.
const navigateTo = Object.fromEntries([...read('src/App.jsx').matchAll(/<Route\s+path="([^"]+)"\s+element=\{<Navigate to="([^"]+)" replace \/>\}/g)].map((m) => [m[1], m[2]]));
// Exempt: the file exists, so Netlify serves it before any rule, and a forced rule on the catch-all's target could loop.
const SERVED_FILE = '/index.html';

test('every page in the sitemap is served from its own drawn file, and / skips index.html', () => {
  assert.ok(listed.length >= 20, `only ${listed.length} pages parsed from sitemap.xml`);
  assert.deepEqual(listed.filter((page) => !appRule(page)), []);
  // Without the ! Netlify would serve index.html, the empty shell, at /.
  assert.match(read('public/_redirects'), /^\/ +\/pages\/home\.html +200!\r?$/m);
});

test('every static route in App.jsx has a 200 rule, or a 301 when it only redirects', () => {
  const statics = routes.filter((r) => r !== '*' && !r.includes(':'));
  assert.ok(Object.keys(navigateTo).length >= 5, `only ${Object.keys(navigateTo).length} redirect-only routes parsed`);
  const missing = statics.filter((r) => !navigateTo[r] && !appRule(r));
  assert.deepEqual(missing, [], `routes without a 200 rule: ${missing.join(', ')}`);
  const wrong = statics.filter((r) => navigateTo[r] && r !== SERVED_FILE).filter((r) => {
    const rule = ruleFor(r);
    return !rule || rule.status !== '301' || rule.to !== navigateTo[r] || !appRule(rule.to);
  });
  assert.deepEqual(wrong, [], `redirect-only routes without a 301 to their page: ${wrong.join(', ')}`);
});

test('/index.html goes to the home page inside the app and has no rule in _redirects', () => {
  assert.equal(navigateTo[SERVED_FILE], '/', 'App.jsx should send /index.html to /');
  assert.deepEqual(rules.filter((r) => r.from === SERVED_FILE), [], '_redirects should have no rule for /index.html');
});

test('the nav labels typed as addresses go to their pages', () => {
  assert.deepEqual(ruleFor('/work'), { from: '/work', to: '/projects', status: '301' });
  assert.deepEqual(ruleFor('/ai'), { from: '/ai', to: '/agents', status: '301' });
  assert.deepEqual(ruleFor('/consulting'), { from: '/consulting', to: '/services', status: '301' });
});

test('every route with a parameter has a 200 rule, or a rule for each project page', () => {
  const missing = [];
  for (const route of routes.filter((r) => r.includes(':'))) {
    const prefix = route.slice(0, route.indexOf('/:'));
    if (appRule(`${prefix}/*`)) continue;
    if (prefix === '/projects') {
      for (const id of projectIds) if (!ruleFor(`/projects/${id}`)) missing.push(`/projects/${id}`);
      continue;
    }
    missing.push(route);
  }
  assert.deepEqual(missing, [], `no rule for: ${missing.join(', ')}`);
});

test('every project page is served directly or redirected to a served page', () => {
  for (const id of projectIds) {
    const rule = ruleFor(`/projects/${id}`) || appRule('/projects/*');
    assert.ok(rule, `/projects/${id} has no rule`);
    if (rule.status === '200') continue;
    assert.equal(rule.status, '301', `/projects/${id} should be a 200 or a 301`);
    assert.ok(appRule(rule.to), `/projects/${id} redirects to ${rule.to}, which has no 200 rule`);
  }
});

test('internal 301 targets are pages that are served', () => {
  const internal = beforeCatchAll.filter((r) => r.status === '301' && r.to.startsWith('/') && !/\.[a-z]+$/i.test(r.to));
  const broken = internal.filter((r) => !appRule(r.to)).map((r) => `${r.from} -> ${r.to}`);
  assert.deepEqual(broken, [], `redirects to unserved pages: ${broken.join(', ')}`);
});

test('the old /live view routes go to plain /live', () => {
  const app = read('src/App.jsx');
  for (const from of ['/activity', '/commits', '/leaderboard']) {
    assert.ok(app.includes(`<Route path="${from}" element={<Navigate to="/live" replace />} />`), `${from} should redirect to /live`);
  }
});

test('the chat button is on the public pages: App.jsx mounts it once, outside the routes', () => {
  const app = read('src/App.jsx');
  assert.equal((app.match(/<FloatingAssistant \/>/g) || []).length, 1, 'App.jsx should mount the chat button once');
  assert.ok(app.indexOf('<FloatingAssistant />') > app.indexOf('</Routes>'), 'the chat button should sit outside the routes, so it stays open for the next page');
});

test('every 200 rule to the app belongs to a route or a project page', () => {
  const toApp = beforeCatchAll.filter((r) => r.status === '200' && (r.to === '/index.html' || r.to.startsWith('/pages/')));
  const known = new Set(routes.filter((r) => r !== '*' && !r.includes(':')));
  for (const route of routes.filter((r) => r.includes(':'))) known.add(`${route.slice(0, route.indexOf('/:'))}/*`);
  for (const id of projectIds) known.add(`/projects/${id}`);
  const stale = toApp.filter((r) => !known.has(r.from)).map((r) => r.from);
  assert.deepEqual(stale, [], `200 rules for routes that no longer exist: ${stale.join(', ')}`);
  // A route that only redirects has its 301, and Netlify uses the first rule that matches.
  const redirectOnly = toApp.filter((r) => navigateTo[r.from]).map((r) => r.from);
  assert.deepEqual(redirectOnly, [], `200 rules for routes that only redirect: ${redirectOnly.join(', ')}`);
});
