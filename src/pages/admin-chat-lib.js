// Chat-log rows for the admin Chat usage tab: make each row safe to show,
// merge the page's row and the server's row for the same turn, and group the
// turns into one card per visit.
//
// Rows come from the chat functions and from the chat page (through the
// chat-log function), and a visitor controls parts of both. So every field
// the tab reads is turned into a plain string or number first. A crafted row
// (an object where text belongs, an id such as "constructor") then shows as
// blank text instead of breaking the tab.

const text = (value) => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};

const number = (value) => {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? parseFloat(value) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

// Token counts as numbers; costs kept as they came (the chat functions send
// toFixed(6) strings) when they read as a number; model names as strings.
function safeUsage(usage) {
  if (!usage || typeof usage !== 'object' || Array.isArray(usage)) return null;
  const out = {};
  for (const key of ['prompt_tokens', 'completion_tokens', 'total_tokens']) {
    const n = number(usage[key]);
    if (n !== undefined) out[key] = n;
  }
  for (const key of ['inputCost', 'outputCost', 'totalCost']) {
    const value = usage[key];
    if (number(value) !== undefined) out[key] = typeof value === 'string' ? value.slice(0, 32) : value;
  }
  for (const key of ['model', 'modelName', 'provider']) {
    if (typeof usage[key] === 'string') out[key] = usage[key];
  }
  return out;
}

export function safeChatRow(row) {
  const source = row && typeof row === 'object' ? row : {};
  return {
    ...source,
    sessionId: text(source.sessionId),
    journeyId: text(source.journeyId),
    linkedSessionId: text(source.linkedSessionId),
    turnId: text(source.turnId),
    userMessage: text(source.userMessage),
    assistantMessage: text(source.assistantMessage),
    model: text(source.model),
    modelName: text(source.modelName),
    context: text(source.context),
    usage: safeUsage(source.usage),
  };
}

// Both the chat function and useChat log a turn, so collapse duplicates. New rows
// carry a per-turn turnId (exact dedupe — a genuinely repeated question stays two
// turns); legacy rows fall back to (session + question).
export const mergeChatLogs = (logs) => {
  const groups = new Map();
  for (const log of logs) {
    const key = log.turnId
      ? `t::${log.turnId}`
      : `${log.sessionId || '?'}::${(log.userMessage || '').slice(0, 200)}`;
    if (!groups.has(key)) {
      groups.set(key, { ...log, _scoreId: log.id });
      continue;
    }
    const cur = groups.get(key);
    const curTop = Array.isArray(cur.rag?.topChunks) && cur.rag.topChunks.length;
    const newTop = Array.isArray(log.rag?.topChunks) && log.rag.topChunks.length;
    if (!curTop && newTop) { cur.rag = log.rag; cur._scoreId = log.id; }
    if (!cur.usage?.totalCost && log.usage?.totalCost) cur.usage = log.usage;
    if (cur.latencyMs == null && log.latencyMs != null) cur.latencyMs = log.latencyMs;
    if (cur.streamed == null && log.streamed != null) cur.streamed = log.streamed;
    // Backfill the grouping keys from whichever duplicate carries them, so the
    // conversation key doesn't depend on which copy was seen first.
    if (!cur.journeyId && log.journeyId) cur.journeyId = log.journeyId;
    if (!cur.linkedSessionId && log.linkedSessionId) cur.linkedSessionId = log.linkedSessionId;
    if (!cur.context && log.context) cur.context = log.context;
    if (!cur.eval && log.eval) cur.eval = log.eval;
    if (!cur.modelName && log.modelName) cur.modelName = log.modelName;
    if ((!cur.assistantMessage || cur.assistantMessage.length < (log.assistantMessage || '').length)) {
      cur.assistantMessage = log.assistantMessage;
    }
  }
  return [...groups.values()];
};

const time = (timestamp) => {
  const date = typeof timestamp?.toDate === 'function' ? timestamp.toDate() : null;
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date(0);
};

// One card per PERSON's visit, not per page-load: the journeyId (per-tab) joins
// hero-widget turns with a later full-chat session; linkedSessionId covers older
// handoff rows; plain sessionId is the fallback for everything else. A Map keeps
// any id usable as a key, "constructor" and "__proto__" included.
export function groupChatSessions(chatLogs) {
  const groups = new Map();
  for (const log of chatLogs) {
    const key = log.journeyId || log.linkedSessionId || log.sessionId || 'unknown';
    let group = groups.get(key);
    if (!group) {
      group = { logs: [], totalTokens: 0, totalCost: 0, model: log.model, context: log.context || 'azoni-ai' };
      groups.set(key, group);
    }
    group.logs.push(log);
    group.totalTokens += log.usage?.total_tokens || 0;
    group.totalCost += parseFloat(log.usage?.totalCost || 0);
  }
  return [...groups.entries()]
    .map(([id, data]) => {
      // Conversation order inside the card; newest-activity order across cards.
      const logs = [...data.logs].sort((a, b) => time(a.timestamp) - time(b.timestamp));
      return {
        id,
        ...data,
        logs,
        firstTimestamp: logs[0]?.timestamp,
        lastTimestamp: logs[logs.length - 1]?.timestamp,
        preview: logs[0]?.userMessage || '',
      };
    })
    .sort((a, b) => time(b.lastTimestamp) - time(a.lastTimestamp));
}
