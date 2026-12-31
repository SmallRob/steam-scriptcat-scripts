# Steam 创意工坊增强 —— 需求分析与设计文档

> **日期**：2026-10-27（2026-10-30 增补 §2.6 星级数据源实测 → v1.3.0；§2.7 原生排序实测 → v1.4.0；2026-10-30/31 增补 §2.8 每页条数白名单 / apphub 路由 / 截图瀑布流 → v1.5.0；2026-10-31 增补 §2.9 浮动图标组 → v1.6.0；v1.6.1 修面板收起按钮；§2.10 修 pointer capture 回归「点不动」→ v1.6.2；§2.11 修瀑布流「加载更多」四个叠加缺陷 → v1.7.0）
> **状态**：设计已定，功能已实现（v1.7.0：瀑布流浮窗标题显示游戏名 + 加载更多真生效 + 加载态优化；v1.6.2：修 pointer capture 导致的「拖得动、点不动」回归；v1.6.1：面板「−」收起按钮修复并验证；v1.6.0：浮动图标组统一 + 四边拖拽吸附；v1.5.0：每页条数真生效 + `/app/{id}/workshop/` 适配 + 截图瀑布流浮窗；v1.4.0：原生排序 / 跨页看 5★；v1.3.0：星级筛选 / 评分排序 / 最低票数；v1.2.0 于 2026-10-28 吸收 `aggs/` 同类脚本能力）
> **实测基线**：2026-10-27 用浏览器实地逆向新版创意工坊（`steamcommunity.com/workshop/browse/`），2026-10-30 复测 SSR / React Query 数据来源

---

## 0. 一句话结论

**能做，而且性价比很高。** 用户的直觉（「V 社只是把页面现代化了」）是对的：改版把创意工坊从
「服务器渲染的老页面」换成了「React SPA + 全新视觉」，**功能没变、信息密度反而降了**，
但旧的 URL 参数体系、订阅接口、条目详情接口**全部健在**——这正是脚本能填补的空隙。

关键事实：**新版浏览页是 React SPA，但条目详情页 `/sharedfiles/filedetails/` 至今仍是服务器渲染的
经典 HTML**，类名稳定可挂。这决定了插件的主战场。

---

## 1. 改版现状（2026-10-27 实测）

### 1.1 页面形态

| 页面 | URL | 渲染方式 | 可挂性 |
|---|---|---|---|
| 工坊首页 | `/workshop/` | React SPA | 中（类名哈希化） |
| 游戏工坊浏览页 | `/workshop/browse/?appid=X` | **React SPA + SSR** | 中（类名哈希化，但有稳定语义锚点） |
| **条目详情页** | `/sharedfiles/filedetails/?id=X` | **经典服务端渲染 HTML** | **高（类名稳定）** |
| 我的项目 | `/my/myworkshopfiles/?browsefilter=mysubscriptions` | 经典 HTML（需登录） | 高 |
| 合集页 | `/workshop/browse/?section=collections&childpublishedfileid=X` | React SPA | 中 |

新版浏览页 SSR 走 `akamai.steamstatic.com/steamcommunity/public/ssr/*.js` 分包，
CSS 类名形如 `SxMdVrGe9aY-` / `UNowfeldbNg-` / `MF-NOtRcYFc-`——**每次发版都会变**，
所以插件**绝不能靠类名定位节点**。

### 1.2 但语义锚点是稳定的

浏览页卡片结构实测（TF2, appid=440）：

```html
<div class="UNowfeldbNg- Panel">              <!-- 卡片容器（类名哈希，勿依赖） -->
  <div class="_7-YnTYBrWGM- ... aspectratio_square">
    <a href=".../sharedfiles/filedetails/?id=3824924698"><img src=".../ugc/..." alt="ctf_tryhard"></a>
  </div>
  <div class="MF-NOtRcYFc-">
    <div class="tool-tip-source Focusable">
      <svg class="... SVGIcon_Star_Filled"></svg>  ×4
      <svg class="SVGIcon_Button SVGIcon_Star_Unfilled"></svg> ×1   <!-- 5 星评分 -->
    </div>
    <div class="Sw3NXcvOA4Y-"><a href=".../filedetails/?id=3824924698">ctf_tryhard</a></div>
    <div class="o14JIlvi52E-"><a href=".../myworkshopfiles/?appid=440">创作者：Consul</a></div>
    <div class="UEWCsjQUwf4-"><div class="JsnqHsmDlfQ- Panel" role="button">放大镜 SVG</div></div>
  </div>
</div>
```

**可用的稳定锚点**（实测确认，不随发版变）：

- `a[href*="/sharedfiles/filedetails/?id="]` — 条目链接（图片 + 标题各一个）
- `svg.SVGIcon_Star_Filled` / `svg.SVGIcon_Star_Unfilled` — 5 星评分（filled 数 = 评分）
- `svg.SVGIcon_MagnifyingGlass` — 卡片放大镜按钮
- `a[href*="/myworkshopfiles/?appid="]` — 创作者链接
- `role="radiogroup"` + `role="radio"` + `aria-checked` — 排序 / 时间范围单选组
- `role="combobox"` — 搜索框与「每页条数」下拉

### 1.3 URL 参数体系**全部保留**

这是本次逆向最重要的发现。新版 SPA 仍然完整支持老参数，实测点击「最新更新」后 URL 变成：

```
https://steamcommunity.com/workshop/browse/?appid=440&browsesort=lastupdated&section=readytouseitems&p=1&num_per_page=30&days=7
```

实测确认的参数：

| 参数 | 含义 | 实测取值 |
|---|---|---|
| `appid` | 游戏 | 220 / 440 / 730 |
| `browsesort` | 排序 | **有效**：`toprated` / `lastupdated` / `trend`；`newest` / `mostsubscribed` / `mostdiscussed` 会被服务端归一成 `trend`（见 §2.7） |
| `section` | 分区 | `readytouseitems` / `collections` |
| `p` | 页码 | 1..N |
| `num_per_page` | 每页条数 | ⚠️ **2026-10-30/31 复测：服务端白名单只有 `{10, 15, 30, 50}`**，其余值被静默归一成 30（见 §2.8） |
| `days` | 时间范围 | 1 / 7 / 30 / 90 / 180 / 365（默认 7） |
| `requiredtags[]` | 标签筛选 | `Capture the Flag` 等 |
| `searchtext` | 关键词 | — |
| `browsefilter` | 我的项目筛选 | `mysubscriptions` / `myfavorites` / `myhistory` |
| `childpublishedfileid` | 合集子项 | — |

新版 UI 的排序菜单实测枚举：

- **排序顺序**：最热门 / 最受好评（发布至今）/ 最近发行 / 最新更新 / 不重复订阅者总计
- **时间范围**：今天 / 1 周 / 30 天 / 3 个月 / 6 个月 / 1 年 / 发布至今
- **特别筛选条件**：游戏模式（夺旗、控制点、推车…）/ MAP TAGS（万圣节、圣诞、午夜…）

→ **脚本可以直接改 URL 来做 Steam 没提供的排序/筛选组合，无需逆向私有接口。**

---

## 2. 可用数据源（实测）

### 2.1 `ISteamRemoteStorage/GetPublishedFileDetails/v1` ★ 核心数据源

| 项 | 实测结果 |
|---|---|
| 方法 | **POST**（GET 返回 `Method Not Allowed`） |
| API Key | **不需要** |
| CORS | **允许**。`Origin: https://steamcommunity.com` → `access-control-allow-origin: https://steamcommunity.com`（反射 Origin） |
| 批量上限 | 实测 50 / 100 / **200** 全部 `http=200`，`resultcount` 与请求数一致 |
| 端点 | `https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/` |

返回字段（实测完整样本）：

```json
{"response":{"result":1,"resultcount":1,"publishedfiledetails":[{
  "publishedfileid":"3824924698","result":1,
  "creator":"76561197960287930","creator_app_id":440,"consumer_app_id":440,
  "file_size":"8705502",
  "preview_url":"https://images.steamusercontent.com/ugc/.../",
  "title":"ctf_tryhard","description":"underground laboratory",
  "time_created":1792715036,"time_updated":1792715592,
  "visibility":0,"banned":0,"ban_reason":"",
  "subscriptions":160,"favorited":20,
  "lifetime_subscriptions":173,"lifetime_favorited":23,"views":937,
  "tags":[{"tag":"Capture the Flag"},{"tag":"Specialty"},{"tag":"Night"}]
}]}}
```

**这份数据比新版 UI 显示的多得多**：浏览页卡片只有「标题 + 创作者 + 星级」，
而 API 额外给出**订阅数、收藏数、浏览量、文件大小、创建/更新时间、标签集**。
这正是「信息密度低」的解药。

> 注意：`includechildren` / `includevotes` / `includekvtags` 参数在 v1 上**不生效**
> （返回无 `children` / `vote_data` 字段），依赖树因此无法从该接口取。

### 2.2 订阅 / 退订接口

```
POST https://steamcommunity.com/sharedfiles/subscribe
POST https://steamcommunity.com/sharedfiles/unsubscribe
```

Body：`id` / `appid` / `include_dependencies=false` / `sessionid`。

**2026-10-28 补充实测：返回码语义**

| 请求 | HTTP | Body |
|---|---|---|
| GET 无参数 | 401 | `{"success":2}` |
| POST 无参数 | 401 | `{"success":2}` |
| POST 仅 id | 401 | `{"success":2}` |
| POST id+appid+假 session | 401 | `{"success":2}` |
| POST 假 id+appid+假 session | 401 | `{"success":2}` |

对照 Steam 官方 `workshop_functions.js`：

```js
switch ( responseJSON.success ) {
    case 1:  location.reload(); break;              // ← 只有 1 是成功
    default: ShowAlertDialog('Error', ...); break;   // ← 其余都是失败
}
```

→ **`success:1` 才是成功码，`success:2` 是失败码**（未登录时返回 401 + 2）。

⚠️ 只看 HTTP 状态、或只看 `success` 值是否为 1/2，都会误判。
本插件的判定：**必须同时满足 `HTTP 2xx` 且 `success === 1`**。

（这条正是从分析 Greasy Fork 的「Steam 创意工坊手动订阅工具」时发现的 ——
它用 `response.ok` 判定，而 401 时 `response.ok` 为 false，
所以它**恰好**不会误报成功，但也没给出真实原因；
而当时我插件里的 `success:2 || success:1` 写法**会**把 401 误报成成功。已修正。）

### 2.3 sessionid 的三种来源（实测优先级）

| 来源 | 实测 | 可靠性 |
|---|---|---|
| `window.g_sessionID` | ✅ 存在 | 高（页面直接注入） |
| `window.SESSION_ID` | ✅ 存在 | 高（与上同值） |
| `document.cookie` 的 `sessionid` | ✅ 存在 | 中（可能是 HttpOnly 之外的其他值） |

Greasy Fork 那份脚本**只读 cookie**；本插件按 `g_sessionID` → `SESSION_ID` → cookie 依次降级。

### 2.4 预览图 URL（2026-10-28 实测）

新版浏览页缩略图 URL 形态：

```
https://images.steamusercontent.com/ugc/<id>/<hash>/?ima=fit&impolicy=Letterbox&imcolor=%23000000&imw=322&imh=322&letterbox=true
```

| 形态 | HTTP | 体积 |
|---|---|---|
| 原 322px 缩略 | 200 | 35 KB |
| **只去 imw/imh（保留裁剪策略）** | **200** | **156 KB** |
| 无参数（纯原图） | 200 | 198 KB |
| `.../HASH/&imcolor=...`（参数粘进 pathname） | **404** | — |

⚠️ 去参数**必须用 URL 解析**，不能用正则硬删：
正则删 `?ima=fit` 会把 `?` 一起吃掉，剩下的 `&imcolor=...` 就粘进 pathname → 404 → 破图占位。
本插件只去 `imw` / `imh`，保留 `ima` / `impolicy` / `imcolor` / `letterbox` 的裁剪策略。

### 2.5 不可用

- `ICommunityService/GetPublishedFileDetails/v1` → **404**（接口不存在）
- `ISteamRemoteStorage/GetPublishedFileVotes/v1` → **404**（方法不存在）
- `IStoreBrowseService/GetItems/v1` 传 `category=15&appid=440` → `{"response":{}}` 空，
  说明它**不是**创意工坊的可用入口（新版前端用它拿商店数据，不是工坊条目）

### 2.6 星级 / 票数的唯一来源：页面内嵌 React Query 快照（2026-10-30 实测）

`GetPublishedFileDetails` 的 `includevotes` / `includekvtags` 不生效，**拿不到评分与票数**；
`GetPublishedFileVotes` 不存在。所以 v1.3.0 的星级筛选只能读「浏览页自己已经拿到的那份数据」。

抓包实测（TF2，`appid=440`）：

| 阶段 | 数据在哪 | 实测 |
|---|---|---|
| 原始 HTML（curl） | `<script type="application/json" id="valve-ssr-data">` | 有，约 500 KB；`loaderData` 里是「JSON 套 JSON 字符串」 |
| **hydrate 之后（浏览器运行态）** | **`window.SSR.renderContext.queryData`** | 有；`script[type="application/json"]` 数量为 **0** —— 该 script 已被框架消费并移除 |

`queryData` 是 JSON 字符串，解析后结构（截取关键路径）：

```
{ mutations: [], queries: [
    { queryKey: ["AOWarningCookie"], state: { data: null } },
    { queryKey: ["workshop_browse", {appid:440, browse_sort:"toprated", num_per_page:30,
                                    page:1, section:"readytouseitems", trend_days:7}, 1],
      queryHash: '["workshop_browse",{...},1]',
      state: { data: { current_page:1, total_pages:428, total_count:12825,
                       results: [ /* 30 条 */ ] } } },
    … workshop_config / workshop_access / PlayerLinkDetails 等
] }
```

每条 `results[i]` 的关键字段（比详情接口多的部分）：

```json
{ "publishedfileid":"3345507915", "title":"2Fort Classic REDUX",
  "subscriptions":6189, "favorited":974, "views":24815, "file_size":"105993043",
  "star_rating": 5, "total_votes": 4940 }
```

- `star_rating`：**0–5；`-1` = 评分不足（k_NotEnoughRatings）**
- `total_votes`：参与评分的总票数
- 改版前端的星级渲染逻辑（bundle 内）：填充星数 = `star_rating`；`-1` 时**不画星**，改渲染一段本地化文案
  → 所以 DOM 上「评分不足」和「0 星」都是 5 颗空心星，**分辨不出来**，必须靠快照的 `-1`

实测分布（每页固定 30 条，`num_per_page=200` 对 SSR 无效，仍返回 30 条 / 428 页）：

| 页面 | 分布 |
|---|---|
| 默认（最新，p1） | 4★×15、5★×1、未评分×14 |
| 默认（p2） | 3★×2、4★×3、5★×5、未评分×20 |
| `browsesort=toprated` | 5★×30（票数 1846–41940） |

**落地口径（v1.3.0）**：

- `readSsrStarData(doc, win)` 双来源：先读 `window.SSR.renderContext.queryData`（浏览器运行态），
  再兜底 `script#valve-ssr-data`（抓取 / 未 hydrate）；递归查找「同时含 `publishedfileid` 与
  `star_rating` 的对象」，**不绑定层级**；字符串型 JSON 只解析一次（`Set` 去重）。
- 星级一律以 **DOM** 为准（SPA 翻页后快照会过期）；快照只补 **票数** 与 **`-1` 判定**。
- 筛选只隐藏不删卡（`.swe-card-hidden` + `display:none`），幂等，可被 Observer 反复调用；
  隐藏的卡片会从勾选集里剔除，避免批量订阅带上不可见条目。
- 票数未知的卡片**不参与**票数筛选；无星级控件（合集卡片）一律保留 —— 宁可少筛，不误杀。

**SPA 翻页拿不到新票数（实测）**：点分页不是在文档里重新注入 SSR，而是向同一个 browse URL 发
`POST`（React Router action，body 里是 `{appid, browse_sort, section, page, …}`），
且带 `x-valve-action-type: <签名>:Browse` 头；脱离页面上下文重放该请求 → **404 HTML**。
所以 `total_votes` 只有首屏这一页可靠，后续页面降级为「票数未知」（星级仍从 DOM 读）。
不为此去 hook 页面 `fetch` —— 违背「不碰私有接口 / 稳定锚点」的取舍。

端到端实测（toprated 页）：快照解析出 30 条 → `minVotes=10000` 筛掉 26 条、剩 4 条，
「仅已评分」不误伤（0 条隐藏），复位后全部恢复。

### 2.7 原生排序（B 方案）可行性实测（2026-10-30）

目标：页内筛选只能管当前 30 条，想「跨页按星级浏览」只能借 Steam 自己的服务端排序。
用 CDP 真机探针（`appid=440` TF2）逐项验证：

**① 哪些 `browsesort` 真的有效**

| 传入 | 快照里的 `browse_sort` | 结论 |
|---|---|---|
| `toprated` | `toprated` | ✅ 有效 |
| `lastupdated` | `lastupdated` | ✅ 有效（时间戳严格倒序：1793324335 > 1793319196 > …） |
| `trend` | `trend` | ✅ 默认排序 |
| `newest` | **`trend`** | ❌ 服务端归一 |
| `mostsubscribed` | **`trend`** | ❌ 服务端归一 |
| `mostdiscussed` | **`trend`** | ❌ 服务端归一 |

→ 白名单只放 3 个键（插件里 `NATIVE_SORT_OPTIONS`）。**不提供「订阅最多 / 讨论最多」** ——
URL 里写了也是自欺欺人，页面上看不出差别。

**② `toprated` 到底有多「5★」**

| 页面 | 星级分布 | 票数范围 | 条目总数 / 页数 |
|---|---|---|---|
| p1（days=7） | 5★×30 | 1846–41940 | 12827 / 428 |
| p2（days=7） | 5★×30 | 460–4416 | 同上 |
| **p10**（days=7） | **5★×27 + 4★×3** | 171–30360 | 同上 |
| p1 + 标签「夺旗」 | 5★×30 | 238–37317 | 2002 / 67 |
| CS2(730) p1 | 5★×30 | 3230–792283 | 32323 / 1000 |

结论：`toprated` **≈ 5★ 优先，但不保证纯净** —— 越深越会混 4★。
服务端没有「star_rating >= 5」这种筛选参数，所以「跨页看 5★」= 原生 `toprated` + **每页本地再筛一刀**。

**③ `num_per_page` 只认白名单（2026-10-30/31 精确复测，取代「已失效」的说法）**

服务端**不是完全忽略**，而是只接受 `{10, 15, 30, 50}` 四个值；其它值一律被**静默归一成 30**。
逐值实测见 §2.8。
→ v1.5.0 落地：≤50 走服务端原生分页；>50 由插件做**客户端跨页聚合**（见 §2.8）。

**④ 改排序必须整页重载**

浏览器里先 `history.pushState` 到 `browsesort=lastupdated` 再派发 `popstate`：
`sameDoc: true`，但快照里的 `browse_sort` 仍是 `toprated`、首条 id / 星级完全没变 ——
**React Router 不重新取数**。只有真正 `location.assign(url)` 才会发新请求。
所以原生排序控件是「切换即整页重载」，不是页内交互。

**⑤ 落地口径（v1.4.0）**

- `buildNativeSortUrl(base, key)`：只改 `browsesort`、**删掉 `p`**（回第 1 页），
  其余参数（`appid` / `section` / `days` / `searchtext` / `requiredtags[]` / `browsefilter`…）原样保留。
- 工具条「原生排序」下拉与 URL 同步（`currentNativeSortKey`，不在白名单的一律显示「保持当前」）。
- 「跨页评分 → 看 5★」：非 `toprated` 页 → 跳转 `toprated` 并记住 `starFilter=5`；
  已在 `toprated` 页 → **只筛当前页，不跳转**（避免无意义重载）。
- `navigateTo` 带测试钩子 `setNavOverride`，DOM 测试里可断言跳转目标而不真的导航。

**⑥ 端到端验证（v1.4.0）**：真实 toprated 页 → 下拉值 = `toprated`；点「看 5★」
URL 不变、`starFilter=5` 落盘、30 条全 5★（隐藏 0）、状态栏「显示 30 条」；复位后恢复。

---

## 2.8 v1.5.0 实测口径（2026-10-30/31）

以下全部是**实测**结论，不是推测。

### 2.8.1 `num_per_page` 服务端白名单 = `[10, 15, 30, 50]`

逐值实测（appid=570，`section=readytouseitems`，`browsesort=toprated`）：

| 请求值 | 实得条数 | 请求值 | 实得条数 |
|---|---|---|---|
| 10 | **10** | 35 | 30 |
| 15 | **15** | 40 | 30 |
| 30 | **30** | 45 | 30 |
| 50 | **50** | 48 | 30 |
| 1 / 5 / 12 / 16 / 20 / 24 / 25 | 30 | 51 / 60 / 70 / 75 / 80 / 90 | 30 |
| 100 / 120 / 150 / 200 / 0 | 30 | | |

三重佐证：

1. SSR 回显的 queryKey 会同步被改写：请求 `npp=100` 时
   `["workshop_browse", {..., num_per_page: 30, ...}]` —— **值被改写，不是 100**。
2. 客户端 SPA 自己用的也是同一份白名单：chunk `C-Bheh1z.js` 里
   `rgNumPerPageOptions ?? [10,15,30,50]`（原生「每页」下拉的可选值）。
3. 所以 v1.4.0 声称的「每页 30→200」**是无效的**。

### 2.8.2 客户端跨页聚合（>50 条的实现方式）

- **可行性实测**：p=1..3 @ `num_per_page=50` → **150 个唯一 id，零重复**
  （`total_count=7980`，`total_pages=160`）。
- **落地口径**：URL 写 `num_per_page=50`（服务端能认的值）+ `p=1`，
  插件再同源 fetch 后续页（带 cookie），把卡片合并渲染。
- **关键坑**：聚合卡片**不能插进 React 管理的原生网格** —— 实测会被 React 虚拟树冲掉
  （卡片数回落到 30 并抛 `React error #418`）。
  解法：放进插件自有容器 `.swe-agg-grid`（继承原生网格类名以保持视觉连续），完全不碰 React 的树。
- 聚合模式下**隐藏原生分页条**，改由插件面板的「‹ 上一页 / 第 N 组 / 下一页 ›」接管。
- 聚合页的票数仍只有首屏可靠（见 §2.7 票数那条已知限制）。

### 2.8.3 `/app/{appid}/workshop/` 是独立路由

- 此前**完全没被 `@match` 覆盖** → 脚本压根不运行。
- 它也是 React SPA，但走 `workshop_query`（不是 `workshop_browse`），
  **页面上没有「每页」下拉**，卡片 DOM 与浏览页一致（同一套哈希化类名）。
- v1.5.0 归为独立的 `'apphub'` 页面类型：复用卡片增强，隐藏浏览页专属的「原生排序 / 每页条数」。
- **必须按 kind 分别做 hydration 门控** —— `enhanceBrowsePage(kind)` 若漏传参数，
  会退回 `gateOpen('browse')` → 分区页永远不放行 → 卡片增强静默失效。

### 2.8.4 截图页 `/app/{appid}/screenshots/` 与瀑布流浮窗

- 截图页是**经典服务端渲染**：`.apphub_Card` + `data-publishedfileid` +
  `img.apphub_CardContentPreviewImage`。
- 翻页走 `MoreContentForm1` → `GET /app/{id}/homecontent/?...&screenshotspage=N`，
  返回**卡片 HTML 片段**（无 html/body 外壳）。
- 原图地址规则：预览图 URL 去掉 `imw` 即原图（**必须用 `URL` 解析**，
  艺术作品的 URL 里是 `&&` 双 ampersand）。
- 瀑布流浮窗按用户要求做成**独立 DOM**（`#swe-wf-overlay`）：
  **不搬动原页面卡片**，关掉后原页面无需还原（实测卡片数量与父节点均不变）。
- 原图后台加载用 `IntersectionObserver` + **并发上限 3** 限流。

### 2.8.5 React error #418 是页面自带噪音

v1.4.0（git HEAD）原版在同页**同样**报 #418，行为与 v1.5.0 完全一致
（50 cards / 50 stats）→ **非本次改动引入**。
E2E 断言口径改为「忽略 #418 后无新增异常」，不把它当回归。

---

## 2.9 v1.6.0 实测口径（2026-10-31）—— 浮动图标组（dock）

### 2.9.1 根因：两个各自 `fixed` 的元素必然重叠

用户反馈「浮窗按钮和设置按钮覆盖了」。查代码确认：

| 元素 | 父容器 | 定位 |
|---|---|---|
| `.swe-toolbar-toggle`（设置 ⚙） | `.swe-toolbar` | `position:fixed; right:16px; bottom:16px` |
| `.swe-wf-btn`（瀑布流 ▦） | `<body>`（独立元素） | `position:fixed; right:22px; bottom:22px` |

两者**互不知情**，各自锚在右下角，坐标只差几像素 → 必然叠在一起。
这不是"差一点没撞上"，而是**结构上注定重叠**。

### 2.9.2 落地口径（v1.6.0）

- **统一容器**：所有浮动圆按钮进同一个 `.swe-toolbar`（dock），由 flex 排布 →
  重叠在结构上不再可能。瀑布流按钮从 `<body>` 独立元素改为 `dock.appendChild(btn)`。
- **四边吸附**：Pointer Events 拖拽，抬手时取 dock 中心离四条边的最小距离 → 吸附到该边；
  沿边保留位置比例（0~1，用比例而非像素，窗口 resize 后仍合理）。
- **阈值判定**：位移 **< 6px** 判为点击（否则点按钮会被拖拽吃掉，按钮就点不动）；
  拖拽结束后紧随的那次 click 被 capture 阶段吞掉。
- **平局不抖**：两条边等距（差 < 1px）时沿用原方向（`pickEdgeFromRect(rect, vw, vh, prefer)`），
  否则拖到正中央会在 top/bottom 之间来回跳。
- **面板跟随**：面板改为 `position:absolute` 相对 dock，按 `data-edge` 决定朝哪边展开 →
  跟着组走，不会错位；展开时做一次视口钳制（`fitDockPanel`），保证完整落在屏幕内。
- **自适应排列**：左右边缘 → 按钮竖排；上下边缘 → 横排。
- **持久化**：`swe.dock.v1` = `{edge, off}`，走既有 `storeGet` / `storeSet` 封装（GM 优先，降级 localStorage）。

### 2.9.3 顺带修掉的旧 bug

- 面板标题栏的「−」收起按钮（`.swe-panel-collapse`）**从未绑定事件** → 点了没反应（用户 2026-10-31 反馈）。
  v1.6.0 抽出公共函数 `bindPanelCollapse(dock)`，在 `initDock` 里统一绑定，
  浏览页与艺术作品页两个面板共用；艺术作品页面板原本连这个按钮都没有，一并补上
  （head 结构与浏览页统一为 `.swe-panel-head` + `.swe-panel-body`）。
- **新增「孤儿按钮」静态守卫**：这类 bug（HTML 里有按钮、JS 里从未引用过该 class → 没有任何事件绑定）
  光靠功能测试很难发现 —— 要人肉点遍每一个按钮才碰得到。
  守卫做法：正则抽出所有 `<button class="swe-…">` 的 class，再检查每个 class 是否以
  CSS 选择器形式 `'.swe-xxx'` 在 JS 里出现过；没有就是孤儿。
  并带一条**自检**（把绑定从源码里抹掉后守卫必须报警），防止这条守卫自己变成空转。

### 2.9.4 逃生口：双击复位

按钮被拖到屏幕角落找不到是个真实的可用性问题，因此给 dock 加了 `dblclick`：
复位到默认贴边位置（右下角）+ 写回存储，并 toast 提示。

### 2.9.5 验证

| 断言 | 结果 |
|---|---|
| 两个按钮的重叠面积 | **0**（此前是两个圆心几乎重合） |
| 拖到左 / 上 / 下 / 右 | `data-edge` 依次为 `left` / `top` / `bottom` / `right`，且贴边间隙 ≤ 30px |
| 排列方向 | 左右 → `flex-direction:column`；上下 → `row` |
| 位置持久化 | `loadDockPos()` 读回 `{edge:'left', off:…}` |
| 面板方向 | 贴左边时面板在 dock 右侧（`panelLeft >= dockRight`），且四边都在视口内 |
| 轻点不误判 | 位移 2px 的 pointer 序列不会进入 `dragging` 态 |
| 双击复位 | 双击图标组 → `data-edge` 回到 `right`，右边间隙 ≤ 30px |
| 面板「−」收起 | 展开态点「−」→ `display:none`；再点 ⚙ → 回到 `display:flex`（浏览页 + 艺术作品页各验一遍） |
| 孤儿按钮守卫 | 抽出全部 `<button class="swe-…">` 逐个比对 JS 引用，无孤儿；并带自检（抹掉绑定后守卫必须报警） |
| 真实鼠标点击 | 用 CDP Input 事件（**不是 `element.click()`**）点击 ⚙ / 「−」/ 瀑布流按钮，分别能开面板 / 收面板 / 开浮窗 |
| 真实鼠标拖拽 | 快速拖动（第一个 pointermove 就已出界）仍能吸附到目标边 |

---

## 2.10 v1.6.2 实测口径（2026-10-31）—— 回归：拖得动、点不动

### 2.10.1 现象与根因

用户反馈（v1.6.1）：「浮动按钮确实可以拖动，但是点击无反应了」。

根因是 **Pointer Capture 的 retarget 行为**：

```js
// v1.6.1 的写法（错）
dock.addEventListener('pointerdown', (e) => {
    dock.setPointerCapture(e.pointerId);   // ← 指针被 dock 抢走
});
```

按 Web 规范，**存在 active pointer capture 时，后续的兼容性鼠标事件（含 `click`）会被
retarget 到捕获元素**。于是 `click` 的 target 变成 dock，而不是用户按下的那个按钮 →
按钮的 click 处理器**永远不会被调用** → 拖得动，但点了没反应。

### 2.10.2 正解：move/up 挂 window，根本不捕获指针

```js
dock.addEventListener('pointerdown', (e) => { /* 只记录起点 */ });
global.addEventListener('pointermove', onMove, true);   // capture 阶段，鼠标出界也收得到
global.addEventListener('pointerup',   onUp,   true);
```

- move/up 挂在 **window**（capture 阶段）→ 鼠标移出图标组仍能跟手；
  挂在 dock 上的话，快速拖动时第一个 `pointermove` 就出界 → 拖拽直接断掉（实测会断）。
- **完全不用 `setPointerCapture`** → click 的 target 始终是真实按钮 → 点击永远正常。
- 拖拽结束后那次 click 仍由 dock 的 capture 阶段监听吞掉，避免误触发被拖动的按钮。

### 2.10.3 为什么之前没测出来

上一版的 e2e 用的是 `element.click()` —— 合成 click 直接派发到按钮，
**绕过了真实鼠标的 pointer capture 流程**，所以测不出这个回归。

v1.6.2 起改用 CDP `Input.dispatchMouseEvent` 走完整链路：
真实按下 → 真实移动 → 真实抬起，覆盖点击与拖拽两侧。

### 2.10.4 静态守卫

「代码里不该出现 `setPointerCapture`」+「pointermove/pointerup 必须挂在 window 上」，
防止这个坑再被踩回去。

---

## 2.11 v1.7.0 实测口径（2026-10-31）—— 瀑布流浮窗体验优化

### 2.11.1 「加载更多加载不出来」的四个叠加原因

用户反馈的是"点加载更多加载不出来"。实测下来是**四个独立缺陷叠加**，缺一不可：

#### ① `allLoaded` 语义混用（最致命）

`allLoaded` 的语义是「服务端已经没有更多页了」，**只能由 `wfLoadMore` 裁决**。
但旧的 `wfAppendBatch`（负责渲染）在「当前已知图片都渲染完了」时也去置它：

```js
if (wfState.loaded >= wfState.images.length) {
    wfState.allLoaded = true;   // ← 这里置的
    ...
}
```

于是首屏 10 张渲染完的瞬间：
`allLoaded = true` → 「加载更多」按钮被隐藏 → 而且 `wfLoadMore` 开头
`if (... || wfState.allLoaded) return;` 直接返回 → **请求压根没发出去**。

→ 拆开：`loaded` 管已渲染张数，`allLoaded` 只由 `wfLoadMore` 管。

#### ② `numperpage` 沿用 hidden 原值（10）

| 请求 | 第 2 页返回 |
|---|---|
| `numperpage=10`（hidden 原值） | **2 张** → 翻两页就空 |
| `numperpage=30` | 30 张 |
| `numperpage=100` | 100 张 |

页码本身没问题：p2 / p3 / p4 / p5 各 30 张，id 互不重复。
→ 请求时**显式** `numperpage=50`。

另外实测 **`browsefilter`（trend / newest / 空）对结果完全没有影响** ——
三种取值返回的首屏 id 一模一样（`3829439628, 3829158401, 3828837995`），不必换筛选器。

#### ③ 没有并发保护

滚动到底会自动触发加载，而 `scroll` 事件会**连续触发**。旧的 `wfLoadMore` 没有
"正在加载"标志 → 一次滚动可能同时发出多个请求，页码与计数互相踩。
→ 加 `wfState.loading` 标志，加载期间忽略重复触发。

#### ④ 「加载更多」按钮没有 id

`<button class="swe-wf-more-btn">` 只有 class，但代码里用
`document.querySelector('#swe-wf-more-btn')` 找它 → **永远 null** →
按钮的「加载中…」状态从不更新。
→ 补 `id="swe-wf-more-btn"`。

### 2.11.2 顺带加固

- `currentAppId()` 增加 `/app/{appid}/` 路径兜底 —— 截图页 / 艺术作品页的 URL 里
  **没有 `appid` 参数**，少了它会拼出 `/app//homecontent/`。
- 翻页失败改为**抛错**而不是静默返回空数组 —— 静默会被上层当成"已加载完"，
  用户看到的是"已加载全部"这种假象。现在失败会显示状态并保留重试机会。

### 2.11.3 体验改动清单

| 改动 | 说明 |
|---|---|
| 标题显示游戏名 | 实测锚点 `.apphub_AppName` → "Dota 2"；兜底从 `<title>` 剥掉「Steam 社区 :: 」 |
| 每页 50 张 + 按 id 去重 | 见 §2.11.1 |
| 空页自动续抓 | 某页全是已加载过的（与首屏重叠）时自动再往后试最多 3 页 |
| 失败可重试 | 网络失败不再置为「已加载完」，状态区提示后再点即可 |
| 骨架屏 | 加载时在网格下方显示 shimmer 占位，避免"点了没反应"的空窗期 |
| 状态文案 | 三态互斥：加载中 / 出错（橙色，可重试）/ 已加载全部 |
| 打开即补一批 | 首屏用页面已有的 10 张秒开，同时后台抓第 2 页 |
| 缩放重排 | 窗口 resize 时重算列数，把已有卡片按新的最矮列重新分配 |
| 全屏看图翻页 | ← → 切换上一张 / 下一张，标题带「第 N / 共 M 张」 |
| 空状态区分 | 一张都没拿到 → 显示「没有找到截图」；已加载完 → 显示「已加载全部社区截图」 |

### 2.11.4 原页面依旧零改动

浮窗仍是独立 DOM，卡片直接从服务端返回的 HTML 片段解析而来，**不搬动原页面卡片**。
实测开关浮窗前后，原页面 `.apphub_Card` 数量与父节点均不变。

### 2.11.5 实测结果

| 指标 | 修复前 | 修复后 |
|---|---|---|
| 打开浮窗后图片数 | 10 | **60**（首屏 10 + 第 2 页 50） |
| 点一次「加载更多」 | 无反应（按钮已隐藏） | **110** |
| 再连点 5 次 | — | **160**（并发保护生效，没有连发 5 个请求） |
| 原页面卡片数 | 10 | 10（未变） |

---

## 3. 网友痛点 → 功能映射

调研来源：Steam 社区讨论区（创意工坊太简陋 / Workshop support is awful / 新版商店页引批评）、
Reddit 与中文媒体报道（新版 UI「图标更大、信息更少、点击更多、更偏移动端」）。

| # | 痛点 | 网友原话（节选） | 插件对策 | 落地位置 |
|---|---|---|---|---|
| P1 | 卡片信息太少 | 「图标更大，信息更少，点菜单更多」 | **卡片数据增强**：订阅数 / 收藏数 / 浏览量 / 文件大小 / 更新日期，直接叠在卡片上 | 浏览页 |
| P2 | 排序维度不够 | 「太花哨了，改一下排序」 | **高级排序**：按订阅数 / 文件大小 / 更新时间 / 评分重排当前页；**星级筛选**：仅已评分 / ≥3★ / ≥4★ / 仅 5★，可叠加最低票数（v1.3.0，页内）；**原生排序 + 跨页看 5★**（v1.4.0，服务端排序跨页生效） | 浏览页 |
| P3 | 「每页 30 条」翻页太累 | — | **每页条数真生效**：10/15/30/50 走服务端原生分页；100/200 由插件跨页聚合（服务端白名单只有四个值，见 §2.8） | 浏览页 |
| P4 | 想批量订阅一整套合集 | 「很多 mod 相互冲突，想整合一下都没办法」 | **批量订阅/退订**：勾选多个条目一次提交 | 浏览页 / 我的项目 |
| P5 | 看不到条目更新 | 「更新日志感觉还是有点努力」 | **更新标记**：N 天内更新过高亮角标 | 浏览页 |
| P6 | 图片分辨率低 / 不支持动图 | 「支持图片的像素太低，还不支持动图/mp4」 | **预览图升级**：卡片图直取原图 URL（去掉 `imw=322` 缩略参数） | 浏览页 |
| P7 | 条目详情信息缺失 | — | **详情页增强**：生命周期订阅数 / 浏览量 / 精确更新时间 / 标签云 / 依赖入口 | 详情页 |
| P8 | 找不到自己订阅过的东西 | — | **订阅状态标记**：已订阅条目在卡片上打「已订阅」角标 | 浏览页 |

---

## 4. 插件功能设计

### 4.1 架构

```
steam-workshop-enhancer/
├── steam-workshop-enhancer.user.js      # 主脚本（单文件，零依赖）
├── docs/workshop-enhancer-design.md     # 本文档
└── test/workshop-enhancer.test.js       # 单元测试（node:test，零依赖）
```

**为什么单文件而不是像 SGLV 那样拆 `libs/`**：本插件的业务逻辑集中在
「解析 + 排序 + 渲染卡片增强」三块，全部可在纯函数下测试；拆库反而增加 @require 维护成本。
纯逻辑部分通过 `window.__SWE_TEST_HOOKS__` 暴露给测试，与 DOM 增强分离。

### 4.2 数据层

```
SweApi.fetchDetails(ids[])  →  POST GetPublishedFileDetails（批量 ≤200，带本地缓存）
SweCache                    →  GM_setValue/GM_getValue，带 TTL（默认 6h）
```

- 缓存 key：`swe:details:<id>`，值为精简后的条目对象
- TTL 过期或 `time_updated` 变化时重新拉取
- **负缓存**：拉取失败的 id 记入失败集，本次会话内不重试（防 404 风暴）

### 4.3 页面增强

**浏览页**（`/workshop/browse/`）

1. **卡片数据增强** —— 批量取详情后，在卡片底部追加一行：
   `⬇ 160 订阅 · ★ 20 收藏 · 👁 937 浏览 · 8.3 MB · 10-22 更新`
   用 `MutationObserver` 监听卡片增量插入，按批（≥200ms 或 ≥8 张）合并请求。
2. **评分补全** —— 从 `SVGIcon_Star_Filled` 数量读出评分（0-5，半分精度靠 tooltip 兜底）。
3. **已订阅角标** —— 订阅过的 id 集合（来自「我的项目」页扫描 + 本地缓存）→ 卡片右上角打标。
4. **批量选择 + 批量订阅/退订** —— 卡片左上角注入复选框；工具条可「全选本页 / 反选 /
   批量订阅 / 批量退订」。走 `sharedfiles/subscribe` + `unsubscribe`，带 `sessionid`。
5. **高级排序** —— 下拉：Steam 原生 5 项 + 订阅数 / 文件大小 / 最近更新 / 浏览量（按本页数据重排）。
6. **每页条数** —— 10 / 15 / 30 / 50 改 `num_per_page` 参数（服务端白名单内，真生效）；
   100 / 200 由插件抓取后续页并合并渲染（§2.8）。
7. **预览图原图** —— 把 `imw=322&imh=322` 换成原图参数，提升清晰度。

**详情页**（`/sharedfiles/filedetails/`）

1. 右上信息面板：生命周期订阅数 / 累计收藏 / 浏览量 / 精确创建与更新时间。
2. 标签云（可点 → 带 `requiredtags[]` 跳回浏览页）。
3. 「在 SteamDB 查看」/「复制链接」快捷入口。
4. 订阅状态徽标。

**我的项目页**（`/my/myworkshopfiles/`）

- 扫描并缓存已订阅 / 已收藏的 id，供浏览页打标。

### 4.4 反脆弱设计（改版会再来的）

| 风险 | 对策 |
|---|---|
| CSS 类名哈希化 | **全程不用类名定位**，只用 `href` / `role` / `aria` / `svg` 的语义类 / 文本内容 |
| React 重渲染吃掉注入的 DOM | `MutationObserver` + 幂等标记（`data-swe-processed`），重渲染后自动补挂 |
| SPA 内部路由不重载页面 | 监听 `history.pushState` / `popstate` + URL 轮询，重新初始化 |
| 私有接口变更 | 数据层单一入口 `SweApi.fetchDetails`，失败降级为「只显示 DOM 已有信息」 |
| Valve 改回经典 UI | 检测到经典 DOM（存在 `.workshopItemTitle` 等）时自动切换到经典分支 |

---

## 5. 可行性判定

| 维度 | 判定 | 依据 |
|---|---|---|
| 能否做 | ✅ **可以** | 关键接口全部健在且 CORS 开放；旧 URL 参数体系完整保留 |
| 能否不依赖 API Key | ✅ **可以** | `GetPublishedFileDetails` 实测免 key |
| 能否跨域直接 fetch | ✅ **可以** | CORS 反射 Origin，无需 GM_xmlhttpRequest 兜底 |
| 批量效率 | ✅ **可以** | 单请求 200 条，30 条/页 = 1 请求/页 |
| 会不会被改版打死 | ⚠️ **部分会** | React SPA 结构变更需重定位；**但详情页是经典渲染，且 URL 参数与接口不变**，核心功能可存活 |
| 批量订阅是否可用 | ⚠️ **待登录态验证** | 端点健在（`{"success":2}`），但未在登录态实测成功路径 |

**结论**：技术可行性高。真正的风险不是「接口没了」，而是 **Valve 继续把经典页面也改成 React**。
因此插件把「URL 参数驱动的排序/筛选/每页条数」放在核心位——**即使 DOM 全变，这部分依然有效**。

---

## 6. 已实现范围（v1.0.0）

| 功能 | 状态 | 验证方式 |
|---|---|---|
| 详情数据批量获取 + 缓存 + 负缓存 | ✅ | 单测 + DOM 测试 |
| 浏览页卡片数据增强（订阅/收藏/浏览/大小/更新） | ✅ | 真实 Steam E2E + 截图 |
| 星级评分解析 | ✅ | 真实 SVG 标记 DOM 测试 |
| 已订阅角标 / 最近更新角标 | ✅ | DOM 测试 |
| 高级排序（订阅数/大小/更新时间/浏览量） | ✅ | 单测 + E2E |
| 每页条数（10/15/30/50 服务端 + 100/200 客户端聚合） | ✅ | E2E（≤50 走服务端；>50 聚合后 nativeCards 78 + aggCards 48 = 126 > 50） |
| `/app/{id}/workshop/` 分区页适配 | ✅ | E2E（9/9：工具栏 + 数据条 + 操作按钮，分页控件按预期隐藏） |
| 截图页纯图瀑布流浮窗 | ✅ | E2E（4 栏 / 点图看原图 / 原页面卡片与父节点不变） |
| 瀑布流「加载更多」真生效 | ✅ | E2E（打开浮窗 60 张 → 点一次 110 张 → 连点 5 次 160 张，并发保护生效） |
| 瀑布流标题显示游戏名 | ✅ | E2E（"Dota 2 · 社区截图瀑布流"） |
| 浮动图标组统一（不重叠） | ✅ | E2E（两个按钮重叠面积 = 0，同属一个 dock） |
| 图标组四边拖拽吸附 + 位置记忆 | ✅ | E2E（left/top/bottom/right 全部吸附正确，位置写进存储并读回） |
| 预览图原图升级 | ✅ | E2E（30/30 张全部升级） |
| 批量订阅 / 退订 | ✅（需登录态，成功路径未端到端验证） | 端点存在性已实测 |
| 详情页增强面板 + 标签云 | ✅ | 真实 Steam E2E + 截图 |
| 单元测试 144 项 | ✅ 全绿 | `node test/workshop-enhancer.test.js` |
| DOM 级测试 58 项 | ✅ 全绿 | `node test/workshop-dom.test.js` |
| 真实 Steam 端到端 | ✅ 全绿 | `node test/e2e-live.mjs` |

### 6.1 端到端实测记录（2026-10-27）

真实 Edge Dev（headless + CDP）加载 live Steam，注入插件本体：

**浏览页**（TF2, appid=440, toprated）
- 30/30 张卡片全部渲染出数据条，内容为真实线上数据
- 抽样：`2Fort Classic REDUX` → `⬇ 6.2k 订阅 · ★ 972 收藏 · 👁 25k 浏览 · 💾 101.1 MB · 2 年前更新`
- 30/30 张预览图已升级为原图
- 工具条、排序下拉、每页下拉全部就位
- 页面零脚本级异常

**API 直连**（真实页面内 `fetch`）
```
{"ok":true,"status":200,"count":3,"first":{"title":"ctf_tryhard","subs":160,"views":942,"size":"8705502"}}
```
→ CORS 未被拦截，免 key 直连可用。

**详情页**（经典服务端渲染）
- 数据面板注入成功且仅一个：`当前订阅 160 / 历史订阅 173 / 当前收藏 20 / 累计收藏 23 / 浏览量 943 / 文件大小 8.30 MB / 发布时间 2026-10-23 08:23 / 更新时间 2026-10-23 08:33`
- 标签云 3 个，链接形如
  `https://steamcommunity.com/workshop/browse/?appid=440&requiredtags%5B%5D=Capture+the+Flag`
- 面板插在 `.stats_table` 之前

### 6.2 开发期实测抓到的真实缺陷（已修）

| 缺陷 | 发现方式 | 修法 |
|---|---|---|
| 卡片容器判定错误：数据条挂到「信息区」而非整张卡片 | DOM 测试断言 `barParentHasImg` | 容器判定改为「同时含缩略图 + 放大镜」 |
| 切换批量模式时，已渲染的卡片不注入复选框 | DOM 测试断言复选框数量 | `setBatchMode` 显式补注入 / 移除 |
| 客户端重排 DOM 触发 MutationObserver → 无限循环 | 代码走查 | `sorting` / `enhancing` 重入锁 |
| 接口失败的卡片被反复重新入队 | 代码走查 | 失败也标记 `data-swe-processed` + 负缓存 |
| 详情页 SPA 切换条目时重复注入面板 | 代码走查 | 按条目 id 记录，异步返回时校验仍是同一条目 |
| 详情页在 `publishedfileid` 全局变量缺失时取不到 id | 代码走查 | 兜底从 URL `?id=` 解析 |
| **订阅成败判定错误：把 `success:2`（失败码）当成成功** | **分析 Greasy Fork 同类脚本时交叉验证 Steam 官方 `workshop_functions.js` + 实测 401 响应** | 改为「HTTP 2xx 且 `success === 1`」才算成功，并补 11 项单测 + 真实 Steam 验证脚本 |
| **预览图升级把参数粘进 pathname → 404 破图** | 真实 Steam E2E 断言 `barParentHasImg` 失败 → 抓 DOM 逐层定位 | 改用 URL 解析（只去 imw/imh，保留 `?` 与裁剪策略），并加「pathname 不含 `&`」回归守卫 |
| **接口限流（429/5xx）被当成永久失败拉黑 id** | 连续跑 E2E 时自己把 Steam 接口打到 502 | 区分 transient 与确定性失败：限流不拉黑，留待下次访问重试 |

> 教训：**DOM 级测试用真实标记跑，才抓得到位置类缺陷**；
> 单元测试全绿 ≠ 挂对了位置。
> 另：**「同类脚本」是最有价值的对照物** —— 它提供了独立信源，
> 能暴露自己实现里的语义误解（本例是返回码含义）。
> 再者：**断言实时数据不要写死数值**（订阅数/浏览量随时在涨，
> 本次 E2E 就因写死 `160`/`173` 而在数据涨到 `177`/`195` 后误报失败）。

---

## 6.1 v1.2.0 增强记录（2026-10-28，吸收 `aggs/` 同类脚本）

`aggs/` 内三个同类脚本经分析后，按本插件约定（零依赖 / 公开接口 / 稳定语义锚点）重写吸收：

| 新功能 | 来源与实现要点 |
|---|---|
| 卡片悬浮按钮（复制 ID / SteamCMD / 收藏） | Mod Tool 的悬浮海报按钮思路；按钮组挂 `swe-card-host` 标记类（容器类名哈希化，hover 选择器必须挂自己的类）；与「已订阅」角标同处右上角，hover 时角标淡出让位 |
| SteamCMD 命令构造 | `workshop_download_item <appid> <id>`；appid 缺失用 `<APPID>` 占位（沿用 Mod Tool 约定），因为 SteamCMD 该命令必须带 appid |
| 勾选批量导出 | ID / 链接 / CMD / 名称 / JSON 五种格式；元数据从详情缓存补全 |
| 收藏夹管理器 | 本地书签（`swe:favlist`），记录 `{id, appid, title, timeAdded, timeUpdatedAt, hasUpdate}`；搜索 / 筛选 / 批量导出 / 移除 |
| 检查更新 | `hasUpdate` 对比收藏时快照 `timeUpdatedAt` 与最新 `time_updated`；**无基线不误报**（宁可漏报）；检查后基线提到最新，下次只报新变化；批量 force 拉取 + 400ms 批间限速 |
| 订阅备份 / 还原 | optimization 脚本思路：同源 fetch 翻页拉 `/my/myworkshopfiles/?browsefilter=mysubscriptions`（我的项目页是经典渲染，filedetails 链接稳定），正则提取 id，空页/无新增即停 + 200 页上限 + 350ms 限速；导出 `swe-subscriptions` JSON（含元数据）；导入兼容纯 id 列表，先 fetchDetails 补 appid（订阅接口实测需要 appid，§2.2）再批量重订 |

**顺带修复的存量缺陷**：`batchSubscribe` 退订时误把 `FAV_KEY`（收藏集）整体刷成 false
——收藏集被污染、且订阅角标不消失。修复为订阅/退订统一操作 `SUBS_KEY`，并加了静态回归守卫。

**明确不吸收**（与用户确认）：

| 功能 | 原因 |
|---|---|
| 翻译简介/评论区（optimization） | 需外部翻译 API（Google Translate），违背零依赖约定 |
| 经典版界面美化（optimization） | 针对旧版 DOM（`.workshopItem` 等），新版 React SPA 下失效 |
| 每页 400/600（Mod Tool） | 本插件实测只验证到 200 稳定（§2.1），不采信未验证数值 |
| 详情页自动订阅（Auto Subscribe） | 自动提交操作风险高（误订阅、触发风控），场景小众，用户确认不要 |

**测试**：单元 163 → **225** 项（新增 SteamCMD / 收藏合并 / 更新检测 / 订阅页解析 / 导出导入解析 / 静态守卫）；
DOM 65 → **89** 项（新增悬浮按钮收藏切换、复制动作、管理器搜索/筛选/移除、备份模态解析）。
E2E 脚本为运行机绑定路径（macOS Edge Dev），本次未在 Windows 上重跑。

---

## 7. 后续可做

| 项 | 难度 | 说明 |
|---|---|---|
| 跨页全局排序 / 星级筛选 | 中 | **已部分落地（v1.4.0）**：原生 `toprated` / `lastupdated` 跨页排序 + 逐页星级收窄。真正「全局按星级排序」仍需按页抓取全部条目（每页 1 次 SSR 请求），受限流约束，暂不做 |
| 依赖 / 子项树 | 高 | v1 的 `includechildren` 不生效，需另找数据源（可能得走 WebSocket 协议） |
| 创意工坊合集页增强 | 中 | 合集页也是 React SPA，结构与浏览页相近 |
| 与 data-hub 打通 | 中 | 把订阅/收藏同步进本地数据库，做长期追踪 |
| Steam 客户端内支持 | 高 | 需注入客户端 Web UI，风险与维护成本都高 |

