# Chrome Web Store 上架文案 · EasyTranslate v1.2.0

> 目录里每项都给了**中英双版本**。Chrome Web Store 支持单语言提交，如果想覆盖全球市场，
> 建议先用英文版提交（英文读者更多），中文版可以后续改用「本地化」再传一次。
>
> 各字段的官方长度限制：
> - 简短说明（Summary）：**max 132 字符**
> - 详细说明（Description）：**max 16000 字符**
> - 单条翻译（Single purpose description）：**max 1000 字符**

---

## 1. 简短说明 Summary

### 中文（46 字符）

```
AI 驱动的划词翻译与双语阅读，支持音标发音、生词本与中英双向回复
```

### English (45 characters)

```
AI-powered translation for reading: word IPA, vocabulary, EN⇄ZH replies
```

---

## 2. 详细说明 Description

### 中文版

```
EasyTranslate 让你在阅读外文时不用来回切换工具 —— 划词即译，整页对照，还能顺手把生词收进自己的词库。

────────────────────────────
✦ 划词翻译，随读随译
────────────────────────────
选中网页上的任意文字，浮动按钮立刻出现，译文、IPA 音标、发音按钮一应俱全。不用复制粘贴，不打断阅读节奏。
────────────────────────────
✦ AI 音标，生僻词也不怕
────────────────────────────
音标由大模型直接生成，不是查词典 —— 所以 Kubernetes、Beyoncé、网络新词、专有名词都能拿到准确读音。
整句、整段、多行文本则自动隐藏音标，避免噪音。

────────────────────────────
✦ 一键朗读
────────────────────────────
音标旁的喇叭按钮点一下就出声。优先播放真人录音，没有录音时用系统语音合成兜底 —— 任何词都能念。

────────────────────────────
✦ 整页双语对照
────────────────────────────
一键翻译整篇文章，逐段呈现「原文 + 译文」，原文上下文始终可见，读长文也不累。

────────────────────────────
✦ 生词本 + 每日复习
────────────────────────────
一键把划词结果存进本地词库，支持搜索、导出 JSON / CSV（可直接导入 Anki）。
词库里缺音标的旧条目，可以一键用 AI 批量补齐。
「今日新词」能直接进入闪卡复习，自评「不认识 / 模糊 / 认识」后自动安排复习节奏。

────────────────────────────
✦ 中英双向：用中文想，用英文发
────────────────────────────
在 Twitter、Reddit、Slack 的回复框里直接写中文，选中后弹窗一键把选区替换成英文，按回车就发出去。
方向自动识别，也可以手动锁定「中→EN」或「EN→中」。

────────────────────────────
✦ 引擎自由
────────────────────────────
· 哔哩哔哩 Index-Translate：官方开源的免费公网 API，150 种语言，无需密钥
· MyMemory：免密钥，浏览器直连，匿名额度按 IP 计算、每人每天 5000 字符
· 智谱 AI：国内大模型，中文优化好，有免费额度
· 任何 OpenAI 兼容服务（Ollama 本地部署、OpenRouter、Groq…）

────────────────────────────
✦ 隐私
────────────────────────────
API Key 与所有数据（缓存、生词本、复习记录）只保存在你本机的浏览器里。
扩展自身不收集、不上传任何数据，翻译请求只发往你自己配置的服务地址。
```

### English version

```
EasyTranslate keeps you in the page while you read. Select any text to get an instant translation with IPA pronunciation and audio — then save the words you want to remember.

────────────────────────────
✦ Instant selection translation
────────────────────────────
Select text and a floating button appears. Translation, IPA phonetic and a speaker button — no copy-paste, no context switching.

────────────────────────────
✦ AI-generated IPA
────────────────────────────
Phonetics come from the AI model, not a dictionary lookup — so brand names, jargon, loanwords and coined terms all get a correct pronunciation.
Sentences and paragraphs automatically hide the phonetic row to keep things clean.

────────────────────────────
✦ One-click pronunciation
────────────────────────────
Hit the speaker to hear the word. A recorded pronunciation when one exists, system text-to-speech otherwise — every word is speakable.

────────────────────────────
✦ Bilingual page reading
────────────────────────────
Translate a whole article paragraph by paragraph, with the original text always visible next to the translation.

────────────────────────────
✦ Vocabulary book + daily review
────────────────────────────
Save selections to a local vocabulary book with search and JSON/CSV export (Anki-ready).
Entries saved before IPA support can be backfilled in one click.
"Today's new words" opens a flashcard session with unknown / fuzzy / known self-rating.

────────────────────────────
✦ Write in Chinese, reply in English
────────────────────────────
Type Chinese in a Twitter, Reddit or Slack reply box, select it, and replace the selection with a natural English translation — then hit send.
Direction is detected automatically; you can also lock it manually.

────────────────────────────
✦ Bring your own engine
────────────────────────────
· Bilibili Index-Translate — official open-source model, free public API, 150 languages, no key needed
· Zhipu AI — strong Chinese optimisation, free tier
· Any OpenAI-compatible service (Ollama, OpenRouter, Groq…)

────────────────────────────
✦ Privacy
────────────────────────────
Your API key, cache, vocabulary and review history live only in your own browser. The extension collects and uploads nothing; translation requests go only to the service you configured.
```

---

## 3. 单条翻译 Single purpose description

Chrome Web Store 现在要求填写这段，说明扩展的**单一用途**（用于审核，降低被拒率）。
下面这段刻意只讲一件事：翻译。

### 中文（183 字符）

```
本扩展的唯一用途是翻译网页文本：划词翻译、整页对照翻译，以及把选中的文字替换为译文。扩展不收集用户数据，不执行与翻译无关的操作。
```

### English (287 characters)

```
The single purpose of this extension is to translate web page text: on-selection translation, full-page bilingual translation, and replacing a selection with its translation. It collects no user data and performs no operation unrelated to translation.
```

---

## 4. 分类与元数据

| 字段 | 建议值 |
| --- | --- |
| Category | `Productivity`（生产力工具） |
| Language | 中文（简体）、English |
| Homepage / Support URL | https://github.com/huang-x-h/easy-translate |
| Privacy policy URL | 见下方「隐私政策」 |
| Ads | ❌ 无 |
| In-app purchases | ❌ 无 |
| User data | 见下方表格，**必须如实勾选** |
| Single purpose | 见上方第 3 节 |

### 用户数据声明（务必与实际行为一致）

| 数据类型 | 是否收集 | 用途 |
| --- | --- | --- |
| 用户在网站内输入的文字（划词内容） | ✅ 收集 | **仅**为完成翻译请求，发送给用户自己配置的 API 服务 |
| 网页浏览活动 | ❌ | — |
| 个人身份信息 | ❌ | — |
| 财务信息 | ❌ | — |
| 位置信息 | ❌ | — |
| 硬件 | ❌ | — |
| 诊断信息 | ❌ | — |

> ⚠️ 「用户输入的文字」这一项如果勾「不收集」而实际会发送，属于**不实声明**，可能导致下架或账号处罚。选「收集」并在用途里写明「仅用于完成用户主动发起的翻译请求，且发送给用户自己配置的服务」即可 —— 这是这类翻译扩展的标准做法。

---

## 5. 隐私政策（可直接发布）

### 中文版

```
# EasyTranslate 隐私政策

最后更新：2026 年 11 月

## 一句话总结
EasyTranslate 不收集、不上传、不出售任何用户数据。所有内容都保存在你自己的浏览器里。

## 我们不做什么
我们没有服务器，没有账号体系，没有统计，没有广告，没有追踪。
我们不读取你的浏览历史、不读取 Cookie、不读取你访问的其它网站。

## 什么数据会离开你的设备
只有一件事：**你主动划词选中的那一段文字**（以及你点击朗读时的那一个单词）。
这些内容会直接发送给你在设置里配置的 API 服务地址，用来完成翻译或发音。

这意味着：
· 用哔哩哔哩 Index-Translate → 内容发给 B 站的服务
· 用智谱 AI → 内容发给智谱的服务
· 用你自己的服务 → 内容发给你自己的服务

我们**不会**把这些内容转发给任何第三方，也不会留存。

## 本地保存了什么
以下数据全部保存在你浏览器的扩展本地存储（chrome.storage.local）里，不会上传：
· 你配置的 API Endpoint、API Key、模型名、目标语言
· 翻译缓存（按文本哈希，7 天过期）
· 生词本词条与复习记录
· 界面偏好（如翻译方向）

清除浏览数据或在扩展设置里卸载，即可全部删除。

## 权限说明
· `storage` —— 保存上述本地配置与数据
· `activeTab` / `scripting` —— 仅在你主动划词时，向当前页面注入划词功能
· `tts` —— 朗读单词发音，使用系统语音引擎，不联网
· `declarativeNetRequestWithHostAccess` —— 仅对哔哩哔哩翻译接口移除一个请求头（其 CDN 会拦截扩展来源的请求）。规则只作用于本扩展发起、指向该单一域名的 POST 请求
· `<all_urls>` —— 划词翻译需要在你访问的网页上监听文本选区

## 第三方服务
我们使用你选择的第三方 API 服务来完成翻译。这些服务的隐私政策由其自身提供，请以你所选服务提供方的说明为准。

## 儿童隐私
本扩展不面向儿童，也不会有意收集儿童的个人信息。

## 变更
如果本政策有变更，我们会在此页面更新「最后更新」日期。

## 联系我们
GitHub Issues：https://github.com/huang-x-h/easy-translate/issues
```

### English version

```
# EasyTranslate Privacy Policy

Last updated: November 2026

## In one sentence
EasyTranslate collects, uploads and sells no user data. Everything stays in your own browser.

## What we don't do
No servers. No accounts. No analytics. No ads. No tracking.
We do not read your browsing history, your cookies, or any site other than the one you are reading.

## What leaves your device
Exactly one thing: **the text you select** (and, when you tap the speaker, the single word you want pronounced).
It is sent straight to the API endpoint you configured, so the translation or pronunciation can be produced.

That means:
· Bilibili Index-Translate → content goes to Bilibili's service
· Zhipu AI → content goes to Zhipu's service
· Your own service → content goes to your own service

We never forward that content to anyone else and never store it.

## What is stored locally
All of the following lives in your browser's extension-local storage (chrome.storage.local) and is never uploaded:
· Your API endpoint, API key, model name and target language
· Translation cache (keyed by text hash, expires after 7 days)
· Vocabulary entries and review history
· Interface preferences (such as translation direction)

Clearing browsing data or removing the extension deletes all of it.

## Permissions
· `storage` — to keep the local configuration and data listed above
· `activeTab` / `scripting` — to inject the selection feature into the current page, only when you select text
· `tts` — to speak word pronunciations using the system speech engine; it does not go over the network
· `declarativeNetRequestWithHostAccess` — to drop one request header on the Bilibili translation endpoint only, whose CDN rejects requests coming from browser extensions. The rule is limited to POST requests we initiate to that single host
· `<all_urls>` — selection translation needs to observe text selections on the pages you read

## Third-party services
Translation is performed by the third-party API service you choose. Their privacy policies apply; please refer to your chosen provider.

## Children's privacy
This extension is not directed at children and does not knowingly collect children's personal information.

## Changes
Any change to this policy will be reflected in the "Last updated" date on this page.

## Contact
GitHub Issues: https://github.com/huang-x-h/easy-translate/issues
```

---

## 6. 常见问题 FAQ（可放在详情页末尾或独立支持页）

### 中文

**Q：需要付费吗？**
免费。内置的哔哩哔哩 Index-Translate 是官方开源模型的免费公网 API，不需要密钥也不需要注册。若你更看重翻译质量或音标覆盖，也可以配置自己的大模型 API。

**Q：翻译请求会发到我的浏览器外部吗？**
会。选中的文字会发往你配置的 API 服务，这是翻译本身的必要步骤。扩展自身不收集任何数据。

**Q：为什么整段文字没有音标？**
音标只对单个单词（或 1-2 个汉字）有意义。整句、整段、多行文本会自动隐藏音标与喇叭按钮，避免噪音。

**Q：怎么把生词导出到 Anki？**
在设置页的生词本卡片里导出 CSV，再用 Anki 的「导入」功能即可。JSON 导出包含更完整的信息（音标、来源 URL、复习记录）。

**Q：支持 Edge / Brave / Arc 吗？**
支持。所有 Chromium 内核浏览器都可以。Firefox 暂未适配。

**Q：划词时页面出现异常？**
如果页面使用了严格的 CSP，划词功能可能受限。可尝试刷新页面，或在 `chrome://extensions` 里确认扩展已启用。

---

## 7. 上传步骤清单

1. 打开 [Chrome Web Store Dev Console](https://chrome.google.com/webstore/devconsole)
2. 「添加新商品」→ 选择「打包的 Chrome 应用」→ 上传 `release/easytranslate-1.2.0-chrome.zip`
3. **商店详情**：
   - 简短说明 ← 第 1 节
   - 详细说明 ← 第 2 节
   - 单条翻译 ← 第 3 节
   - 分类：`Productivity`
   - 语言：中文（简体）+ English
4. **商店素材**（从 `release/easytranslate-store-assets.zip` 解压后上传）：
   - 图标：`icons/store-icon-128.png`（128×128 PNG）
   - 宣传图大图：`promo/marquee-promo-1400x560.png`
   - 宣传图小图：`promo/small-promo-440x280.png`
   - 截图：`screenshots/01…06-*.png`（每张 1280×800 PNG）
5. **隐私**：
   - 隐私政策 URL → 建议用 GitHub Pages 或 Gist 托管第 5 节的中/英版本
   - 按第 4 节勾选用户数据
6. **分发**：可见性选「公开」
7. 保存 → 提交审核（首次通常 1-7 天）

---

## 附：截图清单

| 文件 | 内容 |
| --- | --- |
| `screenshots/01-selection-translation.png` | 划词翻译弹窗（含方向切换器） |
| `screenshots/02-word-pronunciation.png` | AI 音标 + 喇叭朗读 |
| `screenshots/03-bilingual-reading.png` | 整页双语对照 |
| `screenshots/04-extension-popup.png` | 工具栏弹窗 |
| `screenshots/05-settings.png` | 设置页（三个引擎卡片） |
| `screenshots/06-reply-in-english.png` | 中→英一键替换选区（Twitter 回复场景） |
