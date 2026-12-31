# SGLV PTW · 库价行情 Tab（`quote`）设计文档

> **版本**：SGLV 主脚本 v2.40.0 → v2.41.0（未发布）
> **落地位置**：`libs/sglv-libs-ptw.lib.js` 新分段 `sglv-ptw-tab-quote.lib.js` + 主脚本 `PTW_HOST` 新增 7 项能力
> **配套测试**：`test-scripts/test-ptw-quote-algo.js`（43 例）
> **一句话**：给 sglv 的「游戏数据分析」补上一套**真正的游戏库行情分析** —— 我的库在 Steam 商店折扣市场里现在是什么水位、还能省多少、哪几款到了史低。

---

## 0. 先划边界：本 Tab 的「市场」是什么

参考图（第三方「游戏行情」App）里的 **27.06% 折扣指数 / +3.20 点 / 310/715 覆盖 / 200 款记录低价 / 我的库优惠 ¥8,099.20**，
其数据域是 **Steam 商店折扣**（整市场口径）。

sglv 是**个人游戏库**工具，能触达的市场有两种：

| 市场 | 可用性 | 结论 |
| --- | --- | --- |
| **Steam 商店折扣** | sglv 已内嵌 ITAD 批量接口（`SGLVITAD`），一次调用给齐现价 / 原价 / 折扣 / 史低 | ✅ 本 Tab 的主战场 |
| **Steam 社区市场** | 只有逐物品 `pricehistory` / `itemordershistogram`，**没有全市场行情 API** | ❌ 不做（与库存语义也无关） |

所以本 Tab 做的是：**「我的游戏库」这个池子在商店折扣市场的行情**。池子不需要用户手工维护 —— 池子就是他的库。

> 与第一轮 `steam-market-enhancer` 的「我的池子行情」是同一套方法论、不同市场域：
> 那边池子 = 社区市场里收藏的物品，这边池子 = Steam 游戏库。

---

## 1. 为什么走纯客户端路线（不接 data-hub）

第一轮已经确认 data-hub 侧有 `price_history`（7,388 apps、cn/us/ar/br/kr/jp 七区、每日定长快照）。
但用它做本 Tab 有三个硬伤：

1. **hub 侧只有 7,388 个 app 有价**，而用户库动辄 2000+ 款、且大量游戏在 CN 区**没有折扣记录**；
2. hub 的维度表（`genres`/`publishers`/`release_year`）覆盖的是 **hub 抓取过的那批 app**，与「用户实际拥有的库」对不上；
3. 引入 hub 就意味着引入 **seal 认证依赖** —— 一个纯本地插件不该为了一张图去连本地服务。

**结论**：用 sglv 自己已经内嵌的 `SGLVITAD` 批量原语，全库扫描一次即得全量现价。hub 不参与本 Tab。

---

## 2. 数据链路

```
我的库 (ctx.getGames())
   │  过滤 DLC (host.isDlc)
   ▼
① AppID → ITAD GameID 映射
   │  批量 POST /lookup/id/shop/61/v1（≤200/批）
   │  结果落 GM: sglv_quote_map_v1   ← 映射关系稳定，命中后永不再请求
   ▼
② 批量取价（每批 ≤200，两端点并行）
   │  POST /games/overview/v2  {country, shops=61}
   │      → current.price / current.regular / current.cut / current.timestamp
   │      → lowest（**全商店**历史最低）
   │  POST /games/prices/v3     {country, shops=61}
   │      → deals[shop.id=61].storeLow（**Steam 店内**历史最低）
   ▼
③ 归一化 → 当日快照
   │  GM: sglv_quote_days_v1  { 'YYYY-MM-DD': { c, t, n, d } }
   │  d[appid] = [price, regular, cut, lowSteam, lowAll, cur?]
   ▼
④ 本地算指标（纯计算层，零 DOM / 零 GM / 零网络）
```

**成本**：2000 款库、映射已缓存时 = ⌈2000/200⌉ × 2 = **20 次请求**；首次还要额外 10 次 lookup。
ITAD 免费额度 **1000 次 / 5 分钟**（见 `docs/itad_enhanced_architecture.html:139`），余量充足。

**延迟**：批间 `sleep(220ms)`，全库刷新约 10~20 秒。

---

## 3. 指标口径（5 条纪律，逐条写进界面）

### ① 全量扫描 + 固定池日变动

每次刷新覆盖**整个库**（不是抽样），所以日变动是**真实市场变动**，不像抽样那样是噪声。
但库本身会变（新入库 / 删除 / 退库），所以跨天对比一律用**固定池口径**：

```
日变动 = 折扣指数(昨日 ∩ 今日 且 两日都有价) → 折扣指数(今日 ∩ 昨日 且 两日都有价)
```

实测反例（单测 `端到端：3 天全库扫描…` 已固化）：

| | 当期库口径 | 固定池口径 |
| --- | --- | --- |
| 10-26 → 10-27（新入库一款原价 ¥500 的游戏） | 30.0% → **15.6%**（-14.4 点） | 30.0% → **35.0%**（+5.0 点） |

**两种口径符号相反** —— 当期口径把「我多买了个不打折的游戏」误报成「市场跳水」。
卡片里的「日变动」用固定池；曲线用当期口径（末点 = 卡片「库折扣指数」，两条线能对上），
并**在图注里写明**这两者的区别，不靠脚注解释。

### ② 当前价唯一口径

只取 **ITAD `games/overview/v2` + `shops=61`（仅 Steam 商店）+ 用户 Steam 区域**。
不混其它来源、不混其它商店、不用 `getMultiRegionPrices`（那是逐游戏接口）。

区域来源：`document.cookie` 的 `steamCountry`（缺失回落 `CN`），与主脚本既有两处内联读取同源，
经 `PTW_HOST.getUserSteamCountry()` 暴露，Tab 不直接摸 `document.cookie`。

### ③ 两种史低分列，绝不混用

| 字段 | 来源 | 含义 | 严格度 |
| --- | --- | --- | --- |
| `lowSteam` | `prices/v3` 的 `deals[shop=61].storeLow` | **Steam 店内**历史最低 | 严格 |
| `lowAll` | `overview/v2` 的 `lowest` | **全商店**历史最低 | 宽松 |

「记录低价」指标**只用 `lowSteam`**（容差 0.5%）。取不到就报「不可用」，
**绝不用 `lowAll` 顶替** —— 那会让「Steam 店内史低」悄悄变成「全商店史低」，口径漂移且不可见。
`lowAll` 只在清单 CSV 里作参考列。

### ④ 多币种时金额不可加总

当天出现两种币种时，`Σ原价` / `Σ现价` / `Σ优惠` 全部失去意义。
此时 **折扣指数置空（`null`）并告警**，只报与金额无关的指标（有价覆盖数、中位数折扣率）。
跨天对比时若两天币种不同（如昨天 CNY、今天 USD），**日变动置空** —— 两个不同币种的比率之比没有意义。

存储层为此专门保留精度：当日主导币种记在 `c`，与之不同的条目在数组第 6 位单独记自己的币种
（单测 `encodeDay 保留多币种信息` 固化，往返后仍能判出 `currencyMixed`）。

### ⑤ 曲线深度靠本地日快照自累积

**不做逐游戏拉价格历史**：ITAD 的 `fetchPriceHistory` 是逐游戏 `GET /games/history/v2`，
2000 款 × 单游戏接口必然撞 5 分钟 1000 次的额度，且历史只留 20 条。

因此曲线 = 「每天批量扫一次全库 → 落当日快照 → 本地重建」。**首次使用只有 1 个点**，
需要每天点一次「刷新行情」才能长出曲线。这是诚实的边界，界面上直接写明。

---

## 4. 指标定义

```
库折扣指数  = Σ(原价 − 现价) / Σ原价 × 100%        ← 金额加权（不是简单平均）
中位数折扣率 = median(各游戏 cut%)                  ← 与加权值并列，揭示指数是否被贵游戏带偏
日变动      = 固定池口径下前后两日的指数差（百分点）
折扣覆盖    = 有价游戏数 / 库内真实游戏数（分母写明：已排除 DLC）
记录低价    = 现价 ≤ Steam 店内史低 × (1 + 0.5%) 的游戏数
库优惠总额  = Σ(原价 − 现价)                        ← 币种随数据报，绝不跨币种相加
```

「库优惠总额」用金额加权，是因为它要回答的是「**我还能省多少钱**」；而「库折扣指数」同时给出中位数，
是为了让用户看出这个加权值是不是被几款高价游戏撑起来的 —— 两者并列，不二选一。

---

## 5. 板块维度：为什么放弃 genres

sglv 的库数据里**没有 genres**：`ctx.getGames()` 每项只有 `appid / name / playtime / icon / lastPlayed / owners / acquiredTime`；
`game-db-v1.2.json` 实为**供应商 / 系列分类库**（`_meta` + 发行商 → 系列 → `[{id,name}]`），不含类型。
逐个 `appdetails` 拉 2000 款的类型不现实（每款一次请求 → 直接爆额度）。

于是只用**现成数据**做三个维度：

| 维度 | 数据源 | 能回答什么 |
| --- | --- | --- |
| **发行年代** | `host.hltb.get(appid).y` | 哪个年代的库存折扣更深（老游戏打折狠） |
| **价格档位** | 记录的 `regular` + 币种阈值 | 我的库的重心在哪个价位段 |
| **游玩状态** | `ctx.getGames()` 的 `playtime` | 越没玩的游戏是不是越没折扣（沉没成本） |

年代分桶与既有「库分析」Tab 的 `ERA_BUCKETS` **完全一致**（pre04 / 04-14 / 15-24 / 25+ / unknown），
避免同一个库出现两套年代标准。

---

## 6. 热图：发散色阶，不用 `SGLVCharts.heatmap`

`SGLVCharts.heatmap` 用 `heatColor(r, color)` **单色阶**且只取正的最大值 —— 无法表达「涨绿跌红」。
所以热图自己写：格子值 = **该组当日加权折扣率**，配色按「相对全图中位数」的偏离做 5 档发散：

```
红 ← 更贵（折扣更浅） │ 中位 │ 更便宜（折扣更深）→ 绿
0 档 = 与中位持平；1~4 档 = |偏离| / 最大偏离 ≤ 0.2 / 0.45 / 0.7 / > 0.7
```

**为什么不用「相对前一日的变化」**：分组维度上的日变动受库构成变化影响太大（新入库游戏会整列跳变）。
当日水位更稳定，偏离中位数表达的也是「这一段（年代 / 价位 / 游玩状态）比全库更便宜还是更贵」——这正是热图该回答的问题。

---

## 7. 存储

| 键 | 内容 | 容量估算 |
| --- | --- | --- |
| `sglv_quote_map_v1` | `{appid → itadUuid}` | 2000 条 ≈ 120 KB |
| `sglv_quote_days_v1` | `{dayKey → {c,t,n,d}}` | 每天 ≈ 80 KB（数组紧凑格式），90 天 ≈ 7 MB |
| `sglv_quote_meta_v1` | 区域 / 上次采集 / 上次计数 / 错误 | < 1 KB |

日快照用**数组紧凑格式**（`[price, regular, cut, lowSteam, lowAll, cur?]`）而不是对象字面量，
2000 款 × 90 天的 JSON 体积减半。保留 90 天（`MAX_KEEP_DAYS`），超期按时间倒序裁剪。
界面提供「清空历史」按钮。

---

## 8. 已知局限（诚实边界）

1. **曲线深度取决于使用频率** —— 每天点一次「刷新行情」才能长出 90 天曲线；不点就只有 1 个点。
2. **`fetchPriceOverview` 自带 2 小时 GM 缓存** —— 2 小时内重复点「刷新行情」会命中库内缓存，
   拿到同一批价格。所以界面同时显示「采集时间」与「数据时间」（ITAD 给的价格记录时间戳），
   避免让人以为刷新了就一定更新了。
3. **`lowAll` 是全商店史低** —— ITAD 的 `overview/v2.lowest` 不按商店收窄，
   所以「全商店史低命中」是个**偏宽松**的机会信号，不是严格判定。本 Tab 的「记录低价」不用它。
4. **史低覆盖取决于 `prices/v3` 是否返回 `storeLow`** —— ITAD 未提供时该指标报「不可用」而非猜一个数。
5. **多币种会让金额指标整块失效** —— 极少数跨区价格导致混币时，折扣指数 / 优惠总额显示 `—` 并告警。
6. **`itad` 能力以软依赖挂载** —— 宿主未升级或 ITAD 库未加载时，页签**照常出现**，
   面板内给出「价格服务不可用」的具体说明（含缺什么、怎么修），而不是整页签消失。
7. **尚未真机验证**：本次交付只完成离线测试（算法层 43 例 + 端到端冒烟 20 例 + 依赖闭合 32 项），
   **ITAD 真实网络链路未在浏览器里跑过** —— 首次真机使用需确认 ITAD key 有效性与兜底 key 的额度归属。

---

## 9. 文件清单

| 文件 | 改动 |
| --- | --- |
| `steam-game-library-viewer.user.js` | `PTW_HOST` 新增 `itad`（批量白名单代理）+ `getUserSteamCountry`，共 7 项能力 |
| `libs/sglv-libs-ptw.lib.js` | 新分段 `sglv-ptw-tab-quote.lib.js`（纯计算层 + 采集层 + UI 层）；`TAB_SIZE_PROFILES` 新增 `quote` |
| `test-scripts/test-ptw-quote-algo.js` | 新增：43 例算法断言（vm 沙箱离线） |
| `test-scripts/smoke-ptw-runtime.js` | Tab 计数 9→10；切 Tab 列表加 `quote`；host 桩加 `itad` / `getUserSteamCountry`；私有 CSS 注入断言；**修掉 `price` 假通过** |
| `test-scripts/verify-ptw-deps.js` | `TABS` 补录 `library` / `play`（此前**从未被校验过**）并新增 `quote` |
| `test-scripts/verify-all-ptw.sh` | step 5 增加 `test-ptw-quote-algo.js` |
| `test-scripts/gen-ptw-preview.js` | 新增：预览页生成器（真实 CSS + 模拟 DOM，dark / light 两套）—— 清单行的视觉验收靠它 |
| `docs/ptw-host-contract.snapshot.json` | 自动固化：103 → 110 项能力，**无删除** |

> **清单行的视觉演进（v2.41.0 同批）**：清单行已迁到基座共享行组件 `.sglv-ptw-row`
> （细分隔线 / 无卡片底 / 极淡 hover / 不抬升），本 Tab 只覆盖 6 列列宽
> （`30px 1fr 68px 68px 54px 46px`）并补一行**列头**（游戏 / 原价 / 现价 / 折扣 / 史低）。
> 两个必须记住的坑：
> ① 页签覆盖必须带 `.sglv-ptw-win` 作用域 —— 基座 `.sglv-ptw-win .sglv-ptw-row` 是 (0,2,0)，
>    只写 `.sglv-pt-quote-row`（(0,1,0)）会被基座按特异性优先盖掉，6 列退化成 3 列、价格串位；
> ② 浮窗外壳覆盖也必须带同一作用域 —— 骨架 CSS（`sglv-ptw-style`）在基座（`sglv-theme-base`）**之后**注入，
>    同特异性的头部 / Tab / 按钮 hover 会被骨架原样盖回。

### 顺手修掉的存量问题

1. **`smoke-ptw-runtime.js` 的假绿灯**：切 Tab 列表里残留 v2.22.2 已下线的 `'price'`，
   `switchTab('price')` 找不到 Tab 会静默 `return`，断言却因「面板还留着上一个 Tab 的内容」而通过。
   同时 `findPane()` 取的是 DOM 顺序第一个面板（框架会懒建并长期保留所有面板），
   改成**只认带 `active` 类**的面板，并追加 `pane.id` 断言 → 切错 Tab 立刻红。
2. **`verify-ptw-deps.js` 覆盖缺口**：`library` / `play` 两个 Tab 的 `requires` 从未被校验过（已补录，实测 32/32 全过）。
3. **`docs/ptw-host-contract.v1.json` 保持冻结** —— 它是 v2.20.0 的历史基线快照（行号已全部错位），
   且本次是**纯新增**能力、未改动任何既有成员的语义，`apiVersion` 不变。
   机器校验的活基线是 `ptw-host-contract.snapshot.json`（已更新）。

---

## 10. 回归命令

```powershell
cd <repo>\steam-game-library-viewer
& 'C:\Program Files\Git\bin\bash.exe' test-scripts/verify-all-ptw.sh

# 单跑算法层
node test-scripts/test-ptw-quote-algo.js
```

实测结果（改动后）：

| 关卡 | 结果 |
| --- | --- |
| 语法校验（主脚本 + 6 个库） | 7/7 ✅ |
| 桥接契约 / 契约快照 | ✅ 无能力删除 |
| 删除完整性 | 6/6 ✅ |
| Tab 依赖闭合 | **32/32 ✅**（含新补录的 library / play） |
| 框架单测 / 价值算法 / 足迹算法 | 33/33 · 23/23 · 29/29 ✅ |
| **库价行情算法单测** | **43/43 ✅** |
| 端到端冒烟 | 21/21 ✅ |
| SGIS 成就错误态 / HLTB 加载器 | 21/21 · 24/24 ✅ |
