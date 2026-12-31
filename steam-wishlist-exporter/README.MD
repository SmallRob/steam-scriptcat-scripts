v1.19.1 标签视图样式修复（sctl 真机核对）：①主标题 `.swe-cat-main-title` 补 `flex-shrink:0; white-space:nowrap`，修复「全部 1417」在右侧主栏被压成两行竖排；②标签提示 `.swe-tag-hint` 补 flex 布局与 `svg` 13×13 尺寸约束，修复提示星标被撑成 469px 巨图、首屏出现大面积空白；③`test/test-tag-view-1.19.0.js` 增加 4 条 CSS 回归守卫 + 2 项变异自检。真机验证：1417 条愿望单标签覆盖 1386/1417，单人/冒险多选任一匹配 1204、同时包含 589，标签搜索、清空、卡片/封面/列表切换与分页均正常。

v1.19.0 分类标签视图（借鉴 [datou1996/steam-tag-filter](https://github.com/datou1996/steam-tag-filter)）：①**数据源**：用 Steam 公开商店接口 `IStoreBrowseService/GetItems/v1`（`include_tag_count: 20`）按 appid 取社区标签 ID，再用 `IStoreService/GetLocalizedNameForTags/v1` 按当前语言取标签名，零 Key、不抓第三方站；标签 ID 与语言解耦，切语言只重取名称。②**缓存**：按 appid 缓存标签 ID（`null` = 已查过无公开标签），标签名单独缓存；走 v1.18.0 的大对象读写层（GM 键 `swe_tag_cache_v1` → IDB `swe_kv_tag_cache`），不增加 GM pageLoad 体积；清缓存一并清掉。③**请求纪律**：200/批、2 并发，429/503 共享冷却 + 指数退避重试；失败项不写空结果，本轮结束后 60s 冷却，界面提供重试按钮；加载完成前不影响浏览。④**标签视图**：愿望单工具栏新增「标签视图」（与类别视图互斥）——左侧标签列表按命中数排序 + 标签搜索（就地显隐不重渲）+ 多选标签 + 「任一匹配 / 同时包含」两种模式 + 清空；右侧实时标签分析（命中数/占比、总价值、均价、打折数/折扣率、待发售、已拥有）+ 复用卡片/封面/列表三视图与分页。⑤**分析页联动**：分析页「热门标签」从原来只有 SSR 前 20 款的 top_tags 升级为全愿望单社区标签（分析页/标签视图按需后台补齐，渐进刷新且保留搜索焦点）。⑥**验证**：新增 `test/test-tag-view-1.19.0.js`（纯逻辑 / 拉取链路 vm 实跑（429 重试、失败不落缓存、缺失补取、幂等）/ i18n 三语言 / 接线守卫 + 4 项变异自检）；全量 24 个测试文件全绿；同步 6 个测试的版本断言；真实接口已探针核对（GetItems 返回 20 个 tagid，标签名接口返回「独立 / 动作 / 冒险」）。

v1.18.0 大缓存迁 IndexedDB（修复愿望单页脚本整个不注入）：①**根因**：ScriptCat 的 pageLoad 响应把「该页所有匹配脚本的 code + resource + **全部 GM 值**」打包进**一条** `chrome.runtime.sendMessage`，超过 64MiB 整批注入失败（`Message exceeded maximum allowed size of 64MiB` → `doThrow: serviceWorker/runtime/pageLoad`），同页所有脚本一个都不注入。本脚本 GM 值实测 **3.60MB / 25 键**，其中比价缓存 1.50MB + 好友排行 1.22MB 占 75%。②**修法**：五个可再生大缓存改存独立 IDB KV 库（`swe_kv`），GM 侧读到旧值后立即清空——区域比价 / 好友愿望单排行 / 进包索引 / 完整价格历史 / 中文名索引；另清掉已无代码引用的旧版 `swe_region_cmp_cache_v1`（0.21MB 死键）。③**防数据丢失**：读写对区分「IDB 层不存在」（切片测试 / indexedDB 被禁 → 回落 GM，数据不丢）与「IDB 存在但未 loadAll」（→ **拒写**，否则空表会覆盖已落盘历史数据）；`swe_fullph_cache` 保留 `sweStoreRead` 结构版本守卫入口，结构变更时连 IDB 一起作废。④**备份兼容**：导出/导入仍按原 GM 键名，旧备份包可继续导入。**验证**：全量 23 个测试文件全绿（其中 3 个在改动中变红并已修复：`test-cache-backup` 切片依赖、`test-store-ver` 守卫接线与 M4 变异锚点、`test-remote-hardening` B1 写入断言）；同步 6 个测试的版本断言。

v1.17.0 决策卡（playbook 场景 A/C/E）：①**决策四档**：`decisionTier()` 纯函数把史低扫描结果分级——史低直接买（≤0.1% 容差）/ 近史低可入（≤10%）/ 观望（10%~30%）/ **等一等（>30%）**，`above-low` 不再是一锅端。②**汇总条钱味数字**：新增「等到史低再省 ¥Y」段（只统计 wait 档，没有 wait 档不显示 ¥0.00 假数字）。③**分析页行内徽标**：比史低贵 >30% 的行挂「等一等」红徽标。④**晒图出口**：汇总条新增「复制决策卡」——把扫描结果压成可粘贴 QQ 群 / 朋友圈的文本战报（史低买 n 款共 ¥X / 可入 n 款 / 等一等 n 款再省 ¥Y），带 steamkit.cn 落款；clipboard API + execCommand 双通道，未扫描时 toast 提示不出假战报。**验证**：新增 `test/test-decision-card-1.17.0.js`（50 项：四档边界 / 新字段口径 / 渲染门控 / 决策卡文本 / i18n 三语言 / 接线守卫 + 2 变异自检）；全量 23 个测试文件全绿。

v1.16.0 卖卡回血 chip：①接入 steam.tools `set_data_v2` 的 `discount`（卖光掉卡、扣手续费后的净收益，USD 分），按账户币种汇率折算后除以当前价，在卡片 / 封面 / 列表三种视图的 chip 行显示「回血 X%」（≥100% 封顶显示「≥100%」）。②数据源 24h GM 缓存，只存 `appid → discount` 映射（约 200KB），不落完整 14k 行；缺 appid / 当前价 / 汇率任一就不显示，绝不拿 USD 冒充 CNY。③**验证**：新增 `test/test-card-roi-v1.16.0.js`（比值 / 封顶 / 缺数据 / 接线 + 变异自检）；既有 21 个测试文件与 @connect 基线同步后全绿。

v1.15.1 dynamicstore 兜底归属校验：①**根因**：`dynamicstore` 的 `rgWishlist` 永远是登录账号自己的愿望单，在别人的愿望单页上启用兜底会静默显示成自己的数据。②**修法**：该兜底只在「页面主人 == 登录账号」时启用，否则直接跳过。③**验证**：`test/test-ssr-html-source-1.15.0.js` 接线守卫覆盖归属判断；既有测试版本钉同步 1.15.1，全量 21 个测试文件全绿。

v1.15.0 数据源切换（wishlistdata 下线 / #valve-ssr-data 被移除）：①**根因**：Steam 已下线 `wishlistdata` 分页接口（各种 id 形态一律返回 SPA 的 HTML），且 `#valve-ssr-data` 节点在 React 水合后被移除 —— 面板整页「暂无数据」。②**修法**：改为同源抓当前愿望单页的原始 HTML，从响应文本解析 SSR 载荷（`renderContext.queryData` → `queries[]`），一次请求拿到全部条目；`window.SSR` 仍第一优先，旧分页接口降级为兜底，再退 `dynamicstore` 的 `rgWishlist`（仅 appid）。阶段① 有现成条目清单时不再重复打已下线接口；`applyApiInfoToItem` 同时认 `added` 与 `date_added`（SSR 条目用后者，否则加入日期全丢）。③**验证**：新增 `test/test-ssr-html-source-1.15.0.js`（43 项，含 8 处变异自检）；实测真实愿望单页解析出 1408 条目 / 20 详情 / 446 标签 / 3 自定义类别；全量 21 个测试文件全绿。

v1.14.2 愿望单卡片瘦身：外链收敛为 Steam / SteamDB / HLTB 三个并固定一行（去掉 ProtonDB），发售日期改挂封面左下角，卡片底部固定「名称 / 价格 / 外链」三行并跨卡片对齐。

v1.14.1 加载提示条与底部进度条对齐修复：提示条左右不再比下方卡片多缩一截、上下间距统一，「继续补充详情」并排进同一行；底部进度条左右内边距对齐内容区。

v1.14.0 加载体验重做（核心就绪即收工）：①`wishlistdata` + `GetItems` 批量就绪后概览/分析/趋势不再等全部补完 —— 每个 KPI 与图表按自己依赖的数据维度单独放行，覆盖度不够的块出同形状骨架、其余照常显示真实数据，后台补充过程中逐块实时刷新。②**appdetails 改后台任务**：逐条兜底 429 立即停手（不再 60s 死等），带条数上限与时间预算；被限流时可点「继续补充详情」。③**验证**：新增 `test/test-progressive-stats-1.14.0.js`（就绪口径 / 块级放行 / 后台化守卫 + 变异自检）。

v1.13.0 触屏与存储加固：①触屏设备加宽右缘展开条命中面积，窄屏汇总条改单行堆叠。②为 8 个没有版本后缀的 GM 缓存键加「结构版本守卫」——结构版本变了才作废，首次登记绝不清缓存，存储形状零改动。③**验证**：新增 `test/test-store-ver-1.13.0.js`（纯判定 / `sweStoreRead` 行为 / 接线守卫 + 变异自检）。

v1.12.0 汇总条「加购史低项」：先核对已拥有状态 → 二次确认 → 批量解析购买项（一次 100 个，命中不到即跳过，绝不兜底取错商品）→ 同 packageid 去重 → 逐项加购；跳过原因（已拥有 / 免费 / 无价格 / 无购买项 / 重复 / 失败）逐类回显，成功后同步 Steam 原生购物车角标。验证：新增 `test/test-atlow-cart-1.12.0.js`（预筛 / 去重 / 跳过原因 / 严格解析 + 接线守卫 + 变异自检）。

v1.11.0 史低汇总条：①概览页与愿望单页新增常驻「史低汇总条」：当前合计 / 打折数 / 已达史低 / 史低合计 / 等史低可省，并如实标注史低扫描范围（默认只扫折扣最高的 40 款）。②工具栏筛选新增「已达史低」，汇总条上可一键「只看史低」。③**验证**：新增 `test/test-histlow-bar-1.11.0.js`（汇总纯逻辑 / 渲染门控 / 接线 / i18n + 变异自检）。

v1.10.0 折扣倒计时与加载进度：①打折的卡片 / 封面 / 列表项新增「折扣截止倒计时」（≤24 小时变红脉动，过期自动消失）。②加载进度条补上跨阶段不变的「已加载 m/n」总量口径并新增「取消」按钮——取消后已就绪的条目保留可浏览，不再谎报加载完成。③**验证**：新增 `test/test-discount-countdown-1.10.0.js`（倒计时纯逻辑 / 渲染与定时刷新 / 取消与进度接线 / i18n + 变异自检）。

v1.9.0 游戏卡片快捷外链 chip（Steam / SteamDB / ProtonDB / HLTB）：①**新增**：卡片 / 封面 / 列表三种视图的游戏条目底部各挂一排外链 chip，直达 Steam 商店、SteamDB、ProtonDB 兼容性评级、HowLongToBeat 时长；chip 是纯 `<a href>`，不新增任何 `@require` / `@connect`，不发起任何网络请求。②**数据驱动**：外链表 `SWE_GAME_LINKS`（key / label / URL 模板），新增外链只改这张表；模板 `{appid}` 直接替换、`{name}` 做 URL 编码；依赖游戏名的条目（HLTB）在游戏名为空时整条跳过。③**结构改造**：chip 自己是 `<a>`，而 HTML 不允许 `<a>` 套 `<a>`（实测 Chromium 解析器会把外层卡片撕裂成兄弟节点），故卡片根由 `<a>` 改为 `<div>`，「点整卡跳 Steam 商店」改由铺满的命中区 `<a class="swe-game-hit">` 承担；chip 行与命中区是兄弟节点，层级为 命中区 2 ＜ 批量勾选 3 ＜ 购物车按钮 4 ＜ chip 行 5；chip 点击 `stopPropagation`，批量模式下不会被「选中」逻辑劫持跳转。④**安全**：文件里的 `escapeHTML` 不转义双引号，chip 的 href / label 与卡片属性改用新增的 `sweEscapeAttr`（转义 `& < > " '`）。⑤**验证**：新增 `test/test-game-links-1.9.0.js`（62 项：vm 切片模板求值 / chip HTML / needsName 语义 + 三视图接线守卫 + 层级与转义守卫 + 6 处变异自检）；无头 Edge 实测 DOM 不撕裂（chip 无 `<a>` 祖先）、chip 命中测试落在 chip 自身、卡片封面命中测试落在命中区；全套 15 套件（既有 673 项断言 + 新增 62 项）全绿。
v1.8.1 自定义愿望单类别名修复（Steam 移除 webapi_token）：①**根因**：Steam 2026-12 起商店页不再下发 `webapi_token`，旧的 `IWishlistService/GetWishlistCategories/v1/?access_token=` 与 store 首页正则兜底全部失效；同时新版愿望单 SSR 的类别 query key 变成了小写 `wishlistcategories`（数据 `[{id,name,cItems,bNotificationOptIn}]`），旧白名单只匹配 `WishlistCategories` 等大写形态 → SSR 明明有数据却提取不到，最终回退显示成 `#314619` 这类数字 ID。②**修法**：SSR 类别白名单改为大小写不敏感匹配 `wishlistcategories`（首选，零网络）；`_fetchAndApplyFromApi` 在商店页优先请求同源 `/um/Wishlist/GetWishlistCategories/?input_protobuf_encoded=`（Cookie 鉴权，响应 protobuf：field1 repeated {id,name,count,bool}），解码后走原有 hash/缓存/刷新链路；旧 token API 只保留为兜底。③**验证**：真机（Chrome 登录态）两条通路均取出 3 个真实类别（314619 经典游戏 / 314639 少儿不宜 / 314680 复古经典），SSR 同时解析出 1407 条愿望单条目；`node --check` 通过，13 套 test 全绿（含版本钉同步 1.8.1），cart-bridge 6 处变异验证通过。
v1.8.0 缓存导出/导入 + 插件宿主与数据回流下线：①**新增**：设置页「数据管理」区块提供「导出缓存 / 导入缓存」。导出为 JSON（manifest + wishlist + gm），包含愿望单条目缓存（IndexedDB 行 + 指纹/元数据/版本）与封面 URL、中文名、价格历史/完整史低、乌区史低、进包索引、拥有状态/批量拥有列表、ITAD 映射、汇率、类别名、区域比价缓存、好友愿望单排行等脚本自有 GM 缓存；**不含** API Key 与设置项（白名单硬校验）。②**导入**：校验文件格式/schema/items 结构；账号不符或缓存版本不符会二次确认；GM 键按白名单写入，密钥永远不落盘；愿望单缓存覆盖写入并把 7 天 TTL 从导入时刻重新起算；导入完成后刷新页面让 GM 缓存在启动时载入。③**移除**：插件宿主注册（`sglv-plugin-host.lib.js` + `registerPlugin`）与 hub 数据回流（`hub-relay.lib.js` / `saa-auth.lib.js`、`@connect hub.leansoftx.com`、设置页回流卡片、GetItems/appdetails/中文名上报与 hub 预填）整段下线。④**验证**：新增 `test/test-cache-backup-1.8.0.js`（58 项：静态移除守卫 + vm 切片纯逻辑 + 3 处变异自检）；全套 673 项断言 + cart-bridge 变异验证全绿。

v1.7.2 批量移除已在库愿望单修复 + 确认浮窗可关闭（用户实测「6 款移除失败」+ 浮窗无法关闭）：①**根因①**：旧移除端点 `api/wishlist/remove/` 已被 Steam 下线（实测匿名与登录态均恒 403 `{"error":"access denied"}`），批量移除已在库全失败。改用仍存活的商店内部端点 `api/removefromwishlist`（实测 200 `{"success":…,"wishlistCount":N}`），body 补 `action=remove` + `sessionid` + `appid`，同源 GM 请求自动带登录 Cookie。②**失败原因外显**：`removeFromWishlist` 失败抛带原因错误（服务端 error / HTTP 状态 / 缺 sessionid）；批量与管理两处记录首条失败原因 `firstErr` 并追加到失败 toast，不再只报干巴巴「N 款失败」；批量移除预检 sessionid，缺失即明确提示不发请求。③**根因②**：批量移除/管理确认浮窗无 X 关闭钮、无 Esc、取消钮误标「取消全选」→ 感知无法关闭。两浮窗补 X 关闭钮 + Esc（capture + stopPropagation 防连带关底层面板）+ 取消正名「取消」+ 点遮罩可关；运行中允许关窗（操作后台继续，与管理浮窗口径一致）；`closeBatchConfirm` 摘除 Esc 监听防泄漏。④**优化**：i18n 三语新增 `manageNoSession`。⑤**验证**：新增 `test/test-remove-confirm-1.7.2.js`（30 项：vm 切片端点/参数/失败原因 + 接线守卫 + 4 项变异自检；端点守卫只看代码行，注释允许记载旧端点作根因）；五个既有测试版本守卫同步 1.7.2；全量 12 套件 + cart-bridge 变异验证全绿。

v1.7.1 ScriptCat 持久化写风暴修复（用户实测「卡住」+ 控制台报错风暴）：①**根因**：ScriptCat 下 `GM_setValue` 是异步 `chrome.runtime.sendMessage`。旧版封面 URL 持久化每 50ms 整表写一次（数百张封面 load 事件≈20 次/秒）、appdetails 兜底每条又整表写一次中文名缓存，把 ScriptCat 后台消息通道打爆——控制台刷 `message channel closed before a response was received` + `Cannot read properties of undefined (reading 'data')` 风暴；且 `GM_setValue` 的异步拒绝不会被同步 `try/catch` 捕获，形成未处理拒绝风暴。`GM_xmlhttpRequest` 与 `GM_setValue` 共用同一消息通道，通道淤塞拖慢富集请求，进度卡在尾部。②**安全持久化层 `_sweGmPersist`**：同步 `localStorage` 镜像（同源、不走消息通道、可靠）+ `GM_setValue` 仅作尽力而为备份并吞掉异步拒绝 + 连续 3 次失败熔断本会话 GM 写（镜像仍写，数据不丢）+ 读取合并 GM 与镜像逐条取 `ts` 较新者（熔断期新数据靠镜像在下会话恢复）。③**降写频**：封面写节流 50ms→2s、中文名攒批 500ms→2s（页面隐藏/卸载前既有 flush 兜底），appdetails 逐条整表写改攒批 `sweNameCacheScheduleSave()`。④**关于「卡住」**：尾部约 76 条走 appdetails 单条兜底，受 Steam 同 IP ≈200 请求/5 分钟限速（`APPDETAILS_DELAY=1500` 单 worker），本就需要约 2 分钟，进度按已处理数持续推进属正常；期间概览骨架屏 + 「可先浏览愿望单列表」提示按 v1.7.0 设计工作，愿望单标签全程可浏览。⑤**验证**：新增 `test/test-gm-persist-1.7.1.js`（34 项：vm 切片纯逻辑 + 接线守卫 + 4 项变异自检）；`test-cover-cache-1.4.5.js` 沙箱补注真实 `_sweGmPersist` + localStorage mock；五个既有测试版本守卫同步 1.7.1；全套 592 项断言 + cart-bridge 变异验证全绿。

v1.7.0 加载体验重构（渐进渲染 + 骨架屏，告别整屏空白）：①**根因**：旧版 `state.items` 直到「补充详情」全部结束才首次赋值，富集期间（长愿望单可达数分钟）所有标签页都是「暂无数据」空态，整个面板看似卡死。②**渐进渲染**：条目（含占位/缓存条目）一就绪立即入 state 并渲染，愿望单列表马上可浏览；hub 预填 / wishlistdata 匹配 / GetItems 批量 / appdetails 兜底四个富集阶段就地改条目，经 600ms 尾沿合并节流局部重渲（参考 SGLV scheduleWishlistRender / 家庭愿望单与好友管理的「先列表后富集」体验），列表顶部挂「正在补充详情 x/y，列表可先浏览」提示条。局部重渲保留滚动位置、搜索框焦点与光标选区、当前页码；富集中不重排序（价格陆续到位不让列表跳动），终态才统一重排；中间态跳过价格历史/更新时间徽章填充，避免与富集请求抢限速额度。③**骨架空态**：概览/分析/趋势在富集完成前显示 KPI shimmer + 图表占位 + 进度提示（结构与真实页面一致，完成后无布局跳变），不再显示误导性全零统计；带完整缓存刷新时旧数据继续可见。④**标签页策略**：首次加载（无数据）自动从概览/分析/趋势切到愿望单标签；动态/排行榜/搜索详情等独立数据标签全程可浏览、不被打断。开面板读缓存的异步间隙置 `preparing` 标志走骨架，缓存 Promise 加 catch 兜底，空愿望单早退路径补重渲——任何路径都不残留骨架/空屏。⑤**验证**：新增 `test/test-loading-ux-1.7.0.js`（48 项：vm 切片纯函数 + 14 项接线守卫 + 6 项变异自检）；五个既有测试的版本守卫同步 1.7.0；全套 558 项断言 + cart-bridge 变异验证全绿。

v1.6.0 一键「移除已在库」：①工具栏新增独立入口，检测愿望单中已在库的游戏，核对拥有状态后选中并走确认弹窗，再复用既有限速移除链路批量移除。②空结果不触发移除，忙态有守卫。③**验证**：新增 `test/test-manage-owned-1.6.0.js`（按钮接线 / i18n / 流程 vm 实跑 + 守卫）。

v1.5.1 管理弹窗布局修复（用户截图事故）：①**根因**：`ICONS.*` 的 SVG 只有 `viewBox` 没有 `width/height`，放进 flex 容器后按浏览器默认替换元素尺寸 300×150 渲染，把标题行撑成巨型垃圾桶、关闭按钮被挤到文字右侧、整块面板错乱。②**修法**：头部图标显式 16px、区块标题 13px、按钮行图标 12px（全部 `flex-shrink:0`）；标题文字包进 `.swe-mg-title`（`flex:1 + min-width:0 + nowrap + ellipsis`），关闭按钮 `margin-left:auto + flex-shrink:0`；管理按钮的红色危险样式补齐 `.swe-mg-bar` 作用域（原先只存在于 `.swe-batch-toolbar` 下）。③**验证**：从脚本抽真实 CSS + 真实图标 path 生成静态对照页，无头 Edge 截图（760px / 420px 两档）；420px 档注入量测脚本实测 `panel client=418 scroll=418` 无横向溢出，窄屏截图右侧裁切为无头窗口尺寸假象，非布局问题。④`test/test-manage-1.5.0.js` 新增 4 项布局守卫（三处 SVG 尺寸 + 标题 span），100 项断言全绿；全套测试版本钉同步 1.5.1。

v1.5.0 愿望单管理面板（截图功能移除，入口替换）：
①**移除**：v1.4.7 的「愿望单一键截图」整体下线（功能鸡肋 + html2canvas 1.4.1 外部依赖），工具栏相机按钮位替换为独立的「愿望单管理」入口（trash 图标）。同步移除 `@require html2canvas`、`@grant GM_setClipboard`、camera 图标与 screenshot* i18n（简中/繁中/英文三处）。
②**新增**：管理弹窗（独立于页签体系，带 `data-swe-plugin-ui` React hydration 防护）含三个区块：**批量移除愿望单**（直接吃当前已加载的 `state.items`，零请求；成功后走 `markSearchIndexDirty + invalidateStats + applyFilters` 完整同步链路）、**批量取关游戏**（`dynamicstore/userdata` 的 `rgFollowedApps` → POST `steamcommunity.com/app/{id}/stopfollowing`，名字用既有 `lbFetchGameNames` GetItems 批量补全）、**批量取关鉴赏家**（`rgCurators`（兼容数组/对象 map 两形态）→ POST `store.../curators/ajaxfollow`，body `clanid+sessionid+follow=0`，成功判定三形态）。
③**安全性**：不照抄参考实现（TM-JB Steam-yijian-yichu / HCLonely 原作）的 4 并发裸跑——复用本脚本 `runWorkerPool + steamRateReserve`（3 worker + 1s 间隔限速）；执行前通用二次确认弹窗（列明细、不可撤销提示、进度条）；wish 区块复用既有 `removeFromWishlist`；加载/执行中禁止关闭弹窗。不引入参考实现的手动 SteamID（移除仅对本人愿望单生效）。`dynamicstore/userdata` 一次请求同时服务取关游戏与鉴赏家两个区块。
④i18n：manage* 共 23 个键三语言齐全；`@version` 升至 1.5.0；`@description` 补管理面板说明。回归测试 `test/test-manage-1.5.0.js`（96 项断言：截图移除干净 / 接线 / 三语言 / 请求构造 vm 实跑 / 限速与并发 / 确认弹窗，含变异验证）；`test-fab-dedupe-1.4.31.js` 的 makeApi 工厂参数 `takeWishlistScreenshot`→`openManagePanel`（旧参数会因切片内未定义标识符 ReferenceError 而挂载失败），三个旧测试版本钉同步 1.5.0；全套 8 个测试文件 + cart-bridge 变异验证全绿。

v1.4.31 远程数据加固（参照 SGLV 2.49.0 CDN 统一层思路）：三处远程数据从「单 base + 失败即静默缺失」升级为「双 base 轮转 + 持久缓存 + 失败退避 + stale 回落」。①**年度大作**（原最弱：单 base 且是 raw.githubusercontent，国内经常不可达；数据只存内存每次开页重拉；`_aaaLoadFailed` 一旦置位本会话永不重试）→ jsdelivr 镜像优先（实测 200）+ raw 回退，GM 持久化（24h TTL），失败记 failAt 走 10 分钟退避，退避内回落 stale 数据（卡片不因断网消失），退避过后自动重试。②**中文名索引** → 双 base（jsdelivr→raw）；修复「失败后 promise 固化、本会话不再重试」的缺陷（首屏加载失败=中文名全缺一整天），现在失败走会话内 10 分钟退避、过后可重试。③**hub 端点配置** → 双 base，全失败仍有内置常量兜底。④**供应链**：`sglv-plugin-host.lib.js` 的 `@require` 从 `@main` 钉到 commit `2788cfb`（2026-10-20 v0.3.0，与 @main 逐字节一致），遵守本仓「数据 @main、lib 钉 commit」纪律。回归测试 `test/test-remote-hardening-1.4.31.js`（36 项断言，含 2 处源码变异验证），变异验证还抓住过 2 个实现 bug（退避读缓存过滤丢 failAt、退避 promise 固化）后才落定。

v1.4.30 中文名搜索修复：全局搜索索引此前只收愿望单 API 返回的英文名，而脚本明明已经有两套中文名数据（静态索引 `name-cn-index-v1` 与本地 `swe_game_name_cache`）——它们只被用来替换 DOM 显示，从不回写索引，导致搜"人中之龙"这类中文名零结果。现在每次搜索前同步刷新索引条目的中文别名（`nameCnIndexGet` 优先、本地缓存按 CJK 校验兜底），中文/英文/拼音首字母三路都能命中；中文命中时高亮中文名。零新增网络请求（索引本就在启动时异步加载）。回归测试 `test/test-cn-search-v1430.js`。

v1.4.29 依赖渠道统一到脚本猫（App Detail 库 + 拼音字库）：
①**为什么改**：这两个 SGLV 公共库此前从 GreasyFork 拉取（`update.greasyfork.org/scripts/590084` 与 `590086`）。GreasyFork 对国内网络可达性不稳，库一旦拉不到，脚本的游戏详情 / 多区价格 / 拼音搜索会全线降级失效，而头部看不出任何异常。现改从脚本猫**钉版本**引入（`scriptcat.org/lib/7516/1.2.0` 与 `lib/7517/1.1.0`），与本仓真源同源。
②**内容不变**：App Detail 库 GreasyFork 版与脚本猫版归一化行尾后 SHA256 **完全相同**（逐字节一致）；拼音字库同为 618 行，唯一差异是 `@author hshow` → `SmallRob`。功能零变化，纯粹换下载源。
③元数据：@version 升至 1.4.29；@description 追加依赖渠道说明；`test/test-cart-bridge-1.4.28.js` 的版本断言同步至 1.4.29（122 项断言仍全绿，变异验证 6 处注入仍全部被抓住）。
④**保留不变**：`@downloadURL` / `@updateURL` 仍指向 GreasyFork —— 脚本猫不暴露 `.user.js` / `.meta.js` 直链，改过去自动更新会直接断掉；脚本猫上的更新由扩展自身按脚本 ID 处理。

v1.4.28 愿望单侧栏 × 购物车增强（SCE）联动：
①**新入口**：卡片 / 封面 / 列表三种视图的封面右下角新增「加入购物车」「加入暂存箱」两个按钮；详情弹窗与批量工具条各有一套入口（含「批量加购」「批量暂存」，串行 600ms 间隔 + 成功/失败汇总）。卡片整体是 `<a>`，按钮必须 `preventDefault + stopPropagation` 才不会跳转商店页。i18n（中/英）、图标、toast、busy/done 态、C10 DOM 标记均已接入既有体系。
②**免 Token 加购链路**：`IStoreBrowseService/GetItems/v1?input_json=`（匿名）取 `best_purchase_option.packageid|bundleid`，顺带取 `active_discounts[].discount_end_date` 作为 `endTs`（侧栏本身没有折扣到期字段）→ `POST store.steampowered.com/cart/addtocart`，FormData `action=add_to_cart` + `subid|bundleid`，页面自身 fetch 带 cookie。现代商店页不下发 webapi token（SGLV 的 `AddItemsToCart/v1` 恢复链路因此是死的），SCE 走同源端点是目前唯一真能把暂存项加回购物车的插件 ⇒ **以 SCE 安装与否作为「暂存」门槛**有硬技术依据；「加入购物车」不依赖 SCE，始终可用。
③**共享桶语义冲突解法（契约 C11）**：桶 `sce_cart_shelf_v1` 原语义是「已从购物车移出、暂存起来的项」，SCE/SGLV 都给每条渲染「恢复」。侧栏若把「刚加购、此刻就在购物车里」的项也写进去，SCE 会显示「恢复」→ 点了重复加购。解法是**记录级 `state`**：`inCart`（已在购物车）/ `shelved`（已移出，缺省兼容老记录）。SCE 1.2.2 按 state 渲染：`inCart` 只显示静态「已在购物车」标签，并在 `handlePanelAction('restore')` 加二次防护。侧栏 upsert 按 `sameTarget` 去重，用户在 SCE 移除该行时会把 `inCart` 替换成 `shelved`，不残留假状态。
④**探测 SCE 用同源 localStorage 信标**：SCE `boot()` 写 `localStorage['sce_presence_v1'] = {v:1, ver, ts}`，侧栏读它（30 天 TTL，老信标无 ts 按有效）。不用 GM 存储 —— 跨脚本共享在 Tampermonkey/ScriptCat 上并不保证（本仓 `swe_region_cmp_cache_v2` 的只读复用正压在这个假设上，是既有隐患）。⚠️ SCE 的 `@match` 只有 `/cart*`：装完从未打开过购物车页的用户信标不存在，暂存入口不显示；打开一次即可激活。
⑤**已知限制（明示，不暗改 SGLV）**：SGLV 暂不识别 `state`，其「恢复」按钮对 `inCart` 记录仍会再请求一次加购（Steam 同 package 不重复成行，但语义是错的）。完整三方契约见 `steam-cart-enhanced/docs/CONTRACT.md` §8。
⑥**测试**：新增 `test/test-cart-bridge-1.4.28.js`（按 `SWE_CART_BRIDGE_PURE_BEGIN/END` 标记切纯逻辑进 vm，localStorage 用 JSON 往返假实现，122 项断言覆盖 C1–C11 / GetItems 解析 / FormData 映射 / presence TTL / 端到端状态迁移）与 `test/verify-cart-bridge-mutation.js`（6 处变异全部验证会变红）。纯逻辑（桶读写、归一化、记录构造、GetItems 解析、表单字段映射）与网络层解耦，便于离线回归。
⑦元数据：@version 升至 1.4.28；SCE 同步升至 1.2.2，`sce-core.lib.js` 升至 1.1.1。

v1.4.24 汇率来源换掉已死的域名 + 史低第三回退改活接口（对齐 Steam 个人日历增强 v1.5.0）：
①**汇率源重排**：1.4.23 把 `api.enhancedsteam.com/v1/supportedcurrencies/` 排在第一顺位 —— 2026-11 实测该域名**整个已不可达**（连续两次连接失败，不是超时而是连接错误），等于每次开页先白等一次超时才降级到 er-api。现改为三源轮询：`open.er-api.com/v6/latest/USD`（首选，USD 基准）→ `api.augmentedsteam.com/rates/v1?to=CNY`（交叉表）→ `api.enhancedsteam.com`（垫底，万一某些网络能通）。所有来源加起来 8 秒预算，谁先通用谁，不会被坏域名卡住开页。
②**交叉表折算**：augmentedsteam 返回的是 `{USD:{CNY:6.67}, INR:{CNY:0.070}, ...}`（1 单位 X = ? CNY），需折成「1 USD = 多少 X」才能和 er-api 的表互换。★ 真实返回里**没有查询币种自己**（查 CNY 时表里没有 CNY）—— 少补这一条 `rates.CNY` 就是 undefined，换算人民币静默失效；手写样本很容易把它带上从而掩盖这个坑。
③**本地快照兜底**：每次取到汇率另存一份**无 TTL** 快照（键 `swe_fx_snap_v1`）。三个接口全挂时读快照继续换算（汇率一天最多动 1%，宁可旧也别让标价退回原货币）；快照时间如实显示，不当成刚刚更新。清缓存时快照一并清掉。
④**跨插件共用**：带 TTL 的缓存键仍是 `swe_fx_cache`，Steam 个人日历增强插件也在读它（两边共用一张表）；快照键两边各写一份、彼此都读 —— 谁上次成功取到过都能救另一个。
⑤**史低第三回退换接口**：价格历史链是 ITAD → CheapShark → AugmentedSteam，第三环打的是 `api.enhancedsteam.com/v2/price/?appids=`（同一死域名，等于这一环从来没生效过）。改为 POST `api.augmentedsteam.com/prices/v2`（`{country, apps}`），从 `prices['app/<appid>'].lowest.price` 取史低与币种。`gmFetch` 顺带支持 method / headers / data / 自定义 timeout（原先写死 GET）。
⑥**状态可查**：`state.fxSource` 记录当前用的哪张表（erapi / augmented / enhancedsteam / snapshot）。
⑦单元测试：新增 test/test-fx-source-1.4.24.js（VM 切片抽取式），30 项断言覆盖来源优先级、交叉表折算（含「查询币种自己」这个坑）、时间预算内换源、TTL 与内存态命中不打网络、全挂读快照、无快照不硬凑表、换算比例自洽；既有 57 + 68 项断言仍全绿。
⑧元数据：@version 升至 1.4.24；@description 补汇率来源说明。

v1.4.23 跨区比价口径统一 + 零产出不再谎报成功（对齐 Steam 个人日历增强 v1.4.0）：
①统一区域表：侧栏「区域比价」与详情弹窗「多地区比价」原本各用一套 —— 侧栏 17 区可选 + GetItems 接口 + 折账户区货币，弹窗硬编码 9 区 + appdetails 接口 + 折人民币。现改为共用同一张区域表（RC_COUNTRIES）与同一套币种校验、同一折算口径。
②TR/AR 已按美元结算（2026-10-29 实测 appdetails：TR/AR 返回 currency=USD，价与美区同源；PK/AZ 一直是美元区，四者价格相同）：旧实现把 TR 期望币种写成 TRY、AR 写成 ARS → 这两个区永远被判「币种不符」并丢弃，弹窗显示成 "Some regions failed: TR, AR"（看着像网络抽风），侧栏显示「N 个区返回的币种与该区不符」也不说是谁、也不说原因。现按实测把两区期望币种改为 USD（仍接受个别老标题的 TRY/ARS），面板注明「土耳其、阿根廷、南亚与独联体美元区已按美元结算」，区按钮加悬浮说明。
③默认比价区：旧默认对美区账户默认带 TR（必然取不到差价，只是白跑一轮请求）→ 改为实测能拿到本币报价的低价区（IN/KZ/UA/BR/VN/ID/PH）。
④零产出不再谎报成功：旧实现某区整批请求失败只在 console.warn，随后照样算作「比价完成，0 款比本区便宜」—— 绿色成功提示配空结果。现在按区统计成功/币种不符/无价，全部区都没取到价时报失败并点名失败的区，部分失败报警告；「比本区便宜 / 所选区打折」两个筛选在没数据时不再假装有结果。
⑤新增「刷新数据」按钮：旧实现只按 6 小时 TTL 复用缓存，没有强制重取入口 —— 取错了或价格变了只能干等缓存过期。现在可一键无视缓存整批重取。
⑥「币种不符」不再按 6 小时缓存：这是结算方式变化或 Steam 临时忽略 cc= 造成的，很快会变，改成 5 分钟即过期，该区最多等 5 分钟就能恢复。
⑦¥ 歧义修复：旧实现靠「有没有小数点」区分人民币和日元 —— 人民币标价 ¥199 本身就是整数 → 被判成日元，差 100 倍。改为：明确的 JP¥/JPY → 日元；钱包币种提示优先；否则按页面语言（日文页日元，其余人民币）。
⑧弹窗折算口径改本币：「多地区比价」「跨区送礼计算」「史低分析」三处的等值列统一从「折合 CNY」改为「折合本币」，与侧栏一致；最低价高亮按本币等值排序（换算是线性正比例，最低价区不受影响）。
⑨弹窗区域集自愈：共享库的缓存键只按 appid、不含区域集，升级后可能命中旧 9 区缓存 → 现在校验覆盖情况，不覆盖就 force 重取一次；同时把区域元数据注册进库并做二次币种校验。
⑩元数据：@version 升至 1.4.23；i18n 新增 rcRefresh/rcNoData/rcRegionFail/rcAllFailed/rcPartial/rcUsdNote/rcUsdChip/dpHomeCol/dpUsdNote（简中/英文）。
⑪单元测试：新增 test/test-region-compare-1.4.23.js（VM 切片抽取式），68 项断言覆盖统一区域表、¥ 歧义消歧、美元结算区币种校验、缓存新鲜度（mismatch 5 分钟 vs 正常 6 小时）、零产出不置 fetchedAt、旧区域集缓存自愈、分区取价统计、弹窗取价链路；另修好 test-cover-cache-1.4.5.js 的陈旧脚本路径（指向已不存在的 Steam-Wishlist-Sidebar-1.4.5.user.js，一直是坏的）。

v1.4.7 愿望单一键截图（参考 Steam-Wishlist_Screenshot.js）：
①截图按钮：侧边栏顶部操作区新增相机图标按钮（刷新按钮左侧），点击即对当前愿望单页面一键截图。
②截图流程：隐藏侧边栏面板/FAB/提示条 → 等待视口内仍在加载的图片完成（加载失败图/视口外懒加载图不阻塞，8 秒超时兜底）→ html2canvas 截取当前视口（useCORS 加载 Steam 跨域封面、白色背景、从当前滚动位置开始；`imageTimeout` 8 秒上限防弱网死连接拖满默认 15 秒超时，`ignoreElements` 跳过 `#global_footer`——页脚 valve logo 无 ACAO 响应头，useCORS 模式必失败且会白等超时）→ Canvas 转 PNG Blob，完成时输出尺寸与耗时日志。
③输出优先级：优先通过 Clipboard API 复制 PNG 到剪贴板（成功 toast"已复制到剪贴板"）；剪贴板不可用（Firefox 未授权、非安全上下文等）自动回退为下载保存 `wishlist_{steamId}_{时间戳}.png`（toast"已保存到本地"）。
④防重入与恢复：截图期间按钮禁用防重复触发，结束恢复侧边栏显示状态；html2canvas 未加载（CDN 异常）或渲染失败时 toast 报错。相较参考脚本不再弹小窗/隐藏 Steam 头部，直接在当前页所见即所得截图。
⑤元数据：@version 升至 1.4.7，新增 @require html2canvas 1.4.1（lib.baomitu.com CDN）；i18n 新增 screenshotBtn/screenshotCopied/screenshotSaved/screenshotFail（简中/繁中/英文）。

v1.4.6 进包次数角标 + 乌区官方史低（参考 Keylol-Steam-Barter.js）：
①进包次数：启动时后台拉取 Barter.vg 全量进包索引（`https://bartervg.com/browse/bundles/json/`），单次请求覆盖全部游戏，本地瘦身为 `{appid: 进包数}` 后 GM 缓存 48 小时（键 swe_bundle_index_v1），键数 < 1000 视为异常数据不入库。
②进包角标展示：愿望单卡片/横板封面/列表三种视图的游戏角标区，以及动态页"每日优惠"与"当前特惠"条目，均显示橙色 `📦 进过N包` 角标（无进包记录不显示，悬停提示数据来源）。
③索引就绪钩子：init 时预载索引（缓存命中为纯内存读取），就绪前渲染的界面无角标，就绪后自动重渲染当前可见页（游戏库/动态）补上角标。
④乌区官方史低：搜索详情弹窗"多地区比价"表格底部新增"乌区官方史低"行，数据来自其乐 SteamDB 代理（`https://steamdb.keylol.com/app/{id}/data.js`，proc() JSON 格式），展示史低价格（₴）、折扣率、达成时间与 ¥ 等值（复用现有汇率链），24 小时 GM 缓存（键 swe_ualow_cache）；与第三方 key 商史低徽章语义互补（官方 Steam 商店乌区 vs key 商最低价）。
⑤元数据：@version 升至 1.4.6，新增 @connect bartervg.com 与 @connect steamdb.keylol.com；i18n 新增 bundleTimes/bundleTitle/uaLowestRow/uaLowestNote/uaLowestNone（中/英）。

v1.4.5 封面缓存方向化重构（竖版/横版分槽隔离）+ 横板封面高清优化：
①问题分析：good 缓存（_sweCoverGood）按扁平 appid 键仅存一条 URL，横版视图（列表/横板封面）记录的横版 header/capsule URL 被竖版 2:3 卡片直接加载，object-fit:cover 裁切导致封面错位（体验不一致根因）；旧卡片链以横版 header.jpg 置顶放大错位概率；旧封面链以低清 capsule_231x87 置顶，大容器拉伸模糊。
②封面链方向化重排：卡片链 SWE_CARD_CHAIN 改为竖版 library_600x900_2x.jpg（2x 高清）置顶 → 竖版 1x → 横版兜底（链尾横版加载成功即"竖版缺失"标记）；横板封面视图专用链 SWE_COVER_CHAIN 改为高清 capsule_467x181.jpg 置顶 → 231x87 → 184x69 → png 变体 → header.jpg。
③good 缓存按视图分槽：键从扁平 appid 升级为 `kind:appid`（card/list/cover 三槽独立），各槽仅由同视图加载写入、读取按视图取槽，杜绝跨视图错位复用；card 槽横版条目为竖版链耗尽的会话级标记，读取时作横版替代直用。
④持久化缓存结构升级（swe_cover_url_v1 → swe_cover_url_v2）：value 改为 `{ ts, card?, list?, cover? }` 多槽结构；旧 v1 缓存自动迁移（竖版 URL → card 槽、横版 URL → list 槽）后清空旧键；载入时 30 天 TTL 陈旧驱逐（Steam 资产 hash 路径可能变更导致陈旧 404）；容量上限 500 条按 LRU(ts) 淘汰；写入 50ms 节流落盘，面板隐藏与清缓存时同步刷写。
⑤竖版缺失的横版替代 letterbox：card 视图 load 事件委托检测 naturalWidth > naturalHeight 的横图，追加 swe-img-wide 类（object-fit: contain + 渐变背景），横版替代图在 2:3 容器内完整显示不再裁切。
⑥fallback 链自愈与增强：card 链补 Cloudflare 竖版镜像（akamai 网络故障时竖版探测仍先于横版兜底）；good 与当前失败 src 相同则跳过直走链，实现陈旧缓存自愈；API 兜底（appdetails）添加 filters=basic，响应约 3KB（原约 15KB）且仍含 header_image。
⑦成功记录统一由事件委托承担：load 事件按视图槽位写入内存 + 持久化缓存（替代 per-img onload，避免重复绑定与视图混写）；错误事件仍走全局委托触发 fallback 链。
⑧单元测试：新增 test/test-cover-cache-1.4.5.js（VM 切片抽取式），57 项断言覆盖链方向化重排、v1→v2 迁移、TTL/LRU、分槽读写与跨视图隔离回归、横版标记直用、letterbox 分类、陈旧自愈与 API 兜底分槽记录。

v1.3.9 跨区送礼计算与最佳送礼推荐（参考 steam-gift-checker）：
①搜索详情页新增"跨区送礼计算"区块，位于多地区比价与史低分析之间，复用 `SGLVAppDetail.loadPrices` 缓存数据，不产生额外 API 请求。
②送礼计算逻辑参考 [steam-gift-checker](https://github.com/Ctory-Nily/steam-gift-checker) 的 15% 差价规则：获取赠送方和收礼方地区价格，按 CNY 等值换算价差百分比（等价于汇率换算法），`|差价| <= 15%` 可正常赠送（付赠送方价格），超出则需支付两地区较高价。
③手动计算器：提供赠送方/收礼方地区下拉选择（默认赠送方=本地区），下拉变化时自动重算，展示价格差异百分比、赠礼所需费用（¥）、赠送方/收礼方原币种价格、推荐购买方。
④最佳跨区送礼推荐：以本地区为收礼方，遍历所有地区找最省钱的赠送方，展示推荐组合、节省比例和赠礼成本；若本地区已是最低价则提示无需跨区赠送。
⑤新增 i18n 字符串 20 条（中英文双语），新增 CSS 样式 25 条（送礼计算器、状态徽章、最佳推荐卡片）。

v1.3.8 多地区比价表头修正 + 史低价折合 CNY 展示：
①多地区比价表头修正：表头第一列原误用 `dpUserRegion`（"本地区"）作为所有地区的列标题，实际应为"地区"列。新增 i18n 字符串 `dpRegionCol`（地区/Region）和 `dpCnyCol`（折合 CNY / CNY equiv.），修正表头为"地区 | 价格 | 折合 CNY"。用户所在地区的行仍通过 `dpUserRegion` 徽章标记。
②史低价折合 CNY 展示：原史低分析仅显示用户货币换算后的价格（如印度用户显示 ₹449 INR），货币符号混乱。改为同时展示两行——"史低价"显示原始币种价格（如 ₹17.99 INR），"折合 CNY"显示通过汇率换算的人民币等值（如 ¥17.99）。使用 `low.origPrice`/`low.origCur`（`convertHistoryCurrency` 保存的原始值）通过 `convertCurrency` 换算到 CNY，并在渲染前 `await loadExchangeRates()` 确保汇率就绪。
③新增 i18n 字符串：`dpRegionCol`/`dpCnyCol` 中英文双语支持。

v1.3.7 搜索详情页货币符号修复 + 标题栏排版优化：
①货币符号修复（3处）：
  - 骨架头部价格：`state.currency` 未及时更新（如从缓存恢复数据时货币检测延迟）导致回退到 ¥，新增从愿望单条目的 `formattedPrice` 字段通过 `matchCurrency` 提取正确货币符号的兜底逻辑。
  - 概览信息价格：`_loadDetailSection` 中硬编码 `¥${d.cnPrice.price}`，现改为 `getCurrencyById(d.cnPrice.currency).symbol`，根据 API 返回的货币代码（如 INR/CNY/USD）动态查找正确符号。
  - 史低价展示：`_loadHistLowSection` 中使用 `state.currency.symbol` 作为史低价格符号，但史低价的货币（`low.currency`）可能与用户当前货币不同，改为从 `low.currency` 查找符号。
②标题栏排版优化：将 Steam 商店入口链接从单独的 `.swe-sd-actions` 区块移至游戏名称同行右侧，新增 `.swe-sd-name-row` flex 容器（`justify-content: space-between`），名称 `flex:1` 自适应宽度，按钮 `flex-shrink:0` 不被压缩，移除不再使用的 `.swe-sd-actions` CSS 规则。

v1.3.6 修复设置页面清除缓存按钮图标显示异常：
`.swe-btn` 类缺少 SVG 图标尺寸约束规则（仅有 `.swe-btn-icon svg` 和 `.swe-btn-sm` 的规则），导致设置页面"清除缓存"按钮内的 trash 图标以 SVG 默认尺寸（巨大）渲染。新增 `.swe-btn svg { width: 14px; height: 14px; flex-shrink: 0; }` 规则，统一约束所有 `.swe-btn` 按钮内的 SVG 图标为 14×14px，同时修复批量移除按钮的同类问题。

v1.3.5 拼音字库补丁 + 搜索诊断增强：
①问题分析：sglv-pinyin.lib.js 的 @require 版本仅含 3893 字（非描述中的 6700+），缺失 90+ 个游戏名常用字（神话/自然/诗意/武侠/宝石等类别），如"曦→x""睿→r""麒→q""翡→f""瑾→j"等，导致含这些字的游戏名无法通过拼音首字母检索。
②运行时拼音补丁：新增 _PINYIN_SUPPLEMENT 补丁表（90+ 字符），在首次搜索前通过 _ensurePinyinSupplement() 将补丁字符注入 lib.table（因 lib.table 与内部 _TABLE 为同一引用，Object.assign 即可生效），兼容 @require 加载的任意版本，已存在字符不覆盖。
③搜索诊断增强：searchGames 新增搜索索引为空的警告日志（提示用户先加载愿望单数据），buildSearchIndex 已有索引条目数日志。
④同步更新 sglv-pinyin.lib.js 至 v1.1.0：在 _TABLE 末尾新增"游戏名常用字补充"区块，tableSize 从 3893 增至 3928。
⑤验证："雪落情书时"→xlqss、"曦光之城"→xgzc、"睿智之剑"→rzzj、"麒麟传说"→qlcs 等搜索均正确返回结果。

v1.3.4 修复游戏搜索无法获取数据的问题：
buildSearchIndex 函数在构建索引时仅将条目写入 _searchIndexByAppid Map，但遗漏了将 Map 中的条目转入 _searchIndex 数组的步骤，而 searchByPinyin 实际读取的是 _searchIndex 数组，导致搜索结果始终为空。新增 `_searchIndex.push(..._searchIndexByAppid.values())` 循环填补该缺口，与 steam-game-library-viewer 参考实现保持一致。

v1.3.3 游戏最后更新时间展示（参考 Steam-Wishlist-Lastupdate.js）：
①新增 @connect steamdb.info 声明，通过 GM_xmlhttpRequest 请求 SteamDB patchnotes 页面（https://steamdb.info/app/{appid}/patchnotes/），解析 #js-builds tr[data-date] 提取最新补丁时间戳，获取失败时静默失败不影响其他功能。
②缓存系统：GM 键 swe_update_cache_v1 存储所有游戏的更新信息（{ [appid]: { iso, fetchedAt } }），7 天 TTL（游戏更新频率低，减少对 SteamDB 的请求），_sweUpdatePending Map 防止同一 appid 重复请求，clearEnhancementCaches 集成缓存清理。
③列表视图集成：renderGameListItem 新增 .swe-update-slot 占位槽（与 priceHistSlotHtml 同模式），enrichUpdateInfoForVisible 异步填充——先同步用缓存数据快速填充命中项，再对未命中项以 2 并发 worker pool 后台获取，填充 .swe-update-badge 徽章（history 图标 + "YYYY-MM-DD (X天前)" 格式）。
④搜索下拉结果集成：搜索结果 subText 行增加缓存中的更新时间（仅用缓存，不触发后台请求，避免下拉延迟），格式为 "愿望单 · AppID xxx · 更新: YYYY-MM-DD (X天前)"。
⑤搜索详情页集成：_renderDetailSkeleton 新增第 4 个区块 swe-sd-update-section，_loadUpdateSection 异步获取更新时间（支持缓存命中和后台获取），获取成功时复用 swe-sd-histlow-card 样式展示，获取失败时隐藏整个区块（静默失败）。
⑥时间格式化：formatUpdateTime 支持 zh/en 双语相对时间（天前/月前/年前 vs d ago/mo ago/y ago），getCachedUpdateDisplay 同步获取缓存显示文本，getUpdateDisplay 异步获取（缓存优先→后台获取）。
⑦新增 I18N 字符串：lastUpdate/lastUpdateShort 中英文双语支持。

v1.3.2 SVG 图标精美化升级：
⓪插件 @icon 图标重设计：从旧版标签形状改为六边形爱心（游戏感六边形外框 35% 透明描边 + 内嵌白色实心爱心），融合 Steam 游戏属性与愿望单语义，16px 极小尺寸下仍可辨识。
①新增填充辅助常量 _F（实心填充 fill="currentColor" stroke="none"）和 _D（双色调淡填充 fill="currentColor" fill-opacity="0.22"），支持图标内元素级别的填充控制，不改变全局 _S 基础属性。
②核心功能图标改为实心填充：heart（愿望单核心）、star（收藏）、sparkles（AI点评）、zap（闪电/入手时机）使用 _F 实心填充，在小尺寸（13-15px）下视觉辨识度更高。
③双色调效果：fire（热门）和 barChart（柱状图）使用 _D 淡填充 + 描边双色调，barChart 三根柱子分别使用 0.22/0.4/0.6 递增透明度形成视觉层次。
④填充点缀：list（列表视图）用实心圆点替代 0.01px 微线段、tag（标签）的孔洞改为实心圆、gamepad（手柄）按钮改为实心圆点、target（目标）中心点实心填充。
⑤轮廓优化：grid 网格方块从 7x7 rx1.5 增大到 8x8 rx2、coverGrid 横版条高度从 4px 增至 5px、dashboard 仪表盘块增加 rx1.5 圆角、checkSquare/square 复选框圆角从 rx2 增至 rx3。
⑥细节增强：trash 删除图标新增内部两条竖线提升可辨识度、refresh 刷新图标改用更流畅的弧线路径、trophy 奖杯路径简化为更清晰的杯形、search 搜索图标比例优化（r8→r7 + 手柄角度调整）。
⑦全局 stroke-width 从 2 调整为 1.9，在 13-15px 小尺寸渲染时线条更精细清晰。
⑧版本号同步更新至 1.3.2（修正 v1.3.1 版本号未同步的问题）。

v1.3.1 标题栏布局优化：
①简化标题栏右侧操作按钮：从 6 个（加载/导出CSV/导出JSON/清除缓存/设置/关闭）精简为 4 个（加载/导出/设置/关闭），合并导出CSV和导出JSON为单个"导出"下拉菜单，点击展开显示"导出 JSON"和"导出 CSV"两个选项，visibility+opacity+transform 0.16s 过渡动画，点击外部自动关闭。
②清除缓存按钮从标题栏移至设置页面：设置页新增"数据管理"区块，含清除缓存提示和红色边框危险操作按钮，点击后执行原有的清除缓存逻辑（clearCacheDB + localStorage 清理 + 状态重置 + markSearchIndexDirty）。
③扩大搜索框宽度：max-width 从 280px 增至 360px，min-width 从 100px 增至 120px，为搜索输入提供更充裕的显示空间。
④新增 I18N 字符串：exportBtn/exportJsonOpt/exportCsvOpt/dataMgmtSection 中英文双语支持。

v1.3.0 通用游戏搜索（拼音/中文/英文匹配 + 多地区比价 + 史低折扣展示）：
①引入拼音字库 sglv-pinyin.lib.js（@require）和游戏详情库 sglv-app-detail.lib.js（@require），实现 4 级搜索匹配（原文名子串 > 去标点子串 > 拼音首字母 > 去标点拼音首字母），搜索索引从 state.items 愿望单数据构建，支持 markSearchIndexDirty 脏标记在数据变更时自动重建。
②页面顶部标题区域紧凑布局重构：在标题和操作按钮之间插入搜索输入框（flex 布局，最大宽度 280px），标题 flex 从 1 改为 0 1 auto 留出搜索空间，header overflow 从 hidden 改为 visible 允许下拉浮层溢出。
③搜索下拉浮层：150ms 防抖输入，结果列表带游戏缩略图（capsule_184x69）、名称高亮（mark 标签）、愿望单徽章、当前价格/折扣信息，键盘导航（↑↓ 选择/Enter 跳转/Esc 关闭），点击外部自动关闭，切换 tab 自动关闭，visibility+opacity+transform 0.16s 过渡动画。
④搜索详情视图：选择搜索结果后替换内容区域展示游戏详情，3 路并行加载——(1) SGLVAppDetail.loadDetail 获取 appdetails API 数据（封面/描述/开发商/发行商/发行日期/平台/价格/评测/Metacritic/类型标签/截图），(2) SGLVAppDetail.loadPrices 获取 9 地区比价（CN/US/TR/AR/RU/IN/BR/UA/KZ，含 CNY 换算排序、最低价高亮、币种校验），(3) getFullPriceHistory 获取史低分析（ITAD→CheapShark→AugmentedSteam 三级回退，判定已达史低/接近史低/高于史低三色徽章 + 距史低幅度），顶部返回按钮回到上一个 tab。
⑤安全加固：异步竞态保护（_sdDetailToken 递增令牌，快速连续点击不同搜索结果时丢弃旧请求），XSS 防护（所有用户/API 数据经 escHtml 转义），ESC 键冲突处理（搜索浮层打开时 ESC 先关浮层而非面板，搜索详情视图下 ESC 返回上一 tab），事件清理（closeSearchDetail 递增 token 使在途请求失效）。
⑥数据同步：clearCache/loadAllWishlist/缓存恢复/批量移除愿望单 4 处调用 markSearchIndexDirty() 确保索引与数据一致。

v1.2.0 史低价格查询与 AI 入手时机预测：
①升级价格历史获取逻辑：从仅获取史低数字（ITAD v01）升级为完整折扣历史（ITAD v02 API，含折扣记录、史低日期/商店/折扣率、发行日期），参考 steam-game-library-viewer-2.9.7 的 fetchHistoryPrices 逻辑，保留 CheapShark → AugmentedSteam 三级回退链。
②新增史低价格分析功能：分析页新增"史低价格分析"区块，一键扫描所有打折游戏，批量查询历史最低价，判断当前价格是否已达史低（绿）/接近史低≤110%（黄）/高于史低（红），展示 KPI 仪表、游戏列表（当前价/史低价/距史低幅度/历史最大折扣/史低日期/数据源）、折扣趋势迷你折线图。
③引入 AI 价格预测：基于历史价格和折扣趋势数据，调用 DeepSeek/OpenAI API 生成入手时机预测，输出总体分析、建议入手（紧急度 high/medium/low）、建议等待（预期降幅/下次打折推测）、史低突破预测（概率 high/medium/low）四个维度。
④新增 @connect api.augmentedsteam.com，新增 state.fullPhCache 完整价格历史缓存（6h TTL，与价格历史缓存同步清理），新增 5 个 SVG 图标（target/zap/brain/history/percent），新增 i18n 中英文文案。

v1.1.9 封面 URL 跨会话持久化缓存：
新增 GM 键 swe_cover_url_v1（容量 500 条 LRU 淘汰），init 阶段同步预热到内存 _sweCoverGood,getCardImgHtml/getListImgHtml/getCoverImgHtml 
初始 src 优先使用持久化最终 URL,onload/API 兜底命中时写回持久化（50ms 节流 + pagehide 刷写），彻底解决"特殊游戏经过多次降级之后才出现"的等待问题。

v1.1.8 异步并发与缓存预热优化：
①init 阶段同步预取 webapi_token（DOM 解析即得,避免每次重复扫描）+ 异步并发预取store 首页 token 兜底（与 buildPanel 并行）
②getAccessToken 复用 init 阶段预取 promise,避免重复请求 ③loadAllWishlist 中 SSR 类别名应用与主流程并发（fire-and-forget IIFE）,主流程不阻塞 
④类别获取改为 microtask 异步启动（Promise.resolve().then）保证主流程 1 次 event loop 内让出。

v1.1.7 
修复分析页非卡片处鼠标不可滚动（overflow-x:hidden 陷阱致 overflow-y 被计算为 auto 拦截滚轮）、概览页环形图穿过 KPI 卡片（z-index 4→20 + 背景不透明度 70%→92% + 内容栈 z-index:1）、滚动条 Firefox 兼容（scrollbar-width/color）+ overscroll-behavior:contain 防滚动穿透。

v1.1.6 
类别分布区块布局优化：左右栏比例从 1.4:1 改为 1:1 与上方分析行严格对齐，gap 统一 14px，右侧环形图从 124px 增至 140px 填充空间，
图例恢复双列适配更宽右栏，左侧卡片垂直居中对齐。v1.1.5 自定义类别名称持久化缓存（按 steamId 隔离 + FNV-1a 内容 hash，24h 软过期静默校验、7d 硬过期重取，hash 一致仅刷 ts，初始化阶段预热让打开面板即看到名称）。

v1.1.4 待上市游戏仪表优化：
全宽双栏展示，左侧保留 30/90/更远/未定 4 桶柱状图，右侧新增"即将上市 Top 5"（按发行日期升序，封面+名称+发行日期+倒计时徽章，热/温/冷三色+今天脉冲+TBA 灰）。

v1.1.3 修复：①自定义类别名称解析（SSR/React Query + GetWishlistCategories API 双层 response 包裹兼容 + display_name 字段）
②类别分布图表左右分栏对齐 + 宽度溢出修复（minmax(0,...) 网格列 + flex-start 顶部对齐）③section-title 标题溢出修复。

v1.1.0 愿望单增强：
①价格历史标记（ITAD→CheapShark→AugmentedSteam 回退链，史低/接近史低/远高于史低 绿黄红三色标记）②已拥有筛选（appuserdetails 检查拥有状态，GM 缓存）
③批量移除愿望单（批量管理/全选/确认面板/调用 wishlist remove API）