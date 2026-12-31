# Steam 创意工坊增强

> 为新版 Steam 创意工坊补回被改版削掉的信息与批量能力。
> 纯前端油猴脚本，零依赖，数据走 Steam 公开免密钥接口。

![版本](https://img.shields.io/badge/version-1.8.2-66c0f4) ![许可](https://img.shields.io/badge/license-MIT-blue)

---

## 实测口径（2026-10-30/31）

以下均为**实测**结论，不是推测：

| 事项 | 结论 | 证据 |
| --- | --- | --- |
| `num_per_page` 服务端白名单 | 仅 `{10, 15, 30, 50}` | 逐值实测（appid=570, section=readytouseitems）：10→10 条、15→15 条、30→30 条、50→50 条；<br>1/5/12/16/20/24/25/35/40/45/48/51/60/70/75/80/90/100/120/150/200/0 一律回落成 **30 条**。<br>SSR 回显的 queryKey 同步证明：`["workshop_browse", {..., num_per_page: 30, ...}]` —— 值被**改写**，不是 100 |
| 客户端 SPA 的可选值 | 同一份白名单 | chunk `C-Bheh1z.js`：`rgNumPerPageOptions ?? [10,15,30,50]` |
| 跨页聚合可行性 | 可行，零重复 | p=1..3 @ `num_per_page=50` → **150 个唯一 id，零重复**（`total_count=7980`，`total_pages=160`） |
| `/app/{id}/workshop/` | 独立路由，此前**完全没被 `@match` 覆盖** | 该地址是 React SPA，走 `workshop_query`（不是 `workshop_browse`），**没有「每页」下拉**；v1.5.0 补上 `@match` + 路由分支，复用浏览页的卡片增强 |
| 截图页结构 | 经典服务端渲染 | `.apphub_Card` + `data-publishedfileid` + `img.apphub_CardContentPreviewImage`；翻页走 `MoreContentForm1` → `GET /app/{id}/homecontent/?...&screenshotspage=N`，返回**卡片 HTML 片段**（无 html/body 外壳） |
| 浮窗不搬原页面 | 可做到 | 浮窗是独立 DOM（`#swe-wf-overlay`）；实测开/关浮窗后原页面 `.apphub_Card` 数量与父节点均不变 |
| 浮动按钮重叠 | 根因已定位并修掉 | 「设置」按钮（`.swe-toolbar-toggle`）与「瀑布流」按钮（`.swe-wf-btn`）此前是**两个各自 `fixed` 到窗口右下角**的元素（right/bottom 只差几像素）→ 必然叠在一起。v1.6.0 统一进一个 dock 容器（flex 排布 → 结构上不可能重叠），实测重叠面积 = 0 |
| 瀑布流「加载更多」加载不出来 | 四个缺陷叠加，已全部修掉 | 2026-10-31 实测：① `allLoaded` 语义混用 —— 渲染完首屏 10 张就被置为"没有更多页"，**按钮直接隐藏、请求压根没发**（最致命）；② `numperpage` 沿用 hidden 原值 10 → 第 2 页只回 2 张（实测 30/50/100 均正常）；③ 没有并发保护，滚动到底会连发多个请求；④ 「加载更多」按钮只有 class 没有 id，状态更新找不到它。修后实测：打开浮窗 60 张 → 点一次「加载更多」110 张 → 连点 5 次 160 张 |

---

## 为什么做这个

V 社 2025–2026 把创意工坊换成了 React SPA。**功能没变，信息密度反而降了**：
浏览页一张卡片只剩「标题 + 创作者 + 星级」，订阅数、文件大小、更新时间、浏览量全没了；
排序只有 5 种固定组合，每页固定 30 条，没有批量操作。

网友的原话（Steam 社区 / Reddit / 中文媒体）：

> 「图标更大、信息更少，点菜单更多……」—— 关于新版 Steam UI
> 「创意工坊太简陋了……支持图片的像素太低，还不支持动图/mp4」—— Steam 讨论区
> 「很多 mod 相互冲突，想整合一下都没办法」—— Steam 讨论区

但**老 URL 参数体系、订阅接口、条目详情接口全部健在** —— 这就是脚本能填补的空隙。

---

## 功能

### 浏览页 `/workshop/browse/`

| 功能 | 说明 |
|---|---|
| **卡片数据增强** | 每张卡片底部追加：`⬇ 订阅数 · ★ 收藏数 · 👁 浏览量 · 💾 文件大小 · 🕘 更新时间` |
| **悬浮快捷操作** | 卡片悬停出现右上角按钮组：复制 ID / 复制 SteamCMD 命令 / 加入收藏夹（v1.2.0） |
| **高级排序** | Steam 原生 5 项之外，追加按订阅数 / 收藏数 / 浏览量 / 文件大小 / 最近更新 / **星级**重排当前页（星级排序纯本地，不打接口）（v1.3.0） |
| **星级筛选** | 按星级收窄当前页：全部 / 仅已评分 / ≥3 星 / ≥4 星 / 仅 5 星；可叠加「最低票数」，并实时显示「本页 N 条 · 显示 M 条」（v1.3.0）。**0 命中自动翻页**（v1.8.0）：本页一张匹配的都没有时，自动跳下一服务端页继续筛，直到找到或连续 20 页无匹配为止（受 SSR 总页数约束；换排序/换游戏自动重置；全程 toast + 状态行可见） |
| **原生排序（跨页）** | 直接切 Steam 服务端排序：最受好评 / 最新更新 / 最热门。与页内筛选不同，**服务端排序跨页生效**（v1.4.0） |
| **跨页看 5★** | 一键跳到「最受好评」并逐页隐藏非 5★。服务端没有「仅 5★」筛选，deep 页会混 4★，所以两者叠加用（v1.4.0） |
| **每页条数** | 10 / 15 / 30 / 50 走 **Steam 服务端原生分页**；100 / 200 由插件**客户端跨页聚合**（抓多个 50 条/页的服务端页并合并渲染）。2026-10-30 实测：服务端只认 `num_per_page ∈ {10,15,30,50}`，其余值被静默归一成 30 —— 所以 100/200 靠 URL 参数**永远无效**（v1.4.0 的「30→200」是假的） |
| **截图页瀑布流浮窗** | `/app/{id}/screenshots/` 的浮动图标组里有一个瀑布流入口 → **全屏浮窗**里用瀑布流铺开社区截图（纯图模式），点图再进全屏看原图。浮窗是**独立 DOM**：不搬动原页面卡片，关掉后原页面无需还原（v1.5.0 新增）。**标题显示游戏名**；**「加载更多」真能加载出更多图片**（v1.7.0 修：此前每页只回 2 张）；带骨架屏 / 加载状态 / 失败可重试 / 滚动自动加载 / 缩放重排列数 / 全屏看图左右键翻页 |
| **批量订阅 / 退订** | 批量模式给每张卡片注入复选框，可全选 / 反选 / 清空，一次提交多个条目 |
| **批量导出** | 勾选后一键复制为 ID 列表 / 详情页链接 / SteamCMD 命令 / 名称列表 / JSON（v1.2.0） |
| **收藏夹管理器** | 本地书签（非 Steam 收藏）：搜索 / 筛选（有更新、7 天内更新）/ 检查更新 / 批量导出复制或导出文件 / 批量移除（v1.2.0） |
| **订阅备份 / 还原** | 逐页拉取「我的订阅」生成含元数据的 JSON 快照；导入后自动补全 appid 并批量重订（v1.2.0） |
| **已订阅角标** | 已订阅的条目在卡片上打标 |
| **最近更新角标** | 7 天内更新过的条目打「刚更新」角标 |
| **预览图原图升级** | 去掉 `imw=322` 缩略参数，卡片图直取原图 |

### 浮动图标组（全局）

| 功能 | 说明 |
|---|---|
| **统一图标组** | 所有浮动圆按钮（设置 ⚙ / 截图页瀑布流 ▦）收进同一个 dock 容器，flex 排布 → **结构上不可能互相遮挡**（v1.6.0 修：此前两者各自 `fixed` 到右下角，实测叠在一起） |
| **四边拖拽吸附** | 整个图标组可拖到窗口**上 / 右 / 下 / 左**任一边缘，抬手自动吸附；拖动时高亮目标边 |
| **点击与拖拽不冲突** | 轻点按钮正常响应；按住并移动超过 6px 才判定为拖拽，松手不会误触发按钮（v1.6.2 修：此前指针捕获会让按钮收不到 click，表现为"拖得动、点不动"） |
| **位置记忆** | 贴边方向与沿边位置记进本地存储，刷新后仍在 |
| **自适应排列** | 左右边缘时按钮竖排、上下边缘时横排；面板始终朝屏幕内侧展开，并钳制在视口内 |
| **双击复位** | 按钮被拖到角落找不到时，**双击图标组**即可复位到右下角 |
| **面板收起** | 面板标题栏的「−」一键收起面板，收起后点 ⚙ 重新展开（v1.6.1 修：此前该按钮**从未绑定事件**，点了没反应；浏览页与艺术作品页现已统一，已用真实浏览器验证） |

### 详情页 `/sharedfiles/filedetails/`

| 功能 | 说明 |
|---|---|
| **数据面板** | 当前订阅 / 历史订阅 / 当前收藏 / 累计收藏 / 浏览量 / 文件大小 / 精确发布时间与更新时间 |
| **标签云** | 完整标签集，点击即带 `requiredtags[]` 跳回浏览页筛选 |
| **快捷操作** | 复制 ID / 复制 SteamCMD / 加入收藏夹 / 复制链接 / 在 SteamDB 查看 / 该游戏创意工坊 |

### 艺术作品页 `/app/{appid}/images/` 与 `/screenshots/`

| 功能 | 说明 |
|---|---|
| **一键下载原图** | 卡片图默认只有 1024 档，实测去尺寸限制后 **280 KB → 707 KB**，完全原图可达 1908×2808 / 1.8 MB；降级链 `GM_download → Blob → 新标签`，**每级真正失败才降级**（v1.2.3 修正：此前 Blob 成功仍会多开一个页签，批量下载会弹 N 个） |
| **批量勾选下载** | 批量模式给每张作品注入复选框，逐个触发下载（避开浏览器批量下载拦截） |
| **卡片数据增强** | 补浏览量 / 收藏数 / 文件大小 / 更新时间（艺术作品无订阅数，故不显示） |
| **预览图升级** | 卡片图直取更高分辨率版本 |
| **复制本页作品链接** | 一次复制本页全部作品的详情页链接 |

> ⚠️ 艺术作品页的图片 URL 是 **双 `&`** 形态（`?imw=1024&&ima=fit&...`），
> 正则删 `imw` 会留下 `?&&ima=...` → 实测 **404**。必须用 URL 解析。

### 我的项目页 `/my/myworkshopfiles/`

扫描已订阅 / 已收藏条目 id 并缓存，供浏览页打标。

---

## 快速开始

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey
2. 安装 `steam-workshop-enhancer.user.js`
3. 打开任意游戏的创意工坊（如 <https://steamcommunity.com/workshop/browse/?appid=440>）
4. 右下角出现 ⚙ 悬浮按钮，点开是增强面板

**无需 API Key**，无需配置，登录后可用批量订阅。

---

## 数据来源

全部走 Steam **公开免密钥**接口：

```
POST https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/
Body: itemcount=N&publishedfileids[0]=...&publishedfileids[1]=...
```

实测结论（2026-10-27）：

| 项 | 结果 |
|---|---|
| API Key | **不需要** |
| CORS | **允许**，`Origin: https://steamcommunity.com` → `access-control-allow-origin` 反射 Origin |
| 批量上限 | 实测 50 / 100 / **200** 全部正常 |
| 返回字段 | 订阅数、收藏数、浏览量、文件大小、时间戳、标签、封禁状态… |

因为 CORS 开放，脚本用普通 `fetch` 直连即可，不必走 `GM_xmlhttpRequest`（仅保留兜底）。

订阅 / 退订走 `https://steamcommunity.com/sharedfiles/subscribe` 与 `/unsubscribe`（POST + `sessionid`）。

**星级 / 票数不走接口**：`GetPublishedFileDetails` 的 `includevotes` 参数不生效，
拿不到 `star_rating` / `total_votes`。这两个字段只存在于浏览页自身的 React Query 快照里
（2026-10-30 实测）：

| 阶段 | 数据位置 |
|---|---|
| 原始 HTML | `<script type="application/json" id="valve-ssr-data">` |
| **hydrate 之后**（实际运行态） | **`window.SSR.renderContext.queryData`**（JSON 字符串）→ `queries` → `queryKey[0] === 'workshop_browse'` → `state.data.results`；`#valve-ssr-data` 已被框架移除 |

脚本两个来源都读（递归找「同时含 `publishedfileid` 与 `star_rating` 的对象」，不绑定层级），
所以 Valve 调整结构也不至于整套失效。

> 详细实测记录与「哪些接口不可用」见 [`docs/workshop-enhancer-design.md`](docs/workshop-enhancer-design.md)。

---

## 反脆弱设计

新版创意工坊的 CSS 类名是**哈希化的**（`UNowfeldbNg-` / `MF-NOtRcYFc-` / `Sw3NXcvOA4Y-`…），
每次 Valve 发版都会变。因此脚本**全程不靠类名定位节点**，只用稳定语义锚点：

- `a[href*="/sharedfiles/filedetails/?id="]` — 条目链接
- `svg.SVGIcon_Star_Filled` / `svg.SVGIcon_Star_Unfilled` — 5 星评分
- `svg.SVGIcon_MagnifyingGlass` — 卡片放大镜按钮
- `a[href*="/myworkshopfiles/"]` — 创作者链接
- `role="radiogroup"` / `role="radio"` / `aria-checked` — 排序与筛选单选组

其他防御：

| 风险 | 对策 |
|---|---|
| React 重渲染吃掉注入的 DOM | `MutationObserver` + `data-swe-processed` 幂等标记，重渲染后自动补挂 |
| React hydration 期间注入 DOM → `React error #418` | **hydration 门控**：等 React 接管痕迹出现且 DOM 静止后才注入（详见下） |
| 客户端重排 DOM 触发 Observer → 无限循环 | `sorting` / `enhancing` 重入锁 + **排序前后 id 序列一致就不动 DOM**（v1.3.0 补：星级排序无 `await`，同步循环挡不住重入锁） |
| 失败卡片被反复重新入队 | 失败也标记已处理 + 负缓存（会话内不重试） |
| SPA 内部路由不重载页面 | `history.pushState` 劫持 + URL 轮询 + `popstate` |
| 卡片被两个链接重复匹配 | 按 id 去重，容器判定要求「同时含缩略图 + 放大镜」 |
| 接口变更 | 数据层单一入口 `fetchDetails()`，失败降级为只显示 DOM 已有信息 |
| `window.SSR` 结构变化 / 读不到票数 | 双来源（`window.SSR` + `#valve-ssr-data`）+ 递归查找不绑层级；票数未知的卡片**不参与**票数筛选（宁可少筛，不误杀） |
| Valve 改回经典 UI | 检测到经典 DOM 时自动走经典分支 |

### hydration 门控（v1.2.2 修复）

新版创意工坊是 React SSR + hydrate 的 SPA。**在 React 完成 hydration 之前往卡片容器或
`body` 里插 DOM，React 会认为 DOM 被外部篡改**，抛 `Minified React error #418`
（hydration mismatch），并把整棵树改成 client 重渲染 —— 页面闪烁、交互变慢。

实测（2026-10-28，真实 Steam，三组对照实验）：

| 组 | 注入内容 | `#418` |
|---|---|---|
| A | 什么都不注入（裸页面） | **无** |
| B | 只注入 GM 桩 | **无** |
| C | GM 桩 + 插件本体 | **有** |

→ 确认是插件引起，与 Valve 自身无关。时序实测：

| 时刻 | 事件 |
|---|---|
| 1783ms | DOMContentLoaded |
| **2333ms** | **插件注入数据条** |
| 9377ms | 页面 load |
| **6138~7226ms** | **React 才接管（`__reactContainer$` 出现）** |

插件比 React 接管早 **7.4 秒**改 DOM。另一条关键实测：**不注入插件时，browse 页在 React
接管前 DOM 完全静止**（0 次变动）—— 所以「DOM 静止」不能作为放行条件，只能以 React 标记为准。

当前策略（`withHydrationGate`，按页面类型分流）：

| 页面类型 | React | 放行条件 | 实测放行时刻 |
|---|---|---|---|
| `browse` | React SPA | **必须**见到 React 接管痕迹；之后 DOM 静止 500ms **或**满 1500ms | ≈ 7.7~8.7s |
| `artwork` | 经典 apphub | DOM 静止 500ms（实测无 React 痕迹）；页面持续变动则满 3s 放行 | ≈ 2.9s |
| `detail` | 经典 SSR | 同 artwork | ≈ 3.5s |

两级兜底：browse 20s / 经典页 3s —— 宁可慢，也绝不让插件彻底不工作。
副作用：browse 页的增强会比页面内容晚约 8 秒出现（此时 React 内容也才刚就绪）。

> ⚠️ **判据是「满足即放行」，不是「必须同时满足」**。
> 实测「DOM 静止」会被页面自身的持续变动（广告 / 动画 / 无限滚动）打脸，
> 于是每条路径都配了「宽限上限」；否则门控会自锁 —— 插件自己的注入也是一次 DOM 变动，
> 会把「静止」计时一直重置，表现为「插件半天不生效」（jsdom DOM 测试里曾偶发复现）。
> DOM 级测试用 `__SWE_TEST_HOOKS__.forceOpenGates()` **全局强制开闸**，
> 不依赖调用时机（早于 / 晚于 boot 都生效）—— 断言的是「门开之后行为是否正确」。

---

## 测试

全部脚本**跨平台**（Windows / macOS / Linux），零第三方依赖（CDP 走 Node 22 内置 WebSocket）。

```bash
# 1. 纯逻辑单测（零依赖）
node steam-workshop-enhancer/test/workshop-enhancer.test.js

# 2. DOM 级回归（需要 jsdom：npm i jsdom --no-save；无 jsdom 会自动跳过）
node steam-workshop-enhancer/test/workshop-dom.test.js
node steam-workshop-enhancer/test/artwork-dom.test.js
node steam-workshop-enhancer/test/download-fallback.test.js

# 3. 端到端验证（真实浏览器 + 真实 Steam，需要能访问 steamcommunity.com）
node steam-workshop-enhancer/test/e2e-live.mjs
node steam-workshop-enhancer/test/e2e-artwork.mjs
```

浏览器按平台自动探测（Edge → Chrome）；要指定别的构建用环境变量：

```bash
SWE_BROWSER=/path/to/chrome node steam-workshop-enhancer/test/e2e-live.mjs
# PowerShell: $env:SWE_BROWSER = "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

当前状态：

| 套件 | 结果 | 覆盖 |
|---|---|---|
| 单元测试 | **290 / 290 通过** | href 解析、星级、**星级筛选判定（阈值/票数/未评分/无星级控件）**、**SSR 星级数据解析（script 标签 + `window.SSR` 双来源）**、**原生排序 URL（清页码/保留筛选参数/白名单）**、查询构造、响应解析、缓存合并/过期、排序（含**评分排序**）、格式化、原图 URL（含 pathname 污染守卫）、URL 构造、订阅成败判定、SteamCMD 构造、收藏合并、更新检测、订阅页 id 提取、导出/导入解析、静态守卫 |
| DOM 测试 | **133 / 133 通过** | 真实 Steam 标记上的卡片扫描、数据条注入位置、工具条、批量模式、幂等性、详情面板、负缓存、限流容错、悬浮按钮收藏切换、收藏夹管理器（搜索/筛选/移除）、订阅备份模态解析、**星级筛选（隐藏/复位/勾选集剪枝/评分排序不额外请求）**、**原生排序（跳转目标/参数保留/已在 toprated 页不跳转只筛本页）** |
| 艺术作品 DOM 测试 | **55 / 55 通过** | 真实 apphub 标记上的作品扫描、双 `&` URL 处理、数据条位置、批量下载、无限滚动补挂、幂等性 |
| 下载降级链测试 | **18 / 18 通过** | `GM_download → Blob → 新标签` 四种组合（成功/失败 × 有无 GM_download）、Blob 成功不多开页签、文件名净化、版本元数据一致性 |
| 端到端（工坊） | **47 / 47 通过** | 真实 Steam React SPA 上渲染数据条、**hydrate 后从 `window.SSR` 读星级/票数并真实筛掉 26 条**、**原生排序下拉与 URL 同步、点「看 5★」不跳转只筛本页**、真实 fetch 打通免密钥接口、真实经典详情页面板注入、**零页面异常** |
| 端到端（艺术作品） | **22 / 22 通过** | 真实 apphub 页卡片增强、原图 URL 真实可加载且尺寸 >1024、**几何断言（数据条不与原生控件重叠）**、零页面异常 |

> E2E / 探针脚本的浏览器路径已改为按平台自动探测（Edge → Chrome，可用 `SWE_BROWSER` 覆盖），
> profile 与产物目录一律落在系统临时目录，Windows / macOS / Linux 均可直接运行。

> ⚠️ Steam 接口对密集访问会限流（实测连续跑几轮后返回 502）。
> 跑端到端测试时请留出间隔；插件侧已做限流容错（429/5xx 不拉黑条目，留待下次重试）。

端到端脚本会连真实 Steam 跑一遍，截图输出到系统临时目录下的 `swe-e2e-out/`
（Windows `%TEMP%`、macOS/Linux `/tmp`）。

### 可视化调试（有头浏览器）

```bash
node steam-workshop-enhancer/test/debug-live.mjs
```

会打开一个**真实浏览器窗口**并注入插件，可以直接点、滚、登录 Steam。
profile 目录固定（`swe-live-profile`），**登录一次后续复用** → 可验证「批量订阅需登录态」那条路径。

非交互 shell 也能驱动它 —— 把命令写进 `%TEMP%/swe-debug-cmd.txt`，脚本每秒读一次执行，
结果追加到 `%TEMP%/swe-debug-out.txt`：

| 命令 | 作用 |
|---|---|
| `stats` | 插件实时状态（数据条数 / 工具条 / React 标记 / 页面错误） |
| `errors` | 只看页面错误 |
| `goto browse\|artwork\|detail\|myitems\|URL` | 切换页面 |
| `eval <表达式>` | 在页面上下文求值 |
| `shot <名字>` | 截图到 `swe-e2e-out/` |
| `panel` / `sort <键>` / `pp <n>` / `batch` | 驱动插件功能 |
| `quit` | 退出 |

### 排查用探针

| 脚本 | 用途 |
|---|---|
| `probe-hydration.mjs` | **三组对照实验**：裸页面 / 仅 GM 桩 / 桩+插件 → 判定 `#418` 由谁引起 |
| `probe-hydration-timing.mjs` | 时序探针：插件注入 vs React 接管的先后 |
| `probe-mutation-gaps.mjs` | DOM 变动间隙测量（判定「DOM 静止」能否当放行条件） |
| `probe-page-profile.mjs` | 三种页面的 React 痕迹 / DOM 变动窗口画像 |
| `probe-artwork.mjs` / `probe-subscribe.mjs` / `verify-verdict.mjs` | 艺术作品页结构 / 订阅端点返回码语义 |

---

## 目录结构

```
steam-workshop-enhancer/
├── steam-workshop-enhancer.user.js          # 主脚本（单文件，零依赖）
├── docs/
│   ├── workshop-enhancer-design.md         # 需求分析 + 实测逆向记录 + 可行性评估
│   └── artwork-enhancer-design.md          # 艺术作品页分析与设计
├── test/
│   ├── lib/
│   │   └── browser-env.mjs                 # 跨平台调试底座：浏览器探测 / 路径 / CDP 客户端 / GM 桩
│   ├── workshop-enhancer.test.js            # 单元测试
│   ├── workshop-dom.test.js                 # 创意工坊 DOM 级回归测试
│   ├── artwork-dom.test.js                  # 艺术作品 DOM 级回归测试
│   ├── download-fallback.test.js            # 原图下载降级链测试（GM_download → Blob → 新标签）
│   ├── e2e-live.mjs                         # 创意工坊端到端验证
│   ├── e2e-artwork.mjs                      # 艺术作品端到端验证
│   ├── e2e-v150.mjs                         # 每页条数（跨页聚合）+ 截图瀑布流浮窗
│   ├── e2e-apphub.mjs                       # /app/{id}/workshop/ 分区页适配
│   ├── e2e-dock.mjs                         # 浮动图标组（拖拽吸附 / 真实鼠标点击）
│   ├── e2e-wf.mjs                           # 瀑布流浮窗（标题游戏名 / 加载更多 / 加载态）
│   ├── debug-live.mjs                       # 可视化调试器（有头浏览器 + 命令通道）
│   ├── probe-hydration.mjs                  # #418 归因对照实验
│   ├── probe-hydration-timing.mjs           # 注入 vs React 接管时序
│   ├── probe-mutation-gaps.mjs              # DOM 静默间隙测量
│   ├── probe-page-profile.mjs               # 三种页面的 React / DOM 画像
│   ├── probe-subscribe.mjs                  # 订阅接口返回码探针
│   ├── verify-verdict.mjs                   # 订阅判定逻辑验证
│   ├── probe-artwork.mjs                    # 艺术作品页结构探针
│   └── shot-cards.mjs                       # 截图取证工具
└── README.md
```

---

## 已知限制

- **browse 页的增强延后约 8 秒** —— 必须等 React hydration 跑完才注入，否则触发 `React error #418`（见「hydration 门控」）。这是必要代价，不是卡死
- **批量订阅需登录态**，且未在登录态下端到端验证过成功路径（端点存在性已实测：GET 返回 `{"success":2}`）
- **依赖树无法展示** —— `GetPublishedFileDetails` v1 的 `includechildren` 参数不生效，无 `children` 字段
- **页内排序 / 星级筛选只作用于当前页**，不跨页重排或筛选。想跨页就切「原生排序」（走 Steam 服务端排序）：
  实测可用键只有 `toprated` / `lastupdated` / `trend`；`newest` / `mostsubscribed` / `mostdiscussed`
  会被服务端**归一成 `trend`**，所以没放进白名单
- **原生排序不是「仅 5★」** —— `toprated` 前几页基本全 5★，但深处会混 4★（实测 p10：27/30 条 5★）。
  服务端没有星级筛选参数，「跨页看 5★」= 原生 `toprated` + 每页本地再筛一刀
- **切换原生排序会整页重载** —— 实测 `history.pushState` + `popstate` 不会让 React Router 重新取数
  （queryKey / data 仍是旧值），只能 `location.assign`；这是 React SPA 的取数方式决定的，不是插件偷懒
- **每页条数 > 50 是客户端聚合，不是服务端分页** —— 2026-10-30/31 实测 Steam 服务端只认
  `num_per_page ∈ {10, 15, 30, 50}`，其余值（1/5/12/…/100/120/200/0）会被**静默归一成 30**
  （SSR 回显的 queryKey 里 `num_per_page` 也是 30；客户端 SPA 自己的白名单同样是这四个）。
  所以 **10/15/30/50 走服务端原生分页**（真能生效）；**100/200 由插件抓取后续几页并合并到同一网格**，
  代价是：URL 上写的是 `num_per_page=50`、聚合卡片由插件渲染（放在独立容器里，不插进 React 管理的原生网格）、
  原生分页条被隐藏、改由插件面板的「‹ 上一页 / 第 N 组 / 下一页 ›」翻页
- **`/app/{id}/workshop/` 没有「每页条数」「原生排序」** —— 该路由是分区展示页，服务端不提供分页控件，
  面板里这两组控件被隐藏；页内排序 / 星级筛选 / 批量操作仍然可用
- **瀑布流浮窗不改动原页面** —— 浮窗是独立 DOM（`#swe-wf-overlay`），关闭后原页面的截图卡片数量与父节点完全不变
  （已实测）。代价是浮窗与原页面各存一份卡片节点，页面内存占用翻倍
- **图标组只能停在贴边位置** —— 拖到屏幕中间松手会被吸附到最近的边，不会停在半空。
  这是刻意设计：贴边才不挡内容。四条边等距时沿用原来的方向，避免来回跳
- **瀑布流首次打开会多抓一次约 200 KB** —— 为了让「加载更多」真正有效，每页请求 50 条
  （实测服务端支持 30 / 50 / 100；沿用 hidden 原值 10 时第 2 页只回 2 张）
- **票数只在首屏可靠** —— `total_votes` 来自页面自身的 React Query 快照。实测 SPA 翻页不是在文档里重新注入 SSR，
  而是向当前 URL 发一个带 `x-valve-action-type` 签名的 POST（脱离页面上下文重放会 **404**），
  所以后续页面的票数拿不到；这类卡片**不参与**「最低票数」筛选（宁可少筛，不误杀），星级仍以 DOM 为准
- **「评分不足」与「0 星」在 DOM 上分不开** —— 两者都是 5 颗空心星，只能靠快照里的 `star_rating === -1` 区分；
  快照缺失时按「未评分」处理
- 详情页依赖经典服务端渲染 HTML —— **若 Valve 把详情页也改成 React，需重做该部分**

---

## 相关

### 本次 v1.2.0 增强的功能来源（`aggs/` 目录）

v1.2.0 的收藏夹 / 导出 / 备份能力参考了三个同类脚本（见 `aggs/`），按本插件
「零依赖、公开接口、稳定语义锚点」的约定重写：

| 参考脚本 | 吸收的能力 | 未吸收及原因 |
|---|---|---|
| `Steam Workshop Mod Tool.js` | SteamCMD 命令构造（`<APPID>` 占位约定）、卡片悬浮按钮、列表管理器（搜索/筛选/批量导出）、检查更新（对比 `time_updated` 基线） | 每页 400/600（本插件实测只验证到 200 稳定）；收藏到远端合集（走私有语义，未验证） |
| `Steam-Workshop-optimization.js` | 订阅备份/还原（翻页拉取 mysubscriptions） | 翻译简介/评论区（需外部翻译 API，违背零依赖）；经典版界面美化（新版 React SPA 下失效） |
| `Steamcommunity Auto Subscribe.js` | ——（经确认不吸收） | 详情页自动订阅：自动提交操作风险高（误订阅、触发风控），场景小众 |

仓库内另有一个早期的 `steam-zothers-scripts/steam-workshop/Steam-Workshop-Manual-Subscribe-Tool.js`
（Greasy Fork 592041，作者 ooxxme / Gemini 生成，手动填 ID 订阅的小工具）。

**它对本插件的参考价值**：确认了 `POST /sharedfiles/subscribe` 的
`id` / `appid` / `include_dependencies=false` / `sessionid` 参数格式，
本插件的批量订阅即基于此。

**但它有两处不能照抄**：

1. **成败判定不可靠** —— 它只看 `response.ok`。实测未登录时返回
   `HTTP 401 + {"success":2}`，而 Steam 官方 `workshop_functions.js` 用
   `response.success == 1` 判成功（**2 是失败码**）。
   本插件的判定是「HTTP 2xx **且** `success === 1`」。
2. **sessionid 只读 cookie** —— 本插件按 `g_sessionID` → `SESSION_ID` → cookie 依次降级。

详见 [`docs/workshop-enhancer-design.md` §2.2](docs/workshop-enhancer-design.md)。

## 许可

MIT
