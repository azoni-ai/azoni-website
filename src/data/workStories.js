// Short first-person summaries for the Work page and the project pages. The
// projects are my own, not claims about client engagements.
// What leads the Work page, in time order, by when each started. The employers
// are entries from `experience` in profile.js and open their part of About. The
// others are the featured projects, whose prev and next links follow this order.
export const selectedWork = [
  { id: 'oli-fitness' },
  { id: 't-mobile', employer: true },
  { id: 'dustbunny' },
  { id: 'capital-one', employer: true },
  { id: 'azoni-ai' },
  { id: 'fab-stats' },
];
export const selectedExperienceIds = selectedWork.filter(({ employer }) => employer).map(({ id }) => id);
export const selectedWorkIds = selectedWork.filter(({ employer }) => !employer).map(({ id }) => id);

export const workStories = {
  't-mobile': {
    label: 'Network operations',
    preview: { kind: 'art', art: 't-mobile', alt: 'A drawing of a cell tower sending out signal.' },
  },
  'capital-one': {
    label: 'Test automation',
    preview: { kind: 'art', art: 'capital-one', alt: 'A drawing of customer emails being checked. One has failed and raised an alert.' },
  },
  dustbunny: {
    label: 'Distributed systems',
    // Restates the resume and About. The laptops photo is on the project page.
    summary: 'An NFT bidding bot I founded and ran across 50 machines, coordinated through Redis. It handled about 2,500 requests a minute, and I kept adapting its strategy as other bots changed theirs.',
    preview: { kind: 'art', art: 'dustbunny', alt: 'A drawing of fifty machines on five shelves, with a bunny.' },
  },
  'oli-fitness': {
    label: 'Computer vision',
    summary: 'I co-founded OLI Fitness as a student at UW Tacoma. A Kinect tracked 25 joints as you lifted and flagged risky form during the set. The work became an ACM CHI 2017 extended abstract.',
    preview: { kind: 'art', art: 'oli-fitness', alt: 'A drawing of a lifter at the bottom of a squat, with the 25 joints a Kinect tracks.' },
  },
  'fab-stats': {
    label: 'Community & analytics',
    headline: 'Match tracking and analytics for Flesh and Blood.',
    summary: 'I built FaB Stats because players of Flesh and Blood, a trading card game, argued about which decks win with no shared data. Players log matches, compare matchup win rates and climb leaderboards, and a one-click import from GEM, the game’s official tournament site, saves them from typing matches in by hand.',
    role: 'Solo design, engineering, and operation',
    problem: 'Nobody wants to hand-enter matches after a long tournament day, so most tools go unused.',
    approach: 'I built the stats site, a browser extension that imports a player’s match history from GEM in one click, and a Discord bot that brings hero and matchup data into community servers.',
    outcome: 'Players import their GEM match history in one click instead of typing matches in.',
    relevance: 'Full-stack products, data imports, analytics, and community integrations.',
    features: [
      'Match-history imports with a browser extension',
      'Hero performance and matchup statistics',
      'Discord companion and daily puzzles',
    ],
    // A drawing, like the other Work cards. The project page shows a screenshot
    // of the FaB Stats home page (projects.js photo).
    preview: { kind: 'art', art: 'fab-stats', alt: 'A drawing of a matchup grid, shaded by win rate.' },
  },
  'azoni-ai': {
    label: 'Retrieval & APIs',
    headline: 'The assistant on this site, and the tool server my apps and agents call.',
    summary: 'The assistant on this site answers questions about my work from facts I wrote or checked. My apps and agents call one tool server for data, with access keys and rate limits, and its code is public.',
    role: 'Architecture, implementation, and operation',
    problem: 'Separate apps and agents repeated the same code for access, rate limits and logging.',
    approach: 'I moved their tools into one server with access keys and rate limits, and kept the assistant to facts I wrote or checked.',
    outcome: 'One list of tools, one place for access and limits, and an assistant that says when it doesn’t know.',
    relevance: 'Assistants grounded in checked facts, tool servers, access keys and rate limits.',
    features: [
      'One list of tools',
      'Access keys and rate limits',
      'Calls counted for each tool',
    ],
    preview: { kind: 'art', art: 'tool-server', alt: 'A drawing of eight agents connected to one server.' },
  },
  'old-ways-today': {
    label: 'Content & AI assistant',
    headline: 'A guide to non-toxic household goods.',
    summary: 'A guide to non-toxic household goods. Its assistant answers from the site’s own notes and product list; it names the products, and code adds their links.',
    role: 'Solo design, engineering, and operation',
    problem: 'An assistant that recommends products has to answer from real guides and never link to a product that doesn’t exist.',
    approach: 'I connected a streaming assistant to the site’s own notes and product list. It finds notes by pgvector similarity plus a keyword list and products by topic and shared words, and code adds the product links.',
    outcome: 'Visitors can browse guides, look up products and ask follow-up questions. Product links come from code, not from the model.',
    relevance: 'Retrieval, product discovery and conversational interfaces.',
    features: [
      'Household guides',
      'Product discovery with affiliate links',
      'Answers drawn from the site’s own content',
    ],
    // The current site (redesigned December 2026). work-oldways.jpg, the old
    // design, stays in the repo.
    preview: {
      src: '/images/home-oldways.jpg',
      width: 1280,
      height: 481,
      alt: 'The Old Ways Today home page, with a box to ask its assistant.',
      caption: 'The Old Ways Today home page.',
    },
  },
  'creator-prints': {
    label: 'Art marketplace',
    summary: 'A shop I founded for wall art by invited photographers, illustrators and artists, printed and finished to order from each creator’s original file. Every sale pays the artist.',
    preview: { kind: 'art', art: 'creator-prints', alt: 'A drawing of a wall of prints by different artists, each with its price tile.' },
  },
  bumblejax: {
    label: 'Online store',
    // The same line as the home card. Not Charlton's own product.
    summary: 'A Seattle print shop’s online store for fine art prints. I’m one of the engineers on the platform it runs on.',
    preview: {
      src: '/images/home-bumblejax.jpg',
      width: 1280,
      height: 481,
      alt: 'The BumbleJax storefront.',
      caption: 'The BumbleJax storefront.',
    },
  },
  'row-crew': {
    label: 'Fitness & community',
    headline: 'A rowing log where everyone’s meters move one boat around the world.',
    summary: 'Rowing alone on a machine gets boring. In Row Crew everyone’s meters move one boat around the world, and Claude reads the numbers from a photo of the machine’s screen.',
    role: 'Solo design, engineering, and operation',
    problem: 'Rowing alone on a machine gets boring.',
    approach: 'I built one shared lap of the planet with real stops, rows read from a photo, and a log and leaderboard that update live.',
    outcome: 'Friends row toward one shared total.',
    relevance: 'Mobile web apps, reading photos with AI, and real-time data.',
    features: [
      'One shared lap of the planet with 20 stops',
      'Rows read from a photo by Claude',
      'A log and leaderboard that update live',
    ],
    // The app's front page for visitors, December 28, 2026. It names nobody. rowing.png,
    // from before the October 2026 redesign, stays in the repo.
    preview: {
      src: '/images/home-rowcrew.jpg',
      width: 1600,
      height: 797,
      alt: 'Row Crew’s front page. It says “We’re rowing around the world on machines that don’t move.” A map beside it shows the route around the planet, with the crew’s boat between Portland and San Francisco.',
      caption: 'Row Crew’s front page in December 2026.',
    },
  },
  // Used on /projects/embedroute; on /projects it sits under "More projects".
  embedroute: {
    label: 'AI infrastructure',
    headline: 'An embedding API and model comparison lab.',
    summary: 'One OpenAI-compatible API for several embedding providers, using your own provider keys, with a Lab for comparing models on your own data.',
    role: 'Product design, engineering, and operation',
    problem: 'Each search project needed another provider integration. Comparing embedding models also meant writing separate evaluation code.',
    approach: 'I built a common API for embedding providers and a browser-based Lab that compares models on a set of documents and queries.',
    outcome: 'Developers can route requests with their own provider keys and compare retrieval results before choosing a model.',
    relevance: 'AI integrations, search infrastructure, and model evaluation.',
    features: [
      'OpenAI-compatible embedding API',
      'Bring your own provider keys',
      'Compare models on your own data',
    ],
    preview: {
      src: '/images/work-embedroute.jpg',
      alt: 'EmbedRoute website introducing its embedding API and model comparison Lab.',
      caption: 'The EmbedRoute home page.',
    },
  },
};
