# 跨平台挂刀比价（BUFF/UUYP）设计文档

> v1.9.0 候选特性 · 2026-10-28
> 数据源探测记录见 `.workbuddy/memory/2026-10-28.md`，灵感来源
> [SteamTradingSiteTracker](https://github.com/EricZhu-42/SteamTradingSiteTracker)（端点清单）+
> [SteamTradingSite-ID-Mapper](https://github.com/EricZhu-42/SteamTradingSite-ID-Mapper)（ID 映射，2026-05 仍在更新）。

## 1. 目标

在市场详情页（730/570）展示该饰品在 BUFF / 悠悠有品的在售价与「挂刀比例」，
帮助判断「Steam 挂单 vs 撤单转第三方平台」哪个更划算；并在池子明细里补充比例维度。

不做的事：
- 不做全站行情站（那是服务端+代理池的事，浏览器端只做单件按需查询）
- 不接 IGXE / C5 / ECO（探测结论：接口全部要求登录或无公开 API）
- 不自动批量扫描（平台风控 + 流量克制）

## 2. 探测结论（2026-10-28 实测）

| 平台 | 端点 | 认证 | 价格字段 | 覆盖 |
|---|---|---|---|---|
| BUFF | GET `buff.163.com/api/market/goods/sell_order?game=csgo\|dota2&goods_id={id}` | 匿名可用 | `items[].price`（字符串 CNY） | 730 + 570 |
| UUYP | POST `api.youpin898.com/api/homepage/es/commodity/GetCsGoPagedList` body `{listSortType:1,listType:10,pageIndex:1,pageSize:10,sortType:1,templateId:"{id}"}` | 匿名可用 | `Data.CommodityList[].Price` | 仅 730 |
| IGXE / C5 / ECO | ❌ 401 / 302→login / 404 | — | — | 放弃 |

Steam 锚点：详情页已有的订单簿（税后到手）+ `priceoverview` 中位价。
样本：AK 红线 FT — Steam 最低 ¥220 / 中位 ¥212.01，BUFF ¥162（比例 0.866）、UUYP ¥158（0.845）。

## 3. 集成方案决策：不新增独立「饰品行情」入口

考虑过两个方案：

| | 方案 A：独立「饰品行情」入口 | 方案 B：两层集成（推荐） |
|---|---|---|
| 形态 | 新建一个行情面板/页面 | 详情页比价卡 + 池子挂刀列 |
| 数据面 | 只能覆盖池子里/浏览过的物品，与池子行情重叠 | 复用现有触发点，零额外入口成本 |
| 流量 | 入口会诱导批量查询 | 按需单件 + 显式手动扫描 |
| 与 v1.8.0 池子行情的关系 | 平行功能，概念重复 | 挂刀比例就是池子行情的新维度 |

**决策：方案 B。** 挂刀比例本质是「同一饰品在另一个市场的价格」，落点自然是
① 详情页（单件即时查询）② 池子明细（批量对比，手动触发扫描）。

## 4. 总体架构

```
ID-Mapper(github)                      第三方平台 API
     │ clone                                │ GM_xmlhttpRequest (@connect 新增 2 域)
     ▼                                      ▼
scripts-tools/build-market-ratio-index.js    插件运行时
     │  合并 buff/uuyp 有效映射               │
     ▼                                      ▼
steamplus-kit/steam-namespace data/          详情页比价卡 + 池子挂刀列
  market-ratio-index-v1.730.json  ◀──── jsdelivr CDN（@connect 已有）
  market-ratio-index-v1.570.json        GM 缓存 TTL 30d + digest 判新
```

### 4.1 数据分发层（构建脚本）

- 新脚本 `scripts-tools/build-market-ratio-index.js`：读 ID-Mapper clone（或 `--from=<dir>`），
  产出**合并索引**：`{ "<market_hash_name>": { b: buffId, u: uuypId? }, ... }`
  （只收 id>0；730 34,402 条 ≈ 2.14MB 原始 / CDN gzip ~600KB；570 45,172 条仅 b 键）
- 文件头带 `meta`：`{ version, builtAt, digest, counts }`（digest 判新旧，沿用 name-cn-index 套路）
- 发到 steam-namespace `data/`；**数据索引走 `@main` 不钉 commit**（仓库约定）
- 运行时按 appid 懒加载：用户打开 730 详情页才拉 730 索引，570 同理；GM 存储 TTL 30 天

### 4.2 请求层

- 新增 `@connect buff.163.com`、`@connect api.youpin898.com`
- 复用 `gmFetchJson`；新 `SmeRateChannel('buff', { gapAfter: 1500 })`、
  `SmeRateChannel('uuyp', { gapAfter: 1500 })`（平台风控保守值，比 Steam 通道更慢）
- 失败策略：同物品连续 2 次失败 → 10 分钟内不再尝试；**429/403 → 该平台全局熔断 30 分钟**
  （尊重「429 收工」铁律）
- BUFF 响应 `code !== 'OK'`、UUYP `Code !== 0` 一律视为失败并记日志

### 4.3 计算层

- 比例 = `平台价 / (Steam 价 × feeFactor)`，`feeFactor` 默认 **0.85**（tracker 项目实践值，
  预留平台成交手续费+提现损耗），设置项可调 0.80–0.95
- Steam 价取值优先级：24h 中位价（median_price，抗操纵）→ 订单簿税后到手 → 最低卖单
- 币种：平台价恒 CNY；钱包=CNY 直接显示；非 CNY 钱包用已有 currency-api 汇率换算，
  拿不到汇率时**如实标注「平台价以 CNY 计」并只展示平台价不展示比例**（unknown≠0 原则）
- 展示口径：比例 ≥1 = Steam 更划算；<0.85 = 值得考虑挂刀；中间灰色带

### 4.4 UI 层

**P0 详情页比价卡**（listing 页，仅 appid 730/570）：
- 位置：现有顶部面板内新增折叠区块「挂刀比价」，默认收起，点开才发请求
  （设置项 `crossPlatformQuote`，默认开；`crossPlatformAutoExpand` 默认关）
- 内容：每平台一行 — 平台名 / 最低价 / 前 3 档均价 / 比例徽章 / 更新时间 + 手动刷新按钮
- 未映射（索引查不到）：显示「该物品无第三方平台数据」，不占位不报错
- 753 等其他 appid：整块不渲染

**P1 池子挂刀列 + 手动扫描**：
- 池子明细表新增「挂刀」列：显示缓存过的比例（有缓存显示，无缓存显示 `—`，不主动查）
- 工具条加「扫描池子比例」按钮：遍历池子 730/570 物品，仅 BUFF 单源（把请求量砍半），
  1500ms/件、100 件上限（300 件池子分多轮），扫描进度条 + 可中断（沿用池子采集的中断模式）
- 默认关（设置 `poolRatioScan`），首次点击弹确认说明请求量

## 5. 设置项

| 键 | 默认 | 说明 |
|---|---|---|
| `crossPlatformQuote` | true | 详情页挂刀比价卡总开关 |
| `crossPlatformAutoExpand` | false | 进详情页自动展开（自动=1~2 个平台请求） |
| `platformFeeFactor` | 0.85 | 平台扣费系数 |
| `poolRatioScan` | false | 池子比例扫描按钮 |

## 6. 里程碑

1. **M1 数据管线**：build 脚本 + 发 steam-namespace + `node --check` / 抽样校验（对照探测样本）
2. **M2 详情页比价卡**：索引懒加载 + 双平台请求 + 比例计算 + UI + 缓存/熔断
3. **M3 池子挂刀列与扫描**：列渲染 + 手动扫描队列 + 设置项
4. **M4 发版**：Greasyfork 手动上传，README/UPDATE 补条目

## 7. 风险与护栏

- **平台风控**：匿名通道随时可能收紧（IGXE/C5 就是前车之鉴）→ 请求层熔断 + UI 如实降级
  （「平台数据暂不可用」），绝不静默显示旧数据当新数据
- **ID-Mapper 时效**：新饰品可能缺映射 → 未映射如实提示；索引 digest 每月可重建
- **体积**：2.1MB 索引懒加载 + 30 天 TTL，只按 appid 取所需文件
- **版本避让**：动手前 `git status` + grep 最新内容（并行会话纪律）
- **大整数坑**：C5 未接入；将来若接，mapper 大 ID 必须按字符串处理（>2^53）
