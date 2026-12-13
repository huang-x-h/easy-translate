// Verifies the daily-review vocabulary behaviour:
//   1. getTodayEntries only returns entries created today.
//   2. markReviewed increments reviewCount and records lastReviewedAt.
//   3. Reading from a different "today" reference excludes stale entries.
//   4. enrichWithPronunciation fills in phonetic + audio via dictionaryapi.dev.

import assert from 'node:assert/strict';
import { assertSameArray, createWindow, loadVocabularyBundle } from './test-helpers.mjs';

const { window } = createWindow();
const { VocabularyManager: VM } = loadVocabularyBundle(window);
const storage = window.chrome.storage.local.store;

const entryIdOf = (originalText) => [...storage.keys()]
  .filter((k) => k.startsWith('vocab_'))
  .find((k) => storage.get(k).originalText === originalText);

/** Save an entry and pin its timestamps. */
async function saveAt(originalText, translation, timestamp) {
  await VM.saveEntry({
    originalText,
    translation,
    targetLang: 'zh-CN',
    sourceUrl: `https://example.com/${originalText}`,
  });
  const id = entryIdOf(originalText);
  const entry = storage.get(id);
  entry.createdAt = timestamp;
  entry.updatedAt = timestamp;
  storage.set(id, entry);
  return id;
}

// ---------------------------------------------------------------------------
// 1. getTodayEntries only returns entries created today (local time)
// ---------------------------------------------------------------------------

// Pin a deterministic "now" so the assertions do not depend on the system
// clock.
const now = new Date('2025-04-15T10:00:00');
const startOfToday = new Date(now);
startOfToday.setHours(0, 0, 0, 0);
const yesterday = new Date(startOfToday);
yesterday.setDate(yesterday.getDate() - 1);

await saveAt('yesterday-word', '昨天的词', yesterday.getTime());
await saveAt('today-word-one', '今天的词一', now.getTime());
// A distinct timestamp keeps the insertion order stable — getAllEntries
// sorts by updatedAt descending, and equal timestamps sort unstably.
await saveAt('today-word-two', '今天的词二', now.getTime() + 1000);

const todayEntries = await VM.getTodayEntries(now.getTime());
assert.equal(todayEntries.length, 2, 'only the two entries created today should be returned');
assertSameArray(
  todayEntries.map((e) => e.originalText),
  ['today-word-one', 'today-word-two'],
  'today entries should be returned in insertion order',
);
assert.ok(
  todayEntries.every((e) => e.createdAt >= startOfToday.getTime()),
  'every returned entry must be at or after today midnight',
);

// ---------------------------------------------------------------------------
// 2. markReviewed increments reviewCount and records lastReviewedAt
// ---------------------------------------------------------------------------

const firstToday = todayEntries[0];
assert.equal(firstToday.reviewCount, undefined, 'reviewCount should be absent before first review');

const updated = await VM.markReviewed(firstToday.id);
assert.ok(updated, 'markReviewed should return the updated entry');
assert.equal(updated.reviewCount, 1, 'reviewCount should be incremented to 1');
assert.ok(typeof updated.lastReviewedAt === 'number' && updated.lastReviewedAt > 0, 'lastReviewedAt should be a positive number');
assert.equal(updated.updatedAt, updated.lastReviewedAt, 'updatedAt should follow the review timestamp');

const updatedAgain = await VM.markReviewed(firstToday.id);
assert.equal(updatedAgain.reviewCount, 2, 'subsequent reviews should keep incrementing reviewCount');

// ---------------------------------------------------------------------------
// 3. Reading from a different "today" reference excludes stale entries
// ---------------------------------------------------------------------------

const tomorrow = new Date(startOfToday);
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowEntries = await VM.getTodayEntries(tomorrow.getTime());
assert.equal(tomorrowEntries.length, 0, 'no entries should be considered "today" when reading from tomorrow');

// ---------------------------------------------------------------------------
// 4. enrichWithPronunciation fills in phonetic + audio via dictionaryapi.dev
// ---------------------------------------------------------------------------

let lastFetchUrl = null;
let mockDictionaryResponse = null;
window.fetch = async (url) => {
  lastFetchUrl = url;
  if (url.startsWith('https://api.dictionaryapi.dev/')) {
    if (!mockDictionaryResponse) return { ok: false, json: async () => null };
    return { ok: true, json: async () => mockDictionaryResponse };
  }
  return { ok: true, text: async () => '', json: async () => ({}) };
};

await VM.saveEntry({
  originalText: 'ephemeral',
  translation: '短暂的',
  targetLang: 'zh-CN',
  sourceUrl: 'https://example.com/ephemeral',
});
const enrichableId = entryIdOf('ephemeral');

mockDictionaryResponse = [{
  phonetic: '/ɪˈfem(ə)rəl/',
  phonetics: [{ text: '/ɪˈfem(ə)rəl/', audio: 'https://audio.example/eph.mp3' }],
}];

const enriched = await VM.enrichWithPronunciation(enrichableId);
assert.ok(enriched, 'enrichWithPronunciation should return the entry');
assert.equal(enriched.pronunciation, '/ɪˈfem(ə)rəl/', 'pronunciation should be filled in from the dictionary response');
assert.equal(enriched.audioUrl, 'https://audio.example/eph.mp3', 'audio url should be filled in too');
assert.equal(
  storage.get(enrichableId).pronunciation,
  '/ɪˈfem(ə)rəl/',
  'enrichment should persist pronunciation back to storage',
);
assert.ok(lastFetchUrl?.includes('ephemeral'), 'the dictionary should have been queried for the word');

lastFetchUrl = null;
const reEnriched = await VM.enrichWithPronunciation(enrichableId);
assert.equal(reEnriched.pronunciation, '/ɪˈfem(ə)rəl/', 'pronunciation should be preserved');
assert.equal(lastFetchUrl, null, 'a second enrich should not re-hit the network when pronunciation is already present');

// Non-English text is skipped (the dictionary only covers English).
await VM.saveEntry({
  originalText: '你好',
  translation: 'hello',
  targetLang: 'zh-CN',
  sourceUrl: 'https://example.com/zh',
});
const chineseResult = await VM.enrichWithPronunciation(entryIdOf('你好'));
assert.equal(chineseResult.pronunciation, undefined, 'non-English text should remain without pronunciation');

console.log('PASS: daily review vocabulary selection and review tracking work correctly');