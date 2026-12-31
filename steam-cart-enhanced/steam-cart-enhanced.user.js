// ==UserScript==
// @name         Steam 购物车增强
// @name:en      Steam Cart Enhanced
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @author       SmallRob
// @version      1.10.0
// @description  外币价格看不懂、折扣到期易错过、跨区比价太麻烦：在购物车内直接换算人民币、提醒优惠倒计时、对比跨区价与 ITAD 史低，还支持暂存商品（与「游戏库查看器」「愿望单侧栏」三方互通）；右下角「卡牌回本」按 steam.tools 全库套装快照估算掉卡回血与净成本。v1.6 钱味三件套：比史低合计卡、等一等徽标、≥80% 一键勾选；结算批次随行落盘金额/币种/折扣/时间戳。v1.7 批量管理：粘贴 ID/链接批量加购（3 并发 + 回读校验）、导出可分享清单、转送礼/转自用、清空购物车——全部走 2026-12 新通道（同源表单 + um 网关，无需 token）。v1.8 智能导入：粘贴游戏名清单自动解析、本人/家庭库已有默认跳过、先预览后加购（无折扣/低置信匹配默认不勾）、愿望单折扣一键导入、预算护栏与可晒省钱卡；无 ITAD Key 也能看史低（CheapShark 免费全店史低）。
// @description:en Stop guessing foreign prices, missing sale deadlines, or comparing regions manually: get CNY estimates, discount countdowns, regional prices and ITAD lows right in your cart, plus a shelf shared with the Game Library Viewer and the Wishlist Sidebar. The Card ROI tab estimates card-drop recovery and net cost from the steam.tools set snapshot. v1.6: all-time-low summary card, per-row wait badges, a >=80% bulk-check button, and hold batches with price/currency/discount/timestamp. v1.7 batch manager: paste IDs/links to add in bulk (3-way pool + read-back verification), export a shareable list, convert to gift/self, clear the cart — all via the 2026-12 same-origin form + um gateway, no token needed. v1.8 smart import: paste game-name lists with auto resolution, owned/family-library items skipped by default, dry-run preview before adding (full-price and low-confidence matches unticked), one-click wishlist-sale import, budget guard and a shareable savings card; all-time lows work without an ITAD key via CheapShark.
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsbGVkYnk9InRpdGxlIGRlc2MiPgogIDx0aXRsZSBpZD0idGl0bGUiPlN0ZWFtIOi0reeJqei9puWinuW8ujwvdGl0bGU+CiAgPGRlc2MgaWQ9ImRlc2MiPue0q+iJsua4kOWPmOiDjOaZr+S4iueahOeZveiJsui0reeJqei9puS4jumdkuiJsuaKmOaJo+agh+etvjwvZGVzYz4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iYmciIHgxPSI3IiB5MT0iNSIgeDI9IjU3IiB5Mj0iNjAiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgICAgPHN0b3Agc3RvcC1jb2xvcj0iIzdjM2FlZCIvPgogICAgICA8c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRmNDZlNSIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwODkxYjIiLz4KICAgIDwvbGluZWFyR3JhZGllbnQ+CiAgICA8cmFkaWFsR3JhZGllbnQgaWQ9Imdsb3ciIGN4PSIwIiBjeT0iMCIgcj0iMSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDkgMTIpIHJvdGF0ZSgxMjgpIHNjYWxlKDQzKSI+CiAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiM2N2U4ZjkiIHN0b3Atb3BhY2l0eT0iLjcyIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iLjU4IiBzdG9wLWNvbG9yPSIjODE4Y2Y4IiBzdG9wLW9wYWNpdHk9Ii4xMiIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMzMTJlODEiIHN0b3Atb3BhY2l0eT0iMCIvPgogICAgPC9yYWRpYWxHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0idGFnIiB4MT0iMyIgeTE9IjEiIHgyPSIyMSIgeTI9IjIwIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CiAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiMyMmQzZWUiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTRiOGE2Ii8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogICAgPGZpbHRlciBpZD0ic2hhZG93IiB4PSItMzAlIiB5PSItMzAlIiB3aWR0aD0iMTYwJSIgaGVpZ2h0PSIxNzAlIj4KICAgICAgPGZlRHJvcFNoYWRvdyBkeD0iMCIgZHk9IjIiIHN0ZERldmlhdGlvbj0iMiIgZmxvb2QtY29sb3I9IiMwZjE3MmEiIGZsb29kLW9wYWNpdHk9Ii4zOCIvPgogICAgPC9maWx0ZXI+CiAgPC9kZWZzPgoKICA8cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHJ4PSIxNiIgZmlsbD0idXJsKCNiZykiLz4KICA8cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHJ4PSIxNiIgZmlsbD0idXJsKCNnbG93KSIvPgogIDxyZWN0IHg9IjIuNzUiIHk9IjIuNzUiIHdpZHRoPSI1OC41IiBoZWlnaHQ9IjU4LjUiIHJ4PSIxNS4yNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iLjIiIHN0cm9rZS13aWR0aD0iMS41Ii8+CiAgPHBhdGggZD0iTTggMjJDMjAgNyA0MiA1IDU2IDE3IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS1vcGFjaXR5PSIuMSIgc3Ryb2tlLXdpZHRoPSI1IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KCiAgPGcgZmlsdGVyPSJ1cmwoI3NoYWRvdykiPgogICAgPHBhdGggZD0iTTEyIDE4aDUuMmwzIDE4LjRjLjMgMS41IDEuNSAyLjYgMy4xIDIuNmgxOS4yYzEuNCAwIDIuNi0uOSAzLTIuM2wyLjctMTEuMkgyMC4xIiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMy4yIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KICAgIDxwYXRoIGQ9Ik0yMiAyOWgyMyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZGRkNmZlIiBzdHJva2Utb3BhY2l0eT0iLjQ4IiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogICAgPGNpcmNsZSBjeD0iMjYiIGN5PSI0NS41IiByPSIzLjQiIGZpbGw9IiNmZmYiLz4KICAgIDxjaXJjbGUgY3g9IjQxIiBjeT0iNDUuNSIgcj0iMy40IiBmaWxsPSIjZmZmIi8+CiAgICA8Y2lyY2xlIGN4PSIyNiIgY3k9IjQ1LjUiIHI9IjEuNCIgZmlsbD0iIzYzNjZmMSIvPgogICAgPGNpcmNsZSBjeD0iNDEiIGN5PSI0NS41IiByPSIxLjQiIGZpbGw9IiMwODkxYjIiLz4KICA8L2c+CgogIDxnIGZpbHRlcj0idXJsKCNzaGFkb3cpIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgzNyA5KSByb3RhdGUoOCAxMSAxMCkiPgogICAgPHBhdGggZD0iTTMgMWgxMS41TDIxIDcuNVYyMEgzVjFaIiBmaWxsPSJ1cmwoI3RhZykiIHN0cm9rZT0iI2NmZmFmZSIgc3Ryb2tlLW9wYWNpdHk9Ii41NSIgc3Ryb2tlLXdpZHRoPSIxLjIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KICAgIDxjaXJjbGUgY3g9IjgiIGN5PSI2LjUiIHI9IjEuOCIgZmlsbD0iIzE1NWU3NSIvPgogICAgPHBhdGggZD0ibTkuNSAxNiA1LTVNMTAgMTAuNWguMDFNMTUgMTUuNWguMDEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogIDwvZz4KCiAgPHBhdGggZD0iTTEyIDh2Nk05IDExaDYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2E1ZjNmYyIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KPC9zdmc+Cg==
// @match        https://store.steampowered.com/cart*
// @match        https://checkout.steampowered.com/*
// @include      /^https:\/\/store\.steampowered\.com\/cart(\/.*)?$/
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        unsafeWindow
// @grant        GM_setClipboard
// @connect      api.steampowered.com
// @connect      api.augmentedsteam.com
// @connect      api.frankfurter.dev
// @connect      api.frankfurter.app
// @connect      cdn.jsdelivr.net
// @connect      open.er-api.com
// @connect      api.isthereanydeal.com
// @connect      www.cheapshark.com
// @connect      cdn.steam.tools
// @run-at       document-idle
// @license      MIT
// @noframes
// ==/UserScript==

/*
 * 初始版本作者：Ellison Ma (小猫偷菊)
 * 参考旧版来源（基于 MIT 协议参考、修改与扩展）：https://greasyfork.org/users/1609253
 * 参考旧版脚本：Steam 购物车增强（v1.4.5，旧版文件头署名 oXnMe） https://greasyfork.org/scripts/599082
 * 依据 MIT 协议保留原始作者署名与许可声明；本版本沿用 MIT 许可证（@license MIT）。
 */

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

/* ===== INLINE-BEGIN: sce-core.lib.js ===== */
/*
 * sce-core.lib.js —— Steam 购物车增强的纯逻辑层
 * ===========================================================================
 *  canonical 位置：steam-cart-enhanced/libs/sce-core.lib.js（本仓库）
 *  消费方式：① Node/测试：require('./libs/sce-core.lib.js')
 *           ② 油猴脚本：原样内联（见 steam-cart-enhanced.user.js 的 INLINE 标记块）
 *
 * 这个库**不碰 DOM、不发网络请求**，只回答「算得对不对」：
 *   ① 价格文本 → 金额（三种千分位口径）        parseAmount
 *   ② 价格文本 → 币种（¥ 歧义留给上层消解）     curOfText
 *   ③ 金额格式化（零小数位货币取整）            fmtMoney
 *   ④ 折扣到期时间 / 倒计时分档                discountEndOf / severityOf
 *   ⑤ 暂存箱记录的归一化、过滤、去重、合并写回  shelf.*
 *   ⑥ 部分结算暂存批次（TTL / 恢复缺口 diff）   hold.*
 *   ⑦ 结算勾选状态（缺失 = 勾选）              sel.*
 *   ⑧ access_token 抓取 / 账号国家检测          token.* / country.*
 *   ⑨ 记录状态（inCart / shelved）              shelf.stateOf / isInCart
 *   ⑩ 批量管理（protobuf / 粘贴解析 / 导出 / 送礼载荷）  pb.* / cart.*（v1.7.0）
 *   ⑪ 智能导入（拥有态 / dry-run / 名称解析 / 预算 / 省钱卡 / 零Key史低）
 *      own.* / search.* / dryrun.* / budget.* / share.* / low.cs*（v1.8.0）
 *
 * 口径纪律（沿用本仓既有哲学）：
 *   unknown ≠ 0 —— 缺任何一腿都返回 null，绝不拿 0 或另一个口径的数充数；
 *   方向不许含糊 —— 「1 外币 = ? 目标币」与「? 外币 = 1 目标币」不混用；
 *   字段名不许含糊 —— 暂存箱字段名是对外契约（见 docs/CONTRACT.md），改一个字
 *                    就与 SGLV 静默失联。
 * ===========================================================================
 */
(function () {
    'use strict';

    var VERSION = '1.3.1';

    /* -----------------------------------------------------------------
     * §1 价格文本 → 金额
     * -----------------------------------------------------------------
     * 三种千分位口径都要认：
     *   1,234.56（美式） / 1.234,56（欧式） / 1,23,456.78（印度式） / 12,99（逗号当小数）
     * 认错就是 1000 倍的错 —— 宁可返回 null 让人看见「解析失败」，也不硬凑一个数。
     * ----------------------------------------------------------------- */
    function parseAmount(text) {
        if (text == null) return null;
        var s = String(text).replace(/[^\d.,]/g, '').trim();
        if (!s) return null;
        var hasDot = s.indexOf('.') >= 0;
        var hasComma = s.indexOf(',') >= 0;
        if (hasDot && hasComma) {
            var lastDot = s.lastIndexOf('.');
            var lastComma = s.lastIndexOf(',');
            if (lastComma > lastDot) {
                // 欧式：1.234,56 → 1234.56
                s = s.replace(/\./g, '').replace(',', '.').replace(/,/g, '');
            } else {
                // 美式：1,234.56 → 1234.56
                s = s.replace(/,/g, '');
            }
        } else if (hasComma) {
            var parts = s.split(',');
            var tail = parts[parts.length - 1];
            var indian = parts.length > 2 && parts.slice(1).every(function (p) { return p.length === 2; });
            if (indian) s = s.replace(/,/g, '');                                  // 1,23,456
            else if (tail.length === 3 && parts.length > 1) s = s.replace(/,/g, ''); // 1,234
            else s = s.replace(',', '.');                                          // 12,99
        }
        var n = Number(s);
        return isFinite(n) ? n : null;
    }

    /* -----------------------------------------------------------------
     * §2 币种
     * ----------------------------------------------------------------- */

    // 符号 → 币种码。顺序有意义：长符号在前，避免 $ 吃掉 HK$。
    var CUR_BY_SYMBOL = [
        ['JP¥', 'JPY'], ['CN¥', 'CNY'], ['HK$', 'HKD'], ['NT$', 'TWD'], ['CDN$', 'CAD'], ['C$', 'CAD'],
        ['ARS$', 'ARS'], ['Mex$', 'MXN'], ['NZ$', 'NZD'], ['US$', 'USD'], ['R$', 'BRL'], ['A$', 'AUD'],
        ['S$', 'SGD'], ['CHF', 'CHF'], ['AED', 'AED'], ['SAR', 'SAR'], ['₹', 'INR'], ['₩', 'KRW'],
        ['₽', 'RUB'], ['₺', 'TRY'], ['₫', 'VND'], ['₱', 'PHP'], ['฿', 'THB'], ['₴', 'UAH'], ['₸', 'KZT'],
        ['zł', 'PLN'], ['RM', 'MYR'], ['Rp', 'IDR'], ['€', 'EUR'], ['£', 'GBP'], ['¥', 'CNY'], ['$', 'USD'],
    ].sort(function (a, b) { return b[0].length - a[0].length; });

    var CUR_SYMBOL = {
        CNY: '¥', USD: '$', EUR: '€', GBP: '£', JPY: '¥', KRW: '₩', TWD: 'NT$', HKD: 'HK$',
        BRL: 'R$', RUB: '₽', TRY: '₺', INR: '₹', VND: '₫', IDR: 'Rp', THB: '฿', MYR: 'RM',
        PHP: '₱', UAH: '₴', KZT: '₸', PLN: 'zł', CAD: 'CDN$', AUD: 'A$', SGD: 'S$', NZD: 'NZ$',
        ARS: 'ARS$', MXN: 'Mex$', CHF: 'CHF',
    };

    var ZERO_DEC = ['JPY', 'KRW', 'VND', 'IDR', 'HUF', 'KZT', 'CLP', 'COP', 'PYG'];

    var CUR_TO_CC = {
        CNY: 'CN', INR: 'IN', USD: 'US', JPY: 'JP', EUR: 'DE', GBP: 'GB', KRW: 'KR',
        TWD: 'TW', HKD: 'HK', SGD: 'SG', RUB: 'RU', BRL: 'BR', TRY: 'TR', UAH: 'UA',
        KZT: 'KZ', IDR: 'ID', PHP: 'PH', VND: 'VN', THB: 'TH', MYR: 'MY', MXN: 'MX',
        CAD: 'CA', AUD: 'AU', NZD: 'NZ', PLN: 'PL', ARS: 'AR', CHF: 'CH',
    };

    var REGION_INFO = {
        CN: { cur: 'CNY', zh: '中国', en: 'China', flag: '🇨🇳' },
        TW: { cur: 'TWD', zh: '台湾', en: 'Taiwan', flag: '🇹🇼' },
        HK: { cur: 'HKD', zh: '香港', en: 'Hong Kong', flag: '🇭🇰' },
        JP: { cur: 'JPY', zh: '日本', en: 'Japan', flag: '🇯🇵' },
        SG: { cur: 'SGD', zh: '新加坡', en: 'Singapore', flag: '🇸🇬' },
        US: { cur: 'USD', zh: '美国', en: 'United States', flag: '🇺🇸' },
        IN: { cur: 'INR', zh: '印度', en: 'India', flag: '🇮🇳' },
        ID: { cur: 'IDR', zh: '印尼', en: 'Indonesia', flag: '🇮🇩' },
        PH: { cur: 'PHP', zh: '菲律宾', en: 'Philippines', flag: '🇵🇭' },
        VN: { cur: 'VND', zh: '越南', en: 'Vietnam', flag: '🇻🇳' },
        TR: { cur: 'TRY', zh: '土耳其', en: 'Turkey', flag: '🇹🇷' },
        UA: { cur: 'UAH', zh: '乌克兰', en: 'Ukraine', flag: '🇺🇦' },
        KZ: { cur: 'KZT', zh: '哈萨克斯坦', en: 'Kazakhstan', flag: '🇰🇿' },
        RU: { cur: 'RUB', zh: '俄罗斯', en: 'Russia', flag: '🇷🇺' },
        BR: { cur: 'BRL', zh: '巴西', en: 'Brazil', flag: '🇧🇷' },
        AR: { cur: 'ARS', zh: '阿根廷', en: 'Argentina', flag: '🇦🇷' },
        TH: { cur: 'THB', zh: '泰国', en: 'Thailand', flag: '🇹🇭' },
        MY: { cur: 'MYR', zh: '马来西亚', en: 'Malaysia', flag: '🇲🇾' },
        MX: { cur: 'MXN', zh: '墨西哥', en: 'Mexico', flag: '🇲🇽' },
        CA: { cur: 'CAD', zh: '加拿大', en: 'Canada', flag: '🇨🇦' },
        AU: { cur: 'AUD', zh: '澳大利亚', en: 'Australia', flag: '🇦🇺' },
        NZ: { cur: 'NZD', zh: '新西兰', en: 'New Zealand', flag: '🇳🇿' },
        PL: { cur: 'PLN', zh: '波兰', en: 'Poland', flag: '🇵🇱' },
    };

    function symOf(code) { return CUR_SYMBOL[code] || (code ? code + ' ' : ''); }

    function isZeroDec(code) { return ZERO_DEC.indexOf(code) >= 0; }

    /** 币种码 → 区域码 */
    function curToCc(code) { return CUR_TO_CC[code] || ''; }

    /** 价格文本里的币种符号 → 币种码（¥ ���歧义，交给上层用地区消解） */
    function curOfText(text) {
        var s = String(text == null ? '' : text);
        for (var i = 0; i < CUR_BY_SYMBOL.length; i++) {
            if (s.indexOf(CUR_BY_SYMBOL[i][0]) >= 0) return CUR_BY_SYMBOL[i][1];
        }
        var m = s.match(/\b([A-Z]{3})\b/);
        if (m && CUR_SYMBOL[m[1]]) return m[1];
        return null;
    }

    /** 金额格式化：零小数位货币取整，其余两位 */
    function fmtMoney(v, code) {
        var n = Number(v);
        if (!isFinite(n)) return '—';
        return symOf(code) + n.toFixed(isZeroDec(code) ? 0 : 2);
    }

    /* -----------------------------------------------------------------
     * §3 折扣到期与倒计时
     * ----------------------------------------------------------------- */

    /**
     * 折扣到期时间（毫秒）。
     * 唯一可信字段是 active_discounts[].discount_end_date（Unix 秒）——
     * discount_expiration 实测恒为 null。
     */
    function discountEndOf(opt) {
        var ds = (opt && opt.active_discounts) || [];
        var end = 0;
        for (var i = 0; i < ds.length; i++) {
            var t = Number(ds[i] && ds[i].discount_end_date) || 0;
            if (t > end) end = t;
        }
        return end ? end * 1000 : 0;
    }

    /** 分档：0 充裕 / 1 一周内 / 2 三天内 / 3 24 小时内 / 4 已结束 */
    function severityOf(endTs, now) {
        if (!endTs) return 0;
        var left = endTs - (now || Date.now());
        if (left <= 0) return 4;
        var h = left / 3600000;
        if (h <= 24) return 3;
        if (h <= 72) return 2;
        if (h <= 168) return 1;
        return 0;
    }

    /** 倒计时拆解（文案在脚本侧拼，库里只给数） */
    function remainParts(endTs, now) {
        if (!endTs) return null;
        var left = endTs - (now || Date.now());
        if (left <= 0) return { expired: true, d: 0, h: 0, m: 0 };
        return {
            expired: false,
            d: Math.floor(left / 86400000),
            h: Math.floor((left % 86400000) / 3600000),
            m: Math.floor((left % 3600000) / 60000),
        };
    }

    /** 本地时间精确到分钟：YYYY-MM-DD HH:mm（无效时间戳返回空串，不伪造） */
    function formatLocalMinute(ts) {
        var n = Number(ts);
        if (!isFinite(n) || n <= 0) return '';
        var d = new Date(n);
        if (isNaN(d.getTime())) return '';
        function p2(v) { return (v < 10 ? '0' : '') + v; }
        return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) +
            ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
    }

    /**
     * 比价地区输入解析：兼容中文全角逗号「，」、顿号「、」、分号与空白；
     * 统一转大写、只收两位字母国家码、按首现顺序去重并限制最大条数。
     * 返回 { regions, invalid, truncated, totalValid }，让界面能如实告诉用户丢了什么。
     */
    function parseRegionInput(raw, maxCount) {
        var capN = Number(maxCount);
        var cap = isFinite(capN) && capN >= 1 ? Math.floor(capN) : 6;
        var tokens = String(raw == null ? '' : raw).split(/[,\uFF0C\u3001;；\s|/]+/);
        var seen = Object.create(null);
        var invalidSeen = Object.create(null);
        var valid = [], invalid = [];
        for (var i = 0; i < tokens.length; i++) {
            var tok = tokens[i].trim().toUpperCase();
            if (!tok) continue;
            if (!/^[A-Z]{2}$/.test(tok)) {
                if (!invalidSeen[tok]) { invalidSeen[tok] = 1; invalid.push(tok); }
                continue;
            }
            if (!seen[tok]) { seen[tok] = 1; valid.push(tok); }
        }
        return {
            regions: valid.slice(0, cap),
            invalid: invalid,
            truncated: Math.max(0, valid.length - cap),
            totalValid: valid.length,
        };
    }

    /** 批量输入框实时计数：有效行（非空行）与字符数（纯函数，只写 textContent 不碰输入框值） */
    function textStats(text) {
        var s = text == null ? '' : String(text);
        var arr = s.split(/\r?\n/), lines = 0;
        for (var i = 0; i < arr.length; i++) if (arr[i].trim()) lines++;
        return { lines: lines, chars: s.length };
    }

    /* -----------------------------------------------------------------
     * §4 暂存箱（对外契约，见 docs/CONTRACT.md）
     * ----------------------------------------------------------------- */

    var INTEROP_KINDS = ['app', 'bundle', 'package'];

    /**
     * SCE 口径的可接受性 —— 必须与 SGLV 的 sceAcceptable() 镜像。
     * 不满足的记录会被 SGLV 过滤掉；反过来 SCE 写出去的记录必须全部满足，
     * 否则 SGLV 那边会静默丢弃（这是「互通失败但没有报错」的头号来源）。
     */
    function shelfAcceptable(rec) {
        if (!rec || !rec.id) return false;
        if (rec.appid || rec.bundleid || rec.packageid) return true;
        return !!(Array.isArray(rec.appids) && rec.appids.length);
    }

    /** kind ↔ id 三件套互斥（C5） */
    function normalizeShelfRecord(rec) {
        var r = Object.assign({}, rec);
        var kind = r.kind;
        if (INTEROP_KINDS.indexOf(kind) < 0) {
            kind = r.bundleid ? 'bundle' : (r.packageid ? 'package' : 'app');
        }
        r.kind = kind;
        if (kind === 'bundle') { r.packageid = null; r.appid = null; }
        else if (kind === 'package') { r.bundleid = null; r.appid = null; }
        else { r.bundleid = null; r.packageid = null; }
        if (!Array.isArray(r.appids)) r.appids = r.appid ? [r.appid] : [];
        if (!r.names || typeof r.names !== 'object') r.names = {};
        if (!r.id) r.id = newShelfId(Date.now(), Math.random());
        if (!r.addedAt) r.addedAt = r.removedAt || Date.now();
        if (!r.removedAt) r.removedAt = r.addedAt;
        if (!r.endTs) r.endTs = 0;
        if (!r.endTsMap || typeof r.endTsMap !== 'object') r.endTsMap = {};
        if (!r.pct) r.pct = 0;
        if (!r.count) r.count = r.appids.length || 1;
        if (r.lastError === undefined) r.lastError = null;
        if (r.source === undefined) r.source = 'cart';
        if (r.origin === undefined) r.origin = 'sce';
        if (!Array.isArray(r.tags)) r.tags = [];
        if (r.note === undefined) r.note = '';
        if (r.url === undefined) r.url = '';
        if (r.currency === undefined) r.currency = '';
        if (r.price === undefined) r.price = 0;
        if (!r.displayName) r.displayName = r.targetName || '';
        return r;
    }

    /** 同目标判定（用于去重：同 kind + 同 id 视为同一条） */
    function sameTarget(a, b) {
        if (!a || !b) return false;
        if (a.kind && b.kind && a.kind !== b.kind) return false;
        if (a.bundleid && b.bundleid) return Number(a.bundleid) === Number(b.bundleid);
        if (a.packageid && b.packageid) return Number(a.packageid) === Number(b.packageid);
        if (a.appid && b.appid) return Number(a.appid) === Number(b.appid);
        return false;
    }

    function newShelfId(now, rnd) {
        var t = (now || Date.now()).toString(36);
        var r = String(rnd === undefined ? Math.random() : rnd).slice(2, 7);
        return 'sh_' + t + '_' + r;
    }

    /** 从桶里取出可接受的记录（SCE 口径） */
    function shelfItems(raw) {
        var items = (raw && Array.isArray(raw.items)) ? raw.items : [];
        return items.filter(shelfAcceptable);
    }

    /**
     * 合并写回（C6/C7/C8）：
     *   · 顶层键原样保留（days/tab 不能丢）
     *   · 只替换 items
     *   · 扩展字段只挂记录级
     */
    function mergeShelf(raw, items) {
        var payload = Object.assign({}, (raw && typeof raw === 'object') ? raw : {});
        payload.items = (items || []).slice();
        return payload;
    }

    /** 写入前按目标去重：新记录排在最前，同目标的旧记录被替换 */
    function dedupeShelf(items, incoming) {
        var kept = items.filter(function (it) { return !sameTarget(it, incoming); });
        kept.unshift(incoming);
        return kept;
    }

    /* -----------------------------------------------------------------
     * §4b 记录状态（CONTRACT C11：三方联动）
     * -----------------------------------------------------------------
     * state 是**记录级**扩展字段（C8 允许），只有两个合法值：
     *   'inCart'  已加购、此刻就在购物车里 → SCE 不显示「恢复」，避免重复加购
     *   'shelved' 已从购物车移出、暂存起来 → SCE 显示「恢复」
     *
     * 缺省 / 非法值一律按 'shelved'：SGLV 与 1.2.2 之前的 SCE 都不写这个字段，
     * 而它们写出的记录本来就是「从购物车移出」的，按 shelved 才不会误伤。
     * ----------------------------------------------------------------- */
    function shelfStateOf(rec) {
        return (rec && rec.state === 'inCart') ? 'inCart' : 'shelved';
    }

    function shelfIsInCart(rec) { return shelfStateOf(rec) === 'inCart'; }

    /* -----------------------------------------------------------------
     * §5 跨区比价
     * ----------------------------------------------------------------- */

    /**
     * 选出最便宜的一区。**不能直接比数字** —— USD 9.99 和 ARS 999 没有可比性，
     * 必须先折成同一个目标货币再比。perCur 是「1 该区货币 = ? 目标货币」的函数。
     */
    function cheapestRegion(regions, perCur, targetCur) {
        var best = null;
        (regions || []).forEach(function (x) {
            if (!x || x.amount == null) return;
            var per = perCur(x.currency, targetCur);
            if (!per || !isFinite(per) || per <= 0) return;
            var val = x.amount * per;
            if (best === null || val < best.val) best = { cc: x.cc, val: val, currency: x.currency };
        });
        return best;
    }

    /* -----------------------------------------------------------------
     * §6 部分结算暂存批次（hold）
     * -----------------------------------------------------------------
     * 「先存批次、再删行、最后放行结算」流水线里被移除商品的去向。
     * 批次必须写 GM 存储 —— checkout.steampowered.com 与 store 不同域，
     * localStorage 在两边不共享，GM 存储（脚本管理器按脚本维度存）才跨得过去。
     * 30 分钟 TTL：超时后横幅不再骚扰；v1.3.1 起过期批次由宿主迁进暂存箱（splitExpired + toShelfRecord），绝不静默丢。
     * ----------------------------------------------------------------- */

    var HOLD_TTL_MS = 30 * 60 * 1000;

    function holdItemKey(kind, itemId) { return kind + ':' + Number(itemId); }

    /** 归一化一条 hold 项：kind 只认 package/bundle/app，id 必须是正数；账本四件套随行落盘（可选） */
    function normalizeHoldItem(it) {
        if (!it) return null;
        var kind = it.kind === 'bundle' ? 'bundle' : (it.kind === 'app' ? 'app' : 'package');
        var id = Number(it.itemId != null ? it.itemId : (it.packageid != null ? it.packageid : (it.bundleid != null ? it.bundleid : it.appid)));
        if (!isFinite(id) || id <= 0) return null;
        var base = { key: holdItemKey(kind, id), kind: kind, itemId: id, name: String(it.name || '') };
        var led = ledgerFieldsOf(it);
        if (led.price != null) base.price = led.price;
        if (led.currency) base.currency = led.currency;
        if (led.pct != null) base.pct = led.pct;
        if (led.ts != null) base.ts = led.ts;
        return base;
    }

    /** 归一化一个批次：items 去重、补 id/createdAt；没有有效项 → null */
    function normalizeHoldBatch(raw, now) {
        if (!raw || !Array.isArray(raw.items)) return null;
        var items = [];
        var seen = {};
        raw.items.forEach(function (it) {
            var n = normalizeHoldItem(it);
            if (n && !seen[n.key]) { seen[n.key] = 1; items.push(n); }
        });
        if (!items.length) return null;
        var createdAt = Number(raw.createdAt) || (now || Date.now());
        return {
            id: String(raw.id || ('hb_' + createdAt.toString(36) + '_' + String(Math.random()).slice(2, 7))),
            createdAt: createdAt,
            country: String(raw.country || '').toUpperCase(),
            token: String(raw.token || ''),
            items: items,
        };
    }

    /** 批次过期：没有 createdAt 或超过 TTL 都算过期 */
    function holdExpired(batch, now) {
        var c = Number(batch && batch.createdAt) || 0;
        return !c || ((now || Date.now()) - c) > HOLD_TTL_MS;
    }

    /** 读批次：逐个归一化，丢掉过期/空批次 */
    function validHoldBatches(batches, now) {
        var out = [];
        (Array.isArray(batches) ? batches : []).forEach(function (b) {
            var n = normalizeHoldBatch(b, now);
            if (n && !holdExpired(n, now)) out.push(n);
        });
        return out;
    }

    /** 跨批次取全部项（按 key 去重，先出现的优先；原始项会先归一化） */
    function holdItemsFrom(batches) {
        var out = [];
        var seen = {};
        (batches || []).forEach(function (b) {
            (b && b.items || []).forEach(function (it) {
                if (!it) return;
                var n = it.key ? it : normalizeHoldItem(it);
                if (n && n.key && !seen[n.key]) { seen[n.key] = 1; out.push(n); }
            });
        });
        return out;
    }

    /**
     * 恢复缺口：批次里有、但当前购物车没有的项。
     * presentKeys 是当前购物车每行所有可能身份（package/bundle/app）的 key 集合。
     */
    function holdDiffNeed(batches, presentKeys) {
        var have = {};
        (presentKeys || []).forEach(function (k) { if (k) have[k] = 1; });
        return holdItemsFrom(batches).filter(function (it) { return !have[it.key]; });
    }

    /** v1.8.1：批次分「未过期 / 已过期」两摞（先归一化再分）。
     *  过期批次绝不能静默丢 —— 宿主必须把 expired 迁进暂存箱（永久账本）。 */
    function holdSplitExpired(batches, now) {
        var fresh = [], expired = [];
        (Array.isArray(batches) ? batches : []).forEach(function (b) {
            var n = normalizeHoldBatch(b, now);
            if (!n) return;
            // 过期判定用**原始** createdAt：normalize 会补 now，
            // 先补再判会把无时间戳的旧批次永远当新鲜 → 迁不进暂存箱。
            (holdExpired(b, now) ? expired : fresh).push(n);
        });
        return { fresh: fresh, expired: expired };
    }

    /** v1.8.1：hold 项 → 暂存箱记录（C5 三件套互斥，必过 shelfAcceptable；state 恒 shelved）。
     *  账本四件套随行携带；ts 缺失时 removedAt 用 now，不伪造 0。 */
    function holdToShelfRecord(item, now) {
        var n = normalizeHoldItem(item);
        if (!n) return null;
        var ts = n.ts || (now || Date.now());
        var name = n.name || (n.kind + ':' + n.itemId);
        return normalizeShelfRecord({
            kind: n.kind,
            appid: n.kind === 'app' ? n.itemId : null,
            packageid: n.kind === 'package' ? n.itemId : null,
            bundleid: n.kind === 'bundle' ? n.itemId : null,
            appids: n.kind === 'app' ? [n.itemId] : [],
            displayName: name,
            targetName: name,
            targetHow: 'partial-checkout',
            state: 'shelved',
            source: 'cart',
            origin: 'sce',
            price: n.price != null ? n.price : 0,
            currency: n.currency || '',
            pct: n.pct || 0,
            addedAt: ts,
            removedAt: ts,
        });
    }

    /* -----------------------------------------------------------------
     * §7 结算勾选状态（selection）
     * -----------------------------------------------------------------
     * map 语义：key → 0/1；**缺失 = 勾选**（默认全选，存量兼容新行）。
     * key 是稳定行身份（lineItemId 优先），React 重绘/换序不影响。
     * ----------------------------------------------------------------- */

    function selIsSelected(map, key) {
        var v = map ? map[key] : undefined;
        return v === undefined || v === null ? true : !!v;
    }

    function selApplyToggle(map, key, checked) {
        var out = Object.assign({}, map || {});
        out[key] = checked ? 1 : 0;
        return out;
    }

    function selApplyBulk(map, keys, checked) {
        var out = Object.assign({}, map || {});
        (keys || []).forEach(function (k) { out[k] = checked ? 1 : 0; });
        return out;
    }

    function selSelectedKeys(map, keys) {
        return (keys || []).filter(function (k) { return selIsSelected(map, k); });
    }

    function selAllSelected(map, keys) {
        return selSelectedKeys(map, keys).length === (keys || []).length;
    }

    /** 清掉已经不在购物车里的 key，防止 map 无限膨胀 */
    function selPrune(map, keys) {
        var keep = {};
        (keys || []).forEach(function (k) { if (k) keep[k] = 1; });
        var out = {};
        Object.keys(map || {}).forEach(function (k) { if (keep[k]) out[k] = map[k]; });
        return out;
    }

    /* -----------------------------------------------------------------
     * §7b 钱味场景（playbook：docs/hot-formula-playbook.md）
     * -----------------------------------------------------------------
     * A 到手价锚定 / B 批量杠杆 / C 风险护栏 / D 复盘账本。
     * 全部纯函数：折算失败、缺数据的项**静默剔除**，绝不猜、绝不显示假数字。
     * ----------------------------------------------------------------- */

    /** 史低差价档位：at=已史低（容差 0.1%）；wait=比史低贵 >30%（建议等一等）；否则 near */
    function lowTierOf(ownVal, lowVal) {
        if (ownVal == null || lowVal == null) return { tier: 'none', gap: null };
        var own = Number(ownVal), low = Number(lowVal);
        if (!isFinite(own) || !isFinite(low) || low <= 0) return { tier: 'none', gap: null };
        var gap = (own - low) / low;
        if (gap <= 0.001) return { tier: 'at', gap: 0 };
        if (gap > 0.3) return { tier: 'wait', gap: gap };
        return { tier: 'near', gap: gap };
    }

    /**
     * 购物车 vs 全史低汇总（场景 A：合计净成本卡的数据源）。
     * items: [{key, own, cur, low: {price, currency} | null}]；fx(from, target) → {per} 或 null。
     * 折算失败 / 缺史低的项不计入；keys = 建议「等一等」的项（gap > 30%）。 */
    function lowSummary(items, fx, target) {
        var out = { n: 0, atLow: 0, wait: 0, near: 0, extraVal: 0, lowVal: 0, ownVal: 0, keys: [] };
        (items || []).forEach(function (it) {
            if (!it || !it.low || !it.low.price) return;
            var fOwn = fx ? fx(it.cur, target) : null;
            var fLow = fx ? fx(it.low.currency, target) : null;
            if (!fOwn || !fLow || !fOwn.per || !fLow.per) return;
            var own = it.own * fOwn.per, low = it.low.price * fLow.per;
            if (!isFinite(own) || !isFinite(low) || low <= 0 || own == null) return;
            out.n++;
            out.ownVal += own;
            out.lowVal += low;
            var tier = lowTierOf(own, low);
            if (tier.tier === 'at') out.atLow++;
            else if (tier.tier === 'wait') { out.wait++; if (it.key) out.keys.push(it.key); }
            else out.near++;
            if (own > low) out.extraVal += own - low;
        });
        return out;
    }

    /**
     * 按折扣阈值批量勾选（场景 B）。
     * entries: [{key, pct}]（pct=折扣百分数，80 = -80%）；pct ≥ minPct → 选中，其余（含无折扣）→ 取消。
     * 返回新 map，不改入参；entries 为空或阈值非法时原样返回。 */
    function selByPct(map, entries, minPct) {
        var out = Object.assign({}, map || {});
        if (!Array.isArray(entries) || !entries.length) return out;
        var th = Number(minPct);
        if (!isFinite(th)) return out;
        entries.forEach(function (e) {
            if (!e || !e.key) return;
            out[e.key] = (Number(e.pct) >= th) ? 1 : 0;
        });
        return out;
    }

    /**
     * hold 项账本字段（场景 D：与 SME 游戏投入 / 消费分析的逐笔口径对齐）。
     * 金额/币种/折扣/时间戳四件套；缺失按 null 存 —— 消费分析把 null 当「无金额」，
     * 绝不落 0（unknown ≠ 0 纪律）。 */
    function ledgerFieldsOf(it) {
        if (!it) return { price: null, currency: null, pct: null, ts: null };
        var price = Number(it.price);
        var pct = Number(it.pct);
        var ts = Number(it.ts != null ? it.ts : it.addedAt);
        return {
            price: isFinite(price) && price > 0 ? price : null,
            currency: it.currency ? String(it.currency).toUpperCase() : null,
            pct: isFinite(pct) && pct > 0 ? pct : null,
            ts: isFinite(ts) && ts > 0 ? ts : null,
        };
    }

    /* -----------------------------------------------------------------
     * §8 access_token 抓取（结算恢复用）
     * -----------------------------------------------------------------
     * 页面自己调 api.steampowered.com 时会把 JWT 摆在 query 里，
     * resource timing 在隔离世界同样可见 —— 从 URL 里抠出来即可。
     */

    /** urls 里找「apiHost 域名下且带 access_token=」的第一条，返回 token 或 '' */
    function tokenFromResourceUrls(urls, apiHost) {
        var host = String(apiHost || '');
        var list = Array.isArray(urls) ? urls : [];
        for (var i = 0; i < list.length; i++) {
            var u = String(list[i] || '');
            if (host && u.indexOf(host + '/') < 0) continue;
            if (u.indexOf('access_token=') < 0) continue;
            try {
                var t = new URL(u).searchParams.get('access_token');
                if (t) return t;
            } catch (e) { /* URL 解析失败退回正则 */ }
            var m = u.match(/[?&]access_token=([^&]+)/);
            if (m) return decodeURIComponent(m[1]);
        }
        return '';
    }

    /* -----------------------------------------------------------------
     * §9 账号国家检测（结算恢复的 user_country 口径）
     * ----------------------------------------------------------------- */

    /** documentElement 的 data-config JSON 里的 COUNTRY（如 "CN"） */
    function countryFromDataConfig(text) {
        try {
            var cfg = JSON.parse(String(text == null || text === '' ? '{}' : text));
            return cfg && cfg.COUNTRY ? String(cfg.COUNTRY).toUpperCase() : '';
        } catch (e) { return ''; }
    }

    /** cookie 里的 steamCountry=XX */
    function countryFromCookie(cookieText) {
        var m = String(cookieText == null ? '' : cookieText).match(/steamCountry=([A-Za-z]{2})/);
        return m ? m[1].toUpperCase() : '';
    }

    /* -----------------------------------------------------------------
     * §10 批量管理（v1.7.0）—— protobuf / 粘贴解析 / 导出 / 送礼载荷
     * -----------------------------------------------------------------
     * 参考实现：Steam快速添加购物车+ (Chr_ / 赫本+workbuddy, AGPL-3.0,
     * scriptcat 9645)。这里按其**协议事实**独立重写，不复制其代码：
     * 2026-12 Steam 移除 webapi_token 后，AccountCart 走 um 网关 ——
     *   查询 GetCart    GET  ?input_protobuf_encoded=base64(req)
     *   变更 ModifyLineItem / DeleteCart  POST application/octet-stream
     * protobuf 只用到 varint(0) 与 length-delimited(2) 两种 wire type。
     * 本层纯函数：不碰 DOM、不发请求，Node 测试可直接 require。
     * ----------------------------------------------------------------- */

    var PB_TE = (typeof TextEncoder !== 'undefined') ? new TextEncoder() : null;
    var STEAM_ID64_BASE = BigInt('0x110000100000000');

    function pbVarint(value) {
        var v = (typeof value === 'bigint') ? value : BigInt(Math.trunc(Number(value)));
        if (v < 0n) v = BigInt.asUintN(64, v);
        var out = [];
        do {
            var b = Number(v & 0x7fn);
            v >>= 7n;
            if (v > 0n) b |= 0x80;
            out.push(b);
        } while (v > 0n);
        return out;
    }

    function pbKey(field, wire) { return pbVarint(BigInt(field) * 8n + BigInt(wire)); }
    function pbUInt(field, v) { return pbKey(field, 0).concat(pbVarint(v)); }
    function pbBool(field, v) { return pbUInt(field, v ? 1 : 0); }

    function pbString(field, str) {
        var s = String(str == null ? '' : str);
        var bytes = [];
        if (PB_TE) {
            bytes = Array.prototype.slice.call(PB_TE.encode(s));
        } else {
            // 极老环境兜底：手写 UTF-8（覆盖基本多文种平面，够中文/Steam 文本用）
            for (var i = 0; i < s.length; i++) {
                var c = s.charCodeAt(i);
                if (c < 0x80) bytes.push(c);
                else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
                else bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
            }
        }
        return pbKey(field, 2).concat(pbVarint(bytes.length), bytes);
    }

    function pbMsg(field, bytes) {
        var b = Array.prototype.slice.call(bytes || []);
        return pbKey(field, 2).concat(pbVarint(b.length), b);
    }

    /** fixed64（wire 1，小端 8 字节）—— FamilyGroups 的 family_groupid 用这个 */
    function pbFixed64(field, value) {
        var v = BigInt(value);
        var out = pbKey(field, 1);
        for (var i = 0; i < 8; i++) { out.push(Number(v & 0xffn)); v >>= 8n; }
        return out;
    }

    /** length-delimited 字节 → UTF-8 字符串；解不出返回 ''（不抛）。
     *  普通数组也要认：pbDecode 对数组入参产出 arr.slice（仍是普通数组），
     *  TextDecoder 只收 BufferSource，不包 Uint8Array 会静默解成 ''。 */
    function pbStr(bytes) {
        if (!bytes || typeof bytes.length !== 'number') return '';
        try {
            var u8 = (bytes instanceof Uint8Array) ? bytes : Uint8Array.from(bytes);
            return new TextDecoder().decode(u8);
        } catch (e) { return ''; }
    }

    function pbBase64(bytes) {
        var s = '';
        for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] & 0xff);
        if (typeof btoa === 'function') return btoa(s);
        if (typeof Buffer !== 'undefined') return Buffer.from(s, 'binary').toString('base64');
        return '';
    }

    /** 解 protobuf → [{field, value}]；value 为 BigInt(wire0) 或 Uint8Array/数组(wire2) */
    function pbDecode(buf) {
        var out = [];
        var arr = (buf && typeof buf.length === 'number') ? buf : [];
        var i = 0;
        function varint() {
            var r = 0n, shift = 0n;
            for (;;) {
                var b = arr[i++];
                if (b === undefined) throw new Error('truncated protobuf');
                r |= BigInt(b & 0x7f) << shift;
                if (!(b & 0x80)) break;
                shift += 7n;
            }
            return r;
        }
        while (i < arr.length) {
            var key = varint();
            var field = Number(key >> 3n);
            var wire = Number(key & 7n);
            if (wire === 0) out.push({ field: field, value: varint() });
            else if (wire === 2) {
                var len = Number(varint());
                if (len < 0 || i + len > arr.length) throw new Error('bad length');
                out.push({ field: field, value: arr.subarray ? arr.subarray(i, i + len) : arr.slice(i, i + len) });
                i += len;
            } else if (wire === 5) i += 4;
            else if (wire === 1) {
                // fixed64：小端读成 BigInt（steamid / family_groupid 超过 2^53，不能折 Number）
                if (i + 8 > arr.length) throw new Error('truncated protobuf');
                var r64 = 0n;
                for (var j = 0; j < 8; j++) r64 |= BigInt(arr[i++]) << BigInt(8 * j);
                out.push({ field: field, value: r64 });
            }
            else break;
        }
        return out;
    }

    function pbGet(fields, n) {
        for (var i = 0; i < fields.length; i++) if (fields[i].field === n) return fields[i];
        return null;
    }
    function pbAll(fields, n) {
        return fields.filter(function (f) { return f.field === n; });
    }
    function pbNum(fields, n) {
        var f = pbGet(fields, n);
        return f ? Number(f.value) : 0;
    }
    function pbBig(fields, n) {
        var f = pbGet(fields, n);
        return f ? String(f.value) : '';
    }

    /**
     * GetCart 响应 → 行数组。无购买项的行静默剔除；金额缺失留 null（unknown≠0）。
     * 字段口径：cart=1 / line_item=1 / id=1 / packageid=3 / bundleid=4 /
     *           price=11{1:cents} / gift=12{1:accountid_giftee} / flags=13{1:gift,2:private}
     */
    function parseCartProto(buf) {
        var cartField = pbGet(pbDecode(buf), 1);
        if (!cartField) return [];
        var out = [];
        var lines = pbAll(pbDecode(cartField.value), 1);
        for (var i = 0; i < lines.length; i++) {
            var f = pbDecode(lines[i].value);
            var priceF = pbGet(f, 11);
            var giftF = pbGet(f, 12);
            var flagsF = pbGet(f, 13);
            var price = priceF ? pbDecode(priceF.value) : [];
            var gift = giftF ? pbDecode(giftF.value) : [];
            var flags = flagsF ? pbDecode(flagsF.value) : [];
            var packageid = pbNum(f, 3) || null;
            var bundleid = pbNum(f, 4) || null;
            if (!packageid && !bundleid) continue;
            out.push({
                id: pbBig(f, 1),
                packageid: packageid,
                bundleid: bundleid,
                amount: priceF ? pbNum(price, 1) : null,
                isGift: pbNum(flags, 1) === 1,
                isPrivate: pbNum(flags, 2) === 1,
                giftee: String(pbNum(gift, 1) || ''),
            });
        }
        return out;
    }

    /**
     * 粘贴文本 → { apps, subs, bundles, bad }。
     * 认四种输入：商店/SteamDB 链接里的 /app|sub|bundle/<id>、a|s|b/<id>、纯数字（=appid）、
     * 以及本脚本导出的 `sub/123 #name 💳 ¥1.23 🔖 50%`（# 后是注释，忽略）。
     * 分隔线（====）与空行跳过；认不出的行进 bad，绝不静默丢弃用户的输入。
     */
    function parseCartIdInput(text) {
        var out = { apps: [], subs: [], bundles: [], bad: [] };
        var seen = { app: {}, sub: {}, bundle: {} };
        var lines = String(text == null ? '' : text).split(/\r?\n/);
        var fullRe = /\b(app|a|bundle|b|sub|s)\/(\d+)\b/i;
        var bareRe = /^(\d+)$/;
        lines.forEach(function (raw) {
            var line = String(raw || '').trim();
            if (!line || /^=+/.test(line)) return;
            var body = line.split('#')[0].trim();
            if (!body) return;
            var m = body.match(fullRe);
            var kind = '', id = 0;
            if (m) {
                var p = m[1].toLowerCase();
                kind = p === 'a' || p === 'app' ? 'app' : (p === 'b' || p === 'bundle' ? 'bundle' : 'sub');
                id = Number(m[2]);
            } else {
                var b = body.match(bareRe);
                if (b) { kind = 'app'; id = Number(b[1]); }
            }
            if (!kind || !id || !isFinite(id)) { out.bad.push(line); return; }
            var bucket = kind === 'app' ? out.apps : (kind === 'sub' ? out.subs : out.bundles);
            if (!seen[kind][id]) { seen[kind][id] = 1; bucket.push(id); }
        });
        return out;
    }

    /**
     * app → 当前可加购的购买项（v1.8.3 单源口径）。
     * GetItems 的 best_purchase_option 可能是 package，也可能是 bundle
     * （真机事故：Horizon Zero Dawn 在印度区只返 bundleid=45755，无 packageid，
     * 三条恢复路径只认 packageid → 静默判失败，批次永远恢复不回来）。
     * 优先 package（单品口径不变），其次 bundle；两者皆无 → null。
     */
    function appPurchaseOf(info) {
        if (!info) return null;
        var pkg = Number(info.packageid);
        if (isFinite(pkg) && pkg > 0) return { kind: 'package', id: pkg };
        var bnd = Number(info.bundleid);
        if (isFinite(bnd) && bnd > 0) return { kind: 'bundle', id: bnd };
        return null;
    }

    /** 一条导出行：key #name 💳 price [🔖 discount]。name/price 缺失时用占位，不伪造 0。 */
    function cartExportLine(item) {
        if (!item || !item.key) return '';
        var name = item.name ? String(item.name).replace(/[\r\n#]/g, ' ') : '_';
        var price = item.price ? String(item.price) : '';
        var line = item.key + ' #' + name + (price ? ' 💳 ' + price : '');
        var d = Number(item.discount);
        if (isFinite(d) && d > 0) line += ' 🔖 ' + d + '%';
        return line;
    }

    /** 把导出行数组拼成文本（仅折扣筛选在宿主层做，这里只保证格式与顺序） */
    function cartExportText(lines) {
        return (lines || []).filter(Boolean).join('\n');
    }

    /** 导入回读校验：targets=[[kind,id],...]，keys 支持 Set/数组，返回 {ok, failed} */
    function verifyCartImport(targets, keys) {
        var has = keys && typeof keys.has === 'function'
            ? function (k) { return keys.has(k); }
            : function (k) { return (keys || []).indexOf(k) >= 0; };
        var ok = [], failed = [];
        (targets || []).forEach(function (pair) {
            if (!Array.isArray(pair) || pair.length < 2) return;
            var key = String(pair[0]) + '/' + Number(pair[1]);
            (has(key) ? ok : failed).push(key);
        });
        return { ok: ok, failed: failed };
    }

    /** SteamID64 / 好友码 → accountid（uint64 字符串）；非法返回 '' */
    function accountIdFromInput(value) {
        var s = String(value == null ? '' : value).trim();
        if (!/^\d+$/.test(s)) return '';
        try {
            var n = BigInt(s);
            if (n <= 0n) return '';
            if (n > STEAM_ID64_BASE) n -= STEAM_ID64_BASE;
            return n.toString();
        } catch (e) { return ''; }
    }

    /** CAccountCart_ModifyLineItem_Request：1 id / 2 country / 10 gift_info / 11 flags */
    function buildModifyLineItem(id, country, giftInfo, isGift, isPrivate) {
        var out = pbUInt(1, BigInt(String(id || '0')));
        if (country) out = out.concat(pbString(2, country));
        if (isGift && giftInfo) {
            var gm = [];
            var msg = giftInfo.gift_message || {};
            ['gifteename', 'message', 'sentiment', 'signature'].forEach(function (k, idx) {
                gm = gm.concat(pbString(idx + 1, msg[k]));
            });
            var gi = pbUInt(1, BigInt(String(giftInfo.accountid_giftee || '0')))
                .concat(pbMsg(2, gm))
                .concat(pbUInt(3, 0));
            out = out.concat(pbMsg(10, gi));
        } else {
            out = out.concat(pbMsg(10, [])); // 显式置空，清掉原来的收礼人
        }
        out = out.concat(pbMsg(11, pbBool(1, !!isGift).concat(pbBool(2, !!isPrivate))));
        return out;
    }

    /** CAccountCart_RemoveItemFromCart_Request：1 line_item_id(uint64) / 2 user_country */
    function buildRemoveItem(lineItemId, country) {
        var out = pbUInt(1, BigInt(String(lineItemId || '0')));
        if (country) out = out.concat(pbString(2, country));
        return out;
    }

    /** CAccountCart_AddItemsToCart_Request：1 user_country / 2 repeated {1 packageid, 2 bundleid} */
    function buildAddItems(country, items) {
        var out = country ? pbString(1, country) : [];
        (items || []).forEach(function (it) {
            if (!it || !(Number(it.id) > 0)) return;
            var msg = it.kind === 'bundle' ? pbUInt(2, Number(it.id)) : pbUInt(1, Number(it.id));
            out = out.concat(pbMsg(2, msg));
        });
        return out;
    }

    /* -----------------------------------------------------------------
     * §11 智能导入（v1.8.0）—— 拥有态 / dry-run / 名称解析 / 预算 / 省钱卡 / 零Key史低
     * -----------------------------------------------------------------
     * 协议口径对齐 steam-family-analysis（/um/FamilyGroups，2026-12 实测）：
     *   GetFamilyGroupForUser  请求 varint(1,steamid64)+varint(2,1)；
     *                          响应 fixed64(1,gid) / varint(2,1=无家庭) / msg(8){string(1,name)}
     *   GetSharedLibraryApps   请求 fixed64(1,gid)+varint(2,1=include_own)；
     *                          响应 repeated msg(1){varint(1,appid) / string(6,name) / varint(10,exclude_reason)}
     * 拥有态数据源 dynamicstore/userdata：rgOwnedApps / rgWishlist / rgAccountID。
     * ----------------------------------------------------------------- */

    /** userdata 响应 → {apps, wishlist, accountid}；去重、只收正整数，accountid 非纯数字留 '' */
    function ownUserData(json) {
        var j = json || {};
        var uniq = function (arr) {
            var out = [], seen = {};
            (Array.isArray(arr) ? arr : []).forEach(function (v) {
                var n = Number(v);
                if (isFinite(n) && n > 0 && !seen[n]) { seen[n] = 1; out.push(n); }
            });
            return out;
        };
        var aid = String(j.rgAccountID == null ? '' : j.rgAccountID);
        return { apps: uniq(j.rgOwnedApps), wishlist: uniq(j.rgWishlist), accountid: /^\d+$/.test(aid) ? aid : '' };
    }

    /** accountid → SteamID64 字符串；非法返回 '' */
    function ownSteamId64(accountid) {
        var s = String(accountid == null ? '' : accountid).trim();
        if (!/^\d+$/.test(s) || s === '0') return '';
        try { return (STEAM_ID64_BASE + BigInt(s)).toString(); } catch (e) { return ''; }
    }

    /** 个人资料链接 → SteamID64。新 React 购物车页的 userdata 不带 rgAccountID、
     *  页面也没有 g_AccountID 全局，只有头部 /profiles/ 链接能拿到身份（2026-12-19 实测）。 */
    function ownSid64FromUrl(url) {
        var m = String(url == null ? '' : url).match(/\/profiles\/(7656\d{13})/);
        return m ? m[1] : '';
    }

    /** 拥有态判定：本人 > 家庭 > 可购。owned/family 支持 Set/数组；null = 未知（不猜，归 buy） */
    function ownClassify(appid, owned, family) {
        var has = function (col, id) {
            if (!col) return false;
            if (typeof col.has === 'function') return col.has(id);
            return col.indexOf(id) >= 0;
        };
        var n = Number(appid);
        if (has(owned, n)) return 'owned';
        if (has(family, n)) return 'family';
        return 'buy';
    }

    function famGroupReq(sid64) {
        return pbUInt(1, BigInt(String(sid64 || '0'))).concat(pbUInt(2, 1));
    }

    /** GetFamilyGroupForUser 响应 → {gid, name, noFamily}；无家庭/空响应都归 noFamily */
    function famGroupFromProto(buf) {
        var f = pbDecode(buf);
        var gid = pbBig(f, 1);
        var noFamily = pbNum(f, 2) === 1 || !gid || gid === '0';
        var name = '';
        var g = pbGet(f, 8);
        if (g) {
            var nf = pbGet(pbDecode(g.value), 1);
            if (nf) name = pbStr(nf.value);
        }
        return { gid: noFamily ? '' : gid, name: name, noFamily: noFamily };
    }

    function famSharedReq(gid) {
        return pbFixed64(1, BigInt(String(gid || '0'))).concat(pbUInt(2, 1));
    }

    /** GetSharedLibraryApps 响应 → [{appid, name}]；exclude_reason 非 0 的剔除（不可共享的不算家庭已有） */
    function famSharedFromProto(buf) {
        var out = [];
        var apps = pbAll(pbDecode(buf), 1);
        for (var i = 0; i < apps.length; i++) {
            var m = pbDecode(apps[i].value);
            var appid = pbNum(m, 1);
            if (!appid || pbNum(m, 10) !== 0) continue;
            var nf = pbGet(m, 6);
            out.push({ appid: appid, name: nf ? pbStr(nf.value) : '' });
        }
        return out;
    }

    /** 名称归一化：小写、去 ™®©、非字母数字（含 CJK）折成空格 */
    function normName(s) {
        return String(s == null ? '' : s).toLowerCase()
            .replace(/[™®©]/g, '')
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .trim();
    }

    /**
     * 游戏名清单 → {names, bad}。ID/链接行跳过（交给 parseIdInput）；
     * 剔排名前置（1. / 29、/ r15 / 第3名）；# 后是注释；按归一化名去重。
     */
    function parseNameInput(text) {
        var out = { names: [], bad: [] };
        var seen = {};
        var idRe = /\b(app|a|bundle|b|sub|s)\/(\d+)\b/i;
        String(text == null ? '' : text).split(/\r?\n/).forEach(function (raw) {
            var line = String(raw || '').trim();
            if (!line || /^=+/.test(line)) return;
            var body = line.split('#')[0].trim();
            if (!body) return;
            if (idRe.test(body) || /^\d+$/.test(body)) return;
            body = body.replace(/^(?:第?\d{1,3}[.、．)）名]|r\d{1,3})\s*/i, '').trim();
            var k = normName(body);
            if (!k) { out.bad.push(line); return; }
            if (!seen[k]) { seen[k] = 1; out.names.push(body); }
        });
        return out;
    }

    /**
     * storesearch 结果里挑一个：全等 → exact；前缀包含且唯一 → high；
     * 其余取第一条但标 low（宿主默认不勾，交给人工确认 —— 绝不静默瞎配）。
     */
    function pickSearchResult(term, items) {
        var list = (Array.isArray(items) ? items : []).filter(function (x) { return x && x.id; });
        if (!list.length) return null;
        var t = normName(term);
        var exact = list.filter(function (x) { return normName(x.name) === t; });
        if (exact.length) return { id: Number(exact[0].id), name: String(exact[0].name || ''), confidence: 'exact' };
        var near = list.filter(function (x) {
            var n = normName(x.name);
            return n && t && (n.indexOf(t) === 0 || t.indexOf(n) === 0);
        });
        if (near.length === 1) return { id: Number(near[0].id), name: String(near[0].name || ''), confidence: 'high' };
        return { id: Number(list[0].id), name: String(list[0].name || ''), confidence: 'low' };
    }

    /** 版本后缀词（长词在前）：同一作的重制/决定/完整版不算「新游戏」 */
    var EDITION_WORDS = [
        'game of the year edition', 'anniversary edition', 'definitive edition', 'complete edition',
        'enhanced edition', 'directors cut', 'ultimate edition', 'deluxe edition', 'game of the year',
        'remastered', 'remaster', 'definitive', 'complete', 'enhanced', 'goty', 'ultimate', 'deluxe',
        '重制版', '重置版', '完整版', '终极版', '决定版', '豪华版', '年度版', '增强版',
    ];

    /** 去掉尾部版本后缀的基名（归一化后）；循环剔到不再变化 */
    function editionBase(name) {
        var s = normName(name);
        var changed = true;
        while (changed) {
            changed = false;
            for (var i = 0; i < EDITION_WORDS.length; i++) {
                var w = EDITION_WORDS[i];
                if (s.length > w.length && s.slice(-w.length) === w) {
                    s = s.slice(0, -w.length).trim();
                    changed = true;
                    break;
                }
            }
        }
        return s;
    }

    /** 家庭库版本索引：base → 原始名（Object.create(null) 防 constructor 之类原型键假命中） */
    function editionIndex(familyEntries) {
        var map = Object.create(null);
        (familyEntries || []).forEach(function (f) {
            if (!f || !f.name) return;
            var b = editionBase(f.name);
            if (b && !map[b]) map[b] = String(f.name);
        });
        return map;
    }

    /** 家庭库里有同基名的另一版本 → 返回那个版本名（提示「家庭已有重制版」），否则 null */
    function editionHint(name, index) {
        var b = editionBase(name);
        if (!b || !index) return null;
        var hit = index[b];
        if (!hit || normName(hit) === normName(name)) return null;
        return hit;
    }

    /**
     * dry-run 行模型。默认勾选规则（风险护栏）：
     *   可购 + 有购买项 + 非无折扣 + 非低置信匹配 → 勾；
     *   本人已有 / 家庭已有 / 无购买项 / 无折扣 / 低置信 → 不勾（用户可手动改勾，送礼场景）。
     * amount 缺失留 null（unknown ≠ 0）；无折扣判定只在金额已知且 >0 时做。
     */
    function dryRow(input) {
        var it = input || {};
        var appid = Number(it.appid) || 0;
        var kind = it.kind === 'bundle' ? 'bundle' : (it.kind === 'sub' ? 'sub' : '');
        var id = Number(it.id) || 0;
        var hasOption = !!(kind && id);
        var amount = (it.amount == null || !isFinite(Number(it.amount))) ? null : Number(it.amount);
        var pct = Number(it.pct) || 0;
        var status = it.owned ? 'owned' : (it.family ? 'family' : 'buy');
        var flags = [];
        if (!hasOption) flags.push('no-option');
        if (hasOption && !(pct > 0) && amount != null && amount > 0) flags.push('no-discount');
        if (it.familyEdition) flags.push('family-edition');
        if (it.resolved === 'low') flags.push('low-confidence');
        var checked = status === 'buy' && hasOption
            && flags.indexOf('no-discount') < 0 && flags.indexOf('low-confidence') < 0;
        return {
            key: hasOption ? kind + '/' + id : 'app/' + appid,
            appid: appid, name: String(it.name || ''), kind: kind, id: id,
            priceText: String(it.priceText || ''), amount: amount, pct: pct,
            status: status, flags: flags, checked: checked,
            familyEdition: it.familyEdition ? String(it.familyEdition) : '',
            term: it.term ? String(it.term) : '',
        };
    }

    /** 预览汇总：金额未知的勾选项不计入合计（只计数），绝不拿 0 充数 */
    function drySummary(rows) {
        var out = { n: 0, buy: 0, owned: 0, family: 0, checked: 0, checkedAmount: 0, amountMissing: 0, noDiscount: 0 };
        (rows || []).forEach(function (r) {
            if (!r) return;
            out.n++;
            if (r.status === 'owned') out.owned++;
            else if (r.status === 'family') out.family++;
            else out.buy++;
            if (r.flags && r.flags.indexOf('no-discount') >= 0) out.noDiscount++;
            if (r.checked) {
                out.checked++;
                if (r.amount == null) out.amountMissing++;
                else out.checkedAmount += r.amount;
            }
        });
        return out;
    }

    /** 单项勾选切换（返回新数组，不改入参 —— 幂等渲染依赖不可变） */
    function dryToggle(rows, key, checked) {
        return (rows || []).map(function (r) {
            return (r && r.key === key) ? Object.assign({}, r, { checked: !!checked }) : r;
        });
    }

    /** 批量勾选：all=全部可购 / sale=只选有折扣的可购 / none=全不勾；已有/无购买项永远不勾 */
    function dryBulk(rows, mode) {
        return (rows || []).map(function (r) {
            if (!r) return r;
            var can = r.status === 'buy' && r.flags.indexOf('no-option') < 0;
            var c = mode === 'all' ? can : (mode === 'sale' ? (can && r.pct > 0) : false);
            return Object.assign({}, r, { checked: c });
        });
    }

    /** 预算护栏：余额未知 → over/left 都 null（绝不拿 0 当余额吓唬人；
     *  Number(null)=0，必须先显式拦 null/空串再折数字） */
    function budgetCheck(total, balance) {
        if (total == null || balance == null || total === '' || balance === '') return { over: null, left: null };
        var t = Number(total), b = Number(balance);
        if (!isFinite(t) || !isFinite(b) || b < 0) return { over: null, left: null };
        return { over: t > b, left: b - t };
    }

    /** 钱包几何兜底：新 React 页 class 混淆，[class*=wallet] 匹配不到。
     *  候选 {text, top, right} 只认头部区域（top<150px，否则购物车商品价格会被当钱包），
     *  多候选取最右（钱包在右上角）；解不出返回 null（unknown ≠ 0）。 */
    function walletPick(cands) {
        var best = null;
        (cands || []).forEach(function (c) {
            if (!c || !(c.top >= 0 && c.top < 150)) return;
            var amount = parseAmount(c.text);
            var cur = curOfText(c.text);
            if (amount == null || !cur) return;
            if (!best || (c.right || 0) > best.right) best = { amount: amount, currency: cur, right: c.right || 0 };
        });
        return best ? { amount: best.amount, currency: best.currency } : null;
    }

    /** 导入省钱卡（晒图出口）：水印行永远在；省额/合计缺失时对应行省略，不伪造 0 */
    function importCardText(stats) {
        var s = stats || {};
        var lines = [];
        lines.push('🛒 ' + (s.title || 'Steam 购物车省钱卡'));
        lines.push('本次加购 ' + (Number(s.added) || 0) + ' 项' + (s.totalText ? ' · 合计 ' + s.totalText : ''));
        var owned = Number(s.owned) || 0, family = Number(s.family) || 0;
        if (owned + family > 0) {
            var l = '已跳过 ' + (owned + family) + ' 款已有（本人 ' + owned + ' / 家庭组 ' + family + '）';
            if (s.savedText) l += ' ≈ 省 ' + s.savedText;
            lines.push(l);
        }
        if (Number(s.noDiscount) > 0) lines.push('⚠ ' + s.noDiscount + ' 项无折扣，默认未勾选');
        lines.push('—— Steam 购物车增强 v' + (s.ver || '?') + ' · ' + (s.date || '') + ' · store.steampowered.com');
        return lines.join('\n');
    }

    /** CheapShark 第一步（?steamAppID=）→ gameID；认不出返回 '' */
    function csGameId(data) {
        var first = Array.isArray(data) ? data[0] : null;
        var id = first && first.gameID;
        return /^\d+$/.test(String(id == null ? '' : id)) ? String(id) : '';
    }

    /** CheapShark 第二步（?id=）→ 全店史低 {price, currency:'USD'}；无效返回 null */
    function csLow(data) {
        var rec = data && data.cheapestPriceEver;
        var p = Number(rec && rec.price);
        if (!isFinite(p) || p <= 0) return null;
        return { price: p, currency: 'USD' };
    }

    var api = {
        VERSION: VERSION,
        parseAmount: parseAmount,
        curOfText: curOfText,
        symOf: symOf,
        fmtMoney: fmtMoney,
        isZeroDec: isZeroDec,
        curToCc: curToCc,
        discountEndOf: discountEndOf,
        severityOf: severityOf,
        remainParts: remainParts,
        formatLocalMinute: formatLocalMinute,
        parseRegionInput: parseRegionInput,
        textStats: textStats,
        cheapestRegion: cheapestRegion,
        REGION_INFO: REGION_INFO,
        CUR_SYMBOL: CUR_SYMBOL,
        INTEROP_KINDS: INTEROP_KINDS,
        HOLD_TTL_MS: HOLD_TTL_MS,
        shelf: {
            acceptable: shelfAcceptable,
            normalize: normalizeShelfRecord,
            sameTarget: sameTarget,
            newId: newShelfId,
            items: shelfItems,
            merge: mergeShelf,
            dedupe: dedupeShelf,
            stateOf: shelfStateOf,
            isInCart: shelfIsInCart,
        },
        hold: {
            itemKey: holdItemKey,
            normalizeItem: normalizeHoldItem,
            normalizeBatch: normalizeHoldBatch,
            expired: holdExpired,
            validBatches: validHoldBatches,
            itemsFrom: holdItemsFrom,
            diffNeed: holdDiffNeed,
            splitExpired: holdSplitExpired,
            toShelfRecord: holdToShelfRecord,
        },
        sel: {
            isSelected: selIsSelected,
            toggle: selApplyToggle,
            bulk: selApplyBulk,
            byPct: selByPct,
            selectedKeys: selSelectedKeys,
            allSelected: selAllSelected,
            prune: selPrune,
        },
        low: {
            tier: lowTierOf,
            summary: lowSummary,
            csGameId: csGameId,
            csLow: csLow,
        },
        ledger: ledgerFieldsOf,
        token: {
            fromResourceUrls: tokenFromResourceUrls,
        },
        country: {
            fromDataConfig: countryFromDataConfig,
            fromCookie: countryFromCookie,
        },
        // §10 批量管理（v1.7.0）：protobuf + 粘贴解析 + 导出 + 送礼载荷
        pb: {
            varint: pbVarint,
            key: pbKey,
            uint: pbUInt,
            bool: pbBool,
            string: pbString,
            msg: pbMsg,
            fixed64: pbFixed64,
            str: pbStr,
            base64: pbBase64,
            decode: pbDecode,
            get: pbGet,
            all: pbAll,
            num: pbNum,
            big: pbBig,
        },
        cart: {
            STEAM_ID64_BASE: STEAM_ID64_BASE.toString(),
            parseProto: parseCartProto,
            parseIdInput: parseCartIdInput,
            exportLine: cartExportLine,
            exportText: cartExportText,
            verifyImport: verifyCartImport,
            appPurchase: appPurchaseOf,
            accountIdFromInput: accountIdFromInput,
            buildModifyLineItem: buildModifyLineItem,
            buildRemoveItem: buildRemoveItem,
            buildAddItems: buildAddItems,
        },
        // §11 智能导入（v1.8.0）：拥有态 / 名称解析 / dry-run / 预算 / 省钱卡
        own: {
            userData: ownUserData,
            steamId64: ownSteamId64,
            sid64FromUrl: ownSid64FromUrl,
            classify: ownClassify,
            famGroupReq: famGroupReq,
            famGroupFromProto: famGroupFromProto,
            famSharedReq: famSharedReq,
            famSharedFromProto: famSharedFromProto,
        },
        search: {
            parseNameInput: parseNameInput,
            normName: normName,
            pickResult: pickSearchResult,
        },
        dryrun: {
            editionBase: editionBase,
            editionIndex: editionIndex,
            editionHint: editionHint,
            row: dryRow,
            summary: drySummary,
            toggle: dryToggle,
            bulk: dryBulk,
        },
        budget: {
            check: budgetCheck,
            pickWallet: walletPick,
        },
        share: {
            cardText: importCardText,
        },
    };

    // UMD-lite：Node 测试走 require；油猴内联时挂 window 并由 var 声明直接可见
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.SceCore = api;
    if (typeof self !== 'undefined' && !self.SceCore) self.SceCore = api;
})();
/* ===== INLINE-END: sce-core.lib.js ===== */

(function () {
    'use strict';

    if (typeof window !== 'undefined' && window.top && window.top !== window.self) return;

    /* =================================================================
     * §0 常量与命名空间
     * ================================================================= */

    const NS = 'sce';
    const VERSION = '1.10.0';

    const CFG = {
        // 暂存箱：与「游戏库查看器」(SGLV) 共用同一份 localStorage，双向互通。
        // 契约见 docs/CONTRACT.md（键名、记录字段、按钮 class、DOM 标记）。
        SHELF_KEY: 'sce_cart_shelf_v1',
        // v1.2.2 安装信标：愿望单侧栏（SWE）据此判断「装了 SCE 才能暂存」。
        // 与 SWE 同在 store.steampowered.com 源，localStorage 必然共享；
        // GM 存储跨脚本共享在 Tampermonkey/ScriptCat 上并不保证，故不用。
        PRESENCE_KEY: 'sce_presence_v1',
        SETTINGS_KEY: 'sce_settings_v1',
        PANEL_KEY: 'sce_panel_state_v1',
        REGION_CACHE_KEY: 'sce_region_cache_v1',
        ITAD_CACHE_KEY: 'sce_itad_cache_v1',

        // 部分结算：未勾选商品「先存批次、再删行、最后放行结算」。
        // 批次必须走 GM 存储 —— checkout.steampowered.com 与 store 不同域，
        // localStorage 在两边不共享，GM 存储（按脚本维度存）才跨得过去。
        HOLD_KEY: 'sce_checkout_hold_v1',
        SEL_KEY: 'sce_checkout_sel_v1',
        HOLD_TTL: 30 * 60 * 1000, // 与 Core.HOLD_TTL_MS 保持一致（此处不能引 Core —— TDZ）
        // v1.9.1：结算入口仍是 accounts cart 的 checkout 页（实测 2026-12 新增 React 购物车未变）。
        // 不再依赖「跳转至支付」文案 / SSR 隐藏副本，找不到 DOM 按钮时直接导航到这里。
        CHECKOUT_URL: 'https://checkout.steampowered.com/checkout/?accountcart=1',

        GET_ITEMS: 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/',
        ADD_TO_CART: 'https://store.steampowered.com/cart/addtocart',
        ITAD_LOOKUP: 'https://api.isthereanydeal.com/v01/id/lookup/v1/',
        ITAD_LOWEST: 'https://api.isthereanydeal.com/v01/game/lowest/',
        // v1.8.0 智能导入：拥有态（本人+愿望单+accountid 一次请求）/ 名称解析 / 零Key史低
        USERDATA: 'https://store.steampowered.com/dynamicstore/userdata/',
        STORESEARCH: 'https://store.steampowered.com/api/storesearch/',
        CS_LOOKUP: 'https://www.cheapshark.com/api/1.0/games?steamAppID=',
        CS_GAME: 'https://www.cheapshark.com/api/1.0/games?id=',
        OWN_CACHE_KEY: 'sce_own_cache_v1',
        CS_CACHE_KEY: 'sce_cs_low_cache_v1',

        // 愿望单侧栏的跨区比价缓存：只读复用，命中就不重复请求
        SWE_REGION_CACHE: 'swe_region_cmp_cache_v2',

        DEFAULT_REGIONS: ['CN', 'US'],
        REGION_TTL: 6 * 60 * 60 * 1000,
        ITAD_TTL: 6 * 60 * 60 * 1000,
        STEP_MS: 700,
        MAX_ITEMS: 300,
        PANEL_W: 360,
    };

    /* =================================================================
     * §1 小工具
     * ================================================================= */

    const log = (...a) => { if (settings.debug) console.log('%c[SCE]', 'color:#66c0f4', ...a); };

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

    function fmtNum(v, digits) {
        const n = Number(v);
        if (!isFinite(n)) return '—';
        return n.toLocaleString('zh-CN', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
    }

    function nowMs() { return Date.now(); }

    /** 本地存储读写（localStorage 优先，失败时静默） */
    function lsGet(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw == null) return fallback;
            return JSON.parse(raw);
        } catch (e) { return fallback; }
    }
    function lsSet(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); return true; }
        catch (e) { return false; }
    }

    /** GM 存储读写（用于汇率缓存等与其它插件共享的数据） */
    function gmGet(key, fallback) {
        try { return (typeof GM_getValue === 'function') ? GM_getValue(key, fallback) : fallback; }
        catch (e) { return fallback; }
    }
    function gmSet(key, val) {
        try { if (typeof GM_setValue === 'function') GM_setValue(key, val); } catch (e) { /* ignore */ }
    }

    /** GM_xmlhttpRequest → JSON（跨域取数统一走这里；headers 可选，CheapShark 要求描述性 UA） */
    function gmJson(url, timeout, headers) {
        return new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== 'function') { reject(new Error('no GM_xmlhttpRequest')); return; }
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                timeout: timeout || 15000,
                headers: headers || undefined,
                onload(res) {
                    if (res.status >= 200 && res.status < 300) {
                        const body = String(res.responseText || '');
                        try { resolve(JSON.parse(body)); }
                        // 上游 1.4.4：登录态失效时接口会回登录页 HTML，报成「JSON 解析失败」没法排查
                        catch (e) { reject(new Error(body.trim().charAt(0) === '<' ? 'html response' : 'bad json')); }
                    } else { reject(new Error('http ' + res.status)); }
                },
                onerror() { reject(new Error('network error')); },
                ontimeout() { reject(new Error('timeout')); },
            });
        });
    }

    // ============================================================
    // v1.4.0：steam.tools 全库套装数据（卖卡回血 / 卡牌回本面板）
    // 只拉 set_data_v2（1.4MB raw / 619KB gzip），提取 appid → 套装摘要；
    // 24h GM 缓存，不保存完整 14k 行。旧 /market/search/render/ 接口已于
    // 2026-11-24 全站 404，不再使用。
    // ============================================================
    const SCE_SET_MARKET_URL = 'https://cdn.steam.tools/data/set_data_v2.json';
    const SCE_SET_MARKET_KEY = 'sce_set_market_v2';
    const SCE_SET_MARKET_TTL = 24 * 60 * 60 * 1000;
    let sceSetMarketSets = {};
    let sceSetMarketLoadedAt = 0;
    let _sceSetMarketPromise = null;
    function loadSetMarketData(force) {
        if (_sceSetMarketPromise) return _sceSetMarketPromise;
        const now = Date.now();
        if (!force) {
            try {
                const cached = gmGet(SCE_SET_MARKET_KEY, null);
                if (cached && cached.ts && (now - cached.ts) < SCE_SET_MARKET_TTL && cached.map) {
                    sceSetMarketSets = cached.map;
                    sceSetMarketLoadedAt = Number(cached.ts) || now;
                    return Promise.resolve(cached.map);
                }
            } catch (e) { /* ignore */ }
        }
        _sceSetMarketPromise = gmJson(SCE_SET_MARKET_URL, 30000).then(doc => {
            const map = {};
            const rows = doc && Array.isArray(doc.rows) ? doc.rows : [];
            for (const r of rows) {
                if (!Array.isArray(r)) continue;
                const n = Array.isArray(r[11]) ? r[11] : [];
                const f = Array.isArray(r[12]) ? r[12] : [];
                map[String(r[0])] = {
                    appid: String(r[0]),
                    game: String(r[1] || ''),
                    cards: Number(r[2]) || 0,
                    added: Number(r[3]) || 0,
                    f2p: !!r[4],
                    discount: Number(r[5]) || 0,   // 卖光掉卡净收益（USD 分）
                    bprice: Number(r[6]) || 0,
                    normalPrice: Number(n[1]) || 0, // 套价（USD 分）
                    normalAvg: Number(n[2]) || 0,   // 卡均价（USD 分）
                    normalQty: Number(n[4]) || 0,
                    foilPrice: Number(f[1]) || 0,
                    foilAvg: Number(f[2]) || 0
                };
            }
            sceSetMarketSets = map;
            sceSetMarketLoadedAt = Date.now();
            gmSet(SCE_SET_MARKET_KEY, { ts: Date.now(), map: map });
            return map;
        }).catch(() => null).then(map => {
            _sceSetMarketPromise = null;
            return map;
        });
        return _sceSetMarketPromise;
    }

    /** 购物车行 → 命中的套装数据（单品 / 捆绑包按 appids 合计） */
    function setMarketForRow(row) {
        if (!row) return [];
        const ids = [];
        const push = (id) => {
            if (id == null) return;
            const s = String(id);
            if (s && ids.indexOf(s) < 0) ids.push(s);
        };
        if (Array.isArray(row.appids)) row.appids.forEach(push);
        push(row.appid);
        return ids.map(id => sceSetMarketSets[id]).filter(Boolean);
    }

    /** 卖卡回血 tag：discount(USD) → 目标币种，再除以当前价 */
    function cardRoiTag(row) {
        const sets = setMarketForRow(row);
        if (!sets.length) return '';
        const usdCents = sets.reduce((s, x) => s + (Number(x.discount) || 0), 0);
        if (!(usdCents > 0)) return '';
        const price = Number(row.finalAmount);
        if (!(price > 0) || !cartState.cur) return '';
        const target = settings.targetCur;
        if (!target) return '';
        const rUsd = fxRate('USD', target);
        const rCur = fxRate(cartState.cur, target);
        if (!rUsd || !rCur) return '';
        const discount = (usdCents / 100) * rUsd.per;
        const priceTarget = price * rCur.per;
        if (!(priceTarget > 0)) return '';
        const ratio = discount / priceTarget;
        if (!(ratio > 0)) return '';
        const pct = ratio >= 1 ? '≥100%' : Math.round(ratio * 100) + '%';
        const title = `${t('卖掉落卡约', 'Sell card drops for about ')} ${fmtMoney(discount, target)} / ${t('当前价', 'current price')} ${fmtMoney(priceTarget, target)}（steam.tools ${t('快照', 'snapshot')}）`;
        return `<span class="sce-tag is-card-roi" title="${esc(title)}">${t('回血 ', 'card drops ')}${pct}</span>`;
    }

    /** 轮询等待直到 pred() 返回真值（Steam 点「移除」后行是 React 异步卸载的，必须验证） */
    async function waitFor(pred, timeout, step) {
        const until = nowMs() + (timeout || 10000);
        for (;;) {
            let v = null;
            try { v = pred(); } catch (e) { /* 视为未命中 */ }
            if (v) return v;
            if (nowMs() > until) return null;
            await sleep(step || 300);
        }
    }

    /**
     * 账号国家：documentElement 的 data-config JSON 里的 COUNTRY 最准，
     * cookie steamCountry 兜底。结算恢复 API 的 user_country 用这个口径。
     */
    function countryOf() {
        let c = Core.country.fromDataConfig(document.documentElement.getAttribute('data-config') || '');
        if (!c) {
            try { c = Core.country.fromCookie(document.cookie || ''); } catch (e) { /* ignore */ }
        }
        return c;
    }

    /* =================================================================
     * §1a React Fiber 桥 —— 购物车行的真实身份与结算实价
     * =================================================================
     * 新版购物车是 React 渲染的：行组件的 props 里才有 line_item_id、
     * best_purchase_option（packageid/bundleid）和 validatedItem.subtotal
     * （结算实际收取的金额）。DOM 文本只能给「猜的身份」，这些字段全拿不到。
     *
     * 分层策略（行上打 data-sce-* 标记，隔离世界 ↔ 主世界靠 attribute 传数据）：
     *   ① unsafeWindow 直读 —— Chrome 系隔离世界共享 DOM 节点，expando 直接可见；
     *   ② 内联 <script> 注入主世界 —— Firefox Xray 挡 expando 时的兜底。
     * 两层都失败 → parseRow 退回纯 DOM 文本（旧行为，不炸）。
     * ================================================================= */

    // 主世界执行的打标脚本：扫描 [data-sce-row-idx] 的行，沿 fiber.return 回溯取数，
    // 把结果写成 data-sce-fiber JSON。只在能读到 fiber expando 的世界里生效。
    const FIBER_STAMP_SRC = [
        '(function () {',
        '  function fiberOf(el) {',
        '    for (var k in el) if (k.indexOf("__reactFiber$") === 0) return el[k];',
        '    return null;',
        '  }',
        '  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }',
        '  function centsOf(o) {',
        '    if (!o) return 0;',
        '    var c = o.amount_in_cents;',
        '    if (typeof c === "object" && c) c = c.amount;',
        '    return num(c);',
        '  }',
        '  document.querySelectorAll("[data-sce-row-idx]").forEach(function (row) {',
        '    try {',
        '      var fiber = fiberOf(row), hops = 0, hit = null;',
        '      while (fiber && hops < 28) {',
        '        var p = fiber.memoizedProps || null;',
        '        if (p && (p.lineItem || p.validatedItem)) { hit = p; break; }',
        '        fiber = fiber.return; hops++;',
        '      }',
        '      if (!hit) return;',
        '      var li = hit.lineItem || null;',
        '      var vi = hit.validatedItem || null;',
        '      var store = hit.storeItem || hit.displayItem || null;',
        '      var out = { lineItemId: "", kind: "", itemId: 0, cents: 0, subCents: 0, name: "" };',
        '      if (li) out.lineItemId = String(li.line_item_id || "");',
        '      if (vi) { out.subCents = centsOf(vi.subtotal); out.cents = out.subCents; }',
        '      if (li && li.price_when_added) { var pw = centsOf(li.price_when_added); if (!out.cents) out.cents = pw; }',
        '      var bpo = li && li.best_purchase_option ? li.best_purchase_option : null;',
        '      if (bpo) {',
        '        var pkg = num(bpo.packageid), bnd = num(bpo.bundleid);',
        '        if (bnd) { out.kind = "bundle"; out.itemId = bnd; }',
        '        else if (pkg) { out.kind = "package"; out.itemId = pkg; }',
        '      }',
        '      if (store) {',
        '        var nm = (store.m_strName != null) ? store.m_strName : (store.name || "");',
        '        if (nm) out.name = String(nm);',
        '      }',
        '      row.setAttribute("data-sce-fiber", JSON.stringify(out));',
        '    } catch (e) { /* 单行失败不影响其它行 */ }',
        '  });',
        '})();',
    ].join('\n');

    let fiberMode = '';   // 'direct' | 'inject' | '' （'' = 不可用）

    /** 尝试在当前（隔离）世界直接读 fiber expando；Chrome 系隔离世界 DOM 共享，通常能成 */
    function fiberStampDirect() {
        const row = document.querySelector('[data-sce-row-idx]');
        if (!row) return false;
        for (const k in row) {
            if (k.indexOf('__reactFiber$') === 0) { fiberMode = 'direct'; return true; }
        }
        return false;
    }

    /** 内联 script 注入主世界打标（v1.9.1：新购物车 CSP 只认 nonce，必须沿页面脚本的 nonce） */
    function fiberStampInject() {
        try {
            const s = document.createElement('script');
            const ref = document.querySelector('script[nonce]');
            const nonce = (ref && (ref.nonce || ref.getAttribute('nonce'))) || '';
            if (nonce) s.nonce = nonce;
            s.textContent = FIBER_STAMP_SRC;
            (document.head || document.documentElement).appendChild(s);
            s.remove();
            fiberMode = 'inject';
            return true;
        } catch (e) { return false; }
    }

    /**
     * 给购物车行打 fiber 标记。rows 是 parseRow 好的行（每行带 el）。
     * 先按 index 给行写 data-sce-row-idx，再试直读/注入，最后把 data-sce-fiber 读回内存。
     */
    function bridgeFiber(rows) {
        if (!rows.length) return;
        rows.forEach((r, i) => {
            // v1.9.1：parseRow 产出的行节点字段是 rowEl（历史缺口：这里曾只认 r.el →
            // fiber 桥整条静默失效，lineItemId 永远拿不到，部分结算无法走 RemoveItemFromCart 接口）
            const el = r.el || r.rowEl;
            if (el) el.setAttribute('data-sce-row-idx', String(i));
            delete r.fiber;
        });
        if (fiberMode !== 'inject') {
            if (!fiberStampDirect()) {
                // 直读没拿到 expando（Firefox Xray / React 还没挂上）→ 注入兜底
                fiberStampInject();
            }
        } else {
            fiberStampInject(); // 上一轮注入可用，本轮继续注入（React 重绘会重置 expando？不会，但重打标记便宜）
        }
        rows.forEach((r) => {
            const el = r.el || r.rowEl;
            const raw = el && el.getAttribute('data-sce-fiber');
            if (!raw) return;
            try {
                const f = JSON.parse(raw);
                if (f && (f.lineItemId || f.itemId || f.cents)) r.fiber = f;
            } catch (e) { /* 坏 JSON 忽略 */ }
        });
    }

    /** 行的稳定身份 key：lineItemId 优先，其次 kind:id */
    function rowKeyOf(r) {
        if (r.fiber && r.fiber.lineItemId) return 'L:' + r.fiber.lineItemId;
        if (r.bundleid) return 'bundle:' + r.bundleid;
        if (r.packageid) return 'package:' + r.packageid;
        if (r.appid) return 'app:' + r.appid;
        return '';
    }

    /**
     * 把 fiber 数据合并进行对象：
     *   身份 —— fiber 的 packageid/bundleid 是官方口径，比 DOM 链接猜的准，直接覆盖；
     *   价格 —— validatedItem.subtotal 是结算实收金额（含份数），优先于 DOM 文本；
     *   名字 —— storeItem.m_strName 比截断的 DOM 标题完整。
     */
    function mergeFiberInto(r) {
        const f = r.fiber;
        if (!f) return;
        if (f.lineItemId) r.lineItemId = String(f.lineItemId);
        if (f.itemId && f.kind) {
            if (f.kind === 'bundle') { r.bundleid = f.itemId; r.packageid = null; }
            else if (f.kind === 'package') { r.packageid = f.itemId; }
            r.hasRealIds = true;
        }
        if (f.cents > 0 && (!r.finalAmount || Math.abs(f.cents / 100 - r.finalAmount) > 0.005)) {
            r.finalAmount = f.cents / 100;
            r.finalFromFiber = true;
        }
        if (f.name && (!r.name || f.name.length > r.name.length)) r.name = f.name;
    }

    /* =================================================================
     * §2 设置
     * ================================================================= */

    const SETTINGS_DEF = {
        targetCur: 'CNY',        // 换算目标货币
        anchor: 'auto',          // auto | steam | spot —— 汇率锚点口径
        showFinal: true,         // 现价旁的人民币换算
        showOriginal: true,      // 原价旁的人民币换算
        showCountdown: true,     // 折扣到期倒计时
        showRegion: true,        // 跨区比价
        regions: ['CN', 'US'],   // 参与比价的区域
        autoRegion: true,        // 进页面自动跑一次比价
        showItad: true,          // ITAD 史低（需要填 key）
        itadKey: '',             // ITAD API Key（免费）
        manualRate: 0,           // 手动汇率：1 外币 = ? 目标货币（0 = 不用）
        panelOpen: true,
        debug: false,
    };

    let settings = Object.assign({}, SETTINGS_DEF);

    function loadSettings() {
        const raw = lsGet(CFG.SETTINGS_KEY, null);
        const src = (raw && typeof raw === 'object') ? raw : {};
        const out = Object.assign({}, SETTINGS_DEF);
        Object.keys(SETTINGS_DEF).forEach(k => {
            if (src[k] === undefined || src[k] === null) return;
            if (k === 'regions') {
                if (Array.isArray(src[k]) && src[k].length) out[k] = src[k].filter(x => typeof x === 'string');
            } else if (k === 'itadKey' || k === 'targetCur' || k === 'anchor') {
                out[k] = String(src[k]);
            } else if (k === 'manualRate') {
                const n = Number(src[k]);
                out[k] = isFinite(n) && n > 0 ? n : 0;
            } else {
                out[k] = !!src[k];
            }
        });
        settings = out;
        return out;
    }

    function saveSettings(patch) {
        settings = Object.assign({}, settings, patch || {});
        lsSet(CFG.SETTINGS_KEY, settings);
        return settings;
    }

    /* =================================================================
     * §3 双语与货币
     * ================================================================= */

    const IS_ZH = (navigator.language || document.documentElement.lang || 'zh').toLowerCase().indexOf('zh') === 0;
    function t(zh, en) { return IS_ZH ? zh : en; }

    // 纯逻辑（价格解析 / 币种 / 倒计时分档 / 暂存箱契约）都在 sce-core.lib.js 里。
    // 那份库能被 Node 测试直接 require，所以这一层只管 DOM 与网络。
    const Core = (typeof window !== 'undefined' && window.SceCore) ? window.SceCore : null;
    if (!Core) { console.error('[SCE] 核心库 sce-core.lib.js 缺失'); return; }

    const parseAmount = Core.parseAmount;
    const curOfText = Core.curOfText;
    const symOf = Core.symOf;
    const fmtMoney = Core.fmtMoney;
    const REGION_INFO = Core.REGION_INFO;
    const curToCc = Core.curToCc;

    /* =================================================================
     * §4 汇率层（复用 shared/fx-core.lib.js，双锚点）
     * ================================================================= */

    const fx = (typeof window !== 'undefined' && window.FxCore) ? window.FxCore : null;
    const fxState = { mem: null, loading: false, error: '', manual: null };

    function fxCore() {
        if (!fx) return null;
        if (!fxCore._inst) {
            fxCore._inst = fx.create({
                gmGet: gmGet,
                gmSet: gmSet,
                fetchJson: (url, opts) => gmJson(url, opts && opts.timeout),
                wideTable: true,
            });
        }
        return fxCore._inst;
    }

    /**
     * 取汇率。口径按 settings.anchor 选：
     *   auto  → steam 锚优先（Steam 自己的区域定价参考价），缺失退 spot
     *   steam → 只认 steam 锚
     *   spot  → 只认 spot 锚（即期市场中间价）
     * 返回 { per: 1 外币 = ? 目标币, source, date, anchor } 或 null（unknown≠0）。
     */
    function fxRate(fromCur, toCur) {
        const mem = fxState.mem;
        if (!mem) return null;
        const entry = settings.anchor === 'spot' ? mem.spot : (settings.anchor === 'steam' ? mem.steam : (mem.steam || mem.spot));
        if (!entry || !entry.rates) return null;

        let per = null;
        if (settings.manualRate > 0 && fromCur && toCur) {
            // 手动汇率口径：1 外币 = manualRate 个目标币（只对 from→target 生效）
            if (fromCur === cartState.cur) per = settings.manualRate;
        }
        if (per == null) {
            const inst = fxCore();
            if (!inst) return null;
            per = inst.convert(1, fromCur, toCur, entry.rates);
        }
        if (per == null || !isFinite(per) || per <= 0) return null;
        return {
            per: per,
            source: entry.label || entry.source || '',
            sourceId: entry.source || '',
            date: entry.rateDate || 0,
            anchor: entry === mem.steam ? 'steam' : 'spot',
            manual: !!(settings.manualRate > 0 && fromCur === cartState.cur),
            stale: !!entry.stale,
        };
    }

    async function ensureFx(force) {
        const inst = fxCore();
        if (!inst) { fxState.error = 'fx-core missing'; return null; }
        if (fxState.loading) return fxState.mem;
        fxState.loading = true;
        try {
            fxState.mem = await inst.load(!!force);
            fxState.error = '';
            const w = (fxState.mem && fxState.mem.warnings) || [];
            if (w.length) log('fx warnings', w);
        } catch (e) {
            fxState.error = (e && e.message) || String(e);
        } finally {
            fxState.loading = false;
        }
        return fxState.mem;
    }

    /** 供面板显示：双锚点对照 + 分歧度 */
    function fxSnapshot() {
        const mem = fxState.mem;
        if (!mem) return null;
        const from = cartState.cur;
        const to = settings.targetCur;
        const inst = fxCore();
        const perOf = (entry) => {
            if (!entry || !entry.rates || !inst) return null;
            const v = inst.convert(1, from, to, entry.rates);
            return (v && isFinite(v) && v > 0) ? v : null;
        };
        const steam = perOf(mem.steam);
        const spot = perOf(mem.spot);
        let div = null;
        if (steam && spot && steam > 0) div = Math.abs(steam - spot) / steam;
        return {
            steam: steam, spot: spot, divergence: div,
            steamEntry: mem.steam || null,
            spotEntry: mem.spot || null,
            warnings: mem.warnings || [],
        };
    }

    /* =================================================================
     * §5 购物车 DOM 解析
     *
     * 现代 Steam 商店是 React 应用，class 名基本是构建期哈希（会随发版变），
     * 只有少数语义 class 是稳定的：
     *   .StoreOriginalPrice   原价
     *   .StoreSaleDiscountBox 折扣百分比
     *   .Panel                通用块
     * 行容器没有稳定 class —— 靠「含商品链接 + 含价格/移除控件」反查。
     * ================================================================= */

    const cartState = {
        cur: null,        // 购物车币种（如 INR）
        curSymbol: '',
        regionText: '',
        regionCc: '',
        rows: [],
        sig: '',          // 购物车内容指纹（防自激）
        totals: { regular: 0, final: 0, cny: 0, mixed: false },
    };

    const REMOVE_WORDS = ['移除', '删除', '移出购物车', 'Remove', 'Delete', 'Entfernen', 'Supprimer', 'Eliminar'];
    const ADD_WORDS = ['添加', '加入购物车', 'Add to cart', 'Add to Cart', 'Hinzufügen'];

    function textOf(el) { return el ? String(el.textContent || '').trim() : ''; }

    /**
     * 价格元素的**纯文本**（排除我们自己注入的旁注）。
     * 旁注现在挂在价格元素内部（为了不打乱价格对的列布局），
     * 直接读 textContent 会拿到 "₹59.00≈ ¥4.18" —— 解析出来是 NaN。
     */
    function priceTextOf(el) {
        if (!el) return '';
        try {
            const clone = el.cloneNode(true);
            clone.querySelectorAll('.sce-cny').forEach(n => n.remove());
            return String(clone.textContent || '').trim();
        } catch (e) {
            return textOf(el);
        }
    }

    /** 找到文本恰好等于某个词的元素（叶子优先） */
    function findByExactText(root, words) {
        if (!root) return null;
        const list = root.querySelectorAll('button, a, div, span, li');
        for (const el of list) {
            if (el.children.length) continue;
            const txt = textOf(el);
            if (!txt || txt.length > 12) continue;
            if (words.indexOf(txt) >= 0) return el;
        }
        // 退化：文本完全等于但带子元素（例如带 <span> 数字）
        for (const el of list) {
            const txt = textOf(el);
            if (txt && txt.length <= 12 && words.indexOf(txt) >= 0 && !el.querySelector('button, a')) return el;
        }
        return null;
    }

    /** 商品链接 → {kind, id} */
    function productLinkOf(rowEl) {
        // v1.5.0：排除本脚本注入的外链 chip —— 否则会把自己的 Steam chip 当成商品链接，
        // 行识别会从整行退化成信息列（标题也变成 chip 文案「Steam」）。
        const a = Array.prototype.find.call(
            rowEl.querySelectorAll('a[href*="/app/"],a[href*="/sub/"],a[href*="/bundle/"]'),
            el => !isSceOwnedNode(el)
        );
        if (!a) return null;
        const href = a.getAttribute('href') || '';
        const m = href.match(/\/(app|sub|bundle)\/(\d+)/);
        if (!m) return null;
        return { kind: m[1] === 'sub' ? 'package' : m[1], id: Number(m[2]), href: href, el: a };
    }

    /** 行内所有商品 id */
    function productIdsOf(rowEl) {
        const out = { appids: [], bundleid: null, packageid: null };
        rowEl.querySelectorAll('a[href*="/app/"],a[href*="/sub/"],a[href*="/bundle/"]').forEach(a => {
            if (isSceOwnedNode(a)) return;
            const href = a.getAttribute('href') || '';
            const m = href.match(/\/(app|sub|bundle)\/(\d+)/);
            if (!m) return;
            if (m[1] === 'app') { if (out.appids.indexOf(Number(m[2])) < 0) out.appids.push(Number(m[2])); }
            else if (m[1] === 'bundle') out.bundleid = Number(m[2]);
            else out.packageid = Number(m[2]);
        });
        return out;
    }

    /** 找到行内的现价元素 */
    function finalPriceElOf(rowEl) {
        const orig = rowEl.querySelector('.StoreOriginalPrice');
        if (orig) {
            // 重绘恢复时，原价后面可能已经插着我们的换算旁注；跳过它，不能把它当成现价。
            let next = orig.nextElementSibling;
            while (next && next.hasAttribute('data-sce-owned')) next = next.nextElementSibling;
            if (next) return next;
        }
        // 没有原价标签时：在价格容器里找唯一一个「像价格」的元素。
        // v1.8.2：子节点全是自家旁注（.sce-cny 等）不算「有孩子」——
        // 否则无折扣行注入旁注后价格元素被叶子条件排除，整行掉出扫描，
        // 部分结算会静默退化成整车结算（真机事故：风来的希炼6 掉行）。
        const candidates = [];
        rowEl.querySelectorAll('div, span').forEach(el => {
            if (el.hasAttribute('data-sce-owned') || el.closest('[data-sce-owned]')) return;
            if (Array.prototype.some.call(el.children, k => !k.hasAttribute('data-sce-owned'))) return;
            const txt = priceTextOf(el);
            if (!txt || txt.length > 20) return;
            if (!/[0-9]/.test(txt)) return;
            if (!curOfText(txt)) return;
            if (orig && el === orig) return;
            candidates.push(el);
        });
        return candidates.length ? candidates[candidates.length - 1] : null;
    }

    /** 从折扣盒里取折扣百分比（外层那个，嵌套的子百分比忽略） */
    function discountPctOf(rowEl) {
        const box = rowEl.querySelector('.StoreSaleDiscountBox');
        if (!box) return 0;
        const m = textOf(box).match(/(\d+)\s*%/);
        if (!m) return 0;
        return Number(m[1]) || 0;
    }

    /** 该节点是否来自本脚本注入的 UI（data-sce-owned / data-sce-plugin-ui 子树） */
    function isSceOwnedNode(el) {
        return !!(el && el.closest && el.closest('[data-sce-owned],[data-sce-plugin-ui]'));
    }

    /** 平台图标 / 系统徽标的 alt 不是游戏名 */
    const NON_TITLE_ALT_RE = /^(windows|macos|linux|steam\s*(os|deck)|苹果|视窗)/i;

    /** 行标题：优先封面图 alt，其次行内最像名字的文本 */
    function titleOf(rowEl) {
        // 封面图的 alt 是**属性**不是 textContent —— 取 textContent 会拿到空串，
        // 于是掉进「用 URL slug 当标题」的坑（Tavern_Master 而不是 Tavern Master）。
        // v1.9.0（移植上游 1.4.4）：行里可能混着平台图标（alt="Windows"）和捆绑包内含游戏的缩略图，
        // 「第一个 img」会拿到图标名或包内某款游戏。先滤掉图标，再优先认落在**本行商品链接**里的
        // 封面；都不命中再退回最长的那个。
        const ids = productIdsOf(rowEl);
        const own = ids.bundleid ? '/bundle/' + ids.bundleid : (ids.packageid ? '/sub/' + ids.packageid : '');
        let cover = '';
        let fallback = '';
        rowEl.querySelectorAll('img[alt]').forEach(img => {
            if (img && !isSceOwnedNode(img)) {
                const alt = String(img.getAttribute('alt') || '').trim();
                if (!alt || alt.length < 2 || alt.length > 120 || NON_TITLE_ALT_RE.test(alt)) return;
                if (!own) { if (alt.length > fallback.length) fallback = alt; return; }
                const a = img.closest('a[href]');
                const href = a ? String(a.getAttribute('href') || '') : '';
                if (href.indexOf(own) === -1) { if (alt.length > fallback.length) fallback = alt; return; }
                if (alt.length > cover.length) cover = alt;
            }
        });
        if (cover || fallback) return cover || fallback;
        const link = productLinkOf(rowEl);
        if (link) {
            const a = link.el;
            const label = textOf(a);
            if (label && label.length <= 60) return label;
            const tail = link.href.split('/').pop().replace(/[?#].*$/, '');
            if (tail) return decodeURIComponent(tail);
        }
        return t('（未命名商品）', '(unnamed item)');
    }

    /**
     * 扫描购物车行。
     * 两条互补的识别路径：
     *   A) 「移除」控件 → 最小「单移除 + 商品链接」祖先 —— 购物车行独有，推荐区没有移除控件
     *   B) 含 .StoreOriginalPrice 的祖先兜底（移除文案不在词表时），同样要求单移除/送礼下拉
     * 停止条件**不能**依赖折扣标签：无折扣行没有 .StoreOriginalPrice/.StoreSaleDiscountBox，
     * 旧逻辑会逃出行、把整张列表甚至推荐区吞成「一行」（明细标题取首图、价格取别人的）。
     * 最后再做包含去重：吞掉了其它候选行的祖先一定是逃行容器，丢弃。
     */
    function scanCartRows() {
        const found = [];
        const push = (el) => { if (el && el !== document.body && found.indexOf(el) < 0) found.push(el); };
        const hasLink = (el) => Array.prototype.some.call(
            el.querySelectorAll('a[href*="/app/"],a[href*="/sub/"],a[href*="/bundle/"]'),
            a => !isSceOwnedNode(a)
        );
        const leaves = Array.from(document.querySelectorAll('button, a, div, span'))
            .filter(el => !isSceOwnedNode(el) && !el.children.length && REMOVE_WORDS.indexOf(textOf(el)) >= 0);
        const removesIn = (el) => leaves.filter(x => el.contains(x)).length;

        leaves.forEach(leaf => {
            let n = leaf;
            for (let i = 0; i < 14 && n && n !== document.body; i++) {
                if (hasLink(n) && removesIn(n) === 1) { push(n); return; }
                n = n.parentElement;
            }
        });

        document.querySelectorAll('.StoreOriginalPrice').forEach(op => {
            let n = op;
            for (let i = 0; i < 14 && n && n !== document.body; i++) {
                const rm = removesIn(n);
                // 推荐胶囊既无移除控件也无送礼下拉 → 一路到 body 都停不下来，自然被排除
                if (hasLink(n) && (rm === 1 || (rm === 0 && n.querySelector('[role="combobox"]')))) { push(n); return; }
                n = n.parentElement;
            }
        });

        const rowEls = found.filter(el => !found.some(o => o !== el && el.contains(o)));
        const rows = rowEls.map(el => parseRow(el)).filter(Boolean);
        // fiber 桥：行数 > 0 才扫；拿得到就合并真实身份与结算实价，拿不到走纯 DOM（旧行为）
        bridgeFiber(rows);
        rows.forEach(mergeFiberInto);
        return rows;
    }

    /** 把一个行 DOM 解析成结构化数据 */
    function parseRow(rowEl) {
        const origEl = rowEl.querySelector('.StoreOriginalPrice');
        const finalEl = finalPriceElOf(rowEl);
        if (!finalEl && !origEl) return null;
        const link = productLinkOf(rowEl);
        const ids = productIdsOf(rowEl);
        const origTxt = priceTextOf(origEl);
        const finalTxt = priceTextOf(finalEl);
        return {
            rowEl: rowEl,
            origEl: origEl,
            finalEl: finalEl,
            origText: origTxt,
            finalText: finalTxt,
            origAmount: parseAmount(origTxt),
            finalAmount: parseAmount(finalTxt),
            pct: discountPctOf(rowEl),
            title: titleOf(rowEl),
            link: link,
            appid: ids.appids[0] || (link && link.kind === 'app' ? link.id : null),
            appids: ids.appids,
            bundleid: ids.bundleid,
            packageid: ids.packageid,
            removeEl: findByExactText(rowEl, REMOVE_WORDS),
            addEl: findByExactText(rowEl, ADD_WORDS),
            selEl: rowEl.querySelector('[role="combobox"]'),
            lineItemId: null,   // fiber 桥才有（React 行组件的 line_item_id）
            fiber: null,        // fiber 桥原始数据 { lineItemId, kind, itemId, cents, name }
            enrich: null,   // GetItems / 跨区 / ITAD 结果
        };
    }

    /** 地区下拉（写着「印度（₹）」的那个 combobox） */
    function detectRegion() {
        const combos = Array.from(document.querySelectorAll('[role="combobox"]'));
        for (const el of combos) {
            const txt = textOf(el);
            if (!txt) continue;
            if (/[₹¥$€£₩₽₺₫₱฿₴₸]/.test(txt) || /（[^）]{1,12}）|\([^)]{1,12}\)/.test(txt)) {
                return txt;
            }
        }
        return '';
    }

    /** 由地区文本 + 价格文本推断购物车币种 */
    function detectCartCurrency(rows) {
        const regionText = detectRegion();
        cartState.regionText = regionText;

        const syms = regionText.match(/[₹¥$€£₩₽₺₫₱฿₴₸]|[A-Za-z]{0,3}\$/);
        let code = syms && syms.length ? curOfText(syms[0]) : null;

        // ¥ 歧义：地区文本里有「日 / Japan / JP」判日元，否则人民币
        if (code === 'CNY' && /[¥￥]/.test(regionText) && /(日本|Japan|\bJP\b|日\s*\)|JP¥)/i.test(regionText)) code = 'JPY';

        if (!code) {
            for (const r of rows) {
                const c = curOfText(r.finalText) || curOfText(r.origText);
                if (c) { code = c; break; }
            }
        }
        if (code === 'CNY' && /JP¥|JPY/i.test(rows.map(r => r.finalText).join(' '))) code = 'JPY';

        cartState.cur = code;
        cartState.curSymbol = code ? symOf(code) : '';
        // 地区来源分两层：显示币种映射最直接；拿不到时用账号国家（data-config/cookie）兜底
        cartState.country = countryOf();
        cartState.regionCc = curToCc(code) || cartState.country || 'US';
        return code;
    }

    /* =================================================================
     * §6 Steam 官方取数
     * ================================================================= */

    const STEAM_LANG = { 'zh-CN': 'schinese', 'zh-TW': 'tchinese', en: 'english' };
    function steamLang() {
        const l = (document.documentElement.lang || navigator.language || 'zh-CN').toLowerCase();
        if (l.indexOf('zh') === 0) return l.indexOf('tw') >= 0 || l.indexOf('hk') >= 0 ? 'tchinese' : 'schinese';
        return STEAM_LANG[l] || 'english';
    }

    /**
     * IStoreBrowseService/GetItems —— 匿名可用（实测无需登录态）。
     * 换区靠 context.country_code，不是 ?cc= 参数。
     */
    async function getItems(appids, cc) {
        const ids = (appids || []).filter(n => Number.isFinite(n) && n > 0);
        if (!ids.length) return {};
        const out = {};
        for (let i = 0; i < ids.length; i += 80) {
            const chunk = ids.slice(i, i + 80);
            const input = {
                ids: chunk.map(appid => ({ appid: Number(appid) })),
                context: { language: steamLang(), country_code: cc || 'US', steam_realm: 1 },
                data_request: { include_basic_info: true, include_all_purchase_options: true },
            };
            const url = CFG.GET_ITEMS + '?input_json=' + encodeURIComponent(JSON.stringify(input));
            let data;
            try { data = await gmJson(url, 15000); }
            catch (e) { log('GetItems failed', cc, e); continue; }
            const items = (data && data.response && data.response.store_items) || [];
            items.forEach(it => {
                const opt = it.best_purchase_option || (it.purchase_options || [])[0] || {};
                out[it.appid] = {
                    appid: it.appid,
                    name: it.name,
                    itemType: it.item_type,
                    packageid: opt.packageid || null,
                    bundleid: opt.bundleid || null,
                    final: Number(opt.final_price_in_cents) / 100,
                    regular: Number(opt.original_price_in_cents) / 100,
                    pct: Number(opt.discount_pct) || 0,
                    formatted: opt.formatted_final_price || '',
                    free: !!it.is_free,
                    included: it.included_appids || null,
                    endTs: discountEndOf(opt),
                };
            });
        }
        return out;
    }

    /** 折扣到期：active_discounts[].discount_end_date（Unix 秒）—— 逻辑在核心库里 */
    function discountEndOf(opt) { return Core.discountEndOf(opt); }

    /**
     * 加购：现代商店自己的同源端点（FormData），不需要 webapi token。
     * 证据：store.akamai.steamstatic.com/public/javascript/applications/store/main.js
     *       —— POST ${STORE_BASE_URL}cart/addtocart，字段 action/subid|bundleid
     */
    async function addToCart(item) {
        const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        try {
            const fd = new w.FormData();
            if (item.kind === 'bundle') fd.set('bundleid', String(item.id));
            else fd.set('subid', String(item.id));
            fd.set('action', 'add_to_cart');
            const r = await w.fetch(CFG.ADD_TO_CART, { method: 'post', body: fd, credentials: 'include' });
            const j = await r.json();
            return { ok: !!(j && j.success), data: j || null };
        } catch (e) {
            return { ok: false, err: (e && e.message) || String(e) };
        }
    }

    /* =================================================================
     * §7 跨区比价 + ITAD 史低
     * ================================================================= */

    function regionCache() {
        const c = gmGet(CFG.REGION_CACHE_KEY, null);
        return (c && c.buckets) ? c : { buckets: {} };
    }

    function saveRegionCache(c) { gmSet(CFG.REGION_CACHE_KEY, c); }

    /** 愿望单侧栏的跨区缓存（只读复用） */
    function sweRegionCache() {
        const c = gmGet(CFG.SWE_REGION_CACHE, null);
        return (c && c.buckets) ? c.buckets : null;
    }

    function regionHitFresh(hit) {
        if (!hit || !hit.ts) return false;
        if (hit.bad) return false;
        return (nowMs() - hit.ts) < CFG.REGION_TTL;
    }

    /**
     * 拉某个区的价格。三级来源，先查后打：
     *   ① 自家缓存（sce_region_cache_v1）
     *   ② 愿望单侧栏的跨区缓存（swe_region_cmp_cache_v2，只读复用 —— 那边跑过就不用再打）
     *   ③ 实打实发请求
     */
    async function fetchRegion(cc, appids) {
        const cache = regionCache();
        if (!cache.buckets[cc]) cache.buckets[cc] = {};
        const bucket = cache.buckets[cc];
        const missing = [];

        appids.forEach(id => {
            if (regionHitFresh(bucket[id])) return;
            const shared = sweRegionHit(cc, id);
            if (shared) { bucket[id] = Object.assign({}, shared, { ts: nowMs() }); return; }
            missing.push(id);
        });

        if (missing.length) {
            const got = await getItems(missing, cc);
            missing.forEach(id => {
                const it = got[id];
                if (!it) { bucket[id] = { ts: nowMs(), bad: 'error' }; return; }
                bucket[id] = {
                    ts: nowMs(),
                    amount: it.final,
                    regular: it.regular,
                    currency: curOfText(it.formatted) || (REGION_INFO[cc] ? REGION_INFO[cc].cur : ''),
                    cut: it.pct,
                    free: it.free,
                    endTs: it.endTs,
                    packageid: it.packageid,
                };
            });
            saveRegionCache(cache);
        }
        return bucket;
    }

    /** ITAD：appid → 史低（需要用户自己的免费 API key） */
    async function itadLows(appids) {
        const key = settings.itadKey;
        if (!key || !settings.showItad) return {};
        const cache = gmGet(CFG.ITAD_CACHE_KEY, null) || {};
        const out = {};
        const need = [];
        appids.forEach(id => {
            const hit = cache[id];
            if (hit && (nowMs() - hit.ts) < CFG.ITAD_TTL) out[id] = hit;
            else need.push(id);
        });
        for (const id of need) {
            try {
                const lookUrl = CFG.ITAD_LOOKUP + '?key=' + encodeURIComponent(key) + '&shop=steam&gameid=' + encodeURIComponent(String(id));
                const look = await gmJson(lookUrl, 15000);
                const firstKey = look && look.data && Object.keys(look.data)[0];
                if (!firstKey) { cache[id] = { ts: nowMs(), none: true }; continue; }
                const plain = (look.data[firstKey] && look.data[firstKey].plain) || firstKey;
                const lowUrl = CFG.ITAD_LOWEST + '?key=' + encodeURIComponent(key) + '&plains=' + encodeURIComponent(plain) + '&region=us&country=US';
                const low = await gmJson(lowUrl, 15000);
                const rec = low && low.data && low.data[plain];
                const price = Number(rec && rec.price);
                if (!isFinite(price) || price <= 0) { cache[id] = { ts: nowMs(), none: true }; continue; }
                const cur = String((rec && rec.currency) || 'USD').toUpperCase();
                cache[id] = { ts: nowMs(), price: price, currency: cur, plain: plain };
                out[id] = cache[id];
            } catch (e) {
                log('itad failed', id, e);
                cache[id] = { ts: nowMs(), none: true, err: String(e && e.message || e) };
            }
        }
        gmSet(CFG.ITAD_CACHE_KEY, cache);
        return out;
    }

    /**
     * v1.8.0 零 Key 史低兑底：CheapShark 免费全店史低（USD，与 ITAD region=us 同口径）。
     * 两步：?steamAppID= → gameID → ?id= → cheapestPriceEver。
     * 必须带描述性 User-Agent（否则 400）；6h GM 缓存；失败记 none 不重试。
     */
    async function csLows(appids) {
        if (!settings.showItad) return {};
        const cache = gmGet(CFG.CS_CACHE_KEY, null) || {};
        const out = {};
        const need = [];
        appids.forEach(id => {
            const hit = cache[id];
            if (hit && (nowMs() - hit.ts) < CFG.ITAD_TTL) { if (!hit.none) out[id] = hit; }
            else need.push(id);
        });
        const UA = { 'User-Agent': 'SteamCartEnhanced/' + VERSION + ' (userscript; +https://github.com/steamplus-kit/steam-scriptcat-scripts)' };
        for (const id of need) {
            try {
                const look = await gmJson(CFG.CS_LOOKUP + encodeURIComponent(String(id)), 15000, UA);
                const gid = Core.low.csGameId(look);
                if (!gid) { cache[id] = { ts: nowMs(), none: true }; continue; }
                const game = await gmJson(CFG.CS_GAME + encodeURIComponent(gid), 15000, UA);
                const low = Core.low.csLow(game);
                if (!low) { cache[id] = { ts: nowMs(), none: true }; continue; }
                cache[id] = { ts: nowMs(), price: low.price, currency: low.currency, src: 'cs' };
                out[id] = cache[id];
            } catch (e) {
                log('cheapshark failed', id, e);
                cache[id] = { ts: nowMs(), none: true, err: String(e && e.message || e) };
            }
            await sleep(150); // 免费接口礼貌限流
        }
        gmSet(CFG.CS_CACHE_KEY, cache);
        return out;
    }

    /* =================================================================
     * §8 行内渲染
     * ================================================================= */

    const CSS = `
        /* -----------------------------------------------------------------
         * 视觉：贴着 Steam 商店的底色与控件习惯走（#1b2838 / #16202d、3px 圆角、
         * 实心色块、绿色主按钮、折扣标签式的徽标），不用毛玻璃 / 紫蓝渐变 / emoji 图标。
         * ----------------------------------------------------------------- */
        .sce-cny {
            display: inline-block; margin-left: 6px; font-size: 12px; font-weight: 400;
            color: #9fb4c7; white-space: nowrap; vertical-align: baseline;
            font-variant-numeric: tabular-nums; cursor: help;
        }
        .sce-cny.is-orig { color: #738895; }
        .sce-cny.is-pending { color: #6b7a89; }
        .sce-tags, .sce-links {
            display: block; flex: 0 0 100%; width: 100%; max-width: 100%;
            box-sizing: border-box; margin-top: 4px; font-size: 11px; line-height: 1.8;
            text-align: right; /* 价格在右列是右对齐的，增强行跟着右对齐才贴得住 */
        }
        /* 徽标沿用 Steam 折扣标签的样子：实心底色 + 同色系浅字，2px 圆角，无描边 */
        .sce-tag {
            display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 2px;
            font-size: 11px; line-height: 17px; font-weight: 500; white-space: nowrap;
            background: #2a3f5a; color: #c6d4df; vertical-align: middle;
        }
        .sce-tag.is-dl { background: #2f4a63; color: #b8cede; }
        .sce-tag.is-dl.is-soon { background: #5a4d1e; color: #f0c650; }
        .sce-tag.is-dl.is-urgent { background: #6b2b2b; color: #ff9a9a; }
        .sce-tag.is-low { background: #4c6b22; color: #bbee44; }
        .sce-tag.is-near { background: #3a4f24; color: #a9c46a; }
        .sce-tag.is-wait { background: #6b2b2b; color: #ff9a9a; }
        .sce-tag.is-reg { background: #2a3f5a; color: #b8c9d9; }
        .sce-tag.is-own { background: #2f4d63; color: #8fc3e8; }
        .sce-tag.sce-owned { background: #3a4a5a; color: #b0c4d6; }
        /* v1.4.0：卖卡回血（steam.tools 快照折算，非实时） */
        .sce-tag.is-card-roi { background: #2f5a3a; color: #8fd3a7; }
        .sce-tag.is-best { background: #4c6b22; color: #bbee44; }
        .sce-chip {
            display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 2px;
            font-size: 11px; line-height: 17px; white-space: nowrap;
            border: 1px solid #3a5674; background: transparent; color: #a3b8c9;
            text-decoration: none; cursor: pointer;
        }
        .sce-chip:hover { color: #fff; border-color: #66c0f4; }
        .sce-shelve-btn {
            margin: 0 6px; padding: 1px 8px; font-size: 11px; line-height: 16px; cursor: pointer;
            border-radius: 3px; border: 1px solid #000;
            background: rgba(42,71,94,.9); color: #c6d4df; font-family: inherit;
            text-shadow: 1px 1px 0 rgba(0,0,0,.4); box-shadow: inset 0 1px 0 rgba(255,255,255,.1);
        }
        .sce-shelve-btn:hover { background: #3a5f82; color: #fff; }
        .sce-shelve-btn[disabled] { opacity: .45; cursor: not-allowed; }

        /* ---- 浮动面板 ---- */
        .sce-panel {
            position: fixed; right: 16px; bottom: 16px; z-index: 2147483000;
            width: ${CFG.PANEL_W}px; max-width: calc(100vw - 24px); max-height: 74vh;
            display: flex; flex-direction: column; overflow: hidden;
            color: #c6d4df; background: #1b2838;
            border: 1px solid #0d1520; border-radius: 4px;
            box-shadow: 0 0 12px rgba(0,0,0,.7);
            font: 13px/1.5 "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        .sce-panel.is-collapsed { max-height: none; }
        .sce-panel.is-collapsed .sce-panel-body, .sce-panel.is-collapsed .sce-tabs { display: none; }
        .sce-head {
            flex: 0 0 auto; /* 不参与 flex 收缩，否则被长正文挤压 */
            display: flex; align-items: center; gap: 8px; padding: 8px 10px 8px 12px;
            background: #16202d; border-bottom: 1px solid #0d1520;
        }
        .sce-head-title { font-size: 14px; font-weight: 700; color: #fff; flex: 1; letter-spacing: .2px; }
        .sce-head-sub { font-size: 12px; color: #8ba6b6; }
        .sce-head-btn {
            border: 1px solid #000; border-radius: 3px; background: rgba(42,71,94,.9); color: #c6d4df;
            cursor: pointer; font: inherit; font-size: 12px; line-height: 18px; padding: 1px 9px;
            text-shadow: 1px 1px 0 rgba(0,0,0,.4); box-shadow: inset 0 1px 0 rgba(255,255,255,.1);
        }
        .sce-head-btn:hover { background: #3a5f82; color: #fff; }
        /* flex:0 0 auto 不可省：overflow-x:auto 会把 flex 最小高度归零，
           正文超长时 tabs 会被压到半截（v1.7.1 修复）。
           v1.8.0：改换行 —— 横向滚动会把「批量」页签藏出可视区，用户根本不知道有这功能 */
        .sce-tabs { flex: 0 0 auto; display: flex; flex-wrap: wrap; padding: 6px 8px 0; background: #16202d; border-bottom: 1px solid #0d1520; }
        .sce-tab {
            flex: 0 0 auto; margin-left: 2px;
            border: 0; border-bottom: 2px solid transparent; background: transparent; color: #8ba6b6;
            cursor: pointer; font: inherit; font-size: 12px; font-weight: 500; padding: 4px 10px 5px;
            border-radius: 3px 3px 0 0;
        }
        .sce-tab:hover { color: #c6d4df; }
        .sce-tab.is-active { color: #fff; background: #1b2838; border-bottom-color: #66c0f4; }
        .sce-tab .sce-badge {
            display: inline-block; min-width: 16px; padding: 0 4px; margin-left: 5px;
            border-radius: 2px; font-size: 10px; font-weight: 700; line-height: 15px; text-align: center;
            background: #3a5f82; color: #fff; font-variant-numeric: tabular-nums; vertical-align: 1px;
        }
        .sce-panel-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 10px 12px 12px; }
        .sce-panel-body::-webkit-scrollbar { width: 10px; background: #0d1520; }
        .sce-panel-body::-webkit-scrollbar-thumb { background: #3a5f82; border: 1px solid #0d1520; }
        .sce-sec { margin: 0 0 12px; }
        .sce-sec-title {
            margin: 0 0 6px; padding-bottom: 4px; font-size: 13px; font-weight: 700; color: #fff;
            border-bottom: 1px solid #2a3f5a;
        }
        /* 合计：一张账单 —— 头行是折成目标币种的大字总额，下面逐项对账 */
        .sce-total { padding: 10px 12px; margin-bottom: 8px; background: #16202d; border: 1px solid #0d1520; }
        .sce-total-label { font-size: 12px; color: #8ba6b6; }
        .sce-total-value {
            font-size: 24px; font-weight: 700; line-height: 1.25; color: #fff;
            font-variant-numeric: tabular-nums; word-break: break-all;
        }
        .sce-total-sub { margin-top: 2px; font-size: 12px; color: #8ba6b6; font-variant-numeric: tabular-nums; }
        .sce-kpi-row { background: #16202d; border: 1px solid #0d1520; padding: 4px 12px; }
        .sce-kpi {
            display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 0 10px;
            padding: 4px 0; min-width: 0;
        }
        .sce-kpi + .sce-kpi { border-top: 1px solid rgba(255,255,255,.06); }
        .sce-kpi-label { font-size: 12px; color: #8ba6b6; white-space: nowrap; }
        .sce-kpi-value {
            font-size: 14px; font-weight: 700; color: #e9eff4; font-variant-numeric: tabular-nums;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sce-kpi-value.is-accent { color: #e9eff4; }
        .sce-kpi-value.is-green { color: #bbee44; }
        .sce-kpi-value.is-amber { color: #f0c650; }
        .sce-kpi-sub { flex-basis: 100%; order: 3; font-size: 11px; color: #738895; line-height: 1.4; }
        .sce-list { display: flex; flex-direction: column; border-top: 1px solid rgba(255,255,255,.06); }
        .sce-row {
            display: flex; gap: 8px; align-items: center; padding: 6px 4px 6px 8px;
            border-bottom: 1px solid rgba(255,255,255,.06); border-left: 2px solid transparent;
        }
        .sce-row:hover { background: rgba(255,255,255,.04); border-left-color: #66c0f4; }
        .sce-row-main { flex: 1; min-width: 0; }
        .sce-row-name {
            font-size: 13px; color: #e9eff4; overflow: hidden;
            text-overflow: ellipsis; white-space: nowrap;
        }
        .sce-row-meta { font-size: 11px; color: #8ba6b6; margin-top: 1px; }
        .sce-row-side { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
        .sce-row-price { font-size: 13px; font-weight: 700; color: #e9eff4; }
        .sce-row-price.is-green { color: #bbee44; }
        .sce-row-price.is-amber { color: #f0c650; }
        .sce-row-cny { font-size: 11px; color: #8ba6b6; }
        .sce-row-act {
            border: 1px solid #000; border-radius: 3px; background: rgba(42,71,94,.9); color: #c6d4df;
            cursor: pointer; font: inherit; font-size: 11px; line-height: 18px; padding: 1px 9px;
            text-shadow: 1px 1px 0 rgba(0,0,0,.4); white-space: nowrap;
        }
        .sce-row-act:hover { background: #3a5f82; color: #fff; }
        .sce-row-act.is-danger:hover { background: #6b2b2b; color: #ffb0b0; }
        /* v1.2.2 C11：inCart 记录的「已在购物车」是状态标签，不是按钮 */
        .sce-row-act.is-static { border-color: transparent; background: transparent; color: #a3c27a; cursor: default; text-shadow: none; }
        .sce-row-act.is-static:hover { background: transparent; color: #a3c27a; }
        .sce-note { font-size: 12px; color: #8ba6b6; line-height: 1.6; }
        .sce-note b { color: #c6d4df; font-weight: 700; }
        /* 按钮：普通 = Steam 蓝灰按钮；主操作 = Steam 加购绿；危险 = 暗红 */
        .sce-btn, .sce-sel-act, .sce-sel-go, .sce-hold-btn, .sce-chk-btn {
            border: 1px solid #000; border-radius: 3px; background: rgba(42,71,94,.9); color: #c6d4df;
            padding: 4px 12px; font: inherit; font-size: 12px; cursor: pointer;
            text-shadow: 1px 1px 0 rgba(0,0,0,.4); box-shadow: inset 0 1px 0 rgba(255,255,255,.1);
            transition: background 120ms ease, color 120ms ease;
        }
        .sce-btn:hover, .sce-sel-act:hover, .sce-hold-btn:hover { background: #3a5f82; color: #fff; }
        .sce-btn[disabled], .sce-sel-act:disabled, .sce-sel-go:disabled, .sce-hold-btn:disabled, .sce-chk-btn:disabled {
            opacity: .45; cursor: not-allowed; filter: none;
        }
        .sce-btn.is-primary, .sce-sel-go, .sce-hold-btn.is-primary, .sce-chk-btn.is-primary {
            background: linear-gradient(to right, #75b022 0%, #5a8e18 60%, #497013 100%);
            border-color: #83b83f; color: #d2efa9; font-weight: 500;
        }
        .sce-btn.is-primary:hover, .sce-sel-go:hover, .sce-hold-btn.is-primary:hover, .sce-chk-btn.is-primary:hover { filter: brightness(1.12); color: #fff; }
        .sce-btn.is-danger { background: #6b2b2b; color: #ffb0b0; }
        .sce-btn.is-danger:hover { background: #8a3434; color: #fff; }
        .sce-btn-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
        .sce-field { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 6px 0; }
        .sce-field label { color: #c6d4df; font-size: 12px; }
        .sce-field input[type=text], .sce-field input[type=number], .sce-field select {
            box-sizing: border-box; max-width: 100%; background: rgba(0,0,0,.4); color: #c6d4df;
            border: 1px solid #000; border-radius: 3px; padding: 3px 6px; font: inherit;
            box-shadow: inset 0 0 3px rgba(255,255,255,.15); color-scheme: dark;
        }
        .sce-field input[type=text] { width: 170px; }
        .sce-field input[type=number] { width: 110px; }
        .sce-field select { width: 130px; }
        .sce-check { display: flex; align-items: center; gap: 8px; margin: 6px 0; color: #c6d4df; font-size: 12px; }
        .sce-check input, .sce-dry-row input, .sce-sel-wrap input[type="checkbox"] { accent-color: #66c0f4; }
        .sce-empty { padding: 24px 12px; text-align: center; color: #738895; font-size: 12px; }
        .sce-rate-line { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin: 3px 0; }
        .sce-rate-line span:first-child { color: #8ba6b6; }
        .sce-rate-line b { color: #e9eff4; font-variant-numeric: tabular-nums; }
        .sce-src { font-size: 11px; color: #738895; margin-top: 6px; line-height: 1.5; }
        .sce-src.is-warn { color: #f0c650; }

        /* ---- v1.7.0 批量管理 ---- */
        .sce-manage-text {
            width: 100%; box-sizing: border-box; min-height: 110px; max-height: 240px;
            resize: vertical; padding: 7px 9px; border-radius: 3px;
            border: 1px solid #000; background: rgba(0,0,0,.4);
            color: #c6d4df; font: 12px/1.55 Consolas, "Courier New", monospace;
            outline: none; color-scheme: dark; box-shadow: inset 0 0 3px rgba(255,255,255,.15);
        }
        .sce-manage-text:focus { border-color: #66c0f4; }
        .sce-manage-text::placeholder { color: #5c7387; }
        .sce-manage-ops { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .sce-manage-status {
            margin-top: 8px; min-height: 16px; font-size: 12px; line-height: 1.5;
            color: #c6d4df; word-break: break-all;
        }
        /* v1.8.0 dry-run 预览 / 预算护栏 / 省钱卡 */
        .sce-dry-list { max-height: 34vh; overflow-y: auto; display: flex; flex-direction: column; margin-top: 6px; border-top: 1px solid rgba(255,255,255,.06); }
        .sce-dry-row {
            display: flex; align-items: center; gap: 8px; padding: 4px 6px;
            border-bottom: 1px solid rgba(255,255,255,.06); cursor: pointer;
        }
        .sce-dry-row:hover { background: rgba(255,255,255,.04); }
        .sce-dry-row.is-checked { background: rgba(102,192,244,.08); }
        .sce-dry-row.is-owned, .sce-dry-row.is-family { opacity: .62; }
        .sce-dry-row input { flex: 0 0 auto; margin: 0; }
        .sce-dry-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
        .sce-dry-name { font-size: 13px; color: #e9eff4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sce-dry-meta { font-size: 11px; color: #8ba6b6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sce-dry-row.is-owned .sce-dry-meta { color: #66c0f4; }
        .sce-dry-row.is-family .sce-dry-meta { color: #a9c46a; }
        .sce-dry-price { flex: 0 0 auto; font-size: 12px; color: #e9eff4; font-variant-numeric: tabular-nums; white-space: nowrap; }
        .sce-budget { margin-top: 6px; font-size: 12px; line-height: 1.6; color: #8ba6b6; }
        .sce-budget.is-over { color: #ff9a9a; font-weight: 700; }
        .sce-share-card {
            white-space: pre-wrap; font-size: 12px; line-height: 1.7; padding: 8px 10px;
            border: 1px solid #2a3f5a; border-radius: 3px; background: #16202d;
        }

        /* ---- 模态 ---- */
        .sce-mask {
            position: fixed; inset: 0; z-index: 2147483600; background: rgba(3,10,18,.78);
            display: flex; align-items: center; justify-content: center; padding: 20px;
        }
        .sce-modal {
            width: 460px; max-width: 100%; max-height: 84vh; overflow: hidden;
            display: flex; flex-direction: column;
            background: #1b2838; border: 1px solid #0d1520; border-radius: 4px;
            box-shadow: 0 0 24px rgba(0,0,0,.8); color: #c6d4df;
            font: 13px/1.5 "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        .sce-modal-head {
            display: flex; align-items: center; justify-content: space-between; flex: none;
            padding: 12px 18px; border-bottom: 1px solid #0d1520; background: #16202d;
        }
        .sce-modal-head strong { font-size: 15px; font-weight: 700; color: #fff; }
        .sce-modal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 18px; }
        .sce-modal-body::-webkit-scrollbar { width: 10px; background: #0d1520; }
        .sce-modal-body::-webkit-scrollbar-thumb { background: #3a5f82; border: 1px solid #0d1520; }
        .sce-modal-foot {
            padding: 12px 18px; border-top: 1px solid #0d1520; display: flex;
            gap: 8px; align-items: center; justify-content: flex-end; flex: none;
            background: #16202d;
        }
        .sce-modal-foot-hint { margin-right: auto; color: #738895; font-size: 11px; line-height: 1.5; }
        .sce-modal-lead { color: #c6d4df; margin: 0 0 10px; }
        .sce-modal textarea {
            width: 100%; box-sizing: border-box; min-height: 130px; resize: vertical;
            background: rgba(0,0,0,.4); color: #c6d4df; border: 1px solid #000;
            border-radius: 3px; padding: 6px 8px; font: 12px/1.5 Consolas, "Courier New", monospace;
        }
        .sce-modal code { color: #66c0f4; }

        /* ---- 设置：Steam 偏好设置页的分组卡片 ---- */
        .sce-settings-modal { width: 780px; height: 720px; max-height: 88vh; }
        .sce-settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
        .sce-set-intro {
            grid-column: 1 / -1; padding: 10px 14px; border: 1px solid #2a3f5a; border-radius: 3px;
            background: #16202d; color: #a3b8c9; font-size: 12px; line-height: 1.7;
        }
        .sce-set-intro strong { display: block; color: #fff; margin-bottom: 2px; font-size: 13px; }
        .sce-set-card {
            min-width: 0; padding: 12px 16px 14px; border: 1px solid #2a3f5a;
            border-radius: 3px; background: #16202d;
        }
        .sce-set-card.is-wide { grid-column: 1 / -1; }
        .sce-set-card-title {
            display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding-bottom: 6px;
            color: #fff; font-size: 14px; font-weight: 700; border-bottom: 1px solid #2a3f5a;
        }
        .sce-set-badge {
            margin-left: auto; padding: 1px 8px; border-radius: 2px; font-size: 11px; font-weight: 500;
            color: #c6d4df; background: #2a3f5a;
        }
        .sce-set-badge.is-ready { color: #bbee44; background: #4c6b22; }
        .sce-set-desc { margin: 0 0 10px; color: #a3b8c9; font-size: 12px; line-height: 1.65; }
        .sce-set-toggle {
            display: flex; align-items: center; justify-content: space-between; gap: 12px;
            padding: 8px 0; border-top: 1px solid rgba(255,255,255,.06); cursor: pointer;
        }
        .sce-set-toggle:first-of-type { border-top: 0; }
        .sce-set-toggle-copy { min-width: 0; }
        .sce-set-toggle-copy strong { display: block; color: #e9eff4; font-size: 13px; font-weight: 500; }
        .sce-set-toggle-copy small { display: block; margin-top: 2px; color: #8ba6b6; font-size: 11px; line-height: 1.5; }
        .sce-set-switch { position: relative; display: inline-block; width: 34px; height: 18px; flex: none; }
        .sce-set-switch input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
        .sce-set-slider { position: absolute; inset: 0; border-radius: 18px; background: rgba(0,0,0,.5); border: 1px solid #000; transition: .15s; pointer-events: none; }
        .sce-set-slider::before { content: ''; position: absolute; width: 12px; height: 12px; left: 2px; top: 2px; border-radius: 50%; background: #8ba6b6; transition: .15s; }
        .sce-set-switch input:checked + .sce-set-slider { background: #4c7a1a; border-color: #83b83f; }
        .sce-set-switch input:checked + .sce-set-slider::before { transform: translateX(16px); background: #d2efa9; }
        .sce-set-switch input:focus-visible + .sce-set-slider { outline: 1px solid #66c0f4; outline-offset: 2px; }
        .sce-set-field { margin-top: 12px; }
        .sce-set-field > label { display: block; margin-bottom: 5px; color: #e9eff4; font-size: 12px; font-weight: 500; }
        .sce-set-input {
            width: 100%; box-sizing: border-box; padding: 7px 9px; border-radius: 3px;
            border: 1px solid #000; background: rgba(0,0,0,.4);
            color: #c6d4df; font-family: inherit; font-size: 12px; line-height: 1.4; outline: none; color-scheme: dark;
            box-shadow: inset 0 0 3px rgba(255,255,255,.15);
        }
        .sce-set-input:focus { border-color: #66c0f4; }
        .sce-set-input::placeholder { color: #5c7387; }
        .sce-set-hint { margin-top: 5px; color: #738895; font-size: 11px; line-height: 1.6; }
        .sce-set-keyline { display: flex; gap: 8px; align-items: stretch; }
        .sce-set-keyline .sce-set-input { flex: 1; min-width: 0; font-family: Consolas, "Courier New", monospace; }
        .sce-set-keyline .sce-btn { display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; text-decoration: none; }
        .sce-set-guide { margin-top: 12px; padding: 10px 13px; border-left: 3px solid #66c0f4; border-radius: 3px; background: rgba(0,0,0,.3); }
        .sce-set-guide strong { color: #e9eff4; font-size: 12px; }
        .sce-set-guide ol { margin: 6px 0 0; padding-left: 20px; color: #a3b8c9; font-size: 12px; line-height: 1.75; }
        .sce-set-guide a { color: #66c0f4; text-decoration: none; }
        .sce-set-guide a:hover { text-decoration: underline; }
        .sce-set-privacy { margin-top: 9px; color: #738895; font-size: 11px; line-height: 1.65; }
        .sce-set-diagnostics { display: none; margin-top: 10px; max-height: 150px; overflow: auto; white-space: pre-wrap; word-break: break-all; padding: 6px 8px; color: #a3b8c9; background: rgba(0,0,0,.3); font: 11px/1.5 Consolas, "Courier New", monospace; }
        .sce-settings-modal .sce-modal-foot .sce-btn { padding: 7px 20px; font-size: 12px; }
        @media (max-width: 640px) {
            .sce-mask { padding: 10px; }
            .sce-settings-grid { grid-template-columns: 1fr; }
            .sce-set-card.is-wide, .sce-set-intro { grid-column: auto; }
            .sce-modal-foot-hint { display: none; }
            .sce-set-keyline { flex-wrap: wrap; }
            .sce-set-keyline .sce-set-input { flex-basis: 100%; }
        }

        /* ---- Toast ---- */
        .sce-toast {
            position: fixed; bottom: 50px; left: 50%; transform: translateX(-50%) translateY(20px);
            background: #16202d; color: #fff; border: 1px solid #0d1520; border-left: 3px solid #66c0f4;
            padding: 8px 18px; border-radius: 3px; font-size: 13px; font-weight: 400;
            box-shadow: 0 0 10px rgba(0,0,0,.6); z-index: 2147483700;
            max-width: min(92vw, 560px); word-break: break-word;
            opacity: 0; pointer-events: none; transition: opacity .25s, transform .25s;
            font-family: "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        .sce-toast.is-show { opacity: 1; transform: translateX(-50%) translateY(0); pointer-events: auto; cursor: pointer; }
        .sce-toast.is-success { border-left-color: #bbee44; }
        .sce-toast.is-error { border-left-color: #e05c5c; }
        .sce-toast.is-warning { border-left-color: #f0c650; }
        .sce-toast.is-info { border-left-color: #66c0f4; }

        /* ---- 部分结算：勾选框 / 工具条 / 恢复横幅 / checkout 恢复卡 ---- */
        .sce-sel-wrap {
            display: inline-flex; align-items: flex-start; flex: none; align-self: flex-start;
            margin: 4px 8px 0 0; cursor: pointer; vertical-align: top;
        }
        /* 兜底：行盒是多列网格时勾选框绝对定位，不额外占一格 */
        .sce-sel-wrap.sce-sel-wrap-abs { position: absolute; left: 4px; top: 4px; z-index: 2; margin: 0; }
        .sce-sel-wrap input[type="checkbox"] { width: 15px; height: 15px; cursor: pointer; }
        .sce-sel-wrap input[type="checkbox"]:disabled { cursor: not-allowed; opacity: .45; }
        #sce-selbar {
            display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
            box-sizing: border-box; flex: 0 0 auto; align-self: stretch; width: auto;
            margin: 8px 0 12px; padding: 8px 12px;
            background: #16202d; border: 1px solid #0d1520; border-radius: 3px; font-size: 13px; color: #c6d4df;
            font-family: "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        .sce-sel-label { font-weight: 700; color: #fff; margin-right: 4px; }
        .sce-sel-total { color: #e9eff4; font-weight: 700; font-variant-numeric: tabular-nums; margin: 0 4px; }
        #sce-holdbar, #sce-chk-restore {
            background: #16202d; border: 1px solid #0d1520; border-radius: 3px;
            color: #c6d4df; font-size: 13px; box-shadow: 0 0 12px rgba(0,0,0,.6);
            font-family: "Motiva Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif;
        }
        #sce-holdbar {
            position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
            display: flex; align-items: center; gap: 10px; z-index: 2147483600;
            padding: 10px 16px; max-width: min(92vw, 760px);
        }
        .sce-hold-txt b { color: #fff; }
        #sce-chk-restore {
            position: fixed; bottom: 22px; right: 22px; z-index: 2147483600;
            padding: 14px 18px; max-width: min(92vw, 460px);
        }
        .sce-chk-title b { color: #fff; }
        .sce-chk-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; align-items: flex-start; }
        .sce-chk-link { color: #66c0f4; font-size: 12px; text-decoration: none; }
        .sce-chk-link:hover { text-decoration: underline; }
    `;

    let toastTimer = 0;
    function toast(msg, type, ms) {
        let el = document.getElementById('sce-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'sce-toast';
            el.className = 'sce-toast';
            el.setAttribute('data-sce-plugin-ui', '1');
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            el.title = IS_ZH ? '点击关闭提示' : 'Click to dismiss';
            el.addEventListener('click', () => {
                clearTimeout(toastTimer);
                toastTimer = 0;
                el.className = 'sce-toast';
            });
            (document.body || document.documentElement).appendChild(el);
        }
        el.className = 'sce-toast is-show' + (type ? ' is-' + type : '');
        el.textContent = msg;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.className = 'sce-toast' + (type ? ' is-' + type : ''); }, ms || 2600);
    }

    /* =================================================================
     * §9 模态 / 确认
     * ================================================================= */

    const modalStack = [];
    function showModal(opts) {
        const prevFocus = typeof document.activeElement !== 'undefined' ? document.activeElement : null;
        const mask = document.createElement('div');
        mask.className = 'sce-mask';
        mask.setAttribute('data-sce-plugin-ui', '1');
        mask.setAttribute('data-sglv-plugin-ui', '1');
        const buttons = (opts.buttons || []).map((b, i) =>
            `<button class="sce-btn${b.primary ? ' is-primary' : ''}${b.danger ? ' is-danger' : ''}" data-sce-bi="${i}">${esc(b.label)}</button>`
        ).join('');
        const closeTip = IS_ZH ? '关闭（Esc）' : 'Close (Esc)';
        mask.innerHTML =
            `<div class="sce-modal${opts.className ? ' ' + esc(opts.className) : ''}" role="dialog" aria-modal="true">
                <div class="sce-modal-head"><strong>${esc(opts.title || '')}</strong><button type="button" class="sce-head-btn" data-sce-close="1" title="${esc(closeTip)}" aria-label="${esc(closeTip)}">✕</button></div>
                <div class="sce-modal-body">${opts.body || ''}</div>
                ${buttons ? `<div class="sce-modal-foot">${opts.footerHint ? `<span class="sce-modal-foot-hint">${esc(opts.footerHint)}</span>` : ''}${buttons}</div>` : ''}
            </div>`;
        (document.body || document.documentElement).appendChild(mask);
        const allowEsc = opts.escClose !== false && opts.maskClose !== false;
        const entry = { mask: mask, close: null };
        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            window.removeEventListener('keydown', onModalKey, true);
            const idx = modalStack.indexOf(entry);
            if (idx >= 0) modalStack.splice(idx, 1);
            try { mask.remove(); } catch (e) { /* ignore */ }
            try {
                if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected !== false) {
                    prevFocus.focus({ preventScroll: true });
                }
            } catch (e) { /* ignore */ }
            if (opts.onClose) opts.onClose();
        };
        // window 捕获阶段拦截 Esc：只关最上层弹窗，且不再冒泡去触发背后的面板快捷键。
        // maskClose:false（如进行中的结算/恢复任务）默认同样禁止 Esc 关闭，可用 escClose:true 显式放开。
        function onModalKey(e) {
            if (!allowEsc || e.key !== 'Escape') return;
            if (modalStack[modalStack.length - 1] !== entry) return;
            e.preventDefault();
            e.stopPropagation();
            close();
        }
        entry.close = close;
        modalStack.push(entry);
        window.addEventListener('keydown', onModalKey, true);
        mask.addEventListener('click', (e) => {
            if (e.target === mask && opts.maskClose !== false) close();
            const bi = e.target.getAttribute && e.target.getAttribute('data-sce-bi');
            if (bi != null) {
                const b = (opts.buttons || [])[Number(bi)];
                // 先执行回调再关闭：保存回调需要读取仍在文档中的表单。
                // 返回 false 时保留弹窗，供输入校验失败后继续修改。
                const result = b && b.act ? b.act() : undefined;
                if (result !== false) close();
            }
            if (e.target.getAttribute && e.target.getAttribute('data-sce-close')) close();
        });
        try {
            const closeBtn = mask.querySelector('[data-sce-close]');
            if (closeBtn && closeBtn.focus) closeBtn.focus({ preventScroll: true });
        } catch (e) { /* ignore */ }
        return { close: close, root: mask };
    }

    function showConfirm(title, lead, okLabel, act) {
        return new Promise((resolve) => {
            let done = false;
            const m = showModal({
                title: title,
                body: `<p class="sce-modal-lead">${lead}</p>`,
                buttons: [
                    { label: t('取消', 'Cancel') },
                    { label: okLabel || t('确认', 'OK'), primary: true, act: () => { done = true; resolve(true); if (act) act(); } },
                ],
                onClose: () => { if (!done) resolve(false); },
            });
            return m;
        });
    }

    /* =================================================================
     * §10 暂存箱（与 SGLV 共用 sce_cart_shelf_v1）
     *
     * 契约见 docs/CONTRACT.md：
     *   C1 key 必须是 sce_cart_shelf_v1
     *   C2 每条记录必须有 id
     *   C3 必须有 appid/bundleid/packageid 之一，或 appids 非空
     *   C4 kind 只能是 app/bundle/package
     *   C5 三个 id 字段互斥
     *   C6 不写 items/days/tab 之外的顶层键
     *   C7 写回时保留 days/tab
     *   C8 扩展字段只能挂记录级
     *   C9 行内按钮 class 必须是 sce-shelve-btn（SGLV 见它就跳过，不会出现双按钮）
     *   C10 注入的 DOM 打 data-sglv-plugin-ui 标记
     * ================================================================= */

    function readShelfRaw() {
        const raw = lsGet(CFG.SHELF_KEY, null);
        return (raw && typeof raw === 'object') ? raw : {};
    }

    /** 读互通桶（SCE 口径：只要有 id 且能认出购买项 —— 与 SGLV 的 sceAcceptable 镜像） */
    function readShelf() {
        return Core.shelf.items(readShelfRaw());
    }

    /** 写互通桶：保留顶层键（days/tab），只替换 items */
    function writeShelf(items) {
        const payload = Core.shelf.merge(readShelfRaw(), items.slice(0, CFG.MAX_ITEMS));
        return lsSet(CFG.SHELF_KEY, payload);
    }

    function sameTarget(a, b) { return Core.shelf.sameTarget(a, b); }

    function newShelfId() { return Core.shelf.newId(nowMs(), Math.random()); }

    /** 从购物车行构造一条暂存箱记录 */
    function buildShelfRecord(row) {
        const ids = { appid: null, bundleid: null, packageid: null };
        let kind = 'app';
        if (row.bundleid) { kind = 'bundle'; ids.bundleid = row.bundleid; }
        else if (row.packageid) { kind = 'package'; ids.packageid = row.packageid; }
        else { kind = 'app'; ids.appid = row.appid; }

        const names = {};
        (row.appids || []).forEach(id => { names[id] = row.title; });

        const endTsMap = {};
        if (row.enrich && row.enrich.endTs) {
            (row.appids || []).forEach(id => { endTsMap[id] = row.enrich.endTs; });
        }

        const rec = {
            id: newShelfId(),
            kind: kind,
            appid: ids.appid,
            bundleid: ids.bundleid,
            packageid: ids.packageid,
            appids: (row.appids || []).slice(),
            names: names,
            displayName: row.title,
            targetName: row.title,
            targetHow: kind === 'bundle' ? t('整包 bundle，内容与购物车里那一项一致', 'Bundle, same contents as the cart line')
                : kind === 'package' ? t('购买包 package，内容与购物车里那一项一致', 'Package, same contents as the cart line')
                    : t('单个商品，恢复时按商店当前购买项', 'Single app; restored with the current purchase option'),
            lineItemId: row.lineItemId || null,
            endTsMap: endTsMap,
            endTs: (row.enrich && row.enrich.endTs) || 0,
            pct: row.pct || 0,
            count: (row.appids || []).length || 1,
            price: row.finalAmount != null ? row.finalAmount : 0,
            currency: cartState.cur || '',
            addedAt: nowMs(),
            removedAt: nowMs(),
            restoredAt: 0,
            lastError: null,
            steamid: currentSteamId(),
            source: 'cart',
            origin: 'sce',
            // C11：从购物车「移除」后写出的记录，语义必然是已暂存
            state: 'shelved',
            legacy: false,
            tags: [],
            note: '',
            url: '',
        };
        // 归一化在核心库里做：保证三件套互斥、字段齐全（SGLV 那边会照单全收）
        return Core.shelf.normalize(rec);
    }

    /** 当前账号 steamid（拿不到就留空，跨账号保护随之失效） */
    function currentSteamId() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            const p = w.g_rgProfileParams || w.g_rgAccountInfo;
            if (p && (p.steamid || p.steamID)) return String(p.steamid || p.steamID);
        } catch (e) { /* ignore */ }
        try {
            const m = String(document.cookie || '').match(/steamID\s?=\s?("?)([0-9]+)/);
            if (m) return m[2];
        } catch (e) { /* ignore */ }
        return '';
    }

    /** 暂存一行（点 Steam 自己的「移除」按钮 —— 没有官方移除 API，点击后必须验证行真的没了） */
    async function shelveRow(row) {
        if (!row.removeEl) {
            toast(t('这一行找不到「移除」按钮，无法暂存', 'Cannot find the remove control on this line'), 'warning');
            return false;
        }
        const rec = buildShelfRecord(row);
        const rowEl = row.rowEl;
        const items = readShelf();
        // 同目标去重：SGLV 也写过的话，以信息更全的这条为准
        const kept = items.filter(it => !sameTarget(it, rec));
        kept.unshift(rec);
        row.removeEl.click();
        // 等行真的从 DOM 消失（React 异步卸载）。没消失说明 Steam 没接受这次移除，
        // 此时写记录会让暂存箱与购物车对不上账 —— 宁可不写并上报。
        const gone = await waitFor(() => !rowEl.isConnected, 10000, 250);
        if (!gone) {
            kept.shift(); // 回滚这条没被证实的记录
            log('shelveRow: remove not confirmed for', rec.id);
            toast(t('移除未被确认，这条没有暂存', 'Removal was not confirmed; item not stashed'), 'warning');
            return false;
        }
        writeShelf(kept);
        return true;
    }

    /** 批量暂存整车 */
    async function shelveAll() {
        const rows = cartState.rows;
        if (!rows.length) { toast(t('购物车是空的', 'The cart is empty'), 'warning'); return; }
        const ok = await showConfirm(
            t('暂存整台购物车', 'Stash the whole cart'),
            t('将把购物车里的 ', 'Moves ') + `<b>${rows.length}</b> ` + t('项移出购物车并存入暂存箱（会点 Steam 自己的「移除」按钮）。', 'items out of the cart into the shelf (by clicking Steam’s own remove buttons).'),
            t('确认暂存', 'Stash'), async () => {
                let done = 0;
                for (const row of rows) {
                    if (await shelveRow(row)) done++;
                    await sleep(CFG.STEP_MS);
                }
                toast(done ? t('已暂存 ', 'Stashed ') + done + t(' 项', ' items') : t('没有暂存成功', 'Nothing was stashed'), done ? 'success' : 'warning');
                setTimeout(() => location.reload(), 600);
            });
        return ok;
    }

    /** 恢复到购物车（同源 addtocart，不需要 token） */
    async function restoreItem(rec) {
        let kind = rec.kind;
        let id = null;
        if (kind === 'bundle') {
            id = rec.bundleid;
        } else if (kind === 'package') {
            id = rec.packageid;
        } else {
            // 单品：先查它当前的购买项（Steam 的加购要 subid/bundleid，不是 appid）
            const appid = rec.appid || (rec.appids && rec.appids[0]);
            if (!appid) return { ok: false, err: t('记录里没有 appid', 'Record has no appid') };
            const got = await getItems([appid], cartState.regionCc || 'US');
            // v1.8.3：购买项可能是 bundle（只认 packageid 会静默丢项，真机事故：Horizon）
            const p = Core.cart.appPurchase(got[appid]);
            if (!p) return { ok: false, err: t('Steam 没有返回购买项', 'Steam returned no purchase option') };
            id = p.id;
            kind = p.kind;
        }
        if (!id) return { ok: false, err: t('记录里没有购买项 id', 'Record has no purchase id') };
        const r = await addToCart({ kind: kind, id: id });
        return { ok: r.ok, err: r.err || (r.data && r.data.message) || '' };
    }

    /** 暂存箱：删除一条 */
    function removeShelfItem(id) {
        const items = readShelf().filter(it => it.id !== id);
        writeShelf(items);
        renderPanel();
    }

    /* =================================================================
     * §10b 部分结算（勾选列 + 批次暂存 + 一键恢复）
     * =================================================================
     * 流水线：勾选要买的项 → 点「跳转至支付」→ 未勾选项**先存批次**（GM 存储，
     * checkout 域与 store 域 localStorage 不共享）→ 逐个点移除并验证行消失 →
     * 放行原生结算。结算结果页（checkout 域）出示「一键恢复」。
     * 批次 30 分钟 TTL：超时后横幅不再骚扰，但 v1.8.1 起过期批次迁进暂存箱，绝不静默丢。
     * 勾选状态 map 的语义：缺失 = 勾选（默认全选），key 用行稳定身份。
     * ================================================================= */

    const CHECKOUT_RE = /^(跳转至支付|Continue to payment|Purchase|Checkout)\s*$/i;
    const CHECKOUT_LINK_SEL = 'a[href*="checkout.steampowered.com/checkout"]';
    const REMOVE_ALL_RE = /^(移除所有项目|Remove all items|Remove all)\s*$/i;

    let checkoutSel = null;   // { map } 勾选状态（内存）
    let partialWired = false; // 劫持监听只挂一次

    /* ---- 批次（hold）读写：必须走 GM 存储 ---- */

    function readHold() {
        const raw = gmGet(CFG.HOLD_KEY, []);
        return Core.hold.validBatches(Array.isArray(raw) ? raw : [], nowMs());
    }
    function writeHold(batches) { gmSet(CFG.HOLD_KEY, batches); }

    /** v1.8.1：过期批次绝不能静默丢 —— 迁进暂存箱（localStorage 互通桶，永久可见可恢复）。
     *  只在 store 域跑：checkout 域的 localStorage 与暂存箱不是同一个桶。
     *  必须在 applyHoldBanner 之前调（横幅只读新鲜批次）。 */
    function migrateExpiredHolds() {
        const raw = gmGet(CFG.HOLD_KEY, []);
        const split = Core.hold.splitExpired(Array.isArray(raw) ? raw : [], nowMs());
        if (!split.expired.length) return 0;
        let items = readShelf();
        let moved = 0;
        split.expired.forEach(b => {
            (b.items || []).forEach(it => {
                const rec = Core.hold.toShelfRecord(it, nowMs());
                if (!rec) return;
                items = items.filter(x => !sameTarget(x, rec));
                items.unshift(rec);
                moved++;
            });
        });
        writeShelf(items);
        writeHold(split.fresh);
        if (moved) toast(t('上次结算暂存已过期，', 'Last checkout stash expired; ') + moved + t(' 项已转入暂存箱（可随时恢复）', ' item(s) moved to the shelf'), 'info');
        return moved;
    }

    /** v1.8.1：暂存箱记录状态与实际购物车对账（C11）：
     *  项在车里 → inCart（面板不显示「恢复」）；已移出 → shelved。只在有变化时写回。 */
    function reconcileShelfStates() {
        const items = readShelf();
        if (!items.length) return;
        const present = {};
        presentKeysOfRows().forEach(k => { present[k] = 1; });
        let changed = false;
        items.forEach(rec => {
            const key = rec.bundleid ? Core.hold.itemKey('bundle', rec.bundleid)
                : rec.packageid ? Core.hold.itemKey('package', rec.packageid)
                    : rec.appid ? Core.hold.itemKey('app', rec.appid) : '';
            const want = (key && present[key]) ? 'inCart' : 'shelved';
            if (Core.shelf.stateOf(rec) !== want) { rec.state = want; changed = true; }
        });
        if (changed) writeShelf(items);
    }

    /* ---- 勾选状态读写 ---- */

    function readSelState() {
        const raw = gmGet(CFG.SEL_KEY, null);
        if (raw && raw.map && typeof raw.map === 'object' && (nowMs() - (Number(raw.ts) || 0)) < CFG.HOLD_TTL) {
            return { map: raw.map };
        }
        return null;
    }
    function writeSelState(map) { gmSet(CFG.SEL_KEY, { map: map || {}, ts: nowMs() }); }
    function clearSelState() { gmSet(CFG.SEL_KEY, { map: {}, ts: 0 }); }

    function selMap() { return checkoutSel ? checkoutSel.map : {}; }
    function rowKeyOfSel(r) { return rowKeyOf(r); }
    function isSelectedRow(r) {
        const k = rowKeyOfSel(r);
        return k ? Core.sel.isSelected(selMap(), k) : true; // 无稳定 key 的行默认勾选，不参与暂存
    }
    function selSummary() {
        const sel = [], unsel = [];
        let selCents = 0;
        cartState.rows.forEach(r => {
            if (isSelectedRow(r)) {
                sel.push(r);
                if (r.finalAmount != null) selCents += Math.round(r.finalAmount * 100);
            } else unsel.push(r);
        });
        return { sel: sel, unsel: unsel, selCents: selCents };
    }

    /* ---- 行盒 / 工具条落点 ----
     * scanCartRows 给出的是「含商品链接 + 一个移除控件」的最小祖先，
     * 在 2026-12 的购物车页里这**不是整行**，而是行内的信息列（标题 + 价格 + 移除都在里面）。
     * 直接把工具条插进 rowEl 的父节点，就会变成横向 flex 的额外一列 ——
     * 工具条被拉成一根高柱、信息列被挤窄（v1.3.0 实测事故）。
     * 因此：向上找最近的**纵向堆叠**祖先当宿主，行盒取该宿主下的那一层子节点。
     * ------------------------------------------------------------------ */

    /** 容器是否纵向堆叠（块级 / 纵向 flex / 单列 grid）—— 只有这类容器才放得下整行横条 */
    function isVerticalFlow(el) {
        if (!el || el.nodeType !== 1) return false;
        let cs = null;
        try { cs = getComputedStyle(el); } catch (e) { return false; }
        if (!cs) return false;
        const d = String(cs.display || '').toLowerCase();
        // table 系列不收：div 插进 table 会被浏览器提出去
        if (d === 'block' || d === 'flow-root' || d === 'list-item') return true;
        if (d === 'flex' || d === 'inline-flex') return /column/.test(String(cs.flexDirection || ''));
        if (d === 'grid' || d === 'inline-grid') {
            const cols = String(cs.gridTemplateColumns || '').trim();
            return !cols || cols.split(/\s+/).filter(Boolean).length <= 1;
        }
        return false;
    }

    /** 行盒（整行 DOM 根）+ 工具条宿主 { box, host }；结果缓存在行对象上 */
    function resolveRowBox(row) {
        if (row._box && row._box.box && row._box.box.isConnected) return row._box;
        if (!row.rowEl) return null;
        let n = row.rowEl;
        let found = null;
        for (let i = 0; i < 12 && n && n !== document.body && n !== document.documentElement; i++) {
            const p = n.parentElement;
            if (!p || p === document.body || p === document.documentElement) break;
            if (p.hasAttribute && (p.hasAttribute('data-sce-owned') || p.hasAttribute('data-sce-plugin-ui'))) break;
            if (isVerticalFlow(p)) { found = { box: n, host: p }; break; }
            n = p;
        }
        row._box = found || { box: n || row.rowEl, host: (n || row.rowEl).parentElement };
        return row._box;
    }

    /** 勾选框挂载：网格多列时改绝对定位，避免多插一格把整行格子挤错位 */
    function mountSelCheckbox(box, wrap) {
        let cs = null;
        try { cs = getComputedStyle(box); } catch (e) { cs = null; }
        const d = cs ? String(cs.display || '').toLowerCase() : '';
        const cols = cs ? String(cs.gridTemplateColumns || '').trim() : '';
        const multiColGrid = (d === 'grid' || d === 'inline-grid') && cols && cols.split(/\s+/).filter(Boolean).length > 1;
        if (multiColGrid) {
            if (cs.position === 'static') box.style.position = 'relative';
            wrap.classList.add('sce-sel-wrap-abs');
            box.appendChild(wrap);
            return;
        }
        box.insertBefore(wrap, box.firstChild);
    }

    /* ---- 行内勾选框 ---- */

    function ensureSelCheckbox(row) {
        if (!row.rowEl || !row.rowEl.isConnected) return;
        const anchor = resolveRowBox(row);
        const box = (anchor && anchor.box && anchor.box.isConnected) ? anchor.box : row.rowEl;
        const k = rowKeyOfSel(row);
        let cb = box.querySelector('.sce-sel-check') || row.rowEl.querySelector('.sce-sel-check');
        if (cb) {
            const want = k ? Core.sel.isSelected(selMap(), k) : true;
            if (cb.checked !== want) cb.checked = want;
            return;
        }
        const wrap = document.createElement('label');
        wrap.className = 'sce-sel-wrap';
        wrap.setAttribute('data-sce-owned', '1');
        wrap.title = t('勾选 = 参加本次结算；取消勾选的项会先存入批次，结算后可一键恢复',
            'Checked items are checked out. Unchecked ones are stashed to a batch and can be restored after payment.');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.className = 'sce-sel-check';
        input.checked = k ? Core.sel.isSelected(selMap(), k) : true;
        if (!k) { input.disabled = true; input.title = t('这一行识别不出稳定身份，无法参与部分结算', 'No stable identity for this line; partial checkout unavailable'); }
        input.addEventListener('change', () => {
            if (!k) return;
            checkoutSel = checkoutSel || { map: {} };
            checkoutSel.map = Core.sel.toggle(checkoutSel.map, k, input.checked);
            writeSelState(checkoutSel.map);
            updateSelBar();
        });
        wrap.appendChild(input);
        mountSelCheckbox(box, wrap);
    }

    /* ---- 勾选工具条 ---- */

    function removeSelBar() {
        const bar = document.getElementById('sce-selbar');
        if (bar) bar.remove();
    }

    function ensureSelBar() {
        // 清掉已不在购物车里的勾选状态，防止 map 无限膨胀
        if (checkoutSel) checkoutSel.map = Core.sel.prune(checkoutSel.map, cartState.rows.map(rowKeyOfSel).filter(Boolean));
        if (!cartState.rows.length) { removeSelBar(); return; }
        const anchor = resolveRowBox(cartState.rows[0]);
        const host = anchor && anchor.host;
        const before = anchor && anchor.box;
        if (!host || !before || !host.isConnected || !before.isConnected) { removeSelBar(); return; }
        let bar = document.getElementById('sce-selbar');
        if (bar && !bar.isConnected) bar = null;
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'sce-selbar';
            bar.setAttribute('data-sce-owned', '1');
            bar.setAttribute('data-sglv-plugin-ui', '1');
            bar.innerHTML =
                '<span class="sce-sel-label">' + esc(t('部分结算', 'Partial checkout')) + '</span>' +
                '<button type="button" class="sce-sel-act" data-sce-selact="all">' + esc(t('全选', 'All')) + '</button>' +
                '<button type="button" class="sce-sel-act" data-sce-selact="none">' + esc(t('全不选', 'None')) + '</button>' +
                '<button type="button" class="sce-sel-act" data-sce-selact="invert">' + esc(t('反选', 'Invert')) + '</button>' +
                '<button type="button" class="sce-sel-act" data-sce-selact="pct80" title="' + esc(t('勾选所有 ≥80% 折扣的项（深度折扣直接买），其余取消勾选留到以后', 'Check items with ≥80% discount (buy the deep deals now), uncheck the rest')) + '">≥80%</button>' +
                '<span class="sce-sel-total"></span>' +
                '<button type="button" class="sce-sel-go" data-sce-selact="checkout">' + esc(t('结算所选', 'Pay selected')) + '</button>';
            bar.addEventListener('click', (e) => {
                const act = e.target && e.target.getAttribute && e.target.getAttribute('data-sce-selact');
                if (!act) return;
                e.preventDefault();
                if (act === 'all') bulkSel(true);
                else if (act === 'none') bulkSel(false);
                else if (act === 'invert') invertSel();
                else if (act === 'pct80') selectByPct(80);
                else if (act === 'checkout') paySelected();
            });
        }
        // React 重绘后容器可能换了：落点不对就搬回去
        if (bar.parentElement !== host || bar.nextElementSibling !== before) host.insertBefore(bar, before);
        updateSelBar();
    }

    function bulkSel(checked) {
        checkoutSel = { map: Core.sel.bulk(selMap(), cartState.rows.map(rowKeyOfSel).filter(Boolean), checked) };
        writeSelState(checkoutSel.map);
        cartState.rows.forEach(r => {
            const el = r.rowEl && r.rowEl.querySelector('.sce-sel-check');
            if (el) el.checked = checked;
        });
        updateSelBar();
    }

    function invertSel() {
        let m = selMap();
        cartState.rows.map(rowKeyOfSel).filter(Boolean).forEach(k => { m = Core.sel.toggle(m, k, !Core.sel.isSelected(m, k)); });
        checkoutSel = { map: m };
        writeSelState(m);
        cartState.rows.forEach(r => {
            const k = rowKeyOfSel(r);
            const el = r.rowEl && r.rowEl.querySelector('.sce-sel-check');
            if (el && k) el.checked = Core.sel.isSelected(m, k);
        });
        updateSelBar();
    }

    /** v1.6.0：按折扣阈值批量勾选（playbook 场景 B）—— ≥ 阈值的勾选，其余取消 */
    function selectByPct(minPct) {
        const entries = [];
        cartState.rows.forEach(r => {
            const k = rowKeyOfSel(r);
            if (k) entries.push({ key: k, pct: r.pct || 0 });
        });
        const m = Core.sel.byPct(selMap(), entries, minPct);
        checkoutSel = { map: m };
        writeSelState(m);
        cartState.rows.forEach(r => {
            const k = rowKeyOfSel(r);
            const el = r.rowEl && r.rowEl.querySelector('.sce-sel-check');
            if (el && k) el.checked = Core.sel.isSelected(m, k);
        });
        updateSelBar();
    }

    function updateSelBar() {
        const bar = document.getElementById('sce-selbar');
        if (!bar) return;
        const s = selSummary();
        const total = bar.querySelector('.sce-sel-total');
        if (total) {
            const cur = cartState.cur;
            let txt = t('已选 ', 'Selected ') + s.sel.length + '/' + cartState.rows.length;
            if (s.selCents > 0 && cur) {
                txt += ' · ' + fmtMoney(s.selCents / 100, cur);
                if (cur !== settings.targetCur) {
                    const rate = fxRate(cur, settings.targetCur);
                    if (rate) txt += '（≈ ' + fmtMoney((s.selCents / 100) * rate.per, settings.targetCur) + '）';
                }
            }
            total.textContent = txt;
        }
        const go = bar.querySelector('[data-sce-selact="checkout"]');
        if (go) go.disabled = !s.sel.length;
    }

    /** 「结算所选」按钮：全部勾选时走可见原生结算；部分勾选走批次流程；找不到 DOM 按钮就直达结算页 */
    function paySelected() {
        const s = selSummary();
        const btn = findCheckoutBtn();
        if (s.unsel.length) { runPartialCheckout(s, btn); return; }
        if (btn) { btn.click(); return; }
        location.href = CFG.CHECKOUT_URL;
    }

    /* ---- 按钮匹配（capture 阶段用，从点击目标向上找几层） ---- */

    function matchBtnFrom(target, re) {
        let n = target;
        for (let i = 0; i < 6 && n && n !== document; i++) {
            if (n.closest && n.closest('[data-sce-owned],[data-sce-plugin-ui]')) return null; // 不处理自己的 UI
            if (re.test(textOf(n))) return n;
            n = n.parentElement;
        }
        return null;
    }

    /** v1.9.1：按 href 认结算链接（不依赖本地化文案，React 改按钮文字也不怕） */
    function matchCheckoutLinkFrom(target) {
        let n = target;
        for (let i = 0; i < 6 && n && n !== document; i++) {
            if (n.closest && n.closest('[data-sce-owned],[data-sce-plugin-ui]')) return null;
            if (n.tagName === 'A' && /checkout\.steampowered\.com\/checkout/i.test(n.getAttribute('href') || '')) return n;
            n = n.parentElement;
        }
        return null;
    }

    /** 结算按钮候选计分：可见 2 + 可点 1；0/1 分是 SSR 隐藏包装层，永不返回 */
    function checkoutBtnScore(el) {
        const visible = !!(el.offsetParent || (el.getClientRects && el.getClientRects().length));
        const actionable = el.tagName === 'A' || el.tagName === 'BUTTON';
        return (visible ? 2 : 0) + (actionable ? 1 : 0);
    }

    function findCheckoutBtn() {
        let best = null, bestScore = 1;
        const consider = (el) => {
            if (!el || (el.closest && el.closest('[data-sce-owned],[data-sce-plugin-ui]'))) return;
            const score = checkoutBtnScore(el);
            if (score > bestScore) { best = el; bestScore = score; }
        };
        // ① href 优先（新 React 购物车实测：隐藏 SSR 副本与可见 <a> 同时存在）
        document.querySelectorAll(CHECKOUT_LINK_SEL).forEach(consider);
        if (bestScore === 3) return best;
        // ② 文案兜底（旧页 / 夹具）
        const cands = document.querySelectorAll('button, a, div, span');
        for (const el of cands) {
            if (CHECKOUT_RE.test(textOf(el))) consider(el);
            if (bestScore === 3) break;
        }
        return best;
    }

    /** 放行结算：优先点仍然存活的 DOM 按钮（保留原生行为 / 夹具），否则直接导航 */
    function goToCheckout(btn) {
        let el = btn || null;
        if (el && el.closest) el = el.closest('a[href]') || el;
        if (el && el.isConnected) { clickPass(el); return; }
        const target = findCheckoutBtn();
        if (target) { clickPass(target); return; }
        location.href = CFG.CHECKOUT_URL;
    }

    /* ---- 批次项与 token ---- */

    /** 行 → hold 项（身份口径：fiber 官方 id > DOM 链接；v1.6.0 起随批落盘账本四件套，
     *  与 SME 游戏投入 / 消费分析逐笔口径对齐 —— price/currency/pct/ts，缺失按 null 不猜） */
    function holdItemOfRow(r) {
        const name = r.name || r.title || '';
        let base = null;
        if (r.fiber && r.fiber.kind && r.fiber.itemId) base = { kind: r.fiber.kind, itemId: r.fiber.itemId, name: name };
        else if (r.bundleid) base = { kind: 'bundle', itemId: r.bundleid, name: name };
        else if (r.packageid) base = { kind: 'package', itemId: r.packageid, name: name };
        else if (r.appid) base = { kind: 'app', itemId: r.appid, name: name };
        if (!base) return null;
        const led = Core.ledger({ price: r.finalAmount, currency: cartState.cur, pct: r.pct, ts: Date.now() });
        base.price = led.price;
        base.currency = led.currency;
        base.pct = led.pct;
        base.ts = led.ts;
        return base;
    }

    /** 从 resource timing 里抓页面自己调 api.steampowered.com 时带的 access_token */
    function grabCheckoutToken() {
        try {
            const urls = performance.getEntriesByType('resource').map(e => e.name);
            return Core.token.fromResourceUrls(urls, 'api.steampowered.com');
        } catch (e) { return ''; }
    }

    /** 当前购物车每行所有可能身份的 key 集合（恢复横幅的「缺口」判断口径） */
    function presentKeysOfRows() {
        const keys = [];
        cartState.rows.forEach(r => {
            if (r.fiber && r.fiber.kind && r.fiber.itemId) keys.push(Core.hold.itemKey(r.fiber.kind, r.fiber.itemId));
            if (r.bundleid) keys.push(Core.hold.itemKey('bundle', r.bundleid));
            if (r.packageid) keys.push(Core.hold.itemKey('package', r.packageid));
            if (r.appid) keys.push(Core.hold.itemKey('app', r.appid));
        });
        return keys;
    }

    /* ---- 结算劫持（capture）与「移除所有项目」确认 ---- */

    function clickPass(btn) {
        btn.setAttribute('data-sce-pass', '1');
        btn.click();
    }

    function wirePartialCheckout() {
        if (partialWired) return;
        partialWired = true;

        // ① 结算按钮：未全选 → 先存批次、删行，再放行（文案匹配 + href 兜底）
        document.addEventListener('click', (e) => {
            const btn = matchBtnFrom(e.target, CHECKOUT_RE) || matchCheckoutLinkFrom(e.target);
            if (!btn) return;
            if (btn.getAttribute('data-sce-pass') === '1') { btn.removeAttribute('data-sce-pass'); return; }
            const s = selSummary();
            if (!s.unsel.length) return; // 全选 → 原生行为
            e.preventDefault();
            e.stopPropagation();
            runPartialCheckout(s, btn);
        }, true);

        // ② 「移除所有项目」：破坏性操作，capture 拦下先确认
        document.addEventListener('click', (e) => {
            const btn = matchBtnFrom(e.target, REMOVE_ALL_RE);
            if (!btn) return;
            if (btn.getAttribute('data-sce-pass') === '1') { btn.removeAttribute('data-sce-pass'); return; }
            e.preventDefault();
            e.stopPropagation();
            showConfirm(
                t('移除所有项目', 'Remove all items'),
                t('整台购物车都会被清空，且不可在 Steam 内撤销。', 'This empties the whole cart and cannot be undone inside Steam.'),
                t('确认清空', 'Remove all'),
                () => clickPass(btn)
            );
        }, true);
    }

    /** v1.9.1：新 React 购物车的移除走 /um/AccountCart/RemoveItemFromCart/（与 Steam 自己发的一致） */
    async function removeLineItemApi(lineItemId, cc) {
        if (!lineItemId) return false;
        try {
            const r = await umCall('RemoveItemFromCart', Core.cart.buildRemoveItem(lineItemId, cc || ''), false);
            if (r.status !== 200) return false;
            if (r.buf && r.buf.length && r.buf[0] === 0x3C) return false; // 回登录页 HTML = 登录失效
            return true;
        } catch (e) { log('RemoveItemFromCart failed', lineItemId, e); return false; }
    }

    /** 部分结算主流程：先存批次 → 逐个移除（优先 um 接口，失败回落 DOM 点击）→ 回读 → 放行结算 */
    async function runPartialCheckout(s, btn) {
        const items = [];
        s.unsel.forEach(r => {
            const it = holdItemOfRow(r);
            if (it) items.push(it);
        });
        if (!items.length) { goToCheckout(btn); return; }
        // v1.9.1：优先用「购物车展示币种换算出的区域」——新 React 页没有 data-config，
        // 代理/浏览器 cookie 的 steamCountry 可能是 SG 而购物车实际是印度（INR），
        // 批次 country 会带到 checkout 域做 AddItemsToCart，必须存真实区域。
        const cc = cartState.regionCc || cartState.country || countryOf() || '';
        const batch = Core.hold.normalizeBatch({
            items: items,
            country: cc,
            token: grabCheckoutToken(),
        }, nowMs());
        if (!batch) { goToCheckout(btn); return; }
        // 先存批次，再动购物车 —— 顺序不能反，中途断了也能恢复
        const batches = readHold().filter(b => b.id !== batch.id);
        batches.push(batch);
        writeHold(batches);
        clearSelState();
        gmSet(CFG.OWN_CACHE_KEY, null); // v1.8.1：勾选项即将购买入库，拥有态缓存必须作废（否则 6h 内导入把已购当可购）
        // v1.8.1 双账本：同时写一份进暂存箱 —— hold 批次只是 30 分钟横幅，
        // 暂存箱才是永久账本；批次丢了也能从暂存箱找回（与批次同纪律：先存再删）。
        let shelfItems = readShelf();
        s.unsel.forEach(r => {
            const rec = buildShelfRecord(r);
            shelfItems = shelfItems.filter(x => !sameTarget(x, rec));
            shelfItems.unshift(rec);
        });
        writeShelf(shelfItems);

        let removed = 0;
        let failed = 0;
        for (const r of s.unsel) {
            let ok = false;
            const lid = String(r.lineItemId || (r.fiber && r.fiber.lineItemId) || '');
            if (lid) {
                ok = await removeLineItemApi(lid, cc);
                if (ok && r.rowEl && r.rowEl.isConnected) await waitFor(() => !r.rowEl.isConnected, 3000, 150);
            }
            if (!ok) {
                if (!r.removeEl) { failed++; continue; }
                const el = r.rowEl;
                r.removeEl.click();
                const gone = await waitFor(() => !el.isConnected, 10000, 250);
                ok = !!gone;
            }
            if (ok) removed++; else failed++;
            await sleep(250);
        }
        // 回读兜底：与服务端核对未勾选项是否真的不在购物车里（GET 失败不拦）
        if (!failed) {
            const left = await serverCartItems(cc);
            if (left) {
                const leftIds = new Set(left.map(x => String(x.id || '')));
                const leftKeys = new Set(left.map(x => x.packageid ? 'sub/' + x.packageid : (x.bundleid ? 'bundle/' + x.bundleid : '')));
                const stuck = s.unsel.filter(r => {
                    const lid = String(r.lineItemId || (r.fiber && r.fiber.lineItemId) || '');
                    if (lid && leftIds.has(lid)) return true;
                    if (r.packageid && leftKeys.has('sub/' + r.packageid)) return true;
                    if (r.bundleid && leftKeys.has('bundle/' + r.bundleid)) return true;
                    return false;
                }).length;
                if (stuck) failed += stuck;
            }
        }
        if (failed) {
            toast(t('有 ', 'Failed to remove ') + failed + t(' 项未能移除，已中止结算；批次已保存，可回购物车恢复。', ' item(s); checkout aborted. The batch is saved — restore from the cart.'), 'error');
            return;
        }
        toast(t('已暂存 ', 'Stashed ') + removed + t(' 项，正在进入结算…', ' item(s). Continuing to checkout…'), 'success');
        goToCheckout(btn);
    }

    /* ---- 购物车侧恢复横幅 ---- */

    async function applyHoldBanner() {
        const batches = readHold();
        if (!batches.length) return;
        const need = Core.hold.diffNeed(batches, presentKeysOfRows());
        if (!need.length) { writeHold([]); return; } // 都在车里了，清掉空批次
        renderHoldBanner(need, batches);
    }

    function renderHoldBanner(need, batches) {
        if (document.getElementById('sce-holdbar')) return;
        const bar = document.createElement('div');
        bar.id = 'sce-holdbar';
        bar.setAttribute('data-sce-owned', '1');
        bar.setAttribute('data-sglv-plugin-ui', '1');
        const names = need.slice(0, 3).map(i => i.name || (i.kind + ':' + i.itemId)).join(t('、', ', '));
        const label = document.createElement('span');
        label.className = 'sce-hold-txt';
        label.innerHTML = esc(t('上次结算有 ', 'Last checkout left ')) + '<b>' + need.length + '</b>' +
            esc(t(' 项未结算：', ' item(s) unchecked: ')) + esc(names) + (need.length > 3 ? ' …' : '');
        const ok = document.createElement('button');
        ok.type = 'button';
        ok.className = 'sce-hold-btn is-primary';
        ok.textContent = t('恢复到购物车', 'Restore to cart');
        const no = document.createElement('button');
        no.type = 'button';
        no.className = 'sce-hold-btn';
        no.textContent = t('不用了', 'Discard');
        ok.addEventListener('click', async () => {
            ok.disabled = true;
            await restoreHold(need);
        });
        no.addEventListener('click', () => { writeHold([]); bar.remove(); });
        bar.appendChild(label);
        bar.appendChild(ok);
        bar.appendChild(no);
        (document.body || document.documentElement).appendChild(bar);
    }

    /** 逐项恢复（同源 addtocart，不需要 token），全部处理完清批次 */
    async function restoreHold(need) {
        let done = 0;
        let failed = 0;
        for (const it of need) {
            let good = false;
            try {
                if (it.kind === 'bundle' || it.kind === 'package') {
                    const r = await addToCart({ kind: it.kind, id: it.itemId });
                    good = !!r.ok;
                } else {
                    // app：查当前购买项再加购（v1.8.3：package/bundle 都认，单源 Core.cart.appPurchase）
                    const got = await getItems([it.itemId], cartState.regionCc || 'US');
                    const p = Core.cart.appPurchase(got[it.itemId]);
                    if (p) {
                        const r = await addToCart({ kind: p.kind, id: p.id });
                        good = !!r.ok;
                    }
                }
            } catch (e) { good = false; }
            if (good) done++; else failed++;
            await sleep(CFG.STEP_MS);
        }
        // 只清掉没有剩余缺口的批次
        const present = presentKeysOfRows();
        writeHold(readHold().filter(b => Core.hold.diffNeed([b], present).length > 0));
        if (failed) {
            toast(t('恢复完成 ', 'Restored ') + done + t(' 项，', ' item(s); ') + failed + t(' 项失败（批次已保留，可重试）', ' failed (batch kept for retry)'), 'warning');
            setTimeout(() => location.reload(), 900);
        } else {
            toast(t('已恢复 ', 'Restored ') + done + t(' 项', ' item(s)'), 'success');
            setTimeout(() => location.reload(), 900);
        }
    }

    /* ---- checkout 域：结算结果页恢复 ---- */

    function onCheckoutDomain() { return /(^|\.)checkout\.steampowered\.com$/.test(location.hostname); }

    function checkoutResultKind() {
        const href = location.href;
        const txt = (document.body && document.body.innerText) || '';
        if (/receipt|thank|complete/i.test(href) || /您的购物收据|确认代码|Your receipt|Thanks for your purchase/i.test(txt)) return 'done';
        if (/购买尚未完成|purchase has not been completed/i.test(txt)) return 'error';
        return '';
    }

    async function bootCheckout() {
        const kind = checkoutResultKind();
        if (!kind) return;
        if (kind === 'done') gmSet(CFG.OWN_CACHE_KEY, null); // v1.8.1：购买完成 = 拥有态变了，缓存作废（含整车结算）
        const batches = readHold();
        if (!batches.length) return;
        const need = Core.hold.itemsFrom(batches);
        if (!need.length) { writeHold([]); return; }
        renderCheckoutRestore(need, batches, kind);
    }

    function renderCheckoutRestore(need, batches, kind) {
        if (document.getElementById('sce-chk-restore')) return;
        const card = document.createElement('div');
        card.id = 'sce-chk-restore';
        card.setAttribute('data-sce-owned', '1');
        card.setAttribute('data-sglv-plugin-ui', '1');
        const title = document.createElement('div');
        title.className = 'sce-chk-title';
        title.innerHTML = esc(kind === 'error'
            ? t('本次购买未完成，购物车里有 ', 'The purchase did not complete; ')
            : t('结算完成，购物车里有 ', 'Checkout done; ')) +
            '<b>' + need.length + '</b>' + esc(t(' 件未结算的商品', ' item(s) were left out'));
        const actions = document.createElement('div');
        actions.className = 'sce-chk-actions';
        const country = (batches[0] && batches[0].country) || countryOf() || 'CN';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sce-chk-btn is-primary';
        btn.textContent = t('一键恢复到购物车', 'Restore all to cart');
        let finished = false;
        btn.addEventListener('click', async () => {
            if (finished) { location.href = 'https://store.steampowered.com/cart'; return; }
            btn.disabled = true;
            btn.textContent = t('正在恢复…', 'Restoring…');
            try {
                // v1.8.1：app 项必须先解析成当前购买项（GetItems 匿名可用），绝不静默丢弃
                const appItems = need.filter(i => i.kind === 'app');
                const resolved = [];
                if (appItems.length) {
                    const got = await getItems(appItems.map(i => i.itemId), country);
                    appItems.forEach(i => {
                        // v1.8.3：购买项可能是 bundle，只认 packageid 会静默丢项（与 cart 侧同口径）
                        const p = Core.cart.appPurchase(got[i.itemId]);
                        if (p) resolved.push({ kind: p.kind, itemId: p.id });
                    });
                }
                const all = need.filter(i => i.kind !== 'app').concat(resolved);
                if (!all.length) throw new Error('no restorable ids');
                // v1.9.1：同源 /um/AccountCart/AddItemsToCart/ protobuf，免 access_token
                // （现代 store/checkout 页不再下发 webapi token，旧 IAccountCartService 链路已失效）
                const targets = all.map(i => ({ kind: i.kind === 'bundle' ? 'bundle' : 'package', id: i.itemId }));
                const r = await umCall('AddItemsToCart', Core.cart.buildAddItems(country, targets), false);
                if (r.status !== 200 || (r.buf && r.buf.length && r.buf[0] === 0x3C)) throw new Error('AddItemsToCart http ' + r.status);
                // 回读 GetCart 确认进入购物车（200 不等于加进去）
                const present = await serverCartItems(country);
                let missing = 0;
                if (present) {
                    const keys = new Set(present.map(x => x.packageid ? 'sub/' + x.packageid : (x.bundleid ? 'bundle/' + x.bundleid : '')));
                    missing = targets.filter(tg => !keys.has(tg.kind === 'bundle' ? 'bundle/' + tg.id : 'sub/' + tg.id)).length;
                }
                // v1.8.1：这里绝不能清批次 —— 是否真加购成功由购物车页回读（diffNeed）判定。
                // POST 完就清会在「200 但实际没加进去」时把账本永久丢掉（v1.8.0 事故根因之一）。
                const missed = need.length - all.length + missing;
                finished = true;
                btn.disabled = false;
                btn.textContent = missed
                    ? t('已提交，', 'Submitted; ') + missed + t(' 项未能确认进入购物车，去购物车核对', ' item(s) unconfirmed — check the cart')
                    : t('已恢复，去购物车核对', 'Restored — open the cart');
            } catch (e) {
                log('checkout restore failed', e);
                btn.disabled = false;
                btn.textContent = t('恢复失败，点此重试', 'Restore failed — retry');
            }
        });
        actions.appendChild(btn);
        const tip = document.createElement('a');
        tip.className = 'sce-chk-link';
        tip.href = 'https://store.steampowered.com/cart';
        tip.textContent = t('去购物车恢复（购物车页有恢复横幅）', 'Restore from the cart page (a banner will be there)');
        actions.appendChild(tip);
        card.appendChild(title);
        card.appendChild(actions);
        (document.body || document.documentElement).appendChild(card);
    }

    /* =================================================================
     * §10c 批量管理（v1.7.0）—— 复用 2026-12 新通道，无 webapi token
     * -----------------------------------------------------------------
     * 参考协议事实来自 Steam快速添加购物车+（scriptcat 9645，
     * Chr_ / 赫本+workbuddy，AGPL-3.0）；这里独立重写，纯逻辑都在
     * Core.pb / Core.cart，宿主层只管页面 fetch 与 UI：
     *   导入 POST /cart/addtocart?redirect=1（同源表单 + sessionid，3 并发）
     *   读取 GET  /um/AccountCart/GetCart/?input_protobuf_encoded=base64
     *   送礼 POST /um/AccountCart/ModifyLineItem/（protobuf 字节）
     *   清空 POST /um/AccountCart/DeleteCart/（空消息）
     * 结果一律以「回读购物车」为准，不靠 302 判断成败。
     * ================================================================= */

    // v1.9.1：相对路径（同源）—— store 与 checkout 两个域都挂载了 /um/ 网关
    const UM_SVC_BASE = '/um/';
    const ADD_TO_CART_FORM = 'https://store.steampowered.com/cart/addtocart?redirect=1';
    const MANAGE_TEXT_KEY = 'sce_manage_text_v1';

    /** 页面世界的 fetch（同源 + cookie），不经 GM_xmlhttpRequest */
    function pageFetch(url, opts) {
        const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        return w.fetch(url, opts);
    }

    /** sessionid：页面全局 → cookie → 隐藏域 */
    function manageSessionId() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            if (w.g_sessionID) return String(w.g_sessionID);
        } catch (e) { /* ignore */ }
        try {
            const m = String(document.cookie || '').match(/(?:^|;\s*)sessionid=([^;]+)/);
            if (m) return decodeURIComponent(m[1]);
        } catch (e) { /* ignore */ }
        const inp = document.querySelector('input[name="sessionid"]');
        return (inp && inp.value) || '';
    }

    /** um 网关通用服务调用：查询 GET+base64，变更 POST 原始字节（AccountCart / FamilyGroups 共用） */
    async function umSvcCall(service, method, bytes, isQuery) {
        try {
            const base = UM_SVC_BASE + service + '/' + method;
            if (isQuery) {
                const url = base + '/?input_protobuf_encoded=' + encodeURIComponent(Core.pb.base64(bytes));
                const r = await pageFetch(url, { credentials: 'same-origin', headers: { Accept: 'application/octet-stream' } });
                return { status: r.status, buf: new Uint8Array(await r.arrayBuffer()) };
            }
            const r = await pageFetch(base + '/', {
                method: 'POST', credentials: 'same-origin',
                headers: { 'Content-Type': 'application/octet-stream', Accept: 'application/octet-stream' },
                body: new Uint8Array(bytes),
            });
            return { status: r.status, buf: new Uint8Array(await r.arrayBuffer()) };
        } catch (e) {
            log('umSvcCall failed', service, method, e);
            return { status: 0, buf: new Uint8Array() };
        }
    }

    /** AccountCart 专用（v1.7 既有调用点不变） */
    async function umCall(method, bytes, isQuery) {
        return umSvcCall('AccountCart', method, bytes, isQuery);
    }

    /** 服务端购物车行（失败返回 null，由调用方兜底到 DOM）；cc 可显式传（checkout 域没有 cartState） */
    async function serverCartItems(ccArg) {
        const cc = ccArg || cartState.regionCc || cartState.country || countryOf() || '';
        const req = cc ? Core.pb.string(1, cc) : [];
        const r = await umCall('GetCart', req, true);
        if (r.status !== 200 || !r.buf.length) return null;
        // 上游 1.4.4：登录态失效时 um 网关回的是登录页 HTML（'<' 开头）而不是 protobuf
        if (r.buf[0] === 0x3C) { log('GetCart returned HTML (login expired?)'); return null; }
        try { return Core.cart.parseProto(r.buf); } catch (e) { log('GetCart parse failed', e); return null; }
    }

    async function serverCartKeys() {
        const items = await serverCartItems();
        if (!items) return null;
        return new Set(items.map(i => (i.packageid ? 'sub/' + i.packageid : 'bundle/' + i.bundleid)));
    }

    /** 原始 GetItems：混合 appid/packageid/bundleid，保留全部 purchase_options */
    async function getStoreItemsRaw(ids, cc) {
        const out = [];
        const list = (ids || []).filter(Boolean);
        for (let i = 0; i < list.length; i += 80) {
            const input = {
                ids: list.slice(i, i + 80),
                context: { language: steamLang(), country_code: cc || cartState.regionCc || 'US', steam_realm: 1 },
                data_request: { include_all_purchase_options: true },
            };
            const url = CFG.GET_ITEMS + '?input_json=' + encodeURIComponent(JSON.stringify(input));
            try {
                const data = await gmJson(url, 15000);
                const items = (data && data.response && data.response.store_items) || [];
                items.forEach(it => out.push(it));
            } catch (e) { log('GetItems raw failed', cc, e); }
        }
        return out;
    }

    /** 同源表单加购：cookie 认证，不需要 webapi token */
    async function addViaCartForm(type, id) {
        const sid = manageSessionId();
        if (!sid) return false;
        const body = new URLSearchParams();
        body.set('snr', '1_5_9__403');
        body.set('originating_snr', '');
        body.set('action', 'add_to_cart');
        body.set('sessionid', sid);
        if (type === 'bundle') body.set('bundleid', String(id));
        else body.set('subid', String(id));
        try {
            const r = await pageFetch(ADD_TO_CART_FORM, {
                method: 'POST', credentials: 'include',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
                body: body.toString(),
            });
            return !!r.ok;
        } catch (e) { return false; }
    }

    /** 限流并发：单项失败不影响其它项 */
    async function runPool(list, limit, worker) {
        let i = 0;
        async function loop() {
            while (i < list.length) {
                const idx = i++;
                try { await worker(list[idx], idx); } catch (e) { /* ignore */ }
            }
        }
        await Promise.all(Array.from({ length: Math.min(limit, list.length) }, loop));
    }

    function manageStatus(msg) {
        const el = document.getElementById('sce-manage-status');
        if (el) el.textContent = msg;
    }

    function manageTextValue() {
        const el = document.getElementById('sce-manage-text');
        return el ? el.value : (lsGet(MANAGE_TEXT_KEY, '') || '');
    }

    function setManageText(value) {
        const v = String(value || '');
        lsSet(MANAGE_TEXT_KEY, v);
        const el = document.getElementById('sce-manage-text');
        if (el) el.value = v;
    }

    /* =================================================================
     * §10d 智能导入（v1.8.0）—— 拥有态过滤 / dry-run 预览 / 名称解析 /
     *      愿望单交集 / 预算护栏 / 省钱卡
     * -----------------------------------------------------------------
     * playbook 场景 B+C+A：先预览后加购；本人/家庭库已有、无折扣、
     * 低置信匹配默认不勾 —— 把「清单≠现实」的坑挡在提交前。
     * 拥有态：dynamicstore/userdata（本人+愿望单+accountid 一次请求）
     *       + /um/FamilyGroups（家庭共享库，协议对齐家庭组分析脚本）。
     * 纯逻辑全在 Core.own / Core.search / Core.dryrun / Core.budget / Core.share。
     * ================================================================= */

    const OWN_CACHE_TTL = 6 * 60 * 60 * 1000;
    let managePreview = null;      // {rows, wallet, source, done, bad, busy}
    let ownershipPromise = null;

    /** SteamID64 兜底链：页面全局（旧商店页）→ 头部 /profiles/ 链接（新 React 页）。
     *  新 React 购物车页的 userdata 不带 rgAccountID，也没有 g_AccountID 全局（2026-12-19 实测）。 */
    function pageSteamId64() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            if (/^7656\d{13}$/.test(String(w.g_steamID))) return String(w.g_steamID);
            const fromAcct = Core.own.steamId64(String(w.g_AccountID || ''));
            if (fromAcct) return fromAcct;
        } catch (e) { /* ignore */ }
        try {
            const a = document.querySelector('a[href*="/profiles/7656"]');
            const sid = Core.own.sid64FromUrl(a && a.href);
            if (sid) return sid;
        } catch (e) { /* ignore */ }
        return '';
    }

    /** 拥有态（本人库 + 愿望单 + 家庭共享库），6h GM 缓存；失败返回 null（宁可不滤也不猜） */
    async function fetchOwnership(force) {
        if (!force) {
            const cached = gmGet(CFG.OWN_CACHE_KEY, null);
            if (cached && cached.ts && (nowMs() - cached.ts) < OWN_CACHE_TTL && Array.isArray(cached.apps)) return cached;
        }
        if (ownershipPromise) return ownershipPromise;
        ownershipPromise = (async () => {
            try {
                const cc = cartState.regionCc || countryOf() || 'US';
                const r = await pageFetch(CFG.USERDATA + '?cc=' + encodeURIComponent(cc), { credentials: 'include' });
                if (!r.ok) return null;
                const ud = Core.own.userData(await r.json());
                // 未登录闸门：库/愿望单/accountid 全空才算读不到。
                // 新 React 页 userdata 不带 rgAccountID，但库照返 —— 本人拥有态仍可用，
                // accountid 只影响家庭组调用，缺了走 pageSteamId64 兜底。
                if (!ud.apps.length && !ud.wishlist.length && !ud.accountid) return null;
                const out = { ts: nowMs(), apps: ud.apps, wishlist: ud.wishlist, accountid: ud.accountid, family: null };
                const sid64 = (ud.accountid && Core.own.steamId64(ud.accountid)) || pageSteamId64();
                if (sid64) {
                    const fr = await umSvcCall('FamilyGroups', 'GetFamilyGroupForUser', Core.own.famGroupReq(sid64), true);
                    if (fr.status === 200 && fr.buf.length) {
                        const g = Core.own.famGroupFromProto(fr.buf);
                        if (!g.noFamily && g.gid) {
                            const sr = await umSvcCall('FamilyGroups', 'GetSharedLibraryApps', Core.own.famSharedReq(g.gid), true);
                            const apps = (sr.status === 200 && sr.buf.length) ? Core.own.famSharedFromProto(sr.buf) : [];
                            out.family = { gid: g.gid, name: g.name, apps: apps };
                        }
                    }
                }
                gmSet(CFG.OWN_CACHE_KEY, out);
                return out;
            } catch (e) { log('ownership failed', e); return null; }
            finally { ownershipPromise = null; }
        })();
        return ownershipPromise;
    }

    /** 游戏名 → appid（storesearch 同源 JSON，4 并发）；认不出的 id=0，绝不静默瞎配 */
    async function resolveNames(names, cc) {
        const out = [];
        await runPool(names, 4, async (term) => {
            try {
                const url = CFG.STORESEARCH + '?term=' + encodeURIComponent(term)
                    + '&l=english&cc=' + encodeURIComponent(cc || 'US');
                const r = await pageFetch(url, { credentials: 'include' });
                const data = r.ok ? await r.json() : null;
                const hit = Core.search.pickResult(term, data && data.items);
                out.push(hit
                    ? { term: term, id: hit.id, name: hit.name, confidence: hit.confidence }
                    : { term: term, id: 0, name: '', confidence: 'none' });
            } catch (e) { out.push({ term: term, id: 0, name: '', confidence: 'none' }); }
        });
        return out;
    }

    /** 钱包余额：旧商店页全局 → 含 wallet 的 class → 头部几何兜底（新 React 页 class 混淆）；
     *  都找不到返回 null（unknown ≠ 0） */
    function walletBalance() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            const info = w.g_rgWalletInfo;
            if (info && isFinite(Number(info.wallet_balance))) {
                return { amount: Number(info.wallet_balance) / 100, currency: cartState.cur || '' };
            }
        } catch (e) { /* ignore */ }
        try {
            const el = document.querySelector('[class*="wallet" i]');
            if (el) {
                const text = el.textContent || '';
                const amount = Core.parseAmount(text);
                const cur = Core.curOfText(text) || cartState.cur || '';
                if (amount != null && cur) return { amount: amount, currency: cur };
            }
        } catch (e) { /* ignore */ }
        try {
            // 几何兜底：只收头部区域的短文本叶子节点（带货币符号），
            // 候选筛选/取最右在 Core.budget.pickWallet（纯函数，有测试钉住）
            const cands = [];
            document.querySelectorAll('body *').forEach(el => {
                if (el.children.length) return;
                const text = (el.textContent || '').trim();
                if (!text || text.length > 40 || !/[₹¥$€£₩₽]/.test(text)) return;
                const r = el.getBoundingClientRect();
                if (r.top >= 0 && r.top < 150) cands.push({ text: text, top: r.top, right: r.right });
            });
            const hit = Core.budget.pickWallet(cands);
            if (hit) return hit;
        } catch (e) { /* ignore */ }
        return null;
    }

    /** 条目（appid/packageid/bundleid）→ GetItems → dry-run 行（拥有态/版本提示/默认勾选） */
    async function buildPreviewRows(entries, own, cc) {
        const ids = entries.map(e => e.appid ? { appid: e.appid }
            : (e.bundleid ? { bundleid: e.bundleid } : { packageid: e.packageid }));
        const items = await getStoreItemsRaw(ids, cc);
        const byApp = {};
        items.forEach(it => { if (it && it.appid) byApp[Number(it.appid)] = it; });
        const famIndex = own && own.family ? Core.dryrun.editionIndex(own.family.apps) : null;
        const ownedSet = own ? new Set(own.apps) : null;
        const famSet = own && own.family ? new Set(own.family.apps.map(a => a.appid)) : null;
        const rows = [];
        const seen = {};
        entries.forEach(e => {
            let it = null, po = null;
            if (e.appid) {
                it = byApp[e.appid] || null;
                po = ((it && it.purchase_options) || [])[0] || null; // 与 v1.7 同口径：取 Steam 推荐的购买项
            } else {
                items.forEach(x => {
                    ((x && x.purchase_options) || []).forEach(o => {
                        if (!o) return;
                        if (e.bundleid && Number(o.bundleid) === e.bundleid) { it = x; po = o; }
                        else if (e.packageid && Number(o.packageid) === e.packageid) { it = x; po = o; }
                    });
                });
            }
            const kind = po ? (po.bundleid ? 'bundle' : 'sub') : '';
            const id = po ? Number(po.bundleid || po.packageid) || 0 : 0;
            const appid = Number((it && it.appid) || e.appid) || 0;
            const name = (po && po.purchase_option_name) || (it && it.name) || e.name || e.term || '';
            const status = own ? Core.own.classify(appid, ownedSet, famSet) : 'buy';
            const edition = famIndex ? Core.dryrun.editionHint(name, famIndex) : '';
            const key = kind && id ? kind + '/' + id : 'app/' + appid + ':' + (e.term || '');
            if (seen[key]) return;
            seen[key] = 1;
            rows.push(Core.dryrun.row({
                appid: appid, name: name, kind: kind, id: id,
                priceText: (po && po.formatted_final_price) || '',
                amount: po && po.final_price_in_cents != null ? Number(po.final_price_in_cents) / 100 : null,
                pct: Number(po && po.discount_pct) || 0,
                owned: status === 'owned', family: status === 'family',
                familyEdition: edition, resolved: e.confidence || 'id', term: e.term || '',
            }));
        });
        return rows;
    }

    /** 批量导入（v1.8.0）：解析（ID/游戏名）→ 拥有态 → dry-run 预览，确认后才加购 */
    async function manageImport() {
        const text = manageTextValue();
        const parsed = Core.cart.parseIdInput(text);
        const named = Core.search.parseNameInput(text);
        const idCount = parsed.apps.length + parsed.subs.length + parsed.bundles.length;
        if (!idCount && !named.names.length) {
            toast(t('没有可导入的 ID 或游戏名', 'No importable IDs or game names'), 'warning');
            return;
        }
        if (!manageSessionId()) {
            toast(t('读不到 sessionid，请刷新购物车页再试', 'No sessionid; refresh the cart page'), 'warning');
            return;
        }
        const cc = cartState.regionCc || 'CN';
        const entries = []
            .concat(parsed.apps.map(id => ({ appid: id })))
            .concat(parsed.subs.map(id => ({ packageid: id })))
            .concat(parsed.bundles.map(id => ({ bundleid: id })));
        if (named.names.length) {
            manageStatus(t('正在解析 ', 'Resolving ') + named.names.length + t(' 个游戏名…', ' game names…'));
            const hits = await resolveNames(named.names, cc);
            hits.forEach(h => {
                if (h.id) entries.push({ appid: h.id, name: h.name, term: h.term, confidence: h.confidence });
                else parsed.bad.push(h.term);
            });
        }
        manageStatus(t('正在读取拥有态（本人 + 家庭库）…', 'Reading ownership (self + family)…'));
        const own = await fetchOwnership(false);
        if (!own) toast(t('拥有态读取失败：本次预览不过滤已有游戏', 'Ownership unavailable; preview will not filter owned games'), 'warning');
        manageStatus(t('正在解析 ', 'Resolving ') + entries.length + t(' 个购买项…', ' purchase options…'));
        const rows = await buildPreviewRows(entries, own, cc);
        managePreview = { rows: rows, wallet: walletBalance(), source: 'import', done: null, bad: parsed.bad.concat(named.bad), busy: false };
        renderPanel();
        const s = Core.dryrun.summary(rows);
        manageStatus(t('预览就绪：', 'Preview ready: ') + s.n + t(' 项，勾选后点「加入购物车」', ' items — tick rows then press Add'));
    }

    /** dry-run 确认：勾选项 3 并发加购 → GetCart 回读校验 → 省钱卡 */
    async function managePreviewConfirm() {
        if (!managePreview || managePreview.busy || managePreview.done) return;
        const picked = managePreview.rows.filter(r => r.checked && r.kind && r.id);
        if (!picked.length) { toast(t('没有勾选可加购的项', 'Nothing ticked to add'), 'warning'); return; }
        managePreview.busy = true;
        renderPanel();
        const targets = picked.map(r => [r.kind, r.id]);
        let posted = 0;
        manageStatus(t('正在加购 ', 'Adding ') + targets.length + t(' 项…', ' items…'));
        await runPool(targets, 3, async ([kind, id]) => {
            await addViaCartForm(kind, id);
            manageStatus(t('正在加购 ', 'Adding ') + (++posted) + '/' + targets.length);
        });
        // POST 一律 302 到 /cart/，不能据此判断成败 —— 以回读为准
        const keys = await serverCartKeys();
        const check = Core.cart.verifyImport(targets, keys || []);
        const failCount = keys && keys.size ? check.failed.length : 0;
        const all = managePreview.rows;
        const s = Core.dryrun.summary(all);
        const cur = cartState.cur || '';
        const skippedSaved = all.filter(r => r.status !== 'buy' && r.amount != null).reduce((a, r) => a + r.amount, 0);
        const addedTotal = picked.filter(r => r.amount != null).reduce((a, r) => a + r.amount, 0);
        const card = Core.share.cardText({
            added: targets.length - failCount,
            totalText: addedTotal > 0 ? fmtMoney(addedTotal, cur) : '',
            owned: s.owned, family: s.family,
            savedText: skippedSaved > 0 ? fmtMoney(skippedSaved, cur) : '',
            noDiscount: s.noDiscount, ver: VERSION, date: new Date().toLocaleDateString(),
        });
        managePreview.busy = false;
        managePreview.done = card;
        setManageText(card); // 省钱卡写进清单框（localStorage 持久化，刷新不丢）
        const statusLine = !keys || !keys.size
            ? t('已提交，请查看购物车', 'Submitted — open the cart to verify')
            : failCount
                ? t('完成，', 'Done, ') + failCount + t(' 项未进入购物车', ' item(s) not in the cart')
                : t('全部进入购物车', 'All items are in the cart');
        manageStatus(statusLine);
        renderPanel();
        toast(statusLine, failCount ? 'warning' : 'success');
        if (!failCount) setTimeout(() => location.reload(), 2600);
    }

    /** 愿望单×折扣交集：愿望单 appid 进同一套 dry-run（无折扣项默认不勾 = 只选折扣） */
    async function manageWishlistImport() {
        if (!manageSessionId()) {
            toast(t('读不到 sessionid，请刷新购物车页再试', 'No sessionid; refresh the cart page'), 'warning');
            return;
        }
        manageStatus(t('正在读取愿望单…', 'Reading wishlist…'));
        const own = await fetchOwnership(false);
        if (!own || !own.wishlist.length) {
            toast(t('愿望单为空或读取失败', 'Wishlist empty or unavailable'), 'warning');
            return;
        }
        const cap = CFG.MAX_ITEMS;
        const entries = own.wishlist.slice(0, cap).map(id => ({ appid: id }));
        manageStatus(t('正在解析愿望单 ', 'Resolving wishlist ') + entries.length + t(' 项…', ' items…'));
        const rows = await buildPreviewRows(entries, own, cartState.regionCc || 'CN');
        managePreview = { rows: rows, wallet: walletBalance(), source: 'wishlist', done: null, bad: [], busy: false };
        renderPanel();
        manageStatus(t('愿望单预览就绪', 'Wishlist preview ready')
            + (own.wishlist.length > cap ? t('（仅前 ' + cap + ' 项）', ' (first ' + cap + ' only)') : '')
            + t('，无折扣项默认未勾选', '; full-price rows unticked'));
    }

    /** dry-run 预览区 HTML（由状态确定性生成 → 幂等渲染不误伤） */
    function managePreviewHtml() {
        const pv = managePreview;
        if (!pv) return '';
        if (pv.done) {
            return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('省钱卡', 'Savings card'))}</div>
                <div class="sce-share-card">${esc(pv.done)}</div>
                <div class="sce-manage-ops">
                    <button class="sce-btn is-primary" data-sce-act="dry-copy-card">${esc(t('复制省钱卡', 'Copy card'))}</button>
                    <button class="sce-btn" data-sce-act="dry-cancel">${esc(t('关闭', 'Close'))}</button>
                </div>
            </div>`;
        }
        const s = Core.dryrun.summary(pv.rows);
        const cur = cartState.cur || '';
        const budget = pv.wallet ? Core.budget.check(s.checkedAmount, pv.wallet.amount) : { over: null, left: null };
        const badge = (r) => {
            const out = [];
            if (r.status === 'owned') out.push(t('本人已有', 'owned'));
            if (r.status === 'family') out.push(t('家庭库已有', 'in family'));
            if (r.pct > 0) out.push('-' + r.pct + '%');
            if (r.flags.indexOf('no-discount') >= 0) out.push(t('无折扣', 'no discount'));
            if (r.flags.indexOf('family-edition') >= 0) out.push(t('家庭已有新版', 'newer ed. in family'));
            if (r.flags.indexOf('low-confidence') >= 0) out.push(t('需确认匹配', 'verify match'));
            if (r.flags.indexOf('no-option') >= 0) out.push(t('无购买项', 'no option'));
            return out.join(' · ');
        };
        const list = pv.rows.map(r => `<label class="sce-dry-row is-${r.status}${r.checked ? ' is-checked' : ''}">
                <input type="checkbox" data-sce-dry="${esc(r.key)}"${r.checked ? ' checked' : ''}>
                <span class="sce-dry-main">
                    <span class="sce-dry-name" title="${esc(r.name)}">${esc(r.name || r.key)}</span>
                    <span class="sce-dry-meta">${esc(badge(r))}${r.familyEdition ? ' ← ' + esc(r.familyEdition) : ''}</span>
                </span>
                <span class="sce-dry-price">${esc(r.priceText || '—')}</span>
            </label>`).join('');
        const wcur = (pv.wallet && pv.wallet.currency) || cur;
        const budgetLine = pv.wallet
            ? t('钱包 ', 'Wallet ') + fmtMoney(pv.wallet.amount, wcur)
                + (budget.over
                    ? ' · ' + t('超出余额 ', 'over balance by ') + fmtMoney(-budget.left, wcur)
                    : ' · ' + t('结算后余 ', 'left after checkout ') + fmtMoney(budget.left, wcur))
            : t('钱包余额未知（页面未提供）', 'Wallet balance unknown');
        return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('导入预览', 'Import preview'))} · ${s.n}${esc(t(' 项', ' items'))}</div>
                <div class="sce-dry-list">${list}</div>
                <div class="sce-budget${budget.over ? ' is-over' : ''}">${esc(t('已勾选 ', 'Ticked ') + s.checked + t(' 项 · 合计 ', ' · total ') + fmtMoney(s.checkedAmount, cur))}${s.amountMissing ? ' · ' + esc(t(s.amountMissing + ' 项金额未知', s.amountMissing + ' amount(s) unknown')) : ''}<br>${esc(budgetLine)}</div>
                <div class="sce-manage-ops">
                    <button class="sce-btn is-primary" data-sce-act="dry-confirm"${pv.busy ? ' disabled' : ''}>${esc(t('加入购物车', 'Add to cart'))} (${s.checked})</button>
                    <button class="sce-btn" data-sce-act="dry-sale">${esc(t('只选折扣', 'Sales only'))}</button>
                    <button class="sce-btn" data-sce-act="dry-all">${esc(t('全选可购', 'All buyable'))}</button>
                    <button class="sce-btn" data-sce-act="dry-cancel">${esc(t('取消', 'Cancel'))}</button>
                </div>
                ${pv.bad && pv.bad.length ? `<div class="sce-note">${esc(t('认不出的行：', 'Unrecognized lines: '))}${esc(pv.bad.join(' / '))}</div>` : ''}
            </div>`;
    }

    /** 导出购物车：服务端 GetCart + GetItems 补名称价格，输出可分享清单 */
    async function manageExport() {
        manageStatus(t('正在读取购物车…', 'Reading cart…'));
        let items = await serverCartItems();
        if (!items) {
            // 网关不可用 → 退回 DOM 行（身份来自 fiber / 链接，金额来自解析出的现价）
            items = cartState.rows.map(r => {
                const kind = (r.fiber && r.fiber.kind) || (r.bundleid ? 'bundle' : 'package');
                const id = (r.fiber && r.fiber.itemId) || r.bundleid || r.packageid || 0;
                return {
                    packageid: kind === 'package' ? Number(id) : null,
                    bundleid: kind === 'bundle' ? Number(id) : null,
                    amount: r.finalAmount != null ? Math.round(r.finalAmount * 100) : null,
                    name: r.name || r.title || '',
                };
            }).filter(x => x.packageid || x.bundleid);
        }
        if (!items.length) { toast(t('购物车是空的', 'The cart is empty'), 'warning'); return; }

        const ids = [];
        items.forEach(it => {
            if (it.packageid) ids.push({ packageid: it.packageid });
            else if (it.bundleid) ids.push({ bundleid: it.bundleid });
        });
        const meta = {};
        const storeItems = await getStoreItemsRaw(ids, cartState.regionCc || 'CN');
        storeItems.forEach(it => {
            ((it && it.purchase_options) || []).forEach(po => {
                const key = po.packageid ? 'sub/' + po.packageid : (po.bundleid ? 'bundle/' + po.bundleid : '');
                if (!key) return;
                meta[key] = {
                    name: po.purchase_option_name || it.name || '',
                    price: po.formatted_final_price || '',
                    discount: Number(po.discount_pct) || 0,
                };
            });
        });

        const onlyOnSale = !!(document.getElementById('sce-manage-onsale') || {}).checked;
        const lines = [];
        items.forEach(it => {
            const key = it.packageid ? 'sub/' + it.packageid : (it.bundleid ? 'bundle/' + it.bundleid : '');
            if (!key) return;
            const m = meta[key] || {};
            if (onlyOnSale && !(m.discount > 0)) return;
            const price = m.price || (it.amount != null ? fmtMoney(it.amount / 100, cartState.cur || 'USD') : '');
            lines.push(Core.cart.exportLine({ key: key, name: m.name || it.name, price: price, discount: m.discount }));
        });
        const data = Core.cart.exportText(lines);
        const current = manageTextValue().trim();
        const stamp = '======== ' + new Date().toLocaleString() + ' =========';
        const block = stamp + '\n' + data;

        const finish = (value) => {
            setManageText(value);
            manageStatus(t('已导出 ', 'Exported ') + lines.length + t(' 项', ' items'));
            toast(t('已导出 ', 'Exported ') + lines.length + t(' 项（可复制分享）', ' items (copy to share)'), 'success');
        };
        if (!current) { finish(block); return; }
        // 已有内容：让用户选替换 / 追加，绝不悄悄覆盖
        let done = false;
        showModal({
            title: t('导出到清单', 'Export to list'),
            body: `<p class="sce-modal-lead">${esc(t('输入框已有内容：替换还是追加？', 'The box already has content: replace or append?'))}</p>`,
            buttons: [
                { label: t('取消', 'Cancel') },
                { label: t('追加', 'Append'), act: () => { done = true; finish(current + '\n' + block); } },
                { label: t('替换', 'Replace'), primary: true, act: () => { done = true; finish(block); } },
            ],
            onClose: () => { if (!done) manageStatus(t('已取消导出', 'Export cancelled')); },
        });
    }

    function copyManageText() {
        const text = manageTextValue();
        if (!text.trim()) { toast(t('清单是空的', 'The list is empty'), 'warning'); return; }
        try {
            if (typeof GM_setClipboard === 'function') { GM_setClipboard(text, 'text'); toast(t('已复制到剪贴板', 'Copied to clipboard'), 'success'); return; }
        } catch (e) { /* 退回 execCommand */ }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        (document.body || document.documentElement).appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
        ta.remove();
        toast(ok ? t('已复制到剪贴板', 'Copied to clipboard') : t('复制失败，请手动选中', 'Copy failed; select manually'), ok ? 'success' : 'warning');
    }

    /** 转送礼：弹窗收 SteamID / 好友码，逐项 ModifyLineItem */
    function promptGiftee() {
        return new Promise(resolve => {
            let settled = false;
            const m = showModal({
                title: t('转送礼 · 收礼人', 'Convert to gift · recipient'),
                body: `<p class="sce-modal-lead">${esc(t('可填 SteamID64 或好友码，留空则只转成「待指定收礼人」的礼物。', 'Enter a SteamID64 or friend code; leave blank for a gift with no recipient yet.'))}</p>
                    <input class="sce-set-input" type="text" id="sce-giftee" autocomplete="off" spellcheck="false" placeholder="76561198... / 12345678">`,
                buttons: [
                    { label: t('取消', 'Cancel'), act: () => { settled = true; resolve(null); } },
                    { label: t('确定', 'OK'), primary: true, act: () => {
                        const value = (m.root.querySelector('#sce-giftee').value || '').trim();
                        const id = value ? Core.cart.accountIdFromInput(value) : '0';
                        if (value && !id) { toast(t('ID 格式不对', 'Invalid ID'), 'warning', 3200); return false; }
                        settled = true;
                        resolve({ accountid_giftee: id, gift_message: { gifteename: id || '', message: '', sentiment: '', signature: '' } });
                    } },
                ],
                onClose: () => { if (!settled) resolve(null); },
            });
        });
    }

    async function manageEditCart(toGift) {
        let giftInfo = null;
        if (toGift) { giftInfo = await promptGiftee(); if (!giftInfo) return; }
        manageStatus(t('正在读取购物车…', 'Reading cart…'));
        let items = await serverCartItems();
        if (!items) {
            items = cartState.rows.map(r => ({ id: (r.fiber && r.fiber.lineItemId) || '', isGift: false, isPrivate: false, giftee: '' }))
                .filter(x => x.id);
        }
        const country = cartState.country || countryOf() || 'CN';
        const todo = items.filter(it => {
            if (!it.id) return false;
            if (toGift) return !(it.isGift && it.giftee === String(giftInfo.accountid_giftee || '0'));
            return !!(it.isGift || it.isPrivate);
        });
        if (!todo.length) {
            toast(t('购物车无需修改', 'Nothing to change'), 'info');
            manageStatus(t('购物车无需修改', 'Nothing to change'));
            return;
        }
        let done = 0;
        const failed = [];
        await runPool(todo, 3, async (it) => {
            const body = Core.cart.buildModifyLineItem(it.id, country, giftInfo, toGift, false);
            const r = await umCall('ModifyLineItem', body, false);
            if (r.status === 200 && r.buf.length > 0) done++;
            else failed.push(it.id);
            manageStatus(t('处理中 ', 'Processing ') + (done + failed.length) + '/' + todo.length);
        });
        const msg = failed.length
            ? t('完成：', 'Done: ') + done + t(' 成功，', ' ok, ') + failed.length + t(' 失败', ' failed')
            : t('完成：', 'Done: ') + done + t(' 项已修改', ' item(s) changed');
        manageStatus(msg);
        toast(msg, failed.length ? 'warning' : 'success');
        if (!failed.length) setTimeout(() => location.reload(), 900);
    }

    async function manageClearCart() {
        const ok = await showConfirm(
            t('清空购物车', 'Clear the cart'),
            t('这会删除购物车里的全部商品，且不可在 Steam 内撤销。', 'This removes every item from your cart and cannot be undone inside Steam.'),
            t('确认清空', 'Clear all'),
            null
        );
        if (!ok) return;
        manageStatus(t('正在清空…', 'Clearing…'));
        const r = await umCall('DeleteCart', [], false);
        if (r.status === 200) {
            manageStatus(t('已清空', 'Cart cleared'));
            toast(t('购物车已清空', 'Cart cleared'), 'success');
            setTimeout(() => location.reload(), 700);
        } else {
            manageStatus(t('清空失败（HTTP ', 'Clear failed (HTTP ') + r.status + '）');
            toast(t('清空失败，请稍后重试', 'Clear failed; try again'), 'error');
        }
    }

    /* =================================================================
     * §11 渲染：行内旁注 + 徽章
     * ================================================================= */

    function severityOf(endTs) { return Core.severityOf(endTs, nowMs()); }

    function remainText(endTs) {
        const p = Core.remainParts(endTs, nowMs());
        if (!p) return '';
        if (p.expired) return t('已结束', 'ended');
        if (p.d > 0) return t('剩 ', 'ends in ') + p.d + t(' 天', 'd ') + (p.h ? ' ' + p.h + t(' 小时', 'h ') : '');
        if (p.h > 0) return t('剩 ', 'ends in ') + p.h + t(' 小时', 'h ') + (p.m ? ' ' + p.m + t(' 分', 'm ') : '');
        return t('剩 ', 'ends in ') + p.m + t(' 分钟', 'm');
    }

    function remainTitle(endTs) {
        const local = Core.formatLocalMinute(endTs);
        if (!local) return '';
        return (IS_ZH ? '优惠截止：' : 'Ends at: ') + local + t('（本地时间）', ' (local time)');
    }

    function cnyNote(amount, fromCur, toCur, extraClass) {
        const rate = fxRate(fromCur, toCur);
        if (!rate) {
            const el = document.createElement('span');
            el.className = 'sce-cny is-pending' + (extraClass ? ' ' + extraClass : '');
            el.textContent = '≈ —';
            el.title = t('汇率还没取到，稍后会自动补上', 'FX not loaded yet; it will fill in shortly');
            return el;
        }
        const val = amount * rate.per;
        const el = document.createElement('span');
        el.className = 'sce-cny' + (extraClass ? ' ' + extraClass : '');
        el.textContent = '≈ ' + fmtMoney(val, toCur);
        const dateTxt = rate.date ? new Date(rate.date).toLocaleDateString('zh-CN') : t('接口未提供日期', 'no date from source');
        el.title = [
            t('汇率口径：', 'Rate: ') + (rate.manual ? t('手动设定', 'manual') : (rate.anchor === 'steam' ? t('Steam 参考价', 'Steam reference') : t('即期牌价', 'market spot'))),
            t('来源：', 'Source: ') + rate.source,
            t('牌价日期：', 'Date: ') + dateTxt,
            t('原始金额：', 'Original: ') + fmtMoney(amount, fromCur),
            t('精确汇率：', 'Rate: ') + '1 ' + fromCur + ' = ' + rate.per.toFixed(6) + ' ' + toCur,
        ].join('\n');
        return el;
    }

    /** 跨区比价：返回 { cc, cur, amount, cheapest } */
    function regionPricesOf(row) {
        if (!row.enrich || !row.enrich.regions) return [];
        const out = [];
        row.enrich.regions.forEach(r => {
            if (!r || r.amount == null) return;
            out.push(r);
        });
        return out;
    }

    /**
     * 找放标签行的宿主容器。
     *
     * ⚠️ 两个踩过的坑（都实测过）：
     * ① 价格对容器 `j3jr1YqpBGk-` 是**列** flex（原价/现价上下叠）。
     *    旁注若作为它的兄弟节点 → 多一行 → 折扣徽标（align-self:stretch）
     *    被整行撑成 84px 的高绿条。
     *    ⇒ 旁注必须挂进**价格元素内部**（见 renderRow）。
     * ② 标签行若放进 Steam 的价格 Panel（display:flex; flex-wrap:wrap），
     *    一个 flex-basis:100% 的项会把该行撑爆 → 面板里的价格容器被 flex-shrink
     *    压扁 → 价格对被迫换行 → 折扣徽标同样变形。
     *    ⇒ 标签行要放到**块级列容器**里、价格面板之后，独占一整行。
     *
     * 策略：往上找第一个**块级**祖先（它的直接子元素里装着价格），
     * 插在那个子元素之后；找不到就退回可换行的 flex 容器。
     */
    function enhancementRowHost(row) {
        const anchor = row.finalEl || row.origEl;
        if (!anchor) return null;
        let n = anchor;
        let flexHost = null;
        while (n && n !== row.rowEl) {
            const p = n.parentElement;
            if (!p) break;
            const cs = getComputedStyle(p);
            const d = cs.display;
            if (d === 'block' || d === 'flow-root') {
                // n 是 p 的直接子元素，里面装着价格 → 增强行插在 n 之后
                return { host: p, mode: 'block', ref: n };
            }
            if ((d === 'flex' || d === 'inline-flex') && cs.flexWrap === 'wrap' && !flexHost) flexHost = p;
            n = p;
        }
        return flexHost ? { host: flexHost, mode: 'flex' } : null;
    }

    /* -----------------------------------------------------------------
     * §8.1 行内快捷外链 + 「已拥有」标记
     *
     * 外链：表驱动（新增外链只改 SCE_GAME_LINKS 一张表），
     *       URL 模板里的 {appid} / {name} 由 sceGameLinkUrl() 替换。
     * 拥有态：**只读页面全局** GDynamicStore.s_rgOwnedApps —— 零网络请求、
     *       零新增 @connect / 权限声明；拿不到（未登录 / 全局不存在）
     *       一律不显示任何拥有标记，**绝不**显示「未拥有」这种猜测值。
     * ----------------------------------------------------------------- */

    const SCE_GAME_LINKS = [
        { key: 'steam',    label: 'Steam',    tpl: 'https://store.steampowered.com/app/{appid}/' },
        { key: 'steamdb',  label: 'SteamDB',  tpl: 'https://steamdb.info/app/{appid}/' },
        { key: 'protondb', label: 'ProtonDB', tpl: 'https://www.protondb.com/apps/{appid}' },
        { key: 'hltb',     label: 'HLTB',     tpl: 'https://howlongtobeat.com/?q={name}', needsName: true },
    ];

    function sceGameLinkUrl(tpl, appid, name) {
        return String(tpl)
            .replace(/\{appid\}/g, String(appid))
            .replace(/\{name\}/g, encodeURIComponent(String(name || '').trim()));
    }

    /** 某一行的快捷外链 chip（HTML）：名字 / appid 缺一个就少一个 chip */
    function gameLinksHtml(row) {
        const appid = (row.appid != null && row.appid !== '') ? String(row.appid).trim() : '';
        const name = String(row.title || '').trim();
        const out = [];
        SCE_GAME_LINKS.forEach(def => {
            if (def.needsName && !name) return;     // needsName 的条目：游戏名为空不渲染
            if (!def.needsName && !appid) return;   // 要 appid 的条目：appid 为空不渲染
            const url = sceGameLinkUrl(def.tpl, appid, name);
            out.push(`<a class="sce-chip" data-sce-link="${esc(def.key)}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(def.label)}</a>`);
        });
        return out.join('');
    }

    /** 页面全局里的已拥有 appid 集合；拿不到返回 null（= 不显示任何拥有标记） */
    function ownedAppsSet() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            const store = (w && w.GDynamicStore) || (typeof window !== 'undefined' && window.GDynamicStore) || null;
            const raw = store && store.s_rgOwnedApps;
            if (!raw || typeof raw !== 'object') return null;
            const set = new Set();
            Object.keys(raw).forEach(k => {
                if (!raw[k]) return;                 // 只认值为真的条目
                const n = Number(k);
                if (n > 0) set.add(n);
            });
            return set;
        } catch (e) {
            log('owned apps read failed', e);
            return null;
        }
    }

    /** 该行是否「已拥有」；拿不到拥有态一律 false（绝不猜「未拥有」） */
    function rowIsOwned(row) {
        const set = ownedAppsSet();
        if (!set || row.appid == null) return false;
        return set.has(Number(row.appid));
    }

    /**
     * 找一个（或建）行内增强容器。
     * 落点与徽章行一致：块级列容器里独占一整行 → 可换行 flex 容器 → 价格元素旁。
     * after：可选锚点，插在它**之后**（保证「徽章行在上、chip 行在下」的顺序稳定）。
     */
    function ensureRowBox(row, cls, after) {
        let box = row.rowEl.querySelector('.' + cls);
        if (box) return box;
        box = document.createElement('div');
        box.className = cls;
        box.setAttribute('data-sce-owned', '1');
        box.setAttribute('data-sce-plugin-ui', '1');
        box.setAttribute('data-sglv-plugin-ui', '1');
        const spot = enhancementRowHost(row);
        if (spot && spot.mode === 'block' && spot.ref) {
            // 块级列容器：插在价格面板之后，独占一整行（不碰价格面板的 flex 布局）
            const ref = (after && after.parentElement === spot.host) ? after : spot.ref;
            spot.host.insertBefore(box, ref.nextSibling);
        } else if (spot && spot.mode === 'flex') {
            // 退路：可换行 flex 容器
            spot.host.appendChild(box);
        } else {
            const anchor = row.finalEl || row.origEl;
            if (anchor && anchor.parentElement) anchor.parentElement.appendChild(box);
        }
        return box;
    }

    /**
     * 主动移除自己注入的节点：先打标记再删。
     * observe 的「自有节点被删」唤醒只认 Steam 删的，不吃我们自己清理/替换产生的变异，
     * 否则 renderRow → 删旧节点 → 唤醒 refreshAll → 又 renderRow，就是无限自激（肉眼=闪烁）。
     */
    function removeOwned(el) {
        if (!el) return;
        el.__sceRemovedByUs = true;
        el.remove();
    }

    /** 幂等写容器内容：字符串没变就一个 DOM 节点都不碰（防 chip 行闪、防点击/焦点丢失） */
    function setOwnedHtml(box, html) {
        if (box.__sceHtml === html) return;
        box.innerHTML = html;
        box.__sceHtml = html;
    }

    /** 旁注幂等更新：文案 / 提示 / 类名都没变就复用原节点 */
    function putNote(host, kind, amount, fromCur, toCur, extraClass) {
        const old = host.querySelector('.sce-cny[data-sce-note="' + kind + '"]');
        const n = cnyNote(amount, fromCur, toCur, extraClass);
        n.setAttribute('data-sce-owned', '1');
        n.setAttribute('data-sce-note', kind);
        if (old && old.textContent === n.textContent && old.title === n.title && old.className === n.className) return old;
        removeOwned(old);
        // 挂进价格元素**内部**（不是兄弟）：价格对容器是列 flex，
        // 多一个兄弟就多一行，折扣徽标会被撑成高条。
        host.appendChild(n);
        return n;
    }

    /** 渲染一行的所有增强（幂等：内容没变不重建任何节点） */
    function renderRow(row) {
        const cur = cartState.cur;
        const target = settings.targetCur;
        const needFinal = settings.showFinal && row.finalEl && row.finalAmount != null && cur && cur !== target;
        const needOriginal = settings.showOriginal && row.origEl && row.origAmount != null && cur && cur !== target;

        if (needFinal) putNote(row.finalEl, 'final', row.finalAmount, cur, target);
        else removeOwned(row.finalEl && row.finalEl.querySelector('.sce-cny[data-sce-note="final"]'));
        if (needOriginal) putNote(row.origEl, 'orig', row.origAmount, cur, target, 'is-orig');
        else removeOwned(row.origEl && row.origEl.querySelector('.sce-cny[data-sce-note="orig"]'));

        // 徽章行：倒计时 / 跨区 / 史低
        const tags = [];
        if (settings.showCountdown && row.enrich && row.enrich.endTs) {
            const sev = severityOf(row.enrich.endTs);
            if (sev < 4) {
                const cls = sev === 3 ? ' is-urgent' : (sev === 2 ? ' is-soon' : '');
                tags.push(`<span class="sce-tag is-dl${cls}" title="${esc(remainTitle(row.enrich.endTs))}">${esc(remainText(row.enrich.endTs))}</span>`);
            }
        }
        if (settings.showRegion) {
            const regs = regionPricesOf(row);
            if (regs.length) {
                regs.forEach(r => {
                    const cls = (r.own ? ' is-own' : ' is-reg') + (r.cheapest ? ' is-best' : '');
                    // 最低价只靠 is-best 配色区分（与 Steam 折扣标签同色），不再加 ★ 前缀
                    // 地区标签只写地名 + 价格：旗帜 emoji 在 Windows 上渲染成两个字母，和实色标签也不搭
                    const label = (REGION_INFO[r.cc] ? (IS_ZH ? REGION_INFO[r.cc].zh : REGION_INFO[r.cc].en) : r.cc)
                        + ' ' + fmtMoney(r.amount, r.currency);
                    let tip = r.title || '';
                    if (r.delta != null && !r.own) {
                        tip += (IS_ZH ? '（比你现在贵 ' : ' (+') + (r.delta > 0 ? r.delta + '%' : (IS_ZH ? '便宜 ' : '-') + Math.abs(r.delta) + '%')
                            + (IS_ZH ? '）' : ')');
                    }
                    tags.push(`<span class="sce-tag${cls}" title="${esc(tip)}">${esc(label)}</span>`);
                });
            }
        }
        if (settings.showItad && row.enrich && row.enrich.itad) {
            const low = row.enrich.itad;
            if (!low.none && low.price) {
                const lowCny = fxRate(low.currency, target);
                const ownCny = fxRate(cur, target);
                if (lowCny && ownCny && row.finalAmount != null) {
                    const lowVal = low.price * lowCny.per;
                    const ownVal = row.finalAmount * ownCny.per;
                    // v1.6.0：三档位（playbook 场景 C）—— at=史低 / wait=等一等（贵>30%）/ near=近史低
                    const tier = Core.low.tier(ownVal, lowVal);
                    if (tier.tier === 'at') {
                        tags.push(`<span class="sce-tag is-low" title="${esc(t('现价已到达 ITAD 史低', 'At the all-time low'))}">${esc(t('史低 ', 'low '))}${esc(fmtMoney(low.price, low.currency))}</span>`);
                    } else if (tier.tier === 'wait') {
                        const gapPct = Math.round(tier.gap * 100);
                        tags.push(`<span class="sce-tag is-wait" title="${esc(t('现价比史低贵，建议等打折再买', 'Above the all-time low; consider waiting for a sale'))}">${esc(t('等一等 ', 'wait '))}${esc(t('史低 ', 'low '))}${esc(fmtMoney(low.price, low.currency))}（+${gapPct}%）</span>`);
                    } else {
                        tags.push(`<span class="sce-tag is-near">${esc(t('近史低 ', 'near low '))}${esc(fmtMoney(low.price, low.currency))}</span>`);
                    }
                }
            }
        }

        // v1.4.0：卖卡回血（steam.tools 快照；缺汇率/缺价不显示）
        const roiTag = cardRoiTag(row);
        if (roiTag) tags.push(roiTag);

        // 「已拥有」标记：只读页面全局 owned apps；
        // 拿不到拥有态（未登录 / 全局不存在）就什么都不显示，绝不显示「未拥有」。
        if (rowIsOwned(row)) {
            tags.push(`<span class="sce-tag sce-owned" title="${esc(t('你已拥有这款游戏', 'You already own this game'))}">${esc(t('已拥有', 'Owned'))}</span>`);
        }

        let tagsBox = row.rowEl.querySelector('.sce-tags[data-sce-owned]');
        const tagHtml = tags.join('');
        if (tagHtml) {
            tagsBox = ensureRowBox(row, 'sce-tags');
            setOwnedHtml(tagsBox, tagHtml);
        } else {
            removeOwned(tagsBox);
            tagsBox = null;
        }

        // 快捷外链 chip（Steam / SteamDB / ProtonDB / HLTB）：固定排在徽章行**下面**
        const chipHtml = gameLinksHtml(row);
        const linksBox = row.rowEl.querySelector('.sce-links[data-sce-owned]');
        if (chipHtml) {
            const box = ensureRowBox(row, 'sce-links', tagsBox);
            setOwnedHtml(box, chipHtml);
            // 徽章行刚被补回时可能插到 chip 行之后；搬回同一节点即可，不重建（不闪）。
            if (tagsBox && tagsBox.parentElement === box.parentElement && tagsBox.nextElementSibling !== box) {
                tagsBox.parentElement.insertBefore(box, tagsBox.nextSibling);
            }
        } else {
            removeOwned(linksBox);
        }
    }

    let shelveRowUidSeq = 0;

    /** 按钮去重 key：稳定身份 + DOM 节点唯一 ID（同款商品两行不能合并成一个按钮） */
    function shelveKeyOf(row) {
        if (!row.rowEl.__sceRowUid) row.rowEl.__sceRowUid = 'r' + (++shelveRowUidSeq);
        const id = rowKeyOf(row) || ('t:' + (row.title || ''));
        return id + '@' + row.rowEl.__sceRowUid;
    }

    /**
     * 行内「暂存」按钮：按行身份全局去重，复用同一个节点。
     * 旧实现只在 rowEl 里查重 —— 按钮挂在移除控件所在的容器（React 重绘后可能换位置），
     * 查不到就再注入一个，于是页面上出现两个「暂存」并且其中一个随重绘闪一下又消失。
     */
    function ensureShelveButton(row) {
        if (!row.removeEl) return;
        const rowEl = row.rowEl;
        if (rowEl.querySelector('.sgsh-shelve-btn')) return;  // SGLV 已注入，避免双按钮
        const host = row.removeEl.parentElement || rowEl;
        const key = shelveKeyOf(row);
        let btn = null;
        document.querySelectorAll('.sce-shelve-btn[data-sce-shelve-key]').forEach(el => {
            const k = el.getAttribute('data-sce-shelve-key');
            if (k !== key) {
                // React 换了整行 DOM：旧行的按钮留在页面上就是「闪一下又消失」的残留
                if (el.__sceRowTarget && !el.__sceRowTarget.isConnected) removeOwned(el);
                return;
            }
            if (!btn && el.isConnected) { btn = el; return; }
            removeOwned(el);   // 同行多余的 / 已脱离文档的陈旧按钮
        });
        if (!btn) {
            btn = document.createElement('button');
            btn.className = 'sce-shelve-btn';
            btn.type = 'button';
            btn.textContent = t('暂存', 'Stash');
            btn.title = t('加入暂存箱（会从购物车移除）', 'Move to shelf (removes from cart)');
            btn.setAttribute('data-sce-owned', '1');
            btn.setAttribute('data-sce-shelve-key', key);
            btn.setAttribute('data-sce-plugin-ui', '1');
            btn.setAttribute('data-sglv-plugin-ui', '1');
            btn.addEventListener('click', async (e) => {
                e.preventDefault(); e.stopPropagation();
                btn.disabled = true;
                await shelveRow(btn.__sceRow || row);
                setTimeout(() => location.reload(), 500);
            });
        }
        // 节点复用时闭包里是创建那轮的 row；每轮刷新指向当前行，避免点到已失效的旧 DOM
        btn.__sceRow = row;
        btn.__sceRowTarget = rowEl;
        if (btn.parentElement !== host || btn.nextElementSibling !== row.removeEl) {
            host.insertBefore(btn, row.removeEl);
        }
    }

    /* =================================================================
     * §12 右下角浮动面板
     * ================================================================= */

    const panelState = { open: true, tab: 'cart', collapsed: false, root: null };

    function ensurePanel() {
        if (panelState.root && panelState.root.isConnected) return panelState.root;
        const root = document.createElement('div');
        root.className = 'sce-panel' + (panelState.collapsed ? ' is-collapsed' : '');
        root.id = 'sce-panel';
        root.setAttribute('data-sce-plugin-ui', '1');
        root.setAttribute('data-sglv-plugin-ui', '1');
        root.innerHTML =
            `<div class="sce-head">
                <span class="sce-head-title">${esc(t('购物车增强', 'Cart Enhanced'))}</span>
                <span class="sce-head-sub" id="sce-head-sub"></span>
                <button class="sce-head-btn" id="sce-collapse" title="${esc(t('折叠 / 展开', 'Collapse / expand'))}">${esc(panelState.collapsed ? t('展开', 'Expand') : t('收起', 'Collapse'))}</button>
                <button class="sce-head-btn" id="sce-settings" title="${esc(t('设置', 'Settings'))}">${esc(t('设置', 'Settings'))}</button>
            </div>
            <div class="sce-tabs">
                <button class="sce-tab is-active" data-sce-tab="cart">${esc(t('购物车', 'Cart'))}</button>
                <button class="sce-tab" data-sce-tab="card">${esc(t('卡牌回本', 'Card ROI'))}<span class="sce-badge" id="sce-card-count">0</span></button>
                <button class="sce-tab" data-sce-tab="shelf">${esc(t('暂存箱', 'Shelf'))}<span class="sce-badge" id="sce-shelf-count">0</span></button>
                <button class="sce-tab" data-sce-tab="manage">${esc(t('批量', 'Batch'))}</button>
                <button class="sce-tab" data-sce-tab="fx">${esc(t('汇率', 'FX'))}</button>
            </div>
            <div class="sce-panel-body" id="sce-panel-body"></div>`;
        (document.body || document.documentElement).appendChild(root);
        panelState.root = root;

        root.addEventListener('click', (e) => {
            const tabBtn = e.target.closest && e.target.closest('[data-sce-tab]');
            if (tabBtn) {
                panelState.tab = tabBtn.getAttribute('data-sce-tab');
                renderPanel();
                return;
            }
            const act = e.target.closest && e.target.closest('[data-sce-act]');
            if (act) {
                handlePanelAction(act.getAttribute('data-sce-act'), act.getAttribute('data-sce-id'));
                return;
            }
            if (e.target.id === 'sce-collapse') {
                panelState.collapsed = !panelState.collapsed;
                root.classList.toggle('is-collapsed', panelState.collapsed);
                e.target.textContent = panelState.collapsed ? t('展开', 'Expand') : t('收起', 'Collapse');
                lsSet(CFG.PANEL_KEY, { collapsed: panelState.collapsed, tab: panelState.tab });
                return;
            }
            if (e.target.id === 'sce-settings') { openSettings(); return; }
        });
        // v1.8.0 dry-run 勾选：change 事件改状态后重渲（HTML 由状态确定性生成，幂等不误伤）
        root.addEventListener('change', (e) => {
            const key = e.target && e.target.getAttribute && e.target.getAttribute('data-sce-dry');
            if (key && managePreview && !managePreview.done) {
                managePreview.rows = Core.dryrun.toggle(managePreview.rows, key, !!e.target.checked);
                renderPanel();
            }
        });
        return root;
    }

    async function handlePanelAction(act, id) {
        if (act === 'refresh-cards') {
            toast(t('正在刷新卡牌数据…', 'Refreshing card data…'), 'info');
            await loadSetMarketData(true);
            renderPanel();
            return;
        }
        if (act === 'refresh-fx') {
            toast(t('正在刷新汇率…', 'Refreshing FX…'), 'info');
            await ensureFx(true);
            renderPanel();
            return;
        }
        if (act === 'refresh-region') {
            toast(t('正在跨区比价…', 'Comparing regions…'), 'info');
            await enrichRows(true);
            renderPanel();
            return;
        }
        if (act === 'shelve-all') { await shelveAll(); return; }
        if (act === 'shelve-row') {
            const row = cartState.rows.filter(r => String(r.appid) === String(id))[0];
            if (row) { await shelveRow(row); setTimeout(() => location.reload(), 500); }
            return;
        }
        if (act === 'restore') {
            const rec = readShelf().filter(r => r.id === id)[0];
            if (!rec) return;
            // C11 二次防护：面板 DOM 可能是在状态变化前渲染的（另一个标签页刚加购）。
            // 对 inCart 记录放行恢复 = 再请求一次加购，语义错误。
            if (Core.shelf.isInCart(rec)) {
                toast(t('这项已在购物车中，无需恢复', 'Already in the cart; no restore needed'), 'info');
                renderPanel();
                return;
            }
            toast(t('正在恢复…', 'Restoring…'), 'info');
            const r = await restoreItem(rec);
            if (r.ok) {
                removeShelfItem(id);
                toast(t('已恢复到购物车', 'Restored to the cart'), 'success');
                setTimeout(() => location.reload(), 700);
            } else {
                toast(t('恢复失败：', 'Restore failed: ') + (r.err || t('未知错误', 'unknown error')), 'error');
            }
            return;
        }
        if (act === 'del-shelf') {
            removeShelfItem(id);
            return;
        }
        if (act === 'manage-import') { await manageImport(); return; }
        if (act === 'manage-wishlist') { await manageWishlistImport(); return; }
        if (act === 'manage-export') { await manageExport(); return; }
        if (act === 'manage-copy') { copyManageText(); return; }
        if (act === 'manage-gift') { await manageEditCart(true); return; }
        if (act === 'manage-self') { await manageEditCart(false); return; }
        if (act === 'manage-clear') { await manageClearCart(); return; }
        if (act === 'dry-confirm') { await managePreviewConfirm(); return; }
        if (act === 'dry-cancel') { managePreview = null; renderPanel(); return; }
        if (act === 'dry-all' || act === 'dry-sale') {
            if (managePreview && !managePreview.done) {
                managePreview.rows = Core.dryrun.bulk(managePreview.rows, act === 'dry-all' ? 'all' : 'sale');
                renderPanel();
            }
            return;
        }
        if (act === 'dry-copy-card') { copyManageText(); return; }
        if (act === 'open-settings') { openSettings(); return; }
    }

    function panelBodyHtml() {
        if (panelState.tab === 'cart') return cartTabHtml();
        if (panelState.tab === 'card') return cardTabHtml();
        if (panelState.tab === 'shelf') return shelfTabHtml();
        if (panelState.tab === 'manage') return manageTabHtml();
        return fxTabHtml();
    }

    function updateManageCount() {
        const c = document.getElementById('sce-manage-count');
        if (!c) return;
        const mbox = document.getElementById('sce-manage-text');
        const st = Core.textStats(mbox ? mbox.value : '');
        const next = t('有效行 ', 'Non-empty lines: ') + st.lines + t(' · 共 ', ' · chars: ') + st.chars + t(' 字符', '');
        if (c.textContent !== next) c.textContent = next;
    }

    /** v1.7.0 批量管理页 + v1.8.0 智能导入：清单输入 + 预览/愿望单 + 导入/导出/复制 + 送礼/自用/清空 */
    function manageTabHtml() {
        // 清单正文不拼进 HTML：否则用户边打字边被后台 renderPanel 重建 textarea。
        // 值在 renderPanel 里直接写 DOM，HTML 保持恒定 → 幂等判定不会误伤光标。
        const placeholder = [
            t('每行一项，支持：', 'One per line; accepts:'),
            'https://store.steampowered.com/app/1525700/',
            'a/1525700   s/123456   b/789',
            t('纯数字 = appid；# 后是注释', 'A bare number = appid; text after # is a comment'),
            t('游戏名（中/英文，可带排名序号）：', 'Game names (any language, rank prefixes OK):'),
            t('黑神话：悟空', 'Black Myth: Wukong'),
            t('Hades II', 'Hades II'),
        ].join('\n');
        return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('批量管理', 'Batch manager'))}</div>
                <textarea class="sce-manage-text" id="sce-manage-text" spellcheck="false" placeholder="${esc(placeholder)}"></textarea>
                <div class="sce-manage-meta" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:4px;font-size:11px;color:#8fa3bf"><span id="sce-manage-count"></span><span>${esc(t('Ctrl/Cmd + Enter 预览并导入', 'Ctrl/Cmd + Enter to preview & import'))}</span></div>
                <label class="sce-check"><input type="checkbox" id="sce-manage-onsale">${esc(t('导出只列在打折的（导入预览里无折扣项默认不勾）', 'Export sales only (full-price rows unticked in the import preview)'))}</label>
                <div class="sce-manage-ops">
                    <button class="sce-btn is-primary" data-sce-act="manage-import">${esc(t('预览并导入', 'Preview & import'))}</button>
                    <button class="sce-btn" data-sce-act="manage-wishlist">${esc(t('愿望单折扣', 'Wishlist sales'))}</button>
                    <button class="sce-btn" data-sce-act="manage-export">${esc(t('导出购物车', 'Export'))}</button>
                    <button class="sce-btn" data-sce-act="manage-copy">${esc(t('复制清单', 'Copy'))}</button>
                </div>
                <div class="sce-manage-ops">
                    <button class="sce-btn" data-sce-act="manage-gift">${esc(t('转送礼', 'To gift'))}</button>
                    <button class="sce-btn" data-sce-act="manage-self">${esc(t('转自用', 'To self'))}</button>
                    <button class="sce-btn is-danger" data-sce-act="manage-clear">${esc(t('清空购物车', 'Clear cart'))}</button>
                </div>
                <div class="sce-manage-status" id="sce-manage-status"></div>
            </div>
            ${managePreviewHtml()}
            <div class="sce-sec">
                <div class="sce-note">${esc(t('导入先出预览：本人/家庭库已有、无折扣、低置信名称匹配默认不勾，确认后才加购（同源表单 + sessionid，3 并发，成败以 GetCart 回读为准）。导出走 um 网关，不可用时退回当前页 DOM 行。转送礼 / 清空均会二次确认。', 'Import opens a preview first: owned/family-library, full-price and low-confidence name matches are unticked by default; adding happens only after you confirm (same-origin form + sessionid, 3-way pool, verified by cart read-back). Export uses the um gateway with a DOM fallback. Gift/clear ask for confirmation.'))}</div>
            </div>`;
    }

    function cartTabHtml() {
        const rows = cartState.rows;
        const cur = cartState.cur;
        const tot = cartState.totals;
        const rate = fxRate(cur, settings.targetCur);
        const cnyTotal = rate ? tot.final * rate.per : null;

        // v1.6.0 合计净成本卡（playbook 场景 A）：全车 vs 全史低 —— 有 ITAD 数据的项才计入
        const lowItems = rows.map(r => ({
            key: r.appid != null ? String(r.appid) : (r.title || ''),
            own: r.finalAmount,
            cur: cur,
            low: (r.enrich && r.enrich.itad && !r.enrich.itad.none && r.enrich.itad.price)
                ? { price: r.enrich.itad.price, currency: r.enrich.itad.currency }
                : null,
        }));
        const lowStats = Core.low.summary(lowItems, fxRate, settings.targetCur);
        const lowVal = lowStats.n
            ? (lowStats.extraVal > 0
                ? t('多 ', '+') + fmtMoney(lowStats.extraVal, settings.targetCur)
                : t('已达史低', 'at low'))
            : null;

        // v1.9.0：合计改成一张账单 —— 头行是折成目标币种的大字总额（外币看不懂才是痛点），下面逐项对账
        const kpis = [
            `<div class="sce-kpi"><div class="sce-kpi-label">${esc(t('现价合计', 'Current total'))}</div>
                <div class="sce-kpi-value">${esc(fmtMoney(tot.final, cur))}</div></div>`,
            `<div class="sce-kpi"><div class="sce-kpi-label">${esc(t('原价合计', 'List total'))}</div>
                <div class="sce-kpi-value">${esc(fmtMoney(tot.regular, cur))}</div></div>`,
            `<div class="sce-kpi"><div class="sce-kpi-label">${esc(t('折扣力度', 'Discount'))}</div>
                <div class="sce-kpi-value ${tot.final > 0 && tot.final < tot.regular ? 'is-green' : ''}">${esc(tot.regular > 0 ? Math.round((1 - tot.final / tot.regular) * 100) + '%' : '—')}</div></div>`,
            `<div class="sce-kpi"><div class="sce-kpi-label">${esc(t('比史低', 'vs all-time low'))}</div>
                <div class="sce-kpi-value ${lowStats.n && lowStats.extraVal <= 0 ? 'is-green' : ''}">${esc(lowVal == null ? '—' : lowVal)}</div>
                <div class="sce-kpi-sub">${lowStats.n ? esc(t('已史低 ' + lowStats.atLow + ' · 建议等 ' + lowStats.wait, lowStats.atLow + ' at low · ' + lowStats.wait + ' to wait')) + ' · ' + lowStats.n + esc(t(' 项有数据', ' tracked')) : ''}</div></div>`,
        ].join('');

        let list = '';
        if (!rows.length) {
            list = `<div class="sce-empty">${esc(t('购物车是空的', 'Your cart is empty'))}</div>`;
        } else {
            list = rows.map(r => {
                const r2 = r.enrich && r.enrich.rate;
                const cny = r2 && r.finalAmount != null ? r.finalAmount * r2.per : null;
                const end = r.enrich && r.enrich.endTs;
                const meta = [];
                if (r.pct) meta.push('-' + r.pct + '%');
                if (end) meta.push(remainText(end));
                if (r.enrich && r.enrich.cheapest) {
                    const cc = r.enrich.cheapest.cc;
                    meta.push(t('最便宜 ', 'cheapest ') + (REGION_INFO[cc] ? (IS_ZH ? REGION_INFO[cc].zh : REGION_INFO[cc].en) : cc));
                }
                if (r.enrich && r.enrich.regions) {
                    r.enrich.regions.filter(x => !x.own && x.delta != null).forEach(x => {
                        const nm = REGION_INFO[x.cc] ? (IS_ZH ? REGION_INFO[x.cc].zh : REGION_INFO[x.cc].en) : x.cc;
                        meta.push(nm + ' ' + (x.delta > 0 ? '+' : '') + x.delta + '%');
                    });
                }
                return `<div class="sce-row">
                    <div class="sce-row-main">
                        <div class="sce-row-name" title="${esc(r.title)}">${esc(r.title)}</div>
                        <div class="sce-row-meta">${esc(meta.join(' · ') || (r.finalText || ''))}</div>
                    </div>
                    <div class="sce-row-side">
                        <div class="sce-row-price">${esc(r.finalText || '—')}</div>
                        <div class="sce-row-cny">${esc(cny == null ? '≈ —' : '≈ ' + fmtMoney(cny, settings.targetCur))}</div>
                    </div>
                    <button class="sce-row-act" data-sce-act="shelve-row" data-sce-id="${esc(r.appid)}" title="${esc(t('暂存这一项', 'Stash this item'))}">${esc(t('暂存', 'Stash'))}</button>
                </div>`;
            }).join('');
        }

        const inCnyLabel = t('折合人民币', 'In ' + settings.targetCur);
        const totalHead = rows.length
            ? `<div class="sce-total">
                    <div class="sce-total-label">${esc(inCnyLabel)}</div>
                    <div class="sce-total-value">${esc(cnyTotal == null ? '—' : fmtMoney(cnyTotal, settings.targetCur))}</div>
                    <div class="sce-total-sub">${cur && cur !== settings.targetCur ? esc(fmtMoney(tot.final, cur)) + ' · ' : ''}${esc(rows.length + t(' 项', ' items'))}${lowStats.n ? ' · ' + esc(t('比史低合计 ', 'vs all-time low ') + lowVal) : ''}</div>
                </div>`
            : '';

        return `<div class="sce-sec">
                ${totalHead}
                <div class="sce-kpi-row">${kpis}</div>
            </div>
            <div class="sce-sec">
                <div class="sce-sec-title">${esc(t('明细', 'Items'))}</div>
                <div class="sce-list">${list}</div>
            </div>
            <div class="sce-btn-row">
                <button class="sce-btn is-primary" data-sce-act="shelve-all">${esc(t('暂存购物车', 'Stash cart'))}</button>
                <button class="sce-btn" data-sce-act="refresh-region">${esc(t('刷新跨区比价', 'Refresh regions'))}</button>
                <button class="sce-btn" data-sce-act="refresh-fx">${esc(t('刷新汇率', 'Refresh FX'))}</button>
            </div>`;
    }

    function shelfTabHtml() {
        const items = readShelf();
        const foreign = items.filter(it => it.steamid && currentSteamId() && it.steamid !== currentSteamId());
        let list = '';
        if (!items.length) {
            list = `<div class="sce-empty">${esc(t('暂存箱是空的', 'The shelf is empty'))}</div>`;
        } else {
            list = items.map(it => {
                const meta = [];
                if (it.pct) meta.push('-' + it.pct + '%');
                if (it.endTs) meta.push(remainText(it.endTs));
                if (it.price) meta.push(fmtMoney(it.price, it.currency || ''));
                const isForeign = foreign.indexOf(it) >= 0;
                // C11：inCart = 此刻就在购物车里。它不该出现「恢复」—— 点了会再请求一次
                // 加购（Steam 同 package 不重复成行，但语义是错的）。缺省按 shelved 兼容老记录。
                const inCart = Core.shelf.isInCart(it);
                if (inCart) meta.unshift(t('已在购物车', 'In cart'));
                return `<div class="sce-row"${isForeign ? ' style="border-left-color:#e05c5c"' : ''}>
                    <div class="sce-row-main">
                        <div class="sce-row-name" title="${esc(it.displayName || it.targetName || '')}">${esc(it.displayName || it.targetName || t('（未命名）', '(unnamed)'))}</div>
                        <div class="sce-row-meta">${esc(meta.join(' · ') || (it.kind || ''))}${isForeign ? ' · ' + esc(t('其他账号', 'other account')) : ''}</div>
                    </div>
                    ${inCart
                        ? `<span class="sce-row-act is-static" title="${esc(t('这项已在购物车中，无需恢复', 'Already in the cart; no restore needed'))}">${esc(t('已在购物车', 'In cart'))}</span>`
                        : `<button class="sce-row-act" data-sce-act="restore" data-sce-id="${esc(it.id)}">${esc(t('恢复', 'Restore'))}</button>`}
                    <button class="sce-row-act is-danger" data-sce-act="del-shelf" data-sce-id="${esc(it.id)}">${esc(t('删除', 'Delete'))}</button>
                </div>`;
            }).join('');
        }

        return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('暂存箱', 'Shelf'))} · ${items.length}</div>
                <div class="sce-list">${list}</div>
            </div>
            <div class="sce-note">${esc(t('与「游戏库查看器」(SGLV)、「愿望单侧栏」共用同一份暂存数据。侧栏加购的记录标为「已在购物车」，这里不提供恢复。', 'Shared with the Steam Game Library Viewer (SGLV) and the Wishlist Sidebar. Items added from the sidebar are marked "In cart" and have no restore action.'))}</div>
            <div class="sce-btn-row">
                <button class="sce-btn is-primary" data-sce-act="shelve-all">${esc(t('暂存购物车', 'Stash cart'))}</button>
                <button class="sce-btn" data-sce-act="open-settings">${esc(t('设置', 'Settings'))}</button>
            </div>`;
    }

    /** 卡牌回本行：购物车里能匹配到套装数据的项 */
    function cardTabRows() {
        const out = [];
        for (const row of cartState.rows) {
            const sets = setMarketForRow(row);
            if (!sets.length) continue;
            const price = Number(row.finalAmount);
            if (!(price > 0)) continue;
            const dropUsdCents = sets.reduce((s, x) => s + (Number(x.discount) || 0), 0);
            if (!(dropUsdCents > 0)) continue;
            out.push({ row: row, sets: sets, price: price, dropUsdCents: dropUsdCents });
        }
        return out;
    }

    function cardTabHtml() {
        const cur = cartState.cur;
        const target = settings.targetCur;
        const rUsd = fxRate('USD', target);
        const rCur = fxRate(cur, target);
        const canConvert = !!(rUsd && rCur);
        const rawRows = cardTabRows();

        const items = rawRows.map(x => {
            const drop = canConvert ? (x.dropUsdCents / 100) * rUsd.per : null;
            const price = canConvert ? x.price * rCur.per : null;
            const roi = (drop != null && price > 0) ? drop / price : null;
            return { row: x.row, sets: x.sets, cards: x.sets.reduce((s, v) => s + v.cards, 0),
                setPriceUsdCents: x.sets.reduce((s, v) => s + v.normalPrice, 0),
                drop: drop, price: price, roi: roi };
        });
        items.sort((a, b) => (b.roi || 0) - (a.roi || 0));

        const totalDrop = items.reduce((s, x) => s + (x.drop || 0), 0);
        const totalPrice = items.reduce((s, x) => s + (x.price || 0), 0);
        const totalRoi = totalPrice > 0 ? totalDrop / totalPrice : null;
        const net = totalPrice - totalDrop;
        const pct = (r) => (r == null ? '—' : (r >= 1 ? '≥100%' : Math.round(r * 100) + '%'));
        const money = (v) => (v == null || !isFinite(v) ? '—' : fmtMoney(v, target));

        if (!rawRows.length) {
            const loading = !!_sceSetMarketPromise;
            return `<div class="sce-sec">
                    <div class="sce-sec-title">${esc(t('卡牌回本', 'Card ROI'))}</div>
                    <div class="sce-empty">${esc(loading
                        ? t('正在加载卡牌数据…', 'Loading card data…')
                        : t('购物车里没有匹配到卡牌数据的游戏。', 'No card-enabled games found in the cart.'))}</div>
                    <div class="sce-note">${esc(t('数据来自 steam.tools 全库套装快照（非实时）；旧 Steam 市场搜索接口已下线，不再使用。', 'Data comes from the steam.tools set snapshot (not real-time); the old Steam market search endpoint is no longer used.'))}</div>
                    <div class="sce-btn-row">
                        <button class="sce-btn" data-sce-act="refresh-cards">${esc(t('刷新卡牌数据', 'Refresh card data'))}</button>
                    </div>
                </div>`;
        }

        const rowsHtml = items.map(x => {
            const name = x.row.title || x.sets.map(s => s.game).join(' / ');
            const meta = [];
            meta.push(t('卡牌 ', 'cards ') + x.cards);
            if (canConvert) {
                meta.push(t('套价 ', 'set ') + money(x.setPriceUsdCents / 100 * rUsd.per));
                meta.push(t('卡均价 ', 'avg ') + money(x.cards > 0 ? (x.setPriceUsdCents / x.cards) / 100 * rUsd.per : null));
                meta.push(t('现价 ', 'price ') + money(x.price));
            }
            if (x.sets.some(s => s.f2p)) meta.push('F2P');
            const roiCls = x.roi == null ? '' : (x.roi >= 0.5 ? ' is-green' : (x.roi >= 0.2 ? ' is-amber' : ''));
            return `<div class="sce-row">
                <div class="sce-row-main">
                    <div class="sce-row-name" title="${esc(name)}">${esc(name)}</div>
                    <div class="sce-row-meta">${esc(meta.join(' · '))}</div>
                </div>
                <div class="sce-row-side">
                    <div class="sce-row-price${roiCls}">${esc(pct(x.roi))}</div>
                    <div class="sce-row-cny">${esc(money(x.drop))}</div>
                </div>
            </div>`;
        }).join('');

        return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('卡牌回本', 'Card ROI'))}</div>
                <div class="sce-kpi-row">
                    <div class="sce-kpi"><div class="sce-kpi-label">${esc(t('有卡项', 'Card items'))}</div><div class="sce-kpi-value">${items.length}</div></div>
                    <div class="sce-kpi"><div class="sce-kpi-label">${esc(t('可回血合计', 'Recoverable'))}</div><div class="sce-kpi-value is-green">${esc(money(canConvert ? totalDrop : null))}</div></div>
                    <div class="sce-kpi"><div class="sce-kpi-label">${esc(t('有卡项花费', 'Card-game spend'))}</div><div class="sce-kpi-value">${esc(money(canConvert ? totalPrice : null))}</div></div>
                    <div class="sce-kpi"><div class="sce-kpi-label">${esc(t('回本比例', 'Recovery'))}</div><div class="sce-kpi-value is-accent">${esc(pct(canConvert ? totalRoi : null))}</div></div>
                </div>
            </div>
            <div class="sce-sec">
                <div class="sce-sec-title">${esc(t('逐项回本', 'Per-game recovery'))}</div>
                <div class="sce-list">${rowsHtml}</div>
                <div class="sce-note">${esc(canConvert
                    ? t('回本后净成本约 ', 'Net cost after card drops ≈ ') + money(Math.max(0, net))
                        + (net < 0 ? t('（倒赚 ', ' (net gain ') + money(-net) + t('）', ')') : '')
                    : t('汇率未就绪，暂时无法把 USD 参考价折算为目标币种。', 'FX is not ready, so USD reference prices cannot be converted yet.'))}</div>
                <div class="sce-note">${esc(t('回血 = 卖光该游戏全部掉卡的净收益（已扣手续费，steam.tools 快照，非实时）；不含闪卡 / 活动卡；F2P 掉卡需先消费；捆绑包按包含游戏合计。', 'Recovery = net proceeds from selling all card drops (fees deducted, steam.tools snapshot, not real-time); excludes foil/event cards; F2P drops require prior spend; bundles sum their included games.'))}</div>
                <div class="sce-btn-row">
                    <button class="sce-btn" data-sce-act="refresh-cards">${esc(t('刷新卡牌数据', 'Refresh card data'))}</button>
                    <button class="sce-btn" data-sce-act="open-settings">${esc(t('设置', 'Settings'))}</button>
                </div>
            </div>`;
    }

    function fxTabHtml() {
        const cur = cartState.cur;
        const target = settings.targetCur;
        const snap = fxSnapshot();
        const rate = fxRate(cur, target);
        const lines = [];
        if (rate) {
            lines.push(`<div class="sce-rate-line"><span>${esc(t('当前口径', 'Current rate'))}</span><b>1 ${esc(cur || '?')} = ${esc(rate.per.toFixed(6))} ${esc(target)}</b></div>`);
            lines.push(`<div class="sce-rate-line"><span>${esc(t('来源', 'Source'))}</span><b>${esc(rate.source)}</b></div>`);
            lines.push(`<div class="sce-rate-line"><span>${esc(t('牌价日期', 'Rate date'))}</span><b>${esc(rate.date ? new Date(rate.date).toLocaleDateString('zh-CN') : t('接口未提供', 'not provided'))}</b></div>`);
        } else {
            lines.push(`<div class="sce-rate-line"><span>${esc(t('当前口径', 'Current rate'))}</span><b>—</b></div>`);
        }
        if (snap) {
            if (snap.steam) lines.push(`<div class="sce-rate-line"><span>${esc(t('Steam 参考价', 'Steam reference'))}</span><b>${esc(snap.steam.toFixed(6))}</b></div>`);
            if (snap.spot) lines.push(`<div class="sce-rate-line"><span>${esc(t('即期牌价', 'Market spot'))}</span><b>${esc(snap.spot.toFixed(6))}</b></div>`);
            if (snap.divergence != null) {
                const cls = snap.divergence > 0.03 ? ' is-warn' : '';
                lines.push(`<div class="sce-src${cls}">${esc(t('两个口径相差 ', 'Anchor divergence: ') + (snap.divergence * 100).toFixed(2) + '%')}</div>`);
            }
        }
        if (fxState.error) lines.push(`<div class="sce-src is-warn">${esc(t('汇率加载出错：', 'FX error: ') + fxState.error)}</div>`);

        const conv = (function () {
            if (!rate || !cur) return '';
            const n = Number(document.getElementById('sce-calc-amt') ? document.getElementById('sce-calc-amt').value : 0);
            const v = n * rate.per;
            return isFinite(v) ? `<div class="sce-rate-line"><span>${esc(t('换算', 'Convert'))}</span><b>${esc(fmtMoney(n, cur))} ≈ ${esc(fmtMoney(v, target))}</b></div>` : '';
        })();

        return `<div class="sce-sec">
                <div class="sce-sec-title">${esc(t('汇率', 'Exchange rate'))}</div>
                ${lines.join('')}
            </div>
            <div class="sce-sec">
                <div class="sce-sec-title">${esc(t('换算器', 'Calculator'))}</div>
                <div class="sce-field">
                    <label>${esc(t('金额（', 'Amount (') + (cur || '?') + t('）', ')'))}</label>
                    <input type="number" id="sce-calc-amt" value="1" min="0" step="any">
                </div>
                ${conv}
                <div class="sce-note">${esc(t('换算器输入后按回车即可。', 'Press Enter after typing.'))}</div>
            </div>
            <div class="sce-btn-row">
                <button class="sce-btn" data-sce-act="refresh-fx">${esc(t('强制刷新汇率', 'Force refresh FX'))}</button>
                <button class="sce-btn" data-sce-act="open-settings">${esc(t('设置', 'Settings'))}</button>
            </div>`;
    }

    function renderPanel() {
        const root = ensurePanel();
        const body = root.querySelector('#sce-panel-body');
        // 面板也走幂等：自激轮询 / 倒计时期间内容没变就别整体重建 DOM
        const html = panelBodyHtml();
        if (body && body.__sceHtml !== html) { body.innerHTML = html; body.__sceHtml = html; }
        root.querySelectorAll('.sce-tab').forEach(b => {
            b.classList.toggle('is-active', b.getAttribute('data-sce-tab') === panelState.tab);
        });
        const cnt = root.querySelector('#sce-shelf-count');
        if (cnt) cnt.textContent = String(readShelf().length);
        const cardCnt = root.querySelector('#sce-card-count');
        if (cardCnt) cardCnt.textContent = String(cardTabRows().length);
        const sub = root.querySelector('#sce-head-sub');
        if (sub) {
            const cur = cartState.cur;
            sub.textContent = cur ? (cartState.rows.length + ' ' + t('项', 'items') + ' · ' + symOf(cur)) : '';
        }
        // 换算器输入联动
        const calc = root.querySelector('#sce-calc-amt');
        if (calc && !calc.__bound) {
            calc.__bound = true;
            calc.addEventListener('keydown', (e) => { if (e.key === 'Enter') renderPanel(); });
            calc.addEventListener('change', () => renderPanel());
        }
        // v1.7.0：清单输入即时落盘 —— React 重绘/面板重画都不会吞掉用户正在编辑的内容
        const mbox = root.querySelector('#sce-manage-text');
        if (mbox) {
            const saved = lsGet(MANAGE_TEXT_KEY, '') || '';
            // 正在输入时不抢光标；仅在值确实不同且没聚焦时回填（重绘/切页签后恢复）
            if (mbox.value !== saved && document.activeElement !== mbox) mbox.value = saved;
            if (!mbox.__bound) {
                mbox.__bound = true;
                mbox.addEventListener('input', () => { lsSet(MANAGE_TEXT_KEY, mbox.value); updateManageCount(); });
                mbox.addEventListener('keydown', (e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handlePanelAction('manage-import');
                    }
                });
            }
            updateManageCount();
        }
    }

    /* =================================================================
     * §13 设置弹窗
     * ================================================================= */

    function openSettings() {
        const cur = cartState.cur || '';
        const toggle = (id, checked, title, desc) => `
            <label class="sce-set-toggle">
                <span class="sce-set-toggle-copy"><strong>${esc(title)}</strong><small>${esc(desc)}</small></span>
                <span class="sce-set-switch"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}><span class="sce-set-slider"></span></span>
            </label>`;
        const body = `
            <div class="sce-settings-grid">
                <div class="sce-set-intro">
                    <strong>${esc(t('第一次使用？保持默认设置即可。', 'First time here? The defaults are ready to use.'))}</strong>
                    ${esc(t('换算、倒计时和跨区比价无需密钥。只有想查看“历史最低价”时，才需要填写下方 ITAD API Key。所有修改点击底部“保存设置”后生效。', 'Conversion, countdowns and region prices need no key. Only ITAD all-time lows require the API key below. Click “Save settings” to apply your changes.'))}
                </div>

                <section class="sce-set-card">
                    <div class="sce-set-card-title">${esc(t('显示内容', 'Display'))}</div>
                    <p class="sce-set-desc">${esc(t('选择购物车商品下方要显示的信息。关闭某项只会隐藏标注，不影响 Steam 购物车本身。', 'Choose which annotations appear below cart items. Turning one off never changes the Steam cart itself.'))}</p>
                    ${toggle('sce-s-showFinal', settings.showFinal, t('现价换算', 'Current-price conversion'), t('在折后价旁显示目标货币估算值。', 'Show an estimate next to the discounted price.'))}
                    ${toggle('sce-s-showOriginal', settings.showOriginal, t('原价换算', 'List-price conversion'), t('换算划线原价，方便比较折扣前后的金额。', 'Convert the crossed-out list price for comparison.'))}
                    ${toggle('sce-s-showCountdown', settings.showCountdown, t('折扣到期倒计时', 'Discount countdown'), t('显示优惠还剩多久结束，临近到期会改变颜色。', 'Show time left; the color changes near expiry.'))}
                    ${toggle('sce-s-showRegion', settings.showRegion, t('跨区比价', 'Cross-region prices'), t('比较所选地区的 Steam 当前售价，绿色表示最低。', 'Compare current Steam prices; green marks the cheapest.'))}
                    ${toggle('sce-s-showItad', settings.showItad, t('历史最低价', 'All-time low'), t('填 ITAD Key 用 ITAD 精确口径；不填自动用 CheapShark 免费全店史低（USD）。', 'With an ITAD key: ITAD lows. Without: free CheapShark all-store lows (USD).'))}
                </section>

                <section class="sce-set-card">
                    <div class="sce-set-card-title">${esc(t('货币与汇率', 'Currency & FX'))}</div>
                    <p class="sce-set-desc">${esc(t('这里只改变页面上的换算结果，不会修改 Steam 实际支付币种或订单金额。悬停换算值可查看汇率来源与日期。', 'These options only change estimates on the page, never the Steam payment currency or order total. Hover an estimate for its source and date.'))}</p>
                    <div class="sce-set-field">
                        <label for="sce-s-target">${esc(t('换算成哪种货币', 'Target currency'))}</label>
                        <select class="sce-set-input" id="sce-s-target">
                            ${['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'HKD', 'TWD', 'KRW'].map(c =>
            `<option value="${c}"${settings.targetCur === c ? ' selected' : ''}>${esc(c + ' ' + symOf(c))}</option>`).join('')}
                        </select>
                        <div class="sce-set-hint">${esc(t('默认 CNY（人民币）。例如印度区 ₹59 会同时显示约 ¥4.18。', 'Default: CNY. For example, ₹59 can appear with an approximate CNY value.'))}</div>
                    </div>
                    <div class="sce-set-field">
                        <label for="sce-s-anchor">${esc(t('在线汇率来源', 'Online rate source'))}</label>
                        <select class="sce-set-input" id="sce-s-anchor">
                            <option value="auto"${settings.anchor === 'auto' ? ' selected' : ''}>${esc(t('自动（推荐，Steam 优先）', 'Auto (recommended, Steam first)'))}</option>
                            <option value="steam"${settings.anchor === 'steam' ? ' selected' : ''}>${esc(t('Steam 参考汇率', 'Steam reference rate'))}</option>
                            <option value="spot"${settings.anchor === 'spot' ? ' selected' : ''}>${esc(t('即期市场汇率', 'Market spot rate'))}</option>
                        </select>
                        <div class="sce-set-hint">${esc(t('“自动”优先采用 Steam 参考价，取不到时使用市场汇率，适合大多数用户。', 'Auto prefers Steam reference rates and falls back to market rates. Recommended for most users.'))}</div>
                    </div>
                    <div class="sce-set-field">
                        <label for="sce-s-manual">${esc(t('手动汇率（可选）', 'Manual rate (optional)'))}</label>
                        <input class="sce-set-input" type="number" id="sce-s-manual" value="${settings.manualRate || ''}" min="0" step="any" placeholder="${esc(t('留空或 0 = 使用在线汇率', 'Blank or 0 = use online rates'))}">
                        <div class="sce-set-hint">${esc(t('含义：1 ' + (cur || t('外币', 'foreign currency')) + ' 等于多少 ' + settings.targetCur + '。例如填 0.08，表示 1 单位外币约等于 0.08 ' + settings.targetCur + '；填写后优先于在线汇率。', 'How much ' + settings.targetCur + ' equals 1 ' + (cur || 'foreign currency') + '. A value such as 0.08 overrides online rates.'))}</div>
                    </div>
                </section>

                <section class="sce-set-card">
                    <div class="sce-set-card-title">${esc(t('跨区比价', 'Cross-region comparison'))}</div>
                    <p class="sce-set-desc">${esc(t('用两位国家/地区代码指定比较范围，支持逗号（含中文「，」）、顿号、分号或空格分隔；自动去重并最多保留 6 个，建议保留 2–4 个（地区越多查询越慢）。', 'Two-letter country codes separated by commas, Chinese commas/dunhao, semicolons or spaces. Duplicates removed and up to 6 kept; 2–4 recommended (more regions take longer).'))}</p>
                    <div class="sce-set-field">
                        <label for="sce-s-regions">${esc(t('参与比价的地区', 'Regions to compare'))}</label>
                        <input class="sce-set-input" type="text" id="sce-s-regions" value="${esc((settings.regions || []).join(','))}" placeholder="CN, US, JP">
                        <div class="sce-set-hint">${esc(t('常用：CN 中国、US 美国、JP 日本、IN 印度、KZ 哈萨克斯坦、UA 乌克兰、BR 巴西、VN 越南、ID 印度尼西亚、PH 菲律宾。留空会恢复为 CN, US。', 'Common codes: CN, US, JP, IN, KZ, UA, BR, VN, ID, PH. Blank restores CN, US.'))}</div>
                    </div>
                    <div class="sce-set-hint">${esc(t('比价结果仅供参考，不代表可以跨区购买；实际购买请遵守 Steam 账户地区与支付规则。', 'Prices are informational only and do not imply cross-region purchases are available. Follow Steam region and payment rules.'))}</div>
                </section>

                <section class="sce-set-card">
                    <div class="sce-set-card-title">${esc(t('诊断与日志', 'Diagnostics'))}</div>
                    <p class="sce-set-desc">${esc(t('通常无需修改。只有页面标注异常或向作者反馈问题时，才需要开启日志或导出检测报告。', 'Usually no changes are needed. Use these tools only when annotations misbehave or when reporting a problem.'))}</p>
                    ${toggle('sce-s-debug', settings.debug, t('输出调试日志', 'Verbose console logs'), t('在浏览器开发者工具的控制台中记录运行细节。', 'Write runtime details to the browser developer console.'))}
                    <div class="sce-btn-row"><button type="button" class="sce-btn" id="sce-s-diag">${esc(t('生成页面检测报告', 'Generate diagnostics'))}</button></div>
                    <div class="sce-set-hint">${esc(t('报告包含商品 ID、价格和 DOM 类名，不包含 ITAD Key。可复制给作者排查 Steam 页面改版问题。', 'The report includes item IDs, prices and DOM class names, never your ITAD key. Share it to help diagnose Steam layout changes.'))}</div>
                    <div class="sce-set-diagnostics" id="sce-s-diag-out"></div>
                </section>

                <section class="sce-set-card is-wide">
                    <div class="sce-set-card-title">
                        ${esc(t('ITAD 历史最低价（可选）', 'ITAD all-time lows (optional)'))}
                        <span class="sce-set-badge${settings.itadKey ? ' is-ready' : ''}" id="sce-s-itad-badge">${esc(settings.itadKey ? t('已填写 Key', 'Key configured') : t('未填 Key · 免费史低已启用', 'No key · free lows active'))}</span>
                    </div>
                    <p class="sce-set-desc">${esc(t('不填 Key 也能看史低：自动用 CheapShark 免费全店史低（USD 口径）。填了 ITAD（IsThereAnyDeal）Key 则改用其精确数据。API Key 是调用价格接口的凭证，不是你的 ITAD 或 Steam 密码。', 'Lows work without a key via free CheapShark all-store lows (USD). With an ITAD (IsThereAnyDeal) key, its precise data is used instead. An API key identifies API requests; it is not your ITAD or Steam password.'))}</p>
                    <div class="sce-set-field">
                        <label for="sce-s-itad">${esc(t('ITAD API Key', 'ITAD API Key'))}</label>
                        <div class="sce-set-keyline">
                            <input class="sce-set-input" type="password" id="sce-s-itad" value="${esc(settings.itadKey || '')}" placeholder="${esc(t('粘贴 32 位十六进制 API Key', 'Paste your 32-character hexadecimal API key'))}" autocomplete="off" spellcheck="false">
                            <button type="button" class="sce-btn" id="sce-s-itad-toggle">${esc(t('显示', 'Show'))}</button>
                            <a class="sce-btn" href="https://isthereanydeal.com/apps" target="_blank" rel="noopener noreferrer">${esc(t('打开申请页面', 'Get a key'))}</a>
                        </div>
                        <div class="sce-set-hint">${esc(t('请只粘贴 Key 本身，不要粘贴网址或“API Key:”前缀。清空输入框并保存，即可停止查询史低。', 'Paste only the key, not a URL or an “API Key:” prefix. Clear this field and save to stop low-price requests.'))}</div>
                    </div>
                    <div class="sce-set-guide">
                        <strong>${esc(t('第一次申请 Key，按这 4 步操作', 'Getting a key for the first time: 4 steps'))}</strong>
                        <ol>
                            <li>${t('注册并登录 <a href="https://isthereanydeal.com" target="_blank" rel="noopener noreferrer">IsThereAnyDeal</a>，按网站提示验证邮箱。', 'Register and sign in to <a href="https://isthereanydeal.com" target="_blank" rel="noopener noreferrer">IsThereAnyDeal</a>, then verify your email.')}</li>
                            <li>${t('打开 <a href="https://isthereanydeal.com/apps" target="_blank" rel="noopener noreferrer">isthereanydeal.com/apps</a>，点击 Register App，按页面要求填写应用名称等信息并提交。', 'Open <a href="https://isthereanydeal.com/apps" target="_blank" rel="noopener noreferrer">isthereanydeal.com/apps</a>, choose Register App and submit the requested app details.')}</li>
                            <li>${esc(t('在应用的 API Keys 区域复制 32 位密钥，粘贴到上方输入框。', 'Copy the 32-character key from the app’s API Keys area and paste it above.'))}</li>
                            <li>${esc(t('确认“ITAD 历史最低价”开关已打开，再点击底部“保存设置”。', 'Keep “ITAD all-time low” enabled, then click “Save settings” below.'))}</li>
                        </ol>
                    </div>
                    <div class="sce-set-privacy">${esc(t('Key 仅保存在当前浏览器的 localStorage 中，脚本只把它发往 ITAD 官方接口查询价格，不会发送到其他服务器。史低数据来自 ITAD，更新可能有延迟。', 'The key is stored only in this browser’s localStorage and sent only to ITAD’s official price API, never to another server. ITAD low-price data may be delayed.'))}</div>
                </section>
            </div>
        `;

        const m = showModal({
            title: t('购物车增强 · 设置', 'Cart Enhanced · Settings'),
            className: 'sce-settings-modal',
            footerHint: t('保存后立即生效 · Key 仅保存在本机浏览器', 'Changes apply on save · Your key stays in this browser'),
            body: body,
            buttons: [
                { label: t('取消', 'Cancel') },
                {
                    label: t('保存设置', 'Save settings'), primary: true, act: () => {
                        const root = m.root;
                        const itadKey = (root.querySelector('#sce-s-itad').value || '').trim();
                        if (itadKey && !/^[0-9a-f]{32}$/i.test(itadKey)) {
                            toast(t('Key 格式不正确：应为 32 位十六进制字符（0–9、a–f），请检查后重试。', 'Invalid key: enter the 32 hexadecimal characters (0–9, a–f).'), 'warning', 4200);
                            root.querySelector('#sce-s-itad').focus();
                            return false;
                        }
                        const rp = Core.parseRegionInput(root.querySelector('#sce-s-regions').value, 6);
                        if (rp.invalid.length) {
                            toast(t('存在无效地区代码（仅接受两位字母，如 CN、US）：', 'Invalid region codes (use two letters, e.g. CN, US): ') + rp.invalid.join(', '), 'warning', 4200);
                            root.querySelector('#sce-s-regions').focus();
                            return false;
                        }
                        const regions = rp.regions;
                        saveSettings({
                            showFinal: root.querySelector('#sce-s-showFinal').checked,
                            showOriginal: root.querySelector('#sce-s-showOriginal').checked,
                            showCountdown: root.querySelector('#sce-s-showCountdown').checked,
                            showRegion: root.querySelector('#sce-s-showRegion').checked,
                            showItad: root.querySelector('#sce-s-showItad').checked,
                            targetCur: root.querySelector('#sce-s-target').value,
                            anchor: root.querySelector('#sce-s-anchor').value,
                            manualRate: Number(root.querySelector('#sce-s-manual').value) || 0,
                            regions: regions.length ? regions : CFG.DEFAULT_REGIONS.slice(),
                            itadKey: itadKey,
                            debug: root.querySelector('#sce-s-debug').checked,
                        });
                        if (rp.truncated > 0) {
                            toast(t('比价地区最多保留 6 个，已保留前 6 个有效代码。', 'Kept the first 6 region codes (maximum 6).'), 'warning', 4200);
                        } else {
                            toast(t('设置已保存，正在刷新购物车标注。', 'Settings saved. Refreshing cart annotations.'), 'success');
                        }
                        refreshAll(true);
                        return true;
                    }
                },
            ],
        });

        m.root.addEventListener('click', (e) => {
            const target = e.target && e.target.closest ? e.target.closest('button') : null;
            if (!target) return;
            if (target.id === 'sce-s-diag') {
                const out = m.root.querySelector('#sce-s-diag-out');
                out.style.display = 'block';
                out.textContent = diagnosticsText();
            } else if (target.id === 'sce-s-itad-toggle') {
                const input = m.root.querySelector('#sce-s-itad');
                const show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                target.textContent = show ? t('隐藏', 'Hide') : t('显示', 'Show');
            }
        });
    }

    /** 诊断报告：Steam 改版后靠它定位选择器 */
    function diagnosticsText() {
        const rows = cartState.rows.map(r => ({
            title: r.title,
            appid: r.appid,
            final: r.finalText,
            orig: r.origText,
            pct: r.pct,
            hasRemove: !!r.removeEl,
            origElClass: r.origEl ? r.origEl.className : null,
            finalElClass: r.finalEl ? r.finalEl.className : null,
            rowElClass: r.rowEl.className,
        }));
        return JSON.stringify({
            version: VERSION,
            url: location.href,
            currency: cartState.cur,
            regionText: cartState.regionText,
            rowCount: cartState.rows.length,
            shelfCount: readShelf().length,
            rows: rows,
        }, null, 1);
    }

    /* =================================================================
     * §14 跨脚本联动
     * ================================================================= */

    /** 跨标签页同步：SGLV 改了互通桶 → 这里立刻重画（补上 SGLV 的不对称） */
    function watchShelf() {
        window.addEventListener('storage', (e) => {
            if (!e) return;
            if (e.key && e.key !== CFG.SHELF_KEY) return;
            const cnt = document.getElementById('sce-shelf-count');
            if (cnt) cnt.textContent = String(readShelf().length);
            if (panelState.tab === 'shelf') renderPanel();
        });
    }

    /** 愿望单侧栏的跨区缓存：命中就直接用，不重复请求 */
    function sweRegionHit(cc, appid) {
        try {
            const buckets = sweRegionCache();
            if (!buckets || !buckets[cc]) return null;
            const hit = buckets[cc][String(appid)];
            if (!hit || !regionHitFresh(hit)) return null;
            return hit;
        } catch (e) { return null; }
    }

    /* =================================================================
     * §15 主流程
     * ================================================================= */

    /** 给每一行补齐折扣到期 / 跨区价 / 史低 */
    async function enrichRows(force) {
        const rows = cartState.rows;
        if (!rows.length) return;
        const appids = [];
        rows.forEach(r => {
            if (r.appid && appids.indexOf(r.appid) < 0) appids.push(r.appid);
            (r.appids || []).forEach(id => { if (appids.indexOf(id) < 0) appids.push(id); });
        });
        if (!appids.length) return;

        // 1) 基础数据（packageid / 折扣到期 / 本区价）
        const base = await getItems(appids, cartState.regionCc || 'CN');
        rows.forEach(r => {
            const it = base[r.appid];
            if (it) r.enrich = { endTs: it.endTs, packageid: it.packageid, regions: [] };
            else if (!r.enrich) r.enrich = { endTs: 0, packageid: null, regions: [] };
        });

        // 2) 跨区比价
        if (settings.showRegion) {
            const regions = (settings.regions && settings.regions.length) ? settings.regions : CFG.DEFAULT_REGIONS;
            for (const cc of regions) {
                const bucket = await fetchRegion(cc, appids);
                rows.forEach(r => {
                    const hit = bucket[r.appid];
                    if (!hit || hit.bad || hit.amount == null) return;
                    r.enrich.regions.push({
                        cc: cc,
                        amount: hit.amount,
                        currency: hit.currency || (REGION_INFO[cc] ? REGION_INFO[cc].cur : ''),
                        cheapest: false,
                        title: (REGION_INFO[cc] ? REGION_INFO[cc].zh : cc) + ' ' + hit.amount,
                    });
                });
            }
            // 把自己所在的区也算进比较集。
            // 不然「最便宜」只在几个候选区里挑，结论会误导：
            // 例：印度 ₹59 ≈ ¥4.18，国区实价 ¥6.24 —— 只比 CN/US 会说「国区最便宜」，其实你手里更便宜。
            rows.forEach(r => {
                if (!cartState.cur || r.finalAmount == null) return;
                const ownCc = cartState.regionCc;
                const own = {
                    cc: ownCc,
                    amount: r.finalAmount,
                    currency: cartState.cur,
                    own: true,
                    title: (REGION_INFO[ownCc] ? REGION_INFO[ownCc].zh : ownCc) + ' ' + r.finalText,
                };
                const at = r.enrich.regions.findIndex(x => x.cc === ownCc);
                if (at >= 0) r.enrich.regions[at] = own;
                else r.enrich.regions.unshift(own);
            });

            // 标出最便宜的一区（统一折成目标货币再比，不能直接比数字）
            rows.forEach(r => {
                const best = Core.cheapestRegion(r.enrich.regions,
                    (curCode, toCode) => { const f = fxRate(curCode, toCode); return f ? f.per : null; },
                    settings.targetCur);
                if (best) {
                    r.enrich.cheapest = { cc: best.cc, own: !!(r.enrich.regions.find(x => x.cc === best.cc) || {}).own };
                    r.enrich.regions.forEach(x => { if (x.cc === best.cc) x.cheapest = true; });
                }
                // 各区相对「你现在这个价」的贵/便宜百分比
                const ownPer = fxRate(cartState.cur, settings.targetCur);
                r.enrich.regions.forEach(x => {
                    if (x.own) { x.delta = 0; return; }
                    const per = fxRate(x.currency, settings.targetCur);
                    if (!per || !ownPer || !r.finalAmount) { x.delta = null; return; }
                    const mine = r.finalAmount * ownPer.per;
                    const theirs = x.amount * per.per;
                    x.delta = mine > 0 ? Math.round((theirs / mine - 1) * 100) : null;
                });
            });
        }

        // 3) 汇率快照挂到每行（面板里显示「≈ ¥xx」用）
        const homeRate = fxRate(cartState.cur, settings.targetCur);
        rows.forEach(r => { r.enrich.rate = homeRate; });

        // 3) 史低：有 ITAD Key 走 ITAD（精确）；无 Key 兑底 CheapShark 全店史低（USD，零配置）
        if (settings.showItad) {
            const lows = settings.itadKey ? await itadLows(appids) : await csLows(appids);
            rows.forEach(r => { if (lows[r.appid]) r.enrich.itad = lows[r.appid]; });
        }
        log('enrich done', rows.map(r => r.enrich));
    }

    /** 统计合计 */
    function computeTotals() {
        const tot = { regular: 0, final: 0, cny: 0, mixed: false };
        const curSet = new Set();
        cartState.rows.forEach(r => {
            if (r.finalAmount != null) { tot.final += r.finalAmount; curSet.add(cartState.cur); }
            // 无折扣行没有划线原价：原价合计按现价计，否则整車无折扣时面板显示 ¥0.00
            if (r.origAmount != null) tot.regular += r.origAmount;
            else if (r.finalAmount != null) tot.regular += r.finalAmount;
        });
        tot.mixed = curSet.size > 1;
        cartState.totals = tot;
    }

    /**
     * 购物车内容指纹。React 重绘会让 DOM 变动，但真正影响展示的只有
     * 「有哪些行、每行价格是多少」。用它做闸门，注入自己的标注不会自激。
     */
    function cartSignature(rows) {
        const list = rows || cartState.rows;
        return list.map(r => [r.appid || '', r.finalText || '', r.origText || '', r.pct || 0].join('~')).join('||');
    }

    /** 全流程刷新 */
    let refreshing = false;
    let refreshQueued = false;
    let refreshQueuedForce = false;
    async function refreshAll(force) {
        if (refreshing) {
            // Steam 在异步取数期间也可能重绘；不能丢掉这次恢复请求。
            refreshQueued = true;
            refreshQueuedForce = refreshQueuedForce || !!force;
            return;
        }
        refreshing = true;
        try {
            const rows = scanCartRows();
            const sig = cartSignature(rows);
            if (!force && sig === cartState.sig) {
                // 内容没变不代表增强 DOM 还在：React 会单独移除我们插入的节点。
                // 保留旧行的 enrich 数据，只补回缺失的标注，避免重复打网络请求。
                // 回填按行身份 key（lineItemId / kind:id）匹配 —— React 重绘可能换序，
                // 按索引回填会错配（把 A 的史低标到 B 头上）。没有稳定 key 的行才退回索引。
                const previousRows = cartState.rows;
                const oldByKey = new Map();
                previousRows.forEach(old => {
                    const k = rowKeyOf(old);
                    if (k && !oldByKey.has(k)) oldByKey.set(k, old);
                });
                rows.forEach((r, i) => {
                    const k = rowKeyOf(r);
                    const old = (k && oldByKey.get(k)) || (!k ? previousRows[i] : null);
                    if (!old) { r.__restoreEnhancements = true; return; }
                    r.enrich = old.enrich;
                    r.__restoreEnhancements = old.rowEl !== r.rowEl;
                });
                cartState.rows = rows;
                rows.forEach(r => {
                    const needFinalNote = settings.showFinal && r.finalEl && r.finalAmount != null && cartState.cur && cartState.cur !== settings.targetCur;
                    const needOriginalNote = settings.showOriginal && r.origEl && r.origAmount != null && cartState.cur && cartState.cur !== settings.targetCur;
                    const needTags = (!!r.enrich && (
                        (settings.showCountdown && r.enrich.endTs && severityOf(r.enrich.endTs) < 4)
                        || (settings.showRegion && regionPricesOf(r).length > 0)
                        || (settings.showItad && settings.itadKey && r.enrich.itad)
                    )) || rowIsOwned(r);
                    // 旁注挂在价格元素**内部**（不是兄弟），所以判缺失也要往里看。
                    // 必须是「不存在才算缺失」——写反了会每轮都全量 renderRow，
                    // 与 observe 的自有节点删除唤醒组成自激循环（用户看到标注周期性闪烁）。
                    const finalNoteMissing = needFinalNote && !(r.finalEl.querySelector && r.finalEl.querySelector('.sce-cny[data-sce-note="final"]'));
                    const originalNoteMissing = needOriginalNote && !(r.origEl.querySelector && r.origEl.querySelector('.sce-cny[data-sce-note="orig"]'));
                    const tagsMissing = needTags && !r.rowEl.querySelector('.sce-tags[data-sce-owned]');
                    // 外链 chip 行不依赖 enrich：Steam 把它删掉也要补回来
                    const linksMissing = !!gameLinksHtml(r) && !r.rowEl.querySelector('.sce-links[data-sce-owned]');
                    if (r.__restoreEnhancements || finalNoteMissing || originalNoteMissing || tagsMissing || linksMissing) renderRow(r);
                    ensureShelveButton(r);
                    ensureSelCheckbox(r);
                    delete r.__restoreEnhancements;
                });
                ensureSelBar();
                reconcileShelfStates();
                renderPanel();
                return;
            }
            cartState.rows = rows;
            cartState.sig = sig;
            detectCartCurrency(cartState.rows);
            computeTotals();
            if (settings.showRegion && settings.autoRegion) await enrichRows(!!force);
            else if (!cartState.rows.every(r => r.enrich)) await enrichRows(!!force);
            cartState.rows.forEach(renderRow);
            cartState.rows.forEach(ensureShelveButton);
            cartState.rows.forEach(ensureSelCheckbox);
            ensureSelBar();
            reconcileShelfStates();
            renderPanel();
        } catch (e) {
            log('refresh failed', e);
        } finally {
            refreshing = false;
            if (refreshQueued) {
                const nextForce = refreshQueuedForce;
                refreshQueued = false;
                refreshQueuedForce = false;
                refreshAll(nextForce);
            }
        }
    }

    /** 倒计时每秒刷新（只更新文字，不重排） */
    function tick() {
        const now = nowMs();
        cartState.rows.forEach(r => {
            if (!r.enrich || !r.enrich.endTs) return;
            const box = r.rowEl.querySelector('.sce-tags');
            if (!box) return;
            const tag = box.querySelector('.is-dl');
            if (!tag) return;
            const sev = severityOf(r.enrich.endTs);
            if (sev >= 4) { tag.remove(); return; }
            tag.textContent = remainText(r.enrich.endTs);
            tag.title = remainTitle(r.enrich.endTs);
            tag.className = 'sce-tag is-dl' + (sev === 3 ? ' is-urgent' : (sev === 2 ? ' is-soon' : ''));
        });
    }

    /**
     * 监听 DOM 变化（React 重绘）。
     * 两道闸门，防自激：
     *   ① 变异过滤 —— 只认「节点是我们自己注入的」就跳过
     *   ② 指纹闸门 —— 购物车内容没变就不重跑
     */
    function observe() {
        let timer = 0;
        const isOurs = (node) => {
            if (!node || node.nodeType !== 1) return false;
            if (node.hasAttribute && (node.hasAttribute('data-sce-owned') || node.hasAttribute('data-sce-plugin-ui'))) return true;
            return !!(node.closest && node.closest('[data-sce-owned],[data-sce-plugin-ui]'));
        };
        const mo = new MutationObserver((mutations) => {
            // 只认「Steam 删掉我们的节点」：脚本自己清理/替换走 removeOwned() 打了标记，
            // 这里必须排除，否则 renderRow 的每次清理都会再唤醒一轮 refreshAll（自激闪烁）。
            const ownedNodeRemoved = mutations.some(m => Array.from(m.removedNodes || []).some(node =>
                node && node.nodeType === 1 && node.hasAttribute('data-sce-owned')
                && !node.isConnected && !node.__sceRemovedByUs
            ));
            const relevant = ownedNodeRemoved || mutations.some(m => {
                const nodes = Array.from(m.addedNodes || []).concat(Array.from(m.removedNodes || []));
                if (!nodes.length) return false;
                if (nodes.every(isOurs)) return false;
                const t = m.target;
                if (t && t.nodeType === 1 && t.closest && t.closest('[data-sce-owned],[data-sce-plugin-ui]')) return false;
                return true;
            });
            if (!relevant) return;
            if (timer) return;
            timer = setTimeout(() => { timer = 0; refreshAll(); }, 600);
        });
        mo.observe(document.body, { childList: true, subtree: true });
    }

    async function boot() {
        loadSettings();

        // checkout 域只干一件事：结算结果页把未结算批次恢复回购物车。
        // 面板 / 汇率 / 行识别都不在这里跑（那个页面没有购物车行）。
        if (onCheckoutDomain()) {
            injectCss();
            await bootCheckout();
            log('SCE checkout boot', VERSION);
            return;
        }

        const pstate = lsGet(CFG.PANEL_KEY, null);
        if (pstate) {
            panelState.collapsed = !!pstate.collapsed;
            panelState.tab = pstate.tab || 'cart';
        }
        injectCss();

        // v1.2.2 安装信标：SWE 侧栏（wishlist 页）据此判定「装了 SCE 才能暂存」。
        // 只在 store 域写 —— checkout 域的 localStorage 与侧栏不同源，写了也读不到。
        // 注意 SCE 的 @match 只有 cart*，用户装完从未打开过购物车页时信标不存在（见 CONTRACT §8）。
        lsSet(CFG.PRESENCE_KEY, { v: 1, ver: VERSION, ts: Date.now() });

        // 恢复上次未用完的勾选状态（30 分钟内有效）
        const savedSel = readSelState();
        if (savedSel) checkoutSel = savedSel;

        watchShelf();
        ensurePanel();
        renderPanel();

        await ensureFx(false);
        // v1.4.0：后台补「卖卡回血 / 卡牌回本」数据，就绪后就地重绘行与浮窗（不阻塞购物车首屏）
        loadSetMarketData().then(() => {
            try { (cartState.rows || []).forEach(renderRow); } catch (e) { /* ignore */ }
            try { renderPanel(); } catch (e) { /* ignore */ }
        });
        await refreshAll(false);
        observe();
        setInterval(tick, 1000);
        setInterval(() => { if (!document.hidden) ensureFx(true); }, 3600000);
        // 部分结算：勾选列已在 refreshAll 里补齐；这里挂劫持与恢复横幅
        wirePartialCheckout();
        migrateExpiredHolds(); // v1.8.1：过期批次 → 暂存箱，必须在横幅之前
        await applyHoldBanner();
        log('SCE booted', VERSION);
    }

    /** CSS 注入：GM_addStyle 优先，失败退回 <style>（checkout 域也走这条） */
    function injectCss() {
        if (typeof GM_addStyle === 'function') GM_addStyle(CSS);
        else { const s = document.createElement('style'); s.id = 'sce-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
    }

    if (document.body) boot();
    else document.addEventListener('DOMContentLoaded', boot, { once: true });
})();
