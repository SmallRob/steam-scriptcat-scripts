// ==UserScript==
// @name         Steam 点数商店增强
// @name:en      Steam Points Shop Enhancer
// @namespace    steam-points-shop-enhancer
// @version      2.8.1
// @description  点数商店找物品太费劲？侧边栏按名称 / 拼音首字母搜你拥有的有卡牌游戏，一键跳到对应点数物品页；悬停展开当前特卖与活动入口、Steam 热卖游戏，换季未上线自动沿用上一场。附带点数余额与历史趋势分析。实验：可交易物品旁标注市场价与预计税后收入（默认关闭，菜单开启）。免 webapi_token，登录即用。
// @description:en  Search card-enabled games by name or pinyin in the sidebar and jump straight to their Points Shop page. Hover for current sale and event entries plus Steam top sellers, falling back to the previous sale. Includes points balance and history insights. Experimental: marketable items show market price and estimated net earnings (off by default, menu toggle). No webapi_token needed.
// @author       SmallRob
// @license      MIT
// @match        https://store.steampowered.com/points/shop*
// @match        https://store.steampowered.com/points/shop/*
// @match        https://store.steampowered.com/pointssummary*
// @connect      store.steampowered.com
// @connect      api.steampowered.com
// @connect      www.steamcardexchange.net
// @connect      steamcommunity.com
// @connect      raw.githubusercontent.com
// @connect      cdn.akamai.steamstatic.com
// @connect      cdn.cloudflare.steamstatic.com
// @connect      shared.akamai.steamstatic.com
// @connect      shared.fastly.steamstatic.com
// @require      https://scriptcat.org/lib/7517/1.1.0/SGLV%20%E6%8B%BC%E9%9F%B3%E5%AD%97%E5%BA%93%20(Library).js
// @require      https://scriptcat.org/lib/8510/0.1.2/SGLV%20Plugin%20Host.js
// @require      https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/sglv-plugin-host.lib.js
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_info
// @run-at       document-idle
// @tag          Steam
// @tag          points
// @tag          plugin-trial
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3CradialGradient id='bg' cx='46%25' cy='30%25' r='78%25'%3E%3Cstop offset='0' stop-color='%2327405a'/%3E%3Cstop offset='.55' stop-color='%2316232f'/%3E%3Cstop offset='1' stop-color='%230a1017'/%3E%3C/radialGradient%3E%3ClinearGradient id='card' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%233b6480'/%3E%3Cstop offset='.5' stop-color='%23243d52'/%3E%3Cstop offset='1' stop-color='%23131f2a'/%3E%3C/linearGradient%3E%3ClinearGradient id='gold' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23fff6cf'/%3E%3Cstop offset='.45' stop-color='%23f8c74f'/%3E%3Cstop offset='1' stop-color='%23cd8a12'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23bg)'/%3E%3Crect x='1.2' y='1.2' width='61.6' height='61.6' rx='13' fill='none' stroke='%23f8c74f' stroke-opacity='.3' stroke-width='1'/%3E%3Cellipse cx='33' cy='35' rx='21' ry='17' fill='%23f8c74f' opacity='.12'/%3E%3Cg transform='rotate(-26 24 41)'%3E%3Crect x='12.5' y='25' width='18.5' height='27' rx='3' fill='%2321405a' stroke='%23f8c74f' stroke-opacity='.45' stroke-width='1'/%3E%3C/g%3E%3Cg transform='rotate(26 40 41)'%3E%3Crect x='33' y='26' width='18.5' height='27' rx='3' fill='%231a3246' stroke='%23f8c74f' stroke-opacity='.38' stroke-width='1'/%3E%3C/g%3E%3Cg transform='rotate(-6 32 39)'%3E%3Crect x='20.5' y='21' width='23' height='32.5' rx='3.6' fill='url(%23card)' stroke='%23f8c74f' stroke-opacity='.85' stroke-width='1.3'/%3E%3Cpath d='M32.5 27.2l1.7 4.4 4.4 1.7-4.4 1.7-1.7 4.4-1.7-4.4-4.4-1.7 4.4-1.7z' fill='url(%23gold)'/%3E%3Cpath d='M32.5 30l.95 2.45 2.45.95-2.45.95-.95 2.45-.95-2.45-2.45-.95 2.45-.95z' fill='%230a1017' opacity='.4'/%3E%3Cpath d='M24 46.6h16' stroke='%23f8c74f' stroke-opacity='.55' stroke-width='1.4' stroke-linecap='round'/%3E%3Cpath d='M24 49.6h9' stroke='%239fc2d8' stroke-opacity='.35' stroke-width='1.1' stroke-linecap='round'/%3E%3C/g%3E%3Ccircle cx='47' cy='16' r='6.2' fill='%23ffe9ab' opacity='.45'/%3E%3Cpath d='M47 7.6l2 5.3 5.3 2-5.3 2-2 5.3-2-5.3-5.3-2 5.3-2z' fill='url(%23gold)'/%3E%3Cpath d='M47 7.6l2 5.3 5.3 2-5.3 2-2 5.3z' fill='%23fffdf2' opacity='.6'/%3E%3Cpath d='M14.5 45.5l1 2.55 2.55 1-2.55 1-1 2.55-1-2.55-2.55-1 2.55-1z' fill='%23f8c74f' opacity='.8'/%3E%3Ccircle cx='16' cy='19.5' r='1.5' fill='%23fff6cf' opacity='.9'/%3E%3Ccircle cx='55' cy='43.5' r='1.2' fill='%23fff6cf' opacity='.75'/%3E%3Cpath d='M57.5 29.5l.75 2 2 .75-2 .75-.75 2-.75-2-2-.75 2-.75z' fill='%23f8c74f' opacity='.6'/%3E%3C/svg%3E
// ==/UserScript==

(function () {
    // v2.8.1 插件版本清单注册（共享宿主 v0.3.0）—— 让 Steam AI Agent 能读到本插件版本号。
    // ⚠️ 共享宿主缺失时静默跳过，绝不影响本插件主流程。
    try {
        var __PH = (typeof unsafeWindow !== 'undefined' && unsafeWindow.__PLUGIN_HOST__)
              || (typeof window !== 'undefined' && window.__PLUGIN_HOST__);
        if (__PH && typeof __PH.registerPlugin === 'function') {
            __PH.registerPlugin({ id: 'points-shop', name: 'Steam 点数商店增强', family: 'utility' });
        }
    } catch (e) { /* ignore */ }

    'use strict';

    // ==================== Plugin Trial · Phase 1 试点 ====================
    // 这是 2.0.3 → 2.0.4-plugin-trial 唯一新增的代码块。
    // 任何错误都被 try/catch 兜住，不影响下面原版主流程。
    // 删除本块（约 35 行）+ 删 @require file:// + 删 @grant GM_info + version 改回 2.0.3 = 100% 还原。
    try {
        var __host = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window).__PLUGIN_HOST__;
        if (__host) {
            var registered = __host.register({
                id: '@steam-points-shop-enhancer/main',
                version: '2.8.1',
                displayName: 'Steam 点数商店增强',
                description: '点数商店侧边栏搜索 + 特卖/热卖发现面板',
                author: 'SmallRob',
                scope: {
                    read: ['games'],     // 读已拥有的游戏 appid
                    write: [],
                    action: [],
                },
                effects: [
                    'read:network',      // 调 dynamicstore / card db API
                    'read:storage',      // 读 GM_setValue 缓存
                ],
                entry: {
                    userscript: 'https://update.greasyfork.org/scripts/.../steam-points-shop-enhancer.user.js'
                },
                ui: {
                    panels: [
                        { id: 'spse-search', title: '点数商店搜索' },
                    ],
                },
            });
            if (registered) {
                console.info('%c[SPSE Plugin Trial] manifest 已注册，scope 最小化', 'color:#2f6f5e');
            }
        } else {
            console.info('[SPSE Plugin Trial] host 未就绪（缺少 GM API 或 feature flag 关闭），manifest 跳过');
        }
    } catch (e) {
        console.warn('[SPSE Plugin Trial] register 异常，主流程继续', e);
    }
    // ==================== Plugin Trial · 结束 ====================

    // ==================== 环境守卫 ====================
    if (window.self !== window.top) return;

    const _v = typeof GM_info !== 'undefined' ? GM_info.script.version : 'unknown';
    console.log(`%c[Steam 点数商店增强] v${_v} 已启动`, 'color:#f0a030;font-weight:bold;font-size:13px');

    // ==================== 依赖检测 ====================
    const Pinyin = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVPinyin) || window.SGLVPinyin;
    if (!Pinyin || Pinyin.apiVersion !== 1) {
        console.warn('[SPSE] SGLVPinyin 未加载，拼音搜索降级为普通子串匹配');
    }

    // ==================== 常量 ====================
    const CARD_DB_CACHE_KEY = 'spse_card_db_cache';
    const CARD_DB_TTL = 24 * 60 * 60 * 1000;       // 卡牌数据库缓存 24 小时
    const OWNED_APPS_TTL = 60 * 60 * 1000;           // owned appids 内存缓存 1 小时
    const SEARCH_LIMIT = 40;                          // 搜索结果最多显示条数
    const DOM_OBSERVE_THROTTLE = 500;                 // DOM 观测节流 ms

    // v2.2: 点数历史来自 /pointssummary/ 页面本身，不再请求不存在的 YearlySummary 接口
    const POINTS_PAGE_URL = 'https://store.steampowered.com/pointssummary/';
    const POINTS_HISTORY_CACHE_KEY = 'spse_points_history_cache';
    const POINTS_SUMMARY_TTL = 30 * 60 * 1000;

    // 卡牌数据库 API
    const STEAM_CARD_EXCHANGE_URL = 'https://www.steamcardexchange.net/api/request.php?GetInventory';
    const BADGES_DB_URL = 'https://raw.githubusercontent.com/nolddor/steam-badges-db/main/data/badges.min.json';

    // v2.5.0: 发现面板（悬停搜索框时展示特卖活动 + 热销游戏）
    const DISCOVERY_CACHE_KEY = 'spse_discovery_cache';
    const DISCOVERY_CACHE_VERSION = 2;
    const DISCOVERY_CATALOG_TTL = 7 * 24 * 60 * 60 * 1000;   // 点数商店目录 7 天
    const DISCOVERY_NAMES_TTL = 30 * 24 * 60 * 60 * 1000;    // 活动名称/封面 30 天
    const DISCOVERY_HOT_TTL = 60 * 60 * 1000;                 // 热销榜 1 小时
    const DISCOVERY_MAX_EVENTS = 12;                          // 最多解析多少个活动 appid
    const DISCOVERY_MAX_HOT = 8;                              // 热卖游戏展示条数
    const LOYALTY_EVENTS_URL = 'https://store.steampowered.com/points/shop/c/events';
    const STORE_BROWSE_URL = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/';
    // 兜底特卖表：对齐 steam-badges-card-view 的 STEAM_ACTIVITY_BADGES，
    // 只保留 2024 起、且 IStoreBrowseService 仍能解析的活动（更早的活动页已被 Valve 下架）。
    const SEASONAL_SALE_FALLBACK = [
        { appid: 5308810, year: 2026, season: 'autumn', zh: '2026 年秋季特卖', en: 'Autumn Sale 2026' },
        { appid: 4761370, year: 2026, season: 'summer', zh: '2026 年夏日特卖', en: 'Summer Sale 2026' },
        { appid: 4374420, year: 2026, season: 'spring', zh: '2026 年春季特卖', en: 'Spring Sale 2026' },
        { appid: 3558940, year: 2025, season: 'winter', zh: '2025 年冬季特卖', en: 'Winter Sale 2025' },
        { appid: 3558920, year: 2025, season: 'summer', zh: '2025 年夏日特卖', en: 'Summer Sale 2025' },
        { appid: 3558910, year: 2025, season: 'spring', zh: '2025 年春季特卖', en: 'Spring Sale 2025' },
        { appid: 2861720, year: 2024, season: 'winter', zh: '2024 年冬季特卖', en: 'Winter Sale 2024' },
        { appid: 2861690, year: 2024, season: 'summer', zh: '2024 年夏日特卖', en: 'Summer Sale 2024' },
    ];
    const SEASON_ORDER = { spring: 1, summer: 2, autumn: 3, winter: 4 };

    // ==================== 工具函数 ====================
    function escHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // ==================== v2.6: 游戏外链 ====================
    // 搜索结果 / 发现浮层的每个游戏挂一排快捷外链 chip（Steam / SteamDB / ProtonDB / HLTB）。
    // 只拼 URL 交给浏览器打开，不发任何请求，也不碰拥有态逻辑。
    const SPSE_GAME_LINKS = [
        { key: 'steam',    label: 'Steam',    tpl: 'https://store.steampowered.com/app/{appid}/' },
        { key: 'steamdb',  label: 'SteamDB',  tpl: 'https://steamdb.info/app/{appid}/' },
        { key: 'protondb', label: 'ProtonDB', tpl: 'https://www.protondb.com/apps/{appid}' },
        { key: 'hltb',     label: 'HLTB',     tpl: 'https://howlongtobeat.com/?q={name}', needsName: true },
    ];

    function spseGameLinkUrl(tpl, appid, name) {
        return String(tpl)
            .replace(/\{appid\}/g, String(appid))
            .replace(/\{name\}/g, encodeURIComponent(String(name || '').trim()));
    }

    /**
     * 生成一排外链 chip。
     * - 按 appid 的条目：appid 缺失就不渲染
     * - 按名字的条目（HLTB 没有 appid 入口）：游戏名为空就不渲染
     */
    function spseGameLinksHtml(appid, name) {
        const id = String(appid == null ? '' : appid).trim();
        const nm = String(name == null ? '' : name).trim();
        const chips = [];
        SPSE_GAME_LINKS.forEach((link) => {
            if (link.needsName ? !nm : !id) return;
            chips.push('<a class="spse-game-link" href="' + escHtml(spseGameLinkUrl(link.tpl, id, nm)) + '"' +
                ' target="_blank" rel="noopener noreferrer" title="' + escHtml(link.label) + '"' +
                ' data-spse-link="' + escHtml(link.key) + '">' + escHtml(link.label) + '</a>');
        });
        if (!chips.length) return '';
        return '<span class="spse-game-links">' + chips.join('') + '</span>';
    }

    const toast = {
        _el: null, _timer: null,
        _show(msg, type) {
            if (!this._el) {
                this._el = document.createElement('div');
                this._el.id = 'spse-toast';
                document.body.appendChild(this._el);
            }
            this._el.textContent = msg;
            this._el.className = 'spse-toast' + (type ? ' spse-toast-' + type : '');
            requestAnimationFrame(() => this._el.classList.add('spse-toast-show'));
            if (this._timer) clearTimeout(this._timer);
            this._timer = setTimeout(() => this._el.classList.remove('spse-toast-show'), 2500);
        },
        success(msg) { this._show(msg, 'success'); },
        error(msg) { this._show(msg, 'error'); },
        info(msg) { this._show(msg, 'info'); },
    };

    function detectLang() {
        const lang = (document.documentElement.lang || '').toLowerCase();
        if (lang.includes('zh')) return 'zh';
        return 'en';
    }
    const isZh = detectLang() === 'zh';
    const i18n = {
        searchPlaceholder: isZh ? '搜索游戏名称 / 拼音首字母…' : 'Search games by name / pinyin…',
        searchPlaceholderProfile: isZh ? '搜索游戏 / 拼音，并筛选个人资料…' : 'Search games / pinyin, filter profiles…',
        profileFilterHint: isZh ? '文字会同步到商店自带搜索，筛选当前个人资料商品' : 'Text is sent to the shop search and filters profile items',
        loadingOwned: isZh ? '正在获取游戏列表…' : 'Fetching owned games…',
        loadingCardDb: isZh ? '正在加载卡牌数据库…' : 'Loading card database…',
        indexed: isZh ? '已索引' : 'Indexed',
        games: isZh ? '款游戏' : 'games',
        cards: isZh ? '卡牌' : 'cards',
        noResults: isZh ? '未找到匹配的游戏' : 'No matching games found',
        jumpTo: isZh ? '查看点数商店' : 'View Points Shop',
        refreshIndex: isZh ? '刷新索引' : 'Refresh index',
        indexReady: isZh ? '索引就绪' : 'Index ready',
        indexFailed: isZh ? '数据获取失败' : 'Data fetch failed',
        ownedMode: isZh ? '已拥有' : 'Owned',
        allMode: isZh ? '全部卡牌' : 'All Cards',
        // v2.1: 点数面板
        pointsTitle: isZh ? '我的点数' : 'My Points',
        pointsUnit: isZh ? '点数' : 'points',
        pointsBalance: isZh ? '当前余额' : 'Balance',
        pointsEarnedY: isZh ? '累计获得' : 'Earned',
        pointsSpentY: isZh ? '已兑换' : 'Redeemed',
        pointsRefundY: isZh ? '退款' : 'Refunded',
        pointsRefresh: isZh ? '刷新' : 'Refresh',
        pointsLoading: isZh ? '正在读取点数历史…' : 'Loading points history…',
        pointsUnavail: isZh ? '暂时读不到点数历史' : 'Points history unavailable',
        pointsUpdated: isZh ? '更新于' : 'Updated',
        pointsChartHint: isZh ? '获得 → 退款后 → 当前余额' : 'Earned → after refunds → balance',
        pointsOpenHistory: isZh ? '查看点数历史' : 'View points history',
        pointsFlowStart: isZh ? '起点' : 'Start',
        pointsFlowEarn: isZh ? '获得' : 'Earned',
        pointsFlowEarly: isZh ? '早期获得' : 'Earlier',
        pointsFlowRefund: isZh ? '退款' : 'Refunds',
        pointsFlowRedeem: isZh ? '兑换' : 'Redeemed',
        pointsFlowBalance: isZh ? '余额' : 'Balance',
        // v2.5: 发现面板
        disTitle: isZh ? '发现' : 'Discover',
        disSales: isZh ? '特卖与活动' : 'Sales & events',
        disHot: isZh ? '热卖游戏' : 'Top sellers',
        disHotSub: isZh ? '热销榜' : 'Top sellers',
        disRecent: isZh ? '最近一场' : 'Latest',
        disLive: isZh ? '本季特卖' : 'This season',
        disView: isZh ? '查看点数物品' : 'View items',
        disTagSale: isZh ? '特卖' : 'Sale',
        disTagEvent: isZh ? '活动' : 'Event',
        disNoItemsHint: isZh ? '该游戏目前在点数商店还没有物品' : 'This game has no Points Shop items yet',
        disDimHint: isZh ? '灰点=无物品' : 'dot = none',
        disOwned: isZh ? '已拥有' : 'Owned',
        disRefresh: isZh ? '刷新活动与热卖数据' : 'Refresh events and top sellers',
        disFoot: isZh ? '名称/拼音搜索 · 已索引 {n} 款' : 'Name or pinyin · {n} indexed',
        disLoadFail: isZh ? '活动数据读取失败' : 'Failed to load events',
        disRetry: isZh ? '重试' : 'Retry',
        // v2.7: 发现面板余额 chip + 市场行情徽标（实验）
        disPtsBal: isZh ? '余额' : 'Balance',
        mktNetPrefix: isZh ? '税后 ' : 'net ',
        mktEstHint: isZh ? '按官方点数转换估算的现金额度' : 'Estimated cash via official points conversion',
        mktMenuToggle: isZh ? '实验：点数物品旁显示市场行情（切换后刷新页面）' : 'Experimental: market price badges on items (toggles on reload)',
    };

    // GM_xmlhttpRequest Promise 包装
    function gmFetch(url, opts = {}) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: opts.method || 'GET',
                url: url,
                headers: opts.headers || {},
                data: opts.data || null,
                timeout: opts.timeout || 20000,
                onload(r) {
                    if (r.status >= 200 && r.status < 300) {
                        try { resolve(opts.json ? JSON.parse(r.responseText) : r.responseText); }
                        catch (e) { reject(new Error('JSON parse fail: ' + e.message)); }
                    } else {
                        reject(new Error(`HTTP ${r.status}`));
                    }
                },
                onerror: () => reject(new Error('Network error')),
                ontimeout: () => reject(new Error('Timeout')),
            });
        });
    }

    // ==================== CSS 注入 ====================
    GM_addStyle(`
    /* ==================== 搜索框 ==================== */
    .spse-search-container {
        padding: 0 12px 14px 12px;
        margin-top: 6px;
        flex-shrink: 0;
    }
    .spse-search-wrap {
        position: relative;
        width: 100%;
    }
    .spse-search-input {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 32px 8px 32px;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.3));
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 6px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        color: #c7d5e0;
        font-size: 13px;
        font-family: "Motiva Sans", Arial, Helvetica, sans-serif;
        outline: none;
        transition: border-color 0.16s, background 0.16s, box-shadow 0.16s;
    }
    .spse-search-input::placeholder { color: #5a6a7a; font-size: 12px; }
    .spse-search-input:focus {
        border-color: rgba(240, 160, 48, 0.55);
        background: rgba(0, 0, 0, 0.52);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 0 0 3px rgba(240, 160, 48, 0.1);
    }
    .spse-search-icon {
        position: absolute;
        left: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 17px;
        height: 17px;
        color: #7d8f9e;
        pointer-events: none;
        transition: color 0.16s;
    }
    .spse-search-input:focus + .spse-search-icon { color: #f0a030; }
    .spse-search-clear {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        width: 18px;
        height: 18px;
        border: none;
        background: rgba(255, 255, 255, 0.08);
        border-radius: 50%;
        color: #9aa9b5;
        font-size: 13px;
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
        line-height: 1;
        transition: background 0.16s, color 0.16s;
    }
    .spse-search-clear:hover { background: rgba(255, 255, 255, 0.18); color: #fff; }
    .spse-search-clear.spse-show { display: flex; }

    /* 个人资料栏目：官方 #point_search 与插件搜索框重复。
       藏掉官方那一行（槽位是 input 往上第 3 层 div），文字仍写回该 input 驱动商品筛选。 */
    #points_shop_root:has(#spse-search-container) div:has(> div > div > input#point_search),
    .spse-official-search-slot {
        display: none !important;
    }

    /* 加载进度条 */
    .spse-progress-bar {
        width: 100%;
        height: 3px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.06);
        margin: 7px 0 3px 0;
        overflow: hidden;
        position: relative;
    }
    .spse-progress-bar .spse-progress-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, rgba(245,192,80,0.85), rgba(240,160,48,1));
        box-shadow: 0 0 6px rgba(240, 160, 48, 0.35);
        width: 0%;
        transition: width 0.3s ease;
        position: relative;
    }
    .spse-progress-bar .spse-progress-fill::after {
        content: '';
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
        animation: spse-progress-shimmer 1.5s ease-in-out infinite;
    }
    @keyframes spse-progress-shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
    }
    .spse-progress-bar.spse-ready .spse-progress-fill {
        width: 100%;
        background: #4caf50;
        animation: none;
    }
    .spse-progress-bar.spse-ready .spse-progress-fill::after { display: none; }
    .spse-progress-bar.spse-error .spse-progress-fill {
        width: 100%;
        background: #f44336;
        animation: none;
    }
    .spse-progress-bar.spse-error .spse-progress-fill::after { display: none; }

    .spse-status-text {
        font-size: 10.5px;
        letter-spacing: 0.2px;
        color: #8a9ba8;
        text-align: center;
        margin-top: 4px;
        user-select: none;
        cursor: pointer;
        transition: color 0.16s;
    }
    .spse-status-text:hover { color: #c7d5e0; }
    .spse-status-text.spse-ready { color: #4caf50; }
    .spse-status-text.spse-error { color: #f44336; }

    /* ==================== 搜索结果下拉 ==================== */
    .spse-results {
        position: fixed;
        max-width: calc(100vw - 32px);
        max-height: 420px;
        overflow-y: auto;
        background: rgba(23, 26, 33, 0.98);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 6px;
        box-shadow: 0 10px 34px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.03);
        z-index: 100000;
        display: none;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
    }
    .spse-results.spse-show {
        display: block;
        animation: spse-fade-in 0.16s ease-out;
    }
    @keyframes spse-fade-in {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
    }
    .spse-results::-webkit-scrollbar { width: 5px; }
    .spse-results::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 3px; }
    .spse-results::-webkit-scrollbar-track { background: transparent; }

    /* v2.6.1: 整行改成上下两层 —— 上层（缩略图 + 名称 + 箭头）保持一行，
       下层外链 chip 从缩略图左边缘直接铺满整行宽度，四个 chip 永远不换行 */
    .spse-result-item {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 5px;
        padding: 7px 10px;
        cursor: pointer;
        transition: background 0.12s;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }
    .spse-result-top {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
    }
    .spse-result-item:last-child { border-bottom: none; }
    .spse-result-item:hover {
        background: rgba(240, 160, 48, 0.1);
    }
    .spse-result-item.spse-active {
        background: rgba(240, 160, 48, 0.16);
    }
    .spse-result-thumb {
        width: 51px;
        height: 24px;
        flex-shrink: 0;
        border-radius: 4px;
        object-fit: cover;
        background: rgba(255, 255, 255, 0.04);
    }
    .spse-result-info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
    }
    .spse-result-name {
        font-size: 13px;
        font-weight: 600;
        color: #c7d5e0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .spse-result-meta {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        color: #8a9ba8;
    }
    .spse-result-appid {
        font-size: 10px;
        color: #5a6a7a;
        font-variant-numeric: tabular-nums;
    }
    .spse-result-type {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 3px;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.2px;
        background: rgba(102, 192, 244, 0.12);
        color: #66c0f4;
        white-space: nowrap;
    }
    .spse-result-arrow {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
        color: #5a6a7a;
        transition: color 0.12s;
    }
    .spse-result-item:hover .spse-result-arrow,
    .spse-result-item.spse-active .spse-result-arrow {
        color: #f0a030;
    }
    .spse-result-empty {
        padding: 24px 16px;
        text-align: center;
        color: #5a6a7a;
        font-size: 13px;
    }

    /* ==================== v2.6: 游戏外链 chip ==================== */
    .spse-game-links {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 4px;
        overflow: hidden;
    }
    .spse-game-link {
        display: inline-block;
        flex: 0 0 auto;
        padding: 1px 5px;
        border-radius: 3px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.06);
        color: #8a9ba8;
        font-size: 9px;
        line-height: 1.5;
        font-weight: 600;
        letter-spacing: 0.2px;
        white-space: nowrap;
        text-decoration: none;
        transition: color 0.12s, background 0.12s, border-color 0.12s;
    }
    .spse-game-link:hover {
        color: #f0a030;
        background: rgba(240, 160, 48, 0.14);
        border-color: rgba(240, 160, 48, 0.45);
        text-decoration: none;
    }

    /* ==================== Toast ==================== */
    #spse-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        padding: 8px 20px;
        background: rgba(23, 26, 33, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.5);
        color: #c7d5e0;
        font-size: 13px;
        font-family: "Motiva Sans", Arial, Helvetica, sans-serif;
        z-index: 100001;
        opacity: 0;
        transition: opacity 0.2s, transform 0.2s;
        pointer-events: none;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
    }
    #spse-toast.spse-toast-show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
    }
    #spse-toast.spse-toast-success { border-color: rgba(76, 175, 80, 0.4); }
    #spse-toast.spse-toast-error { border-color: rgba(244, 67, 54, 0.4); }
    #spse-toast.spse-toast-info { border-color: rgba(102, 192, 244, 0.3); }

    /* ==================== v2.1: 我的点数面板 ==================== */
    .spse-points-panel {
        margin: 0 12px 12px 12px;
        background: linear-gradient(160deg, rgba(240, 160, 48, 0.07), rgba(0, 0, 0, 0.28) 46%);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-left: 3px solid #f0a030;
        border-radius: 5px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        padding: 10px 12px;
    }
    .spse-points-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
    }
    .spse-points-title {
        font-size: 10px;
        letter-spacing: 1px;
        text-transform: uppercase;
        color: #8f98a0;
        font-weight: 600;
    }
    .spse-points-refresh {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 18px;
        background: none;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 2px;
        color: #8f98a0;
        cursor: pointer;
        transition: color 0.15s, border-color 0.15s;
    }
    .spse-points-refresh:hover { color: #f0a030; border-color: rgba(240, 160, 48, 0.5); }
    .spse-points-balance {
        font-size: 23px;
        font-weight: 700;
        letter-spacing: 0.2px;
        color: #fff;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
    }
    .spse-points-unit { font-size: 11px; color: #c7d5e0; font-weight: 400; margin-left: 4px; }
    .spse-points-rows {
        display: flex;
        margin-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        padding-top: 8px;
    }
    .spse-points-cell { flex: 1; text-align: left; min-width: 0; }
    .spse-points-cell + .spse-points-cell {
        border-left: 1px solid rgba(255, 255, 255, 0.08);
        padding-left: 10px;
    }
    .spse-points-cell-label {
        font-size: 9px;
        color: #8f98a0;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .spse-points-cell-value {
        font-size: 13px;
        color: #c7d5e0;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        margin-top: 2px;
    }
    .spse-points-cell-value--earned { color: #8bc53f; }
    .spse-points-cell-value--spent { color: #d94a4a; }
    .spse-points-meta { margin-top: 8px; font-size: 9px; color: #5a6a7a; }
    .spse-points-msg {
        font-size: 11px;
        color: #8f98a0;
        line-height: 1.6;
        text-align: center;
        padding: 4px 0;
    }
    a.spse-points-title {
        color: inherit;
        text-decoration: none;
    }
    a.spse-points-title:hover { color: #f0a030; }
    .spse-points-chart {
        display: block;
        margin-top: 8px;
        padding: 6px 6px 4px;
        border-radius: 5px;
        background: rgba(0, 0, 0, 0.22);
        border: 1px solid rgba(255, 255, 255, 0.06);
        text-decoration: none;
    }
    .spse-points-chart:hover { border-color: rgba(240, 160, 48, 0.45); }
    .spse-spark { display: block; width: 100%; height: 52px; }
    .spse-points-chart-cap {
        display: block;
        margin-top: 2px;
        font-size: 9px;
        color: #8f98a0;
        text-align: center;
        letter-spacing: 0.2px;
    }
    .spse-points-chart:hover .spse-points-chart-cap { color: #f0a030; }
    .spse-points-history-link {
        display: block;
        margin-top: 8px;
        text-align: center;
        font-size: 11px;
        color: #f0a030;
        text-decoration: none;
    }
    .spse-points-history-link:hover { text-decoration: underline; }

    /* ==================== v2.5.0: 悬停发现面板 ==================== */
    .spse-discovery {
        position: fixed;
        z-index: 100000;
        display: none;
        flex-direction: column;
        box-sizing: border-box;
        max-height: min(72vh, 470px);
        overflow-y: auto;
        overscroll-behavior: contain;
        background: rgba(23, 26, 33, 0.985);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 7px;
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.03);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        color: #c7d5e0;
        font-family: "Motiva Sans", Arial, Helvetica, sans-serif;
    }
    .spse-discovery.spse-show { display: flex; animation: spse-fade-in 0.14s ease-out; }
    .spse-discovery::-webkit-scrollbar { width: 5px; }
    .spse-discovery::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 3px; }
    .spse-discovery::-webkit-scrollbar-track { background: transparent; }

    .spse-dis-head {
        position: sticky;
        top: 0;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 9px 6px;
        background: linear-gradient(180deg, rgba(23, 26, 33, 0.99), rgba(23, 26, 33, 0.94));
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .spse-dis-head-title {
        font-size: 9.5px;
        letter-spacing: 1.1px;
        text-transform: uppercase;
        color: #8f98a0;
        font-weight: 700;
    }
    .spse-dis-refresh {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 18px;
        padding: 0;
        background: none;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 3px;
        color: #8f98a0;
        cursor: pointer;
        transition: color 0.15s, border-color 0.15s;
    }
    .spse-dis-refresh:hover { color: #f0a030; border-color: rgba(240, 160, 48, 0.5); }
    .spse-dis-refresh.spse-dis-spin svg { animation: spse-dis-spin 0.9s linear infinite; }
    @keyframes spse-dis-spin { to { transform: rotate(360deg); } }

    .spse-dis-sec { padding: 7px 8px 2px; }
    .spse-dis-sec + .spse-dis-sec { border-top: 1px solid rgba(255, 255, 255, 0.06); margin-top: 4px; }
    .spse-dis-label {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        font-size: 9.5px;
        letter-spacing: 1px;
        text-transform: uppercase;
        color: #f0a030;
        font-weight: 700;
        margin-bottom: 5px;
        gap: 6px;
    }
    .spse-dis-label-sub {
        font-size: 8.5px;
        letter-spacing: 0;
        text-transform: none;
        color: #5a6a7a;
        font-weight: 400;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .spse-dis-hero {
        position: relative;
        display: block;
        overflow: hidden;
        height: 68px;
        border-radius: 4px;
        text-decoration: none;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: linear-gradient(135deg, #243447, #16202d);
    }
    .spse-dis-hero-bg {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 30%;
        opacity: 0.9;
        transform: scale(1.02);
        transition: transform 0.25s ease, opacity 0.25s ease;
    }
    .spse-dis-hero:hover .spse-dis-hero-bg { transform: scale(1.07); opacity: 1; }
    .spse-dis-hero-shade {
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, rgba(11, 17, 25, 0.94) 0%, rgba(11, 17, 25, 0.72) 48%, rgba(11, 17, 25, 0.28) 100%);
    }
    .spse-dis-hero-body {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: center;
        height: 100%;
        padding: 0 9px;
        gap: 2px;
    }
    .spse-dis-hero-name {
        font-size: 12.5px;
        font-weight: 700;
        color: #fff;
        line-height: 1.2;
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.8);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .spse-dis-hero-meta {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 9px;
        color: #b8c6d4;
        white-space: nowrap;
        overflow: hidden;
    }
    .spse-dis-chip {
        display: inline-block;
        padding: 1px 4px;
        border-radius: 2px;
        background: rgba(240, 160, 48, 0.16);
        border: 1px solid rgba(240, 160, 48, 0.45);
        color: #f5c050;
        font-size: 8.5px;
        font-weight: 700;
        letter-spacing: 0.2px;
    }
    /* v2.7.0: 发现面板余额 chip 与市场行情徽标（实验） */
    .spse-dis-chip--pts { color: #ffd98a; }
    .spse-mkt-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-left: 8px;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 11px;
        line-height: 1.5;
        color: #8bc5f2;
        background: rgba(102, 192, 244, 0.12);
        border: 1px solid rgba(102, 192, 244, 0.25);
        vertical-align: middle;
        white-space: nowrap;
    }
    .spse-mkt-badge .spse-mkt-net { color: #67c1a5; font-weight: 600; }
    .spse-mkt-badge .spse-mkt-est { color: rgba(245, 192, 80, 0.92); }
    .spse-dis-hint {
        margin-top: 4px;
        font-size: 9px;
        line-height: 1.45;
        color: #8a9ba8;
    }

    .spse-dis-row {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 5px;
        margin: 0 -5px;
        border-radius: 4px;
        text-decoration: none;
        color: inherit;
        transition: background 0.12s;
    }
    .spse-dis-row:hover,
    .spse-dis-row.spse-dis-active { background: rgba(240, 160, 48, 0.12); }
    .spse-dis-thumb {
        display: block;
        width: 36px;
        height: 18px;
        flex-shrink: 0;
        border-radius: 3px;
        overflow: hidden;
        background: linear-gradient(135deg, #2a3f55, #1b2838);
    }
    .spse-dis-thumb img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .spse-dis-row-main {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 4px;
    }
    .spse-dis-row-name {
        flex: 1;
        min-width: 0;
        font-size: 11.5px;
        color: #c7d5e0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .spse-dis-row:hover .spse-dis-row-name { color: #fff; }
    .spse-dis-owned-dot {
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: #8bc53f;
        flex-shrink: 0;
    }
    .spse-dis-tag {
        flex-shrink: 0;
        padding: 1px 4px;
        border-radius: 2px;
        font-size: 8.5px;
        font-weight: 600;
        color: #8f98a0;
        background: rgba(255, 255, 255, 0.06);
        white-space: nowrap;
    }
    .spse-dis-tag--discount { color: #a4d007; background: rgba(164, 208, 7, 0.14); }
    .spse-dis-no-dot {
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: #4a5563;
        flex-shrink: 0;
        margin-left: 2px;
    }
    /* v2.6: 外链 chip 与主链接平级（HTML 不允许 <a> 套 <a>），排在该行下方；
       v2.6.1: chip 行从缩略图左边缘铺起（左内边距归零），宽度给满，不再挤成两行 */
    .spse-dis-row-wrap {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }
    .spse-dis-row-wrap .spse-game-links {
        padding: 0 0 3px 0;
    }

    .spse-dis-foot {
        position: sticky;
        bottom: 0;
        padding: 5px 8px 6px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
        background: rgba(23, 26, 33, 0.98);
        font-size: 9px;
        color: #5a6a7a;
        text-align: center;
    }
    .spse-dis-skel {
        height: 40px;
        margin: 6px 8px;
        border-radius: 3px;
        background: linear-gradient(90deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.04));
        background-size: 200% 100%;
        animation: spse-dis-shimmer 1.2s ease-in-out infinite;
    }
    @keyframes spse-dis-shimmer {
        0% { background-position: 100% 0; }
        100% { background-position: -100% 0; }
    }
    .spse-dis-empty {
        padding: 16px 12px;
        text-align: center;
        font-size: 12px;
        color: #8a9ba8;
    }
    .spse-dis-retry {
        margin-top: 8px;
        display: inline-block;
        padding: 4px 12px;
        border: 1px solid rgba(240, 160, 48, 0.5);
        background: rgba(240, 160, 48, 0.12);
        color: #f0c070;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        transition: background 0.15s, border-color 0.15s;
    }
    .spse-dis-retry:hover { background: rgba(240, 160, 48, 0.2); border-color: rgba(240, 160, 48, 0.75); }
    `);

    // ==================== 状态管理 ====================
    const state = {
        games: [],               // 游戏搜索索引 [{appid, name, cardCount, pointsShopUrl, image}]
        ownedAppIds: null,        // Set<number> 用户拥有的 appids，null = 未获取到（显示全部）
        ownedAppIdsAt: 0,         // owned appids 获取时间
        cardDb: null,             // { "appid": { name, cardCount } }
        indexStatus: 'idle',     // idle | building | ready | error
        indexSource: '',          // 'owned' | 'all'
        searchTimer: null,
        activeResultIdx: -1,
        currentResults: [],
        pointsConversion: null,   // v2.7.0 官方点数转换 {unitSpend, points}，null = 未取到
    };

    // ==================== 数据获取层 ====================

    /**
     * 获取用户已拥有的游戏 appid 列表
     * 三级回退：GDynamicStore 页面变量 → dynamicstore/userdata API → null（降级显示全部）
     */
    async function fetchOwnedAppIds() {
        // 内存缓存
        if (state.ownedAppIds && (Date.now() - state.ownedAppIdsAt) < OWNED_APPS_TTL) {
            return state.ownedAppIds;
        }

        // L1: 页面 GDynamicStore.s_rgOwnedApps（零请求，即时）
        try {
            const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
            const raw = win.GDynamicStore?.s_rgOwnedApps;
            if (raw) {
                const arr = Array.isArray(raw) ? raw : Object.keys(raw);
                if (arr.length > 0) {
                    const set = new Set(arr.map(Number).filter(n => Number.isFinite(n) && n > 0));
                    if (set.size > 0) {
                        state.ownedAppIds = set;
                        state.ownedAppIdsAt = Date.now();
                        console.log(`[SPSE] GDynamicStore 获取 ${set.size} 个 owned appids`);
                        return set;
                    }
                }
            }
        } catch (e) { /* ignore */ }

        // L2: dynamicstore/userdata API（Cookie 认证，无需 token）
        try {
            // 显式带商店同源 Origin：MV3 扩展的 Service Worker 跨源 fetch 默认不带 Origin / Referer，
            // Steam 会把这类请求当成访客，返回空 rgOwnedApps；带 Origin 才返回用户真实库。
            const data = await gmFetch('https://store.steampowered.com/dynamicstore/userdata/', {
                json: true,
                timeout: 15000,
                headers: { Origin: 'https://store.steampowered.com' },
            });
            if (data?.rgOwnedApps && Array.isArray(data.rgOwnedApps)) {
                const set = new Set(data.rgOwnedApps.map(Number).filter(n => Number.isFinite(n) && n > 0));
                // 空数组是访客 / 登录态未生效的响应，不能当作「确实一款都没拥有」，
                // 否则索引会被过滤成 0 款、搜索无候选；交给 L3 降级为全部卡牌游戏。
                if (set.size > 0) {
                    state.ownedAppIds = set;
                    state.ownedAppIdsAt = Date.now();
                    console.log(`[SPSE] dynamicstore/userdata 获取 ${set.size} 个 owned appids`);
                    return set;
                }
                console.warn('[SPSE] dynamicstore/userdata 返回 0 个 owned appids（访客响应），将降级显示全部卡牌游戏');
            }
        } catch (e) {
            console.warn('[SPSE] dynamicstore/userdata 获取失败:', e.message);
        }

        // L3: null（降级为显示全部卡牌游戏）
        console.warn('[SPSE] 无法获取 owned appids，将显示全部卡牌游戏');
        return null;
    }

    /**
     * 加载卡牌游戏数据库
     * 双数据源：SteamCardExchange API（主） → nolddor/steam-badges-db（备用）
     * GM_setValue 持久化缓存 24 小时
     */
    async function loadCardDatabase() {
        // 1. 检查 GM_setValue 缓存
        try {
            const cached = GM_getValue(CARD_DB_CACHE_KEY, null);
            if (cached && cached.timestamp && (Date.now() - cached.timestamp < CARD_DB_TTL) && cached.data) {
                console.log(`[SPSE] 卡牌数据库缓存命中: ${Object.keys(cached.data).length} 款游戏`);
                return cached.data;
            }
        } catch (e) { /* ignore */ }

        // 2. SteamCardExchange API（主数据源）
        try {
            const data = await gmFetch(STEAM_CARD_EXCHANGE_URL, { json: true, timeout: 30000 });
            if (data?.data && Array.isArray(data.data)) {
                const db = {};
                let count = 0;
                // data[i] = [[appid, name], ..., [size]]
                data.data.forEach(item => {
                    if (!item?.[0]?.[0] || !item?.[3]?.[0]) return;
                    const appid = String(item[0][0]);
                    const name = item[0][1] || '';
                    const cardCount = item[3][0] || 0;
                    if (appid && name) {
                        db[appid] = { name, cardCount };
                        count++;
                    }
                });
                if (count > 0) {
                    GM_setValue(CARD_DB_CACHE_KEY, { timestamp: Date.now(), data: db });
                    console.log(`[SPSE] SteamCardExchange 卡牌数据库加载完成: ${count} 款游戏`);
                    return db;
                }
            }
        } catch (e) {
            console.warn('[SPSE] SteamCardExchange API 失败:', e.message);
        }

        // 3. nolddor/steam-badges-db（备用数据源）
        try {
            const data = await gmFetch(BADGES_DB_URL, { json: true, timeout: 30000 });
            if (data && typeof data === 'object' && !Array.isArray(data)) {
                const db = {};
                let count = 0;
                for (const [appid, info] of Object.entries(data)) {
                    if (info && info.name) {
                        db[appid] = { name: info.name, cardCount: info.size || 0 };
                        count++;
                    }
                }
                if (count > 0) {
                    GM_setValue(CARD_DB_CACHE_KEY, { timestamp: Date.now(), data: db });
                    console.log(`[SPSE] nolddor/steam-badges-db 加载完成: ${count} 款游戏`);
                    return db;
                }
            }
        } catch (e) {
            console.warn('[SPSE] nolddor/steam-badges-db 失败:', e.message);
        }

        return null;
    }

    /**
     * 构建搜索索引：交叉比对 owned appids 与卡牌数据库
     * @param {Set<number>|null} ownedAppIds - 用户拥有的 appid 集合，null = 不按拥有过滤
     * @param {Object} cardDb - 卡牌数据库 { "appid": { name, cardCount } }
     * @returns {Array<{appid, name, cardCount, pointsShopUrl, image}>}
     */
    function buildSearchIndex(ownedAppIds, cardDb) {
        const games = [];
        if (!cardDb) return games;

        for (const [appidStr, info] of Object.entries(cardDb)) {
            const appid = parseInt(appidStr);
            if (!appid || !info?.name) continue;

            // 如果有 owned 列表，只保留用户拥有的游戏
            if (ownedAppIds && !ownedAppIds.has(appid)) continue;

            games.push({
                appid: appid,
                name: info.name,
                cardCount: info.cardCount || 0,
                pointsShopUrl: `/points/shop/app/${appid}`,
                image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/capsule_184x69.jpg`,
            });
        }

        // 按名称排序
        games.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
        console.log(`[SPSE] 搜索索引构建完成: ${games.length} 款游戏`);
        return games;
    }

    // ==================== 搜索引擎 ====================
    function searchGames(query) {
        const q = String(query || '').trim();
        if (!q || !state.games.length) return [];

        // 优先使用拼音搜索
        if (Pinyin && Pinyin.searchByPinyin) {
            const results = Pinyin.searchByPinyin(q, state.games, {
                limit: SEARCH_LIMIT,
                getName: (g) => g.name,
            });
            return results;
        }

        // 降级：普通子串匹配
        const qLower = q.toLowerCase();
        const matched = [];
        for (const game of state.games) {
            const nameLower = (game.name || '').toLowerCase();
            if (nameLower.includes(qLower)) {
                matched.push(game);
                if (matched.length >= SEARCH_LIMIT) break;
            }
        }
        return matched;
    }

    // ==================== v2.5.0: 搜索框悬停发现面板 ====================
    // 为什么这么做：
    //   点数商店的「来自特卖与活动」入口藏得很深，而玩家最常做的是「去当前特卖看看能换什么」。
    //   这里把「当前/最近一场特卖 + 最近活动 + Steam 热销游戏」做成搜索框的悬停面板，
    //   不用输入任何字符，光标一停就能直达 /points/shop/app/<appid>。
    //
    // 数据口径（参考 steam-badges-card-view 的活动勋章表与市场口径）：
    //   ① 活动 appid 列表：点数商店目录页 #application_config[data-loyaltystore] 内嵌 JSON
    //      （eligible_apps.apps[] 的 event_app / has_items_anyone_can_purchase 字段，
    //       和商店自己渲染「来自特卖与活动」用的是同一份数据；gzip 后约 66KB）
    //   ② 活动名称与封面：IStoreBrowseService/GetItems（一次请求批量解析，type=14 即活动页）
    //   ③ 热卖游戏：/api/featuredcategories 的 top_sellers + specials（含折扣与中文名）
    //   ④ 兜底：SEASONAL_SALE_FALLBACK 静态特卖表。当年/当季活动还没上线时，
    //      自动沿用上一场（例：2027 年初冬季特卖没开始 → 仍显示 2026 年秋季/冬季特卖）
    //
    // 缓存：目录 7 天 / 名称 30 天 / 热销 1 小时；页面空闲时预热，悬停即有数据。

    const REFRESH_ICON_SVG =
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">' +
        '<polyline points="23 4 23 10 17 10"></polyline>' +
        '<polyline points="1 20 1 14 7 14"></polyline>' +
        '<path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>';

    const discovery = {
        data: null,          // { current, others, hot, hasSet, hint }
        loading: null,       // Promise | null
        error: null,
        open: false,
        activeIdx: -1,
        closeTimer: null,
        hoverTimer: null,
        pointer: null,       // 最后一次鼠标位置 {x, y}：收面板前确认指针是否还压在热区上
        suppressClose: false, // 面板上按下鼠标期间，禁止失焦触发收起
        retryAt: 0,
    };

    function readDiscoveryCache() {
        try {
            const cached = GM_getValue(DISCOVERY_CACHE_KEY, null);
            if (cached && cached.v === DISCOVERY_CACHE_VERSION) return cached;
        } catch (e) { /* ignore */ }
        return null;
    }

    function writeDiscoveryCache(cache) {
        try { GM_setValue(DISCOVERY_CACHE_KEY, cache); } catch (e) { /* 配额/权限失败不影响主流程 */ }
    }

    function detectStoreCountry() {
        try {
            const el = document.getElementById('application_config');
            if (el && el.dataset && el.dataset.config) {
                const cfg = JSON.parse(el.dataset.config);
                if (cfg && cfg.COUNTRY) return String(cfg.COUNTRY);
            }
        } catch (e) { /* ignore */ }
        return '';
    }

    function seasonLabel(key) {
        const zh = { spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季' };
        const en = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
        return (isZh ? zh : en)[key] || (isZh ? '活动' : 'Event');
    }

    /** 当前日期对应的 Steam 特卖季（12-2 月都算冬季，冬季特卖会跨年） */
    function expectedSeason(d) {
        const m = (d || new Date()).getMonth() + 1;
        if (m >= 3 && m <= 5) return 'spring';
        if (m >= 6 && m <= 8) return 'summer';
        if (m >= 9 && m <= 11) return 'autumn';
        return 'winter';
    }

    function classifyEventName(name) {
        const s = String(name || '');
        const ym = s.match(/(20\d{2})/);
        let season = '';
        if (/春季|春促|spring/i.test(s)) season = 'spring';
        else if (/夏季|夏日|夏促|summer/i.test(s)) season = 'summer';
        else if (/秋季|秋促|autumn|fall sale/i.test(s)) season = 'autumn';
        else if (/冬季|冬促|winter/i.test(s)) season = 'winter';
        return {
            year: ym ? Number(ym[1]) : 0,
            season: season,
            isSale: /特卖|特價|特价|sale|セール|세일/i.test(s),
        };
    }

    function eventRank(ev) {
        return (ev.year || 0) * 10 + (SEASON_ORDER[ev.season] || 0);
    }

    function fallbackEvent(appid) {
        for (let i = 0; i < SEASONAL_SALE_FALLBACK.length; i++) {
            if (SEASONAL_SALE_FALLBACK[i].appid === appid) return SEASONAL_SALE_FALLBACK[i];
        }
        return null;
    }

    /** 解析点数商店目录页：活动 appid + 全站「有点数物品」的 appid 集合 */
    function parseLoyaltyCatalog(html) {
        const m = /data-loyaltystore="([^"]+)"/.exec(String(html || ''));
        if (!m) return null;
        let json;
        try {
            // 属性值里的 &quot; 只做实体解码，不执行任何脚本
            const ta = document.createElement('textarea');
            ta.innerHTML = m[1];
            json = JSON.parse(ta.value);
        } catch (e) {
            return null;
        }
        const apps = json && json.eligible_apps && json.eligible_apps.apps;
        if (!Array.isArray(apps)) return null;
        // v2.7.0: 官方点数转换汇率（{unit_spend, points}）—— 市场行情徽标的「≈现金」估算用。
        // 缺失或非法时为 null，估算列直接不显示。
        const pc = json && json.points_conversion;
        const pointsConversion = (pc && Number(pc.points) > 0 && Number(pc.unit_spend) > 0)
            ? { unitSpend: Number(pc.unit_spend), points: Number(pc.points) }
            : null;
        const hasItems = [];
        const events = [];
        apps.forEach((app) => {
            if (!app || !app.appid) return;
            // apps 里的条目 = 该 app 在点数商店有物品；flag 只表示「任何人可买」，
            // 用来判断热卖游戏有没有物品会误伤「仅拥有者可买」的游戏。
            hasItems.push(app.appid);
            if (app.event_app && app.has_items_anyone_can_purchase) events.push({ appid: app.appid });
        });
        events.sort((a, b) => b.appid - a.appid);
        return { events: events.slice(0, DISCOVERY_MAX_EVENTS), hasItems: hasItems, pointsConversion: pointsConversion };
    }

    async function fetchLoyaltyCatalog() {
        const url = LOYALTY_EVENTS_URL + '?l=' + (isZh ? 'schinese' : 'english');
        const html = await gmGetText(url, 25000);
        return parseLoyaltyCatalog(html);
    }

    // ==================== v2.7.0 纯函数区：市场行情（实验） ====================
    // 口径对齐 steam-badges-card-view：app 753 物品 = Steam 5% + 发行商 10%（iterative 逼近）。
    // 本区块全部无 DOM / 无网络依赖，可被 test/market-badge.test.mjs 单独求值。

    const SPSE_STEAM_FEE_PCT = 0.05;
    const SPSE_PUBLISHER_FEE_PCT = 0.10;

    function spseCalcFees(receivedAmount, publisherFeePct, steamFeePct) {
        const steamFee = Math.max(Math.floor(receivedAmount * steamFeePct), 1);
        const pubFee = publisherFeePct > 0 ? Math.max(Math.floor(receivedAmount * publisherFeePct), 1) : 0;
        return { fees: steamFee + pubFee, amount: receivedAmount + steamFee + pubFee };
    }

    /** 买家支付 cents → 卖家到手 cents（与 Steam 官方迭代算法一致，口径同徽章脚本 _calculateSellerReceives） */
    function spseNetOfCents(buyerPaysCents) {
        const amount = Math.round(Number(buyerPaysCents));
        if (!Number.isFinite(amount) || amount <= 0) return null;
        let received = Math.max(1, parseInt(amount / (SPSE_STEAM_FEE_PCT + SPSE_PUBLISHER_FEE_PCT + 1), 10));
        let fees = spseCalcFees(received, SPSE_PUBLISHER_FEE_PCT, SPSE_STEAM_FEE_PCT);
        let iterations = 0, everUndershot = false;
        while (fees.amount !== amount && iterations < 100) {
            if (fees.amount > amount) {
                if (everUndershot) {
                    fees = spseCalcFees(received - 1, SPSE_PUBLISHER_FEE_PCT, SPSE_STEAM_FEE_PCT);
                    fees.fees += amount - fees.amount;
                    fees.amount = amount;
                    break;
                }
                received--;
            } else {
                everUndershot = true;
                received++;
            }
            fees = spseCalcFees(received, SPSE_PUBLISHER_FEE_PCT, SPSE_STEAM_FEE_PCT);
            iterations++;
        }
        return { net: received, fees: fees.fees };
    }

    /** priceoverview 的本地化价格串 → {cents, prefix}。"¥ 1,234.56" / "1.234,56€" / "USD 1.00" 都能吃 */
    function spseParsePriceString(s) {
        if (typeof s !== 'string' || !s.trim()) return null;
        const t = s.trim();
        const prefix = (t.match(/^[^\d]+/) || [''])[0].trim();
        const num = t.replace(/^[^\d]+/, '').replace(/[^\d.,].*$/, '').trim();
        if (!num) return null;
        const commaAt = num.indexOf(','), dotAt = num.indexOf('.');
        const hasComma = commaAt >= 0, hasDot = dotAt >= 0;
        let norm = num;
        if (hasComma && hasDot) {
            norm = (commaAt < dotAt) ? num.replace(/,/g, '') : num.replace(/\./g, '').replace(',', '.');
        } else if (hasComma) {
            // "1,234" 千分位 vs "1,23" 小数逗号：按末段位数判
            norm = /,\d{1,2}$/.test(num) ? num.replace(',', '.') : num.replace(/,/g, '');
        }
        const v = parseFloat(norm);
        if (!Number.isFinite(v) || v <= 0) return null;
        return { cents: Math.round(v * 100), prefix: prefix };
    }

    /** cents → "1,234.56"（带千分位） */
    function spseFormatCents(cents) {
        if (!Number.isFinite(cents) || cents <= 0) return '';
        return (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    /** 市场挂单 URL → market_hash_name（decode 失败回退原文；不写引号进正则，方便测试切片） */
    function spseMarketHashFromUrl(url) {
        const m = /\/market\/listings\/753\/([^\/?#]+)/.exec(String(url || ''));
        if (!m) return null;
        let hash = m[1].split('"')[0].split("'")[0];
        try { return decodeURIComponent(hash); } catch (e) { return hash; }
    }

    /** 官方转换汇率 {unitSpend, points} + 点数成本 → 估算现金额度（小数，非 cents） */
    function spsePointsToCash(pointsCost, conversion) {
        if (!conversion || !Number.isFinite(pointsCost) || pointsCost <= 0) return null;
        if (!Number.isFinite(conversion.unitSpend) || conversion.unitSpend <= 0) return null;
        if (!Number.isFinite(conversion.points) || conversion.points <= 0) return null;
        return pointsCost * conversion.unitSpend / conversion.points;
    }

    /** 行情缓存裁剪：超过 cap 时按时间戳淘汰最旧的（油猴 GM 存储体检教训：单键必须小而稳） */
    function spseTrimPriceCache(cache, cap) {
        if (!cache || typeof cache !== 'object') return {};
        const keys = Object.keys(cache);
        if (keys.length <= cap) return cache;
        keys.sort((a, b) => ((cache[a] && cache[a].t) || 0) - ((cache[b] && cache[b].t) || 0));
        for (let i = 0; i < keys.length - cap; i++) delete cache[keys[i]];
        return cache;
    }

    /** 徽标 HTML。info: {priceText, netCents, estCash, estHint}；net 非法时返回空串（不打扰） */
    function spseMarketBadgeHtml(info) {
        if (!info || !Number.isFinite(info.netCents) || info.netCents <= 0) return '';
        const est = (Number.isFinite(info.estCash) && info.estCash > 0)
            ? '<span class="spse-mkt-est" title="' + escHtml(info.estHint || '') + '">≈' + escHtml(spseFormatCents(Math.round(info.estCash * 100))) + '</span>'
            : '';
        return '<span class="spse-mkt-badge"><span class="spse-mkt-price">' + escHtml(info.priceText) + '</span>' +
            '<span class="spse-mkt-net">' + escHtml(info.netPrefix || '') + escHtml(spseFormatCents(info.netCents)) + '</span>' +
            est + '</span>';
    }

    /** 从市场链接所在容器尽力探测点数成本（实验：找不到就不出「≈现金」，绝不打扰主流程） */
    function spseProbePointsCost(anchor) {
        try {
            let el = anchor;
            for (let i = 0; i < 6 && el; i++) el = el.parentElement;
            if (!el) return null;
            const hit = /(\d{1,6}(?:,\d{3})*)\s*(?:点|points)/i.exec(el.textContent || '');
            if (!hit) return null;
            const n = parseInt(hit[1].replace(/,/g, ''), 10);
            return Number.isFinite(n) && n > 0 ? n : null;
        } catch (e) { return null; }
    }

    function storeItemImage(item) {
        const assets = item && item.assets;
        if (!assets || !assets.asset_url_format) return '';
        const file = assets.header || assets.header_2x || assets.main_capsule || assets.capsule || '';
        if (!file) return '';
        return 'https://shared.akamai.steamstatic.com/store_item_assets/' +
            String(assets.asset_url_format).replace('${FILENAME}', file);
    }

    /** 批量取活动名称/封面（GetItems 支持一次多个 appid，比逐个 appdetails 省请求） */
    async function fetchStoreNames(appids) {
        const ids = [...new Set((appids || []).map(Number).filter(Boolean))];
        if (!ids.length) return {};
        const input = {
            ids: ids.map((appid) => ({ appid: appid })),
            context: {
                language: isZh ? 'schinese' : 'english',
                country_code: detectStoreCountry(),
            },
            data_request: { include_basic_info: true, include_assets: true },
        };
        const url = STORE_BROWSE_URL + '?input_json=' + encodeURIComponent(JSON.stringify(input));
        const res = await gmFetch(url, { json: true, timeout: 20000 });
        const items = (res && res.response && res.response.store_items) || [];
        const out = {};
        items.forEach((item) => {
            if (!item || !item.appid || !item.name || item.success === 0) return;
            out[item.appid] = { n: item.name, img: storeItemImage(item), t: item.type || 0 };
        });
        return out;
    }

    /** Steam 热销榜 + 当前特惠（同一条目只保留一次，热销优先） */
    async function fetchHotGames() {
        const cc = detectStoreCountry();
        let url = 'https://store.steampowered.com/api/featuredcategories?l=' + (isZh ? 'schinese' : 'english');
        if (cc) url += '&cc=' + encodeURIComponent(cc);
        const res = await gmFetch(url, { json: true, timeout: 15000 });
        const seen = new Set();
        const out = [];
        ['top_sellers', 'specials'].forEach((key) => {
            const list = res && res[key] && res[key].items;
            if (!Array.isArray(list)) return;
            list.forEach((item) => {
                const id = Number(item && item.id);
                if (!id || seen.has(id)) return;
                seen.add(id);
                out.push({
                    id: id,
                    name: item.name || '',
                    img: item.small_capsule_image || item.header_image || '',
                    discount: Number(item.discount_percent) || 0,
                    section: key === 'specials' ? 'special' : 'top',
                });
            });
        });
        return out.slice(0, 16);
    }

    /** 把缓存/新数据整理成渲染模型：当前特卖（含回退提示）+ 最近活动 + 热卖 */
    function applyDiscoveryCache(cache) {
        const hasSet = new Set();
        String((cache && cache.apps) || '').split(',').forEach((x) => {
            const n = Number(x);
            if (n) hasSet.add(n);
        });

        const events = ((cache && cache.events) || []).map((entry) => {
            const fb = fallbackEvent(entry.appid);
            const info = (cache.names && cache.names[entry.appid]) || {};
            const name = info.n || (fb ? (isZh ? fb.zh : fb.en) : '');
            const meta = classifyEventName(name);
            return {
                appid: entry.appid,
                name: name,
                named: !!name,
                img: info.img || '',
                year: meta.year || (fb ? fb.year : 0),
                season: meta.season || (fb ? fb.season : ''),
                isSale: meta.isSale || !!fb,
            };
        }).filter((ev) => ev.named);   // 名称解析不出来（活动页已下架）就不占位置

        const sales = events.filter((ev) => ev.isSale)
            .sort((a, b) => eventRank(b) - eventRank(a) || b.appid - a.appid);
        // 极端情况：近 12 个活动全是游戏节，特卖被挤出解析窗口 → 用静态表最近一场兜底
        if (!sales.length && SEASONAL_SALE_FALLBACK.length) {
            const fb = SEASONAL_SALE_FALLBACK[0];
            sales.push({
                appid: fb.appid,
                name: isZh ? fb.zh : fb.en,
                img: '',
                year: fb.year,
                season: fb.season,
                isSale: true,
            });
        }
        const current = sales[0] || events.slice().sort((a, b) => b.appid - a.appid)[0] || null;
        const others = events.filter((ev) => !current || ev.appid !== current.appid)
            .sort((a, b) => b.appid - a.appid)
            .slice(0, 2);

        // 热卖榜：有点数物品的排前面（组内保持 Steam 原顺序），标题里说明灰点含义
        let hot = ((cache && cache.hot) || []).map((it) => ({
            appid: Number(it.id) || 0,
            name: it.name || '',
            img: it.img || '',
            discount: Number(it.discount) || 0,
        })).filter((it) => it.appid);
        if (hasSet.size) {
            hot = hot.slice().sort((a, b) => (hasSet.has(b.appid) ? 1 : 0) - (hasSet.has(a.appid) ? 1 : 0));
        }
        hot = hot.slice(0, DISCOVERY_MAX_HOT);

        discovery.data = {
            current: current,
            others: others,
            hot: hot,
            hasSet: hasSet,
            hint: discoveryHint(current),
        };
    }

    /**
     * 季节交替 / 跨年提示。
     * 例：2027 年 1 月只在目录里查到 2026 年秋季特卖 → 提示「2027 年冬季特卖尚未开始 · 沿用 2026 年数据」。
     * 冬季特卖会跨年（12 月开、次年 1 月结束），所以 year-1 的冬季特卖视为当季。
     */
    function discoveryHint(current) {
        if (!current || !current.season) return '';
        const now = new Date();
        const year = now.getFullYear();
        const exp = expectedSeason(now);
        const isWinterCarry = exp === 'winter' && current.season === 'winter' && current.year === year - 1;
        if (current.season === exp && (current.year === year || isWinterCarry)) return '';
        const parts = [];
        if (isZh) {
            parts.push(year + ' 年' + seasonLabel(exp) + '特卖尚未开始');
            if (current.year && current.year < year) parts.push('沿用 ' + current.year + ' 年数据');
        } else {
            parts.push(seasonLabel(exp) + ' sale ' + year + ' has not started');
            if (current.year && current.year < year) parts.push('showing ' + current.year + ' data');
        }
        return parts.join(' · ');
    }

    /**
     * 读取发现数据（单飞）。force=true 时无视 TTL 重新抓取，但保留旧数据渲染，
     * 避免刷新时面板闪成骨架屏。
     */
    function ensureDiscovery(force) {
        if (discovery.loading) return discovery.loading;

        const now = Date.now();
        const cached = readDiscoveryCache();
        const hasEvents = !!(cached && cached.events && cached.events.length);
        const catalogStale = !!force || !hasEvents || !cached.catalogAt || (now - cached.catalogAt > DISCOVERY_CATALOG_TTL);
        const hotStale = !!force || !cached || !cached.hot || !cached.hot.length || !cached.hotAt || (now - cached.hotAt > DISCOVERY_HOT_TTL);

        if (cached) applyDiscoveryCache(cached);

        if (!catalogStale && !hotStale) {
            discovery.error = null;
            renderDiscovery();
            return Promise.resolve(discovery.data);
        }
        if (!force && discovery.retryAt && now < discovery.retryAt) {
            renderDiscovery();
            return Promise.resolve(discovery.data);
        }

        discovery.error = null;
        discovery.loading = (async () => {
            const next = cached
                ? JSON.parse(JSON.stringify(cached))
                : { v: DISCOVERY_CACHE_VERSION, events: [], apps: '', names: {}, hot: [] };
            if (!next.names || typeof next.names !== 'object') next.names = {};

            const jobs = [];
            if (catalogStale) {
                jobs.push((async () => {
                    const catalog = await fetchLoyaltyCatalog();
                    if (!catalog || !catalog.events.length) throw new Error('catalog empty');
                    next.events = catalog.events;
                    next.apps = catalog.hasItems.join(',');
                    next.catalogAt = Date.now();
                    // v2.7.0: 官方点数转换汇率 → 市场行情徽标「≈现金」估算用（缺则 null）
                    state.pointsConversion = catalog.pointsConversion || null;
                })());
            }
            if (hotStale) {
                jobs.push((async () => {
                    const hot = await fetchHotGames();
                    if (!hot.length) throw new Error('hot empty');
                    next.hot = hot;
                    next.hotAt = Date.now();
                })());
            }

            const settled = await Promise.allSettled(jobs);
            const rejected = settled.filter((r) => r.status === 'rejected');

            // 目录失败 → 静态特卖表兜底（这就是「沿用上一场」的数据基础）
            if (!next.events || !next.events.length) {
                next.events = SEASONAL_SALE_FALLBACK.slice(0, DISCOVERY_MAX_EVENTS).map((x) => ({ appid: x.appid }));
            }

            // 活动名称：缺哪个补哪个；解析不出来的 appid 记 24 小时，避免每次悬停都重试
            const nowTs = Date.now();
            const namesFail = {};
            Object.keys(next.namesFail || {}).forEach((id) => {
                if (nowTs - next.namesFail[id] < 24 * 60 * 60 * 1000) namesFail[id] = next.namesFail[id];
            });
            next.namesFail = namesFail;
            const missing = next.events
                .map((entry) => entry.appid)
                .filter((appid) => !next.names[appid] && !next.namesFail[appid]);
            const namesCooling = next.namesTryAt && (Date.now() - next.namesTryAt < 10 * 60 * 1000);
            if (missing.length && !namesCooling) {
                try {
                    const names = await fetchStoreNames(missing);
                    Object.assign(next.names, names);
                    next.namesAt = Date.now();
                    missing.forEach((appid) => {
                        if (!names[appid]) next.namesFail[appid] = Date.now();
                    });
                } catch (e) {
                    next.namesTryAt = Date.now();
                }
            }

            // 名称缓存只留最近 60 个，避免 GM 存储无限长
            const keep = Object.keys(next.names);
            if (keep.length > 60) {
                const trimmed = {};
                keep.slice(-60).forEach((k) => { trimmed[k] = next.names[k]; });
                next.names = trimmed;
            }

            if (rejected.length === settled.length) {
                discovery.error = (rejected[0].reason && rejected[0].reason.message) || 'load failed';
                discovery.retryAt = Date.now() + 60 * 1000;
                if (force) toast.error(i18n.disLoadFail);
                console.warn('[SPSE] 发现面板数据加载失败:', discovery.error);
            } else {
                discovery.retryAt = 0;
                writeDiscoveryCache(next);
            }
            applyDiscoveryCache(next);
        })().catch((e) => {
            discovery.error = (e && e.message) || 'load failed';
            discovery.retryAt = Date.now() + 60 * 1000;
            console.warn('[SPSE] 发现面板加载异常:', e);
        }).finally(() => {
            discovery.loading = null;
            renderDiscovery();
        });

        renderDiscovery();   // 让刷新按钮立刻转圈（旧数据仍可读）
        return discovery.loading;
    }

    /** 缩略图：主图 404 时回落到通用的 capsule_184x69，再失败就露出渐变底（不留空洞） */
    function discoveryThumbHtml(img, appid, extraClass) {
        const fallback = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + appid + '/capsule_184x69.jpg';
        const src = img || fallback;
        const cls = 'spse-dis-thumb' + (extraClass ? ' ' + extraClass : '');
        const triedFallback = src === fallback ? '1' : '0';
        return '<span class="' + cls + '"><img src="' + escHtml(src) + '" alt="" loading="lazy"' +
            ' data-fallback="' + escHtml(fallback) + '" data-fb="' + triedFallback + '"' +
            ' onerror="if(this.dataset.fb===\'1\'){this.style.display=\'none\'}else{this.dataset.fb=\'1\';this.src=this.dataset.fallback}"></span>';
    }

    function discoveryHeroHtml(ev, live) {
        const url = 'https://store.steampowered.com/points/shop/app/' + ev.appid;
        const meta = [];
        if (ev.year) meta.push(String(ev.year));
        if (ev.season) meta.push(seasonLabel(ev.season));
        meta.push(i18n.disView);
        // v2.7.0: 点数余额 chip（数据来自点数面板缓存，读不到就不显示）
        const ptsBal = (pointsState && pointsState.data && pointsState.data.balance != null) ? pointsState.data.balance : null;
        const ptsChip = (ptsBal != null)
            ? '<span class="spse-dis-chip spse-dis-chip--pts">' + escHtml(i18n.disPtsBal) + ' ' + Number(ptsBal).toLocaleString('en-US') + '</span>'
            : '';
        const bg = ev.img
            ? '<span class="spse-dis-hero-bg" style="background-image:url(&quot;' + escHtml(ev.img) + '&quot;)"></span><span class="spse-dis-hero-shade"></span>'
            : '<span class="spse-dis-hero-shade"></span>';
        return '<a class="spse-dis-hero" href="' + url + '" data-appid="' + ev.appid + '" data-name="' + escHtml(ev.name) + '" title="' + escHtml(ev.name) + '">' +
            bg +
            '<span class="spse-dis-hero-body">' +
                '<span class="spse-dis-hero-name">' + escHtml(ev.name) + '</span>' +
                '<span class="spse-dis-hero-meta"><span class="spse-dis-chip">' + escHtml(live ? i18n.disLive : i18n.disRecent) + '</span>' +
                    ptsChip + escHtml(meta.join(' · ')) + '</span>' +
            '</span></a>';
    }

    function discoveryEventRowHtml(ev) {
        const url = 'https://store.steampowered.com/points/shop/app/' + ev.appid;
        return '<a class="spse-dis-row" href="' + url + '" data-appid="' + ev.appid + '" data-name="' + escHtml(ev.name) + '" title="' + escHtml(ev.name) + '">' +
            discoveryThumbHtml(ev.img, ev.appid) +
            '<span class="spse-dis-row-main"><span class="spse-dis-row-name">' + escHtml(ev.name) + '</span></span>' +
            '<span class="spse-dis-tag">' + escHtml(ev.isSale ? i18n.disTagSale : i18n.disTagEvent) + '</span></a>';
    }

    function discoveryHotRowHtml(game, hasSet) {
        const url = 'https://store.steampowered.com/points/shop/app/' + game.appid;
        const known = hasSet && hasSet.size > 0;
        const noItems = known && !hasSet.has(game.appid);
        const owned = !!(state.ownedAppIds && state.ownedAppIds.has(game.appid));
        const tags = [];
        if (game.discount > 0) tags.push('<span class="spse-dis-tag spse-dis-tag--discount">-' + game.discount + '%</span>');
        if (noItems) tags.push('<span class="spse-dis-no-dot" title="' + escHtml(i18n.disNoItemsHint) + '"></span>');
        const title = [game.name, noItems ? i18n.disNoItemsHint : '', owned ? i18n.disOwned : ''].filter(Boolean).join(' · ');
        // v2.6: chip 与主链接平级放在 .spse-dis-row-wrap 里（<a> 不能嵌套 <a>）
        return '<div class="spse-dis-row-wrap">' +
            '<a class="spse-dis-row" href="' + url + '"' +
            ' data-appid="' + game.appid + '" data-name="' + escHtml(game.name) + '"' +
            ' title="' + escHtml(title) + '">' +
            discoveryThumbHtml(game.img, game.appid) +
            '<span class="spse-dis-row-main">' +
                '<span class="spse-dis-row-name">' + escHtml(game.name) + '</span>' +
                (owned ? '<span class="spse-dis-owned-dot" title="' + escHtml(i18n.disOwned) + '"></span>' : '') +
            '</span>' +
            tags.join('') + '</a>' +
            spseGameLinksHtml(game.appid, game.name) +
            '</div>';
    }

    function discoverySkeletonHtml() {
        return '<div class="spse-dis-skel"></div><div class="spse-dis-skel"></div>' +
            '<div class="spse-dis-skel"></div><div class="spse-dis-skel"></div>';
    }

    function renderDiscovery() {
        const panel = document.getElementById('spse-discovery');
        if (!panel) return;
        const keepScroll = panel.scrollTop;   // 悬停期间重绘不清零滚动位置

        if (!discovery.data && discovery.loading) {
            panel.innerHTML = discoverySkeletonHtml();
            return;
        }
        const data = discovery.data;
        if (!data || (!data.current && !data.hot.length)) {
            panel.innerHTML = '<div class="spse-dis-empty">' + escHtml(i18n.disLoadFail) +
                '<br><button type="button" class="spse-dis-retry" id="spse-dis-retry">' + escHtml(i18n.disRetry) + '</button></div>';
            return;
        }

        const parts = [];
        parts.push('<div class="spse-dis-head">' +
            '<span class="spse-dis-head-title">' + escHtml(i18n.disTitle) + '</span>' +
            '<button type="button" class="spse-dis-refresh' + (discovery.loading ? ' spse-dis-spin' : '') + '" id="spse-dis-refresh" title="' +
                escHtml(i18n.disRefresh) + '">' + REFRESH_ICON_SVG + '</button>' +
            '</div>');

        if (data.current) {
            parts.push('<div class="spse-dis-sec">');
            parts.push('<div class="spse-dis-label">' + escHtml(i18n.disSales) + '</div>');
            parts.push(discoveryHeroHtml(data.current, !data.hint));
            if (data.hint) parts.push('<div class="spse-dis-hint">' + escHtml(data.hint) + '</div>');
            data.others.forEach((ev) => parts.push(discoveryEventRowHtml(ev)));
            parts.push('</div>');
        }

        if (data.hot.length) {
            const known = data.hasSet && data.hasSet.size > 0;
            const dimCount = known ? data.hot.filter((g) => !data.hasSet.has(g.appid)).length : 0;
            const sub = dimCount ? (i18n.disHotSub + ' · ' + i18n.disDimHint) : i18n.disHotSub;
            parts.push('<div class="spse-dis-sec">');
            parts.push('<div class="spse-dis-label">' + escHtml(i18n.disHot) +
                '<span class="spse-dis-label-sub">' + escHtml(sub) + '</span></div>');
            data.hot.forEach((game) => parts.push(discoveryHotRowHtml(game, data.hasSet)));
            parts.push('</div>');
        }

        parts.push('<div class="spse-dis-foot">' +
            escHtml(i18n.disFoot.replace('{n}', String(state.games.length || 0))) + '</div>');
        panel.innerHTML = parts.join('');
        if (keepScroll) panel.scrollTop = keepScroll;
    }

    function bindDiscoveryPanel(panel) {
        if (!panel || panel.dataset.spseBound === '1') return;
        panel.dataset.spseBound = '1';

        panel.addEventListener('mouseenter', () => {
            if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
            discovery.closeTimer = null;
            clearTimeout(discovery.hoverTimer);
        });
        panel.addEventListener('mouseleave', () => {
            discovery.suppressClose = false;
            scheduleDiscoveryClose();
        });
        // 指针压在列表项上时同步高亮：方向键可以从当前悬停项接着往下走
        panel.addEventListener('mouseover', (ev) => {
            const t = ev.target;
            if (!t || !t.closest) return;
            // v2.6: chip 排在 <a> 之外，悬停 chip 时回落到同一行的主链接
            const wrap = t.closest('.spse-dis-row-wrap');
            const row = t.closest('a[data-appid]') || (wrap ? wrap.querySelector('a[data-appid]') : null);
            if (!row) return;
            const items = [...panel.querySelectorAll('a[data-appid]')];
            const idx = items.indexOf(row);
            if (idx < 0) return;
            discovery.activeIdx = idx;
            items.forEach((el, i) => el.classList.toggle('spse-dis-active', i === idx));
        });
        // 在面板上按下鼠标：这段时间不要因为输入框失焦而收起
        panel.addEventListener('mousedown', () => {
            discovery.suppressClose = true;
            if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
            discovery.closeTimer = null;
        });
        panel.addEventListener('mouseup', () => {
            setTimeout(() => { discovery.suppressClose = false; }, 0);
        });
        panel.addEventListener('click', (ev) => {
            if (ev.target.closest('#spse-dis-refresh') || ev.target.closest('#spse-dis-retry')) {
                ev.preventDefault();
                ensureDiscovery(true);
                renderDiscovery();
                return;
            }
            const link = ev.target.closest('a[data-appid]');
            if (!link) return;
            ev.preventDefault();
            const appid = Number(link.dataset.appid);
            if (!appid) return;
            jumpToGame({
                appid: appid,
                name: link.dataset.name || ('AppID ' + appid),
                pointsShopUrl: '/points/shop/app/' + appid,
            });
            closeDiscovery();
        });
    }

    /** 指针是否落在矩形内（pad 为容错边距，边缘切换时不至于掉出去） */
    function rectHasPoint(rect, x, y, pad) {
        if (!rect) return false;
        const p = typeof pad === 'number' ? pad : 4;
        return x >= rect.left - p && x <= rect.right + p && y >= rect.top - p && y <= rect.bottom + p;
    }

    /** 指针是否落在任意一个矩形内（面板热区由「输入框 + 面板」几块拼成） */
    function pointInAnyRect(rects, x, y, pad) {
        if (!Array.isArray(rects) || !rects.length) return false;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
        return rects.some((r) => rectHasPoint(r, x, y, pad));
    }

    /** 指针是否还在「搜索框 + 发现面板」这条连续热区里（用于收面板前的最后确认） */
    function pointerInDiscoveryZone() {
        const pt = discovery.pointer;
        if (!pt) return false;
        const rects = ['spse-search-container', 'spse-discovery']
            .map((id) => document.getElementById(id))
            .filter((el) => el && typeof el.getBoundingClientRect === 'function')
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.height > 0);
        return pointInAnyRect(rects, pt.x, pt.y, 8);
    }

    function positionDiscovery() {
        const panel = document.getElementById('spse-discovery');
        const input = document.getElementById('spse-search-input');
        const container = document.getElementById('spse-search-container');
        if (!panel || !input) return false;
        // 输入框被滚出可视区（侧栏滚动 / SPA 重排）时不再跟着浮到屏外
        const ir = input.getBoundingClientRect();
        if (ir.bottom < 0 || ir.top > window.innerHeight - 24) {
            closeDiscovery();
            return false;
        }
        // 和左侧边栏同宽：容器是 sidebar 里的块级元素，border-box 宽即侧栏列宽
        const anchor = container || input;
        const rect = anchor.getBoundingClientRect();
        const width = Math.min(rect.width, window.innerWidth - 16);
        let left = rect.left;
        if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
        panel.style.top = (ir.bottom + 6) + 'px';
        panel.style.left = left + 'px';
        panel.style.width = width + 'px';
        return true;
    }

    function openDiscovery() {
        const panel = document.getElementById('spse-discovery');
        const input = document.getElementById('spse-search-input');
        if (!panel || !input) return;
        if (String(input.value || '').trim()) return;
        if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
        discovery.closeTimer = null;
        discovery.suppressClose = false;
        if (discovery.open) {
            // 已经展开：只贴回位置，不重建内容 —— 否则悬停/滚动时列表会被重绘、滚动位置被清零
            positionDiscovery();
            ensureDiscovery(false);
            return;
        }
        if (!positionDiscovery()) return;
        panel.classList.add('spse-show');
        discovery.open = true;
        discovery.activeIdx = -1;
        renderDiscovery();
        ensureDiscovery(false);
    }

    function closeDiscovery() {
        if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
        discovery.closeTimer = null;
        discovery.open = false;
        discovery.activeIdx = -1;
        const panel = document.getElementById('spse-discovery');
        if (!panel) return;
        panel.classList.remove('spse-show');
        panel.querySelectorAll('.spse-dis-active').forEach((el) => el.classList.remove('spse-dis-active'));
    }

    /**
     * 延迟收起发现面板。到期时再确认一次，任一条成立就不收：
     * 1) 指针还在输入框 / 面板构成的连续热区里（这是「鼠标一动下拉就消失」的直接修复）；
     * 2) 还没产生过鼠标位置（纯键盘聚焦打开），交给 Esc / 点击外部 / 输入内容来收。
     */
    function scheduleDiscoveryClose(delay) {
        if (discovery.suppressClose) return;
        if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
        const wait = typeof delay === 'number' ? delay : 320;
        discovery.closeTimer = setTimeout(() => {
            discovery.closeTimer = null;
            if (discovery.suppressClose) return;
            if (pointerInDiscoveryZone()) return;
            const input = document.getElementById('spse-search-input');
            const focusedEmpty = !!input && document.activeElement === input && !String(input.value || '').trim();
            if (focusedEmpty && !discovery.pointer) return;
            closeDiscovery();
        }, wait);
    }

    function navigateDiscovery(dir) {
        const panel = document.getElementById('spse-discovery');
        if (!panel || !discovery.open) return false;
        const items = [...panel.querySelectorAll('a[data-appid]')];
        if (!items.length) return false;
        let idx = discovery.activeIdx + dir;
        if (idx < 0) idx = items.length - 1;
        if (idx >= items.length) idx = 0;
        discovery.activeIdx = idx;
        items.forEach((el, i) => el.classList.toggle('spse-dis-active', i === idx));
        items[idx].scrollIntoView({ block: 'nearest' });
        return true;
    }

    function activateDiscoveryItem() {
        const panel = document.getElementById('spse-discovery');
        if (!panel || !discovery.open || discovery.activeIdx < 0) return false;
        const item = panel.querySelectorAll('a[data-appid]')[discovery.activeIdx];
        if (!item) return false;
        item.click();
        return true;
    }

    /** 页面空闲时预热，让第一次悬停就能直接出内容 */
    function warmDiscovery() {
        const run = () => { ensureDiscovery(false); };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(run, { timeout: 4000 });
        } else {
            setTimeout(run, 1500);
        }
    }

    // ==================== v2.2: 点数历史 ====================
    // /pointssummary/ 是账户页上的汇总表（购买 / 退款 / 已兑换 / 余额）。
    // 侧栏把这些变化收成一条小曲线；历史页本身再挂分析看板。
    const pointsState = { loading: false, data: null, error: null };
    let _sparkSeq = 0;

    function gmGetText(url, timeout) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                timeout: timeout || 20000,
                onload(r) {
                    const finalUrl = r.finalUrl || '';
                    if (/\/login(?:\/|\?|$)/i.test(finalUrl)) reject(new Error('login'));
                    else if (r.status >= 200 && r.status < 300) resolve(r.responseText || '');
                    else reject(new Error('HTTP ' + r.status));
                },
                onerror: () => reject(new Error('Network error')),
                ontimeout: () => reject(new Error('Timeout')),
            });
        });
    }

    function parseLooseInt(text) {
        const s = String(text == null ? '' : text).replace(/\u00a0/g, ' ').trim();
        const m = s.match(/[−–+-]?\d[\d,，.\s]*/);
        if (!m) return null;
        let raw = m[0].replace(/[,，\s]/g, '').replace(/[−–]/g, '-');
        if (/^-?\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');
        else raw = raw.replace(/\./g, '');
        const n = parseInt(raw, 10);
        return Number.isFinite(n) ? n : null;
    }

    function pureAmount(text) {
        const t = String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        if (!/^[−–+-]?\d[\d,，.\s]*$/.test(t)) return null;
        return parseLooseInt(t);
    }

    function isSummaryLabel(label) {
        return /购买|退款|兑换|余额|总数|合计|purchase|refund|redeem|balance|total|award|奖励|ugc|徽章|badge|content awards|用户生成/i.test(label);
    }

    function classifySummary(label) {
        const s = String(label || '');
        const low = s.toLowerCase();
        if (/余额|balance|残高/.test(low)) return 'balance';
        if (/退款|refund/.test(low)) return 'refund';
        if (/兑换|redeem|spent/.test(low)) return 'redeem';
        if (/总数|合計|合计|(^|\s)total(\s|$)/i.test(s)) return 'total';
        if (/购买|purchase|奖励|award|ugc|徽章|badge|content awards|用户生成/.test(low)) return 'earn';
        return 'other';
    }

    function parseSummaryTable(root) {
        if (!root) return null;
        const rows = [];
        root.querySelectorAll('tr').forEach(tr => {
            if (tr.closest && tr.closest('#spse-hx-strip, #spse-hx-modal, #spse-points-panel')) return;
            const cells = [...tr.children].filter(el => el.tagName === 'TD' || el.tagName === 'TH');
            if (cells.length < 2) return;
            let amountCell = null;
            let amount = null;
            for (let i = cells.length - 1; i >= 0; i--) {
                const n = pureAmount(cells[i].textContent);
                if (n != null) { amountCell = cells[i]; amount = n; break; }
            }
            if (amount == null) return;
            const label = cells.filter(c => c !== amountCell)
                .map(c => (c.textContent || '').replace(/查看详情|查看详细|view details|show details|詳細を表示|詳細を見る/ig, ''))
                .join(' ').replace(/\s+/g, ' ').trim();
            if (!label || label.length > 160 || !isSummaryLabel(label)) return;
            const kind = classifySummary(label);
            if (kind === 'other') return;
            if ((kind === 'refund' || kind === 'redeem') && amount > 0) amount = -amount;
            rows.push({ label, amount, kind });
        });
        return finalizeSummary(rows);
    }

    function parseTokenSummary(box) {
        if (!box) return null;
        const cells = [...box.children].filter(el => el.classList && el.classList.contains('cell'));
        const rows = [];
        for (let i = 0; i + 2 < cells.length; i += 3) {
            const label = (cells[i].textContent || '').replace(/\s+/g, ' ').trim();
            let amount = pureAmount(cells[i + 1].textContent);
            if (!label || amount == null) continue;
            const cls = ((cells[i].className || '') + ' ' + (cells[i + 1].className || '')).toLowerCase();
            let kind = 'other';
            if (cls.indexOf('total_current') !== -1) kind = 'balance';
            else if (cls.indexOf('total_spent') !== -1) kind = 'redeem';
            else if (cls.indexOf('total_points') !== -1) kind = 'total';
            else kind = classifySummary(label);
            if (kind === 'other') continue;
            if ((kind === 'refund' || kind === 'redeem') && amount > 0) amount = -amount;
            rows.push({ label: label, amount: amount, kind: kind });
        }
        return finalizeSummary(rows);
    }

    function parsePointsSummaryHtml(html) {
        try {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const box = doc.querySelector('.rewards_token_summary');
            if (box) {
                const parsed = parseTokenSummary(box);
                if (parsed) return parsed;
            }
            let best = null;
            doc.querySelectorAll('table').forEach(table => {
                const parsed = parseSummaryTable(table);
                if (parsed && (!best || parsed.rows.length > best.rows.length)) best = parsed;
            });
            return best || parseSummaryTable(doc.body);
        } catch (e) {
            return null;
        }
    }

    function flowStepLabel(row, earnRows) {
        if (row.kind === 'refund') return i18n.pointsFlowRefund;
        if (row.kind === 'redeem') return i18n.pointsFlowRedeem;
        if (row.kind === 'earn') {
            return earnRows.length > 1 && earnRows.indexOf(row) > 0 ? i18n.pointsFlowEarly : i18n.pointsFlowEarn;
        }
        return row.label.slice(0, 8);
    }

    function buildFlow(rows, balance) {
        const steps = rows.filter(r => r.kind === 'earn' || r.kind === 'refund' || r.kind === 'redeem');
        if (!steps.length) return { flow: [], labels: [] };
        const flow = [0];
        const labels = [i18n.pointsFlowStart];
        const earnRows = steps.filter(r => r.kind === 'earn');
        let cursor = 0;
        steps.forEach(r => {
            cursor += r.amount;
            flow.push(cursor);
            labels.push(flowStepLabel(r, earnRows));
        });
        if (typeof balance === 'number' && Math.abs(flow[flow.length - 1] - balance) > 1) {
            flow.push(balance);
            labels.push(i18n.pointsFlowBalance);
        }
        return { flow, labels };
    }

    function finalizeSummary(rows) {
        if (!rows || !rows.length) return null;
        let earned = 0, refunded = 0, redeemed = 0, balance = null;
        rows.forEach(r => {
            if (r.kind === 'earn') earned += r.amount;
            else if (r.kind === 'refund') refunded += Math.abs(r.amount);
            else if (r.kind === 'redeem') redeemed += Math.abs(r.amount);
            else if (r.kind === 'balance') balance = r.amount;
        });
        if (balance == null && earned === 0 && redeemed === 0) return null;
        const built = buildFlow(rows, balance);
        return {
            balance: balance,
            earned: earned,
            refunded: refunded,
            redeemed: redeemed,
            rows: rows,
            flow: built.flow,
            flowLabels: built.labels,
            months: [],
            events: [],
            fetchedAt: Date.now(),
            partial: false,
        };
    }

    function readPointsCache() {
        try {
            const cached = JSON.parse(GM_getValue(POINTS_HISTORY_CACHE_KEY, 'null'));
            if (cached && cached.data) return cached;
        } catch (e) { /* ignore */ }
        return null;
    }

    function writePointsCache(data) {
        const prev = readPointsCache();
        const merged = Object.assign({}, data);
        if ((!merged.months || !merged.months.length) && prev && prev.data && prev.data.months && prev.data.months.length) {
            merged.months = prev.data.months;
        }
        if ((!merged.events || !merged.events.length) && prev && prev.data && prev.data.events && prev.data.events.length) {
            merged.events = prev.data.events;
        }
        try { GM_setValue(POINTS_HISTORY_CACHE_KEY, JSON.stringify({ data: merged, at: Date.now() })); } catch (e) { /* ignore */ }
        return merged;
    }

    function extractBalanceFromDom() {
        try {
            const root = document.getElementById('points_shop_root');
            if (!root) return null;
            const nodes = root.querySelectorAll('div, span, p');
            for (const el of nodes) {
                const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
                if (!/点数余额|points balance/i.test(own) || own.length > 40) continue;
                const scope = el.parentElement || el;
                const candidates = scope.querySelectorAll('div, span');
                for (const c of candidates) {
                    if (c === el) continue;
                    const n = pureAmount(c.textContent);
                    if (n != null && n >= 0 && (c.textContent || '').trim().length < 16) return n;
                }
            }
        } catch (e) { /* ignore */ }
        return null;
    }

    function fmtPoints(n) {
        return (typeof n === 'number' && Number.isFinite(n)) ? Math.abs(n).toLocaleString() : '—';
    }

    function fmtSigned(n) {
        if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
        const body = Math.abs(n).toLocaleString();
        if (n > 0) return '+' + body;
        if (n < 0) return '−' + body;
        return body;
    }

    function sparklineSvg(values) {
        if (!values || values.length < 2) return '';
        const w = 280, h = 56, pad = 6;
        const id = 'spse-sg-' + (++_sparkSeq);
        let min = values[0], max = values[0];
        values.forEach(v => { if (v < min) min = v; if (v > max) max = v; });
        const span = (max - min) || 1;
        const pts = values.map((v, i) => {
            const x = pad + (i / (values.length - 1)) * (w - pad * 2);
            const y = pad + (1 - (v - min) / span) * (h - pad * 2);
            return [x, y];
        });
        const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        const area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - pad) + ' L' + pts[0][0].toFixed(1) + ' ' + (h - pad) + ' Z';
        const last = pts[pts.length - 1];
        return '<svg class="spse-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
            '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#f0a030" stop-opacity="0.38"/>' +
            '<stop offset="1" stop-color="#f0a030" stop-opacity="0"/></linearGradient></defs>' +
            '<path d="' + area + '" fill="url(#' + id + ')"/>' +
            '<path d="' + line + '" fill="none" stroke="#f0a030" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
            '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.2" fill="#f5c050"/>' +
            '</svg>';
    }

    function applyPointsData(data) {
        pointsState.data = data;
        pointsState.error = null;
        scheduleSaaPtsBridge();   // v2.3.0：点数数据应用后镜像到 SAA 桥（防抖写 localStorage）
    }

    // ==================== SAA 桥（Steam AI Agent 点数数据镜像，v2.3.0） ====================
    // ai-agent 的 readPluginCache 工具（plugin="bridge", key="__saa_bridge_pts__"）读本键做
    // 点数余额/获得/兑换/退款汇总，毫秒级免 Steam 请求。结构约定见 ai-agent 仓库
    // docs/plugin-cache-bridge-plan.md。写入 try/catch 静默降级，绝不影响本插件功能。
    const SAA_PTS_BRIDGE_KEY = '__saa_bridge_pts__';
    let _saaPtsBridgeTimer = null;
    function scheduleSaaPtsBridge() {
        if (_saaPtsBridgeTimer) return;
        _saaPtsBridgeTimer = setTimeout(() => { _saaPtsBridgeTimer = null; try { writeSaaPtsBridge(); } catch (e) { /* 静默：桥永不影响宿主 */ } }, 2000);
    }
    function writeSaaPtsBridge() {
        const d = pointsState.data;
        if (!d) return;
        const payload = {
            v: 1, updatedAt: Date.now(),
            balance: d.balance != null ? d.balance : null,     // 当前点数余额
            earned: d.earned != null ? d.earned : null,        // 累计获得
            refunded: d.refunded != null ? d.refunded : null,  // 累计退款返还
            redeemed: d.redeemed != null ? d.redeemed : null,  // 累计兑换（消费）
            partial: d.partial === true,                        // true = 仅从 DOM 提取到余额，明细缺失
            rows: Array.isArray(d.rows) ? d.rows.map(r => ({ label: r.label || '', amount: r.amount || 0, kind: r.kind || '' })) : [],
        };
        try {
            localStorage.setItem(SAA_PTS_BRIDGE_KEY, JSON.stringify(payload));
        } catch (e) {
            // Quota 降级（三桥统一三段式）：截断明细重试；仍失败写占位（保留概览数字）
            try {
                payload.rows = payload.rows.slice(0, 2000);
                payload.truncated = true;
                localStorage.setItem(SAA_PTS_BRIDGE_KEY, JSON.stringify(payload));
            } catch (e2) {
                try {
                    localStorage.setItem(SAA_PTS_BRIDGE_KEY, JSON.stringify({ v: 1, updatedAt: Date.now(), rows: null, rowsSkipped: 'quota', balance: payload.balance, redeemed: payload.redeemed }));
                } catch (e3) { /* 放弃：不影响宿主 */ }
            }
        }
    }

    async function fetchPointsSummary(force) {
        if (pointsState.loading) return;
        if (!force) {
            const cached = readPointsCache();
            if (cached && cached.data && (Date.now() - cached.at) < POINTS_SUMMARY_TTL) {
                applyPointsData(cached.data);
                renderPointsPanel();
                return;
            }
        }
        pointsState.loading = true;
        pointsState.error = null;
        renderPointsPanel();
        try {
            const html = await gmGetText(POINTS_PAGE_URL, 20000);
            const parsed = parsePointsSummaryHtml(html);
            if (!parsed) throw new Error('empty');
            applyPointsData(writePointsCache(parsed));
            console.log('[SPSE] 点数历史已解析 balance=' + parsed.balance + ' earned=' + parsed.earned + ' redeemed=' + parsed.redeemed);
        } catch (e) {
            const cached = readPointsCache();
            if (cached && cached.data && (cached.data.balance != null || (cached.data.flow && cached.data.flow.length))) {
                applyPointsData(cached.data);
            } else {
                const dom = extractBalanceFromDom();
                if (dom != null) {
                    applyPointsData({
                        balance: dom, earned: null, refunded: null, redeemed: null,
                        rows: [], flow: [], flowLabels: [], months: [], events: [],
                        fetchedAt: Date.now(), partial: true,
                    });
                } else {
                    pointsState.error = e.message || 'fetch failed';
                }
            }
            console.warn('[SPSE] 点数历史读取失败:', e.message);
        }
        pointsState.loading = false;
        renderPointsPanel();
    }

    function renderPointsPanel() {
        const panel = document.getElementById('spse-points-panel');
        if (!panel) return;
        const fmtTime = (ts) => {
            const d = new Date(ts);
            const p = (x) => String(x).padStart(2, '0');
            return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        };
        const refreshSvg =
            '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">' +
            '<polyline points="23 4 23 10 17 10"></polyline>' +
            '<polyline points="1 20 1 14 7 14"></polyline>' +
            '<path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>';
        const head =
            '<div class="spse-points-head">' +
                '<a class="spse-points-title" href="' + POINTS_PAGE_URL + '">' + escHtml(i18n.pointsTitle) + '</a>' +
                '<button class="spse-points-refresh" id="spse-points-refresh" title="' + escHtml(i18n.pointsRefresh) + '">' + refreshSvg + '</button>' +
            '</div>';
        let body;
        const data = pointsState.data;
        if (pointsState.loading && !data) {
            body = '<div class="spse-points-msg">' + escHtml(i18n.pointsLoading) + '</div>';
        } else if (!data) {
            body = '<div class="spse-points-msg">' + escHtml(i18n.pointsUnavail) + '</div>' +
                '<a class="spse-points-history-link" href="' + POINTS_PAGE_URL + '">' + escHtml(i18n.pointsOpenHistory) + '</a>';
        } else {
            const balance = data.balance != null ? data.balance : extractBalanceFromDom();
            const chart = (data.flow && data.flow.length >= 2)
                ? '<a class="spse-points-chart" href="' + POINTS_PAGE_URL + '">' + sparklineSvg(data.flow) +
                    '<span class="spse-points-chart-cap">' + escHtml(i18n.pointsChartHint) + ' · ' + escHtml(i18n.pointsOpenHistory) + '</span></a>'
                : '<a class="spse-points-history-link" href="' + POINTS_PAGE_URL + '">' + escHtml(i18n.pointsOpenHistory) + '</a>';
            const stats = data.partial ? '' :
                '<div class="spse-points-rows">' +
                    '<div class="spse-points-cell"><div class="spse-points-cell-label">' + escHtml(i18n.pointsEarnedY) + '</div>' +
                    '<div class="spse-points-cell-value spse-points-cell-value--earned">' + fmtPoints(data.earned) + '</div></div>' +
                    '<div class="spse-points-cell"><div class="spse-points-cell-label">' + escHtml(i18n.pointsSpentY) + '</div>' +
                    '<div class="spse-points-cell-value spse-points-cell-value--spent">' + fmtPoints(data.redeemed) + '</div></div>' +
                '</div>';
            const metaBits = [];
            if (!data.partial && data.refunded) metaBits.push(i18n.pointsRefundY + ' ' + fmtPoints(data.refunded));
            if (data.fetchedAt) metaBits.push(i18n.pointsUpdated + ' ' + fmtTime(data.fetchedAt));
            body =
                '<div class="spse-points-balance">' + fmtPoints(balance) +
                    '<span class="spse-points-unit">' + escHtml(i18n.pointsUnit) + '</span></div>' +
                stats + chart +
                (metaBits.length ? '<div class="spse-points-meta">' + escHtml(metaBits.join(' · ')) + '</div>' : '');
        }
        panel.innerHTML = head + body;
        const refreshBtn = document.getElementById('spse-points-refresh');
        if (refreshBtn) refreshBtn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); fetchPointsSummary(true); });
    }

    // ==================== 官方个人资料搜索（#point_search）====================
    // 「游戏个人资料」栏目会在侧边栏渲染官方搜索框，和插件搜索框叠在一起。
    // 官方框负责筛选当前商品（React 受控 input）；插件框负责拼音跳转。
    // 做法：藏掉官方框，把插件输入写进 #point_search，两边效果都保留。
    let officialSearchEl = null;
    let officialPushGuard = { value: null, at: 0 };

    function findOfficialSearchInput() {
        const root = document.getElementById('points_shop_root');
        if (!root) return null;
        const byId = root.querySelector('#point_search');
        if (byId && byId.tagName === 'INPUT') return byId;
        const inputs = root.querySelectorAll('input[type="text"], input:not([type])');
        for (const el of inputs) {
            if (el.id === 'spse-search-input' || el.closest('#spse-search-container')) continue;
            const ph = (el.getAttribute('placeholder') || '').toLowerCase();
            if (ph.includes('个人资料') || ph.includes('profile')) return el;
        }
        return null;
    }

    function officialSearchSlot(input) {
        let node = input;
        while (node && node.id !== 'points_shop_root') {
            if (node.classList && node.classList.contains('padding-bottom-none')
                && !node.querySelector('a[href*="/points/shop"]')
                && !node.querySelector('#spse-search-container')) {
                return node;
            }
            node = node.parentElement;
        }
        return input.parentElement || input;
    }

    /**
     * 写入 React 19 受控 input。
     * React 会在元素上挂自己的 value setter 和 _valueTracker；
     * 必须走 HTMLInputElement.prototype 的 setter，tracker 才认为值变了，onChange 才会更新筛选。
     */
    function setReactInputValue(input, value) {
        if (!input) return;
        const next = value == null ? '' : String(value);
        if (input.value === next) return;
        const tracker = input._valueTracker;
        if (tracker && typeof tracker.setValue === 'function') {
            tracker.setValue(input.value);
        }
        const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        if (desc && desc.set) desc.set.call(input, next);
        else input.value = next;
        officialPushGuard = { value: next, at: Date.now() };
        let ev;
        try {
            ev = new InputEvent('input', {
                bubbles: true,
                data: next,
                inputType: next ? 'insertText' : 'deleteContentBackward',
            });
        } catch (e) {
            ev = new Event('input', { bubbles: true });
        }
        input.dispatchEvent(ev);
    }

    function hideOfficialSearchSlot(input) {
        const slot = officialSearchSlot(input);
        document.querySelectorAll('.spse-official-search-slot').forEach((el) => {
            if (el !== slot) el.classList.remove('spse-official-search-slot');
        });
        if (slot && slot.classList) slot.classList.add('spse-official-search-slot');
    }

    function applyProfileSearchPlaceholder(active) {
        const ours = document.getElementById('spse-search-input');
        if (!ours) return;
        const ph = active ? i18n.searchPlaceholderProfile : i18n.searchPlaceholder;
        if (ours.placeholder !== ph) ours.placeholder = ph;
        ours.title = active ? i18n.profileFilterHint : '';
    }

    /**
     * 官方搜索出现时藏掉它，并把当前插件搜索词灌进去。
     * 若用户先在官方框里输入，则把该词接回插件框，避免筛选还在、输入框却是空的。
     */
    function syncOfficialSearch() {
        const official = findOfficialSearchInput();
        const ours = document.getElementById('spse-search-input');
        if (!official) {
            officialSearchEl = null;
            document.querySelectorAll('.spse-official-search-slot').forEach((el) => {
                el.classList.remove('spse-official-search-slot');
            });
            applyProfileSearchPlaceholder(false);
            return;
        }
        hideOfficialSearchSlot(official);
        applyProfileSearchPlaceholder(true);
        const appeared = official !== officialSearchEl;
        officialSearchEl = official;
        if (!appeared || !ours) return;
        const officialFocused = document.activeElement === official;
        if (official.value && (!ours.value || officialFocused)) {
            ours.value = official.value;
            const clearBtn = document.getElementById('spse-search-clear');
            if (clearBtn) clearBtn.classList.add('spse-show');
            handleSearch(official.value);
            console.log('[SPSE] 已接管官方个人资料搜索框，保留其当前关键词');
            return;
        }
        if (ours.value !== official.value) {
            const justPushed = officialPushGuard.value === ours.value
                && (Date.now() - officialPushGuard.at) < 1000;
            if (!justPushed) setReactInputValue(official, ours.value);
        }
        console.log('[SPSE] 已隐藏官方个人资料搜索框，插件搜索会同步筛选商品');
    }

    function pushOfficialSearch(value) {
        const official = findOfficialSearchInput();
        if (!official) return;
        hideOfficialSearchSlot(official);
        applyProfileSearchPlaceholder(true);
        officialSearchEl = official;
        setReactInputValue(official, value);
    }

    // ==================== UI: 搜索框注入 ====================
    function createSearchBoxHtml() {
        return `
        <div class="spse-search-container" id="spse-search-container">
            <div class="spse-search-wrap">
                <input type="text" id="spse-search-input" class="spse-search-input"
                    placeholder="${escHtml(i18n.searchPlaceholder)}" autocomplete="off" spellcheck="false">
                <svg class="spse-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="m21 21-4.35-4.35"/>
                </svg>
                <button class="spse-search-clear" id="spse-search-clear" title="${isZh ? '清除' : 'Clear'}">×</button>
            </div>
            <div class="spse-progress-bar" id="spse-progress-bar">
                <div class="spse-progress-fill" id="spse-progress-fill"></div>
            </div>
            <div class="spse-status-text" id="spse-status-text">${escHtml(i18n.loadingOwned)}</div>
        </div>`;
    }

    function injectSearchBox() {
        if (document.getElementById('spse-search-container')) return false;

        const root = document.getElementById('points_shop_root');
        if (!root) return false;

        // 查找侧边栏：React SPA 结构为
        // #points_shop_root > div > div.Panel > div[style*="flex-direction: row"] > div[sidebar] + div[main]
        const flexRow = root.querySelector('[style*="flex-direction: row"]');
        if (!flexRow) return false;

        const sidebar = flexRow.children[0];
        if (!sidebar) return false;

        // 验证是否为侧边栏（包含 /points/shop 链接）
        const hasCategoryLinks = sidebar.querySelector('a[href*="/points/shop"]');
        if (!hasCategoryLinks) return false;

        // 创建搜索框元素
        const searchBox = document.createElement('div');
        searchBox.innerHTML = createSearchBoxHtml();
        const searchEl = searchBox.firstElementChild;

        // 插入到分类列表容器之前
        const firstCatLink = sidebar.querySelector('a[href*="/points/shop"]');
        let insertBefore = null;
        if (firstCatLink) {
            let node = firstCatLink;
            while (node && node !== sidebar) {
                const siblingLinks = node.querySelectorAll('a[href*="/points/shop"]');
                if (siblingLinks.length >= 2 || node.parentElement === sidebar) {
                    insertBefore = node;
                    break;
                }
                node = node.parentElement;
            }
        }

        if (insertBefore && insertBefore.parentElement) {
            insertBefore.parentElement.insertBefore(searchEl, insertBefore);
        } else {
            sidebar.insertBefore(searchEl, sidebar.firstChild);
        }

        // 结果下拉框挂到 body，避免 React SPA 父级 transform 破坏 fixed 定位
        if (!document.getElementById('spse-results')) {
            const resultsEl = document.createElement('div');
            resultsEl.id = 'spse-results';
            resultsEl.className = 'spse-results';
            document.body.appendChild(resultsEl);
        }

        // v2.5: 悬停发现面板（特卖活动 + 热卖游戏），同样挂 body 保证 fixed 定位
        if (!document.getElementById('spse-discovery')) {
            const discoveryEl = document.createElement('div');
            discoveryEl.id = 'spse-discovery';
            discoveryEl.className = 'spse-discovery';
            discoveryEl.setAttribute('aria-label', isZh ? '点数商店发现' : 'Points shop discover');
            document.body.appendChild(discoveryEl);
            bindDiscoveryPanel(discoveryEl);
        }

        // v2.1: 点数面板插在搜索框下方(随搜索容器一起被重注入守卫覆盖)
        if (!document.getElementById('spse-points-panel')) {
            const pointsWrap = document.createElement('div');
            pointsWrap.innerHTML = '<div class="spse-points-panel" id="spse-points-panel"></div>';
            const pointsEl = pointsWrap.firstElementChild;
            searchEl.insertAdjacentElement('afterend', pointsEl);
            fetchPointsSummary(false);
        }

        bindSearchEvents();
        syncOfficialSearch();
        console.log('[SPSE] 搜索框已注入侧边栏');
        return true;
    }

    function bindSearchEvents() {
        const input = document.getElementById('spse-search-input');
        const clearBtn = document.getElementById('spse-search-clear');
        const results = document.getElementById('spse-results');
        const statusText = document.getElementById('spse-status-text');
        const container = document.getElementById('spse-search-container');

        if (!input) return;
        if (input.dataset.spseBound === '1') return;   // 同一元素只绑一次（重注入时是新元素）
        input.dataset.spseBound = '1';

        // 输入搜索。个人资料栏目下同时把文字写进官方 #point_search，筛选商品。
        input.addEventListener('input', () => {
            const val = input.value;
            clearBtn.classList.toggle('spse-show', val.length > 0);
            pushOfficialSearch(val);

            // v2.5: 一有输入就收起发现面板，回到搜索结果；清空后再展开
            if (String(val).trim()) closeDiscovery();
            else if (document.activeElement === input || discovery.open) openDiscovery();

            if (state.searchTimer) clearTimeout(state.searchTimer);
            state.searchTimer = setTimeout(() => {
                handleSearch(val);
            }, 200);
        });

        // v2.5: 聚焦即展开发现面板（输入为空时）
        input.addEventListener('focus', () => {
            if (!String(input.value || '').trim()) openDiscovery();
        });

        // v2.5.3: 失焦只延迟候选收起 —— 真正的判定在 scheduleDiscoveryClose 里，
        // 指针还压在输入框/列表上时不会收，方便直接从输入框移到列表项上点选
        input.addEventListener('blur', () => {
            if (discovery.open) scheduleDiscoveryClose(280);
        });

        // v2.5: 悬停意图——120ms 内离开不触发，避免扫过时闪一下
        if (container) {
            container.addEventListener('mouseenter', () => {
                if (discovery.closeTimer) clearTimeout(discovery.closeTimer);
                discovery.closeTimer = null;
                clearTimeout(discovery.hoverTimer);
                discovery.hoverTimer = setTimeout(() => {
                    if (!String(input.value || '').trim()) openDiscovery();
                }, 120);
            });
            container.addEventListener('mouseleave', () => {
                clearTimeout(discovery.hoverTimer);
                if (discovery.open) scheduleDiscoveryClose();
            });
        }

        // 清除按钮
        clearBtn.addEventListener('click', () => {
            input.value = '';
            clearBtn.classList.remove('spse-show');
            results.classList.remove('spse-show');
            state.currentResults = [];
            state.activeResultIdx = -1;
            pushOfficialSearch('');
            input.focus();
            openDiscovery();
        });

        // 键盘导航
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                // 面板已收起（例如刚被点击外部/滚出视区收掉）时，方向键先把它叫回来
                if (!discovery.open && !String(input.value || '').trim()) openDiscovery();
                if (discovery.open && !String(input.value || '').trim() && navigateDiscovery(1)) {
                    e.preventDefault();
                    return;
                }
                e.preventDefault();
                navigateResults(1);
            } else if (e.key === 'ArrowUp') {
                if (discovery.open && !String(input.value || '').trim() && navigateDiscovery(-1)) {
                    e.preventDefault();
                    return;
                }
                e.preventDefault();
                navigateResults(-1);
            } else if (e.key === 'Enter') {
                if (activateDiscoveryItem()) {
                    e.preventDefault();
                    return;
                }
                e.preventDefault();
                if (state.activeResultIdx >= 0 && state.currentResults[state.activeResultIdx]) {
                    jumpToGame(state.currentResults[state.activeResultIdx]);
                } else if (state.currentResults.length > 0) {
                    jumpToGame(state.currentResults[0]);
                }
            } else if (e.key === 'Escape') {
                results.classList.remove('spse-show');
                closeDiscovery();
                input.blur();
            }
        });

        // 全局监听只绑一次（重注入不重复叠加）
        if (document.documentElement.dataset.spseGlobalBound !== '1') {
            document.documentElement.dataset.spseGlobalBound = '1';

            // 记录指针位置：收面板前用它确认指针是否还压在输入框/列表热区上
            document.addEventListener('mousemove', (e) => {
                discovery.pointer = { x: e.clientX, y: e.clientY };
            }, { passive: true });

            // 点击外部关闭结果 / 发现面板
            document.addEventListener('click', (e) => {
                if (!e.target.closest('#spse-search-container')) {
                    results.classList.remove('spse-show');
                }
                if (!e.target.closest('#spse-search-container') && !e.target.closest('#spse-discovery')) {
                    closeDiscovery();
                }
            });

            // 窗口变化时重新定位下拉框
            window.addEventListener('resize', () => {
                if (results.classList.contains('spse-show')) positionResults();
                if (discovery.open) positionDiscovery();
            });
            window.addEventListener('scroll', () => {
                if (results.classList.contains('spse-show')) positionResults();
                if (discovery.open) positionDiscovery();
            }, true);
        }

        // 状态文字点击刷新
        if (statusText) {
            statusText.addEventListener('click', () => {
                if (state.indexStatus === 'building') return;
                refreshIndex();
            });
        }
    }

    function navigateResults(dir) {
        const results = document.getElementById('spse-results');
        if (!results || !state.currentResults.length) return;

        state.activeResultIdx += dir;
        if (state.activeResultIdx < 0) state.activeResultIdx = state.currentResults.length - 1;
        if (state.activeResultIdx >= state.currentResults.length) state.activeResultIdx = 0;

        const items = results.querySelectorAll('.spse-result-item');
        items.forEach((el, i) => el.classList.toggle('spse-active', i === state.activeResultIdx));

        const active = items[state.activeResultIdx];
        if (active) active.scrollIntoView({ block: 'nearest' });
    }

    // ==================== 搜索处理 ====================

    function positionResults() {
        const resultsEl = document.getElementById('spse-results');
        const input = document.getElementById('spse-search-input');
        if (!resultsEl || !input) return;

        const rect = input.getBoundingClientRect();
        const top = rect.bottom + 4;
        const left = rect.left;
        const width = rect.width;

        resultsEl.style.top = `${top}px`;
        resultsEl.style.left = `${left}px`;
        resultsEl.style.width = `${width}px`;
    }

    function handleSearch(query) {
        const resultsEl = document.getElementById('spse-results');
        if (!resultsEl) return;

        const q = String(query || '').trim();
        if (!q) {
            resultsEl.classList.remove('spse-show');
            state.currentResults = [];
            state.activeResultIdx = -1;
            return;
        }
        closeDiscovery();   // v2.5: 搜索与发现面板互斥

        const matched = searchGames(q);
        state.currentResults = matched;
        state.activeResultIdx = -1;

        if (!matched.length) {
            resultsEl.innerHTML = `<div class="spse-result-empty">${escHtml(i18n.noResults)}</div>`;
            resultsEl.classList.add('spse-show');
            positionResults();
            return;
        }

        resultsEl.innerHTML = matched.map((game, idx) => {
            const cardStr = game.cardCount ? `${game.cardCount} ${i18n.cards}` : '';
            return `<div class="spse-result-item" data-idx="${idx}">
                <div class="spse-result-top">
                    <img class="spse-result-thumb" src="${escHtml(game.image)}"
                         loading="lazy" onerror="this.style.opacity='0.3'">
                    <div class="spse-result-info">
                        <div class="spse-result-name">${escHtml(game.name)}</div>
                        <div class="spse-result-meta">
                            ${cardStr ? `<span class="spse-result-type">${escHtml(cardStr)}</span>` : ''}
                            <span class="spse-result-appid">${game.appid}</span>
                        </div>
                    </div>
                    <svg class="spse-result-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="m9 18 6-6-6-6"/>
                    </svg>
                </div>
                ${spseGameLinksHtml(game.appid, game.name)}
            </div>`;
        }).join('');

        resultsEl.classList.add('spse-show');
        positionResults();

        // 绑定点击事件
        resultsEl.querySelectorAll('.spse-result-item').forEach((el) => {
            el.addEventListener('click', (ev) => {
                // v2.6: 外链 chip 自行开新标签，不触发跳转到点数商店
                if (ev.target && ev.target.closest && ev.target.closest('.spse-game-link')) return;
                const idx = parseInt(el.dataset.idx);
                if (state.currentResults[idx]) {
                    jumpToGame(state.currentResults[idx]);
                }
            });
            el.addEventListener('mouseenter', () => {
                state.activeResultIdx = parseInt(el.dataset.idx);
                resultsEl.querySelectorAll('.spse-result-item').forEach((e, i) => {
                    e.classList.toggle('spse-active', i === state.activeResultIdx);
                });
            });
        });
    }

    // ==================== 跳转导航 ====================
    function jumpToGame(game) {
        if (!game) return;

        const path = game.pointsShopUrl; // /points/shop/app/{appid}

        // 关闭搜索结果
        const results = document.getElementById('spse-results');
        if (results) results.classList.remove('spse-show');

        // 清空搜索框，并清掉官方个人资料筛选
        const input = document.getElementById('spse-search-input');
        if (input) {
            input.value = '';
            const clearBtn = document.getElementById('spse-search-clear');
            if (clearBtn) clearBtn.classList.remove('spse-show');
        }
        pushOfficialSearch('');

        // 使用 React SPA 导航（pushState + popstate 触发 React Router 重渲染）
        try {
            window.history.pushState({}, '', path);
            window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));

            // 如果 React 没有响应，回退到整页跳转
            setTimeout(() => {
                if (!window.location.pathname.includes(`/app/${game.appid}`)) {
                    window.location.href = `https://store.steampowered.com${path}`;
                }
            }, 300);
        } catch (e) {
            window.location.href = `https://store.steampowered.com${path}`;
        }

        console.log(`[SPSE] 跳转到: ${game.name} → ${path}`);
    }

    // ==================== 索引进度更新 ====================
    function updateProgressBar() {
        const bar = document.getElementById('spse-progress-bar');
        const fill = document.getElementById('spse-progress-fill');
        const textEl = document.getElementById('spse-status-text');
        if (!bar || !fill || !textEl) return;

        bar.classList.remove('spse-ready', 'spse-error');
        textEl.classList.remove('spse-ready', 'spse-error');

        if (state.indexStatus === 'building') {
            const pct = state._progressPct || 10;
            fill.style.width = pct + '%';
            textEl.textContent = state._progressText || i18n.loadingOwned;
        } else if (state.indexStatus === 'ready') {
            bar.classList.add('spse-ready');
            textEl.classList.add('spse-ready');
            const modeLabel = state.indexSource === 'owned' ? i18n.ownedMode : i18n.allMode;
            textEl.textContent = `${i18n.indexed} ${state.games.length} ${i18n.games} [${modeLabel}]`;
        } else if (state.indexStatus === 'error') {
            bar.classList.add('spse-error');
            textEl.classList.add('spse-error');
            textEl.textContent = i18n.indexFailed;
        }
    }

    function setProgress(pct, text) {
        state._progressPct = pct;
        state._progressText = text;
        updateProgressBar();
    }

    // ==================== 索引构建主流程 ====================
    async function refreshIndex() {
        state.indexStatus = 'building';
        setProgress(10, i18n.loadingOwned);

        // 1. 并行获取 owned appids 和卡牌数据库
        const [ownedAppIds, cardDb] = await Promise.all([
            fetchOwnedAppIds().then(ids => {
                setProgress(40, i18n.loadingCardDb);
                return ids;
            }),
            loadCardDatabase().then(db => {
                setProgress(80, i18n.loadingCardDb);
                return db;
            }),
        ]);

        state.cardDb = cardDb;

        if (!cardDb) {
            console.error('[SPSE] 卡牌数据库加载失败');
            state.indexStatus = 'error';
            updateProgressBar();
            toast.error(i18n.indexFailed);
            return;
        }

        // 2. 构建搜索索引
        state.ownedAppIds = ownedAppIds;
        state.games = buildSearchIndex(ownedAppIds, cardDb);
        state.indexStatus = 'ready';
        state.indexSource = ownedAppIds ? 'owned' : 'all';

        updateProgressBar();
        if (discovery.data) renderDiscovery();   // v2.5: 补上「已拥有」标记
        toast.success(`${i18n.indexReady}: ${state.games.length} ${i18n.games}`);
        console.log(`[SPSE] 索引构建完成: ${state.games.length} 款游戏 [${state.indexSource}]`);
    }

    // ==================== v2.2: 点数历史页分析看板 ====================
    const HX = isZh ? {
        title: '点数分析',
        overview: '概览',
        curve: '变化曲线',
        mix: '收支构成',
        load: '读取消费明细',
        loading: '正在读取明细…',
        loaded: '已加载 {n} 笔明细',
        empty: '点「读取消费明细」后，这里按时间画出获得和兑换。先读当前窗口，再向前翻最多 8 个 90 天。',
        note: '这条曲线直接来自历史页上的汇总行：获得、退款、兑换，最后落到当前余额。',
        month: '月度获得 / 支出',
        window: '已加载明细的累计变化',
        earned: '累计获得',
        refund: '退款',
        redeem: '已兑换',
        balance: '当前余额',
        legendEarn: '获得',
        legendSpend: '支出',
        spend: '支出分类',
        spendGift: '送礼（送出奖励）',
        spendOther: '其他兑换',
        spendRefund: '退款/拒付扣回',
        spendUnknown: '未分类',
        spendCount: '笔',
        spendShare: '占支出',
        spendLast: '最近',
        spendTotal: '支出合计',
        spendEmpty: '还没有支出明细。点「读取消费明细」后，这里按类别统计送礼与其他兑换。',
        spendScope: '基于已加载的 {n} 笔支出明细（当前 90 天窗口 + 向前翻最多 8 个 90 天）。',
        spendNote: '分类依据描述文案关键词：送出奖励 / Awarded to Steam Community Profile（送礼）、退款/拒付 / Refund/Chargeback（退款扣回），其余归其他兑换。描述里不带物品类型，无法再细分。',
    } : {
        title: 'Points analysis',
        overview: 'Overview',
        curve: 'Curve',
        mix: 'Breakdown',
        load: 'Load transactions',
        loading: 'Loading transactions…',
        loaded: 'Loaded {n} transactions',
        empty: 'Load transactions to plot earnings and redemptions over time. This reads the current window, then up to 8 earlier 90-day pages.',
        note: 'This curve is the summary rows on the history page: earned, refunded, redeemed, ending at the current balance.',
        month: 'Monthly earned / spent',
        window: 'Cumulative change of loaded transactions',
        earned: 'Earned',
        refund: 'Refunded',
        redeem: 'Redeemed',
        balance: 'Balance',
        legendEarn: 'Earned',
        legendSpend: 'Spent',
        spend: 'Spending',
        spendGift: 'Gifts (awarded to profile)',
        spendOther: 'Other redemptions',
        spendRefund: 'Refunds / chargebacks',
        spendUnknown: 'Unclassified',
        spendCount: 'tx',
        spendShare: 'of spend',
        spendLast: 'latest',
        spendTotal: 'Total spent',
        spendEmpty: 'No spending loaded yet. Load transactions to break gifts and other redemptions down by category.',
        spendScope: 'Based on {n} loaded spending transactions (current 90-day window plus up to 8 earlier 90-day pages).',
        spendNote: 'Categories come from description keywords: Awarded to Steam Community Profile (gifts), Refund/Chargeback (refunds); everything else counts as other redemptions. Descriptions carry no item type, so no finer split is possible.',
    };

    const hx = { data: null, events: [], seen: new Set(), loading: false, status: '', tab: 'overview', open: false };

    function parseDateMs(text, nowMs) {
        const src = String(text || '');
        let m = src.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})/);
        if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
        m = src.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
        const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
        m = src.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);
        if (m) return Date.UTC(+m[3], months[m[1].slice(0, 3).toLowerCase()], +m[2]);
        m = src.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i);
        if (m) return Date.UTC(+m[3], months[m[2].slice(0, 3).toLowerCase()], +m[1]);
        // v2.8.0: Steam 只对「当前年度」的明细行省略年份（实测：2026 行写「11 月 29 日」/「29 Nov」，
        // 2025 与 2020 行都带年份，跨年窗口里 2026 侧的行同样无年份）。无年份 = 当前年；
        // 若算出来落在未来（时区/时钟偏差）则退一年，留 3 天容差避免把「今天」误判成未来。
        const now = (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();
        const year = new Date(now).getUTCFullYear();
        const futureGuard = 3 * 24 * 60 * 60 * 1000;
        m = src.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
        if (m) {
            const t = Date.UTC(year, +m[1] - 1, +m[2]);
            return t > now + futureGuard ? Date.UTC(year - 1, +m[1] - 1, +m[2]) : t;
        }
        m = src.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
        if (m) {
            const mo = months[m[2].slice(0, 3).toLowerCase()];
            const t = Date.UTC(year, mo, +m[1]);
            return t > now + futureGuard ? Date.UTC(year - 1, mo, +m[1]) : t;
        }
        return null;
    }

    function amountInRow(tr) {
        const cells = [...tr.querySelectorAll('td, th')];
        for (let i = cells.length - 1; i >= 0; i--) {
            const n = pureAmount(cells[i].textContent);
            if (n != null) return n;
        }
        const text = (tr.innerText || '').replace(/\d{4}\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日?/g, ' ');
        const matches = text.match(/[−–+-]?\d{1,3}(?:[,，]\d{3})+/g);
        if (matches && matches.length) return parseLooseInt(matches[matches.length - 1]);
        return null;
    }

    function collectEventsFrom(root) {
        if (!root || !root.querySelectorAll) return;
        root.querySelectorAll('tr').forEach(tr => {
            if (tr.dataset && tr.dataset.spseSummary) return;
            const text = (tr.innerText || '').replace(/\s+/g, ' ').trim();
            if (!text || parseDateMs(text) == null) return;
            const amount = amountInRow(tr);
            if (amount == null || amount === 0) return;
            const t = parseDateMs(text);
            const placeholder = t + '|' + amount + '|';
            if (hx.seen.has(placeholder)) {
                hx.seen.delete(placeholder);
                hx.events = hx.events.filter(e => !(e.t === t && e.delta === amount && !e.label));
            }
            const key = t + '|' + amount + '|' + text.slice(0, 60);
            if (hx.seen.has(key)) return;
            hx.seen.add(key);
            hx.events.push({ t: t, delta: amount, label: text.slice(0, 120) });
        });
    }

    function monthsFromEvents(events) {
        const map = new Map();
        events.forEach(e => {
            const d = new Date(e.t);
            const ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            const bucket = map.get(ym) || { ym: ym, earned: 0, spent: 0 };
            if (e.delta >= 0) bucket.earned += e.delta;
            else bucket.spent += -e.delta;
            map.set(ym, bucket);
        });
        return [...map.values()].sort((a, b) => a.ym < b.ym ? -1 : 1);
    }

    function eventCurve(events) {
        const sorted = events.slice().sort((a, b) => a.t - b.t);
        const vals = [0];
        let cursor = 0;
        sorted.forEach(e => { cursor += e.delta; vals.push(cursor); });
        if (vals.length <= 80) return vals;
        const step = Math.ceil(vals.length / 80);
        const slim = [];
        for (let i = 0; i < vals.length; i += step) slim.push(vals[i]);
        if (slim[slim.length - 1] !== vals[vals.length - 1]) slim.push(vals[vals.length - 1]);
        return slim;
    }

    function monthBarsSvg(months) {
        const list = months.slice(-18);
        if (!list.length) return '';
        const w = 640, h = 168, padL = 8, padB = 22, padT = 10;
        let max = 1;
        list.forEach(m => { max = Math.max(max, m.earned, m.spent); });
        const slot = (w - padL * 2) / list.length;
        const barW = Math.max(2, (slot - 8) / 2);
        let bars = '';
        list.forEach((m, i) => {
            const x = padL + i * slot;
            const base = h - padB;
            const eh = (m.earned / max) * (h - padT - padB);
            const sh = (m.spent / max) * (h - padT - padB);
            bars += '<rect x="' + x.toFixed(1) + '" y="' + (base - eh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(eh, 0).toFixed(1) + '" fill="#8bc53f" rx="1"/>';
            bars += '<rect x="' + (x + barW + 2).toFixed(1) + '" y="' + (base - sh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(sh, 0).toFixed(1) + '" fill="#d94a4a" rx="1"/>';
            if (list.length <= 12 || i % 2 === 0) {
                bars += '<text x="' + (x + barW).toFixed(1) + '" y="' + (h - 6) + '" fill="#8f98a0" font-size="9" text-anchor="middle">' + m.ym.slice(2) + '</text>';
            }
        });
        return '<svg class="spse-hx-bars" viewBox="0 0 ' + w + ' ' + h + '">' + bars + '</svg>';
    }

    // ==================== v2.8.0: 支出分类（送礼 / 其他兑换） ====================
    /** 支出分类：只认实测到的送礼 / 退款文案（中英），其余归「其他兑换」，无描述归「未分类」 */
    function spseSpendCategory(label) {
        const s = String(label || '');
        if (!s.trim()) return 'unknown';
        if (/送出奖励|Awarded to Steam Community Profile/i.test(s)) return 'gift';
        // 退款行的点数同样是负数（实测「退款/拒付金额：₹ -186（查看详情） -197」/
        // 「Refund/Chargeback Amount: ₹ -186. (View details) -197」），不单列就会被错归进「其他兑换」
        if (/退款\/拒付|Refund\/Chargeback/i.test(s)) return 'refund';
        return 'other';
    }

    /** 支出统计：只算 delta < 0 的明细；cat 优先（缓存里只存分类码，不存整行描述） */
    function spseSpendStats(events) {
        const out = {
            count: 0,
            total: 0,
            gift: { count: 0, total: 0, lastAt: null },
            refund: { count: 0, total: 0, lastAt: null },
            other: { count: 0, total: 0, lastAt: null },
            unknown: { count: 0, total: 0, lastAt: null },
        };
        (events || []).forEach(e => {
            if (!e || !(e.delta < 0)) return;
            const amt = -e.delta;
            const cat = e.cat || spseSpendCategory(e.label);
            const bucket = out[cat] || out.other;
            out.count += 1;
            out.total += amt;
            bucket.count += 1;
            bucket.total += amt;
            if (bucket.lastAt == null || e.t > bucket.lastAt) bucket.lastAt = e.t;
        });
        return out;
    }

    function spseFmtDay(ms) {
        if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
        const d = new Date(ms);
        if (isNaN(d.getTime())) return '';
        return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
    }

    /** 图例与扇区共用的分类清单：只保留有支出的类别，顺序固定（送礼 → 其他兑换 → 退款 → 未分类） */
    function spendBuckets(stats) {
        return [
            { key: 'gift', label: HX.spendGift, color: '#f0a030' },
            { key: 'other', label: HX.spendOther, color: '#d94a4a' },
            { key: 'refund', label: HX.spendRefund, color: '#8b5cf6' },   // 紫色：与送礼的琥珀色必须拉开（环上任意两段都相邻）
            { key: 'unknown', label: HX.spendUnknown, color: '#8f98a0' },
        ].map(b => Object.assign({}, b, stats[b.key] || { count: 0, total: 0, lastAt: null }))
            .filter(b => b.count > 0);
    }

    /** 环形图：每个类别一段圆弧（stroke-dasharray），12 点方向起画、顺时针接续 */
    function spendPieSvg(stats) {
        const R = 73, W = 30;
        const C = 2 * Math.PI * R;
        let acc = 0;
        const arcs = spendBuckets(stats).map(b => {
            const len = stats.total ? (b.total / stats.total) * C : 0;
            const arc = '<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="' + b.color + '" stroke-width="' + W + '"' +
                ' stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '"/>';
            acc += len;
            return arc;
        }).join('');
        return '<svg class="spse-hx-pie-svg" viewBox="0 0 200 200" role="img" aria-label="' + escHtml(HX.spend) + '">' +
            '<g transform="rotate(-90 100 100)">' + arcs + '</g></svg>';
    }

    function spendHtml(stats) {
        if (!stats || !stats.count) return '<p class="spse-hx-empty">' + escHtml(HX.spendEmpty) + '</p>';
        const legend = spendBuckets(stats).map(b => {
            const share = (b.total / stats.total * 100).toFixed(1);
            const last = b.lastAt != null ? spseFmtDay(b.lastAt) : '';
            return '<div class="spse-hx-pie-item">' +
                '<span class="spse-hx-pie-dot" style="background:' + b.color + '"></span>' +
                '<span class="spse-hx-pie-name">' + escHtml(b.label) +
                    '<span class="spse-hx-pie-sub">' + escHtml(b.count + ' ' + HX.spendCount + (last ? ' · ' + HX.spendLast + ' ' + last : '')) + '</span>' +
                '</span>' +
                '<span class="spse-hx-pie-val">' + escHtml(fmtSigned(-b.total)) + ' (' + share + '%)</span>' +
                '</div>';
        }).join('');
        return '<div class="spse-hx-pie">' + spendPieSvg(stats) +
            '<div class="spse-hx-pie-center">' +
                '<span class="spse-hx-pie-c-label">' + escHtml(HX.spendTotal) + '</span>' +
                '<span class="spse-hx-pie-c-value">' + escHtml(fmtSigned(-stats.total)) + '</span>' +
                '<span class="spse-hx-pie-c-sub">' + escHtml(stats.count + ' ' + HX.spendCount) + '</span>' +
            '</div></div>' +
            '<div class="spse-hx-pie-legend">' + legend + '</div>' +
            '<p class="spse-hx-note">' + escHtml(HX.spendScope.replace('{n}', String(stats.count))) + '</p>' +
            '<p class="spse-hx-note">' + escHtml(HX.spendNote) + '</p>';
    }

    function mixHtml(rows) {
        const items = (rows || []).filter(r => r.kind === 'earn' || r.kind === 'refund' || r.kind === 'redeem');
        const max = Math.max(...items.map(r => Math.abs(r.amount)), 1);
        return items.map(r => {
            const pct = Math.max(2, Math.round(Math.abs(r.amount) / max * 100));
            const color = r.kind === 'earn' ? '#8bc53f' : (r.kind === 'refund' ? '#f0a030' : '#d94a4a');
            return '<div class="spse-hx-mix-row"><span class="spse-hx-mix-label">' + escHtml(r.label) + '</span>' +
                '<span class="spse-hx-mix-track"><span style="width:' + pct + '%;background:' + color + '"></span></span>' +
                '<span class="spse-hx-mix-num">' + escHtml(fmtSigned(r.amount)) + '</span></div>';
        }).join('');
    }

    function locateSummary() {
        const box = document.querySelector('.rewards_token_summary');
        if (box && !box.closest('#spse-hx-strip, #spse-hx-modal')) {
            const parsed = parseTokenSummary(box);
            if (parsed) return { parsed: parsed, anchor: box };
        }
        let best = null;
        let bestTable = null;
        document.querySelectorAll('table').forEach(table => {
            if (table.closest('#spse-hx-strip, #spse-hx-modal')) return;
            const parsed = parseSummaryTable(table);
            if (parsed && (!best || parsed.rows.length > best.rows.length)) {
                best = parsed;
                bestTable = table;
            }
        });
        return { parsed: best, anchor: bestTable };
    }

    function waitRows(maxMs) {
        return new Promise(resolve => {
            const root = document.querySelector('#main_content') || document.body;
            let settled = null;
            const done = () => { obs.disconnect(); clearTimeout(cap); clearTimeout(settled); resolve(); };
            const obs = new MutationObserver(() => {
                clearTimeout(settled);
                settled = setTimeout(done, 400);
            });
            obs.observe(root, { childList: true, subtree: true });
            const cap = setTimeout(done, maxMs);
        });
    }

    function summaryLinks() {
        const root = document.querySelector('.rewards_token_summary') || document.querySelector('#main_content') || document.body;
        const clicks = [...root.querySelectorAll('[onclick]')].filter(el => /ViewPointsDetails|ViewPointRedemptionHistory/i.test(el.getAttribute('onclick') || ''));
        if (clicks.length) return clicks;
        return [...root.querySelectorAll('a, span, button')].filter(el => {
            const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
            return /^(查看详情|查看详细|view details|show details|詳細を表示|詳細を見る)$/i.test(t);
        });
    }

    function prev90Link() {
        const root = document.querySelector('#main_content') || document.body;
        // v2.8.0: 官方「之前 90 天」实测是 <span onclick="ViewEvents( 90 )">，不是 <a>；
        // 旧实现只找 <a> → 永远翻不了页。先按 onclick 找（与语言无关，只要正数=向前），
        // 再退回旧的文本匹配。
        const byOnclick = [...root.querySelectorAll('[onclick]')].find(el => /ViewEvents\s*\(\s*\d+\s*\)/.test(el.getAttribute('onclick') || ''));
        if (byOnclick) return byOnclick;
        return [...root.querySelectorAll('a')].find(a => /前\s*90|previous\s*90|過去\s*90|先前\s*90|上一个\s*90|이전\s*90/i.test(a.textContent || ''));
    }

    /** 当前 90 天窗口的范围文本（.history_paging），用来判断点完「之前 90 天」页面是否真的翻动 */
    function pagingWindowText() {
        const el = document.querySelector('.history_paging');
        return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : '';
    }

    async function pullLink(a) {
        const href = a.getAttribute('href') || '';
        if (/^https?:\/\//i.test(href) && /steampowered\.com/i.test(href)) {
            const html = await gmGetText(href, 20000);
            collectEventsFrom(new DOMParser().parseFromString(html, 'text/html'));
            return;
        }
        a.click();
        await waitRows(2500);
        collectEventsFrom(document.querySelector('#main_content') || document.body);
    }

    function setHxStatus(text) {
        hx.status = text;
        const el = document.getElementById('spse-hx-status');
        if (el) el.textContent = text;
    }

    async function syncDetails() {
        if (hx.loading) return;
        hx.loading = true;
        setHxStatus(HX.loading);
        renderHx();
        try {
            const links = summaryLinks();
            for (let i = 0; i < links.length; i++) {
                setHxStatus((isZh ? '正在读取分类 ' : 'Reading section ') + (i + 1) + '/' + links.length);
                await pullLink(links[i]);
                for (let p = 0; p < 8; p++) {
                    const prev = prev90Link();
                    if (!prev) break;
                    // v2.8.0: 旧去重键是 href+文本，span 没有 href → 键恒定，只会翻 1 页就 break。
                    // 改成「点之前记下窗口文本，点完没变就说明没有更早的窗口」。
                    const before = pagingWindowText();
                    if (!before) break;
                    setHxStatus((isZh ? '向前翻 90 天 ' : 'Previous 90 days ') + (p + 1));
                    await pullLink(prev);
                    if (pagingWindowText() === before) break;
                }
            }
            hx.data.months = monthsFromEvents(hx.events);
            hx.data.events = hx.events.slice(-4000).map(e => ({ t: e.t, delta: e.delta, cat: e.cat || spseSpendCategory(e.label) }));
            writePointsCache(hx.data);
            setHxStatus(HX.loaded.replace('{n}', String(hx.events.length)));
            console.log('[SPSE] 点数明细已加载 ' + hx.events.length + ' 笔');
        } catch (e) {
            setHxStatus(isZh ? '明细读取中断，已保留已读到的记录' : 'Stopped early; kept what was read');
            console.warn('[SPSE] 点数明细读取失败', e);
        }
        hx.loading = false;
        renderHx();
    }

    function kpiCard(label, value, tone) {
        return '<div class="spse-hx-kpi spse-hx-kpi--' + tone + '"><div class="spse-hx-kpi-label">' + escHtml(label) + '</div><div class="spse-hx-kpi-value">' + escHtml(value) + '</div></div>';
    }

    function renderHx() {
        const data = hx.data;
        if (!data) return;
        const strip = document.getElementById('spse-hx-strip');
        if (strip) {
            strip.innerHTML =
                '<div class="spse-hx-kpis">' +
                    kpiCard(HX.balance, fmtPoints(data.balance), 'balance') +
                    kpiCard(HX.earned, fmtPoints(data.earned), 'earn') +
                    kpiCard(HX.refund, fmtPoints(data.refunded), 'refund') +
                    kpiCard(HX.redeem, fmtPoints(data.redeemed), 'spend') +
                '</div>' +
                '<div class="spse-hx-side">' +
                    ((data.flow && data.flow.length >= 2) ? sparklineSvg(data.flow) : '') +
                    '<button type="button" class="spse-hx-open" id="spse-hx-open">' + escHtml(HX.title) + '</button>' +
                '</div>';
            const openBtn = document.getElementById('spse-hx-open');
            if (openBtn) openBtn.addEventListener('click', openHxModal);
        }
        const body = document.getElementById('spse-hx-body');
        if (!body) return;
        document.querySelectorAll('[data-hx-tab]').forEach(btn => {
            btn.classList.toggle('is-on', btn.dataset.hxTab === hx.tab);
        });
        let html = '';
        if (hx.tab === 'mix') {
            html = '<div class="spse-hx-mix">' + mixHtml(data.rows) + '</div>';
        } else if (hx.tab === 'curve') {
            const curve = hx.events.length ? sparklineSvg(eventCurve(hx.events)) : '';
            const bars = data.months && data.months.length ? monthBarsSvg(data.months) : '';
            html =
                '<div class="spse-hx-block"><div class="spse-hx-block-title">' + escHtml(HX.window) + '</div>' +
                    (curve || '<p class="spse-hx-empty">' + escHtml(HX.empty) + '</p>') +
                '</div>' +
                (bars ? '<div class="spse-hx-block"><div class="spse-hx-block-title">' + escHtml(HX.month) + '</div><div class="spse-hx-legend"><span class="spse-hx-dot spse-hx-dot--earn"></span>' + escHtml(HX.legendEarn) + '<span class="spse-hx-dot spse-hx-dot--spend"></span>' + escHtml(HX.legendSpend) + '</div>' + bars + '</div>' : '') +
                '<button type="button" class="spse-hx-load" id="spse-hx-load"' + (hx.loading ? ' disabled' : '') + '>' + escHtml(hx.loading ? HX.loading : HX.load) + '</button>';
        } else if (hx.tab === 'spend') {
            const spendStats = spseSpendStats(hx.events);
            html =
                '<div class="spse-hx-block"><div class="spse-hx-block-title">' + escHtml(HX.spend) + '</div>' +
                spendHtml(spendStats) +
                (!spendStats.count ? '<button type="button" class="spse-hx-load" id="spse-hx-load"' + (hx.loading ? ' disabled' : '') + '>' + escHtml(hx.loading ? HX.loading : HX.load) + '</button>' : '') +
                '</div>';
        } else {
            html =
                '<div class="spse-hx-kpis spse-hx-kpis--modal">' +
                    kpiCard(HX.balance, fmtPoints(data.balance), 'balance') +
                    kpiCard(HX.earned, fmtPoints(data.earned), 'earn') +
                    kpiCard(HX.refund, fmtPoints(data.refunded), 'refund') +
                    kpiCard(HX.redeem, fmtPoints(data.redeemed), 'spend') +
                '</div>' +
                '<div class="spse-hx-block"><div class="spse-hx-block-title">' + escHtml(i18n.pointsChartHint) + '</div>' +
                    ((data.flow && data.flow.length >= 2) ? sparklineSvg(data.flow) : '') +
                    '<p class="spse-hx-note">' + escHtml(HX.note) + '</p></div>' +
                '<button type="button" class="spse-hx-load" id="spse-hx-load"' + (hx.loading ? ' disabled' : '') + '>' + escHtml(hx.loading ? HX.loading : HX.load) + '</button>';
        }
        body.innerHTML = html;
        const loadBtn = document.getElementById('spse-hx-load');
        if (loadBtn) loadBtn.addEventListener('click', () => syncDetails());
        const status = document.getElementById('spse-hx-status');
        if (status) status.textContent = hx.status || '';
    }

    function openHxModal() {
        hx.open = true;
        const modal = document.getElementById('spse-hx-modal');
        if (modal) modal.classList.add('is-open');
        renderHx();
    }

    function closeHxModal() {
        hx.open = false;
        const modal = document.getElementById('spse-hx-modal');
        if (modal) modal.classList.remove('is-open');
    }

    function injectHistoryStyles() {
        if (document.getElementById('spse-hx-style')) return;
        const style = document.createElement('style');
        style.id = 'spse-hx-style';
        style.textContent = [
            '#spse-hx-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:stretch;margin:0 0 18px;padding:0;background:transparent;border:none;color:#c7d5e0;box-sizing:border-box}',
            '#spse-hx-strip .spse-hx-kpis{display:contents}',
            '.spse-hx-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}',
            '.spse-hx-kpis--modal{margin-bottom:16px}',
            '.spse-hx-kpi,.spse-hx-side{position:relative;min-width:0;min-height:112px;box-sizing:border-box;background:linear-gradient(180deg,#223246 0%,#172430 100%);border:1px solid rgba(255,255,255,.08);border-radius:10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05);overflow:hidden}',
            '.spse-hx-kpi{display:flex;flex-direction:column;justify-content:space-between;padding:16px 18px 14px}',
            '.spse-hx-kpi::before,.spse-hx-side::before{content:"";position:absolute;left:0;right:0;top:0;height:3px}',
            '.spse-hx-kpi--balance::before{background:#f5c050}',
            '.spse-hx-kpi--earn::before{background:#8bc53f}',
            '.spse-hx-kpi--refund::before{background:#ffb84d}',
            '.spse-hx-kpi--spend::before{background:#e25b5b}',
            '.spse-hx-side::before{background:#f0a030}',
            '.spse-hx-kpi-label{font-size:13px;font-weight:700;color:#a8b8c6;letter-spacing:.06em}',
            '.spse-hx-kpi-value{margin-top:10px;font-size:28px;font-weight:800;line-height:1;letter-spacing:-.03em;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}',
            '.spse-hx-kpi--earn .spse-hx-kpi-value{color:#9ad64a}',
            '.spse-hx-kpi--refund .spse-hx-kpi-value{color:#ffb84d}',
            '.spse-hx-kpi--spend .spse-hx-kpi-value{color:#ff6b6b}',
            '.spse-hx-kpi--balance .spse-hx-kpi-value{color:#f5c050}',
            '.spse-hx-side{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:14px 12px 12px}',
            '.spse-hx-side .spse-spark{flex:1 1 auto;width:100%;height:0;min-height:52px;background:transparent;display:block}',
            '.spse-hx-open,.spse-hx-load,#spse-hx-launch{border:1px solid rgba(240,160,48,.6);background:linear-gradient(180deg,rgba(240,160,48,.28),rgba(240,160,48,.1));color:#ffe0a8;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:14px;font-weight:800;letter-spacing:.08em}',
            '.spse-hx-open{width:100%}',
            '.spse-hx-open:hover,.spse-hx-load:hover,#spse-hx-launch:hover{background:rgba(240,160,48,.2)}',
            '.spse-hx-load{margin-top:12px}',
            '.spse-hx-load:disabled{opacity:.6;cursor:default}',
            '#spse-hx-launch{position:fixed;right:22px;bottom:22px;z-index:10050;box-shadow:0 8px 24px rgba(0,0,0,.35)}',
            '#spse-hx-modal{position:fixed;inset:0;z-index:10060;display:none;align-items:center;justify-content:center;background:rgba(8,14,22,.72)}',
            '#spse-hx-modal.is-open{display:flex}',
            '#spse-hx-card{width:min(760px,calc(100vw - 32px));max-height:min(86vh,820px);display:flex;flex-direction:column;background:#16202d;border:1px solid rgba(255,255,255,.08);border-radius:12px;box-shadow:0 16px 48px rgba(0,0,0,.45);color:#c7d5e0}',
            '.spse-hx-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px}',
            '.spse-hx-title{font-size:16px;font-weight:700;color:#fff}',
            '.spse-hx-close{width:28px;height:28px;border:none;background:transparent;color:#8f98a0;font-size:20px;cursor:pointer;line-height:1}',
            '.spse-hx-tabs{display:flex;gap:6px;padding:0 16px 12px}',
            '.spse-hx-tab{border:1px solid rgba(255,255,255,.08);background:transparent;color:#8f98a0;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:12px}',
            '.spse-hx-tab.is-on{color:#f0a030;border-color:rgba(240,160,48,.5);background:rgba(240,160,48,.1)}',
            '#spse-hx-body{padding:0 16px 8px;overflow:auto}',
            '#spse-hx-body .spse-spark{height:120px;background:rgba(0,0,0,.2);border-radius:6px}',
            '.spse-hx-block{margin-top:8px}',
            '.spse-hx-block-title{font-size:12px;color:#8f98a0;margin-bottom:6px}',
            '.spse-hx-note,.spse-hx-empty{font-size:12px;line-height:1.6;color:#8f98a0;margin:8px 0 0}',
            '.spse-hx-bars{width:100%;height:168px;display:block;background:rgba(0,0,0,.2);border-radius:6px}',
            '.spse-hx-legend{display:flex;gap:8px;align-items:center;font-size:11px;color:#8f98a0;margin-bottom:6px}',
            '.spse-hx-dot{width:8px;height:8px;border-radius:50%;display:inline-block}',
            '.spse-hx-dot--earn{background:#8bc53f;margin-right:2px}',
            '.spse-hx-dot--spend{background:#d94a4a;margin:0 2px 0 8px}',
            '.spse-hx-mix-row{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,2fr) auto;gap:10px;align-items:center;margin:8px 0;font-size:13px}',
            '.spse-hx-mix-label{color:#c7d5e0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.spse-hx-mix-track{height:8px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden}',
            '.spse-hx-mix-track span{display:block;height:100%;border-radius:4px}',
            '.spse-hx-mix-num{font-variant-numeric:tabular-nums;color:#fff;white-space:nowrap}',
            '.spse-hx-pie{position:relative;width:200px;height:200px;margin:4px auto 12px}',
            '.spse-hx-pie-svg{width:100%;height:100%;display:block}',
            '.spse-hx-pie-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;pointer-events:none}',
            '.spse-hx-pie-c-label{font-size:11px;color:#8f98a0}',
            '.spse-hx-pie-c-value{font-size:20px;font-weight:800;color:#fff;line-height:1.15;font-variant-numeric:tabular-nums}',
            '.spse-hx-pie-c-sub{font-size:11px;color:#8f98a0}',
            '.spse-hx-pie-legend{margin-top:2px}',
            '.spse-hx-pie-item{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.06)}',
            '.spse-hx-pie-item:first-child{border-top:none}',
            '.spse-hx-pie-dot{width:9px;height:9px;border-radius:50%}',
            '.spse-hx-pie-name{color:#c7d5e0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.spse-hx-pie-sub{display:block;font-size:11px;color:#8f98a0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.spse-hx-pie-val{font-variant-numeric:tabular-nums;color:#fff;font-size:13px;white-space:nowrap}',
            '#spse-hx-status{min-height:18px;padding:0 16px 14px;font-size:12px;color:#8f98a0}',
            '@media(max-width:860px){#spse-hx-strip{grid-template-columns:repeat(2,minmax(0,1fr))}#spse-hx-strip .spse-hx-side{grid-column:1 / -1}.spse-hx-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.spse-hx-kpi-value{font-size:24px}}'
        ].join('');
        document.head.appendChild(style);
    }

    function mountHistory(found) {
        if (document.getElementById('spse-hx-strip')) return;
        const anchor = found.anchor;
        anchor.querySelectorAll('tr, .td.cell').forEach(el => { el.dataset.spseSummary = '1'; });
        hx.data = found.parsed;
        const cached = readPointsCache();
        if (cached && cached.data) {
            if (cached.data.months && cached.data.months.length) hx.data.months = cached.data.months;
            if (cached.data.events && cached.data.events.length) {
                hx.events = cached.data.events.map(e => ({ t: e.t, delta: e.delta, label: '', cat: e.cat || '' }));
                hx.events.forEach(e => hx.seen.add(e.t + '|' + e.delta + '|'));
            }
        }
        writePointsCache(hx.data);
        const strip = document.createElement('div');
        strip.id = 'spse-hx-strip';
        const settings = anchor.closest('.account_settings_container');
        const header = settings && settings.previousElementSibling;
        const before = (header && header.classList.contains('account_header_line')) ? header : anchor;
        before.parentNode.insertBefore(strip, before);
        const launch = document.createElement('button');
        launch.id = 'spse-hx-launch';
        launch.type = 'button';
        launch.textContent = HX.title;
        launch.addEventListener('click', openHxModal);
        document.body.appendChild(launch);
        const modal = document.createElement('div');
        modal.id = 'spse-hx-modal';
        modal.innerHTML =
            '<div id="spse-hx-card">' +
                '<div class="spse-hx-head"><span class="spse-hx-title">' + escHtml(HX.title) + '</span>' +
                '<button type="button" class="spse-hx-close" id="spse-hx-close" aria-label="close">×</button></div>' +
                '<div class="spse-hx-tabs">' +
                    '<button type="button" class="spse-hx-tab" data-hx-tab="overview">' + escHtml(HX.overview) + '</button>' +
                    '<button type="button" class="spse-hx-tab" data-hx-tab="curve">' + escHtml(HX.curve) + '</button>' +
                    '<button type="button" class="spse-hx-tab" data-hx-tab="mix">' + escHtml(HX.mix) + '</button>' +
                    '<button type="button" class="spse-hx-tab" data-hx-tab="spend">' + escHtml(HX.spend) + '</button>' +
                '</div>' +
                '<div id="spse-hx-body"></div><div id="spse-hx-status"></div>' +
            '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', e => { if (e.target === modal) closeHxModal(); });
        modal.querySelector('#spse-hx-close').addEventListener('click', closeHxModal);
        modal.querySelectorAll('[data-hx-tab]').forEach(btn => {
            btn.addEventListener('click', () => { hx.tab = btn.dataset.hxTab; renderHx(); });
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && hx.open) closeHxModal(); });
        renderHx();
        console.log('[SPSE] 点数历史看板已挂载 balance=' + hx.data.balance);
    }

    function initHistoryPage() {
        injectHistoryStyles();
        const boot = () => {
            const found = locateSummary();
        if (!found.parsed || !found.anchor) return false;
            mountHistory(found);
            return true;
        };
        if (boot()) return;
        const obs = new MutationObserver(() => { if (boot()) obs.disconnect(); });
        obs.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => obs.disconnect(), 10000);
    }

    // ==================== 初始化 ====================
    let _indexStarted = false;
    let _reinjectionTimer = null;

    // ==================== v2.7.0 实验功能：点数物品市场行情标价（默认关闭） ====================
    // 原理：点数商店页里凡是自带 steamcommunity.com/market/listings/753/ 链接的物品（可交易），
    // 在链接旁标注当前市场价 + 预计税后收入。免 token 红线不破——hash 名直接取自页面自带链接。
    // 限流：单次会话最多 60 次查询、每次间隔 1.2s、GM 缓存 24h + 80 条上限（吸取 64MiB 中毒教训）。
    const MARKET_BADGE_ENABLED_KEY = 'spse_market_badge_enabled';
    const MARKET_PRICE_CACHE_KEY = 'spse_market_price_cache';
    const MARKET_PRICE_TTL = 24 * 60 * 60 * 1000;
    const MARKET_CACHE_CAP = 80;
    const MARKET_LOOKUP_INTERVAL = 1200;
    const MARKET_SESSION_MAX = 60;
    const MARKET_LISTINGS_PATH = '/market/listings/753/';

    const marketBadge = {
        queue: [], queued: new Set(), timer: null, observer: null, debTimer: null, session: 0,
        cache: (function () { try { const c = JSON.parse(GM_getValue(MARKET_PRICE_CACHE_KEY, '{}') || '{}'); return (c && typeof c === 'object') ? c : {}; } catch (e) { return {}; } })(),
    };

    function isMarketBadgeEnabled() {
        try { return GM_getValue(MARKET_BADGE_ENABLED_KEY, '0') === '1'; } catch (e) { return false; }
    }

    function saveMarketPriceCache() {
        try {
            spseTrimPriceCache(marketBadge.cache, MARKET_CACHE_CAP);
            GM_setValue(MARKET_PRICE_CACHE_KEY, JSON.stringify(marketBadge.cache));
        } catch (e) { /* 存储失败不影响主流程 */ }
    }

    function registerMarketMenu() {
        if (typeof GM_registerMenuCommand !== 'function') return;
        try {
            GM_registerMenuCommand(i18n.mktMenuToggle + (isMarketBadgeEnabled() ? ' [开]' : ' [关]'), () => {
                try {
                    GM_setValue(MARKET_BADGE_ENABLED_KEY, isMarketBadgeEnabled() ? '0' : '1');
                    location.reload();
                } catch (e) { /* ignore */ }
            });
        } catch (e) { /* 菜单失败不影响主流程 */ }
    }

    function startMarketBadgeScan() {
        if (marketBadge.observer) return;
        scanMarketLinks(document);
        let timer = null;
        marketBadge.observer = new MutationObserver(() => {
            if (timer) return;
            timer = setTimeout(() => { timer = null; scanMarketLinks(document); }, 300);
        });
        marketBadge.observer.observe(document.body, { childList: true, subtree: true });
        console.log('[SPSE] 市场行情徽标已开启（实验）');
    }

    function scanMarketLinks(root) {
        if (!root || !root.querySelectorAll) return;
        const links = root.querySelectorAll('a[href*="' + MARKET_LISTINGS_PATH + '"]');
        for (let i = 0; i < links.length; i++) {
            const a = links[i];
            if (a.dataset.spseMkt) continue;                  // '0'=已入队 '1'=已标 '2'=查无行情
            const hash = spseMarketHashFromUrl(a.href);
            if (!hash) continue;
            a.dataset.spseMkt = '0';
            const cached = marketBadge.cache[hash];
            if (cached && cached.t && (Date.now() - cached.t) < MARKET_PRICE_TTL) {
                renderMarketBadge(a, cached);
                continue;
            }
            if (marketBadge.queued.has(hash)) continue;
            marketBadge.queued.add(hash);
            marketBadge.queue.push({ anchor: a, hash: hash });
        }
        processMarketQueue();
    }

    function processMarketQueue() {
        if (marketBadge.timer) return;
        const next = () => {
            marketBadge.timer = null;
            if (!marketBadge.queue.length || marketBadge.session >= MARKET_SESSION_MAX) return;
            const item = marketBadge.queue.shift();
            marketBadge.session++;
            fetchMarketPrice(item).catch(() => { item.anchor.dataset.spseMkt = '2'; });
            marketBadge.timer = setTimeout(next, MARKET_LOOKUP_INTERVAL);
        };
        marketBadge.timer = setTimeout(next, 150);
    }

    async function fetchMarketPrice(item) {
        const url = 'https://steamcommunity.com/market/priceoverview/?appid=753&market_hash_name=' + encodeURIComponent(item.hash);
        const data = await gmFetch(url, { json: true, timeout: 15000 });
        if (!data || !data.success) throw new Error('no data');
        const parsed = spseParsePriceString(data.median_price || data.lowest_price || '');
        const net = parsed ? spseNetOfCents(parsed.cents) : null;
        if (!parsed || !net) throw new Error('unparsable');
        const entry = { p: parsed.prefix + spseFormatCents(parsed.cents), n: net.net, t: Date.now() };
        marketBadge.cache[item.hash] = entry;
        saveMarketPriceCache();
        renderMarketBadge(item.anchor, entry);
    }

    function renderMarketBadge(anchor, entry) {
        try {
            if (!anchor || anchor.dataset.spseMktBadge === '1') return;
            anchor.dataset.spseMktBadge = '1';
            anchor.dataset.spseMkt = '1';
            const estInfo = spseProbePointsCost(anchor);
            const estCash = estInfo ? spsePointsToCash(estInfo, state.pointsConversion) : null;
            const html = spseMarketBadgeHtml({
                priceText: entry.p,
                netCents: entry.n * 1,            // GM 缓存里存的是到手 cents
                estCash: estCash,
                estHint: i18n.mktEstHint,
            });
            if (!html) return;
            anchor.insertAdjacentHTML('afterend', html);
        } catch (e) { /* 渲染失败不影响页面 */ }
    }

    function init() {
        // 等待 React SPA 渲染 #points_shop_root
        const rootEl = document.getElementById('points_shop_root');
        if (!rootEl) {
            const waitObserver = new MutationObserver(() => {
                if (document.getElementById('points_shop_root')) {
                    waitObserver.disconnect();
                    setTimeout(init, 300);
                }
            });
            waitObserver.observe(document.body, { childList: true, subtree: true });
            return;
        }

        // 尝试注入搜索框
        const injected = injectSearchBox();

        if (!injected) {
            // SPA 尚未完整渲染侧边栏，等待并重试
            const retryObserver = new MutationObserver(() => {
                if (injectSearchBox()) {
                    retryObserver.disconnect();
                    startIndexBuild();
                }
            });
            retryObserver.observe(rootEl, { childList: true, subtree: true });
            setTimeout(() => retryObserver.disconnect(), 15000);
            return;
        }

        startIndexBuild();
    }

    function startIndexBuild() {
        if (_indexStarted) return;
        _indexStarted = true;
        refreshIndex().then(() => { warmDiscovery(); });
        startReinjectionGuard();
        // v2.7.0: 市场行情徽标（实验，菜单开关）——菜单始终注册，扫描仅在开启时启动
        registerMarketMenu();
        if (isMarketBadgeEnabled()) startMarketBadgeScan();
    }

    /**
     * React SPA 导航时可能重新渲染侧边栏导致搜索框丢失
     * 定期检测并在需要时重新注入
     */
    function startReinjectionGuard() {
        if (_reinjectionTimer) clearInterval(_reinjectionTimer);
        _reinjectionTimer = setInterval(() => {
            if (!document.getElementById('spse-search-container')) {
                if (injectSearchBox()) {
                    console.log('[SPSE] 搜索框重新注入成功');
                    // 重新注入后更新进度条状态
                    updateProgressBar();
                }
            } else {
                syncOfficialSearch();
                if (discovery.open) positionDiscovery();   // SPA 重排后贴回输入框下方
            }
        }, 2000);
        watchOfficialSearch();
    }

    /** 切换到「游戏个人资料」时官方搜索框是后挂上的，盯着商店根节点及时接管。 */
    function watchOfficialSearch() {
        const root = document.getElementById('points_shop_root');
        if (!root || root.dataset.spseOfficialWatch === '1') return;
        root.dataset.spseOfficialWatch = '1';
        let timer = null;
        const obs = new MutationObserver(() => {
            if (timer) return;
            timer = setTimeout(() => {
                timer = null;
                if (document.getElementById('spse-search-container')) syncOfficialSearch();
            }, 150);
        });
        obs.observe(root, { childList: true, subtree: true });
    }

    // 启动
    function bootSpse() {
        if (location.pathname.indexOf('/pointssummary') === 0) initHistoryPage();
        else init();
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootSpse, 500));
    } else {
        setTimeout(bootSpse, 500);
    }

})();
