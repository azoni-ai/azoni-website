import plainText from './plainText';

test('takes out the Markdown marks and keeps the words', () => {
  expect(plainText('### How it works\n- **One endpoint**: call `one` address.\n* **Your keys**: bring your own.'))
    .toBe('How it works\n- One endpoint: call one address.\n- Your keys: bring your own.');
  expect(plainText('**FaB Stats** and (**Bench Only**).')).toBe('FaB Stats and (Bench Only).');
  expect(plainText('```js\nconst a = 1;\n```')).toBe('const a = 1;\n');
});

test('a link keeps its address, once', () => {
  expect(plainText('See [the Work page](https://azoni.ai/projects).')).toBe('See the Work page (https://azoni.ai/projects).');
  expect(plainText('Email [charlton@azoni.ai](mailto:charlton@azoni.ai).')).toBe('Email charlton@azoni.ai.');
  expect(plainText('Open [azoni.ai/live](https://azoni.ai/live).')).toBe('Open azoni.ai/live.');
});

test('leaves plain writing and code alone', () => {
  for (const text of ['2**3 is 8, and 5 * 3 is 15.', 'def run(*args, **options):', 'snake_case and __init__', '- a list\n- in plain text', 'Issue #12 [draft]']) {
    expect(plainText(text)).toBe(text);
  }
  expect(plainText(null)).toBe('');
});

test('a bold mark that is still waiting for its partner only shows once the answer is done', () => {
  expect(plainText('- **One end', true)).toBe('- One end');
  expect(plainText('- **One endpoint**: call it.\n- **Your', true)).toBe('- One endpoint: call it.\n- Your');
  expect(plainText('- **One end')).toBe('- **One end');
});
