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

// The hand of cards at the top of the home page, left to right. The middle card
// sits on top and leads on phones. `art` picks the picture in cardArt.jsx;
// `table` and `ink` are the card's colours.
export const hand = [
  { art: 'usage-meter', name: 'Usage meter', line: 'A plugin that shows how much of your Claude plan you’ve used, and when it resets.', fact: 'Free to install', href: 'https://github.com/azoni/claude-usage-meter', table: '#7a2415', ink: '#ffe7dc' },
  { art: 'bench-only', name: 'Bench Only', line: 'Writes your strength program from what you lifted last time.', fact: 'Works with no signal', to: '/projects/bench-only', table: '#22281a', ink: '#f3f7dc' },
  { art: 'old-ways-today', name: 'Old Ways Today', line: 'A guide to non-toxic household goods, with an AI assistant.', fact: 'Code checks every link', to: '/projects/old-ways-today', table: '#75541b', ink: '#fff4dc' },
  { art: 'fab-stats', name: 'FaB Stats', line: 'Match tracking for Flesh and Blood. Import a whole tournament in one click.', fact: null, to: '/projects/fab-stats', table: '#f2c01d', ink: '#191712' },
  { art: 'bumblejax', name: 'BumbleJax', line: 'A Seattle print shop’s online store. I’m one of the engineers on its platform.', fact: 'bumblejax.com', href: 'https://www.bumblejax.com/', table: '#b3183f', ink: '#ffffff' },
  { art: 'row-crew', name: 'Row Crew', line: 'Everyone’s rowing meters add up to one shared lap of the planet.', fact: '40,075 km to go round', to: '/projects/row-crew', table: '#123a66', ink: '#ffffff' },
  { art: 'tool-server', name: 'Tool server', line: 'The one server my agents get their data from, with access and rate limits.', fact: 'The code is public', href: 'https://github.com/azoni/azoni-mcp', table: '#33269f', ink: '#ffffff' },
];

// The small cards among the dots: the first commit of a public repo, in the
// colour of that project's card.
//   github.com/azoni/azoni-mcp, fab-stats, claude-usage-meter
export const firstCommits = [
  { date: '2026-01-28', art: 'tool-server' },
  { date: '2026-02-23', art: 'fab-stats' },
  { date: '2026-11-03', art: 'usage-meter' },
].map(({ date, art }) => {
  const { name, table } = hand.find((card) => card.art === art);
  return { date, name, color: table };
});

// Screenshots of the running sites, each cropped above anything that names a player.
export const running = [
  { site: 'fabstats.net', href: 'https://www.fabstats.net', image: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page, showing 3,976 players and 1.7 million matches.' },
  { site: 'oldwaystoday.com', href: 'https://oldwaystoday.com', image: '/images/home-oldways.jpg', alt: 'The Old Ways Today home page, with a box to ask its assistant.' },
  { site: 'bumblejax.com', href: 'https://www.bumblejax.com/', image: '/images/home-bumblejax.jpg', alt: 'The BumbleJax storefront.' },
  { site: 'embedroute.com', href: 'https://www.embedroute.com', image: '/images/home-embedroute.jpg', alt: 'The EmbedRoute home page. It offers one endpoint for every embedding model.' },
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
