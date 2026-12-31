# Steam 购物车增强

# Steam 购物车增强（Steam Cart Enhanced）

![Steam 购物车增强首图](market/cover-16x9.png)

> 油猴脚本 ｜ 目标页：`https://store.steampowered.com/cart` + `https://checkout.steampowered.com`
> **外币价格看不懂、折扣到期易错过、跨区比价太麻烦，想只结算购物车里的一部分也做不到。**
> 在购物车内直接完成人民币换算、优惠倒计时、跨区价与 ITAD 史低对比、部分结算与暂存商品。
> v1.8.0 「批量」页签升级智能导入：粘**游戏名**清单也能导（storesearch 自动解析）；导入前先出 **dry-run 预览** —— 本人/家庭库已有、无折扣、低置信匹配默认不勾，确认后才加购；愿望单×折扣一键导入、预算护栏（合计 vs 钱包余额）、加购完生成省钱卡；无 ITAD Key 时史低自动兑底 CheapShark（零配置）。
> v1.7.0 新增「批量」页签：粘贴链接/ID 批量加购（3 并发 + GetCart 回读校验）、导出可分享清单、转送礼/转自用、清空购物车——全部走 2026-12 新通道（同源表单 + um 网关，无需 token）。v1.6.1 修复了行内增强的周期性闪烁。

---

## 功能

### 1. 人民币换算旁注（行内）

```
₹459.00
≈ ¥32.49          ← 原价也换算
₹59.00
≈ ¥4.18           ← 现价换算，悬停看来源
```

- **追加旁注，不动 Steam 原样式** —— 折扣色、划线、字号原封不动。
- 悬停提示写明五件事：**汇率口径 / 数据来源 / 牌价日期 / 原始金额 / 精确汇率**。
  不写清楚来源的换算价没有意义。
- 双锚点汇率（复用仓库的 `shared/fx-core.lib.js`）：
  - **Steam 参考价**（AugmentedSteam 交叉表）—— 贴近 Steam 自己区域定价用的口径，**默认**；
  - **即期市场牌价**（Frankfurter/ECB → jsDelivr currency-api → er-api）；
  - 两个口径都拿得到时，面板里显示两者与**分歧度**（超过 3% 会标黄）。
- 可手动钉一个汇率（按你实际刷卡/购汇的成本），优先于接口值。
- `unknown ≠ 0`：汇率没取到就显示 `≈ —`，绝不用 0 充数。

### 2. 折扣到期倒计时

```
剩 2 天 23 小时
```

来自 Steam 官方接口的 `active_discounts[].discount_end_date`。
分档着色：≤24h 红 / ≤72h 橙 / ≤7d 黄 / 更远不标。

### 3. 跨区比价

```
印度 ₹59.00   中国 ¥6.24   美国 $1.94
```

最低价的一区用绿色标出（与 Steam 折扣标签同色）。

- 数据来自 Steam 官方 `IStoreBrowseService/GetItems`（**匿名可用**，换区靠 `context.country_code`）。
- **「最便宜」会把你自己所在的区一起算进去**。这是刻意的：
  只在候选区里挑会给出误导结论 —— ₹59 按汇率折 ¥4.18，而国区实价 ¥6.24，
  只比 CN/US 会说「国区最便宜」，其实你手里更便宜。
- 各区相对你当前价的贵/便宜百分比在悬停提示里。
- 缓存 6 小时；**直接复用愿望单侧栏的跨区缓存**（`swe_region_cmp_cache_v2`），那边跑过就不重复请求。

> Steam 的**区域定价不是按汇率换算的**（国区 ¥6.24 ≠ 印度 ₹59 按汇率折的 ¥4.18），
> 所以「汇率折算」和「跨区实价」是两件事，脚本两个都给。

### 4. ITAD 真实史低（可选）

在设置页按引导填写免费 API Key（申请入口：<https://isthereanydeal.com/apps>）后启用。
行内史低徽标三档位（v1.6.0）：`史低 $1.23`（已到达，绿色）／`等一等`（比史低贵 >30%，红色，建议等打折）／近史低（黄绿色）。缓存 6 小时。
**v1.8.0 零 Key 兑底**：不填 Key 也能用 —— 自动改走 CheapShark 免费全店史低（USD 口径，与 ITAD region=us 一致）；有 Key 仍走 ITAD（精确到区域）。

### 4b. 「比史低」合计卡（v1.6.0 · playbook 场景 A）

右下角面板「购物车」页签的对账行里有**比史低** —— 有史低数据的项全部折算到目标货币后，
显示「比全史低共多花 ¥X」（或已达史低），并标注 `已史低 n · 建议等 m`。
这单"现在买还是等打折"一眼判断；折算失败 / 缺史低的项静默剔除，绝不显示假数字。

### 5. 部分结算（勾选列 + 批次暂存 + 一键恢复）

- **≥80% 一键勾选**（v1.6.0）：部分结算工具条新增「≥80%」按钮——勾选所有深度折扣项直接买，其余取消勾选先暂存，等打折再说
- 结算批次随行落盘**账本四件套**（v1.6.0）：金额 / 币种 / 折扣 / 时间戳，与「市场增强·游戏投入」「消费分析」逐笔口径对齐；缺失按空存，绝不猜 0

- 购物车每行出现**勾选框**，工具条提供「全选 / 全不选 / 反选 / ≥80%」与所选合计（含人民币折算）。
- 勾掉不想买的项再点「结算所选 / 跳转至支付」：未勾选项**先存入暂存批次 → 逐个移除（优先走 Steam 自己的 `POST /um/AccountCart/RemoveItemFromCart/` protobuf，失败回落点 DOM「移除」按钮）→ `GetCart` 回读确认 → 放行结算**，只买勾选的部分。
- 结算按钮优先按 `href` 找（`a[href*="checkout.steampowered.com/checkout"]`），不再依赖「跳转至支付」文案 / SSR 隐藏副本；找不到 DOM 按钮时直接导航到 `https://checkout.steampowered.com/checkout/?accountcart=1`（v1.9.1）。
- 结算批次跨域保存在 **GM 存储**（`sce_checkout_hold_v1`，checkout 域与 store 域 localStorage 不共享），30 分钟 TTL。
- 结算结果页（`checkout.steampowered.com`）出示**一键恢复**：走同源 `POST /um/AccountCart/AddItemsToCart/` protobuf（字段 `1=user_country`、`2=repeated {1=packageid, 2=bundleid}`），**不需要 access_token**，成功后 `GetCart` 回读确认；也可随时回购物车页用「上次结算有 N 项未结算」恢复横幅（逐项 `/cart/addtocart` 加回）。
- 「移除所有项目」属破坏性操作，现在会**先弹二次确认**。

### 6. 暂存箱（与「游戏库查看器」SGLV、「愿望单侧栏」SWE 三方互通）

- **共用同一份数据**：`localStorage['sce_cart_shelf_v1']`。三方互写互读。
- 本脚本写出的记录比 SGLV 更全（带 `endTs` 折扣到期、`pct`、`price`、`currency`、`steamid`），
  所以在 SGLV 的浮窗里也能看到倒计时。
- 行内「暂存」按钮：**只有在行里一个暂存按钮都没有时才注入**
  （SGLV 已经注入 `sgsh-shelve-btn` 时不重复注入，避免一行两个「暂存」）。
- 暂存 = 点 Steam 自己的「移除」按钮并验证行消失（部分结算已改走 `/um/AccountCart/RemoveItemFromCart/`，暂存箱行内仍走控件点击）。
- 恢复 = `POST /cart/addtocart`（商店自己的同源端点，**不需要 webapi token**）。
- **`state` 语义（C11）**：`inCart` = 侧栏刚加购、此刻就在购物车里 → 这里只显示「已在购物车」标签，
  不给「恢复」按钮；`shelved` / 缺省 = 已移出 → 显示「恢复」。SCE 自己移出的记录一律写 `shelved`。
- 侧栏靠 `localStorage['sce_presence_v1']` 判断本脚本是否安装（30 天 TTL）；
  装完需**打开一次购物车页**才会写入信标，详见契约 §8.3。
- 完整契约见 [`docs/CONTRACT.md`](docs/CONTRACT.md)。

### 7. 右下角浮动面板

| 页签 | 内容 |
|---|---|
| **购物车** | 现价合计 / 原价合计 / 折合人民币 / 折扣力度；逐项明细（各区差价）；「暂存购物车」「刷新跨区比价」「刷新汇率」 |
| **卡牌回本** | 购物车里能匹配到卡牌数据的游戏：卡牌数 / 套价 / 卡均价 / 掉卡净收益 / 回本比例；顶部汇总「有卡项 / 可回血合计 / 有卡项花费 / 回本比例」，底部给出回本后净成本。单品与捆绑包都支持，数据来自 steam.tools 全库套装快照（24h 缓存，非实时） |
| **暂存箱** | 与 SGLV / 愿望单侧栏共享的暂存列表，可恢复 / 删除；`inCart` 记录标「已在购物车」不可恢复 |
| **批量** | 清单输入框（ID/链接/**游戏名**可混粘）+ 预览并导入 / 愿望单折扣 / 导出 / 复制 / 转送礼 / 转自用 / 清空；**dry-run 预览**：本人/家庭库已有、无折扣、低置信匹配默认不勾，确认后才加购；预算护栏（合计 vs 钱包余额）与加购后省钱卡 |
| **汇率** | 当前口径、来源、牌价日期、双锚点对照与分歧度、换算器 |

面板右上角 ⚙ 打开设置：显示开关、目标货币、汇率口径、手动汇率、比价区域、ITAD key、诊断导出。比价区域支持中英文逗号、顿号、分号或空格分隔，自动去重、最多保留 6 个；输入无效代码会提示并留在弹窗修正，不会静默覆盖。

---

### v1.10.0 细节体验打磨

- **弹窗键盘体验**：所有普通弹窗与设置支持 `Esc` 关闭（只关最上层弹窗、不冒泡误触背后的面板快捷键；进行中的结算/恢复任务仍禁止误关），打开自动聚焦关闭按钮、关闭归还焦点且不滚动页面，`role="dialog"` / `aria-modal` 与关闭按钮无障碍标签补齐；关闭幂等防重复触发回调。
- **提示条（toast）可手动关**：带 `role="status"` 屏幕阅读器播报，点击提示条立即关闭（未显示时 `pointer-events: none` 绝不挡鼠标），长文本自动限宽换行。
- **优惠截止时间一眼可查**：倒计时徽标（含每秒自动刷新）支持悬停查看 `YYYY-MM-DD HH:mm（本地时间）` 绝对截止时间，不再只有「剩 X 天」的估算。
- **比价地区输入更聪明**：兼容中文全角逗号「，」、顿号「、」、分号与换行，自动转大写、去重、只收两位字母代码并最多保留 6 个；有无效代码时给出具体提示并保留弹窗供修改，超过 6 个时保存并明确告知已截断。
- **批量清单输入反馈**：输入框下方实时显示「有效行 / 字符数」（只写文本节点，不重建输入框、不丢光标），支持 `Ctrl/Cmd + Enter` 直接触发「预览并导入」。
- **首图与署名**：重做 16:9 首图（`market/cover-16x9.png` / `.svg`，2400×1350），并在脚本头、README、GreasyFork 说明中明确补充初始版本作者与 MIT 许可来源。

### 8. 行内快捷外链 + 「已拥有」标记

```
✓ 已拥有                                ← 该游戏已经在你的库里
Steam  SteamDB  ProtonDB  HLTB           ← 快捷外链（点开新标签页）
```

- **快捷外链**：每个购物车行下方多一排 chip，**表驱动** ——
  新增外链只改脚本里的 `SCE_GAME_LINKS` 一张表（`{appid}` / `{name}` 是模板占位）。
  HLTB 靠游戏名检索（`needsName`），游戏名为空时不渲染该 chip。
- **「已拥有」**：只读页面全局 `GDynamicStore.s_rgOwnedApps`，
  **零网络请求、零新增权限**（外链是普通 `<a>` 跳转，不是 GM 请求）。
- 拿不到拥有态（未登录 / 页面全局不存在）时**什么都不显示** ——
  绝不显示「未拥有」这种猜测值。

### 9. 批量管理（v1.7.0 · 批量杠杆 B + 可晒账本 D + 行动出口 E）

右下角面板新增「批量」页签，一个清单输入框 + 六个动作（输入自动落盘，后台重绘不打断光标）：

```
https://store.steampowered.com/app/1525700/       ← 商店链接
https://steamdb.info/app/1525700/                 ← SteamDB 链接
a/123   s/456   b/789                             ← app/sub/bundle 缩写
999                                               ← 纯数字 = appid
sub/456 #名称 💳 ¥1.23 🔖 50%                     ← 导出清单可原样粘回
```

- **导入购物车**：`GetItems` 把 appid 解析成购买项 → 同源表单 `/cart/addtocart`（sessionid + `snr`，**3 并发**）提交。
  POST 一律 302 到 `/cart/`，脚本不靠它猜成败 —— 提交后**回读 `GetCart` 逐项核对**，未进入的数会如实报出来。
  勾选「仅折扣项」时跳过原价商品；`#` 后的注释与 `====` 分隔线忽略，认不出的行原样带回结果，不静默丢弃。
- **导出购物车**：um 网关 `GetCart`（protobuf，几 KB，不是 300KB 的整页）+ `GetItems` 补名称与现价，
  输出 `sub|bundle/<id> #名称 💳 价格 🔖 折扣`，一键复制分享。输入框已有内容时弹窗让你选**替换 / 追加**，不会悄悄覆盖。
  网关不可用才退回当前页 DOM 行。
- **转送礼 / 转自用**：`POST /um/AccountCart/ModifyLineItem/`（protobuf，SteamID64 或好友码 → accountid；
  留空则转成「待指定收礼人」的礼物）。**清空购物车**：`POST /um/AccountCart/DeleteCart/`。两者都**二次确认**。
- **全程无需 webapi_token / access_token**：走的是 2026-12 商店改版后的 cookie + um 网关通道，
  协议事实参考 [Steam快速添加购物车+](https://scriptcat.org/scripts/show/9645)（AGPL-3.0），按本仓纪律独立重写；
  纯逻辑（protobuf / 解析 / 导出 / 送礼载荷 / 回读校验）都在 `libs/sce-core.lib.js` §10，Node 可直接 require。

---

## 安装

把 `steam-cart-enhanced.user.js` 拖进 ScriptCat / Tampermonkey 即可。
需要 GM 权限：`GM_addStyle` / `GM_xmlhttpRequest` / `GM_setValue` / `GM_getValue` / `unsafeWindow` / `GM_setClipboard`（仅批量清单复制）。

---

## 目录结构

```
steam-cart-enhanced/
├── steam-cart-enhanced.user.js     # 主脚本（发布物）
├── icon.svg                        # 插件 SVG 图标
├── CHANGELOG.md                    # 版本更新日志
├── libs/
│   └── sce-core.lib.js             # 纯逻辑层（价格 / 币种 / 倒计时 / 暂存箱契约 / 结算批次 / 勾选 / token / 国家 / §10 批量管理）
├── docs/
│   └── CONTRACT.md                 # 与 SGLV 的互通契约（C1–C10）
├── test/
│   ├── test-sce-core.js            # 核心逻辑测试（node --test）
│   ├── verify-all.js               # ★ 唯一验证入口
│   ├── verify-all.sh               # POSIX 薄封装
│   ├── build-inline.js             # 把 canonical 库拼进内联块（--check 只校验）
│   ├── make-real-probe.js          # 从源码原样抽出检测函数 → 真实页探针
│   ├── fixture-cart.html           # 真实购物车行复刻夹具
│   ├── fixture-harness.js          # 夹具替身 + 断言
│   ├── fixture-cart-nodiscount.html # 无折扣行 + 推荐区回归夹具（1.2.3）
│   ├── fixture-harness-nodiscount.js # 上者的替身 + 断言
│   └── fixture-server.js           # 夹具静态服务器
└── steam-cart-enhanced.old.js      # 旧版参考（oXnMe 的 GreasyFork 脚本，保留作对照）
```

### 代码来源与「不要复制粘贴」纪律

| 内容 | 来源 | 方式 |
|---|---|---|
| 汇率引擎 | `shared/fx-core.lib.js` | **canonical 在 `shared/`**，本脚本内联一份副本，`shared/test/inline-sync.test.js` 守卫两处不漂移 |
| 纯逻辑层 | `libs/sce-core.lib.js` | 本插件自有，Node 测试直接 `require` |
| 愿望单侧栏的跨区缓存 | `swe_region_cmp_cache_v2` | **只读复用**，不复制它的实现 |

改 `shared/` 或 `libs/` 里的库之后必须重跑：

```bash
node steam-cart-enhanced/test/build-inline.js
```

---

## 初始版本作者与 MIT 许可来源

- **初始版本作者**：**Ellison Ma（小猫偷菊）**。
- **参考旧版与作者主页来源**：<https://greasyfork.org/users/1609253>（GreasyFork 作者主页）。
  - 本仓保留的参考旧版 `steam-cart-enhanced.old.js` 为 GreasyFork「Steam 购物车增强」v1.4.5（文件头 `@author oXnMe`、`@namespace https://greasyfork.org/users/1609253`），脚本地址：<https://greasyfork.org/scripts/599082>。
- **MIT 协议说明**：旧版基于 MIT 协议开源；当前版本**基于 MIT 协议参考旧版进行修改、维护与功能扩展**，并按 MIT 协议要求保留原始作者署名与版权/许可声明。
- **当前许可证**：继续采用 **MIT** 开源（主脚本 `@license MIT`，仓库根目录 [LICENSE](../LICENSE)），与 SGLV、愿望单侧栏等本仓生态互通组件一致。

---

## 验证

```bash
node steam-cart-enhanced/test/verify-all.js
```

包含 5 段：语法检查 → 内联块同步 → 核心逻辑测试 → shared 内联守卫 → 夹具资产完整性。

### 夹具端到端（DOM 层）

```bash
node steam-cart-enhanced/test/fixture-server.js
# 打开 http://127.0.0.1:8777/test/fixture-cart.html
```

夹具用**真实行 HTML**（2026-11-15 实测自 `store.steampowered.com/cart`）复刻购物车页，
带假 GM 网络返回固定汇率与各区价格，页面标题会显示 `FIXTURE:OK` / `FIXTURE:FAIL`。
覆盖：行识别（推荐区胶囊不被误判）、双按钮不重复、换算数值、倒计时、跨区比价与差价、
面板渲染、暂存写回的记录结构（逐条核对 C1–C8）。

### 真实页探针

```bash
node steam-cart-enhanced/test/make-real-probe.js
```

从 userscript 源码里**原样抽出**行检测函数（不复制粘贴，避免两套逻辑），
在真实购物车页跑一遍，验证选择器仍然有效。2026-11-15 实测：

```json
{"rowCount":1,"currency":"INR","regionText":"印度（₹）",
 "rows":[{"title":"Tavern Master","appid":1525700,"finalText":"₹59.00","origText":"₹459.00",
          "pct":87,"hasRemove":true,"removeText":"移除","hasAdd":true}]}
```

---

## 已知限制

1. **Steam 商店页是 React 应用，class 名随发版变化。**
   本脚本只依赖少数**语义稳定**的 class：`.StoreOriginalPrice`（原价）、
   `.StoreSaleDiscountBox`（折扣百分比）；行容器靠「移除控件回溯到单移除 + 商品链接的最小祖先」
   反查（1.2.3 起不再用折扣标签做停止条件——无折扣行没有标签，旧逻辑会逃行吞列表）。
   Steam 改版后如果识别不到，用设置里的「导出页面检测报告」把结构发出来即可修。
2. **暂存只能在 `/cart` 页做** —— 部分结算已走 `/um/AccountCart/RemoveItemFromCart/`（无 `lineItemId` 时回落点 Steam 的「移除」控件）；暂存箱行内暂存仍以点行内「移除」并验证行消失为准。
3. **恢复加购依赖当前登录账号**；记录里带 `steamid`，跨账号时会被拒绝。
4. **现代商店页 / checkout 页都不再下发 webapi token**（`settoken` 只返回 `rtExpiry`，checkout 页也没有 `#application_config`），
   所以购物车恢复加购走商店自己的 `/cart/addtocart`；结算结果页的**批量恢复**
   改走 checkout 同源的 `/um/AccountCart/AddItemsToCart/` protobuf（v1.9.1，免 token），
   失败时仍可退回购物车页的横幅恢复。
5. `¥` 有歧义（人民币/日元）：优先看国家/地区下拉里的「日本」判定，否则按人民币处理。
6. **SGLV 暂不识别记录 `state`**：它的「恢复」按钮对侧栏写出的 `inCart` 记录仍会再请求一次加购
   （Steam 同 package 不重复成行，但语义是错的）。本次不暗改 SGLV，已在契约 §8.5 明示。
7. **安装信标有 30 天 TTL 且只在 `/cart*` 页写**：装完从未打开过购物车页时，愿望单侧栏
   不会显示暂存入口；卸载后信标残留最多 30 天。打开一次购物车页即可刷新。
8. **批量管理依赖 Steam 当前站点的同源表单 / um 网关字段**（`snr=1_5_9__403`、protobuf field 号）。
   这些是 2026-12 实测口径，Steam 改版后导入 / 导出 / 转送礼可能失效；脚本会如实报"未进入购物车 / 失败"，
   不会假装成功。导入只在购物车页可用（需要页面上的 `sessionid`）。
9. **本机门禁第 7 步**：默认 `findBrowser()` 会先挑 Edge；若 Edge 无头 `--dump-dom` 静默无输出，
   用 `SCE_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node steam-cart-enhanced/test/verify-all.js` 指定 Chrome。
