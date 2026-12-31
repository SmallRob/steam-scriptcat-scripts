# 艺术作品页增强 —— 分析与设计

> **日期**：2026-10-28
> **基线**：2026-10-28 实地逆向新版 Steam 社区（`steamcommunity.com/app/{appid}/images/`）
> **关联**：`steam-workshop-enhancer`（本文件为其艺术作品页扩展的设计依据）

---

## 0. 结论

**能做，而且比创意工坊浏览页更容易。**

原因很直接：**艺术作品页至今仍是经典服务端渲染 HTML**，类名稳定（`.apphub_Card` / `.apphub_CardContentTitle` / …），
不像新版创意工坊浏览页那样是类名哈希化的 React SPA。
而且条目 id 直接挂在 `data-publishedfileid` 属性上，比从 href 里猜要干净。

数据源也现成：艺术作品条目同样走 `ISteamRemoteStorage/GetPublishedFileDetails/v1`（免 key、CORS 开放），
实测能返回浏览量、收藏数、文件大小、时间戳。

---

## 1. 实地逆向结果

### 1.1 页面形态

| 项 | 实测值 |
|---|---|
| URL | `https://steamcommunity.com/app/{appid}/images/` |
| 渲染 | **经典服务端渲染**（`apphub` 体系），非 React |
| 卡片数（首屏） | 10（`numperpage=10`） |
| 加载方式 | 无限滚动（`InfiniteScrollingCheckForMoreContent`） |
| 全局变量 | `g_AppID`、`currentPage`、`g_sessionID` |
| 弹窗 | 点卡片弹 modal（`data-modal-content-url` → `filedetails/?id=X`） |

### 1.2 稳定锚点（可安全依赖）

```html
<div class="apphub_Card modalContentLink interactable ugc"
     id="apphub_Card_3824602458"
     data-appid="440"
     data-publishedfileid="3824602458"
     data-modal-content-url="https://steamcommunity.com/sharedfiles/filedetails/?id=3824602458">
  <div class="apphub_CardContentClickable">
    <div class="apphub_CardContentTypeContainer">
      <div class="apphub_CardContentType">Artwork</div>
    </div>
    <div class="apphub_CardContentPreviewImageBorder">
      <div class="apphub_CardContentMain">
        <img class="apphub_CardContentPreviewImage" src="..." srcset="..." width="1024" height="1507">
      </div>
    </div>
  </div>
  <div class="apphub_CardMetaData">
    <div class="apphub_CardControls">
      <a onclick="PublishedFileVoteUp(3824602458);" id="vote_up_3824602458">…</a>
      <a onclick="PublishedFileVoteDown(3824602458);" id="vote_down_3824602458">…</a>
      <a onclick="PublishedFileAward( '3824602458', 3 )">…</a>
    </div>
    <div class="apphub_CardRightData">
      <div class="apphub_CardRating rateUp withRateButtons">106</div>
      <div class="apphub_CardCommentCount">1</div>
    </div>
  </div>
  <div class="apphub_CardContentTitle ellipsis">The train made a boom.</div>
  <div class="apphub_CardContentAuthorBlock tall">
    <div class="apphub_friend_block" data-miniprofile="143182087">
      <div class="apphub_CardContentAuthorName online ellipsis"><a href="…">作者名</a></div>
      <div class="apphub_CardContentMoreLink ellipsis"><a href="…">View artwork</a></div>
    </div>
  </div>
</div>
```

**实测确认**（TF2 appid=440）：

| 断言 | 结果 |
|---|---|
| 卡片带 `data-publishedfileid` | 10/10 ✅ |
| 卡片带 `data-modal-content-url` | 10/10 ✅ |
| `.apphub_CardContentTitle` 存在 | ✅ |
| `.apphub_CardRating` 存在 | ✅ |
| `.apphub_CardCommentCount` 存在 | ✅ |
| `.apphub_CardContentAuthorName` 存在 | ✅ |
| `.apphub_CardContentType` = "Artwork" | ✅ |

### 1.3 图片 URL 的特殊性

艺术作品的图片 URL 与创意工坊**形态不同**：

```
艺术作品：?imw=1024&&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false
创意工坊：?ima=fit&impolicy=Letterbox&imcolor=%23000000&imw=322&imh=322&letterbox=true
```

注意艺术作品是 **`&&` 双 ampersand**，且**没有 `imh`**。

⚠️ 因此**不能用正则删 `imw`** —— 删完会留下 `?&&ima=...`，实测 **404**：
`.../HASH/&&ima=fit&...` → 404。

正确做法（本插件已采用）：**用 URL 解析**，按 `&` 切分后过滤掉 `imw` / `imh`，再拼回。
空片段会被过滤掉，`&&` 自然消失。

实测分辨率对比（同一张艺术作品，id=3824602458）：

| 形态 | HTTP | 体积 | 尺寸 |
|---|---|---|---|
| 页面默认 `?imw=1024&&ima=fit&...` | 200 | 280 KB | — |
| `srcset` 里的 `?imw=1920&&ima=fit&...` | 200 | 893 KB | — |
| **本插件去 imw 后** `?ima=fit&...` | **200** | **707 KB** | — |
| 完全无参数（纯原图） | 200 | 1.84 MB | 1908 × 2808 |
| ❌ `&&ima=fit&...`（正则误删） | **404** | — | — |

> 艺术作品的 `srcset` 本来就给了 320/640/1024/1920 四档，浏览器按视口选。
> 但**卡片默认 `src` 只有 1024 档**，点开大图时仍可能不够清晰。

### 1.4 无限滚动机制

```html
<form method="GET" id="MoreContentForm1" action="https://steamcommunity.com/app/440/homecontent/">
  <input name="p" value="2">            <input name="artpage" value="2">
  <input name="numperpage" value="10">  <input name="browsefilter" value="trend">
  <input name="appHubSubSection" value="4">
  <input name="searchText" value="">    <input name="l" value="english">
</form>
```

`apphub_home.js` 的 `CheckForMoreContent()` 用 Prototype 的 `Ajax.Request` 提交该表单，
把返回的卡片追加进 `#AppHubCards`。

→ **增强必须挂在 `MutationObserver` 上**（和创意工坊浏览页同款问题），但这里的容器是
`#AppHubCards`，比 React 的虚拟 DOM 简单得多。

### 1.5 file_type 枚举（交叉验证）

实测不同页面的 `PublishedFileAward(id, N)` 第二参数：

| 页面 | file_type |
|---|---|
| 艺术作品 `/images/` | **3** |
| 截图 `/screenshots/` | **5** |

对照 Greasy Fork 542479 脚本里写的：`workshop=0` / `artwork=3` / `screenshot=5` / `guide=9` —— **完全一致**。
这说明该脚本作者对 file_type 的了解是准确的。

---

## 2. Greasy Fork 542479 脚本分析

### 2.1 它是什么

「Steam 展柜自定义快速工具」，作者 `Your name`（未填），v1.0，@require jQuery 3.6。
两个功能：

1. **个人主页**（`/id/*/`）→ 「展柜工具」下拉 → 用 `GM_openInTab` 打开 1/3/5/9 个
   `https://steamcommunity.com/sharedfiles/edititem/767/3/` 编辑页（后台标签页）。
2. **编辑页**（`/sharedfiles/edititem/767/3/`）→ 「快速代码」下拉 → 复制一段 jQuery 片段，
   让用户粘贴到 Console 执行。

### 2.2 它的核心价值：揭示了 UGC 编辑页的表单字段

这是它**唯一真正有参考价值**的部分 —— 它等于公开了「怎么绕过发布表单的类型限制」：

```js
// 无名代码：把标题填成 126 个 Tab（绕开空标题校验）
v_trim=_=>{return _},$J('#title').val(' \n'+Array.from(Array(126),_=>'\t').join(''));

// 艺术作品代码：清掉宽高输入框的 id（绕开前端校验），并设为 1000×1
$J('#image_width').val(1000).attr('id',''),$J('#image_height').val(1).attr('id','');

// 创意工坊代码：改类型与可见性
$J('[name=consumer_app_id]').val(480);$J('[name=file_type]').val(0);$J('[name=visibility]').val(0);

// 指南代码：file_type=9
// 屏幕截图代码：file_type=5 + 宽高 hack
```

由此可确认编辑页的表单结构：

| 字段 | 说明 |
|---|---|
| `#title` | 标题 |
| `#image_width` / `#image_height` | 图片宽高（带 id 前端校验，删 id 可绕过） |
| `[name=consumer_app_id]` | 归属游戏（`480` = Spacewar，Steam 内部占位应用） |
| `[name=file_type]` | 类型（0 工坊 / 3 艺术作品 / 5 截图 / 9 指南） |
| `[name=visibility]` | 可见性（0 公开） |

⚠️ **实测限制**：编辑页**需登录**才能访问（未登录会 302 到
`/login/home/?goto=%2Fsharedfiles%2Fedititem%2F767%2F3%2F`），
所以我**无法在未登录态实测这些字段名**。上面的字段名来自该脚本的代码，**未经我独立验证**。

### 2.3 它的缺陷（不能照抄）

| 缺陷 | 说明 |
|---|---|
| **要求用户手动粘 Console** | 复制代码 → F12 → Console → 粘贴回车。这不是「一键」，体验很差 |
| **依赖 jQuery 3.6 @require** | Steam 页面已带 jQuery 1.11.1 + Prototype；再引 jQuery 3.6 会**覆盖全局 `$`**，可能与 Steam 自身代码打架 |
| **`@author Your name` 未填** | 元数据不完整 |
| **硬编码 `767/3`** | 编辑页路由写死，Steam 改路由即失效 |
| **「插件冲突检查」逻辑近乎无效** | 用 `[id*="steam"]` / `[class*="steam"]` 这类宽泛选择器，几乎必然误报 |
| **`fa fa-magic` 图标** | 依赖 Font Awesome，Steam 新版页面未必引入 |
| **一次开 9 个标签页** | `GM_openInTab` × 9，激进 |

### 2.4 对本插件的参考价值总结

| 用途 | 价值 |
|---|---|
| 确认 `file_type` 枚举 | ✅ 高（已被我交叉验证） |
| 揭示编辑页表单字段名 | ⚠️ 中（未独立验证，且需登录态） |
| 「快速代码」交互模式 | ❌ 低（手动粘 Console 是反模式） |
| jQuery @require | ❌ 负（不要引） |
| 视觉设计 | ⚠️ 低（样式可参考，但应走仓库既有暗色玻璃主题） |

**结论**：它的价值在于**提供了编辑页的表单知识**，而不是代码本身。
若要实现「一键发布为不同类型」，正确做法是**直接在页面内改表单并自动提交**，
而不是让用户复制粘贴到 Console。

---

## 3. 艺术作品页可增强点

按「价值 × 可行性」排序：

| # | 功能 | 价值 | 可行性 | 说明 |
|---|---|---|---|---|
| **A1** | **原图下载 / 一键存图** | ★★★★★ | 高 | 卡片图默认只有 1024 档，实测原图可达 1908×2808 / 1.8 MB。加「下载原图」按钮 |
| **A2** | **批量选择 + 批量下载** | ★★★★★ | 高 | 同上，多选后逐个触发下载；配合 `GM_download`（若可用） |
| **A3** | **卡片数据增强** | ★★★★☆ | 高 | 补浏览量 / 收藏数 / 文件大小 / 更新时间（API 现成） |
| **A4** | **预览图升级** | ★★★★☆ | 高 | 去 `imw` → 实测 280 KB → 707 KB |
| **A5** | **图片尺寸信息** | ★★★☆☆ | 高 | 显示真实像素尺寸（原图 1908×2808，页面不显示） |
| **A6** | **一键复制作品链接** | ★★★☆☆ | 高 | |
| **A7** | **按作者/评分/大小排序** | ★★★☆☆ | 中 | 本页排序（客户端重排） |
| **A8** | **每页条数可调** | ★★☆☆☆ | 中 | 改 `numperpage` 参数 + 重新请求 `homecontent/` |
| **A9** | **搜索框** | ★★☆☆☆ | 中 | 页面有 `searchText` 参数但没输入框 |

### 3.1 推荐落地方案

**方案 A：并入现有 `steam-workshop-enhancer` 插件**（推荐）

理由：
- 数据源完全相同（`GetPublishedFileDetails`）—— 复用现有缓存层、批量请求、限流容错
- 用户心智一致：「Steam 社区内容增强」
- 现有插件已具备 MutationObserver 幂等挂载、SPA 路由处理、限流容错等基建

改动范围：
- `@match` 增加 `https://steamcommunity.com/app/*/images*` 与 `/screenshots*`
- 新增 `pageKind()` 分支 `'artwork'`
- 新增 `scanArtworkCards()`（用 `.apphub_Card` + `data-publishedfileid`）
- 复用 `renderCardStats()` 的数据条样式（但 apphub 卡片结构不同，需独立渲染函数）
- 新增下载按钮注入 + 批量下载面板

**方案 B：独立插件** —— 不推荐，重复造数据层与缓存。

### 3.2 与创意工坊浏览页的差异（实现时必须注意）

| | 创意工坊浏览页 | 艺术作品页 |
|---|---|---|
| 渲染 | React SPA，类名哈希化 | 经典 SSR，类名稳定 |
| 条目 id 来源 | `a[href*="filedetails/?id="]` | `data-publishedfileid` 属性 |
| 卡片容器 | 需启发式判定（含缩略图+放大镜） | `.apphub_Card` 直接给出 |
| 加载方式 | 换页 / URL 参数 | **无限滚动**（追加 DOM） |
| 条目详情 | 独立页面 | **modal 弹窗**（`data-modal-content-url`） |
| 图片参数 | `imw` + `imh` | `imw`（**无 imh**），且用 `&&` |

---

## 4. 待验证项

| 项 | 状态 |
|---|---|
| 编辑页表单字段名（`#title` / `[name=file_type]` 等） | ⚠️ 来自 GF 脚本，**需登录态验证** |
| `GM_download` 在目标浏览器可用性 | 需验证（Chrome 需在扩展详情页开启「下载文件」权限） |
| 批量下载是否触发浏览器多文件下载拦截 | 需实测（Chrome 会拦截 >10 个的批量下载） |
| `homecontent/` 接口的 `numperpage` 上限 | 需实测 |

---

## 5. 参考来源

- Greasy Fork 542479「Steam 展柜自定义快速工具」：<https://greasyfork.org/zh-CN/scripts/542479>
- Steam 社区作品编辑页：<https://steamcommunity.com/sharedfiles/edititem/767/3/>（需登录）
- Steam 社区 apphub 首页脚本：<https://community.fastly.steamstatic.com/public/javascript/apphub_home.js>
- 本仓库 `steam-workshop-enhancer/docs/workshop-enhancer-design.md`（创意工坊侧实测记录）
