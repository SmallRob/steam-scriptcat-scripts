# 杉果平台增强（sonkwo-platform-enhancer）

<img src="icon.svg" width="72" height="72" alt="杉果平台增强图标" align="right">

> **在杉果买游戏，先看它是不是真·史低；买过的每一单，都能导出来复盘。**
>
> 特惠雷达把折扣榜逐款拿去比对 **Steam 国区历史最低价**（持平或更低立刻标出），
> 订单页一键导出全部购买记录（CSV / JSON），再用折扣分析回答「这些年在杉果省了多少、买了什么」。
> 右下角一枚杉果橙悬浮球，全部功能收在 480px 面板里。

- 脚本文件：[`sonkwo-platform-enhancer.user.js`](./sonkwo-platform-enhancer.user.js)（v0.1.0，单文件、零外部依赖）
- 图标：[`icon.svg`](./icon.svg)（橙底价签 + 降价角标，已以 data URI 内嵌 `@icon`）
- 适用站点：`https://www.sonkwo.cn/*`、`https://www.sonkwo.hk/*`
- 脚本管理器：ScriptCat（脚本猫 1.5+ 实测）/ Tampermonkey / Violentmonkey
- 权限：`GM_getValue` `GM_setValue` `GM_registerMenuCommand` `GM_notification` `GM_xmlhttpRequest`

![搜索页 Steam 史低徽标](../../docs/images/sonkwo-badges.png)

---

## 一、功能总览

| 页签 | 能力 |
|---|---|
| **特惠雷达** | 翻页扫描杉果折扣榜 → 逐款查询 Steam 国区史低 → 按「低于 / 持平 / 高于 / 无数据」判定；支持页数、折扣门槛、模式筛选、4 种排序；结果导出 CSV |
| **订单导出** | 带登录态翻页拉取全部订单，拍平为「一个游戏一行」的购买记录；导出订单 CSV / 汇总 CSV / JSON |
| **折扣分析** | 消费概览 KPI（订单数·款数 / 累计实付 / 划线价累计节省·加权平均折扣）、年度消费柱状图、省钱榜 TOP 10、雷达命中 TOP 10 |
| **设置** | 账号与登录令牌状态、搜索页徽标开关、默认扫描页数、默认折扣筛选、清理 Steam 史低缓存 |

面板入口：任意杉果页面**右下角橙色悬浮球**；面板头部「−」收起。
脚本管理器菜单另注册了 4 个直达命令：打开特惠雷达 / 导出我的订单 / 折扣分析 / 设置。
（v0.1.0 没有绑定键盘快捷键。）

![特惠雷达面板](../../docs/images/sonkwo-radar.png)

---

## 二、特惠雷达：怎么判定「比 Steam 史低还低」

### 数据链路

1. `POST https://api.sonkwo.cn/product/sku/page?locale=js` 拉折扣榜，每页 20 款，
   请求体由 `buildSearchBody()` 生成（`cates:['game']`、`statuses:[0]`、`salePriceMin:0.01`、
   `discountSort:1` 等，与网页「折扣」排序一致）。
2. 逐款请求
   `GET https://api.sonkwo.cn/steam/game/playerInfo?skuId=<id>&area=<abroad|native>`
   取 `data.lowestPrice`（**单位为元**，即杉果商品页展示的 Steam 国区历史最低价）。
   该接口**不支持批量**（逗号拼接 skuId 返回 400），因此用并发池（默认 3）逐款查询，
   结果写入 IndexedDB（库 `spe-db` / store `kv` / 键 `pi:<skuId>`，**TTL 12 小时**），重复扫描不重复请求。
3. 雷达结果与上次扫描时间一并保存在本机，重开面板直接呈现上次结果。

### 判定口径（`steamVerdict(dealPrice, steamLow)`）

- 成交单价 `dealPrice` 优先取 `couponPrice`（券后价，字符串如 `"45.00"`），
  仅当它是合法数字且不高于 `salePrice` 时采用，否则回退 `salePrice`（`effectivePrice()`）。
- 命中边界：**`dealPrice <= steamLow + 0.001` 即视为「持平或低于 Steam 史低」**（1 厘容差，杜绝浮点误差把同价判成「高于」）。
- 四态：`lower`（低于，附低出百分比）、`tie`（持平）、`above`（高于）、`unknown`（杉果未提供 Steam 史低，如部分合集/非 Steam 游戏）。
- 雷达表格提供「Steam 史低及以下 / 全部折扣 / 杉果史低标」三种模式芯片；
  「杉果史低标」来自接口 `priceStatus` / fiber 的 `price_status`（`lowest` / `new_lowest`）。

### 搜索页徽标

在 `/store/search` 商品卡片价格旁注入同款判定徽标（橙=低于、金黄=持平、白底=高于、灰=无数据）：

- 只扫描内层 `.SKC-sku-item-content`。外层 `.search-result-item-sku` 是它的祖先，
  两个选择器一起扫会给同一张卡注入两枚徽标（真机 DOM 为嵌套结构，一页 20 款对应 20 个内层节点）。
- SKU 数据从卡片的 React Fiber 向上最多 12 跳，在 `memoizedProps.sku`（snake_case）
  或 `sku` / `item` prop（camelCase）中提取。
- **名称守卫**：fiber 里的 sku 名称必须与卡片可见的 `.sku-name` 文本经 `namesLooselyMatch()`
  归一化（去空白/标点/大小写）后相等或互为长度 ≥4 的子串才采信。
  长驻 SPA 标签经历客户端跳转后，fiber 可能残留上一页数据（真机实测会张冠李戴），
  守卫宁可不出徽标，也不给 A 游戏显示 B 游戏的史低。
- `MutationObserver` 防抖扫描，翻页 / 无限加载新增卡片自动补注入；徽标查询共用同一份 IndexedDB 缓存。

---

## 三、订单导出

### 鉴权（全部来自已登录浏览器的 cookie，脚本不接触账号密码）

请求 `https://api.sonkwo.cn/order/page` 时携带：

| 请求头 | 来源 |
|---|---|
| `Authorization: Bearer <access_token>` | cookie `access_token`（JWT） |
| `RCODE: <local_rcode>` | cookie `local_rcode` |
| `Accept` | `application/vnd.sonkwo.v2+json` |
| `User-Language` | `chs` |
| `X-STAGING-REGION` | `cn` |

> ⚠️ 杉果接口的 CORS **不允许页面 `fetch` 直连**（即使带了 token 和自定义头，真机报 `TypeError: Failed to fetch`）。
> 脚本所有 API 请求统一走 `GM_xmlhttpRequest`，这也是头部显式 `@connect` 四个杉果域名的原因。

### 翻页与拍平

- `GET /order/page?states=completed,in_checkout,pending&page=N&per=50&locale=js&sonkwo_version=1&sonkwo_client=web`，
  按响应 `data.meta.total_pages` 翻完为止。
- 订单 `data.list[]` → 每单 `subOrders[]` 拍平成「一个游戏一行」：
  成交单价优先取 subOrder 的 `realPrice`，划线单价取 `listPrice`，数量取 `quantity`；
  时间戳 `createdAt`（毫秒）格式化为 `YYYY-MM-DD HH:mm`；订单/子单状态与类型有中文映射。
- 商品链接按区域生成：`area === 'native'` → `https://www.sonkwo.cn/sku/<skuId>`，
  其余（`abroad` 海外 Key）→ `https://www.sonkwo.hk/sku/<skuId>`。
  订单接口的 sku 精简对象不含 `area`，此时默认 `.hk` —— 与杉果订单页点击游戏跳转的实际目的地一致（真机验证）。

### 导出物

| 文件（文件名带本地时间戳 `yyyyMMdd-HHmm`） | 内容 |
|---|---|
| `sonkwo-orders-<时间>.csv` | 14 列：订单号、下单时间、订单状态、订单类型、游戏名称、SKU ID、数量、划线单价、成交单价、划线小计、实付小计、节省、折扣%、商品链接 |
| `sonkwo-orders-summary-<时间>.csv` | 订单 / 类型 / 年度等多段汇总（`summaryCsv()`） |
| `sonkwo-orders-<时间>.json` | `schema / exportedAt / account / orders / rows / summary` 完整结构 |
| `sonkwo-radar-<时间>.csv` | 12 列：游戏名称、杉果现价、券后价、划线价、折扣%、Steam史低、较Steam史低%、判定、杉果标签、区域、SKU ID、商品链接（导出当前筛选后的行） |

所有 CSV 均为 **UTF-8 BOM + CRLF**，每个单元格无条件双引号包裹并转义内部引号，Excel 直接打开不乱码。

---

## 四、折扣分析口径

- **消费概览**：订单数（含游戏行数）、累计实付（订单 `subtotal` 口径求和）、
  划线价累计节省（`listPrice × 数量 − realPrice × 数量` 逐行求和）、加权平均折扣。
- **年度消费**：按订单 `createdAt` 的本地年份汇总实付金额与单数，纯 CSS 橙色柱状图。
- **省钱榜 TOP 10**：按每行 `节省 = 划线小计 − 实付小计` 降序。
- **雷达命中 TOP 10**：最近一次雷达结果中「低于 Steam 史低」差额最大的游戏，一键跳回雷达页签查看全部。

---

## 五、隐私与数据存储

- `access_token` 等 cookie 只被读取并用于向**杉果官方域名** `api.sonkwo.cn` / `api.sonkwo.hk` 发请求，
  脚本不向任何第三方服务器发送数据。
- GM 存储仅一个键 `spe.settings.v1`（面板设置与上次 tab/开合状态）。
- 体积较大的雷达结果、订单结果、Steam 史低缓存存浏览器 IndexedDB（`spe-db`），
  设置页「清理缓存」可一键清空 `pi:*` 与上次数据。
- 导出文件由浏览器本地 Blob 下载生成，不经过网络。

---

## 六、已知限制

1. **Steam 史低不是 Steam 官方接口口径**：取自杉果 `playerInfo.lowestPrice`（杉果商品页展示的 Steam 国区史低）。
   如与 Steam 页面存在差异，以 Steam 为准；杉果未收录 Steam 数据的游戏显示「Steam 史低 —」。
2. `playerInfo` 不支持批量，扫描耗时随款数线性增长；默认 3 页（60 款）、并发 3，可在设置中降到 1 页先试。
3. 订单翻页使用真机验证过的 `per=50`；开发账号只有 2 单 / 11 行，超大账号的深翻页兼容性未压测，
   如遇异常可把 `fetchAllOrders` 中的 `per` 改为已验证的 `10`。
4. 搜索徽标依赖杉果当前的 React DOM 结构（`.SKC-sku-item-content` + fiber props），
   杉果前端大改版后可能失效；名称守卫只防错配，不保证永远能提取到 sku。
5. 脚本运行在页面主世界之外的管理器沙箱中，`window.__sonkwoEnhancer` 调试句柄不一定能被页面控制台直接访问
   （ScriptCat 默认沙箱）；离线测试通过 Node `vm` 加载并断言该句柄上的纯函数，不依赖页面主世界。

---

## 七、安装与验证

### 安装

- 用脚本管理器直接打开仓库中的 `sonkwo-platform-enhancer.user.js`（ScriptCat 会弹出安装确认页）；
  或在 ScriptCat「新建脚本」中粘贴文件全文。
- 安装后打开任意 `sonkwo.cn` / `sonkwo.hk` 页面，控制台应出现 `[杉果增强] v0.1.0 已加载`，右下角出现橙色悬浮球。

### 离线门禁（仓库根目录执行）

```powershell
node game-plant-export-script\sonkwo-platform-enhancer\test\run-tests.mjs
```

当前 **132 项全部通过**：价格/成交口径、史低判定边界、SKU 归一化（camelCase 与 snake_case 双形状）、
雷达筛选排序、订单拍平汇总、CSV/BOM/引号转义、鉴权头构造、分页、Fiber 提取与名称守卫等纯函数断言，
外加静态守卫与 **4 项变异自检**（守卫恒绿时会当场变红）。

### 真机端到端（2026-12-20，ScriptCat 1.5.2，账号 Healer407）

- 订单：`/order/page` 鉴权与翻页正常，拉取 **2 个订单 / 11 个游戏行 / 累计实付 ¥90.90**，订单 CSV 落盘内容核对无误。
- 雷达：1 页 20 款全部返回史低，**15 款持平或低于 Steam 史低**（如战锤：混沌克星 处决版 ¥10.49 vs 史低 ¥56.85，低 81.5%；暴雨 / 超凡双生 ¥3.40 持平），雷达 CSV 15 行落盘。
- 徽标：折扣排序第 1、2 页各 **20 张卡片恰好 20 枚徽标**，冷页（无缓存）逐款查询与热页缓存均正常，控制台无脚本错误。

---

## 八、文件清单

| 路径 | 说明 |
|---|---|
| [`sonkwo-platform-enhancer.user.js`](./sonkwo-platform-enhancer.user.js) | 脚本本体（含内嵌 SVG data URI 图标） |
| [`icon.svg`](./icon.svg) | 64×64 矢量图标：杉果橙渐变圆角砖 + 白色价签 + 白底降价箭头角标 |
| [`test/run-tests.mjs`](./test/run-tests.mjs) | 唯一门禁入口（纯函数 + 静态守卫 + 变异自检） |
| [`scriptcat-intro.md`](./scriptcat-intro.md) | ScriptCat 商店/脚本简介文案 |
| `../../docs/images/sonkwo-badges.png` | 搜索页徽标真机截图 |
| `../../docs/images/sonkwo-radar.png` | 特惠雷达面板真机截图 |
