# SGLV PTW（游戏数据浮窗）CHANGELOG

> **本文档只覆盖到 v2.22.0（Phase 4–5）**。之后的分析层演进（v2.32.0 游玩分析 / 库分析、v2.37.0 库价行情等）
> 统一记在 `docs/CHANGELOG.md`，设计细节见各自的 `docs/ptw-*.md`（例如 `ptw-library-quote-analysis.md`）。

## v2.42.0 —— 下拉弹层可读性 + 选择器默认态错位（两处视觉修复）

- 详见 `docs/CHANGELOG.md` 的 v2.42.0 条目
- 落点：`libs/sglv-libs-theme.lib.js`（基座 3.4.1 原生 select 弹层配色）
  + `libs/sglv-libs-ptw.lib.js`（框架导出 `ensureListPickerCSS`；成就 / 价值 Tab 挂载时提前注入）
- ⚠️ 基座样式只改 theme 库，改完必须跑 `node docs/inline-theme-into-ptw.js`
- 验证手段：`test-scripts/gen-ptw-preview.js`（新增「成就选择器默认态」与「下拉弹层页内替身」两块取证区）

## v2.41.0 —— 浮窗质感升级（参考 Dota「物品轮回」面板）

- 详见 `docs/CHANGELOG.md` 的 v2.41.0 条目「浮窗质感升级」
- 落点：`libs/sglv-libs-theme.lib.js`（基座真源）+ `libs/sglv-libs-ptw.lib.js` 骨架层
  —— 基座 2.6「PTW 浮窗材质作用域」+ 3.1/3.2/3.3 + 3.9「共享行组件」
- **Tab 栏**：移除不可点击的分组文字标签（「概览/分析/明细/垂直」），分组语义改用组间 1px 发丝竖线；
  分组顺序机制保留
- ⚠️ **基座样式只改 `libs/sglv-libs-theme.lib.js`**（token / 基座唯一真源），
  改完必须跑 `node docs/inline-theme-into-ptw.js` 重新生成 PTW 库里的内联副本 ——
  直接改内联副本会被下次重跑**静默抹掉**；`test-scripts/verify-ptw-theme-sync.js` 负责兜底
- 验证手段：`test-scripts/gen-ptw-preview.js`（真实 CSS + 模拟 DOM 的预览页，dark / light 两套）

## v2.37.0 —— 新增「库价行情」Tab（`quote`）

- 详见 `docs/ptw-library-quote-analysis.md` 与 `docs/CHANGELOG.md` 的 v2.41.0 条目
- 算法单测：`test-scripts/test-ptw-quote-algo.js`（43 例）

## v2.22.0（Phase 4–5）2026-10-13

### 新增
- **游玩足迹 Tab（`streak`）**：连续游玩天数（当前/历史最长）、年度游戏排名、首次上手、三态采样日历、**里程碑徽章（T4.3）**
  - 数据来自本地每日快照（Steam 官方无逐日历史），诚实口径：未采样日 ≠ 没玩；无数据不点亮徽章
  - 里程碑 10 枚（连续 3/7/30 天、活跃 10/50/200 天、年度 100/500 小时、上手 20 款、覆盖率 ≥80%），bronze/silver/gold 三档
- **每日快照采集（T4.1）**：`PTW_HOST.playtimeHistory`（collect/load/days/dayKey/clear/maxDays），IDB 滚动 90 天
- **设置与诊断卡（T5.1）**：浮窗头部 ⚙ 入口 —— 运行状态、熔断器管理、清除足迹历史、诊断事件
- **熔断器（T5.3）**：同一 Tab 连续 3 次 mount 失败自动停用，熔断卡带「重试」；状态随 `SGLVPTW.diagnose().breakers` 暴露
- **契约快照测试（T5.4）**：`verify-ptw-contract.js`，99 项能力基线（`docs/ptw-host-contract.snapshot.json`），删能力即阻断
- **内联同步性校验**：`verify-ptw-inline-sync.js`（11 项），改库忘内联的唯一拦截关卡
- **Tab key/order 唯一性守卫** + **requires ↔ 使用双向比对**（并入 `verify-ptw-deps.js`，26 项）

### 修复（P0）
- **Tab 切换在真实浏览器全面失效**：`switchTab`/`ensureDegradedPane` 中 `$$('.${NS}pane', …)` 为单引号字符串，`${NS}` 不插值 → `querySelectorAll` 收到非法选择器抛 `SyntaxError`。冒烟 stub 的 querySelectorAll 不解析 CSS 语法故未拦截 —— 真机灰度必现。教训：**stub 必须贴近真实行为**
- `getBadgeMarkets` 单值传参抛 TypeError（桥接做双向归一）
- `PTW_HOST` 缺失 `storage`/`fetchFamilyInfo` 致家庭对比 Tab 静默空白（v2.21.0 修复，此处补记）

### 改进
- **无障碍（T5.2）**：Tab 栏 `tablist`/`tab`/`tabpanel` 三件套 + `aria-controls`/`aria-labelledby` 关联 + ←/→/Home/End 键盘导航 + roving tabindex
- **窄屏适配（T5.2）**：Tab 栏横向滚动、标题截断、设置卡贴底全宽
- Tab order 冲突重排：`10 overview / 20 all / 30 family / 35 achievements / 40 price / 45 streak / 50 value / 60 calendar`
- requires 声明清理：all 补 `isGameOwnedByMe`、family 补 `fetchFamilyInfo` 删 `getFamilyInfo` 残留、value `SGLVCharts` 软依赖化、streak 删死变量

## v2.21.0（Phase 2–3）2026-10-13

- 浮窗三层架构外部化：框架 + 8 个 Tab 库（总览/全部/家庭/成就/价格/价值/月历/足迹），主脚本薄壳化（-1,142 行）
- 新增成就分析（稀有度 4 档/时间线/获取速度）、价格分析（史低三分类/布林带/趋势拟合）、价值分析（挂卡进度推断/徽章五维评分/卡牌市场）三个能力 Tab
- 过渡态：9 个库 `@require` 注释态（PENDING 占位），`build-ptw-inline.js` 顺序内联 4,329 行
- 工具链：语法/桥接/完整性/依赖闭合/单测/冒烟 六类校验，统一入口 `scripts/verify-all-ptw.sh`

## 算法移植来源
- 价格稳定性：`steam-game-hub-2.0/packages/data-core/src/analysis/priceStability.ts`（16 个纯函数）
- 卡牌掉落推断：`steam-kit/src/utils/card-drop.ts:105-167`（含 `_maxLevel` 满级判定增强）
- 成就稀有度口径：主脚本 SGIS（分档阈值 50/20/5）
