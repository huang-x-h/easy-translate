// Regression test for the vocabulary button in the selection popup:
// it toggles between "加入生词本" and "已加入", persists an entry,
// and reflects the saved state the next time the same text is selected.

import assert from 'node:assert/strict';
import { createContentScript, wait } from './test-helpers.mjs';

const { document, storage, selectAndTranslate, window } = createContentScript({
  fetch: async () => ({
    ok: true,
    text: async () => '',
    json: async () => ({ choices: [{ message: { content: '{"translation":"你好","pronunciation":""}' } }] }),
  }),
});

// ---------------------------------------------------------------------------
// 1. Selection popup exposes a vocabulary button with the default "未保存" state
// ---------------------------------------------------------------------------

const popup = await selectAndTranslate();
const vocabButton = popup.querySelector('#btn-vocab');
assert.ok(vocabButton, 'popup should render a vocabulary button');
assert.equal(vocabButton.dataset.state, 'unsaved', 'vocabulary button starts in the unsaved state');
assert.equal(vocabButton.textContent.includes('加入生词本'), true, 'unsaved label should be in Chinese');

// ---------------------------------------------------------------------------
// 2. Clicking the button persists an entry and switches to the saved state
// ---------------------------------------------------------------------------

vocabButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(0);

assert.equal(vocabButton.dataset.state, 'saved', 'vocabulary button should switch to saved state after clicking');
assert.equal(vocabButton.textContent.includes('已加入'), true, 'saved label should be in Chinese');

const entryKeys = [...storage.keys()].filter((key) => key.startsWith('vocab_'));
assert.equal(entryKeys.length, 1, 'one vocabulary entry should be persisted');
const storedEntry = storage.get(entryKeys[0]);
assert.equal(storedEntry.originalText, 'apple', 'entry should preserve the original selection');
assert.equal(storedEntry.targetLang, 'zh-CN', 'entry should record the target language from config');
assert.equal(storedEntry.sourceUrl, 'https://example.com/', 'entry should record the source URL');

// ---------------------------------------------------------------------------
// 3. Reopening the popup with the same selection reflects the saved state
// ---------------------------------------------------------------------------

document.body.click();
await wait(0);

const reopened = await selectAndTranslate();
const reopenedVocabButton = reopened.querySelector('#btn-vocab');
assert.equal(reopenedVocabButton.dataset.state, 'saved', 'reopening the popup should show the saved state for previously saved entries');

// ---------------------------------------------------------------------------
// 4. Clicking again removes the entry (toggle behavior)
// ---------------------------------------------------------------------------

reopenedVocabButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(0);

const remaining = [...storage.keys()].filter((key) => key.startsWith('vocab_'));
assert.equal(remaining.length, 0, 'toggling should remove the entry from storage');
assert.equal(reopened.querySelector('#btn-vocab').dataset.state, 'unsaved', 'button should fall back to unsaved after removal');

// ---------------------------------------------------------------------------
// 5. Vocabulary list operations use the persisted entry set
// ---------------------------------------------------------------------------

const again = await selectAndTranslate();
again.querySelector('#btn-vocab').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(0);

const finalEntryKeys = [...storage.keys()].filter((key) => key.startsWith('vocab_'));
assert.equal(finalEntryKeys.length, 1, 'save should append exactly one entry');

console.log('PASS: vocabulary save/unsave toggle works through the selection popup');