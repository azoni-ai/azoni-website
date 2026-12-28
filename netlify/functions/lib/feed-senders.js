// Who may write to the activity feed, and what. Used by log-agent-activity,
// log-error and discord-bots.
//
// An app with a key of its own words its entries itself, and the key decides
// the `source`. Only the key's SHA-256 is here. The key is 32 random bytes and
// lives in that app's settings (Row Crew: AGENT_WEBHOOK_SECRET on its Netlify
// site).
//
// AGENT_WEBHOOK_SECRET on this site is one key that several apps share. With
// it, an app reports that one of the events below happened, and the words come
// from here. A new event of such an app needs a line in that list.

const crypto = require('crypto');
const { secretMatches } = require('../owner-auth-util');

const OWN_KEYS = {
  rowcrew: '84529c88b5e5e67992c53a47932702831417c432d16c46188cf9f30da37d2daf',
};

// '#' is the first number in the title the app sent ("25 matches imported").
const SHARED_KEY_EVENTS = {
  benchpressonly: { site_visit: 'Site visit' },
  'old-ways-today': { site_visit: 'Site visit' },
  fabstats: {
    page_view_summary: '# page views today',
    match_logged: 'Match logged',
    matches_imported: '# matches imported',
    minigame_completed: 'Minigame completed',
    fabstats_activity: 'FaB Stats activity',
  },
  'fab-stats-bot': { discord_command: 'Discord command' },
  macromarket: { content_posted: 'Posted a card' },
  // Row Crew's cloud functions. Its site has the key above.
  rowcrew: {
    row_verified: 'Rowing photo read',
    group_created: 'Group created',
    group_joined: 'Group joined',
    challenge_created: 'Challenge created',
    admin_transferred: 'Group admin changed',
  },
};
// The one event in that list that reports what an AI call cost, in dollars. A
// photo costs well under a cent.
const COST_EVENT = 'row_verified';
const MAX_COST = { sharedKey: 0.02, ownKey: 1 };

// { app } for an app's own key, { app: null } for the shared one, and null for
// anything else, which is everything while AGENT_WEBHOOK_SECRET isn't set.
function senderOf(secret) {
  if (typeof secret !== 'string' || !secret) return null;
  const hash = crypto.createHash('sha256').update(secret).digest('hex');
  const app = Object.keys(OWN_KEYS).find((name) => OWN_KEYS[name] === hash);
  if (app) return { app };
  return secretMatches(secret, process.env.AGENT_WEBHOOK_SECRET) ? { app: null } : null;
}

const WORD = /^[a-z][a-z0-9_-]{0,39}$/i;
const isWord = (value) => typeof value === 'string' && WORD.test(value);
const line = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

function listedTitle({ source, type, title }) {
  if (typeof source !== 'string' || !Object.hasOwn(SHARED_KEY_EVENTS, source)) return '';
  if (typeof type !== 'string' || !Object.hasOwn(SHARED_KEY_EVENTS[source], type)) return '';
  const words = SHARED_KEY_EVENTS[source][type];
  if (!words.startsWith('# ')) return words;
  const number = /\d(?:[\d,]{0,8}\d)?/.exec(line(title, 160));
  return number ? words.replace('#', number[0]) : words[2].toUpperCase() + words.slice(3);
}

function wordsOnly(metadata, names) {
  return Object.fromEntries(Object.entries(Object(metadata))
    .filter(([name, value]) => isWord(name) && isWord(value) && (!names || names.includes(name)))
    .slice(0, 10));
}

function usage({ model, tokens, cost }, maxCost) {
  const counts = Object.entries(Object(tokens)).filter(([name, count]) => (
    ['prompt', 'completion', 'total'].includes(name) && Number.isInteger(count) && count >= 0 && count <= 1_000_000
  ));
  return {
    ...(typeof model === 'string' && /^[a-z0-9][a-z0-9._:/-]{0,59}$/i.test(model) && { model }),
    ...(counts.length > 0 && { tokens: Object.fromEntries(counts) }),
    ...(typeof cost === 'number' && cost >= 0 && cost <= maxCost && { cost }),
  };
}

// The agent_activity fields for one request, without the timestamp, or null
// when this sender can't record it.
function feedEntry({ app }, body) {
  if (app) {
    const title = line(body.title, 160);
    if (!isWord(body.type) || !title) return null;
    return {
      type: body.type,
      title,
      description: line(body.description, 500),
      reasoning: '',
      source: app,
      metadata: wordsOnly(body.metadata),
      ...usage(body, MAX_COST.ownKey),
    };
  }
  const title = listedTitle(body);
  if (!title) return null;
  return {
    type: body.type,
    title,
    description: '',
    reasoning: '',
    source: body.source,
    metadata: wordsOnly(body.metadata, ['channel', 'platform']),
    ...(body.type === COST_EVENT && usage(body, MAX_COST.sharedKey)),
    sharedKey: true,
  };
}

module.exports = { senderOf, feedEntry };
