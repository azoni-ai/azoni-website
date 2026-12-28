// Draws every page the sitemap lists once, the way the browser first draws it, and saves each
// one as its own file in build/. Readers that skip JavaScript then get the whole text, and
// visitors see the page before the app has loaded; src/index.js lets React take over from there.
// scripts/build.cjs runs this after the Create React App build. A page that can't be drawn fails
// the build: it would otherwise go out empty, and nobody would notice.
const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src') + path.sep;
const inSource = (file) => file.startsWith(src);

const listedPages = () => [...fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8')
  .matchAll(/<loc>https:\/\/azoni\.ai([^<]*)<\/loc>/g)].map(([, page]) => page || '/');

// public/_redirects serves the page from this file. They sit in a folder of their own, because
// Netlify would also answer /home from a /home.html. index.html stays the empty app shell, for
// every address that isn't listed.
const pageFile = (page) => `/pages${page === '/' ? '/home' : page}.html`;

// Lets Node load src: the code goes through the Babel that react-scripts brings, and a
// stylesheet is only noted, so each page can link its own.
const styles = new Set();
let ready = false;
function loadSource() {
  if (ready) return;
  ready = true;
  process.env.NODE_ENV = 'production';
  const scripts = require.resolve('react-scripts/package.json');
  const near = (name, file) => require.resolve(name, { paths: [path.dirname(file)] });
  const preset = near('babel-preset-react-app', scripts);
  const babel = require(near('@babel/core', scripts));
  const options = {
    babelrc: false,
    configFile: false,
    presets: [
      [near('@babel/preset-env', preset), { targets: { node: 'current' } }],
      [near('@babel/preset-react', preset), { runtime: 'automatic' }],
    ],
  };
  const plain = Module._extensions['.js'];
  const compiled = new Map();
  const load = (module, file) => {
    if (!inSource(file)) return plain(module, file);
    if (!compiled.has(file)) compiled.set(file, babel.transformFileSync(file, options).code);
    return module._compile(compiled.get(file), file);
  };
  Module._extensions['.js'] = load;
  Module._extensions['.jsx'] = load;
  Module._extensions['.css'] = (module, file) => { styles.add(path.relative(src, file).replace(/\\/g, '/')); };
}

async function drawPage(page) {
  loadSource();
  const { createElement } = require('react');
  const { prerenderToNodeStream } = require('react-dom/static');
  const { StaticRouter } = require('react-router-dom');
  // src is loaded again for every page, so `styles` holds what this page imports.
  for (const file of Object.keys(require.cache).filter(inSource)) delete require.cache[file];
  styles.clear();
  const App = require(`${src}App.jsx`).default;
  const problems = [];
  const { prelude } = await prerenderToNodeStream(
    createElement(App, { Router: ({ children }) => createElement(StaticRouter, { location: page }, children) }),
    // The whole page in one piece: React would send a long one in parts, with scripts to join them.
    { onError: (error) => { problems.push(error.message); }, progressiveChunkSize: Infinity },
  );
  const parts = [];
  for await (const part of prelude) parts.push(Buffer.from(part));
  // React puts the page's title and meta tags first. site-og.js writes those into the head.
  const [, head, html] = Buffer.concat(parts).toString('utf8').match(/^((?:<title>[^<]*<\/title>|<(?:meta|link)\b[^>]*>)*)([\s\S]*)$/);

  if (/noindex/.test(head)) problems.push('it is marked noindex, or it is the page for a wrong address');
  if (!/<h1[\s>]/.test(html)) problems.push('it has no main heading');
  // React marks a part that isn't finished with <!--$?-->, <!--$!--> or <!--$~-->.
  if (/<!--\$[^-]|loading-fullscreen/.test(html)) problems.push('part of it was still loading');
  if (problems.length) throw new Error(`${page} can't be drawn: ${problems.join('; ')}`);
  return { html, styles: [...styles] };
}

// The built stylesheets that add this page's styles to the main one, found through their source
// maps. One file has them all today; the biggest match comes first in case webpack splits it.
function pageSheets(build, wanted) {
  const folder = path.join(build, 'static', 'css');
  const sheets = fs.readdirSync(folder).filter((name) => name.endsWith('.css'))
    .map((name) => ({ name, from: JSON.parse(fs.readFileSync(path.join(folder, `${name}.map`), 'utf8')).sources }));
  const inMain = sheets.find(({ name }) => name.startsWith('main.')).from;
  const own = wanted.filter((style) => !inMain.includes(style));
  const left = new Set(own);
  const chosen = sheets.filter(({ from }) => from.length && from.every((style) => own.includes(style)))
    .sort((a, b) => b.from.length - a.from.length)
    .filter(({ from }) => from.filter((style) => left.delete(style)).length);
  if (left.size) throw new Error(`no built stylesheet for ${[...left].join(', ')}`);
  const place = ({ from }) => Math.min(...from.map((style) => own.indexOf(style)));
  return chosen.sort((a, b) => place(a) - place(b)).map(({ name }) => `/static/css/${name}`);
}

function swap(text, pattern, put) {
  const found = text.match(new RegExp(pattern, 'g')) || [];
  if (found.length !== 1) throw new Error(`build/index.html should have ${pattern} once, found ${found.length}`);
  return text.replace(found[0], () => put(found[0]));
}

async function writePages(build, pages = listedPages()) {
  const shell = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
  for (const page of pages) {
    const { html, styles: wanted } = await drawPage(page);
    const links = pageSheets(build, wanted).map((href) => `<link href="${href}" rel="stylesheet">`).join('');
    let out = swap(shell, '<noscript>[\\s\\S]*?</noscript>', () => '');
    // After the main stylesheet, where webpack would add it once the app runs.
    out = swap(out, '<link href="/static/css/main\\.[^>]+>', (main) => main + links);
    out = swap(out, '<div id="root"></div>', () => `<div id="root" data-page="${page}">${html}</div>`);
    const file = path.join(build, pageFile(page));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out);
  }
  return pages.length;
}

if (require.main === module) {
  writePages(path.join(root, 'build')).then(
    (count) => { console.log(`prerender: drew ${count} pages`); process.exit(0); },
    (error) => { console.error(`prerender: ${error.message}`); process.exit(1); },
  );
}

module.exports = { listedPages, pageFile, drawPage, writePages };
