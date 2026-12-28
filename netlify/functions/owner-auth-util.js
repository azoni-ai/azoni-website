// Shared auth helpers for the gated functions.
// - The owner's passwords: BOARD_ADMIN_PASSWORD covers /board and /hub
//   (board-admin, hub-admin), and RAG_ADMIN_KEY covers the /admin panel's
//   functions (admin-data, billing-admin, ai-tools-admin, meet-admin).
// - Shared secrets: lib/feed-senders.js compares AGENT_WEBHOOK_SECRET with
//   secretMatches, for the webhooks (log-agent-activity, discord-bots).
// - rateKey: the per-address key for the failure limit here and for the
//   per-address caps in chat-log, log-visit and meet.
//
// Helper module only — not a function endpoint (same pattern as chat-core.js
// and embed-util.js living in this directory).

const crypto = require('crypto');

const sha256 = (value) => crypto.createHash('sha256').update(value).digest();

// Constant-time check of a provided secret against the expected one. Both
// sides are hashed first, so the time taken doesn't depend on either length.
// Fails closed: an unset or empty expected value matches nothing.
function secretMatches(provided, expected) {
  if (typeof expected !== 'string' || !expected) return false;
  if (typeof provided !== 'string' || !provided) return false;
  return crypto.timingSafeEqual(sha256(provided), sha256(expected));
}

// Constant-time password check for /board and /hub.
function tokenOk(token) {
  return secretMatches(token, process.env.BOARD_ADMIN_PASSWORD);
}

function clientIp(event) {
  const headers = (event && event.headers) || {};
  return (
    headers['x-nf-client-connection-ip'] ||
    (headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    'unknown'
  );
}

// The key the per-address limits count under. One IPv6 client usually holds a
// whole /64 (a home network, a phone, a cloud server), so IPv6 addresses count
// by their first four groups. IPv4 addresses, and anything that doesn't parse
// as IPv6, count as they are. So do IPv6 forms that carry an IPv4 address in
// their last groups (a /64 of all zeros, or the NAT64 prefix 64:ff9b::/96):
// their /64 would put many clients under one key.
function rateKey(event) {
  const ip = clientIp(event);
  if (!ip.includes(':')) return ip;
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) return mapped[1];
  const halves = ip.split('%')[0].toLowerCase().split('::');
  if (halves.length > 2) return ip;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  // A dotted IPv4 tail (64:ff9b::1.2.3.4) fills two groups.
  const width = (parts) => parts.reduce((n, part) => n + (part.includes('.') ? 2 : 1), 0);
  const fill = halves.length === 2 ? Math.max(8 - width(head) - width(tail), 0) : 0;
  const groups = [...head, ...Array(fill).fill('0'), ...tail].slice(0, 4);
  if (groups.length < 4 || !groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return ip;
  const prefix = groups.map((group) => parseInt(group, 16).toString(16)).join(':');
  if (prefix === '0:0:0:0' || prefix === '64:ff9b:0:0') return ip;
  return `${prefix}::/64`;
}

// Best-effort limit on wrong passwords (per warm lambda instance): after 10
// failures from one address (rateKey) within 10 minutes, refuse before
// comparing.
const MAX_FAILURES = 10;
const WINDOW_MS = 10 * 60 * 1000;
const failedAuth = new Map();

function throttled(key) {
  const rec = failedAuth.get(key);
  return !!rec && rec.count >= MAX_FAILURES && Date.now() - rec.first < WINDOW_MS;
}

// Counts one failed attempt from an address. Pass the value that failed: one
// that already failed from this address in the window isn't counted again. A
// tab still holding an old password repeats the same value, while guessing
// needs a new value each time. Only a short hash of each value is kept, in
// memory. Without a value (the second argument left out), every call counts.
function recordFailure(key, token) {
  const now = Date.now();
  let rec = failedAuth.get(key);
  if (!rec || now - rec.first > WINDOW_MS) {
    if (failedAuth.size >= 500) failedAuth.clear(); // cap memory on hot instances
    rec = { count: 0, first: now, seen: new Set() };
    failedAuth.set(key, rec);
  }
  if (token !== undefined) {
    const tag = typeof token === 'string' ? sha256(token).toString('hex').slice(0, 16) : 'not-a-string';
    if (rec.seen.has(tag)) return;
    rec.seen.add(tag);
  }
  rec.count += 1;
}

// The owner check for the admin functions. An address over the failure limit
// is refused before the password is compared, so the limit holds against
// guessing; a correct password from that address waits out the window too.
// The caller passes the expected value (for example process.env.RAG_ADMIN_KEY)
// and gets { ok: true }, or { ok: false, status } with status 429 (over the
// limit) or 401 (wrong or missing password).
function checkOwner(event, token, expected) {
  const key = rateKey(event);
  if (throttled(key)) return { ok: false, status: 429 };
  if (secretMatches(token, expected)) return { ok: true };
  recordFailure(key, typeof token === 'string' ? token : '');
  return { ok: false, status: 401 };
}

module.exports = { secretMatches, tokenOk, throttled, recordFailure, clientIp, rateKey, checkOwner };
