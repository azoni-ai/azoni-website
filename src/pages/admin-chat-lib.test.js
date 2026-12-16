import { safeChatRow, mergeChatLogs, groupChatSessions } from './admin-chat-lib';

const at = (iso) => ({ toDate: () => new Date(iso) });

test('crafted rows become plain values and still group into cards', () => {
  const rows = [
    {
      id: 'a', sessionId: 'constructor', userMessage: 'hi', assistantMessage: 'hello',
      usage: { total_tokens: { toString: 1 }, totalCost: { toString: 'x' }, prompt_tokens: 5 },
      timestamp: at('2026-12-15T10:00:00Z'),
    },
    {
      id: 'b', sessionId: '__proto__', journeyId: { toString: 1 }, userMessage: { a: 1 },
      assistantMessage: ['x'], model: {}, context: { toString: 1 }, usage: 'lots',
      timestamp: at('2026-12-15T11:00:00Z'),
    },
    {
      id: 'c', sessionId: 'hasOwnProperty', turnId: { toString: 1 }, userMessage: 'q',
      usage: { total_tokens: '12', totalCost: '0.000100', model: { a: 1 } },
      timestamp: { toDate: 'not a function' },
    },
  ].map(safeChatRow);

  const sessions = groupChatSessions(mergeChatLogs(rows));
  expect(sessions.map((s) => s.id).sort()).toEqual(['__proto__', 'constructor', 'hasOwnProperty']);
  for (const session of sessions) {
    expect(typeof session.preview).toBe('string');
    expect(typeof session.model).toBe('string');
    expect(Number.isFinite(session.totalTokens)).toBe(true);
    expect(Number.isFinite(session.totalCost)).toBe(true);
    for (const log of session.logs) {
      for (const key of ['sessionId', 'journeyId', 'turnId', 'userMessage', 'assistantMessage', 'model', 'context']) {
        expect(typeof log[key]).toBe('string');
      }
      for (const value of Object.values(log.usage || {})) expect(['number', 'string']).toContain(typeof value);
    }
  }
  const counted = sessions.find((s) => s.id === 'hasOwnProperty');
  expect(counted.totalTokens).toBe(12);
  expect(counted.totalCost).toBeCloseTo(0.0001);
  expect(counted.logs[0].usage).toEqual({ total_tokens: 12, totalCost: '0.000100' });
});

test("a turn's page row and server row still merge into one card", () => {
  const usage = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, totalCost: '0.000020' };
  const server = safeChatRow({
    id: 's', turnId: 't_1765843200000_ab12cd', sessionId: 'session_1765843200000_abc1234',
    userMessage: 'Q', assistantMessage: 'Answer', usage, timestamp: at('2026-12-15T10:00:01Z'),
  });
  const page = safeChatRow({
    id: 'p', turnId: 't_1765843200000_ab12cd', sessionId: 'session_1765843200000_abc1234',
    journeyId: 'j_1765843200000_def5678', userMessage: 'Q', assistantMessage: 'Answer', latencyMs: 900,
    streamed: true, usage: { ...usage, model: 'openai/gpt-5-mini', modelName: 'GPT-5 mini', provider: 'OpenAI' },
    timestamp: at('2026-12-15T10:00:02Z'),
  });

  const merged = mergeChatLogs([server, page]);
  expect(merged).toHaveLength(1);
  expect(merged[0]).toMatchObject({ latencyMs: 900, streamed: true, journeyId: 'j_1765843200000_def5678' });

  const [session] = groupChatSessions(merged);
  expect(session).toMatchObject({ id: 'j_1765843200000_def5678', totalTokens: 15, preview: 'Q' });
  expect(session.totalCost).toBeCloseTo(0.00002);
});

test('cards are ordered by their latest turn, turns by time', () => {
  const rows = [
    { id: '1', sessionId: 'session_1_a', userMessage: 'first', timestamp: at('2026-12-15T09:00:00Z') },
    { id: '2', sessionId: 'session_2_b', userMessage: 'other', timestamp: at('2026-12-15T09:30:00Z') },
    { id: '3', sessionId: 'session_1_a', userMessage: 'second', timestamp: at('2026-12-15T10:00:00Z') },
  ].map(safeChatRow);
  const sessions = groupChatSessions(mergeChatLogs(rows));
  expect(sessions.map((s) => s.id)).toEqual(['session_1_a', 'session_2_b']);
  expect(sessions[0].logs.map((l) => l.userMessage)).toEqual(['first', 'second']);
  expect(sessions[0].preview).toBe('first');
});
