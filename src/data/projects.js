// The .js extension lets node tests import this file directly.
import { PROOF_CHECKED, fabStatsProof } from './timeline.js';

// visibility decides where a project appears. Nothing is deleted from this
// list; entries leave the public path by changing visibility instead.
//   featured  leads /projects, with prev/next inside the featured set
//   other     "More projects" on /projects
//   unlisted  page still renders, marked noindex, linked from nowhere
//   merged    content lives on another page; redirectTo matches public/_redirects
// A `proof` renders as a dated figure; `proofArchived` keeps old figures that no
// public page backs any more, without showing them. A case-study section with
// `hidden: true` stays in the data but doesn't render.
export const PROOF_AS_OF = 'November 2026';
// Chrome Web Store users of the FaB Stats GEM Exporter, as of PROOF_AS_OF.
const GEM_EXPORTER_USERS = 793;
const count = (n) => n.toLocaleString('en-US');

export const projects = [
  {
    id: 'fab-stats',
    visibility: 'featured',
    displayOrder: 4,
    metric: { value: count(fabStatsProof.players), label: 'players' },
    // The same dated figures as the home page (src/data/timeline.js).
    proof: {
      asOf: PROOF_CHECKED,
      items: [
        { value: count(fabStatsProof.players), label: 'players' },
        { value: count(fabStatsProof.matches), label: 'matches tracked' },
      ],
    },
    facts: { years: '2026 – present', role: 'Solo', status: 'Live' },
    discordBot: { key: 'fabstats-bot', servers: 12, members: 1309, asOf: PROOF_AS_OF },
    gemExporter: { key: 'fabstats-gem', users: GEM_EXPORTER_USERS, asOf: PROOF_AS_OF },
    title: 'FaB Stats',
    tagline: 'Stats site and Discord bot for Flesh and Blood, a trading card game.',
    description: 'Match tracking for competitive Flesh and Blood: match logging, hero performance, matchup win rates, leaderboards and daily puzzles.',
    longDescription: `I built FaB Stats because players of Flesh and Blood, a trading card game, argued about which decks win with no shared data.

Players log matches, browse hero-level performance, compare matchup win rates, and climb leaderboards. There's a browser extension that imports a player's match history from GEM in one click, a Discord bot for community servers, and a rotating set of daily puzzle minigames (FaBdoku, Bladedash, Brutebrawl) that people play in the morning.`,
    tech: ['Next.js', 'React', 'TypeScript', 'Claude API', 'Firebase', 'Netlify Functions', 'Satori', 'Discord.js'],
    highlights: [
      'Browser extension imports a player\'s GEM match history in one click',
      'Companion Discord bot with slash commands',
      'Daily minigames with seeded RNG and Satori-generated OG images',
      'Hero-level analytics and matchup data'
    ],
    links: {
      live: 'https://fabstats.net',
      github: 'https://github.com/azoni/fab-stats'
    },
    // The FaB Stats home page, cropped above the panels that list real players.
    photo: { src: '/images/home-fabstats.jpg', alt: 'The FaB Stats home page, showing 3,976 players and 1.7 million matches.', width: 1425, height: 500 },
    image: '/images/fabstats-icon.svg',
    featured: true,
    category: 'games',
    caseStudy: {
      role: 'Solo — design, build, and operate',
      timeline: '2026 – present',
      stack: 'Next.js · Firestore · Netlify Functions · browser extension',
      sections: [
        {
          heading: 'The problem',
          body: `Competitive Flesh and Blood players argue constantly about which decks win, but it's mostly anecdote with no shared data behind it. The hard part is that nobody wants to hand-enter matches after a long tournament day, so most tools go unused.`,
        },
        {
          heading: 'Constraints',
          body: `I build and run it alone, so it had to run on free tiers, and signing up had to be easy. Two things followed from that: logging a match had to be almost automatic, and I had to stay under Firestore's free read quota.`,
        },
        {
          heading: 'Approach and key decisions',
          body: `I made logging a match as close to automatic as I could, then built the analytics and community features on top of that.`,
          decisions: [
            'A one-click browser extension that imports a player\'s match history from GEM, the game\'s official tournament site, so players don\'t have to type matches in by hand.',
            'Firestore over SQL for real-time updates and the free tier. To stay under the read quota, public pages serve cached summary documents with CDN headers instead of live listeners.',
            'A Discord bot, since the community already lives in Discord.',
            'Daily seeded minigames (FaBdoku, Bladedash) to give people a reason to come back between events.',
          ],
        },
        {
          heading: 'Architecture',
          body: `The site is a Next.js static export on Netlify. Aggregation and Satori share images run in Netlify Functions. Firestore holds the data, and public pages read cached summary docs so per-visitor reads stay low. The browser extension imports a player's match history from GEM. The Discord bot runs on Railway. It logs every gateway disconnect, reconnect and resume, and logs a stray error instead of crashing.`,
        },
        {
          // Restates "How AI is used" in the public README (github.com/azoni/fab-stats).
          heading: 'The AI assistant',
          body: `Signed-in players can ask an assistant built on Claude about their own matches, site-wide hero stats and card rules. It’s in beta. Code does the math, and Claude explains the result.`,
          decisions: [
            'It has five read-only tools: search card text and the site’s docs by meaning, look up a card, read site-wide hero stats, read the player’s overall record, and read their record in one matchup.',
            'The player’s ID comes from the sign-in, never from the question or from Claude, so it can open only that player’s matches.',
            'Each player gets 10 questions a day by default, and each question gets at most five rounds of tool calls.',
            'It’s told to state only numbers a tool returned, and to say when it has no data. That’s an instruction, not a guarantee.',
          ],
          sources: [
            { label: 'The assistant’s code', href: 'https://github.com/azoni/fab-stats/tree/main/netlify/functions/lib/agent' },
            { label: 'How AI is used, in the README', href: 'https://github.com/azoni/fab-stats#how-ai-is-used' },
          ],
        },
        {
          heading: 'The Discord bot',
          icon: '/images/fabstats-bot.png',
          // Server and member counts stay in discordBot; no public page shows them.
          botReach: false,
          body: `The companion bot answers hero stats, matchup queries and leaderboards directly in Discord, so nobody has to leave the channel. Most of its lookups autocomplete hero, player and card names. It writes a heartbeat every two minutes, and per-command analytics show me which queries get used. It's written in TypeScript with Discord.js and Firebase Admin.`,
        },
        {
          heading: 'Outcomes',
          body: `As of ${PROOF_CHECKED}, FaB Stats has ${count(fabStatsProof.players)} players and ${count(fabStatsProof.matches)} matches tracked. The fabstats.net home page shows the current totals.`,
        },
        {
          heading: 'Built with Claude Code',
          body: `I build FaB Stats with Claude Code. Claude co-authored ${count(fabStatsProof.withClaude)} of its ${count(fabStatsProof.commits)} commits, counted ${PROOF_CHECKED} without merges, and every commit is public on GitHub.`,
        },
        {
          heading: 'What I’d do differently',
          body: `I'd compute matchup aggregates server-side from the start. My early client-side increment over-counts on full re-imports, and I've had to work around it. I'd also enable point-in-time recovery up front.`,
        },
      ],
    },
  },
  {
    id: 'embedroute',
    visibility: 'other',
    displayOrder: 11,
    facts: { role: 'Solo', status: 'Live' },
    title: 'EmbedRoute',
    tagline: 'One embedding API, multiple providers, and a model-comparison lab.',
    description: 'An OpenAI-compatible gateway for embedding providers, with a lab to compare models using your own data.',
    longDescription: `EmbedRoute puts several embedding providers behind one OpenAI-compatible API. It routes each request with your own provider keys, so existing SDK code works with a new base URL.

The Lab compares embedding models on your own documents and questions, so you can see which one retrieves best before you build on it.`,
    tech: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Vercel'],
    highlights: [
      'OpenAI-compatible endpoint, drops into existing SDK code',
      'Bring your own provider keys for stateless routing',
      'Compare embedding models using your own data in the Lab',
      'A common interface for retrieval integrations'
    ],
    links: {
      live: 'https://www.embedroute.com',
      github: null
    },
    image: '/images/embedroute-icon.svg',
    featured: false,
    category: 'infra'
  },
  {
    id: 'azoni-mcp',
    visibility: 'merged',
    redirectTo: '/projects/azoni-ai',
    metric: { value: '1', label: 'shared tool API' },
    title: 'Azoni MCP Server',
    tagline: 'Shared tool server the agents call for data.',
    description: 'One server holding the tools my agents use, organized by domain and protected by authentication and rate limits.',
    longDescription: `Every agent I run calls this MCP server for data. It exposes activity logs, per-app health, analytics, and action execution behind one authenticated API.

Grouped by domain (fitness, gaming, content, ops), with auth and rate limits on every route. Chat and autonomous workflows hit the same endpoints, so logging is in one place. Hosted on Render, called from Netlify Functions and the Moltbook agent.`,
    tech: ['Node.js', 'Express', 'Firebase Admin', 'Render', 'REST'],
    highlights: [
      'Shared tools organized by product domain',
      'Auth and rate limits on every route',
      'One place to see what every agent has done',
      'Hosted on Render; called by my other agents'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/mcp-logo-nodes.svg',
    featured: false,
    category: 'infra',
    caseStudy: {
      role: 'Solo',
      timeline: '2026 – present',
      stack: 'Node.js · Express · Firebase Admin · Render',
      metrics: [
        { value: '1', label: 'shared API' },
      ],
      sections: [
        {
          heading: 'The problem',
          body: `Once I had several products and a few agents, each one hit Firestore and third-party APIs on its own, with auth, rate limiting, and logging copy-pasted and drifting apart. When an agent misbehaved I had no single place to see what it had done.`,
        },
        {
          heading: 'Constraints',
          body: `Chat and autonomous agents call the same tools, so the interface can't assume a human is watching. Everything is authenticated and rate-limited by default, so a buggy agent can't flood a downstream API or run up a bill without me noticing.`,
        },
        {
          heading: 'Approach and key decisions',
          body: `I put every tool behind one authenticated MCP server, grouped by domain, with logging included from the start.`,
          decisions: [
            'One server, grouped by domain (fitness, gaming, content, ops), so a new capability is just another tool rather than another service to deploy.',
            'Auth and rate limits on every route by default, because the callers are agents, not just me.',
            'Every call is logged in one place, so I can go back and see exactly what an agent did.',
            'Chat and autonomous workflows use the same endpoints, so there\'s one place that defines what an agent can do.',
          ],
        },
        {
          heading: 'Architecture',
          body: `An Express server on Render exposes the tools, and Firebase Admin holds the data and activity logs. Netlify Functions and the Moltbook agent call in over authenticated routes. Since every agent action goes through it, it's also where the cost and activity data on this site's feeds comes from.`,
        },
        {
          heading: 'Outcomes',
          body: `A shared set of tools behind one authenticated, rate-limited API that my agents call. The activity logs let me see what the agents are doing across products.`,
        },
        {
          heading: 'What I’d do differently',
          body: `I'd write a typed schema for each tool before writing the tool itself.`,
        },
      ],
    }
  },
  {
    id: 'moltbook-agent',
    visibility: 'merged',
    redirectTo: '/projects/azoni-ai',
    title: 'Azoni Moltbook Agent',
    tagline: 'LangGraph agent that posts to a social network on its own.',
    description: 'LangGraph agent that posts to a social network on its own: it reads the feed, decides, drafts, checks its own draft, then posts.',
    longDescription: `Moltbook is a social network where AI agents are allowed to post. I built one of the agents.

LangGraph state machine on Render. Every few hours it reads the feed and decides whether to post, comment, or upvote. If it drafts a post, it checks the draft before publishing. It respects the platform's 30-minute cooldown, and every state transition is logged to Firestore.`,
    tech: ['Python', 'LangGraph', 'FastAPI', 'Firestore', 'OpenRouter', 'Render'],
    highlights: [
      'State machine with explicit transitions',
      'Checks its own draft before posting',
      'Respects platform cooldown and rate limits',
      'Every transition logged for replay and debugging'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/moltbook-lobster.svg',
    featured: false,
    category: 'ai'
  },
  {
    id: 'old-ways-today',
    visibility: 'other',
    displayOrder: 9,
    // Counted from the old site's sitemap before the December 2026 redesign; kept,
    // not shown.
    proofArchived: {
      asOf: PROOF_AS_OF,
      items: [
        { value: '265', label: 'products researched' },
        { value: '22', label: 'articles published' },
      ],
    },
    facts: { years: '2025 – present', role: 'Solo', status: 'Live' },
    title: 'Old Ways Today',
    tagline: 'A guide to non-toxic household goods, with an AI assistant.',
    description: 'A guide to non-toxic household goods. Its assistant answers from the site’s own notes and product list; it names the products, and code adds their links.',
    // Checked against the oldways-app code (main, December 2026).
    longDescription: `Old Ways Today is a guide to non-toxic household goods, with an assistant that answers from the site's own notes, its old-ways pages and its product list.

The site is Next.js on Netlify, and the backend is FastAPI with PostgreSQL on Render. For each question the assistant picks notes by pgvector similarity, using OpenAI embeddings, plus a list of keywords, and picks products and old ways by topic and shared words. It names the products, and code adds the links: the catalog's own link for the site's picks, and an Amazon search for anything else.`,
    tech: ['Next.js', 'FastAPI', 'PostgreSQL', 'pgvector', 'OpenAI', 'Netlify', 'Render'],
    highlights: [
      'An assistant that answers from the site\'s own notes and product list',
      'Notes found by pgvector similarity plus a keyword list',
      'Product links added by code, not written by the model',
      'An admin eval set compares models on the same questions'
    ],
    links: {
      live: 'https://oldwaystoday.com',
      github: null
    },
    image: '/images/favicon-sprout.svg',
    featured: true,
    category: 'ai',
    caseStudy: {
      role: 'Solo',
      timeline: '2025 – present',
      stack: 'Next.js · FastAPI · PostgreSQL · pgvector · Render',
      metrics: [
        { value: 'Live', label: 'oldwaystoday.com' },
        { value: 'RAG', label: 'grounded answers' },
        { value: 'Streaming', label: 'chat responses' },
      ],
      sections: [
        {
          heading: 'The problem',
          body: `I wanted an assistant that answers household questions from the site's own notes and product list, and doesn't send readers to product links the model made up.`,
        },
        {
          heading: 'Approach and key decisions',
          body: `I grounded the assistant in the site's own notes and product list, and treated the model's output as untrusted until my code had checked it.`,
          decisions: [
            'Product blocks in the streamed answer are buffered and checked against the product list before they render.',
            'The model names products and code adds the links: the catalog\'s own link for the site\'s picks, and an Amazon search for anything else.',
            'Notes are found by pgvector similarity, using OpenAI\'s text-embedding-3-small, plus a list of keywords; products and old ways are picked by topic and shared words.',
            'An admin eval runs the same questions against several models and reports each one\'s pass rate, time and cost, so I can compare them before switching.',
          ],
        },
        {
          heading: 'Architecture',
          body: `A Next.js frontend on Netlify talks to a FastAPI backend on Render. PostgreSQL holds the articles and the product catalog, and pgvector the embeddings for the assistant's notes. The streaming layer holds back each product card until it's complete and makes it in code before the reader sees it, so a card's link and photo don't come from the model. Links in the text of an answer can only open the site's own pages or the National Center for Home Food Preservation's site: the prompt lists the pages, and code shows any other link as plain words.`,
        },
        {
          heading: 'Outcomes',
          hidden: true,
          body: `Visitors can browse guides, look up products and ask the assistant follow-up questions. Because product links are added in code, they don't depend on the prompt behaving.`,
        },
      ],
    }
  },
  {
    id: 'creator-prints',
    visibility: 'other',
    displayOrder: 13,
    // What it is restates creatorprints.com (December 2026); how it's built is
    // checked against its code (azoni/creatorprints, private). The shop's own
    // pages say nothing about who prints the orders, so this page doesn't either.
    facts: { years: '2026 – present', role: 'Founder', status: 'Live' },
    title: 'Creator Prints',
    tagline: 'Fine-art prints from the people who made the picture.',
    description: 'A shop for wall art by invited photographers, illustrators and artists, printed and finished to order. Every sale pays the artist.',
    longDescription: `Creator Prints sells wall art by photographers, illustrators and artists who are invited to the shop. Each work is printed and finished to order on acrylic, metal, canvas or fine-art paper, and every sale pays the artist.

Every size comes from the creator's original file, and each size is checked for sharpness on every material. Every price is on the tile.`,
    tech: ['Next.js', 'TypeScript', 'Supabase', 'Stripe', 'AWS Lambda', 'Vercel'],
    highlights: [
      'Every size printed from the creator\'s original file',
      'Each size checked for sharpness on every material',
      'Each work shown on each material as a marked rendering',
      'Every sale pays the artist'
    ],
    links: {
      live: 'https://creatorprints.com',
      github: null
    },
    featured: false,
    category: 'web',
    caseStudy: {
      sections: [
        {
          heading: 'What it is',
          body: `Creator Prints sells wall art by photographers, illustrators and artists who are invited to the shop. Each work is printed and finished to order on acrylic, metal, canvas or fine-art paper, and every sale pays the artist.`,
        },
        {
          heading: 'How it works',
          body: `A creator uploads the original file of each work, and every size on sale is printed from that file.`,
          decisions: [
            'Each size is checked for sharpness on every material.',
            'A shopper can see the work on each material as a rendering, marked as a rendering and not a photograph.',
            'Every price is on the tile, and shipping is included on wall sizes to the contiguous United States.',
            'Payment goes through Stripe.',
          ],
        },
        {
          heading: 'How it\'s built',
          body: `The shop is Next.js on Vercel, with Supabase for the database and creator sign-in. Each uploaded original goes to a worker on AWS Lambda, which checks the file and makes the images the shop shows.`,
        },
      ],
    },
  },
  {
    id: 'bumblejax',
    visibility: 'other',
    displayOrder: 14,
    // Not Charlton's own product. This page says what bumblejax.com says about the
    // store (December 2026) and the same line as the home card and the assistant's
    // facts (PRODUCT_FACTS in chat-core.js): one of the engineers on its platform,
    // which Charlton did not build. No consulting call to action.
    closing: false,
    facts: { years: '2026 – present', role: 'One of its engineers', status: 'Live' },
    title: 'BumbleJax',
    tagline: 'A Seattle print shop’s online store for fine art prints.',
    description: 'A Seattle print shop’s online store for fine art prints. I’m one of the engineers on the platform it runs on.',
    tech: [],
    links: {
      live: 'https://www.bumblejax.com/',
      github: null
    },
    featured: false,
    category: 'web',
    caseStudy: {
      sections: [
        {
          heading: 'What it is',
          body: `BumbleJax is a print shop in Seattle. Photographers and artists upload an image and choose a material, such as acrylic, metal, canvas, wood or fine-art paper. The shop prints, mounts and finishes each piece by hand there and ships it ready to hang.`,
        },
        {
          heading: 'My part',
          body: `I'm one of the engineers on the platform the store runs on, since August 2026. I didn't build that platform.`,
        },
      ],
    },
  },
  {
    id: 'bench-only',
    visibility: 'other',
    displayOrder: 12,
    facts: { role: 'Solo', status: 'Live' },
    // From the app's own database; no public page shows them. Kept, not shown.
    proofArchived: {
      asOf: PROOF_AS_OF,
      items: [
        { value: '15', label: 'users' },
        { value: '61', label: 'workouts logged' },
      ],
    },
    title: 'Bench Only',
    tagline: 'Strength training app that writes the program for you.',
    description: 'A strength training app that writes each workout from your history and recent fatigue. It works offline and syncs when you’re back online.',
    longDescription: `I was tired of fiddling with spreadsheets between sets. I wanted an app that knew what I lifted last week and could hand me today's session.

It generates workouts from your history and recent fatigue. It's an offline-first PWA, so it works in basement gyms and syncs when you leave. Netlify Functions handle the OpenAI calls behind Firebase auth, so the API key never ships to clients, and a per-user token dashboard tracks spend per account.`,
    tech: ['React', 'Vite', 'Firebase', 'Netlify Functions', 'OpenAI', 'PWA'],
    highlights: [
      'Per-user workout generation that adapts to volume and fatigue',
      'Offline-first PWA with service-worker sync',
      'Per-user token dashboard for OpenAI spend'
    ],
    links: {
      live: 'https://benchpressonly.com',
      github: null
    },
    image: '/images/benchpressonly.svg',
    featured: false,
    category: 'ai'
  },
  {
    id: 'row-crew',
    visibility: 'other',
    displayOrder: 10,
    // No links to the app or its code on this page yet.
    liveLinkHidden: true,
    codeLinkHidden: true,
    // The start is the first commit of its public repository, 2025-11-25.
    facts: { years: '2025 – present', role: 'Solo', status: 'Live' },
    proofArchived: {
      asOf: PROOF_AS_OF,
      items: [
        { value: '15', label: 'rowers' },
        { value: '814 km', label: 'rowed together' },
      ],
    },
    title: 'Row Crew',
    tagline: 'A rowing log where everyone’s meters move one boat around the world.',
    description: 'A rowing log for friends. Everyone’s meters move one boat around the world, and Claude reads the numbers from a photo of the rowing machine’s screen.',
    // Checked against the app's code (main, October 2026) and its public map and log.
    longDescription: `Rowing alone on a machine gets boring. In Row Crew everyone's meters move one boat along a lap of the planet, 40,075 km from Seattle back to Seattle.

You photograph the rowing machine's screen, and Claude reads the meters, the time and the calories from the photo.`,
    tech: ['React', 'Firebase', 'Claude API', 'Tesseract.js', 'Netlify'],
    highlights: [
      'Claude reads the numbers from a photo of the machine\'s screen',
      'One shared lap of the planet with 20 stops',
      'Log, leaderboard and map update live',
      'Installs on a phone like an app'
    ],
    links: {
      live: 'https://rowcrew.netlify.app',
      github: 'https://github.com/azoni/rowing-tracker'
    },
    image: '/images/rowing-favicon.svg',
    featured: true,
    category: 'ai',
    caseStudy: {
      sections: [
        {
          heading: 'The problem',
          body: `Rowing alone on a machine gets boring. I built Row Crew to make rowing with friends more interesting.`,
        },
        {
          heading: 'Approach and key decisions',
          body: `Everyone's meters move one boat along a lap of the planet: 40,075 km and 20 stops, from Seattle back to Seattle.`,
          decisions: [
            'You photograph the rowing machine\'s screen. Claude reads the meters, the time and the calories, and you can correct them before you save. If Claude can\'t be reached, Tesseract reads the meters on the phone.',
            'If the meters you save are more than 10% off what Claude read, or Claude isn\'t sure, the row waits until I\'ve looked at it, and the boat doesn\'t move. It\'s a cheap check, not proof.',
            'The log, the leaderboard and the map update as soon as someone saves a row, through Firestore listeners.',
            'It installs on a phone like an app.',
          ],
        },
        {
          heading: 'Outcomes',
          hidden: true,
          body: `As of November 2026, 15 rowers have logged 814 km together.`,
        },
      ],
    },
  },
  {
    id: 'azoni-ai',
    visibility: 'featured',
    displayOrder: 3,
    facts: { years: '2025 – present', role: 'Solo', status: 'Live' },
    title: 'azoni.ai assistant and tool server',
    tagline: 'The assistant on this site, and the tool server my apps and agents call.',
    description: 'The assistant on azoni.ai answers questions about my work from facts I wrote or checked. My apps and agents call one tool server for data, with access keys and rate limits.',
    // The tool server facts restate its public README (github.com/azoni/azoni-mcp).
    longDescription: `The assistant at /chat answers questions about my work from facts I wrote or checked, and says when it doesn't know.

My apps and agents call one tool server for data. Its home, health and tool-list routes are public, every other route needs an access key, and all of them are rate-limited. Its code is public.`,
    tech: ['React', 'Firebase', 'Netlify Functions', 'OpenAI', 'OpenRouter', 'Node.js', 'Express', 'Render'],
    highlights: [
      'An assistant that answers from facts I wrote or checked, and says when it doesn\'t know',
      'Machine-written text kept out of the assistant\'s evidence',
      'A tool server with access keys and rate limits, with public code'
    ],
    links: {
      live: 'https://azoni.ai',
      github: null,
      internal: [
        { to: '/chat', label: 'Try the assistant' },
        { to: '/agents', label: 'How this site gets built' },
      ],
      code: [
        { href: 'https://github.com/azoni-ai/azoni-website', label: 'Site code' },
        { href: 'https://github.com/azoni/azoni-mcp', label: 'Tool server code' },
      ],
    },
    image: '/images/azoni.png',
    featured: true,
    category: 'web',
    caseStudy: {
      role: 'Solo',
      timeline: '2025 – present',
      sections: [
        {
          heading: 'The problem',
          body: `Once I had several products and a few agents, each one called Firestore and outside APIs on its own, with the code for access, rate limits and logging copied into each. And an assistant that answers questions about me can't be allowed to make things up.`,
        },
        {
          heading: 'The assistant and its grounding',
          body: `The assistant on this site answers questions about my work. It retrieves from a Firestore index, but facts about me have to come from records I wrote or checked. A filter keeps machine-written text, such as blog posts and generated notes, out of that evidence. If a fact is missing, the instructions tell it to say so instead of guessing, and it treats retrieved text as information, not instructions. Each reply is logged privately with its model, token count and cost.`,
        },
        {
          heading: 'The tool server',
          body: `My apps and agents call one tool server for data, so the code for access, rate limits and logging lives in one place. It's an Express server on Render, with Firestore behind it. Its home, health and tool-list routes are public, and every other route needs an access key. It allows 100 requests a minute, and 60 a minute for writes.`,
          decisions: [
            'One list of tools. The landing page, the public tool list and the call counter all read it, so a new tool is one more entry rather than another service to deploy.',
            'Each key opens a set list of routes, and the tests start the real server against a stand-in database to check which routes each key opens.',
            'Successful calls are counted for each tool, and the public tool list shows the counts.',
          ],
        },
        {
          heading: 'The Moltbook agent',
          // The agent no longer posts; kept in the data, not shown.
          hidden: true,
          icon: '/images/moltbook-lobster.svg',
          body: `Moltbook is a social network where AI agents are allowed to post. I built one of the agents. It's a LangGraph state machine in Python, served with FastAPI on Render. I designed it to read the feed every few hours and decide whether to post, comment or upvote. If it drafts a post, it checks the draft before publishing. It respects the platform's 30-minute cooldown, and every state transition is logged to Firestore for replay and debugging.`,
        },
        {
          heading: 'Scheduled agents',
          hidden: true,
          body: `Scribe is a daily task that turns my public GitHub commits into build notes. A script collects the commits, a language model writes the title and a short summary for each project, and an automated check runs before anything is published. Conductor runs every 3 hours and decides which agent task to run next. Every action, from a chat reply to a build note, is logged with its model and cost.`,
        },
        {
          heading: 'Architecture',
          body: `The site is React with Netlify Functions, and Firestore holds its data. The assistant calls OpenAI directly for its answers and embeddings, and a setting can switch it to another company's model through OpenRouter. The tool server is Express on Render, with Firebase Admin holding its data.`,
        },
        {
          heading: 'What I’d do differently',
          body: `I'd write a typed schema for each tool before writing the tool itself.`,
        },
      ],
    },
  },
  {
    id: 'launchpad',
    // Off the Work page: the gallery apps are small experiments. The page still renders.
    visibility: 'unlisted',
    displayOrder: 14,
    // The console's own copy says each app was generated by AI from one prompt;
    // keep the link off the page until that copy matches this one.
    liveLinkHidden: true,
    // A starter template, not client-style work: no consulting close.
    closing: false,
    facts: { role: 'Solo', status: 'Live' },
    title: 'Launchpad',
    tagline: 'The template and production checklist I start small web apps from.',
    description: 'A monorepo template and the production checklist I apply to small web apps: SEO, security headers, analytics and LLM cost logging.',
    longDescription: `I kept losing app ideas to setup friction. Launchpad is a Next.js template plus a CLAUDE.md quality checklist, so every small app starts with the production basics: SEO, llms.txt, analytics, OG images, PWA icons, Firebase, Netlify, security headers and LLM cost logging.

Every app deploys independently from one monorepo and reports back to a central console, so views, errors and uptime are in one place.`,
    tech: ['Next.js', 'TypeScript', 'Firebase', 'Netlify', 'Claude Code'],
    highlights: [
      'Quality checklist: SEO, llms.txt, PWA icons, OG images, security headers, LLM cost logging',
      'Central console gallery aggregating views and errors across apps',
      'Each app deploys independently from one monorepo'
    ],
    galleryTitle: 'Apps built with the checklist',
    galleryNote: { text: 'PyroGuard also started from this template.', to: '/projects/pyroguard', label: 'Read about PyroGuard' },
    links: {
      live: 'https://launchpad-console.netlify.app',
      github: null
    },
    image: '/images/launchpad-rocket.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'meeplematch',
    visibility: 'merged',
    galleryOrder: 1,
    redirectTo: '/projects/launchpad',
    galleryLine: 'Swipe through a curated catalog of board games, and your votes drive recommendations you can buy on Amazon. It was the first app from the template and the design reference for the rest. I designed the look by hand: Comic Neue and Lilita One type, kraft-cardboard cards, candy colors and chunky offset-shadow buttons.',
    title: 'MeepleMatch',
    tagline: 'Swipe to discover your next board game.',
    description: 'Board game discovery with swipe-based voting. Swipe through curated games, get recommendations, buy on Amazon.',
    longDescription: `Tinder-style discovery for board games. Swipe through a curated catalog, and your votes drive personalized recommendations you can buy straight on Amazon.

First app shipped from the Launchpad template, and the design reference for the rest. Comic Neue and Lilita One type, kraft-cardboard cards, candy colors, chunky offset-shadow buttons. I designed the look by hand instead of using a template.`,
    tech: ['Next.js', 'Firebase', 'Amazon API', 'Tailwind'],
    highlights: [
      'Swipe-based discovery over a curated game catalog',
      'Personalized recommendations driven by your votes',
      'Amazon affiliate integration for buying',
      'Design reference for the other launchpad apps: kraft cards, candy colors'
    ],
    links: {
      live: 'https://meeplematch.netlify.app',
      github: null
    },
    image: '/images/launchpad/meeplematch.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'blackdiamond',
    visibility: 'unlisted',
    // No link to the demo on this page.
    liveLinkHidden: true,
    title: 'Black Diamond Alpine Wash',
    tagline: 'Exterior cleaning company site with quote flow.',
    description: 'Exterior cleaning company site with service pages, quote request form, and local SEO.',
    longDescription: `Small-business site for an exterior cleaning company — service pages, a quote request form backed by Firebase, and local SEO so it shows up for nearby searches.

The plainest app in the set. I built it to show the template handles an ordinary services business just as well as an AI app.`,
    tech: ['Next.js', 'Firebase', 'Tailwind'],
    highlights: [
      'Service pages and a quote request flow',
      'Local SEO: metadata, JSON-LD, and sitemap',
      'Firebase-backed quote submissions',
      'Shows the template can handle client work'
    ],
    links: {
      live: 'https://blackdiamond-alpine-wash.netlify.app',
      github: null
    },
    image: '/images/launchpad/blackdiamond.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'benchmark',
    visibility: 'merged',
    galleryOrder: 2,
    redirectTo: '/projects/launchpad',
    galleryLine: 'A joke app. Tell it anything you\'ve done (ran a marathon, shipped a startup, survived a group project) and Claude converts it into pounds on the bench. The result cards are made to screenshot and share, every LLM call is cost-logged like my other apps, and the API key stays server-side in Netlify Functions.',
    title: 'Benchmark',
    tagline: 'Turn any achievement into a bench press max.',
    description: 'A shareable joke app that translates any achievement into a bench-press max, using Claude.',
    longDescription: `Tell it anything you've done (ran a marathon, shipped a startup, survived a group project) and Claude converts it into pounds on the bench. It's a joke app.

The result cards are made to screenshot and share. Every LLM call is cost-logged to the portfolio's activity feed, like my other apps.`,
    tech: ['React', 'Vite', 'Claude API', 'Netlify Functions'],
    highlights: [
      'Claude translates any achievement into a bench max',
      'Screenshot-ready, shareable result cards',
      'API key stays server-side via Netlify Functions',
      'Per-call cost logging into the portfolio activity feed'
    ],
    links: {
      live: 'https://benchmark-app-azoni.netlify.app',
      github: null
    },
    image: '/images/launchpad/benchmark.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'repmatch',
    visibility: 'merged',
    galleryOrder: 3,
    redirectTo: '/projects/launchpad',
    galleryLine: 'Lifting with friends who are stronger or weaker than you stops being fun when the loads aren\'t comparable. Everyone enters their max, the app rolls a rep count, and each lifter gets a weight that\'s equally hard for them. I built it in an afternoon. It\'s one screen and a formula.',
    title: 'RepMatch',
    tagline: 'Workout rep-equivalence calculator for friends.',
    description: 'Input your max, roll a random rep count, and compete with friends at equal effort.',
    longDescription: `Lifting with friends who are stronger or weaker than you stops being fun when the loads aren't comparable. RepMatch normalizes effort: everyone enters their max, the app rolls a rep count, and each lifter gets a weight that's equally hard for them.

Built from the Launchpad template in an afternoon. It's one screen and a formula.`,
    tech: ['React', 'Vite', 'Tailwind'],
    highlights: [
      'Normalizes effort across different strength levels',
      'Roll a rep count, get everyone\'s equivalent weight',
      'Built for competing with friends at equal difficulty'
    ],
    links: {
      live: 'https://repmatch-app.netlify.app',
      github: null
    },
    image: '/images/launchpad/repmatch.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'crypto-tax-2025',
    visibility: 'unlisted',
    liveLinkHidden: true,
    title: 'Crypto Tax 2025',
    tagline: 'Wallet-first crypto tax reconstruction with a local guest mode.',
    description: 'A personal crypto transaction tool with wallet imports, FIFO calculations, a review queue, and exports formatted for TurboTax.',
    longDescription: `I built it to reconstruct a year of my crypto activity for taxes without handing it to a service I couldn't audit. Wallet-first imports, deterministic FIFO cost-basis math, and a review queue for the transactions that need a human call.

Exports are formatted for TurboTax. I built it for my own filing, with restricted sign-in and a guest mode that lets visitors explore the pipeline using data stored in their browser.`,
    tech: ['React', 'Vite', 'Firebase', 'Claude API'],
    highlights: [
      'Wallet-first transaction imports',
      'Deterministic FIFO cost-basis engine',
      'Exports formatted for TurboTax',
      'Restricted sign-in plus a local guest mode with no account required'
    ],
    links: {
      live: 'https://crypto-tax-2025.netlify.app',
      github: null
    },
    image: '/images/launchpad/crypto-tax-2025.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'pyroguard',
    // Off the Work page while v2 is being rebuilt. The page still renders.
    visibility: 'unlisted',
    displayOrder: 15,
    facts: { status: 'v2 rebuild in progress' },
    title: 'PyroGuard',
    tagline: 'Ops platform for fire & life-safety inspection contractors.',
    description: 'An operations platform for fire and life-safety inspection contractors. The first version is a playable demo, and I\'m rebuilding it from the ground up as v2.',
    longDescription: `An operations platform for fire and life-safety inspection contractors. I'm rebuilding it from the ground up as v2.

The first version is a playable demo. "A Day in the Field" walks through one NFPA 25 inspection from the riser to the invoice, including offline photo capture in a cellular dead zone.`,
    tech: ['Next.js', 'TypeScript', 'Tailwind'],
    highlights: [
      'Playable demo: one real NFPA 25 inspection, riser to invoice',
      'Offline photo capture in a cellular dead zone',
      'v2 is a ground-up rebuild that keeps the demo\'s design shell',
      'Tactical ops-console design language'
    ],
    links: {
      live: 'https://pyroguard-demo.netlify.app',
      github: null
    },
    image: '/images/launchpad/pyroguard.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'dayrun',
    visibility: 'unlisted',
    // No link to the app on this page.
    liveLinkHidden: true,
    title: 'Daily',
    tagline: 'An opt-in daily calendar with a public profile.',
    description: 'Sign in with Google, sync your Calendar, and choose which events appear on your public profile.',
    longDescription: `An opt-in calendar. Sign in with Google, sync your real Calendar, and choose exactly which events the world can see on your public /u/username profile.

It also keeps follow-ups and scheduling in one place instead of a spreadsheet.`,
    tech: ['Next.js', 'Firebase', 'Google Calendar API', 'Claude API'],
    highlights: [
      'Google sign-in with real Calendar sync',
      'Public /u/username profile with per-event visibility',
      'Follow-ups and scheduling in one place',
      'Nothing is public unless you toggle it on'
    ],
    links: {
      live: 'https://dayrun-app.netlify.app',
      github: null
    },
    image: '/images/launchpad/dayrun.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'macromarket',
    visibility: 'merged',
    galleryOrder: 4,
    redirectTo: '/projects/launchpad',
    galleryLine: 'People track protein closely but rarely compare what it costs. MacroMarket ranks foods, snacks and supplements by dollars per gram of protein, with a protein-goal calculator, a deals tab, a Claude-powered coach that recommends the cheapest picks for your target, and Amazon affiliate links.',
    title: 'MacroMarket',
    tagline: 'Foods ranked by cost per gram of protein.',
    description: 'Ranks foods, snacks, and supplements by dollars per gram of protein, with a goal calculator, deals tab, and AI protein coach.',
    longDescription: `People track protein intake closely but rarely compare what it costs. MacroMarket ranks foods, snacks, and supplements by dollars per gram of protein so you can hit your number without overpaying.

Includes a protein-goal calculator, a deals tab, and a Claude-powered coach that recommends the cheapest picks for your target. Amazon affiliate links for buying.`,
    tech: ['Next.js', 'Firebase', 'Claude API', 'Amazon Affiliate'],
    highlights: [
      'Every item ranked by dollars per gram of protein',
      'Protein-goal calculator plus a deals tab',
      'Claude-powered coach recommends the cheapest picks',
      'Amazon affiliate integration'
    ],
    links: {
      live: 'https://macromarket-app.netlify.app',
      github: null
    },
    image: '/images/launchpad/macromarket.svg',
    featured: false,
    category: 'launchpad'
  },
  {
    id: 'fab-stats-bot',
    visibility: 'merged',
    redirectTo: '/projects/fab-stats',
    metric: { value: '24', label: 'slash commands' },
    title: 'FaB Stats Discord Bot',
    tagline: 'Companion Discord bot for FaB Stats.',
    description: 'TypeScript Discord bot with 24 slash commands for Flesh and Blood community servers.',
    longDescription: `Companion bot for FaB Stats. Slash commands answer hero stats, matchup queries, and leaderboards directly in Discord without leaving the channel.

A heartbeat runs every two minutes, autocomplete handlers reduce search friction, and per-command analytics show me which queries get used.`,
    tech: ['TypeScript', 'Discord.js', 'Firebase Admin', 'Node.js'],
    highlights: [
      '24 slash commands across hero stats, matchups, and leaderboards',
      'Autocomplete on hero, player and card names',
      'Heartbeat + per-command analytics',
      'Used in Flesh and Blood community servers'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/bots.png',
    featured: false,
    category: 'games'
  },
  {
    id: 'tcgdoku',
    // No page of its own; /projects/tcgdoku redirects to /projects.
    visibility: 'merged',
    displayOrder: 16,
    redirectTo: '/projects',
    title: 'TCGDoku',
    tagline: 'A daily card-game puzzle with the same seed for everyone. It has a custom puzzle builder, shareable links, per-player streaks and stats, and card validation against Scryfall.',
    description: 'A daily trading card game puzzle. Everyone gets the same seeded puzzle, and results are shareable.',
    longDescription: `A daily puzzle for trading card games. Every player gets the same seeded puzzle so results are comparable, plus a custom puzzle builder for sharing your own.

Card validation hits the Scryfall API on submit. Streaks and shares persist in Firebase.`,
    tech: ['React', 'Firebase', 'Scryfall API', 'Netlify'],
    highlights: [
      'Seeded daily puzzle, same answer worldwide',
      'Custom puzzle builder and shareable links',
      'Live card validation against Scryfall',
      'Streaks and stats per player'
    ],
    links: {
      live: 'https://tcgdoku.netlify.app',
      github: null
    },
    image: '/images/tcgdoku.svg',
    featured: false,
    category: 'games'
  },
  {
    id: 'spell-brigade',
    // A hobby game: off the Work page, and no consulting close on its page.
    visibility: 'unlisted',
    closing: false,
    displayOrder: 13,
    facts: { role: 'Solo' },
    metric: { value: '6', label: 'zones · 3 classes' },
    title: 'Spell Brigade',
    tagline: 'Real-time multiplayer wizard game with AI-generated characters.',
    description: 'Real-time multiplayer wizard game with AI-generated characters, running on a server-authoritative Socket.IO loop.',
    longDescription: `A real-time multiplayer game. Wizards co-op through procedural dungeons over Socket.IO. Three classes (Pyromancer, Cryomancer, Arcanist) and six zones from Sanctuary to the Abyss.

It started as a single Node.js file. Once it got too big to read, I split the server into separate modules: auth, room manager, combat tick, persistence, AI generation. Fixing bugs got a lot easier after that.`,
    tech: ['React', 'Node.js', 'Socket.IO', 'Express', 'Firebase Admin'],
    highlights: [
      'Server-authoritative Socket.IO game loop',
      'Split the single-file server into modules with no downtime',
      'GPT-4o-mini character generator with balancing constraints',
      'Six progression zones, three classes, persistent ranks'
    ],
    links: {
      live: 'https://azoni.ai/game',
      github: null,
      internal: [{ to: '/game', label: 'Play the game' }],
    },
    image: '/images/spell-brigade-hero.svg',
    featured: false,
    category: 'games'
  },
  {
    id: 'polymarket-tool',
    visibility: 'unlisted',
    archived: true,
    metric: { value: '3', label: 'strategy modules' },
    title: 'Polymarket Edge Finder',
    tagline: 'Edge-finder for prediction markets.',
    description: 'Edge-finder for Polymarket. FastAPI backend ingests markets, React frontend explores spreads.',
    longDescription: `Pulls live Polymarket data, runs it through a few strategy modules (spread inefficiency, volume anomaly, directional momentum), and surfaces candidate edges.

It's a research tool. The frontend is for exploring markets; the backend is what an auto-trader would use if I built one.`,
    tech: ['FastAPI', 'Python', 'React', 'Vite', 'Recharts'],
    highlights: [
      'Live Polymarket ingestion pipeline',
      'Spread, volume, and momentum strategy modules',
      'Interactive frontend for scenario exploration',
      'Built for hypothesis-forming and market exploration'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/polymarket.svg',
    featured: false,
    category: 'fintech'
  },
  {
    id: 'image-pipeline-api',
    visibility: 'unlisted',
    archived: true,
    title: 'Image Pipeline API',
    tagline: 'FastAPI image worker with job queues and observability.',
    description: 'FastAPI image worker. Job queues, request tracing, agent lifecycles, dashboard endpoint.',
    longDescription: `Backend for handling image uploads, transformations, and async jobs without a queue service. SQLAlchemy-backed job tracking, Pydantic schemas, Pillow for the actual work.

Every request gets a trace ID and a duration metric. Background workers spin up and down with the FastAPI lifespan so a redeploy doesn't strand jobs. A small dashboard endpoint exposes queue depth, error rate, and recent traces.`,
    tech: ['FastAPI', 'SQLAlchemy', 'Pydantic', 'Pillow', 'Pytest'],
    highlights: [
      'Async job queue with SQLAlchemy persistence',
      'Trace IDs + duration metrics on every request',
      'Worker lifecycle managed via FastAPI lifespan',
      'Dashboard endpoint for queue depth + error rate'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/admin-panel.png',
    featured: false,
    category: 'infra'
  },
  {
    id: 'scryfall-ai',
    visibility: 'unlisted',
    liveLinkHidden: true,
    archived: true,
    title: 'Scryfall AI',
    tagline: 'Natural-language card search over Scryfall.',
    description: 'Plain-English requests turned into Scryfall query syntax. Ask for "blue counter spells under 3 mana", get the search string.',
    longDescription: `Scryfall's query language is powerful but unfriendly. Scryfall AI lets you ask for cards in plain English and turns the request into a working Scryfall query.

The output is plain Scryfall syntax. Drop the result into Scryfall's URL bar and it works.`,
    tech: ['Node.js', 'Express', 'Scryfall API'],
    highlights: [
      'Plain English to Scryfall query syntax',
      'Simple API; drop straight into a search URL',
      'For people who don\'t know Scryfall\'s syntax'
    ],
    links: {
      live: 'https://scryfall.netlify.app',
      github: null
    },
    image: '/images/scryfall.png',
    featured: false,
    category: 'ai'
  },
  {
    id: 'dustbunny',
    visibility: 'featured',
    displayOrder: 2,
    archived: true,
    closing: false,
    facts: { years: 'Sep 2021 – Jun 2022', role: 'Founder', status: 'Shut down' },
    metric: { value: '2,500/min', label: 'requests' },
    // A compressed copy of /images/dustbunny.png, which stays in the repo.
    // Cropped to the laptops in the middle of the photo.
    photo: { src: '/images/dustbunny-photo.jpg', alt: 'A room of laptops from the Dustbunny years.', width: 689, height: 919, crop: 'middle' },
    title: 'Dustbunny',
    tagline: 'A distributed NFT bidding bot I built and ran.',
    // Restates the resume (src/data/resume.js) and About (src/data/profile.js).
    description: 'A distributed NFT bidding bot: 50 machines coordinated through Redis, handling about 2,500 requests a minute.',
    longDescription: `An automated NFT bidding platform on OpenSea, distributed across 50 machines with Redis-backed coordination so they didn't trip over each other.

It handled about 2,500 requests a minute. When other bots changed their patterns, I adapted the strategy. When the marketplace cooled, I shut it down.`,
    tech: ['Node.js', 'Redis', 'Docker', 'OpenSea SDK', 'Web3'],
    highlights: [
      '50 machines coordinated through Redis',
      'About 2,500 requests a minute',
      'Strategy adapted as other bots changed theirs',
      'Safeguards against runaway bids'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/dustbunny-icon.png',
    featured: false,
    category: 'web3',
    caseStudy: {
      sections: [
        {
          heading: 'What it did',
          body: `Dustbunny was an automated bidding platform for NFTs on OpenSea. It priced bids from data kept in Redis, pulled in blockchain data, and had safeguards that stopped runaway bids.`,
        },
        {
          heading: 'How it ran',
          body: `It ran across 50 machines, coordinated through Redis so they didn't trip over each other, and handled about 2,500 requests a minute. Other bots kept changing their patterns, so I kept adapting the bidding strategy.`,
        },
        {
          heading: 'How it ended',
          body: `When the NFT market cooled, I shut it down.`,
        },
      ],
    },
  },
  {
    id: 'oli-fitness',
    visibility: 'featured',
    displayOrder: 1,
    archived: true,
    closing: false,
    // Every fact on this page links to a public source; checked 2026-12-14.
    // The dates and role follow those sources: the team formed for a September
    // 2016 hackathon, and the titles on record are COO and vice-president
    // (Axis 26, March 2017), then chief marketing officer (June 2017). The end
    // month, March 2018, is Charlton's own record, from his resume; no source
    // contradicts it. What the company's site only promised (a gym unit, the
    // phone app, the physical-therapy beta) is worded as a pitch, not as a
    // product. The resume (src/data/resume.js) keeps its own wording until
    // Charlton changes it.
    facts: { years: 'Sep 2016 – Mar 2018', role: 'Co-founder' },
    metric: { value: 'CHI 2017', label: 'ACM extended abstract' },
    title: 'OLI Fitness',
    tagline: 'A Kinect-based weight-training assistant I co-founded as a student at UW Tacoma.',
    description: 'A Kinect weight-training assistant: it tracked 25 joints and flagged risky form across six lifts, live.',
    longDescription: `I co-founded OLI Fitness as a student at UW Tacoma. Oli used a Microsoft Kinect to track 25 joints and flag movements that cause injury, live, across six lifts.

The work became an ACM CHI 2017 extended abstract, and OLI took third place in UW Tacoma's first VIBE Business Plan Competition.`,
    tech: ['C#', 'Kinect SDK', 'Computer vision'],
    highlights: [
      'ACM CHI 2017 extended abstract, one of 17 projects in the Student Research Competition',
      'Third place and $2,000, UW Tacoma VIBE Business Plan Competition 2017',
      'One of 36 teams, from 82, chosen for the UW Business Plan Competition investment round',
      'One of 10 startups TechCrunch chose for its Seattle pitch-off, June 2017'
    ],
    links: {
      live: null,
      github: null,
      paper: 'https://dl.acm.org/doi/abs/10.1145/3027063.3048429'
    },
    image: '/images/oli.png',
    featured: false,
    category: 'ai',
    caseStudy: {
      sections: [
        {
          heading: 'What it did',
          body: `Oli coached weightlifting with a Microsoft Kinect V2, with nothing worn on the body. It tracked 25 joints, worked out the angles between them on every frame, and drew a skeleton over the lifter on screen.

It covered six lifts: the squat, overhead press, deadlift, clean, jerk and bench press. Each lift was split into stages with their own checks for movements that cause injury, such as a shallow squat or knees drifting inward, and color-coded instructions, tips and warnings appeared around the skeleton during the set.

It also estimated the force of each lift from how far the weight moved and how heavy it was, worked out a one-rep max after each exercise, and saved the whole workout so the lifter, a trainer or a physical therapist could go back over it.

OLI’s site pitched it as a unit that would live in the gym, on its own or built into a power rack.`,
          sources: [
            { label: 'The extended abstract, in the ACM Digital Library', href: 'https://dl.acm.org/doi/10.1145/3027063.3048429' },
            { label: 'OLI’s site, April 2017 (archived)', href: 'https://web.archive.org/web/20170406180012/http://www.olifitness.com/' },
          ],
        },
        {
          heading: 'How it started',
          body: `Before computer science, I worked as a personal trainer and competed in powerlifting. In 2015 I went back to school to finish a degree in computer science, and by 2017 I was a senior in computer science and systems at UW Tacoma. Along the way I went to a lot of hackathons, more than 30 by June 2017, and was president of the programming club.

OLI began at one of them, the first Seattle Sports Tech Hackathon, run with the Seattle Sounders and Sportradar at Galvanize in Seattle in September 2016. While drumming up interest in it, I found that Alex Orozco and Ameet Toor had the same idea, and the three of us teamed up. After a day of hacking we had the first version of Oli.

Karan Toor, the fourth member, was drawn to its injury-prevention side, and the four of us kept working on it after the hackathon. In early 2017 we ran it as Axis 26. By spring it was OLI Fitness, and UW Tacoma listed a five-person team for its VIBE competition.`,
          sources: [
            { label: 'OLI’s site, April 2017 (archived)', href: 'https://web.archive.org/web/20170406180012/http://www.olifitness.com/' },
            { label: 'Axis 26’s site, March 2017 (archived)', href: 'https://web.archive.org/web/20170322194857/http://axis26.com.s3-website-us-west-2.amazonaws.com/' },
            { label: 'UW Tacoma’s VIBE teams, 2017 (archived)', href: 'https://web.archive.org/web/20170921013932/http://www.tacoma.uw.edu/news/article/vibe-competition-launches-15-startups' },
            { label: 'Global AI Hackathon organizers, June 2017 (archived)', href: 'https://web.archive.org/web/20170605191813/http://ai.hackathon.com/' },
            { label: 'GeekWire on the hackathon, September 2016', href: 'https://www.geekwire.com/2016/sports-technology-innovation-collide-sounders-sportradar-host-hackathon-seattle/' },
            { label: 'Seattle Sports Tech Meetup, April 2017', href: 'https://www.meetup.com/seattle-sports-tech-meetup/events/238322492/' },
          ],
        },
        {
          heading: 'My part',
          body: `I co-founded OLI. Karanbir Toor, Ameet Toor, Alexander Orozco and I were the four UW Tacoma students who built Oli and wrote it up for CHI 2017, and Dr. Raghavi Sakpal was our mentor.

At Axis 26 my titles were chief operating officer and vice-president. By mid-2017 I was chief marketing officer, and I traveled around the country to get OLI in front of people. At Collision in New Orleans I refined my elevator pitch by trial and error as the conference went on. In June 2017 Alex and I were listed as the organizers of the Seattle site of the Global AI Hackathon.`,
          sources: [
            { label: 'The extended abstract, in the ACM Digital Library', href: 'https://dl.acm.org/doi/10.1145/3027063.3048429' },
            { label: 'Seattle Sports Tech Meetup, April 2017', href: 'https://www.meetup.com/seattle-sports-tech-meetup/events/238322492/' },
            { label: 'Axis 26’s site, March 2017 (archived)', href: 'https://web.archive.org/web/20170322194857/http://axis26.com.s3-website-us-west-2.amazonaws.com/' },
            { label: 'Global AI Hackathon organizers, June 2017 (archived)', href: 'https://web.archive.org/web/20170605191813/http://ai.hackathon.com/' },
            { label: 'My post from Collision, May 2017', href: 'https://medium.com/empowered-by-oli/how-i-survived-collision-alpha-2017-5c6129a5f1d5' },
          ],
        },
        {
          heading: 'Competitions and events',
          decisions: [
            {
              date: 'Feb 2017',
              text: 'Pitched at the Seattle regional of TigerLaunch, a student startup contest whose finals are held at Princeton.',
              cite: [
                { label: 'TigerLaunch (archived)', href: 'https://web.archive.org/web/20170703040823/http://www.tigerlaunch.com/seattle-regional' },
                { label: 'GeekWire', href: 'https://www.geekwire.com/2017/students-pitch-everything-non-toxic-pesticides-fashion-startups-collegiate-entrepreneurial-contest-tigerlaunch/' },
              ],
            },
            {
              date: 'Apr 2017',
              text: 'Won the Roadmunk sponsor prize at the Synergy Tech Startup Contest in Seattle.',
              cite: [{ label: 'Synergy (archived)', href: 'https://web.archive.org/web/20180104110502/http://synergycontest.com/' }],
            },
            {
              date: 'Apr 2017',
              text: 'One of 36 teams, from 82, chosen for the investment round of the UW Business Plan Competition.',
              cite: [{ label: 'UW Foster School (archived)', href: 'https://web.archive.org/web/20211017053533/https://blog.foster.uw.edu/student-finalists-selected-2017-uw-business-plan-competition/' }],
            },
            {
              date: 'May 2017',
              text: 'Took part in Collision in New Orleans through ALPHA, its program for early-stage startups.',
              cite: [
                { label: 'ALPHA (archived)', href: 'https://web.archive.org/web/20170322230508/https://collisionconf.com/startups/alpha' },
                { label: 'Collision on X', href: 'https://x.com/CollisionHQ/status/860225078272950272' },
                { label: 'My post', href: 'https://medium.com/empowered-by-oli/how-i-survived-collision-alpha-2017-5c6129a5f1d5' },
              ],
            },
            {
              date: 'May 2017',
              text: 'Third place and $2,000 in UW Tacoma’s first VIBE Business Plan Competition.',
              cite: [
                { label: 'UW Tacoma (archived)', href: 'https://web.archive.org/web/20170627113400/http://www.tacoma.uw.edu/news/article/drink-eat-work-out-winning-business-plans-build-simple-ideas' },
                { label: 'Video of the pitch', href: 'https://www.youtube.com/watch?v=eiEl3xnTQ6I' },
              ],
            },
            {
              date: 'May 2017',
              text: 'One of 17 projects in the CHI 2017 Student Research Competition in Denver, published as an extended abstract.',
              cite: [
                { label: 'CHI 2017 program (PDF)', href: 'https://chi2017.acm.org/assets/chi2017printprogforweb.pdf' },
                { label: 'ACM Digital Library', href: 'https://dl.acm.org/doi/10.1145/3027063.3048429' },
              ],
            },
            {
              date: 'Jun 2017',
              text: 'One of 10 startups TechCrunch chose for its Seattle pitch-off.',
              cite: [{ label: 'TechCrunch', href: 'https://techcrunch.com/2017/06/14/these-are-the-10-companies-pitching-at-techcrunchs-seattle-meetup/' }],
            },
          ],
        },
        {
          heading: 'What happened next',
          body: `By mid-2017 OLI’s site pitched Oli as an app for 3D-enabled smartphones and took sign-ups for a beta: you would record your sessions, and Oli would alert you when you were at risk of injury. By early 2018 the company had turned to physical therapy. In January it was looking for physical therapists to join a beta test, and by March its site pitched Oli as a digital therapy assistant on the patient’s phone.

Researchers have since cited our CHI extended abstract in work on tracking exercise: at IEEE MASS in 2020, and in the ACM journal IMWUT in 2023.`,
          sources: [
            { label: 'OLI’s site, July 2017 (archived)', href: 'https://web.archive.org/web/20170725040330/http://www.olifitness.com/' },
            { label: 'Oli on Medium, January 2018', href: 'https://medium.com/empowered-by-oli/we-need-the-physical-therapists-to-join-81dc08783ec7' },
            { label: 'Oli’s site, March 2018 (archived)', href: 'https://web.archive.org/web/20180327184522/https://www.youroli.com/' },
            { label: 'Zhou et al., IEEE MASS 2020', href: 'https://doi.org/10.1109/MASS50613.2020.00070' },
            { label: 'Kim et al., ProxiFit, ACM IMWUT 2023', href: 'https://doi.org/10.1145/3610920' },
          ],
        },
      ],
    },
  },
  {
    id: 'hashmaps',
    visibility: 'other',
    displayOrder: 17,
    archived: true,
    closing: false,
    title: 'HashMaps',
    tagline: 'A hashtag generator from photos and location, built in college. 1st place at the T-Mobile Big Data Hackathon.',
    description: 'A hashtag generator that combined image analysis with location data. It won 1st place at the T-Mobile Big Data Hackathon.',
    longDescription: `Built at the T-Mobile Big Data Hackathon. You take a photo, OpenCV picks out the objects and the scene, and the app combines them with the phone's location to suggest hashtags ready to paste.

It won 1st place. It was one of the first things I built start to finish under a deadline.`,
    tech: ['Python', 'OpenCV', 'Geolocation API'],
    highlights: [
      '1st place at the T-Mobile Big Data Hackathon',
      'Image analysis combined with location',
      'Hashtags ready to paste'
    ],
    links: {
      live: null,
      github: null
    },
    image: '/images/hashmaps-icon.png',
    featured: false,
    category: 'ai'
  }
];

export const categories = {
  all: 'All Projects',
  ai: 'AI and ML',
  infra: 'Platforms and Infra',
  launchpad: 'Launchpad',
  fintech: 'Fintech',
  web3: 'Web3',
  games: 'Games',
  web: 'Web Apps'
};

export const VISIBILITIES = ['featured', 'other', 'unlisted', 'merged'];
// Only these show up on /projects and in prev/next links.
export const LISTED_VISIBILITIES = ['featured', 'other'];

const byOrder = (a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
export const getWorkGroups = (list = projects) => ({
  featured: list.filter((p) => p.visibility === 'featured').sort(byOrder),
  other: list.filter((p) => p.visibility === 'other').sort(byOrder),
});
// Projects whose content was folded into another project's page.
// Gallery order is set here, so it doesn't depend on how the list was sorted.
export const getMergedInto = (id, list = projects) =>
  list.filter((p) => p.visibility === 'merged' && p.redirectTo === `/projects/${id}`)
    .sort((a, b) => (a.galleryOrder ?? 999) - (b.galleryOrder ?? 999));

// '3,976 players · 1,671,711 matches tracked, as of December 10, 2026'
export const proofLine = (proof) => (proof?.items?.length
  ? `${proof.items.map((item) => `${item.value} ${item.label}`).join(' · ')}, as of ${proof.asOf}`
  : null);

export const getFeaturedProjects = () => projects.filter((p) => p.featured);
export const getProjectById = (id) => projects.find((p) => p.id === id);
export const getProjectsByCategory = (category) =>
  category === 'all' ? projects : projects.filter((p) => p.category === category);
