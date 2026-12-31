// ==UserScript==
// @name         Steam 愿望单分析增强
// @name:en      Steam Wishlist Sidebar
// @namespace    https://github.com/steamplus-kit/steam-badge-atlas
// @version      1.19.1
// @description  打开 Steam 愿望单，右侧滑出分析面板：谁在打折、谁到了史低、哪些即将发售，一屏看完。封面、横版、列表随意切换，中文 / 拼音 / 英文都能搜，或导出 CSV / JSON。侧边栏里可以选区比价，把各区现价折成账户区货币，并筛出比本区便宜或正在打折的游戏。还有特卖日程、跨区送礼比价、进包次数。入手时机建议可填自己的 AI Key。安装后打开任意愿望单，点屏幕右缘即可试用。汇率多接口轮询 + 本地快照兜底，接口挂掉也不影响把外币折成账户区货币。还可一键把愿望单项加入购物车或暂存箱（与「Steam 购物车增强」联动）。v1.17 决策卡：史低扫描后按「买 / 可入 / 观望 / 等一等」四档给结论，汇总条直接算出等到史低还能省多少，一键复制可晒单的文本战报。v1.19 分类标签视图：按 Steam 社区标签浏览愿望单，支持多选标签「任一匹配 / 同时包含」、标签搜索，并给出命中数量、总价值、均价、折扣率等标签分析。
// @description:en Open a Steam wishlist and a side panel slides in: what is on sale, what hit its historic low, and what is releasing soon, on one screen. Switch cover, wide-cover, or list view, search in Chinese, pinyin, or English, or export CSV/JSON. Compare regions inside the sidebar, convert every price into your account currency, and filter games that are cheaper or discounted abroad. Also includes the sale calendar, cross-region gift prices, bundle counts, and multi-source exchange rates with a local snapshot fallback. Add items straight to the cart or a shared shelf (works with Steam Cart Enhanced); buy-timing notes can use your own AI key. v1.17 decision card: after a low scan every item is graded buy / ok / hold / wait, the bar shows how much more you'd save at lows, and one click copies a shareable text report. v1.19 category tag view: browse the wishlist by Steam community tags with multi-select any/all matching, tag search and per-tag analysis (hits, total value, avg price, discount rate). After installing, open any wishlist and click the tab on the right edge.
// @match        https://store.steampowered.com/wishlist/id/*
// @match        https://store.steampowered.com/wishlist/profiles/*
// @match        https://store.steampowered.com/wishlistnew/id/*
// @match        https://store.steampowered.com/wishlistnew/profiles/*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%238b5cf6'/%3E%3Cstop offset='0.5' stop-color='%233b82f6'/%3E%3Cstop offset='1' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M32 10L51 21V43L32 54L13 43V21Z' fill='none' stroke='%23fff' stroke-width='2' opacity='0.35'/%3E%3Cpath d='M32 42C32 42 23 35.5 23 28C23 24 26 21.5 29.5 21.5C31 21.5 31.5 22 32 23C32.5 22 33 21.5 34.5 21.5C38 21.5 41 24 41 28C41 35.5 32 42 32 42Z' fill='%23fff'/%3E%3C/svg%3E
// @grant        GM_addStyle
// @grant        GM_info
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_cookie
// @grant        unsafeWindow
// @connect      store.steampowered.com
// @connect      steamcommunity.com
// @connect      api.steampowered.com
// @connect      api.deepseek.com
// @connect      api.openai.com
// @connect      api.isthereanydeal.com
// @connect      isthereanydeal.com
// @connect      api.cheapshark.com
// @connect      cheapshark.com
// @connect      api.enhancedsteam.com
// @connect      enhancedsteam.com
// @connect      augmentedsteam.com
// @connect      api.augmentedsteam.com
// @connect      open.er-api.com
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @connect      steamdb.info
// @connect      bartervg.com
// @connect      steamdb.keylol.com
// @connect      cdn.steam.tools
// @require https://update.greasyfork.org/scripts/590084/1909121/SGLV%20App%20Detail%20Library.js
// @require https://update.greasyfork.org/scripts/590086/1895071/SGLV%20%E6%8B%BC%E9%9F%B3%E5%AD%97%E5%BA%93%20%28Library%29.js
// @run-at       document-idle
// @license      MIT
// @downloadURL https://update.greasyfork.org/scripts/588431/Steam%20%E6%84%BF%E6%9C%9B%E5%8D%95%E4%BE%A7%E8%BE%B9%E6%A0%8F.user.js
// @updateURL https://update.greasyfork.org/scripts/588431/Steam%20%E6%84%BF%E6%9C%9B%E5%8D%95%E4%BE%A7%E8%BE%B9%E6%A0%8F.meta.js
// ==/UserScript==

(function () {
    'use strict';

    // 商店页里的 iframe 也会命中 @match。入口只能挂在顶层页面，否则按钮画进看不到的框架里。
    if (window.top !== window.self) return;

    // v1.4.31 修复「双展开按钮」：同一页面只允许一个实例。
    // 脚本猫软导航重注入 / 开发版与安装版同时启用时，第二个实例会再挂一个 #swe-fab，
    // 而 togglePanel 只移动文档里第一个 FAB，原位按钮就残留成第二个展开入口。
    const _sweWin = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (_sweWin.__SWE_SIDEBAR_LOADED__) return;
    _sweWin.__SWE_SIDEBAR_LOADED__ = true;

    const _v = typeof GM_info !== 'undefined' ? GM_info.script.version : 'unknown';
    console.log(`%c[SWE] v${_v} 愿望单侧边栏面板已启动`, 'color:#a78bfa;font-weight:bold;font-size:13px');

    // ============================================================
    //  配置
    // ============================================================
    const CONFIG = {
        API_DELAY: 200,
        // v1.4.19: 1500ms ≈ 200次/5分钟，Steam appdetails 按 IP 限流的观测安全边界；
        // 原值 250ms + 3 并发 ≈ 1650次/5分钟，超速 8 倍必然触发 429
        APPDETAILS_DELAY: 1500,
        DEBOUNCE: 200,
        FETCH_TIMEOUT: 20000,
        BLOB_CLEANUP: 500,
        ANIMATION_DURATION: 300,
        TOAST_DURATION: 3000,
        ITEMS_PER_PAGE: 48,
        MAX_PAGES: 300,
        PAGE_DELAY: 100,
        CACHE_TTL: 7 * 24 * 60 * 60 * 1000,
        CACHE_VERSION: '2.3.26',
        BATCH_SIZE: 25,
        PANEL_WIDTH: 720,
        ITEMS_PER_PAGE_CARD: 16,
        ITEMS_PER_PAGE_LIST: 30,
        ITEMS_PER_PAGE_COVER: 24,
        // v1.1.0 愿望单增强
        STEAM_WORKERS: 3,              // Steam API 并发 worker 数
        STEAM_REQ_INTERVAL: 1000,      // Steam API 请求间隔（毫秒）
        PRICEHIST_WORKERS: 3,          // 价格历史并发 worker 数
        PRICEHIST_REQ_INTERVAL: 300,   // 价格历史请求间隔（毫秒）
        PRICEHIST_CACHE_TTL: 6 * 60 * 60 * 1000,   // 价格历史缓存 6 小时
        OWNERSHIP_CACHE_TTL: 7 * 24 * 60 * 60 * 1000, // 拥有状态缓存 7 天
        FX_CACHE_TTL: 60 * 60 * 1000,  // 汇率缓存 1 小时
        BATCH_REMOVE_DELAY: 800,       // 批量移除每项间隔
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

    // ============================================================
    //  SVG 图标
    // ============================================================
    const _S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    const _F = 'fill="currentColor" stroke="none"';
    const _D = 'fill="currentColor" fill-opacity="0.22"';
    const ICONS = {
        // 视图模式
        grid: `<svg ${_S}><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>`,
        list: `<svg ${_S}><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="3.5" cy="6" r="1.3" ${_F}/><circle cx="3.5" cy="12" r="1.3" ${_F}/><circle cx="3.5" cy="18" r="1.3" ${_F}/></svg>`,
        coverGrid: `<svg ${_S}><rect x="2" y="4" width="20" height="5" rx="1.5"/><rect x="2" y="10" width="20" height="5" rx="1.5"/><rect x="2" y="16" width="20" height="5" rx="1.5"/></svg>`,
        // 操作按钮
        close: `<svg ${_S}><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>`,
        settings: `<svg ${_S}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
        refresh: `<svg ${_S}><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`,
        trend: `<svg ${_S}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
        barChart: `<svg ${_S}><rect x="4" y="12" width="4" height="8" rx="1" ${_D}/><rect x="10" y="8" width="4" height="12" rx="1" ${_D} fill-opacity="0.4"/><rect x="16" y="4" width="4" height="16" rx="1" ${_D} fill-opacity="0.6"/></svg>`,
        clock: `<svg ${_S}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
        heart: `<svg ${_S}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" ${_F}/></svg>`,
        dollar: `<svg ${_S}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
        tag: `<svg ${_S}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5" ${_F}/></svg>`,
        filter: `<svg ${_S}><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>`, // v1.19.0 标签视图
        gift: `<svg ${_S}><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9"/><line x1="12" y1="8" x2="12" y2="21"/><path d="M12 8C12 8 10 3 7.5 3S5 8 12 8z"/><path d="M12 8c0 0 2-5 4.5-5S19 8 12 8z"/></svg>`,
        calendar: `<svg ${_S}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
        download: `<svg ${_S}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
        trash: `<svg ${_S}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`,
        dashboard: `<svg ${_S}><rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><rect x="3" y="17" width="8" height="4" rx="1.5"/></svg>`,
        fire: `<svg ${_S}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" ${_D}/></svg>`,
        search: `<svg ${_S}><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>`,
        chevronLeft: `<svg ${_S}><polyline points="15 6 9 12 15 18"/></svg>`,
        chevronRight: `<svg ${_S}><polyline points="9 6 15 12 9 18"/></svg>`,
        // 核心功能
        sparkles: `<svg ${_S}><path d="M12 3l1.5 5L19 9.5l-5.5 1.5L12 16l-1.5-5L5 9.5l5.5-1.5L12 3z" ${_F}/><path d="M19 13l.75 2.5L22 16l-2.5.75L19 19l-.75-2.5L16 16l2.5-.75L19 13z" ${_F}/></svg>`,
        gamepad: `<svg ${_S}><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><circle cx="15" cy="12" r="1" ${_F}/><circle cx="18" cy="10" r="1" ${_F}/></svg>`,
        star: `<svg ${_S}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" ${_F}/></svg>`,
        trophy: `<svg ${_S}><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a2 2 0 0 0 0 4h3"/><path d="M17 6h3a2 2 0 0 1 0 4h-3"/><path d="M12 14v4"/><path d="M8 22h8"/><path d="M9 18h6"/></svg>`,
        // v1.1.0 愿望单增强图标
        checkSquare: `<svg ${_S}><rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12 11 15 16 9"/></svg>`,
        square: `<svg ${_S}><rect x="3" y="3" width="18" height="18" rx="3"/></svg>`,
        checkDouble: `<svg ${_S}><path d="M2 12l4 4L16 6"/><path d="M10 16l1 1L22 6"/></svg>`,
        layers: `<svg ${_S}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
        trending: `<svg ${_S}><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
        userCheck: `<svg ${_S}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>`,
        // v1.2.0 史低分析图标
        target: `<svg ${_S}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" ${_F}/></svg>`,
        zap: `<svg ${_S}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" ${_F}/></svg>`,
        brain: `<svg ${_S}><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>`,
        history: `<svg ${_S}><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`,
        percent: `<svg ${_S}><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`,
        megaphone: `<svg ${_S}><path d="M3 11l14-7v16L3 13z"/><path d="M3 11v2a1 1 0 0 0 1 1h2l1-3-1-3H4a1 1 0 0 0-1 1z"/><path d="M17 8a3 3 0 0 1 0 8"/><path d="M21 6a6 6 0 0 1 0 12" ${_F} fill-opacity="0.2"/></svg>`,
        // v1.4.7 愿望单截图
        // v1.5.0: camera 图标随截图功能一起移除；管理入口复用 trash 图标
        // v1.4.28 购物车联动
        cart: `<svg ${_S}><circle cx="9" cy="21" r="1.4" ${_F}/><circle cx="19" cy="21" r="1.4" ${_F}/><path d="M2.5 3h2.3l2.5 12.2a1.6 1.6 0 0 0 1.6 1.3h9a1.6 1.6 0 0 0 1.6-1.3L21.6 7.5H6.2"/></svg>`,
        archive: `<svg ${_S}><rect x="2.5" y="4" width="19" height="4.5" rx="1.2"/><path d="M4.5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V8.5"/><path d="M10 12.5h4"/></svg>`,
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
    /* v1.13.0 触屏命中面积：24px 竖条在手指下太窄（Steam 愿望单在手机上很常用），
       粗指针设备加宽到 36px 并加高，高度仍居中不挡内容 */
    @media (pointer: coarse) {
        #swe-fab { width: 36px !important; height: 96px !important; }
    }
    /* v1.13.0 窄屏汇总条：金额段允许换行，扫描范围独占一行，操作按钮不压缩 */
    @media (max-width: 520px) {
        .swe-hl-bar { gap: 6px 8px; padding: 6px 8px; }
        .swe-hl-seg { flex: 1 1 auto; }
        .swe-hl-actions { flex: 1 1 100%; }
        .swe-hl-actions .swe-btn { flex: 1 1 0; justify-content: center; }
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
        overflow: visible;  /* v1.3.0: 改为 visible 以允许搜索下拉浮层溢出 */
        gap: 8px;
    }
    .swe-title {
        font-size: 15px;
        font-weight: 700;
        color: #fff;
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex: 0 1 auto;  /* v1.3.0: 不主动扩展，给搜索框留空间 */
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
    /* v1.3.1 导出下拉菜单 */
    .swe-export-wrap { position: relative; flex-shrink: 0; }
    .swe-export-pop {
        position: absolute; top: calc(100% + 6px); right: 0;
        min-width: 140px; background: var(--swe-bg-solid);
        border: 1px solid rgba(139, 92, 246, 0.25); border-radius: var(--swe-radius-sm);
        box-shadow: 0 8px 24px rgba(0,0,0,0.5); z-index: 1001; padding: 4px 0;
        visibility: hidden; opacity: 0; transform: translateY(-6px);
        transition: visibility 0.16s, opacity 0.16s, transform 0.16s;
    }
    .swe-export-pop.show { visibility: visible; opacity: 1; transform: translateY(0); }
    .swe-export-opt {
        display: flex; align-items: center; gap: 6px; padding: 7px 12px;
        font-size: 12px; color: var(--swe-text); cursor: pointer; white-space: nowrap;
        transition: background 0.12s;
    }
    .swe-export-opt:hover { background: rgba(139, 92, 246, 0.14); }
    .swe-export-opt svg { width: 13px; height: 13px; color: var(--swe-text-2); flex-shrink: 0; }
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
    /* v1.1.7: 增加 Firefox 滚动条兼容(scrollbar-width/scrollbar-color) +
       overscroll-behavior: contain 防止滚动穿透到页面 */
    .swe-content { flex: 1; overflow-y: auto; padding: 10px 14px 14px; min-height: 0; scroll-behavior: smooth; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(139, 92, 246, 0.3) transparent; }
    .swe-content::-webkit-scrollbar { width: 6px; }
    .swe-content::-webkit-scrollbar-track { background: transparent; }
    .swe-content::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-content::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, 0.35); }
    .swe-content::-webkit-scrollbar-corner { background: transparent; }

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
    .swe-btn svg { width: 14px; height: 14px; flex-shrink: 0; }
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
    /* v1.2.2: KPI 区域固定在滚动容器外部，彻底解决内容穿透问题 */
    .swe-overview-kpi-header {
        flex-shrink: 0;
        background: var(--swe-bg-solid);
        padding: 8px 14px 10px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4), 0 1px 0 rgba(139, 92, 246, 0.08);
        position: relative;
        z-index: 20;
    }
    .swe-overview-kpis {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 8px;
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
        position: relative;
        z-index: 1;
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

    /* v1.2.2 价值构成 + 状态分布 左右分栏布局 */
    .swe-overview-duo {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        align-items: stretch;
    }
    @media (max-width: 600px) {
        .swe-overview-duo { grid-template-columns: 1fr; }
    }
    .swe-overview-duo .swe-overview-card {
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
    }
    .swe-overview-duo .swe-overview-value { gap: 8px; padding: 2px 0 0; flex: 1; }
    .swe-overview-duo .swe-overview-donut-center-wrap svg { width: 120px; height: 120px; }
    .swe-overview-duo .swe-overview-legend-bottom { gap: 8px; padding-top: 3px; }
    .swe-overview-duo .swe-overview-legend-item { font-size: 10px; padding: 2px 3px; gap: 4px; }
    .swe-overview-duo .swe-overview-legend-dot { width: 7px; height: 7px; }
    /* 状态分布柱状图自动填充卡片高度，消除底部空白 */
    .swe-overview-duo .swe-overview-bars { gap: 5px; flex: 1; justify-content: center; }
    .swe-overview-duo .swe-overview-bar-row { gap: 6px; padding: 3px 0; }
    .swe-overview-duo .swe-overview-bar-lbl { width: 48px; font-size: 10px; }
    .swe-overview-duo .swe-overview-bar-track { height: 22px; }
    .swe-overview-duo .swe-overview-bar-val { width: 28px; font-size: 10px; }
    .swe-overview-duo .swe-overview-card-title { font-size: 11.5px; margin-bottom: 8px; }
    .swe-overview-duo .swe-overview-donut-val { font-size: 12px; }
    .swe-overview-duo .swe-overview-donut-lbl { font-size: 8.5px; }

    /* v1.2.2 大作夙愿栏目 */
    .swe-aaa-list { display: flex; flex-direction: column; gap: 5px; }
    .swe-aaa-item {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 7px 9px;
        background: rgba(255, 255, 255, 0.025);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 7px;
        text-decoration: none;
        transition: background 0.15s, border-color 0.15s, transform 0.15s;
    }
    .swe-aaa-item:hover { background: rgba(139, 92, 246, 0.08); border-color: rgba(139, 92, 246, 0.25); transform: translateX(2px); }
    .swe-aaa-poster {
        width: 56px;
        height: 26px;
        border-radius: 4px;
        object-fit: cover;
        flex-shrink: 0;
        background: rgba(255,255,255,0.04);
    }
    .swe-aaa-body { flex: 1; min-width: 0; }
    .swe-aaa-name {
        font-size: 11.5px;
        font-weight: 600;
        color: #f1f5f9;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.3;
    }
    .swe-aaa-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 2px;
        font-size: 10px;
        color: var(--swe-text-2);
    }
    .swe-aaa-date { color: #60a5fa; font-weight: 500; }
    .swe-aaa-price { color: #10b981; font-weight: 600; font-variant-numeric: tabular-nums; }
    .swe-aaa-badge {
        font-size: 9px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 8px;
        flex-shrink: 0;
        letter-spacing: 0.3px;
    }
    .swe-aaa-badge.soon { background: rgba(96, 165, 250, 0.15); color: #60a5fa; }
    .swe-aaa-badge.owned { background: rgba(16, 185, 129, 0.15); color: #10b981; }
    .swe-aaa-badge.not-owned { background: rgba(244, 63, 94, 0.12); color: #f43f5e; }
    .swe-aaa-empty { padding: 12px 0; text-align: center; font-size: 11px; color: var(--swe-text-2); }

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
        min-width: 0;
        overflow: hidden;
    }
    .swe-section-title > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .swe-section-title > .swe-overview-card-sub { flex-shrink: 0; }
    .swe-section-title svg { width: 14px; height: 14px; color: var(--swe-accent); flex-shrink: 0; }

    /* ====== 热力图（v1.0.4 按年绘制） ====== */
    .swe-heatmap-block { display: flex; flex-direction: column; gap: 8px; }
    .swe-hm-year-filter { flex-wrap: wrap; width: fit-content; max-width: 100%; }
    .swe-heatmap-body { min-height: 0; }
    .swe-heatmap-scroll { overflow-x: auto; overflow-y: hidden; border-radius: 6px; padding-bottom: 4px; }
    .swe-heatmap-scroll::-webkit-scrollbar { height: 6px; }
    .swe-heatmap-scroll::-webkit-scrollbar-track { background: transparent; }
    .swe-heatmap-scroll::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-heatmap-scroll::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, 0.35); }
    .swe-heatmap-footer {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; flex-wrap: wrap; margin-top: 8px;
    }
    .swe-heatmap-summary {
        display: flex; gap: 12px; flex-wrap: wrap;
        font-size: 11px; color: var(--swe-text-2);
    }
    .swe-heatmap-summary b { color: var(--swe-text); font-weight: 700; font-variant-numeric: tabular-nums; }
    .swe-heatmap-range { font-variant-numeric: tabular-nums; }
    .swe-heatmap-legend {
        display: flex; align-items: center; gap: 4px; flex-shrink: 0;
        font-size: 10px; color: var(--swe-text-2);
    }
    .swe-heatmap-legend .swatch { width: 11px; height: 11px; border-radius: 2px; display: inline-block; }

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
    /* v1.1.7: 移除 overflow-x: hidden——根据 CSS 规范，overflow-x:hidden 会让
       overflow-y 从 visible 计算为 auto，使本元素成为潜在滚动容器，
       在卡片间隙(gap)区域拦截滚轮事件不冒泡到 .swe-content，导致"非卡片处不可滚动"。
       子元素已有 min-width:0 + overflow:hidden，足以防止水平溢出。 */
    .swe-content-analytics {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
        max-width: 100%;
    }
    /* v1.0.7: 修复内容超高时 flex 子项被压缩、溢出内容被后续卡片覆盖——禁止压缩，高度由内容撑开，容器自身滚动 */
    .swe-content-analytics > .swe-section,
    .swe-content-analytics > .swe-analytics-row {
        flex-shrink: 0;
    }
    .swe-analytics-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 14px;
        align-items: stretch;
        min-width: 0;
        max-width: 100%;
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
    /* v1.1.1: 我的类别分布——卡片式（色点+名称+数量+百分比+mini-stats+进度条） */
    .swe-cat-list { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .swe-cat-card { padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); min-width: 0; overflow: hidden; }
    .swe-cat-header { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; min-width: 0; }
    .swe-cat-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--cat-color, #8b5cf6); flex-shrink: 0; }
    .swe-cat-name { flex: 1; font-size: 12px; font-weight: 600; color: var(--swe-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .swe-cat-count { font-size: 13px; font-weight: 700; color: var(--swe-accent); flex-shrink: 0; }
    .swe-cat-pct { font-size: 10px; color: var(--swe-text-2); font-weight: 500; margin-left: 3px; }
    .swe-cat-stats { display: flex; gap: 8px; margin-bottom: 4px; flex-wrap: wrap; min-width: 0; }
    .swe-cat-stat { font-size: 10px; color: var(--swe-text-2); display: flex; align-items: center; gap: 2px; white-space: nowrap; flex-shrink: 0; }
    .swe-cat-stat svg { width: 11px; height: 11px; opacity: 0.7; }
    .swe-cat-bar-track { height: 3px; border-radius: 2px; background: rgba(255,255,255,0.06); overflow: hidden; }
    .swe-cat-bar-fill { height: 100%; border-radius: 2px; transition: width 0.3s ease; }
    /* v1.1.1: 愿望单类别视图——左右分栏 */
    .swe-cat-view { display: flex; gap: 12px; min-height: 400px; }
    .swe-cat-sidebar { width: 200px; flex-shrink: 0; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; max-height: 70vh; }
    .swe-cat-side-item { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-radius: 8px; cursor: pointer; font-size: 12px; color: var(--swe-text); border: 1px solid transparent; transition: all 0.15s; }
    .swe-cat-side-item:hover { background: rgba(255,255,255,0.05); }
    .swe-cat-side-item.active { background: rgba(139,92,246,0.12); border-color: rgba(139,92,246,0.3); color: var(--swe-accent); font-weight: 600; }
    .swe-cat-side-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .swe-cat-side-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-cat-side-count { font-size: 11px; color: var(--swe-text-2); flex-shrink: 0; }
    .swe-cat-main { flex: 1; min-width: 0; }
    .swe-cat-main-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .swe-cat-main-title { font-size: 14px; font-weight: 700; color: var(--swe-text); display: flex; align-items: center; gap: 6px; flex-shrink: 0; white-space: nowrap; }
    .swe-cat-main-stats { font-size: 11px; color: var(--swe-text-2); display: flex; gap: 12px; }
    /* v1.19.0: 分类标签视图（社区标签筛选 + 标签分析） */
    .swe-tag-side-head { display: flex; flex-direction: column; gap: 6px; padding-bottom: 8px; margin-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,0.06); position: sticky; top: 0; background: rgba(13,18,35,0.96); z-index: 1; }
    .swe-tag-side-title { display: flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700; color: var(--swe-text); }
    .swe-tag-side-title svg { width: 13px; height: 13px; color: var(--swe-accent-cyan); flex-shrink: 0; }
    .swe-tag-coverage { margin-left: auto; font-size: 10px; font-weight: 500; color: var(--swe-text-2); white-space: nowrap; }
    .swe-tag-search { width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); color: var(--swe-text); outline: none; }
    .swe-tag-search:focus { border-color: var(--swe-border-focus); }
    .swe-tag-match { display: flex; gap: 4px; flex-wrap: wrap; }
    .swe-tag-match-btn { padding: 3px 8px; font-size: 11px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: var(--swe-text-2); cursor: pointer; }
    .swe-tag-match-btn.active { background: rgba(139,92,246,0.16); border-color: rgba(139,92,246,0.4); color: var(--swe-accent); font-weight: 600; }
    .swe-tag-match-btn.swe-tag-clear-btn { margin-left: auto; color: var(--swe-amber); border-color: rgba(251,191,36,0.3); }
    .swe-tag-retry-row { display: flex; }
    .swe-tag-retry-btn { font-size: 11px; padding: 3px 8px; border-radius: 6px; border: 1px solid rgba(251,191,36,0.35); background: rgba(251,191,36,0.1); color: var(--swe-amber); cursor: pointer; }
    .swe-tag-sidebar .swe-tag-item.active { background: rgba(6,182,212,0.14); border-color: rgba(6,182,212,0.35); color: #22d3ee; }
    .swe-tag-sidebar .swe-tag-all.active { background: rgba(139,92,246,0.12); border-color: rgba(139,92,246,0.3); color: var(--swe-accent); font-weight: 600; }
    .swe-tag-analysis { padding: 10px 12px; margin-bottom: 10px; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
    .swe-tag-analysis-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: var(--swe-text); margin-bottom: 8px; }
    .swe-tag-analysis-title svg { width: 13px; height: 13px; color: var(--swe-accent-cyan); flex-shrink: 0; }
    .swe-tag-analysis-sub { margin-left: auto; font-size: 10px; font-weight: 500; color: var(--swe-text-2); }
    .swe-tag-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 6px; }
    .swe-tag-kpi { padding: 6px 8px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .swe-tag-kpi-v { font-size: 13px; font-weight: 700; color: var(--swe-text-bright); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-tag-kpi-l { font-size: 10px; color: var(--swe-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-tag-hint { font-size: 11px; color: var(--swe-text-2); margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
    .swe-tag-hint svg { width: 13px; height: 13px; color: var(--swe-accent-cyan); flex-shrink: 0; }
    /* v1.1.2: 类别分布全宽两栏（左柱状图 + 右环形图） */
    /* v1.1.3: 修复柱状图宽度超出（minmax(0, ...) 防止内容撑开网格） + 左右分栏顶部对齐（align-items: flex-start） + 右侧图例强制单列避免再次撑开 */
    /* v1.1.6: 左右栏比例改为 1:1 与上方 swe-analytics-row 对齐；gap 统一 14px；
              右侧 donut 增大至 140px 填充空间；图例双列适配更宽右栏 */
    .swe-cat-dual-section { width: 100%; box-sizing: border-box; margin-top: 0; padding: 16px 18px 18px; border-radius: var(--swe-radius); background: var(--swe-card-bg); border: 1px solid var(--swe-border); overflow: hidden; }
    .swe-cat-dual-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; align-items: stretch; min-width: 0; }
    .swe-cat-dual-left { min-width: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: center; }
    .swe-cat-dual-right { min-width: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; padding-top: 0; }
    .swe-cat-dual-right .swe-az-donut-wrap { max-width: 100%; overflow: hidden; height: 100%; justify-content: center; gap: 12px; }
    .swe-cat-dual-right .swe-az-donut { width: 140px; height: 140px; }
    .swe-cat-dual-right .swe-az-donut-val { font-size: 24px; }
    .swe-cat-dual-right .swe-az-legend { max-width: 100%; overflow: hidden; }
    .swe-cat-dual-right .swe-az-legend-lbl { max-width: 100%; }
    .swe-cat-dual-right .swe-az-donut svg { display: block; }
    @media (max-width: 520px) {
        .swe-cat-dual-grid { grid-template-columns: 1fr; }
        .swe-cat-dual-left { justify-content: flex-start; }
    }
    /* v1.0.5: 待上市最近发售提示 */
    .swe-az-upcoming-nearest {
        display: flex; align-items: center; gap: 6px;
        margin-top: 2px; padding: 7px 10px;
        font-size: 11px; color: var(--swe-text-2);
        background: rgba(16, 185, 129, 0.08);
        border: 1px solid rgba(16, 185, 129, 0.2);
        border-radius: 6px;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .swe-az-upcoming-nearest svg { width: 12px; height: 12px; color: #10b981; flex-shrink: 0; }
    .swe-az-upcoming-nearest span { color: var(--swe-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; }

    /* v1.1.3: 待上市游戏——全宽双栏（左柱状图 + 右 Top 5 列表） */
    .swe-upcoming-dual-section { width: 100%; box-sizing: border-box; margin-top: 0; padding: 16px 18px 18px; border-radius: var(--swe-radius); background: var(--swe-card-bg); border: 1px solid var(--swe-border); overflow: hidden; }
    .swe-upcoming-dual-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 18px; align-items: start; min-width: 0; }
    .swe-upcoming-dual-left { min-width: 0; overflow: hidden; }
    .swe-upcoming-dual-right { min-width: 0; overflow: hidden; display: flex; flex-direction: column; gap: 8px; }
    .swe-up-toplist-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: var(--swe-text); padding-bottom: 4px; border-bottom: 1px solid rgba(139, 92, 246, 0.12); }
    .swe-up-toplist-title svg { width: 13px; height: 13px; color: #f97316; flex-shrink: 0; }
    .swe-up-toplist { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
    .swe-up-topitem { display: flex; align-items: center; gap: 8px; padding: 5px 7px; border-radius: 6px; background: rgba(255,255,255,0.025); border: 1px solid transparent; text-decoration: none; color: var(--swe-text); min-width: 0; transition: all 0.18s ease; }
    .swe-up-topitem:hover { background: rgba(139, 92, 246, 0.10); border-color: rgba(139, 92, 246, 0.25); transform: translateX(2px); }
    .swe-up-rank { font-size: 10px; font-weight: 800; color: var(--swe-text-2); width: 14px; text-align: center; flex-shrink: 0; font-variant-numeric: tabular-nums; }
    .swe-up-cover { width: 60px; height: 28px; border-radius: 3px; object-fit: cover; flex-shrink: 0; background: rgba(255,255,255,0.05); }
    .swe-up-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .swe-up-name { font-size: 11.5px; font-weight: 600; color: var(--swe-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-up-meta { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .swe-up-date { font-size: 9.5px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .swe-up-countdown { font-size: 9.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px; margin-left: auto; flex-shrink: 0; font-variant-numeric: tabular-nums; letter-spacing: 0.2px; white-space: nowrap; }
    .swe-up-countdown.hot { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }
    .swe-up-countdown.warm { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .swe-up-countdown.cool { background: rgba(99, 102, 241, 0.15); color: #a5b4fc; border: 1px solid rgba(99, 102, 241, 0.3); }
    .swe-up-countdown.today { background: rgba(16, 185, 129, 0.20); color: #4ade80; border: 1px solid rgba(16, 185, 129, 0.4); animation: swe-pulse-today 2s ease-in-out infinite; }
    .swe-up-countdown.tba { background: rgba(100, 116, 139, 0.20); color: #94a3b8; border: 1px solid rgba(100, 116, 139, 0.3); }
    @keyframes swe-pulse-today { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }

    /* ====== v1.10.0 折扣截止倒计时（卡片 / 封面 / 列表三视图通用） ====== */
    /* 数字定宽 + 不换行：分/时进位时 chip 宽度不跳（借鉴 SWE 的 2ch 定宽槽思路） */
    .swe-disc-end { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0;
        font-size: 9.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px;
        font-variant-numeric: tabular-nums; letter-spacing: 0.2px; white-space: nowrap; }
    .swe-disc-end svg { width: 9px; height: 9px; flex-shrink: 0; }
    .swe-disc-end.hot { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }
    .swe-disc-end.warm { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .swe-disc-end.cool { background: rgba(99, 102, 241, 0.15); color: #a5b4fc; border: 1px solid rgba(99, 102, 241, 0.3); }
    /* ≤24h 脉动提示，和「今天发售」同一套呼吸节奏 */
    .swe-disc-end.hot { animation: swe-pulse-today 2s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) { .swe-disc-end.hot { animation: none; } }

    /* ====== v1.14.0 覆盖度提示条下的「继续补充详情」按钮 ====== */
    .swe-coverage-retry { display: inline-flex; align-items: center; gap: 4px; margin: 0; flex-shrink: 0; white-space: nowrap; }
    .swe-coverage-retry svg { width: 12px; height: 12px; }
    .swe-coverage-retry:disabled { opacity: 0.5; cursor: default; }

    /* ====== v1.11.0 史低汇总条（概览 KPI 头 / 愿望单工具栏下方，滚动容器之外 → 常驻） ====== */
    .swe-hl-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px;
        margin-top: 8px; padding: 6px 10px; border-radius: var(--swe-radius-sm);
        background: rgba(15, 19, 42, 0.55); border: 1px solid rgba(139, 92, 246, 0.12); }
    .swe-hl-segs { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; min-width: 0; }
    .swe-hl-seg { display: inline-flex; align-items: baseline; gap: 4px; white-space: nowrap; }
    .swe-hl-lbl { font-size: 10px; color: var(--swe-text-2); font-weight: 600; }
    /* 金额定宽：扫描过程中数值变化时不抖动 */
    .swe-hl-val { font-size: 12px; font-weight: 700; color: var(--swe-text-bright);
        font-variant-numeric: tabular-nums; }
    .swe-hl-val.hot { color: #f87171; }
    .swe-hl-val.save { color: #4ade80; }
    .swe-hl-scope { font-size: 10px; color: var(--swe-text-2); min-width: 0;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1 1 auto; text-align: right; }
    .swe-hl-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    @media (max-width: 720px) {
        .swe-hl-scope { text-align: left; flex-basis: 100%; }
    }
    @media (max-width: 520px) {
        .swe-upcoming-dual-grid { grid-template-columns: 1fr; }
    }

    /* ====== v1.0.6 设置浮窗 ====== */
    .swe-settings-overlay {
        position: fixed; inset: 0; z-index: 1000010;
        background: rgba(5, 8, 18, 0.72); backdrop-filter: blur(3px);
        display: flex; align-items: center; justify-content: center;
        opacity: 0; visibility: hidden; transition: opacity 0.2s ease, visibility 0.2s;
    }
    .swe-settings-overlay.swe-show { opacity: 1; visibility: visible; }
    .swe-settings-panel {
        width: 420px; max-width: calc(100vw - 40px); max-height: 82vh;
        display: flex; flex-direction: column;
        background: var(--swe-bg-solid); border: 1px solid rgba(139, 92, 246, 0.3);
        border-radius: var(--swe-radius); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
        transform: translateY(8px); transition: transform 0.2s ease;
    }
    .swe-settings-overlay.swe-show .swe-settings-panel { transform: translateY(0); }
    .swe-settings-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 14px 16px; border-bottom: 1px solid rgba(139, 92, 246, 0.15);
        font-size: 14px; font-weight: 700; color: var(--swe-text);
    }
    .swe-settings-header svg { width: 16px; height: 16px; color: var(--swe-accent); vertical-align: -3px; margin-right: 6px; }
    .swe-settings-close {
        width: 28px; height: 28px; border: none; border-radius: 6px; cursor: pointer;
        background: rgba(255, 255, 255, 0.05); color: var(--swe-text-2);
        display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s;
    }
    .swe-settings-close:hover { background: rgba(244, 63, 94, 0.15); color: #fda4af; }
    .swe-settings-close svg { width: 14px; height: 14px; margin: 0; color: inherit; }
    .swe-settings-body { padding: 14px 16px 16px; overflow-y: auto; flex: 1; min-height: 0; }
    .swe-settings-block + .swe-settings-block { margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(139, 92, 246, 0.12); }
    .swe-settings-section-title {
        font-size: 12px; font-weight: 700; color: var(--swe-text);
        display: flex; align-items: center; gap: 6px; margin-bottom: 8px;
    }
    .swe-settings-section-title svg { width: 14px; height: 14px; color: var(--swe-accent); }
    .swe-settings-tip {
        font-size: 11px; color: var(--swe-text-2); line-height: 1.6;
        background: rgba(139, 92, 246, 0.06); border: 1px solid rgba(139, 92, 246, 0.12);
        border-radius: 6px; padding: 8px 10px; margin-bottom: 12px;
    }
    .swe-form-group { margin-bottom: 12px; }
    .swe-form-group label { display: block; font-size: 11px; font-weight: 600; color: var(--swe-text-2); margin-bottom: 4px; }
    .swe-form-input {
        width: 100%; box-sizing: border-box; padding: 8px 10px;
        font-size: 12px; font-family: inherit; color: var(--swe-text);
        background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(139, 92, 246, 0.2);
        border-radius: 6px; outline: none; transition: border-color 0.2s, box-shadow 0.2s;
    }
    .swe-form-input:focus { border-color: var(--swe-border-focus); box-shadow: 0 0 0 2px rgba(102, 192, 244, 0.15); }
    .swe-form-hint { font-size: 10.5px; color: var(--swe-text-2); margin-top: 4px; line-height: 1.5; }
    .swe-form-hint a { color: #c4b5fd; }
    .swe-settings-inline { display: flex; gap: 8px; align-items: center; }
    .swe-settings-inline .swe-form-input { flex: 1; }
    .swe-settings-footer { display: flex; align-items: center; gap: 10px; margin-top: 4px; }
    .swe-settings-status { font-size: 12px; color: #34d399; font-weight: 600; }

    /* ====== v1.0.6 AI 犀利点评 ====== */
    .swe-ai-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .swe-ai-head > .swe-section-title { margin-bottom: 0; }
    .swe-ai-body { margin-top: 10px; }
    .swe-ai-empty {
        display: flex; flex-direction: column; align-items: center; text-align: center;
        padding: 22px 14px; gap: 6px;
    }
    .swe-ai-empty-icon { width: 34px; height: 34px; color: var(--swe-accent); opacity: 0.85; }
    .swe-ai-empty-icon svg { width: 100%; height: 100%; }
    .swe-ai-empty-text { font-size: 13px; font-weight: 700; color: var(--swe-text); }
    .swe-ai-empty-sub { font-size: 11px; color: var(--swe-text-2); line-height: 1.6; max-width: 420px; }
    .swe-ai-warn {
        margin-top: 8px; font-size: 11px; color: #fbbf24;
        background: rgba(251, 191, 36, 0.08); border: 1px solid rgba(251, 191, 36, 0.25);
        border-radius: 6px; padding: 6px 10px;
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center;
    }
    .swe-ai-error { color: #fda4af; }
    .swe-ai-spin { animation: swe-spin 0.9s linear infinite; transform-origin: 50% 50%; }
    .swe-ai-oneliner {
        position: relative; padding: 12px 14px; margin-bottom: 10px;
        font-size: 13px; font-weight: 700; color: #e9d5ff; line-height: 1.6;
        background: linear-gradient(135deg, rgba(139, 92, 246, 0.14), rgba(59, 130, 246, 0.08));
        border: 1px solid rgba(139, 92, 246, 0.3); border-radius: 8px;
        display: flex; gap: 8px; align-items: flex-start;
    }
    .swe-ai-oneliner svg { width: 15px; height: 15px; color: #c4b5fd; flex-shrink: 0; margin-top: 2px; }
    .swe-ai-sec { display: flex; gap: 10px; margin-bottom: 8px; }
    .swe-ai-sec-bar { width: 3px; border-radius: 2px; flex-shrink: 0; }
    .swe-ai-sec-body { flex: 1; min-width: 0; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(139, 92, 246, 0.1); border-radius: 8px; padding: 8px 12px; }
    .swe-ai-sec-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 5px; }
    .swe-ai-sec-title svg { width: 12px; height: 12px; }
    .swe-ai-sec-content { font-size: 12px; color: var(--swe-text); line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
    .swe-ai-truncated {
        font-size: 10.5px; color: #fbbf24; margin-bottom: 8px;
        background: rgba(251, 191, 36, 0.08); border: 1px dashed rgba(251, 191, 36, 0.3);
        border-radius: 6px; padding: 5px 8px;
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
        position: relative;   /* v1.9.0：命中区 <a> / chip 行都靠它做定位上下文 */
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
    /* v1.9.0：卡片根从 <a> 改成 <div> 后，焦点落在命中区 <a> 上，
       用 :focus-within 把焦点环画回整张卡片（:focus-visible 保留给卡片本身） */
    .swe-game-card:focus-visible, .swe-game-card:focus-within { outline: 2px solid var(--swe-border-focus); outline-offset: 2px; }
    .swe-card-img-wrap { position: relative; width: 100%; aspect-ratio: 2/3; overflow: hidden; background: rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center; }
    .swe-card-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .swe-card-img.swe-img-failed { object-fit: contain; padding: 20%; opacity: 0.55; }
    /* v1.4.5: 竖版卡片加载横图（竖版缺失的横版替代）letterbox 完整显示不裁切 */
    .swe-card-img.swe-img-wide { object-fit: contain; background: linear-gradient(160deg, rgba(42, 71, 94, 0.9) 0%, rgba(27, 40, 56, 0.95) 100%); }
    .swe-card-body { padding: 8px 10px; }
    .swe-card-name { font-size: 12px; font-weight: 600; color: #e0e0e0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .swe-card-id-inline { font-size: 10px; color: var(--swe-text-2); margin-left: 5px; font-weight: 400; flex-shrink: 0; }
    /* v1.14.2：价格行固定单行（不再被日期/徽章挤成两行），三行才能跨卡片对齐 */
    .swe-card-meta { display: flex; align-items: center; gap: 5px; flex-wrap: nowrap; overflow: hidden; margin-top: 4px; min-height: 18px; }
    .swe-card-meta > * { flex-shrink: 0; }
    /* 价格历史徽章是唯一允许被压缩的元素：挤不下时让位给价格本身 */
    .swe-card-meta > .swe-ph-slot { flex: 0 1 auto; min-width: 0; overflow: hidden; }
    .swe-card-badge { display: inline-block; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 3px; }
    .swe-card-badge.discount { background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-card-badge.free { background: rgba(99,102,241,0.15); color: #818cf8; }
    .swe-card-badge.ea { background: rgba(251,146,60,0.15); color: #fb923c; }
    .swe-card-badge.soon { background: rgba(96,165,250,0.15); color: #60a5fa; }
    .swe-card-badge.bundle { background: rgba(230,138,0,0.18); color: #e68a00; }
    .swe-card-badge.bundle svg { width: 9px; height: 9px; vertical-align: -1px; margin-right: 2px; }
    .swe-ualow-row td { border-top: 1px dashed rgba(139,92,246,0.3); }
    .swe-ualow-note { font-size: 10px; color: #94a3b8; margin-top: 4px; }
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
    /* v1.14.2：卡片/封面的「加入愿望单日期」行已移除（发售日期改挂封面左下角），样式随之删除 */

    /* ====== 横板封面视图（3列，184/69 宽高比横版胶囊图） ====== */
    .swe-cover-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    @media (max-width: 520px) { .swe-cover-grid { grid-template-columns: repeat(2, 1fr); } }
    .swe-cover-card {
        display: flex; flex-direction: column;
        position: relative;   /* v1.9.0：命中区 <a> / chip 行都靠它做定位上下文 */
        text-decoration: none; color: inherit;
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.08);
        border-radius: var(--swe-radius-sm);
        overflow: hidden;
        transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
        cursor: pointer;
    }
    .swe-cover-card:hover { border-color: rgba(139, 92, 246, 0.3); transform: translateY(-2px); box-shadow: 0 4px 16px rgba(139, 92, 246, 0.15); }
    .swe-cover-card:focus-visible, .swe-cover-card:focus-within { outline: 2px solid var(--swe-border-focus); outline-offset: 2px; }
    .swe-cover-img-wrap { position: relative; width: 100%; aspect-ratio: 184/69; overflow: hidden; background: #0f172a; display: flex; align-items: center; justify-content: center; }
    .swe-cover-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .swe-cover-img.swe-img-failed { object-fit: contain; padding: 10%; opacity: 0.55; }
    .swe-cover-badge-wrap { position: absolute; top: 4px; left: 4px; display: flex; gap: 3px; }
    .swe-cover-rank-badge { position: absolute; top: 4px; right: 4px; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 3px; background: rgba(0,0,0,0.65); color: #c4b5fd; }
    .swe-cover-rank-badge.rank-1 { background: rgba(255,215,0,0.85); color: #1b2838; }
    .swe-cover-rank-badge.rank-2 { background: rgba(192,192,192,0.85); color: #1b2838; }
    .swe-cover-rank-badge.rank-3 { background: rgba(205,127,50,0.85); color: #1b2838; }
    .swe-cover-body { padding: 7px 9px; display: flex; flex-direction: column; gap: 4px; }
    .swe-cover-name { font-size: 12px; font-weight: 600; color: #e0e0e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-cover-meta { display: flex; align-items: center; gap: 5px; flex-wrap: nowrap; overflow: hidden; min-height: 18px; }
    .swe-cover-meta > * { flex-shrink: 0; }
    .swe-cover-meta > .swe-ph-slot { flex: 0 1 auto; min-width: 0; overflow: hidden; }
    .swe-cover-price { font-size: 12px; font-weight: 700; color: #aee435; font-variant-numeric: tabular-nums; }
    .swe-cover-orig { font-size: 10px; color: var(--swe-text-2); text-decoration: line-through; margin-left: 4px; }

    /* ====== 列表视图 ====== */
    .swe-list-view { display: flex; flex-direction: column; gap: 4px; }
    .swe-list-item {
        display: flex;
        align-items: center;
        gap: 10px;
        position: relative;   /* v1.9.0：命中区 <a> / chip 行都靠它做定位上下文 */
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
    .swe-list-item:focus-visible, .swe-list-item:focus-within { outline: 2px solid var(--swe-border-focus); outline-offset: 2px; }
    .swe-list-img { width: 92px; height: 43px; border-radius: 4px; object-fit: cover; flex-shrink: 0; background: rgba(255,255,255,0.05); }
    .swe-list-img.swe-img-failed { object-fit: contain; padding: 8px 14px; opacity: 0.55; }
    .swe-list-info { flex: 1; min-width: 0; }
    .swe-list-name { font-size: 13px; font-weight: 600; color: #e0e0e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-list-meta { font-size: 11px; color: var(--swe-text-2); display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
    .swe-list-price { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    /* v1.3.3 最后更新时间徽章 */
    .swe-update-slot { display: inline; }
    .swe-update-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--swe-text-2); white-space: nowrap; }
    .swe-update-badge svg { width: 10px; height: 10px; opacity: 0.7; flex-shrink: 0; }

    /* ====== v1.9.0：游戏外链 chip（Steam / SteamDB / HLTB） ======
       卡片根已从 <a> 改成 <div>（chip 自己是 <a>，HTML 不允许 <a> 套 <a>），
       「点整卡跳商店」改由铺满的命中区 .swe-game-hit 承担；
       层级：命中区 z-index 2 ＜ 批量勾选 3 ＜ 购物车按钮 4 ＜ chip 行 5。
       v1.14.2：chip 固定单行三等分（不再折行），与名称行 / 价格行一起构成卡片底部三行。 */
    .swe-game-hit { position: absolute; inset: 0; z-index: 2; display: block; color: inherit; text-decoration: none; }
    .swe-game-chips { position: relative; z-index: 5; display: flex; flex-wrap: nowrap; gap: 4px; margin-top: 6px; }
    .swe-game-chips > .swe-game-chip { flex: 1 1 0; min-width: 0; display: block; text-align: center; overflow: hidden; text-overflow: ellipsis; }
    .swe-game-chip {
        display: inline-flex; align-items: center;
        padding: 1px 6px;
        font-size: 10px; line-height: 1.6;
        color: var(--swe-text-2);
        background: rgba(139, 92, 246, 0.10);
        border: 1px solid rgba(139, 92, 246, 0.22);
        border-radius: 3px;
        text-decoration: none;
        white-space: nowrap;
        transition: color 0.15s, background 0.15s, border-color 0.15s;
    }
    .swe-game-chip:hover { color: #c4b5fd; background: rgba(139, 92, 246, 0.22); border-color: rgba(139, 92, 246, 0.55); text-decoration: none; }
    .swe-game-chip:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 1px; }
    /* v1.16.0：卖卡回血 chip（steam.tools 快照折算，非实时） */
    .swe-game-chip--roi {
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.10);
        border-color: rgba(16, 185, 129, 0.30);
        cursor: default;
    }
    .swe-list-info .swe-game-chips { margin-top: 4px; }
    /* 列表视图行宽裕：chip 按内容宽度排，不拉伸 */
    .swe-list-info .swe-game-chips > .swe-game-chip { flex: 0 0 auto; }

    /* ====== v1.14.2：发售日期角标 —— 封面左下角（右下角留给购物车按钮） ======
       pointer-events:none —— 不挡命中区，整卡点击仍直达商店页。 */
    .swe-rel-badge {
        position: absolute; left: 4px; bottom: 4px; z-index: 3;
        display: inline-flex; align-items: center; gap: 3px;
        max-width: calc(100% - 78px);   /* 给右下角购物车按钮留位，长文案不压按钮 */
        padding: 1px 6px; border-radius: 3px;
        font-size: 9.5px; font-weight: 600; line-height: 1.5;
        color: #e5e7eb; background: rgba(0, 0, 0, 0.62);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        pointer-events: none;
    }
    .swe-rel-badge svg { width: 9px; height: 9px; opacity: 0.8; flex-shrink: 0; }
    .swe-rel-badge-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

    /* ====== 分页 ====== */
    .swe-pagination { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px; flex-shrink: 0; }
    .swe-page-info { font-size: 11px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; }

    /* v1.1.0：工具栏右侧快速分页 */
    .swe-quick-pagination {
        display: flex;
        align-items: center;
        gap: 4px;
        margin-left: auto;
        flex-shrink: 0;
        flex-wrap: nowrap;
    }
    .swe-quick-page {
        min-width: 28px;
        padding: 2px 6px !important;
        font-size: 11px !important;
        font-variant-numeric: tabular-nums;
        text-align: center;
    }
    .swe-quick-nav { padding: 2px 4px !important; }
    .swe-quick-ellipsis {
        font-size: 11px;
        color: var(--swe-text-2);
        padding: 0 2px;
        user-select: none;
    }
    .swe-quick-info {
        font-size: 11px;
        color: var(--swe-text-2);
        font-variant-numeric: tabular-nums;
        margin-left: 4px;
        white-space: nowrap;
    }

    /* ====== 空状态 ====== */
    .swe-empty { text-align: center; color: var(--swe-text-2); padding: 40px 20px; font-size: 13px; }

    /* ====== v1.7.0 加载骨架屏：富集期间渐进渲染，统计页骨架空态，面板不再整屏空白 ====== */
    .swe-skel {
        position: relative; overflow: hidden;
        background: rgba(139, 92, 246, 0.08);
        border: 1px solid rgba(139, 92, 246, 0.10);
        border-radius: 8px;
    }
    .swe-skel::after {
        content: ''; position: absolute; inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.14), transparent);
        animation: swe-skel-shimmer 1.4s ease infinite;
    }
    @keyframes swe-skel-shimmer { 100% { transform: translateX(100%); } }
    .swe-skel-kpi { height: 64px; border-radius: 10px; }
    .swe-skel-chart { height: 220px; border-radius: 12px; }
    .swe-skel-card {
        display: flex; flex-direction: column; gap: 6px; padding: 8px;
        background: var(--swe-bg-card);
        border: 1px solid rgba(139, 92, 246, 0.08);
        border-radius: 10px;
    }
    .swe-skel-cover { aspect-ratio: 460 / 215; }
    .swe-skel-cover-v { aspect-ratio: 2 / 3; }
    .swe-skel-bar { height: 12px; border-radius: 4px; }
    .swe-skel-bar.short { width: 60%; }
    .swe-skel-row { height: 56px; border-radius: 8px; }
    /* v1.14.1 布局对齐：提示条左右不再多缩 14px（.swe-content 已有 14px 内边距），
       与下方卡片/图表同宽；上下间距统一为 12px，与 .swe-overview-stack 的 gap 同节奏 */
    .swe-note-row { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; min-width: 0; }
    .swe-loading-note {
        display: flex; align-items: center; gap: 8px;
        flex: 1 1 auto; min-width: 0; box-sizing: border-box; width: 100%;
        margin: 0 0 12px; padding: 8px 12px;
        font-size: 12px; line-height: 1.5; color: var(--swe-text-2);
        background: rgba(139, 92, 246, 0.06);
        border: 1px solid rgba(139, 92, 246, 0.16);
        border-radius: var(--swe-radius-sm);
    }
    /* 提示条 + 「继续补充详情」并排：按钮不再单独掉到下一行 */
    .swe-note-row > .swe-loading-note { margin-bottom: 0; }
    .swe-note-row > .swe-coverage-retry { margin: 0; flex-shrink: 0; }
    .swe-loading-note .swe-spinner {
        flex-shrink: 0; width: 14px; height: 14px;
        border: 2px solid rgba(139, 92, 246, 0.2);
        border-top-color: var(--swe-accent);
        border-radius: 50%;
        animation: swe-spin 0.8s linear infinite;
    }
    .swe-loading-note-text { min-width: 0; flex: 1 1 auto; }
    /* 分析/趋势页是 flex 列容器，间距已由 gap 提供，别和 margin 叠成双份 */
    .swe-content-analytics > .swe-loading-note,
    .swe-content-analytics > .swe-note-row,
    .swe-content-trends > .swe-loading-note,
    .swe-content-trends > .swe-note-row { margin-bottom: 0; }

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
        /* v1.14.1：左右内边距对齐 .swe-content 的 14px，进度条与卡片/图表左右同一条线 */
        padding: 10px 14px;
        border-top: 1px solid rgba(139, 92, 246, 0.15);
        display: none;
    }
    .swe-progress-overlay.show { display: block; }
    .swe-progress-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .swe-progress-text { font-size: 11px; color: var(--swe-text-2); min-width: 0; flex: 1 1 auto;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* v1.10.0 总量口径 + 取消：数字定宽，刷新时宽度不跳 */
    .swe-progress-count { font-size: 11px; font-weight: 600; color: var(--swe-text);
        font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0; }
    .swe-progress-cancel { flex-shrink: 0; padding: 2px 10px; border-radius: var(--swe-radius-sm);
        background: rgba(255,255,255,0.06); border: 1px solid rgba(139, 92, 246, 0.2);
        color: var(--swe-text-2); font-size: 11px; font-family: inherit; cursor: pointer; }
    .swe-progress-cancel:hover:not(:disabled) { background: rgba(239, 68, 68, 0.15); color: #f87171; border-color: rgba(239, 68, 68, 0.35); }
    .swe-progress-cancel:disabled { opacity: 0.5; cursor: default; }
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

    /* ====== v1.1.0 价格历史标记 ====== */
    .swe-ph-badge {
        display: inline-flex; align-items: center; gap: 3px;
        font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 3px;
        font-variant-numeric: tabular-nums; white-space: nowrap; line-height: 1.4;
    }
    .swe-ph-badge svg { width: 9px; height: 9px; opacity: 0.85; }
    .swe-ph-badge.ph-low { background: rgba(74,222,128,0.18); color: #4ade80; }
    .swe-ph-badge.ph-near { background: rgba(251,191,36,0.18); color: #fbbf24; }
    .swe-ph-badge.ph-high { background: rgba(248,113,113,0.16); color: #f87171; }
    .swe-ph-badge.ph-loading { background: rgba(148,163,184,0.12); color: var(--swe-text-2); font-weight: 600; }
    .swe-ph-badge.ph-none { background: rgba(148,163,184,0.1); color: var(--swe-text-2); font-weight: 600; }
    .swe-ph-dot { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: 0.7; }

    /* ====== v1.1.0 批量管理 ====== */
    .swe-batch-toolbar {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        padding: 8px 10px; margin-bottom: 6px;
        background: linear-gradient(135deg, rgba(139,92,246,0.12), rgba(59,130,246,0.08));
        border: 1px solid rgba(139,92,246,0.25); border-radius: var(--swe-radius-sm);
    }
    .swe-batch-toolbar .swe-batch-count { font-size: 12px; font-weight: 700; color: #c4b5fd; font-variant-numeric: tabular-nums; }
    .swe-batch-toolbar .swe-batch-spacer { flex: 1; }
    .swe-batch-toolbar .swe-btn-danger { background: rgba(248,113,113,0.16); border-color: rgba(248,113,113,0.35); color: #f87171; }
    .swe-batch-toolbar .swe-btn-danger:hover { background: rgba(248,113,113,0.28); color: #fca5a5; }
    .swe-batch-toolbar .swe-btn-danger:disabled { opacity: 0.4; }

    /* 批量模式下的游戏项：整项可点选 */
    .swe-batch-on { cursor: default !important; }
    .swe-batch-on:hover { transform: none !important; }
    .swe-game-card.swe-batch-on, .swe-cover-card.swe-batch-on, .swe-list-item.swe-batch-on { position: relative; }
    .swe-game-card.swe-batch-selected, .swe-cover-card.swe-batch-selected, .swe-list-item.swe-batch-selected {
        border-color: rgba(139,92,246,0.7) !important;
        box-shadow: 0 0 0 1px rgba(139,92,246,0.5), 0 4px 16px rgba(139,92,246,0.2) !important;
    }
    /* 批量复选框指示器（绝对定位在卡片角落） */
    .swe-batch-check {
        position: absolute; z-index: 3;
        width: 20px; height: 20px; border-radius: 5px;
        display: flex; align-items: center; justify-content: center;
        background: rgba(0,0,0,0.7); border: 1.5px solid rgba(255,255,255,0.5);
        color: #fff; transition: all 0.15s ease; pointer-events: none;
    }
    .swe-batch-check svg { width: 13px; height: 13px; opacity: 0; transition: opacity 0.15s ease; }
    .swe-game-card .swe-batch-check { top: 6px; left: 6px; }
    .swe-cover-card .swe-batch-check { top: 6px; left: 6px; }
    .swe-list-item .swe-batch-check { position: static; width: 18px; height: 18px; margin-right: 2px; flex-shrink: 0; }
    .swe-batch-selected .swe-batch-check { background: linear-gradient(135deg,#8b5cf6,#3b82f6); border-color: transparent; }
    .swe-batch-selected .swe-batch-check svg { opacity: 1; }

    /* 批量移除确认面板 */
    .swe-batch-confirm-list {
        max-height: 240px; overflow-y: auto; margin: 12px 0;
        padding: 8px; background: rgba(0,0,0,0.25); border-radius: var(--swe-radius-sm);
        display: flex; flex-direction: column; gap: 4px;
        font-size: 12px; color: var(--swe-text);
    }
    .swe-batch-confirm-item { display: flex; align-items: center; gap: 8px; padding: 4px 6px; border-radius: 4px; }
    .swe-batch-confirm-item:nth-child(odd) { background: rgba(255,255,255,0.03); }
    .swe-batch-confirm-item .swe-bci-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-batch-confirm-item .swe-bci-id { font-size: 10px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; }

    /* v1.6.1: ICONS.* 只有 viewBox 无 width/height，flex 头部里会按 300×150 撑爆（v1.5.1 管理面板同坑） */
    .swe-batch-confirm-head svg { width: 16px; height: 16px; flex: 0 0 auto; }

    .swe-batch-progress { font-size: 11px; color: var(--swe-text-2); margin-top: 8px; font-variant-numeric: tabular-nums; }

    /* ====== v1.5.0 愿望单管理面板（工具栏入口，独立弹窗） ====== */
    .swe-mg-wrap { display: flex; flex-direction: column; gap: 12px; width: 92%; max-width: 560px; max-height: 86vh; overflow-y: auto; background: var(--swe-bg-solid); border: 1px solid var(--swe-border); border-radius: var(--swe-radius); padding: 16px 18px; box-shadow: var(--swe-shadow); }
    /* v1.5.1: 头部/按钮内 SVG 必须显式定尺寸 —— ICONS.* 只有 viewBox 没有 width/height，
       flex 容器里会被当成替换元素按浏览器默认 300×150 撑爆标题行（截图事故根因） */
    .swe-mg-head { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 800; color: #f87171; flex-shrink: 0; }
    .swe-mg-head > svg { width: 16px; height: 16px; flex-shrink: 0; }
    .swe-mg-head .swe-mg-title { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-mg-head .swe-mg-close { margin-left: auto; flex-shrink: 0; }
    .swe-mg-bar svg { width: 12px; height: 12px; flex-shrink: 0; }
    .swe-mg-bar .swe-btn { display: inline-flex; align-items: center; gap: 4px; }
    .swe-mg-bar .swe-btn.swe-btn-danger { background: rgba(248,113,113,0.16); border-color: rgba(248,113,113,0.35); color: #f87171; }
    .swe-mg-bar .swe-btn.swe-btn-danger:hover { background: rgba(248,113,113,0.28); color: #fca5a5; }
    .swe-mg-bar .swe-btn.swe-btn-danger:disabled { opacity: 0.4; }
    .swe-mg-sec { border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 10px 12px; }
    .swe-mg-sec-title { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: var(--swe-text); }
    .swe-mg-sec-title svg { width: 13px; height: 13px; }
    .swe-mg-sec-desc { font-size: 11px; color: var(--swe-text-2); margin: 4px 0 8px; line-height: 1.5; }
    .swe-mg-list { max-height: 180px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; margin-bottom: 8px; }
    .swe-mg-list:empty { display: none; }
    .swe-mg-item { display: flex; align-items: center; gap: 8px; padding: 5px 8px; font-size: 12px; color: var(--swe-text); cursor: pointer; }
    .swe-mg-item:nth-child(odd) { background: rgba(255,255,255,0.03); }
    .swe-mg-item:hover { background: rgba(139,92,246,0.12); }
    .swe-mg-item input[type="checkbox"] { accent-color: #8b5cf6; flex-shrink: 0; }
    .swe-mg-item .swe-mg-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-mg-item .swe-mg-id { font-size: 10px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .swe-mg-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .swe-mg-bar .swe-mg-count { font-size: 11px; color: #c4b5fd; font-variant-numeric: tabular-nums; margin-left: auto; }
    .swe-mg-bar .swe-mg-prog { font-size: 11px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; }
    .swe-mg-empty { font-size: 11px; color: var(--swe-text-2); padding: 6px 8px; }

    /* ====== v1.4.28 购物车联动（与「Steam 购物车增强」SCE 共用暂存箱） ====== */
    .swe-cart-btns { display: flex; align-items: center; gap: 4px; }
    .swe-cart-btn {
        display: inline-flex; align-items: center; justify-content: center;
        width: 22px; height: 22px; padding: 0;
        color: #cbd5e1; background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(139, 92, 246, 0.28); border-radius: 5px;
        cursor: pointer; transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .swe-cart-btn svg { width: 12px; height: 12px; }
    .swe-cart-btn:hover { background: rgba(139, 92, 246, 0.85); color: #fff; border-color: rgba(139, 92, 246, 0.6); }
    .swe-cart-btn:focus-visible { outline: 2px solid var(--swe-border-focus); outline-offset: 1px; }
    .swe-cart-btn.is-busy { opacity: 0.5; pointer-events: none; }
    .swe-cart-btn.is-done { background: rgba(34, 197, 94, 0.88); border-color: rgba(74, 222, 128, 0.7); color: #fff; }
    .swe-cart-btn.is-shelve { border-color: rgba(139, 92, 246, 0.45); }
    /* 卡片/封面视图：按钮叠在封面右下角，不占布局空间 */
    .swe-card-img-wrap > .swe-cart-btns, .swe-cover-img-wrap > .swe-cart-btns {
        position: absolute; right: 4px; bottom: 4px; z-index: 4;
    }
    /* 列表视图：按钮排在行尾 */
    .swe-list-item > .swe-cart-btns { flex-shrink: 0; margin-left: 4px; }
    .swe-sd-cart-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 8px 0 4px; }
    .swe-sd-btn-cart { background: rgba(59, 130, 246, 0.18); border: 1px solid rgba(59, 130, 246, 0.4); color: #93c5fd; }
    .swe-sd-btn-cart:hover { background: rgba(59, 130, 246, 0.32); color: #dbeafe; }
    .swe-sd-btn-shelf { background: rgba(139, 92, 246, 0.18); border: 1px solid rgba(139, 92, 246, 0.4); color: #c4b5fd; }
    .swe-sd-btn-shelf:hover { background: rgba(139, 92, 246, 0.32); color: #ddd6fe; }
    .swe-sd-btn-cart.is-busy, .swe-sd-btn-shelf.is-busy { opacity: 0.55; pointer-events: none; }
    .swe-sd-btn-cart.is-done, .swe-sd-btn-shelf.is-done { background: rgba(34, 197, 94, 0.28); border-color: rgba(74, 222, 128, 0.6); color: #86efac; }

    /* ====== v1.2.0 史低价格分析 ====== */
    .swe-histlow-section { margin-top: 4px; }
    .swe-histlow-scopes { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-bottom: 8px; }
    .swe-histlow-note { margin: 0 0 8px; font-size: 11px; line-height: 1.4; color: var(--swe-text-2); }
    .swe-histlow-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 18px; border-radius: var(--swe-radius-sm);
        border: 1px solid var(--swe-border); background: var(--swe-bg-card); color: var(--swe-text-bright); font-size: 13px; font-weight: 600;
        cursor: pointer; transition: all 0.2s; }
    .swe-histlow-btn.primary { background: linear-gradient(135deg, var(--swe-accent), var(--swe-accent-blue)); border-color: transparent; }
    .swe-histlow-btn.primary:hover { box-shadow: 0 2px 12px rgba(139,92,246,0.4); transform: translateY(-1px); }
    .swe-histlow-btn.secondary { background: var(--swe-bg-hover); }
    .swe-histlow-btn.secondary:hover { border-color: var(--swe-border-hover); }
    .swe-histlow-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .swe-histlow-btn svg { width: 15px; height: 15px; }
    .swe-histlow-progress { display: flex; align-items: center; gap: 8px; padding: 8px 16px; font-size: 13px; color: var(--swe-accent-cyan); }
    .swe-histlow-progress svg { width: 15px; height: 15px; animation: swe-spin 1s linear infinite; transform-origin: 50% 50%; }
    .swe-histlow-kpis { display: flex; gap: 8px; margin: 12px 0; flex-wrap: nowrap; overflow-x: auto; }
    .swe-histlow-kpi { flex: 1 1 0; min-width: 0; padding: 10px 12px; border-radius: var(--swe-radius-sm); background: var(--swe-bg-card); border: 1px solid var(--swe-border); text-align: center; }
    .swe-histlow-kpi.green { border-color: rgba(74,222,128,0.3); background: rgba(74,222,128,0.06); }
    .swe-histlow-kpi.yellow { border-color: rgba(251,191,36,0.3); background: rgba(251,191,36,0.06); }
    .swe-histlow-kpi.red { border-color: rgba(248,113,113,0.3); background: rgba(248,113,113,0.06); }
    .swe-histlow-kpi-icon { display: flex; justify-content: center; margin-bottom: 4px; }
    .swe-histlow-kpi-icon svg { width: 16px; height: 16px; color: var(--swe-text-2); }
    .swe-histlow-kpi.green .swe-histlow-kpi-icon svg { color: var(--swe-green); }
    .swe-histlow-kpi.yellow .swe-histlow-kpi-icon svg { color: var(--swe-amber); }
    .swe-histlow-kpi.red .swe-histlow-kpi-icon svg { color: var(--swe-red); }
    .swe-histlow-kpi-val { font-size: 20px; font-weight: 700; color: var(--swe-text-bright); font-variant-numeric: tabular-nums; }
    .swe-histlow-kpi.green .swe-histlow-kpi-val { color: var(--swe-green); }
    .swe-histlow-kpi.yellow .swe-histlow-kpi-val { color: var(--swe-amber); }
    .swe-histlow-kpi.red .swe-histlow-kpi-val { color: var(--swe-red); }
    .swe-histlow-kpi-lbl { font-size: 10px; color: var(--swe-text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .swe-histlow-list { max-height: 400px; overflow-y: auto; border-radius: var(--swe-radius-sm); border: 1px solid var(--swe-border); }
    .swe-histlow-row { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.04); align-items: center; transition: background 0.15s; }
    .swe-histlow-row:hover { background: var(--swe-bg-hover); }
    .swe-histlow-row:last-child { border-bottom: none; }
    .swe-histlow-row.at-low { border-left: 3px solid var(--swe-green); }
    .swe-histlow-row.near-low { border-left: 3px solid var(--swe-amber); }
    .swe-histlow-row.above-low { border-left: 3px solid var(--swe-red); }
    .swe-histlow-row.no-data { border-left: 3px solid var(--swe-text-2); opacity: 0.6; }
    .swe-histlow-name { font-size: 12px; color: var(--swe-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; grid-column: 1; }
    .swe-histlow-prices { display: flex; gap: 8px; align-items: center; grid-column: 2; font-variant-numeric: tabular-nums; }
    .swe-histlow-cur { font-size: 12px; color: var(--swe-text-bright); font-weight: 600; }
    .swe-histlow-low { font-size: 11px; color: var(--swe-green); }
    .swe-histlow-dist { font-size: 10px; color: var(--swe-text-2); min-width: 38px; text-align: right; }
    .swe-histlow-meta { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; grid-column: 1 / -1; }
    .swe-histlow-badge { font-size: 9px; padding: 1px 6px; border-radius: 3px; font-weight: 600; text-transform: uppercase; }
    .swe-histlow-row.at-low .swe-histlow-badge { background: rgba(74,222,128,0.15); color: var(--swe-green); }
    .swe-histlow-row.near-low .swe-histlow-badge { background: rgba(251,191,36,0.15); color: var(--swe-amber); }
    .swe-histlow-row.above-low .swe-histlow-badge { background: rgba(248,113,113,0.15); color: var(--swe-red); }
    .swe-histlow-row.wait { border-left: 3px solid #f87171; }
    .swe-histlow-row.wait .swe-histlow-badge { background: rgba(248,113,113,0.28); color: #fca5a5; }
    .swe-histlow-row.no-data .swe-histlow-badge { background: rgba(148,163,184,0.15); color: var(--swe-text-2); }
    .swe-histlow-cut { font-size: 10px; color: var(--swe-accent-cyan); font-weight: 600; }
    .swe-histlow-maxcut { font-size: 9px; color: var(--swe-orange); }
    .swe-histlow-date { font-size: 9px; color: var(--swe-text-2); }
    .swe-histlow-src { font-size: 8px; padding: 1px 4px; border-radius: 2px; background: rgba(255,255,255,0.08); color: var(--swe-text-2); }
    .swe-histlow-trend { grid-column: 1 / -1; opacity: 0.7; }
    .swe-histlow-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 30px 20px; color: var(--swe-text-2); text-align: center; }
    .swe-histlow-empty svg { width: 32px; height: 32px; opacity: 0.5; }
    .swe-histlow-empty p { font-size: 12px; margin: 0; }
    /* AI 预测面板 */
    .swe-histlow-ai { margin-top: 12px; border-radius: var(--swe-radius-sm); border: 1px solid rgba(139,92,246,0.2); background: rgba(139,92,246,0.04); overflow: hidden; }
    .swe-histlow-ai-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid rgba(139,92,246,0.15); }
    .swe-histlow-ai-title { font-size: 13px; font-weight: 700; color: var(--swe-text-bright); display: flex; align-items: center; gap: 6px; }
    .swe-histlow-ai-title svg { width: 16px; height: 16px; color: var(--swe-accent); }
    .swe-histlow-ai-sub { font-size: 10px; color: var(--swe-text-2); font-weight: 400; margin-left: 6px; }
    .swe-histlow-ai-body { padding: 12px 14px; }
    .swe-histlow-ai-loading { display: flex; align-items: center; gap: 8px; color: var(--swe-accent); font-size: 13px; padding: 10px 0; }
    .swe-histlow-ai-loading svg { width: 16px; height: 16px; animation: swe-spin 1s linear infinite; transform-origin: 50% 50%; }
    .swe-histlow-ai-error { color: var(--swe-red); font-size: 12px; padding: 8px 0; }
    .swe-histlow-ai-empty { text-align: center; padding: 16px 0; color: var(--swe-text-2); font-size: 12px; }
    .swe-histlow-ai-summary { display: flex; gap: 8px; margin-bottom: 12px; font-size: 12px; color: var(--swe-text); line-height: 1.6; }
    .swe-histlow-ai-summary svg { width: 16px; height: 16px; color: var(--swe-accent); flex-shrink: 0; margin-top: 2px; }
    .swe-histlow-ai-summary p { margin: 0; }
    .swe-histlow-ai-sec { margin-bottom: 10px; }
    .swe-histlow-ai-sec-title { font-size: 12px; font-weight: 700; margin-bottom: 6px; display: flex; align-items: center; gap: 5px; }
    .swe-histlow-ai-sec-title svg { width: 14px; height: 14px; }
    .swe-histlow-ai-item { display: flex; align-items: center; gap: 8px; padding: 5px 0; font-size: 11px; border-bottom: 1px solid rgba(255,255,255,0.03); }
    .swe-histlow-ai-item:last-child { border-bottom: none; }
    .swe-histlow-ai-item-name { font-weight: 600; color: var(--swe-text-bright); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 120px; flex-shrink: 0; }
    .swe-histlow-ai-item-reason { flex: 1; color: var(--swe-text-2); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-histlow-ai-tag { font-size: 9px; padding: 1px 6px; border-radius: 3px; font-weight: 600; text-transform: uppercase; flex-shrink: 0; }
    .swe-histlow-ai-sub { font-size: 10px; color: var(--swe-text-2); flex-shrink: 0; }

    /* ====== v1.3.0 通用游戏搜索 ====== */
    .swe-global-search {
        flex: 1 1 auto; min-width: 120px; max-width: 360px;
        display: flex; align-items: center; gap: 4px;
        background: rgba(139, 92, 246, 0.08);
        border: 1px solid rgba(139, 92, 246, 0.15);
        border-radius: var(--swe-radius-sm);
        padding: 3px 8px; position: relative;
        transition: background 0.16s, border-color 0.16s;
    }
    .swe-global-search:hover { background: rgba(139, 92, 246, 0.14); }
    .swe-global-search:focus-within {
        background: rgba(139, 92, 246, 0.16);
        border-color: rgba(139, 92, 246, 0.4);
        box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.12);
    }
    .swe-gs-icon { display: flex; align-items: center; color: var(--swe-text-2); flex-shrink: 0; }
    .swe-gs-icon svg { width: 13px; height: 13px; }
    .swe-global-search input {
        flex: 1; min-width: 0; background: none; border: none; outline: none;
        color: #fff; font-size: 12px; font-family: inherit; padding: 2px 0;
    }
    .swe-global-search input::placeholder { color: #6b7c8c; font-size: 11px; }
    .swe-gs-clear {
        display: none; align-items: center; justify-content: center;
        width: 16px; height: 16px; border-radius: 50%; cursor: pointer;
        background: rgba(255,255,255,0.1); color: var(--swe-text-2); flex-shrink: 0;
        transition: background 0.16s;
    }
    .swe-gs-clear:hover { background: rgba(255,255,255,0.2); color: #fff; }
    .swe-gs-clear svg { width: 9px; height: 9px; }
    .swe-global-search.has-text .swe-gs-clear { display: flex; }
    /* 搜索结果浮层 */
    .swe-gs-pop {
        position: absolute; top: calc(100% + 6px); right: 0; left: auto;
        min-width: 360px; max-width: 520px;
        max-height: calc(80vh - 120px); overflow-y: auto; overflow-x: hidden;
        background: var(--swe-bg-solid); border: 1px solid rgba(139, 92, 246, 0.25);
        border-radius: var(--swe-radius); box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        z-index: 1000; padding: 0;
        visibility: hidden; opacity: 0; transform: translateY(-6px);
        transition: visibility 0.16s, opacity 0.16s, transform 0.16s;
    }
    .swe-gs-pop.show { visibility: visible; opacity: 1; transform: translateY(0); }
    .swe-gs-pop::-webkit-scrollbar { width: 6px; }
    .swe-gs-pop::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 3px; }
    .swe-gs-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 8px 12px; font-size: 11px; color: var(--swe-text-2);
        border-bottom: 1px solid rgba(255,255,255,0.06); position: sticky; top: 0;
        background: var(--swe-bg-solid); z-index: 1;
    }
    .swe-gs-header-count {
        font-size: 10px; font-weight: 700; padding: 1px 7px; border-radius: 10px;
        background: rgba(139, 92, 246, 0.2); color: #c4b5fd;
    }
    .swe-gs-item {
        display: flex; align-items: center; gap: 8px; padding: 6px 12px;
        cursor: pointer; transition: background 0.12s;
    }
    .swe-gs-item:hover, .swe-gs-item.focus { background: rgba(139, 92, 246, 0.12); }
    .swe-gs-item-thumb {
        width: 46px; height: 22px; border-radius: 3px; overflow: hidden;
        background: rgba(255,255,255,0.04); flex-shrink: 0;
    }
    .swe-gs-item:hover .swe-gs-item-thumb, .swe-gs-item.focus .swe-gs-item-thumb { transform: scale(1.06); transition: transform 0.16s; }
    .swe-gs-item-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .swe-gs-item-body { flex: 1; min-width: 0; }
    .swe-gs-item-name { font-size: 12px; color: var(--swe-text-bright); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-gs-item.focus .swe-gs-item-name { color: #fff; }
    .swe-gs-item-name mark { background: rgba(139,92,246,0.3); color: #c4b5fd; border-radius: 2px; padding: 0 1px; }
    .swe-gs-item-sub { font-size: 10px; color: var(--swe-text-2); margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-gs-item-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .swe-gs-item-type { font-size: 9px; font-weight: 600; padding: 1px 6px; border-radius: 3px; text-transform: uppercase; }
    .swe-gs-item-type.wishlist { background: rgba(245,158,11,0.15); color: #f59e0b; }
    .swe-gs-item-price { font-size: 10px; color: #4ade80; font-weight: 600; }
    .swe-gs-item-discount { font-size: 9px; padding: 1px 4px; border-radius: 3px; background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-gs-empty { padding: 28px 16px; text-align: center; color: var(--swe-text-2); font-size: 12px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .swe-gs-empty-icon { opacity: 0.4; }
    .swe-gs-empty-icon svg { width: 28px; height: 28px; }
    .swe-gs-footer { display: flex; gap: 12px; padding: 6px 12px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 10px; color: var(--swe-text-2); }
    .swe-gs-footer kbd { font-size: 9px; padding: 1px 4px; border-radius: 3px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.1); margin: 0 1px; }
    /* 搜索详情视图（替换内容区） */
    .swe-search-detail { padding: 0; flex: 1; overflow-y: auto; min-height: 0; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(139, 92, 246, 0.3) transparent; }
    .swe-search-detail::-webkit-scrollbar { width: 6px; }
    .swe-search-detail::-webkit-scrollbar-track { background: transparent; }
    .swe-search-detail::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-search-detail::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, 0.35); }
    .swe-sd-back {
        display: flex; align-items: center; gap: 6px; padding: 8px 16px;
        background: rgba(139,92,246,0.06); border-bottom: 1px solid rgba(139,92,246,0.12);
        cursor: pointer; font-size: 12px; color: var(--swe-text-2);
        transition: background 0.16s, color 0.16s; position: sticky; top: 0; z-index: 5;
    }
    .swe-sd-back:hover { background: rgba(139,92,246,0.14); color: #fff; }
    .swe-sd-back svg { width: 14px; height: 14px; }
    .swe-sd-loading { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 40px 16px; color: var(--swe-text-2); font-size: 12px; }
    .swe-sd-loading svg { width: 32px; height: 32px; animation: swe-spin 0.9s linear infinite; color: #a78bfa; }
    .swe-sd-error { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; color: #f87171; font-size: 12px; }
    .swe-sd-error button { padding: 4px 16px; border-radius: var(--swe-radius-sm); background: rgba(139,92,246,0.15); border: 1px solid rgba(139,92,246,0.3); color: #c4b5fd; cursor: pointer; font-size: 11px; }
    .swe-sd-hero { width: 100%; max-height: 180px; overflow: hidden; }
    .swe-sd-hero img { width: 100%; height: auto; object-fit: cover; }
    .swe-sd-body { padding: 14px 16px; }
    .swe-sd-name-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
    .swe-sd-name { font-size: 18px; font-weight: 700; color: #fff; line-height: 1.3; flex: 1; min-width: 0; word-break: break-word; }
    .swe-sd-name-row .swe-sd-btn { flex-shrink: 0; white-space: nowrap; }
    .swe-sd-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .swe-sd-metacritic { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 4px; }
    .swe-sd-review { font-size: 11px; color: var(--swe-text-2); margin-bottom: 6px; }
    .swe-sd-desc { font-size: 12px; color: var(--swe-text-2); line-height: 1.6; margin-bottom: 10px; }
    .swe-sd-meta { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: 11px; margin-bottom: 12px; }
    .swe-sd-meta dt { color: var(--swe-text-2); white-space: nowrap; }
    .swe-sd-meta dd { color: var(--swe-text-bright); }
    .swe-sd-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
    .swe-sd-tag { font-size: 10px; padding: 2px 8px; border-radius: 10px; background: rgba(139,92,246,0.12); color: #c4b5fd; }
    .swe-sd-shots { display: flex; gap: 4px; overflow-x: auto; margin-bottom: 12px; }
    .swe-sd-shot { width: 160px; height: 90px; border-radius: 4px; overflow: hidden; flex-shrink: 0; background: rgba(255,255,255,0.04); }
    .swe-sd-shot img { width: 100%; height: 100%; object-fit: cover; }
    .swe-sd-btn { padding: 6px 16px; border-radius: var(--swe-radius-sm); font-size: 12px; cursor: pointer; text-decoration: none; display: flex; align-items: center; gap: 4px; transition: background 0.16s; }
    .swe-sd-btn-primary { background: linear-gradient(135deg,#8b5cf6,#3b82f6); color: #fff; border: none; }
    .swe-sd-btn-primary:hover { filter: brightness(1.1); }
    /* 三区块并行加载 */
    .swe-sd-section { border-top: 1px solid rgba(139,92,246,0.12); padding: 12px 0; }
    .swe-sd-section-title { font-size: 13px; font-weight: 600; color: #c4b5fd; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
    .swe-sd-section-title svg { width: 15px; height: 15px; }
    .swe-sd-section-loading { font-size: 11px; color: var(--swe-text-2); display: flex; align-items: center; gap: 6px; }
    .swe-sd-section-loading svg { width: 14px; height: 14px; animation: swe-spin 0.9s linear infinite; color: #a78bfa; }
    .swe-sd-section-error { font-size: 11px; color: #f87171; }
    /* 多地区价格表 */
    .swe-sd-price-table { width: 100%; font-size: 11px; border-collapse: collapse; }
    .swe-sd-price-table th { text-align: left; padding: 4px 8px; color: var(--swe-text-2); font-weight: 600; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 10px; }
    .swe-sd-price-table td { padding: 4px 8px; border-bottom: 1px solid rgba(255,255,255,0.03); color: var(--swe-text-bright); }
    .swe-sd-price-row-lowest { background: rgba(74,222,128,0.06); }
    .swe-sd-price-row-lowest td { color: #4ade80; font-weight: 600; }
    .swe-sd-price-flag { width: 20px; height: 15px; border-radius: 2px; overflow: hidden; display: inline-block; vertical-align: middle; }
    .swe-sd-price-flag svg { width: 100%; height: 100%; }
    .swe-sd-price-user-region { font-size: 9px; padding: 1px 5px; border-radius: 3px; background: rgba(139,92,246,0.2); color: #c4b5fd; margin-left: 4px; }
    .swe-sd-price-discount { font-size: 9px; padding: 1px 4px; border-radius: 3px; background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-sd-price-failed { font-size: 10px; color: #f87171; padding: 4px 8px; }
    /* 史低分析区 */
    .swe-sd-histlow-card { background: rgba(139,92,246,0.06); border: 1px solid rgba(139,92,246,0.12); border-radius: var(--swe-radius-sm); padding: 10px 12px; }
    .swe-sd-histlow-row { display: flex; justify-content: space-between; align-items: center; padding: 3px 0; font-size: 11px; }
    .swe-sd-histlow-label { color: var(--swe-text-2); }
    .swe-sd-histlow-val { color: var(--swe-text-bright); font-weight: 600; }
    .swe-sd-histlow-badge { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 4px; display: inline-flex; align-items: center; gap: 3px; }
    .swe-sd-histlow-badge.at-low { background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-sd-histlow-badge.near-low { background: rgba(251,191,36,0.15); color: #fbbf24; }
    .swe-sd-histlow-badge.above-low { background: rgba(248,113,113,0.15); color: #f87171; }
    .swe-sd-histlow-badge svg { width: 11px; height: 11px; }
    /* v1.3.0 详情视图补充样式 */
    .swe-sd-wl-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; padding: 2px 8px; border-radius: 10px; background: rgba(245,158,11,0.15); color: #f59e0b; }
    .swe-sd-wl-badge svg { width: 11px; height: 11px; }
    .swe-sd-wl-price { font-size: 14px; font-weight: 700; color: #4ade80; }
    .swe-sd-wl-discount { font-size: 11px; padding: 1px 5px; border-radius: 3px; background: rgba(74,222,128,0.15); color: #4ade80; }
    .swe-sd-wl-orig { font-size: 11px; color: var(--swe-text-2); text-decoration: line-through; }
    .swe-gs-footer span { display: inline-flex; align-items: center; gap: 2px; }
    .swe-sd-btn-secondary { background: rgba(139,92,246,0.15); color: #c4b5fd; border: 1px solid rgba(139,92,246,0.3); }
     .swe-sd-btn-secondary:hover { background: rgba(139,92,246,0.25); }
     .swe-sd-btn-ai { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; border: none; }
     .swe-sd-btn-ai:hover { filter: brightness(1.15); }
    /* v1.3.9 跨区送礼计算 */
    .swe-sd-gift-calc { background: rgba(139,92,246,0.04); border: 1px solid rgba(139,92,246,0.12); border-radius: var(--swe-radius-sm); padding: 10px 12px; }
    .swe-sd-gift-selects { display: flex; align-items: flex-end; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
    .swe-sd-gift-label { font-size: 10px; color: var(--swe-text-2); display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 120px; }
    .swe-sd-gift-arrow { font-size: 16px; color: #a78bfa; padding-bottom: 4px; }
    .swe-sd-gift-select { background: rgba(20,27,50,0.9); border: 1px solid rgba(139,92,246,0.25); color: var(--swe-text-bright); font-size: 11px; padding: 5px 8px; border-radius: 4px; cursor: pointer; outline: none; max-width: 100%; }
    .swe-sd-gift-select:hover { border-color: rgba(139,92,246,0.5); }
    .swe-sd-gift-select:focus { border-color: #8b5cf6; }
    .swe-sd-gift-result { min-height: 20px; }
    .swe-sd-gift-status { font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 6px; margin-bottom: 8px; }
    .swe-sd-gift-status.ok { background: rgba(74,222,128,0.12); color: #4ade80; }
    .swe-sd-gift-status.warn { background: rgba(251,191,36,0.12); color: #fbbf24; }
    .swe-sd-gift-status.err { background: rgba(248,113,113,0.12); color: #f87171; }
    .swe-sd-gift-status.info { background: rgba(139,92,246,0.12); color: #c4b5fd; }
    .swe-sd-gift-detail { background: rgba(0,0,0,0.18); border-radius: 6px; padding: 8px 10px; }
    .swe-sd-gift-detail-row { font-size: 11px; color: var(--swe-text-2); padding: 2px 0; display: flex; justify-content: space-between; align-items: center; }
    .swe-sd-gift-detail-row strong { color: var(--swe-text-bright); font-weight: 700; }
    .swe-sd-gift-diff { font-weight: 700; font-size: 12px; }
    .swe-sd-gift-diff.ok { color: #4ade80; }
    .swe-sd-gift-diff.warn { color: #fbbf24; }
    .swe-sd-gift-rec { font-size: 11px; color: #4ade80; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(255,255,255,0.08); }
    .swe-sd-gift-best { margin-top: 10px; background: linear-gradient(135deg, rgba(139,92,246,0.08), rgba(59,130,246,0.06)); border: 1px solid rgba(139,92,246,0.2); border-radius: var(--swe-radius-sm); padding: 10px 12px; }
    .swe-sd-gift-best-title { font-size: 12px; font-weight: 600; color: #c4b5fd; margin-bottom: 6px; }
    .swe-sd-gift-best-body { font-size: 11px; color: var(--swe-text-bright); line-height: 1.6; }
    .swe-sd-gift-best-body strong { color: #4ade80; }
    .swe-sd-gift-best-save { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: rgba(74,222,128,0.15); color: #4ade80; margin-left: 4px; }
    .swe-sd-gift-best-cost { font-size: 12px; color: #4ade80; font-weight: 600; margin-top: 6px; }
    .swe-sd-gift-best-none { font-size: 11px; color: var(--swe-text-2); font-style: italic; }

    /* ====== v1.4.0 动态标签页 ====== */
    .swe-dyn-content { padding: 10px 14px 14px; overflow-y: auto; flex: 1; min-height: 0; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(139, 92, 246, 0.3) transparent; }
    .swe-dyn-content::-webkit-scrollbar { width: 6px; }
    .swe-dyn-content::-webkit-scrollbar-track { background: transparent; }
    .swe-dyn-content::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-dyn-content::-webkit-scrollbar-thumb:hover { background: rgba(139, 92, 246, 0.35); }
    .swe-dyn-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 20px; gap: 10px; }
    .swe-dyn-loading .swe-spinner { width: 28px; height: 28px; border: 3px solid rgba(139, 92, 246, 0.2); border-top-color: var(--swe-accent); border-radius: 50%; animation: swe-spin 0.8s linear infinite; }
    .swe-dyn-loading-text { font-size: 12px; color: var(--swe-text-2); }
    .swe-dyn-error { display: flex; flex-direction: column; align-items: center; padding: 32px 20px; gap: 8px; text-align: center; }
    .swe-dyn-error-icon { font-size: 32px; }
    .swe-dyn-error-text { font-size: 12px; color: var(--swe-red); }
    .swe-dyn-error-retry { font-size: 11px; color: var(--swe-accent); cursor: pointer; text-decoration: underline; border: none; background: none; padding: 4px; }

    /* 倒计时横幅 */
    .swe-dyn-banner {
        background: linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(59, 130, 246, 0.1));
        border: 1px solid rgba(139, 92, 246, 0.3);
        border-radius: var(--swe-radius-sm);
        padding: 14px 16px;
        margin-bottom: 10px;
        text-align: center;
    }
    .swe-dyn-banner-label { font-size: 11px; color: var(--swe-text-2); margin-bottom: 4px; }
    .swe-dyn-banner-name { font-size: 16px; font-weight: 800; color: #fff; margin-bottom: 6px; }
    .swe-dyn-banner-date { font-size: 11px; color: var(--swe-accent-cyan); margin-bottom: 8px; }
    .swe-dyn-banner-countdown { display: flex; justify-content: center; gap: 8px; }
    .swe-dyn-cd-unit { display: flex; flex-direction: column; align-items: center; min-width: 42px; }
    .swe-dyn-cd-num { font-size: 20px; font-weight: 800; color: var(--swe-accent); line-height: 1; font-variant-numeric: tabular-nums; }
    .swe-dyn-cd-lbl { font-size: 9px; color: var(--swe-text-2); margin-top: 2px; text-transform: uppercase; }

    /* 分区标题 */
    .swe-dyn-section { margin-top: 10px; }
    .swe-dyn-section:first-child { margin-top: 0; }
    .swe-dyn-section-title {
        font-size: 12px; font-weight: 700; color: var(--swe-text);
        display: flex; align-items: center; gap: 6px; margin-bottom: 8px;
    }
    .swe-dyn-section-title svg { width: 14px; height: 14px; flex-shrink: 0; }
    .swe-dyn-section-count {
        font-size: 10px; color: var(--swe-text-2); font-weight: 500;
        background: rgba(139, 92, 246, 0.1); padding: 1px 6px; border-radius: 8px;
    }

    /* 活动卡片列表 */
    .swe-dyn-event-list { display: flex; flex-direction: column; gap: 6px; }
    .swe-dyn-event-card {
        display: flex; align-items: center; gap: 10px;
        padding: 8px 10px; border-radius: var(--swe-radius-sm);
        background: var(--swe-bg-card); border: 1px solid rgba(139, 92, 246, 0.1);
        transition: border-color 0.2s, transform 0.2s; text-decoration: none;
    }
    .swe-dyn-event-card:hover { border-color: rgba(139, 92, 246, 0.35); transform: translateY(-1px); }
    .swe-dyn-event-card.live { border-left: 3px solid var(--swe-green); }
    .swe-dyn-event-card.major { border-left: 3px solid var(--swe-accent); }
    .swe-dyn-event-icon { width: 32px; height: 32px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: rgba(139, 92, 246, 0.1); }
    .swe-dyn-event-info { flex: 1; min-width: 0; }
    .swe-dyn-event-name { font-size: 12px; font-weight: 600; color: var(--swe-text-bright); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-dyn-event-date { font-size: 10px; color: var(--swe-text-2); margin-top: 2px; }
    .swe-dyn-event-badge { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; flex-shrink: 0; }
    .swe-dyn-event-badge.live { background: rgba(74, 222, 128, 0.15); color: var(--swe-green); }
    .swe-dyn-event-badge.major { background: rgba(139, 92, 246, 0.15); color: var(--swe-accent); }
    .swe-dyn-event-badge.soon { background: rgba(251, 191, 36, 0.15); color: var(--swe-amber); }

    /* 特惠游戏网格 */
    .swe-dyn-deal-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
    .swe-dyn-deal-card {
        display: flex; flex-direction: column; border-radius: var(--swe-radius-sm);
        background: var(--swe-bg-card); border: 1px solid rgba(139, 92, 246, 0.1);
        overflow: hidden; text-decoration: none; transition: border-color 0.2s, transform 0.2s;
    }
    .swe-dyn-deal-card:hover { border-color: rgba(139, 92, 246, 0.35); transform: translateY(-1px); }
    .swe-dyn-deal-img { width: 100%; height: 70px; object-fit: cover; background: rgba(139, 92, 246, 0.05); }
    .swe-dyn-deal-body { padding: 6px 8px; display: flex; flex-direction: column; gap: 4px; }
    .swe-dyn-deal-name { font-size: 11px; font-weight: 600; color: var(--swe-text-bright); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-dyn-deal-price { display: flex; align-items: center; gap: 6px; }
    .swe-dyn-deal-discount { font-size: 11px; font-weight: 800; color: var(--swe-green); background: rgba(74, 222, 128, 0.1); padding: 1px 5px; border-radius: 3px; }
    .swe-dyn-deal-final { font-size: 11px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
    .swe-dyn-deal-original { font-size: 10px; color: var(--swe-text-2); text-decoration: line-through; font-variant-numeric: tabular-nums; }
    .swe-dyn-deal-meta { font-size: 9px; color: var(--swe-text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* 促销活动横幅卡片 */
    .swe-dyn-spotlight-card {
        display: block; border-radius: var(--swe-radius-sm); overflow: hidden;
        background: var(--swe-bg-card); border: 1px solid rgba(139, 92, 246, 0.1);
        text-decoration: none; margin-bottom: 6px; transition: border-color 0.2s, transform 0.2s;
    }
    .swe-dyn-spotlight-card:hover { border-color: rgba(139, 92, 246, 0.35); transform: translateY(-1px); }
    .swe-dyn-spotlight-banner { width: 100%; height: 80px; object-fit: cover; }
    .swe-dyn-spotlight-body { padding: 8px 10px; }
    .swe-dyn-spotlight-name { font-size: 12px; font-weight: 700; color: var(--swe-text-bright); margin-bottom: 3px; }
    .swe-dyn-spotlight-desc { font-size: 10px; color: var(--swe-text-2); line-height: 1.5; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

    /* 数据来源页脚 */
    .swe-dyn-footer { text-align: center; font-size: 10px; color: var(--swe-text-2); padding: 10px 0 4px; opacity: 0.7; }

    /* ====== v1.4.8 好友愿望单排行榜 ====== */
    .swe-content-leaderboard { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .swe-lb-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px 8px; flex-shrink: 0; }
    .swe-lb-body { flex: 1; overflow-y: auto; min-height: 0; padding: 4px 14px 14px; scrollbar-width: thin; scrollbar-color: rgba(139, 92, 246, 0.3) transparent; }
    .swe-lb-body::-webkit-scrollbar { width: 6px; }
    .swe-lb-body::-webkit-scrollbar-track { background: transparent; }
    .swe-lb-body::-webkit-scrollbar-thumb { background: rgba(139, 92, 246, 0.2); border-radius: 3px; }
    .swe-lb-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 20px; gap: 10px; text-align: center; }
    .swe-lb-empty-icon { font-size: 30px; opacity: 0.8; }
    .swe-lb-empty-text { font-size: 13px; color: var(--swe-text); font-weight: 600; }
    .swe-lb-empty-sub { font-size: 11px; color: var(--swe-text-2); line-height: 1.6; }
    .swe-lb-error { color: var(--swe-red); }
    .swe-lb-progress { width: 100%; max-width: 240px; height: 6px; background: rgba(255, 255, 255, 0.08); border-radius: 3px; overflow: hidden; }
    .swe-lb-progress-bar { height: 100%; background: linear-gradient(90deg, #8b5cf6, #06b6d4); border-radius: 3px; transition: width 0.2s; }
    .swe-lb-live { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 10px; margin: 0 0 10px; padding: 8px 10px; background: var(--swe-bg); border: 1px solid rgba(139, 92, 246, 0.18); border-radius: var(--swe-radius-sm); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28); }
    .swe-lb-live-text { font-size: 11px; font-weight: 600; color: var(--swe-text); white-space: nowrap; flex-shrink: 0; }
    .swe-lb-progress-inline { flex: 1; max-width: none; }
    .swe-lb-live-count { font-size: 11px; color: var(--swe-text-2); font-variant-numeric: tabular-nums; flex-shrink: 0; min-width: 52px; text-align: right; }
    .swe-lb-list-empty { font-size: 11px; color: var(--swe-text-2); padding: 8px 4px; }
    .swe-lb-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .swe-lb-kpi { background: var(--swe-bg-card); border: 1px solid rgba(139, 92, 246, 0.1); border-radius: var(--swe-radius-sm); padding: 10px 8px; text-align: center; }
    .swe-lb-kpi-val { font-size: 18px; font-weight: 800; color: #fff; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .swe-lb-kpi-label { font-size: 9.5px; color: var(--swe-text-2); margin-top: 4px; }
    .swe-lb-hint { font-size: 10px; color: var(--swe-text-2); margin: -4px 0 10px; }
    .swe-lb-section { margin-top: 12px; }
    .swe-lb-section:first-of-type { margin-top: 0; }
    .swe-lb-section-head { margin-bottom: 8px; }
    .swe-lb-section-title { font-size: 12.5px; font-weight: 700; color: var(--swe-text); display: flex; align-items: center; gap: 6px; }
    .swe-lb-section-title svg { width: 14px; height: 14px; flex-shrink: 0; }
    .swe-lb-section-sub { font-size: 10px; color: var(--swe-text-2); margin-top: 2px; }
    .swe-lb-list { display: flex; flex-direction: column; gap: 6px; }
    .swe-lb-game, .swe-lb-friend { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: var(--swe-radius-sm); background: var(--swe-bg-card); border: 1px solid rgba(139, 92, 246, 0.08); text-decoration: none; transition: border-color 0.2s, transform 0.2s; }
    .swe-lb-game:hover, .swe-lb-friend:hover { border-color: rgba(139, 92, 246, 0.3); transform: translateY(-1px); }
    .swe-lb-rank { width: 22px; text-align: center; font-size: 12px; font-weight: 800; color: var(--swe-text-2); flex-shrink: 0; font-variant-numeric: tabular-nums; }
    .swe-lb-rank-top { color: var(--swe-amber); }
    .swe-lb-game .swe-list-img { width: 88px; height: 34px; object-fit: cover; border-radius: 4px; flex-shrink: 0; background: rgba(139, 92, 246, 0.05); }
    .swe-lb-game-info, .swe-lb-friend-info { flex: 1; min-width: 0; }
    .swe-lb-game-name { font-size: 12px; font-weight: 600; color: var(--swe-text-bright); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-lb-game-meta { font-size: 10px; color: var(--swe-text-2); margin-top: 3px; display: flex; align-items: center; gap: 6px; }
    .swe-lb-wishers { display: flex; align-items: center; }
    .swe-lb-wisher { width: 16px; height: 16px; border-radius: 50%; object-fit: cover; border: 1px solid rgba(255, 255, 255, 0.2); margin-left: -5px; background: rgba(139, 92, 246, 0.15); }
    .swe-lb-wisher:first-child { margin-left: 0; }
    .swe-lb-avatar { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; flex-shrink: 0; background: rgba(139, 92, 246, 0.15); }
    .swe-lb-avatar-empty { display: block; border: 1px dashed rgba(139, 92, 246, 0.3); }
    .swe-lb-friend-name { font-size: 12px; font-weight: 600; color: var(--swe-text-bright); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .swe-lb-friend-id { font-size: 9px; color: var(--swe-text-2); margin-top: 1px; }
    .swe-lb-count { font-size: 12px; font-weight: 800; color: var(--swe-accent); flex-shrink: 0; font-variant-numeric: tabular-nums; }
    .swe-lb-footer { text-align: center; font-size: 10px; color: var(--swe-text-2); padding: 10px 0 2px; opacity: 0.7; }

    /* 区域比价：只出现在侧边栏内部 */
    .swe-rc { margin: 0 0 12px; padding: 10px 12px; border: 1px solid rgba(139, 92, 246, 0.22); border-radius: 10px; background: rgba(15, 19, 42, 0.55); }
    .swe-rc-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .swe-rc-title { display: inline-flex; align-items: center; gap: 6px; min-width: 0; font-size: 13px; font-weight: 700; color: #fff; }
    .swe-rc-title svg { width: 14px; height: 14px; flex-shrink: 0; }
    .swe-rc-label { display: block; margin-top: 8px; font-size: 11px; color: var(--swe-text-2); }
    .swe-rc-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; }
    .swe-rc-home { width: auto; min-width: 140px; max-width: 220px; }
    .swe-rc-chip[disabled]:not(.active) { opacity: 0.4; cursor: default; }
    .swe-rc-note { margin-top: 8px; font-size: 11px; line-height: 1.45; color: var(--swe-text-2); }
    .swe-rc-line { display: block; margin-top: 2px; font-size: 10px; line-height: 1.3; color: #4ade80; }
    `;

    // ============================================================
    //  国际化
    // ============================================================
    const ZH = {
        total: '总计', games: '游戏', searchPlaceholder: '搜索游戏名称\u2026',
        filter: '筛选', sortBy: '排序', clearFilter: '清除筛选',
        exportCSV: 'CSV', exportJSON: 'JSON',
        exportBtn: '导出', exportJsonOpt: '导出 JSON', exportCsvOpt: '导出 CSV',
        dataMgmtSection: '数据管理',
        exportFailed: '导出失败', exportNoData: '没有数据可导出', exportSuccess: '导出成功',
        // v1.8.0 缓存导出 / 导入（跨浏览器迁移；不含 API Key 与设置）
        cacheBackupHelp: '导出/导入本脚本的全部本地缓存（愿望单条目、封面、中文名、价格历史、拥有状态等），用于换浏览器或清缓存前迁移。不包含 API Key 与设置项。',
        cacheExport: '导出缓存', cacheImport: '导入缓存',
        cacheExportEmpty: '没有可导出的缓存',
        cacheExportDone: '缓存已导出（{items} 条愿望单条目 + {keys} 个缓存键）',
        cacheExportFail: '缓存导出失败：{msg}',
        cacheImportConfirm: '导入会覆盖当前愿望单缓存（备份中不存在的缓存键保持不变），导入完成后页面将刷新。确定继续？',
        cacheImportInvalid: '不是有效的愿望单缓存备份文件',
        cacheImportNoItems: '备份里没有可导入的缓存数据',
        cacheImportAccountMismatch: '备份来自账号 {from}，当前账号是 {to}。继续导入可能串档，仍要继续？',
        cacheImportVersionMismatch: '备份的缓存版本是 {from}，当前版本是 {to}。继续导入可能出现显示异常，仍要继续？',
        cacheImportDone: '已导入 {items} 条愿望单条目与 {keys} 个缓存键，页面即将刷新',
        cacheImportFail: '缓存导入失败：{msg}',
        cacheImportCancelled: '已取消导入',
        cacheImportReading: '正在读取备份文件\u2026',
        cacheExporting: '正在收集缓存\u2026',
        closeBtn: '关闭', loadAll: '加载全部', refreshData: '更新数据', loading: '加载中\u2026', loadingDone: '加载完成',
        // v1.5.0 愿望单管理（替代已移除的截图功能）
        manageBtn: '愿望单管理',
        manageTitle: '愿望单管理',
        manageWishSection: '批量移除愿望单',
        manageWishDesc: '从当前愿望单移除所选游戏（不可撤销，仅对本人愿望单生效）',
        manageFollowSection: '批量取关游戏',
        manageFollowDesc: '取关所选的已关注游戏（不可撤销）',
        manageCuratorSection: '批量取关鉴赏家',
        manageCuratorDesc: '取关所选鉴赏家（不可撤销）',
        manageLoadList: '加载列表', manageLoading: '加载中…', manageSelectAll: '全选', manageInvert: '反选',
        manageRun: '执行', manageSelectedN: '已选 {n} 项', manageEmptyList: '列表为空',
        manageLoadFail: '列表加载失败：{msg}', manageNothing: '未选择任何项目',
    manageNoSession: '未登录或会话已过期：请先登录 Steam 商店再执行移除',
        manageConfirmTitle: '确认执行「{action}」',
        manageConfirmBody: '即将对 {n} 个项目执行此操作，此操作不可撤销。',
        manageRunNow: '确认执行', manageCancel: '取消',
        manageDoneOk: '{action}完成：成功 {ok} 个，失败 {fail} 个',
        rcToggle: '区域比价', rcTitle: '区域比价', rcHome: '账户区', rcPicks: '比价区', rcStart: '开始比价',
        rcRunning: '正在读取{name}（{done}/{total}）', rcLimit: '已选 {n} / {max} 个区，账户区始终计入',
        rcFilterAll: '全部', rcFilterCheaper: '比本区便宜', rcFilterSale: '所选区打折',
        rcNeedItems: '请先加载愿望单', rcDone: '比价完成，{cheap} 款比本区便宜',
        rcRefresh: '刷新数据', rcNoData: '本轮没取到任何区的报价',
        rcRegionFail: '这些区没取到报价：{list}',
        rcAllFailed: '比价失败：{n} 个区都没取到报价（{list}）',
        rcPartial: '{ok} 个区取到报价，{bad} 个区失败（{list}）',
        rcUsdNote: '土耳其、阿根廷、南亚与独联体美元区已按美元结算，价格与美区同源',
        rcUsdChip: '{name}：Steam 已按美元结算',
        rcMismatch: '{n} 个区返回的币种与该区不符，已跳过', rcLineTip: '所选区里的最低标价。副行含折合账户区的金额，以及该区 Steam 史低',
        rcHomeTag: '本区', rcSave: '省 {n}%', rcHint: '卡片上仍是愿望单现价。点「开始比价」后，主价格会换成所选区的标价。',
        rcItadMissing: '未配置 ITAD Key，比价不含各区史低', rcItadSetup: '配置 ITAD Key',
        rcHistLow: '史低', rcAtLow: '已达史低', rcItadRunning: '正在读取{name}史低（{done}/{total}）',
        itadSectionTitle: 'ITAD 区域史低', itadKeyLabel: 'API Key',
        itadKeyHelp: '在 isthereanydeal.com 免费申请。比价时用它查询所选区域的 Steam 史低，Key 只保存在本地浏览器。',
        itadTest: '测试', itadTesting: '正在测试 ITAD Key…', itadTestOk: 'ITAD Key 可用', itadTestFail: 'ITAD Key 无效或网络失败', itadNeedKey: '请先填写 ITAD API Key',
        loadingProgress: '已加载 {loaded} 款',
        dataNote: '数据仅供参考，实际以系统记录为准', noData: '暂无数据',
        clearCache: '清除缓存', clearCacheConfirm: '确定要清除所有缓存并刷新页面吗？',
        cacheRestored: '已恢复 {count} 条缓存数据', cacheExpired: '缓存已过期',
        loadStatusInit: '正在初始化\u2026', loadStatusCache: '正在恢复缓存\u2026',
        loadStatusFetch: '正在加载第{page}页\u2026 ({loaded}/{total})',
        loadStatusDone: '加载完成', loadStatusEnrich: '正在补充详情\u2026 ({done}/{total})', loadStatusRateLimited: '触发 Steam 限流，等待 60 秒后重试\u2026',
        loadingWishlist: '正在加载愿望单\u2026',
        progressOverall: '已加载 {done}/{total}',
        loadCancel: '取消', loadCancelling: '正在取消\u2026', loadCancelled: '已取消加载，已就绪的条目可继续浏览',
        discEndTitle: '折扣截止：{date}', discEndDay: '天', discEndHour: '时', discEndMin: '分',
        hlBarCurrent: '当前合计', hlBarDiscounted: '打折', hlBarAtLow: '已达史低', hlBarLowSum: '史低合计', hlBarSave: '等史低可省',
        hlBarScope: '史低数据：已扫描 {scanned}/{total} 款打折游戏', hlBarNotScanned: '史低数据未扫描', hlBarScanning: '正在扫描史低 {done}/{total}…',
        hlBarScanTip: '扫描打折游戏的史低（默认只查折扣最高的 40 款，可在「分析」页切到全部）',
        hlBarOnlyAtLow: '只看史低 ({n})', hlBarOnlyAtLowTip: '只显示已达史低的游戏', hlBarShowAll: '显示全部', hlBarShowAllTip: '退出「只看史低」',
        hlBarWaitSave: '等到史低再省', hlBadgeWait: '等一等',
        hlCardCopy: '复制决策卡', hlCardCopyTip: '生成一段可粘贴到 QQ 群 / 朋友圈的购买决策战报',
        hlCardCopied: '决策卡已复制，去粘贴晒单吧', hlCardCopyFail: '复制失败，请手动截图',
        hlCardNone: '还没有史低扫描数据，先扫一次',
        hlCardTitle: '特卖愿望单决策战报', hlCardScope: '（已扫描 {scanned}/{total} 款打折游戏）',
        hlCardBuyLine: '史低直接买：{n} 款，共 {v}',
        hlCardOkLine: '近史低可入：{n} 款',
        hlCardWaitLine: '建议等一等：{n} 款，等到史低再省 {v}',
        hlCardFoot: '—— SteamKit 愿望单分析 · steamkit.cn',
        onlyAtLow: '已达史低',
        atLowCartBtn: '加购史低项', atLowCartNoTarget: '没有已达史低的游戏可加购', atLowCartNone: '没有可加购的项目',
        atLowCartChecking: '正在核对已拥有状态…', atLowCartResolving: '正在解析购买项…（{n} 款）',
        atLowCartAdding: '正在加购 {done}/{total}…', atLowCartDone: '已加购 {ok} 款',
        atLowCartConfirm: '将把 {n} 款已达史低的游戏加入购物车（自动跳过免费、已拥有、无购买项与重复项）',
        atLowCartSkipOwned: '已拥有 {n}', atLowCartSkipFree: '免费 {n}', atLowCartSkipNoPrice: '无价格 {n}',
        atLowCartSkipNoOption: '无购买项 {n}', atLowCartSkipDuplicate: '重复 {n}', atLowCartSkipNotAtLow: '非史低 {n}', atLowCartSkipFailed: '失败 {n}',
        coveragePartial: '统计基于已就绪的 {done}/{total} 款，其余详情后台补充中，完成后自动刷新',
        coverageBlocked: 'Steam 限流，{done}/{total} 款已就绪；其余可稍后继续补充',
        bgEnrichRunning: '后台补充详情中 {done}/{total}（面板可正常使用）',
        bgEnrichDone: '详情补充完成', bgEnrichPartial: '还有 {n} 款详情未补齐',
        bgEnrichBlocked: '被 Steam 限流，{n} 款详情未补齐，可稍后点「继续补充详情」',
        bgEnrichBudget: '已到后台补充时间上限，{n} 款详情未补齐',
        enrichRetry: '继续补充详情',
        enrichBrowseHint: '正在补充详情 {done}/{total}，列表可先浏览',
        statsLoadingHint: '正在补充游戏详情（{done}/{total}），完成后自动展示统计，可先浏览「愿望单」列表',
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
        tabOverview: '概览', tabWishlist: '愿望单', tabAnalytics: '分析', tabTrends: '趋势', tabDynamics: '动态', tabLeaderboard: '排行榜',
        cardView: '封面视图', listView: '列表视图', coverView: '横板封面',
        // v1.4.8 好友愿望单排行榜
        lbTitle: '好友愿望单排行榜', lbRefresh: '刷新', lbNoKey: '未配置 Steam Web API Key',
        lbNoKeySub: '该功能需要 Steam Web API Key 才能获取好友列表与愿望单数据',
        lbGotoSettings: '去配置', lbLoading: '正在获取好友愿望单\u2026', lbUpdating: '正在增量更新\u2026', lbPartialEmpty: '已获取的结果会立即显示', lbEmpty: '未获取到好友愿望单数据',
        lbCacheNote: '7 天内使用缓存，可手动刷新',
        lbError: '加载失败', lbPrivateErr: '好友列表不可见，请检查 Steam 隐私设置', lbNoSteamid: '无法识别当前账号 SteamID',
        lbFriends: '好友', lbCovered: '已统计', lbGames: '去重游戏', lbTotalWish: '愿望单条目',
        lbHotTitle: '好友愿望单热门榜', lbHotSub: '被最多好友加入愿望单的游戏', lbFriendRankTitle: '好友愿望单数量榜',
        lbWishers: '{n} 位好友想要', lbPrivateHint: '部分好友愿望单为私密或为空', lbUpdated: '更新于 {time}',
        lbSteamApiTitle: 'Steam Web API 设置', lbSteamKeyLabel: 'Steam Web API Key',
        lbSteamKeyHelp: '用于获取好友列表与愿望单排行榜，在 steamcommunity.com/dev/apikey 免费申请，Key 仅保存在本地浏览器',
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
        heatmapAll: '全部', heatmapLess: '少', heatmapMore: '多',
        heatmapTotal: '总', heatmapPeak: '峰值', heatmapAvg: '日均',
        // AI 分析 & 设置
        settingsTitle: '设置', save: '保存', saved: '已保存',
        aiSectionTitle: 'AI 设置', aiApiUrlLabel: 'API 地址', aiApiKeyLabel: 'API Key', aiModelLabel: '模型名称',
        aiApiUrlHelp: '默认为 DeepSeek 官方 API 地址，也可填入其他兼容 OpenAI 格式的 API 地址',
        aiApiKeyHelp: '在 platform.deepseek.com 注册并创建 API Key（sk- 开头），Key 仅保存在本地浏览器',
        aiModelHelp: '默认为 deepseek-v4-pro，可修改为其他模型名称',
        aiTitle: 'AI 犀利点评', aiSubtitle: '让 AI 毒舌总结你的愿望单',
        aiStart: '开始分析', aiAnalyzing: '分析中…', aiRetry: '重试', aiReanalyze: '重新分析',
        aiEmptyHint: 'AI 将从愿望单概况、消费画像、偏好画像、亮点槽点、入手建议五个维度犀利点评',
        aiNotConfigured: '未配置 AI API Key，请先在顶部设置中配置',
        aiGotoSettings: '去配置', aiFailed: '分析失败', aiTruncated: 'AI 响应因长度限制被截断，已修复恢复部分结果',
        aiSecOverview: '愿望单概况', aiSecSpending: '消费画像', aiSecPreference: '偏好画像', aiSecHighlights: '亮点槽点', aiSecAdvice: '入手建议',
        chartValueBreakdown: '价值构成', chartStatusDist: '状态分布', fullPrice: '全价',
        chartAaaWish: '大作夙愿', aaaWishSub: '年度大作 × 愿望单', aaaWishEmpty: '愿望单中暂无匹配的年度大作',
        aaaWishLoading: '正在获取年度大作数据…', aaaWishSoon: '即将发售', aaaWishOwned: '已拥有', aaaWishNotOwned: '未拥有',
        priceFree: '免费', priceLt50: '<50', price50_100: '50-100', price100_200: '100-200',
        price200_500: '200-500', priceGte500: '500+', priceNoPrice: '无价格',
        chartUpcoming: '待上市游戏', up30: '30天内', up90: '90天内', upLater: '更远', upTBA: '未定日期',
        // v1.1.3 待上市 Top 5 倒计时标签
        upTopTitle: '即将上市 Top 5', upDay: '{n}天后', upToday: '今天发售', upReleased: '已发售', upTbaLabel: '未定',
        disc0: '0%', disc1_25: '1-25%', disc26_50: '26-50%', disc51_75: '51-75%', disc76plus: '76%+',
        // v1.1.0 我的类别统计
        chartCategory: '我的类别分布', catUncategorized: '未分类', catNoCategory: '暂无类别', categoryView: '类别视图',
        // v1.19.0 分类标签视图
        tagView: '标签视图', tagSearchPlaceholder: '搜索标签…', tagMatchAny: '任一匹配', tagMatchAll: '同时包含', tagClear: '清空',
        tagAll: '全部', tagSelectedN: '已选 {n} 个标签', tagAnalysisTitle: '标签分析',
        tagHit: '命中', tagValue: '总价值', tagAvgPrice: '均价', tagDiscounted: '打折', tagComingSoon: '待发售', tagOwned: '已拥有',
        tagCoverage: '标签覆盖 {tagged}/{total}', tagLoading: '标签加载中 {done}/{total}', tagLoadFail: '标签加载失败', tagRetry: '重试',
        tagEmpty: '暂无标签数据（等待加载，或该愿望单没有公开标签）', tagNoMatch: '没有匹配的标签',
        tagHint: '点击左侧标签筛选愿望单；可多选，切换「任一匹配 / 同时包含」组合不同品类。',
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
        // v1.1.0 愿望单增强
        onlyOwned: '仅显示已拥有', batchManage: '批量管理', batchExit: '退出批量',
        selectAll: '全选', unselectAll: '取消全选', removeSelected: '移除选中',
        batchSelectedCount: '已选 {count} 项', batchEmpty: '未选择任何项目',
        batchRemoveConfirm: '确定要从愿望单移除以下 {count} 款游戏吗？此操作不可撤销。',
        batchRemoveTitle: '批量移除愿望单', batchRemoving: '正在移除\u2026 ({done}/{total})',
        batchRemoveDone: '已移除 {done} 款游戏', batchRemoveFailed: '{failed} 款移除失败',
        batchRemoveSingleFail: '移除失败', ownedYes: '已拥有', ownedNo: '未拥有',
        // v1.6.0 一键移除已在库（核对拥有状态 → 自动选中已拥有 → 复用批量移除确认链路）
        removeOwned: '移除已在库', removeOwnedNone: '愿望单中没有已在库的游戏',
        // v1.4.28 购物车联动（与「Steam 购物车增强」SCE 共用暂存箱）
        cartAdd: '加入购物车', cartShelve: '加入暂存箱', cartBatchAdd: '批量加入购物车', cartBatchShelve: '批量暂存',
        cartAdded: '已加入购物车', cartShelved: '已加入暂存箱',
        cartAddFail: '加入购物车失败', cartNoOption: 'Steam 没有返回购买项，这款游戏可能不可购买',
        cartFree: '免费游戏无需购买', cartShelfWriteFail: '暂存箱写入失败（浏览器存储不可用）',
        cartBatchDone: '已加购 {ok} 项，失败 {bad} 项', cartBatchShelveDone: '已暂存 {ok} 项，失败 {bad} 项',
        cartAddTitle: '加入 Steam 购物车', cartShelveTitle: '加入暂存箱（暂不购买，之后可一键加回）',
        cartStateInCart: '已在购物车', cartStateShelved: '已暂存',
        phLoading: '查询史低\u2026', phNone: '无史低', phLow: '史低', phNear: '距史低', phHigh: '距史低',
        phHistLow: '史低 {price}', phDistFromLow: '距史低 +{pct}%', priceHistError: '价格历史查询失败',
        // v1.4.6 进包次数 & 乌区官方史低（参考 Keylol-Steam-Barter.js）
        bundleTimes: '进过{n}包', bundleTitle: '此游戏曾出现在 {n} 个 bundle 中（数据来源: Barter.vg）',
        uaLowestRow: '乌区官方史低', uaLowestNote: 'Steam 商店乌克兰区官方史低（数据来源: 其乐 SteamDB 代理）', uaLowestNone: '暂无乌区史低数据',
        // v1.2.0 史低分析 & AI 价格预测
        histLowSection: '史低价格分析', histLowSectionSub: '查询打折游戏历史最低价',
        histLowScan: '扫描史低', histLowScanning: '正在扫描史低\u2026 ({done}/{total})', histLowScanDone: '史低扫描完成',
        histLowRecent: '最近折扣', histLowAll: '全部打折',
        histLowRecentNote: '默认只查折扣最高的 {n} 款（共 {total} 款在打折）',
        histLowAtLow: '已达史低', histLowNearLow: '接近史低', histLowAboveLow: '高于史低', histLowNoData: '无史低数据',
        histLowSummary: '共 {total} 款打折游戏', histLowAtLowCount: '已达史低', histLowNearLowCount: '接近史低', histLowAboveLowCount: '高于史低',
        histLowGame: '游戏', histLowCurrent: '当前价', histLowLowest: '史低价', histLowDiscount: '当前折扣', histLowMaxCut: '历史最大折扣',
        histLowSource: '数据源', histLowDate: '史低日期', histLowTrend: '折扣趋势',
        aiPredictTitle: 'AI 价格预测', aiPredictSub: '基于历史价格趋势预测入手时机',
        aiPredictStart: 'AI 预测', aiPredictAnalyzing: 'AI 正在分析价格趋势\u2026', aiPredictRetry: '重新预测',
        aiPredictNoData: '需要先扫描史低数据', aiPredictHint: 'AI 分析打折游戏的历史价格走势，预测是否值得入手或继续等待',
        aiPredictBuyNow: '建议入手', aiPredictWait: '建议等待', aiPredictHistoricalLow: '史低突破预测',
        aiPredictSecSummary: '总体分析', aiPredictSecBuyNow: '建议入手', aiPredictSecWait: '建议等待', aiPredictSecBreakthrough: '史低突破预测',
        ownershipChecking: '正在检查拥有状态\u2026 ({done}/{total})', ownershipCheckFailed: '拥有状态检查失败',
        wishlistRemoveOk: '已从愿望单移除',
        quarterLabel: 'Q', monthLabels: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
        // v1.3.0 通用游戏搜索
        gsPlaceholder: '搜索游戏（中文/拼音/英文）',
        gsHeader: '搜索结果', gsEmpty: '未找到匹配游戏', gsTypeWishlist: '愿望单', gsOpenStore: '打开商店页',
        gsBack: '返回', gsBackHint: '返回{tab}',
        dpLoading: '正在获取游戏详情…', dpError: '加载失败', dpRetry: '重试', dpFree: '免费',
        dpDeveloper: '开发商', dpPublisher: '发行商', dpRelease: '发行日期', dpPlatforms: '平台', dpPrice: '价格',
        dpStorePage: '商店页面', dpRegionPrices: '多地区比价', dpHistLow: '史低分析',
        dpLoadingPrices: '正在查询地区价格…', dpLoadingHist: '正在查询史低…',
        dpUserRegion: '本地区', dpLowest: '最低价', dpNoPrice: '暂无价格', dpPriceFailed: '部分地区查询失败',
        dpRegionCol: '地区', dpCnyCol: '折合 CNY', dpHomeCol: '折合 {cur}',
        dpUsdNote: '土耳其、阿根廷、南亚与独联体美元区已按美元结算，与美区同价属正常',
        dpHistLowPrice: '史低价', dpHistLowDate: '史低日期', dpHistLowStore: '史低商店', dpHistLowSource: '数据源',
        dpHistLowCurr: '当前价', dpHistLowMaxCut: '历史最大折扣', dpHistLowNoData: '暂无史低数据',
        dpAtLow: '已达史低', dpNearLow: '接近史低', dpAboveLow: '高于史低', dpDistFromLow: '距史低 +{pct}%',
        dpNoData: '暂无数据',
        // v1.3.3 最后更新时间
        lastUpdate: '最后更新', lastUpdateShort: '更新',
        // v1.3.9 跨区送礼计算
        dpGiftCalc: '跨区送礼计算', dpGiftSender: '赠送方', dpGiftRecipient: '收礼方',
        dpGiftSameRegion: '两地为同一地区，可直接赠送', dpGiftSamePrice: '两地价格相同',
        dpGiftWithin15: '\u2705 差价在15%以内，可正常赠送', dpGiftExceed15: '\u26a0\ufe0f 差价超出15%，需支付较高价',
        dpGiftFreeGame: '\u274c 免费游戏无法赠送', dpGiftDiff: '价格差异', dpGiftRequired: '赠礼所需',
        dpGiftSenderPrice: '赠送方价格', dpGiftRecipientPrice: '收礼方价格', dpGiftRecommended: '建议购买方',
        dpGiftBestTitle: '\u{1F381} 最佳跨区送礼推荐', dpGiftBestFrom: '从', dpGiftBestTo: '赠送至',
        dpGiftBestSaving: '可省', dpGiftBestNone: '本地区已是最低价，无需跨区赠送',
        dpGiftNoPrice: '缺少地区价格数据，无法计算', dpGiftSelectBoth: '请选择赠送方和收礼方地区',
        dpGiftCost: '赠礼成本', dpGiftVsLocal: '相比本地区直购',
    };
    const ZH_TW = { ...ZH,
        total: '總計', games: '遊戲', searchPlaceholder: '搜尋遊戲名稱\u2026',
        filter: '篩選', clearFilter: '清除篩選', loading: '載入中\u2026', loadingDone: '載入完成',
        noData: '暫無資料', clearCache: '清除快取', cacheRestored: '已恢復 {count} 條快取資料', cacheExpired: '快取已過期',
        cacheBackupHelp: '匯出/匯入本腳本的全部本機快取（願望單條目、封面、中文名、價格歷史、擁有狀態等），用於換瀏覽器或清快取前遷移。不包含 API Key 與設定項。',
        cacheExport: '匯出快取', cacheImport: '匯入快取',
        cacheExportEmpty: '沒有可匯出的快取',
        cacheExportDone: '快取已匯出（{items} 條願望單條目 + {keys} 個快取鍵）',
        cacheExportFail: '快取匯出失敗：{msg}',
        cacheImportConfirm: '匯入會覆蓋目前願望單快取（備份中不存在的快取鍵維持不變），匯入完成後頁面將重新整理。確定繼續？',
        cacheImportInvalid: '不是有效的願望單快取備份檔',
        cacheImportNoItems: '備份裡沒有可匯入的快取資料',
        cacheImportAccountMismatch: '備份來自帳號 {from}，目前帳號是 {to}。繼續匯入可能串檔，仍要繼續？',
        cacheImportVersionMismatch: '備份的快取版本是 {from}，目前版本是 {to}。繼續匯入可能出現顯示異常，仍要繼續？',
        cacheImportDone: '已匯入 {items} 條願望單條目與 {keys} 個快取鍵，頁面即將重新整理',
        cacheImportFail: '快取匯入失敗：{msg}',
        cacheImportCancelled: '已取消匯入',
        cacheImportReading: '正在讀取備份檔\u2026',
        cacheExporting: '正在收集快取\u2026',
        loadStatusCache: '正在恢復快取\u2026', loadStatusFetch: '正在載入第{page}頁\u2026 ({loaded}/{total})',
        loadStatusDone: '載入完成', loadStatusEnrich: '正在補充詳情\u2026 ({done}/{total})', loadStatusRateLimited: '觸發 Steam 限流，等待 60 秒後重試\u2026',
        loadingWishlist: '正在載入願望單\u2026',
        progressOverall: '已載入 {done}/{total}',
        loadCancel: '取消', loadCancelling: '正在取消\u2026', loadCancelled: '已取消載入，已就緒的項目可繼續瀏覽',
        discEndTitle: '折扣截止：{date}', discEndDay: '天', discEndHour: '時', discEndMin: '分',
        hlBarCurrent: '目前合計', hlBarDiscounted: '打折', hlBarAtLow: '已達史低', hlBarLowSum: '史低合計', hlBarSave: '等史低可省',
        hlBarScope: '史低資料：已掃描 {scanned}/{total} 款打折遊戲', hlBarNotScanned: '史低資料未掃描', hlBarScanning: '正在掃描史低 {done}/{total}…',
        hlBarScanTip: '掃描打折遊戲的史低（預設只查折扣最高的 40 款，可在「分析」頁切到全部）',
        hlBarOnlyAtLow: '只看史低 ({n})', hlBarOnlyAtLowTip: '只顯示已達史低的遊戲', hlBarShowAll: '顯示全部', hlBarShowAllTip: '離開「只看史低」',
        hlBarWaitSave: '等到史低再省', hlBadgeWait: '等一等',
        hlCardCopy: '複製決策卡', hlCardCopyTip: '產生一段可貼到 QQ 群 / 朋友圈的購買決策戰報',
        hlCardCopied: '決策卡已複製，去貼上曬單吧', hlCardCopyFail: '複製失敗，請手動截圖',
        hlCardNone: '還沒有史低掃描資料，先掃一次',
        hlCardTitle: '特賣願望單決策戰報', hlCardScope: '（已掃描 {scanned}/{total} 款打折遊戲）',
        hlCardBuyLine: '史低直接買：{n} 款，共 {v}',
        hlCardOkLine: '近史低可入：{n} 款',
        hlCardWaitLine: '建議等一等：{n} 款，等到史低再省 {v}',
        hlCardFoot: '—— SteamKit 願望單分析 · steamkit.cn',
        onlyAtLow: '已達史低',
        atLowCartBtn: '加購史低項', atLowCartNoTarget: '沒有已達史低的遊戲可加購', atLowCartNone: '沒有可加購的項目',
        atLowCartChecking: '正在核對已擁有狀態…', atLowCartResolving: '正在解析購買項…（{n} 款）',
        atLowCartAdding: '正在加購 {done}/{total}…', atLowCartDone: '已加購 {ok} 款',
        atLowCartConfirm: '將把 {n} 款已達史低的遊戲加入購物車（自動跳過免費、已擁有、無購買項與重複項）',
        atLowCartSkipOwned: '已擁有 {n}', atLowCartSkipFree: '免費 {n}', atLowCartSkipNoPrice: '無價格 {n}',
        atLowCartSkipNoOption: '無購買項 {n}', atLowCartSkipDuplicate: '重複 {n}', atLowCartSkipNotAtLow: '非史低 {n}', atLowCartSkipFailed: '失敗 {n}',
        coveragePartial: '統計基於已就緒的 {done}/{total} 款，其餘詳情背景補充中，完成後自動重新整理',
        coverageBlocked: 'Steam 限流，{done}/{total} 款已就緒；其餘可稍後繼續補充',
        bgEnrichRunning: '背景補充詳情中 {done}/{total}（面板可正常使用）',
        bgEnrichDone: '詳情補充完成', bgEnrichPartial: '還有 {n} 款詳情未補齊',
        bgEnrichBlocked: '被 Steam 限流，{n} 款詳情未補齊，可稍後點「繼續補充詳情」',
        bgEnrichBudget: '已到背景補充時間上限，{n} 款詳情未補齊',
        enrichRetry: '繼續補充詳情',
        enrichBrowseHint: '正在補充詳情 {done}/{total}，列表可先瀏覽',
        statsLoadingHint: '正在補充遊戲詳情（{done}/{total}），完成後自動展示統計，可先瀏覽「願望單」列表',
        tabOverview: '概覽', tabWishlist: '願望單', tabAnalytics: '分析', tabTrends: '趨勢', tabDynamics: '動態', tabLeaderboard: '排行榜',
        cardView: '封面視圖', listView: '列表視圖', coverView: '橫板封面',
        chartCategory: '我的類別分佈', catUncategorized: '未分類', catNoCategory: '暫無類別', categoryView: '類別視圖',
        // v1.19.0 分類標籤視圖
        tagView: '標籤視圖', tagSearchPlaceholder: '搜尋標籤…', tagMatchAny: '任一匹配', tagMatchAll: '同時包含', tagClear: '清空',
        tagAll: '全部', tagSelectedN: '已選 {n} 個標籤', tagAnalysisTitle: '標籤分析',
        tagHit: '命中', tagValue: '總價值', tagAvgPrice: '均價', tagDiscounted: '打折', tagComingSoon: '待發售', tagOwned: '已擁有',
        tagCoverage: '標籤覆蓋 {tagged}/{total}', tagLoading: '標籤載入中 {done}/{total}', tagLoadFail: '標籤載入失敗', tagRetry: '重試',
        tagEmpty: '暫無標籤資料（等待載入，或該願望單沒有公開標籤）', tagNoMatch: '沒有匹配的標籤',
        tagHint: '點擊左側標籤篩選願望單；可多選，切換「任一匹配 / 同時包含」組合不同品類。',
        // v1.1.3 待上市 Top 5
        upTopTitle: '即將上市 Top 5', upDay: '{n}天後', upToday: '今天發售', upReleased: '已發售', upTbaLabel: '未定',
        // v1.5.0 愿望单管理（替代已移除的截图功能）
        manageBtn: '願望單管理',
        manageTitle: '願望單管理',
        manageWishSection: '批量移除願望單',
        manageWishDesc: '從當前願望單移除所選遊戲（不可撤銷，僅對本人願望單生效）',
        manageFollowSection: '批量取關遊戲',
        manageFollowDesc: '取關所選的已關注遊戲（不可撤銷）',
        manageCuratorSection: '批量取關鑑賞家',
        manageCuratorDesc: '取關所選鑑賞家（不可撤銷）',
        manageLoadList: '載入列表', manageLoading: '載入中…', manageSelectAll: '全選', manageInvert: '反選',
        manageRun: '執行', manageSelectedN: '已選 {n} 項', manageEmptyList: '列表為空',
        manageLoadFail: '列表載入失敗：{msg}', manageNothing: '未選擇任何項目',
    manageNoSession: '未登入或會話已過期：請先登入 Steam 商店再執行移除',
        manageConfirmTitle: '確認執行「{action}」',
        manageConfirmBody: '即將對 {n} 個項目執行此操作，此操作不可撤銷。',
        manageRunNow: '確認執行', manageCancel: '取消',
        manageDoneOk: '{action}完成：成功 {ok} 個，失敗 {fail} 個',
    };
    const EN = { ...ZH,
        total: 'Total', games: 'games', searchPlaceholder: 'Search game name\u2026',
        filter: 'Filter', clearFilter: 'Clear', loading: 'Loading\u2026', loadingDone: 'Loading Complete',
        loadAll: 'Load All', refreshData: 'Refresh Data', closeBtn: 'Close', exportFailed: 'Export failed', exportNoData: 'No data to export', exportSuccess: 'Export success',
        // v1.5.0 wishlist manager (replaces removed screenshot feature)
        manageBtn: 'Wishlist Manager',
        manageTitle: 'Wishlist Manager',
        manageWishSection: 'Batch-remove from wishlist',
        manageWishDesc: 'Remove selected games from the current wishlist (irreversible, own wishlist only)',
        manageFollowSection: 'Batch-unfollow games',
        manageFollowDesc: 'Unfollow the selected followed games (irreversible)',
        manageCuratorSection: 'Batch-unfollow curators',
        manageCuratorDesc: 'Unfollow the selected curators (irreversible)',
        manageLoadList: 'Load list', manageLoading: 'Loading…', manageSelectAll: 'All', manageInvert: 'Invert',
        manageRun: 'Run', manageSelectedN: '{n} selected', manageEmptyList: 'List is empty',
        manageLoadFail: 'Failed to load list: {msg}', manageNothing: 'Nothing selected',
    manageNoSession: 'Not signed in or session expired: sign in to the Steam store before removing',
        manageConfirmTitle: 'Confirm: {action}',
        manageConfirmBody: 'This will affect {n} item(s) and cannot be undone.',
        manageRunNow: 'Confirm', manageCancel: 'Cancel',
        manageDoneOk: '{action} finished: {ok} succeeded, {fail} failed',
        rcToggle: 'Region prices', rcTitle: 'Region prices', rcHome: 'Your region', rcPicks: 'Compare', rcStart: 'Compare',
        rcRunning: 'Reading {name} ({done}/{total})', rcLimit: '{n} / {max} regions, your region is always included',
        rcFilterAll: 'All', rcFilterCheaper: 'Cheaper than home', rcFilterSale: 'On sale abroad',
        rcNeedItems: 'Load the wishlist first', rcDone: 'Done. {cheap} games are cheaper than your region',
        rcRefresh: 'Refresh', rcNoData: 'No quotes from any region this round',
        rcRegionFail: 'No quotes from: {list}',
        rcAllFailed: 'Comparison failed: no quotes from {n} regions ({list})',
        rcPartial: '{ok} regions ok, {bad} failed ({list})',
        rcUsdNote: 'Turkey, Argentina, South Asia and the CIS USD zone bill in USD now — same price source as the US',
        rcUsdChip: '{name}: Steam bills in USD',
        rcMismatch: '{n} regions returned the wrong currency and were skipped', rcLineTip: 'Lowest local price among the selected regions, plus that region’s Steam historic low.',
        rcHomeTag: 'Home', rcSave: 'save {n}%', rcHint: 'Cards still show the wishlist price. Compare to replace it with the selected region price.',
        rcItadMissing: 'No ITAD key, so region compare has no historic lows', rcItadSetup: 'Add ITAD key',
        rcHistLow: 'Low', rcAtLow: 'At low', rcItadRunning: 'Reading {name} lows ({done}/{total})',
        itadSectionTitle: 'ITAD regional lows', itadKeyLabel: 'API Key',
        itadKeyHelp: 'Create a free key at isthereanydeal.com. Region compare uses it for Steam historic lows. The key stays in this browser.',
        itadTest: 'Test', itadTesting: 'Testing ITAD key…', itadTestOk: 'ITAD key works', itadTestFail: 'ITAD key was rejected or the network failed', itadNeedKey: 'Enter an ITAD API key first',
        noData: 'No Data', clearCache: 'Clear Cache', clearCacheConfirm: 'Clear all cache and reload?',
        cacheBackupHelp: 'Export/import all local caches of this script (wishlist items, covers, Chinese names, price history, ownership, etc.) to migrate to another browser or before clearing site data. API keys and settings are not included.',
        cacheExport: 'Export Cache', cacheImport: 'Import Cache',
        cacheExportEmpty: 'No cache to export',
        cacheExportDone: 'Cache exported ({items} wishlist items + {keys} cache keys)',
        cacheExportFail: 'Cache export failed: {msg}',
        cacheImportConfirm: 'Import will overwrite the current wishlist cache (cache keys absent from the backup are kept), and the page will reload afterwards. Continue?',
        cacheImportInvalid: 'Not a valid wishlist cache backup file',
        cacheImportNoItems: 'The backup contains no importable cache data',
        cacheImportAccountMismatch: 'The backup was exported from account {from}, but the current account is {to}. Importing may mix accounts. Continue anyway?',
        cacheImportVersionMismatch: 'The backup cache version is {from}, current version is {to}. Importing may cause display issues. Continue anyway?',
        cacheImportDone: 'Imported {items} wishlist items and {keys} cache keys. The page will reload shortly',
        cacheImportFail: 'Cache import failed: {msg}',
        cacheImportCancelled: 'Import cancelled',
        cacheImportReading: 'Reading backup file\u2026',
        cacheExporting: 'Collecting cache\u2026',
        cacheRestored: 'Restored {count} cached items', cacheExpired: 'Cache expired',
        loadStatusInit: 'Initializing\u2026', loadStatusCache: 'Restoring cache\u2026',
        loadStatusFetch: 'Loading page {page}\u2026 ({loaded}/{total})',
        loadStatusDone: 'Loading complete', loadStatusEnrich: 'Enriching\u2026 ({done}/{total})', loadStatusRateLimited: 'Rate limited by Steam, retrying in 60s\u2026',
        loadingWishlist: 'Loading wishlist\u2026',
        progressOverall: 'Loaded {done}/{total}',
        loadCancel: 'Cancel', loadCancelling: 'Cancelling\u2026', loadCancelled: 'Loading cancelled \u2014 items already ready stay browsable',
        discEndTitle: 'Discount ends: {date}', discEndDay: 'd', discEndHour: 'h', discEndMin: 'm',
        hlBarCurrent: 'Current total', hlBarDiscounted: 'On sale', hlBarAtLow: 'At historic low', hlBarLowSum: 'Historic-low total', hlBarSave: 'Extra at lows',
        hlBarScope: 'Historic lows: scanned {scanned}/{total} discounted games', hlBarNotScanned: 'Historic lows not scanned', hlBarScanning: 'Scanning lows {done}/{total}…',
        hlBarScanTip: 'Scan historic lows for discounted games (top 40 by discount by default; switch to all on the Analytics tab)',
        hlBarOnlyAtLow: 'At low only ({n})', hlBarOnlyAtLowTip: 'Show only games at their historic low', hlBarShowAll: 'Show all', hlBarShowAllTip: 'Leave "at low only"',
        hlBarWaitSave: 'Save at lows', hlBadgeWait: 'Wait',
        hlCardCopy: 'Copy decision card', hlCardCopyTip: 'Copy a shareable buying-decision summary for chat groups',
        hlCardCopied: 'Decision card copied', hlCardCopyFail: 'Copy failed, take a screenshot instead',
        hlCardNone: 'No historic-low scan yet — run a scan first',
        hlCardTitle: 'Wishlist Sale Decision Report', hlCardScope: '(scanned {scanned}/{total} discounted games)',
        hlCardBuyLine: 'Buy now at low: {n} games, {v} total',
        hlCardOkLine: 'Near low, fine to buy: {n} games',
        hlCardWaitLine: 'Better wait: {n} games, save {v} at lows',
        hlCardFoot: '—— SteamKit Wishlist Analysis · steamkit.cn',
        onlyAtLow: 'At historic low',
        atLowCartBtn: 'Add lows to cart', atLowCartNoTarget: 'No games at their historic low to add', atLowCartNone: 'Nothing to add',
        atLowCartChecking: 'Checking what you already own…', atLowCartResolving: 'Resolving purchase options… ({n})',
        atLowCartAdding: 'Adding {done}/{total}…', atLowCartDone: 'Added {ok}',
        atLowCartConfirm: 'Add {n} games at their historic low to the cart (free, owned, unresolvable and duplicate items are skipped)',
        atLowCartSkipOwned: 'owned {n}', atLowCartSkipFree: 'free {n}', atLowCartSkipNoPrice: 'no price {n}',
        atLowCartSkipNoOption: 'no purchase option {n}', atLowCartSkipDuplicate: 'duplicate {n}', atLowCartSkipNotAtLow: 'not at low {n}', atLowCartSkipFailed: 'failed {n}',
        coveragePartial: 'Stats are based on the {done}/{total} items already ready; the rest is being filled in the background and will refresh automatically',
        coverageBlocked: 'Rate limited by Steam: {done}/{total} items ready; the rest can be retried later',
        bgEnrichRunning: 'Filling in details in the background {done}/{total} (the panel is fully usable)',
        bgEnrichDone: 'Details complete', bgEnrichPartial: '{n} items still missing details',
        bgEnrichBlocked: 'Rate limited by Steam: {n} items still missing details - retry later with "Continue filling details"',
        bgEnrichBudget: 'Background time budget reached: {n} items still missing details',
        enrichRetry: 'Continue filling details',
        enrichBrowseHint: 'Enriching details {done}/{total} \u2014 the list is browsable meanwhile',
        statsLoadingHint: 'Fetching game details ({done}/{total}). Stats appear when done \u2014 browse the Wishlist list meanwhile.',
        priorityAsc: 'Priority \u2191', priorityDesc: 'Priority \u2193',
        nameAsc: 'Name A-Z', nameDesc: 'Name Z-A',
        priceAsc: 'Price \u2191', priceDesc: 'Price \u2193',
        discountDesc: 'Discount \u2193', discountAsc: 'Discount \u2191',
        addedDesc: 'Added \u2193', addedAsc: 'Added \u2191',
        reviewDesc: 'Review \u2193', reviewAsc: 'Review \u2191',
        onlyDiscounted: 'Discounted', allItems: 'All',
        tabOverview: 'Overview', tabWishlist: 'Wishlist', tabAnalytics: 'Analytics', tabTrends: 'Trends', tabDynamics: 'Dynamics', tabLeaderboard: 'Leaderboard',
        // v1.4.8 Friends wishlist leaderboard
        lbTitle: 'Friends Wishlist Leaderboard', lbRefresh: 'Refresh', lbNoKey: 'Steam Web API Key not configured',
        lbNoKeySub: 'A Steam Web API Key is required to fetch your friend list and wishlist data',
        lbGotoSettings: 'Configure', lbLoading: 'Fetching friends\u2019 wishlists\u2026', lbUpdating: 'Updating changed wishlists\u2026', lbPartialEmpty: 'Results appear as soon as they load', lbEmpty: 'No friends wishlist data',
        lbCacheNote: 'Cached for 7 days. Refresh to update now.',
        lbError: 'Load failed', lbPrivateErr: 'Friend list is private. Check your Steam privacy settings.', lbNoSteamid: 'Unable to detect your Steam ID',
        lbFriends: 'Friends', lbCovered: 'Indexed', lbGames: 'Unique Games', lbTotalWish: 'Wishlist Items',
        lbHotTitle: 'Most-Wishlisted by Friends', lbHotSub: 'Games added to the most friends\u2019 wishlists', lbFriendRankTitle: 'Friends by Wishlist Size',
        lbWishers: '{n} friends want', lbPrivateHint: 'Some wishlists are private or empty', lbUpdated: 'Updated {time}',
        lbSteamApiTitle: 'Steam Web API Settings', lbSteamKeyLabel: 'Steam Web API Key',
        lbSteamKeyHelp: 'Used to fetch the friend list and wishlist leaderboard. Get one for free at steamcommunity.com/dev/apikey. Stored locally only.',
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
        heatmapAll: 'All', heatmapLess: 'Less', heatmapMore: 'More',
        heatmapTotal: 'Total', heatmapPeak: 'Peak', heatmapAvg: 'Avg',
        // AI analysis & settings
        settingsTitle: 'Settings', save: 'Save', saved: 'Saved',
        exportBtn: 'Export', exportJsonOpt: 'Export JSON', exportCsvOpt: 'Export CSV',
        dataMgmtSection: 'Data Management',
        aiSectionTitle: 'AI Settings', aiApiUrlLabel: 'API URL', aiApiKeyLabel: 'API Key', aiModelLabel: 'Model',
        aiApiUrlHelp: 'Default is DeepSeek official API. Any OpenAI-compatible endpoint also works.',
        aiApiKeyHelp: 'Create an API Key at platform.deepseek.com (starts with sk-). Stored locally only.',
        aiModelHelp: 'Default is deepseek-v4-pro. Change to any model name you prefer.',
        aiTitle: 'AI Sharp Review', aiSubtitle: 'Let AI roast your wishlist',
        aiStart: 'Analyze', aiAnalyzing: 'Analyzing…', aiRetry: 'Retry', aiReanalyze: 'Re-analyze',
        aiEmptyHint: 'AI reviews your wishlist across 5 dimensions: overview, spending, taste, highlights & advice',
        aiNotConfigured: 'AI API Key not configured. Open Settings in the header first.',
        aiGotoSettings: 'Configure', aiFailed: 'Analysis failed', aiTruncated: 'AI response was truncated; partial results recovered.',
        aiSecOverview: 'Wishlist Overview', aiSecSpending: 'Spending Profile', aiSecPreference: 'Taste Profile', aiSecHighlights: 'Highlights & Roasts', aiSecAdvice: 'Buying Advice',
        chartValueBreakdown: 'Value Breakdown', chartStatusDist: 'Status', fullPrice: 'Full Price',
        chartAaaWish: 'AAA Wishes', aaaWishSub: 'Annual AAA × Wishlist', aaaWishEmpty: 'No matching AAA games in wishlist',
        aaaWishLoading: 'Fetching AAA games data…', aaaWishSoon: 'Coming Soon', aaaWishOwned: 'Owned', aaaWishNotOwned: 'Not Owned',
        priceFree: 'Free', priceLt50: '<50', price50_100: '50-100', price100_200: '100-200',
        price200_500: '200-500', priceGte500: '500+', priceNoPrice: 'No Price',
        chartUpcoming: 'Upcoming Games', up30: 'In 30d', up90: 'In 90d', upLater: 'Later', upTBA: 'TBA',
        // v1.1.3 Upcoming Top 5 countdown
        upTopTitle: 'Top 5 Upcoming', upDay: 'in {n}d', upToday: 'Releases today', upReleased: 'Released', upTbaLabel: 'TBA',
        disc0: '0%', disc1_25: '1-25%', disc26_50: '26-50%', disc51_75: '51-75%', disc76plus: '76%+',
        // v1.1.0 我的类别统计
        chartCategory: 'My Categories', catUncategorized: 'Uncategorized', catNoCategory: 'No categories', categoryView: 'Category View',
        // v1.19.0 Tag view
        tagView: 'Tag View', tagSearchPlaceholder: 'Search tags…', tagMatchAny: 'Any Match', tagMatchAll: 'All Tags', tagClear: 'Clear',
        tagAll: 'All', tagSelectedN: '{n} tags selected', tagAnalysisTitle: 'Tag Analysis',
        tagHit: 'Matched', tagValue: 'Total Value', tagAvgPrice: 'Avg Price', tagDiscounted: 'On Sale', tagComingSoon: 'Upcoming', tagOwned: 'Owned',
        tagCoverage: 'Tag coverage {tagged}/{total}', tagLoading: 'Loading tags {done}/{total}', tagLoadFail: 'Tag loading failed', tagRetry: 'Retry',
        tagEmpty: 'No tag data yet (still loading, or this wishlist has no public tags)', tagNoMatch: 'No matching tags',
        tagHint: 'Click tags on the left to filter. Multi-select works with Any Match / All Tags to combine genres.',
        statsTotalValue: 'Total Value', statsAvgPrice: 'Avg Price', statsMedianPrice: 'Median',
        statsDiscountedCount: 'Discounted', statsFreeCount: 'Free', statsEA: 'Early Access',
        statsComingSoon: 'Coming Soon', statsAvgDiscount: 'Avg Discount', statsMaxDiscount: 'Max Discount',
        typeGame: 'Game', typeDLC: 'DLC', typeSoftware: 'Software', typeOther: 'Other',
        prev: 'Prev', next: 'Next', page: 'Page',
        weeksAgo: 'w ago', months: 'mo',
        trendModeYear: 'Year', trendModeQuarter: 'Quarter', trendModeMonth: 'Month',
        chartTrendTitle: 'Addition Trend',
        // v1.1.0 wishlist enhancements
        onlyOwned: 'Owned Only', batchManage: 'Batch', batchExit: 'Exit Batch',
        selectAll: 'Select All', unselectAll: 'Clear', removeSelected: 'Remove Selected',
        batchSelectedCount: '{count} selected', batchEmpty: 'No items selected',
        batchRemoveConfirm: 'Remove the following {count} games from your wishlist? This cannot be undone.',
        batchRemoveTitle: 'Batch Remove from Wishlist', batchRemoving: 'Removing\u2026 ({done}/{total})',
        batchRemoveDone: 'Removed {done} games', batchRemoveFailed: '{failed} failed',
        batchRemoveSingleFail: 'Failed', ownedYes: 'Owned', ownedNo: 'Not Owned',
        removeOwned: 'Remove Owned', removeOwnedNone: 'No wishlist items are already in your library',
        // v1.4.28 cart bridge (shared shelf with Steam Cart Enhanced)
        cartAdd: 'Add to Cart', cartShelve: 'To Shelf', cartBatchAdd: 'Add Selected to Cart', cartBatchShelve: 'Shelf Selected',
        cartAdded: 'Added to cart', cartShelved: 'Added to shelf',
        cartAddFail: 'Failed to add to cart', cartNoOption: 'Steam returned no purchase option; this game may not be purchasable',
        cartFree: 'Free games need no purchase', cartShelfWriteFail: 'Could not write the shelf (browser storage unavailable)',
        cartBatchDone: '{ok} added, {bad} failed', cartBatchShelveDone: '{ok} shelved, {bad} failed',
        cartAddTitle: 'Add to Steam cart', cartShelveTitle: 'Put on the shelf (buy later, restore in one click)',
        cartStateInCart: 'In cart', cartStateShelved: 'Shelved',
        phLoading: 'Checking low\u2026', phNone: 'No low', phLow: 'All-time Low', phNear: 'Near low', phHigh: 'Above low',
        phHistLow: 'Low {price}', phDistFromLow: '+{pct}% above low', priceHistError: 'Price history query failed',
        // v1.4.6 bundle count & Ukraine official low
        bundleTimes: 'In {n} bundles', bundleTitle: 'This game has appeared in {n} bundles (source: Barter.vg)',
        uaLowestRow: 'UA Steam Low', uaLowestNote: 'Official Steam Ukraine region all-time low (source: keylol SteamDB proxy)', uaLowestNone: 'No Ukraine low data',
        // v1.2.0 Historical low analysis & AI prediction
        histLowSection: 'Historical Low Analysis', histLowSectionSub: 'Check discounted games for all-time lows',
        histLowScan: 'Scan Lows', histLowScanning: 'Scanning lows\u2026 ({done}/{total})', histLowScanDone: 'Low scan complete',
        histLowRecent: 'Top discounts', histLowAll: 'All discounts',
        histLowRecentNote: 'Checks the {n} deepest discounts first ({total} on sale).',
        histLowAtLow: 'At Low', histLowNearLow: 'Near Low', histLowAboveLow: 'Above Low', histLowNoData: 'No Data',
        histLowSummary: '{total} discounted games', histLowAtLowCount: 'At Low', histLowNearLowCount: 'Near Low', histLowAboveLowCount: 'Above Low',
        histLowGame: 'Game', histLowCurrent: 'Current', histLowLowest: 'Lowest', histLowDiscount: 'Discount', histLowMaxCut: 'Max Cut',
        histLowSource: 'Source', histLowDate: 'Low Date', histLowTrend: 'Discount Trend',
        aiPredictTitle: 'AI Price Prediction', aiPredictSub: 'Predict purchase timing from price trends',
        aiPredictStart: 'AI Predict', aiPredictAnalyzing: 'AI analyzing price trends\u2026', aiPredictRetry: 'Re-predict',
        aiPredictNoData: 'Scan historical lows first', aiPredictHint: 'AI analyzes price history to predict whether to buy now or wait',
        aiPredictBuyNow: 'Buy Now', aiPredictWait: 'Wait', aiPredictHistoricalLow: 'Low Breakthrough',
        aiPredictSecSummary: 'Summary', aiPredictSecBuyNow: 'Buy Now', aiPredictSecWait: 'Wait', aiPredictSecBreakthrough: 'Breakthrough',
        ownershipChecking: 'Checking ownership\u2026 ({done}/{total})', ownershipCheckFailed: 'Ownership check failed',
        wishlistRemoveOk: 'Removed from wishlist',
        monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
        // v1.3.0 global game search
        gsPlaceholder: 'Search games (CN/Pinyin/EN)',
        gsHeader: 'Search Results', gsEmpty: 'No matching games', gsTypeWishlist: 'Wishlist', gsOpenStore: 'Open Store',
        gsBack: 'Back', gsBackHint: 'Back to {tab}',
        dpLoading: 'Loading game details…', dpError: 'Load failed', dpRetry: 'Retry', dpFree: 'Free',
        dpDeveloper: 'Developer', dpPublisher: 'Publisher', dpRelease: 'Release Date', dpPlatforms: 'Platforms', dpPrice: 'Price',
        dpStorePage: 'Store Page', dpRegionPrices: 'Regional Prices', dpHistLow: 'Historical Low',
        dpLoadingPrices: 'Loading regional prices…', dpLoadingHist: 'Loading historical lows…',
        dpUserRegion: 'Your Region', dpLowest: 'Lowest', dpNoPrice: 'No price data', dpPriceFailed: 'Some regions failed',
        dpRegionCol: 'Region', dpCnyCol: 'CNY equiv.', dpHomeCol: '≈ {cur}',
        dpUsdNote: 'Turkey, Argentina, South Asia and the CIS USD zone bill in USD now — the same price as the US is expected',
        dpHistLowPrice: 'Lowest', dpHistLowDate: 'Low Date', dpHistLowStore: 'Low Store', dpHistLowSource: 'Source',
        dpHistLowCurr: 'Current', dpHistLowMaxCut: 'Max Cut', dpHistLowNoData: 'No historical low data',
        dpAtLow: 'At Low', dpNearLow: 'Near Low', dpAboveLow: 'Above Low', dpDistFromLow: '+{pct}% above low',
        dpNoData: 'No data',
        // v1.3.3 last update time
        lastUpdate: 'Last Update', lastUpdateShort: 'Update',
        // v1.3.9 cross-region gift calculation
        dpGiftCalc: 'Cross-Region Gift Calc', dpGiftSender: 'Sender', dpGiftRecipient: 'Recipient',
        dpGiftSameRegion: 'Same region \u2014 direct gift available', dpGiftSamePrice: 'Prices are identical',
        dpGiftWithin15: '\u2705 Within 15% \u2014 normal gift allowed', dpGiftExceed15: '\u26a0\ufe0f Exceeds 15% \u2014 higher price required',
        dpGiftFreeGame: '\u274c Free games cannot be gifted', dpGiftDiff: 'Price Diff', dpGiftRequired: 'Gift Cost',
        dpGiftSenderPrice: 'Sender Price', dpGiftRecipientPrice: 'Recipient Price', dpGiftRecommended: 'Recommended Buyer',
        dpGiftBestTitle: '\u{1F381} Best Cross-Region Gift', dpGiftBestFrom: 'From', dpGiftBestTo: 'to',
        dpGiftBestSaving: 'Save', dpGiftBestNone: 'Your region is already cheapest \u2014 no cross-region benefit',
        dpGiftNoPrice: 'Missing regional price data', dpGiftSelectBoth: 'Select sender and recipient regions',
        dpGiftCost: 'Cost', dpGiftVsLocal: 'vs. local purchase',
    };
    const I18N = { 'zh-CN': ZH, 'zh-TW': ZH_TW, 'zh-HK': ZH_TW, 'zh-MO': ZH_TW, 'en': EN };

    // ============================================================
    //  全局状态
    // ============================================================
    let locale = 'zh-CN';
    let steamId = '';
    let isInitialized = false;
    let sweFabEl = null;
    let swePanelEl = null;
    let sweUiReady = false;
    let sweMounting = false;
    // v1.4.31 性能修复：Steam 愿望单用 React 19 对整个 document 做 hydration
    //（document 上有 __reactContainer$）。hydration 完成前往 body/html 里插节点
    // 会触发 React #418，回退整棵根树客户端重渲染（千项愿望单代价极高）。
    // 初始挂载必须等 window.SSR.hydrated === true；此标志由 sweWaitHydration 置位。
    let sweMountAllowed = false;
    let stopLoading = false;
    let activeTab = 'overview';
    let panelOpen = false;
    let trendMode = 'year'; // 'year' | 'quarter' | 'month'
    let heatmapViews = null; // v1.0.4: 热力图各年份预计算视图（年份切换时直接替换）

    const state = {
        items: [],
        filtered: [],
        loading: false,
        // v1.7.0 开面板后「读缓存」间隙的过渡标志：缓存判定是异步的，
        // 置位期间统计页/空列表同样走骨架屏，避免闪现「暂无数据」空态
        preparing: false,
        allLoaded: false,
        // v1.14.0：后台补充详情（appdetails 残余）的状态 —— 核心就绪后 UI 不再等它
        bgEnrich: { running: false, done: 0, total: 0, blocked: false, finished: false },
        ssrLoaded: false,
        search: '',
        sortBy: 'priority-asc',
        viewMode: 'card',
        page: 1,
        gameFilter: 'all',
        currency: null,
        currencySource: null,
        // v1.1.0 愿望单增强
        onlyOwned: false,          // 仅显示已拥有
        ownershipChecked: false,   // 拥有状态是否已批量检查过
        ownershipChecking: false,  // 正在检查拥有状态
        batchMode: false,          // 批量管理模式
        batchSelected: new Set(),  // 批量选中的 appid 集合
        batchRemoving: false,      // 正在批量移除
        batchWorking: false,       // v1.4.28：正在批量加购/暂存（防重复点击）
        priceHistCache: {},        // 内存态价格历史缓存 {appid: {lowest, cur, source, ts}}
        fullPhCache: {},           // v1.2.0: 完整价格历史缓存 {appid: {history, discounts, lowest, ts}}
        wishlistCategoryNames: {}, // v1.1.0: 用户自定义愿望单类别 ID -> 名称映射
        categoryView: false,       // v1.1.1: 愿望单类别视图（左右分栏）
        categoryFilter: null,      // v1.1.1: 当前选中的类别 ID（null=全部，'__uncat__'=未分类）
        // v1.19.0: 分类标签视图（Steam 社区标签，借鉴 steam-tag-filter）
        tagView: false,            // 是否处于标签视图（与 categoryView 互斥）
        tagIds: [],                // 已选标签 ID（数字，多选）
        tagMatchMode: 'any',       // 'any'=任一匹配 / 'all'=同时包含
        tagQuery: '',              // 标签搜索框内容（就地筛选侧栏，不触发重渲）
        fxRates: null,             // 汇率表 {USD:1, CNY:7.2,...}
        fxLoadedAt: 0,
        fxSource: '',              // 汇率表来源：erapi / augmented / enhancedsteam / snapshot
        setMarketDiscount: {},     // v1.16.0: steam.tools 掉卡净收益 {appid: usdCents}
        setMarketLoadedAt: 0,
        uaLowCache: {},            // v1.4.6: 乌区官方史低缓存 {appid: {lowest:{cut,price,recorded}, bundles, ts}}
        regionCmp: {
            open: false,
            home: '',
            shown: [],
            filter: 'all',
            loading: false,
            error: '',
            byApp: {},
            fetchedAt: 0,        // 有可用报价的时间；为 0 表示这次没取到任何价
            ranAt: 0,            // 上次跑完（不论成败）的时间
            okRegions: [],       // 本次真的取到价的区
            regionStat: [],      // 每区取价结果统计
            mismatch: 0,
            setupReady: false,
        },
    };
    const ui = {};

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
    // 零小数位币种：显示时不带小数位（Steam 的 JPY/KRW/VND/IDR 等标价就是整数）
    const ZERO_DEC = new Set(['JPY', 'KRW', 'VND', 'IDR', 'HUF', 'KZT', 'CLP', 'COP', 'PYG']);
    // ¥ 一个符号两个币（人民币 / 日元）。判据顺序：
    //   ① 明确的 JP¥ / JPY 字样 → 日元
    //   ② 外部提示（钱包币种 g_rgWalletInfo）优先
    //   ③ 页面语言是日文 → 日元；否则 → 人民币
    // v1.4.22 之前靠「有没有小数点」猜：人民币标价 ¥199 本身就是整数 → 被误判成日元，差 100 倍。
    function resolveYen(text, hint) {
        const norm = String(text || '');
        if (/JP¥|JPY/i.test(norm)) return 'JPY';
        if (hint === 'JPY' || hint === 'CNY') return hint;
        const lang = (document.documentElement.lang || '').toLowerCase();
        return lang.startsWith('ja') ? 'JPY' : 'CNY';
    }
    function matchCurrency(text, yenHint) {
        if (!text) return null;
        const norm = String(text).trim();
        if (/[¥￥]/.test(norm) && !/JP¥|JPY/i.test(norm)) return getCurrencyById(resolveYen(norm, yenHint));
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
    // 页面语言暗示的币种：只用于 ¥ 消歧与最后的兜底，拿不准就返回 null，不猜
    function langCurrencyHint() {
        const lang = (document.documentElement.lang || '').toLowerCase();
        const LANG_TO_CUR = {
            'zh-cn': 'CNY', 'zh-tw': 'TWD', 'zh-hk': 'HKD', 'zh-mo': 'HKD',
            'ja': 'JPY', 'ko': 'KRW', 'ru': 'RUB', 'tr': 'TRY',
            'en-us': 'USD', 'en-gb': 'GBP', 'en-au': 'AUD', 'en-ca': 'CAD',
            'de': 'EUR', 'fr': 'EUR', 'it': 'EUR', 'es': 'EUR', 'pt-br': 'BRL', 'es-mx': 'MXN', 'es-ar': 'ARS',
            'th': 'THB', 'ms': 'MYR', 'fil': 'PHP', 'id': 'IDR', 'vi': 'VND', 'hi': 'INR'
        };
        if (LANG_TO_CUR[lang]) return LANG_TO_CUR[lang];
        if (lang.startsWith('ja')) return 'JPY';
        if (lang.startsWith('zh')) return 'CNY';
        if (lang.startsWith('en')) return 'USD';
        return null;
    }
    function detectUserCurrency(priceTexts = []) {
        const region = detectSteamRegionCurrency();
        if (region) return region;
        // 钱包信息拿不到时才走文本兜底 —— 这时页面语言是唯一的消歧依据
        const hint = langCurrencyHint();
        for (const text of priceTexts) { const cur = matchCurrency(text, hint); if (cur) return { cur, source: 'prices' }; }
        try {
            const localData = tryExtractLocalData();
            if (localData?.storeItemCache) {
                for (const sd of localData.storeItemCache.values()) {
                    const bpo = sd?.default_info?.best_purchase_option;
                    const txt = bpo?.formatted_final_price || bpo?.formatted_original_price || '';
                    const cur = matchCurrency(txt, hint);
                    if (cur) return { cur, source: 'ssr' };
                }
            }
        } catch (e) { console.warn('[SWE] currency detect SSR failed:', e); }
        const urlCc = new URLSearchParams(window.location.search).get('cc')?.toUpperCase();
        if (urlCc) { const cur = CURRENCIES.find(c => c.cc === urlCc); if (cur) return { cur, source: 'url' }; }
        if (hint) return { cur: getCurrencyById(hint), source: 'lang' };
        return { cur: getCurrencyById('CNY'), source: 'default' };
    }
    function updateCurrencyFromItems(items) {
        if (!items || items.length === 0 || !state.currency) return;
        if (state.currencySource !== 'lang' && state.currencySource !== 'default') return;
        const hint = langCurrencyHint();
        for (const item of items) {
            const text = item.formattedPrice || item.formattedOrigPrice || '';
            if (!text) continue;
            const cur = matchCurrency(text, hint);
            if (cur && cur.id !== state.currency.id) {
                state.currency = cur; state.currencySource = 'prices';
                console.log('[SWE] currency updated from API:', cur.id);
                break;
            }
        }
    }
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
        const el = h('div', { class: `swe-toast swe-toast--${type}`, text: msg, role: 'status', 'aria-live': 'polite', 'data-swe-plugin-ui': '1' });
        document.documentElement.appendChild(el);
        requestAnimationFrame(() => el.classList.add('swe-toast--visible'));
        setTimeout(() => { el.classList.remove('swe-toast--visible'); setTimeout(() => el.remove(), CONFIG.ANIMATION_DURATION); }, ms);
    }
    function showConfirm(msg) {
        return new Promise(resolve => {
            const modal = h('div', { class: 'swe-loading-overlay', 'data-swe-plugin-ui': '1', style: { position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.6)', zIndex: '99999', display: 'flex', alignItems: 'center', justifyContent: 'center' } });
            modal.innerHTML = `<div style="background:var(--swe-bg-solid);border:1px solid rgba(139,92,246,0.3);border-radius:var(--swe-radius);padding:24px 28px;width:90%;max-width:360px;text-align:center;box-shadow:var(--swe-shadow)">
                <div style="font-size:14px;color:var(--swe-text-bright);line-height:1.6;margin-bottom:20px">${escapeHTML(msg)}</div>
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

    // ============================================================
    //  网络请求
    // ============================================================
    function gmFetch(url, responseType = 'json', extra) {
        const opts = extra || {};
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: opts.method || 'GET', url,
                headers: opts.headers || undefined,
                data: opts.data != null ? opts.data : undefined,
                timeout: opts.timeout || CONFIG.FETCH_TIMEOUT, responseType,
                anonymous: !!opts.anonymous,
                onload: resp => { resp.status === 200 ? resolve(resp.response) : reject(new Error(`HTTP ${resp.status}`)); },
                onerror: () => reject(new Error('Network error')),
                ontimeout: () => reject(new Error('Timeout'))
            });
        });
    }
    function gmFetchText(url) { return gmFetch(url, 'text'); }

    // ============================================================
    // v1.16.0：steam.tools 掉卡净收益（卖卡回血）
    // 只拉 set_data_v2（1.4MB raw / 619KB gzip），提取 appid → discount 美分；
    // 24h GM 缓存，不保存完整 14k 行。
    // ============================================================
    const SWE_SET_MARKET_URL = 'https://cdn.steam.tools/data/set_data_v2.json';
    const SWE_SET_MARKET_KEY = 'swe_set_market_discount_v1';
    const SWE_SET_MARKET_TTL = 24 * 60 * 60 * 1000;
    let _sweSetMarketPromise = null;
    function loadSetMarketDiscount() {
        if (_sweSetMarketPromise) return _sweSetMarketPromise;
        const now = Date.now();
        try {
            const cached = GM_getValue(SWE_SET_MARKET_KEY, null);
            if (cached && cached.ts && (now - cached.ts) < SWE_SET_MARKET_TTL && cached.map) {
                state.setMarketDiscount = cached.map;
                state.setMarketLoadedAt = Number(cached.ts) || now;
                return Promise.resolve(cached.map);
            }
        } catch (e) { /* ignore */ }
        _sweSetMarketPromise = gmFetch(SWE_SET_MARKET_URL, 'json', { timeout: 30000 }).then(doc => {
            const map = {};
            const rows = doc && Array.isArray(doc.rows) ? doc.rows : [];
            for (const r of rows) {
                if (!Array.isArray(r)) continue;
                map[String(r[0])] = Number(r[5]) || 0;
            }
            state.setMarketDiscount = map;
            state.setMarketLoadedAt = Date.now();
            try { _sweGmPersist.gmSet(SWE_SET_MARKET_KEY, { ts: Date.now(), map: map }); } catch (e) {}
            return map;
        }).catch(() => null).then(map => {
            _sweSetMarketPromise = null;
            return map;
        });
        return _sweSetMarketPromise;
    }

    /** 卖卡回血 chip：discount(USD) → 账户币种，再除以当前价 */
    function sweCardRoiChipHtml(item) {
        if (!item || !item.appId) return '';
        const usdCents = Number(state.setMarketDiscount[String(item.appId)]) || 0;
        if (!(usdCents > 0)) return '';
        const price = Number(item.finalPrice) || 0;
        if (!(price > 0)) return '';
        const target = state.currency && state.currency.id;
        if (!target) return '';
        const rates = state.fxRates;
        const discount = rates ? convertCurrency(usdCents / 100, 'USD', target, rates) : null;
        if (discount == null || !isFinite(discount) || discount <= 0) return '';
        const ratio = discount / price;
        if (!(ratio > 0)) return '';
        const pct = ratio >= 1 ? '≥100%' : Math.round(ratio * 100) + '%';
        const title = `卖掉落卡约 ${fmtPrice(discount)}（税后 · steam.tools 快照）/ 当前价 ${fmtPrice(price)}`;
        return `<span class="swe-game-chip swe-game-chip--roi" title="${sweEscapeAttr(title)}">回血 ${pct}</span>`;
    }

    // ============================================================
    //  v1.7.1 ScriptCat 安全持久化层（封面 URL / 中文名缓存两处高频写）
    //  根因：ScriptCat 下 GM_setValue 是异步 chrome.runtime.sendMessage。旧版封面
    //    load 每 50ms 整表写一次、appdetails 每条整表写中文名缓存，把后台消息通道
    //    打爆（message channel closed / Cannot read properties of undefined (reading
    //    'data') 风暴）；GM_xmlhttpRequest 共用同一通道，淤塞会拖慢富集请求致进度卡顿。
    //    且 GM_setValue 的异步拒绝不会被同步 try/catch 捕获 → 未处理拒绝风暴。
    //  对策：① 同步 localStorage 镜像（同源、不走消息通道、可靠）；② GM_setValue 仅作
    //    尽力而为备份并吞掉异步拒绝；③ 连续 3 次失败熔断本会话 GM 写（镜像仍写）；
    //    ④ 读取合并 GM + 镜像，逐条取 ts 较新者（熔断期新数据靠镜像在下会话恢复）。
    // ============================================================
    const _sweGmPersist = {
        gmBroken: false,
        fails: 0,
        _mirrorKey(key) { return 'swe_mirror_' + key; },
        writeMirror(key, val) {
            try { localStorage.setItem(this._mirrorKey(key), JSON.stringify(val)); } catch (e) { /* 配额超限：放弃镜像，不影响主流程 */ }
        },
        readMirror(key) {
            try { const s = localStorage.getItem(this._mirrorKey(key)); return s ? JSON.parse(s) : null; } catch (e) { return null; }
        },
        gmSet(key, val) {
            this.writeMirror(key, val);
            if (this.gmBroken) return;
            try {
                const r = GM_setValue(key, val);
                if (r && typeof r.then === 'function') {
                    r.then(() => { this.fails = 0; }, () => { this._onFail(); });
                } else {
                    this.fails = 0;
                }
            } catch (e) { this._onFail(); }
        },
        _onFail() { if (++this.fails >= 3) this.gmBroken = true; },
        // 合并 GM 值与镜像：逐条取 ts 较新者；非对象值优先 GM
        mergeRead(key, gmVal) {
            const mirror = this.readMirror(key);
            if (!mirror || typeof mirror !== 'object') return gmVal;
            if (!gmVal || typeof gmVal !== 'object') return mirror;
            const out = Object.assign({}, gmVal);
            for (const id in mirror) {
                const m = mirror[id], g = out[id];
                if (!g || ((m && m.ts) || 0) > ((g && g.ts) || 0)) out[id] = m;
            }
            return out;
        }
    };

    // ====================================================================
    // v1.1.0 愿望单增强模块
    // ====================================================================
    // ---- 通用：预留位限速器 + 并发 worker 池 ----
    // 预留位模式：在 sleep 前更新 lastRequestTime，避免并发 worker 竞态导致请求间隔失效
    function makeRateLimiter(intervalMs) {
        let lastRequestTime = 0;
        return async function reserve() {
            const now = Date.now();
            const wait = Math.max(0, lastRequestTime + intervalMs - now);
            lastRequestTime = now + wait; // 关键：sleep 前预占下一个时间槽
            if (wait > 0) await sleep(wait);
        };
    }
    const steamRateReserve = makeRateLimiter(CONFIG.STEAM_REQ_INTERVAL);       // Steam API：1s 间隔
    const priceHistRateReserve = makeRateLimiter(CONFIG.PRICEHIST_REQ_INTERVAL); // 价格历史：300ms 间隔
    const appdetailsRateReserve = makeRateLimiter(CONFIG.APPDETAILS_DELAY);    // v1.4.19: appdetails 兜底专用限速（1500ms）

    // 通用 worker 池：workerCount 路并发消费 tasks，每个 task 调用 workerFn(task, idx)
    async function runWorkerPool(tasks, workerCount, workerFn) {
        let idx = 0;
        async function worker() {
            while (idx < tasks.length) {
                const cur = idx++;
                try { await workerFn(tasks[cur], cur); } catch (e) { /* 单项失败不阻断队列 */ }
            }
        }
        const workers = [];
        const n = Math.min(workerCount, tasks.length);
        for (let i = 0; i < n; i++) workers.push(worker());
        await Promise.all(workers);
    }

    // ---- 汇率：多源轮询 + 本地快照兜底，1 小时缓存 ----
    // 2026-11 实测：api.enhancedsteam.com 整个域名已不可达（连续两次连接失败，
    // 不是超时而是连接错误）。1.4.23 把它排在第一顺位，等于每次开页先白等一次超时。
    // 还活着的是 open.er-api.com（USD 基准）和 api.augmentedsteam.com（交叉表）。
    // SWE_FX_KEY 是带 TTL 的缓存键，Steam 个人日历增强插件也读它（两边共用一张表）；
    // SWE_FX_SNAP_KEY 是无 TTL 快照，接口全挂时继续用旧值换算，别让标价退回原货币。
    const SWE_FX_KEY = 'swe_fx_cache';

    // ============================================================
    //  v1.13.0 GM 缓存结构版本守卫（借鉴 Steam Wishlist Enhancer 的 STORE_VERSION）
    //
    //  本仓既有约定是「版本写进键名」（swe_*_v1 / _v2）—— 改结构时换键名，旧键自然作废。
    //  但有 8 个键没有版本后缀（swe_fx_cache / swe_pricehist_cache / …），
    //  改了它们的结构就会读到旧形状的脏数据。这里补一个**旁路版本登记**：
    //   · 不改任何既有键的存储形状 → 零迁移、备份/导入逻辑不受影响；
    //   · 只在「已登记的版本 ≠ 代码期望的版本」时作废该键；
    //   · **首次登记绝不作废** —— 否则用户一升级缓存就被清空。
    //  切片标记：测试从这里取纯逻辑（见 test/test-store-ver-1.13.0.js）
    // ============================================================
    // SWE_STORE_VER_PURE_BEGIN
    /** 期望结构版本表：只有结构真的变了才 bump；未登记的键不拦截 */
    const SWE_STORE_VERSIONS = {
        swe_fx_cache: 1,
        swe_pricehist_cache: 1,
        swe_ualow_cache: 1,
        swe_fullph_cache: 1,
        swe_itad_app_ids: 1,
        swe_ownership_cache: 1,
        swe_owned_apps: 1,
        swe_game_name_cache: 1,
    };
    const SWE_STORE_VER_KEY = 'swe_store_ver';
    /** 纯判定：未登记（undefined/null）→ 不作废；已登记且与期望不同 → 作废 */
    function sweStoreVerStale(recorded, want) {
        if (want == null) return false;
        if (recorded === undefined || recorded === null) return false;
        return Number(recorded) !== Number(want);
    }
    /** 纯判定：只写当前键，不动其它键的登记 */
    function sweStoreVerMerge(map, key, want) {
        const out = (map && typeof map === 'object') ? Object.assign({}, map) : {};
        out[key] = Number(want);
        return out;
    }
    // SWE_STORE_VER_PURE_END
    /** 读缓存前的结构版本守卫；fallback 透传给 GM_getValue */
    function sweStoreRead(key, fallback) {
        const want = SWE_STORE_VERSIONS[key];
        if (want == null) return fallback === undefined ? GM_getValue(key) : GM_getValue(key, fallback);
        let map = null;
        try { map = GM_getValue(SWE_STORE_VER_KEY, null); } catch (e) { return fallback === undefined ? GM_getValue(key) : GM_getValue(key, fallback); }
        const recorded = (map && typeof map === 'object') ? map[key] : undefined;
        if (sweStoreVerStale(recorded, want)) {
            // 结构版本变了：旧形状读出来就是脏数据，直接作废
            try { GM_setValue(key, null); } catch (e) { /* ignore */ }
            try { GM_setValue(SWE_STORE_VER_KEY, sweStoreVerMerge(map, key, want)); } catch (e) { /* ignore */ }
            return fallback === undefined ? null : fallback;
        }
        if (recorded === undefined) {
            // 首次登记：只记版本，**保留既有缓存**
            try { GM_setValue(SWE_STORE_VER_KEY, sweStoreVerMerge(map, key, want)); } catch (e) { /* ignore */ }
        }
        return fallback === undefined ? GM_getValue(key) : GM_getValue(key, fallback);
    }
    /**
     * v1.18.0：结构版本守卫的「作废」纯判定（**不写**任何东西）。
     * 大缓存迁到 IDB 后，sweStoreRead 的作废分支只清 GM，IDB 里的旧形状数据会漏清，
     * 于是补这个判定：调用方在 sweStoreRead **之前**问一次，stale 就连 IDB 一起删。
     * ⚠️ 必须在 sweStoreRead 之前调用：sweStoreRead 作废时会把版本表更新成期望值，
     *   之后再问就恒为「不 stale」，永远判不出来。
     * @returns {boolean} true = 结构版本已变，缓存必须整体作废
     */
    function sweStoreVerIsStale(key) {
        const want = SWE_STORE_VERSIONS[key];
        if (want == null) return false;
        let map = null;
        try { map = GM_getValue(SWE_STORE_VER_KEY, null); } catch (e) { return false; }
        const recorded = (map && typeof map === 'object') ? map[key] : undefined;
        return sweStoreVerStale(recorded, want);
    }
    const SWE_FX_SNAP_KEY = 'swe_fx_snap_v1';
    const SWE_FX_BUDGET = 8000; // 所有来源加起来的时间预算（毫秒）
    /**
     * 把 augmentedsteam 的交叉表 {USD:{CNY:6.67}, INR:{CNY:0.070}, ...}
     * （1 单位 X = ? CNY）折成「1 USD = 多少 X」，和 er-api 的形状对齐。
     * 注意：真实返回里没有查询币种自己（查 CNY 时表里没有 CNY），少了补这一条
     * rates.CNY 会是 undefined，换算人民币静默失效。
     */
    function sweRatesFromCross(data, quoteId) {
        if (!data || typeof data !== 'object') return null;
        const quote = quoteId || 'CNY';
        const baseRow = data.USD;
        const usdToQuote = baseRow ? Number(baseRow[quote]) : 0;
        if (!usdToQuote || usdToQuote <= 0) return null;
        const out = {};
        Object.keys(data).forEach(id => {
            const row = data[id];
            const perQuote = row ? Number(row[quote]) : 0;
            if (!perQuote || perQuote <= 0) return;
            out[id] = usdToQuote / perQuote;
        });
        if (!out[quote]) out[quote] = usdToQuote;
        return Object.keys(out).length ? out : null;
    }
    // 汇率来源，按可靠性排。第一个挂了试下一个，总耗时受 SWE_FX_BUDGET 限制。
    const SWE_FX_SOURCES = [
        { id: 'erapi', label: 'open.er-api.com', url: 'https://open.er-api.com/v6/latest/USD', parse: d => (d && d.rates) || null },
        { id: 'augmented', label: 'api.augmentedsteam.com', url: 'https://api.augmentedsteam.com/rates/v1?to=CNY', parse: d => sweRatesFromCross(d, 'CNY') },
        { id: 'enhancedsteam', label: 'api.enhancedsteam.com', url: 'https://api.enhancedsteam.com/v1/supportedcurrencies/', parse: d => (d && (d.rates || d.supported_currencies)) || null },
    ];
    async function sweFetchRates(deadline) {
        for (const src of SWE_FX_SOURCES) {
            const left = deadline - Date.now();
            if (left <= 0) break;
            try {
                const data = await gmFetch(src.url, 'json', { timeout: Math.max(1500, Math.min(6000, left)) });
                const rates = src.parse(data);
                // 必须是 USD 基准的表，否则换算比例是错的，宁可不要。
                if (rates && Number(rates.USD) > 0) return { rates, source: src.id, label: src.label };
            } catch (e) { /* 换下一个来源 */ }
        }
        return null;
    }
    async function loadExchangeRates() {
        const now = Date.now();
        if (state.fxRates && (now - state.fxLoadedAt) < CONFIG.FX_CACHE_TTL) return state.fxRates;
        try {
            const cached = sweStoreRead(SWE_FX_KEY);
            if (cached && cached.ts && (now - cached.ts) < CONFIG.FX_CACHE_TTL && cached.rates) {
                state.fxRates = cached.rates; state.fxLoadedAt = now; return state.fxRates;
            }
        } catch (e) {}
        let rates = null;
        let source = '';
        const fetched = await sweFetchRates(Date.now() + SWE_FX_BUDGET);
        if (fetched) { rates = fetched.rates; source = fetched.source; }
        if (!rates) {
            // 接口全挂：用上次的快照继续换算（汇率一天最多动 1%，宁可旧也别没有）
            try {
                const snap = GM_getValue(SWE_FX_SNAP_KEY);
                if (snap && snap.rates && Number(snap.rates.USD) > 0) {
                    rates = snap.rates;
                    source = 'snapshot';
                    // 快照的时间要如实显示，不能当成刚刚更新
                    state.fxLoadedAt = Number(snap.ts) || now;
                }
            } catch (e) {}
        }
        if (rates) {
            state.fxRates = rates;
            state.fxSource = source;
            if (source !== 'snapshot') state.fxLoadedAt = now;
            try { GM_setValue(SWE_FX_KEY, { rates, ts: now, base: 'USD' }); } catch (e) {}
            try { GM_setValue(SWE_FX_SNAP_KEY, { rates, ts: now, base: 'USD' }); } catch (e) {}
        }
        return rates;
    }
    // 金额换算：fromCur → toCur（rates 以 USD 为基准，即 1 USD = rates[cur] 个 cur）
    function convertCurrency(amount, fromCur, toCur, rates) {
        const v = Number(amount);
        if (isNaN(v)) return null;
        if (!fromCur || !toCur || fromCur === toCur) return v;
        if (!rates) return null;
        const fr = Number(rates[fromCur]);
        const tr = Number(rates[toCur]);
        if (!fr || isNaN(fr) || fr <= 0 || !tr || isNaN(tr) || tr <= 0) return null;
        return (v / fr) * tr; // fromCur → USD → toCur
    }

    // ---- 价格历史：ITAD → CheapShark → AugmentedSteam ----
    const SWE_PRICEHIST_KEY = 'swe_pricehist_cache';
    function loadPriceHistCache() {
        try {
            const raw = sweStoreRead(SWE_PRICEHIST_KEY);
            if (raw && typeof raw === 'object') {
                for (const k of Object.keys(raw)) if (!state.priceHistCache[k]) state.priceHistCache[k] = raw[k];
            }
        } catch (e) {}
    }
    function savePriceHistCache() { try { GM_setValue(SWE_PRICEHIST_KEY, state.priceHistCache); } catch (e) {} }
    const _priceHistPending = new Map();

    // ITAD：需用户配置 key（GM_getValue 'swe_itad_key'），无 key 直接跳过走下一回退
    function getItadKey() { try { return String(GM_getValue('swe_itad_key', '') || '').trim(); } catch (e) { return ''; } }
    function setItadKey(key) { try { GM_setValue('swe_itad_key', String(key || '').trim()); } catch (e) { /* ignore */ } }
    async function fetchITADLow(appId) {
        const key = getItadKey();
        if (!key) return null;
        // steam appid → plain（字符串 URL 拼接，不用 new URL()）
        const lookupUrl = 'https://api.isthereanydeal.com/v01/id/lookup/v1/?key=' + encodeURIComponent(key) + '&shop=steam&gameid=' + encodeURIComponent(appId);
        const lookup = await gmFetch(lookupUrl, 'json');
        const plainKey = lookup && lookup.data && Object.keys(lookup.data)[0];
        if (!plainKey) return null;
        const plain = (lookup.data[plainKey] && (lookup.data[plainKey].plain || lookup.data[plainKey])) || plainKey;
        const lowUrl = 'https://api.isthereanydeal.com/v01/game/lowest/?key=' + encodeURIComponent(key) + '&plains=' + encodeURIComponent(plain) + '&region=us&country=US';
        const low = await gmFetch(lowUrl, 'json');
        const rec = low && low.data && low.data[plain];
        const p = Number(rec && rec.price);
        if (!isNaN(p) && p > 0) return { lowest: p, cur: rec.currency || 'USD', source: 'ITAD', date: 0 };
        return null;
    }
    // CheapShark：appids 参数（USD），cheapestPriceEver.price
    async function fetchCheapSharkLow(appId) {
        const url = 'https://api.cheapshark.com/api/v1.0/games?appids=' + encodeURIComponent(appId);
        const data = await gmFetch(url, 'json');
        const arr = Array.isArray(data) ? data : (data ? [data] : []);
        for (const g of arr) {
            const sa = g && g.info && (g.info.steamAppID || g.info.steamAppId);
            if (sa && Number(sa) === Number(appId)) {
                const cpe = g.cheapestPriceEver;
                const p = Number(cpe && cpe.price);
                if (!isNaN(p) && p > 0) return { lowest: p, cur: 'USD', source: 'CheapShark', date: Number(cpe && cpe.date) || 0 };
            }
        }
        return null;
    }
    // AugmentedSteam：第三回退（尽力而为）
    // v1.4.24：老接口 api.enhancedsteam.com/v2/price/?appids= 所在域名已不可达，
    // 换成还活着的 api.augmentedsteam.com/prices/v2（POST {country, apps}）。
    // 返回形状：{ prices: { 'app/<appid>': { lowest: { price: {amount, currency} } } } }
    async function fetchAugmentedSteamLow(appId) {
        const body = JSON.stringify({
            country: 'US', apps: [parseInt(appId, 10)],
            subs: [], bundles: [], voucher: false, shops: []
        });
        const raw = await gmFetch('https://api.augmentedsteam.com/prices/v2', 'text', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            data: body,
            timeout: 12000,
        });
        let data = null;
        try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return null; }
        const prices = data && data.prices;
        const rec = prices && (prices[`app/${appId}`] || prices[appId]);
        const low = rec && rec.lowest;
        const price = low && (low.price || low);
        const p = Number(price && (price.amount != null ? price.amount : price));
        if (!isNaN(p) && p > 0) {
            return { lowest: p, cur: (price && price.currency) || 'USD', source: 'AugmentedSteam', date: 0 };
        }
        return null;
    }

    // 获取单个游戏历史最低（含缓存 + 回退链 + 汇率换算到用户货币）
    async function getPriceHistLow(appId) {
        const id = String(appId);
        const cached = state.priceHistCache[id];
        if (cached && cached.ts && (Date.now() - cached.ts) < CONFIG.PRICEHIST_CACHE_TTL) return cached;
        if (_priceHistPending.has(id)) return _priceHistPending.get(id);
        const p = (async () => {
            await priceHistRateReserve(); // 预留位限速
            let result = null;
            try { result = await fetchITADLow(appId); } catch (e) {}
            if (!result) { try { result = await fetchCheapSharkLow(appId); } catch (e) {} }
            if (!result) { try { result = await fetchAugmentedSteamLow(appId); } catch (e) {} }
            if (!result) return null;
            // 换算到用户货币（价格字段用 Number + isNaN 安全转换）
            const userCur = state.currency ? state.currency.id : 'CNY';
            let lowestOut, fxOk;
            if (result.cur === userCur) {
                lowestOut = Number(result.lowest); fxOk = !isNaN(lowestOut);
            } else {
                const converted = convertCurrency(result.lowest, result.cur, userCur, state.fxRates);
                lowestOut = converted != null ? converted : Number(result.lowest);
                fxOk = converted != null && !isNaN(lowestOut);
            }
            const out = { lowest: lowestOut, cur: userCur, source: result.source, origLowest: Number(result.lowest), origCur: result.cur, ts: Date.now(), fxOk };
            state.priceHistCache[id] = out;
            savePriceHistCache();
            return out;
        })();
        _priceHistPending.set(id, p);
        try { return await p; } finally { _priceHistPending.delete(id); }
    }

    // 计算价格历史徽章：绿(史低) / 黄(接近史低≤110%) / 红(远高于史低)
    function computePriceHistBadge(item, hist) {
        if (!item || item.isFree) return null;
        const cur = Number(item.finalPrice);
        if (isNaN(cur) || cur <= 0) return null;
        if (!hist || hist.lowest == null || hist.fxOk === false) return null; // 货币未换算成功则不显示，避免误判
        const low = Number(hist.lowest);
        if (isNaN(low) || low <= 0) return null;
        if (cur <= low) {
            // 当前价格等于或低于历史最低 → 史低（绿）
            return { cls: 'ph-low', kind: 'low', text: t('phHistLow', { price: fmtPrice(low) }) };
        }
        const ratio = cur / low;
        const pctOver = ((cur - low) / low) * 100;
        if (ratio <= 1.10) {
            // 当前价格在历史最低 110% 以内 → 接近史低（黄）
            return { cls: 'ph-near', kind: 'near', text: t('phDistFromLow', { pct: pctOver.toFixed(0) }) };
        }
        // 远高于史低（红）
        return { cls: 'ph-high', kind: 'high', text: t('phDistFromLow', { pct: pctOver.toFixed(0) }) };
    }
    function priceHistBadgeHtml(badge) {
        if (!badge) return '';
        return `<span class="swe-ph-badge ${badge.cls}">${ICONS.trending}${escapeHTML(badge.text)}</span>`;
    }

    // ============================================================
    // v1.4.6 进包次数：Barter.vg 全量索引（参考 Keylol-Steam-Barter.js loadBundleIndex）
    // 单次请求覆盖全部游戏，本地瘦身缓存 {appid: count}，48h 过期
    // ============================================================
    const SWE_BUNDLE_KEY = 'swe_bundle_index_v1';
    // v1.18.0：进包索引实测 0.40MB（全量 appid → 进包数），改走 IDB。
    const SWE_BUNDLE_IDB_KEY = 'swe_kv_bundle_index';
    const SWE_BUNDLE_TTL = 48 * 60 * 60 * 1000;
    let _bundleIndex = null;
    let _bundleIndexPromise = null;
    async function loadBundleIndex() {
        if (_bundleIndex) return _bundleIndex;
        if (_bundleIndexPromise) return _bundleIndexPromise;
        let cached = null;
        try {
            const r = sweBigGet(SWE_BUNDLE_KEY, SWE_BUNDLE_IDB_KEY);
            cached = r.ready ? r.value : null;
        } catch (e) { /* ignore */ }
        if (cached && cached.data && cached.ts && (Date.now() - cached.ts) < SWE_BUNDLE_TTL) {
            _bundleIndex = cached.data;
            return _bundleIndex;
        }
        _bundleIndexPromise = (async () => {
            try {
                const text = await gmFetchText('https://bartervg.com/browse/bundles/json/');
                const raw = JSON.parse(text);
                if (!raw || typeof raw !== 'object' || Object.keys(raw).length < 1000) {
                    throw new Error('Barter.vg 进包索引数据量异常');
                }
                // 瘦身：只保留 {appid: 进包数}，体积比原始索引小一个数量级
                const slim = {};
                for (const k of Object.keys(raw)) {
                    const n = raw[k] && Number(raw[k].bundles);
                    if (Number.isFinite(n) && n > 0) slim[k] = n;
                }
                _bundleIndex = slim;
                try { sweBigSet(SWE_BUNDLE_KEY, SWE_BUNDLE_IDB_KEY, { ts: Date.now(), data: slim }); } catch (e) { /* ignore */ }
                return slim;
            } finally {
                _bundleIndexPromise = null;
            }
        })();
        return _bundleIndexPromise;
    }
    function getBundleCount(appId) {
        if (!_bundleIndex) return 0;
        const n = Number(_bundleIndex[String(appId)]);
        return Number.isFinite(n) && n > 0 ? n : 0;
    }
    // 进包角标（愿望单卡片 / 特惠条目共用）；索引未就绪时返回空串，就绪后由调用方触发重渲染
    function bundleBadgeHtml(appId) {
        const n = getBundleCount(appId);
        if (!n) return '';
        return `<span class="swe-card-badge bundle" title="${escapeHTML(t('bundleTitle', { n }))}">${ICONS.gift}${escapeHTML(t('bundleTimes', { n }))}</span>`;
    }

    // ============================================================
    // v1.4.6 乌区官方史低：steamdb.keylol.com 代理（参考 Keylol-Steam-Barter.js getKeylolData）
    // 返回 proc({...}) 包裹的 JSON，含 price_history.lowest{cut,price,recorded} 与进包次数
    // ============================================================
    const SWE_UALOW_KEY = 'swe_ualow_cache';
    const SWE_UALOW_TTL = 24 * 60 * 60 * 1000;
    const _uaLowPending = new Map();
    function _loadUaLowCache() {
        if (state.uaLowCache) return;
        try {
            const raw = sweStoreRead(SWE_UALOW_KEY);
            state.uaLowCache = (raw && typeof raw === 'object') ? raw : {};
        } catch (e) { state.uaLowCache = {}; }
    }
    function _saveUaLowCache() { try { GM_setValue(SWE_UALOW_KEY, state.uaLowCache || {}); } catch (e) { /* ignore */ } }
    async function getUaOfficialLow(appId) {
        const id = String(appId);
        _loadUaLowCache();
        const cached = state.uaLowCache[id];
        if (cached && cached.ts && (Date.now() - cached.ts) < SWE_UALOW_TTL) return cached;
        if (_uaLowPending.has(id)) return _uaLowPending.get(id);
        const p = (async () => {
            const text = await gmFetchText(`https://steamdb.keylol.com/app/${id}/data.js`);
            const match = String(text || '').match(/^proc\(([\s\S]+)\);\s*$/);
            if (!match) throw new Error('其乐 SteamDB 代理返回格式不符合预期');
            const raw = JSON.parse(match[1]);
            const ph = raw && raw.price_history ? raw.price_history : {};
            const low = ph && ph.lowest ? {
                cut: Number(ph.lowest.cut) || 0,
                price: Number(ph.lowest.price),   // UAH
                recorded: Number(ph.lowest.recorded) || 0,
                store: ph.lowest.store || ''
            } : null;
            const bundles = ph && ph.bundles ? Number(ph.bundles.count) : null;
            if (!low || !Number.isFinite(low.price) || low.price <= 0) return null;
            const out = { lowest: low, bundles, ts: Date.now() };
            state.uaLowCache[id] = out;
            _saveUaLowCache();
            return out;
        })();
        _uaLowPending.set(id, p);
        try { return await p; } finally { _uaLowPending.delete(id); }
    }

    // ============================================================
    // v1.2.0 史低价格分析：完整折扣历史获取（ITAD v02 → CheapShark → AugmentedSteam）
    // 参考 steam-game-library-viewer-2.9.7 fetchHistoryPrices 逻辑
    // ============================================================
    const SWE_FULLPH_KEY = 'swe_fullph_cache';
    // v1.18.0：完整价格历史实测 0.30MB，改走 IDB。
    //   注意这个键走 sweStoreRead 的结构版本守卫，迁移后守卫仍要生效（见 loadFullPhCache）。
    const SWE_FULLPH_IDB_KEY = 'swe_kv_fullph_cache';
    const _fullPhPending = new Map();
    // ITAD v02 API Key：优先用户配置，回退内置 key（参考 sglv 2.9.7）
    const ITAD_V02_KEY_FALLBACK = '58eb2271a08c1cf60bd812d701d09d5c694f502e';
    const ITAD_V02_BASE = 'https://api.isthereanydeal.com';
    const ITAD_SHOP_STEAM = 61;
    function getItadV02Key() {
        const userKey = getItadKey();
        return userKey || ITAD_V02_KEY_FALLBACK;
    }
    function itadRequest(method, url, body) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method,
                url,
                headers: body ? { 'Content-Type': 'application/json' } : undefined,
                data: body ? JSON.stringify(body) : undefined,
                timeout: 20000,
                anonymous: true,
                onload(r) {
                    if (r.status >= 200 && r.status < 300) {
                        try { resolve(r.responseText ? JSON.parse(r.responseText) : null); }
                        catch (e) { reject(new Error('JSON')); }
                    } else reject(new Error('HTTP ' + r.status));
                },
                onerror: () => reject(new Error('network')),
                ontimeout: () => reject(new Error('timeout')),
            });
        });
    }
    async function testItadKey(key) {
        const data = await itadRequest('GET', `${ITAD_V02_BASE}/service/shops/v1?key=${encodeURIComponent(key)}`);
        return Array.isArray(data) && data.length > 0;
    }
    const SWE_ITAD_ID_KEY = 'swe_itad_app_ids';
    function loadItadIdMap() {
        try {
            const raw = sweStoreRead(SWE_ITAD_ID_KEY, null);
            if (raw && typeof raw === 'object') return raw;
        } catch (e) { /* ignore */ }
        return {};
    }
    function saveItadIdMap(map) { try { GM_setValue(SWE_ITAD_ID_KEY, map); } catch (e) { /* ignore */ } }
    async function lookupItadIds(appIds, key) {
        const map = loadItadIdMap();
        const out = {};
        const missing = [];
        for (const id of appIds) {
            const sid = String(id);
            if (map[sid]) out[sid] = map[sid];
            else missing.push(sid);
        }
        for (let i = 0; i < missing.length; i += 200) {
            const chunk = missing.slice(i, i + 200);
            const data = await itadRequest(
                'POST',
                `${ITAD_V02_BASE}/lookup/id/shop/${ITAD_SHOP_STEAM}/v1?key=${encodeURIComponent(key)}`,
                chunk.map(id => `app/${id}`)
            );
            for (const id of chunk) {
                const uuid = data && data[`app/${id}`];
                if (typeof uuid === 'string' && uuid) {
                    map[id] = uuid;
                    out[id] = uuid;
                }
            }
            saveItadIdMap(map);
        }
        return out;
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
    async function fetchItadStoreLows(uuids, country, key) {
        const out = {};
        for (let i = 0; i < uuids.length; i += 200) {
            const chunk = uuids.slice(i, i + 200);
            const data = await itadRequest(
                'POST',
                `${ITAD_V02_BASE}/games/storelow/v2?key=${encodeURIComponent(key)}&country=${encodeURIComponent(country)}&shops=${ITAD_SHOP_STEAM}`,
                chunk
            );
            Object.assign(out, itadParseStoreLow(data));
        }
        return out;
    }

    // ITAD v02: Steam AppID → ITAD GameID
    async function lookupItadIdV02(appId) {
        const key = getItadV02Key();
        const formattedId = `app/${appId}`;
        try {
            const data = await new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: 'POST',
                    url: `${ITAD_V02_BASE}/lookup/id/shop/${ITAD_SHOP_STEAM}/v1?key=${encodeURIComponent(key)}`,
                    headers: { 'Content-Type': 'application/json' },
                    data: JSON.stringify([formattedId]),
                    timeout: 15000,
                    onload(r) {
                        if (r.status >= 200 && r.status < 300) {
                            try { resolve(JSON.parse(r.responseText)); }
                            catch { reject(new Error('JSON parse fail')); }
                        } else reject(new Error('HTTP ' + r.status));
                    },
                    onerror: () => reject(new Error('网络错误')),
                    ontimeout: () => reject(new Error('请求超时')),
                });
            });
            if (data && data[formattedId]) return data[formattedId];
            return null;
        } catch (e) {
            console.warn('[SWE] ITAD v02 lookup 失败:', e.message);
            return null;
        }
    }

    // ITAD v02: 获取游戏信息（发行日期等）
    async function fetchItadGameInfoV02(itadId) {
        const key = getItadV02Key();
        try {
            const url = `${ITAD_V02_BASE}/games/info/v2?key=${encodeURIComponent(key)}&id=${encodeURIComponent(itadId)}`;
            return await gmFetch(url, 'json');
        } catch (e) {
            console.warn('[SWE] ITAD v02 game info 失败:', e.message);
            return null;
        }
    }

    // ITAD v02: 获取价格历史（含折扣记录）
    async function fetchItadPriceHistoryV02(itadId, country = 'CN') {
        const key = getItadV02Key();
        const params = new URLSearchParams({
            key, id: itadId, country, shops: String(ITAD_SHOP_STEAM),
        });
        try {
            const url = `${ITAD_V02_BASE}/games/history/v2?${params}`;
            let data = await gmFetch(url, 'json');
            if (data && data.length > 0) return data;
            // 尝试带 since 参数获取更早数据（5年前）
            const sinceDate = new Date(Date.now() - 365 * 5 * 86400000).toISOString().replace(/\.\d+Z$/, '+00:00');
            params.set('since', sinceDate);
            data = await gmFetch(`${ITAD_V02_BASE}/games/history/v2?${params}`, 'json');
            return data || [];
        } catch (e) {
            console.warn('[SWE] ITAD v02 price history 失败:', e.message);
            return [];
        }
    }

    // CheapShark: 获取完整 deals 历史（USD）
    async function fetchCheapSharkFullHistory(appId) {
        try {
            const url = `https://api.cheapshark.com/api/1.0/games?id=${encodeURIComponent(appId)}`;
            const data = await gmFetch(url, 'json');
            if (!data || !data.deals || !data.deals.length) return null;
            const history = data.deals.map(d => ({
                price: Number(d.price) || 0,
                regular: Number(d.retailPrice) || 0,
                currency: 'USD',
                cut: d.savings ? Math.round(Number(d.savings)) : 0,
                store: d.storeName || '',
                date: d.lastChange ? new Date(Number(d.lastChange) * 1000).toISOString() : '',
            })).filter(h => h.price > 0).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);
            if (!history.length) return null;
            const minPrice = Math.min(...history.map(h => h.price));
            const lowestDeal = history.find(h => h.price === minPrice);
            return {
                history,
                discounts: history.filter(h => h.cut > 0).sort((a, b) => b.cut - a.cut),
                lowest: lowestDeal ? { price: lowestDeal.price, currency: 'USD', store: lowestDeal.store, date: lowestDeal.date, cut: lowestDeal.cut } : null,
                releaseDate: null,
                gameTitle: data.info?.title || '',
                source: 'cheapshark',
            };
        } catch (e) {
            console.warn('[SWE] CheapShark full history 失败:', e.message);
            return null;
        }
    }

    // AugmentedSteam: 第三回退
    async function fetchAugmentedFullHistory(appId) {
        try {
            const data = await new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: 'POST',
                    url: 'https://api.augmentedsteam.com/prices/v2',
                    headers: { 'Content-Type': 'application/json' },
                    data: JSON.stringify({ country: 'US', apps: [parseInt(appId, 10)], subs: [], bundles: [], voucher: false, shops: [] }),
                    timeout: 12000,
                    onload(r) {
                        if (r.status >= 200 && r.status < 300) {
                            try { resolve(JSON.parse(r.responseText)); }
                            catch { reject(new Error('JSON parse fail')); }
                        } else reject(new Error('HTTP ' + r.status));
                    },
                    onerror: () => reject(new Error('网络错误')),
                    ontimeout: () => reject(new Error('请求超时')),
                });
            });
            const key = `app/${appId}`;
            const aug = data?.prices?.[key];
            if (!aug) return null;
            const lowest = aug.lowest || (aug.historic?.[0] ? { price: aug.historic[0].price, currency: aug.historic[0].currency, store: aug.historic[0].store || '', date: aug.historic[0].date || '', cut: 0 } : null);
            const history = (aug.historic || []).map(h => ({
                price: h.price, currency: h.currency, cut: 0, store: h.store || '', date: h.date || '', regular: 0,
            })).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);
            return { history, discounts: [], lowest, releaseDate: null, gameTitle: '', source: 'aug' };
        } catch (e) {
            return null;
        }
    }

    // 获取完整价格历史（含缓存 + 回退链 + 汇率换算）
    async function getFullPriceHistory(appId) {
        const id = String(appId);
        // 先检查轻量缓存（已有的 getPriceHistLow 结果可直接复用 lowest）
        const cached = state.fullPhCache[id];
        if (cached && cached.ts && (Date.now() - cached.ts) < CONFIG.PRICEHIST_CACHE_TTL) return cached;
        if (_fullPhPending.has(id)) return _fullPhPending.get(id);
        const p = (async () => {
            await priceHistRateReserve();
            // 步骤1: ITAD v02 lookup
            const itadId = await lookupItadIdV02(appId);
            let result = null;
            if (itadId) {
                const [gameInfo, history] = await Promise.all([
                    fetchItadGameInfoV02(itadId),
                    fetchItadPriceHistoryV02(itadId),
                ]);
                if (history && history.length) {
                    result = parseItadHistory(history, gameInfo);
                }
            }
            // 步骤2: CheapShark 回退
            if (!result) result = await fetchCheapSharkFullHistory(appId);
            // 步骤3: AugmentedSteam 回退
            if (!result) result = await fetchAugmentedFullHistory(appId);
            if (!result) return null;
            // 汇率换算到用户货币
            const userCur = state.currency ? state.currency.id : 'CNY';
            result = convertHistoryCurrency(result, userCur);
            result.ts = Date.now();
            state.fullPhCache[id] = result;
            saveFullPhCache();
            return result;
        })();
        _fullPhPending.set(id, p);
        try { return await p; } finally { _fullPhPending.delete(id); }
    }

    // 解析 ITAD v02 价格历史 → 统一格式（参考 sglv 2.9.7 seen_cuts 逻辑）
    function parseItadHistory(history, gameInfo) {
        const releaseDate = gameInfo?.releaseDate || null;
        const seenCuts = new Set();
        const discounts = [];
        const allHistory = [];
        for (const item of history) {
            const deal = item.deal || {};
            const cut = deal.cut || 0;
            const timestamp = item.timestamp || '';
            const dealPrice = deal.price || {};
            const regularPrice = deal.regular || {};
            const shop = item.shop?.name || item.shop || '';
            const historyItem = {
                price: dealPrice.amount || 0,
                regular: regularPrice.amount || 0,
                currency: dealPrice.currency || '',
                cut, store: shop, date: timestamp,
            };
            allHistory.push(historyItem);
            if (cut > 0 && !seenCuts.has(cut)) {
                seenCuts.add(cut);
                let daysFromRelease = null;
                if (releaseDate && timestamp) {
                    try { daysFromRelease = Math.floor((new Date(timestamp) - new Date(releaseDate)) / 86400000); }
                    catch { /* ignore */ }
                }
                discounts.push({ cut, price: historyItem.price, regular: historyItem.regular, currency: historyItem.currency, store: shop, date: timestamp, daysFromRelease });
            }
        }
        discounts.sort((a, b) => b.cut - a.cut);
        allHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
        let lowest = null;
        if (discounts.length > 0) {
            const maxCut = discounts[0];
            lowest = { price: maxCut.price, currency: maxCut.currency, store: maxCut.store, date: maxCut.date, cut: maxCut.cut };
        }
        return {
            history: allHistory.slice(0, 20),
            discounts,
            lowest,
            releaseDate,
            gameTitle: gameInfo?.title || '',
            source: 'itad',
        };
    }

    // 将历史价格数据换算到用户货币
    function convertHistoryCurrency(data, userCur) {
        if (!data || !data.lowest) return data;
        const conv = (v, fromCur) => {
            if (!v || !fromCur || fromCur === userCur) return Number(v) || 0;
            const c = convertCurrency(Number(v), fromCur, userCur, state.fxRates);
            return c != null ? c : Number(v) || 0;
        };
        const fxOk = data.lowest.currency === userCur || convertCurrency(1, data.lowest.currency, userCur, state.fxRates) != null;
        if (data.lowest) {
            data.lowest.origPrice = Number(data.lowest.price);
            data.lowest.origCur = data.lowest.currency;
            data.lowest.price = conv(data.lowest.price, data.lowest.currency);
            data.lowest.currency = userCur;
            data.lowest.fxOk = fxOk;
        }
        if (data.history) data.history.forEach(h => { h.price = conv(h.price, h.currency); h.regular = conv(h.regular, h.currency); h.currency = userCur; });
        if (data.discounts) data.discounts.forEach(d => { d.price = conv(d.price, d.currency); d.regular = conv(d.regular, d.currency); d.currency = userCur; });
        return data;
    }

    function loadFullPhCache() {
        try {
            if (!state.fullPhCache) state.fullPhCache = {};
            // v1.18.0：仍走 sweStoreRead —— 它是本键的**结构版本守卫**入口
            //   （test-store-ver-1.13.0.js 的 g2 接线守卫要求 8 个键都经它）。
            //   必须**先**用 sweStoreVerIsStale 问一次：sweStoreRead 作废时会把版本表
            //   更新成期望值，之后再问就恒为「不 stale」，永远判不出来。
            //   也不能用 sweStoreRead 的返回值判断 —— 首次登记时 GM 为空同样返回 null，
            //   那样会把 IDB 里已迁移好的数据误删。
            const stale = sweStoreVerIsStale(SWE_FULLPH_KEY);
            sweStoreRead(SWE_FULLPH_KEY, null);
            if (stale) {
                try { _sweKv.remove(SWE_FULLPH_IDB_KEY); } catch (e) { /* ignore */ }
                return;
            }
            const r = sweBigGet(SWE_FULLPH_KEY, SWE_FULLPH_IDB_KEY);
            const raw = r.ready ? r.value : null;
            if (raw && typeof raw === 'object') {
                for (const k of Object.keys(raw)) if (!state.fullPhCache[k]) state.fullPhCache[k] = raw[k];
            }
        } catch (e) {}
    }
    function saveFullPhCache() {
        try { sweBigSet(SWE_FULLPH_KEY, SWE_FULLPH_IDB_KEY, state.fullPhCache || {}); } catch (e) {}
    }

    // ============================================================
    // v1.2.0 批量史低分析：扫描所有打折游戏，判定史低/接近史低/高于史低
    // ============================================================
    const HISTLOW_RECENT_LIMIT = 40;
    const histLowAnalysis = { results: [], loading: false, progress: 0, total: 0, done: false, scope: 'recent' };
    let histLowScanGen = 0;

    function getDiscountedItems() {
        return state.items.filter(it => !it.isFree && it.discountPct > 0 && it.finalPrice > 0);
    }
    function pickHistLowTargets(scope) {
        const ranked = getDiscountedItems().slice().sort((a, b) => (b.discountPct || 0) - (a.discountPct || 0));
        if (scope === 'all') return ranked;
        return ranked.slice(0, HISTLOW_RECENT_LIMIT);
    }
    function histLowCacheFresh(appId) {
        const hit = state.fullPhCache[String(appId)];
        return !!(hit && hit.ts && (Date.now() - hit.ts) < CONFIG.PRICEHIST_CACHE_TTL);
    }

    // 判定单个游戏史低状态：at-low / near-low / above-low / no-data
    function classifyHistoricalLow(item, histData) {
        if (!item || item.isFree) return 'no-data';
        const cur = Number(item.finalPrice);
        if (isNaN(cur) || cur <= 0) return 'no-data';
        if (!histData || !histData.lowest || histData.lowest.fxOk === false) return 'no-data';
        const low = Number(histData.lowest.price);
        if (isNaN(low) || low <= 0) return 'no-data';
        if (cur <= low * 1.001) return 'at-low';
        if (cur <= low * 1.10) return 'near-low';
        return 'above-low';
    }

    function recordHistLowResult(item, histData) {
        const id = String(item.appId);
        if (!histData) {
            histLowAnalysis.results.push({ appId: id, name: item.name, status: 'no-data', currentPrice: item.finalPrice, discountPct: item.discountPct });
            return;
        }
        const status = classifyHistoricalLow(item, histData);
        const maxCut = histData.discounts?.length ? histData.discounts[0].cut : (histData.lowest?.cut || 0);
        histLowAnalysis.results.push({
            appId: id,
            name: item.name,
            currentPrice: item.finalPrice,
            discountPct: item.discountPct,
            origPrice: item.origPrice,
            histData,
            status,
            maxCut,
            lowestPrice: histData.lowest?.price || null,
            lowestDate: histData.lowest?.date || null,
            source: histData.source || null,
        });
    }
    async function scanHistoricalLows(scope) {
        if (histLowAnalysis.loading) return;
        const gen = ++histLowScanGen;
        const nextScope = scope === 'all' ? 'all' : 'recent';
        loadFullPhCache();
        const discounted = pickHistLowTargets(nextScope);
        if (!discounted.length) { toast(t('histLowNoData'), 'info'); return; }
        histLowAnalysis.scope = nextScope;
        histLowAnalysis.gen = gen;
        histLowAnalysis.loading = true;
        histLowAnalysis.done = false;
        histLowAnalysis.results = [];
        histLowAnalysis.progress = 0;
        histLowAnalysis.total = discounted.length;
        await loadExchangeRates();
        if (gen !== histLowScanGen) {
            if (histLowAnalysis.gen === gen) histLowAnalysis.loading = false;
            return;
        }
        const cached = [];
        const pending = [];
        for (const item of discounted) {
            if (histLowCacheFresh(item.appId)) cached.push(item);
            else pending.push(item);
        }
        for (const item of cached) {
            try { recordHistLowResult(item, state.fullPhCache[String(item.appId)]); }
            catch (e) { recordHistLowResult(item, null); }
            histLowAnalysis.progress++;
        }
        updateHistLowUI();
        const tasks = pending.map(it => ({ item: it, id: String(it.appId) }));
        await runWorkerPool(tasks, CONFIG.PRICEHIST_WORKERS, async (tk) => {
            if (gen !== histLowScanGen) return;
            try {
                const histData = await getFullPriceHistory(tk.id);
                if (gen !== histLowScanGen) return;
                recordHistLowResult(tk.item, histData);
            } catch (e) {
                if (gen !== histLowScanGen) return;
                recordHistLowResult(tk.item, null);
            }
            histLowAnalysis.progress++;
            if (histLowAnalysis.progress === histLowAnalysis.total || histLowAnalysis.progress % 3 === 0) updateHistLowUI();
        });
        if (gen !== histLowScanGen) {
            if (histLowAnalysis.gen === gen) histLowAnalysis.loading = false;
            return;
        }
        // 排序：已达史低 → 接近史低 → 高于史低 → 无数据；同组内按距史低幅度升序
        const order = { 'at-low': 0, 'near-low': 1, 'above-low': 2, 'no-data': 3 };
        histLowAnalysis.results.sort((a, b) => {
            if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
            const ra = a.lowestPrice != null ? a.currentPrice / a.lowestPrice : 999;
            const rb = b.lowestPrice != null ? b.currentPrice / b.lowestPrice : 999;
            return ra - rb;
        });
        histLowAnalysis.loading = false;
        histLowAnalysis.done = true;
        updateHistLowUI();
        const atLow = histLowAnalysis.results.filter(r => r.status === 'at-low').length;
        toast(t('histLowScanDone') + ` · ${atLow}/${histLowAnalysis.total}`, 'success');
    }

    function bindHistLowControls(root) {
        const scanBtn = root.querySelector('#swe-histlow-scan');
        if (scanBtn) scanBtn.addEventListener('click', () => scanHistoricalLows(histLowAnalysis.scope || 'recent'));
        root.querySelectorAll('[data-histlow-scope]').forEach(btn => {
            btn.addEventListener('click', () => {
                const next = btn.getAttribute('data-histlow-scope');
                if (next === (histLowAnalysis.scope || 'recent') && (histLowAnalysis.done || histLowAnalysis.loading)) return;
                scanHistoricalLows(next);
            });
        });
        const aiBtn = root.querySelector('#swe-histlow-ai');
        if (aiBtn) aiBtn.addEventListener('click', () => triggerAiPricePrediction());
    }

    // 更新史低分析面板 UI（局部刷新，不重渲染整个分析页）
    function updateHistLowUI() {
        const container = document.getElementById('swe-histlow-container');
        if (container) {
            container.innerHTML = renderHistLowContent();
            bindHistLowControls(container);
        }
        refreshHistLowBarDom(); // v1.11.0：概览/愿望单页的汇总条也要跟着扫描进度走
    }

    // 计算史低分析统计摘要
    function computeHistLowStats() {
        const results = histLowAnalysis.results;
        return {
            total: results.length,
            atLow: results.filter(r => r.status === 'at-low').length,
            nearLow: results.filter(r => r.status === 'near-low').length,
            aboveLow: results.filter(r => r.status === 'above-low').length,
            noData: results.filter(r => r.status === 'no-data').length,
        };
    }

    // ============================================================
    //  v1.11.0 史低汇总条 + 「只看史低」筛选
    //
    //  借鉴 Steam Wishlist Enhancer v1.8.6 的 sticky 汇总条（史低合计 / 当前合计 /
    //  等史低可省 / N 项史低中）。两点与 SWE 不同，必须如实呈现：
    //   ① 侧边栏的史低数据来自**手动扫描**，且默认只扫折扣最高的 40 款（scope=recent），
    //      所以「史低合计 / 等史低可省」只覆盖已扫描项 —— 必须和扫描范围一起显示，
    //      不能让人误读成全愿望单口径；
    //   ② 侧边栏已有 kpi-saved = 原价合计 − 现价合计 = **当前折扣已省**，
    //      与这里的「等史低可省」是两件事，文案必须区分。
    //  切片标记：测试从这里取纯逻辑（见 test/test-histlow-bar-1.11.0.js）
    // ============================================================
    // SWE_HL_BAR_PURE_BEGIN
    /** v1.17.0 决策四档：buy=史低直接买 / ok=近史低可入(≤10%) / hold=观望(≤30%) / wait=等一等(>30%)
     *  above-low 不再是一锅端：比史低贵 15% 和贵 300% 是两种完全不同的决策。 */
    function decisionTier(cur, low) {
        const c = Number(cur), l = Number(low);
        if (!isFinite(c) || !isFinite(l) || !(l > 0) || !(c > 0)) return { tier: 'none', gapPct: null };
        const gap = (c - l) / l;
        if (c <= l * 1.001) return { tier: 'buy', gapPct: 0 };
        if (gap <= 0.10) return { tier: 'ok', gapPct: gap };
        if (gap <= 0.30) return { tier: 'hold', gapPct: gap };
        return { tier: 'wait', gapPct: gap };
    }
    /** 史低汇总：只统计已扫描条目；discountedTotal 是打折游戏总数，用于标注覆盖范围 */
    function summarizeHistLow(results, discountedTotal) {
        const out = {
            scanned: 0, atLow: 0, nearLow: 0, aboveLow: 0, noData: 0,
            counted: 0, lowSum: 0, saveSum: 0,
            okCount: 0, waitCount: 0, waitSave: 0,
            discountedTotal: Number(discountedTotal) || 0,
        };
        if (!Array.isArray(results)) return out;
        out.scanned = results.length;
        for (const r of results) {
            if (!r) continue;
            if (r.status === 'at-low') out.atLow++;
            else if (r.status === 'near-low') out.nearLow++;
            else if (r.status === 'above-low') out.aboveLow++;
            else out.noData++;
            const low = Number(r.lowestPrice), cur = Number(r.currentPrice);
            // 史低或现价缺失（no-data / 币种换算失败）不进金额合计，但状态计数已计入
            if (!(low > 0) || !(cur > 0)) continue;
            out.counted++;
            out.lowSum += low;
            out.saveSum += Math.max(0, cur - low); // 已达史低时为 0，不会出现负数
            const tier = decisionTier(cur, low);
            if (tier.tier === 'ok') out.okCount++;
            else if (tier.tier === 'wait') { out.waitCount++; out.waitSave += cur - low; }
        }
        return out;
    }
    /** 已达史低的 appId 集合（供「只看史低」筛选） */
    function atLowIdSet(results) {
        const set = new Set();
        if (Array.isArray(results)) {
            for (const r of results) if (r && r.status === 'at-low') set.add(String(r.appId));
        }
        return set;
    }
    // SWE_HL_BAR_PURE_END

    /** 汇总条 HTML：未扫描时只显示当前合计 / 打折数 + 扫描入口，不显示任何史低金额 */
    function renderHistLowBar() {
        if (!state.items.length) return '';
        const s = summarizeHistLow(histLowAnalysis.results, getDiscountedItems().length);
        const stats = computeStats();
        const scanned = s.scanned > 0;
        const onlyAtLow = state.gameFilter === 'atlow';
        const seg = (lbl, val, cls) =>
            `<span class="swe-hl-seg"><span class="swe-hl-lbl">${lbl}</span><span class="swe-hl-val${cls ? ' ' + cls : ''}">${val}</span></span>`;
        const parts = [
            seg(t('hlBarCurrent'), stats.n ? fmtPrice(stats.totalValue) : '—'),
            seg(t('hlBarDiscounted'), String(stats.n ? stats.discounted : 0)),
        ];
        if (scanned) {
            parts.push(seg(t('hlBarAtLow'), String(s.atLow), s.atLow > 0 ? 'hot' : ''));
            parts.push(seg(t('hlBarLowSum'), s.counted ? fmtPrice(s.lowSum) : '—'));
            parts.push(seg(t('hlBarSave'), s.counted ? fmtPrice(s.saveSum) : '—', s.saveSum > 0 ? 'save' : ''));
            // v1.17.0：等一等的钱味数字 —— 比史低贵 >30% 的那些，等到底价最多还能省多少
            if (s.waitCount > 0) parts.push(seg(t('hlBarWaitSave'), fmtPrice(s.waitSave), 'save'));
        }
        const scopeText = histLowAnalysis.loading
            ? t('hlBarScanning', { done: histLowAnalysis.progress, total: histLowAnalysis.total })
            : scanned
                ? t('hlBarScope', { scanned: s.scanned, total: s.discountedTotal })
                : t('hlBarNotScanned');
        const scanLabel = histLowAnalysis.loading
            ? t('histLowScanning', { done: histLowAnalysis.progress, total: histLowAnalysis.total })
            : t('histLowScan');
        return `<div class="swe-hl-bar" id="swe-hl-bar">
            <div class="swe-hl-segs">${parts.join('')}</div>
            <span class="swe-hl-scope" title="${sweEscapeAttr(scopeText)}">${escapeHTML(scopeText)}</span>
            <span class="swe-hl-actions">
                <button class="swe-btn swe-btn-sm" data-hl-scan="1" ${histLowAnalysis.loading ? 'disabled' : ''} title="${sweEscapeAttr(t('hlBarScanTip'))}">${ICONS.target} ${escapeHTML(scanLabel)}</button>
                ${scanned ? `<button class="swe-btn swe-btn-sm ${onlyAtLow ? 'active' : ''}" data-hl-only="1" aria-pressed="${onlyAtLow}" title="${sweEscapeAttr(onlyAtLow ? t('hlBarShowAllTip') : t('hlBarOnlyAtLowTip'))}">${ICONS.target} ${onlyAtLow ? t('hlBarShowAll') : t('hlBarOnlyAtLow', { n: s.atLow })}</button>` : ''}
                ${scanned && s.atLow > 0 ? `<button class="swe-btn swe-btn-sm" data-hl-cart="1" title="${sweEscapeAttr(t('atLowCartConfirm', { n: s.atLow }))}">${ICONS.cart} ${t('atLowCartBtn')}</button>` : ''}
                ${scanned ? `<button class="swe-btn swe-btn-sm" data-hl-card="1" title="${sweEscapeAttr(t('hlCardCopyTip'))}">${t('hlCardCopy')}</button>` : ''}
            </span>
        </div>`;
    }
    // ============================================================
    //  v1.17.0 决策卡（晒图出口）：把扫描结果压成一段可粘贴 QQ 群 / 朋友圈的文本战报
    //  纯展示 + 复制，不写任何存储；文案模板走 i18n，金额口径与汇总条同源
    // ============================================================
    function buildDecisionCardText() {
        const s = summarizeHistLow(histLowAnalysis.results, getDiscountedItems().length);
        if (!s.scanned) return '';
        const lines = [
            '🛒 ' + t('hlCardTitle'),
            t('hlCardScope', { scanned: s.scanned, total: s.discountedTotal }),
            '✅ ' + t('hlCardBuyLine', { n: s.atLow, v: s.counted ? fmtPrice(s.lowSum) : '—' }),
            '🟡 ' + t('hlCardOkLine', { n: s.okCount }),
            '⏳ ' + t('hlCardWaitLine', { n: s.waitCount, v: fmtPrice(s.waitSave) }),
            t('hlCardFoot'),
        ];
        return lines.filter(Boolean).join('\n');
    }
    function copyDecisionCard() {
        const text = buildDecisionCardText();
        if (!text) { toast(t('hlCardNone'), 'info'); return; }
        const done = () => toast(t('hlCardCopied'), 'success');
        const fail = () => toast(t('hlCardCopyFail'), 'error');
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text) ? done() : fail(); });
                return;
            }
        } catch (e) { /* 落到 fallback */ }
        fallbackCopy(text) ? done() : fail();
    }
    function fallbackCopy(text) {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const okCopy = document.execCommand('copy');
            ta.remove();
            return okCopy;
        } catch (e) { return false; }
    }

    /** 扫描过程中原地替换汇总条（不整页重渲，保住滚动位置与搜索焦点） */
    function refreshHistLowBarDom() {
        const bar = document.getElementById('swe-hl-bar');
        if (!bar) return;
        const html = renderHistLowBar();
        if (!html) { bar.remove(); return; }
        const holder = document.createElement('div');
        holder.innerHTML = html;
        const fresh = holder.firstElementChild;
        if (fresh) bar.replaceWith(fresh);
        // 扫描结束后「只看史低」的集合变了：必须重跑筛选，否则列表还停在扫描前的结果
        if (histLowAnalysis.done && !histLowAnalysis.loading && state.gameFilter === 'atlow' && activeTab === 'wishlist') {
            applyFilters();
        }
    }

    // ============================================================
    // v1.2.0 AI 价格预测：基于历史价格和折扣趋势预测入手时机
    // ============================================================
    const aiPredict = { result: null, loading: false, error: '', sig: '' };
    function aiPredictSig() {
        const r = histLowAnalysis.results;
        if (!r.length) return '0';
        return r.length + '_' + (r[0]?.appId || '') + '_' + (r[r.length - 1]?.appId || '');
    }

    // 构造 AI 价格预测 prompt
    function buildAiPricePredictPrompt() {
        const isZh = locale !== 'en';
        const results = histLowAnalysis.results.filter(r => r.status !== 'no-data' && r.histData);
        const stats = computeHistLowStats();
        const cur = state.currency;
        const curId = cur ? cur.id : 'CNY';
        // 取前 15 款有史低数据的游戏（按距史低幅度升序）
        const top = results.slice(0, 15);
        const gameDataStr = top.map(r => {
            const hist = r.histData;
            const low = hist.lowest;
            const maxCut = r.maxCut;
            const distPct = low && low.price > 0 ? ((r.currentPrice - low.price) / low.price * 100).toFixed(0) : '?';
            const trendStr = (hist.discounts || []).slice(0, 5).map(d => {
                const dateStr = d.date ? new Date(d.date).toLocaleDateString('zh-CN') : '?';
                return `-${d.cut}%@${dateStr}`;
            }).join(', ');
            return `- ${r.name}: 当前${fmtPrice(r.currentPrice)}${curId}(-${r.discountPct}%), 史低${low ? fmtPrice(low.price) + curId : '?'}(最大折扣-${maxCut}%), 距史低+${distPct}%, 折扣趋势: ${trendStr || '无'}`;
        }).join('\n');

        return `# 角色
你是一位 Steam 游戏价格分析专家和等等党顾问，擅长从历史价格走势中预测最佳入手时机。

# 任务
基于愿望单打折游戏的历史价格数据，从四个维度生成价格预测和入手建议。${isZh ? '全程使用中文回答。' : 'Answer entirely in English.'}

# 输入数据
- 打折游戏总数: ${stats.total} 款（已达史低 ${stats.atLow} / 接近史低 ${stats.nearLow} / 高于史低 ${stats.aboveLow} / 无数据 ${stats.noData}）
- 货币: ${curId}
- 游戏明细（按距史低幅度升序，前 ${top.length} 款）:
${gameDataStr || '无数据'}

# 输出格式
严格按以下 JSON 格式输出，不要输出任何其他文字：
{
  "summary": "2-3句总体分析，概括当前愿望单打折游戏的价格水平和入手价值",
  "buyNow": [{"name":"游戏名","reason":"1句理由：为什么现在入手","urgency":"high/medium/low"}],
  "wait": [{"name":"游戏名","reason":"1句理由：为什么建议等待","expectedDrop":"预期降幅或下次打折时间推测"}],
  "breakthrough": [{"name":"游戏名","prediction":"1句史低突破预测：是否可能在未来大促打破史低","probability":"high/medium/low"}]
}
每个数组最多 5 项。buyNow 优先选已达史低或接近史低的游戏，wait 优先选高于史低的游戏，breakthrough 选历史最大折扣高且当前未达史低的游戏。`;
    }

    // 触发 AI 价格预测
    async function triggerAiPricePrediction() {
        if (aiPredict.loading) return;
        if (!histLowAnalysis.done || !histLowAnalysis.results.length) {
            toast(t('aiPredictNoData'), 'warning');
            return;
        }
        if (!aiStorage.getApiKey()) {
            aiGlobalError(t('aiNotConfigured'));
            openSettings();
            return;
        }
        aiPredict.loading = true;
        aiPredict.error = '';
        aiPredict.result = null;
        aiPredict.sig = aiPredictSig();
        updateHistLowUI();
        try {
            const { content } = await callAiApi(buildAiPricePredictPrompt(), { temperature: 0.5, timeout: 120000, maxTokens: 3072 });
            const result = safeParseAiJson(content);
            if (!result.summary || !Array.isArray(result.buyNow)) throw new Error('AI 返回结构不完整');
            aiPredict.result = result;
        } catch (e) {
            aiPredict.error = e.message || 'AI 预测失败';
            aiGlobalError(aiPredict.error);
        } finally {
            aiPredict.loading = false;
            updateHistLowUI();
        }
    }

    // 渲染折扣趋势迷你图（SVG sparkline）
    function renderDiscountTrendSparkline(discounts) {
        const pts = (discounts || [])
            .filter(d => d && d.date && d.cut > 0)
            .map(d => ({ t: new Date(d.date).getTime(), cut: Number(d.cut) || 0 }))
            .filter(p => !isNaN(p.t))
            .sort((a, b) => a.t - b.t);
        if (pts.length < 2) return '';
        const W = 120, H = 32, PL = 2, PR = 2, PT = 3, PB = 3;
        const iw = W - PL - PR, ih = H - PT - PB;
        const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
        const span = Math.max(t1 - t0, 86400000);
        const maxCut = Math.max(...pts.map(p => p.cut), 10);
        const px = t => PL + ((t - t0) / span) * iw;
        const py = c => PT + ih - (c / maxCut) * ih;
        const linePath = pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.t).toFixed(1)},${py(p.cut).toFixed(1)}`).join(' ');
        const dots = pts.map(p => `<circle cx="${px(p.t).toFixed(1)}" cy="${py(p.cut).toFixed(1)}" r="1.5" fill="#a4d007"/>`).join('');
        return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:28px;display:block" role="img" aria-label="折扣趋势">
            <path d="${linePath}" fill="none" stroke="#a4d007" stroke-width="1.2" stroke-linejoin="round"/>
            ${dots}
        </svg>`;
    }

    // 渲染史低分析内容（扫描结果 + AI 预测面板）
    function renderHistLowContent() {
        const discounted = getDiscountedItems();
        const stats = computeHistLowStats();
        const isScanning = histLowAnalysis.loading;
        const hasResults = histLowAnalysis.results.length > 0;

        const scope = histLowAnalysis.scope || 'recent';
        const allCount = discounted.length;
        const shownCount = histLowAnalysis.total || Math.min(HISTLOW_RECENT_LIMIT, allCount);
        const scopeHtml = `<div class="swe-histlow-scopes">
            <button type="button" class="swe-btn swe-btn-sm${scope === 'recent' ? ' active' : ''}" data-histlow-scope="recent" ${isScanning ? 'disabled' : ''}>${t('histLowRecent')}</button>
            <button type="button" class="swe-btn swe-btn-sm${scope === 'all' ? ' active' : ''}" data-histlow-scope="all" ${isScanning ? 'disabled' : ''}>${t('histLowAll')}</button>
        </div>`;
        const noteHtml = scope === 'recent' && allCount > shownCount
            ? `<div class="swe-histlow-note">${escapeHTML(t('histLowRecentNote', { n: shownCount, total: allCount }))}</div>`
            : '';
        // 头部：范围 + 扫描按钮 / 进度
        let headerHtml;
        if (isScanning) {
            headerHtml = `${scopeHtml}<div class="swe-histlow-progress">${ICONS.refresh}<span>${t('histLowScanning', { done: histLowAnalysis.progress, total: histLowAnalysis.total })}</span></div>${noteHtml}`;
        } else {
            headerHtml = `${scopeHtml}<button id="swe-histlow-scan" class="swe-histlow-btn ${hasResults ? 'secondary' : 'primary'}">${ICONS.target}<span>${t('histLowScan')}</span></button>${noteHtml}`;
        }

        // KPI 卡片
        let kpiHtml = '';
        if (hasResults) {
            const kpis = [
                { label: t('histLowSummary', { total: stats.total }), val: stats.total, icon: ICONS.history, cls: '' },
                { label: t('histLowAtLowCount'), val: stats.atLow, icon: ICONS.target, cls: 'green' },
                { label: t('histLowNearLowCount'), val: stats.nearLow, icon: ICONS.percent, cls: 'yellow' },
                { label: t('histLowAboveLowCount'), val: stats.aboveLow, icon: ICONS.trending, cls: 'red' },
            ];
            kpiHtml = `<div class="swe-histlow-kpis">${kpis.map(k => `<div class="swe-histlow-kpi ${k.cls}">
                <div class="swe-histlow-kpi-icon">${k.icon}</div>
                <div class="swe-histlow-kpi-val">${k.val}</div>
                <div class="swe-histlow-kpi-lbl">${escapeHTML(k.label)}</div>
            </div>`).join('')}</div>`;
        }

        // 游戏列表
        let listHtml = '';
        if (hasResults) {
            const statusMap = {
                'at-low': { cls: 'at-low', label: t('histLowAtLow') },
                'near-low': { cls: 'near-low', label: t('histLowNearLow') },
                'above-low': { cls: 'above-low', label: t('histLowAboveLow') },
                'no-data': { cls: 'no-data', label: t('histLowNoData') },
            };
            const rows = histLowAnalysis.results.slice(0, 50).map(r => {
                const st = statusMap[r.status] || statusMap['no-data'];
                // v1.17.0：above-low 内部再分级 —— 比史低贵 >30% 的行挂「等一等」徽标
                const tier = decisionTier(r.currentPrice, r.lowestPrice);
                const isWait = tier.tier === 'wait';
                const badgeLabel = isWait ? t('hlBadgeWait') : st.label;
                const badgeCls = isWait ? 'wait' : st.cls;
                const lowStr = r.lowestPrice != null ? fmtPrice(r.lowestPrice) : '—';
                const distStr = r.lowestPrice != null && r.lowestPrice > 0
                    ? `+${((r.currentPrice - r.lowestPrice) / r.lowestPrice * 100).toFixed(0)}%`
                    : '—';
                const dateStr = r.lowestDate ? new Date(r.lowestDate).toLocaleDateString('zh-CN', { year: '2-digit', month: '2-digit' }) : '—';
                const trendSvg = r.histData?.discounts?.length >= 2 ? renderDiscountTrendSparkline(r.histData.discounts) : '';
                const sourceBadge = r.source ? `<span class="swe-histlow-src">${r.source === 'itad' ? 'ITAD' : r.source === 'cheapshark' ? 'CS' : 'Aug'}</span>` : '';
                return `<div class="swe-histlow-row ${badgeCls}">
                    <div class="swe-histlow-name" title="${escapeHTML(r.name)}"><span data-swe-appid="${r.appId}">${escapeHTML(r.name)}</span></div>
                    <div class="swe-histlow-prices">
                        <span class="swe-histlow-cur">${fmtPrice(r.currentPrice)}</span>
                        <span class="swe-histlow-low">${lowStr}</span>
                        <span class="swe-histlow-dist">${distStr}</span>
                    </div>
                    <div class="swe-histlow-meta">
                        <span class="swe-histlow-badge">${badgeLabel}</span>
                        <span class="swe-histlow-cut">-${r.discountPct}%</span>
                        ${r.maxCut ? `<span class="swe-histlow-maxcut" title="${t('histLowMaxCut')}">↓${r.maxCut}%</span>` : ''}
                        <span class="swe-histlow-date">${dateStr}</span>
                        ${sourceBadge}
                    </div>
                    ${trendSvg ? `<div class="swe-histlow-trend">${trendSvg}</div>` : ''}
                </div>`;
            }).join('');
            listHtml = `<div class="swe-histlow-list">${rows}</div>`;
        } else if (!isScanning) {
            listHtml = `<div class="swe-histlow-empty">${ICONS.target}<p>${discounted.length ? t('histLowSectionSub') : t('noData')}</p></div>`;
        }

        // AI 预测面板
        let aiHtml = '';
        if (hasResults && !isScanning) {
            const configured = !!aiStorage.getApiKey();
            const stale = aiPredict.result && aiPredict.sig !== aiPredictSig();
            const btnLabel = aiPredict.loading ? t('aiPredictAnalyzing') : (aiPredict.result && !stale ? t('aiPredictRetry') : t('aiPredictStart'));
            let aiBody;
            if (aiPredict.loading) {
                aiBody = `<div class="swe-histlow-ai-loading">${ICONS.refresh}<span>${t('aiPredictAnalyzing')}</span></div>`;
            } else if (aiPredict.error) {
                aiBody = `<div class="swe-histlow-ai-error">⚠ ${escapeHTML(aiPredict.error)}</div>`;
            } else if (aiPredict.result && !stale) {
                const r = aiPredict.result;
                const urgencyColors = { high: '#f87171', medium: '#fbbf24', low: '#4ade80' };
                const probColors = { high: '#f87171', medium: '#fbbf24', low: '#94a3b8' };
                aiBody = `
                    <div class="swe-histlow-ai-summary">${ICONS.brain}<p>${escapeHTML(r.summary || '')}</p></div>
                    ${r.buyNow?.length ? `<div class="swe-histlow-ai-sec">
                        <div class="swe-histlow-ai-sec-title" style="color:#4ade80">${ICONS.zap}${t('aiPredictSecBuyNow')}</div>
                        ${r.buyNow.map(g => `<div class="swe-histlow-ai-item"><span class="swe-histlow-ai-item-name">${escapeHTML(g.name)}</span><span class="swe-histlow-ai-item-reason">${escapeHTML(g.reason || '')}</span><span class="swe-histlow-ai-tag" style="background:${urgencyColors[g.urgency] || '#94a3b8'}33;color:${urgencyColors[g.urgency] || '#94a3b8'}">${escapeHTML(g.urgency || '')}</span></div>`).join('')}
                    </div>` : ''}
                    ${r.wait?.length ? `<div class="swe-histlow-ai-sec">
                        <div class="swe-histlow-ai-sec-title" style="color:#fbbf24">${ICONS.clock}${t('aiPredictSecWait')}</div>
                        ${r.wait.map(g => `<div class="swe-histlow-ai-item"><span class="swe-histlow-ai-item-name">${escapeHTML(g.name)}</span><span class="swe-histlow-ai-item-reason">${escapeHTML(g.reason || '')}</span>${g.expectedDrop ? `<span class="swe-histlow-ai-sub">${escapeHTML(g.expectedDrop)}</span>` : ''}</div>`).join('')}
                    </div>` : ''}
                    ${r.breakthrough?.length ? `<div class="swe-histlow-ai-sec">
                        <div class="swe-histlow-ai-sec-title" style="color:#8b5cf6">${ICONS.sparkles}${t('aiPredictSecBreakthrough')}</div>
                        ${r.breakthrough.map(g => `<div class="swe-histlow-ai-item"><span class="swe-histlow-ai-item-name">${escapeHTML(g.name)}</span><span class="swe-histlow-ai-item-reason">${escapeHTML(g.prediction || '')}</span><span class="swe-histlow-ai-tag" style="background:${probColors[g.probability] || '#94a3b8'}33;color:${probColors[g.probability] || '#94a3b8'}">${escapeHTML(g.probability || '')}</span></div>`).join('')}
                    </div>` : ''}
                `;
            } else {
                aiBody = `<div class="swe-histlow-ai-empty"><p>${configured ? t('aiPredictHint') : t('aiNotConfigured')}</p></div>`;
            }
            aiHtml = `<div class="swe-histlow-ai">
                <div class="swe-histlow-ai-header">
                    <div class="swe-histlow-ai-title">${ICONS.brain} ${t('aiPredictTitle')}<span class="swe-histlow-ai-sub">${t('aiPredictSub')}</span></div>
                    <button id="swe-histlow-ai" class="swe-histlow-btn ${aiPredict.result && !stale ? 'secondary' : 'primary'}" ${aiPredict.loading ? 'disabled' : ''}>${aiPredict.loading ? ICONS.refresh : ICONS.sparkles}<span>${btnLabel}</span></button>
                </div>
                <div class="swe-histlow-ai-body">${aiBody}</div>
            </div>`;
        }

        return `${headerHtml}${kpiHtml}${listHtml}${aiHtml}`;
    }

    // 渲染史低分析区块（嵌入分析页）
    function renderHistLowSection() {
        const discounted = getDiscountedItems();
        if (!discounted.length) return ''; // 无打折游戏时不显示
        return `<div class="swe-section swe-histlow-section">
            <div class="swe-section-title">${ICONS.target} ${t('histLowSection')}<span class="swe-overview-card-sub">${t('histLowSectionSub')}</span></div>
            <div id="swe-histlow-container">${renderHistLowContent()}</div>
        </div>`;
    }

    // ---- 拥有状态：dynamicstore/userdata 批量获取（1次请求替代N次appuserdetails）----
    // 参考 steam-family-analysis getMyGame()：dynamicstore/userdata 不需要 API key，
    // 登录态下返回 rgOwnedApps（用户拥有的所有 AppID 数组），1 次请求即可判定全部愿望单游戏拥有状态
    const SWE_OWNERSHIP_KEY = 'swe_ownership_cache';
    const SWE_OWNED_APPS_KEY = 'swe_owned_apps'; // v1.1.0：批量拥有列表缓存（与 family-analysis 可共用）
    const SWE_OWNED_APPS_TTL = 30 * 60 * 1000; // 30 分钟（拥有列表变化频率低，但比单条7天短，更及时）
    function loadOwnershipCache() {
        try { const raw = sweStoreRead(SWE_OWNERSHIP_KEY); if (raw && typeof raw === 'object') return raw; } catch (e) {}
        return {};
    }
    function saveOwnershipCache(c) { try { GM_setValue(SWE_OWNERSHIP_KEY, c); } catch (e) {} }

    // 批量拥有列表缓存：{ apps: [appId, appId, ...], ts: timestamp }
    function loadOwnedAppsSet() {
        try {
            const raw = sweStoreRead(SWE_OWNED_APPS_KEY);
            if (raw && Array.isArray(raw.apps) && raw.ts && (Date.now() - raw.ts) < SWE_OWNED_APPS_TTL) {
                return { set: new Set(raw.apps.map(String)), ts: raw.ts };
            }
        } catch (e) {}
        return null;
    }
    function saveOwnedAppsSet(appIds) {
        try { GM_setValue(SWE_OWNED_APPS_KEY, { apps: Array.from(appIds), ts: Date.now() }); } catch (e) {}
    }

    // 一次性获取用户拥有的所有 AppID（dynamicstore/userdata，不需要 API key）
    // 参考 steam-family-analysis/steam-family-game-analysis-v1.62.js getMyGame()
    let _ownedAppsPromise = null;
    async function fetchOwnedAppsBatch() {
        // 缓存命中
        const cached = loadOwnedAppsSet();
        if (cached) return cached.set;
        // 防重复请求
        if (_ownedAppsPromise) return _ownedAppsPromise;
        _ownedAppsPromise = (async () => {
            try {
                const url = 'https://store.steampowered.com/dynamicstore/userdata/';
                const data = await gmFetch(url, 'json');
                if (data && Array.isArray(data.rgOwnedApps)) {
                    const set = new Set(data.rgOwnedApps.map(String));
                    saveOwnedAppsSet(data.rgOwnedApps);
                    return set;
                }
                return new Set();
            } catch (e) {
                console.warn('[SWE] dynamicstore/userdata failed:', e.message);
                return new Set();
            } finally {
                _ownedAppsPromise = null;
            }
        })();
        return _ownedAppsPromise;
    }

    const _ownershipPending = new Map();
    async function checkOwnership(appId) {
        const id = String(appId);
        // 1. 优先从 dynamicstore 批量拥有列表中查找（O(1)，无网络请求）
        const ownedSet = await fetchOwnedAppsBatch();
        if (ownedSet && ownedSet.size > 0) {
            return ownedSet.has(id);
        }
        // 2. 回退：逐条缓存检查
        const cache = loadOwnershipCache();
        const c = cache[id];
        if (c && c.ts && (Date.now() - c.ts) < CONFIG.OWNERSHIP_CACHE_TTL && typeof c.owned === 'boolean') return c.owned;
        // 3. 最终回退：appuserdetails 逐个请求（仅在 dynamicstore 失败时使用）
        if (_ownershipPending.has(id)) return _ownershipPending.get(id);
        const p = (async () => {
            await steamRateReserve(); // 预留位限速（Steam API 1s 间隔）
            const url = 'https://store.steampowered.com/api/appuserdetails?appids=' + encodeURIComponent(id);
            const data = await gmFetch(url, 'json');
            const rec = data && data[id];
            const owned = !!(rec && rec.success && rec.data && rec.data.owned);
            cache[id] = { owned, ts: Date.now() };
            saveOwnershipCache(cache);
            return owned;
        })();
        _ownershipPending.set(id, p);
        try { return await p; } catch (e) { return false; } finally { _ownershipPending.delete(id); }
    }

    // 批量检查拥有状态：优先 dynamicstore 一次全量，回退 appuserdetails 逐个
    async function ensureOwnershipForItems(items, onProgress) {
        const need = items.filter(it => it._ownedChecked !== true);
        if (need.length === 0) { state.ownershipChecked = true; return; }
        // 策略1：dynamicstore 批量获取（1次请求覆盖全部）
        try {
            const ownedSet = await fetchOwnedAppsBatch();
            if (ownedSet && ownedSet.size > 0) {
                let done = 0;
                need.forEach(it => {
                    it.owned = ownedSet.has(String(it.appId));
                    it._ownedChecked = true;
                    done++;
                    if (onProgress && done % 10 === 0) onProgress(done, need.length);
                });
                if (onProgress) onProgress(need.length, need.length);
                state.ownershipChecked = true;
                return;
            }
        } catch (e) {
            console.warn('[SWE] dynamicstore batch failed, falling back to appuserdetails:', e.message);
        }
        // 策略2回退：appuserdetails 逐个（3 worker / 1s 间隔）
        let done = 0;
        await runWorkerPool(need, CONFIG.STEAM_WORKERS, async (it) => {
            try { it.owned = await checkOwnership(it.appId); } catch (e) { it.owned = false; }
            it._ownedChecked = true;
            done++;
            if (onProgress) onProgress(done, need.length);
        });
        state.ownershipChecked = true;
    }

    // ---- 批量移除愿望单 ----
    function getSessionId() {
        try {
            const uw = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            if (uw.g_sessionID) return uw.g_sessionID;
            if (uw.g_SessionID) return uw.g_SessionID;
        } catch (e) {}
        // document.cookie（sessionid 若非 HttpOnly 可读；GM_xmlhttpRequest 同源请求会自动带 HttpOnly cookie）
        const m = document.cookie.match(/(?:^|;\s*)sessionid=([^;]+)/);
        if (m) return decodeURIComponent(m[1]);
        return '';
    }
    function gmPostForm(url, data) {
        return new Promise((resolve, reject) => {
            const form = Object.keys(data).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(data[k])).join('&');
            GM_xmlhttpRequest({
                method: 'POST', url, timeout: CONFIG.FETCH_TIMEOUT,
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                data: form,
                onload: r => { r.status === 200 ? resolve(r) : reject(new Error('HTTP ' + r.status)); },
                onerror: () => reject(new Error('Network error')),
                ontimeout: () => reject(new Error('Timeout'))
            });
        });
    }
    // Steam 移除愿望单 API：POST store.steampowered.com/api/removefromwishlist，body 含 appid/sessionid/action
    // v1.7.2: 旧端点 api/wishlist/remove/ 已死（实测匿名与登录态均恒 403 {"error":"access denied"}）
    //   → 批量移除全失败。改用仍存活的商店内部端点 api/removefromwishlist
    //   （实测 200 {"success":...,"wishlistCount":N}），补 action=remove 与社区指南口径对齐；
    //   同源 GM 请求自动携带登录 Cookie。失败抛带原因的错误供上层 toast 外显。
    async function removeFromWishlist(appId) {
        const sessionid = getSessionId();
        if (!sessionid) throw new Error('sessionid unavailable');
        const url = 'https://store.steampowered.com/api/removefromwishlist';
        const resp = await gmPostForm(url, { appid: String(appId), sessionid, action: 'remove' });
        let ok = false;
        let reason = '';
        try {
            const j = JSON.parse(resp.responseText);
            ok = !!(j && j.success !== false);
            if (!ok && j && j.error) reason = String(j.error);
        } catch (e) { ok = resp.status === 200; }
        if (!ok) throw new Error(reason || ('remove failed (HTTP ' + resp.status + ')'));
        return true;
    }

    let _batchConfirmModal = null;
    let _batchConfirmEsc = null;   // v1.7.2: Esc 监听引用，关闭时统一摘除防泄漏
    function showBatchRemoveConfirm(targets) {
        return new Promise(resolve => {
            const modal = h('div', { class: 'swe-loading-overlay', 'data-swe-plugin-ui': '1', style: { position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.65)', zIndex: '99999', display: 'flex', alignItems: 'center', justifyContent: 'center' } });
            const listHtml = targets.map(tg => `<div class="swe-batch-confirm-item"><span class="swe-bci-name">${escapeHTML(tg.name)}</span><span class="swe-bci-id">#${escapeHTML(tg.id)}</span></div>`).join('');
            modal.innerHTML = `<div style="background:var(--swe-bg-solid);border:1px solid rgba(248,113,113,0.3);border-radius:var(--swe-radius);padding:22px 26px;width:92%;max-width:420px;box-shadow:var(--swe-shadow)">
                <div class="swe-batch-confirm-head" style="font-size:14px;font-weight:700;color:#f87171;margin-bottom:4px;display:flex;align-items:center;gap:6px">${ICONS.trash} <span>${t('batchRemoveTitle')}</span>
                    <button id="swe-batch-x" class="swe-btn swe-btn-sm swe-mg-close" title="${escapeHTML(t('closeBtn'))} (Esc)">${escapeHTML(t('closeBtn'))}</button></div>
                <div style="font-size:12px;color:var(--swe-text-2);line-height:1.6">${escapeHTML(t('batchRemoveConfirm', { count: targets.length }))}</div>
                <div class="swe-batch-confirm-list">${listHtml}</div>
                <div class="swe-batch-progress" id="swe-batch-progress" style="display:none"></div>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px">
                    <button id="swe-batch-cancel" class="swe-btn" style="background:rgba(255,255,255,0.06)">${t('manageCancel')}</button>
                    <button id="swe-batch-ok" class="swe-btn swe-btn-danger">${t('removeSelected')} (${targets.length})</button>
                </div></div>`;
            document.body.appendChild(modal);
            _batchConfirmModal = modal;
            // v1.7.2: 统一关闭出口（X / Esc / 取消 / 点遮罩）。运行中亦允许关闭浮窗
            //   （移除操作在后台继续，与管理浮窗口径一致），不再「无法关闭」。
            const dismiss = () => {
                if (_batchConfirmEsc) { document.removeEventListener('keydown', _batchConfirmEsc, true); _batchConfirmEsc = null; }
                modal.remove(); _batchConfirmModal = null; resolve(false);
            };
            _batchConfirmEsc = (e) => {
                if (e.key !== 'Escape') return;
                e.stopPropagation(); e.preventDefault();   // 拦截，避免连带关掉底层管理面板
                dismiss();
            };
            document.addEventListener('keydown', _batchConfirmEsc, true);
            modal.querySelector('#swe-batch-x').addEventListener('click', dismiss);
            modal.querySelector('#swe-batch-cancel').addEventListener('click', dismiss);
            modal.querySelector('#swe-batch-ok').addEventListener('click', () => {
                modal.querySelector('#swe-batch-ok').disabled = true;
                modal.querySelector('#swe-batch-cancel').disabled = true;
                modal.querySelector('#swe-batch-progress').style.display = 'block';
                resolve(true); // 由 performBatchRemove 继续移除流程并更新进度
            });
            modal.addEventListener('click', e => { if (e.target === modal) dismiss(); });
        });
    }
    function updateBatchConfirmProgress(done, total, failed) {
        if (!_batchConfirmModal) return;
        const el = _batchConfirmModal.querySelector('#swe-batch-progress');
        if (el) el.textContent = t('batchRemoving', { done, total }) + (failed > 0 ? ' · ' + t('batchRemoveFailed', { failed }) : '');
    }
    function closeBatchConfirm() {
        if (_batchConfirmEsc) { document.removeEventListener('keydown', _batchConfirmEsc, true); _batchConfirmEsc = null; }
        if (_batchConfirmModal) { _batchConfirmModal.remove(); _batchConfirmModal = null; }
    }

    async function performBatchRemove() {
        if (state.batchRemoving) return;
        const selectedIds = Array.from(state.batchSelected);
        if (selectedIds.length === 0) { toast(t('batchEmpty'), 'info'); return; }
        // v1.7.2: 会话令牌预检——缺失时直接提示，不再逐条抛错堆出「N 款移除失败」
        if (!getSessionId()) { toast(t('manageNoSession'), 'error'); return; }
        const idToItem = new Map(state.items.map(it => [String(it.appId), it]));
        const targets = selectedIds.map(id => ({ id, name: (idToItem.get(String(id)) || {}).name || ('App ' + id) }));

        const confirmed = await showBatchRemoveConfirm(targets);
        if (!confirmed) return;

        state.batchRemoving = true;
        let done = 0, failed = 0;
        let firstErr = '';   // v1.7.2: 记录首条失败原因，toast 外显便于诊断
        const okIds = [];
        await runWorkerPool(targets, CONFIG.STEAM_WORKERS, async (tg) => {
            try {
                await steamRateReserve(); // 预留位限速（Steam API 1s 间隔）
                await removeFromWishlist(tg.id);
                okIds.push(tg.id);
            } catch (e) { failed++; if (!firstErr) firstErr = (e && e.message) ? e.message : String(e); }
            done++;
            updateBatchConfirmProgress(done, targets.length, failed);
        });
        // 移除成功项：更新 state.items、选中集、DOM
        if (okIds.length) {
            const okSet = new Set(okIds.map(String));
            state.items = state.items.filter(it => !okSet.has(String(it.appId)));
            state.batchSelected = new Set([...state.batchSelected].filter(id => !okSet.has(String(id))));
            markSearchIndexDirty();  // v1.3.0: 批量移除后重建搜索索引
        }
        state.batchRemoving = false;
        closeBatchConfirm();
        invalidateStats();
        if (okIds.length) toast(t('batchRemoveDone', { done: okIds.length }), 'success');
        if (failed > 0) toast(t('batchRemoveFailed', { failed }) + (firstErr ? '（' + firstErr + '）' : ''), 'error');
        applyFilters();
    }

    // v1.6.0：一键「移除已在库」—— 先核对拥有状态（dynamicstore 一次全量，复用 ensureOwnershipForItems，
    // 失败时逐个回退 appuserdetails，绝不凭未核对数据判定），再把已拥有项全部放入批量选中集，
    // 复用 performBatchRemove 的二次确认弹窗 + 限速移除 + 状态同步链路
    async function removeOwnedQuick() {
        if (state.batchRemoving || state.ownershipChecking) return;
        const unchecked = state.items.filter(it => it._ownedChecked !== true);
        if (unchecked.length > 0) {
            state.ownershipChecking = true;
            updateProgress(0, t('ownershipChecking', { done: 0, total: unchecked.length }));
            try {
                await ensureOwnershipForItems(unchecked, (done, tot) => {
                    updateProgress(Math.round(done / tot * 100), t('ownershipChecking', { done, total: tot }));
                });
            } finally {
                state.ownershipChecking = false;
                setTimeout(hideProgress, 600);
            }
        }
        const ownedIds = state.items
            .filter(it => it._ownedChecked === true && it.owned === true)
            .map(it => String(it.appId));
        if (ownedIds.length === 0) { toast(t('removeOwnedNone'), 'info'); return; }
        state.batchMode = true;
        state.batchSelected = new Set(ownedIds);
        renderActiveTab();
        await performBatchRemove();
    }

    // 价格历史懒加载：为当前可见的游戏项填充价格历史徽章
    async function enrichPriceHistoryForVisible() {
        if (activeTab !== 'wishlist') return;
        const body = document.getElementById('swe-body');
        if (!body) return;
        const slots = body.querySelectorAll('.swe-ph-slot');
        if (!slots.length) return;
        loadPriceHistCache();
        await loadExchangeRates(); // 先确保汇率就绪，避免徽章币种不一致
        // 占位 loading
        slots.forEach(s => { if (!s.dataset.filled) s.innerHTML = `<span class="swe-ph-badge ph-loading">${ICONS.trending}${t('phLoading')}</span>`; });
        const idToItem = new Map(state.filtered.map(it => [String(it.appId), it]));
        const tasks = [];
        slots.forEach(slot => {
            const id = slot.getAttribute('data-appid');
            const item = idToItem.get(String(id));
            if (item) tasks.push({ slot, id, item });
        });
        await runWorkerPool(tasks, CONFIG.PRICEHIST_WORKERS, async (tk) => {
            try {
                const hist = await getPriceHistLow(tk.id);
                const badge = computePriceHistBadge(tk.item, hist);
                tk.slot.dataset.filled = '1';
                // 无史低数据时隐藏标签（不显示 ph-none）
                tk.slot.innerHTML = badge ? priceHistBadgeHtml(badge) : '';
            } catch (e) {
                tk.slot.dataset.filled = '1';
                // 查询失败时也隐藏标签，避免界面冗余
                tk.slot.innerHTML = '';
            }
        });
    }

    // ==================== 游戏中文名获取（参考 steam-friend-manager-1.1.2 fetchGameZhName） ====================
    const SWE_GAME_NAME_KEY = 'swe_game_name_cache';
    // v1.4.17: 改永久缓存 —— 中文名几乎不变，原 30 天 TTL 到期后整批重打 appdetails 只会
    //   撞限流（zh 首跑最多 300 条独立请求）；命中即永久生效，未命中的才进批量队列。
    //   SWE_NAME_CACHE_MAX 是容量护栏（按 ts 淘汰最旧），正常使用远达不到，防无界增长。
    const SWE_NAME_CACHE_MAX = 20000;
    let _sweGameNameCache = null;
    const _sweGameNamePending = new Map();
    // v1.4.17: 批量取名队列 —— 缓存未命中不再逐条打 appdetails（300 条=300 请求、30~90 秒、易 429），
    //   而是攒一个短窗口批量走 GetItems（复用 lbFetchGameNames：50/批分片 + 全局限速 +
    //   CJK 防英文回退 + 回写缓存）。GetItems 整批失败则以空名收场，下次渲染自然重试。
    const _sweNameQueue = new Map();          // appid → [resolve, ...]
    let _sweNameQueueTimer = 0;
    const SWE_NAME_QUEUE_DELAY = 300;         // 攒批窗口：等同屏列表把 appid 都塞进来

    function isZhLocale() { return locale && locale.startsWith('zh'); }

    function sweGameNameCacheLoad() {
        if (_sweGameNameCache !== null) return _sweGameNameCache;
        _sweGameNameCache = {};
        try {
            const raw = _sweGmPersist.mergeRead(SWE_GAME_NAME_KEY, sweStoreRead(SWE_GAME_NAME_KEY));  // v1.7.1: GM + 镜像合并
            if (raw && typeof raw === 'object') _sweGameNameCache = raw;
        } catch (e) {}
        return _sweGameNameCache;
    }

    function sweGameNameCacheSave() {
        try {
            const obj = _sweGameNameCache || {};
            const keys = Object.keys(obj);
            if (keys.length > SWE_NAME_CACHE_MAX) {
                keys.sort((a, b) => (obj[a].ts || 0) - (obj[b].ts || 0));
                for (const k of keys.slice(0, keys.length - SWE_NAME_CACHE_MAX)) delete obj[k];
            }
            _sweGmPersist.gmSet(SWE_GAME_NAME_KEY, obj);  // v1.7.1: 安全写（镜像 + 吞异步拒绝 + 熔断）
        } catch (e) {}
    }

    // v1.4.18: 合并写 —— 索引命中时整屏可能有几百个 appid 同时写缓存，
    //   逐条 sweGameNameCacheSave() 会反复序列化整个 cache（几千条时每次 ~200 KB）。
    //   v1.7.1: 攒 2s 落盘一次（旧 500ms 仍偏频，ScriptCat 消息通道承压）；页面隐藏时 flush 兜底。
    let _sweNameCacheFlushTimer = 0;
    let _sweNameCacheDirty = false;
    function sweNameCacheScheduleSave() {
        _sweNameCacheDirty = true;
        if (_sweNameCacheFlushTimer) return;
        _sweNameCacheFlushTimer = setTimeout(() => {
            _sweNameCacheFlushTimer = 0;
            if (!_sweNameCacheDirty) return;
            _sweNameCacheDirty = false;
            sweGameNameCacheSave();
        }, 2000);
    }
    function sweNameCacheFlushNow() {
        if (_sweNameCacheFlushTimer) { clearTimeout(_sweNameCacheFlushTimer); _sweNameCacheFlushTimer = 0; }
        if (!_sweNameCacheDirty) return;
        _sweNameCacheDirty = false;
        sweGameNameCacheSave();
    }

    // ==================== v1.4.18: 静态中文名索引（namespace 分发，零请求兜底） ====================
    // 来源：steamplus-kit/steam-namespace 的 data/name-cn-index-v1.json —— 由 data-hub 从库里
    //       「确证含 CJK 的 name_cn」导出（2026-10-26 已剔除 8,667 条英文污染）。
    // 用途：中文名在 appdetails / GetItems 拿不到或还没回来时先顶上，且**不消耗任何请求**。
    //       steam 对未做本地化的游戏只回英文名（Balatro/Stardew/Hades 实测），索引里那 4,535 条
    //       中文名正是这类游戏的补位来源。
    // 缺值语义：不在表内 = 「没有确证中文名」，必须回退到 appdetails / 英文名，不能渲染成空。
    const SWE_NAMECN_KEY = 'swe_name_cn_index_v1';
    // v1.18.0：中文名索引实测 0.22MB，改走 IDB。
    const SWE_NAMECN_IDB_KEY = 'swe_kv_name_cn_index';
    const SWE_NAMECN_TTL = 7 * 864e5;
    const SWE_NAMECN_CJK = /[\u3400-\u4dbf\u4e00-\u9fff]/;
    // 用 @main 而不是钉 commit：这是**数据**索引（每天随 hub 同步变化），钉死就等于永远停在
    // 发布当天的 4,535 条；而 lib 类代码才需要钉 commit 保证行为不变。jsDelivr 对分支引用
    // 缓存约 12h，配合 7 天 TTL + digest 比对，实际最坏晚 7 天跟进，对「游戏中文名」足够。
    // v1.4.31 加固：双 base（jsdelivr → raw，2026-11 实测 raw 200 可用）。
    const SWE_NAMECN_URLS = [
        'https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data/name-cn-index-v1.json',
        'https://raw.githubusercontent.com/steamplus-kit/steam-namespace/main/data/name-cn-index-v1.json',
    ];
    const SWE_NAMECN_BACKOFF = 10 * 60 * 1000;  // 失败退避：10 分钟内不重复打网络
    let _nameCnIndex;                  // undefined=未读；null=无；object=有
    let _nameCnIndexPromise = null;
    let _nameCnFailAt = 0;             // v1.4.31: 最近一次全 base 失败时间（会话内退避）

    function nameCnIndexCached() {
        if (_nameCnIndex !== undefined) return _nameCnIndex;
        // v1.18.0：改读 IDB（实测 0.22MB）。
        //   ⚠️ IDB 未就绪时**不能**把 null 固化进 _nameCnIndex —— 旧实现「读不到就当没有」
        //   会让整会话中文名全缺。返回 null 但保持 undefined，下次调用重试。
        try {
            const r = sweBigGet(SWE_NAMECN_KEY, SWE_NAMECN_IDB_KEY);
            if (!r.ready) return null;
            const raw = r.value;
            _nameCnIndex = (raw && raw.names && typeof raw.names === 'object') ? raw : null;
        } catch (e) { _nameCnIndex = null; /* GM/IDB 存储不可用 → 当作没有 */ }
        return _nameCnIndex;
    }

    /** 同步查索引：命中返回中文名，未命中返回 ''（调用方负责回退） */
    function nameCnIndexGet(appid) {
        const idx = nameCnIndexCached();
        if (!idx || !idx.names) return '';
        const v = idx.names[String(appid)];
        return (v && SWE_NAMECN_CJK.test(String(v))) ? String(v) : '';
    }

    /** v1.4.31: 双 base 依次尝试，载荷校验不过视同失败换下一个；全失败 reject */
    function nameCnFetchFromBases(i) {
        if (i >= SWE_NAMECN_URLS.length) return Promise.reject(new Error('SWE_NAMECN_ALL_BASES_FAILED'));
        return gmFetch(SWE_NAMECN_URLS[i], 'json', { anonymous: true })
            .then(json => {
                if (!json || !json.names || !json.count) throw new Error('bad payload');
                return json;
            })
            .catch(e => nameCnFetchFromBases(i + 1));
    }

    /**
     * 加载 / 更新索引：先给本地缓存，过期则后台静默拉取；任何失败都降级到旧值，绝不阻断调用方。
     * 注意：**不把整表灌进 swe_game_name_cache** —— 那会让每次 save 序列化 200 KB+，
     *       索引只做内存查询，命中时按需单条写缓存。
     * v1.4.31 加固：★ 失败不固化 promise —— 旧实现失败后 _nameCnIndexPromise 永远是
     *   catch→cached 的结果，本会话再也不重试（首屏加载失败=中文名全缺一整天）。
     *   现在失败记 _nameCnFailAt 走 10 分钟退避，退避内直接给缓存值，退避过后下次调用重试。
     */
    function nameCnIndexLoad() {
        if (_nameCnIndexPromise) return _nameCnIndexPromise;
        const cached = nameCnIndexCached();
        if (cached && Date.now() - (cached.fetchedAt || 0) < SWE_NAMECN_TTL) {
            _nameCnIndexPromise = Promise.resolve(cached);
            return _nameCnIndexPromise;
        }
        // 退避期内不打网络，直接给缓存（可能为 null，调用方自行回退）。
        // ★ 不固化 promise：固化后即使退避过期，后续调用也永远拿到这份旧结果
        //   （测试 B3 抓住过这个 bug）。
        if (_nameCnFailAt && Date.now() - _nameCnFailAt < SWE_NAMECN_BACKOFF) {
            return Promise.resolve(cached);
        }
        const attempt = nameCnFetchFromBases(0)
            .then(json => {
                // digest 只反映内容（不含生成时间），相同则只刷 fetchedAt，省一次无谓写盘
                if (cached && cached.digest === json.digest) {
                    cached.fetchedAt = Date.now();
                    try { sweBigSet(SWE_NAMECN_KEY, SWE_NAMECN_IDB_KEY, cached); } catch (e) {}
                    return cached;
                }
                const next = {
                    ver: json.ver, count: json.count, digest: json.digest,
                    names: json.names, fetchedAt: Date.now(),
                };
                _nameCnIndex = next;
                try { sweBigSet(SWE_NAMECN_KEY, SWE_NAMECN_IDB_KEY, next); } catch (e) {}
                return next;
            })
            .catch(() => { _nameCnFailAt = Date.now(); return cached; });
        _nameCnIndexPromise = attempt;
        // 结算后检查：没拿到新鲜缓存（失败或载荷不合法）→ 解除固化，退避后可重试
        attempt.then((result) => {
            const nowCached = nameCnIndexCached();
            const fresh = !!(nowCached && nowCached.fetchedAt
                && (Date.now() - nowCached.fetchedAt) < SWE_NAMECN_TTL);
            if (!fresh) _nameCnIndexPromise = null;
            void result;
        });
        return _nameCnIndexPromise;
    }

    function fetchGameZhName(appid) {
        if (!isZhLocale()) return Promise.resolve('');
        const id = String(appid);
        const cache = sweGameNameCacheLoad();
        const cached = cache[id];
        // v1.4.17: 永久缓存命中 —— 不再按 ts 过期
        if (cached && cached.name) {
            // v1.4.18: 缓存里是英文、索引里有中文 → 用索引升级（Steam 未本地化的游戏只回英文）
            if (!SWE_NAMECN_CJK.test(String(cached.name))) {
                const better = nameCnIndexGet(id);
                if (better && better !== cached.name) {
                    cache[id] = { name: better, ts: Date.now() };
                    sweNameCacheScheduleSave();
                    return Promise.resolve(better);
                }
            }
            return Promise.resolve(cached.name);
        }
        // v1.4.18: 索引优先于「攒批队列」—— 命中即零请求返回，不进队列
        const idxName = nameCnIndexGet(id);
        if (idxName) {
            cache[id] = { name: idxName, ts: Date.now() };
            sweNameCacheScheduleSave();
            return Promise.resolve(idxName);
        }
        if (_sweGameNamePending.has(id)) return _sweGameNamePending.get(id);
        const p = new Promise((resolve) => {
            let arr = _sweNameQueue.get(id);
            if (!arr) _sweNameQueue.set(id, (arr = []));
            arr.push(resolve);
            if (!_sweNameQueueTimer) {
                _sweNameQueueTimer = setTimeout(flushSweNameQueue, SWE_NAME_QUEUE_DELAY);
            }
        });
        _sweGameNamePending.set(id, p);
        return p;
    }

    // 攒批冲刷：一个 GetItems 批次补齐本窗口全部未命中名字。任何异常都以空名收场，绝不悬挂调用方。
    async function flushSweNameQueue() {
        _sweNameQueueTimer = 0;
        if (_sweNameQueue.size === 0) return;
        const resolvers = [..._sweNameQueue.entries()];
        _sweNameQueue.clear();
        let map = {};
        try {
            map = await lbFetchGameNames(resolvers.map(([id]) => Number(id))) || {};
        } catch (e) { map = {}; }
        for (const [id, arr] of resolvers) {
            const nm = map[id] || '';
            for (const r of arr) { try { r(nm); } catch (e2) {} }
            _sweGameNamePending.delete(id);
        }
    }

    // 异步加载中文名并更新 DOM 元素（参考 v1.58 faLoadGameZhName）
    // el: 显示游戏名的元素；appid: 游戏ID；originalName: 当前显示的名称
    function loadGameZhName(el, appid, originalName) {
        if (!el || !appid) return;
        fetchGameZhName(appid).then(zhName => {
            if (zhName && zhName !== originalName) {
                el.textContent = zhName;
                el.title = `${zhName} (${originalName})`;
                // 修复：占位名称（App xxxxxx / 空）异步加载到真实中文名后，
                // 清除占位内联样式（灰色斜体），让 CSS 类正式样式生效。
                // 仅对占位名称精确匹配生效，不影响已具备真实名称的元素。
                if (!originalName || originalName === ('App ' + appid)) {
                    el.style.color = '';
                    el.style.fontStyle = '';
                    el.style.fontWeight = '';
                }
            }
        });
    }

    // ==================== 游戏最后更新时间（参考 Steam-Wishlist-Lastupdate.js，从 SteamDB patchnotes 获取） ====================
    const SWE_UPDATE_KEY = 'swe_update_cache_v1';
    const SWE_UPDATE_TTL = 7 * 864e5; // 7 天缓存（游戏更新频率低，减少对 SteamDB 的请求）
    let _sweUpdateCache = null;
    const _sweUpdatePending = new Map(); // appid -> Promise，防重复请求

    function loadUpdateCache() {
        if (_sweUpdateCache !== null) return _sweUpdateCache;
        _sweUpdateCache = {};
        try {
            const raw = GM_getValue(SWE_UPDATE_KEY);
            if (raw && typeof raw === 'object') _sweUpdateCache = raw;
        } catch (e) {}
        return _sweUpdateCache;
    }

    function saveUpdateCache() {
        try { GM_setValue(SWE_UPDATE_KEY, _sweUpdateCache || {}); } catch (e) {}
    }

    function clearUpdateCache() {
        _sweUpdateCache = {};
        try { GM_setValue(SWE_UPDATE_KEY, {}); } catch (e) {}
    }

    // 格式化更新时间：返回 "{date} ({relative})" 格式
    function formatUpdateTime(isoString) {
        const date = new Date(isoString);
        if (isNaN(date.getTime())) return '';
        const now = new Date();
        const diffMs = now - date;
        if (diffMs < 0) return '';
        const diffDays = Math.floor(diffMs / 86400000);
        const datePart = date.toISOString().slice(0, 10);
        let relative;
        if (locale && locale.startsWith('en')) {
            if (diffDays < 30) relative = `${diffDays}d ago`;
            else if (diffDays < 365) relative = `${Math.floor(diffDays / 30)}mo ago`;
            else relative = `${Math.floor(diffDays / 365)}y ago`;
        } else {
            if (diffDays < 30) relative = `${diffDays}天前`;
            else if (diffDays < 365) relative = `${Math.floor(diffDays / 30)}月前`;
            else relative = `${Math.floor(diffDays / 365)}年前`;
        }
        return `${datePart} (${relative})`;
    }

    // 从 SteamDB patchnotes 页面解析最新补丁日期
    function parseSteamDbPatchDate(htmlText) {
        try {
            const doc = new DOMParser().parseFromString(htmlText, 'text/html');
            const row = doc.querySelector('#js-builds tr[data-date]');
            if (row) {
                const ts = parseInt(row.getAttribute('data-date'), 10);
                if (!isNaN(ts)) return new Date(ts * 1000).toISOString();
            }
            // 备用：从 patchnotes 链接中提取日期
            const link = doc.querySelector('#js-builds td a[href*="/patchnotes/"]');
            const timeTd = doc.querySelector('#js-builds td.tabular-nums');
            if (link) {
                const raw = (link.textContent.trim() + ' ' + (timeTd ? timeTd.textContent.trim() : '')).trim();
                if (raw) return raw;
            }
        } catch (e) {}
        return null;
    }

    // 获取单个游戏的更新时间（带缓存 + 防重复）
    function getUpdateInfo(appid) {
        const id = String(appid);
        const cache = loadUpdateCache();
        const cached = cache[id];
        if (cached && cached.iso && Date.now() - (cached.fetchedAt || 0) < SWE_UPDATE_TTL) {
            return Promise.resolve(cached.iso);
        }
        if (_sweUpdatePending.has(id)) return _sweUpdatePending.get(id);
        const p = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: `https://steamdb.info/app/${id}/patchnotes/`,
                headers: { 'Accept': 'text/html,application/xhtml+xml' },
                timeout: 12000,
                onload: (resp) => {
                    _sweUpdatePending.delete(id);
                    if (resp.status !== 200 || !resp.responseText) { resolve(null); return; }
                    const iso = parseSteamDbPatchDate(resp.responseText);
                    if (iso) {
                        cache[id] = { iso, fetchedAt: Date.now() };
                        saveUpdateCache();
                    }
                    resolve(iso || null);
                },
                onerror: () => { _sweUpdatePending.delete(id); resolve(null); },
                ontimeout: () => { _sweUpdatePending.delete(id); resolve(null); },
            });
        });
        _sweUpdatePending.set(id, p);
        return p;
    }

    // 同步获取缓存的更新时间显示文本（无缓存时返回空字符串）
    function getCachedUpdateDisplay(appid) {
        const cache = loadUpdateCache();
        const cached = cache[String(appid)];
        if (cached && cached.iso) return formatUpdateTime(cached.iso);
        return '';
    }

    // 异步获取更新时间显示文本（有缓存直接返回，无缓存后台获取后返回）
    function getUpdateDisplay(appid) {
        const cached = getCachedUpdateDisplay(appid);
        if (cached) return Promise.resolve(cached);
        return getUpdateInfo(appid).then(iso => iso ? formatUpdateTime(iso) : '');
    }

    // 为列表中可见的更新时间占位槽异步填充数据
    async function enrichUpdateInfoForVisible() {
        if (activeTab !== 'wishlist') return;
        const body = document.getElementById('swe-body');
        if (!body) return;
        const slots = body.querySelectorAll('.swe-update-slot');
        if (!slots.length) return;
        const tasks = [];
        slots.forEach(slot => {
            if (slot.dataset.filled) return;
            const id = slot.getAttribute('data-appid');
            if (!id) return;
            tasks.push({ slot, id });
        });
        if (!tasks.length) return;
        // 先用缓存数据快速填充
        tasks.forEach(tk => {
            const cached = getCachedUpdateDisplay(tk.id);
            if (cached) {
                tk.slot.dataset.filled = '1';
                tk.slot.innerHTML = `<span class="swe-update-badge">${ICONS.history}${escapeHTML(cached)}</span>`;
            }
        });
        // 未命中缓存的后台获取
        const uncached = tasks.filter(tk => !tk.slot.dataset.filled);
        await runWorkerPool(uncached, 2, async (tk) => {
            try {
                const display = await getUpdateDisplay(tk.id);
                tk.slot.dataset.filled = '1';
                tk.slot.innerHTML = display
                    ? `<span class="swe-update-badge">${ICONS.history}${escapeHTML(display)}</span>`
                    : '';
            } catch (e) {
                tk.slot.dataset.filled = '1';
                tk.slot.innerHTML = '';
            }
        });
    }

    // ============================================================
    //  SSR 数据提取
    // ============================================================
    // ============================================================
    //  v1.15.0 SSR 载荷改为从「原始 HTML 响应」解析
    //
    //  2026-12-07 实测（Edge / 愿望单 1408 项）：
    //   · `#valve-ssr-data` 节点**在 React 水合后被移除** —— 实时 DOM 里查不到，
    //     window.SSR / __SSR 也不存在，所以既有的 parseSSRQueryData() 三条路径全部落空；
    //   · 旧分页接口 `wishlistdata/?p=N` 已下线：对 /id/<vanity>/ 与 /profiles/<id>/ 一律
    //     返回 1.38MB 的 SPA HTML（`<!DOCTYPE html>`），不再是 JSON；
    //   · 真正的数据在**原始 HTML 响应**里：#valve-ssr-data → renderContext.queryData
    //     （多重转义 JSON 字符串）→ queries[]，其中
    //       queries[7] = ["WishlistSortedFiltered", <steamid>, 0, {}, null] → state.data.items（1408 条）
    //       queries[1] = ["wishlistitemcount", …]
    //       queries[8] = ["wishlistcategories", …]
    //       以及前 20 个 appid 的 ["StoreItem","app_<id>","default_info|include_*|top_tags"]
    //     —— 这些 key 既有 extractFromQueries() 全都认识，所以只需把 payload 拿到手。
    //  切片标记：测试从这里取纯逻辑（见 test/test-ssr-html-source-1.15.0.js）
    // ============================================================
    // SWE_SSR_HTML_PURE_BEGIN
    /** 反复 JSON.parse 字符串直到拿到非字符串（queryData 是多重转义的，最多解 max 层） */
    function deepParseJson(value, max) {
        let cur = value;
        const limit = Number(max) > 0 ? Number(max) : 6;
        for (let i = 0; i < limit; i++) {
            if (typeof cur !== 'string') break;
            let next;
            try { next = JSON.parse(cur); } catch (e) { break; }
            if (next === cur) break;
            cur = next;
        }
        return cur;
    }
    /** 从愿望单页的原始 HTML 里取出 React-Query 脱水缓存的 queries 数组；拿不到返回 null */
    function parseSsrQueriesFromHtml(html) {
        if (typeof html !== 'string' || html.length === 0) return null;
        const m = html.match(/<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/i);
        if (!m || !m[1]) return null;
        let ssr = null;
        try { ssr = JSON.parse(m[1]); } catch (e) { return null; }
        if (!ssr || typeof ssr !== 'object') return null;
        const pick = (v) => {
            const qd = deepParseJson(v);
            return qd && Array.isArray(qd.queries) ? qd.queries : null;
        };
        // 实测路径：renderContext.queryData
        if (ssr.renderContext && ssr.renderContext.queryData != null) {
            const fromCtx = pick(ssr.renderContext.queryData);
            if (fromCtx) return fromCtx;
        }
        // 兼容旧形态：loaderData[i].queryData
        if (Array.isArray(ssr.loaderData)) {
            for (const raw of ssr.loaderData) {
                const item = deepParseJson(raw);
                if (!item || typeof item !== 'object') continue;
                const q = pick(item.queryData);
                if (q) return q;
            }
        }
        return null;
    }
    /**
     * 页面愿望单的归属判定（v1.15.1）。
     * dynamicstore 的 rgWishlist **永远是登录账号自己的愿望单**，所以兜底只能用在
     * 「页面主人 == 登录账号」时 —— 否则在别人的愿望单页上会静默显示成自己的数据。
     * 两个 id 都从原始 HTML 取：登录账号在未转义的 UserConfig.steamid，
     * 页面主人在 queryKey 里（转义形式，故正则容忍反斜杠）。
     */
    function parseWishlistOwnership(html) {
        const out = { me: '', owner: '', isOwn: false };
        if (typeof html !== 'string' || html.length === 0) return out;
        const me = (html.match(/"UserConfig"\s*:\s*\{[^}]*?"steamid"\s*:\s*"(\d{17})"/) || [])[1] || '';
        const owner = (html.match(/WishlistSortedFiltered\\?"\s*,\s*\\?"(\d{17})/) || [])[1]
            || (html.match(/wishlistitemcount\\?"\s*,\s*\\?"(\d{17})/) || [])[1]
            || '';
        out.me = me;
        out.owner = owner;
        // 任一 id 认不出来就**不用**兜底：宁可「暂无数据」，也不能显示成别人的数据
        out.isOwn = !!(me && owner && me === owner);
        return out;
    }
    // SWE_SSR_HTML_PURE_END
    let _lastWishlistHtml = '';
    /** 同源抓当前愿望单页 HTML 取 SSR queries（实时 DOM 的节点已被水合移除，只能从响应文本拿） */
    async function fetchSsrQueriesFromHtml() {
        try {
            const resp = await fetch(location.href, { credentials: 'include', cache: 'no-store' });
            if (!resp.ok) return null;
            const html = await resp.text();
            _lastWishlistHtml = html; // 兜底归属判定要用
            return parseSsrQueriesFromHtml(html);
        } catch (e) {
            console.warn('[SWE] fetch SSR html failed:', e);
            return null;
        }
    }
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
        const categoryNames = {}; // v1.1.0: 用户自定义愿望单类别 ID -> 名称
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
            // v1.1.3: 提取用户自定义愿望单类别名称（SSR query key: WishlistCategories / WishlistUserCategories / WishlistUserCategoryList / WishlistCategoryList / UserCategories）
            // v1.8.1: 新版愿望单 SSR 的 key 是小写 `wishlistcategories`（数据 [{id,name,cItems}]），补进白名单
            // Steam WebAPI 响应统一包一层 response 字段：{ response: { categories: [...] } }
            // 同时兼容扁平结构：{ categories: [...] } / [...] 直接数组
            const catQKey = qKey[0];
            const isCatQuery = String(catQKey).toLowerCase() === 'wishlistcategories'
                || catQKey === 'WishlistCategories' || catQKey === 'WishlistUserCategories'
                || catQKey === 'WishlistUserCategoryList' || catQKey === 'WishlistCategoryList'
                || catQKey === 'UserCategories' || catQKey === 'WishlistCategoryData';
            if (isCatQuery && data) {
                const dUnwrap = (data && typeof data === 'object' && data.response && typeof data.response === 'object') ? data.response : data;
                const cats = Array.isArray(dUnwrap.categories) ? dUnwrap.categories
                    : (Array.isArray(dUnwrap.wishlist_categories) ? dUnwrap.wishlist_categories
                        : (Array.isArray(dUnwrap) ? dUnwrap : []));
                for (const c of cats) {
                    if (!c || typeof c !== 'object') continue;
                    const id = c.categoryid ?? c.category_id ?? c.id;
                    const name = c.category_name ?? c.name ?? c.label ?? c.display_name;
                    if (id != null && name) categoryNames[String(id)] = String(name);
                }
                // 兼容 { id: name } 或 { id: {category_name} } 映射
                if (!Array.isArray(dUnwrap) && typeof dUnwrap === 'object' && !dUnwrap.categories && !dUnwrap.wishlist_categories) {
                    for (const [k, v] of Object.entries(dUnwrap)) {
                        if (k === 'success' || k === 'success_partial' || k === 'servernow') continue; // 跳过状态字段
                        if (typeof v === 'string' && v) categoryNames[String(k)] = v;
                        else if (v && typeof v === 'object') {
                            const name = v.category_name ?? v.name ?? v.label;
                            if (name) categoryNames[String(k)] = String(name);
                        }
                    }
                }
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
        return { entries: uniqueEntries, tagNameMap, storeItemCache, categoryNames, steamId: steamIdLocal, source: 'SSR' };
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

    // ============================================================
    //  v1.18.0 大对象 KV 库（GM → IndexedDB）
    //  背景：ScriptCat 的 pageLoad 响应会把「该页所有匹配脚本的 code + resource +
    //    全部 GM 值」打包进一条 chrome.runtime.sendMessage，超过 64MiB 整批注入失败
    //    （doThrow: serviceWorker/runtime/pageLoad），同页所有脚本一个都不注入。
    //    实测本脚本 GM 值 3.60MB，其中 region 比价 1.50MB + 好友排行 1.22MB 占 75%。
    //  对策：可再生的大缓存只落 IDB，GM 侧读到旧值后立即清空。
    //  ⚠️ 与上面的愿望单条目库（keyPath:'fp'，一次写上千行）分开：那个是行式表，
    //     这里要的是「整键换值」的 KV，混用会让每次写都重排整表。
    //  ⚠️ 读路径必须先 loadAll（内存镜像），否则 get 恒回退到 fallback；
    //     未就绪时返回 {ready:false}，调用方不得据此写回（否则空表会覆盖已落盘数据）。
    // ============================================================
    const SWE_KV_DB = 'swe_kv';
    const SWE_KV_STORE = 'kv';
    const _sweKv = (function () {
        let _db = null;
        const _mem = {};
        let _loaded = false;
        let _opening = null;
        function open() {
            if (_db) return Promise.resolve(_db);
            if (_opening) return _opening;
            _opening = new Promise((resolve) => {
                let req;
                try { req = indexedDB.open(SWE_KV_DB, 1); }
                catch (e) { _opening = null; resolve(null); return; }
                req.onerror = () => { _opening = null; resolve(null); };
                req.onblocked = () => { _opening = null; resolve(null); };
                req.onsuccess = () => {
                    const db = req.result;
                    // 按 origin 共享：别的脚本可能用不带版本号的 open 建出零 store 的空库，
                    // 那样 transaction('kv') 会永远抛 NotFoundError。缺 store 就当不可用。
                    let ok = false;
                    try { ok = db.objectStoreNames.contains(SWE_KV_STORE); } catch (e) { ok = false; }
                    _db = ok ? db : null;
                    _opening = null;
                    resolve(_db);
                };
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(SWE_KV_STORE)) db.createObjectStore(SWE_KV_STORE);
                };
            });
            return _opening;
        }
        function loadAll() {
            if (_loaded) return Promise.resolve(_mem);
            return open().then(db => {
                if (!db) { _loaded = true; return _mem; }
                return new Promise(resolve => {
                    try {
                        const tx = db.transaction(SWE_KV_STORE, 'readonly');
                        const req = tx.objectStore(SWE_KV_STORE).openCursor();
                        req.onsuccess = () => {
                            const c = req.result;
                            if (c) {
                                // 磁盘游标不得覆盖本会话已写入的新值
                                if (_mem[c.key] === undefined) _mem[c.key] = c.value;
                                c.continue();
                            } else { _loaded = true; resolve(_mem); }
                        };
                        req.onerror = () => { _loaded = true; resolve(_mem); };
                    } catch (e) { _loaded = true; resolve(_mem); }
                });
            }).catch(() => { _loaded = true; return _mem; });
        }
        function get(key, fallback) { return _mem[key] !== undefined ? _mem[key] : fallback; }
        function set(key, val) {
            _mem[key] = val;
            return open().then(db => {
                if (!db) return false;
                return new Promise(resolve => {
                    try {
                        const tx = db.transaction(SWE_KV_STORE, 'readwrite');
                        tx.objectStore(SWE_KV_STORE).put(val, key);
                        tx.oncomplete = () => resolve(true);
                        tx.onerror = () => resolve(false);
                        tx.onabort = () => resolve(false);
                    } catch (e) { resolve(false); }
                });
            }).catch(() => false);
        }
        function remove(key) {
            delete _mem[key];
            return open().then(db => {
                if (!db) return false;
                return new Promise(resolve => {
                    try {
                        const tx = db.transaction(SWE_KV_STORE, 'readwrite');
                        tx.objectStore(SWE_KV_STORE).delete(key);
                        tx.oncomplete = () => resolve(true);
                        tx.onerror = () => resolve(false);
                        tx.onabort = () => resolve(false);
                    } catch (e) { resolve(false); }
                });
            }).catch(() => false);
        }
        return { loadAll, get, set, remove, isLoaded: () => _loaded };
    })();

    /** IDB 是否已 loadAll（内存镜像可用） */
    function sweKvReady() {
        try { return _sweKv.isLoaded(); } catch (e) { return false; }
    }
    /**
     * IDB 层是否**根本不存在**（vm 切片测试环境 / indexedDB 被禁用）。
     * 与「存在但还没 loadAll」区分开：前者回落 GM 是对的（没有别的地方可放），
     * 后者必须**拒写** —— 否则空表会覆盖掉 IDB 里已落盘的历史数据。
     * ⚠️ 用 typeof 探测而不是直接引用：测试按区块切片跑，切片里可能连 _sweKv 都没有，
     *   裸引用会抛 ReferenceError 而不是返回 false。
     */
    function sweKvAbsent() {
        try {
            return typeof _sweKv === 'undefined' || typeof indexedDB === 'undefined';
        } catch (e) { return true; }
    }

    /**
     * 大对象读：IDB 优先，GM 只作一次性迁移回读；两边都读到后立即清空 GM。
     * IDB 层根本不存在时回落 GM（切片测试 / indexedDB 被禁），保持旧行为。
     * @returns {{ready:boolean, value:*}} ready=false 表示 IDB 存在但未 loadAll，调用方不得写回
     */
    function sweBigGet(gmKey, idbKey) {
        if (!sweKvReady()) {
            if (!sweKvAbsent()) return { ready: false, value: null };
            let legacy = null;
            try { legacy = GM_getValue(gmKey, null); } catch (e) { legacy = null; }
            return { ready: true, value: (legacy === '' ? null : legacy) };
        }
        let v;
        try { v = _sweKv.get(idbKey, undefined); } catch (e) { v = undefined; }
        if (v !== undefined && v !== null) {
            // 已有 IDB 值也要清旧 GM：否则 pageLoad 仍会携带历史大对象
            try { GM_setValue(gmKey, null); } catch (e) { /* ignore */ }
            return { ready: true, value: v };
        }
        let raw = null;
        try { raw = GM_getValue(gmKey, null); } catch (e) { raw = null; }
        if (raw == null || raw === '') return { ready: true, value: null };
        try { _sweKv.set(idbKey, raw); } catch (e) { /* ignore */ }
        try { GM_setValue(gmKey, null); } catch (e) { /* ignore */ }
        return { ready: true, value: raw };
    }

    /**
     * 大对象写：优先只落 IDB 并清空 GM。
     * - IDB 层**根本不存在**（切片测试 / indexedDB 被禁）→ 回落写 GM，数据不丢；
     * - IDB 存在但**尚未 loadAll** → 拒写并返回 false。读侧此时会拿到 ready:false，
     *   调用方本就不该写；万一写了，空表会覆盖 IDB 里已落盘的历史数据。
     * @returns {boolean} 是否写成功
     */
    function sweBigSet(gmKey, idbKey, value) {
        if (sweKvReady()) {
            let ok = false;
            try { ok = !!_sweKv.set(idbKey, value); } catch (e) { ok = false; }
            if (ok) {
                try { GM_setValue(gmKey, null); } catch (e) { /* ignore */ }
                return true;
            }
        }
        if (!sweKvAbsent()) return false;   // 层在、只是没就绪 → 拒写，防覆盖
        try { GM_setValue(gmKey, value); return true; } catch (e) { return false; }
    }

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

    // ============================================================
    //  缓存导出 / 导入（v1.8.0：换浏览器 / 清缓存前的本地迁移）
    //  备份 = 愿望单条目缓存（IndexedDB + 指纹/元数据）+ 脚本自有 GM 缓存。
    //  刻意不导出 API Key、界面设置等敏感项；导入侧按白名单二次过滤。
    // ============================================================
    const SWE_CACHE_BACKUP_FORMAT = 'swe-wishlist-cache-backup';
    const SWE_CACHE_BACKUP_SCHEMA = 1;

    /** 参与备份的 GM 缓存键（运行时求值，允许引用文件后段声明的键常量） */
    function sweBackupGmKeys() {
        return [
            SWE_PRICEHIST_KEY, SWE_FULLPH_KEY, SWE_UALOW_KEY, SWE_BUNDLE_KEY,
            SWE_OWNERSHIP_KEY, SWE_OWNED_APPS_KEY, SWE_ITAD_ID_KEY,
            SWE_FX_KEY, SWE_FX_SNAP_KEY,
            SWE_GAME_NAME_KEY, SWE_NAMECN_KEY, SWE_UPDATE_KEY, AAA_GM_KEY,
            SWE_CATNAMES_KEY, SWE_COVER_URL_KEY, RC_CACHE_KEY, LB_CACHE_KEY,
        ];
    }

    // v1.18.0：已迁到 IDB 的大键 —— 备份仍按**原 GM 键名**导出/导入，
    //   这样旧备份包能继续导入，新包也能给旧版本用（向后兼容）。
    //   ⚠️ 这里刻意用**字面量键名**而不是引用 RC_CACHE_IDB_KEY 等常量：
    //     ① 那些常量声明在本文件更靠后的位置（9000+ / 13000+ 行），对象字面量会 TDZ 打死整个 IIFE；
    //     ② 备份区块被 test-cache-backup-1.8.0.js 用 vm 切片单独跑，切片只注入 GM 键常量，
    //        引用 IDB 常量会让切片抛 ReferenceError。字面量两边都安全。
    const SWE_BIG_KEY_IDB_MAP = {
        swe_region_cmp_cache_v2: 'swe_kv_region_cmp_cache',
        swe_friends_wishlist_rank: 'swe_kv_friends_wishlist_rank',
        swe_bundle_index_v1: 'swe_kv_bundle_index',
        swe_fullph_cache: 'swe_kv_fullph_cache',
        swe_name_cn_index_v1: 'swe_kv_name_cn_index',
    };
    /** 大对象读写层是否可用（vm 切片 / IDB 不可用时为 false，自动回落 GM） */
    function sweBigAvailable() {
        return typeof sweBigGet === 'function' && typeof sweBigSet === 'function'
            && typeof sweKvReady === 'function' && sweKvReady();
    }

    function sweBackupCollectGm() {
        const out = {};
        const bigOn = sweBigAvailable();
        for (const key of sweBackupGmKeys()) {
            try {
                // 大键优先读 IDB（GM 侧迁移后已清空，直读 GM 会静默导出空值）
                const idbKey = bigOn ? SWE_BIG_KEY_IDB_MAP[key] : null;
                let val;
                if (idbKey) {
                    const r = sweBigGet(key, idbKey);
                    val = r.ready ? r.value : undefined;
                } else {
                    val = GM_getValue(key, undefined);
                }
                if (val !== undefined && val !== null) out[key] = val;
            } catch (e) { /* 单键失败不影响整体备份 */ }
        }
        return out;
    }

    async function sweBackupCollectWishlist() {
        let version = '';
        let meta = null;
        let fpList = [];
        try { version = localStorage.getItem(CACHE_KEYS.VERSION) || ''; } catch (e) { /* ignore */ }
        try { meta = JSON.parse(localStorage.getItem(CACHE_KEYS.META) || 'null'); } catch (e) { meta = null; }
        try { const parsed = JSON.parse(localStorage.getItem(CACHE_KEYS.FP) || '[]'); if (Array.isArray(parsed)) fpList = parsed; } catch (e) { fpList = []; }
        const db = await openCacheDB();
        const rows = await new Promise((resolve, reject) => {
            const tx = db.transaction(DB_STORE, 'readonly');
            const req = tx.objectStore(DB_STORE).getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
        });
        const byFp = new Map();
        for (const row of rows) if (row && typeof row.fp === 'string' && row.item) byFp.set(row.fp, row.item);
        const items = [];
        for (const fp of fpList) { const item = byFp.get(fp); if (item) items.push(item); }
        // 指纹列表缺失 / 版本失配时退化为导出全部存量行，避免导出一个空包
        if (items.length === 0 && rows.length > 0) {
            for (const row of rows) if (row && row.item) items.push(row.item);
        }
        return { version, meta, items };
    }

    async function sweBuildCacheBackup() {
        const wishlist = await sweBackupCollectWishlist();
        const gm = sweBackupCollectGm();
        const gmKeyCount = Object.keys(gm).length;
        if (wishlist.items.length === 0 && gmKeyCount === 0) throw new Error(t('cacheExportEmpty'));
        return {
            manifest: {
                format: SWE_CACHE_BACKUP_FORMAT,
                schema: SWE_CACHE_BACKUP_SCHEMA,
                plugin: 'steam-wishlist-sidebar',
                pluginVersion: _v,
                cacheVersion: CONFIG.CACHE_VERSION,
                exportedAt: new Date().toISOString(),
                steamId: steamId || '',
                origin: location.hostname,
                wishlistCount: wishlist.items.length,
                gmKeyCount,
            },
            wishlist,
            gm,
        };
    }

    function sweValidateCacheBackup(parsed) {
        if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'invalid' };
        const m = parsed.manifest;
        if (!m || m.format !== SWE_CACHE_BACKUP_FORMAT) return { ok: false, error: 'format' };
        if (Number(m.schema) > SWE_CACHE_BACKUP_SCHEMA) return { ok: false, error: 'schema' };
        const w = parsed.wishlist;
        if (w && (!Array.isArray(w.items))) return { ok: false, error: 'payload' };
        if (!w && (!parsed.gm || typeof parsed.gm !== 'object')) return { ok: false, error: 'payload' };
        return { ok: true };
    }

    /** 校验并重建 IDB 行；返回 [{fp, item}]（去重、补指纹、丢弃无 appId 的脏条目） */
    function sweNormalizeBackupItems(items) {
        const rows = [];
        const seen = new Set();
        for (const raw of Array.isArray(items) ? items : []) {
            if (!raw || typeof raw !== 'object') continue;
            const appId = Number(raw.appId ?? raw.appid);
            if (!Number.isFinite(appId) || appId <= 0) continue;
            if (!Number.isFinite(Number(raw.appId))) raw.appId = appId;
            const fp = typeof raw._fp === 'string' && raw._fp
                ? raw._fp
                : hashFingerprint({ appid: appId, date_added: raw.addedTimestamp, priority: raw.priority, category_ids: raw.categoryIds });
            if (seen.has(fp)) continue;
            seen.add(fp);
            raw._fp = fp;
            rows.push({ fp, item: raw });
        }
        return rows;
    }

    async function sweImportWishlistCache(wishlist) {
        const rows = sweNormalizeBackupItems(wishlist && wishlist.items);
        if (rows.length === 0) throw new Error(t('cacheImportNoItems'));
        const db = await openCacheDB();
        const tx = db.transaction(DB_STORE, 'readwrite');
        const store = tx.objectStore(DB_STORE);
        store.clear();
        for (const row of rows) store.put(row);
        await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
        localStorage.setItem(CACHE_KEYS.FP, JSON.stringify(rows.map(r => r.fp)));
        // 迁移后 TTL 从导入时刻起算：旧备份若按原 ts 判定会立刻过期，等于白导
        localStorage.setItem(CACHE_KEYS.META, JSON.stringify({ ts: Date.now(), total: rows.length, version: CONFIG.CACHE_VERSION }));
        localStorage.setItem(CACHE_KEYS.VERSION, CONFIG.CACHE_VERSION);
        return rows.length;
    }

    function sweImportBackupGm(gm) {
        const allowed = new Set(sweBackupGmKeys());
        const bigOn = sweBigAvailable();
        let ok = 0, fail = 0;
        for (const key of Object.keys(gm || {})) {
            if (!allowed.has(key)) continue;   // 白名单外（API Key / 设置）一律不写
            try {
                // v1.18.0：大键写回 IDB（导入后不能重回 GM，否则又把 pageLoad 载荷撑大）
                const idbKey = bigOn ? SWE_BIG_KEY_IDB_MAP[key] : null;
                if (idbKey) {
                    if (sweBigSet(key, idbKey, gm[key])) ok++; else fail++;
                } else {
                    GM_setValue(key, gm[key]); ok++;
                }
            } catch (e) { fail++; }
        }
        return { ok, fail };
    }

    async function sweExportCacheBackupToFile() {
        const payload = await sweBuildCacheBackup();
        const name = `swe-cache-${steamId || 'unknown'}-${new Date().toISOString().slice(0, 10)}.json`;
        downloadBlob(JSON.stringify(payload, null, 2), name, 'application/json');
        return payload.manifest;
    }

    async function sweImportCacheBackup(parsed) {
        const check = sweValidateCacheBackup(parsed);
        if (!check.ok) throw new Error(t('cacheImportInvalid'));
        const m = parsed.manifest;
        const hasWishlist = !!(parsed.wishlist && Array.isArray(parsed.wishlist.items) && parsed.wishlist.items.length > 0);
        const hasGm = !!(parsed.gm && Object.keys(parsed.gm).length > 0);
        if (!hasWishlist && !hasGm) throw new Error(t('cacheImportNoItems'));
        if (!confirm(t('cacheImportConfirm'))) return { cancelled: true };
        if (m.steamId && steamId && String(m.steamId) !== String(steamId)) {
            if (!confirm(t('cacheImportAccountMismatch', { from: m.steamId, to: steamId }))) return { cancelled: true };
        }
        const srcVer = parsed.wishlist && parsed.wishlist.version;
        if (srcVer && srcVer !== CONFIG.CACHE_VERSION) {
            if (!confirm(t('cacheImportVersionMismatch', { from: srcVer, to: CONFIG.CACHE_VERSION }))) return { cancelled: true };
        }
        const items = hasWishlist ? await sweImportWishlistCache(parsed.wishlist) : 0;
        const gm = sweImportBackupGm(parsed.gm);
        return { cancelled: false, items, gm };
    }

    // v1.1.0：清除愿望单增强相关 GM 缓存（价格历史/拥有状态/汇率）
    function clearEnhancementCaches() {
        try {
            GM_setValue(SWE_PRICEHIST_KEY, {});
            // v1.18.0：完整价格历史已迁 IDB，清 GM + 删 IDB 两边都要清
            GM_setValue(SWE_FULLPH_KEY, null);
            try { _sweKv.remove(SWE_FULLPH_IDB_KEY); } catch (e) { /* ignore */ }
            GM_setValue(SWE_OWNERSHIP_KEY, {});
            GM_setValue(SWE_OWNED_APPS_KEY, null); // v1.1.0：清除 dynamicstore 批量拥有列表缓存
            GM_setValue(SWE_FX_KEY, null);
            GM_setValue(SWE_FX_SNAP_KEY, null); // v1.4.24：无 TTL 汇率快照一并清掉
            // v1.1.9：清除封面 URL 持久化缓存（用户重置时一并清掉）
            clearCoverUrlPersisted();
            // v1.3.3：清除最后更新时间缓存
            clearUpdateCache();
            state.priceHistCache = {};
            state.fullPhCache = {}; // v1.2.0：清除完整价格历史内存缓存
            state.fxRates = null;
            state.fxLoadedAt = 0;
            state.ownershipChecked = false;
            // v1.19.0：标签缓存（可再生）一并清掉
            try { clearTagCache(); } catch (e) { /* ignore */ }
        } catch (e) { console.warn('[SWE] clear enhancement cache failed:', e); }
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
        let discountEndTs = 0; // v1.10.0 折扣截止（毫秒）；0 = 无活动折扣

        if (defaultInfo?.best_purchase_option) {
            const bpo = defaultInfo.best_purchase_option;
            finalPrice = (Number(bpo.final_price_in_cents) || 0) / 100;
            originalPrice = (Number(bpo.original_price_in_cents) || 0) / 100;
            if (originalPrice === 0) originalPrice = finalPrice;
            discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
            formattedPrice = bpo.formatted_final_price || '';
            formattedOrigPrice = bpo.formatted_original_price || '';
            onSale = !!bpo.active_discounts?.length || discountPct > 0;
            discountEndTs = discountEndEarliest(bpo.active_discounts);
        }
        const isFree = defaultInfo?.best_purchase_option ? (finalPrice === 0 && discountPct === 0) : (defaultInfo?.is_free || false);
        const isEarlyAccess = release?.is_early_access || false;
        const releaseDateTimestamp = release?.steam_release_date || 0;
        // v1.0.8: default_info.is_coming_soon 是权威字段（实测：未发售=true，已发售无此键），优先于时间戳推断
        let isComingSoon = defaultInfo?.is_coming_soon === true;
        let releaseDate = '';
        if (releaseDateTimestamp > 0) {
            const d = new Date(releaseDateTimestamp * 1000);
            releaseDate = d.toISOString().slice(0, 10);
            if (!isComingSoon && d.getTime() > Date.now()) isComingSoon = true;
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
            discountEndTs, // v1.10.0
            reviewScore, reviewPercent, reviewCount,
            isFree, isEarlyAccess, isComingSoon, releaseDate, type, tags, platforms: plat,
            deckCompat, capsule, categoryIds, categoryNames: [],
            storeUrl: `https://store.steampowered.com/app/${appId}/`,
            // v1.0.8: default_info 存在即代表发售状态已知（is_coming_soon 缺省=已发售）
            _fp: hashFingerprint(entry), _storeSubs: storeData || null, _releaseKnown: !!defaultInfo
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
            discountEndTs: 0, // v1.10.0
            reviewScore: '', reviewPercent: 0, reviewCount: 0,
            isFree: false, isEarlyAccess: false, isComingSoon: false,
            releaseDate: '', type: 'game', tags: [],
            platforms: { windows: false, mac: false, linux: false },
            deckCompat: '', capsule: '', categoryIds, categoryNames: [],
            storeUrl: `https://store.steampowered.com/app/${appId}/`,
            _fp: hashFingerprint(entry), _storeSubs: null, _releaseKnown: false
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
        syncProgressExtras();
    }
    function hideProgress() {
        const overlay = document.getElementById('swe-progress-overlay');
        if (overlay) overlay.classList.remove('show');
    }
    // v1.10.0：整体「已加载 m/n」+ 取消按钮（借鉴 Steam Wishlist Enhancer 的进度胶囊）
    //   · 分母只在条目已入 state 后才显示 —— 总数未就绪时显示分母会闪一个错误数字；
    //   · 现有文案是分阶段的（「正在补充详情 x/y」），缺一个跨阶段不变的总量口径；
    //   · 区比价等非加载流程也会调 updateProgress，因此全部附加元素都跟着 state.loading 门控。
    let _progressCountAt = 0;
    let _progressCountCache = null;
    function progressOverallCounts() {
        const total = state.items.length;
        if (!total) return null;
        const now = Date.now();
        // appdetails 逐条阶段每条都调 updateProgress，O(n) 统计做 200ms 节流
        if (_progressCountCache && now - _progressCountAt < 200) return _progressCountCache;
        _progressCountAt = now;
        _progressCountCache = { done: total - enrichPendingCount(), total };
        return _progressCountCache;
    }
    function syncProgressExtras() {
        const loading = !!state.loading;
        const cancelBtn = document.getElementById('swe-progress-cancel');
        if (cancelBtn) {
            cancelBtn.style.display = loading ? '' : 'none';
            if (!loading) cancelBtn.disabled = false;
        }
        const countEl = document.getElementById('swe-progress-count');
        if (countEl) {
            const counts = loading ? progressOverallCounts() : null;
            if (!counts) { countEl.textContent = ''; countEl.style.display = 'none'; }
            else { countEl.textContent = t('progressOverall', counts); countEl.style.display = ''; }
        }
    }
    /** 取消加载：置 stopLoading —— 分页 / GetItems / appdetails 六处循环本来就在检查它，只是没人置 true */
    function requestStopLoading() {
        if (!state.loading || stopLoading) return;
        stopLoading = true;
        const btn = document.getElementById('swe-progress-cancel');
        if (btn) btn.disabled = true;
        const text = document.querySelector('#swe-progress-overlay .swe-progress-text');
        if (text) text.textContent = t('loadCancelling');
    }

    // ============================================================
    //  v1.7.0 加载体验：渐进渲染 + 骨架屏
    //  旧版 state.items 直到「补充详情」全部结束才首次赋值，富集期间
    //  所有标签页都是「暂无数据」空态（整屏空白）。现在：
    //   ① 条目就绪即入 state（含占位条目），愿望单列表立即可浏览；
    //   ② 富集各阶段就地改条目 + 节流局部重渲（保留滚动位置/搜索焦点/页码）；
    //   ③ 概览/分析/趋势在富集完成前显示骨架屏加载中空态，不显示误导性全零统计；
    //   ④ 动态/排行榜等独立数据标签不受影响，全程可浏览。
    // ============================================================
    // 尚未补全详情的条目数（占位名 / 无价格且非免费非未发售 / 发售状态未知）
    function enrichPendingCount() {
        const cov = enrichCoverage(state.items);
        return cov.total - cov.core;
    }
    // ============================================================
    //  v1.14.0 数据就绪口径 + 逐块放行
    //
    //  旧版是「还有任何一条没补全 → 概览/分析/趋势整页骨架」。只要有一个条目卡在
    //  appdetails 限流（单 worker + 1.5s 限速 + 429 退避 60s×2），统计页就永远黑屏，
    //  用户等十分钟也用不上。现在改成三件事：
    //   ① 按**维度**统计覆盖度（名称 / 价格 / 发售状态 / 评分），而不是「全有或全无」；
    //   ② 每个 KPI / 图表按自己需要的维度单独放行：覆盖度够就出真实数据，不够才出同形状骨架，
    //      后台补充过程中逐块实时刷新；
    //   ③ 整页骨架只在「一条数据都没有」时出现。
    //  切片标记：测试从这里取纯逻辑（见 test/test-progressive-stats-1.14.0.js）
    // ============================================================
    // SWE_READY_PURE_BEGIN
    /** 单条目的维度就绪标记；core = 名称/价格/发售状态三项都齐 */
    function itemReadyFlags(item) {
        if (!item) return { name: false, price: false, release: false, review: false, core: false };
        const name = !String(item.name || '').startsWith('App ');
        // 有标价 / 免费 / 未发售 都算「价格维度已定」——未发售本来就没有价
        const price = !!(item.formattedPrice || item.isFree || item.isComingSoon);
        const release = item._releaseKnown === true;
        const review = Number(item.reviewPercent) > 0 || !!item.reviewScore;
        return { name: name, price: price, release: release, review: review, core: name && price && release };
    }
    /** 整批条目的维度覆盖度 */
    function enrichCoverage(items) {
        const cov = { total: 0, name: 0, price: 0, release: 0, review: 0, core: 0 };
        for (const it of Array.isArray(items) ? items : []) {
            if (!it) continue;
            cov.total++;
            const f = itemReadyFlags(it);
            if (f.name) cov.name++;
            if (f.price) cov.price++;
            if (f.release) cov.release++;
            if (f.review) cov.review++;
            if (f.core) cov.core++;
        }
        return cov;
    }
    /**
     * 块级放行判定：覆盖率 ≥ ratio 即可用。
     * 小样本（total ≤ minAbs）要求全齐 —— 4 条里缺 1 条就是 75%，按比例放行会给出明显失真的统计。
     */
    function blockReady(cov, need, opts) {
        const o = opts || {};
        const ratio = Number(o.ratio) > 0 ? Number(o.ratio) : 0.85;
        const minAbs = Number(o.minAbs) >= 0 ? Number(o.minAbs) : 20;
        const total = Number(cov && cov.total) || 0;
        const have = Number(cov && cov[need]) || 0;
        if (!total) return false;
        if (total <= minAbs) return have >= total;
        return have / total >= ratio;
    }
    // SWE_READY_PURE_END
    // 整页骨架只在「一条数据都没有」时出现（v1.14.0：不再因为个别条目没补全就整页黑屏）
    function statsLoadingActive() {
        if (!state.loading && !state.preparing) return false;
        return state.items.length === 0;
    }
    /** 块级门控：加载中且该维度覆盖度不够 → 同形状骨架；否则真实内容（加载结束后有多少算多少） */
    function sweBlockGate(need, html, skeletonHtml, opts) {
        if (!state.loading && !state.preparing) return html;
        const cov = enrichCoverage(state.items);
        if (blockReady(cov, need, opts)) return html;
        return skeletonHtml;
    }
    function sweBlockSkeleton(kind) {
        if (kind === 'kpi') return '<div class="swe-overview-kpi"><div class="swe-skel swe-skel-kpi"></div></div>';
        return `<div class="swe-overview-card"><div class="swe-skel swe-skel-chart"></div></div>`;
    }
    // v1.14.1：提示条 + 操作按钮并排一行（按钮不再单独掉到下一行）
    // 注意：本函数必须声明在 sweCoverageNoteHtml 之前（测试按源码切片 sandbox 化，函数声明不跨界）
    function sweNoteRowHtml(inner) {
        return `<div class="swe-note-row">${inner}</div>`;
    }
    /** 覆盖度提示条：有残余未补全条目时挂在统计页顶部，说明当前统计口径并预告会自动刷新 */
    function sweCoverageNoteHtml() {
        const cov = enrichCoverage(state.items);
        if (!cov.total || cov.core >= cov.total) return '';
        if (state.bgEnrich && state.bgEnrich.blocked) {
            return sweNoteRowHtml(sweLoadingNoteHtml(t('coverageBlocked', { done: cov.core, total: cov.total }))
                + `<button class="swe-btn swe-btn-sm swe-coverage-retry" data-enrich-retry="1">${ICONS.refresh} ${t('enrichRetry')}</button>`);
        }
        return sweLoadingNoteHtml(t('coveragePartial', { done: cov.core, total: cov.total }));
    }
    function sweLoadingNoteHtml(text) {
        return `<div class="swe-loading-note"><span class="swe-spinner"></span><span class="swe-loading-note-text">${escapeHTML(text)}</span></div>`;
    }
    function statsLoadingHintText() {
        const total = state.items.length;
        if (total === 0) return t('loadingWishlist');
        return t('statsLoadingHint', { done: total - enrichPendingCount(), total });
    }
    // 概览骨架：KPI  shimmer + 图表占位 + 进度提示（结构与真实概览一致，完成后无布局跳变）
    function renderStatsLoadingHtml() {
        const kpi = '<div class="swe-skel swe-skel-kpi"></div>';
        const chart = '<div class="swe-skel swe-skel-chart"></div>';
        return `<div class="swe-overview-kpi-header"><div class="swe-overview-kpis">${kpi.repeat(5)}</div></div>
        <div class="swe-content">
            ${sweLoadingNoteHtml(statsLoadingHintText())}
            <div class="swe-overview-stack">
                <div class="swe-overview-duo">${chart}${chart}</div>
                ${chart}${chart}
            </div>
        </div>`;
    }
    // 分析/趋势骨架
    function renderChartsLoadingHtml() {
        const chart = '<div class="swe-skel swe-skel-chart"></div>';
        return `<div class="swe-content">
            ${sweLoadingNoteHtml(statsLoadingHintText())}
            <div class="swe-overview-stack">${chart}<div class="swe-overview-duo">${chart}${chart}</div></div>
        </div>`;
    }
    // 愿望单骨架（条目尚未就绪时）：按当前视图模式给对应形状的占位
    function renderWishlistSkeletonHtml() {
        const note = sweLoadingNoteHtml(t('loadingWishlist'));
        if (state.viewMode === 'list') {
            return note + `<div class="swe-list-view">${'<div class="swe-skel swe-skel-row"></div>'.repeat(8)}</div>`;
        }
        const vertical = state.viewMode === 'cover';
        const gridClass = vertical ? 'swe-cover-grid' : 'swe-card-grid';
        const coverCls = vertical ? 'swe-skel swe-skel-cover-v' : 'swe-skel swe-skel-cover';
        const card = `<div class="swe-skel-card"><div class="${coverCls}"></div><div class="swe-skel swe-skel-bar"></div><div class="swe-skel swe-skel-bar short"></div></div>`;
        return note + `<div class="${gridClass}">${card.repeat(vertical ? 6 : 8)}</div>`;
    }
    // 列表顶部的「补充详情中」提示条（条目已就绪但富集未完成时）
    function enrichNoteHtml() {
        if (state.items.length === 0) return '';
        const cov = enrichCoverage(state.items);
        const pending = cov.total - cov.core;
        if (pending === 0) return '';
        const bg = state.bgEnrich || {};
        if (state.loading) return sweLoadingNoteHtml(t('enrichBrowseHint', { done: cov.core, total: cov.total }));
        // v1.14.0：核心就绪后的后台补充 —— 不再用全屏进度条挡着，改成列表顶部的轻量提示
        if (bg.running) return sweLoadingNoteHtml(t('bgEnrichRunning', { done: bg.done, total: bg.total }));
        if (bg.blocked || bg.budgetExceeded) {
            return sweNoteRowHtml(sweLoadingNoteHtml(t('coverageBlocked', { done: cov.core, total: cov.total }))
                + `<button class="swe-btn swe-btn-sm swe-coverage-retry" data-enrich-retry="1">${ICONS.refresh} ${t('enrichRetry')}</button>`);
        }
        return '';
    }

    // 富集期间的节流局部重渲：600ms 尾沿合并（参考 SGLV scheduleWishlistRender），
    // 避免每批/每条富集都全量重渲造成渲染风暴；只重渲依赖富集数据的标签页。
    let _enrichRenderTimer = null;
    let _enrichRenderLast = 0;
    // 中间态渲染标记：跳过价格历史/更新时间徽章的异步填充（终态渲染再填），
    // 避免节流重渲反复触发可见区徽章请求
    let _enrichIntermediate = false;
    const SWE_ENRICH_RENDER_MERGE_MS = 600;
    function scheduleEnrichRender() {
        if (!panelOpen) return;
        // v1.14.0：后台补充阶段（state.loading 已结束）同样要能触发重渲，否则补完的数据不上屏
        const active = state.loading || (state.bgEnrich && state.bgEnrich.running);
        if (!active) return;
        if (activeTab !== 'wishlist' && activeTab !== 'overview' && activeTab !== 'analytics' && activeTab !== 'trends') return;
        if (_enrichRenderTimer) return;
        const wait = Math.max(0, SWE_ENRICH_RENDER_MERGE_MS - (Date.now() - _enrichRenderLast));
        _enrichRenderTimer = setTimeout(() => {
            _enrichRenderTimer = null;
            _enrichRenderLast = Date.now();
            if (!panelOpen) return;
            if (!state.loading && !(state.bgEnrich && state.bgEnrich.running)) return;
            renderActiveTabKeepView();
        }, wait);
    }
    // 重渲但保留浏览状态：滚动位置、搜索框焦点与光标、当前页码都不动。
    // 条目是就地 mutate（filtered 持同一引用），不调 applyFilters（那会重置页码并重排序，
    // 富集中价格陆续到位会让列表不停跳动）；终态加载完成后才统一重排。
    function renderActiveTabKeepView() {
        const body = document.getElementById('swe-body');
        if (!body) { renderActiveTab(); return; }
        const scroller = body.querySelector('.swe-content');
        const scrollTop = scroller ? scroller.scrollTop : 0;
        const ae = document.activeElement;
        // v1.19.0：标签视图搜索框（.swe-tag-search）与主搜索框一并保留焦点
        const searchClass = ae && ae.classList
            ? (ae.classList.contains('swe-search') ? 'swe-search' : (ae.classList.contains('swe-tag-search') ? 'swe-tag-search' : ''))
            : '';
        const searchFocused = !!searchClass;
        const selStart = searchFocused ? ae.selectionStart : 0;
        const selEnd = searchFocused ? ae.selectionEnd : 0;
        _enrichIntermediate = true;
        try { renderActiveTab(); } finally { _enrichIntermediate = false; }
        const scroller2 = body.querySelector('.swe-content');
        if (scroller2 && scrollTop > 0) {
            // .swe-content 默认 smooth 滚动，恢复位置时临时关掉避免动画
            scroller2.style.scrollBehavior = 'auto';
            scroller2.scrollTop = scrollTop;
            scroller2.style.scrollBehavior = '';
        }
        if (searchFocused) {
            const input = body.querySelector('.' + searchClass);
            if (input) {
                input.focus();
                try { input.setSelectionRange(selStart, selEnd); } catch (e) { /* ignore */ }
            }
        }
    }

    // ============================================================
    //  主加载函数
    // ============================================================
    // v1.1.7+: 异步并发优化
    //   - SSR 类别名应用与主加载流程**并发**(fire-and-forget)
    //   - token 预取在 init 阶段已启动，类别获取走 _fetchAndApplyFromApi 时直接复用
    //   - 主流程不阻塞：toast / progress / render 在 1 次 microtask 内全部就位
    async function loadAllWishlist() {
        if (state.loading) return;
        state.loading = true;
        state.preparing = false;
        stopLoading = false;
        // v1.10.0：上一轮取消留下的 disabled 必须复位，否则这轮无法再取消
        const _cancelBtn = document.getElementById('swe-progress-cancel');
        if (_cancelBtn) _cancelBtn.disabled = false;
        updateLoadBtn();
        // v1.7.0: 首次加载默认选中愿望单标签——统计页在富集完成前只有骨架，
        // 列表才是加载期唯一有内容的页面。已在浏览动态/排行/搜索详情则不打断。
        if (panelOpen && state.items.length === 0 && (activeTab === 'overview' || activeTab === 'analytics' || activeTab === 'trends')) {
            switchTab('wishlist');
        }

        // v1.1.7+: 异步并发——SSR 类别名应用与主流程并行
        // 不 await,fire-and-forget；renderActiveTab 在 state.items 设置后会重新触发
        const ssrCategoryPromise = (async () => {
            try {
                const localData = tryExtractLocalData();
                if (localData && localData.categoryNames && Object.keys(localData.categoryNames).length > 0) {
                    applyCategoryNames(localData.categoryNames, { skipWrite: true });
                }
            } catch (e) { /* ignore */ }
        })();

        try {
            let localData = tryExtractLocalData();
            // v1.15.0：实时 DOM 的 #valve-ssr-data 在水合后已被移除 → 从原始 HTML 响应里取 payload，
            // 复用同一个 extractFromQueries()（WishlistSortedFiltered / StoreItem / wishlistcategories 都认）
            if (!localData || localData.entries.length === 0) {
                const queries = await fetchSsrQueriesFromHtml();
                if (queries) {
                    const fromHtml = extractFromQueries(queries);
                    if (fromHtml && fromHtml.entries.length > 0) {
                        localData = fromHtml;
                        console.log(`[SWE] SSR html extraction: ${fromHtml.entries.length} items, ${fromHtml.storeItemCache.size} store details`);
                    }
                }
            }
            let entries = localData ? localData.entries : [];
            let tagNameMap = localData ? localData.tagNameMap : {};
            let storeItemCache = localData ? localData.storeItemCache : new Map();

            // v1.1.0: 应用 SSR 提取的愿望单类别名称到 state（同步路径，与 ssrCategoryPromise 结果等价）
            // v1.1.4: SSR 路径不写缓存（仅 state），后续 fetchWishlistCategoryNames 会写
            // v1.1.7+: 这一步保留兼容，但实际数据已被并发的 ssrCategoryPromise 写入
            if (localData && localData.categoryNames && Object.keys(localData.categoryNames).length > 0) {
                applyCategoryNames(localData.categoryNames, { skipWrite: true });
            }
            // 等待并发任务结束（实际几乎已同步完成，只是保险）
            await ssrCategoryPromise;

            if (entries.length === 0) {
                updateProgress(0, t('loadStatusFetch').replace('{page}', '0').replace('{loaded}', '0').replace('{total}', '0'));
                entries = await fetchWishlistEntries();
            }
            // v1.15.0 兜底：旧分页接口已下线，再退到 dynamicstore 的 rgWishlist（只有 appid）
            // v1.15.1：仅当页面就是「自己的愿望单」才允许 —— rgWishlist 永远是登录账号的，
            //          在别人的愿望单页上兜底会静默显示成自己的数据。
            if (entries.length === 0 && !stopLoading && parseWishlistOwnership(_lastWishlistHtml).isOwn) {
                entries = await fetchWishlistEntriesFromDynamicstore();
            }
            if (entries.length === 0) {
                // v1.10.0：分页阶段被取消时 entries 可能为空，这不是「没有数据」
                toast(stopLoading ? t('loadCancelled') : t('exportNoData'), stopLoading ? 'info' : 'error');
                state.loading = false;
                updateLoadBtn();
                hideProgress();
                renderActiveTab();  // v1.7.0: 退出加载态后重渲，骨架屏不能残留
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
                // v1.0.8: 旧缓存条目缺少 _releaseKnown 标记（发售状态可能是旧 bug 写入的错误值），强制重建一次
                if (cachedItem && cachedItem._fp === fp && !cached.expired && cachedItem._releaseKnown === true) {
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

            // v1.7.0 渐进渲染：条目（含占位/缓存条目）一就绪立即入 state 并渲染，
            // 愿望单列表马上可浏览；下方富集阶段就地改这批条目对象，
            // 经 scheduleEnrichRender 节流局部刷新。统计页在富集完成前走骨架空态。
            state.items = allItems;
            invalidateStats();
            markSearchIndexDirty();
            // 首屏按中间态渲染：跳过价格历史/更新时间徽章填充（占位条目还没价格，
            // 避免与富集请求抢限速额度），加载完成的终态渲染再统一填
            _enrichIntermediate = true;
            try { applyFilters(); } finally { _enrichIntermediate = false; }

            // v1.0.8: 发售状态未知（_releaseKnown=false）的条目也必须进入补全流程，
            // 否则 wishlistdata 缺 is_coming_soon 或 SSR 失败走纯 API 路径时，"即将推出"会被误判为"已发售"
            const needEnrich = allItems.filter(item =>
                (!item._apiEnriched && (!item._storeSubs || item.name.startsWith('App ')))
                || !item._releaseKnown
            );
            let bgLeftovers = [];
            if (needEnrich.length > 0) {
                updateProgress(45, t('loadStatusEnrich').replace('{done}', '0').replace('{total}', needEnrich.length));
                // v1.14.0：只等阶段①②（wishlistdata + GetItems 批量），阶段③ 残余清单交给后台
                bgLeftovers = (await enrichItemsFromAPI(needEnrich, tagNameMap, entries)) || [];
            }

            // v1.10.0 用户取消：保留已就绪条目（列表可继续浏览），不宣称「加载完成」，
            // 也不重置史低/AI 状态（那会抹掉用户已有的扫描结果）。
            // 不调 applyFilters —— 它会重置页码并重排序，取消时列表会跳回第一页；
            // 条目是就地 mutate，finally 里的 renderActiveTab 会把新价格画到当前页。
            if (stopLoading) {
                updateCurrencyFromItems(allItems);
                try { await saveCache(allItems, allItems.length); } catch (e) { /* 取消路径不因缓存失败报错 */ }
                invalidateStats();
                markSearchIndexDirty();
                toast(t('loadCancelled'), 'info');
                return;
            }

            updateCurrencyFromItems(allItems);
            await saveCache(allItems, allItems.length);

            state.items = allItems;
            state.allLoaded = true;
            state.ssrLoaded = !!localData;
            invalidateStats();
            markSearchIndexDirty();  // v1.3.0: 数据重载后重建搜索索引
            // v1.2.0：数据重载时重置史低分析状态（提示用户重新扫描）
            histLowScanGen++;
            histLowAnalysis.gen = histLowScanGen;
            histLowAnalysis.loading = false;
            histLowAnalysis.done = false;
            histLowAnalysis.results = [];
            histLowAnalysis.scope = 'recent';
            aiPredict.result = null;
            applyFilters();
            updateProgress(100, t('loadStatusDone'));
            toast(t('loadingDone') + ` (${allItems.length} ${t('games')})`, 'success');
            // v1.14.0：核心数据就绪即收工 —— 残余条目丢给后台慢慢补（不 await），
            // 面板此刻已经完全可用；后台每补一条，KPI/图表跟着刷新。
            if (bgLeftovers.length && !stopLoading) {
                backgroundEnrichLeftovers(bgLeftovers, tagNameMap).catch(e => console.warn('[SWE] bg enrich failed:', e));
            }

            // v1.1.0: 若 SSR 未提取到类别名称，异步走 API 兜底获取（不阻塞主流程）
            // v1.1.7+: 并发模式：直接 fire-and-forget，token 已在 init 阶段预取
            if (Object.keys(state.wishlistCategoryNames).length === 0) {
                Promise.resolve().then(() => fetchWishlistCategoryNames()).catch(() => {});
            } else {
                // SSR 已应用 → 同步到缓存 + 启动后台校验
                try { _writeCurrentToCache(steamId); } catch (e) { /* ignore */ }
                try { _scheduleBackgroundRefresh(steamId); } catch (e) { /* ignore */ }
            }

        } catch (e) {
            console.error('[SWE] loadAllWishlist failed:', e);
            toast(t('exportFailed') + ': ' + e.message, 'error');
        } finally {
            state.loading = false;
            state.preparing = false;
            updateLoadBtn();
            setTimeout(hideProgress, 800);
            renderActiveTab();
        }
    }

    // ============================================================
    //  wishlistdata API 分页获取
    // ============================================================
    // v1.0.9: 并发波次拉取全部分页（每波 4 页并行），替代串行逐页，大幅缩短等待。
    // 单页失败/为空即视为已到末页（与原 enrich 逻辑一致）；返回按 appid 去重后的合并条目。
    async function fetchAllWishlistDataPages(onWave) {
        const baseUrl = getWishlistApiBase();
        const all = [];
        const seen = new Set();
        const WAVE = 4;
        let page = 0;
        let done = false;
        while (page < CONFIG.MAX_PAGES && !done && !stopLoading) {
            const batch = [];
            for (let i = 0; i < WAVE && page + i < CONFIG.MAX_PAGES; i++) batch.push(page + i);
            const results = await Promise.all(batch.map(p =>
                gmFetch(`${baseUrl}?p=${p}`).then(d => ({ p, d })).catch(() => ({ p, d: null }))
            ));
            results.sort((a, b) => a.p - b.p);
            for (const { d } of results) {
                if (done) break;
                if (!d || (typeof d === 'object' && Object.keys(d).length === 0)) { done = true; break; }
                const entries = Array.isArray(d)
                    ? d.filter(i => i && i.appid)
                    : Object.entries(d).map(([k, v]) => ({ appid: parseInt(k, 10), ...v })).filter(i => i.appid);
                if (entries.length === 0) { done = true; break; }
                for (const e of entries) {
                    if (seen.has(e.appid)) continue;
                    seen.add(e.appid);
                    all.push(e);
                }
            }
            page += WAVE;
            if (onWave) onWave(page, all.length);
        }
        return all;
    }

    async function fetchWishlistEntries() {
        return fetchAllWishlistDataPages((page, loaded) => {
            updateProgress(Math.min(40, (page + 1) * 5), t('loadStatusFetch').replace('{page}', page).replace('{loaded}', loaded).replace('{total}', loaded));
        });
    }
    /**
     * v1.15.0 最后兜底：dynamicstore 的 rgWishlist。
     * 只有 appid（没有 priority / date_added / category_ids），但至少能让面板出列表，
     * 总比「旧分页接口已下线 → 整页暂无数据」好。
     */
    async function fetchWishlistEntriesFromDynamicstore() {
        try {
            const r = await fetch(`${location.origin}/dynamicstore/userdata/?_=${Date.now()}`, {
                credentials: 'include', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
            });
            if (!r.ok) return [];
            const j = await r.json();
            const raw = j && j.rgWishlist;
            let values = raw;
            if (raw && !Array.isArray(raw) && typeof raw === 'object') {
                const keys = Object.keys(raw);
                values = keys.length && keys.every(k => /^\d+$/.test(k)) ? keys : Object.values(raw);
            }
            const ids = new Set();
            (Array.isArray(values) ? values : []).forEach(v => {
                if (v && typeof v === 'object') v = v.appid ?? v.appID ?? v.id ?? v.value;
                const id = Number(v);
                if (Number.isSafeInteger(id) && id > 0) ids.add(id);
            });
            return [...ids].map(appid => ({ appid }));
        } catch (e) {
            console.warn('[SWE] dynamicstore wishlist fallback failed:', e);
            return [];
        }
    }

    // ============================================================
    //  API 批量补充详情
    // ============================================================
    async function enrichItemsFromAPI(items, tagNameMap, preEntries) {
        if (items.length === 0) return;
        const itemMap = new Map(items.map(i => [i.appId, i]));
        const needSet = new Set(itemMap.keys());
        // v1.0.9 三段式：① wishlistdata 并发分页匹配 → ② GetItems 批量并发补全 → ③ appdetails 兜底残余
        // 阶段①：并发拉取全部分页后一次性匹配（原串行逐页等待是"补充详情"慢的主因之一）
        // v1.15.0：已有条目清单（SSR / HTML 提取）时直接复用 —— 旧分页接口已下线，
        //          再打一次只是白等一个 1.38MB 的 HTML 响应。
        const entries = (Array.isArray(preEntries) && preEntries.length > 0)
            ? preEntries
            : await fetchAllWishlistDataPages((_page, loaded) => {
                updateProgress(45 + Math.min(13, (loaded / Math.max(1, items.length)) * 13),
                    t('loadStatusEnrich').replace('{done}', Math.min(loaded, items.length)).replace('{total}', items.length));
            });
        let enrichedCount = 0;
        for (const info of entries) {
            const item = itemMap.get(info.appid);
            if (!item || !needSet.has(info.appid)) continue;
            applyApiInfoToItem(item, info, tagNameMap);
            needSet.delete(info.appid);
            enrichedCount++;
        }
        updateProgress(58, t('loadStatusEnrich').replace('{done}', enrichedCount).replace('{total}', items.length));
        scheduleEnrichRender();  // v1.7.0: wishlistdata 匹配到的名称/价格/折扣上屏
        // v1.0.8: 发售状态未知的也需补全（appdetails/GetItems 的 coming_soon 为权威判定），覆盖预购等有价格的未发售游戏
        const stillNeed = items.filter(i => (!i._storeSubs && i.name.startsWith('App ')) || !i.formattedPrice || !i._releaseKnown);
        if (stillNeed.length === 0 || stopLoading) return [];
        // 阶段②：GetItems 批量补全（100 个/批、3 路并发，几百条几秒完成）
        await enrichFromStoreBrowse(stillNeed);
        // v1.14.0：阶段③（appdetails 逐条兜底）**不再阻塞主流程**。
        //   它是单 worker + 1.5s 限速 + 429 退避 60s×2，残余几十条就能拖十分钟，
        //   旧版在这里 await，导致「核心数据早就够了却一直显示加载中」。
        //   现在把残余清单返回给调用方，由后台任务慢慢补，UI 立刻可用。
        return stillNeed.filter(i => i.name.startsWith('App ') || (!i.formattedPrice && !i.isFree) || !i._releaseKnown);
    }
    function applyApiInfoToItem(item, info, tagNameMap) {
        if (!item) return;
        if (info.name && (item.name.startsWith('App ') || isZhLocale())) item.name = info.name;
        item.priority = info.priority ?? item.priority;
        // v1.15.0：SSR 的条目用 date_added，旧 wishlistdata 用 added —— 两者都要认
        const addedTs = Number(info.added ?? info.date_added) || 0;
        if (addedTs) item.addedTimestamp = addedTs;
        if (item.addedTimestamp > 0) item.addedDate = new Date(item.addedTimestamp * 1000).toISOString().slice(0, 10);
        const hasPriceInfo = (info.subs && info.subs.length > 0) || !!info.best_purchase_option;
        if (info.subs && info.subs.length > 0) {
            // v1.0.8: 旧版只读 subs[0]，会漏掉折扣在非首个购买选项的游戏；改为取折扣最大的 sub
            let sub = info.subs[0];
            for (const s of info.subs) {
                if ((Number(s.discount_pct) || 0) > (Number(sub.discount_pct) || 0)) sub = s;
            }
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
            item.discountEndTs = discountEndEarliest(bpo.active_discounts); // v1.10.0
        }
        if (!Number.isFinite(item.finalPrice) || item.finalPrice < 0) item.finalPrice = 0;
        if (!Number.isFinite(item.originalPrice) || item.originalPrice < 0) item.originalPrice = item.finalPrice;
        if (!Number.isFinite(item.discountPct) || item.discountPct < 0 || item.discountPct > 100) item.discountPct = 0;
        item.isFree = !!info.is_free || (hasPriceInfo && item.finalPrice === 0 && item.discountPct === 0);
        if (typeof info.is_early_access !== 'undefined') item.isEarlyAccess = !!info.is_early_access;
        // v1.0.8: 发售状态权威化——is_coming_soon 字段 / release_date 未来时间戳 /
        // release_string 未发售措辞（即将推出/Coming Soon/TBA/Q3 等）多源判定，且可回退 true→false（游戏已发售时纠正旧缓存）
        const rdTs = Number(info.release_date) || 0;
        const relStr = typeof info.release_string === 'string' ? info.release_string : '';
        let soonFlag = info.is_coming_soon === true;
        if (!soonFlag && rdTs * 1000 > Date.now()) soonFlag = true;
        if (!soonFlag && relStr && /即将推出|即将宣布|coming soon|to be announced|\btba\b|\btbd\b|\bq[1-4]\b|summer|winter|spring|fall|autumn|^\s*\d{4}\s*$|年第[一二三四1-4]季度|[春夏秋冬]季/i.test(relStr)) soonFlag = true;
        const relKnown = typeof info.is_coming_soon !== 'undefined' || rdTs > 0 || soonFlag;
        if (relKnown) {
            item.isComingSoon = soonFlag;
            item._releaseKnown = true;
            if (rdTs > 0) item.releaseDate = new Date(rdTs * 1000).toISOString().slice(0, 10);
        }
        if (hasPriceInfo) item.onSale = item.discountPct > 0;
        item.type = info.type || item.type || 'game';
        item.reviewScore = info.review_score || item.reviewScore || '';
        item.capsule = info.capsule || info.header || item.capsule || '';
        // v1.0.8: 仅在无标签时写入，避免 wishlistdata 的字符串标签覆盖 SSR 的完整 top_tags
        if (info.tags && Array.isArray(info.tags) && (!item.tags || item.tags.length === 0)) {
            item.tags = info.tags.map(tag => typeof tag === 'string'
                ? { tagid: 0, name: tag, weight: 0 }
                : { tagid: tag.tagid, name: tagNameMap[tag.tagid] || tag.name || ('Tag ' + tag.tagid), weight: tag.weight || 0 });
        }
        // v1.1.0: 更新用户自定义愿望单类别 ID 列表（wishlistdata 的 category_ids 字段）
        if (Array.isArray(info.category_ids)) {
            item.categoryIds = info.category_ids.map(id => String(id)).filter(s => s && s !== '0');
        }
        item.finalPrice = Math.round(item.finalPrice * 100) / 100;
        item.originalPrice = Math.round(item.originalPrice * 100) / 100;
    }
    // v1.0.9: IStoreBrowseService/GetItems 批量补全（实测匿名可用，单批 100 个 appid、3 路并发）
    // 一次请求即可拿到价格/折扣/发售状态/平台，替代绝大多数 appdetails 单条请求
    async function enrichFromStoreBrowse(items) {
        const cc = state.currency?.cc || 'CN';
        const l = STEAM_LANG_MAP[locale] || 'schinese';
        const CHUNK = 100, CONCURRENCY = 3;
        const chunks = [];
        for (let i = 0; i < items.length; i += CHUNK) chunks.push(items.slice(i, i + CHUNK));
        let processed = 0;
        let qIdx = 0;
        const total = items.length;
        async function worker() {
            while (qIdx < chunks.length && !stopLoading) {
                const chunk = chunks[qIdx++];
                const input = {
                    ids: chunk.map(i => ({ appid: i.appId })),
                    context: { language: l, country_code: cc, steam_realm: 1 },
                    data_request: { include_release: true, include_all_purchase_options: true, include_platforms: true }
                };
                try {
                    const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
                    const resp = await gmFetch(url);
                    const storeItems = resp?.response?.store_items || [];
                    const byId = new Map(storeItems.map(si => [si.appid, si]));
                    for (const item of chunk) {
                        const si = byId.get(item.appId);
                        if (si && (si.success === 1 || si.success === true)) applyStoreBrowseToItem(item, si);
                        processed++;
                    }
                } catch (e) {
                    console.warn('[SWE] GetItems batch failed:', e);
                    processed += chunk.length;
                }
                updateProgress(60 + (processed / Math.max(1, total)) * 25, t('loadStatusEnrich').replace('{done}', processed).replace('{total}', total));
                scheduleEnrichRender();  // v1.7.0: 每批 GetItems 结果节流上屏
                await sleep(CONFIG.API_DELAY);
            }
        }
        const workers = [];
        for (let i = 0; i < CONCURRENCY; i++) workers.push(worker());
        await Promise.all(workers);
    }
    function applyStoreBrowseToItem(item, si) {
        if (!item || !si) return;
        if (si.name && (item.name.startsWith('App ') || isZhLocale())) item.name = si.name;
        // 注意：GetItems 的 type 是数值枚举（0=game），不覆盖字符串类型字段
        if (typeof si.is_free !== 'undefined') item.isFree = !!si.is_free;
        // 价格与折扣（best_purchase_option 结构与页面 SSR default_info 一致）
        const bpo = si.best_purchase_option;
        if (bpo) {
            item.finalPrice = (Number(bpo.final_price_in_cents) || 0) / 100;
            item.originalPrice = (Number(bpo.original_price_in_cents) || 0) / 100;
            if (item.originalPrice === 0) item.originalPrice = item.finalPrice;
            item.discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
            item.formattedPrice = bpo.formatted_final_price || item.formattedPrice || '';
            item.formattedOrigPrice = bpo.formatted_original_price || item.formattedOrigPrice || '';
            item.onSale = item.discountPct > 0 || !!(bpo.active_discounts && bpo.active_discounts.length);
            item.discountEndTs = discountEndEarliest(bpo.active_discounts); // v1.10.0
            if (item.originalPrice === item.finalPrice && item.discountPct > 0 && item.discountPct < 100) {
                item.originalPrice = item.finalPrice / (1 - item.discountPct / 100);
            }
            if (item.finalPrice === 0 && item.discountPct === 0) item.isFree = true;
        }
        // 发售状态：release 子对象与顶层 is_coming_soon 互为冗余（实测未发售=true，已发售无此键）
        const rel = si.release || null;
        let soon = si.is_coming_soon === true || rel?.is_coming_soon === true;
        const rdTs = Number(rel?.steam_release_date) || 0;
        if (!soon && rdTs * 1000 > Date.now()) soon = true;
        if (rel || typeof si.is_coming_soon !== 'undefined') {
            item.isComingSoon = soon;
            item._releaseKnown = true;
            if (rdTs > 0) item.releaseDate = new Date(rdTs * 1000).toISOString().slice(0, 10);
        }
        // 平台
        if (si.platforms) {
            item.platforms = { windows: !!si.platforms.windows, mac: !!si.platforms.mac, linux: !!(si.platforms.linux || si.platforms.steamos_linux) };
        }
        // 数值规整
        if (!Number.isFinite(item.finalPrice) || item.finalPrice < 0) item.finalPrice = 0;
        if (!Number.isFinite(item.originalPrice) || item.originalPrice < 0) item.originalPrice = item.finalPrice;
        if (!Number.isFinite(item.discountPct) || item.discountPct < 0 || item.discountPct > 100) item.discountPct = 0;
        item.finalPrice = Math.round(item.finalPrice * 100) / 100;
        item.originalPrice = Math.round(item.originalPrice * 100) / 100;
    }
    /**
     * 单条 appdetails 兜底（v1.14.0）。
     * 关键改动：**不做 60s 退避重试** —— 旧版 429 后 sleep(60000) 最多两次，
     * 一条数据就能拖两分钟、整批拖十分钟，而用户此时早就可以用面板了。
     * 现在 429 直接返回 'blocked'，由后台任务立刻停手并如实告知。
     */
    async function fetchAppDetailsOnce(item, tagNameMap) {
        const cc = state.currency?.cc || 'CN';
        const l = STEAM_LANG_MAP[locale] || 'schinese';
        const url = `https://store.steampowered.com/api/appdetails?appids=${item.appId}&cc=${cc}&l=${l}`;
        try {
            await appdetailsRateReserve(); // v1.4.19: 1500ms 预留位限速（Steam 按 IP 限流的观测边界）
            const data = await gmFetch(url);
            if (data && data[item.appId] && data[item.appId].success && data[item.appId].data) {
                applyAppDetailsToItem(item, data[item.appId].data, tagNameMap);
                return true;
            }
            return false;
        } catch (e) {
            if (/HTTP 429/.test(String(e && e.message))) return 'blocked';
            console.warn(`[SWE] appdetails failed for ${item.appId}:`, e);
            return false;
        }
    }
    // v1.14.0 后台补充：条数上限 + 时间预算 + 429 即停，三者任一触发都不再硬撑
    const BG_ENRICH_MAX_ITEMS = 60;
    const BG_ENRICH_BUDGET_MS = 90000;
    let _bgEnrichToken = 0;
    async function backgroundEnrichLeftovers(items, tagNameMap) {
        if (!Array.isArray(items) || items.length === 0) return;
        const token = ++_bgEnrichToken;
        const bg = state.bgEnrich;
        const queue = items.slice(0, BG_ENRICH_MAX_ITEMS);
        bg.running = true; bg.finished = false; bg.blocked = false; bg.budgetExceeded = false;
        bg.total = queue.length; bg.done = 0;
        const deadline = Date.now() + BG_ENRICH_BUDGET_MS;
        try {
            for (const item of queue) {
                if (token !== _bgEnrichToken) return;   // 被新一轮加载取代
                if (stopLoading) break;                 // 用户取消
                if (Date.now() > deadline) { bg.budgetExceeded = true; break; }
                const r = await fetchAppDetailsOnce(item, tagNameMap);
                if (r === 'blocked') { bg.blocked = true; break; }
                bg.done++;
                scheduleEnrichRender(); // 逐条上屏：KPI/图表随之实时刷新
            }
        } finally {
            if (token === _bgEnrichToken) {
                bg.running = false;
                bg.finished = true;
                invalidateStats();
                markSearchIndexDirty();
                try { await saveCache(state.items, state.items.length); } catch (e) { /* 后台补写失败不影响使用 */ }
                if (panelOpen) renderActiveTabKeepView();
                const left = queue.length - bg.done;
                if (bg.blocked) toast(t('bgEnrichBlocked', { n: left }), 'warning', 8000);
                else if (bg.budgetExceeded) toast(t('bgEnrichBudget', { n: left }), 'info', 8000);
                else if (left > 0) toast(t('bgEnrichPartial', { n: left }), 'info', 6000);
                else toast(t('bgEnrichDone'), 'success');
            }
        }
    }
    /** 手动「继续补充详情」：重新收集当前仍缺的条目再跑一轮后台任务 */
    function retryBackgroundEnrich() {
        if (state.bgEnrich.running) return;
        const leftovers = state.items.filter(i => i.name.startsWith('App ') || (!i.formattedPrice && !i.isFree) || !i._releaseKnown);
        if (!leftovers.length) { toast(t('bgEnrichDone'), 'success'); return; }
        backgroundEnrichLeftovers(leftovers, {}).catch(e => console.warn('[SWE] retry bg enrich failed:', e));
    }
    function applyAppDetailsToItem(item, data, tagNameMap) {
        if (!item || !data) return;
        if (data.name && (item.name.startsWith('App ') || isZhLocale())) item.name = data.name;
        item.type = data.type || item.type || 'game';
        if (typeof data.is_free !== 'undefined') item.isFree = !!data.is_free;
        if (typeof data.is_early_access !== 'undefined') item.isEarlyAccess = !!data.is_early_access;
        // v1.0.8: appdetails 的 release_date.coming_soon 为权威判定（可回退 true→false，纠正旧缓存）
        if (data.release_date && typeof data.release_date.coming_soon !== 'undefined') {
            item.isComingSoon = !!data.release_date.coming_soon;
            item._releaseKnown = true;
            if (data.release_date.date) item.releaseDate = data.release_date.date;
        }
        if (data.price_overview) {
            const po = data.price_overview;
            item.finalPrice = (po.final || po.initial || 0) / 100;
            item.originalPrice = (po.initial || po.final || 0) / 100;
            item.discountPct = po.discount_percent || 0;
            item.formattedPrice = po.final_formatted || '';
            item.formattedOrigPrice = po.initial_formatted || '';
            item.onSale = item.discountPct > 0;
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
        // v1.4.17：CJK 防回退（与 lbFetchGameNames 同款护栏）——Steam 对未本地化的游戏
        //   l=schinese 也会回英文兜底名，缓存里已有真中文时不得被英文覆盖
        if (isZhLocale() && data.name) {
            const nc = sweGameNameCacheLoad();
            const key = String(item.appId);
            const cur = nc[key];
            const curZh = !!(cur && cur.name && /[\u3400-\u4dbf\u4e00-\u9fff]/.test(String(cur.name)));
            const newZh = /[\u3400-\u4dbf\u4e00-\u9fff]/.test(String(data.name));
            if (!curZh || newZh) {
                nc[key] = { name: data.name, ts: Date.now() };
                sweNameCacheScheduleSave();  // v1.7.1: 逐条整表写改攒批（兜底阶段不再每条打爆消息通道）
            }
        }
    }

    // ============================================================
    //  v1.0.8 后台动态字段刷新（缓存恢复后自动校正价格/折扣/发售状态）
    //  缓存指纹不含价格与发售状态，TTL 内打折开始/结束、游戏发售都不会触发重取，
    //  因此在后台用 wishlistdata 静默刷新动态字段，并回写缓存、重算统计
    // ============================================================
    let _dynamicRefreshing = false;
    async function refreshDynamicFields() {
        if (_dynamicRefreshing || state.loading) return;
        const items = state.items;
        if (!items || items.length === 0) return;
        _dynamicRefreshing = true;
        try {
            // v1.0.9: 复用并发波次拉页（4 页/波），后台刷新更快完成
            const entries = await fetchAllWishlistDataPages();
            const itemMap = new Map(items.map(i => [i.appId, i]));
            let touched = 0;
            for (const info of entries) {
                const item = itemMap.get(info.appid);
                if (!item) continue;
                applyApiInfoToItem(item, info, {});
                item._apiEnriched = true;
                touched++;
            }
            if (touched > 0) {
                console.log(`[SWE] dynamic refresh updated ${touched} items`);
                invalidateStats();
                saveCache(items, items.length);
                renderActiveTab();
            }
        } finally {
            _dynamicRefreshing = false;
        }
    }

    // ============================================================
    //  v1.1.0 用户自定义愿望单类别名称获取
    //  SSR 提取优先 → API 兜底（IWishlistService/GetWishlistCategories）
    //  静默异步刷新，完成后 invalidateStats + 局部刷新分析页
    //  v1.1.1: 修复 access_token 获取——g_sessionID 不是 webapi_token，
    //          需从 #application_config[data-store_user_config] 提取
    //  v1.1.4: 持久化 GM 缓存（按 steamId 隔离 + 内容 hash）
    //          冷启动：缓存 > SSR > API（不命中才发请求）
    //          热路径：后台静默 API 校验 + hash 比对，仅在变更时更新
    // ============================================================
    const SWE_CATNAMES_KEY = 'swe_wishlist_catnames_v2';
    const SWE_CATNAMES_TTL_MS = 24 * 60 * 60 * 1000;  // 24h 软过期，强制走一次校验
    const SWE_CATNAMES_HARD_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7d 硬过期，必须重取
    let _cachedWebApiToken = null;

    // 计算内容 hash（简化版 FNV-1a），仅用于比对是否有变化
    function _hashCategoryNames(map) {
        if (!map || typeof map !== 'object') return '';
        const keys = Object.keys(map).sort();
        let h = 0x811c9dc5;
        const str = keys.map(k => `${k}=${map[k]}`).join('|');
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = (h * 0x01000193) >>> 0;
        }
        return h.toString(36) + ':' + keys.length;
    }

    // 读取完整缓存容器
    function _loadCatNamesCache() {
        try {
            const raw = GM_getValue(SWE_CATNAMES_KEY);
            if (raw && typeof raw === 'object' && raw.bySteamId && typeof raw.bySteamId === 'object') {
                return raw;
            }
        } catch (e) { /* ignore */ }
        return { v: 2, bySteamId: {} };
    }

    // 保存完整缓存容器（去重 + 最多保留 5 个 steamId）
    function _saveCatNamesCache(container) {
        try {
            const ids = Object.keys(container.bySteamId || {});
            // LRU 裁剪：超过 5 个时按 ts 删旧
            if (ids.length > 5) {
                ids.sort((a, b) => (container.bySteamId[a].ts || 0) - (container.bySteamId[b].ts || 0));
                while (ids.length > 5) {
                    delete container.bySteamId[ids.shift()];
                }
            }
            container.v = 2;
            GM_setValue(SWE_CATNAMES_KEY, container);
        } catch (e) { /* ignore */ }
    }

    // 读取当前 steamId 的缓存条目（找不到返回 null）
    function loadCachedCategoryNames(steamId) {
        if (!steamId) return null;
        const c = _loadCatNamesCache();
        return c.bySteamId[steamId] || null;
    }

    // 判断是否需要后台校验（软过期）
    function _isCacheStale(entry) {
        if (!entry || !entry.ts) return true;
        return (Date.now() - entry.ts) > SWE_CATNAMES_TTL_MS;
    }

    // 判断是否硬过期（必须重新拉取）
    function _isCacheHardExpired(entry) {
        if (!entry || !entry.ts) return true;
        return (Date.now() - entry.ts) > SWE_CATNAMES_HARD_TTL_MS;
    }

    // 应用类别名映射到 state + 写缓存
    // options.force=true 强制更新；options.skipWrite=true 不写缓存（用于 SSR 应用时）
    function applyCategoryNames(map, options) {
        const opts = options || {};
        if (!map || Object.keys(map).length === 0) return false;
        const cur = state.wishlistCategoryNames || {};
        // 检测是否有变化（避免无效 invalidate）
        const newHash = _hashCategoryNames(map);
        const curHash = _hashCategoryNames(cur);
        const changed = newHash !== curHash;
        state.wishlistCategoryNames = { ...cur, ...map };
        if (opts.skipWrite) {
            // 仅 state 更新，不写缓存（SSR 路径，缓存由后续后台校验决定）
            if (changed) invalidateStats();
            return true;
        }
        // 写缓存（按 steamId 隔离）
        const sid = opts.steamId || (typeof steamId !== 'undefined' ? steamId : '') || '';
        if (sid) {
            const container = _loadCatNamesCache();
            container.bySteamId[sid] = {
                names: { ...map },
                ts: Date.now(),
                hash: newHash
            };
            _saveCatNamesCache(container);
        }
        if (changed) invalidateStats();
        return true;
    }
    // v1.1.1: 同步获取 webapi_token（从页面 application_config）
    function getAccessTokenSync() {
        try {
            const appConfig = document.getElementById('application_config');
            if (appConfig) {
                const storeConfig = JSON.parse(appConfig.getAttribute('data-store_user_config') || '{}');
                if (storeConfig.webapi_token) return storeConfig.webapi_token;
            }
        } catch (e) { /* ignore */ }
        try {
            const m = document.documentElement.innerHTML.match(/"webapi_token"\s*:\s*"([^"]+)"/);
            if (m && m[1]) return m[1];
        } catch (e) { /* ignore */ }
        return null;
    }
    // v1.1.1: 从 store 首页异步获取 webapi_token（兜底）
    function fetchWebApiTokenFromStore() {
        return new Promise((resolve) => {
            if (_cachedWebApiToken) { resolve(_cachedWebApiToken); return; }
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://store.steampowered.com/',
                timeout: 10000,
                onload(resp) {
                    try {
                        const html = resp.responseText;
                        const m1 = html.match(/id="application_config"[^>]*data-store_user_config="([^"]*)"/);
                        if (m1 && m1[1]) {
                            const decoded = m1[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
                            const config = JSON.parse(decoded);
                            if (config.webapi_token) { _cachedWebApiToken = config.webapi_token; resolve(config.webapi_token); return; }
                        }
                        const m2 = html.match(/"webapi_token"\s*:\s*"([^"]+)"/);
                        if (m2 && m2[1]) { _cachedWebApiToken = m2[1]; resolve(m2[1]); return; }
                    } catch (e) { /* ignore */ }
                    resolve(null);
                },
                onerror() { resolve(null); },
                ontimeout() { resolve(null); }
            });
        });
    }
    // v1.1.1: 组合获取 access_token（同步优先 → store 首页兜底）
    // v1.1.7+: 复用 _prefetchWebApiTokenAsync 的并发结果，避免与 init 阶段的预取竞争
    async function getAccessToken() {
        // 0) 已缓存（init 阶段同步/异步预取的产物）
        if (_cachedWebApiToken) return _cachedWebApiToken;
        // 1) 同步 DOM 解析（页面应用配置里直接拿）
        const syncToken = getAccessTokenSync();
        if (syncToken) { _cachedWebApiToken = syncToken; return syncToken; }
        // 2) store 首页兜底（与 init 阶段并发共享同一 promise）
        const storeToken = await _prefetchWebApiTokenAsync();
        if (storeToken) return storeToken;
        return null;
    }
    // v1.1.3: 防御性解析 GetWishlistCategories 响应（返回结构未文档化，兼容多种形态）
    // Steam WebAPI 典型响应：{ response: { categories: [{categoryid, category_name, ...}] } }
    // 也存在双层包裹：{ response: { response: { categories: [...] } } }
    // 以及扁平：{ categories: [...] } / [...] / { id: name }
    function parseWishlistCategoriesResponse(data) {
        const out = {};
        if (!data || typeof data !== 'object') return out;
        // 1) 兼容双层 response 包裹（部分私有接口会双层）
        let resp = data.response && typeof data.response === 'object' ? data.response : data;
        if (resp.response && typeof resp.response === 'object') resp = resp.response;
        // 2) 找 categories 数组
        const list = resp.categories || resp.wishlist_categories || (Array.isArray(resp) ? resp : null);
        if (Array.isArray(list)) {
            list.forEach(c => {
                if (!c || typeof c !== 'object') return;
                const id = c.categoryid ?? c.category_id ?? c.id;
                const name = c.category_name ?? c.name ?? c.label ?? c.display_name;
                if (id != null && name) out[String(id)] = String(name);
            });
        }
        // 3) 兼容 { id: name } 或 { id: {category_name} } 映射
        if (resp && typeof resp === 'object' && !Array.isArray(resp)) {
            for (const [k, v] of Object.entries(resp)) {
                if (k === 'categories' || k === 'wishlist_categories') continue;
                if (k === 'success' || k === 'success_partial' || k === 'servernow') continue;
                if (typeof v === 'string' && v) out[k] = v;
                else if (v && typeof v === 'object') {
                    const name = v.category_name ?? v.name ?? v.label;
                    if (name) out[k] = String(name);
                }
            }
        }
        return out;
    }
    // v1.1.2: 专用 API 请求函数——text 模式获取 + 手动 JSON.parse + HTML 检测
    // gmFetch('json') 在 API 返回 HTML（登录页）时 resp.response 为 null，静默失败
    function fetchSteamApiJson(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET', url, timeout: 15000,
                onload(resp) {
                    try {
                        const text = resp.responseText || '';
                        if (text.startsWith('<') || text.startsWith('<!DOCTYPE')) {
                            reject(new Error('Steam API 返回 HTML 而非 JSON（可能未登录）'));
                            return;
                        }
                        resolve(JSON.parse(text));
                    } catch (e) { reject(e); }
                },
                onerror() { reject(new Error('Network error')); },
                ontimeout() { reject(new Error('Timeout')); }
            });
        });
    }
    // v1.1.4: 获取愿望单类别名称（缓存 > SSR > API；后台静默校验）
    // v1.1.7+: 并发预取优化
    //   - 步骤 a) 同步检查 state / 同步读 GM 缓存（即时返回）
    //   - 步骤 b) 若缓存命中，立即应用 + 并发触发 token 预取 + 后台校验
    //   - 步骤 c) 若缓存缺失，并发启动 token 预取与 API 请求
    //   - 步骤 d) API 命中后回写 state + GM 缓存（LRU 限 5 steamId）
    // 冷启动顺序：
    //   1) state 已有 → 直接返回
    //   2) GM 缓存（按 steamId 命中且未硬过期）→ 应用 + 后台校验
    //   3) API（首次或硬过期）→ 应用 + 写缓存
    // 热路径（后台静默校验）：
    //   - 软过期：发起 API 请求，hash 一致则只更新 ts；不一致则更新并 invalidate
    async function fetchWishlistCategoryNames() {
        const sid = (typeof steamId !== 'undefined' ? steamId : '') || '';

        // 1) state 已有名称（SSR 路径已经应用）→ 立即返回 + 后台校验
        if (Object.keys(state.wishlistCategoryNames).length > 0) {
            _writeCurrentToCache(sid);
            _scheduleBackgroundRefresh(sid);
            return;
        }

        // 2) GM 缓存命中（未硬过期）→ 立即应用 + 并发后台校验
        const cached = sid ? loadCachedCategoryNames(sid) : null;
        if (cached && cached.names && !_isCacheHardExpired(cached)) {
            state.wishlistCategoryNames = { ...state.wishlistCategoryNames, ...cached.names };
            invalidateStats();
            console.log(`[SWE] 类别名称从缓存恢复: ${Object.keys(cached.names).length} 个 (${cached.hash})`);
            // 后台静默校验（不阻塞当前返回）
            _scheduleBackgroundRefresh(sid);
            return;
        }

        // 3) 缓存未命中或硬过期 → 走 API（带并发预取 token）
        // 并发模式：getAccessToken 已内部复用 init 阶段的预取 promise，调用即用
        await _fetchAndApplyFromApi(sid, { allowEmpty: true });
    }

    // 把当前 state 中的类别名写入缓存（SSR 路径用，避免丢失）
    function _writeCurrentToCache(sid) {
        if (!sid) return;
        const cur = state.wishlistCategoryNames;
        if (!cur || Object.keys(cur).length === 0) return;
        const container = _loadCatNamesCache();
        // 仅在 hash 变化时覆盖
        const newHash = _hashCategoryNames(cur);
        const old = container.bySteamId[sid];
        if (old && old.hash === newHash) return;
        container.bySteamId[sid] = {
            names: { ...cur },
            ts: Date.now(),
            hash: newHash
        };
        _saveCatNamesCache(container);
    }

    // 后台静默校验（不阻塞 UI）
    let _bgRefreshTimer = null;
    function _scheduleBackgroundRefresh(sid) {
        if (_bgRefreshTimer) return;
        const cached = sid ? loadCachedCategoryNames(sid) : null;
        if (!_isCacheStale(cached)) return; // 软过期以内，无需校验
        _bgRefreshTimer = setTimeout(() => {
            _bgRefreshTimer = null;
            _fetchAndApplyFromApi(sid, { silent: true, allowEmpty: false }).catch(() => {});
        }, 3000); // 延迟 3s 启动，避免影响首屏
    }

    // v1.8.1: 商店页同源 /um 类别接口（Steam 已移除 webapi_token）
    //   响应 protobuf：field1 repeated category { field1 id, field2 name, field3 count, field4 bool }
    function _parseUmWishlistCategories(bytes) {
        const map = {};
        let i = 0;
        const readVarintFrom = (arr, st) => {
            let r = 0n, sh = 0n, b;
            do { b = arr[st.i++]; r |= BigInt(b & 0x7F) << sh; sh += 7n; } while (b & 0x80);
            return r;
        };
        const decodeCategory = (sub) => {
            const st = { i: 0 };
            let id = '', name = '';
            while (st.i < sub.length) {
                const k = readVarintFrom(sub, st);
                const f = Number(k >> 3n), w = Number(k & 7n);
                if (w === 0) {
                    const v = readVarintFrom(sub, st);
                    if (f === 1) id = String(v);
                } else if (w === 1) {
                    st.i += 8;
                } else if (w === 5) {
                    st.i += 4;
                } else if (w === 2) {
                    const len = Number(readVarintFrom(sub, st));
                    if (f === 2) {
                        try { name = new TextDecoder().decode(sub.slice(st.i, st.i + len)); } catch (e) { /* ignore */ }
                    }
                    st.i += len;
                } else {
                    break;
                }
            }
            return { id, name };
        };
        const st = { i: 0 };
        while (st.i < bytes.length) {
            const k = readVarintFrom(bytes, st);
            const f = Number(k >> 3n), w = Number(k & 7n);
            if (w === 0) { readVarintFrom(bytes, st); continue; }
            if (w === 1) { st.i += 8; continue; }
            if (w === 5) { st.i += 4; continue; }
            if (w !== 2) break;
            const len = Number(readVarintFrom(bytes, st));
            const sub = bytes.slice(st.i, st.i + len);
            st.i += len;
            if (f === 1) {
                const c = decodeCategory(sub);
                if (c.id && c.name) map[c.id] = c.name;
            }
        }
        return map;
    }
    async function _fetchUmWishlistCategories() {
        const r = await fetch('/um/Wishlist/GetWishlistCategories/?input_protobuf_encoded=', { credentials: 'same-origin' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return _parseUmWishlistCategories(new Uint8Array(await r.arrayBuffer()));
    }

    // 实际 API 请求 + 应用
    async function _fetchAndApplyFromApi(sid, opts) {
        const options = opts || {};
        try {
            let map = null;
            let rawResp = null;
            // v1.8.1：商店页优先同源 /um（Cookie 鉴权），旧 token API 仅作兜底
            if (location.host === 'store.steampowered.com') {
                try {
                    map = await _fetchUmWishlistCategories();
                } catch (e) {
                    if (!options.silent) console.warn('[SWE] /um 类别接口失败，尝试旧 token 通路:', e.message || e);
                }
            }
            if (!map || Object.keys(map).length === 0) {
                const token = await getAccessToken();
                if (!token) {
                    if (!options.silent) console.warn('[SWE] 无法获取 access_token，跳过类别名称获取');
                    return false;
                }
                const url = `https://api.steampowered.com/IWishlistService/GetWishlistCategories/v1/?access_token=${token}`;
                rawResp = await fetchSteamApiJson(url);
                map = parseWishlistCategoriesResponse(rawResp);
            }
            if (Object.keys(map).length === 0) {
                if (!options.silent && options.allowEmpty) {
                    console.warn('[SWE] GetWishlistCategories 返回空数据:', rawResp);
                }
                return false;
            }
            const newHash = _hashCategoryNames(map);
            const oldEntry = sid ? loadCachedCategoryNames(sid) : null;
            const oldHash = oldEntry ? oldEntry.hash : '';
            if (newHash === oldHash) {
                // 内容未变 → 仅更新 ts，避免无效 invalidate
                if (sid) {
                    const container = _loadCatNamesCache();
                    if (container.bySteamId[sid]) {
                        container.bySteamId[sid].ts = Date.now();
                        _saveCatNamesCache(container);
                    }
                }
                if (!options.silent) console.log(`[SWE] 类别名称无变化，跳过更新 (${newHash})`);
                return false;
            }
            // 有变化：应用到 state + 写缓存 + 触发刷新
            state.wishlistCategoryNames = { ...state.wishlistCategoryNames, ...map };
            if (sid) {
                const container = _loadCatNamesCache();
                container.bySteamId[sid] = {
                    names: { ...map },
                    ts: Date.now(),
                    hash: newHash
                };
                _saveCatNamesCache(container);
            }
            invalidateStats();
            if (!options.silent) {
                console.log(`[SWE] fetched ${Object.keys(map).length} wishlist category names via API`);
                renderActiveTab();
            } else {
                console.log(`[SWE] [bg] wishlist category names updated (${Object.keys(map).length})`);
                renderActiveTab();
            }
            return true;
        } catch (e) {
            if (!options.silent) console.warn('[SWE] GetWishlistCategories API 失败:', e.message || e);
            return false;
        }
    }

    // ============================================================
    //  筛选 & 排序
    // ============================================================
    function getFilteredGames() {
        let data = [...state.items];
        if (state.search) data = data.filter(g => g.name.toLowerCase().includes(state.search));
        if (state.gameFilter === 'discount') data = data.filter(g => g.discountPct > 0 || g.onSale);
        else if (state.gameFilter === 'free') data = data.filter(g => g.isFree);
        else if (state.gameFilter === 'ea') data = data.filter(g => g.isEarlyAccess);
        else if (state.gameFilter === 'soon') data = data.filter(g => g.isComingSoon);
        // v1.11.0：只看史低 —— 判定源是史低扫描结果，未扫描时集合为空（列表会显示空态而不是假装有数据）
        else if (state.gameFilter === 'atlow') {
            const atLow = atLowIdSet(histLowAnalysis.results);
            data = data.filter(g => atLow.has(String(g.appId)));
        }
        // v1.1.0：仅显示已拥有（ownership 已检查且 owned === true）
        if (state.onlyOwned) data = data.filter(g => g._ownedChecked === true && g.owned === true);
        if (state.regionCmp.fetchedAt && state.regionCmp.filter === 'cheaper') {
            data = data.filter(g => { const s = rcSummary(g); return !!(s && s.saving != null && s.saving > 1); });
        } else if (state.regionCmp.fetchedAt && state.regionCmp.filter === 'sale') {
            data = data.filter(g => {
                const row = state.regionCmp.byApp[String(g.appId)];
                return !!row && rcSelected().some(cc => row[cc] && row[cc].cut > 0);
            });
        }
        // v1.1.1：类别视图筛选（'__all__' 或 null 不筛选）
        if (state.categoryView && state.categoryFilter && state.categoryFilter !== '__all__') {
            if (state.categoryFilter === '__uncat__') {
                data = data.filter(g => !Array.isArray(g.categoryIds) || g.categoryIds.length === 0);
            } else {
                data = data.filter(g => Array.isArray(g.categoryIds) && g.categoryIds.includes(state.categoryFilter));
            }
        }
        // v1.19.0：标签视图筛选（多选标签，任一匹配 / 同时包含）
        if (state.tagView && state.tagIds.length > 0) {
            data = data.filter(g => sweTagItemMatches(g, state.tagIds, state.tagMatchMode));
        }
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
        // v1.1.0：仅显示已拥有开启但拥有状态未检查时，后台检查后重新筛选
        if (state.onlyOwned && !state.ownershipChecked && state.items.length > 0 && !state.ownershipChecking) {
            state.ownershipChecking = true;
            const total = state.items.length;
            updateProgress(0, t('ownershipChecking', { done: 0, total }));
            ensureOwnershipForItems(state.items, (done, tot) => {
                updateProgress(Math.round(done / tot * 100), t('ownershipChecking', { done, total: tot }));
            }).then(() => {
                state.ownershipChecking = false;
                setTimeout(hideProgress, 600);
                applyFilters();
            }).catch(() => {
                state.ownershipChecking = false;
                setTimeout(hideProgress, 600);
                toast(t('ownershipCheckFailed'), 'error');
            });
        }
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
        // v1.0.8: onSale（bpo.active_discounts）也计入打折，避免 discount_pct=0 但有活动折扣的漏统
        const discounted = items.filter(i => i.discountPct > 0 || i.onSale);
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
            // v1.0.8: 用并集补集，避免 EA∩soon 重复扣减导致已发售为负/偏小
            released: n - items.filter(i => i.isEarlyAccess || i.isComingSoon).length,
            totalValue, totalOrig, saved: totalOrig - totalValue, avgPrice, medianPrice, avgDiscount, maxDiscount,
            yearSpan, earliest, topTags, platforms, types, avgReview, reviewCount: reviewScores.length,
            discountedRate: n ? discounted.length / n : 0,
            tagMap, timestamps,
        };
        return cachedStats;
    }

    function computePriceDistribution() {
        const ranges = [
            { key: 'free', label: t('priceFree'), count: 0, color: '#6366f1' },
            { key: 'lt50', label: t('priceLt50'), min: 0.01, max: 50, count: 0, color: '#06b6d4' },
            { key: '50_100', label: t('price50_100'), min: 50.01, max: 100, count: 0, color: '#3b82f6' },
            { key: '100_200', label: t('price100_200'), min: 100.01, max: 200, count: 0, color: '#8b5cf6' },
            { key: '200_500', label: t('price200_500'), min: 200.01, max: 500, count: 0, color: '#a855f7' },
            { key: 'gte500', label: t('priceGte500'), min: 500.01, max: Infinity, count: 0, color: '#ec4899' },
            // v1.0.5: 无价格分项——未发布/未定价游戏（finalPrice 为空且非免费），此前会被静默漏统
            { key: 'noPrice', label: t('priceNoPrice'), count: 0, color: '#64748b' },
        ];
        for (const item of state.items) {
            if (item.isFree) { ranges[0].count++; continue; }
            const p = item.finalPrice;
            if (!(p > 0)) { ranges[ranges.length - 1].count++; continue; }
            for (let i = 1; i < ranges.length - 1; i++) {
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
            else if (i.discountPct > 0 || i.onSale) onSale++;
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

    // v1.0.5 分析页专用：待上市游戏统计（发行时间 > 今天）
    // 维度：30天内 / 90天内 / 更远 / 未定日期；返回 null 表示无待上市游戏
    // v1.1.3: 增加 topList 字段——按发行日期升序取前 5，TBA 排到末尾（用户能一眼看出最近要上市的游戏）
    function computeUpcoming() {
        const DAY = 86400000;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nowMs = today.getTime();
        const items = state.items.filter(i => i.isComingSoon);
        if (items.length === 0) return null;
        const buckets = { d30: 0, d90: 0, later: 0, tba: 0 };
        let nearest = null;
        // 收集 Top 5 候选：{ms, name, appId, releaseDate, isTBA, daysLeft}
        const candidates = [];
        for (const item of items) {
            const ms = item.releaseDate ? new Date(item.releaseDate + 'T00:00:00').getTime() : NaN;
            if (!isFinite(ms)) { buckets.tba++; candidates.push({ ms: Infinity, name: item.name, appId: item.appId, releaseDate: item.releaseDate || '', isTBA: true, daysLeft: null }); continue; }
            const diff = ms - nowMs;
            if (diff <= 30 * DAY) buckets.d30++;
            else if (diff <= 90 * DAY) buckets.d90++;
            else buckets.later++;
            if (!nearest || ms < nearest.ms) nearest = { name: item.name, appId: item.appId, date: item.releaseDate, ms };
            candidates.push({ ms, name: item.name, appId: item.appId, releaseDate: item.releaseDate, isTBA: false, daysLeft: Math.max(0, Math.round(diff / DAY)) });
        }
        // 排序：TBA (Infinity) 排到末尾，有日期的按 ms 升序
        candidates.sort((a, b) => a.ms - b.ms);
        const topList = candidates.slice(0, 5);
        const rows = [
            { label: t('up30'), count: buckets.d30, color: '#10b981' },
            { label: t('up90'), count: buckets.d90, color: '#06b6d4' },
            { label: t('upLater'), count: buckets.later, color: '#8b5cf6' },
            { label: t('upTBA'), count: buckets.tba, color: '#64748b' },
        ];
        return { total: items.length, rows, nearest, topList };
    }

    // v1.1.0: 用户自定义愿望单类别分布（"我的类别"统计）
    // 返回 { rows: [{label, count, color, pct}], uncatCount, total } 或 null（无类别数据时）
    function computeCategoryDist() {
        const catNames = state.wishlistCategoryNames || {};
        const catMap = {};
        let uncatStats = { count: 0, totalValue: 0, paidCount: 0, discountCount: 0, comingSoonCount: 0, inLibraryCount: 0, freeCount: 0 };
        const colors = ['#8b5cf6', '#3b82f6', '#06b6d4', '#a855f7', '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#fb923c', '#22d3ee', '#34d399', '#f472b6', '#a78bfa', '#60a5fa', '#fbbf24'];
        for (const item of state.items) {
            const ids = Array.isArray(item.categoryIds) ? item.categoryIds : [];
            const isPaid = !item.isFree && item.finalPrice > 0;
            const isDisc = item.discountPct > 0 || item.onSale;
            const isSoon = !!item.isComingSoon;
            const isFree = !!item.isFree;
            const isOwned = item._ownedChecked && item.owned;
            if (ids.length === 0) {
                uncatStats.count++;
                if (isPaid) { uncatStats.totalValue += item.finalPrice; uncatStats.paidCount++; }
                if (isDisc) uncatStats.discountCount++;
                if (isSoon) uncatStats.comingSoonCount++;
                if (isOwned) uncatStats.inLibraryCount++;
                if (isFree) uncatStats.freeCount++;
                continue;
            }
            for (const id of ids) {
                const key = String(id);
                if (!catMap[key]) catMap[key] = {
                    count: 0, totalValue: 0, paidCount: 0,
                    discountCount: 0, comingSoonCount: 0, inLibraryCount: 0, freeCount: 0,
                    name: catNames[key] || ('#' + key),
                };
                const cs = catMap[key];
                cs.count++;
                if (isPaid) { cs.totalValue += item.finalPrice; cs.paidCount++; }
                if (isDisc) cs.discountCount++;
                if (isSoon) cs.comingSoonCount++;
                if (isOwned) cs.inLibraryCount++;
                if (isFree) cs.freeCount++;
            }
        }
        const entries = Object.entries(catMap).sort((a, b) => b[1].count - a[1].count);
        if (entries.length === 0 && uncatStats.count === 0) return null;
        const total = state.items.length;
        const rows = entries.map(([id, info], i) => ({
            id, label: info.name, count: info.count,
            color: colors[i % colors.length],
            pct: total > 0 ? info.count / total : 0,
            totalValue: info.totalValue,
            avgPrice: info.paidCount > 0 ? info.totalValue / info.paidCount : 0,
            discountCount: info.discountCount,
            comingSoonCount: info.comingSoonCount,
            inLibraryCount: info.inLibraryCount,
            freeCount: info.freeCount,
        }));
        const uncat = {
            id: '__uncat__', label: t('catUncategorized'), count: uncatStats.count,
            color: '#64748b', pct: total > 0 ? uncatStats.count / total : 0,
            totalValue: uncatStats.totalValue,
            avgPrice: uncatStats.paidCount > 0 ? uncatStats.totalValue / uncatStats.paidCount : 0,
            discountCount: uncatStats.discountCount,
            comingSoonCount: uncatStats.comingSoonCount,
            inLibraryCount: uncatStats.inLibraryCount,
            freeCount: uncatStats.freeCount,
        };
        return { rows, uncat, uncatCount: uncatStats.count, total, hasCategories: entries.length > 0 };
    }

    // ============================================================
    //  v1.19.0 分类标签视图（借鉴 datou1996/steam-tag-filter 思路）
    //  标签来源（Steam 公开商店接口，零 Key）：
    //    · IStoreBrowseService/GetItems/v1  data_request.include_tag_count=20 → 每个 appid 的社区标签 ID
    //    · IStoreService/GetLocalizedNameForTags/v1 → 标签 ID 按当前语言取名称
    //  本地缓存：按 appid 存标签 ID（null=已查过无标签），标签名单独缓存；
    //    标签 ID 与语言无关，切换语言只重取名称。
    //  限流：429/503 共享冷却 + 指数退避；批量 200 / 并发 2（对齐参考实现对愿望单页的保守值）。
    //  切片标记：测试从这里取纯逻辑（见 test/test-tag-view-1.19.0.js）
    // ============================================================
    // SWE_TAG_VIEW_PURE_BEGIN
    const SWE_TAG_CACHE_VERSION = 1;
    const SWE_TAG_BATCH_SIZE = 200;
    const SWE_TAG_FETCH_CONCURRENCY = 2;
    const SWE_TAG_MAX_PER_GAME = 20;

    /** 规范化标签 ID 列表：正整数、去重、保序、封顶 */
    function sweTagIdsNormalize(raw) {
        const out = [];
        if (!Array.isArray(raw)) return out;
        for (const v of raw) {
            const id = Number(v);
            if (!Number.isInteger(id) || id <= 0) continue;
            if (out.indexOf(id) >= 0) continue;
            out.push(id);
            if (out.length >= SWE_TAG_MAX_PER_GAME) break;
        }
        return out;
    }

    /** 解析 GetItems(include_tag_count) 的 store_items → { appid: [tagid...] | null }（null=已查过但无标签） */
    function sweParseTagStoreItems(storeItems) {
        const out = {};
        if (!Array.isArray(storeItems)) return out;
        for (const si of storeItems) {
            if (!si || typeof si !== 'object') continue;
            const rawId = si.appid !== undefined ? si.appid : (si.appId !== undefined ? si.appId : si.id);
            const appid = Number(rawId);
            if (!Number.isInteger(appid) || appid <= 0) continue;
            const ok = si.success !== 0 && si.success !== false;
            const rawTags = ok && Array.isArray(si.tags) ? si.tags : [];
            const ids = sweTagIdsNormalize(rawTags.map(tg => (tg && typeof tg === 'object') ? tg.tagid : tg));
            out[String(appid)] = ids.length ? ids : null;
        }
        return out;
    }

    /** 解析 GetLocalizedNameForTags 响应（兼容 {response:{tags}} 与 {tags}）→ { tagid: name } */
    function sweParseTagNames(resp) {
        const out = {};
        if (!resp || typeof resp !== 'object') return out;
        const r = (resp.response && typeof resp.response === 'object') ? resp.response : resp;
        const list = Array.isArray(r.tags) ? r.tags : [];
        for (const tag of list) {
            if (!tag || typeof tag !== 'object') continue;
            const id = Number(tag.tagid);
            const name = tag.name || tag.english_name || '';
            if (Number.isInteger(id) && id > 0 && name) out[String(id)] = String(name);
        }
        return out;
    }

    /** 合并标签名表（就地）；返回是否有变化 */
    function sweMergeTagNames(target, incoming) {
        let changed = false;
        if (!target || typeof target !== 'object' || !incoming || typeof incoming !== 'object') return false;
        for (const [id, name] of Object.entries(incoming)) {
            if (!name) continue;
            if (target[id] !== name) { target[id] = name; changed = true; }
        }
        return changed;
    }

    /** 标签缓存结构校验 */
    function sweTagCacheValid(obj) {
        return !!(obj && typeof obj === 'object'
            && obj.v === SWE_TAG_CACHE_VERSION
            && obj.apps && typeof obj.apps === 'object' && !Array.isArray(obj.apps)
            && obj.names && typeof obj.names === 'object' && !Array.isArray(obj.names));
    }

    /** 条目当前持有的标签 ID 集合（容忍对象/字符串/缺失） */
    function sweItemTagIdSet(item) {
        const out = new Set();
        const tags = item && Array.isArray(item.tags) ? item.tags : [];
        for (const tg of tags) {
            if (!tg) continue;
            const id = Number(typeof tg === 'object' ? tg.tagid : 0);
            if (Number.isInteger(id) && id > 0) out.add(id);
        }
        return out;
    }

    /** 未在标签缓存里的 appid 列表（保持原顺序） */
    function sweTagMissingAppIds(items, apps) {
        const out = [];
        const seen = new Set();
        const cacheApps = apps || {};
        for (const item of (Array.isArray(items) ? items : [])) {
            const appid = Number(item && item.appId);
            if (!Number.isInteger(appid) || appid <= 0 || seen.has(appid)) continue;
            seen.add(appid);
            if (!Object.prototype.hasOwnProperty.call(cacheApps, String(appid))) out.push(appid);
        }
        return out;
    }

    /** 已缓存的所有标签 ID（去重） */
    function sweCollectKnownTagIds(apps) {
        const set = new Set();
        if (!apps || typeof apps !== 'object') return [];
        for (const v of Object.values(apps)) {
            if (!Array.isArray(v)) continue;
            for (const id of v) {
                const n = Number(id);
                if (Number.isInteger(n) && n > 0) set.add(n);
            }
        }
        return Array.from(set);
    }

    /**
     * 把标签缓存写进条目（就地）：
     *  - 缓存为数组 → 用完整标签列表替换 item.tags（名称优先取 names，其次保留旧名，最后占位）；
     *  - 缓存为 null → Steam 已查过但无公开标签 → 清空 item.tags；
     *  - 缓存里没有该 appid → 保持条目原样（SSR / appdetails 拿到的标签不动）。
     * 返回发生变化的条目数。
     */
    function sweApplyTagCacheToItems(items, apps, names) {
        let changed = 0;
        if (!Array.isArray(items) || !apps || typeof apps !== 'object') return 0;
        for (const item of items) {
            if (!item) continue;
            const key = String(item.appId);
            if (!Object.prototype.hasOwnProperty.call(apps, key)) continue;
            const ids = Array.isArray(apps[key]) ? sweTagIdsNormalize(apps[key]) : [];
            const prev = Array.isArray(item.tags) ? item.tags : [];
            const prevById = new Map();
            for (const tg of prev) {
                const id = Number(tg && tg.tagid);
                if (Number.isInteger(id) && id > 0) prevById.set(id, tg);
            }
            const next = ids.map(id => {
                const cachedName = names && names[String(id)];
                const oldTag = prevById.get(id);
                const oldName = oldTag && oldTag.name && !/^Tag \d+$/.test(oldTag.name) ? oldTag.name : '';
                return { tagid: id, name: cachedName ? String(cachedName) : (oldName || ('Tag ' + id)), weight: (oldTag && oldTag.weight) || 0 };
            });
            const same = prev.length === next.length && prev.every((tg, i) => {
                const id = Number(tg && tg.tagid);
                return next[i] && id === next[i].tagid && (tg.name || '') === next[i].name;
            });
            if (!same) { item.tags = next; changed++; }
        }
        return changed;
    }

    /** 条目是否命中已选标签（空选择=全部命中；all=同时包含 / any=任一匹配） */
    function sweTagItemMatches(item, selectedIds, mode) {
        const sel = Array.isArray(selectedIds) ? selectedIds.map(Number).filter(n => Number.isInteger(n) && n > 0) : [];
        if (sel.length === 0) return true;
        const have = sweItemTagIdSet(item);
        if (have.size === 0) return false;
        if (mode === 'all') return sel.every(id => have.has(id));
        return sel.some(id => have.has(id));
    }

    /**
     * 标签分析：逐标签统计命中数 / 占比 / 价值 / 均价 / 折扣 / 待发售 / 已拥有；
     * selected 为「当前已选标签（按 mode 匹配）」子集的汇总（空选择=全部条目）。
     */
    function sweComputeTagAnalysis(items, selectedIds, mode) {
        const list = Array.isArray(items) ? items : [];
        const total = list.length;
        const rowsMap = {};
        let taggedCount = 0;
        const selected = { count: 0, pct: 0, totalValue: 0, paidCount: 0, avgPrice: 0, discountCount: 0, discountRate: 0, comingSoonCount: 0, inLibraryCount: 0, freeCount: 0 };
        for (const item of list) {
            if (!item) continue;
            const ids = sweItemTagIdSet(item);
            if (ids.size > 0) taggedCount++;
            const isPaid = !item.isFree && Number(item.finalPrice) > 0;
            const isDisc = Number(item.discountPct) > 0 || !!item.onSale;
            const isSoon = !!item.isComingSoon;
            const isOwned = item._ownedChecked === true && item.owned === true;
            const isFree = !!item.isFree;
            for (const id of ids) {
                let r = rowsMap[id];
                if (!r) r = rowsMap[id] = { id, name: '', count: 0, totalValue: 0, paidCount: 0, discountCount: 0, comingSoonCount: 0, inLibraryCount: 0, freeCount: 0 };
                r.count++;
                if (isPaid) { r.totalValue += Number(item.finalPrice) || 0; r.paidCount++; }
                if (isDisc) r.discountCount++;
                if (isSoon) r.comingSoonCount++;
                if (isOwned) r.inLibraryCount++;
                if (isFree) r.freeCount++;
            }
            if (sweTagItemMatches(item, selectedIds, mode)) {
                selected.count++;
                if (isPaid) { selected.totalValue += Number(item.finalPrice) || 0; selected.paidCount++; }
                if (isDisc) selected.discountCount++;
                if (isSoon) selected.comingSoonCount++;
                if (isOwned) selected.inLibraryCount++;
                if (isFree) selected.freeCount++;
            }
        }
        // 标签名从条目 tags 上回填（多条目取第一个真实名称）
        for (const item of list) {
            const tags = Array.isArray(item && item.tags) ? item.tags : [];
            for (const tg of tags) {
                const id = Number(tg && tg.tagid);
                if (!rowsMap[id] || rowsMap[id].name) continue;
                const nm = tg && tg.name;
                if (nm && !/^Tag \d+$/.test(nm)) rowsMap[id].name = String(nm);
            }
        }
        const rows = Object.values(rowsMap).map(r => ({
            id: r.id,
            name: r.name || ('Tag ' + r.id),
            count: r.count,
            pct: total ? r.count / total : 0,
            totalValue: r.totalValue,
            avgPrice: r.paidCount ? r.totalValue / r.paidCount : 0,
            discountCount: r.discountCount,
            discountRate: r.count ? r.discountCount / r.count : 0,
            comingSoonCount: r.comingSoonCount,
            inLibraryCount: r.inLibraryCount,
            freeCount: r.freeCount,
        })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN') || a.id - b.id);
        selected.pct = total ? selected.count / total : 0;
        selected.avgPrice = selected.paidCount ? selected.totalValue / selected.paidCount : 0;
        selected.discountRate = selected.count ? selected.discountCount / selected.count : 0;
        return { rows, taggedCount, untaggedCount: total - taggedCount, total, selected };
    }
    // SWE_TAG_VIEW_PURE_END

    const SWE_TAG_GM_KEY = 'swe_tag_cache_v1';
    const SWE_TAG_IDB_KEY = 'swe_kv_tag_cache';
    const SWE_TAG_BROWSE_API = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/';
    const SWE_TAG_NAME_API = 'https://api.steampowered.com/IStoreService/GetLocalizedNameForTags/v1/';

    let tagCache = { v: SWE_TAG_CACHE_VERSION, lang: '', apps: {}, names: {} };
    const tagLoad = { running: false, loaded: false, done: 0, total: 0, failedIds: [], nameFail: 0, error: '', promise: null };
    let tagLoadRetryAfter = 0;
    let _tagCacheSaveTimer = null;
    const _tagRate = { cooldownUntil: 0, level: 0 };

    async function loadTagCacheAsync() {
        if (tagLoad.loaded) return tagCache;
        try {
            if (typeof _sweKv !== 'undefined') { try { await _sweKv.loadAll(); } catch (e) { /* ignore */ } }
            const r = sweBigGet(SWE_TAG_GM_KEY, SWE_TAG_IDB_KEY);
            if (r && r.ready && sweTagCacheValid(r.value)) {
                tagCache = {
                    v: SWE_TAG_CACHE_VERSION,
                    lang: String(r.value.lang || ''),
                    apps: r.value.apps || {},
                    names: r.value.names || {},
                };
            }
        } catch (e) { console.warn('[SWE] load tag cache failed:', e); }
        tagLoad.loaded = true;
        return tagCache;
    }

    function flushTagCacheSave() {
        if (_tagCacheSaveTimer) { clearTimeout(_tagCacheSaveTimer); _tagCacheSaveTimer = null; }
        try {
            tagCache.v = SWE_TAG_CACHE_VERSION;
            sweBigSet(SWE_TAG_GM_KEY, SWE_TAG_IDB_KEY, tagCache);
        } catch (e) { /* ignore */ }
    }
    function scheduleTagCacheSave() {
        if (_tagCacheSaveTimer) return;
        _tagCacheSaveTimer = setTimeout(() => { _tagCacheSaveTimer = null; flushTagCacheSave(); }, 1500);
    }
    function clearTagCache() {
        if (_tagCacheSaveTimer) { clearTimeout(_tagCacheSaveTimer); _tagCacheSaveTimer = null; }
        tagCache = { v: SWE_TAG_CACHE_VERSION, lang: '', apps: {}, names: {} };
        tagLoad.loaded = true;
        tagLoad.failedIds = [];
        tagLoad.nameFail = 0;
        tagLoad.error = '';
        tagLoad.done = 0;
        tagLoad.total = 0;
        tagLoadRetryAfter = 0;
        try { sweBigSet(SWE_TAG_GM_KEY, SWE_TAG_IDB_KEY, null); } catch (e) { /* ignore */ }
        try { _sweKv.remove(SWE_TAG_IDB_KEY); } catch (e) { /* ignore */ }
    }

    /** 标签接口请求：429/503 共享冷却 + 指数退避（对齐参考实现） */
    async function sweTagFetchJson(url) {
        const maxAttempts = 4;
        let lastErr = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const wait = _tagRate.cooldownUntil - Date.now();
            if (wait > 0) await sleep(Math.min(wait, 15000));
            try {
                const body = await gmFetch(url, 'json');
                if (!body || typeof body !== 'object') throw new Error('响应格式异常');
                if (_tagRate.level > 0) _tagRate.level--;
                return (body.response && typeof body.response === 'object') ? body.response : body;
            } catch (e) {
                lastErr = e;
                const m = /HTTP (\d+)/.exec(String((e && e.message) || ''));
                const code = m ? Number(m[1]) : 0;
                if (code === 429 || code === 503) {
                    _tagRate.level = Math.min(5, _tagRate.level + 1);
                    _tagRate.cooldownUntil = Math.max(_tagRate.cooldownUntil, Date.now() + 2500 * _tagRate.level);
                }
                if (attempt < maxAttempts - 1) {
                    const delay = (code === 429 || code === 503)
                        ? Math.max(_tagRate.cooldownUntil - Date.now(), 1500 * Math.pow(2, Math.min(attempt, 3)))
                        : 500 * Math.pow(2, attempt);
                    await sleep(Math.min(delay, 15000));
                }
            }
        }
        throw lastErr || new Error('请求失败');
    }

    async function fetchTagStoreBatch(appIds, lang, cc) {
        const payload = {
            ids: appIds.map(appid => ({ appid: Number(appid) })),
            context: { language: lang, country_code: cc, steam_realm: 1 },
            data_request: { include_tag_count: SWE_TAG_MAX_PER_GAME },
        };
        const url = SWE_TAG_BROWSE_API + '?input_json=' + encodeURIComponent(JSON.stringify(payload));
        const resp = await sweTagFetchJson(url);
        return Array.isArray(resp.store_items) ? resp.store_items : [];
    }

    async function fetchTagNamesBatch(tagIds, lang) {
        const payload = { language: lang, tagids: tagIds.map(Number).filter(n => Number.isInteger(n) && n > 0) };
        const url = SWE_TAG_NAME_API + '?input_json=' + encodeURIComponent(JSON.stringify(payload));
        const resp = await sweTagFetchJson(url);
        return sweParseTagNames(resp);
    }

    /** 标签缓存写入条目后，同步重算当前已选标签的筛选结果（保留当前页码） */
    function sweRefreshFilteredAfterTagChange() {
        try {
            if (state.tagView && state.tagIds.length > 0) {
                const keepPage = state.page;
                state.filtered = getFilteredGames();
                state.page = keepPage;
            }
        } catch (e) { /* ignore */ }
    }

    /**
     * 确保当前愿望单条目的社区标签已尽量补齐（非阻塞调用方）。
     *  - 缓存命中：先写入条目并触发一次重渲（不打断输入/滚动）；
     *  - 缺失 appid：分批 GetItems（200/批、2 并发）→ 解析标签 ID → 解析缺失标签名；
     *  - 失败项不写缓存（保留缺失状态），本轮结束后 60s 冷却内不再自动重试，可点重试按钮。
     */
    async function ensureTagData(force) {
        if (!tagLoad.loaded) await loadTagCacheAsync();
        if (tagLoad.running) return tagLoad.promise;
        if (!state.items || state.items.length === 0) return;
        if (!force && Date.now() < tagLoadRetryAfter) return;
        const lang = STEAM_LANG_MAP[locale] || 'schinese';
        let changed = false;
        if (tagCache.lang && tagCache.lang !== lang) {
            // 标签 ID 与语言无关，切语言只重取名称
            tagCache.names = {};
            tagCache.lang = lang;
            changed = true;
        } else if (!tagCache.lang) {
            tagCache.lang = lang;
        }
        const applied = sweApplyTagCacheToItems(state.items, tagCache.apps, tagCache.names);
        if (applied > 0) { invalidateStats(); sweRefreshFilteredAfterTagChange(); changed = true; }
        const missing = sweTagMissingAppIds(state.items, tagCache.apps);
        const missingNames = sweCollectKnownTagIds(tagCache.apps).filter(id => !tagCache.names[String(id)]);
        if (missing.length === 0 && missingNames.length === 0) {
            tagLoad.loaded = true;
            if (changed && panelOpen) { try { renderActiveTabKeepView(); } catch (e) { /* ignore */ } }
            return;
        }
        tagLoad.running = true;
        tagLoad.error = '';
        tagLoad.failedIds = [];
        tagLoad.nameFail = 0;
        tagLoad.total = missing.length;
        tagLoad.done = 0;
        tagLoad.promise = (async () => {
            let hadFailure = false;
            try {
                const cc = state.currency?.cc || 'CN';
                const chunks = [];
                for (let i = 0; i < missing.length; i += SWE_TAG_BATCH_SIZE) chunks.push(missing.slice(i, i + SWE_TAG_BATCH_SIZE));
                let nextChunk = 0, processed = 0;
                const worker = async () => {
                    while (nextChunk < chunks.length) {
                        const chunk = chunks[nextChunk++];
                        try {
                            const storeItems = await fetchTagStoreBatch(chunk, lang, cc);
                            const parsed = sweParseTagStoreItems(storeItems);
                            for (const id of chunk) {
                                const key = String(id);
                                if (Object.prototype.hasOwnProperty.call(parsed, key)) tagCache.apps[key] = parsed[key];
                                else { tagLoad.failedIds.push(id); hadFailure = true; } // 接口没返回该项：不写空结果，等重试
                            }
                        } catch (e) {
                            console.warn('[SWE] tag batch failed:', e);
                            hadFailure = true;
                            for (const id of chunk) tagLoad.failedIds.push(id);
                        }
                        processed += chunk.length;
                        tagLoad.done = processed;
                        if (sweApplyTagCacheToItems(state.items, tagCache.apps, tagCache.names) > 0) sweRefreshFilteredAfterTagChange();
                        invalidateStats();
                        scheduleTagCacheSave();
                        if (panelOpen && (activeTab === 'wishlist' || activeTab === 'analytics')) {
                            try { renderActiveTabKeepView(); } catch (e) { /* ignore */ }
                        }
                        await sleep(CONFIG.API_DELAY);
                    }
                };
                const workers = [];
                for (let i = 0; i < SWE_TAG_FETCH_CONCURRENCY; i++) workers.push(worker());
                await Promise.all(workers);
                // 标签名称：当前语言下所有缺名的标签 ID
                const needNames = sweCollectKnownTagIds(tagCache.apps).filter(id => !tagCache.names[String(id)]);
                if (needNames.length) {
                    for (let i = 0; i < needNames.length; i += SWE_TAG_BATCH_SIZE) {
                        const part = needNames.slice(i, i + SWE_TAG_BATCH_SIZE);
                        try {
                            const names = await fetchTagNamesBatch(part, lang);
                            sweMergeTagNames(tagCache.names, names);
                        } catch (e) {
                            console.warn('[SWE] tag names failed:', e);
                            hadFailure = true;
                        }
                        await sleep(CONFIG.API_DELAY);
                    }
                    // 接口成功但仍有标签名缺失（如无效 tagid）：计为失败，走冷却避免每次渲染反复请求
                    tagLoad.nameFail = needNames.filter(id => !tagCache.names[String(id)]).length;
                    if (tagLoad.nameFail > 0) hadFailure = true;
                }
                if (sweApplyTagCacheToItems(state.items, tagCache.apps, tagCache.names) > 0) sweRefreshFilteredAfterTagChange();
                invalidateStats();
            } catch (e) {
                tagLoad.error = String((e && e.message) || e);
                hadFailure = true;
            } finally {
                if (hadFailure) tagLoadRetryAfter = Date.now() + 60000;
                flushTagCacheSave();
                tagLoad.loaded = true;
                tagLoad.running = false;
                tagLoad.promise = null;
                if (panelOpen) { try { renderActiveTabKeepView(); } catch (e) { /* ignore */ } }
            }
        })();
        return tagLoad.promise;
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

    // v1.0.4: 热力图按年绘制——单次遍历生成全局 dayMap + 按年 yearDayMaps
    function computeHeatmap() {
        const dayMap = {};
        const yearDayMaps = {};
        let firstTs = 0, lastTs = 0;
        state.items.forEach(item => {
            if (!item.addedTimestamp) return;
            const ts = item.addedTimestamp;
            const d = new Date(ts * 1000);
            const y = d.getFullYear();
            const key = y + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            dayMap[key] = (dayMap[key] || 0) + 1;
            const ym = yearDayMaps[y] || (yearDayMaps[y] = {});
            ym[key] = (ym[key] || 0) + 1;
            if (!firstTs || ts < firstTs) firstTs = ts;
            if (!lastTs || ts > lastTs) lastTs = ts;
        });
        const years = Object.keys(yearDayMaps).map(Number).sort((a, b) => a - b);
        return { dayMap, yearDayMaps, years, firstTs, lastTs };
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
    // 趋势曲线图：SVG area chart with smooth curve, gradient fill, data points, grid, axis labels
    function renderTrendChart(data) {
        if (!data || data.length === 0) return `<div class="swe-empty">${t('noData')}</div>`;
        const W = 640, H = 216;
        const padL = 44, padR = 16, padT = 30, padB = 26;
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

    // v1.0.4: 热力图按年绘制——年份选择器 + SVG 网格 + 图例/统计行，默认展示当年
    function renderHeatmap(hm) {
        if (!hm.years.length) return `<div class="swe-empty">${t('noData')}</div>`;

        const cellSize = 14, cellGap = 3, cellStep = cellSize + cellGap;
        const labelW = 24, yearH = 14, monthH = 16;
        const monthNames = t('monthLabels');
        const dayNames = ['', t('mon'), '', t('wed'), '', t('fri'), ''];
        // 紫色 5 级色阶（暗→亮），与主题一致
        const colors = ['rgba(255,255,255,0.05)', 'rgba(139,92,246,0.25)', 'rgba(139,92,246,0.45)', 'rgba(139,92,246,0.68)', '#a78bfa'];
        function heatColor(count) {
            if (count <= 0) return colors[0];
            if (count === 1) return colors[1];
            if (count === 2) return colors[2];
            if (count <= 4) return colors[3];
            return colors[4];
        }
        const fmtD = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const legend = `<div class="swe-heatmap-legend"><span>${t('heatmapLess')}</span>${colors.map(c => `<span class="swatch" style="background:${c}"></span>`).join('')}<span>${t('heatmapMore')}</span></div>`;

        // 构建单个视图（某一年 / 全部）：SVG + 底部统计/图例行
        // showYearRow: 是否渲染顶部年份标签与分隔线（仅"全部"跨年视图需要）
        function buildView(viewDayMap, rangeStartDate, rangeEndDate, avgSpanDays, showYearRow) {
            const globalStart = new Date(rangeStartDate);
            globalStart.setHours(0, 0, 0, 0);
            const endDate = new Date(rangeEndDate);
            endDate.setHours(0, 0, 0, 0);
            const gridStart = new Date(globalStart);
            gridStart.setDate(gridStart.getDate() - globalStart.getDay());
            const totalDays = Math.floor((endDate - gridStart) / 86400000) + 1;
            const totalWeeks = Math.ceil(totalDays / 7);
            const topH = (showYearRow ? yearH : 0) + monthH;
            const svgW = labelW + totalWeeks * cellStep + 8;
            const svgH = topH + 7 * cellStep + 8;

            let maxDaily = 0, total = 0;
            for (const k in viewDayMap) { if (viewDayMap[k] > maxDaily) maxDaily = viewDayMap[k]; total += viewDayMap[k]; }
            const avgDaily = (total / Math.max(1, avgSpanDays)).toFixed(2);

            const cellParts = [], monthLabelPositions = [], yearBoundaries = [];
            let lastMonth = -1, lastYear = -1;
            const startMs = globalStart.getTime(), endMs = endDate.getTime();
            for (let w = 0; w < totalWeeks; w++) {
                for (let d = 0; d < 7; d++) {
                    const cellTs = gridStart.getTime() + (w * 7 + d) * 86400000;
                    if (cellTs < startMs || cellTs > endMs) continue;
                    const cellDate = new Date(cellTs);
                    const key = cellDate.getFullYear() + '-' + String(cellDate.getMonth() + 1).padStart(2, '0') + '-' + String(cellDate.getDate()).padStart(2, '0');
                    const cnt = viewDayMap[key] || 0;
                    const x = labelW + w * cellStep, y = topH + d * cellStep;
                    if (cnt > 0) {
                        cellParts.push(`<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2" fill="${heatColor(cnt)}"><title>${key} · ${cnt}</title></rect>`);
                    } else {
                        cellParts.push(`<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2" fill="${colors[0]}"/>`);
                    }
                    if (d === 0) {
                        if (cellDate.getMonth() !== lastMonth) {
                            lastMonth = cellDate.getMonth();
                            monthLabelPositions.push({ w, month: cellDate.getMonth() });
                        }
                        if (showYearRow && cellDate.getFullYear() !== lastYear) {
                            lastYear = cellDate.getFullYear();
                            yearBoundaries.push({ w, year: cellDate.getFullYear() });
                        }
                    }
                }
            }
            // 年份分隔线 + 年份标签（仅跨年视图；首个边界不画线避免与轴重叠）
            const yearParts = [];
            for (const yb of yearBoundaries) {
                if (yb.w > 0) {
                    const lineX = labelW + yb.w * cellStep - cellGap / 2;
                    yearParts.push(`<line x1="${lineX}" y1="${yearH}" x2="${lineX}" y2="${topH + 7 * cellStep}" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-dasharray="2,2"/>`);
                }
                yearParts.push(`<text x="${labelW + yb.w * cellStep}" y="${yearH - 3}" fill="#e2e8f0" font-size="10" font-weight="700">${yb.year}</text>`);
            }
            const monthParts = monthLabelPositions.map(ml =>
                `<text x="${labelW + ml.w * cellStep}" y="${topH - 5}" fill="#94a3b8" font-size="10">${monthNames[ml.month]}</text>`
            ).join('');
            const dayParts = [];
            for (let di = 0; di < 7; di++) {
                if (dayNames[di]) dayParts.push(`<text x="0" y="${topH + di * cellStep + 11}" fill="#64748b" font-size="10">${dayNames[di]}</text>`);
            }
            const svgStr = `<svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" style="display:block;">${yearParts.join('')}${monthParts}${dayParts.join('')}${cellParts.join('')}</svg>`;

            const summary = `<div class="swe-heatmap-summary">
                <span>${t('heatmapTotal')}: <b>${total}</b></span>
                <span>${t('heatmapPeak')}: <b style="color:#fbbf24">${maxDaily}</b></span>
                <span>${t('heatmapAvg')}: <b>${avgDaily}</b></span>
                <span class="swe-heatmap-range">${fmtD(globalStart)} ~ ${fmtD(endDate)}</span>
            </div>`;
            return `<div class="swe-heatmap-scroll">${svgStr}</div><div class="swe-heatmap-footer">${summary}${legend}</div>`;
        }

        // 预计算各视图：每年一个单年视图 + 跨年"全部"视图
        const nowYear = new Date().getFullYear();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const views = {};
        for (const y of hm.years) {
            const yStart = new Date(y, 0, 1);
            const yEnd = y === nowYear ? today : new Date(y, 11, 31);
            const avgSpan = Math.floor((yEnd - yStart) / 86400000) + 1;
            views[String(y)] = buildView(hm.yearDayMaps[y], yStart, yEnd, avgSpan, false);
        }
        const allAvgSpan = Math.max(1, Math.ceil((hm.lastTs - hm.firstTs) / 86400) + 1);
        views.all = buildView(hm.dayMap, new Date(hm.firstTs * 1000), today, allAvgSpan, true);
        heatmapViews = views;

        // 年份选择器（最新在前，末尾"全部"），默认展示当年（当年无数据则最新年份）；仅一年时不显示
        let filterHtml = '', defaultView = 'all';
        if (hm.years.length > 1) {
            defaultView = hm.yearDayMaps[nowYear] ? String(nowYear) : String(hm.years[hm.years.length - 1]);
            const btns = [...hm.years].reverse().map(y =>
                `<button class="swe-trend-toggle-btn swe-hm-year-btn${String(y) === defaultView ? ' active' : ''}" data-year="${y}">${y}</button>`
            ).join('');
            filterHtml = `<div class="swe-trend-toggle swe-hm-year-filter">${btns}<button class="swe-trend-toggle-btn swe-hm-year-btn" data-year="all">${t('heatmapAll')}</button></div>`;
        } else {
            defaultView = String(hm.years[0]);
        }

        return `<div class="swe-heatmap-block">
            ${filterHtml}
            <div class="swe-heatmap-body">${views[defaultView]}</div>
        </div>`;
    }

    // ============================================================
    //  v1.2.2 年度大作数据（参考 steam-friend-manager 精品游戏模块）
    // ============================================================
    // v1.4.31 加固：年度大作数据源 —— 双 base + GM 持久化 + 失败退避。
    // 旧实现三个坑：① 单 base 且是 raw.githubusercontent（国内经常不可达）；
    // ② 数据只存内存，每次开页重拉，失败后整个会话缺失且无提示；
    // ③ _aaaLoadFailed 一旦置位就永不重试（网络恢复了也不行）。
    // 现在：jsdelivr 镜像优先（2026-11 实测 200）→ raw 回退；成功写 GM（24h TTL），
    // 失败记 failAt 走 10 分钟退避，退避内不打网络、回落 GM 旧数据（stale）；
    // 退避过后允许下次渲染重新尝试 —— 网络恢复后标记会自己回来。
    const AAA_JSON_BASES = [
        'https://cdn.jsdelivr.net/gh/SmallFork/json@main/2026.json',
        'https://raw.githubusercontent.com/SmallFork/json/main/2026.json',
    ];
    const AAA_GM_KEY = 'swe_aaa_cache_v1';
    const AAA_TTL = 24 * 3600 * 1000;        // 年度名单随年份推进，1 天足够新鲜
    const AAA_BACKOFF = 10 * 60 * 1000;      // 失败退避：10 分钟内不重复打网络
    let _aaaGamesCache = null;   // 缓存全部年度大作数据（内存态）
    let _aaaLoadFailed = false;  // 本次尝试彻底失败且无任何可回落数据
    let _aaaLoading = false;

    function aaaCacheRead() {
        try {
            const raw = GM_getValue(AAA_GM_KEY, '');
            if (!raw) return null;
            const rec = typeof raw === 'string' ? JSON.parse(raw) : raw;
            // ★ 不能要求 rec.data：失败记录只有 failAt 没有 data，
            //   读不出来退避就永远失效（测试 A5 抓住过这个 bug）
            return rec || null;
        } catch (e) { return null; }
    }
    function aaaCacheWrite(data) {
        try { GM_setValue(AAA_GM_KEY, JSON.stringify({ data, fetchedAt: Date.now() })); } catch (e) { /* ignore */ }
    }
    function aaaCacheTouchFail() {
        try {
            const rec = aaaCacheRead() || {};
            rec.failAt = Date.now();
            GM_setValue(AAA_GM_KEY, JSON.stringify(rec));
        } catch (e) { /* ignore */ }
    }
    function aaaBackoffActive(rec) {
        return !!(rec && rec.failAt && (Date.now() - rec.failAt) < AAA_BACKOFF);
    }

    // 获取年度大作列表（数组格式: [{name, date, appid}]）
    function getAaaAllGames() {
        if (!_aaaGamesCache) return [];
        if (Array.isArray(_aaaGamesCache)) return _aaaGamesCache;
        const all = [];
        Object.values(_aaaGamesCache).forEach(v => { if (Array.isArray(v)) all.push(...v); });
        return all;
    }

    // 异步加载年度大作数据（仅加载一次，后续读缓存；失败按退避窗口允许重试）
    function loadAaaGamesData() {
        if (_aaaGamesCache || _aaaLoading) return;
        const rec = aaaCacheRead();
        // ① GM 持久缓存新鲜 → 直接用，零网络
        if (rec && rec.data && (Date.now() - (rec.fetchedAt || 0)) < AAA_TTL) {
            _aaaGamesCache = rec.data;
            _aaaLoadFailed = false;
            return;
        }
        // ② 退避期内不打网络：有旧数据回落 stale（卡片照常展示），没有才保持隐藏
        if (aaaBackoffActive(rec)) {
            if (rec && rec.data) { _aaaGamesCache = rec.data; _aaaLoadFailed = false; }
            return;
        }
        _aaaLoading = true;
        const tryBase = (i) => {
            if (i >= AAA_JSON_BASES.length) {
                // ③ 两个 base 都失败：记 failAt（下次渲染退避后才重试），回落 stale 或如实报缺
                _aaaLoading = false;
                aaaCacheTouchFail();
                if (rec && rec.data) { _aaaGamesCache = rec.data; _aaaLoadFailed = false; }
                else { _aaaLoadFailed = true; }
                if (activeTab === 'overview') renderActiveTab();
                return;
            }
            GM_xmlhttpRequest({
                method: 'GET', url: AAA_JSON_BASES[i], timeout: 15000,
                onload(resp) {
                    try {
                        const data = JSON.parse(resp.responseText);
                        if (!data || typeof data !== 'object') throw new Error('bad payload');
                        _aaaGamesCache = data;
                        _aaaLoadFailed = false;
                        _aaaLoading = false;
                        aaaCacheWrite(data);
                        // 加载完成后刷新概览标签页（如果当前正在显示）
                        if (activeTab === 'overview') renderActiveTab();
                    } catch (e) { tryBase(i + 1); }
                },
                onerror() { tryBase(i + 1); },
                ontimeout() { tryBase(i + 1); }
            });
        };
        tryBase(0);
    }

    // 解析中文日期格式 "2026年1月22日" → Date
    function parseAaaDate(dateStr) {
        if (!dateStr) return null;
        const m = String(dateStr).match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
        if (m) return new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        return null;
    }

    // 匹配愿望单中的年度大作：即将发售的大作 或 未拥有的已发售大作
    function computeAaaWishlist() {
        const aaaGames = getAaaAllGames();
        if (!aaaGames.length) return null;
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        // 建立愿望单 appid → item 索引
        const wlMap = new Map(state.items.map(it => [String(it.appId), it]));
        const matched = [];
        for (const game of aaaGames) {
            const appid = String(game.appid);
            const wlItem = wlMap.get(appid);
            if (!wlItem) continue; // 不在愿望单中，跳过
            const releaseDate = parseAaaDate(game.date);
            const isComingSoon = releaseDate ? releaseDate >= now : !!wlItem.isComingSoon;
            const isOwned = wlItem._ownedChecked && wlItem.owned;
            // 匹配条件：即将发售的大作 或 未拥有的已发售大作
            if (isComingSoon || !isOwned) {
                matched.push({
                    appId: game.appid,
                    name: wlItem.name || game.name,
                    date: game.date || '',
                    releaseDate,
                    isComingSoon,
                    isOwned,
                    price: wlItem.finalPrice > 0 ? wlItem.finalPrice : null,
                    formattedPrice: wlItem.formattedPrice || '',
                    discountPct: wlItem.discountPct || 0,
                });
            }
        }
        // 排序：即将发售优先（按日期升序），然后未拥有的已发售
        matched.sort((a, b) => {
            if (a.isComingSoon && !b.isComingSoon) return -1;
            if (!a.isComingSoon && b.isComingSoon) return 1;
            if (a.releaseDate && b.releaseDate) return a.releaseDate - b.releaseDate;
            if (a.releaseDate) return -1;
            if (b.releaseDate) return 1;
            return 0;
        });
        return matched.length > 0 ? matched.slice(0, 10) : [];
    }

    // 渲染大作夙愿卡片
    function renderAaaWishCard() {
        // 触发异步加载（首次）
        loadAaaGamesData();
        if (!_aaaGamesCache && !_aaaLoadFailed) {
            // 数据还在加载中，静默不展示（避免闪烁）
            return '';
        }
        if (_aaaLoadFailed && !_aaaGamesCache) return '';
        const matched = computeAaaWishlist();
        if (!matched || matched.length === 0) return '';
        const itemsHtml = matched.map(g => {
            const storeUrl = `https://store.steampowered.com/app/${g.appId}`;
            const posterUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appId}/capsule_231x87.jpg`;
            // 日期显示（静默失败：无日期则不展示）
            const dateHtml = g.date ? `<span class="swe-aaa-date">${escapeHTML(g.date)}</span>` : '';
            // 价格显示（静默失败：无价格则不展示）
            const priceHtml = g.formattedPrice
                ? `<span class="swe-aaa-price">${escapeHTML(g.formattedPrice)}</span>`
                : (g.price ? `<span class="swe-aaa-price">${fmtPrice(g.price)}</span>` : '');
            // 状态徽章
            let badgeHtml = '';
            if (g.isComingSoon) badgeHtml = `<span class="swe-aaa-badge soon">${t('aaaWishSoon')}</span>`;
            else if (g.isOwned) badgeHtml = `<span class="swe-aaa-badge owned">${t('aaaWishOwned')}</span>`;
            else badgeHtml = `<span class="swe-aaa-badge not-owned">${t('aaaWishNotOwned')}</span>`;
            return `<a class="swe-aaa-item" href="${storeUrl}" target="_blank" rel="noopener" title="${escapeHTML(g.name)}">
                <img class="swe-aaa-poster" src="${posterUrl}" loading="lazy" alt="" data-swe-onerror="self">
                <div class="swe-aaa-body">
                    <div class="swe-aaa-name">${escapeHTML(g.name)}</div>
                    <div class="swe-aaa-meta">${dateHtml}${priceHtml}</div>
                </div>
                ${badgeHtml}
            </a>`;
        }).join('');
        return `<div class="swe-overview-card">
            <div class="swe-overview-card-title">${ICONS.trophy}<span>${t('chartAaaWish')}</span><span class="swe-overview-card-sub">${t('aaaWishSub')}</span></div>
            <div class="swe-aaa-list">${itemsHtml}</div>
        </div>`;
    }

    // ============================================================
    //  概览标签页（参考 steam-friend-manager 仪表盘设计）
    //  视角：数量 / 价值 / 节省 / 折扣 / 质量
    //  注：类型 / 平台 / 评价 / 优先级 留给"分析"，年度 / 热力 / 时间线 留给"趋势"
    // ============================================================
    function renderOverview() {
        const s = computeStats();
        // v1.14.0: 整页骨架只在「一条数据都没有」时出现；其余情况逐块放行（见 sweBlockGate）
        if (statsLoadingActive()) return renderStatsLoadingHtml();
        if (s.n === 0) return `<div class="swe-content"><div class="swe-empty">${t('noData')}</div></div>`;
        const cur = state.currency;
        const curSub = cur ? `${cur.symbol} ${cur.id}` : '';

        // ── 顶部 KPI 行：5 个不同视角的紧凑卡片（横向布局） ──
        // 总价值已由下方环形图中心展示，故此处不放
        // v1.14.0: 每张 KPI 标注自己依赖的数据维度，覆盖度不够时单独出骨架（其余照常显示）
        const kpiCards = [
            { cls: 'kpi-total', icon: ICONS.heart, val: s.n, lbl: t('kpiTotal'), sub: curSub, color: '#f43f5e', bg: 'rgba(244,63,94,0.15)', need: 'name' },
            { cls: 'kpi-avg', icon: ICONS.dollar, val: fmtPrice(s.avgPrice), lbl: t('kpiAvgPrice'), sub: `${s.priced} ${t('games')}`, color: '#10b981', bg: 'rgba(16,185,129,0.15)', need: 'price' },
            { cls: 'kpi-saved', icon: ICONS.gift, val: fmtPriceCompact(s.saved), lbl: t('kpiSaved'), sub: pct(s.discountedRate) + ' ' + t('kpiSale'), color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', need: 'price' },
            { cls: 'kpi-discount', icon: ICONS.fire, val: s.discounted, lbl: t('kpiSale'), sub: `${t('kpiAvgDiscount')} ${s.avgDiscount.toFixed(0)}%`, color: '#a855f7', bg: 'rgba(168,85,247,0.15)', need: 'price' },
            { cls: 'kpi-review', icon: ICONS.star, val: s.avgReview ? s.avgReview.toFixed(0) + '%' : '—', lbl: t('kpiAvgReview'), sub: `${s.reviewCount || 0} ${t('games')}`, color: '#06b6d4', bg: 'rgba(6,182,212,0.15)', need: 'review' },
        ];
        const kpiHtml = `<div class="swe-overview-kpis">${kpiCards.map(k => {
            const card = `
            <div class="swe-overview-kpi">
                <div class="swe-overview-kpi-ico" style="background:${k.bg};color:${k.color}">${k.icon}</div>
                <div class="swe-overview-kpi-body">
                    <div class="swe-overview-kpi-val" title="${k.val}">${k.val}</div>
                    <div class="swe-overview-kpi-lbl">${k.lbl}</div>
                    ${k.sub ? `<div class="swe-overview-kpi-sub" title="${k.sub}">${k.sub}</div>` : ''}
                </div>
            </div>`;
            // v1.14.0：逐张 KPI 门控 —— 覆盖度不够的那张出骨架，其余照常出真实数据
            return sweBlockGate(k.need, card, sweBlockSkeleton('kpi'));
        }).join('')}</div>`;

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

        // v1.2.2: 大作夙愿栏目（折扣TOP下方）
        const aaaWishCard = renderAaaWishCard();

        // v1.2.2: KPI 固定在滚动容器外部，滚动从下方内容开始
        // v1.11.0: 史低汇总条与 KPI 同处常驻区（不进滚动容器），概览页也能一眼看到史低口径与扫描范围
        // v1.14.0: 图表逐块门控 —— 价值构成 / 价格分布 / TOP 折扣依赖价格维度，状态分布依赖发售状态；
        //          覆盖度不够的块出同形状骨架，其余照常出真实数据，后台补充过程中逐块实时刷新
        const gValue = sweBlockGate('price', valueCard, sweBlockSkeleton('chart'));
        const gStatus = sweBlockGate('release', statusCard, sweBlockSkeleton('chart'));
        const gTopDisc = topDiscCard ? sweBlockGate('price', topDiscCard, sweBlockSkeleton('chart')) : '';
        const gPrice = sweBlockGate('price', priceCard, sweBlockSkeleton('chart'));
        return `<div class="swe-overview-kpi-header">${kpiHtml}${renderHistLowBar()}</div>
        <div class="swe-content">
            ${sweCoverageNoteHtml()}
            <div class="swe-overview-stack">
                <div class="swe-overview-duo">${gValue}${gStatus}</div>
                ${gTopDisc}
                ${aaaWishCard}
                ${gPrice}
            </div>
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

    // CDN 基础 + 完整 fallback 链（参考 v1.58 faLoadCover + steam-activity-modern-4.3）
    const SWE_CDN_CF = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
    const SWE_CDN_AKAMAI = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/';
    // v1.4.5: 链方向化重排（竖版卡片竖版资产优先 / 横板封面高清优先）——
    //   旧卡片链以横版 header.jpg 置顶，2:3 竖版卡片恒显示横图裁切错位；
    //   旧封面链以低清 capsule_231x87 置顶，大容器拉伸模糊
    // 卡片（竖图 2:3）封面链：竖版 2x 高清置顶 → 竖版 1x → 横版兜底（链尾横版加载成功 = 竖版缺失标记）
    const SWE_CARD_CHAIN = ['library_600x900_2x.jpg', 'library_600x900.jpg', 'header.jpg', 'capsule_231x87.jpg'];
    // 列表（横图 7:3）封面链：先用 akamai header（加载快、小行尺寸足够），再 capsule 回退
    const SWE_LIST_CHAIN = ['header.jpg', 'capsule_231x87.jpg', 'capsule_184x69.jpg', 'capsule_467x181.jpg'];
    // 横板封面视图专用链（横版胶囊图，184/69 比例）：高清 capsule_467x181 置顶
    const SWE_COVER_CHAIN = ['capsule_467x181.jpg', 'capsule_231x87.jpg', 'capsule_184x69.jpg', 'capsule_231x87.png', 'capsule_184x69.png', 'header.jpg'];
    // 最终 SVG placeholder（兜底显示）
    const SWE_SVG_PLACEHOLDER = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 100'%3E%3Crect fill='%231a1f3a' width='200' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%2364748b' font-family='system-ui' font-size='11'%3E🎮 No Image%3C/text%3E%3C/svg%3E";
    // 缓存：appid → 已确认 url(空字符串表示"已确认无图")
    const _sweCapsuleCache = new Map();
    // 缓存：appid → 等待解析的 promise list
    const _sweCapsuleWaiters = new Map();
    // v1.0.3：已验证可用的封面 URL 缓存（参考 v1.58 _faCoverGood）
    // v1.4.5：按视图方向分槽（card/list/cover 独立键 kind:appid），替代扁平 appid 键——
    //   扁平缓存令横版视图（list/cover）记录的横版 URL 被竖版卡片直接加载，
    //   2:3 容器 object-fit:cover 裁切错位（本次要修的体验不一致根因）。
    //   各槽位仅由同视图加载写入：card 槽竖版条目 = 竖版资产直用；
    //   card 槽横版条目 = 竖版链已耗尽的会话级标记，读取时作横版替代直用（letterbox 完整显示）
    const _sweCoverGood = new Map();
    // 竖版资产判定：library_600x900 族（含 2x 变体）；header/capsule 均为横版
    function _sweIsVerticalUrl(u) {
        return typeof u === 'string' && u.indexOf('library_600x900') >= 0;
    }
    function _sweGoodKey(kind, id) { return kind + ':' + id; }
    // 读取某视图的 good URL（空 = 无可用条目）
    function sweGoodUrl(appId, kind) {
        return _sweCoverGood.get(_sweGoodKey(kind, String(appId))) || '';
    }
    // v1.1.9：封面 URL 持久化缓存（跨会话）
    // v1.4.5：结构方向化（swe_cover_url_v2）——
    //   - key: appid (string)
    //   - value: { ts: number, card?: string, list?: string, cover?: string }
    //   - 每视图独立槽位，读取按视图取槽，杜绝 v1 扁平单 URL 结构下
    //     横版 URL 被竖版卡片复用的错位问题
    //   - 旧 swe_cover_url_v1 自动迁移：竖版 URL → card 槽；横版 URL → list 槽
    //     （旧缓存主体为 header/capsule 横版 URL；cover 槽留空走高清链首 capsule_467x181 自填）
    //   - 陈旧驱逐：ts 超过 SWE_COVER_TTL（30 天）的条目载入时淘汰（Steam 资产 hash 路径可能变更）
    //   - 容量上限 500，超过按 LRU(ts) 淘汰
    //   - 解决"特殊游戏多次降级后才能加载"问题：首次会话降级成功后写入，
    //     后续会话直接命中持久化 URL 跳过整条 fallback 链
    const SWE_COVER_URL_KEY = 'swe_cover_url_v2';
    const SWE_COVER_URL_V1_KEY = 'swe_cover_url_v1';
    const SWE_COVER_URL_MAX = 500;
    const SWE_COVER_TTL = 30 * 24 * 60 * 60 * 1000;
    let _sweCoverUrlPersisted = null; // null=未加载, {} 或 {appid: {...}}
    function _sweMigrateCoverV1() {
        let rawV1 = null;
        try { rawV1 = GM_getValue(SWE_COVER_URL_V1_KEY); } catch (e) { return null; }
        if (!rawV1 || typeof rawV1 !== 'object') return null;
        const out = {};
        for (const id in rawV1) {
            const ent = rawV1[id];
            if (!ent || !ent.url) continue;
            if (_sweIsVerticalUrl(ent.url)) out[id] = { ts: ent.ts || Date.now(), card: ent.url };
            else out[id] = { ts: ent.ts || Date.now(), list: ent.url };
        }
        return out;
    }
    function loadCoverUrlPersisted() {
        if (_sweCoverUrlPersisted !== null) return _sweCoverUrlPersisted;
        _sweCoverUrlPersisted = {};
        let needWrite = false;
        try {
            const raw = _sweGmPersist.mergeRead(SWE_COVER_URL_KEY, GM_getValue(SWE_COVER_URL_KEY));  // v1.7.1: GM + localStorage 镜像合并
            if (raw && typeof raw === 'object') {
                _sweCoverUrlPersisted = raw;
            } else {
                const migrated = _sweMigrateCoverV1();
                if (migrated) { _sweCoverUrlPersisted = migrated; needWrite = true; }
            }
        } catch (e) { /* ignore */ }
        // 陈旧条目驱逐（TTL 30 天）
        const now = Date.now();
        for (const id in _sweCoverUrlPersisted) {
            const ent = _sweCoverUrlPersisted[id];
            if (!ent || typeof ent !== 'object' || !ent.ts || (now - ent.ts) > SWE_COVER_TTL) {
                delete _sweCoverUrlPersisted[id];
                needWrite = true;
            }
        }
        // 同步预热到内存缓存 _sweCoverGood（按视图槽位）
        const cur = _sweCoverUrlPersisted;
        for (const id in cur) {
            const ent = cur[id];
            if (!ent) continue;
            if (ent.card) _sweCoverGood.set(_sweGoodKey('card', id), ent.card);
            if (ent.list) _sweCoverGood.set(_sweGoodKey('list', id), ent.list);
            if (ent.cover) _sweCoverGood.set(_sweGoodKey('cover', id), ent.cover);
        }
        // 迁移/驱逐结果立即落盘（含旧 v1 键清空），每会话一次性开销
        if (needWrite) {
            _sweGmPersist.gmSet(SWE_COVER_URL_KEY, cur);  // v1.7.1: 安全写（镜像 + 吞异步拒绝）
            try { GM_setValue(SWE_COVER_URL_V1_KEY, {}); } catch (e) { /* ignore */ }
        }
        return _sweCoverUrlPersisted;
    }
    // 写入单条（带 LRU 淘汰 + 异步落盘）
    let _sweCoverUrlWriteTimer = null;
    let _sweCoverUrlWriteDirty = false;
    function setCoverUrlPersisted(appId, url, view) {
        if (!appId || !url) return;
        const id = String(appId);
        if (view !== 'card' && view !== 'list' && view !== 'cover') view = 'card';
        const container = loadCoverUrlPersisted();
        let ent = container[id];
        if (!ent || typeof ent !== 'object') ent = container[id] = {};
        ent[view] = url;
        ent.ts = Date.now(); // LRU: 写过的视为最新
        const ids = Object.keys(container);
        if (ids.length > SWE_COVER_URL_MAX) {
            ids.sort((a, b) => (container[a].ts || 0) - (container[b].ts || 0));
            while (ids.length > SWE_COVER_URL_MAX) {
                delete container[ids.shift()];
            }
        }
        _sweCoverUrlWriteDirty = true;
        // v1.7.1: 2s 尾沿合并节流（旧 50ms 在 ScriptCat 下整表写风暴打爆消息通道）；
        //   页面隐藏/卸载前 flushCoverUrlPersisted 兜底，不丢数据
        if (_sweCoverUrlWriteTimer) return;
        _sweCoverUrlWriteTimer = setTimeout(() => {
            _sweCoverUrlWriteTimer = null;
            if (!_sweCoverUrlWriteDirty) return;
            _sweCoverUrlWriteDirty = false;
            _sweGmPersist.gmSet(SWE_COVER_URL_KEY, container);
        }, 2000);
    }
    // 立即刷写（清缓存前 / 卸载前使用）
    function flushCoverUrlPersisted() {
        if (_sweCoverUrlWriteTimer) {
            clearTimeout(_sweCoverUrlWriteTimer);
            _sweCoverUrlWriteTimer = null;
        }
        if (_sweCoverUrlWriteDirty && _sweCoverUrlPersisted) {
            _sweCoverUrlWriteDirty = false;
            _sweGmPersist.gmSet(SWE_COVER_URL_KEY, _sweCoverUrlPersisted);
        }
    }
    // 清空持久化缓存（清全部缓存入口）
    function clearCoverUrlPersisted() {
        _sweCoverUrlPersisted = {};
        _sweCoverGood.clear();
        _sweGmPersist.gmSet(SWE_COVER_URL_KEY, {});
        try { GM_setValue(SWE_COVER_URL_V1_KEY, {}); } catch (e) { /* ignore */ }
    }

    // 卡片图片 HTML（不带 onerror 链，错误由全局委托器处理）
    // 优先使用 akamai CDN（参考好友管理器策略，通常加载更快）
    // v1.1.9：src 优先使用持久化缓存的最终 URL（loadCoverUrlPersisted 已同步预热 _sweCoverGood）
    // v1.4.5：good 按视图分槽——card 槽竖版条目直用；card 槽横版条目（竖版缺失标记）
    //   作横版替代直用（load 时加 swe-img-wide letterbox），无槽位走竖版 2x 高清链首
    function getCardImgHtml(appId, name) {
        const id = String(appId);
        loadCoverUrlPersisted(); // 确保 _sweCoverGood 已预热
        const url = sweGoodUrl(id, 'card') || (SWE_CDN_AKAMAI + id + '/' + SWE_CARD_CHAIN[0]);
        return `<img class="swe-card-img" data-swe-img="card" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }
    // 列表图片 HTML
    function getListImgHtml(appId, name) {
        const id = String(appId);
        loadCoverUrlPersisted();
        const url = sweGoodUrl(id, 'list') || (SWE_CDN_AKAMAI + id + '/' + SWE_LIST_CHAIN[0]);
        return `<img class="swe-list-img" data-swe-img="list" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }
    // 横板封面图片 HTML（参考 v1.58 fa-wl-cover-cap，使用大横幅胶囊图）
    // v1.4.5：cover 槽独立（v1.4.4 前扁平缓存常被 list 视图的低清 231x87 URL 占据），
    //   无槽位走高清链首 capsule_467x181
    function getCoverImgHtml(appId, name) {
        const id = String(appId);
        loadCoverUrlPersisted();
        const url = sweGoodUrl(id, 'cover') || (SWE_CDN_AKAMAI + id + '/' + SWE_COVER_CHAIN[0]);
        return `<img class="swe-cover-img" data-swe-img="cover" data-appid="${appId}" src="${url}" alt="${escapeHTML(name)}" loading="lazy" referrerpolicy="no-referrer">`;
    }

    // 通过 Steam appdetails API 获取封面 url（fallback 链全失败时调用）
    // v1.4.5：filters=basic——响应约 3KB（无过滤约 15KB），仍含 header_image
    //   （注意 filters 只接受类别名，filters=name/capsule_image 等为无效值会返回空 data）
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
            const apiUrl = `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&filters=basic`;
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

    // 单张图片 fallback 加载：good URL 缓存 → CDN 链(Akamai+Cloudflare) → API → SVG
    // 参考 v1.58 faLoadCover：多 CDN fallback + good URL 缓存 + API 兜底
    // v1.1.9：在 onload / API 命中时写入持久化缓存，后续会话直接命中最终 URL
    // v1.4.5：① good 按视图分槽读写（成功记录由 bindImgErrorHandler 委托监听统一承担，
    //           此处不再挂 per-img onload）② good 与当前失败的 src 相同时跳过，
    //           落入链行走实现陈旧缓存自愈 ③ card 链补 CF 竖版镜像（akamai 网络故障时
    //           竖版资产探测仍先于横版兜底）
    function loadImageWithFallback(img) {
        const appId = img.dataset.appid;
        if (!appId) return;
        const id = String(appId);
        const kind = img.dataset.sweImg; // 'card' | 'list' | 'cover'
        // 优先使用已验证可用的 URL（同视图槽位 + 跨会话持久化，大幅减少 fallback 尝试次数）
        loadCoverUrlPersisted();
        const good = sweGoodUrl(id, kind);
        if (good && good !== img.src) { img.src = good; return; }
        // 根据视图类型选择 CDN 路径链
        const chain = kind === 'card' ? SWE_CARD_CHAIN : (kind === 'cover' ? SWE_COVER_CHAIN : SWE_LIST_CHAIN);
        // 构建完整 fallback 链：Akamai 优先（快）→ Cloudflare 兜底
        const fullChain = [];
        chain.forEach(function(p) { fullChain.push(SWE_CDN_AKAMAI + id + '/' + p); });
        // card（竖版视图）补 CF 竖版镜像：竖版资产跨 CDN 探测先于横版兜底
        if (kind === 'card') {
            fullChain.push(SWE_CDN_CF + id + '/library_600x900_2x.jpg');
            fullChain.push(SWE_CDN_CF + id + '/library_600x900.jpg');
        }
        // Cloudflare 横版兜底
        fullChain.push(SWE_CDN_CF + id + '/capsule_231x87.jpg');
        fullChain.push(SWE_CDN_CF + id + '/header.jpg');
        let idx = parseInt(img.dataset.fbIdx || '0', 10);
        const tryNext = () => {
            // 跳过与当前 src 相同的 URL（初始加载已尝试过，避免重复触发或浏览器不再次报错）
            while (idx < fullChain.length && img.src === fullChain[idx]) idx++;
            if (idx < fullChain.length) {
                // 存储"下一个要尝试的索引"，确保 fallback 链正确推进（修复原版 fbIdx 始终为 0 的 bug）
                img.dataset.fbIdx = String(idx + 1);
                img.src = fullChain[idx++];
            } else {
                // CDN 链全失败 → API 兜底
                fetchCapsuleFromAPI(appId).then(url => {
                    if (url) {
                        _sweCoverGood.set(_sweGoodKey(kind, id), url);
                        setCoverUrlPersisted(id, url, kind);
                        img.onerror = () => { img.onerror = null; img.src = SWE_SVG_PLACEHOLDER; img.classList.add('swe-img-failed'); };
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
        // 错误：触发 fallback 链
        panel.addEventListener('error', (e) => {
            const t = e.target;
            if (t && t.tagName === 'IMG' && t.dataset && t.dataset.sweImg && t.dataset.appid) {
                loadImageWithFallback(t);
            }
        }, true);
        // 成功：记录可用 URL 到 good 缓存 + 持久化缓存（v1.1.9：跨会话复用最终 URL）
        // v1.4.5：按视图槽位记录；card 视图横图追加 swe-img-wide（letterbox 完整显示，
        //   竖版缺失的横版替代不被 2:3 容器 object-fit:cover 裁切）
        panel.addEventListener('load', (e) => {
            const t = e.target;
            if (t && t.tagName === 'IMG' && t.dataset && t.dataset.sweImg && t.dataset.appid) {
                if (t.src && t.src.indexOf('data:image') !== 0) {
                    const id = String(t.dataset.appid);
                    const kind = t.dataset.sweImg;
                    _sweCoverGood.set(_sweGoodKey(kind, id), t.src);
                    setCoverUrlPersisted(id, t.src, kind);
                }
                if (t.dataset.sweImg === 'card' && t.naturalWidth > t.naturalHeight) {
                    t.classList.add('swe-img-wide');
                }
            }
        }, true);
    }

    // ============================================================
    //  区域比价（只渲染在侧边栏内，不改愿望单页面）
    //  按区批量 GetItems，价格折成账户区货币。币种与目标区不符的结果丢弃。
    // ============================================================
    // 区域表是「侧栏区域比价」与「详情弹窗多地区比价」的唯一事实来源，两边必须同源。
    // 2026-10-29 实测 Steam appdetails / GetItems：
    //   TR / AR 已改用美元结算（返回 currency=USD，价与美区同源）；
    //   PK / AZ 一直是美元区。四者价格相同，比价时只能当参考，不进默认区。
    // curAlt = 该区还可能返回的本币（个别老标题仍是本地币），出现时按实际币种换算。
    const RC_COUNTRIES = [
        { code: 'CN', zh: '中国', en: 'China', cur: 'CNY', flag: '🇨🇳' },
        { code: 'TW', zh: '台湾', en: 'Taiwan', cur: 'TWD', flag: '🇹🇼' },
        { code: 'HK', zh: '香港', en: 'Hong Kong', cur: 'HKD', flag: '🇭🇰' },
        { code: 'SG', zh: '新加坡', en: 'Singapore', cur: 'SGD', flag: '🇸🇬' },
        { code: 'JP', zh: '日本', en: 'Japan', cur: 'JPY', flag: '🇯🇵' },
        { code: 'US', zh: '美国', en: 'United States', cur: 'USD', flag: '🇺🇸' },
        { code: 'PK', zh: '南亚', en: 'South Asia', cur: 'USD', flag: '🇵🇰', usd: true },
        { code: 'IN', zh: '印度', en: 'India', cur: 'INR', flag: '🇮🇳' },
        { code: 'ID', zh: '印尼', en: 'Indonesia', cur: 'IDR', flag: '🇮🇩' },
        { code: 'PH', zh: '菲律宾', en: 'Philippines', cur: 'PHP', flag: '🇵🇭' },
        { code: 'VN', zh: '越南', en: 'Vietnam', cur: 'VND', flag: '🇻🇳' },
        { code: 'TR', zh: '土耳其', en: 'Turkey', cur: 'USD', curAlt: ['TRY'], flag: '🇹🇷', usd: true },
        { code: 'UA', zh: '乌克兰', en: 'Ukraine', cur: 'UAH', flag: '🇺🇦' },
        { code: 'KZ', zh: '哈萨克斯坦', en: 'Kazakhstan', cur: 'KZT', flag: '🇰🇿' },
        { code: 'AZ', zh: '独联体美元区', en: 'CIS USD', cur: 'USD', flag: '🇦🇿', usd: true },
        { code: 'RU', zh: '俄罗斯', en: 'Russia', cur: 'RUB', flag: '🇷🇺' },
        { code: 'BR', zh: '巴西', en: 'Brazil', cur: 'BRL', flag: '🇧🇷' },
        { code: 'AR', zh: '阿根廷', en: 'Argentina', cur: 'USD', curAlt: ['ARS'], flag: '🇦🇷', usd: true },
    ];
    // 默认比价区：实测能拿到本币报价、且确实比本区便宜的低价区（不含美元结算区）
    const RC_DEFAULT_REGIONS = ['IN', 'KZ', 'UA', 'BR', 'VN', 'ID', 'PH'];
    // 详情弹窗「多地区比价」用的区域集：与侧栏同源，去掉美元结算区（价格与美区重复）
    const RC_COMPARE_REGIONS = ['CN', 'US', 'IN', 'KZ', 'UA', 'BR', 'VN', 'ID', 'PH'];
    const RC_SETUP_KEY = 'swe_region_cmp_setup';
    const RC_CACHE_KEY = 'swe_region_cmp_cache_v2';
    // v1.18.0：比价缓存实测 1.50MB（本脚本最大单项），改走 IDB。
    const RC_CACHE_IDB_KEY = 'swe_kv_region_cmp_cache';
    const RC_TTL = 6 * 60 * 60 * 1000;
    // 「币种不符」是区域结算方式或 Steam 忽略 cc= 造成的，很可能很快变化，不按 6 小时缓存
    const RC_MISMATCH_TTL = 5 * 60 * 1000;

    function rcCountry(code) { return RC_COUNTRIES.find(c => c.code === code) || null; }
    /** 该区可接受的币种：主币 + 仍可能返回的本币 */
    function rcAcceptedCurrencies(code) {
        const c = rcCountry(code);
        if (!c) return [];
        return [c.cur].concat(Array.isArray(c.curAlt) ? c.curAlt : []);
    }
    function rcLabel(c) { return locale === 'en' ? c.en : c.zh; }
    function rcLimit() { return state.items.length > 4000 ? 5 : 9; }
    function rcHomeCurrency() { return (rcCountry(state.regionCmp.home) || RC_COUNTRIES[0]).cur; }
    function rcSelected() {
        const home = state.regionCmp.home;
        const out = [];
        if (home && rcCountry(home)) out.push(home);
        for (const code of state.regionCmp.shown) {
            if (code !== home && rcCountry(code) && out.length < rcLimit()) out.push(code);
        }
        return out;
    }
    function rcEnsureSetup() {
        if (state.regionCmp.setupReady) return;
        let saved = null;
        try { saved = GM_getValue(RC_SETUP_KEY, null); } catch (e) { /* ignore */ }
        const walletCc = state.currency && state.currency.cc;
        const home = (saved && rcCountry(saved.home)) ? saved.home : (rcCountry(walletCc) ? walletCc : 'CN');
        // 默认比价区用实测能对价的低价区。旧默认对美区账户塞了 TR —— TR 已按美元结算，
        // 必然取不到差价，只是白跑一轮请求。新用户不再默认带它。
        let shown = (saved && Array.isArray(saved.shown))
            ? saved.shown.filter(code => rcCountry(code))
            : [home].concat(RC_DEFAULT_REGIONS.filter(code => code !== home));
        if (!shown.includes(home)) shown.unshift(home);
        if (shown.length > rcLimit()) shown = [home, ...shown.filter(code => code !== home)].slice(0, rcLimit());
        state.regionCmp.home = home;
        state.regionCmp.shown = shown;
        state.regionCmp.setupReady = true;
    }
    function rcSaveSetup() {
        try { GM_setValue(RC_SETUP_KEY, { home: state.regionCmp.home, shown: state.regionCmp.shown }); } catch (e) { /* ignore */ }
    }
    function rcLoadCache() {
        // v1.18.0：改读 IDB。IDB 未就绪时返回空桶 —— 调用方本就按 rcFresh 判定重拉，
        //   不会把「没读到」当成「缓存里没有」。
        try {
            const r = sweBigGet(RC_CACHE_KEY, RC_CACHE_IDB_KEY);
            const raw = r.ready ? r.value : null;
            if (raw && raw.buckets && typeof raw.buckets === 'object') return raw;
        } catch (e) { /* ignore */ }
        return { buckets: {} };
    }
    function rcSaveCache(buckets) {
        // v1.18.0：比价循环里每国调一次（rcRun 内），整表写 GM 是 1.5MB × N 次。
        //   改 IDB 后单次写仍是整表，但不再进 pageLoad 载荷。
        try { sweBigSet(RC_CACHE_KEY, RC_CACHE_IDB_KEY, { buckets }); } catch (e) { /* ignore */ }
    }
    function rcFresh(hit) {
        if (!hit || !hit.ts) return false;
        if (hit.bad === 'error') return false;
        // 「币种不符」多半是结算方式变了或 Steam 临时忽略了 cc=，很快会变，
        // 不能按 6 小时缓存住，否则该区要等半天才恢复
        const ttl = hit.bad === 'mismatch' ? RC_MISMATCH_TTL : RC_TTL;
        return (Date.now() - hit.ts) < ttl;
    }
    function rcFmt(amount, curId) {
        const n = Number(amount);
        if (!Number.isFinite(n)) return '—';
        const known = CURRENCY_MAP.get(curId);
        const sym = known ? known.symbol : (curId === 'UAH' ? '₴' : curId === 'KZT' ? '₸' : curId + ' ');
        if (ZERO_DEC.has(curId)) return sym + Math.round(n);
        return sym + n.toFixed(2);
    }
    function rcDetectCurrency(formatted, cc) {
        const text = String(formatted || '');
        if (!text) return null;
        if (text.includes('NT$')) return 'TWD';
        if (text.includes('HK$')) return 'HKD';
        if (text.includes('ARS$') || /\bARS\b/.test(text)) return 'ARS';
        if (/(?<![A-Z])S\$/.test(text)) return 'SGD';
        if (/Rp/i.test(text)) return 'IDR';
        if (text.includes('₱') || text.includes('PHP')) return 'PHP';
        if (text.includes('₽') || /руб/i.test(text)) return 'RUB';
        if (text.includes('₴') || text.includes('UAH')) return 'UAH';
        if (text.includes('₸') || text.includes('KZT')) return 'KZT';
        if (text.includes('₫')) return 'VND';
        if (text.includes('₹')) return 'INR';
        if (/₺|\bTL\b|TRY/.test(text)) return 'TRY';
        if (text.includes('JP¥') || text.includes('JPY')) return 'JPY';
        if (text.includes('CNY') || text.includes('元')) return 'CNY';
        if (text.includes('¥') || text.includes('￥')) {
            if (cc === 'JP') return 'JPY';
            if (cc === 'CN') return 'CNY';
            return 'CNY';
        }
        if (text.includes('€')) return 'EUR';
        if (text.includes('£')) return 'GBP';
        if (text.includes('$') || text.includes('USD')) return 'USD';
        return null;
    }
    function rcFromCents(value) {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0) return null;
        return n / 100;
    }
    function rcStandaloneOption(item) {
        const list = [];
        if (item.best_purchase_option) list.push(item.best_purchase_option);
        if (Array.isArray(item.purchase_options)) list.push(...item.purchase_options);
        let best = null;
        for (const option of list) {
            if (!option) continue;
            if (option.bundleid != null && Number(option.bundleid) > 0) continue;
            if (rcFromCents(option.final_price_in_cents) == null) continue;
            if (!best || rcFromCents(option.final_price_in_cents) < rcFromCents(best.final_price_in_cents)) best = option;
        }
        return best;
    }
    function rcDealFromItem(item, cc) {
        const ts = Date.now();
        const expected = rcCountry(cc).cur;
        // 该区可接受的币种：主币 + 仍可能返回的本币（TR/AR 已是美元结算，但仍可能有个别老标题是本币）
        const accepted = rcAcceptedCurrencies(cc);
        if (item.unvailable_for_country_restriction || item.unavailable_for_country_restriction) return { bad: 'restricted', ts };
        if (item.is_free) return { amount: 0, currency: expected, cut: 0, free: true, ts };
        const best = rcStandaloneOption(item);
        const amount = best ? rcFromCents(best.final_price_in_cents) : null;
        if (amount == null) return { bad: 'none', ts };
        const detected = rcDetectCurrency(best.formatted_final_price, cc);
        if (detected && accepted.indexOf(detected) < 0) return { bad: 'mismatch', currency: detected, ts };
        const regular = rcFromCents(best.original_price_in_cents);
        let cut = Number(best.discount_pct);
        if (!Number.isFinite(cut) || cut < 0) {
            cut = (regular != null && regular > amount && regular > 0) ? Math.round((1 - amount / regular) * 100) : 0;
        }
        return { amount, currency: detected || expected, cut: cut > 0 ? cut : 0, ts };
    }
    function rcApplyBuckets(buckets) {
        const rates = state.fxRates;
        const homeCur = rcHomeCurrency();
        const byApp = {};
        const mismatchCc = new Set();
        const okCc = new Set();
        for (const item of state.items) {
            const id = String(item.appId);
            const row = {};
            for (const cc of rcSelected()) {
                const hit = buckets[cc] && buckets[cc][id];
                if (!hit || !rcFresh(hit)) continue;
                if (hit.bad === 'mismatch') { mismatchCc.add(cc); continue; }
                if (hit.bad) continue;
                row[cc] = {
                    amount: hit.amount,
                    currency: hit.currency,
                    cut: hit.cut || 0,
                    homeAmt: convertCurrency(hit.amount, hit.currency, homeCur, rates),
                    itadLow: hit.itadLow && !hit.itadLow.none && hit.itadLow.amount > 0 ? hit.itadLow : null,
                };
                okCc.add(cc);
            }
            if (Object.keys(row).length) byApp[id] = row;
        }
        state.regionCmp.byApp = byApp;
        state.regionCmp.mismatch = mismatchCc.size;
        state.regionCmp.okRegions = Array.from(okCc);
        // 一条价都没取到时不能算「比价完成」：fetchedAt 保持 0，
        // 「比本区便宜 / 所选区打折」两个筛选就不会对着空数据装作有结果
        state.regionCmp.fetchedAt = Object.keys(byApp).length ? Date.now() : 0;
    }
    /** 单个区的取价结果统计：成功 / 币种不符 / 无价 / 受限 */
    function rcStatRegion(cc, bucket, ids) {
        const out = { cc, ok: 0, mismatch: 0, none: 0, restricted: 0, total: ids.length };
        (ids || []).forEach(id => {
            const hit = bucket && bucket[id];
            if (!hit) return;
            if (hit.bad === 'mismatch') out.mismatch++;
            else if (hit.bad === 'restricted') out.restricted++;
            else if (hit.bad) out.none++;
            else out.ok++;
        });
        return out;
    }
    function rcSummary(item) {
        const row = state.regionCmp.byApp[String(item.appId)];
        if (!row) return null;
        const home = state.regionCmp.home;
        const homeAmt = row[home] && row[home].homeAmt != null ? row[home].homeAmt : null;
        let best = null;
        for (const cc of rcSelected()) {
            const price = row[cc];
            if (!price || price.homeAmt == null) continue;
            if (!best || price.homeAmt < best.homeAmt) best = { cc, homeAmt: price.homeAmt, amount: price.amount, currency: price.currency, cut: price.cut, itadLow: price.itadLow || null };
        }
        if (!best) return null;
        const saving = (homeAmt != null && homeAmt > 0) ? (homeAmt - best.homeAmt) / homeAmt * 100 : null;
        return { best, homeAmt, saving };
    }
    function rcOfferHtml(item, mode) {
        if (!state.regionCmp.fetchedAt || item.isFree) return '';
        const summary = rcSummary(item);
        if (!summary || summary.best.amount == null) return '';
        const country = rcCountry(summary.best.cc);
        const tag = summary.best.cc === state.regionCmp.home ? t('rcHomeTag') : (country ? rcLabel(country) : summary.best.cc);
        const native = rcFmt(summary.best.amount, summary.best.currency);
        const homeCur = rcHomeCurrency();
        const converted = summary.best.currency === homeCur ? '' : rcFmt(summary.best.homeAmt, homeCur);
        const save = (summary.best.cc !== state.regionCmp.home && summary.saving != null && summary.saving > 1)
            ? t('rcSave', { n: summary.saving.toFixed(0) }) : '';
        const low = summary.best.itadLow;
        let lowBit = '';
        if (low && low.amount > 0) {
            const sameCur = !low.currency || low.currency === summary.best.currency;
            const atLow = sameCur && summary.best.amount <= low.amount * 1.001;
            lowBit = `${atLow ? t('rcAtLow') : t('rcHistLow')} ${rcFmt(low.amount, low.currency || summary.best.currency)}`;
        }
        const tip = [tag, converted, save, lowBit].filter(Boolean).join(' · ');
        const line = `<span class="swe-rc-line" title="${escapeHTML(t('rcLineTip'))}">${escapeHTML(tip)}</span>`;
        if (mode === 'list') return `${escapeHTML(native)} ${line}`;
        const priceCls = mode === 'cover' ? 'swe-cover-price' : 'swe-card-price';
        return `<span class="${priceCls}">${escapeHTML(native)}</span>${line}`;
    }
    async function rcFetchCountry(cc, appIds) {
        const chunks = [];
        for (let i = 0; i < appIds.length; i += 80) chunks.push(appIds.slice(i, i + 80));
        const out = new Map();
        let idx = 0;
        async function worker() {
            while (idx < chunks.length) {
                const chunk = chunks[idx++];
                const input = {
                    ids: chunk.map(id => ({ appid: Number(id) })),
                    context: { language: STEAM_LANG_MAP[locale] || 'schinese', country_code: cc, steam_realm: 1 },
                    data_request: { include_all_purchase_options: true },
                };
                try {
                    const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
                    const resp = await gmFetch(url, 'json', { anonymous: true });
                    const storeItems = resp?.response?.store_items || [];
                    const byId = new Map(storeItems.map(si => [Number(si.appid), si]));
                    for (const id of chunk) {
                        const si = byId.get(Number(id));
                        out.set(String(id), si ? rcDealFromItem(si, cc) : { bad: 'none', ts: Date.now() });
                    }
                } catch (e) {
                    console.warn('[SWE] region price batch failed:', cc, e);
                }
                await sleep(CONFIG.API_DELAY);
            }
        }
        await Promise.all([worker(), worker()]);
        return out;
    }
    function rcItadFresh(low) {
        return !!(low && low.ts && (Date.now() - low.ts) < RC_TTL);
    }
    async function rcAttachItadLows(buckets, countries) {
        const key = getItadKey();
        state.regionCmp.itadReady = !!key;
        state.regionCmp.itadError = '';
        if (!key) return;
        const needIds = new Set();
        for (const cc of countries) {
            const bucket = buckets[cc] || {};
            for (const id of Object.keys(bucket)) {
                const hit = bucket[id];
                if (!hit || hit.bad || hit.free || hit.amount === 0) continue;
                if (rcItadFresh(hit.itadLow)) continue;
                needIds.add(id);
            }
        }
        if (!needIds.size) return;
        const idList = [...needIds];
        let idMap;
        try {
            idMap = await lookupItadIds(idList, key);
        } catch (e) {
            state.regionCmp.itadError = (e && e.message) ? e.message : String(e);
            return;
        }
        for (let i = 0; i < countries.length; i++) {
            const cc = countries[i];
            updateProgress(Math.round(i / countries.length * 100), t('rcItadRunning', { name: rcLabel(rcCountry(cc)), done: i + 1, total: countries.length }));
            const bucket = buckets[cc] || {};
            const pairs = [];
            for (const id of idList) {
                const hit = bucket[id];
                if (!hit || hit.bad || hit.free || hit.amount === 0) continue;
                if (rcItadFresh(hit.itadLow)) continue;
                const uuid = idMap[id];
                if (!uuid) {
                    hit.itadLow = { ts: Date.now(), none: true };
                    continue;
                }
                pairs.push({ id, uuid });
            }
            if (!pairs.length) continue;
            try {
                const lows = await fetchItadStoreLows(pairs.map(pair => pair.uuid), cc, key);
                const now = Date.now();
                for (const pair of pairs) {
                    const low = lows[pair.uuid];
                    bucket[pair.id].itadLow = low && !low.none
                        ? { ts: now, amount: low.amount, currency: low.currency, cut: low.cut || 0, date: low.date || '' }
                        : { ts: now, none: true };
                }
            } catch (e) {
                console.warn('[SWE] ITAD regional low failed:', cc, e);
                state.regionCmp.itadError = (e && e.message) ? e.message : String(e);
            }
        }
    }
    /** force=true 时无视 6 小时缓存，整批重取（「刷新数据」按钮） */
    async function rcRun(force) {
        rcEnsureSetup();
        if (state.regionCmp.loading) return;
        if (!state.items.length) { toast(t('rcNeedItems'), 'warning'); return; }
        state.regionCmp.loading = true;
        state.regionCmp.error = '';
        state.regionCmp.itadError = '';
        state.regionCmp.open = true;
        if (activeTab === 'wishlist') renderActiveTab();
        try {
            await loadExchangeRates();
            if (!state.fxRates) throw new Error(locale === 'en' ? 'Exchange rates unavailable' : '汇率获取失败');
            const cache = rcLoadCache();
            const buckets = cache.buckets || {};
            const countries = rcSelected();
            const ids = state.items.map(item => String(item.appId));
            const stat = [];
            for (let i = 0; i < countries.length; i++) {
                const cc = countries[i];
                updateProgress(Math.round(i / countries.length * 100), t('rcRunning', { name: rcLabel(rcCountry(cc)), done: i + 1, total: countries.length }));
                if (!buckets[cc]) buckets[cc] = {};
                const missing = force ? ids.slice() : ids.filter(id => !rcFresh(buckets[cc][id]));
                if (missing.length) {
                    const got = await rcFetchCountry(cc, missing);
                    got.forEach((rec, id) => { if (rec && rec.ts) buckets[cc][id] = rec; });
                    rcSaveCache(buckets);
                }
                stat.push(rcStatRegion(cc, buckets[cc], ids));
            }
            await rcAttachItadLows(buckets, countries);
            rcSaveCache(buckets);
            rcApplyBuckets(buckets);
            state.regionCmp.ranAt = Date.now();
            state.regionCmp.regionStat = stat;
            const okRegions = stat.filter(s => s.ok > 0).map(s => s.cc);
            const deadRegions = stat.filter(s => s.ok === 0).map(s => s.cc);
            const deadNames = deadRegions.map(cc => { const c = rcCountry(cc); return c ? rcLabel(c) : cc; }).join('、');
            const cheap = state.items.filter(item => { const s = rcSummary(item); return s && s.saving != null && s.saving > 1; }).length;
            if (!okRegions.length) {
                // 所有区都没取到价 —— 这是失败，不是「0 款比本区便宜」
                const msg = t('rcAllFailed', { n: deadRegions.length, list: deadNames });
                state.regionCmp.error = msg;
                toast(msg, 'error');
            } else if (deadRegions.length) {
                toast(t('rcPartial', { ok: okRegions.length, bad: deadRegions.length, list: deadNames }), 'warning');
            } else {
                toast(t('rcDone', { cheap }), 'success');
            }
        } catch (e) {
            state.regionCmp.error = (e && e.message) ? e.message : String(e);
            toast(state.regionCmp.error, 'error');
        } finally {
            state.regionCmp.loading = false;
            hideProgress();
            if (activeTab === 'wishlist') applyFilters();
        }
    }
    function rcToggleCountry(code) {
        rcEnsureSetup();
        if (!rcCountry(code) || code === state.regionCmp.home) return;
        const shown = state.regionCmp.shown.slice();
        const at = shown.indexOf(code);
        if (at >= 0) shown.splice(at, 1);
        else if (shown.length < rcLimit()) shown.push(code);
        state.regionCmp.shown = shown;
        rcSaveSetup();
        rcRefreshSelection();
    }
    function rcSetHome(code) {
        if (!rcCountry(code)) return;
        rcEnsureSetup();
        state.regionCmp.home = code;
        if (!state.regionCmp.shown.includes(code)) state.regionCmp.shown.unshift(code);
        if (state.regionCmp.shown.length > rcLimit()) {
            state.regionCmp.shown = [code, ...state.regionCmp.shown.filter(item => item !== code)].slice(0, rcLimit());
        }
        rcSaveSetup();
        rcRefreshSelection();
    }
    function rcMissingCountries() {
        const buckets = (rcLoadCache().buckets) || {};
        const ids = state.items.map(item => String(item.appId));
        return rcSelected().filter(cc => {
            const bucket = buckets[cc] || {};
            return ids.some(id => !rcFresh(bucket[id]));
        });
    }
    function rcRefreshSelection() {
        if (state.regionCmp.ranAt && state.fxRates) rcApplyBuckets(rcLoadCache().buckets || {});
        applyFilters();
        if (state.regionCmp.ranAt && rcMissingCountries().length) rcRun();
    }
    function rcSetFilter(key) {
        if ((key === 'cheaper' || key === 'sale') && !state.regionCmp.fetchedAt) {
            toast(t('rcHint'), 'info');
            return;
        }
        state.regionCmp.filter = key;
        applyFilters();
    }
    function renderRegionCompare() {
        if (!state.regionCmp.open) return '';
        rcEnsureSetup();
        const max = rcLimit();
        const home = state.regionCmp.home;
        const shown = new Set(state.regionCmp.shown);
        const homeOpts = RC_COUNTRIES.map(c => `<option value="${c.code}"${c.code === home ? ' selected' : ''}>${escapeHTML(rcLabel(c))}</option>`).join('');
        const chips = RC_COUNTRIES.map(c => {
            const on = shown.has(c.code) || c.code === home;
            const locked = c.code === home || (!on && shown.size >= max);
            const tip = c.usd ? t('rcUsdChip', { name: rcLabel(c) }) : '';
            return `<button type="button" class="swe-btn swe-btn-sm swe-rc-chip${on ? ' active' : ''}" data-rc-cc="${c.code}" title="${escapeHTML(tip)}" ${locked ? 'disabled' : ''}>${escapeHTML(rcLabel(c))}</button>`;
        }).join('');
        const filters = ['all', 'cheaper', 'sale'].map(key => {
            const label = key === 'all' ? t('rcFilterAll') : key === 'cheaper' ? t('rcFilterCheaper') : t('rcFilterSale');
            return `<button type="button" class="swe-btn swe-btn-sm${state.regionCmp.filter === key ? ' active' : ''}" data-rc-filter="${key}">${label}</button>`;
        }).join('');
        const cheap = state.regionCmp.fetchedAt
            ? state.items.filter(item => { const s = rcSummary(item); return s && s.saving != null && s.saving > 1; }).length
            : null;
        const deadRegions = (state.regionCmp.regionStat || []).filter(s => s.ok === 0).map(s => s.cc);
        const deadNames = deadRegions.map(cc => { const c = rcCountry(cc); return c ? rcLabel(c) : cc; }).join('、');
        const note = [
            t('rcLimit', { n: rcSelected().length, max }),
            state.regionCmp.fetchedAt ? t('rcDone', { cheap }) : (state.regionCmp.ranAt ? t('rcNoData') : t('rcHint')),
            deadRegions.length ? t('rcRegionFail', { list: deadNames }) : '',
            state.regionCmp.mismatch ? t('rcMismatch', { n: state.regionCmp.mismatch }) : '',
            t('rcUsdNote'),
            getItadKey() ? '' : t('rcItadMissing'),
            state.regionCmp.itadError || '',
            state.regionCmp.error || '',
        ].filter(Boolean).join(' ');
        const itadBtn = getItadKey() ? '' : `<div class="swe-rc-row"><button type="button" class="swe-btn swe-btn-sm" data-rc-itad="1">${escapeHTML(t('rcItadSetup'))}</button></div>`;
        return `<div class="swe-rc">
            <div class="swe-rc-head">
                <div class="swe-rc-title">${ICONS.dollar} ${escapeHTML(t('rcTitle'))}</div>
                <button type="button" class="swe-btn swe-btn-sm" data-rc-go="1" ${state.regionCmp.loading ? 'disabled' : ''}>${state.regionCmp.loading ? escapeHTML(t('loading')) : escapeHTML(t('rcStart'))}</button>
                <button type="button" class="swe-btn swe-btn-sm" data-rc-refresh="1" ${state.regionCmp.loading ? 'disabled' : ''}>${escapeHTML(t('rcRefresh'))}</button>
            </div>
            <span class="swe-rc-label">${escapeHTML(t('rcHome'))}</span>
            <div class="swe-rc-row"><select class="swe-select swe-rc-home" data-rc-home="1" aria-label="${escapeHTML(t('rcHome'))}">${homeOpts}</select></div>
            <span class="swe-rc-label">${escapeHTML(t('rcPicks'))}</span>
            <div class="swe-rc-row">${chips}</div>
            <div class="swe-rc-row">${filters}</div>
            ${itadBtn}
            <div class="swe-rc-note">${escapeHTML(note)}</div>
        </div>`;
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
            ['atlow', t('onlyAtLow'), ICONS.target], // v1.11.0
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
                <button class="swe-btn swe-btn-sm ${state.onlyOwned ? 'active' : ''}" data-owned-toggle="${!state.onlyOwned}" role="button" aria-pressed="${state.onlyOwned}" title="${t('onlyOwned')}" aria-label="${t('onlyOwned')}">${ICONS.userCheck} ${t('onlyOwned')}</button>
            </div>
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-sm ${state.regionCmp.open ? 'active' : ''}" data-rc-toggle="1" title="${t('rcTitle')}" aria-pressed="${state.regionCmp.open}">${ICONS.dollar} ${t('rcToggle')}</button>
            </div>
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'card' ? 'active' : ''}" data-view="card" title="${t('cardView')}" aria-label="${t('cardView')}" aria-pressed="${state.viewMode === 'card'}">${ICONS.grid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'cover' ? 'active' : ''}" data-view="cover" title="${t('coverView')}" aria-label="${t('coverView')}" aria-pressed="${state.viewMode === 'cover'}">${ICONS.coverGrid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'list' ? 'active' : ''}" data-view="list" title="${t('listView')}" aria-label="${t('listView')}" aria-pressed="${state.viewMode === 'list'}">${ICONS.list}</button>
            </div>
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-sm ${state.categoryView ? 'active' : ''}" data-cat-view-toggle="${!state.categoryView}" role="button" aria-pressed="${state.categoryView}" title="${t('categoryView')}" aria-label="${t('categoryView')}">${ICONS.tag} ${t('categoryView')}</button>
                <button class="swe-btn swe-btn-sm ${state.tagView ? 'active' : ''}" data-tag-view-toggle="${!state.tagView}" role="button" aria-pressed="${state.tagView}" title="${t('tagView')}" aria-label="${t('tagView')}">${ICONS.filter} ${t('tagView')}</button>
            </div>
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-sm ${state.batchMode ? 'active' : ''}" data-batch-toggle="${!state.batchMode}" role="button" aria-pressed="${state.batchMode}" title="${t('batchManage')}" aria-label="${t('batchManage')}">${ICONS.layers} ${t('batchManage')}</button>
                <button class="swe-btn swe-btn-sm" data-remove-owned="1" role="button" title="${t('removeOwned')}" aria-label="${t('removeOwned')}">${ICONS.trash} ${t('removeOwned')}</button>
            </div>
            ${renderQuickPagination()}
        </div>`;
    }

    // v1.1.0：工具栏右侧快速分页控件（第二行右侧，margin-left:auto 推到右边）
    function renderQuickPagination() {
        const { totalPages, page, items } = getWishlistPageInfo();
        if (totalPages <= 1) return ''; // 只有1页时不显示
        // 生成页码按钮：首页 + 当前页前后各2页 + 末页，超过范围用省略号
        const pages = [];
        const addPage = (p) => { if (!pages.includes(p)) pages.push(p); };
        addPage(1);
        for (let p = page - 2; p <= page + 2; p++) { if (p > 1 && p < totalPages) addPage(p); }
        if (totalPages > 1) addPage(totalPages);
        // 排序并插入省略号
        pages.sort((a, b) => a - b);
        const btns = [];
        for (let i = 0; i < pages.length; i++) {
            if (i > 0 && pages[i] - pages[i - 1] > 1) btns.push('<span class="swe-quick-ellipsis">…</span>');
            const p = pages[i];
            btns.push(`<button class="swe-btn swe-btn-sm swe-quick-page ${p === page ? 'active' : ''}" data-quick-page="${p}" aria-label="${t('page')} ${p}">${p}</button>`);
        }
        return `<div class="swe-quick-pagination">
            <button class="swe-btn swe-btn-icon swe-btn-sm swe-quick-nav" data-quick-page="${Math.max(1, page - 1)}" ${page <= 1 ? 'disabled' : ''} aria-label="${t('prev')}">${ICONS.chevronLeft}</button>
            ${btns.join('')}
            <button class="swe-btn swe-btn-icon swe-btn-sm swe-quick-nav" data-quick-page="${Math.min(totalPages, page + 1)}" ${page >= totalPages ? 'disabled' : ''} aria-label="${t('next')}">${ICONS.chevronRight}</button>
            <span class="swe-quick-info">${page}/${totalPages}</span>
        </div>`;
    }

    // v1.1.0：批量模式下的卡片类名与复选框 HTML
    function batchCardClasses(item) {
        const cls = [];
        if (state.batchMode) cls.push('swe-batch-on');
        if (state.batchMode && state.batchSelected.has(String(item.appId))) cls.push('swe-batch-selected');
        return cls.length ? ' ' + cls.join(' ') : '';
    }
    function batchCheckHtml(item) {
        if (!state.batchMode) return '';
        // 复选框指示器（选中态由父级 .swe-batch-selected 控制 SVG 显隐）
        return `<span class="swe-batch-check" aria-hidden="true">${ICONS.checkSquare}</span>`;
    }
    // v1.1.0：价格历史徽章占位槽（渲染后由 enrichPriceHistoryForVisible 异步填充）
    function priceHistSlotHtml(item) {
        return `<span class="swe-ph-slot" data-appid="${item.appId}"></span>`;
    }
    // v1.3.3：最后更新时间占位槽（渲染后由 enrichUpdateInfoForVisible 异步填充）
    function updateSlotHtml(item) {
        return `<span class="swe-update-slot" data-appid="${item.appId}"></span>`;
    }

    // ============================================================
    //  v1.9.0 游戏外链 chip（数据驱动 + URL 模板）
    //
    //  形态对齐仓内既有的 steam-cart-enhanced（SCE_GAME_LINKS）与
    //  steam-ai-agent（SAA_GAME_LINKS）：新增一个外链只改下面这张表。
    //  切片标记：测试从这里取纯逻辑（见 test/test-game-links-1.9.0.js）
    // ============================================================
    // SWE_GAME_LINKS_PURE_BEGIN
    /** 外链表：{appid} / {name} 是 URL 模板占位符；needsName 表示依赖游戏名 */
    // v1.14.2：去掉 ProtonDB —— 四个 chip 在窄卡片里必然折成两行，三行对齐破功；保留 Steam / SteamDB / HLTB
    const SWE_GAME_LINKS = [
        { key: 'steam',    label: 'Steam',    tpl: 'https://store.steampowered.com/app/{appid}/' },
        { key: 'steamdb',  label: 'SteamDB',  tpl: 'https://steamdb.info/app/{appid}/' },
        { key: 'hltb',     label: 'HLTB',     tpl: 'https://howlongtobeat.com/?q={name}', needsName: true },
    ];
    /** 模板求值：{appid} 直接替换，{name} 做 URL 编码 */
    function sweGameLinkUrl(tpl, appid, name) {
        return String(tpl)
            .replace(/\{appid\}/g, String(appid))
            .replace(/\{name\}/g, encodeURIComponent(String(name || '').trim()));
    }
    /** 属性值转义：文件里的 escapeHTML 不转义引号，href / label 放进属性必须自己处理 */
    function sweEscapeAttr(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
    /** chip 行 HTML：needsName 条目在游戏名为空时整条跳过 */
    function sweGameChipsHtml(item) {
        const appid = Number(item && item.appId) || 0;
        if (!appid) return '';
        const name = String((item && item.name) || '').trim();
        const chips = [];
        // v1.16.0：卖卡回血（只对能拿到掉卡净收益的游戏显示）
        const roiChip = sweCardRoiChipHtml(item);
        if (roiChip) chips.push(roiChip);
        for (const link of SWE_GAME_LINKS) {
            if (link.needsName && !name) continue;
            const href = sweGameLinkUrl(link.tpl, appid, name);
            if (!href) continue;
            const label = sweEscapeAttr(link.label);
            chips.push(`<a class="swe-game-chip" href="${sweEscapeAttr(href)}" target="_blank" rel="noopener noreferrer" title="${label}">${label}</a>`);
        }
        if (!chips.length) return '';
        return `<div class="swe-game-chips">${chips.join('')}</div>`;
    }
    // SWE_GAME_LINKS_PURE_END

    // ============================================================
    //  v1.10.0 折扣截止倒计时
    //
    //  借鉴 Steam Wishlist Enhancer v1.8.6：每个打折条目显示「折扣还有多久结束」。
    //  数据源是 best_purchase_option.active_discounts[].discount_end_date（Unix 秒），
    //  侧边栏早就有 cartDiscountEnd()，但它只喂暂存箱记录，卡片上一直没有倒计时。
    //  与 cartDiscountEnd() 取「最晚」不同：这里取**最早**结束的那条 —— 多条活动折扣并存时，
    //  当前标价最早可能在那个时刻失效，显示最保守。
    //  切片标记：测试从这里取纯逻辑（见 test/test-discount-countdown-1.10.0.js）
    // ============================================================
    // SWE_DISC_END_PURE_BEGIN
    /** active_discounts → 最早结束的毫秒时间戳；无有效项返回 0 */
    function discountEndEarliest(activeDiscounts) {
        if (!Array.isArray(activeDiscounts)) return 0;
        let best = 0;
        for (const d of activeDiscounts) {
            const ts = Number(d && d.discount_end_date) || 0;
            // Steam 用 Unix 秒；4294967295 是 32 位溢出哨兵（2106 年），超出/非整数一律视为无效
            if (!Number.isInteger(ts) || ts <= 0 || ts > 4294967295) continue;
            if (!best || ts < best) best = ts;
        }
        return best ? best * 1000 : 0;
    }
    /** 剩余时间拆分 + 紧急度分档；无数据或已过期返回 null（调用方据此不渲染） */
    function discountEndParts(endTs, now) {
        const end = Number(endTs) || 0;
        const t0 = Number(now) || 0;
        if (!end || !t0 || end <= t0) return null;
        const left = end - t0;
        const d = Math.floor(left / 86400000);
        const h = Math.floor((left % 86400000) / 3600000);
        const m = Math.floor((left % 3600000) / 60000);
        // ≤24h 热 / ≤3天 温 / 其余 冷 —— 与既有 .swe-up-countdown 的 hot/warm/cool 语义一致
        const tier = left <= 86400000 ? 'hot' : left <= 3 * 86400000 ? 'warm' : 'cool';
        return { d, h, m, tier, left };
    }
    /** 文案：≥1天 →「3天5时」；≥1小时 →「5时12分」；否则「12分」（不足 1 分钟按 1 分钟算） */
    function formatDiscountEnd(parts, units) {
        if (!parts) return '';
        const u = units || {};
        const day = u.day || 'd', hour = u.hour || 'h', min = u.min || 'm';
        if (parts.d > 0) return `${parts.d}${day}${parts.h}${hour}`;
        if (parts.h > 0) return `${parts.h}${hour}${parts.m}${min}`;
        return `${Math.max(1, parts.m)}${min}`;
    }
    // SWE_DISC_END_PURE_END

    /** 折扣截止 chip：无数据 / 已过期 / 非打折 → 空串（过期必须隐藏，否则缓存里的旧折扣会误导） */
    function discountEndHtml(item) {
        const endTs = Number(item && item.discountEndTs) || 0;
        if (!endTs) return '';
        if (!(Number(item.discountPct) > 0 || item.onSale)) return '';
        const parts = discountEndParts(endTs, Date.now());
        if (!parts) return '';
        const units = { day: t('discEndDay'), hour: t('discEndHour'), min: t('discEndMin') };
        const text = formatDiscountEnd(parts, units);
        const when = new Date(endTs).toLocaleString(locale === 'en' ? 'en-US' : 'zh-CN');
        return `<span class="swe-disc-end ${parts.tier}" data-swe-disc-end="${endTs}" title="${sweEscapeAttr(t('discEndTitle', { date: when }))}">${ICONS.clock}<span class="swe-disc-end-text">${escapeHTML(text)}</span></span>`;
    }
    /** 定时刷新可见倒计时：只改文本与分档 class，不重渲（保住滚动位置 / 搜索焦点 / 页码） */
    function refreshDiscountEndLabels() {
        const nodes = document.querySelectorAll('#swe-body [data-swe-disc-end]');
        if (!nodes.length) return;
        const now = Date.now();
        const units = { day: t('discEndDay'), hour: t('discEndHour'), min: t('discEndMin') };
        nodes.forEach(node => {
            const parts = discountEndParts(Number(node.dataset.sweDiscEnd) || 0, now);
            if (!parts) { node.remove(); return; }
            const label = node.querySelector('.swe-disc-end-text');
            const text = formatDiscountEnd(parts, units);
            if (label) { if (label.textContent !== text) label.textContent = text; }
            const cls = `swe-disc-end ${parts.tier}`;
            if (node.className !== cls) node.className = cls;
        });
    }
    let _discEndTimer = null;
    function startDiscountEndTicker() {
        if (_discEndTimer) return;
        // 60s 一跳足够（文案粒度是分钟），且只在面板打开时干活
        _discEndTimer = setInterval(() => { if (panelOpen) refreshDiscountEndLabels(); }, 60000);
    }

    // v1.14.2：发售日期角标（挂在封面左下角）。
    // releaseDate 有两种来源：时间戳归一化出来的 'YYYY-MM-DD'，以及 appdetails 的本地化文案
    // （"23 Jul, 2026" / "即将推出"）—— 后者不是日期，原样显示；title 里放原始值。
    function releaseBadgeHtml(item) {
        const raw = String((item && item.releaseDate) || '').trim();
        if (!raw) return '';
        let label = raw;
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
        if (m) {
            const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
            if (!isNaN(d.getTime())) {
                label = d.toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric' });
            }
        }
        return `<span class="swe-rel-badge" title="${sweEscapeAttr(raw)}">${ICONS.calendar}<span class="swe-rel-badge-text">${escapeHTML(label)}</span></span>`;
    }

    function renderGameCard(item, index) {
        const url = `https://store.steampowered.com/app/${item.appId}`;
        const capsule = getCardImgHtml(item.appId, item.name);
        const badges = [];
        if (item.discountPct > 0) badges.push(`<span class="swe-card-badge discount">-${item.discountPct}%</span>`);
        if (item.isFree) badges.push(`<span class="swe-card-badge free">${t('kpiFree')}</span>`);
        if (item.isEarlyAccess) badges.push(`<span class="swe-card-badge ea">${t('kpiEA')}</span>`);
        if (item.isComingSoon) badges.push(`<span class="swe-card-badge soon">${t('kpiSoon')}</span>`);
        badges.push(bundleBadgeHtml(item.appId)); // v1.4.6 进包角标（索引未就绪或无数据时为空串）
        const rankCls = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rank = `<span class="swe-card-rank ${rankCls}">#${index + 1}</span>`;
        const offer = rcOfferHtml(item, 'card');
        const priceHtml = offer || (item.isFree
            ? `<span class="swe-card-price">${t('priceFree')}</span>`
            : `<span class="swe-card-price">${fmtPrice(item.finalPrice)}</span>${item.discountPct > 0 ? `<span class="swe-card-orig">${fmtPrice(item.originalPrice)}</span>` : ''}`);
        const ownedBadge = item._ownedChecked ? (item.owned ? `<span class="swe-card-badge free" title="${t('ownedYes')}">${ICONS.userCheck}</span>` : '') : '';
        // v1.9.0：卡片根从 <a> 改为 <div>——chip 自己是 <a>，HTML 不允许 <a> 套 <a>；
        // 「点整卡直达 Steam 商店」改由铺满的命中区 <a class="swe-game-hit"> 承担（chip 与它是兄弟节点）。
        // v1.14.2：底部固定三行（名称 / 价格 / 外链），发售日期挪到封面左下角。
        return `<div class="swe-game-card${batchCardClasses(item)}" data-appid="${item.appId}" role="article" aria-label="${sweEscapeAttr(item.name)}">
            <a class="swe-game-hit" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${sweEscapeAttr(item.name)}" title="${sweEscapeAttr(item.name)}"></a>
            ${batchCheckHtml(item)}
            <div class="swe-card-img-wrap">${capsule}${cartButtonHtml(item)}${releaseBadgeHtml(item)}</div>
            <div class="swe-card-body">
                <div class="swe-card-name">${rank} <span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                <div class="swe-card-meta">${ownedBadge}${badges.join('')}${priceHtml}${discountEndHtml(item)}${priceHistSlotHtml(item)}</div>
                ${sweGameChipsHtml(item)}
            </div>
        </div>`;
    }

    // 封面视图渲染（竖版 library 封面 2:3 + 角标 + 名称/价格）
    function renderGameCover(item, index) {
        const url = `https://store.steampowered.com/app/${item.appId}`;
        const capsule = getCoverImgHtml(item.appId, item.name);
        const badges = [];
        if (item.discountPct > 0) badges.push(`<span class="swe-card-badge discount">-${item.discountPct}%</span>`);
        if (item.isFree) badges.push(`<span class="swe-card-badge free">${t('kpiFree')}</span>`);
        if (item.isEarlyAccess) badges.push(`<span class="swe-card-badge ea">${t('kpiEA')}</span>`);
        if (item.isComingSoon) badges.push(`<span class="swe-card-badge soon">${t('kpiSoon')}</span>`);
        badges.push(bundleBadgeHtml(item.appId)); // v1.4.6 进包角标（索引未就绪或无数据时为空串）
        const rankCls = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rankBadge = `<span class="swe-cover-rank-badge ${rankCls}">#${index + 1}</span>`;
        const offer = rcOfferHtml(item, 'cover');
        const priceHtml = offer || (item.isFree
            ? `<span class="swe-cover-price">${t('priceFree')}</span>`
            : `<span class="swe-cover-price">${fmtPrice(item.finalPrice)}</span>${item.discountPct > 0 ? `<span class="swe-cover-orig">${fmtPrice(item.originalPrice)}</span>` : ''}`);
        const ownedBadge = item._ownedChecked ? (item.owned ? `<span class="swe-card-badge free" title="${t('ownedYes')}">${ICONS.userCheck}</span>` : '') : '';
        // v1.9.0：同卡片视图，根改 <div> + 命中区 <a>，chip 行挂在封面信息区末尾
        // v1.14.2：底部固定三行（名称 / 价格 / 外链），发售日期挪到封面左下角。
        return `<div class="swe-cover-card${batchCardClasses(item)}" data-appid="${item.appId}" role="article" aria-label="${sweEscapeAttr(item.name)}">
            <a class="swe-game-hit" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${sweEscapeAttr(item.name)}" title="${sweEscapeAttr(item.name)}"></a>
            ${batchCheckHtml(item)}
            <div class="swe-cover-img-wrap">
                ${capsule}
                ${cartButtonHtml(item)}
                <div class="swe-cover-badge-wrap">${ownedBadge}${badges.join('')}</div>
                ${rankBadge}
                ${releaseBadgeHtml(item)}
            </div>
            <div class="swe-cover-body">
                <div class="swe-cover-name"><span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                <div class="swe-cover-meta">${priceHtml}${discountEndHtml(item)}${priceHistSlotHtml(item)}</div>
                ${sweGameChipsHtml(item)}
            </div>
        </div>`;
    }

    function renderGameListItem(item, index) {
        const url = `https://store.steampowered.com/app/${item.appId}`;
        const img = getListImgHtml(item.appId, item.name);
        const badges = [];
        if (item.discountPct > 0) badges.push(`<span class="swe-card-badge discount">-${item.discountPct}%</span>`);
        if (item.isFree) badges.push(`<span class="swe-card-badge free">${t('kpiFree')}</span>`);
        if (item.isEarlyAccess) badges.push(`<span class="swe-card-badge ea">${t('kpiEA')}</span>`);
        if (item.isComingSoon) badges.push(`<span class="swe-card-badge soon">${t('kpiSoon')}</span>`);
        badges.push(bundleBadgeHtml(item.appId)); // v1.4.6 进包角标（索引未就绪或无数据时为空串）
        const rankCls = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rank = `<span class="swe-card-rank ${rankCls}">#${index + 1}</span>`;
        const offer = rcOfferHtml(item, 'list');
        const priceHtml = offer || (item.isFree ? t('priceFree') : `${fmtPrice(item.finalPrice)}${item.discountPct > 0 ? ` <span class="swe-card-orig">${fmtPrice(item.originalPrice)}</span>` : ''}`);
        const addedHtml = item.addedTimestamp ? `· ${fmtDate(item.addedTimestamp)}` : '';
        const ownedBadge = item._ownedChecked ? (item.owned ? `<span class="swe-card-badge free" title="${t('ownedYes')}">${ICONS.userCheck}</span>` : '') : '';
        // v1.9.0：列表项同卡片视图，根改 <div> + 命中区 <a>，chip 行挂在信息区末尾
        return `<div class="swe-list-item${batchCardClasses(item)}" data-appid="${item.appId}" role="article" aria-label="${sweEscapeAttr(item.name)}">
            <a class="swe-game-hit" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${sweEscapeAttr(item.name)}" title="${sweEscapeAttr(item.name)}"></a>
            ${batchCheckHtml(item)}
            ${img}
            <div class="swe-list-info">
                <div class="swe-list-name">${rank} <span data-swe-appid="${item.appId}">${escapeHTML(item.name)}</span></div>
                <div class="swe-list-meta">${ownedBadge}${badges.join('')} · ${priceHtml} ${discountEndHtml(item)} ${priceHistSlotHtml(item)} ${updateSlotHtml(item)} ${addedHtml}</div>
                ${sweGameChipsHtml(item)}
            </div>
            ${cartButtonHtml(item)}
            <span class="swe-btn swe-btn-icon swe-btn-sm" aria-hidden="true">${ICONS.chevronRight}</span>
        </div>`;
    }

    // v1.1.0：批量管理工具栏（全选/移除选中/退出批量）
    function renderBatchToolbar() {
        if (!state.batchMode) return '';
        const allFilteredIds = state.filtered.map(it => String(it.appId));
        const allSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => state.batchSelected.has(id));
        const selCount = state.batchSelected.size;
        return `<div class="swe-batch-toolbar">
            <button class="swe-btn swe-btn-sm" data-batch-select-all="${!allSelected}" title="${allSelected ? t('unselectAll') : t('selectAll')}">${allSelected ? ICONS.checkDouble + ' ' + t('unselectAll') : ICONS.checkSquare + ' ' + t('selectAll')}</button>
            <span class="swe-batch-count">${t('batchSelectedCount', { count: selCount })}</span>
            <button class="swe-btn swe-btn-sm" data-batch-cart-add="1" data-sglv-plugin-ui="1" ${selCount === 0 || state.batchWorking ? 'disabled' : ''}>${ICONS.cart} ${t('cartBatchAdd')}</button>
            ${cartScePresent() ? `<button class="swe-btn swe-btn-sm" data-batch-cart-shelve="1" data-sglv-plugin-ui="1" ${selCount === 0 || state.batchWorking ? 'disabled' : ''}>${ICONS.archive} ${t('cartBatchShelve')}</button>` : ''}
            <span class="swe-batch-spacer"></span>
            <button class="swe-btn swe-btn-sm swe-btn-danger" data-batch-remove="1" ${selCount === 0 ? 'disabled' : ''}>${ICONS.trash} ${t('removeSelected')}</button>
            <button class="swe-btn swe-btn-sm" data-batch-exit="1">${t('batchExit')}</button>
        </div>`;
    }

    // v1.1.0：提取分页计算为共享函数，供工具栏快速分页和列表底部分页共用
    function getWishlistPageInfo() {
        const items = state.filtered;
        const perPage = state.viewMode === 'card' ? CONFIG.ITEMS_PER_PAGE_CARD
            : state.viewMode === 'cover' ? CONFIG.ITEMS_PER_PAGE_COVER
            : CONFIG.ITEMS_PER_PAGE_LIST;
        const totalPages = Math.max(1, Math.ceil(items.length / perPage));
        if (state.page > totalPages) state.page = 1;
        if (state.page < 1) state.page = 1;
        return { items, perPage, totalPages, page: state.page };
    }

    function renderWishlistList() {
        const { items, perPage, totalPages, page } = getWishlistPageInfo();
        const start = (page - 1) * perPage;
        const pageItems = items.slice(start, start + perPage);

        const batchToolbar = renderBatchToolbar();
        if (items.length === 0) {
            // v1.7.0: 加载/缓存判定中 → 骨架屏（条目尚未就绪），不再闪现「暂无数据」
            if (state.loading || state.preparing) return batchToolbar + renderWishlistSkeletonHtml();
            return batchToolbar + `<div class="swe-empty">${t('noData')}</div>`;
        }

        let itemsHtml;
        if (state.viewMode === 'card') {
            itemsHtml = `<div class="swe-card-grid">${pageItems.map((item, i) => renderGameCard(item, start + i)).join('')}</div>`;
        } else if (state.viewMode === 'cover') {
            itemsHtml = `<div class="swe-cover-grid">${pageItems.map((item, i) => renderGameCover(item, start + i)).join('')}</div>`;
        } else {
            itemsHtml = `<div class="swe-list-view">${pageItems.map((item, i) => renderGameListItem(item, start + i)).join('')}</div>`;
        }

        const pagination = totalPages > 1 ? `<div class="swe-pagination">
            <button class="swe-btn swe-btn-icon swe-btn-sm" id="swe-prev-page" ${page <= 1 ? 'disabled' : ''} aria-label="${t('prev')}">${ICONS.chevronLeft}</button>
            <span class="swe-page-info">${t('page')} ${page} / ${totalPages} (${items.length} ${t('games')})</span>
            <button class="swe-btn swe-btn-icon swe-btn-sm" id="swe-next-page" ${page >= totalPages ? 'disabled' : ''} aria-label="${t('next')}">${ICONS.chevronRight}</button>
        </div>` : '';

        // v1.7.0: 富集进行中列表顶部挂「补充详情中」提示条（列表本身照常可浏览）
        return batchToolbar + enrichNoteHtml() + itemsHtml + pagination;
    }

    // v1.1.1: 愿望单类别视图——左右分栏（左侧类别列表 / 右侧游戏列表 + 视图切换）
    function renderWishlistCategoryView() {
        const catDist = computeCategoryDist();
        // 无类别数据时回退到普通列表
        if (!catDist || !catDist.hasCategories) {
            return `<div class="swe-content" id="swe-games-content">${renderRegionCompare()}${renderWishlistList()}</div>`;
        }
        // 默认选中第一个类别（同步更新 filtered 以确保首次渲染正确）
        if (!state.categoryFilter || state.categoryFilter === '__all__') {
            state.categoryFilter = catDist.rows[0].id;
            state.filtered = getFilteredGames();
        }
        // 构建左侧类别列表
        const allCats = [
            { id: '__all__', label: t('allItems'), count: catDist.total, color: '#8b5cf6' },
            ...catDist.rows.map(r => ({ id: r.id, label: r.label, count: r.count, color: r.color })),
        ];
        if (catDist.uncatCount > 0) {
            allCats.push({ id: '__uncat__', label: t('catUncategorized'), count: catDist.uncatCount, color: '#64748b' });
        }
        const sidebarHtml = allCats.map(c => `
            <div class="swe-cat-side-item${state.categoryFilter === c.id ? ' active' : ''}" data-cat-id="${escapeHTML(c.id)}" title="${escapeHTML(c.label)}">
                <span class="swe-cat-side-dot" style="background:${c.color}"></span>
                <span class="swe-cat-side-name">${escapeHTML(c.label)}</span>
                <span class="swe-cat-side-count">${c.count}</span>
            </div>`).join('');
        // 右侧头部 + 视图切换 + 游戏列表
        const currentCat = allCats.find(c => c.id === state.categoryFilter) || allCats[0];
        const filteredCount = state.filtered.length;
        const viewSwitchHtml = `
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'card' ? 'active' : ''}" data-view="card" title="${t('cardView')}" aria-label="${t('cardView')}">${ICONS.grid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'cover' ? 'active' : ''}" data-view="cover" title="${t('coverView')}" aria-label="${t('coverView')}">${ICONS.coverGrid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'list' ? 'active' : ''}" data-view="list" title="${t('listView')}" aria-label="${t('listView')}">${ICONS.list}</button>
            </div>`;
        const headerHtml = `
            <div class="swe-cat-main-header">
                <div class="swe-cat-main-title">
                    <span class="swe-cat-side-dot" style="background:${currentCat.color}"></span>
                    ${escapeHTML(currentCat.label)}
                    <span class="swe-cat-side-count">${filteredCount}</span>
                </div>
                ${viewSwitchHtml}
            </div>`;
        return `<div class="swe-content" style="display:flex;flex-direction:column;">
            <div class="swe-cat-view" style="flex:1;min-height:0;">
            <div class="swe-cat-sidebar">${sidebarHtml}</div>
            <div class="swe-cat-main">
                ${renderRegionCompare()}
                ${headerHtml}
                <div id="swe-games-content">${renderWishlistList()}</div>
            </div>
            </div>
        </div>`;
    }

    // v1.19.0：分类标签视图——左侧 Steam 社区标签（多选 + 搜索），右侧标签分析 KPI + 游戏列表
    function renderWishlistTagView() {
        ensureTagData().catch(e => console.warn('[SWE] tag load failed:', e));
        const analysis = sweComputeTagAnalysis(state.items, state.tagIds, state.tagMatchMode);
        const sel = analysis.selected;
        const rows = analysis.rows;
        const selectedSet = new Set(state.tagIds);
        const tagQ = String(state.tagQuery || '').trim().toLowerCase();
        const visibleRows = tagQ ? rows.filter(r => r.name.toLowerCase().includes(tagQ)) : rows;
        const failCount = tagLoad.failedIds.length + (tagLoad.nameFail || 0);
        const needRetry = failCount > 0 || !!tagLoad.error;
        let coverageText;
        if (tagLoad.running) coverageText = t('tagLoading', { done: tagLoad.done, total: tagLoad.total });
        else if (tagLoad.error) coverageText = t('tagLoadFail');
        else coverageText = t('tagCoverage', { tagged: analysis.taggedCount, total: analysis.total });
        const allRowHtml = `<div class="swe-cat-side-item swe-tag-all${state.tagIds.length === 0 ? ' active' : ''}" data-tag-id="__all__" title="${sweEscapeAttr(t('tagAll'))}">
            <span class="swe-cat-side-dot" style="background:#8b5cf6"></span>
            <span class="swe-cat-side-name">${escapeHTML(t('tagAll'))}</span>
            <span class="swe-cat-side-count">${analysis.total}</span>
        </div>`;
        const tagRowsHtml = visibleRows.map(r => `
            <div class="swe-cat-side-item swe-tag-item${selectedSet.has(r.id) ? ' active' : ''}" data-tag-id="${r.id}" data-tag-name="${sweEscapeAttr(r.name.toLowerCase())}" title="${sweEscapeAttr(r.name + ' · ' + r.count + ' (' + (r.pct * 100).toFixed(1) + '%)')}">
                <span class="swe-cat-side-name">${escapeHTML(r.name)}</span>
                <span class="swe-cat-side-count">${r.count}</span>
            </div>`).join('');
        const sidebarHtml = `<div class="swe-cat-sidebar swe-tag-sidebar">
            <div class="swe-tag-side-head">
                <div class="swe-tag-side-title">${ICONS.filter} ${escapeHTML(t('tagView'))}<span class="swe-tag-coverage" id="swe-tag-coverage">${escapeHTML(coverageText)}</span></div>
                <input type="search" class="swe-tag-search" placeholder="${sweEscapeAttr(t('tagSearchPlaceholder'))}" value="${sweEscapeAttr(state.tagQuery || '')}" aria-label="${sweEscapeAttr(t('tagSearchPlaceholder'))}" />
                <div class="swe-tag-match">
                    <button type="button" class="swe-tag-match-btn${state.tagMatchMode === 'any' ? ' active' : ''}" data-tag-match="any" aria-pressed="${state.tagMatchMode === 'any'}">${escapeHTML(t('tagMatchAny'))}</button>
                    <button type="button" class="swe-tag-match-btn${state.tagMatchMode === 'all' ? ' active' : ''}" data-tag-match="all" aria-pressed="${state.tagMatchMode === 'all'}">${escapeHTML(t('tagMatchAll'))}</button>
                    ${state.tagIds.length ? `<button type="button" class="swe-tag-match-btn swe-tag-clear-btn" data-tag-clear="1">${escapeHTML(t('tagClear'))}</button>` : ''}
                </div>
                ${needRetry ? `<div class="swe-tag-retry-row"><button type="button" class="swe-tag-retry-btn" data-tag-retry="1" ${tagLoad.running ? 'disabled' : ''}>${escapeHTML(t('tagRetry'))}${failCount ? ' (' + failCount + ')' : ''}</button></div>` : ''}
            </div>
            ${allRowHtml}
            ${tagRowsHtml || `<div class="swe-tag-hint" style="padding:6px 8px;">${escapeHTML(tagQ ? t('tagNoMatch') : t('tagEmpty'))}</div>`}
        </div>`;
        const viewSwitchHtml = `
            <div class="swe-filter-group">
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'card' ? 'active' : ''}" data-view="card" title="${t('cardView')}" aria-label="${t('cardView')}">${ICONS.grid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'cover' ? 'active' : ''}" data-view="cover" title="${t('coverView')}" aria-label="${t('coverView')}">${ICONS.coverGrid}</button>
                <button class="swe-btn swe-btn-icon swe-btn-sm ${state.viewMode === 'list' ? 'active' : ''}" data-view="list" title="${t('listView')}" aria-label="${t('listView')}">${ICONS.list}</button>
            </div>`;
        const titleLabel = state.tagIds.length ? t('tagSelectedN', { n: state.tagIds.length }) : t('tagAll');
        const headerHtml = `
            <div class="swe-cat-main-header">
                <div class="swe-cat-main-title">${ICONS.filter} ${escapeHTML(titleLabel)}<span class="swe-cat-side-count">${state.filtered.length}</span></div>
                ${viewSwitchHtml}
            </div>`;
        const kpi = (val, label) => `<div class="swe-tag-kpi"><span class="swe-tag-kpi-v">${val}</span><span class="swe-tag-kpi-l">${escapeHTML(label)}</span></div>`;
        const analysisHtml = `<div class="swe-tag-analysis">
            <div class="swe-tag-analysis-title">${ICONS.barChart} ${escapeHTML(t('tagAnalysisTitle'))}<span class="swe-tag-analysis-sub">${escapeHTML(state.tagIds.length ? t('tagSelectedN', { n: state.tagIds.length }) : t('tagAll'))}</span></div>
            <div class="swe-tag-kpis">
                ${kpi(String(sel.count), t('tagHit') + ' · ' + (sel.pct * 100).toFixed(1) + '%')}
                ${kpi(fmtPriceCompact(sel.totalValue), t('tagValue'))}
                ${kpi(fmtPrice(sel.avgPrice), t('tagAvgPrice'))}
                ${kpi(String(sel.discountCount), t('tagDiscounted') + ' · ' + (sel.discountRate * 100).toFixed(0) + '%')}
                ${kpi(String(sel.comingSoonCount), t('tagComingSoon'))}
                ${kpi(String(sel.inLibraryCount), t('tagOwned'))}
            </div>
        </div>`;
        const hintHtml = (!state.tagIds.length && rows.length)
            ? `<div class="swe-tag-hint">${ICONS.sparkles} ${escapeHTML(t('tagHint'))}</div>` : '';
        return `<div class="swe-content" style="display:flex;flex-direction:column;">
            <div class="swe-cat-view swe-tag-view" style="flex:1;min-height:0;">
                ${sidebarHtml}
                <div class="swe-cat-main">
                    ${renderRegionCompare()}
                    ${headerHtml}
                    ${analysisHtml}
                    ${hintHtml}
                    <div id="swe-games-content">${renderWishlistList()}</div>
                </div>
            </div>
        </div>`;
    }

    function renderWishlist() {
        // v1.11.0：史低汇总条放在工具栏与滚动容器之间 —— 位于 .swe-content 之外，
        // 因此列表滚动时始终可见（与 SWE 的 sticky 汇总条同效，但不用 sticky 定位）
        const histLowBar = renderHistLowBar();
        if (state.tagView) {
            return renderWishlistToolbar() + histLowBar + renderWishlistTagView();
        }
        if (state.categoryView) {
            return renderWishlistToolbar() + histLowBar + renderWishlistCategoryView();
        }
        return renderWishlistToolbar() + histLowBar + `<div class="swe-content" id="swe-games-content">${renderRegionCompare()}${renderWishlistList()}</div>`;
    }

    // ============================================================
    //  v1.4.28 购物车联动（与「Steam 购物车增强」SCE 共用暂存箱）
    //
    //  契约权威来源：steam-cart-enhanced/docs/CONTRACT.md（C1–C10）
    //    桶 = localStorage['sce_cart_shelf_v1']（同源共享；SCE 与 SGLV 都在读写）
    //    C1 key 固定             C2 必须有 id         C3 至少一个可定位 id
    //    C4 kind ∈ app/bundle/package
    //    C5 appid/bundleid/packageid 三者互斥
    //    C6 顶层只写 items/days/tab    C7 写回必须保留 days/tab
    //    C8 扩展字段只挂记录级
    //
    //  本模块新增的记录级字段：
    //    state: 'inCart'  已加购 —— 此刻就在购物车里
    //           'shelved' 已暂存 —— 想买但先不放进购物车
    //    origin:'swe' / source:'wishlist' —— 标识这条来自愿望单侧栏
    //
    //  加购走商店自己的同源端点（不需要 webapi token —— 现代商店页已不下发，
    //  证据见 CONTRACT.md §4.2）：
    //    POST https://store.steampowered.com/cart/addtocart
    //         action=add_to_cart & subid=<packageid> | bundleid=<bundleid>
    //  购买项解析走 IStoreBrowseService/GetItems（匿名可用）。
    // ============================================================

    // ====== 购物车联动：纯逻辑（契约层）======
    // 切片标记：测试从这里取到 PURE_END（见 test/test-cart-bridge-1.4.28.js）
    // SWE_CART_BRIDGE_PURE_BEGIN
    const CART_SHELF_KEY = 'sce_cart_shelf_v1';   // C1
    const CART_PRESENCE_KEY = 'sce_presence_v1';  // SCE 安装信标（同源 localStorage）
    const CART_SHELF_MAX = 300;                  // 与 SCE 的 MAX_ITEMS 对齐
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

    /** 同目标判定（去重口径与 SCE 的 sameTarget / SGLV 同款一致） */
    function cartSameTarget(a, b) {
        if (!a || !b) return false;
        if (a.kind && b.kind && a.kind !== b.kind) return false;
        if (a.bundleid && b.bundleid) return Number(a.bundleid) === Number(b.bundleid);
        if (a.packageid && b.packageid) return Number(a.packageid) === Number(b.packageid);
        if (a.appid && b.appid) return Number(a.appid) === Number(b.appid);
        return false;
    }

    /**
     * 记录归一化 —— 与 sce-core.lib.js 的 normalizeShelfRecord 镜像（C4/C5）。
     * 不丢弃未知字段（往返无损）。
     */
    function cartShelfNormalize(rec, now, rnd) {
        const r = Object.assign({}, rec || {});
        r.id = r.id || cartShelfNewId(now, rnd);
        if (!Array.isArray(r.appids)) r.appids = r.appids != null ? [r.appids] : [];
        r.appids = r.appids.map(Number).filter((n) => n > 0);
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

        // state：'inCart' 已加购 / 'shelved' 已暂存；缺省按已暂存（更保守，不会误触发重复加购）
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
        if (!r.origin) r.origin = 'swe';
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
        return { raw: raw, items: items.filter((it) => it && typeof it === 'object') };
    }

    /** 写桶：保留顶层键（C6/C7），只替换 items */
    function cartShelfWrite(items) {
        const payload = Object.assign({}, cartShelfRead().raw);
        payload.items = (items || []).slice(0, CART_SHELF_MAX);
        try {
            localStorage.setItem(CART_SHELF_KEY, JSON.stringify(payload));
            return true;
        } catch (e) {
            console.warn('[SWE] 暂存箱写入失败', e);
            return false;
        }
    }

    /** upsert：同目标去重（新的排最前），别人的记录原样保留 */
    function cartShelfUpsert(rec) {
        const norm = cartShelfNormalize(rec);
        if (!cartShelfAcceptable(norm)) return { ok: false, err: 'not-acceptable' };
        const items = cartShelfRead().items.filter((it) => !cartSameTarget(it, norm));
        items.unshift(norm);
        return { ok: cartShelfWrite(items), rec: norm };
    }

    /** SCE 是否安装：读它写在同源 localStorage 里的安装信标（GM 存储跨脚本不保证共享，故不用）。
     *  带 30 天保鲜：SCE 卸载后信标会残留，没有 TTL 侧栏会一直以为装了，写出没人能恢复的记录。
     *  老信标（无 ts）按有效处理，避免升级瞬间把暂存入口藏掉。 */
    function cartScePresent(now) {
        try {
            const s = localStorage.getItem(CART_PRESENCE_KEY);
            if (!s) return false;
            const o = JSON.parse(s);
            if (!o || !o.v) return false;
            const ts = Number(o.ts) || 0;
            if (!ts) return true;
            const t = now == null ? Date.now() : now;
            // 未来时间戳（时钟回拨 / 手工改）不算有效；过期则视为未安装
            return ts <= t + 60000 && (t - ts) <= CART_PRESENCE_TTL_MS;
        } catch (e) { return false; }
    }

    /**
     * 构造一条暂存箱记录（字段口径对齐 CONTRACT §2）。
     * @param item 愿望单条目 {appId, name}
     * @param opt  购买项 {kind, id, endTs, pct, price, currency}；拿不到时传 null（退化成 kind:'app'）
     * @param st   'inCart' | 'shelved'
     * @param sid  当前登录账号 steamid64（拿不到就空串 —— 跨账号保护随之失效）
     */
    function cartShelfRecord(item, opt, st, now, sid) {
        const appid = Number(item && item.appId) || 0;
        const name = (item && item.name) || '';
        const kind = opt && opt.kind === 'bundle' ? 'bundle' : (opt && opt.id ? 'package' : 'app');
        const rec = {
            id: cartShelfNewId(now),
            kind: kind,
            appid: null,
            bundleid: null,
            packageid: null,
            appids: appid ? [appid] : [],
            names: appid ? { [appid]: name } : {},
            displayName: name,
            targetName: name,
            targetHow: '愿望单条目',
            lineItemId: null,
            endTs: (opt && opt.endTs) || 0,
            pct: (opt && opt.pct) || (item && item.discountPct) || 0,
            count: 1,
            price: (opt && opt.price) || (item && item.finalPrice) || 0,
            currency: (opt && opt.currency) || '',
            addedAt: now || Date.now(),
            removedAt: 0,
            lastError: null,
            steamid: sid ? String(sid) : '',
            source: 'wishlist',
            origin: 'swe',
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

    /**
     * 解析 GetItems 响应 → 购买项（纯函数，不发请求）。
     * 口径与 SCE 的 getItems() 一致：best_purchase_option 优先，purchase_options[0] 兜底。
     * 返回 {kind,id,free,endTs,pct,price,currency} 或 null。
     */
    function cartParseOption(data, appid, currencyId) {
        const id = Number(appid) || 0;
        const items = (data && data.response && data.response.store_items) || [];
        const it = items.find((x) => x && Number(x.appid) === id) || items[0];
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
    // SWE_CART_BRIDGE_PURE_END

    // ====== 购物车联动：取数与加购 ======

    /** 当前登录账号的 steamid64（拿不到就留空 —— 跨账号保护随之失效）。口径对齐 SCE 的 currentSteamId() */
    function cartSteamId() {
        try {
            const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
            if (w && w.g_steamID) return String(w.g_steamID);
            // 现代商店 React 页常见：g_rgProfileParams / g_rgAccountInfo
            const p = w && (w.g_rgProfileParams || w.g_rgAccountInfo);
            if (p && (p.steamid || p.steamID)) return String(p.steamid || p.steamID);
        } catch (e) { /* ignore */ }
        try {
            const el = document.getElementById('application_config');
            if (el) {
                const info = JSON.parse(el.getAttribute('data-userinfo') || '{}');
                if (info.steamid) return String(info.steamid);
            }
        } catch (e) { /* ignore */ }
        try {
            const m = String(document.cookie || '').match(/steamID\s?=\s?("?)([0-9]+)/);
            if (m) return m[2];
        } catch (e) { /* ignore */ }
        try {
            const m = String(document.documentElement.innerHTML || '').match(/g_steamID\s*=\s*"(\d{17})"/);
            if (m) return m[1];
        } catch (e) { /* ignore */ }
        return '';
    }

    /** 账号所在国家码（拿不到用 US —— 只影响记录里的价格口径，不影响 packageid） */
    function cartCountryCode() {
        try {
            if (state.currency && state.currency.cc) return String(state.currency.cc);
        } catch (e) { /* ignore */ }
        return 'US';
    }

    /** 解析购买项：IStoreBrowseService/GetItems（匿名可用）→ cartParseOption */
    async function cartResolveOption(appid) {
        const id = Number(appid) || 0;
        if (!id) return null;
        const input = {
            ids: [{ appid: id }],
            context: { language: STEAM_LANG_MAP[locale] || 'english', country_code: cartCountryCode(), steam_realm: 1 },
            data_request: { include_basic_info: true, include_all_purchase_options: true },
        };
        const url = CART_ITEMS_API + '?input_json=' + encodeURIComponent(JSON.stringify(input));
        const data = await gmFetch(url, 'json', { anonymous: true });
        return cartParseOption(data, id, (state.currency && state.currency.id) || '');
    }

    /** 加购：商店自己的同源端点（FormData + 页面 cookie，不需要 token） */
    async function cartAddToCart(opt) {
        const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        try {
            const fd = new w.FormData();
            const fields = cartFormFields(opt);
            Object.keys(fields).forEach((k) => fd.set(k, fields[k]));
            const r = await w.fetch(CART_ADD_URL, { method: 'post', body: fd, credentials: 'include' });
            const j = await r.json();
            return { ok: !!(j && j.success), data: j || null };
        } catch (e) {
            return { ok: false, err: (e && e.message) || String(e) };
        }
    }

    /**
     * 愿望单项 → 购物车 / 暂存箱。
     * @param item 愿望单条目 {appId, name}
     * @param st   'inCart'（真加购）| 'shelved'（只写暂存箱，不加购）
     */
    async function cartBridgeAction(item, st) {
        const appid = Number(item && item.appId) || 0;
        if (!appid) return { ok: false, err: 'no-appid' };
        let opt = null;
        // 别把网络错误静默伪装成「Steam 没返回购买项」——至少留一条原因
        try { opt = await cartResolveOption(appid); } catch (e) {
            console.warn('[SWE] GetItems failed', appid, e);
            opt = null;
        }
        // v1.12.0：加购/暂存 + 写暂存箱抽成 cartApplyResolved，与「一键加购史低项」共用同一条链路
        return cartApplyResolved(item, opt, st);
    }

    function cartErrorText(err) {
        switch (err) {
            case 'no-option': return t('cartNoOption');
            case 'free': return t('cartFree');
            case 'shelf-write-failed': return t('cartShelfWriteFail');
            default: return t('cartAddFail');
        }
    }

    /** 愿望单项上的购物车按钮（卡片命中区是 <a>，按钮必须自行阻断跳转） */
    function cartButtonHtml(item) {
        const appid = Number(item && item.appId) || 0;
        if (!appid) return '';
        const add = `<button type="button" class="swe-cart-btn" data-swe-cart="add" data-appid="${appid}" title="${escapeHTML(t('cartAddTitle'))}" aria-label="${escapeHTML(t('cartAdd'))}">${ICONS.cart}</button>`;
        const shelve = cartScePresent()
            ? `<button type="button" class="swe-cart-btn is-shelve" data-swe-cart="shelve" data-appid="${appid}" title="${escapeHTML(t('cartShelveTitle'))}" aria-label="${escapeHTML(t('cartShelve'))}">${ICONS.archive}</button>`
            : '';
        // C10：注入的 DOM 打标记，免得 SGLV 的 MutationObserver 被反复唤醒
        return `<span class="swe-cart-btns" data-sglv-plugin-ui="1">${add}${shelve}</span>`;
    }

    /** 绑定购物车按钮（委托到每个按钮上；命中区是 <a>，必须 preventDefault + stopPropagation） */
    function cartBindEvents() {
        document.querySelectorAll('[data-swe-cart]').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const appid = Number(btn.getAttribute('data-appid')) || 0;
                const mode = btn.getAttribute('data-swe-cart');
                if (!appid || !mode) return;
                const item = state.items.find((it) => Number(it.appId) === appid);
                btn.classList.add('is-busy');
                try {
                    const res = await cartBridgeAction(item || { appId: appid, name: '' }, mode === 'shelve' ? 'shelved' : 'inCart');
                    btn.classList.remove('is-busy');
                    if (res.ok) {
                        btn.classList.add('is-done');
                        toast(mode === 'shelve' ? t('cartShelved') : t('cartAdded'), 'success');
                        setTimeout(() => btn.classList.remove('is-done'), 1600);
                    } else {
                        toast(cartErrorText(res.err), 'error');
                    }
                } catch (err) {
                    btn.classList.remove('is-busy');
                    console.error('[SWE] cart bridge failed:', err);
                    toast(t('cartAddFail'), 'error');
                }
            });
        });
    }

    /** 批量处理选中的项（串行 + 间隔，避免把 Steam 打崩） */
    async function cartBatchAction(mode) {
        const ids = Array.from(state.batchSelected);
        if (!ids.length) { toast(t('batchEmpty'), 'warning'); return; }
        if (state.batchWorking) return;
        state.batchWorking = true;
        let ok = 0, bad = 0;
        try {
            for (const raw of ids) {
                const id = Number(raw);
                const item = state.items.find((it) => Number(it.appId) === id);
                if (!item) { bad++; continue; }
                try {
                    const res = await cartBridgeAction(item, mode === 'shelve' ? 'shelved' : 'inCart');
                    if (res.ok) ok++; else bad++;
                } catch (e) { bad++; console.warn('[SWE] batch cart item failed', id, e); }
                await new Promise((r) => setTimeout(r, 600));
            }
        } finally {
            state.batchWorking = false;
        }
        toast(
            mode === 'shelve' ? t('cartBatchShelveDone', { ok: ok, bad: bad }) : t('cartBatchDone', { ok: ok, bad: bad }),
            bad ? 'warning' : 'success'
        );
    }

    // ============================================================
    //  v1.12.0 一键加购史低项（借鉴 Steam Wishlist Enhancer 的批量加购 + 跳过原因）
    //
    //  与 SWE 的差异：
    //   ① 加购是真实写操作，批量必须二次确认（SWE 无确认）；
    //   ② 「跳过已拥有」必须先核对拥有状态 —— 未核对不能当成未拥有（宁假阴性不误加）；
    //   ③ 跳过原因逐类计数并回显，不静默吞掉；
    //   ④ 购买项批量解析（一次 GetItems 100 个），但**命中不到就返回 null** ——
    //      cartParseOption 在找不到时会兜底取 store_items[0]，批量场景下会加错商品。
    //  切片标记：测试从这里取纯逻辑（见 test/test-atlow-cart-1.12.0.js）
    // ============================================================
    // SWE_ATLOW_CART_PURE_BEGIN
    /** 静态预筛：只凭条目自身字段就能判定的跳过原因（不联网） */
    function planAtLowCart(items, atLowSet) {
        const plan = { targets: [], skipped: { notAtLow: 0, owned: 0, free: 0, noPrice: 0 } };
        const set = atLowSet instanceof Set ? atLowSet : new Set();
        for (const it of Array.isArray(items) ? items : []) {
            if (!it) continue;
            if (!set.has(String(it.appId))) { plan.skipped.notAtLow++; continue; }
            // 只有「已核对且确实拥有」才跳过；_ownedChecked 缺失一律当作未知 → 继续加购
            if (it._ownedChecked === true && it.owned === true) { plan.skipped.owned++; continue; }
            if (it.isFree) { plan.skipped.free++; continue; }
            if (!(Number(it.finalPrice) > 0)) { plan.skipped.noPrice++; continue; }
            plan.targets.push(it);
        }
        return plan;
    }
    /** 解析出购买项后去重定批次：同一 packageid / bundleid 只加一次 */
    function buildAtLowCartBatch(resolved) {
        const out = { batch: [], skipped: { noOption: 0, free: 0, duplicate: 0 } };
        const seen = new Set();
        for (const row of Array.isArray(resolved) ? resolved : []) {
            const opt = row && row.opt;
            // kind==='app' 表示 Steam 没给 packageid/bundleid，无法走 addtocart
            if (!opt || !(opt.kind === 'package' || opt.kind === 'bundle') || !(Number(opt.id) > 0)) { out.skipped.noOption++; continue; }
            if (opt.free) { out.skipped.free++; continue; }
            const key = opt.kind + '/' + opt.id;
            if (seen.has(key)) { out.skipped.duplicate++; continue; }
            seen.add(key);
            out.batch.push({ item: row.item, opt: opt, key: key });
        }
        return out;
    }
    /** 跳过原因文案：只列非零项，全零返回空串 */
    function formatAtLowCartSkips(skipped, labels) {
        const order = ['owned', 'free', 'noPrice', 'noOption', 'duplicate', 'notAtLow', 'failed'];
        const parts = [];
        for (const k of order) {
            const n = Number(skipped && skipped[k]) || 0;
            if (n > 0 && labels && labels[k]) parts.push(String(labels[k]).split('{n}').join(String(n)));
        }
        return parts.join('，');
    }
    /** 批量场景的解析：命中不到目标 appid 就返回 null（cartParseOption 会兜底取 items[0]） */
    function cartParseOptionStrict(data, appid, currencyId) {
        const id = Number(appid) || 0;
        const items = (data && data.response && data.response.store_items) || [];
        if (!id || !items.some(x => x && Number(x.appid) === id)) return null;
        return cartParseOption(data, id, currencyId);
    }
    // SWE_ATLOW_CART_PURE_END

    /** 已解析购买项 → 真加购 / 仅暂存 + 写暂存箱（cartBridgeAction 与批量加购共用） */
    async function cartApplyResolved(item, opt, st) {
        if (st === 'inCart') {
            if (!opt) return { ok: false, err: 'no-option' };
            if (opt.free) return { ok: false, err: 'free' };
            const r = await cartAddToCart(opt);
            if (!r.ok) return { ok: false, err: 'add-failed', detail: r.err || '' };
        }
        // 解析不出购买项时退化成 kind:'app'（SCE 恢复时会自己按 appid 重查购买项）
        const rec = cartShelfRecord(item, opt, st, Date.now(), cartSteamId());
        const w = cartShelfUpsert(rec);
        if (!w.ok) return { ok: false, err: 'shelf-write-failed' };
        return { ok: true, rec: rec };
    }
    /** 批量解析购买项：一次 GetItems 取 100 个（逐个请求会多打 N-1 次） */
    async function cartResolveOptionsBatch(items) {
        const out = [];
        const CHUNK = 100;
        const cur = (state.currency && state.currency.id) || '';
        for (let i = 0; i < items.length; i += CHUNK) {
            const chunk = items.slice(i, i + CHUNK);
            const input = {
                ids: chunk.map(it => ({ appid: Number(it.appId) })),
                context: { language: STEAM_LANG_MAP[locale] || 'english', country_code: cartCountryCode(), steam_realm: 1 },
                data_request: { include_basic_info: true, include_all_purchase_options: true },
            };
            const url = CART_ITEMS_API + '?input_json=' + encodeURIComponent(JSON.stringify(input));
            let data = null;
            try { data = await gmFetch(url, 'json', { anonymous: true }); }
            catch (e) { console.warn('[SWE] GetItems batch failed', e); }
            for (const it of chunk) {
                let opt = null;
                try { opt = data ? cartParseOptionStrict(data, Number(it.appId), cur) : null; }
                catch (e) { opt = null; }
                out.push({ item: it, opt: opt });
            }
            if (i + CHUNK < items.length) await new Promise(r => setTimeout(r, CONFIG.API_DELAY || 300));
        }
        return out;
    }
    /**
     * 加购后同步 Steam 原生购物车角标。
     * 实测（Edge / 愿望单页）页面里有两个购物车链接，数字分别在 <b> 与 <span> 文本叶子里：
     *   <a href=".../cart?snr=1_25_4_">购物车（<b>1</b>）</a>
     *   <a href=".../cart/?snr=1_12_4_"><svg/><div>购物车</div><div><span>1</span></div></a>
     * 因此**只改已存在的纯数字文本叶子的 textContent**，不替换节点、不新增节点 ——
     * 整节点替换会让 React 在下次更新时找不到引用而报错。
     * 角标元素不存在（购物车为空）时不做结构改动，直接返回 false。
     */
    async function syncNativeCartCount() {
        try {
            const resp = await fetch(location.href, { credentials: 'include', cache: 'no-store' });
            if (!resp.ok) return false;
            const freshDoc = new DOMParser().parseFromString(await resp.text(), 'text/html');
            const cartLinks = root => [...root.querySelectorAll('a[href]')].filter(a => {
                try { return new URL(a.getAttribute('href'), location.origin).pathname.replace(/\/+$/, '') === '/cart'; }
                catch (e) { return false; }
            });
            const digitLeaf = link => [...link.querySelectorAll('*')].find(el => el.children.length === 0 && /^\d+$/.test((el.textContent || '').trim())) || null;
            const freshLinks = cartLinks(freshDoc);
            let synced = 0;
            for (const cur of cartLinks(document)) {
                const fresh = freshLinks.find(f => f.className === cur.className)
                    || freshLinks.find(f => f.getAttribute('href') === cur.getAttribute('href'))
                    || null;
                if (!fresh) continue;
                const from = digitLeaf(fresh), to = digitLeaf(cur);
                if (!from || !to) continue;
                const next = (from.textContent || '').trim();
                if (to.textContent !== next) { to.textContent = next; synced++; }
            }
            return synced > 0;
        } catch (e) {
            console.warn('[SWE] sync native cart count failed:', e);
            return false;
        }
    }
    let atLowCartBusy = false;
    function atLowCartSkipLabels() {
        return {
            owned: t('atLowCartSkipOwned'), free: t('atLowCartSkipFree'), noPrice: t('atLowCartSkipNoPrice'),
            noOption: t('atLowCartSkipNoOption'), duplicate: t('atLowCartSkipDuplicate'),
            notAtLow: t('atLowCartSkipNotAtLow'), failed: t('atLowCartSkipFailed'),
        };
    }
    /** 一键把「已达史低」的条目加入购物车：核对拥有 → 确认 → 批量解析 → 去重 → 逐项加购 → 同步角标 */
    async function addAtLowToCart() {
        if (atLowCartBusy) return;
        const atLow = atLowIdSet(histLowAnalysis.results);
        if (!atLow.size) { toast(t('atLowCartNoTarget'), 'info'); return; }
        atLowCartBusy = true;
        const labels = atLowCartSkipLabels();
        try {
            // ① 先补齐拥有状态，否则「跳过已拥有」是假的
            const candidates = state.items.filter(it => atLow.has(String(it.appId)));
            updateProgress(0, t('atLowCartChecking'));
            try {
                await ensureOwnershipForItems(candidates, (done, total) => {
                    updateProgress(Math.round(done / Math.max(1, total) * 40), t('atLowCartChecking'));
                });
            } catch (e) { console.warn('[SWE] ownership check before at-low cart failed:', e); }
            const plan = planAtLowCart(state.items, atLow);
            const planSkips = formatAtLowCartSkips(plan.skipped, labels);
            if (!plan.targets.length) {
                toast(t('atLowCartNone') + (planSkips ? ' · ' + planSkips : ''), 'info', 6000);
                return;
            }
            // ② 二次确认（加购是真实写操作）
            const confirmed = await showConfirm(t('atLowCartConfirm', { n: plan.targets.length }) + (planSkips ? '\n' + planSkips : ''));
            if (!confirmed) return;
            // ③ 批量解析购买项 → 去重
            updateProgress(45, t('atLowCartResolving', { n: plan.targets.length }));
            const resolved = await cartResolveOptionsBatch(plan.targets);
            const built = buildAtLowCartBatch(resolved);
            const skipped = Object.assign({}, plan.skipped, built.skipped);
            if (!built.batch.length) {
                toast(t('atLowCartNone') + ' · ' + formatAtLowCartSkips(skipped, labels), 'info', 6000);
                return;
            }
            // ④ 逐项加购（复用既有同源端点 + 暂存箱记录，600ms 间隔与既有批量一致）
            let okCount = 0, failCount = 0;
            for (let i = 0; i < built.batch.length; i++) {
                const row = built.batch[i];
                updateProgress(50 + Math.round((i / built.batch.length) * 45), t('atLowCartAdding', { done: i, total: built.batch.length }));
                try {
                    const r = await cartApplyResolved(row.item, row.opt, 'inCart');
                    if (r.ok) okCount++; else failCount++;
                } catch (e) { failCount++; console.warn('[SWE] at-low cart item failed', row.key, e); }
                await new Promise(r => setTimeout(r, 600));
            }
            skipped.failed = failCount;
            const skipText = formatAtLowCartSkips(skipped, labels);
            toast(t('atLowCartDone', { ok: okCount }) + (skipText ? ' · ' + skipText : ''), failCount ? 'warning' : 'success', 8000);
            if (okCount) syncNativeCartCount().catch(() => {});
        } catch (e) {
            console.error('[SWE] addAtLowToCart failed:', e);
            toast(t('cartAddFail'), 'error');
        } finally {
            atLowCartBusy = false;
            setTimeout(hideProgress, 800);
            refreshHistLowBarDom();
        }
    }

    // ============================================================
    //  v1.0.6 AI 犀利点评（参考 steam-game-library-viewer v2.4.5）
    // ============================================================
    const AI_DEFAULT_URL = 'https://api.deepseek.com/v1/chat/completions';
    const AI_DEFAULT_MODEL = 'deepseek-v4-pro';
    const aiStorage = {
        getApiUrl: () => GM_getValue('swe_ai_api_url', AI_DEFAULT_URL),
        setApiUrl: v => GM_setValue('swe_ai_api_url', v),
        getApiKey: () => GM_getValue('swe_ai_api_key', ''),
        setApiKey: v => GM_setValue('swe_ai_api_key', v),
        getModel: () => GM_getValue('swe_ai_model', AI_DEFAULT_MODEL),
        setModel: v => GM_setValue('swe_ai_model', v),
    };
    // v1.4.8 Steam Web API Key（好友愿望单排行榜）
    const steamApiKey = {
        get: () => GM_getValue('swe_steam_api_key', ''),
        set: v => GM_setValue('swe_steam_api_key', v),
    };
    // AI 分析状态（内存态；sig 标识数据版本，数据变化后旧结论自动失效）
    const aiInsight = { result: null, loading: false, error: '', truncated: false, sig: '' };
    function aiDataSig() {
        const items = state.items;
        if (!items.length) return '0';
        return items.length + '_' + items[0].appId + '_' + items[items.length - 1].appId;
    }

    // 全局报错：toast 弹窗 + 控制台，行内错误由调用方另行渲染
    function aiGlobalError(msg) {
        console.error('[SWE][AI]', msg);
        toast('AI: ' + msg, 'error', 5000);
    }

    // 统一 AI API POST 调用（OpenAI 兼容格式），拒绝时给出可读错误
    function callAiApi(prompt, { temperature = 0.7, timeout = 90000, maxTokens = 2048 } = {}) {
        const apiKey = aiStorage.getApiKey();
        if (!apiKey) return Promise.reject(new Error(t('aiNotConfigured')));
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'POST', url: aiStorage.getApiUrl(), timeout,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                data: JSON.stringify({ model: aiStorage.getModel(), messages: [{ role: 'user', content: prompt }], temperature, max_tokens: maxTokens }),
                onload(resp) {
                    try {
                        const respData = JSON.parse(resp.responseText);
                        if (resp.status < 200 || resp.status >= 300) {
                            reject(new Error(`HTTP ${resp.status}: ${respData?.error?.message || resp.responseText.slice(0, 120)}`));
                            return;
                        }
                        const choice = respData?.choices?.[0] || {};
                        const content = choice.message?.content || '';
                        if (!content) { reject(new Error('AI 返回为空')); return; }
                        resolve({ content, truncated: choice.finish_reason === 'length' });
                    } catch (e) { reject(new Error('AI 响应解析失败: ' + e.message)); }
                },
                onerror: () => reject(new Error('AI API 网络错误')),
                ontimeout: () => reject(new Error('AI API 请求超时')),
            });
        });
    }

    // 修复被截断的 JSON：关闭未闭合字符串 → 裁到最后安全边界 → 去尾逗号 → 补齐括号
    function repairTruncatedJson(str) {
        let s = str, inStr = false, esc = false;
        const stk = [];
        let lastSafe = -1;
        for (let i = 0; i < s.length; i++) {
            const c = s[i];
            if (esc) { esc = false; continue; }
            if (c === '\\') { esc = true; continue; }
            if (c === '"') { inStr = !inStr; continue; }
            if (inStr) continue;
            if (c === '{' || c === '[') stk.push(c);
            else if (c === '}' || c === ']') {
                if (stk.length) {
                    stk.pop();
                    if (stk.length > 0 && stk[stk.length - 1] === '[') lastSafe = i + 1;
                }
            }
        }
        if (inStr) s += '"';
        s = s.replace(/\s+$/, '');
        if (s.length && !/^[}\],]$/.test(s[s.length - 1]) && lastSafe >= 0) s = s.slice(0, lastSafe);
        s = s.replace(/,\s*$/, '');
        inStr = false; esc = false;
        const stk2 = [];
        for (let i = 0; i < s.length; i++) {
            const c = s[i];
            if (esc) { esc = false; continue; }
            if (c === '\\') { esc = true; continue; }
            if (c === '"') { inStr = !inStr; continue; }
            if (inStr) continue;
            if (c === '{' || c === '[') stk2.push(c);
            else if (c === '}' || c === ']') stk2.pop();
        }
        while (stk2.length) s += stk2.pop() === '{' ? '}' : ']';
        return s;
    }

    // 从 AI 输出中稳健解析 JSON（去代码围栏 → 截取花括号范围 → 失败则修复截断重试）
    function safeParseAiJson(content) {
        let s = String(content || '').trim();
        s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
        const start = s.indexOf('{');
        const end = s.lastIndexOf('}');
        if (start < 0) throw new Error('AI 返回中未找到 JSON');
        s = end > start ? s.slice(start, end + 1) : s.slice(start);
        try { return JSON.parse(s); } catch (e) { return JSON.parse(repairTruncatedJson(s)); }
    }

    // 构造愿望单犀利点评 prompt（数据全部来自本地统计，语言随界面 locale）
    function buildWishlistPrompt() {
        const s = computeStats();
        const isZh = locale !== 'en';
        const cur = state.currency;
        const curId = cur ? cur.id : '';
        const priceDist = computePriceDistribution();
        const noPrice = priceDist.find(r => r.key === 'noPrice')?.count || 0;
        const upcoming = computeUpcoming();
        const topDisc = computeTopDiscount().slice(0, 5).map(g => `${g.name}(-${g.discountPct}%, ${fmtPrice(g.finalPrice)})`).join(', ');
        const topExpensive = [...state.items].filter(i => !i.isFree && i.finalPrice > 0)
            .sort((a, b) => b.finalPrice - a.finalPrice).slice(0, 5)
            .map(i => `${i.name}(${fmtPrice(i.finalPrice)})`).join(', ');
        const tagsStr = s.topTags.slice(0, 12).map(([name, c]) => `${name}(${c})`).join(', ');
        const typesStr = Object.entries(s.types).map(([k, v]) => `${k}(${v})`).join(', ');
        const upcomingStr = upcoming
            ? `${upcoming.total}款待上市(30天内${upcoming.rows[0].count}/90天内${upcoming.rows[1].count}/更远${upcoming.rows[2].count}/未定${upcoming.rows[3].count})${upcoming.nearest ? ', 最近发售: ' + upcoming.nearest.name + ' ' + upcoming.nearest.date : ''}`
            : '无待上市游戏';
        // v1.1.3: 即将上市 Top 5（供 AI 点评引用具体游戏名+发行日）
        const upcomingTopStr = upcoming && upcoming.topList && upcoming.topList.length > 0
            ? upcoming.topList.map(d => {
                if (d.isTBA) return `${d.name}(TBA)`;
                if (d.daysLeft === 0) return `${d.name}(今天发售, ${d.releaseDate})`;
                return `${d.name}(${d.releaseDate}, 还有${d.daysLeft}天)`;
            }).join(', ')
            : '';

        return `# 角色
你是一位游戏消费行为分析专家和 Steam 愿望单评论家，以犀利幽默、一针见血的风格点评玩家的愿望单。

# 任务
基于玩家的 Steam 愿望单数据，从五个维度生成深度点评。语言要犀利但不恶意，观点必须有数据支撑，避免空话套话。${isZh ? '全程使用中文回答。' : 'Answer entirely in English.'}

# 输入数据
- 愿望单总数: ${s.n} 款
- 总价值: ${fmtPrice(s.totalValue)} ${curId}（原价 ${fmtPrice(s.totalOrig)}）
- 均价: ${fmtPrice(s.avgPrice)} / 中位数: ${fmtPrice(s.medianPrice)}
- 打折中: ${s.discounted} 款（占比 ${(s.discountedRate * 100).toFixed(0)}%，平均折扣 ${s.avgDiscount.toFixed(0)}%，最大折扣 ${s.maxDiscount}%）
- 免费游戏: ${s.free} 款 / 无价格(未定价): ${noPrice} 款
- 抢先体验: ${s.ea} 款 / 即将推出: ${s.soon} 款
- 待上市详情: ${upcomingStr}
${upcomingTopStr ? '- 即将上市 Top 5: ' + upcomingTopStr : ''}
- 收藏时间跨度: ${s.yearSpan} 年（最早添加 ${s.earliest || '未知'}）
- 热门标签: ${tagsStr || '无'}
- 类型分布: ${typesStr}
- 折扣最深 Top5: ${topDisc || '无'}
- 最贵游戏 Top5: ${topExpensive || '无'}

# 输出格式
严格按以下 JSON 格式输出，不要输出任何其他文字：
{
  "oneLiner": "一句话犀利总结，30字以内，直击要害",
  "sections": [
    {"title": "${t('aiSecOverview')}", "content": "2-4句，点评愿望单规模、收藏习惯、时间跨度"},
    {"title": "${t('aiSecSpending')}", "content": "2-4句，分析总价值、价格结构、折扣敏感度、免费/无价格占比"},
    {"title": "${t('aiSecPreference')}", "content": "2-4句，从标签和类型分布推断游戏品味与偏好"},
    {"title": "${t('aiSecHighlights')}", "content": "2-4句，先肯定亮点再点出槽点，犀利但建设性"},
    {"title": "${t('aiSecAdvice')}", "content": "2-4句，给出具体的入手/清理/等等党建议"}
  ]
}`;
    }

    // 触发 AI 分析（防重入；未配置 Key 时全局报错并打开设置）
    async function triggerAiInsight() {
        if (aiInsight.loading) return;
        if (!aiStorage.getApiKey()) {
            aiGlobalError(t('aiNotConfigured'));
            openSettings();
            return;
        }
        aiInsight.loading = true;
        aiInsight.error = '';
        aiInsight.result = null;
        aiInsight.truncated = false;
        aiInsight.sig = aiDataSig();
        updateAiInsightUI();
        try {
            const { content, truncated } = await callAiApi(buildWishlistPrompt());
            const result = safeParseAiJson(content);
            if (!result.oneLiner || !Array.isArray(result.sections) || !result.sections.length) {
                throw new Error('AI 返回结构不完整');
            }
            aiInsight.result = result;
            aiInsight.truncated = truncated;
        } catch (e) {
            aiInsight.error = e.message || 'AI 分析失败';
            aiGlobalError(aiInsight.error);
        } finally {
            aiInsight.loading = false;
            updateAiInsightUI();
        }
    }

    // AI 卡片 HTML（分析页内嵌，位于热门标签容器之下）
    function renderAiInsightHtml() {
        const configured = !!aiStorage.getApiKey();
        const model = aiStorage.getModel();
        const stale = aiInsight.result && aiInsight.sig !== aiDataSig(); // 数据已变化，旧结论失效
        const btnLabel = aiInsight.loading ? t('aiAnalyzing') : (aiInsight.result ? t('aiReanalyze') : t('aiStart'));
        const spinSvg = `<svg class="swe-ai-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`;

        let bodyHtml;
        if (aiInsight.loading) {
            bodyHtml = `<div class="swe-ai-empty">
                <div class="swe-ai-empty-icon swe-ai-spin">${ICONS.refresh}</div>
                <div class="swe-ai-empty-text">${t('aiAnalyzing')}</div>
                <div class="swe-ai-empty-sub">${t('aiEmptyHint')}</div>
            </div>`;
        } else if (aiInsight.error) {
            bodyHtml = `<div class="swe-ai-empty">
                <div class="swe-ai-empty-text swe-ai-error">⚠ ${t('aiFailed')}: ${escapeHTML(aiInsight.error)}</div>
            </div>`;
        } else if (aiInsight.result && !stale) {
            const r = aiInsight.result;
            const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];
            bodyHtml = `${aiInsight.truncated ? `<div class="swe-ai-truncated">⚠ ${t('aiTruncated')}</div>` : ''}
                <div class="swe-ai-oneliner">${ICONS.sparkles}<div>${escapeHTML(r.oneLiner)}</div></div>
                ${r.sections.map((sec, i) => `<div class="swe-ai-sec">
                    <div class="swe-ai-sec-bar" style="background:${colors[i % colors.length]}"></div>
                    <div class="swe-ai-sec-body">
                        <div class="swe-ai-sec-title" style="color:${colors[i % colors.length]}">${ICONS.sparkles}${escapeHTML(sec.title || '')}</div>
                        <div class="swe-ai-sec-content">${escapeHTML(sec.content || '')}</div>
                    </div>
                </div>`).join('')}`;
        } else {
            bodyHtml = `<div class="swe-ai-empty">
                <div class="swe-ai-empty-icon">${ICONS.sparkles}</div>
                <div class="swe-ai-empty-text">${t('aiSubtitle')}</div>
                <div class="swe-ai-empty-sub">${t('aiEmptyHint')}</div>
                ${!configured ? `<div class="swe-ai-warn">⚠ ${t('aiNotConfigured')} <button class="swe-btn swe-btn-sm swe-btn-primary" id="swe-ai-goto-settings">${t('aiGotoSettings')}</button></div>` : ''}
            </div>`;
        }

        return `<div class="swe-section" id="swe-ai-insight">
            <div class="swe-ai-head">
                <div class="swe-section-title">${ICONS.sparkles} ${t('aiTitle')}<span class="swe-overview-card-sub">${escapeHTML(model)}</span></div>
                <button class="swe-btn swe-btn-sm ${configured ? 'swe-btn-primary' : ''}" id="swe-ai-trigger" ${aiInsight.loading ? 'disabled' : ''}>${aiInsight.loading ? spinSvg : ICONS.sparkles}${btnLabel}</button>
            </div>
            <div class="swe-ai-body">${bodyHtml}</div>
        </div>`;
    }

    // 数据就绪后局部刷新 AI 卡片（元素不存在说明不在分析页，跳过）
    function updateAiInsightUI() {
        const el = document.getElementById('swe-ai-insight');
        if (!el) return;
        el.outerHTML = renderAiInsightHtml();
        bindAiEvents();
    }

    function bindAiEvents() {
        const trigger = document.getElementById('swe-ai-trigger');
        if (trigger) trigger.addEventListener('click', triggerAiInsight);
        const goto = document.getElementById('swe-ai-goto-settings');
        if (goto) goto.addEventListener('click', openSettings);
    }

    // ============================================================
    //  v1.0.6 设置浮窗（AI 配置）
    // ============================================================
    let settingsOverlayEl = null;
    function ensureSettings() {
        if (settingsOverlayEl) return;
        settingsOverlayEl = document.createElement('div');
        settingsOverlayEl.className = 'swe-settings-overlay';
        settingsOverlayEl.setAttribute('data-swe-plugin-ui', '1');
        settingsOverlayEl.innerHTML = `
            <div class="swe-settings-panel" role="dialog" aria-label="${t('settingsTitle')}">
                <div class="swe-settings-header">
                    <span>${ICONS.settings} ${t('settingsTitle')}</span>
                    <button class="swe-settings-close" aria-label="${t('closeBtn')}">${ICONS.close}</button>
                </div>
                <div class="swe-settings-body" id="swe-settings-body"></div>
            </div>`;
        document.body.appendChild(settingsOverlayEl);
        settingsOverlayEl.querySelector('.swe-settings-close').addEventListener('click', closeSettings);
        settingsOverlayEl.addEventListener('click', e => { if (e.target === settingsOverlayEl) closeSettings(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && settingsOverlayEl.classList.contains('swe-show')) closeSettings(); });
    }

    function openSettings() {
        ensureSettings();
        renderSettingsBody();
        settingsOverlayEl.classList.add('swe-show');
    }

    function closeSettings() {
        if (settingsOverlayEl) settingsOverlayEl.classList.remove('swe-show');
    }

    function renderSettingsBody() {
        const body = settingsOverlayEl.querySelector('#swe-settings-body');
        if (!body) return;
        body.innerHTML = `
            <div class="swe-settings-block">
                <div class="swe-settings-section-title">${ICONS.trophy} ${t('lbSteamApiTitle')}</div>
                <div class="swe-settings-tip">${t('lbSteamKeyHelp')}</div>
                <div class="swe-form-group">
                    <label>${t('lbSteamKeyLabel')}</label>
                    <input type="password" class="swe-form-input" id="swe-set-steam-key" value="${escapeHTML(steamApiKey.get())}" placeholder="Steam Web API Key" autocomplete="off">
                    <div class="swe-form-hint"><a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener">steamcommunity.com/dev/apikey</a></div>
                </div>
            </div>
            <div class="swe-settings-block">
                <div class="swe-settings-section-title">${ICONS.history} ${t('itadSectionTitle')}</div>
                <div class="swe-settings-tip">${t('itadKeyHelp')}</div>
                <div class="swe-form-group">
                    <label>${t('itadKeyLabel')}</label>
                    <div class="swe-settings-inline">
                        <input type="password" class="swe-form-input" id="swe-set-itad-key" value="${escapeHTML(getItadKey())}" placeholder="ITAD API Key" autocomplete="off">
                        <button type="button" class="swe-btn swe-btn-sm" id="swe-itad-test">${t('itadTest')}</button>
                    </div>
                    <div class="swe-form-hint"><a href="https://isthereanydeal.com/apps/my/" target="_blank" rel="noopener">isthereanydeal.com/apps/my</a></div>
                </div>
            </div>
            <div class="swe-settings-block">
                <div class="swe-settings-section-title">${ICONS.sparkles} ${t('aiSectionTitle')}</div>
                <div class="swe-settings-tip">${t('aiApiKeyHelp')}</div>
                <div class="swe-form-group">
                    <label>${t('aiApiKeyLabel')}</label>
                    <input type="password" class="swe-form-input" id="swe-set-ai-key" value="${escapeHTML(aiStorage.getApiKey())}" placeholder="sk-xxxxxxxxxxxxxxxx" autocomplete="off">
                </div>
                <div class="swe-form-group">
                    <label>${t('aiModelLabel')}</label>
                    <input type="text" class="swe-form-input" id="swe-set-ai-model" value="${escapeHTML(aiStorage.getModel())}" placeholder="${AI_DEFAULT_MODEL}">
                    <div class="swe-form-hint">${t('aiModelHelp')}</div>
                </div>
                <div class="swe-form-group">
                    <label>${t('aiApiUrlLabel')}</label>
                    <input type="text" class="swe-form-input" id="swe-set-ai-url" value="${escapeHTML(aiStorage.getApiUrl())}" placeholder="${AI_DEFAULT_URL}">
                    <div class="swe-form-hint">${t('aiApiUrlHelp')}</div>
                </div>
            </div>
            <div class="swe-settings-block">
                <div class="swe-settings-section-title">${ICONS.trash} ${t('dataMgmtSection')}</div>
                <div class="swe-settings-tip">${t('cacheBackupHelp')}</div>
                <div class="swe-settings-inline" style="margin:6px 0;">
                    <button class="swe-btn swe-btn-sm" id="swe-settings-export-cache" type="button">${ICONS.download} ${t('cacheExport')}</button>
                    <button class="swe-btn swe-btn-sm" id="swe-settings-import-cache" type="button">${ICONS.history} ${t('cacheImport')}</button>
                    <input type="file" id="swe-settings-import-file" accept=".json,application/json" style="display:none">
                </div>
                <div class="swe-form-hint" id="swe-cache-backup-status"></div>
                <div class="swe-settings-tip" style="margin-top:10px;">${t('clearCacheConfirm')}</div>
                <button class="swe-btn" id="swe-settings-clear-cache" style="width:100%;padding:8px;border:1px solid rgba(248,113,113,0.3);background:rgba(248,113,113,0.08);color:#f87171;border-radius:6px;cursor:pointer;font-size:12px;transition:background 0.16s;">${ICONS.trash} ${t('clearCache')}</button>
            </div>
            <div class="swe-settings-footer">
                <button class="swe-btn swe-btn-primary" id="swe-settings-save">${t('save')}</button>
                <span class="swe-settings-status" id="swe-settings-status"></span>
            </div>`;
        const statusEl = body.querySelector('#swe-settings-status');
        body.querySelector('#swe-itad-test').addEventListener('click', async () => {
            const key = body.querySelector('#swe-set-itad-key').value.trim();
            if (!key) {
                statusEl.textContent = t('itadNeedKey');
                statusEl.style.color = '#fbbf24';
                return;
            }
            statusEl.textContent = t('itadTesting');
            statusEl.style.color = '';
            try {
                const ok = await testItadKey(key);
                statusEl.textContent = ok ? '✓ ' + t('itadTestOk') : t('itadTestFail');
                statusEl.style.color = ok ? '#34d399' : '#f87171';
            } catch (e) {
                statusEl.textContent = t('itadTestFail');
                statusEl.style.color = '#f87171';
            }
        });
        body.querySelector('#swe-settings-save').addEventListener('click', () => {
            steamApiKey.set(body.querySelector('#swe-set-steam-key').value.trim());
            setItadKey(body.querySelector('#swe-set-itad-key').value.trim());
            aiStorage.setApiKey(body.querySelector('#swe-set-ai-key').value.trim());
            aiStorage.setModel(body.querySelector('#swe-set-ai-model').value.trim() || AI_DEFAULT_MODEL);
            aiStorage.setApiUrl(body.querySelector('#swe-set-ai-url').value.trim() || AI_DEFAULT_URL);
            // v1.4.8: 保存 Steam Key 后，若正在排行榜页则立即重新加载
            try {
                lbState.error = '';
                if (activeTab === 'leaderboard') {
                    if (!lbState.data) lbPreheatFromCache();
                    lbFetchData({ force: true });
                }
            } catch (e) { /* ignore */ }
            const status = body.querySelector('#swe-settings-status');
            status.style.color = '#34d399';
            status.textContent = '✓ ' + t('saved');
            toast(t('saved'), 'success');
            setTimeout(() => {
                closeSettings();
                updateAiInsightUI();
                if (activeTab === 'wishlist' && state.regionCmp.open) renderActiveTab();
            }, 600);
        });
        // v1.3.1: 设置页清除缓存按钮
        const clearCacheBtn = body.querySelector('#swe-settings-clear-cache');
        if (clearCacheBtn) {
            clearCacheBtn.addEventListener('click', async () => {
                if (!confirm(t('clearCacheConfirm'))) return;
                await clearCacheDB();
                localStorage.removeItem(CACHE_KEYS.FP);
                localStorage.removeItem(CACHE_KEYS.META);
                localStorage.removeItem(CACHE_KEYS.VERSION);
                clearEnhancementCaches();
                state.items = [];
                state.filtered = [];
                state.allLoaded = false;
                cachedStats = null;
                markSearchIndexDirty();
                toast(t('clearCache'), 'info');
                closeSettings();
                renderActiveTab();
                updateLoadBtn();
            });
            clearCacheBtn.addEventListener('mouseenter', () => { clearCacheBtn.style.background = 'rgba(248,113,113,0.16)'; });
            clearCacheBtn.addEventListener('mouseleave', () => { clearCacheBtn.style.background = 'rgba(248,113,113,0.08)'; });
        }
        // v1.8.0: 缓存导出 / 导入（跨浏览器迁移）
        const backupStatusEl = body.querySelector('#swe-cache-backup-status');
        const exportCacheBtn = body.querySelector('#swe-settings-export-cache');
        const importCacheBtn = body.querySelector('#swe-settings-import-cache');
        const importFileInput = body.querySelector('#swe-settings-import-file');
        if (exportCacheBtn) {
            exportCacheBtn.addEventListener('click', async () => {
                if (exportCacheBtn.disabled) return;
                exportCacheBtn.disabled = true;
                if (backupStatusEl) { backupStatusEl.style.color = ''; backupStatusEl.textContent = t('cacheExporting'); }
                try {
                    const manifest = await sweExportCacheBackupToFile();
                    const msg = t('cacheExportDone', { items: manifest.wishlistCount, keys: manifest.gmKeyCount });
                    if (backupStatusEl) { backupStatusEl.style.color = '#34d399'; backupStatusEl.textContent = msg; }
                    toast(msg, 'success');
                } catch (e) {
                    const msg = t('cacheExportFail', { msg: e && e.message || String(e) });
                    if (backupStatusEl) { backupStatusEl.style.color = '#f87171'; backupStatusEl.textContent = msg; }
                    toast(msg, 'error');
                } finally {
                    exportCacheBtn.disabled = false;
                }
            });
        }
        if (importCacheBtn && importFileInput) {
            importCacheBtn.addEventListener('click', () => importFileInput.click());
            importFileInput.addEventListener('change', async () => {
                const file = importFileInput.files && importFileInput.files[0];
                importFileInput.value = '';   // 允许重复选择同一文件
                if (!file) return;
                if (backupStatusEl) { backupStatusEl.style.color = ''; backupStatusEl.textContent = t('cacheImportReading'); }
                try {
                    const parsed = JSON.parse(await file.text());
                    const result = await sweImportCacheBackup(parsed);
                    if (result.cancelled) {
                        if (backupStatusEl) backupStatusEl.textContent = t('cacheImportCancelled');
                        return;
                    }
                    const msg = t('cacheImportDone', { items: result.items, keys: result.gm.ok });
                    if (backupStatusEl) { backupStatusEl.style.color = '#34d399'; backupStatusEl.textContent = msg; }
                    toast(msg, 'success');
                    // GM 缓存在启动时读入内存；刷新一次让导入的缓存全部生效
                    setTimeout(() => { try { location.reload(); } catch (e) { /* ignore */ } }, 800);
                } catch (e) {
                    const msg = t('cacheImportFail', { msg: e && e.message || String(e) });
                    if (backupStatusEl) { backupStatusEl.style.color = '#f87171'; backupStatusEl.textContent = msg; }
                    toast(msg, 'error');
                }
            });
        }
    }

    // ============================================================
    //  分析仪表标签页
    // ============================================================
    function renderAnalytics() {
        const s = computeStats();
        if (statsLoadingActive()) return renderChartsLoadingHtml();  // v1.7.0: 富集完成前骨架空态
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
        const upcoming = computeUpcoming();

        // 评分分布：5 列柱状
        const reviewViz = renderReviewViz(reviewData);
        // 优先级分布：水平柱状
        const priorityViz = renderPriorityViz(priorityDist);
        // 类型 / 平台：donut 居中 + 图例底部 2 列
        const typeViz = renderDonutWithLegend(typeData, t('total'), s.n);
        const platformViz = renderDonutWithLegend(platformData, t('total'), s.platforms.windows + s.platforms.mac + s.platforms.linux);
        // v1.1.3: 待上市游戏——全宽双栏（左柱状图 + 右 Top 5 列表），方便一眼看出最近要上市的游戏
        const upcomingViz = upcoming ? (() => {
            // 左栏：4 桶水平柱状图（含最近发售提示）
            const barViz = `<div class="swe-az-priority">
                ${upcoming.rows.map(d => `<div class="swe-az-priority-row">
                    <span class="swe-az-priority-lbl">${escapeHTML(d.label)}</span>
                    <div class="swe-az-priority-track">
                        <div class="swe-az-priority-fill" style="width:${(d.count / Math.max(1, ...upcoming.rows.map(x => x.count))) * 100}%;background:${d.color}"></div>
                    </div>
                    <span class="swe-az-priority-val">${d.count}</span>
                </div>`).join('')}
                ${upcoming.nearest ? `<div class="swe-az-upcoming-nearest" title="${escapeHTML(upcoming.nearest.name)}">${ICONS.clock}<span data-swe-appid="${upcoming.nearest.appId}">${escapeHTML(upcoming.nearest.name)}</span> · ${upcoming.nearest.date}</div>` : ''}
            </div>`;
            // 右栏：Top 5 列表（按发行日期升序，封面 + 名称 + 倒计时）
            const topList = upcoming.topList || [];
            const topViz = topList.length === 0
                ? `<div class="swe-empty">${t('noData')}</div>`
                : `<div class="swe-up-toplist">${topList.map((d, i) => {
                    let countdownHtml;
                    if (d.isTBA) {
                        countdownHtml = `<span class="swe-up-countdown tba">${t('upTbaLabel')}</span>`;
                    } else if (d.daysLeft === 0) {
                        countdownHtml = `<span class="swe-up-countdown today">${t('upToday')}</span>`;
                    } else if (d.daysLeft <= 30) {
                        countdownHtml = `<span class="swe-up-countdown hot">${t('upDay', { n: d.daysLeft })}</span>`;
                    } else if (d.daysLeft <= 90) {
                        countdownHtml = `<span class="swe-up-countdown warm">${t('upDay', { n: d.daysLeft })}</span>`;
                    } else {
                        countdownHtml = `<span class="swe-up-countdown cool">${t('upDay', { n: d.daysLeft })}</span>`;
                    }
                    const _upGoodUrl = sweGoodUrl(String(d.appId), 'list');
                    const imgUrl = _upGoodUrl || (SWE_CDN_AKAMAI + d.appId + '/' + SWE_LIST_CHAIN[0]);
                    return `<a class="swe-up-topitem" href="https://store.steampowered.com/app/${d.appId}" target="_blank" rel="noopener" title="${escapeHTML(d.name)}">
                        <span class="swe-up-rank">${i + 1}</span>
                        <img class="swe-up-cover" data-swe-img="list" data-appid="${d.appId}" src="${imgUrl}" alt="${escapeHTML(d.name)}" loading="lazy" referrerpolicy="no-referrer">
                        <div class="swe-up-info">
                            <div class="swe-up-name" title="${escapeHTML(d.name)}"><span data-swe-appid="${d.appId}">${escapeHTML(d.name)}</span></div>
                            <div class="swe-up-meta">${d.releaseDate ? `<span class="swe-up-date">${escapeHTML(d.releaseDate)}</span>` : ''}${countdownHtml}</div>
                        </div>
                    </a>`;
                }).join('')}</div>`;
            return `<div class="swe-upcoming-dual-grid">
                <div class="swe-upcoming-dual-left">${barViz}</div>
                <div class="swe-upcoming-dual-right">
                    <div class="swe-up-toplist-title">${ICONS.trending} ${t('upTopTitle')}</div>
                    ${topViz}
                </div>
            </div>`;
        })() : `<div class="swe-empty">${t('noData')}</div>`;
        // 标签云
        const tagGrid = renderTagGrid(s.topTags);
        // v1.1.2: 我的类别分布——两栏全宽（左柱状图 + 右环形图）
        const catDist = computeCategoryDist();
        const categoryBarViz = (() => {
            if (!catDist || !catDist.hasCategories) return `<div class="swe-empty">${t('catNoCategory')}</div>`;
            const allRows = [...catDist.rows];
            if (catDist.uncatCount > 0) allRows.push(catDist.uncat);
            const maxCount = Math.max(1, ...allRows.map(r => r.count));
            const renderCatCard = (d) => {
                const isUncat = d.id === '__uncat__';
                const nameStyle = isUncat ? 'font-style:italic;color:var(--swe-text-2)' : '';
                return `<div class="swe-cat-card" style="--cat-color:${d.color}">
                    <div class="swe-cat-header">
                        <span class="swe-cat-dot"></span>
                        <span class="swe-cat-name" style="${nameStyle}" title="${escapeHTML(d.label)}">${escapeHTML(d.label)}</span>
                        <span class="swe-cat-count">${d.count}<span class="swe-cat-pct">${(d.pct * 100).toFixed(0)}%</span></span>
                    </div>
                    <div class="swe-cat-stats">
                        ${d.totalValue > 0 ? `<span class="swe-cat-stat" title="${t('kpiTotalValue')}">${ICONS.dollar}${fmtPriceCompact(d.totalValue)}</span>` : ''}
                        ${d.discountCount > 0 ? `<span class="swe-cat-stat" title="${t('onlyDiscounted')}">${ICONS.tag}${d.discountCount}</span>` : ''}
                        ${d.comingSoonCount > 0 ? `<span class="swe-cat-stat" title="${t('kpiSoon')}">${ICONS.clock}${d.comingSoonCount}</span>` : ''}
                        ${d.inLibraryCount > 0 ? `<span class="swe-cat-stat" title="${t('onlyOwned')}">${ICONS.userCheck}${d.inLibraryCount}</span>` : ''}
                    </div>
                    <div class="swe-cat-bar-track"><div class="swe-cat-bar-fill" style="width:${(d.count / maxCount * 100).toFixed(1)}%;background:${d.color}"></div></div>
                </div>`;
            };
            return `<div class="swe-cat-list">${allRows.map(renderCatCard).join('')}</div>`;
        })();
        // v1.1.2: 类别占比环形图
        const categoryDonutViz = (() => {
            if (!catDist || !catDist.hasCategories) return `<div class="swe-empty">${t('catNoCategory')}</div>`;
            const allRows = [...catDist.rows];
            if (catDist.uncatCount > 0) allRows.push(catDist.uncat);
            const donutData = allRows.map(r => ({ label: r.label, count: r.count, color: r.color }));
            return renderDonutWithLegend(donutData, t('chartCategory'), catDist.total);
        })();

        // v1.14.0：逐块门控 —— 评分依赖 review 维度，待上市依赖 release 维度；
        // 类型/平台/优先级/类别/标签来自 SSR 与愿望单条目本身，条目一到就能出，不门控
        const gReview = sweBlockGate('review', reviewViz, sweBlockSkeleton('chart'));
        const gUpcoming = sweBlockGate('release', upcomingViz, sweBlockSkeleton('chart'));
        return `<div class="swe-content swe-content-analytics">
            ${sweCoverageNoteHtml()}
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
                    ${gReview}
                </div>
                <div class="swe-section swe-analytics-cell">
                    <div class="swe-section-title">${ICONS.dashboard} ${t('chartPriority')}</div>
                    ${priorityViz}
                </div>
            </div>
            <div class="swe-section swe-cat-dual-section">
                <div class="swe-section-title">${ICONS.tag} ${t('chartCategory')}<span class="swe-overview-card-sub">${catDist && catDist.hasCategories ? catDist.rows.length : 0}</span></div>
                <div class="swe-cat-dual-grid">
                    <div class="swe-cat-dual-left">${categoryBarViz}</div>
                    <div class="swe-cat-dual-right">${categoryDonutViz}</div>
                </div>
            </div>
            <div class="swe-section swe-upcoming-dual-section">
                <div class="swe-section-title">${ICONS.calendar} ${t('chartUpcoming')}<span class="swe-overview-card-sub">${upcoming ? upcoming.total : 0}</span></div>
                ${gUpcoming}
            </div>
            ${renderHistLowSection()}
            <div class="swe-section swe-section-flex">
                <div class="swe-section-title">${ICONS.tag} ${t('chartTags')}<span class="swe-overview-card-sub">${s.topTags.length}</span></div>
                ${tagGrid}
            </div>
            ${renderAiInsightHtml()}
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
        if (statsLoadingActive()) return renderChartsLoadingHtml();  // v1.7.0: 富集完成前骨架空态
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
            ${sweCoverageNoteHtml()}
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
    //  v1.3.0 通用游戏搜索（中文/拼音缩写/英文子串匹配）
    //  设计参考 steam-game-library-viewer 2.9.56，委托 sglv-pinyin.lib.js
    //  数据源：state.items（愿望单游戏列表），全部标记为 type:'wishlist'
    // ============================================================

    // 实时求值获取拼音库——@require 脚本可能因网络延迟晚于主脚本执行
    function _getPinyinLib() {
        return (typeof window !== 'undefined' && window.SGLVPinyin)
            || (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVPinyin)
            || null;
    }

    // v1.3.5: 拼音补丁表——sglv-pinyin.lib.js 的 @require 版本仅含 3893 字，
    // 缺少 90+ 个游戏名常用字（神话/自然/诗意/武侠/颜色等）。
    // 由于 lib.table 与内部 _TABLE 是同一引用，运行时 Object.assign 即可生效。
    const _PINYIN_SUPPLEMENT = {
        // 神话/奇幻
        '羲':'x','昊':'h','曦':'x','宸':'c','寰':'h','瀛':'y','鸾':'l','麟':'l','麒':'q',
        '饕':'t','餮':'t','貔':'p','貅':'x','魑':'c','魅':'m','魍':'w','魉':'l','魇':'y',
        '恺':'k','龠':'y','龑':'y','龘':'d',
        // 自然/元素
        '霖':'l','霏':'f','雯':'w','斐':'f','斓':'l','炜':'w','烨':'y','熠':'y','焱':'y',
        '煦':'x','熹':'x','玥':'y','珺':'j','瑜':'y','璟':'j','璇':'x','璐':'l','琛':'c',
        '琦':'q','琪':'q','珑':'l','瀚':'h','潇':'x','霆':'t','淼':'m','漪':'y','滢':'y','潋':'l',
        // 诗意/文学
        '睿':'r','馨':'x','颍':'y','飒':'s','骁':'x','骐':'q','骥':'j','奕':'y','煜':'y',
        '祺':'q','皓':'h','晟':'s','甯':'n','宥':'y','庾':'y','芷':'z','薇':'w','芊':'q',
        '茗':'m','荀':'x','茜':'q','菡':'h','萱':'x','蓓':'b','蕙':'h','薰':'x','籁':'l',
        // 武侠/军事
        '弩':'n','铠':'k',
        // 情感/状态
        '槃':'p','瞬':'s',
        // 颜色/宝石
        '瑙':'n','翡':'f','琥':'h','珀':'p','钻':'z','瑾':'j','璞':'p','璧':'b','璨':'c',
        // 建筑/场所
        '榭':'x',
        // 其他常见游戏名用字
        '熙':'x','桀':'j','凰':'h','瑾':'j','琰':'y','瑢':'r','璀':'c','璜':'h','璠':'f',
        '珩':'h','琉':'l','璃':'l','玎':'d','玢':'b','珞':'l','琛':'c','琦':'q','琬':'w',
        '琰':'y','瑟':'s','琉':'l','璃':'l',
    };
    let _pinyinSupplemented = false;
    function _ensurePinyinSupplement() {
        if (_pinyinSupplemented) return;
        const lib = _getPinyinLib();
        if (!lib || !lib.table) return;
        let added = 0;
        for (const ch in _PINYIN_SUPPLEMENT) {
            if (!(ch in lib.table)) { lib.table[ch] = _PINYIN_SUPPLEMENT[ch]; added++; }
        }
        _pinyinSupplemented = true;
        if (added > 0) console.log(`[SWE] 拼音补丁已注入: +${added} 字 (总 ${Object.keys(lib.table).length})`);
    }

    // 标点/空格剥离正则（与 sglv-pinyin.lib.js 一致）
    const _PUNCT_STRIP_RE = /[\s\-_:：·、，,.\/\\()（）\[\]【】''""]/g;
    const _PUNCT_TEST_RE = /[\s\-_:：·、，,.\/\\()（）\[\]【】''""]/;

    // 搜索索引
    const _searchIndex = [];
    const _searchIndexByAppid = new Map();
    let _searchIndexBuilt = false;

    function buildSearchIndex() {
        _searchIndex.length = 0;
        _searchIndexByAppid.clear();
        if (Array.isArray(state.items)) {
            for (const it of state.items) {
                if (!it || !it.appId) continue;
                const appid = Number(it.appId);
                if (_searchIndexByAppid.has(appid)) continue;
                _searchIndexByAppid.set(appid, {
                    appid, name: it.name || '', type: 'wishlist',
                    wishlist: true, owned: false, store: false,
                    _item: it,
                    _scoreBias: 20,
                });
            }
        }
        // 将 Map 中的条目转入数组——searchByPinyin 读取的是 _searchIndex 数组
        for (const entry of _searchIndexByAppid.values()) {
            _searchIndex.push(entry);
        }
        _searchIndexBuilt = true;
        console.log(`[SWE] 全局搜索索引已构建: ${_searchIndex.length} 条 (wishlist)`);
    }

    function markSearchIndexDirty() { _searchIndexBuilt = false; }

    // v1.4.30: 搜索用名 = 原始名 + 中文别名。愿望单 API 返回英文名，
    //   中文名虽有静态索引（nameCnIndex）/本地缓存却只补 DOM，从不进搜索索引。
    //   每次搜索前同步刷新别名，中文/英文/拼音首字母三路都能命中。
    function _sweBuildSearchName(name, nameZh) {
        return (nameZh && nameZh !== name) ? (name + ' ' + nameZh) : name;
    }
    function _sweRefreshSearchNames() {
        let local = null;
        try { local = sweGameNameCacheLoad(); } catch (e) { }
        for (const e of _searchIndex) {
            const id = String(e.appid);
            let zh = '';
            try { zh = nameCnIndexGet(id) || ''; } catch (err) { }
            if (!zh && local) {
                const c = local[id];
                const n = (c && c.name) || '';
                if (SWE_NAMECN_CJK.test(n)) zh = n;   // 只认确证含 CJK 的，英文污染一律不采
            }
            if (e._nameZh !== zh) {
                e._nameZh = zh;
                e.searchName = _sweBuildSearchName(e.name, zh);
            }
        }
    }

    function searchGames(query, limit = 30) {
        if (!_searchIndexBuilt) buildSearchIndex();
        _sweRefreshSearchNames();
        const lib = _getPinyinLib();
        if (!lib) { console.warn('[SWE] 拼音库未加载,搜索不可用'); return []; }
        _ensurePinyinSupplement();  // v1.3.5: 注入拼音补丁（仅首次执行）
        if (_searchIndex.length === 0) {
            console.warn('[SWE] 搜索索引为空,请先加载愿望单数据');
            return [];
        }
        return lib.searchByPinyin(query, _searchIndex, { limit, getName: e => e.searchName || e.name });
    }

    // 高亮匹配片段（v1.4.30：中文别名命中时高亮中文名）
    function highlightMatch(name, query, nameZh) {
        if (nameZh && query) {
            const qCn = String(query).trim();
            if (qCn) {
                const idxZh = nameZh.toLowerCase().indexOf(qCn.toLowerCase());
                if (idxZh >= 0) {
                    return escapeHTML(nameZh.slice(0, idxZh))
                        + '<mark>' + escapeHTML(nameZh.slice(idxZh, idxZh + qCn.length)) + '</mark>'
                        + escapeHTML(nameZh.slice(idxZh + qCn.length));
                }
            }
        }
        if (!name || !query) return escapeHTML(name || '');
        const escaped = escapeHTML(name);
        const q = String(query).trim();
        if (!q) return escaped;
        const lowerName = name.toLowerCase();
        const lowerQ = q.toLowerCase();
        const idx = lowerName.indexOf(lowerQ);
        if (idx >= 0) {
            return escapeHTML(name.slice(0, idx)) + '<mark>' + escapeHTML(name.slice(idx, idx + q.length)) + '</mark>' + escapeHTML(name.slice(idx + q.length));
        }
        // 去空格匹配
        const nameNoSpace = lowerName.replace(_PUNCT_STRIP_RE, '');
        const qNoSpace = lowerQ.replace(_PUNCT_STRIP_RE, '');
        const idx2 = nameNoSpace.indexOf(qNoSpace);
        if (idx2 >= 0) {
            let count = 0, startOrig = -1, endOrig = -1;
            for (let i = 0; i < name.length; i++) {
                const c = name[i].toLowerCase();
                if (!_PUNCT_TEST_RE.test(c)) {
                    if (count === idx2) startOrig = i;
                    if (count === idx2 + qNoSpace.length - 1) { endOrig = i + 1; break; }
                    count++;
                }
            }
            if (startOrig >= 0 && endOrig > startOrig) {
                return escapeHTML(name.slice(0, startOrig)) + '<mark>' + escapeHTML(name.slice(startOrig, endOrig)) + '</mark>' + escapeHTML(name.slice(endOrig));
            }
        }
        // 拼音首字母匹配高亮
        const lib = _getPinyinLib();
        if (lib && typeof lib.toPinyinAbbr === 'function') {
            const pinyinAbbr = lib.toPinyinAbbr(name).toLowerCase();
            const idx3 = pinyinAbbr.indexOf(lowerQ);
            if (idx3 >= 0) {
                return escapeHTML(name.slice(0, idx3)) + '<mark>' + escapeHTML(name.slice(idx3, idx3 + q.length)) + '</mark>' + escapeHTML(name.slice(idx3 + q.length));
            }
            const abbrNoSpace = pinyinAbbr.replace(_PUNCT_STRIP_RE, '');
            const idx4 = abbrNoSpace.indexOf(qNoSpace);
            if (idx4 >= 0) {
                let count2 = 0, startOrig2 = -1, endOrig2 = -1;
                for (let i = 0; i < pinyinAbbr.length; i++) {
                    const c = pinyinAbbr[i];
                    if (!_PUNCT_TEST_RE.test(c)) {
                        if (count2 === idx4) startOrig2 = i;
                        if (count2 === idx4 + qNoSpace.length - 1) { endOrig2 = i + 1; break; }
                        count2++;
                    }
                }
                if (startOrig2 >= 0 && endOrig2 > startOrig2) {
                    return escapeHTML(name.slice(0, startOrig2)) + '<mark>' + escapeHTML(name.slice(startOrig2, endOrig2)) + '</mark>' + escapeHTML(name.slice(endOrig2));
                }
            }
        }
        return escaped;
    }

    // --- 搜索下拉浮层状态 ---
    let _gsFocusIdx = -1;
    let _gsLastResults = [];
    let _gsLastQuery = '';
    let _gsInputEl = null;
    let _gsPopEl = null;
    let _gsSearchWrap = null;
    let _gsClearBtn = null;
    let _gsDebounceTimer = null;

    function _gsShowPop(show) {
        if (!_gsPopEl) return;
        _gsPopEl.classList.toggle('show', show);
    }

    function closeSearchPop() {
        _gsShowPop(false);
        _gsFocusIdx = -1;
    }

    // 获取游戏缩略图 URL（header 图）
    function _getGameThumbUrl(appid) {
        return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/capsule_184x69.jpg`;
    }

    function renderSearchResults(query) {
        if (!_gsPopEl) return;
        const q = String(query || '').trim();
        if (!q) { _gsShowPop(false); _gsLastResults = []; return; }
        const results = searchGames(q, 30);
        _gsLastResults = results;
        _gsLastQuery = q;
        _gsFocusIdx = -1;
        if (results.length === 0) {
            _gsPopEl.innerHTML = `<div class="swe-gs-empty">
                <div class="swe-gs-empty-icon">${ICONS.search}</div>
                <span>${escapeHTML(t('gsEmpty'))}</span>
            </div>`;
            _gsShowPop(true);
            return;
        }
        const header = `<div class="swe-gs-header"><span>${escapeHTML(t('gsHeader'))}</span><span class="swe-gs-header-count">${results.length}</span></div>`;
        const items = results.map((entry, idx) => {
            const htmlName = highlightMatch(entry.name, q, entry._nameZh);
            const thumbSrc = _getGameThumbUrl(entry.appid);
            const typeText = t('gsTypeWishlist');
            // v1.3.3：从缓存获取更新时间（搜索下拉仅用缓存，不触发后台请求）
            const cachedUpdate = getCachedUpdateDisplay(entry.appid);
            let subText = t('gsTypeWishlist') + ' · AppID ' + entry.appid;
            if (cachedUpdate) subText += ' · ' + t('lastUpdateShort') + ': ' + cachedUpdate;
            // 价格信息
            let priceHtml = '';
            const it = entry._item;
            if (it) {
                if (it.isFree) { priceHtml = `<span class="swe-gs-item-price">${escapeHTML(t('dpFree'))}</span>`; }
                else if (it.finalPrice > 0) {
                    const cur = state.currency;
                    const sym = cur ? cur.symbol : '¥';
                    priceHtml = `<span class="swe-gs-item-price">${sym}${escapeHTML(String(it.finalPrice))}</span>`;
                    if (it.discountPct > 0) priceHtml += `<span class="swe-gs-item-discount">-${escapeHTML(String(it.discountPct))}%</span>`;
                }
            }
            return `<div class="swe-gs-item" data-idx="${idx}" data-appid="${entry.appid}">
                <div class="swe-gs-item-thumb"><img src="${escapeHTML(thumbSrc)}" alt="" loading="lazy" data-swe-onerror="self"></div>
                <div class="swe-gs-item-body">
                    <div class="swe-gs-item-name">${htmlName}</div>
                    <div class="swe-gs-item-sub">${escapeHTML(subText)}</div>
                </div>
                <div class="swe-gs-item-right">
                    <span class="swe-gs-item-type wishlist">${escapeHTML(typeText)}</span>
                    ${priceHtml}
                </div>
            </div>`;
        }).join('');
        const footer = locale !== 'en'
            ? `<div class="swe-gs-footer">
                <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
                <span><kbd>Enter</kbd> 跳转</span>
                <span><kbd>Esc</kbd> 关闭</span>
            </div>`
            : `<div class="swe-gs-footer">
                <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
                <span><kbd>Enter</kbd> Open</span>
                <span><kbd>Esc</kbd> Close</span>
            </div>`;
        _gsPopEl.innerHTML = header + items + footer;
        _gsShowPop(true);
        _gsPopEl.querySelectorAll('.swe-gs-item').forEach(itemEl => {
            const idx = Number(itemEl.dataset.idx);
            itemEl.addEventListener('mouseenter', () => { _gsFocusIdx = idx; _gsUpdateFocusClass(); });
            itemEl.addEventListener('click', (ev) => {
                ev.preventDefault(); ev.stopPropagation();
                const target = _gsLastResults[idx];
                if (target) _gsJumpToGame(target);
            });
        });
    }

    function _gsUpdateFocusClass() {
        if (!_gsPopEl) return;
        const items = _gsPopEl.querySelectorAll('.swe-gs-item');
        items.forEach((el, i) => { el.classList.toggle('focus', i === _gsFocusIdx); });
        if (_gsFocusIdx >= 0 && items[_gsFocusIdx]) {
            items[_gsFocusIdx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    // --- 搜索详情视图（替换内容区） ---
    let _sdDetailToken = 0;  // 异步竞态保护
    let _sdPrevTab = 'overview';  // 返回时的目标 tab
    let _sdCurrentEntry = null;

    function closeSearchDetail() {
        _sdDetailToken++;  // 使任何在途的详情请求失效
        _sdCurrentEntry = null;
        activeTab = _sdPrevTab;
        document.querySelectorAll('.swe-tab').forEach(tb => {
            const isActive = tb.dataset.tab === _sdPrevTab;
            tb.classList.toggle('active', isActive);
            tb.setAttribute('aria-selected', isActive);
        });
        renderActiveTab();
    }

    // 跳转到搜索详情
    function _gsJumpToGame(entry) {
        if (!entry) return;
        closeSearchPop();
        if (_gsInputEl) { _gsInputEl.value = ''; _gsInputEl.dispatchEvent(new Event('input')); }
        // 记录当前 tab 以便返回
        _sdPrevTab = activeTab;
        _sdCurrentEntry = entry;
        // 切换到搜索详情视图
        activeTab = 'search-detail';
        document.querySelectorAll('.swe-tab').forEach(tb => tb.classList.remove('active'));
        renderActiveTab();
    }

    // 渲染搜索详情视图（在 swe-body 中）
    function renderSearchDetail() {
        const entry = _sdCurrentEntry;
        if (!entry) return '';
        const backLabel = t('gsBackHint', { tab: t('tab' + (_sdPrevTab.charAt(0).toUpperCase() + _sdPrevTab.slice(1))) });
        return `<div class="swe-search-detail">
            <div class="swe-sd-back" id="swe-sd-back">
                ${ICONS.chevronLeft}
                <span>${escapeHTML(backLabel)}</span>
            </div>
            <div id="swe-sd-content">
                <div class="swe-sd-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="32" height="32"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoading'))}</span>
                </div>
            </div>
        </div>`;
    }

    // 绑定返回按钮 + 启动详情加载
    function _bindSearchDetailEvents() {
        const backBtn = document.getElementById('swe-sd-back');
        if (backBtn) backBtn.addEventListener('click', closeSearchDetail);
        if (_sdCurrentEntry) {
            _loadAndRenderDetail(_sdCurrentEntry);
        }
    }

    // 加载并渲染详情（3 路并行：详情/地区价格/史低）
    async function _loadAndRenderDetail(entry) {
        const token = ++_sdDetailToken;
        const contentEl = document.getElementById('swe-sd-content');
        if (!contentEl) return;

        // 获取 SGLVAppDetail 库
        const A = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVAppDetail)
            || (typeof window !== 'undefined' && window.SGLVAppDetail);

        // 渲染基础布局（3 个区块的骨架）
        contentEl.innerHTML = _renderDetailSkeleton(entry);
        if (token !== _sdDetailToken) return;

        // 绑定商店页按钮
        const storeBtn = contentEl.querySelector('#swe-sd-store-btn');
        if (storeBtn) storeBtn.href = `https://store.steampowered.com/app/${entry.appid}`;

        // v1.4.4: AI 深度对话按钮
        const aiBtn = contentEl.querySelector('#swe-sd-ai-btn');
        if (aiBtn) aiBtn.addEventListener('click', () => {
            const sa = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SteamAgent) || window.SteamAgent;
            if (!sa || !sa.open) return;
            const prompt = `请帮我深度分析 Steam 游戏「${entry.name}」(AppID: ${entry.appid})，我正在关注这款游戏，请从以下角度分析：\n1. 游戏评价和口碑趋势\n2. 当前价格和打折历史\n3. 玩法特点和适合人群\n4. 是否值得入手及入手时机建议`;
            sa.open({ message: prompt });
        });

        // v1.4.28: 加入购物车 / 加入暂存箱（与「Steam 购物车增强」SCE 共用暂存箱）
        const cartItem = { appId: Number(entry.appid) || 0, name: entry.name || '' };
        const sdCartBtn = contentEl.querySelector('#swe-sd-cart-btn');
        if (sdCartBtn) sdCartBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            sdCartBtn.classList.add('is-busy');
            try {
                const res = await cartBridgeAction(cartItem, 'inCart');
                sdCartBtn.classList.remove('is-busy');
                if (res.ok) { sdCartBtn.classList.add('is-done'); toast(t('cartAdded'), 'success'); }
                else toast(cartErrorText(res.err), 'error');
            } catch (err) {
                sdCartBtn.classList.remove('is-busy');
                console.error('[SWE] detail cart add failed:', err);
                toast(t('cartAddFail'), 'error');
            }
        });
        const sdShelveBtn = contentEl.querySelector('#swe-sd-shelf-btn');
        if (sdShelveBtn) sdShelveBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            sdShelveBtn.classList.add('is-busy');
            try {
                const res = await cartBridgeAction(cartItem, 'shelved');
                sdShelveBtn.classList.remove('is-busy');
                if (res.ok) { sdShelveBtn.classList.add('is-done'); toast(t('cartShelved'), 'success'); }
                else toast(cartErrorText(res.err), 'error');
            } catch (err) {
                sdShelveBtn.classList.remove('is-busy');
                console.error('[SWE] detail shelve failed:', err);
                toast(t('cartAddFail'), 'error');
            }
        });

        // 1) 游戏详情（SGLVAppDetail.loadDetail）
        _loadDetailSection(entry, A, token, contentEl);
        // 2) 多地区价格（SGLVAppDetail.loadPrices）
        _loadPricesSection(entry, A, token, contentEl);
        // 2.5) v1.3.9 跨区送礼计算（复用 loadPrices 缓存数据）
        _loadGiftSection(entry, A, token, contentEl);
        // 3) 史低分析（本脚本的 getFullPriceHistory）
        _loadHistLowSection(entry, token, contentEl);
        // 4) v1.3.3 最后更新时间（从 SteamDB 获取，静默失败）
        _loadUpdateSection(entry, token, contentEl);
    }

    // 渲染详情骨架
    function _renderDetailSkeleton(entry) {
        const storeUrl = `https://store.steampowered.com/app/${entry.appid}`;
        const cur = state.currency;
        let sym = cur ? cur.symbol : '';
        // v1.3.7: state.currency 未及时更新时，从愿望单条目的 formattedPrice 提取正确的货币符号
        const it = entry._item;
        if (it?.formattedPrice) {
            const matchedCur = matchCurrency(it.formattedPrice);
            if (matchedCur) sym = matchedCur.symbol;
        }
        if (!sym) sym = '¥';
        // 愿望单中的价格信息
        let wlPriceHtml = '';
        if (it) {
            if (it.isFree) { wlPriceHtml = `<span class="swe-sd-wl-price">${escapeHTML(t('dpFree'))}</span>`; }
            else if (it.finalPrice > 0) {
                wlPriceHtml = `<span class="swe-sd-wl-price">${sym}${escapeHTML(String(it.finalPrice))}</span>`;
                if (it.discountPct > 0) {
                    wlPriceHtml += `<span class="swe-sd-wl-discount">-${escapeHTML(String(it.discountPct))}%</span>`;
                    if (it.origPrice) wlPriceHtml += `<span class="swe-sd-wl-orig">${sym}${escapeHTML(String(it.origPrice))}</span>`;
                }
            }
        }
        return `<div class="swe-sd-body">
            <div class="swe-sd-name-row">
                <div class="swe-sd-name">${escapeHTML(entry.name)}</div>
                <a class="swe-sd-btn swe-sd-btn-primary" id="swe-sd-store-btn" href="${storeUrl}" target="_blank" rel="noopener">${escapeHTML(t('dpStorePage'))}</a>
                ${(() => { const _sa = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SteamAgent) || window.SteamAgent; return (_sa && typeof _sa.isInstalled === 'function' && _sa.isInstalled()) ? `<button class="swe-sd-btn swe-sd-btn-ai" id="swe-sd-ai-btn">🤖 AI 深度对话</button>` : ''; })()}
            </div>
            ${entry.appid ? `<div class="swe-sd-cart-row" data-sglv-plugin-ui="1">
                <button class="swe-sd-btn swe-sd-btn-cart" id="swe-sd-cart-btn" title="${escapeHTML(t('cartAddTitle'))}">🛒 ${escapeHTML(t('cartAdd'))}</button>
                ${cartScePresent() ? `<button class="swe-sd-btn swe-sd-btn-shelf" id="swe-sd-shelf-btn" title="${escapeHTML(t('cartShelveTitle'))}">📦 ${escapeHTML(t('cartShelve'))}</button>` : ''}
            </div>` : ''}
            <div class="swe-sd-badges">
                <span class="swe-sd-wl-badge">${ICONS.heart} ${escapeHTML(t('gsTypeWishlist'))}</span>
                ${wlPriceHtml}
            </div>
            <div id="swe-sd-detail-section" class="swe-sd-section">
                <div class="swe-sd-section-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoading'))}</span>
                </div>
            </div>
            <div id="swe-sd-prices-section" class="swe-sd-section">
                <div class="swe-sd-section-title">${ICONS.dollar} ${escapeHTML(t('dpRegionPrices'))}</div>
                <div class="swe-sd-section-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoadingPrices'))}</span>
                </div>
            </div>
            <div id="swe-sd-gift-section" class="swe-sd-section">
                <div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div>
                <div class="swe-sd-section-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoading'))}</span>
                </div>
            </div>
            <div id="swe-sd-histlow-section" class="swe-sd-section">
                <div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('dpHistLow'))}</div>
                <div class="swe-sd-section-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoadingHist'))}</span>
                </div>
            </div>
            <div id="swe-sd-update-section" class="swe-sd-section">
                <div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('lastUpdate'))}</div>
                <div class="swe-sd-section-loading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    <span>${escapeHTML(t('dpLoading'))}</span>
                </div>
            </div>
        </div>`;
    }

    // 加载游戏详情区块
    async function _loadDetailSection(entry, A, token, contentEl) {
        const sectionEl = contentEl.querySelector('#swe-sd-detail-section');
        if (!sectionEl) return;
        if (!A || typeof A.loadDetail !== 'function') {
            sectionEl.innerHTML = `<div class="swe-sd-section-error">${escapeHTML(t('dpError'))}</div>`;
            return;
        }
        try {
            const d = await A.loadDetail(entry.appid, { useCache: true });
            if (token !== _sdDetailToken) return;
            if (!d) { sectionEl.innerHTML = `<div class="swe-sd-section-error">${escapeHTML(t('dpNoData'))}</div>`; return; }
            // 渲染详情
            const platforms = [];
            if (d.platforms) {
                if (d.platforms.win) platforms.push('Windows');
                if (d.platforms.mac) platforms.push('macOS');
                if (d.platforms.linux) platforms.push('SteamOS+Linux');
            }
            let metaHtml = '';
            if (d.developers && d.developers.length) metaHtml += `<dt>${escapeHTML(t('dpDeveloper'))}</dt><dd>${escapeHTML(d.developers.join(', '))}</dd>`;
            if (d.publishers && d.publishers.length) metaHtml += `<dt>${escapeHTML(t('dpPublisher'))}</dt><dd>${escapeHTML(d.publishers.join(', '))}</dd>`;
            if (d.releaseDate) metaHtml += `<dt>${escapeHTML(t('dpRelease'))}</dt><dd>${escapeHTML(d.releaseDate)}</dd>`;
            if (platforms.length) metaHtml += `<dt>${escapeHTML(t('dpPlatforms'))}</dt><dd>${escapeHTML(platforms.join(', '))}</dd>`;
            let priceHtml = '';
            if (d.isFree) { priceHtml = `<dt>${escapeHTML(t('dpPrice'))}</dt><dd><span style="color:#4ade80">${escapeHTML(t('dpFree'))}</span></dd>`; }
            else if (d.cnPrice) {
                // v1.3.7: 使用 d.cnPrice.currency 查找正确货币符号，而非硬编码 ¥
                const detailSym = getCurrencyById(d.cnPrice.currency).symbol;
                priceHtml = `<dt>${escapeHTML(t('dpPrice'))}</dt><dd>${escapeHTML(detailSym)}${escapeHTML(String(d.cnPrice.price))}`;
                if (d.cnPrice.discount > 0) priceHtml += ` <span style="color:#4ade80">-${escapeHTML(String(d.cnPrice.discount))}%</span>`;
                priceHtml += `</dd>`;
            }
            let reviewHtml = '';
            if (d.reviews && d.reviews.summary) {
                reviewHtml = `<div class="swe-sd-review">${escapeHTML(d.reviews.summary)}${d.reviews.count ? ` (${escapeHTML(d.reviews.count)})` : ''}</div>`;
            }
            let metaBadgeHtml = '';
            if (d.metacritic && d.metacritic.score) {
                const s = d.metacritic.score;
                const c = s >= 75 ? '#4ade80' : s >= 50 ? '#fbbf24' : '#f87171';
                metaBadgeHtml = `<span class="swe-sd-metacritic" style="background:${c}22;color:${c};border:1px solid ${c}55">Metacritic ${escapeHTML(String(s))}</span>`;
            }
            const genresHtml = (d.genres && d.genres.length)
                ? `<div class="swe-sd-tags">${d.genres.map(g => `<span class="swe-sd-tag">${escapeHTML(g)}</span>`).join('')}</div>` : '';
            const shotsHtml = (d.screenshots && d.screenshots.length)
                ? `<div class="swe-sd-shots">${d.screenshots.slice(0, 6).map(s =>
                    `<div class="swe-sd-shot"><img src="${escapeHTML(s.thumbnail || s.full)}" alt="" loading="lazy" data-swe-onerror="parent"></div>`
                  ).join('')}</div>` : '';
            let heroHtml = '';
            if (d.cover) heroHtml = `<div class="swe-sd-hero"><img src="${escapeHTML(d.cover)}" alt="" data-swe-onerror="parent"></div>`;
            sectionEl.innerHTML = `${heroHtml}
                ${metaBadgeHtml}
                ${reviewHtml}
                ${d.shortDesc ? `<div class="swe-sd-desc">${escapeHTML(d.shortDesc)}</div>` : ''}
                ${metaHtml || priceHtml ? `<dl class="swe-sd-meta">${metaHtml}${priceHtml}</dl>` : ''}
                ${genresHtml}
                ${shotsHtml}`;
        } catch (e) {
            if (token !== _sdDetailToken) return;
            sectionEl.innerHTML = `<div class="swe-sd-section-error">${escapeHTML(e.message || String(e))}</div>`;
        }
    }

    // ============================================================
    //  详情弹窗「多地区比价」—— 与侧栏「区域比价」同源
    //  区域集、币种校验、折算口径全部复用侧栏那套，不再各算各的。
    // ============================================================

    /** 本币对应的区（按币种反查） */
    function rcRegionOfCurrency(curId) {
        if (!curId) return '';
        const c = RC_COUNTRIES.find(x => x.cur === curId || (x.curAlt || []).indexOf(curId) >= 0);
        return c ? c.code : '';
    }
    /** 详情弹窗用的区域集：默认集 + 用户所在区 */
    function rcCompareRegions() {
        const list = RC_COMPARE_REGIONS.slice();
        const homeCc = rcRegionOfCurrency(state.currency && state.currency.id);
        if (homeCc && list.indexOf(homeCc) < 0) list.push(homeCc);
        return list;
    }
    /** 把区域元数据注册进库，让库自己也能做币种校验（库里只内置 9 个区） */
    function rcSyncRegionMeta(A, regions) {
        if (!A || typeof A.setRegionMeta !== 'function') return;
        (regions || []).forEach(code => {
            const c = rcCountry(code);
            if (!c) return;
            try { A.setRegionMeta(code, { name: rcLabel(c), flag: c.flag || '', currency: c.cur }); } catch (e) { /* ignore */ }
        });
    }
    /** 返回的报价是否覆盖了本次请求的全部区（库的缓存可能来自旧区域集） */
    function rcCoversRegions(data, regions) {
        if (!data || !Array.isArray(data.prices)) return false;
        const priced = new Set(data.prices.map(p => p.region));
        const failed = new Set((data.failed || []).map(f => f.region));
        return (regions || []).every(cc => priced.has(cc) || failed.has(cc));
    }
    /**
     * 取一个游戏的各区报价，折成本币。
     * 库的缓存键只按 appid、不含区域集 —— 升级后可能命中旧区域集的缓存，
     * 这里检查覆盖情况，不对就 force 重取一次（自愈，不会一直显示旧区域）。
     */
    async function rcPopupPrices(A, appid) {
        if (!A || typeof A.loadPrices !== 'function') return null;
        const regions = rcCompareRegions();
        rcSyncRegionMeta(A, regions);
        let data = await A.loadPrices(appid, { useCache: true, regions });
        if (!rcCoversRegions(data, regions)) {
            data = await A.loadPrices(appid, { useCache: true, force: true, regions });
        }
        if (!data || !Array.isArray(data.prices)) return null;
        const homeCur = rcHomeCurrency();
        const rows = [];
        const failed = [];
        (data.prices || []).forEach(p => {
            const c = rcCountry(p.region);
            if (!c) return;
            // 二次校验：库里只对已注册地区校验，这里按自己的表再核一遍
            const accepted = rcAcceptedCurrencies(p.region);
            if (p.currency && accepted.indexOf(p.currency) < 0) { failed.push({ region: p.region, error: 'currency' }); return; }
            rows.push({
                region: p.region,
                name: rcLabel(c),
                flag: c.flag || '',
                price: p.price,
                currency: p.currency || c.cur,
                discount: p.discount || 0,
                free: !!p.free,
                home: p.free ? 0 : convertCurrency(p.price, p.currency || c.cur, homeCur, state.fxRates),
            });
        });
        (data.failed || []).forEach(f => failed.push({ region: f.region, error: f.error || '' }));
        return { rows, failed, userRegion: data.userRegion || '', homeCur };
    }

    // 加载多地区价格区块
    async function _loadPricesSection(entry, A, token, contentEl) {
        const sectionEl = contentEl.querySelector('#swe-sd-prices-section');
        if (!sectionEl) return;
        if (!A || typeof A.loadPrices !== 'function') {
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.dollar} ${escapeHTML(t('dpRegionPrices'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpNoPrice'))}</div>`;
            return;
        }
        try {
            rcEnsureSetup();
            await loadExchangeRates();
            const priceData = await rcPopupPrices(A, entry.appid);
            if (token !== _sdDetailToken) return;
            if (!priceData || !priceData.rows.length) {
                sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.dollar} ${escapeHTML(t('dpRegionPrices'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpNoPrice'))}</div>`;
                return;
            }
            const homeCur = priceData.homeCur;
            // 最低价按本币等值比（换算是线性正比例，用哪个币种排出来的最低区都一样）
            let minHome = Infinity;
            priceData.rows.forEach(p => { if (p.home != null && p.home < minHome) minHome = p.home; });
            const rows = priceData.rows.map(p => {
                const isLowest = p.home != null && p.home === minHome && minHome !== Infinity;
                const userTag = (priceData.userRegion === p.region) ? `<span class="swe-sd-price-user-region">${escapeHTML(t('dpUserRegion'))}</span>` : '';
                const disc = p.discount > 0 ? ` <span class="swe-sd-price-discount">-${escapeHTML(String(p.discount))}%</span>` : '';
                const priceText = p.free ? escapeHTML(t('dpFree')) : `${escapeHTML(String(p.price))} ${escapeHTML(p.currency)}`;
                return `<tr class="${isLowest ? 'swe-sd-price-row-lowest' : ''}">
                    <td>${p.flag} ${escapeHTML(p.name)}${userTag}</td>
                    <td>${priceText}${disc}</td>
                    <td>${p.home != null ? escapeHTML(rcFmt(p.home, homeCur)) : '-'}</td>
                </tr>`;
            }).join('');
            let failedHtml = '';
            if (priceData.failed && priceData.failed.length) {
                const names = priceData.failed.map(f => { const c = rcCountry(f.region); return c ? rcLabel(c) : f.region; });
                failedHtml = `<div class="swe-sd-price-failed">${escapeHTML(t('dpPriceFailed'))}: ${escapeHTML(names.join(', '))}</div>`;
            }
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.dollar} ${escapeHTML(t('dpRegionPrices'))}</div>
                <table class="swe-sd-price-table">
                    <thead><tr><th>${escapeHTML(t('dpRegionCol'))}</th><th>${escapeHTML(t('dpPrice'))}</th><th>${escapeHTML(t('dpHomeCol', { cur: homeCur }))}</th></tr></thead>
                    <tbody>${rows}
                        <tr class="swe-ualow-row" title="${escapeHTML(t('uaLowestNote'))}"><td colspan="3">${escapeHTML(t('phLoading'))}</td></tr>
                    </tbody>
                </table>
                ${failedHtml}
                <div class="swe-sd-price-failed">${escapeHTML(t('dpUsdNote'))}</div>`;
            // v1.4.6 乌区官方史低行（steamdb.keylol.com 代理，异步填充；失败或无数据时移除占位行）
            (async () => {
                const uaRowEl = sectionEl.querySelector('.swe-ualow-row');
                if (!uaRowEl) return;
                try {
                    const ua = await getUaOfficialLow(entry.appid);
                    if (token !== _sdDetailToken || !uaRowEl.isConnected) return;
                    if (!ua) { uaRowEl.remove(); return; }
                    await loadExchangeRates();
                    const homeVal = convertCurrency(ua.lowest.price, 'UAH', homeCur, state.fxRates);
                    const priceText = `${ua.lowest.price} ₴${ua.lowest.cut ? ` (-${ua.lowest.cut}%)` : ''}`;
                    const dateText = ua.lowest.recorded > 0 ? fmtDate(ua.lowest.recorded * 1000) : '';
                    uaRowEl.innerHTML = `<td>${escapeHTML(t('uaLowestRow'))}${dateText ? ` <span style="color:#94a3b8;font-size:10px">${escapeHTML(dateText)}</span>` : ''}</td>
                        <td>${escapeHTML(priceText)}</td>
                        <td>${homeVal != null ? escapeHTML(rcFmt(homeVal, homeCur)) : '-'}</td>`;
                } catch (e) {
                    if (uaRowEl.isConnected) uaRowEl.remove();
                }
            })();
        } catch (e) {
            if (token !== _sdDetailToken) return;
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.dollar} ${escapeHTML(t('dpRegionPrices'))}</div><div class="swe-sd-section-error">${escapeHTML(e.message || String(e))}</div>`;
        }
    }

    // v1.3.9 跨区送礼计算 — 加载送礼计算区块（参考 steam-gift-checker 15% 差价规则）
    // 核心逻辑：获取赠送方和收礼方地区价格，按 CNY 等值换算价差百分比，
    //          |差价| <= 15% 可正常赠送（付赠送方价格），超出则需支付较高价。
    //          使用 CNY 等值计算等价于 steam-gift-checker 的汇率换算法。
    async function _loadGiftSection(entry, A, token, contentEl) {
        const sectionEl = contentEl.querySelector('#swe-sd-gift-section');
        if (!sectionEl) return;
        if (!A || typeof A.loadPrices !== 'function') {
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpGiftNoPrice'))}</div>`;
            return;
        }
        try {
            // 复用多地区比价区块的同一份数据（同一区域集、同一折算口径，不产生额外 API 请求）
            const priceData = await rcPopupPrices(A, entry.appid);
            if (token !== _sdDetailToken) return;
            if (!priceData || !priceData.rows.length) {
                sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpGiftNoPrice'))}</div>`;
                return;
            }
            const homeCur = priceData.homeCur;
            // 过滤出有有效本币等值且非免费的地区
            const valid = priceData.rows.filter(p => p.home != null && p.home > 0 && !p.free);
            if (!valid.length) {
                sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpGiftNoPrice'))}</div>`;
                return;
            }
            // 构建地区选项列表
            const userRegion = priceData.userRegion || '';
            const opts = valid.map(p => ({
                region: p.region,
                name: p.name,
                flag: p.flag,
                price: p.price, currency: p.currency || '', home: p.home,
                discount: p.discount || 0, isUser: p.region === userRegion
            }));
            // 默认赠送方=本地区，收礼方=第二个不同地区
            const defSender = (userRegion && opts.find(o => o.region === userRegion)) ? userRegion : opts[0].region;
            const defRecipient = (opts.find(o => o.region !== defSender) || opts[0]).region;
            // 构建下拉选项 HTML
            const optHtml = opts.map(o =>
                `<option value="${escapeHTML(o.region)}">${escapeHTML(o.flag)} ${escapeHTML(o.name)}${o.isUser ? ' (' + escapeHTML(t('dpUserRegion')) + ')' : ''} \u2014 ${escapeHTML(rcFmt(o.home, homeCur))}</option>`
            ).join('');
            // 计算最佳跨区送礼推荐
            const best = _calcBestGift(opts, userRegion);
            let bestHtml;
            if (best) {
                bestHtml = `<div class="swe-sd-gift-best">
                    <div class="swe-sd-gift-best-title">${escapeHTML(t('dpGiftBestTitle'))}</div>
                    <div class="swe-sd-gift-best-body">
                        ${escapeHTML(t('dpGiftBestFrom'))} <strong>${escapeHTML(best.senderName)}</strong> (${escapeHTML(best.senderRegion.toUpperCase())})
                        ${escapeHTML(t('dpGiftBestTo'))} <strong>${escapeHTML(best.recipientName)}</strong> (${escapeHTML(best.recipientRegion.toUpperCase())})
                        <span class="swe-sd-gift-best-save">${escapeHTML(t('dpGiftBestSaving'))} ${escapeHTML(best.saving.toFixed(1))}%</span>
                    </div>
                    <div class="swe-sd-gift-best-cost">${escapeHTML(t('dpGiftRequired'))}: ${escapeHTML(rcFmt(best.cost, homeCur))} (${escapeHTML(t('dpGiftVsLocal'))}: -${escapeHTML(best.saving.toFixed(1))}%)</div>
                </div>`;
            } else {
                bestHtml = `<div class="swe-sd-gift-best">
                    <div class="swe-sd-gift-best-title">${escapeHTML(t('dpGiftBestTitle'))}</div>
                    <div class="swe-sd-gift-best-none">${escapeHTML(t('dpGiftBestNone'))}</div>
                </div>`;
            }
            // 渲染送礼计算 UI
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div>
                <div class="swe-sd-gift-calc">
                    <div class="swe-sd-gift-selects">
                        <label class="swe-sd-gift-label">${escapeHTML(t('dpGiftSender'))}
                            <select id="swe-gift-sender" class="swe-sd-gift-select">${optHtml}</select>
                        </label>
                        <span class="swe-sd-gift-arrow">\u2192</span>
                        <label class="swe-sd-gift-label">${escapeHTML(t('dpGiftRecipient'))}
                            <select id="swe-gift-recipient" class="swe-sd-gift-select">${optHtml}</select>
                        </label>
                    </div>
                    <div id="swe-gift-result" class="swe-sd-gift-result"></div>
                </div>
                ${bestHtml}`;
            // 设置默认选中
            const senderSel = sectionEl.querySelector('#swe-gift-sender');
            const recipientSel = sectionEl.querySelector('#swe-gift-recipient');
            if (senderSel) senderSel.value = defSender;
            if (recipientSel) recipientSel.value = defRecipient;
            // 计算并渲染结果（下拉变化时自动重算）
            const calc = () => {
                _renderGiftResult(senderSel ? senderSel.value : '', recipientSel ? recipientSel.value : '', opts, sectionEl, homeCur);
            };
            if (senderSel) senderSel.addEventListener('change', calc);
            if (recipientSel) recipientSel.addEventListener('change', calc);
            // 首次计算
            calc();
        } catch (e) {
            if (token !== _sdDetailToken) return;
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.gift} ${escapeHTML(t('dpGiftCalc'))}</div><div class="swe-sd-section-error">${escapeHTML(e.message || String(e))}</div>`;
        }
    }

    // 渲染单对地区的送礼计算结果
    function _renderGiftResult(senderRegion, recipientRegion, opts, sectionEl, homeCur) {
        const resultEl = sectionEl.querySelector('#swe-gift-result');
        if (!resultEl) return;
        const sender = opts.find(o => o.region === senderRegion);
        const recipient = opts.find(o => o.region === recipientRegion);
        if (!sender || !recipient) {
            resultEl.innerHTML = `<div class="swe-sd-gift-status err">${escapeHTML(t('dpGiftSelectBoth'))}</div>`;
            return;
        }
        // 同一地区 — 直接赠送
        if (senderRegion === recipientRegion) {
            resultEl.innerHTML = `<div class="swe-sd-gift-status info">${escapeHTML(t('dpGiftSameRegion'))}</div>
                <div class="swe-sd-gift-detail">
                    <div class="swe-sd-gift-detail-row"><span>${escapeHTML(t('dpGiftSenderPrice'))}</span><strong>${escapeHTML(rcFmt(sender.home, homeCur))}</strong></div>
                </div>`;
            return;
        }
        // 免费游戏 — 无法赠送
        if (sender.home === 0 || recipient.home === 0) {
            resultEl.innerHTML = `<div class="swe-sd-gift-status err">${escapeHTML(t('dpGiftFreeGame'))}</div>`;
            return;
        }
        // 计算价格差异（用本币等值，等价于 steam-gift-checker 的汇率换算法）
        // diffPercent > 0: 收礼方更贵（赠送方有价格优势）；< 0: 收礼方更便宜
        const diffPercent = (recipient.home - sender.home) / sender.home * 100;
        const absDiff = Math.abs(diffPercent);
        const isAcceptable = absDiff <= 15;
        // 赠礼所需费用：|差价| <= 15% 取赠送方价格，超出取两地区较高价
        const required = isAcceptable ? sender.home : Math.max(sender.home, recipient.home);
        // 状态文本与样式
        const statusClass = isAcceptable ? 'ok' : 'warn';
        const statusText = isAcceptable ? t('dpGiftWithin15') : t('dpGiftExceed15');
        // 差异符号：> 0 表示赠送方更便宜（省钱），显示为负号
        const diffSymbol = diffPercent > 0 ? '-' : '+';
        // 推荐购买方（更便宜的一方）
        let recText;
        if (Math.abs(diffPercent) < 0.01) {
            recText = t('dpGiftSamePrice');
        } else if (sender.home < recipient.home) {
            recText = t('dpGiftRecommended') + ': ' + sender.name + ' (' + sender.region.toUpperCase() + ')';
        } else {
            recText = t('dpGiftRecommended') + ': ' + recipient.name + ' (' + recipient.region.toUpperCase() + ')';
        }
        resultEl.innerHTML = `<div class="swe-sd-gift-status ${statusClass}">${escapeHTML(statusText)}</div>
            <div class="swe-sd-gift-detail">
                <div class="swe-sd-gift-detail-row"><span>${escapeHTML(t('dpGiftDiff'))}</span><span class="swe-sd-gift-diff ${isAcceptable ? 'ok' : 'warn'}">${diffSymbol}${escapeHTML(absDiff.toFixed(2))}%</span></div>
                <div class="swe-sd-gift-detail-row"><span>${escapeHTML(t('dpGiftRequired'))}</span><strong>${escapeHTML(rcFmt(required, homeCur))}</strong></div>
                <div class="swe-sd-gift-detail-row"><span>${escapeHTML(t('dpGiftSenderPrice'))}</span><span>${escapeHTML(rcFmt(sender.home, homeCur))} (${escapeHTML(sender.currency)})</span></div>
                <div class="swe-sd-gift-detail-row"><span>${escapeHTML(t('dpGiftRecipientPrice'))}</span><span>${escapeHTML(rcFmt(recipient.home, homeCur))} (${escapeHTML(recipient.currency)})</span></div>
                <div class="swe-sd-gift-rec">${escapeHTML(recText)}</div>
            </div>`;
    }

    // 计算最佳跨区送礼推荐（以本地区为收礼方，遍历所有地区找最省钱的赠送方）
    function _calcBestGift(opts, userRegion) {
        if (!opts.length) return null;
        const recipient = opts.find(o => o.region === userRegion) || opts[0];
        if (!recipient || recipient.home === 0) return null;
        // 遍历所有其他地区作为赠送方，计算送礼成本和节省比例
        const candidates = opts
            .filter(o => o.region !== recipient.region && o.home > 0)
            .map(sender => {
                const diffPercent = (recipient.home - sender.home) / sender.home * 100;
                const absDiff = Math.abs(diffPercent);
                const isAcceptable = absDiff <= 15;
                const cost = isAcceptable ? sender.home : Math.max(sender.home, recipient.home);
                const saving = (recipient.home - cost) / recipient.home * 100;
                return { sender, recipient, diffPercent, absDiff, isAcceptable, cost, saving };
            })
            .sort((a, b) => b.saving - a.saving);
        if (!candidates.length) return null;
        const best = candidates[0];
        if (best.saving <= 0.01) return null;  // 没有实际节省则不推荐
        return {
            senderName: best.sender.name,
            senderRegion: best.sender.region,
            recipientName: best.recipient.name,
            recipientRegion: best.recipient.region,
            cost: best.cost,
            saving: best.saving,
            diff: best.absDiff,
            isAcceptable: best.isAcceptable
        };
    }

    // 加载史低分析区块
    async function _loadHistLowSection(entry, token, contentEl) {
        const sectionEl = contentEl.querySelector('#swe-sd-histlow-section');
        if (!sectionEl) return;
        try {
            const histData = await getFullPriceHistory(String(entry.appid));
            if (token !== _sdDetailToken) return;
            if (!histData || !histData.lowest) {
                sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('dpHistLow'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpHistLowNoData'))}</div>`;
                return;
            }
            // v1.3.7: 确保汇率已加载，用于史低价折合本币换算
            await loadExchangeRates();
            const low = histData.lowest;
            // v1.4.23: 与「多地区比价」同口径 —— 折合本币，不再折合人民币
            rcEnsureSetup();
            const homeCur = rcHomeCurrency();
            // 史低价同时展示原币种价格和折合本币（汇率换算）
            // low.origPrice/origCur 为原始币种，low.price/currency 为用户货币换算后的值
            const origSym = low.origCur ? getCurrencyById(low.origCur).symbol : '';
            const origPriceStr = (low.origPrice != null && low.origCur)
                ? `${escapeHTML(origSym)}${escapeHTML(String(low.origPrice))} ${escapeHTML(low.origCur)}`
                : '-';
            // 折合本币：优先用原始币种换算，origCur→本币
            let homeStr = '-';
            if (low.origPrice != null && low.origCur) {
                if (low.origCur === homeCur) {
                    homeStr = escapeHTML(rcFmt(Number(low.origPrice), homeCur));
                } else {
                    const homeVal = convertCurrency(Number(low.origPrice), low.origCur, homeCur, state.fxRates);
                    if (homeVal != null) homeStr = escapeHTML(rcFmt(homeVal, homeCur));
                }
            }
            // 判定状态
            const wlItem = entry._item;
            let statusBadge = '';
            if (wlItem && !wlItem.isFree && wlItem.finalPrice > 0) {
                const ratio = low.price > 0 ? wlItem.finalPrice / low.price : 999;
                let badgeClass, badgeText, badgeIcon;
                if (ratio <= 1.0) { badgeClass = 'at-low'; badgeText = t('dpAtLow'); badgeIcon = ICONS.target; }
                else if (ratio <= 1.1) { badgeClass = 'near-low'; badgeText = t('dpNearLow'); badgeIcon = ICONS.zap; }
                else { badgeClass = 'above-low'; badgeText = t('dpAboveLow'); badgeIcon = ICONS.percent; }
                const distPct = ((ratio - 1) * 100).toFixed(0);
                const distText = ratio <= 1.0 ? '' : ' ' + t('dpDistFromLow', { pct: distPct });
                statusBadge = `<span class="swe-sd-histlow-badge ${badgeClass}">${badgeIcon} ${escapeHTML(badgeText)}${escapeHTML(distText)}</span>`;
            }
            const maxCut = histData.discounts && histData.discounts.length ? histData.discounts[0].cut : (low.cut || 0);
            const rows = [
                { label: t('dpHistLowPrice'), val: origPriceStr },
                { label: t('dpHomeCol', { cur: homeCur }), val: homeStr },
                { label: t('dpHistLowDate'), val: escapeHTML(low.date || '-') },
                { label: t('dpHistLowStore'), val: escapeHTML(low.store || '-') },
                { label: t('dpHistLowMaxCut'), val: `-${escapeHTML(String(maxCut))}%` },
                { label: t('dpHistLowSource'), val: escapeHTML(histData.source || '-') },
            ];
            const rowsHtml = rows.map(r => `<div class="swe-sd-histlow-row"><span class="swe-sd-histlow-label">${escapeHTML(r.label)}</span><span class="swe-sd-histlow-val">${r.val}</span></div>`).join('');
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('dpHistLow'))}</div>
                <div class="swe-sd-histlow-card">
                    ${statusBadge}
                    ${rowsHtml}
                </div>`;
        } catch (e) {
            if (token !== _sdDetailToken) return;
            sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('dpHistLow'))}</div><div class="swe-sd-section-error">${escapeHTML(t('dpHistLowNoData'))}</div>`;
        }
    }

    // v1.3.3：加载最后更新时间区块（从 SteamDB 获取，静默失败）
    async function _loadUpdateSection(entry, token, contentEl) {
        const sectionEl = contentEl.querySelector('#swe-sd-update-section');
        if (!sectionEl) return;
        try {
            const display = await getUpdateDisplay(entry.appid);
            if (token !== _sdDetailToken) return;
            if (display) {
                sectionEl.innerHTML = `<div class="swe-sd-section-title">${ICONS.history} ${escapeHTML(t('lastUpdate'))}</div>
                    <div class="swe-sd-histlow-card">
                        <div class="swe-sd-histlow-row"><span class="swe-sd-histlow-label">${escapeHTML(t('lastUpdate'))}</span><span class="swe-sd-histlow-val">${escapeHTML(display)}</span></div>
                    </div>`;
            } else {
                // 静默失败：隐藏整个区块
                sectionEl.innerHTML = '';
                sectionEl.style.display = 'none';
            }
        } catch (e) {
            if (token !== _sdDetailToken) return;
            sectionEl.innerHTML = '';
            sectionEl.style.display = 'none';
        }
    }

    // 输入防抖
    function _gsDebouncedRender(q) {
        clearTimeout(_gsDebounceTimer);
        _gsDebounceTimer = setTimeout(() => renderSearchResults(q), 150);
    }

    // 绑定全局搜索框全部事件
    function bindGlobalSearchEvents() {
        _gsInputEl = document.getElementById('swe-global-search-input');
        _gsPopEl = document.getElementById('swe-gs-pop');
        _gsSearchWrap = document.getElementById('swe-global-search');
        _gsClearBtn = document.getElementById('swe-gs-clear');
        if (!_gsInputEl || !_gsPopEl) return;
        // 输入事件
        const onInput = () => {
            const v = _gsInputEl.value;
            if (v) _gsSearchWrap.classList.add('has-text');
            else _gsSearchWrap.classList.remove('has-text');
            if (!v.trim()) { _gsShowPop(false); _gsLastResults = []; _gsFocusIdx = -1; return; }
            _gsDebouncedRender(v);
        };
        _gsInputEl.addEventListener('input', onInput);
        // 焦点聚焦 → 如有内容则打开下拉
        const onFocus = () => {
            if (_gsInputEl.value.trim() && _gsLastResults.length) _gsShowPop(true);
        };
        _gsInputEl.addEventListener('focus', onFocus);
        // 键盘事件
        const onKeydown = (e) => {
            const key = e.key;
            if (key === 'ArrowDown') {
                e.preventDefault();
                if (!_gsLastResults.length) return;
                _gsShowPop(true);
                _gsFocusIdx = (_gsFocusIdx + 1) % _gsLastResults.length;
                _gsUpdateFocusClass();
            } else if (key === 'ArrowUp') {
                e.preventDefault();
                if (!_gsLastResults.length) return;
                _gsShowPop(true);
                _gsFocusIdx = _gsFocusIdx <= 0 ? _gsLastResults.length - 1 : _gsFocusIdx - 1;
                _gsUpdateFocusClass();
            } else if (key === 'Enter') {
                e.preventDefault();
                if (_gsFocusIdx >= 0 && _gsLastResults[_gsFocusIdx]) {
                    _gsJumpToGame(_gsLastResults[_gsFocusIdx]);
                } else if (_gsLastResults.length > 0) {
                    _gsJumpToGame(_gsLastResults[0]);
                }
            } else if (key === 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();  // 阻止面板 ESC 关闭处理器抢断
                if (_gsPopEl.classList.contains('show')) {
                    closeSearchPop();
                } else {
                    _gsInputEl.value = '';
                    _gsInputEl.dispatchEvent(new Event('input'));
                    _gsInputEl.blur();
                }
            }
        };
        _gsInputEl.addEventListener('keydown', onKeydown);
        // 清除按钮
        if (_gsClearBtn) {
            _gsClearBtn.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                _gsInputEl.value = '';
                _gsInputEl.dispatchEvent(new Event('input'));
                _gsInputEl.focus();
            });
        }
        // 点击外部关闭下拉
        const onDocClick = (e) => {
            if (!_gsSearchWrap) return;
            if (_gsSearchWrap.contains(e.target)) return;
            closeSearchPop();
        };
        document.addEventListener('mousedown', onDocClick, true);
        // 切换 tab 时关闭下拉
        document.querySelectorAll('.swe-tab').forEach(tab => {
            tab.addEventListener('click', () => closeSearchPop());
        });
    }

    // ============================================================
    //  v1.4.0 动态标签页 — Steam 特卖活动 + 当前特惠/每日优惠
    //  数据源：
    //    1. steamdb.info/sales/history/ — 即将到来的特卖活动（6h 缓存）
    //    2. store.steampowered.com/api/featuredcategories — 当前特惠/每日优惠/促销活动（30min 缓存）
    // ============================================================

    // 内置即将到来活动数据（SteamDB 抓取失败时的 fallback）
    const _FALLBACK_EVENTS = [
        { name: 'Cyberpunk Fest', nameZh: '赛博朋克节', start: '2026-08-03', end: '2026-08-10', status: 'live', major: false, url: 'https://store.steampowered.com/sale/cyberpunk-fest' },
        { name: 'Pins & Pegs Fest', nameZh: '弹珠台与钉子节', start: '2026-08-17', end: '2026-08-20', status: 'upcoming', major: false },
        { name: 'PvE Survival Crafting Fest', nameZh: 'PvE生存建造节', start: '2026-08-31', end: '2026-09-07', status: 'upcoming', major: false },
        { name: 'Programming Fest', nameZh: '编程节', start: '2026-09-10', end: '2026-09-14', status: 'upcoming', major: false },
        { name: 'Party-Based RPG Fest', nameZh: '组队RPG节', start: '2026-09-14', end: '2026-09-21', status: 'upcoming', major: false },
        { name: 'Autumn Sale 2026', nameZh: '2026秋季特卖', start: '2026-10-01', end: '2026-10-08', status: 'upcoming', major: true, url: 'https://store.steampowered.com/sale/autumn_sale_2026' },
        { name: 'Cooking Fest', nameZh: '烹饪节', start: '2026-10-12', end: '2026-10-19', status: 'upcoming', major: false },
        { name: 'Next Fest: October 2026', nameZh: '新品节：2026年10月', start: '2026-10-19', end: '2026-10-26', status: 'upcoming', major: false },
        { name: 'Steam Scream V Fest', nameZh: 'Steam尖叫节V', start: '2026-10-26', end: '2026-11-02', status: 'upcoming', major: false },
        { name: 'Auto-Battler RPG Fest', nameZh: '自走棋RPG节', start: '2026-11-16', end: '2026-11-23', status: 'upcoming', major: false },
        { name: 'Winter Sale 2026', nameZh: '2026冬季特卖', start: '2026-12-17', end: '2027-01-04', status: 'upcoming', major: true, url: 'https://store.steampowered.com/sale/winter_sale_2026' },
        { name: 'Desktop Companion Fest', nameZh: '桌面伴侣节', start: '2027-01-14', end: '2027-01-18', status: 'upcoming', major: false },
        { name: 'Shop Keeper Fest', nameZh: '商店经营者节', start: '2027-01-25', end: '2027-02-01', status: 'upcoming', major: false },
        { name: 'Sheep Fest', nameZh: '绵羊节', start: '2027-02-04', end: '2027-02-08', status: 'upcoming', major: false },
        { name: 'Couch Co-Op Fest', nameZh: '沙发合作节', start: '2027-02-08', end: '2027-02-15', status: 'upcoming', major: false },
        { name: 'Next Fest: February 2027', nameZh: '新品节：2027年2月', start: '2027-02-22', end: '2027-03-01', status: 'upcoming', major: false },
        { name: 'Rhythm Fest', nameZh: '节奏节', start: '2027-03-08', end: '2027-03-15', status: 'upcoming', major: false },
        { name: 'Spring Sale 2027', nameZh: '2027春季特卖', start: '2027-03-18', end: '2027-03-25', status: 'upcoming', major: true },
        { name: 'Dinos vs. Robots Fest', nameZh: '恐龙vs机器人节', start: '2027-03-29', end: '2027-04-05', status: 'upcoming', major: false },
        { name: 'Racing Fest', nameZh: '赛车节', start: '2027-04-12', end: '2027-04-19', status: 'upcoming', major: false },
        { name: 'Witch Fest', nameZh: '女巫节', start: '2027-04-22', end: '2027-04-26', status: 'upcoming', major: false },
        { name: 'Fighting Fest', nameZh: '格斗节', start: '2027-04-26', end: '2027-05-03', status: 'upcoming', major: false },
        { name: 'Real-Time Strategy Fest', nameZh: '即时战略节', start: '2027-05-10', end: '2027-05-17', status: 'upcoming', major: false },
        { name: 'Mountaineering Fest', nameZh: '登山节', start: '2027-05-31', end: '2027-06-03', status: 'upcoming', major: false },
        { name: 'Next Fest: June 2027', nameZh: '新品节：2027年6月', start: '2027-06-14', end: '2027-06-21', status: 'upcoming', major: false },
        { name: 'Summer Sale 2027', nameZh: '2027夏季特卖', start: '2027-06-24', end: '2027-07-08', status: 'upcoming', major: true },
    ];

    // 活动类型中文名映射
    const _EVENT_TYPE_ZH = {
        'Sale': '特卖', 'Fest': '节', 'Next Fest': '新品节',
    };

    // 动态数据状态
    let _dynData = null;       // { events:[], deals:{}, fetchedAt:0, eventsFetchedAt:0 }
    let _dynLoading = false;

    // 日历日 YYYYMMDD。活动日期是「日」粒度，用本地今天比较，结束日当天仍算有效
    function _ymdNumber(dateStr) {
        const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return null;
        return (parseInt(m[1], 10) * 10000) + (parseInt(m[2], 10) * 100) + parseInt(m[3], 10);
    }
    function _todayYmd(now) {
        const d = now || new Date();
        return (d.getFullYear() * 10000) + ((d.getMonth() + 1) * 100) + d.getDate();
    }

    // 按开始/结束日期丢掉已结束活动，并把仍在进行的标成 live、未开始的标成 upcoming。
    // 不信任缓存或 fallback 里写死的 status（例如已于 8 月结束却仍标 live）。
    function _selectCurrentEvents(events, now) {
        const today = _todayYmd(now || new Date());
        const nowMs = (now || new Date()).getTime();
        const out = [];
        for (const ev of events || []) {
            if (!ev || !ev.name) continue;
            const start = _ymdNumber(ev.start);
            const end = _ymdNumber(ev.end);
            if (end != null && end < today) continue;
            if (end == null && start != null && start < today) {
                const parts = String(ev.start).match(/^(\d{4})-(\d{2})-(\d{2})/);
                const startMs = parts ? Date.UTC(+parts[1], +parts[2] - 1, +parts[3]) : 0;
                // 没有结束日时，开始日超过 30 天视为过期，避免历史 LIVE 标记一直挂着
                if (startMs && nowMs - startMs > 30 * 86400000) continue;
            }
            if (start == null && end == null) continue;
            let status = 'upcoming';
            if (start == null || start <= today) status = 'live';
            out.push(Object.assign({}, ev, { status }));
        }
        return out;
    }

    function _isTsExpired(ts, nowMs) {
        const exp = Number(ts);
        if (!exp || isNaN(exp)) return false;
        const ms = exp < 1e12 ? exp * 1000 : exp;
        return ms <= (nowMs || Date.now());
    }

    function _filterActiveDeals(deals, nowMs) {
        const src = deals || {};
        const alive = (ts) => !_isTsExpired(ts, nowMs);
        return {
            specials: (src.specials || []).filter(it => it && alive(it.expiration)),
            dailyDeals: (src.dailyDeals || []).filter(it => it && alive(it.expiration)),
            spotlights: (src.spotlights || []).filter(it => it && alive(it.discountExpiration)),
        };
    }

    function renderDynamics() {
        if (_dynData && _dynData.events) {
            return _renderDynamicsContent(_dynData);
        }
        return `<div class="swe-dyn-content"><div class="swe-dyn-loading">
            <div class="swe-spinner"></div>
            <div class="swe-dyn-loading-text">${locale === 'en' ? 'Loading Steam dynamics\u2026' : '正在获取 Steam 动态\u2026'}</div>
        </div></div>`;
    }

    // 异步加载动态数据
    async function _loadDynamicsData() {
        if (_dynLoading) return;
        _dynLoading = true;

        const body = document.getElementById('swe-body');
        if (!body) { _dynLoading = false; return; }

        try {
            // 并行获取：活动日程 + 当前特惠
            const [events, deals] = await Promise.allSettled([
                _fetchUpcomingEvents(),
                _fetchSteamDeals(),
            ]);

            _dynData = {
                events: _selectCurrentEvents(events.status === 'fulfilled' ? events.value : _FALLBACK_EVENTS),
                deals: _filterActiveDeals(deals.status === 'fulfilled' ? deals.value : { specials: [], dailyDeals: [], spotlights: [] }),
                fetchedAt: Date.now(),
                aiConfigured: !!aiStorage.getApiKey(),
            };

            // 重新渲染内容（确认仍在动态标签页）
            if (activeTab === 'dynamics' && body) {
                body.innerHTML = _renderDynamicsContent(_dynData);
            }

            // v1.4.0: AI 翻译活动名称（异步，不阻塞首次渲染）
            // AI 已配置时翻译为中文；未配置时保持英文原名
            if (activeTab === 'dynamics' && _dynData.events.length > 0) {
                const translations = await _translateEventNames(_dynData.events);
                if (translations) {
                    // 将翻译结果写入事件的 nameZh 字段
                    for (const ev of _dynData.events) {
                        const zh = translations[ev.name];
                        if (zh) ev.nameZh = zh;
                    }
                    // 重新渲染（确认仍在动态标签页）
                    if (activeTab === 'dynamics' && body) {
                        body.innerHTML = _renderDynamicsContent(_dynData);
                    }
                }
            }
        } catch (e) {
            console.warn('[SWE] dynamics load failed:', e);
            if (activeTab === 'dynamics' && body) {
                body.innerHTML = `<div class="swe-dyn-content"><div class="swe-dyn-error">
                    <div class="swe-dyn-error-icon">\u26A0\uFE0F</div>
                    <div class="swe-dyn-error-text">${locale === 'en' ? 'Failed to load dynamics' : '动态获取失败'}: ${escapeHTML(e.message || '')}</div>
                    <button class="swe-dyn-error-retry" id="swe-dyn-retry">${locale === 'en' ? 'Retry' : '重试'}</button>
                </div></div>`;
                const retryBtn = document.getElementById('swe-dyn-retry');
                if (retryBtn) {
                    retryBtn.addEventListener('click', () => {
                        _dynData = null;
                        _dynLoading = false;
                        renderActiveTab();
                    });
                }
            }
        } finally {
            _dynLoading = false;
        }
    }

    // 从 SteamDB 抓取即将到来的特卖活动
    async function _fetchUpcomingEvents() {
        const cacheKey = 'swe_dyn_events_cache_v2';
        const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 小时
        try {
            const cached = GM_getValue(cacheKey, null);
            if (cached && cached.fetchedAt && (Date.now() - cached.fetchedAt) < CACHE_TTL) {
                const active = _selectCurrentEvents(cached.events);
                if (active.length) return active;
            }
        } catch (e) { /* ignore */ }

        try {
            const html = await gmFetchText('https://steamdb.info/sales/history/');
            const events = _parseSteamDbEvents(html);
            if (events && events.length > 0) {
                const active = _selectCurrentEvents(events);
                if (active.length) {
                    try { GM_setValue(cacheKey, { events: active, fetchedAt: Date.now() }); } catch (e) { /* ignore */ }
                    return active;
                }
            }
        } catch (e) {
            console.warn('[SWE] SteamDB fetch failed, using fallback:', e.message);
        }
        return _selectCurrentEvents(_FALLBACK_EVENTS);
    }

    // 月份名称映射
    const _MONTH_MAP = {
        january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
        july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
    };

    // 从日期范围文本解析结束日期
    // 输入: "3 — 10 August", "31 August — 7 September", "17 December — 4 January"
    function _parseDateRangeEnd(dateText, startDate) {
        let year = new Date().getFullYear();
        if (startDate) {
            const m = startDate.match(/^(\d{4})/);
            if (m) year = parseInt(m[1]);
        }
        // 模式1: "3 — 10 August"（同月）
        let m = dateText.match(/^(\d{1,2})\s*[—–-]\s*(\d{1,2})\s+(\w+)/i);
        if (m) {
            const endDay = parseInt(m[2]);
            const month = _MONTH_MAP[m[3].toLowerCase()];
            if (month !== undefined) {
                return `${year}-${String(month + 1).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
            }
        }
        // 模式2: "31 August — 7 September"（跨月/跨年）
        m = dateText.match(/^(\d{1,2})\s+(\w+)\s*[—–-]\s*(\d{1,2})\s+(\w+)/i);
        if (m) {
            const endDay = parseInt(m[3]);
            const endMonth = _MONTH_MAP[m[4].toLowerCase()];
            const startMonth = _MONTH_MAP[m[2].toLowerCase()];
            if (endMonth !== undefined) {
                let endYear = year;
                if (startMonth !== undefined && endMonth < startMonth) endYear = year + 1;
                return `${endYear}-${String(endMonth + 1).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
            }
        }
        return '';
    }

    // 从日期范围文本解析开始日期（用于 LIVE 事件没有 relative-time 的情况）
    function _parseDateRangeStart(dateText) {
        const year = new Date().getFullYear();
        // 模式1: "3 — 10 August"
        let m = dateText.match(/^(\d{1,2})\s*[—–-]\s*\d{1,2}\s+(\w+)/i);
        if (m) {
            const startDay = parseInt(m[1]);
            const month = _MONTH_MAP[m[2].toLowerCase()];
            if (month !== undefined) {
                return `${year}-${String(month + 1).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
            }
        }
        // 模式2: "31 August — 7 September"
        m = dateText.match(/^(\d{1,2})\s+(\w+)\s*[—–-]/);
        if (m) {
            const startDay = parseInt(m[1]);
            const month = _MONTH_MAP[m[2].toLowerCase()];
            if (month !== undefined) {
                return `${year}-${String(month + 1).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
            }
        }
        return '';
    }

    // 解析 SteamDB 销售历史页面 HTML
    // SteamDB 页面结构：
    //   <div class="panel-sale [major-sale|generic-sale]">
    //     <div class="panel-body">
    //       <h4 class="panel-sale-name">
    //         <a href="...">Event Name</a>
    //         <span class="live-sale-badge">LIVE</span>  <!-- 仅 LIVE 事件 -->
    //         <relative-time datetime="2026-08-17T17:00:00+00:00">...</relative-time>  <!-- 仅即将到来事件 -->
    //       </h4>
    //       <div>3 — 10 August</div>  <!-- 日期范围文本 -->
    //     </div>
    //   </div>
    // 注意：只解析含 relative-time 或 live-sale-badge 的 panel-sale（排除历史活动）
    function _parseSteamDbEvents(html) {
        const events = [];
        // 安全过滤：已知的非活动标题（分区标题、页面说明等）
        const _NON_EVENT_TITLES = /^(upcoming\s*events|year\s*\d{4}|what\s+time|seasonal\s+steam|view\s+all|takeovers|pop-?ups|support\s+us)/i;
        try {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const panels = doc.querySelectorAll('.panel-sale');
            for (const panel of panels) {
                const nameLink = panel.querySelector('.panel-sale-name a');
                if (!nameLink) continue;
                const name = (nameLink.textContent || '').trim();
                const url = nameLink.getAttribute('href') || '';
                if (!name || _NON_EVENT_TITLES.test(name)) continue;

                const isLive = !!panel.querySelector('.live-sale-badge');
                const isMajor = panel.classList.contains('major-sale');

                // 从 relative-time 的 datetime 属性提取开始日期
                let startDate = '';
                const relTime = panel.querySelector('relative-time[datetime], .future-sale-time[datetime]');
                if (relTime) {
                    const dt = relTime.getAttribute('datetime') || '';
                    const m = dt.match(/^(\d{4}-\d{2}-\d{2})/);
                    if (m) startDate = m[1];
                }

                // 提取日期范围文本（如 "3 — 10 August" 或 "31 August — 7 September"）
                let dateRangeText = '';
                const panelBody = panel.querySelector('.panel-body');
                if (panelBody) {
                    for (const div of panelBody.querySelectorAll('div')) {
                        if (div.classList.contains('i') || div.classList.contains('discord-event')) continue;
                        const text = (div.textContent || '').trim();
                        if (/^\d{1,2}\s/.test(text) && /[—–-]/.test(text) &&
                            /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(text)) {
                            dateRangeText = text;
                            break;
                        }
                    }
                }

                // 解析结束日期
                let endDate = '';
                if (dateRangeText) endDate = _parseDateRangeEnd(dateRangeText, startDate);

                // LIVE 事件没有 relative-time，从日期范围推断开始日期
                if (!startDate && dateRangeText) startDate = _parseDateRangeStart(dateRangeText);

                if (startDate) {
                    events.push({
                        name, nameZh: '', start: startDate, end: endDate,
                        status: isLive ? 'live' : 'upcoming',
                        major: isMajor, url: url || '',
                    });
                }
            }
        } catch (e) {
            console.warn('[SWE] SteamDB parse failed:', e.message);
        }
        return events;
    }

    // 从 Steam featuredcategories API 获取当前特惠/每日优惠/促销活动
    async function _fetchSteamDeals() {
        const cacheKey = 'swe_dyn_deals_cache';
        const CACHE_TTL = 30 * 60 * 1000; // 30 分钟
        try {
            const cached = GM_getValue(cacheKey, null);
            if (cached && cached.fetchedAt && (Date.now() - cached.fetchedAt) < CACHE_TTL) {
                return _filterActiveDeals(cached.deals);
            }
        } catch (e) { /* ignore */ }

        const result = { specials: [], dailyDeals: [], spotlights: [] };

        try {
            const fcUrl = 'https://store.steampowered.com/api/featuredcategories?cc=us&l=schinese';
            const fcData = await gmFetch(fcUrl);

            // 当前特惠 (specials)
            if (fcData.specials && Array.isArray(fcData.specials.items)) {
                result.specials = fcData.specials.items
                    .filter(it => it && it.discounted && Number(it.discount_percent) > 0)
                    .slice(0, 12)
                    .map(it => ({
                        appid: it.id,
                        name: it.name || '',
                        discount: Number(it.discount_percent) || 0,
                        originalPrice: Number(it.original_price) || 0,
                        finalPrice: Number(it.final_price) || 0,
                        currency: it.currency || 'USD',
                        expiration: Number(it.discount_expiration) || 0,
                        headerImage: it.header_image || it.large_capsule_image || '',
                        url: 'https://store.steampowered.com/app/' + it.id,
                    }));
            }

            // 每日优惠 (cat_dailydeal)
            const dailyDealKey = Object.keys(fcData).find(k => {
                const v = fcData[k];
                return v && v.id === 'cat_dailydeal' && Array.isArray(v.items);
            });
            if (dailyDealKey) {
                result.dailyDeals = fcData[dailyDealKey].items
                    .filter(it => it && it.discounted)
                    .slice(0, 6)
                    .map(it => ({
                        appid: it.id,
                        name: it.name || '',
                        discount: Number(it.discount_percent) || 0,
                        originalPrice: Number(it.original_price) || 0,
                        finalPrice: Number(it.final_price) || 0,
                        currency: it.currency || 'USD',
                        expiration: Number(it.discount_expiration) || 0,
                        headerImage: it.header_image || '',
                        url: 'https://store.steampowered.com/app/' + it.id,
                    }));
            }

            // 促销活动 (cat_spotlight)
            const spotlightKeys = Object.keys(fcData).filter(k => {
                const v = fcData[k];
                return v && v.id === 'cat_spotlight' && Array.isArray(v.items);
            });
            for (const sk of spotlightKeys) {
                for (const sp of fcData[sk].items) {
                    if (sp && sp.url && sp.url.includes('/sale/')) {
                        const saleIdMatch = sp.url.match(/\/sale\/([^\/\?]+)/);
                        const saleId = saleIdMatch ? saleIdMatch[1] : '';
                        if (saleId && result.spotlights.some(s => s.saleId === saleId)) continue;
                        result.spotlights.push({
                            name: sp.name || '促销活动',
                            url: sp.url,
                            saleId,
                            headerImage: sp.header_image || sp.large_capsule_image || '',
                            body: sp.body || '',
                            discountExpiration: Number(sp.discount_expiration) || 0,
                        });
                    }
                }
            }
        } catch (e) {
            console.warn('[SWE] featuredcategories fetch failed:', e.message);
        }

        const activeDeals = _filterActiveDeals(result);
        try { GM_setValue(cacheKey, { deals: activeDeals, fetchedAt: Date.now() }); } catch (e) { /* ignore */ }
        return activeDeals;
    }

    // 规则翻译：AI 不可用或失败时的简单中文名生成
    function _ruleTranslateEventName(name) {
        let zh = name;
        // 季节名称（含前导空格一并替换，避免中英文混排多余空格）
        zh = zh.replace(/\s*\bAutumn\b/g, '秋季')
               .replace(/\s*\bWinter\b/g, '冬季')
               .replace(/\s*\bSpring\b/g, '春季')
               .replace(/\s*\bSummer\b/g, '夏季');
        // 月份名称
        const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        months.forEach((m, i) => { zh = zh.replace(new RegExp(`\\s*\\b${m}\\b`, 'g'), (i + 1) + '月'); });
        // 活动类型（顺序重要：Next Fest 在 Fest 之前替换）
        zh = zh.replace(/\s*\bNext Fest\b/g, '新品节')
               .replace(/\s*\bFest\b/g, '节')
               .replace(/\s*\bSale\b/g, '特卖');
        // 常见主题词
        zh = zh.replace(/\s*\bRacing\b/g, '赛车')
               .replace(/\s*\bFighting\b/g, '格斗')
               .replace(/\s*\bCooking\b/g, '烹饪')
               .replace(/\s*\bRhythm\b/g, '节奏')
               .replace(/\s*\bWitch\b/g, '女巫')
               .replace(/\s*\bProgramming\b/g, '编程')
               .replace(/\s*\bDinos\b/g, '恐龙')
               .replace(/\s*\bRobots\b/g, '机器人')
               .replace(/\s*\bSheep\b/g, '绵羊')
               .replace(/\s*\bMountaineering\b/g, '登山')
               .replace(/\s*\bTrain\b/g, '火车');
        // 年份移至开头："秋季特卖 2026" → "2026秋季特卖"（仅对无冒号的季节特卖格式生效）
        const yearMatch = zh.match(/\s*(\d{4})$/);
        if (yearMatch && !zh.includes(':')) zh = yearMatch[1] + zh.replace(/\s*\d{4}$/, '');
        // 清理多余空格
        zh = zh.replace(/\s+/g, ' ').trim();
        return zh;
    }

    // AI 翻译活动名称为中文（需配置 AI API Key；未配置时返回 null，展示英文原名）
    // 缓存策略：翻译结果持久化 30 天，避免重复调用 API
    // AI 失败时使用规则翻译作为 fallback
    async function _translateEventNames(events) {
        const apiKey = aiStorage.getApiKey();
        if (!apiKey) return null; // AI 未配置，返回 null 表示展示英文

        const cacheKey = 'swe_dyn_event_translations';
        let translations = {};
        try { translations = GM_getValue(cacheKey, {}) || {}; } catch (e) { /* ignore */ }

        // 找出需要翻译的名称（缓存中不存在的）
        const needTranslate = [];
        for (const ev of events) {
            const name = ev.name || '';
            if (name && !translations[name]) {
                needTranslate.push(name);
            }
        }
        if (needTranslate.length === 0) return translations;

        // 批量调用 AI 翻译（超过 20 个时分批，避免请求过长）
        const batchSize = 20;
        const batches = [];
        for (let i = 0; i < needTranslate.length; i += batchSize) {
            batches.push(needTranslate.slice(i, i + batchSize));
        }

        let aiFailed = false;
        for (const batch of batches) {
            try {
                const prompt = `请将以下Steam特卖活动/节日名称翻译为简体中文。规则："Fest"译为"节"，"Sale"译为"特卖"，"Next Fest"译为"新品节"，保留专有名词和游戏名原文。只返回JSON对象，键为英文原名，值为中文翻译，不要其他文字：
${batch.map((n, i) => `${i + 1}. ${n}`).join('\n')}`;

                const result = await callAiApi(prompt, { temperature: 0.3, timeout: 30000, maxTokens: 2048 });
                let parsed = {};
                const content = result.content.trim();
                const jsonMatch = content.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    try { parsed = JSON.parse(jsonMatch[0]); } catch (e) {
                        try { parsed = JSON.parse(repairTruncatedJson(jsonMatch[0])); } catch (e2) { /* ignore */ }
                    }
                }
                for (const [en, zh] of Object.entries(parsed)) {
                    if (en && zh) translations[en.trim()] = zh.trim();
                }
            } catch (e) {
                console.warn('[SWE] AI translation batch failed:', e.message);
                aiFailed = true;
            }
        }

        // AI 失败时，对未翻译的名称使用规则翻译作为 fallback
        if (aiFailed) {
            let addedFallback = 0;
            for (const name of needTranslate) {
                if (!translations[name]) {
                    translations[name] = _ruleTranslateEventName(name);
                    addedFallback++;
                }
            }
            if (addedFallback > 0) {
                console.log(`[SWE] Applied rule-based fallback translation for ${addedFallback} events`);
            }
        }

        try { GM_setValue(cacheKey, translations); } catch (e) { /* ignore */ }
        return translations;
    }

    // 格式化价格（分 → 美元）
    function _formatDealPrice(cents, currency) {
        const v = Number(cents);
        if (isNaN(v) || v === 0) return locale === 'en' ? 'Free' : '免费';
        const symbol = (currency === 'USD') ? '$' : '';
        return symbol + (v / 100).toFixed(2);
    }

    // 格式化折扣到期倒计时
    function _formatExpiration(expTs) {
        const exp = Number(expTs);
        if (!exp || isNaN(exp)) return '';
        const now = Math.floor(Date.now() / 1000);
        const diff = exp - now;
        if (diff <= 0) return locale === 'en' ? 'Ended' : '已结束';
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        if (days > 0) return locale === 'en' ? `${days}d ${hours}h left` : `剩余${days}天${hours}小时`;
        if (hours > 0) return locale === 'en' ? `${hours}h left` : `剩余${hours}小时`;
        return locale === 'en' ? `${Math.floor(diff / 60)}m left` : `剩余${Math.floor(diff / 60)}分钟`;
    }

    // 格式化活动日期范围
    function _formatEventDate(start, end) {
        if (!start && !end) return '';
        const fmt = (dateStr) => {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日';
        };
        const s = fmt(start);
        const e = fmt(end);
        if (s && e) return s + ' — ' + e;
        return s || e || '';
    }

    // 计算距下一个活动的倒计时
    function _calcCountdown(startDate) {
        if (!startDate) return null;
        const target = new Date(startDate);
        if (isNaN(target.getTime())) return null;
        const now = new Date();
        let diff = target - now;
        if (diff <= 0) return null;
        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        return { days, hours, mins };
    }

    // 渲染动态标签页完整内容
    function _renderDynamicsContent(data) {
        const isEn = locale === 'en';
        const useAiTranslation = data.aiConfigured === true; // AI 已配置时才展示中文翻译
        // 渲染时再滤一次：缓存有效期内结束的活动 / 折扣不再展示
        const _NON_EVENT = /^(upcoming\s*events|year\s*\d{4}|what\s+time|seasonal\s+steam|view\s+all|takeovers|pop-?ups|support\s+us)/i;
        const validEvents = _selectCurrentEvents(data.events || []).filter(e => e.name && !_NON_EVENT.test(e.name));
        const deals = _filterActiveDeals(data.deals || {});

        let html = '<div class="swe-dyn-content">';

        // === 1. 下一个大型特卖倒计时横幅 ===
        const liveEvents = validEvents.filter(e => e.status === 'live');
        const upcomingEvents = validEvents.filter(e => e.status === 'upcoming');
        const nextMajor = upcomingEvents.find(e => e.major) || upcomingEvents[0];
        const showcaseEvent = liveEvents[0] || nextMajor;

        if (showcaseEvent) {
            const cd = showcaseEvent.status === 'live' ? null : _calcCountdown(showcaseEvent.start);
            const dateStr = _formatEventDate(showcaseEvent.start, showcaseEvent.end);
            const displayName = (useAiTranslation && showcaseEvent.nameZh) ? showcaseEvent.nameZh : showcaseEvent.name;
            html += `<div class="swe-dyn-banner">`;
            if (showcaseEvent.status === 'live') {
                html += `<div class="swe-dyn-banner-label">${isEn ? 'Live Now' : '正在进行'}</div>`;
            } else {
                html += `<div class="swe-dyn-banner-label">${isEn ? 'Next Major Sale' : '下一个大型特卖'}</div>`;
            }
            html += `<div class="swe-dyn-banner-name">${escapeHTML(displayName)}</div>`;
            html += `<div class="swe-dyn-banner-date">${escapeHTML(dateStr)}</div>`;
            if (cd) {
                html += `<div class="swe-dyn-banner-countdown">`;
                html += `<div class="swe-dyn-cd-unit"><div class="swe-dyn-cd-num">${cd.days}</div><div class="swe-dyn-cd-lbl">${isEn ? 'Days' : '天'}</div></div>`;
                html += `<div class="swe-dyn-cd-unit"><div class="swe-dyn-cd-num">${cd.hours}</div><div class="swe-dyn-cd-lbl">${isEn ? 'Hrs' : '时'}</div></div>`;
                html += `<div class="swe-dyn-cd-unit"><div class="swe-dyn-cd-num">${cd.mins}</div><div class="swe-dyn-cd-lbl">${isEn ? 'Min' : '分'}</div></div>`;
                html += `</div>`;
            } else if (showcaseEvent.status === 'live') {
                html += `<div style="font-size:12px;color:var(--swe-green);font-weight:600">${isEn ? 'Happening now!' : '正在进行中！'}</div>`;
            }
            html += `</div>`;
        }

        // === 2. 促销活动 (Spotlights) ===
        if (deals.spotlights && deals.spotlights.length > 0) {
            html += `<div class="swe-dyn-section">`;
            html += `<div class="swe-dyn-section-title">${isEn ? 'Promotional Events' : '促销活动'}<span class="swe-dyn-section-count">${deals.spotlights.length}</span></div>`;
            html += deals.spotlights.slice(0, 4).map(sp => {
                let bodyText = sp.body || '';
                if (bodyText.match(/%\d\$s/)) {
                    const timeStr = sp.discountExpiration > 0 ? _formatExpiration(sp.discountExpiration) : (isEn ? 'Est. ends in 2-3 days' : '预计2-3天后截止');
                    bodyText = bodyText.replace(/%\d\$s/g, timeStr);
                }
                return `<a class="swe-dyn-spotlight-card" href="${escapeHTML(sp.url)}" target="_blank" rel="noopener">
                    ${sp.headerImage ? `<img class="swe-dyn-spotlight-banner" src="${escapeHTML(sp.headerImage)}" loading="lazy" alt="" data-swe-onerror="self">` : ''}
                    <div class="swe-dyn-spotlight-body">
                        <div class="swe-dyn-spotlight-name">${escapeHTML(sp.name)}</div>
                        ${bodyText ? `<div class="swe-dyn-spotlight-desc">${escapeHTML(bodyText)}</div>` : ''}
                    </div>
                </a>`;
            }).join('');
            html += `</div>`;
        }

        // === 3. 每日优惠 (Daily Deals) ===
        if (deals.dailyDeals && deals.dailyDeals.length > 0) {
            html += `<div class="swe-dyn-section">`;
            html += `<div class="swe-dyn-section-title">${ICONS.zap} ${isEn ? 'Daily Deals' : '每日优惠'}<span class="swe-dyn-section-count">${deals.dailyDeals.length}</span></div>`;
            html += `<div class="swe-dyn-deal-grid">`;
            html += deals.dailyDeals.map(it => `
                <a class="swe-dyn-deal-card" href="${escapeHTML(it.url)}" target="_blank" rel="noopener">
                    ${it.headerImage ? `<img class="swe-dyn-deal-img" src="${escapeHTML(it.headerImage)}" loading="lazy" alt="" data-swe-onerror="self">` : ''}
                    <div class="swe-dyn-deal-body">
                        <div class="swe-dyn-deal-name">${escapeHTML(it.name)}</div>
                        ${bundleBadgeHtml(it.appid)}
                        <div class="swe-dyn-deal-price">
                            <span class="swe-dyn-deal-discount">-${it.discount}%</span>
                            <span class="swe-dyn-deal-final">${_formatDealPrice(it.finalPrice, it.currency)}</span>
                        </div>
                    </div>
                </a>`).join('');
            html += `</div></div>`;
        }

        // === 4. 当前特惠 (Current Specials) ===
        if (deals.specials && deals.specials.length > 0) {
            html += `<div class="swe-dyn-section">`;
            html += `<div class="swe-dyn-section-title">${ICONS.tag} ${isEn ? 'Current Specials' : '当前特惠'}<span class="swe-dyn-section-count">${deals.specials.length}</span></div>`;
            html += `<div class="swe-dyn-deal-grid">`;
            html += deals.specials.slice(0, 10).map(it => {
                const expText = it.expiration ? _formatExpiration(it.expiration) : '';
                return `<a class="swe-dyn-deal-card" href="${escapeHTML(it.url)}" target="_blank" rel="noopener">
                    ${it.headerImage ? `<img class="swe-dyn-deal-img" src="${escapeHTML(it.headerImage)}" loading="lazy" alt="" data-swe-onerror="self">` : ''}
                    <div class="swe-dyn-deal-body">
                        <div class="swe-dyn-deal-name">${escapeHTML(it.name)}</div>
                        ${bundleBadgeHtml(it.appid)}
                        <div class="swe-dyn-deal-price">
                            <span class="swe-dyn-deal-discount">-${it.discount}%</span>
                            <span class="swe-dyn-deal-final">${_formatDealPrice(it.finalPrice, it.currency)}</span>
                            ${it.originalPrice > 0 ? `<span class="swe-dyn-deal-original">${_formatDealPrice(it.originalPrice, it.currency)}</span>` : ''}
                        </div>
                        ${expText ? `<div class="swe-dyn-deal-meta">${escapeHTML(expText)}</div>` : ''}
                    </div>
                </a>`;
            }).join('');
            html += `</div></div>`;
        }

        // === 5. 即将到来的特卖活动列表（横幅已展示的进行中活动不重复；其余进行中的排在前面） ===
        const listedEvents = liveEvents.slice(1).concat(upcomingEvents);
        if (listedEvents.length > 0) {
            html += `<div class="swe-dyn-section">`;
            html += `<div class="swe-dyn-section-title">${ICONS.calendar} ${isEn ? 'Upcoming Events' : '即将到来的活动'}<span class="swe-dyn-section-count">${listedEvents.length}</span></div>`;
            html += `<div class="swe-dyn-event-list">`;
            html += listedEvents.slice(0, 12).map(ev => {
                const displayName = (useAiTranslation && ev.nameZh) ? ev.nameZh : ev.name;
                const dateStr = _formatEventDate(ev.start, ev.end);
                const cd = ev.status === 'live' ? null : _calcCountdown(ev.start);
                let badge = '';
                let cardClass = '';
                if (ev.status === 'live') {
                    badge = `<span class="swe-dyn-event-badge live">${isEn ? 'LIVE' : '进行中'}</span>`;
                } else if (ev.major) {
                    badge = `<span class="swe-dyn-event-badge major">${isEn ? 'MAJOR' : '大型'}</span>`;
                    cardClass = 'major';
                } else if (cd && cd.days <= 7) {
                    badge = `<span class="swe-dyn-event-badge soon">${isEn ? 'SOON' : '即将'}</span>`;
                }
                const cdText = cd ? (isEn ? `in ${cd.days}d` : `${cd.days}天后`) : '';
                const href = ev.url || '#';
                return `<a class="swe-dyn-event-card ${cardClass}" href="${escapeHTML(href)}" ${href !== '#' ? 'target="_blank" rel="noopener"' : ''}>
                    <div class="swe-dyn-event-info">
                        <div class="swe-dyn-event-name">${escapeHTML(displayName)}</div>
                        <div class="swe-dyn-event-date">${escapeHTML(dateStr)}${cdText ? ' \u00B7 ' + escapeHTML(cdText) : ''}</div>
                    </div>
                    ${badge}
                </a>`;
            }).join('');
            html += `</div></div>`;
        }

        // 空状态
        if (validEvents.length === 0 && (!deals.specials || deals.specials.length === 0) && (!deals.dailyDeals || deals.dailyDeals.length === 0) && (!deals.spotlights || deals.spotlights.length === 0)) {
            html += `<div class="swe-dyn-loading" style="padding:32px 20px"><div style="font-size:28px;margin-bottom:8px">\uD83D\uDCE2</div><div style="font-size:12px;color:var(--swe-text-2)">${isEn ? 'No dynamics available' : '暂无动态信息'}</div></div>`;
        }

        // 数据来源页脚
        const fetchTime = data.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString(isEn ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';
        const footerSrc = isEn ? 'Data from SteamDB + Steam Storefront API' : '数据来自 SteamDB + Steam Storefront API';
        const footerAi = useAiTranslation ? '' : (isEn ? ' \u00B7 English names (AI not configured)' : ' \u00B7 英文原名（未配置AI翻译）');
        html += `<div class="swe-dyn-footer">${footerSrc}${fetchTime ? ' \u00B7 ' + escapeHTML(fetchTime) : ''}${footerAi}</div>`;
        html += '</div>';
        return html;
    }

    // ============================================================
    //  v1.4.8 好友愿望单排行榜（需 Steam Web API Key）
    //  数据流：缓存预热 → 仅拉取过期/新增好友愿望单 → 边到边合并进榜单
    //  单个好友愿望单缓存 7 天（允许到 15 天）；未过期不重复请求。手动刷新会强制更新。
    // ============================================================
    const LB_CACHE_KEY = 'swe_friends_wishlist_rank';
    // v1.18.0：好友排行实测 1.22MB（按好友逐个存愿望单），改走 IDB。
    const LB_CACHE_IDB_KEY = 'swe_kv_friends_wishlist_rank';
    const LB_FRESH_MS = 7 * 24 * 60 * 60 * 1000;   // 7 天内视为新鲜，自动加载不再请求
    const LB_MAX_AGE_MS = 15 * 24 * 60 * 60 * 1000; // 超过 15 天则整表增量重拉
    const LB_CONCURRENCY = 3;              // 好友愿望单并发数（受 steamRateReserve 限速）
    const LB_TOP_N = 30;

    const lbState = {
        loading: false,
        error: '',
        data: null,          // { friendMap, friends, games, totalFriends, coveredFriends, totalGames, totalItems, updatedAt }
        progress: { done: 0, total: 0, mode: '' },
        gen: 0,              // 刷新代数，丢弃过期的异步回写
        agg: null,
        store: null,         // { friends: {steamid: {name, avatar, appids, fetchedAt}}, nameMap, syncedAt, updatedAt }
        roster: null,        // 当前好友列表 [{steamid}]
        legacyPreview: false,// 旧缓存只有汇总、没有每人愿望单时，先展示旧榜，拉完再替换
        dirty: false,
        nameMap: {},         // appid -> 已解析名称
        paintQueued: false,
    };

    function lbEmptyStore() {
        return { friends: {}, nameMap: {}, syncedAt: 0, updatedAt: 0 };
    }

    function lbLoadCache() {
        // v1.18.0：改读 IDB。IDB 未就绪时返回 null —— 调用方 lbPreheatFromCache 会
        //   走「无缓存」分支重新拉，不会把「没读到」误当成「缓存已空」。
        try {
            const r = sweBigGet(LB_CACHE_KEY, LB_CACHE_IDB_KEY);
            const raw = r.ready ? r.value : null;
            if (!raw) return null;
            if (raw.v === 2 && raw.friends) return raw;
            if (raw.ts && raw.data) return { v: 1, legacy: raw.data, ts: raw.ts };
        } catch (e) { /* ignore */ }
        return null;
    }

    function lbSaveStore() {
        const store = lbState.store;
        if (!store) return;
        // v1.18.0：拉取途中每 3 个好友写一次整表（1.2MB × N），改 IDB 后不再进 pageLoad 载荷。
        try {
            sweBigSet(LB_CACHE_KEY, LB_CACHE_IDB_KEY, {
                v: 2,
                ts: Date.now(),
                syncedAt: store.syncedAt || 0,
                updatedAt: store.updatedAt || 0,
                friends: store.friends || {},
                nameMap: store.nameMap || {},
            });
        } catch (e) { /* ignore */ }
    }

    // 有缓存就立刻填到界面上。v2 可增量合并；v1 只有汇总榜，先展示，拉完再换。
    function lbPreheatFromCache() {
        const cached = lbLoadCache();
        if (!cached) return false;
        if (cached.v === 2) {
            lbState.store = {
                friends: cached.friends || {},
                nameMap: cached.nameMap || {},
                syncedAt: cached.syncedAt || 0,
                updatedAt: cached.updatedAt || cached.ts || 0,
            };
            lbState.nameMap = lbState.store.nameMap;
            lbState.legacyPreview = false;
            const snap = lbSnapshotFromStore(lbState.store, null);
            if (snap && snap.coveredFriends > 0) {
                lbState.data = snap;
                return true;
            }
            return false;
        }
        if (cached.legacy && Array.isArray(cached.legacy.games)) {
            lbState.store = lbEmptyStore();
            lbState.store.updatedAt = cached.legacy.updatedAt || cached.ts || 0;
            lbState.nameMap = lbState.store.nameMap;
            lbState.data = cached.legacy;
            lbState.legacyPreview = true;
            return true;
        }
        return false;
    }

    function lbNeedsWishlistFetch(rec, now, force) {
        if (force) return true;
        if (!rec || !Array.isArray(rec.appids) || !rec.fetchedAt) return true;
        return (now - rec.fetchedAt) >= LB_FRESH_MS;
    }

    // 识别登录用户自己的 64 位 SteamID（好友列表需要本人数字 ID）
    // v1.4.31 性能修复：缓存结果。innerHTML 兜底会全量序列化整页 DOM，
    // 愿望单千项页面代价极高，登录态不变则 ID 不变，只扫一次。
    let _lbMySteamIdCache = null;
    function lbDetectMySteamId() {
        if (_lbMySteamIdCache !== null) return _lbMySteamIdCache;
        let id = '';
        try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow.g_steamID) id = String(unsafeWindow.g_steamID); } catch (e) { /* ignore */ }
        if (!id) {
            try {
                const appConfig = document.getElementById('application_config');
                if (appConfig) {
                    const userInfo = JSON.parse(appConfig.getAttribute('data-userinfo') || '{}');
                    if (userInfo.steamid) id = String(userInfo.steamid);
                }
            } catch (e) { /* ignore */ }
        }
        if (!id) {
            const m = document.documentElement.innerHTML.match(/g_steamID\s*=\s*"(\d{17})"/);
            id = m ? m[1] : '';
        }
        _lbMySteamIdCache = id;
        return id;
    }

    // 带 key 的 Steam Web API GET（含 429/5xx 退避重试；403 直接抛错）
    async function lbApiGet(path, params, timeout = 20000) {
        const key = steamApiKey.get();
        if (!key) { const e = new Error('NO_KEY'); e.code = 'NO_KEY'; throw e; }
        const url = new URL('https://api.steampowered.com' + path);
        url.searchParams.set('key', key);
        for (const [k, v] of Object.entries(params || {})) {
            if (v != null) url.searchParams.set(k, String(v));
        }
        let delay = 1000;
        let lastErr = null;
        for (let attempt = 0; attempt < 4; attempt++) {
            try {
                return await gmFetch(url.href, 'json');
            } catch (e) {
                lastErr = e;
                const status = e && e.message ? parseInt(String(e.message).replace(/\D/g, ''), 10) : 0;
                const transient = status === 429 || status >= 500 || status === 0 || !status;
                if (!transient || attempt === 3) throw e;
                if (status === 429) delay = Math.min(delay * 2, 8000);
                await sleep(delay);
                delay = Math.min(delay * 2, 8000);
            }
        }
        throw lastErr || new Error('Steam API failed');
    }

    async function lbResolveMySteamId() {
        const detected = lbDetectMySteamId();
        if (/^\d{17}$/.test(detected)) return detected;
        const urlId = getSteamId(); // 17 位数字或 vanity
        if (/^\d{17}$/.test(urlId)) return urlId;
        if (urlId) {
            try {
                const data = await lbApiGet('/ISteamUser/ResolveVanityURL/v0001/', { vanityurl: urlId });
                const sid = data && data.response && data.response.steamid;
                if (sid && /^\d{17}$/.test(String(sid))) return String(sid);
            } catch (e) { /* ignore */ }
        }
        return '';
    }

    async function lbFetchSummaries(ids) {
        const map = {};
        for (let i = 0; i < ids.length; i += 100) {
            const slice = ids.slice(i, i + 100);
            await steamRateReserve();
            const data = await lbApiGet('/ISteamUser/GetPlayerSummaries/v0002/', { steamids: slice.join(',') });
            (data && data.response && data.response.players || []).forEach(p => {
                if (p && p.steamid) map[p.steamid] = {
                    name: p.personaname || p.steamid,
                    avatar: p.avatar || p.avatarmedium || '',
                };
            });
        }
        return map;
    }

    // 单个好友愿望单：IWishlistService/GetWishlist（匿名，返回全部 appid）
    async function lbFetchFriendWishlist(friendId) {
        await steamRateReserve();
        const url = 'https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=' + friendId;
        const data = await gmFetch(url, 'json');
        const items = (data && data.response && Array.isArray(data.response.items)) ? data.response.items : [];
        return items.filter(it => it && it.appid).map(it => Number(it.appid));
    }

    // 批量补全游戏名称（IStoreBrowseService/GetItems，50/批，schinese）
    async function lbFetchGameNames(appids) {
        const map = {};
        const list = [...new Set(appids.map(a => Number(a)).filter(a => a > 0))];
        for (let i = 0; i < list.length; i += 50) {
            const batch = list.slice(i, i + 50);
            const input = {
                ids: batch.map(a => ({ appid: a })),
                context: { language: 'schinese', country_code: 'CN', steam_realm: 1 },
                data_request: { include_basic_info: true },
            };
            const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
            try {
                await steamRateReserve();
                const json = await gmFetch(url, 'json');
                const items = (json && json.response && json.response.store_items) || [];
                items.forEach(it => {
                    // 字段就是 it.name；basic_info.name 这个键在响应里根本不存在
                    // （v1 读错键 → 补名一直空转，一律退回 "App <id>"）
                    const nm = it && it.name;
                    if (it && it.appid && nm) map[Number(it.appid)] = String(nm);
                });
            } catch (e) { /* 补名失败不阻断排行榜 */ }
        }
        // 顺带回写名称缓存（swe_game_name_cache），让侧栏/其它面板复用，不必再逐条打 appdetails
        // 注意：Steam 对未做本地化的游戏会回英文名（10 → "Counter-Strike"），
        //       缓存里若已有中文名则**不得**被英文覆盖，否则中文名会退化。
        try {
            const CJK = /[\u3400-\u4dbf\u4e00-\u9fff]/;
            const cache = sweGameNameCacheLoad();
            let dirty = false;
            Object.keys(map).forEach(id => {
                const nm = map[id];
                if (!nm) return;
                const cur = cache[id];
                const curZh = !!(cur && cur.name && CJK.test(String(cur.name)));
                const newZh = CJK.test(nm);
                if (curZh && !newZh) { map[id] = String(cur.name); return; } // 旧值更优，保留
                if (!cur || cur.name !== nm) {
                    cache[id] = { name: nm, ts: Date.now() };
                    dirty = true;
                }
            });
            if (dirty) sweGameNameCacheSave();
        } catch (e2) { /* 缓存写失败不影响返回值 */ }
        return map;
    }

    function lbIsPlaceholderName(name, appid) {
        return !name || name === ('App ' + appid);
    }

    function lbGameDisplayName(appid, nameMap) {
        const named = nameMap && nameMap[appid];
        if (named) return named;
        const cached = sweGameNameCacheLoad()[String(appid)];
        if (cached && cached.name) return cached.name;
        return 'App ' + appid;
    }

    // 从进行中的聚合生成当前榜单快照（只物化 Top N，计数覆盖全部已加载数据）
    function lbBuildSnapshot(ctx) {
        const nameMap = ctx.nameMap || lbState.nameMap || {};
        let totalItems = 0;
        const ranked = [];
        ctx.gameMap.forEach(g => {
            totalItems += g.wishers.length;
            ranked.push(g);
        });
        ranked.sort((a, b) => b.wishers.length - a.wishers.length || a.appid - b.appid);
        const games = ranked.slice(0, LB_TOP_N).map(g => ({
            appid: g.appid,
            name: lbGameDisplayName(g.appid, nameMap),
            count: g.wishers.length,
            wishers: g.wishers.slice(),
        }));
        const friendRank = [];
        ctx.friends.forEach(f => {
            if (!ctx.loadedIds.has(f.steamid)) return;
            const s = ctx.friendMap[f.steamid] || {};
            friendRank.push({
                steamid: f.steamid,
                name: s.name || f.steamid,
                avatar: s.avatar || '',
                count: (ctx.wishlists.get(f.steamid) || []).length,
            });
        });
        friendRank.sort((a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name)));
        return {
            friendMap: ctx.friendMap,
            friends: friendRank,
            games,
            totalFriends: ctx.totalFriends,
            coveredFriends: ctx.loadedIds.size,
            totalGames: ranked.length,
            totalItems,
            updatedAt: ctx.updatedAt || 0,
        };
    }

    // roster 为空时用缓存里的全部好友；appids 还没拉到的好友不计入榜单
    function lbSnapshotFromStore(store, roster) {
        if (!store) return null;
        const rosterIds = roster ? roster.map(f => String(f.steamid)) : Object.keys(store.friends || {});
        const friendMap = {};
        const friends = [];
        const wishlists = new Map();
        const gameMap = new Map();
        const loadedIds = new Set();
        rosterIds.forEach(sid => {
            const rec = store.friends[sid];
            if (!rec || !Array.isArray(rec.appids)) return;
            friendMap[sid] = { name: rec.name || sid, avatar: rec.avatar || '' };
            friends.push({ steamid: sid });
            wishlists.set(sid, rec.appids);
            loadedIds.add(sid);
            rec.appids.forEach(appid => {
                const id = Number(appid);
                if (!id) return;
                let g = gameMap.get(id);
                if (!g) {
                    g = { appid: id, wishers: [] };
                    gameMap.set(id, g);
                }
                g.wishers.push(sid);
            });
        });
        return lbBuildSnapshot({
            friendMap,
            friends,
            wishlists,
            gameMap,
            loadedIds,
            totalFriends: rosterIds.length,
            nameMap: store.nameMap,
            updatedAt: store.updatedAt || 0,
        });
    }

    function lbSchedulePaint() {
        if (lbState.paintQueued) return;
        lbState.paintQueued = true;
        requestAnimationFrame(() => {
            lbState.paintQueued = false;
            lbPaint();
        });
    }

    async function lbFetchData(opts) {
        const force = !!(opts && opts.force);
        if (lbState.loading) return;
        const gen = ++lbState.gen;
        if (!lbState.store) lbPreheatFromCache();
        if (!lbState.store) lbState.store = lbEmptyStore();
        lbState.nameMap = lbState.store.nameMap;
        lbState.loading = true;
        lbState.error = '';
        lbState.agg = null;
        lbState.progress = { done: 0, total: 0, mode: (force || lbState.data) ? 'incremental' : 'full' };
        // 手动刷新：保留已展示的愿望单，但把 fetchedAt 清掉，中断后续开也能接着拉完
        if (force) {
            Object.keys(lbState.store.friends).forEach(sid => { lbState.store.friends[sid].fetchedAt = 0; });
            lbState.store.syncedAt = 0;
            lbSaveStore();
        }
        if (lbState.data) lbSchedulePaint();
        else lbUpdateBody();
        try {
            if (!steamApiKey.get()) { lbState.error = 'NO_KEY'; return; }
            const myId = await lbResolveMySteamId();
            if (gen !== lbState.gen) return;
            if (!myId) { lbState.error = 'NO_STEAMID'; return; }

            const friendsData = await lbApiGet('/ISteamUser/GetFriendList/v0001/', { steamid: myId, relationship: 'friend', format: 'json' });
            if (gen !== lbState.gen) return;
            const roster = ((friendsData && friendsData.friendslist && friendsData.friendslist.friends) || [])
                .map(f => ({ steamid: String(f.steamid) }))
                .filter(f => /^\d{17}$/.test(f.steamid));
            lbState.roster = roster;

            if (!roster.length) {
                lbState.store.friends = {};
                lbState.store.syncedAt = Date.now();
                lbState.store.updatedAt = lbState.store.syncedAt;
                lbState.legacyPreview = false;
                lbState.data = lbSnapshotFromStore(lbState.store, roster);
                lbSaveStore();
                return;
            }

            const friendMap = await lbFetchSummaries(roster.map(f => f.steamid));
            if (gen !== lbState.gen) return;

            const rosterSet = new Set(roster.map(f => f.steamid));
            Object.keys(lbState.store.friends).forEach(sid => {
                if (!rosterSet.has(sid)) delete lbState.store.friends[sid];
            });
            roster.forEach(f => {
                const prev = lbState.store.friends[f.steamid] || {};
                const summary = friendMap[f.steamid] || {};
                lbState.store.friends[f.steamid] = {
                    name: summary.name || prev.name || f.steamid,
                    avatar: summary.avatar || prev.avatar || '',
                    appids: Array.isArray(prev.appids) ? prev.appids : null,
                    fetchedAt: prev.fetchedAt || 0,
                };
            });

            const now = Date.now();
            const hardRefresh = !!(lbState.store.syncedAt && (now - lbState.store.syncedAt) >= LB_MAX_AGE_MS);
            const todo = roster
                .filter(f => lbNeedsWishlistFetch(lbState.store.friends[f.steamid], now, force || hardRefresh))
                .map(f => f.steamid);
            lbState.progress = { done: 0, total: todo.length, mode: (force || lbState.data) ? 'incremental' : 'full' };

            if (!lbState.legacyPreview) {
                lbState.dirty = true;
                lbSchedulePaint();
            } else {
                lbSchedulePaint();
            }

            if (!todo.length) {
                lbState.legacyPreview = false;
                lbState.store.syncedAt = Date.now();
                lbState.store.updatedAt = lbState.store.syncedAt;
                lbState.dirty = true;
                lbSaveStore();
                return;
            }

            await runWorkerPool(todo, LB_CONCURRENCY, async (friendId) => {
                let appids = [];
                try { appids = await lbFetchFriendWishlist(friendId); }
                catch (e) { appids = []; } // 单个好友失败按空愿望单处理，不阻断整体
                if (gen !== lbState.gen) return;
                const rec = lbState.store.friends[friendId] || { name: friendId, avatar: '' };
                rec.appids = [...new Set(appids)];
                rec.fetchedAt = Date.now();
                lbState.store.friends[friendId] = rec;
                lbState.progress.done += 1;
                const covered = roster.every(f => Array.isArray((lbState.store.friends[f.steamid] || {}).appids));
                if (lbState.legacyPreview && !covered) {
                    lbSchedulePaint();
                } else {
                    lbState.legacyPreview = false;
                    lbState.dirty = true;
                    lbSchedulePaint();
                }
                if (lbState.progress.done % 3 === 0) lbSaveStore();
            });
            if (gen !== lbState.gen) return;

            lbState.legacyPreview = false;
            lbState.store.syncedAt = Date.now();
            lbState.store.updatedAt = lbState.store.syncedAt;
            lbState.dirty = true;
            lbState.data = lbSnapshotFromStore(lbState.store, lbState.roster);
            lbSaveStore();

            const topIds = (lbState.data.games || []).map(g => g.appid);
            if (topIds.length) {
                lbFetchGameNames(topIds).then(map => {
                    if (gen !== lbState.gen || !lbState.store) return;
                    Object.assign(lbState.store.nameMap, map);
                    lbState.dirty = true;
                    lbSaveStore();
                    lbSchedulePaint();
                }).catch(() => { /* 补名失败不影响已展示的榜单 */ });
            }
        } catch (e) {
            if (gen !== lbState.gen) return;
            const msg = (e && e.message) || String(e);
            if (!lbState.data) lbState.error = /403/.test(msg) ? 'PRIVATE' : msg;
            lbSaveStore();
        } finally {
            if (gen !== lbState.gen) return;
            lbState.loading = false;
            lbState.agg = null;
            lbSchedulePaint();
        }
    }

    function lbKpiRow(d) {
        const kpis = [
            { key: 'friends', label: t('lbFriends'), value: d.totalFriends },
            { key: 'covered', label: t('lbCovered'), value: d.coveredFriends },
            { key: 'games', label: t('lbGames'), value: d.totalGames },
            { key: 'items', label: t('lbTotalWish'), value: d.totalItems },
        ];
        return `<div class="swe-lb-kpis">${kpis.map(k => `<div class="swe-lb-kpi"><div class="swe-lb-kpi-val" data-lb-kpi="${k.key}">${k.value}</div><div class="swe-lb-kpi-label">${escapeHTML(k.label)}</div></div>`).join('')}</div>`;
    }

    function lbWisherImgs(g, d) {
        return (g.wishers || []).slice(0, 3).map(sid => {
            const f = d.friendMap && d.friendMap[sid];
            if (!f || !f.avatar) return '';
            return `<img class="swe-lb-wisher" src="${escapeHTML(f.avatar)}" alt="${escapeHTML(f.name || '')}" title="${escapeHTML(f.name || '')}" loading="lazy" data-swe-onerror="self">`;
        }).join('');
    }

    function lbGameRow(g, i, d) {
        const rank = i + 1;
        const rankClass = rank <= 3 ? ' swe-lb-rank-top' : '';
        const wisherKey = (g.wishers || []).slice(0, 3).join(',');
        return `<a class="swe-lb-game" data-lb-key="${g.appid}" data-wishers="${escapeHTML(wisherKey)}" href="https://store.steampowered.com/app/${g.appid}" target="_blank" rel="noopener">
            <span class="swe-lb-rank${rankClass}">${rank}</span>
            ${getListImgHtml(g.appid, g.name)}
            <div class="swe-lb-game-info">
                <div class="swe-lb-game-name" title="${escapeHTML(g.name)}"><span data-swe-appid="${g.appid}">${escapeHTML(g.name)}</span></div>
                <div class="swe-lb-game-meta"><span class="swe-lb-wishers">${lbWisherImgs(g, d)}</span><span class="swe-lb-wish-count">${t('lbWishers', { n: g.count })}</span></div>
            </div>
        </a>`;
    }

    function lbFriendRow(f, i) {
        const rank = i + 1;
        return `<a class="swe-lb-friend" data-lb-key="${escapeHTML(f.steamid)}" href="https://steamcommunity.com/profiles/${escapeHTML(f.steamid)}" target="_blank" rel="noopener">
            <span class="swe-lb-rank">${rank}</span>
            ${f.avatar ? `<img class="swe-lb-avatar" src="${escapeHTML(f.avatar)}" alt="" loading="lazy" data-swe-onerror="self">` : `<span class="swe-lb-avatar swe-lb-avatar-empty"></span>`}
            <div class="swe-lb-friend-info">
                <div class="swe-lb-friend-name">${escapeHTML(f.name)}</div>
                <div class="swe-lb-friend-id">${escapeHTML(f.steamid)}</div>
            </div>
            <span class="swe-lb-count">${f.count}</span>
        </a>`;
    }

    function lbLiveBarHtml() {
        if (!lbState.loading) return '';
        const p = lbState.progress || { done: 0, total: 0 };
        const pct = p.total > 0 ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
        const label = p.total > 0 ? (p.done + ' / ' + p.total) : '';
        const text = (lbState.data && p.mode === 'incremental') ? t('lbUpdating') : t('lbLoading');
        return `<div class="swe-lb-live" id="swe-lb-live">
            <span class="swe-lb-live-text" id="swe-lb-live-text">${text}</span>
            <div class="swe-lb-progress swe-lb-progress-inline"><div class="swe-lb-progress-bar" id="swe-lb-progress-bar" style="width:${pct}%"></div></div>
            <span class="swe-lb-live-count" id="swe-lb-progress-text">${label}</span>
        </div>`;
    }

    function lbListInnerHtml(items, rowHtml) {
        if (items.length) return items.map(rowHtml).join('');
        if (lbState.loading) return `<div class="swe-lb-list-empty">${escapeHTML(t('lbPartialEmpty'))}</div>`;
        return '';
    }

    function lbFooterText(d) {
        if (!d || !d.updatedAt) return '';
        const isEn = locale === 'en';
        const timeStr = new Date(d.updatedAt).toLocaleString(isEn ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        return t('lbUpdated', { time: timeStr }) + ' · ' + t('lbCacheNote');
    }

    function lbRenderBodyHtml() {
        if (lbState.error === 'NO_KEY') {
            return `<div class="swe-lb-empty">
                <div class="swe-lb-empty-icon">${ICONS.trophy}</div>
                <div class="swe-lb-empty-text">${t('lbNoKey')}</div>
                <div class="swe-lb-empty-sub">${t('lbNoKeySub')}</div>
                <button class="swe-btn swe-btn-sm swe-btn-primary" id="swe-lb-goto-settings">${t('lbGotoSettings')}</button>
            </div>`;
        }
        if (lbState.error) {
            const msg = lbState.error === 'PRIVATE' ? t('lbPrivateErr') : (lbState.error === 'NO_STEAMID' ? t('lbNoSteamid') : lbState.error);
            return `<div class="swe-lb-empty">
                <div class="swe-lb-empty-icon">⚠</div>
                <div class="swe-lb-empty-text swe-lb-error">${t('lbError')}: ${escapeHTML(msg)}</div>
            </div>`;
        }
        const d = lbState.data;
        // 好友列表尚未返回时仍用整页加载；一旦有聚合结果就画出榜单
        if (!d) {
            const p = lbState.progress;
            const pct = p.total > 0 ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
            if (!lbState.loading) {
                return `<div class="swe-lb-empty"><div class="swe-lb-empty-icon">${ICONS.trophy}</div><div class="swe-lb-empty-text">${t('lbEmpty')}</div></div>`;
            }
            return `<div class="swe-lb-empty">
                <div class="swe-lb-empty-icon swe-ai-spin">${ICONS.refresh}</div>
                <div class="swe-lb-empty-text">${t('lbLoading')}</div>
                ${p.total > 0 ? `<div class="swe-lb-progress"><div class="swe-lb-progress-bar" style="width:${pct}%"></div></div><div class="swe-lb-empty-sub">${p.done} / ${p.total}</div>` : ''}
            </div>`;
        }
        if (!lbState.loading && d.totalFriends === 0) {
            return `<div class="swe-lb-empty"><div class="swe-lb-empty-icon">${ICONS.trophy}</div><div class="swe-lb-empty-text">${t('lbEmpty')}</div></div>`;
        }
        const topGames = d.games.slice(0, LB_TOP_N);
        const topFriends = d.friends.slice(0, LB_TOP_N);
        const footer = lbFooterText(d);
        return `<div class="swe-lb-inner">
            ${lbLiveBarHtml()}
            ${lbKpiRow(d)}
            ${!lbState.loading && d.coveredFriends < d.totalFriends ? `<div class="swe-lb-hint">${t('lbPrivateHint')}</div>` : ''}
            <div class="swe-lb-section">
                <div class="swe-lb-section-head">
                    <div class="swe-lb-section-title">${ICONS.trophy} ${t('lbHotTitle')}</div>
                    <div class="swe-lb-section-sub">${t('lbHotSub')}</div>
                </div>
                <div class="swe-lb-list" id="swe-lb-games">${lbListInnerHtml(topGames, (g, i) => lbGameRow(g, i, d))}</div>
            </div>
            <div class="swe-lb-section">
                <div class="swe-lb-section-head">
                    <div class="swe-lb-section-title">${ICONS.userCheck} ${t('lbFriendRankTitle')}</div>
                </div>
                <div class="swe-lb-list" id="swe-lb-friends">${lbListInnerHtml(topFriends, (f, i) => lbFriendRow(f, i))}</div>
            </div>
            ${footer ? `<div class="swe-lb-footer" id="swe-lb-footer">${footer}</div>` : ''}
        </div>`;
    }

    function lbPatchGameName(nameEl, g) {
        const cur = nameEl.textContent || '';
        const next = g.name || '';
        if (!next || next === cur) return;
        if (lbIsPlaceholderName(next, g.appid) && !lbIsPlaceholderName(cur, g.appid)) return;
        nameEl.textContent = next;
        const titleEl = nameEl.closest('.swe-lb-game-name');
        if (titleEl) titleEl.title = next;
    }

    function lbPatchGameRow(el, g, i, d) {
        const rank = i + 1;
        const rankEl = el.querySelector('.swe-lb-rank');
        if (rankEl) {
            if (rankEl.textContent !== String(rank)) rankEl.textContent = String(rank);
            rankEl.classList.toggle('swe-lb-rank-top', rank <= 3);
        }
        const countText = t('lbWishers', { n: g.count });
        const countEl = el.querySelector('.swe-lb-wish-count');
        if (countEl && countEl.textContent !== countText) countEl.textContent = countText;
        const wisherKey = (g.wishers || []).slice(0, 3).join(',');
        if (el.dataset.wishers !== wisherKey) {
            el.dataset.wishers = wisherKey;
            const box = el.querySelector('.swe-lb-wishers');
            if (box) box.innerHTML = lbWisherImgs(g, d);
        }
        const nameEl = el.querySelector('[data-swe-appid]');
        if (nameEl) lbPatchGameName(nameEl, g);
    }

    function lbPatchFriendRow(el, f, i) {
        const rankEl = el.querySelector('.swe-lb-rank');
        if (rankEl && rankEl.textContent !== String(i + 1)) rankEl.textContent = String(i + 1);
        const countEl = el.querySelector('.swe-lb-count');
        if (countEl && countEl.textContent !== String(f.count)) countEl.textContent = String(f.count);
    }

    // 按 key 复用已有行，只改名次 / 数量 / 顺序，避免封面每次进度都重新加载
    function lbSyncRows(container, items, keyFn, htmlFn, patchFn) {
        if (!container) return;
        if (!items.length) {
            if (lbState.loading) {
                if (!container.querySelector('.swe-lb-list-empty')) {
                    container.innerHTML = `<div class="swe-lb-list-empty">${escapeHTML(t('lbPartialEmpty'))}</div>`;
                }
            } else if (container.childElementCount) {
                container.innerHTML = '';
            }
            return;
        }
        const empty = container.querySelector('.swe-lb-list-empty');
        if (empty) empty.remove();
        const keep = new Set(items.map(item => String(keyFn(item))));
        Array.from(container.querySelectorAll('[data-lb-key]')).forEach(el => {
            if (!keep.has(el.getAttribute('data-lb-key'))) el.remove();
        });
        const map = new Map();
        container.querySelectorAll('[data-lb-key]').forEach(el => map.set(el.getAttribute('data-lb-key'), el));
        items.forEach((item, i) => {
            const key = String(keyFn(item));
            let el = map.get(key);
            if (!el) {
                const wrap = document.createElement('div');
                wrap.innerHTML = htmlFn(item, i);
                el = wrap.firstElementChild;
            } else if (patchFn) {
                patchFn(el, item, i);
            }
            if (el) container.appendChild(el);
        });
    }

    function lbHydrateGameNames(root) {
        if (!root) return;
        root.querySelectorAll('[data-swe-appid]').forEach(n => {
            if (n.dataset.lbNamed === '1') return;
            const id = n.getAttribute('data-swe-appid');
            const shown = n.textContent || '';
            if (lbIsPlaceholderName(shown, id)) loadGameZhName(n, id, shown);
            n.dataset.lbNamed = '1';
        });
    }

    function lbPatchKpis(d) {
        const map = { friends: d.totalFriends, covered: d.coveredFriends, games: d.totalGames, items: d.totalItems };
        Object.keys(map).forEach(key => {
            const el = document.querySelector('#swe-lb-body [data-lb-kpi="' + key + '"]');
            const text = String(map[key]);
            if (el && el.textContent !== text) el.textContent = text;
        });
    }

    function lbPatchLiveBar() {
        const live = document.getElementById('swe-lb-live');
        if (!lbState.loading) {
            if (live) live.remove();
            return;
        }
        if (!live) {
            lbUpdateBody();
            return 'rebuilt';
        }
        const p = lbState.progress || { done: 0, total: 0 };
        const pct = p.total > 0 ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
        const bar = document.getElementById('swe-lb-progress-bar');
        if (bar) bar.style.width = pct + '%';
        const text = document.getElementById('swe-lb-progress-text');
        if (text) text.textContent = p.total > 0 ? (p.done + ' / ' + p.total) : '';
        const label = document.getElementById('swe-lb-live-text');
        if (label) label.textContent = (lbState.data && p.mode === 'incremental') ? t('lbUpdating') : t('lbLoading');
    }

    function lbEnsureFooter(d) {
        const text = lbFooterText(d);
        let footer = document.getElementById('swe-lb-footer');
        if (!text) {
            if (footer) footer.remove();
            return;
        }
        if (!footer) {
            const inner = document.querySelector('#swe-lb-body .swe-lb-inner');
            if (!inner) return;
            footer = document.createElement('div');
            footer.id = 'swe-lb-footer';
            footer.className = 'swe-lb-footer';
            inner.appendChild(footer);
        }
        if (footer.textContent !== text) footer.textContent = text;
    }

    function lbPaint() {
        const body = document.getElementById('swe-lb-body');
        if (!body) return;
        if (lbState.dirty && !lbState.legacyPreview && lbState.store) {
            lbState.data = lbSnapshotFromStore(lbState.store, lbState.roster);
            lbState.dirty = false;
        }
        if (lbState.error) { lbUpdateBody(); return; }
        if (lbState.agg) lbState.data = lbBuildSnapshot(lbState.agg);
        if (!lbState.data || (!lbState.loading && lbState.data.totalFriends === 0)) { lbUpdateBody(); return; }
        if (!document.getElementById('swe-lb-games')) { lbUpdateBody(); return; }
        if (lbPatchLiveBar() === 'rebuilt') return;
        const d = lbState.data;
        lbPatchKpis(d);
        lbSyncRows(
            document.getElementById('swe-lb-games'),
            d.games.slice(0, LB_TOP_N),
            g => g.appid,
            (g, i) => lbGameRow(g, i, d),
            (el, g, i) => lbPatchGameRow(el, g, i, d)
        );
        lbSyncRows(
            document.getElementById('swe-lb-friends'),
            d.friends.slice(0, LB_TOP_N),
            f => f.steamid,
            (f, i) => lbFriendRow(f, i),
            (el, f, i) => lbPatchFriendRow(el, f, i)
        );
        lbHydrateGameNames(document.getElementById('swe-lb-games'));
        lbEnsureFooter(d);
        const btn = document.getElementById('swe-lb-refresh');
        if (btn) btn.disabled = !!lbState.loading;
    }

    function renderLeaderboard() {
        if (!lbState.data && !lbState.error) lbPreheatFromCache();
        if (lbState.agg && !lbState.error) lbState.data = lbBuildSnapshot(lbState.agg);
        return `<div class="swe-content swe-content-leaderboard">
            <div class="swe-lb-head">
                <div class="swe-section-title">${ICONS.trophy} ${t('lbTitle')}</div>
                <button class="swe-btn swe-btn-sm" id="swe-lb-refresh" ${lbState.loading ? 'disabled' : ''}>${ICONS.refresh} ${t('lbRefresh')}</button>
            </div>
            <div id="swe-lb-body">${lbRenderBodyHtml()}</div>
        </div>`;
    }

    function lbUpdateBody() {
        const el = document.getElementById('swe-lb-body');
        if (el) {
            el.innerHTML = lbRenderBodyHtml();
            lbHydrateGameNames(el);
            const goto = el.querySelector('#swe-lb-goto-settings');
            if (goto) goto.onclick = openSettings;
        }
        const btn = document.getElementById('swe-lb-refresh');
        if (btn) btn.disabled = !!lbState.loading;
    }

    function _lbBindEvents() {
        const refresh = document.getElementById('swe-lb-refresh');
        if (refresh) refresh.addEventListener('click', () => lbFetchData({ force: true }));
        const goto = document.getElementById('swe-lb-goto-settings');
        if (goto) goto.onclick = openSettings;
    }

    function _lbEnsureLoaded() {
        if (lbState.loading) {
            if (lbState.dirty && !lbState.legacyPreview && lbState.store) {
                lbState.data = lbSnapshotFromStore(lbState.store, lbState.roster);
                lbState.dirty = false;
            }
            lbUpdateBody();
            return;
        }
        if (!steamApiKey.get()) {
            if (!lbState.data) lbPreheatFromCache();
            if (!lbState.data) { lbState.error = 'NO_KEY'; lbUpdateBody(); return; }
            lbState.error = '';
            lbUpdateBody();
            return;
        }
        if (!lbState.data) lbPreheatFromCache();
        const syncedAt = lbState.store && lbState.store.syncedAt;
        const fresh = !lbState.legacyPreview && syncedAt && (Date.now() - syncedAt < LB_FRESH_MS);
        if (lbState.data && fresh) { lbUpdateBody(); return; }
        lbFetchData({ force: false });
        if (lbState.data) lbSchedulePaint();
        else lbUpdateBody();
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
            case 'leaderboard': html = renderLeaderboard(); break;
            case 'dynamics': html = renderDynamics(); break;
            case 'search-detail': html = renderSearchDetail(); break;
        }
        body.innerHTML = html;
        // v1.3.0：搜索详情视图渲染后绑定返回按钮 + 启动详情加载
        if (activeTab === 'search-detail') {
            _bindSearchDetailEvents();
            return;  // 搜索详情不需要执行下方的 tab 事件绑定
        }
        // v1.4.0：动态标签页——渲染加载状态后启动异步数据获取
        if (activeTab === 'dynamics') {
            _loadDynamicsData();
            return;
        }
        // v2.2.27：异步加载游戏中文名
        body.querySelectorAll('[data-swe-appid]').forEach(el => {
            loadGameZhName(el, el.getAttribute('data-swe-appid'), el.textContent);
        });
        bindTabEvents();
        // v1.4.8：排行榜页——懒加载数据后再绑定（NO_KEY 态的去配置按钮需先渲染）
        if (activeTab === 'leaderboard') {
            _lbEnsureLoaded();
            _lbBindEvents();
        }
        // v1.1.0：愿望单页渲染后异步填充价格历史徽章（不阻塞 UI）
        // v1.7.0: 富集中间态重渲跳过徽章填充，避免节流重渲反复触发可见区请求；终态渲染再填
        if (activeTab === 'wishlist' && !_enrichIntermediate) {
            enrichPriceHistoryForVisible().catch(e => console.warn('[SWE] price history enrich failed:', e));
            // v1.3.3：异步填充最后更新时间
            enrichUpdateInfoForVisible().catch(e => console.warn('[SWE] update info enrich failed:', e));
        }
        // v1.2.0：分析页渲染后绑定史低扫描按钮
        if (activeTab === 'analytics') {
            bindHistLowControls(document);
            if (!histLowAnalysis.loading && !histLowAnalysis.done && document.getElementById('swe-histlow-container')) {
                scanHistoricalLows('recent');
            }
        }
        // v1.19.0：标签视图 / 分析页按需补齐 Steam 社区标签（后台渐进，不阻塞渲染）
        if (state.items.length > 0 && ((activeTab === 'wishlist' && state.tagView) || activeTab === 'analytics')) {
            ensureTagData().catch(e => console.warn('[SWE] tag load failed:', e));
        }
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
        // v1.11.0：史低汇总条（概览页与愿望单页共用同一套 DOM）
        document.querySelectorAll('[data-hl-scan]').forEach(btn => {
            btn.addEventListener('click', () => { scanHistoricalLows(histLowAnalysis.scope || 'recent'); });
        });
        document.querySelectorAll('[data-hl-only]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.gameFilter = state.gameFilter === 'atlow' ? 'all' : 'atlow';
                // 概览页点「只看史低」要切到愿望单页才看得到筛选结果
                if (activeTab === 'wishlist') applyFilters();
                else switchTab('wishlist');
            });
        });
        // v1.12.0：一键加购史低项（真实写操作 → 内部有二次确认）
        document.querySelectorAll('[data-hl-cart]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled) return;
                addAtLowToCart().catch(e => {
                    console.error('[SWE] at-low cart error:', e);
                    toast(t('cartAddFail'), 'error');
                });
            });
        });
        // v1.17.0：复制决策卡（纯文本复制，无写操作）
        document.querySelectorAll('[data-hl-card]').forEach(btn => {
            btn.addEventListener('click', () => { copyDecisionCard(); });
        });
        // v1.14.0：被限流 / 超预算后手动「继续补充详情」
        document.querySelectorAll('[data-enrich-retry]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled) return;
                btn.disabled = true;
                retryBackgroundEnrich();
            });
        });
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.viewMode = btn.dataset.view;
                renderActiveTab();
            });
        });
        document.querySelectorAll('[data-rc-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                rcEnsureSetup();
                state.regionCmp.open = !state.regionCmp.open;
                renderActiveTab();
            });
        });
        document.querySelectorAll('[data-rc-cc]').forEach(btn => {
            btn.addEventListener('click', () => rcToggleCountry(btn.dataset.rcCc));
        });
        const rcHome = document.querySelector('[data-rc-home]');
        if (rcHome) rcHome.addEventListener('change', () => rcSetHome(rcHome.value));
        document.querySelectorAll('[data-rc-go]').forEach(btn => {
            btn.addEventListener('click', () => { rcRun(); });
        });
        // 「刷新数据」：无视 6 小时缓存整批重取（取错了 / 价格变了不用等缓存过期）
        document.querySelectorAll('[data-rc-refresh]').forEach(btn => {
            btn.addEventListener('click', () => { rcRun(true); });
        });
        document.querySelectorAll('[data-rc-itad]').forEach(btn => {
            btn.addEventListener('click', () => openSettings());
        });
        document.querySelectorAll('[data-rc-filter]').forEach(btn => {
            btn.addEventListener('click', () => rcSetFilter(btn.dataset.rcFilter));
        });
        // v1.1.1：类别视图开关
        document.querySelectorAll('[data-cat-view-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.categoryView = btn.dataset.catViewToggle === 'true';
                if (state.categoryView) {
                    // 开启时默认选中第一个类别
                    const catDist = computeCategoryDist();
                    if (catDist && catDist.hasCategories) {
                        state.categoryFilter = catDist.rows[0].id;
                    }
                    // v1.19.0：与标签视图互斥
                    state.tagView = false;
                    state.tagIds = [];
                    state.tagQuery = '';
                } else {
                    state.categoryFilter = null;
                }
                state.page = 1;
                applyFilters();
            });
        });
        // v1.19.0：分类标签视图开关
        document.querySelectorAll('[data-tag-view-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.tagView = btn.dataset.tagViewToggle === 'true';
                if (state.tagView) {
                    state.categoryView = false;
                    state.categoryFilter = null;
                } else {
                    state.tagIds = [];
                    state.tagQuery = '';
                }
                state.page = 1;
                applyFilters();
                if (state.tagView) ensureTagData().catch(e => console.warn('[SWE] tag load failed:', e));
            });
        });
        // v1.19.0：标签项点击——多选切换（'__all__' 清空选择）
        document.querySelectorAll('[data-tag-id]').forEach(item => {
            item.addEventListener('click', () => {
                const raw = item.dataset.tagId;
                if (raw === '__all__') {
                    state.tagIds = [];
                } else {
                    const id = Number(raw);
                    if (!Number.isInteger(id) || id <= 0) return;
                    const idx = state.tagIds.indexOf(id);
                    if (idx >= 0) state.tagIds.splice(idx, 1);
                    else state.tagIds.push(id);
                }
                state.page = 1;
                applyFilters();
            });
        });
        // v1.19.0：标签匹配模式（任一匹配 / 同时包含）
        document.querySelectorAll('[data-tag-match]').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.tagMatch === 'all' ? 'all' : 'any';
                if (state.tagMatchMode === mode) return;
                state.tagMatchMode = mode;
                state.page = 1;
                applyFilters();
            });
        });
        // v1.19.0：清空已选标签
        document.querySelectorAll('[data-tag-clear]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.tagIds = [];
                state.page = 1;
                applyFilters();
            });
        });
        // v1.19.0：标签搜索（就地显隐，不整页重渲，保住输入焦点）
        const tagSearchInput = document.querySelector('.swe-tag-search');
        if (tagSearchInput) {
            tagSearchInput.addEventListener('input', () => {
                const q = tagSearchInput.value.trim().toLowerCase();
                state.tagQuery = tagSearchInput.value;
                document.querySelectorAll('.swe-tag-item').forEach(el => {
                    const name = el.dataset.tagName || '';
                    el.style.display = (!q || name.includes(q)) ? '' : 'none';
                });
            });
        }
        // v1.19.0：重试失败的标签加载
        document.querySelectorAll('[data-tag-retry]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled) return;
                btn.disabled = true;
                ensureTagData(true).catch(e => console.warn('[SWE] tag retry failed:', e));
            });
        });
        // v1.1.1：类别项点击——切换筛选
        document.querySelectorAll('[data-cat-id]').forEach(item => {
            item.addEventListener('click', () => {
                state.categoryFilter = item.dataset.catId;
                state.page = 1;
                applyFilters();
            });
        });
        const prevBtn = document.getElementById('swe-prev-page');
        if (prevBtn) prevBtn.addEventListener('click', () => { if (state.page > 1) { state.page--; renderActiveTab(); } });
        const nextBtn = document.getElementById('swe-next-page');
        if (nextBtn) nextBtn.addEventListener('click', () => { state.page++; renderActiveTab(); });

        // v1.1.0：工具栏快速分页按钮
        document.querySelectorAll('.swe-quick-page, .swe-quick-nav').forEach(btn => {
            if (btn.disabled) return;
            btn.addEventListener('click', () => {
                const p = parseInt(btn.dataset.quickPage, 10);
                if (!isNaN(p) && p >= 1) { state.page = p; renderActiveTab(); }
            });
        });

        // 趋势页：切换按钮
        document.querySelectorAll('[data-trend-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                trendMode = btn.dataset.trendMode;
                renderActiveTab();
            });
        });

        // 分析页：AI 犀利点评触发按钮
        bindAiEvents();

        // 趋势页：热力图默认滚动到最右侧，直接展示最新数据
        const scrollHmRight = () => requestAnimationFrame(() => {
            const s = document.querySelector('.swe-heatmap-scroll');
            if (s) s.scrollLeft = s.scrollWidth;
        });
        // 趋势页：热力图年份选择器——点击切换单年/全部视图（视图 HTML 已预计算）
        const hmFilter = document.querySelector('.swe-hm-year-filter');
        const hmBody = document.querySelector('.swe-heatmap-body');
        if (hmFilter && hmBody) {
            hmFilter.addEventListener('click', e => {
                const btn = e.target.closest('.swe-hm-year-btn');
                if (!btn || !heatmapViews) return;
                const view = heatmapViews[btn.dataset.year];
                if (!view) return;
                hmFilter.querySelectorAll('.swe-hm-year-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                hmBody.innerHTML = view;
                scrollHmRight();
            });
        }
        scrollHmRight();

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

        // v1.1.0：仅显示已拥有 筛选开关
        document.querySelectorAll('[data-owned-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.onlyOwned = btn.dataset.ownedToggle === 'true';
                applyFilters();
            });
        });

        // v1.1.0：批量管理模式开关
        document.querySelectorAll('[data-batch-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.batchMode = btn.dataset.batchToggle === 'true';
                if (!state.batchMode) state.batchSelected = new Set();
                renderActiveTab();
            });
        });

        // v1.1.0：退出批量管理
        document.querySelectorAll('[data-batch-exit]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.batchMode = false;
                state.batchSelected = new Set();
                renderActiveTab();
            });
        });

        // v1.1.0：全选 / 取消全选（基于当前筛选结果）
        document.querySelectorAll('[data-batch-select-all]').forEach(btn => {
            btn.addEventListener('click', () => {
                const selectAll = btn.dataset.batchSelectAll === 'true';
                if (selectAll) {
                    state.filtered.forEach(it => state.batchSelected.add(String(it.appId)));
                } else {
                    state.filtered.forEach(it => state.batchSelected.delete(String(it.appId)));
                }
                renderActiveTab();
            });
        });

        // v1.1.0：移除选中（触发确认面板 + 批量移除流程）
        document.querySelectorAll('[data-batch-remove]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled || state.batchRemoving) return;
                performBatchRemove().catch(e => {
                    console.error('[SWE] batch remove error:', e);
                    toast(t('batchRemoveSingleFail'), 'error');
                });
            });
        });

        // v1.6.0：一键移除已在库（核对拥有状态 → 自动选中已拥有 → 复用批量移除确认链路）
        document.querySelectorAll('[data-remove-owned]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled || state.batchRemoving || state.ownershipChecking) return;
                removeOwnedQuick().catch(e => {
                    console.error('[SWE] remove owned error:', e);
                    toast(t('batchRemoveSingleFail'), 'error');
                });
            });
        });

        // v1.4.28：批量加入购物车 / 批量暂存（与「Steam 购物车增强」SCE 共用暂存箱）
        document.querySelectorAll('[data-batch-cart-add]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled || state.batchWorking) return;
                cartBatchAction('add').catch(e => {
                    console.error('[SWE] batch cart add error:', e);
                    toast(t('cartAddFail'), 'error');
                });
            });
        });
        document.querySelectorAll('[data-batch-cart-shelve]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.disabled || state.batchWorking) return;
                cartBatchAction('shelve').catch(e => {
                    console.error('[SWE] batch shelve error:', e);
                    toast(t('cartAddFail'), 'error');
                });
            });
        });

        // v1.4.28：单项「加入购物车 / 加入暂存箱」按钮
        cartBindEvents();

        // v1.9.0：外链 chip 点击不冒泡到卡片（否则批量模式下会被下面的「选中」逻辑劫持，跳转失效）
        document.querySelectorAll('.swe-game-chip').forEach(a => {
            a.addEventListener('click', e => e.stopPropagation());
        });

        // v1.1.0：批量模式下点击卡片/列表项切换选中（拦截默认跳转）
        document.querySelectorAll('.swe-game-card[data-appid], .swe-cover-card[data-appid], .swe-list-item[data-appid]').forEach(el => {
            el.addEventListener('click', e => {
                if (!state.batchMode) return;
                e.preventDefault();
                e.stopPropagation();
                const id = String(el.dataset.appid);
                if (state.batchSelected.has(id)) state.batchSelected.delete(id);
                else state.batchSelected.add(id);
                // 局部更新类名，避免整页重渲染打断交互
                el.classList.toggle('swe-batch-selected', state.batchSelected.has(id));
                // 更新批量工具栏的计数与全选状态
                const tb = document.querySelector('.swe-batch-toolbar');
                if (tb) {
                    const allIds = state.filtered.map(it => String(it.appId));
                    const allSelected = allIds.length > 0 && allIds.every(x => state.batchSelected.has(x));
                    const countEl = tb.querySelector('.swe-batch-count');
                    if (countEl) countEl.textContent = t('batchSelectedCount', { count: state.batchSelected.size });
                    const allBtn = tb.querySelector('[data-batch-select-all]');
                    if (allBtn) {
                        allBtn.dataset.batchSelectAll = String(!allSelected);
                        allBtn.innerHTML = allSelected ? ICONS.checkDouble + ' ' + t('unselectAll') : ICONS.checkSquare + ' ' + t('selectAll');
                    }
                    const rmBtn = tb.querySelector('[data-batch-remove]');
                    if (rmBtn) rmBtn.disabled = state.batchSelected.size === 0;
                }
            });
        });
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
        a.setAttribute('data-swe-plugin-ui', '1');
        a.href = url; a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), CONFIG.BLOB_CLEANUP);
    }

    // ============================================================
    //  v1.5.0 愿望单管理（独立入口：工具栏「管理」按钮，替代 v1.4.7 截图功能）
    //  参考 MaMihLaPiNaTaPaI0/TM-JB Steam-yijian-yichu（HCLonely 原作 v0.7.8）：
    //  批量移除愿望单 / 批量取关游戏 / 批量取关鉴赏家。
    //  差异：不照抄参考脚本的 4 并发裸跑与重试，复用本脚本 runWorkerPool +
    //  steamRateReserve（1s 间隔）；不引入手动 SteamID（移除仅对本人愿望单生效）。
    // ============================================================
    const _MANAGE_SECTIONS = [
        { key: 'wish', icon: ICONS.trash, titleKey: 'manageWishSection', descKey: 'manageWishDesc' },
        { key: 'follow', icon: ICONS.heart, titleKey: 'manageFollowSection', descKey: 'manageFollowDesc' },
        { key: 'curator', icon: ICONS.userCheck, titleKey: 'manageCuratorSection', descKey: 'manageCuratorDesc' },
    ];
    const _manageState = {}; // key → { list:[{id,name}], selected:Set, busy:bool, loading:bool }
    _MANAGE_SECTIONS.forEach(s => { _manageState[s.key] = { list: [], selected: new Set(), busy: false, loading: false }; });
    let _manageModal = null;
    let _mgConfirmModal = null;

    function escapeManageHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    // 一次 dynamicstore/userdata 同时服务两个区块：rgFollowedApps（appid 数组）+ rgCurators（对象 map，键值带 clanid）
    async function fetchManageUserData() {
        const data = await gmFetch('https://store.steampowered.com/dynamicstore/userdata/', 'json');
        if (!data || typeof data !== 'object') throw new Error('userdata empty');
        const followedIds = Array.isArray(data.rgFollowedApps) ? data.rgFollowedApps.map(String) : [];
        const curRaw = data.rgCurators || {};
        const curators = Array.isArray(curRaw)
            ? curRaw.filter(c => c && c.clanid).map(c => ({ id: String(c.clanid), name: c.name || String(c.clanid) }))
            : Object.values(curRaw).filter(c => c && c.clanid).map(c => ({ id: String(c.clanid), name: c.name || String(c.clanid) }));
        return { followedIds, curators };
    }

    // 取关游戏：POST steamcommunity.com/app/{appid}/stopfollowing，body 仅 sessionid；
    // 成功响应体为 'null' 或 'true'（与参考脚本实测口径一致）
    async function unfollowGame(appId) {
        const sessionid = getSessionId();
        if (!sessionid) throw new Error('sessionid unavailable');
        const resp = await gmPostForm('https://steamcommunity.com/app/' + encodeURIComponent(appId) + '/stopfollowing', { sessionid });
        const text = (resp.responseText || '').trim();
        if (text !== 'null' && text !== 'true') throw new Error('unfollow failed');
        return true;
    }

    // 取关鉴赏家：POST store.../curators/ajaxfollow，body clanid + sessionid + follow=0；
    // 成功形态三选一：{success:{success:1}} / success===1 / success===true
    async function unfollowCurator(clanid) {
        const sessionid = getSessionId();
        if (!sessionid) throw new Error('sessionid unavailable');
        const resp = await gmPostForm('https://store.steampowered.com/curators/ajaxfollow', { clanid: String(clanid), sessionid, follow: '0' });
        let ok = false;
        try {
            const j = JSON.parse(resp.responseText);
            ok = !!(j && ((j.success && j.success.success === 1) || j.success === 1 || j.success === true));
        } catch (e) { /* 非 JSON 视为失败 */ }
        if (!ok) throw new Error('unfollow curator failed');
        return true;
    }

    // 愿望单区块执行成功后：同步 state.items / 搜索索引 / 统计（与 performBatchRemove 同一链路）
    function syncWishlistRemoval(okIds) {
        if (!okIds.length) return;
        const okSet = new Set(okIds.map(String));
        state.items = state.items.filter(it => !okSet.has(String(it.appId)));
        state.batchSelected = new Set([...state.batchSelected].filter(id => !okSet.has(String(id))));
        markSearchIndexDirty();
        invalidateStats();
        applyFilters();
    }

    function renderManageListHtml(sec) {
        const st = _manageState[sec];
        if (st.loading) return `<div class="swe-mg-empty">${escapeManageHtml(t('manageLoading'))}</div>`;
        if (!st.list.length) return `<div class="swe-mg-empty">${escapeManageHtml(t('manageEmptyList'))}</div>`;
        return st.list.map(it => `<label class="swe-mg-item"><input type="checkbox" data-mg-sec="${sec}" data-mg-id="${escapeManageHtml(it.id)}" ${st.selected.has(String(it.id)) ? 'checked' : ''}><span class="swe-mg-name" title="${escapeManageHtml(it.name)}">${escapeManageHtml(it.name)}</span><span class="swe-mg-id">#${escapeManageHtml(it.id)}</span></label>`).join('');
    }

    function renderManageSection(sec) {
        const conf = _MANAGE_SECTIONS.find(s => s.key === sec);
        const st = _manageState[sec];
        return `<div class="swe-mg-sec" data-mg-section="${sec}">
            <div class="swe-mg-sec-title">${conf.icon} ${escapeManageHtml(t(conf.titleKey))}</div>
            <div class="swe-mg-sec-desc">${escapeManageHtml(t(conf.descKey))}</div>
            <div class="swe-mg-list" id="swe-mg-list-${sec}">${renderManageListHtml(sec)}</div>
            <div class="swe-mg-bar">
                <button class="swe-btn swe-btn-sm" data-mg-load="${sec}">${ICONS.refresh} ${escapeManageHtml(t('manageLoadList'))}</button>
                <button class="swe-btn swe-btn-sm" data-mg-all="${sec}" ${st.list.length ? '' : 'disabled'}>${escapeManageHtml(t('manageSelectAll'))}</button>
                <button class="swe-btn swe-btn-sm" data-mg-invert="${sec}" ${st.list.length ? '' : 'disabled'}>${escapeManageHtml(t('manageInvert'))}</button>
                <button class="swe-btn swe-btn-sm swe-btn-danger" data-mg-run="${sec}" ${st.selected.size ? '' : 'disabled'} ${st.busy ? 'disabled' : ''}>${ICONS.trash} ${escapeManageHtml(t('manageRun'))}</button>
                <span class="swe-mg-count" id="swe-mg-count-${sec}">${escapeManageHtml(t('manageSelectedN', { n: st.selected.size }))}</span>
                <span class="swe-mg-prog" id="swe-mg-prog-${sec}"></span>
            </div>
        </div>`;
    }

    function rerenderManageSection(sec) {
        if (!_manageModal) return;
        const host = _manageModal.querySelector(`[data-mg-section="${sec}"]`);
        if (!host) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = renderManageSection(sec);
        host.replaceWith(tmp.firstElementChild);
    }

    function openManagePanel() {
        if (_manageModal) { _manageModal.remove(); _manageModal = null; }
        // 愿望单区块直接吃当前已加载的 state.items（零请求）；另两区块按需加载
        const wishItems = (state.items || []).map(it => ({ id: String(it.appId), name: it.name || ('App ' + it.appId) }));
        _manageState.wish.list = wishItems;
        _manageState.wish.selected = new Set();
        _manageState.follow.list = [];
        _manageState.follow.selected = new Set();
        _manageState.curator.list = [];
        _manageState.curator.selected = new Set();

        const modal = document.createElement('div');
        modal.setAttribute('data-swe-plugin-ui', '1');
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:99999;display:flex;align-items:center;justify-content:center;';
        modal.innerHTML = `<div class="swe-mg-wrap">
            <div class="swe-mg-head">${ICONS.trash}<span class="swe-mg-title">${escapeManageHtml(t('manageTitle'))}</span>
                <button class="swe-btn swe-btn-sm swe-mg-close" id="swe-mg-close">${escapeManageHtml(t('closeBtn'))}</button>
            </div>
            ${_MANAGE_SECTIONS.map(s => renderManageSection(s.key)).join('')}
        </div>`;
        document.body.appendChild(modal);
        _manageModal = modal;

        modal.querySelector('#swe-mg-close').addEventListener('click', () => { if (_anyManageBusy()) return; modal.remove(); _manageModal = null; });
        modal.addEventListener('click', e => {
            if (e.target !== modal || _anyManageBusy()) return;
            modal.remove(); _manageModal = null;
        });
        modal.addEventListener('change', e => {
            const cb = e.target.closest('input[data-mg-sec]');
            if (!cb) return;
            const st = _manageState[cb.getAttribute('data-mg-sec')];
            const id = String(cb.getAttribute('data-mg-id'));
            if (cb.checked) st.selected.add(id); else st.selected.delete(id);
            const cnt = _manageModal && _manageModal.querySelector(`#swe-mg-count-${cb.getAttribute('data-mg-sec')}`);
            if (cnt) cnt.textContent = t('manageSelectedN', { n: st.selected.size });
            const runBtn = _manageModal && _manageModal.querySelector(`[data-mg-run="${cb.getAttribute('data-mg-sec')}"]`);
            if (runBtn) runBtn.disabled = st.selected.size === 0 || st.busy;
        });
        modal.addEventListener('click', e => {
            const loadBtn = e.target.closest('[data-mg-load]');
            if (loadBtn) { manageLoadSection(loadBtn.getAttribute('data-mg-load')); return; }
            const allBtn = e.target.closest('[data-mg-all]');
            if (allBtn) {
                const st = _manageState[allBtn.getAttribute('data-mg-all')];
                st.selected = new Set(st.list.map(it => String(it.id)));
                rerenderManageSection(allBtn.getAttribute('data-mg-all'));
                return;
            }
            const invBtn = e.target.closest('[data-mg-invert]');
            if (invBtn) {
                const st = _manageState[invBtn.getAttribute('data-mg-invert')];
                const next = new Set();
                st.list.forEach(it => { const id = String(it.id); if (!st.selected.has(id)) next.add(id); });
                st.selected = next;
                rerenderManageSection(invBtn.getAttribute('data-mg-invert'));
                return;
            }
            const runBtn = e.target.closest('[data-mg-run]');
            if (runBtn) manageRunSection(runBtn.getAttribute('data-mg-run'));
        });
    }

    function _anyManageBusy() { return _MANAGE_SECTIONS.some(s => _manageState[s.key].busy || _manageState[s.key].loading); }

    async function manageLoadSection(sec) {
        const st = _manageState[sec];
        if (st.loading || st.busy) return;
        if (sec === 'wish') {
            if (!state.items || !state.items.length) { toast(t('rcNeedItems'), 'info'); return; }
            st.list = state.items.map(it => ({ id: String(it.appId), name: it.name || ('App ' + it.appId) }));
            st.selected = new Set();
            rerenderManageSection(sec);
            return;
        }
        st.loading = true;
        st.list = [];
        st.selected = new Set();
        rerenderManageSection(sec);
        try {
            const { followedIds, curators } = await fetchManageUserData();
            if (sec === 'curator') {
                st.list = curators;
            } else {
                // 已关注游戏只有 appid：GetItems 批量补名（lbFetchGameNames，50/批 + 全局限速），失败退回 "App {id}"
                const names = await lbFetchGameNames(followedIds).catch(() => ({}));
                st.list = followedIds.map(id => ({ id, name: names[id] || names[Number(id)] || ('App ' + id) }));
            }
        } catch (e) {
            console.warn('[SWE] manage list failed:', e.message);
            toast(t('manageLoadFail', { msg: e.message || e }), 'error');
        } finally {
            st.loading = false;
            rerenderManageSection(sec);
        }
    }

    // 通用二次确认弹窗（含进度位）：返回 { confirmed, setProgress, close }
    function showManageConfirm(actionName, targets) {
        return new Promise(resolve => {
            const modal = document.createElement('div');
            modal.setAttribute('data-swe-plugin-ui', '1');
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:100000;display:flex;align-items:center;justify-content:center;';
            const listHtml = targets.slice(0, 60).map(tg => `<div class="swe-batch-confirm-item"><span class="swe-bci-name">${escapeManageHtml(tg.name)}</span><span class="swe-bci-id">#${escapeManageHtml(tg.id)}</span></div>`).join('')
                + (targets.length > 60 ? `<div class="swe-batch-confirm-item">… +${targets.length - 60}</div>` : '');
            modal.innerHTML = `<div style="background:var(--swe-bg-solid);border:1px solid rgba(248,113,113,0.3);border-radius:var(--swe-radius);padding:22px 26px;width:92%;max-width:440px;box-shadow:var(--swe-shadow)">
                <div style="font-size:14px;font-weight:700;color:#f87171;margin-bottom:4px;display:flex;align-items:center;gap:6px">${ICONS.trash} ${escapeManageHtml(t('manageConfirmTitle', { action: actionName }))}
                    <button id="swe-mg-confirm-x" class="swe-btn swe-btn-sm swe-mg-close" title="${escapeManageHtml(t('closeBtn'))} (Esc)">${escapeManageHtml(t('closeBtn'))}</button></div>
                <div style="font-size:12px;color:var(--swe-text-2);line-height:1.6">${escapeManageHtml(t('manageConfirmBody', { n: targets.length }))}</div>
                <div class="swe-batch-confirm-list">${listHtml}</div>
                <div class="swe-batch-progress" id="swe-mg-confirm-progress" style="display:none"></div>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px">
                    <button id="swe-mg-confirm-cancel" class="swe-btn" style="background:rgba(255,255,255,0.06)">${escapeManageHtml(t('manageCancel'))}</button>
                    <button id="swe-mg-confirm-ok" class="swe-btn swe-btn-danger">${escapeManageHtml(t('manageRunNow'))} (${targets.length})</button>
                </div></div>`;
            document.body.appendChild(modal);
            _mgConfirmModal = modal;
            const finish = v => { document.removeEventListener('keydown', onKey, true); modal.remove(); _mgConfirmModal = null; resolve(v); };
            // v1.7.2: Esc 关闭（capture 拦截，避免连带关掉底层管理面板）；X / 取消 / 点遮罩同出口
            const onKey = e => { if (e.key !== 'Escape') return; e.stopPropagation(); e.preventDefault(); finish(null); };
            document.addEventListener('keydown', onKey, true);
            modal.querySelector('#swe-mg-confirm-x').addEventListener('click', () => finish(null));
            modal.querySelector('#swe-mg-confirm-cancel').addEventListener('click', () => finish(null));
            modal.addEventListener('click', e => { if (e.target === modal) finish(null); });
            modal.querySelector('#swe-mg-confirm-ok').addEventListener('click', () => {
                modal.querySelector('#swe-mg-confirm-ok').disabled = true;
                modal.querySelector('#swe-mg-confirm-cancel').disabled = true;
                modal.querySelector('#swe-mg-confirm-progress').style.display = 'block';
                resolve({
                    setProgress: (done, total, failed) => {
                        const el = modal.querySelector('#swe-mg-confirm-progress');
                        if (el) el.textContent = `${done}/${total}` + (failed > 0 ? ` · ${t('batchRemoveFailed', { failed })}` : '');
                    },
                    close: () => { document.removeEventListener('keydown', onKey, true); modal.remove(); _mgConfirmModal = null; },
                });
            });
        });
    }

    async function manageRunSection(sec) {
        const st = _manageState[sec];
        if (!st || st.busy || st.loading) return;
        const targets = st.list.filter(it => st.selected.has(String(it.id)));
        if (!targets.length) { toast(t('manageNothing'), 'info'); return; }
        const conf = _MANAGE_SECTIONS.find(s => s.key === sec);
        const actionName = t(conf.titleKey);
        const sessionid = getSessionId();
        if (!sessionid) { toast(t('manageLoadFail', { msg: 'sessionid unavailable' }), 'error'); return; }

        const confirmed = await showManageConfirm(actionName, targets);
        if (!confirmed) return;

        st.busy = true;
        const runBtn = _manageModal && _manageModal.querySelector(`[data-mg-run="${sec}"]`);
        if (runBtn) runBtn.disabled = true;
        let done = 0, failed = 0;
        let firstErr = '';   // v1.7.2: 首条失败原因外显
        const okIds = [];
        await runWorkerPool(targets, CONFIG.STEAM_WORKERS, async (tg) => {
            try {
                await steamRateReserve(); // 预留位限速（Steam API 1s 间隔）
                if (sec === 'wish') {
                    await removeFromWishlist(tg.id);
                    okIds.push(tg.id);
                } else if (sec === 'follow') {
                    await unfollowGame(tg.id);
                    okIds.push(tg.id);
                } else {
                    await unfollowCurator(tg.id);
                    okIds.push(tg.id);
                }
            } catch (e) { failed++; if (!firstErr) firstErr = (e && e.message) ? e.message : String(e); }
            done++;
            confirmed.setProgress(done, targets.length, failed);
        });
        confirmed.close();
        st.busy = false;
        // 成功项从区块列表与选中集中移除；愿望单区块同步主数据链路
        if (okIds.length) {
            const okSet = new Set(okIds.map(String));
            st.list = st.list.filter(it => !okSet.has(String(it.id)));
            st.selected = new Set([...st.selected].filter(id => !okSet.has(String(id))));
            if (sec === 'wish') syncWishlistRemoval(okIds);
        }
        rerenderManageSection(sec);
        const errSuffix = (failed > 0 && firstErr) ? '（' + firstErr + '）' : '';
        if (okIds.length) toast(t('manageDoneOk', { action: actionName, ok: okIds.length, fail: failed }) + errSuffix, failed > 0 ? 'info' : 'success');
        else if (failed > 0) toast(t('manageDoneOk', { action: actionName, ok: 0, fail: failed }) + errSuffix, 'error');
    }


    // ============================================================
    //  面板 UI 构建
    // ============================================================
    function buildPanel() {
        if (!document.body) return;
        if (sweUiReady && sweFabEl && swePanelEl) return;
        if (sweMounting) return;
        sweMounting = true;
        try {
        // v1.4.31 修复「双展开按钮」：按 id 清掉文档里所有旧节点，
        // 不只是本闭包跟踪的那对——重注入/上次挂载失败留下的孤儿节点也要清。
        document.querySelectorAll('#swe-fab, #swe-panel').forEach(el => {
            try { el.remove(); } catch (e) { /* ignore */ }
        });
        sweFabEl = null;
        swePanelEl = null;
        sweUiReady = false;

        const fab = document.createElement('button');
        fab.id = 'swe-fab';
        fab.setAttribute('data-swe-plugin-ui', '1');
        fab.className = '';
        fab.setAttribute('aria-label', t('tabWishlist'));
        fab.setAttribute('aria-expanded', 'false');
        fab.title = t('tabWishlist');
        sweFabEl = fab;
        document.body.appendChild(fab);
        fab.addEventListener('click', togglePanel);

        const panel = document.createElement('div');
        panel.id = 'swe-panel';
        panel.setAttribute('data-swe-plugin-ui', '1');
        panel.className = '';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', t('tabWishlist'));
        panel.innerHTML = `
            <div class="swe-header">
                <div class="swe-title">
                    <span class="swe-title-text">Steam ${t('tabWishlist')}</span>
                    <span class="swe-title-badge">v${_v}</span>
                </div>
                <div class="swe-global-search" id="swe-global-search">
                    <span class="swe-gs-icon">${ICONS.search}</span>
                    <input type="text" id="swe-global-search-input" placeholder="${t('gsPlaceholder')}" autocomplete="off" spellcheck="false">
                    <span class="swe-gs-clear" id="swe-gs-clear">${ICONS.close}</span>
                    <div class="swe-gs-pop" id="swe-gs-pop"></div>
                </div>
                <div class="swe-header-actions">
                    <button class="swe-icon-btn" id="swe-manage-btn" title="${t('manageBtn')}" aria-label="${t('manageBtn')}">${ICONS.trash}</button>
                    <button class="swe-icon-btn" id="swe-load-btn" title="${t('loadAll')}" aria-label="${t('loadAll')}">${ICONS.refresh}</button>
                    <div class="swe-export-wrap" id="swe-export-wrap">
                        <button class="swe-icon-btn" id="swe-export-btn" title="${t('exportBtn')}" aria-label="${t('exportBtn')}">${ICONS.download}</button>
                        <div class="swe-export-pop" id="swe-export-pop">
                            <div class="swe-export-opt" data-action="json">${ICONS.download} <span>${t('exportJsonOpt')}</span></div>
                            <div class="swe-export-opt" data-action="csv">${ICONS.barChart} <span>${t('exportCsvOpt')}</span></div>
                        </div>
                    </div>
                    <button class="swe-icon-btn" id="swe-settings-btn" title="${t('settingsTitle')}" aria-label="${t('settingsTitle')}">${ICONS.settings}</button>
                    <button class="swe-icon-btn" id="swe-close-btn" title="${t('closeBtn')}" aria-label="${t('closeBtn')}">${ICONS.close}</button>
                </div>
            </div>
            <div class="swe-tabs" role="tablist">
                <button class="swe-tab ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview" role="tab" aria-selected="${activeTab === 'overview'}">${ICONS.dashboard} ${t('tabOverview')}</button>
                <button class="swe-tab ${activeTab === 'wishlist' ? 'active' : ''}" data-tab="wishlist" role="tab" aria-selected="${activeTab === 'wishlist'}">${ICONS.grid} ${t('tabWishlist')}</button>
                <button class="swe-tab ${activeTab === 'analytics' ? 'active' : ''}" data-tab="analytics" role="tab" aria-selected="${activeTab === 'analytics'}">${ICONS.barChart} ${t('tabAnalytics')}</button>
                <button class="swe-tab ${activeTab === 'trends' ? 'active' : ''}" data-tab="trends" role="tab" aria-selected="${activeTab === 'trends'}">${ICONS.trend} ${t('tabTrends')}</button>
                <button class="swe-tab ${activeTab === 'leaderboard' ? 'active' : ''}" data-tab="leaderboard" role="tab" aria-selected="${activeTab === 'leaderboard'}">${ICONS.trophy} ${t('tabLeaderboard')}</button>
                <button class="swe-tab ${activeTab === 'dynamics' ? 'active' : ''}" data-tab="dynamics" role="tab" aria-selected="${activeTab === 'dynamics'}">${ICONS.megaphone} ${t('tabDynamics')}</button>
            </div>
            <div class="swe-body" id="swe-body"></div>
            <div class="swe-progress-overlay" id="swe-progress-overlay">
                <div class="swe-progress-head">
                    <div class="swe-progress-text" id="swe-progress-text"></div>
                    <span class="swe-progress-count" id="swe-progress-count"></span>
                    <button class="swe-progress-cancel" id="swe-progress-cancel" type="button">${t('loadCancel')}</button>
                </div>
                <div class="swe-progress-bar"><div class="swe-progress-fill" id="swe-progress-fill" style="width:0%"></div></div>
            </div>
        `;
        swePanelEl = panel;
        document.body.appendChild(panel);

        document.getElementById('swe-load-btn').addEventListener('click', loadAllWishlist);
        // v1.10.0：取消加载按钮 + 折扣倒计时定时刷新（60s，只改文本不重渲）
        const progressCancelBtn = document.getElementById('swe-progress-cancel');
        if (progressCancelBtn) progressCancelBtn.addEventListener('click', requestStopLoading);
        startDiscountEndTicker();
        // v1.5.0: 愿望单管理（独立入口，替代 v1.4.7 截图按钮）
        document.getElementById('swe-manage-btn').addEventListener('click', openManagePanel);
        // v1.3.1: 导出下拉菜单
        const exportBtn = document.getElementById('swe-export-btn');
        const exportPop = document.getElementById('swe-export-pop');
        const exportWrap = document.getElementById('swe-export-wrap');
        if (exportBtn && exportPop) {
            exportBtn.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                exportPop.classList.toggle('show');
            });
            exportPop.querySelectorAll('.swe-export-opt').forEach(opt => {
                opt.addEventListener('click', (e) => {
                    e.preventDefault(); e.stopPropagation();
                    exportPop.classList.remove('show');
                    if (opt.dataset.action === 'json') exportJSON();
                    else if (opt.dataset.action === 'csv') exportCSV();
                });
            });
            // 点击外部关闭导出下拉
            document.addEventListener('mousedown', (e) => {
                if (exportWrap && !exportWrap.contains(e.target)) exportPop.classList.remove('show');
            }, true);
        }
        document.getElementById('swe-settings-btn').addEventListener('click', openSettings);
        document.getElementById('swe-close-btn').addEventListener('click', togglePanel);

        document.querySelectorAll('.swe-tab').forEach(tab => {
            tab.addEventListener('click', () => switchTab(tab.dataset.tab));
        });

        renderActiveTab();
        updateLoadBtn();

        // 绑定图片错误事件委托（封面 fallback 链处理）
        bindImgErrorHandler();

        // v1.3.0：绑定全局搜索事件
        bindGlobalSearchEvents();

        // v2.3.26: 在导航栏"客服"右侧添加"游戏库"菜单入口
        addGameLibraryNavEntry();
        sweUiReady = true;
        } catch (e) {
            sweUiReady = false;
            console.warn('[SWE] 面板构建失败:', e);
        } finally {
            sweMounting = false;
        }
    }

    // 愿望单是 React 页，首屏常在脚本挂上按钮之后整段替换 body。
    // 只挂一次就会丢；这里把同一对节点重新插回去，点击监听还在。
    function ensurePanelMounted() {
        // v1.4.31 性能修复：hydration 完成前禁止挂载，避免 React #418 整树重渲染
        if (!sweMountAllowed) return false;
        const body = document.body;
        if (!body || sweMounting) return false;
        if (!sweUiReady || !sweFabEl || !swePanelEl) buildPanel();
        // v1.4.31 修复「双展开按钮」：清掉非本实例跟踪的同 id 重复节点，
        // 否则 togglePanel 只移动第一个 FAB，原位会残留第二个展开按钮。
        document.querySelectorAll('#swe-fab').forEach(el => { if (el !== sweFabEl) el.remove(); });
        document.querySelectorAll('#swe-panel').forEach(el => { if (el !== swePanelEl) el.remove(); });
        if (sweFabEl && !sweFabEl.isConnected) body.appendChild(sweFabEl);
        if (swePanelEl && !swePanelEl.isConnected) body.appendChild(swePanelEl);
        return !!(sweUiReady && sweFabEl && sweFabEl.isConnected && swePanelEl && swePanelEl.isConnected);
    }

    // v1.4.31 性能修复：等待 Steam SSR hydration 完成再放行挂载。
    // window.SSR.hydrated 是 Steam 官方的 hydration 完成标志（React 19 整文档 hydration）。
    // 非 SSR 页（无 window.SSR）直接放行；SSR 页 15s 仍未 hydrated 也放行兜底
    //（此时 React 多半已报错回退客户端渲染，挂载不再引发 hydration 失配）。
    function sweWaitHydration(cb) {
        let ssr = null;
        try { ssr = _sweWin && _sweWin.SSR; } catch (e) { /* ignore */ }
        if (!ssr || typeof ssr.hydrated !== 'boolean' || ssr.hydrated) { cb(); return; }
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            let done = false;
            try { done = !!ssr.hydrated; } catch (e) { done = true; }
            if (done || tries >= 75) { clearInterval(timer); cb(); }
        }, 200);
    }

    function watchPanelMount() {
        let observedBody = null;
        let seenConnected = false;
        let remounts = 0;
        let obs = null;
        // v1.4.31 性能修复：重挂去抖。React 重渲染会移除插件节点，若观察者立刻插回，
        // React 下一轮协调又移除 → 紧循环卡死页面。改为 DOM 安静 QUIET_MS 后再插回；
        // 连续突变超过 MAX_WAIT_MS 强制检查一次，避免永远挂不上。
        const QUIET_MS = 300;
        const MAX_WAIT_MS = 4000;
        let quietTimer = 0;
        let lastMutation = 0;
        let stormStart = 0;
        const poke = () => {
            const wasConnected = !!(sweUiReady && sweFabEl && sweFabEl.isConnected);
            let ok = false;
            try { ok = ensurePanelMounted(); } catch (e) {
                console.warn('[SWE] 侧边栏入口挂载失败:', e);
                return;
            }
            if (ok && !seenConnected) console.log('[SWE] 侧边栏入口已挂载');
            if (ok && !wasConnected && seenConnected) {
                remounts++;
                if (remounts <= 3) console.log('[SWE] 侧边栏入口已重新挂载');
            }
            if (ok) seenConnected = true;
            const body = document.body;
            if (obs && body && body !== observedBody) {
                obs.observe(body, { childList: true });
                observedBody = body;
            }
        };
        const schedulePoke = () => {
            const now = Date.now();
            lastMutation = now;
            if (!stormStart) stormStart = now;
            if (quietTimer) clearTimeout(quietTimer);
            const delay = (now - stormStart >= MAX_WAIT_MS) ? 0 : QUIET_MS;
            quietTimer = setTimeout(() => { quietTimer = 0; stormStart = 0; poke(); }, delay);
        };
        if (typeof MutationObserver === 'function' && document.documentElement) {
            obs = new MutationObserver(schedulePoke);
            obs.observe(document.documentElement, { childList: true });
            if (document.body) {
                obs.observe(document.body, { childList: true });
                observedBody = document.body;
            }
        }
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            // 兜底巡检：仅在无待执行去抖任务且 DOM 已安静时检查，不打断 React 渲染
            if (!quietTimer && Date.now() - lastMutation >= QUIET_MS) poke();
            if (tries >= 32) clearInterval(timer);
        }, 250);
    }

    // v2.3.26: 添加游戏库导航菜单入口
    function addGameLibraryNavEntry() {
        // 如果游戏库展示脚本已创建导航入口，则不重复创建
        if (document.querySelector('.sglv-fab, .sglv-menu-wrap')) return;
        const navLabel = locale === 'en' ? 'Game Library' : '游戏库';
        const entry = document.createElement('a');
        entry.className = 'menuitem swe-nav-entry';
        entry.setAttribute('data-swe-plugin-ui', '1');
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
        // v1.4.31 修复「双展开按钮」：优先操作本实例跟踪的节点，
        // getElementById 只返回文档里第一个同 id 节点，存在重复时会移错对象。
        const panel = swePanelEl || document.getElementById('swe-panel');
        const fab = sweFabEl || document.getElementById('swe-fab');
        if (!panel || !fab) return;
        if (panelOpen) {
            panel.classList.add('swe-open');
            fab.classList.add('swe-open');
            fab.setAttribute('aria-expanded', 'true');
            // v1.16.0：打开面板后异步补「卖卡回血」数据（steam.tools 快照 + 账户币种汇率）
            Promise.all([loadSetMarketDiscount(), loadExchangeRates()]).then(() => {
                if (panelOpen) renderActiveTabKeepView();
            }).catch(() => {});
            if (!state.allLoaded && state.items.length === 0) {
                // v1.7.0: 缓存判定是异步的，间隙置 preparing 并默认切到愿望单骨架屏，
                // 避免概览「暂无数据」空态闪现；缓存命中/开始加载后无缝接管
                state.preparing = true;
                if (activeTab === 'overview' || activeTab === 'analytics' || activeTab === 'trends') {
                    switchTab('wishlist');
                } else if (activeTab === 'wishlist') {
                    renderActiveTab();
                }
                const cached = loadCachedItems();
                cached.then(result => {
                    state.preparing = false;
                    if (result.items && result.items.length > 0) {
                        state.items = result.items;
                        state.allLoaded = !result.expired;
                        invalidateStats();
                        markSearchIndexDirty();  // v1.3.0: 缓存恢复后重建搜索索引
                        applyFilters();
                        refreshDynamicFields();
                    } else {
                        loadAllWishlist();
                    }
                }).catch(() => { state.preparing = false; loadAllWishlist(); });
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
                // v1.3.0: 搜索下拉浮层打开时，ESC 先关闭浮层
                if (_gsPopEl && _gsPopEl.classList.contains('show')) {
                    closeSearchPop();
                    return;
                }
                // v1.3.0: 搜索详情视图下，ESC 返回上一个 tab
                if (activeTab === 'search-detail') {
                    closeSearchDetail();
                    return;
                }
                togglePanel();
                return;
            }
            if (e.ctrlKey || e.metaKey) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
            if (e.key === '1' && panelOpen) switchTab('overview');
            else if (e.key === '2' && panelOpen) switchTab('wishlist');
            else if (e.key === '3' && panelOpen) switchTab('analytics');
            else if (e.key === '4' && panelOpen) switchTab('trends');
            else if (e.key === '5' && panelOpen) switchTab('dynamics');
            else if (e.key === '6' && panelOpen) switchTab('leaderboard');
        });
    }

    // ============================================================
    //  初始化
    // ============================================================
    function detectSteamId() {
        const m = window.location.pathname.match(/wishlist(?:new)?\/(?:profiles\/(\d+)|id\/([^/]+))/);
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
                markSearchIndexDirty();  // v1.3.0: 缓存恢复后重建搜索索引
                applyFilters();
                refreshDynamicFields();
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

        // v1.18.0：预热大对象 KV 库。必须最早做 —— rcLoadCache / lbLoadCache /
        //   nameCnIndexCached 都是同步读，靠 IDB 内存镜像；没预热就读会一律拿不到
        //   （各自有「没读到就重拉」的兜底，但中文名索引会整会话缺名）。
        try { _sweKv.loadAll().catch(() => {}); } catch (e) { /* IDB 不可用 → 保持 GM 兜底 */ }
        // 清掉已无代码引用的旧版比价缓存（v1 → v2 改版遗留，实测仍占 0.21MB）
        try { GM_setValue('swe_region_cmp_cache_v1', null); } catch (e) { /* ignore */ }

        // v1.4.18: 预加载静态中文名索引（后台异步，失败无害）。等用户真正打开面板时
        //   内存里已经就绪，首屏取名可以直接零请求命中，不进 GetItems 攒批队列。
        if (isZhLocale()) { try { void nameCnIndexLoad(); } catch (e) { /* 索引不可用不影响主流程 */ } }

        // v1.4.4 修复:dataset 属性名拼写错误 sweOncerror → sweOnerror (data-swe-onerror 映射为 dataset.sweOnerror)
        //   v1.4.3 引入此事件委托替代内联 onerror (CSP 合规),但属性名多了个 'c' 导致永不命中
        //   error 事件不冒泡,必须用 capturing 阶段捕获
        //   通过 data-swe-onerror 属性指定行为:"self"=隐藏图片自身,"parent"=隐藏父元素
        document.addEventListener('error', function(e) {
            var el = e.target;
            if (el && el.tagName === 'IMG' && el.dataset.sweOnerror) {
                if (el.dataset.sweOnerror === 'parent') {
                    if (el.parentElement) el.parentElement.style.display = 'none';
                } else {
                    el.style.display = 'none';
                }
            }
        }, true);

        try { GM_addStyle(CSS); } catch (e) { console.warn('[SWE] 样式注入失败:', e); }

        // v1.4.31 性能修复：等 Steam SSR hydration 完成再挂入口，避免 React #418 整树重渲染
        sweWaitHydration(() => {
            sweMountAllowed = true;
            try { ensurePanelMounted(); } catch (e) { console.warn('[SWE] 侧边栏入口首次挂载失败:', e); }
        });
        watchPanelMount();
        setupKeyboardShortcuts();

        const startBackground = () => {
            // 检测用户货币（Steam 钱包货币 / 国家码 / 头部钱包余额 / SSR 价格 / URL cc / lang）
            try {
                const detected = detectUserCurrency();
                state.currency = detected.cur;
                state.currencySource = detected.source;
                console.log(`[SWE] currency: ${state.currency.id} (${state.currencySource})`);
            } catch (e) { console.warn('[SWE] init currency detect failed:', e); }

            // v1.1.4: 初始化时预热类别名缓存（让用户打开面板时直接看到名称，不等 loadAllWishlist）
            try { _primeCategoryNamesFromCache(steamId); } catch (e) { /* ignore */ }

            // v1.1.9: 同步预热封面 URL 持久化缓存（载入 _sweCoverGood 跨会话数据）
            // 后续 getCardImgHtml/getListImgHtml/getCoverImgHtml 可直接命中，避免"特殊游戏反复降级"
            try { loadCoverUrlPersisted(); } catch (e) { /* ignore */ }

            // v1.1.7+: 同步预取 webapi_token（DOM 已就绪，同步解析并缓存，避免后续每次重复 DOM 扫描）
            try { _primeWebApiToken(); } catch (e) { /* ignore */ }

            // v1.1.7+: 异步并发预取 webapi_token（store 首页兜底），与构建面板并行
            // 不 await：fire-and-forget；token 缓存在 _cachedWebApiToken 即可被后续 getAccessToken 复用
            try { _prefetchWebApiTokenAsync().catch(() => {}); } catch (e) { /* ignore */ }

            tryAutoLoadCache();

            // v1.4.6 后台预载 Barter.vg 进包索引（48h 缓存命中时为纯内存读取，无网络请求）；
            // 索引就绪前渲染的卡片没有进包角标，就绪后重渲染当前可见页补上
            loadBundleIndex()
                .then(() => {
                    try {
                        if (activeTab === 'wishlist' || activeTab === 'dynamics') renderActiveTab();
                    } catch (e) { /* ignore */ }
                })
                .catch(e => console.warn('[SWE] bundle index load failed:', e && e.message));
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(startBackground, { timeout: 1500 });
        else setTimeout(startBackground, 0);
    }

    // v1.1.4: 从缓存预热类别名（不触发网络，仅 state 填充 + 触发一次 invalidate）
    function _primeCategoryNamesFromCache(sid) {
        if (!sid) return;
        if (Object.keys(state.wishlistCategoryNames).length > 0) return;
        const entry = loadCachedCategoryNames(sid);
        if (entry && entry.names && Object.keys(entry.names).length > 0) {
            state.wishlistCategoryNames = { ...entry.names };
            invalidateStats();
            console.log(`[SWE] 类别名称已预热 ${Object.keys(entry.names).length} 个 (${entry.hash})`);
        }
    }

    // v1.1.7+: 同步预取 webapi_token（仅解析 DOM，不发网络请求）
    function _primeWebApiToken() {
        if (_cachedWebApiToken) return _cachedWebApiToken;
        const t = getAccessTokenSync();
        if (t) {
            _cachedWebApiToken = t;
            console.log('[SWE] webapi_token 已从 DOM 预热');
        }
        return _cachedWebApiToken;
    }

    // v1.1.7+: 异步预取 webapi_token（store 首页兜底，与 buildPanel 并行）
    // 设计：
    //   1) 与 buildPanel 完全并发，不阻塞主流程
    //   2) 与后续 fetchWishlistCategoryNames 并发：API 请求时若 token 已就绪则直接用
    //   3) 单次缓存：仅在 _cachedWebApiToken 缺失时启动一次
    let _webApiTokenPrefetching = null;
    function _prefetchWebApiTokenAsync() {
        if (_cachedWebApiToken) return Promise.resolve(_cachedWebApiToken);
        if (_webApiTokenPrefetching) return _webApiTokenPrefetching;
        _webApiTokenPrefetching = fetchWebApiTokenFromStore().then(tok => {
            if (tok) {
                _cachedWebApiToken = tok;
                console.log('[SWE] webapi_token 已从 store 首页预取');
            }
            return _cachedWebApiToken;
        });
        return _webApiTokenPrefetching;
    }

    // ============================================================
    //  启动
    // ============================================================
    // v1.1.9：页面隐藏/卸载前刷写封面 URL 持久化缓存（防 50ms 节流窗口内数据丢失）
    if (typeof window !== 'undefined') {
        const _sweFlushOnHide = () => {
            try { flushCoverUrlPersisted(); } catch (e) { /* ignore */ }
            try { sweNameCacheFlushNow(); } catch (e) { /* ignore */ }   // v1.4.18: 名称缓存合并写兜底
        };
        window.addEventListener('pagehide', _sweFlushOnHide);
        window.addEventListener('beforeunload', _sweFlushOnHide);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _sweFlushOnHide(); });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
