// Verifies the LLM-driven pronunciation backfill for existing
// vocabulary entries. Loads the standalone vocabulary test bundle and
// exercises saveEntry + backfillMissingPronunciations together.

import assert from 'node:assert/strict';
import { createWindow, loadVocabularyBundle } from './test-helpers.mjs';

const { window } = createWindow();
const { VocabularyManager: VM } = loadVocabularyBundle(window);

// ---------------------------------------------------------------------------
// 1. backfillMissingPronunciations fills IPA via the injected translator
// ---------------------------------------------------------------------------
await VM.saveEntry({ originalText: 'apple', translation: '苹果', targetLang: 'zh-CN' });
await VM.saveEntry({ originalText: 'banana', translation: '香蕉', targetLang: 'zh-CN' });
await VM.saveEntry({ originalText: 'cherry', translation: '樱桃', targetLang: 'zh-CN', pronunciation: '/ˈtʃɛri/' });

const translateCalls = [];
const translate = async (text, targetLang) => {
  translateCalls.push({ text, targetLang });
  const map = {
    apple: { translatedText: '苹果', pronunciation: '/ˈæp.əl/' },
    banana: { translatedText: '香蕉', pronunciation: '/bəˈnænə/' },
  };
  return map[text] ?? { translatedText: '', pronunciation: '' };
};

const result = await VM.backfillMissingPronunciations(translate);

assert.equal(result.total, 2, 'should target only entries missing pronunciation');
assert.equal(result.updated, 2);
assert.equal(result.skipped, 0);
assert.equal(result.failed, 0);
assert.equal(result.cancelled, false);
assert.equal(translateCalls.length, 2);

const apple = await VM.getEntry('apple', 'zh-CN');
const banana = await VM.getEntry('banana', 'zh-CN');
const cherry = await VM.getEntry('cherry', 'zh-CN');
assert.equal(apple.pronunciation, '/ˈæp.əl/');
assert.equal(banana.pronunciation, '/bəˈnænə/');
assert.equal(cherry.pronunciation, '/ˈtʃɛri/', 'pre-existing pronunciation must not be touched');
assert.equal(apple.translation, '苹果', 'translation should be preserved');

// ---------------------------------------------------------------------------
// 2. LLM returning empty pronunciation counts as skipped, not failed
// ---------------------------------------------------------------------------
await VM.saveEntry({ originalText: 'How are you?', translation: '你好吗？', targetLang: 'zh-CN' });
const skipped = await VM.backfillMissingPronunciations(async () => ({ translatedText: '', pronunciation: '' }));
assert.equal(skipped.skipped, 1);
assert.equal(skipped.updated, 0);
assert.equal(skipped.failed, 0);

// ---------------------------------------------------------------------------
// 3. Throwing translator counts as failed
// ---------------------------------------------------------------------------
await VM.saveEntry({ originalText: 'mango', translation: '芒果', targetLang: 'zh-CN' });
const failed = await VM.backfillMissingPronunciations(async (text) => {
  if (text === 'mango') throw new Error('boom');
  return { translatedText: '', pronunciation: '/ok/' };
});
assert.equal(failed.updated, 1);
assert.equal(failed.failed, 1);
assert.equal(failed.skipped, 0);

// ---------------------------------------------------------------------------
// 4. Abort signal halts the loop and reports cancelled
// ---------------------------------------------------------------------------
{
  // Fresh storage so the earlier scenarios' entries don't count towards
  // the total we assert on.
  const { window: w4 } = createWindow();
  const { VocabularyManager: VM4 } = loadVocabularyBundle(w4);
  for (const word of ['alpha', 'beta', 'gamma', 'delta']) {
    await VM4.saveEntry({ originalText: word, translation: 'x', targetLang: 'zh-CN' });
  }
  const controller = new AbortController();
  const progress = [];
  let callCount = 0;
  const cancelled = await VM4.backfillMissingPronunciations(async (text) => {
    callCount++;
    if (callCount === 2) controller.abort();
    return { translatedText: '', pronunciation: `/test-${text}/` };
  }, {
    signal: controller.signal,
    onProgress: (done, total) => progress.push({ done, total }),
  });

  assert.equal(cancelled.cancelled, true);
  assert.ok(cancelled.updated <= 2, 'should stop after the abort signal fires');
  assert.ok(progress.length >= 2, 'progress callback should fire at least twice');
  assert.equal(progress[progress.length - 1].total, 4);
}

console.log('PASS: pronunciation backfill handles success, skip, failure, and abort');