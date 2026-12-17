// scripts/sitemap-dates.cjs dates build/sitemap.xml from git at build time. These tests
// keep its lists in step with public/sitemap.xml and the pages, and check the rewrite and
// the fallback that keeps the dates from public/sitemap.xml when git can't answer.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { SOURCES, SHELL, SHARED_DETAILS, sourcesFor, gitDates, datedSitemap, updateBuildSitemap } = require('./sitemap-dates.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file)) && fs.statSync(path.join(root, file)).isFile();

const publicXml = read('public/sitemap.xml');
const locs = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
const lastmods = (xml) => [...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
const paths = locs(publicXml).map((loc) => new URL(loc).pathname);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Runs updateBuildSitemap on an in-memory copy of public/sitemap.xml.
function update(git, xml = publicXml) {
  let written = null;
  const lines = [];
  const fsApi = { readFileSync: () => xml, writeFileSync: (file, data) => { written = data; } };
  updateBuildSitemap({ file: 'build/sitemap.xml', git, log: (line) => lines.push(line), fsApi });
  return { written, lines };
}

test('every sitemap URL has a list of source files, and every list is used', () => {
  assert.ok(paths.length >= 10, `only ${paths.length} URLs parsed from public/sitemap.xml`);
  const missing = paths.filter((p) => !sourcesFor(p));
  assert.deepEqual(missing, [], `no list of source files for ${missing.join(', ')}`);
  const unused = Object.keys(SOURCES).filter((key) => !paths.some((p) => p === key || (key.endsWith('/*') && p.startsWith(key.slice(0, -1)))));
  assert.deepEqual(unused, [], `lists for URLs the sitemap doesn't have: ${unused.join(', ')}`);
});

test('every listed file exists, and no list holds the shared shell, a helper or a stylesheet', () => {
  for (const file of SHELL) assert.ok(exists(file), `SHELL names ${file}, which doesn't exist`);
  for (const [key, files] of Object.entries(SOURCES)) {
    assert.ok(files.length > 0, `${key} has an empty list`);
    for (const file of files) {
      assert.ok(exists(file), `${key} lists ${file}, which doesn't exist`);
      assert.ok(!SHELL.includes(file), `${key} lists the shared ${file}`);
      assert.ok(!/^src\/(utils|hooks)\//.test(file), `${key} lists the helper ${file}`);
      assert.ok(!file.endsWith('.css'), `${key} lists the stylesheet ${file}; a styling change doesn't re-date a page`);
    }
  }
  assert.deepEqual(SOURCES['/resume'], ['src/pages/Resume.jsx', 'src/data/resume.js', 'public/CharltonResume.pdf']);
});

// The relative imports of a source file, resolved to repo paths.
const IMPORT = /^import\s+(?:[^;'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/gm;
const importsOf = (file) => [...read(file).matchAll(IMPORT)].map(([, spec]) => {
  const base = path.posix.join(path.posix.dirname(file), spec);
  return ['', '.js', '.jsx', '/index.js', '/index.jsx'].map((ext) => base + ext).find(exists) || `${base} (not found)`;
});

test('each list holds the data files that its own files import', () => {
  assert.ok(importsOf('src/pages/Contact.jsx').includes('src/data/consulting.js'), 'the import parser found nothing');
  for (const [key, files] of Object.entries(SOURCES)) {
    const missing = files.filter((file) => /\.jsx?$/.test(file)).flatMap((file) => importsOf(file)
      .filter((target) => target.startsWith('src/data/') && !SHARED_DETAILS.includes(target))
      .filter((target) => !files.includes(target))
      .map((target) => `${target} (imported by ${file})`));
    assert.deepEqual(missing, [], `${key} is missing ${missing.join(', ')}`);
  }
});

// True when git can read this checkout's whole history, the case where the build dates
// every URL. A shallow clone or no git at all falls back instead (tested below).
const fullHistory = () => {
  const result = spawnSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } });
  return result.status === 0 && String(result.stdout).trim() === 'false';
};

test('with git, the output keeps the URLs in order, dates each one YYYY-MM-DD and drops priority', () => {
  const { dates, kept } = gitDates(paths);
  if (fullHistory()) {
    assert.deepEqual(kept, {}, 'git left some URLs undated');
    assert.equal(Object.keys(dates).length, paths.length);
  }
  const out = datedSitemap(publicXml, dates);
  assert.deepEqual(locs(out), locs(publicXml));
  assert.equal(lastmods(out).length, paths.length);
  for (const date of lastmods(out)) assert.match(date, DATE);
  assert.ok(!/<priority>/.test(out), 'priority is still there');
  // Nothing else changes.
  const strip = (xml) => xml.replace(/<lastmod>[^<]*<\/lastmod>/g, '').replace(/\s*<priority>[^<]*<\/priority>/g, '');
  assert.equal(strip(out), strip(publicXml));
});

test('each URL asks git about its own source files and takes the date git gives', () => {
  const asked = [];
  const git = (args) => {
    if (args[0] === 'rev-parse') return 'false';
    asked.push(args.slice(args.indexOf('--') + 1));
    return args.includes('src/data/resume.js') ? '2026-12-15' : '2026-12-14';
  };
  const { written, lines } = update(git);
  assert.equal(asked.length, paths.length);
  assert.deepEqual(asked[paths.indexOf('/resume')], SOURCES['/resume']);
  assert.deepEqual(asked[paths.indexOf('/projects/fab-stats')], SOURCES['/projects/*']);
  assert.deepEqual(lastmods(written), paths.map((p) => (p === '/resume' ? '2026-12-15' : '2026-12-14')));
  assert.deepEqual(lines, [`sitemap: lastmod from git for ${paths.length} of ${paths.length} URLs (newest 2026-12-15); <priority> dropped`]);
});

test('when git fails for a URL, it keeps its lastmod from public/sitemap.xml and the log says why', () => {
  const git = (args) => {
    if (args[0] === 'rev-parse') return 'false';
    if (args.includes('src/pages/Contact.jsx')) throw new Error('git log exited with 128: fatal: bad object');
    if (args.includes('src/pages/Chat.jsx')) return '';
    return '2026-12-01';
  };
  const { written, lines } = update(git);
  const before = Object.fromEntries(paths.map((p, i) => [p, lastmods(publicXml)[i]]));
  const after = Object.fromEntries(paths.map((p, i) => [p, lastmods(written)[i]]));
  for (const p of paths) assert.equal(after[p], ['/contact', '/chat'].includes(p) ? before[p] : '2026-12-01', p);
  assert.ok(!/<priority>/.test(written));
  assert.deepEqual(lines, [
    'sitemap: /contact kept the lastmod from public/sitemap.xml: git log exited with 128: fatal: bad object',
    'sitemap: /chat kept the lastmod from public/sitemap.xml: no commit changed its source files',
    `sitemap: lastmod from git for ${paths.length - 2} of ${paths.length} URLs (newest 2026-12-01); <priority> dropped`,
  ]);
});

test('a shallow clone, or no git at all, keeps every lastmod from public/sitemap.xml with one line saying why', () => {
  const cases = [
    [() => 'true', 'the clone is shallow, so its history is incomplete'],
    [() => { throw new Error('spawnSync git ENOENT'); }, "git can't read the history (spawnSync git ENOENT)"],
  ];
  for (const [git, reason] of cases) {
    const { written, lines } = update(git);
    assert.deepEqual(lastmods(written), lastmods(publicXml));
    assert.deepEqual(locs(written), locs(publicXml));
    assert.ok(!/<priority>/.test(written));
    assert.deepEqual(lines, [`sitemap: every URL kept the lastmod from public/sitemap.xml: ${reason}`, `sitemap: lastmod from git for 0 of ${paths.length} URLs; <priority> dropped`]);
  }
});

test('a problem in the step leaves the sitemap as the build copied it, and never throws', () => {
  const broken = '<urlset><url><loc>not a url</loc><lastmod>2026-01-01</lastmod><priority>1.0</priority></url></urlset>';
  const { written, lines } = update(() => 'false', broken);
  assert.equal(written, null, 'the sitemap was rewritten');
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^sitemap: left build\/sitemap\.xml as the build copied it: /);
  const missing = [];
  updateBuildSitemap({ file: path.join(root, 'no-such-folder', 'sitemap.xml'), git: () => 'false', log: (line) => missing.push(line) });
  assert.equal(missing.length, 1);
  assert.match(missing[0], /^sitemap: left build\/sitemap\.xml as the build copied it: /);
});
