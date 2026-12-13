# Google 翻译接入可行性分析

> 调研时间：2026 年 11 月 | 实测环境：Windows 10 + Chrome 152（中国大陆网络）

## 结论速览

| 接入方式 | 是否免费 | 是否需要密钥 | 能否在中国大陆直连 | 推荐度 |
| --- | --- | --- | --- | --- |
| **Cloud Translation API（官方）** | ✅ 每月 50 万字符免费 | ✅ 需要 | ❌ 需绑卡 + 域名被干扰 | ⭐⭐ |
| **`translate_a/single`（非官方）** | ✅ 免费 | ❌ 不需要 | ❌ 实测连接超时 | ⭐（不建议） |
| **MyMemory** | ✅ 5000 字符/天 | ❌ 不需要 | ✅ CORS 正常 | ⭐⭐ |
| **Chrome 内置翻译** | ✅ | — | ❌ 已于 2022 年停服 | ❌ |
| **哔哩哔哩 Index-Translate（现有）** | ✅ 完全免费 | ❌ 不需要 | ✅ 实测正常 | ⭐⭐⭐⭐ |

**一句话**：Google 翻译**没有「免费且开放」的官方 API**；唯一能白嫖的非官方端点既违反 ToS、又在大陆不可用。作为引擎**不值得接入** —— 现有的 Index-Translate 严格优于它。

---

## 一、官方 Cloud Translation API

### 计费（2026 年 11 月核对）

| 项目 | 价格 |
| --- | --- |
| Basic v2 / Advanced v3 标准翻译 | 前 **500,000 字符/月**免费，之后 $20 / 百万字符 |
| 免费额度性质 | 折算成每月 $10 的 credit，**不累积**、Basic 与 Advanced **共享** |
| 新用户 | 另有 $300 / 90 天试用金（与月度额度是两回事） |
| 文档翻译 | $0.08/页（Advanced）—— 无免费额度 |
| Translation LLM | $10/百万输入 + $10/百万输出 —— 与标准翻译共享 credit |

### 关键门槛

1. **必须绑定信用卡**。免费额度不是「注册即送」，而是绑定账单后的月度 credit —— 绑定时可能被扣 $1 验证。
2. **超出额度自动扣费**，没有硬性关闭开关（要在控制台单独设预算告警）。
3. **500K 字符到底够不够？**
   - 一句英文约 100 字符 → 500K ≈ **5000 句**
   - 划词翻译平均每次 10-30 字符 → 500K ≈ **2 万次划词**
   - 整页翻译一次可能 3000-8000 字符 → 500K ≈ **60-150 页文章**
   - 结论：**个人用户够用，扩展分发给几千用户就会超**（超了就是你的账号在付钱）

### 大陆可用性

- `translate.googleapis.com` 在 GreatFire 实测中**自 2013-03-10 起持续受干扰**，2026-10-11 的结论是「100% disrupted」
- 官方 Cloud Translation 的服务端域名同样被干扰，**需要 VPN 或改 hosts**
- 改 hosts（如 `203.208.40.66 translate.googleapis.com`）是民间方案，随时可能失效，且要求用户管理员权限

### CORS

**能用** —— 只要密钥限定了 HTTP referrer（website-restricted key），浏览器直连没问题。这一点比非官方端点干净。

---

## 二、非官方 `translate_a/single`（社区俗称 gtx）

### 是什么

```
https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=hello
```

Google 翻译网页版/Chrome 扩展内部调用的端点，**未公开、未文档化**。

### 实测（本机，2026-11）

| 请求形式 | 结果 |
| --- | --- |
| `client=gtx` 裸请求 | `UND_ERR_CONNECT_TIMEOUT` |
| `client=dict-chrome-ex` + 完整 Chrome UA | `UND_ERR_CONNECT_TIMEOUT` |
| `translate.google.com/translate_a/single` | `UND_ERR_CONNECT_TIMEOUT` |
| `translate.googleapis.com` **根路径** | `UND_ERR_CONNECT_TIMEOUT` |

连根路径都连不上 —— 是**网络层阻断**，不是端点参数问题。

### 境外环境的行为（cors.dev 2026-10-26 实测）

> | API | Key | 浏览器 CORS | 免费额度 |
> |---|---|---|---|
> | Google `translate_a/single` (gtx) | 无 | Chromium 下可以 | 未公开，**随时可能变** |

原文结论：
- Chromium 147 能拿到 200 + CORS 头
- **但 curl 从 3 个不同网络（数据中心 / 住宅 / 代理）全部 429 "Sorry" 页**
- 原文建议：*"Google can change or block it at any time, so keep it out of production."*

### 限流实证

社区用户报告：约 **40-80 次请求**后开始 429。Google 的 429 页面原文：

> "This traffic may have been sent by malicious software, **a browser plug-in**, or a script that sends automated requests."

—— Google **明确点名浏览器插件**。

### 风险清单

| 风险 | 说明 |
| --- | --- |
| **ToS** | 未经授权访问内部端点，违反 Google 服务条款 |
| **随时失效** | 端点/参数/限流策略随时可变，无 SLA |
| **IP 封禁** | 429 会牵连整个出口 IP，影响用户其它 Google 服务 |
| **商店审核** | Chrome Web Store 对调用未文档化端点的扩展审核趋严 |
| **大陆不可用** | 实测连接超时 |

---

## 三、其他免密钥选项

cors.dev 2026-10-26 的横向实测结果：

| 服务 | 密钥 | 浏览器 CORS | 免费额度 | 备注 |
| --- | --- | --- | --- | --- |
| **MyMemory** | 无（邮箱可提到 5 万/天） | ✅ | 5,000 字符/天 | 免密钥里最实用的 |
| **Google Cloud Translation** | 需要 | ✅ | 50 万字符/月 | 需绑卡 |
| **Lingva** | 无 | 每个实例不同 | 取决于实例 | 该次测试实例全部失败 |
| **DeepL** | 需要 | ❌ 拒绝浏览器调用 | Free 版已停 | |

---

## 四、对比现有的 Index-Translate

| 维度 | 哔哩哔哩 Index-Translate | Google 非官方端点 |
| --- | --- | --- |
| 授权 | **官方开源 + 官方公网 API** | 未授权、违反 ToS |
| 稳定性 | 有服务承诺，实测 502ms 稳定返回 | 40-80 次后限流，随时可能挂 |
| 大陆可用 | ✅ | ❌ 实测超时 |
| 免密钥 | ✅ | ✅ |
| 音标 | ❌（专用翻译模型，需词典补） | ✅ 响应里有 `pronunciation` 字段 |
| 免 CORS 处理 | 需 DNR 去 Origin | Chromium 下可直接调 |
| 质量 | FLORES 0.8168 / XCOMET 0.7164 | 传统 NMT，质量稳定 |

**只有「音标」一项 Google 占优**，其余全面落后。

---

## 五、MyMemory（已接入为第四个引擎）

调研结论：**可用，且比 Google 非官方端点干净得多**。

### 规格

| 项 | 值 |
| --- | --- |
| 端点 | `GET https://api.mymemory.translated.net/get?q=…&langpair=src|tgt` |
| 密钥 | **不需要** |
| 额度 | 匿名 **5,000 字符/天**，带 `de=email` 则 50,000/天 |
| **额度归属** | **按 IP 计算** —— 匿名模式下每个用户各自独立 5,000 字符/天 |
| 单次请求上限 | **500 字符**（`q` 参数） |
| CORS | `Access-Control-Allow-Origin: *` ✅ 浏览器可直连，**无需 DNR 处理** |
| 合规性 | **官方公开文档的 API**，非 ToS 违规 |
| 音标 | ❌ 无（响应里没有 pronunciation 字段） |

### 实测（本机，2026-11）

| 用例 | 延迟 | 结果 |
| --- | --- | --- |
| `apple` → zh | 1475ms | 苹果 |
| 整句 → zh | 2244ms | 敏捷的棕色狐狸跳过懒惰的狗。 |
| 中文 → en | 674ms | This feature is really useful. |
| 超长文本（2700 字符） | — | `403 QUERY LENGTH LIMIT EXCEEDED. MAX ALLOWED QUERY : 500 CHARS` |
| 非法语言对 | — | `403 'XX' IS AN INVALID TARGET LANGUAGE` |

**两个必须处理的坑**：

1. **单次 500 字符上限** → 扩展自动按句子边界分块（上限 450 字符/块），逐块翻译后拼接
2. **业务错误藏在 HTTP 200 里** → MyMemory 用 `HTTP 200 + responseStatus: 403` 表示失败，
   只看 HTTP 状态码会把失败当成成功。扩展改为检查 JSON 里的 `responseStatus`。

### 错误映射

| 响应体特征 | 展示 |
|---|---|
| `YOU USED ALL AVAILABLE FREE TRANSLATIONS` | 每日免费额度已用尽（匿名 5000 字符/天），明天再试 |
| `QUERY LENGTH LIMIT` | 单次请求长度超限（上限 500 字符） |

### 定位

作为**第四个可选引擎**，不是默认。适合：临时救急、验证扩展是否工作、不想配任何 key。
不适合：整页长文翻译（额度消耗快）、需要音标、追求高质量。

---

## 六、建议

### 不接入 Google 翻译

理由按权重排序：

1. **大陆不可用** —— 你的用户群大概率在国内（扩展是中文界面、文档是中文、默认引擎是智谱）。这一条基本否决。
2. **违反 ToS + 商店风险** —— 非官方端点，明确点名「browser plug-in」。
3. **稳定性差** —— 40-80 次限流。
4. **已有更好的免费替代** —— Index-Translate 官方授权、免密钥、大陆可用。

### 如果非要加「音标能力」的免费引擎

可以考虑 **MyMemory**（5,000 字符/天免密钥，CORS 正常）作为补充 —— 但额度太小，只能当彩蛋，且质量一般。

### 如果一定要用 Google

**唯一合规路径是官方 Cloud Translation API**：
- 绑卡拿 500K/月免费额度
- 密钥做 website-restricted + IP 限制
- 用量超了要自己承担 —— 扩展分发给第三方用户时，**等于替所有用户付账**
- 大陆用户仍需自备代理

这与「免费开放」的初衷背道而驰。

---

## 附：本次调研的实测脚本

诊断用的 probe 脚本未入库（仅用于本次调研）。如需复现，可执行：

```bash
node -e "
(async () => {
  for (const url of [
    'https://translate.googleapis.com/',
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=hello',
  ]) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/152' } });
      console.log(r.status, url, '| ACAO:', r.headers.get('access-control-allow-origin'));
    } catch (e) { console.log('FAIL', url, '|', e.cause?.code || e.message); }
  }
})();
"
```
