// Shared test scaffolding.
//
// Every test in this repo needs the same three things:
//
//   1. A jsdom window with a `chrome.*` mock bolted on.
//   2. A way to load a built chunk (or several) and evaluate it inside
//      that window, so the module's top-level `class`/`const`
//      declarations become reachable.
//   3. An in-memory `chrome.storage.local`.
//
// This module centralises all of it so the individual test files can be
// about the behaviour they check rather than about the harness.

import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

export const ASSETS_DIR = 'dist/assets';

/** Read a built chunk by name prefix, with its import/export preamble stripped. */
export function loadChunk(prefix) {
  const file = readdirSync(ASSETS_DIR).find(
    (x) => x.startsWith(prefix) && x.endsWith('.js'),
  );
  if (!file) throw new Error(`${prefix} chunk not found in ${ASSETS_DIR}`);
  return readFileSync(`${ASSETS_DIR}/${file}`, 'utf8')
    .replace(/^import\s+.*$/gm, '')
    .replace(/export\s*\{[\s\S]*?\};?/g, '');
}

/** Concatenate several chunks into one evaluable source string. */
export function loadBundle(...prefixes) {
  return prefixes.map(loadChunk).join('\n');
}

/**
 * An in-memory `chrome.storage.local` / `chrome.storage.sync`.
 * `store` is a plain Map so tests can seed and inspect it directly.
 */
export function createStorage(initial = new Map()) {
  const store = initial;
  const read = (key) => {
    if (key === null || key === undefined) return Object.fromEntries(store);
    if (Array.isArray(key)) {
      const out = {};
      for (const k of key) if (store.has(k)) out[k] = store.get(k);
      return out;
    }
    return store.has(key) ? { [key]: store.get(key) } : {};
  };
  return {
    store,
    api: {
      // Expose the backing map so tests can inspect and seed it.
      store,
      async get(key) { return read(key); },
      async set(items) { for (const [k, v] of Object.entries(items)) store.set(k, v); },
      async remove(key) {
        for (const k of (Array.isArray(key) ? key : [key])) store.delete(k);
      },
    },
  };
}

/**
 * Build a jsdom window with a `chrome` mock.
 *
 * @param {object} options
 * @param {string} [options.html]        markup for the document
 * @param {string} [options.url]         page URL
 * @param {Map}    [options.storage]     storage map to back chrome.storage with
 * @param {Function} [options.fetch]     fetch implementation
 * @param {object} [options.runtime]     extra chrome.runtime members
 * @param {object} [options.extra]       other chrome.* namespaces to merge in
 */
export function createWindow(options = {}) {
  const {
    html = '<!doctype html><body></body>',
    url = 'https://example.com/',
    storage = new Map(),
    fetch: fetchImpl,
    runtime = {},
    extra = {},
  } = options;

  const dom = new JSDOM(html, {
    url,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  window.console = console;

  const storageApi = createStorage(storage);

  window.chrome = {
    runtime: {
      getURL: (p) => `chrome-extension://test/${p}`,
      onMessage: { addListener() {} },
      onInstalled: { addListener() {} },
      onCommand: { addListener() {} },
      action: { onClicked: { addListener() {} } },
      tabs: {
        async query() { return []; },
        async sendMessage() { return {}; },
      },
      scripting: { async executeScript() {} },
      ...runtime,
    },
    storage: {
      local: storageApi.api,
      sync: { async get() { return {}; }, async set() {}, async remove() {} },
      onChanged: { addListener() {} },
    },
    ...extra,
  };

  if (fetchImpl) window.fetch = fetchImpl;

  return { dom, window, document: window.document };
}

/**
 * Evaluate a bundle inside a window and expose the named declarations on
 * it. `class X {}` inside `eval()` creates a local binding, so we have to
 * copy them out explicitly.
 *
 * @param {object} window
 * @param {string} source
 * @param {string[]} names  declarations to expose (e.g. ['TranslationAPI'])
 */
export function evalBundle(window, source, names = []) {
  const exports = names.map((n) => `this.${n} = ${n};`).join('\n');
  window.eval(`${source}\n${exports}`);
  return Object.fromEntries(names.map((n) => [n, window[n]]));
}

/** Resolve after `ms` milliseconds (jsdom timers). */
export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resolve on the next macrotask. */
export function tick() {
  return new Promise((resolve) => setImmediate(resolve));
}

/**
 * Poll until `predicate` holds or the timeout elapses.
 * Used instead of fixed sleeps so the tests are not timing-fragile.
 */
export async function waitFor(predicate, { timeout = 2000, interval = 10 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    if (predicate()) return true;
    if (Date.now() > deadline) return false;
    await wait(interval);
  }
}

/**
 * Assert that two arrays hold the same values, across vm realms.
 * `assert.deepEqual` compares prototypes, and objects that crossed a
 * vm context boundary have a different Array.prototype — so compare
 * their serialised forms instead.
 */
export function assertSameArray(actual, expected, message) {
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, message);
}

/**
 * Load the standalone vocabulary test bundle (built via
 * `vite.config.ts` -> test-vocabulary.iife.js) into a window. It exposes
 * VocabularyManager plus the speech/text helpers on
 * `window.__easyTranslateClasses`.
 */
export function loadVocabularyBundle(window) {
  window.eval(readFileSync('dist/test-vocabulary.iife.js', 'utf8'));
  const classes = window.__easyTranslateClasses;
  if (!classes?.VocabularyManager) {
    throw new Error('vocabulary bundle did not expose __easyTranslateClasses');
  }
  return classes;
}

/**
 * Load the options page (its HTML + the built options.js) into a window.
 *
 * options.js is an ES module that imports the shared chunks by relative
 * path, and jsdom cannot resolve those — so we inline every chunk into
 * one classic script first.
 */
export function loadOptionsPage(options = {}) {
  const {
    html = readFileSync('src/options/index.html', 'utf8'),
    url = 'chrome-extension://test/options.html',
    storage = new Map(),
    fetch: fetchImpl,
    chunks = [
      'shared-types-', 'shared-text-', 'shared-storage-', 'shared-providers-',
      'shared-api-', 'shared-speech-', 'shared-vocabulary-',
    ],
  } = options;

  const { window } = createWindow({ html, url, storage, fetch: fetchImpl });
  const { document } = window;

  window.Audio = class { play() { return Promise.resolve(); } };
  window.confirm = () => true;
  window.alert = () => undefined;

  const strip = (source) => source
    .replace(/^import\s+.*$/gm, '')
    .replace(/export\s*\{[\s\S]*?\};?/g, '');

  const inline = [
    ...chunks.map(loadChunk).map(strip),
    strip(readFileSync('dist/options.js', 'utf8')),
  ].join('\n');

  window.eval(`(function(){\n${inline}\n})();`);
  document.dispatchEvent(new window.Event('DOMContentLoaded'));

  return { window, document, storage };
}

// ---------------------------------------------------------------------------
// Content-script helpers
// ---------------------------------------------------------------------------

/**
 * Load the built content script into a window and drive a selection.
 *
 * The content script reacts to `mouseup` on the page and then to a
 * click on the floating button it creates. `selectAndTranslate()` does
 * both and waits for the popup to appear.
 */
export function createContentScript(options = {}) {
  const {
    html = '<!doctype html><html><body><p id="page-text">placeholder</p></body></html>',
    url = 'https://example.com/',
    fetch: fetchImpl,
    selectionText = 'apple',
    apiKey = 'test-key',
    targetLang = 'zh-CN',
    model = 'test-model',
    endpoint = 'https://example.com/v1',
    storage = new Map(),
  } = options;

  storage.set('translation_config', {
    apiEndpoint: endpoint,
    apiKey,
    targetLang,
    model,
    translationStyle: 'natural',
    translationDirection: 'auto',
    providerId: 'zhipu',
  });

  const { window } = createWindow({ html, url, storage, fetch: fetchImpl });
  const { document } = window;
  const pageText = document.querySelector('#page-text').firstChild;

  window.Audio = class { constructor() {} play() { return Promise.resolve(); } };
  window.confirm = () => true;

  window.getSelection = () => ({
    anchorNode: pageText,
    toString: () => selectionText,
    getRangeAt: () => ({
      getBoundingClientRect: () => ({ left: 20, right: 80, top: 20, bottom: 40, width: 60, height: 20 }),
    }),
  });

  window.eval(readFileSync('dist/content.js', 'utf8'));
  document.dispatchEvent(new window.Event('DOMContentLoaded'));

  /** Fire mouseup on the page (shows the floating button), then click it. */
  async function selectAndTranslate() {
    document.querySelector('#page-text')
      .dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
    const button = document.querySelector('.immersive-translate-floating-button');
    button.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    // Give the popup time to render its result.
    await waitFor(() => {
      const popup = document.querySelector('.immersive-translate-modal');
      return popup && popup.querySelector('#immersive-translate-result');
    });
    return document.querySelector('.immersive-translate-modal');
  }

  return { window, document, storage, selectAndTranslate };
}
