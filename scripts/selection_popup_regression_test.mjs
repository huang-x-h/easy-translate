// Regression test for the selection popup: it must ignore selections
// made inside its own popup, and it must render a stale-extension error
// as "please reload" rather than as a raw translation failure.

import assert from 'node:assert/strict';
import { createWindow, wait } from './test-helpers.mjs';

const { window } = createWindow({
  html: '<!doctype html><html><body><p id="page-text">hello world</p></body></html>',
  // Every storage read fails the way it does after the extension is
  // reloaded out from under an open page.
  extra: {},
});
const { document } = window;
const pageText = document.querySelector('#page-text').firstChild;

window.chrome.storage.local = {
  async get() { throw new Error('Extension context invalidated.'); },
  async set() {},
  async remove() {},
};

window.fetch = async () => ({ ok: false });
window.eval((await import('node:fs')).readFileSync('dist/content.js', 'utf8'));
document.dispatchEvent(new window.Event('DOMContentLoaded'));

let selectionAnchor = pageText;
let selectionText = 'hello';
window.getSelection = () => ({
  anchorNode: selectionAnchor,
  toString: () => selectionText,
  getRangeAt: () => ({
    getBoundingClientRect: () => ({ left: 20, right: 80, top: 20, bottom: 40, width: 60, height: 20 }),
  }),
});

document.querySelector('#page-text').dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));

const floatingButton = document.querySelector('.immersive-translate-floating-button');
assert.equal(floatingButton.style.visibility, 'visible', 'page selection should show the floating button');

floatingButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await wait(0);

const popup = document.querySelector('.immersive-translate-modal');
assert.equal(popup.textContent.includes('Extension context invalidated'), false, 'stale extension errors should not be shown raw');
assert.equal(popup.textContent.includes('翻译失败'), false, 'stale extension errors should not be rendered as translation failures');
assert.equal(popup.textContent.includes('扩展已重新加载'), true, 'stale extension errors should ask the user to refresh the page');

const popupText = popup.querySelector('.immersive-translate-error-text').firstChild;
selectionAnchor = popupText;
selectionText = '扩展';
popup.querySelector('.immersive-translate-error-text').dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));

assert.notEqual(floatingButton.style.visibility, 'visible', 'selection inside the translation popup should not show the floating button');

console.log('PASS: selection popup ignores its own selection and handles stale extension context');