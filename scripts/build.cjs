// npm run build: the CRA build with only the public REACT_APP_* variables, the sitemap dates, the listed pages drawn ahead of time, then the bundle scan.
// CRA inlines every REACT_APP_* variable into the bundle when a dependency reads process.env as
// a whole, so a server secret that carries the prefix would otherwise ship to every browser.
const { spawnSync } = require('child_process');
const { publicBuildEnv, main: checkBundle } = require('./check-bundle-secrets.cjs');

const path = require('path');

// Route, SEO and rules guards first: _redirects ends in a 404 catch-all, so a route without its
// own 200 rule would ship with a 404 status; firestore.rules is deployed by hand, so its check
// runs here. All three tests only read files.
const guard = spawnSync(process.execPath, ['--test', ...['route-coverage', 'seo-coverage', 'firestore-rules'].map((name) => path.join(__dirname, '..', 'tests', `${name}.test.cjs`))], { stdio: 'inherit' });
if (guard.status !== 0) process.exit(guard.status ?? 1);

const { env, leftOut } = publicBuildEnv(process.env);
if (leftOut.length) {
  console.warn(`build: left out ${leftOut.join(', ')} (not on the public REACT_APP_ list; server code should read a name without the prefix)`);
}

const build = spawnSync(process.execPath, [require.resolve('react-scripts/bin/react-scripts.js'), 'build'], { stdio: 'inherit', env });
if (build.status !== 0) process.exit(build.status ?? 1);

// build/sitemap.xml gets its lastmod dates from git (scripts/sitemap-dates.cjs). This step never
// fails the build: on any problem it says why and leaves the sitemap as copied from public/.
try {
  require('./sitemap-dates.cjs').updateBuildSitemap();
} catch (error) {
  console.log(`sitemap: left build/sitemap.xml as the build copied it: ${error && error.message}`);
}

// Each page the sitemap lists, drawn into its own file. The drawing sees the public variables and
// what Node itself needs, so nothing private can end up in a page.
const pageEnv = Object.fromEntries(Object.entries(env).filter(([name]) => /^(REACT_APP_\w+|PATH|SYSTEMROOT|TEMP|TMP)$/i.test(name)));
const pages = spawnSync(process.execPath, [path.join(__dirname, 'prerender.cjs')], { stdio: 'inherit', env: pageEnv });
if (pages.status !== 0) process.exit(pages.status ?? 1);

process.exitCode = checkBundle(process.argv.slice(0, 2), env);
