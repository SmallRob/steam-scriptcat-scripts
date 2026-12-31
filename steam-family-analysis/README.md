# Steam 家庭库游戏分析

扫描 Steam 家庭库，在商店页标记「家庭库已有 / 家庭共享 / 进包」，并把整份共享库变成可分析的数据面板。

## 功能一览

| 模块 | 说明 |
|---|---|
| 商店页标记 | Steam 商店 / Keylol（含 SteamDB tooltip）标注家庭库已有、家庭共享、进包状态 |
| 贡献分布 | 家庭概览四卡（共享总数 / 人均贡献游戏数 / 全家共有≥3人 / 近30天新增）、成员贡献占比、共享分布详情（含 3/4/5/6 人共有分层）、我的贡献与最近贡献 |
| 增长趋势 | 按月入库趋势、成员累计曲线、近 90 天入库对比 |
| 价值洞察 | 共享库总价值、实付与省幅、人均贡献、性价比 |
| 成员洞察 | 活跃度分级、共同游戏矩阵（行列头成员头像）、成员画像、**成员贡献打分**（三种口径 + CSV 导出） |
| 购买动态 | 入库流水、封面视图、年份筛选（与热力图年份联动）、按购买人筛选、独占筛选 |
| 游玩动态 | 近 2 周游玩排行、成员时长进度、Top 20 浮窗 |
| 入库热力图 | 家庭 / 成员入库日历，可选时间窗；年份条 + 年度入库分析（HERO/KPI/月度节奏/成员贡献/Top 入库/历年回顾） |
| 家庭愿望单 | 去重总数、家庭已有命中、多人想要、折扣 / 年度大作筛选 |
| 共享预测 | 我的可共享（四列封面 + 分页 + 列表视图 + 24h 冷却）；好友库预测（新增 / 重复 / 不可共享 + 加入收益） |
| 通用能力 | 头部成员 Hero（头像栈 + 溢出 +N + 已解析徽章，不含在线状态）、统一头像栈组件、全局搜索（中文 / 拼音 / 英文）、游戏详情浮窗、全库 CSV / JSON 导出 |

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [ScriptCat](https://scriptcat.org/)。
2. 打开 GreasyFork 脚本页 →「安装此脚本」。
3. 打开 Steam 商店页，点右上角脚本菜单 →「家庭库分析」。

## 使用

- **首次使用**：打开面板 →「现在扫描家庭库」；之后刷新会增量更新。
- **共享预测**：默认展示你能共享的游戏，点「借出」开始 24 小时冷却；「好友库预测」可粘贴 SteamID64 / 好友码 / 主页链接，或点「好友」从家庭成员 / 好友中多选。
- **API Key（可选）**：家庭组 / 共享库 / 成员昵称头像默认走 Steam 商店页登录态（同源 `/um` 浏览器 API，无需 API Key）；**成员游玩时长（游玩动态 / Top 20 / 价值洞察 / 时长加权）在 v2.39.1 后优先走 API Key 通路**（Steam 已移除页面 webapi_token 且 /um 对家庭成员不返回时长），建议在「共享预测 → 好友库预测 → 设置」里填一次 Web API Key；不填时仍会按 /um → 登录态兜底下探。填一次后头像会写入本地缓存，之后不填也能复用。
- **导出**：贡献分布页可导出全库 CSV / JSON。

## 权限与隐私

- 仅访问 Steam 商店 / 社区 / Web API、Keylol、Barter.vg 等必要域名。
- 家庭库、冷却记录、头像缓存、API Key 全部保存在本地（GM 存储 + IndexedDB），不上传任何服务器。
- API Key 只用于 Steam Web API，可随时在设置里清除。

## 开发与验证

- 静态门禁：`node test/test-v2.35-fit-analysis.js`
- 成员打分门禁：`node test/test-v2.39-member-score.js`（纯函数 + 接线守卫 + 变异自检 + 渲染冒烟，无需 jsdom）
- 成员 Hero / 头像栈门禁：`node test/test-v2.43-member-hero.js`（纯函数 + 真实头像组件集成 + 接线守卫 + 8 项变异自检，无需 jsdom）
- 年度入库分析门禁：`node test/test-v2.42.0-family-yearly-acquisition.js`（纯函数 + 接线守卫 + 8 项变异自检，无需 jsdom）
- 捆绑包拥有汇总门禁：`node test/test-v2.41.0-bundle-own-summary.js`（纯函数 + 接线守卫 + 3 项变异自检 + jsdom DOM 冒烟；未装 jsdom 自动跳过 DOM 段）
- 捆绑包条带堆叠级联回归：`node test/test-v2.40.3-bundle-preview-stack.js`（运行时提取 faFlagCss + 迷你级联引擎，含变异自检）
- DOM 冒烟：`NODE_PATH=<jsdom> node test/test-v2.35-fit-dom.js`、`NODE_PATH=<jsdom> node test/test-v2.36-share-tab.js`（未装 jsdom 自动跳过）
- 版本历史见下方 Release Notes。

---

## 发布说明（Release Notes）

### v2.44.0 — 愿望单高亮家庭组已有游戏 + 新版 SSR 页身份/水合根修

> 更新日期：2026年12月30日

- **背景与根因（sctl 真机侦察 `edge-87f0`）**：用户反馈在愿望单页看不到「家庭组已有」标记、需借助
  「Steam 家庭库已有游戏标记」等第三方脚本。实测新版愿望单（`steamcommunity.com/.../wishlist/` 302 跳转至
  `store.steampowered.com/wishlist/id/...`）已改为 React 19 SSR 页面，触发本脚本两处底层闸门失效：
  1. **登录身份缺失**：页面无 `g_AccountID`、无 `#application_config` → `faAccountID=0` → 主 IIFE 在
     `if(faAccountID == 0){return;}` 提前退出，愿望单扫描器与 `faScanCards` 全部未注册；且 `init()` 内的
     `plug` / `plugWishlistSibling` 因下述水合检测失效也从未执行。
  2. **React 19 水合误判**：`faIsReactHydrated()` 只查 `#StoreTemplate` 上的 `__reactContainer$`，
     而 React 19 SSR 的 `__reactContainer$` 挂在 `document` 上、`#StoreTemplate` 只有 `__reactFiber$`，
     官方水合完成标志是 `window.SSR.hydrated === true` → 原判定永远 `false`，60s 超时后放弃扫描。
- **底层修复**：
  - 账号身份兜底：从 `unsafeWindow.SSR.loaderData` 的 `currentUserLinkDetails.public_data.steamid`
    （登录用户本人，非愿望单主人）或顶栏本人通知链接 `/profiles/<sid64>/notifications|home/invites`
    解析 SteamID64 并精确换算 `accountid32`（BigInt），补齐 `steamid` 与空的 `saves.steamid`；
    主 IIFE 闸门放宽为 `faAccountID == 0 && !steamid` 才退出。保留 `application_config` / `g_AccountID`
    第一优先级与 `test-v2.34` 切片兼容。
  - 水合判定：优先认 `SSR.hydrated`（`true` 即放行，`false` 明确继续等待），无 SSR 标志时回退检查
    `rootEl` / `document` / `document.documentElement` 上的 `__reactContainer$` / `_reactRootContainer`。
- **愿望单家庭组已有高亮**（参考「Steam 家庭库已有游戏标记」的 `addflag` 思路并适配新 React DOM）：
  - **行级高亮**：家庭组其他成员拥有的愿望单行加 `.fa-wl-fam-row`（左侧 3px 紫色竖条 + 轻量紫色渐变底光），
    本人已拥有的行（`state='self'`）沿用 Steam 原生展示，不重复打紫色标记。
  - **封面文字旗帜**：在 288×135 封面链接右上角复用 `addflag` 单源输出紫色「家庭共享」文字徽章
    （tooltip 列出拥有成员昵称），并保留进包角标；紧凑文本行无封面链接时回退左上角小胶囊徽章。
  - **全量汇总 + 淡化筛选条**：在虚拟滚动列表外层容器**之前**注入 `#fa-wl-fam-bar`
    （不进入 React 列表子节点数组，带 `data-fa-plugin-ui` 防观察器自激）。数据取自 `window.SSR`
    的 `WishlistSortedFiltered` 全量 `items`（实测 1,417 款全量统计，而非仅当前渲染的十几行）：
    展示「家庭库已有 X / N 款 · 他人共享可玩 Y 款」，并提供「淡化非家庭共享」开关（只调 `opacity`，
    不用 `display:none`，不破坏虚拟滚动高度）与「关闭/重新开启愿望单高亮」。未扫描家庭库时提供一键「扫描家庭库」。
  - **设置持久化**：新增 `settings.wishlistFamilyHighlight`（默认 `true`）、`settings.wishlistFamilyDimOthers`
    （默认 `false`），受总开关 `settings.enableStoreMarking` 约束；「我的家庭库」面板顶部新增
    「愿望单高亮」开关，面板与愿望单页开关均即时生效无需刷新。
- **验证**：新增 `test/test-v2.44.0-wishlist-family-highlight.js`（纯函数 + 账号/水合切片沙箱执行 +
  jsdom 虚拟滚动 DOM 冒烟 + 静态接线守卫 + 多项变异自检）；并用 `sctl` 在真实浏览器实测高亮、滚动、
  筛选淡化、开关持久化与原生布局无损。

### v2.43.0 — 家庭成员 Hero 条 + 统一头像栈 + 家庭概览四卡

> 更新日期：2026年12月25日

- **头部成员 Hero**：标题栏纯文字摘要（「Steam 家庭组 · N 名成员 · M 个共享游戏」）替换为
  头像栈（最多 5 个 + 溢出 `+N`）+ 成员/共享数 + 「已解析 N/M」徽章；无 API Key / 断网时
  头像自动回退首字色块，1.2s 后既有补图链路就地把占位替换成真实头像。
  **口径边界**：「已解析」= 有昵称，不代表在线状态（Steam 无家庭组成员在线接口）。
- **统一头像栈组件 `faAvatarStackHtml`**：收敛四处各自手写的重叠头像实现
  （愿望单封面拥有者 / 共享预测拥有者卡片 / 游玩动态封面角标 / 共享详情拥有者列表），
  统一负 margin 重叠、ring 描边、溢出气泡与 `data-fa-avatar-sid` 补图钩子。
- **家庭概览四卡**：贡献分布页顶部 4 张卡——共享游戏总数 / 人均贡献游戏数 / 全家共有（≥3人）/
  近 30 天新增；原左侧 KPI 列的「人均贡献游戏数」同步上移到顶部，左侧只保留
  独占 / 多人共享(≥2) / 独占率。
- **价值洞察图表排版**：入库价值趋势与价格-时长散点图改为整行同宽卡片，统一 `840×300`
  viewBox（缩放比一致，不再因各自 viewBox 不同把散点图刻度放大到近 20px）；坐标轴刻度 10px、
  年份与末端数值 11px，与卡片标题 14px、图例 11px 形成稳定层级；横轴年份/月份会按可用宽度
  稀疏化防重叠；散点图补「踩雷区」区内标注、样本数徽标与结构化图注，两张 SVG 都带
  `role="img"` + `aria-label`。
- **共有分层计数**：共享分布详情的拥有者分布下方补「3人 / 4人 / 5人 / 6人」分层计数与
  「全家共有 ≥3人」合计（求和 == 分层合计）。
- **成员价值贡献补维度**：每行新增「独占 N / 共有 M / 最近入库 YYYY-MM-DD」，
  以成员视角遍历 `GameInfo.owners` 计算（最近入库为名下最新入库时间，非首次购买时间）。
- **共同游戏矩阵头像**：矩阵列头与行头补成员头像（真实头像优先，回退首字色块），首列宽度 70→84px。
- **数据来源标注**：贡献分布页底部「上次扫描」补「数据来源：Steam 家庭组共享库（本地快照）」，口径进 tooltip。
- **验证**：新增 `test/test-v2.43-member-hero.js`（**28 项**：纯函数口径 + 真实
  `faNameAvatarHtml` 集成 + 接线守卫 + 8 项变异自检全红）；v2.35 fit-analysis 243 /
  v2.39 member-score 87 / v2.39.1 鉴权链 62 / v2.40.0 31 / v2.40.3 11 / v2.41.0 70 /
  v2.42.0 36 / v2.32 27 / v2.34 16 / v2.23 18 / v2.22 15 保持全绿。

### v2.42.1 — 热力图切页性能治理：签名稳定化 + 年度概览缓存 + 渲染进行中守卫

> 更新日期：2026年12月18日

- **背景**：v2.42.0 切入「入库热力图」在部分会话下出现卡顿/长时间「渲染中…」。真机逐路径计时
  定位出三类结构性开销（本机单路径虽仅 46–120ms，但在慢机 / 后台节流 / 频繁切页下会放大成卡死观感）：
  1. **签名漂移双重渲染**：`faYear` 惰性初始化在渲染函数内，首次 `_faTabSig` 用 `null` 计算、
     渲染中才变成最新年 → 下一次切页签名必然不命中，白白多一次全量渲染；
  2. **概览零缓存**：每次全量渲染（含每次切年）都重跑 `faYearList` + `faYearlyAcqSummary` +
     `faYearRows` 三次 O(n) 遍历 + 大字符串拼装；
  3. **切页风暴重启**：成员分块链未完成时切走再切回，`data-fa-render-sig` 尚未落盘 →
     又一次全量渲染、链路反复重启；慢机/后台定时器节流下「渲染中…」永远等不到完成。
- **修复**：
  - **签名稳定化**：面板创建时（`showTab` 之前）即初始化 `faYear`，首次签名即为稳定值；
  - **两级缓存**：年份清单按「扫描指纹（lastup+游戏数）」缓存；年度概览 HTML 按
    「扫描指纹+年份+价签数」缓存（切年复访/全量重渲零重算，>24 条自动防膨胀清空）；
  - **in-flight 守卫**：`_faRenderingSig` 登记渲染进行中的签名，同签名切回不重启，等分块链自然完成；
  - **异常隔离**：单成员热力块渲染失败不再拖垮整条 `setTimeout` 链（旧实现一处抛错链路死亡、
    `_faRenderingSig` 悬挂，之后所有切页被守卫拦住 —— 真·卡死路径）。
- **真机计时**（chrome-2bf2 / 真实登录态）：首切 76ms、恢复 12ms、切年 46–62ms、重开面板直落热力图 111ms；
  概览缓存命中后全量渲染的 O(n) 段归零。
- **验证**：v2.42 门禁扩到 **36 项**（新增性能守卫 11 条 + 变异 I/J/K 三项：in-flight 守卫移除、
  概览缓存摘除、成员块异常隔离移除都会当场变红）；fit-analysis 243 / member-score 87 /
  bundle-own-summary 70 全绿。

### v2.42.0 — 入库热力图升级「年度入库分析」+ 购买动态年份筛选（两处年份联动）

> 更新日期：2026年12月18日

- **背景**：`saves.familyGameList.GameInfo[appid]` 里本来就有 `{ name, owners[], time, icon_hash }`
  （入库时间秒级 + 所有者数组），做年度聚合**零新请求、O(n) 纯本地计算**。参考 SGLV 主脚本的
  年度 Tab 思路，把「入库热力图」升级为「入库日历 + 年度分析」——它本身就是按入库日期看数据的页面。
- **入库热力图（年份条 + 年度概览）**：
  - **年份条**：`全部` + `最新年…最早入库年` 连续补全，缺年置灰不可点；默认落到**最新有数据年**；
  - **年度概览**（选中年份时展示）：HERO（年度入库 N 款 + 同比 + 独占/共有 + 年度原价软显示 +
    「N 款无入库时间未计入」脚注）、KPI 卡（活跃成员 / 峰值月 / 月均）、12 个月入库节奏柱
    （独占/共有堆叠，复用 growth 柱视觉）、成员年度贡献条（购买者口径，配色与 growth 同源）、
    年度 Top 入库（icon + 名称 + 独占/共有徽章 + 购买者 + 日期）、历年回顾表（**点行切年**）；
  - **热力图按年裁剪**：选中年份时日历网格裁剪到该年 1/1–12/31（当前年封顶到今天，不虚增日均分母），
    跨年周自然空白；「全部」时保持原 52/104/156 周窗按钮行为不变；
  - **缓存纪律**：`_faTabSig('heatmap')` 拼入年份、`hmCache.gridMeta` 比对含年份——切年必然打穿
    `faRenderedTabs` 缓存；成员热力分块插入沿用既有 `hmRenderGen` 代次守卫。
- **购买动态年份筛选**：工具栏新增年份下拉，与热力图年份条**共用同一 `faYear` 状态**——
  在热力图切年后回到购买动态自动按新年份重渲（反之亦然），两个 Tab 数字不打架。
  筛选叠加在既有购买者/独占筛选之上，buyer 缓存机制不受影响。
- **口径钉死**（纯函数区单源，测试逐格钉死）：归年 = `new Date(t*1000).getFullYear()` 本地时区
  （与热力图/growth 一致）；`time<=0`、未来时间、缺字段一律剔除只进脚注；购买者归属 = `owners` 末位
  （与购买动态筛选同口径）；独占/共有 = `owners.length===1` / `>1`；同比 = 上一年同口径数量。
- **年度价值软降级**：只读 `window.__faValueInsightsCache.priceData`（已预热才有），没有显示「—」，
  绝不触发请求。
- **验证**：新增 `test/test-v2.42.0-family-yearly-acquisition.js`（**27 项**：纯函数行为
  归年/脏值/年份清单/汇总/历年表 + 接线守卫 sig/缓存/挂载/筛选/联动 + **8 项变异自检**，
  必含「sig 里删 year 要变红」；UTC±0 时区下时区变异自动跳过属可接受假阴性）；
  既有门禁全绿：fit-analysis **243**、member-score **87**、bundle-own-summary **70**、
  mark-fixes **16**、perf **25**。

### v2.41.0 — 捆绑包购买框状态行直接显示「本人 / 家庭组」拥有汇总（不用点开捆绑包信息）

> 更新日期：2026年12月14日

- **背景**：v2.40.3 修好扇形堆叠后，大捆绑包购买框默认仍是折叠态——只看到一排重叠封面，
  「该捆绑包中的 X/Y 件物品已在您的库中」这句状态文案之外，**家庭组里其他成员拥有多少、
  本人拥有多少都看不到**，必须点「捆绑包信息」展开明细。本次在状态句同一行右侧（条带上方）
  直接加一枚汇总胶囊。
- **展示口径**：
  - **本人 X/N**（蓝色）：优先取 Steam 状态句的 `X/Y 件物品`，因此条带里没渲染的隐藏条目
    （如 10for10 的 bundle 55392 条带只有 9 个封面、文案却是 10/10）也计入本人数；
  - **家庭组 Y/N**（紫色）：把捆绑包**全量 appid 清单**与 `saves.familyGameList.GameList`
    （家庭组合并库，含本人）取交集；分母与 Steam 文案同口径；
  - 当家庭组里有**其他成员共享**的条目时，追加浅紫「他人共享 Z」段；鼠标悬停徽章有完整
    tooltip（本人 / 家庭组含本人 / 其中其他成员共享）。
- **数据来源**：优先读外层 `.game_area_purchase_game_wrapper[data-ds-bundleid]` 上
  `data-ds-bundle-data`（HTML 实体编码 JSON，`getAttribute` 自动解码）里的
  `m_rgItems[].m_rgIncludedAppIDs[]` 全量清单；缺失时回退条带封面的 `data-ds-appid`。
- **落点与健壮性**：徽章插在状态文本节点之后（与状态句同行、条带之前），找不到锚点时回退到
  条带前 / `p` 末尾；按 `data-fa-counts` 签名幂等（内容不变不重复插入，变化才替换）；
  复用 `faScanCards` 的 MutationObserver 防抖调度、`store.steampowered.com` 主机闸门与
  `enableStoreMarking` 开关；状态句遍历跳过条带与已注入徽章，避免把徽章自身的分数误当 Steam 文案；
  拿不到全量 appid 或家庭库未扫描时不展示家庭组段，避免误导性的 `0/N`；全部 `createElement`
  + `textContent` 构建，无注入风险。
- **验证**：
  - 新增 `test/test-v2.41.0-bundle-own-summary.js`（**80 项**：appid/状态句解析、双口径计数 7 子例、
    视图模型、buildModel、源码接线守卫、M1/M2/M3 三项变异自检、jsdom DOM 注入/落点/幂等/开关/混合库）；
  - 既有门禁全绿：fit-analysis **243**、fit-dom 9 变异、share-tab **59**、mark-fixes **16**、
    v2.40.3 级联 **11**；
  - sctl 真机（chrome-2bf2 / tab 455299125，真实登录态商店页）非破坏性注入**从文件原样抽取的
    2.41.0 模块 + CSS**：bundle 55392 显示「本人10/10｜家庭组10/10」，徽章 x487/w156 正对状态行
    右侧红框区、距条带顶 8px 零重叠、`elementFromPoint` 命中可点；21131 显示
    「本人1/3｜家庭组2/3他人共享1」（混合口径）；27757 显示「本人2/2｜家庭组2/2」；
    重复扫描仍为 3 枚（幂等），延时等已装脚本 observer 触发后徽章不被清除/复制；元素截图确认视觉。
  - 注：真机验证为页面主世界临时注入（reload 即清），ScriptCat 已装版本仍为 2.40.3，
    更新到 2.41.0 后即正式生效。

### v2.40.3 — 修复大捆绑包条带「已拥有」标记后封面散开 / 被裁切（原生扇形堆叠被全局 relative 压坏）

> 更新日期：2026年12月14日

- **现象**：条目较多的捆绑包（如 10for10 - Sapphire Collection，bundle 55392，10/10 已拥有）
  商店原生把包内封面**扇形重叠堆叠**显示；脚本给条目加上 `ds_flagged` 标记后条带变形——
  封面被大幅拉开、中间大片空白、右侧封面被 `overflow:hidden` 裁掉，只剩约 4 个。
  小捆绑包（2~3 个条目）没有 `.floated`，故不受影响，这解释了「某些 10/10 捆绑包」。
- **根因（sctl 连真实 Chrome + 真实登录态定位，chrome-2bf2 / tab 455299125）**：Steam 对条目较多的
  捆绑包，给除首个外的 `.bundle_contents_preview_item` 加 `.floated` 类并内联 `left:N%` / `z-index`，
  原生 `game.css` 用 `.bundle_contents_preview a.bundle_contents_preview_item.floated{position:absolute}`
  让它们在 `.bundle_contents_preview_position`（`position:relative;overflow:hidden`，宽 748px）内按百分比重叠排开。
  脚本为让自建旗帜锚定卡片而设的全局 `.ds_flagged{position:relative!important}` 以 `!important` 压过原生
  无 `!important` 的 `absolute`，把 floated 条目强制成 `relative`：先按普通流排（自然步长约 125px），
  再叠加相对 `left:N%` 偏移，实测 x 坐标变成 147/355/563/…/1811（步长 208px），而容器右缘仅 895px，
  于是只剩约 4 个、间距巨大、其余被裁切。
- **修复**：`faFlagCss` 增加高特异度例外
  `.bundle_contents_preview a.bundle_contents_preview_item.floated.ds_flagged{position:absolute!important;top:0!important;}`，
  仅对「大捆绑包 floated 条目 + 脚本标记」恢复原生绝对定位扇形堆叠（实测步长回到 83px = 11.1111%×748）；
  首个非 floated 条目仍保持 `relative` 承担 45px 条带高度，其余卡片依赖的全局 `.ds_flagged` 锚定规则不变。
- **验证**：
  - sctl 真机 A/B：fresh reload 旧版 v2.40.2 复现（9 项全 `relative`、步长 208、右侧裁切）；
    注入从编辑后文件原样抽取的修复规则后，8 个 floated 条目恢复 `absolute;top:0`、步长 83px 扇形；
  - 新增 `test/test-v2.40.3-bundle-preview-stack.js`（11 项：运行时提取 faFlagCss + 迷你级联引擎计算
    position/top + 缺陷复现 + 变异自检）；
  - 门禁全绿：fit-analysis **243**（新增 2 条接线守卫 + 变异 W）、fit-dom 33 + 变异 9、
    share-tab 59、mark-fixes 16、新级联 11。

### v2.40.2 — 清理已下线的 wishlistdata 分页死代码（补记）

> 更新日期：2026年12月7日（提交 2e6695e）

- 移除已下线的 wishlistdata 分页相关死代码（脚本约 -46 行），无行为变化；同步版本号与
  `docs/script-versions.md` / `docs/repo-index.md` 生成表。

### v2.40.1 — 打分卡片导出按钮移入头部 + 描述精简

> 更新日期：2026年12月6日

- **成员贡献打分卡片**：「导出 CSV」按钮从底部独占一行移入头部按钮组（「刷新数据」之后，
  灰色次级样式与青色「刷新数据」区分），卡片底部不再占用一行空间。
- **@description 精简**：脚本头描述不再堆叠版本更新日志（此前已累计至数千字符），
  只保留一句话功能概述；更新日志统一记录在仓库 `README.md`「发布说明」章节。
- 门禁全绿：member-score 87 / score-playtime-refresh 31 / score-perf 29 /
  auth-chain 62 / fit-analysis 238。

### v2.40.0 — 时长加权 0 分修复 + 数据新鲜度展示 + 布局放宽

> 更新日期：2026年12月6日

- **时长加权「计分游戏 6126 · 得分全 0.00」修复**（根因两层）：
  1. **纯函数**：旧判定只挡 `!pt || !pt.members` —— v2.39 前 slim 编码只有 2 位，expand 出
     `members:{}` 的旧格式缓存条目会被计入「已计分」，呈现误导性的 0 分表。现在 members 缺失 /
     空对象 / **全员 0 分钟**一律判「无时长」跳过（`skippedNoPlaytime` 计数真实化）；
  2. **resolve 层旧格式探测**：playtimeData 有条目但没有任何一条带正的逐成员时长 → 判为
     「无逐成员时长」（play=null），卡片走「缺少游玩时长数据 + 补载」路径并给出可操作提示，
     而不是静默渲染 0 分表。
- **数据新鲜度展示 + 刷新**：
  - `faScoreResolveData` 返回 `dataUpdatedAt`（live 与持久化缓存的较大更新时间），
    卡片副标题显示「数据更新于 YYYY/MM/DD HH:MM:SS」（未落盘时显示「未知」）；
  - 卡片头部新增常驻**「刷新数据」按钮**：强制重跑价值洞察（价格 + 逐成员时长，走 v2.39.1
    起的 API Key → /um → token → community 鉴权链），完成前按 4s/10s/20s 轮询重渲卡片；
  - **memo 签名纳入 dataUpdatedAt**：同 appid 集合的内容刷新（时长从 0 更新为真实值）也能
    失效重算，避免 v2.39.3 的规模签名漏掉内容变化。
- **布局放宽**（贡献分布 / 增长趋势等全部标签页）：面板高度 85vh → **92vh**、宽度 860px →
  **900px**；标签页内边距 12/14px → **18/20px**；卡片内边距 12px → **14px 16px**；
  面板直属卡片间距 12px → **16px**（末位卡片归零，覆盖层/弹窗内卡片不受影响）。
- **门禁**：`test/test-v2.40.0-score-playtime-refresh.js`（31 项：纯函数判定 + resolve 探测 +
  memo 内容刷新失效 + 接线守卫 + 5 组变异自检 + 旧逻辑行为变异）；其余四套门禁全绿
  （fit-analysis 238 / member-score 87 / score-perf 29 / auth-chain 62）。

### v2.39.3 — 成员贡献打分性能治理（口径切换零重算 / 零展开）

> 更新日期：2026年12月6日

- **现象**：成员贡献打分卡片反复切换口径 / 切换标签查看时卡顿，且随使用时间越来越卡。
- **分析结论**（基准实测，6772 款 / 6000+ 缓存条目规模）：打分路径本身**无逐次累积泄漏**
  （连续 30 次渲染前后耗时无漂移），「越来越卡」来自三个真实劣化点：
  1. **每次口径切换都全量展开持久化价值缓存**：`faScoreResolveData` 回落 `faViCacheLoad` 时
     把 IDB 里的 slim 编码全量展开（priceData × 6 字段 + playtimeData × 3 字段，最多 2 万条
     ≈ 十万级对象分配），实测 6772 条时单次 ~5ms，**成本随缓存条目线性增长**、分配全部进
     老生代 → GC 压力随会话时长与缓存增长累积 —— 「越来越卡」的主因；
  2. **每次渲染全量重算计分**：`faComputeMemberScores` 对 6772 款逐条重跑（口径没变也重算）；
  3. 打分路径之外，每次渲染的 DOM 变更会惊动面板内 3 个 document / panel 级
     MutationObserver 遍历变更节点，DOM 越大遍历越贵（无功能正确性问题，未改动）。
- **修复**：
  1. `faViCacheLoad` 展开结果**按 raw 引用 memo**：`faIDB.set` 每次写入都替换 `_mem[key]`
     为新对象，引用相等即「数据未变」的完美失效信号；GM 兜底路径每次返回新对象、memo
     自然失效，保正确性。实测：5ms/次 → 0ms（20 倍以上）；
  2. `faScoreCompute` 计分结果按「口径 + 扫描时间 + 价格/时长规模 + 成员数」签名 memo：
     口径切换失配重算一次后即命中；重扫（lastupDateTime 变）或补载完成（数据规模变）自动失效；
  3. 成员洞察 `faRenderedTabs` 缓存恢复路径（同会话重开面板）此前只回填 innerHTML、
     **漏绑打分卡片事件**（口径按钮 / 导出 / 补载全部失灵）—— 签名命中分支 return 前补绑
     `faScoreBindEvents`（幂等）。
- **实测效果**（test-v2.39.3-score-perf.js，6772 款规模）：首次渲染 12.3ms → memo 命中后
  平均 **1.0ms**，连续 30 次渲染无漂移，单次 < 2.4ms。
- **门禁**：`test/test-v2.39.3-score-perf.js`（29 项：接线守卫 + memo 行为 + 性能断言 +
  4 组变异自检 + 去 memo 行为变异）；`test-v2.39-member-score.js` 事件绑定守卫扩为
  「两处调用点齐全」（87 项全绿）。

### v2.39.2 — 游玩时长排行榜免 Key 兜底 + 失败原因提示

> 更新日期：2026年12月6日

- **现象**：「家庭游玩时长 Top 20」浮窗全员「有时长 0 款 / 暂无游玩记录（资料可能未公开）」。
- **根因**：v2.39.1 的鉴权链在「未配置 API Key + 非/um 环境（或 /um 对成员空库）」时四层全空 →
  仍返回 null；且 `faFetchMemberPlayTop` 的**入口守卫**还带着旧 token 条件
  （`!token && !um && !key` 即直接 return），community 兜底被挡在门外。
- **修复**：
  1. 鉴权链追加第 4 条通路 **community `games?xml=1`**（免 Key 免登录态）：解析
     `hoursOnRecord`（生涯小时）/ `hoursPlayed2Wks`（近 2 周小时）换算成分钟，成员
     「游戏详情」公开时可用；粒度 0.1h，仅作最后兜底。四个抓取函数统一
     **API Key → /um → 旧 token → community** 下探，community 原始 REST 形状必须过各函数
     自己的解析器（parseRecent/parseTotal/build/mapGames）。
  2. `faFetchMemberPlayTop` 入口只判 sid —— 四条通路各自自门禁，community 无鉴权前置，
     不能被旧 token 条件挡在门外。
  3. 私密库（XML `<error>` 节点）/ 空库判失败，与「空库下探」纪律一致。
  4. Top 20 状态栏新增失败原因提示：全员未取到时长时提示「请确认成员游戏详情隐私为公开，
     或在设置里填写 Web API Key」。
- **门禁**：`test-v2.39.1-playtime-auth-chain.js` 扩至 **62 项全绿**（新增 community 解析 /
  链序 / 私密库判失败行为断言 + G/H/I/J 四组变异自检 + 入口守卫变异 D 改钉新语义）。

### v2.39.1 — 修复成员游玩时长全 0（游玩动态 0h / 时长加权 0 分）

> 更新日期：2026年12月6日

- **现象**：「游玩动态」页家庭总时长 / 近 2 周 / 人均全为 0h，成员详情「0 款」「近 2 周共 0 分钟」；
  「成员贡献打分 → 时长加权」全员 0.00 分；价值洞察的时长散点同样缺数据。
- **根因**（两层叠加）：
  1. Steam 已从**全部页面**移除 `webapi_token`（与 steam-friend-manager 排查结论一致），
     旧 `access_token` 实参恒为 undefined，REST 通路整体失效；
  2. v2.38.2 的同源 `/um` 兜底里，`/um/Player/GetOwnedGames` 对**家庭成员**实测返回空库
     （对本人正常）→ 时长抓取「成功但为空」，全员 0。
- **修复**：成员时长抓取改为**鉴权链逐级下探：API Key → /um → 旧 token**：
  - **API Key 通路（新增，主修复）**：参考 steam-friend-manager 的最近游玩获取 ——
    `GetRecentlyPlayedGames/v1?key=`（count=0 取全量）与 `GetOwnedGames/v1?key=`，
    走 GM_xmlhttpRequest（`@connect api.steampowered.com` 已声明）；
    「最近游玩」不再由 GetOwnedGames 派生，直接用真实接口；
    Key 在「共享预测 → 好友库预测 → 设置」里填写（与好友列表共用同一配置）。
  - **/um 通路保留**：商店页无 Key 时仍可用；「成功但空库」改判为失败继续下探
    （家庭成员库不可能为 0），不再把空库当真实结果渲染成全 0。
  - **旧 token 通路保留**为最后兜底。
  - `faHasAuthSource()` 把 API Key 纳入有效数据源：否则 keylol 等非商店页 + 无 token 时，
    价值洞察的成员时长抓取会被整体跳过。
- **波及函数**：`fetchMemberRecentlyPlayed` / `fetchMemberOwnedGamesTotal` /
  `faFetchMemberPlayTop`（Top 20 浮窗）/ `faFetchMemberPlaytimeGames`（价值洞察 + 时长加权数据源），
  四处统一走同一条鉴权链；`游玩动态` 页单成员刷新按钮同步受益。
- **门禁**：`node test/test-v2.39.1-playtime-auth-chain.js`（41 项：接线守卫 + 桩件链路行为 +
  5 组变异自检）；`test-v2.35-fit-analysis.js` 版本钉随 bump 同步（238 项全绿）。

### v2.39.0 — 成员贡献打分（成员洞察页新卡片，三种口径 + CSV 导出）

> 更新日期：2026年12月6日

- **来源**：计分口径借鉴 [Steam 家庭库统计](https://scriptcat.org/scripts/code/8842)（作者 BYWled，GPL-3.0）的
  `weight = 3.4 − 0.4 × 持有者数`（1 人独占 3.0 → 6 人共有 1.0，下限 1）。
  **未借鉴其实现方式** —— 上游靠在家庭管理页逐卡 hover、伪造 pointer/mouse 事件链抓 tooltip 文本解析归属，
  依赖 CSS-Module 混淆类名且单款最坏等待 2.2s；本脚本的 `GameInfo[appid].owners` 已是
  `/um/FamilyGroups/GetSharedLibraryApps` 的权威 steamid 归属数组，因此打分是**零网络、零 DOM 的纯计算**，
  不会因 Steam 改版类名而失效。
- **位置**：「成员洞察」页新增「成员贡献打分」卡片（活跃度之后、共同游戏矩阵之前），列为
  成员 / 持有 / 独占 / 占比 / 得分，按得分降序。
- **三种可切换口径**（选择持久化到 GM，非法值回落默认）：
  - **人数权重**（默认，上游原口径）：`Σ weight(n)`
  - **价值加权**：`Σ weight(n) × 原价`；免费游戏与无价游戏不计分（与上游口径一致）
  - **时长加权**：`Σ weight(n) × 该成员在该游戏的时长(小时)`，衡量「独占且真玩」
  - 口径缺数据时显示原因 + 「加载价值 / 时长数据」按钮（走价值洞察强制刷新），不会静默出 0 分表。
- **CSV 导出**：成员 / 持有 / 独占 / 占比 / 得分 / 计分口径，UTF-8 BOM，RFC4180 转义（成员名含逗号 / 引号安全）。
- **配套改动**：游玩时长缓存的精简编码追加第 3 位 `members`（逐成员分钟数），使时长加权口径跨会话可用。
  该字段此前只写不读、无任何消费者，本次为纯增量；旧 2 位缓存仍解析为 `members:{}`（判为"未覆盖"并提示补载），无需迁移。
- **验证**：`node test/test-v2.39-member-score.js`（87 项，含 16 项变异自检与无 jsdom 依赖的渲染冒烟）；
  `node test/test-v2.35-fit-analysis.js` 保持 238 项全绿。

### v2.38.2 — 适配 Steam 移除商店页 webapi_token（家庭组改走同源 /um 浏览器 API）

> 更新日期：2026年12月2日

- **根因**：2026-12 起 Steam 商店页不再下发 `webapi_token`——`application_config` 的 `data-store_user_config` 只剩购物车等字段，页面 HTML 全量搜索也找不到；旧兜底 `/pointssummary/ajaxgetasyncconfig` 返回 HTML（接口已下线）。旧代码因此拿不到 token，家庭组接口报 `No access token` /「获取家庭组信息失败」。
- **新通路**：改用新版商店前端自己的同源 `/um/<Service>/<Method>/` 代理（Cookie `steamLoginSecure` 鉴权 + protobuf）；401 时按前端流程 `jwt/ajaxrefresh` → `login/settoken` 刷新登录 Cookie 后重试。
  - `/um/FamilyGroups/GetFamilyGroupForUser/`、`/um/FamilyGroups/GetFamilyGroup/` → 家庭组与成员
  - `/um/FamilyGroups/GetSharedLibraryApps/` → 共享库
  - `/um/Player/GetOwnedGames/` → 成员库/时长/近两周（`GetRecentlyPlayedGames` 未暴露为浏览器 API，改由 `playtime_2weeks` 派生）
  - `/um/Player/GetPlayerLinkDetails/` → 昵称 + 头像（由 `sha_digest_avatar` 还原头像 URL）
- **兼容**：旧 `access_token` 通路全部保留为兜底（Keylol / SteamDB tooltip 等非商店页不走 `/um`）；UI 的「访问令牌不可用」闸门改为 `token || /um` 可用。
- **真机验证（sctl + Chrome 登录态）**：`Avengers` 家庭组 5 人、共享库 6773 款、成员时长 1,413,209 分钟 / 5719 款、最近游玩 5 款、5 人昵称头像全部取到。
- 门禁：fit-analysis 238 项（新增 v2.38.2 守卫 7 条）、fit-dom 33 + 9 变异、share-tab 59 项全过。

### v2.38.1 — 修复 Steam 浏览器好友查找拼音叠字 / 中文无法上屏（IME 组合会话保护）

> 更新日期：2026年11月29日

- **根因（非第三方劫持）**：v2.38 的查找框每次 `input` 事件都全量重建浮窗 `innerHTML` 并强制 `focus()`/`setSelectionRange()`。Steam 客户端 CEF 的中文 IME 组合会话绑定 DOM 节点——输入节点被销毁替换后，未完成的拼音组合片段被重插进「已带值」的新节点，`rug` 变 `ruugg`、中文候选无法上屏。全仓 `keydown` 监听仅处理 Enter/Esc/方向键，不存在按键劫持。
- **局部重渲**：拆出 `faFriendPageData()` / `faFriendFootHtml()`；新增 `renderPartial()` 只替换列表 / 底栏 / 已选徽章，**搜索输入节点全程存活**（光标、焦点、IME 会话原生保持）。全量重建仅保留打开/刷新两处。
- **IME 组合守卫**：`compositionstart`/`compositionend` + `e.isComposing` 双保险——拼音组合期间只记状态不重渲，`compositionend` 统一刷列表；勾选/翻页同样走局部重渲。
- 门禁：fit-analysis 230 项（新增 v2.38.1 守卫 9 条 + U/V 变异）、fit-dom 33 + 9 变异、share-tab 59 项（新增 IME 组合 DOM 用例 5 项：组合期间节点同一性 / 不重渲 / 中文上屏入状态 / 空态刷新）全过。

### v2.38.0 — 好友选择改精美下拉浮窗（分页 / 查找 / 点击外部关闭）

> 更新日期：2026年11月29日

- **下拉浮窗控件**：好友/家庭成员选择从「在流内展开面板」改为 `position:fixed` 浮窗，锚定「好友」按钮下方（空间不足自动翻上方、夹在视口内），脱离文档流——不再把面板内容顶出多条纵向滚动条。
- **单滚动区**：浮窗壳内仅 `.fa-fp-list` 一处纵向滚动（细滚动条 + `overscroll-behavior:contain` 截断滚动链）；面板 wheel 劫持逻辑对浮窗列表放行，滚轮原生滚动。
- **分页**：每页 30 人，底部 ‹ 页码 › + 总人数；组标题（家庭成员/好友）在组内首行所在页插入；翻页保留勾选、列表回顶；勾选重渲保留滚动位置不跳顶。
- **查找用户**：浮窗顶部搜索框按昵称 / 完整 SteamID64 过滤（跨全部页），输入即重置回第一页。
- **关闭方式**：点击浮窗外部、Esc、头部 ×、分析选中后自动关闭；面板滚动/窗口缩放时浮窗跟随重定位，按钮滚出视口自动关闭；tab 重建自动卸旧 document 监听防累积。
- 门禁：fit-analysis 215 项（新增 v2.38 守卫 + Q/R/S 变异）、fit-dom 33 + 9 变异、share-tab 54 项（新增浮窗 DOM 用例 16 项 + 变异 T）全过。

### v2.37.1 — 好友弹层真实昵称 / 完整 SteamID64（sid64 字符串加法纪律）

> 更新日期：2026年11月29日

- **完整真实 SteamID64**：好友行右侧从「末 6 位截断」改为完整 17 位 ID（等宽字体），点击即复制（`GM_setClipboard`，不会连带勾选复选框）。
- **昵称/头像补全回退链**：`GetPlayerSummaries` 从单一鉴权改为「登录态 → Key」逐个回退（旧实现单鉴权静默失败 → 整表「好友 XXXX」兜底名）；补全全失败的降级列表只缓存 5 分钟（正常 6h），不再把兜底名锁 6 小时。
- **本人 sid64 归一**：`data-userinfo.steamid` 非干净 17 位串时，用 `accountid32 + 76511111111165728` 十进制**字符串加法**重算（`faFitAddDec`，与 Lua 后端同纪律）——sid64 ≈ 7.66e16 > 2^53，`JSON.parse` 数字会舍入丢低位 → 指向不存在账号。好友码 → sid64 原本就走字符串加法，保持不变。
- 门禁：fit-analysis 194 项（新增 v2.37.1 守卫 + N/O/P 变异自检）、fit-dom 33 + 9 变异、share-tab 38 项全过。

### v2.37.0 — 好友库预测加载体验提速（参考好友管理 / 社交中心）

> 更新日期：2026年11月29日

- **按账号持久缓存**：目标库（24h，私密/空库 6h）与商店元信息（12h）落 IndexedDB，重复分析秒出；元信息全命中时零网络请求。工具栏新增「↻ 重抓」强制绕过缓存。
- **并发抓取**：目标库从串行改 `faSmartPool` 3 路并发（429 自动降速），本人库并行启动。
- **两阶段增量渲染**：抓库完成立即用库内名称出列表，商店元信息后台补全（400ms 节流重渲）；补全期间价值 KPI 显示「…」占位，不误显 ¥0。
- **等待反馈**：抓库阶段骨架屏 + 补全进度条，不再干等。
- **好友弹层体验**：在飞请求去重（重复点击不再卡「读取中」）、真实头像、库存缓存徽章（N 款 / 私密）、列表刷新按钮。
- 门禁：fit-analysis 176 项（新增 v2.37 守卫 + J/K/L/M 变异自检）、fit-dom 33 + 9 变异、share-tab 38 项全过。

### v2.36.7 — 发布页文案精简 + 介绍文档重写

> 更新日期：2026年11月29日

- `@description` 从整段更新日志压成 2 句功能概述：商店页标记 + 9 个分析标签 + 可选 Key。GreasyFork 列表页不再显示成长日志。
- README 顶部重写为「功能一览 / 安装 / 使用 / 权限与隐私 / 开发与验证」，Release Notes 下移。
- 无功能改动。

### v2.36 — 「共享冷却」+「加入预测」合并为「共享预测」

> 更新日期：2026年11月29日

**为什么要合并**：两个旧标签页回答的是同一类问题——「这份家庭共享库，我现在能玩到什么 / 别人加入后能带来什么」。
拆成两个一级 tab 的代价是：打开面板先要点对页面，而预测页默认是**空输入框**，真正高频的「我现在能借什么」反而要多点一次。
v2.36 收成一个一级标签，内部二级切换，默认落在可共享列表。

**结构变化**

| 项 | v2.35 | v2.36 |
|---|---|---|
| 一级标签 | 共享冷却 + 加入预测（10 个） | 共享预测（9 个） |
| 默认内容 | 空账号输入框（预测） | 我的可共享（四列封面） |
| 可共享列表 | 3 列、每页 15、仅网格 | **4 列紧凑封面、每页 16、网格/列表双视图 + 跳页** |
| 措辞 | 可借用 | **可共享**（与 Steam 官方口径一致） |
| 预测入口 | 手输 SteamID64 / 好友码 / 链接 | 增加**好友 / 家庭成员多选**（GetFriendList + GetPlayerSummaries） |
| 预测结论 | 7 张平铺 KPI | 顶部**「加入收益」汇总条**（+N 款 / 现价价值 / 库增幅 / 重复与不可共享） |

**可共享列表（默认视图）**

- 数据集 = 家庭库中 `owners` **不含自己**的游戏（即当前库存里我能共享到的），打开标签页即渲染。
- 四列网格：封面 16:9、名称压暗角叠在封面底部、拥有者头像堆叠 + 「借出」一行操作；卡片高度比旧版少一行，同屏多看一屏。
- 分页：首页 / 上一页 / 5 个页码窗口 / 下一页 / 末页 + **跳至第 N 页**（4000+ 款时不再靠连点 250 次）。
- 列表视图：80×30 缩略图 + 名称 + 拥有者明细 + 操作，一屏 16 行；与网格共用筛选、页码与冷却状态。
- 冷却中的游戏**置顶独立分区**，每秒更新倒计时，到期自动 `prune` 并回到可共享区；持久层仍是 `faCooldownRegistry`（IDB + GM 双写），没有第二份状态。
- 搜索（名称 / AppID，200ms 防抖）只重绘内容区，输入框不失焦；工具栏只渲染一次。

**好友库预测（二级视图）**

- 「好友」按钮 → 弹层列出**家庭成员 + 好友**（可筛选、可多选），选中后一次分析多个账号；好友列表 6 小时缓存，失败时回落家庭成员并明确提示原因（隐私设置 / 登录态失效）。
- 「加入收益」条先给结论：`可共享 +N 款 · 现价价值 ¥X`，副行给家庭库增幅、重复数、不可共享数；原 7 张 KPI（目标库 / 新增可共享 / 不可共享 / 重复 / 本人已有 / 新增价值 / 原价合计）保留。
- 数据层完全复用 v2.35 的 `faFit*`（三分类、共享判定、免 Key 通路、并发守卫均未改动），本次只重排 UI。

**v2.36.1 — 好友列表的 Key 可选通路**

- 现象：点「好友」报「好友列表不可见（隐私设置）或登录态已失效」，实际是 `GetFriendList` 对 `access_token` 支持不稳定（部分账号直接 403），并非用户隐私设置。
- 处理：请求顺序改为「登录态 → Web API Key」逐条尝试；Key 在「设置」里**可选**填写，不填也能用（家庭成员始终可选、可直接粘贴账号分析）。
- 文案前置：好友弹层错误态直接写「读取好友列表需要 Steam Web API Key（可选操作）」并给「填写 Key」按钮直达设置；工具栏说明、按钮 tooltip、设置面板三处同步标注。
- 保存 / 清除 Key 后清空内存好友列表与错误态，下次点「好友」用新 Key 重试。
- 测试：静态 117 项；`test-v2.36-share-tab.js` 31 项（新增 5 项 Key 通路：未配 Key 提示、家庭成员不阻塞、无登录态直连 key=、登录态失败回退顺序、Key 兜底成功）。

**v2.36.2 — 紧凑 KPI + 家庭成员真实头像**

- KPI 改**单行紧凑卡**：去掉第二行单位说明（「款 / 重复率 / 现价口径」收进 `title` 悬浮），卡高约 46px（原 ~70px），7 张同屏不折行。
- 家庭成员头像：配了 Web API Key 时用 `GetPlayerSummaries` 补抓 `avatar`，写入 `faMemberAvatarCache` + `saves.familyInfo.steamIdtoAvatar`；
  打开面板先 `hydrate` 缓存 → **填过一次有效 Key 后，没 Key 也直接复用**；后台只补缺失成员，成功后**就地替换 DOM**（不整页重绘）。
- 覆盖面：成员洞察 / 贡献分布 / 共享分布 / 愿望单成员 / 共享预测拥有者头像等调用点统一传入 sid，真实头像优先、首字色块兜底。
- 测试：静态 125 项（+8：KPI 紧凑、头像缓存写入顺序、Key 补抓、hydrate、sid 传参 + 变异 H）；fit-dom 33 项；share-tab 38 项（+7 项头像缓存：命中/渲染/hydrate/占位/补抓写缓存）。

**v2.36.3 — 价值洞察 KPI 单行紧凑**

- 4 张 KPI 改为「数值（19px）+ 一行 `标签 · 关键数字`」：`共享库总价值 · 实付 ¥270.7k`、`人均贡献价值 · 5 人`、`近90天新增价值 · 原价合计`、`平均性价比 · 实付 ÷ 时长`。
- 完整口径（实际支付 / 省幅 / 人数 / 时长说明）移入 `title` 悬浮；卡高约 48px（原 ~74px），四卡等高。
- 测试：静态 131 项（+6：单行开关、4 卡传参、旧 HTML 副标题移除 + 变异 I）。

**v2.36.4 — 共享预测描述压缩到 3 行**

- 顶部提示 1 行：`选「好友」或粘贴 SteamID64 / 好友码 / 主页链接；多账号空格分隔（详情需公开，好友列表建议配 Key）。`
- 目标与基准合并 1 行：`目标 Link Joe (372302) · 3746 款｜基准 6767 + 个人 2671`；超长省略，title 可看全量。
- 口径说明 1 行：`现价口径（免费记 0、不可共享不计价值）；30 款共享未知按 0 计`。
- 空态引导压成 1 行；顶部描述合计 ≤3 行（无头 Edge 实测无换行/截断）。
- 测试：静态 134 项（+3：长句移除、目标与基准合并、长口径压缩）。

**v2.36.5 — 家庭愿望单 KPI 单行**

- 7 张卡统一 `compact`：数值 + 标签，去掉「去重后游戏数 / 15% 命中 / 最大折扣 95% / 均价 ¥781.94」第二行。
- 完整口径进 `title` 悬浮；卡高约 46px，7 列等高。
- 测试：静态 136 项（+2：7 张卡数量 + 全部 compact 传参）。

**v2.36.6 — 游玩动态 KPI 单行**

- 4 张卡去掉第二行（全体成员累计 / 合计 / 5 名成员 / 24h 15m），口径进 `title`。
- 内边距 12→8px、数值 26→22px（最活跃 16→15px），卡高约 46px，四卡等高。
- 测试：静态 139 项（+3：无第二行、总时长 title、最活跃 title）。

**验证**

- `node test/test-v2.35-fit-analysis.js` → 139 项全绿（新增 47 项接线 / UI 结构守卫：默认视图、四列 CSS、每页 16、列表视图、分页、可共享措辞、好友入口与合并去重、收益条；变异 D/E 改为摘除 share 标签与 showTab 钩子）。
- `NODE_PATH=<jsdom> node test/test-v2.35-fit-dom.js` → 33 项 + 8 项变异自检全绿（确认合并后预测页的 DOM 链路未回退，含 KPI 单行紧凑断言）。
- **新增** `NODE_PATH=<jsdom> node test/test-v2.36-share-tab.js` → 38 项全绿 + 2 项变异自检：默认落「我的可共享」、每页 16 张、翻页、列表视图、年度大作筛选、搜索 11 命中、借出→冷却→归还、无「可借用」字样、二级切换；变异（默认视图改 fit / 每页改 15）均变红。
- 无头 Edge 截图核对四列与列表两种版式（`_tmp_share_preview.html` 本地自检，不入库）。

### v2.35 — 新增「加入预测」标签页（借鉴 steam-family-fit-analyzer）

> 更新日期：2026年11月28日

**背景**：本脚本此前只回答「**我家家庭库现在是什么状况**」（9 个标签页：贡献分布 / 增长趋势 / 价值洞察 / 成员洞察 / 购买动态 / 游玩动态 / 入库热力图 / 家庭愿望单 / 共享冷却）。
> 社区脚本 [`iMoonDay/steam-family-fit-analyzer`](https://github.com/iMoonDay/steam-family-fit-analyzer)（MIT）回答的是另一个问题：「**某个公开账号加入我家家庭组后能带来什么**」。
> 两者端点高度重叠但视角互补，本次把上游能力搬进来，新开一个「加入预测」标签页。

**新增能力**

- **目标账号输入解析**：支持 SteamID64、好友码（accountid32）、`/profiles/<steamid64>`、`/id/<custom>` 与纯 vanity（可带 `@`）；多个账号用空格分隔，支持多目标同时对比与单独勾掉某个目标。
- **三分类对比**：目标库 ×（当前家庭共享库 + 本人个人库）→ 新增 / 重复 / 本人已有。**把本人已拥有但没进共享库的游戏单列**，避免「我自己的库」被算成对方带来的。
- **家庭共享支持判定**：批量走 `IStoreBrowseService/GetItems` 的 `categories.feature_categoryids`，含 `62` 即支持家庭共享（实测与官方 appdetails `categories[].id==62` 逐条一致：HL2/TF2/CS2/GTA5 传承版等 12 款抽样比对）。**不支持共享的游戏不计入新增价值**，避免价值虚高。
- **新增价值统计**：按商店现价口径汇总（同时给原价口径），免费游戏记 0 元，缺价/下架显示 `-`。
- **列表交互**：表格 / 网格双视图、分类筛选、搜索、排序（价值 / 名称 / AppID）、分页。
- **分析历史**：最近 12 条，可一键回填重跑、可单条删除。
- **可选 Steam Web API Key**（设置里填，默认留空）。

**刻意不照搬上游的三点**（上游方案在本仓上下文里是坑）

- **上游抓目标账号游戏库强制要 API Key**（`GetOwnedGames/v0001?key=`）。本模块主路径改走**浏览器登录态** `GetOwnedGames/v1?access_token=` → **免 Key**；API Key 仅作可选兜底（用户自填），community XML 作末位兜底。
- **上游「史低价」依赖 IsThereAnyDeal API Key**。本模块沿用本脚本既有商店现价/原价口径，**不新增任何 Key 依赖**。
- **`steamcommunity.com/profiles/*/games?xml=1` 实测未登录会 302 跳登录**，不是免 Key 通路（已实测确认）。真正免 Key 的 vanity 解析走 `/id/<vanity>/?xml=1`（实测 200，返回 `<steamID64>`）。

**顺带修掉一个精度坑**：SteamID64 ≈ 7.66e16 > 2^53，好友码换算若走 `Number` 会丢末位（算出的 sid64 指向不存在的账号 → 资料页 404 / 头像永远空）。本模块用**纯字符串进位**实现，并把手工核对过的实机值（`181745831 → 76561198142011559`、`4294967295 → 76561202255233023`）固化为回归用例。

**验证**：
- `node test/test-v2.35-fit-analysis.js` → 92 项全绿（输入解析 / sid64 精度 / 三分类 / 共享判定 / 指标全部为行为级断言；含 sid64 查表键的 2^53 舍入兼容用例 + 15 项接线守卫）。
- `NODE_PATH=<jsdom 路径> node test/test-v2.35-fit-dom.js` → 32 项全绿 + 8 项变异自检（jsdom 未安装则整文件跳过）。这是 **DOM 级冒烟**：把新模块 + 新 UI 装进 jsdom，用假的 `GM_xmlhttpRequest` 驱动完整分析，实测 KPI 数值（目标库 4 / 重复 2 / 新增可共享 1 / 不可共享 1 / 新增价值 ¥42.00）、分类筛选、表格与网格切换、目标失败提示、并发分析都真的渲染进 DOM。
- 变异自检合计 10 处，确认守卫与断言都会变红。
- v2.21/22/23/32/34 套件全绿。

**实现里四个容易踩的坑（已处理）**：
- **Steam 的 JSON 把 steamid 当数字返回** → 17 位 sid64（≈7.66e16）超出 2^53 会被 `JSON.parse` 舍入成 `…930` 这种值，而本模块的 sid64 是字符串精确算出来的 → 直接用精确串查昵称表**永远 miss**。查表时同时尝试「精确串」与「与 Steam 相同的舍入值」两种键。
- **「失败」不等于「空库」** → `faGmGetJsonStrict` 对 401/404/超时/解析失败一律 `resolve(null)`。若把 null 当成"成功且空库"，目标库会被误报成「对方没公开游戏详情」，本人库会被误报成"本人没这些游戏"（全库虚算成新增）。现在两处都分开判定：登录态失效（`TOKEN_REJECTED`）、对方未公开（`EMPTY`）、本人库读取失败（`ok:false` + 不缓存，下次重试）各有各的提示。
- **分类逻辑只能有一份** → 三分类统一走纯函数 `faFitClassify`，生产路径 `faFitBuildGameRows` 必须调用它。否则回归测试测的就是没人调用的死代码（真出过：门禁 77 项全绿，而生产路径的分类被改坏仍然全绿）。现在把分类优先级对调注入到 `faFitClassify`，两套测试都会变红。
- **连点两次「分析」** → 两条 Promise 链会互相覆盖。已加运行序号守卫，旧链在每个 await 点自我作废，**不多打一轮批量请求**（DOM 用例实测：有守卫 1 轮 GetItems，无守卫 2 轮）。

**基线说明**：test-v2.12~v2.20 等 9 个旧套件依赖未入库的历史版本快照文件（见各套件头部注释），基线即 ENOENT 崩溃 —— 本次改动前后用 `git stash` 对比确认一致，与本次改动无关。

### v2.34 — 家庭库标记：多余"获取帮助" / 按钮竖排 / 沙箱与重绘丢标记

> 更新日期：2026年11月23日

**1. 标记行凭空多出一个"获取帮助"链接**

- 根因：`_faRelocateHelpBtn` 会把原生"获取帮助"链接搬进脚本按钮行，但家庭共享页的原生帮助链接藏在 `display:none` 的购买容器里——搬进可见行等于凭空多出一个链接。
- 修复：只搬**可见**的帮助链接（`getClientRects().length` 判定），隐藏的留在原处。

**2. "获取帮助"堆在"查看贡献者"上面（按钮行竖排）**

- 根因：`.fa-owned-actions` 的 flex 规则只在 keylol 域注入（`faKeylolInjectStyles`），商店页按钮行走原生 block/float 布局，被搬入的 wrapper 独占一行。
- 修复：两条 flex 规则移入商店页全局注入的 `faFlagCss`，按钮行恒为横排。

**3. 某些浏览器（如 Chrome）整块家庭库标记消失**

- 根因两类：① 沙箱差异下页面全局 `g_AccountID` 不可见 → `faAccountID=0` → `observer_2` 被闸门整体跳过；② React 重绘抹掉注入节点后无恢复机制（各浏览器 hydration 时机不同，表现为浏览器间不一致）。另：≤2.31 旧版本绿色横幅"只创建不插入"，未升级的浏览器也会整块无标记（本脚本无 updateURL，不自动跨浏览器升级）。
- 修复：`faAccountID` 增加 `application_config[data-userinfo].accountid` 的 DOM 兜底（token/steamid 初始化同改 DOM 取元素）；`addBanner` 幂等（先清 `#see_family_benefactor`/`[data-fa-banner]` 旧节点）+ 插入后 1.5s/4s/8s 三次"缺失才补插"校验；游戏名改 DOM 取防早渲染 TypeError。

**验证**：`node test/test-v2.34-mark-fixes.js` → 16 项全绿（帮助链接可见性为行为级断言：隐藏不搬/可见搬/无 wrapper 新建）；可见性守卫做变异验证（注入违规后对应变红）；v2.21/22/23/32 套件全绿。chrome-2bf2 实测：标记横排、无多余帮助链接；手动抹掉横幅+按钮后 1.5s 内自动补插且仅一份。
**基线说明**：test-v2.12~v2.20 等 9 个旧套件依赖未入库的历史版本快照文件（v2.15/v2.17/v2.20 等，见各套件头部注释），基线即 ENOENT 崩溃，与本次改动无关。

### v2.32 — 商店标记 / 中文搜索 / GOTY 数据源三处修复

> 更新日期：2026年11月20日

**1. 家庭组商店标记没标记已购游戏**

- 根因：`addBanner` 把"马上开玩/查看贡献者"按钮插进 `div.purchase_options_content`，而当前 Steam 商店页该容器默认为 `display:none`（实测页面 HTML 确认）→ 标记整块不可见。另两处隐患：已购判定用页面全局 `steamid`（沙箱下可能 `undefined`）、`thisgameInfo`/`already_owned_actions` 空引用会抛 TypeError 中断插旗。
- 修复：宿主改为可见的 `div.queue_overflow_ctn`；账号身份用 `saves.steamid` 权威值优先；缺 `GameInfo/owners` 早退；`already_owned_actions` 缺失时降级挂到可见宿主；Steam 未渲染原生横幅时补插绿色"在家庭库中"标记。

**2. 搜中文搜不出来、搜英文能搜出来**

- 根因：搜索索引用 `gi.name`，而家庭库 name 来自 `GetSharedLibraryApps` 的 `app.name`（英文）；中文名只异步补到 DOM、从不回写索引 → 中文 query 零命中。
- 修复：新增 `searchName = 英文名 + 中文别名`，每次搜索前用最新 `faGameNameCache` 刷新索引；拼音库改按 `searchName` 匹配（中文/拼音首字母/英文三路通吃）；命中中文时高亮并展示中文名。

**3. 控制台 `[FA] GOTY 数据获取失败：30 天内无可用文件` 恒报错**

- 根因：`steam-namespace` 仓库 `data/` 下只有 `2026.json`（年度汇总 143 条）与稀疏快照 `20260730.json`，**不再每日生成** `YYYYMMDD.json`。脚本按当天回退 30 天 → 30 个 404 + 一条误导性警告。
- 修复：主数据源改为年度汇总 `data/<当前年份>.json`，跨年兜底上一年；30 天快照降级为次级回退；警告文案改为"年度汇总与近 30 天快照均不可用"。

**报错归属澄清**（截图3 中另两类并非本脚本）：`[SGIS] fetchReviewSummary failed` 来自 `steam-game-library-viewer`（把 HTML 当 JSON 解析）；`ReferenceError: switchStateLoading is not defined` 来自 `steam-friend-manager`（活线 `.user.js` 调用但未定义）。

**验证**：`node test/test-v2.32-three-fixes.js` → 27 项全绿（含真实拼音库的中/英/拼音三路命中）；三处修复各做变异验证，注入违规后对应断言变红；历史 3 个 node:test 用例全绿；`node --check` 通过。

### v2.31 — 依赖渠道统一到脚本猫 + 修掉一行畸形 @connect

> 更新日期：2026年11月20日

- 拼音字库与 App Detail 库改从脚本猫**钉版本**引入（`scriptcat.org/lib/7517/1.1.0`、`lib/7516/1.2.0`），不再从 GreasyFork 拉取 —— GreasyFork 对国内网络可达性不稳，库拉不到时拼音搜索与游戏详情/多地区价格全线失效，而头部看不出任何异常。
- 库内容与原 GreasyFork 版一致（App Detail 归一化行尾后逐字节相同；拼音字库同为 618 行，唯一差异是 `@author` 署名），功能零变化，纯粹换下载源。
- 顺手修掉头部一行畸形 `// @connect 已声明；historic ...` —— 那是一句被误写成 `@connect` 的中文说明，会被脚本管理器当成一个域名塞进 connect 白名单。
- 测试：`node --test steam-family-analysis/test/*.test.js` → 现有 3 个 node:test 用例全绿（25 / 15 / 18 项）；另有 9 个历史用例引用 `steam-family-game-analysis-v2.1x.js` 等**从未入库的历史快照文件**（git 全历史查无此文件），报错与本次改动无关，属既有缺口。

### v2.20 — 「游玩动态」标签页改版：每行 5 列高清横板封面网格

> 对应脚本：`steam-family-game-analysis-v2.20.js`（当前版本 `2.20`）
> 更新日期：2026年10月11日

参考 `steam-friend-manager-1.5.2.js` 的家庭组游玩动态重新设计本插件的「游玩动态」标签页。

**1. 游戏网格：3 列小图标行 → 每行 5 列高清横板封面卡片**

- 封面改用 **capsule_616x353 高清横板**（`faLoadCoverHD` 三级缓存：内存 → GM 持久化 LRU → 4 CDN 探测链），卡片按 `aspect-ratio:616/353` 裁切，悬浮上浮 + 青色描边。
- 网格用 `repeat(auto-fill,minmax(148px,1fr))`：面板内容区 832px 时**恰好 5 列**，窄屏自动降为 4/3 列（无需媒体查询）。
- 卡片信息：游戏名（异步补中文名，`data-fa-appid`）+ 「近2周 / 总计」中文时长（新增 `faFmtDurCn`，"8小时37分"），封面左下角叠加**家庭库拥有者头像角标**（最多 3 个 + 溢出计数，悬浮显示全部拥有者昵称）。

**2. 成员头部重排（对齐参考图）**

- 头像改为**真实头像优先**（`family_member.avatar` / `familyInfo.steamIdtoAvatar`，来自 GetPlayerLinkDetails `public_data.avatar`），无头像回退首字色块（新增 `faMemberAvatarHtml`，`<img>` 失败自移除避免破图）。
- 昵称行新增「库内 N」「N 款」徽章 + 近2周记录摘要；双进度条（近2周 绿 / 总计 琥珀）移到昵称右侧，数值用中文时长。
- **进度条对齐**：成员头部与进度条内部都改用 CSS Grid 固定列（头部 `34px 180px 1fr 26px 14px`；进度条 `38px 1fr 72px`），昵称/徽章长短与数值文案长短（`4353小时15分` vs `2.3万小时`）都不再影响进度条左右两端 —— 各行进度条起止位置严格对齐。头像加 `box-sizing:border-box`，描边不撑破 34px 列；窄屏（<760px）压缩昵称列与数值列，对齐关系不变。
- 新增**单成员刷新按钮**：只重取该成员 `GetRecentlyPlayedGames` + `GetOwnedGames` 并原地重渲染，不再整页重算。

**3. 新增「家庭成员总游玩时长对比」横向条形图卡片（参考图第二张）**

- 位置在工具栏之后、成员详情之前；标题为 `家庭名 · 家庭成员总游玩时长对比`（家庭名取 `familyInfo.family_name`，紫色强调）。
- 按**总时长降序**排列，最长者条宽 100%，其余按比例；数值显示 `23241.3h`（1 位小数），极短条 `min-width:3px` 保底可见（对齐参考图里 12.8h 的那一丝）。
- **「我」高亮**：当前登录成员（`saves.steamid`）的名称与进度条同时切换为蓝色（`#2f80ed→#54a0ff`），其余成员为绿色（`#2ea043→#3fb950`）；悬浮显示精确「总时长 / 近2周」。
- 超过 4 名成员时列表内部滚动（`max-height:170px` + 细滚动条），不撑高面板。

**4. 其他**

- 移除成员网格的社区小图标路径（原 36px 方形容器塞 2.66:1 胶囊的裁切问题随卡片改版一并消失）；社区图标链仍服务于购买动态/贡献详情等标签页。
- 「游玩动态」标签页主刷新按钮与 24h 缓存、`_faProgressiveRender` 渐进渲染逻辑保持不变。

**验证**：`node --check` 语法通过；`test/test-v2.20-playactivity-covers.js` **54 项**断言全过（中文时长 7 种边界/成员头部结构/5 列网格与高清封面管线/拥有者头像角标与溢出/头像兜底两种分支/CSS 列数实算为 5 列/对比卡片降序与自身高亮、数值与条宽格式、滚动与保底宽度）。

### v2.18 — 修复打折曲线弹窗无法打开 + 价值洞察"一直加载中"（持久化缓存先出 UI，后台静默刷新）

> 对应脚本：`steam-family-game-analysis-v2.18.js`（当前版本 `2.18`）
> 更新日期：2026年10月11日

**1. 愿望单打折曲线弹窗打不开（`window._faOpenWlCurve is not a function`）**

- 根因一：v2.17 的 📈 按钮用内联 `onclick="window._faOpenWlCurve(event, ...)"`。砂箱模式下（Tampermonkey/ScriptCat）`window` 是脚本砂箱的代理对象，页面内联脚本读取不到挂在它上面的属性 → 每次点击都抛 TypeError（日志里成片报错）。
- 根因二：`faOpenWlCurve` 签名是 `(appid, name, basePrice)`，而内联调用传了 4 个参数 `(event, appid, name, basePrice)` → 即使能取到函数，appid 也会被 event 对象顶掉、name/basePrice 全部错位。
- 修复：按钮改为 `data-fa-curve-appid/-name/-base` 属性 + `document` 级 click 事件委托（直接调用脚本闭包内的 `faOpenWlCurve`，与砂箱实现无关）；函数签名补 `ev` 占位并做 `appid` 合法性校验；同时仍把函数挂到 `unsafeWindow`/`window` 作为兼容兜底（`faExposeGlobal`）。名称改用 `faEscAttr` 做属性转义。

**2. 价值洞察长期"加载中"**（v2.17b 已把批量 appdetails 改单请求，但仍会卡）

- 根因一：`viCache` 只活在 window 上，页面刷新即清空 → 每次打开都全量重来（GetItems 数十批 + 残余 appdetails 单请求 × 3 并发 + 429 降速串行，数百条要数分钟）。
- 根因二：残余 appdetails 兜底被 `await` 在主流程里，主流程不结束就一直显示加载态。
- 根因三：预热竞态 —— 预热（打开面板 3s 后静默加载）先启动时 `viCache.preheated=true`；用户此时点开标签页只显示"预热中…"，而预热结束分支直接 `return` 不渲染 → 永久停在"预热中"。价格加载失败时同样没有出路。
- 修复：①**持久化缓存**（IDB 主存 + GM 兜底，精简数组编码，`faViCacheLoad/Save/Clear`）→ 打开标签页先用历史缓存渲染（跨 session 也秒开），再后台静默刷新；②主流程只 `await` GetItems + GetOwnedGames，残余 appdetails 改为**后台任务**（上限 300 条，增量回写 + 节流渲染），不再阻塞 UI；③渐进式渲染：GetItems 每批回写缓存并 700ms 节流重建，状态栏显示"后台更新中…当前显示 <时间> 的数据"，加载态显示分批进度；④预热完成/失败都做兜底渲染（失败给错误态 + 重试按钮），另加 120s 硬超时兜底；⑤卡死保护：`loading` 超过 90s 允许重启，"刷新价值数据"按钮可强制打断在飞请求；只有真拿到价格才写 `updatedAt`。

**3. 价格档位热力图：加载态 + 数值展示优化（同批）**

- 数值出现 `888.7399999999999` 这类浮点噪声：月度档位金额是"逐游戏累加"出来的浮点结果，而 `fmtV()` 对 <1000 的值直接输出原始浮点。修复：新增 `viTrunc2/viFmt2`（**最多 2 位小数，多余位舍去**，并修正 `1.29*100=128.99999999999997` 这类乘法误差，避免舍去变成 -0.01 的累计偏差），累加时即截断，显示与 tooltip 同步使用；`≥1000` 走截断转 k（1234.57 → 1.2k，1000 → 1k）。
- 新增加载态：首次加载（尚无完整价格数据）/强制刷新时，热力图卡片显示"价格档位统计中 X%，完成后自动生成…"占位，不再输出会跳变的半成品数字；有历史缓存后台刷新时表格照常显示，标题挂橙色"更新中 X%"徽标。

**4. 打折曲线"已有打折也加载不出"（数据源解析错误）+ 无历史时画原价直线（同批）**

- **根因（关键）**：v2.17 按 `aug.historic` 解析 AugmentedSteam `/prices/v2` 响应，而**该接口响应里根本没有 `historic` 字段**（2026-10 实测抓包：只有 `current` / `lowest` / `bundled` / `urls`，完整历史只在 ITAD 网站，无匿名接口）→ `lows` 恒为空 → 弹窗永远"暂无历史价格数据"。
- 修复：新增 `faWlParsePriceHistory` 按真实结构解析（史低 `lowest{price,cut,regular,shop,timestamp}` + 聚合现价 `current{...}` + `urls.history` 完整历史链接），并兼容未来/老版 `historic` 数组；实测 CN 区样本（《海绵宝宝：潮汐巨神》2479650）解析出"史低 ¥68(-50%@Steam) / 原价 ¥136 / ITAD 现价 ¥136"。
- 缓存策略修正：成功 24h / 未收录 30min / **失败仅 3min**（v2.17 连 `null` 也缓存 24h，一次网络抖动就"锁死一天"）；弹窗失败态提供"重试获取历史价格"按钮。
- 绘图改为 `faWlRenderPriceCurve`：**有没有历史点都画参考线** —— 原价水平线（无折扣历史时的"原价直线"）、史低虚线（带折扣%）、现价虚线（带折扣%）、记录价格点折线 + 悬浮提示；同价自动去重；样本 <2 点显示"样本不足/暂无折扣历史记录"说明而非空白。
- 数据来源分层：现价优先取愿望单里的 Steam 价格（与页面一致），ITAD 第三方店铺现价仅作兜底；预测改用"史低样本序列"（单样本时明确标注"样本不足（按 180 天估算）"）。

**5. 价值洞察版式调整 + 入库价值趋势叠加曲线（同批）**

- 版式：**价格档位热力图 + 成员价值贡献上移到"价格-时长散点图"之前**，新顺序为 `KPI → 热力图 | 成员贡献 → 入库价值趋势 | 价格-时长散点图 → 状态栏`。
- 入库价值趋势（月度增量）在双层柱（原价浅/实付深）**之上叠加两条平滑趋势曲线**（参考能效曲线图样式）：原价趋势 `#54a0ff`、实付趋势 `#ff9f43`，Catmull-Rom 转三次贝塞尔平滑 + 外侧低透明度描边发光 + 数据点（月数 >26 时自动省略避免糊成一片）+ 末端数值标签（两线贴近时自动错开防叠字）+ 图例区分"柱=数值 / 线=趋势"；累积价值视图同步补齐数据点与末端标签，两视图坐标区加宽（`pR 20→58`）以容纳右侧标签。

**验证**：`node --check` 通过；`test/test-v2.18-curve-vi.js` **167 项**断言全过（曲线：按钮属性/转义/无内联 onclick/委托命中与未命中/参数顺序/非法 appid；缓存：往返/IDB+GM 兜底/清除/空数据不落盘；流程：冷启动渐进渲染+进度、热启动秒开+静默刷新、缓存新鲜不重复请求、预热竞态两种收敛、兜底不阻塞主流程、90s 重启/强制刷新/300 条上限、无令牌降级；热力图：截断与噪声修正/1.29 累加 100 次=129 无漂移/无 3 位以上小数/加载态与更新中徽标/千位转 k/空态；价格历史：**真实响应解析**（史低/折扣/店铺/ITAD 链接/无 historic 不再返回 null/historic 兼容）、无历史点仍输出原价直线、同价去重、有数据点画折线、完全无价返回空串、成功 24h/失败 3min/未收录 30min 三档缓存 TTL、单点预测下档；版式与趋势：热力图/成员贡献在散点图之前、双层柱保留、两条平滑曲线与贝塞尔控制点、图例与末端标签、数据点数量、月数 >26 省略点、累计视图点+末端标签）。另用真实接口对 6 款游戏（含截图中的 2479650）做过一次端到端联调。

---

### v2.17 — 借鉴 steam-friend-manager 1.5.2 五项能力（智能并发池/封面持久缓存/打折曲线+新史低预测/热力图数字开关/购买动态日期分组）

> 对应脚本：`steam-family-game-analysis-v2.17.js`（当前版本 `2.17`）
> 更新日期：2026年10月11日

**借鉴来源**：`steam-friend-manager-1.5.2.js`（并发池/封面三级缓存/预测算法/数字开关/日期分组），价格数据源参考 `steam-game-library-viewer 2.11.50`（AugmentedSteam prices/v2 匿名接口）。

1. **智能并发池 `faSmartPool`**（借鉴 `_concurrentPool`）：滑动窗口并发 + 429 自适应降并发（×0.7，下限 3 且不高于初始值）+ 指数退避重试 2 次（1.25s/2.25s）+ 幻影任务复查 + onProgress 防崩池；配套新增 `faGmGetJsonStrict`（429/5xx reject 供池感知限流，其余失败仍 resolve(null)）。接入点：`faWlEnrichFromStoreBrowse`（手写 3 worker → 池调度，保留启动错峰）、`enrichWishlistMeta`（appdetails 串行 250ms/批 → 双路并发池，被拒批次并入既有阶段2精查重试）。
2. **封面 URL 持久缓存**：`_faCoverGood` 由仅内存升级为 IDB 主存（`fa_cover_good_map`）+ GM_setValue 整体镜像（`faCoverGoodBkV1`，IDB 被清时兜底恢复），写入 2s 防抖 + beforeunload 冲刷 + 首次加载封面时惰性恢复，LRU 4000 条上限。命中后免 CDN 探测直载，消除刷新后的 404 风暴与白图闪烁。
3. **打折曲线弹窗 + 新史低预测**：家庭愿望单列表/封面视图卡片新增 📈 按钮（`window._faOpenWlCurve` 内联 onclick）。数据源 AugmentedSteam prices/v2（匿名，`historic` 记录低价序列），会话级缓存 24h。预测算法与 friend-manager 对齐：新史低序列取记录低价逐次加深节点、gap=median(相邻间隔)、可信度（≥3 高/2 中/1 低，单样本默认 180 天周期）、状态三态（upcoming/due/stalled）、下档折扣 ≈ last+median(step) 取 5 的倍数封顶 95%（折扣档位按愿望单元数据原价折算）。SVG 曲线含记录低价轨迹 + 史低虚线 + 现价参考线。
4. **热力图数字显隐开关**：入库热力图格子（cellSize≥12）渲染入库数字（描边保证亮色格可读），家庭块头部新增全局"隐藏/显示数字"开关（hmWrap 事件委托，作用于全部成员块；异步渲染的成员块读取当前状态保持一致）。
5. **购买动态按日期分组**（借鉴 `buildDynamicGroups` 思路）：列表/封面两视图页内按日期变更插入分隔行/分隔条（含当日款数统计），不影响既有排序与分页。


**v2.17 追加修复（家庭愿望单无法加载，2026-10-11）**：Steam 2026-07 愿望单改版导致两级来源同时失效——(1) SSR 数据迁移到 valve-ssr-data 脚本节点，旧 JSON.parse 扫描器解析不到：faWlExtractQueryDataFromText 新增节点解析（renderContext.queryData 首选 + loaderData 字段扫描兜底 + 旧格式回退）；(2) wishlistdata 分页端点已下线（302→商店首页，请求被静默吞掉）：faWlFetchFromApi 改用 IWishlistService/GetWishlist/v1（匿名可用，单次全量，含 vanity→steamid64 解析）；(3) enrichWishlistMeta 对 JSON 字面量 null 响应体加守卫（原对每批次抛 TypeError 风暴）。实测：真实愿望单页 SSR 提取 1369 条目 + 20 StoreItem 详情，IWishlistService 匿名返回 1402 条目；test-v2.17-wishlist-fix.js 11 项断言全过。


**v2.17b 追加修复（价值洞察一直加载中，2026-10-11）**：实测发现 appdetails 批量接口也已被 Steam 下线——多 appid 逗号分隔返回 400（登录态返回 200 + 字面量 null），单 appid 仍正常，导致 GetItems 未覆盖游戏的 appdetails 兜底全部失败（1046 条全部"响应体为 null/非对象"，价值洞察无限等待）。修复：enrichWishlistMeta 由 25 个/批批量请求改为单 appid 请求 + faSmartPool 3 路并发（前 8 条 80ms 错峰；429 自适应降速 ×0.7 下限 1 + 1s/2s 退避重试 2 次），阶段2精查重试同样改单条；faSmartPool 降速下限由 3 改为 1（持续限流时最终降为串行止血）；中文名缓存落盘改为阶段结束统一一次（消除单请求模式写风暴）。实测单 appid 接口正常（Dota 2 200）而批量 400。test-v2.17b-appdetails-single.js 15 项模拟断言全过（正常/下架不重试/null 精查恢复/429 退避 3 次调用/混合场景/进度回调）。

**验证**：`node --check` 语法通过；`test-v2.17-borrow.js` 32 项模拟断言全过（并发池结果对位/峰值≤cap/429 重试与退避耗时/重试上限/非 429 不重试/空表/同步 throw/progress 防崩，预测五场景 conf/gap/lastCut/nextCut 封顶/三态/字段完备）。

---


### v2.01 — 修复 React 页面水合冲突 error #418（React hydrate 真实状态检测）

> 对应脚本：`steam-family-game-analysis-v2.01.js`（当前版本 `2.01`）
> 更新日期：2026年08月15日

**问题**：Steam 新版商店页（愿望单/搜索/首页等）由 React SSR + hydrate 渲染。脚本在 hydrate 完成前修改 React 管理的 DOM（游戏卡片标记、愿望单标记、header 导航注入），触发 React error #418（Hydration failed），导致整页重渲染、脚本注入元素被清除。v1.90/v1.97 用固定 2s/3s 延迟规避，但慢网络/慢设备下 React bundle 可能晚于该时刻才加载并 hydrate，固定延迟不可靠。

**修复方案**：检测 React 根容器上的 `__reactContainer$` 标记（`hydrateRoot`/`createRoot` 执行时由 React 写入，React ≤17 兼容 `_reactRootContainer`），水合完成前禁止一切对 React 管理 DOM 的修改：

- **新增水合检测工具**（`faGetReactRootEl` / `faIsReactHydrated` / `faRunAfterHydrate` / `faSchedulePostHydrateScan`）：
  - `faIsReactHydrated()`：无 React 根（非 React 页面）视为已水合，行为与之前完全一致；检测到 `__reactContainer$` 后额外 600ms 缓冲（React 19 并发水合可能分片进行）再执行注入
  - `faRunAfterHydrate(fn)`：等待水合完成后执行，60s 超时后放弃（优先保护 Steam 页面）
  - `faSchedulePostHydrateScan()`：防重入的全页补扫调度，水合前被守卫跳过的卡片在水合完成后仍能被标记
- **`faScanCards` 加水合守卫**：水合完成前不扫描、不设置 `data-fa-scanned`（属性修改同样会触发 hydrate mismatch），改为调度水合后补扫
- **`addflag` 入口加水合守卫**：统一覆盖所有页面 observer 直接调用 `addflag` 的路径（首页/搜索/分类/capsule 页/搜索建议等）
- **`_faScanNewWishlist` 加水合守卫**：水合前不设置 `dataset.faWlScanned`/`style.position`，首次扫描由水合检测驱动（替代 v1.90 固定 3s/5s 延迟），水合后首扫 + 3s 补扫，观察器保留兜底
- **header DOM 注入改为水合等待**：`plug`（商店菜单入口）/`plugDropdown`（账户下拉入口）/`plugWishlistSibling`（愿望单链接旁入口）三处由 `setTimeout(…, 2000)` 改为 `faRunAfterHydrate(...)`，保留各自内部重试与 MutationObserver 重注入兜底

**收益**：不再依赖不可靠的固定延迟，React 页面不再报 error #418；非 React 页面（Keylol、游戏详情页、steamdb.keylol.com）行为不变。

修改文件：`steam-family-game-analysis-v2.01.js`（@version 2.00 → 2.01，净增约 76 行）、`README.md`。通过 `node --check` 语法校验。

---

### v1.88 — 移除"查看贡献者"按钮,贡献者信息合并到"查看购买日期"tooltip

> 对应脚本：`steam-family-game-analysis-v1.83.js`（当前版本 `1.88`）
> 更新日期：2026年08月07日

**问题**：游戏详情页"查看贡献者"按钮将原生"获取帮助"按钮挤到下一行,导致按钮区域布局错乱(2×2 网格而非单行排列)。

**修复方案**：移除独立的"查看贡献者"按钮,将贡献者信息附加到已有的"查看购买日期"浮动提示中,避免重复增加按钮。

- **移除"查看贡献者"按钮**：删除 `owned==true` 和 `owned==false` 两个分支中的 `#see_family_benefactor` 按钮创建代码(含红色角标、弹窗 `ShowAlertDialog`、`observer_1` 点击监听器)
- **移除辅助函数**：删除 `_faRelocateHelpBtn()`(原用于将原生"获取帮助"按钮移入脚本按钮行)和 `_faEnsureBenefactorLast()`(原用于确保"查看贡献者"始终在按钮行末尾),这两个函数随按钮移除已无用途
- **移除 CSS**：删除 `.fa-owned-actions #see_family_benefactor` 专用样式规则,保留 `.fa-owned-actions` flex 布局(仍用于 `owned==false` 场景的"马上开玩"按钮行)
- **贡献者信息附加到"查看购买日期"tooltip**（`owned==true` 场景）：
  - 新增 `_faAttachContributorTip()` 函数,在原生所有权横幅中搜索"查看购买日期"链接(兼容中英文),通过 `setAttribute('data-tooltip-text', ...)` 附加贡献者信息
  - tooltip 内容包含：贡献者人数 + 全部贡献者名称(从 `steamIdtoName` 解析)+ 共享入库时间 + 距今天数
  - 含 6 次 × 500ms 重试机制,覆盖 Steam 异步加载延迟
- **贡献者信息附加到横幅 span title**（`owned==false` 场景）：
  - 原 `title="共享入库：..."` 增强为包含贡献者人数、名称列表、共享入库时间的完整 tooltip
- **移除弹窗**：原点击"查看贡献者"弹出的 `ShowAlertDialog` 对话框(含游戏名、家庭组、贡献者列表、共享机制说明)一并移除,所有信息已浓缩到 tooltip 中

**收益**：按钮区域恢复为 Steam 原生布局("马上开玩" + "获取帮助"单行排列),不再因脚本注入的额外按钮导致换行;贡献者信息仍可通过悬停"查看购买日期"查看,无需额外点击。

修改文件：`steam-family-game-analysis-v1.83.js`（@version 1.87 → 1.88，净减约 120 行）、`README.md`。通过 `node --check` 语法校验。

---

### v1.87 — 重新设计脚本图标（@icon）

> 对应脚本：`steam-family-game-analysis-v1.83.js`（当前版本 `1.87`）
> 更新日期：2026年08月06日

原 `@icon` 使用 Wikimedia 上的 Steam 官方 logo，缺乏插件辨识度。重新设计为呼应「家庭游戏分析」核心功能的「家庭柱阵」图标。

- **新图标构成**：64×64 圆角方形（rx14）底，使用紫(#8b5cf6)→粉(#ec4899)→橙(#f59e0b)对角线性渐变，暖色调传递「家庭」温度感；前景为 4 根白色圆角柱状条（交错透明度 .72/.85/.97/.80 形成层次），柱顶各置一个白色圆形头像，底部一条半透明基线 —— 同时呼应插件的「贡献分布柱状图」与「家庭成员」语义
- **缩放适配**：粗体方块+圆形造型在 16px favicon 尺寸下仍可辨识，避免细线图标小尺寸糊化；经多尺寸（64/32/16px）渲染对比，从「家庭网络」「家庭柱阵」「家庭环形」三套候选方案中选定「家庭柱阵」
- **编码**：SVG 经 URL 编码（仅 `<`→`%3C`、`>`→`%3E`、`#`→`%23`）内嵌为 `data:image/svg+xml` 数据 URI，无需外部网络请求，消除对 Wikimedia CDN 的依赖

修改文件：`steam-family-game-analysis-v1.83.js`（@version 1.86 → 1.87，仅替换 @icon）。通过 `node --check` 语法校验。

---

### v1.83 — 全局游戏搜索（中文/拼音/英文）+ 游戏详情浮窗

> 对应脚本：`steam-family-game-analysis-v1.83.js`（当前版本 `1.83`）
> 更新日期：2026年08月06日

**新增：全局游戏搜索（中文/拼音/英文）**：

参考 `steam-game-library-viewer-2.9.56` 的 `buildSearchIndex` / `searchGames` / `_gsJumpToGame` / `showGameDetailPopup` 实现，适配家庭组数据模型（`saves.familyGameList.GameInfo` + `wlCache.data.GameInfo`）。

- **搜索框位置**：标题栏"现在扫描家庭库"按钮左侧，与家庭组信息、扫描按钮同行
- **拼音字库**：通过 `@require` 引入 `sglv-pinyin.lib.js`（6700+ 汉字→拼音首字母查表），支持中文/拼音首字母/英文模糊搜索
- **搜索索引**：面板打开时预构建，索引家庭库全部游戏 + 家庭愿望单游戏（去重，家庭库优先级 > 愿望单）
- **搜索结果下拉**：前 30 条匹配项，每项含封面缩略图（48x18px CDN capsule）、高亮游戏名、来源徽章（家庭库/愿望单）、多人共享徽章、AppID
- **键盘导航**：↑↓ 选择、Enter 查看详情、Esc 关闭，鼠标 hover 同步聚焦
- **输入防抖**：150ms 防抖，减少不必要的索引查询

**新增：游戏详情浮窗**：

- **数据来源**：通过 `@require` 引入 `sglv-app-detail.lib.js`，调用 `SGLVAppDetail.loadDetail()` 获取 Steam appdetails API 数据（内存 5min + 磁盘 24h 双层缓存）
- **浮窗内容**：封面大图（capsule hero）、游戏名、Metacritic 评分（带颜色分级链接）、评测摘要、简介、开发商/发行商/发售日期/平台/价格、类型标签、截图（最多 6 张，横向滚动）、操作按钮（商店页面 + 贡献者信息）
- **贡献者展示**：家庭库游戏在浮窗底部显示所有贡献者名称（从 `saves.familyInfo.steamIdtoName` 解析）
- **加载态/错误态**：加载中显示旋转动画，失败显示错误信息 + 重试按钮
- **关闭交互**：点击遮罩层、关闭按钮、Esc 键均可关闭

**宿主 API 注入**：

- 向 `SGLVAppDetail` 库注入家庭组宿主 API（`getOwnedGames` / `isGameOwnedByMe` / `getGameOwnerNames` / `getActiveSteamId`），使库能感知家庭组成员的拥有/共享状态

**`@require` 依赖**：

- `sglv-pinyin.lib.js`（v1.0.0）—— 拼音首字母查表 + `searchByPinyin` 通用搜索
- `sglv-app-detail.lib.js`（v1.1.0）—— appdetails API 抓取/缓存/解析 + 多地区价格

**`@connect` 新增**：

- `api.augmentedsteam.com` —— 汇率获取（AugmentedSteam）
- `open.er-api.com` —— 汇率降级（open.er-api.com）

**涉及文件**：`steam-family-game-analysis-v1.83.js`（v1.82 → v1.83，净增约 500 行）、`README.md`。通过 `node --check` 语法校验。

**代码审查修复（P0-P3）**：

- **P0：ESC 事件冲突** — 详情浮窗 ESC 处理器改用捕获阶段 + `stopImmediatePropagation()`，阻止 ESC 冒泡到面板级 `escHandler`，避免详情浮窗和面板同时关闭
- **P0：异步竞态** — `_faLoadAndRenderDetail` 引入请求 token（`_faDetailToken`），快速连续点击不同搜索结果时旧请求完成后丢弃结果，不覆盖新请求渲染的内容
- **P1：面板关闭泄漏** — `closePanel()` 增加搜索/详情状态清理：调用 `faCloseDetailPopup()`、清除防抖 timer、移除 `document` 上的 mousedown 捕获监听、清空 DOM 引用、递增 token 使在途请求失效
- **P1：拼音库延迟加载** — `_faPinyinLib` 从一次性求值变量改为 `_faGetPinyinLib()` 实时求值函数，解决 `@require` 脚本因网络延迟晚于主脚本执行时拼音库永久不可用的问题
- **P1：mousedown 监听堆积** — 全局 mousedown 监听保存为 `_faGsDocMousedownHandler`，`closePanel` 中 `removeEventListener`，避免多次开关面板后监听器堆积
- **P1：XSS 防护** — 截图 URL、封面 URL、Metacritic URL 写入 HTML 属性时统一使用 `faEscAttr()` 转义
- **P2：死代码清理** — `subText` 三元表达式两个分支完全相同，简化为直接赋值
- **P2：愿望单索引更新** — 愿望单数据异步加载完成后标记 `_faSearchIndexBuilt = false`，下次搜索时自动重建索引
- **P2：封面 fallback** — 搜索结果缩略图 `onerror` 接入 `faLoadCover()` 多 CDN fallback 链（首次失败尝试 faLoadCover，二次失败才隐藏）
- **P2：贡献者按钮** — 无点击事件的 `<button>` 改为 `<span style="cursor:default">`，避免误导用户
- **P3：防抖 timer 清理** — 已包含在 P1 面板关闭清理中

---

### v1.82 — 家庭共享标记描述精简 + 按钮行布局修复

> 对应脚本：`steam-family-game-analysis-v1.82.js`（当前版本 `1.82`）
> 更新日期：2026年08月06日

**家庭共享横幅描述精简**：

- 原"您的 Steam 家庭库中已有《游戏名》· 共享入库 YYYY-MM-DD HH:mm:ss (N 天前)"过长且信息冗余，精简为"已在家庭库中 · N 天前"
- 完整共享入库时间戳移至 `<span title>` 悬停提示，鼠标悬停可查看精确时间
- 移除冗余游戏名（页面标题已展示），减少视觉噪音

**按钮行布局修复 — "查看贡献者"始终在最后且不换行**：

- 新增 `.fa-owned-actions` CSS 类：`display:flex; flex-wrap:nowrap` 强制按钮单行排列，`gap:8px` 统一间距，`float:none` 消除 Steam 原生浮动布局导致的换行
- 新增 `_faRelocateHelpBtn()` — 在 `owned==false` 场景中搜索原生"获取帮助"按钮并移入脚本按钮行（`#see_family_benefactor` 之前），确保"查看贡献者"始终位于最末
- 新增 `_faEnsureBenefactorLast()` — 在 `owned==true` 场景中轮询检测 Steam 动态追加的按钮，自动将"查看贡献者"移至末尾（6 次重试 × 500ms 覆盖 Steam 异步加载）
- 移除冗余"安装 Steam"按钮（家庭共享场景下用户已安装 Steam，该按钮无实际用途）
- `owned==true` 和 `owned==false` 两个分支均接入 flex 布局类与排序保障逻辑

**涉及文件**：`steam-family-game-analysis-v1.82.js`、`README.md`

---

### v1.81 — 性能与持久化大重构：faIDB / faPCC / 切 tab 渐进式

> 对应脚本：`steam-family-game-analysis-v1.81.js`（当前版本 `1.81`）
> 更新日期：2026年08月05日

**单文件嵌入三大基础设施 + 全面缓存接入**：

① **faIDB**（IndexedDB KV 存储）—— 解决 GM_setValue 5MB 上限 + 大对象同步写卡顿。`saves`（家庭库大对象，数千款游戏，1-2MB）/ `faGameNameCache`（中文名缓存，30 天 TTL）/ `faCooldownRegistry`（共享冷却记录）/ `fa_bundle_cache` / `fa_dlc_db_cache` / `fa_app_types_cache` / `fa_goty_cache` 全部从 GM_setValue 迁移到 IDB，GM 仍保留作为冷备兼容。`savestorage` 改为 IDB + GM 双写，IDB 写入是异步非阻塞（fire-and-forget），主线程不再卡顿。

② **faPCC**（PersistentComputeCache 持久化计算缓存）—— 跨 session 复用计算结果。提供 `getOrComputeSync(key, schemaVer, inputSig, computeFn)` / `getSyncWithMeta` / `invalidate` / `clear` / `hydrate` API。输入签名 = 库存指纹（扫描时间 + 游戏数 + 成员 steamid 列表），数据变更自动失效；schema 版本号支持业务升级强制重算；`hydrate` 启动时从 IDB 同步预热所有 `fpcc_*` 缓存到内存，首屏 0 ms 命中。

③ **faComputedCache + faBizCached** —— 会话内 + 跨 session 双层缓存。会话内快速路径同步读写；跨 session 走 faPCC + IDB 落盘。

**大数据计算全面接入缓存**（基于库存指纹 + 关键字段 hash 自动失效）：

- `computeAllHeatmaps` —— 家庭整体 + 各成员每日入库热力图（切 heatmap tab 不重算）
- `computeMemberActivity` —— 成员活跃度 + 健康分（切 member tab 不重算，含按天签名避免 daysSinceLatest 缓存陈旧）
- `computeMemberOverlapMatrix` —— 共同游戏矩阵（v1.80 session 内缓存升级为双层）
- `computeMemberRadar` —— 成员雷达 5 维度数据
- `computeWishlistStats` —— 愿望单 KPI/价格区间/标签/类型（缓存键含 wlCache.updatedAt）
- `renderValueInsightsContent` —— 价值洞察主循环（gameList.forEach 几千次），缓存键 = saves.lastupDateTime + viCache.updatedAt + priceData/playtimeData 长度 + playtimePending 状态

**切 tab 渐进式渲染**（参考 2.9.30 wishlist / 2.9.50 思路）：

- 新增 `faRenderedTabs` —— 缓存每个 tab 的 innerHTML + 签名
- 新增 `_faProgressiveRender(tabId, panel, contentSelector, renderFn)` —— 切 tab 时先看 faRenderedTabs 缓存：命中则立即恢复 innerHTML（用户 0 ms 看到），后台 `setTimeout(0)` 异步调原始 render（走 faPCC/faComputedCache 缓存 0 ms 完成），`MutationObserver` 监听 DOM 变更自动保存下次缓存
- 扫描完成时 `faComputedCache.clear() + faPCC.clear() + faRenderedTabs.clear()` 失效所有依赖库存指纹的缓存

**游戏详情页"查看贡献者"弹窗增强**：

- **共享入库时间** —— 从 `IFamilyGroupsService/GetSharedLibraryApps` 的 `rt_time_acquired` 字段读取（UNIX 秒级时间戳），可读格式显示 `YYYY-MM-DD HH:mm:ss` + 距今天数（今天/昨天/N 天前）
- **右栏"在家庭库中"横幅副标题** —— 增加"· 共享入库 YYYY-MM-DD HH:mm:ss (N 天前)"灰色副文本
- **"查看贡献者"按钮 tooltip** —— 多行格式 `贡献者：N 人\n入库时间：YYYY-MM-DD (N 天前)\n点击查看贡献者详情`
- **弹窗内容重构**（`ShowAlertDialog`）—— 三段式布局：
  - 头部：游戏名 + 家庭组（带分隔线）
  - 中部：共享入库时间 + 贡献者列表（带圆形序号徽章，第一个标"最早"+ 卡片式背景）
  - 底部：24 小时家庭共享冷却机制说明（带分隔线 + 灰色脚注）
- 工具函数：复用 `timestampToTime` 统一时间格式，`faEsc` 防 XSS

**收益**：

- 首次开面板：0 ms 看到内容（IDB 预热 + faPCC hydrate + 切 tab 渐进式）
- 数据刷新后：用户立即看到结果，后台异步 patch
- 多次开/关面板：首次同步重算后落 faPCC + IDB，后续直接命中
- 5MB 容量限制解除：saves 大对象走 IDB 容量无限制
- 同步写阻塞消除：savestorage 改为 IDB 异步 + GM 兜底
- **查看贡献者更信息丰富**：共享入库时间、距今多久、家庭组名一目了然（之前只有名字 + 最早购入者）

修改文件：`steam-family-game-analysis-v1.81.js`（v1.80 → v1.81，净增约 555 行）。通过 `node --check` 语法校验。冒烟测试 faIDB/faPCC/faComputedCache 核心方法（set/getSync/getSyncWithMeta/getOrComputeSync 命中/签名变化/schema 变化/hydrate 跨 session/clear/invalidate）全部通过。

### v1.80 — 共同游戏矩阵反向索引加速 + 库存指纹缓存 + 入库热力图

### v1.76 — 家庭愿望单与共享冷却新增"年度大作"筛选

文件：`steam-family-game-analysis-v1.76.js`（`@version 1.76`，基于 v1.75.js 副本创建）

#### 新增：年度大作(GOTY)数据获取模块

参考 `sglv-game-collection.lib.js` 的年度大作标签页实现，新增独立的 GOTY 数据加载模块：

- **数据源**：`https://raw.githubusercontent.com/steamplus-kit/steam-namespace/refs/heads/main/data/YYYYMMDD.json`（JSON 格式：`[{ name, date, appid }, ...]`）。
- **日期回退**：按当天日期回退最多 30 天查找最新可用文件，保证数据时效性。
- **缓存策略**：GM 存储 12h TTL，同步缓存加载（`faLoadGotyFromCacheSync`）确保面板首次渲染即可使用；异步加载命中缓存后后台静默刷新。
- **查询接口**：`faIsGoty(appId)` 快速判断某游戏是否为年度大作；`faGotyDateShort(appId)` 获取发售日期短格式。
- **预热机制**：面板打开后延迟 2s 后台加载 GOTY 数据，用户切到愿望单/共享冷却标签页时秒开。

#### 新增：家庭愿望单"年度大作"筛选项

- **KPI 卡片**：愿望单 KPI 行从 6 列扩展为 7 列，新增"年度大作"卡片（橙色 #f59e0b），展示愿望单中命中年度大作的游戏数量。
- **筛选按钮**：工具栏新增"年度大作"筛选按钮，点击后仅显示愿望单中命中年度大作数据的游戏。
- **年度大作徽章**：列表视图和封面视图中，命中年度大作的游戏卡片显示渐变橙红色"年度大作"徽章。
- **数据联动**：愿望单标签页渲染时自动加载 GOTY 数据，加载完成后刷新 KPI 计数与徽章。

#### 新增：共享冷却"年度大作"筛选与徽章

- **筛选按钮**：共享冷却工具栏新增"年度大作" toggle 按钮，激活时仅显示家庭共享库中命中年度大作的游戏，方便家庭组成员快速找到大作借阅。
- **年度大作徽章**：冷却中与可借用卡片封面右上角显示渐变橙红色"年度大作"徽章。
- **统计标识**：年度大作筛选激活时，工具栏统计区显示"★年度大作"标识。
- **空状态优化**：筛选无结果时显示"共享库中无年度大作游戏"提示。

### v1.75 — 贡献分布页"我的贡献"覆盖层（个人 KPI + 最近贡献 + 最近游玩）

文件：`steam-family-game-analysis-v1.75.js`（`@version 1.75`，基于 v1.74.js 副本创建）

#### 新增：贡献分布页左侧个人信息卡片文案调整 + "查看我的贡献"按钮

- **文案调整**：原"我加入时间"卡片文案改为"我于 XXXX 加入家庭组"格式，日期内联到文案中，语义更完整。
- **新增按钮**：卡片底部增加"查看我的贡献"按钮（青色渐变 + 网格图标），点击后覆盖贡献分布默认视图，展示个人贡献详情。

#### 新增：我的贡献覆盖层（KPI 卡片 + 最近贡献 + 最近游玩）

- **覆盖层结构**：点击"查看我的贡献"后，隐藏默认三列布局（柱状图 + 环形图 + 半年增量），在原位置渲染"我的贡献概览"覆盖层。覆盖层左上角提供"返回"按钮，点击后恢复默认贡献分布视图（含 Chart.js 图表重建）。
- **KPI 卡片行**（5 列，参考截图设计：彩色 SVG 图标 + 大号数值 + 标签 + 副标题）：
  1. **贡献游戏总数**（青色 #06cfbe）：我拥有的家庭库游戏总数，副标题显示占家庭库百分比与成员排名。
  2. **独占贡献**（橙色 #ff9f43）：仅我一人拥有的游戏数。
  3. **共享贡献**（紫色 #a78bfa）：与他人共同拥有的游戏数。
  4. **近30日新增**（绿色 #2ed573）：最近 30 天新增的贡献数，副标题显示增量百分比。
  5. **DLC 数量**（红色 #ff6b6b）：使用双源 DLC 检测（Barter.vg DLC 数据库 + Steam GetItems 类型映射），数据未就绪时回退名称启发式（匹配 DLC/Soundtrack/Season Pass/OST/Demo/Bundle 关键词），副标题标注数据来源与状态。
- **最近贡献面板**（左列）：按购入时间倒序展示我最近贡献的 10 款游戏，每项含封面图、游戏名（异步加载中文名）、购入日期、独占/共享标签。
- **最近游玩面板**（右列）：从游玩动态缓存（`paCache`）读取我最近游玩的游戏，按近2周游玩时长倒序展示 10 款，每项含封面图、游戏名、近2周时长/总时长。缓存不存在时后台静默拉取（`refreshPlayActivityData`）并 2 秒轮询自动刷新覆盖层。

#### 优化：DLC 数据获取逻辑（双源检测 + 预热缓存 + 增量更新）

参考 `steam-game-library-viewer-2.9.6` 的双源 DLC 检测模式，全面重构"我的贡献"覆盖层的 DLC 数据获取逻辑，确保 DLC 计数准确：

- **双源 DLC 检测**（`faIsDlc`）：① Barter.vg DLC 数据库（`bartervg.com/browse/dlc/json/`，约 2 万+条记录，Key 为 DLC appID）；② Steam `IStoreBrowseService/GetItems` 的 `type` 字段（type=1 为 DLC，type=6 为音乐）。两源取并集，任一命中即判定为 DLC，覆盖 Barter.vg 未收录的新 DLC 和冷门 DLC。
- **同步缓存加载**（`faLoadDlcDataFromCacheSync`）：脚本启动时同步从 `GM_getValue` 读取 DLC 数据库和应用类型映射缓存（48h TTL），确保面板首次渲染时 `faIsDlc()` 即可使用，避免 DLC 计数初始为 0。
- **异步预热机制**（`preheatDlcData`）：面板打开后延迟 2s 后台静默加载 DLC 数据库 + 应用类型（双源并发 `Promise.all`），用户浏览其他标签页时数据已在后台加载完成。数据就绪后若"我的贡献"覆盖层可见则自动刷新。
- **增量更新**（`faEnrichAppTypes`）：仅获取 `faAppTypeMap` 中缺失的 appIds（200 个/批、3 路并发），已有数据不重复请求，最小化 API 调用。缓存命中后重新筛选增量，避免全量重复获取。
- **覆盖层自动刷新**：`renderMyContributionOverlay` 渲染时若 DLC 数据未就绪（`dlcSourceReady === false`），后台触发双源加载并 `.then()` 自动刷新覆盖层，DLC 计数从名称估算自动更新为精确值，副标题从"名称估算·加载中"变为"双源数据精确"。
- **in-flight 去重**：`faDlcDbPromise` / `faAppTypePromise` 存储 in-flight Promise，避免并发调用触发重复网络请求。

#### 优化：标签页切换重置覆盖层

- 切换到贡献分布标签页时自动重置"我的贡献"覆盖层（隐藏覆盖层、清空内容、恢复默认视图），避免覆盖层残留导致 Chart.js 图表无法正常渲染。

### v1.74 — 家庭组加载重试与精准提示、价值洞察渐进式动态加载、标签页位置调整

文件：`steam-family-game-analysis-v1.74.js`（`@version 1.74`，基于 v1.73.js 副本创建）

#### 修复：家庭组加载误报"请确认已加入有效的家庭组"（网络重试 + 精准提示）

- **用户反馈**：已加入家庭组的用户在扫描时仍偶发收到"获取家庭组信息失败，请确认已加入有效的家庭组"提示。
- **根因分析**：① `faGmFetchRetry` 不处理 HTTP 状态码，429 限流/5xx 服务端错误的响应体直接进入业务层，被误判为"无家庭组"；② `getfamilyInfo` 未校验响应结构——Steam 接口抖动返回空 `response` 或缺 `family_group` 详情时，`json.family_group.name` 抛 TypeError 或响应为空，统一走了"未加入家庭组"提示；③ `getUserNameBySteamId` 使用裸 `XMLHttpRequest`，无 `onerror` 处理、非 2xx 永不 settle，昵称接口异常会导致整个获取链路卡死。
- **修复方案**：
  - `faGmFetchRetry`：429/5xx 视为可重试错误自动重试（1.5s 间隔递增），其他非 2xx 明确 reject 并携带状态码。
  - `getfamilyInfo` 拆分为 `fetchFamilyInfoOnce`（单次 + 响应校验）+ 重试包装：网络/接口异常自动重试最多 3 次（2s/4s 退避），仅当响应明确无 `family_groupid` 时判定 `NO_FAMILY` 立即失败，不再误伤已有家庭组的用户。
  - `getUserNameBySteamId` 改用 `faGmFetchRetry`，昵称接口失败时降级为兜底昵称（"成员+SteamID尾号"），不再阻塞家庭组信息主流程。
  - 扫描失败提示按错误类型区分：未加入家庭组 → 引导先创建/加入家庭组；网络/接口异常 → 说明已自动重试 3 次并建议检查网络/重新登录。
- **验证**：5 个场景冒烟测试全部通过（空响应重试、NO_FAMILY 不重试、前 2 次失败第 3 次成功、family_group 缺失重试、昵称失败兜底、持续 429 报网络错误）。

#### 优化：价值洞察渐进式动态加载（不阻塞页面显示，数据到达自动更新）

- **改造前**：切到价值洞察标签页显示整页加载动画，价格（GetItems + appdetails 兜底）与游玩时长（逐成员 GetOwnedGames）两路数据**全部完成**后才一次性渲染，等待期间无任何内容。
- **改造后（渐进式渲染）**：两路数据仍完全并发获取，但**价格就绪即先渲染**——KPI 总价值/人均/近90天、入库价值趋势、价格档位热力图立即展示；游玩时长相关区块（平均性价比 KPI、价格-时长散点图、成员贡献"均时"列）显示"统计中…"占位与旋转动画；**时长就绪后原地自动刷新**为完整视图并 Toast 提示"游玩时长数据已更新"。
- **降级容错**：任一数据流失败不再拖垮另一路——时长失败保留价格视图（时长区块显示失败占位），价格失败给出带"刷新价值数据"按钮的可操作错误页；`viCache.updatedAt` 仅在两路都成功时更新，确保部分失败时下次进页自动补拉。
- 配套改动：`renderValueInsightsContent` 新增 `opts.playtimePending` 参数；`buildViScatter`/`buildViMemberContribution` 支持 pending 占位渲染。

#### 优化：价值洞察标签页移至增长趋势之后、成员洞察之前

- **调整原因**：原顺序为 贡献分布 → 价值洞察 → 增长趋势 → 成员洞察，价值洞察（货币维度）插在数量维度（贡献分布/增长趋势）之间，逻辑割裂。现调整为 贡献分布 → 增长趋势 → 价值洞察 → 成员洞察，形成"数量维度→价值维度→成员维度"的自然递进。`tabDefs` 数组与 DOM 标签页容器同步调整。

#### 优化：入库价值趋势切换按钮调整

- **切换顺序**：原"累计（默认）→ 月度增量"，现改为"月度增量（默认）→ 累积价值"，月度增量作为默认视图更直观展示入库节奏。
- **命名调整**："累计"改为"累积价值"，语义更明确。
- `viTrendMode` 默认值从 `'cumulative'` 改为 `'monthly'`。

#### 优化：价值洞察加载性能（预热 + 并发 + 24H缓存）

- **24H 缓存**：`VI_CACHE_TTL` 从 30 分钟延长至 24 小时（`24 * 60 * 60 * 1000`），价格和游玩时长数据变化频率低，无需频繁刷新。手动刷新按钮仍可强制更新。
- **预热机制**：新增 `preheatValueInsightsData` 函数，面板打开后延迟 3s 在后台静默拉取价值洞察数据。用户浏览其他标签页时数据已在后台加载完成，切到价值洞察标签页时秒开，无需等待加载动画。
  - 预热模式静默执行（`isPreheat=true`），仅写入缓存，不渲染界面、不弹 Toast，失败也不报错。
  - 已有新鲜缓存或正在加载时自动跳过预热。
- **并发获取**：价格数据（GetItems + appdetails 兜底）与游玩时长（GetOwnedGames per-member）两条链路完全并发（`Promise.all`），无串行等待。每个成员的游玩时长请求也通过 `Promise.all(members.map(...))` 并发发送。
- **加载态优化**：预热数据已开始加载时显示"价值数据预热中，即将完成…"，而非完整加载提示，用户体验更流畅。

### v1.73 — 价值洞察标签页图表布局优化与内容去重

文件：`steam-family-game-analysis-v1.73.js`（`@version 1.73`，基于 v1.72.js 副本创建）

#### 修复：入库价值趋势横轴标签压缩看不清

- **根因**：`buildViTrendSvg` 横轴对每个月份都渲染 `X月` 标签（`m.split('-')[1] + '月'`），当入库时间跨度较大（几十个月）时，所有月份标签挤在有限宽度内互相重叠，形成无法辨认的灰色条带。
- **修复**：新增 `buildXLabels` 自适应稀疏化函数，采用双行标签策略——首行在年份切换处显示加粗青色年份标记，次行按 `interval = ceil(months.length / (cW/40))` 间隔显示月份标签，每个标签至少保留约 40px 宽度，确保横轴在任何数据量下都清晰可读。

#### 修复：价格-时长散点图过高且上方空白

- **根因**：散点图 Y 轴固定上限 250h、`svgH=280`，但绝大多数游戏游玩时长集中在 0-50h 区间，导致图表上方 60% 区域大面积空白，整体显得过于宽松。
- **修复**：Y 轴上限改为自适应——取数据 90 分位值上浮 15% 后取整到 50 的倍数（`yMax`，下限 50、上限 400），网格刻度按 `yMax/5` 动态生成；`svgH` 由 280 降至 210，气泡半径从 3-9 缩至 2.5-7.5，整体高度压缩约 25% 且数据填充更充分。

#### 优化：价值洞察标签页布局紧凑化

- KPI 卡片行间距 `margin-bottom` 14→8px、卡片间距 `gap` 10→8px；图表卡片行间距 14→8px、卡片间距 12→10px；卡片内边距 `padding` 12→10px。图例与坐标轴字号、间距保持不变。

#### 优化：入库价值趋势与增长趋势内容去重

- **问题分析**：原"入库价值趋势"的"数量"模式仅展示总入库数累计线（成员线全为零），与"增长趋势"标签页的"家庭成员游戏累计增长趋势"高度雷同（后者已有完整的成员累计游戏数 + 近90天入库对比），属于冗余。
- **重新设计**：将"金额/数量"切换改为"累计/月度增量"切换，聚焦货币价值维度：
  - **累计模式**：原价累计（灰色虚线）+ 实付累计（青色实线 + 面积）+ 节省面积（原价与实付之间的绿色半透明区域，tooltip 显示累计节省金额）+ 各成员原价贡献线（彩色）。与增长趋势的"数量累计"形成互补。
  - **月度增量模式**：每月原价（浅色柱）+ 实付（深色柱）双层柱状图，展示价值入库节奏，hover 显示原价/实付金额。横轴同样使用自适应稀疏化标签。

### v1.72 — 价值洞察数据加载修复（@connect 缺失 + 游玩时长请求方式 + appdetails 兜底）

文件：`steam-family-game-analysis-v1.59.js`（`@version 1.60`，基于 v1.58.js 副本创建）

参考 `Steam-Wishlist-Sidebar-1.0.9`（1.0.8/1.0.9 两轮修复）修复家庭愿望单：

#### 修复：折扣与即将推出统计不准确

- **折扣漏统**：① wishlistdata 旧格式只读 `subs[0]`，漏掉折扣在非首个购买选项的游戏 → 改取折扣最大的 sub；② `active_discounts` 无 pct 字段的促销此前不纳入统计 → 新增 `onSale` 字段，统计/筛选口径统一为 `discountPct>0 || onSale`；③ 跨会话元数据缓存（24h TTL）命中后直接信任旧价格/折扣 → 缓存命中条目标记 `_fromMetaCache`，后台经 GetItems 批量权威覆盖刷新（可纠正已开始/已结束的折扣）。
- **即将推出判定缺失**：此前完全没有发售状态追踪，未发售游戏与已发售游戏混同。现按 1.0.8 多源权威判定——`default_info.is_coming_soon` / wishlistdata `is_coming_soon` / `release_date` 未来时间戳 / `release_string` 未发售措辞（即将推出/Coming Soon/TBA/Q3 等），可回退 true→false 纠正旧数据；新增 `_releaseKnown` 标记，状态未知的条目纳入后台补全；旧版元数据缓存无此字段，自动触发一次迁移补全。
- **UI**：KPI 行新增「即将推出」卡片（6 列）与同名单项筛选；未发售无价格游戏价格位显示「即将推出」（原为空白），预购游戏与封面视图增加「即将推出」徽章；价格区间分布新增「未发售」桶（不再计入「未知」）；onSale 无百分比时显示「促销」标记。

#### 提速：加载卡顿与时间过长

- **wishlistdata 分页并发化**（参考 1.0.9 `fetchAllWishlistDataPages`）：每波 4 页并行拉取，替代串行逐页 + 300ms 等待；单页失败/为空即视为末页，按 appid 去重。
- **后台补全三段式**（参考 1.0.9 `enrichItemsFromAPI`）：新增 `faWlEnrichFromStoreBrowse`——`IStoreBrowseService/GetItems/v1` 批量补全（100 个 appid/批、3 路并发，`include_release` + `include_all_purchase_options`），一次请求拿到名称/价格/折扣/发售状态；`appdetails` 仅兜底 GetItems 后仍不完备的少量残余（下架/锁区/缺标签），补全耗时大幅下降。

### v1.72 — 价值洞察数据加载修复（@connect 缺失 + 游玩时长请求方式 + appdetails 兜底）

文件：`steam-family-game-analysis-v1.72.js`（`@version 1.72`，基于 v1.71.js 副本创建）

#### 修复：价值洞察标签页数据完全不加载

v1.71 新增的"价值洞察"标签页打开后数据全部为零/空白，根因有三层：

- **`@connect api.steampowered.com` 缺失（根因）**：`faWlEnrichFromStoreBrowse` 通过 `GM_xmlhttpRequest`（`faGmGetJson`）请求 `https://api.steampowered.com/IStoreBrowseService/GetItems/v1` 获取价格数据，但 `@connect` 声明中仅有 `store.steampowered.com` 与 `bartervg.com`，缺少 `api.steampowered.com`，导致 Tampermonkey 静默拦截所有 GetItems 请求，价格数据返回空对象。参考 `Steam-Wishlist-Sidebar-1.1.9`（line 23）与 `steam-game-library-viewer-2.9.2`（line 13）均声明了 `@connect api.steampowered.com`。修复：在 `@connect` 列表中添加 `api.steampowered.com`。
- **游玩时长请求改用 `GM_xmlhttpRequest`**：`faFetchMemberPlaytimeGames` 原使用 `XMLHttpRequest` 调用 `IPlayerService/GetOwnedGames/v1`，受 CORS 限制不稳定。参考 `steam-game-library-viewer-2.9.2` 的 `requestSteamAPI` 模式（`GM_xmlhttpRequest` + 30s timeout + HTML 响应检测），改用 `faGmGetJson`（封装 `GM_xmlhttpRequest`），依赖新增的 `@connect api.steampowered.com`，可靠性更高。
- **价格数据新增 appdetails 兜底**：价值洞察原仅调用 `faWlEnrichFromStoreBrowse`（GetItems），无任何回退。参考 `Steam-Wishlist-Sidebar-1.1.9` 的两段式补全策略（GetItems → appdetails），在 GetItems 完成后筛出仍缺价格的游戏（下架/锁区/未发售），调用已有的 `enrichWishlistMeta`（`store.steampowered.com/api/appdetails`，已在 `@connect` 中）兜底补全，与家庭愿望单标签页的补全逻辑保持一致。

### v1.71 — 价值洞察标签页（家庭库货币价值分析）

文件：`steam-family-game-analysis-v1.71.js`（`@version 1.71`，基于 v1.70.js 副本创建）

#### 新增：价值洞察标签页

参考 `html-demo/family-price-value` 原型设计，新增"价值洞察"标签页（coin 图标），从货币价值维度分析家庭库，与现有的"数量"维度（贡献分布/增长趋势）互补。

- **数据来源**：价格数据复用 `faWlEnrichFromStoreBrowse`（`IStoreBrowseService/GetItems`，100 个/批、3 路并发），per-game 游玩时长新增 `faFetchMemberPlaytimeGames`（`IPlayerService/GetOwnedGames`，返回 `{appid, playtime, recent}`）；数据缓存 30 分钟（`viCache`，`window` 级别跨标签页复用），支持手动刷新。
- **KPI 卡片**：共享库总价值（原价合计 + 实际支付 + 折扣节省百分比）、人均贡献价值、近90天新增价值、平均性价比（实际支付 ÷ 总游玩时长 ¥/h）。
- **入库价值趋势**：SVG 折线图，支持金额/数量切换；金额模式展示各成员累计原价贡献线 + 总计虚线，数量模式展示总入库数累计；复用 `growthColors` 调色板，含数据点圆点标记与图例。
- **价格-时长散点图**：X 轴价格（对数刻度，¥0.5–¥400），Y 轴总游玩时长（h），气泡大小映射近两周时长；踩雷警戒区（¥100+ 且 <10h）以红色虚线框标注，踩雷游戏红边高亮；hover 显示游戏名/价格/时长/近两周。
- **价格档位热力图**：近 6 个月 × 6 档价格（免费/<¥50/¥50-100/¥100-200/¥200-500/≥¥500）矩阵，色块深度映射消费金额，4 级渐变色阶（蓝→青→橙→红）。
- **成员价值贡献**：每成员一行（首字头像 + 游戏数/价值/均时/折扣 + 贡献占比进度条 + 百分比），hover 高亮。
- **多货币支持**：所有金额展示使用 `faCurrency.symbol`（用户主货币），散点图/热力图/成员贡献均通过 `curSym` 参数传递，不硬编码货币符号。
- **addflag 排除**：`addflag` 新增 `[data-fa-tab="value"]` 与 `[data-value-content]` 排除，防止价值洞察面板内游戏数据被误加 Steam 原生共享标记。

### v1.70 — 游戏进包标记（Barter.vg 数据源）

文件：`steam-family-game-analysis-v1.70.js`（`@version 1.70`，基于 v1.69.js 副本创建）

#### 新增：游戏进包标记功能

- **背景**：调研 `Revadike/SteamWebIntegration` 扩展后发现其"Game bundle history"功能使用 Barter.vg 公开 API（`https://bartervg.com/browse/bundles/json/`）提供游戏进过 bundle 的历史数据。将该数据源移植到本油猴脚本，为 Steam 商店页与 Keylol 页面增加"已进包"标记。
- **Bundle 数据获取与缓存模块**：新增 `faLoadBundleData()` 函数，通过 `GM_xmlhttpRequest` 异步获取 Barter.vg bundles JSON（含 sanity check：记录数 < 7000 抛错），缓存至 `GM_getValue`（TTL 48 小时，与 SWI 一致）；提供 `getBundleCount(appId)` 查询函数；加载失败静默降级不影响核心功能。Metadata 新增 `@connect bartervg.com`。
- **Keylol 页面进包 badge**：在 `keyloladHover` 函数中，对匹配到的 Steam app 链接检查进包状态，在家庭共享 badge 之后插入橙色"进过 N 包"badge（`.fa-keylol-badge-bundle`），位置靠下不与家庭共享 badge 重合；使用 `dataset.faBundleDone` 去重。
- **Steam 商店页进包标记**：在 `addflag` 函数中，在 `if(matchedAppid){...}` 块之后（独立于家庭库检查），对所有游戏卡片检查进包状态，在家庭共享/家庭库 flag 之后插入 `display:block;clear:both;` 的橙色进包旗帜（`.fa-bundle-flag`），确保位置靠下不与 `ds_flag` 绝对定位旗帜重合；用 `querySelector('div.fa-bundle-flag')` 去重。

### v1.69 — 增长趋势页"近90天入库对比"增加成员入库占比饼状图

文件：`steam-family-game-analysis-v1.69.js`（`@version 1.69`，基于 v1.68.js 副本创建）

#### 优化：KPI 卡片上方新增成员入库对比环形饼状图

- **背景**：增长趋势页右栏"近90天入库对比"原仅有三张 KPI 数字卡片（近90天 / 前90天 / 环比）和各成员进度条，数据展示偏单薄。
- **新增**：在 KPI 卡片上方增加 SVG 环形饼状图（donut chart），各扇区按成员近90天入库数占比着色（复用 `growthColors` 调色板），中心显示近90天总入库数与"总入库"标签，hover 扇区显示成员名、数量与百分比 tooltip。饼状图与下方进度条颜色一一对应，形成"概览→明细"的视觉层次。
- **增强**：各成员进度条末尾数值由统一灰色改为与饼状图扇区同色（零贡献成员保持灰色），强化颜色关联与可读性。

### v1.68 — steam-game-library-viewer 浮窗内"在家庭库中"/"家庭共享"标记误加修复

文件：`steam-family-game-analysis-v1.68.js`（`@version 1.68`，基于 v1.67.js 副本创建）

#### 修复：`steam-game-library-viewer` 个人信息面板与游戏库侧边栏浮窗内被误添加"在家庭库中"/"家庭共享"标记
- 现象：在 Steam 商店页面使用 `steam-game-library-viewer-2.8.3.user.js` 时，**个人信息面板（`#sgis-panel`，含「最近游玩」「个人入库」「同类型游戏推荐」等标签）**和**游戏库侧边栏浮窗（`.sglv-panel`）**内的游戏卡片会被本脚本误打上 Steam 原生共享标记。`<a class="sgis-timeline-game-name" data-sglv-appid="..." href="https://store.steampowered.com/app/...">` 命中 `getAppIdFromNode` 的 URL 解析分支（无 `data-ds-appid` / `data-app-id` 时回退到 `/app/(\d+)/`），从而被 `addflag` 错误标记。
- 根因：v1.65/v1.67 的面板排除只覆盖了本脚本的 `#familyAnalysisPanel` 与活动视图 class；`steam-game-library-viewer` 引入的两个浮窗（`#sgis-panel` / `.sglv-panel`）属于不同脚本注入的 DOM，其内部游戏链接会被本脚本的 `addflag` / `faScanCards` / 首页 observer 误捕获并标记。
- 修复（三层防御，与 v1.67 同样的设计）：
  1. **`addflag` 扩展排除**：在 v1.67 的活动视图特征排除之后追加 `closest('#sgis-panel') || closest('.sglv-panel')` 早退，确保这两个浮窗内的所有节点都不会被添加 Steam 原生共享标记。
  2. **`faScanCards` 扩展排除**：定时全页扫描（`setTimeout 0/1500/3000`）跳过 `#sgis-panel` / `.sglv-panel` 内的节点，防止初次扫描时将浮窗游戏卡片纳入 `data-fa-scanned` 流程。
  3. **首页 observer 入口 + `<a>` 内层循环 + `fa_observer` 全过滤**：与 v1.65/v1.67 一致，在首页 observer 的 `nodeType` 早退处追加 `closest('#sgis-panel') || closest('.sglv-panel')` 判断，在 `<a>` 内层循环再追加一次兜底检查；同时在 `fa_observer` 的全页监听中也跳过源自这两个浮窗的 DOM 变更，避免浮窗渲染触发无谓的全页重扫。
- 影响范围：仅影响 `steam-game-library-viewer` 的两个浮窗内的游戏卡片；首页商店胶囊、tab_item、search_result_row、wishlist_row 等原生卡片的 `addflag` 行为不变；其他第三方脚本的面板不会被影响。
- 为什么不改 `getAppIdFromNode` 而改 addflag：`steam-game-library-viewer` 自身有更丰富的游戏卡状态展示（在库中 / 愿望单 / 已忽略等），其 UI 设计是给玩家一份"个人 + 家庭"的统一视图，再叠加 Steam 原生"在家庭库中"旗帜会造成视觉冲突与语义重复；按"外层浮窗整体排除"更稳妥，也便于后续其它面板接入同样的排除模式。

### v1.67 — 购买动态浮窗内"在家庭库中"/"家庭共享"标记泄漏修复

文件：`steam-family-game-analysis-v1.67.js`（`@version 1.67`，基于 v1.66.js 副本创建）

#### 修复：购买动态（列表/封面视图）浮窗内被误添加"在家庭库中"/"家庭共享"标记
- 现象：打开家庭分析面板、切换到「购买动态」标签页时，活动视图的封面卡片 `<a>` 与表格行 `<a>` 偶尔会被原 `addflag` 逻辑误打上 Steam 原生共享标记。常见于首次打开面板时（首页 observer 的 catch-all `querySelectorAll("a")` 在面板挂载瞬间遍历到了活动视图的节点）。
- 根因：v1.65 在 `addflag` / `faScanCards` 内已有 `#familyAnalysisPanel` 排除，但首页 `MutationObserver`（line 203-227）会先把新挂载的 `<a>` / `<div>` 传进 `addflag`，当节点在 `innerHTML` 赋值与 `MutationObserver` 回调之间出现挂载时序偏差时，单靠 `closest('#familyAnalysisPanel')` 仍可能漏判。
- 修复（三层防御）：
  1. **渲染前清理**：`renderActivityPage` 在每次写入 `actContent.innerHTML` 前，先扫除残留的 `div.ds_flag.ds_owned_flag` / `div.ds_flag.ds_family_share_flag` 节点（仅作用于活动内容容器，不影响页面其余标记）。
  2. **`addflag` 强化排除**：在 v1.65 的 `#familyAnalysisPanel` 检查之外，再追加按活动视图 class/属性特征（`.fa-act-cover-grid` / `.fa-act-cover-card` / `.fa-act-cover-name` / `[data-activity-content]` / `[data-fa-tab="activity"]`）的复合 `closest()` 判断，作为挂载时序偏差的兜底。
  3. **首页 observer 入口过滤**：与 `fa_observer`（line 401-413）一致，在首页 observer 的 `nodeType` 检查后追加 `closest('#familyAnalysisPanel')` 早退；在 `<a>` 内层循环再追加一次 panel 检查，覆盖父节点未被外层 closest 命中的边缘场景。
- 影响范围：仅影响家庭分析浮窗内的活动视图节点；首页商店胶囊、tab_item、search_result_row 等原生卡片的 `addflag` 行为不变。

### v1.66 — 统一 API 调用层、Toast 通知、图标系统、通用组件、增长趋势增强

文件：`steam-family-game-analysis-v1.66.js`（`@version 1.66`，基于 v1.65.js 副本创建）

参考 `steam-friend-manager-1.1.7.js` 的优化思路，全面重构基础设施层：

#### 统一 Steam API 调用层
- 新增 `faGmFetchRetry` 函数，封装 `GM_xmlhttpRequest`，内置超时重试机制（默认 2 次重试，指数退避）；`getfamilyInfo` 与 `getfamilyGameList` 已迁移至新调用层。

#### Toast 非阻塞通知系统
- 新增 `faToast` 单例对象（success/error/warning/info 四种类型），CSS 样式注入全局样式表（固定定位、渐入渐出动画、类型色边框）；已应用于 CSV/JSON 导出、游玩动态刷新（开始/成功/失败）、愿望单刷新。

#### 图标系统优化
- 新增 `FA_ICONS` 集中管理对象，收录 9 个 SVG 图标（barChart/trending/insights/activity/gamepad/grid/heart/clock/spinner/refresh），所有标签页引用 `FA_ICONS` 替代内联 SVG。

#### 通用 UI 组件函数
- `createLoadingHtml(text, size)` — 统一加载动画 HTML，游玩动态标签页已使用。
- `buildBarChart(title, items, color, opts)` — 合并原 `buildBarChart` 与 `buildMemberBarChart`，通过 `opts.avatar` 控制头像显示；`buildMemberBarChart` 保留为薄封装兼容旧调用。

#### 增长趋势标签页增强
- 成员对比线添加数据点圆点标记（`<circle>`）。
- 图例项变为可交互：hover 高亮对应成员线（加粗+全亮），其余线变暗至 15% 透明度。
- 新增成员对比摘要：贡献最多/平均/最少统计。

#### 错误处理增强
- 3 处 API 响应解析的空 `catch(e){}` 替换为 `console.warn` 带上下文日志（游戏名称/封面图/DLC 拥有状态）。
- 游玩动态刷新添加 `.catch()` 错误处理与 Toast 通知。

### v1.65 — 家庭愿望单布局修复与浮窗共享标记修复

文件：`steam-family-game-analysis-v1.65.js`（`@version 1.65`，基于 v1.64.js 副本创建）

#### 修复：家庭愿望单右侧游戏封面区域布局
- 移除固定 `max-height` 限制，改为 flexbox 布局自适应拉伸填满面板可用空间，消除底部空白高度。
- 后续回退为使用 CSS 类 `.fa-tab-pane`（`max-height:calc(85vh - 160px)` + `overflow-y:auto`），与共享冷却等标签页保持一致的高度和滚动行为。

#### 修复：浮窗内游戏封面被误添加 Steam 原生共享标记
- 家庭分析浮窗内游戏封面被误添加 Steam 原生"家庭共享"/"在家庭库中"标记。
- `addflag` 与 `faScanCards` 统一排除 `#familyAnalysisPanel` 内的元素。
- `MutationObserver` 过滤浮窗 DOM 变更，不再触发共享标记匹配。

### v1.64 — 家庭愿望单加载进度展示与购买动态成员筛选

文件：`steam-family-game-analysis-v1.64.js`（`@version 1.64`，基于 v1.62.js 副本创建）

- **家庭愿望单加载进度**：加载进度展示正在加载的成员昵称与头像（头像边框光圈旋转特效，实时可见加载进度）。
- **购买动态成员筛选**：购买动态新增按家庭成员下拉筛选（默认全部）。

### v1.63 — 共享冷却搜索、分页与布局优化

文件：`steam-family-game-analysis-v1.62.js`（`@version 1.63`，基于 v1.62 副本更新）

- 共享冷却支持游戏名称/AppID 搜索。
- 可借用列表分页（每页 15 个）。
- 封面卡片下方信息优化为两列布局（游戏名称 + 拥有者头像堆叠 + 借出按钮）。
- 提高加载性能。

### v1.62 — 共享冷却标签页与 DLC 拥有状态检查

文件：`steam-family-game-analysis-v1.62.js`（`@version 1.62`）

- **共享冷却标签页**：追踪家庭共享借出/归还与 24 小时冷却倒计时。
- **DLC 拥有状态检查**：商店页标记已拥有 DLC、默认折叠、显示/筛选切换。

### v.1.58 — 修复游玩时间浮点误差显示问题
修复游玩时间浮点误差显示问题
统一游玩动态与贡献分布的统计口径
重构热力图：动态6级色阶、自适应阈值、年份分隔线、阈值图例、默认滚动至最新 
优化封面图CDN fallback链，改用更通用的横幅尺寸
优化家庭愿望单，新增封面视图和多人想要筛选
优化成员洞察，新增家庭组健康分，成员加入时间对比

### v1.54 — 搜索结果行新结构适配（修复整页标记失效）

文件：`steam-family-game-analysis-v1.53.js`（`@version 1.54`）

- **根因**：Steam 搜索结果行新结构已移除 `<div style="clear: left;">` 锚点（对照保存的搜索页源码实测确认），`addflag()` 中 `node.querySelector('[style*="clear: left;"]').nextSibling` 因 `null` 抛 **TypeError**——旗帜 div 从未插入（但 `ds_flagged` 类已先行添加，行上呈现"有类无旗"），且异常中断 `observer_4` 的 forEach 循环，导致**搜索页所有家庭库游戏标记全部失效**（典型表现：家庭共享的 ICARUS 无紫色旗帜）。
- **修复**：旗帜插入点改为三级降级——① 旧 `clear: left/both` 锚点（向后兼容首页 `tab_item` 等）→ ② `div.ds_options` 之前（与 Steam 原生 `ds_owned_flag` 插入位置完全一致）→ ③ 末尾追加。

### v1.53 — 家庭共享标记适配更多页面

文件：`steam-family-game-analysis-v1.53.js`（`@version 1.53`，基于 v1.50.js 副本创建）

- 新增 4 类页面的卡片标记支持：**发行商页**（`/publisher/`）、**开发商页**（`/developer/`）、**系列页**（`/franchise/`）、**相似推荐页**（`/recommended/morelike/`）。
- 经浏览器实测的卡片结构：`publisher/developer/franchise` → `a.store_capsule[data-ds-appid]`；`morelike` → `a.similar_grid_capsule[data-ds-appid]`，均带 `data-ds-appid` 且 `position:relative`，直接复用 `addflag()` 标准路径与 Steam 原生 `ds_flag` 样式（本人已购青色 / 家庭共享紫色旗帜自动生效）。
- 实现：`observer_capsule_pages()` 初始扫描 + 2s 兜底重扫（React 异步渲染），`MutationObserver` 监视 `document.body` 接管后续新增/懒加载卡片；无 `data-ds-appid` 的锚点（评测链接等）由 `addflag` 自动跳过。
- 带筛选条件的搜索页（`/search/?filter=…`）经实测 pathname 仍为 `/search/`，原有搜索页逻辑已覆盖，无需改动。
- 视觉冒烟测试：publisher 与 morelike 页面注入旗帜截图确认定位/样式正确。

### v1.52 — 家庭愿望单名称大面积缺失修复（SSR+API 合并）

文件：`steam-family-game-analysis-v1.50.js`（`@version 1.52`）

参考 `steam-game-library-viewer-2.3.29` 的 `loadWishlistGames` 合并策略，修复家庭愿望单大量游戏名称无法获取/更新的问题：

#### 根因

- **数据源"二选一"**：`fetchMemberWishlist` 在 SSR 解析成功时完全丢弃 wishlistdata API；而 SSR 的 StoreItem 缓存只覆盖首批约 60 个可见条目，其余条目没有任何名称来源，全部排队等后台 appdetails 补全，补全一抖动就成片停留在 `App {appid}` 占位符。
- **API 解析只认旧格式 `subs`**：新版 wishlistdata 返回 `best_purchase_option`（分单位），价格/折扣全丢。
- **appdetails 批量补全零重试**：整批超时/网络失败 → 该批 25 个游戏永久占位。

#### 修复内容

- **`fetchMemberWishlist` 并行合并**：SSR 与 API 由串行二选一改为 `Promise.all` 并行 + 字段级合并——SSR 提供 `priority/date_added` 基底，API 全量名称/价格/标签打底，SSR StoreItem 详情最后覆盖（最准）；防御性并入 SSR 遗漏条目。
- **`faWlFetchFromApi` 解析升级**：兼容 `best_purchase_option` 新价格格式（旧 `subs` 保留）；profiles/id 路径按 steamid 形态自适应。
- **`enrichWishlistMeta` 失败重试**：网络级失败（超时/错误/解析失败）的条目主流程结束后以 5 个/批小批量重试一轮；`success:false` 的下架/锁区条目不重试。
- **增量回调**：`onBatchDone` 由累积全量改为仅回传本批新增，消除 O(n²) 重复应用。
- **加载体验**：占位名称以暗色斜体渲染（与真实名称一眼区分）；补全进度文本完成后立即清空；条目完整度判定抽取为 `faWlMetaJudgeDone` 公共函数。

### v1.51 — 家庭共享旗帜字体白色加粗

文件：`steam-family-game-analysis-v1.50.js`（`@version 1.51`）

- 「家庭共享」紫色旗帜文字改为**白色加粗**（`color:#fff;font-weight:bold`），覆盖 Steam 原生 `ds_flag` 的暗色字样式，在深色/彩色胶囊图上更清晰。

### v1.50 — 商店卡片「家庭共享」紫色标记

文件：`steam-family-game-analysis-v1.41.js`（`@version 1.50`）

- 商店各页面游戏卡片（搜索结果 / 首页胶囊 / 愿望单 / 分类页 / 搜索建议下拉）新增**家庭共享识别**：游戏在家庭库中、但购买者（`owners`）不包含当前账号时，卡片左侧显示**紫色三人家庭组图标**旗帜（`ds_flag ds_family_share_flag`，底色 `#7c3aed`），悬浮 `title` 提示共享成员名单。
- 本人已购游戏维持原青色「在家庭库中」旗帜不变，两种状态一眼区分。
- 实现要点：`addflag()` 内按 `GameInfo[appid].owners` 是否包含 `saves.steamid` 分流；重复标记防护由仅检测 `.ds_owned_flag` 扩展为同时检测 `.ds_family_share_flag`；图标为内联 SVG data-URI（11×11，白色三头一身剪影），零外部资源依赖。

### v1.49 — 成员贡献占比布局调整

- 环形图由「左图右图例」改为**图形水平居中、图例移至图形底部**，图形尺寸 104px → 118px，图例行整宽排列，右栏视觉更均衡。

### v1.48 — KPI 紧凑列 + 柱状图加高

- **6 张 KPI 卡片紧凑为左侧一列**：原 4 张主 KPI（网格行）+ 2 张次级 KPI（多人共享/独占率，原独立一行）合并为 148px 宽纵向紧凑列，子标题说明收进 `title` 悬浮提示。
- **柱状图显示高度增大**：canvas 由 760×340 调整为 560×460（高宽比 0.82），同容器宽度下显示高度提升约 60%，配合 v1.47 的柱宽收敛，视野更饱满。
- 贡献分布改为三列布局：KPI 列 | 柱状图（flex 自适应） | 环形图 + 半年增量；窄屏自动换行堆叠。

### v1.47 — 贡献分布布局与柱状图优化

- **图例精简**：`N人共同贡献` → `N人贡献`，`单独贡献` → `1人贡献`（自定义图例与 tooltip 同步生效）。
- **移除「24小时自动缓存」开关**：缓存默认开启，无需手动设置；底部整行移除，「现在扫描家庭库」按钮移至面板头部关闭按钮左侧。
- **柱状图加高**：canvas 293px → 340px，利用底部移除行空出的高度，改善扁平观感。
- **预留待加入成员位置**：x 轴固定 6 个位置（Steam 家庭组上限），当前成员不足 6 人时以「待加入」占位（置灰显示、数据为 0），新成员加入后图表布局不变。
- **柱宽收敛**：`maxBarThickness: 56`，柱子不再随面板宽度拉宽。
- 顺带修复：数据集索引由 `labels.length - owners` 改为 `datasets.length - owners`（labels 含占位后原索引会越界）。

### v1.46 — 愿望单名称修复 + 全局样式合并精简

文件：`steam-family-game-analysis-v1.41.js`（`@version 1.46`）

#### 修复：家庭组愿望单无法获取游戏名称

- **根因**：v1.44 将主数据源切换为 `wishlistdata` JSON API 优先，但 Steam 该 API 现在只返回 `appid/priority/date_added`，不再返回 `name/subs` 字段，所有条目停留在 `App {appid}` 占位名。
- **修复**（参考 `Steam-Wishlist-Exporter-2.2.26`）：`fetchMemberWishlist` 恢复 **SSR 页面解析优先**——单次请求提取 React Query SSR 数据中的 `WishlistSortedFiltered` 条目与 `StoreItem` 缓存（`default_info.name` / `best_purchase_option` / `top_tags`），名称/价格/标签首批即可展示；`wishlistdata` API 降级为兜底。

#### 性能优化

- SSR 单请求带回大部分元数据，进入后台 `appdetails` 补全的条目大幅减少（从约 80 批降至接近 0）；配合 v1.44 的跨会话元数据缓存（24h TTL），重复打开面板基本零补全。

#### 全局 CSS 样式合并精简

- 新增 `faInjectGlobalStyle()` 统一注入 `fa-global-style`（幂等），原先分散在 `renderPlayActivityTab` / `renderWishlistTab` 的两个注入块（`fa-playactivity-style`、`fa-wishlist-style`）删除。
- 重复内联样式收敛为 CSS 类：

| CSS 类 | 替代内容 |
|---|---|
| `.fa-tab-pane` | 7 个标签页容器的 `padding/overflow-y/max-height`（重复 7 处） |
| `.fa-btn-green` / `.fa-btn-sm` | 4 处绿按钮内联样式 + `onmouseover/onmouseout`（改为 `:hover`） |
| `.fa-card` | 5 处 `rgba(15,23,42,0.4)` 卡片样式 |
| `.fa-wl-pgbtn` | 愿望单分页按钮（重复 6 处，顺带修复重复 `disabled` 属性） |
| `.fa-wl-badge` / `.fa-wl-card` / `.fa-wl-name` | 徽章 / 游戏卡片 / 游戏名链接 |

- `@description` 精简为功能性描述，更新日志移至本 README。

### v1.45 — 贡献分布 / 增长趋势右栏增强

- **贡献分布标签页**：改为左右两栏布局；右侧新增**成员贡献占比环形图**（SVG donut，中心成员数 + 图例含持有数/百分比）与**近半年入库增量**（最近 6 个自然月柱状图，当月高亮 + 半年总量徽章）。
- **增长趋势标签页**：累计曲线左置，右侧新增**近90天入库对比**面板（近90天/前90天/环比三枚统计卡 + 各成员横向条形图）。
- 贡献分布 canvas 重建选择器由脆弱的 `nth-child(3)` 改为 `[data-chart-bar-card]` 标记。
- 纯 SVG/DOM 渲染，零新增网络请求与 Chart.js 实例。

### v1.44 — 愿望单性能优化

- 愿望单游戏元数据新增跨会话持久缓存（`GM_setValue`，24h TTL），重复打开面板基本零补全。
- 成员愿望单抓取 2 名成员并发（原为逐个串行），等待时间约减半。
- 补全过程列表刷新节流至 1 次/秒，消除 80+ 批次连续全量重绘造成的卡顿闪烁。
- 移除全屏 `backdrop-filter` 模糊等高开销样式。

### v1.43 — 多货币支持

- 新增用户主货币检测：优先 `g_rgWalletInfo.wallet_currency`，其次国家代码推断，默认 CNY；价格按用户货币符号展示。
- 折扣展示优化：仅显示折扣价 + 折扣徽章；有折扣但原价缺失时由折扣价反推原价。

### v1.42 — 愿望单元数据判定修复

- 修复 SSR `StoreItem` 缓存只有部分子查询时 `_metaDone` 误判导致的名称永远停留在占位符：仅当名称/价格/标签均齐备时才标记完成。
- 价格区间分布环形图调整至热门标签 TOP 10 之后。

### v1.41 — 家庭愿望单标签页

- 新增「家庭愿望单」标签页：汇总全体成员愿望单，KPI 仪表盘（总数/家庭已有/多人想要/折扣中/免费/总价值）、成员分布/热门标签/价格区间/类型分布图表、搜索筛选分页列表。
- 多源降级拉取（SSR + wishlistdata API），批量 `appdetails` 补全（25 个/批）。

### v1.40 — 图表复用修复与游玩动态缓存优化

文件：`steam-family-game-analysis-v1.40.js`

基于 `v1.39` 创建，修复运行时报错并优化游玩动态加载体验：

#### 修复内容

- **Chart.js "Canvas is already in use" 报错**：根因是 `observer_5()` 会被重复调用——面板初始化时 `showTab('contribution')` 调用一次、面板底部又无条件调用一次；且切换标签回到"贡献分布"时 canvas 元素仍在 DOM 中，再次 `new Chart(ctx)` 会抛 `Chart with ID '0' must be destroyed before the canvas can be reused`。v1.40 修复：
  - 创建图表前通过 `window.__faChartInstance.destroy()` 与 `Chart.getChart(ctx)` 双重检查销毁旧实例；
  - 事件监听（自动缓存开关/现在扫描/导出按钮）通过 `ctx.dataset.faEventsBound` 标记只绑定一次，修复"现在扫描"与导出按钮重复触发的问题；
  - 新增 `closePanel()` 统一关闭入口，关闭按钮/背景点击/ESC/扫描按钮关闭面板时先销毁 Chart 实例，避免实例泄漏。
- **游玩动态每次重开面板都全量重新加载**：原缓存 `playActivityCache` 是 `btnonclick` 闭包内变量，面板关闭即销毁。v1.40 将缓存提升到 `window.__faPlayActivityCache`（`{ data, updatedAt }`），采用 TTL +  stale-while-revalidate 策略：
  - 缓存 10 分钟内（TTL）：重开面板直接渲染缓存，零请求秒开；
  - 缓存过期：先渲染旧缓存（无加载动画），后台静默拉取新数据，完成后自动刷新界面（面板已关闭则只写缓存不写 DOM）；
  - 手动点击"刷新动态"：清空缓存全量重载；
  - 头部新增"更新于 HH:MM:SS"展示数据新鲜度。

### v1.39 — 缓存容错与菜单计数修复

文件：`steam-family-game-analysis-v1.39.js`

基于 `v1.38-publish.js` 创建的修复版本，解决两个核心问题：

#### 修复内容

- **缓存数据损坏反复提示更新**：原版 `readstorage()` 的 `catch` 块仅调用 `savestorage(true)` 删除缓存但不写入新存档，导致下次读取时 `GM_getValue('saves')` 仍返回 `undefined`，进入 `isNewUser` 分支但 `saves` 对象不完整，后续访问 `saves.familyGameList.GameList.length` 等属性时再次抛异常，形成无限循环。v1.39 修复为：`catch` 块中先 `GM_deleteValue('saves')` 清除旧缓存，再将 `newsaves` 赋值给 `saves` 并 `GM_setValue('saves', newsaves)` 写入空存档，设置 `isupdate = true` 标记，仅提示一次后不再重复弹窗。
- **版本不匹配时同样写入新存档**：原版版本不匹配分支仅设置 `isupdate = true` 并提示扫描，但不写入新存档结构，下次读取仍可能因结构不一致触发异常。v1.39 在该分支也执行 `GM_deleteValue` + `GM_setValue` 写入新空存档。
- **扫描完成后菜单入口游戏数始终显示为 0**：原版菜单 `<span class="fa-menu-count">` 的数值在 `init()` 时渲染一次，扫描完成后不更新。v1.39 新增 `updateMenuBadge()` 函数（挂载至 `window.faUpdateMenuBadge`），在 `scan()` 的 Promise 完成回调中调用，动态刷新菜单角标数字。
- **XHR 请求错误处理增强**：`getfamilyGameList` 和 `getfamilyInfo` 函数新增 `reject` 分支和 `xhr.onerror` 处理器，避免网络错误或响应为空时 Promise 永久挂起；`scan()` 新增 `.catch()` 链式错误处理，扫描失败时关闭等待弹窗并提示用户。

#### 技术细节

- `readstorage()` catch 块修复流程：`GM_deleteValue('saves')` → `saves = newsaves` → `GM_setValue('saves', newsaves)` → `isupdate = true` → 一次性提示扫描
- `updateMenuBadge()` 通过 `document.getElementById('setting_btn').querySelector('.fa-menu-count')` 定位角标元素并更新 `textContent`
- 扫描完成回调中通过 `window.faUpdateMenuBadge && window.faUpdateMenuBadge()` 安全调用，避免 init 尚未执行时报错

### v1.38.1 — 可发布去压缩版

文件：`steam-family-game-analysis-v1.38-publish.js`

此版本为 **v1.38 的发布就绪副本**，功能与 v1.38 完全一致，仅针对脚本托管平台（如 GreasyFork）的合规要求做了以下调整：

- **移除内嵌压缩库**：原脚本将约 200 KB 的压缩 Chart.js 源码直接内嵌，不符合“禁止包含压缩代码”的站点规则；此副本已完整移除该段代码。
- **改为 `@require` 外部加载**：通过 Tampermonkey 元数据从 jsDelivr CDN 引入 Chart.js 4.4.2 UMD 构建：
  ```javascript
  // @require https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.js
  ```
- **保持主体代码可读**：脚本业务逻辑保持原始格式，未再做压缩或混淆处理，便于管理员审查与社区 Fork。
- **版本号区分**：使用 `1.38.1` 以便与原始开发文件 `v1.38` 区分。

> 安装建议：向脚本站点提交 `steam-family-game-analysis-v1.38-publish.js`；本地调试或自行修改可继续使用 `steam-family-game-analysis-v1.38.js`。

---

## 主要版本更新说明

### v1.38 — 家庭库数据可视化与成员洞察大更新

参考 `steam-game-hub-2.0` 的 `family-service.ts` / `FamilyGroupPage.tsx` 高级分析与 `steam-friend-manager` 的家庭组浮窗实现，对家庭库面板进行全面增强。

#### 新增功能

- **入库热力图标签页**：GitHub 风格日历热力图，按天可视化家庭库游戏入库分布，支持颜色分级、月份/周几标签、悬浮提示，并展示总入库数、单日峰值、日均、首条/最新入库日期等汇总指标。使用固定像素宽度 SVG + 水平滚动容器，彻底修复了 `width="100%"` + 宽 viewBox 导致的 SVG 高度塌陷问题。
- **成员洞察标签页**：整合三块成员级分析
  - **成员活跃度**：按最近入库时间划分活跃/温热/冷淡/沉睡四档，计算家庭健康分（加权评分 + 进度条），展示每位成员的库内数、月均、最近入库天数。
  - **共同游戏矩阵**：N×N 网格展示成员间共同拥有的游戏数量，颜色深浅反映重叠程度，并列出共同游戏最多的 Top3 组合。
  - **成员多维度雷达对比**：SVG 雷达图，六维度（总游戏/独占/共享/月均/共享率/库龄）按最大值归一化，多成员叠加对比。

#### 增强优化

- **KPI 统计卡片一行紧凑布局**：五张卡片（共享游戏总数/独占贡献游戏/人均贡献约/近30日新增/多人共享游戏）使用 `grid-template-columns:repeat(5,1fr)` 在同一行紧凑排列，缩小字号与内边距以适配面板宽度。
- **自动刷新联动**：数据扫描完成后，热力图与成员洞察标签页随增长趋势标签页一同自动刷新。

#### 技术细节

- 新增全局分析函数：`computeFamilyDailyHeatmap`、`computeMemberActivity`、`computeMemberOverlapMatrix`、`computeMemberRadar`。
- 新增闭包内渲染函数：`renderHeatmapTab`、`renderMemberInsightsTab`。
- 雷达图与热力图均使用纯 SVG 实现，无额外依赖（复用脚本内嵌的 Chart.js 仅用于贡献分布柱状图）。
- 热力图 SVG 使用固定像素宽高（`width="svgW" height="svgH"`）而非百分比，配合容器 `overflow-x:auto` 实现水平滚动，避免高度塌陷。

### v1.37

- 优化标签顺序（增长趋势前置于购买动态），游玩动态展示全部游戏内容并支持按好友折叠/展开。

### v1.36 及更早

- 美化仪表面板、购买动态分页加载、数据导出（CSV/JSON/SVG）、柱状图渐变质感优化。
