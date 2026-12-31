# 游戏数据浮窗 2.0 · 借鉴分析与开发规划

> **基线**：`steam-game-library-viewer-2.20.0.user.js`（28,727 行 / 1.82 MB）
> **借鉴源**：`steam-friend-manager-1.5.3`、`steam-portal`、`steam-game-library`、`steam-game-hub-2.0`
> **日期**：2026-10-13
> **目标**：把「游戏数据浮窗」从"3 Tab 的时长列表"升级为"功能全面的游戏数据分析面板"

---

## 0. 结论摘要（TL;DR）

| 结论 | 依据 |
|---|---|
| **最大杠杆不是写新代码，而是打通一座桥** | SGIS 侧边栏（`:19428-28688`，9,260 行 / 11 Tab）**已经实现**了价格、评测、成就、勋章四大数据维度，但它是独立 IIFE 兄弟闭包（`:19434`），浮窗（`:16289`）**无法直接引用**——历史上已因此出过 `getGameIconUrl is not defined` 事故（`:19440-19444` 注释） |
| **图表库已有，交互层是空缺** | `SGLVCharts`（`:12701-13111`）已有 line/bar/donut/heatmap/combo 五种图 + 主题联动，但**无 tooltip / 无 legend / 无联动**（`:12784` 注释明言"库保持无状态"） |
| **浮窗组件层是裸写 DOM，Modal 层有成熟工厂却没用** | 浮窗硬编码 `94vw×90vh` + `z-index:1000004`；friend-manager 的 `createModal`（`1.5.3.js:1610`）已有 20 项参数化能力但**无 ESC / 无拖拽 / 无位置记忆 / 无多实例栈** |
| **三个历史项目加起来，仍有 4 个共同空白** | 连续月活跃 streak、年度游戏判定、首玩日期、里程碑——`grep` 全仓零命中，是浮窗的差异化护城河 |
| **不建议引入 ECharts / Chart.js** | `@connect` 白名单已 31 项（`:13-52`），新增 CDN 依赖 = 新增失败面；2.11.44→2.20.0 的收藏模块剥离反复已证明外部依赖是脆弱点 |

---

## 1. 现状诊断：浮窗基线

### 1.1 脚本内5 个浮层实体（必须区分，避免改错对象）

| # | 实体 | 入口 | 行号 | CSS 前缀 | 与本次关系 |
|---|---|---|---|---|---|
| **A** | **全部游戏排行全屏浮窗** | `openPlaytimeAllWindow` | `:16289-16360` | `.sglv-ptwin-*` | 🎯 **本次改造目标** |
| B | 游戏搜索详情浮窗 | `showDetailPopup` | `:6819-7119` | `.sglv-detail-*` | 可作为数据源复用 |
| C | 信息侧边栏 SGIS | `openSgis` 系列 | `:19428-28688` | `.sgis-*` | ⭐ **数据金矿（兄弟闭包）** |
| D | 游戏收藏浮窗 | — | 已剥离到 `sglv-game-collection-2.0.0.lib.js` | — | 桥接范例（`CollectionHost :9335-9436`） |
| E | 用户档案浮窗 | — | `:24360-24469` | `.sgis-profile-*` | SGIS 内部 |

### 1.2 目标浮窗（A）当前结构

```
#sglv-pt-all-overlay.sglv-ptwin-overlay     (:16294, z-index:1000004)
└─ .sglv-ptwin                                (:16297, 94vw×90vh, max-width:1560px)
   ├─ .sglv-ptwin-head                        标题(标题图标+T.ptAllTitle+titleSuffix) + 关闭
   ├─ .sglv-ptwin-tabs                        (:16302)
   │   ├─ [data-tab=all]      → mountPlaytimeAllList      (:15654)
   │   ├─ [data-tab=family]   → createFamilyCompareSection(:14723)  [懒挂载]
   │   └─ [data-tab=calendar] → mountPlaytimeCalendar     (:15872)  [懒挂载, v2.20.0 新增]
   └─ .sglv-ptwin-body
```
CSS 定义 `:4695-4846`（约 88 条规则，浮窗壳 `:4696-4715` / 月历 `:4759-4846`）。

### 1.3 15 项已确认缺口

| # | 缺口 | 证据 | 影响 |
|---|---|---|---|
| 1 | **浮窗内零图表** — Pareto 折线 / 活跃度分层 / 热力图全留在面板 Tab | `:16333` 只挂 `mountPlaytimeAllList` | 浮窗退化为"放大版列表" |
| 2 | **无 KPI 摘要** — HERO 5 卡片不在浮窗 | `:15419` 仅面板调用 | 缺少"一眼看全" |
| 3 | **数据维度单一** — 只有 ownedGames + 家庭对比 + 入库时间 | — | 成就/价格/评测/徽章完全不可达 |
| 4 | Tab 注册是硬编码 if-else 链 | `:16321-16332` 建 pane + `:16349-16359` 切换，两处 | 加 Tab 需改双处 |
| 5 | **无浮窗状态对象** — `sortAsc`/`hideUnplayed`/`page`/`query` 全是闭包变量 | `:15656-15664`, `:15881` | 无法跨 Tab 联动 / 无法持久化 |
| 6 | 视图态关窗即丢 | `:16290-16291` 先 `old.remove()` | 无法多窗口对比 |
| 7 | 仅 Esc 关闭，无快捷键体系 | `:16315` | — |
| 8 | 搜索仅 `name.toLowerCase().includes()` | `:15801` | 未复用全局拼音搜索 `:6335-7119` |
| 9 | 无导出 CSV/JSON（导出在 `:18774` 但未接浮窗筛选态） | — | — |
| 10 | 家庭对比逐成员 API，6 人家庭首切有等待 | `:14802+` | — |
| 11 | 硬编码尺寸（`94vw`/`1560px`/`PAGE_SIZE=50`） | `:4698`, `:15655` | — |
| 12 | 无 RTL / 无障碍（aria/role） | — | — |
| 13 | 浮窗相关设置项 = **0** | — | 全部硬编码不可配 |
| 14 | 点击月份不同步列表筛选 | — | Tab 间无联动 |
| 15 | 代码内无任何 TODO/FIXME，技术债未标注 | grep 仅 4 处无关文案 | — |

### 1.4 2.20.0 体积回落真相（消除误判）

2.20.0 比 2.11.51 小 358KB（−16.5%），**唯一原因是收藏模块剥离**，非功能删减：

| 动作 | 行数 | 证据 |
|---|---|---|
| 删除内联收藏块 | **−7,170** | `build-2.20.0.js:72` `splice()` |
| 替换为架构注释 | +13 | `build-2.20.0.js:57-71` |
| 新增 v2.20.0 功能（i18n 15 键 + CSS + 月历 + 三 Tab） | +845 | 推算 |

浮窗本身**不但没删，反而新增了第 3 个 Tab**。

---

## 2. 借鉴源 A：steam-friend-manager 1.5.3

### 2.1 架构定位

零依赖、零构建的 IIFE 单文件（`1.5.3.js:32`），7 个 PART 段，手写 SVG 字符串渲染。**与 SGLV 同源同构**，可移植性极高。

> ⚠️ **版本陷阱**：`1.5.3.pre.js`（13,637 行）是 **i18n 源**（`isZh` 出现 552 次），`1.5.3.js`（13,476 行）是 **zh-CN 编译产物**（`isZh` 0 次）。**借鉴代码从 `.js` 取更干净，但改动要回写 `.pre.js`**。

### 2.2 ⭐ 可直接抄的组件（按 ROI 排序）

| 优先级 | 组件 | 位置 | 说明 |
|---|---|---|---|
| 🔴 P0 | `createModal(opts)` | `1.5.3.js:1610` | 20 项参数化弹窗工厂，10+ 浮窗入口全部收敛 |
| 🔴 P0 | `h(tag, props, children)` | `1.5.3.js:1460` | hyperscript DSL，支持 style 对象 / `on*` 事件 / CSS 变量自动 setProperty |
| 🔴 P0 | `esc(s)` | `1.5.3.js:1451` | 5 字符 HTML 转义（含 `'`） |
| 🔴 P0 | `CSS_STYLES` 的 `:root` 变量段 | `1.5.3.js:252` | 14 个 `--sfd-*` 令牌，可整段改造为 `--sglv-*` |
| 🔴 P0 | `_concurrentPool` | `1.5.3.js:2700` | 429 自动降速（×0.7）+ 指数退避，**实战验证过** |
| 🔴 P0 | `withCache(opts, fetcher)` | `1.5.3.js:1348` | TTL 缓存装饰器 + **在途请求去重**（点路径 state） |
| 🟡 P1 | `svgGridLines({...})` | `1.5.3.js:1762` | 网格线 + Y 轴刻度一次性生成 |
| 🟡 P1 | `pieSlicePath(cx,cy,r,start,angle)` | `1.5.3.js:1754` | 饼图扇区弧形 path |
| 🟡 P1 | `dashTip` / `dashBindTip` | `1.5.3.js:5160-5176` | 成熟 tooltip：内容缓存 + 四向翻转避让 |
| 🟡 P1 | `_debouncedWriter` | `1.5.3.js:4899` | 写盘防抖 + `beforeunload` 冲刷 |
| 🟢 P2 | `createMetricCard` | `1.5.3.js:1523` | KPI 卡片工厂，3 布局变体 |
| 🟢 P2 | `createPagination` | `1.5.3.js:1571` | 支持页码输入直达 |
| 🟢 P2 | `toast.{success,error,...}` | `1.5.3.js:1898` | 单例 + 双定时器防竞态 |
| 🟢 P2 | `logger.{error,warn,silent}` | `1.5.3.js:1926` | 三级日志：error 弹 toast / warn 仅 console |
| 🟢 P2 | `downloadCSV` | `1.5.3.js:4393` | 带 BOM + 时间戳文件名 |
| 🟢 P2 | `ICONS` + `_S` 常量 | `1.5.3.js:115-167` | SVG path 字典 + 笔画前缀复用 |

### 2.3 createModal API 完整参数表

| 参数 | 默认 | 作用 |
|---|---|---|
| `id` | 必填 | 弹窗唯一 id + 注册表键 |
| `titleHtml` / `headerContent` | — | 标题（HTML 串或自定义节点） |
| `headerActions` | `[]` | 关闭按钮左侧的自定义按钮数组 |
| `width` / `height` | `1100` / `700` | 固定尺寸 |
| `zIndex` | `504` | 分层（触发按钮 500 / tooltip 9999） |
| `persistent` | `false` | ⭐ `true` = 不自动移除，调用方控显隐 |
| `showProgress` | `false` | 内置进度条 |
| `exclusions` | `[]` | 外部点击关闭的白名单选择器 |
| `noOutsideClick` | `false` | 禁用遮罩点击关闭 |
| `maximizable` | `false` | 显示展开/收起（**按内容自然尺寸展开**，上限 96vw/96vh） |
| `onClose` | — | 生命周期回调 |
| `scrollSelector` | — | 滚轮劫持目标，防 Steam 页面滚动穿透 |

**返回**：`{ overlay, header, body, progressEl, progressBarEl, close, destroy }`

### 2.4 ⚠️ 明确不能照搬的 4 个缺口

| 缺口 | 证据 | 浮窗必须自行补齐 |
|---|---|---|
| **无 ESC 关闭** | Modal 层无 ESC，全局仅 1 处（`:11120`）用于关闭下拉 | ESC 关闭浮窗 |
| **无拖拽移动** | 头部仅 `user-select:none`（`:263`） | 浮窗应可拖拽 |
| **无位置记忆** | 无 localStorage 位置持久化 | 开窗恢复上次位置 |
| **无多实例栈** | `_modalRegistry` 单实例按 id 覆盖（`:1621-1625`） | 至少支持"关窗保留筛选态" |

### 2.5 值得记住的 6 条实战经验

| # | 经验 | 位置 |
|---|---|---|
| 1 | **GM 请求必须校验 2xx**：429/403/5xx 的错误体不能当成功数据下发，状态码留在 message 供并发池识别 | `:1735-1738` |
| 2 | **Tooltip 不能用 innerHTML 比较**：浏览器把 `style="#94a3b8"` 序列化成 `rgb(...)`，永远不等 → 每次 mousemove 重建。须与上次**源串**比较 | `:5160` |
| 3 | **堆叠柱图上界算法**：必须取"成员跨层累加列和"而非单格峰值，否则柱总高超界被裁 | `:6708-6715` |
| 4 | **access_token 从 DOM 提取 + HTML 实体解码**（`&amp;` `&quot;` `&lt;` `&gt;`） | `:1939-1995` |
| 5 | **缓存版本迁移必须同步清内存镜像**：仅清持久层会导致脏值被重新写回 | `:2776-2778` |
| 6 | **缓存镜像 + `navigator.storage.persist()`**：防浏览器压力下驱逐 IndexedDB | `:1196-1210` |

---

## 3. 借鉴源 B：steam-portal + steam-game-library

### 3.1 定位

| 项目 | 定位 | 强项 |
|---|---|---|
| `steam-portal` | React 19 + Vite 6 + ECharts 5 + idb | **派生分析引擎**最丰富（`services/analysis` 7 个 + `services/price` 13 个） |
| `steam-game-library` | React 19 + ECharts 6 + idb | **导入解析 + 成就体系 + 好友监控**最完备 |

> ⚠️ **架构假设必须替换**：两项目均依赖 Vite proxy（`/api/steamweb`）绕 CORS 与国内 DNS 劫持（`steam-web-api.ts:5`）——**油猴脚本无法起代理**，全部改用 `GM_xmlhttpRequest` + `@connect`。

### 3.2 端点能力清单（浮窗可用 vs 需鉴权）

| 端点 | 用途 | 鉴权 | SGLV 是否已有 |
|---|---|---|---|
| `store.../api/appdetails` | 游戏全字段 + 7 个 `has*` 派生标记 | 免 | ✅ `:23446` |
| `store.../appreviews/{id}?json=1` | 评测摘要 + 列表 | 免 | ✅ `:28007` |
| `ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002` | **全球成就完成率（rarity 权威源）** | 免 | ✅ `:23945` |
| `store.../api/dlcforapp` | DLC 列表 | 免 | ❌ |
| `store.../wishlist/profiles/{sid}/wishlistdata` | 愿望单 | 🔒 cookie | ⚠️ 有 `wishlist` Tab |
| `store.../api/storesearch` | 商店搜索 | 免 | ❌ |
| `steamcommunity.../market/search/render/?appid=753` | **卡牌市场价格** | 部分 | ⚠️ 有勋章 Tab |
| `api.augmentedsteam.com/app/{id}/v2` | **HLTB 时长 / WSGF / 在线人数** | 免 | ✅ `@connect` 已白名单 |
| `api.augmentedsteam.com/similar/{id}/v2` | **More Like This**（sprating 0-100） | 免 | ✅ `@connect` 已白名单 |
| `cheapshark.com/api/1.0/games?steamAppID=` | **免 Key 真实史低** | 免 | ✅ `@connect` 已白名单 |
| `steamcardexchange.net` | 卡牌数量 | 免 | ✅ `@connect` 已白名单 |
| `IFamilyGroupsService/*` | 家庭组 | 🔒 access_token | ✅ 家庭 Tab |

> 💡 **好消息**：`@connect` 白名单已含 `api.augmentedsteam.com`、`api.cheapshark.com`、`steamcardexchange.net`、`api.isthereanydeal.com`、`steam-tracker.com`——**绝大多数增强端点无需新增白名单**。

### 3.3 可直接移植的算法（零依赖纯函数）

| 算法 | 公式要点 | 参考位置 |
|---|---|---|
| ⭐ **卡牌掉落推断** | 前 120 分钟 30min/张，之后速度**减半**；与 `badge.level × ceil(totalCards/2)` 取 max | `steam-kit/src/utils/card-drop.ts:112-154` |
| ⭐ **折扣周期预测** | 相邻折扣间隔均值 → 最小二乘回归 → `stdev < avg×0.2 → high` 置信 → 夏促/冬促季节性加成 | `steam-portal/services/analysis/predictionEngine.ts:77-263` |
| ⭐ **「你没解锁的最稀有3个」** | 按 `globalPercent` 升序取未解锁 Top3；分档 <1% 传说 / <5% 史诗 / <20% 稀有 / <50% 精良 | `steam-portal/services/steam/achievements.ts:96-112` |
| 好评率分级 | ≥95 sky / ≥80 emerald / ≥70 lime / ≥50 amber / ≥30 red-400 / else red-500 | `steam-game-library/steam/reviewApi.ts:87-112` |
| 好友库存对称差 | `Map.has()` 双集合对称差 O(n+m)，appid 统一 `Number()` | `steam-game-library/steam/friendInventoryService.ts:1-11` |
| 好友动态事件 | 快照 diff → `online/offline/game_start/game_switch/game_end`；**退游延迟二次确认**避免误报 | `steam-game-library/steam/friendActivityService.ts:1-12` |
| 消费效率 | `avgPricePerHour` / `bestValue` / `worstValue` / `dustRate` | `steam-portal/services/analysis/libraryAnalysisEngine.ts:44-60` |
| 多货币解析 | 符号表**按长度降序**匹配（防 `$` 抢先）；欧/美格式判别 `lastComma > lastDot` | `steam-game-hub-2.0/services/expenseAnalytics.ts:117-195` |

### 3.4 熔断 + 过期缓存兜底（**强烈建议照搬**）

`steam-kit/src/client/internal/InternalWebAPIClient.ts` 的三层保护：

| 机制 | 实现 | 行号 |
|---|---|---|
| **预约槽位限流** | 在 sleep **前**更新 `lastRequestTime`，防并发 worker 同时触发 | `:125-144` |
| **端点级熔断** | 连续 3 次失败 → 熔断 5min（按路径前 2 段分 key）；熔断中**返回过期缓存而非空** | `:149-182`, `:262-271` |
| **非 JSON 防护** | Content-Type 非 `application/json` → 抛错（防 HTML 错误页导致 `Unexpected token '<'`） | `steam-kit/src/client/retry.ts:92-101` |
| **同 URL 去重** | `pendingRequests: Map<url, Promise>` | `:100`, `:255-259` |

> 这套基础设施直接决定浮窗在 Steam 波动时是"白屏"还是"疯狂重试"。用 `GM_xmlhttpRequest` 替换 fetch 即可，逻辑逐字照搬。

### 3.5 必须知道的踩坑

| # | 坑 | 位置 |
|---|---|---|
| 1 | `appdetails` **不支持逗号分隔批量**（`?appids=1,2,3` 只返回第一个） | `InternalWebAPIClient.ts:336-338` |
| 2 | store 域全局限流 **300 req/5min**，建议内部再限 100 req/5min | `internal-steam-api-adoption-analysis.md:188,211` |
| 3 | Steam 对**无成就系统的游戏返回 400**，应视为"无成就"而非错误 | `steam-portal/services/steam/achievements.ts:68-71` |
| 4 | Steam API 响应**不统一**：`GetOwnedGames` 有 `response` 包装，`GetPlayerAchievements` 是 `playerstats`（无包装）→ 硬编码解包得 undefined | `steam-game-hub-2.0/apps/web/src/lib/api-transport.ts:326-330` |
| 5 | `rtimeLastPlayed` 秒/毫秒双兼容：`< 1e10` 视为秒需 ×1000，否则变 1970-01 | `steam-portal/services/analysis/careerEngine.ts:144-156` |
| 6 | 家庭组 API 需 **access_token 而非 API Key** | `steam-game-library/services/familyService.ts:9-10` |
| 7 | ITAD key **不可硬编码**（SGLV 脚本曾硬编码） | `docs/SGLV_USERJS_BORROWING_ANALYSIS.md:310` |

---

## 4. 借鉴源 C：steam-game-hub-2.0

### 4.1 ⭐ 最高价值资产：价格稳定性量化管线

`packages/data-core/src/analysis/priceStability.ts`（703 行，移植自 AetherSwap Python，**零依赖纯函数**）：

```
IQR离群清洗 → CV变异系数 → R²趋势拟合 → EMA7/30+布林带 → VWAP → 百分位 → 市场状态分类
```

| 环节 | 公式 / 阈值 |
|---|---|
| IQR 清洗 | `effectiveIqr = max(IQR, max(0.5, mean×0.05))`，`TRIM_RATIO=0.1` |
| **动态 CV 阈值** | `price ≤ 15 → 0.08`；`≥100 → 0.04`；中间线性插值 —— **低价品松、高价品严** |
| 线性回归 | `slope = (nΣxy − ΣxΣy) / (nΣx² − (Σx)²)`；`R² = 1 − SS_res/SS_tot` |
| 布林带 | `width = max(2·sd, mid×0.02)` 防零宽 |
| 鲁棒趋势 | 中位数过滤（偏离 >30% 剔除）→ `slope/mean`；`dynamicSensitivity`: `<5→0.015, <50→0.008, else 0.004` |
| 市场状态 | `R² > 0.6 → (slope>0 ? RISING : FALLING)`，否则 `STABLE`；`reasons ≥ 3 → CHAOS` |
| **史低三分类** | `current/historicalLow`：`<0.98 → NEW_LOW`；`≤1.05 → MATCH_LOW`；else `REGULAR` |
| 样本降级 | `count < 10 \|\| dailyPrices < 5 → UNKNOWN`，仅报百分位 |
| 性价比评分 | 百分位30% + CV20% + 趋势15% + 折扣20% + 交易状态15% |

配套：`libraryAnalytics.ts:31` `NEW_LOW_WINDOW_DAYS=7`；`:29` `PROXY_MARKUP=1.15`（代购）、`:37` 9 个优先区域。

### 4.2 图表主题层（142 行零依赖）

`apps/web/src/lib/chart-theme.ts` — 浮窗最佳借鉴对象：

| 导出 | 内容 |
|---|---|
| `STEAM_COLORS` | primary `#66c0f4` / cyan `#06d6a0` / green `#1db954` / orange `#f0ad4e` / purple `#a855f7` / red `#e74c3c` |
| `STEAM_CHART_UI` | bg `rgba(22,32,44,0.95)` / text `#c7d5e0` / gridLine `rgba(102,192,244,0.06)` |
| `steamTooltipConfig()` | 通用 tooltip（支持字符串/函数 formatter） |
| `steamGridConfig()` / `steamXAxisConfig()` / `steamYAxisConfig()` | 默认 `top30/right20/bottom30/left60` |

> 📌 **对 SGLV 的启示**：SGLV 已有 `SGLV_THEMES` 注册表（v2.11.40，`:4944-4871`）+ 紫/蓝双主题，但**图表色散落在各处**。应把 `chart-theme.ts` 的思路并入 `SGLVCharts.PALETTE`。

### 4.3 可移植纯函数包（6 包中 5 个零 React 依赖）

| 包 | 内容 | 移植价值 |
|---|---|---|
| `data-core` | types/parsers/importers/matchers/currency/migration/**analysis** 全量 re-export + 30+ 便捷函数 | ⭐⭐⭐⭐⭐ |
| `shared` | `cn` `debounce` `formatNumber` `formatPlaytime` `concurrentPool` `twoPhaseFetch` `makeThrottledProgress` | ⭐⭐⭐⭐⭐ |
| `career-core` | `normalizeDate` `normalizeAmount` `makeTransactionUid` `dedupeTransactions` `mergeCrossReports` | ⭐⭐⭐⭐ |
| `achievement-core` | `syncGameAchievements` `batchSyncAchievements` **`buildIncrementalCandidates`**（P0 最近游玩→P1 部分完成→P2 超7天，`STALE_DAYS_DEFAULT=7`） | ⭐⭐⭐⭐ |
| `sync-core` | `withRetry`（指数退避上限 10s）、`fetchWithTimeout`、`safeParseJson`、`mergeFieldStrategy`（时长取 max） | ⭐⭐⭐⭐ |
| ~~`auth-service`~~ | 服务端鉴权 + 加密存储 | ❌ 浏览器浮窗不可用 |

### 4.4 成就分析 6 函数（可直接抄）

`apps/web/src/services/achievement-analytics.ts`：

| 函数 | 行号 | 能力 |
|---|---|---|
| `computeCompletionRate` | `:106-162` | 完成率 + perfectGames + inProgress/notStarted 分桶 |
| `findRarestAchievements` | `:218-245` | `0 < globalPercent < 5%`，按升序（最稀有在前） |
| `computeCompletionDistribution` | `:173-206` | 5 桶：`0-25 / 25.01-50 / 50.01-75 / 75.01-99.99 / 100` |
| `buildUnlockTimeline` | `:256-279` | 按 `YYYY-MM` 分组（`unlocktime` 秒 ×1000） |
| `findPerfectGames` | `:289-315` | `percentage ≥ 100`，`completedAt = max(unlocktime)` |
| `computeUnlockVelocity` | `:326-390` | `perDay = count/30`；星期 7 桶 + 小时 24 桶取 argmax |

### 4.5 四项目共同空白 = 浮窗的护城河

| 能力 | 状态 | 价值 |
|---|---|---|
| **连续月活跃 streak** | ❌ 三仓库 grep 零命中 | 高 |
| **年度游戏判定** | ❌ 零命中 | 高 |
| **首玩日期 / 里程碑** | ❌ 零命中 | 中高 |
| **时长每日本地采样** | ❌ hub 的 `calculateYearlyPlaytime:269-288` 自承"根据 lastPlayed 估算"，**把所有时长归到当前年份** | 是上面三项的前置 |

> 💡 **机会**：SGLV 是常驻脚本，可每次打开采集一次 `(Date.now(), totalMinutes)` 快照落 IndexedDB，长期累积后即可算出**真实**的每日时长 → streak / 年度游戏 / 里程碑。**这是脚本相对一次性导入工具的天然优势**。

---

## 5. 能力矩阵：已具备 vs 缺口

| 数据维度 | SGLV 现状 | SGIS 是否已有 | 浮窗可否复用 | 缺口 |
|---|---|---|---|---|
| 游玩时长 | ✅ `computePlaytimeStats:15021`、`calcPlaytimeDist:14344` | ✅ | ✅ 同闭包 | 每日分解 |
| 入库时间 | ✅ `buildCalibratedAcquiredMap:9103` | ✅ | ✅ 同闭包 | — |
| 家庭组 | ✅ `createFamilyCompareSection:14723` | ✅ | ✅ 同闭包 | 重叠矩阵/雷达未接 |
| 成就 | ✅ `computeMyAchievements:10189` | ✅ `renderAchievements:23963` | ⚠️ **兄弟闭包，需桥接** | 稀有度分档/时间线/速度 |
| 评测 | ✅ `fetchReviews:28007` | ✅ | ⚠️ **需桥接** | 好评率分级/直方图 |
| 价格 | ✅ `computeBadgeValueScores:20153` | ✅ 价格 Tab | ⚠️ **需桥接** | 价格稳定性管线（hub 703 行） |
| 徽章 | ✅ | ✅ | ⚠️ **需桥接** | 掉落推断/挂卡收益 |
| 消费 | ⚠️ 部分 | — | ❌ | 每小时成本/吃灰率 |
| 相似推荐 | ❌ | — | ❌ | More Like This |
| streak/年度游戏 | ❌ | ❌ | ❌ | **三仓共同空白** |

---

## 6. 架构方案：浮窗 2.0

### 6.1 核心设计决策

| 决策 | 方案 | 理由 |
|---|---|---|
| **D1 桥接而非搬迁** | 新增 `SGLV_ANALYTICS_HOST`（仿 `CollectionHost:9335-9436`），把 SGIS 的 6 个纯函数挂出去 | 9,260 行搬迁风险极高；`CollectionHost` 已有成功先例且 `apiVersion=1` 契约稳定 |
| **D2 Tab 注册表化** | `const PTW_TABS = [{key,label,icon,mount}]`，循环生成按钮 + pane | 加Tab 从"改2处"变"加1行配置" |
| **D3 视图状态对象** | `const view = {tab,page,query,sortKey,sortAsc,hideUnplayed,hideShared}` 传入所有 mount | 解锁跨 Tab 联动 + 持久化 |
| **D4 复用面板分析段** | `renderPlaydataHero:15419` / `renderPlaydataConcentration:15457` / `renderPlaydataActivity:15530` / `renderPlaydataTopSection:15596` 已是纯 `(container, data)` 函数，**零面板耦合**，直接挂为第 4 个 Tab | 约 20 行代码搬进 Pareto 折线 + 活跃度分层 + 5 KPI |
| **D5 图表交互层独立** | `SGLVChartTooltip` 事件委托层，不改 `SGLVCharts`（保持无状态纯函数） | `SGLVCharts` 已服务 7+ 消费方，改动风险扩散 |
| **D6 组件层渐进替换** | 先给浮窗加 ESC/拖拽/位置记忆三项（friend-manager 缺失项），暂不整体替换为 `createModal` | 保持最小改动原则 |
| **D7 时长快照采集** | 每次开浮窗写 `(ts, totalMinutes)` 到 IDB `ptDailySamples`，滚动 90 天 | 为 streak/年度游戏铺路 |

### 6.2 目标 Tab 结构

```
┌─ .sglv-ptwin-head ────────────────────────────────── [拖拽把手] [导出CSV] [最大化] [关闭] ┐
│  游戏数据分析中心                                                    数据更新于 xxx    │
├─ .sglv-ptwin-tabs ──────────────────────────────────────────────────────────────────────┤
│ [总览] [全部游戏] [家庭对比] [入库月历] [成就] [价格] [价值] [趋势] │ ← 目标 8 Tab       │
├─ .sglv-ptwin-body ──────────────────────────────────────────────────────────────────────┤
│  Tab1 总览（新增·零新增依赖）：                                                          │
│    ├─ HERO 5 KPI（总时长/中位数/游玩率/吃灰率/每小时成本）← renderPlaydataHero:15419 │
│    ├─ 时长集中度 Pareto 折线 ← renderPlaydataConcentration:15457 + SGLVCharts.lineChart│
│    ├─ 活跃度分层条 ← renderPlaydataActivity:15530（可点击钻取 → Tab2 带filter）      │
│    └─ 价值榜 Top20（含吃灰标识）← renderPlaydataTopSection:15596                        │
│  Tab2 全部游戏：现有列表 + 升级拼音搜索 + 联动筛选 + 行内 sparkline                     │
│  Tab3 家庭对比：现有 + 重叠矩阵 + 成员雷达（hub:1000/1065 算法）                      │
│  Tab4 入库月历：现有 + 年份热力总览 + 点击联动 Tab2                                     │
│  Tab5 成就（新增·桥接）：完成率环形 + 稀有度分档 + 未解锁最稀有 Top5 + 解锁时间线        │
│  Tab6 价格（新增·桥接）：当前/史低价 + 稳定性评分 + 折扣曲线 + 预测窗口                 │
│  Tab7 价值（新增·桥接）：徽章评分 + 挂卡进度 + 卡牌市场估价                             │
│  Tab8 趋势（新增）：streak / 年度游戏 / 首玩日期 / 里程碑（依赖 D7 长期累积）           │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. 开发规划

### 7.1 阶段划分（建议 5 个 Sprint）

| Sprint | 主题 | 任务 | 产出 | 预估 |
|---|---|---|---|---|
| **S1** | **地基**（解阻碍 2/4） | T1.1 `SGLV_ANALYTICS_HOST` 桥接<br>T1.2 Tab 注册表化<br>T1.3 视图状态对象 + 持久化<br>T1.4 浮窗三件套（ESC/拖拽/位置记忆） | 浮窗骨架可扩展，SGIS 数据可达 | 1 天 |
| **S2** | **总览 Tab**（最低成本见效） | T2.1 挂载 HERO 5 KPI<br>T2.2 挂载 Pareto 折线<br>T2.3 挂载活跃度分层（带钻取）<br>T2.4 挂载 Top20<br>T2.5 `SGLVChartTooltip` 事件委托层 | 浮窗从"列表"变"仪表盘" | 1 天 |
| **S3** | **维度 Tab**（核心价值） | T3.1 成就 Tab（稀有度分档 + 时间线 + 速度）<br>T3.2 价格 Tab（移植 `priceStability.ts` 核心 6 函数）<br>T3.3 价值 Tab（掉落推断 + 挂卡进度）<br>T3.4 卡牌掉落推断 + More Like This | 三大维度落地 | 2-3 天 |
| **S4** | **差异化**（护城河） | T4.1 时长每日快照采集（IDB）<br>T4.2 streak / 年度游戏 / 首玩日期<br>T4.3 里程碑徽章系统 | 全网独有能力 | 2 天（+长期累积） |
| **S5** | **体验收口** | T5.1 拼音搜索接入<br>T5.2 导出 CSV/JSON 接浮窗筛选态<br>T5.3 浮窗设置卡片（默认 Tab/排序/过滤记忆）<br>T5.4 移动端/窄屏适配 + aria 无障碍 | 可发布版本 | 1 天 |

**总计约 8-9 天开发**（不含长期数据累积）。

### 7.2 P0/P1/P2 能力清单

#### 🔴 P0 — Sprint 1-2 必做

| # | 能力 | 数据依赖 | 参考实现 | 难度 |
|---|---|---|---|---|
| 1 | Tab 注册表化 | — | — | ⭐ |
| 2 | 视图状态对象 + 持久化 | — | — | ⭐ |
| 3 | HERO KPI 进浮窗 | ownedGames | `SGLV:15419` | ⭐ |
| 4 | Pareto 集中度折线 | ownedGames | `SGLV:15457` + `SGLVCharts.lineChart:12792` | ⭐ |
| 5 | 活跃度分层（可钻取） | ownedGames | `SGLV:15530` | ⭐ |
| 6 | ESC / 拖拽 / 位置记忆 | — | friend-manager `createModal:1610` 补齐 | ⭐⭐ |
| 7 | 图表 tooltip 交互层 | — | friend-manager `dashTip:5160` | ⭐⭐ |
| 8 | 拼音搜索接入 | — | `SGLV:6335-7119` | ⭐ |

#### 🟡 P1 — Sprint 3 核心价值

| # | 能力 | 数据依赖 | 参考实现 | 难度 |
|---|---|---|---|---|
| 9 | 成就稀有度分档（<1%<5%<20%<50%） | `globalAchievements`（已有） | hub `achievement-analytics.ts:218` | ⭐⭐ |
| 10 | 「未解锁的最稀有 Top5」 | 同上 | portal `achievements.ts:96-112` | ⭐ |
| 11 | 成就解锁时间线 | `achievements` | hub `achievement-analytics.ts:256-279` | ⭐⭐ |
| 12 | 成就获取速度（星期/小时分布） | 同上 | hub `achievement-analytics.ts:326-390` | ⭐⭐ |
| 13 | **史低三分类 + 新史低窗口** | 价格数据 | hub `priceStability.ts:356-365`（0.98/1.05）、`libraryAnalytics.ts:31`（7天） | ⭐ |
| 14 | **价格稳定性评分** | 历史价格序列 | hub `priceStability.ts:148-365` | ⭐⭐⭐ |
| 15 | 折扣周期预测（等打折） | 历史折扣 | portal `predictionEngine.ts:77-263` | ⭐⭐⭐ |
| 16 | 好评率分级 | `fetchReviews`（已有） | portal `reviewApi.ts:87-112` | ⭐ |
| 17 | 卡牌掉落推断 | `GetBadges` scarcity | `steam-kit/utils/card-drop.ts:112-154` | ⭐⭐ |
| 18 | 挂卡提醒（未满级徽章） | badges | portal `steam/badges.ts:441` | ⭐ |
| 19 | 家庭组成员重叠矩阵 + 雷达 | 家庭数据（已有） | hub `family-service.ts:1000,1065` | ⭐⭐ |

#### 🟢 P2 — Sprint 4-5

| # | 能力 | 数据依赖 | 备注 |
|---|---|---|---|
| 20 | 时长每日快照采集 | ownedGames | D7 基础 |
| 21 | 连续月活跃 streak | 快照累积 | **三仓空白** |
| 22 | 年度游戏判定 | 快照累积 | **三仓空白** |
| 23 | 首玩日期 / 里程碑 | 快照累积 | **三仓空白** |
| 24 | More Like This 推荐条 | Aug Steam | sprating 0-100 |
| 25 | 每小时成本 / 吃灰率榜 | 价格 + 时长 | portal `libraryAnalysisEngine.ts:44-60` |
| 26 | 代购省 ¥ 提示 | 多区域价 + 汇率 | hub `libraryAnalytics.ts:270-285`（1.15 系数） |
| 27 | 导出 CSV/JSON | — | 接浮窗筛选态 |
| 28 | 浮窗设置卡片 | — | 默认 Tab / 排序 / 过滤记忆 |
| 29 | 熔断 + 过期缓存兜底 | — | 移植 `InternalWebAPIClient:149-182` |
| 30 | 图表主题收敛到 `SGLVCharts.PALETTE` | — | 借 hub `chart-theme.ts` |

---

## 8. 风险与红线

| # | 风险 | 等级 | 缓解 |
|---|---|---|---|
| R1 | **SGIS 桥接引入 ReferenceError** | 🔴 高 | 历史上已出 `getGameIconUrl is not defined` / `xpPercent is not defined` 两起同类事故（`SGLV:19440-19444`、`:57-59` CHANGELOG）。桥接必须在**目标闭包求值时已填充**后才能使用，加防御性 `typeof === 'function'` 断言 |
| R2 | store 域限流 300 req/5min | 🔴 高 | 熔断 + 预约槽位限流 + 过期缓存兜底（`InternalWebAPIClient` 三件套）；新增 Tab 默认懒加载 |
| R3 | **再次外部化导致功能全失** | 🔴 高 | 2.11.44 因受限网络内联 → 2.20.0 又剥离，反复一次。**浮窗是核心 UX，禁止外部化为独立 @require** |
| R4 | 端点返回结构变化 | 🟡 中 | 每层做 `?.` 降级；熔断时显示"数据源可能已变更"提示 |
| R5 | 9,260 行 SGIS 触碰回归 | 🟡 中 | 桥接**只读不改造**，SGIS 侧零改动 |
| R6 | 浮窗性能（大库 2000+ 游戏 × 8 Tab） | 🟡 中 | Tab 懒挂载（现有机制延续）+ 列表分片渲染（沿用 `:3986-3988` setTimeout 逐格让出）+ 图片懒加载 |
| R7 | 引入 ECharts/Chart.js | 🟢 低 | **不做**。`@connect` 已 31 项，新增 CDN = 新增失败面；`SGLVCharts` 已够用 |
| R8 | ToS 红线 | 🔴 高 | 禁止 `/checkout/*`、`/account/setcountry`、`/account/removelicense`、`/wizard/*`、`addfreebundle`、`/mobileconf/*` —— 全是"刷免费领游戏/改区"类 |
| R9 | SteamID 敏感信息 | 🟡 中 | 仅本地存储不上传（hub 已有结论 `docs/SGLV_USERJS_BORROWING_ANALYSIS.md:314`） |

---

## 9. Sprint 1 任务卡（可直接开工）

| 任务 | 文件/位置 | 前置 | 验收标准 |
|---|---|---|---|
| **T1.1** 数据桥 | 新增 `SGLV_ANALYTICS_HOST` 于 `:9326` 段后 | SGIS 侧导出 6 个纯函数 | `fetchGlobalAchievements` / `fetchReviews` / `computeMyAchievements` / `fetchAppDetailsExtra` / `computeBadgeValueScores` 可从浮窗调用；加 `typeof` 防御 |
| **T1.2** Tab 注册表 | 改 `:16302-16332` | 无 | `PTW_TABS` 数组 + 循环生成；加 Tab 只需 1 行配置 |
| **T1.3** 视图状态 | 改 `:15656-15664`、`:16289` | T1.2 | `view` 对象贯穿所有 mount；`storage.getPtWinView/setPtWinView` 持久化 |
| **T1.4** 浮窗三件套 | 改 `:16294-16320` | 无 | ESC 关闭 ✓；头部 `draggable` 移动 ✓；位置存 `storage` 并在下次开窗还原 ✓ |
| **T2.1-2.4** 总览 Tab | 新增 Tab 配置 + 挂 4 个已有函数 | T1.1-1.3 | 5 KPI + Pareto 折线 + 分层条 + Top20 全部渲染；分层点击跳转 Tab2 并带 filter |
| **T2.5** tooltip 层 | 新增 `SGLVChartTooltip` | — | 折线/柱/环形 hover 显示数值；四向翻转避让视口；对照 `dashTip:5160` 的源串缓存技巧 |

---

## 10. 关键参考索引

| 主题 | 文件:行号 |
|---|---|
| 目标浮窗 | `steam-game-library-viewer-2.20.0.user.js:16289-16360` |
| 面板 4 分析段 | 同上 `:15419` / `:15457` / `:15530` / `:15596` |
| 图表库 | 同上 `:12701-13111`（`SGLVCharts`） |
| 主题层 | 同上 `:4944-4871`（`SGLV_THEMES`） |
| TTL 缓存表 | 同上 `:7473-7498`（24 项） |
| 并发池 | 同上 `:7262-7301`（`sglvSmartPool`） |
| 桥接范例 | 同上 `:9335-9436`（`CollectionHost`） |
| SGIS 侧边栏 | 同上 `:19428-28688`（11 Tab / 9,260 行） |
| SGIS Tab 定义 | 同上 `:20585-20598` |
| friend-manager 弹窗工厂 | `steam-friend-manager-1.5.3.js:1610` |
| friend-manager 并发池 | 同上 `:2700` |
| friend-manager tooltip | 同上 `:5160-5176` |
| 价格稳定性管线 | `steam-game-hub-2.0/packages/data-core/src/analysis/priceStability.ts:148-365` |
| 成就分析 6 函数 | `steam-game-hub-2.0/apps/web/src/services/achievement-analytics.ts:106-390` |
| 图表主题 | `steam-game-hub-2.0/apps/web/src/lib/chart-theme.ts:9-141` |
| 卡牌掉落推断 | `steam-kit/src/utils/card-drop.ts:112-154` |
| 熔断 + 限流兜底 | `steam-kit/src/client/internal/InternalWebAPIClient.ts:125-182` |
| 折扣周期预测 | `steam-portal/src/services/analysis/predictionEngine.ts:77-263` |

---

*分析完成于 2026-10-13 · 建议下一步：确认 Sprint 1 范围 → 生成 Task PRD → 执行*
