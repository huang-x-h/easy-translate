// Verifies the hash-driven scroll/highlight logic the options page
// installs on load.
//
// This drives the *production* options bundle (not a copy of the
// handler), so it cannot drift from src/options/index.ts.

import assert from 'node:assert/strict';
import { loadOptionsPage, wait, waitFor } from './test-helpers.mjs';

function buildDom(initialHash = '') {
  const { window, document } = loadOptionsPage({
    url: `https://example.com/options${initialHash}`,
    fetch: async () => ({ ok: false, text: async () => '', json: async () => ({}) }),
  });

  // jsdom does not implement scrollIntoView — record the calls instead.
  window.__scrollCalls = 0;
  window.__lastScrolledId = null;
  window.HTMLElement.prototype.scrollIntoView = function () {
    window.__scrollCalls++;
    window.__lastScrolledId = this.id;
  };

  return { window, document };
}

// ---------------------------------------------------------------------------
// 1. Loading with #vocabulary should scroll on first paint.
// ---------------------------------------------------------------------------
{
  const { window, document } = buildDom('#vocabulary');
  await waitFor(() => window.__scrollCalls > 0);

  const card = document.getElementById('vocabularyCard');
  assert.ok(window.__scrollCalls >= 1,
    'initial load with #vocabulary should scroll the card into view');
  assert.equal(window.__lastScrolledId, 'vocabularyCard',
    'the scrolled element should be the vocabulary card');
  assert.ok(card.classList.contains('vocab-card-highlight'),
    'initial load should apply the highlight class');
}

// ---------------------------------------------------------------------------
// 2. Loading without #vocabulary should not auto-scroll.
// ---------------------------------------------------------------------------
{
  const { window, document } = buildDom('');
  await wait(50);

  const card = document.getElementById('vocabularyCard');
  assert.equal(window.__scrollCalls || 0, 0,
    'a plain load should not auto-scroll');
  assert.ok(!card.classList.contains('vocab-card-highlight'),
    'no highlight without a hash trigger');
}

// ---------------------------------------------------------------------------
// 3. Updating location.hash to #vocabulary after load should also scroll.
// ---------------------------------------------------------------------------
{
  const { window, document } = buildDom('');
  await wait(50);

  window.location.hash = '#vocabulary';
  const ok = await waitFor(() => window.__scrollCalls >= 1);

  const card = document.getElementById('vocabularyCard');
  assert.ok(ok, 'hashchange to #vocabulary should eventually scroll the card into view');
  assert.equal(window.__lastScrolledId, 'vocabularyCard');
  assert.ok(card.classList.contains('vocab-card-highlight'),
    'hashchange should re-apply the highlight');
}

// ---------------------------------------------------------------------------
// 4. Unrelated hash changes must not touch the vocabulary card.
// ---------------------------------------------------------------------------
{
  const { window, document } = buildDom('');
  await wait(50);

  window.location.hash = '#something-else';
  await wait(50);

  const card = document.getElementById('vocabularyCard');
  assert.equal(window.__scrollCalls || 0, 0,
    'unrelated hash changes should not interact with the vocabulary card');
  assert.ok(!card.classList.contains('vocab-card-highlight'),
    'unrelated hash changes should not apply the highlight');
}

console.log('PASS: vocabulary card scroll/highlight responds to #vocabulary hash');