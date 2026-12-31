# 徽章展柜 · 详细设计（v1.9.0 已落地）

> 目标：在个人主页上新增一个「徽章展柜」——用**木架 / 格柜**的形式陈列 Steam 徽章，
> 对齐参考图（Steam 移动端第三方主页）里「徽章展柜」那种成排陈列、可点可看的观感。
>
> 本文所有数据结论均为**本机实测**（2026-12-09），无法取得的字段一律写明「取不到」，不在 UI 里编造。
> 本文同时是**防返工约定**：分层、扩展点、守卫清单都写死在这里，后续加功能按此扩展，不再另起炉灶。

---

## 1. 现有脚本分析（v1.8.4 → v1.9.0 的改动基线）

`steam-profile-beautifier.user.js`（v1.8.4 约 2519 行）结构：

| 层 | 位置 | 说明 |
|---|---|---|
| 元信息 | `:1-23` | `@grant none`（**无 GM_\***）、`@match` 仅 `/id/*`、`/profiles/*` 根路径 |
| 常量 | `:28-31`、`:873-900` | `VERSION`、`LEVEL_*`、`SHOWCASE_KEY`、`LIB_*`、v1.9.0 新增 `BADGE_*` |
| 纯函数区 | `:34-360` | 全部经 `window.__spbPure` 暴露给离线门禁（v1.9.0 新增徽章相关 8 个） |
| 基础设施 | `:196-560` | **v1.9.0 新增**：`REQ`（请求治理）+ `CACHE`（缓存）两层 |
| 侧栏 CSS | `:325-512` | 16 个 CSS 变量（`--spb-glass/-cobalt/-iris/-amber/-blur`…） |
| 展柜 CSS | `:883-1067` | `SHOWCASE_CSS`，107 个 `spbsc-*` 类 |
| 展柜骨架 | `:2552-2580`、`:3145+` | **v1.9.0 重构**：`officialSections` / `placeSection` / `positionOptions` 统一两展柜 |
| 徽章展柜 | `:2600-3000` | **v1.9.0 新增**：状态、渲染、设置面板、CSS |

### v1.8.4 的三处结构性隐患（v1.9.0 一并收口）

| 隐患 | 后果 | v1.9.0 处置 |
|---|---|---|
| **出网逻辑三套**（游戏库 `fetchWithTimeout`、好友 `fetchFriendsHTML` 自带重试、API `apiGet` 各自为政） | 限流/超时/熔断行为不一致，加第 4 个数据源必然再抄一遍 | 抽出 `REQ` 层：全局串行 + 分通道间隔 + 超时 + 429 熔断，**所有出网只有 `fetchWithTimeout` 内部两处 `fetch`**（门禁钉死） |
| **缓存各写各的**（`readJson` + 手写 TTL + 手写 LRU） | TTL 语义漂移，没有 stale 兜底 | 抽出 `CACHE` 层：`fresh` / `stale` / `lru`，兼容旧 `{ts, apps}` 结构，老用户缓存不失效 |
| **展柜位置语义是「在所有兄弟里的序号」** | 两个展柜会互相挤；刷新后位置可能跳 | 统一为「**相对官方展柜的锚点**」：`0 = 最前`、`k = 第 k 个官方展柜之后`、`> 官方数 = 最后`；两个自定义展柜互不干扰 |

---

## 2. 徽章数据实测（本机，2026-12-09）

| 事实 | 实测结果 | 设计影响 |
|---|---|---|
| 徽章页入口 | `https://steamcommunity.com/profiles/<id>/badges/`（**302** → `/id/<vanity>/badges`） | 用 `/profiles/<id>/badges/` 即可，Steam 自己跳个性 ID |
| **没有公开 XML 徽章端点** | `?xml=1` 返回普通 HTML；仓库内全部 `xml=1` 端点无一为徽章 | 只能 HTML 解析 |
| 行分两类 | `id="badge_badge_<badgeId>"` = 社区徽章；`id="badge_gamebadge_<appid>_<lvl>_<n>"` = 游戏卡牌徽章（几百个，噪音源） | 默认只取社区徽章，游戏徽章做成开关 |
| 社区徽章字段 | 名称 `.badge_title` / `.badge_info_title`；XP 在 `.badge_info_description`（`1,772 XP`）；解锁时间 `.badge_info_unlocked`；图 `img.badge_icon[data-delayed-image]`（**`src` 是 trans.gif 占位，必须读 `data-*`**）；详情链接 `a.badge_row_overlay` | 字段齐，够做一个完整展柜 |
| 分页 | 每页 **150** 行，翻页参数 **`?p=N`** | 需要翻页策略 |
| **社区徽章会跨页** | 实测 18 枚被拆成 p1=15 / p2=3 | 必须翻页，且要有终止信号 |
| **服务端 `sort=r` 会把社区徽章挤到最后一页** | 实测 `sort=r` 的 p1 里**社区徽章为 0**（最稀有的游戏卡牌徽章排前面） | **放弃服务端 sort=r**，统一抓 `sort=c` 后本地排序 |
| **稀有度 % 取不到** | 详情页既无 `X% of players`，也无内联 JSON | **不显示「稀有度 3.2%」**；用 XP 作近似代理并如实命名「XP 高→低」 |
| 图片分辨率 | 原生只有 **80×80**（`_128/_256` 变体 404） | 按 72px 显示，不放大 |
| 限流 | 连续第 3 次请求即 **429** | 串行 + 间隔 + 熔断是硬需求 |
| 异常账号 | 不存在 → 200 但 0 行；私密 → 200 且正文含 `Error` | 两种情况分开文案 |
| 主页右栏 `.profile_badges` | 自带徽章总数与 4 枚预览；⚠ 计数口径是**总徽章数**（实测 14 社区 + 3 游戏 = 显示 17），不是社区徽章数 | 只作兜底信号，主信号改用徽章页自报总数 |
| 徽章页 pager 文案 | `Showing 1-150 of 252 badges` —— **徽章页自报总数**（含游戏卡牌徽章） | 翻页终止信号用它，零额外请求 |

### 为什么不走 Web API

- `IPlayerService/GetBadges/v1` 需要用户自己的 Key，**且不返回图片 URL**——图还得回落到徽章页 HTML 解析，等于两条路都得走；
- data-hub 的口径注释（`data-hub/src/sources/steamdata-personal.js:590-644`）：`is_foil` 只对**有 appid 的游戏徽章**有效，社区徽章为 NULL；`progress / collected / total / drops` 一律 NULL（未知 ≠ 0）。

**结论**：徽章本体走公开徽章页 HTML；字段口径对齐 data-hub，取不到的字段留空不编。

---

## 3. 分层架构（防返工的核心）

```
┌─ 视图层 ───────────────────────────────────────────────┐
│ 游戏展柜（wall / shelf / compare）  徽章展柜（shelf / case） │
│   ↑ 两者共用同一套外壳：.spbsc 骨架 + 工具条 + 设置面板      │
├─ 外壳层 ───────────────────────────────────────────────┤
│ officialSections() / placeSection() / positionOptions() │
│ makeShowcase 语义：section.profile_customization + spbsc │
├─ 数据层 ───────────────────────────────────────────────┤
│ 纯函数（可离线门禁）：parseBadgeRows / sortBadges / …   │
│ 缓存：CACHE.fresh / stale / lru                        │
│ 请求：REQ.reqText（串行 / 通道间隔 / 超时 / 429 熔断）    │
└─────────────────────────────────────────────────────────┘
```

### 3.1 请求治理层 `REQ`

```js
REQ.channels = { html: {gap:1200}, mini: {gap:300}, api: {gap:220}, store: {gap:500} }
REQ.reqText(url, {channel, timeout, retries, retryGap, ignoreBreaker})
  → { ok, status, text, err, breaker }
```

| 规则 | 取值 | 依据 |
|---|---|---|
| 全局串行 | 并发 = 1（队列） | 徽章页实测第 3 次连打就 429 |
| 分通道间隔 | html 1200ms / mini 300ms / api 220ms / store 500ms | 游戏库 14MB 本身耗时长，不需要额外等 |
| 超时 | 默认 8s；游戏库 25s；商店 12s；miniprofile 6s | 大响应单独放宽 |
| 429 熔断 | 全局暂停 5 分钟，UI 明示「已触发 Steam 限流」 | 实测极易触发 |
| 401/403 | 不重试，直接返回（对方未公开） | 重试无意义 |

**新增数据源只调 `reqText`，不许自己写 fetch 循环**（门禁：脚本里 `fetch(` 只能出现 2 次，都在 `fetchWithTimeout` 内部）。

### 3.2 缓存层 `CACHE`

```js
CACHE.fresh(key, ttl)   // 未过期才返回
CACHE.stale(key)         // 过期也返回（stale-while-error 兜底）
CACHE.lru(ns, id, keep, prefix)  // 命名空间 LRU：spb_<ns>_lru_v1
```

| 命名空间 | 键 | TTL | LRU |
|---|---|---|---|
| 游戏库 | `spb_lib_v3_<steamid>` | 12h | 6 |
| 徽章 | `spb_badges_v1_<steamid>` | 12h | 6 |
| 商店详情 | `spb_app_<appid>` | 30d | — |

- 兼容旧结构 `{ts, apps, via}` → 老用户游戏库缓存**不失效**；
- 徽章抓取失败时先渲染 `stale` 数据并标注「可能已过期」，不空白。

### 3.3 通用展柜外壳

```js
officialSections(area)      // 只数官方展柜（排除 dataset.spbsc / dataset.spbb）
placeSection(sec, position) // 统一插入语义
positionOptions(sec)        // 下拉选项与 placeSection 同源
```

- 两个展柜的区块类名都是 `profile_customization spbsc`（徽章再加 `spbb`），
  玻璃卡片 / 标题栏 / 工具条胶囊 / 设置面板 / 下拉菜单 **全部复用 `.spbsc-*`**，
  徽章只新增 `.spbb-*`（陈列件）——**视觉与交互不分叉**；
- 位置语义对两个展柜一致：官方展柜是锚点，两个自定义展柜互不挤、刷新后位置不跳。

---

## 4. 徽章展柜

### 4.1 形态

左栏独立区块（`.profile_customization spbsc spbb`），标题「徽章展柜」，工具条：`木架` `格柜` `↑` `↓` `设置` `×`；关闭后只留一条「开启徽章展柜」窄条。

### 4.2 两种视图

| 视图 | 形态 | 说明 |
|---|---|---|
| **木架陈列**（默认） | 每排 8 枚徽章立在一块木板上（复用 `.spbsc-wood` 材质），徽章按 id 哈希做 −3°~+3° 确定性微倾斜，底部有接触阴影与 id 色标 | 呼应「书架」诉求，展柜感最强 |
| **格柜** | 集卡册式网格卡槽（绒布底 + 徽章居中 + 铭牌） | 徽章多时更整齐，可读性最好 |

> **为什么不做「书脊竖排」**：徽章是 1:1 方形艺术（原生 80×80），压成竖条会毁掉图案辨识度
> ——参考图的展柜同样是正方格陈列。木架 + 立放 + 投影的立体语言保留，视觉上仍是「书架」。

### 4.3 排序（全本地，零额外请求）

| 选项 | 实现 | 说明 |
|---|---|---|
| `XP 高→低`（默认） | 本地按 `xp` 降序 | **稀有度的近似代理**；Steam 的 rarity % 页面不给 |
| `最近获得` | 本地按 `unlockedAt` 降序 | 一次抓取即可得到全部解锁时间 |
| `名称 A-Z` | 本地 `localeCompare` | |

抓取统一用 `?sort=c`（按完成时间）：实测 `sort=r` 会把社区徽章挤到最后一页（p1 里 0 枚），不可用。

### 4.4 数据层

```
GET /profiles/<steamid>/badges/?sort=c&p=N&l=english
```

- 同源相对路径 + `DOMParser` 之外**不需要**（徽章行用纯字符串解析，可离线门禁）；
- `l=english` 固定文案语言，XP / 解锁时间解析才稳定（也兼容中文页面的 `点经验值` / `11月30日`）；
- **翻页终止信号**：徽章页 pager 自报的**总徽章数**（`Showing 1-150 of 252 badges`），累计解析行数 ≥ 该值即收手；
  主页右栏 `.profile_badges` 的计数只作兜底（它是总徽章数，不是社区徽章数——实测 14 社区 + 3 游戏 = 显示 17）；
- **页数上限**：自动最多 `BADGE_PAGES_MAX = 3` 页；工具条「继续加载」一次一页，最多 `BADGE_PAGE_HARD_MAX = 8` 页；
- 缓存：`spb_badges_v1_<steamid>`（12h，LRU 6）；游戏徽章只留前 120 枚，避免缓存膨胀。

### 4.5 字段模型

```js
{
  key: 'badge_badge_13',      // 去重键（行 id）
  id: '13',
  kind: 'community',          // 'community' | 'game'
  appid: null,                // 仅游戏徽章
  name: 'Gaming God',
  xp: 2899,                   // 解析不到为 null（不填 0）
  unlockedAt: 1767167820000,  // 解析不到为 null
  img: 'https://community.fastly.steamstatic.com/...',
  url: 'https://steamcommunity.com/id/x/badges/13',
  game: ''                    // 仅游戏徽章：所属游戏名
}
```

口径纪律：`rarity`（百分比）**恒不存在**，字段表里就不留它；`foil` / `level` 属于游戏徽章语义，未来接 `GetBadges` 时再加，不改现有结构。

### 4.6 空态与错误态

| 情况 | 文案 |
|---|---|
| 首次读取 | 「正在读取徽章…（公开徽章页，缓存 12 小时）」 |
| 读取失败 | 具体原因 + 「重试」 |
| 触发限流 | 「已触发 Steam 限流，5 分钟内不再请求」 |
| 无徽章 | 「该主页没有可展示的徽章」+「重新读取」 |
| 缓存兜底 | 底部小字「读取失败，下面展示的是上次缓存（可能已过期）」 |
| 未翻完 | 「已载入 N 枚徽章，该账号共 M 枚（含游戏卡牌徽章），可继续加载」+「继续加载」按钮 |

---

## 5. 扩展点（后续功能按此扩展，不要另起炉灶）

| 扩展点 | 位置 | 扩展方式 |
|---|---|---|
| **新展柜**（成就 / 卡牌 / 截图 / 收藏品） | `initShowcase` / `initBadgeShowcase` 模式 | 复用 `placeSection` + `.spbsc` 外壳 + `reqText` + `CACHE`，只需新增视图渲染与配置 |
| **新徽章视图**（轮播 / 时间线 / 按游戏分组） | `renderBadgeShelf` / `renderBadgeCase` | 新增一个 render 函数 + `BADGE_VIEWS` 注册一条 |
| **新排序** | `sortBadges` + `BADGE_SORTS` | 本地排序函数 + 注册一条（不进服务端 sort） |
| **新数据源**（`GetBadges` API / data-hub 徽章表） | `fetchBadgePages` | 只替换 fetcher，渲染层不动；API 不返回图片 URL，仍需徽章页兜底 |
| **右栏小卡**（参考图 1「展示徽章」/ 2「近期徽章」） | 右栏卡片区 | 零额外请求用 `.profile_badges` 预览；或复用 `BADGE.community` 首枚做「展示徽章」 |
| **分享卡片**（v1.10.0） | 快照数据模型 | 徽章快照与游戏快照同源，共用导出通道 |
| **稀有度 %** | 字段模型 `meta` | 需要额外请求（当前页面不给），做成**可选**的按需补全，不进主链路 |
| **foil 徽章** | 字段模型 `meta.foil` | 仅游戏徽章语义，接 `GetBadges` 时再开 |

---

## 6. 防返工纪律（门禁钉死）

`node steam-profile-beautifier/test/run-tests.mjs` → **258 项（含 20 项变异自检）**

| 守卫 | 拦什么 |
|---|---|
| `出网统一走 REQ 层` | 脚本里 `fetch(` 只能出现 2 次（都在 `fetchWithTimeout` 内部）——防止绕过限流层 |
| `429 触发全局熔断` | 熔断逻辑被摘掉 |
| `徽章请求间隔被改成 0` | 间隔被改成 0（变异自检） |
| `CSS 数组必须以换行拼接` | **`.join('\n')` 漏掉会让整张样式表塌成 1 条规则**（浏览器对 `rule1,rule2` 的解析恢复会吃掉后续规则），已实测踩过 |
| `位置语义统一到官方展柜锚点` | 两个展柜又退回「兄弟序号」语义 |
| `徽章排序全本地` | 改用服务端 `sort=r`（会把社区徽章挤到最后一页） |
| `不编造稀有度` | 字段里出现 `rarity:` |
| `徽章纯函数已暴露` | 新逻辑没进 `__spbPure` → 离线门禁覆盖不到 |
| 徽章行为用例 | 解析 / 去重 / 排序 / 筛选 / 截断 / 配置归一化 |
| 变异自检 ×5 | 排序方向、数量上限、类型筛选、配置校验、翻页终止信号被改坏必须变红 |

### ⚠ 踩坑记录：CSS 数组必须 `.join('\n')`

`style.textContent = CSS` 若 `CSS` 是数组，浏览器拿到的是**逗号连接**的字符串；
`rule1,rule2,…` 对 CSS 解析器是非法语法，错误恢复会**吃掉后续所有规则**，整张表只剩第一条。
既有 `CSS` / `SHOWCASE_CSS` 都以 `].join('\n')` 收尾（v1.9.0 新增的 `BADGE_CSS` 一开始漏了，
无头渲染时整张表塌成 1 条，徽章全部竖着堆叠）。现已加守卫 + 变异自检。

---

## 7. 验收标准（v1.9.0）

1. 任意主页（自己 / 他人）打开即见徽章展柜，木架视图徽章立放、带阴影与铭牌；
2. 排序三种均可切换，且**全部本地**（切换不发请求）；
3. 私密账号 / 不存在账号 → 两句不同的人话，不空白、不抛异常；
4. 连续翻页不 429；遇 429 立即停止并提示；
5. 缓存增量 < 100 KB，12h 后自动重抓；
6. 徽章展柜可关闭 / 可改位置，且**与游戏展柜互不挤**；
7. `node steam-profile-beautifier/test/run-tests.mjs` 全绿，且新增变异自检注入违规后必须变红；
8. 无头渲染验证：`node steam-profile-beautifier/tools/preview/preview.mjs`（木架）+ `… preview.mjs "" case`（格柜）。

---

## 8. 已知限制

- 徽章图原生 80×80，悬停放大只能靠浏览器缩放（略柔），不做「高清」承诺；
- 稀有度 % 需要额外请求才能拿到，本版不做；
- 服务端 `sort=r` 会把社区徽章挤到最后一页，因此本版只用 `sort=c` 抓取；
- 徽章数量极多的账号（数千款游戏）需要更多分页，本版自动 3 页 + 手动「继续加载」；
- Steam 改版若改掉徽章行结构，解析会失败 → 集中在 `parseBadgeRows` 一个纯函数里改，并有兜底文案。
