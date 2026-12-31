# 游戏数据浮窗 · 模块化重构开发计划

> **代号**：PTW（PlayTimeWindow）
> **基线**：`steam-game-library-viewer-2.20.0.user.js`（28,727 行 / 1.82 MB）
> **前置**：`docs/game-data-floating-window-analysis.md`（借鉴分析）
> **日期**：2026-10-13
> **核心目标**：**主脚本瘦身 + 功能解耦 + 单一数据源**

---

## 0. 核心设计原则（先定规矩）

| # | 原则 | 具体约束 |
|---|---|---|
| **P1** | **主脚本只留"壳"** | 主脚本不含任何 Tab 渲染逻辑，只保留：入口函数 + 桥接对象 + 降级提示 |
| **P2** | **数据单一来源** | 一切数据经 `PTW_HOST` 桥接获取，Tab **禁止**自己发请求、禁止自己读 `state` |
| **P3** | **框架与功能分离** | 浮窗框架（Tab 注册/状态/生命周期）与功能模块（各 Tab）是两个独立库，可独立升级 |
| **P4** | **契约版本化** | 沿用 `CollectionHost.apiVersion` 模式：`apiVersion` 不匹配即拒绝初始化并降级 |
| **P5** | **优雅降级** | 任一库加载失败 → 对应 Tab 显示"不可用"提示，**其余 Tab 正常**（不做全或无） |
| **P6** | **依赖只增不改** | 新功能一律加到外部库；主脚本的 `@require` 行数只增在"新增库"时，不因功能增长而变 |
| **P7** | **可测试性** | 每个 Tab 的 mount 函数是纯 `(container, ctx) => void`，ctx 由框架注入，可单测 |

---

## 1. 现状量化：能拆走多少

### 1.1 浮窗逻辑精确边界（实测行号）

| 函数 | 行号区间 | 行数 | 去向 |
|---|---|---|---|
| `createFamilyCompareSection` | `:14723-14888` | 166 | → `ptw-tab-family` |
| `renderPlaytimeTab` | `:15080-15103` | 24 | → `ptw-tab-family`（面板侧调用改桥接） |
| `ptRefreshPlaytime` | `:15298-15340` | 43 | → `ptw-core` |
| `ptGetAcquiredMap` | `:15343-15363` | 21 | → `ptw-core` |
| `ptFetchMemberPlaytime` | `:15373-15390` | 18 | → `ptw-tab-family` |
| `renderPlaydataHero` | `:15419-15454` | 36 | → `ptw-tab-overview` |
| `renderPlaydataConcentration` | `:15457-15501` | 45 | → `ptw-tab-overview` |
| `renderPlaydataActivity` | `:15530-15592` | 63 | → `ptw-tab-overview` |
| `renderPlaydataTopSection` | `:15596-15650` | 55 | → `ptw-tab-overview` |
| `mountPlaytimeAllList` | `:15654-15862` | 209 | → `ptw-tab-all` |
| `mountPlaytimeCalendar` | `:15872-16285` | 414 | → `ptw-tab-calendar` |
| `openPlaytimeAllWindow` | `:16289-16360` | 72 | → `ptw-framework`（重写为壳） |
| `CSS_PLAYDATA` | `:4659-4870` | 211（21.8 KB） | → `ptw-framework` |
| **合计** | | **1,377 行 / ~22 KB+** | |

### 1.2 收益预估

| 指标 | 当前 | 重构后 | 变化 |
|---|---|---|---|
| 主脚本行数 | 28,727 | **~27,100** | −1,600（−5.6%） |
| 主脚本体积 | 1.82 MB | **~1.79 MB** | −30 KB（CSS 迁出） |
| **后续每加 1 个 Tab** | 主脚本 +200~400 行 | **主脚本 0 行** | ⭐ 核心收益 |
| 功能代码位置 | 主脚本 IIFE 平铺 | 独立库，按 Tab 拆分 | 可并行开发/独立回滚 |
| 单文件编译改动风险 | 全文件 | 只动壳与桥接 | 大幅降低 |

> 💡 **真正的价值不是这次减 1,600 行，而是把"加功能"从"改主脚本"变成"加一个 Tab 配置"。** 未来 5 个新 Tab（成就/价格/价值/趋势）合计约 2,500 行，全部落在外部库，主脚本零增长。

---

## 2. 目标架构：三层 + 单向数据流

```
┌──────────────────────────────────────────────────────────────────────┐
│  主脚本 steam-game-library-viewer-2.21.0.user.js（壳，~27,100 行）      │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ ① PTW_HOST 桥接对象（~260 行，只读契约）                        │  │
│  │    ├─ 数据: getOwnedGames / getAcquiredMap / getGlobalAchievements │ │
│  │    │        fetchReviews / fetchAppDetailsExtra / getBadges      │ │
│  │    ├─ 工具: SGLVCharts / h / escHtml / T / ICONS / cacheGet/Set  │ │
│  │    └─ 服务: SGLVCore（并发池/熔断/IDB/PCC，由 @require 提供）    │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                            ↓ init(PTW_HOST)                          │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ ② sglv-ptw-framework.lib.js（框架，~700 行）                     │  │
│  │    ├─ Tab 注册表 + 懒挂载 + 生命周期                             │  │
│  │    ├─ 视图状态对象（持久化 + 跨 Tab 联动）                        │  │
│  │    ├─ 浮窗外壳（ESC/拖拽/位置记忆/最大化/导出）                  │  │
│  │    ├─ CSS_PLAYDATA（211 行迁入）                                 │  │
│  │    └─ 图表 tooltip 事件委托层                                    │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                            ↓ PTW.registerTab({key,mount})            │
│  ┌────────────┬────────────┬────────────┬────────────┐               │
│  │tab-overview│ tab-all    │ tab-family │tab-calendar│  ← 4 个功能库 │
│  │  ~320 行   │  ~230 行   │  ~200 行   │  ~440 行   │               │
│  └────────────┴────────────┴────────────┴────────────┘               │
│  后续新增（放独立库，主脚本 0 增长）:                                │
│  ┌────────────┬────────────┬────────────┬────────────┐               │
│  │tab-achieve │tab-price   │ tab-value  │tab-trend   │               │
│  └────────────┴────────────┴────────────┴────────────┘               │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.1 数据流规则（可维护性的核心）

| 规则 | 说明 |
|---|---|
| **单向** | Tab → `PTW_HOST` → 主脚本；Tab 之间**禁止**互相调用 |
| **无状态 Tab** | Tab 的 mount 函数不持有跨调用状态，所有可变状态存 `ctx.view` |
| **请求去重** | 同一 appId 的并发请求由 `PTW_HOST` 层去重，Tab 只管 await |
| **缓存统一** | TTL 全部走 `PTW_HOST.cacheGet/cacheSet`（复用主脚本 24 项 `CACHE_TTL`） |
| **错误隔离** | 任一 Tab 的 mount 抛错 → 仅该 pane 显示错误卡片，其余 Tab 不受影响 |

---

## 3. `PTW_HOST` 桥接契约（唯一的边界）

### 3.1 契约定义

```js
// 主脚本内，CollectionHost 之后（:9440 附近）新增
const PTW_HOST = {
    apiVersion: 1,              // ⭐ 版本号：不匹配即拒绝 init

    // ---- 数据访问（只读）----
    getOwnedGames: () => state.ownedGames,
    getActiveSteamId,
    isGameOwnedByMe,
    getShowFamilyShared: () => storage.getShowFamilyShared(),

    // 时长快照与入库时间（pt* 系列，仅桥接不搬走）
    getPlaytimeSnapshot: () => ptSnapLoad(),
    applySnapshotToGames: ptSnapApplyToGames,
    getAcquiredMap: (force) => ptGetAcquiredMap(force),
    refreshPlaytime: (force) => ptRefreshPlaytime(force),

    // SGIS 侧边栏能力（跨闭包，必须经 SGLV_API 中转 —— 历史上出过两次 ReferenceError）
    getGlobalAchievements: (appId) => SGLV_API.fetchGlobalAchievements?.(appId),
    getPlayerAchievements: (appId) => SGLV_API.fetchPlayerAchievements?.(appId),
    getReviews:             (appId) => SGLV_API.fetchReviews?.(appId),
    getAppDetailsExtra:     (appId) => SGLV_API.fetchAppDetailsExtra?.(appId),
    getBadgeValueScores:    (badges, markets) => SGLV_API.computeBadgeValueScores?.(badges, markets),
    getFamilyInfo:          () => fetchFamilyInfo(),

    // ---- 服务（新增 Tab 的数据自取能力，走 SGLVCore 已有的限流/熔断）----
    services: {
        getAppDetails:       (appId) => fetchJson(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=schinese&filters=categories`),
        getStoreReviews:      (appId) => fetchJson(`https://store.steampowered.com/appreviews/${appId}?json=1&filter=summary&language=schinese&purchase_type=all&day_range=999999`),
        getGlobalAchvPercents:(appId) => fetchJson(`https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002/?gameid=${appId}`),
        getAugmentedAppData:  (appId) => fetchJson(`https://api.augmentedsteam.com/app/${appId}/v2`),
        getSimilarGames:      (appId) => fetchJson(`https://api.augmentedsteam.com/similar/${appId}/v2?count=15`),
        getCheapSharkDeals:   (appId) => fetchJson(`https://www.cheapshark.com/api/1.0/games?steamAppID=${appId}`),
    },

    // ---- 工具 ----
    SGLVCharts, h, escHtml, T, ICONS, isZh,
    showToast: sglvToast,
    cacheGet, cacheSet, cacheDelete, cacheTTL: CACHE_TTL,
    getGameIconUrl, getPosterGood, formatLastPlayedShort,
    renderPagination, paginate,

    // ---- 构建期工具（框架必需，主脚本不便外置）----
    buildListToolbar, hbarRow, createSkeleton, emptyHtml,

    // ---- 主题 ----
    getThemeId: () => state.ui?.themeId || 'purple',
    accent: SGLVCharts?.accent,
};
```

### 3.2 SGIS 侧能力的桥接注意事项（🔴 高风险点）

历史事故：`getGameIconUrl is not defined`（`:19440-19444`）、`xpPercent is not defined`（CHANGELOG `:57-59`）。

**规则**：
1. SGIS 是独立 IIFE 兄弟闭包（`:19434`），其内部函数**必须**经 `SGLV_API` 挂载，浮窗**禁止**裸引用
2. 所有桥接成员用 `?.` 可选调用 + `typeof === 'function'` 双重防御
3. 在 `init` 时做一次**能力探测**，缺失的能力登记为 unavailable，对应 Tab 显示"该数据源不可用"

```js
// 框架侧能力探测
const MISSING = [];
Object.entries(REQUIRED).forEach(([k, fn]) => {
    if (typeof fn !== 'function') MISSING.push(k);
});
```

### 3.3 契约稳定性规则

| 规则 | 说明 |
|---|---|
| **只增不改** | 已发布成员不改语义；废弃用 `deprecated: true` 标记并保留 2 个版本 |
| **新增必带默认值** | 新成员在 `apiVersion` 不变时也可为 `undefined`，消费方必须容错 |
| **主脚本侧实现** | 桥接对象**只做转发**，不含业务逻辑，保证主脚本瘦身 |
| **单测** | 桥接契约快照测试：成员名单 + 类型，变更需显式更新快照 |

---

## 4. 框架库 `sglv-ptw-framework.lib.js` 设计

### 4.1 模块结构（~700 行）

| 模块 | 行数 | 职责 |
|---|---|---|
| `PTW` 命名空间与常量 | 40 | apiVersion、默认 Tab、状态键 |
| `createWindow(opts)` | 130 | 浮窗外壳：header/tabs/body、ESC、拖拽、位置记忆、最大化 |
| `TabRegistry` | 110 | 注册表 + 懒挂载 + 生命周期 + 错误隔离 |
| `ViewState` | 90 | 状态对象 + 持久化 + 订阅通知（跨 Tab 联动） |
| `ChartTooltip` | 140 | 事件委托 tooltip 层（对照 friend-manager `dashTip:5160`） |
| `CSVExport` | 90 | 导出（对照 `downloadCSV:4393`，带 BOM + 时间戳） |
| CSS 注入 | 211 | 原 `CSS_PLAYDATA` 迁入 |
| 初始化与降级 | 60 | `init(host)` 握手 + 失败降级 |

### 4.2 框架 API

```js
window.SGLVPTW = {
    version: '1.0.0',
    apiVersion: 1,

    init(host) {
        // 1. 校验 apiVersion
        if (!host || host.apiVersion !== 1) { return false; }
        // 2. 能力探测，登记不可用项
        // 3. 恢复上次视图状态
        // 4. 注册降级 UI（库未加载时主脚本会调 showFallback）
        return true;
    },

    registerTab({ key, label, icon, order, mount, requires = [] }) {
        // requires 声明依赖的 HOST 能力，缺失则该 Tab 显示"数据源不可用"
    },

    open(options) { /* 打开浮窗 */ },
    close() { /* 关闭 */ },
    isAvailable() { /* 框架是否可用 */ },

    // 供 Tab 使用
    ctx: { view, host, tooltip, exportCSV, registry },
};
```

### 4.3 视图状态对象（解锁跨 Tab 联动）

```js
view = {
    tab: 'overview',           // 当前 Tab
    page: 1,                   // 当前分页
    query: '',                 // 搜索词
    sortKey: 'playtime',       // 排序键
    sortAsc: false,            // 升降序
    hideUnplayed: false,       // 隐藏未游玩
    hideShared: false,         // 隐藏家庭共享
    personalOnly: false,       // 仅个人游戏
    acquiredMap: null,         // 入库时间缓存引用
    layerFilter: null,         // 活跃度分层钻取过滤
}
```

**联动示例**（这正是当前做不到的）：

| 触发 | 效果 |
|---|---|
| 总览 Tab 点击"活跃度分层：轻度玩家" | 切到全部游戏 Tab + `view.layerFilter='light'` + 工具栏显示过滤 chip |
| 月历 Tab 点击 2026-03 | 切到全部游戏 Tab + `view.acquiredMonth='2026-03'` |
| 全部游戏 Tab 手动清除过滤 | 月历 Tab 高亮同步解除 |

### 4.4 浮窗外壳增强（补齐 friend-manager 的 4 个缺口）

| 能力 | 实现 |
|---|---|
| ESC 关闭 | `document.addEventListener('keydown')`，仅当浮窗可见 |
| 拖拽移动 | header `mousedown` 捕获 + `transform: translate()` |
| 位置记忆 | `view.winPos = {x, y, w, h}` 持久化，下次开窗还原（限视口内） |
| 多实例保护 | 单实例：已打开则 focus，不重复创建（比 `createModal` 的"关闭旧的"体验更好） |

---

## 5. 功能 Tab 库清单与工作分配

| 库 | Tab | 迁出内容 | 行数 | 依赖能力 |
|---|---|---|---|---|
| `ptw-tab-overview` | 总览 | `renderPlaydataHero/Concentration/Activity/TopSection` | ~320 | `getOwnedGames`, `SGLVCharts` |
| `ptw-tab-all` | 全部游戏 | `mountPlaytimeAllList` | ~230 | `getOwnedGames`, `renderPagination` |
| `ptw-tab-family` | 家庭对比 | `createFamilyCompareSection`, `ptFetchMemberPlaytime` | ~200 | `getFamilyInfo` |
| `ptw-tab-calendar` | 入库月历 | `mountPlaytimeCalendar` | ~440 | `getAcquiredMap` |
| `ptw-tab-achievements` | 成就（**新**） | 稀有度分档 / 时间线 / 速度 | ~380 | `getGlobalAchievements` |
| `ptw-tab-price` | 价格（**新**） | 移植 `priceStability.ts` 核心 | ~420 | `services.getAugmentedAppData` |
| `ptw-tab-value` | 价值（**新**） | 掉落推断 / 挂卡进度 / 卡牌估价 | ~300 | `getBadgeValueScores` |
| `ptw-tab-trend` | 趋势（**新**） | streak / 年度游戏 / 首玩日期 | ~350 | `getOwnedGames` + 快照 |

**关键收益**：后 4 个新 Tab 全部是外部库新增，**主脚本 0 增长**。

---

## 6. 开发计划（6 阶段）

### Phase 0：契约冻结（0.5 天）

| 任务 | 产出 |
|---|---|
| T0.1 冻结 `PTW_HOST` 契约 v1（成员名单 + 类型） | 契约文档 + 快照文件 |
| T0.2 探测 SGIS 哪些能力可经 `SGLV_API` 挂出 | 能力矩阵（可用 / 需改 / 不可用） |
| T0.3 定义 `requires` 能力声明规范 | 规范文档 |

**验收**：契约快照文件入库；SGIS 能力矩阵确认「成就/评测/价格/徽章」四类均可达。

---

### Phase 1：框架库 + 桥接（2 天）

| 任务 | 文件 | 依赖 | 验收 |
|---|---|---|---|
| T1.1 `PTW_HOST` 桥接对象 | 主脚本 `:9440` 附近 | T0.1 | 87 个 `SGLV_API.*` 导出清点完成，桥接对象仅转发无逻辑 |
| T1.2 框架骨架 + createWindow | 新建 `script_libs/sglv-ptw-framework.lib.js` | T1.1 | ESC/拖拽/位置记忆/最大化四项可用 |
| T1.3 TabRegistry + 错误隔离 | 同上 | T1.2 | 注册 3 个假 Tab，抛错 Tab 不影响其他 |
| T1.4 ViewState + 持久化 | 同上 | T1.3 | 刷新页面后状态还原 |
| T1.5 CSS 迁入（211 行） | 同上 | T1.2 | 样式一致，无视觉回归 |
| T1.6 降级路径 | 主脚本 + 框架 | T1.2 | 库未加载 → 主脚本显示"功能库未加载"提示卡，**不白屏** |

**验收**：`window.SGLVPTW.isAvailable() === true`；3 个假 Tab 注册成功；人为抛错不影响其他 Tab。

---

### Phase 2：存量迁移（2.5 天）

| 任务 | 迁出行数 | 验收 |
|---|---|---|
| T2.1 `ptw-tab-all` ← `mountPlaytimeAllList` | 209 | 功能与迁移前完全一致 |
| T2.2 `ptw-tab-calendar` ← `mountPlaytimeCalendar` | 414 | 同上，含二级缓存 gridCache/tlBodyCache |
| T2.3 `ptw-tab-family` ← `createFamilyCompareSection` | 184 | 同上 |
| T2.4 `ptw-tab-overview` ← 4 个 renderPlaydata* | 199 | 同上 + Pareto 折线正常 |
| T2.5 主脚本清理 | **−1,377 行** | 主脚本降至 ~27,100 行 |

**迁移纪律**：
- **纯搬运，不改逻辑**。除依赖替换（`state.ownedGames` → `host.getOwnedGames()`）外一行不改
- 迁移后主脚本侧的 `renderPlaytimeTab` 改为调 `PTW.open()`，保留面板 Tab 兼容
- 每个 Tab 迁移后做**视觉 diff**（改前改后截图）

---

### Phase 3：新能力（4 天）

| 任务 | 内容 | 借鉴源 |
|---|---|---|
| T3.1 ChartTooltip 事件委托层 | 对照 `dashTip:5160`，含源串缓存 + 四向翻转 | friend-manager |
| T3.2 `ptw-tab-achievements` | 稀有度分档（<1/<5/<20/<50%）、时间线、获取速度 | hub `achievement-analytics.ts:106-390` |
| T3.3 `ptw-tab-price` | 移植 `priceStability.ts` 核心 6 函数 + 史低三分类（0.98/1.05）+ 新史低窗口（7天） | hub `priceStability.ts:148-365` |
| T3.4 `ptw-tab-value` | 卡牌掉落推断 + 挂卡进度 + 徽章评分 | `steam-kit/card-drop.ts:112-154` |
| T3.5 拼音搜索接入 | 替换 `name.toLowerCase().includes()` | 主脚本 `:6335-7119` |
| T3.6 导出 CSV 接浮窗筛选态 | 复用 `:18774` 导出逻辑 | 主脚本 |

---

### Phase 4：差异化（3 天 + 长期累积）

| 任务 | 内容 |
|---|---|
| T4.1 时长每日快照采集 | 每次开浮窗写 `(ts, totalMinutes)` 到 IDB，滚动 90 天 |
| T4.2 streak / 年度游戏 / 首玩日期 | 基于 T4.1 的真实每日时长（**三仓共同空白**） |
| T4.3 里程碑徽章 | 100h / 500h / 全成就 / 连续月活跃等 |

---

### Phase 5：收口与发布（1 天）

| 任务 | 验收 |
|---|---|
| T5.1 浮窗设置卡片 | 默认 Tab / 默认排序 / 过滤记忆，存 `storage` |
| T5.2 窄屏适配 + aria 无障碍 | 1280px 以下可用；关键节点 role/aria-label |
| T5.3 熔断 + 过期缓存兜底 | 移植 `InternalWebAPIClient:149-182`，模拟 Steam 429/500 验证 |
| T5.4 契约快照测试 | 桥接成员变更需显式更新快照 |
| T5.5 文档 + CHANGELOG | 架构图 + 新版本能力清单 |

**总计约 13 天开发**（不含 T4 长期数据累积）。

---

## 7. 风险与对策

| # | 风险 | 等级 | 对策 |
|---|---|---|---|
| **R1** | **外部库加载失败** | 🔴 高 | 已在 2.11.44→2.20.0 反复一次（受限网络下 `@require` 静默失败）。对策：**Phase 1 T1.6 强制做降级路径**——库未加载时主脚本显示明确提示卡而非白屏；**灰度期先内联发布一个版本验证，再切外部化** |
| **R2** | SGIS 桥接 ReferenceError | 🔴 高 | 历史上两次同类事故。对策：`?.` + `typeof` 双重防御；`init` 时能力探测；桥接成员全部经 `SGLV_API` |
| **R3** | store 域限流 300 req/5min | 🔴 高 | 熔断 + 预约槽位限流 + 过期缓存兜底；新 Tab 默认懒加载（首开不发请求） |
| **R4** | 迁移期视觉回归 | 🟡 中 | Phase 2 纪律「纯搬运」+ 每 Tab 截图 diff |
| **R5** | 桥接契约膨胀 | 🟡 中 | `requires` 声明式依赖 + 契约快照测试；禁止为单个 Tab 往契约塞业务函数 |
| **R6** | 主脚本瘦身不彻底 | 🟡 中 | Phase 2 验收硬指标：`−1,377 行`；超额删除需说明理由 |
| **R7** | 大库性能（2000+ 游戏 × 8 Tab） | 🟡 中 | Tab 懒挂载 + 分片渲染（沿用 `:3986-3988` setTimeout 让出）+ 图片懒加载 |
| **R8** | 引入 ECharts/Chart.js | 🟢 低 | **不做**。`@connect` 已 31 项，新增 CDN = 新增失败面；`SGLVCharts` 已够用 |
| **R9** | ToS 红线 | 🔴 高 | 禁止 `/checkout/*`、`/account/setcountry`、`/wizard/*` 等 |
| **R10** | 多库版本失配 | 🟡 中 | 所有库统一 `apiVersion: 1`；框架 init 失败即全 Tab 降级，但**每个 Tab 库独立校验**（单库版本问题只影响单 Tab） |

---

## 8. 发布策略（对抗 R1 的关键）

因为历史上已被 `@require` 静默失败坑过一次，采用**两阶段发布**：

| 阶段 | 做法 | 目的 |
|---|---|---|
| **阶段一（2.21.0-beta）** | 框架与 Tab **先内联**发布，但代码结构按库组织（文件用 `// ==== PTW-TAB-ALL ====` 分区） | 验证重构无回归，同时观察是否有 `@require` 环境问题 |
| **阶段二（2.21.0）** | 各分区原样抽为独立库，改 `@require` | 确认行为一致后再瘦身 |
| **回滚** | 保留 2.20.x；阶段二若发现问题立即回退 | 风险可控 |

> 借鉴 2.11.44 的教训：**内联 ↔ 外部化的反复消耗的是用户信任**。两阶段把一次性风险拆成两次小验证。

---

## 9. 关键指标验收

| 指标 | 目标 |
|---|---|
| 主脚本行数 | 28,727 → **≤27,100** |
| 主脚本体积 | 1.82 MB → **≤1.79 MB** |
| 主脚本 Tab 渲染逻辑 | **0 行** |
| 新增 1 个 Tab 的主脚本改动 | **0 行** |
| Tab 库加载失败时的影响面 | **仅该 Tab** |
| 桥接成员 `typeof === 'function'` 覆盖率 | **100%** |
| 浮窗可用性（库全挂） | 明确降级提示，**不白屏** |

---

## 10. 参考索引

| 主题 | 位置 |
|---|---|
| 浮窗现状 | 主脚本 `:16289-16360` |
| 桥接范例（CollectionHost） | 主脚本 `:9335-9436` |
| 握手降级范例 | 主脚本 `:9439-9446` |
| 存量迁移源（1,377 行） | 主脚本 `:14723-16421` + `:4659-4870` |
| core 库 API（并发池/熔断/IDB/PCC） | `script_libs/sglv-core.lib.js` 尾部 `api` 对象 |
| 收藏库 init 握手范例 | `script_libs/sglv-game-collection-2.0.0.lib.js:1396` |
| friend-manager tooltip | `steam-friend-manager-1.5.3.js:5160-5176` |
| friend-manager 并发池 | 同上 `:2700` |
| 价格稳定性管线 | `steam-game-hub-2.0/packages/data-core/src/analysis/priceStability.ts:148-365` |
| 成就分析 6 函数 | `steam-game-hub-2.0/apps/web/src/services/achievement-analytics.ts:106-390` |
| 卡牌掉落推断 | `steam-kit/src/utils/card-drop.ts:112-154` |
| 熔断 + 限流兜底 | `steam-kit/src/client/internal/InternalWebAPIClient.ts:125-182` |

---

*计划完成于 2026-10-13 · 下一步：Phase 0 契约冻结 → 生成 Task PRD*
