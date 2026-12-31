# Steam 展柜上传器（油猴版）

批量把图片 / GIF 上传成 Steam 展柜素材：**创意工坊 · 截图 · 艺术作品 · 精选艺术 · 指南**。
不用 F12，不用控制台代码，不依赖 Steam 网页上传表单。

> 为什么需要它：**2026-12-02 起 Steam 给作品上传表单加了签名**，手工上传或控制台 `$J(...)` 改字段发出去的文件只会变成普通艺术作品，进不了创意工坊展柜 / 截图展柜。本脚本改走 Steam Chat 的客户端连接（和 Steam 客户端自己上传时同一条通道），因此不受该改动影响。

---

## 安装

1. 装 **ScriptCat**（推荐）或 Tampermonkey。
2. 新建脚本，粘贴 `steam-showcase-uploader.user.js` 全文保存（头部 `@require` 的 heic2any 解码组件会由管理器自动下载缓存，仅 HEIC 转码时用）。
3. 打开 <https://steamcommunity.com/chat/> 并确认已登录 Steam —— 面板会出现在右下角。

首次安装后，在任意 steamcommunity 页面右下角也有一个圆形入口按钮，点它直接跳到 Chat 面板。

## 用法

| 步骤 | 说明 |
|---|---|
| 1 | 选展柜类型（创意工坊 5 张 / 截图 2 张 / 艺术作品 2 张 / 精选艺术 1 张 / 指南 1 张） |
| 2 | 拖入或点选图片，可拖拽排序、单独移除；WebP/HEIC/AVIF/BMP 自动转码为 JPG/PNG |
| 3 | 选标题样式：**隐藏标题**（默认，`\t×126` 空白标题）/ 编号 / 文件名 |
| 4 | 选尺寸：**原图**（默认）/ 1920×1080 / 630×500 / 1000×1000 / 1000×2000 / 自定义 W×H；适配模式居中裁切 / 补边 / 拉伸 |
| 5 | 点「开始上传」，逐张显示进度；出错自动暂停，可点「重试失败项」 |
| 6 | 上传完成后点状态栏里的「打开展柜管理」，按顺序把条目放进对应展柜 |

约束：单文件 ≤ **5 MB**（转码/改尺寸后复检，JPG 走质量梯 .92/.85/.78）；**GIF / PNG / JPG** 直传，**WebP / AVIF / BMP** 浏览器原生解码转码，**HEIC** 先试浏览器原生解码、再回退 heic2any（libheif WASM，带 20s 超时兜底）；动图 WebP/AVIF 显式拒绝（请用 GIF）；GIF 尾字节自动 `0x3B → 0x21` 修补且**不参与改尺寸**。格式识别只看魔数不看扩展名。

## 原理

脚本在 Chat 页面直接借用 `window.g_FriendsUIApp.m_CMInterface` 的 **CM WebSocket**，手写 protobuf，按 Steam 客户端的方式完成上传：

```
Cloud.BeginHTTPUpload#1  → 拿云存储 host / path / headers
PUT 文件字节              → GM_xmlhttpRequest 直传（绕开页面 CSP）
Cloud.CommitHTTPUpload#1 → 落盘确认
```

发布环节按展柜分流：

| 展柜 | 云 app | 发布消息 | 结果判定 |
|---|---|---|---|
| 创意工坊 | 767 | `7311`（consumer=480, fileType=0） | `7312` + result 1 + field2 id |
| 截图 | **760** | **`7301` ClientUCMAddScreenshot** + `7302` | result 1 + field3 id |
| 艺术作品 / 精选艺术 | 767 | `7311`（consumer=767, fileType=3） | `7312` + 后续 `PublishedFile.Update#1` 写 1000×1 全高 |
| 指南 | — | `editguide` 页表单自动化 | 跳到 `filedetails` 取 id |

关键工程约束（都在门禁里锁着）：

- **PUT 必须走 `GM_xmlhttpRequest`**：steamcommunity 的 CSP `connect-src` 只放行 Valve 域，页面内 `fetch` / `XHR` 到 `blob.core.windows.net` 一类目标会被直接拦掉。
- **发布不重试**：`7311` / `7301` 超时也可能已经建好条目，重试会产出重复条目。
- **存储落点白名单**：只接受 azure / s3 / google / aliyun OSS 的 `steamcloud*` 主机 + 有限的请求头集合，其余一律视为异常并重新申请。
- **账号守卫**：上传全程校验 steamid，切换账号立即中止。
- **魔数不看扩展名**：实测反例 `.heic` 扩展名实为 WebP，识别一律走内容魔数。
- **元数据默认 1000×1 全高 trick**：高级开关「元数据写真实尺寸」开启后才按真实比例写 7301 / `PublishedFile.Update#1`。

## 与参考实现的关系

| 参考 | 借鉴内容 | 本脚本的差异 |
|---|---|---|
| 「小怪兽QxGs × 大肥鱼」Steam Showcase Uploader（Edge 扩展，闭源） | 五种展柜的参数表、空白标题写法、UI 信息架构 | 油猴单文件、无扩展页、面板走 Shadow DOM |
| **Steam Showcase Helper**（Chrome/Edge 扩展，`nopmeakgeongafdhgmlpllalpcfpedej`） | 截图走 `7301` + 云 app 760、存储供应商白名单 / 头白名单、Begin 重试但不重试发布 | 去掉扩展内的跨进程桥，改 `GM_xmlhttpRequest`；保留同一套校验强度 |
| **Steam Showcase Studio**（[GitHub](https://github.com/Laz1do/steam-showcase-studio)，MIT） | 五大展柜规格口径（506/100/630/766/612）、GIF 尾字节修补、上传前预检思路 | 只做「上传器」，不做切片 / 抠图 / 视频转 GIF（那是制作端的事） |
| Atelier Uploader（Chrome 扩展） | 艺术作品走表单时的 `image_width/height` 去 id 写法（本脚本改用 CM 的 `PublishedFile.Update#1`，不再依赖表单） | — |

## 已知边界

- 依赖 Chat 页的 `g_FriendsUIApp` 内部结构，属**非官方 API**，Valve 改版可能失效（所有走这条通道的工具都一样）。
- 创意工坊 / 截图展柜的文件顺序由上传顺序决定；脚本只负责把文件变成可选项，**不会自动塞进展柜槽位**（Steam 没有公开的装柜接口）。
- 指南展柜为**实验功能**：会新开一个标签页自动填表、加分节、发布，中途别手动关标签页；失败会回写错误到面板。
- 不能绕过 5 MB 与展柜是否已解锁（点数商店购买 / 等级）。
- HEIC 的 EXIF 旋转信息不自动应用（libheif 默认不转方向），横竖颠倒的图请先自行旋转。
- **真 HEIC 在 Steam 页内解码受限**（实测 2026-12-13）：Steam 页 CSP 拦 blob worker，heic2any 的 libheif（pthread 版）worker 被拦后 Promise 永不落定。脚本已改为：先试浏览器原生 HEIC 解码（装了 HEVC 扩展的设备可直接用），不行则 20s 超时后明确提示先转 JPG/PNG。WASM 本身实测可用，被拦的只有 worker。
- 尺寸预设中 1920×1080 有实测锚点（截图展柜渲染比 ≈16:9）；630×500 / 1000×2000 为社区通用候选值。

## 开发与门禁

```bash
node test/run-all.js
```

四段：`node --check` → 加载期冒烟（无 GM/Steam 环境不得抛异常）→ 纯函数单测 29 项（protobuf 编解码 / 存储校验 / GIF 尾字节 / 标题 / 分组 / 魔数 / 尺寸几何 / 超时兜底 / notSent 分类）→ 静态守卫 28 条（含变异自检）。

纯函数在脚本内以 `==SSU-PURE-BEGIN/END==` 标注，测试按标记切片加载，不依赖 DOM 与 jsdom。

视觉核对：`_tmp_showcase/preview/` 下有本地桩页面（模拟 chat 环境 + 假 GM 接口），起 `node preview/serve.js` 后打开 `/chat/` 即可无登录看面板。

## 版本历史

- **0.2.2** — 借鉴 SteamNeko：job sequence 改随机 64 位基准（防同 socket 其他 CM 工具撞号）；发送前拒绝/send 异常标 `notSent`（确定未发出），Begin/Commit/发布三段仅对 notSent 失败自动重试，超时仍不盲重试（可能已建条目）。
- **0.2.1** — 真机 HEIC 实测修复：heic2any 在 Steam 页 CSP 下 worker 被拦会永久悬挂，改为「浏览器原生 HEIC 解码优先 → heic2any 20s 超时兜底」，失败给出可操作提示（先转 JPG/PNG）。
- **0.2.0** — 格式转码（WebP/HEIC/AVIF/BMP → JPG/PNG，魔数识别、动图显式拒绝、5 MB 质量梯复检）；常用尺寸预设 + 自定义 W×H + 裁切/补边/拉伸；「元数据写真实尺寸」高级开关（默认保留 1000×1 全高 trick）。
- **0.1.0** — 首版。四种 CM 展柜（创意工坊 / 截图 / 艺术作品 / 精选艺术）+ 实验性指南展柜；队列、暂停续传、失败重试、拖拽排序、三种标题模式；存储落点白名单与账号守卫。
