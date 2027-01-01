# 更新日志 / Changelog

> Steam 点数商店增强（Steam Points Shop Enhancer）
> 版本规则：修复 +patch / 新功能 +minor / 破坏性 +major。最新在最上面。

### v2.8.1 — 修复扩展环境下索引 0 款（搜索无候选）

**修复**

- **已拥有游戏获取失败时不再把索引清空**：Steam 未登录 / 访客请求访问
  `dynamicstore/userdata/` 会返回 HTTP 200 且 `rgOwnedApps: []`。旧逻辑把空数组当作
  「确实一款都没拥有」的合法结果（空 `Set` 仍然 truthy），`buildSearchIndex` 与卡牌库求交集
  后只剩 0 款游戏，侧边栏显示「已索引 0 款游戏 [已拥有]」、搜索框搜不到任何结果。
  现在空数组视为访客响应，继续走 L3 降级（显示全部卡牌游戏），搜索始终有候选。
- **L2 请求显式带商店同源 `Origin`**：MV3 扩展的 Service Worker 跨源 `fetch` 默认不带
  `Origin` / `Referer`，Steam 会把这类请求当成访客返回空 `rgOwnedApps`；带上
  `Origin: https://store.steampowered.com` 后返回真实已拥有列表（与 ScriptCat / 页面内请求一致）。
  扩展隔离世界读不到页面变量 `GDynamicStore` 时 L2 这条路径就会触发这个问题。

### v2.8.0 — 支出分类（送礼 / 其他兑换）+ 明细采集修复（无年份日期 + 翻页真正生效）

**新功能**

- **「支出分类」页签**：点数分析弹窗新增第 4 个页签，把已加载明细里的支出拆成
  「送礼（送出奖励）」「其他兑换」「退款/拒付扣回」（旧缓存无描述的归「未分类」），
  给出笔数 / 合计 / 占支出比 / 最近一笔日期。分类依据实测文案关键词：送礼 = 中文
  `送出奖励` / 英文 `Awarded to Steam Community Profile`；退款 = 中文 `退款/拒付金额` /
  英文 `Refund/Chargeback Amount`（均走官方 `pointssummary/ajaxgettokenhistory/` 带
  `l=english` 取证，未改账号语言 cookie）。**退款必须单列**：实测退款行点数同样是负数
  （`退款/拒付金额：₹ -186（查看详情） -197`），只分两类会被错归进「其他兑换」。
  描述列不带物品类型，无法再细分。
- **呈现形态**：环形图（12 点方向起画、弧长严格按占比分配、偏移量首尾相接）+ 中心
  「支出合计 / 金额 / 笔数」+ 下方图例（色点 · 类别 · 金额(占比) · 笔数与最近一笔）。
  配色：送礼 `#f0a030` / 其他兑换 `#d94a4a` / 退款 `#8b5cf6` / 未分类 `#8f98a0`。
  **退款用紫色是必须的**：环上任意两段都相邻，初版退款沿用琥珀 `#ffb84d`，与送礼的
  `#f0a030` 首尾相接后看起来像一个 9.5% 的整块，区分不出两类。
- **缓存只存分类码**：明细缓存新增 `cat` 字段（不存整行描述，避免 4000 条 × 描述撑爆
  GM 存储）；还原时带回 `cat`，刷新后分类统计不丢。

**修复（送礼统计的前置缺陷：没有这两条，送礼数据恒为 0）**

- **无年份日期不再被丢弃**：实测 Steam 只对「当前年度」的明细行省略年份（2026 行写
  `11 月 29 日` / `29 Nov`，2025 与 2020 行都带年份，跨年窗口里 2026 侧同样无年份），
  而 `collectEventsFrom` 要求 `parseDateMs` 解析成功 → 当前年度的行全部被跳过
  （此前日志里的「已加载 12 笔」其实只有 2020 年那批带年份的购买）。
  `parseDateMs` 增加中英无年份分支：无年份 = 当前年；落在未来超 3 天容差则退一年
  （容差避免把「今天」因时区/时钟偏差误判成未来）。
- **「之前 90 天」翻页真正生效**：官方该按钮实测是 `<span onclick="ViewEvents( 90 )">`
  而不是 `<a>`，旧 `prev90Link()` 只找 `<a>` → 永远翻不了页（README 写的「最多向前翻
  8 个 90 天」实际失效）。改为先按 `[onclick]` 匹配 `ViewEvents(正数)`（与语言无关），
  文本匹配保留为兜底；旧去重键 `href+文本` 对无 href 的 span 恒定（只会翻 1 页就 break），
  改为「点前记下 `.history_paging` 窗口文本，点完没变即停」。
  ⚠️ 请求量随之上升：4 个分区 ×（当前窗口 + 最多 8 个 90 天）= 最多 36 次官方请求，
  载入耗时明显变长。

**测试**

- 新增 `test/spend-category.test.mjs`（7 组 + 7 变异 / 109 断言）：无年份日期解析（中英 /
  带年份不受影响 / 跨年窗口 / 未来守卫与 3 天容差 / 无日期行仍被跳过）、支出分类（送礼中英 /
  退款中英 / 大小写 / 其他物品 / 空描述）、支出统计（只算支出 / 分类码优先 / 未知分类码落其他 /
  旧缓存归未分类）、日期格式化、页签 HTML（环形图 / 中心合计 / 图例金额与占比 / 副行 / 空态）、
  **环形图几何**（扇区数 = 有支出的类别数 / 弧长之和 = 周长 / 各段按占比 / 偏移量首尾相接 /
  扇区颜色两两不同 / 单类别退化成整圈）、接线守卫（onclick 匹配 / navKey 已移除 / 窗口文本比对 /
  缓存写读分类码 / 页签接线 / 旧条形样式已移除）。
- **变异验证 7 处**（分别当场变红）：分类正则删掉中文送礼关键词 / 分类正则删掉退款关键词 /
  缓存不再写分类码 / prev90Link 退回只找 `<a>` / 未来守卫被摘掉 / 扇区长度不再按占比 /
  退款色改回与送礼相近的琥珀色。守卫初版用 `/ViewEvents/` 匹配到了注释里的字样（恒绿），
  收紧为精确代码串断言后复验变红。
- 全套回归：market-badge 36 / discovery-logic 26 / discovery-hover 27 / game-links 38 /
  header-branding 2 —— 全绿；`node --check` 通过。

### v2.7.0 — 市场行情徽标（实验）+ 发现面板余额 chip + 版本漂移治理

**新功能**

- **市场行情徽标（实验，默认关闭）**：菜单「实验：点数物品旁显示市场行情」开启后，点数商店页凡是
  自带 `market/listings/753/` 链接的可交易物品（背景 / 表情等），链接旁直接标注当前市场价 +
  预计税后收入。手续费口径与 steam-badges-card-view 同源（Steam 5% + 发行商 10%，迭代逼近官方算法）。
  hash 名直接取自页面自带链接 → **免 webapi_token 红线不破**；行情走官方 `priceoverview`。
- **≈现金估算**：`parseLoyaltyCatalog` 新采集官方 `points_conversion` 汇率 + 物品卡点数成本探测
  （best-effort，找不到就静默不出估算列）→ 「10000 点的背景 ≈ ¥128，市场卖 ¥200」一眼判断值不值。
- **发现面板余额 chip**：特卖 Hero 卡显示当前点数余额（复用点数面板 30 分钟缓存），读不到时静默隐藏。

**健康与限流（吸取徽章脚本油猴 64MiB 存储中毒教训）**

- 单会话最多 60 次 priceoverview 查询、每次间隔 1.2s、扫描去重（同一链接绝不二次请求）；
  GM 行情缓存 TTL 24h + **80 条上限**，写入前必过裁剪（守卫 7 钉死）。

**版本漂移治理**

- 头部注册注释 `v2.32.0` → 对齐实际版本；插件宿主 `register()` 版本 `2.5.0` → `2.7.0`；
  README 落后两个版本（2.6.0 vs 实际 2.6.1）→ 同步。

**测试**

- 新增 `test/market-badge.test.mjs`（9 组 / 36 断言）：hash 提取（编码/非 753/空值）、本地化价格串
  解析（`¥ 1,234.56` / `1.234,56€` / `1,23` 小数逗号 / `1,234` 千分位）、税后口径（net+fees 精确回拼
  buyers 价）、点数→现金估算、缓存裁剪（80 条上限 + 淘汰最旧）、徽标 HTML（含 XSS 转义）、接线守卫
  （默认关闭 / 蒸汽社区 connect / encodeURIComponent / 会话上限接线 / 缓存必裁剪）、余额 chip 接线、
  官方汇率采集接线。
- **变异验证 4 处**（分别当场变红）：默认开关改开 / 缓存不裁剪 / 费率改错 / 扫描去重移除
  （去重守卫初版太弱，收紧为精确行断言后复验变红）。
- 全套回归：discovery-logic 26 / discovery-hover 27 / game-links 38 / header-branding 2 —— 全绿；
  `node --check` 通过。顺带修复 `header-branding` 对 @description 长度门限的触碰（中文压缩到 220 字内）。

### v2.6.1 — 外链 chip 行改版：从缩略图左边缘铺满整行，四个 chip 不再换行

**修复（用户反馈：加了外链后搜索下拉里某些游戏行被撑得过高）**

- **搜索结果行拆成上下两层**：缩略图 + 名称 / 卡牌数 + 箭头仍是一行（`.spse-result-top`），
  外链 chip 独立成第二层，从缩略图左边缘直接铺满整行宽度 —— 之前 chip 挤在右侧窄信息列里，
  四个 chip 放不下就折成两行，行高被撑高。
- **chip 行不再换行**：`.spse-game-links` 改 `flex-wrap: nowrap` + `overflow: hidden`，chip `flex: 0 0 auto`，
  窄面板下行高也保持恒定。
- **「发现」热卖行对齐同一套**：chip 行左内边距从 `43px`（对齐游戏名）归零，改为从缩略图左边缘铺起，宽度给满。

**测试**

- `test/game-links.test.mjs` 新增 7b 布局守卫（+5 用例，共 38）：chip 不在 `.spse-result-info` 窄列里、
  搜索行是两层堆叠、chip 行 `nowrap`、发现面板 chip 行左内边距归零。
- 变异验证（4 处分别当场变红）：chip 塞回信息列 / `nowrap` 改回 `wrap` / 发现面板内边距改回 `43px` /
  搜索行改回单行 flex。
- `node test/discovery-hover.test.mjs` → 27 passed；`node test/discovery-logic.test.mjs` → 26 passed；
  `node --test test/header-branding.test.mjs` → 2 passed；`node --check` 通过。

### v2.6.0 — 游戏行快捷外链：一排 chip 直达 Steam / SteamDB / ProtonDB / HLTB

**新功能**

- **搜索结果行 +「发现」面板热卖行都挂一排外链 chip**：Steam（商店页）、SteamDB（app 资料）、
  ProtonDB（兼容性）、HLTB（通关时长）。全部 `target="_blank" rel="noopener noreferrer"`，点开新标签，不打断当前页面。
- **chip 与主链接平级、排在该行下方**：HTML 不允许 `<a>` 套 `<a>`，所以发现面板把整行包进 `.spse-dis-row-wrap`，
  主链接 `<a class="spse-dis-row">` 原样保留 —— 点击跳转、悬停高亮、方向键导航、已拥有绿点都不受影响。
- **渲染有条件**：HLTB 没有 appid 入口只能按游戏名搜，名字为空就不出这个 chip；其余三条按 appid 拼，appid 缺失不出。
- **只拼 URL、不发请求**：没新增 `@require` / `@connect`，外链交给浏览器自己开；拥有态逻辑（`fetchOwnedAppIds`）零改动。

**测试**

- 新增 `test/game-links.test.mjs`（33 用例）：4 条 URL 模板口径 + 名字转义（空格 / `&` / 中文 / `'`）+ 渲染条件（空名 / 无 appid）
  + 注入转义 + 接线守卫（chip 不在 `<a>` 内、两个调用点都在）+ 「不新增网络请求」守卫。
- 变异验证：去掉 needsName 守卫 / 改错 SteamDB 模板 / 去掉 `rel` / 把 chip 塞回 `<a>` 内 —— 4 处分别让测试当场变红。
- `node test/discovery-hover.test.mjs` → 27 passed；`node test/discovery-logic.test.mjs` → 26 passed；
  `node --test test/header-branding.test.mjs` → 2 passed；`node --check` 通过。

### v2.5.3 — 发现面板「热区收起判定」：光标在输入框时可直接滑进列表点选

**修复（用户反馈：焦点在搜索框、鼠标一动下拉内容就消失，选不中）**

- **收起判定改为「指针热区确认」**：`mouseleave` / 失焦不再无条件 220ms 后收起，
  而是延迟到期时用全局记录的最后一次鼠标位置，确认指针是否还压在
  「搜索框容器 + 发现面板」拼成的连续热区（含 8px 容错边距）里 —— 在就不收。
  纯键盘聚焦打开（从未产生鼠标位置）也不误收，仍由 Esc / 点击外部 / 输入内容收起。
- **输入框失焦补上兜底**：点击列表项导致输入框 blur 时只排一个 280ms 延迟候选收起，
  配合面板 `mousedown` 期间的 `suppressClose` 抑制，保证「从输入框 → 列表项」的点击全程可达。

**体验优化**

- **已展开时不再重建内容**：`openDiscovery` 幂等 —— 悬停重入 / SPA 重排只贴回位置，
  不再 `innerHTML` 重绘把列表滚动位置和键盘高亮清零；`renderDiscovery` 重绘时也保留 `scrollTop`。
- **悬停即高亮**：指针滑到列表项上同步 `activeIdx`，方向键可以从当前悬停项接着走，鼠标与键盘不再各管各的。
- **方向键唤回面板**：面板被收掉后（点击外部 / 滚出视区），空输入框按 ↓ 先重新展开再导航。
- **滚出视区即收**：输入框被侧栏滚动 / SPA 重排带出可视区时，面板不再跟着浮到屏幕外。

**测试**

- 新增 `test/discovery-hover.test.mjs`（27 用例）：热区矩形命中（含缝隙 / 容错 / NaN 异常输入）
  + 桩 DOM 行为级验证（指针在输入框 / 缝隙 / 列表上定时器到期不收；真离开才收；suppressClose 抑制生效）
  + 源码纪律断言。已做变异验证：删掉热区确认这一行，测试当场变红。
- `node test/discovery-logic.test.mjs` → 26 passed；`node --test test/header-branding.test.mjs` → 2 passed；`node --check` 通过。

### v2.5.2 — 品牌图标重绘 + 描述信息收敛 + UI 细节打磨（纯视觉，逻辑零改动）

**视觉**

- **新图标**（`assets/icon.svg`，内联为 `@icon` data URI，约 2.5 KB）：深海军蓝圆角底板 + 金色描边；
  三张交易卡扇形摊开（后两张低饱和、主卡高对比），主卡卡面是带内阴影的金色四角星；
  右上角主星芒外扩柔光，左右点缀小星与光点 —— 「玲琅满目的卡牌堆叠 + 闪亮星星」。
  纯内联、无外链，离线也能显示。
- **UI 细节**：搜索框圆角 6px + 顶部高光 + 聚焦金色外环；进度条收细到 3px 并加圆头；
  结果下拉 / 发现面板统一 6–7px 圆角与多层投影；缩略图圆角 4px；
  点数面板改为金色渐变底 + 3px 主色左条；余额字号 23px；Toast 圆角 8px + 投影；
  重试按钮加过渡动效。**只改 CSS 取值，未动任何选择器结构、DOM 与逻辑。**

**描述与文档**

- `@description` 剥掉累积的版本日志（v2.5.1 的依赖渠道说明移入本日志），
  收敛为「能解决什么 + 怎么用 + 适合谁」；英文描述同步重写，长度从 518 收到 352 字符。
- 新增 `test/header-branding.test.mjs`（2 用例）：钉死 `@icon` 为内联 64×64 SVG 且含卡牌堆叠 / 星芒，
  并禁止 `@description` 再夹版本号或日志措辞。

**测试**

- `node --test test/header-branding.test.mjs` → 2 passed；
  `node --test test/discovery-logic.test.mjs` → 26 passed / 0 failed；`node --check` 通过。

### v2.5.1 — 依赖渠道统一到脚本猫，并移除从未用到的 SGLV Core 依赖

**修复**

- 拼音字库改从脚本猫钉版本引入（`scriptcat.org/lib/7517/1.1.0`），不再从 GreasyFork 拉取 —— GreasyFork 对国内网络可达性不稳，库拉不到时拼音搜索直接降级为普通子串匹配。库内容与原 GreasyFork 版同为 618 行，唯一差异是 `@author` 署名，功能零变化。
- **移除 SGLV Core 依赖**（原 `update.greasyfork.org/scripts/589437`「SGLV Core Library (SGLV-Suite)」v1.0.3）：本脚本对 `SGLVCore` 及其 11 个 API（`concurrentPool` / `gmFetchJson` / `gmFetchText` / `makeThrottledProgress` / `twoPhaseFetch` / `fillPendingSlots` / `PersistentComputeCache` / `StageProgress` / 负缓存族）**逐个全仓检索 0 命中** —— 这条依赖从未被用到，却每次开页都要多拉 30 KB 外部脚本；且 GF 上那份是 v1.0.3 老代精简版，与本仓现行 core v2.0.8 属两代不同实现。删掉后依赖面反而更干净。
- `@description` 追加依赖渠道说明。
- 测试：`node --test test/discovery-logic.test.mjs` → 26 passed / 0 failed。

### v2.5.0 — 搜索框悬停「发现」面板

**新功能**

- 鼠标移入搜索框（或聚焦且输入为空）展开发现面板：当前 / 最近一场特卖 Hero 卡 + 2 个最近活动 + Steam 热卖游戏，点击直达 `/points/shop/app/{appid}`。
- 活动目录来自点数商店 `#application_config[data-loyaltystore]` 的 `eligible_apps.apps[]`（与官方「来自特卖与活动」同源），名称 / 封面用 `IStoreBrowseService/GetItems` 批量解析，不再维护逐年硬编码表。
- 跨年 / 换季回退：当年同季活动未上线时沿用上一场，并提示「2027 年冬季特卖尚未开始 · 沿用 2026 年数据」；冬季特卖按 `year-1` 视为当季。
- 热卖榜取 `featuredcategories` 的 `top_sellers` + `specials`，有点数物品的排前面；灰点 = 暂无物品，绿点 = 已拥有。
- 面板宽度与左侧边栏列宽像素对齐（窄栏自动收紧字号 / 行高 / 缩略图），SPA 重排后自动贴回输入框下方。

**交互**

- 120ms 悬停意图 / 220ms 移出宽限 / 聚焦展开 / 输入即收起；`↑` `↓` 导航、`Enter` 直达、`Esc` 关闭；右上角刷新按钮强制重取。

**缓存与预热**

- GM 存储：目录 7 天 / 名称 30 天 / 热销 1 小时；索引建完后 `requestIdleCallback` 预热；失败 60s 退避，解析不到的活动 appid 记 24h。

**验证**

- 新增 `test/discovery-logic.test.mjs`（26 项，源码抽取求值），覆盖跨年 / 换季回退、特卖优先于游戏节、热卖排序；做过变异验证（改坏判定后 3 项变红）。

**文档**

- 插件描述改为面向用户的痛点 + 核心功能文案，不再把更新日志塞进 `@description`；版本历史统一收敛到本文件。

### v2.3.0 — SAA 桥

- 点数历史解析后镜像到 store 域 `localStorage.__saa_bridge_pts__`（余额 / 获得 / 兑换 / 退款），供 Steam AI Agent 的 `readPluginCache` 毫秒级读取。
- 写入静默降级：配额不足时先截断明细，仍失败则写概览占位；任何异常都不影响插件主流程。

### v2.2.3
点数历史页顶部统计改为五列等宽：余额、获得、退款、已兑换、曲线各占一格，数字加粗加大，曲线拉满格子高度，「点数分析」按钮与统计卡对齐。

### v2.2.2
「游戏个人资料」栏目官方新增 `#point_search`（占位符「搜索游戏个人资料」），和插件搜索框叠在一起。插件改为藏掉官方那一行，把插件搜索框的文字写进这个 React 受控输入（走 `HTMLInputElement.prototype` 的 value setter，并拨动 `_valueTracker`），商品列表仍按官方逻辑筛选；拼音跳转保留在插件搜索框。若用户先在官方框里输入，插件会把关键词接回来，避免筛选还在、输入框却是空的。

### v2.0.3
优化搜索结果列表紧凑度。移除 "AppID: " 前缀文字，直接显示纯数字 appid（10px、`#5a6a7a` 灰色、`tabular-nums` 等宽数字）；将结果项 padding 从 `8px 10px` 减至 `6px 10px`、gap 从 `10px` 减至 `8px`、info 内部 gap 从 `2px` 减至 `1px`、meta gap 从 `6px` 减至 `5px`，整体更紧凑。

### v2.0.2
修复搜索结果下拉框偏移问题。**根因**：`#spse-results` 作为 `.spse-search-container` 的子元素嵌入在 React SPA 侧边栏中，虽然设置了 `position: fixed`，但 React SPA 父级元素存在 `transform` 属性，导致 fixed 定位基准变为该祖先元素而非 viewport，造成下拉框位置和宽度偏移。**修复**：将 `#spse-results` 从 HTML 模板中移除，改为在 `injectSearchBox()` 时通过 `document.body.appendChild()` 挂载到 `<body>` 下，确保 `position: fixed` 始终相对于 viewport 定位。同时将搜索框容器 `.spse-search-container` 增加 `margin-top: 5px` 使其下移 5 像素。

### v2.0.1
修复搜索结果偏移并优化 UI 细节。① **搜索结果对齐**——修复 `positionResults()` 中 `Math.max(rect.width, 420)` 强制 420px 宽度导致下拉框超出侧边栏偏移的问题，改为精确对齐输入框宽度（`width = rect.width`），同时移除 CSS 中的 `width: 420px` 固定值。② **进度条替换小徽章**——将搜索框下方的小圆点徽章替换为全宽进度条（4px 高度、圆角 2px、带 shimmer 光泽动画），加载中琥珀色渐变填充（10%→40%→80% 分段进度），就绪时变为绿色，失败时变为红色；进度条下方新增居中状态文字（11px），替代原徽章的文字功能，点击可手动刷新索引。③ **图标优化**——重新设计 SVG 图标：深蓝渐变背景（`#1b2838`→`#101a26`）+ 三层同心圆环（外环 25% 透明度、中环 50% 透明度）+ 中心金色渐变圆（`#f5c050`→`#d4961a`）内含白色 "P" 字母 + 放大镜手柄，风格与 Steam 深色主题一致。

### v2.0.0
架构重构——从"webapi_token + QueryRewardItems API 全量物品索引"改为"dynamicstore + 卡牌数据库交叉比对游戏级搜索"。彻底解决 v1.0.0 中 `getwebapitoken` 返回 HTTP 403 导致功能不可用的问题。① **用户已拥有游戏获取**——新增 `fetchOwnedAppIds()` 函数，三级回退链：L1 `GDynamicStore.s_rgOwnedApps` 页面变量（零请求，即时）、L2 `dynamicstore/userdata` API（Cookie 认证，无需 token）、L3 null（降级显示全部卡牌游戏）；内存缓存 1 小时 TTL。② **卡牌数据库加载**——新增 `loadCardDatabase()` 函数，双数据源策略：主数据源 `SteamCardExchange API`（`request.php?GetInventory`，已在项目中验证可用，~10000+ 游戏），备用数据源 `nolddor/steam-badges-db`（GitHub Raw，~15000+ 游戏，每小时自动更新）；解析为 `{appid: {name, cardCount}}` 格式；GM_setValue 持久化缓存 24h TTL。③ **搜索索引构建**——新增 `buildSearchIndex(ownedAppIds, cardDb)` 函数，遍历卡牌数据库，对每个 appid 检查是否在用户 owned 列表中，交集结果构建搜索索引 `[{appid, name, cardCount, pointsShopUrl, image}]`，按名称 `localeCompare` 排序；`pointsShopUrl` 为 `/points/shop/app/{appid}`，`image` 为 `cdn.cloudflare.steamstatic.com/steam/apps/{appid}/capsule_184x69.jpg`。④ **并行数据获取**——`refreshIndex()` 使用 `Promise.all` 并行获取 owned appids 和卡牌数据库，减少总加载时间。⑤ **搜索结果渲染改造**——从"物品级"（表情/背景/头像框等）改为"游戏级"：每条结果显示游戏胶囊图（51×24px 矩形）、游戏名称（加粗）、卡牌数量标签（蓝色胶囊，如"8 卡牌"）、AppID（灰色小字）、右箭头指示器（hover 琥珀色）。⑥ **跳转导航简化**——`jumpToGame(game)` 跳转 URL 统一为 `/points/shop/app/{appid}`，不再需要 clusterId；React SPA 导航逻辑不变（pushState + popstate + 300ms 超时回退）。⑦ **移除的模块**——移除 `fetchWebApiToken()`、`queryRewardItems()`、`parseItemDefinition()`、`fetchAllItemsByClass()`、`buildApiIndex()`、`extractItemFromDom()`、`startDomObserver()`、`ITEM_CLASSES`、`CATEGORY_SLUGS` 等所有 v1.0.0 的 API 物品抓取和 DOM 观测相关代码。⑧ **@connect 更新**——移除 `api.steampowered.com`（不再调用 ILoyaltyRewardsService API），新增 `www.steamcardexchange.net` 和 `raw.githubusercontent.com`（卡牌数据库）。⑨ **i18n 更新**——搜索占位符改为"搜索游戏名称 / 拼音首字母…"，新增 `cards`（卡牌）、`ownedMode`（已拥有）、`allMode`（全部卡牌）等文案。⑩ **CSS 调整**——缩略图从 48×48 正方形改为 51×24 矩形（匹配胶囊图宽高比），新增 `.spse-result-arrow` 右箭头样式，移除 `.spse-thumb-emoji`。修改文件：新建 `steam-points-shop-enhancer-2.0.0.user.js`（约 580 行，v1.0.0 为 1206 行，净减约 50%）。通过 `node --check` 语法校验。

### v1.0.0
初始版本——Steam 点数商店左侧菜单搜索功能。通过 `ILoyaltyRewardsService/QueryRewardItems/v1/` API 拉取全量物品索引（11 类 × 每类最多 20000 条），结合 DOM 观测补充，支持拼音搜索和物品级跳转。**已知问题**：`getwebapitoken` 端点返回 HTTP 403 导致 API 索引构建失败，降级为 DOM 模式效果有限。已在 v2.0.0 中通过架构重构解决。
