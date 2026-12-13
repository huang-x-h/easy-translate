// Verifies the MyMemory engine path: its own REST shape (GET /get),
// the 500-character chunking, and the fact that MyMemory reports
// business failures as HTTP 200 + a non-200 `responseStatus` in the
// JSON body.

import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

function findChunk(prefix) {
  const f = readdirSync('dist/assets').find(x => x.startsWith(prefix) && x.endsWith('.js'));
  if (!f) throw new Error(`${prefix} chunk not found`);
  return readFileSync(`dist/assets/${f}`, 'utf8')
    .replace(/^import\s+.*$/gm, '')
    .replace(/export\s*\{[\s\S]*?\};?/g, '');
}

const bundle = [
  findChunk('shared-api-'),
  findChunk('shared-text-'),
  findChunk('shared-types-'),
  findChunk('shared-providers-'),
].join('\n');

function buildDom() {
  const dom = new JSDOM('<!doctype html><body></body>', {
    url: 'https://example.com/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  window.console = console;

  const harness = { requests: [], responder: null };

  window.fetch = async (url, init) => {
    harness.requests.push({ url, init });
    return harness.responder(url);
  };
  window.chrome = {
    runtime: {
      getURL: p => `chrome-extension://test/${p}`,
      onMessage: { addListener() {} },
    },
  };

  window.eval(bundle + '\nthis.TranslationAPI = TranslationAPI;');
  return { window, harness, TranslationAPI: window.TranslationAPI };
}

const CONFIG = {
  apiEndpoint: 'https://api.mymemory.translated.net',
  apiKey: '',
  model: 'mymemory',
  targetLang: 'zh-CN',
  translationStyle: 'natural',
  translationDirection: 'auto',
  providerId: 'mymemory',
};

const okBody = (text) => ({
  responseStatus: 200,
  responseData: { translatedText: text, match: 1 },
  matches: [],
});

// ---------------------------------------------------------------------------
// 1. The request uses MyMemory's own GET /get shape, not chat/completions.
// ---------------------------------------------------------------------------
{
  const { harness, TranslationAPI } = buildDom();
  harness.responder = () => ({ ok: true, status: 200, async json() { return okBody('你好，世界！'); } });

  const api = new TranslationAPI(CONFIG);
  const result = await api.translateDirect({ text: 'Hello, world.', targetLang: 'zh-CN' });

  assert.equal(harness.requests.length, 1);
  const url = new URL(harness.requests[0].url);
  assert.ok(url.pathname.endsWith('/get'), `expected /get, got ${url.pathname}`);
  assert.equal(url.searchParams.get('q'), 'Hello, world.');
  assert.equal(url.searchParams.get('langpair'), 'autodetect|zh-CN');
  assert.equal(harness.requests[0].init.method, undefined, 'should be a plain GET');

  assert.equal(result.translatedText, '你好，世界！');
  assert.equal(result.error, undefined);
  assert.equal(result.pronunciation, undefined, 'MyMemory cannot produce IPA');
}

// ---------------------------------------------------------------------------
// 2. A business error (HTTP 200 + responseStatus 403) is surfaced, not
//    silently treated as success.
// ---------------------------------------------------------------------------
{
  const { harness, TranslationAPI } = buildDom();
  harness.responder = () => ({
    ok: true,
    status: 200,
    async json() {
      return {
        responseStatus: 403,
        responseDetails: 'YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY',
        responseData: { translatedText: '' },
      };
    },
  });

  const api = new TranslationAPI(CONFIG);
  const result = await api.translateDirect({ text: 'hello', targetLang: 'zh-CN' });

  assert.equal(result.translatedText, '', 'a business error must not yield a translation');
  assert.ok(result.error, 'a business error must produce a message');
  assert.match(result.error, /额度|quota/i, 'the message should mention the quota');
}

// ---------------------------------------------------------------------------
// 3. Long text is chunked — MyMemory rejects q longer than 500 chars.
// ---------------------------------------------------------------------------
{
  const { harness, TranslationAPI } = buildDom();
  harness.responder = (url) => {
    const q = new URL(url).searchParams.get('q') ?? '';
    return { ok: true, status: 200, async json() { return okBody(`[${q.length}]`); } };
  };

  const api = new TranslationAPI(CONFIG);
  const long = 'The quick brown fox jumps over the lazy dog. '.repeat(20); // ~880 chars
  const result = await api.translateDirect({ text: long, targetLang: 'zh-CN' });

  assert.ok(harness.requests.length > 1, `expected the text to be chunked, got ${harness.requests.length} request(s)`);
  for (const req of harness.requests) {
    const q = new URL(req.url).searchParams.get('q') ?? '';
    assert.ok(q.length <= 500, `each chunk must be within MyMemory's 500-char limit (got ${q.length})`);
  }
  // Chunks are concatenated in order.
  assert.ok(result.translatedText.startsWith('['), 'chunk results should be joined');
  assert.ok(result.translatedText.endsWith(']'));
}

// ---------------------------------------------------------------------------
// 4. Short text is sent as a single request.
// ---------------------------------------------------------------------------
{
  const { harness, TranslationAPI } = buildDom();
  harness.responder = () => ({ ok: true, status: 200, async json() { return okBody('ok'); } });

  const api = new TranslationAPI(CONFIG);
  await api.translateDirect({ text: 'apple', targetLang: 'zh-CN' });
  assert.equal(harness.requests.length, 1, 'short text should not be chunked');
}

// ---------------------------------------------------------------------------
// 5. The target language follows the direction (zh→en uses 'en').
// ---------------------------------------------------------------------------
{
  const { harness, TranslationAPI } = buildDom();
  harness.responder = () => ({ ok: true, status: 200, async json() { return okBody('This works well.'); } });

  const api = new TranslationAPI(CONFIG);
  await api.translateDirect({ text: '这个功能真的很好用', targetLang: 'en' });

  const url = new URL(harness.requests[0].url);
  assert.equal(url.searchParams.get('langpair'), 'autodetect|en');
}

console.log('PASS: MyMemory engine uses its own REST shape, chunks long text, and detects business errors');