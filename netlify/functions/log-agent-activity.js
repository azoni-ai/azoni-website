/**
 * Webhook for the other apps to report what happened, for the activity feed.
 * Called by their servers. lib/feed-senders.js says who may record what.
 *
 * POST https://azoni.ai/.netlify/functions/log-agent-activity
 *
 * Body: {
 *   type: 'row_completed',
 *   title: 'Rowed 5,000 m',
 *   description: 'One line more (optional)',
 *   source: 'rowcrew',                   // with an own key, the key decides
 *   model: 'claude-haiku-4-5',           // these three for an AI call
 *   tokens: { prompt: 1200, completion: 800, total: 2000 },
 *   cost: 0.0012,
 *   metadata: { channel: 'social' },     // single words only
 *   secret: the app's key                // or the X-Webhook-Secret header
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

// This webhook only records events: it starts nothing else. This site's own
// functions write agent_activity themselves. (It used to embed knowledge
// chunks and to forward some events; that code is in git history.)

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Webhook-Secret',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'POST only' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');

    const sender = senderOf(body.secret || event.headers['x-webhook-secret']);
    if (!sender) {
      return {
        statusCode: 401, 
        headers, 
        body: JSON.stringify({ error: 'Invalid secret' }) 
      };
    }

    const entry = feedEntry(sender, body);
    if (!entry) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: sender.app ? 'type (one word) and title required' : 'This key does not record that event' })
      };
    }

    const ref = await db.collection('agent_activity').add({
      ...entry,
      timestamp: admin.firestore.Timestamp.now(),
    });

    console.log(`[activity] ${entry.source}/${entry.type}: ${entry.title} (${ref.id})${entry.cost ? ` $${entry.cost.toFixed(6)}` : ''}`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, id: ref.id })
    };

  } catch (error) {
    console.error('[log-agent-activity] Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
