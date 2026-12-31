# PTW 分析层开发日志

> **版本**：SGLV v2.31.6 → **v2.32.0**
> **起止**：2026-10-19 22:41 → 2026-10-20 00:05
> **范围**：游戏数据浮窗（PTW）分析层 —— Tab 分组机制 + 「游玩分析」/「库分析」两个新 Tab + host 契约扩展
> **关联设计**：`ptw-analysis-tabs-design.md`（总体设计）、`../../steam-ai-agent/docs/hltb-integration-plan.md`（HLTB 接入）
> **本文档用途**：记录**思路**与**具体开发细节**，供后期审核与二次开发定位。

> ⚠️ **后续变更（v2.41.0）**：本文档描述的 **Tab 分组文字标签**（`.sglv-ptw-tabgroup`，
> 即「概览 / 分析 / 明细 / 垂直」四个静态标签）**已被移除** ——
> 它们不可点击，却混在按钮之间，既抢注意力又被当成可点项（线上「多余汉字」症状的根源）。
> 分组**机制与顺序完全保留**（分组只负责排序），视觉上改用**组间 1px 发丝竖线**
> （`.sglv-ptw-tabsep`）表达；相关实现见 `docs/CHANGELOG.md` 的 v2.41.0 条目。
> 本文档以下内容保留为 v2.32.0 当时的设计记录。

---

## 0. 一句话总结

> **共享宿主改一处**（Tab 分组机制）→ **7 个 Tab 扩到 9 个** → **总览瘦身成摘要层** → **新增两个分析 Tab**（游玩分析 / 库分析）→ **host 补挂 4 个此前"写了但没人用得到"的能力** → **smoke test 19/19 通过**。

---

## 1. 思路

### 1.1 为什么先做 Tab 分组

Tab 从 7 个增到 9 个后，单行 Tab 栏会挤成一片、难以扫读。分组不是为了好看，而是**给 Tab 栏建立语义层级**：

| 分组 | 语义 | Tab |
|---|---|---|
| 概览 | 摘要层 —— 一眼看全 | 总览 |
| 分析 | 主分析 —— 有独立方法论 | 游玩分析、库分析、潜力清单 |
| 明细 | 逐款钻取 | 全部游戏、入库月历 |
| 垂直 | 各垂直功能域 | 家庭对比、成就、价值、游玩足迹 |

**关键决策**：分组标签是 `<span>` 而非 `<button>`。
- 不参与 `tablist` 的 roving tabindex → 键盘 ←/→ 只在真 Tab 之间移动
- 带 `aria-hidden="true"` → 屏幕阅读器不念装饰性文字
- CSS 用 `:first-child` 去掉首组左边框 → 视觉上不突兀

### 1.2 为什么总览要瘦身

原总览承担 4 个语义（HERO / Pareto / 活跃分层 / Top20）。拆成三层后：

```
总览（概览组）  = 摘要：HERO 5 KPI + Top 20      ← 「我在玩什么」
游玩分析（分析组）= 行为：怎么玩                  ← 「我怎么玩」
库分析（分析组）  = 静态：库里是什么               ← 「我有什么」
```

Pareto 与活跃分层本质是**行为**维度，与库分析/游玩分析同层，留在总览会让总览语义过载。

### 1.3 迁移纪律：逐字搬，不重写

历史教训（PTW 库头注释明写）：「纯搬运不改逻辑」是硬约束 —— 任何"顺手优化"都是回归风险源。

因此：
- Pareto / 活跃分层 / `PT_ACTIVITY_LAYERS` / `ptActivityLayerOf` / `ptActivityLayerLabel` **逐字搬到新 Tab**
- 唯一改动：所在 Tab + 外层依赖来源（原本在总览 mount 闭包，现为游玩分析 mount 闭包）
- 总览侧**只删调用，不重写逻辑**

### 1.4 为什么 host 要补挂

发现三个能力**早已实现但 Tab 库够不着**（"写了没用"）：

| 能力 | 实现位置 | 为什么够不着 |
|---|---|---|
| `calcPlaytimeDist` | 主脚本 `:28137` | 从未挂到 `PTW_HOST` |
| `isDlc` | `SGLV_API.isDlc`（`:22731`） | 桥只在 `SGLV_API` 上，PTW 侧无入口 |
| `computeInsightData` | `_computeInsightDataFull`（`:26728`） | 同上 |

这类"死代码"在 Tab 库化架构下很常见 —— 宿主写了但没暴露，Tab 库就当它不存在。

---

## 2. 具体开发细节

### 2.1 改动文件清单

| 文件 | 改动 | 规模 |
|---|---|---|
| `libs/sglv-libs-ptw.lib.js` | 分组机制 + 2 个新 Tab 分段 | +~600 行 |
| `steam-game-library-viewer.user.js` | host 补挂 4 能力 + `donutChart` 内环 + T 字典 34 键 + 版本号 | +~230 行 |
| `test-scripts/smoke-ptw-runtime.js` | 9 Tab 覆盖 + host 桩 + 分组渲染断言 | +~120 行 |
| `hltb-scraper/build-index.js` | `--unmatched` 参考分布输出 + 全人口年代分布 | +~110 行 |
| `data-hub/*` | `population_dist` / `population_bias` 表 + `hub bias` 命令 | +~180 行 |

> ⚠️ **单文件合并约定**：`libs/sglv-libs-ptw.lib.js` 是「框架 + 8 Tab 合并」的**唯一源**
> （库头注释：「单库源码已删除；如需拆回，按各分段头注释切分即可」）。
> 开发中我曾建了 `libs/sglv-ptw-tab-play.lib.js` / `sglv-ptw-tab-library.lib.js` 两个独立副本，
> **已删除** —— 两份同源代码必然漂移。审核时看合并文件里 `/* ---------- sglv-ptw-tab-xxx.lib.js ---------- */` 分段即可。

### 2.2 分组机制（`sglv-libs-ptw.lib.js`）

**① `registerTab` 接受 `group`**
```js
cfg.group = cfg.group || '';   // 未声明 → 归「其他」组，排最后
```

**② `TAB_GROUPS` 常量**（框架层，无 i18n 字典依赖）
```js
const TAB_GROUPS = [
    { key: 'sum',      label: '概览', labelEn: 'Summary' },
    { key: 'analysis', label: '分析', labelEn: 'Analysis' },
    { key: 'detail',   label: '明细', labelEn: 'Detail' },
    { key: 'deep',     label: '垂直', labelEn: 'Deep' },
];
const GROUP_OTHER = { key: '_other', label: '其他', labelEn: 'Other' };
```
> ⚠️ 框架层拿不到宿主 i18n 字典（`T` 只在 Tab 里通过 `H.T` 暴露）→ 分组标签自带中英两套，按 `host.isZh` 选。

**③ `renderTabs()` 分组渲染**
```js
const isZh = host ? (host.isZh !== false) : true;
const groupOf = (t) => (t.group && TAB_GROUPS.some(g => g.key === t.group)) ? t.group : GROUP_OTHER.key;
const groupRank = (key) => { const i = TAB_GROUPS.findIndex(g => g.key === key); return i < 0 ? TAB_GROUPS.length : i; };
// 先按「分组顺序 → 组内 order」排
const ordered = list.slice().sort((a, b) => {
    const ga = groupRank(groupOf(a)), gb = groupRank(groupOf(b));
    return ga !== gb ? ga - gb : a.order - b.order;
});
// 组间插静态标签
html += `<span class="${NS}tabgroup" aria-hidden="true">${esc(groupMeta(g))}</span>`;
```

**④ CSS**（`.sglv-ptw-tabgroup`）
```css
.sglv-ptw-tabgroup{ flex:0 0 auto!important; align-self:stretch; display:flex; align-items:center;
  padding:0 2px 0 10px; margin:0 6px 0 2px; font-size:10px; font-weight:600; letter-spacing:.06em;
  color:var(--sglv-text-tertiary,var(--sglv-text-secondary));
  border-left:1px solid var(--sglv-border-subtle,var(--sglv-border));
  user-select:none; pointer-events:none; white-space:nowrap; }
.sglv-ptw-tabgroup:first-child{ border-left:0; padding-left:2px; margin-left:0; }
```

**⑤ 现有 7 个 Tab 补 group 声明**
`overview→sum` / `all→detail` / `calendar→detail` / `family|achievements|value|streak→deep`

#### 🔧 实施中踩到的坑

| 坑 | 现象 | 解法 |
|---|---|---|
| **首组不插标签 → 断言失败** | 最初设计「首组不插分隔，避免左边缘空隙」，但这让「总览」组没有标签，且 CSS 的 `:first-child` 规则白写了 | 改为**首组也渲染**，靠 CSS `:first-child` 去掉左边框。语义更完整，视觉不突兀 |
| **Python 字符串替换不匹配** | `renderTabs` 块替换失败 —— 我按 `read` 的输出手抄了缩进，实际源文件是 1 空格（` role="tab"`） | 改用**行号定位替换**（`find` + `del lines[a:b]`），不依赖精确缩进 |
| **smoke test 里 `document` 未定义** | Node 全局没有 `document`，它在 vm sandbox 里 | 改用 `sandbox.document` |

### 2.3 「游玩分析」Tab（`key: 'play'`, order 25, group `analysis`）

**6 个模块**：

| # | 模块 | 依赖 | 状态 |
|---|---|---|---|
| ① | 时长分档 donut（count ⇄ hours 双模） | `host.calcPlaytimeDist` | 新增 |
| ② | 5 维雷达 + 玩家画像 | `host.computeInsightData` | 新增 |
| ③ | 最近两周游玩 | `host.fetchRecentPlayedGames` | 新增 |
| ④ | 时长集中度 Pareto | — | ⭐ 从总览逐字迁入 |
| ⑤ | 活跃度分层 | `host.getAcquiredMap` | ⭐ 从总览逐字迁入 |
| ⑥ | SCI 剧情完成度分档 | `host.hltb` | 新增（软依赖，无索引则整块不渲染） |

**布局**：
```
┌ 时长分档 donut ┐ ┌ 5 维雷达 ┐ ┌ 最近两周 ┐   ← 3 列 grid
├ 时长集中度 Pareto ┐ ┌ 活跃度分层 ┐              ← 2 列 grid
└ SCI 分档（全宽，可选）┘
```

**雷达图**：框架无 `radarChart`，写了紧凑自包含实现 `buildRadar(dims)`（5 轴 / 4 层网格 / 渐变填充 / 独立配色 `RADAR_COLORS`）。主脚本的 `renderRadarStatsPanel` 版带渐变 defs + 统计面板，**未搬**（Tab 里用不上统计面板，且主脚本那份 CSS 在主脚本内联区，搬过来要连带搬 CSS）。

**SCI 分档**：
```js
const PT_SCI_BUCKETS = [
    { key: 'stalled',    max: 0.35, color: '#94a3b8', zh: '序章搁浅' },
    { key: 'unfinished', max: 0.8,  color: '#60a5fa', zh: '剧情未竟' },
    { key: 'done',       max: 1.3,  color: '#34d399', zh: '剧情通关' },
    { key: 'explorer',   max: 2.5,  color: '#fbbf24', zh: '支线探索家' },
    { key: 'free',       max: Infinity, color: '#f97316', zh: '自由漫游' },
];
// SCI = (playtime_forever / 60) / mainStoryHours
```
**口径纪律**：`h.m > 0` 才进分母（`story=0` 表示 HLTB 无数据，**不是**「剧情 0 小时」）；`sci <= 0` 剔除。

### 2.4 「库分析」Tab（`key: 'library'`, order 15, group `analysis`）

**3 个模块**：库存 KPI 四卡 / ⭐ 年代分布双环 / 沉默库存

#### ⭐⭐ 年代双环 —— 本次最要紧的设计决策

**问题**：HLTB 全量 73,282 条只有 38,124 条能匹配到 Steam appid。未匹配的 32,763 条是**主机独占游戏**（Star Fox / Wipeout / Pop'n Music 等），且这批年代显著偏老。

**实测偏差**（已匹配 − HLTB 全人口）：

| 年代桶 | 已匹配 | 全人口 | 偏差 |
|---|---|---|---|
| pre04（2004 前） | 3.6% | 17.7% | **−14.8pt** |
| 04-14 | 9.6% | 17.6% | **−8.7pt** |
| 15-24 | 68.3% | 47.6% | **+18.8pt** ⚠️ |
| 25+ | 18.4% | 10.7% | **+7.3pt** |

⇒ 单画「已匹配部分」的年代环，会把 2015-2024 占比**从真实的 47.6% 夸大成 68.3%**。

**解法**：
```
外环 = 我的库（Steam 可用部分）
内环 = HLTB 全人口参考（含主机独占）
差异 = 样本偏差，肉眼可见
```

**实现**：
1. `donutChart` 新增 `inner` 选项（主脚本 `:23000` 附近）—— 画第二个更小的环
2. `host.hltb.reference()` 返回 `fullEraDist`（全人口）+ `bias`（偏差表）
3. 库分析 Tab 组装双环 + 偏差提示条（取 `|biasPt|` 最大的桶，`>= 5pt` 才提示）

**`donutChart` 内环扩展**（主脚本）：
```js
inner = null, innerGap = 6,   // 新增解构项
// ...
if (inner && Array.isArray(inner.slices) && inner.slices.length) {
    const ir = r - thickness - innerGap;          // 内环半径
    if (ir > 12) {
        const ith = Math.min(inner.thickness || Math.max(8, Math.round(thickness * 0.6)), ir);
        const ir2 = ir - ith / 2;
        const iC = 2 * Math.PI * ir2;
        // ... 与外环同构的 slice 绘制
    }
}
```
> ⚠️ 内环半径必须 `> 12` 才画，否则小尺寸下会溢出；`ith` 要 `min` 到 `ir` 防止负半径。

### 2.5 host 契约扩展

**① 补挂 3 个既有能力**
```js
calcPlaytimeDist: (games, mode) => calcPlaytimeDist(games, mode),
isDlc: (appid) => (SGLV_API && typeof SGLV_API.isDlc === 'function') ? SGLV_API.isDlc(appid) : false,
computeInsightData: () => (typeof computeInsightDataCachedSgis === 'function' ? computeInsightDataCachedSgis() : null),
```

**② 新增 `host.hltb`（HLTB 索引加载器）**

⚠️ **刻意不用 `@resource`** —— 索引文件尚未托管到 jsDelivr 时，`@resource` 拉取失败会**连带影响整个脚本的元数据解析**（不是只影响这个功能）。改走 `GM_xmlhttpRequest` 远程加载 + 失败静默降级。

```js
hltb: (function () {
    const DEFAULT_BASE = 'https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data';
    const state = { ready:false, loading:false, err:'', shards:[], reference:null, base:'' };
    const shardCount = 8;
    // load(): ① 先拉 reference.json（失败不阻断）② 再拉 8 个分片
    // get(appid): 分片 = (appid >> 1) % 8 → Int32Array 二分查找
    // isReady/isLoading/error/reference/stats
})(),
```

**⭐ 分片键必须是 `(appid >> 1) % 8`**，不是 `appid % 8`：
> Steam 全量 82,494 个 appid 中 **99.90% 是偶数**（只有 86 个奇数）。
> `appid % 8` 会让 1/3/5/7 四片几乎为空（离散度 99.9%）；
> `(appid >> 1) % 8` 离散度 **2.9%**。
> 这条已写进 `build-index.js` 的 manifest（`shardRule: "appid>>1"`），运行时按同一公式算。
> ⚠️ 两边不一致 = 静默查不到数据。manifest 字段就是为此存在。

**③ 配置项**：`GM_getValue('sglv_hltb_base', '')` 可覆盖 CDN 根路径（自建镜像 / 换源）。

### 2.6 i18n

主脚本 `T` 字典新增 **34 个键**（`ptPlay*` 16 个 + `ptLib*` 7 个 + `ptPot*` 11 个）。
命名沿用现有 `pt` 前缀 + 驼峰，与 `ptConcTitle` / `ptActTitle` 同族。

---

## 3. 验收记录

### 3.1 语法

```
✓ steam-game-library-viewer.user.js
✓ libs/sglv-libs-ptw.lib.js
✓ test-scripts/smoke-ptw-runtime.js
✓ hltb-scraper/build-index.js
✓ data-hub/{bin/hub.js, src/{db,ingest,query,server}.js}
```

### 3.2 PTW 端到端冒烟（真实框架 + 真实 Tab 库 + 最小 DOM stub）

```
✅ 9 个 Tab 全部注册(价格 Tab v2.22.2 下线 / v2.32.0 新增游玩分析+库分析)
✅ 所有 Tab 探测为可用
✅ open 创建浮窗并渲染 Tab 栏
✅ Tab 栏分组标签正确渲染(v2.32.0)
✅ Tab「overview」/「play」/「library」/「all」/「calendar」/「family」
   /「achievements」/「price」/「value」/「streak」mount 无异常且产出内容
✅ 钻取联动 goTo 切换 Tab 不抛错
✅ CSV 导出可用
✅ 诊断结构完整
✅ close 正常关闭
────────────────────────────────
通过 19 / 19  ✅ 全部通过
```

**新增断言**（分组渲染）：
```js
for (const g of ['概览','分析','明细','垂直']) assert(html.indexOf('>'+g+'<') >= 0, ...);
assert(spanCount >= 4, ...);                                    // 分组标签 ≥4
assert(html.indexOf('aria-hidden="true"') >= 0, ...);           // 装饰性文字对读屏器隐藏
assert(!/<button[^>]*>\s*<span class="sglv-ptw-tabgroup"/.test(html), ...);  // 分组标签不得是 button
assert(keyCount === 9, ...);                                   // 9 个真 Tab
```

### 3.3 data-hub 单测

```
ℹ tests 27   ℹ pass 27   ℹ fail 0
```

### 3.4 构建脚本端到端

```
$ node build-index.js --mode appid --appmap … --unmatched hltb-steam-unmatched.jsonl
── appid 匹配 ──  成功 join 35,272   覆盖率 54.6%
── 参考分布 ──    未匹配记录 35,158
                  年代偏差(pt)  pre04:-14.8  04-14:-8.7  15-24:+18.8  25+:+7.3
── 写出 ──        35,272 条 / 0.54 MB / 8 片（均片 70 KB）
```

---

## 4. 第二轮：数据托管到 jsDelivr + 端到端验证

### 4.1 分发（双仓模式）

产物托管到**公开分发仓** `steamplus-kit/steam-namespace` 的 `data/` 目录：

```
https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data/hltb-index-v1.{0..7}.json
                                            …/hltb-index-v1.manifest.json
                                            …/hltb-index-v1.reference.json
```

| 文件 | 大小 | 内容 |
|---|---|---|
| 8 个分片 | 各 ~70 KB | 列存 `ids`/`years`/`story` |
| manifest | 1.9 KB | 条目数、覆盖率、`shardRule`、分片清单、`builtAt` |
| reference | 1.5 KB | `fullEraDist`（全人口年代分布）+ `bias`（偏差表） |
| README.md | 3.9 KB | 源文件位置、构建命令、**分片规则原因**、覆盖率口径 |

**数据文件是 JSON，无法加横幅注释** → 把「源文件在哪、怎么重建、分片规则为什么是 `(appid>>1)%8`、覆盖率口径」写进 `data/hltb-index-v1.README.md`。

### 4.2 ⭐ 端到端测出的 2 个真 bug

真实写了一段 e2e 脚本，**完全复刻 `PTW_HOST.hltb` 的加载逻辑**从 jsDelivr 拉取并逐条查表比对 —— 这种「按真实链路复刻」才能暴露的问题，静态检查看不出来。

#### Bug ①：`Float32Array` 精度损失

| 项 | 值 |
|---|---|
| 现象 | 构建产物 `story: 3.12`，运行时查到 `3.119999885559082` |
| 比对结果 | **16,439 / 35,272 条「不一致」**（全是精度问题，整数值的 18,833 条正常） |
| 根因 | `Float32Array` 约 7 位有效数字，float64 的 `3.12` 存不进去 |
| **真实危害** | 不只是显示问题 —— **SCI 分档边界会错档**（如 SCI 恰为 0.35 时 `0.3499999` 落进上一桶） |
| 修法 | `Float32Array` → **`Float64Array`**。内存代价 141KB → 282KB，可忽略 |
| 复验 | 35,272 命中 / 0 未命中 / **0 不一致** ✅ |

#### Bug ②：串行拉片，首加载 17.6 秒

| 项 | 值 |
|---|---|
| 现象 | 8 个分片串行 `await`，首加载 **17.6s**（用户点开「库分析」要干等） |
| 修法 | `Promise.all` 并行拉取 |
| 复验 | **823ms**（CDN 边缘命中后更快；冷启约 2-3s） |

### 4.3 一次「疑似丢数据」的排查（结论：不是 bug）

排查中一度怀疑「CSV 里 2,353 个 appid 没进索引」是数据丢失。逐层追查后确认是**预期内过滤**：

| 原因 | 条数 | 说明 |
|---|---|---|
| `type ≠ 'game'` | 2,095 | HLTB 的 `multi`(战役包/合集 1,612) / `compil`(195) / `endless`(151) / `sports`(71) / `dlc`(50) / `mod`(13) / `hack`(3) —— 不是「一款游戏」 |
| 未发售（`releaseYear` 为 null） | 978 | 如 Persona 6 / Tides of Annihilation —— 既无发行年也无剧情时长 |

⇒ **已发售游戏的 appid 映射是完整的**（38,124 确认 − 2,353 非分析对象 = 35,272 入索引）。
已把这条口径写进 `build-index.js` 注释 + 两份 README，避免后人再误判。

### 4.4 顺带加的两处工程细节

| 项 | 说明 |
|---|---|
| **数据新鲜度提示** | `manifest.builtAt` 超过 30 天 → console 警告「索引已 N 天未更新」 |
| **CDN 缓存说明** | jsDelivr 对 `@main` 分支有最长 12h 缓存；需立即生效时把 GM 值 `sglv_hltb_base` 指向 commit SHA / tag 固定 URL |

---

## 5. 已知问题与未竟事项

### 4.1 ⚠️ 仓库既有的单测失效（**非本次引入**，已用 `git stash` 对比基线确认）

`test-scripts/test/` 下 12 个单测套件中有 10 个报错，原因是它们找的是**带版本号的旧文件名**：

```
AssertionError: 未找到主脚本文件 steam-game-library-viewer-*.user.js
```

仓库已改为「文件名永不携带版本号」（README 开发规范第 1 条），但这些测试仍按 `steam-game-library-viewer-*.user.js` 查找 → 全部失效。
**与本次改动无关**，但意味着**这些套件目前无法提供回归保护**。修它属于独立任务（改 10 个测试的 `loadLatestMain` 路径解析），建议单开一次改动。

> 仍能跑的：`sglv-cover-fallback.lib.test.js`（55 通过）、`sglv-game-collection.lib.test.js`（152 通过）。

### 4.2 未竟事项

| # | 事项 | 阻塞 | 说明 |
|---|---|---|---|
| 1 | **潜力清单 Tab** | 依赖 `game-db` genres 覆盖 | 口味向量需要标签数据；覆盖率不足时整个模块应隐藏 |
| 2 | ~~HLTB 索引托管~~ | — | ✅ **已完成**（2026-10-20 推 `steam-namespace`，10 个文件 CDN 实测 200） |
| 3 | **类型分布模块** | 同上 | 库分析 Tab 预留了位置，待 genres 数据就绪 |
| 4 | **`hltb` 索引的 IDB 缓存** | 未做 | 当前每次会话远程拉 8 个分片（0.58 MB，并行后 823ms）。可后续落 IDB 永久缓存 + `builtAt` 版本失效 |
| 5 | **SteamKit 集成** | 另一仓库 | 见 `SteamKit-Crx/docs/ai-agent-integration-design.md` |

### 4.3 已知的设计取舍

| 取舍 | 选择 | 理由 |
|---|---|---|
| 分组标签类型 | `<span>` 而非 `<button>` | 不抢 roving tabindex 焦点；带 `aria-hidden` |
| 首组是否显示标签 | **显示**（靠 CSS 去左边框） | 语义完整；「总览」单独一个 Tab 时也能看出分组 |
| HLTB 加载方式 | 远程 + 静默降级，**不用 `@resource`** | `@resource` 拉取失败会连带影响整个脚本的元数据解析 |
| 雷达图实现 | Tab 内写紧凑版，**不搬**主脚本版 | 主脚本版带渐变 defs + 统计面板 + 依赖主脚本 CSS，搬过来成本高于收益 |
| 总览迁移方式 | 逐字搬 + 只删调用 | 硬约束，避免"顺手优化"引入回归 |
| 独立单文件副本 | **不保留** | 合并文件是唯一源，两份同源代码必然漂移 |

---

## 6. 审核指引（后期 review 快速定位）

| 想看什么 | 去哪 |
|---|---|
| 分组机制怎么实现的 | `libs/sglv-libs-ptw.lib.js` → `TAB_GROUPS` / `registerTab` / `renderTabs` |
| 新 Tab 在哪 | `libs/sglv-libs-ptw.lib.js` → 搜 `sglv-ptw-tab-play.lib.js` / `sglv-ptw-tab-library.lib.js` 分段 |
| 迁移的代码是否真逐字 | 对比 `sglv-ptw-tab-play.lib.js` 段的 `renderConcentration` / `renderActivity` 与迁移前 |
| host 补挂了什么 | `steam-game-library-viewer.user.js` → `PTW_HOST` 内搜 `v2.32.0` |
| HLTB 索引加载器 | 同上 → 搜 `hltb: (function ()` |
| 双环怎么画的 | 主脚本 → `donutChart` 内搜 `v2.32.0 内环` |
| 文案 | 主脚本 → `T` 字典内搜 `v2.32.0` |
| 验收断言 | `test-scripts/smoke-ptw-runtime.js` → 搜 `v2.32.0` |
| 年龄偏差数据从哪来 | `hltb-scraper/build-index.js` → 搜 `--unmatched` / `fullEraDist` |

---

## 7. 变更文件清单（供 diff 审核）

```
steam-game-library-viewer/steam-game-library-viewer.user.js          |  ~230 ++
steam-game-library-viewer/libs/sglv-libs-ptw.lib.js                  |  ~600 ++
steam-game-library-viewer/test-scripts/smoke-ptw-runtime.js         |  ~120 ++
hltb-scraper/build-index.js                                          |  ~110 ++
data-hub/src/db.js                                                    |   ~40 ++
data-hub/src/ingest.js                                                |   ~55 ++
data-hub/src/query.js                                                 |   ~45 ++
data-hub/bin/hub.js                                                  |   ~30 ++
steam-game-library-viewer/docs/ptw-analysis-tabs-design.md           |  (新)
steam-game-library-viewer/docs/ptw-analysis-dev-log.md               |  (本文件)
```

**分发仓** `steamplus-kit/steam-namespace`（公开）：
```
data/hltb-index-v1.{0..7}.json          |  8 × ~70 KB   分片
data/hltb-index-v1.manifest.json        |  1.9 KB
data/hltb-index-v1.reference.json       |  1.5 KB
data/hltb-index-v1.README.md            |  3.9 KB      构建与口径说明
```

**版本号**：`2.31.6` → `2.32.0`（新增功能 → minor）

> 📌 **后续补记（2026-10-20 上午）**：P1 阶段「15 个插件接入 `registerPlugin`」时，
> SGLV 也补了 `@grant GM_info` + `@require` 共享宿主 + `registerPlugin` 调用，
> 版本号再次递增 → **2.33.0**。本文档记录的 2.32.0 是「分析层落地」那一版的版本。
