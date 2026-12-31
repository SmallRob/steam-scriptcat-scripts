# 成就展柜设计（v1.10.0）

> 对象：`steam-profile-beautifier`（Steam 个人主页美化增强）第三个自定义展柜。
> 目标：展示**该主页主人**已解锁的**最稀有成就**，以「成就卡册 / 稀有宝石墙」呈现。
> 状态：已落地（v1.10.0），门禁 **385 项（含 31 项变异自检）**。

---

## 0. 结论先说

1. **成就稀有度是真能拿到的**（与徽章相反）。Steam 官方给成就的**全球完成率**，
   一次请求就能同时拿到「中文名 + 描述 + 图标文件名 + 完成率 + hidden/archived」。
   ⇒ 成就展柜可以**真的展示「全球只有 0.4% 的人拿到」**，不用编。
2. **上游 `steam_achievement_improve` 的取数通道在油猴里不存在** —— 它读 Steam 客户端
   注入的 `window.appAchievementProgressCache`，那是 Millennium 客户端才有的对象。
   ⇒ 只借鉴它的**卡包视觉范式与字段设计**，取数全部自己接。
3. **本地已有可复用的单源**：`shared/steam-achievement-collector.lib.js` 的 `TIERS`
   （稀有度五档）与 `steam-social-core` / SGLV 的口径**三处完全一致**，
   本脚本只做引用，不另写一套。
4. **范围必须手动挑选**。用户库有几百款游戏，全扫必然被限流；成就展柜因此
   定位成「你挑几款 → 展柜采那几款 → 摆出其中最稀有的成就」。

---

## 1. 通道实测（2026-12-10，本机）

| 通道 | 端点 | CORS | 体积 | 个人解锁状态 | 全球完成率 | 中文名/描述/图标 |
|---|---|---|---|---|---|---|
| **B** | `api.steampowered.com/IPlayerService/GetGameAchievements/v1/` | ✅ 回 `ACAO: steamcommunity.com` | 620=3.6KB gzip / 51 条 | ❌ | ✅ | ✅ |
| **A** | `api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/` | ❌ **无 ACAO（实测两次）** | 2.3KB | ❌ | ✅ | ❌ |
| **D** | `api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v0001/`（需 Key） | ✅ | 几 KB | ✅ | ❌ | ❌ |
| **E** | `steamcommunity.com/profiles/<id>/achievements/<appid>`（同源） | ✅ | **0.2~2.3MB/款** | ✅ | ✅ | ✅ |

**结论**：

- **通道 A 不可用**（油猴受 CORS 约束，浏览器会拦）。但**通道 B 一次覆盖 A 的全部信息**
  （还多给中文名、描述、图标、hidden、archived）⇒ 只用 B，不用 A。
- **有 Key 路径** = B（定义 + 稀有度，7 天缓存，按游戏跨账号共享）+ D（个人状态，几 KB/款）
  ⇒ 每款 ~10KB，可覆盖整个库。
- **无 Key 路径** = E（同源整页，一次给全三项）⇒ 每款 0.2~2.3MB，**必须限量 + 渐进采集**。

### 通道 B 真实样本（appid 620，51 条）

```json
{ "internal_name": "ACH.SURVIVE_CONTAINER_RIDE",
  "localized_name": "唤醒闹钟",
  "localized_desc": "人工复活",
  "icon": "SURVIVE_CONTAINER_RIDE.jpg",
  "icon_gray": "SURVIVE_CONTAINER_RIDE_BW.jpg",
  "hidden": false, "archived": false,
  "player_percent_unlocked": "74.0" }
```

图标 URL 现算规则（实测 200 / image/jpeg / 35.9KB）：

```
https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/<appid>/<icon>
```

---

## 2. 数据模型

```js
// 单款游戏的归一 record（与 shared/steam-achievement-collector.lib.js 同构）
{
  appid: 620,
  steamid: '76561198142011559',
  source: 'webapi' | 'ssr',
  privacy: 'public' | 'unknown',   // unknown = 对方成就未公开（≠ 0 解锁）
  total: 51,                        // 全部成就数
  activeTotal: 49,                  // 剔除 archived 后的分母
  archived: 2,
  unlocked: 31,
  items: [                          // [apiName, name, unlocked(0/1), unlockAt(ms), pct(-1=缺), flags]
    ['ACH.SURVIVE_CONTAINER_RIDE', '唤醒闹钟', 1, 1700000000000, 74.0, 0],
  ],
  icons: { 'ACH.SURVIVE_CONTAINER_RIDE': 'SURVIVE_CONTAINER_RIDE.jpg' },
  gameName: 'Portal 2',
  ts: 1757000000000
}
```

**flags**：bit0 = hidden，bit1 = archived（archived 必须剔出完成率分母）。

### 口径纪律（全部有出处，勿凭印象改）

| 纪律 | 说明 | 出处 |
|---|---|---|
| **稀有度五档单源** | `mythic<1 / legend<5 / rare<20 / uncommon<50 / common`，权重 50/20/8/3/1 | `shared/steam-achievement-collector.lib.js` 的 `TIERS`，与 `steam-social-core` 的 `ACH_TIERS`、SGLV 的 `ACH_PARSE.TIERS` **三处一致** |
| **pct 未知落 -1** | 绝不落 0（0 的语义是「几乎没人拿到」） | 同上 |
| **unknown ≠ 0** | `user_achievements` 整条缺失 = 私密（unknown），不是「0 解锁」 | 同上 |
| **单位一律毫秒** | SSR 的 `unlock_time` / WebAPI 的 `unlocktime` 都是秒 → ×1000 | 同上 |
| **archived 剔除分母** | 完成率分母只算有效成就 | 同上 |
| **不编造全球排名** | 只能给官方完成率百分比，**不能说「全球第 N 名」**（分母 Steam 不公开） | `docs/social-center-global-achievement-gap-2026-11-19.md` §2.4 |

> ⚠️ **单位陷阱**：仓库里三套成就实现的单位**不一致** ——
> `steam-achievement-collector` 用**毫秒**，`steam-social-core` 用**秒**，
> SGLV 种子包混用。本脚本**显式声明毫秒**并在门禁里钉死。

---

## 3. 采集策略

### 3.1 范围：手动挑选（≤12 款）

设置面板 →「采集范围」→ 从**该主页主人的游戏库**里勾选。
不做全库扫描：库有几百款，逐款抓必然被限流。

### 3.2 两档通路（由「有没有 API Key」自动决定，用户不必设置）

| | 有 Key | 无 Key |
|---|---|---|
| 定义 + 稀有度 | 通道 B（`achdef` 通道，700ms 间隔，7 天缓存） | 通道 E（同页内含） |
| 个人解锁状态 | 通道 D（`api` 通道，220ms 间隔） | 通道 E（同页内含） |
| 每款体积 | ~10KB | 0.2~2.3MB |
| 触发方式 | 进入视口**自动**采集 | **只在你点「采集成就 / 重新采集」时**才发请求 |
| 采集方式 | 逐款串行、逐款刷新、可中断 | 同上 |

### 3.3 缓存

| 键 | 内容 | TTL |
|---|---|---|
| `spb_achdef_v1_<appid>` | 通道 B 的定义 + 稀有度（**按游戏跨账号共享**） | 7 天 |
| `spb_ach_v1_<steamid>_<appid>` | 个人成就行 | 12 小时 |

LRU：定义 60 款、个人态 40 条。

### 3.4 失败与限流

- 请求统一走 `REQ` 层：全局串行队列、分通道间隔、超时、**429 全局熔断 5 分钟**。
- 熔断触发立刻停止本轮采集并提示「已被 Steam 限流，5 分钟内不再请求」。
- 逐款采集，**每采完一款立刻刷新**（不等全部跑完），可随时「停止」。
- 失败 / 限流 / 空结果**一律不写缓存**。

---

## 4. 视图

| 视图 | 形态 | 说明 |
|---|---|---|
| **成就卡册** `album` | 卡槽网格 | 每张卡：真实成就图标（圆形）+ 成就名 + 全球完成率 + 游戏名；顶部一道分档色条；悬停浮层给「全球 x% 的玩家解锁 · 分档 · 游戏 · 解锁日期」 |
| **稀有宝石墙** `gems` | 按分档分组 | 五档（神话/传说/稀有/少见/常见）各一行，每行是「图标 + 完成率」的宝石 chip；档位色与卡册一致 |

**为什么不复用木架**：木架已被**徽章展柜**占用（`spbb-*`）。成就再上木架两个展柜会长得一样。
本仓上游 `steam_achievement_improve` 的「成就卡包」范式正好是差异化路线。

### 排序（全部本地，不额外发请求）

| key | 含义 |
|---|---|
| `rare` | **最稀有**（pct 升序；同稀有度取**更早解锁**的 —— 先征服的更值得炫） |
| `recent` | 最近获得 |
| `tier` | 按稀有度分档 |
| `game` | 按游戏 |

数量档位：8 / 12 / 16 / 24 / 48（宝石墙需要更多条目才看得出分档）。

---

## 5. 扩展点（下一个展柜怎么接）

| 层 | 新增展柜怎么接 |
|---|---|
| 展柜外壳 | 复用 `officialSections` / `placeSection` / `positionOptions`；区块加 `data-spb-sc="1"` 即自动获得「位置 / 开关 / 工具条 / 设置面板」 |
| 请求治理 | 复用 `REQ`；新通道只需在 `channels` 里加一项间隔 |
| 缓存 | 复用 `CACHE`；新命名空间调 `CACHE.lru(ns, id, keep, prefix)` |
| 数据源 | 只替换 fetcher（通道 B / D / E 已封装在 `fetchAchievementRecord` 里） |
| 新视图 | 注册一个 render 函数，挂到工具条按钮 |
| 新排序 | 在 `ACH_SORTS` 加一项，`achSort` 里加一个分支 |
| 纯函数 | 新逻辑挂 `window.__spbPure`，离线门禁才覆盖得到 |

### 5.1 ★ 已修的扩展点隐患（本次顺手收口）

`officialSections()` 原来写的是：

```js
return s.parentElement === area && !s.dataset.spbsc && !s.dataset.spbb;
```

**每加一个展柜就要改这里**，漏改会让新展柜被当成官方展柜 → 位置语义当场失效
（游戏展柜与徽章展柜互相挤、刷新后位置乱跳）。

v1.10.0 起统一用 **`data-spb-sc="1"`** 标记所有自定义展柜：

```js
return s.parentElement === area && !s.dataset.spbSc;
```

新增展柜**不必再动这个函数**。门禁钉死「三个展柜都带 `data-spbSc`」。

---

## 6. 防返工纪律（门禁钉死）

`node steam-profile-beautifier/test/run-tests.mjs` → **385 项（含 31 项变异自检）**

| 守卫 | 拦什么 |
|---|---|
| `CSS 数组必须以换行拼接` | **通用守卫**：逐个数组检查（不再写死 `BADGE_CSS`）——原来那条正则会**跨数组匹配**，新增第二个 CSS 数组后变异自检会「假绿」 |
| `成就样式限定在 .spba 作用域` | 共享样式 `.spbsc .spbsc-tool` 特异性 (0,3,1) 会压过外部 (0,2,1) |
| `不用通道 A` | 通道 A 无 CORS，油猴里不可用 |
| `无 Key 时不自动发请求` | 重量降级路径不能擅自发请求 |
| `SSR 成就通道间隔 1.5 秒` | 页面 0.2~2.3MB，不能更密 |
| `成就采集受 429 熔断保护` | 熔断逻辑被摘掉 |
| `私密 / 无成就 分型文案` | 私密与「该游戏没有成就」混成一句 |
| `成就范围手动挑选` | 悄悄改成全库扫描 |
| `不编造全球排名` | UI 出现「全球第 N 名」 |
| `三个自定义展柜统一标记 data-spb-sc` | 新展柜漏标记 → 位置语义失效 |
| `成就纯函数已暴露给门禁` | 新逻辑没进 `__spbPure` → 离线门禁覆盖不到 |

### 6.1 本次新增的变异自检（8 条，全部验证过会红）

| 变异 | 后果 |
|---|---|
| 稀有度阈值被改宽 | 分档全乱 |
| 未知完成率被并进 common | 「没数据」显示成「几乎没人拿到」 |
| 解锁时间单位从毫秒退回秒 | 解锁日期回到 1970 |
| archived 不再剔出分母 | 完成率永远差几个 |
| 私密被当成公开 | 私密主页显示成「0 成就」 |
| `schema_v2` 又被当成不匹配 | **整条 SSR 解析链失效**（历史踩坑，见下） |
| 最稀有排序方向被改反 | 展柜名不副实 |
| 成就图标 URL 规则被改 | 图全挂 |
| 无 Key 时也自动发请求 | 重量路径失控 |
| 成就展柜统一标记被摘掉 | 位置语义失效 |

---

## 7. 踩坑记录

### 7.1 `schema_v2` —— 严格相等会整条链失效

Steam 给成就 schema 的 queryKey 加了版本后缀，实测 kind 是 **`schema_v2`**（不是 `schema`）。
用 `k[2] !== 'schema'` 严格相等 → **每一页都判 `no-schema`** → `defs` 为空 → 再判 `no-defs`
→ 整条 SSR 采集链路全废（不是「少数游戏没成就」，是一页都进不来）。

修法 `kindMatches()`：精确匹配优先，**只有 schema 家族**接受 `schema` / `schema_vN`
（正则 `/^schema(_v\d+)?$/`）；`user_achievements` / `globalpercentages` 仍严格相等，
**不做前缀通配**（那两类一旦被误配，会把别的 appid 或别的数据类型当成成就定义）。

与 `shared/steam-achievement-collector.lib.js` / `data-hub` 的 `kindMatches` 同一套算法。

### 7.2 CSS 拼接守卫会「假绿」

原来守卫是 `/const BADGE_CSS = \[[\s\S]*?\n  \]\.join\('\\n'\)/`。
非贪婪正则**会跨数组扫描** —— 一旦文件里新增第二个 CSS 数组（`ACH_CSS`），
把 `BADGE_CSS` 的 `.join` 删掉后，正则仍能在后面那个数组上匹配到 `.join('\n')`
⇒ 变异自检不再变红 ⇒ 守卫等于失效。

修法：改成**逐个数组定位、逐个检查**是否以 `.join('\n')` 收尾。

### 7.3 注释与代码打架

`achSort` 的「最稀有」并列规则，注释写「先解锁的更值得炫」，代码却按时间**倒序**。
门禁的行为用例（排序断言）当场把它抓了出来 —— 注释为准，代码改成升序。

### 7.4 预览页的 `</script>` 提前闭合

把含 `<script>` 的 fixture 直接内联进页面的 `<script>` 块 → 提前闭合 → 整段 fetch 桩变成页面文本。
改成用**文件方式**取 fixture（`realFetch('/fixtures/...')`）。

---

## 8. 验收标准

| # | 项 | 状态 |
|---|---|---|
| 1 | 通道 B 一次给全（中文名 + 描述 + 图标 + 完成率），CORS 实测通过 | ✅ |
| 2 | 通道 A 确认不可用（无 ACAO），已从设计里剔除 | ✅ |
| 3 | 图标 URL 现算规则实测 200 | ✅ |
| 4 | 有 Key 路径每款 ~10KB；无 Key 路径每款 0.2~2.3MB 且**必须手动触发** | ✅ |
| 5 | 五档阈值与仓内三处实现一致 | ✅ |
| 6 | unknown ≠ 0 / archived 剔除 / 毫秒单位 三条契约有门禁 | ✅ |
| 7 | 卡册 + 宝石墙双视图渲染正常（真实图标 + 中文名 + 完成率） | ✅ |
| 8 | 私密 / 限流 / 无成就 / 未选游戏 四种空态各有话说 | ✅ |
| 9 | `officialSections` 泛化为统一标记，新展柜不必改它 | ✅ |
| 10 | 门禁 385 项 / 31 项变异自检全绿 | ✅ |
| 11 | 无头渲染四态截图（卡册 / 宝石墙 / 429 / 私密） | ✅ |

### 未验证 / 留作后续

- **未在真实浏览器 + 登录态下端到端跑过**（sctl 扩展未连接）。目前用
  「本机 Edge 无头渲染 + 真实 Steam 接口产出的 fixture」代替，
  脚本侧走的是**真实代码路径**（通道 B + D 解析 + 合并 + 排序 + 渲染）。
- **通道 E（无 Key 降级路径）的 SSR 解析**只做了离线 fixture 验证，
  没有拿真实 SSR 整页跑过（Steam 对本机 IP 限流严重）。
- 未做「未解锁的稀有成就」（缺口墙）—— 留作扩展点，见 §5。
