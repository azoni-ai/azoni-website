// Records one assistant turn from the chat page in `chatLogs`.
//
// The page (src/hooks/useChat.js) used to write this row straight to
// Firestore, so firestore.rules had to let any browser create chatLogs
// documents. Now the page posts here: this function checks and trims every
// field, writes the row with the Admin SDK and stamps the server's time, and
// the rules deny client writes to chatLogs.
//
// The server writes its own row for each turn too (chat-core.js, chat.js).
// This one adds what only the page knows: how long the answer took, whether a
// partial answer was kept, the linked session, and text up to 15,000
// characters. The admin Chat usage tab merges the two rows and keeps only the
// fields it shows (mergeChatLogs and safeChatRow in src/pages/admin-chat-lib.js),
// so the fields and their names are the ones the page always wrote. A new
// field needs adding there too.
//
// POST /.netlify/functions/chat-log  (same-origin, Content-Type: application/json)

const admin = require('firebase-admin');
const { rateKey } = require('./owner-auth-util');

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

const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const reply = (statusCode, data) => ({ statusCode, headers, body: JSON.stringify(data) });

const MAX_BODY_CHARS = 120000;
const MAX_TEXT = 15000;
const ID_PATTERN = /^[A-Za-z0-9_.:-]{1,100}$/;

// Per-address cap (best effort, per warm instance; rateKey counts an IPv6 /64
// as one address): a visitor's turn takes seconds, so 60 in 10 minutes is far
// above real use.
const MAX_PER_WINDOW = 60;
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

// IDs look like session_1765843200000_abc1234. The admin tab groups rows by
// them, so names of built-in object properties (constructor, __proto__,
// toString...) are refused as well.
const id = (value) => (
  typeof value === 'string' && ID_PATTERN.test(value) && !(value in Object.prototype) ? value : null
);
const text = (value) => (typeof value === 'string' ? value.slice(0, MAX_TEXT) : '');
const label = (value, max) => (typeof value === 'string' && value ? value.slice(0, max) : null);

// usage keeps only what the admin tabs read, as plain values: token counts as
// numbers; model, display name and provider as short strings; the three costs
// as decimal strings (the chat functions send them as toFixed(6) strings).
// Anything else the model API returned is dropped.
const USAGE_COUNTS = ['prompt_tokens', 'completion_tokens', 'total_tokens'];
const USAGE_LABELS = { model: 100, modelName: 100, provider: 60 };
const USAGE_COSTS = ['inputCost', 'outputCost', 'totalCost'];
const DECIMAL = /^\d{1,12}(\.\d{1,12})?$/;

function usageOf(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out = {};
  for (const key of USAGE_COUNTS) {
    const n = value[key];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 0) out[key] = Math.round(n);
  }
  for (const [key, max] of Object.entries(USAGE_LABELS)) {
    const v = label(value[key], max);
    if (v) out[key] = v;
  }
  for (const key of USAGE_COSTS) {
    const v = value[key];
    if (typeof v === 'string' && DECIMAL.test(v)) out[key] = v;
    else if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[key] = v.toFixed(6);
  }
  return Object.keys(out).length ? out : null;
}

// rag and fitness are small objects the chat functions return. Keep one only
// if it is a plain object and its JSON fits the cap; otherwise note that it
// was left out rather than storing something oversized.
function smallObject(value, maxChars) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object' || Array.isArray(value)) return null;
  let json;
  try { json = JSON.stringify(value); } catch { return null; }
  if (json.length > maxChars) return { omitted: true, chars: json.length };
  return JSON.parse(json);
}

function latency(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 10 * 60 * 1000 ? Math.round(n) : null;
}

// The row exactly as the page used to write it, minus anything unexpected.
function toRow(body) {
  return {
    sessionId: id(body.sessionId),
    linkedSessionId: id(body.linkedSessionId),
    journeyId: id(body.journeyId),
    turnId: id(body.turnId),
    userMessage: text(body.userMessage),
    assistantMessage: text(body.assistantMessage),
    mode: label(body.mode, 40),
    model: label(body.model, 100),
    modelName: label(body.modelName, 100),
    usage: usageOf(body.usage),
    rag: smallObject(body.rag, 20000),
    fitness: smallObject(body.fitness, 20000),
    latencyMs: latency(body.latencyMs),
    streamed: body.streamed === true,
    partial: body.partial === true,
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'POST only' });
  const type = event.headers?.['content-type'] || event.headers?.['Content-Type'] || '';
  if (!type.toLowerCase().startsWith('application/json')) return reply(415, { error: 'JSON only' });
  if ((event.body || '').length > MAX_BODY_CHARS) return reply(413, { error: 'Too large' });

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return reply(400, { error: 'Invalid JSON' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { error: 'Invalid JSON' });
  // Counted before the row is checked, so refused rows use up the address's
  // turns too, and the warning below stops at the cap.
  if (overLimit(rateKey(event))) return reply(429, { error: 'Too many turns' });

  const row = toRow(body);
  if (!row.sessionId) {
    // The page always sends one, so this shows in the function log if its
    // id format and ID_PATTERN ever drift apart.
    console.warn('[chat-log] refused a row without a valid sessionId');
    return reply(400, { error: 'sessionId required' });
  }
  if (!db) {
    console.warn('[chat-log] Firestore is not configured; row not recorded');
    return reply(503, { error: 'Firestore unavailable' });
  }

  try {
    await db.collection('chatLogs').add({ ...row, timestamp: admin.firestore.FieldValue.serverTimestamp() });
    return reply(200, { ok: true });
  } catch (err) {
    console.error('[chat-log] write failed:', err.message);
    return reply(500, { error: 'Not recorded' });
  }
};

// For tests.
exports._toRow = toRow;
