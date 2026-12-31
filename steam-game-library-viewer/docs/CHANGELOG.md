# Steam 游戏库展示 (steam-game-library-viewer) 历史更新日志

> 自 v2.11.44 起，主脚本元数据头仅保留当前版本注记，历史版本注记迁移至此文件以精简脚本体积。

## v2.62.1 —— 游戏橱窗默认时长排序 + 封面裁剪自适应

**用户可见变化**：
- **默认排序：时长 多→少**：`storage.getOwnedSort()`、`state.ownedSort`、`sortKey` 兜底统一改为 `playtimeDesc`；排序下拉把「时长 多→少」移到第一项；显式补 `case 'appidAsc'`，`default` 兜底时长降序。已保存过排序的用户不受影响。
- **游戏橱窗卡片视图封面改用横版 header + 460:215 容器**：原来横版封面框里放竖版 `posterImg`（`library_600x900`），`object-fit: cover` 硬裁上下，主体/文字被切。现在 `imgHtml` 改 `headerImg`，`gridCls` 增加 `sglv-owned-card-grid`，专属 CSS 把 `.sglv-card-img-wrap` 定为 `460 / 215`（header 原生比例，零裁切）。
- **比例自适应 contain**：`_sglvApplyCoverFit` + 全局 `load` 捕获委托——图片自然比例与展示框比例差 > 1.3 倍时（竖版框回落横图 / 横版框拿到竖图）给 img 加 `.sglv-cover-fit-contain`，CSS 走 `object-fit: contain` + 渐变底留白，画面完整；书架书脊（`.sglv-sc-spine/.sglv-sc-shelf`）排除不参与。
- 覆盖范围：游戏橱窗卡片 / 个人展柜竖版·横版·选择器（都渲染在 `.sglv-panel` 内）。

**实现要点**：
- 测试：新增 `test-scripts/test/sglv-owned-sort-cover.test.js`（默认排序三处兜底 / 下拉首位 / headerImg / 460:215 容器 / 比例自适应运行时 5 组用例 + 5 项变异自检），接入 `verify-all-ptw.sh`。

## v2.62.0 —— 个人展柜：默认横版 + 徽章/成就可获取性修复

**用户可见变化**：
- **默认横版视图**：`_SC_VIEW_ORDER = ['wide','poster','shelf']`，`_getShowcaseView` / `_saveShowcaseConfig` 的兜底从 `poster` 改为 `wide`；已保存过视图偏好的用户不受影响。
- **徽章**：`_getShowcaseBadges` 优先走 `SGLV_API.fetchUserBadges`（SGIS 完整链路：GM 持久缓存 + 图标挂载 + 游戏名），再回退 `SGIS.profile.userBadges` / `SGIS.userBadges` / GetBadges 直连；`_mergeBadgeData` 保留已挂载的 `iconUrl`。
- **成就**：空态增加「立即同步」按钮（`_syncShowcaseAchievements` → `ACH_REAL.run` 带进度、toast 结果、完成后强制刷新展柜）；在 community 域打开展柜时自动补一轮同步（`_showcaseAutoKickAch`，仅 120 款上限同成就面板）。
- **缓存**：新 `_showcaseCacheIncomplete` 把「徽章为空 / 成就为空」视作不完整，`_swrReadShowcaseCache` 判 stale；`prepareShowcaseTabData(parent, { force })` 支持强制刷新。

**分析结论（原先为何看起来「获取不到」）**：
1. 徽章：展柜只读内存 `SGIS.profile.userBadges`，它不是启动即加载的；没先打开个人信息面板时拿到 null，再回退直连需要 API Key，失败被 `.catch(() => [])` 静默吞掉 → 看起来永远没有徽章。
2. 成就：`ACH_REAL.summary()/deep()` 只读本地 IndexedDB 缓存；缓存只有「成就分析面板」在 community 域自动/手动同步后才写入。展柜本身不触发同步、也没有入口提示。
3. 空数据被写入 30 分钟新鲜缓存：同步完/个人信息加载完后再回展柜，`prepareShowcaseTabData` 直接早退，30 分钟内一直显示「暂无解锁的成就 / 同步成就后自动生成画像标签」。

**实现要点**：
- 测试：新增 `test-scripts/test/sglv-showcase-social.test.js`（缓存完整性 / force 刷新 / 自动同步限域 / 手动同步链路 / SGIS 徽章链路守卫 + 5 项变异自检），接入 `verify-all-ptw.sh`；`sglv-showcase-views.test.js` 的默认视图断言同步为 `wide`。

## v2.61.2 —— 游玩数据 Top 20 名次徽章可读性修复

**用户可见变化**：
- **第 4~20 名的名次数字能看清了**：之前徽章样式是「深底 `rgba(13,20,34,0.92)` + 深字 `#0b1220`」，非前三名数字几乎看不见（截图中只剩空徽章）；前三名因金/银/铜亮底才勉强可见。现在非前三名改为深底浅字 `#dbe4f0` + 更亮边框，前三名保持深字 `#0b1220`。

**实现要点**：
- 根因：PTW Tab 库 Top20 私有样式 `.sglv-pt-top-rank` 把文字和背景都设成深色，只有 `.r1/.r2/.r3` 覆写了浅色背景，没给默认态配浅色文字。
- 主脚本 `CSS_PLAYDATA` 新增更高特异性 `.sglv-pt-top-item .sglv-pt-top-rank { color:#dbe4f0; ... }` 与 `.r1/.r2/.r3` 显式深字规则（特异性 0,2,0 / 0,3,0，稳压远端库 3.4.1 的 0,1,0，无需等远端库重发）；本地真源 `libs/sglv-libs-ptw-tabs.lib.js` 同步修正默认配色。
- 测试：新增 `test-scripts/test/sglv-pt-top-rank.test.js`（主脚本覆盖 / 本地真源守卫 + 3 项变异自检），接入 `test-scripts/verify-all-ptw.sh`。

## v2.61.1 —— 经验行文案精简

**用户可见变化**：
- 进度条下方文案由「本级经验 482 / 1,200 XP · 还差 718 XP 升到 Lv.114」精简为「本级 482 / 1,200 XP · 还差 718 XP」：目标等级已由卡片头部 `Lv.113 → Lv.114` 表达，行内不再重复；鼠标悬停仍显示完整说明（本级已获得 / 升级共需）。

**实现要点**：
- `_renderProfileXp` 元信息行去掉「经验」后缀与「升到 Lv.N+1」；`title` 悬停说明保留。
- `test-scripts/test/sglv-profile-xp.test.js` 文案守卫同步改为精简结构，并新增「冗长版 / 去掉本级前缀」两项变异自检（共 6 项）。

## v2.61.0 —— 加载态动画升级（Steam 启动风格 + 个人信息真实进度）

**用户可见变化**：
- **加载页不再静止像卡死**：原先「圆角方块 + 时钟图标 + 一行文字」的静态加载态，改为 Steam 启动风格动画 —— 双层旋转光环（一快一慢反向）、中央图标呼吸缩放、向外扩散的涟漪、底部游走进度条，以及文案末尾逐个跳动的省略号。
- **个人信息面板加载有真实进度**：每完成一项数据请求（玩家摘要 / 等级 / 好友数 / 徽章 / 最近游玩 / 愿望单）就在副标题更新「已完成 X / 6 项数据」。
- **全 SGIS 标签页共享**：卡牌、成就、动态、勋章、好友、评测等 14 处 `renderLoading` 调用一并升级；颜色走 `--sglv-accent*` 变量，随典雅紫 / 经典蓝主题切换。

**实现要点**：
- `renderLoading(text, tab)` 重构：清理文案尾部省略号后拼动态三点，输出 `.sgis-steam-loading` 结构化加载态；返回 `{ update({ text, sub }) }` 句柄（带节点已移除的防呆判断，兼容旧调用方忽略返回值）。
- `CSS_LOAD` 新增 `.sgis-steam-loader*` / `.sgis-steam-loading-*` 样式与 `@keyframes sgis-steam-spin / ripple / breathe / bob / dot / slide`。
- `renderProfile` 把 6 个并发请求收进 `profileTasks`，每项 `then(计数, 计数)`（成功/失败都计数），`loadingView.update({ sub })` 实时显示完成项数。
- 测试：新增 `test-scripts/test/sglv-steam-loading.test.js`（CSS 动画 / renderLoading 运行时输出 / renderProfile 接线守卫 + 5 项变异自检），接入 `test-scripts/verify-all-ptw.sh`。

## v2.60.2 —— 个人信息面板经验值显示修复（等级进度 / 本级经验语义）

**用户可见变化**：
- **进度条与「还差」算对了**：以 Lv.11 / 累计 1,320 XP 为例，Steam 实际是「本级 120 / 200 XP、还差 80 XP、进度 60%」；此前错误显示为 `120 / 80 XP · 还差 0 XP`、进度 100%。现在显示 60%，还差 80 XP。
- **文案看明白了**：进度条下方由 `120 / 80 XP · 还差 0 XP` 改为 `本级经验 120 / 200 XP · 还差 80 XP 升到 Lv.12`，悬停显示完整说明；累计经验 1,320 XP 仍保留在卡片底部。

**实现要点**：
- 根因：`GetBadges` 的 `player_xp_needed_to_level_up` 语义是「升到下一级还差多少经验（剩余量）」，旧代码把它当成了「本级总需求（分母）」；同时旧的 `xpRequiredToReachLevel` 把 100 XP 档位少算了一级（Lv.11 算成 1,000 而非官方 1,200），导致 `safe*` 回退分支把本级经验钳到分母上限 → 进度 100% / 还差 0。
- 修正：`xpRequiredToReachLevel(L) = Σ_{k=0}^{L-1} 100 × (floor(k/10) + 1)`（对齐 `player_xp_needed_current_level`：Lv.10 = 1,000 / Lv.11 = 1,200 / Lv.12 = 1,400 / Lv.100 = 55,000）；`_prepareProfileData` 用 `xpDelta = (totalXp + apiLevelUpXp) - apiCurLevelXp` 推导本级跨度、`currentIntoLevel = totalXp - apiCurLevelXp`、`xpToNext = xpDelta - currentIntoLevel`，API 缺失时回退公式表；`isBadgeDataBetterThanCache` 的等级阈值同步复用同一函数。
- 文案：`_renderProfileXp` 元信息行改为「本级经验 X / Y XP · 还差 Z XP 升到 Lv.N+1」，并加 `title` 说明。
- 测试：新增 `test-scripts/test/sglv-profile-xp.test.js`（公式表 / API 语义 / 兜底 / 文案守卫 + 变异自检），接入 `test-scripts/verify-all-ptw.sh`。

## v2.60.1 —— 窄屏页头：全局搜索默认折叠为图标，顶部标签菜单完整显示

**用户可见变化**：
- **窄屏（≤900px）全局搜索默认折叠成放大镜图标**：不再占着标签栏的横向空间；点图标即展开为输入框并自动聚焦，输入后照常弹出搜索结果下拉。清空后失焦 / 点击外部 / Esc / 跳转游戏 / 关闭面板都会自动收起回图标；有文字时失焦保持展开（只收起下拉），方便继续修改。
- **顶部 7 个标签独占第二行、文字完整显示**：窄屏页头改为两行（第一行：品牌图标 + 折叠搜索 + 6 个操作按钮；第二行：游戏橱窗 / 个人展柜 / 统计仪表 / 入库趋势 / 游玩数据 / 云存档 / 愿望单）；屏幕更窄（如 480px）时标签行可横向滑动，不再被挤成只剩图标。
- **下拉结果不溢出**：展开后的结果浮层改为相对页头右下角绝对定位，宽度 `min(360px, calc(100vw - 20px))`，窄屏不会被裁切。
- **宽屏不受影响**：>900px 仍是原单行页头 + 常驻搜索框。

**实现要点**：
- 结构：`initUI()` 中 `#sglv-global-search` 从 `.sglv-tab-bar` 内移出，成为 `.sglv-header` 直接子元素（位于 tab-bar 与 header-actions 之间），内部 icon/input/clear/pop 结构不变。
- 样式：`CSS_HEADER` 末尾新增 `@media (max-width: 900px)` 窄屏页头规则（header `flex-wrap: wrap` + `position: relative`；搜索折叠 30px 图标 + `margin-left: auto`；input/clear 默认 `display:none`，`.is-expanded` 恢复；tab-bar `order:4; flex:1 0 100%; overflow-x:auto`；tab `flex:1 0 auto`；pop 相对 header 定位）与 `@media (max-width: 480px)` 紧凑档（按钮 26px、标签 11px）。
- 交互：新增 `SGLV_NARROW_HEADER_MQ = '(max-width: 900px)'`、`_gsIsNarrow()`、`_gsExpandSearch()`、`_gsCollapseIfEmpty()`；`bindGlobalSearchEvents()` 增加 wrapper 点击展开、focus 展开、blur 延迟判断是否仍在搜索框内再收起、外部 mousedown 收起、Escape 清空后收起；`_gsJumpToGame()` 与 `closePanel()` 清空 `is-expanded` / `has-text`。
- 测试：新增 `test-scripts/test/sglv-narrow-header.test.js`（7 项：结构/断点一致/折叠与收起接线守卫 + 6 项变异自检），接入 `test-scripts/verify-all-ptw.sh`；`sglv-owned-tags.test.js` 版本断言随 2.60.1 更新。
- 真机验证（sctl，Chrome 760 / 480 / 900 / 1280 四档）：760px 下 header 81px 两行、搜索折叠 32×32、7 个标签 span 完整（48/36px）无溢出；点击展开 256px 并聚焦、下拉 12 条结果浮层右对齐落在视口内；480px 标签行可横向滚动；1280px 恢复单行 + 216px 常驻搜索；tab 切换与核心标签筛选正常。

## v2.60.0 —— 游戏橱窗新增「核心标签」筛选（12 个精选标签，单行不拥挤）

**用户可见变化**：
- **游戏橱窗（游戏库存页）新增核心标签筛选条**：只挑 12 个核心标签 —— 动作 / 冒险 / 角色扮演 / 策略 / 模拟 / 独立 / 休闲 / 恐怖 / 射击 / 多人 / 肉鸽 / 像素；数据来自 Steam 公开商店接口的社区标签（零 Key、不抓第三方站），不是手填分类。
- **适配现有界面、不拥挤**：筛选条放在工具栏与列表之间，单行横向滚动；每个标签右侧带当前库内命中数（基于 KPI 过滤 + 搜索后的基础列表）；窄屏自动隐藏标题。不铺开 400+ 社区标签，也不另开侧栏或弹窗。
- **多选组合**：点击标签即筛选（可多选）；选 ≥2 个时才显示「任一 / 同时」小切换，选 0/1 个时不占位置；「全部」一键清空。与顶部 KPI 卡（已玩/未玩/共享/进包/卡牌/DLC）、搜索、排序、卡片/封面/列表视图、分页叠加生效。
- **渐进加载**：先读本地缓存立即显示；仅对缺失的 appid 后台分批补全（200/批、2 并发），期间不影响浏览；全部批次失败时筛选条右侧显示「重试」，5 分钟退避避免每次进页重复请求。

**实现要点**：
- 主脚本：`OWNED_CORE_TAGS` 固定 12 项（Steam 标签 ID + 中/英名称，已用 `GetLocalizedNameForTags` 核对：19 动作 / 21 冒险 / 122 角色扮演 / 9 策略 / 599 模拟 / 492 独立 / 597 休闲 / 1667 恐怖 / 1774 射击 / 3859 多人 / 1716 类 Rogue / 3964 像素图形）。
- 数据层：`ensureOwnedTags()` 走 `IStoreBrowseService/GetItems/v1`（`data_request.include_tag_count = 20`），200/批、2 并发；缓存 `sglv_owned_tags_cache` → IDB `owned_tags_cache`（`bigCacheGet/bigCacheSet`，与 app_types 同口径），只补 `ownedTagMap` 缺失的 appid；接口成功但未返回的 appid 记 `null`（已查过无标签），批次失败不写空结果并设 5 分钟 `retryAfter`。
- 纯逻辑：`ownedTagsParseStoreItems` / `ownedTagsCoreOf` / `ownedTagsMatches`（空选=全部、`any` 任一、`all` 同时；非核心标签 ID 忽略）/ `ownedTagsCounts`（12 项零命中保留）/ `ownedTagBarHtml`（只在有数据时启用 chip、多选≥2 才出模式切换、加载/失败态）。
- 接线：`state.ownedTagIds` / `state.ownedTagMatchMode`；`renderOwnedTab` 挂载 `#sglv-owned-tagbar` 并委托点击（chip / 模式 / 重试）；`prepareOwnedTabData` 触发 `ensureOwnedTags()`；`renderGamesList` 渲染筛选条并按标签过滤（保留横向滚动位置）。
- 样式：`CSS_LIST_FIX` 新增 `#sglv-owned-tagbar` / `.sglv-owned-tagchip*` / `.sglv-owned-tagmode*`，单行 `overflow:hidden` + chips `overflow-x:auto` + chip `flex-shrink:0`，窄屏隐藏标题。
- 测试：新增 `test-scripts/test/sglv-owned-tags.test.js`（49 项：纯逻辑 + 接线/拥挤约束守卫 + 7 项变异自检），已接入 `test-scripts/verify-all-ptw.sh`。
- 门禁：`verify-main-scope.js` 0 越界 0 TDZ、`verify-no-const-assign.js` 0 违规；`verify-remote-deps.js` 遗留头部 `ptw-tabs 3.4.1` 与清单 `3.4.0` 不一致（v2.59.1 已存在、与本版无关）。

## v2.59.1 —— 年度 Tab 修复：空成就态/布局、默认年份、入库名称与第三方标记避让（PTW Tab 库 3.4.1）

**用户可见变化**：
- **没同步成就时不再散架**：年度页在本地还没有 Steam 成就数据时，不再显示大号金色「—」和被挤成窄条的两列 —— 改为中性占位 HERO + 引导卡（「年度成就尚未同步」+「去『成就』页同步」按钮，直接切到成就 Tab），官方年度回顾 / 年度入库照常显示；顶部文案从「已同步 0 款游戏成就」改为「尚未同步成就数据」。
- **默认年份落到最新有数据的年份**：没手动选过年份时，首屏不再停在今年（今年无解锁记录时一片空），自动选中最近有数据（成就或官方回顾）的那一年。
- **年度入库 / 年度活跃游戏不再显示 `App 1054490`**：名称源改用全量已拥有游戏（含家庭共享，宿主 `rawOwnedGames` 并入）；成就 `deep()` 的名称映射同样以全量游戏库打底。
- **「年度入库」等列表不再被家庭库分析脚本贴「家庭共享 / 跳过 N 包」徽标**：PTW 浮窗根节点 `.sglv-ptw-overlay` 补上 `data-sglv-plugin-ui` 标记（与主面板 / SGIS / 取色器同一约定），第三方脚本据此整棵跳过。

**实现要点**：
- `libs/sglv-libs-ptw-tabs.lib.js` 3.4.0 → **3.4.1**：yearly Tab
  - `getGames()` 合并 `H.rawOwnedGames()`；`softRequires` 7 → 8 项（+`rawOwnedGames`）
  - `render()`：`view.yearlyYear` 未设置时回退到最新有数据年；HERO 空态 `.is-empty` / `.na`；空成就引导卡 `[data-yr-goto="achievements"]`（走 `ctx.goTo`）；列装配改动态 —— 两列都有卡才用双列，仅一侧有卡用 `.sglv-ptw-yr-grid.one` 单列，全空不摆 grid
  - CSS 新增 `.sglv-ptw-yr-grid.one` / `.sglv-ptw-yr-hero.is-empty` / `.sglv-ptw-yr-hero-big.na b` / `.sglv-ptw-yr-guide*`
- 主脚本：`markPtwPluginUi()` 在两处 `PTW.open` 后给 `.sglv-ptw-overlay` 打 `data-sglv-plugin-ui="1"`；`ACH_REAL.deep()` 名称表以全量 `state.ownedGames` 打底（`typeof state` 守卫，离线沙箱可用）。
- 测试：`test-ptw-yearly-algo.js` 47 → 54 项（+7 项静态守卫）；`verify-ptw-deps.js` 软依赖 8 项通过；`smoke-ptw-runtime.js` 21 项通过。
- 远程依赖：远程已发布 3.4.0（头部钉 3.4.0）；本地真源已升 3.4.1 待发布。发布顺序：① 发 lib/8430/3.4.1 → ② 等该路径 HEAD 连续 3 次 200 → ③ 头部与清单改 3.4.1 并 bump 重发主脚本。

## v2.59.0 —— 新增「年度」Tab：按年回顾（PTW Tab 库 3.4.0）

**用户可见变化**：
- **游戏数据浮窗新增「年度」页签**（分析组 order 22，标签「年度」）：年份条 2022→当前年连续显示（无数据年份也保留），默认最新有数据年。
- **年度成就**：黑金 HERO「N 款全成就」+ 同比；KPI（解锁成就 / 稀有成就 / 全成就 / 年度入库 / 年度时长）；**全成就代表作**宽卡（封面淡出 + 达成日期 + 最稀有成就 % 全球解锁）；**每月节奏**柱状图（解锁成就/全成就/游玩时长三态 + 均值线 + 峰值高亮）；**年度解锁日历**热力；**我的年度偏好**雷达（按当年解锁成就稀有度：神话/传说/稀有/少见/常见）；**年度活跃游戏**；**年度入库**；**历年回顾表**（点行切年）。
- **P3 官方年度回顾**：工具栏「抓取年度回顾」（同源 store 页读取 SSR，需登录；非 store 页走 GM 尽力而为）或「导入 JSON」（steam-replay-dashboard 导出 `steam-replay-export@1`）；补齐年度总时长、每月时长、玩过/首次游玩、平台分布，并在年表显示时长列。
- **口径诚实**：只统计已同步成就；顶部标「已同步 X 款游戏成就 / Y 款私密」；无数据写「—」。

**实现要点**：
- 主脚本：`ACH_PARSE.achYearSummary(rows,nameOf,nowMs)` 纯函数（unlockAt 归年、稀有阈值 `ACH_RARE_PCT`、completedAt 全成就、脏时间剔除、tiers/monthly/calendarDays/topGames/perfectGames），`analyze()` 产出 `deep().yearly` 与 `rarePct`（不新增 host 成员）。
- 主脚本：`PTW_HOST.getReplayYear(year)` = `sglvPtwReplayYear`（解析 `valve-ssr-data` → YIR/Get，归一化时长/月份/游戏/平台/标签）；`verify-ptw-contract.js --update` 更新契约快照（122→123，新增 getReplayYear）。
- `libs/sglv-libs-ptw-tabs.lib.js` 3.3.0 → **3.4.0**：新增 `sglv-ptw-tab-yearly.lib.js` IIFE（key `yearly`，group analysis，order 22；`requires` 4 项 + `softRequires` 7 项；CSS 前缀 `.sglv-ptw-yr-*`；纯算法导出 `__SGLV_PTW_YEARLY_ALGO__`）。
- 测试：新增 `test-ptw-yearly-algo.js`（47 项：achYearSummary 年度口径/脏时间/全成就/雷达/热力/归一化/入库聚合）；`verify-ptw-deps.js` 补录 `tab-yearly`（叶子级校验通过）；`smoke-ptw-runtime.js` 更新 10 Tab / 21 项（含 yearly mount + CSS 检查 + achReal 桩）；`gen-ptw-preview.js` Tab 清单补 yearly；`verify-all-ptw.sh` 接入新单测。
- 远程依赖：头部仍暂钉 Tab 库 3.1.2，`remote-deps.config.json` pinNote 更新为 3.4.0；发布顺序：主脚本 2.59.0 → 发 lib/8430/3.4.0 → 头部改 3.4.0。

## v2.54.2 —— 成就页 KPI 不再被压缩 + 成就详情浮窗重设计

**用户可见变化**：
- **成就 Tab 的 KPI 卡不再被挤成一条竖线**：原来浮窗只有 900px 宽，减去 240px 侧边栏后主区只剩 ~660px，
  7 张卡（环形 + 6 卡）被压到每张约 77px，副标题「真实成就已入库」「已剔除 archived」必然被省略号吃掉。
  现在成就 Tab 默认窗口加宽到 1180px，且 6 张卡改为**按容器宽度自适应列数**（窄窗口自动降到 4/3 列，
  每张卡始终 ≥116px），副标题允许两行显示。
- **成就详情浮窗的图标不再糊满整行**：此前成就图标 `<img>` **全项目没有任何 CSS 尺寸约束**，
  落进 8px 的 grid 轨道后按 Steam 原图（常见 256~512px）渲染并向右溢出，把名称和描述整段盖住。
  现在图标固定 44×44（列表行 36×36），未解锁优先用 Steam 灰图 `iconGray`、缺失则灰度降亮。
- **详情行信息层级重排**：名称 / 状态·日期 / 描述三行分离（描述最多两行），右侧补稀有度档位标签
  （神话 / 传说 / 稀有 / 少见 / 常见，与左侧色条同色），浮窗加宽到 760px。
- **「刷新本款」按钮与「隐藏」标签有样式了**（此前零 CSS，是浏览器默认灰按钮 / 无样式文字）。
- **详情浮窗头部的游戏胶囊图不再留破图**：浮窗此前没绑封面降级委托，404 时就是一张破图；现在走 CDN 链 + header.jpg 兜底。

**实现要点**：
- 窗口宽度：框架库（@require lib/8427 3.0.0）里 `TAB_SIZE_PROFILES.achievements = 900`，改库要
  「改库 → 发布 → 再改头部」三步才生效，因此**在主脚本侧覆盖**：框架每次切 Tab 都会重写
  `box.style.width`（且 `setView` 传了 `notify:false`，`subscribe` 收不到），所以在成就 Tab 的 `mount` 里
  对窗口元素挂 `MutationObserver`（`_achEnsureWideWindow`）—— 只在「当前激活的是成就 Tab」且
  「宽度是框架写下的 `min(Npx, 94vw)` 形态」时接管，用户手动拖拽记忆的 `NNNpx` 一律尊重。
- KPI 行 `.sglv-ach-kpi-row-6` 从 `repeat(6, minmax(0,1fr))` 改为 `repeat(auto-fit, minmax(116px, 1fr))`；
  副标题用更具体的作用域覆盖全局 `.sglv-playtime-kpi-sub { nowrap + ellipsis !important }`。
- `.sglv-ach-ico` / `.sglv-ach-mrow-ico` 补齐尺寸约束；`.sglv-ach-row` 第一列从 8px 改为 36px 图标槽；
  `_achAchIconHtml` 的 `onerror` 从 `this.remove()` 改为 `visibility:hidden` —— 节点被摘掉后
  文本会顶替进图标轨道，标题被挤成竖线。
- 全部改动落在主脚本，未动 `libs/`（远程依赖一致性保持 0 漂移）。

**验证**：
- `test-scripts/verify-all-ptw.sh` 各项逐条执行全绿（作用域 0 越界 / 0 TDZ / CSS 块无代码 /
  内联同步 / 远程依赖 10 通过 1 已知告警 / 全部运行时与算法单测）。
- 抽取真实 CSS + 复刻 DOM 用无头 Edge 渲染目视确认：1180px 下 6 卡一行且副标题完整；
  900px 下自动降为 4+2 两行仍不截断；详情行图标 44px、描述两行、稀有度标签与按钮样式正常。

## v2.54.1 —— 游戏勋章分区支持展开/折叠 + 分批渲染

**用户可见变化**：
- **「游戏勋章」标题可以点开 / 收起（默认收起）**：231 行徽章一次性塞进 DOM 会明显卡一下，
  现在折叠态下不渲染任何行；点开才按 40 枚一批渲染，底部「加载更多（还有 N 枚）」继续追加。
- 折叠状态记在本地（`sgis_badge_game_fold`），下次打开保持上次的展开 / 收起。
- 社区勋章 / 节日活动数量少，保持平铺不变。

**实现要点**：
- 新增 `_renderUserBadgeFoldSection()`：分区头改成 `<button class="sgis-section-title sgis-badge-fold">`，
  body 初始 `hidden` 且为空；`aria-expanded` + 箭头旋转 90° 表示展开。
- 接线放在 `setBody()` 之后：首次展开才 `insertAdjacentHTML('beforeend', …)` 追加 `CHUNK = 40` 行；
  追加时用**最新的** `SGIS.userBadgeMarkets` —— 市场数据可能在折叠期间才到，否则卡牌图不生效。
- 不用 `<details>`：需要「首次展开才渲染」，而不是仅显示 / 隐藏。
- CSS 放主脚本（`.sgis-badge-fold` / `.sgis-badge-fold-arrow` / `.sgis-badge-more`），不动远程 core 库；
  按钮只清 top/left/right 边框，保留 `.sgis-section-title` 的下划线。

**验证**：
- `bash test-scripts/verify-all-ptw.sh` 全绿（作用域守卫 0 越界 / 0 TDZ）。
- **诚实边界**：真实浏览器里的展开 / 加载更多交互尚未目视确认 —— 需要把 2.54.1 装进 ScriptCat 后看。

## v2.54.0 —— 勋章页改平铺（去掉二级折叠）+ 活动/社区徽章出图真正打通

**用户可见变化**：
- **勋章页不再有二级折叠**：原来是「游戏名分组头 → 点开才看到徽章行」，想看一个徽章要点两次，默认还只展开前 5 个游戏。
  现在三个分类直接把徽章行全部铺出来（图标 + 等级/XP/稀有度/完成时间/价值分 + 跳转），一屏能扫完。
- **排序把有价值的顶上来**：分类内按 价值分 → 等级 → XP 降序（没有市场价值分的排后面）。
- **节日活动挪到最后**：它数量少、也没有市场价值分，不该挡在游戏勋章前面。
- **活动 / 社区徽章真正出图了**：v2.53.1 只修了「徽章页分页 + badgeid 索引」，但个人信息面板的勋章页
  **根本没接图标抓取链路** —— `fetchUserBadges` 只调 `enrichBadgesWithGameNames`，图标只喂给了橱窗 `_getShowcaseBadges`，
  所以面板里活动/社区徽章依旧只有占位图（v2.53.1 实测截图确认）。本次用 `attachUserBadgeIcons()` 把图标挂到 `SGIS.userBadges`。
- **活动徽章不再挂坏图**：活动 appid 在商店没有页面，`capsule_184x69.jpg` 必然 404；
  现在活动徽章只认徽章页图标，拿不到就退回 SVG 占位。
- 活动徽章行名不再重复「徽章」后缀（`Steam 活动 #4844660 徽章` → `Steam 活动 #4844660`）。

**实现要点**：
- 删掉 `_renderUserBadgeGroup` / `_renderUserBadgeEventSection` / `_renderUserBadgeGameSection` /
  `_renderUserBadgeCommunitySection` 与整套折叠状态（`sgis_badge_group_collapse` + `[data-toggle]` 绑定）；
  新增 `_renderUserBadgeFlatSection()` + `_sortUserBadgeRows()`。
  **不复用** `.sgis-badge-group`：它展开后是 `max-height:1200px; overflow-y:auto`，231 行会变成面板里再套一层滚动条。
- `attachUserBadgeIcons(badgeData, steamId)` 挂在 `fetchUserBadges` 的**全部**返回路径上；
  游戏徽章按 `{appid}|{foil}` 命中、活动/社区按 `id:{badgeid}` 命中。
- **`SGLV_API.fetchBadgeIcons` 必须在 `_fetchBadgeIcons` 自己的作用域里导出**：
  SGIS 闭包直接引用 `_fetchBadgeIcons` 属于跨闭包引用，真实浏览器必然 `ReferenceError`
  （`verify-main-scope.js` 当场抓到这处越界 —— 初版就栽在这里，门禁救了一次）。
- 图标缓存键升 `showcase_badge_icons_v2`：旧缓存没有 `id:*` 键，不换键的话升级后 1 小时内仍命中旧缓存、活动徽章继续没图。

**验证**：
- `bash test-scripts/verify-all-ptw.sh` 全绿（作用域守卫 0 越界 / 0 TDZ）。
- 真实浏览器（登录态）复算徽章页抓取：9 页 / 1264 行 → `{appid}|{foil}` 424 条 + `id:{badgeid}` **18 条**，
  正好对上面板里 18 枚 appid=0 的社区/活动勋章。
- **诚实边界**：面板内的最终渲染（平铺 + 出图）尚未在真实浏览器里目视确认 —— 需要把 2.54.0 装进 ScriptCat 后看效果。

## v2.53.1 —— 勋章页去掉「等级分布」+ 活动/社区徽章图标修复

**用户可见变化**：
- **勋章页顶部不再有「等级分布」柱状图**：那排 Lv.1–Lv.5 的计数既不能点、也不参与任何计算，只占首屏高度，整块移除。
- **徽章页图标抓取修好（但面板还没接上，见 v2.54.0）**：此前只有「游戏徽章」能拿到图标。
  根因是图标抓取只读徽章页**第 1 页**（150 枚/页），且只认 `/gamecards/{appid}` 链接 ——
  活动 / 社区徽章在第 8 页、链接是 `/badges/{badgeid}`，两处都漏。
  ⚠️ 本版只修好了**抓取层**；个人信息面板的勋章页当时根本没调这条链路，所以面板里活动/社区徽章**依旧没图**，
  真正的打通在 v2.54.0。
- **游戏徽章图标也更准**：拿不到卡牌图时不再退化成 184×69 的商店横幅，改用徽章页上的官方徽章图标。

**实现要点**：
- `_fetchBadgeIcons()` 按分页链接把整本徽章页抓完（上限 12 页 / 并发 3），新增 `id:{badgeid}` 索引；
  badgeid 从 `/badges/{badgeid}` 链接或行 id `badge_badge_{id}` 解析，游戏徽章仍按 `{appid}|{foil}` 索引。
- `_mergeBadgeData()` 图标解析顺序：appid（foil 优先）→ badgeid → 无；
  **删掉** `.../items/{appid}/icon_64x64.png` 这条猜测地址（实测 404，活动徽章图标是带 hash 的地址）。
- `_getUserBadgeIcon()` 增加 `b.iconUrl`（徽章页官方图标）兜底，排在卡牌图之后、商店横幅之前。
- `_renderUserBadgeRow()` 不再拿 `b.appid > 0` 当出图条件 —— 只要解析到图标就渲染 `<img>`；
  加载失败改走**委托 error 监听**（内联 `onerror` 会被 Steam 的 CSP 拦掉，坏图会直接摊在列表里）。
- 徽章图标是方图，42×56 的容器用 `object-fit: contain`（内联样式）；卡牌图回填时再改回 `cover`。
- 删除 `getBadgeLevelDistribution()` 与 `.sgis-badge-hero-level*` 全套 CSS（含蓝色主题覆盖那一条）。

**验证**：
- `bash test-scripts/verify-all-ptw.sh` 全绿。
- 真实浏览器（登录态）在 `steamcommunity.com/id/{id}/badges/` 上复算新抓取逻辑：9 页 / 1264 行 →
  `{appid}|{foil}` 424 条 + `id:{badgeid}` **18 条**（正好对上面板里 18 枚 appid=0 的社区/活动勋章），
  样例 `id:13 → .../badges/13_gamecollector/2000_80.png`、`id:71 → .../71_steamawardnominations/level_04.png`。

## v2.53.0 —— 概览外链扩 ProtonDB/HLTB + DLC 拥有态 + 比价表排序/节省额/手动刷新

**用户可见变化**：
- **概览页新增两枚外链 chip**：`ProtonDB`（Linux / Steam Deck 兼容性）、`HLTB`（通关时长）。
  HLTB 只能按游戏名检索，游戏名未就绪时该 chip 自动隐藏，不会生成空查询链接。
- **DLC 列表接入拥有态**：已拥有的 DLC 打 `已拥有` 徽章、透明度 0.72、排到未拥有之后；
  小节标题右侧显示 `已拥有 n / m`。拥有态未知（未登录 / dynamicstore 未就绪）时显示
  「登录后显示已拥有」——**不猜、不显示否定态**。
- **DLC 超过 6 条默认折叠**：用原生 `<details>/<summary>`（无 JS、键盘可达），避免概览页被拉长。
- **比价表本区置顶 + 表头排序**：所在地区固定置顶（不参与列排序）；区域 / 原价 / 折后价 / 折扣 / 目标币种
  五列表头可点排序，同列再点反向，活动列高亮并显示 ▲/▼。
- **相对本区的节省额**：比本区便宜的区在区域列多一枚 `省 n%` 角标（本区行不显示自己比自己）；
  表下新增「本区 vs 最低」一行 —— 本区即最低价时写明，否则给出差额与百分比。
- **免费游戏不再报「未获取到有效价格」**：`appDetailsExtra.isFree` 为真时显示「该游戏免费，无需比价」。
- **比价手动刷新**：价格表头部新增 `⟳`（`#sgis-price-refresh`），清该游戏多区价格缓存后重抓；
  `SGIS.pricesLoading` 期间按钮禁用，防连点重复抓。

**实现要点**：
- **外链表驱动**：`SGIS_OVERVIEW_LINKS`（`{ key, label, tpl, needsName? }`）+ `_sgisLinkUrl(tpl, appid, name)`；
  `{appid}` 直接代入，`{name}` 走 `encodeURIComponent`；`_renderOverviewLinksRow(gameName)` 过滤 `needsName && !name`，
  URL 与 label 统一 `escHtml`，仍保持 `target="_blank" rel="noopener"`。新增外链只改这张表。
- **DLC 拥有态双源**：`_sgisOwnedSets()` 先取异步 `SGIS.dynamicStoreOwnedApps`，再取页面 `GDynamicStore` 同步快照
  （`getDynamicStoreStatus().owned`）；两路都空则 `ownershipKnown=false`，走「未知」分支而不是当未拥有。
- **重绘节流**：`_sgisDlcOwnedSig(extra)` 产出 `已拥有数/总数` 签名；`fetchDynamicStoreUserData()` 回填后只在
  「签名变化」或「本款是否在库发生变化」时 `renderOverview()`，不再每次拉完数据都整段重绘。
- **排序状态**：`SGIS.priceSort = { key:'conv', dir:'asc' }` 记忆在会话内；比较器先判 `region === userRegion`
  保证本区置顶，再按列值比较（字符串走 `localeCompare`，数值走 `num()`）；表头点击只改状态后
  `_paintPricesFromState()` 重绘，不重新发请求。
- **免费分支**：`renderPrices` 的空态拆成「免费」与「无有效价格」两种，避免免费游戏显示成故障态。

**验证**：
- `bash test-scripts/verify-all-ptw.sh` 全绿（语法 / 生成物同步 / 远程依赖 / 作用域守卫 / 桥接契约 / Tab 依赖闭合 / 运行时冒烟），
  子套件含成就 111 + 35 + 73 + 44 + 19 + 91 项、`test-remote-data` 52 项、`verify-hltb-loader` 24 项、
  `test-gs-store-search` 53 项、`test-cn-search-v2472` 17 项，均 0 失败。
- **诚实边界**：本版为纯渲染层改动（概览 / 比价），未新增专用单测；DLC 拥有态与排序行为目前只有门禁的语法/作用域覆盖，
  真实浏览器手测口径见 README「最近更新」。后续要补回归，建议按「`_sgisLinkUrl` 模板替换」「`_sgisDlcOwnedSig` 签名」
  「排序比较器本区置顶」三处纯函数抽出测试。

## v2.52.0 —— 游戏橱窗 5 列 / 列表 3 列 + 光学质感精修

**用户可见变化**：
- **「游戏橱窗」横版封面改为每行 5 个**：间距 8px，标题/角标/AppID 字号同步收紧；窄屏按 4 / 3 / 2 / 1 列自适应
  （980 / 820 / 640 / 460px 断点）。
- **列表视图改为 3 列紧凑排布**：图标 92×43 → 72×34，行内边距 8×12 → 6×8，名称/元信息字号收紧；
  游戏库内容区禁止横向溢出，不再出现底部横向滚动条。
- **游戏库与游戏收藏浮窗视觉精修**（参考 `steam-replay-dashboard` 的光学卡片语言）：面板加双层氛围光、顶边受光与三层景深；
  header 加底部渐变发丝线；卡片/KPI 卡加 sheen 切面与内高光；hover 阴影更克制；滚动条改为 8px 细圆半透明。
  两个浮窗共用 `.sglv-*` 外壳，收藏浮窗自动同步生效。

**实现要点**：
- `CSS_COVER`：`.sglv-cover-grid` 5 列 + 断点 980/820/640/460；卡片圆角 7px，正文 5×7px，标题 11.5px、AppID 9px。
- `CSS_LIST_FIX`：新增 `.sglv-owned-content` 作用域（`renderOwnedTab` 的内容容器），列表 3 列 + 断点 980/640，
  `overflow-x: hidden`；不影响愿望单等共用 `.sglv-list-view` 的其他页面。
- 视觉令牌只动氛围光/顶边受光/sheen/发丝线/滚动条，不改布局尺寸与主题色变量；纯 CSS，无 JS 逻辑改动。

**验证**：
- 真实浏览器预览（viewport 1066 / 内容区 960）：`coverCols=5`（172×107）、`listCols=3`（294px），
  两组 `scrollWidth === clientWidth`，`overflowX=false`。
- `node --check`、`verify-no-code-in-css-block.js`、`bash test-scripts/verify-all-ptw.sh` 全绿。

## v2.51.0 —— 「我的成就」Tab 合并进游戏数据分析浮窗 + 自定义成就整套移除 + plugin-host 下线

**用户可见变化**：
- **游戏库浮窗不再有「我的成就」独立 Tab**。Steam 成就分析（完成率大环、6 格 KPI、左栏分类、游戏成就矩阵、聚合分析、同步/导入/导出）整体并入
  **「游戏数据分析」浮窗的「成就」Tab** —— 打开该 Tab 就是原来那套完整分析，点任意游戏行仍可弹窗查看单款全部成就。
- **游戏库「游戏橱窗」横版封面视图改为 4 列紧凑排布**：原来每行 3 个大卡片，现在每行 4 个，间距 12→10px，
  卡片圆角/内边距/标题与 AppID 字号同步收紧；窄屏按 3 / 2 / 1 列自适应（980 / 760 / 520px 断点）。
- **自定义成就（徽章架 / 成就点数 / 玩家画像里的自定义标签）整套移除**。趣味徽章架、重置记录按钮、自定义成就解锁缓存一并删除。
- **游戏展柜改用真实 Steam 成就**：英雄区显示「已解锁成就 / 完美通关 / 徽章」；「最近解锁成就」改为真实解锁记录（含全球率）；「玩家画像」标签由真实完成率、
  稀有成就数、猎手指数等推导。旧展柜缓存 schema 升到 2，升级后自动失效重算，不会把旧的自定义点数画出来。
- **SGIS 洞察页的「我的成就」入口改为「Steam 成就分析」**：显示真实同步进度，按钮直接打开「游戏数据分析」浮窗的成就 Tab；不再打开已经不存在的中央面板 Tab。
- **plugin-host 宿主注册下线**：删除 `sglv-plugin-host` 的 `@require` 与启动时 `registerPlugin`（它只承担「别的脚本读本插件版本号」，与本插件功能无关）。
  连同数据回流一起，脚本不再向任何外部插件/数据中心注册或上报。

**实现要点**：
- **合并落地方式**：主脚本在 `SGLVPTW.init(PTW_HOST)` 之后用 `SGLVPTW.registerTab({ key: 'achievements', … })` **覆盖同名 Tab**，
  `mount` 直接复用主闭包里的 `renderMyAchievementsTab`（矩阵/深面板/同步逻辑零复制）。这样不依赖远程 Tab 集库重新发布即可生效。
- **本地真源同步瘦身**：`libs/sglv-libs-ptw-tabs.lib.js` 删除旧成就模块（约 871 行），`PTW_TABS_VERSION` 3.1.4 → **3.2.0**；
  头部 `@require` 仍暂钉远程 **3.1.2**，待 3.2.0 发布、HEAD 稳定后再改（见「诚实边界」的发布顺序）。
- **移除范围**：`_ACH_ICONS` / `_ACH_RARITY` / `_ACH_CATEGORIES` / `_ACHIEVEMENT_DEFS` / `_ACH_CACHE_KEY` / `computeMyAchievements*` / `_achShelfHtml` /
  SGIS 的 `ACHIEVEMENT_SVG_ICONS` + `USER_ACHIEVEMENTS` + `computeUserAchievements`，以及对应 CSS / i18n / state 字段。
- **`_achIndexParts` 收敛为纯真实成就口径**：只读 `ACH_REAL.summary()/deep()`，不再混入自定义成就权重。
- **归档备份**：
  - `oldversion/steam-game-library-viewer-achievements-tab-backup-2026-12-02.js`：原「我的成就」Tab、自定义成就定义与计算、SGIS 自定义成就、相关 CSS、PTW 旧成就 Tab、plugin-host 注册。
  - `oldversion/sglv-libs-ptw-tabs.lib.backup-2026-12-02.js`：删除成就模块前的整份 Tab 集库（SHA-256 与删除前一致）。
  - `oldversion/test-ptw-ach-algo.backup-2026-12-02.js`：旧成就模块的算法单测（已从门禁移除）。
- **保留能力**：真实成就的同步 / 刷新本款 / 导入快照 / 导出 CSV / 导出 HTML / 清空缓存全部保留；单款明细走既有成就弹窗；
  全局 CSV/HTML 导出仍在同步区块里。

**验证**：
- `bash test-scripts/verify-all-ptw.sh` 全绿（语法 / 生成物同步 / 远程依赖 / 作用域守卫 / 桥接契约 / 删除完整性 / Tab 依赖闭合 / 运行时冒烟）。
- 成就相关单测：`test-ach-real-parse` 131 项、`test-ach-real-store` 111 项、`test-ach-deep-ui` 35 项、`test-ach-v244-model` 73 项、
  `test-ach-v244-matrix` 44 项、`test-ach-v244-tab` 19 项、`test-ach-v244-ui` 91 项（新增展柜真实成就渲染 + 徽章架移除/接线断言）。
- `verify-main-scope.js`：跨闭包越界 0、真实 TDZ 0；`verify-ptw-integrity.js`：6 项通过；`verify-ptw-deps.js`：29 项通过；
  `smoke-ptw-runtime.js`：20/20（库内 9 个 Tab）；`verify-sgis-ach-error-states.js`：17/17。

**诚实边界**：
- **发布顺序不能反**：远程 `lib/8430/3.1.2` 仍含旧成就 Tab，本地真源 3.2.0 已删除但**尚未发布**。
  必须 **① 先发主脚本 2.51.0（同名覆盖生效）→ ② 再发 lib/8430/3.2.0 → ③ 等 HEAD 连续 3 次 200 → ④ 最后改头部/清单到 3.2.0**。
  若先发 3.2.0，还没更新到 2.51.0 的用户会**丢失成就 Tab**（远程旧 Tab 已删、主脚本还没有覆盖注册）。
- 旧 PTW 成就 Tab 的「单款游戏选择器 + 行内明细 + 单款 CSV」不再单独提供；单款明细改由矩阵/深面板点击游戏行打开弹窗，全局 CSV/HTML 保留。
- 展柜的「徽章」统计沿用既有 Steam 徽章数口径（原标签误写为「成就」，本次改为「徽章」）。

## v2.50.2 —— PTW Tab 集库钉回 3.1.2（故意不对齐版本号）

**用户可见变化**：
- 头部 `@require` 的 PTW Tab 集库从 **3.1.3 → 3.1.2**。3.1.3 那条路径在 scriptcat 侧
  **对 HEAD 间歇 404**（GET 恒 200），用户脚本管理器探到 404 就把拉取失败**缓存住** →
  脚本哑火（顶栏入口整个不见）/ 浮窗变成「Tab "overview" 未注册」空壳，且不会自动重试。
  3.1.2 的路径 HEAD 稳定 200 → 换 URL 后管理器必然重新拉一次。
- 「Tab "overview" 未注册」那张空壳卡现在写明**可执行**的处置（v2.50.1 起）。

**版本号故意不对齐（不追求逐字节对齐）**：
- 头部钉 **3.1.2**，本地真源 `libs/sglv-libs-ptw-tabs.lib.js` 保持 **3.1.3**
  （`currentSub` / `currentDim` 用 `var` 而非 `let`，兼容优先）。
- 两者差 13 行（版本标记 + `let`→`var` + 注释），是**已知差异、不是漂移**：
  `remote-deps.config.json` 新增 `pinNote` 显式声明 → `verify-remote-deps.js` 照实打印
  差异行数与原因，但**不判红**。透明度保留，强迫症免了。
- 代价：远程形态跑 3.1.2 的 `let`，内联形态（`build-ptw-inline.js`）跑 3.1.3 的 `var`。
  3.1.2 修的是 3.1.1 的 `const` 崩溃，`let` 在正常管理器上没问题。

**门禁同步**：
- `verify-remote-deps.js` 支持 `pinNote`：头部钉的版本 ≠ 本地真源版本且清单显式声明过 →
  差异不判漂移，但差异行数 + pinNote 照实打印（不掩盖）。
- 远程可达性仍按 **GET + HEAD 连探 3 次**判（v2.50.1 起）—— 3.1.2 路径 HEAD 稳定 200。

## v2.50.1 —— @require 拉取失败被缓存的坑：门禁补 HEAD 探针 + 降级卡给出可执行处置

**用户可见变化**：
- **「Tab "overview" 未注册」那张空壳卡，现在直接告诉你怎么修**。以前框架只写一句「请确认对应 PTW Tab 库已通过 @require 加载」，用户无从下手；现在换成我们自己的卡片，多出关键一步：**油猴会把 @require 的拉取失败缓存住，URL 后来修好了也不会自动重拉 → 在脚本编辑器里 Ctrl+S 重新保存（或删掉「外部资源」里那条再保存）即可强制重新拉取**。
- 同样的话也补进了浮窗降级弹窗（`showPtwFallback`）与主面板「游玩数据」页的降级卡。

**根因（2026-11-22 一线实测）**：
- `https://scriptcat.org/lib/8430/3.1.3/SGLV%20PTW%20Tab%20All.js` 这条**刚发布**的路径：
  **GET 恒 200**（正文与本地真源逐字节一致），但 **HEAD 间歇 404**（实测 `200/404/200`、`404/200/404`）。
- 已发布一段时间的 3.1.1 / 3.1.2 路径 HEAD 稳定 200（CDN 已缓存）→ 这就是「3.1.2 正常、3.1.3 不正常」的原因。
- **用户脚本管理器可能用 HEAD 探测 @require**：拿到 404 就当「资源不存在」，**并把这次失败缓存住** → 脚本哑火（顶栏入口整个不见）或浮窗变成空壳，**不会自动重试**。
- 与 2026-11-19（3.1.2）**完全同型** —— 那是同一类事故的第二次。

**实现要点**：
- `test-scripts/verify-remote-deps.js`：新增 `httpHeadStatus()` / `probeHead()`，远程可达性从**只探 GET** 改为 **GET + HEAD 连探 3 次**。HEAD 非 200 → 告警 + 进「待发布清单」（`--strict` 下升级为失败），并在提示里写清「管理器会缓存拉取失败」与两条处置（等 HEAD 稳定 / 切内联模式）。
  ★ 事故当天旧门禁用 GET 校验是**全绿**的 —— 用户照样中招，这就是漏检点。
- 主脚本：`PTW.mountInto('overview', …)` 返回 false 时（框架已写下自己的空壳卡），换成我们那张带处置步骤的卡。
- `docs/ptw-release-checklist.md` 新增 §1.1「发布后必须等 HEAD 稳定 200」：先只发 lib → 等 HEAD 连 3 次 200 → 再推主脚本；并写明已中招用户的处置（Ctrl+S / 临时换上一版 URL / 切内联形态）。

## v2.50.0 —— 设置面板加「数据备份」导出/导入 + SGIS 中文名改 Steam 官方优先

**用户可见变化**：
- 设置面板「数据备份」分区新增：导出脚本全部本地数据（油猴存储 + IndexedDB）到 JSON 文件，换电脑 / 清浏览器缓存 / 升级脚本前做个备份。导出可选只导部分数据；导入前自动校验账号匹配与完整性。
- ★ 导入是**合并写入**，备份里没有的本地项原样保留 —— 不是「清空后还原」，UI 上已明说。
- SGIS 侧栏中文名改为 **Steam 官方中文优先**（`appdetails ?l=schinese`），官方没有中文名时才回退小黑盒社区别名；hero 名 tooltip 显示名字来源（Steam 官方 / 小黑盒别名）。

**实现要点**：
- `_collectBackupPayload()` 先 `await sglvIDB.loadAll()`：IDB 的 `keys()/get()` 读的是**内存镜像**，没加载完时 `keys()` 恒返回空数组 → 会**静默导出 0 个 IDB key**（看着像成功）。
- 导出体积超 20MB 时追加提示（浏览器下载大 JSON 慢、导入逐条写回也慢）。
- 账号不匹配弹确认框并说明会覆盖当前账号数据（可能串档）。

## v2.49.1 —— 报价 Tab 游标改 `var`（兼容优先，不引入 `let`）

**用户可见变化**：
- 库价行情 Tab 的 4 个子页签（总览 / 板块 / 热图 / 清单）与板块的 3 个维度 chip（年代 / 价格档 / 游玩）恢复可切换。3.1.1 里这两个游标写的是 `const`，点击处理器却要就地改写它 → 每次点击抛 `Assignment to constant variable`，事件回调里的异常不会弹窗，表现就是「按钮能点、页面不动」。

**实现要点**：
- `libs/sglv-libs-ptw-tabs.lib.js` 3.1.1 → **3.1.3**：`currentSub` / `currentDim` 由 `const` 改 **`var`**（不是 `let`）。两者都在渲染函数作用域内声明、被子页签与维度 chip 的闭包读写，`var` 的函数作用域正好覆盖，且不引入块级声明/ TDZ 相关的管理器兼容差异。
- 主脚本头部 `@require`、`remote-deps.config.json`、`docs/ptw-release-checklist.md` 三处版本钉到 **3.1.3**。
- `verify-no-const-assign.js`：改动后 8 个文件 0 处违规。

**发布顺序（缺一即漂移）**：① 把 3.1.3 发布到 scriptcat `lib/8430/3.1.3/` → ② 确认可拉取 → ③ 重跑 `verify-remote-deps.js` 转绿。**在①完成前不要更新已装脚本**：`@require` 指向未发布版本，PTW Tab 库会拉不到。

## v2.47.2 —— 报价 Tab 点击即崩 + 索引加载三处硬伤（含 libs ptw-tabs 3.1.2）

**用户可见变化**：
- **库价行情 Tab 的子页签 / 维度切换恢复可用**。以前点「板块 / 热图 / 清单」或「年代 / 价格档 / 游玩」时按钮毫无反应，控制台每次点击刷一条 `Uncaught TypeError: Assignment to constant variable.` —— 视图游标写成了 `const`，点击处理器却要就地改写它，异常发生在事件回调里，熔断器管不到、面板也不会报错，看起来就是「点了没动静」。
- **商店页不再刷 Worker 的 CSP 违规日志**。Steam 商店页的 CSP 只允许 `script-src`，`blob:` worker 一律拦下，以前每次加载 Bundle 索引都要先撞一次墙再回退主线程。现在第一次被拦就记住（同源会话级），后续直接走分片解析，控制台只留一条说明。
- **类型索引不再被空表占坑 72 小时**。appdetails 全批失败时旧实现会把**空对象**当成「已获取」写进缓存，之后三天里 DLC 判定 / 类型过滤全部按空索引跑（`isDlcDbReady()` 还是 true，更难看穿）。现在 0 条按失败处理（负缓存 30 分钟后重试），部分缺失则如实记录覆盖率。

**实现要点**：
- `libs/sglv-libs-ptw-tabs.lib.js` 3.1.1 → **3.1.2**：报价 Tab 的 `currentSub` / `currentDim` 由 `const` 改 `let`（3 处赋值：子页签 1、维度 chip 2）。
- Worker：新增 `sglv_bundle_worker_blocked_v1`（sessionStorage，同源共享）记录「本页不能建 blob worker」；`loadBundleDatabase` 先查标记再决定解析路径，成功日志按实际解析方式（离线程 / 主线程分片）输出，不再一律写「未阻塞 UI 主线程」。
- 应用类型：`enrichOwnedAppTypes` 写缓存前判 `typeCount`（0 → 抛错走负缓存；部分缺失打覆盖率 warn）；两条读缓存路径都拒收空表（sync 预热 / 异步加载各一处），避免「空表 = 已就绪」的假阳性。
- `test-scripts/build-ptw-inline.js`：`@require` 的版本号不再写死 3.0.0（头部升到 3.1.1 后切换脚本匹配不到那两行，切内联只会停用 0 条 = 双载中间态），改从 `remote-deps.config.json` 取期望 URL、版本段通配；停用条数 ≠ 2 直接中止且不写盘；「★ 当前加载方式」标记行在 v2.47.1 瘦身中被删，找不到时跳过而不是 throw（此前 `--remote` 永远跑不完）。
- **新增守卫** `test-scripts/verify-no-const-assign.js`（已接入 `verify-all-ptw.sh` 第 4 步）：acorn 解析主脚本 + 全部 `libs/*.lib.js`，按作用域链判赋值目标的声明种类（var 提升 / let·const 块级 / 参数 / 解构 / catch / for-of 头），命中 `const` 即红。变异验证：拿 v3.1.1 的库文件跑，精确报出 5861 / 6080 / 6158 三行；修完 0 命中，8 个文件无假阳性。
- **新增「空壳浮窗」自检**：框架库（lib/8427）在、Tab 集库（lib/8430）没加载时，浮窗以前照常打开但 Tab 栏和内容区全空 —— 看起来就是「游戏数据分析全没了」，控制台只有一条容易被忽略的外部资源告警。现在启动时打一条明确错误，打开入口直接弹降级卡说明原因（提示去 Tampermonkey 外部资源里核对 `lib/8430` 并重新保存脚本），不再给一个没有内容的白窗。
- **发布顺序（缺一即漂移）**：① 把 `libs/sglv-libs-ptw-tabs.lib.js`（3.1.2）发布到 scriptcat `lib/8430/3.1.2/` → ② 主脚本头部（本次已提前钉 3.1.2）与 `remote-deps.config.json` 即生效 → ③ 重跑 `verify-remote-deps.js` 应由「远程已漂移」转绿。**在①完成前不要更新已装的油猴脚本**：`@require` 指向未发布版本，PTW Tab 库会拉不到（core 仍是 2.0.8，不会整脚本哑火）。
- 索引数据本身（HLTB 分片 8/8 + manifest，共 35,272 条）实测可正常拉取，控制台那条「索引已 31 天未更新」是**数据龄提醒**不是加载失败：重爬 HLTB 属独立动作，本次未动。

## 基础库 SGLV Core 2.0.8 —— IndexedDB 写路径重做（不再丢后一次写）

**这条不影响主脚本号，但影响「刷新后数据回到旧值」这类偶发投诉的根因。**

- 旧实现 `set()` 里的 `if (_writing.has(key)) return;` 名为「防抖」，实为**丢写**：同一个 key 在上一笔事务还没 complete 时的第二次写入被整条丢弃 —— 内存镜像已是新值、磁盘停在旧值。每日快照、持久化计算缓存（PCC）这类**连写同一个 key** 的地方会静默落后一笔，刷新页面就回退。
- 改成**合并队列**：写途中的写入记进 `_pending`，当前事务结束后用最新值再写一次（last-write-wins）；`set` / `remove` 走同一条队列，顺序不再可能倒挂（旧实现删掉的 key 会被在途 put「复活」）。
- 写失败（`QuotaExceededError` / 事务 abort）不再静默：记 `stats().fails`、`stats().desyncKeys`、`stats().lastError`（带 error.name），节流打一条 warn；`_mem` 仍保留新值（本会话读数正确），但明确告知「磁盘可能落后」。
- 库还没 `open()` 完就 `set` 的情况旧实现直接 return（只进内存、永不落盘）→ 现在排队，开库后统一冲掉；`loadAll()` 的磁盘游标也不再覆盖本会话已写入的新值。
- 新增只读诊断口：`IDB.stats()` / `IDB.hasUnpersisted()` / `IDB.isPersistent()`（无 indexedDB 时 `false`，不再假装持久化）。**无 API 破坏**，原 6 个方法签名不变。

**发布顺序（三步缺一即漂移）**：
1. 把 `libs/sglv-libs-core.lib.js`（`@version 2.0.8`）上传到 scriptcat 库 7432；
2. 主脚本头部 `@require … /lib/7432/2.0.6/…` → `2.0.8`，同步改 `test-scripts/remote-deps.config.json` 的 `core.url`；
3. `node test-scripts/verify-remote-deps.js` 应报「无待发布项」。

> ⚠️ 第 2 步必须在第 1 步之后：头部指向未发布版本 = 整脚本致命早退。
> 断言：`test-scripts/verify-idb-write-queue.js`（26 项，抽取真实 IIFE + 可控伪 IDB），已接入 `verify-all-ptw.sh` 第 9 步，并做过两次变异验证（退回丢写 → 3 红；关掉失败记账 → 6 红）。

## v2.46.2 —— 游玩足迹：逐日真的逐日了

**用户可见变化**（游戏数据 → 游玩足迹 / 采样日历 / 年度游戏）：
- 「有采样但没玩」的灰格不再成片出现。以前时长本体按周刷新，而逐日快照每天写一份 —— 一周里有 6 天写进去的是同一批数字，差值必然为 0，日历把它们全记成「采样了但没玩」，第七天再一次性爆出一大坨。现在每天采集前先把时长刷新到「今天」，日增量才真的是当天的。
- 断言失败的当天不会伪装成「没玩」：刷新失败时照样落样本（不丢历史），但单独记一条「观测不完整」标记，控制台也会说清楚。覆盖率仍如实呈现。
- 「强制刷新」失败不再让整库消失。以前先清缓存再拉取，一旦限流 / 令牌过期 / 断网，用户库连同 IndexedDB 缓存一起没了，只剩一句「未获取到游戏数据」；现在新数据到手才换旧数据，失败时明说「上次的库数据已保留」。

**实现要点**：
- `ptHistoryCollect` 加采样密度前置：`PT_HISTORY_FRESH_MS`（6h）以内不重复请求，只在「今天还没采过」时补一次 → 最多 1 次/天；调用方显式传 `games`（Tab 库自选数据源）时不代它发请求。
- 陈旧样本与 `days` **同一次落盘**打 `meta.<day>.stale`：IDB 封装对同一 key 有写防抖，连写两次会丢后一次。
- `ptHistoryPrune` 同步裁 `meta`，不残留已删日的标记。
- 强制刷新路径删掉 `setCachedGames([])` + `state.ownedGames = []`（对应「写 .tmp 再 rename」纪律：新数据没到手前不动旧数据）；拉取成功后再整体替换。
- 缩容诊断：新库比缓存少 20% 以上时记一条 warn（家庭组成员离开 / 退款属正常，令牌降权也长这样，缓存一换就再也对不出来）。
- 断言：`test-scripts/verify-daily-history-freshness.js`（24 项，抽取真实源码段驱动，已接入 `verify-all-ptw.sh`）。

## v2.46.1 —— 商店搜索建议：中文不再被逐字拆开

**用户可见变化**（面板顶部全局搜索）：
- 搜一个商店暂时对不上的中文名时，下拉不再被越削越短的残词带跑偏。「艾尔登法环」以前会按「艾尔登法环 → 艾尔登法 → 艾尔登 → 艾尔 → 艾」连打 5 次商店接口，短词命中的不相干游戏会混进结果。现在整段中文（日文同样）算一个词，对不上就停，不再逐字削。
- 本地库一条都没有时，也会去问 Steam 商店建议。以前这条路径在出空态时直接返回，商店请求根本不发。
- 清空搜索框之后，晚到的商店结果不会把下拉再弹出来。

**实现要点**：
- 删词与 `shared/millennium/mv-search.lib.js` 的 `shrinkQuery` 同一纪律：只剥尾部标点，或删掉最后一个空白分隔的词（含全角空格），最多 2 级。v2.46.0 用 `\w` 判断词字符，CJK 每个字都不算 `\w`，所以被当成标点逐字删。
- 词字符改为 Unicode 字母 / 数字（`\p{L}\p{N}`），连字符词（`half-life`）保持整体不拆。
- 断言：`test-scripts/test-gs-store-search.js`（删词纯函数 + 请求次数 + 渲染接线真跑抽出的 `renderSearchResults`）。

## v2.45.1 —— SGIS 概览别名：主名替换 + 过滤管线

**用户可见变化**（游戏信息面板 → 概览页）：
- 主名替换（对齐 GameVault PLAN-settings-alias.md 方案 A）：小黑盒有可信中文名时，hero 主名直接换成中文，鼠标悬停 tooltip 显示「中文名 (原名)」；没有中文名则保持原名不动。
- 别名过滤管线：非中文 / 超过 30 字符 / 脏词黑名单的别名一律不显示（此前小黑盒数据未经过滤，脏数据可能直接进面板）。
- 药丸去重：中文名已顶替主名后，「小黑盒」药丸不再重复出现；「Steam EN」药丸只在原名和中文显示名都看不到英文名时才显示。
- 加固：别名填充前校验 `_appId` 键 + 限定 `#sgis-body` 作用域，防止切页竞态下把上一款游戏的别名灌进当前面板。

**实现要点**：
- 纯函数 `sgisFilterAlias` / `sgisResolveDisplayName`（`sgis-alias-pure` 标记块），与 GameVault v0.19.0 的 `filterAliasName` 同口径（CJK 判定 `\u3400-\u9fff` + 长度 ≤30 + 4 词脏名单）。
- `SGIS.overview.name` 数据层不动，只改渲染层 —— 依赖它的破解状态、gamestatus 等展示不受影响（对齐 PLAN §3.1「不改 g.name，只改渲染层」纪律）。
- 英文名拉取器三合一：删除 SGIS 的 `fetchSteamEnglishName`（无 filters，响应 ~15KB）与收藏库内嵌的 `_epicFetchEnName`（裸 `GM_xmlhttpRequest`、无跨模块缓存），统一走主闭包 `fetchGameEnName`（`filters=basic` ~3KB + 会话级缓存）；收藏库经 `CollectionHost.fetchGameEnName` 桥接（apiVersion=1 契约只增不改，老宿主降级为空名占位）。
- 同步维护三份收藏库副本（user.js 内嵌 / `libs/` 源 / `test-scripts/script_libs/` 测试快照），既有 216 项库断言全绿。
- 断言验证：`test-scripts/validate-sgis-alias.js`。

## v2.45.0 —— API Key 同意门 + 数据回流下线

**用户可见变化**：
- 本脚本不再有任何数据回流动作 —— 设置页里那个「把游戏库发到自建服务器」的开关已整段下线。
- 不再有开场的 API Key 催填弹窗（右下角引导卡片已删除）。
- 改成「用到才问」：点了需要 API Key 的功能才弹说明窗，勾选同意才能填 Key；不同意则不加载数据。
- 设置页的 Steam API Key 输入框在同意前不渲染（换成锁定卡片 + 解锁按钮）。
- 老用户升级不受影响：存量用户直接放行，不会突然弹窗。

详细设计见 `docs/sglv-apikey-consent-gate-design-2026-11-01.md`（仓库根目录 docs/）。

### 一、数据回流整段下线

起因是一部分用户怀疑脚本会把数据传到别处。脚本里**确实**有个开关：把自己的游戏库（时长 / 入库时间 / 家庭组归属）回流到自建数据中心。

这个怀疑**无法用文案消除，只能靠功能不存在来消除** —— 所以是整段拆掉，不是隐藏。

拆了什么：

| 层 | 处理 |
|---|---|
| 头部 `@require` | 移除 `saa-auth.lib.js`、`hub-relay.lib.js`；**保留 `sglv-plugin-host.lib.js`**（承担的是「别的脚本读本插件版本号」，与回流无关） |
| 头部 `@connect` | 移除 `hub.leansoftx.com` |
| 存储层 | 移除 `storage.getRelayEnabled / setRelayEnabled` |
| 上报代码 | 删除 `sglvRelay*` 全族（279 行）+ 端点热更逻辑 |
| 设置页 | 删除「数据回流（可选）」卡片 + 三个认证按钮 + 状态行 + 保存逻辑分支 |
| 调用点 | 删除 `startFetch` / `autoScan` 两处 `sglvRelayReportLibrary(...)` |
| 依赖清单 | `remote-deps.config.json` 删除 `saa-auth` / `hub-relay` 两条 |
| 单测 | 删除 `test/sglv-relay-payload.test.js`（被测代码已不存在） |

**刻意没动的**：`data-hub/` 服务端目录。它是独立项目、还有其他脚本在用，不在本次范围内。SGLV 这边不再往它发任何数据。

### 二、API Key 同意门

**三条设计纪律**：

1. **开场零打扰** —— 页面加载阶段不弹窗、不引导、不加载。旧的右下角引导卡片整段删除（含 CSS 与主题覆盖）。
2. **老用户零打扰** —— 存量用户识别用「GM 存储里已存在任意 `sglv_*` 键」这一个判据，判定**只做一次并落盘**（`sglv_apikey_consent_v1`）。
3. **不同意 = 干净地不加载** —— 没有同意就没有 Key，没有 Key 就没有完整数据，不给「有数据但说不清哪来的」这种可疑状态。

**状态机**：`''`（未判定）→ `'legacy'`（存量用户放行）/ `'agreed'`（用户已同意）/ `'pending'`（全新用户未同意）。

**为什么存量判定无竞态**：判定必须发生在本脚本任何一次 GM 写入之前，否则新用户自己产生的缓存键会反过来把门「洗掉」。用 AST 扫了主脚本 + 7 个 `libs/*.lib.js`，确认**顶层（加载期执行）的 `GM_setValue` 全部为零** —— 所有写入都在函数体内、只在用户操作后执行，判定点天然无竞态。

**放行规则**：

| 状态 | 已有 Key | 行为 |
|---|---|---|
| `legacy` | 否 | **完全保持旧行为**：免 Key 抓取照旧，零打扰 |
| `agreed` | 否 | 放行：免 Key 降级路径仍在（填不填由用户决定） |
| `pending` | 否 | 弹同意门：同意 → 送设置页填 Key（填好保存后**自动续跑**被拦下的那次加载）；不同意 → 中止加载 + 可见提示 + 绝不进设置页 |
| 任意 | 是 | 直接放行 |

**弹窗讲了什么**：为什么需要（Steam 官方 Web API 要求调用方带自己的 Key，没有 Key 拿不到完整库存/时长/家庭组/成就；Key 由 Steam 免费发放）+ 风险与边界 5 条（只存本机 GM 存储不上传不同步 / 只发往 `api.steampowered.com`、本插件无服务端无第三方 / 权限仅限读取公开资料、拿不到密码邮箱付款信息 / 可随时在 Steam 后台重置撤销 / **填 Key 是可选的**，不填也能用只是数据缺失）。勾选框未勾选时「同意」按钮禁用。

**挂载点**：主库拉取（空态「立即获取」/ 面板刷新按钮）、设置页 Steam API Key 输入框（未授权时**根本不渲染**）、社区页「我的成就」无 Key 态（新增「了解用途与风险并配置」按钮）。
`autoScan` 天然安全 —— 它只在「有 Key」时才可能拉数据。

### 三、过程中踩到并修掉的 bug

**① 跨闭包 ReferenceError（被门禁抓住）**：同意门模块写在外层主 IIFE，而 `openGlobalSettings` / `startFetch` 定义在**嵌套 IIFE** 内 —— 直接调用会是 `ReferenceError`。`verify-main-scope.js` 报「作用域越界 1 处」拦下，改为走 `SGLV_API` 桥接（本仓处理跨闭包访问的既有约定）。

**教训已固化成测试**：新增第 17 条静态断言「同意门段不得引用嵌套 IIFE 的私有标识符」；且**测试沙箱不再伪造生产环境里外层拿不到的全局** —— 此前沙箱直接注入了 `openGlobalSettings`，正是它把这个 ReferenceError 藏住了。

**② 保存设置整体失效**：删设置页 relay 卡片时误删了保存按钮的绑定行（`#sglv-gs-save` 的 `addEventListener` 整行被吞）—— 已修复。

### 四、测试

新增 `test/sglv-apikey-consent.test.js` —— **17 项断言全绿**。

测法沿用本仓既有纪律：从 `.user.js` 里把同意门段**原样切出来**，在 `vm` 里用 mock 跑**真代码**（不是写一份模拟实现去测自己）。DOM 用最小桩：`innerHTML` 用正则扫出 id / class 占位，够跑「勾选框 → 按钮 enable → 点击 → resolve」这条真实交互链。

覆盖：存量判定 5 项 / 弹窗交互 3 项 / 放行规则 6 项 / 静态守卫 3 项 / 作用域静态断言 1 项。

**变异测试 9 组全部被捕获**（存量判定恒 legacy / 门禁恒放行 / 勾选门禁失效 / 回流代码复活 / 开场引导复活 / 同意后不送设置页 / 存量用户被拦 / 外部依赖复活 / 跨闭包直接调用）—— 每一组都会让用例变红，证明这些用例真的在测。

**回归**：`verify-all-ptw.sh` 全绿（语法校验 / 生成物同步 / 远程依赖 / 作用域守卫 / 桥接契约 / 运行时冒烟）。唯一告警是既有的 `core` 库「远程 2.0.6 vs 本地 2.0.7 待发布」，与本次改动无关。

**诚实边界**：① PTW 浮窗内的家庭组 / 成就 Tab 在独立远程库里，取 Key 走 `SGLV_API.getApiKey()`，本次没改那个库，它们在无 Key 时走自己的降级路径，不会绕过同意门加载数据；② 同意状态只记「同意」不记「拒绝」；③ 存量判定依赖 GM 存储，手动清空油猴脚本存储（换设备/重装脚本）会被判成全新用户而看到一次同意门。

## v2.42.2（未发布）—— 依赖引用链清理 + PTW 改纯远程加载

起因是一句人话：「引用链看不懂了」。真去看之后，发现看不懂不是文档写得烂，
而是**这条链本身有三种坏状态叠在一起**，而**没有任何一个守卫覆盖它们**。

### 坏状态 1：同一份库既远程加载又内联进主文件

PTW 框架库与 Tab 集库此前内联在主脚本里（8,566 行 / 480 KB），
头部同时又留着两条 `@require` —— 同一份代码**下载两遍、解析两遍、同名全局赋值两次**。
Tab 集库有 `registerTab` 的 key 去重（重复注册会覆盖并告警），
所以它没炸；但那 480 KB 是白下载、白解析。

**为什么此前没人发现**：全量门禁 35 项**全绿**。
语法校验两条都在、语法都合法；内联同步校验只管「内联副本 == 本地真源」；
依赖闭合校验只查 Tab 能力取不取得到 —— **没有一项检查「这两条路径是不是同时开着」**。

> 守卫不在门禁里 = 防护等于关闭；守卫没覆盖到的状态 = 那个状态就是裸奔的。

### 坏状态 2：代码依赖用了浮动 ref

`plugin-host` 挂在 `@main` 上，而同组的 `saa-auth` / `hub-relay` 都钉了 commit。
后果不是「慢」而是**静默换代码**：上游一次提交，你下次刷新跑的就是另一份实现，
主脚本版本号却没变，没有任何信号。

### 坏状态 3：core 的版本号三处对不上

| 位置 | 版本 |
|---|---|
| 头部 URL | `scriptcat.org/lib/7432/**2.0.6**/` |
| 远程内容里的 `@version` | **2.0.5** |
| 本地真源 `libs/sglv-libs-core.lib.js` | **2.0.7** |

实测：三者内容**只差 `@version` 那一行**（6452 行逐行比对，差异 1 行），
即本地那次 2.0.7 是个**空版本号 bump**。但三处对不上就意味着
「我以为发布了什么」和「线上跑的是什么」之间没有可靠对应。

### 本次做了什么

1. **头部引用链重排**为 A 基础层 / B 浮窗层 / C 回流层 / D 内联依赖 / E 数据资源 五组，
   每条标注用途、版本、本地真源，并写明四条纪律：
   ① 加载形态互斥 ② `@require` 必钉版本 ③ 头部只指向已发布且存在的版本
   ④ 改库 → 发布 → 改头部 三步闭环。
2. **PTW 改纯远程加载**：两库已发布到 scriptcat（8427/3.0.0 框架、8430/3.0.0 Tab 集），
   与 `libs/` 真源**逐行一致**（实测 sha 相同）→ 移除内联块，主脚本 3,137,279 → 2,656,699 字节（**-15.3%**）。
3. **`plugin-host` 钉到 `50174b3`**（与同组另两个库同一 commit，内容与原 `@main` 版**完全相同**，零行为变化）。
4. **新增依赖清单** `test-scripts/remote-deps.config.json`（依赖的「期望侧」真源）
   与**校验器** `test-scripts/verify-remote-deps.js`：
   头部 ↔ 清单 ↔ 本地真源 ↔ 远程实际内容**四方比对**，实抓 scriptcat / jsdelivr。
5. **接入全量门禁**（`verify-all-ptw.sh` 由 8 步扩为 9 步）。
6. **`build-ptw-inline.js` 改造成双向切换器**：内联 ⇄ 远程一条命令切，
   内联块与 `@require` 的启停是同一次原子操作 —— 不存在「只做了一半」的双载中间态。

### 顺手修掉的两个「守卫悄悄失效」

- `verify-ptw-integrity.js` 用 **PTW 内联块**标记来定位「HOST 区」。
  PTW 内联块一删，`bIdx/eIdx` 变 -1 → HOST 区退化成**整个文件** →
  「已删符号残余引用」会扫到无关内联库，「PTW_HOST 能力落地」会把内联库的声明
  也算作「已声明」→ **守卫被削弱成永远绿**。改为锚「最后一个内联块 END」。
- 主脚本里 `node scripts/build-ptw-inline.js` 是**过期路径**（实际在 `test-scripts/`）。

### 仍然需要人工做的事

core 的版本三处对不上，且本地 2.0.7 是空 bump。校验器会一直报「待发布」并给出清单：

1. 把 `libs/sglv-libs-core.lib.js` 发布为 scriptcat `lib/7432/2.0.7/`；
2. 发布成功后把头部 `@require` 换成 `https://scriptcat.org/lib/7432/2.0.7/SGLV%20Core%20Library.js`；
3. 重跑 `node test-scripts/verify-remote-deps.js` 确认转绿。

在发布完成前，头部**继续指向已存在且可用的 2.0.6** —— 因为 core 缺失会让整个脚本
致命早退（`C === null` 直接 return），指向未发布版本 = 整脚本哑火。

### 诚实边界

- 远程侧全部是**实抓实测**（scriptcat / jsdelivr 真实响应），非推断。
- 但「远程内容 == 本地真源」只覆盖**文本**，不覆盖**运行期行为**：
  改成纯远程后 PTW 依赖 scriptcat 可达，本机无法完整模拟脚本管理器的
  `@require` 沙箱（每份库各自函数作用域），因此**未做真机浏览器验证**。
  已做的等价验证：`verify-main-scope.js` 对「挖掉内联区」的主脚本副本跑 AST 作用域树，
  结果 0 越界 0 TDZ —— 证明主脚本本体只依赖 `SGLVPTW` / `SGLVTheme` 这类全局导出，
  不依赖内联库的顶层符号。
- 现有测试**没有一个加载整份主脚本**（它们都直接加载 `libs/`），
  这条空白本次没能补上（需要 jsdom 级沙箱 + GM API 模拟）。

## v2.42.0（未发布）—— 下拉弹层看不清 + 成就选择器默认态错位

用户实测反馈两处视觉缺陷，均为**样式层问题**（功能正常），一处是「原生弹层不受暗色主题管辖」，
一处是「组件样式注入时机太晚」。两者都不是断言能测出来的，靠「真实 CSS + 模拟 DOM」预览页实拍定位。

### 修复 1：库价行情「商店区域」下拉弹层看不清

**症状**：收起态的 `<select>` 是深色面板、文字清晰；一点开，下拉列表**背景回到系统默认白底**，
而 option 文字继承了面板里的次要灰 `--sglv-text-secondary` —— 白底浅灰字，US/JP/HK 一排灰影，几乎不可读。

**根因**：`<select>` 的收起态由各 Tab 自己画（`.sglv-pt-quote-bar select`），
但**展开后的下拉列表是浏览器自己绘制的**，不受那条规则管辖；option 又没有自己的背景色声明，
于是弹层底色退回系统默认、文字却留着继承来的暗色主题灰 —— 两套配色打架。

**修法**（基座 3.4.1，`libs/sglv-libs-theme.lib.js`，两条必须一起上）：
1. `color-scheme` —— 让浏览器把原生弹层整体（底色 / 边框 / 滚动条）画成暗色；
2. `option` 显式上背景 + 前景色 —— Chrome / Firefox 都照做，弹层底色由 token 决定，
   不再依赖用户系统主题（在 Steam 里切系统主题也没用）；
3. `option:checked` 必须显式写 —— 作者样式会盖掉 UA 的 `option:checked` 高亮
   （`-internal-active-list-box`），不写就丢了「当前选中项」的视觉标识；
4. light 主题走浅色 token，只把 `color-scheme` 切回 `light`，不另写一套。

落点：基座（真源）→ 跑 `node docs/inline-theme-into-ptw.js` 同步 PTW 库内联副本 → 改库
`@require` 版本后重新发布。**基座样式只改 theme 库**，直接改内联副本会被下次重跑静默抹掉。

### 修复 2：成就 Tab「选择游戏」默认态白底 + 图标文字错位

**症状**：成就 Tab 顶部那颗游戏选择按钮是**白底**、图标在左上、文字掉到基线下方、挤在框外、
没有省略号也没有下拉箭头（价值 Tab 的徽章选择器同款）。

**根因**：触发器 `.sglv-ptw-gbtn` 的唯一样式源是框架的 `GPICKER_CSS`，
而 `GPICKER_CSS` **只在首次打开下拉浮窗时**（`ensureListPicker`）才注入 ——
触发器却是 Tab 挂载时就渲染好的。于是「默认态」= 裸 `<button>`：吃 Steam 页面的默认皮肤（白底），
`<img>` / `<span>` / `<i>` 三个行内元素按基线排 → 文字下沉错位。
**点开一次下拉，CSS 才补上** —— 视觉上就是「一打开是坏的，展开一次就好了」。

**修法**：
- 框架导出 `SGLVPTW.ensureListPickerCSS()`（幂等，样式自包含）；
- 成就 Tab / 价值 Tab 的 `mount()` 在渲染触发器**之前**先注入一次 → 首帧即正确；
- 预留在 `mountInto` 之外、显式挂在两个用触发器的 Tab 上 —— 共享组件的样式归属权留在框架，
  Tab 只负责「用之前先要样式」。

### 修复 3：库价行情「绘制变形」——面板标题的折线图标炸成 691×691

**症状**：曲线面板标题「📈 库折扣指数日曲线」前面那条折线图标不是小图标，而是**一条巨大的「M」**，
横跨整个面板、把下面的曲线图整个盖住（线上截图即此状）。

**根因**：`ICONS.trend` 输出的 `<svg viewBox="0 0 24 24">` **只有 viewBox、没有 width/height**。
主脚本里早有一份「PTW 面板标题/状态图标尺寸约束（覆盖层）」把成就/价格/价值/足迹/日历/家庭
各 Tab 的面板标题类统一限到 14px —— 但**库价行情 Tab（v2.37.0 新增）建好后没被加进那份名单**。
标题行是 flex 容器，无尺寸的 SVG 默认 `width:100%` → flex 基准尺寸按容器宽度算
→ 实测被渲染成 **691×691**，折线随 viewBox 等比放大成巨物。

**修法**：
- 主脚本那份图标尺寸名单补上 `.sglv-pt-quote-panel-title svg`（跨版本生效，不依赖库版本）；
- 库 Tab 自带一份同样约束（`.sglv-pt-quote-panel-title svg{width:14px;height:14px;flex-shrink:0;}`），
  库单独上线也不会裸奔；
- 顺手把**曲线图按设计宽封顶**：`SGLVCharts.svg` 输出 `width="100%"` + viewBox（设计宽 560），
  面板宽 ~980 时被等比放大到 **1.7 倍**（轴字号 10px→17px，比 11.5px 的面板标题还大）→
  封顶 640px 居中（与成就/价值图表同一纪律）；
- 再顺手修 y 轴刻度：数据跨度小的时候（只有 1 个采集日时域宽仅 2 个点）取整会把
  4 条网格线压成「16% 16% 15% 15% 14%」重复值 → 跨度 < 5 个百分点时改 1 位小数。

**实测（真机 Chrome + 注入同款 CSS）**：图标 691×691 → **14×14**；曲线图 950×322 → **640×217**（≈1.05× 设计尺寸）。

### 验证

- `test-scripts/gen-ptw-preview.js` 预览页扩了三块取证区：
  成就 Tab 选择器（默认态）＋ **原生下拉弹层的页内替身**（`<select size="15">` 列表框，
  与原生弹层共用同一套 option 绘制规则；真实弹层是系统级窗口，截图拍不到）
  ＋ **库价行情曲线面板**（图标逐字抄自 `ICONS.trend`，复现「巨大 M」）；
- 预览页同时产出 dark / light 两套，light 主题回归无回归；
- 真机取证：连 Chrome Canary 现场取 DOM —— 图标 691×691 → 14×14、曲线 950×322 → 640×217；
- `test-scripts/verify-all-ptw.sh` 全量关卡全绿（13 个脚本 / 200+ 断言）。

## v2.41.0（未发布）—— PTW 浮窗质感升级 + 新增「库价行情」Tab

### 浮窗质感升级（参考 Dota「物品轮回」面板）

样式目标：近中性深灰底、硬边、细中性描边、弱蓝光、高密度 —— 高对比硬朗，不用发光玻璃感。

**改造范围**：外框整体升级（窗口 / 头部 / Tab 栏 / 面板 / 按钮），**所有 Tab 立即受益**；
库价行情 Tab 先采用新行组件作**行样式样板**，其余 Tab 后续逐个迁移。

#### Tab 栏（v2.41.0 同批二次调整）
- **移除分组文字标签**（「概览 / 分析 / 明细 / 垂直」）：那是**不可点击**的静态标识，
  混在按钮之间既抢注意力、又被当成可点项（线上「多余汉字」症状的根源）
- 分组**机制与顺序完全保留**（分组只负责排序：sum → analysis → detail → deep），
  视觉上改用**组间 1px 发丝竖线**（`.sglv-ptw-tabsep`）表达分组 —— 只在组交界处插，首组前不插
- Tab 栏底色改均匀（去掉 135° 渐变底）、底部只留一条实线（去掉重复的渐变线）
- Tab 内边距 8px/16px → 7px/15px（10 个 Tab 一字排开更紧凑）；窄屏按原 820px 断点补回 7px/10px
- 激活态底色由「等高淡底块」改为**自底部升起的渐变带**（等高块像贴了块灰砖，顶部边界生硬）
- hover 底色改中性 `surface-1`（不用 accent-wash 的蓝调，避免与激活色的蓝打架）

#### 基座 2.6「PTW 浮窗材质作用域」
- 材质覆盖写在 `.sglv-ptw-win` 上，**不改全局 `:root`** —— 主面板 / 侧滑栏 / 收藏墙共用同一套
  `--sglv-*`，改 `:root` 会把整站配色一起掀掉（本次只授权改浮窗）
- CSS 变量沿 DOM 继承 → 浮窗内所有 Tab（含各自注入的 CSS）自动吃到新材质，**主面板零影响**
- 覆盖：表面（`bg` / `surface-deep` / `surface-elevated` / `section-bg` / `kpi-bg`）·
  描边（`border` / `border-subtle` / `border-strong` / `surface-border`）· 文字三阶 ·
  头部渐变 · 圆角（`r-xs` 2px ~ `r-xl` 8px）· 投影 · 轨道与滚动条
- 两条纪律：
  1. **light 主题排除在外** —— 亮色主题的明度关系与这套深色材质相反，强行中性化会变成灰扑扑的脏色
  2. **不覆盖 `--sglv-accent*`** —— CSS 变量「直接声明优先于继承」，在 `.sglv-ptw-win` 上声明 accent
     会顶掉 purple 主题继承来的 `#1a9fff`；色相归主题管，参考图的深蓝只用于动作按钮渐变

#### 窗口 / 头部 / Tab 栏
- 窗口：顶部 1px 内高光 + 更深的投影 + 圆角收硬
- 头部：改「ⓘ 图标 + 主标题 + 副标题」三段式（参考图的信息层级）；
  副标题默认「我的 Steam 游戏库 · 全本地分析，不上传任何数据」，调用方可用 `open({subtitle})` 覆盖；
  底部改实线分隔
- 头部按钮：方块（28×28 / 2px 圆角 / 1px 描边），关闭键 hover 变红
- Tab：激活态底色从 `accent-soft(.16)` 降到 `surface-2`，指示条改 2px 扁平色条（`left/right:10px`，圆角归零）

#### 基座 3.9「共享行组件」
- `.sglv-ptw-row` / `-row-icon` / `-row-title` / `-row-sub` / `-row-nums` / `.sglv-ptw-badge` /
  `.sglv-ptw-rarity` / `.sglv-ptw-act`
- 行的语言：**细分隔线**分隔（不是圆角卡片）、悬停只有极淡底色（不抬升、不发光）、
  徽章是小方块（参考图的 x1 牌）、动作按钮是实心渐变（参考图的「轮回」「赠送」键）
- 放在**基座**而非某个 Tab 里，后续 Tab 迁移时直接复用，不各写一套
- 库价行情 Tab 作为样板：清单行迁到共享行组件，本 Tab 只覆盖列宽（价格对照需要表格化对齐）；
  另补一行**列头**（游戏 / 原价 / 现价 / 折扣 / 史低）—— 没有列头的话 298.00 是原价还是现价根本分不出来

### 修复（视觉验收逮出，断言测不出来）

这一轮是纯视觉改动，**断言只能证明「没崩」，不能证明「好看」** ——
靠「真实 CSS + 模拟 DOM」的预览页在浏览器里真渲染核对，逮出 3 个真 bug：

0. **基座样式改在了错误的位置 —— 重跑内联脚本会静默抹掉整轮升级**（本轮最严重的一个）
   PTW 库里的 `SGLV-THEME-INLINE-BEGIN/END` 块是 `docs/inline-theme-into-ptw.js`
   从 `libs/sglv-libs-theme.lib.js`（**token / 基座样式的唯一真源**）自动生成的副本，块内还标着「勿手改」。
   上一轮把 2.6 材质作用域 / 3.2 头部 / 3.3 Tab / 3.9 共享行组件直接写进了那个副本 →
   theme 库里没有 → 谁再跑一次内联脚本，整轮质感升级被**整体覆盖且不报任何错**
   （语法校验、依赖闭合、冒烟全都读库文件，照常通过）。
   → 改动归位回 `libs/sglv-libs-theme.lib.js`，重跑内联脚本重新生成；
   并新增 `test-scripts/verify-ptw-theme-sync.js` 作为**防复发关卡**（已做负例验证：篡改内联块即拦截）
1. **清单行栅格被基座压掉 → 6 列退化 3 列、价格串位**
   基座 `.sglv-ptw-win .sglv-ptw-row` 是 (0,2,0)，页签里的 `.sglv-pt-quote-row` 是 (0,1,0) ——
   特异性优先，页签的列宽声明**根本没生效**，6 个子元素按基座 3 列栅格挤成两行（原价/现价/折扣各掉一行）。
   → 页签覆盖必须带 `.sglv-ptw-win` 作用域
2. **骨架 CSS 在基座之后注入 → 头部 / Tab / 按钮 hover 被原样盖回**
   基座（`sglv-theme-base`，模块加载时写）与骨架（`sglv-ptw-style`，开窗时写）是两个样式表，**骨架在后**；
   同特异性的 `.sglv-ptw-head` / `.sglv-ptw-tab` / `.sglv-ptw-tab.active::after` / `.sglv-ptw-btn:hover`
   全部被骨架覆盖 —— 本轮的头部实线分隔、Tab 指示条几何、方块按钮中性 hover **实际一条都没生效**
   → 浮窗外壳的覆盖规则统一加 `.sglv-ptw-win` 作用域（(0,2,0) > 骨架的 (0,1,0)）
3. **硬编码白色 → light 主题白底白控件**
   `.sglv-ptw-btn` 底色写死 `rgba(255,255,255,.04)`，light 主题窗口是浅底 → 白底白按钮完全看不见；
   徽章写死 `rgba(0,0,0,.34)` 在浅底上是黑块压深字
   → 共享组件底色一律走 `--sglv-surface-1/2/3` 等 token（带 fallback），dark / purple / light 三套主题自适应

顺带修掉：头部 `::after` 实线与骨架自带的 `border-bottom` 叠成 2px → 删伪元素，直接用 `border-bottom`；
预览 mock 的 Tab 顺序是手写错的（与线上真实分组顺序不一致）→ 改为按真实注册顺序生成。

### 新增：库价行情 Tab（`quote`）
- 给「游戏数据分析」补上一套真正的**游戏库行情分析**
  - 池子 = 我的游戏库，市场 = **Steam 商店折扣**（数据源 ITAD）；社区市场无全市场行情 API，明确不在范围
  - 四个子视图：**总览**（5 张指标卡 + 库折扣指数日曲线，带期初 / 峰值标注 + 7/30/90 日窗口）·
    **板块**（按发行年代 / 价格档位 / 游玩状态切分）· **热图**（分组 × 日期的折扣水位，自写 5 档发散色阶）·
    **清单**（逐款原价 / 现价 / 折扣 / Steam 店内史低命中，支持搜索 / 排序 / 筛选 / CSV）
  - 采集：ITAD **批量**接口全库扫描（2000 款 ≈ 20 次请求，额度 1000 次/5 分钟），AppID→ITAD ID 映射本地缓存，
    每次采集落一份**当日快照**（保留 90 天），曲线由日快照本地自累积
  - 指标：库折扣指数（金额加权）/ 中位数折扣率 / 日变动（固定池口径）/ 折扣覆盖 / 记录低价 / 库优惠总额
- **设计文档**：`docs/ptw-library-quote-analysis.md`（口径纪律、数据链路、存储格式、已知局限）

### 口径纪律（写进界面，不靠脚注解释）
1. 每次刷新是**全库扫描**，日变动是真实市场变动；但跨天对比一律用**固定池口径**
   （实测：新入库一款原价 ¥500 的游戏会让当期口径从 +5.0 点变成 −14.4 点 —— 符号相反）
2. 当前价唯一口径：ITAD `games/overview/v2` + `shops=61` + 用户 Steam 区域，不混来源、不混商店
3. **两种史低分列不混用**：`lowSteam`（Steam 店内，严格）用于「记录低价」；`lowAll`（全商店，宽松）仅作参考；
   取不到严格史低时报「不可用」，**不用宽松口径顶替**
4. **多币种时金额不可加总** → 折扣指数 / 优惠总额置空并告警；跨天币种不同则日变动置空
5. 曲线深度靠本地日快照自累积，**不做逐游戏拉价格历史**（2000 款必撞 ITAD 限额）

### 契约
- `PTW_HOST` 新增 7 项能力：`itad`（批量白名单代理，刻意不暴露逐游戏 `fetchPriceHistory`）+
  `itad.available/maxBatch/lookupItadIds/fetchPriceOverview/fetchPrices` + `getUserSteamCountry`
- `itad` / `getUserSteamCountry` 挂在**软依赖**：宿主未升级时页签照常出现，面板给出具体缺失说明，
  而不是整页签消失；契约快照 103 → 110 项，**无能力删除**

### 修复（库价行情顺手发现）
- **冒烟测试假绿灯**：`smoke-ptw-runtime.js` 的切 Tab 列表残留 v2.22.2 已下线的 `'price'`，
  `switchTab('price')` 静默 `return` 却断言通过；`findPane()` 取的是 DOM 顺序第一个面板
  （框架懒建并长期保留所有面板）→ 改为只认带 `active` 类，并追加 `pane.id` 断言
- **依赖校验覆盖缺口**：`verify-ptw-deps.js` 的 `TABS` 此前**漏掉 `library` / `play` 两个 Tab**，
  它们的 `requires` 从未被校验过 → 已补录（32/32 全过）

### 测试
- 新增 `test-scripts/test-ptw-quote-algo.js`（**43/43**，vm 沙箱离线断言纯计算层）
- 新增 `test-scripts/gen-ptw-preview.js`（预览页生成器，dark / light 两套，产物不入库）——
  视觉改动的唯一验证手段，本轮 4 个 bug 就是它真渲染时逮出来的
- 新增 `test-scripts/verify-ptw-theme-sync.js`（theme 真源 ↔ PTW 内联块一致性，已做负例验证）——
  拦住「基座样式改在自动生成的内联块里」这个静默失败
- 冒烟断言改写：`Tab 栏分组标签正确渲染` → `Tab 栏无分组文字标签 + 组间有分隔线`
- 全量验收 `bash test-scripts/verify-all-ptw.sh` 全绿
  （依赖闭合 32/32、框架 33/33、价值 23/23、足迹 29/29、库价行情算法 43/43、
  冒烟 21/21、SGIS 21/21、HLTB 24/24）

## v2.31.4（collection 2.9.5）—— 锁区/绝版黄带移除 + DLC 封面修复

### 1. 绝版 / 锁区卡片下方的"黄色背景"是什么

是 v2.6.0 引入的**状态斜切带** `.sglv-own-flag`：

```css
.sglv-own-flag.missing { width: 54px; height: 4px; background: linear-gradient(90deg, rgba(245,158,11,0.4), #f59e0b 70%); }
.sglv-own-flag.owned   { width: 30px; height: 3px; background: linear-gradient(90deg, rgba(52,211,153,0.4), #34d399 70%); }
```

它绝对定位在封面右下角，未拥有 = 琥珀黄、已拥有 = 绿色。原先用来替代"未拥有/已拥有"实心色块，
但 7 列紧凑卡片后它紧贴封面底边，看起来就是一块黄色背景；而卡片正文里已有
「购买已禁用 / 未拥有 / 已拥有」徽章表达同一信息。

**修复**：`_stateRibbon()` 不再输出该元素（函数与 CSS 保留，便于回滚）。

### 2. DLC 收藏封面全灰块的根因

`renderDlcGamesList()` 在**分组视图**分支调用 `renderDlcGrouped(content, pageItems)` 后直接 `return`，
而 `renderDlcGrouped()` 内部**从未调用 `bindRestrictedCoverLoaders`** —— 分片 append 的卡片没有任何
封面 loading/error 监听：

- `sglv-img-loading` 永远不会被摘除（骨架遮罩一直盖着）；
- 封面 URL 404 后也没有回退链，直接停在灰色空块。

**修复**：把绑定下沉到 `appendDlcCardsChunked()`，同步渲染与 rAF 分片两条路径在每批 append 后
都调用一次 `bindRestrictedCoverLoaders(grid)`（按 `data-bound` 幂等，只处理新节点）。
扁平视图、分组视图以及以后新增的调用方都会自动覆盖。

### 验证

- collection 单测 **152/152**（新增：`_stateRibbon` 两种状态均返回空、DLC 两条渲染路径都调用 binder）。
- 内联同步 / lib 同步 / CSS 块检查全绿，`node --check` 与 lint 无错误。

## v2.31.3（collection 2.9.4）—— 系列 / PS 会免 / Epic 赠送 卡片墙改竖版 7 列

### 改动

1. **默认卡片视图改竖版海报（2:3）+ 每行 7 列**
   系列分类详情、PS 会免、Epic 赠送三个 tab 的卡片容器从 16:11 横版改为 `aspect-ratio: 2/3`，
   网格新增 `sglv-card-grid-7`（`repeat(7, minmax(0, 1fr))`，gap 8px），卡片加 `sglv-poster-card`
   收紧内边距与字号。pageSize 48 → **49**（7×7 整排，不留半排）。
2. **封面获取逻辑不变，只把 poster 链改成竖版优先**
   新增 `unifiedCover({ preferVertical: true })`：poster 走
   `library_600x900_2x → library_600x900 → header.jpg`（与主脚本 `coverChainUrls('poster')` 一致），
   链尾仍是 header 横版兜底。其他 tab（绝版/锁区/DLC/捆绑包/Humble）继续走原横向链，零影响。
3. **binder 与初始链一致**
   wrapper 增加 `data-cover-prefer-vertical="1"`，`bindRestrictedCoverLoaders` 据此选择同一条竖版链，
   避免"初始 src 在竖版链、回退链却是横版链"导致一次 404 就直接跳横图。
4. **竖版铺满 / 横版 letterbox**
   竖版图 `object-fit: cover` 铺满 2:3 容器；拿不到竖版时链尾回退 header.jpg，`markLoaded` 打上
   `.sglv-img-wide` → `object-fit: contain` 完整显示、上下渐变留白，不裁切不变形。

### 验证

- collection 单测 **148/148**（新增：`preferVertical` 链首为 `library_600x900_2x`、链尾含 header 兜底、
  非 preferVertical 时仍为 `header.jpg` 起链、wrapper 带 `data-cover-prefer-vertical`）。
- 三个 tab 的网格/卡片类、7 列 CSS、2:3 容器、pageSize 49 静态断言全部通过；内联同步与 lint 全绿。

## v2.31.2（cover-fallback 2.0.3 / collection 2.9.3）—— 缓存复用与渐进式失效

**目标**：旧缓存必须继续可用；失效/刷新必须逐条、渐进，避免"升个版本就全量重爬"。

### 修复

1. **过期不再批量删除**（cover-fallback）
   180 天 TTL 只保留"新鲜期"语义，条目继续作为初始 src 使用：命中 → `recordGood` 刷新 ts（零成本续期），
   404 → 只让这一条走回退链。此前 `loadPersisted` 会一次性删除所有过期条目 → 半年后整库同时失效。
2. **LRU 500 → 2000**（cover-fallback）
   大库（1000+ 游戏）不再频繁淘汰仍在使用的 good URL（被淘汰意味着下次重吃 8-10 个 404）。
3. **负缓存真正接上**（cover-fallback）
   `_coverNeg` 早已定义却从未被使用 —— 链耗尽后每次渲染都重打 appdetails。现在按 `kind:appid` 收敛：
   网络失败 10min 重试、确认无资产 24h 重试。
4. **宿主 appdetails 负缓存**（主脚本）
   `_posterApiCache` 只存成功结果，新增 `_posterApiNeg`（10min）避免失败游戏每次渲染都打接口。
5. **collection API 负缓存**（collection）
   旧实现把 `''` 永久缓存 → 一次网络抖动让该 appid 整个会话拿不到 API 兜底；现在失败结果 10min 后重试。
6. **GOTY 持久缓存不再整表过期**（collection）
   旧版用 180 天容器 TTL，到期后 `cacheGet` 会整表丢弃 → GOTY 封面全部重爬。现在：
   先读原始值把"已过期但内容完好"的表恢复出来，并以 10 年容器 TTL 重写；条目失效交给
   "用一次自愈 + LRU 600"。
7. **横版封面统一归一 + 交叉读取**
   `markLoaded` / API 兜底按 URL 形态写槽位（竖版 → `poster`，横版 → `header`），不再按容器 kind 写；
   `coverGoodUrl` 横版类补 `header`/`capsule` 交叉读取；`restrictedCoverImg` 只读横版槽位（不再把竖版海报
   塞进 16:9 容器）。受限/PS/Epic/GOTY/主面板共享同一份横版 URL，并同步写回宿主共享缓存
   （`Host.recordPosterGood`）。
8. **读取侧只跳过垃圾**：仅丢弃 `data:` / `blob:` 条目，http(s) 条目一律保留复用。

### 兼容性

- 缓存键与格式不变（`sglv_cover_url_v2` / `sglv_bk_cover_map` / `sglv_goty_cover_good_v1`），
  **无需手动清缓存**；旧条目自动复用，失效逐条发生。

### 回归测试

- cover-fallback：55/55（新增"旧缓存复用 + API 负缓存不重复请求"）。
- collection：141/141（新增"横版归槽 + 宿主共享缓存写入"、"header/capsule 交叉读取"）。

## v2.31.1（cover-fallback 2.0.2 / collection 2.9.2）—— 封面加载全线失效修复

### 一句话结论

封面「越改越坏」不是 CDN 挂了，而是**同一条链上有 3 套加载逻辑互相抢 `img.src`**，再加上三态 wrapper 的选择器写错，导致回退链根本没跑起来。

### 根因（6 个叠加缺陷）

1. **双 error 链路抢 src（P0，主面板全部封面）**
   `coverImgTag` 同时输出内联 `onerror="_sglvPosterFallback(...)"` 和 `data-sglv-cover`（lib 的 `bindErrorHandler`）。
   一次 404 后：capture 阶段 `chainLoad` 先推进到 `chain[1]`，紧接着内联 `onerror` 调用
   `_sglvPosterFallback`，把 `img.src` 抢回去 → 立刻再次 error → `_posterImgToPlaceholder()` 把整个
   `<img>` 换成「无图片」div。链上后面本可成功的 URL 全被掐断。

2. **`_fetchCoverApiUrl` 的 API 兜底是假的（P0）**
   cover-fallback v2.0.x 的 `resolveCover()` 是纯同步实现（good 缓存 → 否则链首），**不做任何网络解析**。
   宿主却把它当 appdetails 兜底用 → 拿回来的 URL 就是刚 404 的那个链首，`img.src` 被重设成同一坏 URL，
   形成 `error → 同 URL → error` 死循环。现改为真实 appdetails 查询（in-flight 去重 + 只缓存成功结果）。

3. **collection 三态 wrapper 缺少 `data-cover-appid`（P0，五个 tab 的大海报/卡片视图）**
   `bindRestrictedCoverLoaders()` 用 `.sglv-img-wrapper[data-cover-appid]` 选择，而 `unifiedCover()` /
   `restrictedCoverImg()` 生成的 wrapper 只有 `data-appid` → **一个都匹配不到** →
   `sglv-img-loading` 永不摘除；而 `.sglv-wl-cover-img-wrap` / `.sglv-goty-cover-img-wrap` 下的
   `.sglv-wl-cover-img { opacity: 0 }` → 大海报视图整块空白。

4. **img 级别的 `sglv-img-loaded` 没人加（P0，collection 卡片视图）**
   `.sgc-panel .sglv-card-img { opacity: 0 }` 的显示态是 `.sglv-card-img.sglv-img-loaded`（img 级），
   旧实现靠内联 `onload` 添加；改为事件委托后只给 wrapper 加了类 → 卡片/列表封面全员透明。

5. **`chainLoad` 双 handler 推进 + 一次性锁不复位（P1）**
   同时挂 `img.onerror` 和 `addEventListener('error')`：同一次失败两套 handler 各推进一次，
   一次 error 跳过 2 个 URL；`img._sglvChainLoading` 从不复位，同一节点再次赋值 src 后彻底失效。
   且 `bindErrorHandler` 算了当前失败 src 却没用，链首往往是刚 404 的那个 URL，重设即再次失败。

6. **good 缓存形同虚设（P1）**
   宿主一直调用 `fb.recordGood()`，但 lib v2.0.0 根本没导出该 API；lib 自己只在调用方传 `onLoaded`
   时写缓存，而宿主全部没传 → 跨会话缓存永远是空的。`getCoverUrl` 还存在「写无 lang 键、只读 lang 键」
   的不一致，中文界面永不命中。另外 `data:` 占位图可能被写进持久缓存（下次直接把占位图当封面）。

### 修复

- **cover-fallback v2.0.2**：`chainLoad` 重写为单一状态机（只有一对 `addEventListener`）；新增
  `opts.skipUrl` 跳过刚失败的 URL；加载成功一律 `recordGood()`；成功/放弃时复位 `_sglvChainLoading`；
  新增 `recordGood()` 公共 API（只接受 http(s)）；`getCoverUrl` 先查 lang 键再回落无 lang 键；
  `loadPersisted` 启动时剪除 data:/blob: 与过期条目（读旧脏缓存也能自愈）。
- **collection 2.9.2**：`unifiedCover` / `restrictedCoverImg` 的 wrapper 补 `data-cover-appid`；
  binder 选择器同时兼容 `data-appid`；按初始 src 在链中的位置续跑；`markLoaded` 同时给 img 加
  `sglv-img-loaded` / `sglv-img-wide`；补上缺失的三态 wrapper 基础 CSS（loading 骨架、broken 占位层）；
  `unifiedCover` / `restrictedCoverImg` 复用宿主 `getPosterGood` 跨视图缓存；GOTY 缓存拒绝 data URI。
- **主脚本 2.31.1**：lib 接管时不再输出内联 `onerror`；`_fetchCoverApiUrl` 改走真实 appdetails；
  `_sglvPosterFallback` 在 lib 接管时直接返回、API 给不出新 URL 时直接占位（不再重设同 URL）；
  `recordPosterGood` / `getPosterGood` 拒绝非 http(s)。

### 回归测试

- `sglv-cover-fallback.lib.test.js`：52 项全绿（新增 recordGood 拒 data URI、lang 键回落、`skipUrl` 跳过）。
- `sglv-game-collection.lib.test.js`：132 项全绿（新增 binder 选择器 + loading→loaded 三态回归）。

## v2.31.0（lib 2.9.0）—— 年度大片视图切换失效 + 封面绑定时机缺陷

### P0 年度大片「大海报」视图切换没效果

**根因**：`renderGotyScroll` 的视图分支里，`cover` 与 `card` 两条路径**渲染结果完全相同**：

```js
} else if (gotyState.viewMode === 'cover') {
    body += '<div class="sglv-goty-grid">' + groupGames.map(renderGotyGridCard).join('') + '</div>';
} else {
    body += '<div class="sglv-goty-grid">' + groupGames.map(renderGotyGridCard).join('') + '</div>';
}
```

两行只差注释，连容器 class 和渲染函数都相同 —— 点按钮后 `viewMode` 确实变了，但输出像素级一致，用户看到的就是"切换没效果"。（代码注释里"4 列宽海报(这里保持 5 列小网格)"这句话本身就暴露了当初是打算做的，后来没实现。）

**修复**：新增 `renderGotyCoverCard()`，给 cover 视图独立的横向宽海报布局：
- 容器 `.sglv-goty-cover-grid`（`minmax(272px, 1fr)` 自适应列），卡片 `.sglv-goty-cover-card`；
- 封面比例 `460/215`（header.jpg 原生比例），`object-fit: cover` 铺满，不留黑边；
- 底部 68% 高度渐变遮罩 + 标题/拥有态/倒计时**叠加**在封面上（省掉独立正文区，卡片更紧凑）；
- 标题两行截断；已拥有卡片加绿边 + 左上角绿点；
- 未发售组里的"其余游戏"也跟随 viewMode 切换（此前无论什么视图都是 grid）。

### P0 封面绑定时机缺陷（GOTY）

**根因**：`bindRestrictedCoverLoaders(parent)` 原本写在 `renderGotyTab` 末尾，而年度大片的**视图切换 / 排序 / 年份筛选 / 分组折叠全部走 `renderGotySections → renderGotyScroll` 重渲染内容**。绑定先于内容生成执行，等于绑定了一个空容器 —— 首次进入（数据已缓存时）能出图，但**任何一次交互重渲染后，新卡片都不会加载封面**。这是上一版统一封面改造时埋下的位置错误。

**修复**：把绑定从 `renderGotyTab` 移到 `renderGotySections()` 末尾（`renderGotyScroll()` 之后），确保每次内容重渲染完成后再绑定新生成的 wrapper。

### 全面排查各 tab 封面切换与显示

对 9 个 tab 做了静态审计，逐一确认封面渲染点是否被绑定覆盖：

| tab | 绑定位置 | 覆盖状态 |
|---|---|---|
| 绝版 / 锁区 | `renderDelistedGamesList` / `renderBlockedGamesList` 内部 | ✅ |
| 捆绑包 | `renderBundleList` 内部 | ✅ |
| Epic / PS会免 | `renderEpicGamesList` / `renderPsplusGamesList` 内部 | ✅ |
| DLC | `renderDlcGamesList` 内部 | ✅ |
| 系列分类 | `renderSeriesDetailCommon` 内（三种详情入口共用） | ✅ |
| **年度大片** | ~~`renderGotyTab`~~ → **`renderGotySections`** | 🔧 本版修复 |
| Humble月包 | 用 24px `getGameIconUrl`（设计如此，非缺陷） | — |
| 供应商列表页 | 无游戏封面 | — |

审计结果：**34 个封面渲染调用点全部落在 10 个绑定调用覆盖的函数内**，无遗漏。

### 验证

- `node --check` lib + main 通过
- `inline-game-collection.js` 重跑（内联区 9799 → 9965 行）
- 双 sync 校验通过
- 版本号：lib `2.8.0` → `2.9.0`，主脚本 `2.30.0` → `2.31.0`

### P0 封面函数被 CSS 模板字符串吞掉（`unifiedCover is not defined`）

**根因**：本轮封面重构时，`unifiedCover` / `unifiedCoverChain` 两个函数**被误贴进了 `SGC_PANEL_CSS` 模板字符串内部** —— 该 CSS 块从第 343 行一路延伸到第 3010 行，函数落在字符串中间，等于被注释掉了。

隐蔽性极强，三道既有防线**全部漏判**：

- `node --check` 通过 —— 被吞的代码只是字符串内容，语法完全合法；
- `verify-*-inline-sync.js` 全部通过 —— libs / script_libs / user.js 内联三份副本**一模一样地坏掉**；
- 只有运行时才炸：`Uncaught ReferenceError: unifiedCover is not defined`，且报错行号与当前产物对不上（因大量代码被折进字符串，实际执行流与源码行号完全脱节）。

**影响面**：Epic 赠送（`epicPosterImg`）、PS 会免（`renderPsplusGamesList`）、供应商/系列（`seriesCoverImg`）三处封面渲染全部失效，年度大片封面链同步降级。

**修复**：把 98 行 JS 整块搬回 IIFE 模块作用域，CSS 前后两段保持原样、拼接顺序不变（避免影响层叠顺序）。

### P0 三处悬空引用（同批重构遗留）

| 位置 | 悬空符号 | 后果 |
|---|---|---|
| `renderPubModeSwitch` 刷新按钮 | `loadAllCollectionData` | 点刷新即抛 ReferenceError |
| `sglv:series-data-loaded` / `sglv:supplier-data-loaded` 事件回调 | `refreshPublisherTabContent` | 远程数据到位后界面不刷新 |
| `createMultiSourceLoader` | `gmFetch` / `nsKey` / `negCacheGet·Set·Clear` | 锁区 / 绝版 / 捆绑包**永远加载不出数据** |

`MultiSourceLoader` 那条最隐蔽：`gmFetch(...)` 同步抛错落在 Promise executor 内 → `load()` 永远 reject → 串行多源回退全部走不通；`negCache*` 则被 `try/catch` 吞掉，负缓存从未生效（源挂掉时反复重试风暴）。

CHANGELOG v2.9.0 那句「负缓存复用 lib 内 `negCacheGet` / `negCacheSet` / `negCacheClear`」描述的函数**从未被定义**——预期来自 `SGLVCore`。

**修复**：新增 `_mslNsKey` / `_mslNegGet·Set·Clear` / `_mslFetch` 五个辅助函数统一委托 `_C`（`SGLVCore`），缺失时安全降级；补回 `refreshPublisherTabContent`；刷新按钮改为按既有守卫条件直接调用 `Host.loadSeriesData(true)` + `Host.loadSupplierData(true)`。

### 缓存：封面与供应商/系列数据延长至 6 个月

| 缓存 | 原值 | 新值 |
|---|---|---|
| `GOTY_COVER_TTL`（lib） | 30 天 | **6 个月** |
| `CACHE_TTL.seriesData`（供应商 + 系列） | 7 天 | **6 个月** |
| `COVER_GOOD_TTL`（cover-fallback 跨会话 good URL） | 无过期（仅 LRU 500） | **补 6 个月过期** |

`COVER_GOOD_TTL` 是新增的收紧项：过期条目在 `loadPersisted()` 时剪除并从持久化容器清除，避免陈旧 URL 长期占 LRU 配额；游戏换封面后半年自动重新探测，无需用户手动清缓存。年度大作名单（`CACHE_TTL.goty`，6 天）维持不变。

### 工具链

- 重建 `test-scripts/inline-cover-fallback.js`（此前只存在于 `/tmp`，已丢失，导致 cover-fallback 内联区无法再生成）
- 新增 `test-scripts/verify-no-code-in-css-block.js` —— 零依赖守卫，按精确锚点定位 CSS 块边界，断言模板内不出现 JS 特征。补的正是上面那个 `node --check` + sync 双双漏判的盲区

### 验证

- `node --check`：两个 lib + 主脚本全部通过
- AST 自由变量扫描（acorn）：两个 lib **零悬空引用**；主脚本产物 2.4MB **零悬空引用**
- jsdom 运行时测试：9 个 tab 渲染函数 + 封面链 + 事件回调共 **12/12 通过**；反向对照确认修复前版本会被同一套测试判失败
- 缓存行为测试 **13/13 通过**：5 个月前条目命中、7 个月前条目过期剪除
- 双 sync 校验 + shelf/ptw-inline/ptw-tdz 校验通过
- `verify-ptw-bridge.js` 的 54 项失败与 `verify-ptw-{contract,deps,integrity}.js` 的 `Cannot find module 'acorn'` 均为**既有故障**，已用 HEAD 版本对照确认与本次改动无关

## v2.30.0（lib 2.8.0）—— 全面排查并根治封面加载顽疾 + 工具栏整合

用户反馈：Epic 赠送「大海报视图」一张封面都加载不出（网格/列表视图正常），PS 会免同样；要求全面排查封面问题。另一诉求：锁区/绝版的筛选与分页操作栏合并为一行。

### P0 封面加载顽疾的三个叠加根因

用户提供的三视图对比是决定性证据：**同一批 appid，网格视图能出图、列表视图能出图，只有大海报视图全挂**。这排除了数据问题和网络问题，把范围锁死在"这几个 tab 特有的渲染路径"。逐步排查出三个叠加原因：

**① 一次性锁不可复位（主因）**
`_sgcvChainFallbackImpl` 首次进入时置 `img._sglvChainLoading = 1` 且**永不复位**。同一 appid 在视图间切换（网格 → 大海报 → 网格）时，第二次 `onerror` 直接被锁死，`chainLoad` 永不执行 → 图片永远停在坏 src 上。用户"切到大海报视图"恰好精确触发这条路径，这解释了为什么只有该视图挂。

**② kind 缓存污染**
网格视图写入的是竖版 good URL（`recordPosterGood(appid, url, 'poster')`），大海报视图按 `'capsule'` 读缓存时被 `_sgcvUrlMatchesKind` 判为"方向不符"而丢弃，于是既拿不到缓存，又被迫走链首的 `library_hero`（对非新游戏命中率低）。

**③ 跨上下文 inline onerror**
这些 tab 的回退全部依赖挂在 `unsafeWindow` 上的 `_sglvChainFallback` / `_sglvPsCoverFallback`。PS 会免最严重 —— 它**每次渲染都用循环拼出 12 层嵌套的 `this.src='...';this.onerror=function(){...}` 字符串**塞进 inline onerror，还叠加 `_sgcvCoverRace` 竞速。内联属性里的多层闭包极易被 CSP 或扩展拦截，一旦拦截，`onerror` 就是个 undefined 函数，图片静默停在坏 src 上（无任何可见错误）。

### 统一封面方案

新增 `unifiedCover(appid, name, kind, opts)` + `unifiedCoverChain(appid, kind)`，**8 个封面函数全部改走它**：

| 函数 | 改造前 | 改造后 |
|---|---|---|
| `seriesCoverImg` | coverGoodUrl + inline onerror | `unifiedCover(appid, name, 'poster'/'hero')` |
| `seriesCapsuleImg` | coverGoodUrl + inline onerror | `unifiedCover(..., 'capsule')` |
| `psplusPosterImg` | **12 层嵌套 onerror + CoverRace** | `unifiedCover(..., 'poster')` |
| `psplusCapsuleImg` | **12 层嵌套 onerror + CoverRace** | `unifiedCover(..., 'capsule')` |
| `epicPosterImg` | coverGoodUrl + inline onerror | `unifiedCover(..., 'poster')` |
| `epicCapsuleImg` | coverGoodUrl + inline onerror | `unifiedCover(..., 'capsule')` |
| `dlcPosterImg` | `Host.posterImg` | `unifiedCover(..., 'poster')` |
| `dlcCapsuleImg` | `Host.capsuleImg` | `unifiedCover(..., 'capsule')` |

统一后的特性：
- **回退链按 kind 分层**：`hero` 走 library_hero 超宽链（系列视图用），`poster`/`capsule` 走横向 header 链（命中率最高）+ capsule 兜底；
- **`bindRestrictedCoverLoaders` 扩展到多 kind**，链索引在闭包里，**无跨上下文依赖、无一次性锁、每次渲染重新绑定**；
- PS 独占游戏（无 appid）保留 PS 蓝色专属占位 —— 那是有意义的设计，不是降级。

**清理的死代码**：
- lib 侧：`blockedPosterImg` / `blockedCapsuleImg`（锁区已改走 `makeRestrictedCard`）、`epicCapsuleImg` 定义端；
- 主脚本侧：`psplusPosterImg` / `psplusCapsuleImg`（无任何调用方，也未挂到 `CollectionHost`）；
- `_sglvChainFallback(this)` / `_sglvPsCoverFallback(this)` 在 lib 中的使用点已清零。

**补齐绑定调用**：Epic / PS会免 / 系列分类 / 年度大作 / DLC 五个 tab 在渲染后调用 `bindRestrictedCoverLoaders` —— 这是统一方案能生效的必要条件（此前只有锁区/绝版/捆绑包调了）。

### 工具栏整合

锁区与绝版的分页器从**独立一行**移入工具栏右侧，与搜索/排序/视图切换/刷新同处一行：
- 新增 `.sglv-toolbar-spacer` 弹性占位，把左侧控件与右侧分页推到两端（core 已有 `.sglv-toolbar .sglv-pagination { margin-left: auto }`，spacer 作双保险并避免双重间隙）；
- 绝版的加载骨架态工具栏也补上分页位，数据到达时无需重排；
- 锁区的「更新: 2026-08-10」状态文本与分页之间留出间距。

### 大海报视图容器适配

五处从裸 `<img class="sglv-wl-cover-img">` 改为 `.sglv-img-wrapper` 三态结构后，补齐容器规则：
- `.sglv-wl-cover-img-wrap .sglv-img-wrapper` 绝对定位撑满父容器（父容器有 `aspect-ratio: 460/215` 定高）；
- 大海报视图用 `object-fit: cover`（该视图存在的意义就是放大展示横图，用 `contain` 会留大片黑边）；
- 该视图**隐藏 spinner**（大图上转圈很扎眼），只保留淡骨架。

### 验证

- `node --check` lib + main 通过
- `inline-game-collection.js` 重跑（内联区 9862 → 9799 行，删除死代码后净减少）
- 双 sync 校验通过
- 统计：`unifiedCover` 调用点 10 处、`bindRestrictedCoverLoaders` 9 处、旧 inline onerror 残留 **0**
- 版本号：lib `2.7.0` → `2.8.0`，主脚本 `2.29.0` → `2.30.0`

## v2.29.0（lib 2.7.0）—— 捆绑包改为「进包内容墙」

用户反馈捆绑包卡片"主游戏封面是干扰项、DLC 太小看不清"。本版反转信息层级：**捆绑包的价值在于包里有什么，主游戏退为上下文**。

### 信息层级反转

**旧结构**（截图实证的问题）：卡片顶部是主游戏大封面（加载不出来时是一块空白），下方是 5 行 24px 社区图标 + 文字的 DLC 列表。结果是主游戏占了最大的视觉面积却信息量最低，DLC 的美术资源被压到看不清。

**新结构**：
```
┌────────────────────────────────┐
│▌ Mortal Kombat 11      976310  │  ← 标题条（已拥有=左侧绿条）
│  📦179 进包 · 36 DLC           │  ← 元信息
├────────────────────────────────┤
│ ┌──────┐┌──────┐┌──────┐      │
│ │ DLC1 ││ DLC2 ││ DLC3 │      │  ← 3 列 DLC 封面墙
│ └──────┘└──────┘└──────┘      │
│ ┌──────┐┌──────┐┌──────┐      │
│ │ DLC4 ││ DLC5 ││ DLC6 │      │
│ └──────┘└──────┘└──────┘      │
│      ▾ 展开其余 31 个          │
└────────────────────────────────┘
```
- **删掉主游戏封面区**，主游戏名 + appid + 进包次数压缩进顶部标题条（两行）；
- **DLC 封面墙成为卡片主体**：3 列 × 2 行 = 6 个 tile，每个 tile `aspect-ratio: 16/10` 走 `restrictedCoverImg` 取真实 `header.jpg`（旧版 24px 社区图标完全读不出美术细节）；
- 每个 tile 右下角显示进包次数角标（琥珀色，带毛玻璃），已拥有 DLC 左上角加绿点；
- 已拥有的主游戏：标题条左侧 2.5px 绿色渐变标记条；
- 主游戏本体直接进包、无子 DLC 时，用单 tile + "本体进包"角标保持卡片完整。

### 交互与细节

- **展开按钮改 ghost 风格**：旧版是白底黑字的系统按钮样式（截图里非常刺眼），改为半透明蓝底 + 细边框 + caret 图标，展开时 caret 旋转 180°、按钮转为收起态样式；
- **搜索命中可视化**：命中的 DLC tile 加琥珀色描边 + 外发光（此前只有文字高亮，封面墙里几乎看不出命中的是哪个）；
- **tile hover**：缩放 1.07 + 蓝色描边 + 投影，z-index 提升避免被相邻 tile 裁切；
- **未知名 DLC 不再显示 "App 73032" / "DLC 347150" 这类占位文案**：改用空名 + appid 作 tooltip，卡片上只显示封面（与真实 DLC 视觉一致），数据层同步调整；
- 网格列宽从 `minmax(135px, 1fr)` 改为 `minmax(232px, 1fr)` —— 3 列 tile 需要足够宽度才能看清封面；
- 卡片不再整卡可点（`cursor: pointer` 移除），只有标题条和 tile 可点，避免误触。

### KPI 改 HERO

捆绑包 KPI 从 3 张小卡改为与锁区/绝版同款的 HERO 仪表盘（左大数字 + 进度条 + 双联 scope 卡 / 右区占比条）。捆绑包无"分类"维度，右区改放两个规模指标：**进包 DLC**（紫色）/ **累计进包次数**（琥珀色）的占比条。

### 清理

- 删除已废弃的 `.sglv-bundle-dlc-list` / `-item` / `-name` / `-more` 共 6 条 CSS；
- 绑定改用 `bindRestrictedCoverLoaders(content)`（v2.7.0 的新函数），与锁区/绝版一致。

### 验证

- `node --check` lib + main 通过
- `inline-game-collection.js` 重跑（内联区 9496 → 9735 行）
- 双 sync 校验通过
- 版本号：lib `2.6.0` → `2.7.0`，主脚本 `2.28.0` → `2.29.0`

## v2.28.0（lib 2.6.0）—— 修复 v2.27.0 引入的封面全挂回归 + 质感打磨

### P0 封面全挂回归（v2.27.0 自身引入的 bug）

**根因**：v2.27.0 把回退链塞进 inline `onerror`，用 `.replace(/\d+/, ci)` 拼下一个 URL。这是个致命错误 —— **appid 本身含数字，`replace` 会把 appid 替换成链索引**：

```
chain[5] = https://cdn.cloudflare.steamstatic.com/steam/apps/4736920/capsule_467x181.jpg
.replace(/\d+/, 1) → https://cdn.cloudflare.steamstatic.com/steam/apps/1/capsule_467x181.jpg
```

于是第一次 onerror 就把 appid 打成 `1`，后续 5 次回退全部请求 `apps/1`、`apps/2`… 这些当然全是 404，**永远走不到链尾的 API 兜底**。表现就是截图里的「所有封面都变成灰色 Steam 图标」—— 因为连正确的那次初始加载失败后，也没有任何一次能救回来。

**修复**：放弃 inline 字符串拼接，改为「渲染时输出干净标记 + 渲染后统一绑定事件」：
- `restrictedCoverImg` 只输出 `<img src="chain[0]">` + `data-cover-appid` / `data-cover-blocked` 标记，HTML 里不含任何拼接的 JS；
- 新增 `bindRestrictedCoverLoaders(root)`：渲染后扫一遍未绑定的 wrapper，用 `addEventListener('error')` 维护闭包内的链索引，**直接取 `chain[ci]`，不存在字符串替换的坑**；
- 每次渲染列表后调用（`syncRestrictedCoverStates` 改为它的薄封装，3 个调用点无需改名）；
- 链穷尽 → `fetchCoverFromApi(appid)` 兜底 → 仍失败才 `markBroken()`；
- 绑定时顺带处理 `img.complete` 已为 true 的情况（HTTP 缓存命中导致 onload 早于绑定）；
- `data-bound` 标记保证每个 wrapper 只绑定一次，翻页重渲染不会重复挂监听。

静态验证（appid 4736920）：6 个链 URL 的 appid 全部正确推进；旧实现在第一次 onerror 就产出 `apps/1/`。

### 质感打磨

**卡片**
- 边框改半透明 `rgba(255,255,255,0.055)`，底色改上下微渐变，hover 时 `translateY(-3px)` + 双层阴影（`0 8px 22px -6px` 投射阴影 + `0 0 0 1px` 内发光边）；
- 卡片顶部加 1px 受光高光（`::before` 居中渐变线），底部封面区加 26px 渐隐，让横图与正文衔接自然；
- 游戏名改两行截断（`-webkit-line-clamp: 2`）并锁定 `min-height: 29px`，保证同行卡片正文基线对齐；appid 用 `tabular-nums` 且降到 50% 透明度；
- 两栏 meta 上加分隔线（`border-top`），左栏 `flex: 1 1 auto` 自适应、右栏 `flex: 0 0 auto` 固定，数字全部 `tabular-nums` 对齐；
- 网格间距 10px → 12px，给 hover 抬升留呼吸空间。

**HERO**
- 底色改双层：左上角径向蓝光 + 深蓝渐变，叠一层 14px 网格纹理（`mask-image` 向左淡出）呼应 Steam「库」的隐喻；
- 主数字 34px → 38px，改用渐变文字填充（`background-clip: text`）+ `tabular-nums`；
- 进度条 4px → 6px，内阴影凹槽 + 填充端发光；
- scope 卡 active 态改渐变底 + 内外双层描边；类型行 hover 右移 2px，active 加左侧 2px 蓝色标记条。

**占位与骨架**
- broken 占位从 34px 粗笨图标 → 26px 细线图标（1px 边框 + 低透明度），底纹改 45° 细斜纹，标签字号降到 9px / 50% 透明度；
- 锁区 broken 占位同步细化（红框 + 弱化填充）；
- 骨架扫描线角度 90° → 100°，spinner 从 2px 描边降到 1.5px，尺寸 22px → 20px，整体更克制。

### 验证

- `node --check` lib + main 语法通过
- `inline-game-collection.js` 重跑（内联区 9147 → 9496 行）
- `verify-game-collection-inline-sync` / `verify-game-collection-lib-sync` 通过
- 版本号：lib `2.5.0` → `2.6.0`，主脚本 `2.27.0` → `2.28.0`

## v2.27.0（lib 2.5.0）—— 锁区/绝版视觉重构 + 封面加载重写

用户实测反馈：锁区/绝版卡片出现不可读的实心色块、封面大面积加载失败（仅区域变体和好评500能出图）、筛选区有两个「全部」、顶部 HERO 被压扁铺不满浮窗宽度。本版参考 `steam-friend-manager-1.5.3.js`（`dashLoadPosterImg` + `dashChainLoad` + `tryZhImage`）与 `steam-activity-modern.user.js`（`coverChainUrls` + `fetchCapsuleFromAPI`）重写封面层，并重构卡片版式与顶部 HERO。

### P0 封面加载失败（绝版最严重）

**根因**：绝版 tab 的卡片一直传 `coverHtml = Host.posterImg(...)`，**完全绕开了 v2.6.0 新写的 `restrictedCoverImg`**，仍在走旧的长链——而旧链把 8 个竖版 `library_600x900` URL 放在前面（4 CDN × 2 变体），`header.jpg` 排在第 9 位。绝版收录的几乎全是 2015 年前的老游戏，Steam 早已不再为其生成竖版 library 资产，这 8 个 URL 必然逐个 404，串行等待把首屏拖到数秒后才落到 header，表现为「封面加载失败」。区域变体和好评500能出图，是因为它们收录的是较新的游戏，竖版图仍存在。

**修复（重写 `restrictedCoverImg`）**：
- **链首换成横向 `header.jpg`** —— 这是 Steam 对所有已发售游戏的通用横图，命中率接近 100%，符合参考实现的 `dashLoadPosterImg` 做法（链首即 header）；
- **链长从 12 收敛到 6**（4 CDN × header/capsule 各一）；
- **新增 appdetails API 兜底**：`api/appdetails?appids=<id>&filters=basic` 同时返回 `capsule_image` 与 `header_image`，是老游戏/非英语区游戏唯一可靠取图途径。带 in-flight 去重（同 appid 只打一次接口）+ 8s 超时，结果进内存缓存；
- API 兜底函数通过 `window.SGLVCollection._fetchCoverFromApi` 暴露，供 inline `onerror` 调用；
- 成功 URL 统一写 cover-fallback `recordGood`，下次链首命中，省掉全部探测请求；
- 绝版卡片删掉 `coverHtml` 覆盖，让 `makeRestrictedCard` 走默认的 `restrictedCoverImg`。

### 卡片版式重构

- **封面改 letterbox**：容器比例从 `2:3` 改为 `16:11`（接近 header.jpg 的 460:215），`object-fit: cover` → `contain`，横向图完整显示不再硬裁主体（此前把横图裁成竖版，游戏 LOGO 常被切掉）；
- **移除不可读实心色块**：状态从信息区里的实心「未拥有/已拥有」色块改为**封面右下角的斜切色带** —— 未拥有=琥珀（`#f59e0b`，`clip-path` 斜切 + 辉光），已拥有=绿色细带（次要）。卡片因此省下一整行，信息区得以压成两栏；
- **两栏 meta**（`.sglv-card-meta2`）：左栏 = 分类徽章 + 拥有态文字（10px 无边框纯文字），右栏 = 数值/日期（拥有率、下架日期、游玩时长）。右栏数值用 `tabular-nums` 对齐；
- 绝版右栏从 4 项精简到 3 项（游玩时长/拥有率/下架），避免撑成三行；列表视图保留更多项（横向空间充裕）；
- 游玩时长从封面 overlay 移到右栏 —— overlay 会与新的状态斜切带抢右下角位置。

### 顶部 HERO 重设计

**旧设计的问题**：一行 7 张等宽小卡横排，每个数字视觉权重相同，浮窗再宽也铺不满（大片留白），且"哪类占多数"完全看不出来。

**新设计**：左大右小的仪表盘结构（`makeRestrictedHero`），`flex: 1 1 auto` 让右区吃掉全部剩余宽度，天然铺满任意浮窗宽度；窄浮窗（<720px）自动纵向堆叠。
- 左区：`34px` 800 字重主数字 + 已收集进度条 + 「在库/未拥有」双联 scope 卡；
- 右区：类型占比条形列表（色点 + 名称 + 占比条 + 数量 + 百分比），`font-variant-numeric: tabular-nums` 保证数字列对齐；
- 取代 `makeRestrictedCardsRow`（已移除，连带移除 `.sglv-metric-*` 一整套小卡 CSS）。

### 筛选区去重

锁区此前有**两个「全部」**：KPI 行的 scope 卡「全部」+ 筛选栏 ownFilter「全部」（v2.26.0 已删筛选栏，但 HERO 里又出现 scope=「全部」）。现在 HERO 主数字本身即代表「全部」，scope 卡只保留「在库/未拥有」；**点击左侧主数字区一键清空所有筛选维度**（锁区清 `ownFilter`+`catFilter`，绝版清 `subFilter`+`typeFilter`），替代原先需要分别点两个「全部」的操作。

### 其他

- 搜索高亮改为左标记 + 淡底（`inset box-shadow` 左描边），避免整块文字被底色吃掉；
- 移除死代码 `makeRestrictedCardsRow` 与 `.sglv-metric-*` 系列 CSS；
- 引擎同步：`inline-game-collection.js` 重跑（内联区 8992 → 9147 行），双 sync 校验通过；
- 版本号：lib `2.4.0` → `2.5.0`，主脚本 `2.26.0` → `2.27.0`。

## v2.26.0（lib 2.4.0）—— 修复捆绑包无法加载数据 + 界面层级收敛

用户实测反馈：捆绑包 tab 显示「暂无进包数据」且 KPI 全 0；锁区 / 绝版 tab 筛选控件重复堆叠、封面大面积空白、类型徽章变成实心色块。本版集中修复这三类问题。

### P0-1 捆绑包无法加载数据（硬 bug）

**根因**：捆绑包数据源（Barter.vg bundle 数据库，`bundleDbData`）**只有「我的库存」tab 会触发加载**，捆绑包 tab 只能被动消费 `Host.getBundleCount()`——而该函数在 `bundleDbData === null` 时恒返回 0。两者叠加的结果是：**用户不先进「我的库存」tab 而直接点捆绑包 tab，必然得到空列表**。此外宿主桥接表里根本没有暴露 `loadBundleDatabase`，收藏模块想主动加载也无从下手。

**修复**：
- 主脚本 `CollectionHost` 补两个桥接：`isBundleDbReady()`（判断就绪）与 `loadBundleDatabase`（主动触发）；
- lib 新增 `ensureBundleDbReady()`：未就绪则主动 `await Host.loadBundleDatabase()`，就绪则直接返回（秒开）；
- `renderBundleTab` 入口改为 `ensureBundleDbReady()` → 必要时补 `loadDlcDatabase()`（进包数据依赖 DLC 反向映射）→ 再 `buildBundleData()`，全链路 Promise 化，容器已卸载时自动跳过；
- `bundleState` 新增 `loading` / `loadError` 两态，`renderBundleList` 按 加载中 → 失败 → DLC 未就绪 → 构建骨架 → 空态 顺序判断，加载中显示不确定进度条，失败/空态都给「重试」按钮走 `reloadBundleDb()`。

### P0-2 锁区 tab 筛选控件重复

**根因**：v2.25.0 引入 KPI 卡片行后，旧的 `.sglv-filter-bar`（ownFilter 3 键 + catFilter 6 键）没有移除，与 KPI 卡片行表达同一组筛选维度，形成「顶部 KPI + 下方筛选栏」双排。

**修复**：删除整个筛选栏与两处 `querySelectorAll` 监听，改用 KPI 行事件委托（`data-blocked-scope` / `data-blocked-type`），scope 与 type 两组维度都在 KPI 卡片上切换（再次点击同一卡回到「全部」）。同时修正 `catFilter`（`purchase` / `topRated`）与 typeKey（`purchase_disabled` / `top_rated`）的历史命名不一致导致的 active 态错位。

### P0-3 绝版 tab 五层筛选 UI

**根因**：绝版 tab 叠加了 5 层控件——KPI 行 / 类型徽章汇总栏 / 独立进度条 / 工具栏类型按钮组 / 工具栏拥有状态按钮组，后三层与前两层表达同一组维度。

**修复**：收敛为 2 层——① KPI 卡片行（3 scope + 5 类型，可点即筛选）② 工具栏（搜索 / 排序 / 视图切换 / 刷新）。移除分类汇总徽章栏、独立进度条、两组按钮及其全部监听，新增 `renderDelistedTabKpi(el)` 供筛选后整体重算 KPI 行（scope 变化会改变各类型卡的可见计数，仅切 class 不够）。

### P1 封面大面积空白 + 徽章实心色块

**根因 1（封面空白）**：`restrictedCoverImg` 同时用 `loading="lazy"` 和 `opacity: 0`。视口外的图片永不触发 `onload`，wrapper 就永远停在 `sglv-img-loading`；而内联 `onerror` 动态写 `innerHTML` 的兜底层，在 `onload`/`onerror` 都丢失的缓存竞态下完全不出现 → 表现为「一片空白方块」。

**修复**：
- 去掉 `loading="lazy"`，改为常驻 `.sglv-img-fallback-layer` 兜底层（CSS opacity 控制显隐，不依赖 JS 写 innerHTML），任何时刻都有可辨识占位；
- 新增 `syncRestrictedCoverStates(root)`：列表渲染后统一扫描，对 `img.complete && naturalWidth > 0` 的补 `sglv-img-loaded`，把「onload 早于监听器挂载」的竞态补回来；
- broken 态 `onerror` 改为在 wrapper 上切类（不再 `remove()` img），锁区走 `isBlocked: true` 显示红色锁占位；
- 游玩时长浮层 `z-index` 提到 4，避免被骨架伪元素（z-index 2/3）盖住。

**根因 2（实心色块）**：`makeRestrictedCard` / `makeRestrictedListItem` 把 `typeColor` 同时用作徽章的 `background` 和 `color`，得到 `background:#fb923c; color:#fb923c` 的同色实心块，文字完全不可见。新增 `_badgeColors(hex)` 做实色 → `rgba(x,y,z,0.15)` 背景 + 实色文字 + `rgba(...,0.3)` 描边的转换。

### P1 捆绑包卡片等高 + DLC 折叠

- 网格改用 `.sglv-card-grid-fixed`（`grid-auto-rows: 1fr` + flex 列布局），同行卡片等高，消除 DLC 数量差异造成的高度参差与翻页整页跳动；
- DLC 预览上限仍为 5 条，超出部分收进 `#sglv-bundle-dlc-<appid>` 折叠容器，配「展开其余 N 个 / 收起」按钮（事件委托，避免上千监听器）；
- 卡片封面改用 `restrictedCoverImg`（此前仍走旧 `Host.posterImg`），与绝版 / 锁区视觉统一；
- 新增 `.sglv-bundle-state`（加载中 / 失败 / 空态居中区）、`.sglv-progress-indeterminate`（不确定进度条动画）、`.sglv-bundle-dlc-toggle` 样式。

### 其他

- 删除已无引用的 `syncBlockedFilterBtns` 实体、`.sglv-delisted-summary-badge` / `.sglv-delisted-type-btn` / `.sglv-delisted-sub-btn` 的 focus-visible 样式；
- 引擎同步：`inline-game-collection.js` 重跑（内联区 8790 → 8992 行），`verify-game-collection-inline-sync` / `verify-game-collection-lib-sync` 均通过；
- 版本号：lib `2.3.0` → `2.4.0`，主脚本 `2.25.0` → `2.26.0`。

## v2.25.0（lib 2.3.0）—— 重构第二三四五步 + Humble 专项

承接 v2.24.0 的受限游戏板基础组件，本版完成封面层重构 / 标签页壳基础设施 / 数据加载层抽象 / 捆绑包 + Humble 专项改造。所有改动都建立在模块 1 的 `makeRestrictedCard` / `makeRestrictedListItem` / `makeRestrictedCardsRow` 之上。

① **三态封面 + 中文封面（模块 2）**：
   - 新增 `restrictedCoverImg(appid, name, kind, opts)` —— 仿 friend-manager `dashLoadWidePosterImg` 模式，三态切换：`.sglv-img-wrapper` 默认 `.sglv-img-loading`（渐变骨架 + 22px spinner 旋转）、`img.onload` 切到 `.sglv-img-loaded`（淡入 0.25s）、`img.onerror` 走 cover-fallback `chainLoad` 全链接管，二次失败切到 `.sglv-img-broken`（碎图占位）。
   - 锁区特殊占位（红色锁图标 + 红色背景渐变），绝版用通用占位（灰色图标 + 文字"无封面 / 绝版游戏"）。
   - 跨会话缓存（cover-fallback `getCoverUrl`）→ 多 CDN 链首 → 链式 onerror fallback → 成功 URL 写回 `recordGood` → 持久化跨会话缓存。后续访问秒开。
   - `makeRestrictedCard` 默认走 `restrictedCoverImg`（`isBlocked: false`），锁区调用时传 `isBlocked: true`。
   - 新增 CSS：`.sglv-img-wrapper` + `.sglv-img-loading`（含 `@keyframes sglv-img-skeleton` 渐变骨架 + `sglv-img-spin` 旋转）+ `.sglv-img-loaded` + `.sglv-img-broken`（含锁区变体 `.sglv-img-broken-blocked`）共 8 条。
   - **未做**：方向门控（`_sgcvIsVerticalUrl` / `coverVerticalMissing` / `_sgcvCoverRaceImpl` 等）**保留**——它们仍被 PS / Epic / GOTY 等未在本次重构范围的 tab 使用，**不破坏**；新组件 `restrictedCoverImg` 已不依赖它们（直接走 `coverChainLang`）。

② **标签页壳基础设施（模块 3.1）**：
   - 新增 `createCollectionTabShell({ parent, tabId, kpiHtml, toolbarHtml, filterBarHtml })` —— 通用壳工厂，返回 `{ wrap, kpi, toolbar, content, pagination }` 五个 DOM 引用。
   - 暂未接入现有 4 个 tab（绝版 / 锁区 / 捆绑包 / Humble）—— 这些 tab 现有 `sglv-toolbar` / `sglv-content` / `sglv-pagination` 结构已统一，差异在子内容（搜索框 / 排序下拉 / 视图切换 / 筛选栏 / 刷新按钮等），全切 shell 函数会引入大量 callback 配置反而降低可读性。本次只交付**基础设施**，**给后续模块化重构留接口**。

③ **多源数据加载器（模块 4.1）**：
   - 新增 `createMultiSourceLoader({ key, sources, parse, ttl, negCacheTtl, onUpdate })` —— 抽象"跨会话缓存 → 后台静默刷新 → 串行多源回退 → 负缓存"通用组件。
   - 实例方法：`load(force)` 返回 Promise（带 `fromCache: true/false` 标识）、`getCache()` 同步取、`clearCache()` 清空（含负缓存）。
   - 内部基于 `SGLVCore.IDB` + `_C_IDB` + `PERM_CACHE_PREFIX` 持久化层；负缓存复用 lib 内 `negCacheGet` / `negCacheSet` / `negCacheClear`。
   - 暂未接入锁区 / 绝版 / 捆绑包——这三者现有加载逻辑已能工作，**接入是优化项不是必需**。本次只交付**通用抽象**，未来新数据源（如 PSN 限免 / Epic 国区等）可直接调用。

④ **捆绑包专项（模块 5.1 + 5.2）**：
   - **DLC 子项加 24x24 封面**（`.sglv-bundle-dlc-icon`）—— 用 `Host.getGameIconUrl` 社区图标 CDN，失败 `style.display='none'` 兜底。
   - **搜索高亮**（`.sglv-highlight` 黄色背景 + 黄色文字）—— 父游戏名匹配 + DLC 名匹配双层高亮，匹配项一眼可见。
   - 现有 `sglv-bundle-dlc-item` CSS 加 `!important` 锁定 padding（防止外层覆盖），新增 `.sglv-bundle-dlc-icon` 24x24 圆角样式。

⑤ **Humble 专项（v2.4.0 完成 Humble tab 重构）**：
   - **月卡顶部加 3-5 个游戏缩略**（`.sglv-humble-game-thumbs`）—— 48x48 缩略图，已拥有游戏加绿色边框 + ✓ 角标，剩余数量显示 `+N` 占位。
   - **`<details>` 展开行升级** —— 每行加 24x24 小封面（`.sglv-humble-row-icon`）+ 拥有/未拥有徽章（`✓` / `·`）+ 搜索高亮（命中游戏名加 `.sglv-highlight`）+ appid 链接。
   - **批量展开 / 收起** —— 工具栏新增两个按钮 `#sglv-humble-expand-all` / `#sglv-humble-collapse-all`，一键全开 / 全关所有 `<details>`。
   - **KPI sub 文本填充** —— 之前 "游戏数" 和 "未拥有" 两个卡的 sub 文本是空的（line 8457 / 8467），分别填"历年总数"和"待探索 N%"，布局平衡。
   - **lib metadata 修复** —— 新增 `@resource humbleChoiceData https://fastly.jsdelivr.net/.../Humble_Choice.json`（之前 lib 单独发布 / `@require` 模式时会因 `@resource` 缺失导致 Humble tab 显示空态）。
   - 新增 CSS：`.sglv-humble-month-card` + `.sglv-humble-game-thumb` + `.sglv-humble-game-thumb-mark` + `.sglv-humble-game-thumb-more` + `.sglv-humble-row` 等共 18 条。

⑥ **版本号**：lib `2.2.0` → `2.3.0`，主脚本 `2.24.0` → `2.25.0`。`@resource humbleChoiceData` 同步加到 lib metadata。

⑦ **工程同步**：`inline-game-collection.js` 重跑（主脚本内联块 8162 → 8790 行，+628 行新代码），`verify-game-collection-inline-sync` ✅ 同步，`verify-game-collection-lib-sync` ✅ 同步，`node --check` lib + main 全绿。

**未做（留给后续版本）**：
- 锁区 `loadBlockedApps` + 绝版 `_refreshDelistedFromRemote` 接入 `MultiSourceLoader`（已有抽象，调用侧需要分别适配 + 回归测试，工作量大）
- 现有 4 个 tab 接入 `createCollectionTabShell`（同上）
- 移除方向门控过度工程（PS / Epic / GOTY 仍依赖，先放一放）
- 封面"宽图 letterbox"效果（之前 `_sgcvPosterOnloadAttr` 里的 `sglv-img-wide` 检测，本次未迁移到新组件）

## v2.24.0（重构第一步：受限游戏板基础组件）

**重构（游戏收藏 · 受限游戏板基础组件，参考 steam-friend-manager 分层）** —— 绝版 / 锁区 两个 tab 共用的"受限游戏板（已知受限游戏 ∩ 我的/好友游戏库）"抽象为 4 个 lib 级通用函数，替代每个 tab 各自维护一套内联模板字符串；同时把锁区的三视图（card / cover / list）合并为两视图（去掉冗余的 cover viewMode）；

① **lib 端新增 4 个通用函数**（`sglv-libs-game-collection.lib.js`）：
   - `makeRestrictedBoardData(sourceEntries, restrictedList, opts)` —— 数据层，把"来源游戏 ∩ 受限数据库"标准化为 `{owned, missing, allApps, total}`，仿 friend-manager `buildDelistedBoardData`；
   - `makeRestrictedCardsRow(opts)` —— KPI 行，仿 friend-manager `makeDelistedCardsRow`，统一"总数 / 拥有 / 未拥有 + 类型筛选"卡片样式（`.sglv-metric-row` / `.sglv-metric-card`），active 态 + 点击事件由调用方处理；
   - `makeRestrictedCard(opts)` —— 卡片视图单卡，仿 friend-manager `makeDelistedCard`，统一"封面 + 名称 + 类型徽章 + 拥有徽章 + meta 项"结构（`.sglv-game-card` + `.sglv-type-badge`），Host.posterImg / 游玩时长 overlay 都通过 `coverHtml` 自定义传入；
   - `makeRestrictedListItem(opts)` —— 列表视图单行，统一"图标 + 名称 + 类型徽章 + meta 行 + 右侧操作区"结构（`.sglv-list-item` + `.sglv-list-actions`）。

② **绝版 tab 接入**：`renderDelistedGamesList` 内部用 `makeRestrictedCard` / `makeRestrictedListItem` 替换两段 100+ 行内联模板字符串（约 -80 行），保留原有"5 类型徽章 / 拥有率 / 下架日期 / 最后游玩 / 成就数 / 游玩时长 overlay"行为，**视觉零回归**。新增 `DELISTED_TYPE_COLORS` + `DELISTED_TYPE_KEYS` 常量集中管理 5 类型颜色，徽章配色统一来源。现有 KPI 行（4 卡：总数 / 已拥有 / 未拥有 / 拥有率）保持不变以避免破坏视觉——后续模块 3 标签页壳重构时统一替换。

③ **锁区 tab 接入 + 视图精简**：
   - `renderBlockedGamesList` 内部用 `makeRestrictedCard` / `makeRestrictedListItem` 替换三段内联模板（约 -60 行）；
   - **移除 `cover` viewMode**（line 5756-5771）—— cover 与 card 视觉相似度高、用途重叠、维护成本翻倍，合并为 card；工具栏相应移除 cover 视图按钮，老用户的 `blockedState.viewMode === 'cover'` 状态自动映射到 card active 高亮；
   - `renderBlockedKpi` 用 `makeRestrictedCardsRow` 替换 4 段内联 KPI HTML，新增 `BLOCKED_TYPE_INFO`（categoryId 20/3/10/500 → typeKey + 颜色 + i18n 标签）替代散落的 `blockedCatBadgeHtml` / `blockedOwnedBadgeHtml` 字符串拼接；
   - 原有 `catFilter: 'banned' / 'purchase' / 'regional' / 'manual' / 'topRated'` 字段保留（工具栏筛选栏不破坏现有交互），KPI 行的 4 类型卡与工具栏筛选栏并存——模块 3 标签页壳重构时统一收敛。

④ **`renderHumbleTab` 导出补齐**（lib + 主脚本双 `return {}`）—— 之前 Humble Choice 月包分析函数在两个 IIFE 内部都未导出，外部脚本拿不到（虽然当前没人需要，但跟其他 tab 不一致）。本次统一补齐 `return { ... renderBundleTab, renderHumbleTab };`。

⑤ **新增 CSS**（追加到 `SGC_PANEL_CSS` 末尾）：`.sglv-metric-row` / `.sglv-metric-card` / `.sglv-metric-card-compact` / `.sglv-metric-value` / `.sglv-metric-label` / `.sglv-metric-divider` / `.sglv-type-badge` / `.sglv-list-actions` 共 8 条，统一样式与现有 `.sglv-trend-kpi-card` 系列并存（不冲突）。

⑥ **版本号**：lib `2.1.4` → `2.2.0`，主脚本 `2.23.4` → `2.24.0`（语义化版本 + minor + 1：新增基础组件层、零 breaking）。

⑦ **未做（留给后续模块）**：① 封面层重构（三态骨架 + 中文封面）—— 模块 2；② 标签页壳统一（工具栏 + KPI + 网格 + 翻页）—— 模块 3；③ 数据加载层统一（MultiSourceLoader）—— 模块 4；④ 捆绑包 / humble tab 接入新组件 + 专项改造 —— 模块 5 + humble 专项。本步仅完成基础组件层，绝版/锁区的视觉与交互零变化，只是把"两份内联模板"换成"通用组件调用"，代码量减少 ~140 行。

## v2.22.6

**修复(游戏数据浮窗 · 全局「样式塌陷」, 用户截图反馈)** —— Tab 栏文字互相叠印、浮窗直角无阴影、内容贴边、月历工具栏右侧图例被裁、「当月入库时间线」整段消失。根因两层，**均不抛异常，冒烟测试 16/16 全绿**：

① **token 层从未加载（P0）**：PTW 库 CSS 自样式改造起全面消费 `--sglv-sp-*` / `--sglv-r-*` / `--sglv-fs-*` / `--sglv-surface-*` / `--sglv-dur*` / `--sglv-shadow-*`，而这些 token 的唯一定义源 `sglv-libs-theme.lib.js` 既未进 `@require`、也未内联（`SGLVTheme` 在主脚本中出现 0 次）→ 全部 `var()` 落到「计算值无效」，`padding/gap/border-radius/font-size/transition/box-shadow` 集体回落初始值（Tab `padding:0` → 标签挤在一起叠字；pane `padding:0` → 内容贴边；圆角/阴影/过渡消失）。修复：**token 层内联进 PTW 库顶部**（`docs/inline-theme-into-ptw.js`，幂等可重跑，`if (root.SGLVTheme) return` 保证与独立 theme 库不重复注入），并给浮窗骨架（overlay/win/head/title/btn/tabs/tab/pane/body）的每个 `var()` 加 fallback 实参——骨架是「塌了就全塌」的位置，业务 Tab 样式保持纯 token。

② **style id 冲突（P0）**：token 基座原用 `id="sglv-theme-style"`，与主脚本 `applySglvTheme()` 写入的主题覆盖层同 id，后者执行 `el.textContent = theme.css()` 会把基座（`:root` 全量 token + PTW 基座样式）整体抹掉。修复：基座改用 `sglv-theme-base`，覆盖层保留 `sglv-theme-style`，两段 CSS 共存（已在 `applySglvTheme()` 处留注释锁定该分工）。

③ **Tab 挤压（P1）**：`.sglv-ptw-tab` 的 `flex-shrink:0` 原先只写在 `@media(max-width:820px)` 里，桌面端 Tab 可被 flex 压缩，`white-space:nowrap` 标签互相叠印。修复：`flex:0 0 auto` 提到基础层 + `tab>span{white-space:nowrap}` + Tab 栏隐藏横向滚动条（避免第二条滚动条挤走末尾 Tab）。

④ **PTW CSS 媒体查询缺右花括号（P1）**：`@media(max-width:820px)` 从未闭合，导致其后的 `.sglv-ptw-hover` 公共类（阴影 + translateY + 渐变光晕）与 keyframes 全被关进窄屏查询，桌面端所有卡片悬浮反馈静默失效。已补括号。

⑤ **theme 基座死选择器（P1）**：`.sglv-ptw :where(...)` / `.sglv-ptw *` 用的是裸 `.sglv-ptw` 祖先，而 DOM 上窗口是 `.sglv-ptw-win` → 焦点环 / 等宽数字 / `prefers-reduced-motion` 降级三组规则全部空转。锚点改为 `.sglv-ptw-win`。

⑥ **「全部游戏」列表双份布局（P1）**：core（`display:flex;gap:8px`）与 PTW 库（`display:grid;grid-template-columns:…`）特异性相同，胜负只靠「哪张样式表最后注入」的隐式契约；同时 `.sglv-pt-all-bar` 轨道固定 80px 却落在 120px 网格列里，右侧恒定空 40px（时长列与条形之间「莫名空档」）。修复：core 侧删除重复的 flex 布局定义只留外观，网格列改 `minmax(72px,120px)`，轨道 `width:100%` 铺满列；主脚本遗留的 `.sglv-pt-all-icon{22px}` 冲突定义一并删除（尺寸归 PTW 库）。

⑦ **死选择器（P1）**：`#sglv-ptw-pane-all > .sglv-pt-pagination` 与 `.sglv-ptw-pane > .sglv-pt-pagination` 永不匹配（实际 class 是 `.sglv-pagination`）→ 分页条无上边距/分隔线，紧贴列表。已修正（库与主脚本覆盖层两处）。

⑧ **入库月历三区布局重构（P1）**：`grid{flex-shrink:0}` + `pane{overflow:hidden auto}` + 覆盖层 `year-chips{max-width:46%}` 三者叠加 → 矮视口下日历先吃满高度把时间线压成 0 高；右侧 summary（5 个 nowrap chip + 图例）超出宽度后被裁（用户截图「少 ■■■ 多」缺一块）。修复：`pane` 不滚动、`grid` 改可收缩+内部滚动、`timeline` `flex:1 1 auto` 且保底 `clamp(180px,26vh,…)`；年份胶囊宽度上限改 `min(52%,460px)`（旧 46% 在 1080px 窗口只有 ~500px）；summary 允许整块换行；分组游戏轨道 200→190px（长游戏名不再被压到只剩三四个字）；吸顶标题底色由硬编码 `#16202d` 改走 `--sglv-surface-deep`（浅色主题下原本是一块深色补丁）。另 PTW 库 `calendar` 尺寸档案高度 0.86→0.9（0.86 在 800px 视口仅剩 ~690px）。

⑨ 浮窗移动漂移（用户反馈「一拖就飞出去 / 按住乱窜」）：**第一性根因是 CSS `.sglv-ptw-win{position:relative!important}` 压过了 JS 的 `position='absolute'`**——`left/top` 实际是「相对 flex 居中结果的叠加偏移」，而拖拽又把已含偏移的 `offsetLeft` 当基准写回，每拖一次偏移翻倍。修复：窗口恒 `position:absolute`，居中与位置恢复统一收敛到新增的 `placeWin()`（位置的唯一事实源）；拖拽重写为 Pointer Events + `setPointerCapture`（**零 document 级监听**，旧实现每次开窗永久注册一对 mousemove/mouseup 且无 disposer）；拖拽期只写 `transform:translate3d`，松手一次性钳制并写回 `left/top`；补 `pointercancel / lostpointercapture / window.blur` 三重兜底（旧实现指针拖出浏览器后 mouseup 收不到，`dragging` 残留导致鼠标一动就漂）；按下瞬间摘除入场动画（其 `transform` 生效时会**覆盖**拖拽位移，表现为"拖不动、松手跳"）。另新增设置面板「锁定浮窗位置」开关（`ptwDragLocked`），可整体禁用拖拽作为兜底。沙盒探针实测：位移 1:1 跟手、松手零跳变、blur 后无幽灵漂移、越界精确钳在 120×48。

⑩ 入库月历年份胶囊默认滚动到当前年份：胶囊按年份升序、当前年恒在末位，但容器横向溢出时 `scrollLeft` 停在 0，只看到最早几年，**当前年份被裁在容器外**（用户截图即为此）。修复：`renderToolbar` 末尾调 `scrollChipsToCurrent()`（当帧先试，未生效则 `requestAnimationFrame` 再试，未完成布局时退化为把 `.active` 胶囊 `scrollIntoView`）。同时修正胶囊容器 `min-width:0` → `min-width:min(200px,45%)`：原先 flex 收缩时容器被压到 ~145px，胶囊（`flex:0 0 auto` 不可压）挤成「一排小点」；下限保证至少放得下 4 个胶囊，多出的年份走横向滚动。

⑪ 游玩足迹 Tab 上半部分面板重叠且整页无法滚动（用户截图：两个标题叠在同一格、note 横穿面板）：`grid-template-rows:auto auto minmax(0,1fr)` 把第 3 行压成「剩余高度」，采样日历（90 天格）与年度游戏列表内容远高于该行 → 子项溢出网格单元格，与下方通栏的「首次上手 / 里程碑」互相压盖；同时 `nth-child(3)/(4)` 的 `grid-row:3` 硬指定行号，遇空态面板/条件渲染即错位。修复：改用 **flex-wrap**（行高恒等于该行最高子项，物理上不可能重叠），banner/hero 通栏、其余 panel 两列平铺、≤760px 单列；滚动交给 `.sglv-ptw-strk-body` 自身（pane 是 `overflow:hidden`，不给滚动就会被裁死），`.sglv-ptw-strk` 补 `overflow:hidden`；主脚本那份 grid 重排覆盖层整段删除，布局唯一归属 PTW 库（避免双份定义打架）。沙盒探针实测：6 个直接子元素**零重叠**，body `scrollHeight 1972 > clientHeight 537` 可滚动。

⑫ 入库月历详情遮挡选择器（用户截图：1-3 月日期行被切一半、7-12 月整行消失，详情像是「从底部撑出压住选择器」）：本轮连续踩了三个坑，最终收敛为「文档流 + pane 单一滚动」。① `grid{flex-shrink:0}` + `timeline{min-height}` —— timeline 保底一旦生效，flex 剩余收缩压力**全部转嫁给 grid**，选择器被压到 ~140px；② 改为 grid 固定 + timeline 吃剩余（`flex:1 1 0` 无 min-height）—— 选择器完整了，但 800px 视口下 timeline 被压到 **4px**，详情几乎不可见；③ 最终形态：三者一律不收缩（toolbar/grid/timeline 全部 `flex-shrink:0`），**顺序即视觉顺序**，详情永远是 12 月卡的下一块，物理上不可能向上侵占选择器；滚动统一交给 `.sglv-ptcal-pane`（`overflow-y:auto`），时间线 `overflow:visible` 不再自带滚动条 —— 全程只有一条滚动条，不会出现「选择器被压半」或「详情被裁且滚不到」。沙盒探针在 640/800/1100px 三档视口实测：12 张月卡全部完整无裁切、网格无内部滚动、详情起点恒在月历底部下方；把详情强行撑到 2000px 后月历位置偏移仍为 739px（纹丝不动）。

⑬ 验证：新增本地可视化复现沙盒（headless Edge 截图 + DOM 断言探针）逐条比对修复前后；`node --check` 四文件全绿、`smoke-ptw-runtime` 16/16、`test-ptw-framework` 33/33 通过。历史遗留失败（`acorn` 未安装、旧拆分库 `sglv-game-collection.lib.js` 缺失、`verify-ptw-bridge` 契约基线 2.20.0 过期）与本次改动无关。

## v2.20.2（发布前折叠补丁，@version 仍 2.20.0）

① **导航栏二级菜单对齐 Steam 原生下拉**(横排修复 + 面板入口迁入菜单): 共享库 sglv-shared-css 加载失败时 `.sglv-submenu-item{display:block}` 缺失, 两个 <a> 退回 inline 横排一行, ▾ 开关因 Steam `.menuitem{float:left}` 换行堆到「游戏库」上方; 且子菜单无自带底板会"裸奔"贴页面。修复: 主脚本 CSS_MENU 以 `!important` 兜底——menuWrap 改 inline-flex + 子元素 float:none(游戏库与开关恒同行), 菜单项强制 display:block + width:100%(恒竖排), 子菜单自带 min-width/底板/圆角/阴影。随后对齐 Steam 原生下拉交互: 取消 ▾ 独立开关(受 float 影响易换行且与菜单割裂), 「游戏库」本体即触发器(点击 toggleSubmenu + mouseenter/mouseleave 悬停开合; `matchMedia('(hover: none)')` 触屏/Steam 客户端 CEF 无真实 hover 时禁用悬停路径只留点击); 菜单三项竖排 = 打开游戏库面板(原 fab 点击职责迁入, 首项 is-active 选中高亮, i18n 新增 ptMenuOpenPanel/ptMenuOpenPanelTip)/游戏收藏/游戏数据; menuWrap mouseleave 收起(菜单是 menuWrap DOM 子节点, 指针从 fab 移入子菜单不触发 mouseleave, 无需延迟收起); 停靠锚点仍为 fab, dockSubmenu 增加 fab 矩形全 0(首帧/祖先 display:none)时退回 menuWrap 矩形的兜底, 避免子菜单被钉到视口左上角。CSS_MENU 联动调整(hover 开 + mouseleave 关, .sglv-open 恒显)。

② **全部游戏排行: 过滤从未游玩/家庭共享 + 正序倒序切换**: 工具栏(搜索框/排序下拉之后)新增过滤 chips——「隐藏从未游玩」(playtime=0 的条目)与「隐藏家庭共享」(isGameOwnedByMe 排除共享条目), 以及「↑ 正序 / ↓ 倒序」方向切换(默认倒序)。实现: 视图态浮窗级临时变量(sortAsc/hideUnplayed/hideShared, 不持久化), renderList 内先过滤再搜索(计数与分页均基于过滤后集合); 排序比较链(时长→最近游玩→入库→名称兜底)提取为 cmp 后乘 `mul = sortAsc ? -1 : 1` 整链翻转, 正序 = 时长升序/名称 Z→A 等(含全部兜底键)。「隐藏家庭共享」chip 仅在数据集确实混有共享游戏时渲染(`data.some(g => !isGameOwnedByMe(g))` 预探测——show_family_shared 关闭时全为个人游戏, 展示无意义)。chip 态用 classList.toggle('active') 即时高亮, CSS 新增 .sglv-pt-filter-chip(复用胶囊底样, active 高亮 accent)。i18n 4 键(ptFilterUnplayed/ptFilterShared/ptSortAsc/ptSortDesc)。

③ **入库月历: 8+4 月历组合 + 仅个人游戏过滤 + 固定日历区/时间线独立滚动**: ① 月历网格由 auto-fill(全宽下 9+3 分布)改为固定 **8 列两行组合**(8+4), 卡片宽度封顶 172px + space-between 均匀分配余白, <1400px 退化 8 列等宽、<1100px 退化 4+4+4(小屏可用性优先); ② 工具栏 summary 区新增「仅个人游戏」开关 chip——开启后 gameSet 切换为 baseSet.filter(isGameOwnedByMe) 子集并重建索引(单次遍历年→日→游戏三级映射抽为 buildIndex(), 视图状态 curYear/curMonth 保留), gridCache/tlBodyCache 全清(数据域已变), 月历/时间线/chips 全部只统计个人游戏; 开关前预检个人集内是否有任何入库记录, 无则 toast 提示且不切换(避免 renderEmpty 后开关 DOM 消失无法恢复); ③ **布局分区**: pane 不再整体滚动——工具栏 + 12 月卡(日历选择区)固定在顶部, 时间线升级为独立滚动容器(flex:1 吸收剩余高度, min-height:120px 防极矮视口挤压, 此时 pane overflow 兜底), 「当月入库时间线」分组头 position:sticky 吸顶(自带底色 + 底部投影分层), 滚动游戏详情时日历选择区与时间线标题恒可见。i18n 3 键(ptCalPersonalOnly/ptCalPersonalOnlyTip/ptCalPersonalEmpty)。

④ 测试与工程: test/sglv-main-2.20.0.test.js 156 组断言全绿——C1 i18n 23→31 键/C16 排行过滤与方向哨兵 12 条/C17 月历 8+4+固定日历区+仅个人哨兵 10 条/D7 仅个人过滤执行级 7 项(全量→切换→月卡色块消失→时间线单组→恢复→缓存清除重建)/D8 全共享数据集空态预检 1 项/F 组 buildListToolbar 桩升级(extraHtml 真实解析子节点)+F3 过滤/方向执行级 6 项+F4 无共享不渲染 chip/H1 组按 v2.20.2 菜单结构重写(3 项菜单/悬停开合 H1p/H1q/面板项迁移 H1n); _tmp_v21152_playdata.test.js 补 isGameOwnedByMe 桩(85/85); repro-collection-menu.js 改按文案定位"游戏收藏"(菜单新增两项后索引漂移), 全链路 0 console.error。

## v2.20.0

重构(参考 steam-friend-manager-1.5.2 分层哲学) + 新功能(入库月历):

① **游戏收藏模块核心实现剥离为独立库**——v2.11.44-hotfix 起因受限网络环境下外部 @require 静默失败导致 window.SGLVCollection 缺失、收藏功能(供应商/绝版/PS会免/Epic赠送/锁区/年度大作/DLC收藏/捆绑包/Humble Choice)全不可用而内联进主脚本(446KB / 7170 行)。本版将内联块(1.9.47 + 主脚本内联期补丁: v2.11.49 捆绑包骨架 + v2.11.50 Humble Choice 月包分析 Tab)原样提取为 script_libs/sglv-game-collection-2.0.0.lib.js(与 2.11.51 内联块逐字节一致,行为零回归;apiVersion=1 桥接契约不变),主脚本恢复 @require(588484,暂 pin 1912157,lib 2.0.0 发布后替换版本 ID)并仅保留收藏基本界面: 子菜单入口 / 心型按钮 / SGIS 侧边栏按钮 / CollectionHost 数据桥 / init 握手 + _hostReady 回写 / 库缺失降级提示(菜单置灰 + 警告日志) / 主题层 Part E。主脚本 35040 → 28158 行。**权衡**: 恢复外部 require 后,CDN 不可达的受限网络下收藏功能走既有降级链路(2.11.44-hotfix 内联动机的回退,属本次重构明确方向);发布顺序: 先发 lib 2.0.0 → 替换主脚本 @require 版本 ID → 发布主脚本。

② **全部游戏排行全屏浮窗新增「入库月历」Tab**(第三 Tab,与家庭对比同懒挂载,首切 Tab 才抓数): 按年 12 个月日历网格(auto-fill minmax 150px,周一开头与统计仪表入库热力图 dayNames 一致),日期单元格 5 级 GitHub 绿色阶(色板与阈值与 renderAcquiredHeatmap.heatColor 完全一致: 1/2/3-4/5+),未来日期置灰;工具栏含年份 ◀▶ 导航 + 多年份年份 chips + 统计 chips(本年入库/最猛月份/单日峰值/覆盖月份) + 图例(复用 ptHeatmapLess/More);点击有色日期 → 下方详情列当天入库游戏(图标 + 名称 + 日期,点击开 Steam 商店页,applyGameAliases 回填中文名)。数据源 ptGetAcquiredMap()(家庭组 rt_time_acquired + 个人许可页校准 + 按周持久缓存),与浮窗游戏集求交并尊重 opts.filter(吃灰榜等预筛选场景只统计榜内);支持 opts.acquiredMap 直通免二次抓取;空数据/抓取失败均有空态提示。i18n 14 键 + CSS .sglv-ptcal-*(45 条) + mountPlaytimeCalendar(事件委托,整页网格仅 1 个 click 监听)。

③ 测试与工程: 新增 test/sglv-main-2.20.0.test.js 75 组断言(A 架构剥离哨兵 13 / B 独立库断言 9——含与 2.11.51 内联块逐字节一致 / C 入库月历源码哨兵 14 / D 执行级回归 23: vm 提取 mountPlaytimeCalendar 真实执行,覆盖 12 月卡/统计 chips/年份导航/日期点击详情/空态/opts.filter 求交/ptGetAcquiredMap 懒加载/失败兜底);repro-collection-menu.js 参数化(SGLV_MAIN / SGLV_COLLECTION_LIB 环境变量),新旧组合(2.11.44 + lib1.9.47 / 2.20.0 + lib2.0.0)全链路双通过;scripts/build-2.20.0.js 固化 2.11.51 → 2.20.0 生成管线(锚点断言防错配);修缮 3 处预存测试腐败(price-currency P5 版本硬钉死 2.11.47 改语义化下限、license-time D1 消费点计数 6→7 留痕 v2.11.52c 新增 ptGetAcquiredMap 消费点、main-2.11.0 B 组基线按收藏剥离后现状固化 + A17 冻结锚点重定——2.11.52 重构后原 vs-2.11.18 锚点已失效)。_tmp_humble / _tmp_wl_extract 两个临时开发脚本失败为预存问题,与本次无关。

④ **修复(游玩数据·HERO 中位数为 0)**: 中位数原按全库(含从未游玩,playtime=0)计算,而未玩游戏过半是 Steam 库的典型形态(常见 60%+),中位数结构性恒为 0,卡片失去信息量。修复:改按「已游玩游戏」取中位(与最长单游/游玩率同语境,表达"玩过的游戏里典型投入"),sub 标注样本量(「已游玩 N 款的中位」),全库从未游玩时显示 '—' + 「从未游玩」不误导;中位算式提取为纯函数 ptPlaytimeMedian(奇数取正中/偶数取中间两值平均,与 v2.11.52 原算式一致)。回归:E 组 16 项执行级断言(纯函数口径 5 + 用户反馈场景 10 款库 3 款已玩不再为 0 且旧口径同数据对照必为 0 + 偶数样本 + 全未游玩兜底),_tmp_v21152_playdata.test.js 同步改新口径(该测试原硬编码 2.11.51,改为动态加载最新主脚本)。注意:本修复在 2.20.0 开发副本内完成(发布前折叠),2.11.x 线上线若需提前修复可将同一补丁应用于 steam-game-library-viewer-2.11.51.user.js。

⑤ **优化(全部游戏浮窗·时长列表行首游戏图标)**: 全部游戏排行浮窗的时长列表原先只有排名/名称/条形/时长,缺少游戏图标导致辨识度低(同名/DLC 难以区分)。本版在排名与名称之间插入 22px 游戏图标(src 走 getGameIconUrl 社区图标 CDN,失败经 _sglvIconFallback 链式回退至 header.jpg,与 Top20/入库月历详情同一基础设施)。**性能影响分析与控制**: ① 请求量——50 行/页 + loading="lazy",首屏仅 ~12 张真正联网,其余随滚动按需加载,切 Tab(pane display:none)自动挂起;② 缓存——getPosterGood 会话成功缓存命中即直出(Steam 库页/Top20/月历详情已加载过的 appid 零网络),未命中走社区图标 URL,onload 成功即写缓存,同会话不重复试错;③ 布局——固定 22px + flex-shrink:0 + object-fit:cover,图标加载全程零行高抖动/回流;④ 重渲染——沿用 v2.11.52c 整页 innerHTML 一次性拼接,不增监听器(onerror 为内联属性随节点 detachment 回收,在途请求随旧 img 移除取消),翻页/搜索(debounce 200ms)的边际成本仅为 50 个 img 节点字符串拼接(亚毫秒级);⑤ 内存——50 张 22px 缩略图解码位图 ~100KB/页,可忽略;⑥ 未采用 decoding="async"(22px 缩略图解码 ~0.05ms/张,收益不抵与既有三处图标模式的一致性成本)。回归:F 组 11 项(源码哨兵 4 + 执行级渲染断言 5 + 分页封顶 2:首页 50 img/50 次 URL 计算,非全量 120),A17 mountPlaytimeAllList 段冻结基线随本次有意改动刷新并留痕。后续可选:家庭对比 Tab 的 Top20 行(默认折叠,lazy 天然友好)可同法补图标。

⑦ **修复(全部游戏浮窗·入库月历·年份错位 + 详情滚动条, 用户实测反馈 2026-10)**: 吃灰榜(筛选「入库超 1 年却从未启动」)打开入库月历时,2026 年自然时间下月历停在 **2025**、年份胶囊只有 2014–2025、◀▶ 导航无法到达 2026,呈现「数据错位」。根因:年份域完全由数据键推导(`years`),默认年逻辑 `今年无数据 → 退到最末数据年`;而吃灰榜按定义不含近 365 天入库的游戏,今年必然无数据,旧逻辑因此年年落在旧年份(截图数据本身正确:10-09 周四等星期标签与 2025 历一致,是筛选口径的必然结果,非取数错误)。修复:① 年份域恒为 `[最早数据年, max(今年, 最末数据年)]`,年份胶囊 = 数据年份 ∪ 今年(今年胶囊带绿点 + title「今年」),导航上下界同步扩展;② 默认年恒为当前自然年、默认月恒为当月——今年无数据时 12 月卡全空(未来日照旧置灰)、统计 chips 归 0 且「最猛月份」显示 '—'(旧逻辑空年会显示「1月(0)」)、时间线显示区分空态「当前筛选集在今年暂无入库记录」;③ 新增 switchYear 统一入口:从旧年切回今年时月份锚定当月(不沿用旧年所选月份),切到其他年份仍保留「当月无记录→兜底最晚有记录月」逻辑;新增 i18n 2 键(ptCalThisYear/ptCalNoDataThisYear)。④ **详情时间线滚动条布局修复**: `.sglv-ptcal-tl-body` 原设 `max-height:340px; overflow-y:auto`,与外层 `.sglv-ptcal-pane`(已是 flex:1 + overflow-y:auto)形成**双层嵌套滚动容器**,时间线分组在 340px 处被内嵌滚动条截断(截图可见悬浮滚动条与被切的 10-06 分组),且点色块 scrollIntoView 只滚内层;移除内层 max-height/overflow,整页由 pane 单一滚动(选中分组 scrollIntoView 最近滚动祖先即 pane)。回归: test/sglv-main-2.20.0.test.js C 组哨兵刷新(i18n 14→19 键/CSS 类改 tl-body + 今年胶囊/新增 C2b 内层滚动条移除/C12b 年份域补齐/C12c switchYear 接线,C12 同步 applyGameAliases(body));D 组按当前常驻时间线 UI 重写并做时间无关化(动态取 new Date() 自然年,不硬编码 2026): 默认锚定今年空心年/统计归零/chips 含 2024+2025+今年/未来日置灰/◀ 到 2025 月份自动兜底 6 月/时间线倒序双分组与色阶/点色块高亮+3 款游戏/▶ 回今年月份重锚当月/筛选集求交/懒加载路径/新增 D6 今年有数据不补空心胶囊;修缮 A4 预存哨兵腐败(greasyfork 1912157 临时 pin → scriptcat lib 8411 v2.0.0 正式 URL);vm 桩补 requestAnimationFrame/scrollIntoView/ptRange0 等缺失依赖。114 组断言全绿,sglv-license-time(39)与 _tmp_v21152_playdata(85)回归通过。本修复在 2.20.0 发布副本内完成(发布前折叠),@version 仍 2.20.0 与文件名一致。

⑥ **优化(家庭对比 Tab·Top20 行行首游戏图标)**: 接续 ⑤——家庭成员对比的 Top20 行同法补 16px 行首图标(行高由 12px 名称行 ~17px 决定,16px 不撑高行,比 ⑤ 的 22px 更紧凑)。**数据链路富化**: ptFetchMemberPlaytime 原丢弃 GetOwnedGames 返回的 img_icon_url,本版起透传为持久缓存元组第 5 位,ptFamRecordToItem 映射为 icon 字段;我的卡片取本地 ownedGames.icon——双来源均优先社区小图标(比 capsule_sm_120 兜底小 ~60%),无 hash 自动降级 capsule,旧 4 元组持久缓存向后兼容(icon 归一空串),无需缓存版本升级。**性能影响分析与控制**: ① 三重按需——Tab 懒挂载(首次切换才创建)+ .sglv-fam-games 默认 display:none(loading="lazy 在隐藏子树内不发起请求,展开哪个成员才加载该成员 ≤20 张)+ 会话成功缓存/浏览器缓存;② 缓存命中路径零请求(执行级断言 G1a 钉死:图标不引入任何网络);③ 固定 16px + flex-shrink:0,图标加载零行高抖动;④ 刷新重渲染走整页 innerHTML,旧 img 随节点 detachment 回收,在途请求取消;⑤ 最坏情况(6 成员全展开)~120 张,实际单次展开 20 张,且与库页/⑤ 列表共享浏览器缓存。回归:G 组 18 项(源码哨兵 8 + 执行级渲染 7 + 记录映射 2,含旧 4 元组向后兼容),_tmp_v21152c_cache_family.test.js 同步补 8 项断言并改动态加载最新主脚本(47/47)。

## v2.20.1（发布前折叠补丁，@version 仍 2.20.0）

① **修复(导航栏·游戏收藏二级菜单无法打开)**: 用户反馈点击「游戏库」fab 后子菜单不出来。根因两层: ① 共享库纯 CSS `:hover` 下拉(`.sglv-menu-wrap:hover .sglv-submenu{display:block}`)在触屏设备/Steam 客户端 CEF 无 hover 事件不可达, fab 也无下拉箭头, 零可供性; ② 降级分支(无 `.supernav_container` 的社区页/React 新布局)曾用 `style.cssText` 写 `position:fixed`, 被共享库 `.sglv-menu-wrap{position:relative!important}` 完全覆盖(stylesheet `!important` 胜 inline 非 important), 菜单被钉死在文档流末尾。方案: **点击接管**——fab 右侧新增 ▾ 三角开关(`.sglv-submenu-toggle`, 点击切换 `.sglv-open` 类显隐; CSS_MENU 以 `.sglv-menu-wrap:hover .sglv-submenu{display:none!important}` 关闭共享库 hover 规则, 纯点击驱动); **fixed 停靠**——展开时子菜单 `position:fixed` 停靠到 fab 正下方(摆脱 Steam 头部/面板祖先 `overflow:hidden` 裁剪), 坐标经 CSS 自定义属性 `--sglv-sub-top/left` 传值避开共享库 top/left 的 `!important`(var 供值, `!important` 留在样式表侧), 滚动 rAF 节流重定位(passive 不阻塞滚动), resize 直接关闭(停靠几何失效), 外点/Esc 关闭, 菜单内点击不关; 开态 `.sglv-open` 显隐规则特异性 (0,4,0)/(0,3,0) 均不低于 hover 关闭规则 (0,3,0), 开+悬停不会闪隐; 降级分支改走 `.sglv-menu-fixed` class(CSS_MENU 内同为 `!important`, 后注入者胜——join 数组末尾追加 CSS_MENU)。菜单构建从 initUI 抽取为 `buildSglvMenu()`(按 `.supernav_container` 存在自分流: 有 → 插"客服"链接后方; 无 → body + fixed class), 便于 vm 执行级回归。**工程顺手修复**: 抽取时恢复被漏掉的 `let overlayEl, panelEl;` 声明(repro 双实例链路拦截: initUI 抛 `overlayEl is not defined`, 非严格模式下浏览器隐式全局不报错但 vm 严格环境即现形——已补声明并经 repro `console.error 条数: 0` 验证)。

② **新增(导航栏·「游戏数据」菜单项, 直接打开全部游戏浮窗)**: 二级菜单在「游戏收藏」下方新增「游戏数据」项(title=全部游戏排行/家庭对比/入库月历全屏浮窗说明), 点击 `openGameDataWindow()` 直达全部游戏排行全屏浮窗(全部游戏/家庭对比/入库月历三 Tab), 无需先开面板再切游玩数据 Tab。口径与 renderPlaydataTab 完全一致: `state.ownedGames` 优先、空则回退 `storage.getCachedGames()`(IndexedDB 持久缓存, 面板未打开过的场景也可用); 尊重 `show_family_shared` 偏好(关 → 仅 `isGameOwnedByMe` 过滤, 开 → 全量含家庭共享); 按 playtime 降序。库为空(state 与缓存均空)时 toast 提示「游戏库数据尚未加载, 请先打开面板等待数据加载」, 不开空浮窗。i18n 4 键(ptMenuGameData/ptMenuGameDataTip/ptMenuDataEmpty/ptMenuMore)。

③ **优化(全部游戏浮窗·入库月历数据加载与滚动性能, 消除滚动闪烁)**: 根因——每次交互(点日期/切年份/切月)全量 renderAll 重建 toolbar + 12 月卡 + 时间线全部 img 节点; acquiredMap 直通场景仍走 Promise 异步一拍, 先渲染 loading 再替换产生闪帧。方案: ① **二级缓存**——月卡按年缓存 `gridCache`(Map, 16 年 FIFO 淘汰), 时间线 body 按月缓存 `tlBodyCache`(Map, 48 月 FIFO), 命中直接 appendChild 复用既有节点(img 不重建, 不重新发起网络/解码); ② **增量选中**——同月点选/取消纯 class 切换 `syncSelection()`(className 字符串操作, 兼容无 classList 的测试桩), 仅跨月才 `renderTimeline(true)`; 时间线点击同法只切 'sel' 类; ③ **直通同步渲染**——`opts.acquiredMap` 存在时 try 同步 renderPane(零异步拍, 无 loading 闪帧), 失败/缺失才走 `Promise.resolve(ptGetAcquiredMap())` 兜底; ④ **instant 滚动**——`scrollIntoView({behavior:'auto'})`, 避免 smooth 与重建布局竞争导致抖动。回归: 测试 137 组断言全绿(H 组 22 项——H0 源码哨兵 3 + H1 buildSglvMenu 执行级 15: 结构/开合/停靠坐标/滚动重定位/resize/外点/Esc/收藏与游戏数据点击接线/supernav 与降级双分支 + H2 openGameDataWindow 执行级 4: 空库 toast/家庭共享口径/时长降序/缓存回退; C 组新增 C15 月历性能哨兵 7 条 + C6 改直通断言 + C1 i18n 19→23 键); repro-collection-menu.js 全链路(boot→initUI→菜单点击, SGLV_MAIN=2.20.0 + lib 2.0.0)通过: 菜单项 2/入口 2/收藏面板正常开合/双实例 toggle 正常。本补丁在 2.20.0 发布副本内完成(发布前折叠)。

## v2.11.47

新增(游戏信息面板·价格标签页·多地区低价排行页头):比价目标货币切换——此前全部换算价固定按当前汇率折算 CNY,本版在"多地区低价排行"标题右侧新增下拉切换器,可切换为印度卢比/乌克兰格里夫纳/港币/土耳其里拉/阿根廷比索/哈萨克斯坦坚戈/俄罗斯卢布等其他热门低价结算货币(共 18 币种,覆盖全部比价区域原生币种+HKD,默认 CNY),并带记忆功能:①storage 新增 getPriceTargetCurrency/setPriceTargetCurrency(GM 键 nsKey('price_target_currency'),默认 'CNY'),下次打开价格页默认展示最近一次选择;②SGIS 汇率区新增 PRICE_TARGET_CURRENCIES 币种表(代码/符号/中文名)与 convertToCurrency 交叉汇率折算(汇率表 C 语义「1 外币 = X CNY」,目标值 = convertToCNY 结果 ÷ C[target],目标为 CNY 时与旧管道逐字节等价,含 lib 桥接/rateReady 门控/软降级)与 getEffectivePriceTarget 生效目标(存储值缺汇率/非法时回落 CNY 避免整表空态,页头金色提示行告知"汇率未就绪,暂按 CNY 折算",select 选中项保持用户存储选择不篡改);③renderPricesContent 折算字段 cny→conv(目标货币语义),featured 最低价卡换算价/9区对比表最后一列(表头 CNY→动态目标币种代码)/当前价格 vs 历史最低/比价概览(最低价/最高价/价差幅度/本地区)全部随目标货币切换,货币符号随币种(₹/₴/HK$/₺/AR$/₸/₽ 等),排序改按目标货币折算值(交叉汇率恒正,排序结果与 CNY 排序等价);④切换事件:写偏好→renderPricesContent 整段重渲染(数据已缓存零网络)→按 renderPrices 缓存路径同序重挂 ITAD 概览/历史价格/AI 预测按钮/送礼推荐三个追加段;⑤CSS_PRICE 新增切换器样式(标题行 margin-left:auto 右贴齐,深色 select 与面板蓝 accent 一致,text-transform:none 中和标题行 uppercase);⑥ITAD 增强概览/历史价格图/送礼推荐卡片保留原"CNY"标注语义不动(各自显式标注币种,非比价目标语境);⑦新增 test/sglv-price-currency.test.js 88 组断言(storage 往返/币种表结构/交叉汇率数学等价/CNY 等价性/缺率回落/排序等价/渲染 HTML 哨兵/记忆接线/执行级渲染回归——排序断言用表格行专属标记 sgis-price-region 定位区域名,避开 select 选项中文币种名子串干扰;rateReady=false 空态用全外币价数据构造,因 convertToCNY 对 CNY 源直返先于 rateReady 门控,含 CNY 行时该行仍可折算不走空态);⑧修缮 test/sglv-license-time.test.js 两处精确钉死 2.11.44 的版本断言(G6/D7)为语义化版本下限比较 verAtLeast('2.11.44'),后续升版不再失效;⑨修复(价格标签页·9区完整价格对比+最低价卡):国旗显示不全——flagcdn w40 各国旗帜宽高比不一(US/GB/KZ/CO 为 2:1 宽旗,BR 为 10:7 等),共享库 .sgis-price-flag 固定 30×20(3:2)+object-fit:cover 把宽旗左右裁掉约 1/4;CSS_PRICE 以更高优先级将对比表与最低价卡旗帜覆盖为 object-fit:contain(.sgis-price-tbl .sgis-price-flag + .sgis-price-featured-img),旗帜图案完整呈现,共享库 30×20 盒子与其他脚本场景不动;⑩修复(价格标签页·跨区送礼推荐):赠礼规则与展示重构——赠礼规则为 低价区(送礼区)×1.15 > 目标区(收礼区) 才可赠送(原 GIFT_PRICE_DIFF_THRESHOLD 价差≤15% 判定数学等价,但把不可赠送区域也作为 best/备选展示仅附"可能无法赠送"警告,用户示例 26.96×1.15=31.004 < 53.93 的区域仍被推荐为最优),现不满足规则的区域直接不进入候选(GIFT_MARKUP_FACTOR=1.15 接线),无可赠送方案时 calculateGiftRecommendation 返回 null/renderGiftRecommendation 返回空串/appendGiftRecommendationToBody 不追加任何节点——不再出现"无法赠送/超限/没有找到可送礼"等任何提示,只展示可赠送的最优方式(候选全为可赠送,按节约金额降序,备选段标签改"其他可赠送",规则标识固定"✓ 可赠送(符合低价区×1.15＞收礼区规则)");⑪新增 test/sglv-gift-rec.test.js 47 组断言(用户示例 26.96 区排除/1.15 边界数学(46.9 收录 46.5 排除)/RU 受限与更贵区域排除/无可赠送三短路 null/渲染 HTML 无"无法赠送"字样/append 执行级 DOM 语义桩(firstChild 无副作用+appendChild 移出模拟)/源码哨兵 withinRule·canGift·GIFT_PRICE_DIFF_THRESHOLD 清零/国旗 contain CSS 哨兵)。

## v2.11.43

修复(参考 steam-family-game-analysis v2.10 购买动态的购买者归属):GetSharedLibraryApps 的 owner_steamids 按入库顺序排列——末位=最新入库者(购买者),首位=最早购入者(该启发式经 family-analysis v1.56+ 生产验证)。家人后买一款自己已拥有的游戏时,共拥游戏 owners=[我,家人],rt_time_acquired 是家人的购买时间——2.11.42 的许可页校准依赖许可页可达,若许可页抓取失败/超 50 页上限/未命中该 app,家人购买仍会以"当天 07:59"出现在个人入库动态。本版引入 owners 末位归属,不依赖许可页即可正确归属:①新增 isMyAcquisitionEvent 纯函数(owners 末位===我 → rt_time_acquired 是我的购买事件;独占拥有恒真;非我的游戏恒假;无 owners 回退路径视为自己);②个人入库动态:非我的购买事件且无许可页校准日期 → 直接不展示("不是我的购买不出现在个人入库动态中"),有校准日期则展示在我的真实购买日期;③buildCalibratedAcquiredMap 同规则清理:非我的购买事件且无校准日期的游戏从入库时间映射移除(热力图/频率分析/趋势时间线/排序补齐不再按家人的购买日期计数);④fetchAllGames 主库路径:同类游戏 acquiredTime 清零(趋势图年度柱/"今年入库"KPI 回退到 lastPlayed 估算口径,不再错误计入家人购买日);⑤家庭组入库动态新增购买者显示——条目名称下方显示"成员名 购入"(steamIdtoName[owners 末位],名称映射缺失时经 getAccessToken+fetchFamilyInfo 拉取并持久化,失败仅显示时间),对齐 family-analysis 购买动态表的购买者列;⑥家庭组入库 footer 注明"购买者=最新入库成员";⑦测试新增 F 组 isMyAcquisitionEvent 6 场景 + 购买者接线哨兵 G 组 6 项 + H 组执行级回归 2 项(真实执行 buildFamilyTimeline/buildPersonalTimeline 全链路,stub 注入依赖,专门拦截"源码哨兵查不出的运行时 ReferenceError")——sglv-license-time.test.js 共 39 组断言;⑧hotfix:buildFamilyTimeline 的 purchaserName 首版引用了未声明的 owners 局部变量(该函数循环内原本无此声明),家庭组入库动态加载即抛 "owners is not defined"——已补声明并注入式验证 H1 能复现拦截该错误。

## v2.11.42

修复(参考 steam-friend-manager crossVerifyLicenses):家庭组共拥游戏入库时间被家人的新入库刷新——GetSharedLibraryApps 的 rt_time_acquired 是每个 app 的单一时间戳,家庭成员新入库一款自己已拥有的游戏时该时间被刷成家人的入库时间,个人入库动态/入库趋势/热力图等"我的入库"语境把旧游戏统计到家人的入库日期上(当天展示并未购买的共拥游戏)。修复:①新增个人许可页抓取模块(parseLicenseDate/parseLicenseRows/fetchPersonalLicenseMap:store.steampowered.com/account/licenses 首屏+AjaxLoadMoreLicenses 分页,24h 会话级缓存,未登录/失败静默降级保留家庭组时间;许可页仅列本人许可,appid 命中即为"我的游戏" ground truth,日级精度);②新增 licenseCorrectionsFor 纯函数——许可页日期与 rt_time_acquired 不同日才覆盖为许可页日期(秒),同日保留家庭组时间(保留真实时刻);③新增 buildCalibratedAcquiredMap 统一出口,接入 5 个"我的入库"消费点:个人入库动态(buildPersonalTimeline,条目加 licenseCorrected 标记)/入库趋势时间线/入库频率分析/入库排序补齐/入库热力图;④fetchAllGames 主库路径(趋势图年度柱/今年入库 KPI/SGIS 面板数据源)合并家庭组数据后同样校准 acquiredTime;⑤家庭组入库动态(buildFamilyTimeline)保持原始 rt_time_acquired 不校准——家庭组入库页含个人已拥有的共拥游戏为既定正确行为,仅修正其 footer 与状态注释中过时的"排除个人已拥有"虚假声明;⑥个人入库动态渲染:校准条目仅日级精度不再显示伪 HH:MM 时刻,footer 附加"N 款已按个人许可页校准";⑦新增 test/sglv-license-time.test.js 25 组断言(日期解析 3 格式/DOM 行解析契约 shim/校准规则 6 场景/消费点接线哨兵 7 项/许可页网络模块 stub 4 场景:缓存生效+分页合并+网络失败不写负缓存+并发去重)。

## v2.11.40

主题层抽象:①CSS_SGIS_OVERRIDE(无条件紫色覆盖层)重构为典雅紫主题层 CSS_THEME_PURPLE(内容零改动,默认主题零视觉回归),从 CSS_INLINE 移除;②新增经典蓝主题层 CSS_THEME_BLUE(scripts/gen-sglv-theme-blue.js 生成:紫层镜像色值映射 #a78bfa→#66c0f4 等 + 主脚本 CSS 常量/共享库原生紫色规则蓝色瘦身覆盖,Part B 120 条 + Part C 163 条,紫色残留自检 0);③SGLV_THEMES 注册表 + applySglvTheme 动态注入(<style id=sglv-theme-style> + documentElement data-sglv-theme 属性 + sglv-theme-changed 事件),storage.getUiTheme(默认 purple);④设置新增外观主题卡(典雅紫/经典蓝,渐变色板预览),保存即时热切换(主面板 renderBody/SGIS renderTab 监听事件重渲染);⑤SGLVCharts.accent/accentDeep/accentGradient/seriesColors 图表色随主题(趋势图/价格历史/热力图峰值/雷达完成度渐变/默认系列色),内联紫色改 var(--sglv-accent*);⑥语义色(金/绿/红/稀有度/勋章渐变/15色标签循环)两主题保持一致;⑦新增 test/sglv-theme.test.js 8 组(T7 零回归哨兵:紫层与 2.11.38 全文一致);⑧SGIS 侧边栏标题栏设置按钮左侧新增调色板快速切换按钮(典雅紫⇄经典蓝一键互切,toast 反馈+偏好持久化);⑨经典蓝侧边栏精调:Part D 手工段——靛蓝暗基底(--sgis-bg 族)→Steam 深蓝 + 标题栏渐变柔化(镜像色 #1a9fff@0.22 亮度过高发白修正) + FAB 紫色光晕 rgba(102,51,238) 补映射 + 收藏库加载渐变保深度;⑩收藏浮窗主题联动:applySglvTheme 每次应用重挂 head 末尾(收藏库 <style> 首开面板才懒注入,物理位置晚于主题层) + 主题层新增 Part E(html[data-sglv-theme="blue"] 前缀高特异性覆盖收藏库 SGC_PANEL_CSS 紫色 8 条,顺序无关) + collection lib 升 1.9.46(JS 模板 6 处内联紫改 var(--sglv-accent 及派生) 带紫色 fallback;发布顺序:先发 lib 1.9.46 再更主脚本 @require 版本号,当前仍 pin 1.9.45=1909158);⑪成就页/展柜页经典蓝统一(Part D 新段):页面底 GitHub 暗色(#0d1117 族,第三种风格)→Steam 深蓝(#141c28 族);成就页痛点收敛——绿色稀有度左条降饱和至 0.45(角标圆点保留全色,稀有度信息不丢)、彩虹进度条→蓝系渐变(已解锁 #1a9fff→#66c0f4/未解锁灰蓝)、NEW 标签绿→蓝、Steam 徽章横幅金青混杂→蓝系、环形完成度数值炫彩→蓝渐变、已解锁名称/计数徽章/点数文字换柔和浅蓝(#d9e8f7/#a9d4f5 系)修正扎眼文字对比;⑫渐变文字渲染修复(侧边栏标题文字被色块吞掉的根因):.sgis-title-text 等用 background 渐变+background-clip:text+-webkit-text-fill-color:transparent 的渐变文字技术,生成层用 background 简写覆盖时隐式重置 background-clip→border-box,文字透明+渐变画满元素=文字消失;生成器系统性修复(extractPurpleOverrides 检测基础规则含 clip:text 时自动附加 -webkit-background-clip/background-clip: text !important),受影响 4 条全修(侧边栏标题/成就环形数值/Steam 徽章数值×2),T8 加防回归断言,浏览器实测 computed style 确认 clip:text+透明填充生效。

## v2.11.38

修复:SGIS 概览页"用户档案获取失败: xpPercent is not defined"——v2.11.28 段渲染器拆分时 _renderProfileXp 残留 7 处裸变量引用(xpPercent/currentIntoLevel/xpDelta/xpToNext/playerLevel/totalXpDisplay),ReferenceError 被 renderProfile 外层 .catch 捕获误报为档案获取失败;统一改为 data.* 前缀(_prepareProfileData 返回对象本就含全部字段)。

## v2.11.29

FEAT-014 TASK-005 评测 Tab 迁移:renderReviewItem 段拆分(header/meta/text/actions/votes)+ _prepareReviewData 数据准备 + onChange 适配层接 buildListToolbar。

## v2.11.30

FEAT-014 TASK-006 社交+洞察迁移:renderSocialContent 段拆分 + renderUserAchievementsContent 段拆分(KPI 接 kpiCards)+ renderMarketInsightSection 条形接 hbarRow。

## v2.11.31

FEAT-014 TASK-007 价格 Tab + 徽章检测段迁移:renderPricesContent 段化(表格段/历史图段/汇总段) + 6 类检测徽章接统一 renderDetectBadge 段渲染器(配置表驱动 DRM/中文语音/资料状态/破解状态/AAA/保护机制)。

## v2.11.32

FEAT-014 TASK-008 morelike 模块迁移:renderSimilarGamesSection 卡片接 renderGameView(第 5 类消费方) + 工具栏接 buildListToolbar(第 7 处消费方) + renderTagRecsSection 加载/空态接 createLoadingHtml/emptyHtml + 模块互斥(PAGE_CTX.morelike)行为不变。

## v2.11.37

FEAT-015 TASK-004 裸调用迁移批次 B:锁区/价格/gamestatus/卡牌 DB 域 9 处 GM_xmlhttpRequest 迁移至 sglvGmFetchRetry/sglvGmFetchTextRetry,loadCardDatabase 失败补 notifyNetFail。

## v2.11.36

FEAT-015 TASK-003 裸调用迁移批次 A:AI/搜索/详情/token 域 13 处 GM_xmlhttpRequest 迁移至 sglvGmFetchRetry/sglvGmFetchTextRetry(core 升 1.0.6:gmFetchText headers 透传 + gmFetchJson onHttpError),静默失败点补 notifyNetFail(资料徽章检测/拥有游戏列表)。

## v2.11.35

FEAT-015 TASK-002 渲染内拉数外提:SGLV 面板侧 owned/showcase/cloudsave 三 Tab 内嵌数据抓取外提为 TAB_RENDERERS.prepare 数据准备步骤(对齐 FEAT-014 SGIS prepareTabData 模式),renderBody 渲染后追加 prepare,渲染函数只消费数据。

## v2.11.34

FEAT-014 TASK-004/006 回归补拆:renderActivityContent 段化(官方动态 4 分区 + personal/family 共用分页时间线段 + 事件绑定段) + renderUserAchievementsContent 段化(KPI/画像/维度/AI/口味/成就 6 段渲染器)——SGIS 11 Tab 入口全部 ≤150 行。
