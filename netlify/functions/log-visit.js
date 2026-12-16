const admin = require('firebase-admin');
const { rateKey } = require('./owner-auth-util');
// Cross-boundary require of the site registry, the same way leaderboard.js
// pulls it in: esbuild bundles it and interops the ESM named exports.
const { BEACON_SITES, LAUNCHPAD_SITES } = require('../../src/data/sites');

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
    });
  }
}

const db = admin.apps.length ? admin.firestore() : null;

// Each row carries `ttl`, 40 days after the visit, so a Firestore TTL policy on
// site_visits.ttl could delete old rows. Leave that policy off unless the
// visit history should go: the leaderboard's 1, 7 and 30-day windows fit in
// 40 days, but its all-time total counts every row since START_DATE.
const TTL_DAYS = 40;

// This is the single canonical visit sink for every portfolio site. Only the
// sources in src/data/sites.js are recorded: those are the ones the
// leaderboard counts, so a row with any other source would never be read. A
// visit with no source is azoni.ai's own (App.jsx sends an empty body).
const KNOWN_SOURCES = new Set([...BEACON_SITES, ...LAUNCHPAD_SITES].map((site) => site.key));

function cleanSource(raw) {
  if (raw === undefined || raw === null || raw === '') return 'azoni';
  if (typeof raw !== 'string') return null;
  const source = raw.trim().toLowerCase();
  return KNOWN_SOURCES.has(source) ? source : null;
}

// Per-address cap (best effort, per warm instance; rateKey counts an IPv6 /64
// as one address). A browser sends one visit per site per tab, but a site can
// also send its visits from its own server, so one address can carry a whole
// site's traffic (the busiest site had about 240 visits a day in December
// 2026). 120 in 10 minutes leaves room for that and still stops a loop from
// one address; past it, visits from the address aren't recorded until the
// window ends.
const MAX_PER_WINDOW = 120;
const WINDOW_MS = 10 * 60 * 1000;
const recent = new Map();

function overLimit(ip) {
  const now = Date.now();
  const rec = recent.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) {
    if (recent.size > 5000) recent.clear(); // cap memory on hot instances
    recent.set(ip, { first: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_PER_WINDOW;
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: '{"error":"POST only"}' };

  let raw;
  try {
    raw = JSON.parse(event.body || '{}').source;
  } catch {}
  const source = cleanSource(raw);

  // Addresses over the cap and unknown sources get the same quiet reply:
  // callers are fire-and-forget beacons, and nothing is written. Every request
  // counts toward the cap, so the unknown-source line below stops there too.
  // An unknown source is logged (a site whose entry in src/data/sites.js isn't
  // deployed yet shows up here); only its first 40 characters, quoted. A body
  // without a source counts as azoni.ai (cleanSource), so it isn't logged.
  if (overLimit(rateKey(event))) {
    return { statusCode: 200, headers, body: '{"ok":true}' };
  }
  if (!source) {
    console.warn('[log-visit] unknown source:', typeof raw === 'string' ? JSON.stringify(raw.slice(0, 40)) : typeof raw);
    return { statusCode: 200, headers, body: '{"ok":true}' };
  }

  // Single source of truth: one tiny row per session-visit in `site_visits`.
  // Kept out of `agent_activity` on purpose so it never bloats the ops feed.
  if (db) {
    const now = admin.firestore.Timestamp.now();
    const ttl = admin.firestore.Timestamp.fromMillis(now.toMillis() + TTL_DAYS * 86_400_000);
    await db
      .collection('site_visits')
      .add({ source, ts: now, ttl })
      .catch((err) => console.error('[log-visit] Firestore write failed:', err.message));
  }

  return { statusCode: 200, headers, body: '{"ok":true}' };
};
