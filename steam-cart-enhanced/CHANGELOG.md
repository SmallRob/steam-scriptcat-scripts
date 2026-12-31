# 更新日志

本文件记录 Steam 购物车增强的重要变更。版本号遵循语义化版本规范。

## [1.10.0] - 2026-12-26 · 细节体验打磨与首图重做

### 细节体验打磨

- **弹窗 Esc 与焦点管理**：普通弹窗与设置支持 `Esc` 关闭最上层弹窗（`window` 捕获阶段拦截并阻断冒泡，不再误触发背后面板快捷键）；`maskClose: false` 的进行中任务默认仍禁止 Esc（可用 `escClose: true` 显式放开）。打开时聚焦关闭按钮（不滚屏），关闭后归还焦点并移除键盘监听，`close()` 幂等避免重复回调；补 `role="dialog"`、`aria-modal` 与关闭按钮 `title` / `aria-label`。
- **Toast 提示可点击关闭与播报**：单例提示条补 `role="status"` / `aria-live="polite"`，点击即关并清掉自动隐藏定时器；显示态 `pointer-events: auto; cursor: pointer`，隐藏态仍 `pointer-events: none` 不挡页面，长消息限宽换行。
- **倒计时绝对截止时间悬停**：行内倒计时徽标在首次渲染与每秒刷新时同步 `title`（`优惠截止：YYYY-MM-DD HH:mm（本地时间）`），由纯函数 `Core.formatLocalMinute` 生成（非法时间戳返回空串）。
- **比价地区输入规范化**：新增纯函数 `Core.parseRegionInput`（canonical 在 `libs/sce-core.lib.js`），兼容英文/中文全角逗号、顿号、分号、空白分隔，自动大写、按首现去重、过滤非两位字母代码并默认封顶 6 个；设置保存时无效代码提示具体值并保留弹窗（返回 `false`），超量截断给出明确提示。
- **批量清单实时计数与快捷键**：批量管理输入框下新增有效行/字符计数（`Core.textStats` 纯函数，仅更新 `textContent` 不动输入框 DOM 结构，保持光标安全），支持 `Ctrl/Cmd + Enter` 直接触发「预览并导入」。

### 首图与署名

- 重做脚本首图 `market/cover-16x9.svg` 与 `market/cover-16x9.png`（2400×1350）：新布局 + 拟态面板 UI + 四宫格卖点卡，并在 README 顶部展示首图。
- 补充初始版本作者 **Ellison Ma（小猫偷菊）** 与 MIT 协议来源说明：GreasyFork 作者主页 `https://greasyfork.org/users/1609253`（参考旧版 GreasyFork 599082 v1.4.5，旧版文件头署名 `oXnMe`）；脚本头注释块、`README.md`、`market/INTRODUCTION.md` 同步标注，继续采用 MIT 许可。
- 修正 `README.md` 一处乱码字符。

### 验证

- `test/test-sce-core.js` 新增 `parseRegionInput` / `textStats` / `formatLocalMinute` 纯函数用例与 v1.10.0 接线守卫（含 9 组针对性变异自检）。
- `test/mutation-check.js` 新增 3 项独立文件变异注入（地区截断、弹窗 Esc 监听、批量快捷键），门禁 `node steam-cart-enhanced/test/verify-all.js` 7/7 全部通过。

## [1.9.1] - 2026-12-22 · 新 React 购物车结算链路加固（RemoveItemFromCart / 免 token 恢复 / href 优先认结算）

> 现象：部分结算点「结算所选」弹「找不到结算按钮」。真机排查结论：Steam 结算入口未变
> （仍跳 `checkout.steampowered.com/checkout/?accountcart=1`），但浏览器里跑的是旧版 1.2.3，
> 且新 React 购物车有 SSR 隐藏重复节点、CSP nonce 限制、um 网关 protobuf 接口与旧 token 恢复链路失效等多处变化。

### 修复 / 加固

- **认结算按钮改为 href 优先**：`findCheckoutBtn` 先扫可见的 `a[href*="checkout.steampowered.com/checkout"]`，再按文案计分兜底；0/1 分的 SSR 隐藏包装层永不返回（v1.8.2 计分逻辑保留）。找不到 DOM 按钮时 `paySelected` / `goToCheckout` 直接导航到 `CHECKOUT_URL`（`.../checkout/?accountcart=1`）。
- **结算劫持同时认 href**：捕获阶段对结算链接增加 `matchCheckoutLinkFrom`，React 改按钮文案也能拦住部分结算。
- **部分结算移除改走官方 um 接口**：优先 `POST /um/AccountCart/RemoveItemFromCart/`（protobuf `1=line_item_id(uint64)`、`2=user_country`），失败回落点 DOM「移除」；移除后 `GetCart` 回读确认未勾选项真的不在购物车，不再只信 200 / 行消失。`Core.cart.buildRemoveItem` 为纯函数单源。
- **修 React Fiber 桥两处静默失效**：`bridgeFiber` 误用不存在的 `r.el`（行节点字段是 `rowEl`）→ `lineItemId` 永远拿不到；注入的主世界打标 `<script>` 未带 CSP nonce 被新购物车 CSP 拦截 → 现沿页面 `script[nonce]` 复制 nonce，实测拿到 `lineItemId / cents / name`。
- **批次国家码优先取购物车展示区域**：新 React 页无 `data-config`，代理 cookie 的 `steamCountry` 会污染 `user_country` → 改用 `cartState.regionCc` 优先，避免把 SG 写进批次后到 checkout 用错区恢复。
- **结算结果页一键恢复免 token**：旧 `IAccountCartService/AddItemsToCart/v1` + `access_token` 链路实测已拿不到 token（checkout 页无资源 / 无 `#application_config`）→ 改走 checkout 同源 `/um/AccountCart/AddItemsToCart/`（protobuf `1=user_country`、`2=repeated {1=packageid, 2=bundleid}`），成功后 `GetCart` 回读确认；um 网关基址改相对 `/um/`，store / checkout 两域同源可用。
- 删除失效的 `gmPostForm` / `CHECKOUT_RESTORE_API`。

### 测试

- `test-sce-core.js` 新增 §26：`buildRemoveItem` / `buildAddItems` protobuf 字段断言 + v1.9.1 接线守卫（含 6 处变异自检），共 **124 项全绿**。
- `mutation-check.js` 新增 8 项（href 优先被拆 / 移除不走 RemoveItemFromCart / 恢复退回 token 链路 / um 基址退回固定 store 域 / 不回读服务端 / fiber 桥退回 r.el / 不带 CSP nonce / 国家码退回 cookie 优先），门禁全绿。
- sctl 真机验证（Chrome + ScriptCat + 登录态，Cart 2 项）：取消勾选 The Binding of Isaac → 点「结算所选」→ `POST /um/AccountCart/RemoveItemFromCart/` 200 → `GET /um/AccountCart/GetCart/` 200 → 进入 checkout 且只含 Orbt XL（₹59）；购物车页恢复横幅与暂存箱记录正确。checkout 域 `POST /um/AccountCart/AddItemsToCart/` 实测 200 / `x-eresult:1`、`GetCart` 回读含加回项。

## [1.9.0] - 2026-12-19 · 界面重做（Steam 原生观感）+ 移植上游 1.4.4 的标题定位修复

### 变更

- **界面整体重做，去掉「AI 味」**：不再用紫蓝渐变、毛玻璃（`backdrop-filter`）、12px 大圆角卡片、
  大写小标题和 emoji 图标。改为贴着 Steam 商店的观感：`#1b2838` / `#16202d` 底色、3–4px 圆角、
  实心色块、Steam 加购绿的横向渐变主按钮、深色内嵌输入框；行内徽标沿用 Steam 折扣标签的样子
  （实心底色 + 同色系浅字、2px 圆角、无描边），史低 / 最便宜 = 绿、临期 / 等一等 = 红或黄。
- **图标全部换成文字**：`⏳ 🏆 🃏 🧺 ⚙ —` → `剩 …` / `史低` / `回血` / `设置` / `收起·展开`；
  跨区标签去掉旗帜 emoji（Windows 上只渲染成两个字母）。
- **购物车合计改成一张账单**：头行是折成目标币种的大字总额（外币看不懂才是痛点），
  下面逐项对账（现价合计 / 原价合计 / 折扣力度 / 比史低）；卡牌回本页的 4 张 KPI 卡同样改为对账行。
- 行列表改为 Steam 列表样式：细分隔线、悬停时左侧蓝色竖条。
- 折叠状态同时隐藏页签栏（只留标题行）。

### 修复（移植上游 [Steam 购物车增强](https://greasyfork.org/scripts/599082) 1.4.0 → 1.4.4）

- **行标题不再被平台图标抢走**：行里混着 `alt="Windows"` 这类平台图标和捆绑包内含游戏的缩略图时，
  旧逻辑取「第一个 img」会把图标名当游戏名。现在先滤掉平台图标 alt，再优先认落在**本行商品链接**
  上的封面，取最长的那个；都不命中才退回任意封面。
- **登录态失效时报错可读**：`gmJson` 收到登录页 HTML 时报 `html response` 而不是 `bad json`；
  `GetCart` 回 HTML（`<` 开头）时直接判失败，不再当 protobuf 去解析。

### 不适用、未移植的上游改动

- 上游 1.4.4 的主体是把 `IAccountCartService` + access_token 迁到 `/um/AccountCart/*` protobuf 网关 ——
  本脚本 v1.7.0 起已走同一网关（`umSvcCall`），无需再改。
- 上游的 `sameText` 宽松文本匹配、徽标宿主去重（`taken` / `badgeHosts`）针对的是
  「按 appid 锚点挂徽标」的实现；本脚本按购物车行整体扫描、每行独占一个容器，不存在该问题。

### 测试

- `test-sce-core.js` 新增 §25（标题定位 / HTML 响应识别 / 界面不残留 AI 样式 / 账单式合计，均含变异自检），
  共 **121 项全绿**。
- `mutation-check.js` 新增 4 项（平台图标过滤被拆 / GetCart HTML 守卫被拆 / 毛玻璃回潮 / 徽标退回 emoji）。
- `fixture-harness.js` 面板断言同步到新结构（5 个页签 / 头行人民币总额 / 4 行对账），`fixture-cart.html` 全 PASS。
- 门禁 `node steam-cart-enhanced/test/verify-all.js` 7/7 全绿。

## [1.8.3] - 2026-12-19 · 修复 bundle-only 购买项恢复静默失败（部分结算事故第七缺陷）

> 真机冒烟抓出：Horizon Zero Dawn 在印度区的 `GetItems` 只返 **bundleid=45755**（无 packageid），
> 而三条恢复路径都只认 packageid → 点「恢复到购物车」3 秒就 reload、0 加购请求，批次永远恢复不回来。

### 修复

- **app → 购买项解析收成单源 `Core.cart.appPurchase`**（package 优先、bundle 兜底、无效返 null）：
  暂存箱单品恢复 `restoreItem` / 批次横幅恢复 `restoreHold` / checkout 页一键恢复三处同口径接入，
  不再各自只认 packageid。批量导入口径本就认 bundle，不受影响。

### 测试

- `test-sce-core.js` 新增 §24：appPurchase 纯函数 8 断言 + 三路径接线守卫（含测试内第 6 处变异），共 **117 项全绿**。
- `mutation-check.js` 新增 2 项（批次恢复退回只认 packageid / canonical 砍掉 bundle 兜底），共 **48 项全部被守卫抓住**。
- 门禁 `node steam-cart-enhanced/test/verify-all.js` 7/7 全绿。

## [1.8.2] - 2026-12-19 · 修复部分结算真机冒烟抓出的两个缺陷（掉行 / 隐藏结算按钮）

### 修复

- **无折扣行注入旁注后整行掉出扫描**：`finalPriceElOf` 的候选循环用「叶子」条件排除有子节点的元素，
  而自家 `.sce-cny` 旁注就注在价格 DIV 里 → 价格元素被排除、又无原价标签 → `parseRow` 返 null →
  勾选框成孤儿、unsel=0 → **部分结算静默退化成整车结算**（真机事故：风来的希炼6 掉行）。
  修复：子节点全是 `data-sce-owned` 旁注的元素不算「有孩子」。
- **「结算所选」点了没反应**：Steam SSR 水合残留（React #418）藏了多份「跳转至支付」，
  `findCheckoutBtn` 取文档序首个匹配 = 隐藏包装 DIV，点它不导航。修复：计分选优
  （可见 a/button 3 > 其它可见 2 > 隐藏 a/button 1 > 隐藏包装 0）。

### 测试

- 接线守卫 +2、测试内变异 3→5 处、`mutation-check.js` +2（共 46 项）；门禁 7/7 全绿（115 测试）。

## [1.8.1] - 2026-12-19 · 修复部分结算丢批次四缺陷 + 找回丢失的 40 项加购

> 事故：勾选 2 项部分结算后，其余 38 项加购全部丢失且暂存箱无记录。

### 修复

- **TTL 静默丢批次**：30 分钟过期批次直接蒸发 → 新增 `migrateExpiredHolds`，过期项迁进暂存箱（boot 时、横幅之前），绝不静默丢。
- **checkout 恢复无验证清批次 + app 项丢弃**：POST 完就清批次，「200 但实际没加进去」时账本永久丢 → 改为由购物车页回读（diffNeed）判定；app 项先 GetItems 解析成当前购买项再进恢复体。
- **hold 不进暂存箱**：部分结算只写 GM 批次，暂存箱无记录 → 双账本同写（先写暂存箱再删行）。
- **拥有态缓存不作废**：结算前 / 购买完成两处作废 OWN_CACHE，避免 6h 内导入把已购当可购。
- 新增 `reconcileShelfStates`：暂存箱记录状态与购物车实际对账（inCart/shelved）。

### 恢复记录

- 40 项备份清单中 **38 项已重新加购回购物车**；已购两款（Chivalry 2 / Harvest Moon: Mad Dash）未重复加购；
  用户自删的 1 项无记录被带回，可自行再删。

### 测试

- 新增 §22/§23 纯函数 + 接线守卫（含变异自检）；门禁 7/7 全绿。

## [1.8.0] - 2026-12-19 · 智能导入：拥有态过滤 + dry-run 预览 + 游戏名清单 + 零 Key 史低

> 需求来源：2026-12-19 冬促印度区 94 款清单批量加购实测 —— 全程绕过脚本手搓的每个环节
> 就是一个缺口（对照 `docs/hot-formula-playbook.md` 场景 A/B/C/E）。

### 新增

- **P0 拥有态过滤**：导入前自动读本人库 + 愿望单（同源 `dynamicstore/userdata`）与家庭共享库（`/um/FamilyGroups`，协议口径对齐家庭组分析脚本，`exclude_reason≠0` 不算家庭已有）；本人已有 / 家庭已有默认不勾。6h GM 缓存；读取失败只降级不拦流程（宁可不滤也不猜）。
- **P0 dry-run 预览**：导入不再照单全收 —— 先出逐项预览（名称 / 现价 / 折扣 / 拥有态 / 版本提示），**本人已有 / 家庭已有 / 无购买项 / 无折扣 / 低置信名称匹配默认不勾**（可手动改勾，送礼场景），确认后才加购；支持「只选折扣 / 全选可购」；金额未知只计数不拿 0 充数；成败仍以 GetCart 回读为准。
- **P0 游戏名清单导入**：清单框直接粘游戏名（中/英文，可带 `1.` / `r15` / `第3名` 排名前置），storesearch 4 并发解析；全等→exact / 唯一前缀→high / 其余→low（默认不勾交人工确认，绝不静默瞎配）；ID/链接行仍走原解析，两种可混粘。
- **P1 零 Key 史低兑底**：无 ITAD Key 时自动改走 CheapShark 免费全店史低（USD，两步 `steamAppID→gameID→cheapestPriceEver`，已真实接口验证）；必须带描述性 UA（否则 400），150ms 礼貌限流，6h 缓存，失败记 none 不重试；有 Key 仍走 ITAD（精确）。
- **P1 愿望单×折扣交集**：「愿望单折扣」一键把愿望单送进同一套 dry-run，无折扣项默认不勾 = 只选折扣；超上限截断并明示。
- **P1 预算护栏**：预览合计 vs 钱包余额（旧商店页全局 / 新 React 页头部 DOM 双路探测），超支红字提示；余额未知显示「未知」绝不拿 0 吓唬人。
- **P2 导入省钱卡**（晒图出口）：加购完成后生成「本次加购 N 项 · 合计 X · 已跳过已有 ≈ 省 Y」文本卡，一键复制；省额/合计缺失时对应行省略，不伪造 0。
- **P2 页签改换行**：`flex-wrap:wrap` 替代横向滚动 —— 「批量」入口不再被藏出可视区。

### 修复（测试抓出的真实缺陷）

- **`pbStr` 对普通数组静默解成 ''**：`pbDecode` 对数组入参产出 `arr.slice`（仍是普通数组），`TextDecoder` 只收 BufferSource → 家庭组名/游戏名全部丢失。包 `Uint8Array.from` 后再解。
- **`budgetCheck` 把未知余额当 0**：`Number(null)=0` → 余额未知时全部误报超支。先显式拦 null/空串再折数字。

### 修复（真机冒烟抓出的新 React 购物车页缺陷）

- **拥有态全判 buy**：2026-12 新 React 页的 `dynamicstore/userdata` 响应**不带 `rgAccountID`**（库/愿望单照返），页面也无 `g_AccountID`/`application_config` → 旧闸门直接放弃拥有态。改「三空才放弃」+ `pageSteamId64()` 三级兜底（`g_steamID` → `g_AccountID` → 头部 `/profiles/` 链接，核心库 `own.sid64FromUrl`）。
- **钱包余额显「未知」**：新 React 页钱包元素 class 混淆（如 `nikULGV-7Q0-`），`[class*=wallet]` 匹配不到 → 加头部几何扫描兜底（top<150px 带货币符号短文本叶子、取最右，核心库 `budget.pickWallet`）。

真机验证（印度区账号）：3 游戏名清单 → 本人已有/家庭库已有默认不勾、可购项勾选；预算护栏合计/余额/结余全部正确。

### 口径与参考

- 纯逻辑全进 `libs/sce-core.lib.js` §11（VERSION 1.3.0）：`own`（拥有态/家庭协议）/ `search`（名称解析）/ `dryrun`（行模型/版本基名）/ `budget` / `share` / `low.cs*`；宿主 §10d 只管 fetch 与 UI。um 网关泛化为 `umSvcCall(service, method, …)`，AccountCart 与 FamilyGroups 共用一套编码/请求链路（协议单源）。
- 版本后缀词表（重制/决定/完整版等中英后缀）循环剔到基名；家庭库同基名另一版本只提示不拦勾。
- 新增 `@connect www.cheapshark.com`（仅零 Key 史低兑底）；外链与行内「已拥有」标记仍零网络请求。

### 测试

- `test-sce-core.js` 新增 20 项（§20 纯函数 18 + §21 接线守卫 2，守卫内含 3 处变异自检），共 **110 项全绿**；@connect 白名单同步放行 CheapShark 并注明理由。
- `mutation-check.js` 新增 11 项文件级变异（默认勾选拦截被拆 / exclude_reason 过滤被拆 / 金额未知当 0 / 余额未知当 0 / UA 被换 / 拥有态缓存改 localStorage / 绕过预览直接加购 / 页签退回横滚 / steamid 兜底被拆 / 钱包几何兜底被拆 / 钱包头部区域限制被拆），共 **37 项全部被守卫抓住**。
- 门禁 `node steam-cart-enhanced/test/verify-all.js` 7/7 全绿（含本机 Edge 无头嵌套列夹具）。

## [1.7.1] - 2026-12-19 · 修复浮窗顶部页签被滚动正文挤压裁切

### 修复

- **右下角浮窗的页签行被正文滚动区盖住半截**：`.sce-panel` 是 `max-height:74vh` 的 flex 纵向容器，`.sce-tabs` 因 `overflow-x:auto` 的 flex 最小高度被归零，购物车条目多时被压缩到 17px（内容需 28px），页签按钮遭裁切、正文滚动条紧贴页签。修复：`.sce-head` / `.sce-tabs` 钉死 `flex:0 0 auto`，`.sce-panel-body` 改 `flex:1 1 auto; min-height:0`，滚动只发生在正文内部。真实浏览器量测验证：页签 33px 无裁切，正文顶部紧贴页签底边。

## [1.7.0] - 2026-12-15 · 批量管理（导入 / 导出 / 转送礼 / 清空）

### 新增

- **「批量」页签**：清单输入框（自动落盘，不被后台重绘打断）+ 导入 / 导出 / 复制 / 转送礼 / 转自用 / 清空购物车六个动作，含「仅折扣项」筛选与状态回显。
- **批量导入**：粘贴商店 / SteamDB 链接、`a|s|b/<id>` 缩写或纯数字 appid；`GetItems` 解析购买项，同源表单 `/cart/addtocart`（sessionid + `snr`，3 并发）提交，**以 `GetCart` 回读为准**校验成败（302 不作数）。输入里的注释行 / 分隔线跳过，认不出的行进结果里带回，不静默丢弃。
- **导出购物车**：um 网关 `GetCart`（protobuf，几 KB）+ `GetItems` 补名称 / 现价，输出 `sub|bundle/<id> #名称 💳 价格 🔖 折扣` 可分享清单；内容非空时让用户选「替换 / 追加」，绝不悄悄覆盖；`GM_setClipboard` 一键复制。网关不可用时退回当前页 DOM 行。
- **转送礼 / 转自用**：`POST /um/AccountCart/ModifyLineItem/`（protobuf 载荷，SteamID64 / 好友码 → accountid）；**清空购物车**：`POST /um/AccountCart/DeleteCart/`。两者均二次确认。

### 口径与参考

- 协议事实参考 Steam快速添加购物车+（scriptcat 9645，Chr_ / 赫本+workbuddy，AGPL-3.0），**按仓库纪律独立重写**：protobuf 编解码 / 粘贴解析 / 导出格式 / 送礼载荷 / 回读校验全进 `libs/sce-core.lib.js`（§10，VERSION 1.2.0），宿主层只管页面 fetch 与 UI。纯函数零 DOM / 零网络，Node 可直接 require。
- 全程不依赖 webapi_token / `access_token`；现有结算结果页的批量恢复链路未动。

### 测试

- `test-sce-core.js` 新增 13 项（protobuf 往返与截断 / GetCart 解析 / 粘贴解析 / 导出格式 / 回读校验 / 好友码 / 送礼载荷 / 宿主接线），共 **90 项全绿**；接线守卫带变异自检（篡改回读校验与并发数当场变红）。
- 权限守卫显式放行 `GM_setClipboard`（仅用于复制清单，注明理由）。
- 门禁 `node steam-cart-enhanced/test/verify-all.js` 全绿（本机 Edge 无头 `--dump-dom` 静默无输出，用 `SCE_BROWSER=<chrome>` 跑第 7 步）。

## [1.6.1] - 2026-12-13 · 修复行内增强周期性闪烁

### 修复

- **外链 chip 行 / 徽标 / 换算旁注周期性闪一下又消失**：同指纹分支把「旁注存在」误判成
  「旁注缺失」，每轮都全量 `renderRow`；`observe` 又把这次主动删除当成 Steam 删节点，
  600ms 后再唤醒刷新 → 自激循环。修正缺失判定取反；脚本主动删除统一走 `removeOwned()`
  打标记，`observe` 不再自我唤醒。
- **「暂存」按钮双按钮 / 闪现**：旧逻辑只在 `rowEl` 里查重，按钮挂在移除控件所在容器
  （React 重绘会换位置）时查不到 → 重复注入。改为按行身份 `data-sce-shelve-key` 全局去重、
  复用同一节点并更新闭包里的行引用；外链 chip / 徽标行、换算旁注、右下角面板全部改成
  内容没变就不重建 DOM 的幂等写入。

### 测试

- `test-sce-core.js` 新增 5 组闪烁修复守卫（缺失判定取反 / observer 排除自删 / 幂等注入 /
  暂存按钮去重 / 面板幂等），`mutation-check.js` 新增 6 项对应变异，全部当场变红。
- 无头浏览器夹具加行为级断言：空闲 2 秒后外链行 / 暂存按钮仍是同一节点；模拟 Steam
  删掉外链行后只补回一条，不重复注入暂存按钮。

## [1.6.0] - 2026-12-10 · 钱味三件套（playbook docs/hot-formula-playbook.md）

### 新增

- **「比史低」合计卡（场景 A）**：面板购物车页签新增 KPI 卡，全车 vs 全史低 ——
  「比史低多 ¥X」或「已达史低」+ `已史低 n · 建议等 m`；折算失败 / 缺史低的项静默剔除。
  纯函数 `Core.low.summary`（`libs/sce-core.lib.js` §7b）。
- **行内史低三档位（场景 C）**：🏆 史低（容差 0.1%）/ ⏳ 等一等·比史低贵 >30%（红色，
  带差价百分比）/ 近史低（黄色）。`Core.low.tier`。
- **「≥80% 一键勾选」（场景 B）**：部分结算工具条新增按钮，深度折扣项勾选直接买、
  其余取消留到以后。`Core.sel.byPct`，走已有部分结算链路。
- **结算批次账本四件套（场景 D）**：hold 项随批落盘 `price/currency/pct/ts`，
  与「市场增强·游戏投入」「消费分析」逐笔口径对齐；非法/缺失值剔除，不落 0
  （unknown ≠ 0）。`Core.ledger`（账本字段清洗）。

### 测试

- `test-sce-core.js` 新增 5 组（三档位边界 / 汇总含 fx 失败静默剔除 / 阈值勾选语义 /
  账本四件套归一化 / 宿主接线守卫带变异自检），共 73 项全绿。
- `mutation-check.js` 新增 2 变异：账本剥离、阈值改错 —— 守卫均当场变红。
- 全套门禁 `verify-all.sh` 通过（含 build-inline 同步、7/7 无头夹具）。

## [1.5.0] - 2026-12-10

### 新增

- **右下角浮窗「卡牌回本」Tab**：把原 `steam-store-card-prices` 的卡牌价格分析并入购物车。
  逐项列出购物车里有卡牌数据的游戏：卡牌数、套价、卡均价、掉卡净收益、当前价、回本比例；
  顶部 KPI 汇总「有卡游戏 / 可回血合计 / 有卡项花费 / 回本比例」，底部给出回本后净成本。
- **修复旧接口**：原脚本使用的 `steamcommunity.com/market/search/render/` 已于 2026-11-24
  全站 404，不再请求；改用 steam.tools `set_data_v2` 全库套装快照（24h GM 缓存）。
- 单品与捆绑包都支持：单品按 appid 匹配；捆绑包按 `appids` 归并，回血金额按包含游戏合计。
- 缺 appid / 当前价 / 汇率任一就不显示金额，绝不拿 USD 冒充目标币种。
- 行内「卖卡回血」tag 继续保留，数据源升级为同一份套装摘要（含套价/卡均价）。

### 修复

- **行识别防自污染**：sctl 真实浏览器复现——浮窗二次扫描时，脚本自己插入的 Steam 外链 chip
  带 `/app/<id>` 与 `img[alt="Steam"]`，被 `productLinkOf` / `titleOf` / `hasLink` 当作商品信息，
  导致行名变成「Steam」、行识别从整行退化成信息列。
  新增 `isSceOwnedNode()`，标题、商品链接、id 归集、行候选与「移除」按钮扫描统一过滤
  `[data-sce-owned]` / `[data-sce-plugin-ui]` 子树。

### 测试

- `test-sce-core.js` 新增 v1.5.0 面板接线守卫（Tab / KPI / 单品与捆绑包归并 / 旧接口不再使用 + 变异自检）。
- `test-sce-core.js` 新增「自注入 chip 不得污染行识别」守卫（5 处过滤点 + 变异自检）。
- `node test/verify-all.js` 7/7 全绿（含 18 项变异验证与无头浏览器夹具）。

## [1.4.0] - 2026-12-10

### 新增

- **卖卡回血 tag**：读取 steam.tools `set_data_v2` 的 `discount`（卖光掉卡、扣手续费后的
  净收益，USD 分），按 `fxRate('USD', 目标币种)` 折成目标币种，再除以当前价
  （`row.finalAmount` 折成目标币种）得到「回血比例」。
  只在 appid / 当前价 / 汇率三者齐全时显示；缺一项就不显示，绝不拿 USD 冒充 CNY。
- 数据源懒加载：`loadSetMarketDiscount()` 24h GM 缓存，只存 `appid → discount` 映射
  （约 200KB），不落完整 14k 行；启动后异步补齐，就绪后就地重绘购物车行。
- 新增 `@connect cdn.steam.tools`（仅用于该数据源；外链与拥有态仍零网络请求）。

### 测试

- `test-sce-core.js` 的 `@connect` 基线 7 → 8（新增 `cdn.steam.tools`，注明用途）。
- `node test/verify-all.js` 7/7 全绿（含 18 项变异验证与无头浏览器夹具）。

## [1.3.1] - 2026-12-05

### 修复

- **部分结算工具条落点错、整页布局被挤坏**（2026-12-05 实测截图）：
  真实购物车行是「封面列 + 信息列」的横向 flex，而「移除」在信息列里 ——
  `scanCartRows` 找到的最小祖先**不是整行，而是信息列**。旧逻辑把 `#sce-selbar`
  插进 `rowEl.parentElement`（整行）→ 工具条变成行内 flex 的额外一列，
  被行高拉成 420px 高柱、信息列被压到 0 宽。
  改为 `resolveRowBox()`：向上找最近的**纵向堆叠**祖先（块级 / 纵向 flex / 单列 grid）当宿主，
  工具条插在宿主里的「行盒」之前；React 重绘换容器后会自己搬回去。
- **勾选框插进信息列**（同样因为 rowEl 只是信息列）：改挂到行盒最前面，
  信息列的标题不再被顶掉；行盒是多列 grid 时退化成绝对定位，不额外占一格。
- `#sce-selbar` 补 `flex: 0 0 auto` / `box-sizing: border-box`，即使被误放进 flex 容器也不会被拉伸成柱。

### 测试

- 新增浏览器夹具 `test/fixture-cart-nested.html` + `test/fixture-harness-nested.js`：
  复刻「整行 flex + 行内信息列」的实测布局，断言工具条落点是列表容器、形状是横条（h<60、宽≥列表 80%）、
  整行没被挤窄、勾选框在行盒第一格。**变异验证**：把 `resolveRowBox` 退回 rowEl 当行盒 →
  夹具当场变红（工具条 h=420、信息列宽 0，与截图一致）→ 还原复绿。
- `verify-all.js` 升到 7 步：第 7 步用无头 Chromium（Edge/Chrome，`SCE_BROWSER` 可覆盖）跑该夹具，
  拿不到浏览器时**明示跳过（= 防护关闭）**，不当通过。
- `test-sce-core.js` 新增 3 例源码守卫（纵向宿主判定 / 勾选框挂行盒 / 工具条横条样式），
  `mutation-check.js` 新增 3 处变异（落点退回父节点 / 拆掉纵向判定 / 勾选框退回信息列）。

## [1.3.0] - 2026-12-05

### 新增

- **行内快捷外链 chip**：每个购物车行下方多一排 chip（Steam / SteamDB / ProtonDB / HLTB），
  新标签页打开（`target="_blank" rel="noopener noreferrer"`）。
  外链是**表驱动**的 —— 新增/调整外链只改 `SCE_GAME_LINKS` 一张表；
  URL 模板里的 `{appid}` / `{name}` 由 `sceGameLinkUrl()` 替换，`{name}` 走 `encodeURIComponent`。
  HLTB 靠游戏名检索（`needsName`），游戏名为空时该 chip 不渲染；
  要 appid 的条目在 appid 缺失时同样不渲染。
- **「已拥有」标记**：只读页面全局 `GDynamicStore.s_rgOwnedApps`，
  命中则打一枚 `✓ 已拥有` 徽章（`.sce-tag.sce-owned`）。
  **零网络请求、零新增 `@connect` / `@grant`**；
  拿不到拥有态（未登录 / 页面全局不存在）时**什么都不显示**，绝不显示「未拥有」这种猜测值。
- 外链 chip 行固定排在徽章行**下面**；Steam 重绘把行内节点删掉后会自动补回
  （外链 chip 不依赖 enrich，判缺失的逻辑一并补上）。

### 测试

- `test/test-sce-core.js` 新增 §9（6 例）：外链表是表驱动 / URL 模板替换（`{name}` 必须编码）/
  `needsName` 与 appid 门槛 / chip 的 `target`+`rel`+`esc()` 转义 /
  拥有态只能来自页面全局且源码里不许出现否定态 / `@connect` 与 `@grant` 列表不许变。
- `test/mutation-check.js` 新增 4 处变异自检：HLTB 查询词不编码 / 「已拥有」被改成无条件显示 /
  偷偷加一个 `@connect` 域名 / chip 去掉 `rel="noopener noreferrer"` —— 守卫全部变红。

## [1.2.3] - 2026-11-23

### 修复

- **无折扣行逃行导致明细错乱**：`scanCartRows` 的祖先回溯停止条件不再依赖折扣标签
  （`.StoreOriginalPrice/.StoreSaleDiscountBox`）。无折扣行没有这两个标签，旧逻辑会逃出行、
  把整张列表甚至「为您推荐」区吞成「一行」——明细标题取首图、价格取别人的（重复条目 /
  推荐区价格跑进面板）。改为「移除」控件回溯到最小「单移除 + 商品链接」祖先；
  原价兜底路径加「单移除 / 送礼下拉」约束排除推荐胶囊；最后做包含去重兜底。
- **部分结算工具条被插进页面级 flex**：行误判为大容器时 `#sce-selbar` 插到外层布局，
  变成左侧巨大竖框、挤坏整页（截图事故）。行识别修正后工具条回到行列表容器内；
  新夹具断言其落点与横条形状。
- **整车无折扣时原价合计显示 ¥0.00**：`computeTotals` 对无划线原价的行按现价计入原价合计。

### 测试

- 新增浏览器夹具 `test/fixture-cart-nodiscount.html` + `fixture-harness-nodiscount.js`：
  复刻 2026-11-23 实测三种行形状（无折扣链接在外 / 有折扣链接在内 / 有折扣链接在外）
  + 带折扣盒的推荐胶囊，断言逐行标题/价格对应、推荐区零污染、工具条落点与形状、合计口径。
  变异验证：把停止条件改回旧折扣标签逻辑 → 夹具变红（无折扣行丢失 + 工具条落点错）→ 还原复绿。
- `verify-all.js` 纳入新夹具资产与语法检查；Node 门禁 57+15 例全绿、11 处变异全抓住。

## [1.2.2] - 2026-11-15

### 新增

- **与「愿望单侧栏」(SWE 1.4.28) 三方联动**：侧栏可在愿望单卡片 / 详情弹窗 / 批量工具条里
  「加入购物车」「加入暂存箱」，与 SCE 共用 `sce_cart_shelf_v1`。侧栏加购走免 Token 的
  `GetItems → /cart/addtocart` 链路，恢复仍由 SCE 承担。
- **记录级 `state`（契约 C11）**：`'inCart'`（此刻就在购物车）/ `'shelved'`（已移出、待恢复）。
  暂存箱页对 `inCart` 记录显示静态「已在购物车」标签、**不再渲染「恢复」按钮**，避免点了重复加购；
  `handlePanelAction('restore')` 另加一道二次防护，防陈旧 DOM。缺省 / 非法值按 `shelved` 兼容老记录。
- **安装信标 `localStorage['sce_presence_v1']`**：`boot()` 在 store 域写 `{v:1, ver, ts}`，
  侧栏据此判断「装了 SCE 才能暂存」。用同源 localStorage 而非 GM 存储（跨脚本共享不保证）。
- `buildShelfRecord()` 显式写 `state:'shelved'`；`sce-core.lib.js` 新增 `shelf.stateOf()` /
  `shelf.isInCart()` 两个纯函数（v1.1.1），内联副本已重拼。

### 文档

- `docs/CONTRACT.md` 升到 1.1.0：三方拓扑、C11、`state` 字段与迁移图、presence 信标（30 天 TTL）、
  侧栏落地方式，并**明示 SGLV 暂不识别 `state`**（它的「恢复」按钮对 `inCart` 记录仍会再请求一次加购，
  本次不暗改 SGLV）。

### 测试

- `test-sce-core.js` 新增 5 例（stateOf / isInCart / normalize 不丢 state / 去重后状态不残留 / C11 接线断言），
  57 例全绿。`mutation-check.js` 新增 4 处变异（渲染分支、信标、恢复防护、canonical stateOf），
  11 处注入全部被抓住。

## [1.2.1] - 2026-11-15

### 修复

- **CNY 旁注不再污染价格解析**：`priceTextOf` 克隆节点剔除 `.sce-cny` 后取纯文本——旁注挂在价格元素内部时，直接 `textContent` 会得到 `"₹59.00≈ ¥4.18"` 导致解析 NaN。
- **折扣徽标不再被撑变形**：旁注宿主 `enhancementRowHost` 改为找块级祖先插入价格元素之后；旧的 flex-wrap 容器方案会把 `-87%` 徽标撑成 84px 高绿条。价格旁注改为 `appendChild` 注入价格元素内部（价格容器是列 flex），不再作为兄弟节点。
- `.sce-tags` 加 `text-align: right`；浏览器夹具 flex 规则按真实购物车页实测更新。

### 测试

- 版本断言改为语义化比较（不硬编码版本号），升版不再让守卫误报。
- 清理 `.tmp-layout-out.txt` / `.tmp-probe-layout.js` 临时探测文件。

## [1.2.0] - 2026-11-15

### 新增

- **部分结算**：购物车每行出现勾选列，配套「全选 / 全不选 / 反选」工具条与所选合计（含人民币折算）。点「跳转至支付」时未勾选项**先存入暂存批次、再逐个移除（验证行真的消失）、最后放行原生结算**，实现只买勾选的部分。
- **结算批次一键恢复**：批次跨域保存在 GM 存储（checkout.steampowered.com 与 store 不同域，localStorage 不共享），30 分钟 TTL。结算完成页（或出错页）出示「一键恢复到购物车」，有 access_token 时走官方 `IAccountCartService/AddItemsToCart/v1` 批量恢复，无 token 时引导回购物车页用恢复横幅逐项加回；购物车页也会显示「上次结算有 N 项未结算」恢复横幅。
- **「移除所有项目」二次确认**：清空购物车属破坏性操作，现在先弹确认框，确认后才放行原按钮。

### 优化

- **React Fiber 桥**：读取购物车行组件的真实数据——行身份（line_item_id、best_purchase_option 的 packageid/bundleid，不再靠 DOM 链接猜）、结算实价（validatedItem.subtotal，优先于页面文本）与完整商品名。直读不可用时自动退回内联脚本注入，再不行保持旧的纯 DOM 文本路径。
- **行增强数据回填改为按行身份匹配**：Steam 重绘换序后不再按索引回填（旧逻辑会把 A 的史低标到 B 头上），行没有稳定身份时才退回索引。
- **暂存点击后必须验证**：点「移除」后轮询等行真正从 DOM 消失才写暂存记录，移除未发生则回滚并提示，暂存箱与购物车不再对不上账。
- 账号国家检测增强：优先读页面 `data-config` 的 COUNTRY，cookie `steamCountry` 兜底（恢复 API 的 user_country 口径）。

### 测试

- 核心库新增 4 个纯逻辑模块（hold 批次 / selection 勾选 / token 抓取 / country 检测），单测从 30 例增至 52 例。
- 浏览器夹具升级为双行购物车，覆盖勾选框、工具条、结算劫持写批次、移除全部确认框；夹具新增「假 Steam」模拟器（点移除真的摘行）。
- 真实页探针新增上报：fiber 桥命中模式、行身份 key、结算/移除全部按钮识别、页面 access_token。
- 变异验证新增 3 条（批次改写 localStorage、checkout @match 被删、shelveRow 验证被拆），全部被守卫抓住。

## [1.1.1] - 2026-11-15

### 优化

- 全新 SVG 插件图标：以购物车和折扣标签为核心，采用与设置页一致的紫蓝青渐变，兼顾小尺寸辨识度。
- 精简中英文脚本描述，直接说明外币换算、折扣提醒、跨区比价和商品暂存四项核心价值。
- 同步精简 README 开篇说明，并将 ITAD 申请入口更正为 `isthereanydeal.com/apps`。

### 文档

- 新增独立更新日志，集中记录后续版本变化。

## [1.1.0] - 2026-11-15

### 修复

- 修复 Steam 重绘购物车后，自定义倒计时、跨区比价和史低标签闪现即消失的问题。
- 内容指纹不变时也会检查并恢复缺失的增强节点，同时保留已有比价数据，避免重复请求。
- 修复原价换算旁注可能被误识别为现价的问题。
- 修复设置弹窗先关闭再执行保存，导致表单值无法读取的问题。
- 保存设置后立即强制刷新购物车标注，无需手动刷新页面。

### 优化

- 设置页重构为显示内容、货币与汇率、跨区比价、诊断与日志、ITAD 五个分组卡片。
- 增加选项用途、汇率口径、地区代码和诊断报告的新手说明。
- ITAD API Key 支持密码式输入、显示/隐藏、32 位格式校验和申请页面直达。
- 补充四步 ITAD Key 申请指引，以及本地存储和数据用途说明。
- 设置页采用独立滚动区域与固定底部保存栏，适配窄屏并避免横向溢出。

### 测试

- 新增模拟 Steam 删除标签后的自动恢复测试。
- 新增设置分组、错误 Key 拦截、合法 Key 持久化及弹窗关闭测试。
- 浏览器夹具覆盖标签恢复、设置保存和暂存箱写回完整流程。

## [1.0.0] - 2026-11-15

### 新增

- 购物车现价与原价人民币换算，支持 Steam 参考汇率、市场汇率和手动汇率。
- 折扣到期倒计时与临期分色提醒。
- 跨区 Steam 实价对比、当前地区标记和最便宜地区提示。
- 可选 ITAD 历史最低价查询与缓存。
- 购物车汇总、汇率换算器和跨区比价浮动面板。
- 与游戏库查看器（SGLV）双向互通的商品暂存箱。
- 页面诊断报告与调试日志开关。
