import { mkdir, readFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const outRoot = 'assets/store';
const iconPath = 'public/icons/icon-128.png';
const logoData = (await readFile(iconPath)).toString('base64');
const logoHref = `data:image/png;base64,${logoData}`;

const colors = {
  ink: '#111827',
  muted: '#64748b',
  soft: '#f8fafc',
  line: '#e2e8f0',
  blue: '#2563eb',
  cyan: '#0ea5e9',
  pink: '#ec4c8c',
  green: '#10b981',
  amber: '#f59e0b',
  violet: '#4338ca',
};

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function card(x, y, w, h, r = 16, fill = '#ffffff', stroke = colors.line) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" />`;
}

function text(content, x, y, size, fill = colors.ink, weight = 600, extra = '') {
  return `<text x="${x}" y="${y}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(content)}</text>`;
}

function pill(content, x, y, fill, color = '#ffffff') {
  return `
    <rect x="${x}" y="${y}" width="${Math.max(112, content.length * 9 + 28)}" height="34" rx="17" fill="${fill}" />
    ${text(content, x + 14, y + 23, 14, color, 700)}
  `;
}

function browserFrame(x, y, w, h, body) {
  return `
    ${card(x, y, w, h, 20, '#ffffff', '#dbe3ef')}
    <rect x="${x}" y="${y}" width="${w}" height="54" rx="20" fill="#f1f5f9" />
    <rect x="${x}" y="${y + 34}" width="${w}" height="20" fill="#f1f5f9" />
    <circle cx="${x + 28}" cy="${y + 27}" r="6" fill="#f87171" />
    <circle cx="${x + 50}" cy="${y + 27}" r="6" fill="#fbbf24" />
    <circle cx="${x + 72}" cy="${y + 27}" r="6" fill="#34d399" />
    <rect x="${x + 104}" y="${y + 16}" width="${w - 138}" height="22" rx="11" fill="#ffffff" stroke="#dbe3ef" />
    ${body}
  `;
}

/**
 * The direction toggle in the selection popup header.
 * Mirrors `.immersive-translate-direction-toggle` in content/styles.css.
 */
function directionToggle(x, y, label) {
  return `
    <rect x="${x}" y="${y}" width="72" height="24" rx="12" fill="#f9fafb" stroke="#e5e7eb" />
    ${text(label, x + 36, y + 16, 11, '#4b5563', 700, 'text-anchor="middle"')}
  `;
}

/**
 * The action-button row of the selection popup. The real popup renders
 * 复制译文 / 交换 / 替换选区（仅中→英时可见）/ 加入生词本.
 */
function actionButtons(x, y, w, replace = false) {
  const labels = replace
    ? ['复制译文', '替换选区', '加入生词本']
    : ['复制译文', '交换', '加入生词本'];
  const gap = 8;
  const btnW = Math.floor((w - 36 - gap * (labels.length - 1)) / labels.length);
  let out = '';
  labels.forEach((label, idx) => {
    const bx = x + 18 + idx * (btnW + gap);
    const highlighted = label === '替换选区';
    out += `<rect x="${bx}" y="${y}" width="${btnW}" height="30" rx="8" fill="${highlighted ? '#eef2ff' : '#f1f5f9'}"${highlighted ? ' stroke="#c7d2fe"' : ''} />`;
    out += text(label, bx + btnW / 2, y + 20, 13, highlighted ? colors.violet : '#334155', 700, 'text-anchor="middle"');
  });
  return out;
}

/**
 * Mock of the selection popup. Mirrors the real markup in
 * src/content/popup.ts (renderPopupShell / showResult).
 */
function popupMock(x, y, w, opts = {}) {
  const {
    pronunciation = false,
    direction = 'EN → 中',
    replace = false,
    original = 'knowledge',
    translation = 'knowledge; learning',
    ipa = '/ˈnɑːlɪdʒ/',
  } = opts;

  const pronH = pronunciation ? 56 : 0;
  const transY = y + 138 + pronH;
  const actionY = transY + 70;
  const height = actionY + 44 - y;

  return `
    ${card(x, y, w, height, 18, '#ffffff', '#d7deea')}
    <rect x="${x}" y="${y}" width="${w}" height="48" rx="18" fill="#ffffff" />
    <rect x="${x}" y="${y + 32}" width="${w}" height="16" fill="#ffffff" />
    <image href="${logoHref}" x="${x + 18}" y="${y + 14}" width="22" height="22" />
    ${text('EasyTranslate', x + 50, y + 31, 15, colors.ink, 700)}
    ${directionToggle(x + w - 90, y + 12, direction)}
    <line x1="${x}" y1="${y + 48}" x2="${x + w}" y2="${y + 48}" stroke="#edf2f7" />

    <rect x="${x + 18}" y="${y + 66}" width="${w - 36}" height="54" rx="10" fill="#f8fafc" />
    ${text(original, x + 34, y + 99, 17, '#475569', 600)}

    ${pronunciation ? `
      ${text('读音', x + 34, y + 146, 13, colors.muted, 600)}
      ${text(ipa, x + 72, y + 146, 18, colors.ink, 700)}
      <circle cx="${x + w - 46}" cy="${y + 139}" r="15" fill="#4f46e5" />
      <path d="M${x + w - 52} ${y + 134}v10h6l8 6v-22l-8 6z" fill="#ffffff" />
    ` : ''}

    <rect x="${x + 18}" y="${transY}" width="${w - 36}" height="54" rx="10" fill="#eff6ff" />
    ${text(translation, x + 34, transY + 33, 17, '#1e3a8a', 700)}

    ${actionButtons(x, actionY, w, replace)}
  `;
}

function bilingualMock(x, y, w, rows = 4) {
  let body = '';
  for (let i = 0; i < rows; i++) {
    const yy = y + i * 112;
    body += `
      <rect x="${x}" y="${yy}" width="${w}" height="34" rx="8" fill="#ffffff" />
      <rect x="${x}" y="${yy + 8}" width="${w - 70 - i * 24}" height="10" rx="5" fill="#cbd5e1" />
      <rect x="${x}" y="${yy + 58}" width="${w}" height="42" rx="10" fill="#e0f2fe" />
      <rect x="${x + 16}" y="${yy + 73}" width="${w - 102 - i * 18}" height="10" rx="5" fill="#0284c7" opacity="0.75" />
    `;
  }
  return body;
}

async function renderPng(file, width, height, body) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f8fbff" />
          <stop offset="0.55" stop-color="#eef7ff" />
          <stop offset="1" stop-color="#fff4fa" />
        </linearGradient>
        <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${colors.blue}" />
          <stop offset="1" stop-color="${colors.cyan}" />
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#0f172a" flood-opacity="0.14" />
        </filter>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)" />
      <circle cx="${width - 120}" cy="100" r="160" fill="#dbeafe" opacity="0.55" />
      <circle cx="110" cy="${height - 90}" r="180" fill="#fce7f3" opacity="0.50" />
      ${body}
    </svg>
  `;
  await sharp(Buffer.from(svg)).png().toFile(file);
}

async function makeIcon() {
  await mkdir(path.join(outRoot, 'icons'), { recursive: true });
  await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: await sharp(iconPath).resize(96, 96).png().toBuffer(), left: 16, top: 16 }])
    .png()
    .toFile(path.join(outRoot, 'icons', 'store-icon-128.png'));
}

async function makeScreenshots() {
  const dir = path.join(outRoot, 'screenshots');
  await mkdir(dir, { recursive: true });

  // 1. Selection translation (EN → 中)
  await renderPng(path.join(dir, '01-selection-translation.png'), 1280, 800, `
    ${text('划词翻译 · 不打断阅读', 88, 112, 44, colors.ink, 800)}
    ${text('选中即弹出，译文、音标、发音一次到位。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${browserFrame(86, 210, 720, 450, `
        <rect x="130" y="300" width="410" height="18" rx="9" fill="#cbd5e1" />
        <rect x="130" y="344" width="540" height="18" rx="9" fill="#cbd5e1" />
        <rect x="130" y="388" width="310" height="18" rx="9" fill="#cbd5e1" />
        <rect x="126" y="338" width="332" height="30" rx="8" fill="#bfdbfe" opacity="0.95" />
        <circle cx="474" cy="353" r="22" fill="#ffffff" stroke="#dbe3ef" />
        <image href="${logoHref}" x="462" y="341" width="24" height="24" />
      `)}
      ${popupMock(702, 300, 430, { direction: 'EN → 中', original: 'knowledge', translation: 'knowledge; learning' })}
    </g>
    ${pill('选中即翻译', 92, 692, colors.blue)}
    ${pill('方向自动识别', 254, 692, colors.green)}
    ${pill('一键复制译文', 416, 692, colors.pink)}
  `);

  // 2. Word pronunciation
  await renderPng(path.join(dir, '02-word-pronunciation.png'), 1280, 800, `
    ${text('AI 生成音标 · 一键朗读', 88, 112, 44, colors.ink, 800)}
    ${text('生僻词、专有名词、品牌名也能拿到准确 IPA。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${browserFrame(92, 220, 640, 430, `
        <rect x="138" y="310" width="470" height="18" rx="9" fill="#cbd5e1" />
        <rect x="138" y="358" width="112" height="32" rx="8" fill="#bfdbfe" />
        ${text('knowledge', 152, 381, 18, '#1e3a8a', 800)}
        <rect x="270" y="366" width="330" height="14" rx="7" fill="#cbd5e1" />
      `)}
      ${popupMock(694, 268, 448, { pronunciation: true, direction: 'EN → 中' })}
    </g>
    ${pill('IPA 音标', 92, 668, colors.pink)}
    ${pill('真人录音朗读', 238, 668, colors.blue)}
    ${pill('系统语音兜底', 384, 668, colors.green)}
  `);

  // 3. Bilingual page reading
  await renderPng(path.join(dir, '03-bilingual-reading.png'), 1280, 800, `
    ${text('整页双语对照阅读', 88, 112, 44, colors.ink, 800)}
    ${text('逐段翻译，原文上下文始终可见。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${browserFrame(120, 220, 1040, 470, `
        <rect x="176" y="306" width="352" height="20" rx="10" fill="#94a3b8" />
        ${bilingualMock(176, 360, 820, 3)}
        <rect x="1034" y="310" width="66" height="300" rx="12" fill="#f1f5f9" />
        <rect x="1054" y="336" width="26" height="118" rx="13" fill="#bfdbfe" />
      `)}
    </g>
    ${pill('逐段翻译', 92, 692, colors.blue)}
    ${pill('保留原文上下文', 244, 692, colors.green)}
  `);

  // 4. Toolbar popup
  await renderPng(path.join(dir, '04-extension-popup.png'), 1280, 800, `
    ${text('工具栏一键控制', 88, 112, 44, colors.ink, 800)}
    ${text('翻译整页、恢复原文，或打开生词本。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${browserFrame(110, 224, 700, 438, `
        <rect x="160" y="310" width="430" height="18" rx="9" fill="#cbd5e1" />
        <rect x="160" y="354" width="500" height="18" rx="9" fill="#cbd5e1" />
        <rect x="160" y="398" width="320" height="18" rx="9" fill="#cbd5e1" />
        <rect x="744" y="240" width="44" height="44" rx="12" fill="#ffffff" stroke="#dbe3ef" />
        <image href="${logoHref}" x="753" y="249" width="26" height="26" />
      `)}
      ${card(742, 232, 350, 430, 20, '#ffffff', '#d7deea')}
      <image href="${logoHref}" x="772" y="262" width="48" height="48" />
      ${text('EasyTranslate', 836, 288, 20, colors.ink, 800)}
      ${text('AI 双语阅读', 836, 312, 14, colors.muted, 500)}
      <rect x="772" y="340" width="290" height="46" rx="12" fill="#eff6ff" stroke="#dbeafe" />
      <circle cx="795" cy="363" r="6" fill="${colors.green}" />
      ${text('已配置 API', 814, 369, 15, '#1e3a8a', 700)}
      <rect x="772" y="414" width="290" height="48" rx="12" fill="url(#brand)" />
      ${text('翻译当前页面', 828, 444, 16, '#ffffff', 800)}
      <rect x="772" y="478" width="290" height="44" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
      ${text('恢复原页面', 866, 506, 15, '#334155', 700)}
      <rect x="772" y="538" width="290" height="44" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
      ${text('打开设置', 866, 566, 15, '#334155', 700)}
      <rect x="772" y="598" width="290" height="44" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
      ${text('生词本', 866, 626, 15, '#334155', 700)}
    </g>
    ${pill('Alt+T 快速翻译', 92, 692, colors.blue)}
    ${pill('一键直达生词本', 254, 692, colors.green)}
  `);

  // 5. Settings — three engines
  await renderPng(path.join(dir, '05-settings.png'), 1280, 800, `
    ${text('自由选择翻译引擎', 88, 112, 44, colors.ink, 800)}
    ${text('免费公网 API 或你自己的 OpenAI 兼容服务。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${card(180, 214, 920, 482, 22, '#ffffff', '#d7deea')}
      ${text('EasyTranslate 设置', 230, 280, 28, colors.ink, 800)}
      ${text('选择翻译服务', 232, 340, 16, colors.muted, 700)}
      <rect x="232" y="362" width="264" height="82" rx="14" fill="#ffffff" stroke="#e2e8f0" />
      ${text('智谱 AI', 256, 396, 18, colors.ink, 800)}
      ${text('中文优化好 · 可生成音标', 256, 422, 13, colors.muted, 500)}
      <rect x="512" y="362" width="264" height="82" rx="14" fill="#eff6ff" stroke="#60a5fa" />
      ${text('哔哩哔哩', 536, 396, 18, colors.ink, 800)}
      ${text('免费公网 API · 150 语言', 536, 422, 13, colors.muted, 500)}
      <rect x="792" y="362" width="200" height="82" rx="14" fill="#ffffff" stroke="#e2e8f0" />
      ${text('自定义', 816, 396, 18, colors.ink, 800)}
      ${text('OpenAI 兼容', 816, 422, 13, colors.muted, 500)}
      ${text('API Endpoint', 232, 488, 15, '#334155', 700)}
      <rect x="232" y="506" width="760" height="42" rx="10" fill="#f8fafc" stroke="#d1d5db" />
      ${text('https://index-translate.bilibili.com/v1', 252, 533, 15, colors.muted, 500)}
      ${text('Model', 232, 584, 15, '#334155', 700)}
      <rect x="232" y="602" width="360" height="42" rx="10" fill="#f8fafc" stroke="#d1d5db" />
      ${text('Index-Translate-35B-A3B', 252, 629, 15, colors.muted, 500)}
      <rect x="760" y="602" width="232" height="46" rx="12" fill="url(#brand)" />
      ${text('保存设置', 822, 632, 16, '#ffffff', 800)}
    </g>
    ${pill('免密钥', 92, 722, colors.green)}
    ${pill('OpenAI 兼容', 214, 722, colors.blue)}
  `);

  // 6. Reply in English — the zh→en replace-selection flow
  await renderPng(path.join(dir, '06-reply-in-english.png'), 1280, 800, `
    ${text('用中文想，用英文发', 88, 112, 44, colors.ink, 800)}
    ${text('在 Twitter / Reddit 回复框里写中文，选中后一键替换成英文。', 92, 158, 22, colors.muted, 500)}
    <g filter="url(#shadow)">
      ${browserFrame(86, 210, 720, 450, `
        <rect x="126" y="272" width="420" height="20" rx="10" fill="#94a3b8" />
        <rect x="126" y="330" width="300" height="14" rx="7" fill="#cbd5e1" />
        <rect x="126" y="360" width="360" height="14" rx="7" fill="#cbd5e1" />
        <rect x="120" y="530" width="640" height="110" rx="16" fill="#ffffff" stroke="#dbe3ef" />
        ${text('这个功能真的很好用，我昨天刚试过。', 146, 578, 17, '#475569', 600)}
        <rect x="142" y="556" width="157" height="30" rx="8" fill="#bfdbfe" opacity="0.9" />
        <circle cx="700" cy="600" r="24" fill="#ffffff" stroke="#dbe3ef" />
        <image href="${logoHref}" x="687" y="587" width="26" height="26" />
      `)}
      ${popupMock(700, 320, 440, {
        direction: '中 → EN',
        replace: true,
        original: '这个功能真的很好用',
        translation: 'This feature works really well',
      })}
    </g>
    ${pill('方向自动识别', 92, 692, colors.green)}
    ${pill('一键替换选区', 254, 692, colors.violet)}
    ${pill('回车即可发送', 416, 692, colors.blue)}
  `);
}

async function makePromo() {
  const dir = path.join(outRoot, 'promo');
  await mkdir(dir, { recursive: true });

  await renderPng(path.join(dir, 'small-promo-440x280.png'), 440, 280, `
    <image href="${logoHref}" x="34" y="34" width="72" height="72" />
    ${text('EasyTranslate', 122, 74, 30, colors.ink, 800)}
    ${text('AI 驱动的双语阅读', 124, 102, 15, colors.muted, 600)}
    ${card(42, 140, 356, 92, 20, '#ffffff', '#dbe3ef')}
    <rect x="66" y="166" width="112" height="18" rx="9" fill="#bfdbfe" />
    <rect x="66" y="197" width="178" height="14" rx="7" fill="#cbd5e1" />
    <circle cx="202" cy="174" r="18" fill="#ffffff" stroke="#dbe3ef" />
    <image href="${logoHref}" x="192" y="164" width="20" height="20" />
    <rect x="278" y="154" width="92" height="34" rx="17" fill="${colors.blue}" />
    ${text('划词', 301, 176, 14, '#ffffff', 800)}
    <rect x="278" y="196" width="92" height="34" rx="17" fill="${colors.green}" />
    ${text('整页', 301, 218, 14, '#ffffff', 800)}
  `);

  await renderPng(path.join(dir, 'marquee-promo-1400x560.png'), 1400, 560, `
    <image href="${logoHref}" x="90" y="88" width="92" height="92" />
    ${text('EasyTranslate', 208, 130, 54, colors.ink, 850)}
    ${text('划词翻译 · 双语阅读 · 中英双向回复', 212, 176, 24, colors.muted, 600)}
    ${pill('划词翻译', 214, 224, colors.blue)}
    ${pill('AI 音标', 396, 224, colors.pink)}
    ${pill('双语阅读', 562, 224, colors.green)}
    <g filter="url(#shadow)">
      ${browserFrame(820, 88, 470, 352, `
        <rect x="860" y="178" width="260" height="14" rx="7" fill="#cbd5e1" />
        <rect x="860" y="216" width="312" height="14" rx="7" fill="#cbd5e1" />
        <rect x="856" y="208" width="196" height="26" rx="8" fill="#bfdbfe" />
        <circle cx="1068" cy="256" r="20" fill="#ffffff" stroke="#dbe3ef" />
        <image href="${logoHref}" x="1057" y="245" width="22" height="22" />
      `)}
      ${popupMock(950, 214, 320, { pronunciation: true, direction: 'EN → 中' })}
    </g>
  `);
}

await mkdir(outRoot, { recursive: true });
await makeIcon();
await makeScreenshots();
await makePromo();
await copyFile(iconPath, path.join(outRoot, 'icons', 'source-icon-128.png'));

console.log('Generated Chrome Web Store assets in assets/store');