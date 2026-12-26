// Sitemap dates from git. scripts/build.cjs runs this after the CRA build has copied
// public/sitemap.xml into build/. public/sitemap.xml stays the list of URLs (and
// tests/seo-coverage.test.cjs reads it); this step rewrites only the copy in build/:
// each URL's <lastmod> becomes the date of the newest commit that changed one of its
// source files below, and <priority> is dropped. Everything else stays as it is.
//
// What counts for a URL: its page component and the components it draws, and the data
// files whose content it shows (with the data those files import); for /resume also
// the PDF. Stylesheets don't count, because a styling change doesn't change what the
// page says. Left out too, so that a shared change doesn't re-date every page: the
// shared shell (SHELL), the helpers in src/utils and src/hooks, data fetched live
// (such as the GitHub activity), and consulting.js or profile.js on a page that reads
// only the contact details and links the header and footer show too.
//
// This step never fails the build. When git can't answer (a shallow clone, git
// missing, an error), a URL keeps its lastmod from public/sitemap.xml and the build
// log says why. scripts/sitemap-dates.test.cjs keeps the lists in step with the
// sitemap and the pages.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

// Every project page is drawn by ProjectDetail from the same data.
const PROJECT_PAGE = [
  'src/pages/ProjectDetail.jsx',
  'src/components/WorkPreview.jsx',
  'src/components/home/cardArt.jsx',
  'src/data/projects.js',
  'src/data/workStories.js',
  'src/data/timeline.js',
];

const SOURCES = {
  '/': [
    'src/pages/Home.jsx',
    'src/components/home/AgentRun.jsx',
    'src/components/home/ProjectHand.jsx',
    'src/components/home/YearOfDots.jsx',
    'src/components/home/cardArt.jsx',
    'src/data/timeline.js',
    'src/data/agentRun.js',
  ],
  '/agents': ['src/pages/Agents.jsx', 'src/components/home/AgentRun.jsx', 'src/data/agentRun.js'],
  '/about': ['src/pages/About.jsx', 'src/data/profile.js'],
  '/resume': ['src/pages/Resume.jsx', 'src/data/resume.js', 'public/CharltonResume.pdf'],
  '/projects': [
    'src/pages/Projects.jsx',
    'src/components/ProductCard.jsx',
    'src/components/WorkPreview.jsx',
    'src/components/home/cardArt.jsx',
    'src/data/projects.js',
    'src/data/workStories.js',
    'src/data/timeline.js',
    'src/data/profile.js',
  ],
  '/projects/*': PROJECT_PAGE,
  '/services': ['src/pages/Services.jsx', 'src/data/consulting.js', 'src/data/timeline.js', 'src/data/profile.js'],
  '/contact': ['src/pages/Contact.jsx'],
  '/chat': ['src/pages/Chat.jsx'],
  // Only the code changes view is shown on /live; its hidden views aren't listed.
  '/live': [
    'src/pages/Live.jsx',
    'src/pages/Commits.jsx',
    'src/components/home/CommitStats.jsx',
    'src/components/SecondaryPageLinks.jsx',
  ],
  '/privacy': ['src/pages/Privacy.jsx', 'src/components/SecondaryPageLinks.jsx'],
};

// Shared by every page, so never listed.
const SHELL = [
  'public/index.html',
  'src/index.js',
  'src/App.jsx',
  'src/components/Layout.jsx',
  'src/components/Navbar.jsx',
  'src/components/Footer.jsx',
  'src/components/Seo.jsx',
  'src/components/NotFound.jsx',
];

// Data files that pages also read for the contact details and links in the header and
// footer. A page lists one only when it shows more of it than that.
const SHARED_DETAILS = ['src/data/consulting.js', 'src/data/profile.js'];

const sourcesFor = (pathname) => SOURCES[pathname] || (pathname.startsWith('/projects/') ? SOURCES['/projects/*'] : undefined);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Runs git in the repo. GIT_NO_LAZY_FETCH keeps a partial clone from downloading
// missing objects: git fails instead, and the URL keeps its date.
function runGit(args) {
  const result = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', timeout: 30000, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git ${args[0]} exited with ${result.status}: ${String(result.stderr).trim().split(/\r?\n/)[0]}`);
  return String(result.stdout).trim();
}

const locPaths = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

// Each path's date from git, or why it keeps its date: { dates, kept: { reason: [paths] } }.
function gitDates(pathnames, git = runGit) {
  const dates = {};
  const kept = {};
  const keep = (reason, ...paths) => { kept[reason] = [...(kept[reason] || []), ...paths]; };
  let shallow;
  try {
    shallow = git(['rev-parse', '--is-shallow-repository']);
  } catch (error) {
    keep(`git can't read the history (${error.message})`, ...pathnames);
    return { dates, kept };
  }
  if (shallow !== 'false') {
    keep(shallow === 'true' ? 'the clone is shallow, so its history is incomplete' : `git gave "${shallow}" when asked whether the clone is shallow`, ...pathnames);
    return { dates, kept };
  }
  for (const pathname of pathnames) {
    const files = sourcesFor(pathname);
    if (!files) {
      keep('no list of source files in scripts/sitemap-dates.cjs', pathname);
      continue;
    }
    try {
      const date = git(['log', '-1', '--format=%cs', '--', ...files]);
      if (DATE.test(date)) dates[pathname] = date;
      else keep(date ? `git gave "${date}" instead of a date` : 'no commit changed its source files', pathname);
    } catch (error) {
      keep(error.message, pathname);
    }
  }
  return { dates, kept };
}

// The sitemap with each dated URL's new <lastmod>, and without <priority>.
function datedSitemap(xml, dates) {
  return xml.replace(/<url>([\s\S]*?)<\/url>/g, (block, inner) => {
    let out = inner.replace(/\s*<priority>[^<]*<\/priority>/g, '');
    const loc = (out.match(/<loc>([^<]*)<\/loc>/) || [])[1];
    const date = dates[new URL(loc).pathname];
    if (date) {
      out = /<lastmod>/.test(out)
        ? out.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${date}</lastmod>`)
        : out.replace('</loc>', `</loc><lastmod>${date}</lastmod>`);
    }
    return `<url>${out}</url>`;
  });
}

// Rewrites build/sitemap.xml. Never throws: on any problem it logs one line and leaves
// the file as the build copied it.
function updateBuildSitemap({ file = path.join(ROOT, 'build', 'sitemap.xml'), git = runGit, log = console.log, fsApi = fs } = {}) {
  try {
    const xml = fsApi.readFileSync(file, 'utf8');
    const pathnames = locPaths(xml);
    const { dates, kept } = gitDates(pathnames, git);
    fsApi.writeFileSync(file, datedSitemap(xml, dates));
    for (const [reason, paths] of Object.entries(kept)) {
      const which = paths.length === pathnames.length ? 'every URL' : paths.join(', ');
      log(`sitemap: ${which} kept the lastmod from public/sitemap.xml: ${reason}`);
    }
    const newest = Object.values(dates).sort().pop();
    log(`sitemap: lastmod from git for ${Object.keys(dates).length} of ${pathnames.length} URLs${newest ? ` (newest ${newest})` : ''}; <priority> dropped`);
  } catch (error) {
    log(`sitemap: left build/sitemap.xml as the build copied it: ${error && error.message}`);
  }
}

module.exports = { SOURCES, SHELL, SHARED_DETAILS, sourcesFor, gitDates, datedSitemap, updateBuildSitemap };
