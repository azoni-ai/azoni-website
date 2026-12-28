// scripts/prerender.cjs: what a visitor without JavaScript gets, and what React then takes over.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { drawPage, writePages } = require('../scripts/prerender.cjs');

const words = (html) => html.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

test('a page is drawn with its whole text and names the stylesheets it needs', async () => {
  const home = await drawPage('/');
  assert.match(home.html, /I build software people use, and I keep it running/);
  assert.ok(words(home.html) > 500, `only ${words(home.html)} words`);
  assert.ok(home.styles.includes('styles/home.css'));
  const about = await drawPage('/about');
  assert.ok(about.styles.includes('styles/about-warm.css'));
  assert.ok(!about.styles.includes('styles/home.css'), 'only its own stylesheets');
});

test('an address without a page fails instead of going out as "not found"', async () => {
  await assert.rejects(drawPage('/no-such-page'), /can't be drawn: it is marked noindex/);
});

test('the page lands in its own file, inside the app shell, with its stylesheet after the main one', async (t) => {
  const build = fs.mkdtempSync(path.join(os.tmpdir(), 'prerender-'));
  t.after(() => fs.rmSync(build, { recursive: true, force: true }));
  const css = path.join(build, 'static', 'css');
  fs.mkdirSync(css, { recursive: true });
  const { styles } = await drawPage('/about');
  const sheets = { 'main.1.css': styles.filter((style) => style !== 'styles/about-warm.css'), '2.chunk.css': ['styles/about-warm.css'], '3.chunk.css': ['styles/home.css'] };
  for (const [name, sources] of Object.entries(sheets)) {
    fs.writeFileSync(path.join(css, name), '');
    fs.writeFileSync(path.join(css, `${name}.map`), JSON.stringify({ sources }));
  }
  const shell = '<head><link href="/static/css/main.1.css" rel="stylesheet"></head><body><noscript><p>Short.</p></noscript><div id="root"></div></body>';
  fs.writeFileSync(path.join(build, 'index.html'), shell);

  assert.equal(await writePages(build, ['/about']), 1);
  const html = fs.readFileSync(path.join(build, 'pages', 'about.html'), 'utf8');
  assert.match(html, /<link href="\/static\/css\/main\.1\.css" rel="stylesheet"><link href="\/static\/css\/2\.chunk\.css" rel="stylesheet"><\/head>/);
  assert.match(html, /<body><div id="root" data-page="\/about">[\s\S]*<h1[\s\S]*<\/div><\/body>$/);
  assert.equal(fs.readFileSync(path.join(build, 'index.html'), 'utf8'), shell, 'the shell stays empty for every other address');
});
