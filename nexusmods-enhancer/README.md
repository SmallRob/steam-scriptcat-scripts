# Nexus Mods 增强（nexusmods-enhancer）

对 `nexusmods.com` 列表页 / 搜索页 / 模组详情页 / 合集页的增强脚本。本目录同时是**可行性调研报告**——
列表/搜索机制是 2026-11-04 用真实浏览器对生产站点实测的；v1.1.0 / v1.2.x / v1.3.0 新增的接口链路用真实接口直连验证（见 §四）。

- 脚本：`nexusmods-enhancer.user.js`（约 5800 行，MIT）
- 门禁：`node nexusmods-enhancer/test/run-tests.mjs`（`node --check` + 纯函数单测）
- 合并方案与分析：`docs/optimization-plan.md`
- 参考脚本源码：`reference/`（第三方脚本，MIT / GPL-3.0 / CC BY-NC 4.0，仅作机制阅读，未复制代码；
  其中 `nexusmods-download-enhancer-e8.js` 是 v1.4.0 合并前的二开版，仅存档）
- 截图：`.screenshots/`

---

## 一、结论

**可行，而且不需要逆向任何私有接口。** 调研时的三个设想全部落地，v1.1.0 又补上了中文找游戏与 AI 翻译/分析：

| 设想 | 结论 | 关键依据 |
| --- | --- | --- |
| 每页显示更多 | ✅ 可行，单请求上限 **80** 条 | 站点前端默认 20；GraphQL `count` 参数 1–80 精确生效，81+ 硬截断为 80 |
| 更高效的筛选 | ✅ 可行，能力**强于**站点自带 | GraphQL 暴露 63 个 Query 字段、9 种排序、27 个筛选字段；站点 UI 只用了其中一部分 |
| 中文翻译 | ✅ 三级方案 | 界面中文化（本地词表）+ 中文内容筛选（标签/语言维度）+ 模组描述 AI 翻译 |
| 中文找游戏 | ✅ 可行 | 中文 → 本地别名表 → Steam 国区搜索/英文名 → Nexus `games` → `/games/<domain>/mods`，已用真实接口跑通 |
| AI 翻译 / 分析 | ✅ 可行 | 复用仓库现有的 OpenAI/DeepSeek 兼容调用方式；描述正文通过公开 GraphQL `mod.description` 获取，不碰 Cloudflare 保护的页面 DOM |
| 下载增强（v1.2.0 / v1.2.1） | ✅ 可行 | 官方 `POST /Core/Libs/Common/Managers/Downloads?GenerateDownloadUrl` 换直链；合集用 `collectionRevision(slug)` 取文件；失败回退文件页 `data-download-url`；`directDownloadEnabled` 可做直链标记 |

关键判断：Nexus 新版（Next.js App Router）的模组列表完全由 GraphQL 驱动，
接口 `POST https://api.nexusmods.com/v2/graphql`（`access-control-allow-origin: https://www.nexusmods.com`）
在**页面同源上下文里可直接调用**，带 cookie 也不需要 Personal API Key。
所以脚本可以自绘列表、自己控制分页与筛选，不必和站点的 React 抢 DOM。

---

## 二、站点机制实测

### 2.1 列表页的数据来源

`https://www.nexusmods.com/games/<domain>/mods` 加载时发一条 GraphQL：

```graphql
query ModsListing($count: Int = 0, $facets: ModsFacet, $filter: ModsFilter,
                  $offset: Int, $postFilter: ModsFilter, $sort: [ModsSort!]) {
  mods(count: $count, facets: $facets, filter: $filter, offset: $offset,
       postFilter: $postFilter, sort: $sort, viewUserBlockedContent: false) {
    facetsData
    nodes { ...ModTileFragment }
    totalCount
  }
}
```

站点默认变量：`count: 20, offset: 0, sort: {createdAt: {direction: "DESC"}}`。
搜索页 `/search?keyword=xxx` 用**同一个操作**，差别是：

```json
"filter": {
  "adultContent": [{"op":"EQUALS","value":false}],
  "name": [{"op":"WILDCARD","value":"armor"}],   // 关键词
  "op": "AND",
  "status": [{"op":"EQUALS","value":"published"}]
}
```
（列表页不传 `status`，且带 `gameDomainName`；搜索页跨游戏，不带。）

### 2.2 每页条数：服务端硬上限 80

用 XHR 绕开自己的 fetch 补丁做干净测量（第一次测量被自己的拦截补丁污染，
`count=20` 全部返回 80，见 §六）：

| 请求 count | 1 | 2 | 5 | 10 | 20 | 40 | 60 | 80 | 81 | 120 | 200 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 实际返回 | 1 | 2 | 5 | 10 | 20 | 40 | 60 | 80 | **80** | **80** | **80** |

`offset` 连续可用（offset=0/20/40/80 返回首条 modId 197986/197958/197922/197868，无重叠无空洞）。

**站点 UI 把 40/60/80 锁在 Premium 后面**：

```
[aria-label="Mods per page"] 按钮 → [20 Items] [40 Items] [60 Items] [80 Items]
```
其中 40/60/80 三项带 `cursor-not-allowed opacity-40`（disabled），
listbox 文案是 "View more results for mods, collections and media with premium."。

而 GraphQL 接口本身**不做 Premium 校验**：未登录状态下直接 `count=80` 依然返回 80 条。
本脚本默认 80 条/页，属于绕过这项 UI 门控；是否接受这一点请自行判断，
改成 20/40 只需在工具条切一下（脚本已同时提供 20/40/60/80 四档）。

### 2.3 可用筛选/排序能力（schema 内省）

`__type(name:"Query")` 返回 63 个字段，与列表相关的关键部分：

- `mods(facets, filter, postFilter, sort, offset, count)` —— 主列表
- `mod(modId, gameId)`、`modFiles`、`modsByUid`、`collectionsV2`、`media`、`games`
- `tags(gameId, categoryId)`、`categories(gameId, global)`、`legacyTags`
- `searchComments`、`users`、`uploads`、`news`、`preferences` 等

**ModsFacet**（聚合维度）：`gameDomainName, gameName, gameId, adult, languageName, status, categoryName, tag`

**ModsFilter**（精确过滤，27 个字段）：
`filter, op, name, nameStemmed, modId, id, gameId, gameDomainName, createdAt, updatedAt,
hasUpdated, uploaderId, adultContent, fileSize, downloads, endorsements, tag, description,
author, uploader, supportsVortex, languageName, categoryName, status, gameName, primaryImage,
directDownloadEnabled`

**ModsSort**（9 种，与站点下拉完全一致）：
`relevance, name, downloads, uniqueDownloads, endorsements, random, createdAt, updatedAt, size, lastComment`

**算子**：
- 数值：`EQUALS, NOT_EQUALS, GT, GTE, LT, LTE`
- 名称：`EQUALS, NOT_EQUALS, WILDCARD`
- 逻辑：`AND, OR`
- 排序方向：`ASC, DESC`

**站点 UI 没有暴露的**：`createdAt/updatedAt` 日期区间、`hasUpdated`（只看有更新的）、
`uploaderId`、`supportsVortex`、`directDownloadEnabled`、`primaryImage`、
`nameStemmed`（分词检索，实测 `nameStemmed=armor` → 6,265 条）。

### 2.4 中文相关的数据维度

`facetsData` 会同时返回 tag / languageName / categoryName 的**带计数聚合**（SSE 实测）：

| 维度 | 值 |
| --- | --- |
| `tag.Translation` | 37,915 |
| `tag.Chinese` | 6,630 |
| `languageName` | English 63,692 / **Simplified Chinese 7,523** / Spanish (Spain) 5,035 / Russian 4,782 / German 4,217 / French 3,855 / … / Traditional Chinese 13 / Arabic 6 |

⚠️ **坑点**：语言维度的值是 `Simplified Chinese`，**不是 `Chinese`**。
实测 `languageName: ["Chinese"]` 返回 **0 条**，必须写全称。

组合筛选实测：

| 条件 | 结果数 |
| --- | --- |
| `languageName=Simplified Chinese` | 7,523（与聚合计数一致） |
| `tag=Chinese` | 6,630 |
| `languageName=Simplified Chinese` + `tag=Translation` | **7,369** |

站点 URL 参数与 GraphQL 变量的映射（实测）：

| URL 参数 | → GraphQL |
| --- | --- |
| `?categoryName=Animation` | `facets.categoryName: ["Animation"]` |
| `?tags_yes[]=1428&tag=Translation` | `facets.tag: ["Translation"]` |
| `?languageName=Simplified Chinese` | `facets.languageName: ["Simplified Chinese"]` |
| `?page=3` | `offset: (page-1) × 站点自己的 count` |

### 2.5 「官方翻译」不存在

`__type(name:"Mod")` 的 37 个字段里**没有任何 translation 字段**；
schema 里也没有任何 `*Translat*` / `*Language*` 类型的 Query。
模组页描述区也没有语言切换器。

Nexus 的「翻译」实际上是社区机制：给 mod 打 `Translation` 标签 + 作者上传的翻译补丁，
再加上 `languageName` 聚合维度。**所以「中文翻译」这个需求在 N 网上只能是两件事**：

1. 把**界面**翻译成中文（站点主界面完全没有 i18n，只有 Cookie 弹窗是本地化的）
2. 帮用户**找到**中文内容（标签 / 语言维度筛选 + 名称后缀识别）

模组描述正文的机器翻译需要外部翻译 API，v1.1.0 已用**用户自备的 AI Key**实现（见 §3.4），不把 Key 写进脚本。

### 2.6 游戏名只有英文，以及「中英文别名」的真实边界

`games(count, filter)` 返回的 `name / domainName` **只有英文**；`GamesSearchFilter` 也只有 `name` 一个字段。
实测中文输入 `剑星` 在 Nexus 游戏搜索里返回 0 条，这就是「知道中文名却找不到 mod」的根因。

关于「脚本库已有的中英文别名功能」：SGLV 的别名数据是 **appid → 中文名**（小黑盒/Steam 详情），
方向与需求相反，而且必须先有 appid。所以它不能直接回答「剑星 → Stellar Blade」。
本次采用的链路是：

```
中文输入
  ├─ 命中本地别名表（57 条热门模组游戏，58 个域名全部实测存在）
  └─ 否则 Steam 国区搜索（l=schinese&cc=CN，中文可搜）取 appid
       → appdetails&l=english 取英文名
       → 去商标符号 / 去版本后缀，逐级收缩名称
       → Nexus games(name: WILDCARD) → domainName
       → /games/<domain>/mods
```

实测跑通的样例：剑星→stellarblade、黑神话：悟空→blackmythwukong、艾尔登法环→eldenring、
赛博朋克2077→cyberpunk2077、只狼→sekiro、怪物猎人：荒野→monsterhunterwilds。
Steam 搜不到的口语名（上古卷轴5、辐射4、最终幻想7）由本地别名表兜底。

### 2.7 模组描述可以公开读取

`mod(modId, gameId)` 返回 `description`（BBCode），**无需登录、无需 API Key**；
`modId/gameId` 变量类型是 `ID!`（不是 `Int!`，写错会报 `variableMismatch`）。
`game(domainName)` 可直接把 URL 里的域名换成 `gameId`。
因此 AI 翻译/分析不必爬取受 Cloudflare 保护的模组详情页 DOM，数据链路更稳。

---

## 三、脚本实现了什么

`nexusmods-enhancer.user.js`，`@match https://www.nexusmods.com/*`，Tampermonkey / Violentmonkey 通用。

### 3.1 增强视图（默认开启）

在原生列表**上方**插入自己的工具条 + 自绘网格，原生列表隐藏：

- **每页条数** 20 / 40 / 60 / 80（默认 80）
- **两种加载模式**（v1.6.0）：`滚动加载`（滚动到底自动续一页）/ `翻页`（整块替换，可跳页）
- **排序**：9 种，与站点一致（默认发布日期，可切下载量 / 点赞数 / 最近更新 / 文件大小 …）
- **快捷筛选**：简中 / 繁中 / 翻译 / 热门（下载 ≥ 1000）
- **区间筛选**：下载量 ≥ / 点赞数 ≥ / 文件大小 ≤ MB
- **关键词**：模组名（`WILDCARD`）与描述（`MATCHES`）取并集，再与其它筛选条件叠加
- **状态过滤**（v1.6.0）：`全部 / 我下载过 / 有更新 / 已点赞`，作用在**已加载**的卡片上
- **状态栏**：实时显示总条数与已加载条数（翻页模式另显示「第 X / Y 页」）

卡片样式直接**克隆站点原生卡片 DOM** 再填字段，所以外观与原生完全一致，
不用猜站点的 Tailwind 类名（站点的 CSS 是跨域样式表，`cssRules` 读不到，无法内省）。

### 3.1.1 翻页模式（v1.6.0）

| 项 | 说明 |
| --- | --- |
| 切换 | 工具条「加载」下拉、浮动坞快捷面板、脚本菜单三处都能切 |
| 页码算法 | `offset = (页码 - 1) × 每页条数`，与滚动模式共用同一套筛选条件 |
| 翻页条 | `« 首页 / ‹ 上一页 / 第 X 页 / 下一页 › / 末页 »` + 数字输入框回车跳页 |
| 与滚动的关系 | 切到翻页模式**不再挂**滚动观察器（否则滚到底会偷偷追加下一页，页码就乱了） |
| 边界 | 每页条数仍受服务端硬上限 80 约束；页码越界会自动退回最后一页 |

### 3.1.2 已下载 / 有更新 / 已点赞（v1.6.0）

原生卡片上那几个「已下载」「有更新」图标不是画出来的，是站点 GraphQL 里的
`viewer*` 字段渲染的。v1.6.0 把这组字段加进了增强视图自己的查询：

```graphql
viewerDownloaded        # DateTime  你下载过这个 mod 的时间（没下过是 null）
viewerUpdateAvailable  # Boolean  你下过之后作者又出了新版本
viewerEndorsed         # Boolean  你点过赞
viewerTracked          # Boolean  你追踪了
```

这正是站点自己的 `ModTileFragment` 用的字段（用 sctl 抓站点自己的 GraphQL 请求体核对过），
所以**增强视图与原生视图显示的是同一份数据**，不是脚本自己另算的。

| 能力 | 说明 |
| --- | --- |
| 徽章 | 卡片标题旁标 `有更新 / 已下载 / 已点赞 / 已追踪`；鼠标悬停显示下载日期 |
| 过滤 | 「状态」下拉选 `我下载过 / 有更新 / 已点赞`，只保留命中的卡片，并报「已加载 N 条中匹配 M 个」 |
| 本页可更新 | 增强视图顶部列出本页 `viewerUpdateAvailable=true` 的模组，带直达链接 |
| 未登录提示 | 接口返回的 `viewer*` 全是 `null` 时，工具条会提示「未登录 Nexus，标记拿不到」 |

⚠️ **口径提醒**：站点没有「只看下载过」这类服务端过滤器（`ModsFilter` 里没有 viewer 字段），
所以状态过滤是**对已加载卡片做的客户端过滤**——计数里写的是「已加载 N 条中匹配 M 个」，
不是「全站共 M 个」。翻页/滚动加载更多，覆盖面才会变大。

### 3.1.3 我的下载清单（v1.6.0）

**先说结论：新版 Nexus 站点没有下载历史页面，脚本也没法凭空造一个。**

实测（2026-12-20，真实浏览器）：

- 旧的下载历史页 `https://www.nexusmods.com/users/myaccount?tab=downloads`
  现在 **302 跳到 `/settings/preferences`**；
- 账户区只剩 `Preferences / Content blocking / Profile / Donations / API Keys / 通知 / Emails / Moderation`，
  没有下载历史；
- GraphQL 的 `Query` 里 63 个字段没有任何「我的下载」类查询，`User` 类型也没有已下载模组列表；
- 个人主页只有 `About Me / Mods / Collections / Media` 四个页签。

所以 v1.6.0 的「我的下载」是**本机记录**，面板里写明了口径，不冒充站点全量历史：

| 来源 | 说明 |
| --- | --- |
| 浏览时收集 | 每加载一批模组，把带 `viewerDownloaded` 的那些记进 GM 存储（跨游戏累积） |
| 脚本下载 | 用脚本下载过的文件，也会记下对应 mod |

面板里可以按「有更新」优先排序、一键跳到「只看下载过的」过滤、随时清空记录。

> v1.3.0 的「下载历史页自动标出有更新的模组」依赖旧版 `table.datatable`，
> 新版站点已经没有这一页，那段代码在新站点上不会命中（不会报错，只是不生效）。

### 3.2 中文相关

- **界面中文化**：约 150 条词表，覆盖导航、筛选面板、排序、分页、页脚、搜索框占位符；
  另含 Nexus 全站统一的 47 个模组分类名与 22 种语言名。
  只做「整段文本完全匹配」替换，不会误伤句子里的单词。
- **语言徽章**：卡片标题旁标注 `简中 / 繁中 / 中文 / 翻译`。
  增强视图里用接口返回的 `tags` 判断（数据驱动）；原生视图里只能靠名称后缀
  （社区惯例 `-CHS` / `-CHT`）判断——因为逐个 mod 查标签代价太大。
- **筛选行可点**：站点把 `<label for>` 指向 `<span role=checkbox>`（不是可标签化控件），
  浏览器不会把点击转发过去，**点分类/语言文字没反应、只能点小方框**。
  脚本把文字点击转发给方框，顺手修掉这个体验坑。

### 3.3 右下角统一浮动坞（v1.2.2 / v1.3.2 / v1.3.3）

右下角常驻一个**统一浮动坞**（v1.3.3 起把原先的「浮动胶囊」和「AI / 下载按钮坞」合并进同一个容器），
所有页面都有，不依赖增强视图面板：

```
        ┌────────────────────────────────┐
        │  弹出面板（AI / 下载 / 快捷操作）  │   ← 绝对定位在坞的上方
        └────────────────────────────────┘
   [✦ AI] [⬇ 下载] [⚙ 配置]                       ← 第一行（详情页 / 合集页）
               [● 增强视图 ▾]                    ← 第二行（所有页面）
```

**第一行**（仅模组详情页 / 合集页）：

| 按钮 | 行为 |
| --- | --- |
| ✦ AI | 弹出浮层：AI 翻译描述 / AI 分析模组（合集页无此项） |
| ⬇ 下载 | 弹出浮层：文件列表 + 一键下载直链（合集页为「⬇ 合集下载」批量下载，带进度 / 暂停 / 断点） |
| ⚙ 配置 | 打开 AI 接口配置弹窗（API 地址 / Key / 模型，Key 只存本机 `GM` 存储） |

**第二行**（所有页面都有）：视图状态胶囊，左侧圆点标示当前视图（绿=增强，琥珀=原生），右侧文字 + ▾，
点击向上弹出快捷操作面板：

| 页面 | 快捷操作面板内容 |
| --- | --- |
| 列表 / 搜索页 | 视图切换 · 每页条数 20/40/60/80 · 快捷筛选 简中/繁中/翻译/热门 · 排序 + 升/降序 · AI 解读本页 · AI 配置 |
| 模组详情页 | 视图切换 · AI 配置（AI 翻译 / 下载入口已上移到第一行按钮，不再重复） |
| 合集页 | 视图切换 · AI 配置（批量下载入口同上移） |
| 其它页 | 视图切换 · AI 配置 |

v1.3.3 的结构性改动（解决「悬浮菜单互相遮挡 + 下载按钮点了没反应」）：

| 问题 | 根因 | 处理 |
| --- | --- | --- |
| 两个浮层互相遮挡 | 胶囊 `#nme-capsule` 与按钮坞 `#nme-fab` 是两个独立的 `position:fixed` 容器，靠 `bottom` 数值错开 | 合并成唯一容器 `#nme-dock`：按钮在流内排布，弹出面板绝对定位在坞上方，**结构上不可能重叠** |
| **下载按钮点了没反应** | 收起态的快捷面板只是 `opacity:0`，**仍然占着 320×188 的布局空间**；于是胶囊这个「透明大盒子」盖在按钮坞上方，`elementFromPoint` 命中的是 `#nme-capsule` 而不是按钮，点击被整个吃掉 | 面板改为绝对定位（不占布局空间）；浮动坞本身 `pointer-events:none`，只有真正的按钮可点 |
| 两个面板同时展开叠在一起 | 两套独立的状态与 z-index | 面板互斥：打开 AI / 下载面板时收起快捷面板，反之亦然 |

其余既有行为保持不变：

- 快捷操作面板里的改动与顶部工具条、脚本管理器菜单**双向同步**（激活态/勾选实时一致）；
- 切到原生视图时，工具条与自绘网格隐藏，浮动坞仍在，避免用户找不到入口；
- 每次切换在**左下角**弹出提示，说明当前模式与生效范围（例如「已切回原生视图：站点默认 20 条/页，增强工具条已隐藏」）；
- 脚本管理器菜单里的条目**带当前状态**：`视图：增强视图（点击切到原生）`、`每页条数：80 ✓`、`界面中文化：开 ✓`、`语言徽章：开 ✓`、`下载等待页自动跳过：开 ✓`；
- 菜单支持 `GM_unregisterMenuCommand` 时会在每次变更后刷新标签；不支持时退化为只注册一次，避免菜单重复堆叠；
- 在模组详情页等无列表的页面切换视图，会提示「视图设置已保存，回到列表或搜索页后生效」。

> v1.3.2 时 AI 条 / 下载条还插在页面正文顶部（模组头图上方），浅色文字叠在风景图上几乎看不清、
> 还会把首屏版面顶乱；v1.3.3 起这两个面板只存在于浮动坞的浮层里，页面正文不再插入任何东西。

### 3.4 中文找游戏（v1.1.0）

工具条新增第三行：

```
中文找游戏 [ 输入 剑星 / 上古卷轴5，回车查找 ] [查找游戏]   [AI 解读本页] [AI 配置]
```

- 输入中文 → 先查本地别名表（57 条热门模组游戏，58 个 `domainName` 全部用 `game(domainName)` 实测存在）；
- 未命中再走 Steam 国区搜索（`l=schinese&cc=CN`）拿 appid，`appdetails&l=english` 取英文名，
  去掉 `™/®` 与 `- GOTY Edition` 等后缀后逐级收缩，再查 Nexus `games(name: WILDCARD)`；
- 结果以卡片列出「英文名 + 域名 + 模组数量 + 来源」，点一下直接进 `/games/<domain>/mods`；
- 结果缓存 7 天（`GM` 存储），中文→游戏解析只跑一次；
- 关键词框里输入中文时，会提示「中文关键词在 N 网搜不到，改用中文找游戏」。

### 3.5 AI 翻译与 AI 分析（v1.1.0）

**模组详情页**（`/games/<domain>/mods/<id>` 或旧版 `/<domain>/mods/<id>`）顶部插入「N网 AI」卡片：

| 按钮 | 行为 |
| --- | --- |
| AI 翻译描述 | 用 `game(domainName)` + `mod(modId, gameId)` 拉取 BBCode 描述 → `bbcodeToText` 清洗 → 翻译成简体中文，保留段落/列表/路径，专有名词保留英文 |
| AI 分析模组 | 同一条数据链路，让 AI 输出结构化 JSON：一句话 / 主要功能 / 安装步骤 / 前置依赖 / 冲突注意 / 适合人群 / 风险等级 |
| AI 配置 | 填 API 地址、Key、模型，带「测试」按钮；Key 只存本机 `GM` 存储 |

**列表页**新增「AI 解读本页」：把当前已加载（最多 60 个）模组的 `id | 名称 | 简介 | 下载 | 点赞 | 分类`
一次性交给 AI，输出按用途分组的 5–8 个推荐，链接直达模组页。

共同细节：

- 兼容 OpenAI / DeepSeek 的 `/chat/completions`；默认 `https://api.deepseek.com/v1/chat/completions` + `deepseek-chat`；
- 结果按 `domain + modId` 缓存（滚动最多 40 条），重复点击不再计费；
- 描述超过 12,000 字符会截断，状态栏会提示；
- AI 请求走 `GM_xmlhttpRequest`（不受 CORS 限制），只发送模组文本，**不发送 Nexus Cookie**；
  脚本已声明 `@connect *`，自定义 OpenAI 兼容端点无需再改脚本头；
- 未配置 Key 时按钮会直接弹出配置框，不会静默失败。

### 3.6 下载增强（v1.2.0 / v1.2.1）

参考 Greasy Fork 上三个下载脚本的机制后重写，不依赖它们的代码，也不引入 jQuery：

| 能力 | 位置 | 做法 |
| --- | --- | --- |
| 文件列表 + 一键下载 | 模组详情页 `#nme-dl-bar` | `modFiles(modId, gameId)` 取文件 → 每个文件一个按钮 → `GenerateDownloadUrl` 换直链 → `a[download]` 触发下载 |
| 跳过下载等待页 | 全站 | 仅在 `DownloadPopUp` 或带 `file_id + nmm=1` 的等待页生效，读到 `data-download-url` 立即跳转；可在 Tampermonkey 菜单关闭 |
| 合集批量下载 | 合集页 `#nme-dl-bar` | `collectionRevision(slug)` 取 modFiles → 开始前 `confirm` → 逐个下载，带进度条、暂停/继续/停止、间隔设置 |
| 「直链」徽章（v1.2.1） | 列表/搜索页卡片 | `directDownloadEnabled` 为真的模组在标题旁标注「直链」 |
| 错误分类 + 重试（v1.2.1） | 所有下载入口 | `AUTH / FORBIDDEN / RATE_LIMIT / CLOUDFLARE` 立即停队列并给明确提示；`NETWORK` 自动重试一次；其余计入「连续 3 个失败」 |

批量下载的安全阀：

- 默认间隔 5 秒（可改 1–60 秒）；
- 同一 `fileId` 30 秒内不重复触发（手动点击与批量队列共用同一冷却，避免重复扣下载次数）；
- 连续 150 个后强制冷却 5 分钟；
- 已下载的 `fileId` 写入 `nme.dlhistory`（按 `domain/合集slug` 分组），中途停止后下次自动跳过；
- 遇到「未登录 / Cloudflare 校验 / 临时限制下载」直接停止队列，连续 3 个失败也会停，不再硬刚；
- 首次下载多个文件时浏览器会弹「允许下载多个文件」，需要手动允许。

取直链的两条路径：

```
POST /Core/Libs/Common/Managers/Downloads?GenerateDownloadUrl  (fid, game_id)
  └─ 失败/未登录 → GET /<domain>/mods/<id>?tab=files&file_id=<fid>&nmm=1
       └─ const downloadUrl=... / #slowDownloadButton[data-download-url] / nxm://
```

> 说明：`GenerateDownloadUrl` 是站点自己页面在用的同源接口，脚本只做「把用户的一次点击
> 变成一次直链下载」，没有后台轮询，也没有破解 Premium 加速。

### 3.6.1 归档下载：按「游戏名/Mod 名」落盘（v1.4.0）

v1.4.0 并入二开版（EIGHTfs 的「下载增强版」1.6.4）的实现，脚本名与 namespace 不变，可直接覆盖升级。

| 能力 | 做法 | 边界 |
| --- | --- | --- |
| 归档目录 | `<游戏名>/<Mod 名>/<文件名>`；游戏名取面包屑 `/games/<domain>` 那一段，取不到只留 Mod 名（不造 `unknown-game` 占位） | 目录名清洗掉 Windows 非法字符与首尾点/空格，超长截到 80 字符 |
| 通道 A：File System Access | 用户点「选择保存目录」授权一次，脚本自己 `getDirectoryHandle` 建目录、`createWritable` 流式写盘 | **唯一保证建目录的通道**；浏览器重启后授权退回 prompt，面板会提示重新授权；浏览器不支持时按钮隐藏 |
| 通道 B：GM_download | `name` 带相对路径，交给管理器与浏览器下载 API | 建不建子目录取决于管理器；**Violentmonkey 的实现是 fetch+blob，整个 mod 进内存，脚本会直接禁用这条通道**（自动退回 `a[download]`） |
| 断点续传 | 先写 OPFS 的 `.part`（Worker + `createSyncAccessHandle`，每累计 4MB `flush`），下完再流式复制到目标目录；断点记录存 GM 存储（2 秒节流） | 只在文件系统通道生效；依赖 `Range` / `Content-Range`；切后台会主动 abort，回前台自动续 |
| 断点失效判定 | 记录里存 `url` + `etag` + `total`：URL 变了、ETag 变了、服务器续传起点不符、OPFS 临时文件被清理，都从头下 | CDN 不返回 ETag 时靠 URL 与总大小兜底 |
| 落盘定名 | `Content-Disposition` → 重定向后的最终 URL 末段 → 页面 `data-download-url` → 提示名；都没有扩展名时补 `.zip` | Nexus 的 `file.name` 常无扩展名，直接当文件名会存成双击打不开的文件 |
| 已下载标记 | 页面信号（`li.stat-downloaded` / `icon title`）+ 本机记录（`fileId → {时间戳, started/completed}`）+ mod 级 `viewerDownloaded` | 只有 `completed` 才显示「已下载」；点了但没确认完成的显示「已加入下载」，不再把「发起了下载」当「下完了」 |
| 预览图 | 面板独立「下载图片」按钮，只认图库 `li.thumb[data-src]` 原图，显式排除 `/thumbnails/` 缩略图 | 图片单独下，不随压缩包一起请求（否则一次点击弹十几个下载） |

建议先跑一次「设置 → 建目录自测」：把一张测试图写到 `<保存目录>/NME自测/self-test.png`，5 秒就能确认当前环境到底建不建目录，
不用等几百 MB 下完才发现文件全落在下载根目录。

### 3.7 下载历史更新检查（v1.3.0）

在 `https://www.nexusmods.com/users/myaccount?tab=downloads`（下载历史页）自动检查哪些模组在你下载之后又更新了：

| 元素 | 行为 |
| --- | --- |
| 表格上方 `#nme-hist-bar` | 显示「共 N 条 · M 个有更新 · 检查时间」，提供「只看有更新」「重新检查」 |
| 有更新的行 | 橙色底 + 左侧色条 + 首列「有更新」徽章 |
| 判定规则 | 该模组的 *Updated* 时间晚于你的 *Last Downloaded* 时间 |
| 列识别 | 先按 `thead th` 文本匹配（`Downloaded` / `Updated`，含中文表头），取不到再退回旧站惯例（第 2 列 / 第 5 列） |
| 日期解析 | 优先 `data-sort` / `data-date` 时间戳，其次解析单元格文本 |
| 触发方式 | 表格渲染后扫描一次；表格 DOM 变化（翻页/重绘）300ms 防抖后重扫；**没有轮询** |

#### 与第三方「Nexus Mods 下载历史更新检查」脚本的冲突分析

第三方脚本（Greasy Fork 574034，约 2.3 KB）的做法：

1. 只匹配 `*/users/myaccount*`；
2. `setInterval(checkUpdates, 1500)` 每 1.5 秒全表扫描一次；
3. 固定取 `cells[1]`（最后下载）与 `cells[4]`（更新时间）比较；
4. 直接写 `cell.style.backgroundColor` 与 `cell.style.borderLeft` 内联样式。

本脚本的对应处理：

| 冲突点 | 处理 |
| --- | --- |
| 内联样式优先级高于类样式 | 高亮写成 `tr.nme-hist-row > td{background:…!important}`，不会被它的内联样式擦掉 |
| 它每 1.5 秒清空/重写样式 | 我们不轮询，只在 DOM 变化后重扫，不跟它抢写 |
| 它按列索引读取文本 | 我们不读写第 2/5 列文本，徽章只插到首列末尾，不破坏它的日期解析 |
| 两条左边框叠加 | 检测到首列已有内联 `border-left` 时，本脚本改用纯背景高亮 |
| ID / 类名冲突 | 全部使用 `nme-` 前缀，与它的 `table.datatable` 无交集 |

结论：两个脚本可以同时安装且不会互相破坏；本脚本额外提供汇总计数、「只看有更新」与「重新检查」。装了本脚本后，第三方脚本只剩重复的橙色底，可以卸载。

### 3.8 React 水合兼容（v1.3.2）

站点新版（Next.js App Router）是**服务端渲染 + 客户端水合**。脚本原来在 `document-start` + `DOMContentLoaded`
就把服务端渲染出来的英文文本改写成中文，水合时 React 发现「服务端文本」和「客户端预期文本」不一致，
抛出 `Minified React error #418`（hydration mismatch），并把整棵树改成客户端重渲染——**中文被冲掉**。

v1.3.2 的处理：

| 机制 | 说明 |
| --- | --- |
| 延后动手 | 检测到 React 站点（`window.__NEXT_DATA__` / `window.__next_f` / `window.next` / `#__next,#root,[data-reactroot]`）时，**等水合提交完成后再挂载 UI 与做中文化**；非 React 站点保持原行为 |
| 逐节点门控 | React 水合后会在宿主元素上挂 `__reactFiber$` / `__reactProps$`、在容器上挂 `__reactContainer$`。`translateTree()` 的 TreeWalker 只改写**已被 React 接管**的节点文本，水合中的节点一律跳过 |
| 持续扫描 | MutationObserver 发现新内容后，若水合尚未完成就只探测、不改写；水合完成后（另有 150ms × 80 次的探测定时器兜底）再统一扫一遍 |

效果：控制台不再出现 #418，中文化照样生效（实测见 §四）。

> 诚实说明：`#418` 是**本脚本引起**的（干净浏览器访问同一页面不会复现），已修复；
> 而用户最初看到的 `wrap.js` 触发 `script-src` CSP 违规（`blob:` 被拦截）、
> `manifest.json` 403、playwire config 403、Confiant / GPT 广告、preload 警告，
> 均来自站点与广告 / 第三方侧，**不属于本脚本的缺陷**，也没有出现在干净浏览器基线里。

---

## 四、实测验证

全部在真实 Chrome + 生产站点上执行，脚本以 `document-start` 注入、
`GM_*` 用垫片模拟 Tampermonkey。

| 验证项 | 结果 |
| --- | --- |
| 列表页增强视图 | 80 张卡片 / 总数 123,661 ✅ |
| 搜索页增强视图 | 关键词 `armor` 自动回填；名称+描述并集 95,243 条（接口实测，v1.3.1）/ 80 张卡片 ✅ |
| 无限滚动 | 80 → 240 条（3 页）✅ |
| 按下载量排序 | 首条 `JaySerpa's Small Mods…` 43,111,447，与接口原始值一致 ✅ |
| 区间筛选 下载量 ≥ 500,000 | 总数 5,885 ✅ |
| 快捷筛选「简中」 | 7,523 条，首条为 `-CHS` 模组 ✅ |
| 快捷筛选「简中」+ 区间 | 3 条（交集正确）✅ |
| 每页切 20 | 20 张卡片 / 总数不变 ✅ |
| 视图切换 | 原生列表恢复显示、工具条收起、悬浮按钮仍在 ✅ |
| 中文化后点击「简体中文」文字 | `?languageName=Simplified+Chinese`，7,523 条 ✅ |
| 中文化后点击「动画」文字 | `?categoryName=Animation`，2,413 条 ✅ |
| 脚本自身 JS 异常 | 0 ✅ |
| React #418（hydration mismatch） | v1.3.2 起查明**由本脚本引起**（水合竞态）并已修复，见 §3.8 —— 早期表格里「与脚本无关」的判断是错的 |

v1.1.0 新增能力的接口链路验证（Node 直连生产接口，2026-11-04）：

| 验证项 | 结果 |
| --- | --- |
| `game(domainName)` | `stellarblade` → gameId 7804 / 3,173 个模组 ✅ |
| `mod(modId, gameId)` 描述 | modId 1 + gameId 7804 返回 BBCode 描述与全部元数据 ✅ |
| 中文→英文→域名（Steam 链路） | 剑星→stellarblade、黑神话：悟空→blackmythwukong、艾尔登法环→eldenring、赛博朋克2077→cyberpunk2077、只狼→sekiro、霍格沃茨之遗→hogwartslegacy、龙之信条2、博德之门3、巫师3、影之刃零→phantombladezero ✅ |
| 本地别名兜底 | 上古卷轴5、辐射4、最终幻想7、怪物猎人：荒野、影之刃零等 Steam 搜不到/易混的名字直接命中（58 个域名全部 `game(domainName)` 校验通过）✅ |
| Steam 搜索解析 | 国区 HTML 的 `data-ds-appid` + `<span class="title">` 稳定解析；`appdetails&l=english` 可取英文名 ✅ |
| 语法检查 | `node --check` 通过 ✅ |

v1.2.0 / v1.2.1 下载增强的验证（Node 直连 + 本地单元测试，2026-11-04）：

| 验证项 | 结果 |
| --- | --- |
| `modFiles(modId, gameId)` | stellarblade modId 1 返回全部文件（fileId/name/version/sizeInBytes/category）✅ |
| `collectionRevision(slug, domainName)` | `rqhcxy` + `skyrimspecialedition` 返回 modCount / totalSize / modFiles ✅ |
| 直链提取兜底 | `slowDownloadButton[data-download-url]`、`const downloadUrl=...`、`nxm://` 三种 HTML 变体均能解析并解码 `&amp;` / `\/` ✅ |
| 合集 URL 识别 | `/games/<domain>/collections/<slug>` 与旧版 `/<domain>/collections/<slug>` 两种都识别为 collection 模式 ✅ |
| 下载历史页（v1.3.0） | ⚠️ **2026-12-20 复核：该页在新版站点已下线**（`/users/myaccount?tab=downloads` 302 到 `/settings/preferences`），这段代码在新站点上不会命中 |
| `directDownloadEnabled`（v1.2.1） | 匿名 `mods` 查询直接返回该布尔字段，无需登录 ✅ |
| 文件名兜底（v1.2.1） | 文件名无扩展名时不写 `download` 属性，交给 `Content-Disposition` 决定 ✅ |
| 语法检查 | `node --check` 通过 ✅ |

> 说明：`GenerateDownloadUrl` 需要登录态与同源 cookie，Node 端无法匿名验证；
> 该调用方式取自三个参考脚本的现行实现（脚本本身仍在 Greasy Fork 维护），
> 且失败时会自动回退到文件页 HTML 解析，两条路径都不会卡死。

> 诚实说明：v1.1.0 的 AI 面板与中文找游戏 UI 未做真实浏览器端到端回归（本地 Playwright 模块不可用）。
> 已用 Node `vm` 对关键纯函数与请求链路做单元测试：别名匹配、英文名收缩、BBCode 清洗、
> AI JSON 解析与 HTML 转义、`resolveGame` 的别名/Steam/英文三条路径、`callAi`、`fetchModDetail` 均通过；
> 同时用真实接口验证了 `game` / `mod` 查询与 Steam 中文搜索。若站点 DOM 变化，AI 工具条可能挂载失败，
> 但不影响原有增强视图，可从 Tampermonkey 菜单「AI 接口配置」排查。

v1.6.0 的验证（2026-12-20。真实 Chrome + 生产站点，sctl 抓包 + 接口直连）：

| 验证项 | 结果 |
| --- | --- |
| 站点自己的 GraphQL 查询 | 用 sctl 抓站点请求体：用的是 `ModTileFragment`，字段含 `viewerDownloaded / viewerUpdateAvailable / viewerEndorsed / viewerTracked` ✅ |
| 脚本查询与站点一致 | 同一端点 `api.nexusmods.com/v2/graphql`、同 `credentials: include`，请求头逐项对比无差异（cookie / origin / operationname 都一致）✅ |
| 接口认得出登录态 | 登录后 `preferences.id` = `gid://api/MemberPreferences/257909353`；匿名请求同字段返回 `UNAUTHORIZED` ✅（说明 viewer 字段确实会按当前用户返回） |
| 账号统计 | `uniqueModDownloads=0 / endorsementsGiven=0` → 该调试账号没有任何下载/点赞记录，所以 viewer 字段全为 `null`，**没有正样本可展示** ⚠️ |
| `viewer*` 字段语义 | `viewerDownloaded` 是 DateTime（下载时间），`viewerUpdateAvailable`/`viewerEndorsed`/`viewerTracked` 是布尔；匿名时全 `null`/`false` ✅ |
| 服务端没有「只看下载过」的过滤器 | 内省 `ModsFilter` 27 个字段，无任何 viewer 字段；`hasUpdated` 是「模组自身有更新」不是「你下的那版有更新」（实测 63,512 / 127,407 条，与 viewer 无关）✅ |
| 站点已无下载历史页 | `/users/myaccount?tab=downloads` → 302 到 `/settings/preferences`；账户区 8 个页签里没有下载历史；GraphQL 63 个 Query 字段也没有 ✅ |
| 翻页数学 | `offset=(页-1)×每页条数`；`calcTotalPages(127407, 80)=1593`、`(127407,20)=6371` ✅（单元测试钉死） |
| 变异自检 | 10 项人为改坏（删 viewer 字段、offset 恒 0、页数取整、登录态恒真、忽略接口标记、去掉徽章、时间解析、谎报有更新、砍掉过滤档位）全部被门禁拦住 ✅ |
| 门禁 | `node nexusmods-enhancer/test/run-tests.mjs` → 30 项纯函数 + 10 项变异自检全绿 ✅ |

v1.3.2 / v1.3.3 的验证（2026-11-07。本地 React 19.3.1 SSR 水合复现台 + 真实站点干净浏览器基线 + 真实脚本 mock 回归）：

| 验证项 | 结果 |
| --- | --- |
| React #418 复现（修复前） | 本地 SSR 水合台精确复现 `Hydration failed because the server rendered text didn't match the client`，diff `+ Nexus Mods / - N 网`，栈含 `throwOnHydrationMismatch` → `prepareToHydrateHostInstance` → `completeWork` ✅ |
| 对照组（先水合后改文本） | 同一天地页同一脚本，控制台**无 #418** → 证明「改写文本先于水合」就是触发条件 ✅ |
| 干净浏览器基线（真实站点，不装本脚本） | 只有 403（页面本体 / favicon），**无 #418、无 wrap.js** → 这两个错误必须脚本参与才出现 ✅ |
| `wrap.js` CSP 违规归因 | 全量搜索 Chrome Canary 用户目录、全部已装扩展（含 Tampermonkey 6.52 / ScriptCat 1.5 / RSSHub Radar / React DevTools）、`chrome.dll`、`resources.pak`、uBlock 规则库，`wrap.js` 字面量**零命中**；本脚本源码 `createObjectURL\|blob:\|new Worker\|importScripts` **零命中** → 非本脚本 ✅ |
| 修复后（真实脚本 + 生产版 React 19.3.1） | 导航已中文化（`游戏 模组合集媒体社区支持`）、浮层挂载成功、**控制台无 #418，无 error/warn** ✅ |
| 浮动坞几何 | `#nme-dock` 209×79 贴右下；按钮行 209×34、胶囊按钮 119×38，两者**不重叠**；收起态快捷面板底边 ≤ 按钮行顶边（不压按钮）✅ |
| 下载按钮命中测试 | `elementFromPoint` 命中 `nme-fab-dl`（**修复前命中的是 `nme-capsule`**）；用户式点击后下载浮层打开、`dl` 小节激活、文件列表容器存在 ✅ |
| 面板互斥 | 点胶囊 → 快捷面板 `opacity:1` 且下载浮层收起；反向亦然；快捷面板展开时下载按钮仍可点 ✅ |
| 列表页 | 只保留「增强视图」一个按钮，无 AI / 下载按钮；导航中文化正常 ✅ |
| 语法检查 | `node --check` 通过 ✅ |

复现方式（脚本文件路径按本机调整）：

```js
// Playwright：模拟 Tampermonkey 注入
await page.addInitScript({ content: `
  window.__gmStore = window.__gmStore || {};
  window.GM_getValue = (k,d) => (k in window.__gmStore) ? window.__gmStore[k] : d;
  window.GM_setValue = (k,v) => { window.__gmStore[k] = v; };
  window.GM_addStyle = css => { const s=document.createElement('style');
    s.textContent=css; (document.head||document.documentElement).appendChild(s); return s; };
  window.GM_registerMenuCommand = () => {};
`});
await page.addInitScript({ path: 'nexusmods-enhancer.user.js' });
await page.goto('https://www.nexusmods.com/games/skyrimspecialedition/mods');
```

---

## 五、边界与风险（诚实说明）

1. **Premium 门控**：每页 80 条绕过了站点的 Premium 限制（接口层没有校验，UI 层才有）。
   脚本默认开启，改 20 条只需点一下工具条。用与不用请自行权衡。
2. **不改 URL**：增强视图的筛选**不会写回地址栏**。
   Next.js App Router 会劫持 `history.replaceState`，脚本改 URL 会触发站点重渲染甚至循环，
   风险大于收益。代价是「增强视图的筛选状态不能靠链接分享」，需要时用原生视图。
3. **接口不是公开文档 API**：`api.nexusmods.com/v2/graphql` 是站点自己的内部接口，
   站点改版就可能变。脚本对结构变化的容错有限：挂点按「原生卡片数量最多的祖先容器」自适应，
   但若 `data-e2eid="mod-tile"` 改名，脚本会退化为不挂载增强视图（不影响原生页面）。
4. **限流**：批量跑脚本时站点会断连（实测连续几十次 GraphQL 后出现
   `ERR_CONNECTION_CLOSED` 与 `Failed to fetch`）。脚本已做**自动重试一次 + 手动「重试」按钮**。
5. **简繁识别不精确**：Nexus 的语言标签只有 `Chinese`，不区分简繁。
   增强视图里 `中文` 徽章表示「作者打了 Chinese 标签」；
   `简中/繁中` 只在名称后缀（`-CHS` / `-CHT`）明确时才标。原生视图无标签数据，只有后缀识别。
6. **未做**：收藏夹/关注状态的可视化。下载增强已在 v1.2.0 补齐（见 §3.6）。
7. **AI 是可选能力，有成本**：翻译/分析每次都会消耗你自己 Key 的 token；脚本只做了结果缓存与 12k 字符截断，
   没有做并发控制。批量点多个模组时请留意用量。
8. **AI 结果可能不准确**：分析里的「依赖 / 冲突 / 安装路径」来自描述文本与模型推断，
   不等于作者保证。装 mod 前仍应回看原文与文件页。
9. **本地别名表是静态的**：只覆盖 57 条热门模组游戏；冷门游戏仍依赖 Steam 国区搜索。
   若 Steam 页面结构改版，中文→英文链路会失效，但本地别名与新游戏英文输入仍可用。
10. **自定义 AI 端点**：脚本头只声明了 `api.deepseek.com` / `api.openai.com` 两个 `@connect`，
    换成自建代理/中转时需要在脚本头补 `@connect 你的域名`，否则 `GM_xmlhttpRequest` 会被拦截。
11. **批量下载可能违反 Nexus 使用条款**：脚本只提供「逐个、限速、可暂停」的工具，
    不做并发轰炸、不绕 Premium 加速。是否批量下载请自行判断；站点若调整下载策略，
    最先失效的是 `GenerateDownloadUrl`，此时会自动回退到文件页解析，再失败就只提示、不再重试。
12. **免费账号仍走慢速通道**：`GenerateDownloadUrl` 只负责拿到链接，不改变账号本身的限速；
    连续大量下载可能触发「临时限制下载」或 Cloudflare 校验。脚本遇到这些关键词会立刻停止队列，
    已下载进度留在 `nme.dlhistory`，可稍后从断点继续。
13. **浏览器会拦截「多文件下载」**：同一页面短时间内触发多个下载时，Chrome 会弹权限确认；
    脚本在开始前已经 `confirm` 一次，但浏览器层的确认仍需手动点「允许」。

---

## 六、生态现状与避坑

**Greasy Fork 上已有的 Nexus 下载脚本**：三个源码已存到 `reference/`，v1.2.0 借鉴机制后重写，
没有直接调用、没有引入它们的 jQuery / UI。

| 脚本 | 源码文件 | 原功能 | 本脚本的处理 |
| --- | --- | --- | --- |
| `Nexus Mods - Download Mod Faster - Improved UX (All Games)` | `nexus-download-mod-faster.user.js` | 文件页加一键下载按钮 | 采用其 `GenerateDownloadUrl` 同源 POST + 无 jQuery 重写 |
| `Nexus Easy Collection Downloader` | `nexus-easy-collection-downloader.user.js` | 合集页批量下载（Vortex / 直链两种） | 采用其合集队列思路，改为站内进度面板 + 限速 + 断点 |
| `Nexus Download Collection++` | `nexus-download-collection-plusplus.user.js` | 批量下载合集内所有 mod | 采用其 `collectionRevision` 查询、`a[download]` 触发、冷却与历史 |
| `Nexus Mods Manual Download Enhancer` | 未获取源码（Greasy Fork 被 Cloudflare 拦截） | 跳过下载中间页 | 用更稳的方式实现：等待页读到 `data-download-url` 立即跳转 |
| `Nexus Mods Downloader` 0.1.4（ScriptCat 9546，EIGHTfs，**MIT**） | `nexus-mods-downloader-9546.user.js` | aria2 远程下载 / 分段 Range + 看门狗 + 退避重试 / 速度与总进度 / 账号档位 / 列表页「有更新」 | v1.5.0 借鉴其传输层机制并独立实现；**aria2 通道未采纳**（需用户自备 RPC），其「按目标目录同名文件大小续传」也未采纳（缺 url/etag 凭证） |
| `HKS NexusMods Custom User Statuses` | — | 用户名旁自定义状态 | 不做，与本脚本定位无关 |

> 许可提醒：`nexus-easy-collection-downloader.user.js` 是 **CC BY-NC 4.0（禁止商用）**，
> `nexus-download-mod-faster.user.js` 是 **GPL-3.0**。本脚本只借鉴接口调用方式与产品思路，
> 代码为独立重写；`reference/` 里的文件仅用于对照阅读，不要直接分发或商用。
> `nexus-mods-downloader-9546.user.js` 是 **MIT**（与 v1.4.0 并入的二开同为 EIGHTfs），
> 同样只借鉴机制、不整段搬运。

**三个参考脚本里值得抄的细节**（都已落地）：

- `GenerateDownloadUrl` 比抓 DOM 稳，且失败要有 HTML 兜底；
- 合集文件列表用 `collectionRevision(slug, domainName)` 一次拿全，不必逐页爬；
- 批量下载必须能暂停/停止，并把已下载 `fileId` 落盘，否则中断后只能重来；
- 连续下载要冷却，否则最容易触发站点限流。

**做这份调研时踩到的坑（都已在脚本里规避）**：

1. **测量自污染**：一开始用 `fetch` 拦截补丁改 `count` 做测量，结果补丁把自己的测试请求
   也改成 80，`count=20` 全部返回 80，一度得出「count 参数无效」的错误结论。
   改用 `XMLHttpRequest` 绕开补丁才拿到干净矩阵。**结论只采信"脚本自身已计入"的那一轮。**
2. **fetch 补丁必须 `document-start` 注入**：页面加载后再打补丁无效——
   Next.js 在模块作用域里捕获了 `fetch`，运行期替换 `window.fetch` 不影响它。
   （不过本脚本最终没有走补丁路线，改为自绘列表。）
3. **React 会清掉 body 下的外来节点**：悬浮按钮最初 `document.body.appendChild()`，
   下一次 hydration 就被冲没了。必须挂在站点自己的容器内。
4. **面板整体隐藏会让人回不来**：切到原生视图时如果把面板 `display:none`，
   就没有入口切回去了。改成只收起工具条/网格，按钮常驻。
5. **`<label for>` 指向非表单控件时不转发点击**：站点的 `for` 指向 `span[role=checkbox]`，
   浏览器不转发。判断"是否已有原生关联"要看**目标元素的标签名**，不能只看有没有 `for` 属性。
6. **两页结构不同**：列表页网格容器是 `.mods-grid`，搜索页是 `div.grid.grid-cols-2…`
   且按游戏分 SECTION；写死类名会在搜索页整个失配。脚本改为按 DOM 关系自适应。
7. **搜索页 `?keyword=` 的过滤是 `WILDCARD`**，列表页的搜索参数（标题/描述/作者）
   走的是 `title-search-parameters` 等独立输入框，两者不是一回事。

---

## 七、v2 规划

- ~~模组描述正文英→中机器翻译~~（v1.1.0 已实现，用户自备 Key）
- 增强视图筛选状态写入 URL（改用 `router.push` 之外的安全方式，或用 `sessionStorage` + 分享链接）
- ~~模组列表「已安装 / 已下载 / 已点赞」状态标记~~（v1.6.0 已实现徽章 + 状态过滤；**「已安装」没做**——Nexus 接口没有本机安装态的概念，只有 viewer 下载态）
- ~~文件列表页增强~~（v1.2.0 已实现文件列表 + 一键下载；文件大小排序、依赖冲突高亮仍未做）
- 中文找游戏：把本地别名表换成可更新的远程词表（当前 57 条内置，改版需发新版本）
- 「我的下载」做成全量清单：**站点没有下载历史页/接口**（已实测，见 §3.1.3），
  想做全量只能等 Nexus 开放接口，或退而求其次扫全站列表（请求量太大，不现实）

---

## 八、对 n++（NexusMods++）调研的取舍

参考文档（金山文档）需要登录，未能抓取正文；以下依据用户提供的两张 n++ 截图归纳：

| n++ 能力 | 截图依据 | 本脚本的对应做法 |
| --- | --- | --- |
| 游戏库/游戏名中英切换 | 顶部「当前游戏：影之刃零」，列表头 `Phantom Blade Zero / phantombladezero` | 中文找游戏：中文名 → 英文名 + `domainName` 对照展示（不内置整库） |
| 每页更多 + 无限加载 | 底部「20条/页」、共 365 个模组 19 页 | 已有：20/40/60/80 + 无限滚动 |
| 7 天热门 / 筛选 / 排序 | 「7天热门模组」「下载最多」「智能搜索」 | 已有 9 种排序、区间筛选；7 天窗口未做（`createdAt` 区间可加） |
| AI 翻译 | 详情页「AI翻译」按钮 | 已实现：拉 GraphQL 描述 → 翻译，带缓存 |
| AI 分析 | 详情页「AI分析」按钮、分析中状态 | 已实现：结构化 JSON（功能/安装/依赖/冲突/风险） |
| AI 智能当前页 | 列表页「AI 智能当前页」 | 已实现「AI 解读本页」：最多 60 条 → 分组推荐 |
| 本地客户端 / 5000 端口 / 账号绑定 | 窗口标题、底部「使用端口 5000」、会员服务 | **不照搬**：n++ 是闭源桌面程序 + 本地服务，需要账号与会员；本脚本坚持纯前端、零后端、Key 自备 |
| 一键下载 / 模组管理 / 启动游戏 | 「N++下载」「模组管理」「快速启动」 | 下载做了（v1.4.0：浏览器授权目录内归档、断点续传）；**模组管理（安装/排序/启用）与启动游戏不做**——那需要常驻本地服务与游戏目录写权限，超出用户脚本边界 |

结论：**AI 类能力可以对齐，账号体系/本地下载管理不跟。**
本脚本的差异化是「打开网页即用、不装客户端、不绑定账号、AI Key 完全归用户」。

---

## 九、参考

- Nexus GraphQL 端点：`https://api.nexusmods.com/v2/graphql`（`games` / `game` / `mod` / `mods`）
- Steam 国区搜索：`https://store.steampowered.com/search/?term=<中文>&l=schinese&cc=CN`
- Steam 英文名：`https://store.steampowered.com/api/appdetails?appids=<id>&l=english&filters=basic`
- n++ 调研文档（金山文档，需登录）：<https://www.kdocs.cn/l/ck4sKeHQ48Wm>
- n++ 截图两张（2026-11-04，随对话提供）：列表页「AI 智能当前页」、详情页「AI翻译 / AI分析」
- 仓库内可复用的 AI 接入经验：
  - `steam-badges-card-view/steam-badges-card-view.user.js`（`callAiApi`、Key 存储、JSON 解析兜底）
  - `steam-game-library-viewer/steam-game-library-viewer.user.js`（中英文名展示、小黑盒别名数据）
- 下载增强参考脚本（源码已存 `reference/`）：
  - <https://update.greasyfork.org/scripts/498063/Nexus%20Mods%20-%20Download%20Mod%20Faster%20-%20Improved%20UX%20%28All%20Games%29.user.js>
  - <https://update.greasyfork.org/scripts/576641/Nexus%20Easy%20Collection%20Downloader.user.js>
  - <https://update.greasyfork.org/scripts/563176/Nexus%20Download%20Collection%2B%2B.user.js>
- 官方下载直链接口（站点自身在用）：`POST https://www.nexusmods.com/Core/Libs/Common/Managers/Downloads?GenerateDownloadUrl`（`fid` + `game_id`）

---

## 十、版本说明

### v1.5.0（2026-12-12）

下载体验增强：借鉴 ScriptCat 9546「Nexus Mods Downloader」0.1.4（EIGHTfs，MIT）的传输层机制，**只借鉴机制、代码独立实现**（原件存 `reference/nexus-mods-downloader-9546.user.js`）。

- **分段 Range 下载**：每段 4MB 一次请求（`dlSegmentRange`），每段都校验服务器返回的起点与 ETag；
  总长未知或服务器忽略 Range 时自动退化成一次读完；
- **停滞看门狗**：30 秒没有任何字节进展就中止本段（已落盘部分保留），避免连接挂死时用户对着不动的进度条发呆；
- **退避重试**：传输层最多 3 次尝试、第 n 次等 n 秒；4xx / 用户取消 / 远端文件已更新不重试；
  停滞、网络抖动、连接被掐断都会从已落盘的 offset 接着下；
- **断点跨会话真正可用**：续传凭证改用「去掉查询串的稳定地址 + ETag + 总大小」。
  Nexus 每次换直链都带新签名，旧的整串 URL 比对会把上一轮断点全部作废；
  同时修掉「记录里的 etag 存了不读」与「同一 .part 重复 open 句柄冲突」两处旧账；
- **速度 / 剩余时间 / 总进度**：行内进度显示实时速度与 ETA（5 秒滑窗），多个文件同时下载时面板顶部给一条总进度；
- **取消按钮 + 行状态机**：下载中的行可「取消」（任务级 AbortController，不再是一个全局控制器），
  失败行按钮变「重试」，并且失败/取消后清掉 30 秒防重复，不再出现「点了重试没反应」；
- **合集「停止」立刻停**：连正在下的那个文件一起中止（断点保留），不用再等一个大文件下完；
- **429 读 `Retry-After`**：批量冷却时长以站点给的为准（夹在 30 秒 ~ 30 分钟），不再固定 5 分钟；
- **未完成断点提示**：面板顶部列出「有 N 个未完成的下载」，可一键清理；断点一直都在，之前用户无从知道；
- **账号与会员档位**：面板头部显示账号名与档位（高级会员 / 支持者 / 作者 / 普通账号 / 未登录），
  免费账号走慢速通道这件事终于有了明示；
- **列表页「本页更新」面板**：扫站点自己渲染的卡片标记，列出本页「有更新」的 mod（按更新时间倒序），
  与下载历史页的检查互补；
- **图片并发 2 + `images` 子目录**：图库下载不再串行等半分钟，可在设置里调并发数、选择图片单独放子目录。

未采纳（有意）：aria2 远程通道（需用户自备 RPC 地址与 token）；「按目标目录里同名文件的大小续传」
（缺 url/etag 凭证，会把旧版本文件当断点拼进去）。

### v1.4.2（2026-11-28）

修复「新版游戏主页只有脚本猫菜单、看不到右下角浮动按钮」。

- **根因 1：URL 不匹配**。Nexus 新版游戏主页是 `/games/<domain>`（没有 `/mods`），
  `getContext()` 只认 `/games/<domain>/mods` → ctx 为 null，增强面板根本没挂；
- **根因 2：React 水合误判**。App Router 页面没有 `__NEXT_DATA__` / `#__next`，
  `detectReactApp()` 返回 false → 脚本在水合提交前改写文本 → React #418 →
  Next 把 `<body>` 整个客户端重渲染，追加在 body 下的浮动坞被一起清掉（实测 48ms 内消失）；
  现在检测补上页面真实 `window.__next_f` / `next` 与 `script#_R_`、`/_next/` 资源，
  水合等待也加了「load 后 1.2s 仍探不到 fiber 标记就按已完成放行」的兜底；
- **浮动坞改挂 `<html>`**：不再放在 React 根容器（body）里，即使将来再触发重渲染也不会被清掉；
- **挂载自愈**：MutationObserver 每轮确认浮动胶囊 / 增强面板是否存在，丢了就重建（列表页会重置分页并重拉第一页）；
- **游戏主页单独识别为 `hub`**：主页是精选、合集、活动横幅混排的运营落地页，直接替换网格会拆掉版块，
  所以 hub 上只挂胶囊，面板里给「打开完整模组列表（80 条/页）」跳 `/games/<domain>/mods`；
  hub 上禁用视图切换（否则 body 的 `nme-view-*` 会把站点自己的网格隐藏掉）。

### v1.4.0（2026-11-28）

并入二开版（EIGHTfs「下载增强版」1.6.4，MIT）的实现，脚本名 / namespace / 配置键全部不变，可直接覆盖升级。

- **归档下载**：按「游戏名/Mod 名」落盘，File System Access 直写（保证建目录）+ GM_download 兜底；
- **断点续传**：OPFS `.part` + `Range`，每累计 4MB 落盘、断点记录 2 秒节流（1.6.4 是每块 flush + 每块写存储）；
- **落盘定名**：Content-Disposition → 重定向 URL → 页面直链 → 提示名，缺扩展名自动补；
- **集中设置面板**：下载 / 界面 / AI 三区，GM 菜单从 12 项收敛到 6 项（每页条数进面板）；
- **已下载标记分级**：`started`（已加入下载）/ `completed`（确实写完）分开，页面信号 + 本机记录 + mod 级字段三源合并；
- **修复站内路由**：此前 `getContext()` 只在启动时取一次，且按钮坞只按 `ctx.mode` 判断重建，
  从 mod A 跳到 mod B 时下载面板仍是 A 的文件列表；现在按 `详情:domain:modId` / `合集:domain:slug` 重挂，
  离开合集页会停止批量队列；
- **修复登录判断**：改读页面真实 `window.USER_ID`（脚本已 `@grant unsafeWindow`，此前仍读沙箱 window，通常拿不到）；
- **管理器能力检测**：Violentmonkey 的 `GM_download` 走 fetch+blob，会把整个 mod 读进内存，该环境禁用此通道；
- **进度不再写日志**：1.6.4 每 500ms 往 80 行日志区写一行进度，40 秒就把真实记录冲掉；现在只更新状态行与行内进度条；
- 新增门禁：`node nexusmods-enhancer/test/run-tests.mjs`（`node --check` + 11 项纯函数单测）。

### v1.3.3（2026-11-07）

- **右下角统一浮动坞**：把 v1.3.2 的「浮动胶囊」与「AI / 下载按钮坞」合并进唯一容器 `#nme-dock`，
  消除两个独立 `position:fixed` 容器互相遮挡的问题；
- **修复「⬇ 下载点了没反应」**：收起态的快捷面板此前只是 `opacity:0` 但仍占 320×188 的布局空间，
  那个「透明大盒子」盖在按钮坞上方吃掉了全部点击（`elementFromPoint` 命中的是 `#nme-capsule`）。
  现在弹出面板绝对定位、不占布局空间，浮动坞本身 `pointer-events:none`，只有真正的按钮可点；
- **弹出面板互斥**：打开 AI / 下载面板时收起快捷面板，反之亦然；
- AI 条 / 下载条不再插入页面正文顶部，只存在于浮动坞的浮层里（解决文字压在模组头图上看不清）；
- 提示条（toast）从右下角移到左下角，避免盖住浮动坞；
- 合集页 ↔ 详情页 SPA 跳转时自动重建按钮组。

### v1.3.2（2026-11-07）

- **修复 React #418（hydration mismatch）**：延后到 React 水合提交后再挂 UI 与中文化，
  并按 `__reactFiber$` / `__reactProps$` 逐节点门控，只改写已被 React 接管的文本（详见 §3.8）；
- 右下角浮动胶囊面板：列表页补每页条数、快捷筛选、排序。

### v1.3.1（2026-11-07）

- 关键词检索改为**名称与描述取并集**；
- 新增 `@connect *` 声明，支持自定义 OpenAI 兼容端点；
- 优化缓存机制、AI 请求逻辑与配置清理逻辑；
- 修正搜索页结果统计与多语言适配细节。

### v1.3.0（2026-11-06）

- 集成**下载历史更新检查**：汇总条（共 N 条 / M 个有更新）、更新行橙底 + 「有更新」徽章、
  「只看有更新」/「重新检查」；表头识别列并回退旧站索引，日期支持 `data-sort`；
  事件驱动（表格变化 300ms 防抖），**无 1.5s 轮询**；与第三方同类脚本共存（见 §3.7）。

### v1.2.2（2026-11-05）

- 强化增强 / 原生视图的状态指示。

### v1.2.1（2026-11-05）

- 下载错误分类、网络重试与直链徽章。

### v1.2.0（2026-11-05）

- 新增**下载增强**：官方接口换直链、合集批量下载；失败回退文件页 HTML 解析。

### v1.1.0（2026-11-04）

- 新增**中文找游戏**与 **AI 翻译 / 分析**。

### v1.0.0（2026-11-04）

- 首版：每页 80 条 + 无限滚动、9 种排序、筛选、界面中文化与语言徽章。
