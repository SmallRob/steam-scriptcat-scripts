// ==UserScript==
// @name         杉果平台增强
// @name:en      Sonkwo Platform Enhancer
// @namespace    sonkwo-platform-enhancer
// @version      0.1.0
// @description  杉果游戏特惠雷达：折扣榜逐款比对 Steam 国区史低（持平/更低即标记），订单购买记录一键导出 CSV/JSON，消费与折扣分析，搜索页注入 Steam 史低徽标；杉果橙黄风格右下角浮窗
// @description:en  Sonkwo deal radar comparing every discounted game against its Steam CN historical low, order history CSV/JSON export, spending and discount analytics, plus Steam-low badges on search cards.
// @author       SmallRob
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3ClinearGradient%20id%3D%22a-bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FF8A2B%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%23FF6900%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23E85000%22%2F%3E%0A%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%3C%2Fdefs%3E%0A%0A%20%20%3C!--%20%E6%A9%99%E5%BA%95%E5%9C%86%E8%A7%92%E7%A0%96%20--%3E%0A%20%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22url(%23a-bg)%22%2F%3E%0A%20%20%3Cellipse%20cx%3D%2230%22%20cy%3D%2210%22%20rx%3D%2224%22%20ry%3D%228%22%20fill%3D%22%23FFFFFF%22%20opacity%3D%220.14%22%2F%3E%0A%0A%20%20%3C!--%20%E7%99%BD%E8%89%B2%E4%BB%B7%E7%AD%BE%EF%BC%88%E6%95%B4%E4%BD%93%E7%95%A5%E6%94%B6%E7%BC%A9%E4%B8%8A%E7%A7%BB%EF%BC%8C%E7%BB%99%E8%A7%92%E6%A0%87%E7%95%99%E5%87%BA%E5%92%AC%E5%90%88%E7%A9%BA%E9%97%B4%EF%BC%89%20--%3E%0A%20%20%3Cg%20transform%3D%22translate(30%2028.5)%20scale(0.9)%20translate(-32%20-31)%22%3E%0A%20%20%20%20%3Cpath%20d%3D%22M17%2013%20h19.2%20c1.1%200%202.1.4%202.9%201.2%20l11.5%2011.5%20c1.4%201.4%201.4%203.6%200%205%20L31.6%2049.7%20c-1.4%201.4-3.6%201.4-5%200%20L14.1%2037.2%20c-.8-.8-1.2-1.8-1.2-2.9%20V17%20c0-2.2%201.8-4%204.1-4%20z%22%20fill%3D%22%23FFFFFF%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2221.5%22%20cy%3D%2221.5%22%20r%3D%223.1%22%20fill%3D%22%23F05A00%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%0A%20%20%3C!--%20%E5%8F%B3%E4%B8%8B%E9%99%8D%E4%BB%B7%E8%A7%92%E6%A0%87%EF%BC%9A%E7%99%BD%E5%BA%95%E6%A9%99%E7%AE%AD%E5%A4%B4%EF%BC%8C%E8%BD%BB%E9%87%8F%E9%86%92%E7%9B%AE%20--%3E%0A%20%20%3Ccircle%20cx%3D%2248%22%20cy%3D%2248%22%20r%3D%2210.2%22%20fill%3D%22%23FFFFFF%22%20stroke%3D%22%23E85000%22%20stroke-width%3D%221.6%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M48%2043.2%20v8.6%20M44.3%2048.2%20l3.7%203.7%203.7-3.7%22%20fill%3D%22none%22%20stroke%3D%22%23F05200%22%20stroke-width%3D%222.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%0A%3C%2Fsvg%3E
// @match        https://www.sonkwo.cn/*
// @match        https://www.sonkwo.hk/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @connect      api.sonkwo.cn
// @connect      api.sonkwo.hk
// @connect      www.sonkwo.cn
// @connect      www.sonkwo.hk
// @run-at       document-idle
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
    'use strict';

    var VERSION = '0.1.0';
    var LOG_PREFIX = '[杉果增强]';

    var API_CN = 'https://api.sonkwo.cn';
    var WEB_CN = 'https://www.sonkwo.cn';
    var WEB_HK = 'https://www.sonkwo.hk';

    var SETTINGS_KEY = 'spe.settings.v1';
    var KV_LAST_RADAR = 'lastRadar';
    var KV_LAST_ORDERS = 'lastOrders';
    var PI_CACHE_PREFIX = 'pi:';
    var PI_TTL_MS = 12 * 3600 * 1000;
    var PRICE_EPS = 0.001;

    var DEFAULT_SETTINGS = {
        pages: 3,          // 雷达扫描折扣榜页数（每页 20 款）
        minDiscount: 50,   // 雷达表格默认最低折扣（整数百分比，50 = 五折及更深）
        mode: 'steam',     // all | steam | sonkwo
        sort: 'steamGap',  // discount | steamGap | priceAsc | priceDesc | name
        badges: true,      // 搜索页卡片注入 Steam 史低徽标
        concurrency: 3,    // playerInfo 并发（该接口不支持批量，逐 sku 请求）
        panelOpen: false,
        tab: 'radar'
    };

    var ORDER_STATE_TEXT = {
        completed: '已完成',
        in_checkout: '结算中',
        pending: '待支付',
        cancelled: '已取消',
        canceled: '已取消',
        refunded: '已退款'
    };

    var ORDER_TYPE_TEXT = {
        'Orders::CartOrder': '购物车订单',
        'Orders::SecKillOrder': '秒杀订单'
    };

    // 杉果 priceStatus 有两套形态：API JSON 是数字（0 普通 / 1 史低 / 2 新史低），
    // React fiber 上是字符串（lowest / new_lowest）。统一收口到数字。
    var PRICE_STATUS_MAP = {
        '0': 0, '1': 1, '2': 2,
        normal: 0, lowest: 1, new_lowest: 2
    };

    // ============================================================
    // 纯函数区（Node vm 测试直接加载整脚本，window.__sonkwoEnhancer 暴露）
    // ============================================================

    function num(v) {
        if (v == null || v === '') return null; // Number(null) === 0，先挡
        var n = Number(v);
        return Number.isFinite(n) ? n : null;
    }

    function round2(n) {
        return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
    }

    function round1(n) {
        return Math.round((Number(n) + Number.EPSILON) * 10) / 10;
    }

    /** 分 → 元（杉果 price/history 的 steamPrice/sonkwoPrice 单位是分） */
    function centsToYuan(cents) {
        var n = num(cents);
        return n == null ? null : round2(n / 100);
    }

    function firstNum() {
        for (var i = 0; i < arguments.length; i++) {
            var n = num(arguments[i]);
            if (n != null) return n;
        }
        return null;
    }

    /**
     * 杉果当前成交价口径：券后价 couponPrice（字符串）优先，
     * 但必须是合法正数且不高于 salePrice，否则用 salePrice / discountPrice。
     */
    function effectivePrice(sku) {
        if (!sku || typeof sku !== 'object') return null;
        var sale = num(sku.salePrice);
        var coupon = num(sku.couponPrice);
        if (coupon != null && coupon > 0 && (sale == null || coupon <= sale + PRICE_EPS)) {
            return round2(coupon);
        }
        if (sale != null && sale >= 0) return round2(sale);
        var dp = num(sku.discountPrice);
        if (dp != null && dp >= 0) return round2(dp);
        var list = num(sku.listPrice);
        return list != null ? round2(list) : null;
    }

    /** playerInfo 响应（或其 data 段）→ 紧凑结构；lowestPrice 是元（字符串） */
    function parsePlayerInfo(json) {
        var d = json && json.data && typeof json.data === 'object' ? json.data : json;
        if (!d || typeof d !== 'object') return { steamLow: null, currentOnline: null, owners: null };
        return {
            steamLow: num(d.lowestPrice),
            currentOnline: num(d.currentOnlineCount),
            owners: num(d.owners)
        };
    }

    /** price/history 响应：steamPrice/sonkwoPrice 元素 {time, price(分)}，取最小值（元） */
    function parsePriceHistory(json) {
        var d = json && json.data && typeof json.data === 'object' ? json.data : json;
        function minOf(points) {
            var min = null;
            (points || []).forEach(function (p) {
                var y = centsToYuan(p && p.price);
                if (y != null && (min == null || y < min)) min = y;
            });
            return min == null ? null : round2(min);
        }
        if (!d || typeof d !== 'object') return { steamLow: null, sonkwoLow: null };
        return { steamLow: minOf(d.steamPrice), sonkwoLow: minOf(d.sonkwoPrice) };
    }

    /**
     * 杉果价 vs Steam 国区史低判定。
     * hit=true 表示「持平或低于」（边界 <=，含等于，这是本脚本的核心口径）；
     * diffPct = (steamLow - deal)/steamLow*100，正数 = 比 Steam 史低还便宜的幅度。
     */
    function steamVerdict(dealPrice, steamLow) {
        var deal = num(dealPrice);
        var low = num(steamLow);
        if (deal == null || low == null || low <= 0 || deal < 0) {
            return { hitSteamLow: null, vsSteamPct: null, verdict: 'unknown' };
        }
        var d = round2(deal);
        var s = round2(low);
        var pct = s > 0 ? round1((s - d) / s * 100) : null;
        if (d < s - PRICE_EPS) return { hitSteamLow: true, vsSteamPct: pct, verdict: 'lower' };
        if (d <= s + PRICE_EPS) return { hitSteamLow: true, vsSteamPct: 0, verdict: 'tie' };
        return { hitSteamLow: false, vsSteamPct: pct, verdict: 'above' };
    }

    function normalizePriceStatus(v) {
        if (v == null) return 0;
        if (typeof v === 'number') return PRICE_STATUS_MAP[String(v)] != null ? v : 0;
        return PRICE_STATUS_MAP[String(v)] != null ? PRICE_STATUS_MAP[String(v)] : 0;
    }

    function skuArea(s) {
        var a = String((s && (s.area || s.api_area)) || '').toLowerCase();
        return a === 'native' ? 'native' : 'abroad';
    }

    /** 商品链接：abroad 商品在 www.sonkwo.hk，native 在 www.sonkwo.cn（在 .cn 打开 abroad sku 会错配） */
    function skuUrl(id, area) {
        var host = area === 'native' ? WEB_CN : WEB_HK;
        return host + '/sku/' + encodeURIComponent(String(id));
    }

    /**
     * 把 /product/sku/page 的一条 camelCase item（或 fiber 上的 snake_case sku）
     * 归一化成雷达行的基础形状（不含 Steam 史低）。
     */
    function normalizeSku(s) {
        if (!s || typeof s !== 'object') return null;
        var id = num(s.id != null ? s.id : s.sku_id);
        if (id == null) return null;
        var names = s.skuNames || s.sku_names || {};
        var covers = s.skuCovers || s.sku_covers || {};
        var name = s.chsName || s.chs_name || names.chs || names.chn ||
            names['zh-CN'] || names.en || s.enName || s.en_name || '';
        var cover = s.chsCover || s.chs_cover || covers.chs || covers['zh-CN'] ||
            covers.en || s.enCover || s.en_cover || '';
        var listPrice = firstNum(s.listPrice, s.list_price);
        var salePrice = firstNum(s.salePrice, s.sale_price);
        var couponPrice = firstNum(s.couponPrice, s.coupon_price);
        var discount = num(s.discount);
        var dealPrice = effectivePrice({ salePrice: salePrice, couponPrice: couponPrice, discountPrice: firstNum(s.discountPrice, s.discount_price), listPrice: listPrice });
        var priceStatus = normalizePriceStatus(s.priceStatus != null ? s.priceStatus : s.price_status);
        var area = skuArea(s);
        var tags = Array.isArray(s.tags) ? s.tags.map(function (t) {
            return t && typeof t === 'object' ? (t.name || t.chsName || '') : String(t);
        }).filter(Boolean) : [];
        return {
            skuId: id,
            productId: num(s.productId != null ? s.productId : s.product_id),
            area: area,
            name: String(name || ('SKU ' + id)),
            cover: String(cover || ''),
            listPrice: listPrice,
            salePrice: salePrice,
            couponPrice: couponPrice,
            dealPrice: dealPrice,
            discountPct: discount == null ? 0 : Math.max(0, Math.min(100, Math.round(discount))),
            priceStatus: priceStatus,
            sonkwoLowest: priceStatus === 1 || priceStatus === 2,
            sonkwoNewLow: priceStatus === 2,
            tags: tags,
            url: skuUrl(id, area),
            steamLow: null,
            currentOnline: null,
            hitSteamLow: null,
            vsSteamPct: null,
            verdict: 'unknown'
        };
    }

    /** 归一化 + 合并 playerInfo（parsePlayerInfo 的结果） */
    function buildRadarRow(item, info) {
        var row = normalizeSku(item);
        if (!row) return null;
        if (info) applySteamInfo(row, info);
        return row;
    }

    function applySteamInfo(row, info) {
        if (!row || !info) return row;
        row.steamLow = num(info.steamLow);
        row.currentOnline = num(info.currentOnline);
        var v = steamVerdict(row.dealPrice, row.steamLow);
        row.hitSteamLow = v.hitSteamLow;
        row.vsSteamPct = v.vsSteamPct;
        row.verdict = v.verdict;
        return row;
    }

    /**
     * 雷达筛选：mode all | steam（持平/低于 Steam 史低）| sonkwo（杉果史低标）。
     * minDiscount 为整数百分比下限。返回新数组。
     */
    function filterRadarRows(rows, opts) {
        var o = opts || {};
        var minDiscount = num(o.minDiscount);
        if (minDiscount == null) minDiscount = 0;
        var mode = o.mode === 'steam' || o.mode === 'sonkwo' ? o.mode : 'all';
        var kw = String(o.keyword || '').trim().toLowerCase();
        return (rows || []).filter(function (r) {
            if (!r) return false;
            if ((r.discountPct || 0) < minDiscount) return false;
            if (mode === 'steam' && r.hitSteamLow !== true) return false;
            if (mode === 'sonkwo' && !r.sonkwoLowest) return false;
            if (kw && String(r.name || '').toLowerCase().indexOf(kw) === -1) return false;
            return true;
        });
    }

    /** 雷达排序（返回新数组）。null 值统一垫底。 */
    function sortRadarRows(rows, sortKey) {
        var list = (rows || []).slice();
        var nameCmp = function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN'); };
        list.sort(function (a, b) {
            if (sortKey === 'discount') {
                var d = (b.discountPct || 0) - (a.discountPct || 0);
                return d || nameCmp(a, b);
            }
            if (sortKey === 'priceAsc' || sortKey === 'priceDesc') {
                var pa = num(a.dealPrice), pb = num(b.dealPrice);
                if (pa == null && pb == null) return nameCmp(a, b);
                if (pa == null) return 1;
                if (pb == null) return -1;
                return sortKey === 'priceAsc' ? pa - pb : pb - pa;
            }
            if (sortKey === 'name') return nameCmp(a, b);
            // 默认 steamGap：比 Steam 史低便宜幅度大者在前；无 Steam 数据垫底
            var ga = num(a.vsSteamPct), gb = num(b.vsSteamPct);
            var ha = a.hitSteamLow === true ? 1 : 0;
            var hb = b.hitSteamLow === true ? 1 : 0;
            if (ha !== hb) return hb - ha;
            if (ga == null && gb == null) {
                var dd = (b.discountPct || 0) - (a.discountPct || 0);
                return dd || nameCmp(a, b);
            }
            if (ga == null) return 1;
            if (gb == null) return -1;
            if (gb !== ga) return gb - ga;
            return (b.discountPct || 0) - (a.discountPct || 0) || nameCmp(a, b);
        });
        return list;
    }

    // ---------------- 订单 ----------------

    function orderStateText(state) {
        return ORDER_STATE_TEXT[String(state || '').toLowerCase()] || String(state || '未知');
    }

    function orderTypeText(type) {
        if (ORDER_TYPE_TEXT[type]) return ORDER_TYPE_TEXT[type];
        return String(type || '订单').split('::').pop();
    }

    function formatDateTime(ms) {
        var t = num(ms);
        if (t == null) return '';
        var d = new Date(t);
        if (isNaN(d.getTime())) return '';
        var p = function (n) { return (n < 10 ? '0' : '') + n; };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
            ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function formatDay(ms) {
        return formatDateTime(ms).slice(0, 10);
    }

    /**
     * 把 /order/page 的 data.list（订单数组）拍平成「游戏行」。
     * 金额口径：subOrder.realPrice 为成交单价（缺失时退回 price），
     * listPrice 为划线单价；行金额 = 单价 * quantity。
     */
    function flattenOrders(orders) {
        var out = [];
        (orders || []).forEach(function (o) {
            if (!o || typeof o !== 'object') return;
            var subs = o.subOrders || o.sub_orders || [];
            subs.forEach(function (s) {
                var sku = (s && s.sku) || {};
                var qty = num(s.quantity);
                if (qty == null || qty < 1) qty = 1;
                var listUnit = firstNum(s.listPrice, sku.listPrice);
                var paidUnit = firstNum(s.realPrice, s.real_price, s.price);
                var listLine = listUnit == null ? null : round2(listUnit * qty);
                var paidLine = paidUnit == null ? null : round2(paidUnit * qty);
                var savedLine = (listLine != null && paidLine != null) ? round2(Math.max(0, listLine - paidLine)) : null;
                var discountPct = (listUnit > 0 && paidUnit != null)
                    ? Math.round((1 - paidUnit / listUnit) * 100)
                    : null;
                var skuId = firstNum(sku.id, s.skuId, s.sku_id);
                out.push({
                    orderId: o.id,
                    orderAt: num(o.createdAt),
                    date: formatDay(o.createdAt),
                    datetime: formatDateTime(o.createdAt),
                    state: String(o.state || ''),
                    stateText: orderStateText(o.state),
                    orderType: String(o.type || ''),
                    orderTypeText: orderTypeText(o.type),
                    area: skuArea(o),
                    skuId: skuId,
                    productId: firstNum(sku.productId, sku.product_id),
                    name: String(sku.chsName || sku.chs_name || sku.enName || sku.en_name || ('SKU ' + (skuId || ''))),
                    cover: String(sku.chsCover || sku.chs_cover || sku.enCover || sku.en_cover || ''),
                    quantity: qty,
                    listUnit: listUnit,
                    paidUnit: paidUnit,
                    listLine: listLine,
                    paidLine: paidLine,
                    savedLine: savedLine,
                    discountPct: discountPct,
                    url: skuId != null ? skuUrl(skuId, skuArea(o)) : ''
                });
            });
        });
        return out;
    }

    /**
     * 订单汇总分析。totalPaid 以订单级 subtotal 求和（权威实付，含订单级优惠/运费差）；
     * itemsPaid 是 subOrder 行实付之和，两者可能有小额差异，都保留。
     */
    function summarizeOrders(orders, rows) {
        orders = orders || [];
        rows = rows || flattenOrders(orders);
        var totalPaid = 0, totalList = 0, itemsPaid = 0;
        var itemCount = 0;
        var gameIds = {};
        var yearMap = {};
        var typeMap = {};
        var stateMap = {};

        orders.forEach(function (o) {
            totalPaid += num(o.subtotal) || 0;
            var year = formatDay(o.createdAt).slice(0, 4) || '未知';
            if (!yearMap[year]) yearMap[year] = { year: year, orders: 0, items: 0, paid: 0 };
            yearMap[year].orders += 1;
            yearMap[year].paid = round2(yearMap[year].paid + (num(o.subtotal) || 0));

            var tk = String(o.type || '未知');
            if (!typeMap[tk]) typeMap[tk] = { key: tk, label: orderTypeText(tk), count: 0, paid: 0 };
            typeMap[tk].count += 1;
            typeMap[tk].paid = round2(typeMap[tk].paid + (num(o.subtotal) || 0));

            var sk = String(o.state || '未知');
            if (!stateMap[sk]) stateMap[sk] = { key: sk, label: orderStateText(sk), count: 0 };
            stateMap[sk].count += 1;
        });

        rows.forEach(function (r) {
            itemCount += r.quantity || 1;
            if (r.skuId != null) gameIds[r.skuId] = 1;
            if (r.listLine != null) totalList += r.listLine;
            if (r.paidLine != null) {
                itemsPaid += r.paidLine;
                var year = r.date ? r.date.slice(0, 4) : '未知';
                if (!yearMap[year]) yearMap[year] = { year: year, orders: 0, items: 0, paid: 0 };
                yearMap[year].items += r.quantity || 1;
            }
        });

        totalPaid = round2(totalPaid);
        totalList = round2(totalList);
        itemsPaid = round2(itemsPaid);
        var totalSaved = round2(Math.max(0, totalList - itemsPaid));
        var avgDiscountPct = totalList > 0 ? round1((1 - itemsPaid / totalList) * 100) : 0;

        var byYear = Object.keys(yearMap).sort().map(function (k) { return yearMap[k]; });
        var byType = Object.keys(typeMap).map(function (k) { return typeMap[k]; })
            .sort(function (a, b) { return b.count - a.count || a.key.localeCompare(b.key); });
        var byState = Object.keys(stateMap).map(function (k) { return stateMap[k]; })
            .sort(function (a, b) { return b.count - a.count; });
        var topSavings = rows.slice().sort(function (a, b) {
            return (b.savedLine || 0) - (a.savedLine || 0);
        }).slice(0, 10);

        return {
            orderCount: orders.length,
            itemCount: itemCount,
            gameCount: Object.keys(gameIds).length,
            totalPaid: totalPaid,
            itemsPaid: itemsPaid,
            totalList: totalList,
            totalSaved: totalSaved,
            avgDiscountPct: avgDiscountPct,
            byYear: byYear,
            byType: byType,
            byState: byState,
            topSavings: topSavings
        };
    }

    // ---------------- CSV / 格式化 ----------------

    function csvCell(v) {
        if (v == null) return '';
        var s = String(v);
        if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
    }

    /** 字段无条件加双引号并转义内部引号（与本仓其它平台增强器 CSV 口径一致） */
    function csvField(v) {
        return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    }

    /** 统一 CSV：UTF-8 BOM（Excel 防乱码）+ CRLF + 全字段双引号转义 */
    function buildCsv(headers, rows) {
        var lines = [headers.map(csvField).join(',')];
        (rows || []).forEach(function (r) {
            lines.push(r.map(csvField).join(','));
        });
        return '﻿' + lines.join('\r\n');
    }

    function ordersCsv(rows) {
        return buildCsv(
            ['订单号', '下单时间', '订单状态', '订单类型', '游戏名称', 'SKU ID', '数量', '划线单价', '成交单价', '划线小计', '实付小计', '节省', '折扣%', '商品链接'],
            (rows || []).map(function (r) {
                return [r.orderId, r.datetime, r.stateText, r.orderTypeText, r.name, r.skuId, r.quantity,
                    r.listUnit, r.paidUnit, r.listLine, r.paidLine, r.savedLine,
                    r.discountPct == null ? '' : r.discountPct, r.url];
            })
        );
    }

    function radarCsv(rows) {
        return buildCsv(
            ['游戏名称', '杉果现价', '券后价', '划线价', '折扣%', 'Steam史低', '较Steam史低%', '判定', '杉果标签', '区域', 'SKU ID', '商品链接'],
            (rows || []).map(function (r) {
                var verdictText = r.verdict === 'lower' ? '低于Steam史低'
                    : r.verdict === 'tie' ? '持平Steam史低'
                    : r.verdict === 'above' ? '高于Steam史低' : '无Steam数据';
                var tagText = r.sonkwNewLow ? '杉果新史低' : (r.sonkwoLowest ? '杉果史低' : '');
                return [r.name, r.dealPrice, r.couponPrice, r.listPrice, r.discountPct,
                    r.steamLow, r.vsSteamPct == null ? '' : r.vsSteamPct, verdictText, tagText,
                    r.area === 'native' ? '国区自营' : '海外Key', r.skuId, r.url];
            })
        );
    }

    function summaryCsv(s) {
        s = s || summarizeOrders([]);
        var rows = [];
        rows.push(['订单数', s.orderCount]);
        rows.push(['游戏件数', s.itemCount]);
        rows.push(['不同游戏数', s.gameCount]);
        rows.push(['订单实付合计', s.totalPaid]);
        rows.push(['行实付合计', s.itemsPaid]);
        rows.push(['划线价合计', s.totalList]);
        rows.push(['累计节省', s.totalSaved]);
        rows.push(['平均折扣%', s.avgDiscountPct]);
        rows.push([]);
        rows.push(['年度', '订单数', '件数', '实付金额']);
        s.byYear.forEach(function (y) { rows.push([y.year, y.orders, y.items, y.paid]); });
        rows.push([]);
        rows.push(['订单类型', '订单数', '实付金额']);
        s.byType.forEach(function (t) { rows.push([t.label, t.count, t.paid]); });
        rows.push([]);
        rows.push(['订单状态', '数量']);
        s.byState.forEach(function (st) { rows.push([st.label, st.count]); });
        return buildCsv(['指标', '值1', '值2', '值3'], rows);
    }

    function formatYuan(n) {
        var v = num(n);
        if (v == null) return '—';
        return '¥' + v.toFixed(2);
    }

    // ---------------- 请求构造 / 鉴权 ----------------

    function cookieValue(cookieStr, key) {
        var m = String(cookieStr || '').match(new RegExp('(?:^|;\\s*)' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]+)'));
        return m ? decodeURIComponent(m[1]) : '';
    }

    function cookieToken(cookieStr) {
        return cookieValue(cookieStr, 'access_token');
    }

    function authHeaders(token, rcode, extra) {
        var h = {
            'Accept': 'application/vnd.sonkwo.v2+json',
            'User-Language': 'chs',
            'X-STAGING-REGION': 'cn'
        };
        if (token) h.Authorization = 'Bearer ' + token;
        if (rcode) h.RCODE = rcode;
        if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
        return h;
    }

    /** 折扣榜请求体（真机抓包校准：discountSort=1，page 为数字） */
    function buildSearchBody(opts) {
        var o = opts || {};
        return {
            sonkwo_version: 1,
            sonkwo_client: 'web',
            regions: ['cn'],
            per: num(o.per) || 20,
            page: num(o.page) || 1,
            cates: ['game'],
            supportCashPay: true,
            statuses: [0],
            salePriceMin: 0.01,
            tagIds: [],
            createdAtSort: 1,
            allSearchScoreSort: 1,
            discountSort: 1,
            onOffReasons: [1001]
        };
    }

    function orderTotalPages(meta) {
        var n = num(meta && meta.total_pages);
        return n && n > 0 ? n : 1;
    }

    /**
     * 从 React fiber 的 memoizedProps 里挑 sku（搜索页卡片注入用）。
     * 纯函数：fiber 遍历在 DOM 层，这里只判 props 形状，方便单测。
     */
    function skuFromProps(props) {
        if (!props || typeof props !== 'object') return null;
        var cand = props.sku || props.item || props.data;
        if (!cand || typeof cand !== 'object') return null;
        var id = num(cand.id != null ? cand.id : cand.sku_id);
        if (id == null) return null;
        var names = cand.skuNames || cand.sku_names || {};
        var hasName = cand.chsName || cand.chs_name || names.chs || names.en || cand.enName;
        if (!hasName) return null;
        return normalizeSku(cand);
    }

    /** 在 fiber 节点上向上最多 maxHops 跳找 sku（DOM 层调用） */
    function findSkuInFiber(fiber, maxHops) {
        var hops = maxHops || 12;
        var node = fiber;
        for (var i = 0; node && i < hops; i++, node = node.return) {
            var sku = skuFromProps(node.memoizedProps);
            if (sku) return sku;
        }
        return null;
    }

    /**
     * fiber 里的 sku 必须与卡片可见名称对得上才采信：
     * 长驻标签经历过 SPA 跳转后，React fiber 可能残留上一页数据（真机实测），
     * 此时宁可不出徽标，也不能给 A 游戏显示 B 游戏的史低。
     */
    function normName(s) {
        return String(s == null ? '' : s).replace(/[\s:：·\-—_™®©()（）【】\[\]]/g, '').toLowerCase();
    }

    function namesLooselyMatch(fiberName, domName) {
        var a = normName(fiberName);
        var b = normName(domName);
        if (!a || !b) return false;
        if (a === b) return true;
        // 高亮/副标题可能让一边是另一边的超串；短串至少 4 个字符才允许包含，避免误匹配
        if (a.length >= 4 && b.length >= 4 && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1)) return true;
        return false;
    }

    var PURE_API = {
        VERSION: VERSION,
        num: num, round2: round2, round1: round1, centsToYuan: centsToYuan,
        effectivePrice: effectivePrice,
        parsePlayerInfo: parsePlayerInfo,
        parsePriceHistory: parsePriceHistory,
        steamVerdict: steamVerdict,
        normalizePriceStatus: normalizePriceStatus,
        normalizeSku: normalizeSku,
        buildRadarRow: buildRadarRow,
        applySteamInfo: applySteamInfo,
        filterRadarRows: filterRadarRows,
        sortRadarRows: sortRadarRows,
        flattenOrders: flattenOrders,
        summarizeOrders: summarizeOrders,
        orderStateText: orderStateText,
        orderTypeText: orderTypeText,
        formatDateTime: formatDateTime,
        formatDay: formatDay,
        csvCell: csvCell, buildCsv: buildCsv,
        ordersCsv: ordersCsv, radarCsv: radarCsv, summaryCsv: summaryCsv,
        formatYuan: formatYuan,
        cookieValue: cookieValue, cookieToken: cookieToken, authHeaders: authHeaders,
        buildSearchBody: buildSearchBody, orderTotalPages: orderTotalPages,
        skuUrl: skuUrl, skuArea: skuArea,
        skuFromProps: skuFromProps, findSkuInFiber: findSkuInFiber,
        normName: normName, namesLooselyMatch: namesLooselyMatch
    };

    // ============================================================
    // 存储：GM 只放设置；数据集与价格缓存走 IndexedDB（大体积不进 GM）
    // ============================================================

    function loadSettings() {
        var saved = {};
        try {
            if (typeof GM_getValue === 'function') {
                var raw = GM_getValue(SETTINGS_KEY, '');
                if (raw) saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
            }
        } catch (e) { saved = {}; }
        var out = {};
        Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
            out[k] = saved[k] !== undefined ? saved[k] : DEFAULT_SETTINGS[k];
        });
        return out;
    }

    function saveSettings(patch) {
        Object.keys(patch || {}).forEach(function (k) { state.settings[k] = patch[k]; });
        try {
            if (typeof GM_setValue === 'function') GM_setValue(SETTINGS_KEY, JSON.stringify(state.settings));
        } catch (e) { /* 存储不可用只影响持久化 */ }
    }

    var memKv = new Map();
    var idbPromise = null;

    function idbOpen() {
        if (idbPromise) return idbPromise;
        idbPromise = new Promise(function (resolve, reject) {
            if (typeof indexedDB === 'undefined') { reject(new Error('no indexedDB')); return; }
            var req = indexedDB.open('spe-db', 1);
            req.onupgradeneeded = function () {
                var db = req.result;
                if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error || new Error('idb open error')); };
        });
        return idbPromise;
    }

    function kvGet(key) {
        return idbOpen().then(function (db) {
            return new Promise(function (resolve) {
                try {
                    var tx = db.transaction('kv', 'readonly');
                    var req = tx.objectStore('kv').get(key);
                    req.onsuccess = function () { resolve(req.result || null); };
                    req.onerror = function () { resolve(memKv.has(key) ? memKv.get(key) : null); };
                } catch (e) { resolve(memKv.has(key) ? memKv.get(key) : null); }
            });
        }).catch(function () { return memKv.has(key) ? memKv.get(key) : null; });
    }

    function kvSet(key, value) {
        memKv.set(key, value);
        return idbOpen().then(function (db) {
            return new Promise(function (resolve) {
                try {
                    var tx = db.transaction('kv', 'readwrite');
                    tx.objectStore('kv').put(value, key);
                    tx.oncomplete = function () { resolve(true); };
                    tx.onerror = function () { resolve(false); };
                } catch (e) { resolve(false); }
            });
        }).catch(function () { return false; });
    }

    function kvCountPrefix(prefix) {
        return idbOpen().then(function (db) {
            return new Promise(function (resolve) {
                var n = 0;
                try {
                    var tx = db.transaction('kv', 'readonly');
                    var store = tx.objectStore('kv');
                    var req = store.openCursor();
                    req.onsuccess = function () {
                        var cur = req.result;
                        if (!cur) { resolve(n); return; }
                        if (String(cur.key).indexOf(prefix) === 0) n++;
                        cur.continue();
                    };
                    req.onerror = function () { resolve(0); };
                } catch (e) { resolve(0); }
            });
        }).catch(function () { return 0; });
    }

    function kvClearPrefix(prefix) {
        return idbOpen().then(function (db) {
            return new Promise(function (resolve) {
                try {
                    var tx = db.transaction('kv', 'readwrite');
                    var store = tx.objectStore('kv');
                    var req = store.openCursor();
                    req.onsuccess = function () {
                        var cur = req.result;
                        if (!cur) { resolve(true); return; }
                        if (String(cur.key).indexOf(prefix) === 0) {
                            memKv.delete(cur.key);
                            cur.delete();
                        }
                        cur.continue();
                    };
                    req.onerror = function () { resolve(false); };
                } catch (e) { resolve(false); }
            });
        }).catch(function () { return false; });
    }

    // ============================================================
    // 网络层：页面 fetch 跨域被 CORS 拦（实测 TypeError: Failed to fetch），
    // 必须走 GM_xmlhttpRequest；token 每次请求从 cookie 现取（刷新过也不旧）。
    // ============================================================

    function gmRequest(opts) {
        return new Promise(function (resolve, reject) {
            var params = {
                method: opts.method || 'GET',
                url: opts.url,
                headers: opts.headers || {},
                timeout: opts.timeout || 30000,
                onload: function (resp) {
                    var text = resp.responseText || '';
                    var json = null;
                    if (text) {
                        try { json = JSON.parse(text); } catch (e) { /* 非 JSON（如未登录 XML） */ }
                    }
                    resolve({ status: resp.status, text: text, json: json, headers: resp.responseHeaders || '' });
                },
                onerror: function (e) { reject(new Error('网络请求失败：' + opts.url + (e && e.error ? '（' + e.error + '）' : ''))); },
                ontimeout: function () { reject(new Error('请求超时：' + opts.url)); }
            };
            if (opts.data != null) params.data = typeof opts.data === 'string' ? opts.data : JSON.stringify(opts.data);
            try {
                if (typeof GM_xmlhttpRequest === 'function') {
                    GM_xmlhttpRequest(params);
                } else if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
                    GM.xmlHttpRequest(params);
                } else {
                    reject(new Error('脚本管理器未提供 GM_xmlhttpRequest，请在 ScriptCat/Tampermonkey 中启用'));
                }
            } catch (e) { reject(e); }
        });
    }

    function currentAuthHeaders(extra) {
        var cookie = typeof document !== 'undefined' ? document.cookie : '';
        return authHeaders(cookieToken(cookie), cookieValue(cookie, 'local_rcode'), extra);
    }

    function withQuery(path, query) {
        var qs = Object.keys(query || {}).filter(function (k) {
            return query[k] !== undefined && query[k] !== null && query[k] !== '';
        }).map(function (k) {
            return encodeURIComponent(k) + '=' + encodeURIComponent(query[k]);
        }).join('&');
        return API_CN + path + (path.indexOf('?') === -1 ? '?' : '&') + qs;
    }

    var api = {
        get: function (path, query) {
            return gmRequest({
                method: 'GET',
                url: withQuery(path, query),
                headers: currentAuthHeaders()
            }).then(function (r) {
                if (r.status < 200 || r.status >= 300) {
                    throw new Error('HTTP ' + r.status + ' ' + path + (r.json && r.json.errorMsg ? ' ' + r.json.errorMsg : ''));
                }
                if (r.json && r.json.success === false) {
                    throw new Error((r.json.errorMsg || '接口返回失败') + '（' + (r.json.errorCode || '?') + '）');
                }
                return r.json;
            });
        },
        post: function (path, body) {
            return gmRequest({
                method: 'POST',
                url: API_CN + path,
                headers: currentAuthHeaders({ 'Content-Type': 'application/json' }),
                data: body
            }).then(function (r) {
                if (r.status < 200 || r.status >= 300) {
                    throw new Error('HTTP ' + r.status + ' ' + path + (r.json && r.json.errorMsg ? ' ' + r.json.errorMsg : ''));
                }
                if (r.json && r.json.success === false) {
                    throw new Error((r.json.errorMsg || '接口返回失败') + '（' + (r.json.errorCode || '?') + '）');
                }
                return r.json;
            });
        },
        playerInfo: function (skuId, area) {
            var a = area === 'native' ? 'native' : 'abroad';
            return api.get('/steam/game/playerInfo', {
                skuId: skuId, area: a, locale: 'js',
                sonkwo_version: 1, sonkwo_client: 'web',
                api_area: a === 'abroad' ? 'abroad' : undefined
            }).then(parsePlayerInfo);
        }
    };

    // ---------------- 任务队列 / 扫描编排 ----------------

    function runPool(items, concurrency, worker, token) {
        var cursor = 0;
        var size = Math.max(1, Math.min(concurrency || 3, items.length || 1));
        var runners = [];
        for (var r = 0; r < size; r++) {
            runners.push((async function () {
                while (cursor < items.length) {
                    if (token && token.cancelled) return;
                    var idx = cursor++;
                    await worker(items[idx], idx);
                }
            })());
        }
        return Promise.all(runners);
    }

    function getPlayerInfoCached(skuId, area) {
        var key = PI_CACHE_PREFIX + skuId;
        return kvGet(key).then(function (hit) {
            if (hit && hit.data && Date.now() - (hit.ts || 0) < PI_TTL_MS) return hit.data;
            return api.playerInfo(skuId, area).then(function (info) {
                return kvSet(key, { ts: Date.now(), data: info }).then(function () { return info; });
            });
        });
    }

    function scanRadar(opts, onProgress, token) {
        var o = opts || {};
        var pages = Math.max(1, Math.min(20, num(o.pages) || 3));
        var per = 20; // 真机校准值；meta.have_next_page 兜底翻页
        var rows = [];
        var seen = {};

        function prog(patch) { if (typeof onProgress === 'function') onProgress(patch); }

        return (async function () {
            for (var p = 1; p <= pages; p++) {
                if (token && token.cancelled) break;
                prog({ phase: 'list', page: p, pages: pages, done: rows.length, total: pages * per, message: '正在拉取折扣榜第 ' + p + '/' + pages + ' 页' });
                var json = await api.post('/product/sku/page?locale=js', buildSearchBody({ page: p, per: per }));
                var data = (json && json.data) || {};
                var list = data.list || [];
                list.forEach(function (item) {
                    var row = normalizeSku(item);
                    if (row && !seen[row.skuId]) {
                        seen[row.skuId] = 1;
                        rows.push(row);
                    }
                });
                if (data.meta && data.meta.have_next_page === false) break;
            }

            var done = 0;
            prog({ phase: 'steam', page: pages, pages: pages, done: 0, total: rows.length, message: '正在逐款比对 Steam 史低（0/' + rows.length + '）' });
            await runPool(rows, num(o.concurrency) || 3, async function (row) {
                if (token && token.cancelled) return;
                try {
                    var info = await getPlayerInfoCached(row.skuId, row.area);
                    applySteamInfo(row, info);
                } catch (e) {
                    row.steamLow = null;
                    row.verdict = 'unknown';
                }
                done++;
                prog({ phase: 'steam', done: done, total: rows.length, message: '正在比对 Steam 史低（' + done + '/' + rows.length + '）' });
            }, token);

            return rows;
        })();
    }

    function fetchAllOrders(onProgress, token) {
        var all = [];
        var page = 1;
        var totalPages = 1;

        function prog(patch) { if (typeof onProgress === 'function') onProgress(patch); }

        return (async function () {
            do {
                if (token && token.cancelled) break;
                prog({ page: page, totalPages: totalPages, count: all.length, message: '正在拉取订单第 ' + page + '/' + totalPages + ' 页' });
                var json = await api.get('/order/page', {
                    states: 'completed,in_checkout,pending',
                    page: page, per: 50, locale: 'js',
                    sonkwo_version: 1, sonkwo_client: 'web'
                });
                var data = (json && json.data) || {};
                var list = data.list || [];
                list.forEach(function (o) { all.push(o); });
                totalPages = orderTotalPages(data.meta);
                page++;
            } while (page <= totalPages);
            return all;
        })();
    }

    // ============================================================
    // 全局状态
    // ============================================================

    var state = {
        settings: loadSettings(),
        radar: { loading: false, progress: '', pct: 0, rows: [], fetchedAt: 0, error: '', token: null },
        orders: { loading: false, progress: '', pct: 0, list: [], rows: [], summary: null, fetchedAt: 0, error: '', token: null },
        badge: { processed: new WeakSet(), mem: new Map() }
    };

    // ============================================================
    // 下载导出
    // ============================================================

    function download(filename, text, mime) {
        try {
            var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.style.display = 'none';
            (document.body || document.documentElement).appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        } catch (e) {
            console.warn(LOG_PREFIX, '下载失败', e);
            try {
                if (typeof GM_setClipboard === 'function') GM_setClipboard(text, 'text');
            } catch (e2) { /* 剪贴板也不可用就放弃 */ }
        }
    }

    function stamp() {
        var d = new Date();
        var p = function (n) { return (n < 10 ? '0' : '') + n; };
        return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
    }

    // ============================================================
    // 搜索页 Steam 史低徽标（防御式 DOM 增强，失败不影响页面）
    // ============================================================

    var BADGE_STYLE_ID = 'spe-badge-style';

    function injectBadgeStyle() {
        if (document.getElementById(BADGE_STYLE_ID)) return;
        var style = document.createElement('style');
        style.id = BADGE_STYLE_ID;
        style.textContent =
            '.spe-badge{display:inline-block;margin-left:6px;padding:0 6px;border-radius:4px;' +
            'background:#FFF1E8;color:#FF6900;border:1px solid #FFD2B3;' +
            'font:700 11px/17px -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;white-space:nowrap;vertical-align:1px}' +
            '.spe-badge.is-hit{background:#FF6900;color:#fff;border-color:#FF6900}' +
            '.spe-badge.is-tie{background:#FFB400;color:#fff;border-color:#FFB400}' +
            '.spe-badge.is-unknown{background:#f4f4f4;color:#9a9a9a;border-color:#e6e6e6}' +
            '.spe-badge.is-loading{cursor:default}';
        (document.head || document.documentElement).appendChild(style);
    }

    function fiberOf(el) {
        var key = null;
        var keys = Object.keys(el);
        for (var i = 0; i < keys.length; i++) {
            if (keys[i].indexOf('__reactFiber$') === 0 || keys[i].indexOf('__reactInternalInstance$') === 0) {
                key = keys[i];
                break;
            }
        }
        return key ? el[key] : null;
    }

    function parsePriceText(text) {
        var m = String(text || '').replace(/[,，]/g, '').match(/(\d+(?:\.\d+)?)/);
        return m ? num(m[1]) : null;
    }

    function badgeText(deal, info) {
        if (!info || info.steamLow == null) return { cls: 'is-unknown', text: 'Steam 史低 —' };
        var v = steamVerdict(deal, info.steamLow);
        if (v.verdict === 'lower') return { cls: 'is-hit', text: 'Steam 史低 ¥' + info.steamLow.toFixed(2) + ' · 低 ' + v.vsSteamPct + '%' };
        if (v.verdict === 'tie') return { cls: 'is-tie', text: 'Steam 史低 ¥' + info.steamLow.toFixed(2) + ' · 持平' };
        if (v.verdict === 'above') return { cls: '', text: 'Steam 史低 ¥' + info.steamLow.toFixed(2) };
        return { cls: 'is-unknown', text: 'Steam 史低 ¥' + info.steamLow.toFixed(2) };
    }

    function enhanceCard(card) {
        if (!card || state.badge.processed.has(card)) return;
        state.badge.processed.add(card);
        try {
            var nameEl = card.querySelector('.sku-name');
            var domName = nameEl ? nameEl.textContent : '';
            var priceEl = card.querySelector('.SKC-sale-price') || card.querySelector('[class*="sale-price"]');
            var deal = priceEl ? parsePriceText(priceEl.textContent) : null;

            var fiber = fiberOf(card) || fiberOf(card.firstElementChild);
            var sku = fiber ? findSkuInFiber(fiber, 12) : null;
            // 名称对不上（长驻标签 fiber 残留旧页数据）就放弃，避免张冠李戴
            if (!sku || !namesLooselyMatch(sku.name, domName)) return;
            if (deal == null) deal = sku.dealPrice;

            var badge = document.createElement('span');
            badge.className = 'spe-badge is-loading';
            badge.textContent = 'Steam 史低 …';
            // 紧贴售价后面插入；售价节点缺失时退到名称后
            if (priceEl && priceEl.insertAdjacentElement) {
                priceEl.insertAdjacentElement('afterend', badge);
            } else {
                (nameEl || card).appendChild(badge);
            }

            function paint(info) {
                var b = badgeText(deal != null ? deal : sku.dealPrice, info);
                badge.className = 'spe-badge ' + b.cls;
                badge.textContent = b.text;
                if (info && info.steamLow != null) {
                    badge.title = 'Steam 国区史低（杉果接口口径）；数据缓存 12 小时';
                }
            }

            var cached = state.badge.mem.get(sku.skuId);
            if (cached) { paint(cached); return; }
            getPlayerInfoCached(sku.skuId, sku.area).then(function (info) {
                state.badge.mem.set(sku.skuId, info);
                paint(info);
            }).catch(function () {
                badge.className = 'spe-badge is-unknown';
                badge.textContent = 'Steam 史低 —';
            });
        } catch (e) { /* 单张卡片增强失败不影响其它 */ }
    }

    function scanBadges(root) {
        if (!state.settings.badges) return;
        var scope = root || document;
        // 只扫内层 .SKC-sku-item-content：外层 .search-result-item-sku 是它的祖先，
        // 两个选择器一起扫会给同一张卡注入两枚徽标（真机 DOM 为嵌套结构）
        var cards = scope.querySelectorAll('.SKC-sku-item-content');
        cards.forEach(function (c) { enhanceCard(c); });
    }

    var badgeScanTimer = null;
    function scheduleBadgeScan() {
        if (badgeScanTimer) clearTimeout(badgeScanTimer);
        badgeScanTimer = setTimeout(function () {
            try { scanBadges(document); } catch (e) { /* 忽略 */ }
        }, 500);
    }

    function initBadges() {
        if (!state.settings.badges) return;
        if (!/\/store\/search/.test(location.pathname)) return;
        injectBadgeStyle();
        scheduleBadgeScan();
        try {
            var mo = new MutationObserver(function (muts) {
                if (!state.settings.badges) return;
                for (var i = 0; i < muts.length; i++) {
                    if (muts[i].addedNodes && muts[i].addedNodes.length) { scheduleBadgeScan(); break; }
                }
            });
            mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
        } catch (e) { /* 无 MutationObserver 时只做首屏 */ }
    }

    // ============================================================
    // UI（Shadow DOM，杉果橙黄电商风：实心色块 / 小圆角 / 无渐变）
    // ============================================================

    var ui = (function () {
        var shadow = null;
        var rootEl = null;

        var ICON_TAG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2V4h9.4l7.8 7.8a2 2 0 0 1 0 1.6z"/><circle cx="7.5" cy="7.5" r="1.3" fill="#fff" stroke="none"/></svg>';
        var ICON_LOGO = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2V4h9.4l7.8 7.8a2 2 0 0 1 0 1.6z"/><circle cx="7.5" cy="7.5" r="1.3" fill="#fff" stroke="none"/></svg>';

        var CSS = [
            ':host{all:initial}',
            '*{box-sizing:border-box;margin:0;padding:0}',
            '.fab{position:fixed;right:20px;bottom:20px;height:48px;min-width:48px;padding:0 14px;border:0;border-radius:24px;',
            'background:#FF6900;color:#fff;cursor:pointer;display:flex;align-items:center;gap:7px;',
            'font:700 13px/1 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;',
            'box-shadow:0 6px 18px rgba(255,105,0,.38),0 2px 6px rgba(0,0,0,.18);z-index:2147483646;transition:background .15s,transform .15s}',
            '.fab:hover{background:#F05F00;transform:translateY(-1px)}',
            '.fab svg{flex:0 0 auto}',
            '.panel{position:fixed;right:20px;bottom:80px;width:480px;max-width:calc(100vw - 24px);max-height:min(82vh,780px);',
            'display:flex;flex-direction:column;background:#fff;border:1px solid #F0E2D6;border-radius:10px;overflow:hidden;',
            'color:#2b2b2b;box-shadow:0 18px 50px rgba(120,60,0,.22),0 4px 14px rgba(0,0,0,.12);',
            'font:13px/1.5 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;z-index:2147483647}',
            '.panel[hidden]{display:none}',
            '.head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#FF6900;color:#fff}',
            '.logo{width:30px;height:30px;border-radius:7px;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;flex:0 0 auto}',
            '.head .tt{font-size:14.5px;font-weight:700;letter-spacing:.4px}',
            '.head .st{font-size:10px;color:rgba(255,255,255,.82);margin-top:1px;letter-spacing:.6px}',
            '.x{margin-left:auto;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:#fff;font-size:20px;line-height:1;cursor:pointer}',
            '.x:hover{background:rgba(255,255,255,.2)}',
            '.tabs{display:flex;gap:2px;padding:8px 10px 0;background:#fff;border-bottom:1px solid #f0e6dc;flex:0 0 auto}',
            '.tab{flex:1;padding:8px 0;border:0;background:transparent;color:#8a8a8a;font-size:12.5px;cursor:pointer;',
            'font-family:inherit;border-bottom:2px solid transparent;margin-bottom:-1px;font-weight:600}',
            '.tab:hover{color:#FF6900}',
            '.tab.on{color:#FF6900;border-bottom-color:#FF6900}',
            '.body{flex:1;overflow:auto;padding:12px 14px 16px;background:#faf7f3}',
            '.body::-webkit-scrollbar{width:8px;height:8px}',
            '.body::-webkit-scrollbar-thumb{background:#e3d5c7;border-radius:4px}',
            '.view[hidden]{display:none}',
            '.ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}',
            'select,.inp{height:30px;border:1px solid #e2d8cd;border-radius:6px;background:#fff;color:#444;padding:0 8px;font-size:12px;font-family:inherit;max-width:150px}',
            'select:focus,.inp:focus{outline:none;border-color:#FF6900}',
            '.btn{height:30px;padding:0 14px;border:1px solid #FF6900;border-radius:6px;background:#FF6900;color:#fff;',
            'font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap}',
            '.btn:hover{background:#F05F00;border-color:#F05F00}',
            '.btn:disabled{opacity:.55;cursor:default}',
            '.btn.ghost{background:#fff;color:#FF6900}',
            '.btn.ghost:hover{background:#FFF1E8}',
            '.btn.gray{background:#fff;color:#666;border-color:#d9d9d9}',
            '.btn.gray:hover{border-color:#bbb;color:#333;background:#fafafa}',
            '.btn.sm{height:26px;padding:0 10px;font-size:11.5px}',
            '.pbar{height:6px;border-radius:3px;background:#f0e2d6;overflow:hidden;margin:6px 0 4px}',
            '.pbar i{display:block;height:100%;background:#FF6900;border-radius:3px;transition:width .25s}',
            '.prog-text{font-size:11.5px;color:#9a7b62;margin-bottom:8px}',
            '.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}',
            '.kpi{background:#fff;border:1px solid #f0e6dc;border-radius:8px;padding:9px 10px}',
            '.kpi .v{font-size:18px;font-weight:800;color:#FF6900;line-height:1.2;word-break:break-all}',
            '.kpi .v.dark{color:#2b2b2b}',
            '.kpi .l{font-size:10.5px;color:#9a9a9a;margin-top:2px}',
            '.sec-t{font-size:12px;font-weight:700;color:#5a4636;margin:12px 2px 8px;display:flex;align-items:center;gap:6px}',
            '.sec-t::before{content:"";width:3px;height:13px;border-radius:2px;background:#FF6900}',
            '.sec-t .act{margin-left:auto;font-weight:400}',
            '.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}',
            '.chip{padding:3px 11px;border:1px solid #e2d8cd;border-radius:14px;background:#fff;color:#777;font-size:11.5px;cursor:pointer;font-family:inherit}',
            '.chip:hover{border-color:#FFB98A;color:#FF6900}',
            '.chip.on{background:#FF6900;border-color:#FF6900;color:#fff;font-weight:600}',
            '.tbl-wrap{background:#fff;border:1px solid #f0e6dc;border-radius:8px;overflow:auto;max-height:430px}',
            'table{width:100%;border-collapse:collapse;font-size:12px}',
            'thead th{position:sticky;top:0;background:#fdf3ea;color:#8a5a33;font-weight:700;text-align:left;',
            'padding:7px 8px;font-size:11px;white-space:nowrap;border-bottom:1px solid #f0e2d6;z-index:1}',
            'tbody td{padding:7px 8px;border-bottom:1px solid #f7f0e8;vertical-align:middle}',
            'tbody tr:last-child td{border-bottom:0}',
            'tbody tr:hover{background:#FFF8F2}',
            'td.num,th.num{text-align:right;white-space:nowrap}',
            '.g{display:flex;gap:8px;align-items:center;min-width:0}',
            '.g img{width:52px;height:31px;object-fit:cover;border-radius:4px;background:#f0e6dc;flex:0 0 auto}',
            '.g .ph{width:52px;height:31px;border-radius:4px;background:#f0e6dc;color:#c9b5a2;display:flex;align-items:center;justify-content:center;font-weight:700;flex:0 0 auto}',
            '.g .nm{min-width:0}',
            '.nm a{color:#2b2b2b;text-decoration:none;font-weight:600;line-height:1.3;word-break:break-word}',
            '.g .nm a{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
            '.nm a:hover{color:#FF6900;text-decoration:underline}',
            '.mini-tags{margin-top:2px;display:flex;gap:4px;flex-wrap:wrap}',
            '.mtag{padding:0 5px;border-radius:3px;font-size:9.5px;line-height:15px}',
            '.mtag.low{background:#FFF1E8;color:#FF6900;border:1px solid #FFD2B3}',
            '.mtag.new{background:#FF4D00;color:#fff}',
            '.mtag.area{background:#f4f4f4;color:#888}',
            '.price-now{color:#FF4D00;font-weight:800;font-size:12.5px}',
            '.price-coupon{font-size:10px;color:#c47a2c;margin-top:1px}',
            '.price-list{color:#b5b5b5;text-decoration:line-through;font-size:10.5px}',
            '.disc{display:inline-block;background:#FF4D00;color:#fff;border-radius:4px;padding:0 5px;font-size:10.5px;font-weight:700}',
            '.verdict{display:inline-block;padding:2px 7px;border-radius:4px;font-size:11px;font-weight:700;white-space:nowrap}',
            '.verdict.lower{background:#FF6900;color:#fff}',
            '.verdict.tie{background:#FFB400;color:#fff}',
            '.verdict.above{background:#f0f0f0;color:#999}',
            '.verdict.unknown{background:#f6f6f6;color:#b0b0b0}',
            '.empty{padding:26px 16px;text-align:center;color:#a99;font-size:12.5px}',
            '.empty .big{font-size:30px;margin-bottom:8px}',
            '.empty .btn{margin-top:12px}',
            '.yearbar{display:flex;align-items:center;gap:8px;margin-bottom:7px;font-size:11.5px}',
            '.yearbar .yl{width:42px;color:#7a6a5a;flex:0 0 auto}',
            '.yearbar .track{flex:1;height:16px;background:#f3e9de;border-radius:4px;overflow:hidden}',
            '.yearbar .fill{display:block;height:100%;background:#FFB066;border-radius:4px}',
            '.yearbar .fill.hot{background:#FF6900}',
            '.yearbar .val{width:120px;text-align:right;color:#5a4636;flex:0 0 auto}',
            '.set-row{display:flex;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px solid #f4ebe1;font-size:12.5px}',
            '.set-row:last-child{border-bottom:0}',
            '.set-row .lab{flex:1}',
            '.set-row .lab small{display:block;color:#a08b78;font-size:11px;margin-top:2px;line-height:1.45}',
            '.switch{position:relative;width:40px;height:22px;flex:0 0 auto}',
            '.switch input{opacity:0;width:0;height:0}',
            '.switch .sl{position:absolute;inset:0;background:#d9cdc0;border-radius:11px;cursor:pointer;transition:.18s}',
            '.switch .sl::before{content:"";position:absolute;width:18px;height:18px;left:2px;top:2px;background:#fff;border-radius:50%;transition:.18s;box-shadow:0 1px 3px rgba(0,0,0,.25)}',
            '.switch input:checked + .sl{background:#FF6900}',
            '.switch input:checked + .sl::before{transform:translateX(18px)}',
            '.acct{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #f0e6dc;border-radius:8px;padding:10px 12px;margin-bottom:10px}',
            '.acct .av{width:34px;height:34px;border-radius:50%;background:#FF6900;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:0 0 auto}',
            '.acct .who{font-weight:700;font-size:13px}',
            '.acct .sub{font-size:11px;color:#9a9a9a}',
            '.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px}',
            '.dot.ok{background:#22a06b}.dot.no{background:#d33}',
            '.note{font-size:11px;color:#a08b78;line-height:1.65;background:#fdf3ea;border:1px solid #f7e2cd;border-radius:8px;padding:9px 11px;margin-top:10px}',
            '.toast{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(43,32,24,.94);color:#fff;',
            'padding:8px 16px;border-radius:7px;font-size:12px;max-width:90%;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center}',
            '.toast.show{opacity:1}',
            '.toast.err{background:#c0392b}',
            '.toast.ok{background:#1e8e5a}'
        ].join('');

        function esc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            });
        }

        function toast(msg, kind) {
            var el = shadow && shadow.getElementById('spe-toast');
            if (!el) return;
            el.textContent = msg;
            el.className = 'toast show' + (kind ? ' ' + kind : '');
            clearTimeout(toast._t);
            toast._t = setTimeout(function () { el.className = 'toast'; }, 2600);
        }

        // ---------------- 雷达视图 ----------------

        function verdictBadge(r) {
            if (r.verdict === 'lower') return '<span class="verdict lower">低于史低 ' + (r.vsSteamPct != null ? r.vsSteamPct + '%' : '') + '</span>';
            if (r.verdict === 'tie') return '<span class="verdict tie">持平史低</span>';
            if (r.verdict === 'above') return '<span class="verdict above">高 ' + (r.vsSteamPct != null ? Math.abs(r.vsSteamPct) + '%' : '—') + '</span>';
            return '<span class="verdict unknown">无数据</span>';
        }

        function radarTableHtml(rows) {
            if (!rows.length) {
                return '<div class="empty"><div class="big">🏷️</div>当前筛选下没有游戏<br>试试放宽折扣或切换筛选条件' +
                    '<br><button class="btn ghost" data-act="radar-scan">重新扫描折扣榜</button></div>';
            }
            var trs = rows.map(function (r) {
                var tags = '<div class="mini-tags">';
                if (r.sonkwNewLow) tags += '<span class="mtag new">杉果新史低</span>';
                else if (r.sonkwoLowest) tags += '<span class="mtag low">杉果史低</span>';
                tags += '<span class="mtag area">' + (r.area === 'native' ? '国区' : 'Key') + '</span>';
                tags += '</div>';
                var cover = r.cover
                    ? '<img loading="lazy" src="' + esc(r.cover) + '" alt="">'
                    : '<div class="ph">' + esc((r.name || '?').slice(0, 1)) + '</div>';
                var coupon = r.couponPrice != null && r.couponPrice !== r.dealPrice
                    ? '<div class="price-coupon">券后 ' + formatYuan(r.couponPrice) + '</div>' : '';
                return '<tr>' +
                    '<td><div class="g">' + cover +
                        '<div class="nm"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + '</a>' + tags + '</div>' +
                    '</div></td>' +
                    '<td class="num"><span class="price-now">' + formatYuan(r.dealPrice) + '</span>' + coupon +
                        '<div class="price-list">' + (r.listPrice != null ? formatYuan(r.listPrice) : '') + '</div>' +
                        '<span class="disc" style="margin-top:2px">' + (r.discountPct > 0 ? '-' + r.discountPct + '%' : '') + '</span></td>' +
                    '<td class="num">' + (r.steamLow != null ? formatYuan(r.steamLow) : '—') + '</td>' +
                    '<td class="num">' + verdictBadge(r) + '</td>' +
                '</tr>';
            }).join('');
            return '<div class="tbl-wrap"><table><thead><tr>' +
                '<th>游戏</th><th class="num">杉果价</th><th class="num">Steam史低</th><th class="num">判定</th>' +
                '</tr></thead><tbody>' + trs + '</tbody></table></div>';
        }

        function radarViewHtml() {
            var rs = state.radar;
            var s = state.settings;
            var filtered = sortRadarRows(filterRadarRows(rs.rows, {
                mode: s.mode, minDiscount: s.minDiscount
            }), s.sort);

            var hitCount = rs.rows.filter(function (r) { return r.hitSteamLow === true; }).length;
            var skLowCount = rs.rows.filter(function (r) { return r.sonkwoLowest; }).length;
            var avgDisc = rs.rows.length
                ? round1(rs.rows.reduce(function (a, r) { return a + (r.discountPct || 0); }, 0) / rs.rows.length) : 0;

            var optsPages = [1, 3, 5, 10].map(function (n) {
                return '<option value="' + n + '"' + (Number(s.pages) === n ? ' selected' : '') + '>' + n + ' 页（' + (n * 20) + ' 款）</option>';
            }).join('');
            var optsDisc = [0, 30, 50, 70, 90].map(function (n) {
                return '<option value="' + n + '"' + (Number(s.minDiscount) === n ? ' selected' : '') + '>' + (n === 0 ? '全部折扣' : n + '% 起') + '</option>';
            }).join('');
            var optsSort = [
                ['steamGap', '史低差额'], ['discount', '折扣力度'], ['priceAsc', '价格从低到高'], ['priceDesc', '价格从高到低'], ['name', '名称']
            ].map(function (o) {
                return '<option value="' + o[0] + '"' + (s.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
            }).join('');

            var progress = rs.loading
                ? '<div class="pbar"><i style="width:' + Math.max(4, rs.pct) + '%"></i></div><div class="prog-text">' + esc(rs.progress || '处理中…') + '</div>'
                : (rs.fetchedAt ? '<div class="prog-text">上次扫描：' + formatDateTime(rs.fetchedAt) + '，共 ' + rs.rows.length + ' 款（Steam 史低缓存 12 小时）</div>' : '');

            var kpis = rs.rows.length ? (
                '<div class="kpis">' +
                    '<div class="kpi"><div class="v">' + rs.rows.length + '</div><div class="l">扫描折扣游戏</div></div>' +
                    '<div class="kpi"><div class="v">' + hitCount + '</div><div class="l">持平/低于 Steam 史低</div></div>' +
                    '<div class="kpi"><div class="v dark">' + avgDisc + '%</div><div class="l">平均折扣（杉果标 ' + skLowCount + ' 款）</div></div>' +
                '</div>') : '';

            var chips = [
                ['steam', 'Steam 史低及以下'], ['all', '全部折扣'], ['sonkwo', '杉果史低标']
            ].map(function (c) {
                return '<button class="chip' + (s.mode === c[0] ? ' on' : '') + '" data-act="radar-mode" data-mode="' + c[0] + '">' + c[1] + '</button>';
            }).join('');

            return '' +
                '<div class="ctl">' +
                    '<select data-setting="pages" title="扫描页数">' + optsPages + '</select>' +
                    '<select data-setting="minDiscount" title="最低折扣">' + optsDisc + '</select>' +
                    '<select data-setting="sort" title="排序">' + optsSort + '</select>' +
                    '<button class="btn" data-act="radar-scan"' + (rs.loading ? ' disabled' : '') + '>' +
                        (rs.loading ? '扫描中…' : (rs.rows.length ? '重新扫描' : '开始扫描')) + '</button>' +
                    '<button class="btn ghost" data-act="radar-csv"' + (filtered.length ? '' : ' disabled') + '>导出 CSV</button>' +
                '</div>' +
                progress +
                kpis +
                '<div class="chips">' + chips + '</div>' +
                radarTableHtml(filtered) +
                '<div class="note">口径：杉果价取券后价（无券则售价）；Steam 史低为杉果后端展示的 Steam 国区历史最低价（逐款查询，结果本地缓存 12 小时）。「杉果史低」是杉果站内价格标签，与 Steam 史低不是同一口径。</div>';
        }

        // ---------------- 订单视图 ----------------

        function ordersViewHtml() {
            var o = state.orders;
            var sm = o.summary;
            var progress = o.loading
                ? '<div class="pbar"><i style="width:' + Math.max(4, o.pct) + '%"></i></div><div class="prog-text">' + esc(o.progress || '加载中…') + '</div>'
                : (o.fetchedAt ? '<div class="prog-text">上次拉取：' + formatDateTime(o.fetchedAt) + '，' + o.list.length + ' 个订单 / ' + o.rows.length + ' 个游戏行</div>' : '');

            var kpis = sm ? (
                '<div class="kpis">' +
                    '<div class="kpi"><div class="v dark">' + sm.orderCount + '</div><div class="l">订单数（' + sm.gameCount + ' 款游戏）</div></div>' +
                    '<div class="kpi"><div class="v">' + formatYuan(sm.totalPaid) + '</div><div class="l">累计实付</div></div>' +
                    '<div class="kpi"><div class="v">' + formatYuan(sm.totalSaved) + '</div><div class="l">划线价累计节省 · 均折 ' + sm.avgDiscountPct + '%</div></div>' +
                '</div>') : '';

            var recent = '';
            if (o.rows.length) {
                var latest = o.rows.slice().sort(function (a, b) { return (b.orderAt || 0) - (a.orderAt || 0); }).slice(0, 8);
                var trs = latest.map(function (r) {
                    return '<tr><td><div class="nm"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + '</a>' +
                        '<div class="price-list">' + esc(r.datetime) + ' · ' + esc(r.orderTypeText) + '</div></div></td>' +
                        '<td class="num"><span class="price-now">' + formatYuan(r.paidLine) + '</span>' +
                        (r.quantity > 1 ? '<div class="price-list">x' + r.quantity + '</div>' : '') + '</td>' +
                        '<td class="num">' + (r.discountPct != null ? '<span class="disc">-' + r.discountPct + '%</span>' : '—') + '</td></tr>';
                }).join('');
                recent = '<div class="sec-t">最近购买</div><div class="tbl-wrap"><table><thead><tr><th>商品</th><th class="num">实付</th><th class="num">折扣</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
            }

            return '' +
                '<div class="ctl">' +
                    '<button class="btn" data-act="orders-fetch"' + (o.loading ? ' disabled' : '') + '>' + (o.loading ? '拉取中…' : (o.list.length ? '重新拉取订单' : '拉取我的订单')) + '</button>' +
                    '<button class="btn ghost" data-act="orders-csv"' + (o.rows.length ? '' : ' disabled') + '>导出订单 CSV</button>' +
                    '<button class="btn gray" data-act="orders-summary"' + (sm ? '' : ' disabled') + '>汇总 CSV</button>' +
                    '<button class="btn gray" data-act="orders-json"' + (o.list.length ? '' : ' disabled') + '>JSON</button>' +
                '</div>' +
                progress + kpis + recent +
                (o.rows.length ? '<div class="note">导出包含全部 ' + o.rows.length + ' 个游戏行（含订单号/时间/状态/单价/实付/节省/链接），CSV 带 UTF-8 BOM，Excel 直接打开不乱码。</div>'
                    : '<div class="empty"><div class="big">📦</div>还没有拉取订单<br>点击「拉取我的订单」读取杉果账号下全部订单<br><small style="color:#b8a898">需要登录态（cookie 中的 access_token），请求走脚本管理器跨域通道</small></div>');
        }

        // ---------------- 分析视图 ----------------

        function analysisViewHtml() {
            var sm = state.orders.summary;
            var radarRows = state.radar.rows;
            if (!sm && !radarRows.length) {
                return '<div class="empty"><div class="big">📊</div>还没有可分析的数据<br>' +
                    '<button class="btn" data-act="goto-orders">去拉取订单</button> ' +
                    '<button class="btn ghost" data-act="goto-radar">去扫描特惠雷达</button></div>';
            }

            var html = '';
            if (sm) {
                var maxPaid = Math.max.apply(null, sm.byYear.map(function (y) { return y.paid; }).concat([1]));
                var years = sm.byYear.map(function (y) {
                    var w = Math.max(3, Math.round(y.paid / maxPaid * 100));
                    return '<div class="yearbar"><span class="yl">' + y.year + '</span>' +
                        '<span class="track"><span class="fill' + (y.paid === maxPaid ? ' hot' : '') + '" style="width:' + w + '%"></span></span>' +
                        '<span class="val">' + formatYuan(y.paid) + ' · ' + y.orders + '单/' + y.items + '件</span></div>';
                }).join('');

                var tops = sm.topSavings.filter(function (r) { return r.savedLine > 0; }).slice(0, 10).map(function (r) {
                    return '<tr><td><div class="nm"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + '</a>' +
                        '<div class="price-list">' + esc(r.date) + '</div></div></td>' +
                        '<td class="num"><span class="price-list">' + formatYuan(r.listLine) + '</span> → <span class="price-now">' + formatYuan(r.paidLine) + '</span></td>' +
                        '<td class="num"><b style="color:#FF6900">省 ' + formatYuan(r.savedLine) + '</b></td></tr>';
                }).join('');

                html += '<div class="sec-t">消费概览</div><div class="kpis">' +
                    '<div class="kpi"><div class="v">' + sm.orderCount + '</div><div class="l">订单 / ' + sm.gameCount + ' 款</div></div>' +
                    '<div class="kpi"><div class="v">' + formatYuan(sm.totalPaid) + '</div><div class="l">总消费（订单口径）</div></div>' +
                    '<div class="kpi"><div class="v">' + sm.avgDiscountPct + '%</div><div class="l">加权平均折扣</div></div>' +
                '</div>';
                html += '<div class="sec-t">年度消费</div>' + (years || '<div class="empty">无年度数据</div>');
                if (tops) {
                    html += '<div class="sec-t">省钱榜 TOP 10</div><div class="tbl-wrap"><table><thead><tr><th>游戏</th><th class="num">划线 → 实付</th><th class="num">节省</th></tr></thead><tbody>' + tops + '</tbody></table></div>';
                }
            }

            if (radarRows.length) {
                var hits = sortRadarRows(radarRows.filter(function (r) { return r.hitSteamLow === true; }), 'steamGap').slice(0, 10);
                var hitHtml = hits.length ? hits.map(function (r) {
                    return '<tr><td><div class="nm"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + '</a></div></td>' +
                        '<td class="num"><span class="price-now">' + formatYuan(r.dealPrice) + '</span></td>' +
                        '<td class="num">' + formatYuan(r.steamLow) + '</td>' +
                        '<td class="num">' + verdictBadge(r) + '</td></tr>';
                }).join('') : '<tr><td colspan="4" class="empty">本次扫描没有持平/低于 Steam 史低的游戏</td></tr>';
                html += '<div class="sec-t">雷达命中 TOP 10<span class="act"><button class="btn gray sm" data-act="goto-radar">查看全部</button></span></div>' +
                    '<div class="tbl-wrap"><table><thead><tr><th>游戏</th><th class="num">杉果价</th><th class="num">Steam史低</th><th class="num">判定</th></tr></thead><tbody>' + hitHtml + '</tbody></table></div>';
            }
            return html;
        }

        // ---------------- 设置视图 ----------------

        function settingsViewHtml() {
            var ck = typeof document !== 'undefined' ? document.cookie : '';
            var token = cookieToken(ck);
            var nick = cookieValue(ck, 'nickname');
            var uid = cookieValue(ck, 'id');
            var s = state.settings;
            return '' +
                '<div class="acct"><div class="av">' + esc((nick || '?').slice(0, 1).toUpperCase()) + '</div>' +
                    '<div style="flex:1"><div class="who">' + esc(nick || '未读取到昵称') + '</div>' +
                    '<div class="sub">' + (uid ? '杉果 UID ' + esc(uid) : '') + '</div></div>' +
                    '<div class="sub">' + (token ? '<span class="dot ok"></span>登录令牌就绪' : '<span class="dot no"></span>未登录') + '</div>' +
                '</div>' +
                '<div class="set-row"><div class="lab">搜索页 Steam 史低徽标<small>在 /store/search 折扣卡片价格旁注入「Steam 史低 ¥xx · 低 n%」，逐款查询并缓存</small></div>' +
                    '<label class="switch"><input type="checkbox" data-setting="badges"' + (s.badges ? ' checked' : '') + '><span class="sl"></span></label></div>' +
                '<div class="set-row"><div class="lab">默认扫描页数<small>每页 20 款，页数越多请求越久（Steam 史低逐款查询）</small></div>' +
                    '<select data-setting="pages">' + [1, 3, 5, 10].map(function (n) { return '<option value="' + n + '"' + (Number(s.pages) === n ? ' selected' : '') + '>' + n + ' 页</option>'; }).join('') + '</select></div>' +
                '<div class="set-row"><div class="lab">默认折扣筛选</div>' +
                    '<select data-setting="minDiscount">' + [0, 30, 50, 70, 90].map(function (n) { return '<option value="' + n + '"' + (Number(s.minDiscount) === n ? ' selected' : '') + '>' + (n === 0 ? '全部' : n + '% 起') + '</option>'; }).join('') + '</select></div>' +
                '<div class="set-row"><div class="lab">清理 Steam 史低缓存<small>IndexedDB 中的 playerInfo 缓存（TTL 12 小时）与上次数据</small></div>' +
                    '<button class="btn gray sm" data-act="clear-cache">清理缓存</button></div>' +
                '<div class="note">数据来源：杉果官方 Web 接口（api.sonkwo.cn）。Steam 史低口径为杉果商品页展示的 Steam 国区历史最低价，非 Steam 官方接口；如与 Steam 页面存在差异以 Steam 为准。订单与价格数据仅保存在本机浏览器（GM 设置 + IndexedDB），不上传任何第三方。<br>杉果平台增强 v' + VERSION + '</div>';
        }

        function viewHtml(tab) {
            if (tab === 'orders') return ordersViewHtml();
            if (tab === 'analysis') return analysisViewHtml();
            if (tab === 'settings') return settingsViewHtml();
            return radarViewHtml();
        }

        function renderBody() {
            if (!shadow) return;
            var body = shadow.getElementById('spe-body');
            if (body) body.innerHTML = viewHtml(state.settings.tab);
            var tabs = shadow.querySelectorAll('.tab');
            tabs.forEach(function (t) {
                t.classList.toggle('on', t.getAttribute('data-tab') === state.settings.tab);
            });
        }

        function setPanelOpen(open) {
            if (!shadow) return;
            var panel = shadow.getElementById('spe-panel');
            var fab = shadow.getElementById('spe-fab');
            if (panel) panel.hidden = !open;
            if (fab) fab.style.display = open ? 'none' : 'flex';
            saveSettings({ panelOpen: open });
        }

        function open(tab) {
            if (tab) saveSettings({ tab: tab });
            renderBody();
            setPanelOpen(true);
        }

        // ---------------- 动作 ----------------

        function radarScan() {
            if (state.radar.loading) return;
            var token = { cancelled: false };
            state.radar.loading = true;
            state.radar.error = '';
            state.radar.token = token;
            state.radar.pct = 2;
            renderBody();
            scanRadar({
                pages: state.settings.pages,
                concurrency: state.settings.concurrency
            }, function (p) {
                state.radar.progress = p.message || '';
                if (p.phase === 'list') {
                    state.radar.pct = Math.round((p.page / Math.max(1, p.pages)) * 45);
                } else {
                    state.radar.pct = 45 + Math.round((p.done / Math.max(1, p.total)) * 55);
                }
                var bar = shadow && shadow.querySelector('.pbar i');
                var txt = shadow && shadow.querySelector('.prog-text');
                if (bar) bar.style.width = Math.max(4, state.radar.pct) + '%';
                if (txt) txt.textContent = state.radar.progress;
            }, token).then(function (rows) {
                state.radar.rows = rows;
                state.radar.fetchedAt = Date.now();
                kvSet(KV_LAST_RADAR, { at: state.radar.fetchedAt, rows: rows });
                toast('扫描完成：' + rows.length + ' 款，' + rows.filter(function (r) { return r.hitSteamLow === true; }).length + ' 款持平/低于 Steam 史低', 'ok');
            }).catch(function (err) {
                state.radar.error = String(err && err.message || err);
                toast('扫描失败：' + state.radar.error, 'err');
                console.warn(LOG_PREFIX, '雷达扫描失败', err);
            }).then(function () {
                state.radar.loading = false;
                state.radar.token = null;
                renderBody();
            });
        }

        function ordersFetch() {
            if (state.orders.loading) return;
            var token = { cancelled: false };
            state.orders.loading = true;
            state.orders.error = '';
            state.orders.token = token;
            state.orders.pct = 3;
            renderBody();
            fetchAllOrders(function (p) {
                state.orders.progress = p.message || '';
                state.orders.pct = Math.min(95, Math.round((p.page / Math.max(1, p.totalPages)) * 100));
                var bar = shadow && shadow.querySelector('.pbar i');
                var txt = shadow && shadow.querySelector('.prog-text');
                if (bar) bar.style.width = Math.max(4, state.orders.pct) + '%';
                if (txt) txt.textContent = state.orders.progress;
            }, token).then(function (list) {
                state.orders.list = list;
                state.orders.rows = flattenOrders(list);
                state.orders.summary = summarizeOrders(list, state.orders.rows);
                state.orders.fetchedAt = Date.now();
                kvSet(KV_LAST_ORDERS, { at: state.orders.fetchedAt, list: list });
                toast('已拉取 ' + list.length + ' 个订单 / ' + state.orders.rows.length + ' 个游戏行', 'ok');
            }).catch(function (err) {
                state.orders.error = String(err && err.message || err);
                toast('订单拉取失败：' + state.orders.error, 'err');
                console.warn(LOG_PREFIX, '订单拉取失败', err);
            }).then(function () {
                state.orders.loading = false;
                state.orders.token = null;
                renderBody();
            });
        }

        function exportRadar() {
            var rows = sortRadarRows(filterRadarRows(state.radar.rows, {
                mode: state.settings.mode, minDiscount: state.settings.minDiscount
            }), state.settings.sort);
            if (!rows.length) { toast('当前没有可导出的雷达数据', 'err'); return; }
            download('sonkwo-radar-' + stamp() + '.csv', radarCsv(rows), 'text/csv;charset=utf-8');
            toast('雷达 CSV 已导出（' + rows.length + ' 行）', 'ok');
        }

        function exportOrders() {
            if (!state.orders.rows.length) { toast('请先拉取订单', 'err'); return; }
            download('sonkwo-orders-' + stamp() + '.csv', ordersCsv(state.orders.rows), 'text/csv;charset=utf-8');
            toast('订单 CSV 已导出（' + state.orders.rows.length + ' 行）', 'ok');
        }

        function exportSummary() {
            if (!state.orders.summary) { toast('请先拉取订单', 'err'); return; }
            download('sonkwo-orders-summary-' + stamp() + '.csv', summaryCsv(state.orders.summary), 'text/csv;charset=utf-8');
        }

        function exportJson() {
            if (!state.orders.list.length) { toast('请先拉取订单', 'err'); return; }
            var payload = { exportedAt: new Date().toISOString(), account: cookieValue(document.cookie, 'id'), orders: state.orders.list };
            download('sonkwo-orders-' + stamp() + '.json', JSON.stringify(payload, null, 2), 'application/json');
            toast('订单 JSON 已导出', 'ok');
        }

        function clearCache() {
            kvClearPrefix(PI_CACHE_PREFIX).then(function () {
                return kvSet(KV_LAST_RADAR, null);
            }).then(function () {
                state.radar.rows = [];
                state.radar.fetchedAt = 0;
                toast('Steam 史低缓存与雷达快照已清理', 'ok');
                renderBody();
            });
        }

        function onAct(e) {
            var el = e.target.closest('[data-act]');
            if (!el || !shadow.contains(el)) return;
            var act = el.getAttribute('data-act');
            if (act === 'radar-scan') radarScan();
            else if (act === 'radar-csv') exportRadar();
            else if (act === 'radar-mode') {
                saveSettings({ mode: el.getAttribute('data-mode') });
                renderBody();
            } else if (act === 'orders-fetch') ordersFetch();
            else if (act === 'orders-csv') exportOrders();
            else if (act === 'orders-summary') exportSummary();
            else if (act === 'orders-json') exportJson();
            else if (act === 'clear-cache') clearCache();
            else if (act === 'goto-orders') open('orders');
            else if (act === 'goto-radar') open('radar');
        }

        function onChange(e) {
            var el = e.target.closest('[data-setting]');
            if (!el || !shadow.contains(el)) return;
            var key = el.getAttribute('data-setting');
            var val;
            if (el.type === 'checkbox') val = el.checked;
            else if (key === 'pages' || key === 'minDiscount' || key === 'concurrency') val = Number(el.value);
            else val = el.value;
            saveSettings(Object.fromEntries([[key, val]]));
            if (key === 'badges') {
                if (val) { injectBadgeStyle(); scanBadges(document); }
                else { document.querySelectorAll('.spe-badge').forEach(function (b) { b.remove(); }); }
            }
            renderBody();
        }

        function mount() {
            if (document.getElementById('spe-root')) return;
            var host = document.createElement('div');
            host.id = 'spe-root';
            host.style.cssText = 'position:fixed;inset:auto 0 0 auto;width:0;height:0;z-index:2147483647;';
            shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
            rootEl = host;

            shadow.innerHTML =
                '<style>' + CSS + '</style>' +
                '<button class="fab" id="spe-fab" title="杉果平台增强">' + ICON_TAG + '<span>杉果增强</span></button>' +
                '<section class="panel" id="spe-panel" role="dialog" aria-label="杉果平台增强" hidden>' +
                    '<header class="head"><span class="logo">' + ICON_LOGO + '</span>' +
                        '<span><div class="tt">杉果增强助手</div><div class="st">SONKWO DEAL RADAR · v' + VERSION + '</div></span>' +
                        '<button class="x" id="spe-collapse" title="收起">−</button>' +
                    '</header>' +
                    '<nav class="tabs">' +
                        '<button class="tab" data-tab="radar">特惠雷达</button>' +
                        '<button class="tab" data-tab="orders">订单导出</button>' +
                        '<button class="tab" data-tab="analysis">折扣分析</button>' +
                        '<button class="tab" data-tab="settings">设置</button>' +
                    '</nav>' +
                    '<div class="body" id="spe-body"></div>' +
                    '<div class="toast" id="spe-toast"></div>' +
                '</section>';

            (document.body || document.documentElement).appendChild(host);

            shadow.getElementById('spe-fab').addEventListener('click', function () { open(state.settings.tab); });
            shadow.getElementById('spe-collapse').addEventListener('click', function () { setPanelOpen(false); });
            shadow.addEventListener('click', onAct);
            shadow.addEventListener('change', onChange);
            shadow.querySelectorAll('.tab').forEach(function (t) {
                t.addEventListener('click', function () { open(t.getAttribute('data-tab')); });
            });

            renderBody();
            setPanelOpen(!!state.settings.panelOpen);

            // 恢复上次数据集（IDB，不阻塞首屏）
            kvGet(KV_LAST_RADAR).then(function (snap) {
                if (snap && Array.isArray(snap.rows) && !state.radar.rows.length) {
                    state.radar.rows = snap.rows;
                    state.radar.fetchedAt = snap.at || 0;
                    if (state.settings.tab === 'radar' || state.settings.tab === 'analysis') renderBody();
                }
            });
            kvGet(KV_LAST_ORDERS).then(function (snap) {
                if (snap && Array.isArray(snap.list) && !state.orders.list.length) {
                    state.orders.list = snap.list;
                    state.orders.rows = flattenOrders(snap.list);
                    state.orders.summary = summarizeOrders(snap.list, state.orders.rows);
                    state.orders.fetchedAt = snap.at || 0;
                    if (state.settings.tab === 'orders' || state.settings.tab === 'analysis') renderBody();
                }
            });
        }

        return {
            mount: mount,
            open: open,
            toast: toast,
            render: renderBody,
            // 调试/预览句柄：注入数据走真实渲染路径（业务代码不要跨模块依赖）
            debug: {
                setRadar: function (rows, fetchedAt) {
                    state.radar.rows = rows || [];
                    state.radar.fetchedAt = fetchedAt || Date.now();
                    renderBody();
                },
                setOrders: function (orders) {
                    state.orders.list = orders || [];
                    state.orders.rows = flattenOrders(state.orders.list);
                    state.orders.summary = summarizeOrders(state.orders.list, state.orders.rows);
                    state.orders.fetchedAt = Date.now();
                    renderBody();
                },
                state: state
            }
        };
    })();

    // ============================================================
    // 启动
    // ============================================================

    function registerMenu(label, fn) {
        try {
            if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand(label, fn);
        } catch (e) { /* 管理器不支持时静默 */ }
    }

    function boot() {
        if (!document.body) { setTimeout(boot, 60); return; }
        if (document.getElementById('spe-root')) return;
        try {
            ui.mount();
            initBadges();
            console.log(LOG_PREFIX, 'v' + VERSION, '已加载');
        } catch (e) {
            console.error(LOG_PREFIX, '启动失败', e);
        }
        registerMenu('杉果增强：打开特惠雷达', function () { ui.open('radar'); });
        registerMenu('杉果增强：导出我的订单', function () { ui.open('orders'); });
        registerMenu('杉果增强：折扣分析', function () { ui.open('analysis'); });
        registerMenu('杉果增强：设置', function () { ui.open('settings'); });
    }

    // 自测/预览句柄：纯函数 + ui 调试入口
    try {
        window.__sonkwoEnhancer = Object.assign({}, PURE_API, {
            ui: ui,
            scanRadar: scanRadar,
            fetchAllOrders: fetchAllOrders,
            getPlayerInfoCached: getPlayerInfoCached,
            _state: state
        });
    } catch (e) { /* 沙箱无 window */ }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})();
