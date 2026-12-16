// firestore.rules is deployed by hand (firebase deploy), so nothing else checks
// it. This test reads the file's text and holds it to what the site needs:
// browsers may read only the collections pages show, and may write nothing.
// scripts/build.cjs runs it before every build. No emulator or network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');
// Comments removed, so their wording can't satisfy or break a check.
const CODE = RULES.replace(/\/\/[^\n]*/g, '');

const READ_OPS = new Set(['read', 'get', 'list']);

// Each `match /<collection>/... { ... }` block inside the documents root, with
// its allow statements as { ops, condition }.
function blocks() {
  const out = [];
  const re = /match\s+\/([A-Za-z0-9_]+)\/\S*\s*\{/g;
  let m;
  while ((m = re.exec(CODE))) {
    if (m[1] === 'databases') continue;
    let depth = 1;
    let i = re.lastIndex;
    while (depth > 0 && i < CODE.length) {
      if (CODE[i] === '{') depth += 1;
      else if (CODE[i] === '}') depth -= 1;
      i += 1;
    }
    const body = CODE.slice(re.lastIndex, i - 1);
    const allows = [...body.matchAll(/allow\s+([a-z,\s]+?)\s*:\s*if\s+([^;]+);/g)].map((a) => ({
      ops: a[1].split(',').map((op) => op.trim()),
      condition: a[2].trim().replace(/\s+/g, ' '),
    }));
    out.push({ collection: m[1], allows });
  }
  return out;
}

test('rules version 2, and no match block that covers every collection', () => {
  assert.match(CODE, /rules_version\s*=\s*'2'\s*;/);
  assert.match(CODE, /match\s+\/databases\/\{database\}\/documents\s*\{/);
  // A first path segment that is a wildcard (match /{document=**} or a
  // collection-group match) would apply to billing, chatLogs and the rest.
  assert.doesNotMatch(CODE, /match\s+\/\{/);
});

test('every allow statement has an explicit condition', () => {
  const parsed = blocks().reduce((n, block) => n + block.allows.length, 0);
  const written = (CODE.match(/\ballow\b/g) || []).length;
  assert.equal(parsed, written, 'an allow without ": if <condition>;" allows everything');
});

test('browsers can write nothing', () => {
  for (const { collection, allows } of blocks()) {
    for (const { ops, condition } of allows) {
      const writes = ops.filter((op) => !READ_OPS.has(op));
      if (writes.length) assert.equal(condition, 'false', `${collection}: ${writes.join(', ')}`);
    }
  }
});

test('browsers can read only comments, settings/chat, tasks and boardState', () => {
  const readable = {};
  for (const { collection, allows } of blocks()) {
    for (const { ops, condition } of allows) {
      if (ops.some((op) => READ_OPS.has(op)) && condition !== 'false') readable[collection] = condition;
    }
  }
  assert.deepEqual(readable, {
    comments: 'true', // the admin Comments tab lists them in the browser
    settings: "docId == 'chat'", // the chat model setting
    tasks: 'true', // the /board page
    boardState: 'true', // the /board page
  });
});

test('the private and server-only collections have blocks that deny everything', () => {
  const byName = Object.fromEntries(blocks().map((block) => [block.collection, block]));
  for (const collection of ['chatLogs', 'billing', 'agent_activity', 'blogPosts', 'stars', 'profile',
    'projects', 'syncState', 'content', 'hubState']) {
    assert.ok(byName[collection], `${collection} has a block`);
    assert.ok(byName[collection].allows.length > 0, `${collection} has allow statements`);
    for (const { condition } of byName[collection].allows) assert.equal(condition, 'false', collection);
  }
});
