// End-to-end verification for the LLM-driven pronunciation flow.
// Drives the bundled content.js inside jsdom and asserts that the
// selection popup shows / hides / falls back to dictionary audio
// correctly across realistic model outputs.

import assert from 'node:assert/strict';
import { createContentScript, waitFor } from './test-helpers.mjs';

/** A fetch stub that answers the LLM endpoint and the dictionary API. */
function mockApi(llmContent, dictEntries = null) {
  return async (url) => {
    if (String(url).includes('dictionaryapi.dev')) {
      if (!dictEntries) throw new Error('dictionaryapi.dev should not be hit');
      return { ok: true, json: async () => dictEntries };
    }
    return {
      ok: true,
      text: async () => '',
      json: async () => ({ choices: [{ message: { content: llmContent } }] }),
    };
  };
}

const llmJson = (translation, pronunciation) =>
  JSON.stringify({ translation, pronunciation });

// ---------------------------------------------------------------------------
// Scenario 1: Clean JSON — word gets both phonetic + audio fallback
// ---------------------------------------------------------------------------
{
  const { document, selectAndTranslate } = createContentScript({
    fetch: mockApi(
      llmJson('苹果', '/ˈæp.əl/'),
      [{ phonetic: '/dɪkʃəˌnɛri/', phonetics: [{ text: '/dɪkʃəˌnɛri/', audio: 'https://audio.example/dict.mp3' }] }],
    ),
  });
  const popup = await selectAndTranslate();

  const phoneticEl = popup.querySelector('.immersive-translate-pronunciation-text');
  assert.ok(phoneticEl, 'pronunciation row should render for a single word');
  assert.equal(phoneticEl.textContent, '/ˈæp.əl/', 'phonetic should come from LLM, not the dictionary');

  // The horn is rendered alongside the phonetic immediately (it no longer
  // waits for the dict audio fallback — TTS covers the no-recording case).
  assert.ok(popup.querySelector('#btn-pronunciation-audio'), 'audio button should render together with the phonetic');
}

// ---------------------------------------------------------------------------
// Scenario 2: Empty pronunciation — sentence shows no IPA row
// ---------------------------------------------------------------------------
{
  const { document, selectAndTranslate } = createContentScript({
    fetch: mockApi(llmJson('你好吗？', '')),
  });
  const popup = await selectAndTranslate();

  assert.equal(
    popup.querySelector('.immersive-translate-pronunciation'),
    null,
    'sentence input should not render the pronunciation row',
  );
}

// ---------------------------------------------------------------------------
// Scenario 3: Markdown-fenced JSON — parser strips it
// ---------------------------------------------------------------------------
{
  const { document, selectAndTranslate } = createContentScript({
    fetch: mockApi('```json\n' + llmJson('字典', '/ˈdɪkʃəˌnɛri/') + '\n```'),
  });
  const popup = await selectAndTranslate();

  assert.equal(
    popup.querySelector('.immersive-translate-pronunciation-text').textContent,
    '/ˈdɪkʃəˌnɛri/',
    'markdown fence should be stripped before parsing',
  );
}

// ---------------------------------------------------------------------------
// Scenario 4: Plain-text fallback — model returns raw translation
// ---------------------------------------------------------------------------
{
  const { document, selectAndTranslate } = createContentScript({
    fetch: mockApi('你好世界'),
  });
  const popup = await selectAndTranslate();

  assert.equal(
    popup.querySelector('#immersive-translate-result').textContent,
    '你好世界',
    'plain-text response should still surface as the translation',
  );
  assert.equal(
    popup.querySelector('.immersive-translate-pronunciation'),
    null,
    'plain-text fallback should not invent a pronunciation',
  );
}

// ---------------------------------------------------------------------------
// Scenario 5: Cache hit stores pronunciation and reuses it
// ---------------------------------------------------------------------------
{
  const first = createContentScript({ fetch: mockApi(llmJson('苹果', '/ˈæp.əl/')) });
  await first.selectAndTranslate();
  // The cache now holds the translation; a second run must not call the LLM.
  const second = createContentScript({
    fetch: async () => { throw new Error('should not be called on cache hit'); },
    storage: first.storage,
  });
  const popup = await second.selectAndTranslate();

  assert.equal(popup.querySelector('#immersive-translate-result').textContent, '苹果');
  assert.equal(
    popup.querySelector('.immersive-translate-pronunciation-text').textContent,
    '/ˈæp.əl/',
    'cached pronunciation should be restored without hitting the LLM',
  );
}

// ---------------------------------------------------------------------------
// Scenario 6: LLM gives IPA, dictionary has no audio — button stays visible
// ---------------------------------------------------------------------------
{
  const { document, selectAndTranslate } = createContentScript({
    fetch: mockApi(
      llmJson('Kubernetes', '/ˌkuːbərˈnɛtiːz/'),
      null, // the dictionary 404s
    ),
  });
  const popup = await selectAndTranslate();

  assert.ok(popup.querySelector('.immersive-translate-pronunciation-text'), 'LLM phonetic should still render');
  // The horn stays visible even without a dict recording — clicking it
  // falls back to TTS at click-time rather than hiding the affordance.
  assert.ok(
    popup.querySelector('#btn-pronunciation-audio'),
    'audio button should still render when dictionary returns 404',
  );
}

console.log('PASS: LLM-driven pronunciation flow works across all expected inputs');