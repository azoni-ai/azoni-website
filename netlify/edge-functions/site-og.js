// Link previews for the main pages and the listed project pages. Runs on
// Netlify's edge (Deno) and rewrites the static title and og/twitter tags from
// index.html, so a shared /meet or /projects/fab-stats link shows that page
// instead of the home page card. Edge code cannot import src, so titles copy
// pageTitle in src/components/Seo.jsx and descriptions copy what each page
// passes to <Seo>; tests/site-og.test.cjs checks both against the source.
// og:url and the canonical link are https://azoni.ai plus the path, the same
// canonical Seo.jsx writes. Every page here except /resume also gets a
// <meta name="description"> with its <Seo> description, for readers that skip
// JavaScript. src/index.js removes the canonical and the description before
// React renders (createRoot can't adopt them), so the page never carries two.
// Like Seo.jsx, a noindex page gets no canonical.
// Any failure returns the upstream response untouched.

const PAGES = {
  '/': {
    title: 'Charlton Smith · Principal AI engineer',
    description: 'I build software people use, and I keep it running. Agents write most of my code, and I decide what goes live. Principal AI engineer in the Seattle area.',
  },
  '/meet': {
    title: 'Book a call with Charlton Smith',
    description: 'A 30-minute call with Charlton Smith, principal AI engineer.',
    noIndex: true,
  },
  '/agents': {
    title: 'How I build with agents · Charlton Smith',
    description: 'Agents write most of my code, other agents check it, and I decide what goes live. One real day of it, agent by agent, and the rules I work by.',
  },
  '/about': {
    title: 'About · Charlton Smith',
    description: 'From college hackathons and co-founding OLI Fitness to T-Mobile, Capital One and the AI products I build and run now.',
  },
  '/resume': {
    title: 'Resume · Charlton Smith',
    description: "Charlton Smith's resume. Software engineer building AI products and full-stack systems.",
  },
  '/services': {
    title: 'Consulting · Charlton Smith',
    description: 'Software and AI consulting through Azoni LLC: AI and workflow automation, software for your business, and hands-on engineering help.',
  },
  '/contact': {
    title: 'Contact · Charlton Smith',
    description: 'Email Charlton Smith at charlton@azoni.ai. A few lines is enough.',
  },
  '/projects': {
    title: 'Work · Charlton Smith',
    description: 'Work by Charlton Smith at T-Mobile and Capital One, the ventures Dustbunny and OLI Fitness, and the products Charlton builds and runs now, such as FaB Stats.',
  },
  '/chat': {
    title: 'Ask Azoni AI · Charlton Smith',
    description: 'Explore Charlton Smith’s work, talk through a software or AI idea, or look under the hood of Azoni AI.',
  },
  '/live': {
    title: 'Code changes · Charlton Smith',
    description: "Charlton Smith's GitHub contribution totals across the whole account, private work included, and recent commits from public projects.",
  },
  '/privacy': {
    title: 'Privacy · Charlton Smith',
    description: "How Charlton Smith's website handles call bookings, assistant conversations, error reports, game accounts and visit counts.",
  },
  // Every listed project (visibility 'featured' or 'other' in src/data/projects.js)
  // and no other. The description is the page's <Seo> description: the project's
  // Work summary in src/data/workStories.js, else its description.
  '/projects/dustbunny': {
    title: 'Dustbunny · Charlton Smith',
    description: 'An NFT bidding bot I founded and ran across 50 machines, coordinated through Redis. It handled about 2,500 requests a minute, and I kept adapting its strategy as other bots changed theirs.',
  },
  '/projects/oli-fitness': {
    title: 'OLI Fitness · Charlton Smith',
    description: 'I co-founded OLI Fitness as a student at UW Tacoma. A Kinect tracked 25 joints as you lifted and flagged risky form during the set. The work became an ACM CHI 2017 extended abstract.',
  },
  '/projects/fab-stats': {
    title: 'FaB Stats · Charlton Smith',
    description: 'I built FaB Stats because players of Flesh and Blood, a trading card game, argued about which decks win with no shared data. Players log matches, compare matchup win rates and climb leaderboards, and a one-click import from GEM, the game’s official tournament site, saves them from typing matches in by hand.',
  },
  '/projects/azoni-ai': {
    title: 'azoni.ai assistant and tool server · Charlton Smith',
    description: 'The assistant on this site answers questions about my work from facts I wrote or checked. My apps and agents call one tool server for data, with access keys and rate limits, and its code is public.',
  },
  '/projects/old-ways-today': {
    title: 'Old Ways Today · Charlton Smith',
    description: 'A guide to non-toxic household goods. Its assistant answers from the site’s own notes and product list; it names the products, and code adds their links.',
  },
  '/projects/row-crew': {
    title: 'Row Crew · Charlton Smith',
    description: 'Rowing alone on a machine gets boring. In Row Crew everyone’s meters move one boat around the world, and Claude reads the numbers from a photo of the machine’s screen.',
  },
  '/projects/creator-prints': {
    title: 'Creator Prints · Charlton Smith',
    description: 'A shop I founded for wall art by invited photographers, illustrators and artists, printed and finished to order from each creator’s original file. Every sale pays the artist.',
  },
  '/projects/bumblejax': {
    title: 'BumbleJax · Charlton Smith',
    description: 'A Seattle print shop’s online store for fine art prints. I’m one of the engineers on the platform it runs on.',
  },
  '/projects/embedroute': {
    title: 'EmbedRoute · Charlton Smith',
    description: 'One OpenAI-compatible API for several embedding providers, using your own provider keys, with a Lab for comparing models on your own data.',
  },
  '/projects/bench-only': {
    title: 'Bench Only · Charlton Smith',
    description: 'A strength training app that writes each workout from your history and recent fatigue. It works offline and syncs when you’re back online.',
  },
  '/projects/hashmaps': {
    title: 'HashMaps · Charlton Smith',
    description: 'A hashtag generator that combined image analysis with location data. It won 1st place at the T-Mobile Big Data Hackathon.',
  },
};

// Keep in step with PAGES.
export const config = {
  path: [
    '/', '/agents', '/meet', '/about', '/resume', '/services', '/contact', '/projects', '/chat', '/live', '/privacy',
    '/projects/dustbunny', '/projects/oli-fitness', '/projects/fab-stats', '/projects/azoni-ai',
    '/projects/old-ways-today', '/projects/embedroute', '/projects/bench-only', '/projects/hashmaps',
    '/projects/creator-prints', '/projects/bumblejax', '/projects/row-crew',
  ],
};

const SITE = 'https://azoni.ai';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Replace an existing tag, or inject it before </head> when missing.
function upsert(html, findRe, tag) {
  if (findRe.test(html)) return html.replace(findRe, () => tag);
  return html.replace(/<\/head>/i, () => `${tag}\n  </head>`);
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta\\s[^>]*?${attr}=["']${key}["'][^>]*>`, 'i');
  return upsert(html, re, `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`);
}

function setTitle(html, value) {
  return upsert(html, /<title[^>]*>[\s\S]*?<\/title>/i, `<title>${escapeHtml(value)}</title>`);
}

function setCanonical(html, href) {
  return upsert(html, /<link\s[^>]*?rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(href)}" />`);
}

// pathname has no trailing slash, except the home page's '/'.
function rewrite(html, pathname) {
  const page = PAGES[pathname];
  if (!page) return null;
  const url = `${SITE}${pathname}`;
  let out = html;
  out = setTitle(out, page.title);
  // /resume is served as before, without this tag.
  if (pathname !== '/resume') out = setMeta(out, 'name', 'description', page.description);
  out = setMeta(out, 'property', 'og:title', page.title);
  out = setMeta(out, 'property', 'og:description', page.description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'name', 'twitter:title', page.title);
  out = setMeta(out, 'name', 'twitter:description', page.description);
  if (!page.noIndex) out = setCanonical(out, url);
  return out;
}

const handler = async (request, context) => {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;

  const untouched = response.clone();
  try {
    const pathname = new URL(request.url).pathname.replace(/(.)\/+$/, '$1');
    const out = rewrite(await response.text(), pathname);
    if (!out) return untouched;

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    // Keep the upstream cache header (max-age=0 for the SPA shell): a browser
    // that caches this HTML would keep pointing at old chunk hashes after a deploy.
    return new Response(out, { status: response.status, headers });
  } catch {
    return untouched;
  }
};

export default handler;
