# SIH 拆包学习报告（2026-11-25）

> 对象：Chrome Web Store **Steam Inventory Helper** v2.14.5（扩展 ID `cmeakgjggjdlcpncigglobpjbkabhmjl`）
> 方法：从 Chrome 更新服务直取 CRX3（68 MB / 1616 文件）→ 解包 → 读 manifest / 内容脚本 / bundle / 语言包
> 解包产物：`_tmp_sih/unpacked/`（gitignored，临时目录，不入库）
> 对照：`steam-market-enhancer.user.js` v2.10.5（改动前）

## 1. SIH 是什么体量

- Manifest V3，`service-worker.js` + 约 40 组 content_scripts；`host_permissions: <all_urls>`；
  27 种语言；`bundle/js/background.js` 3.2 MB、`js/siteExt/marketListing.bundle.js` 1.86 MB。
- 市场相关核心文件：`js/market.js`（注入编排 / SPA 钩子）、`js/market.script.js`（我的挂单）、
  `js/PriceQueue.js`（限价队列）、`js/siteExt/market*.bundle.js`（React 版市场页）、
  `_locales/*/controls.json`（约 1240 条功能键）。
- 功能面：库存估值 / 逐件利润 / 跨市场比价 / 堆叠 / 交易通知 / 快速接受 / 求购单批量操作 /
  价格提醒 / 书签分组 / 多市场排序 / CS2 float·phase·sticker / 开箱统计。

## 2. 值得借鉴的候选（按「本脚本缺 + 纯展示/计算可落地 + 不违反 SSA」排序）

| # | 候选 | SIH 证据 | 本脚本现状 | 判定 |
|---|---|---|---|---|
| 1 | **低于市场价出售保护** | `instant_sell_protection: true`、`_percent: 30`、`_days: 7`；语言包说明「低于最低挂单/最近成交价 X% 或稀有件 N 天未成交即不卖」 | 快速出售只警告「卖太贵」（≥2×/≥5×），**不警告卖太便宜**；默认定价模式恰是 `instant`（最高求购价） | ✅ **已落地 v2.11.0** |
| 2 | 价格图 liquidity（成交量）开关 | `steam_graph.hide_cumulate/show_cumulate` | SSR 已取 `{t,medianCents,vol}`，但 SVG 图只画价格线，成交量只在统计卡显示 | ✅ **已落地 v2.12.0**（图内加柱，零新请求） |
| 3 | 求购单 10× 余额约束校验 | `market.buy_order_controls` 的 qty×price≤钱包余额与置顶 | 只读展示买盘，不做求购单写操作 | ✅ **v2.13.0 部分落地**：只读「求购余额试算」（只算不拦）+ 批量取消求购单（开关默认关）；不代下求购单 |
| 4 | 多市场自适应排序 + 每平台佣金表 | `sorting_market`、`tradingPlatformCommissions` | 双平台（BUFF / 悠悠）比价 + 单一 `platformFeeFactor` | ⏸ 不做：当前平台数少，配置面扩大但收益小 |
| 5 | React 就绪事件握手（hooks / hydrated / navigated） | `STEAM_HOOKS_READY` / `REACT_HYDRATED_COMPLETED` / `STEAM_NAVIGATED` 三段 Promise + 一次性注入 | v2.10.5 已用「SSR 快照 + SPA 导航守卫」自研方案解决同类问题 | ❌ 不照搬：两套机制并存只会重复失效点 |
| 6 | 书签分组 / 价格提醒分类 / CS2 float 检索 | `BOOKMARKS_*` 十余条消息、`searchPaintSeedAndFloat` | 已有「池子行情 + 价格提醒 + vol 徽章」 | ❌ 不照搬：功能重叠且 CS2 专有，非通用市场脚本目标 |

## 3. 已落地：v2.11.0 防低卖保护

**借鉴的是思路，不是代码**——SIH 是闭源打包 Angular bundle，且其保护会**拦截**出售；
本脚本保持「只提示不拦截」，不代用户下单。

- 纯函数 `smeLowSellGuard`：同口径比较（拟售价 = 买家支付价）→ ≥30% `high` / ≥15% `warn` /
  参考过期 `warn` / 未知 `none`。
- 参考源 `smeLowSellReference`：在售最低挂单优先；无挂单退到**已缓存**中位价，零新请求。
- 接线：快速出售 `updateWarning`、出售多件 `updateState`；文案明确「仅提示，是否出售由你决定」。
- 设置：库存页开关（默认开）+ 阈值 30% + 有效期 7 天。
- 守卫：`test/test-v2.11.0-low-sell-guard.js` 16 项，含 2 项变异验证（阈值改 50%、过期判定改 false 均翻红），
  注册进 `test/run-all.js`；改后 `npm test` 全绿。

## 4. 本次未采纳项的共性理由

1. **写操作扩张**：求购单/快速接受/批量下架全自动化 —— 本脚本的 SSA 纪律是「不自动下单、不点 Steam Guard 确认」。
2. **CS2 专有维度**：float / pattern / phase / sticker —— 本脚本覆盖 CS2/DOTA2/卡牌/杂项，专有字段无法泛化。
3. **重复建设**：SIH 的市场页钩子与 v2.10.5 已落地的 SSR 快照方案解决同一问题，不宜两套并存。

## 5. 写操作扩张的处理结果（v2.12.0 / v2.13.0）

「全自动化」不照搬，改为**写操作白名单 + 逐项开关 + 二次确认 + 可停止 + 限流熔断**：

| SIH 的写操作 | 本脚本 | 版本 |
|---|---|---|
| 批量下架（跨页） | ✅ 全部 / 仅超价单；下架可逆 | v2.12.0，开关默认开 |
| 求购单余额约束 | ✅ 只读试算（只算不拦）+ 批量取消求购单 | v2.13.0，取消开关默认关 |
| 快速拒绝报价 | ✅ 不损失任何资产 | v2.13.0，开关默认关 |
| 快速接受报价 | ⚠ 仅限**纯收礼**（我方不出物品）；带备注 / 好友关系不确定不接受 | v2.13.0，开关默认关 |
| 接受 + 令牌自动确认（`mobileconf/*`） | ❌ 需交出令牌密钥，等于交出全部交易控制权 | 不做 |
| 创建求购单 / 双向报价自动接受 | ❌ 花钱包余额；估价 / 暂挂 / 钓鱼风险 | 不做 |
