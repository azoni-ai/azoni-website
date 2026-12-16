// firestore.rules is deployed by hand (firebase deploy), so nothing else checks
// it. This test reads the file's text and holds it to what the site needs:
// browsers may read only the collections pages show, and may write nothing.
// scripts/build.cjs runs it before every build. No emulator or network.
//
// Firestore allows a request when ANY rule for the document allows it, so the
// check keeps every rule, under the full path of the match blocks around it
// (nested blocks included), and compares all of them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

// Line endings as \n (a Windows checkout has \r\n); the first test checks both.
const RULES = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const ROOT = '/databases/{database}/documents';
const READ_OPS = new Set(['read', 'get', 'list']);

// What browsers may read, by path; every other rule must be `if false`.
const EXPECTED_READS = {
  '/comments/{commentId}': ['true'], // the admin Comments tab lists them in the browser
  '/settings/{docId}': ["docId == 'chat'"], // the chat model setting
  '/tasks/{taskId}': ['true'], // the /board page
  '/boardState/{docId}': ['true'], // the /board page
};
// Collections that must keep a block of their own, every rule in it false.
const SERVER_ONLY = ['chatLogs', 'billing', 'agent_activity', 'blogPosts', 'stars', 'profile',
  'projects', 'syncState', 'content', 'hubState'];

// Index just past the quoted string that starts at i (backslash escapes).
function stringEnd(text, i) {
  const quote = text[i];
  let j = i + 1;
  while (j < text.length && text[j] !== quote) j += text[j] === '\\' ? 2 : 1;
  return j + 1;
}

// The text without // and /* */ comments, so their wording can't satisfy or
// break a check. Quoted strings are copied whole, so a '//' inside one stays.
function withoutComments(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === "'" || text[i] === '"') {
      const end = stringEnd(text, i);
      out += text.slice(i, end);
      i = end;
    } else if (text.startsWith('//', i)) {
      const end = text.indexOf('\n', i);
      i = end === -1 ? text.length : end;
    } else if (text.startsWith('/*', i)) {
      const end = text.indexOf('*/', i + 2);
      out += ' ';
      i = end === -1 ? text.length : end + 2;
    } else {
      out += text[i];
      i += 1;
    }
  }
  return out;
}

// Whitespace collapsed and parentheses around the whole condition dropped, so
// `if (false)` and `if false` read the same.
function normalize(condition) {
  let c = condition.replace(/\s+/g, ' ').trim();
  const wrapped = (s) => {
    let depth = 0;
    for (let k = 0; k < s.length; k += 1) {
      if (s[k] === '(') depth += 1;
      else if (s[k] === ')') {
        depth -= 1;
        if (depth === 0 && k < s.length - 1) return false;
      }
    }
    return depth === 0;
  };
  while (c.startsWith('(') && c.endsWith(')') && wrapped(c)) c = c.slice(1, -1).trim();
  return c;
}

const IDENT = /[A-Za-z0-9_]/;
const wordAt = (text, i, word) => text.startsWith(word, i)
  && !IDENT.test(text[i - 1] || '') && !IDENT.test(text[i + word.length] || '');

// Every allow statement as { full, path, ops, condition }: full is the path of
// all the match blocks around it, path the same relative to the documents root
// (null when it isn't under it). An allow without a condition allows
// everything, so it reads as condition 'true'.
function allowStatements(code) {
  const out = [];
  const stack = []; // one entry per open brace: a match path, or '' for any other brace
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c === "'" || c === '"') {
      i = stringEnd(code, i);
    } else if (wordAt(code, i, 'match')) {
      const m = /^match\s+(\/(?:[^\s{}]|\{[^}]*\})*)\s*\{/.exec(code.slice(i));
      if (!m) throw new Error(`unreadable match statement: ${code.slice(i, i + 60).replace(/\s+/g, ' ')}`);
      stack.push(m[1]);
      i += m[0].length;
    } else if (wordAt(code, i, 'allow')) {
      let end = i;
      while (end < code.length && code[end] !== ';') end = code[end] === "'" || code[end] === '"' ? stringEnd(code, end) : end + 1;
      const statement = code.slice(i, end).replace(/\s+/g, ' ').trim();
      const m = /^allow ([a-z, ]+?)(?: ?: ?if (.+))?$/.exec(statement);
      if (!m) throw new Error(`unreadable allow statement: ${statement}`);
      const full = stack.filter(Boolean).join('');
      out.push({
        full,
        path: full.startsWith(`${ROOT}/`) ? full.slice(ROOT.length) : null,
        ops: m[1].split(',').map((op) => op.trim()),
        condition: m[2] === undefined ? 'true' : normalize(m[2]),
      });
      i = end + 1;
    } else {
      if (c === '{') stack.push('');
      else if (c === '}') stack.pop();
      i += 1;
    }
  }
  return out;
}

// Everything wrong with a rules text, as readable lines; [] when it's right.
function problems(text) {
  const found = [];
  const code = withoutComments(text);
  if (!/rules_version\s*=\s*'2'\s*;/.test(code)) found.push("rules_version isn't '2'");
  let rules;
  try {
    rules = allowStatements(code);
  } catch (err) {
    return [...found, err.message];
  }
  const readable = {};
  for (const { full, path: p, ops, condition } of rules) {
    if (p === null) {
      found.push(`a rule outside ${ROOT}: ${full || '(no match block)'}`);
      continue;
    }
    // A first segment that is a wildcard (match /{document=**}, or a
    // collection-group match) would cover billing, chatLogs and the rest.
    if (p.startsWith('/{')) found.push(`a rule that covers every collection: ${p}`);
    const writes = ops.filter((op) => !READ_OPS.has(op));
    if (writes.length && condition !== 'false') found.push(`${p} allows ${writes.join(', ')} if ${condition}`);
    if (ops.some((op) => READ_OPS.has(op)) && condition !== 'false') (readable[p] ||= []).push(condition);
  }
  if (!isDeepStrictEqual(readable, EXPECTED_READS)) found.push(`browsers can read: ${JSON.stringify(readable)}`);
  for (const name of SERVER_ONLY) {
    const own = rules.filter((rule) => rule.path && rule.path.split('/')[1] === name);
    if (!own.length) found.push(`${name} has no block`);
    for (const rule of own) if (rule.condition !== 'false') found.push(`${rule.path}: ${rule.ops.join(', ')} if ${rule.condition}`);
  }
  return found;
}

// An edited copy of the rules; the anchor must be in the file.
function edit(anchor, replacement) {
  assert.ok(RULES.includes(anchor), `anchor not found: ${anchor}`);
  return RULES.replace(anchor, replacement);
}
const CHAT_RULE = "      allow read: if docId == 'chat';";
const TASKS_BLOCK = '    match /tasks/{taskId} {\n';
const SETTINGS_BLOCK = '    match /settings/{docId} {\n';
const STARS_RULE = '      allow read, write: if false;\n    }\n\n    // Chat logs';
const ROOT_OPEN = `  match ${ROOT} {\n`;

test('firestore.rules: browsers read only what pages show and write nothing', () => {
  assert.deepEqual(problems(RULES), []);
  assert.deepEqual(problems(RULES.replace(/\n/g, '\r\n')), [], 'the same with CRLF line endings');
});

test('the check catches rules that open more than the site needs', () => {
  const opened = {
    'a list rule above the chat rule': edit(CHAT_RULE, `      allow list: if true;\n${CHAT_RULE}`),
    'a get rule above the chat rule': edit(CHAT_RULE, `      allow get: if docId == 'leaderboard';\n${CHAT_RULE}`),
    'a second settings block first': edit(SETTINGS_BLOCK, `    match /settings/{anyDoc} {\n      allow read: if true;\n    }\n${SETTINGS_BLOCK}`),
    'a subcollection under tasks': edit(TASKS_BLOCK, `    match /tasks/{taskId}/private/{p} {\n      allow read: if true;\n    }\n${TASKS_BLOCK}`),
    'a nested match inside tasks': edit(TASKS_BLOCK, `${TASKS_BLOCK}      match /private/{p} {\n        allow read: if true;\n      }\n`),
    'a nested hyphenated match inside tasks': edit(TASKS_BLOCK, `${TASKS_BLOCK}      match /private-notes/{p} {\n        allow read: if true;\n      }\n`),
    'a subcollection under settings': edit(SETTINGS_BLOCK, `    match /settings/{docId}/secret/{s} {\n      allow read: if true;\n    }\n${SETTINGS_BLOCK}`),
    'a catch-all match': edit(ROOT_OPEN, `${ROOT_OPEN}    match /{document=**} {\n      allow read: if false;\n    }\n`),
    'a collection-group match': edit(ROOT_OPEN, `${ROOT_OPEN}    match /{path=**}/comments/{id} {\n      allow read: if true;\n    }\n`),
    'an allow with no condition': edit('    match /chatLogs/{logId} {\n', '    match /chatLogs/{logId} {\n      allow read;\n'),
    'an allow over two lines': edit('    match /billing/{docId} {\n', '    match /billing/{docId} {\n      allow read:\n        if true;\n'),
    'a function as the condition': edit('    match /billing/{docId} {\n', '    function open() { return true; }\n    match /billing/{docId} {\n      allow read: if open();\n'),
    'a browser write': edit(TASKS_BLOCK, `${TASKS_BLOCK}      allow update: if true;\n`),
    'a rule outside the documents root': edit(ROOT_OPEN, `  match /other/{doc} {\n    allow read: if true;\n  }\n${ROOT_OPEN}`),
    'a server-only block removed': RULES.replace(/ {4}match \/chatLogs\/\{logId\} \{[^}]*\}\n/, ''),
    'a readable collection added': edit(ROOT_OPEN, `${ROOT_OPEN}    match /notes/{id} {\n      allow read: if true;\n    }\n`),
  };
  for (const [name, text] of Object.entries(opened)) {
    assert.notEqual(text, RULES, `${name}: the edit applied`);
    assert.ok(problems(text).length > 0, `not caught: ${name}`);
  }
});

test('harmless edits pass the check', () => {
  const harmless = {
    'a block comment with braces and allow': edit(ROOT_OPEN, `${ROOT_OPEN}    /* allow read: if true; { } */\n`),
    'parentheses around false': edit(STARS_RULE, STARS_RULE.replace('if false;', 'if (false);')),
    'a deny-all block with a hyphenated name': edit(ROOT_OPEN, `${ROOT_OPEN}    match /error-logs/{id} {\n      allow read, write: if false;\n    }\n`),
    'a string holding //': edit(ROOT_OPEN, `${ROOT_OPEN}    function docsUrl() { return 'https://firebase.google.com/docs/rules'; }\n`),
    'the chat rule over two lines': edit(CHAT_RULE, "      allow read:\n        if (docId == 'chat');"),
  };
  for (const [name, text] of Object.entries(harmless)) {
    assert.notEqual(text, RULES, `${name}: the edit applied`);
    assert.deepEqual(problems(text), [], name);
  }
});
