# Steam 社区市场增强 · 竞品调研与迭代升级计划

> 对象：`steam-market-enhancer` v1.9.2（`steam-market-enhancer.user.js`，15,437 行 / 795,942 字节）
> 日期：2026-11-01
> 方法：代码通读 + **一线实测**（对 steamcommunity.com 真实发请求，记录 HTTP 状态码与响应体）+ 竞品与社区需求调研
> 证据分级：🟢 本人实测核实 · 🟡 检索/第三方来源 · 🔵 推断

---

## 0. 结论摘要

**一句话**：插件的护城河在「交易记录分析 + 订单深度 + 跨平台比价 + 池子行情」，不在「挂单增强」（那是最烂大街的地带）；但当前这 4 个护城河里，有 **3 个因为 Steam 市场页面改版而已经静默失效或正在展示错误数据**，必须先止血，再谈扩功能。

### 本次调研最关键的 5 个发现（均为一线实测）

| # | 发现 | 影响面 | 证据 |
|---|---|---|---|
| **F1** | 新版市场页是**同款家族聚合页**，一次 SSR 里同时存在 3 个不同磨损变体的数据（URL 变体 / fallback bucket / listings 变体各不相同） | 订单深度可能展示**错误变体**的盘 → 超价/低价检测与定价建议全部失真 | 🟢 实测 |
| **F2** | `market_item_search` 分页解析用的标记 `window.SSR.renderContext=JSON.parse("` 在当前页面**出现次数为 0** | 「我的挂单市场顺序跟踪」**分页全废**，1683 条挂单只能看到前 20 条 → 排名错 | 🟢 实测 |
| **F3** | 全站已无 `item_nameid`（`Market_LoadOrderSpread` / `g_item_nameid` / `item_nameid` 在 730 与 753 页面均为 0） | 补充包制作器卡牌均价、宝石袋价、我的挂单 item_nameid、库存页订单簿**四条链路全断** | 🟢 实测 |
| **F4** | 新版页不再有 `g_rgWalletInfo` / `v_currencyformat` / `GetCurrencyCode` / `g_strCountryCode` / `g_strLanguage` | `getWalletInfo()` 退回**硬编码 USD 默认值** → CNY 用户在新版页上的税后到手价**按美元口径算** | 🟢 实测 |
| **F5** | SSR 里 `market/pricehistory` 是**更丰富的新格式**：`{time, price_median, purchases}`，单页 **4,995 个点、覆盖同款全部 12 个变体**，零请求 | 价格历史可升级为「中位价 + 成交量」双轴，一次页面加载覆盖全家桶 | 🟢 实测 |

### 建议的行动顺序

1. **先做 P0 止血**（Sprint 0，约 1 周）：修 F1/F2/F3/F4 + 货币表对齐。这是"修 bug"，不是"加功能"。
2. **再做 P1 数据地基**（Sprint 1–2）：把 SSR 当一等数据源（`valve-ssr-data` 统一解析层），订单深度做**变体感知**，价格历史接 SSR 中位价+成交量。
3. **再做 P2 需求补齐**（Sprint 3–4）：求购单（买盘）视图、价格提醒、全库存估值与浮盈浮亏。
4. **P3 才考虑**架构拆分与对外数据能力（data-hub / AI Agent）。

---

## 1. 插件现状体检（代码级）

### 1.1 架构地图（按代码量）

主文件 15,437 行 / 796 KB，单 IIFE，834 行 CSS 内联在 JS 里。

| 区块 | 行数 | 备注 |
|---|---|---|
| CSS 样式 | 838 | 内联字符串，无外部样式表 |
| **市场交易记录汇总与导出** | **2,944** | 最大模块，数据源 `market/myhistory/render/`（🟢 实测仍 200 可用） |
| 库存页 | 1,144 | |
| 补充包制作器页面 | 1,127 | |
| 我的池子行情 | 1,124 | 含 269 行**纯计算层**（L12218–12487），是全仓最佳实践 |
| 我的挂单市场顺序跟踪 | 876 | |
| 我的挂单增强 | 760 | |
| 渲染：设置 | 404 | |
| 汇率换算 | 397 | |
| 参考货币价格注入 | 391 | |
| 统一请求层 `smeRequest` | 297 | **仅此一处裸 `fetch`**，收敛得很干净 |
| 缓存管理 | 231 | 4 MB LRU |
| 重新上架 | 231 | |
| 渲染：订单深度 | 246 | |
| 跨平台挂刀比价 | 471 | v1.9.0，熔断/退避设计完整 |

测试：`test/` 6 个文件 2,661 行（占主文件 17%），全是独立 `node` 脚本。

### 1.2 已经做对的地方（不要在重构中弄丢）

1. **请求层彻底收敛**——全文件仅 `smeRequest`（L2277）一处 `await fetch(`，统一超时 / 错误码分类 / 429 退避。🟢 已 grep 确认。
2. **限流调度器统一**（L1653 `SmeRateChannel`）——库存/MR/比价多通道共用一个全局窗口（62s / 100 次），避免多模块并发击穿 Steam 会话配额。
3. **纯计算层隔离**——v1.7.0 池子模块显式声明「勿在此引入 DOM / GM 依赖」，可离线单测。这是全仓最值得推广的模式。
4. **缓存工程化**——4 MB LRU + in-flight 去重 + 配额超限按 LRU 逐条淘汰（v1.9.1 修过"大小判断写反"的 bug）。
5. **断点续传**——交易记录模块限流不抛错，保住已抓数据 + 存断点 + 指数退避带抖动。
6. **跨平台比价的熔断设计**——平台级 30 min 熔断 + 单物品退避 + `RATIO_CIRCUIT_MS`，比多数第三方脚本严谨。
7. **手写 SVG 图表**——无第三方图表库，体积与离线可用性好。
8. **XSS 防护 + 自建对话框**——`escapeHtml` 统一出口。

### 1.3 结构性工程问题（不阻塞功能，但决定长期成本）

| ID | 问题 | 证据 | 建议 |
|---|---|---|---|
| **S-1** | 单文件 15,437 行，无模块边界，最大模块近 3,000 行 | 统计见 §1.1 | 按 v1.7.0 纯计算层模式拆 `lib/`，纯函数层可单测，DOM/GM 层薄封装 |
| **S-2** | 存储双轨无迁移：设置用 `GM_getValue`、缓存用 `localStorage`、池子/比价又用 GM、补充包又用 `localStorage` | L1397 / L1489 / L12501 / `sme_booster_config` | 统一到 IndexedDB（同仓 SGLV 已完成此迁移，属架构代差）；加 `schemaVersion` + 迁移函数 |
| **S-3** | GM 侧存储无容量管理：`sme_pool_series_v1`（300 物品 × 180 天）可能撑爆配额 | L12501–12504；对比 `cache` 有 LRU | 给 GM 存储加容量守卫与降级（写失败降级到内存 + 告警） |
| **S-4** | 无 CI、无统一 test runner、无 `package.json` | 仓库无 `.github/workflows`；`test/` 全是裸 node 脚本 | 加 `npm test` 聚合 + CI 跑现有 6 个测试 + 守卫脚本 |
| **S-5** | 缺 DOM 级测试与端点契约测试 | 现有测试只做静态自检 + 纯计算 | 补：① 真实页面标记样本的 DOM 测试 ② SSR 解析回归 ③ 端点存活契约（见 §5） |
| **S-6** | `@description` 约 2,700 字，把 v1.6.9/v1.8.0/v1.9.2 实现细节写进元数据 | 文件头 L3/L6 | 元数据只留「一句话价值 + 3~5 条要点」，版本流水移入 README |

---

## 2. 竞品与市场需求调研

### 2.1 商业产品格局

> PH=价格历史 · OB=订单簿深度 · SO=求购单 · XPC=跨平台比价 · PF=持仓估值/盈亏 · AL=价格提醒 · AT=自动交易

| 产品 | 类型 | 地区 | PH | OB | SO | XPC | PF | AL | AT | 关键差异 |
|---|---|---|---|---|---|---|---|---|---|---|
| **Steam 官方市场** | 一方 | 全球 | ✅ 中位数（2026-05 新增成交量曲线） | ❌ 仅卖侧 | ⚠️ 仅聚合（"2260 人请求以 $11.59 或更低"） | ❌ | ❌ | ❌ | ❌ | 5%+10%=15% 费率 |
| **SteamDB** | 数据站 | 全球 | ✅ 仅商店价格 | ❌ | ❌ | ❌ | ⚠️ 游戏库 | ⚠️ 愿望单 | ❌ | **不跟踪社区市场物品**；2026-09 被 Nexus Mods 收购 |
| **BUFF163** | P2P | 🇨🇳 | ❌ 无公开 API | ❌ | ⚠️ 撮合 | ✅ 事实基准 | ❌ | ❌ | ❌ | 卖家费 2.5%；对境外用户实质关闭出入金 |
| **悠悠有品** | P2P + 租赁 | 🇨🇳 | ❌ | ❌ | ⚠️ | ✅ #2 基准 | ❌ | ❌ | ❌ | 卖家费 ~1%；**主动封抓取（会话失效 / IP 封）** |
| **CSFloat** | P2P | 全球 | ⚠️ 仅挂单 | ✅ 第三方采集 | ✅ Smart Buy Orders | ✅ FloatDB | ⚠️ | ❌ | ⚠️ 智能求购自动成交 | 卖家费 2%；float/图案/印花检索是护城河 |
| **Skinport** | Bot 托管 | 🇩🇪 | ⚠️ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | 卖家费 6–8% |
| **Tradeit** | Bot 即时换物 | 🇺🇸/🇩🇪 | ⚠️ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | 卖家费 5–10% |
| **DMarket** | P2P+Bot+加密 | 全球 | ✅ | ❌ | ✅ Target Buy | ✅ | ❌ | ❌ | ⚠️ | 卖家费 2% |
| **PriceCharting** | 收藏品估值 | 全球 | ✅ | ❌ | ❌ | ✅ | ✅ **成本/利润图** | ✅ 愿望单 | ❌ | 免费档即有收藏追踪与成本/利润图 |
| **marketdb.info** | 免费非商业库 | 全球 | ✅ **逐笔成交** | ⚠️ | ❌ | ✅ 库存估值 | ❌ | ❌ | 逐笔成交 + 洗售异常检测 + 社区市场内部汇率 |
| **SteamWebAPI / CSPriceAPI / cs2.sh** | 商业数据 API | 全球 | ✅ OHLC | ✅ cs2.sh 有 Buff/悠悠求购单簿 | ✅ | ✅ 14 个市场 | ✅ | ❌ | ❌ | 付费；SteamDB 明确"没有 API" |

**判读**：商业侧**已经没有"网页端市场分析"这个位置**了——要么是交易场所（费率高），要么是数据 API（要钱、要 key）。"**零成本、纯本地、在 Steam 页面内增强**"这一格仍然空着，这正是插件所在的生态位。

### 2.2 油猴 / 扩展格局

| 名称 | 规模 | 特色 | 插件相比缺什么 |
|---|---|---|---|
| **Steam Economy Enhancer**（最接近的油猴竞品） | GitHub 2,038★ / 200 fork | 超价检测、批量下架、自动重挂、**三种定价算法（含"最高求购价"）**、按物品类型价格阈值、手续费与货币取整模型、限流队列 | **最高求购价作为定价源**、按物品类型阈值、"一键全选超价"、总挂单金额（卖家/买家口径） |
| **Steam Inventory Helper (SIH)** | **Chrome 100 万用户** / 17,945 评分 / 4.9 | 库存估值、逐物品利润、跨市场比价、堆叠视图、**交易状态通知 + 可选快速接受**、全国家地区价 | **价格提醒/通知**、库存逐物品利润标注、float/印花维度 |
| **Steam Helper** | ~700 用户 | 库存估值、3D 查看器、**一次性价格提醒（浏览器通知）**、仅赠礼自动接受 | 价格提醒 |
| **Steam 令牌验证器** | — | 批量确认交易与市场（shared secret） | 批量令牌确认（独立脚本，插件应引导而非重复实现） |
| **Steam 市场货币换算与挂刀比例** | — | 与插件 #12/#15 **功能重叠**，实现方式（SSR 解析）也一致 | — |

**判读**：油猴生态里**没有第二个"市场分析型"脚本**。真正的大众替代品是 SIH（100 万用户），但它**完全没有市场簿、没有成交记录分析、没有补充包**。插件的独有区 = 订单深度 + 成交记录分析/导出 + 跨平台 + 池子行情 + 补充包制作器——**这正是需要优先修好的部分**。

### 2.3 需求综合（每条附来源与插件覆盖情况）

| # | 用户反复提出的诉求 | 插件覆盖 | 判定 |
|---|---|---|---|
| 1 | **看得见求购单（买盘）**：最高有人出多少钱买我的货 | 只有卖侧深度；求购侧只有 `itemordershistogram` 的买侧聚合，且该端点已不可达 | **Partial → 需重做** |
| 2 | **手续费透明 + 税后到手价 + 币种取整** | 有税后到手/CNY 到手；但 F4 导致新版页按 USD 口径算 | **Partial → 有 bug** |
| 3 | **持仓估值 + 未实现盈亏**（不只是"我关心的池子"） | 池子行情是自选指数；成交记录模块是**已实现**盈亏；**缺全库存成本基准浮盈浮亏** | Partial |
| 4 | **价格提醒 / 掉落通知** | **完全没有**（无 `GM_notification`、无告警模块） | **No** |
| 5 | **跨平台比价升级为"哪个市场卖更赚"** | 只有 BUFF/悠悠**最低卖价** + 挂刀比例；缺 Skinport/CSFloat、缺成交中位与扣费后净值 | Partial |
| 6 | **批量上架/下架摩擦**（一键挂卡、弹窗勾选、策略模板） | 有批量卖/自主定价/批量下架；缺"最低价-0.01 / 近 N 日均价"预设、缺弹窗自动勾选 | Partial |
| 7 | **全市场指数 / 大盘行情** | 无（社区市场无全市场 API，只能做"我的池子"） | No（结构性） |
| 8 | **交易冷却 / 锁定可视化**（2024-10 起 7 天不可再挂、2025-07 Trade Protection） | **完全没有**；批量卖可能把 7 天锁定物品放进去 | **No** |
| 9 | **价格历史带成交量**（官方 2026-05 图表已加） | 价格历史只有裸价格，无成交量轴 | Partial → SSR 可零成本补上 |
| 10 | **洗售 / 虚假低价识别** | 有"智能异常低价过滤"（按数量分级） | Partial |
| 11 | **全市场 API 缺失** | 结构性，Steam 官方 Web API 只有 4 个接口、无市场接口 | 不可解 |
| 12 | **AI 价格预测** | 无 | No（证据最弱，建议最后做或不做） |

---

## 3. Steam 平台与 API 现实（实测）

### 3.1 官方 API 没有市场接口

🟢 `steamcommunity.com/dev` 官方 Web API 文档仅列出 4 个接口：`ISteamNews` / `ISteamUserStats` / `ISteamUser` / `ITFItems_440`。**无任何社区市场接口**。

Steamworks 侧虽有 `ISteamEconomy`（`GetAssetPrices` / `GetMarketPrices` / `StartTrade` …），但：
- 那是**游戏内 Steam Inventory Service** 经济体接口，`GetAssetPrices` 返回**游戏内商店售价**，不是社区市场成交价；
- 要求发行商 API Key 且**必须服务端调用**（密钥不能进浏览器）。

→ 对本插件**基本无用**。结论：**社区市场分析只能靠 steamcommunity.com 上的非公开端点 + 页面 SSR**。

### 3.2 新版 React 市场页 SSR 数据地图 ★核心发现

实测 `https://steamcommunity.com/market/listings/730/AK-47 | Redline (Field-Tested)`（302 → `/market/listings/730/G1807209A023004`，4.33 MB HTML）：

**数据容器**：`<script id="valve-ssr-data">{JSON}</script>`，页面内联脚本读它后 `e.remove()`，并赋值：

```js
window.SSR = { loaderData: d.loaderData, clientAssets: d.clientAssets, renderContext: d.renderContext };
```

> ⚠️ **旧格式 `window.SSR.renderContext=JSON.parse("…")` 已不存在**（实测 count=0）。

**SSR 结构**：

| 位置 | 内容 |
|---|---|
| `Config` | `COUNTRY` / `LANGUAGE` / `WEBAPI_BASE_URL` / `PLATFORM` / `IN_CLIENT` … |
| `UserConfig` | `logged_in` / `steamid` / `accountid` / `country_code` |
| `loaderData` | **数组**（实测 4 项）；`loaderData[3]` = `{success, appid, buckets, initialSelectedBucketID, initialFallbackBucketID, listingQuery, initialSelectedListing, myOrders:{rgBuyOrders, rgSellOrders}, relevantAssetProperties, …}` |
| `renderContext.queryData` | **JSON 字符串**（需二次 parse）→ `{mutations, queries:[{queryKey, state:{data}}]}`，实测 **30 条 query** |

**queryData 里的市场相关 query（实测）**：

| queryKey | data 内容 | 实测量级 |
|---|---|---|
| `['market_item_search', {appid, strItemName:<slug>, filters, accessoryFilters, propertyFilters}]` | `pages[0]` = `{more, start, total_count, listings[20], facets[341]}`；每条 listing = `{listingid, unPrice, unFee, publisherFeeApp, publisherFeePct, eCurrency, strSubtotal, enhanced_appearances, description{classid,…}, bMine, unPricePerUnit, …}` | total_count **1682/1683** |
| `['market','description',730,'<variant>']` | `{appid, classid, instanceid, currency, icon_url, tradable, marketable, market_hash_name, market_tradable_restriction, market_marketable_restriction, tags, type, name, actions, …}` | 每变体 1 条，实测 **12 条** |
| `['market','pricehistory',730,'<variant>']` | **`{ecurrency, prices:[{time, price_median, purchases}]}`** ← **新格式** | 单条 **4,995 点**（回溯 2013） |
| `['market','orderbook',730,'<variant>']` | `{amtMaxBuyOrder, amtMinSellOrder, eCurrency, cBuyOrders, cSellOrders, rgCompactBuyOrders, rgCompactSellOrders}` | 实测 **卖侧 138 档 / 买侧 1,322 档**；`cBuyOrders=2579` / `cSellOrders=74` |
| `['market','app_facets',730]` | 品质/稀有度/磨损/类型/物品集等 facet | — |
| `['StoreItem','app_730','default_info' / 'include_assets']` | 商店元数据 | — |
| `['AssetPropertySchema',730,'english']` | 属性 schema | — |

**关键结论**：

1. **零请求即可拿到** 同款**全部 12 个变体**的：中位价 + 成交量历史、资产描述、完整订单簿（买侧 1,322 档）。
2. **一个页面里同时存在 3 个不同变体的数据**（见 F1）——`market/orderbook` 对应 `initialFallbackBucketID`（实测 Minimal Wear），`market_item_search.listings[].description.classid` 对应 buckets[0]（实测 Battle-Scarred），而 URL 302 自 Field-Tested。
3. `publisherFeePct` = **0.10**（按游戏的发行商费率）随 listing 下发 → **不需要 `g_rgWalletInfo` 也能算对费率**。
4. `market/orderbook` 的 queryKey **带变体名** → 可以据此判断手上的盘属于哪个变体。

### 3.3 端点存活实测表

| 端点 | 实测结果 | 判定 |
|---|---|---|
| `GET /market/priceoverview/?appid&currency&market_hash_name` | 200 `{success, lowest_price:"¥ 216.84", volume:"68", median_price:"¥ 210.70"}` | ✅ 活 |
| `GET /market/search/render/?…&norender=1` | 200 `{success, start, pagesize, total_count, searchdata, results[]}`；`results[]` 带 `{name, hash_name, sell_listings, sell_price, sell_price_text, app_icon, app_name, asset_description}`。**`results_html` 为空/缺失** | ✅ 活，但**格式已变** |
| `GET /market/myhistory/render/?query&start&count` | 200 `{success, pagesize, total_count, start, assets, hovers, results_html}` | ✅ 活（交易记录模块数据源 OK） |
| `GET /market/pricehistory/?appid&market_hash_name` | 反复 **429**（`{"success":false}` 语义页 / `null`）；同一时段 HTML 页面正常 | ⚠️ 活着但**限流严** |
| `GET /market/itemordershistogram?...&item_nameid=` | 200 `{"success":104}`（itemid 无效）；且**全站再无 `item_nameid` 可取** | 🔴 **实际不可达** |
| `GET /market/marketorders/?query=<hash>` | 200 但返回 **1.06 MB 未登录 SPA 空壳**，无任何订单数据（无 `Market_LoadOrderSpread` / `g_rgMarketOrderRows`） | 🔴 **已死** |
| `GET /market/listings/{appid}/{name}/render/?query&start&count` | 返回 **整页 HTML**（4.17 MB），不再是 JSON | 🔴 **JSON 形态已死** |
| `GET /market/listings/{appid}/{hash}` | **302 → 家族聚合 slug**（`G1807209A023004`），URL 不再含 `market_hash_name` | ⚠️ 已知（v1.9.2 已处理一部分） |

### 3.4 限流实测（重要）

一轮探测内发约 15 个请求后：

- `/market/pricehistory`、`/market/pricechart`、`/market/marketitempricehistory`、`/market/search/render` → 连续 **429**
- **同期** 4.33 MB 的市场物品 HTML 页面仍然正常返回

**含义**：
1. **JSON API 端点的限流预算明显比 HTML 页面紧** → 插件应优先从 SSR 拿数据，而不是"能读 SSR 还要再打 API"。
2. 这是对插件现有"SSR 优先、零网络请求"策略的**正向验证**，应当继续加固。
3. 插件的全局限流器（62s / 100 次）对**单页面**是够的，但对"交易记录全量索引"这种长任务需要独立预算——现有实现已用独立通道 + 指数退避，正确。

### 3.5 ToS 红线

🟡 Steam 分销协议第 4C 条禁止以脚本/机器人/宏等非人工控制系统与 Steam 服务交互，并禁止未经授权修改 Subscription Marketplace 过程；执行为自动检测 + 人工审核。

**判读（🔵 推断）**：只读展示 + 本地分析 ≪ 代替用户下单/撤单/确认。插件现有的"批量下架 / 批量卖 / 一键重挂"处在灰区——建议**保持人工确认、可关闭、可限速、可审计**；**不要**做无人值守轮询改价或自动接受交易。**价格提醒**因只读、且只在用户打开面板时触发，风险最低。

---

## 4. 缺口分析（需求 × 现状 × 可行性 三方交叉）

| 缺口 | 需求强度 | 当前状态 | 可行性 | 结论 |
|---|---|---|---|---|
| **求购单（买盘）视图** | ★★★★★ | ❌ 完全没有 | 中——Steam 只给聚合数，逐档求购簿需自建或依赖第三方 | **最大机会** |
| **订单深度展示错变体** | ★★★★★ | ❌ 静默出错 | 高——SSR queryKey 已带变体名 | **必修** |
| **市场排名分页失效** | ★★★★☆ | ❌ 静默出错 | 高——`valve-ssr-data` 解析，10 行修完 | **必修** |
| **新版页手续费/币种口径错** | ★★★★☆ | ❌ 静默出错 | 高——`Config.COUNTRY` / `eCurrency` / `publisherFeePct` 都在 SSR | **必修** |
| **补充包 / 库存页 / 我的挂单 item_nameid 链路** | ★★★☆☆ | ❌ 全断 | 高——`market/search/render` 直接给 `sell_price` | **必修** |
| **价格历史无成交量** | ★★★☆☆ | ⚠️ 缺 | 高——SSR 免费给 `price_median` + `purchases` | **高性价比** |
| **价格提醒 / 通知** | ★★★★☆ | ❌ 无 | 高——复用现有轮询+缓存，只读低风险 | **补** |
| **全库存估值 + 浮盈浮亏** | ★★★★☆ | ⚠️ 只有池子 | 中——需要成本基准（成交记录已有） | **补** |
| **交易冷却/锁定可视化** | ★★★☆☆ | ❌ 无 | 中——需可靠的数据源（tooltip 日期） | **补** |
| **跨平台比价扩到"哪个市场更赚"** | ★★★☆☆ | ⚠️ 只有最低价 | 中——悠悠主动封抓取，需降频+缓存+合规源 | **谨慎** |
| **架构拆分 / 存储统一** | — | ❌ | 中——工作量大但可控 | **P3** |
| **AI 价格预测** | ★☆☆☆☆ | ❌ 无 | 低——证据弱、风险高 | **不做** |

---

## 5. P0 缺陷清单（含证据与修法）

### P0-1 · 市场顺序跟踪分页解析失效 → 挂单排名错误

- **位置**：`mrParseRenderContext` L8201–8217；调用点 `mrFetchPage` L8259–8277
- **根因**：匹配 `'window.SSR.renderContext=JSON.parse("'`；当前页面该标记 **count=0**。新格式为 `window.SSR={loaderData:d.loaderData,…,renderContext:d.renderContext}`，`d=JSON.parse(document.getElementById("valve-ssr-data").textContent)`。
- **实测**：`?start=20` 返回 200 / 850 KB；新解析方式得到 `start=20, total=1683, listings=20`，价格 21199→23139 **升序** ✓
- **影响**：只能读到当前文档首页 20 条（`mrCurrentDocPage` L8280 走 `unsafeWindow.SSR` 是好的）→ 1683 条挂单的物品**排名严重偏小**。
- **修法**：新增 `parseValveSsr(html)`——正则取 `<script id="valve-ssr-data">…</script>` → `JSON.parse` → 返回 `renderContext`；`mrParseRenderContext` 改用它（保留旧标记兜底）。

### P0-2 · 订单深度可能展示错误磨损变体的盘

- **位置**：`extractOrderBookFromSSR` L2031；消费方 `fetchOrderBook` L2113 → `calcLowestListingPrice` L3213 / `calcHighestBuyOrderPrice` L3244 → 超价/低价判定 `checkListingPrice` L3337
- **根因**：家族聚合页一次 SSR 里，`market/orderbook` 对应 `initialFallbackBucketID`（实测 MW），`market_item_search` listings 对应 buckets[0]（实测 BS），URL 302 自 FT。`extractOrderBookFromSSR` 盲取第一个 `rgCompactSellOrders`，**不校验变体**。
- **影响**：订单深度 Tab 展示的是**另一个变体**的盘；而超价/低价检测与定价建议全部基于这个盘 → **定价建议失真**。
- **修法**：
  1. 从 queryKey 读出变体名：`['market','orderbook',730,'<variant>']`；
  2. 与目标变体比对（目标变体从 `buckets` + `description.classid` 关联得到）；
  3. 不一致 → 面板显式标注「当前为 <X> 变体的盘」并提供切换；
  4. 补 `filters` / `propertyFilters` 参数请求目标 bucket。

### P0-3 · item_nameid 四条链路全断

- **位置**：`fetchCardPrice` L13947（卡牌均价）、`fetchGemsSackPrice` L13869、`fetchBoosterMarketPrice` L13905、`fetchMyListingItemNameId` L6208、库存页 `fetchItemNameId` L6880
- **根因**：全部依赖 `Market_LoadOrderSpread(...)` / `g_item_nameid` / `"item_nameid"` 正则。实测 **730 物品页与 753 卡牌页（新旧 URL 皆然）三者 count 均为 0**。
- **影响**：补充包制作器的「卡牌均价 → 利润计算」整条链断；库存页拿不到订单簿；我的挂单 item_nameid 拿不到。
- **修法（更省）**：`market/search/render/` 的 `results[]` **直接带 `sell_price`（分）、`sell_price_text`、`sell_listings`、`hash_name`** → 卡牌均价**不需要 item_nameid、也不需要逐卡牌抓详情页**。当前实现每个游戏要抓 20 个 166 KB 页面 → 改后只要 1 个 JSON 请求。
- **收尾**：`itemordershistogram` 已在 §3.3 判定实际不可达，相关调用应改为"SSR 优先 + `priceoverview` 兜底"，并删掉 XHR 拦截器等死代码。

### P0-4 · 新版页钱包/币种/地区上下文全部退化

- **位置**：`getWalletInfo` L2673、`fetchOrderHistogram` L2565、`getCurrencySymbol` L1955、`getCurrencyCode` L2716
- **根因**：新版页 `g_rgWalletInfo` / `v_currencyformat` / `GetCurrencyCode` / `g_strCountryCode` / `g_strLanguage` **实测全部为 0** → `getWalletInfo()` 返回**硬编码默认值**（USD / 5% / 10% / currency=1 / country=''）。
- **影响**：**CNY 用户在新版市场页上，"税后到手价"与"CNY 到手价"按美元口径计算**；`fetchOrderHistogram` 退化为 `country=US&language=english`。
- **修法**：新增 SSR 钱包上下文读取器——
  - 币种：`market/description.currency` 或 `market/orderbook.eCurrency`
  - 地区/语言：`Config.COUNTRY` / `Config.LANGUAGE`
  - 发行商费率：`market_item_search.listings[].publisherFeePct`（实测 0.10）
  - 手续费率：Steam 侧 5% 固定，`wallet_fee_base` / `wallet_fee_minimum` 需按 2025-12 新规复核（见 P0-5）

### P0-5 · 货币映射表互相矛盾且缺项

- **位置**：`CURRENCY_SYMBOLS` L1923–1952、`CURRENCY_ID_TO_CODE` L2708–2715
- **实测矛盾**：

| ID | `CURRENCY_SYMBOLS` 标的 | Steam 实际 | `CURRENCY_ID_TO_CODE` |
|---|---|---|---|
| 6 | R$ (BRL) | **PLN (zł)** | PLN ✓ |
| 7 | ¥ (JPY) | **BRL (R$)** | BRL ✓ |
| 8 | kr (NOK) | NOK ✓ | **缺失** |
| 25 | HK$ | **CLP** | CLP ✓ |
| 26 | NT$ | **PEN** | PEN ✓ |
| 27 | SR | **COP** | COP ✓ |
| 28 | AED | **ZAR** | ZAR ✓ |
| 29–43 | **全缺** | HKD/TWD/SAR/AED/ARS/ILS/BYN/KZT/UYU/CZK/CRC/QAR/JPY | ✓ |

- **影响**：`v_currencyformat` 不存在时（P0-4 必然触发）走 `CURRENCY_SYMBOLS` 兜底 → 币种显示错；`getCurrencyCode(8)` 落 `'USD'`。
- **修法**：以 `CURRENCY_ID_TO_CODE` 为唯一事实源生成 `CURRENCY_SYMBOLS`（补 8 与 29–43），加一条单测断言两表一致。

### P0-6 · 市场排名扫描下载整页 HTML

- **位置**：`mrBuildUrl` L8247、`mrFetchPage` L8259、`MR_MAX_SCAN_PAGES=100` L8140
- **实测**：首页 4.33 MB、分页页 0.85 MB；1683 条 = 85 页 ≈ **72 MB HTML**
- **修法**：找到 SPA 的分页 API（比 HTML 小 2 个数量级）；或退一步——只抓 SSR 段（`valve-ssr-data` 前后几十 KB）而非整页。

### P0-7 · 硬编码常量与官方新规漂移

- `minPrice: 0.03`（L1337）：🟡 2025-12 起 **CNY 最低挂单价 0.03 → 0.21 CNY** → 默认值偏低，会引导出低于 Steam 下限的挂单
- `CURRENCY_CODES_TO_ROUND`（L78）11 项：🟡 官方口径为 12 币种、且规则是「超出最小单位的分数**一律进位**」；代码用 `Math.round`（四舍五入），在分数 < 0.5 时与「进位」不等价 → 应改 `Math.ceil` 或以官方 FAQ 示例回归校验
- `maxPrice: 999`（L1338）

---

## 6. 迭代升级路线图

### Sprint 0 · 止血（P0，约 1 周，不加功能）

| 任务 | 交付物 | 验收 |
|---|---|---|
| P0-1 修 `valve-ssr-data` 解析 | `parseValveSsr()` + `mrParseRenderContext` 改写 | 用真实 `?start=20` 响应断言 `total=1683`、价格升序；**变异测试**：改回旧标记，确认用例转红 |
| P0-2 订单深度变体感知 | 读取 orderbook queryKey 变体名 + 与目标比对 + 面板标注 | 断言：queryKey 变体 ≠ 目标变体时面板出现提示；构造三变体 SSR 样本 |
| P0-3 补包/库存/挂单链路改造 | 改用 `market/search/render` 的 `sell_price` | 断言：不再出现 `Market_LoadOrderSpread`；卡牌均价在 JSON 样本上算对 |
| P0-4 SSR 钱包上下文 | 新增 `getSsrWalletInfo()`，优先级 SSR > 旧全局 | 断言：CNY 样本下税后到手价 ≠ USD 口径 |
| P0-5 货币表对齐 | 单一事实源 + 单测 | 单测断言两表一致且覆盖 1–43 |
| P0-6/P0-7 常量与扫描瘦身 | 抓 SSR 段替代整页；修 minPrice / 取整 | 断言 minPrice ≥ 0.21 CNY；单轮扫描字节数下降 > 80% |

**同时补三条防回归的门禁**（本次事故全是"格式漂移"型，必须有守卫）：

1. **SSR 契约测试**：把真实 `valve-ssr-data` 样本（截取，≤200 KB）存进 `test/fixtures/`，断言关键字段路径存在。
2. **端点存活契约测试**（每日/CI）：对 `priceoverview` / `search/render` / `myhistory/render` 做一次轻量请求，断言 2xx + 期望字段；`pricehistory` 允许 429 但必须记录。
3. **静态守卫**：AST 扫主文件，断言**不再出现** `Market_LoadOrderSpread` / `g_item_nameid` / `window.SSR.renderContext=JSON.parse(` 三个死标记（剥注释与字符串字面量后再扫）。

### Sprint 1 · 数据地基（2 周）

| 任务 | 说明 |
|---|---|
| **统一 SSR 解析层** | 新增 `lib/ssr.js`：`parseValveSsr(html)`、`getSsrQuery(key)`、`getSsrWallet()`、`resolveVariant()`（slug/URL → classid → market_hash_name ↔ buckets）。所有模块只认这一个入口 |
| **订单深度升级** | 变体感知 + 目标 bucket 切换 + 买侧 1,322 档全量展示（当前只到 buy 侧有限档） |
| **价格历史升级** | 接入 SSR `market/pricehistory` 的 `{time, price_median, purchases}`：① 图上加成交量副轴 ② 定价算法增加「中位价」口径（比裸成交均价更抗单笔异常） ③ 同款 12 变体可对比 |
| **补充包重做** | 1 次 `search/render` 拿全部卡牌 `sell_price` 取代 20 次详情页抓取；利润模型改用中位价 |
| **池子行情升级** | 当前池子靠逐物品 `pricehistory` API（易 429）→ 改走 SSR；新增「中位价」指数口径与成交量覆盖度 |

### Sprint 2 · 需求补齐（2–3 周）

| 功能 | 需求证据 | 实现要点 | 风险 |
|---|---|---|---|
| **① 求购单（买盘）视图** ★最高优先 | 需求 #1，Steam 只给聚合数 | 复用现有买侧深度；补"最高求购价 / 求购价差 / 我的挂单 vs 求购价差"；定价算法可参考 SEE 的"最高求购价"口径 | 低（只读） |
| **② 价格提醒** | 需求 #4，SIH/Steam Helper 都有 | 复用池子快照 + `priceoverview` 轮询；阈值（建议"低于 30 日中位价 8–10%"）；浏览器通知 + 可选 Webhook | 低（只读，务必限速） |
| **③ 全库存估值 + 浮盈浮亏** | 需求 #3，PriceCharting/SIH 都有 | 以成交记录为成本基准，叠加 `priceoverview` 现价；输出持有时长分布与总浮盈 | 中（要处理未售出/拆包/赠礼等口径） |
| **④ 交易冷却可视化** | 需求 #8，**全行业无人做** | 批量卖时标注"最早可再上架日期"，默认排除 7 天锁定物品 | 中（数据源可靠性待验证） |
| **⑤ 批量定价策略模板** | 需求 #6，CN「一键挂卡」标准流程 | 预设：最低价-0.01 / 近 N 日中位价 / 挂刀比价目标价 | 低 |

### Sprint 3 · 跨平台与生态（2 周）

- 跨平台比价从"最低卖价"升级为"**哪个平台卖更赚**"：输出扣费后净值（平台费系数已有）+ 成交中位数 + 价差提示。
- **合规优先**：悠悠主动封抓取（会话失效 / IP 封），必须：强降频 + 长缓存 + 失败如实降级（现有熔断已具备）+ 优先官方/许可数据源；不新增高并发抓取。
- 与 `data-hub` / `steam-ai-agent` 打通：市场分析结果 → 插件授权页 → AI Agent 可查（v1.9.x 已有 `registerPlugin` 接入，可延伸）。

### Sprint 4 · 架构治理（1–2 周，可与前面并行）

- 拆 `lib/`：纯计算层（可单测）/ Steam 端点层 / DOM 渲染层 / 存储层。
- 存储统一到 IndexedDB（对齐 SGLV）+ `schemaVersion` 迁移。
- CSS 抽离为独立 `.css` 或 `GM_addStyle` 分块。
- CI：聚合 `npm test` + 上述三条门禁 + 生成物同步校验。

### 明确不做

- ❌ 自动接受交易 / 批量令牌确认（已有独立脚本占据，且踩 SSA 4C）
- ❌ 无人值守轮询改价 / 全自动一键挂卡（ToS 风险 + 账号风险）
- ❌ 全市场大盘指数（社区市场无全市场 API；第三方数据 API 要钱）
- ❌ AI 价格预测（证据最弱、风险最高；若做，只做"概率窗口 + 解释"，不做硬预测）

---

## 7. 风险清单

| 风险 | 等级 | 缓解 |
|---|---|---|
| Steam 再次改版 SSR 结构 | **高**（本次已有 2 次实际断裂） | 端点/SSR 契约测试 + 静态守卫 + 多级降级（SSR → API → 纯本地） |
| 限流导致功能间歇失效 | 高（实测 15 请求即 429） | SSR 优先、减少 API 调用、全局限流器 + 独立通道预算 |
| 跨平台平台封禁（悠悠/Buff） | 中高 | 强降频 + 缓存 + 熔断 + 合规源；不做高频抓取 |
| ToS（自动化） | 中 | 保持人工确认、可关闭、可审计日志；只读功能优先 |
| 单文件过大导致维护成本 | 中 | Sprint 4 拆分 |
| 2025-12 费率新规口径未逐条核实 | 中 | 用官方 FAQ 示例做回归测试，规则表化可配置 |

---

## 8. 附录 · 证据

### 8.1 本人一线实测（2026-11-01，均为对 steamcommunity.com 真实请求）

| # | 请求 | 结果 |
|---|---|---|
| E1 | `GET /market/priceoverview/?appid=730&currency=23&market_hash_name=AK-47%20%7C%20Redline%20(Field-Tested)` | 200 `{success:true, lowest_price:"¥ 216.84", volume:"68", median_price:"¥ 210.70"}` |
| E2 | `GET /market/marketorders/?query=AK-47%20%7C%20Redline%20(Field-Tested)` | 200，1,060,927 B，**未登录 SPA 空壳**；`Market_LoadOrderSpread`/`g_rgMarketOrderRows`/`renderContext` 计数均为 0 |
| E3 | `GET /market/listings/730/{hash}/render/?query=&start=0&count=10&currency=23` | 200 但返回 **4,170,193 B HTML**（首测 500，加参数后 200 HTML）——JSON 形态已死 |
| E4 | `GET /market/search/render/?query=&start=0&count=10&appid=730&norender=1` | 200 `{success,start,pagesize,total_count:35519,searchdata,results[10]}`；`results_html` 长度 0；`results[]` 含 `sell_listings:532566, sell_price:112, sell_price_text:"$1.12"` |
| E5 | `GET /market/itemordershistogram?...&item_nameid=180479291` | 200 `{"success":104}` |
| E6 | `GET /market/listings/730/AK-47%20%7C%20Redline%20(Field-Tested)/?currency=23` | **302** → `…/730/G1807209A023004`，4,328,787 B |
| E7 | 同上 `-L` 跟随 | 200；`<script id="valve-ssr-data">` 存在；`window.SSR={loaderData:d.loaderData,…}`；`window.SSR.renderContext=JSON.parse("` **count=0** |
| E8 | 解析 E7 的 `valve-ssr-data` | `loaderData` 数组 4 项；`loaderData[3].myOrders.{rgBuyOrders,rgSellOrders}` 存在；`buckets` 10 项（`bucket_id`=market_hash_name，`classid`）；`initialSelectedBucketID=null`，`initialFallbackBucketID="AK-47 | Redline (Minimal Wear)"` |
| E9 | 解析 E7 的 `renderContext.queryData` | 30 条 query；`market_item_search` → `total_count:1682`、`listings[20]`、`facets[341]`；`market/orderbook` → 卖侧 138 档 / 买侧 1,322 档、`cBuyOrders=2579`、`cSellOrders=74`、`eCurrency=29`；`market/pricehistory` → `{time, price_median, purchases}` × 4,995（覆盖 12 个变体）；`market/description` × 12 |
| E10 | `GET /market/listings/730/G1807209A023004?start=20`（插件 MR 实际 URL 形态） | 200，849,989 B；`window.SSR.renderContext=JSON.parse("` count=0；改用 `valve-ssr-data` → `start=20, total=1683, listings=20`，价格 21199→23139 升序 |
| E11 | E7 中 `listings[0].description.classid` | `7993038091` = buckets[0] = **Battle-Scarred**（≠ URL 的 FT，≠ orderbook 的 MW）→ 三变体并存 |
| E12 | 730 物品页 / 753 卡牌页 标记计数 | `Market_LoadOrderSpread`=0、`g_item_nameid`=0、`item_nameid`=0、`ItemNameId`=0；`v_currencyformat`=0、`GetCurrencyCode`=0、`g_rgWalletInfo`=0、`g_strCountryCode`=0、`g_strLanguage`=0、`g_sessionID`=0 |
| E13 | `GET /market/myhistory/render/?query=&start=0&count=10` | 200 `{success:true, pagesize, total_count:0, start, assets, hovers, results_html}`（未登录故 total=0） |
| E14 | 连续请求后 `pricehistory` / `pricechart` / `marketitempricehistory` / `search/render` | 全部 **429**；同期 4.33 MB HTML 页面正常 |
| E15 | 753 卡牌页 `?currency=23` | 200，47,032 B，新版 React 页，标记计数同上为 0 |

### 8.2 代码引用（`steam-market-enhancer.user.js`）

| 主题 | 位置 |
|---|---|
| 设置（无 schema/迁移） | L1327–1405 |
| 缓存（4 MB LRU + in-flight） | L1472–1555 |
| 全局限流调度器 | L1653–1721 |
| `ssrMarketHashName()`（v1.9.2 修复） | L1805–1851 |
| `extractSSRData()` | L1884–1919 |
| `CURRENCY_SYMBOLS` | L1923–1952 |
| `extractOrderBookFromSSR()` | L2031–2070 |
| `fetchOrderBook()` | L2113–2140 |
| `smeRequest()` | L2277–2313 |
| `fetchPriceHistory()`（legacy API） | L2540–2563 |
| `fetchOrderHistogram()`（item_nameid 路径） | L2565–2609 |
| `getWalletInfo()` | L2673–2705 |
| `CURRENCY_ID_TO_CODE` | L2708–2715 |
| `calcAmountToSend()` / `calcReceivedAmount()` | L3023–3066 |
| `fetchMyListingItemNameId()` | L6208–6224 |
| 库存页 `fetchItemNameId()` | L6880–6893 |
| `mrParseRenderContext()` ★P0-1 | L8201–8217 |
| `mrCurrentDocPage()` | L8280–8286 |
| `mrFetchPage()` / `mrBuildUrl()` | L8259–8277 / L8247 |
| 池子纯计算层（最佳实践样板） | L12218–12487 |
| `fetchGemsSackPrice()` / `fetchBoosterMarketPrice()` | L13869 / L13905 |
| `fetchCardPrice()` ★P0-3 | L13947–14006 |
| 跨平台比价模块（熔断样板） | L14913–15383 |

### 8.3 外部来源

🟢 官方：`https://steamcommunity.com/dev` · `https://steamcommunity.com/dev/apiterms` · `https://help.steampowered.com/en-us/faqs/view/61F0-72B7-9A18-C70B`（市场 FAQ：求购单规则、准入条件）· `https://partner.steamgames.com/doc/webapi/isteameconomy` · `https://store.steampowered.com/subscriber_agreement/`

🟡 第三方与社区：`https://github.com/Nuklon/Steam-Economy-Enhancer`（最接近的油猴竞品，2,038★）· Chrome Web Store SIH（100 万用户）· `https://www.pricecharting.com/` · `https://marketdb.info/` · `https://www.steamwebapi.com/price-api` · `https://steamcommunity.com/groups/community_market/discussions/0/682988196226679356`（2025-12 费率变更，引 Steam Support）· 2026-05 市场改版公告（outof.games / TweakTown / 中华网转载 Valve 原文）· `https://greasyfork.org/scripts/592475`（功能重叠的汇率+挂刀脚本）· `https://cs2collections.net/tl/guides/trade-cooldown`（交易冷却规则汇总）

🟥 未能核实：SteamDB 市场页与 Greasy Fork 排行被 Cloudflare 拦截，SteamDB 的"市场跟踪"能力为间接结论；未找到 Valve 官方"第三方市场数据合作伙伴"计划；未找到"2024-06 费率变更"证据（可核实的费率变更只有 2025-12-05 一次，2024 年的重大变化是 2024-10-02 的 7 天再挂单限制）。
