// The home page timeline and the figures beside it. Every date and number here
// has a source a visitor can open; write the source down when you change one.

// Month numbers are 1-12. `start` is the first day of that month unless a day is
// given; `end` runs to the last day of its month. No `end` means still running.
//
// Start dates, checked 2026-12-10:
//   azoni-ai        azoni.ai registered 2025-01-17; first site commit 2025-01-27
//   old-ways-today  first commit of github.com/azoni/oldwaystoday, 2025-04-17
//   fab-stats       first commit of github.com/azoni/fab-stats, 2026-02-23
//   bumblejax       Charlton's own commit history
//   first-ai-apps   file dates of the scripts (OpenSea 2024-12-06, Flashbots
//                   2024-12-28, Solana 2025-01-10) and the GPT-4 app (2024-12-19);
//                   the Discord README was published 2025-03-13
//   the rest        src/data/profile.js
export const TIMELINE_START = 2016;

export const timeline = [
  {
    id: 'azoni-ai', name: 'azoni.ai', what: 'The assistant and agents behind this site', start: [2025, 1, 17],
    fact: 'Try its assistant',
    story: 'This site runs on the same agent stack as my other apps. The assistant is told to answer questions about me only from records I wrote or checked, and every agent I run calls one shared, authenticated tool API.',
    link: { to: '/projects/azoni-ai', label: 'How I built it' },
  },
  {
    id: 'old-ways-today', name: 'Old Ways Today', what: 'Guide to non-toxic household goods', start: [2025, 4, 17],
    fact: 'Code checks every link its AI gives',
    story: 'A wellness site about non-toxic household alternatives. Its assistant streams answers from a curated knowledge base, and my code checks every product link before it renders.',
    link: { to: '/projects/old-ways-today', label: 'How I built it' },
    image: { src: '/images/home-oldways.jpg', alt: 'The Old Ways Today home page.', width: 1280, height: 496 },
  },
  {
    id: 'fab-stats', name: 'FaB Stats', what: 'Match tracking for a trading card game', start: [2026, 2, 23],
    fact: '1.67 million matches tracked',
    story: 'I built FaB Stats because the Flesh and Blood community argued about the meta with no shared data. Players log matches, compare matchup win rates and climb leaderboards, and a one-click import means nobody types matches in by hand.',
    link: { to: '/projects/fab-stats', label: 'How I built it' },
    // Cropped above the panels that list real players.
    image: { src: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page.', width: 1280, height: 496 },
  },
  {
    id: 'bumblejax', name: 'BumbleJax', what: 'Online store for a Seattle print shop', start: [2026, 8],
    fact: 'I work on its platform',
    story: 'A Seattle print shop’s online store for museum-quality fine art prints. I’m one of the engineers on the platform it runs on.',
    link: { href: 'https://www.bumblejax.com/', label: 'Visit bumblejax.com' },
    image: { src: '/images/home-bumblejax.jpg', alt: 'The BumbleJax storefront.', width: 1280, height: 538 },
  },
  {
    id: 'first-ai-apps', name: 'Crypto scripts and AI apps', what: 'Where my AI work started', start: [2024, 12, 6], end: [2025, 3],
    fact: 'GPT-4 chat app in December 2024',
    story: 'In December 2024 I was writing crypto scripts for OpenSea, Flashbots and Solana, and built a GPT-4 chat app in the same weeks. By March 2025 I had a Discord assistant that read my calendar, summarized files and remembered facts about people.',
    link: { href: 'https://github.com/azoni/azoniAi-discord', label: 'What the Discord assistant did' },
  },
  {
    id: 'capital-one', name: 'Capital One', what: 'Senior software engineer', start: [2022, 11], end: [2023, 11],
    fact: 'Test automation on AWS',
    story: 'I developed Python microservices for test automation on AWS Lambda and S3, and mentored an intern who shipped a test automation tool for the team.',
  },
  {
    id: 'dustbunny', name: 'Dustbunny', what: 'NFT bidding bot I built and ran', start: [2021, 9], end: [2022, 6],
    fact: '2,500 requests a minute',
    story: 'A distributed bidding bot: 50 Dockerized workers with Redis-backed coordination. Eventually the marketplace cooled and I shut it down.',
    link: { to: '/projects/dustbunny', label: 'Project notes' },
  },
  {
    id: 't-mobile', name: 'T-Mobile', what: 'Software Engineer II', start: [2018, 6], end: [2022, 4],
    fact: 'Cut a team’s manual work by about 80%',
    story: 'I built an internal automation application that reduced a team’s manual workload by about 80%, developed Python/Django services and migrated a frontend to Angular.',
  },
  {
    id: 'oli-fitness', name: 'OLI Fitness', what: 'Co-founder and technical lead', start: [2016, 1], end: [2018, 3],
    fact: 'Published at ACM CHI 2017',
    story: 'I led a team of five building computer vision software with the Kinect SDK that gave people real-time exercise feedback. We published an extended abstract at ACM CHI 2017 and reached the Princeton Tiger Launch finals.',
    link: { to: '/projects/oli-fitness', label: 'Project notes' },
  },
];

// Contributions shown on the public profile, github.com/azoni, for each year.
// Private repositories are not in them; the live total in the github-stats
// function includes those, so it is higher.
// Recheck: https://github.com/users/azoni/contributions?from=2026-01-01&to=2026-12-31
export const publicContributions = [
  [2016, 116], [2017, 61], [2018, 22], [2019, 0], [2020, 0], [2021, 101],
  [2022, 30], [2023, 0], [2024, 40], [2025, 168], [2026, 3584],
];

// What the proof section states, as of PROOF_CHECKED.
//   matches       fabstats.net home page, same as app-stats
//   commits       git rev-list --count --no-merges HEAD, in github.com/azoni/fab-stats
//   withClaude    git log --no-merges -i --grep='co-authored-by: claude' --format=%h | wc -l
export const PROOF_CHECKED = 'December 10, 2026';
export const fabStatsProof = { matches: 1671696, commits: 1415, withClaude: 1327 };

const lastDay = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

// A date as a fraction of a year: [2026, 2, 23] is about 2026.15.
export function yearFraction([year, month, day = 1]) {
  const start = Date.UTC(year, 0, 1);
  return year + (Date.UTC(year, month - 1, day) - start) / (Date.UTC(year + 1, 0, 1) - start);
}

// Left and right edges of a bar as fractions of the axis, 0 to 1.
export function barSpan(entry, now = new Date()) {
  const today = yearFraction([now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()]);
  const width = today - TIMELINE_START;
  const end = entry.end ? yearFraction([...entry.end, lastDay(...entry.end)]) : today;
  return { from: (yearFraction(entry.start) - TIMELINE_START) / width, to: (end - TIMELINE_START) / width };
}

// The axis years up to now, each with its position on the axis.
export function axisYears(now = new Date()) {
  const { to } = barSpan({ start: [TIMELINE_START, 1] }, now);
  const today = yearFraction([now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()]);
  const years = [];
  for (let year = TIMELINE_START; year < today; year += 1) years.push({ year, at: ((year - TIMELINE_START) / (today - TIMELINE_START)) * to });
  return years;
}
