// Verifies isWordLike: the front-end gate that decides whether a
// selected text gets a phonetic + audio button, and whether a TTS
// request should be dispatched.

import assert from 'node:assert/strict';
import { createWindow, evalBundle, loadBundle } from './test-helpers.mjs';

const bundle = loadBundle('shared-text-');

const { window } = createWindow();
const { isWordLike } = evalBundle(window, bundle, ['isWordLike']);

const YES = (input, note = '') => {
  assert.equal(isWordLike(input), true, `expected true for: ${JSON.stringify(input)} ${note}`);
};
const NO = (input, note = '') => {
  assert.equal(isWordLike(input), false, `expected false for: ${JSON.stringify(input)} ${note}`);
};

// ---------------------------------------------------------------------------
// English single tokens
// ---------------------------------------------------------------------------
YES('apple');
YES('Apple');
YES('self-esteem', 'hyphenated');
YES("don't", 'apostrophe');
YES('state-of-the-art', 'multi-hyphen');
YES("it's", 'apostrophe in middle');

// ---------------------------------------------------------------------------
// English phrases / sentences
// ---------------------------------------------------------------------------
NO('How are you?');
NO("I'm happy");
NO('Hello world');
NO('a b', 'two letters with space');
NO('one two three');
YES('  spaced  ', 'trims down to a single word');
NO('   ', 'whitespace only');

// ---------------------------------------------------------------------------
// Multi-line
// ---------------------------------------------------------------------------
NO('first line\nsecond line');
NO('apple\nbanana');
NO('one\r\ntwo', 'Windows line endings');

// ---------------------------------------------------------------------------
// CJK
// ---------------------------------------------------------------------------
YES('我', 'single Han');
YES('你', 'single Han');
YES('好', 'single Han');
YES('你好', 'two Han, still a word');
YES('我今', 'two Han');
NO('我今天', 'three Han, not a word');
NO('你好世界', 'four Han');
NO('こんにちは世界', '> 2 Kana, not a word');

// ---------------------------------------------------------------------------
// Mixed / edge cases
// ---------------------------------------------------------------------------
NO('iPhone 15', 'word + number = 2 tokens, not a single word');
YES('Ctrl+C', 'single Latin token with a symbol');
NO('12', 'pure digits');
NO('?!', 'pure punctuation');
NO('---', 'pure symbols');
NO('', 'empty');

// ---------------------------------------------------------------------------
// Length limit
// ---------------------------------------------------------------------------
NO('a'.repeat(31), 'over the 30-char limit');
YES('a'.repeat(30), 'exactly at the limit');

// ---------------------------------------------------------------------------
// Whitespace detection
// ---------------------------------------------------------------------------
NO('two  spaces', 'double space = multi-word');
NO('tab\there', 'tab = multi-word');

console.log('PASS: isWordLike gates phonetic + TTS correctly across English, CJK, and edge cases');