# Epic 平台增强（epic-platform-enhancer）

![会免页签](../docs/images/platform-epic-giveaways.png)

单文件用户脚本：`epic-platform-enhancer.user.js`（v1.4.0）。

v1.4.0：借鉴 [Epic 库存导出](https://github.com/1959771708/epic-library-export) v1.5.2 的实测经验补三块 ——
**环境自检**（GM 通道诊断，把「HTTP undefined」钉死在管理器上）、**库接口兜底并发化**
（首屏 + 推测页同波、失败页串行补取、只有「成功且空」才算越界）、**目录批量并发 6 → 20**
（实测该段请求数主导）。参考原件归档在 `../zother-reference/Epic-Library-Export.js`。

v1.3.0：界面布局优化（对齐 EA / GOG 平台增强）——面板加宽至 432px；导出页按钮等宽对齐、进度条加粗、
日志加高、账号名突出；浮窗改胶囊形，悬停展开「Epic 助手」标签、徽章深色化、读取中脉冲环。

四块功能叠在同一个面板里（右下角悬浮球，或脚本管理器菜单）：

| 页签 | 内容 |
|---|---|
| 会免 | 倒计时分级 KPI、筛选芯片、领取标记、月度预告时间线、会免 CSV / 报告 |
| 导出 | 读取库存并输出 JSON / CSV / 月度汇总 CSV / Markdown 报告 / 剪贴板摘要；**环境自检**按钮 |
| 分析 | 年度入库柱状图、平台分布、数据审计、与上次导出的差异 |
| 设置 | 自动检查间隔、通知、商店区域 |

## 会免领取分析

「会免」不是简单列个当前限免，而是一本**本机累积的账本**：

- **账本键 = 商品 id + 本期开始时间**。同一款游戏下期再送会记成新的一期，
  第一次 `start` 变了就算新记录，因此「送过几次」是可统计的。
- 每次刷新把快照并进账本，保留 `firstSeenAt` / `lastSeenAt` / `claimedAt`；
  快照里消失的期数**不删除**，只是从「可领取」变成「已过期」。
- 上限 400 期，淘汰顺序：先淘汰已领取且最久没出现的。

分析口径：

| 指标 | 定义 |
|---|---|
| 可领取 | 出现在**本次快照** current 里，且未过截止时间 |
| 3 天内 / 7 天内 / 还早 / 无截止 | 由 `freeBucket()` 按时长分级，3 天 = 259200000ms |
| 本期价值 | 当前可领那几期的原价合计（`totalPrice.originalPrice / 100`） |
| 累计价值 | 账本全部期数的原价合计 |
| 领取率 | 已标记期数 / 账本总期数 |
| 混币种 | 只累加条目最多的那种币种，其它单独计数（不把 ¥ 和 $ 相加） |

「标记已领」只是本地记录（脚本不会替你去点领取），红点显示的是**当前能领且没标记**的数量。
一键按钮打开的是这批待领游戏的商店页。

## 数据口径

- 库存来自 Epic 官方接口（GraphQL 优先，REST 兜底），按 **namespace** 收敛成「一款游戏」，
  因此同一款游戏的多条入库记录（本体 + 不同 sandbox 授权）不会被重复计数，`recordCount` 保留原始条数。
- **GraphQL 快路径**（仅 `store.epicgames.com` 同源）：首波带满 12 页别名（越界页返回空数组，
  多带几页不增加服务端成本），不够再发下一波。
- **REST 兜底**：`nextCursor` 就是 base64 的 `{"offset":N}`、步长恒为 100，所以首屏与 6 个推测页
  同波发出，首屏回来后**校验步长**，不成立就丢弃在途结果改走派生/串行翻页。
  ★ **只有「成功且为空」才算越界到底** —— 失败页只登记不终止，随后按 offset 升序串行补一次；
  二次失败在日志里点名缺的是第几页，**不静默丢数据**。
- 权益接口单独拉一次，给出 `entitled` 三态（true / false / null=接口失败）；
  权益失败不阻断导出，只把 `entitled` 置 null 并在日志里告警。
- 游戏名优先用目录标题，缺失时批量查 `catalog/api/shared/bulk/items` 补齐（30 个一批、20 并发）；
  仍缺的用 sandboxName 占位，计入 `analysis.totals.unresolved`。
- Epic 中文目录会给部分标题套《》，导出前统一剥离（`stripBookTitle`）。
- 入库时间取 `acquisitionDate`；没有时间的条目计入 `timeline.undated`，**不会被静默丢掉**。

## 环境自检

导出报「没拿到 HTTP 响应 / HTTP undefined」时，问题几乎总在脚本管理器而不在 Epic。
自检不做判断，只把**原始事实**逐条打进面板日志（手机上没有控制台）：

- 管理器标识与版本、两套 GM API（`GM.xmlHttpRequest` / `GM_xmlhttpRequest`）在不在；
- 每条通道各发一次**真实请求**，打印返回对象的字段清单、`status` 的值与类型、
  `responseText` 长度 —— 字段清单本身就是「它到底给了我们什么」的答案；
- 结论落到「能不能导出」：两条通道都拿不到数字 status = 环境不可用（与登录状态无关）；
  触发网络错误 = 代理/广告拦截挡住了 `www.epicgames.com`；拿到非 2xx = 链路是通的，
  是 Epic 服务端的答复。

GM4 探测与真实请求走**同一种调用形态**（回调与 Promise 都挂），否则会把回调式实现误报成坏通道。
探测到 GM4 坏、旧版正常时，脚本自动降级（`gm4Broken`），功能不受影响，日志里明示。
导出失败且判定为环境问题时**自动**跑一次自检；也可手动点导出页「环境自检」或用菜单命令。

## 导出物

| 文件 | 说明 |
|---|---|
| `*.json` | `schemaVersion / account / summary / analysis / games`，`analysis` 与面板同源 |
| `*.csv` | 明细（含命名空间、目录ID、平台、入库时间、记录数、已授权），UTF-8 BOM |
| `*-summary.csv` | 年度 / 平台 / 记录类型 三段汇总，可直接透视 |
| `*.md` | 分析报告（概览表 + 年度表 + 平台表 + 重复条目 + 与上次差异 + **会免章节**） |
| `epic-giveaways-*.csv` | 会免账本明细：状态 / 领取状态 / 分级 / 原价 / 剩余小时 / 首次发现 / 已领时间 |
| `epic-giveaways-*.md` | 会免报告（指标表 + 当前可领表 + 即将开始的月份分布） |
| 剪贴板摘要 | 库存一行 + 会免「可领 N / 3天内 N / 已领 N / 价值」 |

快照：每次导出把 `{at, accountId, gameCount, items{namespace:name}}` 追加进 GM 存储，
最多保留 20 份；下次导出时自动与上一份做集合差，得到「新增 / 移除」。没有上一份时**不造**假 diff。

## 已知限制

- 需要先在 Epic 官网登录；授权码是一次性的，每次导出都重新取。
- `@grant` 走 GM 跨域请求，XMonkey 等实现里 `GM.xmlHttpRequest` 可能「存在但解出 undefined」，
  脚本对两条通道都挂了回调并会记住失败通道；**拿不准时先点「环境自检」**，别把环境问题当账号问题排查。
- GraphQL 快路径只在 `store.epicgames.com` 同源可用；站在 `www.epicgames.com` 上只能走 REST 兜底
  （并发推测页，500+ 款约十几秒，串行要一分多钟）。
- 会免账本靠本机观测累积：**装上脚本之前**送过的期数不会凭空出现，
  「首次发现」是最早一次刷新时间，不等于 Epic 的真实上架时间。
- 商店区域只影响限免的币种/语言与价格展示，不影响库存口径。

## 验证

```bash
node --check epic-platform-enhancer/epic-platform-enhancer.user.js
node epic-platform-enhancer/test/run-tests.mjs      # 126 项
```

测试用 `vm` 加载脚本（`document.readyState='loading'` 时不会执行 `boot`），
只断言暴露在 `window.__epicEnhancer` 上的纯函数：分析、时间线、快照差异、
**会免账本合并 / 分级 / 混币种 / 筛选 / CSV·Markdown 生成**、SVG 图表、
**环境自检的事实与响应对象描述 / 库接口 cursor 编码解码 / 书名号剥离**。
跨 realm 的 `instanceof Error` 会误判，测 Error 分支必须在沙箱 realm 内构造对象。

面板视觉自检：`window.__epicEnhancer.debug.setFree(fakeSnap, fakeLedger)` 注入假数据后
无头 Edge 截图（`docs/images/platform-epic-giveaways.png`）。
