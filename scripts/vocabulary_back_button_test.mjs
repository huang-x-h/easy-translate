// Regression test for the "返回生词本" button that visually did nothing.
//
// Root cause: the review panel, summary, and answer block all set
// `display: flex` in vocabulary.css. Author CSS outranks the browser's
// default `[hidden] { display: none }` user-agent rule, so toggling
// `.hidden = true` did not collapse the element. The click handler ran
// (no JS error) but the panel stayed on screen.
//
// This test guards against regressions in two ways:
//   1. Static check: vocabulary.css must contain explicit `[hidden]`
//      overrides for the elements that set `display: flex`.
//   2. Dynamic check: load the production options page + bundled options.js
//      and walk through the full review flow. After clicking the back
//      button the panel's `hidden` attribute must be true.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadOptionsPage, wait } from './test-helpers.mjs';

// 1. Static: CSS must contain explicit `[hidden]` overrides for the
//    elements that set their own `display`.
const css = readFileSync('src/options/vocabulary.css', 'utf8');
for (const selector of [
  '.vocab-review-banner[hidden]',
  '.vocab-review-panel[hidden]',
  '.vocab-review-summary[hidden]',
  '.vocab-review-answer[hidden]',
  '.vocab-review-audio[hidden]',
]) {
  assert.ok(
    css.includes(selector),
    `vocabulary.css must include a rule for ${selector} so the hidden attribute actually hides the element`,
  );
}

// 2. Dynamic: simulate the full review round-trip and verify the panel's
//    hidden attribute flips back and forth correctly.
const now = Date.now();
const storage = new Map([
  ['translation_config', {
    apiEndpoint: 'https://example.com/v1', apiKey: 'test-key',
    targetLang: 'zh-CN', model: 'test-model', translationStyle: 'natural',
    translationDirection: 'auto', providerId: 'zhipu',
  }],
  ['vocabulary_index', ['vocab_1']],
  ['vocab_1', {
    id: 'vocab_1', originalText: 'apple', normalizedText: 'apple',
    translation: '苹果', sourceUrl: 'https://example.com',
    targetLang: 'zh-CN', createdAt: now, updatedAt: now,
  }],
]);

const { window, document } = loadOptionsPage({
  storage,
  fetch: async () => ({ ok: false, text: async () => '', json: async () => ({}) }),
});

// Allow async init (loadConfig + initVocabularyManager) to settle.
await wait(50);

const panel = document.querySelector('#vocabReviewPanel');
const summary = document.querySelector('#vocabReviewSummary');
const banner = document.querySelector('#vocabReviewBanner');
const backBtn = document.querySelector('#vocabReviewBackBtn');
const startBtn = document.querySelector('#vocabStartReviewBtn');

assert.ok(panel, 'review panel must exist in the markup');
assert.ok(summary, 'review summary must exist in the markup');
assert.ok(banner, 'review banner must exist in the markup');
assert.ok(backBtn, 'review back button must exist in the markup');
assert.ok(startBtn, 'review start button must exist in the markup');

// Initial state: panel + summary hidden, banner visible (today has 1 entry).
assert.equal(panel.hidden, true, 'panel should start hidden');
assert.equal(summary.hidden, true, 'summary should start hidden');
assert.equal(banner.hidden, false, 'banner should be visible when today has entries');

// Start the review: panel becomes visible, banner hides.
startBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(20);
assert.equal(panel.hidden, false, 'panel should be visible after starting review');
assert.equal(banner.hidden, true, 'banner should be hidden during review');

// Click the "返回生词本" button.
backBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(50);
assert.equal(
  panel.hidden,
  true,
  'panel.hidden should be true after clicking 返回生词本 (this is the regression: previously the CSS kept it visible)',
);
assert.equal(summary.hidden, true, 'summary should remain hidden');

// Going back should also restore the banner so the user can re-enter review.
assert.equal(banner.hidden, false, 'banner should re-appear after exiting review');

// Round-trip from the summary view: start review again, finish, then use
// the summary's "返回生词本" button.
startBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(20);

document.querySelector('#vocabReviewRateKnown').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(50);

assert.equal(summary.hidden, false, 'summary should be visible after finishing review');
assert.equal(panel.hidden, true, 'panel should be hidden once summary is shown');

document.querySelector('#vocabReviewDoneBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(50);
assert.equal(
  summary.hidden,
  true,
  'summary.hidden should be true after clicking the summary 返回生词本 button',
);
assert.equal(panel.hidden, true, 'panel should remain hidden after exiting summary');

console.log('PASS: 返回生词本 button correctly toggles the review panel/summary hidden state');