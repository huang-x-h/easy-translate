// Verifies the options page's pronunciation-backfill banner: it appears
// when entries lack phonetics, the "一键补全" button drives a run, and
// the result message reflects what happened.

import assert from 'node:assert/strict';
import { loadOptionsPage, wait, waitFor } from './test-helpers.mjs';

const now = Date.now();
const storage = new Map([
  ['translation_config', {
    apiEndpoint: 'https://example.com/v1', apiKey: 'test-key',
    targetLang: 'zh-CN', model: 'test-model', translationStyle: 'natural',
    translationDirection: 'auto', providerId: 'zhipu',
  }],
  ['vocabulary_index', ['vocab_a', 'vocab_b']],
  ['vocab_a', { id: 'vocab_a', originalText: 'apple', normalizedText: 'apple', translation: '苹果', sourceUrl: 'x', targetLang: 'zh-CN', createdAt: now, updatedAt: now }],
  ['vocab_b', { id: 'vocab_b', originalText: 'banana', normalizedText: 'banana', translation: '香蕉', sourceUrl: 'x', targetLang: 'zh-CN', createdAt: now, updatedAt: now }],
]);

const { window, document } = loadOptionsPage({
  storage,
  // fetch() returns ok:false so the LLM call fails → the entries are
  // counted as skipped (no phonetic came back), but the result line must
  // still render.
  fetch: async () => ({ ok: false, text: async () => '', json: async () => ({}) }),
});

const banner = document.querySelector('#vocabBackfillBanner');
const countEl = document.querySelector('#vocabBackfillCount');
const backfillBtn = document.querySelector('#vocabBackfillBtn');
const progress = document.querySelector('#vocabBackfillProgress');
const resultEl = document.querySelector('#vocabBackfillResult');

assert.ok(banner, 'backfill banner element must exist');
assert.ok(await waitFor(() => countEl.textContent === '2'),
  'banner should report 2 missing entries after the list loads');
assert.equal(banner.hidden, false, 'banner should be visible when entries lack phonetics');
assert.ok(backfillBtn, 'backfill button must exist');

// Kick off the run.
backfillBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(80);

assert.ok(await waitFor(() => resultEl.hidden === false),
  'the run should complete and surface a result message');
assert.equal(progress.hidden, true, 'progress bar should hide when the run finishes');
assert.equal(backfillBtn.disabled, false, 'button should re-enable after the run');
assert.ok(resultEl.textContent.includes('不是单词'),
  'result should mention skipped entries when the LLM returned no phonetic');

console.log('PASS: options backfill banner drives a run and surfaces the result');