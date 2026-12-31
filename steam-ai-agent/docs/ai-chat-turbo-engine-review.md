# AI Chat Turbo Engine 借鉴价值分析

> 分析对象：[AI Chat Turbo Engine v0.13.9](https://scriptcat.org/zh-CN/script-show-page/8483)（Yoko4012，MIT，5879 行）
> 源码：`scripts/ai-chat-turbo-engine.js`，`@grant none` + `@run-at document-start`，无外部依赖、无网络请求
> 分析日期：2026-10-19｜评估目标：本仓库插件（重点 **steam-ai-agent 侧边栏**，次要：SGLV / SME / SFD）

---

## 一、结论先行

**这个脚本对本仓库的真正价值只有一条，但它很关键。**

它的核心技能是**长对话渲染性能治理**——在 ChatGPT/Claude 这类动辄几千轮的页面上，
靠「单 rAF 调度队列 + `content-visibility` 脱水 + MutationObserver 事件分类」
把每帧 DOM 操作压到常数级。本仓库的 **steam-ai-agent 侧边栏恰好是同一类问题**：
它也是长对话 + 流式渲染 + 大工具结果卡片。

但**不要照抄它的架构**。它是为「跨 14 个平台 × 页面 DOM 完全不可控」设计的，
用了 692 行 selector 配置、满屏 `!important`、5879 行零分区注释——
这些是它必须付出的代价，**我们的场景（自有侧边栏、单宿主、样式自控）完全不需要**。

| 维度 | 评价 |
|---|---|
| 调度器骨架 | ⭐⭐⭐ 直接抄，性价比最高 |
| `content-visibility` 脱水 | ⭐⭐⭐ 直接抄，但要用 `auto` 不用 `hidden` |
| 流式静默期模型 | ⭐⭐ 思路抄，实现换掉 |
| Shadow DOM 隔离 HUD | ⭐ 我们的侧边栏已是自有区域，收益有限 |
| 平台适配层（692 行） | ❌ 不要抄，单宿主不需要 |
| 无分区注释 | ❌ 反面教材 |

---

## 二、它的性能方案拆解（可抄的部分）

### 2.1 单 rAF 调度队列 + 时间预算节流（最值得抄）

`acte.js:5687`。全脚本所有 DOM 任务汇入**一个**调度器，而不是每个子系统各写一套 debounce：

```js
function requestUpdate() {
  if (scheduleTimer) return;                              // 跨 setTimeout/rAF 的统一互斥锁
  const elapsed = performance.now() - lastUpdateTime;
  if (elapsed >= THROTTLE_INTERVAL) {
    scheduleTimer = window.requestAnimationFrame(runScheduledUpdate);
  } else {
    scheduleTimer = window.setTimeout(() => {            // 补差，保证两次执行恒定间隔 ≥80ms
      scheduleTimer = window.requestAnimationFrame(runScheduledUpdate);
    }, THROTTLE_INTERVAL - elapsed);
  }
}
```

执行体把全部工作串成一次事务（`acte.js:5664`）：`syncTurnIndex` → `syncCodeBlocks` → `updateHudDashboard` → `renderVirtualFileTray`。

**关键设计点**：`THROTTLE_INTERVAL - elapsed` 的补差，让间隔是**恒定 ≥80ms**，
而不是「每 80ms 窗口最多一次」的固定窗口节流——后者在持续负载下会周期性堆积。

> ⚠️ 它每帧都执行 `new Set(previousTurns)`（`acte.js:5672`），长会话下是 O(n) 分配。
> 抄的时候只在 `dirtyTurns.size > 0` 时构造。

### 2.2 自变更守卫（必须抄，是正确性问题不是性能问题）

`acte.js:1038`：

```js
function withSelfMutation(task) {
  selfMutationDepth++;
  try { return task(); }
  finally { selfMutationDepth--; }        // ← 用 finally 而非 catch，异常时也能回退
}
```

配合观察器消费（`acte.js:5723`）：

```js
observer = new MutationObserver((records) => {
  if (selfMutationDepth > 0) return;     // 自己改的 DOM 不回灌，否则死循环
  if (collectMutationTargets(records)) requestUpdate();
});
```

**这是它全篇最重要的 5 行。** 任何「在 MutationObserver 里写 DOM」的脚本，
没有这层守卫必然自触发死循环。

### 2.3 事件分类：结构性变更 vs 局部脏标记

`acte.js:5522`。避免「每次 token 推送触发全量重扫」的核心：

- `attributes` 且是 `class`/`id`/marker 属性 → `structuralChange = true`（全量重建索引）
- `attributes` 但**无关属性** → 直接 `continue` 忽略
- `childList`/`characterData` → 沿 `parentElement` 上溯找到所属 turn，只把那条标脏

配套 `attributeFilter` 白名单（`acte.js:5728`）把属性回调量砍掉一个数量级。

### 2.4 增量重建：脏集合 vs 全量

`acte.js:1792`：

```js
const structuralChange = forceFull || turns.length !== previousTurns.length ||
  turns.some((turnEl, i) => turnEl !== previousTurns[i]);   // 引用相等，O(n) 但极廉价
if (structuralChange) { /* 全量重建索引 */ }
else { for (const el of dirtyTurns) { turnIndex.get(el).text = extractTurnText(el); } }
```

### 2.5 `content-visibility` 脱水（解决长对话的标准答案）

`acte.js:3605`：

```css
.ai-turbo-dehydrated {
  content-visibility: hidden !important;
  contain: layout paint style !important;
  contain-intrinsic-size: auto var(--turbo-cached-h, 120px) !important;   /* 滚动条不跳 */
}
.ai-turbo-dehydrated * { pointer-events: none !important; }
```

配套：用 CSS 变量 `--turbo-cached-h` 记住真实高度（`acte.js:1861`），
只脱水靠前的消息（`index < turns.length - keepTurns`，保留最近 8 条），点击搜索结果可复活单条。

> **我们要用 `auto` 而不是 `hidden`**：它用 `hidden` 是因为要极致省渲染；
> 但我们的会话内容要能 Ctrl+F 搜索，`hidden` 会让文字不可搜索。
> `auto` 保留可搜索性，由浏览器自行决定是否跳过渲染，对我们更合适。

### 2.6 流式静默期模型

`acte.js:2012`，`STREAMING_IDLE_DELAY = 1500`。三层防护：

1. 流式中 → **只更新轻量徽标**（「● 正在输出...」），不做昂贵计算
2. 自续期定时器检测流式结束 → 才跑 `updateCodeMeta`
3. 静止后若已渲染过 → **完全短路 return**

> ⚠️ 它用 `clearTimeout`/`setTimeout` 自续期做流式检测，且 1500ms 是无依据的魔法数字。
> 我们的 SSE **天然有 token 到达时间戳**，直接比对时间戳即可，不必起定时器。

### 2.7 不 clone DOM 的文本提取

`acte.js:1097`，手写 TreeWalker。两个精妙点：

- **代码块用私有区 token 占位再回填**（`acte.js:1139`），避免代码内容被后续正则误伤
- **脱水态仍可提取**——因为只加 CSS 不删节点

---

## 三、结合本仓库的实测评估（数据优先）

我先做了基准测试，**结果推翻了一部分直觉**——以下都是实测数字，不是猜测。

### 3.1 我们的现状

| 项 | 数量 | 说明 |
|---|---|---|
| `requestAnimationFrame` | 3 | **已有流式 rAF 节流**（v1.11.0 做的） |
| `requestIdleCallback` | 0 | 缺 |
| `IntersectionObserver` | 0 | 缺 |
| `DocumentFragment` | 0 | 缺 |
| `content-visibility` | 0 | 缺 |
| `ResizeObserver` | 0 | 缺 |
| `attachShadow` | 0 | 缺 |
| `MutationObserver` | 1 | 仅用于侧边栏被移除后自愈 |

### 3.2 实测：`renderMarkdown` **不是**瓶颈

```
长度   2000: 0.340ms/次
长度   8000: 1.080ms/次
长度  20000: 1.660ms/次
长度  60000: 1.480ms/次
```

Markdown 渲染本身约 **1~1.7ms**，完全在 16.7ms 帧预算内。

> **所以「优化 renderMarkdown」这类建议对我们是伪优化，不值得做。**

### 3.3 真正的瓶颈是 `innerHTML` 全量重建

我们有两处全量重建：

**A. 流式气泡**（`steam-ai-agent.user.js:6459`）——每帧都重建：

```js
aiMsgEl.innerHTML = buildAiBadgeHtml() + toolsHtml + bodyHtml;
```

其中 `bodyHtml = renderMarkdown(cleanText)` 是**累积全文**重渲。
流式后期单条消息 HTML 可达 9KB，每帧浏览器都要 parse + 重建这整块。
**注意**：`toolsHtml` 里的工具卡片在流式期间**内容不变却每帧重建**——这是纯浪费。

**B. 历史消息全量渲染**（`steam-ai-agent.user.js:6347` `renderMessages()`）：

```js
messagesEl.innerHTML = conv.messages.map(...).join('');   // 全部历史一次性 innerHTML
```

结合 `CONFIG.MAX_MESSAGES_PER_CONV = 200`，且每条工具卡已截断到 4000 字符（`formatToolChipDetail:4950`）：

| 消息数 | 单次 innerHTML 体积 |
|---|---|
| 50 条 | 0.53 MB |
| 100 条 | 1.07 MB |
| 200 条 | **2.13 MB** |

**切换会话 / 重新渲染历史时，一次性 parse 2.13MB HTML。** 这才是需要治理的点。

---

## 四、可落地项（按性价比排序）

### ⭐ P0-1：`content-visibility` 脱水历史消息

**问题**：200 条消息 2.13MB，切会话就全量 parse。
**做法**：给历史消息（保留最近 8 条）加 class，用 `content-visibility: auto` + `contain-intrinsic-size`。
**收益**：浏览器跳过屏外消息的渲染，长会话切换从「秒级卡顿」降到「无感」。
**改造量**：约 30 行（CSS + 高度记忆 + 高度缓存变量）。
**注意**：用 `auto` 不用 `hidden`，保留 Ctrl+F 可搜索。

### ⭐ P0-2：流式期间工具卡片不参与重建

**问题**：`paintAiBubble` 每帧重建 `toolsHtml`，但工具卡片在流式期内容不变。
**做法**：把工具卡片容器拆出来，流式期间只 `appendChild` 一次，后续帧只更新正文节点；
或者对 `toolsHtml` 做签名（`buildToolCallsHtml` 的输出串 + runningIndex）比对，相同则跳过。
**收益**：流式后期每帧少 parse 一大块，帧率直接改善。
**改造量**：约 20 行。

### ⭐ P1-1：`withSelfMutation` 自变更守卫

我们目前**没有** MutationObserver 驱动的渲染，所以还没踩坑。
但 P0-2 如果改成「增量更新 DOM」而不是「innerHTML 全量」，就会引入自变更风险。
**做法**：一旦引入增量 DOM 更新，必须同时加这个守卫（`finally` 不可省）。
**改造量**：10 行，作为 P0-2 的必要配套。

### ⭐ P1-2：几何签名去重（悬浮定位类）

若给工具结果加悬浮预览面板，`acte.js:3010` 的签名去重值得抄：

```js
const signature = [left, bottom, width, height].map(v => Math.round(v * 10) / 10).join('|');
if (signature === lastSignature && isPositioned) return;   // 几何没变就不写样式
```

> ⚠️ 它只挡住了「写」没挡住「读」（`getBoundingClientRect()` 仍会强制布局）。
> 我们应配合 `ResizeObserver` 监听锚点尺寸变化。

### ⭐ P2-1：`DocumentFragment` 批量渲染

`renderMessages()` 200 条消息时，用 Fragment 一次性插入，避免 200 次 reflow。
**改造量**：约 15 行。注意它连 `el()` 助手都没接 Fragment，是它自己可以改进的点。

### P2-2：分区注释规范

它 5879 行**零分区**，注释形如 `// 修复问题(2)：…`——这是维护性灾难的证据。
我们的 7088 行虽也缺统一分区，但已有 `// =====  工具注册表  =====` 风格。
**建议**：把新增的渲染层治理代码按 `① 常量 ② DOM 工具 ③ 渲染层 ④ 调度器` 分区，别再加散落代码。

---

## 五、明确不要抄的部分

| 它的做法 | 为什么不要抄 |
|---|---|
| `PLATFORMS` 692 行 selector 配置 | 我们是**单宿主自有侧边栏**，样式全可控，根本不需要跨站适配层 |
| 满屏 `!important` 对抗宿主样式 | 那是宿主不可控的产物；我们自己的区域不需要 |
| `content-visibility: hidden` | 会让消息**不可搜索**，我们要保留 Ctrl+F |
| `max-height` 过渡做展开动画 | `max-height: none` 不可过渡，展开时是跳变不是动画 |
| 每次 `new TreeWalker` 全量找 token | SPA 重绘后重扫；应该用 `WeakMap` 记住节点引用 |
| `setTimeout` 自续期检测流式结束 | 我们 SSE 天然有时间戳，直接比对，不需要定时器 |
| 5879 行零分区 + 「修复问题(2)」式注释 | 反面教材 |

---

## 六、对其他插件的价值

| 插件 | 借鉴点 |
|---|---|
| **SGLV**（4.1 万行） | 它的游戏库橱窗也是长列表 + 大量封面图，适用 P0-1 的 `content-visibility` 脱水；另可用 P2-1 的 Fragment 批量插入卡片 |
| **SME**（市场订单簿） | 订单簿/价格历史是高频刷新的长列表，`ResizeObserver` 替代轮询测高度对它价值最大（我们目前 0 使用） |
| **SFD**（好友管理） | 逐好友游戏库是 MB 级，长列表同样适用脱水 |

---

## 七、实施结果（v1.13.0，已完成）

P0-1 与 P0-2 已落地，**均以真实浏览器（Playwright/Chromium）实测数据验收**，非估算。

| 项 | 实测数据 |
|---|---|
| P0-1 脱水 | 200 条消息 / 2.13MB 场景，布局 **37ms → 4.1ms，改善 88.9%** |
| P0-2 工具去重 | 流式 180 帧（2 个 4KB 工具卡不变），**91.3ms → 15.1ms，改善 83.5%** |
| 回归 | agent-runtime 100 + bridge-writers 20 + bridge-contract 15 + render-perf 13 = **148 全绿** |

### 实现要点

**P0-1 脱水**（`applyMessageDehydration` / `clearMessageDehydration` / `hydrateMessagesInView`）
- CSS：`.sa-msg[data-dehydrated="1"] { content-visibility: auto; contain-intrinsic-size: auto var(--sa-h, 120px); }`
- 阈值：`DEHYDRATE_KEEP_RECENT=8` / `DEHYDRATE_MIN_MESSAGES=12`（短会话不启用）
- **高度记忆防塌陷**：已脱水元素绝不重复测量 `offsetHeight`（否则量到 intrinsic 兜底值，
  高度会越改越小——这是 `content-visibility` 的经典陷阱，已加幂等测试守护）
- 读写分离：先批量读高、再批量写属性，避免强制同步布局
- 滚动时（rAF 节流）更新视口内消息的真实高度
- 挂载点：`renderMessages()` 与 `appendMessageEl()` 之后

**P0-2 工具区去重**
- 气泡拆为 `badge / toolsEl / bodyEl` 三个常驻节点
- `toolSigOf(calls, runningIndex)` 只取「影响渲染」的字段（数量/运行态/耗时/结果就绪），
  避免为判重而每帧跑一遍含 SVG 构造的 `buildToolCallsHtml`
- 终态（成功/中断/错误）也写回常驻节点，保证流式态与终态 DOM 结构一致

### 实施中发现并规避的坑

1. **徽章溢出被裁剪的疑虑**——`.sa-msg-ai-badge` 是 `position:absolute; top:-10px`，
   理论上会被 paint containment 裁剪。**实测像素级对比（plain vs content-visibility:auto
   截图字节完全相同）确认未被裁剪**：containment 只在元素真正被跳过时生效，
   屏内元素照常渲染。故 CSS 中刻意不加 `contain`。
2. **测试 mock 的 dataset 语义**——自建 mock 若不把 `data-dehydrated` ↔ `dehydrated`
   互映，会产生假失败。`render-perf.test.js` 用 Proxy 复刻真 DOM 语义。
3. **终态 innerHTML 会 detach 常驻节点**——若终态仍用 `aiMsgEl.innerHTML = ...`，
   会把 `toolsEl/bodyEl` 从树上摘掉，导致结构不一致与高度测量失效。已全部改写。

### 未采纳（本仓库不需要）

如 §五 所列：平台适配层、满屏 `!important`、`content-visibility: hidden`、
`setTimeout` 测流式结束、TreeWalker 全量扫节点。
另外 `IntersectionObserver` / `requestIdleCallback` / `DocumentFragment` 本次也未引入——
P0 两项已覆盖主要瓶颈，其余留待有实测瓶颈时再加，避免无收益的复杂度。

---

## 八、外溢适配：SGLV 与 SME（同套方案，但结论与预期不同）

把同一套方案适配到另两个插件时，**实测数据推翻了我原先"直接套用"的判断**。

### 8.1 我原先的两个假设都是错的

| 我先前的说法 | 实测结论 |
|---|---|
| 「SME 的 ResizeObserver 用了 0 次，应该有 setInterval 测高度可替换」 | **前提对、结论错**。SME 全文件 `offsetHeight`/`clientHeight`/`scrollHeight`/`getBoundingClientRect` 均为 **0 匹配**；6 处 `setInterval` 全是状态/网络/时钟驱动。**没有可替换的对象**，此项直接放弃 |
| 「SGLV 和 SME 同样适合加 content-visibility」 | **部分成立**。SGLV 值得（省 16.4ms），SME 收益有限（仅省 7ms，不到一帧预算） |

### 8.2 实测数据决定优先级

| 改动 | 场景 | 基线 → 改后 | 判断 |
|---|---|---|---|
| **SME 滑杆尾沿节流** | 拖动 5→200 档（约 40 次 input） | **301.8ms → 11.4ms，省 290ms** | ✅ 最高优先级 |
| SGLV 条目脱水 | 48 张卡片布局 | 17.5ms → 1.1ms，省 16.4ms | ✅ 值得（超一帧预算） |
| SME 订单行脱水 | 400 行布局 | 10.3ms → 3.3ms，省 7.0ms | ⚠️ 边际，顺手做 |

> **关键教训**：SME 真正的瓶颈根本不是渲染，而是**档数滑杆的 input 事件无节流**——
> 每个事件都重建最多 400 行订单簿**并同步写一次 localStorage**。
> 如果只按"渲染性能治理"的思路去做，会完全错过这个 40 倍于脱水收益的问题。
> **先测再改，不要先定方案。**

### 8.3 实际改动

**SGLV 2.31.5 → 2.31.6（纯 CSS，零 JS 风险）**
- 三种视图（card/cover/list）条目加 `content-visibility:auto`，作用域限定 `.sglv-content`
- **不写任何 JS 测高**：靠 `contain-intrinsic-size` 的 `auto` 前缀让浏览器自行记忆真实高度，
  从根上避开了"重复测量导致高度越改越小"的陷阱，且面板 resize 改变列宽时能自动重学
- 刻意不加 `contain`：条目内有 `position:absolute` 浮层（徽章/时长角标/斜切带）
- **风险实测**：`_gsScrollToAppid` 的 `scrollIntoView` + `boxShadow` 高亮、
  浮层裁剪、Ctrl+F 可搜索、滚动条稳定性 —— 5 项全部通过

**SME 1.6.8 → 1.6.9**
- 新增通用 `debounce(fn, delay)`（原先全脚本无任何通用节流工具）
- 滑杆接入：档位文本即时反馈（跟手），重绘与持久化合并到停手后一次；
  回调内加 `listWrap.isConnected` 守卫（防止刷新重建后写进脱离文档的 DOM）
- 订单行脱水，作用域限定 `.sme-order-section`，
  **绝不触碰 `.sme-mh-table`**（表格元素规范禁用 content-visibility，且其 `th` 用 `position:sticky`）
- **风险实测**：行高真实值、色条未被裁剪、`z-index` 层级、文本可读 —— 4 项全部通过

### 8.4 新增回归测试

`steam-market-enhancer/test/test-v1.6.9-perf.js`（22 项）—— 用假时钟验证节流语义
（拖动中不执行 / 停手后只一次 / 取最终值 / cancel 可取消 / this 透传），
并断言 CSS 未波及 sticky 表格。

> 写这个测试时踩了两个**测试自身的 bug**（不是代码 bug）：
> ① `this` 透传用例没真正调用返回的 wrapper，等于什么都没测；
> ② 断言"未对 mh-table 施加 content-visibility"时被**我自己写的注释文字**命中。
> 修正：剥掉注释再断言。


