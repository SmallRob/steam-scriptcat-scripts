# GOG 平台增强（gog-platform-enhancer）

![免费页签](../docs/images/platform-gog-free.png)

单文件用户脚本：`gog-platform-enhancer.user.js`（v1.1.0）。面板右下角悬浮球，或 `Alt+G`。

v1.1.0：界面布局优化（对齐 EA 平台增强 1.1.0）——面板加宽至 432px；导出页按钮等宽对齐、进度条加粗、
日志加高、账号名突出；浮窗改胶囊形，悬停展开「GOG 助手」标签、徽章深色化、读取中脉冲环。

| 页签 | 内容 |
|---|---|
| 免费 | 0 元商品雷达：试玩识别、新上架标记、本地已领标记、免费 CSV / 剪贴板清单 |
| 概览 | KPI（游戏数 / 库面值 / 平均评分 / 总时长）、发行年份柱状图、平台·类型·评分分布、审计、与上次导出差异 |
| 导出 | 读取库存 → JSON / CSV / 汇总 CSV / Markdown 报告 / 剪贴板摘要 |
| 设置 | 地区币种、是否显示试玩、自动扫描、公开档案（实验） |

## 数据来源

| 用途 | 接口 | 是否需要登录 |
|---|---|---|
| 已购 id 列表 | `GET /user/data/games` → `{owned:[id...]}` | 是（同源 cookie） |
| 已购商品详情 | `GET /account/getFilteredProducts?mediaType=1&page=N&sortBy=title` | 是（同源 cookie） |
| 免费雷达 | `GET https://catalog.gog.com/v1/catalog?order=asc:price&productType=in:game` | 否 |
| 公开档案用户信息 | `GET https://users.gog.com/users/{username}` | 否 |
| 公开档案游戏列表 | `GET /u/{username}/games/stats?...` | **已被 GOG 加登录墙，多数返回 403** |

`@grant none` + 同源 fetch：`catalog.gog.com` / `users.gog.com` 的 CORS 只放行
`https://www.gog.com` 这个 Origin，所以脚本必须在 gog.com 页面上下文里跑，不要改成 GM 跨域。

## 免费雷达怎么判「免费」

- 目录接口按**价格升序**翻页（`order=asc:price`），一页 48 条；某页 0 元商品为 0 就停。
  实测免费商品到第 9 页结束（约 427 个），扫描上限 12 页兜底。
- **试玩/序章**：`tags` 含 `demo`，或标题命中 `Demo / Prologue / Prequel / 试玩 / 序章 / 前传`。
  默认不显示（只显示正式版），设置里可打开。判据是 `(^|[\s(:-])demo([\s):-]|$)`，
  所以 `Demolition Man` 不会被误判。
- **免费中 / 已结束**：靠最近一次扫描的 id 集合判定（`gpe.radar.ids` 持久化），
  不依赖时间戳相等 —— 否则重开页面后所有条目都会变成「已结束」。
- **新上架**：本次才第一次进账本（`firstSeenAt === lastSeenAt`）。
- **已领**：本地标记，GOG 免费游戏要自己点「添加到库」，脚本只记账。

> GOG 的限时赠送（giveaway）与永久免费在目录接口里都是 `¥0`，无法从价格字段区分；
> 本脚本的策略是**用账本记录首次出现时间**，等你确认后再标「已领」，
> 而不是假装知道哪些是限时活动。

## 库存分析口径

- 已购条目按商品 id 去重，剔除 `isGame=false` / `isMovie=true`（DLC、原声、影视）。
- **发行年份**来自 `releaseDate`：catalog 是 `"1999.06.01"`，account 接口是 unix 秒，两种都归一化；
  `0` 与空串视为无年份（不会变成 1970）。
- **评分**：`reviewsRating` / `rating` 都是 0–50，统一折成 5 分制并保留一位小数。
- **平台**：`worksOn:{Windows,Mac,Linux}` 或 `operatingSystems:[]` 两种形状归一成
  `Windows / macOS / Linux`，多值字段同时给「任意平台」与「平台组合」两种口径。
- **库面值** = 库内各游戏当前**原价**（`baseAmount`）之和，币种取第一条带价格的条目。
- **总时长**只在公开档案模式或第三方 JSON 带 `playtimeMinutes` 时才有；登录态库存接口不给时长。
- 审计项分开计数（缺封面 / 缺平台 / 缺类型 / 缺评分 / 无年份 / 同名条目），不合并成「已排除 N」。

## 导出物

| 文件 | 说明 |
|---|---|
| `*.json` | `schema / generatedAt / account / summary / analysis / games / diff` |
| `*.csv` | 明细：名称、id、slug、平台、类型、评分、评价数、发行年份、当前原价、币种、封面、链接 |
| `*-summary.csv` | 总量 / 年代 / 平台 / 类型 / 评分档 五段汇总，可直接透视 |
| `*.md` | 报告：概览、年代、平台、类型 Top20、评分分布、评分 Top10、同名条目、与上次差异、免费章节 |
| `gog-free-*.csv` | 免费雷达明细（状态 / 试玩标记 / 已领 / 首次发现 / 最近出现） |
| 剪贴板摘要 | `GOG 库存：N 款｜面值 ¥X｜均分 Y｜平台 …｜免费 0 元 N` |

快照最多保留 20 份，只与上一份做集合差；没有上一份时**不造** diff（返回 `null`）。

## 已知限制

- 需要先在 gog.com 登录才能读自己的库；未登录时接口会 302 到登录页，脚本报「未授权」。
- 公开档案模式大概率失败（GOG 已收紧），失败会明确提示，不静默返回空库。
- GOG 不给「入库时间」，所以时间线用的是**发行年份**，不是获得年份。
- 目录接口的 `price` 筛选参数（`price=0,0` 等）实测无效，只能靠价格升序 + 翻页定位免费区。

## 验证

```bash
node --check gog-platform-enhancer/gog-platform-enhancer.user.js
node gog-platform-enhancer/test/run-tests.mjs      # 110 项
```

测试用 `vm` 加载脚本（`document.readyState='loading'` 时不会 boot），只断言
`window.__gogEnhancer` 上的纯函数：商品归一化、年份/评分解码、库存分析、账本合并、
免费状态判定、CSV / 报告 / 摘要 / SVG。

面板视觉自检：`__gogEnhancer.debug.setRadar(radar, ledger)` 与 `debug.setLibrary(result, diff)`
注入假数据后无头 Edge 截图（`docs/images/platform-gog-free.png` / `platform-gog-overview.png`）。
