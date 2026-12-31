# Ubisoft 平台增强（ubisoft-platform-enhancer）

![概览页签](../docs/images/platform-ubisoft-panel.png)

单文件用户脚本：`ubisoft-platform-enhancer.user.js`（v1.1.0）。参考实现：`1959771708/ubisoft-library-export`。

v1.1.0：界面布局优化（对齐 EA / GOG / Epic 平台增强）——面板加宽至 432px；导出页按钮等宽对齐、进度条加粗、
日志加高、账号名突出；浮窗改胶囊形，悬停展开「Ubisoft 助手」标签、读取后显示数量徽章、读取中脉冲环。

## 会话与换票（这套接口最容易踩的地方）

- 网页登录把整份会话写进 **localStorage**，但两个域的形状不同：
  - `connect.ubisoft.com` → `PRODloginData = {ticket, sessionId, userId, nameOnPlatform, email, expirationDate(ms)}`
  - 区域站（如 `zh-cn.ubisoft.com`）→ `PRODOverlayConnectLoginData = {opId, ticket, user_id, sessionId, expiration(ISO)}`，
    另有 `PRODloginData = {opId, status, payload:{ticket, userId, sessionId, expiration}}`
- localStorage 是**按 origin 隔离**的：在 A 域登录、到 B 域读，永远是空 —— 这是「登录完被甩到别处就报没会话」的根源。
- 网页拿到的票属于「登录 appId」，直接调库存接口会 401；脚本先 `POST /v2/profiles/sessions` 换成本脚本 AppID 的票。
- 任一请求 401/403 会自动换票重试一次，仍失败才报「登录过期」。

## 数据口径

- 权益接口 `entitlements` 有三种载荷形态（裸数组 / `entitlements[]` / `entitlements.nodes[]`），统一 `pickEntitlements`。
- 过滤：`type` 非 `game`（DLC/内购）、`availability=expired`、`accessLevel` 非 `owned`（默认排除，设置里可放开）。
- 同一 `spaceId` 多条权益收敛成一条，重复数单独记 `duplicateSpaceIds`。
- 标题与平台来自 GraphQL `games(spaceIds:)`，平台片段有四处来源（`platform` / `availablePlatformGroups` /
  `availablePlatforms.nodes` / `viewer.meta.ownedCrossplayPlatforms.nodes`），取并集去重。
- **权益接口不提供入库/购买时间**，所以本脚本没有年度时间线；分析维度是平台覆盖、可用性、
  授权级别、**系列聚类**（Ubisoft 的库天然按 IP 成簇，这是这套数据里信息量最大的一维）。
- 系列用规则表匹配（`SERIES_RULES`），同时兼容 ASCII `'` 与弯撇号 `’`；匹配不上返回 `null`，不硬凑；
  只有命中 ≥2 款的系列才进「系列分布」。

## 导出物

`*.json`（含 `analysis`）、`*.csv`（明细含系列列）、`*-summary.csv`（平台/可用性/授权级别/系列四段）、
`*.md`（报告）、剪贴板摘要。

快照：`{at, accountId, gameCount, items{spaceId:name}}`，最多 20 份，导出后自动比对新增/移除。

## 存储

`@grant none`，配置与快照写同源 `localStorage`（`ubie.cfg.v1` / `ubie.snapshots.v1`）。快捷键 `Alt+U`。

## 已知限制

- 代理/换区场景下可能落到区域站：脚本在区域站也能读票，但需要能换票成功（环境自检会分别报告「有没有票 / 能不能换 / 能不能读库」）。
- 标题拿不到时导出不失败，只保留 `spaceId` 主键，并在 `summary.titleError` 里记英文错误码。
- 面板列表最多渲染 300 条，完整数据看 CSV。

## 验证

```bash
node --check ubisoft-platform-enhancer/ubisoft-platform-enhancer.user.js
node ubisoft-platform-enhancer/test/run-tests.mjs
```

测试覆盖：三种载荷形态、权益分类（含 includeNonOwned）、spaceId 收敛幂等、平台多源并集、
系列规则（含弯撇号）、过期时间归一与判定、分析汇总、快照差异、CSV/报告/摘要生成。
