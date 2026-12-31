# 汇率报价面板（FXQ）重构设计文档

> v2.2.0 候选特性 · 2026-11-06
> 依据：2026-11-06 一线实测（4 个汇率源 + Steam 定价反推 + 8 只箱子双币种取价）
> 关联：`docs/market-ratio-design.md`（跨平台比价，复用 BUFF 取数与限流通道）
> 参考：`TM-JB/scripts/STEAM/STEAM-huilvjiaqing.user.js` v6.6.6（俄区汇率悬浮窗）

---

## 0. TL;DR

当前面板最大的问题不是「取不到汇率」，而是**取到的汇率是错的、且错得没有任何提示**。

| # | 问题 | 现状 | 改法 | 章节 |
|---|---|---|---|---|
| 1 | **Steam 参考价引用第三方表** | 显示 6.67098，Steam 实际是 6.72056，**差 0.78%** | 改为**实测反推**（双币种 priceoverview 比值） | D1 |
| 2 | **同页两套汇率引擎** | FxCore（4 源 + 校验）只服务 FXQ；8 处业务用旧层（2 源、无日期校验） | 旧层收敛到 FxCore | D2 |
| 3 | **箱子净汇率用极值** | `lowest_price` + `lowCny` → 单个错价挂单造成 **5% 偏差**，8% 离群阈值抓不到 | 两侧都改稳健统计量（`median_price` / `avg3Cny`） | D5 |
| 4 | **手动汇率没接线** | `FxCore.applyManualRate` 有实现有单测，别的插件接了，市场增强没接 | 接进 `TopupQuote.evaluate` 的 `cost` 锚 | D4 |
| 5 | **三个锚点从不互比** | 只显示三个数，不解释「为什么不一样」 | 加**锚点分歧度**与可解释文案 | D3 |
| 6 | **精度不透明** | 数字显示得像精确值，实际 ±0.4%~4.2% | 每个数字带**不确定度标注** | D6 |

---

## 1. 目标与非目标

### 目标

1. 面板上的每个数字**都可溯源**：来源、日期、口径、不确定度。
2. 「Steam 参考价」必须是 **Steam 自己实际执行的价格**，不是第三方声称的。
3. 汇率取不到 / 取到离谱值时，用户有**自救手段**（手动汇率）。
4. 从「显示三个数字」升级为「**给出一个结论**」。

### 非目标

- 不做全市场汇率监控站（那是服务端的事）。
- 不做实时行情推送（面板是手动触发式）。
- 不改 `shared/fx-core.lib.js` 的**方向语义**（`rates[CODE]` = 1 USD 换多少 CODE）——冻结语义。
- 不替换 `TopupQuote` 的色带口径（绿/黄/红阈值已按 2026-11-05 校准，见库头注释）。

---

## 2. 实测依据

### 2.1 汇率源现状（2026-11-06 实测）

| 源 | 端点 | 状态 | 日期字段 | 币种数 | 关键发现 |
|---|---|---|---|---|---|
| AugmentedSteam | `api.augmentedsteam.com/rates/v1?to=CNY` | 200 | **无** | 171 | 交叉表语义 `1 X = ? CNY`；`USD.CNY=6.67098`、`RUB.CNY=0.081482` |
| Frankfurter | `api.frankfurter.app/latest?from=USD` | **301** → `api.frankfurter.dev/v1/latest` | `2026-11-05` | ~30 | **域名与路径都变了**，现在靠重定向活着 |
| currency-api (jsdelivr) | `cdn.jsdelivr.net/.../usd.json` | 200 | `2026-11-05` | 339 | `cny=6.66932832` |
| currency-api (pages.dev) | `latest.currency-api.pages.dev/...` | 200 | `2026-11-06` | 339 | 与 jsdelivr **差一天** |
| er-api | `open.er-api.com/v6/latest/USD` | 200 | `2026-11-06` | 166 | 免费档曾返回 2022 年数据（FxCore 已有闸门） |

> **Frankfurter 的重定向是隐患**：`GM_xmlhttpRequest` 默认跟随重定向所以现在能用，但一旦某天不跟随，spot 锚直接死。
> → 改用 `https://api.frankfurter.dev/v1/latest?from=USD` 直连。

### 2.2 Steam 实际生效汇率（反推法）

取同一物品、两个币种的价格，比值即 Steam 实际应用的汇率：

```
Operation Bravo Case
  currency=1  (USD) → lowest $76.01   median $75.51
  currency=23 (CNY) → lowest ¥510.83  median ¥507.42
  → lowest 口径：510.83 / 76.01 = 6.72056
  → median 口径：507.42 / 75.51 = 6.71990   （两个独立读数一致到 1e-4）
```

多币种交叉验证（同一物品，对比 ECB 即期）：

| 币种 | Steam 隐含汇率 | ECB 即期 | 溢价 | AS 表（折成 CNY 口径） |
|---|---|---|---|---|
| EUR | 0.89186 | 0.89095 | +0.102% | 7.49750 |
| JPY | 158.58440 | 158.46000 | +0.079% | 158.45558 |
| GBP | 0.74253 | 0.74299 | −0.061% | 8.98315 |
| KRW | 1346.66491 | 1344.69000 | +0.147% | 1344.68454 |
| **CNY** | **6.72056** | 6.66840 | **+0.782%** | 6.67098 |

**两条结论**：

1. **Steam 对绝大多数货币基本按即期价（±0.15%），唯独人民币钱包多付 0.78%。**
2. **AS 的表把这层摩擦抹平了** —— 它报的 6.67098 ≈ 即期 +0.04%，所以当前面板的「Steam 参考」给的是一个**不存在的数**。

> 直接影响：箱净汇率 6.53（毛 6.70 扣 2.5% BUFF 费）对比 Steam 参考，
> 真实差距 **0.19 元/美元**，面板算出来是 **0.14** → **系统性高估 0.05 元/美元**（$100 额度上是 ¥5 假利润）。

### 2.3 价格量化误差

`priceoverview` 的价格是两位小数量化的，误差上界 `±0.005 / price`：

| 箱子 | USD 最低价 | 量化误差 | 用 lowest 隐含汇率 | 用 median 隐含汇率 | 差 |
|---|---|---|---|---|---|
| Kilowatt Case | $0.12 | ±4.2% | **6.3333** | 6.6667 | **5.0%** |
| Revolution Case | $0.19 | ±2.6% | 6.8421 | 6.7368 | 1.6% |
| Recoil Case | $0.29 | ±1.7% | 6.6552 | 6.5172 | 2.1% |
| Fracture Case | $0.48 | ±1.0% | 6.6458 | 6.7174 | 1.1% |
| Dreams & Nightmares | $1.12 | ±0.4% | 6.8036 | 6.6696 | 2.0% |

**Kilowatt 一行就偏 5%** —— $0.12 的最低价挂单可能是个错价单。而 `CaseFx.evaluateBasket` 的离群阈值是 `outlierPct: 0.08`（8%），**抓不到**。

另：8 只箱子的 24h 成交量最低的 Gallery 也有 4236 → **`minVolume: 50` 不是瓶颈**，瓶颈是价格精度和挂单质量。

### 2.4 参考脚本对照

`TM-JB/.../STEAM-huilvjiaqing.user.js` v6.6.6 的四个真 bug：

1. **千分位解析错 1000 倍**：`text.match(/[\d.,]+/)` 命中 `"1,234.56"` → `replace(',', '.')` → `"1.234.56"` → `parseFloat` → **1.234**。
2. **核心功能在新版页面静默失效**：依赖 `.market_commodity_orders_table` / `#market_commodity_buyreqeusts_table` / `.market_listing_price`，用插件自己的 SSR fixture 核对，**三者出现次数均为 0** → 表格换算一行都不做，也不报错。
3. **「或更高」整行跳过**：`processPriceCell` 里 `text.includes('或更高')` 直接 `return`。
4. **硬编码兜底 `0.08` 已偏 1.85%**（实测 `RUB.CNY = 0.081482`）。

**值得借鉴的是交互形态，不是算法**：就地换算、常驻汇率窗、手动汇率自救。

---

## 3. 架构决策

### D1 · Steam 腿：从「引用第三方表」改为「实测反推」

**决策**：新增第三个锚 `steamLive`（Steam 实测汇率），由探针实时测得；AS 表降级为**交叉校验用**的第四个来源，不再直接当基准。

```
现状：  steam 锚 = AS 表（6.67098）        ← 与 Steam 实际行为差 0.78%
改后：  steam 锚 = 实测反推（6.72056）      ← AS 表只用来「验证探针没跑飞」
```

**探针算法**（`fxqProbeSteamRate`）：

```
1. 取参考物品集 FXQ_RATE_ANCHORS（按价格降序，见 §5.1）
2. 对每只：拉 priceoverview?currency=1 与 priceoverview?currency=<钱包币种>
3. 反推 rate = priceWallet / priceUsd
4. 自洽性检查：
   - 同一物品的 lowest 口径与 median 口径之差 ≤ 0.05%   （实测 0.01%）
   - priceUsd ≥ $10 → 量化误差 ≤ 0.05%
   - 不满足 → 换下一只
5. 至少 1 只通过 → 取其值；多只通过 → 取中位数
6. 与 AS 表交叉：偏差 > 2% → 标红「Steam 定价口径有变」并提示
```

**为什么不用单一物品**：单一物品可能刚好挂单异常；用 lowest/median 双读做自洽性检查是最便宜的一道保险。

**缓存**：新键 `fxq_steamlive_v1`，TTL 6 小时（Steam 汇率日内稳定；AS 表 1h TTL 是沿用即期锚的设定，不适合这条腿）。

**降级链**：
```
探针成功 → 用实测值（primary）
探针失败 → 用 AS 表，但 UI 必须标注「第三方声称，未实测」
两者都失败 → 用 fxcore 快照，标注「旧快照 + 日期」
全失败 → 显示「—」，色带 unknown（unknown≠0，绝不拿即期冒充 Steam 价）
```

> ⚠️ **不要**用即期牌价冒充 Steam 参考价 —— 这正是当前 0.78% 误差的来源。

### D2 · 单一汇率引擎：旧层收敛到 FxCore

**现状**：

| | FxCore | 旧层 `_exchangeCache`（L4542-4696） |
|---|---|---|
| 源 | 4 | 2（都是 currency-api 镜像） |
| payload 日期校验 | ✅ | ❌ 不看 `data.date` |
| TTL | 1h | 6h |
| 快照 / 他脚本救援 | ✅ | ❌ |
| 调用方 | 仅 FXQ | **8 处业务**（L4714/6183/6327/6588/6657/7247/8982） |

**改法**：

1. 旧层的 `getExchangeRate(from, to)` / `getExchangeRateSync(from, to)` 改为 FxCore 的薄封装：
   ```js
   async function getExchangeRate(fromCode, toCode) {
       const mem = fxqEngine.load();                 // FxCore 已有 single-flight + 双锚点
       const r = FxCore.convert(1, fromCode, toCode, mem.spot?.rates);
       if (r == null) throw new Error('汇率不可用');
       return r;
   }
   function getExchangeRateSync(fromCode, toCode) {
       const mem = fxqEngine.getMem();
       return FxCore.convert(1, fromCode, toCode, mem.spot?.rates);
   }
   ```
2. **币种覆盖不能退化**：FxCore 的 spot 锚来自 frankfurter（~30 币种）→ jsdelivr（339）→ er-api（166）**取第一个成功的**，
   而旧层用 currency-api（339 币种）。若某个页面需要 INR/KRW/BRL 等 frankfurter 之外的币种，收敛后会缺。
   → **FxCore 新增「宽表合并」**：spot 锚 = 各源表**并集合并**（frankfurter 优先，缺失币种用 jsdelivr/er-api 补），
   单个源失败不影响整体。

   > ⚠️ 这会改 `shared/fx-core.lib.js`，影响 `steam-personal-calendar` / `steam-price-converter` /
   > `steam-wishlist-sidebar` 三个插件 → 必须重跑 inline-sync + 三家回归。

3. 顺带修旧层的陈旧交叉汇率 bug：`rates[from][to]` 在表刷新后不失效。

### D3 · 三锚点 + 分歧度

现在面板给三个数（箱净汇率 / Steam 参考 / 即期）却从不互比，用户无法判断「哪个可信」。

**改法**：加两两分歧度，每个分歧带可解释文案。

| 比较 | 阈值 | 文案方向 |
|---|---|---|
| `steamLive` vs `spot` | > 1.5% | 「人民币钱包换汇摩擦 N% —— 这就是挂刀/直购的差价空间」 |
| `caseNet` vs `steamLive` | > 3% | 「BUFF 报价与 Steam 定价背离，篮子样本可能有问题」 |
| `caseNet` vs `spot` | > 3% | 「BUFF 报价偏离市场中间价」 |
| `steamLive` vs AS 表 | > 2% | 「Steam 定价口径有变，实测值优先」 |

分歧度定义：`div(a, b) = |a − b| / max(a, b)`。

**分歧不是错误，是信息** —— 最大的分歧（steamLive vs spot = 0.78%）恰恰是**这个面板最有价值的输出**：它就是「在 Steam 充值 vs 在外面买余额」的差额。

### D4 · 手动汇率 → `cost` 锚

`TopupQuote.evaluate(q, tables, opts)` **已经支持第三个锚** `tables.cost`（`shared/topup-quote.lib.js` L175），
但 FXQ 的 `fxqEvalCard` 只传了 `{ spot, steam }`，`cost` 槽位一直是空的。

**改法**（零库改动）：

```js
// 设置项 fxqManualRate: { currency:'CNY', per:'usd', value:6.85 } | null
const costEntry = buildCostAnchor(mem);   // 见下
const ev = TQ.evaluate(q, { spot: mem.spot, steam: mem.steamLive, cost: costEntry });

function buildCostAnchor(mem) {
    const manual = settings.get('fxqManualRate');
    if (!manual) return null;                       // 没设 → null，不是 0
    const base = mem.spot;                          // 以即期表为底
    if (!base) return null;
    const r = FxCore.applyManualRate(base.rates, manual);
    return r.ok ? { rates: r.rates, source: 'manual', label: '手动购汇成本' } : null;
}
```

**语义**：`per='usd'` 时 `value` = 「1 USD 余额要花多少 CNY」→ `rates.CNY = value`。
`applyManualRate` 已保证**非法值返回 `ok:false`**（`value<=0` / NaN / 缺 currency 全部拒绝），调用方必须回退。

**关键设计约束（参考脚本踩过的坑）**：
- 手动值 **独立成锚**，**不写回** `fxcore_steam_v1` / `fxcore_spot_v1` 缓存；
  （参考脚本把手动值写进 `market_exchange_rate` → 手动模式污染自动模式的数据流）
- 手动值非法 → 保留自动值并提示，**不静默忽略**（沿用 `steam-personal-calendar` 的 `fxStatusManualBad` 写法）
- 色带基准仍是 `steamLive || spot`（`TopupQuote` 内部逻辑），`cost` 只用于展示「相对购汇成本 X%」

**UI**：面板工具条加一行「购汇成本」双控件（写法下拉：`1 USD = ? CNY` / `1 CNY = ? USD`）+ 数值输入 + 应用/清除按钮。

### D5 · 篮子分层 + 稳健统计量

**问题**：箱子篮子全是 $0.12~$1.12 的低价物品，两分位精度天然受限。

**改法（三件事同时做）**：

1. **两侧都改稳健统计量**
   - Steam 腿：`lowest_price` → **`median_price`**（抗错价挂单；实测 Kilowatt lowest 口径偏 5%）
   - BUFF 腿：`lowCny` → **`avg3Cny`**（BUFF 返回 10 档，前三档均值；`ratioFetchBuff` 已经返回这个字段，**现成的**）

2. **篮子分层**
   | 层 | 用途 | 构成 | 取价 |
   |---|---|---|---|
   | **锚层** | 测 Steam 汇率（§D1） | 2~3 只高价物品（≥ $10） | lowest + median 双读 |
   | **样本层** | 算箱净汇率 + 离群检测 | 8 只 CS2 箱子（现状） | median + avg3 |

   > 锚层**只测 Steam 汇率，不参与箱净汇率**（BUFF 侧高价 CS2 物品的可得性不保证）。
   > 这样把「汇率精度」和「BUFF 价差」两件事解耦 —— 各自用各自最可靠的方式。

3. **篮子可配置**
   - 现状 `FXQ_CASES`（L17488）写死 8 只 → 新箱子永远进不来
   - 改为：默认 8 只 + 设置项 `fxqBasket` 可增删（上限 16）
   - 选样建议按 24h 成交量排序取前 N

### D6 · 不确定性显式化

本仓的既有哲学是 **unknown≠0 / 不猜**（见 `shared/fx-core.lib.js` 库头「血的教训」）。
同理：**±4% 的数字不能显示得像 ±0.1% 的数字**。

**改法**：

1. 每个篮子样本行带量化误差上界：`quantErrPct = 0.005 / steamUsd * 100`
2. 篮子中位数的合成不确定度：**保守取 max**（不假设独立同分布）
3. 面板显示：`箱子净汇率 6.72 ±0.7%`
4. **价差在噪声内 → 标灰**：`|价差| < 不确定度` → 显示「在噪声内，不构成信号」而不是给一个正数

这条是 D3 的前提 —— 没有不确定度就没法判断分歧是不是「真的背离」。

---

## 4. 数据模型与接口

### 4.1 新增 `shared/fxq.lib.js`（纯函数，零依赖）

放纯计算层，与 `case-fx.lib.js` 同级。inline-sync 会自动保证内联副本不漂移。

**职责切分（实施后确定）**：
- **`fxq.lib.js` 管「取哪个口径」**（picker）—— 解析价格串、挑中位价/均价、算量化误差、反推汇率、判分歧。
- **`case-fx.lib.js` 管「篮子的统计」**（median / outlier / uncertainty）—— 它**不猜口径**，
  由调用方把选好的 `steamPrice` / `buffPrice` / `errPct` 传进去（缺省时仍用老字段，向后兼容）。
  这样两个库没有依赖关系，各自可单测，也不会出现「两处口径逻辑漂移」。

```js
// ---- 解析（最重要：千分位/小数点本地化） ----
function parseMoney(s, code)             // → number|null；按币种小数位解析，绝不用 /[\d.,]+/
function decimalsOf(code)                // → 0（整数币种）或 2

// ---- 精度 ----
function quantErrPct(price, code)        // → ±0.05..4.2，或 null（价格缺失）
function synthUncertainty(errs)          // → 保守 max，或 null（空样本/全非法）

// ---- 稳健统计量 ----
function pickSteamPrice(pov, code)       // → {price, field:'median'|'lowest', errPct}
function pickBuffPrice(buff)             // → {price, field:'avg3'|'low', errPct}

// ---- 篮子筛选 ----
function selectAnchorItems(items, opt)   // → 高价锚（≥ minAnchorUsd），按价格降序

// ---- 分歧度 ----
function divergence(a, b)                // → |a−b|/max(a,b)，或 null
function explainDivergence(a, b, opt)    // → {level:'ok'|'warn'|'alert'|'unknown', text, hint}

// ---- 不确定度内的信号判定 ----
function signalOf(delta, uncertaintyPct, reference)  // → 'real' | 'noise' | 'unknown'

// ---- Steam 实测汇率（§D1 探针的判定部分） ----
function buildLiveRate(povUsd, povWallet, anchor, opts)  // → {ok, rate, errPct, ...}
```

> **口径冻结（实施时补上的纪律）**：`num(null)` 必须返回 `NaN` 而不是 `0`。
> 否则 `synthUncertainty([null])` 会报成「0% 误差」（而不是「不知道」），
> `signalOf(delta, null, ref)` 会把「不知道不确定度」当成「零误差 → 有差就是真信号」。
> 这是 unknown≠0 纪律在数值层的落地，**必须写单测钉住**。

### 4.2 数据结构

```js
// 篮子（smeKv 存储，键 sme_fxq_basket_v1）
{
  at: 1731000000000,
  complete: true,
  ttlMs: 30 * 60 * 1000,          // 新增：30 分钟过期
  items: [
    { name, appid: 730,
      steamUsd: 0.29, steamCny: 1.93, steamUsdMed: 0.29,
      buffCny: 1.90, buffAvg3: 1.92,
      volume: 16591, errPct: 1.72,
      status: 'used'|'outlier'|'thin'|'missing', reason: '',
      note: '' }
  ]
}

// Steam 实测汇率（新键 sme_fxq_steamlive_v1）
{
  rate: 6.72056,                 // 1 USD = ? 钱包币种
  walletCode: 'CNY',
  anchorName: 'Operation Bravo Case',
  priceUsd: 76.01, errPct: 0.007,
  source: 'steam-live:priceoverview',
  ts: 1731000000000,
  crossAs: 6.67098, crossDelta: 0.0074
}
```

### 4.3 缓存键

| 键 | 位置 | TTL | 内容 |
|---|---|---|---|
| `fxcore_spot_v1` / `fxcore_steam_v1` | FxCore | 1h | 不变 |
| `fxcore_snap_v1` | FxCore | 无 | 不变 |
| `sme_fxq_basket_v1` | `smeKv`（IDB） | **30min（新增）** | 篮子 |
| `sme_fxq_steamlive_v1` | `smeKv`（IDB） | **6h（新增）** | 实测 Steam 汇率 |
| `sme_fxq_manual_v1` | `smeKv`（IDB） | 无 | 手动购汇成本（独立于自动锚） |

> 手动汇率**单独存**，绝不写进 `fxcore_*` —— 这是与参考脚本的关键区别。

### 4.4 设置项

| 键 | 默认 | 说明 |
|---|---|---|
| `fxqBuffFee` | 0.025 | BUFF 卖出手续费（已有） |
| `fxqCards` | `[]` | 保存的美金卡报价（已有） |
| `fxqManualRate` | `null` | 手动购汇成本 `{currency, per, value}` |
| `fxqBasket` | 8 只默认箱子 | 篮子清单（上限 16） |
| `fxqLiveRate` | `true` | 是否用实测 Steam 汇率（关则退回 AS 表 + 标注） |
| `fxqInline` | `false` | 市场列表就地换算（S5，默认关） |
| `fxqBadge` | `true` | 常驻汇率徽标 |

---

## 5. 取数层设计

### 5.1 Steam 汇率探针

**参考物品集**（需实测确认 BUFF/价格可得性）：

| 物品 | USD 价 | 成交量 | 量化误差 | 用途 |
|---|---|---|---|---|
| Operation Bravo Case | $76.01 | 35 | ±0.01% | 主锚 |
| Operation Hydra Case | $35.00 | — | ±0.01% | 备锚 |
| Chroma 2 Case | $4.71 | — | ±0.11% | 兜底 |

```js
const FXQ_RATE_ANCHORS = [
    { appid: 730, name: 'Operation Bravo Case',   minUsd: 10 },
    { appid: 730, name: 'Operation Hydra Case',   minUsd: 10 },
    { appid: 730, name: 'Chroma 2 Case',          minUsd: 3  },
];

// 钱包币种 → Steam ECurrency id。
// 插件现有的是 SME_CURRENCY_ECODE（id→code，L18691），**没有反向表** → 需要新建：
const SME_CURRENCY_ID_BY_CODE = Object.freeze(
    Object.fromEntries(Object.entries(SME_CURRENCY_ECODE).map(([id, code]) => [code, Number(id)]))
);

async function fxqProbeSteamRate(walletCode) {
    const walletCur = SME_CURRENCY_ID_BY_CODE[walletCode];
    if (!walletCur || walletCode === 'USD') return null;   // USD 钱包 → 恒等，无意义
    for (const a of FXQ_RATE_ANCHORS) {
        const [usd, wal] = await Promise.all([
            fxqFetchPriceOverview(a.appid, a.name, 1),
            fxqFetchPriceOverview(a.appid, a.name, walletCur),
        ]);
        const r = fxqLib.buildLiveRate(usd, wal, a);        // 纯函数，含自洽性检查
        if (r.ok) return r;
    }
    return null;
}
```

**`fxqFetchPriceOverview`**（新增；现有 `fxqFetchSteamUsd` 只取 `lowest_price`，要扩成取两个口径）：

```js
// 返回 { lowest, median, volume }；各字段可能为 0（表示该口径缺失）
async function fxqFetchPriceOverview(appid, name, currency) {
    const url = 'https://steamcommunity.com/market/priceoverview/'
        + '?appid=' + appid + '&currency=' + currency
        + '&market_hash_name=' + encodeURIComponent(name);
    const j = await gmFetchJson(url, 15000);
    if (!j || j.success === false) throw new Error('priceoverview 响应异常');
    return {
        lowest: fxqParseUsd(j.lowest_price),
        median: fxqParseUsd(j.median_price),
        volume: parseInt(String(j.volume || '0').replace(/[^\d]/g, ''), 10) || 0,
    };
}
```

> ⚠️ `fxqParseUsd`（L17556）用的是 `/(\d[\d,]*(?:\.\d+)?)/` + 去逗号 —— **这个是对的**，
> 不要照抄参考脚本的 `/[\d.,]+/`（那会踩 1000× bug）。
> `j.volume` 在两个币种下**相同**（实测 USD/CNY 均为 61,075），所以 volume 只需取一次。

**纯函数 `buildLiveRate` 的判定**（放进 `shared/fxq.lib.js`，可单测）：

```
ok = priceUsd.lowest > 0 && priceWal.lowest > 0
     && priceUsd.median > 0 && priceWal.median > 0
     && priceUsd.lowest >= minUsd
     && |rateLow − rateMed| / rateMed <= 0.0005      // 双读自洽
rate = (rateLow + rateMed) / 2
errPct = 0.005 / priceUsd.lowest * 100
```

### 5.2 篮子装载

改造 `fxqLoadBasket`（L18033）：

```
每只箱子：
  1. Steam 腿：拉 priceoverview?currency=1 → 同时取 lowest 与 median
  2. BUFF 腿：ratioFetchBuff(buffId, 'csgo') → 同时用 lowCny 与 avg3Cny
  3. 量化误差记入 row.errPct
  4. 篮子落盘时带 ttlMs
  5. hydrate 时校验 ttl → 过期则置灰提示「数据已过期，请重新拉取」
```

请求节流沿用现状：`SmeRateChannel('fxq-steam', { gapAfter: 700 })` + `chBuffRatio`。

### 5.3 节流与熔断

- Steam `priceoverview` 走 `fxq-steam` 通道（现状 700ms 间隔）
- **探针额外 2 个请求/次**（双币种）→ 探针与篮子**错峰**，探针优先
- 429 → 沿用现状「Steam 限流」note + `sleep(5000)`；连续 2 次 429 → 本轮放弃篮子
- BUFF 侧沿用 `ratioCircuitOpen('buff')` / `ratioItemInBackoff` / `ratioRecordFailure`

---

## 6. 计算层设计

### 6.1 箱净汇率（改造后）

```js
// 原来：net = (buffCny / steamUsdLowest) × (1 − fee)
// 改后：net = (buffAvg3Cny / steamUsdMedian) × (1 − fee)
```

| 环节 | 原 | 新 | 理由 |
|---|---|---|---|
| Steam 价 | `lowest_price` | `median_price` | 抗错价挂单（实测 Kilowatt 差 5%） |
| BUFF 价 | `lowCny` | `avg3Cny` | `ratioFetchBuff` 现成字段，前三档均值抗单笔异常 |
| 手续费 | 2.5% | 不变 | — |
| 离群阈值 | 8% | **max(3%, 本行误差 + 中位数误差)** | 收紧后能把量化噪声造成的偏离显出来（而不是藏在中位数里） |

> 离群阈值从 8% 降到 3% 的副作用：真实离群也会被剔掉 → 面板要**显示剔了几只**（现状已有 `有效样本` 统计卡，但没显示被剔原因分布）。

### 6.2 锚点分歧度

见 D3。面板新增一块「三个锚点」：

```
箱子净汇率   6.72 ±0.7%   （实证：8 只箱子中位数）
Steam 实测   6.7206       （2026-11-06 实测 · Operation Bravo Case）
即期牌价     6.6684       （2026-11-05 · ECB）
购汇成本     6.85         （手动，可空）

钱包摩擦   +0.78%   Steam 实测 vs 即期
```

### 6.3 卡报价评估

`fxqEvalCard` 传三个锚：

```js
const ev = TQ.evaluate(q, {
    spot: mem.spot,
    steam: mem.steamLive || mem.steam,   // 实测优先，AS 表兜底
    cost: costEntry,                      // 手动购汇成本，可为 null
});
```

卡片行新增一列「相对购汇成本」（`ev.cost.ratio`），现有列「相对 Steam 参考价」改为用 `steamLive`。

---

## 7. UI 层设计

### 7.1 面板结构（改动标注）

```
┌─ 汇率报价 ────────────────── 美金卡 · CS2 箱子 ─┐
│ [刷新汇率] [拉取箱子]  [💲 购汇成本 6.85]      │  ← 新增购汇成本行
│ ┌──────────┬──────────┬──────────┬──────────┐  │
│ │ 箱子净汇率│ Steam参考 │ 即期牌价 │ 有效样本 │  │  ← Steam参考改实测 + 带±
│ │ 6.72±0.7%│ 6.7206   │ 6.6684   │ 6/8      │  │
│ └──────────┴──────────┴──────────┴──────────┘  │
│ ⚠ 分歧：钱包摩擦 +0.78%                        │  ← 新增分歧块
│                                                   │
│ 箱子表：Steam最低 / Steam中位 / 24h量 / BUFF均价  │  ← 两列改稳健统计量
│        / 毛汇率 / 净汇率 / 精度 / 状态           │  ← 新增精度列
│ 美金卡表：… / 色带 / 相对箱子 / 相对Steam / 相对购汇成本 │  ← 新增一列
└───────────────────────────────────────────────────┘
```

### 7.2 常驻徽标（S5）

- 位置：右下角固定小胶囊，显示 `¥6.72 / $`（实测 Steam 汇率）+ 手动标记（`✎`）
- 拖动位置存 `sme_fxq_badge_pos`（沿用参考脚本的拖拽 + 锁定思路，但用插件自己的 `h()` + `GM_setValue`）
- 点击 → 打开 FXQ 面板
- 折叠态只显示 `6.72`，展开态显示 `Steam 6.7206 · 即期 6.6684`

### 7.3 就地换算（S5，优先级最低）

**难点**：新版 React 市场页**没有** `.market_listing_price`（实测 0 次），参考脚本的选择器方案不适用。

**改法**：
- 数据源：SSR `market_item_search.listings[20]` / `rgCompactSellOrders`
- 渲染：在 SSR 已渲染的报价节点旁注入 ` (≈¥12.34)`，用 `data-sme-fxq="1"` 标记自己的节点
- 观察器：`MutationObserver` 监听 listings 容器，`{childList: true, subtree: true}`，
  **回调里过滤掉 `addedNodes` 中带 `data-sme-fxq` 的节点** → 避免自激
  （参考脚本的 `subtree:false` 技巧是为旧版静态页设计的，React 页不适用）
- 频率：`fxqInline` 默认关；开启后用 3s 节流 + 变更去重

> **风险**：React 重渲染会清掉注入节点 → 需要 MutationObserver 补注入，可能抖动。
> 建议先做常驻徽标（S5a），就地换算（S5b）单独评估。

---

## 8. 迁移与兼容

| 项 | 处理 |
|---|---|
| 旧 `fxcore_*` 缓存键 | **不改键**，新插件直接复用老缓存（1h TTL 内有效） |
| 旧 `sme_fxq_basket_v1` 格式 | 加 `ttlMs` 字段；老缓存无该字段 → 视为已过期（`complete` 仍在但标灰） |
| 旧 FXQ 面板 | 首次打开时提示「面板已升级，箱子数据需重新拉取」 |
| `TopupQuote` / `CaseFx` 的公开 API | **不改**（`evaluate` 的 `tables.cost` 本来就支持） |
| `FxCore` 方向语义 | **不改**（`rates[CODE]` = 1 USD 换多少 CODE，冻结） |
| 三个下游插件 | 改 `fx-core.lib.js` 后必须重跑 `inline-sync` + `steam-personal-calendar` / `steam-price-converter` / `steam-wishlist-sidebar` 回归 |

---

## 9. 测试计划

### 9.1 新增/扩展用例

| 文件 | 内容 |
|---|---|
| `shared/test/fxq.test.js`（新） | `quantErrPct` / `synthUncertainty` / `pickSteamPrice` / `pickBuffPrice` / `selectAnchorItems` / `divergence` / `explainDivergence` / `signalOf` / `buildLiveRate` 双读自洽 |
| `shared/test/case-fx.test.js`（扩） | 篮子改稳健统计量 + 离群阈值 3% 后的行为 |
| `shared/test/fx-core.test.js`（扩） | 宽表合并（币种覆盖不退化）、表刷新后交叉汇率失效 |
| `steam-market-enhancer/test/test-fxq-static.js`（新） | 静态守卫（见 §9.2） |

### 9.2 静态守卫（必须接进 `test/run-all.js`）

```
① 禁止插件内直接出现 'api.augmentedsteam.com' 的取数调用
   （AS 只能经 FxCore 进入；防绕过实测汇率）
② 禁止出现 /parseFloat\([^)]*replace\(['"]?,['"]?/  这类千分位解析
   （参考脚本的 1000× bug 形态）
③ 禁止硬编码汇率常数（0.08 / 6.67 / 6.72 之类字面量）
④ 强制：显示 FXQ 净汇率的地方必须带不确定度标注
```

> **铁律**：守卫必须登记进 `test/run-all.js` 的 `TEST_FILES` / `GUARD_FILES` 数组，
> 否则 = 防护关闭（`run-all.js` 头部注释已经写过这个坑：v2.0.0 就因为漏跑测试踩过）。

### 9.3 契约测试（真实样本）

- 抓一次真实 `priceoverview` 响应存成 fixture（USD + CNY 两份）
- `buildLiveRate` 用真实 fixture 断言 `rate == 6.72056`（±1e-4）
- **必须有一条真页面回归**，不能只靠自造 fixture（fixture 会自证）

### 9.4 实机验证清单

- [ ] FXQ 面板：四个统计卡 + 分歧块 + 精度标注显示正确
- [ ] 手动汇率：填非法值 → 拒绝并提示，自动值不受影响
- [ ] 手动汇率：填合法值 → 色带与「相对购汇成本」列按手动值走
- [ ] 拉箱子：连续两次拉取结果一致（幂等）
- [ ] 篮子过期 → 置灰 + 提示
- [ ] Steam 实测失败 → 降级到 AS 表 + 标注「未实测」
- [ ] 探针与 AS 偏差 > 2% → 标红告警

---

## 10. 里程碑

| 阶段 | 内容 | 产出 | 依赖 |
|---|---|---|---|
| **M1** | 纯函数层 `shared/fxq.lib.js` + 单测 | 精度/统计量/分歧度可测 | — |
| **M2** | Steam 实测探针接入 + 面板改造 | 「Steam 参考」变成实测值 | M1 |
| **M3** | 篮子改稳健统计量 + 收紧离群阈值 + 精度标注 | 净汇率噪声从 ~5% 降到 ~1% | M1 |
| **M4** | 手动汇率接 `cost` 锚 + UI | 用户有自救手段 | M1 |
| **M5** | 分歧度块 + 结论化文案 | 面板从数字变结论 | M2+M3+M4 |
| **M6** | 旧汇率层收敛到 FxCore（含宽表合并） | 同页一个汇率 | **需三家插件回归** |
| **M7** | 常驻徽标 | — | M2 |
| **M8** | 就地换算 | — | M7，**单独评估 React 重渲染抖动** |
| **M9** | 静态守卫 + 契约测试 + 文档 | — | 全程 |

> **M2–M5 可独立交付**，每一档都单独提升面板可信度。M6 风险最高（动共享库），
> 建议单独立项、先跑三家回归。

---

## 11. 风险与护栏

| 风险 | 护栏 |
|---|---|
| **改 `fx-core.lib.js` 影响三个插件** | M6 单独立项；改前先 `git status` + 跑三家既有测试；改后 `inline-sync` 重新同步 |
| **币种覆盖退化**（frankfurter 只 30 币种） | 宽表合并；**加一条断言**：收敛后 `INR/KRW/BRL/THB` 等旧层支持的币种一个不少 |
| **Steam 改定价口径** | 探针 lowest/median 双读自洽 + 与 AS 交叉校验；偏差 > 2% 标红 |
| **priceoverview 限流** | 探针只 2~3 个请求、6h 缓存；与篮子错峰；429 尊重收工 |
| **React 页注入抖动** | M8 单独评估；默认关；`data-sme-fxq` 标记 + 节流 |
| **低精度被当成高精度** | D6 的不确定度标注是硬要求，不是可选美化 |
| **fixture 自证** | 必须留一条真实页面回归 |
| **手动值污染自动缓存** | 手动锚独立键（`sme_fxq_manual_v1`），**不写** `fxcore_*` |

---

## 附录 A · 实测复现脚本

```bash
# Steam 实测汇率（双币种比值）
for c in 1 23; do
  curl -s "https://steamcommunity.com/market/priceoverview/?appid=730&currency=$c&market_hash_name=Operation%20Bravo%20Case"
done
# → $76.01 / ¥510.83 → 6.72056

# AS 交叉表（Steam 参考腿的旧来源）
curl -s "https://api.augmentedsteam.com/rates/v1?to=CNY" | python3 -c "
import json,sys; d=json.load(sys.stdin); print('USD.CNY=',d['USD']['CNY'],'RUB.CNY=',d['RUB']['CNY'])"

# 即期（ECB）
curl -sL "https://api.frankfurter.app/latest?from=USD" | python3 -c "
import json,sys; d=json.load(sys.stdin); print(d['date'], d['rates']['CNY'])"
```

> 复现脚本只作数据来源留证；实现时不要把任何硬编码常量写进代码。

---

## 12. 实施状态（2026-11-06 落地后回填）

本节记录**设计 → 实施**之间发生的偏差，供后续接手的人对照。

### 12.1 已交付

| 里程碑 | 状态 | 落点 |
|---|---|---|
| M1 纯计算层 | ✅ | `shared/fxq.lib.js`（299 行）+ `shared/test/fxq.test.js`（14 例） |
| M2 实测探针 | ✅ | `fxqProbeSteamRate` / `FXQ_RATE_ANCHORS` / `sme_fxq_steamlive_v1`（6h TTL） |
| M3 稳健统计量 + 精度标注 | ✅ | `pickSteamPrice` / `pickBuffPrice`；`case-fx.lib.js` 的离群阈值改为不确定度感知 |
| M4 手动汇率 | ✅ | 接 `TopupQuote.evaluate` 的 `cost` 槽位；独立键 `sme_fxq_manual_v1` |
| M5 分歧度 | ✅ | `fxqDivergenceBlock` + `explainDivergence` + `signalOf` |
| M6 旧层收敛 | ✅ | `_exchangeCache` 整层删除；`fx-core.lib.js` 加**宽表模式（opt-in）** |
| M7 常驻徽标 | ✅ | `fxqEnsureBadge` + 设置项 `fxqBadge` |
| M9 静态守卫 | ✅ | `test/test-fxq-static.js`（5 条）+ 登记进 `run-all.js` |
| **M8 就地换算** | ❌ **未做** | 新版 React 页没有 `.market_listing_price`，SSR 注入要处理重渲染抖动 → 单独评估 |

### 12.2 实施中修正的设计偏差

| 设计文档原写法 | 实际实现 | 原因 |
|---|---|---|
| `buildLiveRate` 返回 6.72004 | 取 lowest/median 两读数的**均值** = **6.720234** | 设计稿把均值算错了（`(6.72056+6.71990)/2 = 6.72023`） |
| `divergence` 分母未写明 | 实现为 `\|a−b\|/max(a,b)` → 6.72056 vs 6.66840 = **0.7761%** | 文中「0.782%」是除以**较小**那个数算的，两者都是「约 0.78%」，但实现口径要冻结 |
| 离群阈值「收紧到 3%」 | `tol = max(3%, (本行误差 + 中位数误差)/100)` | 纯 3% 会把量化噪声当离群剔掉；纯 8% 又抓不到真实偏离。阈值必须跟着精度走 |
| `classifyBasket` | 实际是 `selectAnchorItems` | 设计稿里的函数名没落到实现 |
| 探针测「钱包币种」 | 实际固定测 **USD→CNY** | 面板整段是人民币口径（BUFF 价、卡报价都是 CNY），测 USD→CNY 才能和另外两个锚可比 |
| 拣价逻辑放 `case-fx.lib.js` | 拣价在 `fxq.lib.js`，`case-fx.lib.js` 只做篮子统计 | 两个独立库不做依赖，避免「两处口径逻辑漂移」；picker 与 statistics 分离 |

### 12.3 实施中发现并修掉的库级 bug

- `fxq.lib.js` 的 `num(null)` 原本返回 `0`（`Number(null) === 0`）→
  `synthUncertainty([null])` 会报成「0% 误差」、`signalOf(delta, null, ref)` 会把
  「不知道不确定度」当成「零误差 → 有差就是真信号」。改为 `null/undefined/'' → NaN`，
  并补了单测钉住（unknown≠0 纪律在数值层的落地）。
- `fx-core.lib.js` 的 `load()` 没有单飞 → 多个页面同时要汇率会打出一串重复请求。已加 in-flight 复用。

### 12.4 新增工程设施

`scripts-tools/sync-inline-libs.js` —— 把 `shared/` 的 canonical 库重新内联进各 userscript
（`--check` 只校验不写入）。以前改完库要手工拼接，迟早漏；现在「改库 → 重新内联 → 跑守卫」是一条命令。
