# 社交中心升级开发计划

> 状态：M1–M4 已落地 + 深度大盘已落地 + 玩家画像已落地 + 游戏拥有数排行已落地 + **游戏比对页重构已落地（宿主 4.18.0，Core 2.2.0，Center 3.2.0，2026-10-22）**
> 宿主：`steam-activity/steam-activity-modern.user.js`（当前 4.18.0）
> 不改：`steam-friend-manager/steam-friend-manager.user.js`
> 参照：SGLV 的 `PTW_HOST` + `@require` IIFE 库（主脚本留桥，能力与界面进库）

## v4.18.0 游戏比对页重构落地记录（2026-10-22）

用户要求「优化社交中心游戏比对功能，使用前端设计技能重构」。用 `visual-page` 技能的**方法论**（chart-first、CJK 密度、禁止 3 等分卡横排、bench 条形图、inline SVG 图标、anti-slop）重做比对页，但**保留产品既有的深色 Steam 视觉语言**，没有套用技能的浅色 Data UI 主题与 Outfit 字体。

| 改动点 | 内容 |
| --- | --- |
| 入口 | 比对页顶部 `data-cmpmode` 模式切换：`一对一 / 多人交集 / 单游戏`，三个 stage 共用一整屏（`data-cmpstage` + `hidden`）。**选择即自动计算**，删除 `#ssc-pair-go`「开始比对」与 `#ssc-many-go`「看交集」两个整幅渐变按钮及其监听 |
| 一对一 | 首屏 = **韦恩图**（嵌套 `clipPath`，交集区绿色高亮）+ 4 条占比 bench（共同占我库 / 共同占 TA 库 / 我的库规模 / TA 库规模）+ 时长合计；下面是分段切换（共同 / 我独有 / TA 独有）与逐游戏双人时长条 |
| 多人交集 | 勾选框墙 → **头像胶囊**（点选即算，最多 4 人；首次进入预选「我 + 第一位好友」，避免首屏空白）；顶部「共同 N 款 · 它占每个人库的比例」逐人占比条，下面每款游戏一行、每人一条时长条（配色按人循环 c1–c4） |
| 单游戏 | 改成**真正的时长条形图**（每人一行、按时长降序、头像 + 条 + 时长），不再是普通列表 |
| Core 2.2.0 | `compareManyLists` 补 `people[].total`（每人游戏库规模），界面据此算「共同游戏占各人库的比例」；其余数据接口（`comparePair` / `compareMany` / `rankGame` / `searchGames`）未动 |
| Center 3.2.0 | 比对页标记与样式重写：新增 `.ssc-cmp-stage` / `.ssc-venn` / `.ssc-cmp-ovrow` / `.ssc-cmp-segs` / `.ssc-cmp-bench` / `.ssc-cmp-picker` / `.ssc-cmp-chart` / `.ssc-cmp-chart-row`；删除旧三栏布局的全部死样式（`.ssc-split` / `.ssc-cmp-card` / `.ssc-cmp-hd` / `.ssc-cmp-ico` / `.ssc-cmp-kpis` / `.ssc-cmp-overlap` / `.ssc-cmp-legend` / `.ssc-cmp-people` / `.ssc-cmp-person` / `.ssc-cmp-list` / `.ssc-cmp-bar` / `.ssc-cmp-rank-no` / `.ssc-cmp-av` / `.ssc-cmp-checks` 等） |
| 宿主 4.18.0 | `SOCIAL_LIB_CORE='2.2.0'` / `SOCIAL_LIB_CENTER='3.2.0'`；`@require` 指向 scriptcat `8518/2.2.0`、`8517/3.2.0` |
| 验证 | `node --check` ×3 过；`steam-activity/test/ssc-profile.test.js` **138 项断言全过**（新增 [21] 节：`compareManyLists` 的 `people[].total` 与共同占比口径）；Chrome 实测三个模式 + 5 个页面无 console 报错、无横向溢出 |

### 重构前的实测数据（留档）

旧版三栏布局实测：每栏高 945px，但内容只有 **111 / 112 / 16 字**；首屏 `#ssc-pair-out` 长度为 0（不点「开始比对」没有任何输出）；多人交集是 12 项复选框墙。三栏各占 1/3 宽度，内容挤在 1/3 里、另外 2/3 全空。

### 口径与纪律

- 比对页的**数据源不变**：仍然是已索引好友的游戏库缓存，打开页面不发请求。
- **占比口径**：共同游戏数 ÷ 各人库规模（`people[].total`）。库规模来自缓存快照，不是 Steam 全量库存 —— 界面只写「共同占 TA 库」，不写「库存重合度 73%」这类容易被当成全量的说法。
- 韦恩图与占比条只表达**数量关系**，不编造时长/金额；时长一律是缓存里的 `playtime_forever`，未开封显示「没玩过 / 0h」。
- 多人交集超过 4 人直接提示「最多选择 4 人」并拒绝，韦恩图无法扩展到 3–4 集合。

### 踩坑记录（留给下一次）

- ⚠️ **stage 的属性名不能叫 `data-cmpmode`**：模式切换按钮本身用 `data-cmpmode`，stage 再用同名属性会让选择器互相命中（按钮被当成 stage 隐藏）。stage 用 `data-cmpstage`。
- ⚠️ `.ssc-cmp-bar` 里的 `select` / `input` 不会继承 `.ssc-tools` 的暗色表单样式，需要单独补同名规则，否则在深色底上是白底黑字。
- ⚠️ 游戏图标在行内垂直居中会和顶对齐的文字错位：`.ssc-cmp-row{align-items:flex-start}` + 图标 `margin-top:1px`。

### 后续待办（接续从这里开始）

1. **发布（必做）**：Core / Center 库发 scriptcat 新版本（**8518→2.2.0、8517→3.2.0**），宿主 `@require` 已指向这两个版本号 —— **脚本猫发布完成前社交中心会提示「库未就绪」**（刻意保留的约定）。
2. 可选打磨：比对页支持「共同游戏按时长差排序」「导出对比清单」；多人交集支持按在线状态筛选；画像页导出（照搬 data-hub 的 `hub report` 自包含 HTML + 内联 SVG）；五维雷达补 hover tooltip；吃灰榜支持按「原价 / 好评率 / 评测数」切换排序。

## v4.17.0 游戏拥有数排行落地记录（2026-10-22）

用户反馈：排行功能需要知道「哪些游戏好友拥有得最多」，例如 CS2 有 100 人拥有。现有 `rank(kind)` 是**按指标排好友**；这一版是**转置** —— 按好友拥有数排游戏。

| 改动点 | 内容 |
| --- | --- |
| 入口 | 好友排行页顶部「排好友 / 排游戏」切换（`data-rankview`）+ 门槛下拉（至少 2/3/5/10 人拥有）。切到游戏视图时隐藏好友维度的指标页签 |
| Core 2.1.0 | `gameOwnershipRank({ minOwners, limit })`：跨所有已索引好友的 `games:<steamid>` 缓存做转置聚合 → 每个 appid 的拥有人数 + 合计时长 + top 8 拥有者预览；按拥有数降序（同数按时长降序）。**纯读缓存不发请求**；记忆化 key = 库缓存版本号 + 名单版本 + 门槛，`putGames` 自增版本号使缓存自动失效 |
| Center 3.1.0 | 游戏视图每行：序号 + 游戏图标（Steam CDN capsule）+ 名称 + 拥有者头像条 + 拥有人数条 + 占已索引好友百分比 + 「谁有」按钮；点「谁有」就地展开拥有者列表（按游玩时长降序，未开封标「买了没玩」），点人进好友抽屉。索引进行中每 1.6s 节流刷新 |
| 宿主 4.17.0 | `SOCIAL_LIB_CORE='2.1.0'` / `SOCIAL_LIB_CENTER='3.1.0'`；`@require` 指向 scriptcat `8518/2.1.0`、`8517/3.1.0` |
| 验证 | `node --check` ×4 过；`steam-activity/test/ssc-profile.test.js` **130 项断言全过**（新增 [17]~[20] 四节）；Chrome 实测无 console 报错 |

### 口径与纪律

- 范围 = **好友，不含本人**（用户明确要的是「你的好友内」）。
- 只统计**已索引游戏库**的好友 → 界面必须同时给「已索引 N / M 位好友」与百分比，否则「11 人拥有」会被误读成「全部 12 个好友里 11 个拥有」。与 M4「游戏数 / 总时长 / 近两周只统计已索引的人」同一纪律。
- 每人一款游戏只计一次（去重），同一游戏名以先遇到的为准。
- **不新开页签**：排行页内切视图，而不是加第 6 个页 —— 这是同一族功能，用户反馈里说的是「排行功能」。

### 踩坑记录（留给下一次）

- ⚠️ 新函数**不能叫 `renderGameRank`**：比对页已有一个同名函数（单游戏时长），函数声明提升后同名者后者覆盖前者，会把新视图静默渲染到 `#ssc-game-out` 去 —— 现象是「点了没反应但没有报错」。已改名 `renderOwnershipRank`，并在代码里留了注释。加新渲染函数前先查重。
- ⚠️ `hidden` 属性配 `display:flex` 的父级会失效：`.ssc-tools{display:flex}` 覆盖了 UA 的 `[hidden]{display:none}`。必须补 `.ssc-tools[hidden]{display:none!important}`。DOM 探针查 `element.hidden === true` 会误判为「已隐藏」，**只有截图能看出来**。

### 后续待办（v4.17.0 当时的记录，已由本文顶部 v4.18.0 段落接续）

1. **发布（必做）**：Core / Center 库发 scriptcat 新版本（当轮为 8518→2.1.0、8517→3.1.0；**最新版见本文顶部 v4.18.0 待办：8518→2.2.0、8517→3.2.0**），宿主 `@require` 已指向这两个版本号 —— **脚本猫发布完成前社交中心会提示「库未就绪」**。
2. 可选打磨：游戏拥有数排行支持「按拥有者在线率排序」「显示共同拥有该游戏的共同好友数」；把画像页导出（照搬 data-hub 的 `hub report` 自包含 HTML + 内联 SVG）；五维雷达补 hover tooltip；吃灰榜支持按「原价 / 好评率 / 评测数」切换排序。

## v4.16.0 玩家画像落地记录（2026-10-22）

参照 `data-hub/src/profile.js`（口径见 `docs/private-database-design.md` §4.10）移植进社交中心。遵守本文件全部「决定」：画像页只读缓存，打开时不发任何请求。

| 改动点 | 内容 |
| --- | --- |
| 入口 | 社交中心顶栏新增「玩家画像」页签（深度大盘之后）。页内可切画像对象：本人 + 已索引好友 |
| Center 3.0.0 | 画像页五块：① 称号 Hero（稀有度徽章 SSR/SR/R/N + 称号 + 语录 + 参考标签）② 未开封率大数字 + 概览胶囊 ③ 总体库存概览 8 张 KPI ④ 五维雷达（SVG 五轴，缺维度画折线并标「—」）⑤ 时长阶梯 7 档 + 阶梯热力格 + 近 14 天活跃热力；右列：个人吃灰排行榜（未开封 × 原价降序，点击进商店页）、被冷落的神作（好评率 ≥ 90 ∧ 评测 ≥ 1000，前 10 条 + 其余计数）、最亏/最值（cph 双栏）、清灰倒计时（exact → estimated → unavailable） |
| Core 2.0.0 | 价格层 `IStoreBrowseService/GetItems/v1`（100 appid/批、3 路并发、匿名可用、24h TTL，缓存键 `prices`）；评测层 `store.steampowered.com/appreviews/<appid>?json=1`（7 天 TTL，缓存键 `reviews`）；画像引擎 `profileAggregate` / `profileHeat` / `profileDustRank` / `profileSubjects` + 纯函数 `computeLadder` / `computeStock` / `computeCountdown` / `computeNeglected` / `computeCph` / `computePersona`（口径移植自 data-hub §4.10，浏览器端差异写在各自 `basis` 字段） |
| 宿主 4.16.0 | `SOCIAL_LIB_CORE='2.0.0'` / `SOCIAL_LIB_CENTER='3.0.0'`；`@require` 指向 scriptcat `8518/2.0.0`、`8517/3.0.0`；**库版本不一致不再整体拒绝挂载**，改为告警 + 按能力降级（画像页缺 Core 能力时给说明页），避免「库已发布、宿主未发布」窗口期整个社交中心消失 |
| 验证 | `node --check` ×3 过；`steam-activity/test/ssc-profile.test.js` vm 端到端 **106 项断言全过**；Chrome 实测视觉验证（`steam-activity/test/preview-profile.html` 夹具 + playwright）无 console 报错；原有四页（大盘/数据/排行/比对）逐页切换无回归 |

### 与库端（data-hub）的三处差异 —— 都在界面口径里写明

| 指标 | 库端 | 浏览器端 | 界面标注 |
| --- | --- | --- | --- |
| 时长证据 | 从多个快照源里挑「有时长证据」的子集 | `GetOwnedGames` 是 Steam 权威单源，库内条目天然带时长 → 分母 = 游戏条目数 | 「不存在『时长未知』档」 |
| 消费指数 | `spend` 表真实流水 | 拿不到流水 → 用「库存挂牌原价合计」做 **proxy** | 维度标 `proxy`，明细写「非历史实付价」 |
| 被冷落的神作 | appdetails 全量好评率快照 | 按需拉 appreviews（只补吃灰榜头部，默认上限 60 条） | 「本榜是**已覆盖部分的榜单**，不是全库榜单」+ 覆盖率百分比 |

### 「全服吃灰」为什么留空

它需要「全 Steam 平台的未游玩比例」这一**外部参数**，浏览器端算不出来。按库端纪律标成「不可算 · 需外部全平台未游玩比例」，**不编数**（与 `data-hub/src/profile.js` 的 `computePopulation` 口径一致）。

### 后续待办（v4.16.0 当时的记录，已由本文顶部 v4.17.0 段落接续）

1. **发布（必做）**：Core / Center 库发 scriptcat 新版本（当轮为 8518→2.0.0、8517→3.0.0；**最新版见本文顶部 v4.18.0 待办：8518→2.2.0、8517→3.2.0**），宿主 `@require` 已指向这两个版本号 —— **脚本猫发布完成前社交中心会提示「库未就绪」**。
2. 可选打磨：画像页支持导出（照搬 data-hub 的 `hub report` 自包含 HTML + 内联 SVG）；五维雷达补 hover tooltip；吃灰榜支持按「原价 / 好评率 / 评测数」切换排序；阶梯热力格支持按档位筛选。
3. 数据缺口（承接 `docs/data-hub-upgrade-roadmap.md` §2 的 G1）：浏览器端 `playtime_2weeks` 覆盖率低时，清灰倒计时会退到 `estimated`（偏乐观）。可考虑把 `snaps` 日快照喂给倒计时速度侧，提高 `exact` 命中率。

## v4.10.0 深度大盘落地记录（2026-10-16）

参照 `steam-friend-manager-1.5.3.js` 大盘（截图：Hero 五卡 / 时长排行 / 环图 / 热力图 / 好友数排行）移植进社交中心，遵守本文件全部「决定」：大盘只读缓存，打开时不发任何深度请求。

| 改动点 | 内容 |
| --- | --- |
| 入口 | 好友面板头部 `.sf-fp-header-actions` 首位（同步/设置按钮左边）`#sf-fp-social-btn`，青色高亮 `.sf-fp-social`；旧 `createSocialButton()`（body 直挂、无定位 CSS 的 v4.9.1 遗留）已删。点击：关瀑布流 → 关好友面板 → `Center.open()`；`_socialReady=false` 时 toast |
| Center 2.0.0 | 四页：**深度大盘（默认）**/ 好友数据 / 好友排行 / 游戏比对。大盘 = Hero 五卡（好友数 x/上限、在线、游戏中、近2周总时长、公开·私密，count-up）+ 4 仪表（在线率/游戏占比/好友位使用/公开率，SVG 270° 弧 `pathLength=100`）+ 时长 Top10（金银铜+游戏时长条）+ 热门游戏环图（Top8+其他，`stroke-dasharray` 分段，图例 hover 联动）+ 14 天热力图（Top12 好友 × 5 档青色）+ 好友数排行条形。开屏轨道加载动画约 850ms；索引 tick 每 1.6s 节流 live 重渲（保留滚动、跳过动画）；`prefers-reduced-motion` 全降级 |
| Core 1.1.0 | `dashAggregate()`（纯缓存聚合：recent2w 求和/时长榜 top10/topGames top3/热门游戏 appid 聚合（分钟+人数）/热力图/`libpriv` 公开私密/coverage）；`recordSnap()` 快照（`fetchRecent` 成功后写 `snaps`，每人每天一条累计总时长，留 21 天；热力图取相邻日差值，首日无基线为 null）；`markLibPrivate()`（`GetOwnedGames` 空 response → `libpriv`，索引成功清除）；`startLevelJob` 补本人等级；好友上限 `min(2000, 300+等级×5)`（同 friend-manager 口径） |
| 宿主 4.10.0 | `SOCIAL_LIB_CORE='1.1.0'` / `SOCIAL_LIB_CENTER='2.0.0'`；`@require` 暂切本地 `<本地源码库>/steam-activity/libs/*.lib.js`（**发布时改回 scriptcat `8518/1.1.0`、`8517/2.0.0`，且只能保留一组 @require**） |
| 验证 | `node --check` ×3 过；`test/_tmp_ssc_dash.test.js` vm 端到端 21 项断言全过（模拟全部 Steam API：名单→等级→索引（含私密 F6 不计入）→共同好友→dashAggregate 全字段断言，含 topGames 图标 URL、热门游戏聚合 players、单日快照全 null 格） |

数据约束重申（与 M1–M4 决定一致）：热力图按天累积——当天索引/刷新才有当天快照列；好友数排行只显示 `mutual:` 缓存（单人抽屉查询过才有），不做全员扫描；近2周口径只统计已索引好友。

### 后续待办（v4.10.0 当时的记录，已由本文顶部 v4.16.0 段落接续）

1. ~~**浏览器视觉验证（未做，被叫停）**~~ —— **2026-10-22 已补做**：用 `steam-activity/test/preview.html` 夹具 + Chrome（playwright channel=chrome）实测，深度大盘五卡/仪表/环图/热力图渲染正常，逐页切换无 console 报错；画像页另见 `steam-activity/test/preview-profile.html`。
2. ~~发布~~ —— v4.10.0 已发布（8517→2.3.0、8518→1.2.0）。当前待发布的是 8517→**3.2.0**、8518→**2.2.0**（见本文顶部「后续待办」第 1 条）。
3. 可选打磨：比对页封面化（v4.9.1 @description 声称但两版都未实现）；热力图日期列悬浮显示数值；大盘「其他 N 款」桶点击展开明细。


把好友管理器里加载慢的「好友深度大盘」迁到好友动态页，升级为社交中心：看动态、看好友数据、看好友排行、比对游戏和游玩时间。大盘不整段塞进主脚本，拆成两个库。好友管理器的家庭组、个人库、系列 / Humble、好友页徽章都不搬。

## 为什么不能原样搬

好友管理器大盘慢，是因为开面板就跑全员 enrichment，并且进度回调整表重绘。

| 步骤 | 行为 | 迁过去时 |
| --- | --- | --- |
| 名单 + 摘要 | `GetFriendList` + `GetPlayerSummaries`，每批 100 | 允许打开后后台补，先画缓存 |
| VAC | `GetPlayerBans`，每批 100 | 后台分批，必须循环到底 |
| 等级 | `GetSteamLevel` 一人一次，并发 30；每 800ms 重建整表 | 可暂停后台任务，进度只改数字 |
| 共同好友 | 每人一次 `GetFriendList`，并发 20，失败再扫 | 不自动跑，只在点开某人时查 |
| 卡片 | 一次画出全部好友 | 虚拟列表 |

动态插件已有、本计划不重写的部分：动态筛选、懒加载、瀑布流、截图浮层、好友窄列表、单人抽屉（概览 / 游戏库 / 对比 / 分析）、个人游戏库、设置窗、`sf_activity_db`。

已知缺陷，在 M3 用 Core 替换，不在 M1 大改抽屉：

- `fetchMutualFriends` 把 `fetchFriendListApi` 的 `{ own, friends }` 当成数组 `.map`，共同好友页会落到空结果。
- `fetchPlayerBansApi` / `fetchPlayerSummariesApi` 单次只取前 100 个 id。全员请求必须在 Core 里按 100 循环。

## 库与主脚本边界

库放在 `steam-activity/libs/`。加载顺序：core → center → 主脚本握手。

```
steam-activity/libs/steam-social-core.lib.js      window.SteamSocialCore
steam-activity/libs/steam-social-center.lib.js    window.SteamSocialCenter
steam-activity/steam-activity-modern.user.js
```

主脚本 `@require` 这两个文件。本地开发先用仓库内路径；发布时改成脚本站 URL，并加一条校验：发布头里的库版本与 `libs/` 源文件头一致。油猴的 `@grant`、`@connect`、`@resource`、`@match` 只留在宿主，不写进库。

### 进 `steam-social-core.lib.js`

零页面 DOM。不查询 `#blotter_page`，不依赖动态插件的 CSS 类名。

- IndexedDB：`steam_social_db` / store `kv`。与 `sf_activity_db`、好友管理器 `sfd_*` 隔离。
- 内存镜像 + 异步写，读是同步的（对齐现有 `_dbGet` / `_dbSet` 用法，但是独立库）。
- 分批 Steam Web API：好友名单、摘要、VAC、等级、`GetOwnedGames`、近两周。遇 429 降并发并退避。
- 纯函数：KPI、搜索、排序、一对一比对、2–4 人交集、单游戏时长榜、排行（只吃已缓存游戏库）。
- 可取消任务：`startLevelJob`、`startLibraryIndexJob`。打开中心不得自动调用这两个。

建议 key：

| key | 内容 | 何时写 |
| --- | --- | --- |
| `roster` | `{ steamId, friends[], own, updatedAt }` | 名单刷新 |
| `vac` | `{ [steamid]: ban }` | VAC 任务 |
| `level` | `{ [steamid]: number }` | 等级任务，长缓存 |
| `games:<steamid>` | `{ games, total, updatedAt }` | 索引任务或单人打开时 |
| `recent:<steamid>` | `{ games, updatedAt }` | 同上 |
| `mutual:<steamid>` | `{ count, ids, private, updatedAt }` | 仅按人查询 |

游戏库记录不要在打开中心时对所有好友预拉。

### 进 `steam-social-center.lib.js`

只画社交中心。样式前缀 `.ssc-`，库内 `GM_addStyle`，不改主脚本里现有的 `.sf-` 样式。

- 全屏层，三个页：**好友数据**、**好友排行**、**游戏比对**。
- 好友数据：KPI、搜索、排序、虚拟列表。点一个人调用 `host.openFriend`。
- 排行：好友天数、在线、已缓存等级立即可排；游戏数 / 总时长 / 近两周只统计已索引的人，并显示「已索引 N / M」。
- 比对：一对一、2–4 人、单游戏时长。数据只来自已索引库。
- 索引进度：开始 / 暂停 / 继续。进度不重建列表。

`SteamSocialCenter.init(host)` 在库缺失、`apiVersion` 不一致、或 host 缺硬依赖时返回 `false`。主脚本隐藏入口，动态页其余功能继续可用。

### 留在主脚本

新增控制在约 150–250 行：`SOCIAL_HOST`、入口按钮、握手与降级。不要把中心的列表、排行、比对 DOM 写回主文件。

| 保留 | 原因 |
| --- | --- |
| 动态筛选、懒加载、瀑布流、截图浮层、布局切换 | 绑在 blotter 上 |
| 好友窄列表、单人抽屉、个人游戏库、设置窗 | 中心只负责跳进抽屉 |
| API Key / SteamID 的存储和设置 UI | 抽屉和游戏库仍在用 |
| 右下角入口，以及与瀑布流浮层互斥 | 页面级按钮 |
| `@connect` 里已有的 `api.steampowered.com` 等 | 库发请求靠宿主授权 |

不进本轮库：家庭组、Humble、系列折扣、绝版库、好友页 DOM 徽章、`shared/sglv-plugin-host`。`__PLUGIN_HOST__.storage` 的 `shared:friends` 留到中心稳定之后，避免活动页多一个启动依赖。

## Host 契约（apiVersion = 1）

主脚本在两个库的 `@require` 之后组装。库只通过这个对象拿页面能力。

```js
const SOCIAL_HOST = {
  apiVersion: 1,
  getApiKey() { /* 现有 getApiKey */ },
  getMySteamId() { /* 现有 getMySteamId */ },
  openFriend(steamId, name, avatar) { /* 现有 openFriendActivity */ },
  showToast(message, type) { /* 现有 showToast */ },
  // 宿主已 @grant GM_xmlhttpRequest。库内也可直接用，但优先走 host，方便测试替换。
  gmFetchJson(url, timeoutMs) { /* 包一层 GM_xmlhttpRequest，返回 JSON */ },
};
```

硬依赖：`apiVersion === 1`、`getApiKey`、`getMySteamId`、`openFriend`、`showToast`。缺任一项，中心不 init。  
软依赖：无 Key 时中心仍可打开，名单页说明需要 Key，不发 Web API。

库不读取 `#blotter_page`、`#sf-filter-bar`、`#sf-friend-panel`。

## 加载契约

打开中心的第一屏只读 `steam_social_db`。有缓存就先画 KPI 和列表，目标是打开后立刻有内容，而不是先转圈等全员请求。

自动允许的网络只有名单 + 分批摘要（缓存缺失或过期时）。VAC 可以在名单完成后低优先级补，不挡列表。

禁止在 `init` 或打开时调用：全员 `GetSteamLevel`、全员共同好友、全员 `GetOwnedGames`。

## 分步执行

每步单独可合入。上一步没做完时，动态页行为保持 4.8.1。好友管理器全程不改。

### M1 空壳

- 新建两个库的 IIFE 头和 `window` 导出。Core 先导出 `version` / `apiVersion`。Center 导出 `init(host)`。
- 主脚本增加 `@require`、`SOCIAL_HOST`、一个入口按钮。
- `init` 成功才显示入口。失败时 `console.warn`，不抛到动态初始化外面。
- 中心能打开、关闭，三个页是空状态，不发请求。
- 与瀑布流同时打开时，中心盖在上面或互斥关掉瀑布流，二选一，M1 定死并写进本文件的「决定」节。默认：打开中心时关掉瀑布流浮层，避免两层全屏叠在一起。

验收：无库（临时去掉 `@require`）时动态筛选和瀑布流仍可用；有库时只出现空中心。`node --check` 三个文件通过。

### M2 好友数据

- Core：`loadRoster()`、`refreshRoster()`、KPI / 搜索 / 排序纯函数。摘要按 100 人循环到结束。
- 排序字段：好友天数、状态、名字、等级（无缓存则排到末尾）、国家。
- 好友天数用 `friend_since` 计算。`friend_since` 缺失不算「30 天内新好友」。
- Center：KPI（总数、游戏中、在线、离线、新好友、国家数、VAC 已知数）、搜索框、排序、虚拟列表。
- 打开顺序：读缓存 → 渲染 → 缓存过期再 `refreshRoster`。刷新不销毁滚动位置。
- 点卡片调用 `host.openFriend`。

验收：第二次打开不重复打满摘要请求；几百人列表滚动不一次创建全部节点；无 Key 时有说明、无报错。

### M3 按需补全

- VAC：分批写入 `vac`，KPI 的封禁数随批次增加，不整表重建。
- 等级：`startLevelJob` / `pause`。并发低于好友管理器的 30，建议 8。只更新对应行的等级文字。
- 共同好友：只在单人查询时写 `mutual:<steamid>`。中心列表如果要显示人数，只显示已有缓存，不触发全员扫描。
- 主脚本抽屉的共同好友改为调用 Core。删掉或停用把返回值当数组的那段 `fetchMutualFriends`。

验收：打开中心的网络面板里没有 N 次 `GetSteamLevel` 和 N 次 `GetFriendList`（N = 好友数）。手动开始等级任务后可以暂停，已完成的等级还在。

### M4 排行与比对

- Core：`rank(kind)`、`comparePair(myId, friendId)`、`compareMany(ids)`、`rankGame(appid)`、`startLibraryIndexJob`。
- 排行种类：`days`、`status`、`level`、`gameCount`、`playtime`、`recent2w`。后三个只包含已有 `games:` / `recent:` 的人。
- 索引任务并发 3–5，私密或失败跳过并计数，可暂停，下次从缺缓存的 id 继续。
- Center：排行表 + 「已索引 N / M」+ 开始/暂停。比对三块 UI 调用上面的纯函数，不在界面层再算一遍交集。
- 主脚本 `computeGameComparison` 改为调用 `SteamSocialCore.comparePair`，避免两套时长口径。

验收：未点「补齐索引」时，游戏数 / 时长榜只有历史上打开过的好友。点暂停后请求停止。一对一结果与抽屉对比页一致（都有 / 独有 / 总时长）。

### 明确不做（另开任务）

- 从好友管理器删除大盘、`autoRefreshFriends`、全员等级和共同好友扫描。
- 把 `sfd_cached_friends_data`、等级、VAC、`sfd_og_*` 迁进 `steam_social_db`。
- 写入 `__PLUGIN_HOST__.storage` 的 `shared:friends`。
- 把单人抽屉或瀑布流搬进社交库。

## 决定（执行时不要再改口）

1. 社交库自带 `steam_social_db`，M1–M4 不复用 `SGLVCore` 的 `sglv_*` key，也不加载 plugin host。
2. 单人抽屉留在主脚本，中心用 `openFriend` 跳转。
3. 打开中心时关闭瀑布流浮层。
4. 游戏库索引是用户动作，不是打开动作。
5. 好友管理器本计划零改动。

## 执行前检查

- 主脚本版本仍以 4.8.1 为基线；若已升高，在库头注释里写明对照的宿主版本。
- `@connect` 已包含 `api.steampowered.com`。新增域名才改宿主头。
- 入口按钮沿用现有 FAB 间距（60px），不要盖住瀑布流 / 好友 / 游戏库按钮。设置 FAB 已不在右下角，不要把它加回来。
