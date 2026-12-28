/**
 * Centralized Error Logger
 * 
 * An app with a key of its own (lib/feed-senders.js) can POST its errors here.
 * The orchestrator reviews them each cycle and flags patterns.
 * 
 * POST /.netlify/functions/log-error
 * Body: {
 *   error: "Error message",
 *   stack: "Optional stack trace",
 *   severity: "low" | "medium" | "high" | "critical",
 *   context: { function: "daily-blog", action: "publish", userId: "..." },
 *   secret: the app's key, which also says which app it is
 * }
 */

const admin = require('firebase-admin');
const { senderOf, feedEntry } = require('./lib/feed-senders');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    })
  });
}

const db = admin.firestore();

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { error, stack, severity, context, secret } = body;

    const sender = senderOf(secret);
    if (!sender?.app) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized' }) };
    }

    if (!error) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing required field: error' }) };
    }

    const validSeverities = ['low', 'medium', 'high', 'critical'];

    const doc = {
      source: sender.app,
      error: String(error).slice(0, 2000),
      stack: stack ? String(stack).slice(0, 5000) : null,
      severity: validSeverities.includes(severity) ? severity : 'medium',
      context: context || {},
      resolved: false,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    };

    const ref = await db.collection('error_logs').add(doc);

    // Critical and high errors also get an error_logged event in the activity
    // feed. Pages show parts of that feed, and an error's text and context can
    // carry an app's own users' data, so only fixed fields go there; the details
    // stay in error_logs.
    if (doc.severity === 'critical' || doc.severity === 'high') {
      const entry = feedEntry(sender, {
        type: 'error_logged',
        title: `${doc.severity === 'critical' ? '🚨' : '⚠️'} ${doc.severity} error in ${doc.source}`,
        metadata: { severity: doc.severity, function: doc.context.function },
      });
      await db.collection('agent_activity')
        .add({ ...entry, timestamp: admin.firestore.Timestamp.now() })
        .catch(err => console.log('[log-error] Feed entry failed:', err.message));
    }

    console.log(`[log-error] ${doc.severity} error from ${doc.source}: ${doc.error.slice(0, 100)}`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, id: ref.id, severity: doc.severity })
    };
  } catch (err) {
    console.error('[log-error] Failed:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};