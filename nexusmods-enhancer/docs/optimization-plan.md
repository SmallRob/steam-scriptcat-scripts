# nexusmods-enhancer 优化与二开合并方案

> **状态（2026-12-12）：已实施，落在 v1.4.0 / v1.5.0**。S0/S1/S2/S4 完成；S3 样式沿用二开既有规则，未另起视觉改造。
> 二开原文件归档在 `reference/nexusmods-download-enhancer-e8.js`（不再作为可安装副本）。
> **v1.5.0 追加**（借鉴 ScriptCat 9546 的传输层机制，原件存 `reference/nexus-mods-downloader-9546.user.js`）：
> §七 里的「429 读 Retry-After」「图片并发 2」「取消按钮」已落地；
> 另新增分段 Range + 停滞看门狗 + 退避重试、速度/ETA/总进度、未完成断点提示、账号档位、列表页「本页更新」。
> **未采纳**：aria2 远程通道（需用户自备 RPC）；「按目标目录同名文件大小续传」（缺 url/etag 凭证）。

> 分析对象：`nexusmods-enhancer.user.js`（v1.3.3，3833 行）
> 参考对象：`download-enhancer/nexusmods-download-enhancer.js`（v1.6.4，5565 行）
> 结论面向实施，按 P0/P1/P2 排序。行号均指当前工作区文件。

---

## 一、结论

1. **二开不是另一个脚本，而是原版 1.3.3 的增量补丁**：`+1783 / -51` 行，其中约 1290 行集中在下载段，其余是设置面板、样式、state 与菜单。合并成本低，**不应两线并行维护**。
2. 二开真正值钱的是 6 个机制（FS 通道、OPFS 断点、定名链路、可见性守卫、已下载三源合并、集中设置），不是它新增的 1800 行代码本身。
3. 原版最大的缺陷不是功能缺失，而是 **SPA 路由未接管** 与 **零测试**。前者会让下载面板显示上一个 mod 的文件列表，属于会下错文件的 P0。
4. 两版共用同一批 DOM id（`#nme-dock` / `#nme-fab-card` / `#nme-dl-bar` / `#nme-panel`）与同一配置键 `nme.cfg`，**同时安装会互相早退、双份 observer、双份菜单**。合并后必须只保留一份，namespace 回到 `nexusmods-enhancer`。

---

## 二、差异盘点

| 区块 | 原版 | 二开 | 处置 |
| --- | --- | --- | --- |
| 头部 / 配置 | 383 行 | +`GM_download` `unsafeWindow` `@connect staticdelivery`、+3 配置项 | 吸收；删 `dlImagesWithMod` |
| 下载段 | 560 行 | 2125 行 | 整段吸收后修正（见 §四） |
| AI 配置弹窗 | 70 行 | 182 行（改设置面板，三区） | 吸收并扩展 |
| 样式 | ~260 行 | +40 行（`.nme-cfg-*` `.nme-dl-opt` `.nme-dl-prog-*` `.nme-dl-done`） | 吸收 |
| state | 25 字段 | 未声明新字段（动态挂 `dlRootHandle` 等） | 补齐声明 |
| 菜单 | 10 项 | 12 项（+归档自测、+脚本设置） | 收敛到 6 项 |
| 其余段 | — | 仅零星增量（AI 配置兼容层、state 注释），无功能分叉 | 无需合并 |

结论：不存在"两边各改一处需要手工对齐"的冲突，合并 = 用二开的下载段与设置面板替换原版同名段，再修正下列问题。

---

## 三、二开值得集成的机制（按价值排序）

| # | 机制 | 关键点（代码位置） | 为什么必须留 |
| --- | --- | --- | --- |
| 1 | File System Access 直写 | `dlWriteUrlToFile` / `dlEnsureRoot` / `dlSaveToRoot` | **唯一能保证建目录的通道**。`GM_download` 的 `name` 带 `/` 是否建子目录取决于管理器，实测有环境直接落在下载根目录 |
| 2 | OPFS 断点续传 | `dlDownloadViaOpfs`（Worker + `createSyncAccessHandle`） | 慢速通道下单文件几十分钟，网络抖动即从头再来。实测主线程 `createWritable` 不 close 时目标文件恒 0 字节，OPFS 才实时落盘 |
| 3 | 落盘定名链路 | `dlPickFileNameFromParts`：Content-Disposition → 重定向后 URL 末段 → 提示名 | Nexus 的 `file.name` 常无扩展名；下载地址是 302 接口，直链末段没有真名，只有跟完重定向才有 |
| 4 | 可见性守卫 | `dlRunWithVisibilityGuard` + `dlAbortCurrentFetch` | 后台冻结会让 fetch 以"网络错误"收场；主动 abort 后回前台按断点重入，用户无感 |
| 5 | 已下载三源合并 | `collectDownloadedFilesFromPage` + `dlLocalDoneLoad` + `viewerDownloaded` | 站点只在文件页给文件级状态；本机记录补任意页面；mod 级字段补"下过但不知道哪个文件" |
| 6 | 集中设置面板 | `openSettings('download'\|'ui'\|'ai')` | 原版把 6 类开关摊在 GM 菜单里，菜单已 11 项；集中后菜单可砍到 6 项 |
| 7 | 行内独立进度 | `rowProgressUi` + `fmtProgressBar` | 并发下载时单一状态行会互相覆盖；行内进度天然隔离 |

---

## 四、二开不能照搬的 6 处

| # | 问题 | 证据 | 修法 |
| --- | --- | --- | --- |
| 1 | **每块 flush + 每块写 GM 存储**，大文件写放大 | `DL_OPFS_WORKER_SRC` 每块 `handle.flush()`（2291）；`dlResumeSave` 在 chunk 循环内（2519） | flush 改 4MB 或 2s 节流，`close` 前必 flush；断点记录同样节流，另在 `visibilitychange` 强制落一次 |
| 2 | **进度写进日志区**，80 行上限被冲爆 | 合集 `log: dlLog('    '+text)`（3687），而 `archiveDownload` 每 500ms 调一次 log（2905） | 进度只走 `#nme-dl-status` 与行内进度条；`dlLog` 仅记录状态迁移（开始/续传/完成/失败） |
| 3 | **"已下载"= 已触发** | `markDl` → `dlLocalDoneMark`（3436/3445），而 `a[download]` 路径只 click 一次 | 记录分三级：`started` / `completed`（GM onload、FS 写完）/ `verified`（size 校验）。UI 只对后两级打「已下载」 |
| 4 | **管理器能力未检测** | `downloadMode:'browser'`（ScriptCat 私有）；`dlHasDownloadApi` 只看函数存在（2678） | 读 `GM_info.scriptHandler`：ScriptCat 传 `downloadMode:'browser'`；Tampermonkey 忽略该字段但原生流式；**Violentmonkey 的 GM_download 走 blob，大文件进内存** → 该环境强制走 FS 通道并提示 |
| 5 | **登录判断仍读沙箱 window** | 二开已 `@grant unsafeWindow`，`isLoggedIn` 仍用 `window.USER_ID`（原版 1567，二开同） | 统一 `pageWin()`，优先 `unsafeWindow.USER_ID`，退化为 `/users/myaccount` 探测 |
| 6 | **死代码/兼容残留** | `forceImages` 恒为 undefined（2932）；`dlImagesWithMod` 只判不读（3961）；`DL_SELFTEST_*` 硬编码测试图 | 删除；自测目标改为"写到 `<根>/NME自测/`"并允许配置 |

补充风险（非代码错误，需写进 README）：OPFS 断点记录只校验 ETag；CDN 不返回 ETag 时，**同名同大小的旧 `.part` 会被拼进新文件**。修法：断点记录存 `url`，URL 变化即作废；结束仍以 `written === total` 兜底。

---

## 五、原版自身技术债

### P0（会出错，不是体验问题）

| 问题 | 位置 | 影响 | 修法 |
| --- | --- | --- | --- |
| SPA 路由未接管 | `getContext()` 仅 init 调一次（3708）；`mountFab` 只按 `ctx.mode` 判重建（1142）；`mountDetailDownload` 见 `#nme-dl-bar` 即早退（1706） | 站内从 mod A 跳到 mod B，下载面板仍是 A 的文件列表 → 点"一键下载"下错文件 | 面板打 `data-key="detail:domain:modId"`；URL 变化（`popstate` + 定时比对 + body observer 兜底）时对比 key，不一致则卸载重建 |
| 登录判断不可靠 | 1567 | `USER_ID` 在沙箱里常 undefined → 直接返回 true，前置校验形同虚设 | 见 §四-5 |
| 批量"成功"无确认 | 原版 `startCollectionDownload` | 浏览器拦截多下载 / 用户取消后仍写历史 → 下次全部跳过 | 见 §四-3 |

### P1（性能与体验）

| 问题 | 位置 | 修法 |
| --- | --- | --- |
| 每次 DOM 变更全树中文化 | 3731 / 3788 | 只处理 `MutationRecord.addedNodes` 子树；水合门控保留 |
| `clearBadges` 全量 `querySelectorAll` | — | 按 `[data-nme-badged]` 作用域清理，或记录插入节点引用 |
| 批量下载双 `confirm` | `startCollectionDownload` | 合并为一个面板内确认 + "记住本次选择" |
| 暂停/冷却轮询 | 500ms / 1s 循环 | 改 Promise + `visibilitychange`，页面后台不空转 |
| AI 缓存 key 不含筛选 | `tr./an.` + domain + modId | key 加 `sortBy/sortDir/页码/筛选摘要`，否则换排序仍命中旧解读 |

### P2（结构）

- 3833 行单文件、无分层；`#nme-*` 模板字符串在详情/合集两处重复（`mountDetailDownload` / `mountCollectionDownload` 的 head/actions/status 结构）。
- 下载状态用 `dlRunning/dlPaused/dlStop` 三个 bool 表达，组合状态有 8 种，实际只有 4 种合法 → 改单一 `dlState: 'idle'|'running'|'paused'|'stopping'`。
- 无 `node --check`、无测试（仓内 AGENTS.md 要求门禁）。

---

## 六、集成方案

### 6.1 版本与命名

- 基线：原版 1.3.3 → **1.4.0**（新增下载归档能力，minor）。
- `@namespace` 回到 `nexusmods-enhancer`；`@author SmallRob, EIGHTfs`；头部注释保留二开的 MIT 溯源段。
- 二开文件移入 `nexusmods-enhancer/reference/`（与现有 `reference/` 一致），不再作为可安装副本分发；README 增加"从 1.6.4 合并"的迁移说明（配置键相同，无需迁移）。

### 6.2 实施顺序（每步可独立提交、可回滚）

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| S0 | 路由接管（`data-key` + URL 观察）、`pageWin()` 登录判断、state 补字段 | 站内 A→B 跳转后面板文件列表随 mod 变化；未登录时批量按钮禁用 |
| S1 | 下载段整段替换为二开实现，落地 §四 的 6 处修正 | 单文件：选目录→写入→行内进度→已下载；断网重试从断点续；合集 3 个文件跑完日志不超过 20 行 |
| S2 | 设置面板替换 + 菜单收敛（视图/中文化/徽章/跳过等待/设置/历史，6 项） | 菜单项 ≤ 6；面板三区可保存、可回填、需刷新项有提示 |
| S3 | 样式合并 + 视觉自检 | 详情页/合集页浮层不遮挡、窄屏不溢出（Edge headless 截图对照） |
| S4 | 门禁与文档 | `node --check` + 单测全绿；README §3.6 / §七（v2 规划里"不做本地文件系统"的结论要改写）同步 |

### 6.3 目标内部结构（仍是单文件分发）

```
头部（元数据）
core/      纯函数：清洗、定名、区间解析、历史解析、格式化   ← 全部可单测
platform/  能力探测、页面上下文、GraphQL、AI、下载通道
ui/        面板、浮层、进度、设置、toast
boot/      路由、水合、observer、菜单
```

不引入构建步骤（当前仓内其它油猴脚本均为单文件直发）；分段只为可测试与可读，后续若要拆模块再上内联构建。

---

## 七、超出两版的增强项（建议随 1.4.x 分次上）

| 增强 | 价值 | 依赖 |
| --- | --- | --- |
| 目录模板可配 `{game}/{mod}`、`{version}`、`{category}` | 不同玩家的归档习惯差异大 | 现有 `archiveFolderPath` 改模板渲染 |
| 队列持久化（刷新后恢复合集队列与游标） | 合集几百个文件，中途刷新即丢进度 | 现有 `nme.dlhistory` 扩展为 `{queue, index}` |
| 重名策略（覆盖/跳过/改名）+ 版本子目录 | `conflictAction:'uniquify'` 会堆 `(1)(2)` | `dlSaveToRoot` 增加存在性检查 |
| 429 读 `Retry-After` | 现在固定冷却 5 分钟，过保守 | `DlError` 带 `retryAfter` |
| 图片并发 2（可配） | 图库十几张串行 400ms 间隔太慢 | 统一任务队列 |
| 列表卡片标「已下载」 | 二开只做到详情页文件行 | GraphQL `viewerDownloaded` 已在 mod 查询中 |
| 取消按钮 | `AbortController` 已有，只差 UI | `dlVisibilityController` 提升为任务级 |
| 下载完成 size 校验 | 防止 CDN 截断写出坏压缩包 | `getFile().size` 对比 total |

---

## 八、验证门禁（必须新建）

1. `node --check nexusmods-enhancer/nexusmods-enhancer.user.js`。
2. 纯函数单测 `nexusmods-enhancer/test/*.test.js`，至少覆盖：
   `sanitizeFolderName`（点结尾/超长/非法字符）、`sanitizeFileName`（截断保扩展名）、
   `dlPickFileNameFromParts`（CD、URL、hint 优先级）、`dlStartFromContentRange` / `dlTotalFromContentRange`、
   `archiveFolderPath`（无游戏名不造占位目录）、`fmtProgressBar`、`parseHistText`（三种日期格式）、
   `normalizeFileName` / `isFileDownloaded`（fileId 优先、名字兜底）。
3. **变异验证**：故意让 `sanitizeFileName` 截断丢扩展名、让 `dlPickFileNameFromParts` 优先用 hint，
   确认对应断言变红；否则测试等于没写。
4. 真机冒烟（手动清单）：ScriptCat + Tampermonkey 各一次；Chrome/Edge；未选目录 / 已选目录 / 授权过期三态。

---

## 九、风险与边界

- **不要承诺"一定能建文件夹"**：GM_download 通道受管理器与浏览器"每次询问保存位置"设置影响；FS 通道受用户授权与浏览器重启影响。UI 必须按通道显示实际落点。
- **FS 通道不抗页面跳转**：大文件下载中离开页面即中断（断点仍在，回来可续）。README 需明确。
- **批量下载条款风险**：二开沿用了原版的 confirm 文案，合并后保留。
- **两个脚本不要同装**：合并版发布后，旧 1.6.4 应提示卸载（同 id/同键）。
