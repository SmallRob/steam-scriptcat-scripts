# 卡牌交易增强 · 设计文档

> 2026-11-18 · 主体落在 `steam-badges-card-view`（数据+撮合层），`steam-market-enhancer` 提供价值层（市场参考价）。

## 0. 结论与边界

| 层 | 归属 | 内容 |
|---|---|---|
| 卡牌事实层 | 徽章增强 | 交易卡库存、classid/assetid/market_hash_name、foil 判定、三态/溢出、1:1 配平、报价链接 |
| 撮合层 | 徽章增强 | 好友双向互补匹配 + **手动指定交易对手** + **对手池（可开关）** |
| 执行层 | 徽章增强 | 报价页：卡牌明细、1:1 校验、缺卡提示、托管期提示 |
| 价值层 | 市场增强 | 报价页卡牌市场参考价与差额（`{ok:...}` 事件总线协作） |

**SSA 铁律**：只生成报价建议与链接，**绝不自动发送**（不调 `ToggleReady` / `ConfirmTradeOffer`）。
参考 STM userscript 与 ASF-STM，它们都有 AUTO_SEND 开关，本项目**不做**这个开关。

## 1. 为什么主体是徽章增强而不是市场增强

1. **数据全在徽章侧**：交易卡库存扫描、好友公开库存扫描、foil 判定、`balanceByType` 配平、报价 URL 生成
   （`buildTradeOfferUrl`，assetid 语义 `you[]=753/6/<assetid>`）四个环节都在徽章脚本作用域内。
2. **报价页是新页面加载**：徽章脚本的 `myInventory` 内存态在新标签页不存在，只能从 IDB 恢复
   （已有 `restoreInventoryFromCache`）。所以**报价页那一侧必须由徽章脚本自己跑**（扩 `@match`），
   否则跨脚本去读别人的 IDB key 属于硬耦合。
3. **市场脚本的价值层更适合复用**：它有成熟的报价页 UI 骨架（`updateTradeOfferSummary` 已在读
   `g_rgCurrentTradeStatus` + `UserYou`）、限流体系（全局窗口 62s/100 + 通道）与纯函数测试体系。

## 2. STM / ASF-STM 借鉴清单（已读源码 v1.19.1 / v4.4）

### 2.1 值得抄

| 项 | 来源 | 我们的落法 |
|---|---|---|
| 页面内零请求取 classid→assetid 映射 | STM `UserYou.rgContexts[753][6].inventory` → `BuildInventoryDisplayElements()` → `rgInventory` | 报价页需要时按需读，**不发库存请求**；读不到就降级提示 |
| 页面级 1:1 类型校验 | STM `cardTypes` 配对校验 + `failLater` 中止 | `sbcSummarizeTradeOffer` 纯函数：数量对等 + 普通/闪卡类型对等 |
| 缺卡中止并明确提示 | STM `ShowAlertDialog('Items missing')` | 报价页显示「缺 N 张」而不是静默少加 |
| 托管期提示 | STM `g_daysMyEscrow` / `g_daysTheirEscrow` | 报价页显示「对方有 N 天交易托管期」（好友未开手机验证 → 15 天） |
| `strTradeLastInventoryContext` cookie 技巧 | STM 报价页清空/恢复 | 仅在需要页面内自动填卡时用 |
| inventory 加载轮询 | STM `cLoadsInFlight===0` + `loadInventory(753,6)` | 同上，能力探测 + 超时降级 |
| ORDER 策略 | STM/ASF-STM `SORT`/`RANDOM`/`AS_IS` | 已有 `balanceByType(order)`；**注意口径差异**：STM 按 assetid 降序，我们按 classid 降序 |

### 2.2 不抄

- **AUTO_SEND**（`ToggleReady(true)` + `CTradeOfferStateManager.ConfirmTradeOffer()`）——违反 SSA。
- **checkEscrow 上报给 STM**（把对方托管状态发给第三方）——本地撮合不需要，且涉隐私。
- **classid 语义整套**——STM 的 URL 带 classid（服务端不知道你手里哪一张），靠脚本去库存挑一张 + ORDER 策略。
  我们自己扫库存，**assetid 与 market_hash_name 都有** → 可以跳过这层。
- **ASF-STM v4.4 抓 bot 徽章页 HTML** 的老路（分页 badges 页解析）——ASF-STM Enhancement v6.0.0.12 已改用
  直接抓库存 JSON，快 8900%。我们走库存 JSON 路线。

### 2.3 关键口径差异（我们比它们强的地方）

- **ASF-STM 用 `market_hash_name` 匹配，STM 用 `classid`**：classid 是「同款所有副本」，market_hash_name 才是
  「这张卡的种类标识」。我们两者都有 → 用 market_hash_name 做匹配键，classid 只做辅助。
- **ASF-STM v4.4 完全忽略闪卡**（源码注释 `ignore foil badges completely for now. TODO: match foils too`）
  → 我们有 foil 分组配平，不要重蹈。

## 3. 报价页增强（徽章脚本 v1.18.0）

### 3.1 数据源与降级

| 数据 | 来源 | 读不到时 |
|---|---|---|
| 报价内容 | `unsafeWindow.g_rgCurrentTradeStatus` → `me.assets` / `them.assets`（`{appid,contextid,assetid}`） | 显示「无法读取报价内容（Steam 页面结构可能已变）」，不假装成功 |
| 资产明细 | `unsafeWindow.UserYou/UserThem.findAsset(appid,contextid,assetid)` → `name`/`market_hash_name`/`type` | 同上 |
| 托管期 | `unsafeWindow.g_daysMyEscrow` / `g_daysTheirEscrow` | 不显示该行（不是错误） |
| 我的库存 | IDB `restoreInventoryFromCache()` | 提示「需先扫描我的卡牌」 |

### 3.2 功能

1. **卡牌明细**：把报价里双方资产分成「交易卡 / 其他物品」；交易卡显示卡名（`appid-卡名`）、普通/闪卡、数量、归属方。
2. **1:1 校验**：数量对等 + 普通↔普通 / 闪卡↔闪卡 类型对等；不成立时明确指出差在哪。
3. **缺卡提示**：对方有的卡我还缺 / 我有富余的卡对方缺 → 给出可换建议。
4. **托管期提示**：双方各自的交易托管天数。
5. **市场参考价**：见 §5（市场增强协作，无价格时显示「—」，不猜）。

### 3.3 URL 预填：两条路径都要

- **路径 A（零脆弱性，优先）**：我们生成的 `you[]=753/6/<assetid>` 链接若被 Steam 原生预填，报价页直接就有内容。
  **这条必须在实机验证一次**（本次环境无 Steam 登录态，验不了）。
- **路径 B（STM 式，兜底）**：路径 A 不成立时才启用 —— 页面内按 `market_hash_name` 找资产 →
  `unsafeWindow.MoveItemToTrade(element)`。必须**能力探测 + 超时降级**（拿不到就提示「请手动选择物品」）。

## 4. 手动指定交易对手（核心新增）

### 4.1 现状缺口

- 「可换」列只对**扫描到互补卡**的好友可点（`tradeBySid` 命中才有 `data-trade-sid`），想主动找某人换却没互补时**点不动**。
- 整个好友榜依赖 Steam Web API Key（`ISteamUser/GetFriendList/v1`），**没配 Key = 换卡功能整体不可用**。
  手动发起其实不需要好友列表 → 这条路反而更轻。

### 4.2 落法

- 新入口（好友榜旁 + 菜单命令）：输入 **steamID64 / 交易链接 / 个人主页 URL** 任一 → 解析出 steamID64 与 accountid。
- 拉对方公开库存 `/inventory/<steamId64>/753/6` → `parseInventoryCards` → 与我的库存配平 → 出报价弹窗。
- 对方库存私密 → **如实提示**「对方库存不可见，无法自动配平」，并给「手动添加物品」的引导。
- 好友榜「可换」列对**所有**好友可点：无互补时进入「手动配平」（我多余的卡 × 对方有的、我缺的卡）。

### 4.3 ★ 配对算法修正（`sbcMatchTradePairs`）

现有 `matchFriendCards` 是「双向各给多余的」：对方 `count >= minSpare(2)` 才算可取 → **对方只有 1 张卡时换不成**。

但真实 1:1 换卡语义是：

- 我给 A：`count_me(A) >= 2`（我送出的必须是**富余**）且 `count_them(A) == 0`（对方缺 A → 对方净增）
- 我得 B：`count_them(B) >= 1`（对方**至少有 1 张**可给）且 `count_me(B) == 0`（我缺 B）

这样对方数量上净变化为 0（-B +A），双方都不亏，而对方只有 1 张也能换。
**放宽对方侧阈值到 1 是好友命中率提升的主要来源**。旧函数保留（语义不同，已被别处依赖），新增函数并行。

## 5. 市场参考价（市场增强 v2.8.0 协作）

- 徽章脚本报价页 → `document.dispatchEvent(new CustomEvent('sme:request-card-price', {detail: JSON.stringify({ok:true, hashNames:[...]})}))`
- 市场增强监听 → 逐个取 `priceoverview`（**走限流通道**，`smeChMarketOverview`，600ms 间隔）→ 回
  `sme:card-price` `{ok:true, prices:{hashName:{cents,currency}}}`。
- 市场脚本不在场 / 超时 → 显示「—」（unknown ≠ 0，绝不猜价）。
- 报价页展示：我方卡价值合计、对方卡价值合计、差额。

## 6. 对手池（ASF bot）——利弊分析与可砍方案

### 6.1 数据源（已核实）

- 列表端点：`GET https://asf.justarchi.net/Api/Listing/Bots`（ASF-STM 用它，UA `ASF-STM/<ver>`）
- ⚠️ **必须照抄的坑**：返回的 JSON 里 `SteamID` 是**不带引号的数字**（超出 JS 安全整数），
  `JSON.parse` 会丢精度。ASF-STM 的修法：先正则 `/("SteamID":)(\d+)/g` → `"$1"$2"` 再 parse。
- 列表响应 `{Success:bool, Result:[{SteamID, MatchEverything, TotalItemsCount, ...}], Message?}`；
  `Success:false` 时只有 `Message`。
- 缓存：列表变化慢，我们缓存 30 分钟（ASF-STM 缓存 5 分钟）。

### 6.2 扫描策略（不重蹈 ASF-STM 的覆辙）

- **不抓 bot 徽章页 HTML**（ASF-STM v4.4 的老路，8900% 慢）→ **直接抓 bot 库存 JSON**
  `/inventory/<botid>/753/6`，游标分页 2000/页 + 1.5s 间隔（ASF STM Enhancement v6 的路线）。
- **限量**：bot 列表可能有几千个，**不能全扫**。按 bot 列表统计排序（TotalItemsCount 降序 / MatchEverything 优先），
  默认最多扫 N 个（N 可配，默认 50），**可中止**。
- **只关心缺口**：先用我们的三态/缺卡数据算出「我还缺哪些卡」，扫描时只关心这些卡的 key。
- **缓存**：bot 库存变化慢 → 缓存 30~60 分钟，避免重复扫。
- **限流**：串行 + 1.5s + 429 退避（复用 INV_429_BACKOFF）+ 可中止。
- **flash/foil**：bot 号的 foil 少，按 type 分组配平照常（foil 不与 normal 互配）。

### 6.3 利

1. **补齐徽章的主用例回来了** —— 这是本项目最初的存在理由（缺卡能补）。
2. **命中率从「偶尔」变「高」** —— bot 库存是按卡套堆的（几十张重复卡），任何一张重复卡几乎必然有人缺。
3. **不用求人** —— bot 是机器，不存在社交成本与被无视。

### 6.4 弊（必须让用户知道）

1. **依赖第三方服务** —— `asf.justarchi.net` 挂了/下线就废；必须能优雅降级（按钮灰掉 + 说明）。
2. **bot 库存是缓存的** —— 可能过时：对方已把卡换走 → 报价页才发现「卡片不可用」。
3. **⚠️ 真实账号风险**：ASF-STM 作者明确警告 —— *与超大库存的 bot 交易可能被 Steam 临时封禁
   （temporary inventory ban）*；匹配过程安全，**实际发起交易**受影响。
   → UI 必须显著提示这一点，且**绝不自动发送**。
4. **请求量大** —— 几千 bot × 库存 → 必须限量 + 缓存 + 可中止，否则必被限流。
5. **体验与好友换卡不同** —— bot 是纯套利，1:1 严格、无法协商。

### 6.5 可砍方案（效果不及预期就砍）

- 做成**独立子模块 + 独立开关（默认关闭）**，与换卡主流程解耦：
  关闭开关 → 零请求、零 UI、零影响；砍掉 = 删模块 + 删开关。
- 不进主菜单、不进设置页首屏，只在「换卡」面板里放一个「对手池（实验）」折叠区。
- 验收线（达不到就砍）：实测命中率 ≥ 好友模式的 3 倍，且扫描 50 个 bot 的总耗时 ≤ 3 分钟、0 次 429。

## 7. 实施顺序与门禁

| 阶段 | 内容 | 版本 |
|---|---|---|
| Phase 1 | 报价页增强 + 手动发起 + 配对算法修正 + 好友榜全员可点 | 徽章 v1.18.0 |
| Phase 2 | 报价页市场参考价与差额 | 市场 v2.8.0 |
| Phase 3 | 对手池（默认关，带验收线） | 徽章 v1.18.0 |
| **Phase 5** | **报价页「按方案加卡」+ token 贯通 + 口径统一 + 逐件可交易性** | **徽章 v1.21.0** ✅ |

门禁：徽章 `node --test test/*.test.js`；市场 `node test/run-all.js`；
每个新增守卫必须做**变异验证**（注入违规确认变红），接线断言用**函数体切片**而非全文子串匹配。

---

## 8. Phase 5（v1.21.0）：把「交易功能弱」这条主线补齐

> 背景：2026-11-19 对 GitHub 生态做了一轮实测调研（ASF-STM v4.4 / ASF-STM-Enhancement v6 /
> STM-UserScript v1.19.1 / ASF `CardsFarmer.cs`），并对 17.5k 行主脚本做了一次只读缺陷审计。
> 结论：**「交易功能弱」不是 UI 问题，是报价链接根本没把卡加进去**。

### 8.1 核心发现：URL 预填路线走不通，必须走页面内加卡

ASF-STM v4.4（44★，Apache-2.0）与它的上游 STM-UserScript（Tithen-Firion，MIT）
**都不用 `you[]`/`them[]` URL 参数预填**，而是在报价页内：

```
读 UserYou/UserThem → 等 rgContexts[753][6].inventory 就绪（cLoadsInFlight===0）
→ BuildInventoryDisplayElements() → MoveItemToTrade(element) 逐张加
→ 校验 #your_slots / #their_slots 数量对等
```

配套还有三样我们此前完全没有的东西：
`strTradeLastInventoryContext` cookie 的清空/恢复、`TradePageSelectInventory(UserYou, 753, '6')`、
缺卡/类型不符时的**明确中止**（`Items missing` / `Not 1:1 trade`）。

> ASF-STM 的 URL 里带的是 **classid 列表**（`you=cls1;cls2`）——它必须自己在页面里挑具体哪一张，
> 说明 **classid 形态无法原生预填**。assetid 形态是否预填无实机证据，
> 因此我们的落法**不依赖任何 URL 预填假设**。

### 8.2 落法

| 项 | 做法 |
|---|---|
| 方案传递 | 徽章页算出的配对 → `sbcBuildTradePlan`（双方 assetid + 类型）→ GM 存储 → 报价页读回 |
| 加卡执行 | `applyTradePlanInPage`：能力探测 → cookie 清空 → 轮询等库存 → `MoveItemToTrade` 逐张 250ms → 槽位计数校验 → 恢复 cookie |
| 触发方式 | **按钮触发**，不自动执行（绝不给人意外加东西） |
| SSA | 只加物品，**绝不** `ToggleReady` / `ConfirmTradeOffer`；有守卫断言全文件 0 命中 |
| 降级 | 拿不到 `MoveItemToTrade` / 库存未就绪 / 类型对不上 → 如实提示，**不假装成功** |

### 8.3 本轮修掉的口径缺陷（均已实机无关地可验证）

| # | 缺陷 | 症状 |
|---|---|---|
| 1 | 报价页换卡建议键空间不交集 | 建议恒为任意配对，会推荐「我明明有的卡」 |
| 2 | 可变现用普通+闪卡混合均价 | 核心 KPI 系统性高估 |
| 3 | foil 判定三套口径 | 闪卡与普通卡混配平，1:1 校验结论可能完全错 |
| 4 | 报价链接丢 token | 陌生人（ASF bot）开不出报价页 |
| 5 | 无逐件可交易性 | 会选中交易冷却中的卡，报价必然失败 |
| 6 | 好友/手动库存不翻页 | 大库存好友的卡被静默截断 → 假结论 |
| 7 | 库存缓存不按账号分区 | 换账号后显示上一个账号的卡并据此配平 |
| 8 | 参考价请求节流条件写错 | 每 3 秒重发一次 |

### 8.4 还没做的（留给下一版）

- **N:N 配平**（当前仍是严格 1:1）
- **徽章页 `cardsRemaining == 0` 可能是页面说谎** → 需回查游戏页（参考 ASF `CardsFarmer.cs` 488–541）
- **卡套张数可信度**（`size < 5` 或卡列表长度 ≠ size → 徽章数据不可信，应剔除）
- **`sbcComputeCardGaps` 只算普通卡** → 闪卡缺口不可见（现已单列 `foilGapCards`，但对手池筛选还没用上）
- **徽章等级 0 的语义**（ASF：没合成过徽章就没有等级节点）
- **对手池实机验收**（阶段 4 仍未做：命中率 ≥ 好友模式 3 倍？扫 50 个 bot ≤ 3 分钟且 0 次 429？）
