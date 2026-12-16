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
// characters. The admin tabs merge the two rows (mergeChatLogs in Admin.jsx),
// so the fields and their names are the ones the page always wrote.
//
// POST /.netlify/functions/chat-log  (same-origin, Content-Type: application/json)

const admin = require('firebase-admin');
const { clientIp } = require('./owner-auth-util');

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

// Per-IP cap (best effort, per warm instance): a visitor's turn takes seconds,
// so 60 in 10 minutes is far above real use.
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

const id = (value) => (typeof value === 'string' && ID_PATTERN.test(value) ? value : null);
const text = (value) => (typeof value === 'string' ? value.slice(0, MAX_TEXT) : '');
const label = (value, max) => (typeof value === 'string' && value ? value.slice(0, max) : null);

// usage, rag and fitness are small objects the chat functions return. Keep one
// only if it is a plain object and its JSON fits the cap; otherwise note that
// it was left out rather than storing something oversized.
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
    usage: smallObject(body.usage, 2000),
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

  const row = toRow(body);
  if (!row.sessionId) return reply(400, { error: 'sessionId required' });
  if (overLimit(clientIp(event))) return reply(429, { error: 'Too many turns' });
  if (!db) return reply(503, { error: 'Firestore unavailable' });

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
