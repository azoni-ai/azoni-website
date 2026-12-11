// The products and figures on the home page. Every date and number here has a
// source a visitor can open; write the source down when you change one. The
// assistant's copy is PRODUCT_FACTS in netlify/functions/chat-core.js, and
// tests/chat-consulting.test.cjs fails if the two disagree.

// What Charlton works on now. `start` is the first commit (azoni.ai: the day the
// domain was registered). Checked 2026-12-10. Only entries with an image get a
// place on the home page.
export const timeline = [
  {
    id: 'fab-stats', name: 'FaB Stats', start: [2026, 2, 23],
    summary: 'Match tracking for the card game Flesh and Blood. Players log matches, compare matchups and climb leaderboards, and a one-click import means nobody types matches in by hand.',
    link: { to: '/projects/fab-stats', label: 'How I built FaB Stats' },
    // Cropped above the panels that list real players.
    image: { src: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page, showing 3,976 players and 1.7 million matches.', width: 1425, height: 500 },
  },
  {
    id: 'old-ways-today', name: 'Old Ways Today', start: [2025, 4, 17],
    summary: 'A guide to non-toxic household goods, with an assistant. My code checks every product link the AI gives before it shows.',
    link: { to: '/projects/old-ways-today', label: 'How I built Old Ways Today' },
    image: { src: '/images/home-oldways.jpg', alt: 'The Old Ways Today home page.', width: 1280, height: 481 },
  },
  {
    id: 'bumblejax', name: 'BumbleJax', start: [2026, 8],
    summary: 'A Seattle print shop’s online store for fine art prints. I’m one of the engineers on the platform it runs on.',
    link: { href: 'https://www.bumblejax.com/', label: 'Visit bumblejax.com' },
    image: { src: '/images/home-bumblejax.jpg', alt: 'The BumbleJax storefront.', width: 1280, height: 481 },
  },
  {
    id: 'azoni-ai', name: 'azoni.ai', start: [2025, 1, 17],
    summary: 'This site, its assistant and the agents behind it.',
    link: { to: '/projects/azoni-ai', label: 'How I built azoni.ai' },
  },
];

// Labels on the contribution chart: each is the first commit of a public repo.
//   github.com/azoni/azoni-mcp, fab-stats, claude-usage-meter
export const firstCommits = [
  { date: '2026-01-28', label: 'Agent tool server', side: 'left' },
  { date: '2026-02-23', label: 'FaB Stats' },
  { date: '2026-11-03', label: 'Claude usage meter', side: 'left' },
];

// What the AI section states, as of PROOF_CHECKED.
//   matches       fabstats.net home page, same as app-stats
//   commits       git rev-list --count --no-merges HEAD, in github.com/azoni/fab-stats
//   withClaude    git log --no-merges -i --grep='co-authored-by: claude' --format=%h | wc -l
// Its first entry comes from file dates: OpenSea script 2024-12-06, GPT-4 app
// 2024-12-19, Flashbots 2024-12-28, Solana 2025-01-10; the Discord README was
// published 2025-03-13.
export const PROOF_CHECKED = 'December 10, 2026';
export const fabStatsProof = { matches: 1671696, commits: 1415, withClaude: 1327 };
