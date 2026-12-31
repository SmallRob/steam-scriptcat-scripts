// ==UserScript==
// @name         Steam 退款雷达
// @name:en      Steam Refund Radar
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      0.2.1
// @description  账户历史页每条可退购买旁给出倒计时徽章（剩几天/还差几分钟满2小时），顶部汇总「n 款可退 · 共 ¥X · 最近临期」；临界档用"约/很可能"措辞，绝不把估算说成事实。全本地计算，免 API Key。时长来源：steamcommunity 游戏页 SSR 水合数据（playtime_forever，分钟），24h 缓存、单会话最多拉 2 次。SSA：只生成退款向导链接，绝不代提交。
// @description:en  Adds countdown badges to refundable purchases on the account history page (days left / minutes until the 2h cap), with a summary bar. Playtime from the community games page hydration JSON (24h cache, max 2 fetches/session). Local-only, no API key, link-only (no auto refund).
// @author       SmallRob
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9InNyci1iZyIgY3g9IjQyJSIgY3k9IjM0JSIgcj0iODQlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMyYTQ3NWUiLz48c3RvcCBvZmZzZXQ9Ii41NSIgc3RvcC1jb2xvcj0iIzFiMjgzOCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBiMTQyMCIvPjwvcmFkaWFsR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJzcnItc2hlZW4iIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmZmZmYiIHN0b3Atb3BhY2l0eT0iLjE2Ii8+PHN0b3Agb2Zmc2V0PSIuNSIgc3RvcC1jb2xvcj0iI2ZmZmZmZiIgc3RvcC1vcGFjaXR5PSIwIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9InNyci1yaW5nIiB4MT0iNiIgeTE9IjYiIHgyPSI1OCIgeTI9IjU4IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjYTRkMDA3Ii8+PHN0b3Agb2Zmc2V0PSIuNTUiIHN0b3AtY29sb3I9IiM3ZmM2MDAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlOWM0NmEiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0ic3JyLWJlYW0iIHgxPSIzMiIgeTE9IjMyIiB4Mj0iNDYuNCIgeTI9IjEyLjgiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNhNGQwMDciIHN0b3Atb3BhY2l0eT0iLjA0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYTRkMDA3IiBzdG9wLW9wYWNpdHk9Ii41NSIvPjwvbGluZWFyR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJzcnItZ2xvdyIgY3g9IjUwJSIgY3k9IjUwJSIgcj0iNTAlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNhNGQwMDciIHN0b3Atb3BhY2l0eT0iLjQyIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYTRkMDA3IiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0ic3JyLWNvaW4iIGN4PSIzNCUiIGN5PSIyNiUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmM2NkIi8+PHN0b3Agb2Zmc2V0PSIuNDIiIHN0b3AtY29sb3I9IiNlOWM0NmEiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNhNDc5MWYiLz48L3JhZGlhbEdyYWRpZW50PjxmaWx0ZXIgaWQ9InNyci1zb2Z0IiB4PSItNjAlIiB5PSItNjAlIiB3aWR0aD0iMjIwJSIgaGVpZ2h0PSIyMjAlIj48ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSIxLjEiLz48L2ZpbHRlcj48L2RlZnM+PHJlY3QgeD0iMSIgeT0iMSIgd2lkdGg9IjYyIiBoZWlnaHQ9IjYyIiByeD0iMTQiIGZpbGw9InVybCgjc3JyLWJnKSIvPjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSI2MiIgaGVpZ2h0PSI2MiIgcng9IjE0IiBmaWxsPSJ1cmwoI3Nyci1zaGVlbikiLz48cmVjdCB4PSIxLjUiIHk9IjEuNSIgd2lkdGg9IjYxIiBoZWlnaHQ9IjYxIiByeD0iMTMuNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOGRiMmM5IiBzdHJva2Utb3BhY2l0eT0iLjI4Ii8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjYiIGZpbGw9IiMwNzEzMWYiIGZpbGwtb3BhY2l0eT0iLjQyIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjQiIGZpbGw9InVybCgjc3JyLWdsb3cpIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzlmYzNkNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xNyIvPjxjaXJjbGUgY3g9IjMyIiBjeT0iMzIiIHI9IjE2LjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzlmYzNkNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xMiIvPjxnIHN0cm9rZT0iI2NmZTNlZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMzIgNS41djNNMzIgNTUuNXYzTTUuNSAzMmgzTTU1LjUgMzJoMyIgc3Ryb2tlLXdpZHRoPSIxLjYiIHN0cm9rZS1vcGFjaXR5PSIuNDIiLz48cGF0aCBkPSJNMTUuMyAxNS4zbDIgMk00OC43IDQ4LjdsMiAyTTQ4LjcgMTUuM2wtMiAyTTE1LjMgNDguN2wtMiAyIiBzdHJva2Utd2lkdGg9IjEuMiIgc3Ryb2tlLW9wYWNpdHk9Ii4yNCIvPjwvZz48cGF0aCBkPSJNMzIgMzIgTDMyIDggQTI0IDI0IDAgMCAxIDQ2LjQgMTIuOCBaIiBmaWxsPSJ1cmwoI3Nyci1iZWFtKSIvPjxwYXRoIGQ9Ik0zMiAzMiBMNDYuNCAxMi44IiBzdHJva2U9IiNhNGQwMDciIHN0cm9rZS13aWR0aD0iMi4yIiBzdHJva2UtbGluZWNhcD0icm91bmQiIG9wYWNpdHk9Ii43NSIgZmlsdGVyPSJ1cmwoI3Nyci1zb2Z0KSIvPjxwYXRoIGQ9Ik0zMiAzMiBMNDYuNCAxMi44IiBzdHJva2U9IiNkOGZmNzIiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGNpcmNsZSBjeD0iNDMiIGN5PSIyMyIgcj0iMy42IiBmaWxsPSIjYTRkMDA3IiBvcGFjaXR5PSIuMzUiIGZpbHRlcj0idXJsKCNzcnItc29mdCkiLz48Y2lyY2xlIGN4PSI0MyIgY3k9IjIzIiByPSIxLjciIGZpbGw9IiNjNmYwNGEiLz48Y2lyY2xlIGN4PSIyMSIgY3k9IjQyIiByPSIxLjQiIGZpbGw9IiNlOWM0NmEiIG9wYWNpdHk9Ii45Ii8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjciIGZpbGw9Im5vbmUiIHN0cm9rZT0idXJsKCNzcnItcmluZykiIHN0cm9rZS13aWR0aD0iMi4yIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMy41IiByPSIxMCIgZmlsbD0iIzAwMDAwMCIgb3BhY2l0eT0iLjM4IiBmaWx0ZXI9InVybCgjc3JyLXNvZnQpIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMTAuNSIgZmlsbD0idXJsKCNzcnItY29pbikiIHN0cm9rZT0iI2ZmZjRkMCIgc3Ryb2tlLW9wYWNpdHk9Ii44IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNMjcuNCAyNi44IEwzMiAzMyBMMzYuNiAyNi44IE0zMiAzM3Y3IE0yOC4yIDM0LjZoNy42IE0yOC4yIDM3aDcuNiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNGEzNjA4IiBzdHJva2Utd2lkdGg9IjEuOSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PC9zdmc+
// @match        https://store.steampowered.com/account/history*
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      steamcommunity.com
// @run-at       document-idle
// @license      MIT
// @noframes
// ==/UserScript==

(function () {
    'use strict';
    if (typeof window !== 'undefined' && window.top && window.top !== window.self) return;

    // ============================================================
    //  规则单源：Steam 退款条款（官方：https://help.steampowered.com/zh-cn/faqs/view/7815-4FBC-1716-A5EA）
    //  Steam 改规则只改这里；UI 一律标注「以 Steam 官方判定为准」
    // ============================================================

    // ==SRR-PURE-BEGIN==
    const SRR_RULES = Object.freeze({ DAYS: 14, MINUTES: 120 });
    const DAY_MS = 24 * 60 * 60 * 1000;

    /**
     * 多语言日期解析（账户历史页 .wht_date）。
     * 真机样例：中文「2026 年 11 月 18 日」（含空格）/ 英文 Nov 5, 2025 / ISO 2025-11-05。
     * 解析失败返回 null —— 调用方降级为「仅时长维度」，绝不猜年份。
     */
    function srrParseDate(text) {
        const s = String(text == null ? '' : text).trim();
        if (!s) return null;
        let m = /(\d{4})\s*[年\-\/.]\s*(\d{1,2})\s*[月\-\/.]\s*(\d{1,2})/.exec(s);
        if (m) {
            return srrMakeDate(Number(m[1]), Number(m[2]), Number(m[3]));
        }
        // 英文月名（Feb 5, 2026 / 5 Feb 2026 两种语序）
        const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
        m = /([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{4})/.exec(s) || /(\d{1,2})\s+([A-Za-z]{3,}),?\s+(\d{4})/.exec(s);
        if (m) {
            const head = m[1].slice(0, 3).toLowerCase(), tail = m[2].slice(0, 3).toLowerCase();
            const mon = MON[head] != null ? MON[head] : MON[tail];
            if (mon == null) return null;
            const day = /^\d/.test(m[1]) ? Number(m[1]) : Number(m[2]);
            return srrMakeDate(Number(m[3]), mon + 1, day);
        }
        return null;
    }
    /** 构造并回验日期（JS Date 对 13 月 40 日会静默滚位，必须逐成分核对） */
    function srrMakeDate(y, mo, d) {
        if (!isFinite(y) || !isFinite(mo) || !isFinite(d)) return null;
        if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
        const dt = new Date(y, mo - 1, d);
        if (isNaN(dt.getTime()) || dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
        return dt;
    }

    /**
     * 多语言金额解析（.wht_total，真机样例：「₹ 59」「¥ 24.30」「1.234,56€」「USD 1.00」）。
     * 返回 { cents, neg, cur }；cur=货币符号（开头前缀或结尾 €£，未知为空串）。
     * 解析失败返回 null（降级为仅倒计时，不显示假金额）。
     * 「Credit」/「退款」字样 → neg=true（收入方向）。
     */
    function srrParseAmount(text) {
        const s = String(text == null ? '' : text).trim();
        if (!s) return null;
        const neg = /credit|退款/i.test(s);
        let cur = '';
        const mHead = /^([^\d\s.,]{1,4})/.exec(s);
        if (mHead && mHead[1]) cur = mHead[1];
        if (!cur) {
            const mTail = /([€£])\s*$/.exec(s);
            if (mTail) cur = mTail[1];
        }
        const numM = /[\d][\d.,\s']*\d|[\d]/.exec(s);
        if (!numM) return null;
        let num = numM[0].replace(/[\s']/g, '');
        const iComma = num.indexOf(','), iDot = num.indexOf('.');
        if (iComma >= 0 && iDot >= 0) {
            // 两种分隔符并存：位置靠后的是小数点
            num = iComma < iDot ? num.replace(/,/g, '') : num.replace(/\./g, '').replace(',', '.');
        } else if (iComma >= 0) {
            // 只有逗号：末段 3 位=千分位，否则=小数
            num = /,\d{3}$/.test(num) && num.indexOf(',') === num.lastIndexOf(',') && num.replace(/,/g, '').length - num.length === -1
                ? num.replace(/,/g, '') : num.replace(',', '.');
        }
        const val = parseFloat(num);
        if (!isFinite(val) || val <= 0) return null;
        return { cents: Math.round(val * 100), neg: neg, cur: cur };
    }

    /** 分单位金额 → 显示串（去尾零：18700→187、18670→186.7、123456→1234.56） */
    function srrFmtCents(cents) {
        const c = Number(cents);
        if (!isFinite(c) || c <= 0) return '';
        let s = (c / 100).toFixed(2);
        if (/\.00$/.test(s)) s = s.slice(0, -3);
        else if (/0$/.test(s)) s = s.slice(0, -1);
        return s;
    }

    /** 名称归一化（历史页物品名 ↔ 游戏页 rgGames 名匹配用）：小写+压空白+去首尾引号 */
    function srrNormName(s) {
        return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').replace(/^["'\s]+/, '').replace(/["'\s]+$/, '');
    }

    /**
     * 从游戏页（steamcommunity /games?tab=all）HTML 提取「归一化名 → playtime_forever 分钟」。
     * 数据藏在 SSR 水合 JSON 里（多重转义），先剥引号前反斜杠再逐条正则。
     * 提不到的字段（无 playtime 的条目/结构变更）自然跳过 —— unknown ≠ 0。
     */
    function srrExtractPlaytime(html) {
        const flat = String(html == null ? '' : html).replace(/\\{1,4}(["'])/g, '$1');
        const map = Object.create(null);
        const re = /"appid":(\d+),"name":"([^"]{0,200})"[^{}]{0,400}?"playtime_forever":(\d+)/g;
        let m;
        while ((m = re.exec(flat))) {
            const key = srrNormName(m[2]);
            const mins = Number(m[3]);
            if (!key || !isFinite(mins) || mins < 0) continue;
            if (!(key in map)) map[key] = mins;
        }
        return map;
    }

    /** 去掉数字/货币/空白，用于「购买/退款」支付方式后缀的可比性（钱包 支付宝 vs ¥1.5 钱包 ¥13.8 支付宝） */
    function srrStripNums(s) {
        return String(s == null ? '' : s).replace(/[\d.,\s'₹¥$€£]/g, '');
    }

    /**
     * 退款行是否对应这笔购买（后缀匹配启发式）。
     * 精确后缀相等 → 匹配；否则去数字比支付方式，且退款额不得超过购买额。
     * 只做全退判定：部分退款匹配不上时按未退处理（向导链接仍有效，用户以官方页为准）。
     */
    function srrIsRefundOf(purchaseSuffix, refundSuffix, refundCents, purchaseCents) {
        const p = String(purchaseSuffix == null ? '' : purchaseSuffix).trim();
        const r = String(refundSuffix == null ? '' : refundSuffix).trim();
        if (!p || !r) return false;
        if (p === r) return true;
        if (purchaseCents != null && refundCents != null && refundCents > purchaseCents) return false;
        const sp = srrStripNums(p), sr = srrStripNums(r);
        return sp.length > 0 && sp === sr;
    }

    /**
     * 退款状态判定（纯函数，规则见 SRR_RULES）。
     * @param purchaseTs 购买时间戳(ms)；null/非法 → verdict 'unknown'
     * @param playedMinutes 已游玩分钟（null=未知，只按时间维度判定）
     * @param kind 'game'|'dlc'|'other'（other=游戏内购买/钱包等，直接 non-refundable）
     */
    function srrRefundState(purchaseTs, playedMinutes, kind, now) {
        const ts = Number(purchaseTs), nowMs = Number(now);
        if (kind === 'other') return { verdict: 'non-refundable', daysLeft: null, minutesLeft: null };
        if (!isFinite(ts) || ts <= 0 || !isFinite(nowMs) || nowMs < ts) return { verdict: 'unknown', daysLeft: null, minutesLeft: null };
        const ageMs = nowMs - ts;
        const daysLeft = Math.ceil((SRR_RULES.DAYS * DAY_MS - ageMs) / DAY_MS);
        if (ageMs >= SRR_RULES.DAYS * DAY_MS) return { verdict: 'expired', daysLeft: 0, minutesLeft: null };
        // ★ Number(null)=0 陷阱：先判 null 再转数字，时长未知 ≠ 没玩过
        const minutesLeft = (playedMinutes == null || !isFinite(Number(playedMinutes)) || Number(playedMinutes) < 0)
            ? null : SRR_RULES.MINUTES - Number(playedMinutes);
        // 时长已知且超 2 小时 → 已超时（时间未到也不可退）
        if (minutesLeft != null && minutesLeft <= 0) return { verdict: 'played-out', daysLeft, minutesLeft: 0 };
        if (minutesLeft != null && minutesLeft < 15) return { verdict: 'time-risk', daysLeft, minutesLeft };
        // 时长未知：窗口尾段（<1 天）仅凭时间也标临界，提醒尽快核对
        if (minutesLeft == null && ageMs >= (SRR_RULES.DAYS - 1) * DAY_MS) return { verdict: 'time-risk', daysLeft, minutesLeft: null };
        return { verdict: 'refundable', daysLeft, minutesLeft };
    }

    /** 倒计时文案：只陈述事实 + 不确定措辞，绝不承诺「一定能退」 */
    function srrFormatCountdown(state, t) {
        const T = t || ((k, v) => {
            const ZH = {
                days: '剩 {d} 天', hours: '剩 {h}', minutes: '剩 {m} 分钟',
                riskTime: '窗口将关（约 {d} 天内）', riskPlayed: '约 {m} 分钟内可能超时',
                playedOut: '游玩已超 2 小时', expired: '已过 14 天', unknown: '时间未知',
            };
            return (ZH[k] || k).replace('{d}', v && v.d != null ? v.d : '').replace('{h}', v && v.h != null ? v.h : '').replace('{m}', v && v.m != null ? v.m : '');
        });
        switch (state.verdict) {
            case 'refundable': {
                if (state.minutesLeft != null) {
                    const h = Math.floor(state.minutesLeft / 60), m = state.minutesLeft % 60;
                    // {h} 传完整串（「2 小时 0 分」），模板不再重复单位
                    const hm = m === 0 ? h + ' 小时' : h + ' 小时 ' + m + ' 分';
                    return T('hours', { h: hm });
                }
                return T('days', { d: state.daysLeft });
            }
            case 'time-risk':
                return state.minutesLeft != null ? T('riskPlayed', { m: state.minutesLeft }) : T('riskTime', { d: state.daysLeft });
            case 'played-out': return T('playedOut');
            case 'expired': return T('expired');
            default: return T('unknown');
        }
    }

    // ==SRR-PURE-END==

    // ============================================================
    //  运行时（v0.2.0 MVP）
    //  ① 解析 .wallet_history_table 行 → 购买/退款分类 + 已退款配对
    //  ② 游戏页 SSR 水合数据取时长（GM 缓存 24h、单会话 ≤2 次、只缓存窗口内出现的名字）
    //  ③ 行尾倒计时徽章 + 顶部汇总条 + 退款向导 <a>（SSA：只到链接）
    // ============================================================

    const SRR_PT_KEY = 'srr_pt_cache_v1';
    const SRR_PT_TTL = 24 * 60 * 60 * 1000;
    const SRR_FETCH_MAX = 2;
    let srrFetches = 0;
    let srrBusy = false;

    const LANG = ((typeof g_strLanguage !== 'undefined' && g_strLanguage) || document.documentElement.lang || 'zh-cn').toLowerCase();
    const EN = /^en/.test(LANG);
    const TXT = EN ? {
        bar: 'Refund Radar', count: 'refundable', worth: 'worth', nearest: 'Nearest deadline',
        disclaimer: "Steam's official decision prevails", wizard: 'Refund wizard ↗',
        giftNote: 'refunds go to the purchaser',
        fmt: {
            days: '{d} days left', hours: '{h} left', minutes: '{m} min left',
            riskTime: 'closing within ~{d}d', riskPlayed: 'may exceed 2h in ~{m} min',
            playedOut: 'over 2h played', expired: 'past 14 days', unknown: 'time unknown',
        },
    } : {
        bar: '可退雷达', count: '款可退', worth: '共', nearest: '最近临期',
        disclaimer: '以 Steam 官方判定为准', wizard: '退款向导 ↗',
        giftNote: '退款返回支付账户',
        fmt: {
            days: '剩 {d} 天', hours: '剩 {h}', minutes: '剩 {m} 分钟',
            riskTime: '窗口将关（约 {d} 天内）', riskPlayed: '约 {m} 分钟内可能超时',
            playedOut: '游玩已超 2 小时', expired: '已过 14 天', unknown: '时间未知',
        },
    };
    const srrT = (k, v) => (TXT.fmt[k] || k)
        .replace('{d}', v && v.d != null ? v.d : '')
        .replace('{h}', v && v.h != null ? v.h : '')
        .replace('{m}', v && v.m != null ? v.m : '');

    // ---------- GM 时长缓存（小对象单键，只存窗口内出现过的名字，吸取 GM 中毒教训） ----------
    function srrLoadPt() {
        try {
            const v = JSON.parse(GM_getValue(SRR_PT_KEY, '{}'));
            return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
        } catch (e) { return {}; }
    }
    function srrSavePt(cache) {
        const now = Date.now();
        const out = {};
        let n = 0;
        for (const k in cache) {
            const e = cache[k];
            if (e && typeof e === 'object' && (now - (e.t || 0)) < SRR_PT_TTL && n < 3000) { out[k] = e; n++; }
        }
        try { GM_setValue(SRR_PT_KEY, JSON.stringify(out)); } catch (e) { /* 存储满/禁用：静默降级为不缓存 */ }
    }

    // ---------- 游戏页抓取（单会话限 2 次，失败静默降级为仅时间维度） ----------
    function srrFetchPlaytime(names) {
        return new Promise(resolve => {
            if (!names.length || srrFetches >= SRR_FETCH_MAX || typeof GM_xmlhttpRequest !== 'function') return resolve(false);
            srrFetches++;
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://steamcommunity.com/my/games?tab=all',
                timeout: 30000,
                onload: r => {
                    try {
                        const map = srrExtractPlaytime(r.responseText || '');
                        const cache = srrLoadPt();
                        const now = Date.now();
                        let hit = 0;
                        names.forEach(nm => {
                            const key = srrNormName(nm);
                            if (key && map[key] != null) { cache[key] = { m: map[key], t: now }; hit++; }
                        });
                        srrSavePt(cache);
                        resolve(hit > 0);
                    } catch (e) { resolve(false); }
                },
                onerror: () => resolve(false),
                ontimeout: () => resolve(false),
            });
        });
    }

    // ---------- 历史行解析（全量重扫，幂等渲染） ----------
    function srrScanRows() {
        const refunds = [];
        const purchases = [];
        document.querySelectorAll('tr.wallet_table_row').forEach(row => {
            const typeEl = row.querySelector('.wht_type');
            if (!typeEl) return;
            const type = String(typeEl.textContent || '').replace(/\s+/g, ' ').trim();
            if (/^退款/.test(type)) {
                const totalEl = row.querySelector('.wht_total');
                const amt = totalEl ? srrParseAmount(totalEl.textContent) : null;
                const dateEl = row.querySelector('.wht_date');
                const d = dateEl ? srrParseDate(dateEl.textContent) : null;
                refunds.push({ suffix: type.replace(/^退款\s*/, ''), cents: amt ? amt.cents : null, ts: d ? d.getTime() : null });
                return;
            }
            const isGift = /^礼物购买/.test(type);
            if (!isGift && !/^购买/.test(type)) return; // 市场交易/游戏内购买/转换/表头 → 排除
            // 物品名：优先逐条 div，纯文本单元格整体兜底（真机核对：物品常为纯文本无子元素）
            const itemsEl = row.querySelector('.wht_items');
            let items = itemsEl ? Array.from(itemsEl.querySelectorAll(':scope > div'))
                .map(d => String(d.textContent || '').replace(/\s+/g, ' ').trim())
                .filter(Boolean) : [];
            if (!items.length && itemsEl) {
                const t = String(itemsEl.textContent || '').replace(/\s+/g, ' ').trim();
                if (t) items = [t];
            }
            if (!items.length) return;
            // 钱包充值守卫（类型也可能以「购买」开头）
            if (items.some(t => /钱包资金|steam 钱包|wallet funds/i.test(t))) return;
            const dateEl = row.querySelector('.wht_date');
            const d = dateEl ? srrParseDate(dateEl.textContent) : null;
            const totalEl = row.querySelector('.wht_total');
            const amt = totalEl ? srrParseAmount(totalEl.textContent) : null;
            const om = /HelpWithTransaction\?transid=(\d+)/.exec(row.getAttribute('onclick') || '');
            purchases.push({
                row: row,
                suffix: type.replace(/^(礼物)?购买\s*/, ''),
                ts: d ? d.getTime() : null,
                amt: amt && !amt.neg ? amt : null, // 退款方向行不当购买金额用
                items: items,
                wizard: om ? 'https://help.steampowered.com/wizard/HelpWithTransaction?transid=' + om[1] : '',
                gift: isGift,
            });
        });
        return { refunds: refunds, purchases: purchases };
    }

    // ---------- 主流程 ----------
    function srrApply() {
        const now = Date.now();
        const scan = srrScanRows();
        const active = scan.purchases.filter(p => {
            if (p.refunded) return false;
            // 已退款配对：退款行在后 + 后缀匹配（部分退款匹配不上按未退，向导仍有效）
            const isRefunded = scan.refunds.some(r =>
                (!r.ts || !p.ts || r.ts >= p.ts) &&
                srrIsRefundOf(p.suffix, r.suffix, r.cents, p.amt ? p.amt.cents : null));
            p.refunded = isRefunded;
            if (isRefunded) return false;
            if (p.ts == null) return false; // 日期解析失败 → unknown ≠ 0，不出徽章
            return (now - p.ts) <= (SRR_RULES.DAYS + 1) * DAY_MS;
        });
        return { active: active, now: now };
    }

    function srrRun() {
        if (srrBusy) return;
        srrBusy = true;
        console.info('[RefundRadar] run start');
        Promise.resolve()
            .then(() => {
                const first = srrApply();
                if (!first.active.length) return first;
                // 补时长：只对窗口内的名字查缓存，缺的才可能触发抓取
                const cache = srrLoadPt();
                const cnow = Date.now();
                const wanted = [];
                const seen = {};
                first.active.forEach(p => p.items.forEach(nm => {
                    const k = srrNormName(nm);
                    if (!k || seen[k]) return;
                    seen[k] = 1;
                    const c = cache[k];
                    if (!(c && typeof c === 'object' && (cnow - (c.t || 0)) < SRR_PT_TTL)) wanted.push(nm);
                }));
                const goFetch = wanted.length && srrFetches < SRR_FETCH_MAX;
                const when = goFetch ? srrFetchPlaytime(wanted) : Promise.resolve(false);
                return when.then(() => srrApply());
            })
            .then(scanned => { console.info('[RefundRadar] render active=', scanned.active.length); return srrRender(scanned); })
            .catch(e => { console.warn('[RefundRadar] error', e); })
            .then(() => { srrBusy = false; });
    }

    // ---------- 渲染 ----------
    function srrRender(scanned) {
        const cache = srrLoadPt();
        const cnow = Date.now();
        const rows = [];
        scanned.active.forEach(p => {
            // 多物品行取最小已玩分钟（最有多余余量的物品决定该行可退性）
            let mins = null;
            p.items.forEach(nm => {
                const c = cache[srrNormName(nm)];
                if (c && typeof c === 'object' && (cnow - (c.t || 0)) < SRR_PT_TTL && c.m != null) {
                    if (mins == null || c.m < mins) mins = c.m;
                }
            });
            const st = srrRefundState(p.ts, mins, 'game', scanned.now);
            if (st.verdict === 'refundable' || st.verdict === 'time-risk') rows.push({ p: p, st: st });
        });
        srrRenderBadges(rows);
        srrRenderSummary(rows);
    }

    function srrRenderBadges(rows) {
        document.querySelectorAll('tr.wallet_table_row .srr-badge').forEach(e => e.remove());
        rows.forEach(({ p, st }) => {
            const cell = p.row.querySelector('.wht_total');
            if (!cell) return;
            const badge = document.createElement('div');
            badge.className = 'srr-badge srr-' + st.verdict;
            const txt = document.createElement('span');
            txt.className = 'srr-b-txt';
            txt.textContent = srrFormatCountdown(st, srrT);
            badge.appendChild(txt);
            if (p.gift) {
                const g = document.createElement('span');
                g.className = 'srr-b-gift';
                g.textContent = TXT.giftNote;
                badge.appendChild(g);
            }
            if (p.wizard) {
                const a = document.createElement('a');
                a.className = 'srr-b-link';
                a.href = p.wizard;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.textContent = TXT.wizard;
                badge.appendChild(a);
            }
            cell.appendChild(badge);
        });
    }

    function srrRenderSummary(rows) {
        const table = document.querySelector('table.wallet_history_table');
        if (!table) return;
        let bar = document.getElementById('srr_summary');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'srr_summary';
            table.parentNode.insertBefore(bar, table);
        }
        if (!rows.length) { bar.style.display = 'none'; return; }
        bar.style.display = '';
        while (bar.firstChild) bar.removeChild(bar.firstChild);

        // 金额按币种聚合（历史页可能混 ₹/¥ 多币种，绝不错加）
        const byCur = {};
        let nearest = null;
        rows.forEach(({ p, st }) => {
            if (p.amt && p.amt.cents > 0) {
                const c = p.amt.cur || '?';
                byCur[c] = (byCur[c] || 0) + p.amt.cents;
            }
            const rank = st.daysLeft * 1440 + (st.minutesLeft == null ? 2880 : st.minutesLeft);
            if (!nearest || rank < nearest.rank) nearest = { rank: rank, name: p.items[0], st: st };
        });

        const strong = document.createElement('b');
        strong.textContent = TXT.bar;
        bar.appendChild(strong);
        const cnt = document.createElement('span');
        cnt.textContent = ' · ' + rows.length + ' ' + TXT.count + (Object.keys(byCur).length ? ' · ' + TXT.worth + ' ' + Object.keys(byCur).sort().map(c => c + ' ' + srrFmtCents(byCur[c])).join(' · ') : '');
        bar.appendChild(cnt);
        if (nearest) {
            const n = document.createElement('span');
            n.className = 'srr-sum-nearest';
            n.textContent = ' · ' + TXT.nearest + '：' + nearest.name + '（' + srrFormatCountdown(nearest.st, srrT) + '）';
            bar.appendChild(n);
        }
        const d = document.createElement('span');
        d.className = 'srr-sum-disclaimer';
        d.textContent = ' · ' + TXT.disclaimer;
        bar.appendChild(d);
    }

    // ---------- 样式 ----------
    try {
        GM_addStyle(`
#srr_summary {
    margin: 10px 0; padding: 10px 14px; border-radius: 3px;
    background: linear-gradient(90deg, #1b2838 0%, #2a475e 100%);
    color: #c7d5e0; font-size: 13px; line-height: 1.6;
    border-left: 3px solid #a4d007;
}
#srr_summary b { color: #ebebeb; margin-right: 2px; }
#srr_summary .srr-sum-nearest { color: #e9c46a; }
#srr_summary .srr-sum-disclaimer { color: #7c8b99; font-size: 12px; }
.srr-badge { margin-top: 4px; font-size: 12px; line-height: 1.5; white-space: nowrap; }
.srr-badge .srr-b-txt { color: #a4d007; font-weight: 600; }
.srr-badge .srr-b-txt::before { content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #a4d007; margin-right: 5px; vertical-align: 1px; }
.srr-badge.srr-time-risk .srr-b-txt { color: #e9c46a; }
.srr-badge.srr-time-risk .srr-b-txt::before { background: #e9c46a; }
.srr-badge .srr-b-gift { color: #7c8b99; margin-left: 6px; font-size: 11px; }
.srr-badge .srr-b-link { color: #66c0f4; margin-left: 8px; font-size: 12px; }
.srr-badge .srr-b-link:hover { color: #8ed2fc; text-decoration: underline; }
`);
    } catch (e) { /* GM_addStyle 不可用时功能仍可用，仅无样式 */ }

    // ---------- 启动 ----------
    function init() {
        if (!document.querySelector('table.wallet_history_table')) return;
        srrRun();
        // 「加载更多交易」增量：只对真正新增了交易行的变更重扫（自身徽章写入不触发）
        const table = document.querySelector('table.wallet_history_table');
        if (table && table.parentNode && typeof MutationObserver !== 'undefined') {
            let timer = null;
            const mo = new MutationObserver(mutations => {
                const hasNewRow = mutations.some(m => Array.from(m.addedNodes || []).some(n =>
                    n.nodeType === 1 && ((n.matches && n.matches('tr.wallet_table_row')) || (n.querySelector && n.querySelector('tr.wallet_table_row')))));
                if (!hasNewRow) return;
                clearTimeout(timer);
                timer = setTimeout(srrRun, 800);
            });
            mo.observe(table.parentNode, { childList: true, subtree: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // 供测试切片调用（与仓内惯例一致）
    try {
        if (typeof window !== 'undefined') {
            window.__srrPure = {
                srrParseDate: srrParseDate, srrParseAmount: srrParseAmount, srrRefundState: srrRefundState,
                srrFormatCountdown: srrFormatCountdown, srrFmtCents: srrFmtCents, srrNormName: srrNormName,
                srrStripNums: srrStripNums, srrIsRefundOf: srrIsRefundOf, srrExtractPlaytime: srrExtractPlaytime,
                RULES: SRR_RULES,
            };
        }
    } catch (e) { /* 非浏览器环境忽略 */ }
})();
