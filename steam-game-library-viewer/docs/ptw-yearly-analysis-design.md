# PTW「年度分析」Tab 设计与可行性分析

> **基线**：`steam-game-library-viewer` v2.58.0（PTW 10 Tab：总览 / 库分析 / 库价行情 / 游玩分析 / 全部游戏 / 家庭对比 / 成就 / 游玩足迹 / 价值 / 入库月历）
> **参考**：Steam 年度回顾长图（全成就代表作 / 年度全成就 + 4 KPI / 偏好雷达 / 近三年表 / 每月全成就）+ 时间追踪类看板（折线 / 热力 / 排行 / 均值线）
> **日期**：2026-12-17
> **状态**：已实施（主脚本 v2.59.0 / PTW Tab 库 3.4.0）
>
> **实施后记（与初稿的差异，以本节为准）**：
> - 偏好雷达：经实测 `game-db-v1.2.json` 仅 97/1757（6%）条目带 genres，无法支撑品类雷达 → 改为
>   **「解锁稀有度偏好」雷达**（神话/传说/稀有/少见/常见，按当年解锁成就的全球解锁率分档），数据 100% 本地可得、口径诚实。
> - P3 不只是导入 JSON：宿主新增 `getReplayYear(year)`（同源 store 页读取年度回顾 SSR，非 store 页 GM 尽力而为），
>   并保留「导入 steam-replay-dashboard JSON」兜底；契约快照 122→123。标签名未在 UI 展示（导出只有 tag id/权重）。
> - 全成就判定沿用既有 `ACH_WALL_MIN_ACTIVE=5`；稀有阈值沿用 `ACH_RARE_PCT=5`（与成就 Tab 同源）。
> - 实施测试：`test-ptw-yearly-algo.js`（47 项）、`smoke-ptw-runtime.js` 10 Tab、`verify-ptw-deps` 已补录 tab-yearly；`verify-all-ptw.sh` 全绿。

---

## 0. 结论摘要

| 问题 | 结论 |
|---|---|
| 能不能做？ | **能**。核心数据 SGLV 已经躺在本地：`ACH_REAL` 的每成就解锁时间 `items[3]`、每游戏 `completedAt`、`deep().perfect/rarestOwned/calendar`、`getAcquiredMap()` 入库日期、`ownedGames` 库快照 |
| 新增 Tab 还是改足迹？ | **推荐新增「年度」Tab（key `yearly`，组 `analysis`）**；**不要**把「游玩足迹」改成年度页。足迹基于 90 天本地采样（`PT_HISTORY_DAYS=90`），撑不起 2022–2026 跨年；它是差异化（streak/采样热力/里程碑），应保留 |
| 最大短板 | Steam Web API 只有**累计时长**，没有历史「年度时长」。能做的是「成就驱动的年度叙事」；若要对齐官方回顾的年度总时长/月曲线，需要第二数据源：**同源抓 Steam 年度回顾 SSR**，或**导入 `steam-replay-dashboard` 导出的 JSON**（Phase 3，可选增强） |
| 视觉基调 | 参考图：黑金 Hero 大数字 + 4 KPI 卡（同比箭头）+ 全成就宽卡（封面右淡出）+ 雷达/环形/月柱 + 轻量卡片网格；全部走 `--sglv-*` 主题令牌，适配明暗主题 |
| 主要代价 | 新增 Tab 需同步 5 处清单/校验（见 §6）；新增纯函数与单测；`ACH_REAL` 需增强年份聚合（不新增 PTW_HOST 成员） |

---

## 1. 数据可行性盘点（口径诚实是前提）

| 年度模块 | 数据源 | 现状 | 可用性 |
|---|---|---|---|
| 年度解锁成就数 | `ACH_REAL.detail(appid).items`：`[api, name, unlocked, unlockAt(ms), pct, flags]` | ✅ 已落 IDB，含解锁时间 | 直接聚合（按 `unlockAt` 年/月） |
| 年度稀有成就数 | 同上 `pct`（建议门槛：全球完成率 ≤10%，配置常量） | ✅ | 直接聚合；`pct<0` 未评级不计 |
| 年度全成就游戏数 | `computeItemsStats` 产出的 `completedAt`；`deep().games[].completedAt` | ✅ `deep()` 已有 | 按年过滤；`perfect` 判定沿用现有 `missing===0 && active>=ACH_WALL_MIN_ACTIVE` |
| 全成就代表作卡 | `deep().perfect` + `detail().items/defs`（最稀有成就图标 + pct） | ✅ 本地；点评率/价格需可选 API | 卡片本地可渲染；评价%/国区价走已缓存 API，懒加载 |
| 每年「玩过/活跃游戏」 | 无 Steam 年度启动数据 | ⚠️ 只能用「当年有成就解锁的游戏数」近似，或 `last_played` 年份（只覆盖最后启动） | **必须注明口径**，不叫「玩过的游戏」；或在 Phase 3 接入年度回顾后替换为真实值 |
| 每年「首次游玩」 | 本地 `firstSeen` 仅覆盖采样期 | ❌ 历史不可得 | 不做该指标；可用「首次解锁成就」年份替代并注明 |
| 年度偏好雷达 | `gameDb`（含 `genres` 字段，覆盖有限）/ 详情缓存 genres / Steam appdetails | ⚠️ 覆盖率不一，全量抓取贵 | 优先本地 genres，覆盖率不足 3 轴时回退到「行为 5 维」（`computeInsightData` 维度，按年子集重算）并标注 |
| 每月节奏柱状 | `items` 的 `unlockAt` / `completedAt` 按月分桶 | ✅ | 图 A：每月解锁成就；可切图 B：每月全成就 |
| 年度解锁日历热力 | `unlockAt` 日聚合 | ✅ | 可选折中：年历 12×31 格 / 周×星期热力，均来自成就解锁日 |
| 年度入库 | `getAcquiredMap()`（`acquiredTime`） | ✅ 已有（入库月历在用） | 按年统计新增入库 + Top 游戏 |
| 年度时长 / 月时长曲线 | 无年度粒度（本地 `playtimeHistory` 仅 90 天） | ❌ | **不硬造**；只展示「近 90 天采样」并标「本地采样」；官方曲线靠 Phase 3 |

> 口径纪律：所有年度数值必须带「基于 N 款已同步成就游戏 / 已解锁 M 个成就」的覆盖率说明；`unknown` 不渲染成 0。

---

## 2. 方案对比：新增 Tab vs 改造足迹

| 维度 | A. 新增「年度」Tab（推荐） | B. 改造「游玩足迹」为「足迹分析」 |
|---|---|---|
| 数据口径 | 跨年成就/全成就/入库，与足迹解耦 | 足迹核心是 90 天采样增量，年度靠成就，二者模型冲突 |
| 对现有功能影响 | 0（足迹/游玩分析不动） | 需重写 streak/采样/里程碑/首玩，回归面大，测试 `test-ptw-streak-algo` 受影响 |
| 导航成本 | Tab 10→11，`analysis` 组 3→4；标签名用短文案「年度」 | Tab 数不变；但「分析/足迹/成就」三个名字更易混 |
| 差异化 | 年度叙事 = 可晒的亮点 | 足迹的「采样诚实性/连击」被稀释 |
| 实施风险 | 低（新文件/新 IIFE，软依赖失败可降级） | 中高（改稳定 Tab 内部结构与语义） |
| 联动 | 年度页点年份/游戏 → 可跳「成就」或「全部游戏」筛选 | 可内置，但耦合更重 |

**决策**：做 **A**。足迹页只做两处小联动（不重写）：① 年度游戏块支持切年（已有 `yearRanking` 纯函数，传年份即可）；② 年度 Tab 的「成就解锁日历」可跳足迹「采样日历」对照。

---

## 3. 信息架构（`yearly` Tab）

注册：`key:'yearly'`, `label:'年度'`（en `Yearly`）, `order:22`, `group:'analysis'`（插在库价行情 18 与游玩分析 25 之间）。
`requires: ['achReal','getOwnedGames','ICONS','isZh','escHtml','T']`
`softRequires: ['getAcquiredMap','SGLVCharts','computeInsightData','getGameIconUrl','getPosterGood','getReviewSummary','getSteamRegionPrice']`

### 3.1 页面骨架（桌面宽窗 / 窄窗自动单列）

```
┌ 年度 [2022][2023][2024][2025][2026●]   数据覆盖：已同步 55/103 款成就 ┐
├ HERO（黑金渐变）                                                     │
│    46 款全成就   +21 款 · 同比 +84%  （ laurel 用 CSS/SVG 光晕 ）     │
├ KPI 4 卡（数值 + 同比小箭头 + 副文案）                               │
│ 解锁成就 2,188(+499) | 稀有成就 194(+11) | 全成就 46(+21) | 年度入库 22 │
├ 左侧 2fr                         │ 右侧 1fr                            │
│ ① 全成就代表作（宽卡列表）       │ ② 我的游戏偏好（雷达，6 轴）        │
│   封面 / 名称 / 达成日 / 最稀有  │    genres 覆盖率不足→行为 5 维       │
│   % 全球解锁 / 评价% / 价格(懒)  │ ③ 每年入库 Top（横向条形）          │
│ ④ 每月节奏（柱状：成就/全成就切换，│ ⑤ 历年年表（近 5 年表，可点选年）   │
│   均值虚线 + 最高月高亮）        │                                    │
│ ⑥ 解锁日历热力（12 个月 × 日，可选）│                                    │
└──────────────────────────────────┴────────────────────────────────────┘
```

- **年份条**：2022…当前年，复用 `steam-replay-dashboard` 的连续年份规则；无数据年份也留标签（置灰），默认当前年，选择写入 PTW 视图态。
- **空状态**：无成就缓存时显示「先同步成就」CTA + 仍展示入库/库基线可用块；有部分缓存显示覆盖率，不显示假 0。
- **全成就代表作卡**：最多 5-8 张，字段：`cover`（`getPosterGood`/library hero→capsule 回退）、名称、`unlocked/active`、达成日期 `completedAt`、最稀有成就 icon + `rarestPct% 全球解锁`、可选评价% / 国区价（仅卡片进入可视区懒取，24h 缓存）。点击卡 → 复用现有游戏详情弹窗 / 成就 Tab。
- **每月节奏**：默认「每月解锁成就」，切换「每月全成就」；参考图 3 的「均值线 + 当前柱标注」；tooltip 显示数量 + 当月 Top2 游戏。
- **年度偏好雷达**：数据口径切换器 `品类偏好`（genres 计数，若有）⇄ `行为画像`（按年活跃游戏子集算 5 维，复用 `computeInsightData` 算法维度定义）；标签注明来源，避免把「库整体偏好」误当「年度偏好」。
- **历年年表**：行=年，列=解锁成就 / 稀有成就 / 全成就 / 入库 / 有成就解锁的游戏；当前年高亮；点击行切年。

### 3.2 视觉规范（对齐 PTW 主题系统）
- 只用 `--sglv-surface / --sglv-accent / --sglv-success / --sglv-amber / --sglv-text*`，禁用硬编码色（亮暗主题联动）。
- 卡片圆角 12–14px、1px 低对比描边、内边距 14–16px；网格 `repeat(auto-fit,minmax(300px,1fr))`，与 `play` Tab 同套响应式。
- 数字 `font-variant-numeric: tabular-nums`；同比增量用 ▲/▼ + 颜色，但颜色不单独承载语义（附文字）。
- 图表：柱/折线/环形优先生态内 `SGLVCharts`（自带主题色与 tooltip 约定）；雷达/热力沿用 `play/streak` 的自绘 SVG 写法；`prefers-reduced-motion` 下禁动画。
- 无 emoji 图标：用 `ICONS.*` 或内联 SVG 线性图标。

---

## 4. 计算层设计（纯函数 + 缓存）

不新增 `PTW_HOST` 成员（避免 `ptw-host-contract` 升级）；扩展现有 `ACH_REAL.deep()` 返回对象（向后兼容）：

```js
// 新增纯函数（放 ACH_PARSE，随 deep() 缓存一次算完）
achYearSummary(rows) -> {
  [year]: {
    unlocked, rare, perfect, activeGames,              // 年度 KPI（口径见上）
    monthlyUnlocked: number[12], monthlyPerfect: number[12],
    perfectGames: [{ appid, name, active, unlocked, completedAt, rarestPct, rarestName, rarestApi }],
    calendarDays: { 'YYYY-MM-DD': n },                 // 年度解锁日历
    topGames: [{ appid, name, unlocked, rare }]        // 按当年解锁数排序
  }
}
```

- 时间钳制：`unlockAt` 在未来（> now+1d）或 `< 2010` 脏值剔除（沿用 `completedAt` 同口径）。
- 稀有阈值：`pct >= 0 && pct <= 10`（常量 `RARE_PCT` 可调；与成就 Tab 既有「稀有」口径核对后单源）。
- 年份范围：`Math.min(2022, minYear)` → 当前年（Steam 回顾自 2022 起；成就缓存可能更早，按真实最早解锁年起步）。
- 入库聚合：`getAcquiredMap()` 按 `acquiredTime` 年/月分桶（现有入库月历已做，抽纯函数复用）。
- 结果按 `ACH_REAL._deepCache` 的版本/时间戳缓存；单次 O(所有 items) 线性，一次打开 Tab 只算一次。
- 单测：新增 `test-scripts/test-ptw-yearly-algo.js`（fixtures 覆盖跨年、脏时间、稀有阈值边界、完美判定、空月、入库分桶、年份连续补全）。

---

## 5. 联动与指标口径（写进 UI 小字）

| 展示名 | 口径 | 备注 |
|---|---|---|
| 解锁成就 | 当年 `unlocked=1` 且 `unlockAt` 在当年的成就数 | 不含隐藏/未来脏值 |
| 稀有成就 | 上述中 `global_pct ≤ 10` | 未评级不算 |
| 全成就 | 当年 `completedAt` 落在该年的完美游戏数（`missing=0 && active≥门槛`） | 与成就 Tab `perfect` 同源 |
| 年度活跃游戏 | 当年至少解锁 1 个成就的游戏数 | 不是「启动过」；tooltip 注明 |
| 年度入库 | `getAcquiredMap` 当年新入库游戏数 | 含免费/激活 |
| 近 90 天采样时长 | `playtimeHistory` 本地采样增量 | 仅当前年片段有值，标注「本地采样」 |

---

## 6. 改动清单（实施时）

| 文件 | 改动 |
|---|---|
| `libs/sglv-libs-ptw-tabs.lib.js` | 新增 `sglv-ptw-tab-yearly.lib.js` IIFE（CSS 前缀 `.sglv-ptw-yr-*`，自包含；注册 `yearly`） |
| `steam-game-library-viewer.user.js` | `ACH_PARSE` 增加 `achYearSummary`；`ACH_REAL.deep()` 带 `yearly` 字段（无契约新增） |
| `test-scripts/gen-ptw-preview.js` | 预览 Tab 清单加 `['yearly','年度','analysis']`（`verify-ptw-deps` 会扫 `H.xxx` 访问） |
| `test-scripts/test-ptw-yearly-algo.js` | 新增纯算法单测；`verify-all-ptw.sh` 接入 |
| `test-scripts/smoke-ptw-runtime.js` | 如存在 Tab 期望列表/依赖桩则同步（须跑全量 `verify-all-ptw.sh`） |
| docs | 本文档 + `ptw-changelog.md` 记一笔 |

`requires/softRequires` 必须与实际 `H.xxx` 访问闭合（`verify-ptw-deps` 按 AST 扫描叶子）；缺能力用 `softRequires` + 降级卡，不能让 Tab 报错不可用。

---

## 7. 分阶段路线

| 阶段 | 内容 | 价值 |
|---|---|---|
| **P0 数据层** | `achYearSummary` 纯函数 + `deep().yearly` + 单测 | 先把口径钉死，全部可测 |
| **P1 MVP（首选落地）** | 年度 Tab：年条 + HERO 全成就 + 4 KPI + 全成就代表作（本地字段）+ 每月柱 + 历年年表 + 覆盖率/空态 | 1 屏可晒，全靠本地数据零新请求 |
| **P2 丰富化** | 偏好雷达（genres + 行为兜底）、年度解锁日历热力、年度入库 Top、评价/价格懒加载、点击跳成就/全部游戏联动 | 对齐参考图 1/2 的完整度 |
| **P3 官方年度增强（可选）** | 同源读 `store.steampowered.com/replay/<sid>/<year>` SSR（已有 `steam-replay-dashboard` 解析经验）或导入其 `steam-replay-export@1` JSON：年度总时长、月曲线、Top 游戏、平台、标签 | 补齐「年度时长/玩过游戏」真实口径，超越纯成就视角 |
| **视觉验收** | `gen-ptw-preview` 出暗/亮两套截图 + 窄屏截图，按 §3.2 核查 | 防止只在暗色好看 |

---

## 8. 风险与护栏

1. **成就覆盖率**：未同步的账号/游戏会显得数据少 → 顶部显示「已同步 X/Y 款」，缺数据时给同步引导，不展示假 0。
2. **口径误解**：「年度活跃游戏」不是「玩过的游戏」→ tooltip + 区块脚注写清；P3 接入官方数据后再改名。
3. **性能**：第一版全本地同步聚合 + 缓存；网络请求（评价/价格）只在卡片可见时按需并限流，绝不进首屏关键路径。
4. **图表重复**：游玩分析已有 5 维行为雷达 → 年度页雷达默认品类、行为作 fallback，标题区分子项，避免「两个雷达看起来一样」。
5. **Tab 拥挤**：短标签「年度」；若窄窗溢出，沿用框架现有的 Tab 横向滚动/分组分隔，不改框架。
