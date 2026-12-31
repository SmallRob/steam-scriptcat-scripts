// ==UserScript==
// @name         Steam 愿望单导出器
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      2.2.26
// @description  在Steam愿望单页面增加侧边栏浮窗面板（仪表盘/游戏库/分析/趋势），支持封面与列表视图切换、KPI仪表、价格区间、标签分类、年度趋势热力图、CSV/JSON导出，数据缓存与增量加载。v2.3.26: 与游戏库展示脚本兼容，愿望单页面独占侧边栏，增加游戏库菜单入口。
// @description:en Steam Wishlist sidebar panel with dashboard, cover/list views, analytics, trends, heatmap, CSV/JSON export, caching and incremental loading
// @author       SmallRob
// @match        https://store.steampowered.com/wishlist/id/*
// @match        https://store.steampowered.com/wishlist/profiles/*
// @match        https://store.steampowered.com/wishlistnew/id/*
// @match        https://store.steampowered.com/wishlistnew/profiles/*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%238b5cf6'/%3E%3Cstop offset='0.5' stop-color='%233b82f6'/%3E%3Cstop offset='1' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M32 14c-7 0-13 5-13 12 0 4 2 7 5 9v6c0 1 1 2 2 2h12c1 0 2-1 2-2v-6c3-2 5-5 5-9 0-7-6-12-13-12z' fill='%23fff' opacity='.95'/%3E%3Ccircle cx='32' cy='25' r='5' fill='url(%23g)'/%3E%3C/svg%3E
// @grant        GM_addStyle
// @grant        GM_info
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        unsafeWindow
// @connect      store.steampowered.com
// @connect      steamcommunity.com
// @connect      api.steampowered.com
// @run-at       document-idle
// @license      MIT
// @homepageURL  https://github.com/steamplus-kit/steam-scriptcat-scripts/tree/main/steam-wishlist-exporter/wishlist-exporter
// @supportURL   https://github.com/steamplus-kit/steam-scriptcat-scripts/issues
// ==/UserScript==

(function () {
    'use strict';

    const _v = typeof GM_info !== 'undefined' ? GM_info.script.version : 'unknown';
    console.log(`%c[SWE] v${_v} 愿望单侧边栏面板已启动`, 'color:#a78bfa;font-weight:bold;font-size:13px');

    // ============================================================
    //  配置
    // ============================================================
    const CONFIG = {
        API_DELAY: 200,
        APPDETAILS_DELAY: 250,
        DEBOUNCE: 200,
        FETCH_TIMEOUT: 20000,
        BLOB_CLEANUP: 500,
        ANIMATION_DURATION: 300,
        TOAST_DURATION: 3000,
        INIT_DELAY: 1500,
        ITEMS_PER_PAGE: 48,
        MAX_PAGES: 300,
        PAGE_DELAY: 100,
        CACHE_TTL: 7 * 24 * 60 * 60 * 1000,
        CACHE_VERSION: '2.3.26',
        BATCH_SIZE: 25,
        PANEL_WIDTH: 720,
        ITEMS_PER_PAGE_CARD: 16,
        ITEMS_PER_PAGE_LIST: 30,
    };

    const CACHE_KEYS = {
        FP: 'swe_wishlist_v2_fp',
        META: 'swe_wishlist_v2_meta',
        VERSION: 'swe_wishlist_v2_version'
    };
    const DB_NAME = 'swe_wishlist_v2_db';
    const DB_STORE = 'items';

    // ============================================================
    //  货币表
    // ============================================================
    const CURRENCIES = [
        { id: 'HKD', label: '港币', symbol: 'HK$', match: /HK\$\s*[\d,. ]+/, cc: 'HK' },
        { id: 'TWD', label: '新台币', symbol: 'NT$', match: /NT\$\s*[\d,. ]+/, cc: 'TW' },
        { id: 'AUD', label: '澳元', symbol: 'A$', match: /A\$\s*[\d,. ]+/, cc: 'AU' },
        { id: 'CAD', label: '加元', symbol: 'CDN$', match: /CDN\$\s*[\d,. ]+/, cc: 'CA' },
        { id: 'ARS', label: '阿根廷比索', symbol: 'ARS$', match: /ARS\$\s*[\d,. ]+/, cc: 'AR' },
        { id: 'SGD', label: '新加坡元', symbol: 'S$', match: /(?<![A-Z])S\$\s*[\d,. ]+/, cc: 'SG' },
        { id: 'BRL', label: '巴西雷亚尔', symbol: 'R$', match: /R\$\s*[\d,. ]+/, cc: 'BR' },
        { id: 'MXN', label: '墨西哥比索', symbol: 'Mex$', match: /Mex\$\s*[\d,. ]+/, cc: 'MX' },
        { id: 'USD', label: '美元', symbol: '$', match: /(?<![A-Za-z])\$\s*[\d,. ]+|[\d,. ]+\s*USD/i, cc: 'US' },
        { id: 'CNY', label: '人民币', symbol: '¥', match: /¥\s*[\d,. ]+/, cc: 'CN' },
        { id: 'JPY', label: '日元', symbol: '¥', match: /JP¥\s*[\d,. ]+|[\d,. ]+\s*JPY/i, cc: 'JP' },
        { id: 'EUR', label: '欧元', symbol: '€', match: /€\s*[\d,. ]+|[\d,. ]+\s*€/, cc: 'DE' },
        { id: 'GBP', label: '英镑', symbol: '£', match: /£\s*[\d,. ]+/, cc: 'GB' },
        { id: 'KRW', label: '韩元', symbol: '₩', match: /₩\s*[\d,. ]+/, cc: 'KR' },
        { id: 'RUB', label: '俄罗斯卢布', symbol: 'руб.', match: /[\d,. ]+\s*(руб\.?|₽)/, cc: 'RU' },
        { id: 'TRY', label: '土耳其里拉', symbol: 'TL', match: /[\d,. ]+\s*TL/i, cc: 'TR' },
        { id: 'INR', label: '印度卢比', symbol: '₹', match: /₹\s*[\d,. ]+/, cc: 'IN' },
        { id: 'VND', label: '越南盾', symbol: '₫', match: /[\d,. ]+\s*₫/, cc: 'VN' },
        { id: 'IDR', label: '印尼卢比', symbol: 'Rp', match: /Rp\s*[\d,. ]+/i, cc: 'ID' },
        { id: 'PHP', label: '菲律宾比索', symbol: '₱', match: /₱\s*[\d,. ]+|P\s*[\d,. ]+/, cc: 'PH' },
        { id: 'THB', label: '泰铢', symbol: '฿', match: /฿\s*[\d,. ]+/, cc: 'TH' },
        { id: 'MYR', label: '马来西亚林吉特', symbol: 'RM', match: /RM\s*[\d,. ]+/i, cc: 'MY' }
    ];
    const CURRENCY_MAP = new Map(CURRENCIES.map(c => [c.id, c]));
    const getCurrencyById = id => CURRENCY_MAP.get(id) || CURRENCY_MAP.get('CNY');

    const FLAGS = {
        CNY: '<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><polygon fill="#ffde00" points="10.67,4.80 12.28,9.78 17.51,9.78 13.28,12.85 14.90,17.82 10.67,14.75 6.43,17.82 8.05,12.85 3.82,9.78 9.05,9.78"/><polygon fill="#ffde00" points="19.34,6.14 20.42,4.77 19.44,3.32 21.08,3.92 22.15,2.54 22.09,4.29 23.73,4.88 22.06,5.36 22.00,7.11 21.02,5.66"/><polygon fill="#ffde00" points="23.23,9.98 24.78,9.19 24.51,7.46 25.74,8.69 27.29,7.90 26.51,9.45 27.74,10.68 26.02,10.42 25.23,11.97 24.95,10.25"/><polygon fill="#ffde00" points="23.32,16.07 25.06,16.06 25.59,14.40 26.14,16.06 27.88,16.05 26.47,17.08 27.02,18.74 25.60,17.72 24.20,18.75 24.73,17.09"/><polygon fill="#ffde00" points="19.55,19.99 21.14,20.70 22.31,19.41 22.13,21.14 23.72,21.85 22.01,22.21 21.83,23.95 20.96,22.44 19.26,22.80 20.42,21.50"/></svg>',
        USD: '<svg viewBox="0 0 64 48"><path fill="#b22234" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#3c3b6e" d="M0 0h28v20H0z"/></svg>',
        EUR: '<svg viewBox="0 0 64 48"><path fill="#003399" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="12" fill="none" stroke="#ffcc00" stroke-width="4" stroke-dasharray="1 5"/></svg>',
        GBP: '<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M0 0l64 48M64 0L0 48"/><path stroke="#c8102e" stroke-width="5" d="M0 0l64 48M64 0L0 48"/><path stroke="#fff" stroke-width="14" d="M32 0v48M0 24h64"/><path stroke="#c8102e" stroke-width="8" d="M32 0v48M0 24h64"/></svg>',
        JPY: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#bc002d"/></svg>',
        KRW: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path fill="#cd2e3a" d="M32 14a10 10 0 010 20 10 10 0 010-20z"/><path fill="#0047a0" d="M32 34a10 10 0 010-20 10 10 0 010 20z"/></svg>',
        RUB: '<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#0039a6" d="M0 16h64v12H0z"/><path fill="#d52b1e" d="M0 32h64v16H0z"/></svg>',
        TRY: '<svg viewBox="0 0 64 48"><path fill="#e30a17" d="M0 0h64v48H0z"/><circle cx="26" cy="24" r="10" fill="#fff"/><circle cx="30" cy="24" r="8" fill="#e30a17"/><circle cx="40" cy="24" r="4" fill="#fff"/></svg>',
        AUD: '<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l28 20M28 0L0 20"/><path stroke="#c8102e" stroke-width="3" d="M0 0l28 20M28 0L0 20"/><circle cx="48" cy="24" r="4" fill="#fff"/></svg>',
        CAD: '<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0zm48 0h16v48H48z"/><path fill="#fff" d="M16 0h32v48H16z"/><path fill="#ff0000" d="M32 10l4 10h8l-6 5 2 9-8-5-8 5 2-9-6-5h8z"/></svg>',
        HKD: '<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
        TWD: '<svg viewBox="0 0 64 48"><path fill="#fe0000" d="M0 0h64v48H0z"/><path fill="#000095" d="M0 0h28v20H0z"/><circle cx="14" cy="10" r="5" fill="#fff"/></svg>',
        SGD: '<svg viewBox="0 0 64 48"><path fill="#ef3340" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/><circle cx="16" cy="12" r="6" fill="#fff"/><circle cx="18" cy="12" r="5" fill="#ef3340"/></svg>',
        THB: '<svg viewBox="0 0 64 48"><path fill="#a51931" d="M0 0h64v8H0zm0 40h64v8H0z"/><path fill="#fff" d="M0 8h64v8H0zm0 32h64v8H0z"/><path fill="#2d2a4a" d="M0 16h64v16H0z"/></svg>',
        MYR: '<svg viewBox="0 0 64 48"><path fill="#cc0001" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M0 6h64M0 12h64M0 18h64M0 24h64M0 30h64M0 36h64M0 42h64"/><path fill="#010066" d="M0 0h28v24H0z"/><circle cx="12" cy="12" r="6" fill="#fc0"/></svg>',
        PHP: '<svg viewBox="0 0 64 48"><path fill="#0038a8" d="M16 0h48v24H16z"/><path fill="#ce1126" d="M16 24h48v24H16z"/><path fill="#fff" d="M0 0l24 24L0 48z"/></svg>',
        IDR: '<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/></svg>',
        VND: '<svg viewBox="0 0 64 48"><path fill="#da251d" d="M0 0h64v48H0z"/><path fill="#ff0" d="M32 12l4 12h12l-10 7 4 11-10-7-10 7 4-11-10-7h12z"/></svg>',
        INR: '<svg viewBox="0 0 64 48"><path fill="#ff9933" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#138808" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="4" fill="none" stroke="#000080" stroke-width="2"/></svg>',
        ARS: '<svg viewBox="0 0 64 48"><path fill="#74acdf" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><circle cx="32" cy="24" r="4" fill="#f6b40e"/></svg>',
        BRL: '<svg viewBox="0 0 64 48"><path fill="#009b3a" d="M0 0h64v48H0z"/><path fill="#ffdf00" d="M32 8l20 16-20 16L12 24z"/><circle cx="32" cy="24" r="8" fill="#002776"/></svg>',
        MXN: '<svg viewBox="0 0 64 48"><path fill="#006847" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/><circle cx="32" cy="24" r="4" fill="#8c6b2d"/></svg>'
    };
    const curFlagHtml = (id, w = 18, h = 13) => FLAGS[id] ? `<span style="display:inline-block;width:${w}px;height:${h}px;vertical-align:middle;flex-shrink:0"><svg viewBox="0 0 64 48" width="${w}" height="${h}">${FLAGS[id].replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '')}</svg></span>` : '';

    // ============================================================
    //  SVG 图标
    // ============================================================
    const _S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    const ICONS = {
        grid: `<svg ${_S}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
        list: `<svg ${_S}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
        close: `<svg ${_S}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
        settings: `<svg ${_S}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
        refresh: `<svg ${_S}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
        trend: `<svg ${_S}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
        barChart: `<svg ${_S}><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>`,
        clock: `<svg ${_S}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
        heart: `<svg ${_S}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
        dollar: `<svg ${_S}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
        tag: `<svg ${_S}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
        gift: `<svg ${_S}><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>`,
        calendar: `<svg ${_S}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
        download: `<svg ${_S}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
        trash: `<svg ${_S}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
        dashboard: `<svg ${_S}><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>`,
        fire: `<svg ${_S}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
        search: `<svg ${_S}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
        chevronLeft: `<svg ${_S}><polyline points="15 18 9 12 15 6"/></svg>`,
        chevronRight: `<svg ${_S}><polyline points="9 18 15 12 9 6"/></svg>`,
        sparkles: `<svg ${_S}><path d="M12 3l1.5 5L19 9.5l-5.5 1.5L12 16l-1.5-5L5 9.5l5.5-1.5L12 3z"/><path d="M19 13l.75 2.5L22 16l-2.5.75L19 19l-.75-2.5L16 16l2.5-.75L19 13z"/></svg>`,
        gamepad: `<svg ${_S}><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><rect x="2" y="6" width="20" height="12" rx="2"/></svg>`,
        star: `<svg ${_S}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
        trophy: `<svg ${_S}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    };

    // ============================================================
    //  CSS 设计系统
    // ============================================================
    const CSS = `
    /* ====== 设计令牌 ====== */
    :root {
        --swe-bg: rgba(13, 18, 35, 0.98);
        --swe-bg-solid: #0d1223;
        --swe-bg-card: rgba(20, 27, 50, 0.9);
        --swe-bg-hover: rgba(40, 55, 90, 0.6);
        --swe-border: rgba(139, 92, 246, 0.18);
        --swe-border-hover: rgba(139, 92, 246, 0.35);
        --swe-border-focus: rgba(102, 192, 244, 0.6);
        --swe-text: #e2e8f0;
        --swe-text-2: #94a3b8;
        --swe-text-bright: #f8fafc;
        --swe-accent: #8b5cf6;
        --swe-accent-cyan: #06b6d4;
        --swe-accent-blue: #3b82f6;
        --swe-green: #4ade80;
        --swe-red: #f87171;
        --swe-orange: #fb923c;
        --swe-amber: #fbbf24;
        --swe-radius: 12px;
        --swe-radius-sm: 8px;
        --swe-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        --swe-w: ${CONFIG.PANEL_WIDTH}px;
        color-scheme: dark;
    }

    /* ====== FAB 浮动按钮 ====== */
    #swe-fab {
        position: fixed !important;
        top: 50% !important;
        right: 0 !important;
        transform: translateY(-50%) !important;
        width: 24px !important;
        height: 72px !important;
        background: linear-gradient(135deg, #8b5cf6 0%, #3b82f6 50%, #06b6d4 100%) !important;
        border: none !important;
        border-radius: 10px 0 0 10px !important;
        cursor: pointer !important;
        z-index: 1000003 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        color: #fff !important;
        box-shadow: -4px 0 18px rgba(102, 51, 238, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.15) !important;
        transition: right 0.4s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s ease, box-shadow 0.3s ease !important;
        overflow: hidden;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    #swe-fab::after {
        content: "";
        width: 0;
        height: 0;
        border-top: 6px solid transparent;
        border-bottom: 6px solid transparent;
        border-right: 8px solid #fff;
        transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.5));
    }
    #swe-fab:hover {
        width: 30px !important;
        box-shadow: -6px 0 24px rgba(102, 51, 238, 0.55), inset 0 0 0 1px rgba(255, 255, 255, 0.2) !important;
    }
    #swe-fab:hover::after { border-right-width: 9px; }
    #swe-fab:focus-visible { outline: 2px solid #66c0f4; outline-offset: 2px; }
    #swe-fab.swe-open { right: var(--swe-w) !important; }
    #swe-fab.swe-open::after { transform: rotate(180deg); }

    /* v2.3.26: 隐藏游戏库展示脚本的浮动按钮，确保愿望单侧边栏独占 */
    #sgis-fab { display: none !important; }

    /* v2.3.26: 游戏库导航菜单入口样式 */
    .swe-nav-entry {
        font-family: "Motiva Sans", Sans-Serif !important;
        font-size: 14px !important;
        color: #b8b6b4 !important;
        text-decoration: none !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        padding: 0 12px !important;
        height: 100% !important;
        transition: color 0.2s ease !important;
    }
    .swe-nav-entry:hover { color: #fff !important; }
    .swe-nav-entry svg { width: 14px; height: 14px; opacity: 0.7; }
    .swe-nav-entry:hover svg { opacity: 1; }

    /* ====== 侧滑面板 ====== */
    #swe-panel {
        position: fixed !important;
        top: 0 !important;
        right: 0 !important;
        width: var(--swe-w) !important;
        min-width: var(--swe-w) !important;
        max-width: var(--swe-w) !important;
        box-sizing: border-box !important;
        height: 100vh !important;
        background: var(--swe-bg) !important;
        border-left: 1px solid rgba(139, 92, 246, 0.22) !important;
        box-shadow: -16px 0 60px rgba(0, 0, 0, 0.65), inset 1px 0 0 rgba(255, 255, 255, 0.04) !important;
        z-index: 1000002 !important;
        display: flex !important;
        flex-direction: column !important;
        transform: translateX(100%) !important;
        transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1) !important;
        font-family: "Motiva Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        color: var(--swe-text) !important;
        backdrop-filter: blur(20px) saturate(160%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(160%) !important;
        overflow: hidden;
        overscroll-behavior: contain;
    }
    #swe-panel::before {
        content: "";
        position: absolute;
        top: 0; left: 0; right: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 50%, transparent 100%);
        pointer-events: none;
        z-index: 5;
    }
    #swe-panel.swe-open { transform: translateX(0) !important; }
    @media (max-width: 900px) {
        :root { --swe-w: 100vw !important; }
        #swe-fab.swe-open { right: 100vw !important; }
    }

    /* ====== 面板头部 ====== */
    .swe-header {
        background: linear-gradient(135deg, rgba(139, 92, 246, 0.22) 0%, rgba(59, 130, 246, 0.12) 50%, var(--swe-bg-card) 100%);
        padding: 14px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(139, 92, 246, 0.2);
        flex-shrink: 0;
        position: relative;
        overflow: hidden;
    }
    .swe-title {
        font-size: 15px;
        font-weight: 700;
        color: #fff;
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex: 1;
        overflow: hidden;
    }
    .swe-title-text {
        background: linear-gradient(135deg, #fff 0%, #c4b5fd 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .swe-title-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 10px;
        background: rgba(139, 92, 246, 0.2);
        color: #c4b5fd;
        flex-shrink: 0;
        white-space: nowrap;
    }
    .swe-header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .swe-icon-btn {
        width: 30px;
        height: 30px;
        border: 1px solid rgba(139, 92, 246, 0.15);
        border-radius: var(--swe-radius-sm);
        background: rgba(139, 92, 246, 0.08);
        color: var(--swe-text-2);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s, border-color 0.2s, color 0.2s, transform 0.2s, box-shadow 0.2s;
    }
    .swe-icon-btn:hover {
        background: rgba(139, 92, 246, 0.18);
        border-color: rgba(139, 92, 246, 0.3);
        color: #fff;
        transform: translateY(-1px);
        box-shadow: 0 2px 8px rgba(139, 92, 246, 0.25);
    }
    .swe-icon-btn:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 1px; }
    .swe-icon-btn svg { width: 15px; height: 15px; }
    /* 加载/更新按钮：旋转动画 + hover 提示 */
    .swe-icon-btn-spin { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; animation: swe-spin 0.9s linear infinite; transform-origin: 50% 50%; color: #a78bfa; }
    .swe-icon-btn-spin svg { width: 15px; height: 15px; }
    .swe-icon-btn:disabled { cursor: wait; opacity: 0.85; }
    .swe-icon-btn:disabled:hover { transform: none; box-shadow: none; }
    @keyframes swe-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* ====== Tab 导航 ====== */
    .swe-tabs {
        display: flex;
        background: linear-gradient(180deg, rgba(15, 19, 42, 0.7) 0%, rgba(11, 14, 28, 0.85) 100%);
        padding: 5px;
        gap: 4px;
        border-bottom: 1px solid rgba(139, 92, 246, 0.12);
        flex-shrink: 0;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        position: relative;
        z-index: 2;
        overflow-x: auto;
        flex-wrap: nowrap;
    }
    .swe-tabs::-webkit-scrollbar { height: 0; }
    .swe-tab {
        flex: 1;
        border: none;
        background: transparent;
        color: var(--swe-text-2);
        padding: 8px 12px;
        font-size: 12px;
        font-weight: 600;
        border-radius: var(--swe-radius-sm);
        cursor: pointer;
        transition: color 0.2s, background 0.2s, box-shadow 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        white-space: nowrap;
        flex-shrink: 0;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    .swe-tab:hover { color: #c4b5fd; }
    .swe-tab:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 1px; }
    .swe-tab.active {
        color: #fff;
        background: rgba(139, 92, 246, 0.15);
        box-shadow: 0 2px 8px rgba(139, 92, 246, 0.25), inset 0 0 0 1px rgba(139, 92, 246, 0.5);
    }
    .swe-tab svg { width: 14px; height: 14px; flex-shrink: 0; }

    /* ====== 面板主体 ====== */
    .swe-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; min-height: 0; }
    .swe-content { flex: 1; overflow-y: auto; padding: 10px 14px 14px; min-height: 0; scroll-behavior: smooth; }
    .swe-content::-webkit-scrollbar { width: 6px; }
    .swe-content::-webkit-scrollbar-track { background: transparent; }
    .swe-content::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-content::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, 0.35); }

    /* ====== 工具栏 ====== */
    .swe-toolbar {
        display: flex;
        align-items: center;
        padding: 8px 16px;
        background: rgba(15, 19, 42, 0.4);
        border-bottom: 1px solid rgba(139, 92, 246, 0.1);
        gap: 8px;
        flex-shrink: 0;
        flex-wrap: wrap;
    }
    .swe-search-wrap {
        flex: 1;
        min-width: 140px;
        position: relative;
        display: flex;
        align-items: center;
    }
    .swe-search-wrap svg {
        position: absolute;
        left: 10px;
        width: 14px;
        height: 14px;
        color: var(--swe-text-2);
        pointer-events: none;
        z-index: 1;
    }
    .swe-search {
        flex: 1;
        width: 100%;
        padding: 7px 12px 7px 32px;
        background: rgba(15, 19, 42, 0.6);
        border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: var(--swe-radius-sm);
        color: var(--swe-text-bright);
        font-size: 12px;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        font-family: inherit;
    }
    .swe-search:focus { border-color: rgba(139, 92, 246, 0.4); box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1); }
    .swe-search::placeholder { color: var(--swe-text-2); font-size: 12px; }
    .swe-search::-webkit-search-cancel-button { -webkit-appearance: none; }

    /* ====== 按钮 ====== */
    .swe-btn {
        padding: 6px 12px;
        border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: var(--swe-radius-sm);
        background: rgba(139, 92, 246, 0.08);
        color: var(--swe-text);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.2s, border-color 0.2s, color 0.2s, transform 0.2s, box-shadow 0.2s;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
        font-family: inherit;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    .swe-btn:hover { background: rgba(139, 92, 246, 0.18); border-color: rgba(139, 92, 246, 0.3); color: #fff; transform: translateY(-1px); }
    .swe-btn:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 1px; }
    .swe-btn:active { transform: translateY(0); }
    .swe-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
    .swe-btn.active { background: rgba(139, 92, 246, 0.2); border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd; }
    .swe-btn-primary { background: linear-gradient(135deg, #8b5cf6, #3b82f6); border-color: transparent; color: #fff; }
    .swe-btn-primary:hover { background: linear-gradient(135deg, #a78bfa, #60a5fa); color: #fff; }
    .swe-btn-icon { width: 30px; height: 30px; padding: 0; justify-content: center; }
    .swe-btn-icon svg { width: 14px; height: 14px; }
    .swe-btn-sm { padding: 4px 10px; font-size: 11px; }

    /* ====== 筛选按钮组 ====== */
    .swe-filter-group { display: flex; gap: 4px; flex-wrap: wrap; }

    /* ====== KPI 卡片 ====== */
    .swe-kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .swe-kpi-card {
        position: relative;
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: var(--swe-radius-sm);
        padding: 10px 10px 8px;
        overflow: hidden;
        transition: border-color 0.2s, transform 0.2s;
    }
    .swe-kpi-card:hover { border-color: rgba(139, 92, 246, 0.3); transform: translateY(-1px); }
    .swe-kpi-card::before {
        content: '';
        position: absolute;
        top: -10px;
        right: -10px;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        opacity: 0.12;
        filter: blur(6px);
    }
    .swe-kpi-card.kpi-total::before { background: #f43f5e; }
    .swe-kpi-card.kpi-value::before { background: #10b981; }
    .swe-kpi-card.kpi-sale::before { background: #f59e0b; }
    .swe-kpi-card.kpi-free::before { background: #6366f1; }
    .swe-kpi-card.kpi-discount::before { background: #06b6d4; }
    .swe-kpi-card.kpi-year::before { background: #a855f7; }
    .swe-kpi-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 6px;
        margin-bottom: 6px;
    }
    .swe-kpi-icon svg { width: 14px; height: 14px; }
    .swe-kpi-card.kpi-total .swe-kpi-icon { background: rgba(244,63,94,0.15); color: #f43f5e; }
    .swe-kpi-card.kpi-value .swe-kpi-icon { background: rgba(16,185,129,0.15); color: #10b981; }
    .swe-kpi-card.kpi-sale .swe-kpi-icon { background: rgba(245,158,11,0.15); color: #f59e0b; }
    .swe-kpi-card.kpi-free .swe-kpi-icon { background: rgba(99,102,241,0.15); color: #6366f1; }
    .swe-kpi-card.kpi-discount .swe-kpi-icon { background: rgba(6,182,212,0.15); color: #06b6d4; }
    .swe-kpi-card.kpi-year .swe-kpi-icon { background: rgba(168,85,247,0.15); color: #a855f7; }
    .swe-kpi-value { font-size: 18px; font-weight: 800; color: #fff; line-height: 1.2; font-variant-numeric: tabular-nums; }
    .swe-kpi-label { font-size: 11px; color: var(--swe-text-2); margin-top: 2px; }
    .swe-kpi-sub { font-size: 10px; color: var(--swe-text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0.85; }

    /* ====== 概览页（参考 friend-manager 仪表盘）====== */
    .swe-overview-kpis {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 8px;
        position: sticky;
        top: 0;
        z-index: 4;
        background: linear-gradient(180deg, var(--swe-bg) 70%, rgba(13, 18, 35, 0.4) 100%);
        margin: 0 -14px 12px;
        padding: 8px 14px 12px;
        backdrop-filter: blur(10px) saturate(140%);
        -webkit-backdrop-filter: blur(10px) saturate(140%);
        box-shadow: 0 1px 0 rgba(139, 92, 246, 0.06);
    }
    .swe-overview-kpi {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: var(--swe-radius-sm);
        padding: 8px 10px;
        min-width: 0;
        transition: border-color 0.2s, transform 0.2s;
    }
    .swe-overview-kpi:hover { border-color: rgba(139, 92, 246, 0.35); transform: translateY(-1px); }
    .swe-overview-kpi-ico {
        width: 30px;
        height: 30px;
        border-radius: 7px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    .swe-overview-kpi-ico svg { width: 15px; height: 15px; }
    .swe-overview-kpi-body { flex: 1; min-width: 0; }
    .swe-overview-kpi-val {
        font-size: 15px;
        font-weight: 800;
        color: #fff;
        line-height: 1.15;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        letter-spacing: -0.3px;
    }
    .swe-overview-kpi-lbl { font-size: 10px; color: var(--swe-text-2); font-weight: 600; margin-top: 1px; }
    .swe-overview-kpi-sub { font-size: 9.5px; color: var(--swe-text-2); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0.85; }
    .swe-overview-kpi-sub svg { width: 9px; height: 7px; vertical-align: middle; margin-right: 2px; }

    .swe-overview-stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
    }
    @media (max-width: 720px) {
        .swe-overview-kpis { grid-template-columns: repeat(2, 1fr); }
    }

    .swe-overview-card {
        background: linear-gradient(180deg, rgba(20, 27, 50, 0.85) 0%, rgba(15, 19, 42, 0.85) 100%);
        border: 1px solid rgba(139, 92, 246, 0.1);
        border-radius: var(--swe-radius);
        padding: 12px 14px;
        min-width: 0;
        box-shadow: 0 1px 0 rgba(255, 255, 255, 0.02) inset, 0 4px 12px rgba(0, 0, 0, 0.18);
        transition: border-color 0.2s;
    }
    .swe-overview-card:hover { border-color: rgba(139, 92, 246, 0.22); }
    .swe-overview-card-title {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 12.5px;
        font-weight: 700;
        color: #e2e8f0;
        margin-bottom: 12px;
        letter-spacing: 0.2px;
    }
    .swe-overview-card-title svg { width: 14px; height: 14px; color: #a78bfa; flex-shrink: 0; }
    .swe-overview-card-title span:first-of-type { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-overview-card-sub { font-size: 10px; color: var(--swe-text-2); font-weight: 500; margin-left: auto; white-space: nowrap; padding: 2px 7px; background: rgba(139, 92, 246, 0.08); border-radius: 10px; }

    /* 价值构成：环形居中 + 图例底部（垂直布局） */
    .swe-overview-value {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        padding: 4px 0 2px;
    }
    .swe-overview-donut-center-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
    }
    .swe-overview-donut { position: relative; flex-shrink: 0; }
    .swe-overview-donut-center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        pointer-events: none;
        padding: 0 12px;
    }
    .swe-overview-donut-val {
        font-size: 14px;
        font-weight: 800;
        color: #fff;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }
    .swe-overview-donut-lbl { font-size: 9.5px; color: var(--swe-text-2); margin-top: 1px; }
    .swe-overview-legend { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 0; }
    .swe-overview-legend-bottom {
        flex-direction: row;
        justify-content: center;
        gap: 14px;
        flex-wrap: wrap;
        width: 100%;
        padding-top: 4px;
        border-top: 1px solid rgba(139, 92, 246, 0.08);
    }
    .swe-overview-legend-item {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        color: var(--swe-text);
        padding: 3px 4px;
        border-radius: 5px;
        transition: background 0.15s;
    }
    .swe-overview-legend-item:hover { background: rgba(139, 92, 246, 0.06); }
    .swe-overview-legend-dot { width: 9px; height: 9px; border-radius: 2px; flex-shrink: 0; }
    .swe-overview-legend-lbl { color: var(--swe-text-2); }
    .swe-overview-legend-bottom .swe-overview-legend-lbl { color: var(--swe-text); font-weight: 500; }
    .swe-overview-legend-val { color: var(--swe-text-2); font-variant-numeric: tabular-nums; font-size: 10.5px; flex-shrink: 0; }

    /* TOP 折扣排行 */
    .swe-overview-ranks { display: flex; flex-direction: column; gap: 5px; }
    .swe-overview-rank {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        background: rgba(255, 255, 255, 0.025);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 7px;
        text-decoration: none;
        transition: background 0.15s, border-color 0.15s, transform 0.15s;
    }
    .swe-overview-rank:hover { background: rgba(139, 92, 246, 0.08); border-color: rgba(139, 92, 246, 0.25); transform: translateX(2px); }
    .swe-overview-rank-no {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 800;
        color: var(--swe-text-2);
        background: rgba(255, 255, 255, 0.05);
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
    }
    .swe-overview-rank-no.r1 { background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; box-shadow: 0 2px 6px rgba(245, 158, 11, 0.4); }
    .swe-overview-rank-no.r2 { background: linear-gradient(135deg, #cbd5e1, #94a3b8); color: #1e293b; box-shadow: 0 2px 6px rgba(148, 163, 184, 0.35); }
    .swe-overview-rank-no.r3 { background: linear-gradient(135deg, #d97706, #92400e); color: #fff; box-shadow: 0 2px 6px rgba(217, 119, 6, 0.35); }
    .swe-overview-rank-mid { flex: 1; min-width: 0; }
    .swe-overview-rank-name {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 6px;
        font-size: 11.5px;
        font-weight: 600;
        color: #f1f5f9;
        line-height: 1.3;
    }
    .swe-overview-rank-name > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-overview-rank-pct {
        color: #fbbf24;
        font-weight: 800;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
    }
    .swe-overview-rank-bar {
        height: 4px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.07);
        margin-top: 4px;
        overflow: hidden;
    }
    .swe-overview-rank-fill {
        height: 100%;
        border-radius: 2px;
        transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
    }

    /* 概览柱状图（高度提升，不再扁平） */
    .swe-overview-bars { display: flex; flex-direction: column; gap: 7px; }
    .swe-overview-bar-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 2px 0;
    }
    .swe-overview-bar-lbl {
        width: 56px;
        font-size: 11px;
        color: var(--swe-text-2);
        text-align: right;
        flex-shrink: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .swe-overview-bar-track {
        flex: 1;
        height: 22px;
        background: rgba(255, 255, 255, 0.04);
        border-radius: 6px;
        overflow: hidden;
        min-width: 0;
        position: relative;
    }
    .swe-overview-bar-fill {
        height: 100%;
        border-radius: 6px;
        transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        min-width: 2px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
    }
    .swe-overview-bar-val {
        width: 36px;
        font-size: 11px;
        color: var(--swe-text);
        font-variant-numeric: tabular-nums;
        font-weight: 700;
        text-align: right;
        flex-shrink: 0;
    }

    /* ====== 图表区段 ====== */
    .swe-section {
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.1);
        border-radius: var(--swe-radius-sm);
        padding: 10px 12px;
        margin-top: 8px;
    }
    .swe-section:first-child { margin-top: 0; }
    .swe-section-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--swe-text);
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 10px;
    }
    .swe-section-title svg { width: 14px; height: 14px; color: var(--swe-accent); }

    /* ====== 热力图 ====== */
    .swe-heatmap { display: flex; flex-direction: column; gap: 2px; overflow-x: auto; }
    .swe-heatmap-row { display: flex; gap: 2px; align-items: center; }
    .swe-heatmap-label { width: 28px; font-size: 9px; color: var(--swe-text-2); text-align: right; flex-shrink: 0; }
    .swe-heatmap-cell {
        width: 14px;
        height: 14px;
        border-radius: 2px;
        background: rgba(255,255,255,0.04);
        transition: transform 0.15s ease;
        cursor: default;
    }
    .swe-heatmap-cell:hover { transform: scale(1.4); z-index: 2; position: relative; }
    .swe-heatmap-cell[data-level="1"] { background: rgba(139, 92, 246, 0.2); }
    .swe-heatmap-cell[data-level="2"] { background: rgba(139, 92, 246, 0.4); }
    .swe-heatmap-cell[data-level="3"] { background: rgba(139, 92, 246, 0.6); }
    .swe-heatmap-cell[data-level="4"] { background: rgba(139, 92, 246, 0.85); }
    .swe-heatmap-months { display: flex; gap: 2px; padding-left: 30px; margin-bottom: 2px; }
    .swe-heatmap-month { font-size: 9px; color: var(--swe-text-2); width: 14px; text-align: center; }

    /* ====== 时间线 ====== */
    /* ====== 趋势页：让时间线撑满容器底部 ====== */
    .swe-content-trends {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .swe-content-trends > .swe-section { flex-shrink: 0; }
    .swe-content-trends > .swe-section-flex {
        flex: 1 1 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        margin-top: 0;
    }
    .swe-content-trends > .swe-section-flex > .swe-timeline { flex: 1; min-height: 0; }

    .swe-timeline { position: relative; padding-left: 16px; overflow-y: auto; width: 100%; box-sizing: border-box; flex: 1; }

    /* ====== 趋势页：曲线图 ====== */
    .swe-trend-section { display: flex; flex-direction: column; gap: 8px; }
    .swe-trend-header {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; flex-wrap: wrap;
    }
    .swe-trend-header > .swe-section-title { margin-bottom: 0; }
    .swe-trend-toggle {
        display: flex; gap: 2px; background: rgba(255, 255, 255, 0.04);
        border-radius: 8px; padding: 2px; flex-shrink: 0;
    }
    .swe-trend-toggle-btn {
        padding: 4px 12px; font-size: 11px; font-weight: 600; border: none;
        background: transparent; color: var(--swe-text-2); border-radius: 6px;
        cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .swe-trend-toggle-btn:hover { color: var(--swe-text); background: rgba(255, 255, 255, 0.06); }
    .swe-trend-toggle-btn.active {
        background: rgba(56, 189, 248, 0.15); color: #38bdf8;
        box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.3);
    }
    .swe-trend-chart-wrap {
        position: relative; width: 100%;
    }
    .swe-trend-svg {
        width: 100%; height: auto; display: block;
        font-family: inherit;
    }
    .swe-trend-grid { stroke: rgba(148, 163, 184, 0.1); stroke-width: 1; stroke-dasharray: 3 3; }
    .swe-trend-axis-y { fill: var(--swe-text-2); font-size: 10px; text-anchor: end; font-variant-numeric: tabular-nums; }
    .swe-trend-axis-x { fill: var(--swe-text-2); font-size: 10px; font-variant-numeric: tabular-nums; }
    .swe-trend-dot {
        fill: #38bdf8; stroke: var(--swe-bg-solid); stroke-width: 2;
        cursor: pointer; transition: r 0.15s;
    }
    .swe-trend-dot:hover { r: 6; fill: #7dd3fc; }
    .swe-trend-peak-val { fill: #fbbf24; font-size: 11px; font-weight: 800; font-variant-numeric: tabular-nums; }
    .swe-trend-tooltip {
        position: absolute; pointer-events: none; z-index: 10;
        background: rgba(13, 18, 35, 0.95); border: 1px solid rgba(56, 189, 248, 0.3);
        border-radius: 6px; padding: 4px 10px; font-size: 11px; color: #fff;
        white-space: nowrap; opacity: 0; transition: opacity 0.15s;
        transform: translate(-50%, -100%); margin-top: -8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
    }
    .swe-trend-tooltip.visible { opacity: 1; }
    .swe-trend-tooltip-val { color: #38bdf8; font-weight: 700; }

    /* ====== 分析页：统一三段式布局 (标题 + 图表 + 留白) ====== */
    .swe-content-analytics {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }
    .swe-analytics-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        align-items: stretch;
    }
    /* 同 row 卡片：等高对齐，flex 列布局让图表填充剩余空间 */
    .swe-analytics-row > .swe-section {
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 16px 18px 18px;
        gap: 12px;
        margin-top: 0;
        overflow: hidden;
        transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
    }
    .swe-analytics-row > .swe-section:hover {
        border-color: rgba(139, 92, 246, 0.25);
        transform: translateY(-1px);
        box-shadow: 0 4px 16px rgba(139, 92, 246, 0.1);
    }
    .swe-analytics-row > .swe-section > .swe-section-title {
        flex-shrink: 0;
        margin: 0 0 4px;
        font-size: 13px;
        color: #cbd5e1;
    }
    /* 图表主体：flex 1 填充剩余空间，使同行卡片等高对齐 */
    .swe-analytics-row > .swe-section > .swe-az-donut-wrap {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 100%;
    }
    .swe-analytics-row > .swe-section > .swe-az-priority {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-evenly;
        width: 100%;
    }
    .swe-analytics-row > .swe-section > .swe-az-review {
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
    }
    /* 标签云 section：自然高度 */
    .swe-content-analytics > .swe-section-flex {
        display: flex;
        flex-direction: column;
        margin-top: 0;
        padding: 16px 18px 18px;
        gap: 12px;
        min-height: 0;
    }
    .swe-content-analytics > .swe-section-flex > .swe-tag-grid {
        flex: 0 0 auto;
    }
    @media (max-width: 520px) {
        .swe-analytics-row { grid-template-columns: 1fr; }
    }

    /* ====== 分析页图表：统一视觉 (swe-az-* prefix) ====== */

    /* Donut 居中 + 图例底部 */
    .swe-az-donut-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
        width: 100%;
    }
    .swe-az-donut {
        position: relative;
        width: 124px;
        height: 124px;
        flex-shrink: 0;
    }
    .swe-az-donut svg { width: 100%; height: 100%; display: block; }
    .swe-az-donut-center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        pointer-events: none;
    }
    .swe-az-donut-val {
        font-size: 22px;
        font-weight: 800;
        color: #fff;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.5px;
    }
    .swe-az-donut-lbl { font-size: 10.5px; color: var(--swe-text-2); margin-top: 2px; font-weight: 500; }

    .swe-az-legend {
        display: grid;
        gap: 6px 16px;
        width: 100%;
        padding-top: 10px;
        border-top: 1px solid rgba(139, 92, 246, 0.08);
    }
    .swe-az-legend-cols-1 { grid-template-columns: 1fr; }
    .swe-az-legend-cols-2 { grid-template-columns: 1fr 1fr; }
    .swe-az-legend-item {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 11.5px;
        color: var(--swe-text);
        min-width: 0;
    }
    .swe-az-legend-dot {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        flex-shrink: 0;
    }
    .swe-az-legend-lbl {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
    }
    .swe-az-legend-val {
        color: var(--swe-text-2);
        font-variant-numeric: tabular-nums;
        font-size: 10.5px;
        flex-shrink: 0;
        font-weight: 600;
    }

    /* 评分分布：5 列柱状（紧凑） */
    .swe-az-review {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        grid-template-rows: 1fr;
        gap: 6px;
        width: 100%;
        min-height: 0;
    }
    .swe-az-review-cell {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        min-width: 0;
        min-height: 0;
    }
    .swe-az-review-val {
        font-size: 13px;
        font-weight: 800;
        color: #fff;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        flex-shrink: 0;
    }
    .swe-az-review-track {
        width: 100%;
        max-width: 36px;
        flex: 1 1 0;
        min-height: 50px;
        background: rgba(255, 255, 255, 0.04);
        border-radius: 5px 5px 0 0;
        overflow: hidden;
        display: flex;
        align-items: flex-end;
        justify-content: center;
    }
    .swe-az-review-fill {
        width: 100%;
        border-radius: 4px 4px 0 0;
        min-height: 2px;
        transition: height 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
    }
    .swe-az-review-lbl {
        font-size: 10.5px;
        color: var(--swe-text-2);
        font-variant-numeric: tabular-nums;
        font-weight: 500;
        flex-shrink: 0;
    }

    /* 优先级分布：横向柱状 */
    .swe-az-priority {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        justify-content: center;
    }
    .swe-az-priority-row {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    .swe-az-priority-lbl {
        width: 60px;
        font-size: 12px;
        color: var(--swe-text);
        font-weight: 600;
        text-align: right;
        flex-shrink: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .swe-az-priority-track {
        flex: 1;
        height: 16px;
        background: rgba(255, 255, 255, 0.04);
        border-radius: 5px;
        overflow: hidden;
        min-width: 0;
    }
    .swe-az-priority-fill {
        height: 100%;
        border-radius: 5px;
        transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        min-width: 2px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
    }
    .swe-az-priority-val {
        width: 40px;
        text-align: right;
        font-size: 12px;
        color: #fff;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
    }

    /* 标签云：grid 自适应，行高固定（不拉伸撑满） */
    .swe-tag-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        grid-auto-rows: 64px;
        grid-auto-flow: row dense;
        gap: 8px;
        align-content: start;
        padding: 2px;
    }
    .swe-tag-chip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 9px;
        border: 1px solid;
        font-weight: 600;
        line-height: 1.2;
        transition: transform 0.15s, background 0.15s, box-shadow 0.15s;
        min-width: 0;
        overflow: hidden;
    }
    .swe-tag-chip:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .swe-tag-chip-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        word-break: break-all;
        font-weight: 700;
        line-height: 1.2;
    }
    .swe-tag-chip-count {
        font-size: 10px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.12);
        color: inherit;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
    }
    .swe-timeline::before { content: ''; position: absolute; left: 4px; top: 6px; bottom: 6px; width: 2px; background: linear-gradient(180deg, rgba(139,92,246,0.4), rgba(139,92,246,0.05)); border-radius: 1px; }
    .swe-tl-group { margin-bottom: 10px; width: 100%; }
    .swe-tl-group:last-child { margin-bottom: 0; }
    .swe-tl-header { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; position: relative; }
    .swe-tl-dot { width: 8px; height: 8px; border-radius: 50%; background: #8b5cf6; border: 2px solid var(--swe-bg-card); position: absolute; left: -16px; top: 50%; transform: translateY(-50%); box-shadow: 0 0 6px rgba(139,92,246,0.5); z-index: 1; }
    .swe-tl-date { font-size: 12px; font-weight: 700; color: var(--swe-text); font-variant-numeric: tabular-nums; }
    .swe-tl-rel { font-size: 10px; color: #8b5cf6; background: rgba(139,92,246,0.12); padding: 1px 6px; border-radius: 8px; }
    .swe-tl-count { font-size: 10px; color: var(--swe-text-2); margin-left: auto; background: rgba(255,255,255,0.06); padding: 1px 6px; border-radius: 8px; font-variant-numeric: tabular-nums; }
    .swe-tl-items { display: flex; flex-direction: column; gap: 5px; width: 100%; }
    .swe-tl-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; background: rgba(255,255,255,0.03); border: 1px solid transparent; transition: all 0.2s ease; text-decoration: none; width: 100%; box-sizing: border-box; }
    .swe-tl-item:hover { background: rgba(139,92,246,0.08); border-color: rgba(139,92,246,0.2); transform: translateX(2px); }
    .swe-tl-item .swe-list-img { width: 70px; height: 33px; border-radius: 3px; flex-shrink: 0; object-fit: cover; }
    .swe-tl-info { flex: 1; min-width: 0; }
    .swe-tl-name { font-size: 11px; font-weight: 600; color: var(--swe-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-tl-meta { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
    .swe-tl-badge { font-size: 9px; font-weight: 700; padding: 0 4px; border-radius: 3px; }
    .swe-tl-badge.discount { background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-tl-badge.free { background: rgba(99,102,241,0.15); color: #818cf8; }
    .swe-tl-id { font-size: 9px; color: var(--swe-text-2); margin-left: auto; font-variant-numeric: tabular-nums; }

    /* ====== 游戏卡片网格 ====== */
    .swe-card-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    @media (max-width: 520px) { .swe-card-grid { grid-template-columns: repeat(2, 1fr); } }
    .swe-game-card {
        display: block;
        text-decoration: none;
        color: inherit;
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.08);
        border-radius: var(--swe-radius-sm);
        overflow: hidden;
        transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
        cursor: pointer;
    }
    .swe-game-card:hover { border-color: rgba(139, 92, 246, 0.3); transform: translateY(-2px); box-shadow: 0 4px 16px rgba(139, 92, 246, 0.15); }
    .swe-game-card:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 2px; }
    .swe-card-img-wrap { position: relative; width: 100%; aspect-ratio: 2/3; overflow: hidden; background: rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center; }
    .swe-card-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .swe-card-img.swe-img-failed { object-fit: contain; padding: 20%; opacity: 0.55; }
    .swe-card-body { padding: 8px 10px; }
    .swe-card-name { font-size: 12px; font-weight: 600; color: #e0e0e0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .swe-card-id-inline { font-size: 10px; color: var(--swe-text-2); margin-left: 5px; font-weight: 400; flex-shrink: 0; }
    .swe-card-meta { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 4px; }
    .swe-card-badge { display: inline-block; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 3px; }
    .swe-card-badge.discount { background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-card-badge.free { background: rgba(99,102,241,0.15); color: #818cf8; }
    .swe-card-badge.ea { background: rgba(251,146,60,0.15); color: #fb923c; }
    .swe-card-badge.soon { background: rgba(96,165,250,0.15); color: #60a5fa; }
    .swe-card-price { font-size: 12px; font-weight: 700; color: #aee435; font-variant-numeric: tabular-nums; }
    .swe-card-orig { font-size: 10px; color: var(--swe-text-2); text-decoration: line-through; margin-left: 4px; }
    .swe-card-rank {
        display: inline-flex;
        align-items: center;
        font-size: 9px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 3px;
        background: rgba(139, 92, 246, 0.12);
        color: #c4b5fd;
        flex-shrink: 0;
    }
    .swe-card-rank.rank-1 { background: rgba(255,215,0,0.16); color: #ffd700; }
    .swe-card-rank.rank-2 { background: rgba(192,192,192,0.16); color: #c0c0c0; }
    .swe-card-rank.rank-3 { background: rgba(205,127,50,0.2); color: #e09a5f; }
    .swe-card-added { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--swe-text-2); white-space: nowrap; }
    .swe-card-added svg { width: 9px; height: 9px; opacity: 0.7; }

    /* ====== 列表视图 ====== */
    .swe-list-view { display: flex; flex-direction: column; gap: 4px; }
    .swe-list-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        background: rgba(20, 27, 50, 0.5);
        border: 1px solid rgba(139, 92, 246, 0.06);
        border-radius: var(--swe-radius-sm);
        text-decoration: none;
        color: inherit;
        transition: border-color 0.2s, background 0.2s;
        cursor: pointer;
    }
    .swe-list-item:hover { background: rgba(40, 55, 90, 0.5); border-color: rgba(139, 92, 246, 0.2); }
    .swe-list-item:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 2px; }
    .swe-list-img { width: 92px; height: 43px; border-radius: 4px; object-fit: cover; flex-shrink: 0; background: rgba(255,255,255,0.05); }
    .swe-list-img.swe-img-failed { object-fit: contain; padding: 8px 14px; opacity: 0.55; }
    .swe-list-info { flex: 1; min-width: 0; }
    .swe-list-name { font-size: 13px; font-weight: 600; color: #e0e0e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-list-meta { font-size: 11px; color: var(--swe-text-2); display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
    .swe-list-price { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }

    /* ====== 分页 ====== */
    .swe-pagination { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px; flex-shrink: 0; }
    .swe-page-info { font-size: 11px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; }

    /* ====== 空状态 ====== */
    .swe-empty { text-align: center; color: var(--swe-text-2); padding: 40px 20px; font-size: 13px; }

    /* ====== Toast ====== */
    .swe-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(80px);
        padding: 10px 20px;
        border-radius: var(--swe-radius-sm);
        font-size: 13px;
        font-weight: 600;
        z-index: 1000005;
        opacity: 0;
        transition: opacity 0.3s ease, transform 0.3s ease;
        pointer-events: none;
        max-width: 90vw;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .swe-toast--visible { opacity: 1; transform: translateX(-50%) translateY(0); }
    .swe-toast--info { background: rgba(59, 130, 246, 0.9); color: #fff; }
    .swe-toast--success { background: rgba(34, 197, 94, 0.9); color: #fff; }
    .swe-toast--error { background: rgba(239, 68, 68, 0.9); color: #fff; }
    .swe-toast--warning { background: rgba(245, 158, 11, 0.9); color: #fff; }

    /* ====== 进度条 ====== */
    .swe-progress-overlay {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        z-index: 1000004;
        background: var(--swe-bg-solid);
        padding: 10px 16px;
        border-top: 1px solid rgba(139, 92, 246, 0.15);
        display: none;
    }
    .swe-progress-overlay.show { display: block; }
    .swe-progress-text { font-size: 11px; color: var(--swe-text-2); margin-bottom: 4px; }
    .swe-progress-bar { height: 4px; background: rgba(255,255,255,0.06); border-radius: 2px; overflow: hidden; }
    .swe-progress-fill { height: 100%; background: linear-gradient(90deg, #8b5cf6, #3b82f6, #06b6d4); border-radius: 2px; transition: width 0.3s ease; }

    /* 尊重用户系统设置（降低动效） */
    @media (prefers-reduced-motion: reduce) {
        * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
    }

    /* ====== 货币徽章 ====== */
    .swe-currency-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 10px;
        background: rgba(139, 92, 246, 0.1);
        border: 1px solid rgba(139, 92, 246, 0.15);
        font-size: 11px;
        font-weight: 600;
        color: var(--swe-text);
        white-space: nowrap;
    }

    /* ====== 两栏布局 ====== */
    .swe-dual { display: flex; flex-direction: row; gap: 12px; min-height: 0; flex: 1; }
    .swe-dual-side { width: 300px; flex-shrink: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0; min-height: 0; padding-right: 4px; }
    .swe-dual-main { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
    .swe-dual-main .swe-content { flex: 1; overflow-y: auto; min-height: 0; padding: 12px; }
    @media (max-width: 700px) {
        .swe-dual { flex-direction: column; overflow-y: auto; }
        .swe-dual-side { width: 100%; overflow: visible; }
    }

    /* ====== 下拉选择框 ====== */
    .swe-select {
        padding: 6px 10px;
        background: rgba(15, 19, 42, 0.6);
        border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: var(--swe-radius-sm);
        color: var(--swe-text-bright);
        font-size: 12px;
        outline: none;
        cursor: pointer;
        font-family: inherit;
        transition: border-color 0.2s;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 8px center;
        padding-right: 28px;
        appearance: none;
        -webkit-appearance: none;
    }
    .swe-select:focus { border-color: rgba(139, 92, 246, 0.4); }
    .swe-select option { background: var(--swe-bg-solid); color: var(--swe-text); }
    `;

    // ============================================================
    //  国际化
    // ============================================================
    const ZH = {
        total: '总计', games: '游戏', searchPlaceholder: '搜索游戏名称\u2026',
        filter: '筛选', sortBy: '排序', clearFilter: '清除筛选',
        exportCSV: 'CSV', exportJSON: 'JSON',
        exportFailed: '导出失败', exportNoData: '没有数据可导出', exportSuccess: '导出成功',
        closeBtn: '关闭', loadAll: '加载全部', refreshData: '更新数据', loading: '加载中\u2026', loadingDone: '加载完成',
        loadingProgress: '已加载 {loaded} 款',
        dataNote: '数据仅供参考，实际以系统记录为准', noData: '暂无数据',
        clearCache: '清除缓存', clearCacheConfirm: '确定要清除所有缓存并刷新页面吗？',
        cacheRestored: '已恢复 {count} 条缓存数据', cacheExpired: '缓存已过期',
        loadStatusInit: '正在初始化\u2026', loadStatusCache: '正在恢复缓存\u2026',
        loadStatusFetch: '正在加载第{page}页\u2026 ({loaded}/{total})',
        loadStatusDone: '加载完成', loadStatusEnrich: '正在补充详情\u2026 ({done}/{total})',
        priorityAsc: '优先级 \u2191', priorityDesc: '优先级 \u2193',
        nameAsc: '名称 A-Z', nameDesc: '名称 Z-A',
        priceAsc: '价格 \u2191', priceDesc: '价格 \u2193',
        discountDesc: '折扣 \u2193', discountAsc: '折扣 \u2191',
        addedDesc: '添加日期 \u2193', addedAsc: '添加日期 \u2191',
        reviewDesc: '评分 \u2193', reviewAsc: '评分 \u2191',
        priceFrom: '价格\u2265', priceTo: '\u2264',
        discountFrom: '折扣\u2265', discountTo: '\u2264',
        onlyDiscounted: '仅打折', allItems: '全部',
        // Tabs
        tabOverview: '概览', tabWishlist: '愿望单', tabAnalytics: '分析', tabTrends: '趋势',
        cardView: '封面视图', listView: '列表视图',
        // KPI
        kpiTotal: '愿望单总数', kpiValue: '总价值', kpiSale: '打折中', kpiFree: '免费',
        kpiDiscount: '平均折扣', kpiYear: '年份跨度',
        kpiEarliest: '最早', kpiAvgPrice: '均价', kpiMedian: '中位数', kpiMaxDiscount: '最大折扣',
        kpiDiscountedRate: '打折比例', kpiEA: '抢先体验', kpiSoon: '即将推出',
        kpiReleased: '已发售', kpiSaved: '已节省', kpiAvgReview: '平均评价', kpiDiscountRate: '折扣率',
        // Charts
        chartPriceDist: '价格区间分布', chartDiscountDist: '折扣分布', chartPriority: '优先级分布',
        chartTopDiscount: '折扣 TOP 10', chartTags: '热门标签 TOP 15', chartTimeline: '添加时间线',
        chartPlatform: '平台分布', chartType: '类型分布', chartReview: '评分分布',
        chartYearTrend: '年度添加趋势', chartHeatmap: '添加热力图',
        chartValueBreakdown: '价值构成', chartStatusDist: '状态分布', fullPrice: '全价',
        priceFree: '免费', priceLt50: '<50', price50_100: '50-100', price100_200: '100-200',
        price200_500: '200-500', priceGte500: '500+',
        disc0: '0%', disc1_25: '1-25%', disc26_50: '26-50%', disc51_75: '51-75%', disc76plus: '76%+',
        // Stats
        statsTotalValue: '总价值', statsAvgPrice: '平均价格', statsMedianPrice: '中位数',
        statsDiscountedCount: '打折数量', statsFreeCount: '免费数量', statsEA: '抢先体验',
        statsComingSoon: '即将推出', statsAvgDiscount: '平均折扣', statsMaxDiscount: '最大折扣',
        // Types
        typeGame: '游戏', typeDLC: 'DLC', typeSoftware: '软件', typeOther: '其他',
        // CSV
        csvAppId: 'AppID', csvName: '名称', csvPriority: '优先级', csvAddedDate: '添加日期',
        csvFinalPrice: '现价', csvOriginalPrice: '原价', csvDiscount: '折扣(%)',
        csvReviewScore: '评分', csvReviewPercent: '好评率(%)', csvIsEarlyAccess: '抢先体验',
        csvIsFree: '免费', csvIsComingSoon: '即将推出', csvReleaseDate: '发行日期',
        csvStoreUrl: '商店链接', csvType: '类型', csvTags: '标签',
        csvPlatforms: '平台', csvDeckCompat: 'Deck兼容', csvCapsule: '封面URL',
        csvCategoryNames: '愿望单分类',
        prev: '上一页', next: '下一页', page: '第',
        weeksAgo: '周前', months: '月', sun: '日', mon: '一', tue: '二', wed: '三', thu: '四', fri: '五', sat: '六',
        trendModeYear: '年', trendModeQuarter: '季', trendModeMonth: '月',
        chartTrendTitle: '添加趋势',
        quarterLabel: 'Q', monthLabels: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
    };
    const ZH_TW = { ...ZH,
        total: '總計', games: '遊戲', searchPlaceholder: '搜尋遊戲名稱\u2026',
        filter: '篩選', clearFilter: '清除篩選', loading: '載入中\u2026', loadingDone: '載入完成',
        noData: '暫無資料', clearCache: '清除快取', cacheRestored: '已恢復 {count} 條快取資料', cacheExpired: '快取已過期',
        loadStatusCache: '正在恢復快取\u2026', loadStatusFetch: '正在載入第{page}頁\u2026 ({loaded}/{total})',
        loadStatusDone: '載入完成', loadStatusEnrich: '正在補充詳情\u2026 ({done}/{total})',
        tabOverview: '概覽', tabWishlist: '願望單', tabAnalytics: '分析', tabTrends: '趨勢',
        cardView: '封面視圖', listView: '列表視圖',
    };
    const EN = { ...ZH,
        total: 'Total', games: 'games', searchPlaceholder: 'Search game name\u2026',
        filter: 'Filter', clearFilter: 'Clear', loading: 'Loading\u2026', loadingDone: 'Loading Complete',
        loadAll: 'Load All', refreshData: 'Refresh Data', closeBtn: 'Close', exportFailed: 'Export failed', exportNoData: 'No data to export', exportSuccess: 'Export success',
        noData: 'No Data', clearCache: 'Clear Cache', clearCacheConfirm: 'Clear all cache and reload?',
        cacheRestored: 'Restored {count} cached items', cacheExpired: 'Cache expired',
        loadStatusInit: 'Initializing\u2026', loadStatusCache: 'Restoring cache\u2026',
        loadStatusFetch: 'Loading page {page}\u2026 ({loaded}/{total})',
        loadStatusDone: 'Loading complete', loadStatusEnrich: 'Enriching\u2026 ({done}/{total})',
        priorityAsc: 'Priority \u2191', priorityDesc: 'Priority \u2193',
        nameAsc: 'Name A-Z', nameDesc: 'Name Z-A',
        priceAsc: 'Price \u2191', priceDesc: 'Price \u2193',
        discountDesc: 'Discount \u2193', discountAsc: 'Discount \u2191',
        addedDesc: 'Added \u2193', addedAsc: 'Added \u2191',
        reviewDesc: 'Review \u2193', reviewAsc: 'Review \u2191',
        onlyDiscounted: 'Discounted', allItems: 'All',
        tabOverview: 'Overview', tabWishlist: 'Wishlist', tabAnalytics: 'Analytics', tabTrends: 'Trends',
        cardView: 'Cover View', listView: 'List View',
        kpiTotal: 'Wishlist Total', kpiValue: 'Total Value', kpiSale: 'On Sale', kpiFree: 'Free',
        kpiDiscount: 'Avg Discount', kpiYear: 'Year Span',
        kpiEarliest: 'Since', kpiAvgPrice: 'Avg Price', kpiMedian: 'Median', kpiMaxDiscount: 'Max Discount',
        kpiDiscountedRate: 'Discount Rate', kpiEA: 'Early Access', kpiSoon: 'Coming Soon',
        kpiReleased: 'Released', kpiSaved: 'Saved', kpiAvgReview: 'Avg Review', kpiDiscountRate: 'Discount Rate',
        chartPriceDist: 'Price Distribution', chartDiscountDist: 'Discount Distribution',
        chartPriority: 'Priority Distribution', chartTopDiscount: 'TOP 10 Discounts',
        chartTags: 'Top 15 Tags', chartTimeline: 'Added Timeline', chartPlatform: 'Platform Distribution',
        chartType: 'Type Distribution', chartReview: 'Review Distribution',
        chartYearTrend: 'Yearly Trend', chartHeatmap: 'Activity Heatmap',
        chartValueBreakdown: 'Value Breakdown', chartStatusDist: 'Status', fullPrice: 'Full Price',
        priceFree: 'Free', priceLt50: '<50', price50_100: '50-100', price100_200: '100-200',
        price200_500: '200-500', priceGte500: '500+',
        disc0: '0%', disc1_25: '1-25%', disc26_50: '26-50%', disc51_75: '51-75%', disc76plus: '76%+',
        statsTotalValue: 'Total Value', statsAvgPrice: 'Avg Price', statsMedianPrice: 'Median',
        statsDiscountedCount: 'Discounted', statsFreeCount: 'Free', statsEA: 'Early Access',
        statsComingSoon: 'Coming Soon', statsAvgDiscount: 'Avg Discount', statsMaxDiscount: 'Max Discount',
        typeGame: 'Game', typeDLC: 'DLC', typeSoftware: 'Software', typeOther: 'Other',
        prev: 'Prev', next: 'Next', page: 'Page',
        weeksAgo: 'w ago', months: 'mo',
        trendModeYear: 'Year', trendModeQuarter: 'Quarter', trendModeMonth: 'Month',
        chartTrendTitle: 'Addition Trend',
        monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    };
    const I18N = { 'zh-CN': ZH, 'zh-TW': ZH_TW, 'zh-HK': ZH_TW, 'zh-MO': ZH_TW, 'en': EN };

    // ============================================================
    //  全局状态
    // ============================================================
    let locale = 'zh-CN';
    let steamId = '';
    let isInitialized = false;
    let stopLoading = false;
    let activeTab = 'overview';
    let panelOpen = false;
    let trendMode = 'year'; // 'year' | 'quarter' | 'month'

    const state = {
        items: [],
        filtered: [],
        loading: false,
        allLoaded: false,
        ssrLoaded: false,
        search: '',
        sortBy: 'priority-asc',
        viewMode: 'card',
        page: 1,
        gameFilter: 'all',
        currency: null,
        currencySource: null,
    };
    const ui = {};
    const disposers = [];

    // ============================================================
    //  工具函数
    // ============================================================
    function detectLang() {
        const l = (document.documentElement.lang || '').toLowerCase();
        if (I18N[l]) return l;
        if (l.startsWith('zh') && (l.includes('tw') || l.includes('hant'))) return 'zh-TW';
        return l.startsWith('zh') ? 'zh-CN' : 'en';
    }
    function t(k, vars = {}) {
        let s = I18N[locale]?.[k] ?? ZH[k] ?? k;
        if (vars && typeof s === 'string') {
            for (const [vk, vv] of Object.entries(vars)) s = s.replace(new RegExp(`\\{${vk}\\}`, 'g'), String(vv));
        }
        return s;
    }
    const STEAM_LANG_MAP = { 'zh-CN': 'schinese', 'zh-TW': 'tchinese', 'zh-HK': 'tchinese', 'zh-MO': 'tchinese', 'en': 'english' };
    function resolveYen(text) { return /\.\d+/.test(String(text)) ? 'CNY' : 'JPY'; }
    function matchCurrency(text) {
        if (!text) return null;
        const norm = String(text).trim();
        if (/¥/.test(norm) && !/JP¥|JPY/i.test(norm)) return getCurrencyById(resolveYen(norm));
        for (const c of CURRENCIES) {
            if (c.id === 'CNY' || c.id === 'JPY') continue;
            if (c.match.test(norm)) return c;
        }
        return null;
    }
    const WALLET_CURRENCY_MAP = {
        1: 'USD', 2: 'GBP', 3: 'EUR', 5: 'RUB', 7: 'BRL', 8: 'JPY',
        10: 'IDR', 11: 'MYR', 12: 'PHP', 13: 'SGD', 14: 'THB', 15: 'VND',
        16: 'KRW', 17: 'TRY', 19: 'MXN', 20: 'CAD', 21: 'AUD', 23: 'CNY',
        24: 'INR', 29: 'HKD', 30: 'TWD', 34: 'ARS'
    };
    function detectSteamRegionCurrency() {
        try {
            const uw = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            const wc = Number(uw.g_rgWalletInfo?.wallet_currency);
            if (wc && WALLET_CURRENCY_MAP[wc]) return { cur: getCurrencyById(WALLET_CURRENCY_MAP[wc]), source: 'wallet' };
            const balText = document.querySelector('#header_wallet_balance')?.textContent?.trim();
            if (balText) { const cur = matchCurrency(balText); if (cur) return { cur, source: 'wallet' }; }
            const cc = String(uw.g_strCountryCode || '').toUpperCase();
            if (cc) { const cur = CURRENCIES.find(c => c.cc === cc); if (cur) return { cur, source: 'country' }; }
        } catch (e) { console.warn('[SWE] region currency detect failed:', e); }
        return null;
    }
    function detectUserCurrency(priceTexts = []) {
        const region = detectSteamRegionCurrency();
        if (region) return region;
        for (const text of priceTexts) { const cur = matchCurrency(text); if (cur) return { cur, source: 'prices' }; }
        try {
            const localData = tryExtractLocalData();
            if (localData?.storeItemCache) {
                for (const sd of localData.storeItemCache.values()) {
                    const bpo = sd?.default_info?.best_purchase_option;
                    const txt = bpo?.formatted_final_price || bpo?.formatted_original_price || '';
                    const cur = matchCurrency(txt);
                    if (cur) return { cur, source: 'ssr' };
                }
            }
        } catch (e) { console.warn('[SWE] currency detect SSR failed:', e); }
        const urlCc = new URLSearchParams(window.location.search).get('cc')?.toUpperCase();
        if (urlCc) { const cur = CURRENCIES.find(c => c.cc === urlCc); if (cur) return { cur, source: 'url' }; }
        const lang = (document.documentElement.lang || '').toLowerCase();
        const LANG_TO_CUR = {
            'zh-cn': 'CNY', 'zh-tw': 'TWD', 'zh-hk': 'HKD', 'zh-mo': 'HKD',
            'ja': 'JPY', 'ko': 'KRW', 'ru': 'RUB', 'tr': 'TRY',
            'en-us': 'USD', 'en-gb': 'GBP', 'en-au': 'AUD', 'en-ca': 'CAD',
            'de': 'EUR', 'fr': 'EUR', 'it': 'EUR', 'es': 'EUR', 'pt-br': 'BRL', 'es-mx': 'MXN', 'es-ar': 'ARS',
            'th': 'THB', 'ms': 'MYR', 'fil': 'PHP', 'id': 'IDR', 'vi': 'VND', 'hi': 'INR'
        };
        if (LANG_TO_CUR[lang]) return { cur: getCurrencyById(LANG_TO_CUR[lang]), source: 'lang' };
        if (lang.startsWith('zh')) return { cur: getCurrencyById('CNY'), source: 'lang' };
        if (lang.startsWith('en')) return { cur: getCurrencyById('USD'), source: 'lang' };
        return { cur: getCurrencyById('CNY'), source: 'default' };
    }
    function updateCurrencyFromItems(items) {
        if (!items || items.length === 0 || !state.currency) return;
        if (state.currencySource !== 'lang' && state.currencySource !== 'default') return;
        for (const item of items) {
            const text = item.formattedPrice || item.formattedOrigPrice || '';
            if (!text) continue;
            const cur = matchCurrency(text);
            if (cur && cur.id !== state.currency.id) {
                state.currency = cur; state.currencySource = 'prices';
                console.log('[SWE] currency updated from API:', cur.id);
                break;
            }
        }
    }
    const escHtml = (() => { const d = document.createElement('div'); return s => { d.textContent = s; return d.innerHTML; }; })();
    function h(tag, attrs = {}, ...children) {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (k === 'text') el.textContent = v;
            else if (k === 'html') el.innerHTML = v;
            else if (k === 'class') el.className = v;
            else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
            else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
            else el.setAttribute(k, v);
        }
        const appendChild = child => {
            if (Array.isArray(child)) child.forEach(appendChild);
            else if (typeof child === 'string') el.appendChild(document.createTextNode(child));
            else if (child instanceof Node) el.appendChild(child);
        };
        children.forEach(appendChild);
        return el;
    }
    function toast(msg, type = 'info', ms = CONFIG.TOAST_DURATION) {
        const el = h('div', { class: `swe-toast swe-toast--${type}`, text: msg, role: 'status', 'aria-live': 'polite' });
        document.documentElement.appendChild(el);
        requestAnimationFrame(() => el.classList.add('swe-toast--visible'));
        setTimeout(() => { el.classList.remove('swe-toast--visible'); setTimeout(() => el.remove(), CONFIG.ANIMATION_DURATION); }, ms);
    }
    function showConfirm(msg) {
        return new Promise(resolve => {
            const modal = h('div', { class: 'swe-loading-overlay', style: { position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.6)', zIndex: '99999', display: 'flex', alignItems: 'center', justifyContent: 'center' } });
            modal.innerHTML = `<div style="background:var(--swe-bg-solid);border:1px solid rgba(139,92,246,0.3);border-radius:var(--swe-radius);padding:24px 28px;width:90%;max-width:360px;text-align:center;box-shadow:var(--swe-shadow)">
                <div style="font-size:14px;color:var(--swe-text-bright);line-height:1.6;margin-bottom:20px">${escHtml(msg)}</div>
                <div style="display:flex;gap:10px;justify-content:center">
                    <button id="swe-confirm-cancel" style="flex:1;padding:8px 0;border-radius:var(--swe-radius-sm);background:rgba(255,255,255,0.06);border:1px solid rgba(139,92,246,0.15);color:var(--swe-text-2);cursor:pointer;font-family:inherit">取消</button>
                    <button id="swe-confirm-ok" style="flex:1;padding:8px 0;border-radius:var(--swe-radius-sm);background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;cursor:pointer;font-family:inherit;font-weight:600">确定</button>
                </div></div>`;
            document.body.appendChild(modal);
            modal.querySelector('#swe-confirm-cancel').addEventListener('click', () => { modal.remove(); resolve(false); });
            modal.querySelector('#swe-confirm-ok').addEventListener('click', () => { modal.remove(); resolve(true); });
            modal.addEventListener('click', e => { if (e.target === modal) { modal.remove(); resolve(false); } });
        });
    }
    function fmtTs() { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}_${String(n.getHours()).padStart(2,'0')}${String(n.getMinutes()).padStart(2,'0')}`; }
    function dlBlob(blob, name) { const url = URL.createObjectURL(blob); const a = h('a', { href: url, download: name, style: { display: 'none' } }); document.documentElement.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, CONFIG.BLOB_CLEANUP); }
    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
    function hashFingerprint(entry) {
        const cids = Array.isArray(entry.category_ids) ? [...entry.category_ids].sort((a,b) => a-b).join(',') : '';
        return `${entry.appid || entry.appId || 0}|${entry.date_added || entry.added || 0}|${entry.priority ?? 0}|${cids}`;
    }
    function getSteamId() { const m = window.location.pathname.match(/\/wishlist(?:new)?\/(?:id|profiles)\/([^/]+)/); return m ? m[1] : ''; }
    function isProfileId(id) { return /^\d{17}$/.test(id); }
    function getWishlistApiBase() {
        const id = getSteamId();
        return isProfileId(id) ? `https://store.steampowered.com/wishlist/profiles/${id}/wishlistdata/` : `https://store.steampowered.com/wishlist/id/${id}/wishlistdata/`;
    }
    function getGameIconUrl(appId) {
        return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/capsule_184x69.jpg`;
    }
    function getCardImgUrl(appId) {
        return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`;
    }

    // ============================================================
    //  网络请求
    // ============================================================
    function gmFetch(url, responseType = 'json') {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET', url, timeout: CONFIG.FETCH_TIMEOUT, responseType,
                onload: resp => { resp.status === 200 ? resolve(resp.response) : reject(new Error(`HTTP ${resp.status}`)); },
                onerror: () => reject(new Error('Network error')),
                ontimeout: () => reject(new Error('Timeout'))
            });
        });
    }
    function gmFetchText(url) { return gmFetch(url, 'text'); }

    // ==================== 游戏中文名获取（参考 steam-friend-manager-1.1.2 fetchGameZhName） ====================
    const SWE_GAME_NAME_KEY = 'swe_game_name_cache';
    const SWE_NAME_CACHE_TTL = 30 * 864e5; // 30天过期
    let _sweGameNameCache = null;
    const _sweGameNamePending = new Map();

    function isZhLocale() { return locale && locale.startsWith('zh'); }

    function sweGameNameCacheLoad() {
        if (_sweGameNameCache !== null) return _sweGameNameCache;
        _sweGameNameCache = {};
        try {
            const raw = GM_getValue(SWE_GAME_NAME_KEY);
            if (raw && typeof raw === 'object') _sweGameNameCache = raw;
        } catch (e) {}
        return _sweGameNameCache;
    }

    function sweGameNameCacheSave() {
        try { GM_setValue(SWE_GAME_NAME_KEY, _sweGameNameCache || {}); } catch (e) {}
    }

    function fetchGameZhName(appid) {
        if (!isZhLocale()) return Promise.resolve('');
        const id = String(appid);
        const cache = sweGameNameCacheLoad();
        const cached = cache[id];
        if (cached && cached.name && Date.now() - (cached.ts || 0) < SWE_NAME_CACHE_TTL) {
            return Promise.resolve(cached.name);
        }
        if (_sweGameNamePending.has(id)) return _sweGameNamePending.get(id);
        const p = gmFetch(`https://store.steampowered.com/api/appdetails?appids=${id}&l=schinese`)
            .then(d => {
                let name = '';
                if (d && d[id] && d[id].success && d[id].data && d[id].data.name) name = d[id].data.name;
                if (name) {
                    cache[id] = { name, ts: Date.now() };
                    sweGameNameCacheSave();
                }
                return name;
            })
            .catch(() => '')
            .finally(() => { _sweGameNamePending.delete(id); });
        _sweGameNamePending.set(id, p);
        return p;
    }

    // 异步加载中文名并更新 DOM 元素
    function loadGameZhName(el, appid, originalName) {
        if (!el || !appid) return;
        fetchGameZhName(appid).then(zhName => {
            if (zhName && zhName !== originalName) {
                el.textContent = zhName;
                el.title = `${zhName} (${originalName})`;
            }
        });
    }

    // ============================================================
    //  SSR 数据提取
    // ============================================================
    function parseSSRQueryData() {
        try {
            const SSR = (typeof unsafeWindow !== 'undefined' ? unsafeWindow.SSR : null) || window.SSR || window.__SSR || null;
            if (SSR?.renderContext?.queryData) {
                let qd = SSR.renderContext.queryData;
                if (typeof qd === 'string') qd = JSON.parse(qd);
                if (qd && typeof qd.queryData === 'string') qd = JSON.parse(qd.queryData);
                if (qd && Array.isArray(qd.queries)) return qd.queries;
            }
            if (SSR?.loaderData && Array.isArray(SSR.loaderData)) {
                for (const raw of SSR.loaderData) {
                    let item = raw;
                    if (typeof item === 'string') item = JSON.parse(item);
                    if (item && typeof item.queryData === 'string') {
                        const qd = JSON.parse(item.queryData);
                        if (qd && Array.isArray(qd.queries)) return qd.queries;
                    }
                }
            }
            const scripts = document.querySelectorAll('script');
            for (const script of scripts) {
                const text = script.textContent || '';
                if (!text.includes('queryData')) continue;
                const qd = extractQueryDataFromScriptText(text);
                if (qd && Array.isArray(qd.queries)) return qd.queries;
            }
            return null;
        } catch (e) { console.error('[SWE] parseSSRQueryData failed:', e); return null; }
    }
    function extractQueryDataFromScriptText(text) {
        try {
            let idx = 0;
            while ((idx = text.indexOf('JSON.parse(', idx)) !== -1) {
                const start = text.indexOf('"', idx + 11);
                if (start === -1) { idx++; continue; }
                let i = start + 1; let inEsc = false;
                while (i < text.length) {
                    const c = text[i];
                    if (inEsc) inEsc = false;
                    else if (c === '\\') inEsc = true;
                    else if (c === '"') break;
                    i++;
                }
                const escaped = text.substring(start + 1, i).replace(/[\n\r]/g, '');
                let decoded = '';
                try { decoded = JSON.parse('"' + escaped + '"'); } catch (_) { idx = i + 1; continue; }
                if (typeof decoded === 'string' && decoded.includes('queryData')) {
                    try {
                        const outerObj = JSON.parse(decoded);
                        if (outerObj && typeof outerObj.queryData === 'string') {
                            const qd = JSON.parse(outerObj.queryData);
                            if (qd && Array.isArray(qd.queries)) return qd;
                        }
                    } catch (_) {}
                }
                idx = i + 1;
            }
        } catch (e) { console.warn('[SWE] extractQueryDataFromScriptText failed:', e); }
        return null;
    }
    function extractFromQueries(queries) {
        const wishlistEntries = [];
        const tagNameMap = {};
        const storeItemCache = new Map();
        let steamIdLocal = null;
        for (const query of queries) {
            if (!query || !query.state || !query.state.data) continue;
            const data = query.state.data;
            const qKey = query.queryKey || [];
            if (qKey[0] === 'WishlistSortedFiltered') {
                const payload = Array.isArray(data) ? { items: data } : data;
                if (payload && Array.isArray(payload.items) && payload.items.length > 0) {
                    wishlistEntries.push(...payload.items);
                    if (payload.steamid) steamIdLocal = payload.steamid;
                }
            }
            if (qKey[0] === 'LocalizedTagNames' && typeof data === 'object' && !Array.isArray(data)) {
                Object.assign(tagNameMap, data);
            }
            if (qKey.length >= 3 && qKey[0] === 'StoreItem') {
                const appIdKey = qKey[1];
                const subKey = qKey[2];
                const appId = parseInt(String(appIdKey).replace(/^app_/, ''), 10);
                if (!appId || isNaN(appId)) continue;
                if (!storeItemCache.has(appId)) storeItemCache.set(appId, { _appId: appId });
                storeItemCache.get(appId)[subKey] = data;
            }
        }
        const seen = new Set();
        const uniqueEntries = [];
        for (const e of wishlistEntries) {
            if (!e || !e.appid || seen.has(e.appid)) continue;
            seen.add(e.appid); uniqueEntries.push(e);
        }
        return { entries: uniqueEntries, tagNameMap, storeItemCache, steamId: steamIdLocal, source: 'SSR' };
    }
    function extractSSRData() {
        const queries = parseSSRQueryData();
        if (!queries) return null;
        const data = extractFromQueries(queries);
        if (data.entries.length === 0) return null;
        console.log(`[SWE] SSR extraction: ${data.entries.length} items, ${data.storeItemCache.size} store details`);
        return data;
    }
    function extractFromReactFiber() {
        try {
            const rootEl = document.querySelector('[data-react-nav-root]') || document.querySelector('#react_root') || document.querySelector('[id*="react"]');
            if (!rootEl) return null;
            const fiberKey = Object.keys(rootEl).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
            if (!fiberKey) return null;
            let fiber = rootEl[fiberKey];
            let queryClient = null;
            const visited = new Set();
            const queue = [fiber];
            let depth = 0;
            while (queue.length > 0 && !queryClient && depth < 1000) {
                const current = queue.shift();
                if (!current || visited.has(current)) continue;
                visited.add(current); depth++;
                if (current.memoizedState?.memoizedState?.queryClient) { queryClient = current.memoizedState.memoizedState.queryClient; break; }
                if (current.memoizedState?.queryClient) { queryClient = current.memoizedState.queryClient; break; }
                if (current.pendingProps?.client?.queryClient) { queryClient = current.pendingProps.client.queryClient; break; }
                if (current.child) queue.push(current.child);
                if (current.sibling) queue.push(current.sibling);
                if (current.return && visited.size < 10) queue.push(current.return);
            }
            if (!queryClient) return null;
            const cache = queryClient.getQueryCache?.();
            if (!cache) return null;
            const queries = cache.getAll?.() || [];
            const data = extractFromQueries(queries);
            if (data.entries.length === 0) return null;
            console.log(`[SWE] Fiber extraction: ${data.entries.length} items`);
            return data;
        } catch (e) { console.error('[SWE] Fiber extraction failed:', e); return null; }
    }
    function tryExtractLocalData() {
        let data = extractSSRData();
        if (data && data.entries.length > 0) return data;
        data = extractFromReactFiber();
        if (data && data.entries.length > 0) return data;
        return null;
    }

    // ============================================================
    //  缓存系统（localStorage + IndexedDB）
    // ============================================================
    let _db = null;
    async function openCacheDB() {
        if (_db) return _db;
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, 1);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => { _db = req.result; resolve(_db); };
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'fp' });
            };
        });
    }
    async function clearCacheDB() {
        try {
            const db = await openCacheDB();
            const tx = db.transaction(DB_STORE, 'readwrite');
            tx.objectStore(DB_STORE).clear();
            await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
        } catch (e) { console.warn('[SWE] clear IndexedDB failed:', e); }
    }
    async function loadCachedItems() {
        try {
            const version = localStorage.getItem(CACHE_KEYS.VERSION);
            if (version !== CONFIG.CACHE_VERSION) return { items: [], fps: new Map(), expired: true };
            const metaRaw = localStorage.getItem(CACHE_KEYS.META);
            const meta = metaRaw ? JSON.parse(metaRaw) : null;
            if (!meta || (Date.now() - (meta.ts || 0) > CONFIG.CACHE_TTL)) return { items: [], fps: new Map(), expired: true };
            const fpList = JSON.parse(localStorage.getItem(CACHE_KEYS.FP) || '[]');
            if (!Array.isArray(fpList) || fpList.length === 0) return { items: [], fps: new Map(), expired: false };
            const db = await openCacheDB();
            const tx = db.transaction(DB_STORE, 'readonly');
            const store = tx.objectStore(DB_STORE);
            const map = await new Promise((resolve, reject) => {
                const req = store.getAll();
                req.onsuccess = () => resolve(new Map((req.result || []).map(r => [r.fp, r.item])));
                req.onerror = () => reject(req.error);
            });
            const items = [];
            for (const fp of fpList) { const item = map.get(fp); if (item) items.push(item); }
            console.log(`[SWE] loaded ${items.length} cached items`);
            return { items, fps: new Map(), expired: false, meta };
        } catch (e) { console.warn('[SWE] load cache failed:', e); return { items: [], fps: new Map(), expired: true }; }
    }
    async function saveCache(items, totalCount) {
        try {
            const fpList = [];
            const rows = [];
            for (const item of items) {
                const fp = item._fp || hashFingerprint({ appid: item.appId, date_added: item.addedTimestamp, priority: item.priority, category_ids: item.categoryIds });
                item._fp = fp;
                fpList.push(fp);
                rows.push({ fp, item });
            }
            const db = await openCacheDB();
            const tx = db.transaction(DB_STORE, 'readwrite');
            const store = tx.objectStore(DB_STORE);
            for (const row of rows) store.put(row);
            await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
            localStorage.setItem(CACHE_KEYS.FP, JSON.stringify(fpList));
            localStorage.setItem(CACHE_KEYS.META, JSON.stringify({ ts: Date.now(), total: totalCount, version: CONFIG.CACHE_VERSION }));
            localStorage.setItem(CACHE_KEYS.VERSION, CONFIG.CACHE_VERSION);
            console.log(`[SWE] saved ${rows.length} items to cache`);
        } catch (e) { console.warn('[SWE] save cache failed:', e); }
    }
    async function clearCacheAndReload() {
        if (!await showConfirm(t('clearCacheConfirm'))) return;
        try {
            localStorage.removeItem(CACHE_KEYS.FP);
            localStorage.removeItem(CACHE_KEYS.META);
            localStorage.removeItem(CACHE_KEYS.VERSION);
            await clearCacheDB();
        } catch (e) { console.warn('[SWE] clear cache failed:', e); }
        window.location.reload();
    }

    // ============================================================
    //  从 StoreItem 缓存构建条目
    // ============================================================
    function buildItemFromStoreCache(entry, storeItemCache, tagNameMap) {
        const appId = entry.appid;
        const priority = entry.priority ?? 0;
        const dateAdded = entry.date_added || 0;
        const categoryIds = Array.isArray(entry.category_ids) ? [...entry.category_ids] : [];
        const storeData = storeItemCache ? storeItemCache.get(appId) : null;
        const defaultInfo = storeData?.default_info || null;
        const reviews = storeData?.include_reviews || null;
        const release = storeData?.include_release || null;
        const topTags = storeData?.top_tags || null;
        const platforms = storeData?.include_platforms || null;
        const assets = storeData?.include_assets || null;

        const name = defaultInfo?.name || ('App ' + appId);
        const type = defaultInfo?.type || 'game';
        let finalPrice = 0, originalPrice = 0, discountPct = 0;
        let formattedPrice = '', formattedOrigPrice = '';
        let onSale = false;

        if (defaultInfo?.best_purchase_option) {
            const bpo = defaultInfo.best_purchase_option;
            finalPrice = (Number(bpo.final_price_in_cents) || 0) / 100;
            originalPrice = (Number(bpo.original_price_in_cents) || 0) / 100;
            if (originalPrice === 0) originalPrice = finalPrice;
            discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
            formattedPrice = bpo.formatted_final_price || '';
            formattedOrigPrice = bpo.formatted_original_price || '';
            onSale = !!bpo.active_discounts?.length || discountPct > 0;
        }
        const isFree = defaultInfo?.best_purchase_option ? (finalPrice === 0 && discountPct === 0) : (defaultInfo?.is_free || false);
        const isEarlyAccess = release?.is_early_access || false;
        const releaseDateTimestamp = release?.steam_release_date || 0;
        let isComingSoon = false;
        let releaseDate = '';
        if (releaseDateTimestamp > 0) {
            const d = new Date(releaseDateTimestamp * 1000);
            releaseDate = d.toISOString().slice(0, 10);
            isComingSoon = d.getTime() > Date.now();
        }
        if (!isComingSoon && release?.is_coming_soon) isComingSoon = true;
        const reviewSummary = reviews?.summary_filtered || reviews?.summary_language_specific || null;
        const reviewScore = reviewSummary?.review_score || '';
        const reviewPercent = reviewSummary?.percent_positive || 0;
        const reviewCount = reviewSummary?.review_count || reviewSummary?.total_reviews || 0;
        const tags = [];
        if (topTags && Array.isArray(topTags)) {
            for (const tag of topTags) {
                if (tag && tag.tagid) tags.push({ tagid: tag.tagid, name: tagNameMap[tag.tagid] || tag.name || ('Tag ' + tag.tagid), weight: tag.weight || 0 });
            }
        }
        const plat = { windows: !!platforms?.windows, mac: !!platforms?.mac, linux: !!(platforms?.linux || platforms?.steamos_linux) };
        const deckCompat = storeData?.deck_compatibility?.category || '';
        const capsule = defaultInfo?.main_capsule || defaultInfo?.header || assets?.main_capsule || '';

        return {
            appId, name, priority, addedTimestamp: dateAdded,
            addedDate: dateAdded > 0 ? new Date(dateAdded * 1000).toISOString().slice(0, 10) : '',
            finalPrice: Math.round(finalPrice * 100) / 100,
            originalPrice: Math.round(originalPrice * 100) / 100,
            discountPct, formattedPrice, formattedOrigPrice, onSale,
            reviewScore, reviewPercent, reviewCount,
            isFree, isEarlyAccess, isComingSoon, releaseDate, type, tags, platforms: plat,
            deckCompat, capsule, categoryIds, categoryNames: [],
            storeUrl: `https://store.steampowered.com/app/${appId}/`,
            _fp: hashFingerprint(entry), _storeSubs: storeData || null
        };
    }
    function createPlaceholderItem(entry) {
        const appId = entry.appid;
        const priority = entry.priority ?? 0;
        const dateAdded = entry.date_added || 0;
        const categoryIds = Array.isArray(entry.category_ids) ? [...entry.category_ids] : [];
        return {
            appId, name: 'App ' + appId, priority, addedTimestamp: dateAdded,
            addedDate: dateAdded > 0 ? new Date(dateAdded * 1000).toISOString().slice(0, 10) : '',
            finalPrice: 0, originalPrice: 0, discountPct: 0,
            formattedPrice: '', formattedOrigPrice: '', onSale: false,
            reviewScore: '', reviewPercent: 0, reviewCount: 0,
            isFree: false, isEarlyAccess: false, isComingSoon: false,
            releaseDate: '', type: 'game', tags: [],
            platforms: { windows: false, mac: false, linux: false },
            deckCompat: '', capsule: '', categoryIds, categoryNames: [],
            storeUrl: `https://store.steampowered.com/app/${appId}/`,
            _fp: hashFingerprint(entry), _storeSubs: null
        };
    }

    // ============================================================
    //  进度条
    // ============================================================
    function updateProgress(percent, statusText) {
        const overlay = document.getElementById('swe-progress-overlay');
        if (overlay) overlay.classList.add('show');
        const fill = document.querySelector('#swe-progress-overlay .swe-progress-fill');
        if (fill) fill.style.width = Math.min(100, Math.max(0, percent)) + '%';
        const text = document.querySelector('#swe-progress-overlay .swe-progress-text');
        if (text && statusText != null) text.textContent = statusText;
    }
    function hideProgress() {
        const overlay = document.getElementById('swe-progress-overlay');
        if (overlay) overlay.classList.remove('show');
    }

    // ============================================================
    //  主加载函数
    // ============================================================
    async function loadAllWishlist() {
        if (state.loading) return;
        state.loading = true;
        stopLoading = false;
        updateLoadBtn();

        try {
            const localData = tryExtractLocalData();
            let entries = localData ? localData.entries : [];
            let tagNameMap = localData ? localData.tagNameMap : {};
            let storeItemCache = localData ? localData.storeItemCache : new Map();

            if (entries.length === 0) {
                updateProgress(0, t('loadStatusFetch').replace('{page}', '0').replace('{loaded}', '0').replace('{total}', '0'));
                entries = await fetchWishlistEntries();
            }
            if (entries.length === 0) {
                toast(t('exportNoData'), 'error');
                state.loading = false;
                updateLoadBtn();
                hideProgress();
                return;
            }

            updateProgress(5, t('loadStatusCache'));
            const cached = await loadCachedItems();
            let allItems = [];
            const newOrChangedEntries = [];
            const cachedMap = new Map();
            for (const item of cached.items) cachedMap.set(item.appId, item);

            for (const entry of entries) {
                const fp = hashFingerprint(entry);
                const cachedItem = cachedMap.get(entry.appid);
                if (cachedItem && cachedItem._fp === fp && !cached.expired) {
                    allItems.push(cachedItem);
                } else {
                    newOrChangedEntries.push(entry);
                }
            }

            updateProgress(10, t('loadStatusEnrich').replace('{done}', '0').replace('{total}', newOrChangedEntries.length));
            const built = [];
            for (let i = 0; i < newOrChangedEntries.length; i++) {
                const entry = newOrChangedEntries[i];
                let item = null;
                if (storeItemCache && storeItemCache.has(entry.appid)) {
                    item = buildItemFromStoreCache(entry, storeItemCache, tagNameMap);
                }
                if (!item) {
                    item = createPlaceholderItem(entry);
                    if (entry.name || entry.subs || entry.capsule || entry.best_purchase_option) {
                        applyApiInfoToItem(item, entry, tagNameMap);
                        item._apiEnriched = true;
                    }
                }
                built.push(item);
                if (i % 10 === 0) {
                    updateProgress(10 + (i / Math.max(1, newOrChangedEntries.length)) * 30, t('loadStatusEnrich').replace('{done}', i).replace('{total}', newOrChangedEntries.length));
                    await sleep(0);
                }
            }
            allItems.push(...built);

            const needEnrich = allItems.filter(item => !item._apiEnriched && (!item._storeSubs || item.name.startsWith('App ')));
            if (needEnrich.length > 0) {
                updateProgress(45, t('loadStatusEnrich').replace('{done}', '0').replace('{total}', needEnrich.length));
                await enrichItemsFromAPI(needEnrich, tagNameMap);
            }

            updateCurrencyFromItems(allItems);
            await saveCache(allItems, allItems.length);

            state.items = allItems;
            state.allLoaded = true;
            state.ssrLoaded = !!localData;
            applyFilters();
            updateProgress(100, t('loadStatusDone'));
            toast(t('loadingDone') + ` (${allItems.length} ${t('games')})`, 'success');

        } catch (e) {
            console.error('[SWE] loadAllWishlist failed:', e);
            toast(t('exportFailed') + ': ' + e.message, 'error');
        } finally {
            state.loading = false;
            updateLoadBtn();
            setTimeout(hideProgress, 800);
            renderActiveTab();
        }
    }

    // ============================================================
    //  wishlistdata API 分页获取
    // ============================================================
    async function fetchWishlistEntries() {
        const baseUrl = getWishlistApiBase();
        const entries = [];
        let page = 0;
        let emptyCount = 0;
        while (page < CONFIG.MAX_PAGES && !stopLoading) {
            try {
                const url = `${baseUrl}?p=${page}`;
                const data = await gmFetch(url);
                if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
                    emptyCount++;
                    if (emptyCount >= 2) break;
                } else { emptyCount = 0; }
                const itemsArray = Array.isArray(data) ? data : [];
                const itemsObject = !Array.isArray(data) && typeof data === 'object' ? data : {};
                for (const item of itemsArray) { if (item && item.appid) entries.push(item); }
                for (const [key, info] of Object.entries(itemsObject)) {
                    const appId = parseInt(key, 10);
                    if (appId && info && typeof info === 'object') entries.push({ appid: appId, ...info });
                }
                updateProgress(Math.min(80, (page + 1) * 5), t('loadStatusFetch').replace('{page}', page + 1).replace('{loaded}', entries.length).replace('{total}', entries.length));
                if (itemsArray.length === 0 && Object.keys(itemsObject).length === 0) break;
                page++;
                if (page < CONFIG.MAX_PAGES) await sleep(CONFIG.PAGE_DELAY + CONFIG.API_DELAY);
            } catch (e) {
                console.warn(`[SWE] fetchWishlistEntries page ${page} failed:`, e);
                break;
            }
        }
        return entries;
    }

    // ============================================================
    //  API 批量补充详情
    // ============================================================
    async function enrichItemsFromAPI(items, tagNameMap) {
        if (items.length === 0) return;
        const baseUrl = getWishlistApiBase();
        const itemMap = new Map(items.map(i => [i.appId, i]));
        const needSet = new Set(itemMap.keys());
        let page = 0;
        let enrichedCount = 0;
        while (page < CONFIG.MAX_PAGES && needSet.size > 0 && !stopLoading) {
            try {
                const url = `${baseUrl}?p=${page}`;
                const data = await gmFetch(url);
                if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
                    page++;
                    if (page > 2) break;
                    await sleep(CONFIG.API_DELAY);
                    continue;
                }
                const entries = Array.isArray(data)
                    ? data.filter(i => i && i.appid)
                    : Object.entries(data).map(([k, v]) => ({ appid: parseInt(k, 10), ...v })).filter(i => i.appid);
                let found = 0;
                for (const info of entries) {
                    const appId = info.appid;
                    if (!needSet.has(appId)) continue;
                    const item = itemMap.get(appId);
                    if (!item) continue;
                    applyApiInfoToItem(item, info, tagNameMap);
                    needSet.delete(appId);
                    found++;
                    enrichedCount++;
                }
                updateProgress(45 + (enrichedCount / Math.max(1, items.length)) * 25, t('loadStatusEnrich').replace('{done}', enrichedCount).replace('{total}', items.length));
                if (found === 0 && entries.length > 0 && page > 5) break;
                page++;
                await sleep(CONFIG.API_DELAY);
            } catch (e) {
                console.warn('[SWE] enrich wishlistdata failed:', e);
                break;
            }
        }
        const stillNeed = items.filter(i => (!i._storeSubs && i.name.startsWith('App ')) || !i.formattedPrice);
        if (stillNeed.length > 0 && !stopLoading) {
            await enrichFromAppDetails(stillNeed, tagNameMap);
        }
    }
    function applyApiInfoToItem(item, info, tagNameMap) {
        if (!item) return;
        if (info.name && (item.name.startsWith('App ') || isZhLocale())) item.name = info.name;
        item.priority = info.priority ?? item.priority;
        if (info.added) item.addedTimestamp = info.added;
        if (item.addedTimestamp > 0) item.addedDate = new Date(item.addedTimestamp * 1000).toISOString().slice(0, 10);
        const hasPriceInfo = (info.subs && info.subs.length > 0) || !!info.best_purchase_option;
        if (info.subs && info.subs.length > 0) {
            const sub = info.subs[0];
            item.finalPrice = (Number(sub.price) || 0) / 100;
            item.discountPct = Number(sub.discount_pct) || 0;
            if (item.discountPct > 0 && item.discountPct < 100) {
                item.originalPrice = item.finalPrice / (1 - item.discountPct / 100);
            } else {
                item.originalPrice = item.finalPrice;
            }
            item.formattedPrice = sub.formatted_price || (item.finalPrice > 0 ? `${state.currency.symbol}${item.finalPrice.toFixed(2)}` : '');
        }
        if (info.best_purchase_option) {
            const bpo = info.best_purchase_option;
            item.finalPrice = (Number(bpo.final_price_in_cents) || 0) / 100;
            item.originalPrice = (Number(bpo.original_price_in_cents) || 0) / 100;
            if (item.originalPrice === 0) item.originalPrice = item.finalPrice;
            item.discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
            item.formattedPrice = bpo.formatted_final_price || '';
            item.formattedOrigPrice = bpo.formatted_original_price || '';
        }
        if (!Number.isFinite(item.finalPrice) || item.finalPrice < 0) item.finalPrice = 0;
        if (!Number.isFinite(item.originalPrice) || item.originalPrice < 0) item.originalPrice = item.finalPrice;
        if (!Number.isFinite(item.discountPct) || item.discountPct < 0 || item.discountPct > 100) item.discountPct = 0;
        item.isFree = !!info.is_free || (hasPriceInfo && item.finalPrice === 0 && item.discountPct === 0);
        item.isEarlyAccess = info.is_early_access || item.isEarlyAccess || false;
        item.isComingSoon = info.is_coming_soon || item.isComingSoon || false;
        item.type = info.type || item.type || 'game';
        item.reviewScore = info.review_score || item.reviewScore || '';
        item.capsule = info.capsule || info.header || item.capsule || '';
        if (info.tags && Array.isArray(info.tags)) {
            item.tags = info.tags.map(tag => typeof tag === 'string'
                ? { tagid: 0, name: tag, weight: 0 }
                : { tagid: tag.tagid, name: tagNameMap[tag.tagid] || tag.name || ('Tag ' + tag.tagid), weight: tag.weight || 0 });
        }
        item.finalPrice = Math.round(item.finalPrice * 100) / 100;
        item.originalPrice = Math.round(item.originalPrice * 100) / 100;
    }
    async function enrichFromAppDetails(items, tagNameMap) {
        // v2.3.26: Steam appdetails API 不支持逗号分隔的批量 appid 请求
        // 必须单独请求每个 appId，使用 3 个并发 worker + 请求间隔控制
        const cc = state.currency?.cc || 'CN';
        const l = STEAM_LANG_MAP[locale] || 'schinese';
        let done = 0;
        let queueIdx = 0;
        const total = items.length;

        async function worker() {
            while (queueIdx < total && !stopLoading) {
                const idx = queueIdx++;
                const item = items[idx];
                try {
                    const url = `https://store.steampowered.com/api/appdetails?appids=${item.appId}&cc=${cc}&l=${l}`;
                    const data = await gmFetch(url);
                    if (data && data[item.appId] && data[item.appId].success && data[item.appId].data) {
                        applyAppDetailsToItem(item, data[item.appId].data, tagNameMap);
                        done++;
                    }
                } catch (e) {
                    console.warn(`[SWE] appdetails failed for ${item.appId}:`, e);
                }
                updateProgress(70 + (done / Math.max(1, total)) * 20, t('loadStatusEnrich').replace('{done}', done).replace('{total}', total));
                await sleep(CONFIG.APPDETAILS_DELAY);
            }
        }

        // 启动 3 个并发 worker
        const workers = [];
        for (let i = 0; i < 3; i++) workers.push(worker());
        await Promise.all(workers);
    }
    function applyAppDetailsToItem(item, data, tagNameMap) {
        if (!item || !data) return;
        if (data.name && (item.name.startsWith('App ') || isZhLocale())) item.name = data.name;
        item.type = data.type || item.type || 'game';
        item.isFree = data.is_free || item.isFree || false;
        item.isEarlyAccess = data.is_early_access || item.isEarlyAccess || false;
        item.isComingSoon = data.release_date?.coming_soon || item.isComingSoon || false;
        if (data.release_date) item.releaseDate = data.release_date.date || item.releaseDate || '';
        if (data.price_overview) {
            const po = data.price_overview;
            item.finalPrice = (po.final || po.initial || 0) / 100;
            item.originalPrice = (po.initial || po.final || 0) / 100;
            item.discountPct = po.discount_percent || 0;
            item.formattedPrice = po.final_formatted || '';
            item.formattedOrigPrice = po.initial_formatted || '';
        }
        if (data.metacritic?.score) item.reviewScore = data.metacritic.score;
        if (data.categories && Array.isArray(data.categories)) item.categoryNames = data.categories.map(c => c.description);
        if (data.genres && Array.isArray(data.genres) && (!item.tags || item.tags.length === 0)) {
            item.tags = data.genres.map(g => ({ tagid: g.id, name: g.description, weight: 0 }));
        }
        if (data.platforms) {
            item.platforms = { windows: !!data.platforms.windows, mac: !!data.platforms.mac, linux: !!(data.platforms.linux || data.platforms.steamos_linux) };
        }
        if (data.header_image) item.capsule = data.header_image;
        // v2.2.27：同步写入中文名缓存，避免 loadGameZhName 对已补全的游戏重复请求 appdetails
        if (isZhLocale() && data.name) {
            const nc = sweGameNameCacheLoad();
            nc[String(item.appId)] = { name: data.name, ts: Date.now() };
            try { sweGameNameCacheSave(); } catch (e2) {}
        }
    }

    // ============================================================
    //  筛选 & 排序
    // ============================================================
    function getFilteredGames() {
        let data = [...state.items];
        if (state.search) data = data.filter(g => g.name.toLowerCase().includes(state.search));
        if (state.gameFilter === 'discount') data = data.filter(g => g.discountPct > 0);
        else if (state.gameFilter === 'free') data = data.filter(g => g.isFree);
        else if (state.gameFilter === 'ea') data = data.filter(g => g.isEarlyAccess);
        else if (state.gameFilter === 'soon') data = data.filter(g => g.isComingSoon);
        const [sk, sd] = state.sortBy.split('-');
        data.sort((a, b) => {
            let c = 0;
            switch (sk) {
                case 'priority': c = a.priority - b.priority; break;
                case 'name': c = a.name.localeCompare(b.name); break;
                case 'price': c = a.finalPrice - b.finalPrice; break;
                case 'discount': c = a.discountPct - b.discountPct; break;
                case 'added': c = a.addedTimestamp - b.addedTimestamp; break;
                case 'review': c = (a.reviewPercent || 0) - (b.reviewPercent || 0); break;
                default: c = a.priority - b.priority;
            }
            return sd === 'asc' ? c : -c;
        });
        return data;
    }
    function applyFilters() {
        state.filtered = getFilteredGames();
        state.page = 1;
        renderActiveTab();
    }
    function updateLoadBtn() {
        const btn = document.getElementById('swe-load-btn');
        if (!btn) return;
        if (state.loading) {
            btn.disabled = true;
            btn.innerHTML = `<span class="swe-icon-btn-spin">${ICONS.refresh}</span>`;
            btn.title = t('loading');
            btn.setAttribute('aria-label', t('loading'));
        } else {
            btn.disabled = false;
            btn.innerHTML = `${ICONS.refresh}`;
            // 同一按钮：未加载 = 加载全部；已加载 = 更新数据（增量）
            const isRefresh = state.allLoaded || state.items.length > 0;
            const tip = isRefresh ? t('refreshData') : t('loadAll');
            btn.title = tip;
            btn.setAttribute('aria-label', tip);
        }
    }

    // ============================================================
    //  统计计算
    // ============================================================
    let cachedStats = null;

    function computeStats() {
        if (cachedStats) return cachedStats;
        const items = state.items;
        const n = items.length;
        if (n === 0) return { n: 0 };

        const priced = items.filter(i => !i.isFree && i.finalPrice > 0);
        const discounted = items.filter(i => i.discountPct > 0);
        const free = items.filter(i => i.isFree);
        const ea = items.filter(i => i.isEarlyAccess);
        const soon = items.filter(i => i.isComingSoon);

        const totalValue = priced.reduce((s, i) => s + i.finalPrice, 0);
        const totalOrig = priced.reduce((s, i) => s + i.originalPrice, 0);
        const prices = priced.map(i => i.finalPrice).sort((a, b) => a - b);
        const discounts = discounted.map(i => i.discountPct).sort((a, b) => a - b);
        const avgPrice = prices.length ? totalValue / prices.length : 0;
        const medianPrice = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
        const avgDiscount = discounts.length ? discounts.reduce((s, d) => s + d, 0) / discounts.length : 0;
        const maxDiscount = discounts.length ? discounts[discounts.length - 1] : 0;

        const timestamps = items.filter(i => i.addedTimestamp).map(i => i.addedTimestamp);
        let yearSpan = 0, earliest = '';
        if (timestamps.length) {
            const min = Math.min(...timestamps);
            const max = Math.max(...timestamps);
            earliest = new Date(min * 1000).toLocaleDateString();
            yearSpan = Math.round((max - min) / (365.25 * 24 * 3600));
        }

        const tagMap = {};
        items.forEach(item => {
            if (item.tags) item.tags.forEach(tag => {
                const name = tag.name || tag.tagid;
                if (name) tagMap[name] = (tagMap[name] || 0) + 1;
            });
        });
        const topTags = Object.entries(tagMap).sort((a, b) => b[1] - a[1]).slice(0, 15);

        const platforms = { windows: 0, mac: 0, linux: 0 };
        items.forEach(i => { if (i.platforms) { if (i.platforms.windows) platforms.windows++; if (i.platforms.mac) platforms.mac++; if (i.platforms.linux) platforms.linux++; } });

        const types = {};
        items.forEach(i => { const tp = i.type || 'game'; types[tp] = (types[tp] || 0) + 1; });

        const reviews = items.filter(i => i.reviewScore || i.reviewPercent);
        const reviewScores = reviews.map(i => i.reviewPercent || (i.reviewScore ? i.reviewScore : 0)).filter(v => v > 0);
        const avgReview = reviewScores.length ? reviewScores.reduce((s, v) => s + v, 0) / reviewScores.length : 0;

        cachedStats = {
            n, priced: priced.length, discounted: discounted.length, free: free.length, ea: ea.length, soon: soon.length,
            released: n - ea.length - soon.length,
            totalValue, totalOrig, saved: totalOrig - totalValue, avgPrice, medianPrice, avgDiscount, maxDiscount,
            yearSpan, earliest, topTags, platforms, types, avgReview, reviewCount: reviewScores.length,
            discountedRate: n ? discounted.length / n : 0,
            tagMap, timestamps,
        };
        return cachedStats;
    }

    function computePriceDistribution() {
        const cur = state.currency?.id || 'CNY';
        const sym = state.currency?.symbol || '¥';
        const ranges = [
            { key: 'free', label: t('priceFree'), min: 0, max: 0, isFree: true, count: 0, color: '#6366f1' },
            { key: 'lt50', label: t('priceLt50'), min: 0.01, max: 50, count: 0, color: '#06b6d4' },
            { key: '50_100', label: t('price50_100'), min: 50.01, max: 100, count: 0, color: '#3b82f6' },
            { key: '100_200', label: t('price100_200'), min: 100.01, max: 200, count: 0, color: '#8b5cf6' },
            { key: '200_500', label: t('price200_500'), min: 200.01, max: 500, count: 0, color: '#a855f7' },
            { key: 'gte500', label: t('priceGte500'), min: 500.01, max: Infinity, count: 0, color: '#ec4899' },
        ];
        for (const item of state.items) {
            if (item.isFree) { ranges[0].count++; continue; }
            const p = item.finalPrice;
            for (let i = 1; i < ranges.length; i++) {
                if (p >= ranges[i].min && p <= ranges[i].max) { ranges[i].count++; break; }
            }
        }
        return ranges;
    }

    // 概览专用：价值构成（免费 / 折扣中 / 全价）
    function computeValueBreakdown() {
        let free = 0, onSale = 0, fullPrice = 0;
        for (const i of state.items) {
            if (i.isFree) free++;
            else if (i.discountPct > 0) onSale++;
            else fullPrice++;
        }
        return [
            { key: 'free', label: t('kpiFree'), count: free, color: '#6366f1' },
            { key: 'onsale', label: t('kpiSale'), count: onSale, color: '#f59e0b' },
            { key: 'full', label: t('fullPrice'), count: fullPrice, color: '#10b981' },
        ];
    }

    // 概览专用：状态分布（已发售 / EA / 即将推出）
    function computeStatusDist() {
        const s = computeStats();
        return [
            { key: 'released', label: t('kpiReleased'), count: s.released, color: '#10b981' },
            { key: 'ea', label: t('kpiEA'), count: s.ea, color: '#fb923c' },
            { key: 'soon', label: t('kpiSoon'), count: s.soon, color: '#60a5fa' },
        ];
    }

    function computeDiscountDistribution() {
        const ranges = [
            { key: 'd0', label: t('disc0'), min: 0, max: 0, count: 0, color: '#64748b' },
            { key: 'd1_25', label: t('disc1_25'), min: 1, max: 25, count: 0, color: '#06b6d4' },
            { key: 'd26_50', label: t('disc26_50'), min: 26, max: 50, count: 0, color: '#3b82f6' },
            { key: 'd51_75', label: t('disc51_75'), min: 51, max: 75, count: 0, color: '#8b5cf6' },
            { key: 'd76plus', label: t('disc76plus'), min: 76, max: 100, count: 0, color: '#ec4899' },
        ];
        for (const item of state.items) {
            const d = item.discountPct || 0;
            for (const r of ranges) {
                if (d >= r.min && d <= r.max) { r.count++; break; }
            }
        }
        return ranges;
    }

    function computeYearTrend() {
        const yearMap = {};
        state.items.forEach(item => {
            if (!item.addedTimestamp) return;
            const year = new Date(item.addedTimestamp * 1000).getFullYear();
            yearMap[year] = (yearMap[year] || 0) + 1;
        });
        const years = Object.entries(yearMap).map(([year, count]) => ({ year: +year, count })).sort((a, b) => a.year - b.year);
        const max = Math.max(1, ...years.map(y => y.count));
        years.forEach(y => y.pct = y.count / max);
        return years;
    }

    // 季度趋势：展示最近3年（12个季度）
    function computeQuarterTrend() {
        const now = new Date();
        const quarters = [];
        const currentQ = Math.floor(now.getMonth() / 3);
        const currentY = now.getFullYear();
        // 最近12个季度
        for (let i = 11; i >= 0; i--) {
            let q = currentQ - i;
            let y = currentY;
            while (q < 0) { q += 4; y--; }
            quarters.push({ year: y, quarter: q, count: 0, label: `${y} ${t('quarterLabel')}${q + 1}` });
        }
        state.items.forEach(item => {
            if (!item.addedTimestamp) return;
            const d = new Date(item.addedTimestamp * 1000);
            const q = Math.floor(d.getMonth() / 3);
            const y = d.getFullYear();
            const found = quarters.find(s => s.year === y && s.quarter === q);
            if (found) found.count++;
        });
        return quarters;
    }

    // 月度趋势：展示最近12个月
    function computeMonthTrend() {
        const now = new Date();
        const months = [];
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const mLabels = t('monthLabels');
            months.push({ year: d.getFullYear(), month: d.getMonth(), count: 0, label: mLabels[d.getMonth()] });
        }
        state.items.forEach(item => {
            if (!item.addedTimestamp) return;
            const d = new Date(item.addedTimestamp * 1000);
            const found = months.find(s => s.year === d.getFullYear() && s.month === d.getMonth());
            if (found) found.count++;
        });
        return months;
    }

    function computeHeatmap() {
        const now = new Date();
        const startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 11);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        const days = [];
        for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
            days.push({ date: new Date(d), count: 0 });
        }
        const dayMap = new Map();
        days.forEach(d => dayMap.set(d.date.toDateString(), d));
        state.items.forEach(item => {
            if (!item.addedTimestamp) return;
            const d = new Date(item.addedTimestamp * 1000);
            const key = d.toDateString();
            const day = dayMap.get(key);
            if (day) day.count++;
        });
        const max = Math.max(1, ...days.map(d => d.count));
        const weeks = [];
        const start = new Date(startDate);
        start.setDate(start.getDate() - start.getDay());
        for (let w = new Date(start); w <= now; w.setDate(w.getDate() + 7)) {
            const week = [];
            for (let i = 0; i < 7; i++) {
                const day = new Date(w);
                day.setDate(day.getDate() + i);
                const key = day.toDateString();
                const data = dayMap.get(key);
                if (data && day <= now) {
                    const level = data.count === 0 ? 0 : Math.min(4, Math.ceil(data.count / max * 4));
                    week.push({ date: day, count: data.count, level });
                } else {
                    week.push(null);
                }
            }
            weeks.push(week);
        }
        const monthLabels = [];
        let lastMonth = -1;
        for (let i = 0; i < days.length; i++) {
            const m = days[i].date.getMonth();
            if (m !== lastMonth) {
                monthLabels.push({ idx: i, label: (m + 1) + '' });
                lastMonth = m;
            }
        }
        return { weeks, max, monthLabels, totalDays: days.length };
    }

    function computePriorityDist() {
        const buckets = { '1': 0, '2': 0, '3': 0 };
        state.items.forEach(i => {
            const p = i.priority || 0;
            if (p === 0 || p === 1) buckets['1']++;
            else if (p === 2) buckets['2']++;
            else buckets['3']++;
        });
        return [
            { label: t('priorityAsc'), count: buckets['1'], color: '#8b5cf6' },
            { label: '★★', count: buckets['2'], color: '#3b82f6' },
            { label: '★', count: buckets['3'], color: '#06b6d4' },
        ];
    }

    function computeTopDiscount() {
        return [...state.items].filter(i => i.discountPct > 0).sort((a, b) => b.discountPct - a.discountPct).slice(0, 10);
    }

    function computeReviewDist() {
        const buckets = [
            { label: '95+', min: 95, max: 100, count: 0, color: '#4ade80' },
            { label: '80-95', min: 80, max: 94, count: 0, color: '#3b82f6' },
            { label: '70-80', min: 70, max: 79, count: 0, color: '#fbbf24' },
            { label: '50-70', min: 50, max: 69, count: 0, color: '#fb923c' },
            { label: '<50', min: 0, max: 49, count: 0, color: '#f87171' },
        ];
        state.items.forEach(i => {
            const r = i.reviewPercent || (i.reviewScore > 10 ? i.reviewScore : 0);
            if (r > 0) {
                for (const b of buckets) {
                    if (r >= b.min && r <= b.max) { b.count++; break; }
                }
            }
        });
        return buckets;
    }

    function computeTimeline() {
        const items = state.items.filter(i => i.addedTimestamp).map(i => ({ ts: i.addedTimestamp, name: i.name, appId: i.appId, isFree: i.isFree, discountPct: i.discountPct }));
        items.sort((a, b) => b.ts - a.ts);
        const top = items.slice(0, 50);
        const groups = {};
        top.forEach(item => {
            const d = new Date(item.ts * 1000);
            const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            if (!groups[dateKey]) groups[dateKey] = { date: d, items: [] };
            groups[dateKey].items.push(item);
        });
        return Object.entries(groups).map(([key, val]) => ({ dateKey: key, date: val.date, items: val.items }))
            .sort((a, b) => b.date - a.date);
    }

    function invalidateStats() { cachedStats = null; }

    // ============================================================
    //  格式化工具
    // ============================================================
    function fmtPrice(v) {
        const n = Number(v) || 0;
        const cur = state.currency;
        if (cur && cur.symbol) {
            if (cur.id === 'CNY' || cur.id === 'JPY') return cur.symbol + Math.round(n);
            return cur.symbol + n.toFixed(2);
        }
        return '¥' + Math.round(n);
    }
    // 紧凑价格：大数字自动 K / 万 单位，避免 KPI 卡片显示溢出
    function fmtPriceCompact(v) {
        const n = Number(v) || 0;
        const cur = state.currency;
        const sym = (cur && cur.symbol) || '¥';
        const isCJK = locale === 'zh-CN' || locale === 'zh-TW' || locale === 'zh-HK' || locale === 'zh-MO';
        if (n >= 100000) {
            // 10 万 / 100K+ 用 1 位小数（¥45.6万 / $456.7K）
            const divisor = isCJK ? 10000 : 1000;
            const unit = isCJK ? '万' : 'K';
            return sym + (n / divisor).toFixed(1) + unit;
        }
        if (n >= 10000) {
            // 1 万~10 万 / 10K~100K 用紧凑（¥4.56万 / $45.6K）
            const divisor = isCJK ? 10000 : 1000;
            const unit = isCJK ? '万' : 'K';
            const val = n / divisor;
            return sym + (val >= 10 ? val.toFixed(1) : val.toFixed(2).replace(/\.?0+$/, '')) + unit;
        }
        return fmtPrice(n);
    }
    function fmtDate(ts) {
        if (!ts) return '';
        const d = new Date(ts * 1000);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    function fmtDateLabel(ts) {
        if (!ts) return '';
        const d = new Date(ts * 1000);
        return d.toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric' });
    }
    function escapeHTML(s) {
        const div = document.createElement('div');
        div.textContent = String(s ?? '');
        return div.innerHTML;
    }
    function pct(n) { return (n * 100).toFixed(0) + '%'; }

    // ============================================================
    //  SVG 图表渲染
    // ============================================================
    function renderYearTrend(years) {
        return renderTrendChart(years.map(y => ({ label: String(y.year), count: y.count })));
    }

    // 趋势曲线图：SVG area chart with smooth curve, gradient fill, data points, grid, axis labels
    function renderTrendChart(data) {
        if (!data || data.length === 0) return `<div class="swe-empty">${t('noData')}</div>`;
        const W = 640, H = 280;
        const padL = 44, padR = 16, padT = 34, padB = 30;
        const chartW = W - padL - padR;
        const chartH = H - padT - padB;
        const rawMax = Math.max(1, ...data.map(d => d.count));
        // Y 轴留 20% 余量，确保峰值标注不被裁剪
        const maxVal = Math.ceil(rawMax * 1.2);
        // Y 轴刻度：生成 4 段（基于含余量的 maxVal）
        const yTicks = [];
        const tickCount = 4;
        for (let i = 0; i <= tickCount; i++) {
            const v = Math.round((maxVal / tickCount) * i);
            yTicks.push(v);
        }
        const xStep = data.length > 1 ? chartW / (data.length - 1) : 0;
        // 数据点坐标
        const points = data.map((d, i) => ({
            x: padL + i * xStep,
            y: padT + chartH - (d.count / maxVal) * chartH,
            count: d.count,
            label: d.label
        }));
        // 平滑曲线（Catmull-Rom → Bezier）
        let pathD = '';
        if (points.length === 1) {
            pathD = `M ${points[0].x} ${points[0].y}`;
        } else {
            pathD = `M ${points[0].x} ${points[0].y}`;
            for (let i = 0; i < points.length - 1; i++) {
                const p0 = points[i - 1] || points[i];
                const p1 = points[i];
                const p2 = points[i + 1];
                const p3 = points[i + 2] || p2;
                const cp1x = p1.x + (p2.x - p0.x) / 6;
                const cp1y = p1.y + (p2.y - p0.y) / 6;
                const cp2x = p2.x - (p3.x - p1.x) / 6;
                const cp2y = p2.y - (p3.y - p1.y) / 6;
                pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
            }
        }
        // 填充区域路径
        const areaD = pathD + ` L ${points[points.length - 1].x.toFixed(1)} ${padT + chartH} L ${points[0].x.toFixed(1)} ${padT + chartH} Z`;
        // 水平网格线
        const gridLines = yTicks.map(v => {
            const y = padT + chartH - (v / maxVal) * chartH;
            return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="swe-trend-grid"/>`;
        }).join('');
        // Y 轴标签
        const yLabels = yTicks.map(v => {
            const y = padT + chartH - (v / maxVal) * chartH;
            return `<text x="${padL - 8}" y="${(y + 3).toFixed(1)}" class="swe-trend-axis-y">${v}</text>`;
        }).join('');
        // X 轴标签：数据点多时隔点显示
        const labelInterval = data.length > 10 ? Math.ceil(data.length / 8) : 1;
        const xLabels = points.map((p, i) => {
            if (i % labelInterval !== 0 && i !== points.length - 1) return '';
            return `<text x="${p.x.toFixed(1)}" y="${H - 8}" class="swe-trend-axis-x" text-anchor="middle">${escapeHTML(p.label)}</text>`;
        }).join('');
        // 数据点圆圈 + hover tooltip
        const dots = points.map(p => {
            return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" class="swe-trend-dot" data-label="${escapeHTML(p.label)}" data-count="${p.count}"/>`;
        }).join('');
        // 峰值标注：用 rawMax 查找（maxVal 是含余量的上界，恒大于任意数据点）
        const maxIdx = data.findIndex(d => d.count === rawMax);
        const peakPoint = points[maxIdx];
        const peakLabel = peakPoint && rawMax > 0
            ? `<g class="swe-trend-peak"><circle cx="${peakPoint.x.toFixed(1)}" cy="${peakPoint.y.toFixed(1)}" r="5" fill="#fbbf24" stroke="#0d1223" stroke-width="2"/><text x="${peakPoint.x.toFixed(1)}" y="${(peakPoint.y - 12).toFixed(1)}" class="swe-trend-peak-val" text-anchor="middle">${rawMax}</text></g>`
            : '';
        return `<div class="swe-trend-chart-wrap">
            <svg class="swe-trend-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${t('chartTrendTitle')}">
                <defs>
                    <linearGradient id="swe-trend-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
                        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
                    </linearGradient>
                </defs>
                ${gridLines}
                ${yLabels}
                <path d="${areaD}" fill="url(#swe-trend-grad)"/>
                <path d="${pathD}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                ${dots}
                ${peakLabel}
                ${xLabels}
            </svg>
            <div class="swe-trend-tooltip" id="swe-trend-tooltip"></div>
        </div>`;
    }

    function renderHeatmap(data) {
        const dayLabels = [t('sun'), t('mon'), t('tue'), t('wed'), t('thu'), t('fri'), t('sat')];
        const rows = dayLabels.map((label, di) => {
            const cells = data.weeks.map(week => {
                const cell = week ? week[di] : null;
                if (!cell) return `<div class="swe-heatmap-cell" style="visibility:hidden"></div>`;
                const dateStr = cell.date.toISOString().slice(0, 10);
                return `<div class="swe-heatmap-cell" data-level="${cell.level}" title="${dateStr}: ${cell.count}"></div>`;
            }).join('');
            return `<div class="swe-heatmap-row"><span class="swe-heatmap-label">${label}</span>${cells}</div>`;
        }).join('');
        const monthsHtml = data.monthLabels.map(m => `<span class="swe-heatmap-month" style="margin-left:${m.idx > 0 ? '0' : '0'}">${m.label}</span>`).join('');
        return `<div class="swe-heatmap">${rows}</div>`;
    }

    // ============================================================
    //  概览标签页（参考 steam-friend-manager 仪表盘设计）
    //  视角：数量 / 价值 / 节省 / 折扣 / 质量
    //  注：类型 / 平台 / 评价 / 优先级 留给"分析"，年度 / 热力 / 时间线 留给"趋势"
    // ============================================================
    function renderOverview() {
        const s = computeStats();
        if (s.n === 0) return `<div class="swe-content"><div class="swe-empty">${t('noData')}</div></div>`;
        const cur = state.currency;
        const curSub = cur ? `${cur.symbol} ${cur.id}` : '';

        // ── 顶部 KPI 行：5 个不同视角的紧凑卡片（横向布局） ──
        // 总价值已由下方环形图中心展示，故此处不放
        const kpiCards = [
            { cls: 'kpi-total', icon: ICONS.heart, val: s.n, lbl: t('kpiTotal'), sub: curSub, color: '#f43f5e', bg: 'rgba(244,63,94,0.15)' },
            { cls: 'kpi-avg', icon: ICONS.dollar, val: fmtPrice(s.avgPrice), lbl: t('kpiAvgPrice'), sub: `${s.priced} ${t('games')}`, color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
            { cls: 'kpi-saved', icon: ICONS.gift, val: fmtPriceCompact(s.saved), lbl: t('kpiSaved'), sub: pct(s.discountedRate) + ' ' + t('kpiSale'), color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
            { cls: 'kpi-discount', icon: ICONS.fire, val: s.discounted, lbl: t('kpiSale'), sub: `${t('kpiAvgDiscount')} ${s.avgDiscount.toFixed(0)}%`, color: '#a855f7', bg: 'rgba(168,85,247,0.15)' },
            { cls: 'kpi-review', icon: ICONS.star, val: s.avgReview ? s.avgReview.toFixed(0) + '%' : '—', lbl: t('kpiAvgReview'), sub: `${s.reviewCount || 0} ${t('games')}`, color: '#06b6d4', bg: 'rgba(6,182,212,0.15)' },
        ];
        const kpiHtml = `<div class="swe-overview-kpis">${kpiCards.map(k => `
            <div class="swe-overview-kpi">
                <div class="swe-overview-kpi-ico" style="background:${k.bg};color:${k.color}">${k.icon}</div>
                <div class="swe-overview-kpi-body">
                    <div class="swe-overview-kpi-val" title="${k.val}">${k.val}</div>
                    <div class="swe-overview-kpi-lbl">${k.lbl}</div>
                    ${k.sub ? `<div class="swe-overview-kpi-sub" title="${k.sub}">${k.sub}</div>` : ''}
                </div>
            </div>`).join('')}</div>`;

        // ── 数据准备 ──
        const valueBreakdown = computeValueBreakdown();
        const priceDist = computePriceDistribution();
        const statusDist = computeStatusDist();
        const topDisc = computeTopDiscount().slice(0, 5);

        // ── 价值构成（环形居中 + 图例底部） ──
        const valueCard = `<div class="swe-overview-card">
            <div class="swe-overview-card-title">${ICONS.barChart}<span>${t('chartValueBreakdown')}</span><span class="swe-overview-card-sub">${s.n} ${t('games')}</span></div>
            <div class="swe-overview-value">
                <div class="swe-overview-donut-center-wrap">${renderOverviewDonut(valueBreakdown, fmtPrice(s.totalValue), t('kpiValue'))}</div>
                <div class="swe-overview-legend swe-overview-legend-bottom">
                    ${valueBreakdown.map(d => {
            const pctVal = s.n ? (d.count / s.n * 100).toFixed(0) : 0;
            return `<div class="swe-overview-legend-item">
                        <span class="swe-overview-legend-dot" style="background:${d.color}"></span>
                        <span class="swe-overview-legend-lbl">${escapeHTML(d.label)}</span>
                        <span class="swe-overview-legend-val">${d.count} · ${pctVal}%</span>
                    </div>`;
        }).join('')}
                </div>
            </div>
        </div>`;

        // ── TOP 5 折扣排行 ──
        const topDiscCard = topDisc.length > 0 ? `<div class="swe-overview-card">
            <div class="swe-overview-card-title">${ICONS.fire}<span>${t('chartTopDiscount')}</span><span class="swe-overview-card-sub">TOP 5</span></div>
            <div class="swe-overview-ranks">
                ${topDisc.map((g, i) => `<a class="swe-overview-rank" href="https://store.steampowered.com/app/${g.appId}" target="_blank" rel="noopener" title="${escapeHTML(g.name)} · -${g.discountPct}%">
                    <span class="swe-overview-rank-no${i < 3 ? ' r' + (i + 1) : ''}">${i + 1}</span>
                    <div class="swe-overview-rank-mid">
                        <div class="swe-overview-rank-name"><span data-swe-appid="${g.appId}">${escapeHTML(g.name)}</span><span class="swe-overview-rank-pct">-${g.discountPct}%</span></div>
                        <div class="swe-overview-rank-bar"><div class="swe-overview-rank-fill" style="width:${g.discountPct}%;background:${i < 3 ? '#f59e0b' : '#8b5cf6'}"></div></div>
                    </div>
                </a>`).join('')}
            </div>
        </div>` : '';

        // ── 价格区间分布 ──
        const priceCard = `<div class="swe-overview-card">
            <div class="swe-overview-card-title">${ICONS.dollar}<span>${t('chartPriceDist')}</span></div>
            <div class="swe-overview-bars">
                ${priceDist.map(d => {
            const max = Math.max(1, ...priceDist.map(x => x.count));
            const w = (d.count / max) * 100;
            return `<div class="swe-overview-bar-row">
                        <span class="swe-overview-bar-lbl">${escapeHTML(d.label)}</span>
                        <div class="swe-overview-bar-track"><div class="swe-overview-bar-fill" style="width:${w}%;background:${d.color}"></div></div>
                        <span class="swe-overview-bar-val">${d.count}</span>
                    </div>`;
        }).join('')}
            </div>
        </div>`;

        // ── 状态分布（已发售 / EA / 即将推出） ──
        const statusCard = `<div class="swe-overview-card">
            <div class="swe-overview-card-title">${ICONS.gamepad}<span>${t('chartStatusDist')}</span></div>
            <div class="swe-overview-bars">
                ${statusDist.map(d => {
            const max = Math.max(1, ...statusDist.map(x => x.count));
            const w = (d.count / max) * 100;
            return `<div class="swe-overview-bar-row">
                        <span class="swe-overview-bar-lbl">${escapeHTML(d.label)}</span>
                        <div class="swe-overview-bar-track"><div class="swe-overview-bar-fill" style="width:${w}%;background:${d.color}"></div></div>
                        <span class="swe-overview-bar-val">${d.count}</span>
                    </div>`;
        }).join('')}
            </div>
        </div>`;

        return `<div class="swe-content">
            ${kpiHtml}
            <div class="swe-overview-stack">${valueCard}${topDiscCard}${priceCard}${statusCard}</div>
        </div>`;
    }

    // 概览专用大环形图（中心显示总价值）
    function renderOverviewDonut(data, centerVal, centerLbl) {
        const total = data.reduce((s, d) => s + d.count, 0);
        if (total === 0) return `<div class="swe-empty">${t('noData')}</div>`;
        const size = 168, thick = 20;
        const r = (size - thick) / 2;
        const cx = size / 2, cy = size / 2;
        const circ = 2 * Math.PI * r;
        let offset = 0;
        const arcs = data.map(d => {
            const frac = d.count / total;
            const dash = frac * circ;
            const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${thick}" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" style="transition: stroke-dasharray 0.4s ease;filter:drop-shadow(0 0 4px ${d.color}66)"/>`;
            offset += dash;
            return arc;
        }).join('');
        return `<div class="swe-overview-donut">
            <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${centerLbl}: ${centerVal}">
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="${thick}"/>
                ${arcs}
            </svg>
            <div class="swe-overview-donut-center">
                <div class="swe-overview-donut-val">${centerVal}</div>
                <div class="swe-overview-donut-lbl">${centerLbl}</div>
            </div>
        </div>`;
    }

    // ============================================================
    //  游戏库标签页
    // ============================================================

    // CDN 基础 + 完整 fallback 链（参考 steam-activity-modern-4.3 + steam-game-library-viewer）
    const SWE_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
    // 卡片（竖图 2:3）封面链：先大尺寸 library，再 header，再小 capsule
    const SWE_CARD_CHAIN = ['library_600x900_2x.jpg', 'library_600x900.jpg', 'header.jpg', 'capsule_231x87.jpg'];
    // 列表（横图 7:3）封面链：先 header，再 capsule，再 sm_120
    const SWE_LIST_CHAIN = ['header.jpg', 'capsule_616x353.jpg', 'capsule_467x181.jpg', 'capsule_231x87.jpg'];
    // 最终 SVG placeholder（兜底显示）
    const SWE_SVG_PLACEHOLDER = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 100'%3E%3Crect fill='%231a1f3a' width='200' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%2364748b' font-family='system-ui' font-size='11'%3E🎮 No Image%3C/text%3E%3C/svg%3E";
    // 缓存：appid → 已确认 url(空字符串表示"已确认无图")
    const _sweCapsuleCache = new Map();
    // 缓存：appid → 等待解析的 promise list
    const _sweCapsuleWaiters = new Map();

    // 卡片图片 HTML（不带 onerror 链，错误由全局委托器处理）
    function getCardImgHtml(appId, name) {
        const url = SWE_CDN_BASE + appId + '/' + SWE_CARD_CHAIN[0];
        return `<img class="swe-card-img" data-swe-img="card" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }
    // 列表图片 HTML
    function getListImgHtml(appId, name) {
        const url = SWE_CDN_BASE + appId + '/' + SWE_LIST_CHAIN[0];
        return `<img class="swe-list-img" data-swe-img="list" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }
    // 时间线小图（最简化）
    function getTimelineImgHtml(appId, name) {
        const url = SWE_CDN_BASE + appId + '/' + SWE_LIST_CHAIN[0];
        return `<img class="swe-list-img" data-swe-img="list" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }

    // 通过 Steam appdetails API 获取封面 url（fallback 链全失败时调用）
    function fetchCapsuleFromAPI(appId) {
        return new Promise((resolve) => {
            if (_sweCapsuleCache.has(appId)) {
                resolve(_sweCapsuleCache.get(appId));
                return;
            }
            if (_sweCapsuleWaiters.has(appId)) {
                _sweCapsuleWaiters.get(appId).push(resolve);
                return;
            }
            _sweCapsuleWaiters.set(appId, [resolve]);
            const apiUrl = `https://store.steampowered.com/api/appdetails?appids=${appId}&filters=basic`;
            const finish = (url) => {
                _sweCapsuleCache.set(appId, url || '');
                const waiters = _sweCapsuleWaiters.get(appId) || [];
                _sweCapsuleWaiters.delete(appId);
                waiters.forEach(w => w(url || ''));
            };
            const doReq = (typeof GM_xmlhttpRequest !== 'undefined') ? GM_xmlhttpRequest : null;
            if (doReq) {
                doReq({
                    method: 'GET', url: apiUrl, timeout: 8000,
                    onload: (r) => {
                        try {
                            const j = JSON.parse(r.responseText);
                            const d = j[appId];
                            // 优先用 header_image（更稳），其次 capsule_image
                            const url = d?.success ? (d.data?.header_image || d.data?.capsule_image || '') : '';
                            finish(url);
                        } catch (e) { finish(''); }
                    },
                    onerror: () => finish(''),
                    ontimeout: () => finish(''),
                });
            } else {
                fetch(apiUrl).then(r => r.json()).then(j => {
                    const d = j[appId];
                    const url = d?.success ? (d.data?.header_image || d.data?.capsule_image || '') : '';
                    finish(url);
                }).catch(() => finish(''));
            }
        });
    }

    // 单张图片 fallback 加载：试完 CDN 链 → API → SVG
    function loadImageWithFallback(img) {
        const appId = img.dataset.appid;
        if (!appId) return;
        const kind = img.dataset.sweImg; // 'card' | 'list'
        const chain = kind === 'card' ? SWE_CARD_CHAIN : SWE_LIST_CHAIN;
        let idx = parseInt(img.dataset.fbIdx || '0', 10);
        const tryNext = () => {
            if (idx < chain.length) {
                img.dataset.fbIdx = String(idx);
                img.src = SWE_CDN_BASE + appId + '/' + chain[idx++];
            } else {
                // CDN 链全失败 → API
                fetchCapsuleFromAPI(appId).then(url => {
                    if (url) {
                        img.onerror = () => { img.onerror = null; img.src = SWE_SVG_PLACEHOLDER; };
                        img.src = url;
                    } else {
                        img.onerror = null;
                        img.src = SWE_SVG_PLACEHOLDER;
                        img.classList.add('swe-img-failed');
                    }
                });
            }
        };
        tryNext();
    }

    // 绑定全局图片错误事件委托（在 buildPanel 时调用一次）
    function bindImgErrorHandler() {
        const panel = document.getElementById('swe-panel');
        if (!panel || panel.dataset.imgHandlerBound) return;
        panel.dataset.imgHandlerBound = '1';
        panel.addEventListener('error', (e) => {
            const t = e.target;
            if (t && t.tagName === 'IMG' && t.dataset && t.dataset.sweImg && t.dataset.appid) {
                loadImageWithFallback(t);
            }
        }, true);
    }

    function renderWishlistToolbar() {
        const sortOpts = [
            ['priority-asc', t('priorityAsc')], ['priority-desc', t('priorityDesc')],
            ['name-asc', t('nameAsc')], ['name-desc', t('nameDesc')],
            ['price-asc', t('priceAsc')], ['price-desc', t('priceDesc')],
            ['discount-desc', t('discountDesc')], ['discount-asc', t('discountAsc')],
            ['added-desc', t('addedDesc')], ['added-asc', t('addedAsc')],
            ['review-desc', t('reviewDesc')], ['review-asc', t('reviewAsc')],
        ];
        const filterBtns = [
            ['all', t('allItems'), ''],
            ['discount', t('onlyDiscounted'), ICONS.tag],
            ['free', t('kpiFree'), ICONS.gift],
            ['ea', t('kpiEA'), ICONS.gamepad],
            ['soon', t('kpiSoon'), ICONS.clock],
        ];
        const filterHtml = filterBtns.map(([key, label, icon]) =>
            `<button class="swe-btn swe-btn-sm ${state.gameFilter === key ? 'active' : ''}" data-filter="${key}" role="button" aria-pressed="${state.gameFilter === key}">${icon ? `${icon} ` : ''}${label}</button>`
        ).join('');

        const sortHtml = sortOpts.map(([val, label]) =>
            `<option value="${val}" ${state.sortBy === val ? 'selected' : ''}>${label}</option>`
        ).join('');

        return `<div class="swe-toolbar">
            <div class="swe-search-wrap">${ICONS.search}<input type="search" class="swe-search" placeholder="${t('searchPlaceholder')}" value="${escapeHTML(state.search)}" aria-label="${t('searchPlaceholder')}" /></div>
            <select class="swe-select swe-sort-select" aria-label="${t('sortBy')}">${sortHtml}</select>
            <div class="swe-filter-group">${filterHtml}</div>
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'card' ? 'active' : ''}" data-view="card" title="${t('cardView')}" aria-label="${t('cardView')}" aria-pressed="${state.viewMode === 'card'}">${ICONS.grid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'list' ? 'active' : ''}" data-view="list" title="${t('listView')}" aria-label="${t('listView')}" aria-pressed="${state.viewMode === 'list'}">${ICONS.list}</button>
            </div>
        </div>`;
    }

    function renderGameCard(item, index) {
        const url = `https://store.steampowered.com/app/${item.appId}`;
        const capsule = getCardImgHtml(item.appId, item.name);
        const badges = [];
        if (item.discountPct > 0) badges.push(`<span class="swe-card-badge discount">-${item.discountPct}%</span>`);
        if (item.isFree) badges.push(`<span class="swe-card-badge free">${t('kpiFree')}</span>`);
        if (item.isEarlyAccess) badges.push(`<span class="swe-card-badge ea">${t('kpiEA')}</span>`);
        if (item.isComingSoon) badges.push(`<span class="swe-card-badge soon">${t('kpiSoon')}</span>`);
        const rankCls = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rank = `<span class="swe-card-rank ${rankCls}">#${index + 1}</span>`;
        const priceHtml = item.isFree
            ? `<span class="swe-card-price">${t('priceFree')}</span>`
            : `<span class="swe-card-price">${fmtPrice(item.finalPrice)}</span>${item.discountPct > 0 ? `<span class="swe-card-orig">${fmtPrice(item.originalPrice)}</span>` : ''}`;
        const addedHtml = item.addedTimestamp ? `<span class="swe-card-added">${ICONS.calendar}${fmtDateLabel(item.addedTimestamp)}</span>` : '';
        // 整张卡片用 <a> 包裹，点击直达 Steam 商店
        return `<a class="swe-game-card" href="${url}" target="_blank" rel="noopener" data-appid="${item.appId}" role="article" tabindex="0" aria-label="${escapeHTML(item.name)}" title="${escapeHTML(item.name)}">
            <div class="swe-card-img-wrap">${capsule}</div>
            <div class="swe-card-body">
                <div class="swe-card-name">${rank} <span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                <div class="swe-card-meta">${badges.join('')}${priceHtml}${addedHtml}</div>
            </div>
        </a>`;
    }

    function renderGameListItem(item, index) {
        const url = `https://store.steampowered.com/app/${item.appId}`;
        const img = getListImgHtml(item.appId, item.name);
        const badges = [];
        if (item.discountPct > 0) badges.push(`<span class="swe-card-badge discount">-${item.discountPct}%</span>`);
        if (item.isFree) badges.push(`<span class="swe-card-badge free">${t('kpiFree')}</span>`);
        if (item.isEarlyAccess) badges.push(`<span class="swe-card-badge ea">${t('kpiEA')}</span>`);
        if (item.isComingSoon) badges.push(`<span class="swe-card-badge soon">${t('kpiSoon')}</span>`);
        const rankCls = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rank = `<span class="swe-card-rank ${rankCls}">#${index + 1}</span>`;
        const priceHtml = item.isFree ? t('priceFree') : `${fmtPrice(item.finalPrice)}${item.discountPct > 0 ? ` <span class="swe-card-orig">${fmtPrice(item.originalPrice)}</span>` : ''}`;
        const addedHtml = item.addedTimestamp ? `· ${fmtDate(item.addedTimestamp)}` : '';
        // 列表项也是 <a> 整行可点击
        return `<a class="swe-list-item" href="${url}" target="_blank" rel="noopener" data-appid="${item.appId}" role="article" tabindex="0" aria-label="${escapeHTML(item.name)}" title="${escapeHTML(item.name)}">
            ${img}
            <div class="swe-list-info">
                <div class="swe-list-name">${rank} <span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                <div class="swe-list-meta">${badges.join('')} · ${priceHtml} ${addedHtml}</div>
            </div>
            <span class="swe-btn swe-btn-icon swe-btn-sm" aria-hidden="true">${ICONS.chevronRight}</span>
        </a>`;
    }

    function renderWishlistList() {
        const items = state.filtered;
        const perPage = state.viewMode === 'card' ? CONFIG.ITEMS_PER_PAGE_CARD : CONFIG.ITEMS_PER_PAGE_LIST;
        const totalPages = Math.ceil(items.length / perPage);
        if (state.page > totalPages) state.page = 1;
        const start = (state.page - 1) * perPage;
        const pageItems = items.slice(start, start + perPage);

        if (items.length === 0) return `<div class="swe-empty">${t('noData')}</div>`;

        let itemsHtml;
        if (state.viewMode === 'card') {
            itemsHtml = `<div class="swe-card-grid">${pageItems.map((item, i) => renderGameCard(item, start + i)).join('')}</div>`;
        } else {
            itemsHtml = `<div class="swe-list-view">${pageItems.map((item, i) => renderGameListItem(item, start + i)).join('')}</div>`;
        }

        const pagination = totalPages > 1 ? `<div class="swe-pagination">
            <button class="swe-btn swe-btn-icon swe-btn-sm" id="swe-prev-page" ${state.page <= 1 ? 'disabled' : ''} aria-label="${t('prev')}">${ICONS.chevronLeft}</button>
            <span class="swe-page-info">${t('page')} ${state.page} / ${totalPages} (${items.length} ${t('games')})</span>
            <button class="swe-btn swe-btn-icon swe-btn-sm" id="swe-next-page" ${state.page >= totalPages ? 'disabled' : ''} aria-label="${t('next')}">${ICONS.chevronRight}</button>
        </div>` : '';

        return itemsHtml + pagination;
    }

    function renderWishlist() {
        return renderWishlistToolbar() + `<div class="swe-content" id="swe-games-content">${renderWishlistList()}</div>`;
    }

    // ============================================================
    //  分析仪表标签页
    // ============================================================
    function renderAnalytics() {
        const s = computeStats();
        if (s.n === 0) return `<div class="swe-content"><div class="swe-empty">${t('noData')}</div></div>`;

        const TYPE_LABELS = { game: t('typeGame'), dlc: t('typeDLC'), software: t('typeSoftware'), demo: 'Demo', series: 'Series', video: 'Video', music: 'Music', other: t('typeOther') };
        const typeData = Object.entries(s.types).map(([k, v]) => ({
            label: TYPE_LABELS[k] || k,
            count: v, color: k === 'game' ? '#8b5cf6' : k === 'dlc' ? '#3b82f6' : k === 'software' ? '#06b6d4' : '#64748b'
        }));
        const platformData = [
            { label: 'Windows', count: s.platforms.windows, color: '#3b82f6' },
            { label: 'macOS', count: s.platforms.mac, color: '#a855f7' },
            { label: 'Linux', count: s.platforms.linux, color: '#06b6d4' },
        ];
        const reviewData = computeReviewDist();
        const priorityDist = computePriorityDist();

        // 评分分布：5 列柱状
        const reviewViz = renderReviewViz(reviewData);
        // 优先级分布：水平柱状
        const priorityViz = renderPriorityViz(priorityDist);
        // 类型 / 平台：donut 居中 + 图例底部 2 列
        const typeViz = renderDonutWithLegend(typeData, t('total'), s.n);
        const platformViz = renderDonutWithLegend(platformData, t('total'), s.platforms.windows + s.platforms.mac + s.platforms.linux);
        // 标签云
        const tagGrid = renderTagGrid(s.topTags);

        return `<div class="swe-content swe-content-analytics">
            <div class="swe-analytics-row">
                <div class="swe-section swe-analytics-cell">
                    <div class="swe-section-title">${ICONS.gamepad} ${t('chartType')}</div>
                    ${typeViz}
                </div>
                <div class="swe-section swe-analytics-cell">
                    <div class="swe-section-title">${ICONS.tag} ${t('chartPlatform')}</div>
                    ${platformViz}
                </div>
            </div>
            <div class="swe-analytics-row">
                <div class="swe-section swe-analytics-cell">
                    <div class="swe-section-title">${ICONS.barChart} ${t('chartReview')}</div>
                    ${reviewViz}
                </div>
                <div class="swe-section swe-analytics-cell">
                    <div class="swe-section-title">${ICONS.dashboard} ${t('chartPriority')}</div>
                    ${priorityViz}
                </div>
            </div>
            <div class="swe-section swe-section-flex">
                <div class="swe-section-title">${ICONS.tag} ${t('chartTags')}<span class="swe-overview-card-sub">${s.topTags.length}</span></div>
                ${tagGrid}
            </div>
        </div>`;
    }

    // 分析页专用：donut 居中 + 图例底部 2 列网格
    function renderDonutWithLegend(data, centerLbl, totalOverride) {
        const total = totalOverride != null ? totalOverride : data.reduce((s, d) => s + d.count, 0);
        if (total === 0) return `<div class="swe-empty">${t('noData')}</div>`;
        const size = 130, thick = 16;
        const r = (size - thick) / 2;
        const cx = size / 2, cy = size / 2;
        const circ = 2 * Math.PI * r;
        let offset = 0;
        const arcs = data.map(d => {
            const frac = total ? d.count / total : 0;
            const dash = frac * circ;
            const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${thick}" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" style="transition: stroke-dasharray 0.4s ease"/>`;
            offset += dash;
            return arc;
        }).join('');
        const legendCols = data.length <= 3 ? 1 : 2;
        const legend = data.map(d => {
            const pctVal = total ? ((d.count / total) * 100).toFixed(0) : 0;
            return `<div class="swe-az-legend-item">
                <span class="swe-az-legend-dot" style="background:${d.color}"></span>
                <span class="swe-az-legend-lbl">${escapeHTML(d.label)}</span>
                <span class="swe-az-legend-val">${d.count} · ${pctVal}%</span>
            </div>`;
        }).join('');
        return `<div class="swe-az-donut-wrap">
            <div class="swe-az-donut">
                <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${centerLbl}: ${total}">
                    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="${thick}"/>
                    ${arcs}
                </svg>
                <div class="swe-az-donut-center">
                    <div class="swe-az-donut-val">${total}</div>
                    <div class="swe-az-donut-lbl">${centerLbl}</div>
                </div>
            </div>
            <div class="swe-az-legend swe-az-legend-cols-${legendCols}">${legend}</div>
        </div>`;
    }

    // 分析页专用：评分分布 5 列柱状
    function renderReviewViz(data) {
        const max = Math.max(1, ...data.map(x => x.count));
        return `<div class="swe-az-review">
            ${data.map(d => `<div class="swe-az-review-cell">
                <div class="swe-az-review-val">${d.count}</div>
                <div class="swe-az-review-track">
                    <div class="swe-az-review-fill" style="height:${(d.count / max) * 100}%;background:${d.color}"></div>
                </div>
                <div class="swe-az-review-lbl">${escapeHTML(d.label)}</div>
            </div>`).join('')}
        </div>`;
    }

    // 分析页专用：优先级横向柱状
    function renderPriorityViz(data) {
        const max = Math.max(1, ...data.map(x => x.count));
        return `<div class="swe-az-priority">
            ${data.map(d => `<div class="swe-az-priority-row">
                <span class="swe-az-priority-lbl">${escapeHTML(d.label)}</span>
                <div class="swe-az-priority-track">
                    <div class="swe-az-priority-fill" style="width:${(d.count / max) * 100}%;background:${d.color}"></div>
                </div>
                <span class="swe-az-priority-val">${d.count}</span>
            </div>`).join('')}
        </div>`;
    }

    // 标签网格：按列数自适应填充，撑满容器
    function renderTagGrid(tags) {
        if (tags.length === 0) return `<div class="swe-empty">${t('noData')}</div>`;
        const max = Math.max(...tags.map(tag => tag[1]));
        const colors = ['#8b5cf6', '#3b82f6', '#06b6d4', '#a855f7', '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#fb923c', '#fbbf24', '#22d3ee', '#34d399', '#f472b6', '#a78bfa', '#60a5fa'];
        return `<div class="swe-tag-grid">${tags.map((tag, i) => {
            const w = tag[1] / max;
            const size = 11 + w * 6;
            const color = colors[i % colors.length];
            return `<span class="swe-tag-chip" style="color:${color};background:${color}1a;border-color:${color}40" title="${escapeHTML(tag[0])}: ${tag[1]}">
                <span class="swe-tag-chip-name" style="font-size:${size.toFixed(1)}px">${escapeHTML(tag[0])}</span>
                <span class="swe-tag-chip-count">${tag[1]}</span>
            </span>`;
        }).join('')}</div>`;
    }

    // ============================================================
    //  趋势标签页
    // ============================================================
    function renderTrends() {
        const s = computeStats();
        if (s.n === 0) return `<div class="swe-content"><div class="swe-empty">${t('noData')}</div></div>`;

        // 根据模式选择数据
        let trendData, trendTitle;
        if (trendMode === 'quarter') {
            trendData = computeQuarterTrend();
            trendTitle = t('chartTrendTitle') + ' (' + t('trendModeQuarter') + ')';
        } else if (trendMode === 'month') {
            trendData = computeMonthTrend();
            trendTitle = t('chartTrendTitle') + ' (' + t('trendModeMonth') + ')';
        } else {
            trendData = computeYearTrend().map(y => ({ label: String(y.year), count: y.count }));
            trendTitle = t('chartTrendTitle') + ' (' + t('trendModeYear') + ')';
        }
        const trendChart = renderTrendChart(trendData);

        const heatmap = computeHeatmap();
        const timeline = computeTimeline();

        // 切换按钮组
        const toggleHtml = `<div class="swe-trend-toggle">
            <button class="swe-trend-toggle-btn ${trendMode === 'year' ? 'active' : ''}" data-trend-mode="year">${t('trendModeYear')}</button>
            <button class="swe-trend-toggle-btn ${trendMode === 'quarter' ? 'active' : ''}" data-trend-mode="quarter">${t('trendModeQuarter')}</button>
            <button class="swe-trend-toggle-btn ${trendMode === 'month' ? 'active' : ''}" data-trend-mode="month">${t('trendModeMonth')}</button>
        </div>`;

        // 时间线：分组卡片式设计
        const timelineHtml = timeline.length > 0 ? `<div class="swe-section swe-section-flex">
            <div class="swe-section-title">${ICONS.clock} ${t('chartTimeline')}</div>
            <div class="swe-timeline">
                ${timeline.map(group => {
                    const dateStr = group.date.toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const gDate = new Date(group.date);
                    gDate.setHours(0, 0, 0, 0);
                    const diffDays = Math.round((today - gDate) / 86400000);
                    let relLabel = '';
                    if (diffDays === 0) relLabel = locale === 'en' ? 'Today' : '今天';
                    else if (diffDays === 1) relLabel = locale === 'en' ? 'Yesterday' : '昨天';
                    else if (diffDays > 0 && diffDays < 7) relLabel = diffDays + (locale === 'en' ? 'd ago' : '天前');

                    const itemsHtml = group.items.map(item => {
                        const img = getListImgHtml(item.appId, item.name);
                        const badges = [];
                        if (item.discountPct > 0) badges.push(`<span class="swe-tl-badge discount">-${item.discountPct}%</span>`);
                        if (item.isFree) badges.push(`<span class="swe-tl-badge free">${t('kpiFree')}</span>`);
                        return `<a class="swe-tl-item" href="https://store.steampowered.com/app/${item.appId}" target="_blank" rel="noopener">
                            ${img}
                            <div class="swe-tl-info">
                                <div class="swe-tl-name" title="${escapeHTML(item.name)}"><span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                                <div class="swe-tl-meta">${badges.join('')}<span class="swe-tl-id">#${item.appId}</span></div>
                            </div>
                        </a>`;
                    }).join('');

                    return `<div class="swe-tl-group">
                        <div class="swe-tl-header">
                            <div class="swe-tl-dot"></div>
                            <span class="swe-tl-date">${dateStr}</span>
                            ${relLabel ? `<span class="swe-tl-rel">${relLabel}</span>` : ''}
                            <span class="swe-tl-count">${group.items.length}</span>
                        </div>
                        <div class="swe-tl-items">${itemsHtml}</div>
                    </div>`;
                }).join('')}
            </div>
        </div>` : '';

        return `<div class="swe-content swe-content-trends">
            <div class="swe-section swe-trend-section">
                <div class="swe-trend-header">
                    <div class="swe-section-title">${ICONS.trend} ${escapeHTML(trendTitle)}</div>
                    ${toggleHtml}
                </div>
                ${trendChart}
            </div>
            <div class="swe-section">
                <div class="swe-section-title">${ICONS.calendar} ${t('chartHeatmap')}</div>
                ${renderHeatmap(heatmap)}
            </div>
            ${timelineHtml}
        </div>`;
    }

    // ============================================================
    //  标签页渲染调度
    // ============================================================
    function renderActiveTab() {
        invalidateStats();
        const body = document.getElementById('swe-body');
        if (!body) return;
        let html = '';
        switch (activeTab) {
            case 'overview': html = renderOverview(); break;
            case 'wishlist': html = renderWishlist(); break;
            case 'analytics': html = renderAnalytics(); break;
            case 'trends': html = renderTrends(); break;
        }
        body.innerHTML = html;
        // v2.2.27：异步加载游戏中文名
        body.querySelectorAll('[data-swe-appid]').forEach(el => {
            loadGameZhName(el, el.getAttribute('data-swe-appid'), el.textContent);
        });
        bindTabEvents();
    }

    // ============================================================
    //  事件绑定
    // ============================================================
    let searchDebounce = null;
    function bindTabEvents() {
        const searchInput = document.querySelector('.swe-search');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                clearTimeout(searchDebounce);
                searchDebounce = setTimeout(() => {
                    state.search = searchInput.value.toLowerCase().trim();
                    applyFilters();
                }, CONFIG.DEBOUNCE);
            });
        }
        const sortSelect = document.querySelector('.swe-sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                state.sortBy = sortSelect.value;
                applyFilters();
            });
        }
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.gameFilter = btn.dataset.filter;
                applyFilters();
            });
        });
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.viewMode = btn.dataset.view;
                renderActiveTab();
            });
        });
        const prevBtn = document.getElementById('swe-prev-page');
        if (prevBtn) prevBtn.addEventListener('click', () => { if (state.page > 1) { state.page--; renderActiveTab(); } });
        const nextBtn = document.getElementById('swe-next-page');
        if (nextBtn) nextBtn.addEventListener('click', () => { state.page++; renderActiveTab(); });

        // 趋势页：切换按钮
        document.querySelectorAll('[data-trend-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                trendMode = btn.dataset.trendMode;
                renderActiveTab();
            });
        });

        // 趋势页：数据点 hover tooltip
        const tooltip = document.getElementById('swe-trend-tooltip');
        if (tooltip) {
            const chartWrap = tooltip.parentElement;
            document.querySelectorAll('.swe-trend-dot').forEach(dot => {
                dot.addEventListener('mouseenter', () => {
                    const label = dot.getAttribute('data-label');
                    const count = dot.getAttribute('data-count');
                    tooltip.innerHTML = `${escapeHTML(label)}: <span class="swe-trend-tooltip-val">${count}</span>`;
                    const rect = chartWrap.getBoundingClientRect();
                    const dotRect = dot.getBoundingClientRect();
                    tooltip.style.left = (dotRect.left - rect.left + dotRect.width / 2) + 'px';
                    tooltip.style.top = (dotRect.top - rect.top) + 'px';
                    tooltip.classList.add('visible');
                });
                dot.addEventListener('mouseleave', () => {
                    tooltip.classList.remove('visible');
                });
            });
        }
    }

    // ============================================================
    //  导出功能
    // ============================================================
    function exportCSV() {
        const items = getFilteredGames();
        if (items.length === 0) { toast(t('exportNoData'), 'error'); return; }
        const headers = [t('csvAppId'), t('csvName'), t('csvPriority'), t('csvAddedDate'), t('csvFinalPrice'), t('csvOriginalPrice'), t('csvDiscount'), t('csvReviewScore'), t('csvReviewPercent'), t('csvIsEarlyAccess'), t('csvIsFree'), t('csvIsComingSoon'), t('csvReleaseDate'), t('csvStoreUrl'), t('csvType'), t('csvTags'), t('csvPlatforms'), t('csvCapsule'), t('csvCategoryNames')];
        const rows = items.map(i => [
            i.appId, i.name, i.priority || '', i.addedTimestamp ? fmtDate(i.addedTimestamp) : '',
            i.finalPrice, i.originalPrice, i.discountPct,
            i.reviewScore || '', i.reviewPercent || '',
            i.isEarlyAccess ? 'Y' : '', i.isFree ? 'Y' : '', i.isComingSoon ? 'Y' : '',
            i.releaseDate || '', `https://store.steampowered.com/app/${i.appId}`,
            i.type || '', (i.tags || []).map(tg => tg.name).join('; '),
            i.platforms ? Object.entries(i.platforms).filter(([, v]) => v).map(([k]) => k).join(';') : '',
            i.capsule || '', (i.categoryNames || []).join(';')
        ].map(v => {
            const s = String(v ?? '');
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        }).join(','));
        const csv = '\ufeff' + headers.join(',') + '\n' + rows.join('\n');
        downloadBlob(csv, `wishlist_${steamId}_${Date.now()}.csv`, 'text/csv;charset=utf-8');
        toast(t('exportSuccess') + ` (${items.length} ${t('games')})`, 'success');
    }

    function exportJSON() {
        const items = getFilteredGames();
        if (items.length === 0) { toast(t('exportNoData'), 'error'); return; }
        const data = {
            exportedAt: new Date().toISOString(),
            steamId, currency: state.currency?.id || null,
            totalItems: items.length,
            stats: computeStats(),
            items: items.map(i => ({
                appId: i.appId, name: i.name, priority: i.priority || 0,
                addedDate: i.addedTimestamp ? fmtDate(i.addedTimestamp) : null,
                addedTimestamp: i.addedTimestamp || null,
                finalPrice: i.finalPrice, originalPrice: i.originalPrice,
                discountPct: i.discountPct, isFree: i.isFree,
                isEarlyAccess: i.isEarlyAccess, isComingSoon: i.isComingSoon,
                releaseDate: i.releaseDate || null, type: i.type || 'game',
                reviewScore: i.reviewScore || null, reviewPercent: i.reviewPercent || null,
                capsule: i.capsule || null, tags: (i.tags || []).map(tg => tg.name),
                platforms: i.platforms || null,
                storeUrl: `https://store.steampowered.com/app/${i.appId}`,
            })),
        };
        downloadBlob(JSON.stringify(data, null, 2), `wishlist_${steamId}_${Date.now()}.json`, 'application/json');
        toast(t('exportSuccess') + ` (${items.length} ${t('games')})`, 'success');
    }

    function downloadBlob(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), CONFIG.BLOB_CLEANUP);
    }

    // ============================================================
    //  面板 UI 构建
    // ============================================================
    function buildPanel() {
        if (document.getElementById('swe-panel')) return;

        const fab = document.createElement('button');
        fab.id = 'swe-fab';
        fab.className = '';
        fab.setAttribute('aria-label', t('tabWishlist'));
        fab.setAttribute('aria-expanded', 'false');
        fab.title = t('tabWishlist');
        document.body.appendChild(fab);
        fab.addEventListener('click', togglePanel);

        const panel = document.createElement('div');
        panel.id = 'swe-panel';
        panel.className = '';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', t('tabWishlist'));
        panel.innerHTML = `
            <div class="swe-header">
                <div class="swe-title">
                    <span class="swe-title-text">Steam ${t('tabWishlist')}</span>
                    <span class="swe-title-badge">v${_v}</span>
                </div>
                <div class="swe-header-actions">
                    <button class="swe-icon-btn" id="swe-load-btn" title="${t('loadAll')}" aria-label="${t('loadAll')}">${ICONS.refresh}</button>
                    <button class="swe-icon-btn" id="swe-export-csv-btn" title="${t('exportCSV')}" aria-label="${t('exportCSV')}">${ICONS.barChart}</button>
                    <button class="swe-icon-btn" id="swe-export-json-btn" title="${t('exportJSON')}" aria-label="${t('exportJSON')}">${ICONS.download}</button>
                    <button class="swe-icon-btn" id="swe-clear-cache-btn" title="${t('clearCache')}" aria-label="${t('clearCache')}">${ICONS.trash}</button>
                    <button class="swe-icon-btn" id="swe-close-btn" title="${t('closeBtn')}" aria-label="${t('closeBtn')}">${ICONS.close}</button>
                </div>
            </div>
            <div class="swe-tabs" role="tablist">
                <button class="swe-tab ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview" role="tab" aria-selected="${activeTab === 'overview'}">${ICONS.dashboard} ${t('tabOverview')}</button>
                <button class="swe-tab ${activeTab === 'wishlist' ? 'active' : ''}" data-tab="wishlist" role="tab" aria-selected="${activeTab === 'wishlist'}">${ICONS.grid} ${t('tabWishlist')}</button>
                <button class="swe-tab ${activeTab === 'analytics' ? 'active' : ''}" data-tab="analytics" role="tab" aria-selected="${activeTab === 'analytics'}">${ICONS.barChart} ${t('tabAnalytics')}</button>
                <button class="swe-tab ${activeTab === 'trends' ? 'active' : ''}" data-tab="trends" role="tab" aria-selected="${activeTab === 'trends'}">${ICONS.trend} ${t('tabTrends')}</button>
            </div>
            <div class="swe-body" id="swe-body"></div>
            <div class="swe-progress-overlay" id="swe-progress-overlay">
                <div class="swe-progress-text" id="swe-progress-text"></div>
                <div class="swe-progress-bar"><div class="swe-progress-fill" id="swe-progress-fill" style="width:0%"></div></div>
            </div>
        `;
        document.body.appendChild(panel);

        document.getElementById('swe-load-btn').addEventListener('click', loadAllWishlist);
        document.getElementById('swe-export-csv-btn').addEventListener('click', exportCSV);
        document.getElementById('swe-export-json-btn').addEventListener('click', exportJSON);
        document.getElementById('swe-clear-cache-btn').addEventListener('click', async () => {
            if (!confirm(t('clearCacheConfirm'))) return;
            await clearCacheDB();
            localStorage.removeItem(CACHE_KEYS.FP);
            localStorage.removeItem(CACHE_KEYS.META);
            localStorage.removeItem(CACHE_KEYS.VERSION);
            state.items = [];
            state.filtered = [];
            state.allLoaded = false;
            cachedStats = null;
            toast(t('clearCache'), 'info');
            renderActiveTab();
            updateLoadBtn();
        });
        document.getElementById('swe-close-btn').addEventListener('click', togglePanel);

        document.querySelectorAll('.swe-tab').forEach(tab => {
            tab.addEventListener('click', () => switchTab(tab.dataset.tab));
        });

        renderActiveTab();
        updateLoadBtn();

        // 绑定图片错误事件委托（封面 fallback 链处理）
        bindImgErrorHandler();

        // v2.3.26: 在导航栏"客服"右侧添加"游戏库"菜单入口
        addGameLibraryNavEntry();
    }

    // v2.3.26: 添加游戏库导航菜单入口
    function addGameLibraryNavEntry() {
        // 如果游戏库展示脚本已创建导航入口，则不重复创建
        if (document.querySelector('.sglv-fab')) return;
        const navLabel = locale === 'en' ? 'Game Library' : '游戏库';
        const entry = document.createElement('a');
        entry.className = 'menuitem swe-nav-entry';
        entry.href = 'https://store.steampowered.com/';
        entry.title = navLabel;
        entry.innerHTML = `${ICONS.grid}<span>${navLabel}</span>`;
        const supernav = document.querySelector('.supernav_container');
        if (supernav) {
            const helpLink = supernav.querySelector('a.menuitem[href*="help.steampowered.com"]')
                || Array.from(supernav.querySelectorAll('a.menuitem')).pop();
            if (helpLink) helpLink.after(entry);
            else supernav.appendChild(entry);
        }
    }

    function togglePanel() {
        panelOpen = !panelOpen;
        const panel = document.getElementById('swe-panel');
        const fab = document.getElementById('swe-fab');
        if (!panel || !fab) return;
        if (panelOpen) {
            panel.classList.add('swe-open');
            fab.classList.add('swe-open');
            fab.setAttribute('aria-expanded', 'true');
            if (!state.allLoaded && state.items.length === 0) {
                const cached = loadCachedItems();
                cached.then(result => {
                    if (result.items && result.items.length > 0) {
                        state.items = result.items;
                        state.allLoaded = !result.expired;
                        invalidateStats();
                        applyFilters();
                    } else {
                        loadAllWishlist();
                    }
                });
            }
        } else {
            panel.classList.remove('swe-open');
            fab.classList.remove('swe-open');
            fab.setAttribute('aria-expanded', 'false');
        }
    }

    function switchTab(tab) {
        if (activeTab === tab) return;
        activeTab = tab;
        document.querySelectorAll('.swe-tab').forEach(t => {
            const isActive = t.dataset.tab === tab;
            t.classList.toggle('active', isActive);
            t.setAttribute('aria-selected', isActive);
        });
        state.page = 1;
        renderActiveTab();
    }

    // ============================================================
    //  键盘快捷键
    // ============================================================
    function setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && panelOpen) {
                togglePanel();
                return;
            }
            if (e.ctrlKey || e.metaKey) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
            if (e.key === '1' && panelOpen) switchTab('overview');
            else if (e.key === '2' && panelOpen) switchTab('wishlist');
            else if (e.key === '3' && panelOpen) switchTab('analytics');
            else if (e.key === '4' && panelOpen) switchTab('trends');
        });
    }

    // ============================================================
    //  初始化
    // ============================================================
    function detectSteamId() {
        const m = window.location.pathname.match(/wishlist\/(?:profiles\/(\d+)|id\/([^/]+))/);
        if (m) {
            if (m[1]) steamId = m[1];
            else if (m[2]) steamId = m[2];
        }
        return steamId;
    }

    async function tryAutoLoadCache() {
        try {
            const cached = await loadCachedItems();
            if (cached.items && cached.items.length > 0) {
                state.items = cached.items;
                state.allLoaded = !cached.expired;
                invalidateStats();
                applyFilters();
                if (!cached.expired) {
                    toast(t('cacheRestored', { count: cached.items.length }), 'info');
                } else {
                    toast(t('cacheExpired'), 'warning');
                }
            }
        } catch (e) {
            console.warn('[SWE] auto load cache failed:', e);
        }
    }

    function init() {
        if (isInitialized) return;
        isInitialized = true;
        locale = detectLang();
        detectSteamId();

        GM_addStyle(CSS);

        setTimeout(() => {
            // 检测用户货币（Steam 钱包货币 / 国家码 / 头部钱包余额 / SSR 价格 / URL cc / lang）
            try {
                const detected = detectUserCurrency();
                state.currency = detected.cur;
                state.currencySource = detected.source;
                console.log(`[SWE] currency: ${state.currency.id} (${state.currencySource})`);
            } catch (e) { console.warn('[SWE] init currency detect failed:', e); }

            buildPanel();
            setupKeyboardShortcuts();
            tryAutoLoadCache();
        }, CONFIG.INIT_DELAY);
    }

    // ============================================================
    //  启动
    // ============================================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
