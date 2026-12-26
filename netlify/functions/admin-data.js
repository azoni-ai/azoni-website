// netlify/functions/admin-data.js
// Token-gated data plane for the admin panel. Exists so the Firestore rules can
// stop granting public read on chatLogs (visitor conversations) and public write
// on settings — the panel calls this instead of the client SDK, and the Admin
// SDK here bypasses rules.
//
// Auth: Authorization: Bearer <RAG_ADMIN_KEY>, checked with checkOwner from
// owner-auth-util (constant-time, and an address over the failure limit is refused
// before comparing). POST { action, ...params }. The 'auth' action is the login
// check — the panel sends the entered password and stores it as the bearer
// token on success. It goes through the same check and the same limit.
//
// 2026-08 admin cleanup: the panel is now Chat usage + Comments + Billing, so
// this function keeps only their actions. The removed actions (blog/eval/gaps/
// errors/agent-logs/profile writes and the Moltbook proxy) are in git history
// if a tab ever comes back.

const { checkOwner } = require('./owner-auth-util');

let admin = null;
let db = null;

const ADMIN_KEY = process.env.RAG_ADMIN_KEY;

function initFirebase() {
  if (db) return true;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) return false;
  try {
    admin = require('firebase-admin');
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, '\n'),
        }),
      });
    }
    db = admin.firestore();
    return true;
  } catch (err) {
    console.error('[admin-data] Firebase init failed:', err.message);
    return false;
  }
}

function bearerToken(event) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  return authHeader.replace(/^Bearer\s+/i, '').trim();
}

// Only a real Timestamp converts; a stored map with some other toDate field
// reads as no time instead of throwing and failing the whole list.
const tsToIso = (t) => (typeof t?.toDate === 'function' ? t.toDate().toISOString() : null);

// Test runs name their sessions like this, and the list of conversations leaves them out.
const TEST_SESSION = /^(probe_|deploy_|verify_|diag_|fix_|nft_probe|final_)/;
// How visitors' sessions are named: the chat page, the home page's old chat box, and a request without a name.
const VISITOR_SESSIONS = ['session_', 'home_', 'server_'];

// The newest conversations. One test run can fill the newest rows, so visitors' sessions are also
// looked up by name. When such a lookup fails, the list still shows what the newest rows hold.
async function listChatLogs(count) {
  const rows = db.collection('chatLogs');
  const [newest, ...byName] = await Promise.allSettled([
    rows.orderBy('timestamp', 'desc').limit(count).get(),
    ...VISITOR_SESSIONS.map((name) => rows.where('sessionId', '>=', name).where('sessionId', '<', `${name}\uf8ff`)
      .orderBy('sessionId', 'desc').limit(count).get()),
  ]);
  if (newest.status === 'rejected') throw newest.reason;
  const found = new Map();
  for (const lookup of [newest, ...byName]) {
    if (lookup.status === 'rejected') console.warn('[admin-data] a chat log lookup by session name failed:', lookup.reason?.message);
    else for (const doc of lookup.value.docs) found.set(doc.id, { id: doc.id, ...doc.data() });
  }
  return [...found.values()]
    .filter((row) => !TEST_SESSION.test(row.sessionId || ''))
    .map((row) => ({ ...row, timestamp: tsToIso(row.timestamp) }))
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, count);
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'POST only' }) };
  if (!ADMIN_KEY) return { statusCode: 503, headers, body: JSON.stringify({ error: 'RAG_ADMIN_KEY not configured' }) };

  let payload = {};
  try { payload = JSON.parse(event.body || '{}'); } catch { payload = {}; }
  const { action } = payload;

  // ---- Login check: the password comes in the body, not the header ----
  if (action === 'auth') {
    const auth = checkOwner(event, String(payload.password || ''), ADMIN_KEY);
    if (!auth.ok) {
      const error = auth.status === 429 ? 'Too many attempts' : 'Invalid password';
      return { statusCode: auth.status, headers, body: JSON.stringify({ error }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  }

  const auth = checkOwner(event, bearerToken(event), ADMIN_KEY);
  if (!auth.ok) {
    const error = auth.status === 429 ? 'Too many attempts' : 'Unauthorized';
    return { statusCode: auth.status, headers, body: JSON.stringify({ error }) };
  }
  if (!initFirebase()) return { statusCode: 503, headers, body: JSON.stringify({ error: 'Firestore unavailable' }) };

  try {
    switch (action) {
      // Chat activity tab: bounded read of visitor conversations.
      case 'list-chat-logs': {
        const logs = await listChatLogs(Math.min(payload.limit || 300, 500));
        return { statusCode: 200, headers, body: JSON.stringify({ logs }) };
      }

      // Chat usage tab: which model the public chatbot uses.
      case 'set-chat-model': {
        const model = String(payload.model || '').slice(0, 100);
        if (!model) return { statusCode: 400, headers, body: JSON.stringify({ error: 'model required' }) };
        await db.collection('settings').doc('chat').set({ model }, { merge: true });
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
      }

      // Comments tab: the only approval path (client update/delete is rules-denied).
      case 'moderate-comment': {
        const { id, op, reply } = payload;
        if (!id || !op) return { statusCode: 400, headers, body: JSON.stringify({ error: 'id and op required' }) };
        const ref = db.collection('comments').doc(String(id));
        if (op === 'approve') await ref.update({ approved: true });
        else if (op === 'reject') await ref.update({ approved: false });
        else if (op === 'delete') await ref.delete();
        else if (op === 'reply') {
          const text = String(reply || '').slice(0, 2000).trim();
          if (!text) return { statusCode: 400, headers, body: JSON.stringify({ error: 'reply text required' }) };
          await ref.update({
            replies: admin.firestore.FieldValue.arrayUnion({ text, createdAt: admin.firestore.Timestamp.now() }),
          });
        } else return { statusCode: 400, headers, body: JSON.stringify({ error: `unknown op: ${op}` }) };
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
      }

      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: `Unknown action: ${action}` }) };
    }
  } catch (err) {
    console.error('[admin-data] action failed:', action, err.message);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
