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
    summary: 'Match tracking for the card game Flesh and Blood. Players log matches, compare matchups and climb leaderboards, and a one-click import from GEM, the game’s official tournament site, saves them from typing matches in by hand.',
    link: { to: '/projects/fab-stats', label: 'How I built FaB Stats' },
    // Cropped above the panels that list real players.
    image: { src: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page, showing 3,976 players and 1.7 million matches.', width: 1425, height: 500 },
  },
  {
    id: 'old-ways-today', name: 'Old Ways Today', start: [2025, 4, 17],
    summary: 'A guide to non-toxic household goods, with an assistant. The AI names products, and my code adds the links.',
    link: { to: '/projects/old-ways-today', label: 'How I built Old Ways Today' },
    image: { src: '/images/home-oldways.jpg', alt: 'The Old Ways Today home page.', width: 1280, height: 481 },
  },
  {
    // The repository is private, so the start is the day creatorprints.com was
    // registered (RDAP: 2026-11-03T19:27:23Z), as for azoni.ai.
    id: 'creator-prints', name: 'Creator Prints', start: [2026, 11, 3],
    summary: 'Wall art by invited photographers, illustrators and artists, printed and finished to order. Every sale pays the artist.',
    link: { to: '/projects/creator-prints', label: 'How I built Creator Prints' },
  },
  {
    id: 'bumblejax', name: 'BumbleJax', start: [2026, 8],
    summary: 'A Seattle print shop’s online store for fine art prints. I’m one of the engineers on the platform it runs on.',
    link: { to: '/projects/bumblejax', label: 'More about BumbleJax' },
    image: { src: '/images/home-bumblejax.jpg', alt: 'The BumbleJax storefront.', width: 1280, height: 481 },
  },
  {
    id: 'azoni-ai', name: 'azoni.ai', start: [2025, 1, 17],
    summary: 'This site, its assistant and the agents behind it.',
    link: { to: '/projects/azoni-ai', label: 'How I built azoni.ai' },
  },
];

// The hand of cards at the top of the home page, left to right in time order, by
// the year each started. `art` picks the picture in cardArt.jsx; `table` and `ink`
// are the card's colours. The first four restate the resume (src/data/resume.js)
// and the About page, which T-Mobile and Capital One open. BumbleJax has the most
// text, so it needs the last card: the next card covers part of every other one.
export const hand = [
  { art: 'oli-fitness', name: 'OLI Fitness', years: '2016 – 2018', line: 'A Kinect watched you lift and flagged risky form live.', fact: 'ACM CHI 2017 extended abstract', to: '/projects/oli-fitness', table: '#0c7680', ink: '#ffffff' },
  { art: 't-mobile', name: 'T-Mobile', years: '2018 – 2022', line: 'Merged four or five network operations tools into one.', fact: 'About 80% less manual work', to: '/about#t-mobile', table: '#e20074', ink: '#ffffff' },
  { art: 'dustbunny', name: 'Dustbunny', years: '2021 – 2022', line: 'An NFT bidding bot that ran on 50 machines at once.', fact: 'About 2,500 requests a minute', to: '/projects/dustbunny', table: '#bba6ff', ink: '#1c1238' },
  { art: 'capital-one', name: 'Capital One', years: '2022 – 2023', line: 'Automated tests for the emails it sends customers.', fact: 'Python on AWS Lambda', to: '/about#capital-one', table: '#0b4a7d', ink: '#ffffff' },
  { art: 'old-ways-today', name: 'Old Ways Today', years: 'Since 2025', line: 'A guide to non-toxic household goods, with an AI assistant.', fact: 'Code adds the product links', to: '/projects/old-ways-today', table: '#75541b', ink: '#fff4dc' },
  // Since 2025: its public repository starts on 2025-11-25.
  { art: 'row-crew', name: 'Row Crew', years: 'Since 2025', line: 'Everyone’s rowing meters move one boat around the world.', fact: 'Claude reads the machine’s screen', to: '/projects/row-crew', table: '#8ccdf0', ink: '#0a2433' },
  { art: 'fab-stats', name: 'FaB Stats', years: 'Since 2026', line: 'Match tracking for the card game Flesh and Blood.', fact: null, to: '/projects/fab-stats', table: '#f2c01d', ink: '#191712' },
  { art: 'creator-prints', name: 'Creator Prints', years: 'Since 2026', line: 'Wall art by invited artists, printed and finished to order.', fact: 'Each size checked for sharpness', to: '/projects/creator-prints', table: '#2c2924', ink: '#f6f3ed' },
  // bumblejax.com: "All printing, mounting, and finishing are done locally" in Seattle.
  { art: 'bumblejax', name: 'BumbleJax', years: 'Since 2026', line: 'A Seattle print shop’s online store. I’m one of the engineers on its platform.', fact: 'Prints made by hand in Seattle', to: '/projects/bumblejax', table: '#b3183f', ink: '#ffffff' },
];

// Which of the optional home sections show. The data for each stays here even
// while its section is off: firstCommits reads colours from `smaller`.
//   running  screenshots of the running sites (they repeat the hand)
//   smaller  the smaller projects (they are on the Work page under More projects)
export const homeSections = { running: false, smaller: false };

// Further down the page, each with its own picture from cardArt.jsx.
export const smaller = [
  { art: 'bench-only', name: 'Bench Only', line: 'Writes your strength program from what you lifted last time, even with no signal.', to: '/projects/bench-only' },
  { art: 'tool-server', name: 'Tool server', line: 'A shared server my agents and apps call for data, with access keys and rate limits. The code is public.', href: 'https://github.com/azoni/azoni-mcp', color: '#33269f' },
  { art: 'usage-meter', name: 'Usage meter', line: 'A free plugin that shows how much of your Claude plan you’ve used, and when it resets.', href: 'https://github.com/azoni/claude-usage-meter', color: '#7a2415' },
];

// The small cards among the dots: the first commit of a public repo, in the
// colour of that project's card.
//   github.com/azoni/azoni-mcp, fab-stats, claude-usage-meter
export const firstCommits = [
  { date: '2026-01-28', art: 'tool-server' },
  { date: '2026-02-23', art: 'fab-stats' },
  { date: '2026-11-03', art: 'usage-meter' },
].map(({ date, art }) => {
  const { name, table, color } = [...hand, ...smaller].find((card) => card.art === art);
  return { date, name, color: table || color };
});

// Screenshots of the running sites, each cropped above anything that names a player.
export const running = [
  { site: 'fabstats.net', href: 'https://www.fabstats.net', image: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page, showing 3,976 players and 1.7 million matches.' },
  { site: 'oldwaystoday.com', href: 'https://oldwaystoday.com', image: '/images/home-oldways.jpg', alt: 'The Old Ways Today home page, with a box to ask its assistant.' },
  { site: 'bumblejax.com', href: 'https://www.bumblejax.com/', image: '/images/home-bumblejax.jpg', alt: 'The BumbleJax storefront.' },
  { site: 'embedroute.com', href: 'https://www.embedroute.com', image: '/images/home-embedroute.jpg', alt: 'The EmbedRoute home page. It offers one endpoint for every embedding model.' },
];

// What the AI section and the FaB Stats page state, as of PROOF_CHECKED.
//   players       fabstats.net home page (public/images/home-fabstats.jpg)
//   matches       fabstats.net home page, same as app-stats
//   commits       git rev-list --count --no-merges HEAD, in github.com/azoni/fab-stats
//   withClaude    git log --no-merges -i --grep='co-authored-by: claude' --format=%h | wc -l
// Its first entry comes from file dates: OpenSea script 2024-12-06, GPT-4 app
// 2024-12-19, Flashbots 2024-12-28, Solana 2025-01-10; the Discord README was
// published 2025-03-13.
export const PROOF_CHECKED = 'December 10, 2026';
export const fabStatsProof = { players: 3976, matches: 1671711, commits: 1415, withClaude: 1327 };
