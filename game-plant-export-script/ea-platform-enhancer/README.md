# EA 平台增强（ea-platform-enhancer）

![概览页签](../docs/images/platform-ea-panel.png)

单文件用户脚本：`ea-platform-enhancer.user.js`（v1.1.0）。参考实现：`1959771708/ea-library-export`，
本脚本在其数据采集口径上重写，并把「聚合分析 + 多格式导出」做成一等公民。

v1.1.0：界面布局优化——面板加宽至 432px；游戏库改双行条目（名称行 + 时长/入库/平台元信息行，未游玩灰显），
搜索与排序同行；右下角浮窗换用与图标一致的 E 三横标志，悬停展开「EA 助手」标签、读取后显示数量徽章、
读取中脉冲环；导出页按钮等宽对齐、进度条加粗。

## 鉴权与取证路径

1. 隐藏 iframe 静默向 `accounts.ea.com` 要 `DX_DROP_JS_WEB_APP` 令牌
   （`prompt=none`，回调同源 `/static-pages/auth.html`，由该页调 `window.parent.handleToken`）；
2. 用 Bearer Token 打 `service-aggregation-layer.juno.ea.com/graphql`（服务端对浏览器回 `ACAO: *`，
   所以页面内 `fetch` 就够，不需要 GM 跨域）；
3. 401/403 换一次令牌；429/5xx/网络错指数退避重试 2 次。

`/static-pages/auth.html` 是回调页，脚本在那里**不挂面板**（挂了会挡父页逻辑）。

## 数据口径

- `ownedGameProducts(storefronts: [EA])`（可切 `[EA, STEAM, EPIC]`）→ 按 **gameSlug** 收敛。
- 过滤器（每类都有独立计数，不合并成一个「已排除」）：
  - 试玩：`product.trialDetails.trialType` 存在
  - DLC / 扩展开：`legacyOffers.displayType ∈ {ADDON, EXPANSION, DLC}` 或 `baseItem.gameType ∈ {extra_content, expansion}`
  - 非本体：既无 `product`、`legacyOffers` 也没标 FullGame/Game/Bundle 的条目（Sims 4 扩展包、虚拟货币、内购 Offer）
- 关联 vs 原生：`gameProductUser.ownershipMethods` 只含 `STEAM` / `EPIC` → 记为「关联入库」（`linkedOnly`），
  其余算 EA 原生。这一维直接影响「我的 EA 库到底有多少」这个数字，所以 UI / CSV / 报告都带。
- 游玩时长取 `recentGames.totalPlayTimeSeconds`，分桶边界是常量 `PLAYTIME_BUCKETS`（UI/CSV/报告共用一份）。
- 入库时间取 `gameProductUser.initialEntitlementDate`；EA 对未记录的条目回 `1970-01-01` 哨兵值，
  统一清洗成 `null`（否则统计会凭空多出 1970 年一堆游戏）。
- 订阅来自 `me.subscriptions`，报告中单列一段；过期项在面板审计里被过滤。

## 导出物

`*.json`（含 `analysis` / `subscriptions`）、`*.csv`（明细）、`*-summary.csv`（年度/平台/时长/所有权四段）、
`*.md`（报告）、剪贴板摘要。

快照：`{at, accountId, gameCount, items{gameSlug:name}}`，最多 20 份，导出后自动与上一份比对新增/移除。

## 存储

脚本 `@grant none`，配置与快照写同源 `localStorage`（`eae.cfg.v1` / `eae.snapshots.v1`），
与网页同一环境，不引入 GM 依赖。快捷键 `Alt+E` 开关面板。

## 已知限制

- 需要在 `www.ea.com` 登录；隐式流令牌会过期，过期后重新读取即可（脚本自动换一次）。
- `www.ea.com` 是 Next.js 站，hydration 可能清掉注入节点，脚本每 1.5s 自检补挂。
- 时长只覆盖 EA 侧记录；关联入库的游戏（Steam/Epic 玩）通常没有 EA 时长。
- 面板列表最多渲染 300 条，完整数据看 CSV。

## 验证

```bash
node --check ea-platform-enhancer/ea-platform-enhancer.user.js
node ea-platform-enhancer/test/run-tests.mjs
```

测试覆盖：令牌 hash 解析、1970 哨兵清洗、平台归一、DLC/试玩/非本体判定、关联判定、去重优先级、
时长分桶边界、分析汇总、快照差异、CSV/报告/摘要生成、SVG 图表。
