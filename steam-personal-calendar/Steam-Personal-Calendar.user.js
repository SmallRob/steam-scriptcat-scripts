// ==UserScript==
// @name         Steam 个人日历折扣分析
// @name:en      Steam Personal Calendar Discount Analysis Tool
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      1.17.0
// @description  Steam 个人日历只给外币标价，不告诉你值不值、该不该等。「日历换算」把全页标价换成本币，并补上跨区最低价、试玩版与抢先体验预警、同月扎堆、愿望单预算和折扣雷达；折扣雷达可按折扣力度筛选，促销游戏一键加购或写入「购物车增强」的暂存箱；「月历」页签按全站口径画出每天的发售数与预售数，点一天看清单，你的游戏绿点置顶，放大后只留月历。汇率走 Steam 参考价与即期牌价双锚点，陈旧数据自动弃用，取不到就保持原货币，绝不改错标价。
// @description:en  Steam's Personal Calendar only shows prices in foreign currencies. Calendar Convert turns every price on the page into your currency and adds cross-region lows, demo and early-access warnings, crowded-month alerts, a wishlist budget and a discount radar. The radar filters by discount depth and sends sale games straight to the cart or to the Steam Cart Enhanced shelf. The Month tab builds a store-wide calendar of daily releases and upcoming games; pick a day to see its list, your own games pinned, with a focused fullscreen view. Rates use dual anchors, stale quotes are rejected, and if nothing can be fetched the original price stays untouched.
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%238b5cf6%22%2F%3E%3Cstop%20offset%3D%220.55%22%20stop-color%3D%22%233b82f6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2306b6d4%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22url(%23g)%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%2216%22%20width%3D%2232%22%20height%3D%2234%22%20rx%3D%226%22%20fill%3D%22%23ffffff%22%2F%3E%3Cpath%20d%3D%22M11%2022h32v4H11z%22%20fill%3D%22%231e1b4b%22%2F%3E%3Cpath%20d%3D%22M11%2022a6%206%200%200%201%206-6h20a6%206%200%200%201%206%206v4H11z%22%20fill%3D%22%231e1b4b%22%2F%3E%3Crect%20x%3D%2219%22%20y%3D%2211%22%20width%3D%223.2%22%20height%3D%229%22%20rx%3D%221.6%22%20fill%3D%22%23ffffff%22%2F%3E%3Crect%20x%3D%2231%22%20y%3D%2211%22%20width%3D%223.2%22%20height%3D%229%22%20rx%3D%221.6%22%20fill%3D%22%23ffffff%22%2F%3E%3Ccircle%20cx%3D%2219%22%20cy%3D%2233%22%20r%3D%222.15%22%20fill%3D%22%238b5cf6%22%2F%3E%3Ccircle%20cx%3D%2227%22%20cy%3D%2233%22%20r%3D%222.15%22%20fill%3D%22%236366f1%22%2F%3E%3Ccircle%20cx%3D%2219%22%20cy%3D%2240%22%20r%3D%222.15%22%20fill%3D%22%233b82f6%22%2F%3E%3Ccircle%20cx%3D%2227%22%20cy%3D%2240%22%20r%3D%222.15%22%20fill%3D%22%2306b6d4%22%2F%3E%3Ccircle%20cx%3D%2219%22%20cy%3D%2247%22%20r%3D%222.15%22%20fill%3D%22%2322d3ee%22%2F%3E%3Ccircle%20cx%3D%2247%22%20cy%3D%2246%22%20r%3D%2213%22%20fill%3D%22%23d97706%22%2F%3E%3Ccircle%20cx%3D%2247%22%20cy%3D%2246%22%20r%3D%2211.2%22%20fill%3D%22%23fbbf24%22%2F%3E%3Cpath%20d%3D%22M41.2%2040.6%20L47%2046.2%20L52.8%2040.6%20M47%2045.4%20V53.4%20M42.4%2048.4%20H51.6%20M42.4%2051.3%20H51.6%22%20fill%3D%22none%22%20stroke%3D%22%23ffffff%22%20stroke-width%3D%222.15%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E
// @match        https://store.steampowered.com/personalcalendar
// @match        https://store.steampowered.com/personalcalendar/
// @match        https://store.steampowered.com/personalcalendar/*
// @include      /^https:\/\/store\.steampowered\.com\/personalcalendar([/?#].*)?$/
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_setClipboard
// @grant        GM_notification
// @grant        unsafeWindow
// @require      https://cdn.jsdelivr.net/gh/SmallRob/steam-namespace@main/libs/sglv-plugin-host.lib.js
// @require      https://scriptcat.org/lib/7516/1.2.0/SGLV%20App%20Detail%20Library.js
// @connect      open.er-api.com
// @connect      api.frankfurter.app
// @connect      api.frankfurter.dev
// @connect      store.steampowered.com
// @connect      api.augmentedsteam.com
// @connect      cdn.jsdelivr.net
// @connect      api.isthereanydeal.com
// @connect      api.steampowered.com
// @run-at       document-idle
// @license      MIT
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    if (typeof window !== 'undefined' && window.top && window.top !== window.self) return;

    try {
        var __PH = (typeof unsafeWindow !== 'undefined' && unsafeWindow.__PLUGIN_HOST__)
            || (typeof window !== 'undefined' && window.__PLUGIN_HOST__);
        if (__PH && typeof __PH.registerPlugin === 'function') {
            __PH.registerPlugin({ id: 'spc', name: 'Steam 个人日历增强', family: 'calendar' });
        }
    } catch (e) { /* 注册失败不影响日历本身 */ }

    /* ===== INLINE-BEGIN: shared/fx-core.lib.js ===== */
/*
 * fx-core.lib.js —— 双锚点汇率引擎（Steam 充值报价参考的取数地基）
 * ===========================================================================
 *  canonical 位置：shared/fx-core.lib.js（本仓库）
 *  消费方式：① Node/测试：require('./fx-core.lib.js')
 *           ② 油猴脚本：原样内联（见 steam-price-converter 的 inline 标记块）
 *
 * 为什么不是「一个接口一张表」：
 *   充值报价评估需要两个口径分开的锚点 ——
 *     steam：Steam 参考结算价（AugmentedSteam 交叉表，跟随 Steam 建议汇率）
 *     spot ：即期市场中间价（Frankfurter=ECB → jsDelivr currency-api → er-api）
 *   两个锚点各自独立取数、独立缓存、独立标注来源与日期；一个挂了不污染另一个。
 *
 * 血的教训（2026-11-05 实测）：
 *   open.er-api.com 免费档会返回 result:"success" + HTTP 200，但 time_last_update
 *   停在 2022-05-09。只看「有没有 rates 字段」就会把 4 年前的牌价当实时汇率。
 *   → 所有源必须做 payload 级新鲜度校验，陈旧即弃并记录 stale 来源。
 *
 * 表的形状（冻结语义，方向不许含糊）：
 *   USD 枢纽表 rates：rates[CODE] = 「1 USD 能换多少 CODE」，rates.USD === 1。
 *   CODE→CNY 的单价 = rates.CNY / rates.CODE（convert 内部走 USD 枢纽）。
 *
 * 缓存键：
 *   fxcore_spot_v1 / fxcore_steam_v1  带 1h TTL 的锚点缓存
 *   fxcore_snap_v1                    无 TTL 快照 {spot,steam,ts}，接口全挂时兜底
 *   只读救援键（不写）：swe_fx_cache / swe_fx_snap_v1 / spc_fx_snap_v1 / spc_fx_v1
 *   —— 与愿望单侧边栏、个人日历两个插件的既有 FX 链互救，快照时间如实保留。
 *
 * 宽表模式（2026-11-06 新增，opt-in，默认关）：
 *   create({ wideTable: true }) → spot 锚把多个源按优先级**逐币种合并**，
 *   而不是「取第一个成功的源」。原因：ECB(frankfurter) 只有 ~30 个币种，
 *   **RUB/TRY/UAH/VND/PHP/NOK/SEK/PLN 全都没有**（ECB 2022 年后不公布卢布），
 *   只取第一个成功的源 → 这些币种一个都拿不到。
 *   合并后 rateDate 取各源里最旧的那个（保守），source 标记 merged:<源列表>。
 *   默认关 → 其余三个插件（个人日历 / 价格换算 / 市场增强的老调用方）行为完全不变。
 * ===========================================================================
 */
(function () {
    'use strict';

    var BASE = 'USD';
    var TTL_MS = 60 * 60 * 1000;          // 锚点缓存 1 小时
    var REQ_TIMEOUT = 6000;               // 单请求超时
    var ANCHOR_BUDGET = 7000;             // 单锚点所有源合计预算
    var SPOT_MAX_AGE_MS = 5 * 24 * 3600 * 1000; // 即期牌价最多容忍 5 天（ECB 周末/长假不更新）
    var ERAPI_MAX_AGE_MS = 72 * 3600 * 1000;

    var K_SPOT = 'fxcore_spot_v1';
    var K_STEAM = 'fxcore_steam_v1';
    var K_SNAP = 'fxcore_snap_v1';
    // 他脚本的缓存/快照：只读，用于接口全挂时的最后一层救援
    var RESCUE_KEYS = ['swe_fx_cache', 'swe_fx_snap_v1', 'spc_fx_snap_v1', 'spc_fx_v1'];

    function isValidTable(rates) {
        return !!rates && typeof rates === 'object' && Number(rates[BASE]) > 0;
    }

    /**
     * 交叉表 {USD:{CNY:6.67}, INR:{CNY:0.070}, ...}（语义：1 单位 X = ? CNY）
     * 折成 USD 枢纽表。真实返回里没有查询币种自己，必须补 rates[quote]。
     * 缺 USD 基准 → null（不硬凑一张比例错的表）。
     */
    function ratesFromCross(data, quoteId) {
        if (!data || typeof data !== 'object') return null;
        var quote = quoteId || 'CNY';
        var baseRow = data[BASE];
        var usdToQuote = baseRow ? Number(baseRow[quote]) : 0;
        if (!usdToQuote || usdToQuote <= 0) return null;
        var out = {};
        Object.keys(data).forEach(function (id) {
            var row = data[id];
            var perQuote = row ? Number(row[quote]) : 0;
            if (!perQuote || perQuote <= 0) return;
            out[id] = usdToQuote / perQuote;
        });
        if (!out[quote]) out[quote] = usdToQuote;
        return Object.keys(out).length ? out : null;
    }

    /** 'YYYY-MM-DD'（UTC）→ ms；非法返回 0 */
    function dateOnlyToMs(s) {
        if (typeof s !== 'string') return 0;
        var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return 0;
        return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    }

    function ageOk(dateMs, maxAgeMs, now) {
        return dateMs > 0 && (now - dateMs) <= maxAgeMs && dateMs <= now + 24 * 3600 * 1000;
    }

    /** 小写键表 → 大写键表（currency-api 的 usd 对象键是小写） */
    function lowerTableToUpper(lower) {
        var out = {};
        Object.keys(lower).forEach(function (k) {
            var v = Number(lower[k]);
            if (Number.isFinite(v) && v > 0) out[k.toUpperCase()] = v;
        });
        out[BASE] = 1;
        return out;
    }

    // ---- 源定义：parse(data, ctx) 返回 {rates, dateMs} | {stale:true, dateMs} | null ----
    var STEAM_SOURCES = [
        {
            id: 'augmented',
            label: 'api.augmentedsteam.com',
            url: 'https://api.augmentedsteam.com/rates/v1?to=CNY',
            parse: function (data) {
                var rates = ratesFromCross(data, 'CNY');
                if (!rates) return null;
                // AS 交叉表不带日期，dateMs 留空（UI 上显示「接口未提供日期」）
                return { rates: rates, dateMs: 0 };
            },
        },
    ];

    var SPOT_SOURCES = [
        {
            id: 'frankfurter',
            label: 'frankfurter.dev (ECB)',
            // 2026-11-06 实测：api.frankfurter.app 已 301 迁移到 api.frankfurter.dev/v1/latest
            // （路径也多了一层 /v1）。直接用新域名，不再靠重定向活着。
            url: 'https://api.frankfurter.dev/v1/latest?from=USD',
            parse: function (data, ctx) {
                var r = data && data.rates;
                if (!r) return null;
                var rates = Object.assign({}, r);
                rates[BASE] = 1;
                if (!isValidTable(rates)) return null;
                var d = dateOnlyToMs(data.date);
                if (!ageOk(d, SPOT_MAX_AGE_MS, ctx.now)) {
                    return d > 0 ? { stale: true, dateMs: d } : null;
                }
                return { rates: rates, dateMs: d };
            },
        },
        {
            id: 'frankfurter-legacy',
            label: 'frankfurter.app (ECB, 旧域名)',
            url: 'https://api.frankfurter.app/latest?from=USD',
            parse: function (data, ctx) {
                var r = data && data.rates;
                if (!r) return null;
                var rates = Object.assign({}, r);
                rates[BASE] = 1;
                if (!isValidTable(rates)) return null;
                var d = dateOnlyToMs(data.date);
                if (!ageOk(d, SPOT_MAX_AGE_MS, ctx.now)) {
                    return d > 0 ? { stale: true, dateMs: d } : null;
                }
                return { rates: rates, dateMs: d };
            },
        },
        {
            id: 'jsdelivr',
            label: 'cdn.jsdelivr.net currency-api',
            url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
            parse: function (data, ctx) {
                var u = data && data.usd;
                if (!u) return null;
                var d = dateOnlyToMs(data.date);
                if (!ageOk(d, SPOT_MAX_AGE_MS, ctx.now)) {
                    return d > 0 ? { stale: true, dateMs: d } : null;
                }
                var rates = lowerTableToUpper(u);
                return isValidTable(rates) ? { rates: rates, dateMs: d } : null;
            },
        },
        {
            id: 'erapi',
            label: 'open.er-api.com',
            url: 'https://open.er-api.com/v6/latest/USD',
            parse: function (data, ctx) {
                var rates = data && data.rates;
                if (!rates) return null;
                var d = Number(data.time_last_update_unix) * 1000;
                // 免费档实测会返回 2022 年的陈旧数据却自称 success —— 这里是专门的闸门
                if (!ageOk(d, ERAPI_MAX_AGE_MS, ctx.now)) {
                    return d > 0 ? { stale: true, dateMs: d } : null;
                }
                return isValidTable(rates) ? { rates: rates, dateMs: d } : null;
            },
        },
    ];

    function defaultDeps() {
        return {
            now: function () { return Date.now(); },
            gmGet: function (k, d) {
                try { return (typeof GM_getValue === 'function') ? GM_getValue(k, d) : d; }
                catch (e) { return d; }
            },
            gmSet: function (k, v) {
                try { if (typeof GM_setValue === 'function') GM_setValue(k, v); } catch (e) { /* ignore */ }
            },
            fetchJson: function (url, opts) {
                return new Promise(function (resolve, reject) {
                    if (typeof GM_xmlhttpRequest !== 'function') { reject(new Error('no GM_xmlhttpRequest')); return; }
                    GM_xmlhttpRequest({
                        method: 'GET', url: url, timeout: (opts && opts.timeout) || REQ_TIMEOUT,
                        onload: function (res) {
                            if (res.status >= 200 && res.status < 300) {
                                try { resolve(JSON.parse(res.responseText)); }
                                catch (e) { reject(new Error('bad json: ' + url)); }
                            } else reject(new Error('http ' + res.status));
                        },
                        onerror: function () { reject(new Error('network error: ' + url)); },
                        ontimeout: function () { reject(new Error('timeout: ' + url)); },
                    });
                });
            },
            log: function () {},
            // 宽表模式（默认关）：spot 锚把多个源按优先级逐币种合并，
            // 用来补上 ECB 不公布的币种（RUB/TRY/UAH/VND/PHP/NOK/SEK/PLN…）。
            // 开了它一次刷新会打多个源，且 rateDate 取各源里最旧的那个。
            wideTable: false,
        };
    }

    // ---- 无状态纯函数（实例与顶层 API 共用，方向语义冻结，见文件头） ----

    /** amount 单位 fromCur → toCur，USD 枢纽：from→USD→to；缺项返回 null */
    function convert(amount, fromCur, toCur, rates) {
        var v = Number(amount);
        if (!Number.isFinite(v)) return null;
        if (!fromCur || !toCur || fromCur === toCur) return v;
        if (!isValidTable(rates)) return null;
        var fr = Number(rates[fromCur]);
        var tr = Number(rates[toCur]);
        if (!(fr > 0) || !(tr > 0)) return null;
        return (v / fr) * tr;
    }

    /**
     * 手动汇率覆盖（购汇成本锚点用），不修改原表。
     * per='usd'：value = 「1 USD = value 个 currency」
     * per='cur'：value = 「1 currency = value USD」
     * 非法值 → {ok:false}，调用方必须回退，绝不拿错的数去算报价。
     */
    function applyManualRate(rates, manual) {
        if (!isValidTable(rates)) return { ok: false, reason: 'noTable' };
        if (!manual) return { ok: false, reason: 'noManual' };
        var currency = manual.currency;
        var value = Number(manual.value);
        if (!currency || !Number.isFinite(value) || value <= 0) return { ok: false, reason: 'badValue' };
        var next = Object.assign({}, rates);
        next[currency] = manual.per === 'cur' ? 1 / value : value;
        return { ok: true, rates: next };
    }

    /** 1 单位 code 合多少 CNY（方向冻结：CNY per unit）；CNY/RMB→1；缺项 null */
    function cnyPerUnit(code, rates) {
        if (!code) return null;
        code = String(code).toUpperCase();
        if (code === 'CNY' || code === 'RMB') return 1;
        if (!isValidTable(rates)) return null;
        var cny = Number(rates.CNY);
        var v = Number(rates[code]);
        if (!(cny > 0) || !(v > 0)) return null;
        return cny / v;
    }

    function create(injected) {
        var deps = Object.assign(defaultDeps(), injected || {});
        var wideTable = !!deps.wideTable;
        // mem：{ spot:entry|null, steam:entry|null, ts, warnings:[] }
        // entry = { rates, source, label, rateDate, ts, stale? }
        var mem = { spot: null, steam: null, ts: 0, warnings: [] };
        var inflight = null;   // 单飞的 in-flight Promise

        function readCache(key) {
            try {
                var c = deps.gmGet(key, null);
                if (c && isValidTable(c.rates) && c.ts && (deps.now() - c.ts) < TTL_MS) return c;
            } catch (e) { /* ignore */ }
            return null;
        }

        function writeCache(key, entry) {
            try { deps.gmSet(key, { rates: entry.rates, ts: entry.ts, source: entry.source, rateDate: entry.rateDate || 0 }); }
            catch (e) { /* ignore */ }
        }

        function readSnapshotBuckets() {
            var out = { spot: null, steam: null };
            try {
                var snap = deps.gmGet(K_SNAP, null);
                if (snap) {
                    if (snap.spot && isValidTable(snap.spot.rates)) out.spot = snap.spot;
                    if (snap.steam && isValidTable(snap.steam.rates)) out.steam = snap.steam;
                }
            } catch (e) { /* ignore */ }
            return out;
        }

        function writeSnapshot(spotEntry, steamEntry) {
            var cur = { spot: null, steam: null, ts: deps.now() };
            try {
                var old = deps.gmGet(K_SNAP, null);
                if (old) cur = old;
            } catch (e) { /* ignore */ }
            if (spotEntry) cur.spot = spotEntry;
            if (steamEntry) cur.steam = steamEntry;
            cur.ts = deps.now();
            try { deps.gmSet(K_SNAP, cur); } catch (e) { /* ignore */ }
        }

        /** 救援：他脚本的通用 USD 表快照（来源无法区分锚点，标记 snapshot） */
        function genericRescue(anchorId) {
            for (var i = 0; i < RESCUE_KEYS.length; i++) {
                try {
                    var c = deps.gmGet(RESCUE_KEYS[i], null);
                    if (c && isValidTable(c.rates)) {
                        return {
                            rates: c.rates, source: 'snapshot:' + RESCUE_KEYS[i],
                            label: RESCUE_KEYS[i], rateDate: c.rateDate || 0, ts: c.ts || deps.now(),
                            rescued: true, anchor: anchorId,
                        };
                    }
                } catch (e) { /* next */ }
            }
            return null;
        }

        function fetchAnchor(anchorId, sources) {
            var warnings = [];
            var deadline = deps.now() + ANCHOR_BUDGET;
            function next(i) {
                if (i >= sources.length) return Promise.resolve(null);
                var src = sources[i];
                var left = deadline - deps.now();
                if (left <= 0) return Promise.resolve(null);
                return deps.fetchJson(src.url, { timeout: Math.min(REQ_TIMEOUT, left) })
                    .then(function (data) {
                        var parsed;
                        try { parsed = src.parse(data, { now: deps.now() }); }
                        catch (e) { parsed = null; }
                        if (parsed && parsed.stale) {
                            warnings.push({ anchor: anchorId, source: src.id, reason: 'stale', dateMs: parsed.dateMs });
                            return next(i + 1);
                        }
                        if (parsed && parsed.rates) {
                            return {
                                rates: parsed.rates, source: src.id, label: src.label,
                                rateDate: parsed.dateMs || 0, ts: deps.now(),
                            };
                        }
                        return next(i + 1);
                    })
                    .catch(function () { return next(i + 1); });
            }
            return next(0).then(function (entry) {
                return { entry: entry, warnings: warnings };
            });
        }

        /**
         * 宽表模式（opt-in，默认关）：不取「第一个成功的源」，而是把**所有**源按优先级
         * 逐币种合并 —— 先到的源优先，后来���源只补前面缺的币种。
         *
         * 为什么需要：ECB(frankfurter) 只有 ~30 个币种，**RUB/TRY/UAH/VND/PHP/NOK/SEK/PLN
         * 全都没有**（ECB 2022 年后不公布卢布）；而 currency-api 有 339 个、er-api 有 166 个。
         * 只取第一个成功的源 → 这些币种全部拿不到汇率。
         *
         * 语义变化（只影响开了 wideTable 的调用方）：
         *   · 一次刷新会打多个源（受 ANCHOR_BUDGET 约束，打不完就只用已到的那些）
         *   · rateDate 取各源里**最旧**的那个（保守：合并表里最不鲜的那个币种决定新鲜度）
         *   · source 标记为 merged:<源1>+<源2>，UI 上要如实显示是宽表
         */
        function fetchAnchorMerged(anchorId, sources) {
            var warnings = [];
            var deadline = deps.now() + ANCHOR_BUDGET;
            var merged = null;
            var primary = null;
            var usedSources = [];
            var oldestDate = 0;
            var seenDate = false;

            function step(i) {
                if (i >= sources.length) return Promise.resolve(null);
                var src = sources[i];
                var left = deadline - deps.now();
                if (left <= 0) return Promise.resolve(null);
                return deps.fetchJson(src.url, { timeout: Math.min(REQ_TIMEOUT, left) })
                    .then(function (data) {
                        var parsed;
                        try { parsed = src.parse(data, { now: deps.now() }); }
                        catch (e) { parsed = null; }
                        if (parsed && parsed.stale) {
                            warnings.push({ anchor: anchorId, source: src.id, reason: 'stale', dateMs: parsed.dateMs });
                            return step(i + 1);
                        }
                        if (parsed && parsed.rates) {
                            if (!merged) { merged = {}; primary = src; }
                            var codes = Object.keys(parsed.rates);
                            for (var k = 0; k < codes.length; k++) {
                                if (merged[codes[k]] === undefined) merged[codes[k]] = parsed.rates[codes[k]];
                            }
                            usedSources.push(src.id);
                            var d = parsed.dateMs || 0;
                            if (!seenDate || d < oldestDate) { oldestDate = d; seenDate = true; }
                        }
                        return step(i + 1);
                    })
                    .catch(function () { return step(i + 1); });
            }

            return step(0).then(function () {
                if (!merged || !Object.keys(merged).length) return { entry: null, warnings: warnings };
                return {
                    entry: {
                        rates: merged,
                        source: 'merged:' + usedSources.join('+'),
                        label: (primary ? primary.label : 'merged') + ' + 宽表',
                        rateDate: oldestDate,
                        ts: deps.now(),
                        merged: true,
                        mergedSources: usedSources.slice(),
                    },
                    warnings: warnings,
                };
            });
        }

        /**
         * 取双锚点汇率。force=true 无视 TTL 强刷（F3）。
         * 返回 { spot, steam, ts, warnings }；任一锚点可能为 null（unknown≠0，绝不伪造）。
         */
        function load(force) {
            var now = deps.now();
            if (!force && mem.ts && (now - mem.ts) < TTL_MS && (mem.spot || mem.steam)) {
                return Promise.resolve(mem);
            }
            // 单飞：并发调用共享同一次刷新（多个页面同时要汇率时不会打出一串重复请求）
            if (!inflight) {
                inflight = doLoad(force).then(function (r) { inflight = null; return r; },
                    function (e) { inflight = null; throw e; });
            }
            return inflight;
        }

        function doLoad(force) {
            var now = deps.now();
            var warnings = [];
            var startSpot = null;
            var startSteam = null;
            if (!force) {
                var cs = readCache(K_SPOT);
                var ce = readCache(K_STEAM);
                if (cs) startSpot = cacheToEntry(cs, K_SPOT);
                if (ce) startSteam = cacheToEntry(ce, K_STEAM);
            }
            if (!force && startSpot && startSteam) {
                mem = { spot: startSpot, steam: startSteam, ts: now, warnings: [] };
                return Promise.resolve(mem);
            }

            return Promise.all([
                startSpot ? Promise.resolve({ entry: startSpot, warnings: [] })
                    : (wideTable ? fetchAnchorMerged('spot', SPOT_SOURCES) : fetchAnchor('spot', SPOT_SOURCES)),
                startSteam ? Promise.resolve({ entry: startSteam, warnings: [] }) : fetchAnchor('steam', STEAM_SOURCES),
            ]).then(function (results) {
                var spot = results[0].entry;
                var steam = results[1].entry;
                warnings = warnings.concat(results[0].warnings, results[1].warnings);

                // 网络成功 → 写锚点缓存 + 合并写快照
                if (spot) writeCache(K_SPOT, spot);
                if (steam) writeCache(K_STEAM, steam);
                if (spot || steam) writeSnapshot(spot, steam);

                // 网络全挂的锚点：先找自己的无 TTL 快照，再找他脚本快照救援
                var buckets = readSnapshotBuckets();
                if (!spot) spot = buckets.spot || genericRescue('spot');
                if (!steam) steam = buckets.steam || genericRescue('steam');

                if (spot && spot.rescued) warnings.push({ anchor: 'spot', source: spot.source, reason: 'rescue' });
                if (steam && steam.rescued) warnings.push({ anchor: 'steam', source: steam.source, reason: 'rescue' });
                if (!spot) warnings.push({ anchor: 'spot', reason: 'unavailable' });
                if (!steam) warnings.push({ anchor: 'steam', reason: 'unavailable' });

                mem = { spot: spot, steam: steam, ts: now, warnings: warnings };
                return mem;
            });
        }

        function cacheToEntry(c, key) {
            return {
                rates: c.rates, source: c.source || 'cache', label: c.source || key,
                rateDate: c.rateDate || 0, ts: c.ts, cached: true,
            };
        }

        return {
            BASE: BASE,
            load: load,
            convert: convert,
            applyManualRate: applyManualRate,
            cnyPerUnit: cnyPerUnit,
            ratesFromCross: ratesFromCross,
            isValidTable: isValidTable,
            wideTable: wideTable,
            getMem: function () { return mem; },
            /** 同步取汇率（只读内存里的 spot 锚，不发请求）；取不到返回 null（unknown≠0） */
            getRate: function (fromCur, toCur) {
                var m = mem.spot;
                if (!m || !m.rates) return null;
                var v = convert(1, fromCur, toCur, m.rates);
                return (v === null || !Number.isFinite(v)) ? null : v;
            },
            // 暴露给测试
            _internals: { dateOnlyToMs: dateOnlyToMs, ageOk: ageOk, lowerTableToUpper: lowerTableToUpper, TTL_MS: TTL_MS },
        };
    }

    var api = {
        BASE: BASE,
        create: create,
        ratesFromCross: ratesFromCross,
        isValidTable: isValidTable,
        convert: convert,
        applyManualRate: applyManualRate,
        cnyPerUnit: cnyPerUnit,
    };

    // UMD-lite：Node 测试走 require；油猴内联时挂 window 并由 var 声明直接可见
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.FxCore = api;
    if (typeof self !== 'undefined' && !self.FxCore) self.FxCore = api;
})();
    /* ===== INLINE-END: shared/fx-core.lib.js ===== */
    /* ===== INLINE-BEGIN: shared/deal-radar.lib.js ===== */
/*
 * deal-radar.lib.js —— 愿望单折扣雷达（纯函数库）
 * ===========================================================================
 *  canonical 位置：shared/deal-radar.lib.js（本仓库）
 *  消费方式：① Node/测试：require('./deal-radar.lib.js')
 *           ② 油猴脚本：原样内联（见 steam-personal-calendar 的 INLINE 标记块）
 *
 * 思想借鉴 AetherSwap 的「折扣雷达」：愿望单游戏按折扣力度 / 好评率动态排序。
 * 本库只做纯数据变换 —— 无网络、无 DOM、无 GM 存储；取数与 canvas 绘制在脚本侧。
 *
 * 数据形状（冻结语义，别改字段名）：
 *   card    = 日历卡片（collectCards 形状）：{ appId, name, section, flags.wishlist, release:{ts} }
 *   target  = { appId, name, releaseTs }                       ← pickWishlistTargets 输出
 *   deal    = { discountPct, priceFinal(分), ccy }             ← parseAppdetails 输出
 *             无价/未打折统一为 { discountPct: 0, priceFinal: null, ccy: '' }
 *   review  = { scoreDesc, totalReviews }                      ← parseAppreviews 输出
 *   row     = { appId, name, discountPct, priceFinal, ccy, scoreDesc, totalReviews, discounted }
 *                                                                ← buildRow 输出
 *   layout  = { title, dateText, rows[≤8], footer }            ← cardLayout 输出（canvas 文本数据）
 *
 * 已知边界（有意为之）：
 *   · appdetails 不支持批量（appids=1,2 → HTTP 400），所以一次只解析一个 appid 的响应，
 *     取 json 里第一个键（单 appid 请求的返回只有一个键）。
 *   · price 排序按 priceFinal 的原始数值（分）升序 —— ccy 不同时不可比
 *     （USD 9.99 与 ARS 999 没有可比性），仅同币种内有序；rates 参数仅预留，
 *     将来接入换算后也不改行形状。
 *   · scoreDesc 透传 Steam 英文原文（Overwhelmingly Positive…），双语映射放在
 *     脚本侧 i18n（cardLayout 的 opts.scoreDescText 钩子）。
 *   · 史低数据（ITAD）需要自备 API key，本期不做 —— 数据全部来自 Steam 官方接口。
 * ===========================================================================
 */
(function () {
    'use strict';

    var TARGET_LIMIT = 30;      // 目标上限：超出时保留 release 最近（发售日最早）的 30 款
    var TOP_N = 8;              // 分享卡片行数
    var DEFAULT_MAX_NAME = 24;  // 游戏名单行最大字符数（按码点），超出截断加省略号

    // 零小数位货币：appdetails 的 final 同样按「分」上报（JPY 147200 = ¥1472），
    // 展示时这些币种取整，其它币种保留两位小数。
    var ZERO_DEC = { JPY: 1, KRW: 1, VND: 1, IDR: 1, HUF: 1, KZT: 1, CLP: 1, COP: 1, PYG: 1 };
    // 常见币种符号；没映射到的币种用「CODE 12.34」写法兜底，绝不猜错符号
    var SYMBOLS = {
        CNY: '¥', USD: '$', EUR: '€', GBP: '£', JPY: '¥', KRW: '₩', TWD: 'NT$', HKD: 'HK$',
        BRL: 'R$', RUB: '₽', TRY: '₺', INR: '₹', VND: '₫', IDR: 'Rp', THB: '฿', MYR: 'RM',
        PHP: '₱', UAH: '₴', KZT: '₸', PLN: 'zł', CAD: 'CDN$', AUD: 'A$', SGD: 'S$', NZD: 'NZ$',
    };
    // 好评描述 → 权重：好评 > 多半好评 > 褒贬不一 > 差评 > 无评测（权重 0 垫底）
    var REVIEW_WEIGHT = {
        'Overwhelmingly Positive': 4, 'Very Positive': 4, 'Positive': 4,
        'Mostly Positive': 3,
        'Mixed': 2,
        'Mostly Negative': 1, 'Negative': 1, 'Very Negative': 1, 'Overwhelmingly Negative': 1,
    };

    function num(value) {
        if (value == null || value === '') return null; // Number(null) 是 0，先挡掉
        var n = Number(value);
        return Number.isFinite(n) ? n : null;
    }

    /** 按码点截断（中文/emoji 都按 1 个字算），超出加 … */
    function clampText(text, max) {
        var chars = Array.from(String(text));
        if (chars.length <= max) return chars.join('');
        return chars.slice(0, max).join('') + '…';
    }

    /** 千分位：1234567 → '1,234,567'（评测数用，中文场景同样适用） */
    function thousands(value) {
        var n = Math.round(num(value) || 0);
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    /**
     * 从日历卡片里挑折扣雷达目标：section==='upcoming' 且 flags.wishlist。
     * 同 appId 在多月重复出现只留一条、保留最早 release；超过 30 款时保留
     * 发售日最近（releaseTs 最小）的 30 款 —— 没读到日期的排最后，先被裁掉。
     */
    function pickWishlistTargets(cards) {
        var picked = {};
        (cards || []).forEach(function (card) {
            if (!card || card.section !== 'upcoming') return;
            if (!(card.flags && card.flags.wishlist)) return;
            var appId = String(card.appId || '');
            if (!appId) return;
            var ts = card.release && card.release.ts ? num(card.release.ts) : null;
            var prev = picked[appId];
            if (!prev) {
                picked[appId] = { appId: appId, name: card.name || appId, releaseTs: ts };
            } else {
                if (ts != null && (prev.releaseTs == null || ts < prev.releaseTs)) prev.releaseTs = ts;
                if (!prev.name) prev.name = card.name || appId;
            }
        });
        var out = Object.keys(picked).map(function (key) { return picked[key]; });
        if (out.length > TARGET_LIMIT) {
            out.sort(function (a, b) {
                var ta = a.releaseTs == null ? Infinity : a.releaseTs;
                var tb = b.releaseTs == null ? Infinity : b.releaseTs;
                return ta - tb;
            });
            out = out.slice(0, TARGET_LIMIT);
        }
        return out;
    }

    /**
     * 解析 /api/appdetails?appids={id}&filters=price_overview 的返回（单 appid）。
     * price_overview.final 是「分」（JPY 147200 = ¥1472），discount_percent 是整数百分比。
     * success=false 或无 price_overview（未打折/未上架/未开卖）→
     *   { discountPct: 0, priceFinal: null, ccy: '' }；json 非法 → null。
     */
    function parseAppdetails(json) {
        if (!json || typeof json !== 'object') return null;
        var keys = Object.keys(json);
        if (!keys.length) return null;
        var entry = json[keys[0]];
        var data = entry && entry.success ? entry.data : null;
        var price = data && data.price_overview ? data.price_overview : null;
        if (!price) return { discountPct: 0, priceFinal: null, ccy: '' };
        var final = num(price.final);
        if (final == null) return { discountPct: 0, priceFinal: null, ccy: String(price.currency || '') };
        var pct = Math.max(0, Math.round(num(price.discount_percent) || 0));
        return { discountPct: pct, priceFinal: Math.round(final), ccy: String(price.currency || '') };
    }

    /**
     * 解析 /appreviews/{appid}?json=1&num_per_page=0 的返回摘要。
     * → { scoreDesc, totalReviews }；非法返回 null。
     */
    function parseAppreviews(json) {
        if (!json || typeof json !== 'object') return null;
        var qs = json.query_summary;
        if (!qs || typeof qs !== 'object') return null;
        var total = num(qs.total_reviews);
        return {
            scoreDesc: String(qs.review_score_desc || ''),
            totalReviews: total == null || total < 0 ? 0 : total,
        };
    }

    /** target + deal + review 合并成一行；discountPct=0 或 priceFinal=null 记 discounted=false */
    function buildRow(target, deal, review) {
        target = target || {};
        deal = deal || { discountPct: 0, priceFinal: null, ccy: '' };
        review = review || { scoreDesc: '', totalReviews: 0 };
        var pct = Math.max(0, Math.round(num(deal.discountPct) || 0));
        var priceFinal = num(deal.priceFinal);
        return {
            appId: String(target.appId || ''),
            name: target.name || String(target.appId || ''),
            discountPct: pct,
            priceFinal: priceFinal == null ? null : Math.round(priceFinal),
            ccy: String(deal.ccy || ''),
            scoreDesc: String(review.scoreDesc || ''),
            totalReviews: Math.max(0, Math.round(num(review.totalReviews) || 0)),
            discounted: !!(pct > 0 && priceFinal != null),
        };
    }

    function rowWeight(row) {
        var w = REVIEW_WEIGHT[row && row.scoreDesc];
        return w == null ? 0 : w;
    }

    /**
     * 排序（返回新数组，不改原数组）：
     *   'discount'（默认）：折扣力度降序，未打折垫底、组内按名字排；
     *   'review'：先按「是否在折扣内」分组，组内按好评权重（好评>多半好评>褒贬不一>
     *             差评>无评测）降序，再按折扣力度、名字稳定下来；
     *   'price'：按 priceFinal（分）数值升序 —— 局限：ccy 不同时不可比，
     *             仅同币种内有序（rates 参数仅预留，接入换算前不读）。
     */
    function rankRows(rows, sortBy, rates) {
        void rates; // 仅预留：接入多币种换算后用于价格排序，当前不读
        var list = (rows || []).slice();
        var cmpName = function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); };
        if (sortBy === 'review') {
            list.sort(function (a, b) {
                var group = (b.discounted ? 1 : 0) - (a.discounted ? 1 : 0);
                if (group) return group;
                var w = rowWeight(b) - rowWeight(a);
                if (w) return w;
                var d = (b.discountPct || 0) - (a.discountPct || 0);
                if (d) return d;
                return cmpName(a, b);
            });
            return list;
        }
        if (sortBy === 'price') {
            list.sort(function (a, b) {
                var pa = a.priceFinal == null ? Infinity : a.priceFinal;
                var pb = b.priceFinal == null ? Infinity : b.priceFinal;
                if (pa !== pb) return pa - pb;
                return cmpName(a, b);
            });
            return list;
        }
        list.sort(function (a, b) {
            var ga = a.discounted ? 0 : 1;
            var gb = b.discounted ? 0 : 1;
            if (ga !== gb) return ga - gb;
            if (ga === 1) return cmpName(a, b); // 都未打折：按名字排
            var d = (b.discountPct || 0) - (a.discountPct || 0);
            if (d) return d;
            return cmpName(a, b);
        });
        return list;
    }

    /** 分 → 带符号金额文本：12345/CNY → '¥123.45'；147200/JPY → '¥1,472' */
    function formatAmount(priceFinal, ccy) {
        var cents = num(priceFinal);
        if (cents == null) return '—';
        var code = String(ccy || '');
        var digits = ZERO_DEC[code] ? 0 : 2;
        var body = (cents / 100).toLocaleString('en-US', {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
        });
        var symbol = SYMBOLS[code];
        if (symbol) return symbol + body;
        return code ? code + ' ' + body : body;
    }

    /**
     * 分享卡片布局数据（纯数据，不碰 canvas）：取前 8 行，格式化折扣徽章、
     * 现价、好评摘要文本，并截断超长游戏名。title/dateText/footer 由调用方传入；
     * opts.scoreDescText(desc) 是好评描述的本地化钩子（不传就透传英文原文），
     * opts.maxNameChars 覆盖默认的单行最大字符数。
     */
    function cardLayout(rows, opts) {
        var o = opts || {};
        var scoreText = typeof o.scoreDescText === 'function' ? o.scoreDescText : function (desc) { return desc; };
        var maxName = num(o.maxNameChars);
        var limit = maxName != null && maxName > 0 ? Math.floor(maxName) : DEFAULT_MAX_NAME;
        var out = {
            title: String(o.title || ''),
            dateText: String(o.dateText || ''),
            rows: [],
            footer: String(o.footer || ''),
        };
        (rows || []).slice(0, TOP_N).forEach(function (row) {
            var priced = row && row.priceFinal != null;
            out.rows.push({
                name: clampText(String((row && row.name) || ''), limit),
                discountText: row && row.discounted && row.discountPct > 0
                    ? '-' + Math.round(row.discountPct) + '%'
                    : '',
                priceText: priced ? formatAmount(row.priceFinal, row.ccy) : '—',
                scoreText: row && row.scoreDesc
                    ? scoreText(row.scoreDesc) + '(' + thousands(row.totalReviews) + ')'
                    : '—',
            });
        });
        return out;
    }

    var api = {
        TARGET_LIMIT: TARGET_LIMIT,
        TOP_N: TOP_N,
        pickWishlistTargets: pickWishlistTargets,
        parseAppdetails: parseAppdetails,
        parseAppreviews: parseAppreviews,
        buildRow: buildRow,
        rankRows: rankRows,
        cardLayout: cardLayout,
    };

    // UMD-lite：Node 测试走 require；油猴内联时挂 window 并由 var 声明直接可见
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.DealRadar = api;
    if (typeof self !== 'undefined' && !self.DealRadar) self.DealRadar = api;
})();
    /* ===== INLINE-END: shared/deal-radar.lib.js ===== */

    const VERSION = '1.17.0';
    const RELEASE_BRIDGE_KEY = '__saa_bridge_spc__';
    const SETTINGS_KEY = 'spc_settings_v1';
    // 标题栏图标用 SVG，不用字符。
    // 之前「重置位置」用的是 ⟲，跟刷新长得一模一样，点的人一堆 —— 现在：
    //   刷新 = 环形箭头（用户对刷新的默认预期）
    //   重置位置 = 指向右下角的箭头 + 角标（明显不是刷新，语义是"归位"）
    const ICON_REFRESH = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
        + '<path d="M13.2 7.1a5.3 5.3 0 1 0-.7 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
        + '<path d="M13.4 3.1v4.2H9.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const ICON_RESET = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
        + '<path d="M2.6 6.4V3.6a1 1 0 0 1 1-1h2.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M13.4 9.6v2.8a1 1 0 0 1-1 1H9.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M5.6 5.6 10.4 10.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
        + '<path d="M10.4 7.9v2.5H7.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    // 品牌图标：标题前面的日历标记。
    // 折叠成小胶囊以后，光靠「日历换算」四个字在 Steam 深色背景上根本认不出来，
    // 所以给它一个紫色渐变方块 + 柔光，折叠时再放大一圈并轻微呼吸。
    const ICON_CALENDAR = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
        + '<rect x="1.9" y="3" width="12.2" height="10.3" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/>'
        + '<path d="M1.9 6.2h12.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
        + '<path d="M5.2 1.9v2.3M10.8 1.9v2.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
        + '<rect x="5.1" y="8.4" width="1.4" height="1.4" rx="0.35" fill="currentColor"/>'
        + '<rect x="8.7" y="8.4" width="1.4" height="1.4" rx="0.35" fill="currentColor"/>'
        + '<rect x="5.1" y="11" width="1.4" height="1.4" rx="0.35" fill="currentColor"/>'
        + '<rect x="8.7" y="11" width="1.4" height="1.4" rx="0.35" fill="currentColor"/></svg>';
    // 旧汇率键：1.6.0 起汇率取数交给内联的 FxCore（它写自己的 fxcore_* 键），
    // 这两个键只作为「写给没升级的愿望单侧边栏」的互救快照继续写入。
    const FX_KEY = 'spc_fx_v1';
    const FX_SNAPSHOT_KEY = 'spc_fx_snap_v1';
    // 发售浏览器通知：去重记录 + 前瞻窗口
    const NOTIFY_KEY = 'spc_release_notify_v1';
    const NOTIFY_WINDOW_DAYS = 7;
    // 面板拖动后的位置
    const PANEL_POS_KEY = 'spc_panel_pos_v1';
    const DAY = 86400000;
    // 零小数位货币：标价里出现的点号全是千分位，剥掉就完事。
    // 判断错了会差 1000 倍（"Rp 92 999" 读成 92），所以按 Steam 实际写法逐个核过。
    const ZERO_DEC = new Set(['JPY', 'KRW', 'VND', 'IDR', 'HUF', 'KZT', 'CLP', 'COP', 'PYG']);

    // ── 跨区域比价（复用 SGLV App Detail Library 的多区报价）────────────────
    // 库里内置 9 个常见比价区，这里默认比 5 个，避免一次开面板就上百个请求。
    // 注意：Steam 已把土耳其 / 阿根廷改成美元结算（2026-10 实测 cc=tr / cc=ar
    // 都返回 USD），库里的币种校验会把它们整条丢掉 —— 所以默认列表里没有它们，
    // 面板上仍可手动勾选，只是多半白跑。
    const REGION_META = {
        CN: { name: '中国', flag: '🇨🇳', currency: 'CNY' },
        US: { name: '美国', flag: '🇺🇸', currency: 'USD' },
        TR: { name: '土耳其', flag: '🇹🇷', currency: 'TRY' },
        AR: { name: '阿根廷', flag: '🇦🇷', currency: 'ARS' },
        RU: { name: '俄罗斯', flag: '🇷🇺', currency: 'RUB' },
        IN: { name: '印度', flag: '🇮🇳', currency: 'INR' },
        BR: { name: '巴西', flag: '🇧🇷', currency: 'BRL' },
        UA: { name: '乌克兰', flag: '🇺🇦', currency: 'UAH' },
        KZ: { name: '哈萨克斯坦', flag: '🇰🇿', currency: 'KZT' },
    };
    const ITAD_BASE = 'https://api.isthereanydeal.com';
    const ITAD_SHOP_STEAM = 61;
    // 与愿望单侧边栏、sglv 同款内置 key：用户没自备 key 也能查 ITAD
    const ITAD_FALLBACK_KEY = '58eb2271a08c1cf60bd812d701d09d5c694f502e';
    const ITAD_KEY_STORE = 'spc_itad_key';
    const CROSS_KEY = 'spc_cross_v1';
    const REVIEW_KEY = 'spc_reviews_v1';
    const CROSS_TTL = 12 * 60 * 60 * 1000;
    const REVIEW_TTL = 12 * 60 * 60 * 1000;
    const CROSS_CONCURRENCY = 3;
    const REVIEW_CONCURRENCY = 4;
    // ── 风险信息（试玩版 / 抢先体验 / 正式发售日）──────────────────────────
    // appdetails 不能批量（appids=1,2 → HTTP 400），只能一 appid 一请求，
    // 所以风险扫描走手动触发 + 12 小时缓存，跟跨区比价一样不自动跑。
    const RISK_KEY = 'spc_risk_v1';
    const RISK_TTL = 12 * 60 * 60 * 1000;
    const RISK_CONCURRENCY = 5;
    // ── 折扣雷达（即将推出 × 愿望单的当前折扣快照）──────────────────────────
    // 价格走 api/appdetails?filters=price_overview（不支持批量，一 appid 一请求），
    // 口碑走 api/appreviews，两条请求都过 steamStoreChannel 限流 + Promise.allSettled，
    // 一边挂了另一边照样能出数。结果只存内存 Map（关页即失，不写 GM 缓存），
    // 失败款不进缓存，下次扫描自然重试。
    const DEAL_CONCURRENCY = 3;
    const CLUSTER_MIN = 3;      // 同月多少款算「扎堆」的硬下限
    const CLUSTER_FACTOR = 1.5; // 还要明显高于其它月份（≥ 平均的 1.5 倍）才算扎堆
    const EA_GAP_DAYS = 30;     // 日历日期比首次发行日晚多少天，才判为疑似抢先体验

    // 识别顺序：长符号在前，避免 $ 吃掉 HK$。¥ 在中文页当人民币，日文页当日元。
    // langs 只给「一个符号对应多个币」的条目用（kr = SEK/NOK/DKK），按页面语言消歧；
    // 拿不到语言就不认，宁可不换算也不猜错。
    const CURRENCIES = [
        { id: 'HKD', cc: 'HK', label: '港币', symbol: 'HK$', tokens: ['HK$'] },
        { id: 'TWD', cc: 'TW', label: '新台币', symbol: 'NT$', tokens: ['NT$'] },
        { id: 'ARS', cc: 'AR', label: '阿根廷比索', symbol: 'ARS$', tokens: ['ARS$'] },
        { id: 'CAD', cc: 'CA', label: '加元', symbol: 'CDN$', tokens: ['CDN$'] },
        { id: 'AUD', cc: 'AU', label: '澳元', symbol: 'A$', tokens: ['A$'] },
        { id: 'NZD', cc: 'NZ', label: '新西兰元', symbol: 'NZ$', tokens: ['NZ$'] },
        { id: 'SGD', cc: 'SG', label: '新加坡元', symbol: 'S$', tokens: ['S$'] },
        { id: 'BRL', cc: 'BR', label: '巴西雷亚尔', symbol: 'R$', tokens: ['R$'] },
        { id: 'MXN', cc: 'MX', label: '墨西哥比索', symbol: 'Mex$', tokens: ['Mex$'] },
        { id: 'INR', cc: 'IN', label: '印度卢比', symbol: '₹', tokens: ['₹'] },
        { id: 'KRW', cc: 'KR', label: '韩元', symbol: '₩', tokens: ['₩'] },
        { id: 'RUB', cc: 'RU', label: '俄罗斯卢布', symbol: '₽', tokens: ['₽', 'руб'] },
        { id: 'TRY', cc: 'TR', label: '土耳其里拉', symbol: '₺', tokens: ['₺', 'TL'] },
        { id: 'VND', cc: 'VN', label: '越南盾', symbol: '₫', tokens: ['₫'] },
        { id: 'IDR', cc: 'ID', label: '印尼盾', symbol: 'Rp', tokens: ['Rp'] },
        { id: 'PHP', cc: 'PH', label: '菲律宾比索', symbol: '₱', tokens: ['₱'] },
        { id: 'THB', cc: 'TH', label: '泰铢', symbol: '฿', tokens: ['฿'] },
        { id: 'MYR', cc: 'MY', label: '林吉特', symbol: 'RM', tokens: ['RM'] },
        { id: 'UAH', cc: 'UA', label: '格里夫纳', symbol: '₴', tokens: ['₴'] },
        { id: 'KZT', cc: 'KZ', label: '坚戈', symbol: '₸', tokens: ['₸'] },
        { id: 'PLN', cc: 'PL', label: '波兰兹罗提', symbol: 'zł', tokens: ['zł'] },
        { id: 'CZK', cc: 'CZ', label: '捷克克朗', symbol: 'Kč', tokens: ['Kč'] },
        { id: 'HUF', cc: 'HU', label: '匈牙利福林', symbol: 'Ft', tokens: ['Ft'] },
        { id: 'RON', cc: 'RO', label: '罗马尼亚列伊', symbol: 'lei', tokens: ['lei'] },
        { id: 'CHF', cc: 'CH', label: '瑞士法郎', symbol: 'CHF', tokens: ['CHF'] },
        { id: 'NOK', cc: 'NO', label: '挪威克朗', symbol: 'kr', tokens: ['kr'], langs: ['nb', 'nn', 'no'] },
        { id: 'SEK', cc: 'SE', label: '瑞典克朗', symbol: 'kr', tokens: ['kr'], langs: ['sv'] },
        { id: 'DKK', cc: 'DK', label: '丹麦克朗', symbol: 'kr', tokens: ['kr'], langs: ['da'] },
        { id: 'ILS', cc: 'IL', label: '以色列新谢克尔', symbol: '₪', tokens: ['₪'] },
        { id: 'AED', cc: 'AE', label: '阿联酋迪拉姆', symbol: 'AED', tokens: ['AED'] },
        { id: 'SAR', cc: 'SA', label: '沙特里亚尔', symbol: 'SAR', tokens: ['SAR'] },
        { id: 'EUR', cc: 'EU', label: '欧元', symbol: '€', tokens: ['€'] },
        { id: 'GBP', cc: 'GB', label: '英镑', symbol: '£', tokens: ['£'] },
        { id: 'JPY', cc: 'JP', label: '日元', symbol: 'JP¥', tokens: ['JP¥', 'JPY', '¥', '￥'] },
        { id: 'CNY', cc: 'CN', label: '人民币', symbol: '¥', tokens: ['CN¥', 'CNY', '¥'] },
        { id: 'USD', cc: 'US', label: '美元', symbol: '$', tokens: ['USD', '$'] },
    ];
    const CURRENCY_MAP = new Map(CURRENCIES.map(item => [item.id, item]));

    const FLAGS = {
        HKD: '<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
        TWD: '<svg viewBox="0 0 64 48"><path fill="#fe0000" d="M0 0h64v48H0z"/><path fill="#000095" d="M0 0h28v20H0z"/><circle cx="14" cy="10" r="5" fill="#fff"/></svg>',
        AUD: '<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l28 20M28 0L0 20"/><path stroke="#c8102e" stroke-width="3" d="M0 0l28 20M28 0L0 20"/><circle cx="48" cy="24" r="4" fill="#fff"/></svg>',
        CAD: '<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0zm48 0h16v48H48z"/><path fill="#fff" d="M16 0h32v48H16z"/><path fill="#ff0000" d="M32 10l4 10h8l-6 5 2 9-8-5-8 5 2-9-6-5h8z"/></svg>',
        ARS: '<svg viewBox="0 0 64 48"><path fill="#74acdf" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><circle cx="32" cy="24" r="4" fill="#f6b40e"/></svg>',
        SGD: '<svg viewBox="0 0 64 48"><path fill="#ef3340" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/><circle cx="16" cy="12" r="6" fill="#fff"/><circle cx="18" cy="12" r="5" fill="#ef3340"/></svg>',
        MXN: '<svg viewBox="0 0 64 48"><path fill="#006847" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/><circle cx="32" cy="24" r="4" fill="#8c6b2d"/></svg>',
        BRL: '<svg viewBox="0 0 64 48"><path fill="#009b3a" d="M0 0h64v48H0z"/><path fill="#ffdf00" d="M32 8l20 16-20 16L12 24z"/><circle cx="32" cy="24" r="8" fill="#002776"/></svg>',
        USD: '<svg viewBox="0 0 64 48"><path fill="#b22234" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#3c3b6e" d="M0 0h28v20H0z"/></svg>',
        CNY: '<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><polygon fill="#ffde00" points="10.67,4.80 12.28,9.78 17.51,9.78 13.28,12.85 14.90,17.82 10.67,14.75 6.43,17.82 8.05,12.85 3.82,9.78 9.05,9.78"/><polygon fill="#ffde00" points="19.34,6.14 20.42,4.77 19.44,3.32 21.08,3.92 22.15,2.54 22.09,4.29 23.73,4.88 22.06,5.36 22.00,7.11 21.02,5.66"/><polygon fill="#ffde00" points="23.23,9.98 24.78,9.19 24.51,7.46 25.74,8.69 27.29,7.90 26.51,9.45 27.74,10.68 26.02,10.42 25.23,11.97 24.95,10.25"/><polygon fill="#ffde00" points="23.32,16.07 25.06,16.06 25.59,14.40 26.14,16.06 27.88,16.05 26.47,17.08 27.02,18.74 25.60,17.72 24.20,18.75 24.73,17.09"/><polygon fill="#ffde00" points="19.55,19.99 21.14,20.70 22.31,19.41 22.13,21.14 23.72,21.85 22.01,22.21 21.83,23.95 20.96,22.44 19.26,22.80 20.42,21.50"/></svg>',
        JPY: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#bc002d"/></svg>',
        EUR: '<svg viewBox="0 0 64 48"><path fill="#003399" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="12" fill="none" stroke="#ffcc00" stroke-width="4" stroke-dasharray="1 5"/></svg>',
        GBP: '<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M0 0l64 48M64 0L0 48"/><path stroke="#c8102e" stroke-width="5" d="M0 0l64 48M64 0L0 48"/><path stroke="#fff" stroke-width="14" d="M32 0v48M0 24h64"/><path stroke="#c8102e" stroke-width="8" d="M32 0v48M0 24h64"/></svg>',
        KRW: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path fill="#cd2e3a" d="M32 14a10 10 0 010 20 10 10 0 010-20z"/><path fill="#0047a0" d="M32 34a10 10 0 010-20 10 10 0 010 20z"/></svg>',
        RUB: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#0039a6" d="M0 16h64v12H0z"/><path fill="#d52b1e" d="M0 32h64v16H0z"/></svg>',
        TRY: '<svg viewBox="0 0 64 48"><path fill="#e30a17" d="M0 0h64v48H0z"/><circle cx="26" cy="24" r="10" fill="#fff"/><circle cx="30" cy="24" r="8" fill="#e30a17"/><circle cx="40" cy="24" r="4" fill="#fff"/></svg>',
        UAH: '<svg viewBox="0 0 64 48"><path fill="#0057b7" d="M0 0h64v24H0z"/><path fill="#ffd700" d="M0 24h64v24H0z"/></svg>',
        INR: '<svg viewBox="0 0 64 48"><path fill="#ff9933" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#138808" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="4" fill="none" stroke="#000080" stroke-width="2"/></svg>',
        VND: '<svg viewBox="0 0 64 48"><path fill="#da251d" d="M0 0h64v48H0z"/><path fill="#ff0" d="M32 12l4 12h12l-10 7 4 11-10-7-10 7 4-11-10-7h12z"/></svg>',
        IDR: '<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/></svg>',
        PHP: '<svg viewBox="0 0 64 48"><path fill="#0038a8" d="M16 0h48v24H16z"/><path fill="#ce1126" d="M16 24h48v24H16z"/><path fill="#fff" d="M0 0l24 24L0 48z"/></svg>',
        KZT: '<svg viewBox="0 0 64 48"><path fill="#00afca" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="8" fill="#ffd700"/></svg>',
        THB: '<svg viewBox="0 0 64 48"><path fill="#a51931" d="M0 0h64v8H0zm0 40h64v8H0z"/><path fill="#fff" d="M0 8h64v8H0zm0 32h64v8H0z"/><path fill="#2d2a4a" d="M0 16h64v16H0z"/></svg>',
        MYR: '<svg viewBox="0 0 64 48"><path fill="#cc0001" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M0 6h64M0 12h64M0 18h64M0 24h64M0 30h64M0 36h64M0 42h64"/><path fill="#010066" d="M0 0h28v24H0z"/><circle cx="12" cy="12" r="6" fill="#fc0"/></svg>',
    };
    const curFlagHtml = (id, w = 18, h = 13, mr = 0) => {
        const svg = FLAGS[id] || '';
        if (!svg) return '';
        const gap = mr ? ';margin-right:' + mr + 'px' : '';
        return '<span class="spc-currency-flag" style="display:inline-block;width:' + w + 'px;height:' + h + 'px;vertical-align:middle;flex-shrink:0' + gap + '">' + svg + '</span>';
    };

    const PRESETS = [
        { from: 'INR', to: 'CNY', label: '卢比 → 人民币' },
        { from: 'USD', to: 'CNY', label: '美元 → 人民币' },
        { from: 'TRY', to: 'CNY', label: '里拉 → 人民币' },
        { from: 'ARS', to: 'CNY', label: '比索 → 人民币' },
        { from: 'RUB', to: 'CNY', label: '卢布 → 人民币' },
    ];

    const STR = {
        zh: {
            title: '日历换算',
            collapse: '收起',
            expand: '展开',
            summary: '本页 {n} 款 · 愿望单 {w} · 有标价 {p}',
            summaryEmpty: '还没有读到日历卡片',
            fxDown: '汇率暂不可用，标价保持原货币',
            showFx: '显示本币换算',
            fxSource: '汇率来源',
            fxAuto: '自动',
            fxManualMode: '手动',
            fxRefresh: '刷新汇率',
            fxRefreshing: '正在刷新汇率…',
            fxRefreshOk: '汇率已刷新',
            fxRefreshFail: '汇率刷新失败，继续用旧汇率',
            fxManualCurrency: '币种',
            fxManualPer: '写法',
            fxManualUsd: '1 美元 = ? 币种',
            fxManualCur: '1 币种 = ? 美元',
            fxManualValue: '汇率',
            fxApply: '应用',
            fxRestoreAuto: '恢复自动',
            fxBadValue: '汇率得填个正数',
            fxApplied: '已按手动汇率换算',
            fxAutoRestored: '已恢复自动汇率',
            fxStatusAuto: '自动 · {source} · {age}',
            fxStatusSnapshot: '自动 · 接口不通，先用本地快照（{age}）',
            fxStatusManual: '手动 · 1 {from} = {value} {cur}（覆盖自动汇率）',
            fxStatusManualBad: '手动汇率还没填好，先用自动汇率',
            fxStatusDown: '汇率接口没通，也没有可用快照，标价保持原货币',
            fxStatusUsing: '当前用：{anchor}（商店标价口径）',
            fxAnchorSteam: 'Steam参考',
            fxAnchorSpot: '即期牌价',
            fxOk: ' ✓ ',
            fxUnavail: ' ✕ 不可用',
            fxRescued: ' ✓ 快照救援·',
            fxDateUnknown: '日期未知',
            fxStaleNote: '（陈旧数据已跳过）',
            fxRefreshSnap: '接口不通，已用快照兜底',
            notifyRelease: '愿望单近 7 天发售弹浏览器通知',
            notifyTitleToday: '{n} 款愿望单游戏今天发售',
            notifyTitleSoon: '{n} 款愿望单游戏将在 7 天内发售',
            notifyTitleMix: '愿望单发售提醒：今天 {a} 款，7 天内 {b} 款',
            notifyBodyMore: '…等 {n} 款',
            panelResetPos: '重置位置',
            refreshTab: '刷新本页数据',
            refreshTabFailed: '刷新失败，详情看控制台',
            home: '本币',
            wishOnly: '只看愿望单',
            wishMark: '标出愿望单',
            horizon: '即将推出只看近 {n} 天',
            tabBudget: '预算',
            tabAnalysis: '分析',
            tabDeals: '折扣',
            tabFx: '换算',
            budget: '愿望单预算',
            budgetCount: '{n} 款近期发售',
            budgetScope: '近期发售 · 有标价 · 不含已入库',
            budgetEmpty: '近期发售里，愿望单还没有带标价的游戏',
            budgetDirect: '标价已是{home}，直接相加',
            budgetConverted: '{from}已换算成{home}',
            budgetPartial: '还有 {n} 款暂时换不出，其余已相加',
            budgetNeedFx: '汇率还没准备好，先按原货币分开加总',
            calc: '价格计算器',
            amount: '金额',
            from: '从',
            to: '到',
            rate: '1 {from} ≈ {value}',
            reverseRate: '1 {to} ≈ {value}',
            calcSource: '口径：{source} · {age}',
            calcCopy: '复制结果',
            calcCopied: '换算结果已复制',
            calcCopyFail: '复制失败，可以手动选中结果',
            calcSwap: '⇄ 反向',
            calcAmountPresets: '常用金额',
            advancedMore: '更多设置',
            fxAdvanced: '高级',
            fxAdvancedOpen: '汇率来源 / 手动汇率',
            fxBrief: '当前：{anchor} · {source} · {age}{extra}',
            fxBriefDown: '汇率不可用，标价保持原货币',
            fxStaleSkipped: '陈旧源已跳过 {n} 个',
            fxRescuedShort: '快照',
            fxFillCurrent: '填入当前汇率',
            fxFillFailed: '当前汇率没准备好，不能填入',
            fxCompare: '三锚点对照',
            fxCompareSteam: 'Steam 参考',
            fxCompareSpot: '即期牌价',
            fxCompareActive: '当前生效',
            fxCompareNone: '—',
            upcomingNote: '即将推出的格子上通常没有标价，换算出现在「过去一个月发行」。',
            approx: '≈',
            histLow: '史低',
            cross: '跨区比价',
            crossStart: '开始比价',
            crossRunning: '正在比价（{done}/{total}）',
            crossHint: '只统计近期发售、愿望单里且有标价的游戏',
            crossManual: '比价默认手动触发：点「开始比价」，或在设置里打开自动比价',
            crossNeedFx: '汇率还没准备好，跨区合计先不按本币显示',
            crossNoHome: '{n} 款在{home}区没取到报价，「省多少」只按取到的算',
            autoCross: '打开分析页时自动比价',
            autoReview: '打开分析页时自动读口碑',
            autoDeals: '浮窗加载时自动扫描折扣',
            regions: '比价区域',
            regionNote: '土耳其、阿根廷已改用美元结算，勾了也比不出真实差价',
            refreshData: '刷新数据',
            toastDismiss: '点击关闭提示',
            ageNow: '刚刚更新',
            ageMinutes: '{n} 分钟前更新',
            ageHours: '{n} 小时前更新',
            ageDays: '{n} 天前更新',
            crossNone: '这些区暂时都没取到报价',
            crossHome: '本区',
            crossSave: '省 {n}%',
            crossCheaper: '{n} 款比本区便宜',
            crossTotal: '都按最低价区买 ≈ {value}（比本区省 {save}）',
            crossFailed: '{n} 款没取到价',
            crossColGame: '游戏',
            crossColHome: '本区价',
            crossColLowest: '最低价',
            crossColSave: '省多少',
            crossSortLabel: '排序',
            crossSortDefault: '默认',
            crossHomeLowest: '本区最低',
            review: '首发口碑',
            reviewStart: '读取口碑',
            reviewManual: '口碑默认手动读取：点「读取口碑」，或在设置里打开自动',
            reviewLoading: '正在读取好评率…',
            reviewNone: '还没有评测',
            reviewSummary: '平均 {avg}% 好评 · 好评(≥80%) {good}/{n} 款',
            reviewRecent: '近 30 天 {score}%',
            reviewCount: '{n} 条评测',
            lowAt: '已达史低',
            lowGap: '距史低 {n}%',
            cluster: '同月扎堆',
            clusterBadge: '扎堆',
            clusterHint: '同一个月扎堆发售，预算容易超',
            clusterNone: '暂时没有扎堆的月份',
            clusterCount: '{n} 款（愿望单 {w}）',
            exportMd: '复制 Markdown',
            exportCsv: '下载 CSV',
            exportJson: '下载 JSON',
            exportDone: 'Markdown 已复制',
            exportCsvDone: 'CSV 已下载',
            exportJsonDone: 'JSON 已下载',
            exportEmpty: '清单是空的，没什么可导出',
            risk: '风险信息',
            riskScan: '扫描风险信息',
            riskRunning: '正在扫描（{done}/{total}）',
            riskHint: '读取试玩版、抢先体验与正式发售日',
            riskEmpty: '还没扫描风险信息',
            riskDemo: '有试玩版',
            riskEa: '疑似抢先体验',
            riskSoon: '未正式发售',
            riskUnreleased: '未发售',
            riskSummary: '已扫 {n} 款 · 有试玩版 {d} · 疑似抢先体验 {e} · 未正式发售 {s}',
            riskFailed: '{n} 款没取到，点「扫描风险信息」重试可补',
            riskFilterAll: '全部',
            riskFilterLabel: '按标签筛选',
            riskFilterEmpty: '这个标签下暂时没有条目',
            deals: '折扣雷达',
            dealsStart: '扫描折扣',
            dealsScanningShort: '扫描中…',
            dealsRunning: '正在后台扫描折扣（{done}/{total}）',
            dealsHint: '目标是「即将推出 × 愿望单」的游戏。浮窗加载后会自动扫描；也可点「扫描折扣」整批重扫',
            dealsEmpty: '这批游戏暂时没有折扣',
            dealsSummary: '已扫 {n} 款 · 在折扣 {d} 款 · 平均 -{avg}%',
            dealsFailed: '{n} 款没取到，点「扫描折扣」重试可补',
            dealsScanFailed: '折扣没扫成：{msg}',
            dealsSortDiscount: '按折扣',
            dealsSortScore: '按好评',
            dealsSortPrice: '按价格',
            dealsShare: '分享卡片',
            dealsGroupSort: '排序',
            dealsGroupFilter: '筛选',
            dealsGroupBatch: '批量',
            dealsShared: '分享卡片已下载',
            dealsShareEmpty: '没有可分享的折扣行',
            dealsNoTargets: '没有可扫描的目标：当前「即将推出」里没有愿望单游戏。把页面顶部的「愿望单中的游戏」切到「显示」或「仅限」再试',
            dealsNoWishlist: '还没拿到你的愿望单，判断不了哪些是愿望单游戏。稍后重试或刷新页面',
            dealsNoPrice: '暂无标价',
            dealsFilterAll: '全部',
            dealsFilterDeal: '仅折扣',
            dealsFilter50: '≥50%',
            dealsFilter80: '≥80%',
            dealsFilterEmpty: '当前筛选下没有条目，换个筛选看看',
            dealsFilterShown: '筛选后显示 {n} 款',
            dealsBatchAdd: '一键加购折扣',
            dealsBatchAddTitle: '把当前筛选下所有在折扣的游戏依次加入购物车',
            dealsBatchShelve: '批量暂存折扣',
            dealsBatchShelveTitle: '把当前筛选下所有在折扣的游戏写入暂存箱，在「购物车增强」面板里恢复',
            dealsBatchEmpty: '当前筛选下没有在折扣且可购买的游戏',
            dealsBatchRunning: '处理中 {done}/{total}',
            dealsBatchDone: '批量完成：成功 {ok} 款，失败 {bad} 款',
            cartAdd: '加购',
            cartAddTitle: '加入购物车',
            cartShelve: '暂存',
            cartShelveTitle: '加入暂存箱，在「购物车增强」面板里恢复',
            cartAdded: '已加入购物车',
            cartShelved: '已加入暂存箱',
            cartInCart: '已在购物车',
            cartShelvedTag: '已暂存',
            cartNoOption: 'Steam 没有返回购买项，可能还没开售',
            cartFree: '免费游戏，无需加购',
            cartAddFail: '加购失败，稍后重试',
            cartShelfWriteFail: '暂存箱写入失败',
            // ── 月历（全站发售 / 预售）──────────────────────────────────
            tabCalendar: '月历',
            calTitle: '全站发售月历',
            calScan: '汇总本月',
            calAuto: '打开月历自动汇总',
            calRescan: '重新汇总',
            calScanning: '正在汇总（已读 {pages} 页 / {rows} 款）',
            calScanningShort: '汇总中…',
            calScanFail: '汇总失败：{msg}',
            calEmpty: '这个月还没汇总，点「汇总本月」拉全站发售数据',
            calPending: '待汇总',
            calDayLoading: '正在补取当天清单…',
            calPrev: '上个月',
            calNext: '下个月',
            calToday: '回本月',
            calFull: '放大',
            calFullExit: '还原',
            calReleased: '发售',
            calUpcoming: '预售',
            calLegend: '绿色 = 当天发售数，蓝色 = 当天预售数；底色越深越扎堆；绿点 = 你的游戏',
            calLegendReleased: '当天发售数',
            calLegendUpcoming: '当天预售数',
            calLegendHeat: '底色越深越扎堆',
            calLegendMine: '你的游戏',
            calPickDay: '点一天看当天清单',
            calDayTitle: '{date} · 发售 {r} 款 · 预售 {u} 款',
            calDayEmpty: '这一天没有带具体发售日的游戏',
            calMine: '我的',
            calOnlyMine: '只看我的',
            calShowAll: '看全部',
            calMore: '再显示 {n} 款',
            calNoPrice: '暂无标价',
            calUnscheduled: '另有 {n} 款只给了年 / 季度 / 月份，没有具体日期，没进格子',
            calTruncated: '本月没扫全（每侧最多 {n} 页），数字偏小',
            calUpcomingUnknown: 'Steam 还没给 {date} 之后的具体发售日，这段预售数是空的',
            calCached: '缓存于 {age}',
            calYourGames: '你的游戏 {n} 款',
            calWeekdays: '一二三四五六日',
            calMonthLabel: '{y} 年 {m} 月',
            calTotal: '本月发售 {r} 款 · 预售 {u} 款',
            calPreorder: '已开预购',
            calPlatformWin: 'Windows',
            calPlatformMac: 'macOS',
            calPlatformLinux: 'Linux',
            // 评测摘要的中文叫法照 Steam 官方商店；没见过的描述原样透传
            scoreOver: '好评如潮',
            scoreVery: '特别好评',
            scorePos: '好评',
            scoreMostly: '多半好评',
            scoreMixed: '褒贬不一',
            scoreMostlyNeg: '多半差评',
            scoreNeg: '差评',
            scoreVeryNeg: '特别差评',
            scoreOverNeg: '差评如潮',
            exportHeading: 'Steam 个人日历 · 愿望单预算清单',
            exportTime: '导出时间',
            exportHome: '本币',
            exportTotal: '合计',
            exportScope: '口径',
            exportColName: '游戏',
            exportColAppId: 'appId',
            exportColPrice: '标价',
            exportColHome: '本币价',
            exportColRegion: '最低区',
            exportColLowest: '最低价',
            exportColReview: '好评率',
            exportColReviews: '评测数',
            exportColDemo: '有试玩版',
            exportColEa: '疑似抢先体验',
            exportColSoon: '未正式发售',
            exportColRelease: '发售日',
            exportColLink: '商店链接',
        },
        en: {
            title: 'Calendar FX',
            collapse: 'Hide',
            expand: 'Show',
            summary: '{n} on this page · {w} wishlisted · {p} priced',
            summaryEmpty: 'No calendar cards yet',
            fxDown: 'Exchange rates unavailable. Prices stay in the store currency.',
            showFx: 'Show converted prices',
            fxSource: 'Exchange rate source',
            fxAuto: 'Auto',
            fxManualMode: 'Manual',
            fxRefresh: 'Refresh rates',
            fxRefreshing: 'Refreshing rates…',
            fxRefreshOk: 'Rates refreshed',
            fxRefreshFail: 'Refresh failed, keeping the old rates',
            fxManualCurrency: 'Currency',
            fxManualPer: 'Format',
            fxManualUsd: '1 USD = ? CUR',
            fxManualCur: '1 CUR = ? USD',
            fxManualValue: 'Rate',
            fxApply: 'Apply',
            fxRestoreAuto: 'Back to auto',
            fxBadValue: 'Enter a positive rate',
            fxApplied: 'Manual rate applied',
            fxAutoRestored: 'Automatic rates restored',
            fxStatusAuto: 'Auto · {source} · {age}',
            fxStatusSnapshot: 'Auto · API unreachable, using the local snapshot ({age})',
            fxStatusManual: 'Manual · 1 {from} = {value} {cur} (overrides auto)',
            fxStatusManualBad: 'Manual rate is incomplete, using auto rates',
            fxStatusDown: 'No exchange rates and no snapshot, prices stay in the store currency',
            fxStatusUsing: 'Using: {anchor} (store price basis)',
            fxAnchorSteam: 'Steam ref',
            fxAnchorSpot: 'Spot',
            fxOk: ' ✓ ',
            fxUnavail: ' ✕ unavailable',
            fxRescued: ' ✓ snapshot·',
            fxDateUnknown: 'date n/a',
            fxStaleNote: ' (stale data skipped)',
            fxRefreshSnap: 'APIs unreachable, snapshot used',
            notifyRelease: 'Browser notification for wishlist releases within 7 days',
            notifyTitleToday: '{n} wishlist game(s) release today',
            notifyTitleSoon: '{n} wishlist game(s) release within 7 days',
            notifyTitleMix: 'Wishlist releases: {a} today, {b} within 7 days',
            notifyBodyMore: '…{n} games in total',
            panelResetPos: 'Reset position',
            refreshTab: 'Refresh this tab',
            refreshTabFailed: 'Refresh failed, see the console',
            home: 'Currency',
            wishOnly: 'Wishlist only',
            wishMark: 'Mark wishlist',
            horizon: 'Upcoming: next {n} days',
            tabBudget: 'Budget',
            tabAnalysis: 'Analysis',
            tabDeals: 'Deals',
            tabFx: 'Convert',
            budget: 'Wishlist budget',
            budgetCount: '{n} recent releases',
            budgetScope: 'Recent releases · priced · not owned',
            budgetEmpty: 'No priced wishlist games among recent releases',
            budgetDirect: 'Prices are already in {home}, summed directly',
            budgetConverted: '{from} converted into {home}',
            budgetPartial: '{n} could not be converted; the rest are included',
            budgetNeedFx: 'Exchange rates are not ready. Totals stay in each original currency',
            calc: 'Price calculator',
            amount: 'Amount',
            from: 'From',
            to: 'To',
            rate: '1 {from} ≈ {value}',
            reverseRate: '1 {to} ≈ {value}',
            calcSource: 'Basis: {source} · {age}',
            calcCopy: 'Copy result',
            calcCopied: 'Result copied',
            calcCopyFail: 'Copy failed; select the result manually',
            calcSwap: '⇄ Swap',
            calcAmountPresets: 'Quick amounts',
            advancedMore: 'More settings',
            fxAdvanced: 'Advanced',
            fxAdvancedOpen: 'Rate source / manual rate',
            fxBrief: 'Using: {anchor} · {source} · {age}{extra}',
            fxBriefDown: 'Rates unavailable; prices stay in the store currency',
            fxStaleSkipped: '{n} stale sources skipped',
            fxRescuedShort: 'snapshot',
            fxFillCurrent: 'Use current rate',
            fxFillFailed: 'No current rate to prefill',
            fxCompare: 'Rate anchors',
            fxCompareSteam: 'Steam ref',
            fxCompareSpot: 'Spot',
            fxCompareActive: 'In use',
            fxCompareNone: '—',
            upcomingNote: 'Upcoming tiles usually have no price. Conversion shows on last month’s releases.',
            approx: '≈',
            histLow: 'Low',
            cross: 'Region prices',
            crossStart: 'Compare',
            crossRunning: 'Comparing ({done}/{total})',
            crossHint: 'Only recent releases on your wishlist with a price are compared',
            crossManual: 'Region comparison is manual: click Compare, or enable it in settings',
            crossNeedFx: 'Exchange rates are not ready; totals stay in CNY for now',
            crossNoHome: '{n} games had no quote in {home}; savings cover the rest',
            autoCross: 'Compare regions automatically',
            autoReview: 'Read review scores automatically',
            autoDeals: 'Scan deals in the background when the panel loads',
            regions: 'Regions',
            regionNote: 'Turkey and Argentina now bill in USD, so their quotes no longer show real savings',
            refreshData: 'Refresh data',
            toastDismiss: 'Click to dismiss',
            ageNow: 'updated just now',
            ageMinutes: 'updated {n} min ago',
            ageHours: 'updated {n} h ago',
            ageDays: 'updated {n} d ago',
            crossNone: 'No quotes from these regions yet',
            crossHome: 'Home',
            crossSave: 'save {n}%',
            crossCheaper: '{n} games cheaper than home',
            crossTotal: 'Buying each at its lowest ≈ {value} (save {save} vs home)',
            crossFailed: '{n} games had no quote',
            crossColGame: 'Game',
            crossColHome: 'Home price',
            crossColLowest: 'Lowest',
            crossColSave: 'Savings',
            crossSortLabel: 'Sort',
            crossSortDefault: 'Default',
            crossHomeLowest: 'Cheapest at home',
            review: 'First impressions',
            reviewStart: 'Read scores',
            reviewManual: 'Review scores are manual: click Read scores, or enable it in settings',
            reviewLoading: 'Reading review scores…',
            reviewNone: 'No reviews yet',
            reviewSummary: 'Average {avg}% positive · {good}/{n} at 80%+',
            reviewRecent: 'Last 30 days {score}%',
            reviewCount: '{n} reviews',
            lowAt: 'At low',
            lowGap: '{n}% above low',
            cluster: 'Same-month pileup',
            clusterBadge: 'Crowded',
            clusterHint: 'Many releases in one month can overrun your budget',
            clusterNone: 'No crowded months right now',
            clusterCount: '{n} games ({w} wishlisted)',
            exportMd: 'Copy Markdown',
            exportCsv: 'Download CSV',
            exportJson: 'Download JSON',
            exportDone: 'Markdown copied',
            exportCsvDone: 'CSV downloaded',
            exportJsonDone: 'JSON downloaded',
            exportEmpty: 'The list is empty, nothing to export',
            risk: 'Risk info',
            riskScan: 'Scan risk info',
            riskRunning: 'Scanning ({done}/{total})',
            riskHint: 'Reads demo availability, early access and the final release date',
            riskEmpty: 'Risk info not scanned yet',
            riskDemo: 'Demo available',
            riskEa: 'Likely Early Access',
            riskSoon: 'Not fully released',
            riskUnreleased: 'Unreleased',
            riskSummary: 'Scanned {n} · demos {d} · likely early access {e} · not fully released {s}',
            riskFailed: '{n} not fetched, click "Scan risk info" to retry',
            riskFilterAll: 'All',
            riskFilterLabel: 'Filter by tag',
            riskFilterEmpty: 'No entries under this tag',
            deals: 'Deal Radar',
            dealsStart: 'Scan deals',
            dealsScanningShort: 'Scanning…',
            dealsRunning: 'Scanning deals in the background ({done}/{total})',
            dealsHint: 'Target: coming soon × wishlist. The panel scans automatically after loading; use "Scan deals" to rescan everything',
            dealsEmpty: 'No discounts among these games right now',
            dealsSummary: '{n} scanned · {d} on discount · avg -{avg}%',
            dealsFailed: '{n} not fetched, click "Scan deals" to retry',
            dealsScanFailed: 'Deal scan failed: {msg}',
            dealsSortDiscount: 'By discount',
            dealsSortScore: 'By reviews',
            dealsSortPrice: 'By price',
            dealsShare: 'Share card',
            dealsGroupSort: 'Sort',
            dealsGroupFilter: 'Filter',
            dealsGroupBatch: 'Batch',
            dealsShared: 'Share card downloaded',
            dealsShareEmpty: 'No deal rows to share',
            dealsNoTargets: 'Nothing to scan: no wishlist games under "coming soon". Switch the page\'s "Wishlist games" filter to "Show" or "Only" and try again',
            dealsNoWishlist: 'Your wishlist is not available yet, so wishlist games cannot be identified. Retry later or reload the page',
            dealsNoPrice: 'No price',
            dealsFilterAll: 'All',
            dealsFilterDeal: 'On sale',
            dealsFilter50: '≥50%',
            dealsFilter80: '≥80%',
            dealsFilterEmpty: 'Nothing under this filter, try another one',
            dealsFilterShown: '{n} shown after filtering',
            dealsBatchAdd: 'Add all deals',
            dealsBatchAddTitle: 'Add every discounted game under the current filter to the cart, one by one',
            dealsBatchShelve: 'Shelve all deals',
            dealsBatchShelveTitle: 'Write every discounted game under the current filter to the shelf; restore them in the Steam Cart Enhanced panel',
            dealsBatchEmpty: 'No discounted purchasable games under the current filter',
            dealsBatchRunning: 'Working {done}/{total}',
            dealsBatchDone: 'Batch done: {ok} succeeded, {bad} failed',
            cartAdd: 'Add',
            cartAddTitle: 'Add to cart',
            cartShelve: 'Shelve',
            cartShelveTitle: 'Add to the shelf; restore it in the Steam Cart Enhanced panel',
            cartAdded: 'Added to cart',
            cartShelved: 'Added to the shelf',
            cartInCart: 'In cart',
            cartShelvedTag: 'Shelved',
            cartNoOption: 'Steam returned no purchase option; it may not be on sale yet',
            cartFree: 'Free game, nothing to add',
            cartAddFail: 'Add-to-cart failed, retry later',
            cartShelfWriteFail: 'Failed to write the shelf',
            // ── Month calendar (store-wide releases / upcoming) ──────────
            tabCalendar: 'Month',
            calTitle: 'Store-wide release calendar',
            calScan: 'Build this month',
            calAuto: 'Build automatically when opened',
            calRescan: 'Rebuild',
            calScanning: 'Building ({pages} pages / {rows} games read)',
            calScanningShort: 'Building…',
            calScanFail: 'Build failed: {msg}',
            calEmpty: 'This month is not built yet. Press "Build this month" to pull store-wide releases',
            calPending: 'Not built',
            calDayLoading: 'Loading this day…',
            calPrev: 'Previous month',
            calNext: 'Next month',
            calToday: 'This month',
            calFull: 'Enlarge',
            calFullExit: 'Restore',
            calReleased: 'Released',
            calUpcoming: 'Upcoming',
            calLegend: 'Green = released that day, blue = upcoming; darker cell = busier day; green dot = yours',
            calLegendReleased: 'released that day',
            calLegendUpcoming: 'upcoming that day',
            calLegendHeat: 'darker = busier day',
            calLegendMine: 'your game',
            calPickDay: 'Pick a day to see its list',
            calDayTitle: '{date} · {r} released · {u} upcoming',
            calDayEmpty: 'No game with an exact release date on this day',
            calMine: 'Mine',
            calOnlyMine: 'Mine only',
            calShowAll: 'Show all',
            calMore: 'Show {n} more',
            calNoPrice: 'No price',
            calUnscheduled: '{n} more only have a year / quarter / month and are not placed on a day',
            calTruncated: 'This month is incomplete (max {n} pages per side), so counts are low',
            calUpcomingUnknown: 'Steam has no exact release date after {date} yet, so upcoming is empty there',
            calCached: 'Cached {age}',
            calYourGames: '{n} of yours',
            calWeekdays: 'Mo Tu We Th Fr Sa Su',
            calMonthLabel: '{y}-{m}',
            calTotal: '{r} released · {u} upcoming this month',
            calPreorder: 'Pre-purchase open',
            calPlatformWin: 'Windows',
            calPlatformMac: 'macOS',
            calPlatformLinux: 'Linux',
            scoreOver: 'Overwhelmingly Positive',
            scoreVery: 'Very Positive',
            scorePos: 'Positive',
            scoreMostly: 'Mostly Positive',
            scoreMixed: 'Mixed',
            scoreMostlyNeg: 'Mostly Negative',
            scoreNeg: 'Negative',
            scoreVeryNeg: 'Very Negative',
            scoreOverNeg: 'Overwhelmingly Negative',
            exportHeading: 'Steam Personal Calendar · Wishlist budget',
            exportTime: 'Exported at',
            exportHome: 'Currency',
            exportTotal: 'Total',
            exportScope: 'Scope',
            exportColName: 'Game',
            exportColAppId: 'appId',
            exportColPrice: 'Price',
            exportColHome: 'In home currency',
            exportColRegion: 'Lowest region',
            exportColLowest: 'Lowest price',
            exportColReview: 'Positive',
            exportColReviews: 'Reviews',
            exportColDemo: 'Demo',
            exportColEa: 'Early Access',
            exportColSoon: 'Not released',
            exportColRelease: 'Release date',
            exportColLink: 'Store link',
        },
    };

    function localePack() {
        const lang = (document.documentElement.lang || '').toLowerCase();
        return lang.startsWith('en') ? STR.en : STR.zh;
    }
    function t(key, vars) {
        const raw = localePack()[key] || STR.zh[key] || key;
        return String(raw).replace(/\{(\w+)\}/g, (_, name) => (vars && vars[name] != null ? vars[name] : ''));
    }

    const SETTINGS_VERSION = 4;
    // 页签顺序就是面板顶栏顺序。1.14.0 把「折扣」放到第一、默认首屏，
    // 「换算」挪到第四 —— 打开面板先看到正在自动扫描的折扣。
    const TAB_IDS = ['deals', 'budget', 'analysis', 'fx', 'calendar'];
    const DEFAULTS = {
        v: SETTINGS_VERSION,
        home: 'CNY',
        showFx: true,
        highlightWishlist: true,
        wishlistOnly: false,
        horizonOn: false,
        horizonDays: 30,
        calcAmount: '1000',
        calcFrom: 'INR',
        calcTo: 'CNY',
        collapsed: false,
        // 1.14.0 起折扣回到首屏：一打开就在后台扫描，边扫边汇总。
        panelTab: 'deals',
        // 比价和口碑一开页就是几十个请求，1.4.0 起默认关，由用户显式打开
        crossOn: false,
        crossRegions: ['CN', 'US', 'RU', 'IN', 'BR'],
        reviewOn: false,
        // 折扣雷达：浮窗加载后自动在后台扫描，结果实时汇总；可在设置里关掉
        dealsOn: true,
        // 汇率来源：auto = 走公开接口；manual = 用户自己钉一个汇率（接口挂了就靠它）
        fxMode: 'auto',
        fxManual: { currency: 'CNY', per: 'usd', value: '' },
        // 愿望单近 7 天发售的浏览器通知（每天最多一条汇总，可关）
        notifyRelease: true,
        // 风险信息按标签筛选：all / demo（有试玩版）/ ea（疑似抢先体验）/ soon（未正式发售）
        riskFilter: 'all',
        // 折扣雷达按折扣力度筛选：all / deal（仅折扣）/ d50（≥50%）/ d80（≥80%）
        dealFilter: 'all',
        // 月历：汇总本月默认手动（一开就是二十多个搜索请求），只看待发售/已发售不做区分
        calOn: false,
        calOnlyMine: false,
    };

    // 风险筛选只有这四个合法值；旧档或手改出来的垃圾值一律回落「全部」
    const RISK_FILTERS = ['all', 'demo', 'ea', 'soon'];
    // 折扣筛选同理：非法值回落「全部」，别让面板落到空列表
    const DEAL_FILTERS = ['all', 'deal', 'd50', 'd80'];

    function normalizeRegions(list) {
        const codes = Object.keys(REGION_META);
        const picked = Array.isArray(list) ? list.filter(code => codes.indexOf(code) >= 0) : [];
        return picked.length ? picked : DEFAULTS.crossRegions.slice();
    }
    // settings 里的嵌套对象不能直接共享 DEFAULTS 的引用，否则改手动汇率会连默认值一起改掉。
    function normalizeSettings(next) {
        const merged = Object.assign({}, DEFAULTS, next || {});
        merged.crossRegions = normalizeRegions(merged.crossRegions);
        merged.fxManual = Object.assign({}, DEFAULTS.fxManual, (next && next.fxManual) || {});
        if (merged.fxManual.per !== 'cur') merged.fxManual.per = 'usd';
        if (merged.fxMode !== 'manual') merged.fxMode = 'auto';
        if (RISK_FILTERS.indexOf(merged.riskFilter) < 0) merged.riskFilter = 'all';
        if (DEAL_FILTERS.indexOf(merged.dealFilter) < 0) merged.dealFilter = 'all';
        merged.notifyRelease = merged.notifyRelease !== false;
        return merged;
    }

    // 纯函数：v<4 的旧档一次性迁到「折扣」首屏（1.14.0 的新默认）；
    // v4+ 完全尊重用户自己选的页签。非法页签兜底 deals，不让面板落到不亮的状态。
    function defaultPanelTab(saved) {
        const raw = saved && saved.panelTab;
        if (Number((saved && saved.v) || 1) < 4) return 'deals';
        return TAB_IDS.indexOf(raw) >= 0 ? raw : 'deals';
    }

    function loadSettings() {
        let raw = null;
        try { raw = GM_getValue(SETTINGS_KEY, null); } catch (e) { raw = null; }
        const saved = raw && typeof raw === 'object' ? raw : {};
        const merged = normalizeSettings(saved);
        // 1.3.0 的默认值是「自动比价 + 自动口碑」，升级上来会把一次开页变成
        // 上百个请求。旧档只迁移一次，之后就听用户自己的设置。
        if (Number(saved.v || 1) < SETTINGS_VERSION) {
            merged.crossOn = DEFAULTS.crossOn;
            merged.reviewOn = DEFAULTS.reviewOn;
            merged.crossRegions = DEFAULTS.crossRegions.slice();
            // 1.14.0：折扣从「手动 / 打开折扣页才扫」变成浮窗加载即后台扫描。
            merged.dealsOn = DEFAULTS.dealsOn;
            merged.v = SETTINGS_VERSION;
        }
        // 升级到 1.8.0 时把首屏从「预算」迁回「换算」，只迁这一次；
        // 之后用户切到哪一页就记住哪一页，不再被版本升级覆盖。
        merged.panelTab = defaultPanelTab(saved);
        if (Number(saved.v || 1) < SETTINGS_VERSION) {
            try { GM_setValue(SETTINGS_KEY, merged); } catch (e) { /* ignore */ }
        }
        return merged;
    }
    function saveSettings(next) {
        const merged = normalizeSettings(Object.assign({}, next, { v: SETTINGS_VERSION }));
        try { GM_setValue(SETTINGS_KEY, merged); } catch (e) { /* ignore */ }
        return merged;
    }

    // opts.anonymous=false 时才带登录 Cookie（dynamicstore/userdata 这类个人数据要它）。
    // 默认 true：汇率、appdetails、appreviews 都是公开数据，不带 Cookie 更省事也更快。
    function gmFetch(url, timeout, opts) {
        const o = opts || {};
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url,
                timeout: timeout || 15000,
                anonymous: o.anonymous !== false,
                responseType: 'json',
                onload(resp) {
                    if (resp.status !== 200) { reject(new Error('HTTP ' + resp.status)); return; }
                    let data = resp.response;
                    if (data == null && resp.responseText) data = resp.responseText;
                    if (typeof data === 'string') {
                        try { data = JSON.parse(data); } catch (e) { reject(e); return; }
                    }
                    resolve(data);
                },
                onerror: () => reject(new Error('network')),
                ontimeout: () => reject(new Error('timeout')),
            });
        });
    }

    // ── 请求限流通道（借鉴 steam-market-enhancer 的 SmeRateChannel，精简版）──────────
    // 口碑/风险扫描一开就是几十个 store.steampowered.com 请求。worker 可以并发抢任务，
    // 但真正出网必须经过通道：同域请求间隔 ≥ gap；任何请求吃到 429，全通道冷却 cooldownMs，
    // 冷却结束才发下一个，避免连续撞限流把后面的请求全送掉。
    function createRateChannel(opts) {
        const gap = (opts && opts.gap) || 220;
        const cooldownMs = (opts && opts.cooldown) || 30000;
        let lastSentAt = 0;
        let cooldownUntil = 0;
        let chain = Promise.resolve();
        function waitTurn() {
            const wait = Math.max(0, lastSentAt + gap - Date.now(), cooldownUntil - Date.now());
            return wait > 0 ? new Promise(resolve => setTimeout(resolve, wait)) : null;
        }
        function run(task) {
            const current = chain.then(async () => {
                const w = waitTurn();
                if (w) await w;
                lastSentAt = Date.now();
                try {
                    return await task();
                } catch (e) {
                    // gmFetch 非 200 抛 'HTTP 429'；命中就给整个通道降温
                    if (e && /429/.test(String(e.message || e))) cooldownUntil = Date.now() + cooldownMs;
                    throw e;
                }
            });
            // 链尾接住失败：一个任务 reject 不能把后面排队的任务全毒死
            chain = current.catch(() => {});
            return current;
        }
        return { run };
    }
    // 口碑 appreviews 和风险 appdetails 同域，共用一条通道（两边也可能同时在跑）。
    const steamStoreChannel = createRateChannel({ gap: 220, cooldown: 30000 });

    // ==================== 汇率引擎接线（内联 FxCore：Steam 参考 + 即期牌价双锚点） ====================
    // fxMem：引擎返回的双锚点原始状态；fx：面板/卡片换算读的视图模型。
    // 商店标价对齐 Steam 参考汇率（AugmentedSteam 交叉表），该锚点缺失才退即期牌价；
    // 手动汇率叠在选中锚点的表上。陈旧牌价由 FxCore 在 payload 层拒绝（er-api 会给 2022 年数据）。
    const fxEngine = (typeof window !== 'undefined' && window.FxCore)
        ? window.FxCore.create({
            gmGet: (k, d) => GM_getValue(k, d),
            gmSet: (k, v) => GM_setValue(k, v),
            log: (...a) => console.warn('[SPC][FX]', ...a),
        })
        : null;
    let fxMem = null;
    const fx = {
        table: null, rates: null, loadedAt: 0, error: '', source: '', manualError: '',
        anchor: '', steam: null, spot: null, warnings: [],
    };

    // 纯函数：选当前生效锚点 —— Steam 参考优先，缺失才退即期。两个都没有就是 null（绝不伪造）。
    function pickActiveEntry(mem) {
        if (!mem) return null;
        return mem.steam || mem.spot || null;
    }
    // 纯函数：双锚点状态模型，给状态行和测试用。
    // row = {id, ok, rescued, source, rateDate, stale}；stale = 该锚点有源返回了陈旧数据被跳过。
    function buildFxStatusModel(mem, warnings) {
        const staleSet = {};
        (warnings || []).forEach(w => {
            if (w && w.reason === 'stale' && w.anchor) staleSet[w.anchor] = true;
        });
        const line = (id, entry) => {
            if (!entry) return { id, ok: false, stale: !!staleSet[id] };
            return {
                id, ok: true, rescued: !!entry.rescued,
                source: entry.source || '', rateDate: entry.rateDate || 0, stale: !!staleSet[id],
            };
        };
        return { steam: line('steam', mem && mem.steam), spot: line('spot', mem && mem.spot) };
    }
    // 旧键互救桥：FxCore 自己写 fxcore_* 键，但没升级的愿望单侧边栏还读
    // spc_fx_v1 / spc_fx_snap_v1 / swe_fx_snap_v1。网络拿到新表后照老格式写三份，两边互救不断档。
    function writeLegacyFxBridge(entry) {
        if (!entry || !entry.rates) return;
        const payload = { rates: entry.rates, ts: entry.ts || Date.now(), base: 'USD' };
        try { GM_setValue(FX_KEY, payload); } catch (e) { /* ignore */ }
        try { GM_setValue(FX_SNAPSHOT_KEY, payload); } catch (e) { /* ignore */ }
        try { GM_setValue('swe_fx_snap_v1', payload); } catch (e) { /* ignore */ }
    }
    // 手动覆盖叠在选中锚点的表上。切模式时只重算这一层，不打接口。
    function applyFxOverride() {
        const entry = pickActiveEntry(fxMem);
        fx.manualError = '';
        if (!entry) { fx.table = null; fx.rates = null; return null; }
        fx.table = entry.rates;
        if (settings.fxMode === 'manual' && window.FxCore) {
            const applied = window.FxCore.applyManualRate(entry.rates, settings.fxManual);
            if (applied.ok) { fx.rates = applied.rates; return fx.rates; }
            // 手动值不合法就先用自动汇率，别拿错的数去改标价。
            fx.manualError = applied.reason || 'bad';
            fx.rates = entry.rates;
            return fx.rates;
        }
        fx.rates = entry.rates;
        return fx.rates;
    }
    async function ensureFx(force) {
        if (!fxEngine) { fx.error = 'fx'; fx.rates = null; return null; }
        const mem = await fxEngine.load(!!force);
        fxMem = mem;
        fx.steam = mem.steam;
        fx.spot = mem.spot;
        fx.warnings = Array.isArray(mem.warnings) ? mem.warnings : [];
        const entry = pickActiveEntry(mem);
        if (entry) {
            fx.anchor = mem.steam ? 'steam' : 'spot';
            fx.source = entry.source || '';
            fx.loadedAt = entry.ts || mem.ts || Date.now();
            fx.error = '';
            writeLegacyFxBridge(entry);
        } else {
            fx.anchor = '';
            fx.source = '';
            fx.error = 'fx';
        }
        applyFxOverride();
        return fx.rates;
    }
    // 旧调用名兼容（启动流程、手动应用入口都叫 loadRates）。
    function loadRates(force) { return ensureFx(force); }

    const FX_SOURCE_LABELS = {
        cache: '本地缓存',
        augmented: 'Augmented Steam',
        frankfurter: 'Frankfurter (ECB)',
        jsdelivr: 'jsDelivr currency-api',
        erapi: 'open.er-api.com',
    };
    function fxSourceLabel(source) {
        const id = source || fx.source;
        if (!id) return '';
        if (id.indexOf('snapshot:') === 0) return id.slice('snapshot:'.length);
        return FX_SOURCE_LABELS[id] || id;
    }
    function fxDateShort(ms) {
        if (!ms) return t('fxDateUnknown');
        const d = new Date(ms);
        return (d.getMonth() + 1) + '-' + String(d.getDate()).padStart(2, '0');
    }
    function anchorLineText(name, row) {
        if (!row.ok) return name + t('fxUnavail') + (row.stale ? t('fxStaleNote') : '');
        const tag = row.rescued ? t('fxRescued') : t('fxOk');
        return name + tag + fxSourceLabel(row.source) + ' · ' + fxDateShort(row.rateDate)
            + (row.stale ? t('fxStaleNote') : '');
    }
    function fxStatusText() {
        if (!fx.table) return t('fxStatusDown');
        if (settings.fxMode === 'manual') {
            if (fx.manualError) return t('fxStatusManualBad');
            const cur = currencyById(settings.fxManual.currency);
            const perCur = settings.fxManual.per === 'cur';
            const value = Number(settings.fxManual.value);
            const shown = Number.isFinite(value) ? value.toFixed(4).replace(/\.?0+$/, '') : '';
            const zh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
            return t('fxStatusManual', {
                from: perCur ? cur.label : (zh ? '美元' : 'USD'),
                value: shown,
                cur: perCur ? 'USD' : cur.label,
            });
        }
        const model = buildFxStatusModel(fxMem, fx.warnings);
        const activeName = fx.anchor === 'spot' ? t('fxAnchorSpot') : t('fxAnchorSteam');
        return t('fxStatusUsing', { anchor: activeName }) + '\n'
            + anchorLineText(t('fxAnchorSteam'), model.steam) + '\n'
            + anchorLineText(t('fxAnchorSpot'), model.spot);
    }
    // 提示条：借鉴 TM-JB 汇率脚本的 showNotification，只借用形态。
    let toastTimer = 0;
    function toast(message) {
        if (!message) return;
        let el = document.querySelector('.spc-toast');
        if (!el) {
            el = document.createElement('div');
            el.className = 'spc-toast';
            el.setAttribute('data-spc-root', '1');
            // 屏幕阅读器播报 + 点击即关：提示条不再只能干等 2.2 秒自动消失
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            el.title = t('toastDismiss');
            el.addEventListener('click', () => {
                clearTimeout(toastTimer);
                toastTimer = 0;
                if (el) el.classList.remove('is-on');
            });
            document.documentElement.appendChild(el);
        }
        el.textContent = message;
        el.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { if (el) el.classList.remove('is-on'); }, 2200);
    }
    async function refreshRates() {
        toast(t('fxRefreshing'));
        const rates = await loadRates(true);
        const entry = pickActiveEntry(fxMem);
        if (rates && entry && !entry.rescued) toast(t('fxRefreshOk'));
        else if (entry) toast(t('fxRefreshSnap'));
        else toast(t('fxRefreshFail'));
        refresh();
        return !!rates;
    }
    // 分析页的数据刷新：只重取已经跑过的那几块，不当场给没打开过的口碑/风险
    // 也来一轮几十个请求。分析页自己的「刷新数据」按钮和标题栏的刷新按钮共用这里。
    function refreshAnalysisData() {
        if (crossState.at || settings.crossOn || crossState.rows.size) startCrossCompare({ force: true });
        if (reviewState.at || settings.reviewOn) startReviews(true);
        if (riskState.at) startRiskScan(true);
    }
    // 刷新「当前页签」的数据：每个页签刷的东西不一样，别一股脑全刷。
    //   换算 / 预算 → 强刷汇率（本币列全靠它）
    //   分析       → 重跑比价 / 口碑 / 风险
    //   折扣       → 整批重扫折扣雷达
    // 四个页签第一步都重收一遍卡片：这页是 Steam 动态渲染的，DOM 变了才收得到新条目。
    async function refreshActiveTab() {
        const tab = TAB_IDS.indexOf(settings.panelTab) >= 0 ? settings.panelTab : 'deals';
        refresh();
        if (tab === 'fx' || tab === 'budget') { await refreshRates(); return; }
        if (tab === 'analysis') { refreshAnalysisData(); return; }
        if (tab === 'deals') { startDealScan(true); return; }
        if (tab === 'calendar') { await startCalScan(true); return; }
    }
    // 标题栏刷新按钮：转圈 + 出错兜底，按钮本身别卡在 loading 状态。
    async function runRefreshActiveTab(btn) {
        if (btn && btn.classList.contains('is-busy')) return;
        if (btn) btn.classList.add('is-busy');
        try {
            await refreshActiveTab();
        } catch (error) {
            console.warn('[SPC] 刷新当前页签失败', error);
            toast(t('refreshTabFailed'));
        } finally {
            if (btn) btn.classList.remove('is-busy');
        }
    }
    async function applyManualRateSetting() {
        const value = Number(settings.fxManual.value);
        if (!settings.fxManual.currency || !Number.isFinite(value) || value <= 0) {
            toast(t('fxBadValue'));
            syncPanelInputs();
            return false;
        }
        settings.fxMode = 'manual';
        settings = saveSettings(settings);
        // 表还没拿到（比如刚开页接口就挂了）就取一次；取到就直接在表上覆盖，不用再打接口。
        if (!fx.table) await loadRates(false);
        applyFxOverride();
        syncPanelInputs();
        refresh();
        toast(t('fxApplied'));
        return true;
    }
    function restoreAutoRate() {
        settings.fxMode = 'auto';
        settings = saveSettings(settings);
        applyFxOverride();
        syncPanelInputs();
        refresh();
        toast(t('fxAutoRestored'));
    }
    // 借鉴 STEAM多国汇率双向换算 的「用当前汇率预填」：先按当前生效表算出同口径数值，
    // 再走既有的手动汇率应用链路。绝不把手动值写进自动缓存键（老脚本的坑），
    // 手动汇率的唯一真源仍是 settings.fxManual。
    function fillCurrentManualRate() {
        if (!fx.table || !window.FxCore) { toast(t('fxFillFailed')); return false; }
        const cur = settings.fxManual.currency;
        const from = settings.fxManual.per === 'cur' ? cur : 'USD';
        const to = settings.fxManual.per === 'cur' ? 'USD' : cur;
        const value = convertCurrency(1, from, to, fx.table);
        if (!(value > 0)) { toast(t('fxFillFailed')); return false; }
        settings.fxManual = Object.assign({}, settings.fxManual, { value: String(Number(value.toPrecision(6))) });
        settings = saveSettings(settings);
        syncPanelInputs();
        return applyManualRateSetting();
    }

    // 换算统一走 FxCore（USD 枢纽表，方向语义在共享库里冻结）。
    function convertCurrency(amount, fromId, toId, rates) {
        return window.FxCore ? window.FxCore.convert(amount, fromId, toId, rates) : null;
    }

    function currencyById(id) {
        return CURRENCY_MAP.get(id) || CURRENCY_MAP.get('CNY');
    }
    // SGLV App Detail 库的 cny 字段恒为人民币等值。展示/导出前必须再换成用户选的本币，
    // 否则选美元当本币的人会看到「省 $88」其实省的是 88 元。
    function cnyToHome(cny) {
        if (cny == null || !Number.isFinite(Number(cny))) return null;
        if (settings.home === 'CNY') return Number(cny);
        return fx.rates ? convertCurrency(Number(cny), 'CNY', settings.home, fx.rates) : null;
    }
    /** 换成本币后按本币精度取整；换不出来就吐 null，别把人民币数值当本币写出去 */
    function homeMoney(cny) {
        const value = cnyToHome(cny);
        return value == null ? null : roundMoney(value, settings.home);
    }
    function formatMoney(amount, id) {
        const cur = currencyById(id);
        const digits = ZERO_DEC.has(id) ? 0 : 2;
        const body = Number(amount).toLocaleString('en-US', {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
        });
        return cur.symbol + body;
    }
    function roundMoney(amount, id) {
        const digits = ZERO_DEC.has(id) ? 0 : 2;
        const factor = 10 ** digits;
        return Math.round(Number(amount) * factor) / factor;
    }

    // 两种写法都要吃：符号在前（₹ 509、$7.19）和符号在后（140.000₫、445 руб.、40,49 zł）。
    // 数字体允许空格千分位（Rp 92 999、2 880₸），但只认普通空格 / NBSP / 窄 NBSP，
    // 不吃换行 —— 否则跨行会把两个价格粘成一个。
    const MONEY_RE = /(?:NZ\$|NT\$|HK\$|ARS\$|CDN\$|Mex\$|A\$|S\$|R\$|JP¥|CN¥|Rp|RM|TL|CHF|AED|SAR|₹|₺|₫|₱|฿|₩|₴|₸|₪|€|£|¥|￥|₽|zł|Kč|Ft|lei|\$)\s*\d(?:[\d., \u00a0\u202f]*\d)?|\d(?:[\d., \u00a0\u202f]*\d)?\s*(?:руб\.?|zł|Kč|Ft|lei|kr|TL|CHF|₺|₫|₸|₴|₪|€|£|₽|Rp)/gi;

    function tokenCurrency(token) {
        const text = String(token || '');
        const lang = (document.documentElement.lang || '').toLowerCase();
        for (const cur of CURRENCIES) {
            if (cur.id === 'CNY' && lang.startsWith('ja')) continue;
            if (cur.id === 'JPY' && !lang.startsWith('ja') && text.indexOf('¥') >= 0 && text.indexOf('JP') < 0 && text.indexOf('JPY') < 0) continue;
            // 同一符号多币种（kr）：页面语言对不上就跳过，猜错比不认更糟
            if (cur.langs && !cur.langs.some(code => lang.startsWith(code))) continue;
            if (cur.tokens.some(item => text.indexOf(item) >= 0)) return cur.id;
        }
        return null;
    }
    function tokenAmount(token, id) {
        const raw = String(token).replace(/[\s\u00a0\u202f]/g, '');
        if (ZERO_DEC.has(id)) {
            // 零小数位：点号、逗号一律是千分位
            const digits = raw.replace(/[^\d]/g, '');
            const whole = Number(digits);
            return digits && Number.isFinite(whole) ? whole : null;
        }
        let num = raw.replace(/[^\d.,]/g, '');
        if (!num) return null;
        const lastComma = num.lastIndexOf(',');
        const lastDot = num.lastIndexOf('.');
        if (lastComma >= 0 && lastDot >= 0) {
            // 两种分隔符都有：靠后的那个是小数点（1,234.56 或 1.234,56）
            if (lastComma > lastDot) num = num.replace(/\./g, '').replace(',', '.');
            else num = num.replace(/,/g, '');
        } else if (lastComma >= 0) {
            // 只有逗号：后接 1~2 位当小数点（49,90），否则当千分位（1,299）
            const tail = num.length - lastComma - 1;
            num = (tail === 1 || tail === 2) ? num.replace(',', '.') : num.replace(/,/g, '');
        } else if (lastDot >= 0) {
            // 只有点号：后接 3 位就是千分位（ARS 的 1.999 = 1999），
            // 否则当小数点（9.99）。Steam 没有三位小数的标价。
            const tail = num.length - lastDot - 1;
            if (tail === 3) num = num.replace(/\./g, '');
        }
        const value = Number(num);
        return Number.isFinite(value) ? value : null;
    }
    // Steam 商店页偶有只给数字不给符号的写法。全局变量里若挂着三位字母币种码就用，
    // 挂的是数字 ID 一律不认 —— 映射表不稳，猜错会把金额整体算歪。
    function pageCurrencyHint() {
        try {
            const host = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
            const info = host && host.g_rgWalletInfo;
            const code = info && (info.wallet_currency || info.currency);
            const text = typeof code === 'string' ? code.trim().toUpperCase() : '';
            return /^[A-Z]{3}$/.test(text) && CURRENCY_MAP.has(text) ? text : '';
        } catch (e) { return ''; }
    }
    // hint：整段文本认不出符号时的兜底币种（来自页面钱包信息）
    function parseMoneyTokens(text, hint) {
        const out = [];
        const source = String(text || '');
        for (const match of source.matchAll(MONEY_RE)) {
            const currency = tokenCurrency(match[0]) || hint || null;
            const amount = tokenAmount(match[0], currency);
            if (currency && amount != null) out.push({ currency, amount });
        }
        return out;
    }
    function priceSource(widget) {
        const label = widget.getAttribute('aria-label') || '';
        if (label.trim()) return label;
        const clone = widget.cloneNode(true);
        clone.querySelectorAll('[data-spc-fx]').forEach(node => node.remove());
        return clone.textContent || '';
    }
    function parsePriceWidget(widget) {
        if (!widget) return null;
        const source = priceSource(widget);
        const tokens = parseMoneyTokens(source, pageCurrencyHint());
        if (!tokens.length) return null;
        const discounted = widget.classList.contains('Discounted') || /%/.test(source);
        const pctMatch = source.match(/(\d+(?:\.\d+)?)\s*%/);
        const discountPct = pctMatch ? Number(pctMatch[1]) : 0;
        if (discounted && tokens.length >= 2) {
            return {
                currency: tokens[1].currency || tokens[0].currency,
                original: tokens[0].amount,
                final: tokens[1].amount,
                discountPct,
            };
        }
        const own = tokens.find(token => token.currency) || tokens[0];
        return { currency: own.currency, original: null, final: own.amount, discountPct: 0 };
    }

    function monthIndex(name) {
        const key = String(name || '').toLowerCase().slice(0, 3);
        return { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }[key] || 0;
    }
    // 整段文本必须就是日期。中文「10月26日」，英文「Oct 26」或「26 Oct」，可带年份。
    // loose=true 时额外接受「2027」「Q1 2027」「2027年第一季度」—— 只有接口的
    // release_date 用得上；日历 DOM 里出现一个「2027」不该被当成日期格子。
    function parseReleaseLabel(label, now, loose) {
        const text = String(label || '').trim();
        if (loose) {
            const yearOnly = text.match(/^(\d{4})\s*年?$/);
            if (yearOnly) {
                const year = Number(yearOnly[1]);
                return { label: text, month: 1, day: 1, ts: new Date(year, 0, 1).getTime(), approx: 'year' };
            }
            let q = 0;
            let qYear = 0;
            const qEn = text.match(/^Q([1-4])\s*,?\s*(\d{4})$/i) || text.match(/^(\d{4})\s*Q([1-4])$/i);
            if (qEn) {
                const qFirst = /^Q/i.test(text);
                q = Number(qFirst ? qEn[1] : qEn[2]);
                qYear = Number(qFirst ? qEn[2] : qEn[1]);
            } else {
                const qZh = text.match(/^(\d{4})\s*年\s*第?([一二三四1-4])季度$/);
                if (qZh) {
                    qYear = Number(qZh[1]);
                    q = { '一': 1, '二': 2, '三': 3, '四': 4 }[qZh[2]] || Number(qZh[2]);
                }
            }
            if (q >= 1 && q <= 4) {
                const quarter = (q - 1) * 3 + 1;
                return { label: text, month: quarter, day: 1, ts: new Date(qYear, quarter - 1, 1).getTime(), approx: 'quarter' };
            }
        }
        let month = 0;
        let day = 0;
        let year = 0;
        let match = text.match(/^(\d{1,2})月(\d{1,2})日$/);
        if (match) {
            month = Number(match[1]);
            day = Number(match[2]);
        } else {
            match = text.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?$/);
            if (match && monthIndex(match[1])) {
                month = monthIndex(match[1]);
                day = Number(match[2]);
                year = match[3] ? Number(match[3]) : 0;
            } else {
                match = text.match(/^(\d{1,2})\s+([A-Za-z]+)\.?(?:,?\s*(\d{4}))?$/);
                if (match && monthIndex(match[2])) {
                    day = Number(match[1]);
                    month = monthIndex(match[2]);
                    year = match[3] ? Number(match[3]) : 0;
                }
            }
        }
        if (!month || !day || month > 12 || day > 31) return null;
        const date = new Date(year || now.getFullYear(), month - 1, day);
        if (date.getMonth() !== month - 1) return null;
        date.setHours(0, 0, 0, 0);
        if (!year && date.getTime() < now.getTime() - 200 * DAY) date.setFullYear(date.getFullYear() + 1);
        return { label: text, month, day, ts: date.getTime() };
    }
    function startOfDay(date) {
        const copy = new Date(date.getTime());
        copy.setHours(0, 0, 0, 0);
        return copy.getTime();
    }

    function appIdFromHref(href) {
        const match = String(href || '').match(/\/app\/(\d+)/);
        return match ? match[1] : '';
    }
    function sectionFromHref(href) {
        const text = String(href || '');
        if (text.indexOf('__lastmonth') >= 0) return 'lastmonth';
        if (text.indexOf('__lastweek') >= 0) return 'lastweek';
        if (text.indexOf('__calendar') >= 0) return 'upcoming';
        return 'unknown';
    }
    function isPureDate(el, now) {
        return !!(el && el.nodeType === 1 && el.childElementCount === 0 && parseReleaseLabel(el.textContent, now));
    }
    // 日期标签只可能落在容器往下 2 层内（实测：天容器 > 日期 div），
    // 限制深度避免整页扫 div 变成 O(n²)。
    function countDateLabels(el, now, depth) {
        if (!el || !el.children || depth > 2) return 0;
        let count = 0;
        for (const child of el.children) {
            if (isPureDate(child, now)) count += 1;
            else count += countDateLabels(child, now, depth + 1);
        }
        return count;
    }
    function dateLabelCount(el, now) {
        if (!el || !el.querySelectorAll) return 0;
        return countDateLabels(el, now, 0);
    }
    function isDayColumn(el, now) {
        if (!el || !el.children) return false;
        let dates = 0;
        Array.from(el.children).forEach(child => {
            if (isPureDate(child, now)) dates += 1;
        });
        return dates === 1;
    }
    // 卡片归属哪一格：优先认「带日期的那一格」（实测天容器里直接子节点就是日期 div），
    // 认不到再退回卡片容器。统一成天容器，隐藏粒度才稳定。
    function tileOf(anchor, now) {
        let node = anchor;
        let fallback = null;
        for (let i = 0; i < 12 && node && node.parentElement; i++) {
            if (node !== anchor && isDayColumn(node, now)) return node;
            const parent = node.parentElement;
            if (parent === document.body || parent === document.documentElement) break;
            const parentDates = dateLabelCount(parent, now);
            const nodeDates = dateLabelCount(node, now);
            if (parentDates > 1 && nodeDates <= 1) break;
            if (!fallback
                && parent.querySelectorAll('a[href*="/app/"]').length > 1
                && nodeDates <= 1) {
                fallback = node;
            }
            node = parent;
        }
        return fallback || node || anchor;
    }
    function releaseNear(anchor, now) {
        let node = anchor;
        // 实测从卡片到日期要上溯 6~7 层（a → 卡片 → 列容器 → 天容器），
        // 留到 12 层抗 Steam 改结构。
        for (let depth = 0; depth < 12 && node; depth++) {
            let prev = node.previousElementSibling;
            while (prev) {
                if (prev.childElementCount === 0) {
                    const parsed = parseReleaseLabel(prev.textContent, now);
                    if (parsed) return parsed;
                }
                prev = prev.previousElementSibling;
            }
            node = node.parentElement;
        }
        return null;
    }

    // ── 愿望单成员表（新版日历页不再逐卡标「已在愿望单中」）────────────────────
    // 2026-12 实测：store.steampowered.com/personalcalendar 换成 SSR 新页，卡片只剩
    // 封面图（a 里连文字都没有），愿望单状态改由页面顶部的「愿望单中的游戏
    // 显示/隐藏/仅限」筛选承担 —— DOM 里再也读不到成员关系，flags.wishlist 恒为
    // false，于是预算、愿望单筛选、折扣雷达全部空转（点「扫描折扣」无反应）。
    // 这里改从同源 dynamicstore/userdata 的 rgWishlist 取成员表（带登录 Cookie），
    // 与 DOM 标记取并集：旧页有标记就照旧，新页靠这份表补上。
    const WISH_KEY = 'spc_wishlist_v1';
    const WISH_TTL = 6 * 60 * 60 * 1000;      // 成员表缓存 6 小时
    const WISH_RETRY_MS = 60 * 1000;          // 失败后 1 分钟内不再重试，避免刷新风暴
    const wishState = { ids: new Set(), at: 0, triedAt: 0, loading: false, loaded: false, error: '' };

    // 新版 SSR 页把登录态放在页面主世界的 UserConfig（steamid / logged_in）。
    function pageGlobal(name) {
        try {
            if (typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow[name] != null) return unsafeWindow[name];
        } catch (e) { /* 跨世界读取失败就退回沙箱 window */ }
        return typeof window !== 'undefined' ? window[name] : undefined;
    }
    // dynamicstore/userdata → 愿望单 appid 数组。形状不对返回 null（调用方按失败处理，
    // 不拿空表覆盖已有成员，否则一次接口抽风就会让整页愿望单标记消失 6 小时）。
    function wishlistIdsFrom(json) {
        if (!json || typeof json !== 'object') return null;
        const list = json.rgWishlist;
        if (!Array.isArray(list)) return null;
        return list.map(id => String(id)).filter(id => /^\d+$/.test(id));
    }
    // 与 DOM 标记取并集：只补 true，不把页面自己标出来的愿望单游戏抹掉。
    function applyWishlistSet(cards) {
        if (!wishState.ids.size) return cards;
        (cards || []).forEach(card => {
            if (card && card.flags && !card.flags.wishlist && wishState.ids.has(String(card.appId))) {
                card.flags.wishlist = true;
            }
        });
        return cards;
    }
    function ensureWishlist() {
        if (wishState.loading) return;
        if (!wishState.at) {
            const cached = readCacheEntry(WISH_KEY, WISH_TTL);
            if (cached && Array.isArray(cached.data)) {
                wishState.ids = new Set(cached.data.map(String));
                wishState.at = cached.at;
                wishState.loaded = true;
            }
        }
        if (wishState.loaded && wishState.at && Date.now() - wishState.at < WISH_TTL) return;
        if (wishState.triedAt && Date.now() - wishState.triedAt < WISH_RETRY_MS) return;
        const cfg = pageGlobal('UserConfig');
        if (cfg && cfg.logged_in === false) {
            wishState.error = 'not-logged-in';
            return;
        }
        wishState.triedAt = Date.now();
        wishState.loading = true;
        fetchWishlistData()
            .then(json => {
                const ids = wishlistIdsFrom(json);
                wishState.loading = false;
                if (!ids) {
                    wishState.error = 'no rgWishlist';
                    return;
                }
                wishState.ids = new Set(ids);
                wishState.at = Date.now();
                wishState.loaded = ids.length > 0;
                wishState.error = '';
                // 空表不落缓存：拿空多半是 Cookie/登录态问题，缓存 6 小时会把功能卡死；
                // 重试频率由 triedAt 兜底（60 秒一次），不会打爆接口
                if (ids.length) writeCache(WISH_KEY, ids);
                repaint();
            })
            .catch(error => {
                wishState.loading = false;
                wishState.error = String((error && error.message) || error);
            });
    }
    // 同源接口带 Cookie 才拿得到个人愿望单。GM 请求在个别管理器里可能不代发
    // Cookie（返回空 rgWishlist），空表时再用页面自己的 fetch 复核一次 ——
    // 同源 fetch 默认带 Cookie，实测能拿到完整 1400+ 条。
    function pageFetchJson(url) {
        try {
            const host = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            if (!host || typeof host.fetch !== 'function') return Promise.resolve(null);
            return host.fetch(url).then(resp => (resp && resp.ok ? resp.json() : null)).catch(() => null);
        } catch (e) {
            return Promise.resolve(null);
        }
    }
    function fetchWishlistData() {
        const url = 'https://store.steampowered.com/dynamicstore/userdata/';
        return gmFetch(url, 15000, { anonymous: false })
            .catch(() => null)
            .then(json => {
                const ids = wishlistIdsFrom(json);
                if (ids && ids.length) return json;
                return pageFetchJson(url).then(next => {
                    const nextIds = wishlistIdsFrom(next);
                    return (nextIds && nextIds.length) ? next : json;
                });
            });
    }

    // 卡片是后续功能的统一入口。区域价、史低写进 extra，不要再改这个形状。
    //
    // 实测 DOM（2026-10-25 个人日历页，zh-cn / INR 区）：
    //   · 卡片 = a[href*="/app/"][href*="snr=1_personalcalendar"]（该页 114 张，唯一游戏 70）
    //     href 尾段就是分区：__calendar 88 / __lastweek 10 / __lastmonth 16
    //   · 分区标题文案是「即将推出」「过去 7 天发行」「过去一个月发行」——别拿文案当判据
    //   · 价格在 .StoreSalePriceWidgetContainer：普通卡只有一个价格文本；
    //     打折卡带 aria-label「立省 20%。原价为 ₹1,034.00，折后为 ₹827.00。」→ 原价在前
    //   · 「已在愿望单中」是 svg + 文本；「在库中」是 <img alt="在库中"> + 文本
    //   · 即将推出一天的容器里，直接子节点就是「10月26日」这种日期 div
    //   · 同一游戏在「即将推出」可能有两张卡（抢先体验 + 正式发行），按 appId 去重
    function collectCards(now) {
        const anchors = document.querySelectorAll('a[href*="/app/"][href*="snr=1_personalcalendar"]');
        const cards = [];
        anchors.forEach(anchor => {
            if (anchor.closest('[data-spc-root]')) return;
            const href = anchor.getAttribute('href') || '';
            const appId = appIdFromHref(href);
            if (!appId) return;
            const section = sectionFromHref(href);
            const tile = tileOf(anchor, now);
            const priceRoot = (anchor.querySelector('.StoreSalePriceWidgetContainer')
                || tile.querySelector('.StoreSalePriceWidgetContainer'));
            const text = anchor.textContent || '';
            const statusAlt = /^(已在愿望单中|在库中|On Wishlist|In Library)$/;
            const alts = Array.from(anchor.querySelectorAll('img')).map(img => (img.getAttribute('alt') || '').trim());
            const name = alts.find(alt => alt && !statusAlt.test(alt)) || '';
            cards.push({
                appId,
                name,
                image: cardArt(anchor),
                href,
                section,
                release: section === 'upcoming' ? releaseNear(anchor, now) : null,
                flags: {
                    wishlist: text.indexOf('已在愿望单中') >= 0 || text.indexOf('On Wishlist') >= 0,
                    owned: text.indexOf('在库中') >= 0 || text.indexOf('In Library') >= 0,
                },
                price: parsePriceWidget(priceRoot),
                anchor,
                tile,
                priceRoot,
                extra: {},
            });
        });
        shareRelease(cards);
        shareFlags(cards);
        // 新版日历页 DOM 里没有愿望单标记，成员关系靠 ensureWishlist 的 rgWishlist 补
        applyWishlistSet(cards);
        shareIdentity(cards);
        return cards;
    }
    function cardArt(anchor) {
        const imgs = Array.from(anchor.querySelectorAll('img'));
        let best = '';
        let bestArea = 0;
        imgs.forEach(img => {
            const alt = (img.getAttribute('alt') || '').trim();
            if (/^(已在愿望单中|在库中|On Wishlist|In Library)$/.test(alt)) return;
            const src = img.currentSrc || img.src || img.getAttribute('src') || '';
            if (!src || src.indexOf('data:') === 0) return;
            const area = (img.naturalWidth || img.width || 1) * (img.naturalHeight || img.height || 1);
            if (!best || area > bestArea) {
                best = src;
                bestArea = area;
            }
        });
        return best;
    }
    function shareIdentity(cards) {
        const best = new Map();
        cards.forEach(card => {
            const prev = best.get(card.appId) || { name: '', image: '' };
            if (card.name && card.name.length > prev.name.length) prev.name = card.name;
            if (!prev.image && card.image) prev.image = card.image;
            best.set(card.appId, prev);
        });
        cards.forEach(card => {
            const meta = best.get(card.appId);
            if (!meta) return;
            if (meta.name) card.name = meta.name;
            if (meta.image) card.image = meta.image;
        });
    }
    function shareFlags(cards) {
        const wish = new Set();
        const owned = new Set();
        cards.forEach(card => {
            if (card.flags.wishlist) wish.add(card.appId);
            if (card.flags.owned) owned.add(card.appId);
        });
        cards.forEach(card => {
            if (wish.has(card.appId)) card.flags.wishlist = true;
            if (owned.has(card.appId)) card.flags.owned = true;
        });
    }
    function shareRelease(cards) {
        const found = new Map();
        cards.forEach(card => {
            if (card.section === 'upcoming' && card.release) found.set(card.appId, card.release);
        });
        cards.forEach(card => {
            if (card.section === 'upcoming' && !card.release && found.has(card.appId)) card.release = found.get(card.appId);
        });
    }

    function dayColumns(now) {
        const columns = [];
        const nodes = document.querySelectorAll('div');
        nodes.forEach(el => {
            if (el.closest('[data-spc-root]')) return;
            if (el.childElementCount !== 0) return;
            const text = el.textContent || '';
            if (text.length > 12) return;          // 日期文本很短，先挡掉大部分 div
            const parsed = parseReleaseLabel(text, now);
            if (!parsed || !el.parentElement) return;
            columns.push({ el, column: el.parentElement, release: parsed });
        });
        return columns;
    }

    function setFlag(el, name, on) {
        if (!el) return;
        if (on) {
            if (el.getAttribute(name) !== '1') el.setAttribute(name, '1');
        } else if (el.hasAttribute(name)) {
            el.removeAttribute(name);
        }
    }
    function applyView(cards, settings, now) {
        const today = startOfDay(now);
        const horizonEnd = today + Number(settings.horizonDays || 30) * DAY;
        const shouldHide = card => {
            if (settings.wishlistOnly && !card.flags.wishlist) return true;
            if (settings.horizonOn && card.section === 'upcoming' && card.release && card.release.ts > horizonEnd) return true;
            return false;
        };
        // 一个格子（tile）可能装着当天多款游戏。整格隐藏会连坐别的游戏，
        // 所以只有这一格所有卡片都要藏时才藏整格，否则只藏具体那张卡。
        const tileStats = new Map();
        cards.forEach(card => {
            if (!card.tile) return;
            let stat = tileStats.get(card.tile);
            if (!stat) { stat = { total: 0, hidden: 0 }; tileStats.set(card.tile, stat); }
            stat.total += 1;
            if (shouldHide(card)) stat.hidden += 1;
        });
        const hideNodes = new Set();
        cards.forEach(card => {
            if (card.anchor.getAttribute('data-spc-app') !== card.appId) card.anchor.setAttribute('data-spc-app', card.appId);
            if (card.anchor.getAttribute('data-spc-section') !== card.section) card.anchor.setAttribute('data-spc-section', card.section);
            setFlag(card.anchor, 'data-spc-wish', !!(settings.highlightWishlist && card.flags.wishlist));
            if (!shouldHide(card)) return;
            const stat = card.tile ? tileStats.get(card.tile) : null;
            if (stat && stat.hidden >= stat.total) hideNodes.add(card.tile);
            else hideNodes.add(card.anchor);
        });
        if (settings.horizonOn) {
            dayColumns(now).forEach(day => {
                if (day.release.ts <= horizonEnd) return;
                const target = dateLabelCount(day.column, now) > 1 ? day.el : day.column;
                hideNodes.add(target);
            });
        }
        document.querySelectorAll('[data-spc-hide]').forEach(el => {
            if (!hideNodes.has(el)) el.removeAttribute('data-spc-hide');
        });
        hideNodes.forEach(el => setFlag(el, 'data-spc-hide', true));
    }

    function shownPrice(card) {
        // 卡片只认页面自己解析出来的标价。区域价 / 史低不进这里 ——
        // 它们放在 crossState / lowState，改一个币种不该动到预算口径。
        return card.price || null;
    }
    function fxLabel(price, home, rates) {
        if (!price || price.final == null) return null;
        const final = convertCurrency(price.final, price.currency, home, rates);
        if (final == null) return null;
        const approx = t('approx');
        let strike = '';
        if (price.original != null && price.currency) {
            const original = convertCurrency(price.original, price.currency, home, rates);
            if (original != null && Math.abs(original - final) > 0.004) strike = formatMoney(original, home);
        }
        return { text: approx + ' ' + formatMoney(final, home), strike };
    }
    function lowLine(card, settings) {
        // 1.3.0 这里读的 card.extra.low 从来没被写过，所以卡片上的「史低」
        // 一次都没显示过。现在由 lowState 按 appid 供数（卡片每轮都会重建）。
        const low = lowState.get(String(card.appId)) || (card.extra && card.extra.low);
        if (!low || !(Number(low.amount) > 0)) return '';
        const price = shownPrice(card);
        const cur = low.currency || (price && price.currency) || settings.home;
        let text = t('histLow') + ' ' + formatMoney(low.amount, cur);
        if (settings.showFx && fx.rates && cur !== settings.home) {
            const converted = convertCurrency(low.amount, cur, settings.home, fx.rates);
            if (converted != null) text += ' ' + t('approx') + ' ' + formatMoney(converted, settings.home);
        }
        return text;
    }
    function annotationFor(card, settings) {
        const price = shownPrice(card);
        const label = settings.showFx && fx.rates ? fxLabel(price, settings.home, fx.rates) : null;
        const lowText = lowLine(card, settings);
        if ((!label || !label.text) && !lowText) return null;
        return { text: (label && label.text) || '', strike: (label && label.strike) || '', lowText };
    }
    function applyFx(cards, settings) {
        cards.forEach(card => {
            const host = card.priceRoot || card.tile;
            if (!host) return;
            const note = annotationFor(card, settings);
            let node = Array.from(host.children).find(el => el.hasAttribute && el.hasAttribute('data-spc-fx')) || null;
            if (!note) {
                if (node) node.remove();
                return;
            }
            const sig = note.strike + '|' + note.text + '|' + note.lowText;
            if (!node) {
                node = document.createElement('span');
                node.className = 'spc-fx';
                node.setAttribute('data-spc-fx', '1');
                host.appendChild(node);
            }
            if (node.getAttribute('data-sig') === sig) return;
            node.setAttribute('data-sig', sig);
            node.replaceChildren();
            // 现价先写，原价另起一行（<s> 在 CSS 里 display:block），别挤成一行
            if (note.text) node.appendChild(document.createTextNode(note.text));
            if (note.strike) {
                const struck = document.createElement('s');
                struck.textContent = note.strike;
                node.appendChild(struck);
            }
            if (note.lowText) {
                const low = document.createElement('span');
                low.className = 'spc-low';
                low.textContent = note.lowText;
                node.appendChild(low);
            }
        });
    }

    // 风险徽章画在卡片上：即将推出这一段才是「盲买」决策期，
    // 试玩版 / 疑似抢先体验 / 未正式发售都在这里才有用。
    // 徽章挂在卡片锚点上（不是价格容器），因为即将推出没有价格容器，
    // 挂到日期格上会把同一天的所有卡片串成一条。
    function riskBadges(card, now) {
        const out = [];
        const risk = riskState.rows.get(card.appId);
        if (risk) {
            if (risk.demos > 0) out.push({ text: t('riskDemo'), tone: 'good' });
            if (risk.earlyAccess === true) out.push({ text: t('riskEa'), tone: 'mid' });
            if (risk.comingSoon === true) out.push({ text: t('riskSoon'), tone: 'bad' });
        }
        if (card.section === 'upcoming' && card.release && card.release.ts > now) {
            out.push({ text: t('riskUnreleased'), tone: 'mute' });
        }
        return out;
    }
    function applyRisk(cards, now) {
        cards.forEach(card => {
            const host = card.anchor;
            if (!host) return;
            const badges = riskBadges(card, now);
            let node = Array.from(host.children).find(el => el.hasAttribute && el.hasAttribute('data-spc-risk')) || null;
            if (!badges.length) {
                if (node) node.remove();
                return;
            }
            const sig = badges.map(item => item.text + ':' + item.tone).join('|');
            if (!node) {
                node = document.createElement('span');
                node.className = 'spc-risk';
                node.setAttribute('data-spc-risk', '1');
                host.appendChild(node);
            }
            if (node.getAttribute('data-sig') === sig) return;
            node.setAttribute('data-sig', sig);
            node.replaceChildren();
            badges.forEach(item => {
                const badge = document.createElement('span');
                badge.className = 'spc-badge spc-badge-' + item.tone;
                badge.textContent = item.text;
                node.appendChild(badge);
            });
        });
    }

    // 步骤按 order 执行。view=20，fx=80。扩展数据放在 crossState / lowState，
    // 不要塞进 card.extra —— 卡片每轮 refresh 都会重建，写进去会丢。
    const steps = [];
    function ordered(list) {
        return list.slice().sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
    }
    function registerStep(step) {
        if (!step || !step.id) return;
        const at = steps.findIndex(item => item.id === step.id);
        if (at >= 0) steps.splice(at, 1, step);
        else steps.push(step);
    }
    registerStep({ id: 'view', order: 20, run: ctx => applyView(ctx.cards, ctx.settings, ctx.now) });
    registerStep({ id: 'fx', order: 80, run: ctx => applyFx(ctx.cards, ctx.settings) });
    registerStep({ id: 'risk', order: 85, run: ctx => applyRisk(ctx.cards, ctx.now) });

    // 面板槽按 order 排列。summary=10，view=20，calc=40。后注册的区块会插进已打开的面板。
    const slots = [];
    function mountSlots(replacedId) {
        if (!panelRoot) return;
        const body = panelRoot.querySelector('.spc-body');
        if (!body) return;
        if (replacedId) {
            const old = body.querySelector(`[data-spc-slot="${replacedId}"]`);
            if (old) old.remove();
        }
        ordered(slots).forEach(slot => {
            let section = body.querySelector(`[data-spc-slot="${slot.id}"]`);
            if (!section) {
                section = document.createElement('section');
                section.setAttribute('data-spc-slot', slot.id);
                section.innerHTML = slot.mount();
                if (slot.bind) slot.bind(section);
            }
            body.appendChild(section);
        });
    }
    function registerSlot(slot) {
        if (!slot || !slot.id) return;
        const at = slots.findIndex(item => item.id === slot.id);
        if (at >= 0) slots.splice(at, 1, slot);
        else slots.push(slot);
        mountSlots(at >= 0 ? slot.id : '');
        if (panelRoot) {
            const ctx = { cards: lastCards, settings, now: new Date(), fx, extra: {} };
            if (slot.update) slot.update(ctx);
        }
    }

    let settings = loadSettings();
    let panelRoot = null;
    let lastCards = [];

    const PICK_CARET = '<svg class="spc-pick-caret" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    function currencyPick(attr, selected) {
        const cur = currencyById(selected);
        return `<div class="spc-pick" ${attr} data-spc-value="${cur.id}"><button type="button" class="spc-pick-btn" aria-haspopup="listbox" aria-expanded="false">${curFlagHtml(cur.id, 18, 13, 6)}<span>${cur.label}</span>${PICK_CARET}</button></div>`;
    }
    function paintPick(el, id) {
        if (!el) return;
        const cur = currencyById(id);
        el.setAttribute('data-spc-value', cur.id);
        const btn = el.querySelector('.spc-pick-btn');
        if (!btn) return;
        btn.innerHTML = curFlagHtml(cur.id, 18, 13, 6) + '<span>' + cur.label + '</span>' + PICK_CARET;
    }
    // 比价区域芯片：区域表是常量，勾选状态每次从 settings 重新同步，
    // 避免「改完设置面板还显示旧勾选」这种不一致。
    function regionLabel(code) {
        const meta = REGION_META[code];
        if (!meta) return code;
        const zh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
        return meta.flag + ' ' + (zh ? meta.name : code);
    }
    function regionChipsHtml() {
        return Object.keys(REGION_META).map(code => {
            const on = (settings.crossRegions || []).indexOf(code) >= 0;
            return `<button type="button" class="spc-chip${on ? ' is-on' : ''}" data-spc-region="${code}" aria-pressed="${on}">${regionLabel(code)}</button>`;
        }).join('');
    }
    function syncRegionChips() {
        if (!panelRoot) return;
        const on = new Set(settings.crossRegions || []);
        panelRoot.querySelectorAll('[data-spc-region]').forEach(chip => {
            const active = on.has(chip.getAttribute('data-spc-region'));
            chip.classList.toggle('is-on', active);
            chip.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }
    function summaryText(cards) {
        const games = new Map();
        cards.forEach(card => {
            const prev = games.get(card.appId) || { wishlist: false, priced: false };
            prev.wishlist = prev.wishlist || card.flags.wishlist;
            prev.priced = prev.priced || !!card.price;
            games.set(card.appId, prev);
        });
        if (!games.size) return t('summaryEmpty');
        let wish = 0;
        let priced = 0;
        games.forEach(item => {
            if (item.wishlist) wish += 1;
            if (item.priced) priced += 1;
        });
        return t('summary', { n: games.size, w: wish, p: priced });
    }
    // 计算器金额：允许直接粘贴商店价格文本（₹ 1,299 / 1.234,56 / 1,234.56 / 12,99 / 1 234）。
    // 分隔符判据借鉴 steam-price-converter 的 extractAmount，但不照抄它「抓第一个数字」的写法：
    // 这里整段清理后再判，避免把价格旁边的其它数字当金额；解析不出来就返回 null，绝不硬凑 0。
    function parseCalcAmount(raw) {
        let s = String(raw == null ? '' : raw).trim();
        if (!s) return null;
        s = s.replace(/[^\d.,-]/g, '');
        if (!s || !/\d/.test(s) || s.indexOf('-') >= 0) return null;
        const dots = (s.match(/\./g) || []).length;
        const commas = (s.match(/,/g) || []).length;
        if (dots && commas) {
            // 最后出现的那个分隔符是小数点：1.234,56 → 1234.56；1,234.56 → 1234.56
            const decimal = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
            const thousands = decimal === ',' ? '.' : ',';
            s = s.split(thousands).join('').replace(decimal, '.');
        } else if (commas) {
            const parts = s.split(',');
            // 尾段 3 位或多个分组 → 千分位；1~2 位 → 小数
            const grouped = parts.length > 2 || parts[parts.length - 1].length === 3;
            s = grouped ? parts.join('') : parts[0] + '.' + parts.slice(1).join('');
        } else if (dots > 1) {
            const parts = s.split('.');
            const grouped = parts[parts.length - 1].length === 3;
            s = grouped ? parts.join('') : parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
        }
        const value = Number(s);
        return Number.isFinite(value) && value >= 0 ? value : null;
    }
    // 纯函数：交换换算方向，不动金额（金额仍是新方向的输入）。
    function swapCalcPair(from, to) {
        return { from: to, to: from };
    }
    // 纯函数：汇率摘要的数据模型，不碰 DOM，便于单测。
    function fxBriefModel(state, now) {
        const s = state || {};
        const warnings = Array.isArray(s.warnings) ? s.warnings : [];
        const loadedAt = Number(s.loadedAt) || 0;
        return {
            ok: !!s.table,
            anchor: s.anchor === 'spot' ? 'spot' : 'steam',
            source: s.source || '',
            loadedAt: loadedAt,
            ageMs: Math.max(0, (Number(now) || Date.now()) - loadedAt),
            stale: warnings.filter(w => w && w.reason === 'stale').length,
            rescued: !!((s.steam && s.steam.rescued) || (s.spot && s.spot.rescued)),
            manual: s.mode === 'manual' && !s.manualError,
        };
    }
    function fxBriefState() {
        return fxBriefModel({
            table: fx.table, anchor: fx.anchor, source: fx.source, loadedAt: fx.loadedAt,
            warnings: fx.warnings, steam: fx.steam, spot: fx.spot,
            mode: settings.fxMode, manualError: fx.manualError,
        }, Date.now());
    }
    // 换算页首屏只需要一行摘要：锚点 / 来源 / 多久前更新 / 快照救援 / 陈旧跳过数。
    // 双锚点明细仍在高级区的 fxStatus 里，一字未删。
    function fxBriefText() {
        const m = fxBriefState();
        if (!m.ok) return t('fxBriefDown');
        const anchor = m.manual ? t('fxManualMode') : (m.anchor === 'spot' ? t('fxAnchorSpot') : t('fxAnchorSteam'));
        const source = m.manual ? t('fxManualMode') : fxSourceLabel(m.source);
        const extra = (m.rescued ? ' · ' + t('fxRescuedShort') : '')
            + (m.stale ? ' · ' + t('fxStaleSkipped', { n: m.stale }) : '');
        return t('fxBrief', { anchor: anchor, source: source, age: ageText(m.loadedAt), extra: extra });
    }
    function calcSourceText() {
        const m = fxBriefState();
        if (!m.ok) return t('fxBriefDown');
        const source = m.manual ? t('fxManualMode') : (m.anchor === 'spot' ? t('fxAnchorSpot') : t('fxAnchorSteam'));
        return t('calcSource', { source: source, age: ageText(m.loadedAt) });
    }
    // 反向汇率单独一行：1 到币 ≈ ? 从币。走 USD 枢纽表反算，不拿正向结果取倒数硬凑。
    function reverseRateText() {
        if (!fx.rates) return t('fxDown');
        const value = convertCurrency(1, settings.calcTo, settings.calcFrom, fx.rates);
        if (value == null) return t('fxDown');
        return t('reverseRate', {
            to: settings.calcTo,
            value: currencyById(settings.calcFrom).symbol + value.toFixed(value >= 1 ? 4 : 6),
        });
    }
    // 三锚点对照（借鉴 steam-price-converter 的报价面板）：Steam 参考 / 即期牌价 / 当前生效。
    // 缺哪个就显示「—」，unknown≠0；手动汇率只影响「当前生效」这一行，不污染另外两张表。
    function fxCompareRows(from, to) {
        const tables = [
            { label: t('fxCompareSteam'), rates: fx.steam && fx.steam.rates },
            { label: t('fxCompareSpot'), rates: fx.spot && fx.spot.rates },
            { label: t('fxCompareActive'), rates: fx.rates },
        ];
        return tables.map(row => {
            const value = row.rates ? convertCurrency(1, from, to, row.rates) : null;
            return {
                label: row.label,
                text: value == null ? t('fxCompareNone') : currencyById(to).symbol + value.toFixed(value >= 1 ? 4 : 6),
            };
        });
    }
    function paintFxCompare() {
        if (!panelRoot) return;
        const head = panelRoot.querySelector('[data-spc-bind="fxCompareHead"]');
        if (head) {
            const headText = '1 ' + settings.calcFrom + ' ≈ ? ' + settings.calcTo;
            if (head.textContent !== headText) head.textContent = headText;
        }
        const host = panelRoot.querySelector('[data-spc-bind="fxCompare"]');
        if (!host) return;
        const rows = fxCompareRows(settings.calcFrom, settings.calcTo);
        const sig = rows.map(row => row.label + ':' + row.text).join('|');
        if (host.getAttribute('data-sig') === sig) return;
        host.setAttribute('data-sig', sig);
        host.replaceChildren();
        rows.forEach(row => {
            const line = document.createElement('div');
            line.className = 'spc-fx-compare-row';
            const name = document.createElement('span');
            name.textContent = row.label;
            const value = document.createElement('b');
            value.textContent = row.text;
            line.append(name, value);
            host.appendChild(line);
        });
    }
    function rateText() {
        if (!fx.rates) return t('fxDown');
        const value = convertCurrency(1, settings.calcFrom, settings.calcTo, fx.rates);
        if (value == null) return t('fxDown');
        const digits = value >= 1 ? 4 : 6;
        const shown = currencyById(settings.calcTo).symbol + value.toFixed(digits);
        return t('rate', { from: settings.calcFrom, value: shown });
    }
    function calcResult() {
        const amount = parseCalcAmount(settings.calcAmount);
        if (amount == null) return '—';
        const value = convertCurrency(amount, settings.calcFrom, settings.calcTo, fx.rates);
        if (value == null) return t('fxDown');
        return formatMoney(value, settings.calcTo);
    }
    // ── 跨区域比价 / 首发口碑：数据层 ────────────────────────────────────────
    // 只处理预算清单（近期发售 + 愿望单 + 有标价 + 未入库）这一批。
    // 即将推出的条目既没有价格也没有评测，比价和口碑都落不到它们身上。
    const crossState = { rows: new Map(), loading: false, done: 0, total: 0, error: '', at: 0, regions: [] };
    const reviewState = { rows: new Map(), loading: false, done: 0, total: 0, error: '', at: 0 };
    // 折扣雷达的结果只放内存 Map（dealState.rows）：不写 GM 缓存，避免半条
    // appdetails/appreviews 的残缺数据落盘；sort 是展示层的排序口径（rankRows 用）。
    // noTargets：点过「扫描折扣」但没有目标 —— 要留在面板上给反馈，不能像以前那样
    // 静默 return（用户看到的就是「点了没反应」）。
    const dealState = { rows: new Map(), loading: false, done: 0, total: 0, error: '', at: 0, sort: 'discount', filter: settings.dealFilter, noTargets: false, autoKey: '' };
    // ITAD 史低按 appid 存这里：卡片对象每次 refresh 都会重建，
    // 写进 card.extra 下一轮就被冲掉，所以状态必须活在卡片外面。
    const lowState = new Map();
    function syncLowState(rows) {
        lowState.clear();
        rows.forEach((rec, appid) => {
            if (!rec || !rec.lowest || !rec.lows) return;
            const low = rec.lows[rec.lowest.region];
            if (!low || !(Number(low.amount) > 0)) return;
            lowState.set(String(appid), {
                amount: Number(low.amount),
                currency: low.currency || rec.lowest.currency,
                region: rec.lowest.region,
            });
        });
    }

    // 读缓存时把写入时间一起带出来：直接命中缓存时，面板上的「多久前更新」
    // 要显示缓存的实际年龄，不能假装是刚刚取回来的。
    function readCacheEntry(key, ttl) {
        try {
            const raw = GM_getValue(key, null);
            if (raw && typeof raw === 'object' && raw.at && raw.data && (Date.now() - raw.at) < ttl) {
                return { data: raw.data, at: raw.at };
            }
        } catch (e) { /* ignore */ }
        return null;
    }
    function writeCache(key, data) {
        try { GM_setValue(key, { at: Date.now(), data }); } catch (e) { /* ignore */ }
    }
    // 缓存按 appid 对账：新进预算的游戏只补它自己，不用等 12 小时整批过期。
    // cached 里的 null 是「取过但没报价」，也算有记录；retry 时才重取。
    function reconcileCache(cached, ids, retry) {
        const base = new Map();
        if (cached && typeof cached === 'object' && !Array.isArray(cached)) {
            Object.keys(cached).forEach(id => base.set(String(id), cached[id]));
        }
        const missing = ids
            .map(String)
            .filter(id => !base.has(id) || (retry && base.get(id) == null));
        return { base, missing };
    }
    function ageText(stamp) {
        if (!stamp) return '';
        const minutes = Math.max(0, Math.round((Date.now() - stamp) / 60000));
        if (minutes < 2) return t('ageNow');
        if (minutes < 60) return t('ageMinutes', { n: minutes });
        const hours = Math.round(minutes / 60);
        if (hours < 24) return t('ageHours', { n: hours });
        return t('ageDays', { n: Math.round(hours / 24) });
    }
    function getItadKey() {
        try { return String(GM_getValue(ITAD_KEY_STORE, '') || '').trim(); } catch (e) { return ''; }
    }
    function itadRequest(method, url, body) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method,
                url,
                data: body == null ? undefined : JSON.stringify(body),
                headers: body == null ? {} : { 'Content-Type': 'application/json' },
                timeout: 15000,
                onload(resp) {
                    if (resp.status !== 200) { reject(new Error('HTTP ' + resp.status)); return; }
                    let data = resp.response;
                    if (data == null && resp.responseText) data = resp.responseText;
                    if (typeof data === 'string') {
                        try { data = JSON.parse(data); } catch (e) { reject(e); return; }
                    }
                    resolve(data);
                },
                onerror: () => reject(new Error('network')),
                ontimeout: () => reject(new Error('timeout')),
            });
        });
    }
    function itadParseStoreLow(data) {
        const byUuid = {};
        const list = Array.isArray(data) ? data : [];
        for (const row of list) {
            if (!row || !row.id) continue;
            const lows = Array.isArray(row.lows) ? row.lows : (row.low ? [row.low] : []);
            const pick = lows.find(item => item && item.shop && Number(item.shop.id) === ITAD_SHOP_STEAM) || lows[0];
            const amount = Number(pick && pick.price && pick.price.amount);
            const currency = pick && pick.price && pick.price.currency;
            if (!pick || !Number.isFinite(amount) || amount <= 0 || !currency) {
                byUuid[row.id] = { none: true };
                continue;
            }
            byUuid[row.id] = { amount, currency, cut: Number(pick.cut) || 0, date: pick.timestamp || '' };
        }
        return byUuid;
    }
    // ITAD 各区 Steam 商店史低：appid → itad_id 查一次，再按国家批量取 storelow。
    // 失败不阻塞比价（跨区现价照常显示），史低只是加分项。
    async function fetchItadLows(appids, countries) {
        const key = getItadKey() || ITAD_FALLBACK_KEY;
        const list = Array.from(appids).map(String);
        if (!key || !list.length || !countries.length) return null;
        const uuids = {};
        for (let i = 0; i < list.length; i += 200) {
            const chunk = list.slice(i, i + 200);
            const data = await itadRequest('POST',
                ITAD_BASE + '/lookup/id/shop/' + ITAD_SHOP_STEAM + '/v1?key=' + encodeURIComponent(key),
                chunk.map(id => 'app/' + id));
            for (const id of chunk) {
                const uuid = data && data['app/' + id];
                if (typeof uuid === 'string' && uuid) uuids[id] = uuid;
            }
        }
        const ids = Object.keys(uuids);
        if (!ids.length) return null;
        const out = {};
        for (const cc of countries) {
            for (let i = 0; i < ids.length; i += 200) {
                const chunk = ids.slice(i, i + 200).map(id => uuids[id]);
                const data = await itadRequest('POST',
                    ITAD_BASE + '/games/storelow/v2?key=' + encodeURIComponent(key)
                    + '&country=' + encodeURIComponent(cc) + '&shops=' + ITAD_SHOP_STEAM,
                    chunk);
                const parsed = itadParseStoreLow(data);
                for (const id of ids) {
                    const rec = parsed[uuids[id]];
                    if (!rec || rec.none) continue;
                    if (!out[id]) out[id] = {};
                    out[id][cc] = rec;
                }
            }
        }
        return out;
    }
    function crossRegions() {
        const list = (Array.isArray(settings.crossRegions) && settings.crossRegions.length
            ? settings.crossRegions
            : DEFAULTS.crossRegions).slice();
        // 本区是「省多少」的基准，没勾也必须查，否则比价列表只能干瞪眼
        const home = homeRegionCode();
        if (home && list.indexOf(home) < 0) list.push(home);
        return list.map(code => String(code).toUpperCase()).filter(code => REGION_META[code]);
    }
    // 多区报价走 SGLV App Detail Library：它已经处理了 cc= 被 Steam 忽略的币种校验、
    // 并发限流和缓存，这里只做结果归一。
    // force：库的缓存键只有 appid，不含区域集合 —— 区域变了必须绕过它，
    // 否则读到的是别的区的旧报价。
    async function loadCrossFor(appids, regions, onProgress, force) {
        const lib = (typeof window !== 'undefined' ? window.SGLVAppDetail : null);
        if (!lib || typeof lib.loadPrices !== 'function') throw new Error('SGLV App Detail 库未加载');
        const out = new Map();
        const list = Array.from(appids);
        let cursor = 0;
        const worker = async () => {
            for (;;) {
                const i = cursor++;
                if (i >= list.length) return;
                const appid = list[i];
                try {
                    const res = await lib.loadPrices(String(appid), {
                        regions,
                        useCache: !force,
                        force: !!force,
                    });
                    out.set(appid, normalizeCross(res, homeRegionCode()));
                } catch (e) {
                    out.set(appid, null);
                }
                if (onProgress) onProgress(out.size, list.length);
            }
        };
        await Promise.all(Array.from({ length: Math.min(CROSS_CONCURRENCY, list.length) }, worker));
        return out;
    }
    // 「本区」= 用户选的本币对应的区，而不是 cookie 里的账号区。
    // 两者经常不一致（账号在印度、本币设成人民币），用 cookie 会把省多少算反。
    function homeRegionCode() {
        const cur = currencyById(settings.home);
        const codes = Object.keys(REGION_META);
        const hit = codes.find(code => REGION_META[code].currency === cur.id);
        return hit || '';
    }
    function normalizeCross(res, homeCc) {
        if (!res) return null;
        const prices = (res.prices || [])
            .filter(p => p && !p.free && Number(p.price) > 0 && p.cny != null && Number.isFinite(Number(p.cny)))
            .map(p => ({
                region: p.region,
                name: (REGION_META[p.region] || {}).name || p.region,
                flag: (REGION_META[p.region] || {}).flag || '',
                currency: p.currency,
                price: Number(p.price),
                cny: Number(p.cny),
                discount: Number(p.discount) || 0,
            }))
            .sort((a, b) => a.cny - b.cny);
        if (!prices.length) return null;
        const userRegion = res.userRegion || homeCc || 'CN';
        // 优先用用户选的本币区；那边没报价才退回账号区
        const home = prices.find(p => p.region === homeCc)
            || prices.find(p => p.region === userRegion)
            || null;
        const lowest = prices[0];
        const savedCny = home ? home.cny - lowest.cny : null;
        const savedPct = home && home.cny > 0 ? Math.round((1 - lowest.cny / home.cny) * 100) : null;
        return { prices, home, lowest, savedCny, savedPct, userRegion };
    }
    // 改本币只影响「哪个区算本区」，原始价都在 rec.prices 里，本地重算即可，
    // 不要为了换本币再去打一遍接口（库缓存键不含本币，force 还会击穿 24h 磁盘缓存）。
    function rehomeCross() {
        if (!crossState.rows.size) return;
        const homeCc = homeRegionCode();
        const next = new Map();
        crossState.rows.forEach((rec, appid) => {
            if (!rec || !Array.isArray(rec.prices) || !rec.prices.length) {
                next.set(appid, rec);
                return;
            }
            const rebuilt = normalizeCross({ userRegion: rec.userRegion, prices: rec.prices }, homeCc);
            if (rebuilt) {
                rebuilt.lows = rec.lows;
                next.set(appid, rebuilt);
            } else {
                next.set(appid, rec);
            }
        });
        crossState.rows = next;
        syncLowState(next);
        const regions = crossState.regions && crossState.regions.length ? crossState.regions : crossRegions();
        writeCache(CROSS_KEY, { regions: regions.slice(), rows: Object.fromEntries(next) });
    }
    // 好评率：Steam 官方 appreviews 摘要接口。未上市游戏返回 404，按「没评测」处理。
    async function loadReviewsFor(appids, onProgress) {
        const out = new Map();
        const list = Array.from(appids);
        let cursor = 0;
        const worker = async () => {
            for (;;) {
                const i = cursor++;
                if (i >= list.length) return;
                const appid = list[i];
                try {
                    const base = 'https://store.steampowered.com/appreviews/' + appid
                        + '?json=1&purchase_type=all&num_per_page=0&language=all';
                    const settled = await Promise.allSettled([
                        steamStoreChannel.run(() => gmFetch(base)),
                        steamStoreChannel.run(() => gmFetch(base + '&filter=recent')),
                    ]);
                    const allData = settled[0].status === 'fulfilled' ? settled[0].value : null;
                    const recentData = settled[1].status === 'fulfilled' ? settled[1].value : null;
                    const qs = allData && allData.query_summary;
                    if (!qs || !qs.total_reviews) {
                        out.set(appid, { empty: true });
                    } else {
                        const rqs = recentData && recentData.query_summary;
                        out.set(appid, {
                            score: Math.round((Number(qs.total_positive) / Number(qs.total_reviews)) * 100),
                            total: Number(qs.total_reviews),
                            recentScore: rqs && rqs.total_reviews
                                ? Math.round((Number(rqs.total_positive) / Number(rqs.total_reviews)) * 100)
                                : null,
                            recentTotal: rqs ? Number(rqs.total_reviews) || 0 : 0,
                            desc: qs.review_score_desc || '',
                        });
                    }
                } catch (e) {
                    out.set(appid, { empty: true });
                }
                if (onProgress) onProgress(out.size, list.length);
            }
        };
        await Promise.all(Array.from({ length: Math.min(REVIEW_CONCURRENCY, list.length) }, worker));
        return out;
    }
    // 口碑：手动（按钮）或自动（reviewOn）都走这一个入口。
    // 缓存按 appid 对账，只补没取过的款；force 时整批重取。
    function startReviews(force) {
        if (reviewState.loading) return;
        const rows = budgetRows(lastCards);
        if (!rows.length) return;
        const ids = rows.map(row => row.appId);
        const cached = force ? null : readCacheEntry(REVIEW_KEY, REVIEW_TTL);
        const { base, missing } = reconcileCache(cached && cached.data, ids, false);
        if (!missing.length) {
            reviewState.rows = base;
            reviewState.at = cached ? cached.at : Date.now();
            reviewState.error = '';
            repaint();
            return;
        }
        reviewState.loading = true;
        reviewState.total = missing.length;
        reviewState.done = 0;
        reviewState.error = '';
        repaint();
        loadReviewsFor(missing, (done, total) => {
            reviewState.done = done;
            reviewState.total = total;
            repaint();
        }).then(map => {
            map.forEach((rec, appid) => base.set(String(appid), rec));
            reviewState.rows = base;
            reviewState.loading = false;
            reviewState.at = Date.now();
            writeCache(REVIEW_KEY, Object.fromEntries(base));
            repaint();
        }).catch(() => {
            reviewState.loading = false;
            reviewState.error = 'review';
            repaint();
        });
    }
    function ensureReviews(cards) {
        if (!settings.reviewOn) return;
        if (reviewState.loading || reviewState.error) return;
        const rows = budgetRows(cards);
        if (!rows.length) return;
        // 已经有结果、且没有新款 → 什么都不做（否则每次 DOM 变动都重算）
        if (reviewState.at && !rows.some(row => !reviewState.rows.has(String(row.appId)))) return;
        startReviews(false);
    }
    // 跨区比价：自动（crossOn）只在有新款时才补；按钮触发不看开关。
    function ensureCross(rows) {
        if (!settings.crossOn) return;
        if (!rows || !rows.length) return;
        if (crossState.loading || crossState.error) return;
        if (crossState.at && !rows.some(row => !crossState.rows.has(String(row.appId)))) return;
        startCrossCompare();
    }
    function startCrossCompare(options) {
        const opts = options || {};
        if (crossState.loading) return;
        const rows = budgetRows(lastCards);
        if (!rows.length) return;
        const regions = crossRegions();
        if (!regions.length) return;
        const ids = rows.map(row => String(row.appId));
        const cached = opts.force ? null : readCacheEntry(CROSS_KEY, CROSS_TTL);
        const cachedRows = cached ? cached.data : null;
        const sameRegions = !!(cachedRows && Array.isArray(cachedRows.regions)
            && cachedRows.regions.join(',') === regions.join(','));
        const { base, missing } = reconcileCache(sameRegions ? cachedRows.rows : null, ids, !!opts.retry);
        if (!missing.length) {
            crossState.rows = base;
            crossState.at = cached ? cached.at : Date.now();
            crossState.error = '';
            // 记住这批结果实际用了哪些区，改本币本地重算时不能把没查过的区写进缓存
            crossState.regions = Array.isArray(cachedRows && cachedRows.regions)
                ? cachedRows.regions.slice() : regions.slice();
            syncLowState(base);
            repaint();
            return;
        }
        crossState.loading = true;
        crossState.done = 0;
        crossState.total = missing.length;
        crossState.error = '';
        repaint();
        // 区域集合变了就不能用库里的缓存（键不含区域），必须整批重取一次
        loadCrossFor(missing, regions, (done, total) => {
            crossState.done = done;
            crossState.total = total;
            repaint();
        }, opts.force || !sameRegions).then(map => {
            map.forEach((rec, appid) => base.set(String(appid), rec));
            crossState.rows = base;
            crossState.loading = false;
            crossState.at = Date.now();
            crossState.regions = regions.slice();
            syncLowState(base);
            writeCache(CROSS_KEY, { regions, rows: Object.fromEntries(base) });
            repaint();
            // 史低是加分项：失败只记一笔，不影响上面的比价结果
            fetchItadLows(ids, regions).then(lows => {
                if (!lows) return;
                base.forEach((rec, appid) => {
                    if (!rec || !lows[appid]) return;
                    rec.lows = lows[appid];
                });
                syncLowState(base);
                writeCache(CROSS_KEY, { regions, rows: Object.fromEntries(base) });
                repaint();
            }).catch(() => { /* 史低取不到就算了 */ });
        }).catch(error => {
            crossState.loading = false;
            crossState.error = String((error && error.message) || error);
            repaint();
        });
    }
    // 在 slot.update 里被调用时不能同步 refresh（会递归），所以统一走这个闸门
    function repaint() {
        if (!applying) refresh();
    }

    // ── 风险信息：试玩版 / 疑似抢先体验 / 未正式发售 ────────────────────────
    // 数据源是 Steam 官方 api/appdetails（免鉴权）。实测：
    //   · 不支持批量：appids=1,2,3 → HTTP 400；重复 appids 参数只认最后一个
    //     → 只能一 appid 一请求，70 款并发 5 大约 5 秒，所以走手动触发 + 12h 缓存
    //   · filters 参数会把 demos 过滤掉，用全量请求
    //   · demos 覆盖不全（70 款里 38 款有），所以只能标「有试玩版」，不能标「没有」
    //   · 没有 is_early_access 字段，categories 里也没有抢先体验分类
    //     （category 36 是 Online PvP，不是抢先体验，别踩）
    //
    // 抢先体验只能推断：日历「即将推出」给的是未来某天，而 appdetails 记录的首次
    // 发行日更早，说明这是抢先体验首测之后的又一次发售。
    // 实测 44 个即将推出条目里命中 8 个，与商店页的抢先体验标签交叉验证 8/8 一致；
    // 漏报的是「一上来就以抢先体验首发」的游戏（appdetails 首发日也在未来）。
    // 所以措辞统一用「疑似」。
    const riskState = { rows: new Map(), loading: false, done: 0, total: 0, error: '', at: 0, failed: 0 };

    function uniqueAppIds(cards) {
        const seen = new Set();
        const out = [];
        cards.forEach(card => {
            if (!card.appId || seen.has(card.appId)) return;
            seen.add(card.appId);
            out.push(card.appId);
        });
        return out;
    }
    // appdetails 的 release_date.date 形如 "Dec 1, 2026"，也可能只有年份
    // （"2027"）或季度（"Q1 2027"）。宽松解析只用在接口数据上，
    // 日历 DOM 那边仍然只认完整日期，免得把「2027」当成日期格子。
    function detailTs(dateText, now) {
        const parsed = parseReleaseLabel(dateText, now, true);
        return parsed
            ? { ts: parsed.ts, approx: parsed.approx || 'day' }
            : { ts: null, approx: 'day' };
    }
    async function loadRiskFor(appids, onProgress) {
        const out = new Map();
        const list = Array.from(appids);
        let cursor = 0;
        const worker = async () => {
            for (;;) {
                const i = cursor++;
                if (i >= list.length) return;
                const appid = list[i];
                try {
                    const url = 'https://store.steampowered.com/api/appdetails?appids='
                        + encodeURIComponent(appid) + '&l=english&cc=us';
                    const json = await steamStoreChannel.run(() => gmFetch(url));
                    const entry = json && json[appid];
                    const data = entry && entry.success ? entry.data : null;
                    if (!data) {
                        out.set(appid, { empty: true });
                    } else {
                        const demos = Array.isArray(data.demos) ? data.demos : [];
                        const rel = data.release_date || {};
                        const stamp = detailTs(rel.date, new Date());
                        out.set(appid, {
                            name: data.name || '',
                            demos: demos.length,
                            demoIds: demos.map(item => item && item.appid).filter(Boolean),
                            releaseDate: rel.date || '',
                            comingSoon: !!rel.coming_soon,
                            releaseTs: stamp.ts,
                            releaseApprox: stamp.approx,
                        });
                    }
                } catch (e) {
                    // 429/超时/断网是非权威失败：标 failed 不进缓存，下次扫描重试；
                    // empty 只留给「接口正常返回但没有数据」，两种含义不能混。
                    out.set(appid, { failed: true });
                }
                if (onProgress) onProgress(out.size, list.length);
            }
        };
        await Promise.all(Array.from({ length: Math.min(RISK_CONCURRENCY, list.length) }, worker));
        return out;
    }
    // 每个 appId 在「即将推出」里出现的最早日期
    function upcomingEarliest(cards) {
        const map = new Map();
        cards.forEach(card => {
            if (card.section !== 'upcoming' || !card.release) return;
            const prev = map.get(card.appId);
            if (prev == null || card.release.ts < prev) map.set(card.appId, card.release.ts);
        });
        return map;
    }
    // 疑似抢先体验：日历日期比 appdetails 记录的首次发行日晚 EA_GAP_DAYS 天以上。
    // 发行日只有年份/季度时不做判断 —— 拿 1 月 1 日当发行日会把正常游戏误标成抢先体验。
    function judgeEarlyAccess(detail, calendarTs) {
        if (!detail || detail.empty || detail.releaseTs == null || calendarTs == null) return null;
        if (detail.releaseApprox && detail.releaseApprox !== 'day') return null;
        return Math.round((calendarTs - detail.releaseTs) / DAY) >= EA_GAP_DAYS;
    }
    function riskRecord(detail, calendarTs) {
        const base = detail && !detail.empty ? detail : null;
        return {
            name: base ? base.name : '',
            demos: base ? base.demos : 0,
            demoIds: base ? base.demoIds : [],
            releaseDate: base ? base.releaseDate : '',
            comingSoon: base ? base.comingSoon : false,
            releaseTs: base ? base.releaseTs : null,
            releaseApprox: base ? (base.releaseApprox || 'day') : 'day',
            earlyAccess: judgeEarlyAccess(base, calendarTs),
        };
    }
    // 风险扫描手动触发：请求量比口碑大，不自动跑。
    // 缓存按 appid 对账（1.3.0 的命中判断把 rows 当数组比，永远不命中，
    // 结果每次点都是全量重扫 —— 这里一并修掉）。
    function startRiskScan(force) {
        if (riskState.loading) return;
        const ids = uniqueAppIds(lastCards).map(String);
        if (!ids.length) return;
        const cached = force ? null : readCacheEntry(RISK_KEY, RISK_TTL);
        const cacheRows = cached && cached.data && cached.data.rows && typeof cached.data.rows === 'object'
            ? cached.data.rows : null;
        const { base, missing } = reconcileCache(cacheRows, ids, false);
        if (!missing.length) {
            riskState.rows = base;
            riskState.failed = 0;
            riskState.at = cached ? cached.at : Date.now();
            riskState.error = '';
            repaint();
            return;
        }
        riskState.loading = true;
        riskState.done = 0;
        riskState.total = missing.length;
        riskState.error = '';
        riskState.failed = 0;
        repaint();
        const calendar = upcomingEarliest(lastCards);
        loadRiskFor(missing, (done, total) => {
            riskState.done = done;
            riskState.total = total;
            repaint();
        }).then(map => {
            let failed = 0;
            map.forEach((detail, appid) => {
                // 失败款不进 rows 也不进缓存：下次扫描按 appid 对账时会自然重试
                if (detail && detail.failed) { failed += 1; return; }
                base.set(String(appid), riskRecord(detail, calendar.get(appid)));
            });
            const rows = Object.fromEntries(base);
            const cacheIds = Object.keys(rows);
            riskState.rows = base;
            riskState.failed = failed;
            riskState.loading = false;
            riskState.at = Date.now();
            writeCache(RISK_KEY, { ids: cacheIds, rows });
            repaint();
        }).catch(error => {
            riskState.loading = false;
            riskState.error = String((error && error.message) || error);
            repaint();
        });
    }

    // ── 折扣雷达：即将推出 × 愿望单 ─────────────────────────────────────────
    // 目标口径来自 deal-radar 的 pickWishlistTargets（upcoming × wishlist，同 appId
    // 去重、最多 30 款）。取数一 appid 两条并联（appdetails 不支持批量，一个一条）：
    //   · appdetails?filters=price_overview —— 官方现价与折扣
    //   · appreviews?json=1 —— 好评摘要
    // Promise.allSettled 让一边挂了另一边照样出数；两条全挂才算失败，失败款不进
    // 内存缓存（dealState.rows），下次扫描自然重试。不写 GM 缓存：半条价格/口碑的
    // 残缺数据不该落盘，关页重扫更干净。请求全走 steamStoreChannel 限流。
    const DealRadar = (typeof window !== 'undefined' && window.DealRadar) ? window.DealRadar : null;

    function dealTargets(cards) {
        return DealRadar && cards ? DealRadar.pickWishlistTargets(cards) : [];
    }

    // 折扣行渲染时的名称 / 封面兜底：扫描可能在卡片水合完成前就开始，
    // dealState.rows 里冻结的 name 可能还是 appId；这里用当前页面的卡片元数据
    // 覆盖，顺便补上 pickWishlistTargets 形状里没有的封面。
    function cardMetaMap(cards) {
        const map = new Map();
        (cards || []).forEach(card => {
            const id = String((card && card.appId) || '');
            if (!id) return;
            const prev = map.get(id) || { name: '', image: '' };
            if (!prev.name && card.name) prev.name = String(card.name);
            if (!prev.image && card.image) prev.image = String(card.image);
            map.set(id, prev);
        });
        return map;
    }

    // 一次 appdetails + appreviews 的响应合并成一条缓存记录（deal-radar 行形状）。
    // 两条响应都解析不出东西才返回 null —— 调用方按失败处理，不进缓存。
    function dealRecord(target, detailJson, reviewJson) {
        const deal = DealRadar.parseAppdetails(detailJson);
        const review = DealRadar.parseAppreviews(reviewJson);
        if (!deal && !review) return null;
        return DealRadar.buildRow(target, deal || undefined, review || undefined);
    }

    // Steam 英文评测摘要 → 本币文案，叫法照官方商店；没见过的描述原样透传，
    // 空描述按「还没有评测」处理。双语映射放脚本侧是 deal-radar 的既定分工。
    const SCORE_DESC_KEYS = {
        'Overwhelmingly Positive': 'scoreOver',
        'Very Positive': 'scoreVery',
        'Positive': 'scorePos',
        'Mostly Positive': 'scoreMostly',
        'Mixed': 'scoreMixed',
        'Mostly Negative': 'scoreMostlyNeg',
        'Negative': 'scoreNeg',
        'Very Negative': 'scoreVeryNeg',
        'Overwhelmingly Negative': 'scoreOverNeg',
    };
    function scoreDescText(desc) {
        const text = String(desc || '');
        const key = SCORE_DESC_KEYS[text];
        return key ? t(key) : (text || t('reviewNone'));
    }

    // 折扣行口碑的语气分档：好评绿 / 褒贬不一黄 / 差评红 / 还没有评测压暗。
    // 之前「还没有评测」和好评一样是亮绿粗体，跟折扣徽标抢戏；它不是利好，应该退到背景里。
    const REVIEW_TONE = {
        'Overwhelmingly Positive': 'good',
        'Very Positive': 'good',
        'Positive': 'good',
        'Mostly Positive': 'mid',
        'Mixed': 'mid',
        'Mostly Negative': 'bad',
        'Negative': 'bad',
        'Very Negative': 'bad',
        'Overwhelmingly Negative': 'bad',
    };
    function reviewTone(desc, totalReviews) {
        if (!(Number(totalReviews) > 0)) return 'none';
        return REVIEW_TONE[String(desc || '')] || 'none';
    }

    // 汇总视图：items 是「已取到记录」的行，挂上换算好的本币价 homeAmount
    // （priceFinal 是「分」，先除 100 再换汇；换不出汇率时留 null，界面退回原币）
    // 与好评标签。missing = 没有记录的款（没扫过或两条请求全挂）。
    function dealView(targets, cardMeta) {
        const items = [];
        let missing = 0;
        let discounted = 0;
        let discountSum = 0;
        (targets || []).forEach(target => {
            const rec = dealState.rows.get(String(target.appId));
            if (!rec) { missing += 1; return; }
            const amount = rec.priceFinal == null ? null : rec.priceFinal / 100;
            const homeAmount = amount == null
                ? null
                : convertCurrency(amount, rec.ccy, settings.home, fx.rates);
            if (rec.discounted) { discounted += 1; discountSum += rec.discountPct || 0; }
            const meta = cardMeta && cardMeta.get(String(target.appId));
            const cachedName = String(rec.name || '');
            const name = cachedName && cachedName !== String(rec.appId)
                ? cachedName
                : ((meta && meta.name) || cachedName || String(rec.appId));
            items.push(Object.assign({}, rec, {
                name,
                image: (meta && meta.image) || rec.image || '',
                homeAmount,
                reviewLabel: scoreDescText(rec.scoreDesc),
                reviewTone: reviewTone(rec.scoreDesc, rec.totalReviews),
            }));
        });
        return {
            items,
            discounted,
            missing,
            avgDiscount: discounted ? Math.round(discountSum / discounted) : 0,
        };
    }

    // 排序走 deal-radar 的 rankRows（返回新数组，不改原数组）；
    // 展示口径记在 dealState.sort，面板里三个按钮切。
    function dealSortItems(items) {
        return DealRadar.rankRows(items || [], dealState.sort);
    }

    // 折扣力度筛选（返回新数组，不改原数组）：与排序同级的展示层口径。
    // 'all' 全部 / 'deal' 仅折扣 / 'd50' ≥50% / 'd80' ≥80%；非法值回落全部。
    // 阈值行必须同时满足 discounted（有折扣且有标价），光有折扣数字不算。
    function dealFilterItems(items, filter) {
        const list = (items || []).slice();
        if (filter === 'deal') return list.filter(item => item && item.discounted);
        if (filter === 'd50') return list.filter(item => item && item.discounted && (item.discountPct || 0) >= 50);
        if (filter === 'd80') return list.filter(item => item && item.discounted && (item.discountPct || 0) >= 80);
        return list;
    }

    // 一批目标并发扫（DEAL_CONCURRENCY 个 worker 消费同一张单子），
    // 每个 appid 的两条请求都从 steamStoreChannel 走，天然限流。
    async function loadDealsFor(targets, onProgress) {
        const out = new Map();
        const list = targets.slice();
        let cursor = 0;
        const worker = async () => {
            while (cursor < list.length) {
                const target = list[cursor];
                cursor += 1;
                const appid = String(target.appId);
                const priceUrl = 'https://store.steampowered.com/api/appdetails?appids='
                    + encodeURIComponent(appid) + '&filters=price_overview';
                const reviewUrl = 'https://store.steampowered.com/appreviews/'
                    + encodeURIComponent(appid) + '?json=1&purchase_type=all&num_per_page=0&language=all';
                const [priceRes, reviewRes] = await Promise.allSettled([
                    steamStoreChannel.run(() => gmFetch(priceUrl)),
                    steamStoreChannel.run(() => gmFetch(reviewUrl)),
                ]);
                const rec = dealRecord(
                    target,
                    priceRes.status === 'fulfilled' ? priceRes.value : null,
                    reviewRes.status === 'fulfilled' ? reviewRes.value : null,
                );
                out.set(appid, rec || { failed: true });
                if (onProgress) onProgress(out.size, list.length, appid, rec);
            }
        };
        await Promise.all(Array.from({ length: Math.min(DEAL_CONCURRENCY, list.length) }, () => worker()));
        return out;
    }

    function startDealScan(force) {
        if (dealState.loading) return;
        // 库没挂上时给错误，而不是当成「没有目标」骗人
        if (!DealRadar) {
            dealState.error = 'deal-radar lib missing';
            repaint();
            return;
        }
        const targets = dealTargets(lastCards);
        if (!targets.length) {
            // 以前这里直接 return，按钮点下去毫无反馈。现在把「没有目标」留在
            // 面板上（paintDeals 会说明是愿望单没取到，还是页面筛选把愿望单游戏藏了）。
            dealState.noTargets = true;
            dealState.error = '';
            repaint();
            return;
        }
        dealState.noTargets = false;
        const missing = force
            ? targets
            : targets.filter(item => !dealState.rows.has(String(item.appId)));
        if (!missing.length) {
            dealState.error = '';
            repaint();
            return;
        }
        dealState.loading = true;
        dealState.done = 0;
        dealState.total = missing.length;
        dealState.error = '';
        repaint();
        let lastPaint = 0;
        loadDealsFor(missing, (done, total, appid, rec) => {
            dealState.done = done;
            dealState.total = total;
            // 实时汇总：一条到手就进内存，扫描中也能看到已出折扣与列表逐条长出来
            if (rec && !rec.failed) dealState.rows.set(String(appid), rec);
            // 进度重绘节流：每 300ms 一次，避免五路并发时列表疯狂重建
            const now = Date.now();
            if (now - lastPaint >= 300 || done >= total) {
                lastPaint = now;
                repaint();
            }
        }).then(map => {
            map.forEach((rec, appid) => {
                if (!rec || rec.failed) return;
                dealState.rows.set(String(appid), rec);
            });
            dealState.loading = false;
            dealState.at = Date.now();
            dealState.error = '';
            repaint();
        }).catch(error => {
            dealState.loading = false;
            dealState.error = String((error && error.message) || error);
            repaint();
        });
    }

    // 自动扫描（浮窗加载 / 「预算」页 dealsOn）与手动按钮共用的入口。
    // autoKey 记住「这一组目标已经自动扫过」：失败款不会被每一轮 refresh 反复重试，
    // 新目标出现（愿望单晚到 / 页面筛选切回）才换 key 再扫。手动按钮仍可整批重扫。
    function ensureDeals(cards) {
        if (!settings.dealsOn) { dealState.autoKey = ''; return; }
        if (dealState.loading) return;
        const targets = dealTargets(cards);
        if (!targets.length) return;
        const key = targets.map(item => String(item.appId)).sort().join(',');
        if (dealState.autoKey === key) return;
        dealState.autoKey = key;
        if (dealState.at && !targets.some(item => !dealState.rows.has(String(item.appId)))) return;
        startDealScan(false);
    }

    // 空结果该说哪句话：没点过 → 操作提示；点过但没目标 → 分两种原因
    //   · 愿望单已知（缓存/接口拿到了，或 DOM 自己标出了愿望单游戏）→ 页面筛选把
    //     愿望单游戏藏起来了（新版日历默认「隐藏」时就是这样）
    //   · 愿望单未知（接口没取到）→ 老实说没拿到愿望单，别把锅甩给用户
    function dealNoticeKey(state, cards, wishKnown) {
        if (!state || state.at) return 'dealsHint';
        if (!state.noTargets) return 'dealsHint';
        const hasWish = (cards || []).some(card => card.flags && card.flags.wishlist);
        return (wishKnown || hasWish) ? 'dealsNoTargets' : 'dealsNoWishlist';
    }

    // ── 购物车桥接：折扣雷达 → 购物车 / 暂存箱（与购物车增强 SCE 互通）─────────────
    // 契约见 steam-cart-enhanced/docs/CONTRACT.md（C1–C11），纯逻辑块是
    // 愿望单侧栏 SWE_CART_BRIDGE 的同款镜像：桶读写 / 归一化 / 同目标去重 /
    // 安装信标 / GetItems 解析 / 表单字段映射。改契约口径时三处一起对。
    // SPC_CART_BRIDGE_PURE_BEGIN
    const CART_SHELF_KEY = 'sce_cart_shelf_v1';   // C1
    const CART_PRESENCE_KEY = 'sce_presence_v1';  // SCE 安装信标（同源 localStorage）
    const CART_SHELF_MAX = 300;                   // 与 SCE 的 MAX_ITEMS 对齐
    const CART_PRESENCE_TTL_MS = 30 * 24 * 3600 * 1000; // 信标 30 天保鲜（SCE 卸载后的残留清理）
    const CART_ADD_URL = 'https://store.steampowered.com/cart/addtocart';
    const CART_ITEMS_API = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/';
    const CART_INTEROP_KINDS = ['app', 'bundle', 'package'];

    /** 记录 id：格式与 SCE 的 newShelfId 对齐（sh_<base36 time>_<rand>） */
    function cartShelfNewId(now, rnd) {
        const t = (now == null ? Date.now() : now).toString(36);
        const r = String(rnd == null ? Math.random() : rnd).slice(2, 7);
        return 'sh_' + t + '_' + r;
    }

    /** 同目标判定（去重口径与 SCE 的 sameTarget / SGLV / SWE 同款一致） */
    function cartSameTarget(a, b) {
        if (!a || !b) return false;
        if (a.kind && b.kind && a.kind !== b.kind) return false;
        if (a.bundleid && b.bundleid) return Number(a.bundleid) === Number(b.bundleid);
        if (a.packageid && b.packageid) return Number(a.packageid) === Number(b.packageid);
        if (a.appid && b.appid) return Number(a.appid) === Number(b.appid);
        return false;
    }

    /** 记录归一化 —— 与 sce-core.lib.js 的 normalizeShelfRecord 镜像（C4/C5），不丢未知字段 */
    function cartShelfNormalize(rec, now, rnd) {
        const r = Object.assign({}, rec || {});
        r.id = r.id || cartShelfNewId(now, rnd);
        if (!Array.isArray(r.appids)) r.appids = r.appids != null ? [r.appids] : [];
        r.appids = r.appids.map(Number).filter(n => n > 0);
        if (!r.names || typeof r.names !== 'object') r.names = {};

        let kind = r.kind;
        if (!kind) kind = r.bundleid ? 'bundle' : (r.packageid ? 'package' : 'app');
        if (CART_INTEROP_KINDS.indexOf(kind) < 0) kind = 'app';
        r.kind = kind;

        // C5：三个 id 互斥
        if (kind === 'bundle') { r.appid = null; r.packageid = null; }
        else if (kind === 'package') { r.appid = null; r.bundleid = null; }
        else { r.bundleid = null; r.packageid = null; }

        if (kind === 'bundle') r.bundleid = Number(r.bundleid) || null;
        if (kind === 'package') r.packageid = Number(r.packageid) || null;
        if (kind === 'app') {
            r.appid = Number(r.appid) || (r.appids.length === 1 ? r.appids[0] : null) || null;
            if (r.appid && r.appids.indexOf(r.appid) < 0) r.appids.unshift(r.appid);
        }

        // C11：'inCart' 已加购 / 'shelved' 已暂存；缺省按已暂存（更保守，不会误触发重复加购）
        r.state = r.state === 'inCart' ? 'inCart' : 'shelved';

        r.addedAt = Number(r.addedAt) || 0;
        r.removedAt = Number(r.removedAt) || 0;
        r.endTs = Number(r.endTs) || 0;
        r.pct = Number(r.pct) || 0;
        r.price = Number(r.price) || 0;
        r.currency = r.currency || '';
        r.count = Number(r.count) || r.appids.length || 1;
        if (r.displayName == null) r.displayName = r.targetName || '';
        if (r.targetName == null) r.targetName = r.displayName || '';
        if (r.note == null) r.note = '';
        if (r.url == null) r.url = '';
        if (!Array.isArray(r.tags)) r.tags = [];
        if (r.lastError === undefined) r.lastError = null;
        if (!r.origin) r.origin = 'spc';
        if (!r.source) r.source = 'wishlist';
        return r;
    }

    /** SCE 口径的可接受性（C2/C3）—— 与 SCE 的 shelfAcceptable / SGLV 的 sceAcceptable 镜像 */
    function cartShelfAcceptable(rec) {
        if (!rec || !rec.id) return false;
        if (rec.appid || rec.bundleid || rec.packageid) return true;
        return Array.isArray(rec.appids) && rec.appids.length > 0;
    }

    /** 读桶（不动别人的记录：只取 items，raw 留给写回时保留顶层键） */
    function cartShelfRead() {
        let raw = {};
        try {
            const s = localStorage.getItem(CART_SHELF_KEY);
            const o = s ? JSON.parse(s) : null;
            raw = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
        } catch (e) { raw = {}; }
        const items = Array.isArray(raw.items) ? raw.items : [];
        return { raw, items: items.filter(it => it && typeof it === 'object') };
    }

    /** 写桶：保留顶层键（C6/C7），只替换 items */
    function cartShelfWrite(items) {
        const payload = Object.assign({}, cartShelfRead().raw);
        payload.items = (items || []).slice(0, CART_SHELF_MAX);
        try {
            localStorage.setItem(CART_SHELF_KEY, JSON.stringify(payload));
            return true;
        } catch (e) {
            return false;
        }
    }

    /** upsert：同目标去重（新的排最前），别人的记录原样保留 */
    function cartShelfUpsert(rec) {
        const norm = cartShelfNormalize(rec);
        if (!cartShelfAcceptable(norm)) return { ok: false, err: 'not-acceptable' };
        const items = cartShelfRead().items.filter(it => !cartSameTarget(it, norm));
        items.unshift(norm);
        return { ok: cartShelfWrite(items), rec: norm };
    }

    /** SCE 是否安装：读同源 localStorage 信标（GM 存储跨脚本不保证共享，故不用）。
     *  30 天保鲜；老信标（无 ts）按有效；未来时间戳不算有效。 */
    function cartScePresent(now) {
        try {
            const s = localStorage.getItem(CART_PRESENCE_KEY);
            if (!s) return false;
            const o = JSON.parse(s);
            if (!o || !o.v) return false;
            const ts = Number(o.ts) || 0;
            if (!ts) return true;
            const t = now == null ? Date.now() : now;
            return ts <= t + 60000 && (t - ts) <= CART_PRESENCE_TTL_MS;
        } catch (e) { return false; }
    }

    /**
     * 构造一条暂存箱记录（字段口径对齐 CONTRACT §2）。
     * @param item 折扣行 {appId, name, discountPct, priceFinal(分), ccy}
     * @param opt  购买项 {kind, id, endTs, pct, price, currency}；拿不到传 null（退化 kind:'app'）
     * @param st   'inCart' | 'shelved'
     * @param sid  当前登录账号 steamid64（拿不到就空串 —— 跨账号保护随之失效）
     */
    function cartShelfRecord(item, opt, st, now, sid) {
        const appid = Number(item && item.appId) || 0;
        const name = (item && item.name) || '';
        const kind = opt && opt.kind === 'bundle' ? 'bundle' : (opt && opt.id && opt.kind !== 'app' ? 'package' : 'app');
        const fallbackPrice = item && item.priceFinal != null ? Number(item.priceFinal) / 100 : 0;
        const rec = {
            id: cartShelfNewId(now),
            kind,
            appid: null,
            bundleid: null,
            packageid: null,
            appids: appid ? [appid] : [],
            names: appid ? { [appid]: name } : {},
            displayName: name,
            targetName: name,
            targetHow: '折扣雷达（即将推出 × 愿望单）',
            lineItemId: null,
            endTs: (opt && opt.endTs) || 0,
            pct: (opt && opt.pct) || (item && item.discountPct) || 0,
            count: 1,
            price: (opt && opt.price) || fallbackPrice || 0,
            currency: (opt && opt.currency) || (item && item.ccy) || '',
            addedAt: now || Date.now(),
            removedAt: 0,
            lastError: null,
            steamid: sid ? String(sid) : '',
            source: 'wishlist',
            origin: 'spc',
            legacy: false,
            tags: [],
            note: '',
            url: '',
            state: st === 'inCart' ? 'inCart' : 'shelved',
        };
        if (kind === 'bundle') rec.bundleid = Number(opt.id) || null;
        else if (kind === 'package') rec.packageid = Number(opt.id) || null;
        else rec.appid = appid || null;
        return cartShelfNormalize(rec, now);
    }

    /** 折扣到期（毫秒）：唯一可信字段是 active_discounts[].discount_end_date（Unix 秒） */
    function cartDiscountEnd(opt) {
        const ds = (opt && opt.active_discounts) || [];
        let end = 0;
        for (let i = 0; i < ds.length; i++) {
            const ts = Number(ds[i] && ds[i].discount_end_date) || 0;
            if (ts > end) end = ts;
        }
        return end ? end * 1000 : 0;
    }

    /** 解析 GetItems 响应 → 购买项（纯函数）：best_purchase_option 优先，purchase_options[0] 兑底 */
    function cartParseOption(data, appid, currencyId) {
        const id = Number(appid) || 0;
        const items = (data && data.response && data.response.store_items) || [];
        const it = items.find(x => x && Number(x.appid) === id) || items[0];
        if (!it) return null;
        const opt = it.best_purchase_option || (it.purchase_options || [])[0] || {};
        const pkg = Number(opt.packageid) || 0;
        const bun = Number(opt.bundleid) || 0;
        const cents = Number(opt.final_price_in_cents);
        return {
            kind: bun ? 'bundle' : (pkg ? 'package' : 'app'),
            id: bun || pkg || id,
            free: !!it.is_free,
            endTs: cartDiscountEnd(opt),
            pct: Number(opt.discount_pct) || 0,
            price: Number.isFinite(cents) && cents >= 0 ? cents / 100 : 0,
            currency: currencyId || '',
        };
    }

    /** addtocart 的表单字段映射（纯函数；真实 FormData 在页面世界构造） */
    function cartFormFields(opt) {
        const f = { action: 'add_to_cart' };
        if (opt && opt.kind === 'bundle') f.bundleid = String(opt.id);
        else f.subid = String(opt && opt.id);
        return f;
    }
    // SPC_CART_BRIDGE_PURE_END

    // 本会话的按钮状态：appId → 'inCart' | 'shelved'（关页即失，桶里的记录才是账本）
    const dealCartState = new Map();
    const dealCartBusy = new Set();   // 单款处理中，防连点
    let dealCartBatch = null;         // { mode, done, total } 批量进行中

    /** 当前登录账号 steamid64（拿不到留空，不硬凑假 ID） */
    function cartSteamId() {
        const cfg = pageGlobal('UserConfig');
        if (cfg && cfg.steamid) return String(cfg.steamid);
        const sid = pageGlobal('g_steamID');
        if (sid && sid !== 'false') return String(sid);
        try {
            const m = String(document.cookie || '').match(/steamID\s?=\s?("?)([0-9]+)/);
            if (m) return m[2];
        } catch (e) { /* ignore */ }
        return '';
    }

    /** 账号区服 / 币种：跟页面标价走（不是 settings.home 展示币），拿不到才退本币设置 */
    function cartAccountCurrency() {
        const card = (lastCards || []).find(c => c && c.price && c.price.currency);
        if (card) return String(card.price.currency);
        return String(settings.home || '');
    }
    function cartCountryCode() {
        const cur = CURRENCY_MAP.get(cartAccountCurrency());
        return (cur && cur.cc) || 'US';
    }

    /** 解析购买项：IStoreBrowseService/GetItems（匿名可用，口径与 SCE getItems 一致） */
    async function cartResolveOption(appid) {
        const id = Number(appid) || 0;
        if (!id) return null;
        const lang = String(document.documentElement.lang || '').toLowerCase().indexOf('zh') === 0 ? 'schinese' : 'english';
        const input = {
            ids: [{ appid: id }],
            context: { language: lang, country_code: cartCountryCode(), steam_realm: 1 },
            data_request: { include_basic_info: true, include_all_purchase_options: true },
        };
        const url = CART_ITEMS_API + '?input_json=' + encodeURIComponent(JSON.stringify(input));
        const data = await gmFetch(url);
        return cartParseOption(data, id, cartAccountCurrency());
    }

    /** 加购：商店自己的同源端点（FormData + 页面 cookie，不需要 token） */
    async function cartAddToCart(opt) {
        const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        try {
            const fd = new w.FormData();
            const fields = cartFormFields(opt);
            Object.keys(fields).forEach(k => fd.set(k, fields[k]));
            const r = await w.fetch(CART_ADD_URL, { method: 'post', body: fd, credentials: 'include' });
            const j = await r.json();
            return { ok: !!(j && j.success), data: j || null };
        } catch (e) {
            return { ok: false, err: (e && e.message) || String(e) };
        }
    }

    /**
     * 折扣行 → 购物车 / 暂存箱。
     * @param item 折扣行（dealView 输出形状）
     * @param st   'inCart'（真加购，成功后写桶标 inCart）| 'shelved'（只写桶，不加购）
     */
    async function cartBridgeAction(item, st) {
        const appid = Number(item && item.appId) || 0;
        if (!appid) return { ok: false, err: 'no-appid' };
        let opt = null;
        // 别把网络错误静默伪装成「没购买项」—— 暂存可退化 kind:'app'，加购则必须拦住
        try { opt = await cartResolveOption(appid); } catch (e) { opt = null; }
        if (st === 'inCart') {
            if (opt && opt.free) return { ok: false, err: 'free' };
            if (!opt || opt.kind === 'app' || !opt.id) return { ok: false, err: 'no-option' };
            const r = await cartAddToCart(opt);
            if (!r.ok) return { ok: false, err: 'add-failed' };
        }
        const w = cartShelfUpsert(cartShelfRecord(item, opt, st, Date.now(), cartSteamId()));
        if (!w.ok) return { ok: false, err: 'shelf-write-failed' };
        dealCartState.set(String(appid), st);
        return { ok: true };
    }

    function cartErrorText(err) {
        switch (err) {
            case 'no-option': return t('cartNoOption');
            case 'free': return t('cartFree');
            case 'shelf-write-failed': return t('cartShelfWriteFail');
            default: return t('cartAddFail');
        }
    }

    /** 单款加购 / 暂存（行内按钮）：处理中防连点，结果用 toast 反馈 */
    async function dealCartAction(appid, mode) {
        const id = String(appid || '');
        if (!id || dealCartBusy.has(id) || dealCartBatch) return;
        const view = dealView(dealTargets(lastCards), cardMetaMap(lastCards));
        const item = view.items.find(x => String(x.appId) === id);
        if (!item) return;
        dealCartBusy.add(id);
        repaint();
        try {
            const res = await cartBridgeAction(item, mode === 'shelve' ? 'shelved' : 'inCart');
            toast(res.ok ? (mode === 'shelve' ? t('cartShelved') : t('cartAdded')) : cartErrorText(res.err));
        } catch (e) {
            toast(t('cartAddFail'));
        }
        dealCartBusy.delete(id);
        repaint();
    }

    /** 批量：当前筛选下「在折扣且有标价」的行，串行 + 间隔，避免把 Steam 打崩 */
    async function dealCartBatchRun(mode) {
        if (dealCartBatch || dealState.loading) return;
        const view = dealView(dealTargets(lastCards), cardMetaMap(lastCards));
        const items = dealFilterItems(dealSortItems(view.items), dealState.filter)
            .filter(item => item.discounted && item.priceFinal != null);
        if (!items.length) { toast(t('dealsBatchEmpty')); return; }
        dealCartBatch = { mode, done: 0, total: items.length };
        repaint();
        let ok = 0;
        let bad = 0;
        for (const item of items) {
            try {
                const res = await cartBridgeAction(item, mode === 'shelve' ? 'shelved' : 'inCart');
                if (res.ok) ok += 1; else bad += 1;
            } catch (e) { bad += 1; }
            dealCartBatch.done += 1;
            repaint();
            await new Promise(resolve => setTimeout(resolve, 350));
        }
        dealCartBatch = null;
        toast(t('dealsBatchDone', { ok, bad }));
        repaint();
    }

    function paintDeals(host, cards) {
        if (!host) return;
        host.replaceChildren();
        const note = (text) => {
            const p = document.createElement('p');
            p.className = 'spc-cross-summary';
            p.textContent = text;
            host.appendChild(p);
        };
        const targets = dealTargets(cards);
        const view = dealView(targets, cardMetaMap(cards));
        const shown = dealFilterItems(dealSortItems(view.items), dealState.filter);
        const renderRows = () => {
            shown.forEach(item => {
                const line = document.createElement('div');
                line.className = 'spc-cross-row spc-deal-row';
                // 封面：没有图也保留占位，名称与价格不会因为缺图而错位
                const art = document.createElement(item.image ? 'img' : 'span');
                art.className = 'spc-deal-art' + (item.image ? '' : ' spc-deal-art-empty');
                if (item.image) {
                    art.src = item.image;
                    art.alt = '';
                    art.loading = 'lazy';
                }
                line.appendChild(art);
                const main = document.createElement('div');
                main.className = 'spc-deal-main';
                const name = document.createElement('span');
                name.className = 'spc-deal-name';
                name.textContent = item.name || item.appId;
                name.title = item.name || item.appId;
                main.appendChild(name);
                const meta = document.createElement('span');
                meta.className = 'spc-deal-meta';
                if (item.discounted) {
                    const badge = document.createElement('span');
                    badge.className = 'spc-badge spc-badge-good';
                    badge.textContent = '-' + item.discountPct + '%';
                    meta.appendChild(badge);
                }
                const price = document.createElement('span');
                price.className = 'spc-cross-region';
                if (item.homeAmount != null) {
                    price.textContent = formatMoney(roundMoney(item.homeAmount, settings.home), settings.home);
                } else if (item.priceFinal != null) {
                    price.textContent = formatMoney(item.priceFinal / 100, item.ccy);
                } else {
                    price.textContent = t('dealsNoPrice');
                    price.classList.add('is-none');
                }
                meta.appendChild(price);
                const review = document.createElement('span');
                review.className = 'spc-deal-review is-' + (item.reviewTone || 'none');
                review.textContent = item.reviewLabel
                    + (item.totalReviews > 0 ? ' · ' + t('reviewCount', { n: item.totalReviews }) : '');
                review.title = review.textContent;
                meta.appendChild(review);
                main.appendChild(meta);
                line.appendChild(main);
                // 行内加购 / 暂存：只有带标价的款才渲染（未开售的买不了）；
                // 暂存入口只在检测到 SCE 安装信标时显示（没 SCE 没人能恢复）。
                // C10：注入节点打标记，免得 SGLV 的 MutationObserver 被反复唤醒。
                if (item.priceFinal != null) {
                    const actions = document.createElement('span');
                    actions.className = 'spc-deal-actions';
                    actions.setAttribute('data-sglv-plugin-ui', '1');
                    const id = String(item.appId);
                    const st = dealCartState.get(id);
                    const busy = dealCartBusy.has(id) || !!dealCartBatch;
                    const add = document.createElement('button');
                    add.type = 'button';
                    add.className = 'spc-deal-cart-btn';
                    add.setAttribute('data-spc-deal-cart', 'add');
                    add.setAttribute('data-appid', id);
                    if (st === 'inCart') {
                        add.disabled = true;
                        add.classList.add('is-done');
                        add.textContent = t('cartInCart');
                    } else {
                        add.disabled = busy;
                        add.textContent = t('cartAdd');
                        add.title = t('cartAddTitle');
                    }
                    actions.appendChild(add);
                    if (cartScePresent()) {
                        const shelve = document.createElement('button');
                        shelve.type = 'button';
                        shelve.className = 'spc-deal-cart-btn is-shelve';
                        shelve.setAttribute('data-spc-deal-cart', 'shelve');
                        shelve.setAttribute('data-appid', id);
                        shelve.disabled = busy;
                        if (st === 'shelved') shelve.classList.add('is-done');
                        shelve.textContent = st === 'shelved' ? t('cartShelvedTag') : t('cartShelve');
                        shelve.title = t('cartShelveTitle');
                        actions.appendChild(shelve);
                    }
                    line.appendChild(actions);
                }
                host.appendChild(line);
            });
            // 筛选把列表滤空了要明说，不能让用户对着空白猜
            if (!shown.length && view.items.length && dealState.filter !== 'all') {
                note(t('dealsFilterEmpty'));
            }
        };
        if (dealState.loading) {
            // 扫描中也要实时汇总：进度 + 已出折扣统计 + 逐条长出来的列表
            note(t('dealsRunning', { done: dealState.done, total: dealState.total }));
            if (view.items.length) {
                note(t('dealsSummary', {
                    n: view.items.length,
                    d: view.discounted,
                    avg: view.avgDiscount,
                }));
            }
            renderRows();
            return;
        }
        if (dealState.error) {
            note(t('dealsScanFailed', { msg: dealState.error }));
            renderRows();
            return;
        }
        if (!dealState.at) {
            // 页面筛选切到「显示/仅限」后目标会出现，旧的「没目标」结论自动作废
            if (dealState.noTargets && targets.length) dealState.noTargets = false;
            note(t(dealNoticeKey(dealState, cards, wishState.loaded)));
            return;
        }
        const stamp = ageText(dealState.at);
        if (!view.items.length || !view.discounted) {
            note(t('dealsEmpty') + ' · ' + stamp);
        } else {
            note(t('dealsSummary', {
                n: view.items.length,
                d: view.discounted,
                avg: view.avgDiscount,
            }) + ' · ' + stamp);
        }
        if (view.missing > 0) note(t('dealsFailed', { n: view.missing }));
        if (dealState.filter !== 'all' && shown.length) note(t('dealsFilterShown', { n: shown.length }));
        renderRows();
    }

    // 分享卡片：1920×1080 高清 PNG（#1b2838 → #2a475e 渐变）。文本布局走 deal-radar
    // 的 cardLayout（纯数据），现价换成换算好的本币价；这里只负责画到 canvas 并下载。
    function shareDealCard(items) {
        const rows = (items || []).map(item => Object.assign({}, item, {
            priceFinal: item.homeAmount == null ? item.priceFinal : Math.round(item.homeAmount * 100),
            ccy: item.homeAmount == null ? item.ccy : settings.home,
        }));
        const discounted = rows.filter(item => item.discounted);
        const avg = discounted.length
            ? Math.round(discounted.reduce((sum, item) => sum + (item.discountPct || 0), 0) / discounted.length)
            : 0;
        const layout = DealRadar.cardLayout(rows, {
            title: t('deals'),
            dateText: exportStamp(),
            footer: discounted.length
                ? t('dealsSummary', { n: rows.length, d: discounted.length, avg })
                : t('dealsEmpty'),
            scoreDescText,
        });
        const canvas = document.createElement('canvas');
        canvas.width = 1920;
        canvas.height = 1080;
        const ctx2d = canvas.getContext && canvas.getContext('2d');
        if (!ctx2d) return;
        const bg = ctx2d.createLinearGradient(0, 0, 1920, 1080);
        bg.addColorStop(0, '#1b2838');
        bg.addColorStop(1, '#2a475e');
        ctx2d.fillStyle = bg;
        ctx2d.fillRect(0, 0, 1920, 1080);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = 'bold 72px sans-serif';
        ctx2d.fillText(layout.title, 120, 160);
        ctx2d.fillStyle = '#b8c6db';
        ctx2d.font = '36px sans-serif';
        ctx2d.fillText(layout.dateText, 120, 232);
        let y = 380;
        layout.rows.forEach(row => {
            ctx2d.fillStyle = '#ffffff';
            ctx2d.font = '44px sans-serif';
            ctx2d.fillText(row.name, 120, y);
            if (row.discountText) {
                ctx2d.fillStyle = '#a4d037';
                ctx2d.font = 'bold 44px sans-serif';
                ctx2d.fillText(row.discountText, 920, y);
            }
            ctx2d.fillStyle = '#ffffff';
            ctx2d.font = '44px sans-serif';
            ctx2d.fillText(row.priceText, 1140, y);
            ctx2d.fillStyle = '#b8c6db';
            ctx2d.font = '36px sans-serif';
            ctx2d.fillText(row.scoreText, 1500, y);
            y += 84;
        });
        ctx2d.fillStyle = '#9fb3c8';
        ctx2d.font = '32px sans-serif';
        ctx2d.fillText(layout.footer, 120, 1010);
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'steam-deals-' + exportStamp() + '.png';
        link.click();
    }

    // ── 同月扎堆 ────────────────────────────────────────────────────────────
    // 日历页同一款游戏会出现两张卡（日视图 + 周视图），所以必须按 appId 去重，
    // 否则款数会整整翻倍。
    function clusterRows(cards) {
        const groups = new Map();
        cards.forEach(card => {
            if (card.section !== 'upcoming' || !card.release) return;
            const date = new Date(card.release.ts);
            const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
            let group = groups.get(key);
            if (!group) {
                group = { key, year: date.getFullYear(), month: date.getMonth() + 1, apps: new Map() };
                groups.set(key, group);
            }
            let item = group.apps.get(card.appId);
            if (!item) {
                item = { appId: card.appId, name: card.name || card.appId, ts: card.release.ts, wishlist: false };
                group.apps.set(card.appId, item);
            }
            if (card.release.ts < item.ts) item.ts = card.release.ts;
            if (card.flags.wishlist) item.wishlist = true;
            if ((card.name || '').length > (item.name || '').length) item.name = card.name || item.name;
        });
        const list = Array.from(groups.values());
        list.forEach(group => {
            group.total = group.apps.size;
            group.wish = 0;
            group.names = [];
            group.apps.forEach(item => {
                if (item.wishlist) group.wish += 1;
                group.names.push(item.name);
            });
            group.label = monthLabel(group.year, group.month);
        });
        // 扎堆判据：既过硬下限（3 款），又明显高于其它月份。
        // 只看绝对值没用 —— 实测该页 44 款落在 10/23/11 三个月，
        // 固定阈值会让每个月都报警，等于没报警。
        const avg = list.length
            ? list.reduce((acc, group) => acc + group.total, 0) / list.length
            : 0;
        list.forEach(group => {
            group.crowded = group.total >= CLUSTER_MIN && group.total >= avg * CLUSTER_FACTOR;
        });
        return list.sort((a, b) => a.key.localeCompare(b.key));
    }
    function monthLabel(year, month) {
        const lang = (document.documentElement.lang || '').toLowerCase();
        if (lang.startsWith('en')) {
            const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return names[month - 1] + ' ' + year;
        }
        return year + '年' + month + '月';
    }

    // ── 清单导出（Markdown / CSV）───────────────────────────────────────────
    function csvCell(value) {
        const text = value == null ? '' : String(value);
        if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
        return text;
    }
    function exportColumns() {
        return [
            t('exportColName'), t('exportColAppId'), t('exportColPrice'), t('exportColHome'),
            t('exportColRegion'), t('exportColLowest'), t('exportColReview'), t('exportColReviews'),
            t('exportColDemo'), t('exportColEa'), t('exportColSoon'), t('exportColRelease'),
        ];
    }
    function exportCells(row) {
        const cross = crossState.rows.get(row.appId);
        const rev = reviewState.rows.get(row.appId);
        const risk = riskState.rows.get(row.appId);
        return {
            name: row.label || '',
            appId: row.appId,
            price: row.amount == null ? '' : formatMoney(row.amount, row.currency),
            home: row.homeAmount == null ? '' : formatMoney(row.homeAmount, settings.home),
            region: cross && cross.lowest ? cross.lowest.name : '',
            lowest: cross && cross.lowest ? formatMoney(cross.lowest.price, cross.lowest.currency) : '',
            review: rev && !rev.empty && rev.total ? rev.score + '%' : '',
            reviews: rev && !rev.empty ? rev.total : '',
            demo: risk && risk.demos ? 'yes' : '',
            ea: risk && risk.earlyAccess ? 'yes' : '',
            soon: risk && risk.comingSoon ? 'yes' : '',
            release: risk ? (risk.releaseDate || '') : '',
            link: 'https://store.steampowered.com/app/' + row.appId,
        };
    }
    function buildExportCsv(rows) {
        const lines = [exportColumns().concat([t('exportColLink')]).map(csvCell).join(',')];
        rows.forEach(row => {
            const cell = exportCells(row);
            lines.push([
                cell.name, cell.appId, cell.price, cell.home, cell.region, cell.lowest,
                cell.review, cell.reviews, cell.demo, cell.ea, cell.soon, cell.release, cell.link,
            ].map(csvCell).join(','));
        });
        // 带 BOM，Excel 打开中文才不会乱码
        return '﻿' + lines.join('\r\n');
    }
    function buildExportMarkdown(rows, view) {
        const lines = [];
        lines.push('# ' + t('exportHeading'));
        lines.push('');
        lines.push('- ' + t('exportTime') + '：' + new Date().toLocaleString());
        lines.push('- ' + t('exportHome') + '：' + currencyById(settings.home).label + ' (' + settings.home + ')');
        if (view && view.totalText) lines.push('- ' + t('exportTotal') + '：' + view.totalText);
        lines.push('- ' + t('exportScope') + '：' + t('budgetScope'));
        lines.push('');
        const head = exportColumns();
        lines.push('| ' + head.join(' | ') + ' |');
        lines.push('| ' + head.map(() => '---').join(' | ') + ' |');
        rows.forEach(row => {
            const cell = exportCells(row);
            const cells = [
                cell.name, cell.appId, cell.price, cell.home, cell.region, cell.lowest,
                cell.review, cell.reviews, cell.demo, cell.ea, cell.soon, cell.release,
            ].map(value => String(value).replace(/\|/g, '\\|'));
            lines.push('| ' + cells.join(' | ') + ' |');
        });
        lines.push('');
        return lines.join('\n');
    }
    // JSON 导出给程序化分析用：保留原始数值 + 发售信息（发售日 / 抢先体验 / 试玩），
    // 文本列只做展示冗余，方便直接看。
    function buildExportJson(rows, view) {
        const games = rows.map(row => {
            const cross = crossState.rows.get(row.appId);
            const rev = reviewState.rows.get(row.appId);
            const risk = riskState.rows.get(row.appId);
            return {
                appId: Number(row.appId) || row.appId,
                name: row.label || '',
                link: 'https://store.steampowered.com/app/' + row.appId,
                currency: row.currency,
                price: row.amount,
                priceText: formatMoney(row.amount, row.currency),
                homeCurrency: settings.home,
                homeAmount: row.homeAmount == null ? null : roundMoney(row.homeAmount, settings.home),
                homeAmountText: row.homeAmount == null ? null : formatMoney(row.homeAmount, settings.home),
                lowestRegion: cross && cross.lowest
                    ? {
                        region: cross.lowest.region,
                        name: cross.lowest.name,
                        currency: cross.lowest.currency,
                        price: cross.lowest.price,
                        homeAmount: homeMoney(cross.lowest.cny),
                    }
                    : null,
                savedHomeAmount: cross && cross.savedCny != null ? homeMoney(cross.savedCny) : null,
                savedPct: cross ? cross.savedPct : null,
                review: rev && !rev.empty && rev.total
                    ? {
                        score: rev.score,
                        total: rev.total,
                        recentScore: rev.recentScore != null ? rev.recentScore : null,
                        desc: rev.desc || '',
                    }
                    : null,
                release: {
                    date: risk ? risk.releaseDate : '',
                    ts: risk && risk.releaseTs != null ? risk.releaseTs : null,
                    earlyAccess: !!(risk && risk.earlyAccess === true),
                    comingSoon: !!(risk && risk.comingSoon === true),
                    demos: risk ? risk.demos : 0,
                    demoIds: risk && Array.isArray(risk.demoIds) ? risk.demoIds : [],
                },
            };
        });
        return {
            v: 1,
            exportedAt: new Date().toISOString(),
            home: settings.home,
            count: games.length,
            total: view && view.total != null ? view.total : null,
            totalText: view && view.totalText ? view.totalText : '',
            games,
        };
    }
    function copyText(text) {
        try {
            if (typeof GM_setClipboard === 'function') {
                GM_setClipboard(text, 'text');
                return Promise.resolve(true);
            }
        } catch (e) { /* 换下一种 */ }
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
            }
        } catch (e) { /* 只能回落到手动复制 */ }
        return Promise.resolve(false);
    }
    function downloadText(filename, text, mime) {
        try {
            const blob = new Blob([text], { type: mime });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                link.remove();
                URL.revokeObjectURL(url);
            }, 1000);
        } catch (e) { /* 下载不了就算了 */ }
    }
    function exportStamp() {
        const date = new Date();
        const pad = value => String(value).padStart(2, '0');
        return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate())
            + '-' + pad(date.getHours()) + pad(date.getMinutes());
    }
    // 导出用的行必须来自 budgetView：homeAmount / shown 是它写上去的，
    // 自己再调一次 budgetRows 拿到的是没有这些字段的新对象，导出会少一列。
    function exportRows() {
        const view = budgetView(lastCards, settings);
        return { view, rows: view.rows || [] };
    }
    function exportList(kind) {
        const { view, rows } = exportRows();
        const note = panelRoot && panelRoot.querySelector('[data-spc-bind="exportNote"]');
        const say = text => { if (note) note.textContent = text; };
        if (!rows.length) { say(t('exportEmpty')); return; }
        if (kind === 'csv') {
            downloadText('spc-budget-' + exportStamp() + '.csv', buildExportCsv(rows), 'text/csv;charset=utf-8');
            say(t('exportCsvDone'));
            return;
        }
        if (kind === 'json') {
            downloadText('spc-budget-' + exportStamp() + '.json', JSON.stringify(buildExportJson(rows, view), null, 2), 'application/json;charset=utf-8');
            say(t('exportJsonDone'));
            return;
        }
        const markdown = buildExportMarkdown(rows, view);
        copyText(markdown).then(ok => {
            say(ok ? t('exportDone') : markdown);
        });
    }

    function budgetRows(cards) {
        const games = new Map();
        cards.forEach(card => {
            if (card.section !== 'lastweek' && card.section !== 'lastmonth') return;
            if (!card.flags.wishlist || card.flags.owned) return;
            const price = shownPrice(card);
            if (!price || price.final == null || !price.currency) return;
            const prev = games.get(card.appId);
            if (prev) {
                if (card.name && card.name.length > prev.name.length) prev.name = card.name;
                if (!prev.image && card.image) prev.image = card.image;
                return;
            }
            games.set(card.appId, {
                appId: card.appId,
                name: card.name || '',
                image: card.image || '',
                currency: price.currency,
                amount: price.final,
            });
        });
        return Array.from(games.values());
    }
    function budgetView(cards, settings) {
        const home = settings.home;
        const homeLabel = currencyById(home).label;
        const rows = budgetRows(cards);
        if (!rows.length) {
            return { rows: [], totalText: '', note: '', count: 0, sig: 'empty', empty: true };
        }
        const foreignIds = [];
        let missing = 0;
        let total = 0;
        let counted = 0;
        rows.forEach(row => {
            if (row.currency === home) {
                row.homeAmount = row.amount;
            } else {
                if (foreignIds.indexOf(row.currency) < 0) foreignIds.push(row.currency);
                row.homeAmount = fx.rates ? convertCurrency(row.amount, row.currency, home, fx.rates) : null;
                if (row.homeAmount == null) missing += 1;
            }
            if (row.homeAmount != null) {
                total += row.homeAmount;
                counted += 1;
            }
        });
        const direct = foreignIds.length === 0;
        rows.sort((a, b) => (b.homeAmount || 0) - (a.homeAmount || 0));
        rows.forEach(row => {
            row.shown = row.homeAmount != null && !direct
                ? formatMoney(row.homeAmount, home)
                : formatMoney(row.amount, row.currency);
            row.label = row.name || row.appId;
        });
        let note = '';
        let totalText = '';
        if (direct) {
            note = t('budgetDirect', { home: homeLabel });
            totalText = formatMoney(total, home);
        } else if (!fx.rates || counted === 0) {
            const groups = new Map();
            rows.forEach(row => groups.set(row.currency, (groups.get(row.currency) || 0) + row.amount));
            totalText = Array.from(groups.entries()).map(([id, sum]) => formatMoney(sum, id)).join(' + ');
            note = t('budgetNeedFx');
        } else {
            const fromLabel = foreignIds.map(id => currencyById(id).label).join('、');
            note = t('budgetConverted', { from: fromLabel, home: homeLabel });
            if (missing) note += ' ' + t('budgetPartial', { n: missing });
            totalText = t('approx') + ' ' + formatMoney(total, home);
        }
        const ready = direct || (!!fx.rates && counted > 0);
        const sig = totalText + '|' + note + '|' + rows.map(row => row.appId + ':' + row.label + ':' + row.image + ':' + row.shown).join(',');
        return {
            rows, totalText, note, count: rows.length, sig, empty: false,
            home, direct, converted: !direct && ready, missing,
            total: ready ? roundMoney(total, home) : null,
        };
    }
    function paintBudget(host, view) {
        host.replaceChildren();
        if (view.empty) {
            const empty = document.createElement('p');
            empty.className = 'spc-budget-empty';
            empty.textContent = t('budgetEmpty');
            host.appendChild(empty);
            return;
        }
        const hero = document.createElement('div');
        hero.className = 'spc-hero';
        const kicker = document.createElement('p');
        kicker.className = 'spc-hero-kicker';
        kicker.textContent = t('budgetCount', { n: view.count });
        const total = document.createElement('div');
        total.className = 'spc-hero-total';
        total.textContent = view.totalText;
        const note = document.createElement('p');
        note.className = 'spc-hero-note';
        note.textContent = view.note;
        hero.append(kicker, total, note);
        const list = document.createElement('div');
        list.className = 'spc-budget-list';
        view.rows.forEach(row => {
            const link = document.createElement('a');
            link.className = 'spc-game';
            link.href = 'https://store.steampowered.com/app/' + row.appId;
            link.target = '_blank';
            link.rel = 'noopener';
            const img = document.createElement('img');
            img.className = 'spc-cover';
            img.alt = '';
            img.referrerPolicy = 'no-referrer';
            img.src = row.image || ('https://cdn.cloudflare.steamstatic.com/steam/apps/' + row.appId + '/capsule_231x87.jpg');
            img.addEventListener('error', () => {
                if (img.getAttribute('data-fallback') !== '1') {
                    img.setAttribute('data-fallback', '1');
                    img.src = 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + row.appId + '/capsule_231x87.jpg';
                    return;
                }
                const ph = document.createElement('span');
                ph.className = 'spc-cover spc-cover-fallback';
                ph.textContent = (row.label || '?').slice(0, 1);
                img.replaceWith(ph);
            });
            const name = document.createElement('span');
            name.className = 'spc-budget-name';
            name.textContent = row.label;
            const amount = document.createElement('span');
            amount.className = 'spc-budget-amt';
            amount.textContent = row.shown;
            link.append(img, name, amount);
            list.appendChild(link);
        });
        host.append(hero, list);
    }

    // ── 跨区比价：快捷外链 + 表头排序 ────────────────────────────────────────
    // 外链表是**唯一**的站点清单：新增站点只改这张表，
    // href 里用 {appid} / {name} 占位，needsName 的条目没名字就不渲染。
    const SPC_GAME_LINKS = [
        { key: 'steam',    label: 'Steam',    tpl: 'https://store.steampowered.com/app/{appid}/' },
        { key: 'steamdb',  label: 'SteamDB',  tpl: 'https://steamdb.info/app/{appid}/' },
        { key: 'protondb', label: 'ProtonDB', tpl: 'https://www.protondb.com/apps/{appid}' },
        { key: 'hltb',     label: 'HLTB',     tpl: 'https://howlongtobeat.com/?q={name}', needsName: true },
    ];
    function spcGameLinkUrl(tpl, appid, name) {
        return String(tpl)
            .replace(/\{appid\}/g, String(appid))
            .replace(/\{name\}/g, encodeURIComponent(String(name || '').trim()));
    }
    // 这个脚本各处落文本都用 textContent，没有现成的转义函数可复用；
    // chip 是拼 HTML 字符串的，所以自己来一个，别让游戏名里的引号把属性咬断。
    function spcEscHtml(text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
    /** 一行游戏的快捷外链 HTML；没有 appid 一条都不给 */
    function spcGameLinkHtml(appid, name) {
        const id = String(appid == null ? '' : appid).trim();
        if (!id) return '';
        const title = String(name == null ? '' : name).trim();
        return SPC_GAME_LINKS.map(link => {
            if (link.needsName && !title) return '';
            const url = spcGameLinkUrl(link.tpl, id, title);
            return '<a class="spc-link-chip" target="_blank" rel="noopener noreferrer" href="'
                + spcEscHtml(url) + '">' + spcEscHtml(link.label) + '</a>';
        }).filter(Boolean).join('');
    }

    // 排序状态只活在内存里（本页生命周期）：刷新页面回到默认。
    const CROSS_SORT_KEYS = ['default', 'name', 'home', 'lowest', 'save'];
    const crossSort = { key: 'default', dir: 'asc' };

    /**
     * 跨区比价排序（返回新数组，不改原数组）：
     *   'default'：保持传入顺序（发行时间序）；
     *   'name'   ：游戏名；'home'：本区价；'lowest'：最低价；'save'：省多少%。
     * 价格一律按**换算价**（cny）比，不同币种才可比。
     * 「本区就是最低价区」的行永远置顶（不受排序影响），
     * 但最低价仍由 normalizeCross 按换算价判定 —— 置顶不改变徽章归属。
     */
    function crossSortItems(items, sort, homeCc) {
        const list = (items || []).slice();
        const key = sort && CROSS_SORT_KEYS.indexOf(sort.key) >= 0 ? sort.key : 'default';
        const dir = sort && sort.dir === 'desc' ? -1 : 1;
        const isHome = item => !!(homeCc && item && item.lowest && item.lowest.region === homeCc);
        const value = item => {
            if (key === 'name') return String((item.row && item.row.name) || '').toLocaleLowerCase();
            if (key === 'home') {
                // 只认**本区**的报价：rec.home 没本区价时会退回账号区，那个价不是本区价
                return item.home && homeCc && item.home.region === homeCc && item.home.cny != null
                    ? Number(item.home.cny) : null;
            }
            if (key === 'lowest') return item.lowest && item.lowest.cny != null ? Number(item.lowest.cny) : null;
            if (key === 'save') return item.rec && item.rec.savedPct != null ? Number(item.rec.savedPct) : null;
            return null;
        };
        // 全量按当前列排一遍，再把「本区就是最低价」的行提到最前（组内保持同一排序）
        const sorted = list.map((item, i) => ({ item, i, v: value(item) }));
        sorted.sort((a, b) => {
            const aNull = a.v == null || (typeof a.v === 'number' && !Number.isFinite(a.v));
            const bNull = b.v == null || (typeof b.v === 'number' && !Number.isFinite(b.v));
            if (aNull !== bNull) return aNull ? 1 : -1;   // 没价的沉底，不跟有价的抢位置
            if (aNull && bNull) return a.i - b.i;
            const d = typeof a.v === 'string' ? a.v.localeCompare(b.v) : a.v - b.v;
            if (d) return d * dir;
            return a.i - b.i;                              // 同价保持原顺序，别让行乱跳
        });
        const pinned = sorted.filter(x => isHome(x.item)).map(x => x.item);
        const rest = sorted.filter(x => !isHome(x.item)).map(x => x.item);
        return pinned.concat(rest);
    }

    /** 改排序：表头点击与下拉都走这里，两个控件共用一份状态 */
    function setCrossSort(key, dir) {
        if (CROSS_SORT_KEYS.indexOf(key) < 0) return;
        crossSort.key = key;
        crossSort.dir = dir === 'desc' ? 'desc' : 'asc';
        const select = panelRoot && panelRoot.querySelector('[data-spc-cross-sort-select]');
        if (select && select.value !== crossSort.key) select.value = crossSort.key;
        repaint();
    }

    function crossView(rows) {
        const items = [];
        let totalHome = 0;
        let totalLow = 0;
        let cheaper = 0;
        let compared = 0;
        let missing = 0;
        let noHome = 0;
        rows.forEach(row => {
            const rec = crossState.rows.get(String(row.appId));
            if (!rec || !rec.lowest) { missing += 1; return; }
            compared += 1;
            if (rec.home) {
                totalHome += rec.home.cny;
                totalLow += rec.lowest.cny;
                if (rec.lowest.cny < rec.home.cny) cheaper += 1;
            } else {
                noHome += 1;
            }
            items.push({ row, rec, lowest: rec.lowest, home: rec.home, low: (rec.lows && rec.lows[rec.lowest.region]) || null });
        });
        return { items, compared, missing, noHome, cheaper, totalHome, totalLow, saved: totalHome - totalLow };
    }
    // 分析页三块工具（比价 / 口碑 / 风险）的按钮状态：加载中禁用并转圈，还没跑过时提亮引导点击。
    function syncAnalysisBtn(selector, loading, ran, attnClass) {
        const btn = panelRoot && panelRoot.querySelector(selector);
        if (!btn) return;
        btn.disabled = !!loading;
        btn.classList.toggle('is-busy', !!loading);
        btn.classList.toggle(attnClass || 'is-attn', !ran && !loading);
    }
    function paintCross(host, rows) {
        syncAnalysisBtn('[data-spc-cross-start]', crossState.loading, !!crossState.at);
        if (!host) return;
        host.replaceChildren();
        const note = (text, busy) => {
            const p = document.createElement('p');
            p.className = 'spc-cross-summary' + (busy ? ' is-loading' : '');
            p.textContent = text;
            host.appendChild(p);
        };
        if (crossState.loading) { note(t('crossRunning', { done: crossState.done, total: crossState.total }), true); return; }
        if (crossState.error) { note(crossState.error); return; }
        if (!crossState.at) { note(settings.crossOn ? t('crossHint') : t('crossManual')); return; }
        const view = crossView(rows);
        if (!view.items.length) { note(t('crossNone')); return; }
        const parts = [];
        if (view.cheaper) parts.push(t('crossCheaper', { n: view.cheaper }));
        if (view.saved > 0) {
            // totalLow / saved 都是人民币等值，展示前必须换成用户选的本币
            const lowHome = cnyToHome(view.totalLow);
            const saveHome = cnyToHome(view.saved);
            if (lowHome != null && saveHome != null) {
                parts.push(t('crossTotal', {
                    value: formatMoney(lowHome, settings.home),
                    save: formatMoney(saveHome, settings.home),
                }));
            } else {
                parts.push(t('crossNeedFx'));
            }
        }
        if (view.missing) parts.push(t('crossFailed', { n: view.missing }));
        if (view.noHome) parts.push(t('crossNoHome', { n: view.noHome, home: currencyById(settings.home).label }));
        parts.push(ageText(crossState.at));
        note(parts.filter(Boolean).join(' · ') || t('crossNone'));
        const homeCc = homeRegionCode();
        const cols = [
            { key: 'name', label: t('crossColGame') },
            { key: 'home', label: t('crossColHome') },
            { key: 'lowest', label: t('crossColLowest') },
            { key: 'save', label: t('crossColSave') },
        ];
        const head = document.createElement('div');
        head.className = 'spc-cross-head';
        cols.forEach(col => {
            const th = document.createElement('button');
            th.type = 'button';
            th.className = 'spc-cross-th';
            th.setAttribute('data-spc-cross-sort', col.key);
            const active = crossSort.key === col.key;
            th.classList.toggle('is-active', active);
            th.textContent = col.label + (active ? (crossSort.dir === 'asc' ? ' ▲' : ' ▼') : '');
            head.appendChild(th);
        });
        host.appendChild(head);
        crossSortItems(view.items, crossSort, homeCc).forEach(item => {
            const line = document.createElement('div');
            line.className = 'spc-cross-row';
            // 行首格：游戏名 + 一排快捷外链（没 appid 就不给链接）
            const main = document.createElement('div');
            main.className = 'spc-cross-main';
            const name = document.createElement('span');
            name.className = 'spc-cross-name';
            name.textContent = item.row.name || item.row.appId;
            main.appendChild(name);
            const linksHtml = spcGameLinkHtml(item.row.appId, item.row.name);
            if (linksHtml) {
                const links = document.createElement('span');
                links.className = 'spc-cross-links';
                links.innerHTML = linksHtml;
                main.appendChild(links);
            }
            line.appendChild(main);
            const home = document.createElement('span');
            home.className = 'spc-cross-home';
            // 只显示**本区**的报价；本区没取到就写 —（别拿账号区的价冒充本区价）
            home.textContent = item.home && item.home.region === homeCc
                ? formatMoney(item.home.price, item.home.currency)
                : '—';
            line.appendChild(home);
            const region = document.createElement('span');
            region.className = 'spc-cross-region';
            region.textContent = item.lowest.flag + ' ' + item.lowest.name + ' '
                + formatMoney(item.lowest.price, item.lowest.currency);
            const save = document.createElement('span');
            save.className = 'spc-cross-save';
            save.textContent = item.rec.savedPct != null && item.rec.savedPct > 0
                ? t('crossSave', { n: item.rec.savedPct })
                : '';
            line.append(region, save);
            // 本区就是最低价 → 置顶徽章（最低价仍按换算价判定，置顶不改归属）
            if (homeCc && item.lowest.region === homeCc) {
                const tag = document.createElement('span');
                tag.className = 'spc-badge spc-badge-mute';
                tag.textContent = t('crossHomeLowest');
                line.appendChild(tag);
            }
            if (item.low && Number(item.low.amount) > 0) {
                const gap = Math.round((1 - item.lowest.price / Number(item.low.amount)) * 100);
                const badge = document.createElement('span');
                badge.className = 'spc-badge ' + (gap >= 0 ? 'spc-badge-good' : 'spc-badge-mid');
                badge.textContent = gap >= 0 ? t('lowAt') : t('lowGap', { n: Math.abs(gap) });
                line.appendChild(badge);
            }
            host.appendChild(line);
        });
    }
    function reviewView(rows) {
        const items = [];
        let sum = 0;
        let good = 0;
        rows.forEach(row => {
            const rec = reviewState.rows.get(row.appId);
            if (!rec || rec.empty || !rec.total) return;
            sum += rec.score;
            if (rec.score >= 80) good += 1;
            items.push({ row, rec });
        });
        return { items, valid: items.length, good, avg: items.length ? Math.round(sum / items.length) : null };
    }
    function paintReviews(host, rows) {
        syncAnalysisBtn('[data-spc-review-start]', reviewState.loading, !!reviewState.at);
        if (!host) return;
        host.replaceChildren();
        const note = (text, busy) => {
            const p = document.createElement('p');
            p.className = 'spc-cross-summary' + (busy ? ' is-loading' : '');
            p.textContent = text;
            host.appendChild(p);
        };
        if (reviewState.loading) { note(t('reviewLoading'), true); return; }
        if (!reviewState.at) { note(settings.reviewOn ? t('reviewNone') : t('reviewManual')); return; }
        const view = reviewView(rows);
        if (!view.items.length) { note(t('reviewNone') + ' · ' + ageText(reviewState.at)); return; }
        note(t('reviewSummary', { avg: view.avg, good: view.good, n: view.valid }) + ' · ' + ageText(reviewState.at));
        view.items.forEach(item => {
            const line = document.createElement('div');
            line.className = 'spc-cross-row';
            const name = document.createElement('span');
            name.className = 'spc-cross-name';
            name.textContent = item.row.name || item.row.appId;
            const badge = document.createElement('span');
            badge.className = 'spc-badge ' + (item.rec.score >= 80
                ? 'spc-badge-good' : item.rec.score >= 50 ? 'spc-badge-mid' : 'spc-badge-bad');
            badge.textContent = item.rec.score + '%';
            const count = document.createElement('span');
            count.className = 'spc-cross-region';
            count.textContent = t('reviewCount', { n: item.rec.total });
            line.append(name, badge, count);
            if (item.rec.recentScore != null) {
                const recent = document.createElement('span');
                recent.className = 'spc-cross-save';
                recent.textContent = t('reviewRecent', { score: item.rec.recentScore });
                line.appendChild(recent);
            }
            host.appendChild(line);
        });
    }
    // 风险行 = 「即将推出」里被 appdetails 命中的条目。
    // 标签与行是多对多：一个游戏可以同时命中「有试玩版 + 未正式发售」，
    // 所以筛选按「行是否含这个标签」判断，行内也只回显被选中的那个标签。
    function riskBadges(rec) {
        const badges = [];
        if (!rec) return badges;
        if (rec.demos > 0) badges.push({ key: 'demo', text: t('riskDemo'), tone: 'good' });
        if (rec.earlyAccess === true) badges.push({ key: 'ea', text: t('riskEa'), tone: 'mid' });
        if (rec.comingSoon === true) badges.push({ key: 'soon', text: t('riskSoon'), tone: 'bad' });
        return badges;
    }
    // 当前筛选要留哪些标签：all = 全留
    function riskFilterKeys() {
        const key = RISK_FILTERS.indexOf(settings.riskFilter) >= 0 ? settings.riskFilter : 'all';
        return key === 'all' ? ['demo', 'ea', 'soon'] : [key];
    }
    // 待展示的风险行（已按 appId 去重，跟原来一样只看「即将推出」段）
    function riskDisplayRows(cards) {
        const rows = [];
        const seen = new Set();
        (cards || []).forEach(card => {
            if (!card || card.section !== 'upcoming') return;
            if (seen.has(card.appId)) return;
            seen.add(card.appId);
            const rec = riskState.rows.get(card.appId);
            if (!rec) return;
            const badges = riskBadges(rec);
            if (!badges.length) return;
            rows.push({ card, rec, badges });
        });
        return rows;
    }
    // 筛选芯片：选中态 + 每个标签命中多少行
    function syncRiskFilterChips(counts, total) {
        if (!panelRoot) return;
        const current = RISK_FILTERS.indexOf(settings.riskFilter) >= 0 ? settings.riskFilter : 'all';
        panelRoot.querySelectorAll('[data-spc-risk-filter]').forEach(chip => {
            const key = chip.getAttribute('data-spc-risk-filter');
            const on = key === current;
            chip.classList.toggle('is-on', on);
            chip.setAttribute('aria-pressed', on ? 'true' : 'false');
            const badge = chip.querySelector('[data-spc-risk-count]');
            if (!badge) return;
            const next = String(key === 'all' ? total : (counts[key] || 0));
            if (badge.textContent !== next) badge.textContent = next;
        });
    }
    function paintRisk(host, cards) {
        syncAnalysisBtn('[data-spc-risk-start]', riskState.loading, !!riskState.at);
        if (!host) return;
        host.replaceChildren();
        const note = (text, busy) => {
            const p = document.createElement('p');
            p.className = 'spc-cross-summary' + (busy ? ' is-loading' : '');
            p.textContent = text;
            host.appendChild(p);
        };
        // 先算行与各标签命中数：哪怕还没扫完，芯片上的计数也不该空着
        const rows = riskDisplayRows(cards);
        const counts = { demo: 0, ea: 0, soon: 0 };
        rows.forEach(row => row.badges.forEach(item => { counts[item.key] += 1; }));
        syncRiskFilterChips(counts, rows.length);
        if (riskState.loading) {
            note(t('riskRunning', { done: riskState.done, total: riskState.total }), true);
            return;
        }
        if (riskState.error) { note(riskState.error); return; }
        if (!riskState.at) { note(t('riskHint')); return; }
        let demos = 0;
        let ea = 0;
        let soon = 0;
        riskState.rows.forEach(rec => {
            if (!rec) return;
            if (rec.demos > 0) demos += 1;
            if (rec.earlyAccess === true) ea += 1;
            if (rec.comingSoon === true) soon += 1;
        });
        note(t('riskSummary', { n: riskState.rows.size, d: demos, e: ea, s: soon }) + ' · ' + ageText(riskState.at));
        if (riskState.failed) note(t('riskFailed', { n: riskState.failed }));
        // 即将推出里命中的单独列出来，盲买决策就在这一段
        const keys = riskFilterKeys();
        const shown = rows.filter(row => row.badges.some(item => keys.indexOf(item.key) >= 0));
        if (!shown.length) { note(t('riskFilterEmpty')); return; }
        shown.forEach(row => {
            const line = document.createElement('div');
            line.className = 'spc-cross-row';
            const name = document.createElement('span');
            name.className = 'spc-cross-name';
            name.textContent = row.card.name || row.card.appId;
            line.appendChild(name);
            row.badges.filter(item => keys.indexOf(item.key) >= 0).forEach(item => {
                const badge = document.createElement('span');
                badge.className = 'spc-badge spc-badge-' + item.tone;
                badge.textContent = item.text;
                line.appendChild(badge);
            });
            host.appendChild(line);
        });
    }
    function paintCluster(host, cards) {
        if (!host) return;
        host.replaceChildren();
        const groups = clusterRows(cards);
        if (!groups.length) {
            const empty = document.createElement('p');
            empty.className = 'spc-cross-summary';
            empty.textContent = t('clusterNone');
            host.appendChild(empty);
            return;
        }
        const max = groups.reduce((acc, group) => Math.max(acc, group.total), 0) || 1;
        groups.forEach(group => {
            const line = document.createElement('div');
            line.className = 'spc-cluster-row' + (group.crowded ? ' is-crowded' : '');
            const label = document.createElement('span');
            label.className = 'spc-cluster-label';
            label.textContent = group.label;
            const bar = document.createElement('span');
            bar.className = 'spc-cluster-bar';
            const fill = document.createElement('i');
            fill.style.width = Math.round((group.total / max) * 100) + '%';
            bar.appendChild(fill);
            const count = document.createElement('span');
            count.className = 'spc-cluster-count';
            count.textContent = t('clusterCount', { n: group.total, w: group.wish });
            line.append(label, bar, count);
            if (group.crowded) {
                const badge = document.createElement('span');
                badge.className = 'spc-badge spc-badge-mid';
                badge.textContent = t('clusterBadge');
                line.appendChild(badge);
            }
            host.appendChild(line);
        });
    }
    registerSlot({
        id: 'summary',
        order: 10,
        mount: () => `<p class="spc-summary" data-spc-bind="summary"></p><p class="spc-note">${t('upcomingNote')}</p>`,
        bind() {},
        update(ctx) {
            const el = panelRoot.querySelector('[data-spc-bind="summary"]');
            const next = summaryText(ctx.cards);
            if (el && el.textContent !== next) el.textContent = next;
        },
    });
    registerSlot({
        id: 'view',
        order: 20,
        mount: () => `
            <label class="spc-check"><input type="checkbox" data-spc-set="showFx"> ${t('showFx')}</label>
            <label class="spc-check"><input type="checkbox" data-spc-set="highlightWishlist"> ${t('wishMark')}</label>
            <label class="spc-check"><input type="checkbox" data-spc-set="wishlistOnly"> ${t('wishOnly')}</label>
            <label class="spc-check"><input type="checkbox" data-spc-set="horizonOn"> ${t('horizon', { n: DEFAULTS.horizonDays })}</label>
            <label class="spc-field">${t('home')}
                ${currencyPick('data-spc-set="home"', DEFAULTS.home)}
            </label>
            <details class="spc-advanced">
                <summary>${t('advancedMore')}</summary>
                <div class="spc-advanced-body">
                    <label class="spc-check"><input type="checkbox" data-spc-set="crossOn"> ${t('autoCross')}</label>
                    <label class="spc-check"><input type="checkbox" data-spc-set="reviewOn"> ${t('autoReview')}</label>
                    <label class="spc-check"><input type="checkbox" data-spc-set="dealsOn"> ${t('autoDeals')}</label>
                    <label class="spc-check"><input type="checkbox" data-spc-set="notifyRelease"> ${t('notifyRelease')}</label>
                </div>
            </details>`,
        bind(root) {
            // 展开/收起「更多设置」会改变面板高度，拖过的面板要重新收回可视区
            root.querySelectorAll('details.spc-advanced').forEach(box => {
                box.addEventListener('toggle', () => { handlePanelResize(); });
            });
            root.querySelectorAll('[data-spc-set]').forEach(input => {
                if (input.classList.contains('spc-pick')) return;
                input.addEventListener('change', () => {
                    const key = input.getAttribute('data-spc-set');
                    if (input.type === 'checkbox') settings[key] = input.checked;
                    else settings[key] = input.value;
                    if (key === 'home') settings.calcTo = settings.home;
                    settings = saveSettings(settings);
                    syncPanelInputs();
                    refresh();
                });
            });
        },
        update() { syncPanelInputs(); },
    });
    // 汇率来源：自动（公开接口 + 本地快照兜底）还是手动（用户自己钉一个汇率）。
    // 1.8.0 收进「高级」折叠区，首屏只留一行摘要 + 刷新按钮，免得把价格计算器挤下去。
    // 折叠的只是 UI：fxStatus 双锚点明细、手动汇率、三锚点对照全都还在。
    registerSlot({
        id: 'fxSource',
        order: 25,
        mount: () => `
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('fxSource')}</span>
                    <span class="spc-subhead-actions">
                        <button type="button" class="spc-textbtn" data-spc-fx-refresh>${t('fxRefresh')}</button>
                        <button type="button" class="spc-textbtn" data-spc-fx-toggle>${t('fxAdvanced')}</button>
                    </span>
                </div>
                <p class="spc-note spc-fx-brief" data-spc-bind="fxBrief"></p>
                <div class="spc-fx-advanced" data-spc-fx-advanced hidden>
                <p class="spc-note" data-spc-bind="fxStatus"></p>
                <div class="spc-presets">
                    <button type="button" class="spc-chip" data-spc-fx-mode="auto">${t('fxAuto')}</button>
                    <button type="button" class="spc-chip" data-spc-fx-mode="manual">${t('fxManualMode')}</button>
                    <button type="button" class="spc-chip" data-spc-fx-fill>${t('fxFillCurrent')}</button>
                </div>
                <div class="spc-manual">
                    <div class="spc-calc-row">
                        <label>${t('fxManualCurrency')}${currencyPick('data-spc-manual-currency="1"', DEFAULTS.home)}</label>
                        <label>${t('fxManualPer')}<select data-spc-manual-per>
                            <option value="usd">${t('fxManualUsd')}</option>
                            <option value="cur">${t('fxManualCur')}</option>
                        </select></label>
                        <label>${t('fxManualValue')}<input type="text" inputmode="decimal" data-spc-manual-value></label>
                    </div>
                    <div class="spc-presets">
                        <button type="button" class="spc-chip" data-spc-fx-apply>${t('fxApply')}</button>
                        <button type="button" class="spc-chip" data-spc-fx-auto>${t('fxRestoreAuto')}</button>
                    </div>
                </div>
                <div class="spc-fx-compare">
                    <div class="spc-compare-head" data-spc-bind="fxCompareHead"></div>
                    <div data-spc-bind="fxCompare"></div>
                </div>
                </div>
            </div>`,
        bind(root) {
            const refreshBtn = root.querySelector('[data-spc-fx-refresh]');
            if (refreshBtn) refreshBtn.addEventListener('click', () => { refreshRates(); });
            const toggleBtn = root.querySelector('[data-spc-fx-toggle]');
            if (toggleBtn) toggleBtn.addEventListener('click', () => {
                const box = root.querySelector('[data-spc-fx-advanced]');
                if (!box) return;
                box.hidden = !box.hidden;
                toggleBtn.classList.toggle('is-on', !box.hidden);
                if (!box.hidden) paintFxCompare();
                handlePanelResize();
            });
            const fillBtn = root.querySelector('[data-spc-fx-fill]');
            if (fillBtn) fillBtn.addEventListener('click', () => { fillCurrentManualRate(); });
            root.querySelectorAll('[data-spc-fx-mode]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const mode = btn.getAttribute('data-spc-fx-mode');
                    if (mode === 'manual') {
                        settings.fxMode = 'manual';
                        settings = saveSettings(settings);
                        applyFxOverride();
                        syncPanelInputs();
                        refresh();
                        return;
                    }
                    restoreAutoRate();
                });
            });
            const applyBtn = root.querySelector('[data-spc-fx-apply]');
            if (applyBtn) applyBtn.addEventListener('click', () => { applyManualRateSetting(); });
            const autoBtn = root.querySelector('[data-spc-fx-auto]');
            if (autoBtn) autoBtn.addEventListener('click', () => { restoreAutoRate(); });
            const per = root.querySelector('[data-spc-manual-per]');
            if (per) per.addEventListener('change', () => {
                settings.fxManual = Object.assign({}, settings.fxManual, { per: per.value === 'cur' ? 'cur' : 'usd' });
                settings = saveSettings(settings);
                syncPanelInputs();
            });
            const value = root.querySelector('[data-spc-manual-value]');
            if (value) value.addEventListener('change', () => {
                settings.fxManual = Object.assign({}, settings.fxManual, { value: String(value.value || '').trim() });
                settings = saveSettings(settings);
                syncPanelInputs();
            });
        },
        update() {
            if (!panelRoot) return;
            const host = panelRoot.querySelector('[data-spc-bind="fxStatus"]');
            if (host) {
                const next = fxStatusText();
                if (host.textContent !== next) host.textContent = next;
            }
            panelRoot.querySelectorAll('[data-spc-fx-mode]').forEach(btn => {
                btn.classList.toggle('is-on', btn.getAttribute('data-spc-fx-mode') === settings.fxMode);
            });
            const manual = panelRoot.querySelector('.spc-manual');
            if (manual) manual.classList.toggle('is-on', settings.fxMode === 'manual');
            const brief = panelRoot.querySelector('[data-spc-bind="fxBrief"]');
            if (brief) {
                const next = fxBriefText();
                if (brief.textContent !== next) brief.textContent = next;
            }
            paintFxCompare();
        },
    });
    registerSlot({
        id: 'budget',
        order: 30,
        mount: () => `<div data-spc-bind="budget"></div>`,
        bind() {},
        update(ctx) {
            const host = panelRoot && panelRoot.querySelector('[data-spc-bind="budget"]');
            if (!host) return;
            const view = budgetView(ctx.cards, ctx.settings);
            if (host.getAttribute('data-sig') !== view.sig) {
                host.setAttribute('data-sig', view.sig);
                paintBudget(host, view);
            }
        },
    });
    // 分析标签页：比价 / 口碑 / 风险 / 扎堆 / 导出，和预算合计拆开，各自成卡片
    registerSlot({
        id: 'analysis',
        order: 35,
        mount: () => `
            <div class="spc-export-bar">
                <button type="button" class="spc-chip" data-spc-export="md">${t('exportMd')}</button>
                <button type="button" class="spc-chip" data-spc-export="csv">${t('exportCsv')}</button>
                <button type="button" class="spc-chip" data-spc-export="json">${t('exportJson')}</button>
                <button type="button" class="spc-chip" data-spc-refresh>${t('refreshData')}</button>
                <span class="spc-export-note" data-spc-bind="exportNote"></span>
            </div>
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('cross')}</span>
                    <span class="spc-subhead-actions">
                        <select data-spc-cross-sort-select aria-label="${t('crossSortLabel')}">
                            <option value="default">${t('crossSortDefault')}</option>
                            <option value="name">${t('crossColGame')}</option>
                            <option value="home">${t('crossColHome')}</option>
                            <option value="lowest">${t('crossColLowest')}</option>
                            <option value="save">${t('crossColSave')}</option>
                        </select>
                        <button type="button" class="spc-textbtn" data-spc-cross-start>${t('crossStart')}</button>
                    </span>
                </div>
                <div class="spc-regions" data-spc-regions>${regionChipsHtml()}</div>
                <p class="spc-note">${t('regionNote')}</p>
                <div data-spc-bind="cross"></div>
            </div>
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('cluster')}</span></div>
                <div data-spc-bind="cluster"></div>
            </div>
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('review')}</span><button type="button" class="spc-textbtn" data-spc-review-start>${t('reviewStart')}</button></div>
                <div data-spc-bind="review"></div>
            </div>
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('risk')}</span><button type="button" class="spc-textbtn" data-spc-risk-start>${t('riskScan')}</button></div>
                <div class="spc-presets spc-risk-filters" data-spc-risk-filters role="group" aria-label="${t('riskFilterLabel')}">
                    <button type="button" class="spc-chip" data-spc-risk-filter="all">${t('riskFilterAll')}<b class="spc-chip-count" data-spc-risk-count="all">0</b></button>
                    <button type="button" class="spc-chip" data-spc-risk-filter="demo">${t('riskDemo')}<b class="spc-chip-count" data-spc-risk-count="demo">0</b></button>
                    <button type="button" class="spc-chip" data-spc-risk-filter="ea">${t('riskEa')}<b class="spc-chip-count" data-spc-risk-count="ea">0</b></button>
                    <button type="button" class="spc-chip" data-spc-risk-filter="soon">${t('riskSoon')}<b class="spc-chip-count" data-spc-risk-count="soon">0</b></button>
                </div>
                <div class="spc-risk-list" data-spc-bind="risk"></div>
            </div>`,
        bind(root) {
            const btn = root.querySelector('[data-spc-cross-start]');
            if (btn) btn.addEventListener('click', () => startCrossCompare({ retry: true }));
            // 跨区比价表头：点表头排序（同一列再点一次反向），下拉与表头共用一份状态
            const crossHost = root.querySelector('[data-spc-bind="cross"]');
            if (crossHost) {
                crossHost.addEventListener('click', event => {
                    const th = event.target && event.target.closest
                        ? event.target.closest('[data-spc-cross-sort]')
                        : null;
                    if (!th || !crossHost.contains(th)) return;
                    const key = th.getAttribute('data-spc-cross-sort');
                    const dir = crossSort.key === key && crossSort.dir === 'asc' ? 'desc' : 'asc';
                    setCrossSort(key, dir);
                });
            }
            const crossSortSelect = root.querySelector('[data-spc-cross-sort-select]');
            if (crossSortSelect) {
                crossSortSelect.addEventListener('change', () => {
                    setCrossSort(crossSortSelect.value, 'asc');
                });
            }
            const reviewBtn = root.querySelector('[data-spc-review-start]');
            if (reviewBtn) reviewBtn.addEventListener('click', () => startReviews(false));
            const riskBtn = root.querySelector('[data-spc-risk-start]');
            if (riskBtn) riskBtn.addEventListener('click', () => startRiskScan());
            // 风险按标签筛选：点一下只留该标签的行；计数写在芯片上，跟扫描结果无关
            root.querySelectorAll('[data-spc-risk-filter]').forEach(chip => {
                chip.addEventListener('click', () => {
                    const key = chip.getAttribute('data-spc-risk-filter');
                    if (RISK_FILTERS.indexOf(key) < 0) return;
                    if (settings.riskFilter === key) return;
                    settings.riskFilter = key;
                    settings = saveSettings(settings);
                    paintRisk(panelRoot && panelRoot.querySelector('[data-spc-bind="risk"]'), lastCards);
                });
            });
            const refreshBtn = root.querySelector('[data-spc-refresh]');
            if (refreshBtn) refreshBtn.addEventListener('click', () => {
                // 明确点「刷新」才无视缓存，但只重取已经加载过的那几块，
                // 不当场给没打开过的口碑/风险也来一轮几十个请求。
                refreshAnalysisData();
            });
            // 区域勾选：至少留一个，否则比价无从谈起
            root.querySelectorAll('[data-spc-region]').forEach(chip => {
                chip.addEventListener('click', () => {
                    const code = chip.getAttribute('data-spc-region');
                    const list = (settings.crossRegions || []).slice();
                    const at = list.indexOf(code);
                    if (at >= 0) {
                        if (list.length <= 1) return;
                        list.splice(at, 1);
                    } else {
                        list.push(code);
                    }
                    settings.crossRegions = list;
                    settings = saveSettings(settings);
                    syncRegionChips();
                    // 区域集合变了，旧结果不能留：直接重比一次（缓存对不上区域会整批重取）
                    if (crossState.rows.size || settings.crossOn) startCrossCompare();
                    repaint();
                });
            });
            root.querySelectorAll('[data-spc-export]').forEach(exportBtn => {
                exportBtn.addEventListener('click', () => exportList(exportBtn.getAttribute('data-spc-export')));
            });
        },
        update(ctx) {
            const rows = budgetRows(ctx.cards);
            syncRegionChips();
            // 下拉与表头指示永远同步：谁改的都一样
            const sortSelect = panelRoot && panelRoot.querySelector('[data-spc-cross-sort-select]');
            if (sortSelect && sortSelect.value !== crossSort.key) sortSelect.value = crossSort.key;
            ensureCross(rows);
            paintCross(panelRoot && panelRoot.querySelector('[data-spc-bind="cross"]'), rows);
            paintReviews(panelRoot && panelRoot.querySelector('[data-spc-bind="review"]'), rows);
            paintRisk(panelRoot && panelRoot.querySelector('[data-spc-bind="risk"]'), ctx.cards);
            paintCluster(panelRoot && panelRoot.querySelector('[data-spc-bind="cluster"]'), ctx.cards);
            ensureReviews(ctx.cards);
        },
    });
    // 折扣标签页：目标是「即将推出 × 愿望单」，列出官方现价与好评摘要；
    // 1.15.0 加折扣力度筛选 + 行内/批量加购暂存（与购物车增强 SCE 互通）；
    // 1.15.1 工具条分组重排：排序 / 筛选 / 批量各占一行带小标签，批量按钮平分整行，
    // 不再是三排同款小药丸堆在一起让人猜哪个是哪个。
    registerSlot({
        id: 'deals',
        order: 37,
        mount: () => `
            <div class="spc-sec">
                <div class="spc-subhead"><span>${t('deals')}</span><button type="button" class="spc-textbtn" data-spc-deal-start>${t('dealsStart')}</button></div>
                <div class="spc-deal-toolbar">
                    <div class="spc-deal-toolrow">
                        <span class="spc-deal-toollabel">${t('dealsGroupSort')}</span>
                        <div class="spc-presets">
                            <button type="button" class="spc-chip" data-spc-deal-sort="discount">${t('dealsSortDiscount')}</button>
                            <button type="button" class="spc-chip" data-spc-deal-sort="review">${t('dealsSortScore')}</button>
                            <button type="button" class="spc-chip" data-spc-deal-sort="price">${t('dealsSortPrice')}</button>
                        </div>
                        <button type="button" class="spc-chip spc-deal-sharebtn" data-spc-deal-share>${t('dealsShare')}</button>
                    </div>
                    <div class="spc-deal-toolrow">
                        <span class="spc-deal-toollabel">${t('dealsGroupFilter')}</span>
                        <div class="spc-presets spc-deal-filters">
                            <button type="button" class="spc-chip" data-spc-deal-filter="all">${t('dealsFilterAll')}<b class="spc-chip-count" data-spc-deal-fcount="all">0</b></button>
                            <button type="button" class="spc-chip" data-spc-deal-filter="deal">${t('dealsFilterDeal')}<b class="spc-chip-count" data-spc-deal-fcount="deal">0</b></button>
                            <button type="button" class="spc-chip" data-spc-deal-filter="d50">${t('dealsFilter50')}<b class="spc-chip-count" data-spc-deal-fcount="d50">0</b></button>
                            <button type="button" class="spc-chip" data-spc-deal-filter="d80">${t('dealsFilter80')}<b class="spc-chip-count" data-spc-deal-fcount="d80">0</b></button>
                        </div>
                    </div>
                    <div class="spc-deal-toolrow">
                        <span class="spc-deal-toollabel">${t('dealsGroupBatch')}</span>
                        <div class="spc-presets spc-deal-batch">
                            <button type="button" class="spc-chip is-primary" data-spc-deal-batch="add" title="${t('dealsBatchAddTitle')}">${t('dealsBatchAdd')}</button>
                            <button type="button" class="spc-chip" data-spc-deal-batch="shelve" title="${t('dealsBatchShelveTitle')}">${t('dealsBatchShelve')}</button>
                        </div>
                    </div>
                </div>
                <div data-spc-bind="deals"></div>
            </div>`,
        bind(root) {
            // 整批重扫：价格随时在变，点按钮就要新的，不吃内存缓存
            const btn = root.querySelector('[data-spc-deal-start]');
            if (btn) btn.addEventListener('click', () => startDealScan(true));
            root.querySelectorAll('[data-spc-deal-sort]').forEach(chip => {
                chip.addEventListener('click', () => {
                    const key = chip.getAttribute('data-spc-deal-sort');
                    if (key !== 'discount' && key !== 'review' && key !== 'price') return;
                    dealState.sort = key;
                    repaint();
                });
            });
            // 折扣力度筛选：记进设置（下次开页还在），计数在 update 里刷
            root.querySelectorAll('[data-spc-deal-filter]').forEach(chip => {
                chip.addEventListener('click', () => {
                    const key = chip.getAttribute('data-spc-deal-filter');
                    if (DEAL_FILTERS.indexOf(key) < 0) return;
                    if (settings.dealFilter === key) return;
                    settings.dealFilter = key;
                    settings = saveSettings(settings);
                    dealState.filter = key;
                    repaint();
                });
            });
            root.querySelectorAll('[data-spc-deal-batch]').forEach(chip => {
                chip.addEventListener('click', () => {
                    const mode = chip.getAttribute('data-spc-deal-batch');
                    if (mode !== 'add' && mode !== 'shelve') return;
                    dealCartBatchRun(mode);
                });
            });
            // 行内加购 / 暂存：列表每次重绘都重建，委托到常驻宿主上只绑一次
            const host = root.querySelector('[data-spc-bind="deals"]');
            if (host) host.addEventListener('click', event => {
                const target = event.target && event.target.closest
                    ? event.target.closest('[data-spc-deal-cart]')
                    : null;
                if (!target || !host.contains(target) || target.disabled) return;
                event.preventDefault();
                event.stopPropagation();
                dealCartAction(target.getAttribute('data-appid'), target.getAttribute('data-spc-deal-cart'));
            });
            const shareBtn = root.querySelector('[data-spc-deal-share]');
            if (shareBtn) shareBtn.addEventListener('click', () => {
                // 分享口径跟随筛选：看到什么就分享什么
                const items = dealFilterItems(
                    dealSortItems(dealView(dealTargets(lastCards), cardMetaMap(lastCards)).items),
                    dealState.filter,
                );
                if (!items.length) { toast(t('dealsShareEmpty')); return; }
                shareDealCard(items);
                toast(t('dealsShared'));
            });
        },
        update(ctx) {
            const host = panelRoot && panelRoot.querySelector('[data-spc-bind="deals"]');
            ensureDeals(ctx.cards);
            dealState.filter = settings.dealFilter;
            if (host) paintDeals(host, ctx.cards);
            const startBtn = panelRoot && panelRoot.querySelector('[data-spc-deal-start]');
            if (startBtn) {
                startBtn.disabled = dealState.loading;
                startBtn.textContent = dealState.loading ? t('dealsScanningShort') : t('dealsStart');
                startBtn.classList.toggle('is-busy', dealState.loading);
                // 还没扫过时把主按钮点亮：列表里空着，就差这一下
                startBtn.classList.toggle('is-primary', !dealState.at && !dealState.loading);
            }
            if (panelRoot) {
                panelRoot.querySelectorAll('[data-spc-deal-sort]').forEach(chip => {
                    chip.classList.toggle('is-on', chip.getAttribute('data-spc-deal-sort') === dealState.sort);
                });
                // 筛选芯片：选中态 + 各档计数（点之前就能看出哪个档有货）
                const items = dealView(dealTargets(ctx.cards), cardMetaMap(ctx.cards)).items;
                panelRoot.querySelectorAll('[data-spc-deal-filter]').forEach(chip => {
                    const key = chip.getAttribute('data-spc-deal-filter');
                    chip.classList.toggle('is-on', key === dealState.filter);
                    const count = chip.querySelector('[data-spc-deal-fcount]');
                    if (count) count.textContent = String(dealFilterItems(items, key).length);
                });
                // 批量工具条：暂存依赖 SCE 信标；扫描中 / 批量中禁用，进行中显进度
                const sce = cartScePresent();
                panelRoot.querySelectorAll('[data-spc-deal-batch]').forEach(chip => {
                    const mode = chip.getAttribute('data-spc-deal-batch');
                    chip.style.display = mode === 'shelve' && !sce ? 'none' : '';
                    chip.disabled = dealState.loading || !!dealCartBatch;
                    if (dealCartBatch && dealCartBatch.mode === mode) {
                        chip.textContent = t('dealsBatchRunning', { done: dealCartBatch.done, total: dealCartBatch.total });
                    } else {
                        chip.textContent = mode === 'shelve' ? t('dealsBatchShelve') : t('dealsBatchAdd');
                    }
                });
            }
        },
    });
    // ── 月历：全站每天发售 / 预售数量 ────────────────────────────────────────
    // 数据源是 Steam 商店搜索接口（免鉴权、同源）。实测（2026-12-06，Edge 160，登录态）：
    //   · GET /search/results/?...&infinite=1 → JSON { total_count, results_html }
    //     results_html 里每行是 a.search_result_row，带 data-ds-appid / .title /
    //     .search_released（发售日文本）/ .search_capsule img /
    //     .search_price_discount_combined[data-price-final]
    //   · count 上限 100：传 1000 也只回 100 条，只能一页 100 条地翻
    //   · 已发售口径 sort_by=Released_DESC：新→旧，具体日期在前、模糊日期垫底
    //   · 待发售口径 filter=comingsoon&sort_by=Released_ASC：旧→新，但**具体日期只覆盖
    //     未来约 4 周**（实测 12/7–12/31 共 1120 款），再往后全是「2026 年」「2026 年 12 月」
    //     「2026 年第四季度」这类模糊值且顺序不单调 —— 所以待发售侧只能顺序扫，
    //     扫进模糊块就停，不能二分
    //   · filter=preorder / prepurchase 是**无效值**（返回全量 156781），别拿来当预购口径
    //   · 「预售」口径 = 待发售（coming soon）；已有标价的额外打「已开预购」角标。
    //     实测即将推出前 100 行里付费标价 0 款、免费 4 款 —— 靠标价当主口径会几乎全空
    //   · 全站每天发售 33–251 款（12/1 251、12/2 194、12/3 175、12/4 215、12/5 133、
    //     12/6 35），整月约 20–60 次请求 → 手动触发 + 12 小时缓存
    //   · 封面图只有带内容哈希的新路径（老 CDN 路径对新游戏 404），所以图片 URL 必须随行存
    const CAL_KEY = 'spc_cal_v2';
    const CAL_TTL = 12 * 60 * 60 * 1000;
    const CAL_PAGE = 100;        // 搜索接口 count 的实际上限
    const CAL_MAX_PAGES = 40;    // 单侧顺序扫描上限（4000 款）
    const CAL_PROBE_MAX = 24;    // 二分定位最多探几次页
    const CAL_LIST_STEP = 60;    // 详情列表每次渲染多少行
    const CAL_KEEP_MONTHS = 6;   // 落盘缓存最多留几个月
    const CAL_MONTH_WORDS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

    function calMonthWord(name) {
        return CAL_MONTH_WORDS[String(name || '').toLowerCase().slice(0, 3)] || 0;
    }
    function calMonthKey(year, month) {
        return String(year) + '-' + String(month).padStart(2, '0');
    }
    function calMonthRange(year, month) {
        const start = new Date(year, month - 1, 1);
        start.setHours(0, 0, 0, 0);
        const end = new Date(year, month, 1);
        end.setHours(0, 0, 0, 0);
        return { start: start.getTime(), end: end.getTime() };
    }
    // 周一起始的月历网格：5~6 周 × 7 天，每格 { ts, day, month, year, inMonth }。
    // 前后补齐的格子是别的月份，渲染时标 is-out，不参与当月合计。
    function buildMonthGrid(year, month) {
        const range = calMonthRange(year, month);
        const lead = (new Date(range.start).getDay() + 6) % 7;
        const tail = (7 - ((new Date(range.end - DAY).getDay() + 6) % 7) - 1 + 7) % 7;
        const from = range.start - lead * DAY;
        const to = range.end + tail * DAY;
        const cells = [];
        for (let ts = from; ts < to; ts += DAY) {
            const d = new Date(ts);
            cells.push({
                ts,
                day: d.getDate(),
                month: d.getMonth() + 1,
                year: d.getFullYear(),
                inMonth: d.getFullYear() === year && d.getMonth() === month - 1,
            });
        }
        return cells;
    }
    // 搜索行的发售日文本 → { ts, precise, approx, label }；认不出来返回 null。
    // 实测出现过的写法：
    //   「2026 年 12 月 6 日」「2026 年 12 月」「2026 年第四季度」「2026 年」
    //   「Dec 6, 2026」「6 Dec, 2026」「2027」「Q1 2027」「2026-12-06」
    // precise=false（只有年 / 年月 / 季度）不进日历格子，只进「日期待定」计数 ——
    // 把「2026 年」当成 1 月 1 日塞进格子会骗人。
    function parseCalDate(raw) {
        const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
        if (!text) return null;
        const mk = (y, m, d, precise, approx) => {
            if (!(y >= 1970 && y <= 2100) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return null;
            const date = new Date(y, m - 1, d);
            if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
            date.setHours(0, 0, 0, 0);
            return { label: text, ts: date.getTime(), precise: precise !== false, approx: approx || 'day' };
        };
        let m;
        if ((m = text.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日$/))) return mk(+m[1], +m[2], +m[3], true, 'day');
        if ((m = text.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月$/))) return mk(+m[1], +m[2], 1, false, 'month');
        if ((m = text.match(/^(\d{4})\s*年\s*第?\s*([一二三四1-4])\s*季度$/))) {
            const q = { '一': 1, '二': 2, '三': 3, '四': 4 }[m[2]] || Number(m[2]);
            if (q >= 1 && q <= 4) return mk(+m[1], (q - 1) * 3 + 1, 1, false, 'quarter');
            return null;
        }
        if ((m = text.match(/^(\d{4})\s*年?$/))) return mk(+m[1], 1, 1, false, 'year');
        if ((m = text.match(/^Q([1-4])\s*,?\s*(\d{4})$/i)) || (m = text.match(/^(\d{4})\s*Q([1-4])$/i))) {
            const qFirst = /^Q/i.test(text);
            const q = Number(qFirst ? m[1] : m[2]);
            const y = Number(qFirst ? m[2] : m[1]);
            if (q >= 1 && q <= 4) return mk(y, (q - 1) * 3 + 1, 1, false, 'quarter');
            return null;
        }
        if ((m = text.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?$/)) && calMonthWord(m[1])) {
            return mk(m[3] ? +m[3] : new Date().getFullYear(), calMonthWord(m[1]), +m[2], true, 'day');
        }
        if ((m = text.match(/^(\d{1,2})\s+([A-Za-z]+)\.?(?:,?\s*(\d{4}))?$/)) && calMonthWord(m[2])) {
            return mk(m[3] ? +m[3] : new Date().getFullYear(), calMonthWord(m[2]), +m[1], true, 'day');
        }
        if ((m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return mk(+m[1], +m[2], +m[3], true, 'day');
        return null;
    }
    // 搜索接口的两个口径。l= 跟着页面语言钉死，日期文本格式才可预期（解析器两种都认）。
    function calSearchUrl(kind, start) {
        const lang = (document.documentElement.lang || '').toLowerCase().startsWith('zh') ? 'schinese' : 'english';
        const base = 'https://store.steampowered.com/search/results/?query'
            + '&start=' + (Number(start) || 0)
            + '&count=' + CAL_PAGE
            + '&category1=998&infinite=1'
            + '&l=' + lang;
        return kind === 'upcoming'
            ? base + '&filter=comingsoon&sort_by=Released_ASC'
            : base + '&sort_by=Released_DESC';
    }
    // 搜索结果 HTML → 行数组。DOM 解析，认不出的行直接丢，绝不硬凑。
    function parseCalRows(html) {
        const out = [];
        if (!html) return out;
        let root;
        try {
            // Steam 的 results_html 每行都带 onmouseover / onmouseout。这段 HTML 只用来取数、
            // 从不渲染，但在 Steam 的严格 CSP 下，innerHTML 解析会把每个内联处理器都编译一次
            // 并各报一条「Executing inline event handler」违规 —— 整月汇总实测 5000+ 条，
            // 把真正的报错全冲掉。解析前先剥掉 on* 属性，取到的字段不变。
            root = document.createElement('div');
            root.innerHTML = String(html).replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
        } catch (e) { return out; }
        root.querySelectorAll('a.search_result_row').forEach(anchor => {
            const appId = String(anchor.getAttribute('data-ds-appid') || appIdFromHref(anchor.getAttribute('href') || '')).trim();
            if (!appId) return;
            const titleEl = anchor.querySelector('.title');
            const relEl = anchor.querySelector('.search_released');
            const imgEl = anchor.querySelector('.search_capsule img');
            const priceBox = anchor.querySelector('.search_price_discount_combined');
            const priceFinal = priceBox ? Number(priceBox.getAttribute('data-price-final')) : NaN;
            // Steam 的搜索结果把「-10% / 原价 / 折后价 / 立省 10%。原价为…」全塞在
            // 一个块里。只取结构化字段，别把整段 textContent 塞进 360px 的清单。
            const discountBlock = priceBox ? priceBox.querySelector('.discount_block') : null;
            const finalPriceEl = priceBox ? priceBox.querySelector('.discount_final_price') : null;
            const originalPriceEl = priceBox ? priceBox.querySelector('.discount_original_price') : null;
            const discountPct = discountBlock
                ? Math.max(0, Math.round(Number(discountBlock.getAttribute('data-discount')) || 0))
                : 0;
            const priceNow = finalPriceEl ? String(finalPriceEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
            const priceWas = originalPriceEl ? String(originalPriceEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
            const platforms = [];
            anchor.querySelectorAll('.search_platforms .platform_img').forEach(el => {
                const cls = String(el.className || '');
                ['win', 'mac', 'linux'].forEach(name => { if (cls.indexOf(name) >= 0 && platforms.indexOf(name) < 0) platforms.push(name); });
            });
            out.push({
                appId,
                name: titleEl ? String(titleEl.textContent || '').trim() : '',
                image: imgEl ? String(imgEl.getAttribute('src') || '') : '',
                href: anchor.getAttribute('href') || ('https://store.steampowered.com/app/' + appId + '/'),
                date: parseCalDate(relEl ? relEl.textContent : ''),
                priceFinal: Number.isFinite(priceFinal) ? priceFinal : null,
                // priceText 保留原始整段（调试 / 导出用）；清单只读下面三个结构化字段
                priceText: priceBox ? String(priceBox.textContent || '').replace(/\s+/g, ' ').trim() : '',
                priceNow,
                priceWas,
                discountPct,
                platforms,
            });
        });
        return out;
    }
    // 把两侧的行按天归堆。纯函数：给行数组和月份区间，产出 { days, stat }。
    //   days: Map<ts, { released: [row], upcoming: [row] }>（只装当月、且有具体日期的）
    //   stat: { released, upcoming, unscheduled, unparsed, outOfRange }
    function aggregateCal(releasedRows, upcomingRows, range) {
        const days = new Map();
        const stat = { released: 0, upcoming: 0, unscheduled: 0, unparsed: 0, outOfRange: 0 };
        const put = (kind, rows) => {
            (rows || []).forEach(row => {
                const date = row && row.date;
                if (!date) { stat.unparsed += 1; return; }
                if (!date.precise) { stat.unscheduled += 1; return; }
                if (!(date.ts >= range.start && date.ts < range.end)) { stat.outOfRange += 1; return; }
                let bucket = days.get(date.ts);
                if (!bucket) { bucket = { released: [], upcoming: [] }; days.set(date.ts, bucket); }
                bucket[kind].push(row);
                stat[kind] += 1;
            });
        };
        put('released', releasedRows);
        put('upcoming', upcomingRows);
        return { days, stat };
    }
    // 一天的清单排序：你的游戏置顶，其余按名字（中文按 localeCompare，英文不乱序）。
    // 纯函数，不改入参数组。
    function sortCalDayRows(rows, mine) {
        const owned = mine instanceof Set ? mine : new Set(mine || []);
        return (rows || []).slice().sort((a, b) => {
            const am = owned.has(String(a.appId)) ? 1 : 0;
            const bm = owned.has(String(b.appId)) ? 1 : 0;
            if (am !== bm) return bm - am;
            return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }

    // 落盘缓存只存「每天有哪些 appId」+ 统计，不存整行（整行带封面 URL，一个月约 400KB，
    // 存几个月会把 GM 存储撑爆）。行详情留在内存里；刷新页面后点某一天会按天补取。
    const calMonths = new Map();
    const calState = {
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
        loading: false,
        error: '',
        progress: { pages: 0, rows: 0 },
        pickedTs: 0,
        shown: CAL_LIST_STEP,
        full: false,
        dayLoading: false,
    };
    let calScanToken = 0;

    function calBucket(year, month) {
        const key = calMonthKey(year, month);
        let bucket = calMonths.get(key);
        if (!bucket) {
            bucket = { key, year, month, days: new Map(), rows: new Map(), stat: null, cov: null, at: 0, fromCache: false, hydrated: false };
            calMonths.set(key, bucket);
        }
        return bucket;
    }
    function readCalCache() {
        const hit = readCacheEntry(CAL_KEY, CAL_TTL);
        const data = hit && hit.data && typeof hit.data === 'object' ? hit.data : null;
        return data && data.months && typeof data.months === 'object' ? data : { months: {} };
    }
    // 缓存命中就把当月的 appId 骨架灌进 bucket：格子上的数字立刻可看，
    // 详情要等点某一天时按天补取（见 loadCalDayRows）。
    function hydrateCalBucket(bucket) {
        if (bucket.hydrated) return;
        bucket.hydrated = true;
        let cache;
        try { cache = readCalCache(); } catch (e) { return; }
        const hit = cache.months[bucket.key];
        if (!hit || !hit.days || typeof hit.days !== 'object') return;
        Object.keys(hit.days).forEach(tsKey => {
            const ts = Number(tsKey);
            if (!Number.isFinite(ts)) return;
            const cell = hit.days[tsKey] || {};
            bucket.days.set(ts, {
                released: (cell.r || []).map(String),
                upcoming: (cell.u || []).map(String),
            });
        });
        bucket.stat = hit.stat || null;
        bucket.cov = hit.cov || null;
        bucket.at = Number(hit.at) || 0;
        bucket.fromCache = true;
    }
    function persistCalBucket(bucket) {
        let cache;
        try { cache = readCalCache(); } catch (e) { cache = { months: {} }; }
        const range = calMonthRange(bucket.year, bucket.month);
        const days = {};
        bucket.days.forEach((cell, ts) => {
            if (!(ts >= range.start && ts < range.end)) return;
            days[String(ts)] = { r: cell.released.slice(), u: cell.upcoming.slice() };
        });
        cache.months[bucket.key] = { at: Date.now(), stat: bucket.stat, cov: bucket.cov, days };
        const keys = Object.keys(cache.months).sort();
        while (keys.length > CAL_KEEP_MONTHS) delete cache.months[keys.shift()];
        try { writeCache(CAL_KEY, cache); } catch (e) { /* 存不进去不影响本次浏览 */ }
    }
    function calFetchJson(url) {
        const host = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        const viaPage = (host && typeof host.fetch === 'function')
            ? host.fetch(url, { credentials: 'include' }).then(resp => {
                if (resp && resp.status === 429) throw new Error('HTTP 429');
                return resp && resp.ok ? resp.json() : null;
            }).catch(err => {
                if (err && /429/.test(String(err.message || err))) throw err;   // 交给限流通道降温
                return null;
            })
            : Promise.resolve(null);
        return viaPage.then(json => (json && typeof json.results_html === 'string'
            ? json
            : gmFetch(url, 20000, { anonymous: false }).catch(() => null)));
    }
    // 一页搜索结果。走 steamStoreChannel：与口碑 / 风险扫描共用同域限流（间隔 220ms、429 冷却 30s）。
    function fetchCalPage(kind, start) {
        const url = calSearchUrl(kind, start);
        return steamStoreChannel.run(() => calFetchJson(url)).then(json => {
            if (!json || typeof json.results_html !== 'string') return null;
            return { total: Number(json.total_count) || 0, rows: parseCalRows(json.results_html) };
        }).catch(() => null);
    }
    // 扫一侧。range 是闭开区间 [start, end)。
    //   已发售（新→旧）：页码越大越旧 → 二分定位到「整页都 <= range.end」的第一页，再顺序扫到越过 range.start
    //   待发售（旧→新）：只有开头一段是具体日期，顺序扫；扫进模糊块就停，并把 knownUntil 记下来
    // cov.complete=false 表示这一侧没覆盖到区间边界，UI 要如实说明，不许假装数字是全的。
    async function scanCalSide(kind, range, token, onProgress) {
        const cov = { pages: 0, rows: 0, complete: false, truncated: false, knownFrom: 0, knownUntil: 0, total: 0, error: '' };
        const out = [];
        const probe = async pageIndex => {
            if (token && token !== calScanToken) throw new Error('cancelled');
            const page = await fetchCalPage(kind, pageIndex * CAL_PAGE);
            if (page) cov.pages += 1;
            return page;
        };
        const bounds = page => {
            const tsList = (page.rows || []).filter(row => row.date && row.date.precise).map(row => row.date.ts);
            if (!tsList.length) return { first: null, last: null, count: 0 };
            return { first: Math.max.apply(null, tsList), last: Math.min.apply(null, tsList), count: tsList.length };
        };
        const firstPage = await probe(0);
        if (!firstPage) { cov.error = 'fetch'; return { rows: out, cov }; }
        cov.total = firstPage.total;
        const pageCount = Math.max(1, Math.ceil(cov.total / CAL_PAGE));
        let cursor = 0;
        if (kind === 'released') {
            const b0 = bounds(firstPage);
            if (b0.count && b0.last > range.end) {
                let lo = 0;
                let hi = pageCount - 1;
                let steps = 0;
                while (lo < hi && steps < CAL_PROBE_MAX) {
                    const mid = Math.floor((lo + hi) / 2);
                    const page = await probe(mid);
                    steps += 1;
                    const b = page ? bounds(page) : null;
                    // 探不到 / 整页都已在 range.end 之后（含没有具体日期的页）→ 答案在更靠后
                    if (!b || !b.count || b.last <= range.end) hi = mid;
                    else lo = mid + 1;
                }
                cursor = lo;
            }
        }
        let page = cursor === 0 ? firstPage : await probe(cursor);
        let scanned = 0;
        while (page) {
            scanned += 1;
            const b = bounds(page);
            if (!b.count) break;   // 进了模糊日期块：这一侧没有更多可用数据
            cov.knownFrom = cov.knownFrom ? Math.min(cov.knownFrom, b.last) : b.last;
            cov.knownUntil = cov.knownUntil ? Math.max(cov.knownUntil, b.first) : b.first;
            (page.rows || []).forEach(row => {
                cov.rows += 1;
                const date = row.date;
                if (!date || !date.precise) return;
                if (date.ts >= range.start && date.ts < range.end) out.push(row);
            });
            if (onProgress) onProgress(cov);
            if (kind === 'released' && b.first < range.start) { cov.complete = true; break; }
            if (kind === 'upcoming' && b.last >= range.end) { cov.complete = true; break; }
            if (scanned >= CAL_MAX_PAGES) { cov.truncated = true; break; }
            cursor += 1;
            if (cursor >= pageCount) { cov.complete = true; break; }
            page = await probe(cursor);
        }
        return { rows: out, cov };
    }
    function mergeCalRows(bucket, kind, rows) {
        (rows || []).forEach(row => {
            if (!row || !row.appId || !row.date || !row.date.precise) return;
            bucket.rows.set(row.appId, row);
            let cell = bucket.days.get(row.date.ts);
            if (!cell) { cell = { released: [], upcoming: [] }; bucket.days.set(row.date.ts, cell); }
            const list = cell[kind];
            if (list.indexOf(row.appId) < 0) list.push(row.appId);
        });
    }
    // 「你的游戏」= 愿望单成员 ∪ 个人日历页上的卡片。两者都是「跟你有关」。
    function calMineSet() {
        const mine = new Set();
        try { (wishState.ids || new Set()).forEach(id => mine.add(String(id))); } catch (e) { /* ignore */ }
        (lastCards || []).forEach(card => { if (card && card.appId) mine.add(String(card.appId)); });
        return mine;
    }
    function calCellOf(bucket, ts) {
        return bucket.days.get(ts) || { released: [], upcoming: [] };
    }
    function calTotals(bucket, mine) {
        const range = calMonthRange(bucket.year, bucket.month);
        let released = 0;
        let upcoming = 0;
        let mineCount = 0;
        bucket.days.forEach((cell, ts) => {
            if (!(ts >= range.start && ts < range.end)) return;
            released += cell.released.length;
            upcoming += cell.upcoming.length;
            cell.released.concat(cell.upcoming).forEach(id => { if (mine.has(String(id))) mineCount += 1; });
        });
        return { released, upcoming, mine: mineCount };
    }
    // 汇总当前月。force=true 时无视缓存整批重取。
    async function startCalScan(force) {
        if (calState.loading) return false;
        const bucket = calBucket(calState.year, calState.month);
        if (!force && bucket.stat && bucket.days.size) return true;
        const token = ++calScanToken;
        const range = calMonthRange(bucket.year, bucket.month);
        // 重扫期间先把旧数据留一份：中途失败（限流 / 断网）时原样退回，
        // 免得用户刚点「重新汇总」就把上次的数字全清成空白。
        const prev = { days: bucket.days, rows: bucket.rows, stat: bucket.stat, cov: bucket.cov, at: bucket.at };
        calState.loading = true;
        calState.error = '';
        calState.progress = { pages: 0, rows: 0 };
        bucket.days = new Map();
        bucket.rows = new Map();
        bucket.stat = null;
        bucket.cov = null;
        bucket.fromCache = false;
        repaint();
        // 进度是两侧累加的：已发售侧扫完后再扫待发售侧，不能各报各的数
        let base = { pages: 0, rows: 0 };
        const onProgress = cov => {
            calState.progress = { pages: base.pages + (cov ? cov.pages : 0), rows: base.rows + (cov ? cov.rows : 0) };
            repaint();
        };
        const restore = () => {
            if (!prev.stat) return;
            bucket.days = prev.days;
            bucket.rows = prev.rows;
            bucket.stat = prev.stat;
            bucket.cov = prev.cov;
            bucket.at = prev.at;
        };
        try {
            const rel = await scanCalSide('released', range, token, onProgress);
            if (token !== calScanToken) return false;
            base = { pages: rel.cov.pages, rows: rel.cov.rows };
            const up = await scanCalSide('upcoming', range, token, onProgress);
            if (token !== calScanToken) return false;
            if (rel.cov.error && up.cov.error) { calState.error = 'fetch'; restore(); return false; }
            const agg = aggregateCal(rel.rows, up.rows, range);
            bucket.stat = Object.assign({}, agg.stat, {
                releasedPages: rel.cov.pages,
                upcomingPages: up.cov.pages,
                truncated: !!(rel.cov.truncated || up.cov.truncated),
                releasedComplete: rel.cov.complete,
                upcomingComplete: up.cov.complete,
                upcomingKnownUntil: up.cov.knownUntil || 0,
                releasedKnownFrom: rel.cov.knownFrom || 0,
            });
            bucket.cov = { released: rel.cov, upcoming: up.cov };
            mergeCalRows(bucket, 'released', rel.rows);
            mergeCalRows(bucket, 'upcoming', up.rows);
            bucket.at = Date.now();
            persistCalBucket(bucket);
            return true;
        } catch (error) {
            if (token === calScanToken && String(error && error.message) !== 'cancelled') {
                calState.error = String((error && error.message) || error);
                restore();
            }
            return false;
        } finally {
            if (token === calScanToken) {
                calState.loading = false;
                repaint();
            }
        }
    }
    // 点某一天但内存里没有行详情（刷新页面后只从缓存拿到了 appId 骨架）→ 按天补取。
    // 单天区间走同一个 scanCalSide：二分定位 + 读当天那几页，比整月重扫便宜得多。
    async function loadCalDayRows(ts) {
        const bucket = calBucket(calState.year, calState.month);
        const cell = calCellOf(bucket, ts);
        const missing = cell.released.concat(cell.upcoming).filter(id => !bucket.rows.has(id));
        if (!missing.length) return true;
        if (calState.dayLoading) return false;
        const token = ++calScanToken;
        calState.dayLoading = true;
        repaint();
        const range = { start: ts, end: ts + DAY };
        try {
            const rel = await scanCalSide('released', range, token, null);
            if (token !== calScanToken) return false;
            const up = await scanCalSide('upcoming', range, token, null);
            if (token !== calScanToken) return false;
            mergeCalRows(bucket, 'released', rel.rows);
            mergeCalRows(bucket, 'upcoming', up.rows);
            return true;
        } catch (error) {
            return false;
        } finally {
            if (token === calScanToken) {
                calState.dayLoading = false;
                repaint();
            }
        }
    }
    function calGoMonth(delta) {
        const d = new Date(calState.year, calState.month - 1 + delta, 1);
        calState.year = d.getFullYear();
        calState.month = d.getMonth() + 1;
        calState.pickedTs = 0;
        calState.shown = CAL_LIST_STEP;
        calState.error = '';
        hydrateCalBucket(calBucket(calState.year, calState.month));
        repaint();
        if (settings.calOn) startCalScan(false);
    }
    function calPickDay(ts) {
        calState.pickedTs = calState.pickedTs === ts ? 0 : ts;
        calState.shown = CAL_LIST_STEP;
        repaint();
        if (calState.pickedTs) loadCalDayRows(calState.pickedTs);
    }
    function calSetFull(on) {
        calState.full = !!on;
        if (panelRoot) {
            panelRoot.classList.toggle('spc-cal-full', calState.full);
            if (calState.full) {
                // 放大态由样式接管定位：把拖动留下的行内坐标清掉，否则 left/top 会把居中顶掉
                panelRoot.classList.remove('is-moved');
                panelRoot.style.left = '';
                panelRoot.style.top = '';
                panelRoot.style.right = '';
                panelRoot.style.bottom = '';
            } else {
                applyPanelPos(loadPanelPos());
                handlePanelResize();
            }
        }
        repaint();
    }
    function calAgeText(at) {
        if (!at) return '';
        const mins = Math.round((Date.now() - at) / 60000);
        if (mins < 2) return t('ageNow');
        if (mins < 60) return t('ageMinutes', { n: mins });
        const hours = Math.round(mins / 60);
        if (hours < 24) return t('ageHours', { n: hours });
        return t('ageDays', { n: Math.round(hours / 24) });
    }
    function calDayLabel(ts) {
        const d = new Date(ts);
        return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    }
    // 清单价格只留两行：现价（带折扣徽标）一行，原价划掉另起一行。
    // 新扫描的行直接带 priceNow / priceWas / discountPct；v1 缓存已随 CAL_KEY 升版丢弃，
    // 所以这里不再解析 Steam 那段「立省…原价为…折后为…」的长文本。
    function calPriceParts(row) {
        const now = String(row.priceNow || '').trim();
        const was = String(row.priceWas || '').trim();
        const pct = was ? Math.max(0, Math.round(Number(row.discountPct) || 0)) : 0;
        return { now: now || t('calNoPrice'), was, pct };
    }
    function calRowHtml(row, kind, mine) {
        const id = String(row.appId);
        const isMine = mine.has(id);
        const meta = [kind === 'upcoming' ? t('calUpcoming') : t('calReleased')];
        if (kind === 'upcoming' && row.priceFinal > 0) meta.push(t('calPreorder'));
        (row.platforms || []).forEach(name => {
            meta.push(name === 'win' ? t('calPlatformWin') : name === 'mac' ? t('calPlatformMac') : t('calPlatformLinux'));
        });
        const price = calPriceParts(row);
        const priceHtml = '<span class="spc-cal-price">'
            + '<span class="spc-cal-now">'
            + (price.pct ? '<span class="spc-cal-off">-' + price.pct + '%</span>' : '')
            + spcEscHtml(price.now)
            + '</span>'
            + (price.was ? '<span class="spc-cal-was">' + spcEscHtml(price.was) + '</span>' : '')
            + '</span>';
        const href = 'https://store.steampowered.com/app/' + id + '/';
        const art = row.image
            ? `<img class="spc-cal-art" src="${spcEscHtml(row.image)}" alt="" loading="lazy">`
            : '<span class="spc-cal-art spc-cal-art-empty"></span>';
        return `<a class="spc-cal-row${isMine ? ' is-mine' : ''}" href="${spcEscHtml(href)}" target="_blank" rel="noopener noreferrer">`
            + art
            + `<span class="spc-cal-main"><span class="spc-cal-name">${spcEscHtml(row.name || id)}</span>`
            + `<span class="spc-cal-meta">${spcEscHtml(meta.join(' · '))}</span></span>`
            + priceHtml
            + '</a>';
    }
    // 星期表头：中文是「一二三四五六日」逐字，英文是 'Mo Tu We …' 空格分隔。
    // 两种都切出 7 个标签 —— 旧的 charAt(i) 会把英文切成 M / o / T / u。
    function calWeekdayLabels() {
        const raw = String(t('calWeekdays') || '');
        const parts = raw.indexOf(' ') >= 0 ? raw.split(/\s+/).filter(Boolean) : raw.split('');
        const out = [];
        for (let i = 0; i < 7; i++) out.push(parts[i] || '');
        return out;
    }
    // 一天的拥挤度分档（0 = 没有数据）。按「当月最挤的一天」做相对分档，
    // 这样 251 款的大日子不会把 35 款也压成同一个色。纯函数。
    function calHeatLevel(count, max) {
        if (!(count > 0) || !(max > 0)) return 0;
        const ratio = count / max;
        if (ratio >= 0.75) return 4;
        if (ratio >= 0.5) return 3;
        if (ratio >= 0.25) return 2;
        return 1;
    }
    // 一个格子的 HTML。纯函数：给格子 + 当天数据 + 上下文，产出按钮字符串。
    //   · 别的月份的补齐格（is-out）只画日期：汇总只装当月，画 0 会骗人
    //   · 还没汇总（built=false）时画占位「–」而不是 0：没数据 ≠ 当天 0 款
    function calCellHtml(cell, day, opts) {
        const o = opts || {};
        const mine = o.mine && typeof o.mine.has === 'function' ? o.mine : new Set();
        const r = day.released.length;
        const u = day.upcoming.length;
        const pending = cell.inMonth && !o.built;
        const cls = ['spc-cal-cell'];
        if (!cell.inMonth) cls.push('is-out');
        if (cell.ts === o.todayTs) cls.push('is-today');
        if (cell.ts === o.pickedTs) cls.push('is-picked');
        if (r || u) cls.push('has-data');
        if (pending) cls.push('is-pending');
        const heat = cell.inMonth ? calHeatLevel(r + u, o.max || 0) : 0;
        if (heat) cls.push('heat-' + heat);
        const hasMine = day.released.concat(day.upcoming).some(id => mine.has(String(id)));
        const nums = cell.inMonth
            ? '<span class="spc-cal-nums">'
                + `<span class="spc-cal-r${r ? '' : ' is-zero'}">${r || (pending ? '–' : 0)}</span>`
                + `<span class="spc-cal-u${u ? '' : ' is-zero'}">${u || (pending ? '–' : 0)}</span>`
                + '</span>'
            : '<span class="spc-cal-nums is-out"></span>';
        const base = calDayLabel(cell.ts);
        const label = pending
            ? base + ' · ' + t('calPending')
            : base + (cell.inMonth ? ' · ' + t('calReleased') + ' ' + r + ' · ' + t('calUpcoming') + ' ' + u : '');
        const pressed = cell.ts === o.pickedTs ? 'true' : 'false';
        const todayAttr = cell.ts === o.todayTs ? ' aria-current="date"' : '';
        return `<button type="button" class="${cls.join(' ')}" data-spc-cal-ts="${cell.ts}" title="${spcEscHtml(label)}" aria-label="${spcEscHtml(label)}" aria-pressed="${pressed}"${todayAttr}>`
            + `<span class="spc-cal-d">${cell.day}</span>`
            + nums
            + (hasMine ? '<i class="spc-cal-mine" aria-hidden="true"></i>' : '')
            + '</button>';
    }
    // 图例：四个色块代替一整句纯文字，跟格子里的绿数 / 蓝数 / 热度底色 / 绿点一一对上。纯函数。
    function calLegendHtml() {
        const key = (cls, text) => `<span class="spc-cal-key"><i class="${cls}" aria-hidden="true"></i>${spcEscHtml(text)}</span>`;
        return key('spc-cal-key-r', t('calLegendReleased'))
            + key('spc-cal-key-u', t('calLegendUpcoming'))
            + key('spc-cal-key-heat', t('calLegendHeat'))
            + key('spc-cal-key-mine', t('calLegendMine'));
    }
    // 状态条：一句一行的大段文字改成徽标行，报错 / 汇总中 / 未汇总 / 数字一眼分得开。
    function calStatHtml(ctx) {
        const chips = [];
        const push = (text, tone) => chips.push(`<span class="spc-cal-chip${tone ? ' is-' + tone : ''}">${spcEscHtml(text)}</span>`);
        if (ctx.error) { push(t('calScanFail', { msg: ctx.error }), 'bad'); return chips.join(''); }
        if (ctx.loading) {
            push(t('calScanning', { pages: ctx.pages, rows: ctx.rows }), 'busy');
            return chips.join('');
        }
        if (!ctx.built) { push(t('calEmpty'), 'warn'); return chips.join(''); }
        const stat = ctx.stat || {};
        push(t('calTotal', { r: ctx.totals.released, u: ctx.totals.upcoming }), 'sum');
        if (ctx.totals.mine) push(t('calYourGames', { n: ctx.totals.mine }), 'mine');
        if (stat.unscheduled) push(t('calUnscheduled', { n: stat.unscheduled }), 'dim');
        if (stat.truncated) push(t('calTruncated', { n: CAL_MAX_PAGES }), 'dim');
        if (!stat.upcomingComplete && stat.upcomingKnownUntil) {
            push(t('calUpcomingUnknown', { date: calDayLabel(stat.upcomingKnownUntil) }), 'dim');
        }
        if (ctx.fromCache && ctx.at) push(t('calCached', { age: calAgeText(ctx.at) }), 'dim');
        return chips.join('');
    }
    function paintCalendar() {
        if (!panelRoot) return;
        // 槽位容器是 mountSlots 建出来的 section[data-spc-slot="calendar"]。
        // ★ 1.10.0 及之前这里查的是 [data-spc-bind="calendar"] —— 挂载模板里根本没有这个节点，
        //   于是整个月历页永远空白：月份标题、状态、网格、图例一个都不画（只剩导航按钮）。
        const host = panelRoot.querySelector('[data-spc-slot="calendar"]') || panelRoot.querySelector('.spc-cal');
        if (!host) return;
        const q = selector => host.querySelector(selector);
        const bucket = calBucket(calState.year, calState.month);
        hydrateCalBucket(bucket);
        const mine = calMineSet();
        const todayTs = startOfDay(new Date());
        const built = !!bucket.stat;
        const totals = calTotals(bucket, mine);

        const label = q('[data-spc-cal-label]');
        if (label) label.textContent = t('calMonthLabel', { y: bucket.year, m: bucket.month });
        const scanBtn = q('[data-spc-cal-scan]');
        if (scanBtn) {
            scanBtn.textContent = calState.loading ? t('calScanningShort') : (built ? t('calRescan') : t('calScan'));
            scanBtn.disabled = calState.loading;
            scanBtn.classList.toggle('is-busy', calState.loading);
            // 还没汇总时把主按钮点亮：网格已经画出来了，就差这一下
            scanBtn.classList.toggle('is-primary', !built && !calState.loading);
        }
        const fullBtn = q('[data-spc-cal-full]');
        if (fullBtn) fullBtn.textContent = calState.full ? t('calFullExit') : t('calFull');

        // 状态条：优先报错，其次扫描进度，其次如实说明覆盖边界
        const status = q('[data-spc-cal-status]');
        if (status) {
            status.innerHTML = calStatHtml({
                error: calState.error,
                loading: calState.loading,
                pages: calState.progress.pages,
                rows: calState.progress.rows,
                built,
                stat: bucket.stat,
                totals,
                fromCache: bucket.fromCache,
                at: bucket.at,
            });
        }

        // 网格：不管有没有汇总，当月月历都先画出来（默认绘制当月月历）
        const grid = q('[data-spc-cal-grid]');
        if (grid) {
            const cells = buildMonthGrid(bucket.year, bucket.month);
            let max = 0;
            cells.forEach(cell => {
                if (!cell.inMonth) return;
                const day = calCellOf(bucket, cell.ts);
                max = Math.max(max, day.released.length + day.upcoming.length);
            });
            const opts = { todayTs, pickedTs: calState.pickedTs, built, max, mine };
            let html = calWeekdayLabels().map(name => `<span class="spc-cal-wd">${spcEscHtml(name)}</span>`).join('');
            cells.forEach(cell => { html += calCellHtml(cell, calCellOf(bucket, cell.ts), opts); });
            grid.innerHTML = html;
        }

        // 当天清单
        const dayHost = q('[data-spc-cal-day]');
        if (dayHost) {
            if (!calState.pickedTs) {
                dayHost.innerHTML = `<p class="spc-note spc-cal-pick">${spcEscHtml(t('calPickDay'))}</p>`;
            } else {
                const ts = calState.pickedTs;
                const cell = calCellOf(bucket, ts);
                const stubs = cell.released.map(id => bucket.rows.get(id) || { appId: id, name: id, stub: true })
                    .concat(cell.upcoming.map(id => bucket.rows.get(id) || { appId: id, name: id, stub: true }));
                const missing = stubs.filter(row => row.stub).length;
                const picked = stubs.filter(row => !row.stub);
                const onlyMine = !!settings.calOnlyMine;
                const visible = sortCalDayRows(picked.filter(row => !onlyMine || mine.has(String(row.appId))), mine);
                const shown = visible.slice(0, calState.shown);
                const rest = visible.length - shown.length;
                // 「只看我的」带上当天自己的游戏数：点之前就知道这天有没有自己的菜
                const mineCount = cell.released.concat(cell.upcoming).filter(id => mine.has(String(id))).length;
                const mineLabel = onlyMine ? t('calShowAll') : (mineCount ? t('calOnlyMine') + ' (' + mineCount + ')' : t('calOnlyMine'));
                let html = `<div class="spc-cal-dayhead"><strong>${spcEscHtml(t('calDayTitle', { date: calDayLabel(ts), r: cell.released.length, u: cell.upcoming.length }))}</strong>`
                    + `<button type="button" class="spc-chip${onlyMine ? ' is-on' : ''}" data-spc-cal-mine aria-pressed="${onlyMine}">${spcEscHtml(mineLabel)}</button></div>`;
                if (!built) {
                    // 这个月还没汇总：格子上的「–」是「没数据」，别让清单说成「这天没有游戏」
                    html += `<p class="spc-note">${spcEscHtml(t('calEmpty'))}</p>`;
                } else {
                    if (calState.dayLoading || missing) {
                        html += `<p class="spc-note">${spcEscHtml(t('calDayLoading'))}</p>`;
                    }
                    if (!picked.length && !calState.dayLoading) {
                        html += `<p class="spc-note">${spcEscHtml(t('calDayEmpty'))}</p>`;
                    } else if (!shown.length && picked.length) {
                        html += `<p class="spc-note">${spcEscHtml(t('calDayEmpty'))}</p>`;
                    }
                    html += '<div class="spc-cal-list">' + shown.map(row => calRowHtml(row, cell.upcoming.indexOf(row.appId) >= 0 ? 'upcoming' : 'released', mine)).join('') + '</div>';
                    if (rest > 0) {
                        html += `<button type="button" class="spc-chip spc-cal-more" data-spc-cal-more>${spcEscHtml(t('calMore', { n: Math.min(rest, CAL_LIST_STEP) }))}</button>`;
                    }
                }
                dayHost.innerHTML = html;
            }
        }
        const legend = q('[data-spc-cal-legend]');
        if (legend) legend.innerHTML = calLegendHtml();
        const autoBox = q('[data-spc-set="calOn"]');
        if (autoBox && autoBox.checked !== !!settings.calOn) autoBox.checked = !!settings.calOn;
    }

    registerSlot({
        id: 'calendar',
        order: 38,
        mount: () => `
            <div class="spc-sec spc-cal">
                <div class="spc-subhead"><span>${t('calTitle')}</span>
                    <span class="spc-subhead-actions">
                        <button type="button" class="spc-textbtn" data-spc-cal-full>${t('calFull')}</button>
                    </span>
                </div>
                <div class="spc-cal-nav">
                    <button type="button" class="spc-icobtn" data-spc-cal-prev title="${t('calPrev')}" aria-label="${t('calPrev')}">‹</button>
                    <strong data-spc-cal-label></strong>
                    <button type="button" class="spc-icobtn" data-spc-cal-next title="${t('calNext')}" aria-label="${t('calNext')}">›</button>
                    <button type="button" class="spc-chip" data-spc-cal-today>${t('calToday')}</button>
                </div>
                <div class="spc-cal-tools">
                    <button type="button" class="spc-chip spc-cal-scanbtn" data-spc-cal-scan>${t('calScan')}</button>
                    <label class="spc-check spc-cal-auto"><input type="checkbox" data-spc-set="calOn"> ${t('calAuto')}</label>
                </div>
                <div class="spc-cal-stat" data-spc-cal-status role="status" aria-live="polite"></div>
                <div class="spc-cal-grid" data-spc-cal-grid></div>
                <p class="spc-note spc-cal-legend" data-spc-cal-legend></p>
                <div data-spc-cal-day></div>
            </div>`,
        bind(root) {
            const scanBtn = root.querySelector('[data-spc-cal-scan]');
            if (scanBtn) scanBtn.addEventListener('click', () => { startCalScan(true); });
            const prev = root.querySelector('[data-spc-cal-prev]');
            if (prev) prev.addEventListener('click', () => calGoMonth(-1));
            const next = root.querySelector('[data-spc-cal-next]');
            if (next) next.addEventListener('click', () => calGoMonth(1));
            const today = root.querySelector('[data-spc-cal-today]');
            if (today) today.addEventListener('click', () => {
                const now = new Date();
                calState.year = now.getFullYear();
                calState.month = now.getMonth() + 1;
                calState.pickedTs = 0;
                calState.shown = CAL_LIST_STEP;
                hydrateCalBucket(calBucket(calState.year, calState.month));
                repaint();
                if (settings.calOn) startCalScan(false);
            });
            const fullBtn = root.querySelector('[data-spc-cal-full]');
            if (fullBtn) fullBtn.addEventListener('click', () => calSetFull(!calState.full));
            const autoBox = root.querySelector('[data-spc-set="calOn"]');
            if (autoBox) autoBox.addEventListener('change', () => {
                settings.calOn = autoBox.checked;
                settings = saveSettings(settings);
                if (settings.calOn) startCalScan(false);
            });
            // 格子与清单是每次重绘的，所以用事件委托挂在稳定的容器上
            root.addEventListener('click', event => {
                const target = event.target;
                if (!target || !target.closest) return;
                const cell = target.closest('[data-spc-cal-ts]');
                if (cell && root.contains(cell)) {
                    calPickDay(Number(cell.getAttribute('data-spc-cal-ts')));
                    return;
                }
                const mineBtn = target.closest('[data-spc-cal-mine]');
                if (mineBtn && root.contains(mineBtn)) {
                    settings.calOnlyMine = !settings.calOnlyMine;
                    settings = saveSettings(settings);
                    calState.shown = CAL_LIST_STEP;
                    repaint();
                    return;
                }
                const moreBtn = target.closest('[data-spc-cal-more]');
                if (moreBtn && root.contains(moreBtn)) {
                    calState.shown += CAL_LIST_STEP;
                    repaint();
                }
            });
        },
        update() {
            paintCalendar();
            if (settings.calOn && !calState.loading) {
                const bucket = calBucket(calState.year, calState.month);
                if (!bucket.stat) startCalScan(false);
            }
        },
    });
    registerSlot({
        id: 'calc',
        order: 40,
        mount: () => `
            <div class="spc-calc-title"><span>${t('calc')}</span>
                <button type="button" class="spc-textbtn" data-spc-calc-copy>${t('calcCopy')}</button>
            </div>
            <div class="spc-presets">${PRESETS.map(item => `<button type="button" class="spc-chip" data-spc-preset="${item.from}:${item.to}">${item.label}</button>`).join('')}
                <button type="button" class="spc-chip spc-swap" data-spc-calc-swap>${t('calcSwap')}</button>
            </div>
            <div class="spc-presets spc-amount-presets" title="${t('calcAmountPresets')}">
                ${[100, 500, 1000, 5000].map(n => `<button type="button" class="spc-chip" data-spc-calc-amount="${n}">${n}</button>`).join('')}
            </div>
            <div class="spc-calc-row">
                <label>${t('amount')}<input type="text" inputmode="decimal" data-spc-calc="amount"></label>
                <label>${t('from')}${currencyPick('data-spc-calc="from"', DEFAULTS.calcFrom)}</label>
                <label>${t('to')}${currencyPick('data-spc-calc="to"', DEFAULTS.calcTo)}</label>
            </div>
            <div class="spc-result" data-spc-bind="result" title="${t('calcCopy')}"></div>
            <div class="spc-rate" data-spc-bind="rate"></div>
            <div class="spc-rate spc-rate-reverse" data-spc-bind="reverseRate"></div>
            <div class="spc-note spc-calc-source" data-spc-bind="calcSource"></div>`,
        bind(root) {
            root.querySelectorAll('[data-spc-calc]').forEach(input => {
                if (input.classList.contains('spc-pick')) return;
                input.addEventListener('input', () => {
                    const field = { amount: 'calcAmount', from: 'calcFrom', to: 'calcTo' }[input.getAttribute('data-spc-calc')];
                    if (!field) return;
                    settings[field] = input.value;
                    settings = saveSettings(settings);
                    paintCalc();
                });
            });
            // 交换方向：只换 from/to，金额不动（金额仍是新方向的输入）。
            const swapBtn = root.querySelector('[data-spc-calc-swap]');
            if (swapBtn) swapBtn.addEventListener('click', () => {
                const next = swapCalcPair(settings.calcFrom, settings.calcTo);
                settings.calcFrom = next.from;
                settings.calcTo = next.to;
                settings = saveSettings(settings);
                syncPanelInputs();
                paintCalc();
            });
            // 常用金额：点一下就填进金额框，不碰 from/to，也不碰手动汇率。
            root.querySelectorAll('[data-spc-calc-amount]').forEach(btn => {
                btn.addEventListener('click', () => {
                    settings.calcAmount = btn.getAttribute('data-spc-calc-amount');
                    settings = saveSettings(settings);
                    syncPanelInputs();
                    paintCalc();
                });
            });
            const copyCalcResult = () => {
                const text = calcResult();
                if (!text || text === '—') return;
                try {
                    GM_setClipboard(text);
                    toast(t('calcCopied'));
                } catch (e) {
                    try {
                        if (navigator.clipboard) navigator.clipboard.writeText(text);
                        toast(t('calcCopied'));
                    } catch (e2) { toast(t('calcCopyFail')); }
                }
            };
            const copyBtn = root.querySelector('[data-spc-calc-copy]');
            if (copyBtn) copyBtn.addEventListener('click', copyCalcResult);
            const resultEl = root.querySelector('[data-spc-bind="result"]');
            if (resultEl) resultEl.addEventListener('click', copyCalcResult);
            root.querySelectorAll('[data-spc-preset]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const pair = btn.getAttribute('data-spc-preset').split(':');
                    settings.calcFrom = pair[0];
                    settings.calcTo = pair[1];
                    settings = saveSettings(settings);
                    syncPanelInputs();
                    paintCalc();
                });
            });
        },
        update() { paintCalc(); },
    });

    let currencyDropdownClose = null;
    function closeCurrencyDropdown() {
        if (currencyDropdownClose) {
            document.removeEventListener('pointerdown', currencyDropdownClose, true);
            currencyDropdownClose = null;
        }
        document.querySelectorAll('.spc-menu').forEach(el => el.remove());
        if (panelRoot) panelRoot.querySelectorAll('.spc-pick-btn').forEach(btn => btn.setAttribute('aria-expanded', 'false'));
    }
    function buildCurrencyDropdown(anchor, activeId, onPick) {
        closeCurrencyDropdown();
        const dd = document.createElement('div');
        dd.className = 'spc-menu';
        dd.setAttribute('data-spc-root', '1');
        const list = document.createElement('div');
        list.className = 'spc-menu-list';
        CURRENCIES.forEach(cur => {
            const item = document.createElement('button');
            item.type = 'button';
            const on = cur.id === activeId;
            item.className = on ? 'spc-currency-item active' : 'spc-currency-item';
            item.innerHTML = curFlagHtml(cur.id, 18, 13, 0)
                + '<span class="spc-cur-label">' + cur.label + '</span>'
                + '<small>' + cur.id + '</small>';
            item.addEventListener('click', event => {
                event.stopPropagation();
                closeCurrencyDropdown();
                if (cur.id !== activeId) onPick(cur.id);
            });
            list.appendChild(item);
        });
        dd.appendChild(list);
        document.documentElement.appendChild(dd);
        const rect = anchor.getBoundingClientRect();
        const width = 220;
        let left = rect.left;
        if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
        if (left < 8) left = 8;
        dd.style.width = width + 'px';
        dd.style.left = left + 'px';
        const spaceBelow = window.innerHeight - rect.bottom - 8;
        const spaceAbove = rect.top - 8;
        const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
        const maxH = Math.max(120, Math.min(280, openUp ? spaceAbove : spaceBelow));
        list.style.maxHeight = maxH + 'px';
        const ddRect = dd.getBoundingClientRect();
        let top = openUp ? rect.top - ddRect.height - 4 : rect.bottom + 4;
        if (top < 8) top = 8;
        if (top + ddRect.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ddRect.height - 8);
        dd.style.top = top + 'px';
        const active = list.querySelector('.spc-currency-item.active');
        if (active) list.scrollTop = Math.max(0, active.offsetTop - (list.clientHeight - active.offsetHeight) / 2);
        list.addEventListener('wheel', event => {
            const max = list.scrollHeight - list.clientHeight;
            if (max <= 0) return;
            const next = Math.min(max, Math.max(0, list.scrollTop + event.deltaY));
            if (next === list.scrollTop) return;
            list.scrollTop = next;
            event.preventDefault();
            event.stopPropagation();
        }, { passive: false });
        const close = event => {
            if (dd.contains(event.target) || anchor.contains(event.target)) return;
            closeCurrencyDropdown();
        };
        currencyDropdownClose = close;
        setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
        anchor.setAttribute('aria-expanded', 'true');
    }
    function chooseCurrency(owner, id) {
        const cur = currencyById(id);
        if (owner.hasAttribute('data-spc-manual-currency')) {
            settings.fxManual = Object.assign({}, settings.fxManual, { currency: cur.id });
            settings = saveSettings(settings);
            syncPanelInputs();
            return;
        }
        if (owner.hasAttribute('data-spc-set')) {
            const key = owner.getAttribute('data-spc-set');
            settings[key] = cur.id;
            if (key === 'home') settings.calcTo = settings.home;
            settings = saveSettings(settings);
            // 本币变了「本区」就变了，比价结果得按新本区重算（纯本地，不打接口）
            if (key === 'home') rehomeCross();
            syncPanelInputs();
            refresh();
            return;
        }
        const calc = owner.getAttribute('data-spc-calc');
        const field = { from: 'calcFrom', to: 'calcTo' }[calc];
        if (!field) return;
        settings[field] = cur.id;
        settings = saveSettings(settings);
        syncPanelInputs();
        paintCalc();
    }
    function syncPanelInputs() {
        if (!panelRoot) return;
        panelRoot.querySelectorAll('[data-spc-set]').forEach(input => {
            const key = input.getAttribute('data-spc-set');
            if (input.classList.contains('spc-pick')) {
                paintPick(input, settings[key]);
                return;
            }
            if (input.type === 'checkbox') input.checked = !!settings[key];
            else if (input.value !== settings[key]) input.value = settings[key];
        });
        panelRoot.querySelectorAll('[data-spc-calc]').forEach(input => {
            const key = input.getAttribute('data-spc-calc');
            if (input.classList.contains('spc-pick')) {
                paintPick(input, key === 'from' ? settings.calcFrom : settings.calcTo);
                return;
            }
            const value = key === 'amount' ? settings.calcAmount : (key === 'from' ? settings.calcFrom : settings.calcTo);
            if (document.activeElement !== input && input.value !== String(value)) input.value = value;
        });
        // 手动汇率那一组：币种走下拉，写法/数值走原生控件
        panelRoot.querySelectorAll('[data-spc-manual-currency]').forEach(input => {
            paintPick(input, settings.fxManual.currency);
        });
        panelRoot.querySelectorAll('[data-spc-manual-per]').forEach(input => {
            if (document.activeElement !== input && input.value !== settings.fxManual.per) input.value = settings.fxManual.per;
        });
        panelRoot.querySelectorAll('[data-spc-manual-value]').forEach(input => {
            if (document.activeElement !== input && input.value !== String(settings.fxManual.value)) input.value = settings.fxManual.value;
        });
        panelRoot.querySelectorAll('[data-spc-fx-mode]').forEach(btn => {
            btn.classList.toggle('is-on', btn.getAttribute('data-spc-fx-mode') === settings.fxMode);
        });
        const manualBox = panelRoot.querySelector('.spc-manual');
        if (manualBox) manualBox.classList.toggle('is-on', settings.fxMode === 'manual');
        const status = panelRoot.querySelector('[data-spc-bind="fxStatus"]');
        if (status) {
            const next = fxStatusText();
            if (status.textContent !== next) status.textContent = next;
        }
        panelRoot.classList.toggle('spc-collapsed', !!settings.collapsed);
        const toggle = panelRoot.querySelector('[data-spc-toggle]');
        const toggleLabel = settings.collapsed ? t('expand') : t('collapse');
        if (toggle && toggle.textContent !== toggleLabel) toggle.textContent = toggleLabel;
        syncRegionChips();
        applyTab();
    }
    // 折扣页签上的实时角标：后台扫到几款在折扣，不切页也能看到
    function paintDealTabBadge() {
        if (!panelRoot) return;
        const btn = panelRoot.querySelector('.spc-tabs button[data-spc-tab="deals"]');
        if (!btn) return;
        const view = dealView(dealTargets(lastCards), cardMetaMap(lastCards));
        let badge = btn.querySelector('.spc-tab-badge');
        if (!view.discounted) {
            if (badge) badge.remove();
            return;
        }
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'spc-tab-badge';
            btn.appendChild(badge);
        }
        badge.textContent = String(view.discounted);
    }
    function applyTab() {
        if (!panelRoot) return;
        const tab = TAB_IDS.indexOf(settings.panelTab) >= 0 ? settings.panelTab : 'deals';
        panelRoot.setAttribute('data-spc-page', tab);
        panelRoot.querySelectorAll('.spc-tabs button').forEach(btn => {
            const on = btn.getAttribute('data-spc-tab') === tab;
            btn.classList.toggle('is-on', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        paintDealTabBadge();
    }
    function cycleTab(step) {
        // 放大态只服务月历：页签栏已隐藏，键盘 ←/→ 也不许把页签切走
        if (calState.full) return;
        const tabs = TAB_IDS;
        const at = Math.max(0, tabs.indexOf(settings.panelTab));
        settings.panelTab = tabs[(at + step + tabs.length) % tabs.length];
        settings = saveSettings(settings);
        syncPanelInputs();
    }
    // 键盘可达性：Esc 关下拉 / 收起面板，←→ 在四个标签间切换。
    // 只在焦点落在面板里时响应，不抢页面自己的快捷键。
    function handlePanelKey(event) {
        if (!panelRoot) return;
        if (event.key === 'Escape') {
            if (currencyDropdownClose) {
                closeCurrencyDropdown();
                event.preventDefault();
                return;
            }
            if (!settings.collapsed && panelRoot.contains(document.activeElement)) {
                toggleCollapse();
                event.preventDefault();
            }
            return;
        }
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const active = document.activeElement;
        if (!active || !active.closest || !active.closest('.spc-tabs')) return;
        cycleTab(event.key === 'ArrowRight' ? 1 : -1);
        event.preventDefault();
    }
    function paintCalc() {
        if (!panelRoot) return;
        const setText = (bind, next) => {
            const el = panelRoot.querySelector('[data-spc-bind="' + bind + '"]');
            if (el && el.textContent !== next) el.textContent = next;
        };
        setText('result', calcResult());
        setText('rate', rateText());
        setText('reverseRate', reverseRateText());
        setText('calcSource', calcSourceText());
        setText('fxBrief', fxBriefText());
        paintFxCompare();
    }

    function loadPanelPos() {
        try {
            const raw = GM_getValue(PANEL_POS_KEY, null);
            if (raw && Number.isFinite(Number(raw.x)) && Number.isFinite(Number(raw.y))) {
                return { x: Number(raw.x), y: Number(raw.y) };
            }
        } catch (e) { /* ignore */ }
        return null;
    }
    function savePanelPos(pos) {
        try { GM_setValue(PANEL_POS_KEY, { x: Math.round(pos.x), y: Math.round(pos.y) }); } catch (e) { /* ignore */ }
    }
    function clearPanelPos() {
        try { GM_setValue(PANEL_POS_KEY, null); } catch (e) { /* ignore */ }
    }
    // 面板拖到哪都别让它整个跑到屏幕外 —— 参考 TM-JB 汇率悬浮窗的 resize 兜底。
    function clampPos(x, y, width, height) {
        const maxX = Math.max(8, window.innerWidth - (width || 420) - 8);
        const maxY = Math.max(8, window.innerHeight - (height || 200) - 8);
        return {
            x: Math.min(Math.max(8, Math.round(x)), maxX),
            y: Math.min(Math.max(8, Math.round(y)), maxY),
        };
    }
    function applyPanelPos(pos) {
        if (!panelRoot) return;
        if (!pos) {
            panelRoot.style.left = 'auto';
            panelRoot.style.top = 'auto';
            panelRoot.style.right = '16px';
            panelRoot.style.bottom = '16px';
            panelRoot.classList.remove('is-moved');
            return;
        }
        const pos2 = clampPos(pos.x, pos.y, panelRoot.offsetWidth, panelRoot.offsetHeight);
        panelRoot.style.left = pos2.x + 'px';
        panelRoot.style.top = pos2.y + 'px';
        panelRoot.style.right = 'auto';
        panelRoot.style.bottom = 'auto';
        panelRoot.classList.add('is-moved');
    }
    // 折叠 / 展开时把面板的「右上角」钉在原处。
    // 收起按钮就在标题栏右上角，按钮不跳才符合直觉；之前面板收成胶囊后仍停在
    // 旧位置的左上角，看起来就像"位置不对"（用户截图反馈的就是这个）。
    function anchorTopRight(before) {
        if (!panelRoot || !before) return;
        const after = panelRoot.getBoundingClientRect();
        if (!after.width || !after.height) return;
        const pos = clampPos(
            Math.round(before.right - after.width),
            Math.round(before.top),
            after.width,
            after.height,
        );
        panelRoot.style.left = pos.x + 'px';
        panelRoot.style.top = pos.y + 'px';
        panelRoot.style.right = 'auto';
        panelRoot.style.bottom = 'auto';
        panelRoot.classList.add('is-moved');
        savePanelPos(pos);
    }
    // 折叠 / 展开的唯一入口：标题栏按钮、Esc、Ctrl+Alt+S 都走这里，
    // 保证三条路径的位置行为一致（以前 Esc / 快捷键只切 class，面板会跳位）。
    function toggleCollapse() {
        if (!panelRoot) return;
        // 放大态是月历专属的铺满样式（宽高 / left / right 全写死）。收起前必须先还原，
        // 否则 .spc-cal-full 会盖掉胶囊的 width:auto —— 收起后还是一整屏空白，其它页签也白屏。
        if (calState.full) calSetFull(false);
        const before = panelRoot.getBoundingClientRect();
        const moved = panelRoot.classList.contains('is-moved');
        settings.collapsed = !settings.collapsed;
        settings = saveSettings(settings);
        syncPanelInputs();
        // 没拖过的面板用 right/bottom 贴右下角，尺寸变了自然跟着变，不用管。
        // 拖过的面板得显式重锚，否则胶囊会掉到旧面板的左上角。
        if (moved) anchorTopRight(before);
        handlePanelResize();
    }
    function bindPanelDrag() {
        const head = panelRoot && panelRoot.querySelector('.spc-head');
        if (!head || head.getAttribute('data-spc-drag') === '1') return;
        head.setAttribute('data-spc-drag', '1');
        head.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            // 点按钮 / 下拉 / 输入框时不启动拖动
            if (event.target.closest && event.target.closest('button, select, input, a, label')) return;
            const rect = panelRoot.getBoundingClientRect();
            const offsetX = event.clientX - rect.left;
            const offsetY = event.clientY - rect.top;
            let moved = false;
            const move = ev => {
                moved = true;
                const pos = clampPos(ev.clientX - offsetX, ev.clientY - offsetY, panelRoot.offsetWidth, panelRoot.offsetHeight);
                panelRoot.style.left = pos.x + 'px';
                panelRoot.style.top = pos.y + 'px';
                panelRoot.style.right = 'auto';
                panelRoot.style.bottom = 'auto';
                panelRoot.classList.add('is-moved');
            };
            const up = () => {
                document.removeEventListener('pointermove', move);
                document.removeEventListener('pointerup', up);
                if (moved) {
                    const now = panelRoot.getBoundingClientRect();
                    savePanelPos({ x: now.left, y: now.top });
                }
            };
            document.addEventListener('pointermove', move);
            document.addEventListener('pointerup', up);
            event.preventDefault();
        });
    }
    function ensurePanel() {
        const parent = document.documentElement;
        if (!parent) return;
        if (panelRoot && !panelRoot.querySelector('.spc-tabs')) {
            panelRoot.remove();
            panelRoot = null;
        }
        if (!panelRoot) {
            panelRoot = document.createElement('aside');
            panelRoot.className = 'spc-panel';
            panelRoot.setAttribute('data-spc-root', '1');
            panelRoot.setAttribute('role', 'complementary');
            panelRoot.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;';
            panelRoot.innerHTML = `
                <div class="spc-head">
                    <span class="spc-brand">
                        <span class="spc-brand-mark" aria-hidden="true">${ICON_CALENDAR}</span>
                        <strong>${t('title')}</strong>
                    </span>
                    <span class="spc-head-actions">
                        <button type="button" class="spc-icobtn" data-spc-refresh-tab title="${t('refreshTab')}" aria-label="${t('refreshTab')}">${ICON_REFRESH}</button>
                        <button type="button" class="spc-icobtn" data-spc-reset title="${t('panelResetPos')}" aria-label="${t('panelResetPos')}">${ICON_RESET}</button>
                        <button type="button" class="spc-textbtn" data-spc-toggle>${t('collapse')}</button>
                    </span>
                </div>
                <div class="spc-tabs" role="tablist">
                    <button type="button" role="tab" data-spc-tab="deals">${t('tabDeals')}</button>
                    <button type="button" role="tab" data-spc-tab="budget">${t('tabBudget')}</button>
                    <button type="button" role="tab" data-spc-tab="analysis">${t('tabAnalysis')}</button>
                    <button type="button" role="tab" data-spc-tab="fx">${t('tabFx')}</button>
                    <button type="button" role="tab" data-spc-tab="calendar">${t('tabCalendar')}</button>
                </div>
                <div class="spc-body"></div>`;
            panelRoot.querySelectorAll('.spc-tabs button').forEach(btn => {
                btn.addEventListener('click', () => {
                    const tab = btn.getAttribute('data-spc-tab');
                    if (TAB_IDS.indexOf(tab) < 0) return;
                    // 放大态只对月历有意义：切到别的页签还铺满一屏只会让人以为页面空了
                    if (tab !== 'calendar' && calState.full) calSetFull(false);
                    settings.panelTab = tab;
                    settings = saveSettings(settings);
                    closeCurrencyDropdown();
                    syncPanelInputs();
                    // 页签内容高度不一样，拖过的面板切页后要重新收回可视区
                    handlePanelResize();
                });
            });
            panelRoot.querySelector('[data-spc-toggle]').addEventListener('click', () => {
                toggleCollapse();
            });
            const refreshTabBtn = panelRoot.querySelector('[data-spc-refresh-tab]');
            if (refreshTabBtn) refreshTabBtn.addEventListener('click', () => { runRefreshActiveTab(refreshTabBtn); });
            const resetBtn = panelRoot.querySelector('[data-spc-reset]');
            if (resetBtn) resetBtn.addEventListener('click', () => {
                clearPanelPos();
                applyPanelPos(null);
            });
            bindPanelDrag();
            panelRoot.addEventListener('click', event => {
                const btn = event.target.closest && event.target.closest('.spc-pick-btn');
                if (!btn || !panelRoot.contains(btn)) return;
                event.preventDefault();
                event.stopPropagation();
                const owner = btn.closest('.spc-pick');
                if (!owner) return;
                if (btn.getAttribute('aria-expanded') === 'true') closeCurrencyDropdown();
                else buildCurrencyDropdown(btn, owner.getAttribute('data-spc-value'), nextId => chooseCurrency(owner, nextId));
            });
            mountSlots();
        }
        if (!panelRoot.isConnected) parent.appendChild(panelRoot);
        // 恢复上次拖动的位置。只在「还没被拖过」时套用，免得拖动途中被刷新拽回去。
        if (!panelRoot.classList.contains('is-moved')) {
            const savedPos = loadPanelPos();
            if (savedPos) applyPanelPos(savedPos);
        }
        syncPanelInputs();
    }

    function releaseRecord(card) {
        return {
            appId: Number(card.appId) || card.appId,
            name: card.name || '',
            wishlist: !!(card.flags && card.flags.wishlist),
            owned: !!(card.flags && card.flags.owned),
        };
    }
    function riskOf(appId) {
        return riskState.rows.get(appId) || null;
    }
    function buildReleaseCache(cards) {
        const upcoming = new Map();
        const recent = new Map();
        cards.forEach(card => {
            if (card.section === 'upcoming') {
                const prev = upcoming.get(card.appId);
                const risk = riskOf(card.appId);
                const row = Object.assign(releaseRecord(card), {
                    releaseLabel: card.release ? card.release.label : '',
                    releaseTs: card.release ? card.release.ts : null,
                    unreleased: !!(card.release && card.release.ts > Date.now()),
                    hasDemo: !!(risk && risk.demos > 0),
                    earlyAccess: !!(risk && risk.earlyAccess === true),
                    comingSoon: !!(risk && risk.comingSoon === true),
                    releaseDate: risk ? risk.releaseDate : '',
                });
                if (!prev || (row.releaseTs && !prev.releaseTs)) upcoming.set(card.appId, row);
            } else if (card.section === 'lastweek' || card.section === 'lastmonth') {
                const prev = recent.get(card.appId);
                if (prev && prev.bucket === 'week') return;
                const price = card.price;
                recent.set(card.appId, Object.assign(releaseRecord(card), {
                    bucket: card.section === 'lastweek' ? 'week' : 'month',
                    currency: price ? price.currency : null,
                    price: price && price.final != null ? price.final : null,
                    original: price && price.original != null ? price.original : null,
                    discountPct: price ? (price.discountPct || 0) : 0,
                }));
            }
        });
        return {
            upcoming: Array.from(upcoming.values()).sort((a, b) => (a.releaseTs || 9e15) - (b.releaseTs || 9e15)),
            recent: Array.from(recent.values()).sort((a, b) => (a.bucket === b.bucket ? 0 : (a.bucket === 'week' ? -1 : 1))),
        };
    }
    let bridgeTimer = 0;
    function scheduleReleaseBridge(cards) {
        if (!cards || !cards.length) return;
        const snapshot = cards.slice();
        clearTimeout(bridgeTimer);
        bridgeTimer = setTimeout(() => {
            try { writeReleaseBridge(snapshot); } catch (e) { /* 桥失败不影响日历 */ }
        }, 400);
    }

    // ── 愿望单发售浏览器通知（P2）────────────────────────────────────────────
    // 纯函数：选出要通知的愿望单游戏。
    //   窗口：今天 0 点 ~ 第 windowDays 天结束（按本地时区）；同 appId 取最早发售日。
    //   history.apps[appId] = {ts, phase:'today'|'soon'}：同阶段不重复提醒；
    //   提前（soon）提醒过的，发售当天还能再提醒一次（today）。
    function selectReleaseNotify(cards, now, windowDays, history) {
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const start = startOfToday.getTime();
        const end = start + (Number(windowDays) || 7) * DAY + DAY;
        const picked = new Map();
        (cards || []).forEach(card => {
            if (card.section !== 'upcoming' || !card.release || !card.release.ts) return;
            if (!(card.flags && card.flags.wishlist)) return;
            const ts = Number(card.release.ts);
            if (!(ts >= start && ts < end)) return;
            const appId = String(card.appId);
            const prev = picked.get(appId);
            if (!prev || ts < prev.ts) picked.set(appId, { appId, name: card.name || appId, ts });
        });
        const apps = (history && history.apps && typeof history.apps === 'object') ? history.apps : {};
        const today = [];
        const soon = [];
        picked.forEach(item => {
            const phase = item.ts < start + DAY ? 'today' : 'soon';
            const rec = apps[item.appId];
            if (rec && rec.phase === phase) return;
            (phase === 'today' ? today : soon).push(item);
        });
        today.sort((a, b) => a.ts - b.ts);
        soon.sort((a, b) => a.ts - b.ts);
        return { today, soon };
    }
    function checkReleaseNotify(cards) {
        if (!settings.notifyRelease) return;
        if (typeof GM_notification !== 'function') return;
        let history = null;
        try { history = GM_getValue(NOTIFY_KEY, null); } catch (e) { history = null; }
        if (!history || typeof history !== 'object' || !history.apps || typeof history.apps !== 'object') {
            history = { date: '', apps: {} };
        }
        // 通知记录只留 14 天，防止 GM 存储无限增长
        const cutoff = Date.now() - 14 * DAY;
        Object.keys(history.apps).forEach(id => {
            if (!history.apps[id] || Number(history.apps[id].ts) < cutoff) delete history.apps[id];
        });
        const result = selectReleaseNotify(cards, new Date(), NOTIFY_WINDOW_DAYS, history);
        if (!result.today.length && !result.soon.length) return;
        const formatItem = item => {
            const d = new Date(item.ts);
            return (d.getMonth() + 1) + '-' + String(d.getDate()).padStart(2, '0') + ' ' + (item.name || item.appId);
        };
        const total = result.today.length + result.soon.length;
        const lines = result.today.concat(result.soon).slice(0, 3).map(formatItem);
        if (total > 3) lines.push(t('notifyBodyMore', { n: total }));
        let title;
        if (result.today.length && result.soon.length) {
            title = t('notifyTitleMix', { a: result.today.length, b: result.soon.length });
        } else if (result.today.length) {
            title = t('notifyTitleToday', { n: result.today.length });
        } else {
            title = t('notifyTitleSoon', { n: result.soon.length });
        }
        try {
            GM_notification({
                title,
                text: lines.join('\n'),
                onclick: () => { try { window.focus(); } catch (e) { /* ignore */ } },
            });
        } catch (e) { return; } // 通知没发出去就不写历史，下次刷新再试
        const stamp = Date.now();
        result.today.forEach(i => { history.apps[i.appId] = { ts: stamp, phase: 'today' }; });
        result.soon.forEach(i => { history.apps[i.appId] = { ts: stamp, phase: 'soon' }; });
        history.date = new Date(stamp).toISOString().slice(0, 10);
        try { GM_setValue(NOTIFY_KEY, history); } catch (e) { /* ignore */ }
    }
    let notifyTimer = 0;
    function scheduleReleaseNotify(cards) {
        if (!settings.notifyRelease || typeof GM_notification !== 'function') return;
        if (!cards || !cards.length) return;
        const snapshot = cards.slice();
        clearTimeout(notifyTimer);
        notifyTimer = setTimeout(() => {
            try { checkReleaseNotify(snapshot); } catch (e) { /* 通知失败不影响日历 */ }
        }, 1500);
    }
    function writeReleaseBridge(cards) {
        const built = buildReleaseCache(cards);
        if (!built.upcoming.length && !built.recent.length) return;
        const view = budgetView(cards, settings);
        const budget = {
            home: settings.home,
            scope: 'recent-wishlist-unowned-priced',
            count: view.count,
            direct: view.direct === true,
            converted: view.converted === true,
            total: view.total != null ? view.total : null,
            totalText: view.empty ? null : view.totalText,
            note: view.empty ? t('budgetEmpty') : view.note,
            missing: view.missing || 0,
            games: (view.rows || []).map(row => {
                const cross = crossState.rows.get(row.appId);
                const rev = reviewState.rows.get(row.appId);
                const risk = riskOf(row.appId);
                return {
                    appId: Number(row.appId) || row.appId,
                    name: row.label || row.name || '',
                    currency: row.currency,
                    price: row.amount,
                    homeAmount: row.homeAmount == null ? null : roundMoney(row.homeAmount, settings.home),
                    lowestRegion: cross && cross.lowest ? cross.lowest.region : null,
                    lowestPrice: cross && cross.lowest ? cross.lowest.price : null,
                    lowestCurrency: cross && cross.lowest ? cross.lowest.currency : null,
                    lowestHomeAmount: cross && cross.lowest ? homeMoney(cross.lowest.cny) : null,
                    savedHomeAmount: cross && cross.savedCny != null ? homeMoney(cross.savedCny) : null,
                    reviewScore: rev && !rev.empty && rev.total ? rev.score : null,
                    reviewTotal: rev && !rev.empty ? rev.total : null,
                    recentReviewScore: rev && !rev.empty && rev.recentScore != null ? rev.recentScore : null,
                    hasDemo: !!(risk && risk.demos > 0),
                    demoCount: risk ? risk.demos : 0,
                    earlyAccess: !!(risk && risk.earlyAccess === true),
                    comingSoon: !!(risk && risk.comingSoon === true),
                    releaseDate: risk ? risk.releaseDate : '',
                };
            }),
        };
        const clusters = clusterRows(cards).map(group => ({
            month: group.key,
            label: group.label,
            count: group.total,
            wishlist: group.wish,
            crowded: group.crowded,
            apps: group.names,
        }));
        let riskDemos = 0;
        let riskEa = 0;
        let riskSoon = 0;
        riskState.rows.forEach(rec => {
            if (!rec) return;
            if (rec.demos > 0) riskDemos += 1;
            if (rec.earlyAccess === true) riskEa += 1;
            if (rec.comingSoon === true) riskSoon += 1;
        });
        const risk = {
            scanned: riskState.rows.size,
            at: riskState.at,
            withDemo: riskDemos,
            earlyAccess: riskEa,
            comingSoon: riskSoon,
        };
        const payload = {
            v: 1,
            updatedAt: Date.now(),
            source: 'personalcalendar',
            upcomingCount: built.upcoming.length,
            recentCount: built.recent.length,
            upcoming: built.upcoming,
            recent: built.recent,
            budget,
            risk,
            clusters,
        };
        try {
            localStorage.setItem(RELEASE_BRIDGE_KEY, JSON.stringify(payload));
        } catch (e) {
            try {
                payload.upcoming = payload.upcoming.slice(0, 60);
                payload.recent = payload.recent.slice(0, 60);
                if (payload.budget && Array.isArray(payload.budget.games)) payload.budget.games = payload.budget.games.slice(0, 60);
                payload.truncated = true;
                localStorage.setItem(RELEASE_BRIDGE_KEY, JSON.stringify(payload));
            } catch (e2) { /* 放弃 */ }
        }
    }

    let applying = false;
    function refresh() {
        if (!document.documentElement) return;
        applying = true;
        try {
            ensurePanel();
            // 新版日历页的愿望单成员只能从接口拿；缓存命中时同步生效，
            // 首次/过期时异步取，取回来自己再 repaint 一轮。
            ensureWishlist();
            const now = new Date();
            lastCards = collectCards(now);
            const ctx = { cards: lastCards, settings, now, fx, extra: {} };
            ordered(steps).forEach(step => step.run(ctx));
            ordered(slots).forEach(slot => { if (slot.update) slot.update(ctx); });
            scheduleReleaseBridge(lastCards);
            scheduleReleaseNotify(lastCards);
        } catch (error) {
            console.warn('[SPC] 刷新失败', error);
        } finally {
            applying = false;
        }
    }

    const api = {
        version: 1,
        registerStep,
        registerSlot,
        getCards: () => lastCards.slice(),
        getSettings: () => Object.assign({}, settings),
        setSettings(patch) {
            const before = settings.home;
            settings = saveSettings(Object.assign({}, settings, patch || {}));
            if (settings.home !== before) rehomeCross();
            syncPanelInputs();
            if (!applying) refresh();
            return Object.assign({}, settings);
        },
        getRates: () => (fx.rates ? Object.assign({}, fx.rates) : null),
        // 汇率来源状态：source 是实际用的那张表从哪来（cache/erapi/augmented/jsdelivr/snapshot）
        getRateSource: () => ({
            source: fx.source,
            anchor: fx.anchor,
            mode: settings.fxMode,
            manual: Object.assign({}, settings.fxManual),
            loadedAt: fx.loadedAt,
            steam: fx.steam ? {
                source: fx.steam.source, rescued: !!fx.steam.rescued,
                rateDate: fx.steam.rateDate || 0, ts: fx.steam.ts || 0,
            } : null,
            spot: fx.spot ? {
                source: fx.spot.source, rescued: !!fx.spot.rescued,
                rateDate: fx.spot.rateDate || 0, ts: fx.spot.ts || 0,
            } : null,
            warnings: (fx.warnings || []).slice(),
            error: fx.manualError || fx.error || '',
        }),
        refreshRates: () => refreshRates(),
        getCrossRows: () => Object.fromEntries(crossState.rows),
        getReviewRows: () => Object.fromEntries(reviewState.rows),
        getRiskRows: () => Object.fromEntries(riskState.rows),
        getClusters: () => clusterRows(lastCards),
        // 愿望单成员表状态：调试「折扣雷达为什么没目标」时先看这里
        getWishlist: () => ({
            count: wishState.ids.size,
            loaded: wishState.loaded,
            loading: wishState.loading,
            at: wishState.at,
            error: wishState.error,
        }),
        scanRisk: force => startRiskScan(!!force),
        scanReviews: force => startReviews(!!force),
        // 月历：调试「这个月为什么是这个数」时先看这里
        getCalendar: () => {
            const bucket = calBucket(calState.year, calState.month);
            return {
                year: calState.year,
                month: calState.month,
                loading: calState.loading,
                dayLoading: calState.dayLoading,
                error: calState.error,
                progress: Object.assign({}, calState.progress),
                pickedTs: calState.pickedTs,
                full: calState.full,
                fromCache: bucket.fromCache,
                at: bucket.at,
                stat: bucket.stat,
                cov: bucket.cov,
                totals: calTotals(bucket, calMineSet()),
                days: Array.from(bucket.days.keys()).sort((a, b) => a - b),
            };
        },
        // 看某一天的原始行（appId + 名字 + 标价 + 日期文本）
        getCalendarDay: ts => {
            const bucket = calBucket(calState.year, calState.month);
            const cell = calCellOf(bucket, Number(ts));
            const pick = id => bucket.rows.get(id) || { appId: id, stub: true };
            return {
                released: cell.released.map(pick),
                upcoming: cell.upcoming.map(pick),
            };
        },
        buildCalendar: force => startCalScan(!!force),
        // compareRegions({force:true}) 整批重取；compareRegions() 只补新款
        compareRegions: opts => startCrossCompare(typeof opts === 'object' && opts ? opts : {}),
        // 导出必须走 exportRows（budgetView 才补 label/homeAmount），
        // 直接喂 budgetRows 的行会缺游戏名和本币价两列。
        exportMarkdown: () => {
            const picked = exportRows();
            return buildExportMarkdown(picked.rows, picked.view);
        },
        exportCsv: () => buildExportCsv(exportRows().rows),
        getReleaseCache() {
            try {
                const raw = localStorage.getItem(RELEASE_BRIDGE_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (e) { return null; }
        },
        convert: (amount, fromId, toId) => convertCurrency(amount, fromId, toId, fx.rates),
        refresh,
    };
    try {
        const host = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        host.__SPC__ = api;
    } catch (e) { /* ignore */ }

    GM_addStyle(`
        /* ── 视觉：贴着 Steam 商店走 ───────────────────────────────────────
           底色 #1b2838 / #16202d，3–4px 圆角，实心色块，Steam 加购绿的横向渐变做主按钮；
           不用毛玻璃、紫蓝渐变、药丸芯片和呼吸光效。结构、尺寸与命中区一律不变。 */
        .spc-panel {
            position: fixed; right: 16px; bottom: 16px; z-index: 2147483000;
            /* 1.15.1 整体放宽：360px 里芯片/按钮/折扣行全挤在一起，点哪儿都费劲。
               面板加宽到 420px，字号与内边距同步加大，触控目标不小于 24px。 */
            width: 420px; max-width: calc(100vw - 24px);
            /* 1.8.0 动态高度：不再用 72vh 把内容截断。高度随当前页签内容自适应，
               上限是「视口高度 - 上下边距」，超出才在 .spc-body 内部滚动。
               1.8.2 边距从 32px 收到 24px，能多显示一屏内容。 */
            max-height: calc(100vh - 24px);
            display: flex; flex-direction: column;
            color: #c6d4df; background: #1b2838;
            border: 1px solid #0d1520; border-radius: 4px;
            box-shadow: 0 0 12px rgba(0, 0, 0, 0.7);
            font: 13px/1.5 "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        .spc-head { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-bottom: 1px solid #0d1520; background: #16202d; cursor: move; user-select: none; }
        .spc-head strong { font-size: 14px; font-weight: 700; color: #fff; letter-spacing: .2px; }
        /* 品牌：标题前面的日历方块。折叠成胶囊后这是唯一一眼能认出插件的东西，
           所以用 Steam 链接蓝的实心方块 + 深色图标，不靠发光。 */
        .spc-brand { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
        .spc-brand strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .spc-brand-mark {
            display: inline-flex; align-items: center; justify-content: center;
            width: 20px; height: 20px; flex: 0 0 auto; border-radius: 3px;
            background: #66c0f4; color: #16202d;
        }
        .spc-brand-mark svg { width: 13px; height: 13px; display: block; }
        .spc-head-actions { display: inline-flex; align-items: center; gap: 6px; }
        /* ── 按钮系统 ──────────────────────────────────────────────────────
           面板挂在 <html> 上，Steam 自己的样式和浏览器默认 button 样式都会漏进来
           （月历导航的 ‹ › 之前就是两块白底黑字的方块）。所以面板里每个按钮都把
           边框 / 底色 / 字色 / 圆角 / hover / focus / active / disabled 写全，
           「看起来像文字」的一律加上边框和底色，别让用户猜哪儿能点。 */
        .spc-panel .spc-icobtn,
        .spc-panel .spc-textbtn {
            display: inline-flex; align-items: center; justify-content: center; gap: 4px;
            box-sizing: border-box; margin: 0; padding: 0;
            border: 1px solid #000; border-radius: 3px;
            background: rgba(42, 71, 94, 0.9); color: #c6d4df;
            font: inherit; line-height: 1.2; text-decoration: none; cursor: pointer;
            text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.4); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
            transition: background .12s ease, color .12s ease;
        }
        .spc-panel .spc-icobtn { width: 28px; height: 28px; font-size: 16px; font-weight: 400; }
        .spc-panel .spc-textbtn { min-height: 28px; padding: 4px 12px; font-weight: 500; white-space: nowrap; }
        .spc-panel .spc-icobtn:hover,
        .spc-panel .spc-textbtn:hover {
            background: #3a5f82; border-color: #000; color: #fff;
        }
        .spc-panel .spc-icobtn:active,
        .spc-panel .spc-textbtn:active { background: #4a7398; }
        .spc-panel .spc-icobtn:focus-visible,
        .spc-panel .spc-textbtn:focus-visible { outline: 1px solid #66c0f4; outline-offset: 1px; }
        .spc-panel .spc-icobtn:disabled,
        .spc-panel .spc-textbtn:disabled { opacity: 0.5; cursor: default; }
        .spc-panel .spc-textbtn.is-on {
            background: #3a5f82; border-color: #66c0f4; color: #fff;
        }
        /* 还没跑过的分析动作（开始比价 / 读取口碑 / 扫描风险信息）提亮成链接蓝，提示「该点这里」 */
        .spc-panel .spc-textbtn.is-attn {
            background: #2f5a7a; border-color: #66c0f4; color: #e6f4ff; font-weight: 700;
        }
        .spc-panel .spc-textbtn.is-attn:hover { background: #3a6d94; color: #fff; }
        .spc-panel .spc-textbtn.is-busy { color: #66c0f4; opacity: 0.75; }
        .spc-panel .spc-icobtn svg { width: 14px; height: 14px; display: block; }
        .spc-head-actions .spc-icobtn { width: 28px; height: 28px; font-weight: 400; }
        .spc-head-actions .spc-icobtn.is-busy { color: #66c0f4; }
        .spc-head-actions .spc-icobtn.is-busy svg { animation: spc-spin 0.9s linear infinite; }
        @keyframes spc-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        /* 页签：Steam 的平铺页签条，当前页白字 + 底部蓝线 */
        .spc-tabs { display: flex; flex: 0 0 auto; gap: 0; margin: 0; padding: 6px 10px 0; border-bottom: 1px solid #0d1520; background: #16202d; }
        .spc-tabs button {
            flex: 1; min-height: 34px; margin: 0 1px; border: 0; border-bottom: 2px solid transparent; border-radius: 3px 3px 0 0; background: transparent;
            color: #8ba6b6; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
            white-space: nowrap; transition: color .12s ease, background .12s ease, border-color .12s ease;
        }
        .spc-tabs button:hover { color: #c6d4df; background: rgba(102, 192, 244, 0.06); }
        .spc-tabs button:focus-visible { outline: 1px solid #66c0f4; outline-offset: -2px; }
        .spc-tabs button.is-on {
            background: #1b2838; color: #fff; border-bottom-color: #66c0f4;
        }
        /* 折扣页签的实时角标：后台扫描时在页签上直接显示「在折扣 N 款」 */
        .spc-tab-badge {
            display: inline-flex; align-items: center; justify-content: center;
            min-width: 15px; height: 15px; margin-left: 4px; padding: 0 4px;
            border-radius: 2px; background: #4c6b22; color: #bbee44;
            font-size: 10px; font-weight: 700; line-height: 1; vertical-align: 1px;
        }
        .spc-collapsed .spc-tabs { display: none; }
        /* 折叠态收成小胶囊：原来收起还占着 360px 宽，白白挡住日历右下角的卡片 */
        .spc-panel.spc-collapsed { width: auto; max-width: none; }
        .spc-panel.spc-collapsed .spc-head { padding: 6px 10px; border-bottom: 0; }
        .spc-panel.spc-collapsed .spc-head strong { font-size: 12px; }
        .spc-panel.spc-collapsed .spc-head-actions .spc-icobtn { display: none; }
        /* 折叠态的品牌方块放大一号：胶囊在 Steam 深色页面上要一眼能扫到 */
        .spc-panel.spc-collapsed .spc-brand { gap: 8px; }
        .spc-panel.spc-collapsed .spc-brand-mark { width: 24px; height: 24px; border-radius: 3px; }
        .spc-panel.spc-collapsed .spc-brand-mark svg { width: 15px; height: 15px; }
        @media (prefers-reduced-motion: reduce) {
            .spc-head-actions .spc-icobtn.is-busy svg { animation: none; }
            .spc-cross-summary.is-loading::before { animation: none; }
        }
        .spc-panel[data-spc-page="budget"] [data-spc-slot="fxSource"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="fxSource"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="fxSource"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="fxSource"] { display: none; }
        .spc-panel[data-spc-page="budget"] [data-spc-slot="summary"],
        .spc-panel[data-spc-page="budget"] [data-spc-slot="view"],
        .spc-panel[data-spc-page="budget"] [data-spc-slot="analysis"],
        .spc-panel[data-spc-page="budget"] [data-spc-slot="deals"],
        .spc-panel[data-spc-page="budget"] [data-spc-slot="calendar"],
        .spc-panel[data-spc-page="budget"] [data-spc-slot="calc"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="summary"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="view"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="budget"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="deals"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="calendar"],
        .spc-panel[data-spc-page="analysis"] [data-spc-slot="calc"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="summary"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="view"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="budget"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="analysis"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="calendar"],
        .spc-panel[data-spc-page="deals"] [data-spc-slot="calc"],
        .spc-panel[data-spc-page="fx"] [data-spc-slot="budget"],
        .spc-panel[data-spc-page="fx"] [data-spc-slot="analysis"],
        .spc-panel[data-spc-page="fx"] [data-spc-slot="deals"],
        .spc-panel[data-spc-page="fx"] [data-spc-slot="calendar"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="summary"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="view"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="budget"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="analysis"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="deals"],
        .spc-panel[data-spc-page="calendar"] [data-spc-slot="calc"] { display: none; }
        /* body 是唯一可压缩、可滚动的区域：flex:1 + min-height:0 让它在限高时自己滚，
           而不是把下面的「汇率来源 / 价格计算器 / 首发口碑」裁掉。 */
        .spc-body {
            flex: 1 1 auto; min-height: 0;
            overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
            padding: 12px 14px 14px; scrollbar-width: thin; scrollbar-color: #3a5f82 #0d1520;
        }
        .spc-body::-webkit-scrollbar { width: 10px; background: #0d1520; }
        .spc-body::-webkit-scrollbar-thumb { background: #3a5f82; border: 1px solid #0d1520; }
        .spc-body::-webkit-scrollbar-track { background: #0d1520; }
        .spc-collapsed .spc-body { display: none; }
        .spc-summary { margin: 0 0 6px; font-weight: 700; color: #e9eff4; }
        .spc-note { margin: 0 0 10px; color: #8ba6b6; }
        [data-spc-bind="fxStatus"] { white-space: pre-line; }
        .spc-check, .spc-field { display: flex; align-items: center; gap: 6px; margin: 6px 0; min-width: 0; }
        .spc-field { justify-content: space-between; }
        .spc-panel input[type="text"] {
            box-sizing: border-box; width: 100%; max-width: 100%;
            border-radius: 3px; padding: 4px 6px; font: inherit;
            background: rgba(0, 0, 0, 0.4); color: #c6d4df; border: 1px solid #000;
            box-shadow: inset 0 0 3px rgba(255, 255, 255, 0.15); outline: none;
        }
        .spc-panel input[type="text"]:focus { border-color: #66c0f4; }
        .spc-field .spc-pick { width: 156px; flex: 0 0 156px; }
        .spc-pick { min-width: 0; }
        .spc-pick-btn {
            display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box;
            background: rgba(0, 0, 0, 0.4); color: #c6d4df; border: 1px solid #000;
            border-radius: 3px; padding: 4px 6px; font: inherit; cursor: pointer; text-align: left;
            box-shadow: inset 0 0 3px rgba(255, 255, 255, 0.15);
        }
        .spc-pick-btn:hover { border-color: #66c0f4; color: #fff; }
        .spc-pick-btn > span:not(.spc-currency-flag) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; }
        .spc-pick-caret { flex: 0 0 12px; color: #8ba6b6; }
        .spc-currency-flag svg { width: 100%; height: 100%; display: block; border-radius: 2px; box-shadow: 0 0 0 1px rgba(255,255,255,.18); }
        .spc-menu {
            position: fixed; z-index: 2147483646; display: flex; flex-direction: column;
            color: #c6d4df; background: #1b2838;
            border: 1px solid #0d1520; border-radius: 3px;
            box-shadow: 0 0 12px rgba(0, 0, 0, 0.7); overflow: hidden;
        }
        .spc-menu-list { overflow-x: hidden; overflow-y: auto; padding: 2px; overscroll-behavior: contain; }
        .spc-menu-list::-webkit-scrollbar { width: 10px; background: #0d1520; }
        .spc-menu-list::-webkit-scrollbar-thumb { background: #3a5f82; }
        .spc-currency-item {
            display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
            border: 0; background: transparent; color: #c6d4df; border-radius: 2px;
            padding: 6px 8px; cursor: pointer; font: inherit; font-size: 13px; text-align: left;
        }
        .spc-currency-item small { margin-left: auto; color: #8ba6b6; font-size: 12px; }
        .spc-currency-item:hover, .spc-currency-item.active { background: #3a5f82; color: #fff; }
        .spc-hero {
            position: sticky; top: 0; z-index: 1; margin: 0 0 10px; padding: 10px 12px; border-radius: 3px;
            background: #16202d; border: 1px solid #0d1520;
        }
        .spc-hero-kicker { margin: 0; font-size: 12px; color: #8ba6b6; }
        .spc-hero-total { margin-top: 2px; font-size: 22px; line-height: 1.2; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
        .spc-hero-note { margin: 4px 0 0; font-size: 12px; color: #8ba6b6; }
        .spc-budget-empty { margin: 8px 0 0; color: #8ba6b6; }
        .spc-budget-list { margin-top: 8px; }
        .spc-sec { margin-top: 10px; padding: 10px 12px; border: 1px solid #2a3f5a; border-radius: 3px; background: #16202d; }
        .spc-export-bar { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; }
        .spc-export-bar + .spc-sec { margin-top: 0; }
        /* 说明文字独占下面一行；四个按钮（导出 ×3 + 刷新数据）在 420px 面板里差 5px 才放得下，
           所以这一排的按钮内边距从 13px 收到 9px，保证「刷新数据」和导出按钮同一行 */
        .spc-export-bar .spc-export-note { flex: 1 1 100%; order: 10; text-align: left; }
        .spc-panel .spc-export-bar .spc-chip { padding-left: 9px; padding-right: 9px; }
        .spc-subhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 8px; padding-bottom: 4px; border-bottom: 1px solid #2a3f5a; font-weight: 700; font-size: 13px; color: #fff; }
        /* 小节标题左侧加一条 Steam 链接蓝竖线，分区一眼扫清（操作区不参与） */
        .spc-subhead > span:not(.spc-subhead-actions) { position: relative; padding-left: 9px; }
        .spc-subhead > span:not(.spc-subhead-actions)::before {
            content: ''; position: absolute; left: 0; top: 2px; bottom: 2px; width: 3px; border-radius: 1px; background: #66c0f4;
        }
        .spc-cross-row { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 6px 8px; margin-top: 4px; border-radius: 2px; background: rgba(255,255,255,0.03); transition: background .12s ease, box-shadow .12s ease; }
        .spc-cross-row:hover { background: rgba(255,255,255,0.06); box-shadow: inset 2px 0 0 #66c0f4; }
        /* 跨区比价表头：可点排序，当前列带 ▲/▼ */
        .spc-cross-head { display: flex; align-items: center; gap: 8px; padding: 2px 8px 0; margin-top: 6px; }
        .spc-cross-th { flex: 0 0 auto; border: 0; background: transparent; color: #8ba6b6; font: inherit; font-size: 11px; line-height: 18px; padding: 2px 6px; border-radius: 2px; cursor: pointer; }
        .spc-cross-th:hover { color: #c6d4df; background: rgba(255, 255, 255, 0.06); }
        .spc-cross-th.is-active { color: #66c0f4; background: rgba(102, 192, 244, 0.1); }
        .spc-cross-th[data-spc-cross-sort="name"] { flex: 1 1 auto; text-align: left; }
        /* 行首格：游戏名 + 一排快捷外链 */
        .spc-cross-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
        .spc-cross-main .spc-cross-name { flex: 0 0 auto; width: 100%; }
        .spc-cross-links { display: flex; flex-wrap: wrap; gap: 4px; }
        .spc-link-chip { display: inline-flex; align-items: center; border: 1px solid #3a5674; background: transparent; color: #a3b8c9; border-radius: 2px; padding: 0 5px; font-size: 11px; line-height: 16px; text-decoration: none; }
        .spc-link-chip:hover { border-color: #66c0f4; color: #fff; }
        .spc-cross-home { flex: 0 0 auto; font-size: 12px; color: #8ba6b6; }
        .spc-cross-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: #e9eff4; }
        .spc-cross-region { flex: 0 0 auto; font-size: 12px; color: #c6d4df; font-variant-numeric: tabular-nums; }
        .spc-cross-save { flex: 0 0 auto; font-size: 12px; font-weight: 700; color: #bbee44; font-variant-numeric: tabular-nums; }
        /* 折扣雷达行：左边封面，右边两行（名称 / 折扣·价格·口碑）。
           1.15.1 封面与字号加大，行高放宽，加购/暂存按钮不再是指甲盖。 */
        .spc-deal-row { align-items: center; }
        .spc-deal-art { width: 96px; height: 36px; flex: 0 0 96px; object-fit: cover; border-radius: 2px; background: #0d1520; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.65); }
        .spc-deal-art-empty { display: inline-block; }
        .spc-deal-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
        .spc-deal-name { font-size: 12.5px; color: #e9eff4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .spc-deal-meta { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .spc-deal-meta .spc-cross-region { flex: 0 0 auto; font-size: 12px; color: #c6d4df; }
        .spc-deal-meta .spc-cross-region.is-none { color: #738895; }
        .spc-deal-meta .spc-cross-save { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 500; }
        /* 折扣行口碑：好评绿 / 褒贬不一黄 / 差评红 / 还没有评测压暗，不再一律亮绿跟折扣徽标抢戏 */
        .spc-deal-review { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 500; color: #8ba6b6; }
        .spc-deal-review.is-good { color: #bbee44; font-weight: 700; }
        .spc-deal-review.is-mid { color: #f0c650; }
        .spc-deal-review.is-bad { color: #ff9a9a; }
        .spc-deal-review.is-none { color: #738895; font-weight: 400; }
        /* 折扣行右侧动作列：加购 / 暂存竖排，不挤名称与价格 */
        .spc-deal-actions { display: flex; flex-direction: column; gap: 4px; flex: 0 0 auto; align-items: stretch; }
        .spc-panel .spc-deal-cart-btn {
            box-sizing: border-box; margin: 0; padding: 4px 10px; min-height: 24px;
            border: 1px solid #000; border-radius: 3px;
            background: rgba(42, 71, 94, 0.9); color: #c6d4df;
            font: inherit; font-size: 11.5px; font-weight: 500; line-height: 1.2;
            white-space: nowrap; cursor: pointer; text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.4);
            transition: background .12s ease, color .12s ease;
        }
        .spc-panel .spc-deal-cart-btn:hover { background: #3a5f82; color: #fff; }
        .spc-panel .spc-deal-cart-btn:focus-visible { outline: 1px solid #66c0f4; outline-offset: 1px; }
        .spc-panel .spc-deal-cart-btn:disabled { opacity: 0.55; cursor: default; }
        .spc-panel .spc-deal-cart-btn.is-shelve { border-color: #2a6a8f; background: rgba(42, 71, 94, 0.9); color: #8fc3e8; }
        .spc-panel .spc-deal-cart-btn.is-shelve:hover { background: #3a5f82; color: #fff; }
        .spc-panel .spc-deal-cart-btn.is-done { border-color: #83b83f; background: #4c6b22; color: #bbee44; opacity: 1; }
        /* 1.15.1 折扣工具条：排序 / 筛选 / 批量分组，每组一行带小标签；
           批量是主动作，平分整行、Steam 加购绿，与筛选芯片一眼分得开 */
        .spc-deal-toolbar { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
        .spc-deal-toolrow { display: flex; align-items: center; gap: 8px; }
        .spc-deal-toollabel { flex: 0 0 auto; min-width: 28px; font-size: 11px; color: #8ba6b6; white-space: nowrap; user-select: none; }
        .spc-deal-toolrow .spc-presets { flex: 1 1 auto; min-width: 0; }
        .spc-deal-sharebtn { flex: 0 0 auto; }
        .spc-deal-batch .spc-chip { flex: 1 1 0; min-height: 32px; font-weight: 700; }
        .spc-panel .spc-deal-batch .spc-chip[data-spc-deal-batch="shelve"] { border-color: #2a6a8f; background: rgba(42, 71, 94, 0.9); color: #8fc3e8; }
        .spc-panel .spc-deal-batch .spc-chip[data-spc-deal-batch="shelve"]:hover { background: #3a5f82; color: #fff; }
        /* 徽标沿用 Steam 折扣标签：实心底色 + 同色系浅字，2px 圆角 */
        .spc-badge { display: inline-flex; align-items: center; flex: 0 0 auto; padding: 0 5px; border-radius: 2px; font-size: 11px; font-weight: 500; line-height: 17px; }
        .spc-badge-good { background: #4c6b22; color: #bbee44; }
        .spc-badge-mid { background: #5a4d1e; color: #f0c650; }
        .spc-badge-bad { background: #6b2b2b; color: #ff9a9a; }
        .spc-badge-mute { background: #2a3f5a; color: #b8c9d9; }
        .spc-risk { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; flex: 1 0 100%; min-width: 0; }
        .spc-cluster-row { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
        .spc-cluster-label { flex: 0 0 auto; font-size: 12px; color: #c6d4df; min-width: 62px; }
        .spc-cluster-bar { flex: 1 1 auto; min-width: 0; height: 8px; border-radius: 2px; background: rgba(0, 0, 0, 0.45); overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.6); }
        .spc-cluster-bar i { display: block; height: 100%; border-radius: 0; background: #66c0f4; }
        .spc-cluster-row.is-crowded .spc-cluster-bar i { background: #e05c5c; }
        .spc-cluster-count { flex: 0 0 auto; font-size: 11px; color: #8ba6b6; }
        .spc-export-note { font-size: 11px; color: #8ba6b6; }
        .spc-cross-summary { margin: 6px 2px 0; font-size: 11px; color: #8ba6b6; }
        /* 正在读取 / 扫描 / 比价的提示行：前置小转圈，和静态说明一眼分开 */
        .spc-cross-summary.is-loading { display: flex; align-items: center; gap: 6px; color: #8fc3e8; }
        .spc-cross-summary.is-loading::before {
            content: ''; width: 10px; height: 10px; flex: 0 0 10px; box-sizing: border-box;
            border: 2px solid #3a5f82; border-top-color: #66c0f4; border-radius: 50%;
            animation: spc-spin 0.8s linear infinite;
        }
        .spc-game {
            display: flex; align-items: center; gap: 8px; min-height: 44px; margin-top: 2px; padding: 4px 8px;
            border-radius: 2px; background: rgba(255,255,255,0.03); color: inherit; text-decoration: none;
        }
        .spc-game:hover { background: rgba(255,255,255,0.06); }
        .spc-cover { width: 72px; height: 34px; flex: 0 0 72px; object-fit: cover; border-radius: 2px; background: #0d1520; }
        .spc-cover-fallback { display: flex; align-items: center; justify-content: center; font-weight: 700; color: #8ba6b6; background: #2a3f5a; }
        .spc-budget-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; font-size: 13px; color: #e9eff4; }
        .spc-budget-amt { margin-left: auto; flex: 0 0 auto; font-size: 13px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
        .spc-calc-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0 6px; font-weight: 700; color: #fff; }
        .spc-amount-presets { margin-top: 6px; }
        .spc-result { cursor: pointer; }
        .spc-rate-reverse { color: #738895; }
        .spc-calc-source { margin: 6px 0 0; font-size: 11px; }
        .spc-subhead-actions { display: inline-flex; align-items: center; gap: 8px; }
        .spc-textbtn.is-on { color: #fff; }
        .spc-fx-brief { margin: 0; font-size: 11px; line-height: 1.5; }
        .spc-fx-advanced { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
        .spc-fx-advanced[hidden] { display: none; }
        .spc-fx-compare { margin-top: 10px; padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
        .spc-compare-head { margin-bottom: 2px; font-size: 11px; color: #8ba6b6; }
        .spc-fx-compare-row { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; font-size: 11px; }
        .spc-fx-compare-row b { font-weight: 700; color: #e9eff4; font-variant-numeric: tabular-nums; }
        .spc-advanced { margin: 8px 0 2px; border: 1px solid #2a3f5a; border-radius: 3px; }
        .spc-advanced > summary { cursor: pointer; padding: 6px 8px; color: #c6d4df; font-size: 12px; user-select: none; }
        .spc-advanced > summary:hover { color: #66c0f4; }
        .spc-advanced-body { padding: 0 8px 6px; }
        .spc-presets { display: flex; flex-wrap: wrap; gap: 6px; }
        /* 芯片 = 可点的筛选 / 次级动作。Steam 小按钮的样子：方角、深底、黑描边，hover 提亮，选中亮蓝描边。
           1.15.1 加大点击目标：26px → 30px，内边距同步加宽。 */
        .spc-panel .spc-chip {
            display: inline-flex; align-items: center; justify-content: center; gap: 4px;
            box-sizing: border-box; margin: 0; padding: 5px 13px; min-height: 30px;
            border: 1px solid #000; border-radius: 3px;
            background: rgba(42, 71, 94, 0.9); color: #c6d4df;
            font: inherit; font-weight: 500; line-height: 1.2; white-space: nowrap; cursor: pointer;
            text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.4); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
            transition: background .12s ease, color .12s ease, border-color .12s ease;
        }
        .spc-panel .spc-chip:hover { background: #3a5f82; border-color: #000; color: #fff; }
        .spc-panel .spc-chip:active { background: #4a7398; }
        .spc-panel .spc-chip:focus-visible { outline: 1px solid #66c0f4; outline-offset: 1px; }
        .spc-panel .spc-chip:disabled { opacity: 0.55; cursor: default; }
        .spc-panel .spc-chip.is-on { background: #3a5f82; border-color: #66c0f4; color: #fff; }
        /* 主动作（汇总本月 / 重新汇总 / 批量加购）：Steam 加购绿，一眼知道该点哪儿 */
        .spc-panel .spc-chip.is-primary {
            background: linear-gradient(to right, #75b022 0%, #5a8e18 60%, #497013 100%);
            border-color: #83b83f; color: #d2efa9; font-weight: 700; text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.4);
        }
        .spc-panel .spc-chip.is-primary:hover { filter: brightness(1.12); color: #fff; }
        /* 文字按钮形态的主动作（折扣雷达的「扫描折扣」）：与芯片主动作同一套 Steam 加购绿 */
        .spc-panel .spc-textbtn.is-primary {
            background: linear-gradient(to right, #75b022 0%, #5a8e18 60%, #497013 100%);
            border-color: #83b83f; color: #d2efa9; font-weight: 700; text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.4);
        }
        .spc-panel .spc-textbtn.is-primary:hover { background: linear-gradient(to right, #83bf2b 0%, #659d1c 60%, #528017 100%); border-color: #83b83f; color: #fff; }
        .spc-panel .spc-textbtn.is-primary.is-busy { opacity: 0.7; }
        /* 芯片上的命中计数：小一号、压暗，点之前就能看出哪个标签有货 */
        .spc-chip-count { margin-left: 5px; font-size: 10px; font-weight: 700; opacity: 0.72; }
        .spc-chip.is-on .spc-chip-count { opacity: 1; }
        /* 风险筛选：一排芯片，允许换行 */
        .spc-risk-filters { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 0 8px; }
        /* 风险列表自带高度上限 + 内部滚动：几十条风险不该把面板撑到顶 */
        .spc-risk-list { max-height: 320px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #3a5f82 #0d1520; }
        .spc-risk-list::-webkit-scrollbar { width: 10px; background: #0d1520; }
        .spc-risk-list::-webkit-scrollbar-thumb { background: #3a5f82; }
        .spc-risk-list::-webkit-scrollbar-track { background: #0d1520; }
        .spc-regions { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 6px; }
        .spc-calc-row { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr); gap: 6px; margin-top: 8px; }
        .spc-calc-row label { display: flex; flex-direction: column; gap: 4px; min-width: 0; color: #8ba6b6; }
        .spc-calc-row select { width: 100%; }
        .spc-panel select {
            background: rgba(0, 0, 0, 0.4); color: #c6d4df; border: 1px solid #000;
            border-radius: 3px; padding: 4px 6px; font: inherit; color-scheme: dark;
        }
        .spc-manual { display: none; margin-top: 8px; }
        .spc-manual.is-on { display: block; }
        .spc-toast {
            position: fixed; left: 50%; bottom: 28px; transform: translate(-50%, 12px);
            z-index: 2147483600; padding: 8px 18px; border-radius: 3px; max-width: min(92vw, 520px);
            word-break: break-word;
            color: #fff; background: #16202d;
            border: 1px solid #0d1520; border-left: 3px solid #66c0f4; box-shadow: 0 0 10px rgba(0, 0, 0, 0.6);
            font: 13px/1.4 "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
            opacity: 0; pointer-events: none; transition: opacity .18s ease, transform .18s ease;
        }
        .spc-toast.is-on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; cursor: pointer; }
        .spc-result { margin-top: 8px; font-size: 18px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
        .spc-rate { color: #8ba6b6; margin-top: 2px; }
        /* 原始页面卡片同样两行：折算后的现价在上，原价换算值另起一行（划掉、小一号）。 */
        .spc-fx {
            display: flex; flex-direction: column; align-items: flex-start; gap: 1px;
            margin-top: 2px; font-size: 11px; line-height: 1.3; color: #9fb4c7; font-weight: 400;
        }
        .spc-fx s { display: block; color: #738895; font-weight: 400; font-size: 10px; }
        .spc-low { display: block; color: #738895; font-weight: 400; }
        a[data-spc-wish="1"] { box-shadow: inset 0 0 0 2px #bbee44; border-radius: 2px; }
        [data-spc-hide="1"] { display: none !important; }

        /* ── 月历 ──────────────────────────────────────────────────────────
           420px 宽的面板放 7 列格子，每格 ~54px：只放「日期 + 发售数 + 预售数」，
           数字用等宽字重，0 用淡色占位，扫一眼就知道哪天挤。放大态才铺开。 */
        .spc-cal-nav { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; }
        .spc-cal-nav strong { flex: 1 1 auto; text-align: center; font-size: 14px; font-weight: 700; color: #fff; }
        .spc-cal-nav .spc-icobtn { width: 28px; height: 28px; }
        .spc-cal-tools { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0 0 8px; }
        .spc-cal-scanbtn { min-width: 88px; }
        .spc-cal-auto { margin: 0; font-size: 11px; color: #8ba6b6; }
        /* 状态条：一行徽标代替多行文字，报错 / 汇总中 / 未汇总 / 数字一眼分得开 */
        .spc-cal-stat { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 0 8px; }
        .spc-cal-stat:empty { display: none; }
        .spc-cal-chip {
            display: inline-flex; align-items: center; max-width: 100%; box-sizing: border-box;
            padding: 0 7px; border-radius: 2px; font-size: 11px; line-height: 19px;
            color: #b8c9d9; background: #2a3f5a; border: 1px solid transparent;
        }
        .spc-cal-chip.is-sum { color: #fff; background: #3a5f82; border-color: #66c0f4; font-weight: 700; }
        .spc-cal-chip.is-mine { color: #bbee44; background: #4c6b22; }
        .spc-cal-chip.is-busy { color: #8fc3e8; background: #2f4d63; border-color: #2a6a8f; }
        .spc-cal-chip.is-warn { color: #f0c650; background: #5a4d1e; }
        .spc-cal-chip.is-bad { color: #ff9a9a; background: #6b2b2b; }
        .spc-cal-chip.is-dim { color: #8ba6b6; background: rgba(42, 63, 90, 0.5); }
        .spc-cal-grid {
            display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px;
            margin: 0 0 6px;
        }
        .spc-cal-wd { text-align: center; font-size: 10px; color: #738895; padding-bottom: 2px; }
        .spc-cal-cell {
            position: relative; display: flex; flex-direction: column; justify-content: space-between;
            gap: 2px; min-height: 44px; padding: 3px 4px 4px; box-sizing: border-box;
            border: 1px solid #2a3f5a; border-radius: 3px;
            background: #16202d; color: #c6d4df;
            font: inherit; text-align: left; cursor: pointer;
            transition: border-color .12s ease, background .12s ease, box-shadow .12s ease;
        }
        .spc-cal-cell:hover { border-color: #66c0f4; background: #22364a; }
        .spc-cal-cell:focus-visible { outline: 1px solid #66c0f4; outline-offset: 1px; }
        .spc-cal-cell.is-out { opacity: 0.35; cursor: default; }
        /* 热度：越挤底色的蓝色越浓，扫一眼就知道哪天扎堆 */
        .spc-cal-cell.heat-1 { background: #1f3448; }
        .spc-cal-cell.heat-2 { background: #24405a; }
        .spc-cal-cell.heat-3 { background: #2a4d6e; }
        .spc-cal-cell.heat-4 { background: #33597f; border-color: #66c0f4; }
        .spc-cal-cell.is-today { border-color: #bbee44; box-shadow: inset 0 0 0 1px rgba(187, 238, 68, 0.45); }
        .spc-cal-cell.is-picked { border-color: #fff; box-shadow: inset 0 0 0 1px #66c0f4; }
        .spc-cal-cell.is-pending { border-style: dashed; }
        .spc-cal-d { font-size: 11px; font-weight: 700; color: #fff; line-height: 1.1; }
        .spc-cal-nums {
            display: flex; align-items: baseline; justify-content: space-between; gap: 2px;
            min-width: 0; font-variant-numeric: tabular-nums;
        }
        .spc-cal-nums.is-out { display: none; }
        .spc-cal-r, .spc-cal-u {
            font-size: 10px; line-height: 1.15; font-variant-numeric: tabular-nums;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        /* 发售 = Steam 折扣绿，预售 = Steam 链接蓝，两类一眼分得开 */
        .spc-cal-r { color: #bbee44; font-weight: 700; }
        .spc-cal-u { color: #66c0f4; font-weight: 700; }
        .spc-cal-r.is-zero, .spc-cal-u.is-zero { color: #5c7387; font-weight: 500; }
        .spc-cal-mine {
            position: absolute; top: 3px; right: 3px; width: 6px; height: 6px;
            border-radius: 50%; background: #bbee44; box-shadow: 0 0 0 1px #0d1520;
        }
        /* 图例：四个色块 + 短语，跟格子里的绿数 / 蓝数 / 热度底色 / 绿点一一对上 */
        .spc-cal-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 0 0 8px; font-size: 10.5px; color: #8ba6b6; }
        .spc-cal-key { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
        .spc-cal-key i { display: inline-block; flex: 0 0 auto; }
        .spc-cal-key-r { width: 6px; height: 6px; border-radius: 50%; background: #bbee44; }
        .spc-cal-key-u { width: 6px; height: 6px; border-radius: 50%; background: #66c0f4; }
        .spc-cal-key-heat { width: 12px; height: 8px; border-radius: 2px; background: linear-gradient(90deg, #1f3448, #33597f); border: 1px solid #2a3f5a; }
        .spc-cal-key-mine { width: 6px; height: 6px; border-radius: 50%; background: #bbee44; box-shadow: 0 0 0 1px #0d1520; }
        .spc-cal-pick { margin: 10px 0 0; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
        .spc-cal-dayhead {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            margin: 10px 0 6px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .spc-cal-dayhead strong { font-size: 12px; color: #fff; }
        .spc-cal-list { display: flex; flex-direction: column; gap: 4px; }
        .spc-cal-row {
            display: flex; align-items: center; gap: 8px; padding: 5px 6px;
            border: 1px solid #2a3f5a; border-radius: 3px;
            background: #16202d; color: inherit; text-decoration: none;
            transition: border-color .12s ease, background .12s ease;
        }
        .spc-cal-row:hover { border-color: #66c0f4; background: #22364a; }
        .spc-cal-row.is-mine { border-color: #4c6b22; background: #233322; }
        .spc-cal-art { width: 62px; height: 23px; flex: 0 0 62px; object-fit: cover; border-radius: 2px; background: #0d1520; }
        .spc-cal-art-empty { display: inline-block; }
        .spc-cal-main { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
        .spc-cal-name { font-size: 12px; color: #e9eff4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .spc-cal-meta { font-size: 10px; color: #8ba6b6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        /* 价格列只占右上角两行：现价在上一行，原价划掉另起一行，不再把 Steam
           整段「立省…原价为…折后为…」塞进来把行撑破。max-width 兜住长币种。 */
        .spc-cal-price {
            flex: 0 0 auto; max-width: 46%;
            display: flex; flex-direction: column; align-items: flex-end; gap: 1px;
            font-size: 11px; color: #e9eff4; font-variant-numeric: tabular-nums;
        }
        .spc-cal-now {
            display: block; max-width: 100%;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .spc-cal-off { margin-right: 4px; color: #bbee44; font-weight: 700; }
        .spc-cal-was {
            max-width: 100%; font-size: 10px; color: #738895;
            text-decoration: line-through; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .spc-cal-more { margin-top: 6px; width: 100%; }
        /* 放大态：面板铺满视口，格子跟着变高，封面放大到可读 */
        .spc-panel.spc-cal-full {
            width: min(1080px, calc(100vw - 32px)); max-width: none;
            height: calc(100vh - 32px); max-height: none;
            right: 16px; bottom: 16px; left: 16px; margin: 0 auto;
        }
        /* 放大态只服务月历：页签栏直接隐藏，避免误点别的页签把大屏缩回去。
           要切页先点「还原」或收起面板；键盘 ←/→ 由 cycleTab 里的 full 判断挡住。 */
        .spc-panel.spc-cal-full .spc-tabs { display: none; }
        .spc-panel.spc-cal-full .spc-cal-cell { min-height: 76px; padding: 5px 7px 7px; }
        .spc-panel.spc-cal-full .spc-cal-d { font-size: 13px; }
        .spc-panel.spc-cal-full .spc-cal-r,
        .spc-panel.spc-cal-full .spc-cal-u { font-size: 12px; }
        .spc-panel.spc-cal-full .spc-cal-art { width: 124px; height: 47px; flex-basis: 124px; }
        .spc-panel.spc-cal-full .spc-cal-name { font-size: 13px; }
        .spc-panel.spc-cal-full .spc-cal-meta { font-size: 11px; }
        .spc-panel.spc-cal-full .spc-cal-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 6px; }
        /* 兜底：折叠态 / 非月历页绝不能停在放大态。
           JS 侧（toggleCollapse 与页签切换）已经会先 calSetFull(false)，
           这两条是样式层的保险 —— 收起后必须缩回右下角胶囊，切页后不能铺满一屏空白。 */
        .spc-panel.spc-collapsed.spc-cal-full {
            width: auto; max-width: none; height: auto; max-height: none;
            left: auto; right: 16px; bottom: 16px; margin: 0;
        }
        .spc-panel.spc-cal-full:not([data-spc-page="calendar"]) {
            width: 420px; max-width: calc(100vw - 24px); height: auto; max-height: calc(100vh - 24px);
            left: auto; right: 16px; bottom: 16px; margin: 0;
        }
    `);

    let timer = 0;
    let observedBody = null;
    function schedule() {
        if (applying) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
            bindObservers();
            refresh();
        }, 200);
    }
    // 观察器只管「别人动了页面」。我们自己往 <html> 挂面板/下拉菜单、
    // 或从面板里增删节点，都不该触发 refresh —— 否则点开下拉就重算一轮。
    function nodeIsOurs(node) {
        if (!node) return true;
        if (node.nodeType !== 1) return true; // 文本节点跟着父节点判定
        if (node.matches && node.matches('[data-spc-root], [data-spc-fx], [data-spc-risk]')) return true;
        return !!(node.closest && node.closest('[data-spc-root], [data-spc-fx], [data-spc-risk]'));
    }
    function mutationIsForeign(mutation) {
        const target = mutation.target;
        const el = target && target.nodeType === 1 ? target : (target && target.parentElement);
        if (el && el.closest && el.closest('[data-spc-root], [data-spc-fx], [data-spc-risk]')) return false;
        const changed = Array.from(mutation.addedNodes || []).concat(Array.from(mutation.removedNodes || []));
        if (changed.length && changed.every(nodeIsOurs)) return false;
        return true;
    }
    const observer = new MutationObserver(mutations => {
        if (applying) return;
        if (mutations.some(mutationIsForeign)) schedule();
    });
    function bindObservers() {
        const root = document.documentElement;
        if (!root) return;
        observer.observe(root, { childList: true });
        const body = document.body;
        if (body && body !== observedBody) {
            observer.observe(body, { childList: true, subtree: true });
            observedBody = body;
        }
    }

    // 全局快捷键：Ctrl+Alt+S 折叠/展开面板，Ctrl+Alt+R 刷新汇率。
    // 特意避开 Ctrl+Shift+R（浏览器硬刷新）、Ctrl+Alt+方向键（窗口切换）这些系统键。
    function isEditableTarget(el) {
        if (!el) return false;
        const tag = (el.tagName || '').toLowerCase();
        return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable === true;
    }
    function handleGlobalKey(event) {
        if (!event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey) return;
        if (isEditableTarget(event.target)) return;
        const key = (event.key || '').toLowerCase();
        if (key === 's') {
            event.preventDefault();
            toggleCollapse();
            return;
        }
        if (key === 'r') {
            event.preventDefault();
            refreshRates();
        }
    }
    // 窗口尺寸变了，把面板收回可视区（别让标题栏拖出屏幕找不回来）。
    function handlePanelResize() {
        if (!panelRoot || !panelRoot.classList.contains('is-moved')) return;
        const rect = panelRoot.getBoundingClientRect();
        const pos = clampPos(rect.left, rect.top, panelRoot.offsetWidth, panelRoot.offsetHeight);
        panelRoot.style.left = pos.x + 'px';
        panelRoot.style.top = pos.y + 'px';
        savePanelPos(pos);
    }
    function start() {
        bindObservers();
        document.addEventListener('keydown', handlePanelKey);
        document.addEventListener('keydown', handleGlobalKey);
        window.addEventListener('resize', handlePanelResize);
        refresh();
        loadRates().then(refresh).catch(error => {
            console.warn('[SPC] 汇率加载失败', error);
            refresh();
        });
        // 页面长期开着也保持牌价新鲜：每小时无视 TTL 强刷一次双锚点（失败静默，快照兜底）。
        setInterval(() => { ensureFx(true).then(refresh).catch(() => {}); }, 60 * 60 * 1000);
        let tries = 0;
        const watchdog = setInterval(() => {
            tries += 1;
            bindObservers();
            const missingPanel = !panelRoot || !panelRoot.isConnected;
            const waitingCards = !lastCards.length;
            if (missingPanel || waitingCards) refresh();
            if (!missingPanel && !waitingCards) clearInterval(watchdog);
            else if (tries >= 40) clearInterval(watchdog);
        }, 500);
        console.log('[SPC] v' + VERSION + ' 日历换算已启动，卡片 ' + lastCards.length);
    }
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
