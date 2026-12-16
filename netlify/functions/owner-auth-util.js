// Shared auth helpers for the gated functions.
// - The owner's passwords: BOARD_ADMIN_PASSWORD covers /board and /hub
//   (board-admin, hub-admin), and RAG_ADMIN_KEY covers the /admin panel's
//   functions (admin-data, billing-admin, ai-tools-admin, meet-admin).
// - Shared secrets: the webhooks (log-agent-activity, log-error, discord-bots)
//   compare AGENT_WEBHOOK_SECRET with secretMatches.
//
// Helper module only — not a function endpoint (same pattern as chat-core.js
// and embed-util.js living in this directory).

const crypto = require('crypto');

// Constant-time check of a provided secret against the expected one. Both
// sides are hashed first, so the time taken doesn't depend on either length.
// Fails closed: an unset or empty expected value matches nothing.
function secretMatches(provided, expected) {
  if (typeof expected !== 'string' || !expected) return false;
  if (typeof provided !== 'string' || !provided) return false;
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// Constant-time password check for /board and /hub.
function tokenOk(token) {
  return secretMatches(token, process.env.BOARD_ADMIN_PASSWORD);
}

// Best-effort brute-force throttle (per warm lambda instance): after 10
// failures from an IP within 10 minutes, reject before comparing.
const failedAuth = new Map();

function throttled(ip) {
  const rec = failedAuth.get(ip);
  return !!rec && rec.count >= 10 && Date.now() - rec.first < 10 * 60 * 1000;
}

function recordFailure(ip) {
  const now = Date.now();
  const rec = failedAuth.get(ip);
  if (!rec || now - rec.first > 10 * 60 * 1000) {
    failedAuth.set(ip, { count: 1, first: now });
  } else {
    rec.count += 1;
  }
  if (failedAuth.size > 500) failedAuth.clear(); // cap memory on hot instances
}

function clientIp(event) {
  return (
    event.headers['x-nf-client-connection-ip'] ||
    (event.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    'unknown'
  );
}

// The owner check for the admin functions. An IP over the failure limit is
// refused before the password is compared, so the limit holds against
// guessing; a correct password from that IP waits out the window too. The
// caller passes the expected value (for example process.env.RAG_ADMIN_KEY).
// Returns 'ok', 'throttled' or 'denied'.
function checkOwner(event, token, expected) {
  const ip = clientIp(event);
  if (throttled(ip)) return 'throttled';
  if (secretMatches(token, expected)) return 'ok';
  recordFailure(ip);
  return 'denied';
}

module.exports = { secretMatches, tokenOk, throttled, recordFailure, clientIp, checkOwner };
