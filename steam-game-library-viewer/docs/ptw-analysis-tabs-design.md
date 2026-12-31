# PTW 分析 Tab 扩展设计 v2：HLTB 驱动的库画像

> **基线**：`steam-game-library-viewer.user.js` v2.31.6（41,622 行）+ `libs/sglv-libs-ptw.lib.js`（5,255 行）
> **日期**：2026-10-19
> **v2 变更**：接入 `hltb-scraper` 数据集（发行年份 + 剧情时长），年代分布不再需要爬 `appdetails`
> **关联**：`game-data-floating-window-analysis.md`（2026-10-13 借鉴分析，§4.2 年代方案已被本文档推翻）

---

## 0. 结论摘要

| 问题 | 结论 |
|---|---|
| **能不能做？** | ✅ 能，且比 v1 方案**大幅降本**。HLTB 数据集提供发行年份 + 剧情时长，年代分布从「9.7 小时爬取」变成「查一张本地表」 |
| **最大杠杆** | **剧情时长**（`mainStoryHours`）是 Steam 和参考页都没有的第三方数据，能算出独有的**剧情完成度指数**，把「时长分析」升级为「行为分析」 |
| **运行时复杂度** | appid 键入后**零模糊匹配**，全部分析退化为 O(1) 查表 + 纯函数聚合 |
| **数据构建** | 15.06 MB JSONL → 2.16 MB 紧凑索引 → 8 分片 × ~276 KB，懒加载 + IDB 永久缓存 |
| **Tab 结构** | 授权合并/新增，采用 **4 分组 10 Tab**（概览 / 分析 / 明细 / 垂直） |

---

## 0. 当前状态（2026-10-19 19:23）

| 阶段 | 状态 |
|---|---|
| **Phase 0 · 数据** | 🔄 **等待中** —— appid 匹配批处理由用户在另一台机器运行，产出后用 `node build-index.js --mode appid --appmap <表>` 出分片，并**记下覆盖率数字** |
| Phase 0 · 构建脚本 | ✅ 已完成（577 行，实跑验证：分片/排序/二分/退出码/alias 三级回退/失败报告全通过） |
| Phase 1 · 框架分组 + 总览瘦身 | ⏸ **可立即开工**（不依赖数据） |
| Phase 2 · 游玩分析 + host 补挂 | ⏸ **可立即开工**（不依赖数据） |
| Phase 3 · 库分析 + HLTB 接入 | 🔒 阻塞于 Phase 0 |
| Phase 4 · 导出分享卡 | 🔒 阻塞于 Phase 3 |

**已识别的宿主动作**（Phase 2 必做，与数据无关）：`PTW_HOST` 需补挂 `calcPlaytimeDist`(`:28137`)、`isDlc`(`SGLV_API.isDlc`)、`computeInsightData`(`:26728`)。

**配套文档**：`../../steam-ai-agent/docs/hltb-integration-plan.md`（HLTB 数据在 Steam AI Agent 侧的接入分析）

---

## 0.5 实测数据（2026-10-20 07:20，**全量匹配完成后**）

> 数据源：`hltb-steam-map.csv`（38,124 条确认）+ `hltb-steam-unmatched.jsonl`（35,158 条未确认）。
> 用 `build-index.js --mode appid --appmap … --unmatched …` 实跑得出。

### 0.5.1 匹配结果与覆盖率

| 指标 | 值 |
|---|---|
| HLTB 唯一记录 | **73,282** |
| 确认匹配到 Steam appid | **38,124（52.0%）** |
| 本库构建口径（年-有效键 64,627） | join **35,272 = 54.6%** |
| **最终索引** | **35,272 条 / 0.54 MB / 8 片 × 70 KB** |
| 索引内含剧情时长 | 约 19,000 条（54.9%） |

**匹配来源**：name 28,816 / storesearch 8,422 / alias 866 / stripped 20
**核对方式**：本地索引 28,723 + appdetails 核对 9,394（8,224 条带 steamYear）

### 0.5.2 ⭐ 覆盖率天花板 —— 54.6% 已接近极限

| 分类 | 数量 | 说明 |
|---|---|---|
| 已确认 | 38,124 | — |
| 理论可挽回 | **2,395** | ambiguous 754 / type_mismatch 595 / year_conflict 581 / low_similarity 456 / year_unknown 9 |
| **理论上限** | **40,519 = 55.3%** | 人工全处理也只多 3.3pt |
| **结构性缺失** | **32,763（44.7%）** | `no_candidate` —— **主机独占游戏**（Star Fox / Wipeout / Pop'n Music 等），**无 Steam 版，永久缺口** |

> ⭐ **结论：54.6% 不是数据质量问题，是客观上限。**
> 剩下 44.7% 是「世界上就没有 Steam 版」的游戏，再怎么优化匹配也拿不到。
> → **UI 不应把 54.6% 描述为「覆盖率低」**，而应说「Steam 可用部分」（口径诚实，且不误导）。

### 0.5.3 🔴 关键发现：年代分布有严重系统性偏差

未匹配部分（尤其 `no_candidate` 主机独占那批）的年代**显著偏老**：

| 年代桶 | 已匹配（Steam 可用） | HLTB 人口参考 | 偏差 |
|---|---|---|---|
| `pre04`（2004 前） | 3.6% | 33.2% | **−29.6pt** ⚠️ |
| `04-14` | 9.6% | 26.9% | **−17.3pt** ⚠️ |
| `15-24` | 68.3% | 30.6% | **+37.7pt** ⚠️ |
| `25+` | 18.4% | 3.8% | **+14.6pt** ⚠️ |

**如果直接用已匹配部分画年代环形图，会把「2015-2024」占比从真实的 30.6% 夸大成 68.3% —— 虚高一倍多。**
这在参考页那种「一个年代环」的可视化里是**会骗人的**。

**⭐ 解法：双环对照**（已在 `build-index.js` + `data-hub` 落地）

```
外环 = 已匹配部分（你实际拥有的）    ← 真实反映你的库
内环 = HLTB 人口参考（全体 73,282）  ← 偏差基准
两者肉眼可见的差 = 样本偏移
```

| 组件 | 位置 | 状态 |
|---|---|---|
| `build-index.js --unmatched` | `hltb-scraper/build-index.js` | ✅ 产出 `hltb-index-v1.reference.json` |
| `population_dist` / `population_bias` 表 | `data-hub/src/db.js` | ✅ 已建 |
| `hub ingest reference <file>` | `data-hub/bin/hub.js` | ✅ 可用 |
| `hub bias` | 同上 | ✅ 输出偏差表 + 未匹配原因分布 |
| `getPopulationBias()` | `data-hub/src/query.js` | ✅ 返回 `biased: true`（最大偏差 37.7pt） |

### 0.5.4 ⭐ 好消息：SCI 样本没有时间偏好

| | 有剧情时长的比例 |
|---|---|
| 已匹配部分 | **54.9%** |
| 未匹配部分 | **54.2%** |

两者几乎一致 → **「有没有剧情数据」这件事本身不偏向新老年代**，SCI 分母不存在时间维度的系统性偏移。
（但已匹配部分**内部**按年代差异大：2000s 82.0% vs 1980s 43.8% → 「年代 × SCI 交叉热力图」解读时需注意分母不均匀。）

### 0.5.5 年代口径差异（仍然有效）

`AirMech` 实测：HLTB `releaseYear=2012`，Steam `steamYear=2018`。
> **HLTB = 完整发行年；Steam = 商店上架年（含抢先体验）**。差 1–6 年都属正常。
→ 年代分布**必须用 HLTB 的 `releaseYear`**，不能用 Steam 侧年份。

## 1. 现状基线

### 1.1 PTW 现有 7 个 Tab（已核实）

| order | key | 标签 | 核心内容 | 注册处 |
|---|---|---|---|---|
| 10 | `overview` | 总览 | HERO 5 KPI + Pareto + 活跃分层 + 吃灰 + Top20 | `sglv-libs-ptw.lib.js:2082` |
| 20 | `all` | 全部游戏 | 搜索/排序/分页 + 分层钻取 + 月份钻取 | `:2453` |
| 30 | `family` | 家庭对比 | 家庭组逐成员对比 | `:3170` |
| 35 | `achievements` | 成就 | 个人成就 + 全球完成率 | `:3725` |
| 45 | `streak` | 游玩足迹 | 连续天数 / 年度游戏 / 首玩日期 / 采样日历 | `:5244` |
| 50 | `value` | 价值 | 卡牌掉落推断 + 市场收益 | `:4489` |
| 60 | `calendar` | 入库月历 | 月历热力 + 当月时间线 | `:2935` |

### 1.2 框架白拿的能力

`registerTab`（`:644`）/ `probe` 能力探测 / Tab 熔断（连续 3 次失败停用）/ `VIEW_STATE_KEY` 视图态持久化 / `ctx.goTo` 跨 Tab 联动 / `tooltipApi` 四向翻转 / `exportCSV` / `mountInto` 复用挂载 / `_inspect()` 能力自检。

### 1.3 图表库（`SGLVCharts`，主脚本 `:22846`）

`lineChart` / `donutChart` / `stackedBar` / `heatmap` / `comboChart` + `PALETTE` / `accent()` / `gridLinesY()` / `heatColor()`。
无 tooltip/legend/联动（保持无状态），tooltip 走 `bindTooltip` 事件委托。
**`donutChart` 已存在 → 参考页的年代环形图零成本。**

### 1.4 大数据加载的既有范式（必须照搬）

`delistedData`（3.5 MB）的三级链路，`:7783-7906` 有完整注释：

```
① IDB 永久缓存命中 → 直接用
② @resource GM_getResourceText('xxx') 同步兜底（零网络依赖）
③ GM_xmlhttpRequest 异步拉远程源（@resource 静默失败时兜底）
```

⚠️ **已知硬约束**：`:2780` 注释明写「Tampermonkey 大文件 3.5MB 偶发静默失败」。这是分片方案的直接依据。

---

## 2. HLTB 数据集实测（本轮新增）

### 2.1 现状

`hltb-scraper/hltb-games.jsonl` —— **96,487 条 / 15.06 MB**，抓取已完成（state: `nextPage 4826 / total 4825`）。

原始字段：`hltbId / name / alias / type / releaseYear / mainStoryHours / mainExtraHours / completionistHours`

### 2.2 质量实测（`build-index.js --stats-only` 实跑结果）

| 指标 | 实测值 |
|---|---|
| 原始记录 | 96,487 |
| 保留（`type==='game'`） | 88,200 |
| **有有效发行年份** | **84,803（96.1%）** |
| └ 兼有剧情时长（仅 SCI 可用） | 43,660（51.5%） |
| 去重后条目（normalize 后） | **63,794** |
| 同年重复收录键 | 17,173（26.9%）—— 同游戏按平台重复收录，**不是歧义** |
| **真歧义（多年份）** | **673（1.1%）** |
| 单条字节成本 | name 模式 29.9 B/条；appid 模式 17.5 B/条 |

**构建脚本已抓出两个真实脏数据坑**（写文档时的估算在这两处都是错的）：

| 坑 | 现象 | 处置 |
|---|---|---|
| `releaseYear: null` | `Number(null) === 0` 且 `isFinite` 为真 → **2,383 条脏记录被当成有效年份**，混出「0s」垃圾桶，把去重条目数从 63,794 虚增到 66,177 | 加 `validYear()`：区间钳制 `1900 ≤ y ≤ 2100` |
| 「歧义率」口径 | 早期把「同年重复收录」也算成歧义 → 报出 27.2% 的假歧义率 | 拆成两个指标：多条记录键 vs **多年份**真歧义 |

> ⚠️ appid 键入后这 673 条真歧义也一并消失（一个 appid 只会 join 到一条），**歧义不是问题**。

### 2.3 年代分布（全集，近 15 年）

```
2020: 6235   2021: 5522   2022: 4378   2023: 4713
2024: 4997   2025: 5355   2026: 5020   <1995: 8095
```

### 2.4 剧情时长分布（43,660 条有值样本）

| 区间 | 占比 |
|---|---|
| < 1h | 23.0% |
| 1-5h | 39.3% |
| 5-10h | 17.9% |
| 10-20h | 11.4% |
| 20-40h | 6.1% |
| > 40h | 2.2% |

中位 **3.0h**，p90 **17.3h**，均值 7.8h。→ 决定「最快通关」推荐的推荐阈值应定在 **3-15h**。

### 2.5 压缩体积（实跑产物）

| 编码 | 条数 | 总体积 | 8 分片均值 |
|---|---|---|---|
| 原始 JSONL | 96,487 | 15.06 MB | — |
| name 键列存 `{keys,years,story}` | 63,794 | **1.82 MB** | **233 KB** |
| appid 键列存 `{ids,years,story}` | 同量级估 | ~1.1 MB | ~140 KB |

**结论**：8 分片 × **233 KB**，比预估的 276 KB 还好，远低于 `:2780` 记录的「3.5 MB @resource 静默失败」危险线，可安全走 `@resource` + 懒加载。

---

## 3. 数据契约：appid 键入（由你的 pipeline 产出）

> 你正在另一台机器上做 appid 匹配。以下是运行时对产物的要求 —— 产物只要满足这个契约，运行时零改动即可接入。

### 3.0 匹配可行性实测（针对「DLC + 别名不符」的担忧）

量化结果推翻了风险预估 —— **DLC 不是障碍，别名才是关键**：

| 担忧 | 实测 | 结论 |
|---|---|---|
| **DLC 混入** | `type==='game'` 里命中 DLC/附加内容特征（dlc/ost/artbook/soundtrack/pack…）的仅 **110 条 / 88,200 = 0.1%**；另有 3,016 条 `type:'dlc'` 已被 type 过滤排除 | ✅ **不是问题** |
| **命名噪声** | 版本词 1.0% / 平台标记 0.2% / 括号后缀 0.2%；连字符 25.1% 但 `normalize()` 已消化 | ✅ **不是问题** |
| **罗马数字** | III↔3 归一化实测只新增 **7** 个互认键 | ❌ 不值得实现 |
| **⭐ 别名不符** | `alias` 字段覆盖 **11.6%**（10,217 条），展开成独立匹配键后 **63,794 → 72,615（+13.8%）** | ⚠️ **这才是主要风险点** |

**决定性验证**：构造「appmap 只登记 Steam 侧名字」的极端场景（即 HLTB 把这些游戏登记在 alias 上）：

```
成功 join 7,921  （hltbId 0 / name 521 / alias 7,630）
```

**96.3% 的匹配完全依赖 alias 回退路径。** 少写这一路，这些条目会被全部误判为失败 —— 直接吞掉 13.8% 的覆盖率。因此 `build-index.js` 的 appid 模式固定走 **hltbId → name → alias** 三级匹配。

### 3.0.1 覆盖率不完美的应对

即使匹配齐全，也存在**结构性缺口**，运行时必须如实呈现：

| 缺口 | 数值 | 运行时处置 |
|---|---|---|
| HLTB 侧无剧情时长 | 48.5% | SCI 统计**剔除**，UI 显示样本数 |
| appid 未匹配上 | 运行时实测得出 | 年代环形图显示 `已覆盖 N/M` |
| 覆盖率 < 60% | 构建期 `exit 2` 拦截 | UI 全部 SCI 模块挂「基于抽样」标注 |
| 覆盖率 < 30% | — | SCI 模块**整体隐藏**，不显示假结论 |

> 原则不变：**宁可少显示，不给假结论。** 年代分布对覆盖率不敏感（只要样本不是系统性偏斜），SCI 对覆盖率高度敏感 —— 两者的降级阈值应分开设置。

### 3.1 产物结构

**推荐形态**：`data/hltb-index-v1.{0..7}.json`（8 分片）

```json
// 单片：扁平数组，按 appid 升序，二分查找；比对象省 2~3 字节/条
{
  "v": 1,
  "builtAt": "2026-10-19T00:00:00Z",
  "shard": 0,
  "ids":   [10, 20, 30, ...],
  "years": [2003, 2004, 2004, ...],
  "story": [0, 0, 1.5, ...]        // mainStoryHours，缺省 0
}
```

**列存三数组**而非对象数组的理由：省体积、无需 JSON 解析成大量小对象、可直接建 `Int32Array` 做二分查找。

#### 3.1.1 ⭐ 部署实况（2026-10-20 已上线）

产物已托管到**公开分发仓** `steamplus-kit/steam-namespace` 的 `data/` 目录（jsDelivr 加速）：

```
https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data/hltb-index-v1.0.json   (70 KB)
                                            …  hltb-index-v1.7.json
                                            …  hltb-index-v1.manifest.json
                                            …  hltb-index-v1.reference.json
```

| 项 | 值 |
|---|---|
| 8 分片 | 各 ~70 KB，合计 ~578 KB |
| manifest | 1.9 KB（`shardRule: "appid>>1"` / `coverage.pct: 0.546` / `builtAt`） |
| reference | 1.5 KB（`fullEraDist` 全人口 + `bias` 偏差表） |
| CDN 实测 | 10 个文件全部 HTTP 200 |
| 端到端校验 | 35,272 条查表比对 **命中 35,272 / 未命中 0 / 不一致 0** ✅ |

**双仓模式**（沿用仓库既有约定）：`源码库`（私有，源码 + 单测）→ `steam-namespace`（公开，分发副本）。
数据文件是 JSON，无法加横幅注释，故在 `data/hltb-index-v1.README.md` 记录**源文件位置、构建命令、分片规则、覆盖率口径**。

⚠️ **jsDelivr 对 `@main` 分支有最长 12h 的 CDN 缓存** —— 索引重建后可能拉到旧版。
需要立即生效时把 GM 值 `sglv_hltb_base` 指向 commit SHA / tag 的固定 URL。

#### 3.1.2 「已确认但未进索引」的 2,353 条 —— 预期内，不是丢数据

| 原因 | 条数 | 说明 |
|---|---|---|
| `type ≠ 'game'` | 2,095 | HLTB 的 `multi`(战役包/合集 1,612) / `compil`(195) / `endless`(151) / `sports`(71) / `dlc`(50) / `mod`(13) / `hack`(3) —— **不是「一款游戏」**，不参与单游戏级分析 |
| 未发售（`releaseYear` 为 null） | 978 | 如 Persona 6 / Tides of Annihilation —— 既无发行年也无剧情时长，对年代 / SCI 分析无用 |

⇒ **已发售游戏的 appid 映射是完整的**（38,124 确认 − 2,353 非分析对象 = 35,272 入索引）。

### 3.2 运行时契约

```js
// PTW_HOST.hltb（新增成员）
{
    isReady(),                  // 索引是否已加载
    async load(opts),           // 懒加载分片 + IDB 永久缓存
    get(appid),                 // → { y: year, m: storyHours } | null   O(1)
    coverage(appids),           // → { matched, total, pct }  覆盖率如实上报
    stats(),                    // → { shards, builtAt, entries }
}
```

**硬性要求**：
1. `appid` 必须与 Steam Web API 的 `appid` 一致（纯数字）
2. `story = 0` 表示「无剧情时长数据」，**不是**「剧情 0 小时」
3. 必须带 `builtAt`，运行时用它做版本判定与 IDB 缓存失效
4. 匹配不上的游戏**不要**填 0，直接不出现在索引里 —— 覆盖率才诚实

### 3.3 匹配质量验收

你那边 pipeline 完成后，需要给出一个数字：**索引对本库的覆盖率**。低于 60% 时所有依赖剧情时长的模块降级为「按覆盖率抽样」并显式标注。

---

## 4. Tab 架构：4 分组 10 Tab

### 4.1 分组机制（框架小改，低风险）

`registerTab` 的 cfg 增加可选 `group` 字段，Tab 栏渲染时插入分组分隔标签：

```js
registerTab({ key:'library', label:'库分析', order:15, group:'analysis', ... })
```

```js
const TAB_GROUPS = [
    { key: 'sum',     label: T.ptwGroupSummary,  tabs: ['overview'] },
    { key: 'analysis', label: T.ptwGroupAnalysis, tabs: ['library', 'play', 'potential'] },
    { key: 'detail',  label: T.ptwGroupDetail,   tabs: ['all', 'calendar'] },
    { key: 'deep',    label: T.ptwGroupDeep,     tabs: ['family', 'achievements', 'streak', 'value'] },
];
```

改动面：`renderTabs()` + 约 30 行 CSS。**向后兼容**——未声明 `group` 的 Tab 自动落到「未分组」，现有 7 个 Tab 不加 `group` 也照常渲染。

### 4.2 布局总览

```
┌─ 游戏数据 ──────────────────────────── [拖拽头] ─┐
│ 概览 │ 分析 │            │ 明细 │         │ 垂直 │
├──────┼──────────────────┼─────┼─────────┼──────┤
│ 总览 │ 库分析 游玩分析 潜力 │ 全部  │ 成就   │
│      │  清单   分析    清单 │ 游戏  │ 价值   │
│      │                  │ 月历  │ 足迹   │
│      │                  │      │ 家庭   │
└────────────────────────────────────────────────┘
│  ⚙设置 │ 导出CSV │ 导出分享卡          ⤢  ⊖  ✕ │
```

### 4.3 各 Tab 职责

| Tab | order | 层 | 职责 | 变更 |
|---|---|---|---|---|
| **总览** | 10 | 摘要 | HERO KPI + 一句话画像结论 + Top10 | **瘦身**：Pareto / 活跃分层迁出 |
| **库分析** | 15 | 静态 | 年代分布 / 年代×SCI 交叉 / 类型分布 / 供应商 | 新增 |
| **全部游戏** | 20 | 明细 | 逐款钻取（+ 年代 + 剧情时长 两列） | 加列 |
| **游玩分析** | 25 | 行为 | SCI 分档 / 5 维雷达 / 时长集中度 / 活跃分层 / 时长分档 / 最近两周 | 新增（迁入 2 块） |
| **潜力清单** | 27 | 行动 | 最快通关 / 口味最对 / 沉默库存 三榜 | 新增 |
| 家庭对比 | 30 | 垂直 | — | 不动 |
| 成就 | 35 | 垂直 | — | 不动 |
| 游玩足迹 | 45 | 垂直 | — | 不动 |
| 价值 | 50 | 垂直 | — | 不动 |
| 入库月历 | 60 | 明细 | — | 不动 |

> **迁移纪律**：`overview` 的 Pareto / 活跃分层逻辑**逐字搬**到 `play`，不重写（现有 Tab 是「纯搬运不改逻辑」的先例，见 `:1790` 迁移说明）。`overview` 改完后跑一遍回归对比截图。

---

## 5. 核心新指标：剧情完成度指数（SCI）

### 5.1 定义

```
SCI = (playtime_forever / 60) / mainStoryHours
```

`playtime_forever` 是 Steam 的**累计总时长**，HLTB 的 `mainStoryHours` 是**通关主线所需时长**。两者相除就是「你玩剧情的完成倍率」。

**Steam 和参考页都没有这个指标** —— 它需要跨平台对齐两个不同来源的时长口径，是本项目独有的。

### 5.2 分档

| SCI | 标签 | 含义 |
|---|---|---|
| 无 HLTB 数据 | — | 排除出 SCI 统计，**不计入 0** |
| `< 0.35` | 序章搁浅 | 买了没玩透，或主线极长 |
| `0.35 ~ 0.8` | 剧情未竟 | 中途放下 |
| `0.8 ~ 1.3` | 剧情通关 | 干完主线 |
| `1.3 ~ 2.5` | 支线探索家 | 通关后继续挖内容 |
| `> 2.5` | 自由漫游 | 无主线游戏 / 刷刷刷 / 挂机 |

### 5.3 由 SCI 派生的六个洞察

| # | 洞察 | 算法 |
|---|---|---|
| 1 | **游玩风格判定** | SCI 分布众数 → 「你是一个剧情通关型玩家」/「你是自由探索型」 |
| 2 | **年代 × SCI 交叉热力** | 环形图按年代分桶后，每桶算中位 SCI → 「你越老的游戏玩得越浅」，或反过来。这是**参考页完全没有的二维分析** |
| 3 | **最快通关榜** | 未启动 + `mainStoryHours ∈ [3, 15]` + genre 匹配 → 「三个晚上能玩完」 |
| 4 | **沉默库存** | `playtime === 0` + 有 HLTB 数据 → 按剧情时长升序，「最容易救回来的」 |
| 5 | **弃坑预警** | `0.35 < SCI < 0.8` 且 `playtime > 2h` → 「这些你差点通关」 |
| 6 | **性价比参照** | 已玩游戏：你的 SCI vs 该游戏 SCI 众数 → 「你在这款上属于哪种玩家」 |

### 5.4 口径纪律（必须写进 UI）

- Steam 累计时长**包含** DLC、挂机、多周目；HLTB 主线时长是**单人通关基准**。SCI 是**粗略参照**，不是精确进度。
- HLTB 的 `mainStoryHours` 只有 **50.6%** 覆盖 → SCI 统计**必须显示样本数**（如「基于 1843 款有剧情数据的游戏」）。
- 无数据的游戏**从分母中剔除**，绝不记作 SCI=0。

---

## 6. 各 Tab 模块清单

### 6.1 库分析（order 15）

| 模块 | 图表 | 数据源 | 降级 |
|---|---|---|---|
| 库存 KPI 四卡 | `kpiCards` | `getOwnedGames` + `isDlc` | — |
| **年代分布环形图** ⭐ | `donutChart` | HLTB `years` | 无索引则隐藏模块 |
| **年代 × SCI 交叉** ⭐ | `heatmap` | HLTB + `playtime` | 样本 < 50 隐藏 |
| 类型分布 | `stackedBar` | `game-db-v1.2.json` genres | 覆盖率 < 30% 隐藏 |
| 供应商/系列分布 | `hbarRow` | `game-db` 分组（2K Games / 无主之地） | 空则隐藏 |
| 沉默库存 | 数字卡 + 跳转 | `playtime===0` + HLTB | — |

**年代分桶**（对齐参考页三段式，用四段更贴合实测分布）：

```js
bucket(y) = y < 2004 ? 'pre04'
         : y <= 2014 ? '04-14'
         : y <= 2024 ? '15-24'
         : '25+'
```

### 6.2 游玩分析（order 25）

| 模块 | 图表 | 来源 |
|---|---|---|
| **SCI 分档环形图** ⭐ | `donutChart` | 新算 |
| 玩家画像卡 | KPI + traits | `computeInsightData()`（需挂 host） |
| 5 维雷达 | `lineChart` 闭合 | `computeInsightData().dimensions` |
| 时长集中度 Pareto | `lineChart` | 从总览**迁入**（纯搬运） |
| 活跃度分层 | `hbarRow` | 从总览**迁入**（纯搬运） |
| 时长分档 | `donutChart` count⇄hours | `calcPlaytimeDist`（需挂 host） |
| 最近两周游玩 | 列表 | `fetchRecentPlayedGames()` |

### 6.3 潜力清单（order 27）

三个子榜，共用一套口味向量：

```
1. 建口味向量 V
   对已游玩游戏 g（playtime>0）：
       w(g) = min(playtime(g)/60, 100) / 100
       V[genre] += w(g)      // genres 来自 game-db
   归一化后各 genre 占比

2. base(u) = Σ_genre∈u V[genre] / |u.genres|      // 未启动游戏
   交集为空 → 剔除（不给假结论）
3. sortKey 各榜不同：
   · 最快通关   = base × (1 / mainStoryHours)     剧情时长取 [3,15]
   · 口味最对   = base
   · 沉默库存   = base，仅 playtime===0 且有 HLTB 数据，按剧情时长升序
4. genres 覆盖率 < 30% → 整个 Tab 隐藏
```

每个条目展示：`游戏名 / 命中类型标签 / 预计投入 X 小时 / 你的口味匹配度%`，点击 `ctx.goTo('all', {query: name})` 跳转明细。

### 6.4 全部游戏（order 20）加两列

在现有表格尾部追加：`发行年` / `剧情时长` / `SCI`。取自 `host.hltb.get(appid)`，无数据显示 `—`。

---

## 7. 数据构建与加载

### 7.1 离线构建 —— `hltb-scraper/build-index.js`（✅ 已完成并实跑验证）

**输入**：`hltb-games.jsonl`（96,487 条）+ 你产出的 appid 匹配表
**产出**：8 个分片 + `manifest.json`

```bash
# 1) 生成中间索引（名字 → 年份/剧情时长），供你的匹配批处理消费
node build-index.js --mode name --outdir /tmp/hltb-idx

# 2) 匹配完成后产出最终分片
node build-index.js --mode appid --appmap match-result.jsonl --outdir ../steam-game-library-viewer/data

# 3) 只看统计不写文件
node build-index.js --stats-only
```

**构建流程**：

```
1. 读 jsonl → type==='game' → 88,200 条
2. validYear() 过滤（1900≤y≤2100，挡掉 2,383 条 null 年份）→ 84,803 条
3. normalize(name) 分组，同年重复保留 1 条，多年份全留（歧义交 appid 阶段消解）→ 63,794 条
4. --mode name 时展开 alias（+8,821 键 → 72,615）
5. --mode appid：三级匹配 hltbId → name → alias；全落空则丢弃（不补 0）并进失败报告
6. 同一 appid 命中多条 → 取剧情时长最大者
7. 分片键：appid 模式 appid % 8，name 模式 FNV-1a % 8（同一游戏恒定落同一片 → 增量重建稳定）
8. appid 模式按 ids 升序 → 运行时可直接二分查找
9. 覆盖率 < 60% 拒绝写出并 exit 2（--force 可覆盖）
```

**匹配迭代工具**（`--fail-report`）：把「匹配不上」拆成三个可行动的桶，让你知道每一轮批处理该往哪使劲：

```
未匹配 25,802
├ DLC 特征    8      ← 本就无独立 appid，忽略
├ 可自动救回  399     ← 模糊相似度 ≥ 0.94，建议并入 appmap 重跑
└ 需人工      25,395  ← nearest 字段给出最接近的候选
```

**已验证的不变量**（实跑断言通过）：

- `ids` 严格升序，`bisect_left` 命中/未命中均正确
- `所有 id % 8 === shard` 成立
- `ids / years / story` 三数组长度与 `count` 一致
- 退出码：无 `--force` 且覆盖率不足 → **2**；加 `--force` → 0 并打印警告
- alias 回退路径：极端场景下承担 **96.3%** 的匹配量
- 模糊建议性能护栏：首 token + 长度邻近圈定候选池，63k 全量 < 30s

### 7.2 运行时加载

```
① IDB 永久缓存（key: hltb_index_v1_<builtAt>）命中 → 直接用
② @resource GM_getResourceText('hltb0'..'hltb7') 同步兜底
③ GM_xmlhttpRequest 逐片拉远程源（分片之间不阻塞）
```

- **懒加载**：只有当用户真的打开需要 HLTB 的 Tab 时才 `load()`
- **进内存即转 TypedArray**：`Int32Array` ids/years + `Float32Array` story，二分查找 O(log n)
- **版本失效**：`builtAt` 与 IDB key 绑定，新版本自然覆盖旧缓存
- **加载进度**：Tab 内显示 `已加载 3/8 分片`，不转圈

---

## 8. PTW_HOST 契约扩展

### 8.1 需要修的既有缺陷

| 缺陷 | 现象 | 处置 |
|---|---|---|
| `getAppDetailsExtra(appId)` **传参无效** | 宿主实现 `async function fetchAppDetailsExtra()` 无参，读 SGIS 闭包 `APP_ID`（`:36338`）。host 包装传的 `appId` 被丢弃 | 在契约 JSON 标注 `argIgnored: true`。**新模块一律不碰此成员**（年代数据已由 HLTV 提供，更无需求） |

### 8.2 需新增挂出（纯追加，`apiVersion` 保持 1）

| 成员 | 来源 | 用途 |
|---|---|---|
| `calcPlaytimeDist(games, mode)` | `:28137` | 游玩分析的时长分档 donut。**已实现但从未挂 host** |
| `isDlc(appId)` | `SGLV_API.isDlc`（`:22700` 挂出） | KPI「大型游戏数」必须用它过滤 DLC，否则与 `computePlaytimeStats` 口径不一致 |
| `computeInsightData()` | `:26728` / 走 `getBizCached` `:26825` | 5 维雷达 + 玩家画像 + 口味标签 |
| `hltb` | 新增 | §3.2 契约 |

### 8.3 Tab 库纪律（沿用现有约定）

- 不直连 `SGLV_API`，一切经 `ctx.host`
- `services.*` 无内部限流 → 批量取数必须 `sglvSmartPool` 并发 ≤3
- 纯算法导出 `root.__SGLV_PTW_<NAME>_ALGO__` 供单测（照 `__SGLV_PTW_STRK_ALGO__` `:5234` 范式）

---

## 9. 分阶段实施

### Phase 0 · 数据前置

- [x] `hltb-scraper/build-index.js` 写完并实跑验证（分片/排序/二分/退出码全部通过）
- [ ] 你那边跑完 appid 匹配，产出匹配表
- [ ] `node build-index.js --mode appid --appmap <表>` 产出最终分片，**记下覆盖率数字** → 决定 SCI 模块是否需要抽样标注
- [ ] 分片托管到 jsDelivr，补 8 条 `@resource`

### Phase 1 · 框架分组 + 总览瘦身

1. `registerTab` 加 `group` 字段 + `renderTabs` 分组渲染 + 30 行 CSS
2. Pareto / 活跃分层逻辑**逐字**迁至新 `play` 库，总览改瘦
3. 回归对比：迁移前后总览截图应一致（Pareto/分层内容不变，只是换了位置）

**验收**：现有 7 Tab 不加 `group` 时渲染完全不变。

### Phase 2 · 游玩分析（零新依赖）

1. host 挂 `calcPlaytimeDist` / `isDlc` / `computeInsightData`
2. 新建 `sglv-ptw-tab-play.lib.js`（order 25）：SCI 暂缺时先上 5 维雷达 + 时长分档 + 最近两周 + Pareto + 分层
3. 单测：算法纯函数导出 + `node --check`

**验收**：无 HLTB 索引时 Tab 仍可用（SCI 模块隐藏，其余正常）。

### Phase 3 · 库分析 + HLTB 接入

1. host 挂 `hltb`
2. 新建 `sglv-ptw-tab-library.lib.js`（order 15）：年代环形图 + 年代×SCI 热力 + 类型/供应商分布
3. 新建 `sglv-ptw-tab-potential.lib.js`（order 27）：三榜
4. 全部游戏 Tab 加三列
5. 更新 `docs/ptw-host-contract.v1.json`

**验收**：冷启动 3 秒内出年代图（索引走 @resource 同步兜底）；覆盖率如实显示。

### Phase 4 · 导出分享卡

Canvas 2D 绘制 1080×1350 暗色卡片 → `toBlob` → `<a download>`。复用已算好的聚合值，不重新取数。零新增依赖。

---

## 10. 风险

| # | 风险 | 影响 | 缓解 |
|---|---|---|---|
| 1 | **appid 匹配覆盖率未知** | SCI / 年代分布样本可能过小 | 构建期 exit 2 拦截；< 60% 显式标注「基于 N 款抽样」，< 30% 隐藏 SCI 模块 |
| 2 | **别名不匹配是主要漏点** | 吞掉 ~13.8% 条目 | ✅ 已解决：三级匹配 hltbId→name→alias，实测承担 96.3% 匹配量；`--fail-report` 持续监控 |
| 3 | **DLC 混入** | 虚假条目 | ✅ 实测仅 0.1%，无需额外处理；`--fail-report` 的 dllike 桶持续跟踪 |
| 4 | **`mainStoryHours` 仅 51.5% 覆盖** | SCI 分母只有约一半 | SCI 图必须显示样本数；`story=0` 不计入 0，剔除出分母 |
| 5 | **SCI 口径是粗略参照** | 用户可能质疑「我明明通关了为什么 SCI 0.9」 | UI 明写：累计时长含 DLC/挂机/多周目，HLTB 是单人通关基准 |
| 6 | **迁移 Pareto/分层有回归风险** | 总览内容丢失 | 纯搬运不改逻辑 + 迁移前后截图对比 |
| 7 | **Tab 增至 10 个** | 拥挤 | 分组机制已解决；`hideTab` 兜底 |
| 8 | **8 分片懒加载有延迟** | 首次打开 Tab 等 1-2s | @resource 同步兜底 + 加载进度显示，不转圈 |

---

## 11. 文件落点

| 文件 | 动作 | 阶段 |
|---|---|---|
| `hltb-scraper/build-index.js` | 新建 | P0 |
| `steam-game-library-viewer/data/hltb-index-v1.*.json` | 新建（构建产物） | P0 |
| `libs/sglv-libs-ptw.lib.js` | 分组渲染 + CSS + 3 个 @require 注入块 | P1/P3 |
| `libs/sglv-ptw-tab-play.lib.js` | 新建 | P1/P2 |
| `libs/sglv-ptw-tab-library.lib.js` | 新建 | P3 |
| `libs/sglv-ptw-tab-potential.lib.js` | 新建 | P3 |
| `steam-game-library-viewer.user.js` | `PTW_HOST` 增挂 4 个成员 + 版本号 | P2/P3 |
| `test-scripts/test/sglv-analysis-tabs.test.js` | 新建 | P2 |
| `docs/ptw-host-contract.v1.json` | 更新 | P3 |
| `docs/CHANGELOG.md` | 每阶段收尾 | 各 |
