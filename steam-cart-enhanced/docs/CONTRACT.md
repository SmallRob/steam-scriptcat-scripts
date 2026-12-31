# 购物车增强 ↔ 游戏库查看器（SGLV）↔ 愿望单侧栏（SWE）互通契约

> 版本：1.1.0 ｜ 基准日：2026-11-15
> 契约的**权威来源**是 SGLV 侧 `steam-game-library-viewer/libs/sglv-libs-shelf.lib.js`
> 的头部注释与实现。本文件只是把散落在三边的规则收拢成一份可执行的清单。
> **任一方改字段名 = 静默失联**（不报错、不丢数据，只是对方看不见）。
>
> 三方分工（§8 详述；第四方 SPC 见 §9）：
> | 脚本 | 页面 | 读桶 | 写桶 | 恢复能力 |
> |---|---|---|---|---|
> | SCE（本脚本） | `store.steampowered.com/cart*` | ✅ | ✅ | ✅ 同源 `addtocart` |
> | SGLV | 商店/库页 | ✅ | ✅ | ❌ webapi token 拿不到 |
> | SWE 侧栏 | `wishlist*` | ❌ | ✅ | ✅ 加购走同源 `addtocart` |
> | SPC 个人日历 | `personalcalendar*` | ✅（去重） | ✅ | ✅ 加购走同源 `addtocart` |

---

## 1. 互通桶：`localStorage['sce_cart_shelf_v1']`

SGLV 用**双桶**设计（`sglv-libs-shelf.lib.js:61-75`）：

| 桶 | key | 内容 | 谁写 |
|---|---|---|---|
| **互通桶** | `sce_cart_shelf_v1` | 购物类记录，`kind ∈ {app, bundle, package}` | **双方** |
| 独享桶 | `sglv_shelf_extra_v1` | 愿望单条目、备忘、外部链接（`kind ∈ {wishlist, note}`） | 仅 SGLV |

**本脚本只写互通桶**，绝不碰独享桶 —— 里面的记录没有商品 id，塞进互通桶会被 SGLV 静默丢弃。

### 顶层结构

```jsonc
{
  "items": [ /* 记录数组，见 §2 */ ],
  "days": 3,          // SCE 拥有：暂存有效期（天）
  "tab": "shelf"      // SCE 拥有：面板当前页签
}
```

### 为什么是「保留顶层键、只替换 items」

SGLV 的 `writeBucket()`（`shelf:295-304`）用 `Object.assign({}, cur)` 保留顶层键，
只替换 `items`。本脚本的 `Core.shelf.merge()` 做的是同一件事。

⇒ **C6**：不要往顶层写 `items`/`days`/`tab` 之外的键 —— SCE 旧实现的 `saveShelf()` 是
整体重写顶层，自定义键会被抹掉。
⇒ **C7**：写回时必须保留 `days` 和 `tab`，否则 SGLV 的偏好设置会退回默认。

---

## 2. 记录字段清单

字段来自 SCE 与 SGLV 双方实现的并集。**带 ★ 的是两边都必须写的**。

| 字段 | 类型 | 示例 | 说明 | 写方 |
|---|---|---|---|---|
| `id` | string | `"sh_mwh9z8zm_00333"` | 记录唯一 ID | ★双方 |
| `kind` | string | `"app"` | `app` / `bundle` / `package` | ★双方 |
| `appid` | number\|null | `1525700` | 单品 appid | ★双方 |
| `bundleid` | number\|null | `123456` | 捆绑包 id | ★双方 |
| `packageid` | number\|null | `538293` | 购买包 id（= Steam 的 subid） | ★双方 |
| `appids` | number[] | `[1525700]` | 行内全部 app | 双方 |
| `names` | object | `{"1525700":"Tavern Master"}` | appid→名称 | 双方 |
| `displayName` | string | `"Tavern Master"` | 主显示名 | ★双方 |
| `targetName` | string | `"Tavern Master"` | 购买项名 | 双方 |
| `targetHow` | string | `"单个商品，恢复时按商店当前购买项"` | 识别依据（人类可读溯源） | SCE |
| `lineItemId` | number\|null | `12345` | Steam 购物车 line_item_id | 双方 |
| `endTs` | number | `1794972529000` | 折扣到期（epoch ms），倒计时靠它 | ★双方 |
| `endTsMap` | object | `{"1525700":1794972529000}` | 每个 app 的到期 | SCE |
| `pct` | number | `87` | 折扣百分比 | ★双方 |
| `count` | number | `1` | 包含项数量 | 双方 |
| `price` | number | `59` | 价格 | SCE |
| `currency` | string | `"INR"` | 币种 | SCE |
| `addedAt` | number | `1794972529000` | 加入时间 | ★双方 |
| `removedAt` | number | `1794972529000` | 移出购物车时间 | 双方 |
| `restoredAt` | number | `0` | 上次成功恢复时间 | SGLV |
| `lastError` | string\|null | `null` | 上次恢复失败原因 | 双方 |
| `steamid` | string | `"76561198142011559"` | 写入时的账号 | ★双方 |
| `source` | string | `"cart"` | `cart` / `wishlist` / `manual` | SGLV |
| `origin` | string | `"sce"` | 哪个脚本写的（`sce` / `sglv` / `swe`） | SGLV |
| `state` | string | `"shelved"` | **`'inCart'` / `'shelved'`**（C11，缺省按 `shelved`） | SCE / SWE |
| `legacy` | boolean | `false` | 原先没有 kind，推断出来的 | SGLV |
| `tags` | string[] | `[]` | 用户标签（≤12） | SGLV |
| `note` | string | `""` | 备注 | SGLV |
| `url` | string | `""` | 链接（`kind:'note'` 时是主体） | SGLV |

---

## 3. 十条硬约束

违反任何一条，互通都会**静默**失效（没有报错、没有丢数据，只是对方看不见）。

| # | 约束 | 违反后果 | 依据 |
|---|---|---|---|
| **C1** | localStorage key 必须是 `sce_cart_shelf_v1` | 完全不互通 | `shelf:62` |
| **C2** | 每条记录必须有非空 `id` | 记录被对方静默丢弃 | `shelf:272-275` |
| **C3** | 必须有 `appid`/`bundleid`/`packageid` 之一，或 `appids` 非空 | 同上 | 同上 |
| **C4** | `kind` 只能是 `app`/`bundle`/`package` | 被强制改写成 `app`，语义丢失 | `shelf:238-239` |
| **C5** | 三个 id 字段必须**互斥** | 恢复时可能取错购买项 | `shelf:243-245` |
| **C6** | 不写 `items`/`days`/`tab` 之外的顶层键 | 顶层自定义键被抹掉 | `shelf:26-30` |
| **C7** | 写回时保留 `days` 与 `tab` | SGLV 偏好退回默认 | `shelf:291-293` |
| **C8** | 扩展字段只能挂在**记录级** | 顶层扩展被抹掉 | `shelf:26-30` |
| **C9** | 行内暂存按钮 class 必须是 `sce-shelve-btn` | SGLV 会**额外**注入一个 `sgsh-shelve-btn`，一行两个「暂存」 | `shelf:855` |
| **C10** | 注入的 DOM 打 `data-sglv-plugin-ui="1"` 标记 | SGLV 的 MutationObserver 被反复唤醒（600ms 去抖重扫） | `shelf:1882` |
| **C11** | 记录级 `state` 只有 `inCart` / `shelved` 两值；缺省按 `shelved` | `inCart` 记录被渲染成「恢复」→ 点了重复加购 | §8.2 |

> C11 是**记录级**扩展（C8 允许），不新增顶层键。SGLV 不写也不读该字段（§8.5 已知限制）。

---

## 4. 本脚本的落地方式

| 契约 | 实现位置 |
|---|---|
| C1 | `CFG.SHELF_KEY = 'sce_cart_shelf_v1'` |
| C2/C3 | `Core.shelf.acceptable()`（与 SGLV 的 `sceAcceptable()` 镜像） |
| C4/C5 | `Core.shelf.normalize()` |
| C6/C7 | `Core.shelf.merge()` |
| C8 | 所有扩展字段（`price`/`currency`/`endTs`/`pct`/`steamid`/`origin`…）都挂在记录级 |
| C9 | `ensureShelveButton()`：**先查 `.sce-shelve-btn` 再查 `.sgsh-shelve-btn`**，两者都没有才注入 `sce-shelve-btn` |
| C10 | 所有注入节点都带 `data-sce-plugin-ui="1"` **和** `data-sglv-plugin-ui="1"` |
| C11 | `Core.shelf.stateOf()` / `isInCart()`（canonical）→ `shelfTabHtml()` 按 state 分支 + `handlePanelAction('restore')` 二次防护；`buildShelfRecord()` 显式写 `state:'shelved'` |

### 4.1 双按钮的处理

SGLV 的 `injectCartButtons()`（`shelf:850-868`）逻辑：

```js
if (row.rowEl.querySelector('.sgsh-shelve-btn') || row.rowEl.querySelector('.sce-shelve-btn')) return;
```

也就是说 **SGLV 见任一种 class 都不再注入**。因此：

- SGLV 先注入（默认情况）→ 本脚本**不注入**行内按钮，避免一行两个「暂存」；
  本脚本的暂存能力改由右下角面板的「暂存」按钮提供（写出的记录字段更全：带 `endTs`/`pct`/`price`/`currency`）。
- 本脚本先注入 → SGLV 会跳过，只剩一个按钮。

两种情况都保证**同一行只有一个「暂存」按钮**。

### 4.2 恢复加购走的是同源端点，不是 webapi token

⚠️ 现代 Steam 商店（React 应用）**不再下发 webapi access token**：
`login.steampowered.com/jwt/ajaxrefresh` 的 POST 链路走到 `store.steampowered.com/login/settoken`
时只返回 `{"result":1,"rtExpiry":...}`，**没有 token**；页面里也没有 `#application_config`
与 `data-store_user_config`。

⇒ SGLV 旧实现的 `getAccessToken()`（读 `#application_config[data-store_user_config].webapi_token`）
在现代商店页拿不到令牌。

本脚本改用商店自己的同源端点（2026-11-15 实测自
`store.akamai.steamstatic.com/public/javascript/applications/store/main.js`）：

```
POST https://store.steampowered.com/cart/addtocart
Content-Type: multipart/form-data
  action=add_to_cart
  subid=<packageid>      # 单品/购买包
  bundleid=<bundleid>    # 捆绑包
```

用页面自己的 `fetch` + `FormData`（带 cookie），不需要任何 token。

---

## 5. 跨标签页同步

`window.addEventListener('storage', …)` —— **启动时就注册**。

SGLV 侧的这个监听注册在 `ensureUI()` 里（`shelf:1439`），而 `ensureUI()` 只在用户**第一次打开
暂存箱浮窗**时才被调用 ⇒ 在那之前，SGLV 收不到跨标签页的变更通知。

本脚本在 `boot()` 里无条件注册，补上这个不对称。

---

## 6. 其它共享数据

| key | 介质 | 用途 | 方向 |
|---|---|---|---|
| `fxcore_spot_v1` / `fxcore_steam_v1` / `fxcore_snap_v1` | GM_setValue | 汇率双锚点缓存 | 读写（`shared/fx-core.lib.js`） |
| `swe_fx_cache` / `swe_fx_snap_v1` | GM_setValue | 愿望单侧栏的汇率缓存 | **只读**（fx-core 的救援键） |
| `spc_fx_snap_v1` / `spc_fx_v1` | GM_setValue | 个人日历的汇率缓存 | **只读**（同上） |
| `swe_region_cmp_cache_v2` | GM_setValue | 愿望单侧栏的跨区比价缓存 | **只读复用**（命中就不重复请求） |
| `sce_region_cache_v1` | GM_setValue | 本脚本自己的跨区比价缓存（6h TTL） | 读写 |
| `sce_itad_cache_v1` | GM_setValue | ITAD 史低缓存（6h TTL） | 读写 |
| `sce_presence_v1` | **localStorage** | SCE 安装信标 `{v:1, ver, ts}`（§8.3） | SCE 写 / SWE 读 |

---

## 7. 改契约时的纪律

1. 改字段名 → **同时**改 SGLV 侧 `libs/sglv-libs-shelf.lib.js`、本仓库 `libs/sce-core.lib.js`
   （`SWE_CART_BRIDGE_PURE_BEGIN/END` 纯逻辑块是它的镜像，改契约口径时三处一起对），
   再跑 `node steam-game-library-viewer/test-scripts/build-shelf-inline.js`
   与 `node steam-cart-enhanced/test/build-inline.js`。
2. 改完跑 `node steam-cart-enhanced/test/verify-all.js` —— 它包含 `shared/test/inline-sync.test.js`
   这个共享守卫，能挡住内联副本漂移。
3. 侧栏侧跑 `node steam-wishlist-exporter/test/test-cart-bridge-1.4.28.js`
   与 `node steam-wishlist-exporter/test/verify-cart-bridge-mutation.js`（6 处变异）。
4. 守卫改完必须做一次**变异验证**（故意注入一处违规，确认守卫变红），否则不许算「通过」。

---

## 8. 第三方接入：愿望单侧栏（SWE 1.4.28）

### 8.1 为什么「装了购物车增强才能暂存」是硬门槛

| 脚本 | 恢复链路 | 现代商店页可用性 |
|---|---|---|
| SGLV | `IAccountCartService/AddItemsToCart/v1?access_token=`，token 取自 `#application_config[data-store_user_config].webapi_token` | ❌ 现代 React 商店页不下发该节点/token（§4.2），恢复必然失败 |
| **SCE** | 同源 `POST /cart/addtocart` + 页面 cookie | ✅ 免 token，实测可用 |
| SWE 侧栏 | 只写桶、**不负责恢复**；加购同样走同源 `addtocart` | ✅ |

⇒ 没装 SCE 时，记录照样能写进 `sce_cart_shelf_v1`，但**没有任何插件能把它们加回购物车**。
所以侧栏只在检测到 SCE 时才显示「加入暂存箱 / 批量暂存」；「加入购物车」不依赖 SCE，始终可用。

### 8.2 记录级 `state`（C11）

桶的原有语义是「**已从购物车移出、暂存起来的项**」，SCE 与 SGLV 都给每条渲染「恢复」。
侧栏的「加入购物车」写的是「**刚加购、此刻就在购物车里**」的项 —— 两者混在一个桶里会语义冲突：
SCE 若照样显示「恢复」，点了会再请求一次加购（Steam 同 package 不重复成行，但语义是错的）。

| state | 含义 | SCE 面板 | 写方 |
|---|---|---|---|
| `'inCart'` | 已在购物车 | 显示静态标签「已在购物车」，**不渲染恢复按钮** | SWE 加购成功 |
| `'shelved'` | 已从购物车移出 / 想买先不加购 | 显示「恢复」+「删除」 | SCE 移除行、SWE 暂存 |
| 缺省 | 老记录（SGLV / SCE ≤1.2.1 写的） | 按 `shelved` 处理 | — |

状态迁移：

```
SWE 加购成功 ──→ state=inCart ──(用户在 SCE 购物车页移除该行)──→ 同目标去重替换为 state=shelved
                                    └─(在 SCE 点「恢复」的是 shelved 记录，成功后整条删除)
```

- 去重口径用 `sameTarget`（同 kind + 同 packageid/bundleid/appid），所以 SCE 移除行时会把
  `inCart` 记录替换成 `shelved`，**不会残留假状态，也不会出现两条同目标记录**。
- `shelfTabHtml()` 按 `Core.shelf.isInCart(it)` 分支；`handlePanelAction('restore')` 还有一道
  二次防护，防的是「面板 DOM 在另一个标签页改状态之前就渲染好了」。
- 非法值 / 大小写变体 / 非字符串一律按 `shelved`（宁可假阴性，不要误触发重复加购）。

### 8.3 安装信标 `sce_presence_v1`

```jsonc
{ "v": 1, "ver": "1.2.2", "ts": 1794972529000 }
```

- **介质必须是同源 localStorage**：SCE 与 SWE 都跑在 `store.steampowered.com`。
  GM 存储跨脚本共享在 Tampermonkey / ScriptCat 上**并不保证**，不宜再叠一层
  （§6 里 `swe_region_cmp_cache_v2` 的「只读复用」正压在这个假设上，是既有隐患）。
- SCE 在 `boot()`（非 checkout 域）每次都写，`ts` 随之刷新。
- SWE 侧 `cartScePresent()` 读 `v`，并要求 `ts` 在 **30 天**内（老信标无 `ts` 按有效处理，
  避免升级瞬间把入口藏掉）。TTL 是为了清掉「SCE 已卸载但信标残留」的情况。
- ⚠️ **已知限制**：SCE 的 `@match` 只有 `store.steampowered.com/cart*`，装完后从未打开过
  购物车页的用户，信标不存在 ⇒ 侧栏不显示暂存入口。打开一次购物车页即可激活；
  反之卸载后最多 30 天侧栏才会收起入口。
- 侧栏在**面板重绘时**才读信标（切页签 / 搜索 / 刷新都会重绘），另一个标签页刚装好 SCE
  不会立刻让当前面板长出按钮；SCE 侧则通过 `storage` 事件即时重绘（§5）。

### 8.4 侧栏的落地方式

| 环节 | 实现 |
|---|---|
| 购买项 | `IStoreBrowseService/GetItems/v1?input_json=`（匿名，`include_all_purchase_options`）→ `best_purchase_option.packageid \| bundleid`；口径与 SCE `getItems()` 一致 |
| 折扣到期 | 同一次 GetItems 的 `active_discounts[].discount_end_date`（Unix 秒 → ms）。**侧栏自身没有 `endTs` 字段**，只能从这里顺带取 |
| 加购 | `POST https://store.steampowered.com/cart/addtocart`，FormData `action=add_to_cart` + `subid`/`bundleid`，页面自身 `fetch` 带 cookie |
| 免费 / 无购买项 | 拦下并提示；无购买项时暂存记录退化成 `kind:'app'`（SCE 恢复时会按 appid 重查购买项） |
| 交互 | 卡片是整张 `<a>`，按钮必须 `preventDefault + stopPropagation`；批量工具条与详情弹窗各有一套入口 |
| DOM | C10：新增节点带 `data-sglv-plugin-ui="1"` |
| 测试 | 纯逻辑按 `SWE_CART_BRIDGE_PURE_BEGIN/END` 切片进 vm（见 §7 命令） |

### 8.5 已知限制（明示，不在本次暗改）

1. **SGLV 不识别 `state`**：它的「恢复」按钮对 `inCart` 记录仍会再请求一次加购。
   Steam 同 package 不会重复成行，但语义是错的。本次**不修改 SGLV**；如需彻底消除，
   后续在 SGLV 侧读 `state` 并跳过 `inCart` 记录（属独立改动）。
2. SGLV 的恢复链路依赖已失效的 webapi token（§4.2），**不是本联动引入的问题**。
3. GM 存储跨脚本共享不保证（§8.3），`swe_region_cmp_cache_v2` 的只读复用是既有隐患。
4. 侧栏「加入购物车」依赖 Steam 的 `addtocart` 同源端点；若 Steam 改端点/加 CSRF 校验，
   SCE 的恢复会同时失效（两边共用同一条链路，需一起改）。
5. `steamid` 取不到时留空 —— 跨账号保护随之失效（不硬凑一个假 ID）。

---

## 9. 第四方接入：个人日历（SPC 1.15.0，2026-12-19）

折扣雷达（即将推出 × 愿望单）新增折扣力度筛选（all / 仅折扣 / ≥50% / ≥80%），
并支持把促销游戏**加购**或**写入暂存箱**。接入方式与 SWE 侧栏（§8）同款：

| 环节 | 实现 |
|---|---|
| 纯逻辑块 | 主脚本 `SPC_CART_BRIDGE_PURE_BEGIN/END`，是 SWE 桥接块的镜像（桶读写 / 归一化 / 同目标去重 / 信标 / GetItems 解析 / 表单映射） |
| 安装门槛 | 读 `sce_presence_v1`（30 天 TTL）；没 SCE 时**暂存入口隐藏**（行内按钮 + 批量芯片），加购不依赖 SCE |
| 购买项 | `IStoreBrowseService/GetItems/v1`（匿名，`include_all_purchase_options`）；`country_code` 跟**页面标价币种**走（不是展示本币 settings.home） |
| 加购 | 同源 `POST /cart/addtocart`，页面世界 FormData + cookie；成功后写桶 `state:'inCart'` |
| 暂存 | 只写桶 `state:'shelved'`；拿不到购买项退化 `kind:'app'`（SCE 恢复时重查）；折扣 / 价格 / 币种用折扣行兜底，`endTs` 只认 GetItems 的 `active_discounts` |
| 记录口径 | `origin:'spc'`、`source:'wishlist'`；C1–C11 全部遵守（含 C10 注入节点打 `data-sglv-plugin-ui` 标记） |
| 批量 | 只收当前筛选下「在折扣且有标价」的行，串行 + 350ms 间隔；单款处理中防连点 |
| 测试 | `steam-personal-calendar/test/spc-cart-bridge.test.js`（30 项含 3 处变异自检）+ `spc-deals.test.js` 筛选用例（含 1 处变异） |

⚠️ 改契约口径时现在是**四处**一起对：SGLV `sglv-libs-shelf.lib.js`、本仓
`libs/sce-core.lib.js`、SWE `SWE_CART_BRIDGE_PURE` 块、SPC `SPC_CART_BRIDGE_PURE` 块（§7 纪律同样适用）。
