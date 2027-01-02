// ==UserScript==
// @name         Steam 好友管理器
// @namespace    steam-friend-manager
// @version      1.6.8
// @description  在 Steam 好友页面增强展示好友天数、国家/地区旗帜、VAC封禁、最近在线、在线状态。提供控制浮窗、好友总览（个人信息+KPI+筛选表格一体化）、家庭组浮窗、个人游戏库浮窗、游戏库浮窗（精品游戏/系列游戏/Humble Choice 月包库/TGA 获奖游戏+分析入库）。支持好友动态监控、入库/游玩动态追踪、绝版收藏检测、共同好友查询。v1.6.8 家庭组刷新改为复用已打开的商店页后台同步，无商店页时后台不激活打开并自动关闭，不再跳转新页面。
// @author       SmallFork & SmallRob & Antigravity
// @license      MIT
// @match        https://steamcommunity.com/*/friends*
// @match        https://store.steampowered.com/*
// @connect      api.steampowered.com
// @connect      steampowered.com
// @connect      store.steampowered.com
// @connect      steamcommunity.com
// @connect      raw.githubusercontent.com
// @connect      nintendo.com
// @connect      mzstatic.com
// @connect      spong.com
// @connect      mobygames.com
// @connect      gamingbolt.com
// @connect      launchbox-app.com
// @connect      fifauteam.com
// @resource     delistedData https://raw.githubusercontent.com/SmallFork/json/main/steam_delisted_apps.json
// @resource     stressData https://raw.githubusercontent.com/SmallFork/json/main/Featured_Games.json
// @resource     seriesData https://raw.githubusercontent.com/SmallFork/json/main/game_series.json
// @resource     humbleChoiceData https://raw.githubusercontent.com/SmallFork/json/main/Humble_Choice.json
// @resource     tgaData https://raw.githubusercontent.com/SmallFork/json/main/TGA_winners.json
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_addStyle
// @grant        GM_getResourceText
// @grant        GM_info
// @grant        GM_openInTab
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @run-at       document-idle
// @tag          Steam
// @icon         data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='48' fill='%23171a21'/><circle cx='50' cy='38' r='16' fill='%2366c0f4'/><path d='M50 58c-18 0-32 10-32 22v4c0 2 2 4 4 4h56c2 0 4-2 4-4v-4c0-12-14-22-32-22z' fill='%2366c0f4'/><circle cx='78' cy='28' r='10' fill='%23f59e0b'/><path d='M74 28l3 3 6-6' stroke='white' stroke-width='2.5' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>
// ==/UserScript==

(function () {
    'use strict';
    const _v = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || 'unknown';
    console.log(`%c[Steam 好友管理器] v${_v} 已启动`, 'color:#66c0f4;font-weight:bold;font-size:13px');

    /* ================================================================
     *  PART 1 · 常量与静态资源
     * ================================================================ */
    // ==================== 全局常量配置 ====================
    // ===== UI 提示与动画时长（ms）=====
    const TOAST_DURATION = 3000;       // Toast 显示时长
    const TOAST_FADE_MS = 300;         // Toast 淡出动画时长
    const RENDER_THROTTLE_MS = 800;    // 批量查询时 DOM 刷新节流间隔（避免频繁重绘）

    // ===== API 批量请求并发与批次大小 =====
    const MUTUAL_CONCURRENCY = 20;     // 共同好友查询：智能并发池初始并发数（遇429自动降速）
    const VAC_BATCH_SIZE = 100;        // VAC 封禁查询：每次 API 请求的好友数（GetPlayerBans 上限100）
    const LEVEL_CONCURRENCY = 30;      // 等级查询：智能并发池并发数（GetSteamLevel 不支持批量，单次1个）
    const SUMMARY_BATCH_SIZE = 100;    // 玩家摘要查询：每次 API 请求的好友数（GetPlayerSummaries 上限100）

    // ==================== 共享常量 ====================
    // 时间常量（秒）
    const SECONDS_PER_MINUTE = 60;
    const SECONDS_PER_HOUR = 3600;
    const SECONDS_PER_DAY = 86400;
    const SECONDS_PER_MONTH = 2592000;  // 30天
    const SECONDS_PER_YEAR = 31536000;  // 365天
    const CONTRIB_DAYS = 14;            // 近期贡献天数
    // 许可页分页加载上限
    const MAX_LICENSE_PAGES = 50;

    // 缓存 TTL（毫秒）
    const NAME_CACHE_TTL = 15 * 864e5;              // 游戏中文名缓存15天
    const MY_LIBRARY_TTL = 24 * 60 * 60 * 1000;     // 我的游戏库数据缓存24小时（全部/已玩/未玩/游玩时长/最近游玩/入库动态/绝版收藏，与数据时间戳对比）
    const RECENT_TTL = 24 * 60 * 60 * 1000;         // 最近游玩记录缓存1天
    const FAMILY_PLAY_TTL = 24 * 60 * 60 * 1000;    // 家庭组游玩动态缓存1天
    const FAMILY_REFRESH_COOLDOWN = 24 * 60 * 60 * 1000;  // 家庭组缓存TTL 24小时（TTL内开窗直接渲染缓存不发请求，超时才后台刷新；手动按钮始终强制刷新）
    const STRESS_DETECT_TTL = 24 * 60 * 60 * 1000;        // 预购游戏网页检测结果缓存1天

    const CHART_COLORS = ['#06cfbe', '#54a0ff', '#ff9f43', '#a29bfe', '#ff6b6b', '#2ed573'];
    const DEFAULT_AVATAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#3b82f6"/><circle cx="32" cy="24" r="12" fill="rgba(255,255,255,0.7)"/><path d="M10 56c0-8 10-16 22-16s22 8 22 16" fill="rgba(255,255,255,0.5)"/></svg>');

    // ==================== 共享工具（合并重复实现） ====================
    const DELISTED_TYPES = [
        { key: 'delisted', color: '#f44336' },
        { key: 'purchase_disabled', color: '#ff9800' },
        { key: 'f2p_unavailable', color: '#ce93d8' },
        { key: 'retail_only', color: '#64b5f6' },
        { key: 'test_app', color: '#90a4ae' }
    ];
    function hexToRgba(hex, a) {
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${a})`;
    }
    // 头像加载失败回退默认图（img onerror 共享处理器）
    function sfAvatarError() { this.removeEventListener('error', sfAvatarError); this.src = DEFAULT_AVATAR; }
    // 按月聚合每个成员的入库数（仅计入首次入库成员，后续重复购买不计数）
    function buildMonthlyFirstOwnerMap(gameInfo) {
        const monthlyMap = new Map();
        Object.entries(gameInfo).forEach(([appid, info]) => {
            if (!info.time || info.time <= 0) return;
            const d = new Date(info.time * 1000);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyMap.has(key)) monthlyMap.set(key, {});
            const entry = monthlyMap.get(key);
            const firstOwner = (info.owners || [])[0];
            if (firstOwner) entry[firstOwner] = (entry[firstOwner] || 0) + 1;
        });
        return monthlyMap;
    }
    // 按拥有者数量分6档配色（1人独占~6人共享）
    const OWNER_COLORS = [
        { color: '#06cfbe', bg: 'rgba(6,207,190,0.06)', border: 'rgba(6,207,190,0.35)' },   // 1人
        { color: '#54a0ff', bg: 'rgba(84,160,255,0.06)', border: 'rgba(84,160,255,0.35)' },  // 2人
        { color: '#ff9f43', bg: 'rgba(255,159,67,0.06)', border: 'rgba(255,159,67,0.35)' },  // 3人
        { color: '#2ed573', bg: 'rgba(46,213,115,0.06)', border: 'rgba(46,213,115,0.35)' },  // 4人
        { color: '#ff6b6b', bg: 'rgba(255,107,107,0.06)', border: 'rgba(255,107,107,0.35)' }, // 5人
        { color: '#a29bfe', bg: 'rgba(162,155,254,0.06)', border: 'rgba(162,155,254,0.35)' }  // 6人
    ];
    function getOwnerStyle(ownerCount) { return OWNER_COLORS[Math.min(ownerCount - 1, OWNER_COLORS.length - 1)]; }

    // ==================== SVG 图标 (精致笔画风格) ====================
    const _S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    const VAC_SHIELD_D = 'M12 22s8-3 8-10V7l-8-4-8 4v5c0 7 8 10 8 10z';
    const ICONS = {
        // 通用 UI
        close: `<svg class="sfd-svg" ${_S}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
        expand: `<svg class="sfd-svg" ${_S}><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
        minimize: `<svg class="sfd-svg" ${_S}><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`,
        seriesDetail: `<svg class="sfd-svg" ${_S}><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="8" y1="17" x2="8" y2="13"/><line x1="12" y1="17" x2="12" y2="10.5"/><line x1="16" y1="17" x2="16" y2="14"/></svg>`,
        search: `<svg class="sfd-svg" ${_S}><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>`,
        settings: `<svg class="sfd-svg" ${_S}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
        refresh: `<svg class="sfd-svg" ${_S}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
        spinner: `<svg class="sfd-svg" ${_S}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
        check: `<svg class="sfd-svg" ${_S}><polyline points="20 6 9 17 4 12"/></svg>`,
        clock: `<svg class="sfd-svg" ${_S}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
        calendar: `<svg class="sfd-svg" ${_S}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
        // 人物
        user: `<svg class="sfd-svg" ${_S}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
        users: `<svg class="sfd-svg" ${_S}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        userPlaceholder: '<svg class="sfd-svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>',
        mutual: `<svg class="sfd-svg" ${_S}><circle cx="8" cy="8" r="3.5"/><path d="M2 21v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/><circle cx="16" cy="8" r="3.5"/><path d="M22 21v-1a5 5 0 0 0-5-5h-2a5 5 0 0 0-4 1.5"/></svg>`,
        lock: `<svg class="sfd-svg" ${_S}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
        // 游戏与数据
        game: `<svg class="sfd-svg" ${_S}><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M12 12h.01"/><path d="M17 10h.01"/><path d="M17 14h.01"/><path d="M7 12h4"/><path d="M9 10v4"/></svg>`,
        package: `<svg class="sfd-svg" ${_S}><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>`,
        barChart: `<svg class="sfd-svg" ${_S}><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>`,
        grid: `<svg class="sfd-svg" ${_S}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
        trending: `<svg class="sfd-svg" ${_S}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
        activity: `<svg class="sfd-svg" ${_S}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
        pie: `<svg class="sfd-svg" ${_S}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>`,
        insights: `<svg class="sfd-svg" ${_S}><path d="M9 11H5a2 2 0 0 0-2 2v7h6v-7m4-4h6a2 2 0 0 1 2 2v11h-6V7z"/><path d="M9 2h6v2H9z"/><path d="M7 7h2v8H7zM15 9h2v6h-2z"/></svg>`,
        heart: `<svg class="sfd-svg" ${_S}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
        // 家庭组
        family: `<svg class="sfd-svg" ${_S}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/><path d="M3 9h18"/></svg>`,
        // 等级与奖杯
        level: `<svg class="sfd-svg" ${_S}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg>`,
        trophy: `<svg class="sfd-svg" ${_S}><path d="M6 9H4v2a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5V9h-2"/><path d="M6 9V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><path d="M6 9h12"/><path d="M9 22h6"/><path d="M12 17v5"/></svg>`,
        // 其他 UI
        monitor: `<svg class="sfd-svg" ${_S}><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>`,
        steam: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 12-5.373 12-12S18.605 0 11.979 0z"/></svg>',
        // VAC 盾牌（固定颜色，不继承 currentColor）：盾形轮廓公共路径 + 变体内部图形
        shieldGreen: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#4CAF50" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${VAC_SHIELD_D}"/><path d="M9 12l2 2 4-4"/></svg>`,
        shieldRed: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#EF5350" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${VAC_SHIELD_D}"/><path d="M15 9l-6 6"/><path d="M9 9l6 6"/></svg>`,
        shieldDevBan: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FF9800" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${VAC_SHIELD_D}"/><path d="M12 8v4"/><circle cx="12" cy="16" r="0.5" fill="#FF9800"/></svg>`,
        shieldBothBan: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${VAC_SHIELD_D}" stroke="#EF5350"/><path d="M15 9l-6 6" stroke="#EF5350"/><path d="M9 9l6 6" stroke="#EF5350"/><path d="M12 6v2" stroke="#FF9800"/><circle cx="12" cy="12" r="0.5" fill="#FF9800"/></svg>`,
        shieldDots: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>',
        flame: `<svg class="sfd-svg" ${_S}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
        userPlus: `<svg class="sfd-svg" ${_S}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`,
        manageList: `<svg class="sfd-svg" ${_S}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
        copy: `<svg class="sfd-svg" ${_S}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
        database: `<svg class="sfd-svg" ${_S}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
        trash: `<svg class="sfd-svg" ${_S}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    };

    // ==================== SVG 国旗 ====================
    const FLAGS = {
        CN:'<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><polygon fill="#ffde00" points="10.67,4.80 12.28,9.78 17.51,9.78 13.28,12.85 14.90,17.82 10.67,14.75 6.43,17.82 8.05,12.85 3.82,9.78 9.05,9.78"/><polygon fill="#ffde00" points="20.34,6.14 21.42,4.77 20.44,3.32 22.08,3.92 23.15,2.54 23.09,4.29 24.73,4.88 23.06,5.36 23.00,7.11 22.02,5.66"/><polygon fill="#ffde00" points="24.23,9.98 25.78,9.19 25.51,7.46 26.74,8.69 28.29,7.90 27.51,9.45 28.74,10.68 27.02,10.42 26.23,11.97 25.95,10.25"/><polygon fill="#ffde00" points="24.32,16.07 26.06,16.06 26.59,14.40 27.14,16.06 28.88,16.05 27.47,17.08 28.02,18.74 26.60,17.72 25.20,18.75 25.73,17.09"/><polygon fill="#ffde00" points="20.55,19.99 22.14,20.70 23.31,19.41 23.13,21.14 24.72,21.85 23.01,22.21 22.83,23.95 21.96,22.44 20.26,22.80 21.42,21.50"/></svg>',
        US:'<svg viewBox="0 0 64 48"><path fill="#b22234" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#3c3b6e" d="M0 0h28v20H0z"/></svg>',
        JP:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#bc002d"/></svg>',
        KR:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#cd2e3a"/></svg>',
        TW:'<svg viewBox="0 0 64 48"><path fill="#fe0000" d="M0 0h64v48H0z"/><path fill="#000095" d="M0 0h28v20H0z"/><circle cx="14" cy="10" r="5" fill="#fff"/></svg>',
        MO:'<svg viewBox="0 0 64 48"><path fill="#007944" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 8l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
        HK:'<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
        GB:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M0 0l64 48M64 0L0 48"/><path stroke="#c8102e" stroke-width="5" d="M0 0l64 48M64 0L0 48"/><path stroke="#fff" stroke-width="14" d="M32 0v48M0 24h64"/><path stroke="#c8102e" stroke-width="8" d="M32 0v48M0 24h64"/></svg>',
        DE:'<svg viewBox="0 0 64 48"><path fill="#000" d="M0 0h64v16H0z"/><path fill="#d00" d="M0 16h64v16H0z"/><path fill="#ffce00" d="M0 32h64v16H0z"/></svg>',
        FR:'<svg viewBox="0 0 64 48"><path fill="#002395" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ed2939" d="M43 0h21v48H43z"/></svg>',
        RU:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#0039a6" d="M0 16h64v12H0z"/><path fill="#d52b1e" d="M0 32h64v16H0z"/></svg>',
        AU:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l28 20M28 0L0 20"/><path stroke="#c8102e" stroke-width="3" d="M0 0l28 20M28 0L0 20"/><circle cx="48" cy="24" r="4" fill="#fff"/></svg>',
        CA:'<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0zm48 0h16v48H48z"/><path fill="#fff" d="M16 0h32v48H16z"/><path fill="#ff0000" d="M32 10l4 10h8l-6 5 2 9-8-5-8 5 2-9-6-5h8z"/></svg>',
        BR:'<svg viewBox="0 0 64 48"><path fill="#009b3a" d="M0 0h64v48H0z"/><path fill="#ffdf00" d="M32 8l20 16-20 16L12 24z"/><circle cx="32" cy="24" r="8" fill="#002776"/></svg>',
        IN:'<svg viewBox="0 0 64 48"><path fill="#ff9933" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#138808" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="4" fill="none" stroke="#000080" stroke-width="2"/></svg>',
        SG:'<svg viewBox="0 0 64 48"><path fill="#ef3340" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/><circle cx="16" cy="12" r="6" fill="#fff"/><circle cx="18" cy="12" r="5" fill="#ef3340"/></svg>',
        MY:'<svg viewBox="0 0 64 48"><path fill="#cc0001" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M0 6h64M0 12h64M0 18h64M0 24h64M0 30h64M0 36h64M0 42h64"/><path fill="#010066" d="M0 0h28v24H0z"/><circle cx="12" cy="12" r="6" fill="#fc0"/></svg>',
        TH:'<svg viewBox="0 0 64 48"><path fill="#a51931" d="M0 0h64v8H0zm0 40h64v8H0z"/><path fill="#fff" d="M0 8h64v8H0zm0 32h64v8H0z"/><path fill="#2d2a4a" d="M0 16h64v16H0z"/></svg>',
        VN:'<svg viewBox="0 0 64 48"><path fill="#da251d" d="M0 0h64v48H0z"/><path fill="#ff0" d="M32 12l4 12h12l-10 7 4 11-10-7-10 7 4-11-10-7h12z"/></svg>',
        ID:'<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/></svg>',
        PH:'<svg viewBox="0 0 64 48"><path fill="#0038a8" d="M16 0h48v24H16z"/><path fill="#ce1126" d="M16 24h48v24H16z"/><path fill="#fff" d="M0 0l24 24L0 48z"/></svg>',
        NZ:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><circle cx="46" cy="24" r="4" fill="#c8102e" stroke="#fff" stroke-width="2"/></svg>',
        SE:'<svg viewBox="0 0 64 48"><path fill="#006aa7" d="M0 0h64v48H0z"/><path stroke="#fecc02" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
        NO:'<svg viewBox="0 0 64 48"><path fill="#ba0c2f" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/><path stroke="#00205b" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
        FI:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path stroke="#003580" stroke-width="10" d="M20 0v48M0 24h64"/></svg>',
        DK:'<svg viewBox="0 0 64 48"><path fill="#c8102e" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/></svg>',
        NL:'<svg viewBox="0 0 64 48"><path fill="#ae1c28" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#21468b" d="M0 32h64v16H0z"/></svg>',
        IT:'<svg viewBox="0 0 64 48"><path fill="#009246" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce2b37" d="M43 0h21v48H43z"/></svg>',
        ES:'<svg viewBox="0 0 64 48"><path fill="#aa151b" d="M0 0h64v12H0zm0 36h64v12H0z"/><path fill="#f1bf00" d="M0 12h64v24H0z"/></svg>',
        PL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#dc143c" d="M0 24h64v24H0z"/></svg>',
        UA:'<svg viewBox="0 0 64 48"><path fill="#0057b7" d="M0 0h64v24H0z"/><path fill="#ffd700" d="M0 24h64v24H0z"/></svg>',
        TR:'<svg viewBox="0 0 64 48"><path fill="#e30a17" d="M0 0h64v48H0z"/><circle cx="26" cy="24" r="10" fill="#fff"/><circle cx="30" cy="24" r="8" fill="#e30a17"/><circle cx="40" cy="24" r="4" fill="#fff"/></svg>',
        SA:'<svg viewBox="0 0 64 48"><path fill="#006c35" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M16 34h32"/></svg>',
        AE:'<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0z"/><path fill="#00732f" d="M16 0h48v16H16z"/><path fill="#fff" d="M16 16h48v16H16z"/><path fill="#000" d="M16 32h48v16H16z"/></svg>',
        EG:'<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#000" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="5" fill="#c09300"/></svg>',
        ZA:'<svg viewBox="0 0 64 48"><path fill="#007749" d="M0 0h64v48H0z"/><path fill="#ffb612" d="M0 12h64v24H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#de3831" d="M0 20h64v8H0z"/></svg>',
        IL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path stroke="#0038b8" stroke-width="4" d="M0 8h64M0 40h64"/><path fill="none" stroke="#0038b8" stroke-width="2" d="M32 16l8 14H24zM32 32l-8-14h16z"/></svg>',
        MX:'<svg viewBox="0 0 64 48"><path fill="#006847" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/></svg>',
        AR:'<svg viewBox="0 0 64 48"><path fill="#74acdf" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><circle cx="32" cy="24" r="4" fill="#f6b40e"/></svg>',
        CL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#d52b1e" d="M0 24h64v24H0z"/><path fill="#0039a6" d="M0 0h20v24H0z"/><circle cx="10" cy="12" r="4" fill="#fff"/></svg>',
        CH:'<svg viewBox="0 0 48 48"><path fill="#d52b1e" d="M0 0h48v48H0z"/><path fill="#fff" d="M20 10h8v28h-8z"/><path fill="#fff" d="M10 20h28v8H10z"/></svg>',
        AT:'<svg viewBox="0 0 64 48"><path fill="#ed2939" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/></svg>',
        BE:'<svg viewBox="0 0 64 48"><path fill="#000" d="M0 0h21v48H0z"/><path fill="#fae042" d="M21 0h22v48H21z"/><path fill="#ed2939" d="M43 0h21v48H43z"/></svg>',
        PT:'<svg viewBox="0 0 64 48"><path fill="#006600" d="M0 0h24v48H0z"/><path fill="#ff0000" d="M24 0h40v48H24z"/></svg>',
        GR:'<svg viewBox="0 0 64 48"><path fill="#0d5eaf" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#fff" d="M0 0h28v20H0z"/><path stroke="#0d5eaf" stroke-width="4" d="M0 10h28M14 0v20"/></svg>',
        CZ:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#d7141a" d="M0 24h64v24H0z"/><path fill="#11457e" d="M0 0l32 24L0 48z"/></svg>',
        HU:'<svg viewBox="0 0 64 48"><path fill="#ce2939" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#477050" d="M0 32h64v16H0z"/></svg>',
        RO:'<svg viewBox="0 0 64 48"><path fill="#002b7f" d="M0 0h21v48H0z"/><path fill="#fcd116" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/></svg>',
        BG:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#00966e" d="M0 16h64v16H0z"/><path fill="#d62612" d="M0 32h64v16H0z"/></svg>',
        SK:'<svg viewBox="0 0 64 48"><path fill="#0b4ea2" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#ee1c25" d="M0 32h64v16H0z"/></svg>',
        IE:'<svg viewBox="0 0 64 48"><path fill="#009a49" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ff8200" d="M43 0h21v48H43z"/></svg>',
        HR:'<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#171796" d="M0 32h64v16H0z"/></svg>',
        SI:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#005da6" d="M0 16h64v16H0z"/><path fill="#ed1c24" d="M0 32h64v16H0z"/></svg>',
        LT:'<svg viewBox="0 0 64 48"><path fill="#006a44" d="M0 0h64v16H0z"/><path fill="#fdb913" d="M0 16h64v16H0z"/><path fill="#c1272d" d="M0 32h64v16H0z"/></svg>',
        LV:'<svg viewBox="0 0 64 48"><path fill="#9e3039" d="M0 0h64v48H0z"/><path fill="#fff" d="M0 16h64v16H0z"/></svg>',
        EE:'<svg viewBox="0 0 64 48"><path fill="#0072ce" d="M0 0h64v16H0z"/><path fill="#000" d="M0 16h64v16H0z"/><path fill="#fff" d="M0 32h64v16H0z"/></svg>',
        IS:'<svg viewBox="0 0 64 48"><path fill="#003897" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/><path stroke="#d72828" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
        LU:'<svg viewBox="0 0 64 48"><path fill="#ef3340" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#0096d6" d="M0 32h64v16H0z"/></svg>',
        MT:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path fill="#cf142b" d="M0 0h32v48H0z"/><path fill="#d4a017" d="M16 8l4 12h12l-10 7 4 12-10-7-10 7 4-12-10-7h12z"/></svg>',
        CY:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path fill="#d57800" d="M16 24l6 8h20l6-8z"/><circle cx="32" cy="16" r="5" fill="#d57800"/></svg>',
        LI:'<svg viewBox="0 0 64 48"><path fill="#002b7f" d="M0 0h64v16H0z"/><path fill="#ce1126" d="M0 16h64v32H0z"/><path fill="#ffd700" d="M8 4h6l2-4 2 4h6l-5 4 2 6-5-4-5 4 2-6z"/></svg>',
        NE:'<svg viewBox="0 0 64 48"><path fill="#0db02b" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#e05206" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="5" fill="#e05206"/></svg>',
        MC:'<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/></svg>',
        XK:'<svg viewBox="0 0 64 48"><path fill="#24408c" d="M0 0h64v48H0z"/><path fill="#d0a650" d="M0 16h64v16H0z"/></svg>',
        VG:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path fill="#fff" d="M0 0l28 18v-4l-28-18h4l24 16v-14l-24 14v-14z"/><path fill="#c8102e" d="M0 0l28 18v-2l-26-16h2l24 14v-12l-24 14v-12z"/><path fill="#f1bf00" d="M40 16h12v16H40z"/><path fill="#012169" d="M44 20h4v8h-4z"/></svg>',
        CW:'<svg viewBox="0 0 64 48"><path fill="#004b87" d="M0 0h64v48H0z"/><path fill="#f9e814" d="M0 28h64v6H0z"/><circle cx="16" cy="16" r="6" fill="#f9e814"/><circle cx="16" cy="20" r="4" fill="#004b87"/></svg>'
    };

    function flagSvg(cc) {
        if (!cc || cc.length !== 2) return '';
        const uc = cc.toUpperCase(), svg = FLAGS[uc];
        const style = 'display:inline-block;width:18px;height:13px;vertical-align:middle;flex-shrink:0';
        if (svg) return svg.replace('<svg ', `<svg style="${style}" `);
        return `<svg viewBox="0 0 20 15" style="${style}"><rect width="20" height="15" rx="2" fill="#4a5568"/><text x="10" y="11" text-anchor="middle" font-size="8" font-weight="700" fill="#e2e8f0" font-family="system-ui,sans-serif">${uc}</text></svg>`;
    }

    // 浮窗统一尺寸（修改宽高只需改此处）
    const POPUP_W = 1100, POPUP_H = 700;


    // ==================== CSS 样式 ====================
    const CSS_STYLES = [
        ':root{--sfd-bg-card:rgba(30,41,59,0.95);--sfd-border:rgba(102,192,244,0.2);--sfd-border-focus:rgba(102,192,244,0.6);--sfd-text-primary:#f8fafc;--sfd-text-secondary:#94a3b8;--sfd-accent-blue:#3b82f6;--sfd-accent-green:#10b981;--sfd-accent-purple:#8b5cf6;--sfd-accent-amber:#f59e0b;--sfd-accent-rose:#f43f5e;--sfd-radius-lg:16px;--sfd-radius-md:10px;--sfd-shadow:0 10px 40px rgba(0,0,0,0.5);--sfd-transition:all 0.25s cubic-bezier(0.4,0,0.2,1)}',
        '.sfd-svg{width:16px;height:16px;display:inline-block;vertical-align:middle;stroke-width:2.2}',
        '.sfd-trigger-base{position:fixed!important;right:24px!important;width:36px!important;height:36px!important;border:none!important;border-radius:50%!important;cursor:pointer!important;z-index:500!important;display:flex!important;align-items:center;justify-content:center;font-size:18px;color:#fff!important;transition:var(--sfd-transition)!important;user-select:none}',
        '.sfd-trigger-panel{bottom:30px!important;right:156px!important;background:linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%)!important;box-shadow:0 4px 20px rgba(59,130,246,0.4)!important}',
        '.sfd-trigger-panel:hover{transform:scale(1.1) rotate(10deg)!important;box-shadow:0 8px 30px rgba(59,130,246,0.6)!important}',
        '.sfd-trigger-library{bottom:30px!important;right:112px!important;background:linear-gradient(135deg,#8b5cf6 0%,#6d28d9 100%)!important;box-shadow:0 4px 20px rgba(139,92,246,0.4)!important}',
        '.sfd-trigger-library:hover{transform:scale(1.1) rotate(-10deg)!important;box-shadow:0 8px 30px rgba(139,92,246,0.6)!important}',
        '.sfd-trigger-family{bottom:30px!important;right:68px!important;background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%)!important;box-shadow:0 4px 20px rgba(245,158,11,0.4)!important}',
        '.sfd-trigger-family:hover{transform:scale(1.1) rotate(10deg)!important;box-shadow:0 8px 30px rgba(245,158,11,0.6)!important}',
        '.sfd-trigger-gamelib{bottom:30px!important;right:24px!important;background:linear-gradient(135deg,#06cfbe 0%,#0d9488 100%)!important;box-shadow:0 4px 20px rgba(6,207,190,0.4)!important}',
        '.sfd-trigger-gamelib:hover{transform:scale(1.1) rotate(-10deg)!important;box-shadow:0 8px 30px rgba(6,207,190,0.6)!important}',
        '.sfd-header,.sfd-family-header,.sfd-pl-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--sfd-border);flex-shrink:0;user-select:none;padding:10px 16px}',
        '.sfd-header{background:linear-gradient(135deg,rgba(59,130,246,0.15),rgba(15,23,42,0.8));border-bottom-color:rgba(59,130,246,0.2)}',
        '.sfd-header h3,.sfd-family-header h3,.sfd-pl-header h3{margin:0;color:#fff;font-weight:700;display:flex;align-items:center;gap:8px}',
        '.sfd-header h3,.sfd-family-header h3{font-size:14px}',
        '.sfd-tab-bar{display:flex;gap:2px;margin-left:16px;flex-shrink:0}',
        '.sfd-tab-btn{padding:5px 14px;border-radius:8px;font-size:13px;font-weight:600;color:#94a3b8;cursor:pointer;transition:var(--sfd-transition);border:1px solid transparent;background:transparent;white-space:nowrap}',
        '.sfd-tab-btn:hover{color:#e2e8f0;background:rgba(255,255,255,0.06)}',
        '.sfd-tab-btn.sfd-active{color:#fff;background:rgba(59,130,246,0.2);border-color:rgba(59,130,246,0.3)}',
        '.sfd-tab-boxed{background:rgba(15,23,42,0.6);padding:3px;border-radius:8px;border:1px solid var(--sfd-border)}',
        '.sfd-tab-boxed .sfd-tab-btn{flex:0 0 auto;padding:6px 12px;border-radius:6px}',
        '.sfd-header-actions{display:flex;align-items:center;gap:2px;margin-left:auto}',
        '.sfd-header-btn{background:rgba(255,255,255,0.06)!important;border:none!important;color:#94a3b8;cursor:pointer;width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;transition:var(--sfd-transition)}',
        '.sfd-header-btn:hover{background:rgba(255,255,255,0.12)!important;color:#e2e8f0}',
        '.sfd-header-btn.sfd-active{background:rgba(59,130,246,0.2)!important;color:var(--sfd-accent-blue)}',
        '.sfd-header-btn.sfd-header-btn-close:hover{background:rgba(244,63,94,0.2)!important;color:var(--sfd-accent-rose)}',
        '.sfd-header-btn svg,.sfd-header-action-btn svg,.sfd-btn svg,.sfd-family-tab svg,.sfd-pl-tab svg,.sfd-family-refresh svg,.sfd-family-play-refresh svg{width:14px;height:14px}',
        '.sfd-header-quick-actions{display:flex;align-items:center;gap:4px;margin-right:6px}',
        '.sfd-header-action-btn{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#94a3b8;cursor:pointer;transition:var(--sfd-transition)}',
        '.sfd-header-action-btn:hover{background:rgba(255,255,255,0.08);transform:translateY(-1px)}',
        '.sfd-header-action-btn:disabled{opacity:0.4;cursor:not-allowed;transform:none!important}',
        '.sfd-header-action-btn.sfd-action-fetch{color:#34d399;border-color:rgba(16,185,129,0.25)}',
        '.sfd-header-action-btn.sfd-action-fetch:hover{background:rgba(16,185,129,0.12);border-color:rgba(16,185,129,0.45)}',
        '.sfd-header-action-btn.sfd-action-vac{color:#fbbf24;border-color:rgba(245,158,11,0.25)}',
        '.sfd-header-action-btn.sfd-action-vac:hover{background:rgba(245,158,11,0.12);border-color:rgba(245,158,11,0.45)}',
        '.sfd-header-action-btn.sfd-action-level{color:#60a5fa;border-color:rgba(59,130,246,0.25)}',
        '.sfd-header-action-btn.sfd-action-level:hover{background:rgba(59,130,246,0.12);border-color:rgba(59,130,246,0.45)}',
        '.sfd-header-action-btn.sfd-action-mutual{color:#a78bfa;border-color:rgba(139,92,246,0.25)}',
        '.sfd-header-action-btn.sfd-action-mutual:hover{background:rgba(139,92,246,0.12);border-color:rgba(139,92,246,0.45)}',
        '.sfd-content{flex:1;overflow-y:auto;padding:10px;box-sizing:border-box;display:flex;flex-direction:column}',
        // 统一滚动条宽度和轨道（所有可滚动区域 + 弹窗内联容器）
        '.sfd-content::-webkit-scrollbar,.sfd-family-content::-webkit-scrollbar,.sfd-friends-scroll-container::-webkit-scrollbar,.sfd-family-game-list::-webkit-scrollbar,.sfd-pl-content::-webkit-scrollbar,.sfd-pl-scroll::-webkit-scrollbar,.sfd-pl-popup *::-webkit-scrollbar,.sfd-family-popup *::-webkit-scrollbar,.sfd-gamelib-popup *::-webkit-scrollbar{width:6px}',
        '.sfd-content::-webkit-scrollbar-track,.sfd-family-content::-webkit-scrollbar-track,.sfd-friends-scroll-container::-webkit-scrollbar-track,.sfd-family-game-list::-webkit-scrollbar-track,.sfd-pl-content::-webkit-scrollbar-track,.sfd-pl-scroll::-webkit-scrollbar-track,.sfd-pl-popup *::-webkit-scrollbar-track,.sfd-family-popup *::-webkit-scrollbar-track,.sfd-gamelib-popup *::-webkit-scrollbar-track{background:transparent}',
        // 主内容区滚动条滑块（蓝灰色）
        '.sfd-content::-webkit-scrollbar-thumb,.sfd-family-content::-webkit-scrollbar-thumb{background:var(--sfd-border);border-radius:3px;transition:background 0.2s}',
        // 其他滚动区域滑块（白色）+ 弹窗内所有容器
        '.sfd-friends-scroll-container::-webkit-scrollbar-thumb,.sfd-family-game-list::-webkit-scrollbar-thumb,.sfd-pl-content::-webkit-scrollbar-thumb,.sfd-pl-scroll::-webkit-scrollbar-thumb.sfd-pl-popup *::-webkit-scrollbar-thumb,.sfd-family-popup *::-webkit-scrollbar-thumb,.sfd-gamelib-popup *::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:3px;transition:background 0.2s}',
        '.sfd-friends-scroll-container::-webkit-scrollbar-thumb:hover,.sfd-pl-content::-webkit-scrollbar-thumb:hover,.sfd-pl-scroll::-webkit-scrollbar-thumb:hover,.sfd-pl-popup *::-webkit-scrollbar-thumb:hover,.sfd-family-popup *::-webkit-scrollbar-thumb:hover,.sfd-gamelib-popup *::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,0.25)}',
        '.sfd-friends-scroll-container:hover::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15)}',
        '.sfd-tip{background:rgba(59,130,246,0.08)!important;padding:14px;border-radius:var(--sfd-radius-md);font-size:12px;color:var(--sfd-text-secondary);margin-bottom:16px;line-height:1.6;border:1px solid rgba(59,130,246,0.15)!important}',
        '.sfd-tip a{color:#60a5fa;text-decoration:none;font-weight:600}',
        '.sfd-tip a:hover{text-decoration:underline;color:#93c5fd}',
        '.sfd-form-group{margin-bottom:16px}',
        '.sfd-form-group label{display:block;font-size:12px;color:var(--sfd-text-secondary);margin-bottom:6px;font-weight:600}',
        '.sfd-input{width:100%;padding:10px 14px;background:rgba(15,23,42,0.6)!important;border:1px solid var(--sfd-border)!important;border-radius:8px;color:#fff;font-size:13px;box-sizing:border-box;transition:var(--sfd-transition)}',
        '.sfd-input:focus{outline:none;border-color:var(--sfd-border-focus)!important;box-shadow:0 0 0 2px rgba(59,130,246,0.25)!important}',
        '.sfd-btn-row{display:flex;align-items:center;gap:10px;margin-top:10px}',
        '.sfd-btn{padding:9px 18px;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;transition:var(--sfd-transition);display:inline-flex;align-items:center;justify-content:center;gap:6px}',
        '.sfd-btn-primary{background:var(--sfd-accent-blue);color:#fff}',
        '.sfd-btn-primary:hover{filter:brightness(1.15);transform:translateY(-1px)}',
        '.sfd-btn:disabled{opacity:0.5;cursor:not-allowed;transform:none!important}',
        '.sfd-btn-sm{padding:4px 8px;font-size:11px;border-radius:5px;flex-shrink:0;height:26px;line-height:1}',
'.sfd-btn-ghost{background:transparent;border:1px solid rgba(148,163,184,0.2);color:#94a3b8}',
'.sfd-btn-ghost:hover{background:rgba(148,163,184,0.1);color:#e2e8f0;border-color:rgba(148,163,184,0.35)}',
        '.sfd-panel-level-badge{font-size:11px;font-weight:700;color:#66c0f4;background:rgba(102,192,244,0.12);border:1px solid rgba(102,192,244,0.28);padding:1px 6px;border-radius:4px;white-space:nowrap;flex-shrink:0}',
        '.sfd-friends-scroll-container{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:14px;min-height:120px;padding-right:4px;box-sizing:border-box}',
        '.sfd-friend-item{position:relative;display:flex;align-items:center;gap:10px;padding:9px 10px;background:var(--sfd-bg-card);border:1px solid rgba(255,255,255,0.07);border-radius:10px;transition:all 0.15s ease;text-decoration:none!important;color:inherit!important;min-width:0}',
        '.sfd-friend-item:hover{transform:translateY(-2px);background:rgba(255,255,255,0.05)}',
        '.sfd-friend-item-in-game{border-color:rgba(139,92,246,0.4)}',
        '.sfd-friend-item-online{border-color:rgba(16,185,129,0.35)}',
        '.sfd-friend-item-offline{border-color:rgba(100,116,139,0.25)}',
        // 好友卡片网格：固定一行 3 个
        '.sfd-friend-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
        '.sfd-avatar-wrap{position:relative;width:36px;height:36px;flex-shrink:0}',
        // 头像状态环（替代旧右下角状态点）
        '.sfd-avatar-wrap::after{content:"";position:absolute;inset:-3px;border-radius:50%;border:2px solid transparent;pointer-events:none}',
        '.sfd-avatar-wrap.in-game::after{border-color:#a78bfa}',
        '.sfd-avatar-wrap.online::after{border-color:#34d399}',
        '.sfd-avatar-wrap.offline::after{border-color:#475569}',
        '.sfd-friend-avatar{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.06)}',
        '.sfd-friend-avatar:hover{border-color:rgba(102,192,244,0.3)}',
        '.sfd-friend-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}',
        '.sfd-friend-name-row{display:flex;align-items:center;gap:4px;min-width:0}',
        '.sfd-friend-name{font-size:13px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
        '.sfd-friend-meta-row{display:flex;align-items:center;gap:5px;min-width:0}',
        // 正在玩的游戏名紫色胶囊
        '.sfd-fgame-pill{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#d6c7ff;background:rgba(139,92,246,0.16);border:1px solid rgba(139,92,246,0.4);border-radius:999px;padding:1px 8px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-friend-status{font-size:11px;font-weight:600;color:#94a3b8;display:flex;align-items:center;gap:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
        '.sfd-friend-status.online{color:#34d399}',
        '.sfd-friend-status.in-game{color:#c084fc}',
        '.sfd-friend-status.offline{color:#64748b}',
        '.sfd-fdays-badge{margin-left:auto;font-size:10px;font-weight:700;border-radius:999px;padding:1px 7px;flex-shrink:0;white-space:nowrap;color:#94a3b8}',
        // 好友天数徽章 6 级阶梯色：d0 <30天红 / d1 未满年灰蓝 / d2 满1年绿 / d3 满2年Steam蓝 / d4 满3年紫 / d5 满4年+金
        '.sfd-fdays-badge.d0{color:#ff6b6b;background:rgba(255,107,107,0.12);border:1px solid rgba(255,107,107,0.35)}',
        '.sfd-fdays-badge.d1{color:#94a3b8;background:rgba(148,163,184,0.1);border:1px solid rgba(148,163,184,0.25)}',
        '.sfd-fdays-badge.d2{color:#34d399;background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.3)}',
        '.sfd-fdays-badge.d3{color:#66c0f4;background:rgba(102,192,244,0.12);border:1px solid rgba(102,192,244,0.3)}',
        '.sfd-fdays-badge.d4{color:#a78bfa;background:rgba(167,139,250,0.12);border:1px solid rgba(167,139,250,0.3)}',
        '.sfd-fdays-badge.d5{color:#fbbf24;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.35)}',
        '.sfd-vac-shield-panel{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center}',
        '.sfd-vac-shield-panel svg{width:16px;height:16px}',
        // 对比库存按钮：常驻显示于卡片右上角
        '.sfd-friend-item .sfd-compare-btn{position:absolute;top:6px;right:8px;width:24px;height:24px;transition:all 0.2s}',
        '.sfd-compare-btn{border-radius:8px;border:1px solid rgba(102,192,244,0.2);background:rgba(102,192,244,0.05);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s;flex-shrink:0;width:28px;height:28px}',
        '.sfd-compare-btn:hover{background:rgba(102,192,244,0.15);border-color:rgba(102,192,244,0.4)}',
        '.sfd-compare-btn svg{width:14px;height:14px;color:#66c0f4}',
        // 头部好友状态统计条（游戏中/在线/离线三色分段 + 数字胶囊）
        '.sfd-fstat-row{display:flex;align-items:center;gap:8px;flex:1;min-width:120px;max-width:560px}',
        '.sfd-fstat-track{flex:1;height:6px;border-radius:3px;overflow:hidden;display:flex;background:rgba(255,255,255,0.06)}',
        '.sfd-fstat-track i{height:100%;transition:width 0.4s;display:block}',
        '.sfd-fst-game{background:linear-gradient(90deg,#7c3aed,#a78bfa)}',
        '.sfd-fst-on{background:linear-gradient(90deg,#059669,#34d399)}',
        '.sfd-fst-off{background:#64748b}',
        '.sfd-fst-free{background:rgba(255,255,255,0.1)}',
        '.sfd-fstat-pill{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#66c0f4;white-space:nowrap;flex-shrink:0}',
        '.sfd-badge{font-size:10px;padding:2px 6px;border-radius:4px;font-weight:600;display:inline-flex;align-items:center;gap:3px}',
        '.sfd-badge-status{background:rgba(255,255,255,0.08);color:var(--sfd-text-secondary)}',
        '.sfd-badge-status.online,.sfd-etag-status.online{background:rgba(16,185,129,0.15);color:#34d399}',
        '.sfd-badge-status.in-game{background:rgba(139,92,246,0.15);color:#c084fc;font-weight:600}',
        '.sfd-vac-status{font-size:11px;color:var(--sfd-text-secondary);margin-left:auto;white-space:nowrap}',
        '.sfd-bottom-progress-wrap{height:4px;background:rgba(255,255,255,0.05);border-radius:2px;margin-top:4px;overflow:hidden;position:relative;box-shadow:inset 0 1px 2px rgba(0,0,0,0.3)}',
        '.sfd-bottom-progress{height:100%;width:0;background:linear-gradient(90deg,#06b6d4,#3b82f6 55%,#8b5cf6);border-radius:2px;transition:width .3s ease-out;position:relative;overflow:hidden;box-shadow:0 0 8px rgba(59,130,246,0.6)}',
        '.sfd-bottom-progress::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent);animation:sfd-shimmer 1.4s linear infinite}',
        '@keyframes sfd-zoom-in{from{transform:scale(0.92);opacity:0}to{transform:scale(1);opacity:1}}',
        `.sfd-panel,.sfd-family-popup,.sfd-gamelib-popup{position:fixed!important;top:0!important;bottom:0!important;left:0!important;right:0!important;margin:auto!important;width:${POPUP_W}px!important;max-width:96vw!important;height:${POPUP_H}px!important;max-height:96vh!important;background:var(--sfd-bg-card)!important;border:1px solid var(--sfd-border)!important;border-radius:var(--sfd-radius-lg)!important;box-shadow:var(--sfd-shadow)!important;z-index:502!important;display:none;flex-direction:column;overflow:hidden;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sfd-text-primary);animation:sfd-zoom-in 0.25s cubic-bezier(0.34,1.56,0.64,1)}`,
        '.sfd-pl-popup{position:fixed!important;top:0!important;bottom:0!important;left:0!important;right:0!important;margin:auto!important;width:1100px!important;max-width:96vw!important;height:770px!important;max-height:96vh!important;background:var(--sfd-bg-card)!important;border:1px solid var(--sfd-border)!important;border-radius:var(--sfd-radius-lg)!important;box-shadow:var(--sfd-shadow)!important;z-index:502!important;display:none;flex-direction:column;overflow:hidden;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sfd-text-primary);animation:sfd-zoom-in 0.25s cubic-bezier(0.34,1.56,0.64,1)}',
        '.sfd-panel.sfd-show,.sfd-family-popup.sfd-show,.sfd-gamelib-popup.sfd-show,.sfd-pl-popup.sfd-show{display:flex!important}',
        '.sfd-series-body{flex:1;overflow:auto;padding:0 16px 16px;box-sizing:border-box}',
        '.sfd-series-head{display:flex;align-items:center;min-width:0;flex-wrap:wrap;row-gap:6px}',
        '.sfd-series-head .sfd-tab-bar{flex-wrap:wrap}',
        '.sfd-series-body::-webkit-scrollbar{width:6px}',
        '.sfd-series-body::-webkit-scrollbar-track{background:transparent}',
        '.sfd-series-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:3px}',
        '.sfd-series-body::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,0.25)}',
        '.sfd-series-view-scroll{flex:1;min-height:0;overflow:auto;padding:0 4px 16px;box-sizing:border-box}',
        '.sfd-series-view-scroll::-webkit-scrollbar{width:8px}',
        '.sfd-series-view-scroll::-webkit-scrollbar-track{background:transparent}',
        '.sfd-series-view-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:4px}',
        '.sfd-series-view-scroll::-webkit-scrollbar-thumb:hover{background:rgba(102,192,244,0.4)}',
        // ===== 统一指标卡片样式（compact / label / row 三种布局变体）=====
        '.sfd-metric-card{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:8px;transition:all 0.2s ease;overflow:hidden}',
        '.sfd-metric-card:hover{background:rgba(15,23,42,0.6)}',
        '.sfd-metric-card.active{border-color:#66c0f4;background:rgba(102,192,244,0.1);box-shadow:0 0 8px rgba(102,192,244,0.2)}',
        // 布局变体：紧凑型（原 kpi-card / pl-stat-card）
        '.sfd-metric-card.sfd-metric-compact{padding:6px 8px;text-align:center;display:flex;flex-direction:column;justify-content:center;min-height:48px}',
        '.sfd-metric-card.sfd-metric-compact .sfd-metric-val{font-size:18px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-metric-card.sfd-metric-compact .sfd-metric-lbl{font-size:10px;color:var(--sfd-text-secondary);margin-top:4px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-delisted-cards .sfd-metric-card{flex:1;min-width:0}',
        // 布局变体：横向图标型（原 compare-card / dash-kpi）
        '.sfd-metric-card.sfd-metric-row{padding:8px 10px;display:flex;align-items:center;gap:10px;min-width:0}',
        '.sfd-metric-card.sfd-metric-row .sfd-metric-icon{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
        '.sfd-metric-card.sfd-metric-row .sfd-metric-icon svg{width:17px;height:17px}',
        '.sfd-metric-card.sfd-metric-row .sfd-metric-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
        '.sfd-metric-card.sfd-metric-row .sfd-metric-val{font-size:20px;font-weight:700;color:#fff;line-height:1.2;font-variant-numeric:tabular-nums}',
        '.sfd-metric-card.sfd-metric-row .sfd-metric-lbl{font-size:10px;color:#94a3b8;font-weight:600;white-space:nowrap}',
        // 布局变体：带 label 上标（原 family-stat-card）
        '.sfd-metric-card.sfd-metric-label{padding:8px 10px;text-align:center}',
        '.sfd-metric-card.sfd-metric-label .sfd-metric-val{font-size:20px;font-weight:700;line-height:1.2}',
        '.sfd-metric-card.sfd-metric-label .sfd-metric-lbl{font-size:10px;color:#94a3b8;margin-top:2px;font-weight:600}',
        '.sfd-family-stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:1;min-width:0}',
        '.sfd-series-twrap{width:max-content;min-width:100%;box-sizing:border-box;border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);background:rgba(15,23,42,0.35);margin-top:10px}',
        '.sfd-series-table{width:100%;border-collapse:collapse;font-size:12px;white-space:nowrap}',
        '.sfd-series-table th{background:rgba(23,32,48,0.95);padding:7px 10px;text-align:center;color:#8f98a0;font-weight:600;border-bottom:1px solid var(--sfd-border);position:sticky;top:0;z-index:1}',
        '.sfd-series-table td{padding:5px 10px;text-align:center;color:#c6d4df;border-bottom:1px solid rgba(255,255,255,0.05);font-variant-numeric:tabular-nums}',
        '.sfd-series-table tbody tr{cursor:pointer}',
        '.sfd-series-table tbody tr:hover td{background:rgba(102,192,244,0.08)}',
        '.sfd-series-table tbody tr:last-child td{border-bottom:none}',
        '.sfd-series-table .sfd-st-name{text-align:left;min-width:140px;max-width:240px}',
        '.sfd-series-table .sfd-st-name-inner{display:flex;align-items:center;gap:6px;min-width:0}',
        '.sfd-series-table .sfd-st-nametext{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
        '.sfd-series-table .sfd-st-disc{color:#a4d007!important}',
        '.sfd-series-table td.sfd-st-hl{color:#beee11!important;font-weight:600}',
        '.sfd-series-table .sfd-st-dim{color:#8f98a0}',
        '.sfd-series-table .sfd-st-neg{color:#6b7a8f}',
        '.sfd-series-chart{border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);background:rgba(15,23,42,0.35);margin-top:10px;padding:10px 12px}',
        '.sfd-sc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
        '.sfd-sc-head-l{display:flex;align-items:center;gap:10px;min-width:0}',
        '.sfd-sc-title{font-size:13px;font-weight:600;color:#dfe3e6}',
        '.sfd-sc-stats{font-size:11px;color:#8f98a0;padding:2px 8px;background:rgba(102,192,244,0.06);border-radius:4px;white-space:nowrap}',
        '.sfd-sc-legend{display:flex;align-items:center;gap:12px;flex-shrink:0;margin-left:auto;flex-wrap:wrap}',
        '.sfd-sc-hint{font-size:11px;color:#6b7a8f;white-space:nowrap;cursor:help}',
        '.sfd-sc-lg{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#8f98a0}',
        '.sfd-sc-lgdot{width:3px;height:12px;border-radius:1px;display:inline-block;opacity:0.85}',
        '.sfd-sc-lgdot.sfd-sc-lglow{width:4px;background:#beee11!important;box-shadow:0 0 6px rgba(190,238,17,0.7);opacity:1}',
        '.sfd-sc-row{display:flex;align-items:center;gap:8px;margin:4px 0}',
        '.sfd-sc-name{width:170px;flex:none;font-size:12px;color:#c6d4df;display:flex;align-items:center;gap:6px;cursor:default}',
        '.sfd-sc-nametext{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
        '.sfd-sc-track{flex:1;position:relative;height:12px;background:rgba(255,255,255,0.04);border-radius:3px}',
        '.sfd-sc-life{position:absolute;right:0;top:0;height:100%;border-radius:3px;background:linear-gradient(270deg,rgba(102,192,244,0.28),rgba(102,192,244,0.06))}',
        '.sfd-sc-tick{position:absolute;top:-3px;width:3px;height:18px;border-radius:1px;cursor:pointer;transform:translateX(-50%)}',
        '.sfd-sc-lowtick{width:4px;box-shadow:0 0 6px rgba(190,238,17,0.7)}',
        '.sfd-sc-dimrow .sfd-sc-name{color:#6b7a8f}',
        '.sfd-sc-name.sfd-sc-owned{color:#beee11!important;font-weight:600}',
        '.sfd-sc-dimtrack{background:repeating-linear-gradient(45deg,rgba(255,255,255,0.035) 0 6px,transparent 6px 12px)!important}',
        '.sfd-sc-lowv{flex:none;width:52px;font-size:12px;color:#6b7a8f;text-align:right;font-variant-numeric:tabular-nums}',
        '.sfd-sc-lowv.sfd-sc-has{color:#beee11;font-weight:600}',
        '.sfd-series-bars{padding:2px 0;margin-top:10px}',
        '.sfd-sb-head{display:flex;align-items:baseline;gap:10px;margin-bottom:12px;flex-wrap:wrap}',
        '.sfd-sb-title{font-size:13px;font-weight:600;color:#c6d4df}',
        '.sfd-sb-sub{font-size:11px;color:#8f98a0}',
        '.sfd-sb-row{display:flex;align-items:center;gap:10px;margin:7px 0}',
        '.sfd-sb-label{flex:none;width:46px;font-size:12px;color:#94a3b8;text-align:right;font-variant-numeric:tabular-nums}',
        '.sfd-sb-track{flex:1;height:14px;background:#0f172a;border-radius:7px;overflow:hidden}',
        '.sfd-sb-fill{display:block;height:100%;border-radius:7px;opacity:0.78;transition:width .3s ease}',
        '.sfd-sb-val{flex:none;width:56px;font-size:12px;color:#cbd5e1;text-align:right;font-variant-numeric:tabular-nums}',
        // ===== 预测打折标签（依据新史低节奏推算下次新史低时间）=====
        '.sfd-series-predict{padding:2px 0;margin-top:10px}',
        '.sfd-pd-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:12px}',
        '.sfd-pd-title{font-size:13px;font-weight:600;color:#c6d4df}',
        '.sfd-pd-sub{font-size:11px;color:#8f98a0}',
        '.sfd-pd-list{display:flex;flex-direction:column;gap:8px}',
        '.sfd-pd-row{display:flex;align-items:center;gap:12px;padding:8px 10px;border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);background:rgba(15,23,42,0.35)}',
        '.sfd-pd-row.sfd-pd-dim{opacity:0.55}',
        '.sfd-pd-thumb{width:150px;flex:none;border-radius:6px;overflow:hidden;border:1px solid var(--sfd-border);background:#0f172a;cursor:pointer;transition:border-color 0.2s,box-shadow 0.2s}',
        '.sfd-pd-thumb:hover{border-color:#66c0f4;box-shadow:0 0 0 1px rgba(102,192,244,0.35)}',
        '.sfd-pd-thumb img{width:100%;height:auto;display:block;aspect-ratio:460/215;object-fit:cover}',
        '.sfd-pd-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}',
        '.sfd-pd-name{font-size:13px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-pd-name.sfd-pd-owned{color:#beee11}',
        '.sfd-pd-name-row{display:flex;align-items:center;gap:8px;min-width:0}',
        '.sfd-pd-name-row .sfd-pd-name{flex:0 1 auto;min-width:0}',
        '.sfd-pd-low{flex:none;display:inline-flex;align-items:center;font-size:14px;font-weight:800;padding:2px 9px;border-radius:6px;border:1px solid;letter-spacing:0.2px;white-space:nowrap;font-variant-numeric:tabular-nums;line-height:1.5}',
        '.sfd-pd-meta{font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-pd-pred{flex:none;display:flex;flex-direction:column;gap:4px;align-items:flex-end;text-align:right}',
        '.sfd-pd-date{font-size:13px;font-weight:700;color:#66c0f4;font-variant-numeric:tabular-nums}',
        '.sfd-pd-date.sfd-pd-due{color:#f59e0b}',
        '.sfd-pd-days{font-size:11px;color:#94a3b8;font-variant-numeric:tabular-nums}',
        '.sfd-pd-conf{font-size:10px;font-weight:600;padding:1px 6px;border-radius:4px;border:1px solid var(--sfd-border);color:#94a3b8;white-space:nowrap}',
        '.sfd-pd-conf.sfd-pd-own{color:#4caf50;border-color:rgba(76,175,80,0.3);background:rgba(76,175,80,0.1)}',
        '.sfd-pd-conf.sfd-pd-series{color:#66c0f4;border-color:rgba(102,192,244,0.3);background:rgba(102,192,244,0.1)}',
        // ===== 单个游戏打折曲线弹窗（点击折扣表格行打开）=====
        '.sfd-gc-body{flex:1;overflow:auto;padding:14px 16px 16px;box-sizing:border-box;display:flex;flex-direction:column}',
        '.sfd-gc-body::-webkit-scrollbar{width:6px}',
        '.sfd-gc-body::-webkit-scrollbar-track{background:transparent}',
        '.sfd-gc-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:3px}',
        '.sfd-gc-body::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,0.25)}',
        '.sfd-gc-top{display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;flex:none}',
        '.sfd-gc-poster{width:340px;flex:none;border-radius:8px;overflow:hidden;border:1px solid var(--sfd-border);background:#0f172a}',
        '.sfd-gc-poster img{width:100%;height:auto;display:block;aspect-ratio:460/215;object-fit:cover}',
        '.sfd-gc-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}',
        '.sfd-gc-name-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
        '.sfd-gc-name{font-size:16px;font-weight:700;color:#fff;line-height:1.3}',
        // 游戏名右侧：家庭入库标记（绿色底+描边）+ 入库人头像；未入库显示灰色标记
        '.sfd-gc-own{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}',
        '.sfd-gc-own-tag{display:inline-flex;align-items:center;font-size:10px;font-weight:700;padding:2px 7px;border-radius:4px;line-height:1.4;white-space:nowrap;flex:none}',
        '.sfd-gc-own-tag.family{color:#4caf50;background:rgba(76,175,80,0.14);border:1px solid rgba(76,175,80,0.45)}',
        '.sfd-gc-own-tag.self{color:#66bb6a;background:rgba(102,187,106,0.16);border:1px solid rgba(102,187,106,0.45)}',
        '.sfd-gc-own-tag.none{color:#8a9ba8;background:rgba(148,163,184,0.10);border:1px solid rgba(148,163,184,0.30)}',
        '.sfd-gc-own .sfd-stress-owners{margin-top:0;gap:4px}',
        '.sfd-gc-own .sfd-stress-owners img{width:24px;height:24px}',
        '.sfd-gc-sub{font-size:12px;color:#94a3b8;line-height:1.5}',
        '.sfd-gc-hl{color:#beee11;font-weight:700}',
        '.sfd-gc-chips{display:flex;flex-wrap:wrap;gap:6px}',
        '.sfd-gc-chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,0.05);border:1px solid var(--sfd-border);color:#c6d4df;white-space:nowrap;cursor:default}',
        '.sfd-gc-chip i{width:8px;height:8px;border-radius:2px;display:inline-block;flex:none}',
        '.sfd-gc-empty-inline{font-size:12px;color:#6b7a8f}',
        '.sfd-gc-chart{border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);background:rgba(15,23,42,0.35);padding:10px 12px;box-sizing:border-box;flex:1;min-height:260px;display:flex;flex-direction:column}',
        '.sfd-gc-chart-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px;flex:none}',
        '.sfd-gc-chart-title{font-size:13px;font-weight:600;color:#dfe3e6}',
        '.sfd-gc-chart-sub{font-size:11px;color:#8f98a0}',
        '.sfd-gc-chart-svg{flex:1;min-height:0}',
        '.sfd-gc-chart-svg svg{width:100%;height:100%;display:block;overflow:visible}',
        '.sfd-gc-empty{padding:28px 0;text-align:center;font-size:12px;color:#6b7a8f}',
        '.sfd-pagination{display:flex;align-items:center;gap:6px;margin-left:auto;flex-shrink:0}',
        '.sfd-pagination .sfd-btn{padding:2px 8px;font-size:12px;height:25px;border-radius:6px;line-height:1}',
        '.sfd-toast{position:fixed;bottom:50px;left:50%;transform:translateX(-50%) translateY(20px);background:rgba(15,23,42,0.95);color:#fff;border:1px solid var(--sfd-accent-blue);padding:10px 24px;border-radius:20px;font-size:13px;font-weight:500;box-shadow:0 4px 16px rgba(0,0,0,0.3);z-index:505;opacity:0;pointer-events:none;transition:opacity 0.3s,transform 0.3s}',
        '.sfd-toast.sfd-toast-show{opacity:1;transform:translateX(-50%) translateY(0)}',
        '.sfd-toast.sfd-toast-success{border-color:#10b981}',
        '.sfd-toast.sfd-toast-error{border-color:#ef4444}',
        '.sfd-toast.sfd-toast-warning{border-color:#f59e0b}',
        '.sfd-toast.sfd-toast-info{border-color:#54a0ff}',
        '.sfd-enhanced-block{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}',
        '.sfd-etag{display:inline-flex;align-items:center;gap:4px;font-size:11px!important;padding:2px 8px;border-radius:6px;font-weight:600;line-height:1.3}',
        '.sfd-etag-status{background:rgba(255,255,255,0.08);color:#c7d5e0}',
        '.sfd-etag-status.in-game{background:rgba(139,92,246,0.15);color:#c084fc}',
        '.sfd-vac-shield-page{position:absolute;top:50%;right:8px;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;gap:3px;z-index:2;pointer-events:none;opacity:0.9;filter:drop-shadow(0 1px 4px rgba(0,0,0,0.5))}',
        '.sfd-vac-shield-page svg{width:22px;height:22px}',
        '.sfd-vac-shield-page.clean{color:#4caf50}',
        '.sfd-vac-shield-page.banned{color:#ef5350}',
        '.sfd-vac-shield-page.banned-dev{color:#ff9800}',
        '.sfd-vac-shield-page.banned-both{color:#ef5350}',
'.sfd-shield-item{display:inline-flex;align-items:center;gap:1px}',
'.sfd-dev-ban-count{font-size:9px;font-weight:700;color:#ff9800;margin-left:-2px;vertical-align:super;text-shadow:0 1px 2px rgba(0,0,0,0.6)}',
        '.sfd-vac-days{font-size:11px;font-weight:600;color:#ef5350;margin-right:3px;text-shadow:0 1px 2px rgba(0,0,0,0.6)}',
        '.friend_block_content{margin-top:4px!important;position:relative!important;min-height:36px!important}',
        '.friend_block_v2.sfd-card-clean{background:linear-gradient(135deg,rgba(76,175,80,0.08) 0%,rgba(76,175,80,0.02) 100%)!important;border-radius:6px!important}',
        '.friend_block_v2.sfd-card-banned{background:linear-gradient(135deg,rgba(239,83,80,0.1) 0%,rgba(239,83,80,0.02) 100%)!important;border-radius:6px!important}',
'.friend_block_v2.sfd-card-devban{background:linear-gradient(135deg,rgba(255,152,0,0.1) 0%,rgba(255,152,0,0.02) 100%)!important;border-radius:6px!important}',
        '.player_avatar{position:relative!important;overflow:visible!important}',
        '.sfd-name-tag-days{font-size:12px;font-weight:700;color:#94a3b8}',
        '.sfd-name-tag-days.d0{color:#ff6b6b;text-shadow:0 0 6px rgba(255,107,107,.35)}',
        '.sfd-name-tag-days.d1{color:#94a3b8}',
        '.sfd-name-tag-days.d2{color:#34d399;text-shadow:0 0 6px rgba(52,211,153,.3)}',
        '.sfd-name-tag-days.d3{color:#66c0f4;text-shadow:0 0 4px rgba(102,192,244,.25)}',
        '.sfd-name-tag-days.d4{color:#a78bfa;text-shadow:0 0 6px rgba(167,139,250,.3)}',
        '.sfd-name-tag-days.d5{color:#fbbf24;text-shadow:0 0 6px rgba(251,191,36,.35)}',
        '.sfd-name-tag-country{display:inline-flex;align-items:center;vertical-align:middle}',
        '.sfd-name-tag-level{position:absolute;bottom:4px;left:-2px;font-size:11px;font-weight:600;background:rgba(0,0,0,0.45);color:#fbbf24;padding:1px 4px;border-radius:4px;white-space:nowrap;z-index:3;pointer-events:none;line-height:1.2;margin-right:2px}',
        '.sfd-family-popup{height:740px!important;max-height:96vh!important}',
        '.sfd-gamelib-popup{height:740px!important;max-height:96vh!important}',
        '.sfd-gamelib-header{background:linear-gradient(135deg,rgba(6,207,190,0.15),rgba(15,23,42,0.8))!important;border-bottom-color:rgba(6,207,190,0.2)!important}',
        '.sfd-family-header{background:linear-gradient(135deg,rgba(245,158,11,0.15),rgba(15,23,42,0.8));border-bottom-color:rgba(245,158,11,0.2)}',
        '.sfd-family-header h3 svg,.sfd-pl-header h3 svg{flex-shrink:0}',
        '.sfd-family-header h3 svg{width:18px;height:18px;color:#06cfbe}',
        '.sfd-family-header-actions{display:flex;align-items:center;gap:4px}',
        '.sfd-family-progress{height:4px;flex-shrink:0;background:transparent;overflow:hidden;position:relative}',
        '.sfd-family-progress.active{background:rgba(245,158,11,0.08)}',
        '.sfd-family-progress-bar{height:100%;width:0;background:linear-gradient(90deg,#f59e0b,#fbbf24);border-radius:0 2px 2px 0;transition:width .3s ease;position:relative;overflow:hidden;box-shadow:0 0 8px rgba(245,158,11,0.55)}',
        '.sfd-family-progress-bar:not(.done):not(.err)::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent);animation:sfd-shimmer 1.4s linear infinite}',
        '.sfd-family-progress-bar.done{background:linear-gradient(90deg,#22c55e,#4ade24);box-shadow:0 0 6px rgba(34,197,94,0.5);transition:width .2s ease}',
        '.sfd-family-progress-bar.err{background:linear-gradient(90deg,#ef4444,#f87171);box-shadow:0 0 6px rgba(239,68,68,0.5)}',
        '.sfd-family-content,.sfd-pl-content{flex:1;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;min-height:0;padding:8px}',
        '.sfd-family-scroll,.sfd-pl-scroll{flex:1;overflow-y:auto;min-height:0}',
        '.sfd-family-stat-card{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:8px;padding:8px 10px;text-align:center}',
        '.sfd-family-tabs,.sfd-pl-tabs{display:flex;background:rgba(15,23,42,0.6);padding:3px;border-radius:8px;border:1px solid var(--sfd-border);margin-bottom:10px}',
        '.sfd-family-tab,.sfd-pl-tab{border:none;background:transparent;color:var(--sfd-text-secondary);padding:7px 14px;font-size:12px;font-weight:600;border-radius:6px;cursor:pointer;transition:var(--sfd-transition);display:flex;align-items:center;gap:5px;flex:1;justify-content:center}',
        '.sfd-family-tab:hover,.sfd-pl-tab:hover{color:#fff}',
        '.sfd-family-tab.active{background:rgba(6,207,190,0.2);color:#06cfbe}',
        '.sfd-family-tab-panel{display:none;flex:1;min-height:0;overflow-y:auto}',
'.sfd-family-tab-panel.active{display:flex;flex-direction:column}',
        '.sfd-family-tab-panel-noscroll{overflow:hidden}',
        '.sfd-family-chart-wrap{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);padding:8px;min-height:200px}',
        '.sfd-family-game-list{display:flex;flex-direction:column;gap:4px;min-height:0}',
        '.sfd-heat-pie-wrap{flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden}',
        '.sfd-heat-pie-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;padding:6px 0 10px;border-bottom:1px solid rgba(102,192,244,0.12);flex-shrink:0}',
        '.sfd-heat-pie-scroll{flex:1;overflow-y:auto;min-height:0;padding:4px 2px}',
        '.sfd-heat-pie-year-group{margin-bottom:14px}',
        '.sfd-heat-pie-year-title{font-size:13px;font-weight:700;color:#66c0f4;margin-bottom:6px;padding:2px 6px;border-left:3px solid #66c0f4;display:flex;align-items:center;gap:6px}',
        '.sfd-heat-pie-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:6px}',
        '.sfd-heat-pie-item{display:flex;flex-direction:column;align-items:center;gap:3px;background:rgba(15,23,42,0.35);border:1px solid rgba(255,255,255,0.04);border-radius:8px;padding:6px 2px 5px;transition:all 0.2s;cursor:default;min-width:0}',
        '.sfd-heat-pie-item:hover{background:rgba(255,255,255,0.04);border-color:rgba(102,192,244,0.25);transform:translateY(-1px)}',
        '.sfd-heat-pie-item.empty{background:rgba(15,23,42,0.15);border-color:rgba(255,255,255,0.02);opacity:0.5}',
        '.sfd-heat-pie-svg-wrap{width:100%;aspect-ratio:1;margin:0 auto;display:flex;align-items:center;justify-content:center}',
        '.sfd-heat-pie-label{font-size:11px;font-weight:700;color:#e2e8f0;line-height:1.2}',
        '.sfd-heat-pie-summary{display:flex;justify-content:space-around;font-size:11px;color:#94a3b8;padding:8px 0 0;border-top:1px solid rgba(102,192,244,0.12);flex-shrink:0}',
        '.sfd-heatmap-card{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);padding:12px;margin-top:12px}',
        '.sfd-heatmap-card-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:#66c0f4;margin-bottom:4px}',
        '.sfd-heatmap-card-sub{font-size:11px;color:#64748b;margin-bottom:10px}',
        '.sfd-heatmap-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}',
        '.sfd-heatmap-cell{overflowX:auto;min-width:0}',
        '.sfd-compare-list{display:flex;flex-direction:column;gap:5px}',
        '.sfd-cmp-timeline-divider{display:flex;align-items:center;gap:10px;margin:12px 0 8px}',
        '.sfd-cmp-timeline-line{flex:1;height:2px;background:linear-gradient(90deg,transparent,rgba(139,92,246,0.6),transparent);border-radius:1px}',
        '.sfd-cmp-timeline-date{font-size:12px;font-weight:600;color:#a78bfa;white-space:nowrap;letter-spacing:0.5px;text-shadow:0 0 8px rgba(139,92,246,0.3);cursor:pointer}',
        '.sfd-activity-loading,.sfd-family-loading,.sfd-pl-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px;gap:10px;color:var(--sfd-text-secondary)}',
        '.sfd-pl-game-rank.r1{background:rgba(245,158,11,0.2);color:#fbbf24}',
        '.sfd-pl-game-rank.r2{background:rgba(148,163,184,0.2);color:#cbd5e1}',
        '.sfd-pl-game-rank.r3{background:rgba(180,83,9,0.2);color:#d97706}',
        '.sfd-family-game-item{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:var(--sfd-transition)}',
        '.sfd-family-game-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(255,255,255,0.1)}',
        '.sfd-family-loading svg{width:28px;height:28px;animation:sfd-spin 1s linear infinite;color:#06cfbe}',
        '@keyframes sfd-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
        '@keyframes sfd-stress-pulse{0%,100%{border-color:rgba(102,192,244,0.3);box-shadow:0 0 4px rgba(102,192,244,0.15)}50%{border-color:rgba(102,192,244,0.7);box-shadow:0 0 14px rgba(102,192,244,0.45)}}',
        '.sfd-family-empty,.sfd-pl-empty{text-align:center;padding:30px 20px;color:var(--sfd-text-secondary);font-size:13px}',
        '.sfd-family-refresh,.sfd-family-play-refresh{width:28px;height:28px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#94a3b8;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:var(--sfd-transition)}',
        '.sfd-family-refresh:hover{background:rgba(6,207,190,0.15);border-color:rgba(6,207,190,0.4);color:#06cfbe}',
        '.sfd-family-page-nav{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:8px;flex-shrink:0}',
        '.sfd-family-page-nav.sfd-pagination{margin-left:0;justify-content:center}',
        '.sfd-family-play-member{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);padding:10px;margin-bottom:8px}',
        '.sfd-family-play-member-header{display:flex;align-items:center;gap:10px;margin-bottom:0;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.06);cursor:pointer;user-select:none;transition:background 0.15s}',
        '.sfd-family-play-member-header:hover{background:rgba(255,255,255,0.03)}',
        '.sfd-family-play-member-games-wrap{overflow:hidden;transition:max-height 0.3s ease,margin-top 0.3s ease,opacity 0.3s ease;max-height:9999px;opacity:1;margin-top:8px}',
        '.sfd-family-play-member.collapsed .sfd-family-play-member-games-wrap{max-height:0;opacity:0;margin-top:0}',
        '.sfd-family-play-member.collapsed .sfd-family-play-member-header{border-bottom-color:transparent;padding-bottom:0}',
        '.sfd-family-play-member-avatar{width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid rgba(108,92,231,0.4);flex-shrink:0}',
        '.sfd-family-play-member-avatar.sfd-avatar-banned{border-color:rgba(239,83,80,0.6)}',
        '.sfd-family-play-member-info{flex:0.3;min-width:0}',
        '.sfd-family-play-member-name-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
        '.sfd-family-play-member-name{font-size:13px;font-weight:700;color:#e2e8f0}',
        '.sfd-family-play-member-flag img{width:16px;height:11px;vertical-align:middle;border-radius:1px}',
        '.sfd-family-play-member-days{font-size:11px;color:#64748b;margin-top:2px}',
        '.sfd-family-play-vac{display:inline-flex;font-size:11px;opacity:0.8}',
        '.sfd-family-play-vac svg{width:13px;height:13px;stroke:#ef5350;fill:none}',
        '.sfd-family-play-level{display:inline-flex;align-items:center;gap:2px;font-size:11px;color:#fbbf24;font-weight:600}',
        '.sfd-family-play-level svg{width:11px;height:11px;stroke:#fbbf24;fill:none}',
        '.sfd-family-play-member-games,.sfd-pl-recent-grid,.sfd-stress-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}',
        '.sfd-family-play-game-item{display:flex;flex-direction:column;gap:0;padding:0;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:8px;transition:all 0.2s;overflow:hidden;min-width:0}',
        '.sfd-family-play-game-item:hover{background:rgba(108,92,231,0.08)}',
        '.sfd-family-play-game-info,.sfd-pl-recent-info{padding:0 2px;display:flex;flex-direction:column;gap:1px}',
        '.sfd-fam-dyn-card .sfd-family-play-game-info{padding:4px 6px 5px}',
        '.sfd-family-play-game-name{font-size:11px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;transition:var(--sfd-transition);line-height:1.3}',
        '.sfd-family-play-game-name:hover{color:#a29bfe}',
        '.sfd-family-play-game-meta{display:flex;align-items:center;gap:8px;margin-top:1px}',
        '.sfd-family-play-game-playtime{font-size:10px;font-weight:600;color:#a29bfe}',
        '.sfd-family-play-game-playtime-total{font-size:10px;color:#64748b}',
        '.sfd-family-play-refresh{margin-left:auto;flex-shrink:0}',
        '.sfd-family-play-refresh:hover{background:rgba(108,92,231,0.15);border-color:rgba(108,92,231,0.4);color:#a29bfe}',
        // ===== 个人游戏库浮窗 =====
        '.sfd-pl-header{background:linear-gradient(135deg,rgba(139,92,246,0.15),rgba(15,23,42,0.8));border-bottom-color:rgba(139,92,246,0.2)}',
        '.sfd-pl-header h3{font-size:15px}',
        '.sfd-pl-header h3 svg{width:20px;height:20px;color:#a78bfa}',
        '.sfd-pl-tab.active{background:rgba(139,92,246,0.2);color:#a78bfa}',
        '.sfd-pl-head-main{display:flex;align-items:center;gap:16px;flex:1;min-width:0}',
        '.sfd-pl-head-main h3{flex:0 0 auto}',
        '.sfd-pl-tabs-slot{display:flex;align-items:center;min-width:0;overflow-x:auto;overflow-y:hidden}',
        '.sfd-pl-tabs-slot::-webkit-scrollbar{height:0}',
        '.sfd-pl-header .sfd-pl-tabs{margin-bottom:0;flex:0 0 auto}',
        '.sfd-pl-header .sfd-pl-tab{flex:0 0 auto;padding:6px 12px}',
        '.sfd-gamelib-header .sfd-pl-tabs{margin-bottom:0;flex:0 0 auto}',
        '.sfd-gamelib-header .sfd-pl-tab{flex:0 0 auto;padding:6px 12px}',
        '.sfd-gamelib-header .sfd-pl-tab.active{background:rgba(6,207,190,0.2);color:#06cfbe}',
        '.sfd-pl-recent-card{background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:8px;overflow:hidden;display:flex;flex-direction:column;gap:4px;padding:6px;transition:var(--sfd-transition)}',
        '.sfd-pl-recent-card:hover{border-color:rgba(139,92,246,0.35);background:rgba(139,92,246,0.04)}',
        '.sfd-pl-recent-card.not-owned{opacity:0.55}',
        '.sfd-pl-recent-card.not-owned .sfd-pl-recent-cap,.sfd-pl-recent-card.not-owned .sfd-img-wrapper img,.sfd-stress-card.not-owned .sfd-stress-poster,.sfd-stress-card.not-owned .sfd-img-wrapper img,.sfd-family-play-game-item.not-owned .sfd-img-wrapper img{filter:grayscale(100%) brightness(0.6)}',
        '.sfd-pl-recent-cap{width:100%;aspect-ratio:231/87;object-fit:cover;cursor:pointer;display:block;background:#0f172a;border-radius:4px;flex-shrink:0}',
        '.sfd-pl-recent-name{font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}',
        '.sfd-pl-recent-name:hover,.sfd-pl-game-name:hover{color:#a78bfa}',
        '.sfd-pl-recent-meta{display:flex;gap:10px;font-size:10px;color:#94a3b8;flex-wrap:wrap}',
        // 家庭组入库动态卡片：宽海报贴边（同精品/时间线卡片结构）
        '.sfd-fam-dyn-card{padding:0;gap:0}',
        '.sfd-fam-dyn-thumb{position:relative;background:#0f172a;aspect-ratio:460/215;flex-shrink:0}',
        '.sfd-fam-dyn-thumb .sfd-img-wrapper{width:100%;height:100%;border-radius:0}',
        '.sfd-fam-dyn-thumb img{width:100%;height:100%;display:block;object-fit:cover}',
        '.sfd-fam-dyn-card .sfd-pl-recent-info{padding:5px 8px 6px 4px;gap:3px}',
        // 贴边变体：胶囊封面直角贴上左右边缘（好友对比窗口游戏卡片）
        '.sfd-fam-dyn-card .sfd-pl-recent-cap{border-radius:0}',
        // 共同好友条目：方形头像贴左上下边缘
        '.sfd-mutual-item{padding:0;gap:0;border-left:none;border-radius:6px;overflow:hidden;background:#a29bfe0d}',
        '.sfd-mutual-ava{width:44px;height:44px;flex-shrink:0;object-fit:cover;border-radius:0;display:block}',
        '.sfd-mutual-txt{min-width:0;flex:1;padding:7px 9px;display:flex;flex-direction:column;justify-content:center;gap:2px}',
        // 游玩时长：Top3 奖牌领奖台 + 第 4 名起左海报两行式行卡（进度条上限 700px）
        '.sfd-pt-podium{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}',
        '.sfd-pt-rest{display:flex;flex-direction:column;gap:4px}',
        '.sfd-podium-card{position:relative;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px;overflow:hidden;transition:var(--sfd-transition)}',
        '.sfd-podium-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.4)}',
        '.sfd-podium-card.p1{border-color:rgba(251,191,36,0.55);box-shadow:0 4px 18px rgba(251,191,36,0.14)}',
        '.sfd-podium-card.p2{border-color:rgba(148,163,184,0.5)}',
        '.sfd-podium-card.p3{border-color:rgba(217,119,6,0.5)}',
        '.sfd-podium-medal{position:absolute;top:8px;left:8px;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,0.5);z-index:5}',
        '.sfd-podium-card.p1 .sfd-podium-medal{background:linear-gradient(135deg,#fde68a,#f59e0b);color:#78350f}',
        '.sfd-podium-card.p2 .sfd-podium-medal{background:linear-gradient(135deg,#e2e8f0,#94a3b8);color:#1e293b}',
        '.sfd-podium-card.p3 .sfd-podium-medal{background:linear-gradient(135deg,#fdba74,#c2410c);color:#7c2d12}',
        '.sfd-podium-info{display:flex;align-items:center;gap:8px;padding:6px 8px}',
        '.sfd-podium-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
        '.sfd-podium-hrs{font-size:15px;font-weight:800;white-space:nowrap;flex-shrink:0;background-clip:text;-webkit-background-clip:text;color:transparent;-webkit-text-fill-color:transparent}',
        '.sfd-pt-row{display:flex;align-items:stretch;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;overflow:hidden;transition:var(--sfd-transition)}',
        '.sfd-pt-row:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.2)}',
        '.sfd-pt-row-poster{width:150px;flex-shrink:0;position:relative;overflow:hidden}',
        '.sfd-pt-row-poster .sfd-fam-dyn-thumb{width:100%;height:100%}',
        '.sfd-pt-row-poster .sfd-pl-game-rank{position:absolute;top:6px;left:6px;z-index:5;box-shadow:0 1px 4px rgba(0,0,0,0.5)}',
        '.sfd-pt-row-main{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 10px}',
        '.sfd-pt-row-top{display:flex;align-items:center;gap:8px}',
        '.sfd-pt-row-top .sfd-pl-game-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        // 时长分段色卡片徽章：置于进度条右侧
        '.sfd-pt-row-bottom{display:flex;align-items:center;gap:8px}',
        '.sfd-pt-row-bottom .sfd-pt-row-bar{flex:1}',
        '.sfd-pt-hrs-chip{padding:2px 9px;border-radius:20px;font-size:12px;font-weight:700;white-space:nowrap;flex-shrink:0}',
        // 时长分段色阶（共用一组渐变）：时长徽章 / 进度条填充 / 领奖台渐变文字三处复用
        '.sfd-pt-hrs-chip.t1,.sfd-pl-game-bar-fill.t1,.sfd-podium-hrs.t1{background-image:linear-gradient(135deg,#475569,#64748b)}',
        '.sfd-pt-hrs-chip.t2,.sfd-pl-game-bar-fill.t2,.sfd-podium-hrs.t2{background-image:linear-gradient(135deg,#059669,#34d399)}',
        '.sfd-pt-hrs-chip.t3,.sfd-pl-game-bar-fill.t3,.sfd-podium-hrs.t3{background-image:linear-gradient(135deg,#2563eb,#66c0f4)}',
        '.sfd-pt-hrs-chip.t4,.sfd-pl-game-bar-fill.t4,.sfd-podium-hrs.t4{background-image:linear-gradient(135deg,#d97706,#fbbf24)}',
        '.sfd-pt-hrs-chip.t5,.sfd-pl-game-bar-fill.t5,.sfd-podium-hrs.t5{background-image:linear-gradient(135deg,#7c3aed,#c084fc)}',
        // 徽章文字色：亮底（绿/橙金）用深字，暗底（灰蓝/蓝/紫金）用白字
        '.sfd-pt-hrs-chip.t1,.sfd-pt-hrs-chip.t3,.sfd-pt-hrs-chip.t5{color:#fff}',
        '.sfd-pt-hrs-chip.t2,.sfd-pt-hrs-chip.t4{color:rgba(0,0,0,0.75)}',
        '.sfd-pt-row-bar{height:6px;border-radius:3px;background:rgba(255,255,255,0.06);overflow:hidden}',
        // 好友对比窗口标签栏：标题栏内靠右、关闭按钮左侧（超出时在自身区域内换行）
        '.sfd-cmp-hdr-tabs{margin:0 8px 0 0;flex-wrap:wrap;justify-content:flex-end;align-items:center}',
        '.sfd-cmp-hdr-tabs .sfd-family-tab{flex:none;padding:5px 10px;font-size:11px}',
        '.sfd-pl-recent-pct{color:#a78bfa;font-weight:600}',
        '.sfd-pl-recent-bar{height:5px;border-radius:3px;background:rgba(255,255,255,0.06);overflow:hidden}',
        '.sfd-pl-recent-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,#8b5cf6,#6366f1);transition:width 0.4s ease}',
        '.sfd-pl-section{background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:var(--sfd-radius-md);padding:12px;margin-bottom:10px}',
        '.sfd-pl-section-title{font-size:13px;font-weight:700;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;padding-bottom:8px;border-bottom:1px solid rgba(139,92,246,0.12)}',
        '.sfd-pl-section-title svg{width:15px;height:15px;color:#a78bfa}',
        '.sfd-pl-game-item{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:var(--sfd-transition);margin-bottom:4px}',
        '.sfd-pl-game-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.2)}',
        '.sfd-pl-game-rank{width:24px;height:24px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0}',
        '.sfd-pl-game-rank.rN{background:rgba(100,116,139,0.15);color:#64748b}',
        '.sfd-pl-game-icon{width:36px;height:36px;border-radius:6px;flex-shrink:0;object-fit:cover}',
        '.sfd-pl-game-info{flex:1;min-width:0}',
        '.sfd-pl-game-name{font-size:12px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;transition:var(--sfd-transition)}',
        '.sfd-pl-game-meta{display:flex;align-items:center;gap:8px;margin-top:2px;flex-wrap:wrap}',
        '.sfd-pl-game-time{font-size:10px;color:#64748b;display:flex;align-items:center;gap:3px}',
        '.sfd-pl-game-playtime{font-size:11px;font-weight:600;color:#a78bfa}',
        '.sfd-pl-game-bar-wrap{width:80px;height:6px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden;flex-shrink:0}',
        '.sfd-pl-game-bar-fill{height:100%;background:linear-gradient(90deg,#8b5cf6,#a78bfa);border-radius:3px;transition:width 0.5s;box-shadow:0 0 6px rgba(139,92,246,0.3)}',
        '.sfd-pl-delisted-badge{display:inline-block;font-size:10px;font-weight:600;padding:2px 6px;border-radius:3px;margin-left:6px}',
        '.sfd-pl-delisted-badge.type-delisted{background:rgba(244,67,54,0.2);color:#f44336}',
        '.sfd-pl-delisted-badge.type-purchase_disabled{background:rgba(255,152,0,0.2);color:#ff9800}',
        '.sfd-pl-delisted-badge.type-f2p_unavailable{background:rgba(156,39,176,0.2);color:#ce93d8}',
        '.sfd-pl-delisted-badge.type-retail_only{background:rgba(33,150,243,0.2);color:#64b5f6}',
        '.sfd-pl-delisted-badge.type-test_app{background:rgba(96,125,139,0.2);color:#90a4ae}',
        '.sfd-pl-loading svg{width:28px;height:28px;animation:sfd-spin 1s linear infinite;color:#a78bfa}',
        '.sfd-pl-timeline-divider{display:flex;align-items:center;gap:10px;margin:14px 0 10px}',
        '.sfd-pl-timeline-line{flex:1;height:2px;background:linear-gradient(90deg,transparent,rgba(139,92,246,0.6),transparent);border-radius:1px}',
        '.sfd-pl-timeline-date{font-size:12px;font-weight:600;color:#a78bfa;white-space:nowrap;letter-spacing:0.5px;text-shadow:0 0 8px rgba(139,92,246,0.3)}',
        '.sfd-fd-day-header{grid-column:1/-1;display:flex;align-items:center;gap:1px;margin:-4px 0 4px;height:32px;border-radius:6px;overflow:hidden;background:rgba(15,23,42,0.6);border:1px solid rgba(59,130,246,0.3);box-shadow:0 0 12px rgba(59,130,246,0.1) inset}',
        '.sfd-fd-day-bar{display:flex;align-items:stretch;height:100%;flex:1;min-width:0;gap:1px}',
        '.sfd-fd-day-seg{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;position:relative;transition:flex .3s ease;padding:0 8px}',
        '.sfd-fd-day-seg::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent);opacity:.6}',
        '.sfd-fd-day-seg img{width:20px;height:20px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(255,255,255,0.5);flex-shrink:0;filter:drop-shadow(0 0 4px rgba(255,255,255,0.2))}',
        '.sfd-fd-day-seg .seg-pct{font-size:11px;font-weight:700;letter-spacing:.5px;color:#e2e8f0;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 6px rgba(0,0,0,0.8)}',
        '.sfd-hdr-avatars{display:inline-flex;align-items:center;gap:4px;margin-left:10px;vertical-align:middle}',
        '.sfd-hdr-av{display:inline-flex;width:24px;height:24px;border-radius:50%;overflow:hidden;vertical-align:middle;transition:all .2s}',
        '.sfd-hdr-av.clickable{cursor:pointer}',
        '.sfd-hdr-av.clickable:hover{transform:scale(1.1)}',
        '.sfd-hdr-av img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;transition:filter .2s;filter:brightness(0.7)}',
        '.sfd-hdr-av.dim img{filter:grayscale(70%) brightness(0.4) opacity(0.5)}',
        '.sfd-hdr-av.sfd-hdr-av-pending{background:rgba(100,116,139,0.1);border:2px dashed #64748b;display:inline-flex;align-items:center;justify-content:center}',
        '.sfd-hdr-av-ph-icon{display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%}',
        '.sfd-hdr-av-ph-icon svg{width:12px;height:12px;color:#64748b}',
        '.sfd-hdr-name-clickable{cursor:pointer}',
        '.sfd-hdr-name-clickable:hover{opacity:0.8}',
        '.sfd-pl-coowned-badge{display:inline-flex;align-items:center;gap:3px;font-size:9px;font-weight:600;padding:1px 5px;border-radius:3px;background:rgba(245,158,11,0.55);color:#fff;border:1px solid rgba(245,158,11,0.7);white-space:nowrap}',
        '.sfd-pl-solo-badge{display:inline-flex;align-items:center;gap:3px;font-size:9px;font-weight:600;padding:1px 5px;border-radius:3px;background:rgba(46,213,115,0.5);color:#fff;border:1px solid rgba(46,213,115,0.65);white-space:nowrap}',
        '.sfd-pl-mismatch-badge{display:inline-flex;align-items:center;gap:3px;font-size:9px;font-weight:600;padding:1px 5px;border-radius:3px;background:rgba(239,68,68,0.15);color:#ef4444;border:1px solid rgba(239,68,68,0.25);white-space:nowrap}',
        '@media(max-width:768px){.sfd-pl-popup{width:100vw!important;max-width:100vw!important;height:100vh!important;max-height:100vh!important;border-radius:0!important}}',
        /* ===== 海报悬停 Tooltip 与大图预览（共享） ===== */
        '.sfd-dash-tip{position:fixed;z-index:99999;pointer-events:none;background:rgba(8,12,22,0.97);border:1px solid rgba(102,192,244,0.3);border-radius:10px;padding:10px 12px;font-size:11px;color:#e2e8f0;box-shadow:0 10px 34px rgba(0,0,0,0.65);display:none;max-width:250px;line-height:1.5}',
        '.sfd-dash-tip img{width:100%;border-radius:6px;margin-bottom:7px;display:block}',
        '.sfd-dash-tip b{color:#fff}',
        '.sfd-poster-prev{position:fixed;z-index:99999;pointer-events:none;display:none;background:rgba(8,12,22,0.97);border:1px solid rgba(102,192,244,0.3);border-radius:10px;padding:8px;box-shadow:0 14px 40px rgba(0,0,0,0.7)}',
        '.sfd-poster-prev img{display:block;width:340px;max-width:60vw;border-radius:6px;background:#0f172a}',
        '.sfd-dash-updated{font-size:10px;color:#64748b;font-weight:400;margin-left:8px;white-space:nowrap}',
        // 2026精品
        '.sfd-stress-scroll{flex:1;overflow-y:auto;min-height:0;padding-right:2px}',
        // 精品游戏年份时间轴：渐变主线 + 发光年份节点，点击切换年份
        '.sfd-stress-timeline{position:relative;display:flex;justify-content:space-between;align-items:flex-start;padding:14px 26px 4px;margin:0 6px 10px;flex:none}',
        '.sfd-stress-tl-line{position:absolute;top:20px;left:26px;right:26px;height:2px;background:linear-gradient(90deg,transparent,#06cfbe 12%,#66c0f4 50%,#a78bfa 88%,transparent);opacity:0.7;pointer-events:none}',
        '.sfd-stress-tl-node{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:none;cursor:pointer;padding:0 4px;font-family:inherit}',
        '.sfd-stress-tl-dot{width:10px;height:10px;border-radius:50%;background:#0f172a;border:2px solid rgba(102,192,244,0.55);transition:all .2s;box-shadow:0 0 6px rgba(102,192,244,0.35)}',
        '.sfd-stress-tl-node:hover .sfd-stress-tl-dot{transform:scale(1.4);border-color:#66c0f4;box-shadow:0 0 12px rgba(102,192,244,0.8)}',
        '.sfd-stress-tl-node.sfd-active .sfd-stress-tl-dot{background:#66c0f4;border-color:#66c0f4;box-shadow:0 0 14px rgba(102,192,244,0.95),0 0 4px rgba(255,255,255,0.6)}',
        '.sfd-stress-tl-year{font-size:11px;font-weight:700;color:#64748b;letter-spacing:0.5px;transition:color .2s,text-shadow .2s}',
        '.sfd-stress-tl-node:hover .sfd-stress-tl-year{color:#9fd0f5}',
        '.sfd-stress-tl-node.sfd-active .sfd-stress-tl-year{color:#66c0f4;text-shadow:0 0 10px rgba(102,192,244,0.7)}',
        '.sfd-stress-group{margin-bottom:12px}',
        '.sfd-stress-group-header{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#1a2233;border-radius:8px;margin-bottom:8px;position:sticky;top:0;z-index:10}',
        '.sfd-stress-group-title{font-size:14px;font-weight:700;color:#f8fafc;flex-shrink:0}',
        '.sfd-stress-group-count{font-size:12px;color:#94a3b8;flex-shrink:0}',
        '.sfd-stress-group-bar{flex:1;height:8px;background:#0f172a;border-radius:4px;overflow:hidden;min-width:60px;display:flex;gap:1px}',
        '.sfd-stress-group-bar-seg{height:100%;min-width:1px;opacity:0.8;transition:flex-grow .3s ease}',
        '.sfd-stress-group-pct{font-size:12px;font-weight:600;color:#94a3b8;flex-shrink:0;min-width:40px;text-align:right}',
        '.sfd-series-detail-btn{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:26px;height:22px;color:#66c0f4;background:rgba(102,192,244,0.08);border:1px solid rgba(102,192,244,0.35);border-radius:6px;padding:0;cursor:pointer;transition:all .2s}',
        '.sfd-series-detail-btn .sfd-svg{width:15px;height:15px}',
        '.sfd-series-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
        '.sfd-series-card{background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px;padding:8px 10px;min-width:0}',
        '.sfd-series-card-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}',
        '.sfd-series-card-name{font-size:13px;font-weight:700;color:#f8fafc;flex-shrink:0;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-series-card-bar{flex:1;min-width:36px;display:flex}',
        '.sfd-series-card-bar .sfd-stress-group-bar{flex:1;height:5px;min-width:0}',
        '.sfd-series-card-count{font-size:11px;color:#94a3b8;flex-shrink:0;font-variant-numeric:tabular-nums}',
        '.sfd-series-card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px}',
        '.sfd-series-hero-empty{border-radius:6px;background:rgba(255,255,255,0.03);border:1px dashed rgba(255,255,255,0.1)}',
        '.sfd-hero-grid{display:grid;gap:6px;min-width:min-content}',
        '.sfd-hero-rowlabel{display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#66c0f4;background:rgba(102,192,244,0.08);border:1px solid rgba(102,192,244,0.25);border-radius:6px}',
        // 英雄传说弹窗列头色块：同子系列同色（空=蓝 零碧=绿 闪=橙 创=紫 黎=红 界=金）
        '.sfd-hero-coltag{display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#0f172a;border-radius:4px;padding:4px 0;letter-spacing:.5px;white-space:nowrap;overflow:hidden}',
        '.sfd-hero-tag-kara{background:linear-gradient(135deg,#4a90d9,#66c0f4)}',
        '.sfd-hero-tag-zero{background:linear-gradient(135deg,#2f9e6e,#5eead4)}',
        '.sfd-hero-tag-haji{background:linear-gradient(135deg,#d97706,#fbbf24)}',
        '.sfd-hero-tag-kai{background:linear-gradient(135deg,#7c3aed,#a78bfa);color:#fff}',
        '.sfd-hero-tag-rei{background:linear-gradient(135deg,#dc2626,#f87171);color:#fff}',
        '.sfd-hero-tag-sky{background:linear-gradient(135deg,#b45309,#fbbf24)}',
        // 伊苏弹窗列头色块（全系列统一青色）
        '.sfd-hero-tag-ys{background:linear-gradient(135deg,#0891b2,#67e8f9)}',
        '.sfd-hero-tag-none{background:rgba(148,163,184,0.35);color:#cbd5e1}',
        '.sfd-hero-all-overlay{position:fixed;top:0;left:0;width:100%;height:100%;z-index:520;display:flex;align-items:center;justify-content:center;background:rgba(11,17,32,0.75);opacity:0;visibility:hidden;transition:all .3s ease}',
        '.sfd-hero-all-overlay.visible{opacity:1;visibility:visible}',
        '.sfd-hero-all-content{position:relative;display:flex;flex-direction:column;width:min(2140px,97%);max-height:84vh;background:var(--sfd-bg-card);border:1px solid var(--sfd-border);border-radius:14px;box-shadow:0 8px 32px rgba(0,0,0,0.5);padding:20px 22px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transform:scale(0.95);transition:transform .3s ease}',
        '.sfd-hero-all-overlay.visible .sfd-hero-all-content{transform:scale(1)}',
        '.sfd-hero-all-close{position:absolute;top:12px;right:14px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:20px;line-height:1;color:#94a3b8;background:transparent;border:none;border-radius:6px;cursor:pointer;transition:all .2s}',
        '.sfd-hero-all-close:hover{color:#f8fafc;background:rgba(255,255,255,0.08)}',
        '.sfd-hero-all-header{display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:15px;font-weight:700;color:#f8fafc}',
        '.sfd-hero-all-body{flex:1;min-height:0;overflow:auto}',
        '.sfd-hero-all-footer{margin-top:12px;font-size:11.5px;color:#94a3b8}',
        '.sfd-series-poster{position:relative;border-radius:6px;overflow:hidden;background:#0f172a;border:1px solid rgba(255,255,255,0.06);cursor:pointer;transition:border-color .2s,transform .15s,opacity .2s}',
        '.sfd-series-poster:hover{border-color:rgba(102,192,244,0.55);transform:translateY(-1px)}',
        '.sfd-series-poster.not-owned{filter:grayscale(100%)}',
        '.sfd-series-poster img{width:100%;display:block;aspect-ratio:460/215;object-fit:cover}',
        '.sfd-hero-vertical{display:flex;flex-direction:column;align-items:center;min-height:0}',
        '.sfd-hero-vertical img{flex:1 1 0;min-height:0;width:auto;height:100%;aspect-ratio:2/3;object-fit:cover;object-position:center}',
        // 竖版海报 loader wrapper：接管 img 的 2:3 自适应布局，宽度随两行高度推导
        '.sfd-hero-vertical .sfd-img-wrapper{flex:1 1 0;min-height:0;width:auto;height:100%;aspect-ratio:2/3;border-radius:0}',
        '.sfd-hero-vertical .sfd-img-wrapper img{width:100%;height:100%;aspect-ratio:auto;object-fit:cover;object-position:center}',
        // 弹窗拥有者头像行（欧美版海报上方 / 云豹版海报下方，居中）；空 cell 隐藏使行高塌缩，不占布局空间
        '.sfd-hero-avatars{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px;min-height:0}',
        '.sfd-hero-avatars:empty{display:none}',
        '.sfd-hero-avatars img{width:22px;height:22px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(102,192,244,0.55)}',
        // 拥有者头像开关（默认关闭）：最左列「欧美版/云豹」标签之间（row3），点击切换头像行显隐
        '.sfd-hero-av-toggle{display:flex;align-items:center;justify-content:center;gap:3px;align-self:center;cursor:pointer;z-index:2}',
        '.sfd-hero-av-toggle svg{width:12px;height:12px;opacity:0.55;flex-shrink:0;transition:opacity .2s}',
        '.sfd-hero-av-track{width:30px;height:16px;border-radius:8px;background:rgba(148,163,184,0.25);position:relative;transition:background .2s;flex-shrink:0}',
        '.sfd-hero-av-track::after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#8a9ba8;transition:left .2s,background .2s}',
        '.sfd-hero-av-toggle.on svg{opacity:1}',
        '.sfd-hero-av-toggle.on .sfd-hero-av-track{background:rgba(102,192,244,0.45)}',
        '.sfd-hero-av-toggle.on .sfd-hero-av-track::after{left:16px;background:#66c0f4}',
        '.sfd-hero-grid.sfd-hero-avatars-off .sfd-hero-avatars{display:none}',
        '.sfd-series-head{flex-wrap:wrap;row-gap:6px}',
        '.sfd-series-detail-btn:hover{color:#fff;background:rgba(102,192,244,0.2);border-color:#66c0f4}',
        '.sfd-series-detail-btn:active{transform:scale(0.96)}',
        '.sfd-series-main{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}',
        '.sfd-series-host{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}',
        '.sfd-series-nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap;row-gap:6px;padding:2px 4px 6px;flex:none}',
        '.sfd-viewtabs{display:flex;align-items:center;gap:4px;flex-wrap:wrap}',
        '.sfd-viewtabs .sfd-vt-btn{border:1px solid rgba(102,192,244,0.32);background:rgba(15,23,42,0.4);color:var(--sfd-text-secondary);padding:6px 12px;font-size:14px;font-weight:700;border-radius:9px;cursor:pointer;transition:all .2s;line-height:1.5;font-family:inherit}',
        '.sfd-viewtabs .sfd-vt-btn:hover{color:#fff;border-color:rgba(102,192,244,0.55)}',
        '.sfd-viewtabs .sfd-vt-btn.sfd-active{background:rgba(102,192,244,0.18);border-color:rgba(102,192,244,0.65);color:#e8f4ff}',
        '.sfd-pubsel{position:relative;flex:none;max-width:min(360px,60vw)}',
        '.sfd-pubsel-btn{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:9px;background:rgba(102,192,244,0.1);border:1px solid rgba(102,192,244,0.32);color:#e8f4ff;font-size:14px;font-weight:700;cursor:pointer;transition:all .2s;max-width:100%;font-family:inherit}',
        '.sfd-pubsel-btn:hover{background:rgba(102,192,244,0.18);border-color:rgba(102,192,244,0.55)}',
        '.sfd-pubsel-btn.on{border-color:#66c0f4;box-shadow:0 0 0 1px rgba(102,192,244,0.25)}',
        '.sfd-pubsel-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
        '.sfd-pubsel-meta{font-size:10px;color:#94a3b8;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}',
        '.sfd-pubsel-caret{width:12px;height:12px;flex-shrink:0;opacity:.7;transition:transform .2s;display:flex}',
        '.sfd-pubsel-caret svg{width:12px;height:12px;display:block}',
        '.sfd-pubsel.open .sfd-pubsel-caret{transform:rotate(180deg)}',
        '.sfd-pubsel-panel{position:absolute;left:0;top:calc(100% + 6px);z-index:60;width:340px;max-width:80vw;max-height:min(62vh,540px);display:none;flex-direction:column;background:rgba(17,25,40,0.98);border:1px solid var(--sfd-border);border-radius:12px;box-shadow:0 16px 44px rgba(0,0,0,0.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);overflow:hidden}',
        '.sfd-pubsel.open .sfd-pubsel-panel{display:flex}',
        '.sfd-pubsel-list{overflow-y:auto;padding:8px 6px 8px;min-height:0}',
        '.sfd-pubsel-list::-webkit-scrollbar{width:6px}',
        '.sfd-pubsel-list::-webkit-scrollbar-track{background:transparent}',
        '.sfd-pubsel-list::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.12);border-radius:3px}',
        '.sfd-pubsel-item{display:flex;align-items:center;gap:8px;width:100%;padding:7px 9px;margin-top:3px;border-radius:8px;border:1px solid transparent;background:transparent;cursor:pointer;transition:all .15s;text-align:left;font-family:inherit;min-width:0}',
        '.sfd-pubsel-item:hover{background:rgba(255,255,255,0.06)}',
        '.sfd-pubsel-item.on{background:rgba(102,192,244,0.14);border-color:rgba(102,192,244,0.4)}',
        '.sfd-pubsel-item-name{font-size:12.5px;font-weight:700;color:#e8eef7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}',
        '.sfd-pubsel-item-bar{width:64px;height:5px;border-radius:3px;overflow:hidden;display:flex;gap:1px;flex:none;min-width:0;margin:0}',
        '.sfd-pubsel-item-num{font-size:10.5px;color:#94a3b8;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;min-width:42px;text-align:right}',
        '.sfd-wf-root{flex:1;min-height:0;display:flex;flex-direction:column;min-width:0}',
        '.sfd-wf-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 14px 18px;box-sizing:border-box;overscroll-behavior:contain}',
        '.sfd-wf-scroll::-webkit-scrollbar{width:8px}',
        '.sfd-wf-scroll::-webkit-scrollbar-track{background:transparent}',
        '.sfd-wf-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:4px}',
        '.sfd-wf-scroll::-webkit-scrollbar-thumb:hover{background:rgba(102,192,244,0.4)}',
        '.sfd-wf-sec{margin-bottom:4px}',
        '.sfd-wf-sec-head{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:9px;padding:7px 2px 6px;margin-bottom:8px;background:linear-gradient(180deg,rgba(30,41,59,0.98) 0%,rgba(30,41,59,0.92) 70%,rgba(30,41,59,0) 100%);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
        '.sfd-wf-sec-title{font-size:13px;font-weight:800;color:#66c0f4;letter-spacing:.6px;white-space:nowrap}',
        '.sfd-wf-sec-line{flex:1;height:1px;min-width:20px;background:linear-gradient(90deg,rgba(102,192,244,0.45),rgba(102,192,244,0.02))}',
        '.sfd-wf-sec-sub{font-size:10px;color:#64748b;font-weight:600;white-space:nowrap}',
        '.sfd-wf-masonry{column-count:5;column-gap:10px}',
        '.sfd-wf-card{break-inside:avoid;-webkit-column-break-inside:avoid;page-break-inside:avoid;display:inline-block;width:100%;margin:0 0 10px;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:9px;overflow:hidden;cursor:pointer;transition:border-color .2s,transform .15s,opacity .28s,filter .28s,box-shadow .2s}',
        '.sfd-wf-card:hover{border-color:rgba(102,192,244,0.55);transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,0.35)}',
        '.sfd-wf-thumb{position:relative;background:#0f172a;aspect-ratio:460/215}',
        '.sfd-wf-thumb .sfd-img-wrapper{width:100%;height:100%;border-radius:0}',
        '.sfd-wf-thumb img{width:100%;height:100%;display:block;object-fit:cover}',
        '.sfd-wf-tag-unrel{position:absolute;right:4px;top:4px;padding:1px 6px;border-radius:5px;font-size:9.5px;font-weight:700;color:#f59e0b;background:rgba(245,158,11,0.18);border:1px solid rgba(245,158,11,0.45)}',
        '.sfd-wf-curve{position:absolute;left:4px;bottom:4px;width:21px;height:21px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.82);border:1px solid rgba(102,192,244,0.35);color:#66c0f4;cursor:pointer;opacity:0;transition:opacity .2s,background .2s,color .2s;padding:0}',
        '.sfd-wf-card:hover .sfd-wf-curve{opacity:1}',
        '.sfd-wf-curve:hover{background:rgba(102,192,244,0.28);color:#fff;border-color:#66c0f4}',
        '.sfd-wf-curve svg{width:12px;height:12px;display:block}',
        '.sfd-wf-info{padding:6px 8px 7px;display:flex;flex-direction:column;gap:3px}',
        '.sfd-wf-name{font-size:11.5px;font-weight:600;color:#e2e8f0;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-wf-card.owned .sfd-wf-name{color:#f0fdf4}',
        '.sfd-wf-meta{display:flex;align-items:center;gap:6px;min-width:0;min-height:17px}',
        '.sfd-wf-date{font-size:10px;color:#8fa3b8;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-wf-date.unrel{color:#f59e0b}',
        '.sfd-wf-owners{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}',
        '.sfd-wf-owners img{width:15px;height:15px;border-radius:50%;object-fit:cover;border:1px solid rgba(102,192,244,0.5)}',
        '.sfd-wf-owners span{font-size:9.5px;color:#64748b;font-weight:600}',
        '.sfd-wf-root.sfd-wf-hl-owned .sfd-wf-card:not(.owned){opacity:.26;filter:grayscale(1)}',
        '.sfd-wf-root.sfd-wf-hl-unowned .sfd-wf-card.owned{opacity:.26;filter:grayscale(1)}',
        '.sfd-wf-hint{padding:30px 16px;text-align:center;font-size:12.5px;color:#6b7a8f;line-height:1.9}',
        '.sfd-wf-hint b{color:#9fd0f5}',
        // 精品卡片：结构与时间线卡片统一（海报贴边满宽 + 下方信息区 + 卡片级 hover）
        '.sfd-stress-card{display:flex;flex-direction:column;border-radius:9px;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);overflow:hidden;cursor:pointer;transition:border-color .2s,transform .15s,opacity .2s,box-shadow .2s}',
        '.sfd-stress-card:hover{border-color:rgba(102,192,244,0.55);transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,0.35)}',
        '.sfd-stress-card.checking{animation:sfd-stress-pulse 1.2s ease-in-out infinite;border-color:rgba(102,192,244,0.5);box-shadow:0 0 8px rgba(102,192,244,0.3)}',
        '.sfd-stress-card.not-owned{opacity:0.55;border-color:rgba(255,255,255,0.06)}',
        '.sfd-stress-card.owned{background:rgba(46,213,115,0.07);border-color:rgba(46,213,115,0.3)}',
        '.sfd-stress-thumb{position:relative;background:#0f172a;aspect-ratio:460/215;flex-shrink:0}',
        '.sfd-stress-thumb .sfd-img-wrapper{border-radius:0;width:100%;height:100%}',
        '.sfd-stress-thumb img{width:100%;height:100%;display:block;object-fit:cover}',
        '.sfd-stress-info{min-width:0;display:flex;flex-direction:column;gap:3px;padding:6px 8px 7px}',
        '.sfd-stress-name{font-size:11.5px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35}',
        '.sfd-stress-date{font-size:10px;color:#f59e0b;font-weight:600}',
        '.sfd-stress-date.past{color:#94a3b8;font-weight:400}',
        '.sfd-stress-meta{display:flex;align-items:center;gap:6px;min-width:0}',
        '.sfd-stress-owners{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}',
        '.sfd-stress-owners img{width:15px;height:15px;border-radius:50%;object-fit:cover;border:1px solid rgba(102,192,244,0.5)}',
        '.sfd-stress-owners span{font-size:9.5px;color:#64748b;font-weight:600}',
        '.sfd-stress-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:40px;color:#94a3b8}',
        '.sfd-stress-loading svg{width:32px;height:32px;animation:sfd-spin 1s linear infinite}',
        '.sfd-stress-empty{text-align:center;padding:40px 20px;color:#94a3b8;font-size:13px}',
        // 即将发售焦点大卡片（新版：一行展示多个）
        '.sfd-stress-featured-wrap{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}',
        '.sfd-stress-featured{display:flex;align-items:center;gap:10px;border-radius:10px;overflow:hidden;background:linear-gradient(135deg,rgba(245,158,11,0.08),rgba(255,159,67,0.04));border:1px solid rgba(245,158,11,0.3);cursor:pointer;transition:var(--sfd-transition);padding:0 10px 0 0}',
        '.sfd-stress-featured.owned{border-color:rgba(76,175,80,0.4);background:linear-gradient(135deg,rgba(76,175,80,0.08),rgba(102,187,106,0.04))}',
        '.sfd-stress-featured.owned.owned-self{border-color:rgba(102,187,106,0.5);background:linear-gradient(135deg,rgba(102,187,106,0.1),rgba(129,199,132,0.05))}',
        '.sfd-stress-featured.owned .sfd-stress-featured-badge.self{color:#66bb6a;background:rgba(102,187,106,0.2);border-color:rgba(102,187,106,0.4)}',
        '.sfd-stress-featured.owned .sfd-stress-featured-badge.family{color:#4caf50;background:rgba(76,175,80,0.15);border-color:rgba(76,175,80,0.3)}',
        // 网格卡片预购标签
        '.sfd-stress-tag{display:inline-block;align-self:flex-end;margin-left:auto;font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;line-height:1.4}',
        '.sfd-stress-tag.self{color:#66bb6a;background:rgba(102,187,106,0.15);border:1px solid rgba(102,187,106,0.3)}',
        '.sfd-stress-tag.family{color:#4caf50;background:rgba(76,175,80,0.12);border:1px solid rgba(76,175,80,0.25)}',
        '.sfd-stress-featured-poster{width:100%;height:100%;object-fit:cover;display:block}',
        '.sfd-stress-featured-info{min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:14px;border-right:1px solid rgba(245,158,11,0.25)}',
        '.sfd-stress-featured-badge{display:inline-block;align-self:flex-start;font-size:11px;font-weight:700;color:#f59e0b;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);padding:1px 8px;border-radius:4px}',
        '.sfd-stress-featured-name{font-size:15px;font-weight:700;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-stress-featured-date{font-size:12px;color:#94a3b8}',
        '.sfd-stress-featured-countdown{display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0}',
        '.sfd-stress-featured-days{font-size:26px;font-weight:800;color:#ff9f43;line-height:1}',
        '.sfd-stress-featured-days-lbl{font-size:11px;color:#f59e0b;margin-top:3px;white-space:nowrap}',
        '.sfd-stress-featured-owners{display:flex;align-items:center;gap:3px;flex-shrink:0}',
        '.sfd-stress-featured-owners img{width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,0.15)}',
        // ===== TGA 获奖 Tab =====
        '.sfd-tga-award-head{display:flex;align-items:center;gap:8px;margin-bottom:8px;padding:7px 12px;background:linear-gradient(90deg,rgba(245,158,11,0.14),rgba(245,158,11,0.02));border-left:3px solid #f59e0b;border-radius:6px}',
        '.sfd-tga-award-icon{display:flex;color:#f59e0b}',
        '.sfd-tga-award-icon svg{width:15px;height:15px}',
        '.sfd-tga-award-name{font-size:13px;font-weight:700;color:#f8fafc}',
        '.sfd-tga-award-count{margin-left:auto;font-size:11px;color:#94a3b8}',
        '.sfd-stress-card.sfd-tga-excl{opacity:1;cursor:default}',
        '.sfd-stress-card.sfd-tga-excl:hover{transform:none;box-shadow:none;border-color:var(--sfd-border)}',
        // 非 Steam 平台占位封面：平台色 + 对应 SVG，后续可整体替换为真实图片
        '.sfd-tga-excl-art{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:radial-gradient(circle at 50% 32%,rgba(255,255,255,0.07),transparent 62%),linear-gradient(135deg,#101827,#1a2333)}',
        '.sfd-tga-excl-art svg{width:50px;height:50px;opacity:0.92}',
        '.sfd-tga-excl-name{font-size:10.5px;font-weight:700;letter-spacing:0.5px;opacity:0.95}',
        '.sfd-tga-excl-hint{font-size:9.5px;color:#64748b;letter-spacing:0.5px}',
        // 非 Steam 独占类型标记：名字右侧平台色小徽章（appid 字符串即类型）
        '.sfd-tga-excl-type{flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9px;font-weight:700;letter-spacing:0.3px;padding:1.5px 6px;border-radius:4px;border:1px solid transparent}',
        '.sfd-tga-excl .sfd-stress-name{display:flex;align-items:center;gap:5px}',
        '.sfd-tga-excl .sfd-stress-name .sfd-tga-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        // 非 Steam 游戏商店海报层：盖在平台 SVG 占位画之上，加载失败自动移除回退占位画
        '.sfd-tga-excl-img{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover}',
        // 白底图软化后透明区透出的卡片渐变底（与 sfd-tga-excl-art 同款），白块变卡色不再突兀
        '.sfd-tga-excl-img.sfd-tga-img-blend{background:linear-gradient(135deg,#101827,#1a2333)}',
        // TGA 年度平铺网格：一行 4 款 + 奖项徽标（置于卡片信息行最左，与拥有者头像同行）
        '.sfd-tga-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
        '.sfd-tga-award-badge{flex:none;min-width:0;max-width:100%;padding:2px 7px;border-radius:5px;font-size:9.5px;font-weight:700;color:#fcd34d;letter-spacing:0.3px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-tga-award-badge.goty{color:#fde68a;background:rgba(245,158,11,0.28);border-color:rgba(251,191,36,0.55);box-shadow:0 0 8px rgba(245,158,11,0.22)}',
        '.sfd-stress-card.sfd-tga-goty-card{border-color:rgba(245,158,11,0.5)}',
        '.sfd-stress-card.sfd-tga-goty-card:hover{border-color:#f59e0b;box-shadow:0 0 12px rgba(245,158,11,0.3)}',
        // 奖项徽标可点击 → 打开提名弹窗（获奖者上方居中描金 + 提名网格）
        '.sfd-tga-award-badge{cursor:pointer;transition:background .15s,border-color .15s}',
        '.sfd-tga-award-badge::after{content:"\\25BE";margin-left:4px;font-size:8px;opacity:.65}',
        '.sfd-tga-award-badge:hover{color:#fde68a;background:rgba(245,158,11,0.24);border-color:rgba(251,191,36,0.5)}',
        '.sfd-tga-noms-modal{position:fixed;inset:0;z-index:200000;display:flex;align-items:center;justify-content:center;padding:26px;background:rgba(2,6,16,0.74);backdrop-filter:blur(3px);animation:sfdTgaFade .18s ease}',
        '.sfd-tga-noms-win{width:min(960px,94vw);display:flex;flex-direction:column;background:linear-gradient(180deg,#141c2e,#0e1421);border:1px solid rgba(245,158,11,0.3);border-radius:13px;box-shadow:0 24px 70px rgba(0,0,0,0.6);overflow:hidden;animation:sfdTgaPop .2s ease}',
        '.sfd-tga-noms-head{display:flex;align-items:center;gap:8px;padding:12px 16px;font-size:13px;font-weight:700;color:#fcd34d;background:rgba(245,158,11,0.07);border-bottom:1px solid var(--sfd-border);flex:none}',
        '.sfd-tga-noms-head .sfd-tga-award-icon svg{width:14px;height:14px}',
        '.sfd-tga-noms-sub{font-size:10.5px;font-weight:400;color:#94a3b8}',
        '.sfd-tga-noms-close{margin-left:auto;flex:none;width:24px;height:24px;display:flex;align-items:center;justify-content:center;border-radius:6px;color:#94a3b8;cursor:pointer;transition:background .15s,color .15s}',
        '.sfd-tga-noms-close:hover{background:rgba(239,68,68,0.16);color:#f87171}',
        '.sfd-tga-noms-close svg{width:13px;height:13px}',
        // 窗体内容：左右两个独立卡片面板——左栏竖版获奖海报（垂直居中），右栏提名横版海报 2 列（各自滚动）
        '.sfd-tga-noms-body{flex:1;min-height:0;overflow:hidden;padding:14px 16px 16px;display:flex;gap:14px}',
        // 左栏获奖者信息卡：上=年份·奖项，中=纯竖版海报（描金），下=名称/获奖徽章/拥有状态（信息移出海报外）
        '.sfd-tga-noms-side{flex:none;width:280px;align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:9px;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px;padding:12px}',
        '.sfd-tga-noms-side-top{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0}',
        '.sfd-tga-noms-side-year{font-size:15px;font-weight:800;letter-spacing:1.5px;color:#fcd34d}',
        '.sfd-tga-noms-side-cat{max-width:100%;font-size:11.5px;font-weight:700;color:#fbbf24;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 11px;border:1px solid rgba(245,185,66,0.5);border-radius:999px;background:rgba(245,158,11,0.12)}',
        '.sfd-tga-winner-poster{position:relative;width:100%;aspect-ratio:2/3;border-radius:8px;overflow:hidden;background:#0f172a;cursor:pointer;border:2px solid rgba(245,185,66,0.6);box-shadow:0 6px 22px rgba(245,158,11,0.16),0 0 0 1px rgba(0,0,0,0.35)}',
        '.sfd-tga-winner-poster.not-owned{opacity:0.55;border-color:rgba(255,255,255,0.08);box-shadow:none}',
        '.sfd-tga-winner-poster.not-owned img{filter:grayscale(100%) brightness(0.6)}',
        '.sfd-tga-noms-side-name{font-size:14px;font-weight:800;text-align:center;line-height:1.35;background:linear-gradient(180deg,#ffffff,#c7d2e2);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
        '.sfd-tga-noms-side-own{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}',
        '.sfd-tga-noms-grid{flex:1;min-width:0;align-self:stretch;overflow-y:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:14px;align-content:start;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px;padding:14px}',
        // 提名卡信息行：允许换行 + 加大底部留白 + 头像堆自身也可换行，彻底避免头像被卡片圆角边框裁掉
        '.sfd-tga-noms-grid .sfd-stress-meta{flex-wrap:wrap;row-gap:4px}',
        '.sfd-tga-noms-grid .sfd-stress-info{padding:7px 9px 10px;gap:4px}',
        '.sfd-tga-noms-grid .sfd-stress-owners{flex-wrap:wrap;row-gap:2px}',
        '.sfd-tga-noms-grid .sfd-stress-owners img{width:16px;height:16px}',
        '.sfd-tga-noms-empty{flex:1;align-self:stretch;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px}',
        '@keyframes sfdTgaFade{from{opacity:0}to{opacity:1}}',
        '@keyframes sfdTgaPop{from{opacity:0;transform:scale(0.96) translateY(10px)}to{opacity:1;transform:none}}',
        // 弹窗内获奖者描金标记
        '.sfd-tga-winner-badge{flex:none;padding:2px 7px;border-radius:5px;font-size:9.5px;font-weight:700;color:#fde68a;letter-spacing:0.3px;background:rgba(245,158,11,0.28);border:1px solid rgba(251,191,36,0.55)}',
        '.sfd-tga-nom-winner{border-color:rgba(245,158,11,0.55) !important;box-shadow:0 0 12px rgba(245,158,11,0.22)}',
        // ===== 年度游戏冠军卡（年份视图顶部居中 · 金色 SVG 边框 · 两侧荣誉奖项目录） =====
        '.sfd-tga-champ-wrap{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:10px}',
        '.sfd-tga-champ-honors{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px;justify-content:center}',
        '.sfd-tga-champ-honors.left{align-items:flex-end}',
        '.sfd-tga-champ-honors.right{align-items:flex-start}',
        '.sfd-tga-honor-item{position:relative;max-width:100%;padding:5px 22px;font-size:11.5px;font-weight:700;color:#e7c983;letter-spacing:1.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(90deg,rgba(245,158,11,0.10),rgba(245,158,11,0.02));border:1px solid rgba(245,158,11,0.22);border-radius:2px}',
        '.sfd-tga-honor-item::before{content:"\\25C6";position:absolute;top:50%;font-size:7px;color:#d3a04c;transform:translateY(-50%);line-height:1}',
        '.sfd-tga-champ-honors.left .sfd-tga-honor-item{background:linear-gradient(270deg,rgba(245,158,11,0.10),rgba(245,158,11,0.02))}',
        '.sfd-tga-champ-honors.left .sfd-tga-honor-item::before{right:9px}',
        '.sfd-tga-champ-honors.right .sfd-tga-honor-item::before{left:9px}',
        '.sfd-tga-champ{position:relative;flex:none;width:calc(50% - 4px);min-width:270px;border-radius:11px;overflow:hidden;background:#0f172a;cursor:pointer;transition:transform .15s,box-shadow .2s,opacity .2s;box-shadow:0 0 20px rgba(245,158,11,0.2)}',
        '.sfd-tga-champ:hover{transform:translateY(-2px);box-shadow:0 4px 24px rgba(245,158,11,0.32)}',
        '.sfd-tga-champ.sfd-tga-excl,.sfd-tga-champ.sfd-tga-excl:hover{cursor:default;transform:none;box-shadow:none}',
        '.sfd-tga-champ.not-owned{opacity:0.6}',
        '.sfd-tga-champ.not-owned .sfd-img-wrapper img{filter:grayscale(100%) brightness(0.6)}',
        '.sfd-tga-champ-frame{position:absolute;inset:0;z-index:6;width:100%;height:100%;pointer-events:none}',
        '.sfd-tga-champ .sfd-goty-info{left:13px;right:13px;bottom:11px;gap:9px}',
        '.sfd-tga-champ .sfd-goty-name{font-size:14.5px}',
        '.sfd-tga-champ .sfd-goty-crown.multi svg{width:15px;height:15px}',
        // 时间轴「年度游戏」金色节点
        '.sfd-stress-tl-node.sfd-tl-goty .sfd-stress-tl-dot{width:12px;height:12px;border-color:#f59e0b;background:linear-gradient(135deg,#2a2113,#0f172a);box-shadow:0 0 8px rgba(245,158,11,0.55)}',
        '.sfd-stress-tl-node.sfd-tl-goty:hover .sfd-stress-tl-dot{border-color:#fbbf24;box-shadow:0 0 13px rgba(245,158,11,0.85)}',
        '.sfd-stress-tl-node.sfd-tl-goty.sfd-active .sfd-stress-tl-dot{background:linear-gradient(135deg,#fbbf24,#f59e0b);border-color:#fbbf24;box-shadow:0 0 15px rgba(245,158,11,0.95)}',
        '.sfd-stress-tl-node.sfd-tl-goty .sfd-stress-tl-year{color:#d3a04c}',
        '.sfd-stress-tl-node.sfd-tl-goty:hover .sfd-stress-tl-year{color:#fbbf24}',
        '.sfd-stress-tl-node.sfd-tl-goty.sfd-active .sfd-stress-tl-year{color:#fbbf24;text-shadow:0 0 10px rgba(245,158,11,0.7)}',
        // ===== 年度游戏殿堂（历年 GOTY 冠军卷轴） =====
        '.sfd-goty-hero{position:relative;display:flex;align-items:center;gap:11px;padding:11px 16px;margin:2px 2px 13px;border-radius:10px;background:linear-gradient(90deg,rgba(245,158,11,0.17),rgba(245,158,11,0.03) 55%,rgba(245,158,11,0.1));border:1px solid rgba(245,158,11,0.32);overflow:hidden;flex:none}',
        '.sfd-goty-hero::after{content:"";position:absolute;top:-34px;right:-22px;width:110px;height:110px;border-radius:50%;background:radial-gradient(circle,rgba(251,191,36,0.22),transparent 68%);pointer-events:none}',
        '.sfd-goty-hero-icon{display:flex;color:#fbbf24;filter:drop-shadow(0 0 7px rgba(245,158,11,0.55))}',
        '.sfd-goty-hero-icon svg{width:24px;height:24px}',
        '.sfd-goty-hero-title{font-size:15px;font-weight:800;color:#fbbf24;letter-spacing:1px;text-shadow:0 0 12px rgba(245,158,11,0.4)}',
        '.sfd-goty-hero-sub{font-size:10px;color:#a1854c;letter-spacing:2px;margin-top:2px}',
        '.sfd-goty-hero-count{margin-left:auto;font-size:11px;color:#d3a04c;font-weight:600;white-space:nowrap}',
        '.sfd-goty-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:0 2px 4px}',
        '.sfd-goty-cell{position:relative;min-width:0;border-radius:9px;overflow:hidden;border:1px solid var(--sfd-border);cursor:pointer;background:#0f172a;transition:border-color .2s,box-shadow .2s,transform .15s,opacity .2s}',
        '.sfd-goty-cell:hover{border-color:rgba(245,158,11,0.55);box-shadow:0 0 14px rgba(245,158,11,0.25);transform:translateY(-1px)}',
        '.sfd-goty-cell.sfd-goty-excl,.sfd-goty-cell.sfd-goty-excl:hover{cursor:default;transform:none;box-shadow:none;border-color:var(--sfd-border)}',
        '.sfd-goty-cell.not-owned{opacity:0.55;border-color:rgba(255,255,255,0.06)}',
        '.sfd-goty-cell.not-owned .sfd-img-wrapper img{filter:grayscale(100%) brightness(0.6)}',
        '.sfd-goty-poster{position:relative;aspect-ratio:460/181;background:#0f172a}',
        '.sfd-goty-poster.vertical{aspect-ratio:2/3}',
        '.sfd-goty-poster .sfd-img-wrapper{position:absolute;inset:0;border-radius:0;background:transparent}',
        '.sfd-goty-year-badge{position:absolute;top:6px;left:6px;z-index:4;padding:3px 10px;border-radius:6px;font-size:12px;font-weight:800;color:#1a1206;background:linear-gradient(90deg,#fbbf24,#f59e0b);box-shadow:0 1px 6px rgba(0,0,0,0.5),0 0 9px rgba(245,158,11,0.45);letter-spacing:0.5px}',
        '.sfd-goty-veil{position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(10,14,22,0.04) 42%,rgba(10,14,22,0.88) 100%)}',
        '.sfd-goty-crown{position:absolute;top:8px;right:8px;z-index:3;display:flex;color:#fbbf24;filter:drop-shadow(0 0 6px rgba(245,158,11,0.6))}',
        '.sfd-goty-crown svg{width:19px;height:19px;flex:none}',
        '.sfd-goty-crown.multi{gap:1px;max-width:62%;flex-wrap:wrap;justify-content:flex-end}',
        '.sfd-goty-crown.multi svg{width:12px;height:12px}',
        '.sfd-goty-info{position:absolute;left:11px;right:11px;bottom:9px;z-index:3;display:flex;align-items:center;gap:8px}',
        '.sfd-goty-name{font-size:13px;font-weight:800;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,0.85);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.sfd-goty-tag{flex:none;font-size:10px;font-weight:700;color:#0e0a03;padding:2px 8px;border-radius:5px;background:linear-gradient(90deg,#fbbf24,#f59e0b);box-shadow:0 1px 5px rgba(245,158,11,0.35)}',
        '.sfd-goty-tag.unowned{color:#cbd5e1;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.35);box-shadow:none;font-weight:600}',
        // ===== 封面科技感加载骨架屏 =====
        '.sfd-img-wrapper{position:relative;overflow:hidden;background:linear-gradient(135deg,rgba(15,23,42,0.9),rgba(30,41,59,0.7));border-radius:4px;flex-shrink:0}',
        '.sfd-img-wrapper::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,transparent 0%,rgba(102,192,244,0.08) 50%,transparent 100%);animation:sfd-shimmer 1.6s ease-in-out infinite;pointer-events:none}',
        '.sfd-img-wrapper::after{content:"";position:absolute;top:50%;left:50%;z-index:2;width:28px;height:28px;margin:-14px 0 0 -14px;border:2px solid rgba(102,192,244,0.2);border-top-color:rgba(102,192,244,0.7);border-radius:50%;animation:sfd-spin 0.8s linear infinite;pointer-events:none;opacity:0.6}',
        '.sfd-img-wrapper img{position:relative;z-index:3;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity 0.35s ease}',
        '.sfd-img-wrapper.sfd-img-loaded::before{animation:none;opacity:0;transition:opacity 0.3s ease}',
        '.sfd-img-wrapper.sfd-img-loaded::after{display:none}',
        '.sfd-img-wrapper.sfd-img-loaded img{opacity:1}',
        '.sfd-img-wrapper.sfd-img-broken{background:linear-gradient(135deg,rgba(15,23,42,0.9),rgba(30,41,59,0.7))}',
        '.sfd-img-wrapper.sfd-img-broken::before{animation:none;opacity:0}',
        '.sfd-img-wrapper.sfd-img-broken::after{display:none}',
        '.sfd-img-wrapper.sfd-img-broken img{display:none}',
        '.sfd-img-broken-icon{position:absolute;z-index:4;top:50%;left:50%;transform:translate(-50%,-50%);color:rgba(102,192,244,0.3);pointer-events:none;display:none}',
        '.sfd-img-wrapper.sfd-img-broken .sfd-img-broken-icon{display:block}',
        '.sfd-img-broken-icon svg{width:24px;height:24px}',
        // 小型 wrapper（用于游戏图标 36x36 / 32x32 等）
        '.sfd-img-wrapper.sfd-img-sm::after{width:18px;height:18px;margin:-9px 0 0 -9px;border-width:1.5px}',
        '.sfd-img-broken-icon.sfd-img-broken-sm svg{width:16px;height:16px}',
        // capsule 封面 wrapper
        '.sfd-img-wrapper.sfd-img-cap{width:100%;aspect-ratio:231/87;border-radius:4px;flex-shrink:0}',
        '.sfd-img-wrapper.sfd-img-cap::after{width:32px;height:32px;margin:-16px 0 0 -16px}',
        '.sfd-img-wrapper.sfd-series-ico{width:34px;aspect-ratio:231/87;border-radius:3px}',
        '.sfd-img-wrapper.sfd-series-ico::after{width:12px;height:12px;margin:-6px 0 0 -6px;border-width:1.5px}',
        '.sfd-series-ico .sfd-img-broken-icon svg{width:14px;height:14px}',
        // featured poster 按宽比例贴卡片左缘
        '.sfd-stress-featured-wrap .sfd-img-wrapper{width:190px;aspect-ratio:460/215;flex-shrink:0;border-radius:0}',
        // header 大图 wrapper
        // 通用 shimmer 动画
        '@keyframes sfd-shimmer{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}',
        /* ===== 好友总览合并布局 ===== */
        '.sfd-ov-hero{display:flex;align-items:center;gap:14px;margin-bottom:10px;flex-shrink:0}',
        '.sfd-ov-kpis{display:grid;grid-template-columns:repeat(9,70px);gap:6px;flex:1;min-width:0}',
        '.sfd-ov-kpis .sfd-metric-card{cursor:pointer;padding:5px 6px;min-height:42px;box-sizing:border-box}',
        '.sfd-ov-kpis .sfd-metric-val{font-size:16px}',
        '.sfd-ov-kpis .sfd-metric-lbl{font-size:9px;margin-top:2px}',
        /* Filter Chips */
        '.sfd-ov-sort-btn{font-size:11px;padding:3px 8px;border:1px solid var(--sfd-border);border-radius:6px;background:rgba(255,255,255,0.04);color:#94a3b8;cursor:pointer;transition:var(--sfd-transition);line-height:1.3}',
        '.sfd-ov-sort-btn:hover{color:#e2e8f0;border-color:rgba(102,192,244,0.4)}',
        '.sfd-ov-sort-btn.active{color:#66c0f4;border-color:rgba(102,192,244,0.5);background:rgba(102,192,244,0.1)}',
        '@media(max-width:900px){.sfd-ov-kpis{grid-template-columns:repeat(3,1fr)}.sfd-ov-hero{flex-wrap:wrap}}',
        '.sfd-hb-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-bottom:14px}',
        '.sfd-hb-kpi{background:rgba(15,23,42,0.5);border:1px solid var(--sfd-border);border-radius:10px;padding:10px 12px;min-width:0}',
        '.sfd-hb-kpi .v{font-size:18px;font-weight:700;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-hb-kpi .k{font-size:12px;color:#94a3b8;margin-top:2px}',
        '.sfd-hb-sec{font-size:13px;font-weight:600;color:#94a3b8;margin:4px 0 10px}',
        '.sfd-hb-row{display:grid;grid-template-columns:120px minmax(0,1fr) 110px;align-items:center;gap:8px;margin-bottom:6px}',
        '.sfd-hb-row .lb{font-size:12px;color:#c7d5e0;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-hb-row .bar{height:14px;border-radius:4px;background:rgba(102,192,244,0.08);overflow:hidden}',
        '.sfd-hb-row .bar>div{height:100%;border-radius:4px;min-width:2px}',
        '.sfd-hb-row .num{font-size:12px;color:#94a3b8;white-space:nowrap}',
        '.sfd-hb-trow{display:grid;gap:8px;align-items:center;background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:8px;padding:6px 10px;font-size:12.5px;color:#c7d5e0;margin-bottom:5px}',
        '.sfd-hb-trow .rk{color:#66c0f4;font-weight:700}',
        '.sfd-hb-trow .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:8px;min-width:0}',
        '.sfd-hb-trow .sub{color:#94a3b8}',
        '.sfd-hb-xrow{display:grid;grid-template-columns:30px 34px minmax(0,1fr) 160px 150px 190px;align-items:center;gap:10px;padding:7px 12px;background:rgba(15,23,42,0.4);border:1px solid var(--sfd-border);border-radius:8px;margin-bottom:6px;font-size:13px;color:#c7d5e0}',
        '.sfd-hb-xrow .rk{color:#66c0f4;font-weight:700;text-align:center}',
        '.sfd-hb-xrow .nm{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:#e2e8f0}',
        '.sfd-hb-xrow .pb{color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sfd-hb-xrow .bi{color:#94a3b8;white-space:nowrap}',
        '.sfd-hb-xrow .d{color:#ff9f43;white-space:nowrap;text-align:right;font-weight:600}',
        '.sfd-hb-note{font-size:12px;color:#64748b;margin-top:10px;line-height:1.6}',
    ].join('');

    GM_addStyle(CSS_STYLES);

    const locale = 'zh-CN'; // 固定中文显示

    // ==================== 国家/地区映射 ====================
    const COUNTRY_MAP = {
        CN:'中国',US:'美国',JP:'日本',KR:'韩国',TW:'中国台湾',HK:'中国香港',MO:'中国澳门',
        SG:'新加坡',MY:'马来西亚',TH:'泰国',VN:'越南',ID:'印度尼西亚',PH:'菲律宾',
        IN:'印度',AU:'澳大利亚',NZ:'新西兰',GB:'英国',DE:'德国',FR:'法国',IT:'意大利',
        ES:'西班牙',RU:'俄罗斯',BR:'巴西',CA:'加拿大',MX:'墨西哥',AR:'阿根廷',CL:'智利',
        SE:'瑞典',NO:'挪威',FI:'芬兰',DK:'丹麦',NL:'荷兰',BE:'比利时',AT:'奥地利',
        CH:'瑞士',PL:'波兰',CZ:'捷克',PT:'葡萄牙',GR:'希腊',TR:'土耳其',
        SA:'沙特阿拉伯',AE:'阿联酋',EG:'埃及',ZA:'南非',IL:'以色列',UA:'乌克兰',
        RO:'罗马尼亚',HU:'匈牙利',SK:'斯洛伐克',BG:'保加利亚',HR:'克罗地亚',
        SI:'斯洛文尼亚',LT:'立陶宛',LV:'拉脱维亚',EE:'爱沙尼亚',IE:'爱尔兰',
        IS:'冰岛',LI:'列支敦士登',NE:'尼日尔',MC:'摩纳哥',LU:'卢森堡',MT:'马耳他',CY:'塞浦路斯',XK:'科索沃',VG:'英属维尔京群岛',CW:'库拉索',SS:'南苏丹'
    };

    function getCountryInfo(code) {
        if (!code) return null;
        const uc = String(code).toUpperCase();
        // 只接受恰好的两字母国家码，避免脏数据被当作国家名/码渲染
        if (!/^[A-Z]{2}$/.test(uc)) return { name: '', flag: '' };
        const name = COUNTRY_MAP[uc] || uc;
        // 注意：flag 是本脚本 FLAGS 表自产的可信 SVG，输出时必须经 html: 直接注入、严禁 esc()——
        // esc 会把 SVG 标记转义成可见文本（1.5.1 曾因此昵称旁国旗全部显示为源码乱码）；
        // country_name 虽也来自静态表，esc() 仅作防御，无副作用
        return { name, flag: flagSvg(uc) };
    }

    /* ================================================================
     *  PART 2 · 存储层（IndexedDB / GM 备份镜像 / state / storage）
     * ================================================================ */

    // ===== IndexedDB 持久化层 =====
    // 所有缓存数据存入 IndexedDB（容量大），启动时全量加载到内存
    const IDB_NAME = 'sfd_storage';
    const IDB_STORE = 'kv';
    const IDB_VERSION = 1;
    let _idb = null;
    const _dbCache = {};       // 内存镜像：key(string) -> value(any)

    function _openIDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, IDB_VERSION);
            req.onerror = () => reject(req.error);
            // 版本升级被旧标签页的长连接阻塞时必须 reject：否则启动链 await 永远挂起，脚本假死
            req.onblocked = () => reject(new Error('IndexedDB open blocked'));
            req.onsuccess = () => { _idb = req.result; resolve(_idb); };
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE);
                }
            };
        });
    }

    function _idbPut(key, val) {
        if (!_idb) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const tx = _idb.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(val, key);
            tx.oncomplete = () => resolve();
            // 写入失败时上抛（触发 _dbSet 的警告日志），不再静默丢数据
            tx.onerror = () => reject(tx.error || new Error('IndexedDB 写入失败: ' + key));
            tx.onabort = () => reject(tx.error || new Error('IndexedDB 写入中断: ' + key));
        });
    }

    function _idbDelete(key) {
        if (!_idb) return Promise.resolve();
        return new Promise((resolve) => {
            const tx = _idb.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        });
    }

    // 单事务游标遍历，返回 { key: value } 映射（避免 N+1 查询）
    function _idbLoadAll() {
        if (!_idb) return Promise.resolve({});
        return new Promise((resolve) => {
            const tx = _idb.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).openCursor();
            const result = {};
            req.onsuccess = () => {
                try {
                    const cursor = req.result;
                    if (cursor) {
                        try { result[cursor.key] = cursor.value; }
                        catch (e) { logger.warn('缓存条目读取失败，跳过: ' + cursor.key, e); }
                        cursor.continue();
                    } else {
                        resolve(result);
                    }
                } catch (e) {
                    // 游标异常时返回已加载部分，避免启动挂起
                    resolve(result);
                }
            };
            req.onerror = () => resolve(result);
            tx.onabort = () => resolve(result);
        });
    }

    // 启动时从 IndexedDB 加载所有数据到内存镜像
    async function _loadIDBCache() {
        try {
            await _openIDB();
            const entries = await _idbLoadAll();
            Object.assign(_dbCache, entries);
            console.log(`%c[SFD] IndexedDB 已加载 ${Object.keys(entries).length} 条缓存`, 'color:#66c0f4');
        } catch (e) {
            logger.warn('IndexedDB 加载失败，回退到内存模式', e);
        }
    }

    // 同步读：从内存镜像取
    function _dbGet(key, fallback) {
        const v = _dbCache[key];
        return v === undefined ? fallback : v;
    }

    // 缓存键大小记忆（key -> 字节数）：设置页重渲染时复用，避免大缓存重复 stringify；写入/删除时失效
    const _sizeCache = new Map();

    // 同步写内存 + 异步写 IndexedDB + 关键数据镜像到 GM 扩展存储
    function _dbSet(key, val) {
        _dbCache[key] = val;
        _sizeCache.delete(key);
        _idbPut(key, val).catch(e => logger.warn('IndexedDB 写入失败: ' + key, e));
        _mirrorToGM(key, val);
    }

    function _dbDelete(key) {
        delete _dbCache[key];
        _sizeCache.delete(key);
        _idbDelete(key).catch(() => {});
    }

    // ==================== GM 扩展备份镜像 ====================
    // IndexedDB 属于站点存储，长期不访问可能被浏览器整体逐出（好友/VAC/已删除好友/封面链接同时丢失）；
    // 关键数据同步镜像到油猴扩展存储（独立于站点存储），启动时发现 IndexedDB 缺失则自动回补
    const GM_BK_KEYS = ['sfd_cached_friends_data', 'sfd_cached_own_profile', 'sfd_vac_cache', 'sfd_level_cache', 'sfd_mutual_cache', 'sfd_deleted_friends',  'sfd_wishlist_cache'];
    const GM_BK_PREFIXES = ['sfd_timeline_', 'sfd_zh_capsule_cache'];
    // GM 镜像单条上限 512KB：超过则跳过（IndexedDB 仍保有完整数据，仅放弃该条的扩展备份）
    const GM_BK_MAX_BYTES = 512 * 1024;
    function _gmBkWrite(key, val) {
        try {
            const s = JSON.stringify(val);
            // 大小上限：超大值（如含每款游戏图标URL的时间线）会拖垮油猴 service worker，导致脚本无法注入
            if (s.length > GM_BK_MAX_BYTES) { logger.silent(`GM备份跳过超大条目 ${key} (${Math.round(s.length / 1024)}KB)`); return; }
            GM_setValue('sfd_bk_' + key, s);
        } catch (e) { logger.silent('GM备份写入失败: ' + key, e); }
    }
    function _gmBkRead(key) {
        try { const s = GM_getValue('sfd_bk_' + key, null); return s == null ? null : JSON.parse(s); } catch (e) { return null; }
    }
    function _mirrorToGM(key, val) {
        if (GM_BK_KEYS.includes(key) || GM_BK_PREFIXES.some(p => key.startsWith(p))) _gmBkWrite(key, val);
    }
    function _restoreGMBackup() {
        // 先清理 1.3.11~1.3.13 遗留的超大备份：数 MB 的 GM 值会拖垮油猴 service worker，
        // 导致脚本完全无法注入（面板不显示、无日志、且降级脚本也无法恢复，只能删油猴数据）
        try {
            if (typeof GM_deleteValue === 'function' && typeof GM_listValues === 'function') {
                let cleaned = 0;
                GM_listValues().forEach(gk => {
                    if (!gk.startsWith('sfd_bk_')) return;
                    try {
                        const s = GM_getValue(gk, null);
                        if (typeof s === 'string' && s.length > GM_BK_MAX_BYTES) { GM_deleteValue(gk); cleaned++; }
                    } catch (e) { /* 单条失败继续 */ }
                });
                if (cleaned) console.log(`%c[SFD] 已清理 ${cleaned} 条超大GM备份（修复脚本无法加载问题）`, 'color:#f59e0b');
            }
        } catch (e) { logger.silent('GM超大备份清理失败', e); }
        const restored = [];
        const tryKey = (key) => {
            if (_dbCache[key] !== undefined) return;
            const bk = _gmBkRead(key);
            if (bk !== null && bk !== undefined) { _dbCache[key] = bk; _idbPut(key, bk).catch(() => {}); restored.push(key); }
        };
        GM_BK_KEYS.forEach(tryKey);
        try {
            if (typeof GM_listValues === 'function') {
                GM_listValues().forEach(gk => {
                    if (!gk.startsWith('sfd_bk_')) return;
                    const key = gk.slice(7);
                    if (GM_BK_PREFIXES.some(p => key.startsWith(p))) tryKey(key);
                });
            }
        } catch (e) { logger.silent('GM备份动态键恢复失败', e); }
        if (restored.length) console.log(`%c[SFD] IndexedDB 数据曾被清理，已从扩展备份恢复 ${restored.length} 项（好友/VAC/已删除好友/时间线等）`, 'color:#34d399');
    }

    // 存储大小日志
    async function logStorageSize() {
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const est = await navigator.storage.estimate();
                console.log(`%c[SFD] 存储用量: ${(est.usage / 1024).toFixed(1)} KB / ${(est.quota / 1024 / 1024).toFixed(1)} MB`, 'color:#66c0f4');
            }
        } catch (e) {
            logger.warn('存储统计失败', e);
        }
    }

    // ==================== 状态管理 ====================
    const state = {
        // ===== 好友列表域 =====
        friends: {
            data: [], filtered: [], modalFiltered: [],
            ownProfile: null,
            sortBy: 'days-desc', activeTab: 'overview', isLoading: false, fetchedThisPage: false,
        },
        // ===== 好友总览域 =====
        overview: {
            filter: 'all', search: '', sortBy: 'days-desc',
            page: 1, pageSize: 20, filtered: [],
            deletedFriends: [],
        },
        // ===== UI 通用域 =====
        ui: { disposers: [] },
        // ===== VAC 封禁域 =====
        vac: { banned: 0, devBanned: 0, finished: false, failed: 0, queue: [], checking: false, autoTries: 0 },
        // ===== 家庭组域 =====
        family: {
            info: null, gameList: null, popupSteamid: null,
            activeTab: 'chart', dynamicPage: 1, dynamicPageSize: 5, dynamicSelectedMembers: null,
            playActivity: null, playActivityLoading: false, playActivityFailed: false, chartShowDelisted: false,
        },
        // ===== 游戏库域（精品游戏 / 系列游戏，数据源同家庭组共享库） =====
        gamelib: {
            activeTab: 'stress',
            stressYear: '',            // 精品游戏时间轴当前选中年份（空=默认当前年份）
            humbleYear: '',            // Humble Choice 时间轴当前选中年份（空=默认当前年份）
            tgaYear: '',               // TGA 获奖时间轴当前选中年份（空=默认最新年份）
            // ===== 系列游戏统一界面状态 =====
            activePub: '',             // 当前发行商（左上角面包菜单）
            seriesView: 'waterfall',   // 当前视图 waterfall/grid/table/chart/bars/predict
            seriesSingle: null,        // 分析视图（折扣表格等）的分析对象，null=全部系列（默认）
            seriesAllowMap: {},        // 发行商名 → 该发行商下选中的系列名数组（多选过滤）
            seriesHl: 'owned',         // 高亮模式 all=全部高亮 / owned=已拥有高亮 / unowned=未拥有高亮
            seriesGroupBy: 'year',     // 分组维度 year=按发行年份 / series=按系列
            seriesOrder: 'desc',       // 时间顺序 desc=最新在前 / asc=最早在前
        },
        // ===== 个人游戏库域 =====
        personal: {
            popupEl: null, activeTab: 'overview', tabSeq: 0,
            gamesCache: null, recentCache: null,
            delistedCache: null, delistedTypeFilter: 'all', delistedScope: 'all',
            delistedPage: 1, delistedPageSize: 20,
            licenseHistoryCache: null,
            activityPage: 1, activitySearch: '', activityFilter: 'all',
            licenseMap: null, licenseMapLoading: false,
            coOwnedCount: 0, licenseVerifiedCount: 0,
            licenseMismatchCount: 0, licenseCorrectedCount: 0,
        },
    };

    // 好友索引：steamid → friendData，O(1) 查找替代 O(n) find()
    const _friendsMap = new Map();
    function syncFriendsMap() {
        _friendsMap.clear();
        for (const f of state.friends.data) _friendsMap.set(String(f.steamid), f);
    }

    // 静态 DOM 引用缓存（面板元素，创建后不会销毁）
    const dom = {};
    function cacheDom() {
        const ids = ['sfd-panel-header-info','sfd-fetch-btn','sfd-vac-btn','sfd-level-btn',
            'sfd-mutual-btn','sfd-settings-btn',
            'sfd-content','sfd-panel-progress-wrap','sfd-panel-progress-bar'];
        for (const id of ids) {
            const key = id.replace(/sfd-/g, '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
            dom[key] = document.getElementById(id);
        }
    }

    // 带 TTL 检查的读取（过期条目顺带从镜像/IndexedDB 删除，避免内存镜像只增不减）
    function parseStoredTTL(key, ttl, fallback) {
        const v = _dbGet(key, undefined);
        if (v === undefined) return fallback;
        if (v && Date.now() - (v._ts || v.ts || 0) > ttl) { _dbDelete(key); return fallback; }
        return v;
    }

    // 通用缓存装饰器：统一 "检查缓存 → 获取 → 存储缓存" 模式
    // opts.memKey  - state 属性路径（如 'personal.gamesCache'）
    // opts.dbKey   - IndexedDB 键（可选，启用持久化）
    // opts.ttl     - TTL 毫秒（>0 时配合 dbKey 生效）
    // fetcher      - 纯获取函数，返回 null/undefined 表示失败（不缓存）
    // 在途去重：同一 memKey 的并发调用共享同一个 Promise，避免双击/快速切标签重复拉全量库
    const _withCachePending = new Map();
    function withCache(opts, fetcher) {
        const { memKey, dbKey, ttl = 0 } = opts;
        const parts = memKey.split('.');
        return async (...args) => {
            let obj = state;
            for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
            const prop = parts[parts.length - 1];
            if (obj[prop] != null) return obj[prop];
            if (_withCachePending.has(memKey)) return _withCachePending.get(memKey);
            if (dbKey && ttl > 0) {
                const cached = parseStoredTTL(dbKey, ttl, null);
                if (cached) {
                    obj[prop] = cached.data !== undefined ? cached.data : cached;
                    return obj[prop];
                }
            }
            const p = (async () => {
                const result = await fetcher(...args);
                if (result != null) {
                    obj[prop] = result;
                    if (dbKey) _dbSet(dbKey, { data: result, _ts: Date.now() });
                }
                return result;
            })();
            _withCachePending.set(memKey, p);
            try { return await p; } finally { _withCachePending.delete(memKey); }
        };
    }

    // 缓存失效：丢弃在途请求句柄，避免刷新后立刻复用旧请求的 Promise
    // 不传 memKey 时清空全部在途句柄（内存缓存/IndexedDB 由调用方各自清理）
    function invalidateCache(memKey) {
        if (memKey === undefined || memKey === null) { _withCachePending.clear(); return; }
        _withCachePending.delete(memKey);
    }

    // 在途请求去重：同一 key 的并发调用共享同一个 Promise，完成后移除（结果缓存/重试节奏由调用方自己承担）。
    // 适用于"手写 Pending Map"场景：fetchGameZhName / dashFetchCapsuleFromStore / dashFetchVerticalPosterFromApi 等
    const _dedupePending = new Map();
    function dedupe(key, fetcher) {
        if (_dedupePending.has(key)) return _dedupePending.get(key);
        const p = Promise.resolve().then(fetcher).finally(() => _dedupePending.delete(key));
        _dedupePending.set(key, p);
        return p;
    }

    const storage = {
        getApiKey: () => GM_getValue('sfd_api_key', ''),
        setApiKey: (val) => GM_setValue('sfd_api_key', val),
        getSteamId: () => GM_getValue('sfd_steamid', ''),
        setSteamId: (val) => GM_setValue('sfd_steamid', val),
        getCachedData: () => _dbGet('sfd_cached_friends_data', null),
        setCachedData: (val) => _dbSet('sfd_cached_friends_data', val),
        getCachedOwn: () => _dbGet('sfd_cached_own_profile', null),
        setCachedOwn: (val) => _dbSet('sfd_cached_own_profile', val),
        // VAC/Level/Mutual 统一走 _dbCache，消除 _memCache 冗余层
        getVACCache: () => _dbGet('sfd_vac_cache', {}),
        setVACCache: (val) => _dbSet('sfd_vac_cache', val),
        getLevelCache: () => _dbGet('sfd_level_cache', {}),
        setLevelCache: (val) => _dbSet('sfd_level_cache', val),
        getFamilyCache: () => _dbGet('sfd_family_cache', null),
        setFamilyCache: (val) => _dbSet('sfd_family_cache', val),
        // 商店页桥接缓存（GM 存储，跨 steamcommunity/store 域共享；IndexedDB 不跨域）
        getFamilyBridge: () => GM_getValue('sfd_family_bridge', null),
        setFamilyBridge: (val) => GM_setValue('sfd_family_bridge', val),
        getWishlistCache: () => _dbGet('sfd_wishlist_cache', null),
        setWishlistCache: (val) => _dbSet('sfd_wishlist_cache', val),
        // 同步删除 GM 备份镜像：sfd_wishlist_cache 在 GM_BK_KEYS 中，只删 IndexedDB 会被 _restoreGMBackup 复活
        delWishlistCache: () => { _dbDelete('sfd_wishlist_cache'); try { GM_deleteValue('sfd_bk_sfd_wishlist_cache'); } catch (e) { /* GM_deleteValue 不可用时忽略 */ } },
        getFamilyPlayActivityCache: () => _dbGet('sfd_family_play_activity', null),
        setFamilyPlayActivityCache: (val) => _dbSet('sfd_family_play_activity', val),
        getMutualCache: () => _dbGet('sfd_mutual_cache', {}),
        setMutualCache: (val) => _dbSet('sfd_mutual_cache', val),
        // 入库动态时间线：累积所有检查记录，写入时裁剪到最新 500 条防止无限增长
        // sfd_timeline_<sid> -> { latestAppIds:[], gameInfo:{}, records:[{ts, type, newAppIds?, totalGames}] }（按时间正序，最新在末尾）
        getTimeline: (sid) => _dbGet(`sfd_timeline_${sid}`, null),
        setTimeline: (sid, val) => {
            const MAX_TIMELINE_RECORDS = 500;
            if (val && Array.isArray(val.records) && val.records.length > MAX_TIMELINE_RECORDS) {
                val.records = val.records.slice(-MAX_TIMELINE_RECORDS);
            }
            _dbSet(`sfd_timeline_${sid}`, val);
        },
        // 已删除好友：累积记录从好友列表中消失的好友 { [steamid]: { ...lastKnownData, _deletedAt } }
        getDeletedFriends: () => _dbGet('sfd_deleted_friends', {}),
        setDeletedFriends: (val) => _dbSet('sfd_deleted_friends', val),
        // 按好友单独存储完整游戏库（IndexedDB 无单条大小限制），与好友单个窗口共用同一存储
        getOwnedGameCache: (sid) => _dbGet(`sfd_og_${sid}`, null),
        setOwnedGameCache: (sid, val) => _dbSet(`sfd_og_${sid}`, val),
        // 摘要缓存（只存game_count/totalMinutes，体积小，用于批量判断哪些好友已缓存）
        getOwnedGamesSummary: () => _dbGet('sfd_og_summary', {}),
        setOwnedGamesSummary: (val) => _dbSet('sfd_og_summary', val),
        getRecentCache: () => parseStoredTTL('sfd_recent_cache', RECENT_TTL, null),
        setRecentCache: (val) => _dbSet('sfd_recent_cache', val),
        // 游戏中文名缓存：{ appid: { name: '中文名', ts: timestamp } }
        getGameNameCache: () => _dbGet('sfd_game_name_cache', {}),
        setGameNameCache: (val) => _dbSet('sfd_game_name_cache', val),
        // 预购游戏网页检测结果缓存：{ appid: { result: 'self'|'family'|false, ts: timestamp } }
        getStressDetectCache: () => _dbGet('sfd_stress_detect_cache', null),
        setStressDetectCache: (val) => _dbSet('sfd_stress_detect_cache', val)
    };

    /* ================================================================
     *  PART 3 · 通用工具与 UI 组件工厂
     * ================================================================ */

    // ==================== HTML 转义 ====================
    const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    // ==================== DOM 辅助构建函数 `h` ====================
    const BOOL_ATTRS = new Set(['disabled', 'checked', 'selected', 'readonly', 'required', 'hidden', 'multiple', 'autofocus', 'open']);
    function h(tag, props = {}, children = []) {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(props)) {
            if (v == null) continue;
            if (k === 'style' && typeof v === 'object') {
                const entries = Object.entries(v);

                for (const [sk, sv] of entries) {
                    if (sk.startsWith('--')) el.style.setProperty(sk, sv);
                    else { el.style[sk] = sv; }
                }
            } else if (k === 'dataset') {
                Object.assign(el.dataset, v);
            } else if (k.startsWith('on') && typeof v === 'function') {
                el.addEventListener(k.slice(2).toLowerCase(), v);
            } else if (k === 'text') {
                el.textContent = v;
            } else if (k === 'html') {
                el.innerHTML = v;
            } else if (BOOL_ATTRS.has(k)) {
                v ? el.setAttribute(k, '') : el.removeAttribute(k);
            } else {
                el.setAttribute(k, v);
            }
        }
        for (const c of children) {
            if (c == null || c === false) continue;
            el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        }
        return el;
    }

    // 公共内联样式（多模块共享，避免重复字面量；h() 只读取不修改，可安全复用引用）
    const STYLE_FILL_SCROLL = { flex: '1', overflowY: 'auto', minHeight: '0' };
    const STYLE_FOOT_RIGHT = { flexShrink: '0', display: 'flex', justifyContent: 'flex-end' };

    // ==================== 进度条辅助函数 ====================
    let _progressHideTimer = null;
    function showProgressBar() {
        // 取消待执行的隐藏任务，避免上一次请求的延迟隐藏掐掉本次进度
        if (_progressHideTimer) { clearTimeout(_progressHideTimer); _progressHideTimer = null; }
        const wrap = dom.panelProgressWrap;
        const bar = dom.panelProgressBar;
        if (wrap) wrap.style.display = '';
        if (bar) bar.style.width = '0%';
        return bar;
    }
    function hideProgressBar() {
        const wrap = dom.panelProgressWrap;
        const bar = dom.panelProgressBar;
        if (bar) bar.style.width = '100%';
        if (_progressHideTimer) clearTimeout(_progressHideTimer);
        _progressHideTimer = setTimeout(() => {
            _progressHideTimer = null;
            if (wrap) wrap.style.display = 'none'; if (bar) bar.style.width = '0%';
        }, 400);
    }
    function setProgressPercent(bar, percent) {
        if (bar) bar.style.width = Math.min(100, Math.round(percent)) + '%';
    }

    // ==================== 统一指标卡片工厂函数 ====================
    // 创建统一的指标卡片，替代原有的 5 套独立卡片样式
    function createMetricCard(opts) {
        // value: 数值文本 | label: 标签文本 | iconSvg: SVG图标(row布局用)
        // accent: 主题色 | layout: 'compact'|'label'|'row' | active: 激活态 | dataset: data-*属性 | onClick: 点击回调
        const { value, label, iconSvg, accent, layout = 'compact', active = false, dataset, onClick, id } = opts;
        const cls = 'sfd-metric-card sfd-metric-' + layout + (active ? ' active' : '');
        const style = accent ? { '--metric-accent': accent } : {};
        const props = { class: cls, style, onClick };
        if (dataset) props.dataset = dataset;
        const children = [];
        if (layout === 'row' && iconSvg) {
            children.push(h('div', {
                class: 'sfd-metric-icon',
                style: accent ? { background: accent + '26', color: accent } : {},
                html: iconSvg
            }));
        }
        const valProps = { class: 'sfd-metric-val', style: accent ? { color: accent } : {}, text: value };
        if (id) valProps.id = id;
        const bodyChildren = [
            h('div', valProps),
            h('div', { class: 'sfd-metric-lbl', text: label })
        ];
        if (layout === 'row') {
            children.push(h('div', { class: 'sfd-metric-body' }, bodyChildren));
        } else {
            children.push(...bodyChildren);
        }
        return h('div', props, children);
    }

    // ==================== 通用辅助函数 ====================
    function filterFriendsByQuery(list, query, includeSteamId = false) {
        if (!query) return list;
        const q = query.toLowerCase();
        return list.filter(f =>
            (f.personaname && f.personaname.toLowerCase().includes(q)) ||
            (f.country_name && f.country_name.toLowerCase().includes(q)) ||
            (f.loccountrycode && f.loccountrycode.toLowerCase().includes(q)) ||
            (includeSteamId && f.steamid && f.steamid.includes(q))
        );
    }

    // 在线/游戏中的单一真相源：好友筛选、chip 计数与 KPI 必须共用，避免同一份数据出现两个口径
    function isInGame(f) { return !!(f && f.personastate > 0 && f.gameextrainfo); }
    function isOnline(f) { return !!(f && f.personastate > 0); }
    // 新好友判定：缺失 friend_since（friend_days 为 null）时不算新好友，筛选与 KPI 共用
    function isNewFriend(f) { return !!f && f.friend_days != null && f.friend_days < 30; }

    function createPagination(page, totalPages, onPageChange, small) {
        const btnCls = 'sfd-btn sfd-btn-sm sfd-btn-ghost';
        const btnStyle = small ? { fontSize: '11px', padding: '2px 6px', minWidth: '22px', lineHeight: '1' } : {};
        const prevBtn = h('button', { class: btnCls, style: btnStyle, text: '◀', disabled: page <= 1, onClick: () => { onPageChange(page - 1); } });
        const inputStyle = small ? { width: '32px', textAlign: 'center', fontSize: '11px', padding: '1px 2px', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--sfd-border)', borderRadius: '4px', color: 'var(--sfd-text-primary)', outline: 'none' } : { width: '42px', textAlign: 'center', fontSize: '12px', padding: '2px 4px', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--sfd-border)', borderRadius: '4px', color: 'var(--sfd-text-primary)', outline: 'none' };
        const pageInput = h('input', { type: 'number', class: 'sfd-pg-input', value: String(page), min: '1', max: String(totalPages), style: inputStyle, onChange: (e) => {
            let p = parseInt(e.target.value, 10);
            if (isNaN(p) || p < 1) p = 1;
            if (p > totalPages) p = totalPages;
            e.target.value = String(p);
            if (p !== page) onPageChange(p);
        } });
        const slashSpan = h('span', { style: { fontSize: small ? '11px' : '12px', color: 'var(--sfd-text-secondary)' }, text: `/${totalPages}` });
        const nextBtn = h('button', { class: btnCls, style: btnStyle, text: '▶', disabled: page >= totalPages, onClick: () => { onPageChange(page + 1); } });
        return h('div', { class: 'sfd-pagination', style: { display: 'flex', alignItems: 'center', gap: small ? '2px' : '8px', padding: '0' } }, [prevBtn, pageInput, slashSpan, nextBtn]);
    }

    function createCloseBtn(onClick) {
        return h('button', { class: 'sfd-header-btn sfd-header-btn-close', html: ICONS.close, onClick });
    }

    function createRefreshBtn(onClick, title, cls) {
        return h('button', { class: cls || 'sfd-family-refresh', html: ICONS.refresh, title: title || ('刷新数据'), onClick });
    }

    // 加载动画构建器（统一 7 处重复的 loading 元素创建）
    function createLoadingEl(text, color = '#a29bfe', cls = 'sfd-activity-loading', extraStyle) {
        return h('div', { class: cls, style: extraStyle }, [
            h('div', { html: ICONS.refresh, style: { animation: 'sfd-spin 1s linear infinite', color } }),
            h('div', { text })
        ]);
    }

    // ==================== 统一弹窗工厂 ====================
    // 消除 showFamilyPopup / showPersonalLibrary / showGameCompare /
    // showContributionOverview / showGameListPopup 中重复的 DOM 创建与事件绑定
    // 弹窗注册表：id -> close 函数，供 createModal 重建同 id 弹窗时关闭旧实例
    const _modalRegistry = new Map();

    function createModal(opts) {
        const {
            id, cls = 'sfd-family-popup', headerCls = 'sfd-family-header',
            titleHtml, headerContent, headerActions = [],
            width, height, zIndex = 504,
            persistent = false, showProgress = false,
            exclusions = [], onClose, scrollSelector, bodyStyle = {},
            noOutsideClick = false, maximizable = false,
            progressId, progressBarId, contentId, bodyCls = 'sfd-family-content'
        } = opts;

        // 非持久模式：关闭已有同 id 弹窗（调用 close 而非直接 remove，确保 cleanup 执行）
        if (!persistent && _modalRegistry.has(id)) {
            const prevClose = _modalRegistry.get(id);
            if (prevClose) prevClose();
        }

        // 创建容器
        // 持久模式：不加 sfd-show（由调用方控制显隐），不设 inline 样式（由 CSS 类控制）
        // 非持久模式：加 sfd-show，用 cssText 设 inline 样式覆盖 CSS !important
        const overlay = h('div', { id, class: persistent ? cls : `${cls} sfd-show` });
        if (!persistent) {
            const styleParts = ['position:fixed', 'inset:0', 'margin:auto', 'flex-direction:column', 'overflow:hidden'];
            styleParts.push('width:' + (width || (POPUP_W + 'px')));
            styleParts.push('height:' + (height || (POPUP_H + 'px')));
            styleParts.push('max-width:96vw', 'max-height:92vh');
            styleParts.push('z-index:' + zIndex);
            overlay.style.cssText = styleParts.join(';');
        }

        // 关闭逻辑
        const close = () => {
            if (persistent) {
                overlay.classList.remove('sfd-show');
            } else {
                overlay.remove();
                cleanup();
            }
            if (onClose) onClose();
        };

        // 注册到弹窗注册表（重建同 id 弹窗时先关旧实例，确保 cleanup/onClose 执行）
        _modalRegistry.set(id, close);

        // 标题栏
        const headerInner = headerContent || h('h3', { html: titleHtml || '' });
        const allActions = [...headerActions];
        if (maximizable) {
            const maxBtn = h('button', { class: 'sfd-header-btn', html: ICONS.expand, title: '展开', onClick: () => {
                const expanded = overlay.dataset.expanded === '1';
                if (!expanded) {
                    // 按内容自然尺寸展开：宽度消除表格横向滚动条，高度消除纵向滚动条（均以视口为上限，不铺满窗口）
                    const bodyEl = overlay.querySelector('.sfd-series-body');
                    if (bodyEl && bodyEl.scrollWidth > bodyEl.clientWidth) {
                        const targetW = Math.min(bodyEl.scrollWidth + 30, Math.round(window.innerWidth * 0.96));
                        overlay.style.setProperty('width', targetW + 'px', 'important');
                    }
                    if (bodyEl && bodyEl.scrollHeight > bodyEl.clientHeight) {
                        const headerEl = overlay.querySelector('.sfd-family-header');
                        const needH = (headerEl ? headerEl.offsetHeight : 0) + bodyEl.scrollHeight + 6;
                        const targetH = Math.min(needH, Math.round(window.innerHeight * 0.96));
                        overlay.style.setProperty('height', targetH + 'px', 'important');
                    }
                    overlay.dataset.expanded = '1';
                } else {
                    overlay.style.removeProperty('width');
                    overlay.style.removeProperty('height');
                    overlay.dataset.expanded = '';
                }
                const isExp = overlay.dataset.expanded === '1';
                maxBtn.innerHTML = isExp ? ICONS.minimize : ICONS.expand;
                maxBtn.title = isExp ? ('收起') : ('展开');
            } });
            allActions.push(maxBtn);
        }
        allActions.push(createCloseBtn(close));
        const header = h('div', { class: headerCls }, [
            headerInner,
            h('div', { class: 'sfd-family-header-actions' }, allActions)
        ]);
        overlay.appendChild(header);

        // 可选进度条
        let progressEl = null, progressBarEl = null;
        if (showProgress) {
            progressBarEl = h('div', { class: 'sfd-family-progress-bar', id: progressBarId || `${id}-progress-bar` });
            progressEl = h('div', { class: 'sfd-family-progress', id: progressId || `${id}-progress` }, [progressBarEl]);
            overlay.appendChild(progressEl);
        }

        // 内容区
        const body = h('div', { class: bodyCls, id: contentId || `${id}-content`, style: bodyStyle });
        overlay.appendChild(body);
        document.body.appendChild(overlay);

        // 外部点击关闭
        const outsideClick = noOutsideClick ? null : (e) => {
            if (!overlay.classList.contains('sfd-show')) return;
            if (overlay.contains(e.target)) return;
            for (const sel of exclusions) {
                if (typeof sel === 'string' && e.target.closest(sel)) return;
                if (sel instanceof Node && sel.contains(e.target)) return;
            }
            close();
        };
        if (outsideClick) document.addEventListener('mousedown', outsideClick, true);

        // 清理
        const cleanup = () => {
            if (outsideClick) document.removeEventListener('mousedown', outsideClick, true);
            _modalRegistry.delete(id);
        };
        if (persistent) state.ui.disposers.push(cleanup);

        // 滚轮拦截
        if (scrollSelector) bindScrollOverride(overlay, scrollSelector);

        return { overlay, header, body, progressEl, progressBarEl, close, destroy: cleanup };
    }

    // ==================== 工具函数 ====================
    function gmFetch(url, timeout = 20000) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET', url, timeout,
                // 必须校验状态码：429/403/5xx 的错误体不能当成功数据下发
                onload(resp) {
                    if (resp.status >= 200 && resp.status < 300) resolve(resp.responseText);
                    else reject(new Error('HTTP ' + resp.status));
                },
                onerror(err) { reject(err); },
                ontimeout() { reject(new Error('timeout')); }
            });
        });
    }
    function requestSteamAPI(url, timeout = 15000) {
        // 复用 gmFetch 状态码校验；并发池依赖错误 message 中的 "429" 识别限流并降速（HTTP 状态码保留在 message 中）
        return gmFetch(url, timeout).then(t => JSON.parse(t));
    }
    // gmFetch JSON 版：解析失败按 rejection 处理（远程 JSON 数据源共用）
    function gmFetchJson(url, timeout = 20000) {
        return gmFetch(url, timeout).then(t => JSON.parse(t));
    }
    // gmFetch Blob 版：TGA 商店海报白底检测用（GM 请求绕过图片 CDN 的 CORS 限制，canvas 才可读像素）
    function gmFetchBlob(url, timeout = 20000) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET', url, timeout, responseType: 'blob',
                onload(resp) {
                    if (resp.status >= 200 && resp.status < 300 && resp.response) resolve(resp.response);
                    else reject(new Error('HTTP ' + resp.status));
                },
                onerror(err) { reject(err); },
                ontimeout() { reject(new Error('timeout')); }
            });
        });
    }
    // 饼图扇区弧形 path（家庭组贡献饼图与月度入库饼图共用）
    function pieSlicePath(cx, cy, r, startAngle, angle) {
        const x1 = cx + r * Math.cos(startAngle), y1 = cy + r * Math.sin(startAngle);
        const endAngle = startAngle + angle;
        const x2 = cx + r * Math.cos(endAngle), y2 = cy + r * Math.sin(endAngle);
        const largeArc = angle > Math.PI ? 1 : 0;
        return `M${cx},${cy} L${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${largeArc},1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`;
    }
    // SVG 水平网格线 + Y 轴刻度文本（柱状图 / 堆叠柱状图 / 增长曲线共用）
    function svgGridLines({ left, right, top, bottom, count, maxValue, lineStroke = 'rgba(255,255,255,0.07)', dasharray = '', textDx = -6, textFill = '#8a9ba8', fontSize = 10, fontFamily = '' }) {
        let out = '';
        for (let i = 0; i <= count; i++) {
            const v = Math.round(maxValue / count * i);
            const y = bottom - (bottom - top) * i / count;
            out += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="${lineStroke}"${dasharray ? ` stroke-dasharray="${dasharray}"` : ''}/><text x="${left + textDx}" y="${y + 4}" text-anchor="end" fill="${textFill}" font-size="${fontSize}"${fontFamily ? ` font-family="${fontFamily}"` : ''}>${v}</text>`;
        }
        return out;
    }

    // ==================== 游戏名称与通用工具（中文名缓存 / 日期 / 状态文本 / toast / logger） ====================
    let _gameNameCache = storage.getGameNameCache(); // 内存缓存；IndexedDB/GM 备份载入后在启动链中重新快照，防止空对象覆盖持久化缓存

    // 获取游戏中文名（异步，返回 Promise；在途去重走通用 dedupe）
    function fetchGameZhName(appid) {
        const id = String(appid);
        const cached = _gameNameCache[id];
        if (cached && cached.name && Date.now() - (cached.ts || 0) < NAME_CACHE_TTL) {
            return Promise.resolve(cached.name);
        }
        return dedupe('gamename:' + id, () => SteamAPI.getAppDetails(id).then(json => {
            const d = json && json[id];
            let name = '';
            if (d && d.success && d.data && d.data.name) name = d.data.name;
            if (name) {
                _gameNameCache[id] = { name, ts: Date.now() };
                storage.setGameNameCache(_gameNameCache);
            }
            return name;
        }).catch(() => ''));
    }

    // 异步加载中文名并更新 DOM 元素
    function loadGameZhName(el, appid, originalName) {
        if (!el || !appid) return;
        // 名称已是中文（如愿望单 l=schinese 直接返回），无需再请求
        if (originalName && /[\u4e00-\u9fff]/.test(originalName)) return;
        fetchGameZhName(appid).then(zhName => {
            if (zhName && zhName !== originalName) {
                el.textContent = zhName;
                el.title = `${zhName} (${originalName})`;
            }
        });
    }

    // 确保本人 steamid 可用：优先已保存/可靠来源识别，桥接缓存（商店页同步时写入）次之，
    // DOM 第一个好友块在排序/过滤视图下可能是任意好友，仅作最后回退
    function ensureFamilyPopupSteamid() {
        if (!state.family.popupSteamid) {
            const bridge = storage.getFamilyBridge();
            state.family.popupSteamid = storage.getSteamId()
                || (bridge && bridge.steamid)
                || detectCurrentSteamId();
            if (!state.family.popupSteamid) {
                const ownBlock = document.querySelector('.friend_block_v2[data-steamid]');
                if (ownBlock) state.family.popupSteamid = ownBlock.dataset.steamid;
            }
        }
        return state.family.popupSteamid;
    }

    function detectCurrentSteamId() {
        if (typeof unsafeWindow !== 'undefined' && unsafeWindow.g_steamID) return unsafeWindow.g_steamID;
        const match = document.documentElement.innerHTML.match(/g_steamID\s*=\s*"(\d{17})"/);
        return match ? match[1] : '';
    }

    const DateUtils = {
        fromUnix(ts) { return ts ? new Date(ts * 1000) : null; },
        fromMs(ms) { return ms ? new Date(ms) : null; },
        format(ts) {
            if (!ts) return '-';
            return new Date(ts * 1000).toLocaleDateString('zh-CN');
        },
        formatTimestamp(ts) {
            if (!ts) return '-';
            const d = new Date(ts * 1000);
            const pad = n => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        },
        formatMs(msTs) {
            if (!msTs) return '未知';
            const d = new Date(msTs);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            const ss = String(d.getSeconds()).padStart(2, '0');
            return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
        },
        relative(ts) {
            if (!ts) return '-';
            const diff = Math.floor(Date.now() / 1000 - ts);
            if (diff < SECONDS_PER_MINUTE) return '刚刚';
            if (diff < SECONDS_PER_HOUR) return `${Math.floor(diff / SECONDS_PER_MINUTE)}分钟前`;
            if (diff < SECONDS_PER_DAY) return `${Math.floor(diff / SECONDS_PER_HOUR)}小时前`;
            if (diff < SECONDS_PER_MONTH) return `${Math.floor(diff / SECONDS_PER_DAY)}天前`;
            return DateUtils.format(ts);
        },
        lastPlayed(ts) {
            if (!ts) return '';
            const diff = Date.now() / 1000 - ts;
            if (diff < SECONDS_PER_DAY) return '今天';
            if (diff < SECONDS_PER_MONTH) return Math.floor(diff / SECONDS_PER_DAY) + '天前';
            if (diff < SECONDS_PER_YEAR) return Math.floor(diff / SECONDS_PER_MONTH) + '月前';
            return Math.floor(diff / SECONDS_PER_YEAR) + '年前';
        },
        duration(minutes) {
            if (!minutes || minutes <= 0) return '-';
            const h = Math.floor(minutes / 60);
            const m = minutes % 60;
            if (h > 0) return `${h}小时${m > 0 ? m + '分' : ''}`;
            return `${m}分钟`;
        },
        durationShort(minutes) {
            if (!minutes || minutes === 0) return '0小时';
            const hours = Math.floor(minutes / 60);
            return `${hours}小时`;
        },
        daysSince(ts) {
            // 无 friend_since 时返回 null（而非 0），避免被当成"今天加入"混入新好友口径
            if (!ts) return { days: null, text: '-' };
            const diff = Math.max(0, Math.floor((Date.now() / 1000 - ts) / SECONDS_PER_DAY));
            return { days: diff, text: `${diff}天` };
        }
    };

    // 好友天数阶梯色：30 天内红（新朋友），此后每满 365 天升一阶（灰蓝→绿→蓝→紫→金）
    function getDaysClass(days) {
        if (days == null) return '';
        if (days < 30) return 'd0';
        return 'd' + Math.min(5, 1 + Math.floor(days / 365));
    }

    function getPersonaStateText(stateNum) {
        const states = ['离线', '在线', '忙碌', '离开', '离开', '交易中', '想要游戏'];
        return states[stateNum] || '离线';
    }

    function getPersonaStateClass(pstate, hasGame) {
        if (hasGame) return 'in-game';
        if (pstate > 0) return 'online';
        return 'offline';
    }

    const toast = {
        _el: null,
        _hideTimer: null,
        _clearTimer: null,
        _show(msg, type) {
            let el = this._el || document.getElementById('sfd-toast-box');
            if (!el) { el = h('div', { class: 'sfd-toast', id: 'sfd-toast-box' }); document.body.appendChild(el); this._el = el; }
            // 复用单例元素时先取消上一条的隐藏/清空定时器，否则连续弹第二条会被第一条的定时器提前隐藏
            if (this._hideTimer) { clearTimeout(this._hideTimer); this._hideTimer = null; }
            if (this._clearTimer) { clearTimeout(this._clearTimer); this._clearTimer = null; }
            el.textContent = msg;
            el.className = 'sfd-toast' + (type ? ' sfd-toast-' + type : '');
            requestAnimationFrame(() => el.classList.add('sfd-toast-show'));
            this._hideTimer = setTimeout(() => {
                el.classList.remove('sfd-toast-show');
                this._clearTimer = setTimeout(() => { if (el && !el.classList.contains('sfd-toast-show')) el.textContent = ''; }, TOAST_FADE_MS);
            }, TOAST_DURATION);
        },
        success(msg) { this._show(msg, 'success'); },
        error(msg) { this._show(msg, 'error'); },
        warning(msg) { this._show(msg, 'warning'); },
        info(msg) { this._show(msg, 'info'); }
    };

    // 统一错误处理策略：
    // - error: 致命错误，console.error + toast 提示用户
    // - warn:   可恢复错误，console.warn 记录但不打断流程
    // - silent: 预期可能失败的尝试（回退逻辑、可选数据），console.debug 记录
    const logger = {
        error(msg, err) { console.error('[SFD] ' + msg, err || ''); toast.error(msg); },
        warn(msg, err) { console.warn('[SFD] ' + msg, err || ''); },
        silent(msg, err) { console.debug('[SFD] [silent] ' + msg, err || ''); }
    };

    /* ================================================================
     *  PART 4 · 数据服务层（Steam API / 家庭组 / 好友数据 / 个人库数据获取）
     * ================================================================ */

    // ==================== protobuf 编解码工具（字段定义来自 SteamKit 官方 proto） ====================

    // ==================== protobuf 编解码工具（字段定义来自 SteamKit 官方 proto） ====================
    const PB = {
        _varint(val) {
            const out = []; let x = BigInt(val);
            do { let b = Number(x & 0x7Fn); x >>= 7n; if (x > 0n) b |= 0x80; out.push(b); } while (x > 0n);
            return out;
        },
        _tag(n, wt) { return this._varint((n << 3) | wt); },
        varint(n, v) { return [...this._tag(n, 0), ...this._varint(v)]; },
        fixed64(n, v) {
            const out = [...this._tag(n, 1)]; let x = BigInt(v);
            for (let i = 0; i < 8; i++) { out.push(Number(x & 0xffn)); x >>= 8n; }
            return out;
        },
        str(n, s) { const bytes = Array.from(new TextEncoder().encode(String(s))); return [...this._tag(n, 2), ...this._varint(bytes.length), ...bytes]; },
        msg(n, bytes) { return [...this._tag(n, 2), ...this._varint(bytes.length), ...bytes]; }
    };
    // 通用 protobuf 解码（对齐 SteamDB um.js）：varint→number、fixed64→十进制字符串（steamid 超 2^53）、
    // 长度界定字段保留字节由调用方二次解码；截断/越界/非法 wire type 一律抛错，绝不让坏响应静默产出错误数据污染缓存
    function pbDecode(buf) {
        const out = {};
        let i = 0;
        const readVarint = () => {
            let x = 0n, shift = 0n;
            while (true) {
                if (i >= buf.length) throw new Error('Truncated protobuf');
                const b = buf[i++];
                x |= BigInt(b & 0x7f) << shift;
                if (!(b & 0x80)) break;
                shift += 7n;
            }
            return x;
        };
        const safe = (x) => (x <= 9007199254740991n ? Number(x) : x.toString());
        while (i < buf.length) {
            const key = readVarint();
            const n = Number(key >> 3n), wt = Number(key & 7n);
            if (n === 0) throw new Error('Invalid protobuf field 0');
            if (wt === 0) (out[n] = out[n] || []).push(safe(readVarint()));
            else if (wt === 1) {
                if (i + 8 > buf.length) throw new Error('Truncated protobuf');
                let x = 0n;
                for (let k = 7; k >= 0; k--) x = (x << 8n) | BigInt(buf[i + k]);
                i += 8;
                (out[n] = out[n] || []).push(safe(x));
            }
            else if (wt === 2) {
                const len = Number(readVarint());
                if (i + len > buf.length) throw new Error('Truncated protobuf');
                (out[n] = out[n] || []).push(buf.slice(i, i + len));
                i += len;
            }
            else if (wt === 5) {
                if (i + 4 > buf.length) throw new Error('Truncated protobuf');
                i += 4;
            }
            else throw new Error('Unsupported protobuf wire type ' + wt);
        }
        return out;
    }
    const pbStr = (v) => { try { return new TextDecoder().decode(v); } catch (e) { return ''; } };
    // 解码 FamilyGroupMember {1: steamid(fixed64), 2: role, 3: time_joined, 4: cooldown_seconds_remaining}
    const pbFamilyMembers = (list) => (list || []).map(sub => {
        const m = pbDecode(sub);
        return { steamid: String(m[1] ? m[1][0] : ''), role: m[2] ? m[2][0] : 0, time_joined: m[3] ? m[3][0] : 0, cooldown_seconds_remaining: m[4] ? m[4][0] : 0 };
    });
    // 解码 GetFamilyGroup_Response {1: name, 2: members[], 4: free_spots, 5: country, 6: slot_cooldown_remaining_seconds}
    const pbFamilyGroup = (r) => ({
        name: r[1] ? pbStr(r[1][0]) : '',
        members: pbFamilyMembers(r[2]),
        free_spots: r[4] ? r[4][0] : 0,
        country: r[5] ? pbStr(r[5][0]) : '',
        slot_cooldown_remaining_seconds: r[6] ? r[6][0] : 0
    });

    // ==================== 商店页桥接：同源 /um/ 同步家庭数据（Steam 官方现行方案） ====================
    // /um/ 网关要求商店同源上下文：请求必须携带浏览器自动附加的 sec-fetch-site: same-origin，
    // GM_xmlhttpRequest 伪造不了该元数据（跨源请求一律被风控 403）。
    // 方案：脚本同时运行于商店页，用页面原生 fetch（相对路径 + same-origin 凭证）调用 /um/，
    // 解析后写入 GM 桥接缓存（GM 存储跨域共享）；好友页轮询读取。参考 scriptcat 7267 同款修复。
    const FAMILY_BRIDGE_TTL = 6 * 60 * 60 * 1000; // 桥接数据有效期 6h（对齐 SteamDB 家庭库缓存 TTL：家庭组变化低频，减少 /um/ 请求频率防风控）
    const _IS_STORE_PAGE = location.hostname === 'store.steampowered.com';

    // /um/ 同源调用（学习 SteamDB 扩展 v4.38 方案，commit 4e0e71a）：
    // 1. 必须在 store 页同源上下文 fetch（foreign origin 401），credentials 带登录 Cookie，无需 webapi_token（Valve 已移除页面 token）
    // 2. 校验响应头 X-eresult === '1'：Valve 对会话过期等场景会返回 HTTP 200 + HTML 错误页（"<!DOCTYPE"），不校验会把 HTML 当 protobuf 解出乱码
    // 3. ArrayBuffer 先复制再解码：Firefox content script 下响应是包装过的 buffer，直接 String.fromCharCode 可能拿到错位数据
    function umPageFetch(path, requestBytes) {
        // 分块 base64：String.fromCharCode.apply 参数上限约 65k，GetPlayerLinkDetails 多成员时防御性分块
        let binary = '';
        for (let i = 0; i < requestBytes.length; i += 8192) {
            binary += String.fromCharCode.apply(null, requestBytes.slice(i, i + 8192));
        }
        const url = path + '?input_protobuf_encoded=' + encodeURIComponent(btoa(binary));
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : 0; // 超时兜底：避免 _boot 永远 pending、不写失败退避
        return fetch(url, { credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined }).then(r => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            // 严格校验（SteamDB 同款）：/um/ 端点稳定返回 X-eresult 头，缺失/非 1 都视为失败
            if (r.headers.get('X-eresult') !== '1') throw new Error('EResult ' + r.headers.get('X-eresult') + '（会话可能过期，请重新登录 Steam）');
            return r.arrayBuffer();
        }).then(buf => {
            const wrapped = new Uint8Array(buf, 0, buf.byteLength);
            // HTML 魔数防御：首字节 '<'(0x3C) 说明拿到的是错误页而非 protobuf
            if (wrapped.length && wrapped[0] === 0x3C) throw new Error('响应为 HTML 错误页而非 protobuf（<!DOCTYPE）');
            // 逐字节复制进本地数组（SteamDB 同款）：Firefox content script 的包装 buffer 上
            // 调 DataView/subarray/slice 会抛 "Permission denied to access property constructor"
            const bytes = new Uint8Array(wrapped.length);
            for (let i = 0; i < wrapped.length; i++) bytes[i] = wrapped[i];
            return bytes;
        }).catch(e => {
            if (e && e.name === 'AbortError') throw new Error('请求超时（15s）');
            throw e;
        }).finally(() => { if (timer) clearTimeout(timer); });
    }

    function steamIdFromCookie() {
        const m = (document.cookie || '').match(/steamLoginSecure=(\d{17})/);
        return m ? m[1] : '';
    }

    // 家庭组同步握手：优先复用已打开的商店页，无响应时后台打开并自动关闭
    const BRIDGE_REQ_KEY = 'sfd_bridge_request';
    const BRIDGE_ACK_KEY = 'sfd_bridge_ack';
    const BRIDGE_STORE_URL = 'https://store.steampowered.com/account/familymanagement?sfd_sync=1';

    // 仅关闭好友页拉起的同步标签，不影响手动打开的家庭管理页
    function closeBridgeTabIfSynced() {
        setTimeout(() => {
            try { if (window.opener && !window.opener.closed) window.close(); } catch (e) { /* 忽略 */ }
        }, 500);
    }

    function makeBridgeNonce() {
        return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    }

    function getBridgeTimestamp() {
        return (storage.getFamilyBridge() || {}).timestamp || 0;
    }

    let _bridgeStoreBusy = false;
    let _bridgeLastNonce = '';
    async function handleBridgeRequest(req) {
        if (!req || !req.nonce || req.nonce === _bridgeLastNonce || _bridgeStoreBusy) return;
        _bridgeStoreBusy = true;
        _bridgeLastNonce = req.nonce;
        try {
            const before = getBridgeTimestamp();
            await runStoreFamilyBridge(true);
            try { GM_setValue(BRIDGE_ACK_KEY, { nonce: req.nonce, ok: getBridgeTimestamp() > before, timestamp: Date.now() }); } catch (e) { /* 忽略 */ }
        } catch (e) {
            try { GM_setValue(BRIDGE_ACK_KEY, { nonce: req.nonce, ok: false, timestamp: Date.now() }); } catch (e2) { /* 忽略 */ }
        } finally {
            _bridgeStoreBusy = false;
        }
    }

    function watchBridgeRequestsOnStore() {
        try {
            if (typeof GM_addValueChangeListener === 'function') {
                GM_addValueChangeListener(BRIDGE_REQ_KEY, (name, oldVal, newVal) => {
                    if (newVal && newVal.nonce) handleBridgeRequest(newVal);
                });
            }
        } catch (e) { /* 忽略 */ }
        setInterval(() => {
            try {
                const req = GM_getValue(BRIDGE_REQ_KEY, null);
                if (req && req.nonce) handleBridgeRequest(req);
            } catch (e) { /* 忽略 */ }
        }, 3000);
    }

    function syncFamilyViaStore() {
        return new Promise((resolve) => {
            const before = getBridgeTimestamp();
            const nonce = makeBridgeNonce();
            let done = false;
            let tab = null;
            let pollTimer = null;
            let fallbackTimer = null;
            let timeoutTimer = null;
            const finish = (ok) => {
                if (done) return;
                done = true;
                if (pollTimer) clearInterval(pollTimer);
                if (fallbackTimer) clearTimeout(fallbackTimer);
                if (timeoutTimer) clearTimeout(timeoutTimer);
                if (tab) {
                    try { if (typeof tab.close === 'function') tab.close(); else if (!tab.closed) tab.close(); } catch (e) { /* 忽略 */ }
                }
                try { GM_deleteValue(BRIDGE_REQ_KEY); } catch (e) { /* 忽略 */ }
                resolve(ok);
            };
            const check = () => {
                const b = storage.getFamilyBridge();
                if (b && (b.timestamp || 0) > before) { finish(true); return true; }
                const ack = GM_getValue(BRIDGE_ACK_KEY, null);
                if (ack && ack.nonce === nonce) { finish(!!ack.ok); return true; }
                return false;
            };
            try { GM_setValue(BRIDGE_REQ_KEY, { nonce, timestamp: Date.now() }); } catch (e) { /* 忽略 */ }
            pollTimer = setInterval(check, 800);
            fallbackTimer = setTimeout(() => {
                if (done || check()) return;
                try {
                    if (typeof GM_openInTab === 'function') {
                        tab = GM_openInTab(BRIDGE_STORE_URL, { active: false, insert: true, setParent: true });
                    } else {
                        tab = window.open(BRIDGE_STORE_URL, '_blank');
                    }
                } catch (e) {
                    tab = null;
                }
                if (!tab) logger.warn('[SFD] 未能自动打开商店页（浏览器拦截），请手动访问 store.steampowered.com/account/familymanagement 完成同步');
            }, 4000);
            timeoutTimer = setTimeout(() => { if (!check()) finish(false); }, 30000);
        });
    }

    let _bridgeSyncInFlight = null;
    function runStoreFamilyBridge(force) {
        if (_bridgeSyncInFlight) return _bridgeSyncInFlight;
        _bridgeSyncInFlight = _runStoreFamilyBridge(force).finally(() => { _bridgeSyncInFlight = null; });
        return _bridgeSyncInFlight;
    }
    async function _runStoreFamilyBridge(force) {
        try {
            const prev = GM_getValue('sfd_family_bridge', null);
            if (!force && prev && prev.timestamp && Date.now() - prev.timestamp < FAMILY_BRIDGE_TTL) return;
            // 失败退避：30 分钟内失败过则不再自动重试（手动刷新 force 不受影响），避免每次逛商店页都打失败请求
            if (!force) {
                const lastFail = GM_getValue('sfd_family_bridge_fail', 0);
                if (lastFail && Date.now() - lastFail < 30 * 60 * 1000) return;
            }
            const sid = storage.getSteamId() || steamIdFromCookie();
            if (!sid || !/^\d{17}$/.test(sid)) { console.warn('[SFD][桥接] 无法确定 SteamID，跳过同步'); return; }
            // GetFamilyGroupForUser {1: steamid(varint), 2: include_family_group_response} → {1: groupid, 8: family_group}
            const buf = await umPageFetch('/um/FamilyGroups/GetFamilyGroupForUser/',
                [...PB.varint(1, BigInt(sid)), ...PB.varint(2, 1)]);
            const r = pbDecode(buf);
            // 响应自校验（SteamDB family.js 同款思路）：关键字段全缺说明拿到异常响应，抛错而不是误标"无家庭组"
            if (!r[1] && !r[2] && !r[8]) throw new Error('GetFamilyGroupForUser 空响应');
            if (!r[1] || (r[2] && r[2][0] === 1)) {
                GM_setValue('sfd_family_bridge', { noFamily: true, timestamp: Date.now() });
                try { GM_deleteValue('sfd_family_bridge_fail'); } catch (e) { /* 忽略 */ }
                console.log('[SFD][桥接] 当前账号未加入家庭组');
                closeBridgeTabIfSynced();
                return;
            }
            const gid = String(r[1][0]);
            const fg = pbFamilyGroup(pbDecode(r[8][0])); // {name, members[{steamid,role,time_joined}], slot_cooldown_remaining_seconds}
            // 成员昵称：/um/Player/GetPlayerLinkDetails {1: steamids[](varint)} → accounts[].public_data{1: steamid, 10: persona_name}
            const nameMap = {};
            try {
                let req = [];
                fg.members.forEach(m => { if (m.steamid) req = req.concat(PB.varint(1, BigInt(m.steamid))); });
                if (req.length) {
                    const buf2 = await umPageFetch('/um/Player/GetPlayerLinkDetails/', req);
                    const r2 = pbDecode(buf2);
                    (r2[1] || []).forEach(sub => {
                        const acc = pbDecode(sub);
                        if (acc[1] && acc[1][0]) {
                            const p = pbDecode(acc[1][0]);
                            if (p[1] && p[10]) nameMap[String(p[1][0])] = pbStr(p[10][0]);
                        }
                    });
                }
            } catch (e) { console.warn('[SFD][桥接] 成员昵称获取失败', e); }
            const familyInfo = {
                family_groupid: gid,
                family_name: fg.name || 'Steam Family',
                family_member: fg.members.map(m => ({
                    steamid: m.steamid,
                    userName: nameMap[m.steamid] || 'ID:' + m.steamid.slice(-4),
                    avatar: '',
                    role: m.role,
                    time_joined: m.time_joined || 0,
                    cooldown_remaining: fg.slot_cooldown_remaining_seconds || 0
                })),
                steamIdtoName: nameMap,
                steamIdtoAvatar: {}
            };
            // GetSharedLibraryApps {1: family_groupid(fixed64), 2: include_own}
            //   → SharedApp{1: appid, 2: owners, 6: name, 9: icon, 10: exclude_reason, 11: rt_time_acquired, 14: app_type}
            // 对齐 SteamDB v4.38：gid 传 0（服务器按登录会话判定家庭组，避免 gid 类型问题）。
            // 不传 include_excluded/include_non_games：这两类条目在下方都会被丢弃（exclude_reason≠0 / app_type≠1），少传少解析
            const buf3 = await umPageFetch('/um/FamilyGroups/GetSharedLibraryApps/',
                [...PB.fixed64(1, 0n), ...PB.varint(2, 1)]);
            const r3 = pbDecode(buf3);
            // 响应自校验（SteamDB："Is Steam okay?"）：field 2 = owner_steamid 必在，缺失说明响应异常
            if (!r3[2]) throw new Error('GetSharedLibraryApps 响应缺少 owner_steamid');
            const gameList = [], gameInfo = {};
            // 仅保留游戏（app_type=14，默认 1=k_EAppTypeGame；include_non_games 会带入工具/软件等非游戏条目）
            (r3[1] || []).forEach(sub => {
                const a = pbDecode(sub);
                const appid = a[1] ? a[1][0] : 0;
                if (!appid || (a[10] ? a[10][0] : 0) !== 0 || (a[14] ? a[14][0] : 1) !== 1) return;
                gameList.push(appid);
                gameInfo[appid] = {
                    name: a[6] ? pbStr(a[6][0]) : '',
                    owners: (a[2] || []).map(String),
                    time: a[11] ? a[11][0] : 0,
                    icon_hash: a[9] ? pbStr(a[9][0]) : ''
                };
            });
            gameList.sort((x, y) => (gameInfo[y].time || 0) - (gameInfo[x].time || 0));
            GM_setValue('sfd_family_bridge', {
                timestamp: Date.now(), steamid: sid,
                familyInfo,
                familyGameList: { GameList: gameList, GameInfo: gameInfo }
            });
            try { GM_deleteValue('sfd_family_bridge_fail'); } catch (e) { /* 忽略 */ } // 成功即清失败退避时间戳
            console.log('%c[SFD][桥接] 家庭数据已同步（成员 ' + familyInfo.family_member.length + ' · 游戏 ' + gameList.length + '）', 'color:#34d399');
            // 由好友页刷新拉起的同步标签：数据落库后自动关闭（手动打开的页面 window.opener 为空，保留不动）
            closeBridgeTabIfSynced();
        } catch (e) {
            GM_setValue('sfd_family_bridge_fail', Date.now()); // 失败退避时间戳
            console.warn('[SFD][桥接] 家庭数据同步失败', e);
        }
    }

    // 商店「家庭管理」页注入入口：家庭组 / 游戏库按钮（复用好友页弹窗组件，数据来自桥接缓存）
    function injectFamilyPageToolbar(sid) {
        if (document.querySelector('[data-sfd-page-entry]')) return;
        const mk = (icon, title, bg, onClick) => {
            const b = document.createElement('button');
            b.setAttribute('data-sfd-page-entry', '1');
            b.className = 'sfd-family-refresh'; // 尺寸沿用好友页图标按钮基类，仅覆盖高亮配色
            b.innerHTML = icon;
            b.title = title;
            b.style.cssText = `margin-left:12px;vertical-align:middle;border:none;background:${bg};color:#fff;cursor:pointer;box-shadow:0 2px 8px ${bg}66;`;
            b.addEventListener('mouseenter', () => { b.style.boxShadow = `0 3px 12px ${bg}99`; });
            b.addEventListener('mouseleave', () => { b.style.boxShadow = `0 2px 8px ${bg}66`; });
            b.addEventListener('click', onClick);
            return b;
        };
        const btnFamily = mk(ICONS.family, '家庭组', '#3b82f6', () => {
            try { showFamilyPopup(sid); } catch (e) { console.warn('[SFD][桥接] 打开家庭组窗口失败', e); }
        });
        const btnGamelib = mk(ICONS.game, '游戏库', '#10b981', () => {
            try { showGameLibraryPopup(); } catch (e) { console.warn('[SFD][桥接] 打开游戏库窗口失败', e); }
        });
        // 注入到「家庭管理」标题行（account_header_line 为 Steam 稳定类名；哈希类会随构建变化不能用）
        const header = document.querySelector('[data-featuretarget="family-management"] .account_header_line')
            || document.querySelector('.account_header_line');
        if (header) {
            header.appendChild(btnFamily);
            header.appendChild(btnGamelib);
        } else {
            // 找不到标题行时回退为右下角浮动按钮
            const bar = document.createElement('div');
            bar.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:99999;display:flex;gap:10px;';
            bar.appendChild(btnFamily);
            bar.appendChild(btnGamelib);
            document.body.appendChild(bar);
        }
    }

    // ==================== 统一 Steam API 层 ====================
    const SteamAPI = {
        // 基础请求：使用 API Key
        async _req(endpoint, query = '', timeout = 15000) {
            const apiKey = storage.getApiKey();
            if (!apiKey) throw new Error('No API key');
            const url = `https://api.steampowered.com${endpoint}?key=${apiKey}${query ? '&' + query : ''}`;
            return requestSteamAPI(url, timeout);
        },
        // 家庭组接口已迁移至商店页桥接通道；本层仅保留 API key 鉴权的传统接口
        // （access_token 已被 Steam 从全部页面移除，令牌获取链已随之删除）

        // --- ISteamUser ---
        getSummary: (steamids) => SteamAPI._req('/ISteamUser/GetPlayerSummaries/v2/', `steamids=${Array.isArray(steamids) ? steamids.join(',') : steamids}`),
        getVAC: (steamids) => SteamAPI._req('/ISteamUser/GetPlayerBans/v1/', `steamids=${Array.isArray(steamids) ? steamids.join(',') : steamids}`),
        getFriends: (steamid) => SteamAPI._req('/ISteamUser/GetFriendList/v1/', `steamid=${steamid}&relationship=friend`),
        getFriendsLegacy: (steamid, timeout = 12000) => SteamAPI._req('/ISteamUser/GetFriendList/v0001/', `steamid=${steamid}&relationship=friend&format=json`, timeout),

        // --- IPlayerService ---
        getLevel: (steamid) => SteamAPI._req('/IPlayerService/GetSteamLevel/v1/', `steamid=${steamid}`),
        getOwnedGamesLegacy: (steamid, timeout = 25000) => SteamAPI._req('/IPlayerService/GetOwnedGames/v0001/', `steamid=${steamid}&include_appinfo=1&include_played_free_games=1&format=json`, timeout),
        getRecentGames: (steamid, timeout = 12000) => SteamAPI._req('/IPlayerService/GetRecentlyPlayedGames/v1/', `steamid=${steamid}&count=0`, timeout),
        getRecentGamesLegacy: (steamid, timeout = 12000) => SteamAPI._req('/IPlayerService/GetRecentlyPlayedGames/v0001/', `steamid=${steamid}&format=json`, timeout),
        // --- IFamilyGroupsService ---
        // 家庭组接口已迁移至商店页桥接通道（见 runStoreFamilyBridge），好友页直接读取 GM 桥接缓存

        // --- Store API ---
        getAppDetails: (appid) => requestSteamAPI(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=schinese`, 10000),
    };

    // ==================== 家庭组数据获取与缓存（拉取 / 进度刷新 / 头像兜底） ====================
    // 用 GetPlayerSummaries（API Key）补齐家庭成员头像与昵称（PlayerLinkDetails 失败时的兜底）
    async function backfillFamilyAvatars(famAvatarMap, nameMap, members) {
        if (!storage.getApiKey()) return false;
        // 调用方（ensureFamilyAvatars）已把「昵称缺失（占位 ID:xxxx）」纳入待修复集合，
        // 但此处若只按头像条件二次过滤，「头像正常但昵称缺失」的成员永远进不了更新集合，
        // 占位名会被 setFamilyCache 持续持久化。故二次过滤必须同时考虑昵称条件。
        const missing = members.filter(m => {
            if (!m.steamid) return false;
            const av = famAvatarMap[m.steamid];
            const nm = nameMap[m.steamid];
            const avatarMissing = !av || String(av).startsWith('data:image/svg+xml');
            const nameMissing = !nm || String(nm).trim() === '' || String(nm).startsWith('ID:');
            return avatarMissing || nameMissing;
        });
        if (!missing.length) return false;
        try {
            const data = await SteamAPI.getSummary(missing.map(m => m.steamid));
            const players = (data && data.response && data.response.players) || [];
            players.forEach(p => {
                if (p.avatarfull) famAvatarMap[p.steamid] = p.avatarfull;
                if (p.personaname) nameMap[p.steamid] = p.personaname;
            });
            return true;
        } catch (e) {
            logger.silent('家庭成员头像补齐失败', e);
            return false;
        }
    }

    async function fetchFamilyInfo(force) {
        // 家庭组数据由商店页桥接同步：/um/ 网关要求商店同源上下文（sec-fetch-site 无法伪造，
        // 好友页跨源 GM 请求被 Steam 风控 403），商店页运行同脚本完成同步后写入 GM 桥接缓存
        let bridge = storage.getFamilyBridge();
        const age = bridge ? Date.now() - (bridge.timestamp || 0) : Infinity;
        const needsSync = force
            || !bridge
            || (!bridge.noFamily && bridge.familyInfo === undefined)
            || (bridge.noFamily && age > FAMILY_BRIDGE_TTL);
        if (needsSync) {
            if (_IS_STORE_PAGE) {
                await runStoreFamilyBridge(true); // 已在商店页：直接同步，不再开新标签
            } else {
                await syncFamilyViaStore();
            }
            bridge = storage.getFamilyBridge();
        }
        if (!bridge) return null;
        if (bridge.noFamily) return 'NO_FAMILY';
        return bridge.familyInfo || null;
    }

    async function fetchFamilyGameList(familyGroupId) {
        const bridge = storage.getFamilyBridge();
        if (bridge && bridge.familyGameList) return bridge.familyGameList;
        return null;
    }

    // 带顶部进度条的家庭组刷新（家庭组窗口 / 游戏库窗口共用；通过 opts 指定进度条与重渲染目标）
    async function refreshFamilyWithProgress(opts) {
        const progressId = (opts && opts.progressId) || 'sfd-family-progress';
        const progressBarId = (opts && opts.progressBarId) || 'sfd-family-progress-bar';
        const rerender = (opts && opts.rerender) || renderFamilyPopup;
        const manual = !!(opts && opts.manual); // 手动刷新：允许拉起商店页同步家庭数据；后台自动刷新不打扰用户
        const progEl = document.getElementById(progressId);
        const barEl = document.getElementById(progressBarId);
        // 重置状态（无进度条降级分支与主路径共用同一段，避免两处不一致导致"刷新"只刷一半）
        const resetFamilyState = () => {
            state.family.playActivity = null;
            _stressGamesCache = null;
            _stressLoadFailed = false;
            _stressStoreOwnedCache.clear();
            _stressDetectDBLoaded = false; // 重置后下次检测会从 IndexedDB 重新加载缓存
            _personalAppIdSet = null;
            _stressForceNetwork = true;
            state.family.playActivityLoading = false;
            state.family.playActivityFailed = false; // 手动刷新后允许游玩动态自动重试
            state.family.dynamicPage = 1;
        };
        if (!progEl || !barEl) {
            // 降级：无进度条直接刷新
            resetFamilyState();
            loadFamilyData(state.family.popupSteamid, true).then(ok => { if (ok === true) rerender(); });
            return;
        }
        const setBar = (pct, cls) => {
            barEl.className = 'sfd-family-progress-bar' + (cls ? ' ' + cls : '');
            barEl.style.width = pct + '%';
        };
        // 重置 + 激活
        progEl.classList.add('active');
        setBar(8, '');
        resetFamilyState();
        // 阶段1/2：家庭组与游戏库均来自商店页桥接缓存（缺失时由 fetchFamilyInfo 拉起商店页同步）
        setBar(20, '');
        setBar(45, '');
        let familyInfo;
        try {
            familyInfo = await fetchFamilyInfo(manual);
        } catch (e) { familyInfo = null; }
        if (!familyInfo || familyInfo === 'NO_FAMILY') {
            setBar(100, 'err'); setTimeout(() => { progEl.classList.remove('active'); setBar(0, ''); }, 1500);
            throw new Error('No family info');
        }
        // 阶段3：获取共享游戏库
        setBar(75, '');
        let gameList;
        try {
            gameList = await fetchFamilyGameList(familyInfo.family_groupid);
        } catch (e) { gameList = null; }
        if (gameList) {
            state.family.info = familyInfo;
            state.family.gameList = gameList;
            storage.setFamilyCache({ steamid: state.family.popupSteamid, familyInfo, familyGameList: gameList, timestamp: Date.now() });
            setBar(100, 'done');
            setTimeout(() => { progEl.classList.remove('active'); setBar(0, ''); }, 800);
            rerender();
            ensureFamilyAvatars().catch(() => {}); // 桥接数据不带头像/可能带占位昵称：key 补齐后自动重渲染（入库动态头像堆叠依赖）
        } else {
            setBar(100, 'err');
            setTimeout(() => { progEl.classList.remove('active'); setBar(0, ''); }, 1500);
            throw new Error('No game list');
        }
    }

    async function loadFamilyData(steamid, forceRefresh = false) {
        // 检查缓存（有数据就用，不设过期时间，因为每次打开都会后台刷新）
        if (!forceRefresh) {
            const cached = storage.getFamilyCache();
            if (cached && cached.steamid === steamid && cached.familyInfo && cached.familyGameList) {
                state.family.info = cached.familyInfo;
                state.family.gameList = cached.familyGameList;
                return true;
            }
        }
        // 家庭组数据走 UM 网关（Cookie 鉴权），无需 token 预检
        try {
            const familyInfo = await fetchFamilyInfo(forceRefresh);
            if (familyInfo === 'NO_FAMILY') {
                // 无家庭组：明确清空，避免调用方把上一次缓存当作本次结果
                state.family.info = null;
                state.family.gameList = null;
                return null;
            }
            if (!familyInfo) return false;
            state.family.info = familyInfo;
            const gameList = await fetchFamilyGameList(familyInfo.family_groupid);
            if (gameList) {
                state.family.gameList = gameList;
                // 缓存
                storage.setFamilyCache({
                    steamid,
                    familyInfo,
                    familyGameList: gameList,
                    timestamp: Date.now()
                });
                return true;
            }
        } catch (e) {
            logger.error('加载家庭组数据失败', e);
        }
        return false;
    }

    // 修复缓存中的占位头像/占位名（PlayerLinkDetails 曾失败时留下的默认剪影），补齐后持久化并重渲染
    async function ensureFamilyAvatars() {
        const fi = state.family.info;
        if (!fi || !fi.family_member || !fi.family_member.length) return;
        const need = fi.family_member.filter(m => m.steamid && (
            !m.avatar || m.avatar.startsWith('data:image/svg+xml') || !m.userName || m.userName.startsWith('ID:')
        ));
        if (!need.length) return;
        const avatarMap = { ...(fi.steamIdtoAvatar || {}) };
        const nameMap = { ...(fi.steamIdtoName || {}) };
        const ok = await backfillFamilyAvatars(avatarMap, nameMap, need);
        if (!ok) return;
        fi.steamIdtoAvatar = avatarMap;
        fi.steamIdtoName = nameMap;
        fi.family_member.forEach(m => {
            if (avatarMap[m.steamid]) m.avatar = avatarMap[m.steamid];
            if (nameMap[m.steamid]) m.userName = nameMap[m.steamid];
        });
        const cached = storage.getFamilyCache();
        if (cached && cached.steamid === state.family.popupSteamid) {
            storage.setFamilyCache({ ...cached, familyInfo: fi, timestamp: cached.timestamp || Date.now() });
        }
        // 回写 GM 桥接缓存：头像/昵称一次补齐后好友页与商店页共用，避免每次会话重复调 key
        const bridge = storage.getFamilyBridge();
        if (bridge && bridge.familyInfo && bridge.familyInfo.family_groupid === fi.family_groupid) {
            storage.setFamilyBridge({ ...bridge, familyInfo: fi });
        }
        if (familyPopupEl && familyPopupEl.classList.contains('sfd-show') && document.getElementById('sfd-family-content')) {
            renderFamilyPopup();
        }
        if (gamelibPopupEl && gamelibPopupEl.classList.contains('sfd-show') && document.getElementById('sfd-gamelib-content')) {
            renderGameLibraryPopup();
        }
    }

    // 在新窗口打开 Steam 商店页面
    function openStorePage(appid) {
        if (!appid) return;
        const url = `https://store.steampowered.com/app/${appid}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    // 公共：宽海报贴边缩略图（sfd-fam-dyn-thumb 容器 + 467x181 header 加载链），全脚本统一入口
    // opts: { onclick } 自定义点击回调；{ style } img 附加样式；默认点击进商店页，{ noClick } 纯展示
    function buildWidePosterThumb(appid, opts) {
        const o = opts || {};
        const attrs = { loading: 'lazy' };
        if (o.onclick !== undefined) attrs.onclick = o.onclick;
        else if (!o.noClick) attrs.onclick = () => openStorePage(appid);
        if (o.style !== undefined) attrs.style = o.style;
        const t = h('div', { class: 'sfd-fam-dyn-thumb' });
        t.appendChild(dashLoadWidePosterImg(h('img', attrs), appid));
        return t;
    }

    // ==================== VAC 检查系统 ====================

    // VAC 状态徽章（返回 DOM 元素）
    function getVACShieldEl(f) {
        const hasVAC = !!f.vac_banned, hasDev = !!(f.vac_game_bans > 0);
        let icon, title;
        if (hasVAC && hasDev) { icon = ICONS.shieldBothBan; title = `VAC Banned - ${f.vac_days_since_last_ban}天, 开发者封禁 x${f.vac_game_bans}`; }
        else if (hasVAC) { icon = ICONS.shieldRed; title = `VAC Banned - ${f.vac_days_since_last_ban}天`; }
        else if (hasDev) { icon = ICONS.shieldDevBan; title = `开发者封禁 x${f.vac_game_bans}`; }
        else { icon = ICONS.shieldGreen; title = 'Clean'; }
        return h('span', { class: 'sfd-vac-shield-panel', html: icon, title });
    }

    function getVACShieldPageEl(vacBanned, daysSinceLastBan, gameBans) {
        const hasVAC = !!vacBanned;
        const hasDev = !!(gameBans && gameBans > 0);
        if (hasVAC && hasDev) {
            const daysText = daysSinceLastBan ? '{n}天'.replace('{n}', daysSinceLastBan) : '';
            const devItem = h('span', { class: 'sfd-shield-item', html: ICONS.shieldDevBan });
            devItem.appendChild(h('span', { class: 'sfd-dev-ban-count', text: String(gameBans) }));
            return h('span', { class: 'sfd-vac-shield-page banned-both' }, [
                daysText ? h('span', { class: 'sfd-vac-days', text: daysText }) : null,
                h('span', { class: 'sfd-shield-item', html: ICONS.shieldRed }),
                devItem
            ]);
        }
        if (hasDev) {
            const devItem = h('span', { class: 'sfd-shield-item', html: ICONS.shieldDevBan });
            devItem.appendChild(h('span', { class: 'sfd-dev-ban-count', text: String(gameBans) }));
            return h('span', { class: 'sfd-vac-shield-page banned-dev' }, [devItem]);
        }
        if (hasVAC) {
            const daysText = daysSinceLastBan ? '{n}天'.replace('{n}', daysSinceLastBan) : '';
            const el = h('span', { class: 'sfd-vac-shield-page banned', html: ICONS.shieldRed });
            if (daysText) el.insertBefore(h('span', { class: 'sfd-vac-days', text: daysText }), el.firstChild);
            return el;
        }
        return h('span', { class: 'sfd-vac-shield-page clean', html: ICONS.shieldGreen });
    }

    function renderVACShieldOnPage(friendEl, vacBanned, daysSinceLastBan, gameBans) {
        if (!friendEl) return;
        friendEl.style.position = 'relative';
        const oldShield = friendEl.querySelector('.sfd-vac-shield-page');
        if (oldShield) oldShield.remove();
        friendEl.appendChild(getVACShieldPageEl(vacBanned, daysSinceLastBan, gameBans));
    }

    function syncVacToFriendData(fd, vacInfo) {
        if (!fd || !vacInfo) return;
        fd.vac_banned = vacInfo.VACBanned;
        fd.vac_days_since_last_ban = vacInfo.DaysSinceLastBan || 0;
        fd.vac_number_of_bans = vacInfo.NumberOfVACBans || 0;
        fd.vac_game_bans = vacInfo.NumberOfGameBans || 0;
    }

    // VAC 批处理合批：vacSetStatus 由每个玩家的网络回调逐个调用，
    // 逐个 querySelector('.friend_block_v2[data-steamid=...]') 是全文档扫描、逐个 updateVACStatus 又重建状态栏 → 整批 O(N²)。
    // 累积到一次 RENDER_THROTTLE_MS 尾沿节流里合批执行；同一玩家多次写入以最后一次为准（最后一次写入获胜）。
    let _vacDomFlushTimer = null;
    const _vacDomPending = new Map(); // steamid -> { banned, days, gameBans }
    function _vacQueueDomUpdate(steamid, banned, days, gameBans) {
        _vacDomPending.set(String(steamid), { banned, days, gameBans });
        if (_vacDomFlushTimer) return;
        _vacDomFlushTimer = setTimeout(() => { _vacDomFlushTimer = null; _vacFlushDomUpdates(); }, RENDER_THROTTLE_MS);
    }
    function _vacFlushDomUpdates() {
        if (_vacDomFlushTimer) { clearTimeout(_vacDomFlushTimer); _vacDomFlushTimer = null; }
        if (_vacDomPending.size) {
            const pending = Array.from(_vacDomPending.entries());
            _vacDomPending.clear();
            for (const [sid, v] of pending) {
                const c = document.querySelector(`.friend_block_v2[data-steamid="${sid}"]`);
                if (c) renderVACShieldOnPage(c, v.banned, v.days, v.gameBans);
            }
        }
        updateVACStatus();
    }

    function vacSetStatus(steamid, data) {
        if (data.error) return;
        const playerData = data.players && data.players[0];
        if (!playerData) return;
        // 统计与缓存不依赖 DOM：搜索过滤/懒加载下好友块可能不在页面中，结果不能因此丢弃
        if (playerData.VACBanned) state.vac.banned++;
        if (playerData.NumberOfGameBans > 0) state.vac.devBanned++;
        const vacInfo = { VACBanned: playerData.VACBanned, DaysSinceLastBan: playerData.DaysSinceLastBan || 0, NumberOfVACBans: playerData.NumberOfVACBans || 0, NumberOfGameBans: playerData.NumberOfGameBans || 0, timestamp: Date.now() };
        // 只更新内存缓存，批处理结束后统一持久化（避免每个玩家都写一次 IndexedDB）
        const cache = storage.getVACCache();
        cache[steamid] = vacInfo;
        const fd = _friendsMap.get(String(steamid));
        if (fd) syncVacToFriendData(fd, vacInfo);
        // 页面盾牌仅在好友块当前可见时渲染；合批执行，避免每人都做一次全文档查询 + 状态栏重建
        _vacQueueDomUpdate(steamid, playerData.VACBanned, playerData.DaysSinceLastBan, playerData.NumberOfGameBans);
    }

    function updateVACStatus() {
        const el = document.getElementById('sfd-vac-status');
        if (!el) return;
        if (state.vac.finished) {
            const parts = [];
            if (state.vac.banned > 0) parts.push('VAC封禁 <b>{n}</b>人'.replace('{n}', state.vac.banned));
            if (state.vac.devBanned > 0) parts.push('开发者封禁 <b>{n}</b>人'.replace('{n}', state.vac.devBanned));
            // 限流/网络导致的失败数需要告知用户，避免把"无封禁"误当成全部结果
            if (state.vac.failed > 0) parts.push(('⚠ {n}人查询失败').replace('{n}', state.vac.failed));
            el.innerHTML = parts.length ? parts.join(' · ') : '🛡️ 无封禁';
        } else {
            const cnt = state.vac.banned + state.vac.devBanned;
            el.innerHTML = cnt === 0 ? 'VAC检查中...' : 'VAC检查中...' + ' (' + cnt + ')';
        }
    }

    function startVACCheck(forceAll) {
        const apiKey = storage.getApiKey();
        if (!apiKey) return;
        state.vac.checking = true;
        const friends = document.querySelectorAll('.friend_block_v2[data-steamid]');
        // 增量补查沿用缓存已统计的封禁数（loadVACFromCache 先行统计），全量重查才清零重算
        if (forceAll) { state.vac.banned = 0; state.vac.devBanned = 0; }
        state.vac.finished = false; state.vac.failed = 0; state.vac.queue = [];

        if (forceAll) {
            for (const f of friends) state.vac.queue.push(f.dataset.steamid);
        } else {
            const cache = storage.getVACCache();
            for (const f of friends) { if (!cache[f.dataset.steamid]) state.vac.queue.push(f.dataset.steamid); }
        }

        document.querySelectorAll('.sfd-vac-shield-page').forEach(s => s.remove());

        if (state.vac.queue.length === 0) {
            state.vac.checking = false;
            loadVACFromCache();
            state.vac.finished = true;
            updateVACStatus();
            if (dom.vacBtn) dom.vacBtn.disabled = false;
            return;
        }

        const bpBar = showProgressBar();

        if (dom.vacBtn) dom.vacBtn.disabled = true;
        updateVACStatus();

        // 批量请求，每批 VAC_BATCH_SIZE 个
        const BATCH_SIZE = VAC_BATCH_SIZE;
        const queue = [...state.vac.queue];
        state.vac.queue = [];
        const totalToFetch = queue.length;
        let processedCount = 0;

        async function processBatch() {
            for (let i = 0; i < queue.length; i += BATCH_SIZE) {
                const batch = queue.slice(i, i + BATCH_SIZE);
                let data = null;
                // 失败后退避重试一次（429 多等 2s），仍失败才计入失败数，不再静默丢弃整批
                for (let attempt = 0; attempt < 2 && !data; attempt++) {
                    try {
                        data = await SteamAPI.getVAC(batch);
                    } catch (e) {
                        if (attempt === 0) await new Promise(r => setTimeout(r, e && e.message && e.message.includes('429') ? 2000 : 500));
                    }
                }
                if (data && data.players) {
                    for (const p of data.players) {
                        vacSetStatus(p.SteamId, { players: [p] });
                        processedCount++;
                    }
                } else {
                    state.vac.failed += batch.length;
                    processedCount += batch.length;
                }
                setProgressPercent(bpBar, (processedCount / totalToFetch) * 100);
            }
            try {
                // 批量完成后一次性持久化缓存（vacSetStatus 内部已更新内存缓存）
                storage.setVACCache(storage.getVACCache());
                // 完成
                state.vac.finished = true;
                _vacFlushDomUpdates();   // 冲刷节流中剩余的盾牌更新，保证最终状态一致
                updateVACStatus();
            } finally {
                state.vac.checking = false;
                if (dom.vacBtn) dom.vacBtn.disabled = false;
                hideProgressBar();
            }
        }
        processBatch().catch(e => logger.error('VAC批量检查失败', e));
    }

    function loadVACFromCache() {
        const cache = storage.getVACCache();
        const friends = document.querySelectorAll('.friend_block_v2[data-steamid]');
        let cached = 0;
        state.vac.banned = 0;
        state.vac.devBanned = 0;
        for (const f of friends) {
            const sid = f.dataset.steamid;
            if (cache[sid]) {
                cached++;
                if (cache[sid].VACBanned) state.vac.banned++;
                if (cache[sid].NumberOfGameBans > 0) state.vac.devBanned++;
                renderVACShieldOnPage(f, cache[sid].VACBanned, cache[sid].DaysSinceLastBan, cache[sid].NumberOfGameBans);
                // 同步到 friendsData
                const fd = _friendsMap.get(String(sid));
                if (fd) syncVacToFriendData(fd, cache[sid]);
            }
        }
        state.vac.finished = (cached === friends.length && friends.length > 0);
        updateVACStatus();
        // 缓存不全（新增好友/上次查询有失败批次/缓存被清理）时自动增量补查缺失项，
        // 自动补跑 VAC：避免状态栏永久停留在"VAC检查中"；
        // 延迟 600ms 错开面板自身的加载进度条，autoTries 限制失败重试次数防循环
        if (!state.vac.finished && friends.length > 0 && !state.vac.checking && storage.getApiKey() && state.vac.autoTries < 3) {
            state.vac.autoTries++;
            setTimeout(() => { if (!state.vac.checking && !state.vac.finished) startVACCheck(); }, 600);
        }
        return cached;
    }

    // ==================== 等级查询系统 ====================
    function startLevelCheck(forceAll) {
        const apiKey = storage.getApiKey();
        if (!apiKey) return;
        const friends = document.querySelectorAll('.friend_block_v2[data-steamid]');
        const mySteamId = storage.getSteamId() || detectCurrentSteamId();
        const queue = [];

        if (forceAll) {
            for (const f of friends) queue.push(f.dataset.steamid);
            if (mySteamId) queue.push(mySteamId);
        } else {
            const cache = storage.getLevelCache();
            for (const f of friends) { if (!cache[f.dataset.steamid]) queue.push(f.dataset.steamid); }
            if (mySteamId && !cache[mySteamId]) queue.push(mySteamId);
        }

        if (queue.length === 0) {
            loadLevelFromCache();
            return;
        }

        const bpBar = showProgressBar();

        if (dom.levelBtn) dom.levelBtn.disabled = true;
        setStatusText('等级查询中...');

        const totalToFetch = queue.length;
        let processedCount = 0;

        async function processBatch() {
            try {
            const cache = storage.getLevelCache();
            let lastRenderTime = 0;
            // 构建任务列表：每个好友一个独立请求
            const tasks = queue.map(sid => () => SteamAPI.getLevel(sid).then(d => {
                const level = (d && d.response) ? (d.response.player_level || 0) : 0;
                cache[sid] = level;
                const fd = _friendsMap.get(String(sid));
                if (fd) fd.level = level;
            }));

            // 使用智能并发池：滑动窗口模式，完成1个立刻填入下1个，保持并发恒定
            await _concurrentPool(tasks, LEVEL_CONCURRENCY, (completed, total) => {
                processedCount = completed;
                setStatusText('等级查询中...' + ' ' + completed + '/' + total + ' ...');
                setProgressPercent(bpBar, (completed / total) * 100);
                // 降低DOM刷新频率：节流刷新
                const now = Date.now();
                if (now - lastRenderTime >= RENDER_THROTTLE_MS) {
                    lastRenderTime = now;
                    loadLevelFromCache();
                    applyPanelFiltersAndSort();
                }
            });

            // 批量完成后一次性写入缓存
            storage.setLevelCache(cache);
            // 最终完整刷新
            loadLevelFromCache();
            applyPanelFiltersAndSort();

            if (dom.levelBtn) dom.levelBtn.disabled = false;
            setStatusText('等级查询完成');
            hideProgressBar();
            } catch (e) {
                logger.error('等级查询失败', e);
                if (dom.levelBtn) dom.levelBtn.disabled = false;
                setStatusText('等级查询完成');
                hideProgressBar();
            }
        }
        processBatch();
    }

    function loadLevelFromCache() {
        const cache = storage.getLevelCache();
        const friendBlocks = document.querySelectorAll('.friend_block_v2[data-steamid]');
        for (const block of friendBlocks) {
            const sid = block.dataset.steamid;
            const level = cache[sid] || 0;
            if (!level) continue;
            const avatarEl = block.querySelector('.player_avatar');
            if (!avatarEl) continue;
            const oldLevel = avatarEl.querySelector('.sfd-name-tag-level');
            if (oldLevel) oldLevel.remove();
            avatarEl.style.position = 'relative';
            avatarEl.style.overflow = 'visible';
            avatarEl.appendChild(h('span', { class: 'sfd-name-tag-level', title: `Steam Lv.${level}`, text: String(level) }));
        }
        // 同步到 state.friends.data
        state.friends.data.forEach(fd => { fd.level = cache[fd.steamid] || fd.level || 0; });
        // 同步到自己的等级
        const mySteamId = storage.getSteamId() || detectCurrentSteamId();
        if (mySteamId && state.friends.ownProfile) {
            state.friends.ownProfile.level = cache[mySteamId] || state.friends.ownProfile.level || 0;
        }
    }

    // ==================== 共同好友批量查询（智能并发池） ====================
    const _mutualCache = {};
    const _mutualFriendLists = {}; // 缓存每个好友的好友列表详情，用于浮窗展示
    // 只增不减的内存缓存：容量上限 + FIFO 淘汰；淘汰只损失一次重新抓取，不改变命中语义
    const MUTUAL_FRIEND_LIST_MAX = 200;
    const _mutualFriendListOrder = [];
    function _setMutualFriendList(steamid, list) {
        const key = String(steamid);
        const oldIdx = _mutualFriendListOrder.indexOf(key);
        if (oldIdx !== -1) _mutualFriendListOrder.splice(oldIdx, 1);
        _mutualFriendLists[key] = list;
        _mutualFriendListOrder.push(key);
        while (_mutualFriendListOrder.length > MUTUAL_FRIEND_LIST_MAX) {
            const evicted = _mutualFriendListOrder.shift();
            if (evicted !== key) delete _mutualFriendLists[evicted];
        }
    }

    /**
     * 智能并发池 — 滑动窗口模式，完成一个立刻填入下一个，保持并发数恒定
     * 遇到429或错误自动延迟重试，最多重试2次
     */
    async function _concurrentPool(tasks, concurrency, onProgress) {
        const results = new Array(tasks.length);
        let nextIndex = 0;
        let completed = 0;
        let activeConcurrency = concurrency;
        let inFlight = 0; // 当前在途任务数（与 activeConcurrency 构成可动态降速的并发闸门）
        const MAX_RETRY = 2;

        async function runTask(index) {
            const task = tasks[index];
            let retryCount = 0;
            while (retryCount <= MAX_RETRY) {
                try {
                    const result = await task();
                    results[index] = { status: 'fulfilled', value: result };
                    return;
                } catch (e) {
                    retryCount++;
                    if (retryCount <= MAX_RETRY) {
                        // 429 或网络错误：指数退避重试
                        const delayMs = retryCount === 1 ? 1000 : 2000;
                        await new Promise(r => setTimeout(r, delayMs));
                        // 如果是429，降低并发数（e 可能是非 Error 值，空值安全写法与上方同类判断一致）
                        const emsg = (e && e.message) ? String(e.message) : String(e);
                        if (emsg.includes('429') || emsg.includes('rate')) {
                            activeConcurrency = Math.max(3, Math.floor(activeConcurrency * 0.7));
                        }
                    } else {
                        results[index] = { status: 'rejected', reason: e };
                        return;
                    }
                }
            }
        }

        async function worker() {
            while (nextIndex < tasks.length) {
                // 并发闸门：429 降速后在此等待，在途数低于当前上限才取新任务（worker 数固定但限速生效）
                while (inFlight >= activeConcurrency) await new Promise(r => setTimeout(r, 100));
                // 唤醒后复查：闸门等待期间任务可能已被其他 worker 取完，
                // 否则会取到越界幻影任务（undefined 走满重试 → 进度虚报 → 调用方回调崩在中途）
                if (nextIndex >= tasks.length) break;
                const idx = nextIndex++;
                inFlight++;
                try {
                    await runTask(idx);
                } finally {
                    inFlight--;
                    completed++;
                    // onProgress 内含真实 DOM 重排，回调抛错不得污染池的推进与收尾
                    if (onProgress) { try { onProgress(completed, tasks.length); } catch (e) { logger.warn('并发池进度回调异常', e); } }
                }
            }
        }

        // worker 按初始并发启动（不超过任务数），运行期通过闸门响应降速
        const workerCount = Math.min(concurrency, tasks.length);
        await Promise.all(Array.from({ length: workerCount }, () => worker()));
        return results;
    }

    async function batchFetchMutualCounts() {
        const apiKey = storage.getApiKey();
        if (!apiKey || !state.friends.data.length) return;
        const myFriendIds = new Set(state.friends.data.map(f => f.steamid));
        if (dom.mutualBtn) dom.mutualBtn.disabled = true;
        setStatusText('🔄 共同好友' + ' ...');
        const bpBar = showProgressBar();
        let lastRenderTime = 0;

        // 缓存版本检查：v2 之前可能把私密好友误存为 0；v2(1.4.4) 会把限流失败误存为 -1 且永不重查，升到 v3 清空重查
        const MUTUAL_CACHE_VERSION = 3;
        const cachedVersion = _dbGet('sfd_mutual_cache_ver', 0);
        if (cachedVersion < MUTUAL_CACHE_VERSION) {
            storage.setMutualCache({});
            _dbSet('sfd_mutual_cache_ver', MUTUAL_CACHE_VERSION);
            // 必须同步清空内存镜像：启动时 Object.assign 已把旧版本脏数据（误存的 -1）载入内存，
            // 仅清持久层会导致合并循环空转、脏值留存并被 prunedMutual 重新写回，升级清理形同虚设
            for (const k of Object.keys(_mutualCache)) delete _mutualCache[k];
            state.friends.data.forEach(f => { f.mutualFriendsCount = undefined; });
        }

        // 合并缓存：先从 _mutualCache 加载，再从 storage 加载
        const storedCache = storage.getMutualCache();
        for (const [sid, val] of Object.entries(storedCache)) {
            if (_mutualCache[sid] === undefined) _mutualCache[sid] = val;
        }
        // 同步到 friendsData
        state.friends.data.forEach(f => {
            if (_mutualCache[f.steamid] !== undefined) f.mutualFriendsCount = _mutualCache[f.steamid];
        });

        // 需要查询的：未缓存(_mutualCache[sid] === undefined) 的好友
        // 注意：值为 0 表示真正0个共同好友，值为 -1 表示私密，都已查询过不需要重查
        const toFetch = state.friends.data.filter(f => _mutualCache[f.steamid] === undefined);
        const totalToFetch = toFetch.length;
        if (totalToFetch === 0) {
            hideProgressBar();
            setStatusText('就绪');
            if (dom.mutualBtn) dom.mutualBtn.disabled = false;
            applyPanelFiltersAndSort();
            applyModalFiltersAndSort();
            return;
        }

    // ===== 两阶段查询：阶段1快速并发（不重试），阶段2仅对失败项重试精查私密 =====
        // try/finally 包裹：池或渲染中途抛错时也必须复位按钮 disabled 状态，否则"共同好友"按钮永久禁用
        try {
        const CONCURRENCY = MUTUAL_CONCURRENCY;

        // 阶段1：快速获取，出错不重试(返回 ok:false)，收集失败项交由阶段2
        const phase1Tasks = toFetch.map(f => async () => {
            try {
                const resp = await SteamAPI.getFriendsLegacy(f.steamid);
                // 私密好友：API 返回空 friendslist 或无 friendslist 字段
                if (!resp || !resp.friendslist || !resp.friendslist.friends) {
                    f.mutualFriendsCount = -1;
                    _mutualCache[f.steamid] = -1;
                    return { ok: true };
                }
                const theirFriends = resp.friendslist.friends.map(fr => fr.steamid);
                // 缓存好友列表，用于浮窗展示共同好友详情
                _setMutualFriendList(f.steamid, theirFriends);
                const count = theirFriends.filter(id => myFriendIds.has(id)).length;
                f.mutualFriendsCount = count;
                _mutualCache[f.steamid] = count;
                return { ok: true };
            } catch (e) {
                // 429/网络/超时：不在此标记，交由阶段2重试精查
                return { ok: false };
            }
        });

        const phase1Results = await _concurrentPool(phase1Tasks, CONCURRENCY, (completed, total) => {
            setProgressPercent(bpBar, (completed / total) * 50);
            setStatusText('🔄 共同好友' + ' ' + completed + '/' + total + ' ...');
            // 降低DOM刷新频率：每800ms最多刷新一次
            const now = Date.now();
            if (now - lastRenderTime >= RENDER_THROTTLE_MS) {
                lastRenderTime = now;
                applyPanelFiltersAndSort();

                applyModalFiltersAndSort();
                }
        });

        // 阶段2：仅对阶段1失败的好友(多为429限流)用重试精查，判定私密(-1)或真实数量
        const recheckList = toFetch.filter((f, i) => phase1Results[i] && phase1Results[i].value && phase1Results[i].value.ok === false);
        if (recheckList.length) {
            // 阶段2：throw 触发 _concurrentPool 重试(最多2次,指数退避;429自动降并发)
            const phase2Tasks = recheckList.map(f => async () => {
                const resp = await SteamAPI.getFriendsLegacy(f.steamid);
                if (!resp || !resp.friendslist || !resp.friendslist.friends) {
                    f.mutualFriendsCount = -1;
                    _mutualCache[f.steamid] = -1;
                    return -1;
                }
                const theirFriends = resp.friendslist.friends.map(fr => fr.steamid);
                _setMutualFriendList(f.steamid, theirFriends);
                const count = theirFriends.filter(id => myFriendIds.has(id)).length;
                f.mutualFriendsCount = count;
                _mutualCache[f.steamid] = count;
                return count;
            });
            const phase2Results = await _concurrentPool(phase2Tasks, CONCURRENCY, (completed, total) => {
                setProgressPercent(bpBar, 50 + (completed / total) * 50);
                setStatusText('🔄 共同好友' + ' ' + completed + '/' + total + ' ...');
                const now = Date.now();
                if (now - lastRenderTime >= RENDER_THROTTLE_MS) {
                    lastRenderTime = now;
                    applyPanelFiltersAndSort();
                    applyModalFiltersAndSort();
                        }
            });
            // 阶段2仍失败（网络/限流）：本会话按 -1 显示，但不写入持久缓存，下次查询自动重试。
            // 真正的"私密"判定只来自成功响应（上方 task 内），二者不能混淆
            phase2Results.forEach((r, i) => {
                if (r && r.status === 'rejected' && recheckList[i]) {
                    recheckList[i].mutualFriendsCount = -1;
                }
            });
        } else {
            setProgressPercent(bpBar, 100);
        }

        // 最终完整刷新；写回前仅保留当前好友的条目，避免缓存随历史好友无限增长
        hideProgressBar();
        setStatusText('就绪');
        if (dom.mutualBtn) dom.mutualBtn.disabled = false;
        const prunedMutual = {};
        state.friends.data.forEach(f => { if (_mutualCache[f.steamid] !== undefined) prunedMutual[f.steamid] = _mutualCache[f.steamid]; });
        storage.setMutualCache(prunedMutual);
        applyPanelFiltersAndSort();
        applyModalFiltersAndSort();
        } finally {
            if (dom.mutualBtn) dom.mutualBtn.disabled = false;
        }
    }

    // ==================== 批量数据拉取 ====================
    async function fetchAllData(steamId, progressCallback) {
        const friendListData = await SteamAPI.getFriends(steamId);
        if (!friendListData.friendslist || !friendListData.friendslist.friends) {
            throw new Error('GetFriendList response invalid. Is your profile set to public?');
        }

        const rawFriends = friendListData.friendslist.friends;
        const idsToFetch = [steamId, ...rawFriends.map(f => f.steamid)];
        const totalIds = idsToFetch.length;
        const summaries = [];

        const size = SUMMARY_BATCH_SIZE;
        for (let i = 0; i < totalIds; i += size) {
            const batch = idsToFetch.slice(i, i + size);
            const sumData = await SteamAPI.getSummary(batch);
            if (sumData.response && sumData.response.players) summaries.push(...sumData.response.players);
            // 进度 = 已完成数 / 总任务数（不能用批次起始下标：首尾批次会永远到不了 100%）
            if (progressCallback) progressCallback(Math.min(i + batch.length, totalIds), totalIds);
        }


        const summariesMap = new Map(summaries.map(p => [p.steamid, p]));
        const ownSummary = summariesMap.get(steamId);

        // 获取自家游戏数量（共用 owned games 缓存）
        let ownGameCount = 0;
        try {
            const cached = await fetchOwnedGamesCached(steamId);
            ownGameCount = cached.game_count || 0;
        } catch (e) { logger.warn('获取自身游戏数量失败', e); }

        const ownCountryInfo = ownSummary ? getCountryInfo(ownSummary.loccountrycode) : null;
        const ownData = ownSummary ? {
            steamid: steamId, personaname: ownSummary.personaname,
            avatar: ownSummary.avatarmedium || ownSummary.avatar,
            avatarfull: ownSummary.avatarfull || ownSummary.avatar || '',
            personastate: ownSummary.personastate !== undefined ? ownSummary.personastate : 0,
            gameextrainfo: ownSummary.gameextrainfo || '',
            loccountrycode: ownSummary.loccountrycode || '',
            country_name: ownCountryInfo ? ownCountryInfo.name : '',
            country_flag: ownCountryInfo ? ownCountryInfo.flag : '',
            level: 0,
            game_count: ownGameCount,
            profileurl: ownSummary.profileurl || `https://steamcommunity.com/profiles/${steamId}/`,
            timecreated: ownSummary.timecreated || 0
        } : null;

        // 从缓存恢复 VAC、等级和共同好友数据
        const vacCache = storage.getVACCache();
        const levelCache = storage.getLevelCache();
        const mutualCache = storage.getMutualCache();

        // 补充自己的等级和 VAC 信息（ownSummary 不含等级，从缓存获取）
        if (ownData) {
            ownData.level = levelCache[steamId] || 0;
            const ownVacInfo = vacCache[steamId];
            if (ownVacInfo) {
                ownData.vac_banned = ownVacInfo.VACBanned || false;
                ownData.vac_game_bans = ownVacInfo.NumberOfGameBans || 0;
            }
        }

        const enriched = rawFriends.map(f => {
            const s = summariesMap.get(f.steamid) || {};
            const daysInfo = DateUtils.daysSince(f.friend_since);
            const countryInfo = getCountryInfo(s.loccountrycode);
            const vacInfo = vacCache[f.steamid];
            return {
                steamid: f.steamid, friend_since: f.friend_since,
                friend_days: daysInfo.days, friend_days_text: daysInfo.text,
                personaname: s.personaname || 'Steam 用户',
                avatar: s.avatarmedium || DEFAULT_AVATAR,
                loccountrycode: s.loccountrycode || '',
                country_name: countryInfo ? countryInfo.name : '',
                country_flag: countryInfo ? countryInfo.flag : '',
                personastate: s.personastate !== undefined ? s.personastate : 0,
                lastlogoff: s.lastlogoff || 0,
                gameextrainfo: s.gameextrainfo || '',
                vac_banned: vacInfo ? vacInfo.VACBanned : false,
                vac_days_since_last_ban: vacInfo ? (vacInfo.DaysSinceLastBan || 0) : 0,
                vac_game_bans: vacInfo ? (vacInfo.NumberOfGameBans || 0) : 0,
                vac_number_of_bans: vacInfo ? (vacInfo.NumberOfVACBans || 0) : 0,
                level: levelCache[f.steamid] || 0,
                mutualFriendsCount: mutualCache[f.steamid] !== undefined ? mutualCache[f.steamid] : undefined
            };
        });
        // 同步共同好友缓存到内存
        Object.assign(_mutualCache, mutualCache);
        return { friends: enriched, own: ownData };
    }

    // ==================== VAC/Level 重置函数 ====================
    function resetAndCheckVAC() { storage.setVACCache({}); state.vac.banned = 0; state.vac.devBanned = 0; state.vac.finished = false; state.vac.autoTries = 0; startVACCheck(true); }
    function resetAndCheckLevel() { storage.setLevelCache({}); startLevelCheck(true); }

    // ==================== 个人游戏库数据获取（绝版数据库 / 我的游戏库 / 最近游玩） ====================

    // 绝版游戏数据库 — IndexedDB 缓存优先（TTL 内复用网络结果）→ GM_getResourceText → gmFetch 回退
    let _delistedDB = null;
    async function loadDelistedDB() {
        if (_delistedDB) return _delistedDB;
        try {
            const fromIdb = readRemoteJsonCache('delisted');
            if (fromIdb && isRemoteJsonFresh(fromIdb)) { _delistedDB = fromIdb.data; return _delistedDB; }
            const fromResource = readResourceJson('delistedData', '绝版游戏库');
            if (fromResource) { _delistedDB = fromResource; return _delistedDB; }
            _delistedDB = JSON.parse(await gmFetch('https://leanisssharedstorage.blob.core.windows.net/copilot/asdm-files/steam_delisted_apps.json'));
            writeRemoteJsonCache('delisted', _delistedDB);
            return _delistedDB;
        } catch (e) {
            logger.warn('加载绝版游戏库失败', e);
            // 失败不缓存空对象：否则本会话永远返回空库，且 fetchMyDelisted 会把空结果持久化 24 小时，
            // 用户整天看到"绝版总数 0"且手动刷新无效；返回 null 让调用方按失败处理、下次重试
            _delistedDB = null;
            return null;
        }
    }

    // 兼容 library-viewer 新旧格式并标准化字段（_delistedDB 加载失败为 null 时返回空列表，调用方按"暂无数据"降级）
    function getDelistedApps() {
        let rawApps = [];
        if (_delistedDB && Array.isArray(_delistedDB.data)) rawApps = _delistedDB.data;
        else if (_delistedDB && _delistedDB.delisted && Array.isArray(_delistedDB.delisted.apps)) rawApps = _delistedDB.delisted.apps;
        return rawApps.map(app => ({
            appid: app.appId || app.appid,
            name: app.name,
            type: app.delistType || app.type || 'Delisted',
            changed: app.delistedAt || app.changed,
            owners: app.ownerPercentage != null ? app.ownerPercentage + '%' : (app.owners || '-'),
            achievements: app.achievementCount || app.achievements,
            keyshopPrice: app.keyshopPrice,
            source: app.source
        }));
    }

    function getDelistedTypeKey(type) {
        if (!type) return 'delisted';
        if (typeof type === 'string' && type.includes('_')) return type;
        const map = {
            'Delisted': 'delisted',
            'Purchase disabled': 'purchase_disabled',
            'F2P (unavailable)': 'f2p_unavailable',
            'Retail only': 'retail_only',
            'Test app': 'test_app',
        };
        return map[type] || 'delisted';
    }

    function getDelistedTypeLabel(type) {
        if (!type) return '已下架';
        const map = {
            'delisted': '已下架',
            'purchase_disabled': '购买禁用',
            'f2p_unavailable': 'F2P不可用',
            'retail_only': '仅零售',
            'test_app': '测试应用',
        };
        return map[type] || type;
    }

    // ==================== Steam CDN URL 构造收口 ====================
    // 三类资产 URL 统一在此构造，避免内联模板串散落（新旧资产系统规则变化时只改这里）：
    // 旧版静态直链 /steam/apps/{id}/{file}——已迁移游戏内容可能过时（200 但旧图），仅作兜底/探测候选
    function legacyAssetUrl(appid, file) { return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${file}`; }
    // 新版资产直链（无哈希段）：未迁移游戏可直连，已迁移游戏 404（真实链接需经 Store API 哈希解析）
    function newAssetUrl(appid, file) { return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/${file}`; }
    // 应用图标：有 icon 哈希走官方 icon 库，否则回退商店小胶囊
    function appIconUrl(appid, iconHash) {
        return iconHash
            ? `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${appid}/${iconHash}.jpg`
            : legacyAssetUrl(appid, 'capsule_sm_120.jpg');
    }

    // 获取游戏图标 URL
    function getGameIconUrl(appid, iconHash) {
        return appIconUrl(appid, iconHash);
    }

    // 获取个人游戏库数据（24小时TTL独立缓存；缓存过期后强制走网络，不依赖好友游戏库的永久缓存）
    const fetchMyOwnedGames = withCache({ memKey: 'personal.gamesCache', dbKey: 'sfd_my_games_cache', ttl: MY_LIBRARY_TTL }, async () => {
        const apiKey = storage.getApiKey();
        if (!apiKey) return null;
        const mySteamId = storage.getSteamId() || detectCurrentSteamId();
        if (!mySteamId) return null;
        try {
            const r = await fetchOwnedGamesCached(mySteamId, true);
            if (r.private || r.error) return null;
            return { games: r.games, total: r.game_count, totalMinutes: r.totalMinutes };
        } catch (e) {
            logger.warn('获取自身游戏库失败', e);
            return null;
        }
    });

    // 获取最近游玩数据（24小时TTL独立缓存；缓存过期后强制走网络刷新）
    const fetchMyRecentGames = withCache({ memKey: 'personal.recentCache', dbKey: 'sfd_my_recent_cache', ttl: MY_LIBRARY_TTL }, async () => {
        const apiKey = storage.getApiKey();
        if (!apiKey) return null;
        const mySteamId = storage.getSteamId() || detectCurrentSteamId();
        if (!mySteamId) return null;
        try {
            const r = await fetchRecentCached(mySteamId, true);
            if (r && r.error) return null; // 网络失败与"最近没玩游戏"区分，避免误报空态
            return r.games || [];
        } catch (e) {
            logger.warn('获取最近游玩失败', e);
            return null;
        }
    });

    // ==================== 入库动态数据获取（许可解析 / 库历史 / 绝版收藏） ====================
    // GetSharedLibraryApps 返回的 rt_time_acquired 是每个 app 的单个时间戳（秒），
    // 当多名家庭成员拥有同一游戏时，该时间可能为最早入库者的时间，而非当前用户个人入库时间。
    // 检测逻辑：标记 owners.length > 1 的共拥游戏，并通过个人许可页交叉验证日期。

    // 解析许可页日期字符串为时间戳
    function parseLicenseDate(dateStr) {
        if (!dateStr) return 0;
        // 中文格式: "2024年6月13日"
        let m = dateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
        // 英文格式: "13 Jun 2024"
        const months = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
        m = dateStr.match(/(\d{1,2})\s+(\w{3})\s+(\d{4})/);
        if (m && months[m[2]] != null) return new Date(Number(m[3]), months[m[2]], Number(m[1])).getTime();
        // 英文格式: "Jun 13, 2024"
        m = dateStr.match(/(\w{3})\s+(\d{1,2}),?\s+(\d{4})/);
        if (m && months[m[1]] != null) return new Date(Number(m[3]), months[m[1]], Number(m[2])).getTime();
        return 0;
    }

    // 从许可页 HTML 中解析许可行
    function parseLicenseRows(html, map) {
        try {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            doc.querySelectorAll('.license_row').forEach(row => {
                const link = row.querySelector('a[href*="/app/"]');
                if (!link) return;
                const appMatch = (link.getAttribute('href') || '').match(/\/app\/(\d+)/);
                if (!appMatch) return;
                const appid = Number(appMatch[1]);
                const dateEl = row.querySelector('.license_date_col');
                if (!dateEl) return;
                const label = dateEl.querySelector('.license_date_col_label');
                if (label) label.remove();
                const dateText = (dateEl.textContent || '').trim();
                const ts = parseLicenseDate(dateText);
                if (appid && ts) map[appid] = { dateStr: dateText, ts };
            });
        } catch (e) { logger.silent('许可页 HTML 解析失败', e); }
    }

    // 获取个人许可页入库时间（通过 store.steampowered.com/account/licenses 抓取）
    // 在途共享句柄：同一时刻只允许一个许可页请求，其余调用共享它的 Promise（与 _withCachePending 同模式）
    let _licenseMapPending = null;
    async function fetchPersonalLicenses() {
        if (state.personal.licenseMap) return state.personal.licenseMap;
        // 共享在途 Promise：等待者挂同一请求，finally 复位，异常也不会永久卡住等待者
        if (_licenseMapPending) return _licenseMapPending;
        state.personal.licenseMapLoading = true;
        const p = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://store.steampowered.com/account/licenses/?l=schinese',
                timeout: 15000,
                onload(resp) {
                    try {
                        // 非 2xx（登录页/403/限流页）不能解析成空表后固化 licenseMap，否则本会话永久短路不再重试
                        if (resp.status < 200 || resp.status >= 300) {
                            logger.warn('许可页请求失败: HTTP ' + resp.status);
                            state.personal.licenseMapLoading = false;
                            resolve({});
                            return;
                        }
                        const html = resp.responseText || '';
                        const map = {};
                        parseLicenseRows(html, map);
                        // 解析出 0 条通常是登录页而非许可页，同样按失败处理
                        if (Object.keys(map).length === 0) {
                            logger.warn('许可页解析为空（可能是登录页），跳过写入');
                            state.personal.licenseMapLoading = false;
                            resolve({});
                            return;
                        }
                        // 提取 sessionid 用于 AJAX 分页
                        const sidMatch = html.match(/g_sessionID\s*=\s*"([^"]+)"/);
                        const sessionid = sidMatch ? sidMatch[1] : null;
                        // 检查是否有更多
                        const hasMore = html.includes('load_more_licenses') || html.includes('btn_load_more');
                        if (hasMore && sessionid) {
                            loadRemainingLicenses(sessionid, map, resolve);
                        } else {
                            state.personal.licenseMap = map;
                            state.personal.licenseMapLoading = false;
                            resolve(map);
                        }
                    } catch (e) {
                        logger.warn('解析许可页失败', e);
                        state.personal.licenseMapLoading = false;
                        resolve({});
                    }
                },
                onerror() { state.personal.licenseMapLoading = false; resolve({}); },
                ontimeout() { state.personal.licenseMapLoading = false; resolve({}); }
            });
        });
        _licenseMapPending = p;
        try { return await p; } finally { _licenseMapPending = null; }
    }

    // AJAX 分页加载剩余许可
    function loadRemainingLicenses(sessionid, map, resolve, cursor) {
        let pageCount = 0;
        const loadNext = (cur) => {
            if (pageCount >= MAX_LICENSE_PAGES) { state.personal.licenseMap = map; state.personal.licenseMapLoading = false; resolve(map); return; }
            pageCount++;
            GM_xmlhttpRequest({
                method: 'POST',
                url: 'https://store.steampowered.com/account/AjaxLoadMoreLicenses/',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                data: `sessionid=${encodeURIComponent(sessionid)}&cursor=${encodeURIComponent(cur || '')}`,
                timeout: 15000,
                onload(resp) {
                    try {
                        // 与首页同等严格：非 2xx 或响应缺 html 结构字段时，绝不能把"只加载了前几页"的 map 固化进 state.personal.licenseMap
                        if (resp.status < 200 || resp.status >= 300) {
                            logger.warn('许可分页请求失败: HTTP ' + resp.status + '，跳过写入不完整许可表');
                            state.personal.licenseMapLoading = false;
                            resolve(map);
                            return;
                        }
                        const data = JSON.parse(resp.responseText);
                        if (!data || typeof data.html !== 'string') {
                            logger.warn('许可分页响应结构异常（缺少 html），跳过写入不完整许可表');
                            state.personal.licenseMapLoading = false;
                            resolve(map);
                            return;
                        }
                        parseLicenseRows(data.html, map);
                        if (data.has_more && data.cursor) {
                            loadNext(data.cursor);
                        } else {
                            state.personal.licenseMap = map;
                            state.personal.licenseMapLoading = false;
                            resolve(map);
                        }
                    } catch (e) {
                        // 分页中途出错：数据不完整，不写入 licenseMap（否则交叉验证永不重试），
                        // 已解析的部分仍通过 resolve 返回供本次渲染使用，缺失条目显示"待验证"
                        state.personal.licenseMapLoading = false;
                        resolve(map);
                    }
                },
                onerror() { state.personal.licenseMapLoading = false; resolve(map); },
                ontimeout() { state.personal.licenseMapLoading = false; resolve(map); }
            });
        };
        loadNext(cursor);
    }

    // 获取自己的完整入库历史：复用家庭组桥接数据（商店页同源 /um/ 通道），
    // 调用 IFamilyGroupsService/GetSharedLibraryApps(include_own=true) 得到每个游戏的 rt_time_acquired 入库时间。
    // 新增家庭共享影响检测——标记共拥游戏（owners.length > 1），并通过个人许可页交叉验证日期。
    const fetchMyLibraryHistory = withCache({ memKey: 'personal.licenseHistoryCache', dbKey: 'sfd_library_history_cache', ttl: MY_LIBRARY_TTL }, async () => {
        const mySteamId = storage.getSteamId() || detectCurrentSteamId();
        if (!mySteamId) return null;
        try {
            const ok = await loadFamilyData(mySteamId);
            const gl = state.family.gameList;
            if (ok !== true || !gl || !gl.GameInfo) return null;
            const items = [];
            let coOwnedCount = 0;
            for (const appid in gl.GameInfo) {
                const info = gl.GameInfo[appid];
                if (!info || !info.owners || !info.owners.includes(mySteamId)) continue;
                const ts = (info.time || 0) * 1000; // rt_time_acquired（秒→毫秒）
                const ownerCount = (info.owners || []).length;
                const coOwned = ownerCount > 1;
                if (coOwned) coOwnedCount++;
                items.push({
                    appid: Number(appid),
                    name: info.name || `App ${appid}`,
                    ts,
                    dateStr: info.time ? (() => { const d = new Date(info.time * 1000); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })() : '',
                    icon_hash: info.icon_hash || '',
                    ownerCount,
                    coOwned,
                    licenseTs: 0,       // 个人许可页入库时间（0=未获取）
                    licenseDateStr: '',  // 个人许可页日期字符串
                    dateMismatch: false, // 家庭组日期与个人许可日期不一致
                    familyTs: 0          // 原始家庭组API时间（被修正时保留）
                });
            }
            items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
            // 记录共拥数量用于检测横幅显示
            state.personal.coOwnedCount = coOwnedCount;
            return items;
        } catch (e) {
            logger.warn('获取入库历史失败', e);
            return null;
        }
    });

    // 用个人许可页数据交叉验证共拥游戏的入库日期
    // 核心修复：GetSharedLibraryApps 的 rt_time_acquired 是所有拥有者中最新的入库时间，
    // 当家庭成员新入库一个自己已拥有的游戏时，该时间会被刷新为家人的入库时间。
    // 解决方案：用个人许可页（store.steampowered.com/account/licenses）的真实入库时间覆盖。
    async function crossVerifyLicenses() {
        const items = state.personal.licenseHistoryCache;
        if (!items || items.length === 0) return;
        const coOwnedItems = items.filter(it => it.coOwned);
        if (coOwnedItems.length === 0) return; // 无共拥游戏，无需验证
        try {
            const licenseMap = await fetchPersonalLicenses();
            if (!licenseMap || Object.keys(licenseMap).length === 0) return;
            let verifiedCount = 0, mismatchCount = 0, correctedCount = 0;
            for (const it of coOwnedItems) {
                const lic = licenseMap[it.appid];
                if (!lic) continue;
                it.licenseTs = lic.ts;
                it.licenseDateStr = lic.dateStr;
                verifiedCount++;
                if (it.ts && lic.ts) {
                    const d1 = new Date(it.ts); d1.setHours(0,0,0,0);
                    const d2 = new Date(lic.ts); d2.setHours(0,0,0,0);
                    if (d1.getTime() !== d2.getTime()) {
                        it.dateMismatch = true;
                        mismatchCount++;
                    }
                }
                // 核心修复：个人许可页时间才是自己真实入库时间，覆盖家庭组 API 时间
                if (lic.ts && lic.ts !== it.ts) {
                    it.familyTs = it.ts;           // 保留原始家庭组时间供参考
                    it.ts = lic.ts;                 // 用个人许可时间覆盖
                    it.dateStr = (() => { const d = new Date(lic.ts); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
                    correctedCount++;
                }
            }
            // 时间被修正后需要重新排序
            if (correctedCount > 0) {
                items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
            }
            state.personal.licenseVerifiedCount = verifiedCount;
            state.personal.licenseMismatchCount = mismatchCount;
            state.personal.licenseCorrectedCount = correctedCount;
            // 矫正结果必须回写 IndexedDB（只改内存会在刷新后丢失）；_ts 沿用原值，避免顺带刷新 withCache 的 TTL
            if (verifiedCount > 0) {
                const _prevStored = _dbGet('sfd_library_history_cache', null);
                _dbSet('sfd_library_history_cache', { data: items, _ts: (_prevStored && _prevStored._ts) || Date.now() });
            }
        } catch (e) {
            logger.warn('交叉验证许可失败', e);
        }
    }

    // 检测个人绝版收藏（与 library-viewer 共享数据库并比对个人游戏库；24小时TTL独立缓存）
    const fetchMyDelisted = withCache({ memKey: 'personal.delistedCache', dbKey: 'sfd_my_delisted_cache', ttl: MY_LIBRARY_TTL }, async () => {
        const ownedData = await fetchMyOwnedGames();
        if (!ownedData || !ownedData.games.length) return null;
        const db = await loadDelistedDB();
        if (!db) return null; // 绝版库加载失败：返回 null（withCache 不缓存 null），下次进入自动重试
        // 详情源预建成 Map：避免循环内 games.find 的 O(绝版数 × 拥有数)
        const ownedById = new Map(ownedData.games.map(g => [g.appid, g]));
        // 数据构建走共享板（对比弹窗同款），个人库特有字段经 enrichOwned 附加
        return buildDelistedBoardData(ownedData.games, (aid, app) => {
            const gameInfo = ownedById.get(aid) || {};
            return {
                name: gameInfo.name || app.name || `App ${aid}`,
                playtime_forever: gameInfo.playtime_forever || 0,
                img_icon_url: gameInfo.img_icon_url || '',
                ownersPct: app.owners || '',
                achievements: app.achievements || null,
                keyshopPrice: app.keyshopPrice || null,
            };
        });
    });

    function renderPlaytimeBar(distData, total) {
        if (total === 0) return h('div', { class: 'sfd-pl-empty', text: '暂无数据' });
        const maxCount = Math.max(...distData.map(d => d.count), 1);
        const container = h('div', { style: { padding: '4px 0' } });
        for (const d of distData) {
            const pct = total > 0 ? (d.count / total * 100).toFixed(1) : '0';
            const barPct = maxCount > 0 ? (d.count / maxCount * 100).toFixed(1) : '0';
            container.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' } }, [
                h('span', { style: { width: '70px', flexShrink: '0', fontSize: '11px', color: '#94a3b8', textAlign: 'right', whiteSpace: 'nowrap' }, text: d.label }),
                h('div', { style: { flex: '1', height: '18px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden', minWidth: '0' } }, [
                    h('div', { style: { height: '100%', width: barPct + '%', background: d.color, borderRadius: '4px', transition: 'width .3s ease' }, title: `${d.label}: ${d.count} (${pct}%)` })
                ]),
                h('span', { style: { width: '64px', flexShrink: '0', fontSize: '11px', color: '#8a9ba8', textAlign: 'left', whiteSpace: 'nowrap' }, text: `${d.count} (${pct}%)` })
            ]));
        }
        return container;
    }

    function calcPlaytimeDist(games) {
        const ranges = [
            { label: '0-1 小时', min: 0.01, max: 1, color: '#94a3b8' },
            { label: '1-10 小时', min: 1, max: 10, color: '#60a5fa' },
            { label: '10-50 小时', min: 10, max: 50, color: '#34d399' },
            { label: '50-100 小时', min: 50, max: 100, color: '#fbbf24' },
            { label: '100-500 小时', min: 100, max: 500, color: '#f97316' },
            { label: '500+ 小时', min: 500, max: Infinity, color: '#ef4444' }
        ];
        const zeroCount = games.filter(g => g.playtime_forever === 0).length;
        return [
            { label: '0 小时', count: zeroCount, color: '#64748b' },
            ...ranges.map(r => ({
                label: r.label,
                count: games.filter(g => {
                    const h = g.playtime_forever / 60;
                    return h >= r.min && h < r.max;
                }).length,
                color: r.color
            }))
        ];
    }

    /* ================================================================
     *  PART 5 · 好友管理窗口（面板 UI / 设置页 / 总览 / 筛选 / 页面增强）
     * ================================================================ */

    // ==================== 滚动覆盖辅助函数 ====================
    function bindScrollOverride(el, selector) {
        el.addEventListener('wheel', (e) => {
            const scrollable = e.target.closest(selector);
            if (scrollable) {
                const { scrollTop, scrollHeight, clientHeight } = scrollable;
                if (!(e.deltaY < 0 && scrollTop <= 0) && !(e.deltaY > 0 && scrollTop + clientHeight >= scrollHeight)) {
                    e.preventDefault(); e.stopPropagation(); scrollable.scrollTop += e.deltaY;
                }
            }
        }, { passive: false });
    }

    // ==================== UI 创建与渲染 ====================
    let panelTrigger, familyTrigger, libraryTrigger, gamelibTrigger, panelEl;

    function initUI() {
        panelTrigger = h('button', {
            class: 'sfd-trigger-base sfd-trigger-panel', title: '好友列表',
            html: ICONS.users,
            onClick: () => {
                panelEl.classList.toggle('sfd-show');
                dashTipHide();   // 面板关闭时清掉挂在 body 上的 tooltip，避免残留
                if (panelEl.classList.contains('sfd-show')) {
                    renderActiveTab();
                    autoRefreshFriends();
                    startCacheCountdown(); // E20: 隐藏时已停表，重新显示时恢复倒计时
                }
            }
        });
        document.body.appendChild(panelTrigger);

        libraryTrigger = h('button', {
            class: 'sfd-trigger-base sfd-trigger-library', title: '我的游戏库',
            html: ICONS.package,
            onClick: () => {
                if (!state.personal.popupEl) { showPersonalLibrary(); }
                else { state.personal.popupEl.classList.toggle('sfd-show'); }
            }
        });
        document.body.appendChild(libraryTrigger);

        familyTrigger = h('button', {
            class: 'sfd-trigger-base sfd-trigger-family', title: '家庭组',
            html: ICONS.family,
            onClick: () => {
                if (!familyPopupEl) {
                if (!state.family.popupSteamid) {
                    // 与 Title Bar 入口一致：可靠来源优先；DOM 首块在排序/筛选视图下可能是任意好友，仅作最后回退
                    state.family.popupSteamid = storage.getSteamId() || detectCurrentSteamId();
                    if (!state.family.popupSteamid) {
                        const ownBlock = document.querySelector('.friend_block_v2[data-steamid]');
                        if (ownBlock) state.family.popupSteamid = ownBlock.dataset.steamid;
                    }
                }
                    if (state.family.popupSteamid) showFamilyPopup(state.family.popupSteamid);
                    return;
                }
                familyPopupEl.classList.toggle('sfd-show');
            }
        });
        document.body.appendChild(familyTrigger);

        gamelibTrigger = h('button', {
            class: 'sfd-trigger-base sfd-trigger-gamelib', title: '游戏库',
            html: ICONS.grid,
            onClick: () => {
                if (!gamelibPopupEl) { showGameLibraryPopup(); return; }
                gamelibPopupEl.classList.toggle('sfd-show');
            }
        });
        document.body.appendChild(gamelibTrigger);

        // Tab: 好友总览 / 设置
        panelEl = h('div', { class: 'sfd-panel', id: 'sfd-panel' }, [
            h('div', { class: 'sfd-header' }, [
                (() => {
                    const p = state.friends.ownProfile;
                    const hasGame = p && p.gameextrainfo;
                    const hdrLeft = h('div', { id: 'sfd-panel-header-info', style: { display: 'flex', alignItems: 'center', gap: '10px', flex: '1', minWidth: '0' } });
                    // 头像
                    if (p && p.avatar) {
                        hdrLeft.appendChild(h('img', { src: p.avatar, style: { width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(59,130,246,0.45)', flexShrink: '0', boxShadow: '0 4px 12px rgba(59,130,246,0.2)' }, loading: 'lazy', onerror: "this.onerror=null;this.src='https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg';" }));
                    } else {
                        hdrLeft.appendChild(h('div', { style: { width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' }, html: ICONS.user }));
                    }
                    // 昵称 + 国家 + 在线状态（column布局，参考对比窗口）
                    const infoWrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0' } });
                    infoWrap.appendChild(h('h3', { style: { margin: '0', fontSize: '14px', color: '#fff', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } }, [
                        h('span', { text: p ? p.personaname : ('好友管理') }),
                        p && p.level > 0 ? h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#fbbf24', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '4px', padding: '1px 6px', fontWeight: '600' }, html: `${ICONS.level} Lv.${p.level}` }) : null
                    ]));
                    const metaWrap = h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } });
                    if (p && p.country_name) metaWrap.appendChild(h('span', { style: { fontSize: '11px', color: '#94a3b8' }, html: `${p.country_flag || ''} ${esc(p.country_name)}` }));
                    if (p) {
                        metaWrap.appendChild(hasGame
                            ? h('span', { class: 'sfd-badge sfd-badge-status in-game', text: `🎮 ${p.gameextrainfo}` })
                            : h('span', { class: `sfd-badge sfd-badge-status ${p.personastate > 0 ? 'online' : 'offline'}`, text: getPersonaStateText(p.personastate) })
                        );
                    }
                    infoWrap.appendChild(metaWrap);
                    hdrLeft.appendChild(infoWrap);
                    return hdrLeft;
                })(),
                h('div', { class: 'sfd-header-actions' }, [
                    h('div', { class: 'sfd-header-quick-actions' }, [
                        h('button', { class: 'sfd-header-action-btn sfd-action-fetch', title: '获取好友数据', html: ICONS.search, id: 'sfd-fetch-btn', disabled: state.friends.isLoading, onClick: startDataProcess }),
                        h('button', { class: 'sfd-header-action-btn sfd-action-vac', title: '🛡️ 刷新VAC', html: ICONS.shieldDots, id: 'sfd-vac-btn', onClick: resetAndCheckVAC }),
                        h('button', { class: 'sfd-header-action-btn sfd-action-level', title: '⭐ 刷新等级', html: ICONS.level, id: 'sfd-level-btn', onClick: resetAndCheckLevel }),
                        h('button', { class: 'sfd-header-action-btn sfd-action-mutual', title: '🔄 共同好友', html: ICONS.mutual, id: 'sfd-mutual-btn', onClick: batchFetchMutualCounts }),
                        h('button', { class: 'sfd-header-action-btn', title: 'CSV', html: '<span style="font-size:11px;font-weight:700">CSV</span>', onClick: exportModalCSV }),
                        h('button', { class: 'sfd-header-action-btn', title: 'JSON', html: '<span style="font-size:11px;font-weight:700">JSON</span>', onClick: exportModalJSON }),
                    ]),
                    h('button', { class: 'sfd-header-btn', html: ICONS.settings, id: 'sfd-settings-btn', title: '设置', onClick: toggleSettings }),
                    createCloseBtn(() => { dashTipHide(); panelEl.classList.remove('sfd-show'); })
                ])
            ]),
            // 数据拉取进度条：固定于 header 正下方（面板顶部），不随下方筛选/列表高度变化而跳动（id 不变，cacheDom 引用照常）
            h('div', { class: 'sfd-bottom-progress-wrap', id: 'sfd-panel-progress-wrap', style: { display: 'none' } }, [
                h('div', { class: 'sfd-bottom-progress', id: 'sfd-panel-progress-bar' })
            ]),
            h('div', { class: 'sfd-content', id: 'sfd-content' }),
            // 状态条：setStatusText/updateVACStatus 的可见出口（VAC 失败数、检查进度等提示依赖此元素）
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 12px', fontSize: '11px', color: '#8a9ba8' } }, [
                h('span', { id: 'sfd-status-txt', text: '就绪' }),
                h('span', { class: 'sfd-vac-status', id: 'sfd-vac-status' })
            ])
        ]);
        document.body.appendChild(panelEl);
        cacheDom();
        bindScrollOverride(panelEl, '.sfd-content, .sfd-friends-scroll-container');
        // 面板不随点击空白处关闭，仅通过标题栏 × 按钮收起，避免误关

        state.overview.deletedFriends = Object.values(storage.getDeletedFriends() || {});
        const cachedFriends = storage.getCachedData();
        const cachedOwn = storage.getCachedOwn();
        if (cachedFriends && cachedFriends.length) {
            state.friends.data = cachedFriends;
            syncFriendsMap();
            state.friends.ownProfile = cachedOwn;
            updatePanelHeaderInfo();
            if (cachedOwn && cachedOwn.personaname) document.title = cachedOwn.personaname + ('的好友');
            // Restore VAC / level / mutual stats from cache
            const vacCache = storage.getVACCache();
            const levelCache = storage.getLevelCache();
            const mutualCache = storage.getMutualCache();
            state.friends.data.forEach(f => {
                // VAC 缓存值是对象 {VACBanned,...}，必须逐字段恢复（历史版本把整对象赋给布尔字段，导致全员被误标封禁）
                const v = vacCache[f.steamid];
                if (v) {
                    f.vac_banned = !!v.VACBanned;
                    f.vac_days_since_last_ban = v.DaysSinceLastBan || 0;
                    f.vac_number_of_bans = v.NumberOfVACBans || 0;
                    f.vac_game_bans = v.NumberOfGameBans || 0;
                }
                if (levelCache[f.steamid] !== undefined) f.level = levelCache[f.steamid];
                if (mutualCache[f.steamid] !== undefined) f.mutualFriendsCount = mutualCache[f.steamid];
            });
            // Update VAC stats state
            state.vac.banned = state.friends.data.filter(f => f.vac_banned).length;
            state.vac.devBanned = state.friends.data.filter(f => f.vac_game_bans > 0).length;
            state.vac.finished = true;
            // Update _mutualCache
            Object.assign(_mutualCache, mutualCache);
            applyPanelFiltersAndSort();
            applyModalFiltersAndSort();
        }
    }

    function switchTab(tab) {
        state.friends.activeTab = tab;
        document.querySelectorAll('.sfd-tab-btn').forEach(b => b.classList.remove('sfd-active'));
        const tabBtn = document.getElementById('sfd-tab-' + tab);
        if (tabBtn) tabBtn.classList.add('sfd-active');
        if (dom.settingsBtn) dom.settingsBtn.classList.remove('sfd-active');
        renderActiveTab();
    }

    function toggleSettings() {
        if (state.friends.activeTab === 'settings') { state.friends.activeTab = 'overview'; switchTab('overview'); }
        else {
            state.friends.activeTab = 'settings';
            document.querySelectorAll('.sfd-tab-btn').forEach(b => b.classList.remove('sfd-active'));
            if (dom.settingsBtn) dom.settingsBtn.classList.add('sfd-active');
            renderActiveTab();
        }
    }

    function renderActiveTab() {
        const container = dom.content;
        if (!container) return;
        container.innerHTML = '';
        container.style.cssText = '';
        if (state.friends.activeTab === 'settings') renderSettingsTab(container);
        else { stopCacheCountdown(); renderOverviewTab(container); }
    }

    // ==================== 设置页（使用说明 / 账号设置 / 缓存信息） ====================
    // 保存设置后的延迟切页定时器（用户可能在延迟期间已切走或关闭面板，不能被强行抢切 Tab）
    let _settingsSaveTimer = null;
    function isSettingsTabActive() {
        if (state.friends.activeTab !== 'settings') return false;
        const panel = document.getElementById('sfd-panel');
        return !!(panel && panel.classList.contains('sfd-show'));
    }
    function renderSettingsTab(parent) {
        stopCacheCountdown();
        const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '1080px', margin: '0 auto' } });

        // ===== 上方左右结构：使用说明（左）+ 账号设置（右） =====
        const topRow = h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '12px', alignItems: 'stretch' } });

        // 左：使用说明
        const guideItems = [
            ['🔘', '面板4按钮', '好友列表 · 家庭组 · 设置'],
            ['👨‍👩‍👧', '家庭组', '点击家庭组按钮查看成员、游戏库与愿望单'],
            ['🎮', '好友游戏库', '点击好友卡片查看 TA 的游戏库与共同游戏'],
            ['🔑', 'API Key', `<a href="https://steamcommunity.com/dev/apikey" target="_blank" style="color:#60a5fa;text-decoration:none;font-weight:600">在此获取</a>，填入右侧即可`],
        ];
        topRow.appendChild(h('div', { class: 'sfd-family-stat-card', style: { padding: '14px 16px', textAlign: 'left' } }, [
            h('div', { style: { fontSize: '14px', fontWeight: '700', color: '#fff', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' } }, [
                h('span', { html: ICONS.manageList, style: { width: '16px', height: '16px', color: '#66c0f4', display: 'inline-flex' } }),
                h('span', { text: '使用说明'})
            ]),
            ...guideItems.map(([ic, title, desc]) => h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '8px', fontSize: '12px', lineHeight: '2', color: '#94a3b8' } }, [
                h('span', { style: { flexShrink: '0' }, text: ic }),
                h('span', { html: `<b style="color:#c6d4df">${title}：</b>${desc}` })
            ]))
        ]));

        // 右：账号设置（SteamID64 自动检测只读展示 + API Key）
        const detectedId = storage.getSteamId() || detectCurrentSteamId();
        const accountCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '14px 16px', textAlign: 'left', display: 'flex', flexDirection: 'column' } });
        accountCard.appendChild(h('div', { style: { fontSize: '14px', fontWeight: '700', color: '#fff', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' } }, [
            h('span', { html: ICONS.settings, style: { width: '16px', height: '16px', color: '#66c0f4', display: 'inline-flex' } }),
            h('span', { text: '账号设置'})
        ]));

        // SteamID64：自动检测，只读展示
        accountCard.appendChild(h('div', { style: { marginBottom: '14px' } }, [
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' } }, [
                h('label', { style: { fontSize: '12px', color: '#94a3b8', fontWeight: '600' }, text: '我的 SteamID64'}),
                h('span', { style: { fontSize: '10px', fontWeight: '700', padding: '1px 8px', borderRadius: '4px', background: 'rgba(52,211,153,0.12)', color: '#34d399', border: '1px solid rgba(52,211,153,0.25)' }, text: '🤖 自动检测'})
            ]),
            h('div', { style: { display: 'flex', gap: '8px' } }, [
                h('div', { style: { flex: '1', display: 'flex', alignItems: 'center', padding: '0 14px', minHeight: '38px', background: 'rgba(15,23,42,0.5)', border: '1px solid var(--sfd-border)', borderRadius: '8px', userSelect: 'text' } }, [
                    h('span', { style: { fontSize: '13px', color: detectedId ? '#66c0f4' : '#64748b', fontFamily: 'ui-monospace,Consolas,monospace', letterSpacing: '0.5px' }, text: detectedId || ('未检测到，请登录 Steam 页面') })
                ]),
                h('button', {
                    class: 'sfd-btn sfd-btn-ghost', title: '复制 SteamID64',
                    style: { width: '38px', height: '38px', padding: '0', flexShrink: '0' }, html: ICONS.copy,
                    onClick: () => {
                        if (!detectedId) return;
                        navigator.clipboard.writeText(detectedId).then(() => toast.success('SteamID64 已复制')).catch(() => toast.error('复制失败'));
                    }
                })
            ])
        ]));

        // API Key
        accountCard.appendChild(h('div', { class: 'sfd-form-group', style: { marginBottom: '0' } }, [
            h('label', { text: 'Steam Web API Key' }),
            h('input', { type: 'password', class: 'sfd-input', id: 'sfd-key-input', value: storage.getApiKey(), placeholder: '粘贴您的 API Key' })
        ]));

        const saveStatus = h('span', { style: { fontSize: '12px', color: 'var(--sfd-accent-green)' } });
        const saveBtn = h('button', {
            class: 'sfd-btn sfd-btn-primary', text: '💾 保存设置',
            onClick: () => {
                const key = document.getElementById('sfd-key-input').value.trim();
                const hadApiKey = storage.getApiKey();
                storage.setApiKey(key);
                if (detectedId) storage.setSteamId(detectedId);
                saveStatus.textContent = '✅ 设置已保存';
                if (_settingsSaveTimer) { clearTimeout(_settingsSaveTimer); _settingsSaveTimer = null; }
                // 新用户首次配置 API Key 后，自动回到好友总览并触发获取好友数据
                if (!hadApiKey && key) {
                    _settingsSaveTimer = setTimeout(() => {
                        _settingsSaveTimer = null;
                        saveStatus.textContent = '';
                        if (isSettingsTabActive()) toggleSettings();
                        startDataProcess();
                    }, 300);
                } else {
                    _settingsSaveTimer = setTimeout(() => {
                        _settingsSaveTimer = null;
                        saveStatus.textContent = '';
                        if (isSettingsTabActive()) toggleSettings();
                    }, 800);
                }
            }
        });
        accountCard.appendChild(h('div', { class: 'sfd-btn-row', style: { marginTop: '14px' } }, [saveBtn, saveStatus]));
        accountCard.appendChild(h('div', { style: { fontSize: '11px', color: '#64748b', lineHeight: '1.7', marginTop: '10px' }, text: 'SteamID64 无需手动填写，登录 Steam 页面后自动检测。API Key 仅保存在本地油猴存储中。'}));

        topRow.appendChild(accountCard);
        wrap.appendChild(topRow);

        // ===== 下方：缓存信息卡片 =====
        wrap.appendChild(buildCacheInfoCard());
        parent.appendChild(wrap);
        startCacheCountdown();
    }

    // ---- 缓存信息卡片：大小 / 数据量 / 更新时间 / TTL 倒计时 ----
    let _cacheTimerId = null;
    function stopCacheCountdown() {
        if (_cacheTimerId) { clearInterval(_cacheTimerId); _cacheTimerId = null; }
    }
    function startCacheCountdown() {
        stopCacheCountdown();
        _cacheTimerId = setInterval(() => {
            const root = document.getElementById('sfd-content');
            if (!root || !root.isConnected) { stopCacheCountdown(); return; }
            // 面板隐藏时停表，显示时由面板打开路径重新启动（避免 interval 空转）
            const panel = root.closest('.sfd-panel');
            if (!panel || !panel.classList.contains('sfd-show')) { stopCacheCountdown(); return; }
            let alive = 0;
            root.querySelectorAll('[data-ttl-deadline]').forEach(el => {
                alive++;
                const left = Number(el.dataset.ttlDeadline) - Date.now();
                const txt = el.querySelector('.sfd-cache-cd-text');
                const bar = el.querySelector('.sfd-cache-cd-bar');
                if (left <= 0) {
                    if (txt) txt.textContent = '已过期 · 待刷新';
                    if (bar) bar.style.width = '0%';
                    el.style.color = '#f59e0b';
                } else {
                    if (txt) txt.textContent = fmtCountdown(left);
                    if (bar) bar.style.width = Math.max(2, left / Number(el.dataset.ttlTtl) * 100).toFixed(1) + '%';
                }
            });
            if (!alive) stopCacheCountdown();
        }, 1000);
    }
    function fmtBytes(bytes) {
        if (!bytes || bytes <= 0) return '0 B';
        if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
        if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return bytes + ' B';
    }
    // 单个缓存键的 JSON 字节大小（Blob 按 UTF-8 计量）；结果记入 _sizeCache，重渲染时直接复用
    function _cacheBytes(key) {
        if (_sizeCache.has(key)) return _sizeCache.get(key);
        let bytes = 0;
        try {
            const v = _dbCache[key];
            if (v !== undefined) {
                const s = JSON.stringify(v);
                bytes = s ? new Blob([s]).size : 0;
            }
        } catch (e) { bytes = 0; }
        _sizeCache.set(key, bytes);
        return bytes;
    }
    // 提取缓存时间戳：顶层 _ts/timestamp/ts，或各条目的最大 ts
    function _cacheTs(v) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return 0;
        let ts = (typeof v._ts === 'number' && v._ts) || (typeof v.timestamp === 'number' && v.timestamp) || (typeof v.ts === 'number' && v.ts) || 0;
        for (const k in v) {
            const it = v[k];
            if (it && typeof it === 'object' && !Array.isArray(it)) {
                const tk = it._ts || it.timestamp || it.ts || it._deletedAt || 0;
                if (typeof tk === 'number' && tk > ts) ts = tk;
            }
        }
        return ts;
    }
    function fmtTimeShort(ms) {
        if (!ms) return '—';
        const d = new Date(ms);
        const p = n => String(n).padStart(2, '0');
        return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    }
    function fmtCountdown(msLeft) {
        if (msLeft <= 0) return '00:00:00';
        const s = Math.floor(msLeft / 1000);
        const days = Math.floor(s / 86400);
        const p = n => String(n).padStart(2, '0');
        const hm = `${p(Math.floor((s % 86400) / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
        return days > 0 ? days + ('天 ') + hm : hm;
    }

    // 缓存清单：按窗口分组（keys 用于合计大小与读取，ttl=0 表示永久缓存）
    function _cacheGroups() {
        const ogLibs = Object.keys(_dbCache).filter(k => k.startsWith('sfd_og_') && k !== 'sfd_og_summary');
        const timelines = Object.keys(_dbCache).filter(k => k.startsWith('sfd_timeline_'));
        const friendsTs = _dbGet('sfd_friends_cache_ts', 0);
        const n = (v, suffix) => (v && Object.keys(v).length) ? Object.keys(v).length + suffix : '—';
        const nm1 = (v, suffix) => { // 排除 _ts/ts 元属性后计数
            if (!v) return '—';
            let c = 0; for (const k in v) if (k !== '_ts' && k !== 'ts') c++;
            return c ? c + suffix : '—';
        };
        return [
            { name: '好友管理窗口', color: '#66c0f4', onPurge: () => {
                _dbDelete('sfd_friends_cache_ts');
                state.friends.data = []; state.friends.filtered = []; state.friends.modalFiltered = []; state.friends.ownProfile = null;
                _friendsMap.clear();
                Object.keys(_mutualCache).forEach(k => delete _mutualCache[k]);
                Object.keys(_mutualFriendLists).forEach(k => delete _mutualFriendLists[k]);
                _mutualFriendListOrder.length = 0; // E18: 同步清空插入序，避免淘汰表残留已失效的键
            }, items: [
                { name: '好友列表', keys: ['sfd_cached_friends_data'], ttl: 0, tsFallback: friendsTs, info: v => Array.isArray(v) && v.length ? v.length + (' 位好友') : '—' },
                { name: '我的资料', keys: ['sfd_cached_own_profile'], ttl: 0, tsFallback: friendsTs, info: v => (v && v.personaname) ? v.personaname : '—' },
                { name: 'VAC 封禁数据', keys: ['sfd_vac_cache'], ttl: 0, tsFallback: friendsTs, info: v => n(v, ' 位已扫描') },
                { name: '好友等级数据', keys: ['sfd_level_cache'], ttl: 0, tsFallback: friendsTs, info: v => n(v, ' 位') },
                { name: '共同好友数据', keys: ['sfd_mutual_cache'], ttl: 0, tsFallback: friendsTs, info: v => n(v, ' 位') },
                { name: '已删除好友', keys: ['sfd_deleted_friends'], ttl: 0, tsFallback: friendsTs, info: v => n(v, ' 位') },
                { name: '入库时间线', keys: timelines, ttl: 0, tsFallback: friendsTs, info: () => timelines.length ? timelines.length + (' 位好友') : '—' },
            ] },
            { name: '好友游戏库', color: '#a29bfe', items: [
                { name: '好友游戏库', keys: ['sfd_og_summary', ...ogLibs], ttl: 0, info: () => ogLibs.length ? ogLibs.length + (' 个游戏库') : '—' },
                { name: '最近游玩记录', keys: ['sfd_recent_cache'], ttl: RECENT_TTL, info: v => nm1(v, ' 位') },
            ] },
            { name: '家庭组窗口', color: '#f59e0b', onPurge: () => {
                state.family.info = null; state.family.gameList = null; state.family.playActivity = null; state.family.playActivityLoading = false; state.family.playActivityFailed = false;
                wlState.data = null; wlState.updatedAt = 0; wlState.loading = false;
            }, items: [
                { name: '家庭组数据', keys: ['sfd_family_cache'], ttl: FAMILY_REFRESH_COOLDOWN, info: v => { const mc = v && v.familyInfo && v.familyInfo.family_member ? v.familyInfo.family_member.length : 0; const gc = v && v.familyGameList && v.familyGameList.GameInfo ? Object.keys(v.familyGameList.GameInfo).length : 0; return (mc || gc) ? `${mc} ${'名成员'} · ${gc} ${'款游戏'}` : '—'; } },
                { name: '游玩动态', keys: ['sfd_family_play_activity'], ttl: FAMILY_PLAY_TTL, info: v => (v && v.data) ? Object.keys(v.data).length + (' 位成员') : '—' },
                { name: '家庭组愿望单', keys: ['sfd_wishlist_cache'], ttl: 0, info: v => (v && v.data && v.data.length) ? v.data.length + (' 款游戏') : '—' },
            ] },
            { name: '我的游戏库窗口', color: '#2ed573', onPurge: resetPersonalCacheState, items: [
                { name: '我的游戏库', keys: ['sfd_my_games_cache'], ttl: MY_LIBRARY_TTL, info: v => (v && v.data && v.data.total) ? v.data.total + (' 款游戏') : '—' },
                { name: '我的最近游玩', keys: ['sfd_my_recent_cache'], ttl: MY_LIBRARY_TTL, info: v => (v && v.data && v.data.length) ? v.data.length + (' 条记录') : '—' },
                { name: '入库动态记录', keys: ['sfd_library_history_cache'], ttl: MY_LIBRARY_TTL, info: v => (v && v.data && v.data.length) ? v.data.length + (' 条许可') : '—' },
                { name: '绝版收藏', keys: ['sfd_my_delisted_cache'], ttl: MY_LIBRARY_TTL, info: v => (v && v.data && v.data.length) ? v.data.length + (' 款游戏') : '—' },
            ] },
            { name: '通用缓存', color: '#06cfbe', onPurge: () => {
                Object.keys(_gameNameCache).forEach(k => delete _gameNameCache[k]);
                _zhImgGood.clear(); _zhImgFailTs.clear();
                _stressStoreOwnedCache.clear(); _stressDetectDBLoaded = false;
            }, items: [
                { name: '游戏中文名', keys: ['sfd_game_name_cache'], ttl: NAME_CACHE_TTL, info: v => n(v, ' 个名称') },
                { name: '预购游戏检测', keys: ['sfd_stress_detect_cache'], ttl: STRESS_DETECT_TTL, info: v => n(v, ' 款') },
                { name: '中文胶囊链接', keys: ['sfd_zh_capsule_cache'], ttl: 0, info: v => (v && v.good && Object.keys(v.good).length) ? Object.keys(v.good).length + (' 个链接') : '—' },
            ] },
        ];
    }

    function buildCacheInfoCard() {
        const groups = _cacheGroups();
        // 大小计算开销大（数百个游戏库 JSON.stringify 会阻塞主线程数秒），
        // 渲染时仅显示占位符，键级任务异步分批填充（见 _fillCacheSizesAsync）
        let totalKeys = 0, permCount = 0, ttlCount = 0;
        groups.forEach(g => g.items.forEach(it => {
            totalKeys += it.keys.length;
            if (it.ttl > 0) ttlCount++; else permCount++;
        }));

        const card = h('div', { class: 'sfd-family-stat-card', style: { padding: '14px 16px', textAlign: 'left' } });

        // 头部：标题 + 站点存储占比（异步填充）
        const quotaEl = h('span', { style: { color: '#94a3b8' }, text: '…' });
        card.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' } }, [
            h('div', { style: { fontSize: '14px', fontWeight: '700', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' } }, [
                h('span', { html: ICONS.database, style: { width: '16px', height: '16px', color: '#66c0f4', display: 'inline-flex' } }),
                h('span', { text: '缓存信息'})
            ]),
            h('div', { style: { fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' } }, [
                h('span', { html: `站点存储占用：`}),
                quotaEl
            ])
        ]));
        if (navigator.storage && navigator.storage.estimate) {
            navigator.storage.estimate().then(est => {
                if (!quotaEl.isConnected) return;
                quotaEl.textContent = `${fmtBytes(est.usage)} / ${fmtBytes(est.quota)}（${(est.usage / est.quota * 100).toFixed(1)}%）`;
            }).catch(() => { quotaEl.textContent = '—'; });
        } else quotaEl.textContent = '—';

        // KPI 行：总大小 / 条目数 / 永久 / TTL（总大小异步累加填充）
        card.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px', marginBottom: '6px' } }, [
            createMetricCard({ value: '…', label: '缓存总大小', accent: '#66c0f4', id: 'sfd-cache-total-size' }),
            createMetricCard({ value: String(totalKeys), label: '缓存条目', accent: '#54a0ff' }),
            createMetricCard({ value: String(permCount), label: '永久缓存', accent: '#34d399' }),
            createMetricCard({ value: String(ttlCount), label: 'TTL 缓存', accent: '#f59e0b' }),
        ]));

        // 分组列表（含组级清理按钮）
        groups.forEach(g => {
            card.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', margin: '10px 2px 6px' } }, [
                h('span', { style: { width: '8px', height: '8px', borderRadius: '50%', background: g.color, display: 'inline-block' } }),
                h('span', { style: { fontSize: '12px', fontWeight: '700', color: '#c7d5e0' }, text: g.name }),
                h('span', { style: { flex: '1' } }),
                buildPurgeBtn(g)
            ]));
            g.items.forEach(it => {
                // 时间：跨键取最新（浅遍历开销小，可同步）；大小异步填充
                let ts = 0;
                it.keys.forEach(k => {
                    const t = _cacheTs(_dbCache[k]);
                    if (t > ts) ts = t;
                });
                if (!ts && it.tsFallback) ts = it.tsFallback;
                const val = _dbGet(it.keys[0], null);
                const hasData = it.keys.some(k => _dbCache[k] !== undefined);

                // TTL 状态
                let ttlEl;
                if (it.ttl <= 0) {
                    ttlEl = h('span', { style: { fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.2)', whiteSpace: 'nowrap' }, text: '∞ 永久'});
                } else if (!hasData) {
                    ttlEl = h('span', { style: { fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', background: 'rgba(100,116,139,0.1)', color: '#64748b', whiteSpace: 'nowrap' }, text: '未缓存'});
                } else if (!ts) {
                    // D19b: 取不到时间戳时不能按 ts=0 计算 deadline（= 0 + ttl，恒为过去 → 永远显示「已过期」）。
                    // 「无时间戳」与「已过期」必须分开呈现，避免把有数据的缓存误标成已过期。
                    ttlEl = h('span', { style: { fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', background: 'rgba(100,116,139,0.1)', color: '#94a3b8', border: '1px solid rgba(100,116,139,0.2)', whiteSpace: 'nowrap' }, text: '— 未知'});
                } else {
                    const deadline = ts + it.ttl;
                    const left = deadline - Date.now();
                    ttlEl = h('div', { style: { minWidth: '96px' }, dataset: { ttlDeadline: String(deadline), ttlTtl: String(it.ttl) } }, [
                        h('div', { style: { fontSize: '10px', fontWeight: '700', color: left > 0 ? '#fbbf24' : '#f59e0b', whiteSpace: 'nowrap', textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, [
                            h('span', { class: 'sfd-cache-cd-text', text: left > 0 ? fmtCountdown(left) : ('已过期') })
                        ]),
                        h('div', { style: { height: '3px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' } }, [
                            h('div', { class: 'sfd-cache-cd-bar', style: { height: '100%', width: left > 0 ? Math.max(2, left / it.ttl * 100).toFixed(1) + '%' : '0%', background: left > 0 ? '#fbbf24' : '#f59e0b', borderRadius: '2px', opacity: '0.75', transition: 'width 1s linear' } })
                        ])
                    ]);
                }

                const sizeCell = h('span', { style: { fontSize: '11px', color: '#94a3b8', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }, text: hasData ? '…' : '—' });
                if (hasData) sizeCell.dataset.pendingSize = it.keys.join('|');
                card.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(110px,150px) minmax(0,1fr) 72px 92px 104px', gap: '10px', alignItems: 'center', padding: '6px 10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderLeft: `3px solid ${g.color}`, borderRadius: '8px', marginBottom: '5px' } }, [
                    h('span', { style: { fontSize: '12px', fontWeight: '600', color: '#c6d4df', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: it.name }),
                    h('span', { style: { fontSize: '11px', color: '#8097a8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: hasData ? (it.info(val) || '—') : '—' }),
                    sizeCell,
                    h('span', { style: { fontSize: '11px', color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap' }, text: hasData ? fmtTimeShort(ts) : '—' }),
                    ttlEl
                ]));
            });
        });
        _fillCacheSizesAsync(card);
        return card;
    }

    // 键级异步大小计算：每帧预算 8ms 逐键 stringify，避免大缓存（数百游戏库）阻塞设置页首帧渲染
    function _fillCacheSizesAsync(card) {
        const cells = Array.from(card.querySelectorAll('[data-pending-size]'));
        // 必须相对 card 查询：本函数在卡片挂载到 document 前调用，
        // document.getElementById 此时返回 null，导致 KPI 总大小永远停留在占位符
        const totalEl = card.querySelector('#sfd-cache-total-size');
        const rowBytes = new Map(cells.map(c => [c, 0]));
        let total = 0, cellIdx = 0, keyIdx = 0;
        const step = () => {
            if (!card.isConnected) return; // 卡片已随 Tab 切换销毁
            const t0 = Date.now();
            while (cellIdx < cells.length && Date.now() - t0 < 8) {
                const cell = cells[cellIdx];
                const keys = cell.dataset.pendingSize.split('|');
                if (keyIdx >= keys.length) { cellIdx++; keyIdx = 0; continue; }
                const b = _cacheBytes(keys[keyIdx++]);
                rowBytes.set(cell, rowBytes.get(cell) + b);
                total += b;
                cell.textContent = fmtBytes(rowBytes.get(cell));
            }
            if (totalEl && totalEl.isConnected) totalEl.textContent = fmtBytes(total);
            if (cellIdx < cells.length) setTimeout(step, 0);
        };
        setTimeout(step, 0);
    }

    // 组级清理按钮：两段式确认（第一次点击高亮"确认清空"，3秒内再点执行，超时还原）
    const _purgeIcon = () => ICONS.trash.replace('<svg ', '<svg style="width:12px;height:12px" ');
    function buildPurgeBtn(g) {
        const btn = h('button', {
            class: 'sfd-btn sfd-btn-ghost',
            style: { width: 'auto', height: '22px', padding: '0 8px', fontSize: '10px', fontWeight: '700', gap: '4px', color: '#94a3b8', display: 'inline-flex', alignItems: 'center' },
            title: `清空「${g.name}」的全部缓存数据`,
            onClick: () => {
                if (btn.dataset.armed === '1') {
                    purgeCacheGroup(g);
                    return;
                }
                btn.dataset.armed = '1';
                btn.style.color = '#ff6b6b';
                btn.style.borderColor = 'rgba(255,107,107,0.4)';
                btn.innerHTML = `${_purgeIcon()}<span>${'确认清空'}</span>`;
                setTimeout(() => {
                    if (!btn.isConnected || btn.dataset.armed !== '1') return;
                    btn.dataset.armed = '';
                    btn.style.color = '#94a3b8';
                    btn.style.borderColor = '';
                    btn.innerHTML = `${_purgeIcon()}<span>${'清理'}</span>`;
                }, 3000);
            }
        });
        btn.innerHTML = `${_purgeIcon()}<span>${'清理'}</span>`;
        return btn;
    }

    // 清空一个缓存组：删除存储键 + GM 备份镜像 + 重置对应内存态，然后重渲染设置页
    function purgeCacheGroup(g) {
        const keys = new Set();
        g.items.forEach(it => it.keys.forEach(k => keys.add(k)));
        keys.forEach(k => {
            _dbDelete(k);
            // GM 扩展备份镜像同步删除，避免下次启动从备份回补已清理的数据
            if ((GM_BK_KEYS.includes(k) || GM_BK_PREFIXES.some(p => k.startsWith(p))) && typeof GM_deleteValue === 'function') {
                try { GM_deleteValue('sfd_bk_' + k); } catch (e) { /* 单条失败继续 */ }
            }
        });
        if (g.onPurge) { try { g.onPurge(); } catch (e) { logger.warn('缓存清理回调失败: ' + g.name, e); } }
        toast.success(`已清空「${g.name}」缓存（${keys.size} 项）`);
        renderActiveTab();
    }

    // ==================== 好友总览（KPI 指标 + 搜索排序） ====================
    function renderOverviewTab(parent) {
        const apiKey = storage.getApiKey();
        if (!apiKey) { parent.appendChild(h('div', { class: 'sfd-tip', text: '⚠️ 请先在「设置」中配置 API Key。' })); return; }
        parent.style.display = 'flex';
        parent.style.flexDirection = 'column';
        parent.style.overflow = 'hidden';

        // ① KPI + 搜索 + 排序
        parent.appendChild(buildOverviewHero());
        // ② 卡片列表
        parent.appendChild(buildOverviewTable());

        // 初始筛选并渲染
        applyOverviewFilters();
        renderOverviewTable();
        updateOverviewKpis();
    }

    function buildOverviewHero() {
        const hero = h('div', { class: 'sfd-ov-hero', id: 'sfd-ov-hero' });

        // KPI 指标卡片（可点击筛选）
        hero.appendChild(h('div', { class: 'sfd-ov-kpis', id: 'sfd-ov-kpis' }, [
            createMetricCard({ id: 'sfd-ov-kpi-total', value: '0', label: '好友总数', accent: '#3b82f6', active: state.overview.filter === 'all', dataset: { filter: 'all' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-ingame', value: '0', label: '游戏中', accent: '#8b5cf6', active: state.overview.filter === 'ingame', dataset: { filter: 'ingame' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-online', value: '0', label: '在线', accent: '#10b981', active: state.overview.filter === 'online', dataset: { filter: 'online' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-offline', value: '0', label: '离线', accent: '#94a3b8', active: state.overview.filter === 'offline', dataset: { filter: 'offline' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-new', value: '0', label: '新好友', accent: '#f43f5e', active: state.overview.filter === 'new', dataset: { filter: 'new' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-regions', value: '0', label: '国家/地区', accent: '#f59e0b', dataset: { filter: 'all' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-vac', value: '0', label: 'VAC封禁', accent: '#ef5350', active: state.overview.filter === 'vac', dataset: { filter: 'vac' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-devban', value: '0', label: '开发者封禁', accent: '#ff9800', active: state.overview.filter === 'devban', dataset: { filter: 'devban' }, onClick: switchOverviewFilter }),
            createMetricCard({ id: 'sfd-ov-kpi-deleted', value: '0', label: '已删除', accent: '#64748b', active: state.overview.filter === 'deleted', dataset: { filter: 'deleted' }, onClick: switchOverviewFilter }),
        ]));

        // 搜索框 + 排序按钮放在 KPI 右侧
        const searchSortWrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: '0' } });
        // 搜索框
        searchSortWrap.appendChild(h('input', {
            type: 'text', class: 'sfd-input', id: 'sfd-ov-search', placeholder: '搜索昵称/国家...', value: state.overview.search,
            style: { width: '390px', padding: '4px 10px', height: '28px', fontSize: '12px', borderRadius: '6px' },
            onInput: (e) => {
                state.overview.search = e.target.value.trim().toLowerCase();
                state.overview.page = 1;
                // 防抖：每敲一个字符都全量重建卡片 DOM，上千好友时明显卡顿
                clearTimeout(state.overview._searchTimer);
                state.overview._searchTimer = setTimeout(() => { applyOverviewFilters(); renderOverviewTable(); }, 200);
            }
        }));
        // 排序按钮
        const sortBtns = [
            { key: 'days', text: '好友天数'},
            { key: 'status', text: '状态'},
            { key: 'name', text: '名字'},
            { key: 'level', text: '等级'},
            { key: 'country', text: '国家'},
            { key: 'mutual', text: '共同好友'},
        ];
        const sortWrap = h('div', { style: { display: 'inline-flex', alignItems: 'stretch', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(59,130,246,0.15)', flexShrink: '0' } });
        sortBtns.forEach((s, si) => {
            const keyDesc = s.key + '-desc';
            const keyAsc = s.key + '-asc';
            const curSort = state.overview.sortBy;
            const isActive = curSort === keyDesc || curSort === keyAsc;
            const isDesc = curSort === keyDesc;
            const arrow = isActive ? (isDesc ? ' ▼' : ' ▲') : ' ▼';
            const btn = h('button', {
                class: `sfd-ov-sort-btn${isActive ? ' active' : ''}`,
                text: s.text + arrow,
                dataset: { key: s.key, baseText: s.text },
                style: { background: isActive ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.05)', color: isActive ? '#66c0f4' : '#94a3b8', border: 'none', borderRight: si < sortBtns.length - 1 ? '1px solid rgba(59,130,246,0.15)' : 'none', fontSize: '11px', padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s' },
                onClick: () => {
                    const cur = state.overview.sortBy;
                    const nowActive = cur === keyDesc || cur === keyAsc;
                    const nowDesc = cur === keyDesc;
                    const nextVal = nowActive ? (nowDesc ? keyAsc : keyDesc) : keyDesc;
                    state.overview.sortBy = nextVal;
                    state.overview.page = 1;
                    // 幂等刷新整组按钮：旧激活按钮必须一起回滚箭头与配色，否则会残留 ▲ 误导用户
                    sortWrap.querySelectorAll('.sfd-ov-sort-btn').forEach(b => {
                        const bKey = b.dataset.key;
                        const bActive = nextVal === bKey + '-desc' || nextVal === bKey + '-asc';
                        b.classList.toggle('active', bActive);
                        b.style.background = bActive ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.05)';
                        b.style.color = bActive ? '#66c0f4' : '#94a3b8';
                        // 箭头是派生量，基准文本始终取自 dataset.baseText
                        b.textContent = b.dataset.baseText + (bActive ? (nextVal === bKey + '-desc' ? ' ▼' : ' ▲') : ' ▼');
                    });
                    applyOverviewFilters();
                    renderOverviewTable();
                }
            });
            sortWrap.appendChild(btn);
        });
        searchSortWrap.appendChild(sortWrap);
        hero.appendChild(searchSortWrap);

        return hero;
    }

    function buildOverviewTable() {
        // 纵向滚动容器（sfd-friends-scroll-container 自带 flex column）；3 列布局由内部 .sfd-friend-grid 承担
        return h('div', { class: 'sfd-friends-scroll-container', id: 'sfd-ov-scroll-container' });
    }

    // ===== 筛选逻辑 =====
    function switchOverviewFilter(e) {
        const card = e.currentTarget;
        const filter = card.dataset.filter;
        setOverviewFilter(filter);
    }

    function setOverviewFilter(filter) {
        // 「全部」再次点击保持"清除筛选"语义，不再跳到 ingame（否则点过去之后无法回到全部）
        if (state.overview.filter === filter && filter === 'all') return;
        // 再次点击同一个筛选则回到 ingame 默认
        if (state.overview.filter === filter && filter !== 'ingame') {
            state.overview.filter = 'ingame';
        } else {
            state.overview.filter = filter;
        }
        state.overview.page = 1;
        // 更新 KPI 激活态（排除国家/地区卡片，它不作为筛选激活）
        document.querySelectorAll('#sfd-ov-kpis .sfd-metric-card').forEach(el => {
            const id = el.querySelector('.sfd-metric-val')?.id;
            if (id === 'sfd-ov-kpi-regions') return; // 跳过国家/地区
            el.classList.toggle('active', el.dataset.filter === state.overview.filter);
        });
        applyOverviewFilters();
        renderOverviewTable();
    }

    function applyOverviewFilters() {
        const filter = state.overview.filter;
        // 已删除好友特殊处理：数据源不同
        if (filter === 'deleted') {
            let list = [...(state.overview.deletedFriends || [])];
            list = filterFriendsByQuery(list, state.overview.search, true);
            list.sort((a, b) => (b._deletedAt || 0) - (a._deletedAt || 0));
            state.overview.filtered = list;
            updateChipCounts();
            return;
        }
        let list = [...state.friends.data];
        list = filterFriendsByQuery(list, state.overview.search, true);
        if (filter === 'online') list = list.filter(f => isOnline(f) && !isInGame(f));
        else if (filter === 'ingame') list = list.filter(f => !!f.gameextrainfo);
        else if (filter === 'offline') list = list.filter(f => f.personastate === 0);
        else if (filter === 'new') list = list.filter(isNewFriend);
        else if (filter === 'vac') list = list.filter(f => f.vac_banned);
        else if (filter === 'devban') list = list.filter(f => f.vac_game_bans > 0);
        sortHelper(list, state.overview.sortBy);
        state.overview.filtered = list;
        updateChipCounts();
    }

    function updateChipCounts() {
        const data = state.friends.data || [];
        const counts = {
            all: data.length,
            ingame: data.filter(f => !!f.gameextrainfo).length,
            online: data.filter(f => isOnline(f) && !isInGame(f)).length,
            offline: data.filter(f => f.personastate === 0).length,
            new: data.filter(isNewFriend).length,
            vac: data.filter(f => f.vac_banned).length,
            devban: data.filter(f => f.vac_game_bans > 0).length,
            deleted: (state.overview.deletedFriends || []).length
        };
        Object.entries(counts).forEach(([key, val]) => {
            const el = document.getElementById(`sfd-chip-count-${key}`);
            if (el) el.textContent = String(val);
        });
    }

    function updateOverviewKpis() {
        const data = state.friends.data || [];
        let onlineCount = 0, ingameCount = 0, offlineCount = 0, vacBannedCount = 0, devBannedCount = 0;
        const regionsSet = new Set();
        let newCount = 0, deletedCount = 0;
        data.forEach(f => {
            // 「在线」与筛选/chip 同口径：不含游戏中（游戏中另有独立 KPI 与筛选）
            if (isOnline(f) && !isInGame(f)) onlineCount++; else if (f.personastate === 0) offlineCount++;
            if (f.gameextrainfo) ingameCount++;
            if (f.vac_banned) vacBannedCount++;
            if (f.vac_game_bans > 0) devBannedCount++;
            if (f.loccountrycode) regionsSet.add(f.loccountrycode.toUpperCase());
            if (isNewFriend(f)) newCount++;
        });
        // 已删除好友计数来自独立累积记录（其不在当前好友列表中，personastate 统计不到）
        deletedCount = (state.overview.deletedFriends || []).length;
        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
        // 「好友总数」KPI 与「全部」chip 同源（state.friends.data），消除"页面标称数 vs API 分页实拉数"的同屏口径冲突
        setVal('sfd-ov-kpi-total', data.length);
        setVal('sfd-ov-kpi-ingame', ingameCount);
        setVal('sfd-ov-kpi-online', onlineCount);
        setVal('sfd-ov-kpi-offline', offlineCount);
        setVal('sfd-ov-kpi-new', newCount);
        setVal('sfd-ov-kpi-regions', regionsSet.size);
        setVal('sfd-ov-kpi-vac', vacBannedCount);
        setVal('sfd-ov-kpi-devban', devBannedCount);
        setVal('sfd-ov-kpi-deleted', deletedCount);
        // 好友总数 KPI 走 getSteamFriendsCount()（页面标称总数），可能大于已加载数组长度；
        // 在卡片悬浮提示里标明两个口径的来源差异，避免与「全部」chip 计数互相打脸
        const totalKpiVal = document.getElementById('sfd-ov-kpi-total');
        const totalKpiCard = totalKpiVal ? totalKpiVal.closest('.sfd-metric-card') : null;
        if (totalKpiCard) {
            const pageTotal = getSteamFriendsCount();
            const loadedTotal = data.length;
            totalKpiCard.title = pageTotal !== loadedTotal
                ? (`页面标称总数 ${pageTotal} / 已加载 ${loadedTotal}`)
                : (`好友总数（页面标称）：${pageTotal}`);
        }
    }

    // ==================== 卡片式好友列表渲染 ====================
    function renderFriendCard(f) {
        const hasGame = !!f.gameextrainfo;
        const stateCls = getPersonaStateClass(f.personastate, hasGame);
        const sinceText = '好友于: {date}'.replace('{date}', DateUtils.format(f.friend_since));
        let titleDetail = sinceText;
        if (hasGame) titleDetail += `\n${'正在玩: {game}'.replace('{game}', f.gameextrainfo)}`;
        else if (f.personastate === 0 && f.lastlogoff) titleDetail += `\n${'最近在线: {time}'.replace('{time}', DateUtils.format(f.lastlogoff) + ' ' + new Date(f.lastlogoff * 1000).toLocaleTimeString())}`;

        const vacShieldEl = getVACShieldEl(f);
        const mutualEl = f.mutualFriendsCount !== undefined
            ? h('span', {
                class: 'sfd-panel-mutual',
                style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: f.mutualFriendsCount >= 0 ? 'var(--sfd-accent-green)' : 'var(--sfd-text-secondary)', whiteSpace: 'nowrap' },
                title: f.mutualFriendsCount >= 0 ? `共同好友: ${f.mutualFriendsCount}` : '私密',
                html: f.mutualFriendsCount >= 0 ? `${ICONS.mutual}<span>${f.mutualFriendsCount}</span>` : ICONS.lock
            })
            : null;

        // 状态区分：头像状态环 + 卡片边框色（游戏中紫 / 在线绿 / 离线灰），离线灰度弱化
        const isOffline = stateCls === 'offline';
        return h('a', {
            class: `sfd-friend-item sfd-friend-item-${stateCls}`,
            href: `https://steamcommunity.com/profiles/${f.steamid}`,
            target: '_blank',
            title: titleDetail,
            style: { opacity: isOffline ? '0.55' : '1' }
        }, [
            h('div', { class: `sfd-avatar-wrap ${stateCls}` }, [
                h('img', { class: 'sfd-friend-avatar', src: f.avatar, loading: 'lazy', style: { filter: isOffline ? 'grayscale(1)' : 'none' } })
            ]),
            h('div', { class: 'sfd-friend-info' }, [
                h('div', { class: 'sfd-friend-name-row' }, [
                    h('span', { class: 'sfd-friend-name', text: f.personaname, style: { color: isOffline ? '#64748b' : '#c7d5e0' } }),
                    f.country_name ? h('span', { style: { fontSize: '11px', color: '#94a3b8', flexShrink: '0' }, html: `${f.country_flag || ''} ${esc(f.country_name)}` }) : null,
                    f.level > 0 ? h('span', { class: 'sfd-panel-level-badge', title: `Steam Lv.${f.level}`, text: `Lv.${f.level}` }) : null,
                    vacShieldEl
                ]),
                h('div', { class: 'sfd-friend-meta-row' }, [
                    hasGame
                        ? h('span', { class: 'sfd-fgame-pill', title: `正在玩: ${f.gameextrainfo}`, text: `▶ ${f.gameextrainfo}` })
                        : h('span', { class: `sfd-friend-status ${stateCls}`, text: getPersonaStateText(f.personastate) }),
                    mutualEl,
                    // 阶梯类用天数数值现场重算：持久化缓存中的 friend_days_class 可能是旧版类名（old-friend 等），不可信任
                    f.friend_days_text ? h('span', { class: `sfd-fdays-badge ${getDaysClass(f.friend_days) || 'd1'}`, title: sinceText, text: f.friend_days_text }) : null
                ])
            ]),
            h('button', {
                class: 'sfd-compare-btn',
                title: '对比库存',
                html: ICONS.monitor,
                onClick: (e) => { e.preventDefault(); e.stopPropagation(); showGameCompare(f.steamid, f.personaname); }
            })
        ]);
    }

    function renderOverviewTable() {
        const scrollContainer = document.getElementById('sfd-ov-scroll-container');
        if (!scrollContainer) return;
        // 重建前记录滚动位置，重建后恢复（原本在顶部则不恢复）
        const _prevScrollTop = scrollContainer.scrollTop;
        scrollContainer.innerHTML = '';

        const all = state.overview.filtered;
        if (!all.length) {
            scrollContainer.appendChild(h('div', { style: { textAlign: 'center', padding: '36px', color: 'var(--sfd-text-secondary)', fontSize: '13px' }, text: '暂无好友数据' }));
            return;
        }

        // 全部好友直接渲染，无分类折叠；双列网格 + fragment 批量插入
        const frag = document.createDocumentFragment();
        const grid = h('div', { class: 'sfd-friend-grid' });
        all.forEach(f => grid.appendChild(renderFriendCard(f)));
        frag.appendChild(grid);
        scrollContainer.appendChild(frag);
        if (_prevScrollTop > 0) scrollContainer.scrollTop = _prevScrollTop;
        // 头部状态统计条随筛选联动刷新
        const statBar = document.getElementById('sfd-fstat-bar');
        if (statBar) statBar.replaceWith(buildFriendStatBar());
    }

    // ==================== 过滤与排序算法 ====================
    function applyPanelFiltersAndSort() {
        // 联动好友总览筛选
        applyOverviewFilters();
        renderOverviewTable();
        updateOverviewKpis();
        updateChipCounts();
    }

    function applyModalFiltersAndSort() {
        let list = [...state.friends.data];
        list = filterFriendsByQuery(list, state.modalSearch, true);
        if (state.modalStatusFilter === 'online') list = list.filter(f => f.personastate > 0);
        else if (state.modalStatusFilter === 'offline') list = list.filter(f => f.personastate === 0);
        else if (state.modalStatusFilter === 'ingame') list = list.filter(f => !!f.gameextrainfo);
        else if (state.modalStatusFilter === 'vac') list = list.filter(f => f.vac_banned);
        else if (state.modalStatusFilter === 'devban') list = list.filter(f => f.vac_game_bans > 0);
        // state.modalSortBy 是从未定义/赋值的历史遗留字段（无 UI 写入），每轮都会打出
        // "unknown sort key: undefined" 警告且排序静默失效；modal 列表是总览的导出镜像，
        // 直接跟随总览当前排序，保证 CSV/JSON 导出顺序与用户看到的表格一致
        sortHelper(list, state.overview.sortBy || 'days-desc');
        state.friends.modalFiltered = list;
    }

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        // 必须先挂进 DOM 再 click，并延迟 revoke：Firefox/部分 WebKit 会在下载读取 blob 前让 URL 失效
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
    }

    // CSV/JSON 下载（带 BOM、时间戳文件名），供好友/家庭组导出共用。
    // 统一在此做转义：调用方直接传原始值即可
    function csvCell(v) {
        let s = v == null ? '' : String(v);
        // 防 Excel/LibreOffice 公式注入：以 = + @ 或 "-非数字" 开头的文本前置单引号（负数不受影响）
        if (/^[=+@]/.test(s) || /^-(?!\d|\.|$)/.test(s)) s = "'" + s;
        return `"${s.replace(/"/g, '""')}"`;
    }
    function downloadCSV(headers, rows, name) {
        const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))].join('\n');
        downloadFile(csv, `${name}_${Date.now()}.csv`, 'text/csv;charset=utf-8');
    }

    function downloadJSON(data, name) {
        downloadFile(JSON.stringify(data, null, 2), `${name}_${Date.now()}.json`, 'application/json');
    }

    function exportModalCSV() {
        const data = state.friends.modalFiltered || state.friends.data;
        if (!data.length) return;
        const headers = ['Name', 'SteamID', 'Status', 'Country', 'FriendDays', 'LastOnline', 'VACBanned', 'GameBans', 'Level'];
        const rows = data.map(f => [
            f.personaname || '',
            f.steamid,
            f.gameextrainfo ? `In-Game: ${f.gameextrainfo}` : getPersonaStateText(f.personastate),
            f.country_name || '',
            f.friend_days || '',
            f.lastlogoff ? new Date(f.lastlogoff * 1000).toISOString() : '',
            f.vac_banned ? 'Yes' : 'No',
            f.vac_game_bans || 0,
            f.level || ''
        ]);
        downloadCSV(headers, rows, 'steam_friends');
    }

    function exportModalJSON() {
        const data = state.friends.modalFiltered || state.friends.data;
        if (!data.length) return;
        downloadJSON(data.map(f => ({
            name: f.personaname, steamid: f.steamid,
            status: f.gameextrainfo ? `In-Game: ${f.gameextrainfo}` : getPersonaStateText(f.personastate),
            country: f.country_name || '', friend_days: f.friend_days || 0,
            last_online: f.lastlogoff ? new Date(f.lastlogoff * 1000).toISOString() : null,
            vac_banned: !!f.vac_banned, game_bans: f.vac_game_bans || 0,
            level: f.level || 0
        })), 'steam_friends');
    }

    function exportFamilyCSV() {
        const gl = state.family.gameList;
        const fi = state.family.info;
        if (!gl || !gl.GameInfo) return;
        const headers = ['AppID', 'GameName', 'Owners', 'OwnerCount', 'Time'];
        const rows = Object.entries(gl.GameInfo).map(([appid, info]) => {
            const names = info.owners.map(sid => fi ? (fi.steamIdtoName[sid] || sid) : sid).join(' | ');
            return [appid, info.name || '', names, info.owners.length, info.time ? new Date(info.time * 1000).toISOString() : ''];
        });
        downloadCSV(headers, rows, 'family_games');
    }

    function exportFamilyJSON() {
        const gl = state.family.gameList;
        const fi = state.family.info;
        if (!gl || !gl.GameInfo) return;
        downloadJSON(Object.entries(gl.GameInfo).map(([appid, info]) => ({
            appid: Number(appid), name: info.name,
            owners: info.owners.map(sid => fi ? (fi.steamIdtoName[sid] || sid) : sid),
            owner_count: info.owners.length,
            time: info.time ? new Date(info.time * 1000).toISOString() : null,
            icon_hash: info.icon_hash
        })), 'family_games');
    }

    function sortHelper(list, method) {
        const getWeight = (x) => { if (x.gameextrainfo) return 100; if (x.personastate > 0) return 80; return 0; };
        list.sort((a, b) => {
            switch (method) {
                case 'days-desc': return b.friend_days - a.friend_days;
                case 'days-asc': return a.friend_days - b.friend_days;
                case 'status-desc': {
                    const wA = getWeight(a), wB = getWeight(b);
                    if (wA !== wB) return wB - wA;
                    if (wA === 0) return b.lastlogoff - a.lastlogoff;
                    return b.friend_days - a.friend_days;
                }
                case 'status-asc': {
                    // 与 status-desc 完全反号，否则连点两次「状态」得到的 'status-asc' 会落到 default 静默失效
                    const wA = getWeight(a), wB = getWeight(b);
                    if (wA !== wB) return wA - wB;
                    if (wA === 0) return a.lastlogoff - b.lastlogoff;
                    return a.friend_days - b.friend_days;
                }
                case 'name-asc': return a.personaname.localeCompare(b.personaname, 'zh');
                case 'name-desc': return b.personaname.localeCompare(a.personaname, 'zh');
                case 'country-asc': {
                    const na = a.country_name || a.loccountrycode || '\uFFFF';
                    const nb = b.country_name || b.loccountrycode || '\uFFFF';
                    return na.localeCompare(nb, 'zh');
                }
                case 'country-desc': {
                    const na = a.country_name || a.loccountrycode || '\u0000';
                    const nb = b.country_name || b.loccountrycode || '\u0000';
                    return nb.localeCompare(na, 'zh');
                }
                case 'level-desc': return (b.level || 0) - (a.level || 0);
                case 'level-asc': return (a.level || 0) - (b.level || 0);
                case 'mutual-desc': return (b.mutualFriendsCount || 0) - (a.mutualFriendsCount || 0);
                case 'mutual-asc': return (a.mutualFriendsCount || 0) - (b.mutualFriendsCount || 0);
                default:
                    // 未知排序键必须自曝（warn），不得静默返回 0
                    logger.warn('unknown sort key: ' + method);
                    return 0;
            }
        });
    }

    // ==================== 更新 Panel Header 头像/信息 ====================
    function updatePanelHeaderInfo() {
        const el = dom.panelHeaderInfo;
        if (!el) return;
        const p = state.friends.ownProfile;
        if (!p) return;
        const hasGame = p.gameextrainfo;
        el.innerHTML = '';
        // 头像
        if (p.avatar) {
            const img = document.createElement('img');
            Object.assign(img.style, { width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(59,130,246,0.45)', flexShrink: '0', boxShadow: '0 4px 12px rgba(59,130,246,0.2)' });
            img.src = p.avatar;
            img.loading = 'lazy';
            img.onerror = () => { img.src = 'https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg'; };
            el.appendChild(img);
        }
        // info
        const infoWrap = document.createElement('div');
        infoWrap.style.cssText = 'display:flex;flex-direction:column;gap:2px;min-width:0;';
        // 昵称
        const nameRow = document.createElement('h3');
        nameRow.style.cssText = 'margin:0;font-size:14px;color:#fff;font-weight:700;display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
        nameRow.appendChild(h('span', { text: p.personaname }));
        if (p.level > 0) nameRow.appendChild(h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#fbbf24', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '4px', padding: '1px 6px', fontWeight: '600' }, html: `${ICONS.level} Lv.${p.level}` }));
        infoWrap.appendChild(nameRow);
        // meta
        const metaWrap = document.createElement('div');
        metaWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
        if (p.country_name) metaWrap.appendChild(h('span', { style: { fontSize: '11px', color: '#94a3b8' }, html: `${p.country_flag || ''} ${esc(p.country_name)}` }));
        metaWrap.appendChild(hasGame
            ? h('span', { class: 'sfd-badge sfd-badge-status in-game', text: `🎮 ${p.gameextrainfo}` })
            : h('span', { class: `sfd-badge sfd-badge-status ${p.personastate > 0 ? 'online' : 'offline'}`, text: getPersonaStateText(p.personastate) })
        );
        infoWrap.appendChild(metaWrap);
        el.appendChild(infoWrap);
        // 好友状态统计长条（单根四段：游戏中/在线/离线/剩余空位，始终全量统计不随筛选变化；行尾附好友数/上限）
        el.appendChild(buildFriendStatBar());
    }

    // 头部好友统计长条：单根四段（游戏中/在线/离线/剩余空位），分段悬停显示人数。
    // 始终基于全量好友数据统计，不随 KPI 筛选联动变形（筛选只影响下方列表，不影响这里）
    function buildFriendStatBar() {
        const all = state.friends.data || [];
        let nGame = 0, nOn = 0;
        all.forEach(f => { if (f.gameextrainfo) nGame++; else if (f.personastate > 0) nOn++; });
        const nOff = Math.max(0, all.length - nGame - nOn);
        const cnt = getSteamFriendsCount();
        const lim = getSteamFriendsLimit();
        const nFree = Math.max(0, lim - cnt);
        const full = Math.max(1, lim);
        const seg = (cls, n, tip) => n > 0 ? h('i', { class: cls, style: { width: (n / full * 100) + '%' }, title: tip }) : null;
        return h('div', { class: 'sfd-fstat-row', id: 'sfd-fstat-bar' }, [
            h('div', { class: 'sfd-fstat-track', title: `游戏中 ${nGame} · 在线 ${nOn} · 离线 ${nOff} · 剩余空位 ${nFree}` }, [
                seg('sfd-fst-game', nGame, `游戏中：${nGame} 人`),
                seg('sfd-fst-on', nOn, `在线：${nOn} 人`),
                seg('sfd-fst-off', nOff, `离线：${nOff} 人`),
                seg('sfd-fst-free', nFree, `剩余空位：${nFree} 个`)
            ]),
            h('span', { class: 'sfd-fstat-pill', title: `好友 ${cnt} / ${lim}（上限随等级增长）`, text: `${cnt} / ${lim}` })
        ]);
    }

    // ==================== 页脚状态管理 ====================
    function setStatusText(txt) {
        const el = document.getElementById('sfd-status-txt');
        if (el) el.textContent = txt;
    }

    // ==================== 已删除好友检测 ====================
    // 与上次缓存的好友列表对比，找出"消失"的好友并累积记录；重新加回的好友会从已删除列表中移除。
    function detectDeletedFriends(prevFriends, currentFriends) {
        const newIds = new Set(currentFriends.map(f => f.steamid));
        const deletedMap = storage.getDeletedFriends();
        const now = Date.now();
        if (prevFriends && prevFriends.length) {
            prevFriends.forEach(f => {
                if (!newIds.has(f.steamid)) {
                    const prevDeletedAt = deletedMap[f.steamid] && deletedMap[f.steamid]._deletedAt;
                    deletedMap[f.steamid] = { ...f, _deletedAt: prevDeletedAt || now };
                }
            });
        }
        // 已重新加回的好友不再视为已删除
        Object.keys(deletedMap).forEach(sid => { if (newIds.has(sid)) delete deletedMap[sid]; });
        storage.setDeletedFriends(deletedMap);
        state.overview.deletedFriends = Object.values(deletedMap);
    }

    // 打开面板时自动刷新好友数据（每页仅一次：刷新页面后才允许再次自动请求，同页多次开窗不重复请求）
    function autoRefreshFriends() {
        if (state.friends.isLoading) return;
        if (!storage.getApiKey()) return;
        if (state.friends.fetchedThisPage) return;
        startDataProcess();
    }

    // ==================== 数据同步并调用主逻辑 ====================
    // 数据拉取 loading 态切换：置位防重入标志 + 同步禁用/恢复面板批量操作按钮（防并发点爆 Steam API）。
    // ⚠️ 此函数此前仅有调用无定义（1.6.1 历史遗留缺失），导致点击"获取好友数据"直接 ReferenceError 无任何反应
    function switchStateLoading(on) {
        state.friends.isLoading = on;
        ['fetchBtn', 'vacBtn', 'levelBtn', 'mutualBtn'].forEach(k => {
            const btn = dom[k];
            if (btn) btn.disabled = on;
        });
    }

    async function startDataProcess() {
        const apiKey = storage.getApiKey();
        const steamId = storage.getSteamId() || detectCurrentSteamId();
        if (!apiKey || !steamId) {
            // 区分「未配置 API Key」与「无法识别 SteamID」，不再合并成一条硬编码英文 alert
            if (!apiKey) {
                toast.error('请先在「设置」中配置 API Key。');
            } else {
                toast.error('未能识别 SteamID，请确认已登录 Steam 页面。');
            }
            return;
        }
        // 上一次请求仍在进行中则直接返回（沿用原置位的防抖语义，改用显式 loading 标志）
        if (state.friends.isLoading) return;

        switchStateLoading(true);
        setStatusText('正在查询好友列表...');
        const bpBar = showProgressBar();
        try {
            const data = await fetchAllData(steamId, (curr, total) => {
                // total 为真实总任务数；为 0 时避免 NaN% 写进 width 被静默丢弃
                setProgressPercent(bpBar, total > 0 ? (curr / total) * 100 : 0);
                setStatusText('已获取 {current}/{total} 位好友...'.replace('{current}', curr).replace('{total}', total));
            });
            setProgressPercent(bpBar, 100);
            // 已删除好友检测：用本次新数据与上次缓存做差集（须在 setCachedData 覆盖前读取旧缓存）
            detectDeletedFriends(storage.getCachedData(), data.friends);
            state.friends.data = data.friends;
            syncFriendsMap();
            state.friends.ownProfile = data.own;
            updatePanelHeaderInfo();
            storage.setCachedData(data.friends);
            // 好友数据刷新时间戳（缓存信息卡片展示用，与数据本身分开存储避免改动旧结构）
            _dbSet('sfd_friends_cache_ts', Date.now());
            if (data.own) storage.setCachedOwn(data.own);
            if (data.own && data.own.personaname) document.title = data.own.personaname + ('的好友');
            applyPanelFiltersAndSort();
            applyModalFiltersAndSort();
            setStatusText('共 {total} 位好友'.replace('{total}', data.friends.length));
            applyPageEnhancements(data.friends);
            loadVACFromCache();
            loadLevelFromCache();
            // 仅在本次请求成功后才置位；失败时不置位，自动重试才不会被 autoRefreshFriends 的守卫挡住
            state.friends.fetchedThisPage = true;
        } catch (e) {
            logger.error('数据拉取失败', e);
            setStatusText('获取失败：{msg}'.replace('{msg}', e.message));
        } finally {
            switchStateLoading(false);
            hideProgressBar();
            // 设置页可能有未保存输入，不整页重渲染（与 switchStateLoading 内的保护一致）
            if (state.friends.activeTab !== 'settings') renderActiveTab();
        }
    }

    // ==================== Steam 好友卡片 DOM 注入增强 ====================
    function applyPageEnhancements(friendsData) {
        const dataMap = new Map(friendsData.map(d => [d.steamid, d]));
        const friendBlocks = document.querySelectorAll('.friend_block_v2[data-steamid]');
        let count = 0;
        friendBlocks.forEach(block => {
            const old = block.querySelector('.sfd-enhanced-block');
            if (old) old.remove();
            const sid = block.getAttribute('data-steamid');
            const f = dataMap.get(sid);
            if (!f) return;
            const hasGame = !!f.gameextrainfo;
            const stateCls = getPersonaStateClass(f.personastate, hasGame);

            // 等级 → 头像左下角
            const levelBadge = f.level ? h('span', { class: 'sfd-name-tag-level', title: `Steam Lv.${f.level}`, text: String(f.level) }) : null;
            // 国家 → 昵称右侧
            const countryTag = f.country_name ? h('span', { class: 'sfd-name-tag-country', title: f.country_name, html: f.country_flag || '' }) : null;
            // 好友天数 → 昵称下方（阶梯类现场重算，规避持久化缓存中的旧版类名）
            const daysTag = f.friend_days_text ? h('span', { class: `sfd-name-tag-days ${getDaysClass(f.friend_days) || 'd1'}`, title: '好友于: {date}'.replace('{date}', DateUtils.format(f.friend_since)), text: `🤝${f.friend_days_text}` }) : null;

            // 在线状态 → 下方独立块
            const statusBlock = h('div', { class: 'sfd-enhanced-block' }, [
                ...(hasGame || f.personastate !== 0 ? [h('span', {
                    class: `sfd-etag sfd-etag-status ${stateCls}`,
                    text: hasGame ? `🎮 ${f.gameextrainfo}` : getPersonaStateText(f.personastate)
                })] : [])
            ]);

            const contentBlock = block.querySelector('.friend_block_content');
            if (contentBlock) {
                // 清理旧元素
                contentBlock.querySelectorAll('.sfd-name-tag-country, .sfd-name-tag-days').forEach(el => el.remove());
                const oldWrap = contentBlock.querySelector('.sfd-name-tags');
                if (oldWrap) oldWrap.remove();
                const oldBlock = contentBlock.querySelector('.sfd-enhanced-block');
                if (oldBlock) oldBlock.remove();

                // 清理盾牌（可能在 contentBlock 或父级 friend_block_v2 上）
                const oldShield1 = contentBlock.querySelector('.sfd-vac-shield-page');
                if (oldShield1) oldShield1.remove();
                const oldShield2 = block.querySelector(':scope > .sfd-vac-shield-page');
                if (oldShield2) oldShield2.remove();
                const avatarEl = block.querySelector('.player_avatar');
                if (avatarEl) {
                    const oldLevel = avatarEl.querySelector('.sfd-name-tag-level');
                    if (oldLevel) oldLevel.remove();
                }

                // VAC 盾牌 → friend_block_v2 上（与 renderVACShieldOnPage 一致）
                block.style.position = 'relative';
                block.classList.remove('sfd-card-clean', 'sfd-card-banned', 'sfd-card-devban');
                block.classList.add(f.vac_banned ? 'sfd-card-banned' : f.vac_game_bans > 0 ? 'sfd-card-devban' : 'sfd-card-clean');
                block.appendChild(getVACShieldPageEl(f.vac_banned, f.vac_days_since_last_ban, f.vac_game_bans));

                // 等级 → 头像左下角
                if (avatarEl && levelBadge) {
                    avatarEl.style.position = 'relative';
                    avatarEl.style.overflow = 'visible';
                    avatarEl.appendChild(levelBadge);
                }
                const nameEl = contentBlock.querySelector('.friend_block_name');
                if (nameEl && countryTag) {
                    nameEl.style.display = 'inline-flex';
                    nameEl.style.alignItems = 'center';
                    nameEl.style.gap = '4px';
                    nameEl.appendChild(countryTag);
                }
                const brEl = contentBlock.querySelector('br');
                if (brEl && daysTag) brEl.parentNode.insertBefore(daysTag, brEl);
                else if (daysTag) contentBlock.appendChild(daysTag);

                // 在线状态 → 下方
                const smallText = contentBlock.querySelector('.friend_small_text');
                if (smallText) smallText.after(statusBlock);
                else contentBlock.appendChild(statusBlock);
                count++;
            }

            // 好友卡片点击 → 新标签打开
            const overlay = block.querySelector('a.selectable_overlay[href]');
            if (overlay) {
                overlay.removeAttribute('onclick');
                overlay.setAttribute('target', '_blank');
                overlay.setAttribute('rel', 'noopener');
            }
        });
    }

    /* ================================================================
     *  PART 6 · 社交面板共享基础设施（海报加载与 Tooltip）
     * ================================================================ */

    // ==================== 社交面板共享基础设施（海报加载链 / 三层持久化 / 悬停 Tooltip） ====================
    let dashTipEl = null;
    function dashCapsuleFallback(appid) { return legacyAssetUrl(appid, 'capsule_184x69.jpg'); }

    const DASH_CAPSULE_PATHS = ['capsule_467x181.jpg', 'capsule_231x87.jpg', 'capsule_231x87.png', 'capsule_184x69.jpg', 'capsule_184x69.png', 'header.jpg'];
    const _dashCapsuleGood = new Map();
    const _dashCapsuleVertGood = new Map(); // 竖版库海报(600x900)真实链接持久缓存：新游戏直链 404，只有 API 哈希 URL 可用，持久化后免重复请求 API
    const _dashCapsuleHeaderGood = new Map(); // 大图场景（悬停预览/曲线海报/预测海报）用的 header(460x215) 真实链接
    const _dashCapsuleApiCache = new Map();
    // 纯内存正/负缓存：容量上限 + 插入序淘汰；失败重试节奏由 sfd_capsule_api_fail 的 TTL 控制，淘汰负缓存只是让它更早重试
    // 注意：_dashCapsuleGood / _dashCapsuleHeaderGood / _zhImgGood / _zhImgFailTs 同时是持久化缓存
    // 的内存镜像（IDB dsh 键 / sfd_zh_capsule_cache、以及 GM 备份），淘汰内存会影响持久化语义，故不加上限。
    const DASH_CAPSULE_API_CACHE_MAX = 800;
    function _capCapsuleApiCache(pkey, value) {
        if (_dashCapsuleApiCache.has(pkey)) _dashCapsuleApiCache.delete(pkey);
        _dashCapsuleApiCache.set(pkey, value);
        while (_dashCapsuleApiCache.size > DASH_CAPSULE_API_CACHE_MAX) {
            const oldest = _dashCapsuleApiCache.keys().next().value;
            _dashCapsuleApiCache.delete(oldest);
        }
    }
    const DB_CAPSULE_PREFIX = 'sfd_capsule_';
    const DB_CAPSULE_HDR_PREFIX = 'sfd_capsule_hdr_';
    const DB_CAPSULE_VERT_PREFIX = 'sfd_capsule_vert_';

    // 防抖写入器工厂：schedule() 防抖触发，flush() 立即冲刷（beforeunload 卸载防丢用）
    function _debouncedWriter(writeFn, ms) {
        let timer = null;
        return {
            schedule() { clearTimeout(timer); timer = setTimeout(() => { timer = null; writeFn(); }, ms); },
            flush() { if (timer) { clearTimeout(timer); timer = null; } writeFn(); }
        };
    }

    // Map → GM 扩展存储 JSON 镜像工厂：防抖整包写入（配额超限仅告警跳过，不阻断）+ 启动恢复（仅补缺失项）。
    // 备份格式为扁平 {key: value} JSON，与旧版逐类镜像格式一致（无需迁移）；数字键经 parseKey 还原。
    // 封面真实链接 / 封面大图 / 竖版海报 三类缓存共用本工厂，作为 IndexedDB 被站点清理时的回补通道
    function makeMapBackup(label, gmKey, map, parseKey) {
        const write = () => {
            try {
                const obj = {};
                map.forEach((v, k) => { obj[k] = v; });
                const s = JSON.stringify(obj);
                if (s.length > GM_BK_MAX_BYTES) {
                    logger.warn(`${label}GM备份超出 ${Math.round(GM_BK_MAX_BYTES / 1024)}KB 配额，本次跳过备份 (${Math.round(s.length / 1024)}KB)`);
                } else {
                    GM_setValue(gmKey, s);
                }
            } catch (e) { logger.silent(label + 'GM备份写入失败', e); }
        };
        const writer = _debouncedWriter(write, 2000);
        return {
            schedule() { writer.schedule(); },
            flush() { writer.flush(); },
            restore() {
                try {
                    const s = GM_getValue(gmKey, null);
                    if (!s) return;
                    const obj = JSON.parse(s);
                    let n = 0;
                    Object.entries(obj).forEach(([k, v]) => {
                        const key = parseKey ? parseKey(k) : k;
                        if (v && !map.has(key)) { map.set(key, v); n++; }
                    });
                    if (n) console.log(`%c[SFD] 已从扩展备份恢复 ${n} 条${label}`, 'color:#34d399');
                } catch (e) { logger.silent(label + '备份恢复失败', e); }
            }
        };
    }
    const _capsuleBk = makeMapBackup('封面真实链接', 'sfd_bk_capsule_map', _dashCapsuleGood, Number);
    const _capsuleHdrBk = makeMapBackup('封面大图', 'sfd_bk_capsule_hdr_map', _dashCapsuleHeaderGood, Number);
    const _capsuleVertBk = makeMapBackup('竖版海报', 'sfd_bk_capsule_vert_map', _dashCapsuleVertGood, Number);

    // 三类封面（横版/大图/竖版）持久化工厂：写内存 Map + IndexedDB + 触发对应 GM 防抖备份
    function _makeCapsulePersister(goodMap, dbPrefix, backup) {
        return (appid, url) => {
            if (url && url.startsWith('http')) {
                goodMap.set(appid, url);
                _dbSet(dbPrefix + appid, url);
                backup.schedule();
            }
        };
    }
    const _persistCapsuleUrl = _makeCapsulePersister(_dashCapsuleGood, DB_CAPSULE_PREFIX, _capsuleBk);
    const _persistCapsuleHeaderUrl = _makeCapsulePersister(_dashCapsuleHeaderGood, DB_CAPSULE_HDR_PREFIX, _capsuleHdrBk);
    // 仅存真竖版：header 兜底图不存，Steam 补充官方竖版后可自动替换
    const _persistCapsuleVertUrl = _makeCapsulePersister(_dashCapsuleVertGood, DB_CAPSULE_VERT_PREFIX, _capsuleVertBk);

    // 启动时从 IndexedDB 恢复封面缓存；IndexedDB 被清理时从 GM 扩展备份整体回补
    function _restoreCapsuleCache() {
        Object.keys(_dbCache).forEach(key => {
            if (key.startsWith(DB_CAPSULE_HDR_PREFIX)) {
                const appid = Number(key.slice(DB_CAPSULE_HDR_PREFIX.length));
                if (appid && _dbCache[key]) _dashCapsuleHeaderGood.set(appid, _dbCache[key]);
                return;
            }
            if (key.startsWith(DB_CAPSULE_VERT_PREFIX)) {
                const appid = Number(key.slice(DB_CAPSULE_VERT_PREFIX.length));
                if (appid && _dbCache[key]) _dashCapsuleVertGood.set(appid, _dbCache[key]);
                return;
            }
            if (key.startsWith(DB_CAPSULE_PREFIX)) {
                const appid = Number(key.slice(DB_CAPSULE_PREFIX.length));
                if (appid && _dbCache[key]) _dashCapsuleGood.set(appid, _dbCache[key]);
            }
        });
        _capsuleBk.restore();
        _capsuleHdrBk.restore();
        _capsuleVertBk.restore();
        if (_dashCapsuleGood.size) console.log(`%c[SFD] 封面缓存已恢复 ${_dashCapsuleGood.size} 条`, 'color:#66c0f4');
    }

    // 封面 API 失败负缓存：区分两类失败——确认无资产（未发售/受限/下架）7 天不重试；
    // 网络/限频失败仅 10 分钟（避免一次抖动就把封面拉黑一周）。旧格式纯数字时间戳按网络失败短 TTL 处理，尽快自愈
    const CAPSULE_FAIL_RETRY_TTL = 7 * 864e5;
    const CAPSULE_NETFAIL_RETRY_TTL = 10 * 6e4;
    let _capsuleApiFail = null;
    function _capsuleApiFailMap() {
        if (_capsuleApiFail === null) _capsuleApiFail = _dbGet('sfd_capsule_api_fail', {}) || {};
        return _capsuleApiFail;
    }
    function _capsuleFailHit(rec) {
        if (!rec) return false;
        const now = Date.now();
        if (typeof rec === 'number') return (now - rec) < CAPSULE_NETFAIL_RETRY_TTL;
        return (now - rec.t) < (rec.n ? CAPSULE_NETFAIL_RETRY_TTL : CAPSULE_FAIL_RETRY_TTL);
    }

    function dashFetchCapsuleFromStore(appid, wantHeader) {
        const pkey = wantHeader ? appid + ':h' : String(appid);
        const fails = _capsuleApiFailMap();
        // '' 是失败负缓存：仅当失败时间戳仍在 TTL 内才算命中，超期视为未命中并删除，恢复重试（键名/结构不变）
        if (_dashCapsuleApiCache.has(pkey)) {
            const cached = _dashCapsuleApiCache.get(pkey);
            const stillFailing = _capsuleFailHit(fails[appid]);
            if (cached || stillFailing) return Promise.resolve(cached);
            _dashCapsuleApiCache.delete(pkey);
        }
        // 注意：此处不可用 _dashCapsuleHeaderGood 短路——apiFallback 仅在加载链（含缓存 URL）全部失败后才会进入，
        // 此时旧缓存已确认失效，必须真正请求 appdetails 拿新地址并覆盖持久化，否则失效 URL 死循环导致碎图+重复无效请求
        if (_capsuleFailHit(fails[appid])) return Promise.resolve('');
        return dedupe('capsule:' + pkey, () => SteamAPI.getAppDetails(appid)
            .then(json => {
                let url = ''; const d = json && json[appid];
                if (d && d.success && d.data) {
                    url = wantHeader ? (d.data.header_image || d.data.capsule_image || '') : (d.data.capsule_image || d.data.header_image || '');
                }
                _capCapsuleApiCache(pkey, url);
                if (url) {
                    if (wantHeader) _persistCapsuleHeaderUrl(appid, url);
                    else _persistCapsuleUrl(appid, url);
                    delete fails[appid];
                }
                else { fails[appid] = { t: Date.now(), n: 0 }; _dbSet('sfd_capsule_api_fail', fails); } // 确认无资产：长 TTL
                return url;
            })
            .catch(() => { _capCapsuleApiCache(pkey, ''); fails[appid] = { t: Date.now(), n: 1 }; _dbSet('sfd_capsule_api_fail', fails); return ''; })); // 网络/限频：短 TTL
    }
    // ===== 通用链式图片加载驱动器：chain 逐个尝试 → 耗尽后 apiFallback 取真实 URL（可选）→ finalChain 尾链（可选）→ onGiveUp =====
    // onLoaded(url) 在每次 load 成功时回调（注意：tryZhImage 晚到的中文封面也会触发）；onGiveUp 在全部失败时回调一次
    function dashChainLoad(img, chain, opts) {
        const { apiFallback, finalChain, onGiveUp, onLoaded } = opts || {};
        let ci = 1, fi = 0, stage = 0; // ci 从 1 起：chain[0] 已作为初始 src 尝试，首个 error 直接推进到 chain[1]
        const giveUp = () => { if (onGiveUp) onGiveUp(); };
        const nextFinal = () => {
            if (finalChain && fi < finalChain.length) { stage = 2; img.src = finalChain[fi++]; }
            else giveUp();
        };
        img.addEventListener('error', () => {
            if (stage === 0) {
                if (ci < chain.length) { img.src = chain[ci++]; return; }
                if (!apiFallback) { nextFinal(); return; }
                stage = 1;
                Promise.resolve(apiFallback()).then(url => { if (url) img.src = url; else nextFinal(); }, nextFinal);
                return;
            }
            nextFinal(); // stage 1/2：API URL 或尾链仍失败
        });
        if (onLoaded) img.onload = () => onLoaded(img.src);
        img.src = chain[0];
    }

    // ===== 封面新鲜度后台校验 =====
    // 旧版静态直链对已迁移游戏返回 200 但内容过时，无法从图片本身判别新旧。
    // 凡旧直链加载成功且 img 仍在文档中，就后台请求 appdetails 取官方哈希直链
    // （内容与商店一致），不一致则换图。校验请求走 dashFetchCapsuleFromStore：
    // 会话缓存 + 负缓存 + 进行中去重，同一 appid 一会话最多一次网络请求；
    // 返回的哈希直链由其内部持久化，下次刷新直接命中加载链首位。
    function _isLegacyAssetUrl(url, appid) {
        // 旧版直链：{cdn}/steam/apps/{id}/xxx.jpg（不含 store_item_assets）
        // 新版哈希直链含 /store_item_assets/ 段，两者以该段区分
        return url.indexOf('/steam/apps/' + appid + '/') >= 0 && url.indexOf('/store_item_assets/') < 0;
    }
    const CAPSULE_VERIFY_CONCURRENCY = 3; // 校验请求并发上限（appdetails 非鉴权接口，限流防突发）
    const _capVerifyQueue = [];
    let _capVerifyActive = 0;
    function _capVerifyDrain() {
        while (_capVerifyActive < CAPSULE_VERIFY_CONCURRENCY && _capVerifyQueue.length) {
            _capVerifyActive++;
            _capVerifyQueue.shift()().catch(() => {}).then(() => { _capVerifyActive--; _capVerifyDrain(); });
        }
    }
    function _scheduleCapsuleFreshnessCheck(img, appid, wantHeader) {
        if (!appid || !img.isConnected) return;
        _capVerifyQueue.push(() => dashFetchCapsuleFromStore(appid, wantHeader).then(fresh => {
            // 换图条件：拿到官方直链、img 仍在文档、当前图加载成功（未碎图）、
            // 且与官方直链不同（旧直链已下架或已被兜底链替换时不画蛇添足）；
            // 已替换为中文封面的不覆盖（schinese 资产优先级更高，哈希直链已持久化不影响下次命中）
            if (fresh && img.isConnected && img.naturalWidth > 0
                && img.src !== fresh && img.src.indexOf('_schinese') < 0) img.src = fresh;
        }));
        _capVerifyDrain();
    }

    // ===== 大图（header 460x215）加载：已解析哈希直链 → CDN header → CDN capsule → Store API 兜底 =====
    // 悬停预览 / 打折曲线海报 / 预测海报 / 横版网格海报共用。
    // ⚠️ 旧版静态直链（/steam/apps/{id}/header.jpg 等）对已迁移到新版资产系统的游戏会返回
    // 200 但内容过时（Steam 不再更新旧路径文件），客户端无法从图片本身判别——因此旧直链
    // 加载成功后不持久化，并触发后台 API 校验换新图（见 _scheduleCapsuleFreshnessCheck）
    function dashLoadPosterImg(img, appid, onGiveUp, heroFirst) {
        const hdr = _dashCapsuleHeaderGood.get(appid);
        const chain = [];
        // 已解析的哈希直链优先：内容与商店一致，且免去直链猜测请求
        if (hdr) chain.push(hdr);
        if (heroFirst) chain.push(legacyAssetUrl(appid, 'library_hero.jpg'));
        chain.push(legacyAssetUrl(appid, 'header.jpg'));
        chain.push(legacyAssetUrl(appid, 'capsule_467x181.jpg'));
        chain.push(dashCapsuleFallback(appid));
        dashChainLoad(img, chain, {
            apiFallback: () => dashFetchCapsuleFromStore(appid, true),
            onGiveUp,
            // 成功 URL 统一持久化（幂等）：仅持久化哈希真实链接（旧直链不持久化，防止旧图被缓存后
            // 永久显示）；旧直链命中时走后台新鲜度校验，校验结果由 dashFetchCapsuleFromStore 持久化，
            // 下次刷新该地址直接进入加载链首位命中
            onLoaded: url => {
                if (!url) return;
                if (url !== hdr) {
                    if (_isLegacyAssetUrl(url, appid)) _scheduleCapsuleFreshnessCheck(img, appid, true);
                    else _persistCapsuleHeaderUrl(appid, url);
                } else if (_isLegacyAssetUrl(url, appid)) {
                    // 旧版本曾把旧直链持久化为"真实链接"（缓存已被旧图污染）——同样触发后台校验自愈
                    _scheduleCapsuleFreshnessCheck(img, appid, true);
                }
            }
        });
    }

    // ===== 竖版库海报（library_600x900，600x900 竖向宣传图）加载 =====
    // 直链链（4 CDN × 2x/标准，参考库展示脚本 coverChainUrls）→ GetItems API 哈希资产 → header.jpg 兜底
    // 新游戏直链已迁移至哈希子目录（不可猜测），仅能通过 IStoreBrowseService/GetItems(include_assets) 获取真实竖版 URL
    const _verticalPosterApiCache = new Map();  // appid -> 哈希竖版 URL；'' 为会话内负缓存，避免重复请求
    function dashFetchVerticalPosterFromApi(appid) {
        const key = String(appid);
        if (_verticalPosterApiCache.has(key)) return Promise.resolve(_verticalPosterApiCache.get(key));
        const input = {
            ids: [{ appid: Number(appid) }],
            context: { language: 'schinese', country_code: 'CN', steam_realm: 1 },
            data_request: { include_assets: true }
        };
        const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
        return dedupe('vposter:' + key, () => requestSteamAPI(url).then(json => {
            const si = json && json.response && json.response.store_items && json.response.store_items[0];
            const assets = si && si.assets;
            const path = assets && (assets.library_capsule_2x || assets.library_capsule); // library_capsule_2x 即 600x900 竖版
            const fmt = assets && assets.asset_url_format;
            let u = '';
            if (path && fmt && fmt.indexOf('${FILENAME}') >= 0) {
                u = `https://shared.cloudflare.steamstatic.com/store_item_assets/${fmt.replace('${FILENAME}', path)}`;
            }
            _verticalPosterApiCache.set(key, u);
            return u;
        }).catch(() => { _verticalPosterApiCache.set(key, ''); return ''; }));
    }
    function dashLoadVerticalPosterImg(img, appid) {
        const { wrapper } = wrapImgWithLoader(img, appid); // 与普通海报一致：包 loader wrapper 提供加载动画
        const cf = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}`;
        const ak = `https://cdn.akamai.steamstatic.com/steam/apps/${appid}`;
        const sha = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}`;
        const sfy = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}`;
        // 持久缓存的真竖版 URL 优先（命中则免走 API）；失效会经 onerror 自动回退后续链并覆盖更新
        const good = _dashCapsuleVertGood.get(appid);
        const chain = good ? [good] : [];
        chain.push(
            `${cf}/library_600x900_2x.jpg`, `${cf}/library_600x900.jpg`,
            `${ak}/library_600x900_2x.jpg`, `${ak}/library_600x900.jpg`,
            `${sha}/library_600x900_2x.jpg`, `${sha}/library_600x900.jpg`,
            `${sfy}/library_600x900_2x.jpg`, `${sfy}/library_600x900.jpg`
        );
        // header 兜底（API 也拿不到竖版资产时）；不持久化，保留 Steam 补官方竖版后的自动替换能力
        const headers = [`${cf}/header.jpg`, `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`];
        dashChainLoad(img, chain, {
            apiFallback: () => dashFetchVerticalPosterFromApi(appid),
            finalChain: headers,
            onLoaded: url => {
                // 验证加载成功后持久化真实竖版 URL（header 兜底不存）
                if (url && url.indexOf('header') < 0 && url !== _dashCapsuleVertGood.get(appid)) _persistCapsuleVertUrl(appid, url);
                _markLoaded(wrapper);
            },
            onGiveUp: () => { img.onload = null; _markBroken(wrapper); }
        });
        return wrapper;
    }

    // ===== 横版网格海报（header 460x215）加载：与悬停预览同源同比例（2.14:1），替代过窄的 capsule_231x87 =====
    // 复用 dashLoadPosterImg 的回退链（header → 缓存真实链接 → capsule_467x181 → Store API），外包 loader wrapper 提供加载动画
    function dashLoadWidePosterImg(img, appid) {
        const { wrapper } = wrapImgWithLoader(img, appid);
        dashLoadPosterImg(img, appid, () => _markBroken(wrapper));
        img.addEventListener('load', () => _markLoaded(wrapper));
        return wrapper;
    }

    // 创建胶囊图破碎占位图标
    function _makeBrokenIcon(small) {
        const icon = h('div', { class: 'sfd-img-broken-icon' + (small ? ' sfd-img-broken-sm' : ''), html: ICONS.steam });
        return icon;
    }
    // 标记 wrapper 为加载完成
    function _markLoaded(wrapper) { wrapper.classList.add('sfd-img-loaded'); }
    // 标记 wrapper 为碎图
    function _markBroken(wrapper, small) { wrapper.classList.add('sfd-img-broken'); wrapper.appendChild(_makeBrokenIcon(small)); }

    // 创建带科技感加载骨架的图片 wrapper
    function createImgWrapper(appid, className) {
        const wrapper = h('div', { class: 'sfd-img-wrapper' + (className ? ' ' + className : '') });
        const img = h('img', { alt: '', loading: 'lazy', dataset: { appid: String(appid) } });
        wrapper.appendChild(img);
        return { wrapper, img };
    }

    // 为已有的 img 元素包裹 wrapper（用于 dashLoadCapsule 等场景）
    function wrapImgWithLoader(img, appid, wrapperClass) {
        if (img.parentElement && img.parentElement.classList.contains('sfd-img-wrapper')) return { wrapper: img.parentElement, img };
        const wrapper = h('div', { class: 'sfd-img-wrapper' + (wrapperClass ? ' ' + wrapperClass : '') });
        wrapper.dataset.appid = String(appid);
        if (img.parentElement) {
            img.parentElement.replaceChild(wrapper, img);
        }
        wrapper.appendChild(img);
        return { wrapper, img };
    }

    function dashLoadCapsule(img, appid) {
        // 确保图片在 wrapper 中
        const { wrapper } = wrapImgWithLoader(img, appid, 'sfd-img-cap');
        const chain = []; const good = _dashCapsuleGood.get(appid);
        if (good) chain.push(good);
        DASH_CAPSULE_PATHS.forEach(p => chain.push(legacyAssetUrl(appid, p)));
        chain.push(newAssetUrl(appid, 'capsule_184x69.jpg'));
        dashChainLoad(img, chain, {
            apiFallback: () => dashFetchCapsuleFromStore(appid),
            // 仅持久化哈希真实链接；旧直链命中走后台新鲜度校验（同 dashLoadPosterImg），
            // 防止已迁移游戏的过时旧图被缓存后永久显示
            onLoaded: url => {
                if (!url) { _markLoaded(wrapper); return; }
                if (url !== _dashCapsuleGood.get(appid)) {
                    if (_isLegacyAssetUrl(url, appid)) _scheduleCapsuleFreshnessCheck(img, appid, false);
                    else _persistCapsuleUrl(appid, url);
                } else if (_isLegacyAssetUrl(url, appid)) {
                    // 旧版本污染缓存的自愈：持久化的"真实链接"本身是旧直链 → 后台校验换新
                    _scheduleCapsuleFreshnessCheck(img, appid, false);
                }
                _markLoaded(wrapper);
            },
            onGiveUp: () => { img.onload = null; img.onerror = null; img.style.display = 'none'; _markBroken(wrapper); }
        });
        // 异步尝试中文封面，成功则替换
        tryZhImage(img, appid, 'capsule_184x69_schinese.jpg');
        return wrapper;
    }

    // 通用图片加载：自动包裹 wrapper，带加载态和碎图处理
    function loadGameImage(wrapperOrImg, appid, primaryUrl, fallbackUrl, wrapperClass, small, zhFile) {
        const isImg = wrapperOrImg.tagName === 'IMG';
        const img = isImg ? wrapperOrImg : wrapperOrImg.querySelector('img') || h('img', { alt: '', loading: 'lazy' });
        let wrapper;
        if (isImg) {
            wrapper = wrapImgWithLoader(wrapperOrImg, appid, wrapperClass).wrapper;
        } else {
            wrapper = wrapperOrImg;
            if (!wrapper.classList.contains('sfd-img-wrapper')) wrapper.classList.add('sfd-img-wrapper');
            if (wrapperClass) wrapper.classList.add(wrapperClass);
            if (!wrapper.contains(img)) wrapper.appendChild(img);
        }
        wrapper.dataset.appid = String(appid);
        dashChainLoad(img, fallbackUrl ? [primaryUrl, fallbackUrl] : [primaryUrl], {
            onLoaded: () => _markLoaded(wrapper),
            onGiveUp: () => { img.onload = null; img.onerror = null; _markBroken(wrapper, small); }
        });
        if (zhFile) {
            tryZhImage(img, appid, zhFile);
        }
    }

    // ===== 异步中文封面加载（结果持久化：成功永久保留，失败 7 天后重试，避免每次页面加载都发探测请求）=====
    const _zhImgGood = new Map();    // "appid|zhFileName" -> 中文封面URL
    const _zhImgFailTs = new Map();  // "appid|zhFileName" -> 失败时间戳
    const _zhCacheWriter = _debouncedWriter(_writeZhCapsuleCache, 3000); // 防抖写盘；beforeunload 冲刷防丢
    function _writeZhCapsuleCache() {
        const good = {}, fail = {};
        _zhImgGood.forEach((url, k) => { good[k] = url; });
        _zhImgFailTs.forEach((ts, k) => { fail[k] = ts; });
        _dbSet('sfd_zh_capsule_cache', { good, fail });
    }
    function _restoreZhCapsuleCache() {
        const c = _dbGet('sfd_zh_capsule_cache', null);
        if (!c) return;
        const now = Date.now();
        let g = 0, f = 0;
        Object.entries(c.good || {}).forEach(([k, url]) => { if (url) { _zhImgGood.set(k, url); g++; } });
        Object.entries(c.fail || {}).forEach(([k, ts]) => { if (ts && now - ts < CAPSULE_FAIL_RETRY_TTL) { _zhImgFailTs.set(k, ts); f++; } });
        if (g || f) console.log(`%c[SFD] 中文封面缓存已恢复 ${g} 条成功 / ${f} 条失败记录`, 'color:#66c0f4');
    }
    function tryZhImage(img, appid, zhFileName) {
        if (!appid) return;
        const ck = appid + '|' + zhFileName;
        const cached = _zhImgGood.get(ck);
        if (cached) { img.src = cached; return; }
        if (_zhImgFailTs.has(ck)) return;
        const zhUrl = newAssetUrl(appid, zhFileName);
        const tester = new Image();
        tester.onload = () => { _zhImgGood.set(ck, zhUrl); img.src = zhUrl; _zhCacheWriter.schedule(); };
        tester.onerror = () => { _zhImgFailTs.set(ck, Date.now()); _zhCacheWriter.schedule(); };
        tester.src = zhUrl;
    }
    function dashTip(html, x, y) {
        if (!dashTipEl) { dashTipEl = h('div', { class: 'sfd-dash-tip' }); document.body.appendChild(dashTipEl); }
        // 不能用 innerHTML 比较：浏览器会把 style="#94a3b8" 序列化成 rgb(...)，永远不等 → 每次 mousemove 重建 tooltip；与上次源串比较
        if (dashTipEl.__lastHtml !== html) {
            dashTipEl.__lastHtml = html;
            dashTipEl.innerHTML = html;
            dashTipEl.querySelectorAll('img').forEach(im => im.addEventListener('error', () => { const a = im.dataset.appid; if (a && !im.dataset.fb) { im.dataset.fb = '1'; im.src = dashCapsuleFallback(a); } else im.remove(); }));
        }
        dashTipEl.style.display = 'block';
        positionFloatingEl(dashTipEl, x, y, 14);
    }
    function dashTipHide() { if (dashTipEl) dashTipEl.style.display = 'none'; }

    function positionFloatingEl(el, x, y, pad) {
        const rect = el.getBoundingClientRect();
        let left = x + pad, top = y + pad;
        if (left + rect.width > window.innerWidth - 10) left = x - rect.width - pad;
        if (left < 4) left = 4;
        if (top + rect.height > window.innerHeight - 10) top = y - rect.height - pad;
        if (top < 4) top = 4;
        el.style.left = left + 'px';
        el.style.top = top + 'px';
    }

    function openStoreApp(appid) {
        window.open(`https://store.steampowered.com/app/${appid}`, '_blank', 'noopener,noreferrer');
    }

    // 海报卡片悬停预览通用绑定：tooltip 内容 + 一次性懒加载真实海报 + 跟随/隐藏（系列海报/对比弹窗/时间线卡片共用）
    function bindPosterHoverTip(el, tip, appid) {
        el.addEventListener('mouseenter', e => {
            dashTip(tip, e.clientX, e.clientY);
            const im = dashTipEl && dashTipEl.querySelector('img[data-appid]');
            if (im && !im.dataset.posterLoad) { im.dataset.posterLoad = '1'; dashLoadPosterImg(im, appid, () => im.remove()); }
        });
        el.addEventListener('mousemove', e => dashTip(tip, e.clientX, e.clientY));
        el.addEventListener('mouseleave', dashTipHide);
    }
    // —— 数据获取 ——
    async function dashFetchRecent(sid) {
        const data = await SteamAPI.getRecentGamesLegacy(sid);
        const resp = data && data.response;
        if (!resp || Object.keys(resp).length === 0) return { games: [], private: true };
        return { private: false, games: (resp.games || []).map(g => ({ appid: g.appid, name: g.name || `App ${g.appid}`, playtime_2weeks: g.playtime_2weeks || 0, playtime_forever: g.playtime_forever || 0, img_icon_url: g.img_icon_url || '' })) };
    }
    async function fetchOwnedGamesCached(sid, force) {
        const now = Date.now();
        // 永久缓存：请求完毕永久保留（无TTL），仅 force（好友窗口手动刷新/好友窗口手动刷新）才重新请求
        const c = storage.getOwnedGameCache(sid);
        if (!force && c && !c.error) return c;
        try {
            const data = await SteamAPI.getOwnedGamesLegacy(sid);
            const resp = data && data.response;
            if (!resp || typeof resp.game_count !== 'number' || resp.game_count === 0) {
                const r = { sid, games: [], game_count: 0, totalMinutes: 0, private: true, ts: now };
                storage.setOwnedGameCache(sid, r);
                const summary = storage.getOwnedGamesSummary(); summary[sid] = { ts: now, game_count: 0, totalMinutes: 0, private: true }; summary._ts = now; storage.setOwnedGamesSummary(summary);
                return r;
            }
            let total = 0;
            const games = (resp.games || []).map(g => { total += g.playtime_forever || 0; return { appid: g.appid, name: g.name || `App ${g.appid}`, playtime_forever: g.playtime_forever || 0, img_icon_url: g.img_icon_url || '', rtime_last_played: g.rtime_last_played || 0 }; });
            const r = { sid, games, game_count: resp.game_count, totalMinutes: total, private: false, ts: now };
            storage.setOwnedGameCache(sid, r);
            const summary = storage.getOwnedGamesSummary(); summary[sid] = { ts: now, game_count: r.game_count, totalMinutes: r.totalMinutes, private: false }; summary._ts = now; storage.setOwnedGamesSummary(summary);
            return r;
        } catch (e) {
            return { sid, games: [], game_count: 0, totalMinutes: 0, private: false, error: true, ts: now };
        }
    }
    // 共享：入库动态timeline对比记录（好友窗口共用）
    function recordTimeline(sid, cached) {
        try {
            const allGames = (cached.games || []).map(g => ({ appid: g.appid, name: g.name || `App ${g.appid}`, playtime_forever: g.playtime_forever || 0, img_icon_url: g.img_icon_url || '' }));
            const currentAppIds = allGames.map(g => g.appid);
            const checkTs = Date.now();
            const totalGames = cached.game_count || allGames.length;
            let timeline = storage.getTimeline(sid);
            // 兜底：IndexedDB 缺失但 GM 扩展备份仍在时先恢复，避免误判"首次记录"而清空全部历史
            if (!timeline || !Array.isArray(timeline.records)) {
                const bk = _gmBkRead('sfd_timeline_' + sid);
                if (bk && Array.isArray(bk.records)) { timeline = bk; storage.setTimeline(sid, bk); }
            }
            let isFirst = false; let newAppIds = [];
            if (!timeline) {
                isFirst = true;
                timeline = { latestAppIds: currentAppIds, gameInfo: Object.fromEntries(allGames.map(g => [g.appid, { name: g.name, img_icon_url: g.img_icon_url }])), records: [{ ts: checkTs, type: 'first', totalGames }] };
            } else {
                // 可疑部分数据保护：Steam API 偶发返回不完整列表（总数骤降过半且原库不小），
                // 此时跳过对比与写回，防止污染永久记录（假"新增"泛滥/基准被缩小）
                const lastTotal = timeline.records.length ? (timeline.records[timeline.records.length - 1].totalGames || 0) : (timeline.latestAppIds || []).length;
                if (lastTotal >= 50 && totalGames < lastTotal * 0.5) {
                    logger.warn(`入库动态跳过可疑数据：${sid} 上次 ${lastTotal} 款，本次仅 ${totalGames} 款`);
                    return { timeline: timeline.records, gameInfo: timeline.gameInfo, total: lastTotal, isFirst, allGames, newAppIds: [] };
                }
                const oldSet = new Set(timeline.latestAppIds);
                newAppIds = currentAppIds.filter(id => !oldSet.has(id));
                if (!timeline.gameInfo) timeline.gameInfo = {};
                allGames.forEach(g => { if (newAppIds.includes(g.appid) && !timeline.gameInfo[g.appid]) timeline.gameInfo[g.appid] = { name: g.name, img_icon_url: g.img_icon_url }; });
                timeline.records.push({ ts: checkTs, type: 'check', newAppIds, totalGames });
                timeline.latestAppIds = currentAppIds;
            }
            storage.setTimeline(sid, timeline);
            return { timeline: timeline.records, gameInfo: timeline.gameInfo, total: totalGames, isFirst, allGames, newAppIds };
        } catch (e) { logger.warn('记录入库动态失败', e); return null; }
    }
    async function fetchRecentCached(sid, force) {
        const cache = storage.getRecentCache() || {};
        const c = cache[sid]; const now = Date.now();
        if (!force && c && now - c.ts < RECENT_TTL && !c.error) return c;
        try {
            const r = await dashFetchRecent(sid);
            r.ts = now; cache[sid] = r; cache._ts = now; storage.setRecentCache(cache);
            return r;
        } catch (e) {
            return { games: [], error: true, ts: now };
        }
    }
    /* ================================================================
     *  PART 7 · 家庭组浮窗（动态获取 / 价值估算 / 各 Tab 图表 / 愿望单 / 精品与系列）
     * ================================================================ */

    // ==================== 家庭组游玩动态 ====================
    async function fetchRecentlyPlayedGames(steamid) {
        try {
            const data = await SteamAPI.getRecentGames(steamid);
            if (data && data.response) {
                return {
                    total_count: data.response.total_count || 0,
                    games: (data.response.games || []).map(g => ({
                        appid: g.appid,
                        name: g.name,
                        playtime_2weeks: g.playtime_2weeks || 0,
                        playtime_forever: g.playtime_forever || 0,
                        img_icon_url: g.img_icon_url || ''
                    }))
                };
            }
        } catch (e) {
            logger.warn('获取最近游玩失败', e);
        }
        return null;
    }

    async function loadFamilyPlayActivity(steamid, forceRefresh = false) {
        // 检查缓存
        if (!forceRefresh) {
            const cached = storage.getFamilyPlayActivityCache();
            if (cached && cached.steamid === steamid && Date.now() - cached.timestamp < FAMILY_PLAY_TTL) {
                state.family.playActivity = cached.data;
                state.family.playActivityFailed = false;
                return true;
            }
        }

        state.family.playActivityLoading = true;
        const fi = state.family.info;
        if (!fi || !fi.family_member || fi.family_member.length === 0) {
            state.family.playActivityLoading = false;
            return false;
        }

        // 确保有 ownProfile：优先内存，其次缓存，最后实时获取（和好友列表面板一样的数据来源）
        if (!state.friends.ownProfile) {
            const cachedOwn = storage.getCachedOwn();
            if (cachedOwn && cachedOwn.steamid === String(steamid)) {
                state.friends.ownProfile = cachedOwn;
            } else {
                try {
                    const apiKey = storage.getApiKey();
                    if (apiKey) {
                        const sumData = await SteamAPI.getSummary(steamid);
                        if (sumData.response && sumData.response.players && sumData.response.players.length > 0) {
                            const s = sumData.response.players[0];
                            const countryInfo = getCountryInfo(s.loccountrycode);
                            const levelCache = storage.getLevelCache();
                            state.friends.ownProfile = {
                                steamid: steamid, personaname: s.personaname,
                                avatar: s.avatarmedium || s.avatar,
                                avatarfull: s.avatarfull || s.avatar || '',
                                personastate: s.personastate !== undefined ? s.personastate : 0,
                                gameextrainfo: s.gameextrainfo || '',
                                loccountrycode: s.loccountrycode || '',
                                country_name: countryInfo ? countryInfo.name : '',
                                country_flag: countryInfo ? countryInfo.flag : '',
                                level: levelCache[steamid] || 0,
                                profileurl: s.profileurl || `https://steamcommunity.com/profiles/${steamid}/`,
                                timecreated: s.timecreated || 0
                            };
                            storage.setCachedOwn(state.friends.ownProfile);
                        }
                    }
                } catch (e) { logger.warn('获取游玩动态自身资料失败', e); }
            }
        }

        try {
            // 游玩动态走 GetRecentlyPlayedGames（API key 鉴权）：
            // 请求在 try 内 await，被拒（断网/CSP）时异常不会逃逸出函数，playActivityLoading 不会永久卡住
            if (!storage.getApiKey()) {
                state.family.playActivityLoading = false;
                return false;
            }

            const result = {};
            const members = fi.family_member;
            // 批量获取每个成员最近游玩的游戏
            const promises = members.map(async (member) => {
                try {
                    const data = await fetchRecentlyPlayedGames(member.steamid);
                    if (data) {
                        result[member.steamid] = {
                            games: data.games,
                            memberName: member.userName,
                            total_count: data.total_count
                        };
                    }
                } catch (e) {
                    logger.warn('获取游玩动态失败: ' + member.steamid, e);
                }
            });

            await Promise.all(promises);

            // 全部成员都失败（限流/断网）时按失败处理：不写状态、不缓存 24h"全员无游玩"假象，
            // 让失败标志/错误态接管（成员各自无游戏时 data.games 为空数组，result 仍非空，不受影响）
            if (Object.keys(result).length === 0) {
                state.family.playActivityLoading = false;
                return false;
            }

            // 会话校验（D1）：await 期间用户可能已切换账号/重开浮窗，
            // 此时 result 属于旧账号的成员键，写进 state 会让新账号全员显示「近2周无游玩记录」。
            // 调用侧的 popupSteamid 比对只能挡住重渲染，挡不住这里的写坏 state 与缓存，故必须在此拦。
            const sessionSid = state.family.popupSteamid == null ? '' : String(state.family.popupSteamid);
            if (sessionSid && sessionSid !== String(steamid)) {
                logger.silent('游玩动态会话已变化，丢弃过期结果: ' + steamid + ' -> ' + sessionSid);
                state.family.playActivityLoading = false;
                return false;
            }

            state.family.playActivity = result;
            state.family.playActivityFailed = false;
            state.family.playActivityLoading = false;

            // 缓存结果
            storage.setFamilyPlayActivityCache({
                steamid,
                data: result,
                timestamp: Date.now()
            });

            return true;
        } catch (e) {
            logger.error('加载家庭组游玩动态失败', e);
            state.family.playActivityLoading = false;
            state.family.playActivityFailed = true;
            return false;
        }
    }

    // ==================== 家庭组价值估算 ====================

    // 从 Steam 页面 DOM 读取真实好友总数（.friends_count 的 value 属性）
    function getSteamFriendsCount() {
        const el = document.querySelector('.profile_friends .friends_count');
        if (el) {
            const val = parseInt(el.getAttribute('value') || el.textContent || '0', 10);
            if (val > 0) return val;
        }
        // 回退：使用 g_rgCounts
        try {
            if (typeof g_rgCounts !== 'undefined' && g_rgCounts.cFriends) return g_rgCounts.cFriends;
        } catch (e) { logger.silent('g_rgCounts 读取失败', e); }
        return state.friends.data ? state.friends.data.length : 0;
    }

    // 从 Steam 页面 DOM 读取好友上限
    function getSteamFriendsLimit() {
        const el = document.querySelector('.profile_friends .friends_limit');
        if (el) {
            const val = parseInt(el.textContent || '0', 10);
            if (val > 0) return val;
        }
        // 回退：按等级估算
        const lvl = (state.friends.ownProfile && state.friends.ownProfile.level) || 0;
        return 300 + lvl * 5;
    }

    // ==================== 游戏库浮窗（精品游戏 / 系列游戏） ====================
    let gamelibPopupEl = null;

    function showGameLibraryPopup() {
        // 复用家庭组数据源：精品游戏/系列游戏均基于共享游戏库 + 成员数据计算
        ensureFamilyPopupSteamid();

        if (!gamelibPopupEl) {
            const modal = createModal({
                id: 'sfd-gamelib-popup',
                cls: 'sfd-gamelib-popup',
                noOutsideClick: true,
                headerCls: 'sfd-family-header sfd-gamelib-header',
                persistent: true,
                headerContent: h('div', { class: 'sfd-pl-head-main' }, [
                    h('h3', { html: `${ICONS.grid} ${'游戏库'}` }),
                    h('div', { class: 'sfd-pl-tabs-slot', id: 'sfd-gamelib-tabs-slot' })
                ]),
                headerActions: [
                    h('span', { class: 'sfd-dash-updated', id: 'sfd-gamelib-updated', text: '' }),
                    h('button', {
                        class: 'sfd-series-detail-btn', html: ICONS.barChart,
                        id: 'sfd-gamelib-humble-btn', style: { display: 'none' },
                        title: 'Humble Choice 分析入库',
                        onClick: e => openHumbleChoiceAnalysis(e.currentTarget)
                    }),
                    createRefreshBtn(() => { refreshGameLibraryWithProgress().catch(() => {}); })
                ],
                showProgress: true,
                progressId: 'sfd-gamelib-progress',
                progressBarId: 'sfd-gamelib-progress-bar',
                contentId: 'sfd-gamelib-content',
                exclusions: ['.sfd-trigger-gamelib', '.sfd-panel', '.sfd-modal', '#sfd-family-popup', '#sfd-pl-popup', '#sfd-member-games-popup', '#sfd-month-games-popup', '#sfd-my90-games-popup', '#sfd-member90-games-popup', '#sfd-compare-popup', '#sfd-contrib-overlay', '.sfd-series-detail'],
                scrollSelector: '.sfd-gamelib-content, .sfd-stress-scroll, .sfd-wf-scroll, .sfd-series-view-scroll'
            });
            gamelibPopupEl = modal.overlay;
        }

        gamelibPopupEl.classList.add('sfd-show');

        const content = gamelibPopupEl.querySelector('#sfd-gamelib-content');

        // 好友数据缺失时后台静默拉取（卡片拥有者头像/名称依赖好友数据）
        if (!state.friends.data.length) autoRefreshFriends();

        // 有共享缓存直接渲染，缓存过期则后台静默刷新
        const cached = storage.getFamilyCache();
        if (cached && String(cached.steamid) === String(state.family.popupSteamid) && cached.familyInfo && cached.familyGameList) {
            state.family.info = cached.familyInfo;
            state.family.gameList = cached.familyGameList;
            renderGameLibraryPopup();
            ensureFamilyAvatars().catch(() => {});
            const cacheTime = cached.timestamp || 0;
            if (Date.now() - cacheTime > FAMILY_REFRESH_COOLDOWN) {
                refreshGameLibraryWithProgress().catch(() => {});
            }
        } else {
            content.replaceChildren(createLoadingEl('正在加载游戏库数据…', '#06cfbe', 'sfd-gamelib-loading'));
            refreshGameLibraryWithProgress().catch(() => {
                if (!content.isConnected) return;
                content.innerHTML = '';
                content.appendChild(h('div', { class: 'sfd-family-empty', style: { textAlign: 'center', padding: '40px 20px' } }, [
                    h('div', { style: { fontSize: '15px', fontWeight: '600', color: '#f59e0b', marginBottom: '8px' }, text: '无法获取游戏库数据'}),
                    h('div', { style: { fontSize: '13px', color: '#c7d5e0', marginBottom: '12px' }, text: '请访问 Steam 商店页面并登录'}),
                    h('button', {
                        class: 'sfd-btn sfd-btn-primary',
                        text: '前往 Steam 商店',
                        onClick: () => {
                            window.open('https://store.steampowered.com', '_blank', 'noopener,noreferrer');
                            content.replaceChildren(createLoadingEl('正在重新加载游戏库数据…', '#06cfbe', 'sfd-gamelib-loading'));
                            refreshGameLibraryWithProgress().catch(() => {});
                        }
                    })
                ]));
            });
        }
    }

    // 游戏库窗口的进度条刷新（复用家庭组刷新流程，仅切换进度条与重渲染目标）
    function refreshGameLibraryWithProgress() {
        return refreshFamilyWithProgress({
            progressId: 'sfd-gamelib-progress',
            progressBarId: 'sfd-gamelib-progress-bar',
            rerender: renderGameLibraryPopup,
            manual: true
        });
    }

    // 游戏 Tab 面板 DOM 缓存（Tab 切换复用，避免海报 img 重建重复请求；数据更新时清空）
    const _gamelibPanelCache = { stress: null, series: null, humble: null, tga: null };
    function renderGameLibraryPopup(preferCache) {
        if (!gamelibPopupEl || !state.family.info || !state.family.gameList) return;
        const content = gamelibPopupEl.querySelector('#sfd-gamelib-content');
        if (!content) return;
        const updatedEl = document.getElementById('sfd-gamelib-updated');
        if (updatedEl) {
            const cached = storage.getFamilyCache();
            updatedEl.textContent = (cached && cached.timestamp)
                ? ('更新于 ') + new Date(cached.timestamp).toLocaleString(locale, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
                : '';
        }
        const tabs = h('div', { class: 'sfd-pl-tabs', id: 'sfd-gamelib-tabs' }, [
            h('button', { class: `sfd-pl-tab ${state.gamelib.activeTab === 'stress' ? 'active' : ''}`, html: ICONS.flame, onClick: () => { state.gamelib.activeTab = 'stress'; renderGameLibraryPopup(true); } }, [h('span', { text: '精品游戏'})]),
            h('button', { class: `sfd-pl-tab ${state.gamelib.activeTab === 'series' ? 'active' : ''}`, html: ICONS.grid, onClick: () => { state.gamelib.activeTab = 'series'; renderGameLibraryPopup(true); } }, [h('span', { text: '系列游戏'})]),
            h('button', { class: `sfd-pl-tab ${state.gamelib.activeTab === 'humble' ? 'active' : ''}`, html: ICONS.package, onClick: () => { state.gamelib.activeTab = 'humble'; renderGameLibraryPopup(true); } }, [h('span', { text: 'Humble Choice' })]),
            h('button', { class: `sfd-pl-tab ${state.gamelib.activeTab === 'tga' ? 'active' : ''}`, html: ICONS.trophy, onClick: () => { state.gamelib.activeTab = 'tga'; renderGameLibraryPopup(true); } }, [h('span', { text: 'TGA' })])
        ]);
        // Tab 面板 DOM 缓存：纯 Tab 切换（preferCache）时复用已构建面板，img 节点保活不再重复请求海报；
        // 未命中只构建当前 Tab（不清其他 Tab 缓存——数据级变化由各数据回调显式清理自己 Tab 的缓存）
        const key = state.gamelib.activeTab;
        let tabPanel = preferCache ? _gamelibPanelCache[key] : null;
        if (!tabPanel) {
            const tabContent = state.gamelib.activeTab === 'series' ? renderFamilySeriesTab()
                : state.gamelib.activeTab === 'humble' ? renderHumbleChoiceTab()
                : state.gamelib.activeTab === 'tga' ? renderTgaTab()
                : renderStressFamilyTab();
            // 系列 Tab 的统一界面自带滚动区（.sfd-wf-scroll / .sfd-series-view-scroll），外层不可再滚
            tabPanel = h('div', {
                class: 'sfd-family-tab-panel active sfd-family-scroll'
                    + (state.gamelib.activeTab === 'series' ? ' sfd-family-tab-panel-noscroll' : '')
            });
            tabPanel.appendChild(tabContent);
            _gamelibPanelCache[key] = tabPanel;
        }
        // 标签栏位于标题栏（headerContent 中的 slot），与「我的游戏库」保持一致
        const tabsSlot = document.getElementById('sfd-gamelib-tabs-slot');
        if (tabsSlot) { tabsSlot.innerHTML = ''; tabsSlot.appendChild(tabs); }
        // 分析入库按钮仅 Humble Choice Tab 显示（位于标题栏刷新按钮左侧）
        const humbleBtn = gamelibPopupEl.querySelector('#sfd-gamelib-humble-btn');
        if (humbleBtn) humbleBtn.style.display = state.gamelib.activeTab === 'humble' ? '' : 'none';
        content.replaceChildren(tabPanel);
    }

    // ==================== 家庭组浮窗 ====================
    let familyPopupEl = null;

    function showFamilyPopup(steamid) {
        // 换账号/换家庭组时重置愿望单页内状态：wlState 是模块级变量且仅 data 为空时才校验 steamid，
        // 不重置会把上一个人的数据与筛选条件直接带过来
        if (showFamilyPopup._lastSid && showFamilyPopup._lastSid !== String(steamid)) {
            wlState.data = null; wlState.loading = false; wlState.filter = 'all';
            wlState.kpiFilter = 'all'; wlState.memberFilter = null; wlState.page = 1; wlState.updatedAt = 0;
            // _fetchStarted/progress 不重置会导致新账号因"已在加载"而不发请求、进度停在旧任务上
            wlState._fetchStarted = false; wlState.progress = null;
        }
        showFamilyPopup._lastSid = String(steamid);
        state.family.popupSteamid = steamid;
        state.family.activeTab = 'chart';
        state.family.dynamicPage = 1;
        state.family.dynamicSelectedMembers = null; // 清掉上次会话残留的独占筛选
        state.family.playActivity = null;
        state.family.playActivityLoading = false;
        state.family.playActivityFailed = false;

        if (!familyPopupEl) {
            const modal = createModal({
                id: 'sfd-family-popup',
                cls: 'sfd-family-popup',
                noOutsideClick: true,
                persistent: true,
                titleHtml: `${ICONS.family} ${'家庭组'}`,
                headerActions: [
                    h('span', { class: 'sfd-dash-updated', id: 'sfd-family-updated', text: '' }),
                    createRefreshBtn(() => { refreshFamilyWithProgress({ manual: true }).catch(e => logger.error('家庭组手动刷新失败', e)); }),
                    h('button', { class: 'sfd-btn sfd-btn-sm sfd-btn-ghost', text: 'CSV', onClick: exportFamilyCSV }),
                    h('button', { class: 'sfd-btn sfd-btn-sm sfd-btn-ghost', text: 'JSON', onClick: exportFamilyJSON })
                ],
                showProgress: true,
                progressId: 'sfd-family-progress',
                progressBarId: 'sfd-family-progress-bar',
                contentId: 'sfd-family-content',
                exclusions: ['.sfd-trigger-family', '.sfd-panel', '.sfd-modal', '#sfd-member-games-popup', '#sfd-month-games-popup', '#sfd-my90-games-popup', '#sfd-member90-games-popup', '#sfd-compare-popup', '#sfd-pl-popup', '#sfd-contrib-overlay', '#sfd-gamelib-popup', '.sfd-series-detail', '#sfd-hero-all-popup'],
                scrollSelector: '.sfd-family-content, .sfd-family-game-list'
            });
            familyPopupEl = modal.overlay;
        }

        familyPopupEl.classList.add('sfd-show');

        const content = familyPopupEl.querySelector('#sfd-family-content');

        // 好友数据缺失时后台静默拉取（家庭组头像依赖好友数据；有 API Key 且未加载中才触发，不会重复）
        if (!state.friends.data.length) autoRefreshFriends();

        // 有缓存直接渲染（不显示 loading），冷却时间外后台静默刷新
        const cached = storage.getFamilyCache();
        if (cached && cached.steamid === steamid && cached.familyInfo && cached.familyGameList) {
            state.family.info = cached.familyInfo;
            state.family.gameList = cached.familyGameList;
            renderFamilyPopup();
            // 修复缓存中的占位头像，避免长期显示默认剪影
            ensureFamilyAvatars().catch(() => {});
            // 按缓存时间计时：距缓存写入超过12小时才后台刷新
            const cacheTime = cached.timestamp || 0;
            if (Date.now() - cacheTime > FAMILY_REFRESH_COOLDOWN) {
                refreshFamilyWithProgress().catch(e => logger.warn('家庭组后台刷新失败', e));
            }
        } else {
            // 无缓存：显示 loading 并走进度条
            content.replaceChildren(createLoadingEl('正在加载家庭组数据…', '#06cfbe', 'sfd-family-loading'));
            refreshFamilyWithProgress().catch(() => {
                content.innerHTML = '';
                const errBox = h('div', { class: 'sfd-family-empty', style: { textAlign: 'center', padding: '40px 20px' } }, [
                    h('div', { style: { fontSize: '48px', marginBottom: '12px', opacity: '0.3' }, text: '⚠️' }),
                    h('div', { style: { fontSize: '15px', fontWeight: '600', color: '#f59e0b', marginBottom: '8px' }, text: '无法获取家庭组数据'}),
                    h('div', { style: { fontSize: '13px', color: '#c7d5e0', marginBottom: '12px' }, text: '请访问 Steam 商店页面并登录'}),
                    h('button', {
                        style: { display: 'inline-block', padding: '8px 20px', background: 'rgba(102,192,244,0.15)', border: '1px solid rgba(102,192,244,0.35)', borderRadius: '8px', color: '#66c0f4', fontSize: '13px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' },
                        text: '前往 Steam 商店',
                        onClick: (e) => {
                            e.preventDefault();
                            window.open('https://store.steampowered.com', '_blank', 'noopener,noreferrer');
                            // 点击后自动刷新数据
                            content.replaceChildren(createLoadingEl('正在重新加载家庭组数据…', '#06cfbe', 'sfd-family-loading'));
                            refreshFamilyWithProgress().catch(() => {
                                if (!content.isConnected) return;
                                content.replaceChildren(errBox.cloneNode(true));
                            });
                        },
                        onMouseover: function () { this.style.background = 'rgba(102,192,244,0.25)'; },
                        onMouseout: function () { this.style.background = 'rgba(102,192,244,0.15)'; }
                    })
                ]);
                content.appendChild(errBox);
            });
        }
    }

    function renderFamilyPopup() {
        if (!familyPopupEl || !state.family.info || !state.family.gameList) return;
        // 重渲染会移除处于 hover 中的色块，mouseleave 不会触发：先统一隐藏全局 tooltip 防止滞留
        const staleTip = document.getElementById('sfd-family-chart-tip');
        if (staleTip) staleTip.style.display = 'none';
        // 更新数据时间显示
        const updatedEl = document.getElementById('sfd-family-updated');
        if (updatedEl) {
            const cached = storage.getFamilyCache();
            if (cached && cached.timestamp) {
                updatedEl.textContent = ('更新于 ') + new Date(cached.timestamp).toLocaleString(locale, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
            } else {
                updatedEl.textContent = '';
            }
        }
        // 保存焦点元素信息（防止 re-render 后搜索框失焦）
        const activeEl = document.activeElement;
        const focusInfo = activeEl && activeEl.tagName === 'INPUT' && activeEl.classList.contains('sfd-input')
            ? { sel: '.sfd-input', value: activeEl.value, start: activeEl.selectionStart, end: activeEl.selectionEnd }
            : null;
        const fi = state.family.info;
        const gl = state.family.gameList;
        const totalGames = gl.GameList.length;
        const memberCount = fi.family_member.length;
        const avgGames = totalGames > 0 && memberCount > 0 ? Math.round(totalGames / memberCount) : 0;
        let singleOwnerCount = 0;
        let recent30Count = 0;
        const nowSec = Date.now() / 1000;
        const cutoff30 = nowSec - 90 * SECONDS_PER_DAY;
        for (let key in gl.GameInfo) {
            const info = gl.GameInfo[key];
            if (info.owners.length === 1) singleOwnerCount++;
            if (info.time && info.time >= cutoff30) recent30Count++;
        }

        const content = familyPopupEl.querySelector('#sfd-family-content');

        const isDynamic = state.family.activeTab === 'dynamic';
        const members = fi.family_member || [];
        const allMembers = fillPendingSlots(members);
        const avatarMap = buildAvatarMap();
        const memberColorMap = {};
        members.forEach((m, i) => { memberColorMap[m.steamid] = CHART_COLORS[i % CHART_COLORS.length]; });

        // 独占筛选：null=全部（默认），sid字符串=该成员独占
        const exclusiveSid = state.family.dynamicSelectedMembers; // null 或 sid 字符串
        const isExclusiveMode = isDynamic && exclusiveSid !== null;

        const headerH3 = familyPopupEl.querySelector('.sfd-family-header h3');
        if (headerH3) {
            // 构建6个头像HTML
            const avatarsHtml = allMembers.map((m, i) => {
                const sid = m.steamid;
                const isPending = m.pending;
                const color = memberColorMap[sid] || CHART_COLORS[i % CHART_COLORS.length];
                const name = isPending ? ('待加入') : (fi.steamIdtoName?.[sid] || ('ID:' + String(sid).slice(-4)));
                // 是否点亮：其他tab全亮；入库动态：默认全灰，选中的成员亮
                let isLit = !isDynamic;
                if (isDynamic && !isPending && exclusiveSid) {
                    isLit = String(exclusiveSid) === String(sid);
                }
                if (isPending) {
                    return `<span class="sfd-hdr-av sfd-hdr-av-pending" title="${esc(name)}" style="border-color:${color}80"><span class="sfd-hdr-av-ph-icon">${ICONS.userPlaceholder}</span></span>`;
                }
                const av = avatarMap[String(sid)] || DEFAULT_AVATAR;
                const clickable = isDynamic;
                const cls = 'sfd-hdr-av' + (isLit ? '' : ' dim') + (clickable ? ' clickable' : '');
                const borderStyle = isLit ? `border:2px solid ${color}` : 'border:2px solid #475569';
                const filterStyle = isLit ? '' : 'filter:grayscale(70%) opacity(0.5);';
                const onclickAttr = ''; // 事件通过 addEventListener 绑定
                return `<span class="${cls}" title="${esc(name)}" style="${borderStyle}" data-sid="${sid}" ${onclickAttr}><img src="${av}" style="${filterStyle}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}'"/></span>`;
            }).join('');

            // 家庭组名颜色：独占模式变灰可点击，其他情况白色
            const nameColor = isExclusiveMode ? '#64748b' : '#fff';
            const nameClickable = isDynamic ? 'sfd-hdr-name-clickable' : '';

            headerH3.innerHTML = `${ICONS.family} <span class="${nameClickable}" id="sfd-hdr-family-name" style="color:${nameColor};transition:color .2s">${esc(fi.family_name)}</span> <span class="sfd-hdr-avatars">${avatarsHtml}</span> <span style="font-size:12px;font-weight:400;color:#8a9ba8">${memberCount} ${'名成员'} · ${totalGames} ${'个共享游戏'}</span>`;

            // 绑定点击事件（入库动态时）
            if (isDynamic) {
                const toggleMember = (sid) => {
                    if (state.family.dynamicSelectedMembers === String(sid)) {
                        state.family.dynamicSelectedMembers = null;
                    } else {
                        state.family.dynamicSelectedMembers = String(sid);
                    }
                    state.family.dynamicPage = 1;
                    renderFamilyPopup();
                };
                const resetExclusive = () => {
                    state.family.dynamicSelectedMembers = null;
                    state.family.dynamicPage = 1;
                    renderFamilyPopup();
                };
                // 头像点击
                headerH3.querySelectorAll('.sfd-hdr-av.clickable').forEach(el => {
                    const sid = el.getAttribute('data-sid');
                    if (sid) el.addEventListener('click', () => toggleMember(sid));
                });
                // 家庭组名点击
                const nameEl = headerH3.querySelector('#sfd-hdr-family-name');
                if (nameEl) nameEl.addEventListener('click', resetExclusive);
            }
        }

        // 加入时间卡片（原版样式：横向布局，心形图标 + 日期 + 天数）
        let joinCardHtml = '';
        const mySteamId = (state.friends.ownProfile && state.friends.ownProfile.steamid) || state.family.popupSteamid;
        const selfMember = fi.family_member.find(m => String(m.steamid) === String(mySteamId));
        if (selfMember && selfMember.time_joined > 0) {
            const jd = new Date(selfMember.time_joined * 1000);
            const joinDateStr = `${jd.getFullYear()}/${String(jd.getMonth() + 1).padStart(2, '0')}/${String(jd.getDate()).padStart(2, '0')}`;
            const joinDays = Math.floor((nowSec - selfMember.time_joined) / SECONDS_PER_DAY);
            joinCardHtml = `<div id="sfd-join-card" style="flex-shrink:0;width:285px;background:linear-gradient(135deg,rgba(84,160,255,0.08),rgba(139,92,246,0.06));border:1px solid rgba(84,160,255,0.2);border-radius:8px;padding:6px 12px;display:flex;align-items:center;gap:10px;cursor:pointer;transition:all 0.2s" onmouseover="this.style.borderColor='rgba(84,160,255,0.5)';this.style.background='linear-gradient(135deg,rgba(84,160,255,0.15),rgba(139,92,246,0.1))'" onmouseout="this.style.borderColor='rgba(84,160,255,0.2)';this.style.background='linear-gradient(135deg,rgba(84,160,255,0.08),rgba(139,92,246,0.06))'">
                <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#54a0ff,#8b5cf6);display:flex;align-items:center;justify-content:center;flex-shrink:0"><span style="display:inline-flex;color:#fff">${ICONS.heart}</span></div>
                <span style="font-size:12px;color:#94a3b8">${'我已加入家庭 '}<b style="color:#54a0ff;font-size:16px">${joinDays}</b>${' 天 '}<span style="color:#64748b">(${joinDateStr})</span></span>
                <span style="margin-left:auto;font-size:10px;color:#64748b;flex-shrink:0">${'点击查看贡献 →'}</span>
            </div>`;
        }

        // joinCard 移到 statsGrid 后面
        const statsGrid = h('div', { class: 'sfd-family-stats-grid' }, [
            createMetricCard({ value: String(totalGames), label: '共享游戏总数', accent: '#06cfbe', layout: 'label' }),
            createMetricCard({ value: String(singleOwnerCount), label: '独占贡献游戏', accent: '#ff9f43', layout: 'label' }),
            createMetricCard({ value: String(avgGames), label: '人均贡献数', accent: '#54a0ff', layout: 'label' }),
            createMetricCard({ value: String(recent30Count), label: '近90日新增', accent: '#34d399', layout: 'label' })
        ]);

        const tabs = h('div', { class: 'sfd-family-tabs' }, [
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'chart' ? 'active' : ''}`, html: ICONS.barChart, onClick: () => { state.family.activeTab = 'chart'; renderFamilyPopup(); } }, [h('span', { text: '贡献分布'})]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'growth' ? 'active' : ''}`, html: ICONS.trending, onClick: () => { state.family.activeTab = 'growth'; renderFamilyPopup(); } }, [h('span', { text: '增长曲线'})]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'dynamic' ? 'active' : ''}`, html: ICONS.activity, onClick: () => { state.family.activeTab = 'dynamic'; renderFamilyPopup(); } }, [h('span', { text: '入库动态'})]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'play' ? 'active' : ''}`, html: ICONS.game, onClick: () => { state.family.activeTab = 'play'; renderFamilyPopup(); } }, [h('span', { text: '游玩动态' })]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'heatmap' ? 'active' : ''}`, html: ICONS.pie, onClick: () => { state.family.activeTab = 'heatmap'; renderFamilyPopup(); } }, [h('span', { text: '月度占比'})]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'insights' ? 'active' : ''}`, html: ICONS.insights, onClick: () => { state.family.activeTab = 'insights'; renderFamilyPopup(); } }, [h('span', { text: '成员洞察'})]),
            h('button', { class: `sfd-family-tab ${state.family.activeTab === 'wishlist' ? 'active' : ''}`, html: ICONS.heart, onClick: () => { state.family.activeTab = 'wishlist'; renderFamilyPopup(); } }, [h('span', { text: '家庭愿望单'})])
        ]);

        let tabContent;
        if (state.family.activeTab === 'chart') {
            tabContent = renderFamilyChartTab();
        } else if (state.family.activeTab === 'dynamic') {
            tabContent = renderFamilyDynamicTab();
        } else if (state.family.activeTab === 'play') {
            tabContent = renderFamilyPlayActivityTab();
        } else if (state.family.activeTab === 'heatmap') {
            tabContent = renderFamilyHeatmapTab();
        } else if (state.family.activeTab === 'insights') {
            tabContent = renderMemberInsightsTab();
        } else if (state.family.activeTab === 'wishlist') {
            tabContent = renderFamilyWishlistTab();
        } else {
            tabContent = renderFamilyGrowthTab();
        }

        content.innerHTML = '';
        content.appendChild(tabs);

        // 贡献分布标签页的统计卡片（和下方图表等宽：4个卡片 flex:1 + joinCard 310px）
        const statsWrap = h('div', { class: 'sfd-family-stats-wrap', style: { display: state.family.activeTab === 'chart' ? 'flex' : 'none', gap: '14px', alignItems: 'stretch', marginBottom: '10px' } });
        statsGrid.style.flex = '1';
        statsGrid.style.minWidth = '0';
        statsWrap.appendChild(statsGrid);
        if (joinCardHtml) {
            const jc = h('div', { style: { width: '310px', flexShrink: '0' } });
            jc.innerHTML = joinCardHtml;
            statsWrap.appendChild(jc.firstChild || jc);
        }
        content.appendChild(statsWrap);

        // 增长曲线标签页的统计卡片（和贡献分布完全一样的5卡片布局）
        if (state.family.activeTab === 'growth' && gl && gl.GameInfo) {
            const growthGames = Object.entries(gl.GameInfo)
                .map(([appid, info]) => ({ appid: Number(appid), time: info.time }))
                .filter(g => g.time > 0)
                .sort((a, b) => a.time - b.time);
            if (growthGames.length > 0) {
                const firstDate = new Date(growthGames[0].time * 1000);
                const lastDate = new Date(growthGames[growthGames.length - 1].time * 1000);
                const daysSpan = Math.max(1, Math.ceil((lastDate - firstDate) / 86400000));
                const monthsSpan = daysSpan / 30;
                const avgPerDay = (growthGames.length / daysSpan).toFixed(1);
                const avgPerMonth = (growthGames.length / monthsSpan).toFixed(1);
                const cutoff30 = Date.now() / 1000 - 30 * SECONDS_PER_DAY;
                const cutoff90 = Date.now() / 1000 - 90 * SECONDS_PER_DAY;
                let recent30 = 0, recent90 = 0;
                for (let key in gl.GameInfo) {
                    const t = gl.GameInfo[key].time;
                    if (t && t >= cutoff30) recent30++;
                    if (t && t >= cutoff90) recent90++;
                }
                const growthGrid = h('div', { class: 'sfd-family-stats-grid', style: { flex: '1', minWidth: '0' } }, [
                    createMetricCard({ value: String(avgPerDay), label: '日均增长', accent: '#f59e0b', layout: 'label' }),
                    createMetricCard({ value: String(avgPerMonth), label: '月均增长', accent: '#8b5cf6', layout: 'label' }),
                    createMetricCard({ value: String(recent30), label: '30日新增', accent: '#10b981', layout: 'label' }),
                    createMetricCard({ value: String(recent90), label: '90日新增', accent: '#3b82f6', layout: 'label' }),
                ]);
                const growthWrap = h('div', { class: 'sfd-family-stats-wrap', style: { display: 'flex', gap: '14px', alignItems: 'stretch', marginBottom: '10px' } });
                growthWrap.appendChild(growthGrid);
                // 第5个卡片：90天我贡献了多少游戏（仅计入首次入库成员）
                let my90Contrib = 0;
                for (let key in gl.GameInfo) {
                    const info = gl.GameInfo[key];
                    if (info.time && info.time >= cutoff90 && (info.owners || [])[0] === String(mySteamId)) {
                        my90Contrib++;
                    }
                }
                const my90Card = h('div', { style: 'flex-shrink:0;width:285px;background:linear-gradient(135deg,rgba(84,160,255,0.08),rgba(139,92,246,0.06));border:1px solid rgba(84,160,255,0.2);border-radius:8px;padding:6px 12px;display:flex;align-items:center;gap:10px;cursor:pointer', onClick: () => showMy90Games() }, [
                    h('div', { style: 'width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#54a0ff,#8b5cf6);display:flex;align-items:center;justify-content:center;flex-shrink:0', html: '<span style="display:inline-flex;color:#fff">' + ICONS.trophy + '</span>' }),
                    h('span', { style: 'font-size:12px;color:#94a3b8', html: ('90天我贡献了 ') + '<b style="color:#54a0ff;font-size:16px">' + my90Contrib + '</b>' + (' 个游戏') }),
                ]);
                growthWrap.appendChild(my90Card);
                content.appendChild(growthWrap);
            }
        }

        const tabPanel = h('div', { class: 'sfd-family-tab-panel active' + (state.family.activeTab === 'dynamic' ? ' sfd-family-tab-panel-noscroll' : ' sfd-family-scroll') });
        tabPanel.appendChild(tabContent);
        content.appendChild(tabPanel);

        if (state.family.activeTab === 'chart') {
            setTimeout(() => buildStackedBarSvg(state.family.info, state.family.gameList), 50);
        }

        // 游玩动态Tab：无数据时由 renderFamilyPlayActivityTab 自行触发加载
        // （已移除冗余的异步加载触发，避免重复请求）

        // 贡献概览卡片点击
        const joinCardEl = content.querySelector('#sfd-join-card');
        if (joinCardEl) {
            joinCardEl.addEventListener('click', (e) => {
                e.stopPropagation();
                showContributionOverview();
            });
        }

        // 恢复焦点
        if (focusInfo) {
            const newEl = familyPopupEl.querySelector(focusInfo.sel);
            if (newEl) {
                newEl.focus();
                try { newEl.setSelectionRange(focusInfo.start, focusInfo.end); } catch (e) {}
            }
        }
    }

    // ==================== 我的贡献概览弹窗 ====================
    function showContributionOverview() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl) return;
        const mySteamId = (state.friends.ownProfile && state.friends.ownProfile.steamid) || state.family.popupSteamid;
        const mySid = String(mySteamId);
        const gi = gl.GameInfo;
        const gameList = gl.GameList;
        const members = fi.family_member || [];
        const nowSec = Date.now() / 1000;
        const D30 = 30 * SECONDS_PER_DAY;
        const D90 = 90 * SECONDS_PER_DAY;
        const CONTRIB_SECONDS = CONTRIB_DAYS * SECONDS_PER_DAY;

        // 计算我的贡献数据（仅计入首次入库成员，后续重复购买不计数）
        const myGames = [];
        let myExclusive = 0, myShared = 0, myRecent30 = 0, myRecent90 = 0;
        for (let i = 0; i < gameList.length; i++) {
            const aid = gameList[i];
            const info = gi[aid];
            if (!info || !info.owners || (info.owners || [])[0] !== mySid) continue;
            const isExclusive = info.owners.length === 1;
            const isRecent30 = info.time && (nowSec - info.time) < D30;
            const isRecent90 = info.time && (nowSec - info.time) < D90;
            myGames.push({ appid: aid, name: info.name || ('App ' + aid), time: info.time || 0, owners: info.owners, isExclusive });
            if (isExclusive) myExclusive++; else myShared++;
            if (isRecent30) myRecent30++;
            if (isRecent90) myRecent90++;
        }
        myGames.sort((a, b) => b.time - a.time);

        // 近期贡献（用于下方展示）
        const myRecentGames = myGames.filter(g => g.time && (nowSec - g.time) < CONTRIB_SECONDS);
        const myTotal = myGames.length;
        const totalGames = gameList.length;
        const myPct = totalGames > 0 ? (myTotal / totalGames * 100).toFixed(1) : '0';

        // 成员贡献排名（仅计入首次入库成员）
        const memberCounts = {};
        members.forEach(m => { memberCounts[m.steamid] = 0; });
        for (let key in gi) {
            const firstOwner = (gi[key].owners || [])[0];
            if (firstOwner && memberCounts[firstOwner] !== undefined) memberCounts[firstOwner]++;
        }
        const ranked = members.map(m => ({
            sid: m.steamid,
            name: m.userName || (fi.steamIdtoName || {})[m.steamid] || '成员',
            count: memberCounts[m.steamid] || 0
        })).sort((a, b) => b.count - a.count);
        let myRank = 0;
        for (let i = 0; i < ranked.length; i++) {
            if (String(ranked[i].sid) === mySid) { myRank = i + 1; break; }
        }

        // 创建弹窗（覆盖在家庭组窗口之上）
        const { overlay, body, close: closeContrib } = createModal({
            id: 'sfd-contrib-overlay',
            titleHtml: `${ICONS.heart} ${'我的贡献概览'}`,
            width: '900px', height: '640px', zIndex: 505,
            noOutsideClick: true,
            exclusions: [familyPopupEl],
            bodyStyle: { flex: '1', overflow: 'hidden', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', minHeight: '0' }
        });

        // ---- KPI 卡片行（9个一排） ----
        const exclusivePct = myTotal > 0 ? (myExclusive / myTotal * 100).toFixed(0) : '0';
        const sharedPct = myTotal > 0 ? (myShared / myTotal * 100).toFixed(0) : '0';
        const growthPct = myTotal > 0 ? (myRecent90 / myTotal * 100).toFixed(0) : '0';

        const kpiData = [
            { label: '贡献游戏总数', value: myTotal, color: '#06cfbe' },
            { label: '独占贡献', value: myExclusive, color: '#ff9f43' },
            { label: '共享贡献', value: myShared, color: '#a78bfa' },
            { label: '近90日新增', value: myRecent90, color: '#34d399' },
            { label: '占家庭库', value: `${myPct}%`, color: '#06cfbe' },
            { label: '贡献排名', value: `第${myRank || '-'}名`, color: '#66c0f4' },
            { label: '独占率', value: `${exclusivePct}%`, color: '#ff9f43' },
            { label: '共享率', value: `${sharedPct}%`, color: '#a78bfa' },
            { label: '90日增量', value: `${growthPct}%`, color: '#34d399' }
        ];
        const kpiRow = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(9,1fr)', gap: '10px', flexShrink: '0' } });
        kpiData.forEach(k => {
            kpiRow.appendChild(createMetricCard({ value: String(k.value), label: k.label, accent: k.color, layout: 'compact' }));
        });
        body.appendChild(kpiRow);

        // ---- 近期贡献 + 最近游玩（左右两个卡片） ----
        const dualRow = h('div', { style: { display: 'flex', gap: '12px', flex: '1', minHeight: '0' } });

        // 左卡片：近期贡献
        const leftCard = h('div', { class: 'sfd-family-stat-card', style: { flex: '1 1 0%', minWidth: '0', display: 'flex', flexDirection: 'column', padding: '12px', minHeight: '0', overflow: 'hidden' } });
        leftCard.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#c7d5e0', marginBottom: '8px', flexShrink: '0' }, html: `${ICONS.barChart}<span>${'近期贡献'} (${myRecentGames.length})</span>` }));
        const leftScroll = h('div', { style: { flex: '1', minHeight: '0', overflowY: 'auto', paddingRight: '2px' } });
        const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', alignContent: 'start' } });
        if (myRecentGames.length === 0) {
            grid.appendChild(h('div', { style: { textAlign: 'center', fontSize: '11px', color: '#64748b', padding: '20px' }, text: `近${CONTRIB_DAYS}天暂无贡献`}));
        } else {
            myRecentGames.forEach(g => {
                grid.appendChild(makeGameCard({
                    appid: g.appid, name: g.name,
                    metaChildren: [
                        h('span', { text: g.time > 0 ? DateUtils.format(g.time) : ('未知') }),
                        g.isExclusive ? h('span', { style: { color: '#ff9f43', fontWeight: '600' }, text: '独占'}) : null
                    ]
                }));
            });
        }
        leftScroll.appendChild(grid);
        leftCard.appendChild(leftScroll);
        dualRow.appendChild(leftCard);

        // 右卡片：最近游玩
        const rightCard = h('div', { class: 'sfd-family-stat-card', style: { flex: '1 1 0%', minWidth: '0', display: 'flex', flexDirection: 'column', padding: '12px', minHeight: '0', overflow: 'hidden' } });
        rightCard.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#c7d5e0', marginBottom: '8px', flexShrink: '0' }, html: `${ICONS.game}<span>${'最近游玩'}</span>` }));
        const rightScroll = h('div', { style: { flex: '1', minHeight: '0', overflowY: 'auto', paddingRight: '2px' } });
        const playScroll = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px', alignContent: 'start' } });
        let playGames = [];
        const paData = state.family.playActivity;
        if (paData && paData[mySid]) {
            playGames = (paData[mySid].games || []).slice().sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0) || (b.playtime_forever || 0) - (a.playtime_forever || 0));
        }
        if (playGames.length > 0) {
            playGames.forEach(game => {
                playScroll.appendChild(h('div', { class: 'sfd-family-play-game-item sfd-fam-dyn-card' }, [
                    (() => {
                        // 宽比例海报：上/左/右贴边，与游玩动态 Tab 同款（467x181 header 加载链）
                        return buildWidePosterThumb(game.appid, { noClick: true });
                    })(),
                    h('div', { class: 'sfd-family-play-game-info' }, [
                        (() => { const el = h('a', { class: 'sfd-family-play-game-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }); loadGameZhName(el, game.appid, game.name); return el; })(),
                        h('div', { class: 'sfd-family-play-game-meta' }, [
                            h('span', { class: 'sfd-family-play-game-playtime', text: `${DateUtils.duration(game.playtime_2weeks)}` }),
                            h('span', { class: 'sfd-family-play-game-playtime-total', text: `/ ${DateUtils.duration(game.playtime_forever)}` })
                        ])
                    ])
                ]));
            });
        } else {
            // 三态区分：未加载 / 已加载但两周内无游玩 / 加载失败；"已加载为空"不得落入"未加载"分支（否则点击后命中缓存立即返回，视觉无变化）
            const playFailed = !!state.family.playActivityFailed;
            const playLoaded = !!paData;
            const playStateText = playFailed
                ? ('游玩数据加载失败')
                : (playLoaded ? ('近两周无游玩记录') : ('游玩数据未加载'));
            const playChildren = [h('div', { text: playStateText })];
            if (playFailed || !playLoaded) {
                playChildren.push(h('button', {
                    class: 'sfd-btn sfd-btn-sm sfd-btn-ghost',
                    text: playFailed ? ('点击重试') : ('点击加载'),
                    onClick: async () => {
                        const btn = playScroll.querySelector('button');
                        if (btn) { btn.disabled = true; btn.textContent = '加载中…'; }
                        const ok = await loadFamilyPlayActivity(state.family.popupSteamid);
                        if (ok) {
                            closeContrib();
                            showContributionOverview();
                        } else {
                            if (btn) { btn.disabled = false; btn.textContent = '加载失败，重试'; }
                        }
                    }
                }));
            }
            playScroll.appendChild(h('div', { style: { textAlign: 'center', fontSize: '11px', color: '#64748b', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '8px' } }, playChildren));
        }
        rightScroll.appendChild(playScroll);
        rightCard.appendChild(rightScroll);
        dualRow.appendChild(rightCard);

        body.appendChild(dualRow);
    }

    // 统一按 fi.family_member 顺序分配成员配色，保证同一成员在所有图表中同色，便于跨图对读
    function familyMemberColorMap(members) {
        const map = {};
        (members || []).forEach((m, i) => { map[m.steamid] = CHART_COLORS[i % CHART_COLORS.length]; });
        return map;
    }

    function renderFamilyChartTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        const members = (fi && fi.family_member) || [];
        const memberColorMap = familyMemberColorMap(members);
        // 精品游戏贡献占比计算（排除未发售，包含未购买）
        const now = new Date();
        const stressGames = getStressAllGames().filter(g => { const d = parseStressDate(g.date); return !!d && d < now; });
        const stressAppIds = stressGames.length > 0 ? new Set(stressGames.map(g => Number(g.appid))) : new Set();
        // 全部游戏贡献占比（仅计入首次入库成员，后续重复购买不计数）
        const allMemberContrib = members.map(m => {
            let count = 0;
            for (let key in gl.GameInfo) { if ((gl.GameInfo[key].owners || [])[0] === m.steamid) count++; }
            return { name: m.userName, count, sid: m.steamid };
        }).sort((a, b) => b.count - a.count);
        const allTotal = allMemberContrib.reduce((s, m) => s + m.count, 0) || 1;

        const memberStressContrib = members.map(m => {
            let count = 0;
            if (stressAppIds.size > 0) {
                for (let key in gl.GameInfo) {
                    if (stressAppIds.has(Number(key)) && (gl.GameInfo[key].owners || [])[0] === m.steamid) count++;
                }
            } else {
                // 无精品数据时回退到全部游戏
                for (let key in gl.GameInfo) { if ((gl.GameInfo[key].owners || [])[0] === m.steamid) count++; }
            }
            return { name: m.userName, count, sid: m.steamid };
        }).sort((a, b) => b.count - a.count);
        const totalStressGames = stressGames.length || Object.keys(gl.GameInfo).length;
        const ownedTotal = memberStressContrib.reduce((s, m) => s + m.count, 0);
        const unowned = Math.max(0, totalStressGames - ownedTotal);
        const stressContrib = [...memberStressContrib];
        if (unowned > 0) {
            stressContrib.push({ name: '未购买', count: unowned, sid: 'unowned' });
        }
        const stressTotal = stressContrib.reduce((s, m) => s + m.count, 0) || 1;
        // 构建饼图 SVG：过滤零计数切片；单切片(100%)时弧线起终点重合会被 SVG 省略，退化为一条半径线，改画整圆
        function buildPieSvg(data, total) {
            const cx = 100, cy = 100, r = 80;
            const slices = [];
            data.forEach((m, i) => { if (m.count > 0) slices.push([m, i]); });
            if (!slices.length) return '';
            if (slices.length === 1) {
                const [m, i] = slices[0];
                const c = m.sid === 'unowned' ? '#64748b' : (memberColorMap[m.sid] || CHART_COLORS[i % CHART_COLORS.length]);
                return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" opacity="0.8" stroke="rgba(15,23,42,0.8)" stroke-width="1.5"><title>${esc(m.name)}: ${m.count} (100%)</title></circle>`;
            }
            let svg = '', cumAngle = -Math.PI / 2;
            slices.forEach(([m, i]) => {
                const c = m.sid === 'unowned' ? '#64748b' : (memberColorMap[m.sid] || CHART_COLORS[i % CHART_COLORS.length]);
                const angle = (m.count / total) * 2 * Math.PI;
                svg += `<path d="${pieSlicePath(cx, cy, r, cumAngle, angle)}" fill="${c}" opacity="0.8" stroke="rgba(15,23,42,0.8)" stroke-width="1.5"><title>${esc(m.name)}: ${m.count} (${(m.count / total * 100).toFixed(1)}%)</title></path>`;
                cumAngle += angle;
            });
            return svg;
        }
        function buildPieCenter(totalGames, label) {
            return `<circle cx="100" cy="100" r="36" fill="rgba(15,23,42,0.9)"/><text x="100" y="95" text-anchor="middle" fill="#c7d5e0" font-size="20" font-weight="700">${totalGames}</text><text x="100" y="114" text-anchor="middle" fill="#8a9ba8" font-size="10">${label}</text>`;
        }
        function buildPieLegend(data, total, max) {
            return data.slice(0, max).map((m, i) => {
                const c = m.sid === 'unowned' ? '#64748b' : (memberColorMap[m.sid] || CHART_COLORS[i % CHART_COLORS.length]);
                return `<span style="display:flex;align-items:center;gap:4px;font-size:11px;color:#94a3b8"><span style="width:9px;height:9px;border-radius:2px;background:${c};display:inline-block;opacity:.8"></span>${esc(m.name)} <b style="color:#c6d4df;">${(m.count / total * 100).toFixed(0)}%</b></span>`;
            }).join('');
        }

        const pieSvgAll = buildPieSvg(allMemberContrib, allTotal) + buildPieCenter(Object.keys(gl.GameInfo).length, '总入库');
        const pieLegendAll = buildPieLegend(allMemberContrib, allTotal, 6);
        // 中心数字必须与成员计数、扇区使用同一生效口径：totalStressGames 已包含「无精品数据时回退全库」的情况
        const pieSvgStress = buildPieSvg(stressContrib, stressTotal) + buildPieCenter(totalStressGames, stressAppIds.size === 0 ? ('全库总数') : ('精品总数'));
        const pieLegendStress = buildPieLegend(stressContrib, stressTotal, 7);

        // 近6月入库增量计算（按成员堆叠柱状图，仅计入首次入库成员）
        const memberOrder = allMemberContrib.map(m => m.sid);
        const memberNameMap = {};
        members.forEach(m => { memberNameMap[m.steamid] = m.userName; });
        const monthlyMap2 = new Map();
        for (let key in gl.GameInfo) {
            const info = gl.GameInfo[key];
            if (!info.time || info.time <= 0) continue;
            const d2 = new Date(info.time * 1000);
            const mk = `${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyMap2.has(mk)) monthlyMap2.set(mk, {});
            const entry = monthlyMap2.get(mk);
            const firstOwner = (info.owners || [])[0];
            if (firstOwner) {
                const s = String(firstOwner);
                entry[s] = (entry[s] || 0) + 1;
            }
        }
        const sorted2 = [...monthlyMap2.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        const recent6 = sorted2.slice(-6);
        let barSvgW2 = 300, barSvgH2 = 200;
        let bL2 = 34, bR2 = 12, bT2 = 14, bB2 = 22;
        let bW2 = barSvgW2 - bL2 - bR2, bH2 = barSvgH2 - bT2 - bB2;
        const maxRecent6 = Math.max(1, ...recent6.map(([_, entry]) => Object.values(entry).reduce((s, v) => s + v, 0)));
        const barGrid2 = svgGridLines({ left: bL2, right: barSvgW2 - bR2, top: bT2, bottom: bT2 + bH2, count: 2, maxValue: maxRecent6, lineStroke: 'rgba(255,255,255,.05)', textDx: -5 });
        const barW2 = recent6.length > 0 ? Math.min(32, bW2 / recent6.length * 0.65) : 0;
        const barGap2 = recent6.length > 1 ? (bW2 - barW2 * recent6.length) / (recent6.length - 1) : 0;
        let bars2 = '';
        const fmtM2 = key => { const [_, m] = key.split('-'); return parseInt(m) + ('月'); };
        recent6.forEach(([key, entry], i) => {
            const x = bL2 + i * (barW2 + barGap2);
            const total = Object.values(entry).reduce((s, v) => s + v, 0);
            let curY = bT2 + bH2;
            let monthBars = '';
            memberOrder.forEach((sid, ci) => {
                const count = entry[sid] || 0;
                if (count === 0) return;
                const h = (count / maxRecent6) * bH2;
                // 与饼图/头部等其它图统一按成员顺序取色（memberOrder 按贡献排名，仅用于叠放次序）
                const c = memberColorMap[sid] || CHART_COLORS[ci % CHART_COLORS.length];
                curY -= h;
                monthBars += `<rect x="${x}" y="${curY}" width="${barW2}" height="${h}" fill="${c}" opacity="0.85"><title>${esc(memberNameMap[sid] || sid)}: ${count}</title></rect>`;
            });
            monthBars += `<text x="${x + barW2 / 2}" y="${bT2 + bH2 - (total / maxRecent6) * bH2 - 4}" text-anchor="middle" fill="#94a3b8" font-size="10">${total > 0 ? total : ''}</text>`;
            monthBars += `<text x="${x + barW2 / 2}" y="${bT2 + bH2 + 16}" text-anchor="middle" fill="#8a9ba8" font-size="9">${fmtM2(key)}</text>`;
            bars2 += `<g data-month="${key}" style="cursor:pointer"><rect x="${x - 2}" y="${bT2}" width="${barW2 + 4}" height="${bH2 + 22}" fill="transparent"/>${monthBars}</g>`;
        });
        const wrap = h('div', { class: 'sfd-family-chart-wrap', id: 'sfd-family-chart-wrap', style: { flex: '1', minWidth: '0' } }, [
            h('div', { id: 'sfd-family-chart-left', style: { flex: '1', display: 'flex', flexDirection: 'column', minWidth: '0' } }, [
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', paddingBottom: '6px', borderBottom: '1px solid rgba(102,192,244,0.15)' } }, [
                    h('span', { id: 'sfd-family-chart-title', style: { fontSize: '14px', fontWeight: '700', color: '#c7d5e0', flex: '1', textAlign: 'center' }, text: state.family.chartShowDelisted ? ('绝版贡献分布图') : ('家庭库贡献分布图') }),
                    (() => {
                        const showDelisted = state.family.chartShowDelisted;
                        const btn = h('button', {
                            id: 'sfd-family-chart-toggle',
                            class: `sfd-btn sfd-btn-sm ${showDelisted ? 'sfd-btn-primary' : 'sfd-btn-ghost'}`,
                            style: { flexShrink: '0', padding: '4px 10px', fontSize: '11px', height: '26px' },
                            text: showDelisted ? ('显示全部') : ('显示绝版')
                        });
                        btn.addEventListener('click', async () => {
                            state.family.chartShowDelisted = !state.family.chartShowDelisted;
                            const delisted = state.family.chartShowDelisted;
                            // 更新标题和按钮文字
                            const titleEl = document.getElementById('sfd-family-chart-title');
                            if (titleEl) titleEl.textContent = delisted ? ('绝版贡献分布图') : ('家庭库贡献分布图');
                            btn.textContent = delisted ? ('显示全部') : ('显示绝版');
                            btn.className = `sfd-btn sfd-btn-sm ${delisted ? 'sfd-btn-primary' : 'sfd-btn-ghost'}`;
                            // 切换到绝版模式时需要加载绝版数据库
                            if (delisted) {
                                const chartContainer = document.getElementById('sfd-family-chart-left');
                                if (chartContainer) {
                                    // 清除旧图表，显示加载状态
                                    chartContainer.querySelectorAll('#sfd-family-svg, .sfd-family-legend-wrap, #sfd-family-chart-empty, #sfd-family-chart-loading').forEach(el => el.remove());
                                    chartContainer.insertAdjacentHTML('beforeend', `<div id="sfd-family-chart-loading" style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;color:#94a3b8;font-size:13px"><span style="display:inline-flex;animation:sfd-spin 1s linear infinite">${ICONS.spinner}</span>${'正在加载绝版数据…'}</div>`);
                                }
                                // loadDelistedDB 是网络请求，reject 时下面的 loading 移除与重建都不会执行，
                                // 造成 loading 永久残留且按钮显示「显示全部」而图为空。用 try/catch/finally 兜住。
                                try {
                                    await loadDelistedDB();
                                } catch (e) {
                                    logger.warn('加载绝版数据库失败', e);
                                    // 复位为「非绝版」态，避免按钮文案与实际图表不一致
                                    state.family.chartShowDelisted = false;
                                    if (titleEl) titleEl.textContent = '家庭库贡献分布图';
                                    btn.textContent = '显示绝版';
                                    btn.className = 'sfd-btn sfd-btn-sm sfd-btn-ghost';
                                } finally {
                                    const loadingEl = document.getElementById('sfd-family-chart-loading');
                                    if (loadingEl) loadingEl.remove();
                                }
                            } else {
                                // 切换回全部模式时清除可能的空状态
                                const emptyEl = document.getElementById('sfd-family-chart-empty');
                                if (emptyEl) emptyEl.remove();
                            }
                            buildStackedBarSvg(state.family.info, state.family.gameList);
                        });
                        return btn;
                    })()
                ]),
                h('svg', { id: 'sfd-family-svg', style: { width: '100%', flex: '1', display: 'block' } })
            ])
        ]);
        // rightPanel 独立为两个卡片，和贡献分布图并列
        const outerWrap = h('div', { style: { display: 'flex', gap: '14px' } }, [
            wrap,
            h('div', { style: { width: '310px', flexShrink: '0', display: 'flex', flexDirection: 'column', gap: '10px' } }, [
                (() => {
                    let pieMode = 'all'; // 'all' | 'stress'
                    const pieCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '10px', flex: '1', display: 'flex', flexDirection: 'column' } });
                    const pieTitleWrap = h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' } });
                    const pieTitle = h('div', { style: { fontSize: '13px', fontWeight: '600', color: '#c7d5e0' }, text: '成员贡献占比'});
                    pieTitleWrap.appendChild(pieTitle);
                    const toggleBtn = h('button', {
                        class: 'sfd-btn sfd-btn-sm sfd-btn-ghost',
                        style: { fontSize: '10px', padding: '2px 8px', height: '22px', lineHeight: '1' },
                        text: '精品',
                        onClick: () => {
                            pieMode = pieMode === 'all' ? 'stress' : 'all';
                            const svgContent = pieMode === 'all' ? pieSvgAll : pieSvgStress;
                            pieSvgWrap.innerHTML = `<svg width="100%" style="max-width:200px;margin:0 auto;display:block;flex:1" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet">${svgContent}</svg>`;
                            pieLegendWrap.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px">${pieMode === 'all' ? pieLegendAll : pieLegendStress}</div>`;
                            toggleBtn.textContent = pieMode === 'all' ? ('精品') : ('全部');
                            pieTitle.textContent = pieMode === 'all' ? ('成员贡献占比') : ('精品游戏贡献占比');
                        }
                    });
                    pieTitleWrap.appendChild(toggleBtn);
                    pieCard.appendChild(pieTitleWrap);
                    const pieSvgWrap = h('div', {});
                    pieSvgWrap.innerHTML = `<svg width="100%" style="max-width:200px;margin:0 auto;display:block;flex:1" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet">${pieSvgAll}</svg>`;
                    pieCard.appendChild(pieSvgWrap);
                    const pieLegendWrap = h('div', {});
                    pieLegendWrap.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px">${pieLegendAll}</div>`;
                    pieCard.appendChild(pieLegendWrap);
                    return pieCard;
                })(),
                h('div', { class: 'sfd-family-stat-card', style: { padding: '10px', flex: '1', display: 'flex', flexDirection: 'column' } }, [
                    h('div', { style: { fontSize: '13px', fontWeight: '600', color: '#c7d5e0', marginBottom: '6px' }, text: '近6月入库增量'}),
                    (() => { const div = h('div', {}); div.innerHTML = `<svg width="100%" style="max-width:300px;margin:0 auto;display:block;flex:1" viewBox="0 0 ${barSvgW2} ${barSvgH2}" preserveAspectRatio="xMidYMid meet">${barGrid2}${bars2}<line x1="${bL2}" y1="${bT2 + bH2}" x2="${barSvgW2 - bR2}" y2="${bT2 + bH2}" stroke="rgba(255,255,255,.1)"/></svg>`; div.addEventListener('click', (e) => { const item = e.target.closest('[data-month]'); if (item) { const month = item.getAttribute('data-month'); if (month) showMonthGames(month); } }); return div; })()
                ])
            ])
        ]);
        return outerWrap;
    }

    function buildStackedBarSvg(fi, gl) {
        if (!fi || !gl) return '';
        // 旧版本持久化缓存可能缺失 family_member，裸访问会在取长度时抛错导致图表白屏
        const members = (fi && fi.family_member) || [];
        const memberCount = members.length;
        if (memberCount === 0) {
            // 空态（与该函数绝版空态保持同一写法）
            const chartContainer = document.getElementById('sfd-family-chart-left');
            if (chartContainer) {
                chartContainer.querySelectorAll('#sfd-family-svg, .sfd-family-legend-wrap, #sfd-family-chart-empty').forEach(el => el.remove());
                chartContainer.insertAdjacentHTML('beforeend', `<div id="sfd-family-chart-empty" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#64748b;font-size:13px"><span>${'暂无家庭成员数据'}</span></div>`);
            }
            return;
        }
        const MAX_FAMILY = 6;

        // 绝版模式：仅统计绝版游戏
        let gameInfo = gl.GameInfo;
        if (state.family.chartShowDelisted) {
            const delistedApps = getDelistedApps();
            const delistedAppIds = new Set(delistedApps.map(app => Number(app.appid)));
            const filtered = {};
            for (let key in gl.GameInfo) {
                if (delistedAppIds.has(Number(key))) {
                    filtered[key] = gl.GameInfo[key];
                }
            }
            gameInfo = filtered;
            // 家庭库中无绝版游戏时显示空状态
            if (Object.keys(filtered).length === 0) {
                const chartContainer = document.getElementById('sfd-family-chart-left');
                if (chartContainer) {
                    chartContainer.querySelectorAll('#sfd-family-svg, .sfd-family-legend-wrap, #sfd-family-chart-empty').forEach(el => el.remove());
                    chartContainer.insertAdjacentHTML('beforeend', `<div id="sfd-family-chart-empty" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#64748b;font-size:13px"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.4"><circle cx="12" cy="12" r="10"/><path d="M4.93 4.93l14.14 14.14"/></svg><span>${'家庭库中暂无绝版游戏'}</span></div>`);
                }
                return;
            }
        }

        const colors = CHART_COLORS;
        const legendLabels = [];
        for (let i = 0; i < memberCount; i++) {
            const ci = memberCount - i - 1;
            legendLabels[i] = {
                label: i === memberCount - 1 ? ('单独贡献') : `${memberCount - i}${'人共同贡献'}`,
                color: colors[ci % colors.length]
            };
        }

        const layerData = Array.from({ length: memberCount }, () => new Array(memberCount).fill(0));
        // 层号必须按「实际属于本家庭组的许可人数」计算：
        // 许可里混入非成员时 ownerCount 偏大 → dsIdx = memberCount - ownerCount 偏小甚至 <0，
        // 整条游戏被静默丢弃（或层号错位）。此处先过滤出有效成员许可再定层。
        const memberIdxSet = new Set(members.map(m => m.steamid));
        let ownerMismatchGames = 0;

        for (let key in gameInfo) {
            const game = gameInfo[key];
            const rawOwners = game.owners || [];
            const validOwners = rawOwners.filter(sid => memberIdxSet.has(sid));
            if (validOwners.length !== rawOwners.length) ownerMismatchGames++;
            const ownerCount = validOwners.length;
            const dsIdx = memberCount - ownerCount;
            if (dsIdx >= 0 && dsIdx < memberCount) {
                validOwners.forEach(owner => {
                    const mIdx = members.findIndex(m => m.steamid === owner);
                    if (mIdx !== undefined && mIdx >= 0) {
                        layerData[dsIdx][mIdx]++;
                    }
                });
            }
        }
        if (ownerMismatchGames > 0) {
            logger.silent('家庭库贡献图：' + ownerMismatchGames + ' 款游戏的许可含非本家庭成员，已按有效成员许可数计算层号');
        }

        // 柱高上界取「每个成员跨层累加后的列和」：各段属于同一成员的堆叠，按单(层×成员)格峰值
        // 缩放会让柱总高达到 maxValue × 层数，超出绘图区被裁切；网格刻度与段高必须用同一上界
        let maxStack = 1;
        for (let s = 0; s < memberCount; s++) {
            let colSum = 0;
            for (let r = 0; r < layerData.length; r++) colSum += layerData[r][s] || 0;
            if (colSum > maxStack) maxStack = colSum;
        }

        const svgW = 680, svgH = 420;
        const pL = 50, pR = 20, pT = 20, pB = 85;
        const cW = svgW - pL - pR;
        const cH = svgH - pT - pB;
        const gap = cW / MAX_FAMILY;
        const barW = Math.min(Math.max(gap * 0.55, 24), 44);

        const gridLines = [svgGridLines({ left: pL, right: pR + cW, top: pT, bottom: pT + cH, count: 5, maxValue: maxStack, textDx: -8, fontSize: 11 })];

        // 构建头像映射
        const avatarMap = buildAvatarMap();

        let bars = '';
        let labelEls = '';
        let avatarEls = '';
        // 收集每个成员的完整数据，用于悬浮提示
        const memberToolData = [];

        for (let slot = 0; slot < MAX_FAMILY; slot++) {
            const cx = pL + gap * slot + gap / 2;

            if (slot < memberCount) {
                const member = members[slot];
                const sidStr = String(member.steamid);
                let sh = 0;
                const layerVals = [];
                for (let lIdx = 0; lIdx < memberCount; lIdx++) {
                    const n = layerData[lIdx][slot];
                    layerVals.push(n);
                    if (n <= 0) continue;
                    const ht = maxStack ? (n / maxStack) * cH : 0;
                    const y = pT + cH - sh - ht;
                    const col = legendLabels[lIdx].color;
                    bars += `<rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${ht}" fill="${col}" opacity=".88" rx="3" style="cursor:pointer" data-slot="${slot}" data-steamid="${sidStr}" data-membername="${esc(member.userName)}"></rect>`;
                    sh += ht;
                }
                const total = layerVals.reduce((s, v) => s + v, 0);
                memberToolData.push({ slot, name: member.userName, steamid: sidStr, total, layerVals });
                labelEls += `<text x="${cx}" y="${pT + cH + 16}" text-anchor="middle" fill="#94a3b8" font-size="11" style="pointer-events:none">${esc(member.userName)}</text>`;
                // 名字下方头像（用 foreignObject 嵌入 HTML img，兼容性好；外框用成员固定色，与其他页面统一）
                const av = avatarMap[sidStr] || DEFAULT_AVATAR;
                const avColor = CHART_COLORS[slot % CHART_COLORS.length];
                avatarEls += `<foreignObject x="${cx - 18}" y="${pT + cH + 20}" width="36" height="36" style="pointer-events:none;overflow:visible"><img xmlns="http://www.w3.org/1999/xhtml" src="${av}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid ${avColor};box-sizing:border-box;display:block" onerror="this.src='${DEFAULT_AVATAR}'"/></foreignObject>`;
            } else {
                bars += `<rect x="${cx - barW / 2}" y="${pT + cH - 4}" width="${barW}" height="4" fill="rgba(100,116,139,0.25)" rx="2"></rect>`;
                labelEls += `<text x="${cx}" y="${pT + cH + 16}" text-anchor="middle" fill="#475569" font-size="10" style="pointer-events:none" font-style="italic">${'待加入'}</text>`;
                // 待加入槽位也显示占位头像（虚线外框用对应槽位色，与其他页面统一）
                const pc = CHART_COLORS[slot % CHART_COLORS.length];
                avatarEls += `<foreignObject x="${cx - 18}" y="${pT + cH + 20}" width="36" height="36" style="pointer-events:none;overflow:visible"><div xmlns="http://www.w3.org/1999/xhtml" style="width:32px;height:32px;border-radius:50%;background:rgba(100,116,139,0.15);border:2px dashed ${pc};display:flex;align-items:center;justify-content:center;box-sizing:border-box;opacity:0.5">${ICONS.userPlaceholder}</div></foreignObject>`;
            }
        }

        const baseLine = `<line x1="${pL}" y1="${pT + cH}" x2="${pR + cW}" y2="${pT + cH}" stroke="rgba(255,255,255,.13)" />`;

        const legendHtml = '<div class="sfd-family-legend-wrap" style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(102,192,244,0.12)">'
            + legendLabels.map(l => `<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:12px;height:12px;border-radius:3px;background:${l.color};display:inline-block"></span>${l.label}</span>`).join('')
            + '</div>';

        const svgStr = `<svg id="sfd-family-svg" width="100%" style="display:block;flex:1;min-height:0" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet">${gridLines.join('')}${bars}${labelEls}${avatarEls}${baseLine}</svg>`;
        const chartContainer = document.getElementById('sfd-family-chart-left') || document.getElementById('sfd-family-chart-wrap');
        if (chartContainer) {
            const oldSvg = chartContainer.querySelector('#sfd-family-svg');
            const oldLegend = chartContainer.querySelector('.sfd-family-legend-wrap');
            const oldEmpty = chartContainer.querySelector('#sfd-family-chart-empty');
            if (oldSvg) oldSvg.remove();
            if (oldLegend) oldLegend.remove();
            if (oldEmpty) oldEmpty.remove();
            // 创建高级悬浮提示框：挂在 body 上（position:fixed 跟随鼠标），必须用 document 级查找复用，否则每次渲染泄漏一个节点
            let tipEl = document.getElementById('sfd-family-chart-tip');
            if (!tipEl) {
                tipEl = document.createElement('div');
                tipEl.id = 'sfd-family-chart-tip';
                tipEl.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;display:none;background:linear-gradient(135deg,rgba(15,23,42,0.97),rgba(30,41,59,0.97));border:1px solid rgba(102,192,244,0.3);border-radius:12px;padding:12px 16px;box-shadow:0 8px 32px rgba(0,0,0,0.6),0 0 0 1px rgba(102,192,244,0.1);backdrop-filter:blur(16px);font-size:12px;max-width:280px;transition:opacity 0.15s;opacity:0';
                document.body.appendChild(tipEl);
            }
            chartContainer.insertAdjacentHTML('beforeend', svgStr);
            chartContainer.insertAdjacentHTML('beforeend', legendHtml);
            // 悬浮提示：同一柱子（成员）的多个色块视为整体
            let curSlot = -1; // 当前显示的成员 slot
            chartContainer.querySelectorAll('rect[data-slot]').forEach(rect => {
                const slot = parseInt(rect.getAttribute('data-slot'));
                const td = memberToolData[slot];
                if (!td) return;
                rect.addEventListener('mouseenter', (e) => {
                    if (slot === curSlot) return; // 同柱子色块切换，不更新
                    curSlot = slot;
                    let html = `<div style="font-size:14px;font-weight:700;color:#c7d5e0;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(102,192,244,0.2)">${esc(td.name)} <span style="color:#8a9ba8;font-weight:400;font-size:11px">${'总贡献'}: <b style="color:#66c0f4">${td.total}</b></span></div>`;
                    html += '<div style="display:flex;flex-direction:column;gap:5px">';
                    for (let lIdx = 0; lIdx < memberCount; lIdx++) {
                        const n = td.layerVals[lIdx];
                        const col = legendLabels[lIdx].color;
                        html += `<div style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:2px;background:${col};flex-shrink:0"></span><span style="color:#94a3b8;flex:1">${legendLabels[lIdx].label}</span><b style="color:${n > 0 ? '#c6d4df' : '#475569'}">${n}</b></div>`;
                    }
                    html += '</div>';
                    tipEl.innerHTML = html;
                    tipEl.style.display = 'block';
                    tipEl.style.opacity = '1';
                    tipEl.style.left = Math.min(e.clientX + 14, window.innerWidth - 300) + 'px';
                    tipEl.style.top = Math.max(8, e.clientY - 10) + 'px';
                });
                rect.addEventListener('mousemove', (e) => {
                    tipEl.style.left = Math.min(e.clientX + 14, window.innerWidth - 300) + 'px';
                    tipEl.style.top = Math.max(8, e.clientY - 10) + 'px';
                });
                rect.addEventListener('mouseleave', (e) => {
                    // 检查是否移到了同柱子的另一个色块
                    const rt = e.relatedTarget;
                    if (rt && rt.getAttribute && rt.getAttribute('data-slot') === String(slot)) return;
                    tipEl.style.opacity = '0';
                    setTimeout(() => { tipEl.style.display = 'none'; curSlot = -1; }, 150);
                });
                rect.addEventListener('click', () => {
                    const sid = rect.getAttribute('data-steamid');
                    const name = rect.getAttribute('data-membername');
                    showMemberGames(sid, name);
                });
            });
        }
    }

    // ==================== 家庭组游戏卡片渲染辅助 ====================
    // ==================== 通用游戏卡片模板工厂 ====================
    // 好友对比 / 个人游戏库 / 游戏库 / 家庭组四个浮窗共用的卡片与绝版板模板，
    // 收敛到这里：封面加载、名称链接、分页条、分组头、绝版数据板各只保留一份实现

    // 封面：dashLoadCapsule 防抖加载 + 点击进商店（原各模板里重复的 IIFE 写法收敛点）
    function makeGameCapsule(appid, cls) {
        const img = h('img', { class: cls || 'sfd-pl-recent-cap', loading: 'lazy', onclick: () => openStorePage(appid) });
        return dashLoadCapsule(img, appid);
    }

    // 名称链接：商店链接 + 中文名异步替换（noZh=true 跳过中文名，用于数据源本身已是目标语言时）
    function makeGameNameLink(appid, name, noZh) {
        const el = h('a', { class: 'sfd-pl-recent-name', href: `https://store.steampowered.com/app/${appid}`, target: '_blank', rel: 'noopener noreferrer', text: name });
        if (!noZh) loadGameZhName(el, appid, name);
        return el;
    }

    // sfd-pl-recent-card 统一模板：封面 + 信息区；调用方只传差异部分（自定义 nameEl / meta 项 / 附加项）
    // edge：上左右贴边（复用 sfd-fam-dyn-card 的 padding:0 体系）；widePoster：宽海报加载链替代胶囊封面
    function makeGameCard(opts) {
        const { appid, name, notOwned, cardStyle, nameEl, metaChildren, extraInfoChildren, metaStyle, edge, widePoster } = opts;
        let capEl;
        if (widePoster) {
            capEl = appid > 0 ? buildWidePosterThumb(appid) : h('div', { class: 'sfd-fam-dyn-thumb' }, [h('img', { loading: 'lazy' })]);
        } else {
            capEl = makeGameCapsule(appid);
        }
        return h('div', { class: `sfd-pl-recent-card${notOwned ? ' not-owned' : ''}${edge ? ' sfd-fam-dyn-card' : ''}`, style: cardStyle }, [
            capEl,
            h('div', { class: 'sfd-pl-recent-info' }, [
                nameEl || makeGameNameLink(appid, name),
                metaChildren && metaChildren.length ? h('div', { class: 'sfd-pl-recent-meta', style: metaStyle }, metaChildren) : null,
                ...(extraInfoChildren || [])
            ])
        ]);
    }

    // 对比/库弹窗网格同款分页条样式
    function mountPagi(pagi, paginationWrap) {
        pagi.classList.add('sfd-compare-pagi');
        pagi.style.borderTop = '1px solid var(--sfd-border)';
        pagi.style.flexShrink = '0';
        paginationWrap.appendChild(pagi);
    }

    // @resource 同步读取 + JSON 解析（精品/系列/绝版数据源共用；失败返回 null 由调用方走网络回退）
    function readResourceJson(resourceKey, tag) {
        try {
            if (typeof GM_getResourceText !== 'function') return null;
            try {
                const jsonText = GM_getResourceText(resourceKey);
                return jsonText ? JSON.parse(jsonText) : null;
            } catch (e) { logger.silent(tag + ' @resource JSON 解析失败', e); return null; }
        } catch (e) { logger.warn(tag + ' @resource 读取失败', e); return null; }
    }

    // ==================== GitHub 远程 JSON · IndexedDB 缓存层 ====================
    // GitHub 数据定时更新、脚本不常更新：@resource 随脚本版本固化，网络结果原先只存内存（刷新即丢）。
    // 统一策略：网络拉到的 JSON 落盘 IndexedDB（{data, ts}）；TTL 内直接采用缓存（比 @resource 新鲜），
    // 过期/缺失时先用 @resource 兜底渲染，再后台拉取最新数据回写；刷新按钮强制走网络并回写。
    // 不镜像到 GM 扩展备份（大 JSON 会拖垮油猴 service worker；IndexedDB 容量足够）。
    const REMOTE_JSON_TTL = 24 * 60 * 60 * 1000; // 24 小时：GitHub 数据更新后用户端最多隔天自动跟进
    const _remoteJsonFetching = {};
    function readRemoteJsonCache(key) { return _dbGet('sfd_remote_json_' + key, null); }
    function writeRemoteJsonCache(key, data) { _dbSet('sfd_remote_json_' + key, { data, ts: Date.now() }); }
    function isRemoteJsonFresh(entry) { return !!(entry && entry.ts && (Date.now() - entry.ts < REMOTE_JSON_TTL)); }
    function isRemoteFetching(key) { return !!_remoteJsonFetching[key]; }
    function markRemoteFetching(key, on) { if (on) _remoteJsonFetching[key] = true; else delete _remoteJsonFetching[key]; }

    // 绝版板数据构建：来源游戏 ∩ 绝版数据库（好友对比用好友库 / 个人库用我的库）。
    // enrichOwned 可为 owned 条目附加来源特有字段（如个人库的游玩时长/图标）
    function buildDelistedBoardData(sourceEntries, enrichOwned) {
        const apps = getDelistedApps();
        const map = new Map();
        apps.forEach(app => { if (app.appid) map.set(Number(app.appid), app); });
        const owned = [];
        for (const src of sourceEntries) {
            const info = map.get(Number(src.appid));
            if (info) owned.push({
                appid: Number(src.appid),
                name: src.name || info.name || `App ${src.appid}`,
                delistedType: getDelistedTypeKey(info.type),
                delistedDate: info.changed || '',
                ...(enrichOwned ? enrichOwned(Number(src.appid), info) : null)
            });
        }
        owned.sort((a, b) => (b.delistedDate || '').localeCompare(a.delistedDate || ''));
        const allApps = apps.filter(app => app.appid).map(app => ({
            appid: Number(app.appid),
            name: app.name || `App ${app.appid}`,
            delistedType: getDelistedTypeKey(app.type),
            delistedDate: app.changed || '',
        }));
        allApps.sort((a, b) => (b.delistedDate || '').localeCompare(a.delistedDate || ''));
        return { owned, allApps, total: apps.length };
    }

    // 绝版筛选卡片行（总数/拥有/未拥有 + 5 类型）：对比与个人库两块板同构，仅文案与状态归属不同
    function makeDelistedCardsRow({ total, ownedCount, missingCount, scopeBase, scope, typeFilter, labels, onScope, onType }) {
        return h('div', { class: 'sfd-delisted-cards', style: { display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap', flexShrink: '0', alignItems: 'center' } }, [
            createMetricCard({ value: String(total), label: labels[0], accent: '#f44336', layout: 'compact', active: scope === 'all', onClick: () => onScope('all') }),
            createMetricCard({ value: String(ownedCount), label: labels[1], accent: '#34d399', layout: 'compact', active: scope === 'owned', onClick: () => onScope('owned') }),
            createMetricCard({ value: String(missingCount), label: labels[2], accent: '#94a3b8', layout: 'compact', active: scope === 'missing', onClick: () => onScope('missing') }),
            h('div', { style: { width: '1px', height: '32px', background: 'rgba(255,255,255,0.15)', flexShrink: '0' } }),
            ...DELISTED_TYPES.map(({ key, color }) => {
                const count = scopeBase.filter(g => g.delistedType === key).length;
                return createMetricCard({ value: String(count), label: getDelistedTypeLabel(key), accent: color, layout: 'compact', active: typeFilter === key, onClick: () => onType(key) });
            })
        ]);
    }

    // 绝版卡片：封面 + 名称 + 类型徽章 + 附加 meta 项（edge=上左右贴边，仅好友对比窗口使用）
    function makeDelistedCard(game, isOwned, extraMeta, edge) {
        return makeGameCard({
            appid: game.appid, name: game.name, notOwned: !isOwned, edge,
            metaChildren: [
                h('span', { class: `sfd-pl-delisted-badge type-${game.delistedType}`, text: getDelistedTypeLabel(game.delistedType) }),
                ...(extraMeta || [])
            ]
        });
    }

    // 精品/系列网格卡片共用核心：海报贴边满宽 + 名称/日期行 + 拥有者头像或拥有标签（与时间线卡片同构）
    function buildStressCardCore({ game, appid, isOwned, owners, ownType, checking, dateCls, dateText, avatarMap, idMap, ownedText }) {
        const ownedClass = isOwned && ownType ? `owned owned-${ownType}` : 'owned';
        const card = h('div', {
            class: `sfd-stress-card ${isOwned ? ownedClass : 'not-owned'}${checking ? ' checking' : ''}`,
            'data-stress-appid': appid,
            onClick: () => appid > 0 && openStoreApp(appid)
        });
        const thumb = h('div', { class: 'sfd-stress-thumb' });
        const posterImg = h('img', { class: 'sfd-stress-poster', loading: 'lazy' });
        // 宽比例海报：与时间线卡片同源加载链（467x181 header，避免窄版胶囊比例）
        thumb.appendChild(appid > 0 ? dashLoadWidePosterImg(posterImg, appid) : posterImg);
        card.appendChild(thumb);
        const info = h('div', { class: 'sfd-stress-info' });
        info.appendChild(h('div', { class: 'sfd-stress-name', text: game.name, title: game.name }));
        const meta = h('div', { class: 'sfd-stress-meta' });
        meta.appendChild(h('span', { class: `sfd-stress-date ${dateCls || ''}`, text: dateText }));
        if (owners.length > 0) {
            meta.appendChild(buildOwnerAvatars(owners, 5, avatarMap, idMap));
        } else if (isOwned && ownType) {
            meta.appendChild(h('div', { class: `sfd-stress-tag ${ownType}`, text: ownedText || stressOwnedLabel(ownType, game.date) }));
        }
        info.appendChild(meta);
        card.appendChild(info);
        return card;
    }

    // 精品/系列分组头部（箭头 + 标题 + 拥有数 + 分段占比条 + 百分比），两个 Tab 共用
    function buildGroupHeaderEx({ title, ownedCount, total, groupGames, members, collapsed, onToggle, extraChildren }) {
        const pct = total > 0 ? Math.round(ownedCount / total * 100) : 0;
        // 不传 onToggle 时为纯展示头（无折叠箭头、无点击），供不可折叠分组使用
        const arrow = onToggle ? h('span', {
            class: `sfd-stress-group-arrow ${collapsed ? 'collapsed' : ''}`,
            html: '&#9660;',
            style: { fontSize: '10px', cursor: 'pointer', transition: 'transform 0.25s', marginRight: '4px' }
        }) : null;
        if (arrow && collapsed) arrow.style.transform = 'rotate(-90deg)';
        return h('div', { class: 'sfd-stress-group-header', style: onToggle ? { cursor: 'pointer' } : null, onClick: onToggle }, [
            ...(arrow ? [arrow] : []),
            h('span', { class: 'sfd-stress-group-title', text: title }),
            h('span', { class: 'sfd-stress-group-count', text: `${ownedCount}/${total}` }),
            buildSegmentedGroupBar(groupGames, members || []),
            h('span', { class: 'sfd-stress-group-pct', text: pct + '%' }),
            ...(extraChildren || [])
        ]);
    }

    // 家庭组入库动态卡片：宽海报贴边 + 名称/时间行 + 小头像并排（时间左侧、头像右侧）
    function createFamilyGameCard(game, fi) {
        const os = getOwnerStyle((game.owners || []).length);
        const avatarMap = buildAvatarMap();
        const ownerAvatars = (game.owners || []).slice(0, 5).map(sid => {
            const sidStr = String(sid);
            const avatar = avatarMap[sidStr] || DEFAULT_AVATAR; // steamid 不是合法头像 hash，拼 URL 必然 404
            const name = (fi.steamIdtoName && (fi.steamIdtoName[sidStr] || fi.steamIdtoName[sid])) || 'ID:' + sidStr.slice(-4);
            return h('img', { src: avatar, style: { width: '15px', height: '15px', borderRadius: '50%', objectFit: 'cover', flexShrink: '0', border: '1px solid rgba(102,192,244,0.5)' }, loading: 'lazy', title: name, onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } });
        });
        const card = h('div', { class: 'sfd-pl-recent-card sfd-fam-dyn-card', style: { background: os.bg, borderColor: os.border } });
        // 宽比例海报：与精品/时间线同源加载链（467x181 header，避免窄版胶囊比例）
        const thumb = buildWidePosterThumb(game.appid, { noClick: true });
        card.appendChild(thumb);
        const info = h('div', { class: 'sfd-pl-recent-info' });
        info.appendChild(makeGameNameLink(game.appid, game.name));
        // meta 行防截断：时间戳可收缩（ellipsis 兜底），头像组 flex:none 永不被挤压——
        // 窄卡（5列网格约208px）下 时间戳+5头像 超宽时由时间戳让位，拥有者头像不再被卡片 overflow:hidden 截掉
        const meta = h('div', { class: 'sfd-pl-recent-meta', style: { flexWrap: 'nowrap' } }, [
            h('span', { style: { color: '#94a3b8', flexShrink: '1', minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: DateUtils.formatTimestamp(game.time) })
        ]);
        if (ownerAvatars.length > 0) {
            meta.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '2px', marginLeft: 'auto', flex: 'none', flexShrink: '0' } }, ownerAvatars));
        }
        info.appendChild(meta);
        card.appendChild(info);
        return card;
    }

    // ==================== 家庭组许可增长曲线 ====================
    function renderFamilyGrowthTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!gl || !gl.GameInfo) return h('div', { class: 'sfd-family-empty', text: '无数据'});
        const members = (fi && fi.family_member) || [];
        const colors = CHART_COLORS;
        // 成员数据缺失（旧缓存无 family_member）时按该函数既有空态返回，避免后续裸用抛错
        if (members.length === 0) return h('div', { class: 'sfd-family-empty', text: '无成员数据'});

        const games = Object.entries(gl.GameInfo)
            .map(([appid, info]) => ({ appid: Number(appid), time: info.time, owners: info.owners }))
            .filter(g => g.time > 0)
            .sort((a, b) => a.time - b.time);

        if (games.length === 0) return h('div', { class: 'sfd-family-empty', text: '无时间数据'});

        const nowSec = Date.now() / 1000;

        // 按月聚合（仅计入首次入库成员，后续重复购买不计数）
        const monthlyMap = new Map();
        games.forEach(g => {
            const d = new Date(g.time * 1000);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyMap.has(key)) monthlyMap.set(key, { all: 0, members: {} });
            const entry = monthlyMap.get(key);
            entry.all++;
            const firstOwner = (g.owners || [])[0];
            if (firstOwner) entry.members[firstOwner] = (entry.members[firstOwner] || 0) + 1;
        });
        const sorted = [...monthlyMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));

        // 累计数据
        const cumAll = [];
        const cumMembers = {};
        members.forEach(m => { cumMembers[m.steamid] = []; });
        let totalAll = 0;
        const totalMembers = {};
        members.forEach(m => { totalMembers[m.steamid] = 0; });
        sorted.forEach(([_, entry]) => {
            totalAll += entry.all;
            cumAll.push(totalAll);
            members.forEach(m => {
                totalMembers[m.steamid] += (entry.members[m.steamid] || 0);
                cumMembers[m.steamid].push(totalMembers[m.steamid]);
            });
        });
        let maxVal = cumAll[cumAll.length - 1] || 1;
        members.forEach(m => {
            const last = cumMembers[m.steamid][cumMembers[m.steamid].length - 1] || 0;
            if (last > maxVal) maxVal = last;
        });

        // 填充区域渐变定义 + 总计发光滤镜
        const defs = members.map((m, mi) => {
            const c = colors[mi % colors.length];
            return `<linearGradient id="gfill${mi}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c}" stop-opacity="0.15"/><stop offset="100%" stop-color="${c}" stop-opacity="0.01"/></linearGradient>`;
        }).join('') + `<filter id="glowTotal" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

        // SVG 参数
        const svgW = 680, svgH = 420, pL = 48, pR = 16, pT = 8, pB = 32;
        const cW = svgW - pL - pR, cH = svgH - pT - pB;
        const step = cW / (sorted.length - 1 || 1);

        // 网格线（暗科技风）
        const grid = svgGridLines({ left: pL, right: svgW - pR, top: pT, bottom: pT + cH, count: 5, maxValue: maxVal, lineStroke: 'rgba(102,192,244,0.07)', dasharray: '3 6', textFill: '#64748b', fontSize: 9, fontFamily: 'monospace' });

        // 总计虚线
        const totalPoints = cumAll.map((val, i) => `${pL + i * step},${pT + cH - (val / maxVal) * cH}`).join(' ');
        // 总计：发光底层 + 虚线顶层
        let lines = `<polyline points="${totalPoints}" fill="none" stroke="#66c0f4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.4" filter="url(#glowTotal)"/><polyline points="${totalPoints}" fill="none" stroke="#66c0f4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="8 4"/>`;

        // 每人曲线 + 渐变填充区域
        let areas = '';
        members.forEach((m, mi) => {
            const c = colors[mi % colors.length];
            const pts = cumMembers[m.steamid].map((val, i) => `${pL + i * step},${pT + cH - (val / maxVal) * cH}`).join(' ');
            lines += `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
            // 填充区域
            const areaBottom = `${pL + (sorted.length - 1) * step},${pT + cH}`;
            const areaPts = cumMembers[m.steamid].map((val, i) => `${pL + i * step},${pT + cH - (val / maxVal) * cH}`).join(' ');
            areas += `<polygon points="${pL},${pT + cH} ${areaPts} ${areaBottom}" fill="url(#gfill${mi})"/>`;
        });

        // X 轴年份标签
        let xLabels = '', lastYear = '';
        sorted.forEach(([m], i) => {
            const year = m.split('-')[0];
            if (year !== lastYear) {
                xLabels += `<text x="${pL + i * step}" y="${pT + cH + 14}" text-anchor="middle" fill="#64748b" font-size="9" font-family="monospace">${year}</text>`;
                lastYear = year;
            }
        });

        // 坐标轴线
        const axisLines = `<line x1="${pL}" y1="${pT}" x2="${pL}" y2="${pT + cH}" stroke="rgba(102,192,244,0.2)" stroke-width="1"/><line x1="${pL}" y1="${pT + cH}" x2="${svgW - pR}" y2="${pT + cH}" stroke="rgba(102,192,244,0.2)" stroke-width="1"/>`;

        const svgStr = `<svg width="100%" height="100%" style="display:block;flex:1;min-height:0" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet"><defs>${defs}</defs>${grid}${areas}${lines}${axisLines}${xLabels}</svg>`;

        // 左侧：曲线卡片
        const chartCard = h('div', { class: 'sfd-family-stat-card', style: { flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', padding: '12px' } });
        chartCard.insertAdjacentHTML('beforeend', `<div style="font-size:14px;font-weight:700;color:#c7d5e0;text-align:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(102,192,244,0.15);flex-shrink:0">${'许可累计增长曲线'}</div>`);
        chartCard.insertAdjacentHTML('beforeend', svgStr);

        // 右侧：90天贡献成员对比 + 图例（仅计入首次入库成员）
        const cutoff90 = nowSec - 90 * SECONDS_PER_DAY;
        const memberRecent = {};
        members.forEach(m => { memberRecent[m.steamid] = 0; });
        for (let key in gl.GameInfo) {
            const game = gl.GameInfo[key];
            if (game.time && game.time >= cutoff90) {
                const firstOwner = (game.owners || [])[0];
                if (firstOwner && memberRecent[firstOwner] !== undefined) memberRecent[firstOwner]++;
            }
        }
        const maxRecent = Math.max(1, ...Object.values(memberRecent));
        const avatarMap = buildAvatarMap();
        const allMembers = fillPendingSlots(members);

        const rightCard = h('div', { class: 'sfd-family-stat-card', style: { display: 'flex', flexDirection: 'column', padding: '12px' } });
        // 标题"90天贡献成员对比"已移除：右列高度不足时成员列表改为内部滚动，标题占位反而压缩可视行数

        // 横向条形图列表
        const rowsWrap = h('div', { style: { flex: '1', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '7px', paddingRight: '4px', minHeight: '0' } });
        allMembers.forEach((m, i) => {
            const count = memberRecent[m.steamid] || 0;
            const pct = m.pending ? 0 : Math.max(3, Math.round(count / maxRecent * 100));
            const color = m.pending ? '#64748b' : colors[i % colors.length];
            const sidStr = String(m.steamid);
            const avatar = !m.pending && avatarMap[sidStr] ? avatarMap[sidStr] : null;
            rowsWrap.appendChild(
                h('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: '4px', opacity: m.pending ? '0.5' : '1', cursor: m.pending ? 'default' : 'pointer', padding: m.pending ? '0' : '4px 6px', borderRadius: '6px' },
                    title: m.pending ? null : (`点击查看 ${m.userName} 90天贡献的游戏`),
                    onClick: m.pending ? null : () => showMember90Games(m.steamid, m.userName)
                }, [
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } }, [
                        avatar
                            ? h('img', { src: avatar, style: { width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${color}`, flexShrink: '0' }, loading: 'lazy' })
                            : h('div', { style: { width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px dashed ${color}`, flexShrink: '0' }, html: ICONS.userPlaceholder }),
                        h('span', { style: { color: '#e2e8f0', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: '1', minWidth: '0' }, text: m.pending ? ('待加入') : m.userName }),
                        h('span', { style: { color: color, fontWeight: '700', flexShrink: '0', fontVariantNumeric: 'tabular-nums' }, text: String(count) })
                    ]),
                    h('div', { style: { height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.04)', overflow: 'hidden' } }, [
                        h('div', { style: { height: '100%', borderRadius: '3px', background: `linear-gradient(90deg,${color},${color}88)`, width: pct + '%', boxShadow: `0 0 6px ${color}44` } })
                    ])
                ])
            );
        });
        rightCard.appendChild(rowsWrap);

        // 底部图例（和贡献分布图例风格一致，横跨左侧卡片）
        const legendItems = [`<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#8a9ba8"><span style="width:20px;height:0;border-top:1.5px dashed #8a9ba8;display:inline-block"></span>${'总计'}</span>`];
        members.forEach((m, mi) => {
            const c = colors[mi % colors.length];
            legendItems.push(`<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:10px;height:10px;border-radius:2px;background:${c};display:inline-block;box-shadow:0 0 4px ${c}66"></span>${esc(m.userName)}</span>`);
        });
        chartCard.insertAdjacentHTML('beforeend', `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:16px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(102,192,244,0.1);flex-shrink:0">${legendItems.join('')}</div>`);

        // 右侧列容器：最新入库 + 90天贡献
        const rightColumn = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px', width: '310px', flexShrink: '0' } });

        // 最新入库卡片（复用 createFamilyGameCard 入库动态样式）
        // ⚠️ 必须禁止压缩：右列高度不足时此卡默认 flex-shrink:1 会被纵向压矮，
        // 底部拥有者头像行被卡片 overflow:hidden 裁掉（贡献者头像显示不全的根因）
        const latestGame = games.length > 0 ? games[games.length - 1] : null;
        if (latestGame) {
            const latestCard = createFamilyGameCard(latestGame, fi, CHART_COLORS);
            latestCard.style.flexShrink = '0';
            rightColumn.appendChild(latestCard);
        }
        // 90天贡献卡占满剩余空间，空间不足时由内部 rowsWrap 滚动（rowsWrap 已有 flex:1 + overflowY:auto），不挤压上方卡片
        rightCard.style.flex = '1';
        rightCard.style.minHeight = '0';
        rightColumn.appendChild(rightCard);

        const wrap = h('div', { style: { display: 'flex', gap: '14px', flex: '1', minHeight: '0' } });
        wrap.appendChild(chartCard);
        wrap.appendChild(rightColumn);
        return wrap;
    }

    // ==================== 家庭组入库月度饼图 ====================
    function renderFamilyHeatmapTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!gl || !gl.GameInfo) return h('div', { class: 'sfd-family-empty', text: '无数据'});
        const members = (fi && fi.family_member) || [];
        const colors = CHART_COLORS;

        if (members.length === 0) return h('div', { class: 'sfd-family-empty', text: '无成员数据'});

        // 成员颜色映射
        const memberColor = {};
        members.forEach((m, i) => { memberColor[m.steamid] = colors[i % colors.length]; });

        // 按月聚合每个成员的入库数（仅计入首次入库成员，后续重复购买不计数）
        const monthlyMap = buildMonthlyFirstOwnerMap(gl.GameInfo);

        const sortedMonths = [...monthlyMap.keys()].sort((a, b) => b.localeCompare(a));
        if (sortedMonths.length === 0) return h('div', { class: 'sfd-family-empty', text: '无时间数据'});

        // 计算峰值（单月单成员最高入库数）
        let maxCount = 1;
        sortedMonths.forEach(month => {
            const entry = monthlyMap.get(month);
            members.forEach(m => { const c = entry[m.steamid] || 0; if (c > maxCount) maxCount = c; });
        });

        // 图例（成员颜色）
        const legendItems = members.map((m, i) => {
            const c = colors[i % colors.length];
            return `<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:12px;height:12px;border-radius:3px;background:${c};display:inline-block"></span>${esc(m.userName)}</span>`;
        }).join('');

        // 单月饼图 SVG 生成
        function buildPieSvg(month, entry) {
            const slices = members
                .map(m => ({ name: m.userName, count: entry ? (entry[m.steamid] || 0) : 0, color: memberColor[m.steamid] }))
                .filter(s => s.count > 0);
            const total = slices.reduce((s, sl) => s + sl.count, 0);
            if (total === 0) return null;

            const r = 38, cx = 50, cy = 50;
            let paths = '';

            if (slices.length === 1) {
                const sl = slices[0];
                paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${sl.color}" opacity="0.8" stroke="#0f172a" stroke-width="1.5"><title>${esc(sl.name)}: ${sl.count} (100%)</title></circle>`;
            } else {
                let startAngle = -Math.PI / 2;
                slices.forEach(sl => {
                    const angle = (sl.count / total) * Math.PI * 2;
                    const pct = Math.round(sl.count / total * 100);
                    paths += `<path d="${pieSlicePath(cx, cy, r, startAngle, angle)}" fill="${sl.color}" opacity="0.8" stroke="#0f172a" stroke-width="1.5"><title>${esc(sl.name)}: ${sl.count} (${pct}%)</title></path>`;
                    startAngle += angle;
                });
            }
            paths += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">${total}</text>`;
            return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">${paths}</svg>`;
        }

        // 按年分组（年份倒序）
        const yearSet = [...new Set(sortedMonths.map(m => m.split('-')[0]))].sort((a, b) => b.localeCompare(a));
        const yearGroupsHtml = yearSet.map(year => {
            let items = '';
            for (let mon = 1; mon <= 12; mon++) {
                const monthStr = String(mon).padStart(2, '0');
                const key = `${year}-${monthStr}`;
                const entry = monthlyMap.get(key);
                const svg = buildPieSvg(key, entry);
                const monthLabel = `${mon}月`;
                if (svg) {
                    items += `<div class="sfd-heat-pie-item" data-month="${key}" style="cursor:pointer"><div class="sfd-heat-pie-svg-wrap">${svg}</div><div class="sfd-heat-pie-label">${monthLabel}</div></div>`;
                } else {
                    items += `<div class="sfd-heat-pie-item empty"><div class="sfd-heat-pie-svg-wrap"></div><div class="sfd-heat-pie-label" style="color:#475569">${monthLabel}</div></div>`;
                }
            }
            const yearTotal = sortedMonths.filter(m => m.startsWith(year + '-')).reduce((s, m) => {
                const e = monthlyMap.get(m);
                return s + members.reduce((ss, mm) => ss + (e[mm.steamid] || 0), 0);
            }, 0);
            return `<div class="sfd-heat-pie-year-group">
                <div class="sfd-heat-pie-year-title">${year}<span style="font-size:11px;font-weight:400;color:#94a3b8">${'入库'} ${yearTotal}</span></div>
                <div class="sfd-heat-pie-grid">${items}</div>
            </div>`;
        }).join('');

        // 统计摘要
        const totalGames = Object.keys(gl.GameInfo).length;

        const wrap = h('div', { class: 'sfd-heat-pie-wrap' });
        wrap.insertAdjacentHTML('beforeend', `<div class="sfd-heat-pie-legend">${legendItems}</div>`);
        const scroll = h('div', { class: 'sfd-heat-pie-scroll' });
        scroll.insertAdjacentHTML('beforeend', yearGroupsHtml);
        wrap.appendChild(scroll);
        wrap.insertAdjacentHTML('beforeend', `<div class="sfd-heat-pie-summary"><span>${'总计'}: ${totalGames}</span><span>${'月份数'}: ${sortedMonths.length}</span><span>${'峰值'}: ${maxCount} ${'款/月'}</span></div>`);
        // 饼图点击：展示该月入库游戏
        wrap.addEventListener('click', (e) => {
            const item = e.target.closest('[data-month]');
            if (item) {
                const month = item.getAttribute('data-month');
                if (month) showMonthGames(month);
            }
        });
        return wrap;
    }

    // ==================== 家庭组游玩动态渲染 ====================
    function renderFamilyPlayActivityTab() {
        const fi = state.family.info;
        if (!fi || !fi.family_member || fi.family_member.length === 0) {
            return h('div', { class: 'sfd-family-empty', text: '无成员数据'});
        }

        const container = h('div', { style: STYLE_FILL_SCROLL });

        if (state.family.playActivityLoading) {
            container.appendChild(createLoadingEl('正在加载游玩动态…', '#06cfbe', 'sfd-family-loading'));
            return container;
        }

        // 无数据时直接触发加载（不再显示按钮）
        if (!state.family.playActivity || Object.keys(state.family.playActivity).length === 0) {
            if (!state.family.playActivityLoading) {
                // 先尝试从缓存加载
                const cached = storage.getFamilyPlayActivityCache();
                if (cached && cached.steamid === state.family.popupSteamid && Date.now() - cached.timestamp < FAMILY_PLAY_TTL) {
                    state.family.playActivity = cached.data;
                } else if (state.family.playActivityFailed) {
                    // 加载失败后停止自动重试：渲染错误态 + 手动重试按钮，避免"渲染→请求→失败→重渲染"无限循环
                    const errWrap = h('div', { style: { flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', color: '#94a3b8', fontSize: '13px' } }, [
                        h('div', { text: '游玩动态加载失败，请检查登录状态后重试'}),
                        h('button', {
                            class: 'sfd-btn sfd-btn-primary', style: { padding: '6px 16px' },
                            text: '刷新动态',
                            onclick: () => { state.family.playActivityFailed = false; renderFamilyPopup(); }
                        })
                    ]);
                    container.appendChild(errWrap);
                    return container;
                } else {
                    // 仅加载成功时重渲染；失败时置失败标志，由上方错误态接管。
                    // 会话校验：换账号后旧请求不得写入/触发渲染
                    const playSid = String(state.family.popupSteamid);
                    loadFamilyPlayActivity(playSid).then(ok => {
                        if (String(state.family.popupSteamid) !== playSid) return;
                        if (!ok) state.family.playActivityFailed = true;
                        if (familyPopupEl && familyPopupEl.classList.contains('sfd-show')) renderFamilyPopup();
                    }).catch(err => {
                        // 兜底：任何未预期的拒绝都必须复位加载态，否则游玩动态 Tab 永久显示加载动画
                        logger.error('游玩动态加载异常', err);
                        if (String(state.family.popupSteamid) !== playSid) return;
                        state.family.playActivityLoading = false;
                        state.family.playActivityFailed = true;
                        if (familyPopupEl && familyPopupEl.classList.contains('sfd-show')) renderFamilyPopup();
                    });
                }
            }
            // 显示加载动画（如果仍在加载中或刚触发）
            if (state.family.playActivityLoading || !state.family.playActivity) {
                container.appendChild(createLoadingEl('正在加载游玩动态…', '#06cfbe', 'sfd-family-loading'));
                return container;
            }
        }

        // 遍历每个成员
        const selfSteamId = String(state.family.popupSteamid);
        const vacCacheData = storage.getVACCache();
        const levelCacheData = storage.getLevelCache();

        // 统一头像映射（复用 buildAvatarMap）
        const memberAvatarMap = buildAvatarMap();

        // 预计算各成员时长，用于进度条对比
        // playtime_2weeks: 近2周时长(分钟), playtime_forever: 该游戏总时长(分钟)
        // 总时长 = 最近玩过的所有游戏 playtime_2weeks 之和（避免 forever 之和过大无意义）
        const playMembers = fillPendingSlots(fi.family_member);
        let max2weeks = 0, maxGames = 0;
        playMembers.forEach(member => {
            if (member.pending) return;
            const md = state.family.playActivity[member.steamid];
            if (md && md.games) {
                const s2 = md.games.reduce((s, g) => s + (g.playtime_2weeks || 0), 0);
                if (s2 > max2weeks) max2weeks = s2;
                if (md.games.length > maxGames) maxGames = md.games.length;
            }
        });

        playMembers.forEach((member, idx) => {
            const memberSid = String(member.steamid);
            const isSelf = memberSid === selfSteamId;
            const isPending = !!member.pending;

            const memberData = !isPending ? state.family.playActivity[member.steamid] : null;
            const hasGames = memberData && memberData.games && memberData.games.length > 0;

            // 该成员近2周总时长 + 游戏数
            const mem2weeks = hasGames ? memberData.games.reduce((s, g) => s + (g.playtime_2weeks || 0), 0) : 0;
            const memGames = hasGames ? memberData.games.length : 0;
            const pct2 = max2weeks > 0 ? Math.round(mem2weeks / max2weeks * 100) : 0;
            const pctG = maxGames > 0 ? Math.round(memGames / maxGames * 100) : 0;

            // 占位成员：灰色头像 + 待加入文字 + 无进度条
            if (isPending) {
                container.appendChild(h('div', { class: 'sfd-family-play-member collapsed', style: { opacity: '0.5' } }, [
                    h('div', { class: 'sfd-family-play-member-header', onClick: (e) => { e.currentTarget.parentElement.classList.toggle('collapsed'); } }, [
                        h('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed rgba(100,116,139,0.4)', flexShrink: '0' }, html: ICONS.userPlaceholder }),
                        h('div', { class: 'sfd-family-play-member-info' }, [
                            h('div', { class: 'sfd-family-play-member-name-row' }, [
                                h('span', { class: 'sfd-family-play-member-name', style: { color: '#64748b', fontStyle: 'italic' }, text: '待加入'})
                            ])
                        ])
                    ]),
                    h('div', { class: 'sfd-family-play-member-games-wrap' }, [
                        h('div', { class: 'sfd-family-empty', style: { padding: '8px 12px', fontSize: '12px', color: '#475569' }, text: '等待新成员加入家庭组'})
                    ])
                ]));
                return;
            }

            // 头像与名称：复用 memberAvatarMap（与游戏拥有者头像同方法）
            let avatarSrc = memberAvatarMap[memberSid] || `https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg`;
            let memberName = (fi.steamIdtoName && fi.steamIdtoName[memberSid]) || member.userName || ('ID:' + memberSid.slice(-4));
            let level = 0, vacBanned = false, gameBans = 0, friendDays = '', countryFlag = '', countryName = '';

            // 补充 ownProfile / friendsData 的额外信息（等级、VAC、国家、好友天数）
            if (isSelf && state.friends.ownProfile) {
                const p = state.friends.ownProfile;
                memberName = p.personaname || memberName;
                level = p.level || 0;
                countryFlag = p.country_flag || '';
                countryName = p.country_name || '';
            }
            const fd = (!isSelf && state.friends.data) ? _friendsMap.get(memberSid) : null;
            if (fd) {
                memberName = fd.personaname || memberName;
                level = fd.level || 0;
                vacBanned = fd.vac_banned || false;
                gameBans = fd.vac_game_bans || 0;
                friendDays = fd.friend_days_text || '';
                countryFlag = fd.country_flag || '';
                countryName = fd.country_name || '';
            }

            // 数据源3：VAC/Level 缓存补充（自己和好友都补充）
            const vacData = vacCacheData[memberSid] || vacCacheData[member.steamid];
            if (vacData) {
                vacBanned = vacBanned || vacData.VACBanned || false;
                gameBans = gameBans || (vacData.NumberOfGameBans || 0);
            }
            // levelCacheData[sid] 存的是数字（等级值），不是对象
            const lvlVal = levelCacheData[memberSid] || levelCacheData[member.steamid];
            if (lvlVal && !level) level = lvlVal;

            // 兜底：家庭组基础数据
            if (isSelf) friendDays = '';
            else friendDays = friendDays || (fd ? fd.friend_days_text : '');

            // 家庭组游戏库拥有者映射
            const gl = state.family.gameList;
            const gameInfoMap = gl && gl.GameInfo ? gl.GameInfo : {};
            // 旧版本持久化缓存可能缺失 steamIdtoName（该字段由 fetchFamilyInfo 写入），
            // 裸下标访问会抛错导致整个「游玩动态」Tab 白屏。此处统一取一份带兜底的映射复用。
            const nameMap = (fi && fi.steamIdtoName) || {};

            // 游戏列表容器先建好但不填充，展开时由 buildMemberGamesOnce 惰性构建
            const gamesWrap = h('div', { class: 'sfd-family-play-member-games-wrap' });
            const memberCard = h('div', { class: 'sfd-family-play-member collapsed' }, [
                // 成员头部（增强版：头像+名称+标签+刷新）— 点击折叠/展开
                h('div', { class: 'sfd-family-play-member-header', onClick: (e) => { const _card = e.currentTarget.parentElement; const _expanding = _card.classList.contains('collapsed'); _card.classList.toggle('collapsed'); if (_expanding) buildMemberGamesOnce(); } }, [
                    h('img', { class: 'sfd-family-play-member-avatar' + (vacBanned ? ' sfd-avatar-banned' : ''), src: avatarSrc, loading: 'lazy', style: vacBanned ? {} : { borderColor: CHART_COLORS[idx % CHART_COLORS.length] }, onerror: `this.onerror=null;this.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="12" r="8" fill="%23666"/><path d="M0 28c0-6 7.2-12 16-12s16 6 16 12" fill="%23666"/></svg>'` }),
                    h('div', { class: 'sfd-family-play-member-info' }, [
                        h('div', { class: 'sfd-family-play-member-name-row' }, [
                            h('span', { class: 'sfd-family-play-member-name', text: memberName }),
                            vacBanned ? h('span', { class: 'sfd-family-play-vac', title: 'VAC Banned', html: ICONS.shieldRed }) : gameBans > 0 ? h('span', { class: 'sfd-family-play-vac', title: `Dev Ban x${gameBans}`, html: ICONS.shieldDevBan }) : null,
                            level > 0 ? h('span', { class: 'sfd-family-play-level', title: `Level ${level}`, html: `${ICONS.level} ${level}` }) : null,
                            countryFlag ? h('span', { class: 'sfd-family-play-member-flag', title: countryName, html: countryFlag }) : null
                        ]),
                        friendDays ? h('div', { class: 'sfd-family-play-member-days', text: '🤝' + friendDays }) : null
                    ]),
                    // 进度条：最近2周 + 总时长对比
                    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', flex: '1', maxWidth: '1000px', minWidth: '200px' } }, [
                        h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, [
                            h('span', { style: { fontSize: '9px', color: '#64748b', whiteSpace: 'nowrap', width: '42px', flexShrink: '0' }, text: '近2周'}),
                            h('div', { style: { flex: '1', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' } }, [
                                h('div', { style: { height: '100%', width: pct2 + '%', background: 'linear-gradient(90deg,#10b981,#34d399)', borderRadius: '3px', opacity: '0.7', transition: 'width 0.4s ease' } })
                            ]),
                            h('span', { style: { fontSize: '10px', fontWeight: '600', color: '#34d399', whiteSpace: 'nowrap', width: '48px', textAlign: 'right', flexShrink: '0' }, text: DateUtils.duration(mem2weeks) })
                        ]),
                        h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, [
                            h('span', { style: { fontSize: '9px', color: '#64748b', whiteSpace: 'nowrap', width: '42px', flexShrink: '0' }, text: '游戏数'}),
                            h('div', { style: { flex: '1', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' } }, [
                                h('div', { style: { height: '100%', width: pctG + '%', background: 'linear-gradient(90deg,#f59e0b,#fbbf24)', borderRadius: '3px', opacity: '0.7', transition: 'width 0.4s ease' } })
                            ]),
                            h('span', { style: { fontSize: '10px', fontWeight: '600', color: '#fbbf24', whiteSpace: 'nowrap', width: '48px', textAlign: 'right', flexShrink: '0' }, text: String(memGames) })
                        ])
                    ]),
                    createRefreshBtn((e) => { e.stopPropagation(); loadFamilyPlayActivity(state.family.popupSteamid, true).then(() => { if (familyPopupEl && familyPopupEl.classList.contains('sfd-show')) renderFamilyPopup(); }); }, '刷新动态', 'sfd-family-play-refresh')
                ]),
                // 折叠态只渲染头部；游戏卡片首次展开时才构建一次并缓存（单成员可达上百款，避免折叠态连带发出全部封面/图标请求）
                gamesWrap
            ]);

            let memberGamesBuilt = false;
            const buildMemberGamesOnce = () => {
                if (memberGamesBuilt) return;
                memberGamesBuilt = true;
                gamesWrap.appendChild(hasGames ? h('div', { class: 'sfd-family-play-member-games' }, memberData.games.map(game => {
                    // 从家庭组游戏库查找拥有者
                    const gi = gameInfoMap[game.appid] || gameInfoMap[String(game.appid)];
                    const owners = gi && gi.owners ? gi.owners : [];
                    const ownerTitle = owners.map(sid => nameMap[sid] || nameMap[String(sid)] || 'ID:' + String(sid).slice(-4)).join(', ');
                    const ownerAvatars = owners.slice(0, 5).map((sid, idx) => {
                        const sidStr = String(sid);
                        const av = memberAvatarMap[sidStr] || DEFAULT_AVATAR; // steamid 不是合法头像 hash，拼 URL 必然 404
                        const nm = nameMap[sid] || nameMap[sidStr] || 'ID:' + sidStr.slice(-4);
                        return h('img', { src: av, style: { width: '18px', height: '18px', borderRadius: '50%', objectFit: 'cover', flexShrink: '0', border: '1px solid rgba(15,23,42,0.9)' }, loading: 'lazy', title: nm, onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } });
                    });
                    return h('div', { class: 'sfd-family-play-game-item sfd-fam-dyn-card' }, [
                        (() => {
                            // 宽比例海报：上/左/右贴边，与精品/时间线卡片同源加载链（467x181 header）
                            return buildWidePosterThumb(game.appid, { noClick: true });
                        })(),
                        h('div', { class: 'sfd-family-play-game-info' }, [
                            (() => { const el = h('a', { class: 'sfd-family-play-game-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }); loadGameZhName(el, game.appid, game.name); return el; })(),
                            h('div', { class: 'sfd-family-play-game-meta' }, [
                                h('span', { class: 'sfd-family-play-game-playtime', text: `${DateUtils.duration(game.playtime_2weeks)}` }),
                                h('span', { class: 'sfd-family-play-game-playtime-total', text: `/ ${DateUtils.duration(game.playtime_forever)}` }) // duration() 已带单位，勿再拼 "h"
                            ]),
                            ownerAvatars.length > 0 ? h('div', { style: { display: 'flex', gap: '3px', marginTop: '2px' }, title: ownerTitle }, ownerAvatars) : null
                        ])
                    ]);
                })) : h('div', { class: 'sfd-family-empty', style: { padding: '8px 12px', fontSize: '12px' }, text: '近2周无游玩记录'}));
            };
            container.appendChild(memberCard);
        });

        // 如果所有成员都没有游玩数据
        if (container.children.length === 0) {
            container.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无游玩数据' }));
        }

        return container;
    }

    // ==================== 热力图数字开关（公共） ====================
    // 数字开关 HTML（24小时入库热力图 / 入库热力图 共用）
    function heatmapNumToggleHtml() {
        return `<span class="sfd-hm-toggle" style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;color:#94a3b8;user-select:none"><span class="sfd-hm-track" style="width:32px;height:16px;border-radius:8px;background:#334155;position:relative;transition:background .2s"><span class="sfd-hm-dot" style="width:12px;height:12px;border-radius:50%;background:#94a3b8;position:absolute;top:2px;left:2px;transition:left .2s,background .2s"></span></span><span class="sfd-hm-label">${'数字'}</span></span>`;
    }

    // 绑定数字开关（默认打开，切换卡片内 .sfd-hm-num 显隐）
    function attachHeatmapNumToggle(card) {
        const toggle = card.querySelector('.sfd-hm-toggle');
        if (!toggle) return;
        const track = card.querySelector('.sfd-hm-track');
        const dot = card.querySelector('.sfd-hm-dot');
        let showNums = true;
        // 初始化：默认显示数字
        card.querySelectorAll('.sfd-hm-num').forEach(el => { el.style.display = ''; });
        if (track) { track.style.background = '#3b82f6'; }
        if (dot) { dot.style.left = '18px'; dot.style.background = '#fff'; }
        toggle.addEventListener('click', () => {
            showNums = !showNums;
            card.querySelectorAll('.sfd-hm-num').forEach(el => { el.style.display = showNums ? '' : 'none'; });
            if (track) { track.style.background = showNums ? '#3b82f6' : '#334155'; }
            if (dot) { dot.style.left = showNums ? '18px' : '2px'; dot.style.background = showNums ? '#fff' : '#94a3b8'; }
        });
    }

    // ==================== 24小时入库热力图 ====================
    function renderFamily24hHeatmap() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!gl || !gl.GameInfo || !fi || !fi.family_member) return null;

        const members = fi.family_member;
        const idMap = fi.steamIdtoName || {};
        const avatarMap = buildAvatarMap();

        // 统计全家每小时入库数
        const familyCounts = new Array(24).fill(0);
        // 统计每个成员每小时入库数（仅计入首次入库成员）
        const memberCounts = {};
        members.forEach(m => { memberCounts[m.steamid] = new Array(24).fill(0); });
        let totalGames = 0;
        Object.entries(gl.GameInfo).forEach(([appid, info]) => {
            if (!info.time || info.time <= 0) return;
            const hour = new Date(info.time * 1000).getHours();
            familyCounts[hour]++;
            totalGames++;
            const firstOwner = (info.owners || [])[0];
            if (firstOwner && memberCounts[firstOwner]) memberCounts[firstOwner][hour]++;
        });
        if (totalGames === 0) return null;

        const maxCount = Math.max(...familyCounts, 1);
        const peakHour = familyCounts.indexOf(maxCount);

        // 全家行统一使用琥珀色（聚合总览，按全家自身峰值缩放）
        function heatColor(count) {
            if (count === 0) return 'rgba(255,255,255,0.03)';
            const r = count / maxCount;
            if (r < 0.2) return 'rgba(245,158,11,0.15)';
            if (r < 0.4) return 'rgba(245,158,11,0.3)';
            if (r < 0.6) return 'rgba(245,158,11,0.5)';
            if (r < 0.8) return 'rgba(245,158,11,0.75)';
            return '#f59e0b';
        }

        // 每个成员的固定色（使用全局 CHART_COLORS，与贡献分布等保持一致）
        const memberColorMap = {};
        members.forEach((mm, i) => { memberColorMap[mm.steamid] = CHART_COLORS[i % CHART_COLORS.length]; });
        // 每个成员的自身峰值（各行独立热力，互不影响）
        const memberMaxMap = {};
        members.forEach(mm => {
            const arr = memberCounts[mm.steamid] || [];
            memberMaxMap[mm.steamid] = Math.max(...arr, 1);
        });
        // count / rowMax，每行独立缩放
        function memberHeatColor(count, hex, rowMax) {
            if (count === 0) return 'rgba(255,255,255,0.03)';
            const r = count / rowMax;
            if (r < 0.2) return hexToRgba(hex, 0.18);
            if (r < 0.4) return hexToRgba(hex, 0.35);
            if (r < 0.6) return hexToRgba(hex, 0.55);
            if (r < 0.8) return hexToRgba(hex, 0.78);
            return hex;
        }

        // SVG 布局：左侧头像+昵称区 + 24 列方格
        const cellSize = 26, cellGap = 4;
        const cols = 24;
        const labelW = 120;          // 左侧头像+昵称区宽度
        const hourLabelH = 18;       // 顶部小时标签高度
        const rowH = cellSize + cellGap;
        const gridW = cols * (cellSize + cellGap) - cellGap;
        const gridX = labelW + 8;    // 网格起始 x（与左侧标签区留间隔）
        const nameMaxW = labelW - (cellSize + 12) - 6; // 昵称可用宽度
        const nameFontSize = 10;
        // 按视觉宽度截断昵称（CJK 全宽，ASCII 半宽）
        function truncateName(str) {
            let w = 0;
            for (let i = 0; i < str.length; i++) {
                const ch = str.charCodeAt(i);
                const isCJK = (ch >= 0x4E00 && ch <= 0x9FFF) || (ch >= 0x3000 && ch <= 0x30FF) || (ch >= 0xFF00 && ch <= 0xFFEF);
                const cw = isCJK ? nameFontSize : nameFontSize * 0.55;
                if (w + cw > nameMaxW - nameFontSize) return str.slice(0, i) + '…';
                w += cw;
            }
            return str;
        }
        const allMembers = fillPendingSlots(members);
        const totalRows = 1 + allMembers.length; // 全家 + 各成员 = 7 行
        const svgW = gridX + gridW + 8;
        const svgH = hourLabelH + totalRows * rowH + 4;

        let svg = '';

        // 顶部小时标签 0-23
        for (let h = 0; h < 24; h++) {
            const x = gridX + h * (cellSize + cellGap);
            svg += `<text x="${x + cellSize / 2}" y="13" text-anchor="middle" fill="#475569" font-size="10" pointer-events="none">${h}</text>`;
        }

        // 第 1 行：全家（不带名字，左侧留空）
        const familyRowY = hourLabelH;
        for (let h = 0; h < 24; h++) {
            const x = gridX + h * (cellSize + cellGap);
            const count = familyCounts[h];
            const fill = heatColor(count);
            svg += `<rect x="${x}" y="${familyRowY}" width="${cellSize}" height="${cellSize}" rx="4" fill="${fill}"><title>${'全家'} ${h}:00 — ${count} ${'款'}</title></rect>`;
            if (count > 0) {
                const tc = count / maxCount >= 0.4 ? '#fff' : '#64748b';
                svg += `<text x="${x + cellSize / 2}" y="${familyRowY + cellSize / 2 + 4}" text-anchor="middle" fill="${tc}" font-size="10" font-weight="600" pointer-events="none" class="sfd-hm-num" style="display:none">${count}</text>`;
            }
        }

        // 各成员行（左侧头像 + 昵称）
        allMembers.forEach((m, mi) => {
            const rowIdx = mi + 1;
            const rowY = hourLabelH + rowIdx * rowH;
            const counts = m.pending ? new Array(24).fill(0) : (memberCounts[m.steamid] || new Array(24).fill(0));
            const name = familyNameOf(m, idMap);
            const av = m.pending ? null : (avatarMap[String(m.steamid)] || DEFAULT_AVATAR);
            const mHex = memberColorMap[m.steamid] || CHART_COLORS[mi % CHART_COLORS.length];
            const rowMax = memberMaxMap[m.steamid] || 1;          // 该成员自身峰值
            // 左侧头像（用 foreignObject + img，兼容跨域头像；待加入用统一人形占位）
            const avSize = cellSize - 4; // 头像略小于方格
            if (av) {
                svg += `<foreignObject x="3" y="${rowY + (cellSize - avSize) / 2}" width="${avSize}" height="${avSize}" style="pointer-events:none;overflow:visible"><img xmlns="http://www.w3.org/1999/xhtml" src="${av}" style="width:${avSize}px;height:${avSize}px;border-radius:50%;object-fit:cover;border:2px solid ${mHex};box-sizing:border-box;display:block" onerror="this.src='${DEFAULT_AVATAR}'"/></foreignObject>`;
            } else {
                // 待加入：与加入时间/成员活跃度统一的人形占位头像
                svg += `<foreignObject x="3" y="${rowY + (cellSize - avSize) / 2}" width="${avSize}" height="${avSize}" style="pointer-events:none;overflow:visible"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${avSize}px;height:${avSize}px;border-radius:50%;background:rgba(100,116,139,0.15);border:2px dashed ${mHex};display:flex;align-items:center;justify-content:center;box-sizing:border-box;opacity:0.5">${ICONS.userPlaceholder}</div></foreignObject>`;
            }
            // 昵称（统一中性色，不使用成员色；过长截断省略号）
            const nameFill = '#c6d4df';
            const displayName = m.pending ? name : truncateName(name);
            svg += `<text x="${cellSize + 12}" y="${rowY + cellSize / 2 + 4}" fill="${nameFill}" font-size="${nameFontSize}" font-weight="600" ${m.pending ? 'opacity="0.5"' : ''} pointer-events="none">${esc(displayName)}</text>`;
            // 24 方格（按该成员自身峰值缩放）
            for (let h = 0; h < 24; h++) {
                const x = gridX + h * (cellSize + cellGap);
                const count = counts[h];
                const fill = m.pending ? 'rgba(100,116,139,0.08)' : memberHeatColor(count, mHex, rowMax);
                svg += `<rect x="${x}" y="${rowY}" width="${cellSize}" height="${cellSize}" rx="4" fill="${fill}" ${m.pending ? 'opacity="0.5"' : ''}><title>${esc(name)} ${h}:00 — ${count} ${'款'}</title></rect>`;
                if (count > 0 && !m.pending) {
                    const tc = count / rowMax >= 0.4 ? '#fff' : '#64748b';
                    svg += `<text x="${x + cellSize / 2}" y="${rowY + cellSize / 2 + 4}" text-anchor="middle" fill="${tc}" font-size="10" font-weight="600" pointer-events="none" class="sfd-hm-num" style="display:none">${count}</text>`;
                }
            }
        });

        const card = h('div', { class: 'sfd-heatmap-card' });
        card.insertAdjacentHTML('beforeend',
            `<div class="sfd-heatmap-card-title" style="justify-content:space-between"><span style="display:flex;align-items:center;gap:6px">${ICONS.clock}${'24小时入库热力图'}</span>${heatmapNumToggleHtml()}</div>` +
            `<div class="sfd-heatmap-card-sub">${`第一行为全家合计（琥珀色），下方各成员使用专属固定色（峰值 ${peakHour}:00，${maxCount} 款）`}</div>`
        );
        const wrap = h('div', { style: { overflowX: 'auto', minWidth: '0' } });
        wrap.insertAdjacentHTML('beforeend',
            `<svg width="100%" style="min-width:${svgW}px;display:block" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`
        );
        card.appendChild(wrap);
        // 数字显示开关（默认打开）
        attachHeatmapNumToggle(card);
        // 热力图滚动：wrap 只有 overflowX:auto，垂直滚轮自然冒泡到父容器，无需拦截
        card.insertAdjacentHTML('beforeend',
            `<div style="display:flex;justify-content:space-around;margin-top:8px;font-size:11px;color:#94a3b8">` +
            `<span>${'总计'}: ${totalGames}</span>` +
            `<span>${'峰值时段'}: ${peakHour}:00</span>` +
            `</div>`
        );
        return card;
    }

    // ==================== 热力图（成员洞察卡片） ====================
    function renderFamilyHeatmapGrid() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        const members = (fi && fi.family_member) || [];
        const colors = CHART_COLORS;

        if (!gl || !gl.GameInfo || members.length === 0) return null;

        const heatMembers = fillPendingSlots(members);

        // 按月聚合每个成员的入库数（仅计入首次入库成员，后续重复购买不计数）
        const monthlyMap = buildMonthlyFirstOwnerMap(gl.GameInfo);

        const sortedMonths = [...monthlyMap.keys()].sort((a, b) => a.localeCompare(b));
        if (sortedMonths.length === 0) return null;

        // 全局峰值（用于卡片副标题统计展示）
        let maxCount = 1;
        sortedMonths.forEach(month => {
            const entry = monthlyMap.get(month);
            members.forEach(m => { const c = entry[m.steamid] || 0; if (c > maxCount) maxCount = c; });
        });

        // 各成员自身峰值（各行独立热力，互不影响）
        const memberMaxMap = {};
        members.forEach(m => {
            let mm = 1;
            sortedMonths.forEach(month => {
                const entry = monthlyMap.get(month);
                const c = entry ? (entry[m.steamid] || 0) : 0;
                if (c > mm) mm = c;
            });
            memberMaxMap[m.steamid] = mm;
        });

        const years = [...new Set(sortedMonths.map(m => m.split('-')[0]))].sort();
        const cellSize = 20, cellGap = 3, monthLabelW = 28, yearLabelH = 18, memberLabelH = 22;
        const blockH = memberLabelH + yearLabelH + 12 * (cellSize + cellGap) + 6;
        const heatW = monthLabelW + years.length * (cellSize + cellGap) + 10;

        const memberSvgs = heatMembers.map((m, mi) => {
            const isPending = !!m.pending;
            const c = isPending ? '#64748b' : colors[mi % colors.length];
            const rowMax = memberMaxMap[m.steamid] || 1; // 该成员自身峰值
            let s = `<text x="${monthLabelW}" y="16" fill="${c}" font-size="13" font-weight="700" ${isPending ? 'font-style="italic" opacity="0.5"' : ''}>${esc(m.userName)}</text>`;
            years.forEach((year, yi) => {
                const x = monthLabelW + yi * (cellSize + cellGap);
                s += `<text x="${x + cellSize / 2}" y="${memberLabelH + 14}" text-anchor="middle" fill="#8a9ba8" font-size="11" font-weight="600">${year.slice(-2)}</text>`;
            });
            for (let mon = 12; mon >= 1; mon--) {
                const monthStr = String(mon).padStart(2, '0');
                const rowIdx = 12 - mon;
                const y = memberLabelH + yearLabelH + rowIdx * (cellSize + cellGap);
                s += `<text x="${monthLabelW - 4}" y="${y + cellSize - 5}" text-anchor="end" fill="#475569" font-size="10">${mon}月</text>`;
                years.forEach((year, yi) => {
                    const key = `${year}-${monthStr}`;
                    const entry = monthlyMap.get(key);
                    const count = isPending ? 0 : (entry ? (entry[m.steamid] || 0) : 0);
                    const x = monthLabelW + yi * (cellSize + cellGap);
                    if (isPending) {
                        s += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="rgba(100,116,139,0.08)" opacity="0.5"></rect>`;
                    } else {
                        const opacity = count > 0 ? Math.max(0.15, count / rowMax) : 0;
                        const fill = count > 0 ? c : 'rgba(255,255,255,0.03)';
                        // <text> 必须是 <rect> 的兄弟节点：SVG 空内容元素内的文字不会被渲染
                        s += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="${fill}" opacity="${count > 0 ? opacity : 1}"><title>${esc(m.userName)}: ${count} ${'款'} (${key})</title></rect>`;
                        if (count > 0) s += `<text x="${x + cellSize / 2}" y="${y + cellSize / 2 + 4}" text-anchor="middle" fill="#fff" font-size="10" font-weight="600" pointer-events="none" opacity="${opacity < 0.5 ? 0.6 : 0.95}" class="sfd-hm-num" style="display:none">${count}</text>`;
                    }
                });
            }
            return `<svg width="100%" viewBox="0 0 ${heatW} ${blockH}" preserveAspectRatio="xMidYMid meet" style="display:block">${s}</svg>`;
        });

        const legendItems = members.map((m, mi) => {
            const c = colors[mi % colors.length];
            return `<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:12px;height:12px;border-radius:3px;background:${c};display:inline-block;opacity:.7"></span>${esc(m.userName)}</span>`;
        }).join('');

        const totalGames = Object.keys(gl.GameInfo).length;

        const card = h('div', { class: 'sfd-heatmap-card' });
        card.insertAdjacentHTML('beforeend',
            `<div class="sfd-heatmap-card-title" style="justify-content:space-between"><span style="display:flex;align-items:center;gap:6px">${ICONS.grid}${'入库热力图'}</span>${heatmapNumToggleHtml()}</div>` +
            `<div class="sfd-heatmap-card-sub">${`按成员×月份展示入库数，各成员独立按自身峰值缩放（全局峰值 ${maxCount} 款/月）`}</div>`
        );
        const grid = h('div', { class: 'sfd-heatmap-grid' });
        memberSvgs.forEach(svg => {
            const cell = h('div', { class: 'sfd-heatmap-cell' });
            cell.insertAdjacentHTML('beforeend', svg);
            grid.appendChild(cell);
        });
        card.appendChild(grid);
        // 数字显示开关（默认打开，与24小时入库热力图共用逻辑）
        attachHeatmapNumToggle(card);
        card.insertAdjacentHTML('beforeend', `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(102,192,244,0.12)">${legendItems}</div>`);
        card.insertAdjacentHTML('beforeend', `<div style="display:flex;justify-content:space-around;margin-top:8px;font-size:11px;color:#94a3b8"><span>${'总计'}: ${totalGames}</span><span>${'月份数'}: ${sortedMonths.length}</span><span>${'峰值'}: ${maxCount} ${'款/月'}</span></div>`);
        return card;
    }

    // ==================== 成员洞察 ====================

    // 公共：成员名称获取（避免重复定义）
    function familyNameOf(m, idMap) {
        return m.userName || (idMap && idMap[m.steamid]) || ('ID:' + String(m.steamid).slice(-4));
    }

    // 公共：补齐占位成员到 MAX_FAMILY（6人），不足的用"待加入"占位
    const MAX_FAMILY_SLOTS = 6;
    function fillPendingSlots(members) {
        const result = [...members];
        while (result.length < MAX_FAMILY_SLOTS) {
            result.push({ steamid: 'pending_' + result.length, userName: '待加入', pending: true });
        }
        return result;
    }

    // 公共：构建 steamid -> avatar 映射（避免重复定义）
    function buildAvatarMap() {
        const map = {};
        if (state.friends.ownProfile && state.friends.ownProfile.steamid) map[String(state.friends.ownProfile.steamid)] = state.friends.ownProfile.avatar || state.friends.ownProfile.avatarfull;
        if (state.friends.data) state.friends.data.forEach(f => { if (f.steamid) map[String(f.steamid)] = f.avatar; });
        // 家庭成员头像（可能不在好友列表中）
        if (state.family.info && state.family.info.steamIdtoAvatar) {
            for (const sid in state.family.info.steamIdtoAvatar) {
                if (state.family.info.steamIdtoAvatar[sid] && !map[sid]) map[sid] = state.family.info.steamIdtoAvatar[sid];
            }
        }
        return map;
    }

    // steamid → 该成员拥有的游戏对象数组（反向索引），供活跃度 / 共拥矩阵 / 雷达共用，
    // 避免每个成员都对全表扫描一次、并对 owners 做 indexOf 线性查找
    function buildOwnerGameIndex(gameInfo) {
        const index = new Map();
        for (const appid in gameInfo) {
            const g = gameInfo[appid];
            const owners = g && g.owners;
            if (!owners || owners.length === 0) continue;
            if (owners.length === 1) {
                const only = owners[0];
                let arr = index.get(only);
                if (!arr) { arr = []; index.set(only, arr); }
                arr.push(g);
                continue;
            }
            // 同一游戏 owners 中的重复 steamid 只计一次（与 owners.indexOf 的命中语义一致）
            const seen = new Set();
            for (const sid of owners) {
                if (seen.has(sid)) continue;
                seen.add(sid);
                let arr = index.get(sid);
                if (!arr) { arr = []; index.set(sid, arr); }
                arr.push(g);
            }
        }
        return index;
    }

    // 计算成员活跃度
    function computeMemberActivity(familyInfo, gameInfo, ownerIndex) {
        const members = (familyInfo && Array.isArray(familyInfo.family_member)) ? familyInfo.family_member : [];
        const idMap = (familyInfo && familyInfo.steamIdtoName) ? familyInfo.steamIdtoName : {};
        const nowSec = Date.now() / 1000;
        const result = { members: [], activeCount: 0, warmCount: 0, coldCount: 0, dormantCount: 0, healthScore: 0, statusLabels: { active: '活跃', warm: '温热', cold: '冷淡', dormant: '沉睡'} };
        const _ownerIndex = ownerIndex || buildOwnerGameIndex(gameInfo);
        members.forEach(m => {
            let sid = m.steamid, games = 0, times = [];
            const myGames = _ownerIndex.get(sid) || [];
            for (let gi = 0; gi < myGames.length; gi++) {
                const g = myGames[gi];
                games++;
                if (g.time > 0) times.push(g.time);
            }
            // times 可达数万项，用 reduce 求极值避免展开传参爆栈
            const latestTime = times.length > 0 ? times.reduce((a, b) => (b > a ? b : a)) : -1;
            const firstTime = times.length > 0 ? times.reduce((a, b) => (b < a ? b : a)) : -1;
            const daysSinceLatest = latestTime > 0 ? Math.floor((nowSec - latestTime) / SECONDS_PER_DAY) : -1;
            let status, statusLabel;
            if (daysSinceLatest < 0) {
                // 有游戏但全部缺时间戳 ≠ 从未入库，归入中间档避免"库内 N 款却显示从未入库"的矛盾
                if (games > 0) { status = 'cold'; statusLabel = '无时间数据'; result.coldCount++; }
                else { status = 'dormant'; statusLabel = '从未入库'; result.dormantCount++; }
            }
            else if (daysSinceLatest < 14) { status = 'active'; statusLabel = result.statusLabels.active; result.activeCount++; }
            else if (daysSinceLatest < 60) { status = 'warm'; statusLabel = result.statusLabels.warm; result.warmCount++; }
            else if (daysSinceLatest < 180) { status = 'cold'; statusLabel = result.statusLabels.cold; result.coldCount++; }
            else { status = 'dormant'; statusLabel = result.statusLabels.dormant; result.dormantCount++; }
            const libMonths = firstTime > 0 ? Math.max(1, (nowSec - firstTime) / SECONDS_PER_MONTH) : 1;
            result.members.push({ steamid: sid, name: familyNameOf(m, idMap), total: games, latestTime, daysSinceLatest, status, statusLabel, monthlyAvg: (games / libMonths).toFixed(1) });
        });
        const scoreMap = { active: 100, warm: 75, cold: 50, dormant: 25 };
        let totalScore = 0, cnt = 0;
        result.members.forEach(m => { totalScore += scoreMap[m.status]; cnt++; });
        result.healthScore = cnt > 0 ? Math.round(totalScore / cnt) : 0;
        const order = { active: 0, warm: 1, cold: 2, dormant: 3 };
        result.members.sort((a, b) => order[a.status] - order[b.status] || b.total - a.total);
        return result;
    }

    // 计算成员共同游戏矩阵
    // 反向索引法：遍历每个游戏的 owners，对每对共拥成员递增计数
    // 复杂度 O(m × avg_owners²)，独占游戏自动跳过；原方法 O(n² × k)
    function computeMemberOverlapMatrix(gameInfo, members, idMap) {
        const n = members.length;
        const matrix = [];
        for (let i = 0; i < n; i++) matrix.push(new Array(n).fill(0));
        // steamid → 成员索引
        const memberIdx = {};
        members.forEach((m, i) => { memberIdx[m.steamid] = i; });
        // 遍历游戏，仅处理共拥游戏（owners.length >= 2）
        for (const appid in gameInfo) {
            const owners = gameInfo[appid].owners;
            if (!owners || owners.length < 2) continue;
            // 映射 owner steamid → 成员索引
            const idxs = [];
            for (const sid of owners) {
                const idx = memberIdx[sid];
                if (idx !== undefined) idxs.push(idx);
            }
            // 对每对共拥成员递增矩阵
            for (let i = 0; i < idxs.length; i++) {
                for (let j = i + 1; j < idxs.length; j++) {
                    matrix[idxs[i]][idxs[j]]++;
                    matrix[idxs[j]][idxs[i]]++;
                }
            }
        }
        const pairs = [];
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                pairs.push({ a: i, b: j, aName: familyNameOf(members[i], idMap), bName: familyNameOf(members[j], idMap), sharedGames: matrix[i][j] });
            }
        }
        pairs.sort((a, b) => b.sharedGames - a.sharedGames);
        return { matrix, pairs };
    }

    // 计算成员雷达数据（归一化 0-1）
    function computeMemberRadar(gameInfo, members, idMap, ownerIndex) {
        const nowSec = Date.now() / 1000;
        const _ownerIndex = ownerIndex || buildOwnerGameIndex(gameInfo);
        const raw = members.map(m => {
            let sid = m.steamid, total = 0, solo = 0, shared = 0, times = [];
            const myGames = _ownerIndex.get(sid) || [];
            for (let gi = 0; gi < myGames.length; gi++) {
                const g = myGames[gi];
                total++;
                if (g.owners.length === 1) solo++; else shared++;
                if (g.time > 0) times.push(g.time);
            }
            // times 规模可达数万，避免展开传参爆栈
            const firstTime = times.length > 0 ? times.reduce((a, b) => (b < a ? b : a)) : nowSec;
            const libMonths = Math.max(1, (nowSec - firstTime) / SECONDS_PER_MONTH);
            return { name: familyNameOf(m, idMap), total, solo, shared, monthlyAvg: total / libMonths, shareRate: total > 0 ? shared / total : 0, libAge: (nowSec - firstTime) / SECONDS_PER_MONTH };
        });
        let maxT = 1, maxS = 1, maxSh = 1, maxM = 0.0001, maxA = 0.0001;
        raw.forEach(r => { if (r.total > maxT) maxT = r.total; if (r.solo > maxS) maxS = r.solo; if (r.shared > maxSh) maxSh = r.shared; if (r.monthlyAvg > maxM) maxM = r.monthlyAvg; if (r.libAge > maxA) maxA = r.libAge; });
        return raw.map(r => ({
            name: r.name,
            totalGames: r.total / maxT,
            soloCount: r.solo / maxS,
            sharedCount: r.shared / maxSh,
            monthlyAvg: r.monthlyAvg / maxM,
            shareRate: r.shareRate,
            libraryAge: r.libAge / maxA
        }));
    }

    function renderMemberInsightsTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !fi.family_member || fi.family_member.length === 0) {
            return h('div', { class: 'sfd-family-empty', text: '无成员数据'});
        }
        if (!gl || !gl.GameInfo) {
            return h('div', { class: 'sfd-family-empty', text: '无游戏数据'});
        }

        const members = fi.family_member;
        const gameInfo = gl.GameInfo;
        const idMap = fi.steamIdtoName || {};
        const container = h('div', { style: { overflowY: 'auto', flex: '1', minHeight: '0', paddingRight: '4px' } });
        // 活跃度 / 共拥矩阵 / 雷达共用同一份反向索引，只构建一次
        const ownerGameIndex = buildOwnerGameIndex(gameInfo);

        // ===== 成员活跃度 + 共同游戏矩阵（左右结构） =====
        const activity = computeMemberActivity(fi, gameInfo, ownerGameIndex);
        const actColors = { active: '#10b981', warm: '#3b82f6', cold: '#f59e0b', dormant: '#ef4444', never: '#6b7280' };
        const healthPct = activity.healthScore;
        const healthColor = healthPct >= 70 ? '#10b981' : (healthPct >= 40 ? '#f59e0b' : '#ef4444');
        const statusCounts = { active: activity.activeCount, warm: activity.warmCount, cold: activity.coldCount, dormant: activity.dormantCount };
        const avatarMap = buildAvatarMap();
        const allMembers = fillPendingSlots(members);
        // 成员独立配色映射（按 family_member 顺序，与全局一致）
        const memberColorMap = {};
        members.forEach((m, i) => { memberColorMap[m.steamid] = CHART_COLORS[i % CHART_COLORS.length]; });

        const activityCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '12px', flex: '1', minWidth: '0' } }, [
            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' } }, [
                h('div', { style: { fontSize: '14px', fontWeight: '600', color: '#c7d5e0' }, text: '成员活跃度'}),
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94a3b8' } }, [
                    h('span', { text: '健康分: '}),
                    h('b', { style: { color: healthColor, fontSize: '16px' }, text: String(healthPct) })
                ])
            ]),
            h('div', { style: { height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden', marginBottom: '12px' } }, [
                h('div', { style: { height: '100%', width: healthPct + '%', background: `linear-gradient(90deg,${healthColor},${healthColor}aa)`, borderRadius: '4px', transition: 'width 0.5s ease' } })
            ]),
            h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '10px' } },
                ['active', 'warm', 'cold', 'dormant'].map(s =>
                    h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#94a3b8' } }, [
                        h('span', { style: { width: '8px', height: '8px', borderRadius: '50%', background: actColors[s], display: 'inline-block' } }),
                        h('span', { text: `${activity.statusLabels[s]} ` }),
                        h('b', { style: { color: '#c6d4df' }, text: String(statusCounts[s]) })
                    ])
                )
            ),
            ...activity.members.map((m) => {
                const diffSec = m.latestTime > 0 ? Math.floor(Date.now() / 1000 - m.latestTime) : -1;
                let daysText;
                if (diffSec < 0) {
                    daysText = '从未';
                } else if (diffSec < SECONDS_PER_DAY) {
                    const h = Math.max(1, Math.floor(diffSec / SECONDS_PER_HOUR));
                    daysText = `${h} 小时前`;
                } else {
                    daysText = `${m.daysSinceLatest} 天前`;
                }
                const av = avatarMap[String(m.steamid)] || DEFAULT_AVATAR;
                const mc = memberColorMap[m.steamid] || CHART_COLORS[0];
                return h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 8px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderLeft: `3px solid ${actColors[m.status]}`, borderRadius: '8px', marginBottom: '5px' } }, [
                    h('img', { src: av, style: { width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', flexShrink: '0', border: `2px solid ${mc}` }, loading: 'lazy', title: m.name, onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } }),
                    h('span', { style: { flexShrink: '0', width: '78px', fontSize: '12px', color: '#c6d4df', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: m.name, text: m.name }),
                    h('span', { style: { fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', background: actColors[m.status] + '22', color: actColors[m.status] }, text: m.statusLabel }),
                    h('div', { style: { flex: '1', display: 'flex', gap: '14px', fontSize: '11px', color: '#8097a8', justifyContent: 'flex-end' } }, [
                        h('span', { html: `${'库内'}: <b style="color:#c6d4df;">${m.total}</b>` }),
                        h('span', { html: `${'月均'}: <b style="color:#fbbf24;">${m.monthlyAvg}</b>` }),
                        h('span', { html: `${'最近入库'}: <b style="color:#94a3b8;">${daysText}</b>` })
                    ])
                ]);
            }),
            // 待加入占位成员
            ...allMembers.slice(activity.members.length).map((m, i) => {
                const ci = activity.members.length + i;
                const c = CHART_COLORS[ci % CHART_COLORS.length];
                return h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 8px', background: 'rgba(100,116,139,0.04)', border: '1px solid rgba(100,116,139,0.1)', borderLeft: `3px dashed ${c}`, borderRadius: '8px', marginBottom: '5px', opacity: '0.5' } }, [
                    h('div', { style: { width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', border: `2px dashed ${c}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' }, html: ICONS.userPlaceholder }),
                    h('span', { style: { flexShrink: '0', width: '90px', fontSize: '12px', color: '#64748b', fontStyle: 'italic' }, text: '待加入'}),
                    h('div', { style: { flex: '1', display: 'flex', gap: '14px', fontSize: '11px', color: '#475569', justifyContent: 'flex-end' } }, [
                        h('span', { text: `${'库内'}: 0` }),
                        h('span', { text: `${'月均'}: 0` }),
                        h('span', { text: `${'最近入库'}: -` })
                    ])
                ]);
            })
        ]);

        // 共同游戏矩阵：6×6 头像网格，不足补"待加入"
        const overlap = computeMemberOverlapMatrix(gameInfo, members, idMap);
        let maxShared = 1;
        overlap.pairs.forEach(p => { if (p.sharedGames > maxShared) maxShared = p.sharedGames; });
        const N = allMembers.length;

        const matrixCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '12px', flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column' } }, [
            h('div', { style: { fontSize: '14px', fontWeight: '600', color: '#c7d5e0', marginBottom: '4px' }, text: '共同游戏矩阵'}),
            h('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '10px' }, text: '成员之间共同拥有的游戏数量（悬停查看详情）'}),
            (() => {
                const gridSize = N + 1; // 首行首列为表头
                const grid = h('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${gridSize}, 1fr)`, gap: '4px', flex: '1', alignItems: 'center' } });
                // 左上角空
                grid.appendChild(h('div'));
                // 表头：头像
                for (let j = 0; j < N; j++) {
                    const m = allMembers[j];
                    const av = m.pending ? null : (avatarMap[String(m.steamid)] || DEFAULT_AVATAR);
                    if (av) {
                        grid.appendChild(h('img', { src: av, style: { width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${CHART_COLORS[j % CHART_COLORS.length]}`, margin: '0 auto', display: 'block' }, loading: 'lazy', title: familyNameOf(m, idMap), onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } }));
                    } else {
                        grid.appendChild(h('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', border: `2px dashed ${CHART_COLORS[j % CHART_COLORS.length]}`, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0.5' }, html: ICONS.userPlaceholder, title: '待加入'}));
                    }
                }
                // 数据行
                for (let i = 0; i < N; i++) {
                    const mi = allMembers[i];
                    const avi = mi.pending ? null : (avatarMap[String(mi.steamid)] || DEFAULT_AVATAR);
                    // 行表头：头像
                    if (avi) {
                        grid.appendChild(h('img', { src: avi, style: { width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${CHART_COLORS[i % CHART_COLORS.length]}`, margin: '0 auto', display: 'block' }, loading: 'lazy', title: familyNameOf(mi, idMap), onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } }));
                    } else {
                        grid.appendChild(h('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', border: `2px dashed ${CHART_COLORS[i % CHART_COLORS.length]}`, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0.5' }, html: ICONS.userPlaceholder, title: '待加入'}));
                    }
                    // 数据格
                    for (let j = 0; j < N; j++) {
                        const mj = allMembers[j];
                        const isPending = mi.pending || mj.pending;
                        if (i === j) {
                            grid.appendChild(h('div', { style: { textAlign: 'center', padding: '6px', background: 'rgba(6,207,190,0.1)', borderRadius: '4px', color: '#06cfbe', fontSize: '12px', fontWeight: '700' }, text: '-' }));
                        } else if (isPending) {
                            grid.appendChild(h('div', { style: { textAlign: 'center', padding: '6px', background: 'rgba(100,116,139,0.06)', borderRadius: '4px', color: '#475569', fontSize: '12px' }, text: '·' }));
                        } else {
                            const val = overlap.matrix[i] ? (overlap.matrix[i][j] || 0) : 0;
                            const intensity = val / maxShared;
                            const bg = val === 0 ? 'rgba(255,255,255,0.02)' : `rgba(84,160,255,${(0.15 + intensity * 0.5).toFixed(2)})`;
                            const nmI = familyNameOf(mi, idMap);
                            const nmJ = familyNameOf(mj, idMap);
                            grid.appendChild(h('div', { style: { textAlign: 'center', padding: '6px', background: bg, borderRadius: '4px', color: val > 0 ? '#c6d4df' : '#475569', fontWeight: val > 0 ? '600' : '400', fontSize: '12px' }, title: `${nmI} ↔ ${nmJ}: ${val} ${'个共同游戏'}`, text: String(val) }));
                        }
                    }
                }
                return grid;
            })()
        ]);

        const topRow = h('div', { style: { display: 'flex', gap: '12px', alignItems: 'stretch', marginBottom: '12px' } });
        topRow.appendChild(activityCard);
        topRow.appendChild(matrixCard);
        container.appendChild(topRow);

        // ===== 成员雷达图 + 加入时间（左右结构） =====
        const radar = computeMemberRadar(gameInfo, members, idMap, ownerGameIndex);
        if (radar.length > 0) {
            const axes = ['总游戏', '独占', '共享', '月均', '共享率', '库龄'];
            const cx = 150, cy = 140, R = 95, levels = 4;
            let radarSvg = '';
            for (let l = 1; l <= levels; l++) {
                const r = R * l / levels;
                const gpts = [];
                for (let a = 0; a < axes.length; a++) {
                    const gang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                    gpts.push(`${(cx + r * Math.cos(gang)).toFixed(1)},${(cy + r * Math.sin(gang)).toFixed(1)}`);
                }
                radarSvg += `<polygon points="${gpts.join(' ')}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
            }
            for (let a = 0; a < axes.length; a++) {
                const aang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                radarSvg += `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(aang)).toFixed(1)}" y2="${(cy + R * Math.sin(aang)).toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
                radarSvg += `<text x="${(cx + (R + 16) * Math.cos(aang)).toFixed(1)}" y="${(cy + (R + 16) * Math.sin(aang)).toFixed(1)}" text-anchor="middle" fill="#8a9ba8" font-size="10" dominant-baseline="middle">${axes[a]}</text>`;
            }
            radar.forEach((m, mi) => {
                const c = CHART_COLORS[mi % CHART_COLORS.length];
                const vals = [m.totalGames, m.soloCount, m.sharedCount, m.monthlyAvg, m.shareRate, m.libraryAge];
                const mpts = [];
                for (let a = 0; a < axes.length; a++) {
                    const mang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                    const mr = R * vals[a];
                    mpts.push(`${(cx + mr * Math.cos(mang)).toFixed(1)},${(cy + mr * Math.sin(mang)).toFixed(1)}`);
                }
                radarSvg += `<polygon points="${mpts.join(' ')}" fill="${c}33" stroke="${c}" stroke-width="1.5"/>`;
            });
            const radarLegend = radar.map((m, mi) => {
                const c = CHART_COLORS[mi % CHART_COLORS.length];
                return `<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;"><span style="width:12px;height:12px;border-radius:3px;background:${c};opacity:.7;display:inline-block;"></span>${esc(m.name)}</span>`;
            }).join('');

            // 加入时间+冷却数据
            const fmtJoinDate = (ts) => {
                if (!ts) return '未知';
                const d = new Date(ts * 1000);
                return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
            };
            const fmtCooldown = (secs) => {
                if (!secs || secs <= 0) return '无冷却';
                const days = Math.floor(secs / SECONDS_PER_DAY);
                return `${days} 天`;
            };
            const joinListHtml = allMembers.map((m, i) => {
                const c = CHART_COLORS[i % CHART_COLORS.length];
                if (m.pending) {
                    return `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;background:rgba(100,116,139,0.04);border-radius:6px;margin-bottom:4px;opacity:0.4">
                        <div style="width:24px;height:24px;border-radius:50%;background:rgba(100,116,139,0.15);border:2px dashed ${c};flex-shrink:0;display:flex;align-items:center;justify-content:center">${ICONS.userPlaceholder}</div>
                        <span style="font-size:12px;color:#64748b;font-style:italic;flex:1">${'待加入'}</span>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:1px">
                            <span style="font-size:11px;color:#475569">-</span>
                            <span style="font-size:10px;color:#475569">${'冷却'}: -</span>
                        </div>
                    </div>`;
                }
                const av = avatarMap[String(m.steamid)] || DEFAULT_AVATAR;
                const joinDate = fmtJoinDate(m.time_joined);
                const cd = fmtCooldown(m.cooldown_remaining);
                const cdColor = m.cooldown_remaining > 0 ? '#ef4444' : '#34d399';
                const nowSec = Date.now() / 1000;
                const joinDays = m.time_joined > 0 ? Math.floor((nowSec - m.time_joined) / SECONDS_PER_DAY) : 0;
                return `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px">
                    <img src="${av}" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:2px solid ${c};flex-shrink:0" onerror="this.src='${DEFAULT_AVATAR}'"/>
                    <span style="font-size:12px;color:#c6d4df;flex:0 0 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:80px">${esc(m.userName || familyNameOf(m, idMap))}</span>
                    <span style="font-size:11px;color:#94a3b8;flex:1;text-align:center">${joinDate}</span>
                    <span style="font-size:11px;color:#54a0ff;font-weight:600;flex:0 0 auto">${joinDays}${'天'}</span>
                    <span style="font-size:10px;color:${cdColor};flex:0 0 auto">${'冷却'}: <b>${cd}</b></span>
                </div>`;
            }).join('');

            const radarWrap = h('div', { style: { display: 'flex', gap: '12px', alignItems: 'stretch' } });
            // 左侧卡片：雷达图
            const radarCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '12px', flex: '1', minWidth: '0' } });
            radarCard.insertAdjacentHTML('beforeend',
                `<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">${'成员多维度雷达对比'}</div>` +
                `<div style="font-size:11px;color:#64748b;margin-bottom:8px;">${'各维度按最大值归一化（0-1）'}</div>` +
                `<svg width="100%" style="max-width:300px;margin:0 auto;display:block;" viewBox="0 0 300 280">${radarSvg}</svg>` +
                `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px;">${radarLegend}</div>`
            );
            radarWrap.appendChild(radarCard);
            // 右侧卡片：加入时间
            const joinCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '12px', flex: '1', minWidth: '0' } });
            joinCard.insertAdjacentHTML('beforeend',
                `<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">${'加入时间'}</div>` +
                `<div style="font-size:11px;color:#64748b;margin-bottom:8px;">${'成员加入家庭组的时间与冷却'}</div>` +
                joinListHtml
            );
            radarWrap.appendChild(joinCard);
            container.appendChild(radarWrap);
        }

        // ===== 24小时入库热力图（全宽） =====
        const heatmap24hCard = renderFamily24hHeatmap();
        if (heatmap24hCard) {
            container.appendChild(heatmap24hCard);
        }

        // 热力图大卡片
        const heatmapCard = renderFamilyHeatmapGrid();
        if (heatmapCard) container.appendChild(heatmapCard);

        return container;
    }

    // ==================== 家庭愿望单 ====================

    // 从愿望单页面 HTML 中提取 SSR queryData（参考 steam-family-game-analysis v2.17/v2.18）
    // 2026-07 愿望单改版：SSR 数据迁移到 <script type="application/json" id="valve-ssr-data"> 节点的
    // renderContext.queryData（脱水 react-query 缓存），旧版内联 JSON.parse("...") 模式已从页面移除；
    // 节点缺失时回退旧格式扫描（兼容未改版页面/缓存页）
    function faWlExtractQueryData(text) {
        try {
            const ssrMatch = text.match(/<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/);
            if (ssrMatch) {
                let ssr = null;
                try { ssr = JSON.parse(ssrMatch[1]); } catch (e0) { logger.warn('[WL] valve-ssr-data JSON 解析失败', e0); }
                // 首选 renderContext.queryData（实测结构：{mutations:[],queries:[...]}）
                if (ssr && ssr.renderContext && typeof ssr.renderContext.queryData === 'string') {
                    try {
                        const qd = JSON.parse(ssr.renderContext.queryData);
                        if (qd && Array.isArray(qd.queries)) return qd.queries;
                    } catch (e1) {}
                }
                // 兜底：loaderData（路由级字符串数组）内嵌 queryData 时扫描
                if (Array.isArray(ssr && ssr.loaderData)) {
                    for (const seg of ssr.loaderData) {
                        if (typeof seg !== 'string' || seg.indexOf('queryData') === -1) continue;
                        try {
                            const segObj = JSON.parse(seg);
                            const qdStr = segObj && segObj.queryData;
                            if (typeof qdStr === 'string') {
                                const qd2 = JSON.parse(qdStr);
                                if (qd2 && Array.isArray(qd2.queries)) return qd2.queries;
                            }
                        } catch (e2) {}
                    }
                }
                logger.warn('[WL] valve-ssr-data 已找到但未含 queries（愿望单可能为空或私密）');
            }
            // 旧版格式回退：内联 JSON.parse("...") 模式
            let idx = 0;
            while ((idx = text.indexOf('JSON.parse(', idx)) !== -1) {
                const start = text.indexOf('"', idx + 11);
                if (start === -1) { idx++; continue; }
                let i = start + 1, inEsc = false;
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
                if (typeof decoded === 'string' && decoded.indexOf('queryData') !== -1) {
                    try {
                        const outer = JSON.parse(decoded);
                        if (outer && typeof outer.queryData === 'string') {
                            const qd = JSON.parse(outer.queryData);
                            if (qd && Array.isArray(qd.queries)) return qd.queries;
                        }
                    } catch (_) {}
                }
                idx = i + 1;
            }
        } catch (e) { logger.warn('[WL] SSR 提取失败', e); }
        return null;
    }

    // 从 SSR queries 数组提取愿望单条目（appid + name）
    function faWlExtractEntries(queries) {
        const entries = [];
        const storeItemNames = {};
        for (const query of queries) {
            if (!query || !query.state || !query.state.data) continue;
            const data = query.state.data;
            const qKey = query.queryKey || [];
            // 愿望单条目（含 appid/priority/date_added）
            if (qKey[0] === 'WishlistSortedFiltered') {
                const payload = Array.isArray(data) ? { items: data } : data;
                if (payload && Array.isArray(payload.items)) {
                    for (const item of payload.items) {
                        if (item && item.appid) entries.push({ appid: Number(item.appid), name: '' });
                    }
                }
            }
            // StoreItem 详情（含名称）
            if (qKey.length >= 3 && qKey[0] === 'StoreItem') {
                const appId = parseInt(String(qKey[1]).replace(/^app_/, ''), 10);
                if (appId && data && data.default_info && data.default_info.name) {
                    storeItemNames[appId] = String(data.default_info.name);
                }
            }
        }
        // 去重 + 补名称
        const seen = {};
        const unique = [];
        for (const e of entries) {
            if (e.appid && !seen[e.appid]) {
                seen[e.appid] = true;
                e.name = storeItemNames[e.appid] || ('App ' + e.appid);
                unique.push(e);
            }
        }
        return unique;
    }

    // 来源1：从愿望单页面 HTML 抓取 SSR 数据（最可靠；?l=schinese 使内嵌名称为中文）
    function faWlFetchFromPage(steamid) {
        const isProfileId = /^\d{17}$/.test(String(steamid));
        const url = isProfileId
            ? 'https://store.steampowered.com/wishlist/profiles/' + steamid + '/?l=schinese'
            : 'https://store.steampowered.com/wishlist/id/' + steamid + '/?l=schinese';
        // 请求/解析任一失败均按无数据空数组处理（SSR 页不可用时会走 GetWishlist API 兜底）
        return gmFetch(url, 30000)
            .then(html => {
                const queries = faWlExtractQueryData(html);
                return queries ? faWlExtractEntries(queries) : [];
            })
            .catch(() => []);
    }

    // 来源2：IWishlistService/GetWishlist/v1（参考 steam-family-game-analysis v2.17/v2.18）
    // 旧 store wishlistdata 分页接口已被 Steam 下线（302→商店首页 HTML），替换为 GetWishlist：
    // 匿名可访问，单次返回全部条目（appid/priority/date_added，无名称——名称由 SSR StoreItem + GetItems 补全）
    // 注意：私密愿望单返回 200 + 空 items（无法区分"空愿望单"与"私密"，均按无数据处理）
    function faWlFetchFromApi(steamid) {
        const sid = String(steamid || '').trim();
        // API 只接受 64 位 steamid；家庭组成员列表均为 64 位，其余（自定义 vanity）按无数据处理
        if (!/^\d{17}$/.test(sid)) return Promise.resolve([]);
        return requestSteamAPI('https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=' + sid, 20000)
            .then(data => {
                const arr = (data && data.response && Array.isArray(data.response.items)) ? data.response.items : [];
                return arr.filter(it => it && it.appid).map(it => ({ appid: Number(it.appid), name: '' }));
            })
            .catch(() => []); // 请求/解析失败按空处理
    }

    // 批量补全愿望单条目名称：GetItems(include_basic_info) 一次请求多个 appid，
    // language=schinese 与旧 wishlistdata ?l=schinese 行为一致（有中文本地化时返回中文名）
    async function fetchWishlistNamesByGetItems(appids) {
        const map = {};
        const list = [...new Set(appids.map(a => Number(a)).filter(a => a > 0))];
        for (let i = 0; i < list.length; i += 50) {
            const batch = list.slice(i, i + 50);
            const input = {
                ids: batch.map(a => ({ appid: a })),
                context: { language: 'schinese', country_code: 'CN', steam_realm: 1 },
                data_request: { include_basic_info: true }
            };
            const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
            try {
                const json = await requestSteamAPI(url);
                const items = (json && json.response && json.response.store_items) || [];
                items.forEach(it => {
                    const nm = it && it.basic_info && it.basic_info.name;
                    if (it && it.appid && nm) map[Number(it.appid)] = String(nm);
                });
            } catch (e) { logger.warn('[SFD-WL] GetItems 批量补名失败（批次 ' + (i / 50 + 1) + '）', e); }
        }
        return map;
    }

    // 获取单个成员的愿望单（SSR + API 并行抓取 + 合并）
    async function fetchMemberWishlist(steamid) {
        const [ssrEntries, apiEntries] = await Promise.all([faWlFetchFromPage(steamid), faWlFetchFromApi(steamid)]);
        const apiMap = {};
        apiEntries.forEach(e => { if (e && e.appid) apiMap[e.appid] = e; });
        const result = [];
        const seen = {};
        // SSR 为基底（appid + 可能的名称）
        ssrEntries.forEach(e => {
            const api = apiMap[e.appid];
            const name = (api && api.name && api.name !== ('App ' + e.appid)) ? api.name : (e.name || ('App ' + e.appid));
            result.push({ appid: e.appid, name });
            seen[e.appid] = true;
        });
        // API 有但 SSR 没有的
        apiEntries.forEach(e => {
            if (!seen[e.appid]) result.push({ appid: e.appid, name: e.name || ('App ' + e.appid) });
        });
        return result;
    }

    // 获取所有成员的愿望单（合并去重，2并发）
    async function fetchAllWishlists(members, onProgress) {
        const merged = {}; // appid -> { appid, name, wishers: [steamid,...] }
        const CONCURRENCY = 2;
        let idx = 0, running = 0, completed = 0;
        // 每个成员的完成状态：steamid -> 'pending' | 'loading' | 'done'
        const statusMap = {};
        members.forEach(m => { statusMap[m.steamid] = 'pending'; });
        return new Promise(resolve => {
            function finishMember(sid) {
                running--;
                completed++;
                statusMap[sid] = 'done';
                if (onProgress) onProgress(statusMap);
                if (completed >= members.length) { resolve(); return; }
                launchNext();
            }
            function launchNext() {
                while (running < CONCURRENCY && idx < members.length) {
                    const m = members[idx++];
                    running++;
                    statusMap[m.steamid] = 'loading';
                    if (onProgress) onProgress(statusMap);
                    fetchMemberWishlist(m.steamid).then(entries => {
                        entries.forEach(e => {
                            if (!merged[e.appid]) {
                                merged[e.appid] = { appid: e.appid, name: e.name, wishers: [] };
                            } else {
                                // 已存在：用有效名称覆盖占位名（App xxx）
                                const isPlaceholder = n => !n || /^App \d+$/.test(n);
                                if (isPlaceholder(merged[e.appid].name) && !isPlaceholder(e.name)) {
                                    merged[e.appid].name = e.name;
                                }
                            }
                            merged[e.appid].wishers.push(m.steamid);
                        });
                        finishMember(m.steamid);
                    }).catch(err => {
                        // 单个成员失败不得阻塞整体推进：计数照常递增，该成员愿望单视为空（merged 不写入）
                        logger.warn('[SFD-WL] 成员愿望单获取失败: ' + m.steamid, err);
                        finishMember(m.steamid);
                    });
                }
            }
            launchNext();
        }).then(async () => {
        // 标记家庭库已有的游戏
        const libSet = new Set();
        const gl = state.family.gameList;
        if (gl && gl.GameList) gl.GameList.forEach(a => libSet.add(a));
        Object.values(merged).forEach(g => { g.inLibrary = libSet.has(g.appid); });
        // GetWishlist / SSR StoreItem 仅覆盖部分名称：占位名（App xxx）条目批量经 GetItems 补全
        const placeholders = Object.values(merged).filter(g => !g.name || /^App \d+$/.test(g.name));
        if (placeholders.length) {
            const nmMap = await fetchWishlistNamesByGetItems(placeholders.map(g => g.appid));
            placeholders.forEach(g => { if (nmMap[g.appid]) g.name = nmMap[g.appid]; });
        }
        // 回写中文名到全局名称缓存：其他模块（月度游戏/贡献列表/好友对比）遇到同 appid 直接命中，不再请求 appdetails
        const zhRe = /[\u4e00-\u9fff]/;
        let zhAdded = 0;
        const now = Date.now();
        Object.values(merged).forEach(g => {
            const id = String(g.appid);
            if (g.name && zhRe.test(g.name) && !_gameNameCache[id]) {
                _gameNameCache[id] = { name: g.name, ts: now };
                zhAdded++;
            }
        });
        if (zhAdded > 0) {
            storage.setGameNameCache(_gameNameCache);
        }
        // 排序：按 appid 降序（大号在前，小号在后）
        return Object.values(merged).sort((a, b) => b.appid - a.appid);
        });
    }

    // 愿望单状态（memberFilter: 点击成员分布卡筛选该成员的愿望单，String(steamid)|null）
    let wlState = { data: null, loading: false, filter: 'all', kpiFilter: 'all', memberFilter: null, page: 1, updatedAt: 0 };
    function renderFamilyWishlistTab() {
        const fi = state.family.info;
        if (!fi || !fi.family_member || fi.family_member.length === 0) {
            return h('div', { class: 'sfd-family-empty', text: '无成员数据'});
        }
        const members = fi.family_member;
        const container = h('div', { style: { flex: '1', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '0' } });

        // 检查愿望单缓存（永久保存，无TTL；仅手动点击"刷新愿望单"时清除重取）
        if (!wlState.data && !wlState.loading) {
            const cached = storage.getWishlistCache();
            if (cached && cached.steamid === state.family.popupSteamid && cached.data) {
                // 重新计算 inLibrary 标记（家庭库可能已变化）
                const libSet = new Set();
                const gl = state.family.gameList;
                if (gl && gl.GameList) gl.GameList.forEach(a => libSet.add(a));
                cached.data.forEach(g => { g.inLibrary = libSet.has(g.appid); });
                wlState.data = cached.data;
                wlState.updatedAt = cached._ts || 0;
            }
        }

        // 加载中 / 触发加载：显示科技感进度条
        if (wlState.loading || !wlState.data) {
            const avatarMap = buildAvatarMap();
            const allMembers = fillPendingSlots(members);
            const idMap = fi.steamIdtoName || {};
            // 进度状态
            if (!wlState.loading) {
                wlState.loading = true;
                // 首次打开立即将第一个成员设为 loading，让动效立即显示
                const initStatusMap = {};
                if (members.length > 0) initStatusMap[members[0].steamid] = 'loading';
                wlState.progress = { statusMap: initStatusMap };
            }
            const prog = wlState.progress || { statusMap: {} };

            // 构建进度条 UI
            const loadWrap = h('div', { style: { flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' } });
            loadWrap.appendChild(h('div', { style: { fontSize: '14px', fontWeight: '600', color: '#c7d5e0' }, text: '正在获取家庭成员愿望单'}));

            // 进度条主体：6个头像节点 + 连线
            const nodes = h('div', { style: { display: 'flex', alignItems: 'center', gap: '0', position: 'relative' } });
            const lineW = 40; // 节点间连线宽度
            allMembers.forEach((m, i) => {
                const sid = String(m.steamid);
                const status = m.pending ? 'pending' : (prog.statusMap[sid] || 'pending');
                const av = m.pending ? null : (avatarMap[sid] || DEFAULT_AVATAR);
                const nm = familyNameOf(m, idMap);
                const color = m.pending ? '#475569' : CHART_COLORS[i % CHART_COLORS.length];
                // 连线（第一个之前不画）
                if (i > 0) {
                    const prevStatus = allMembers[i - 1].pending ? 'pending' : (prog.statusMap[String(allMembers[i - 1].steamid)] || 'pending');
                    const lineDone = (status === 'done' || status === 'loading') && (prevStatus === 'done' || prevStatus === 'loading');
                    const lineLoading = status === 'loading' && prevStatus === 'done';
                    nodes.appendChild(h('div', { style: { width: lineW + 'px', height: '3px', borderRadius: '2px', background: lineDone ? color : 'rgba(255,255,255,0.08)', transition: 'background 0.4s ease', position: 'relative', overflow: 'hidden' } }, lineLoading ? [h('div', { style: { position: 'absolute', top: '0', left: '0', height: '100%', width: '100%', background: `linear-gradient(90deg, transparent, ${color}, transparent)`, animation: 'sfd-wl-slide 1.2s linear infinite' } })] : []));
                }
                // 头像节点
                const nodeWrap = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' } });
                const ringColor = status === 'done' ? '#34d399' : (status === 'loading' ? color : 'rgba(255,255,255,0.12)');
                const nodeDiv = h('div', { style: { width: '48px', height: '48px', borderRadius: '50%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' } });
                // 外环发光
                if (status === 'loading') {
                    nodeDiv.appendChild(h('div', { style: { position: 'absolute', inset: '-4px', borderRadius: '50%', border: `2px solid ${color}`, opacity: '0.4', animation: 'sfd-wl-pulse 1.5s ease-in-out infinite' } }));
                }
                if (m.pending) {
                    nodeDiv.appendChild(h('div', { style: { width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(100,116,139,0.1)', border: `2px dashed rgba(100,116,139,0.3)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }, html: ICONS.userPlaceholder }));
                } else {
                    nodeDiv.appendChild(h('img', { src: av, style: { width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${ringColor}`, opacity: status === 'pending' ? '0.3' : '1', transition: 'all 0.4s ease' }, loading: 'lazy', onerror: function() { this.onerror = null; this.src = DEFAULT_AVATAR; } }));
                }
                // 完成勾
                if (status === 'done') {
                    nodeDiv.appendChild(h('div', { style: { position: 'absolute', bottom: '-2px', right: '-2px', width: '18px', height: '18px', borderRadius: '50%', background: '#34d399', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #0f172a' }, html: `<span style="display:inline-flex;color:#0f172a">${ICONS.check}</span>` }));
                }
                // loading 旋转环
                if (status === 'loading') {
                    nodeDiv.appendChild(h('div', { style: { position: 'absolute', inset: '0', borderRadius: '50%', border: '2px solid transparent', borderTopColor: color, borderRightColor: color, animation: 'sfd-wl-spin 0.8s linear infinite' } }));
                }
                nodeWrap.appendChild(nodeDiv);
                // 名称
                nodeWrap.appendChild(h('span', { style: { fontSize: '10px', color: status === 'done' ? '#c6d4df' : (status === 'loading' ? color : '#475569'), maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center', transition: 'color 0.4s ease' }, title: nm, text: nm }));
                nodes.appendChild(nodeWrap);
            });
            loadWrap.appendChild(nodes);

            // 进度文字
            const doneCount = allMembers.filter(m => !m.pending && prog.statusMap[String(m.steamid)] === 'done').length;
            const realTotal = allMembers.filter(m => !m.pending).length;
            loadWrap.appendChild(h('div', { style: { fontSize: '12px', color: '#8a9ba8' }, html: `${doneCount} / ${realTotal} ${'成员已完成'}` }));

            // CSS 动画（注入一次）
            if (!document.getElementById('sfd-wl-progress-css')) {
                const style = document.createElement('style');
                style.id = 'sfd-wl-progress-css';
                style.textContent = `
                    @keyframes sfd-wl-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                    @keyframes sfd-wl-pulse { 0%,100% { transform: scale(1); opacity: 0.4; } 50% { transform: scale(1.15); opacity: 0.1; } }
                    @keyframes sfd-wl-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
                `;
                document.head.appendChild(style);
            }

            container.appendChild(loadWrap);

            // 触发加载（仅首次）；回调带会话校验：换账号后旧请求不得写入新会话的状态/缓存
            if (!wlState._fetchStarted) {
                wlState._fetchStarted = true;
                const fetchSid = String(state.family.popupSteamid);
                fetchAllWishlists(members, (statusMap) => {
                    if (String(state.family.popupSteamid) !== fetchSid) return;
                    wlState.progress = { statusMap: { ...statusMap } };
                    renderFamilyPopup();
                }).then(data => {
                    if (String(state.family.popupSteamid) !== fetchSid) return;
                    wlState.data = data;
                    wlState.loading = false;
                    wlState._fetchStarted = false;
                    wlState.updatedAt = Date.now();
                    storage.setWishlistCache({ steamid: state.family.popupSteamid, data, _ts: wlState.updatedAt });
                    renderFamilyPopup();
                }).catch(err => {
                    // 兜底：抓取链任何一环拒绝都必须复位加载态与在途标记，
                    // 否则 wlState.loading / _fetchStarted 永久为 true → 愿望单 Tab 永久"正在获取…"
                    logger.error('获取家庭成员愿望单失败', err);
                    if (String(state.family.popupSteamid) !== fetchSid) return;
                    wlState.loading = false;
                    wlState._fetchStarted = false;
                    wlState.progress = null;
                    renderFamilyPopup();
                });
            }
            return container;
        }

        const data = wlState.data;
        // 每次渲染按 appid 降序（大号在前），保证旧缓存数据也按新排序展示
        data.sort((a, b) => b.appid - a.appid);
        const avatarMap = buildAvatarMap();
        const idMap = fi.steamIdtoName || {};

        // 筛选
        let filtered = data;
        // 主筛选：KPI 卡片
        if (wlState.kpiFilter === 'inLib') filtered = filtered.filter(g => g.inLibrary);
        else if (wlState.kpiFilter === 'notInLib') filtered = filtered.filter(g => !g.inLibrary);
        else if (wlState.kpiFilter === 'multiWant') filtered = filtered.filter(g => g.wishers.length === members.length);
        else if (wlState.kpiFilter === 'multi2') filtered = filtered.filter(g => g.wishers.length >= 2);
        else if (wlState.kpiFilter === 'single') filtered = filtered.filter(g => g.wishers.length === 1);
        // 成员分布卡筛选：只看该成员许愿的游戏
        if (wlState.memberFilter) filtered = filtered.filter(g => g.wishers.includes(wlState.memberFilter));
        // 次级筛选：1-6人
        if (wlState.filter !== 'all') {
            const wantN = Number(wlState.filter);
            if (!isNaN(wantN)) filtered = filtered.filter(g => g.wishers.length === wantN);
        }

        // 统计
        const total = data.length;
        const inLib = data.filter(g => g.inLibrary).length;
        const multiWant = data.filter(g => g.wishers.length === members.length).length;
        const notInLib = total - inLib;
        const multi2 = data.filter(g => g.wishers.length >= 2).length;
        const single = data.filter(g => g.wishers.length === 1).length;

        // 成员愿望单数量分布（含待加入占位）
        const allMembers = fillPendingSlots(members);
        const memberCounts = allMembers.map(m => {
            const count = m.pending ? 0 : (data.filter(g => g.wishers.includes(m.steamid)).length);
            return { name: familyNameOf(m, idMap), steamid: m.steamid, count, avatar: m.pending ? null : (avatarMap[String(m.steamid)] || DEFAULT_AVATAR), pending: !!m.pending };
        });
        const maxMc = Math.max(1, ...memberCounts.map(m => m.count));

        // 分页（一行4个 × 3行 = 12个）
        const PAGE_SIZE = 20;
        const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        if (wlState.page > totalPages) wlState.page = totalPages;
        const start = (wlState.page - 1) * PAGE_SIZE;
        const pageItems = filtered.slice(start, start + PAGE_SIZE);

        // 主体左右布局
        const body = h('div', { style: { display: 'flex', gap: '12px', flex: '1', minHeight: '0' } });

        // 左侧：KPI田字格（可点击筛选） + 成员愿望单分布
        const leftSide = h('div', { style: { width: '260px', flexShrink: '0', display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', paddingRight: '4px' } });

        // KPI 田字格（2×3，可点击筛选）
        const kpiCards = [
            { key: 'all', val: total, color: '#06cfbe', label: '愿望单总数'},
            { key: 'inLib', val: inLib, color: '#34d399', label: '家庭已有'},
            { key: 'notInLib', val: notInLib, color: '#f59e0b', label: '全家都没'},
            { key: 'multiWant', val: multiWant, color: '#54a0ff', label: '全家想要'},
            { key: 'multi2', val: multi2, color: '#a29bfe', label: '多人想要'},
            { key: 'single', val: single, color: '#ff6b6b', label: '仅1人想要'}
        ];
        const kpiGrid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '8px' } }, kpiCards.map(k => {
            const active = wlState.kpiFilter === k.key;
            return createMetricCard({
                value: String(k.val), label: k.label, accent: k.color, layout: 'label',
                active, onClick: () => { wlState.kpiFilter = active ? 'all' : k.key; wlState.page = 1; renderFamilyPopup(); }
            });
        }));
        leftSide.appendChild(kpiGrid);

        // 成员分布卡片
        const distCard = h('div', { class: 'sfd-family-stat-card', style: { padding: '12px', display: 'flex', flexDirection: 'column' } }, [
            h('div', { style: { fontSize: '13px', fontWeight: '600', color: '#c7d5e0', marginBottom: '8px' }, text: '成员愿望单分布'}),
            ...memberCounts.map((m, i) => {
                const c = CHART_COLORS[i % CHART_COLORS.length];
                const pct = Math.max(3, Math.round(m.count / maxMc * 100));
                if (m.pending) {
                    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px', opacity: '0.4' } }, [
                        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } }, [
                            h('div', { style: { width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(100,116,139,0.15)', border: `2px dashed ${c}`, flexShrink: '0', display: 'flex', alignItems: 'center', justifyContent: 'center' }, html: ICONS.userPlaceholder }),
                            h('span', { style: { color: '#64748b', fontStyle: 'italic', flex: '1' }, text: '待加入'}),
                            h('span', { style: { color: '#475569', fontWeight: '700', flexShrink: '0' }, text: '0' })
                        ]),
                        h('div', { style: { height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' } }, [
                            h('div', { style: { height: '100%', borderRadius: '3px', background: 'rgba(100,116,139,0.2)', width: '3%' } })
                        ])
                    ]);
                }
                return h('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px', opacity: m.count === 0 ? '0.5' : '1', cursor: 'pointer', padding: '4px 6px', borderRadius: '6px', background: wlState.memberFilter === String(m.steamid) ? 'rgba(102,192,244,0.12)' : 'transparent', transition: 'background 0.2s ease' },
                    title: '点击筛选该成员的愿望单',
                    onClick: () => {
                        wlState.memberFilter = wlState.memberFilter === String(m.steamid) ? null : String(m.steamid);
                        wlState.page = 1;
                        renderFamilyPopup();
                    }
                }, [
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } }, [
                        h('img', { src: m.avatar, style: { width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${c}`, flexShrink: '0' }, loading: 'lazy', onerror: function() { this.onerror = null; this.src = DEFAULT_AVATAR; } }),
                        h('span', { style: { color: '#e2e8f0', fontWeight: '600', flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: m.name }),
                        h('span', { style: { color: c, fontWeight: '700', flexShrink: '0' }, text: String(m.count) })
                    ]),
                    h('div', { style: { height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' } }, [
                        h('div', { style: { height: '100%', borderRadius: '3px', background: c, width: pct + '%', transition: 'width 0.4s ease' } })
                    ])
                ]);
            })
        ]);
        leftSide.appendChild(distCard);

        // 刷新按钮内嵌更新时间（有数据时显示，替代下方独立时间行）
        const refreshChildren = [h('span', { text: '刷新愿望单'})];
        if (wlState.updatedAt > 0) {
            refreshChildren.push(h('span', { style: { fontSize: '10px', color: '#8a9ba8', whiteSpace: 'nowrap' }, text: new Date(wlState.updatedAt).toLocaleString(locale, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) }));
        }
        leftSide.appendChild(h('button', { class: 'sfd-btn sfd-btn-sm sfd-btn-ghost', style: { width: '100%', flexShrink: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }, onClick: () => { storage.delWishlistCache(); wlState.data = null; wlState.page = 1; wlState.kpiFilter = 'all'; wlState.memberFilter = null; wlState.updatedAt = 0; renderFamilyPopup(); } }, refreshChildren));
        body.appendChild(leftSide);

        // 右侧：次级筛选 + 游戏列表
        const rightSide = h('div', { style: { flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column' } });

        // 工具栏
        const toolbar = h('div', { style: { display: 'flex', gap: '8px', marginBottom: '8px', flexShrink: '0', flexWrap: 'wrap', alignItems: 'center' } });
        // 成员筛选标签（点击成员分布卡后显示，可点击取消）
        if (wlState.memberFilter) {
            const mName = familyNameOf({ steamid: wlState.memberFilter }, idMap);
            toolbar.appendChild(h('button', {
                class: 'sfd-btn sfd-btn-sm sfd-btn-primary',
                style: { display: 'inline-flex', alignItems: 'center', gap: '5px' },
                title: '点击取消成员筛选',
                onClick: () => { wlState.memberFilter = null; wlState.page = 1; renderFamilyPopup(); }
            }, [
                h('img', { src: avatarMap[wlState.memberFilter] || DEFAULT_AVATAR, style: { width: '16px', height: '16px', borderRadius: '50%', objectFit: 'cover' }, loading: 'lazy' }),
                h('span', { text: mName + ' ×' })
            ]));
        }
        // 次级筛选按钮：全部、1人、2人、3人、4人、5人、6人（无数据则灰色禁用）
        const wisherCounts = {};
        for (let n = 1; n <= 6; n++) wisherCounts[n] = data.filter(g => g.wishers.length === n).length;
        const filterKeys = ['all', 1, 2, 3, 4, 5, 6];
        filterKeys.forEach(key => {
            const isAll = key === 'all';
            const label = isAll ? ('全部') : `${key}${'人'}`;
            const active = wlState.filter === String(key);
            const noData = !isAll && wisherCounts[key] === 0;
            const btn = h('button', {
                class: `sfd-btn sfd-btn-sm ${active ? 'sfd-btn-primary' : 'sfd-btn-ghost'}`,
                text: label,
                style: noData ? { opacity: '0.35', cursor: 'not-allowed', filter: 'grayscale(0.8)' } : {},
                onClick: noData ? null : () => { wlState.filter = String(key); wlState.page = 1; renderFamilyPopup(); }
            });
            if (noData) btn.disabled = true;
            toolbar.appendChild(btn);
        });
        rightSide.appendChild(toolbar);

        // 游戏网格（alignContent:start：卡片不足满页时行高不被拉伸填满容器，避免卡片拉长）
        const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '8px', overflowY: 'auto', flex: '1', minHeight: '0', paddingRight: '4px', alignContent: 'start' } });
        if (pageItems.length === 0) {
            grid.appendChild(h('div', { class: 'sfd-family-empty', text: '无匹配结果'}));
        } else {
            pageItems.forEach(game => {
                const os = getOwnerStyle(game.wishers.length);
                // 构建 wisher 头像元素（用 h() 创建 DOM，确保可靠渲染）
                const wisherEls = game.wishers.slice(0, 6).map((sid, wi) => {
                    const c = CHART_COLORS[wi % CHART_COLORS.length];
                    const av = avatarMap[String(sid)] || DEFAULT_AVATAR;
                    const nm = (idMap && idMap[sid]) || familyNameOf({ steamid: sid }, idMap);
                    return h('img', { src: av, style: { width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${c}` }, loading: 'lazy', title: nm, onerror: function() { this.onerror = null; this.src = DEFAULT_AVATAR; } });
                });
                if (game.wishers.length > 6) {
                    wisherEls.push(h('span', { style: { fontSize: '10px', color: '#8a9ba8', alignSelf: 'center' }, text: `+${game.wishers.length - 6}` }));
                }
                // 家庭已有：按许愿人数着色；家庭都无：灰色（not-owned 灰图+降透明度，与最近游玩一致）
                grid.appendChild(h('div', { class: `sfd-pl-recent-card sfd-fam-dyn-card${game.inLibrary ? '' : ' not-owned'}`, style: game.inLibrary ? { background: os.bg, borderColor: os.border } : {} }, [
                    (() => {
                        // 宽比例海报：上/左/右贴边，与家庭入库动态卡片同款（467x181 header 加载链）
                        return buildWidePosterThumb(game.appid);
                    })(),
                    h('div', { class: 'sfd-pl-recent-info' }, [
                        (() => { const el = h('a', { class: 'sfd-pl-recent-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }); loadGameZhName(el, game.appid, game.name); return el; })(),
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '4px' } }, wisherEls)
                    ])
                ]));
            });
        }
        rightSide.appendChild(grid);

        // 分页
        if (totalPages > 1) {
            rightSide.appendChild(createPagination(wlState.page, totalPages, (p) => { wlState.page = p; renderFamilyPopup(); }));
        }

        body.appendChild(rightSide);

        // 愿望单构成进度条：总长度=愿望单总数，按 家庭已有/全家都没/全家想要 三段拆分
        // 全家想要包含在家庭未有内，故"全家都没"段 = 家庭未有 - 全家想要，三段合计=总数；颜色直接引用 KPI 卡片保持同步
        const multiInBar = Math.min(multiWant, notInLib);
        const barTotal = Math.max(1, total);
        const kpiColorMap = Object.fromEntries(kpiCards.map(k => [k.key, k.color]));
        const segDefs = [
            { key: 'inLib', label: '家庭已有', val: inLib, color: kpiColorMap.inLib },
            { key: 'notInLib', label: '全家都没', val: notInLib - multiInBar, color: kpiColorMap.notInLib },
            { key: 'multiWant', label: '全家想要', val: multiInBar, color: kpiColorMap.multiWant }
        ];
        const wlBar = h('div', { style: { flexShrink: '0', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '6px' } });
        // 堆叠进度条（整条=愿望单总数 100%，悬停显示数量+占比，点击切换 KPI 筛选）
        const track = h('div', { style: { display: 'flex', height: '10px', borderRadius: '5px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' } });
        segDefs.forEach(seg => {
            if (seg.val <= 0) return;
            const pct = (seg.val / barTotal * 100).toFixed(1);
            track.appendChild(h('div', {
                style: { width: (seg.val / barTotal * 100) + '%', background: seg.color, opacity: '0.75', transition: 'width 0.4s ease', cursor: 'pointer' },
                title: `${seg.label}: ${seg.val} (${pct}%)`,
                onClick: () => { wlState.kpiFilter = wlState.kpiFilter === seg.key ? 'all' : seg.key; wlState.page = 1; renderFamilyPopup(); }
            }));
        });
        wlBar.appendChild(track);
        container.appendChild(wlBar);

        container.appendChild(body);
        return container;
    }

    // ==================== 精品游戏 Tab ====================
    let _stressGamesCache = null;
    let _stressLoadFailed = false;
    let _stressForceNetwork = false; // 刷新时强制跳过@resource走网络
    const STRESS_JSON_URL = 'https://raw.githubusercontent.com/SmallFork/json/main/Featured_Games.json';

    // 获取精品游戏列表（从缓存中提取所有年份的游戏）
    function getStressAllGames() {
        if (!_stressGamesCache) return [];
        const raw = _stressGamesCache;
        if (Array.isArray(raw)) return raw;
        const all = [];
        Object.values(raw).forEach(v => { if (Array.isArray(v)) all.push(...v); });
        return all;
    }

    // 商店页面所有权检测缓存（appid → 'self'|'family'|false/null=未检测）
    const _stressStoreOwnedCache = new Map();
    const _stressStorePending = new Set();
    let _stressDetectDBLoaded = false;
    // 从 IndexedDB 加载持久化检测结果到内存缓存（按每条记录的 ts 判断是否过期）
    function _loadStressDetectCache() {
        if (_stressDetectDBLoaded) return;
        _stressDetectDBLoaded = true;
        const dbCache = storage.getStressDetectCache();
        if (dbCache && typeof dbCache === 'object') {
            const entries = dbCache.entries || dbCache;
            if (entries && typeof entries === 'object') {
                let loadedCount = 0, expiredCount = 0;
                const now = Date.now();
                Object.entries(entries).forEach(([appid, val]) => {
                    const result = val.result !== undefined ? val.result : val;
                    const entryTs = val.ts || 0;
                    // 按每条记录自己的时间戳判断是否在 TTL 内
                    if (now - entryTs > STRESS_DETECT_TTL) {
                        expiredCount++;
                        return; // 跳过过期记录
                    }
                    _stressStoreOwnedCache.set(Number(appid), result); // key 统一用 Number
                    loadedCount++;
                });
                if (loadedCount > 0) {
                }
            }
        }
    }
    // 持久化单条检测结果到 IndexedDB（同时清理过期记录）
    // 检测结果合批落盘：逐条「全量读+全量写回」是 O(N²) 序列化；内存缓冲 + 定时器统一落盘，持久化结构与键名不变
    let _stressDetectSaveTimer = null;
    const _stressDetectPendingWrites = new Map();
    // 立即冲刷：把缓冲中的结果写入（beforeunload 也会调用，见 D7）
    function _flushStressDetectWrites() {
        if (_stressDetectSaveTimer) { clearTimeout(_stressDetectSaveTimer); _stressDetectSaveTimer = null; }
        if (!_stressDetectPendingWrites.size) return;
        const pending = new Map(_stressDetectPendingWrites);
        _stressDetectPendingWrites.clear();
        const dbCache = storage.getStressDetectCache();
        let entries = {};
        if (dbCache && dbCache.entries) entries = dbCache.entries;
        else if (dbCache && typeof dbCache === 'object' && !dbCache._ts) entries = dbCache;
        // 清理过期记录（空值安全：与加载侧 _loadStressDetectCache 的 val.ts || 0 兼容性对齐）
        const now = Date.now();
        Object.keys(entries).forEach(key => {
            const entry = entries[key];
            const entryTs = (entry && entry.ts) || 0;
            if (now - entryTs > STRESS_DETECT_TTL) delete entries[key];
        });
        // 写入缓冲中的新记录
        pending.forEach((result, appid) => { entries[appid] = { result, ts: now }; });
        storage.setStressDetectCache({ entries, _ts: now });
    }
    function _persistStressDetectResult(appid, result) {
        _stressDetectPendingWrites.set(appid, result);
        if (_stressDetectSaveTimer) clearTimeout(_stressDetectSaveTimer);
        _stressDetectSaveTimer = setTimeout(() => { _stressDetectSaveTimer = null; _flushStressDetectWrites(); }, 1500);
    }
    // 个人游戏库 appid 集合缓存（用于已发售游戏快速对比，避免网页请求）
    let _personalAppIdSet = null;
    function getPersonalAppIdSet() {
        if (_personalAppIdSet) return _personalAppIdSet;
        const cache = state.personal.gamesCache;
        if (!cache || !cache.games) { return null; }
        _personalAppIdSet = new Set(cache.games.map(g => Number(g.appid)));
        return _personalAppIdSet;
    }

    // 商店页预购检测的全局闸门与排队队列。
    // 渲染路径（countOwned / buildSegmentedGroupBar / buildStressCard / 焦点卡）会在同一帧内
    // 对分组里每个未发售 appid 调用 checkStressStoreFamilyOwnership，不设上限就会瞬间发出
    // 几十个整页商店请求（Steam 429）。上限与卡片渲染处既有并发链的 CHECK_CONCURRENCY 保持一致。
    const STRESS_CHECK_CONCURRENCY = 3;
    let _stressCheckActive = 0;
    const _stressCheckQueue = []; // 等待发出的 appid（FIFO）

    // 槽位释放：按 FIFO 放行排队项（排队期间可能已被缓存命中/清除，跳过无效项）
    function _stressCheckSlotDone() {
        _stressCheckActive = Math.max(0, _stressCheckActive - 1);
        while (_stressCheckActive < STRESS_CHECK_CONCURRENCY && _stressCheckQueue.length) {
            const next = _stressCheckQueue.shift();
            if (_stressStoreOwnedCache.has(next) || !_stressStorePending.has(next)) continue;
            _sendStressStoreCheck(next);
        }
    }

    function _sendStressStoreCheck(appid) {
        _stressCheckActive++;
        const url = `https://store.steampowered.com/app/${appid}?l=schinese`;

        try {
        GM_xmlhttpRequest({
            method: 'GET',
            url: url,
            timeout: 15000,
            onload(resp) {
                let ownType = false;
                // 非 2xx（限流/错误页）不含拥有标记，按失败处理：不写缓存、不持久化，
                // 否则已拥有/已预购的游戏会被误标"未拥有"并固化 24 小时
                const httpFailed = resp.status < 200 || resp.status >= 300;
                if (httpFailed) {
                    logger.warn(`2026精品 预购检测失败: appid=${appid}, HTTP ${resp.status}`);
                } else {
                    try {
                        const html = resp.responseText || '';
                        // 1. 自己预购/已拥有：game_area_already_owned（优先检测，因为可能同时出现 family 和自己）
                        if (html.includes('game_area_already_owned') && html.includes('steamdb_already_in_library_link')) {
                            ownType = 'self';
                        } else if (html.includes('ds_owned_flag') && html.includes('already_in_library')) {
                            ownType = 'self';
                        }
                        // 2. 家庭组预购：family_info
                        else if (html.includes('family_info') && html.includes('steamdb_already_in_library_link')) {
                            ownType = 'family';
                        } else if (html.includes('game_purchase_area_owned_by_family')) {
                            ownType = 'family';
                        } else if (html.includes('IN STEAM FAMILY LIBRARY') || html.includes('已在 Steam 家庭组库中')) {
                            ownType = 'family';
                        }
                    } catch (e) {
                        logger.warn(`2026精品 预购检测异常: appid=${appid}`, e);
                    }
                    _stressStoreOwnedCache.set(appid, ownType);
                    _persistStressDetectResult(appid, ownType);
                }
                _stressStorePending.delete(appid);
                if (ownType) updateStressOwnershipUI(appid, ownType);
                _stressCheckSlotDone();
            },
            onerror(err) {
                logger.warn(`2026精品 预购检测网络错误: appid=${appid}`, err);
                // 网络错误不缓存 false：避免本会话内被永久误标"未拥有"
                _stressStorePending.delete(appid);
                _stressCheckSlotDone();
            },
            ontimeout() {
                logger.warn(`2026精品 预购检测超时: appid=${appid}`);
                // 超时不缓存 false：避免本会话内被永久误标"未拥有"
                _stressStorePending.delete(appid);
                _stressCheckSlotDone();
            }
        });
        } catch (e) {
            // GM_xmlhttpRequest 被策略拦截等情况下会同步抛出：必须复位在途计数与排队状态，
            // 否则在途计数只增不减，后续所有检测都会永远滞留在队列里
            logger.warn(`2026精品 预购检测调用失败: appid=${appid}`, e);
            _stressStorePending.delete(appid);
            _stressCheckSlotDone();
        }
    }

    // 检测未发售游戏是否已被预购（渲染路径入口：命中缓存直接返回，未命中则入队，由全局闸门限流发出）
    function checkStressStoreFamilyOwnership(appid) {
        _loadStressDetectCache(); // 首次调用时从 IndexedDB 加载
        if (_stressStoreOwnedCache.has(appid)) {
            return _stressStoreOwnedCache.get(appid);
        }
        if (_stressStorePending.has(appid)) return null;
        _stressStorePending.add(appid);
        // 全局闸门：超出上限的 appid 先排队（pending 已置位，重复调用不会重复入队）
        if (_stressCheckActive < STRESS_CHECK_CONCURRENCY) _sendStressStoreCheck(appid);
        else _stressCheckQueue.push(appid);
        return null;
    }

    // 检测到预购拥有后，更新对应卡片 UI
    function updateStressOwnershipUI(appid, ownType) {
        const dateStr = findGameDateByAppid(appid);
        const labelText = stressOwnedLabel(ownType, dateStr);
        const labelClass = ownType === 'self' ? 'self' : 'family';

        const cards = document.querySelectorAll(`[data-stress-appid="${appid}"]`);
        cards.forEach(card => {
            card.classList.remove('not-owned');
            card.classList.add('owned', `owned-${ownType}`);

            // 如果已有主人头像区域或标签则跳过
            if (card.querySelector('.sfd-stress-owners') || card.querySelector('.sfd-stress-featured-owners') || card.querySelector('.sfd-stress-tag')) return;

            // 焦点卡片：更新徽章
            const badge = card.querySelector('.sfd-stress-featured-badge');
            if (badge) {
                badge.textContent = labelText;
                badge.className = `sfd-stress-featured-badge ${labelClass}`;
                return;
            }

            // 网格卡片：标签追加到日期行尾部（与初始渲染位置一致）
            const meta = card.querySelector('.sfd-stress-meta');
            const tag = document.createElement('div');
            tag.className = `sfd-stress-tag ${labelClass}`;
            tag.textContent = labelText;
            (meta || card).appendChild(tag);
        });

        // 更新未发售分组的头部计数
        const unreleasedGroup = document.getElementById('sfd-stress-unreleased-group');
        if (unreleasedGroup) {
            const header = unreleasedGroup.querySelector('.sfd-stress-group-header');
            const totalCards = unreleasedGroup.querySelectorAll('[data-stress-appid]');
            const ownedCards = unreleasedGroup.querySelectorAll('[data-stress-appid].owned');
            const ownedCount = ownedCards.length;
            const total = totalCards.length;
            const pct = total > 0 ? Math.round(ownedCount / total * 100) : 0;
            if (header) {
                const countEl = header.querySelector('.sfd-stress-group-count');
                const pctEl = header.querySelector('.sfd-stress-group-pct');
                if (countEl) countEl.textContent = `${ownedCount}/${total}`;
                if (pctEl) pctEl.textContent = pct + '%';
                // 重建分段进度条
                const oldBar = header.querySelector('.sfd-stress-group-bar');
                if (oldBar) {
                    const members = (state.family.info && state.family.info.family_member) || [];
                    const games = Array.from(totalCards).map(c => ({ appid: c.dataset.stressAppid }));
                    oldBar.replaceWith(buildSegmentedGroupBar(games, members));
                }
            }
        }
    }

    // 获取游戏的综合拥有状态（家庭组API + 个人游戏库对比 + 未发售网页请求）
    function getStressOwnedInfo(appid) {
        _loadStressDetectCache(); // 确保从 IndexedDB 加载持久化缓存
        const gl = state.family.gameList;
        // 1. 先从 GetSharedLibraryApps 检查
        if (gl && gl.GameInfo && gl.GameInfo[appid]) {
            return { owned: true, owners: gl.GameInfo[appid].owners || [], ownType: 'family' };
        }
        // 2. 再查商店页面检测缓存（未发售游戏网页请求结果）
        const storeType = _stressStoreOwnedCache.get(appid);
        if (storeType && storeType !== false) {
            return { owned: true, owners: [], ownType: storeType };
        }
        // 3. 判断是否已发售：已发售游戏用个人游戏库数据对比，不发起网页请求
        const dateStr = findGameDateByAppid(appid);
        if (isGameReleased(dateStr)) {
            const personalSet = getPersonalAppIdSet();
            if (personalSet && personalSet.has(Number(appid))) {
                _stressStoreOwnedCache.set(appid, 'self');
                return { owned: true, owners: [], ownType: 'self' };
            }
            // 个人游戏库已加载但未拥有时才缓存 false；未加载时不缓存，等待加载后重新检测
            if (personalSet) _stressStoreOwnedCache.set(appid, false);
            return { owned: false, owners: [], ownType: null };
        }
        // 4. 未发售游戏：触发异步网页请求检测（保留进度条）
        const storeResult = checkStressStoreFamilyOwnership(appid);
        if (storeResult && storeResult !== false) {
            return { owned: true, owners: [], ownType: storeResult };
        }
        return { owned: false, owners: [], ownType: null };
    }

    function parseStressDate(dateStr) {
        // 无日期/待定/TBA 返回 null，调用方必须自行处理（按未发售）
        // 数据源 Featured_Games.json（原 2026.json）存在两种格式：2020 年起用「2026年10月6日」，2014-2019 年段用「2019-12-12」ISO 格式，必须都支持
        if (!dateStr) return null;
        const s = String(dateStr);
        let m = s.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
        if (m) return new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
        if (m) return new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        // 无"日"的粗粒度日期按月初/年初归位，与 isGameReleased 的粒度一致
        m = s.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
        if (m) return new Date(parseInt(m[1]), parseInt(m[2]) - 1, 1);
        m = s.match(/(\d{4})\s*年?/);
        if (m) return new Date(parseInt(m[1]), 0, 1);
        return null;
    }

    // 排序辅助：无有效发售日期的游戏统一排在末尾，不让 null 参与数值比较
    function compareStressDateDesc(a, b) {
        const ta = parseStressDate(a.date), tb = parseStressDate(b.date);
        if (!ta) return tb ? 1 : 0;
        if (!tb) return -1;
        return tb - ta;
    }
    function compareStressDateAsc(a, b) {
        const ta = parseStressDate(a.date), tb = parseStressDate(b.date);
        if (!ta) return tb ? 1 : 0;
        if (!tb) return -1;
        return ta - tb;
    }

    // 拥有者头像渲染（网格卡片用）
    function buildOwnerAvatars(owners, maxShow, avatarMap, idMap) {
        const wrap = h('div', { class: 'sfd-stress-owners' });
        owners.slice(0, maxShow).forEach(sid => {
            const sidStr = String(sid);
            const avatar = avatarMap[sidStr] || DEFAULT_AVATAR; // steamid 不是合法头像 hash，拼 URL 必然 404
            const name = idMap[sidStr] || idMap[sid] || 'ID:' + sidStr.slice(-4);
            wrap.appendChild(h('img', {
                src: avatar, loading: 'lazy', title: name,
                onerror: sfAvatarError
            }));
        });
        if (owners.length > maxShow) {
            wrap.appendChild(h('span', { style: { fontSize: '9.5px', color: '#64748b' }, text: `+${owners.length - maxShow}` }));
        }
        return wrap;
    }

    // 构建分段进度条（按成员拥有数量着色，使用 CHART_COLORS）
    function buildSegmentedGroupBar(games, members) {
        const mem = members || [];
        const counts = mem.map(() => 0);
        let storeOwned = 0;
        games.forEach(g => {
            const appid = Number(g.appid) || 0;
            if (appid <= 0) return;
            const info = getStressOwnedInfo(appid);
            if (!info.owned) return;
            if (info.owners && info.owners.length > 0) {
                // 仅计入首次入库成员（owners数组第一个），后续重复购买不计数
                const firstOwner = info.owners[0];
                const idx = mem.findIndex(m => String(firstOwner) === String(m.steamid));
                if (idx >= 0) counts[idx]++;
                else storeOwned++;
            } else {
                storeOwned++;
            }
        });
        const bar = h('div', { class: 'sfd-stress-group-bar' });
        mem.forEach((m, i) => {
            if (counts[i] > 0) {
                bar.appendChild(h('div', {
                    class: 'sfd-stress-group-bar-seg',
                    style: { flexGrow: counts[i], background: CHART_COLORS[i % CHART_COLORS.length] }
                }));
            }
        });
        if (storeOwned > 0) {
            bar.appendChild(h('div', {
                class: 'sfd-stress-group-bar-seg',
                style: { flexGrow: storeOwned, background: '#64748b' }
            }));
        }
        const totalOwned = counts.reduce((s, c) => s + c, 0) + storeOwned;
        const unowned = games.length - totalOwned;
        if (unowned > 0) {
            bar.appendChild(h('div', { style: { flexGrow: unowned } }));
        }
        return bar;
    }

    // 判断游戏日期是否已过（已上市）：统一走 parseStressDate（覆盖 YYYY年M月D日 / YYYY-MM-DD / YYYY年M月 / YYYY年），
    // 双方都归到月初比较，避免同月内显示问题
    function isGameReleased(dateStr) {
        const d = parseStressDate(dateStr);
        if (!d) return false;
        const now = new Date();
        const nowMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const relMonth = new Date(d.getFullYear(), d.getMonth(), 1);
        return relMonth.getTime() <= nowMonth.getTime();
    }

    // 拥有状态标签文本
    function stressOwnedLabel(ownType, dateStr) {
        if (ownType === 'self') {
            return (dateStr && isGameReleased(dateStr)) ? ('自己拥有') : ('自己预购');
        }
        return (dateStr && isGameReleased(dateStr)) ? ('家庭拥有') : ('家庭预购');
    }

    // 精品/系列缓存各配一个惰性构建、按源失效的 Map<appid, date> 索引；缓存为整份重赋值，以「源引用+规模」判定失效；仅内存不持久化
    const _gameDateIndexSlots = new Map();
    function _gameDateIndexFor(tag, source) {
        if (!source) return null;
        const curSize = Array.isArray(source) ? source.length : Object.keys(source).length;
        const slot = _gameDateIndexSlots.get(tag);
        if (slot && slot.source === source && slot.size === curSize) return slot.index;
        const index = new Map();
        const addFrom = (arr) => {
            if (!Array.isArray(arr)) return;
            for (let i = 0; i < arr.length; i++) {
                const g = arr[i];
                if (!g) continue;
                const k = String(g.appid);
                if (!index.has(k)) index.set(k, g.date); // 与原 find 的“首个命中即返回”一致
            }
        };
        if (Array.isArray(source)) addFrom(source);
        else { for (const games of Object.values(source)) addFrom(games); }
        _gameDateIndexSlots.set(tag, { source, size: curSize, index });
        return index;
    }

    // 按 appid 从精品/系列缓存中查找发售日期
    function findGameDateByAppid(appid) {
        const target = String(appid);
        const search = (tag, cache) => {
            const index = _gameDateIndexFor(tag, cache);
            return (index && index.has(target)) ? index.get(target) : null;
        };
        return search('stress', _stressGamesCache) || search('series', _seriesCache);
    }

    // ==================== Humble Choice Tab ====================
    let _humbleCache = null;
    let _humbleLoadFailed = false;
    let _humbleStatsSrc = null;
    let _humbleStats = null;
    const HUMBLE_JSON_URL = 'https://raw.githubusercontent.com/SmallFork/json/main/Humble_Choice.json';
    const HUMBLE_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const HUMBLE_MONTH_ZH = { January: '1月', February: '2月', March: '3月', April: '4月', May: '5月', June: '6月', July: '7月', August: '8月', September: '9月', October: '10月', November: '11月', December: '12月' };
    const HUMBLE_DAY_MS = 86400000;

    function humbleMonthLabel(m) {
        return (HUMBLE_MONTH_ZH[m.month]) || m.month;
    }

    // 进包天数按包上线当月 1 日估算（数据仅有月份粒度）；无完整上市日期返回 null
    function humbleDaysToBundle(game, m) {
        const rel = parseSeriesDate(game.date);
        if (!rel || !rel.full) return null;
        const mi = HUMBLE_MONTHS.indexOf(m.month);
        if (mi < 0) return null;
        return Math.round((new Date(m.year, mi, 1) - rel.date) / HUMBLE_DAY_MS);
    }

    function humbleDaysLabel(days) {
        if (days === null || days === undefined) return '';
        if (days > 0) return `上市 ${days} 天后进包`;
        if (days === 0) return '上市同日进包';
        return `上市前 ${-days} 天进包`;
    }

    // 全量行数据 + 天数统计（不含拥有状态：拥有随家庭库刷新变化，展示时实时取）
    function computeHumbleStats() {
        if (_humbleStatsSrc === _humbleCache && _humbleStats) return _humbleStats;
        const months = (_humbleCache && _humbleCache.months) || [];
        const rows = [];
        let nonSteam = 0, noDate = 0;
        months.forEach(m => {
            (m.games || []).forEach(g => {
                const appid = Number(g.appid) || 0;
                const days = appid > 0 ? humbleDaysToBundle(g, m) : null;
                if (appid <= 0) { nonSteam++; noDate++; }
                else if (days === null) noDate++;
                rows.push({ choice: m.choice, year: m.year, month: m.month, name: g.name, appid, days, publisher: g.publisher || null, note: g.note || null });
            });
        });
        const validDays = rows.map(r => r.days).filter(d => d !== null).sort((a, b) => a - b);
        _humbleStatsSrc = _humbleCache;
        _humbleStats = {
            months, rows, nonSteam, noDate,
            total: rows.length,
            validCount: validDays.length,
            avg: validDays.length ? Math.round(validDays.reduce((s, v) => s + v, 0) / validDays.length) : null,
            median: validDays.length ? validDays[Math.floor(validDays.length / 2)] : null,
            min: validDays.length ? validDays[0] : null,
            max: validDays.length ? validDays[validDays.length - 1] : null
        };
        return _humbleStats;
    }

    function humbleOwnedInfo(appid) {
        return appid > 0 ? getStressOwnedInfo(appid) : { owned: false, owners: [], ownType: null };
    }

    // 海报格子：复用系列海报交互，浮层追加「上市X天进包」与发行商
    function buildHumblePoster(game, m, idMap, avatarMap) {
        const appid = Number(game.appid) || 0;
        const ownedInfo = humbleOwnedInfo(appid);
        const cell = h('div', { class: `sfd-series-poster${ownedInfo.owned ? '' : ' not-owned'}` });
        const img = h('img', { alt: '', loading: 'lazy' });
        // 宽比例海报：与时间线/精品卡片同源加载链（467x181 header，避免窄版胶囊比例）
        cell.appendChild(appid > 0 ? dashLoadWidePosterImg(img, appid) : img);
        if (appid <= 0) return cell;
        cell.addEventListener('click', () => openStoreApp(appid));
        const owners = ownedInfo.owners || [];
        let ownersHtml;
        if (owners.length) {
            const av = owners.map(sid => {
                const s = String(sid);
                const nm = esc(idMap[s] || 'ID:' + s.slice(-4));
                return `<img src="${avatarMap[s] || DEFAULT_AVATAR}" title="${nm}" style="width:22px;height:22px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(102,192,244,0.55);vertical-align:middle">`;
            }).join('');
            ownersHtml = `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin-top:4px">${av}</div>`;
        } else {
            ownersHtml = `<span style="color:#94a3b8">${'家庭未拥有'}</span>`;
        }
        const days = humbleDaysToBundle(game, m);
        const bundleLine = days === null ? '' :
            `<div style="margin-top:2px"><span style="color:${days < 0 ? '#2ed573' : '#ff9f43'}">${esc(humbleDaysLabel(days))}</span>` +
            `<span style="color:#64748b;font-size:11px">${'（按当月1日估算）'}</span></div>`;
        const pubLine = game.publisher ? `<span style="color:#94a3b8">${esc(game.publisher)}</span><br>` : '';
        const tip = `<img data-appid="${appid}" alt="">`
            + `<b>${esc(game.name || `App ${appid}`)}</b><br>`
            + `${game.date ? esc(game.date) + '<br>' : ''}`
            + pubLine
            + bundleLine
            + ownersHtml;
        bindPosterHoverTip(cell, tip, appid);
        return cell;
    }

    // 月包卡片：与系列游戏卡片同构（头部 = 期号+分段进度条+拥有数，正文 = 海报网格）
    function buildHumbleMonthCard(m, idMap, avatarMap, members) {
        const games = m.games || [];
        const ownedCount = games.filter(g => humbleOwnedInfo(Number(g.appid) || 0).owned).length;
        const cols = games.length <= 4 ? 2 : games.length <= 9 ? 3 : games.length <= 16 ? 4 : 5;
        const grid = h('div', { class: 'sfd-series-card-grid', style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } });
        games.forEach(game => grid.appendChild(buildHumblePoster(game, m, idMap, avatarMap)));
        return h('div', { class: 'sfd-series-card' }, [
            h('div', { class: 'sfd-series-card-head' }, [
                h('span', { class: 'sfd-series-card-name', text: `#${m.choice} · ${humbleMonthLabel(m)}` }),
                h('div', { class: 'sfd-series-card-bar' }, [buildSegmentedGroupBar(games, members)]),
                h('span', { class: 'sfd-series-card-count', text: `${ownedCount}/${games.length}` })
            ]),
            grid
        ]);
    }

    function humbleKpi(label, value, color) {
        return h('div', { class: 'sfd-hb-kpi' }, [
            h('div', { class: 'v', text: String(value), style: { color: color || '#e2e8f0' } }),
            h('div', { class: 'k', text: label })
        ]);
    }

    function humbleBarRow(label, count, max, color, rightText) {
        const pct = max > 0 ? Math.max(2, Math.round(count / max * 100)) : 0;
        return h('div', { class: 'sfd-hb-row' }, [
            h('span', { class: 'lb', text: label, title: label }),
            h('div', { class: 'bar' }, [h('div', { style: { width: pct + '%', background: color } })]),
            h('span', { class: 'num', text: rightText || String(count) })
        ]);
    }

    // ---------- 分析入库：总览(内嵌天数分布) / 发行商排行 / 年度趋势 / 极值榜单 ----------
    // 进包天数分桶区块（并入总览底部）
    function buildHumbleDaysSection(st) {
        const box = h('div', { style: { marginBottom: '6px' } });
        const buckets = [
            { label: '上市前进包', test: d => d < 0 },
            { label: '上市 0~30 天', test: d => d >= 0 && d <= 30 },
            { label: '上市 31~90 天', test: d => d > 30 && d <= 90 },
            { label: '上市 91~180 天', test: d => d > 90 && d <= 180 },
            { label: '上市 181~365 天', test: d => d > 180 && d <= 365 },
            { label: '上市 1~2 年', test: d => d > 365 && d <= 730 },
            { label: '上市 2 年以上', test: d => d > 730 }
        ];
        const counts = buckets.map(b => st.rows.filter(r => r.days !== null && b.test(r.days)).length);
        const max = Math.max(...counts, 1);
        box.appendChild(h('div', { class: 'sfd-hb-sec', text: `进包天数分布（${st.validCount} 款有上市日期）`}));
        counts.forEach((c, i) => box.appendChild(humbleBarRow(buckets[i].label, c, max, CHART_COLORS[i % CHART_COLORS.length],
            `${c} 款 · ${Math.round(c / (st.validCount || 1) * 100)}%`)));
        box.appendChild(h('div', { class: 'sfd-hb-note', text: `口径：进包天数 = 包上线当月 1 日 − Steam 上市日期；最早 ${st.min} 天｜最晚 ${st.max} 天｜平均 ${st.avg} 天｜中位 ${st.median} 天；负值 = 发行前就进包（抢首发）；另有 ${st.noDate} 款无上市日期未计入。`}));
        return box;
    }

    function buildHumbleOverview(st) {
        const wrap = h('div');
        const owned = st.rows.filter(r => r.appid > 0 && humbleOwnedInfo(r.appid).owned).length;
        wrap.appendChild(h('div', { class: 'sfd-hb-kpis' }, [
            humbleKpi('总期数', st.months.length, '#66c0f4'),
            humbleKpi('进包游戏', st.total, '#06cfbe'),
            humbleKpi('家庭已拥有', `${owned}/${st.total - st.nonSteam}`, '#2ed573'),
            humbleKpi('平均进包', st.avg === null ? '-' : `${st.avg}天`, '#ff9f43'),
            humbleKpi('中位进包', st.median === null ? '-' : `${st.median}天`, '#a29bfe'),
            humbleKpi('非Steam条目', st.nonSteam, '#64748b')
        ]));
        const byYear = new Map();
        st.rows.forEach(r => byYear.set(r.year, (byYear.get(r.year) || 0) + 1));
        const years = [...byYear.keys()].sort((a, b) => b - a);
        const maxY = Math.max(...years.map(y => byYear.get(y)), 1);
        wrap.appendChild(h('div', { class: 'sfd-hb-sec', text: '年度进包款数分布'}));
        years.forEach((y, i) => wrap.appendChild(humbleBarRow(String(y), byYear.get(y), maxY, CHART_COLORS[i % CHART_COLORS.length])));
        wrap.appendChild(buildHumbleDaysSection(st));
        return wrap;
    }

    function buildHumblePublishers(st) {
        const wrap = h('div');
        const map = new Map();
        st.rows.forEach(r => {
            const key = r.publisher || ('（无发行商信息）');
            if (!map.has(key)) map.set(key, { count: 0, owned: 0, months: new Set() });
            const e = map.get(key);
            e.count++;
            if (r.appid > 0 && humbleOwnedInfo(r.appid).owned) e.owned++;
            e.months.add(r.choice);
        });
        const list = [...map.entries()].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));
        const max = list.length ? list[0][1].count : 1;
        wrap.appendChild(h('div', { class: 'sfd-hb-sec', text: `发行商进包排行榜（共 ${list.length} 家，展示前 30）`}));
        list.slice(0, 30).forEach(([name, e], i) => {
            wrap.appendChild(h('div', { class: 'sfd-hb-trow', style: { gridTemplateColumns: '34px minmax(0,1fr) 200px 190px' } }, [
                h('span', { class: 'rk', text: '#' + (i + 1) }),
                h('span', { class: 'nm', text: name, title: name }),
                h('div', { style: { height: '12px', borderRadius: '4px', background: 'rgba(102,192,244,0.08)', overflow: 'hidden' } },
                    [h('div', { style: { width: Math.max(2, Math.round(e.count / max * 100)) + '%', height: '100%', borderRadius: '4px', background: CHART_COLORS[i % CHART_COLORS.length] } })]),
                h('span', { class: 'sub', text: `${e.count} 款 · ${e.months.size} 期 · 拥有 ${e.owned}`})
            ]));
        });
        if (list.length > 30) {
            const rest = list.slice(30).reduce((s, [, e]) => s + e.count, 0);
            wrap.appendChild(h('div', { class: 'sfd-hb-note', text: `其余 ${list.length - 30} 家共 ${rest} 款`}));
        }
        return wrap;
    }

    function buildHumbleYears(st) {
        const wrap = h('div');
        const byYear = new Map();
        st.rows.forEach(r => { if (!byYear.has(r.year)) byYear.set(r.year, []); byYear.get(r.year).push(r); });
        const years = [...byYear.keys()].sort((a, b) => b - a);
        wrap.appendChild(h('div', { class: 'sfd-hb-sec', text: '年度趋势：平均进包天数越小，说明该年包越偏新游戏'}));
        const head = h('div', { class: 'sfd-hb-trow', style: { gridTemplateColumns: '56px 52px 52px 90px 90px 80px minmax(0,1fr)', background: 'rgba(102,192,244,0.08)', fontWeight: '700', color: '#66c0f4' } }, [
            h('span', { text: '年份'}),
            h('span', { text: '期数'}),
            h('span', { text: '款数'}),
            h('span', { text: '平均进包'}),
            h('span', { text: '中位'}),
            h('span', { text: '家庭拥有'}),
            h('span', { text: '年度最快进包'})
        ]);
        wrap.appendChild(head);
        years.forEach(year => {
            const rows = byYear.get(year);
            const valid = rows.filter(r => r.days !== null).sort((a, b) => a.days - b.days);
            const avg = valid.length ? Math.round(valid.reduce((s, r) => s + r.days, 0) / valid.length) : null;
            const med = valid.length ? valid[Math.floor(valid.length / 2)].days : null;
            const owned = rows.filter(r => r.appid > 0 && humbleOwnedInfo(r.appid).owned).length;
            const fastest = valid.length ? valid[0] : null;
            wrap.appendChild(h('div', { class: 'sfd-hb-trow', style: { gridTemplateColumns: '56px 52px 52px 90px 90px 80px minmax(0,1fr)' } }, [
                h('span', { class: 'rk', text: String(year) }),
                h('span', { text: String(new Set(rows.map(r => r.choice)).size) }),
                h('span', { text: String(rows.length) }),
                h('span', { text: avg === null ? '-' : avg + ('天') }),
                h('span', { text: med === null ? '-' : med + ('天') }),
                h('span', { text: `${owned}/${rows.length}` }),
                fastest
                    ? h('span', { class: 'nm', title: fastest.name }, [seriesRowIcon(fastest.appid, 'sfd-hb-ico'), h('span', { text: `${fastest.name}（${humbleDaysLabel(fastest.days)}）`, style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } })])
                    : h('span', { class: 'sub', text: '-' })
            ]));
        });
        return wrap;
    }

    function buildHumbleExtremes(st) {
        const wrap = h('div');
        const valid = st.rows.filter(r => r.days !== null);
        const asc = [...valid].sort((a, b) => a.days - b.days);
        const desc = [...valid].sort((a, b) => b.days - a.days);
        // 全宽单列区块：行内展开 名称/发行商/期号/天数，避免双列挤压
        const list = (title, arr) => {
            const box = h('div', { style: { marginBottom: '22px' } });
            box.appendChild(h('div', { class: 'sfd-hb-sec', text: title }));
            arr.slice(0, 10).forEach((r, i) => {
                const mi = HUMBLE_MONTHS.indexOf(r.month) + 1;
                box.appendChild(h('div', { class: 'sfd-hb-xrow' }, [
                    h('span', { class: 'rk', text: String(i + 1) }),
                    seriesRowIcon(r.appid, 'sfd-hb-ico'),
                    h('span', { class: 'nm', text: r.name, title: r.name }),
                    h('span', { class: 'pb', text: r.publisher || '-', title: r.publisher || '' }),
                    h('span', { class: 'bi', text: `第${r.choice}期 · ${r.year}年${mi}月`}),
                    h('span', { class: 'd', text: humbleDaysLabel(r.days) })
                ]));
            });
            return box;
        };
        wrap.appendChild(list('抢跑榜 · 最早进包 TOP10', asc));
        wrap.appendChild(list('压箱底榜 · 最晚进包 TOP10', desc));
        wrap.appendChild(h('div', { class: 'sfd-hb-note', text: '抢跑榜：发行前就进包（首发/预购绑定）；压箱底榜：发行多年后才进包的遗珠。天数按包上线当月 1 日估算。'}));
        return wrap;
    }

    // 分析入库弹窗：视图懒构建 + 显隐切换（与 openSeriesDetail 同构）
    function openHumbleChoiceAnalysis(trigger) {
        const st = computeHumbleStats();
        if (!st.total) return;
        let switchTab = null;
        const defs = [
            ['overview', '总览'],
            ['publishers', '发行商排行'],
            ['years', '年度趋势'],
            ['extremes', '极值榜单']
        ];
        const tabBtns = defs.map(([v, label], i) =>
            h('button', { class: `sfd-tab-btn${i === 0 ? ' sfd-active' : ''}`, text: label, onClick: () => switchTab && switchTab(v) }));
        const modal = createModal({
            id: 'sfd-humble-analysis',
            noOutsideClick: true,
            cls: 'sfd-family-popup sfd-series-detail',
            headerContent: h('div', { class: 'sfd-series-head' }, [
                h('h3', { style: { fontWeight: 700 }, text: 'Humble Choice 分析入库'}),
                h('div', { class: 'sfd-tab-bar sfd-tab-boxed' }, tabBtns)
            ]),
            maximizable: true,
            width: 920, height: 620,
            contentId: 'sfd-humble-analysis-body',
            bodyCls: 'sfd-series-body',
            scrollSelector: '#sfd-humble-analysis-body',
            exclusions: [trigger]
        });
        const cache = new Map();
        const buildFor = view => {
            if (cache.has(view)) return cache.get(view);
            let el;
            if (view === 'publishers') el = buildHumblePublishers(st);
            else if (view === 'years') el = buildHumbleYears(st);
            else if (view === 'extremes') el = buildHumbleExtremes(st);
            else el = buildHumbleOverview(st);
            el.style.display = 'none';
            modal.body.appendChild(el);
            cache.set(view, el);
            return el;
        };
        let cur = 'overview';
        const refresh = () => {
            cache.forEach(el => { el.style.display = 'none'; });
            buildFor(cur).style.display = '';
            tabBtns.forEach((b, i) => b.classList.toggle('sfd-active', defs[i][0] === cur));
        };
        switchTab = v => { cur = v; refresh(); };
        refresh();
    }

    // 年份时间轴默认定位：当前年份 → 不晚于当前的最近年份 → 最新（keys 元素可为数字或字符串）
    function pickTimelineYear(keys, saved) {
        const has = (k) => keys.some(x => String(x) === String(k));
        if (has(saved)) return saved;
        const curY = String(new Date().getFullYear());
        if (has(curY)) return keys.find(x => String(x) === curY);
        const past = keys.filter(k => Number(k) <= Number(curY)).sort((a, b) => Number(b) - Number(a))[0];
        return past === undefined ? keys[0] : past;
    }

    // 年份时间轴工厂：渐变主线 + 发光年份节点（精品游戏 / Humble Choice 共用）
    // keys 为年份键数组（倒序），blocks 为年份键→分块映射（可延迟填充），get/set 读写选中年份状态
    // 特殊键 'goty' 渲染为最左侧金色「年度游戏」节点（仅 TGA Tab 传入），点击展示历年年度游戏殿堂
    function buildYearTimeline(keys, blocks, get, set) {
        const lbl = (k) => (k === 'unknown' ? '未知' : k === 'goty' ? '年度游戏' : String(k));
        const wrap = h('div', { class: 'sfd-stress-timeline' }, [h('div', { class: 'sfd-stress-tl-line' })]);
        const nodes = {};
        keys.forEach(k => {
            nodes[k] = h('button', {
                type: 'button', class: 'sfd-stress-tl-node' + (k === 'goty' ? ' sfd-tl-goty' : '') + (k === get() ? ' sfd-active' : ''),
                title: k === 'goty' ? '查看历年年度游戏' : `查看 ${lbl(k)} 年游戏`,
                onClick: () => {
                    if (get() === k) return;
                    set(k);
                    keys.forEach(x => nodes[x].classList.toggle('sfd-active', x === k));
                    keys.forEach(x => { if (blocks[x]) blocks[x].style.display = (x === k) ? '' : 'none'; });
                }
            }, [h('span', { class: 'sfd-stress-tl-dot' }), h('span', { class: 'sfd-stress-tl-year', text: lbl(k) })]);
            wrap.appendChild(nodes[k]);
        });
        return wrap;
    }

    // Humble Choice Tab：数据 @resource 同步优先 → 网络异步；按年分组倒序，年内期号倒序
    function renderHumbleChoiceTab() {
        const container = h('div', { style: { flex: '1', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '0' } });

        // 数据加载（IndexedDB 缓存优先 → @resource 同步兜底 → 网络异步刷新落盘）
        const _humbleRc = readRemoteJsonCache('humble');
        if (!_humbleCache && !_humbleLoadFailed) {
            _humbleCache = (_humbleRc && isRemoteJsonFresh(_humbleRc)) ? _humbleRc.data : readResourceJson('humbleChoiceData', 'Humble Choice');
        }

        if (!_humbleLoadFailed && !isRemoteJsonFresh(_humbleRc) && !isRemoteFetching('humble')) {
            markRemoteFetching('humble', true);
            if (!_humbleCache) container.appendChild(createLoadingEl('正在获取 Humble Choice 数据…', '#f59e0b', 'sfd-stress-loading'));
            gmFetchJson(HUMBLE_JSON_URL, 20000)
                .then(data => { _humbleCache = data; _humbleLoadFailed = false; writeRemoteJsonCache('humble', data); })
                .catch(() => { if (!_humbleCache) _humbleLoadFailed = true; })
                .finally(() => { markRemoteFetching('humble', false); _gamelibPanelCache.humble = null; if (state.gamelib.activeTab === 'humble') renderGameLibraryPopup(); });
            if (!_humbleCache) return container;
        }

        if (_humbleLoadFailed && !_humbleCache) {
            container.appendChild(h('div', { class: 'sfd-stress-empty' }, [
                h('div', { text: '数据获取失败，请检查网络', style: { marginBottom: '12px' } }),
                h('button', { class: 'sfd-btn sfd-btn-primary', text: '重试', onClick: () => { _humbleLoadFailed = false; renderGameLibraryPopup(); } })
            ]));
            return container;
        }

        const months = (_humbleCache && _humbleCache.months) || [];
        if (!months.length) {
            container.appendChild(h('div', { class: 'sfd-stress-empty', text: '暂无数据'}));
            return container;
        }

        const fi = state.family.info;
        const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
        const avatarMap = buildAvatarMap();
        const members = fi ? (fi.family_member || []) : [];
        // Tab 标签已标明「Humble Choice」，内容区不再重复渲染标题；分析入库按钮位于浮窗标题栏刷新按钮左侧

        const byYear = new Map();
        months.forEach(m => { if (!byYear.has(m.year)) byYear.set(m.year, []); byYear.get(m.year).push(m); });
        const years = [...byYear.keys()].sort((a, b) => b - a);

        // 年份时间轴：点击年份节点切换展示该年度的月包分组
        state.gamelib.humbleYear = pickTimelineYear(years, state.gamelib.humbleYear);
        const yearBlocks = {};

        const scrollWrap = h('div', { class: 'sfd-stress-scroll' });
        years.forEach(year => {
            const list = byYear.get(year).sort((a, b) => b.choice - a.choice);
            const allGames = list.reduce((arr, m) => (arr.push(...(m.games || [])), arr), []);
            const ownedCount = allGames.filter(g => humbleOwnedInfo(Number(g.appid) || 0).owned).length;
            // 年度分组：复用精品游戏纯展示头（不折叠），正文为月包卡片网格（一行 3 卡）
            const bodyWrap = h('div', { class: 'sfd-stress-group-body' });
            const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' } });
            list.forEach(m => grid.appendChild(buildHumbleMonthCard(m, idMap, avatarMap, members)));
            bodyWrap.appendChild(grid);
            const header = buildGroupHeaderEx({
                title: `${year} 年`,
                ownedCount,
                total: allGames.length,
                groupGames: allGames,
                members,
                extraChildren: [h('span', { class: 'sfd-dash-updated', text: `${list.length} ${'期'}` })]
            });
            const block = h('div', { class: 'sfd-stress-year-block', style: { display: year === state.gamelib.humbleYear ? '' : 'none' } });
            block.appendChild(h('div', { class: 'sfd-stress-group' }, [header, bodyWrap]));
            scrollWrap.appendChild(block);
            yearBlocks[year] = block;
        });

        container.appendChild(buildYearTimeline(years, yearBlocks, () => state.gamelib.humbleYear, (k) => { state.gamelib.humbleYear = k; }));
        container.appendChild(scrollWrap);
        return container;
    }

    // ==================== 系列游戏 Tab ====================
    let _seriesCache = null;
    let _seriesLoadFailed = false;
    const SERIES_JSON_URL = 'https://raw.githubusercontent.com/SmallFork/json/main/game_series.json';

    function getSeriesAllGames() {
        if (!_seriesCache) return [];
        // 新格式为 { "系列名": [...] } 对象，需展开为数组并注入系列名；
        // "开发商"等元数据键（值为对象而非数组）跳过，并把开发商归属注入每个游戏条目
        if (!Array.isArray(_seriesCache)) {
            const devMap = (_seriesCache['发行商'] && typeof _seriesCache['发行商'] === 'object' && !Array.isArray(_seriesCache['发行商']))
                ? _seriesCache['发行商'] : null;
            const seriesDev = {};
            if (devMap) {
                for (const [dev, list] of Object.entries(devMap)) {
                    (Array.isArray(list) ? list : []).forEach(name => { seriesDev[name] = dev; });
                }
            }
            const all = [];
            for (const [seriesName, games] of Object.entries(_seriesCache)) {
                if (!Array.isArray(games)) continue; // 元数据键（开发商目录等）
                const dev = seriesDev[seriesName];
                games.forEach(g => all.push({ ...g, '系列': seriesName, ...(dev ? { '发行商': dev } : {}) }));
            }
            return all;
        }
        return _seriesCache;
    }

    // ==================== 系列游戏表格工具 ====================
    const SERIES_DAY_MS = 86400000;
    // 中文日期解析："2015年12月7日" → 精确日期；"2016年"/"2016年12月" → 不完整（仅用于排序）；"待定" → null
    function parseSeriesDate(str) {
        if (!str) return null;
        const m = String(str).match(/(\d{4})年(?:(\d{1,2})月)?(?:(\d{1,2})日)?/);
        if (!m) return null;
        const y = +m[1];
        const mo = m[2] !== undefined ? +m[2] : null;
        const d = m[3] !== undefined ? +m[3] : null;
        const sortKey = y * 10000 + (mo || 0) * 100 + (d || 0);
        if (mo === null || d === null) return { full: false, sortKey, date: null };
        return { full: true, sortKey, date: new Date(y, mo - 1, d) };
    }
    // 提取游戏对象上的折扣字段（"-20%": "2024年09月13日" → { level: 20, key: '-20%', dateStr }）
    function getSeriesDiscounts(game) {
        const out = [];
        for (const k of Object.keys(game)) {
            const m = /^-(\d+)%$/.exec(k);
            if (m && game[k]) out.push({ level: +m[1], key: k, dateStr: String(game[k]) });
        }
        return out;
    }
    function seriesDaysSince(date) { return Math.floor((Date.now() - date.getTime()) / SERIES_DAY_MS); }
    function seriesDaysBetween(from, to) { return Math.floor((to.getTime() - from.getTime()) / SERIES_DAY_MS); }
    // 表格单元格与时间轴刻度共用的折扣悬停文案
    function seriesDiscTip(days, dateStr, key) {
        return `在上市后第【${days}天】(${dateStr})出现${key} off`;
    }
    // 折扣刻度颜色分档：浅折≤30% 蒸汽蓝 / 中折31-50% 黄绿(偏黄) / 高折51-79% 翠绿 / 深折≥80% 亮绿；刻度与图例共用
    const SC_TICK_TIERS = [
        { max: 30, color: 'rgba(102,192,244,0.95)', label: '\u226430%' },
        { max: 50, color: 'rgba(214,207,77,0.95)', label: '31-50%' },
        { max: 79, color: 'rgba(111,201,58,0.95)', label: '51-79%' },
        { max: Infinity, color: '#beee11', label: '\u226580%' }
    ];
    function seriesTickColor(level) { return SC_TICK_TIERS.find(t => level <= t.max).color; }

    // ==================== 单个游戏打折曲线弹窗 ====================
    // 点击“折扣表格”中的任意一行 → 弹出该游戏的打折曲线（海报 + 名字 + 曲线）
    let _gcSeq = 0;
    function gameCurveDateLabel(date) {
        const y = date.getFullYear(), m = date.getMonth() + 1;
        return `${y}年${m}月`;
    }
    // 绘制打折曲线 SVG：横轴=时间，纵轴=累计最深折扣（各档位首次达到时点的连线）
    // 纵轴固定 0% ~ -100%（所有游戏同一尺度），阴影填充在曲线下方，图表铺满窗口剩余空间
    function buildGameDiscountCurve(events, pd) {
        const wrap = h('div', { class: 'sfd-gc-chart' });
        wrap.appendChild(h('div', { class: 'sfd-gc-chart-head' }, [
            h('span', { class: 'sfd-gc-chart-title', text: '打折曲线'}),
            h('span', { class: 'sfd-gc-chart-sub', text: '横轴=时间 · 纵轴=折扣深度 0% → -100%（越往下越深） · 悬停节点查看详情'})
        ]));
        if (!events.length) {
            wrap.appendChild(h('div', { class: 'sfd-gc-empty', text: '该游戏暂无折扣记录，无法绘制打折曲线'}));
            return wrap;
        }

        const now = Date.now();
        let t0 = (pd && pd.full) ? pd.date.getTime() : events[0].date.getTime();
        let t1 = Math.max(now, events[events.length - 1].date.getTime());
        if (t1 <= t0) t1 = t0 + 86400000; // 同日兜底，避免除零

        const maxLevel = events.reduce((a, b) => Math.max(a, b.level), 0);
        const yMax = 100, divs = 5; // 纵轴固定 0/-20/-40/-60/-80/-100

        // 累计最深折扣阶梯：仅保留使折扣加深的节点；真实点合并后再追加"今天"投影点（虚线延伸，不参与节点渲染）
        const raw = [{ t: t0, level: 0, dateStr: (pd && pd.full) ? gameCurveDateLabel(pd.date) : '' }];
        let run = 0;
        events.forEach(e => {
            if (e.level <= run) return;
            run = e.level;
            raw.push({ t: e.date.getTime(), level: e.level, dateStr: e.dateStr, key: e.key });
        });
        // 合并同一时刻的重复点（保留更深折扣）
        const pts = [];
        raw.forEach(p => {
            const last = pts[pts.length - 1];
            if (last && Math.abs(last.t - p.t) < 1000) { if (p.level >= last.level) pts[pts.length - 1] = p; return; }
            pts.push(p);
        });
        // "今天"投影：从最后真实点持平延伸到右端（与最后事件几乎同时刻则不重复追加）
        if (pts.length && t1 - pts[pts.length - 1].t >= 1000) {
            pts.push({ t: t1, level: pts[pts.length - 1].level, dateStr: '', isProjection: true });
        }
        // 兜底（不可见）：无任何加深事件时保证至少两点，画出 0% 平线避免路径退化
        if (pts.length < 2) pts.push({ t: t1, level: pts[0].level, dateStr: '' });

        const uid = ++_gcSeq;
        const holder = h('div', { class: 'sfd-gc-chart-svg' });

        // 按容器实际像素绘制：viewBox 与像素 1:1（preserveAspectRatio=none），文字不被拉伸
        const draw = () => {
            const W = Math.max(360, Math.round(holder.clientWidth || 1040));
            const H = Math.max(200, Math.round(holder.clientHeight || 300));
            const L = 48, R = 18, T = 16, B = 34;
            const pw = W - L - R, ph = H - T - B;
            const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
            const X = t => L + ((t - t0) / (t1 - t0)) * pw;
            // 折扣越深位置越低：0% 在顶部，-100% 在底部
            const Y = lv => T + (lv / yMax) * ph;

            let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`;
            svg += `<defs><linearGradient id="sfdGcGrad${uid}" x1="0" y1="0" x2="0" y2="1">`
                + `<stop offset="0%" stop-color="rgba(102,192,244,0.26)"/><stop offset="100%" stop-color="rgba(102,192,244,0.02)"/></linearGradient></defs>`;

            // 水平网格 + 纵轴折扣刻度
            for (let i = 0; i <= divs; i++) {
                const v = yMax * i / divs, y = Y(v);
                svg += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.07)"/>`;
                svg += `<text x="${L - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8a9ba8" font-size="11">${v === 0 ? '0%' : '-' + Math.round(v) + '%'}</text>`;
            }
            // 纵向网格 + 横轴日期
            const xTicks = 4;
            for (let i = 0; i <= xTicks; i++) {
                const x = L + pw * i / xTicks;
                const t = t0 + (t1 - t0) * i / xTicks;
                svg += `<line x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${T + ph}" stroke="rgba(255,255,255,0.04)"/>`;
                const anchor = i === 0 ? 'start' : (i === xTicks ? 'end' : 'middle');
                svg += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="${anchor}" fill="#8a9ba8" font-size="11">${gameCurveDateLabel(new Date(t))}</text>`;
            }

            // 平滑曲线（Catmull-Rom → 三次贝塞尔；控制点限制在本段范围内，保证单调不抖动）
            // 实体段只画真实折扣点；"今天"投影段单独以虚线持平延伸
            const projP = pts[pts.length - 1].isProjection ? pts[pts.length - 1] : null;
            const solidPts = projP ? pts.slice(0, -1) : pts;
            const xy = solidPts.map(p => ({ x: X(p.t), y: Y(p.level) }));
            let line = `M${xy[0].x.toFixed(1)},${xy[0].y.toFixed(1)}`;
            for (let i = 0; i < xy.length - 1; i++) {
                const p0 = xy[i - 1] || xy[i], p1 = xy[i], p2 = xy[i + 1], p3 = xy[i + 2] || p2;
                const yLo = Math.min(p1.y, p2.y), yHi = Math.max(p1.y, p2.y);
                const c1x = clamp(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x);
                const c1y = clamp(p1.y + (p2.y - p0.y) / 6, yLo, yHi);
                const c2x = clamp(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x);
                const c2y = clamp(p2.y - (p3.y - p1.y) / 6, yLo, yHi);
                line += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
            }
            // 面积填充到 -100% 底部基线：阴影位于曲线下方（含延伸到今天的持平时段）
            const base = (T + ph).toFixed(1);
            const areaMid = projP ? ` L${X(projP.t).toFixed(1)},${Y(projP.level).toFixed(1)}` : '';
            const endX = (projP ? X(projP.t) : xy[xy.length - 1].x).toFixed(1);
            svg += `<path d="${line}${areaMid} L${endX},${base} L${xy[0].x.toFixed(1)},${base} Z" fill="url(#sfdGcGrad${uid})" stroke="none"/>`;
            svg += `<path d="${line}" fill="none" stroke="#66c0f4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
            // 史低 → 今天：虚线持平段（当前折扣仍在生效），今天位置不画任何圆圈
            if (projP) {
                svg += `<path d="M${xy[xy.length - 1].x.toFixed(1)},${xy[xy.length - 1].y.toFixed(1)} L${X(projP.t).toFixed(1)},${Y(projP.level).toFixed(1)}" fill="none" stroke="#66c0f4" stroke-width="2" stroke-dasharray="6 5" opacity="0.75"/>`;
            }

            // 节点：各档位首次达到的时点；史低加宽发光（投影点不渲染）
            pts.forEach(p => {
                if (p.isProjection || p.level <= 0) return;
                const cx = X(p.t), cy = Y(p.level);
                const isLow = p.level === maxLevel;
                const color = seriesTickColor(p.level);
                const tip = esc(`${p.key || ('-' + p.level + '%')}${p.dateStr ? ' · ' + p.dateStr : ''}`);
                if (isLow) svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.6"/>`;
                svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${color}" stroke="#0f172a" stroke-width="1.5"><title>${tip}</title></circle>`;
            });
            svg += '</svg>';
            holder.innerHTML = svg;
        };

        wrap.appendChild(holder);
        draw();
        // 弹窗尺寸变化（含最大化/还原）时按新的像素尺寸重绘
        if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(() => { if (holder.isConnected) draw(); });
            ro.observe(holder);
        }
        return wrap;
    }

    function openGameDiscountCurve(game) {
        const appid = Number(game && game.appid) || 0;
        const name = (game && game.name) || '';
        const pd = parseSeriesDate(game && game.date);
        const events = getSeriesDiscounts(game)
            .map(d => {
                const dd = parseSeriesDate(d.dateStr);
                return dd && dd.full ? { level: d.level, key: d.key, dateStr: d.dateStr, date: dd.date } : null;
            })
            .filter(Boolean)
            .sort((a, b) => a.date - b.date || a.level - b.level);

        const modal = createModal({
            id: `sfd-game-curve-${appid || name}`,
            noOutsideClick: true,
            cls: 'sfd-family-popup sfd-series-detail sfd-game-curve',
            titleHtml: `${ICONS.trending} ${'打折曲线'}`,
            width: 1100, height: 700,
            contentId: `sfd-gc-body-${appid || 'x'}`,
            bodyCls: 'sfd-gc-body'
        });

        // 海报：header.jpg 优先，多级回退；新游戏 CDN 缺失时走 Store API 兜底
        const poster = h('div', { class: 'sfd-gc-poster' });
        if (appid > 0) {
            const posterImg = h('img', { alt: '' });
            dashLoadPosterImg(posterImg, appid, () => { posterImg.style.display = 'none'; });
            poster.appendChild(posterImg);
        } else {
            poster.appendChild(h('div', { class: 'sfd-gc-empty', text: '无海报'}));
        }

        // 信息区：名字（右侧带入库人头像） / 上市信息 / 史低 / 各档位 chips
        const info = h('div', { class: 'sfd-gc-info' });
        info.appendChild(h('div', { class: 'sfd-gc-name-row' }, [
            h('div', { class: 'sfd-gc-name', text: name || ('未知游戏') }),
            buildGameOwnBadge(appid)
        ]));
        const subParts = [];
        if (pd && pd.full) {
            const d = seriesDaysSince(pd.date);
            subParts.push(`${game.date} 上市`);
            subParts.push(d >= 0 ? (`上市第 ${d} 天`) : ('未发售'));
        } else if (game && game.date) {
            subParts.push(game.date);
        } else {
            subParts.push('日期不详');
        }
        info.appendChild(h('div', { class: 'sfd-gc-sub', text: subParts.join(' · ') }));

        if (events.length) {
            const low = events.reduce((a, b) => (b.level > a.level ? b : a));
            const lowDays = (pd && pd.full) ? seriesDaysBetween(pd.date, low.date) : null;
            info.appendChild(h('div', { class: 'sfd-gc-sub' }, [
                h('span', { class: 'sfd-gc-hl', text: `史低 -${low.level}%`}),
                h('span', { text: ` · ${low.dateStr}` + (lowDays != null ? (`（上市后第${lowDays}天）`) : '') })
            ]));
        }

        const chips = h('div', { class: 'sfd-gc-chips' });
        if (events.length) {
            [...events].sort((a, b) => a.level - b.level).forEach(e => {
                const days = (pd && pd.full) ? seriesDaysBetween(pd.date, e.date) : null;
                const tip = days != null ? seriesDiscTip(days, e.dateStr, e.key) : (`${e.dateStr} 出现${e.key} off`);
                chips.appendChild(h('span', { class: 'sfd-gc-chip', title: tip }, [
                    h('i', { style: { background: seriesTickColor(e.level) } }),
                    h('span', { text: `${e.key} · ${e.dateStr}` })
                ]));
            });
        } else {
            chips.appendChild(h('span', { class: 'sfd-gc-empty-inline', text: '暂无折扣记录'}));
        }
        info.appendChild(chips);

        modal.body.appendChild(h('div', { class: 'sfd-gc-top' }, [poster, info]));
        modal.body.appendChild(buildGameDiscountCurve(events, pd));
        return modal;
    }

    // 游戏名右侧的入库标记：家庭入库/自己拥有 = 绿色底+描边标签，后接入库人头像；未入库 = 灰色标签
    function buildGameOwnBadge(appid) {
        const wrap = h('div', { class: 'sfd-gc-own' });
        const render = () => {
            wrap.innerHTML = '';
            const own = appid > 0 ? getStressOwnedInfo(appid) : { owned: false, owners: [], ownType: null };
            const owners = own.owners || [];
            if (own.owned) {
                const label = own.ownType ? stressOwnedLabel(own.ownType, findGameDateByAppid(appid)) : ('已入库');
                wrap.appendChild(h('span', { class: `sfd-gc-own-tag ${own.ownType || 'family'}`, text: label }));
            } else {
                wrap.appendChild(h('span', { class: 'sfd-gc-own-tag none', text: '未入库'}));
            }
            if (owners.length) {
                const avatarMap = buildAvatarMap();
                const fi = state.family.info;
                const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
                const names = owners.map(sid => idMap[String(sid)] || idMap[sid] || ('ID:' + String(sid).slice(-4)));
                const av = buildOwnerAvatars(owners, 10, avatarMap, idMap);
                av.title = ('家庭组入库：') + names.join('、');
                wrap.appendChild(av);
            }
            return own;
        };

        const own = render();
        // 未发售游戏的入库检测为异步网页请求：完成后自动刷新（窗口关闭则停止轮询）
        if (appid > 0 && !own.owned && _stressStorePending.has(appid)) {
            let tries = 0;
            const iv = setInterval(() => {
                tries++;
                if (!document.body.contains(wrap) || tries > 40) { clearInterval(iv); return; }
                if (!_stressStorePending.has(appid)) { clearInterval(iv); render(); }
            }, 500);
        }
        return wrap;
    }

    // ==================== 系列游戏折扣分析视图（自 renderFamilySeriesTab 拆出） ====================
    // 海报悬停预览 / 系列卡片 / 折扣表格 / 折扣时间 / 柱状图 / 预测打折 / 详情弹窗；头像映射经参数传入

    // 系列海报悬停大图预览（跟随光标，独立于通用 tooltip，尺寸更大）
    let seriesPosterPrevEl = null;
    function seriesPosterPreviewShow(appid, x, y) {
        if (!seriesPosterPrevEl) {
            seriesPosterPrevEl = h('div', { class: 'sfd-poster-prev' });
            document.body.appendChild(seriesPosterPrevEl);
        }
        if (seriesPosterPrevEl.dataset.appid !== String(appid)) {
            seriesPosterPrevEl.dataset.appid = String(appid);
            seriesPosterPrevEl.innerHTML = '';
            // 高清优先：library_hero → CDN header → 已缓存真实链接 → capsule → Store API(header) 兜底
            const img = h('img', { alt: '', loading: 'lazy' });
            dashLoadPosterImg(img, appid, () => { seriesPosterPrevEl.style.display = 'none'; }, true);
            seriesPosterPrevEl.appendChild(img);
        }
        seriesPosterPrevEl.style.display = 'block';
        positionFloatingEl(seriesPosterPrevEl, x, y, 16);
    }
    function seriesPosterPreviewHide() { if (seriesPosterPrevEl) seriesPosterPrevEl.style.display = 'none'; }
    function bindSeriesPosterPreview(el, appid) {
        el.addEventListener('mouseenter', e => seriesPosterPreviewShow(appid, e.clientX, e.clientY));
        el.addEventListener('mousemove', e => seriesPosterPreviewShow(appid, e.clientX, e.clientY));
        el.addEventListener('mouseleave', seriesPosterPreviewHide);
    }

    // 系列卡片：头部（系列名 + 细分段进度条 + 拥有数）+ 海报网格（仅海报，悬停显示详情）
    function buildSeriesCard(seriesName, games, idMap, avatarMap, members) {
        const ownedCount = games.filter(g => {
            const appid = Number(g.appid) || 0;
            return appid > 0 && getStressOwnedInfo(appid).owned;
        }).length;

        // 海报列数随系列游戏数量递增：≤4 款每行2个，5-9 款每行3个，10-16 款每行4个，更多每行5个
        const cols = games.length <= 4 ? 2 : games.length <= 9 ? 3 : games.length <= 16 ? 4 : 5;
        const grid = h('div', { class: 'sfd-series-card-grid', style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } });
        games.forEach(game => grid.appendChild(buildSeriesPoster(game, idMap, avatarMap)));

        return h('div', { class: 'sfd-series-card' }, [
            h('div', { class: 'sfd-series-card-head' }, [
                h('span', { class: 'sfd-series-card-name', text: seriesName, title: seriesName }),
                h('div', { class: 'sfd-series-card-bar' }, [buildSegmentedGroupBar(games, members)]),
                h('span', { class: 'sfd-series-card-count', text: `${ownedCount}/${games.length}` })
            ]),
            grid
        ]);
    }

    // ===== 英雄传说（欧美版/云豹）合并卡片：单独处理，上行欧美版、下行云豹，同一游戏上下一一对应 =====
    const HERO_SERIES_TOP = '英雄传说（欧美版）';
    const HERO_SERIES_BOTTOM = '英雄传说（云豹）';
    // 归一化游戏名用于跨版本配对：去掉地区后缀与“：改”、忽略空格（“闪之轨迹”↔“闪之轨迹I：改”的差异由配对时的 +I 回退处理）
    function heroPairKey(name) {
        return String(name || '')
            .replace(/\s*[（(]\s*(欧美版|云豹)\s*[)）]/g, '')
            .replace(/\s*[:：]改$/, '')
            .replace(/\s+/g, '');
    }
    // 配对列：列序取欧美版序号顺序；云豹按归一化名对齐到同列，对不上的追加到末列
    // same=两版本为同一商品（appid 相同，如「空之轨迹 the 2nd」），渲染时合并为一张跨两行的居中海报
    function buildHeroColumns(topGames, bottomGames) {
        const bottomByKey = new Map();
        bottomGames.forEach(g => {
            const k = heroPairKey(g.name);
            if (!bottomByKey.has(k)) bottomByKey.set(k, g);
        });
        const used = new Set();
        const columns = topGames.map(top => {
            const k = heroPairKey(top.name);
            const match = bottomByKey.get(k) || bottomByKey.get(k + 'I');
            if (match && !used.has(match)) {
                used.add(match);
                const topId = Number(top.appid) || 0;
                return { top, bottom: match, same: topId > 0 && topId === (Number(match.appid) || 0) };
            }
            return { top, bottom: null };
        });
        bottomGames.forEach(g => { if (!used.has(g)) columns.push({ top: null, bottom: g }); });
        return columns;
    }
    // 两行网格内容：上行欧美版、下行云豹，显式指定列行保证上下对齐
    // same 列（两版本同 appid）合并为一张竖版海报（library_600x900），填满上下空间不留空
    // colOffset 为海报区起始列（卡片网格=1，弹窗网格含行标签列=2）
    // rowOffset：0=卡片网格（上下两行相邻，row1/2）；1=弹窗（5 行结构：row1/5 头像行、row2/4 海报行、row3 色块分隔行，竖版跨 2/5 穿过色块行）
    function appendHeroGridCells(grid, columns, colOffset, mkTop, mkBottom, mkEmpty, mkVertical, rowOffset) {
        const ro = rowOffset || 0;
        const topRow = ro ? 2 : 1;
        const botRow = ro ? 4 : 2;
        const spanText = ro ? '2 / 5' : '1 / 3';
        const place = (el, col, row, span2) => {
            el.style.gridColumn = String(col);
            el.style.gridRow = span2 ? spanText : String(row === 2 ? botRow : topRow);
            grid.appendChild(el);
        };
        columns.forEach((c, i) => {
            const col = colOffset + i;
            if (c.same) {
                const p = mkVertical(c.top);
                p.classList.add('sfd-hero-vertical');
                place(p, col, 1, true);
                p.style.alignSelf = 'stretch';
                p.style.justifySelf = 'center';
                return;
            }
            place(c.top ? mkTop(c.top) : mkEmpty(), col, 1, false);
        });
        columns.forEach((c, i) => {
            if (c.same) return;
            place(c.bottom ? mkBottom(c.bottom) : mkEmpty(), colOffset + i, 2, false);
        });
    }
    function buildHeroPairCard(topGames, bottomGames, idMap, avatarMap, members, opt) {
        opt = opt || {};
        // 固定标签模式（伊苏）：列严格按标签表顺序；否则按归一化名配对
        const columns = (opt.popup && opt.popup.tags)
            ? buildTagPairColumns(topGames, bottomGames, opt.popup.tags)
            : buildHeroColumns(topGames, bottomGames);
        const all = [...topGames, ...bottomGames];
        const ownedCount = all.filter(g => {
            const appid = Number(g.appid) || 0;
            return appid > 0 && getStressOwnedInfo(appid).owned;
        }).length;
        const emptyCell = () => h('div', { class: 'sfd-series-hero-empty' });
        // 固定列数为配对列数，显式列行放置保证上下对齐；同 appid 的列合并为一张居中海报
        const grid = h('div', { class: 'sfd-series-card-grid', style: { gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` } });
        appendHeroGridCells(grid, columns, 1,
            g => buildSeriesPoster(g, idMap, avatarMap),
            g => buildSeriesPoster(g, idMap, avatarMap),
            emptyCell,
            g => buildSeriesPoster(g, idMap, avatarMap, 'vertical'));

        const expandBtn = h('button', {
            class: 'sfd-series-detail-btn', html: ICONS.expand,
            title: '查看两版本完整对应',
            onClick: (e) => { e.stopPropagation(); openHeroPairPopup(topGames, bottomGames, idMap, avatarMap, opt.popup); }
        });
        return h('div', { class: 'sfd-series-card', style: { gridColumn: '1 / -1' } }, [
            h('div', { class: 'sfd-series-card-head' }, [
                h('span', { class: 'sfd-series-card-name', text: opt.title || '英雄传说', title: opt.title || '英雄传说' }),
                h('div', { class: 'sfd-series-card-bar' }, [buildSegmentedGroupBar(all, members)]),
                expandBtn,
                h('span', { class: 'sfd-series-card-count', text: `${ownedCount}/${all.length}` })
            ]),
            grid
        ]);
    }

    // 英雄传说弹窗列头标签（从左到右固定顺序）；c 为色块 class（同子系列同色），m 为列内游戏名匹配
    const HERO_PAIR_TAGS = [
        { t: '空FC', c: 'sfd-hero-tag-kara', m: /空之轨迹\s*FC/i },
        { t: '空SC', c: 'sfd-hero-tag-kara', m: /空之轨迹\s*SC/i },
        { t: '空RD', c: 'sfd-hero-tag-kara', m: /空之轨迹\s*(the\s*)?3rd/i },
        { t: '空1st', c: 'sfd-hero-tag-kara', m: /空之轨迹\s*(the\s*)?1st/i },
        { t: '空2nd', c: 'sfd-hero-tag-kara', m: /空之轨迹\s*(the\s*)?2nd/i },
        { t: '零', c: 'sfd-hero-tag-zero', m: /零之轨迹/ },
        { t: '碧', c: 'sfd-hero-tag-zero', m: /碧之轨迹/ },
        { t: '闪', c: 'sfd-hero-tag-haji', m: /闪之轨迹(?!\s*(?:II|III|IV|[234])\b)/i },
        { t: '闪2', c: 'sfd-hero-tag-haji', m: /闪之轨迹\s*(II\b|2)/i },
        { t: '闪3', c: 'sfd-hero-tag-haji', m: /闪之轨迹\s*(III\b|3)/i },
        { t: '闪4', c: 'sfd-hero-tag-haji', m: /闪之轨迹\s*(IV\b|4)/i },
        { t: '创', c: 'sfd-hero-tag-kai', m: /创之轨迹/ },
        { t: '黎', c: 'sfd-hero-tag-rei', m: /黎之轨迹(?!\s*(II|2))/i },
        { t: '黎2', c: 'sfd-hero-tag-rei', m: /黎之轨迹\s*(II\b|2)/i },
        { t: '界', c: 'sfd-hero-tag-sky', m: /界之轨迹/ }
    ];
    // 列名 → 标签数组索引（匹配不到返回 -1，排最后保持原顺序）
    function heroTagIndexOf(name) {
        const s = String(name || '');
        for (let i = 0; i < HERO_PAIR_TAGS.length; i++) if (HERO_PAIR_TAGS[i].m.test(s)) return i;
        return -1;
    }

    // 伊苏弹窗列头标签（从左到右固定顺序，含 IX）；「V」Steam 无本篇作品，保留空列上下占位（无 m 匹配器）；「IV」列下方为云豹版《树海：改》
    const YS_PAIR_TAGS = [
        { t: '起源', c: 'sfd-hero-tag-ys', m: /伊苏：起源/ },
        { t: 'I&II', c: 'sfd-hero-tag-ys', m: /I&II/ },
        { t: 'III', c: 'sfd-hero-tag-ys', m: /伊苏III/ },
        { t: 'IV', c: 'sfd-hero-tag-ys', m: /伊苏IV/ },
        { t: 'V', c: 'sfd-hero-tag-ys' },
        { t: 'VI', c: 'sfd-hero-tag-ys', m: /伊苏VI(?!I)/ },
        { t: 'VII', c: 'sfd-hero-tag-ys', m: /伊苏VII(?!I)/ },
        { t: 'VIII', c: 'sfd-hero-tag-ys', m: /伊苏VIII/ },
        { t: 'IX', c: 'sfd-hero-tag-ys', m: /伊苏IX/ },
        { t: 'X -北境历险', c: 'sfd-hero-tag-ys', m: /北境历险/ },
        { t: 'X -诺曼荣光', c: 'sfd-hero-tag-ys', m: /诺曼荣光/ },
        { t: '空之轨迹', c: 'sfd-hero-tag-ys', m: /伊苏\s*vs/i }
    ];
    // 固定标签列构建（伊苏）：列严格按标签表顺序，无对应游戏的列（如 V）上下留空占位，未匹配游戏追加末尾
    function buildTagPairColumns(topGames, bottomGames, tags) {
        const usedTop = new Set(), usedBot = new Set();
        const pick = (arr, used, tag) => {
            const g = tag.m ? arr.find(g => !used.has(g) && tag.m.test(String(g.name || ''))) : null;
            if (g) used.add(g);
            return g || null;
        };
        const columns = tags.map(tag => {
            const c = { top: pick(topGames, usedTop, tag), bottom: pick(bottomGames, usedBot, tag) };
            c._tag = tag;
            return c;
        });
        topGames.forEach(g => { if (!usedTop.has(g)) columns.push({ top: g, bottom: null }); });
        bottomGames.forEach(g => { if (!usedBot.has(g)) columns.push({ top: null, bottom: g }); });
        return columns;
    }

    // 全部对应弹窗（参考消费历史“显示全部”的处理）：全屏遮罩 + 居中卡片，× / 点击遮罩关闭，淡入动画
    function openHeroPairPopup(topGames, bottomGames, idMap, avatarMap, opt) {
        opt = opt || {};
        const TAGS = opt.tags || HERO_PAIR_TAGS;
        document.getElementById('sfd-hero-all-popup')?.remove();
        let columns;
        if (opt.tags) {
            // 固定标签模式（伊苏）：列=标签表顺序，V 等无对应作品的列上下留空占位；未匹配游戏追加末尾
            columns = buildTagPairColumns(topGames, bottomGames, TAGS);
        } else {
            columns = buildHeroColumns(topGames, bottomGames);
            // 列按 HERO_PAIR_TAGS 顺序重排（空FC→…→界）；匹配不到标签的列排在末尾（稳定排序保持原相对顺序）
            const tagIdx = c => heroTagIndexOf((c.top || c.bottom).name);
            columns.sort((a, b) => {
                const ia = tagIdx(a), ib = tagIdx(b);
                return (ia < 0 ? HERO_PAIR_TAGS.length : ia) - (ib < 0 ? HERO_PAIR_TAGS.length : ib);
            });
        }
        const emptyCell = () => h('div', { class: 'sfd-series-hero-empty' });
        const cell = g => (g ? buildSeriesPoster(g, idMap, avatarMap) : emptyCell());
        const rowLabel = (text, row) => {
            const el = h('div', { class: 'sfd-hero-rowlabel', text });
            el.style.gridColumn = '1';
            el.style.gridRow = String(row);
            return el;
        };
        // 列头色块标签行：夹在上下两行海报中间作分隔；same 列合并为竖版海报不显示色块（短名保留在 HERO_PAIR_TAGS 数组中）
        const colTag = (c, i) => {
            if (c.same) return null;
            const tag = c._tag || TAGS.find(t => t.m && t.m.test(String((c.top || c.bottom)?.name || ''))) || null;
            const el = h('div', { class: 'sfd-hero-coltag ' + (tag ? tag.c : 'sfd-hero-tag-none'), text: tag ? tag.t : '?' });
            el.style.gridColumn = String(2 + i);
            el.style.gridRow = '3';
            return el;
        };
        // 拥有者头像行：欧美版海报上方（row1）/ 云豹版海报下方（row5），居中；无拥有者时空 cell 经 CSS 隐藏（行高自动塌缩）
        const avatarCell = (g, row, i) => {
            const el = h('div', { class: 'sfd-hero-avatars' });
            const appid = Number(g && g.appid) || 0;
            const owned = appid > 0 ? getStressOwnedInfo(appid) : null;
            ((owned && owned.owners) || []).forEach(sid => {
                const s = String(sid);
                el.appendChild(h('img', { src: avatarMap[s] || DEFAULT_AVATAR, title: esc(idMap[s] || 'ID:' + s.slice(-4)) }));
            });
            el.style.gridColumn = String(2 + i);
            el.style.gridRow = String(row);
            return el;
        };
        // 头像显隐开关（默认关闭）：置于最左列「欧美版/云豹」标签之间（row3），点击切换 1/5 行头像
        const avToggle = h('div', {
            class: 'sfd-hero-av-toggle',
            title: '显示拥有者头像',
            onClick: () => {
                const on = !grid.classList.toggle('sfd-hero-avatars-off');
                avToggle.classList.toggle('on', on);
                avToggle.title = on ? ('隐藏拥有者头像') : ('显示拥有者头像');
            }
        }, [
            h('span', { html: ICONS.userPlaceholder, style: { display: 'flex' } }),
            h('div', { class: 'sfd-hero-av-track' })
        ]);
        avToggle.style.gridColumn = '1';
        avToggle.style.gridRow = '3';
        // 弹窗 5 行结构：1 欧美版头像 / 2 欧美版海报 / 3 色块分隔 / 4 云豹海报 / 5 云豹头像；默认隐藏头像行
        const grid = h('div', { class: 'sfd-hero-grid sfd-hero-avatars-off', style: { gridTemplateColumns: `56px repeat(${columns.length}, minmax(120px, 1fr))` } }, [
            ...columns.map((c, i) => avatarCell(c.top, 1, i)),
            rowLabel('欧美版', 2),
            avToggle,
            ...columns.map(colTag).filter(Boolean),
            rowLabel('云豹', 4),
            ...columns.map((c, i) => avatarCell(c.bottom, 5, i))
        ]);
        appendHeroGridCells(grid, columns, 2, cell, cell, emptyCell,
            g => buildSeriesPoster(g, idMap, avatarMap, 'vertical'), 1);
        const popup = h('div', { id: 'sfd-hero-all-popup', class: 'sfd-hero-all-overlay' }, [
            h('div', { class: 'sfd-hero-all-content' }, [
                h('button', { class: 'sfd-hero-all-close', html: '&times;', title: '关闭'}),
                h('div', { class: 'sfd-hero-all-header' }, [h('span', { text: opt.title || '英雄传说' })]),
                h('div', { class: 'sfd-hero-all-body' }, [grid]),
                h('div', { class: 'sfd-hero-all-footer', text: '上行=欧美版 · 下行=云豹 · 同一列为同一游戏 · 虚线格=无对应 · 点击海报打开商店页'})
            ])
        ]);
        document.body.appendChild(popup);
        const close = () => popup.remove();
        popup.querySelector('.sfd-hero-all-close').addEventListener('click', close);
        popup.addEventListener('click', e => { if (e.target === popup) close(); });
        popup.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
        requestAnimationFrame(() => popup.classList.add('visible'));
    }

    // 海报格子：仅显示海报；悬停浮层显示名字、日期、拥有者头像
    function buildSeriesPoster(game, idMap, avatarMap, variant) {
        const appid = Number(game.appid) || 0;
        const ownedInfo = appid > 0 ? getStressOwnedInfo(appid) : { owned: false, owners: [], ownType: null };
        const cell = h('div', { class: `sfd-series-poster${ownedInfo.owned ? '' : ' not-owned'}` });
        const img = h('img', { alt: '', loading: 'lazy' });
        cell.appendChild(appid > 0 ? (variant === 'vertical' ? dashLoadVerticalPosterImg(img, appid) : dashLoadWidePosterImg(img, appid)) : img);
        if (appid <= 0) return cell;
        cell.addEventListener('click', () => openStoreApp(appid));
        const owners = ownedInfo.owners || [];
        let ownersHtml;
        if (owners.length) {
            const av = owners.map(sid => {
                const s = String(sid);
                const nm = esc(idMap[s] || idMap[String(sid)] || 'ID:' + s.slice(-4));
                return `<img src="${avatarMap[s] || DEFAULT_AVATAR}" title="${nm}" style="width:22px;height:22px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(102,192,244,0.55);vertical-align:middle">`;
            }).join('');
            ownersHtml = `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin-top:4px">${av}</div>`;
        } else {
            ownersHtml = `<span style="color:#94a3b8">${'家庭未拥有'}</span>`;
        }
        const tip = `<img data-appid="${appid}" alt="">`
            + `<b>${esc(game.name || `App ${appid}`)}</b><br>`
            + `${game.date ? esc(game.date) + '<br>' : ''}`
            + `${ownersHtml}`;
        // 新游戏 CDN 常缺 capsule 图：tooltip 内的海报改走 dashLoadPosterImg 多级回退（header → 缓存真实链接 → Store API），
        // img 不带 src 交给加载器驱动；只在 mouseenter 加载一次（dashTip 按 __lastHtml 缓存，mousemove 不会重建元素）
        bindPosterHoverTip(cell, tip, appid);
        return cell;
    }

    // 系列表格 / 时间轴行内的小封面图标（复用封面加载器，无重复逻辑）
    function seriesRowIcon(appid, cls) {
        const img = h('img', { alt: '', loading: 'lazy' });
        const wrap = dashLoadCapsule(img, appid);
        wrap.classList.add('sfd-series-ico', cls);
        wrap.setAttribute('title', ''); // 抑制祖先的文本 tooltip，避免与大图预览叠加
        bindSeriesPosterPreview(wrap, appid);
        return wrap;
    }

    // 构建系列内表格：游戏名 / 上市日期 / 上市天数 / 史低天数 / 各折扣级别（首次达到距上市天数，无则 -）
    function buildSeriesTable(games) {
        // 表格按发行日期升序（副本排序，不影响海报网格的序号顺序）；解析失败的排最后
        const sorted = [...games];
        sorted.forEach(g => { if (!g._sfdDate) g._sfdDate = parseSeriesDate(g.date); });
        sorted.sort((a, b) => {
            const ka = a._sfdDate ? a._sfdDate.sortKey : Infinity;
            const kb = b._sfdDate ? b._sfdDate.sortKey : Infinity;
            return ka - kb || (a['序号'] || 0) - (b['序号'] || 0);
        });
        // 折扣列 = 该系列出现过的折扣级别并集，按折扣从小到大
        const levelSet = new Set();
        sorted.forEach(g => getSeriesDiscounts(g).forEach(d => levelSet.add(d.level)));
        const levels = [...levelSet].sort((a, b) => a - b);

        const thead = h('thead', {}, [h('tr', {}, [
            h('th', { class: 'sfd-st-name', text: '游戏名字'}),
            h('th', { text: '上市天数', title: '悬停查看上市日期'}),
            h('th', { text: '史低天数', title: '历史最低折扣距今的天数'}),
            ...levels.map(lv => h('th', { class: 'sfd-st-disc', text: `-${lv}%`, title: `首次达到 -${lv}% 距上市的天数`}))
        ])]);

        const tbody = h('tbody');
        sorted.forEach(game => {
            const appid = Number(game.appid) || 0;
            const isOwned = appid > 0 && getStressOwnedInfo(appid).owned;
            const pd = game._sfdDate;
            const discounts = getSeriesDiscounts(game);
            const histLow = discounts.length ? discounts.reduce((a, b) => (b.level > a.level ? b : a)) : null;

            // 上市天数：完整日期才可算；未来日期 → 未发售；不完整/无日期 → -
            let releaseDays = '-';
            let neg = false;
            if (pd && pd.full) {
                const d = seriesDaysSince(pd.date);
                if (d < 0) { releaseDays = '未发售'; neg = true; }
                else releaseDays = String(d);
            }

            // 史低天数：最低折扣日期距今；悬停提示距新史低的天数
            let lowDays = '-';
            let lowTitle = '从未打折';
            if (histLow) {
                const ld = parseSeriesDate(histLow.dateStr);
                if (ld && ld.full) {
                    lowDays = String(seriesDaysSince(ld.date));
                    lowTitle = `已经【${lowDays}天】没有出现新史低`;
                }
            }

            const nameKids = [];
            if (appid > 0) nameKids.push(seriesRowIcon(appid, 'sfd-st-ico'));
            nameKids.push(h('span', { class: 'sfd-st-nametext', text: game.name || '' }));
            const tr = h('tr', { title: '点击查看该游戏的打折曲线', onClick: () => openGameDiscountCurve(game) }, [
                h('td', { class: `sfd-st-name${isOwned ? ' sfd-st-hl' : ''}`, title: game.name || '' }, [h('div', { class: 'sfd-st-name-inner' }, nameKids)]),
                h('td', { text: releaseDays, title: game.date ? (neg ? (`将于${game.date}发售`) : (`于${game.date}上市`)) : '', class: releaseDays === '-' ? 'sfd-st-neg' : (neg ? 'sfd-st-dim' : '') }),
                h('td', { text: lowDays, title: lowTitle, class: lowDays === '-' ? 'sfd-st-neg' : '' }),
                ...levels.map(lv => {
                    const key = `-${lv}%`;
                    const disc = discounts.find(d => d.level === lv);
                    // 无该折扣 → 尚未出现；有折扣但上市日期不完整（无法算天数）→ 只显示折扣日期
                    let dashTitle = `尚未出现${key} off`;
                    if (disc && (!pd || !pd.full)) dashTitle = disc.dateStr;
                    if (!disc || !pd || !pd.full) return h('td', { text: '-', title: dashTitle, class: 'sfd-st-neg' });
                    const dd = parseSeriesDate(disc.dateStr);
                    if (!dd || !dd.full) return h('td', { text: '-', title: dashTitle, class: 'sfd-st-neg' });
                    const isLow = histLow && disc.level === histLow.level;
                    const days = seriesDaysBetween(pd.date, dd.date);
                    return h('td', { text: String(days), class: isLow ? 'sfd-st-hl' : '', title: seriesDiscTip(days, disc.dateStr, key) });
                })
            ]);
            tbody.appendChild(tr);
        });

        return h('div', { class: 'sfd-series-twrap' }, [h('table', { class: 'sfd-series-table' }, [thead, tbody])]);
    }

    // 计算系列内各游戏的上市/折扣行数据（时间轴与柱状图共用同一口径）
    function computeSeriesRows(games) {
        const relRows = [], dimRows = [];
        games.forEach(g => {
            if (!g._sfdDate) g._sfdDate = parseSeriesDate(g.date);
            const pd = g._sfdDate;
            const rank = g['序号'] || 0;
            if (!pd || !pd.full) { dimRows.push({ type: 'nodate', game: g, sortKey: pd ? pd.sortKey : Infinity, rank }); return; }
            const life = seriesDaysSince(pd.date);
            if (life < 0) { dimRows.push({ type: 'unrel', game: g, sortKey: pd.sortKey, rank }); return; }
            const ticks = getSeriesDiscounts(g).map(d => {
                const dd = parseSeriesDate(d.dateStr);
                if (!dd || !dd.full) return null;
                const day = seriesDaysBetween(pd.date, dd.date);
                if (day < 0 || day > life) return null;
                return { level: d.level, key: d.key, dateStr: d.dateStr, day };
            }).filter(Boolean);
            relRows.push({ type: 'rel', game: g, life, ticks, low: ticks.length ? ticks.reduce((a, b) => (b.level > a.level ? b : a)) : null, sortKey: pd.sortKey, rank });
        });
        if (!relRows.length) return null;
        const maxX = Math.max(...relRows.map(r => r.life), 1);
        const rows = [...relRows, ...dimRows].sort((a, b) => (a.sortKey - b.sortKey) || (a.rank - b.rank));

        const lows = relRows.filter(r => r.low);
        const stats = lows.length ? (() => {
            const avgLow = Math.round(lows.reduce((s, r) => s + r.low.level, 0) / lows.length);
            const avgFirst = Math.round(lows.reduce((s, r) => s + r.ticks.reduce((a, b) => (b.day < a.day ? b : a)).day, 0) / lows.length);
            return `平均史低 -${avgLow}% · 平均首次折扣 第${avgFirst}天`;
        })() : null;

        return { relRows, dimRows, rows, maxX, stats };
    }

    // 构建系列内折扣时间轴图：每款游戏一行，横轴为上市后天数，每档折扣为刻度线；未发售/日期不完整的游戏绘制为灰行
    function buildSeriesChart(games) {
        const data = computeSeriesRows(games);
        if (!data) return null;
        const { dimRows, rows, maxX, stats } = data;

        let hint = `右端=今天，向左回溯上市后天数 · 生命线为上市至今 · 悬停刻度查看详情`;
        if (dimRows.length) hint += ' · 灰色行未发售/日期不详';

        const rowsEl = h('div', { class: 'sfd-sc-tl' }, rows.map(r => {
            const name = r.game.name || '';
            const appid = Number(r.game.appid) || 0;
            const isOwned = appid > 0 && getStressOwnedInfo(appid).owned;
            const nameCls = `sfd-sc-name${isOwned ? ' sfd-sc-owned' : ''}`;
            const nameKids = [];
            if (appid > 0) nameKids.push(seriesRowIcon(appid, 'sfd-sc-ico'));
            nameKids.push(h('span', { class: 'sfd-sc-nametext', text: name }));
            if (r.type !== 'rel') {
                const unrel = r.type === 'unrel';
                return h('div', { class: 'sfd-sc-row sfd-sc-dimrow' }, [
                    h('span', { class: nameCls, title: `${name}\n${unrel ? (`将于${r.game.date}发售`) : (r.game.date || ('日期不详'))}` }, nameKids),
                    h('div', { class: 'sfd-sc-track sfd-sc-dimtrack' }),
                    h('span', { class: 'sfd-sc-lowv', text: unrel ? '未发售' : '日期不详'})
                ]);
            }
            return h('div', { class: 'sfd-sc-row' }, [
                h('span', { class: nameCls, title: `${name}\n${r.game.date || ''}` }, nameKids),
                h('div', { class: 'sfd-sc-track' }, [
                    h('span', { class: 'sfd-sc-life', style: { width: `${(r.life / maxX) * 100}%` } }),
                    ...r.ticks.map(t => {
                        const isLow = r.low && t.level === r.low.level;
                        const pct = ((maxX - r.life + t.day) / maxX) * 100;
                        return h('span', {
                            class: `sfd-sc-tick${isLow ? ' sfd-sc-lowtick' : ''}`,
                            style: { left: `${pct}%`, background: seriesTickColor(t.level), opacity: isLow ? '1' : '0.7' },
                            title: seriesDiscTip(t.day, t.dateStr, t.key)
                        });
                    })
                ]),
                h('span', { class: `sfd-sc-lowv${r.low ? ' sfd-sc-has' : ''}`, text: r.low ? `-${r.low.level}%` : '-' })
            ]);
        }));

        return h('div', { class: 'sfd-series-chart' }, [
            h('div', { class: 'sfd-sc-head' }, [
                h('div', { class: 'sfd-sc-head-l' }, [
                    h('span', { class: 'sfd-sc-title', text: '折扣时间'}),
                    h('span', { class: 'sfd-sc-hint', text: `右端=今天`, title: hint }),
                    ...(stats ? [h('span', { class: 'sfd-sc-stats', text: stats })] : [])
                ]),
                h('div', { class: 'sfd-sc-legend' }, [
                    ...SC_TICK_TIERS.map(t => h('span', { class: 'sfd-sc-lg', title: `${t.label} 折扣深度`}, [
                        h('i', { class: 'sfd-sc-lgdot', style: { background: t.color } }),
                        t.label
                    ])),
                    h('span', { class: 'sfd-sc-lg', title: '历史最低折扣（加宽发光刻度）'}, [
                        h('i', { class: 'sfd-sc-lgdot sfd-sc-lglow' }),
                        '史低'])
                ])
            ]),
            rowsEl
        ]);
    }

    // 构建“柱状图”标签内容：按折扣档位汇总该系列游戏从上市到达到该折扣的平均天数
    function buildSeriesBars(games) {
        const data = computeSeriesRows(games);
        if (!data) return null;
        const levelDays = new Map();
        data.relRows.forEach(r => r.ticks.forEach(t => {
            if (!levelDays.has(t.level)) levelDays.set(t.level, []);
            levelDays.get(t.level).push(t.day);
        }));
        const levelAvg = [...levelDays.entries()]
            .map(([level, arr]) => ({ level, avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length), n: arr.length }))
            .sort((a, b) => a.level - b.level);
        if (!levelAvg.length) return null;
        const maxAvg = Math.max(...levelAvg.map(l => l.avg), 1);

        return h('div', { class: 'sfd-series-bars' }, [
            h('div', { class: 'sfd-sb-head' }, [
                h('span', { class: 'sfd-sb-title', text: '折扣平均天数'}),
                h('span', { class: 'sfd-sb-sub', text: `各折扣档位：该系列游戏从上市到达到该折扣的平均天数（${data.relRows.length} 款可统计）`})
            ]),
            ...levelAvg.map(l => h('div', { class: 'sfd-sb-row', title: `平均第${l.avg}天达到 -${l.level}%（基于 ${l.n} 款游戏）`}, [
                h('span', { class: 'sfd-sb-label', text: `-${l.level}%` }),
                h('div', { class: 'sfd-sb-track' }, [
                    h('span', { class: 'sfd-sb-fill', style: { width: `${(l.avg / maxAvg) * 100}%`, background: seriesTickColor(l.level) } })
                ]),
                h('span', { class: 'sfd-sb-val', text: `${l.avg}天`})
            ]))
        ]);
    }

    // 构建“预测打折”标签内容：按每款游戏历史新史低出现的间隔，推算下次新史低时间
    function buildSeriesPredict(games) {
        const now = Date.now();
        const median = arr => {
            if (!arr.length) return null;
            const s = [...arr].sort((a, b) => a - b);
            const m = s.length >> 1;
            return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
        };
        const fmtDate = d => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
        // 把折扣分档色（rgba/hex）转成指定透明度的 rgba，用于史低徽章的底色/描边/光晕
        const pdTint = (c, a) => {
            const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(c);
            if (m) return `rgba(${m[1]},${m[2]},${m[3]},${a})`;
            const hm = /^#([0-9a-fA-F]{6})$/.exec(c);
            if (hm) { const n = parseInt(hm[1], 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
            return c;
        };

        // 逐款游戏提取“新史低序列”（按时间排序后，仅保留使折扣逐次加深的节点）
        const items = [];
        games.forEach(g => {
            if (!g._sfdDate) g._sfdDate = parseSeriesDate(g.date);
            const pd = g._sfdDate;
            const rank = g['序号'] || 0;
            const appid = Number(g.appid) || 0;
            const owned = appid > 0 && getStressOwnedInfo(appid).owned;
            const base = { game: g, pd, rank, appid, owned };
            if (!pd || !pd.full) { items.push({ ...base, status: 'nodate' }); return; }
            const life = seriesDaysSince(pd.date);
            if (life < 0) { items.push({ ...base, status: 'unrel' }); return; }
            const lows = [];
            let run = 0;
            getSeriesDiscounts(g)
                .map(d => {
                    const dd = parseSeriesDate(d.dateStr);
                    return dd && dd.full ? { level: d.level, key: d.key, dateStr: d.dateStr, date: dd.date } : null;
                })
                .filter(Boolean)
                .sort((a, b) => a.date - b.date || a.level - b.level)
                .forEach(e => { if (e.level > run) { run = e.level; lows.push(e); } });
            items.push({ ...base, life, lows, status: lows.length ? 'ok' : 'nodisc' });
        });

        // 系列级节奏兜底：全部游戏相邻新史低间隔的中位数（样本不足的游戏借它估算）
        const allGaps = [];
        items.forEach(it => {
            if (it.status !== 'ok') return;
            for (let i = 1; i < it.lows.length; i++) allGaps.push(seriesDaysBetween(it.lows[i - 1].date, it.lows[i].date));
        });
        const seriesGap = median(allGaps);

        const okItems = items.filter(it => it.status === 'ok');
        if (!okItems.length) return null;

        okItems.forEach(it => {
            const lows = it.lows;
            const last = lows[lows.length - 1];
            const gaps = [], steps = [];
            for (let i = 1; i < lows.length; i++) {
                gaps.push(seriesDaysBetween(lows[i - 1].date, lows[i].date));
                steps.push(lows[i].level - lows[i - 1].level);
            }
            let gap, conf;
            if (gaps.length >= 2) { gap = median(gaps); conf = gaps.length >= 3 ? 'high' : 'mid'; }
            else if (gaps.length === 1) { gap = seriesGap != null ? Math.round((gaps[0] + seriesGap) / 2) : gaps[0]; conf = 'mid'; }
            else { gap = seriesGap != null ? seriesGap : Math.max(1, seriesDaysBetween(it.pd.date, last.date)); conf = 'low'; }
            gap = Math.max(1, gap);
            const nextTs = last.date.getTime() + gap * SERIES_DAY_MS;
            const daysLeft = Math.ceil((nextTs - now) / SERIES_DAY_MS);
            const sinceLast = seriesDaysSince(last.date);
            // upcoming=预计窗口在未来 / due=已超期但不足一个周期（随时可能）/ stalled=超期≥一个周期（节奏停滞，或已达折扣底线）
            const state = daysLeft >= 0 ? 'upcoming' : ((sinceLast / gap) < 2 ? 'due' : 'stalled');
            const step = median(steps) || 10;
            const nextLevel = Math.min(95, Math.max(last.level + 5, Math.round((last.level + step) / 5) * 5));
            it.pred = { gap, nextTs, daysLeft, sinceLast, state, conf, last, nextLevel, n: lows.length };
        });

        // 排序：可预测的按 即将出现 → 已超期 → 节奏停滞 排前，其余按发行日期排后
        const stateOrder = { upcoming: 0, due: 1, stalled: 2 };
        const sorted = [...items].sort((a, b) => {
            const oa = a.status === 'ok' ? stateOrder[a.pred.state] : 3;
            const ob = b.status === 'ok' ? stateOrder[b.pred.state] : 3;
            if (oa !== ob) return oa - ob;
            if (a.status === 'ok' && b.status === 'ok') {
                if (a.pred.state === 'stalled') return a.pred.sinceLast - b.pred.sinceLast;
                return a.pred.nextTs - b.pred.nextTs;
            }
            return ((a.pd ? a.pd.sortKey : Infinity) - (b.pd ? b.pd.sortKey : Infinity)) || (a.rank - b.rank);
        });

        const confLabel = c => c === 'high' ? '可信度高' : c === 'mid' ? '可信度中' : '可信度低';
        const confCls = c => c === 'high' ? ' sfd-pd-own' : c === 'mid' ? ' sfd-pd-series' : '';

        // 行内海报：header 优先 → capsule → Store API 兜底；点击进入 Steam 商店页面
        function pdThumb(appid) {
            const thumb = h('div', { class: 'sfd-pd-thumb' });
            if (!(appid > 0)) return thumb;
            const img = h('img', { alt: '', loading: 'lazy' });
            dashLoadPosterImg(img, appid, () => { img.style.visibility = 'hidden'; });
            thumb.appendChild(img);
            thumb.title = '点击进入 Steam 商店页面';
            thumb.addEventListener('click', () => openStoreApp(appid));
            return thumb;
        }

        const rowsEl = h('div', { class: 'sfd-pd-list' }, sorted.map(it => {
            const name = it.game.name || '';
            const nameEl = h('div', { class: 'sfd-pd-name' + (it.owned ? ' sfd-pd-owned' : ''), text: name, title: name });
            let metaText, predKids = [], rowTitle, dim = false, lowBadge = null;

            if (it.status === 'ok') {
                const p = it.pred;
                const winDate = fmtDate(new Date(p.nextTs));
                // 当前史低：按折扣分档着色，做成行内最醒目的元素
                const lowColor = seriesTickColor(p.last.level);
                lowBadge = h('span', {
                    class: 'sfd-pd-low',
                    text: ('史低 ') + `-${p.last.level}%`,
                    title: `当前史低 -${p.last.level}%（${p.last.dateStr}）`,
                    style: {
                        color: lowColor,
                        background: pdTint(lowColor, 0.14),
                        borderColor: pdTint(lowColor, 0.5),
                        boxShadow: `0 0 10px ${pdTint(lowColor, 0.22)}`
                    }
                });
                const metaBase = `最近新史低 ${p.last.dateStr} · 历史平均间隔 ${p.gap} 天`;
                if (p.state === 'upcoming') {
                    metaText = metaBase + (` · 预计深度 ≤-${p.nextLevel}%`);
                    predKids = [
                        h('div', { class: 'sfd-pd-date', text: winDate }),
                        h('div', { class: 'sfd-pd-days', text: p.daysLeft <= 0 ? ('即将出现') : (`约 ${p.daysLeft} 天后`) }),
                        h('span', { class: 'sfd-pd-conf' + confCls(p.conf), text: confLabel(p.conf), title: `基于该游戏 ${p.n} 次新史低记录推算`})
                    ];
                    rowTitle = `${name}\n预计 ${winDate} 前后出现新史低（≤-${p.nextLevel}%）\n依据：历史新史低平均间隔 ${p.gap} 天`;
                } else if (p.state === 'due') {
                    metaText = metaBase + (` · 预计深度 ≤-${p.nextLevel}%`);
                    predKids = [
                        h('div', { class: 'sfd-pd-date sfd-pd-due', text: '随时可能'}),
                        h('div', { class: 'sfd-pd-days', text: `已超期 ${Math.max(0, -p.daysLeft)} 天`}),
                        h('span', { class: 'sfd-pd-conf' + confCls(p.conf), text: confLabel(p.conf), title: `基于该游戏 ${p.n} 次新史低记录推算`})
                    ];
                    rowTitle = `${name}\n已进入新史低预期窗口（预计窗口 ${winDate}，已超期 ${Math.max(0, -p.daysLeft)} 天）\n依据：历史新史低平均间隔 ${p.gap} 天`;
                } else {
                    dim = true;
                    metaText = metaBase + (' · 新史低概率低');
                    predKids = [
                        h('div', { class: 'sfd-pd-date', style: { color: '#94a3b8' }, text: '概率低'}),
                        h('div', { class: 'sfd-pd-days', text: `史低已维持 ${p.sinceLast} 天`}),
                        h('span', { class: 'sfd-pd-conf', text: '或已达底线'})
                    ];
                    rowTitle = `${name}\n史低 -${p.last.level}% 已维持 ${p.sinceLast} 天，远超历史平均间隔 ${p.gap} 天\n可能已达折扣底线，建议按当前史低入手`;
                }
            } else {
                dim = true;
                if (it.status === 'nodisc') metaText = '暂无折扣记录，无法预测';
                else if (it.status === 'nodate') metaText = '上市日期不详，无法预测';
                else metaText = `未发售（${it.game.date || '待定'}）`;
                predKids = [h('div', { class: 'sfd-pd-days', text: '—' })];
                rowTitle = `${name} · ${metaText}`;
            }

            return h('div', { class: 'sfd-pd-row' + (dim ? ' sfd-pd-dim' : ''), title: rowTitle }, [
                pdThumb(it.appid),
                h('div', { class: 'sfd-pd-main' }, [
                    h('div', { class: 'sfd-pd-name-row' }, lowBadge ? [nameEl, lowBadge] : [nameEl]),
                    h('div', { class: 'sfd-pd-meta', text: metaText, title: metaText })
                ]),
                h('div', { class: 'sfd-pd-pred' }, predKids)
            ]);
        }));

        const subText = `按每款游戏历史新史低出现的间隔推算下次新史低时间${seriesGap != null ? ` · 系列平均间隔 ${seriesGap} 天` : ''} · 间隔越规律可信度越高 · 超期不足一周期=随时可能，超期≥一周期=概率低`;

        return h('div', { class: 'sfd-series-predict' }, [
            h('div', { class: 'sfd-pd-head' }, [
                h('span', { class: 'sfd-pd-title', text: '下次新史低预测'}),
                h('span', { class: 'sfd-pd-sub', text: subText })
            ]),
            rowsEl
        ]);
    }

    // ==================== 系列游戏时间线瀑布流 ====================
    // 取代原先「展开发行商 → 海报网格 → 再点小按钮切表格」的多步操作：
    // 发行商弹窗默认即为时间线瀑布流，一个视口看完该发行商下所有系列的游戏；
    // 按发行年份分组、组内多列瀑布流竖向滚动，跨系列混排便于横向对比；
    // 支持「全部 / 已拥有 / 未拥有」三种高亮模式、按系列筛选，以及年份 / 系列两种分组维度。

    // 汇总某发行商下所有系列的游戏（附系列名），供瀑布流跨系列对比
    function collectSeriesEntries(seriesMap) {
        const out = [];
        Object.keys(seriesMap || {}).forEach(sn => {
            (seriesMap[sn] || []).forEach(game => out.push({ game, series: sn }));
        });
        return out;
    }

    // 单款游戏的年份与排序信息（_sfdDate 为 parseSeriesDate 的缓存，与表格/时间轴共用同一份解析结果）
    function seriesYearInfo(game) {
        const pd = game._sfdDate || (game._sfdDate = parseSeriesDate(game.date));
        if (!pd) return { year: 0, sortKey: Infinity };
        return { year: Math.floor(pd.sortKey / 10000), sortKey: pd.sortKey };
    }

    // 卡片日期文案：完整日期统一为 YYYY-MM-DD；残缺日期（"2016年"）沿用原始串；并标记未发售
    function waterfallDateLabel(game) {
        const pd = game._sfdDate || (game._sfdDate = parseSeriesDate(game.date));
        if (!game.date) return { text: '日期不详', unreleased: false };
        if (pd && pd.full) {
            const d = pd.date;
            return {
                text: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
                unreleased: seriesDaysSince(pd.date) < 0
            };
        }
        return { text: String(game.date), unreleased: false };
    }

    // 瀑布流卡片：横版海报 + 系列角标 + 未发售标记 + 已入库圆标 + 名称/日期/入库人头像
    // 交互：点击卡片打开商店页；左下角曲线按钮直达该游戏的打折曲线弹窗；悬停出大图浮层
    function buildWaterfallCard(entry, idMap, avatarMap) {
        const game = entry.game;
        const appid = Number(game.appid) || 0;
        const own = appid > 0 ? getStressOwnedInfo(appid) : { owned: false, owners: [], ownType: null };
        const date = waterfallDateLabel(game);
        const ownLabel = own.owned
            ? (own.ownType ? stressOwnedLabel(own.ownType, game.date) : ('已入库'))
            : ('未入库');
        const card = h('div', { class: `sfd-wf-card${own.owned ? ' owned' : ''}` });

        const thumb = h('div', { class: 'sfd-wf-thumb' });
        if (appid > 0) {
            const img = h('img', { alt: '', loading: 'lazy' });
            thumb.appendChild(dashLoadWidePosterImg(img, appid));
        }
        if (date.unreleased) thumb.appendChild(h('span', { class: 'sfd-wf-tag-unrel', text: '未发售'}));
        if (appid > 0) {
            thumb.appendChild(h('button', {
                type: 'button', class: 'sfd-wf-curve', html: ICONS.trending,
                title: '查看该游戏打折曲线',
                onClick: (e) => { e.stopPropagation(); openGameDiscountCurve(game); }
            }));
        }
        card.appendChild(thumb);

        const meta = h('div', { class: 'sfd-wf-meta' }, [
            h('span', { class: `sfd-wf-date${date.unreleased ? ' unrel' : ''}`, text: date.text, title: game.date || '' })
        ]);
        const owners = own.owners || [];
        if (owners.length) {
            const av = h('div', { class: 'sfd-wf-owners' });
            owners.slice(0, 4).forEach(sid => {
                const s = String(sid);
                av.appendChild(h('img', {
                    src: avatarMap[s] || DEFAULT_AVATAR, loading: 'lazy',
                    title: idMap[s] || idMap[sid] || 'ID:' + s.slice(-4), onerror: sfAvatarError
                }));
            });
            if (owners.length > 4) av.appendChild(h('span', { text: `+${owners.length - 4}` }));
            meta.appendChild(av);
        }
        card.appendChild(h('div', { class: 'sfd-wf-info' }, [
            h('div', { class: 'sfd-wf-name', text: game.name || ('未知游戏'), title: game.name || '' }),
            meta
        ]));

        if (appid > 0) {
            const nameHtml = esc(game.name || `App ${appid}`);
            const ownersHtml = owners.length
                ? owners.map(sid => {
                    const s = String(sid);
                    const nm = esc(idMap[s] || idMap[sid] || 'ID:' + s.slice(-4));
                    return `<img src="${avatarMap[s] || DEFAULT_AVATAR}" title="${nm}" style="width:22px;height:22px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(102,192,244,0.55);vertical-align:middle">`;
                }).join('')
                : '';
            const tip = `<img data-appid="${appid}" alt=""><b>${nameHtml}</b><br>`
                + `${esc(entry.series)} · ${game.date ? esc(game.date) + '<br>' : ''}`
                + `<span style="color:${own.owned ? '#7dd87d' : '#94a3b8'}">${esc(ownLabel)}</span>`
                + (ownersHtml ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin-top:4px">${ownersHtml}</div>` : '');
            // 浮层内的海报走 dashLoadPosterImg 多级回退，img 不带 src 交给加载器驱动；仅 mouseenter 加载一次
            bindPosterHoverTip(card, tip, appid);
            card.addEventListener('click', () => openStoreApp(appid));
        }
        return card;
    }

    // 时间线瀑布流视图：分组瀑布流滚动区（系列筛选在顶部导航的下拉中）
    // 显示偏好（高亮模式/分组维度/时间顺序）取自 state 跨弹窗保留；系列筛选为本次弹窗内临时状态
    function buildSeriesWaterfallView(seriesMap) {
        const fi = state.family.info;
        const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
        const avatarMap = buildAvatarMap();
        const seriesNames = Object.keys(seriesMap).sort((a, b) => a.localeCompare(b, 'zh'));

        // 显示偏好跨重绘保留（存 state），避免数据刷新后丢失
        const view = {
            hl: state.gamelib.seriesHl,
            groupBy: state.gamelib.seriesGroupBy,
            order: state.gamelib.seriesOrder,
            allow: null   // 系列多选集合，由 update() 从顶部系列下拉同步进来
        };
        if (['all', 'owned', 'unowned'].indexOf(view.hl) < 0) view.hl = 'owned';
        if (view.groupBy !== 'series') view.groupBy = 'year';
        if (view.order !== 'asc') view.order = 'desc';

        const root = h('div', { class: `sfd-wf-root sfd-wf-hl-${view.hl}` });
        const scroll = h('div', { class: 'sfd-wf-scroll' });
        root.appendChild(scroll);

        // 全部条目及年份/排序信息一次算好，供筛选、分组复用
        const all = collectSeriesEntries(seriesMap).map(e => {
            const y = seriesYearInfo(e.game);
            return { ...e, year: y.year, sortKey: y.sortKey, rank: e.game['序号'] || 0 };
        });

        const applyHl = () => {
            root.classList.remove('sfd-wf-hl-all', 'sfd-wf-hl-owned', 'sfd-wf-hl-unowned');
            root.classList.add('sfd-wf-hl-' + view.hl);
        };

        // 仅重绘瀑布流滚动区
        const render = () => {
            applyHl();

            // 筛选：顶部系列下拉选中的系列
            const allow = view.allow || new Set(seriesNames);
            let list = all.slice();
            if (allow.size < seriesNames.length) list = list.filter(e => allow.has(e.series));
            list.sort((a, b) => (a.sortKey - b.sortKey) || (a.rank - b.rank));
            if (view.order === 'desc') list.reverse();

            // 分组渲染
            scroll.replaceChildren();
            if (!list.length) {
                scroll.appendChild(h('div', {
                    class: 'sfd-wf-hint',
                    html: '没有符合条件的游戏<br>请在右上方下拉中选择系列'}));
                return;
            }
            const groups = new Map();
            list.forEach(e => {
                const key = view.groupBy === 'series' ? e.series : (e.year > 0 ? String(e.year) : ('年份不详'));
                if (!groups.has(key)) groups.set(key, []);
                groups.get(key).push(e);
            });
            const keys = [...groups.keys()];
            if (view.groupBy === 'series') {
                keys.sort((a, b) => a.localeCompare(b, 'zh'));
            } else {
                // 年份区块：按时间方向排序；「年份不详」永远排在最后
                keys.sort((a, b) => {
                    const na = parseInt(a, 10), nb = parseInt(b, 10);
                    const ia = isNaN(na) ? 1 : 0, ib = isNaN(nb) ? 1 : 0;
                    if (ia !== ib) return ia - ib;
                    if (na === nb) return 0;
                    return view.order === 'desc' ? nb - na : na - nb;
                });
            }
            const frag = document.createDocumentFragment();
            keys.forEach(k => {
                const items = groups.get(k);
                const sec = h('div', { class: 'sfd-wf-sec' }, [
                    h('div', { class: 'sfd-wf-sec-head' }, [
                        h('span', { class: 'sfd-wf-sec-title', text: k }),
                        h('div', { class: 'sfd-wf-sec-line' }),
                        h('span', { class: 'sfd-wf-sec-sub', text: `${items.length} 款`})
                    ])
                ]);
                const masonry = h('div', { class: 'sfd-wf-masonry' });
                items.forEach(e => masonry.appendChild(buildWaterfallCard(e, idMap, avatarMap)));
                sec.appendChild(masonry);
                frag.appendChild(sec);
            });
            scroll.appendChild(frag);
        };

        render();
        // 对外只暴露 update(选中系列数组)：切发行商/切视图时复用同一实例
        return {
            el: root,
            update(nextAllow) {
                view.allow = new Set((nextAllow && nextAllow.length) ? nextAllow : seriesNames);
                render();
            }
        };
    }

// ==================== 系列游戏统一界面 ====================
    // 原「系列游戏 Tab 的发行商折叠列表」与「发行商系列浮窗」已合并为一屏：
    // 左上角面包菜单切发行商 → 中间标签切视图 → 右侧下拉选系列 → 内容区直接呈现。
    // 视图清单：grid=系列一览（海报网格，配对系列保留两行对照）/ waterfall=时间线（跨系列混排）
    // / table=折扣表格 / chart=折扣时间 / bars=柱状图 / predict=预测打折（后四者为单系列分析视图）
    const SERIES_VIEWS = [
        { k: 'grid', zh: '系列一览' },
        { k: 'waterfall', zh: '时间线' },
        { k: 'table', zh: '折扣表格' },
        { k: 'chart', zh: '折扣时间' },
        { k: 'bars', zh: '柱状图' },
        { k: 'predict', zh: '预测打折' }
    ];
    // 多系列视图（下拉含「全部」过滤）vs 单系列分析视图（下拉为分析对象）
    const SERIES_MULTI_VIEWS = new Set(['waterfall', 'grid']);
    const isSeriesMultiView = (k) => SERIES_MULTI_VIEWS.has(k);
    const PUB_SEL_CARET = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

    // 发行商分组 + 统计（总款数 / 已拥有 / 占比 / 系列清单 / 分段进度条），供面包菜单与头部展示
    function buildSeriesPubGroups() {
        const pubMap = {};
        getSeriesAllGames().forEach(game => {
            const pub = game['发行商'] || ('其他');
            const s = game['系列'] || ('未分类');
            if (!pubMap[pub]) pubMap[pub] = {};
            if (!pubMap[pub][s]) pubMap[pub][s] = [];
            pubMap[pub][s].push(game);
        });
        // 每个系列内按序号排序（海报网格保持原有顺序；发行日期排序仅在表格内部）
        Object.values(pubMap).forEach(seriesMap => {
            Object.values(seriesMap).forEach(games => games.sort((a, b) => (a['序号'] || 0) - (b['序号'] || 0)));
        });
        // 发行商按 JSON "发行商" 映射的键序排列，未归属的排最后
        const devMapRaw = (!_seriesCache || Array.isArray(_seriesCache)) ? null : _seriesCache['发行商'];
        const devOrder = (devMapRaw && typeof devMapRaw === 'object') ? Object.keys(devMapRaw) : [];
        const keys = Object.keys(pubMap).sort((a, b) => {
            const ia = devOrder.indexOf(a), ib = devOrder.indexOf(b);
            return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b, 'zh');
        });
        const fi = state.family.info;
        const members = fi ? (fi.family_member || []) : [];
        return keys.map(name => {
            const seriesMap = pubMap[name];
            const games = Object.values(seriesMap).reduce((arr, g) => (arr.push(...g), arr), []);
            const owned = games.filter(g => {
                const appid = Number(g.appid) || 0;
                return appid > 0 && getStressOwnedInfo(appid).owned;
            }).length;
            const bar = buildSegmentedGroupBar(games, members);
            bar.classList.add('sfd-pubsel-item-bar');
            return {
                name, seriesMap, games, owned, bar,
                pct: games.length ? Math.round(owned / games.length * 100) : 0,
                seriesNames: Object.keys(seriesMap).sort((a, b) => a.localeCompare(b, 'zh'))
            };
        });
    }

    // 发行商下拉面包菜单：按钮显示当前发行商 + 库内进度，面板内可搜索并列出全部发行商（含分段进度条）
    function buildPublisherSelector(groups, onPick) {
        const wrap = h('div', { class: 'sfd-pubsel' });
        const nameEl = h('span', { class: 'sfd-pubsel-name' });
        const metaEl = h('span', { class: 'sfd-pubsel-meta' });
        const btn = h('button', {
            type: 'button', class: 'sfd-pubsel-btn',
            title: '切换发行商',
            onClick: (e) => { e.stopPropagation(); toggle(); }
        }, [nameEl, metaEl, h('span', { class: 'sfd-pubsel-caret', html: PUB_SEL_CARET })]);
        const list = h('div', { class: 'sfd-pubsel-list' });
        wrap.appendChild(btn);
        wrap.appendChild(h('div', { class: 'sfd-pubsel-panel' }, [list]));

        function renderList() {
            list.replaceChildren();
            groups.forEach(g => {
                const row = h('button', {
                    type: 'button', class: 'sfd-pubsel-item' + (g.name === state.gamelib.activePub ? ' on' : ''),
                    title: `${g.games.length} 款 · ${g.seriesNames.length} 个系列`,
                    onClick: () => { close(); onPick(g.name); }
                }, [
                    h('span', { class: 'sfd-pubsel-item-name', text: g.name }),
                    g.bar,   // 每个发行商独占一个进度条元素，可直接复用无需克隆
                    h('span', { class: 'sfd-pubsel-item-num', text: `${g.owned}/${g.games.length}` })
                ]);
                list.appendChild(row);
            });
        }
        const open = () => {
            wrap.classList.add('open');
            btn.classList.add('on');
            renderList();
        };
        const close = () => { wrap.classList.remove('open'); btn.classList.remove('on'); };
        const toggle = () => (wrap.classList.contains('open') ? close() : open());
        ensurePubSelCloseHooks();

        return {
            el: wrap,
            sync(cur) {
                nameEl.textContent = cur.name;
                metaEl.textContent = `${cur.owned}/${cur.games.length} · ${cur.pct}%`;
                metaEl.title = `${cur.games.length} 款 · ${cur.seriesNames.length} 个系列`;
                if (wrap.classList.contains('open')) renderList();
            }
        };
    }

    // 下拉的「点外部关闭 / ESC 关闭」全局只挂一次：Tab 每次重绘都会重建面包菜单，
    // 若在 buildPublisherSelector 内逐次挂 document 监听，切换发行商会持续累积泄漏
    let _pubSelHooksReady = false;
    function ensurePubSelCloseHooks() {
        if (_pubSelHooksReady) return;
        _pubSelHooksReady = true;
        const closeOpen = () => {
            const open = document.querySelector('.sfd-pubsel.open');
            if (!open) return;
            open.classList.remove('open');
            const b = open.querySelector('.sfd-pubsel-btn');
            if (b) b.classList.remove('on');
        };
        document.addEventListener('mousedown', (e) => {
            const open = document.querySelector('.sfd-pubsel.open');
            if (open && !open.contains(e.target)) closeOpen();
        }, true);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.querySelector('.sfd-pubsel.open')) { e.stopPropagation(); closeOpen(); }
        }, true);
    }

    // 系列下拉选择器（样式复用发行商下拉）：提供「全部 + 各系列」；瀑布流/系列一览=过滤，分析视图=分析对象
    function buildSeriesSelector(seriesNames, counts, getCurrent, onChange) {
        const wrap = h('div', { class: 'sfd-pubsel' });
        const nameEl = h('span', { class: 'sfd-pubsel-name' });
        const metaEl = h('span', { class: 'sfd-pubsel-meta' });
        const btn = h('button', {
            type: 'button', class: 'sfd-pubsel-btn',
            title: '选择系列',
            onClick: (e) => { e.stopPropagation(); toggle(); }
        }, [nameEl, metaEl, h('span', { class: 'sfd-pubsel-caret', html: PUB_SEL_CARET })]);
        const list = h('div', { class: 'sfd-pubsel-list' });
        wrap.appendChild(btn);
        wrap.appendChild(h('div', { class: 'sfd-pubsel-panel' }, [list]));

        const total = seriesNames.reduce((s, sn) => s + (counts[sn] || 0), 0);
        const options = [null].concat(seriesNames); // null=全部
        function renderList() {
            const cur = getCurrent();
            list.replaceChildren();
            options.forEach(sn => {
                list.appendChild(h('button', {
                    type: 'button', class: 'sfd-pubsel-item' + (sn === cur ? ' on' : ''),
                    onClick: () => { close(); onChange(sn); }
                }, [
                    h('span', { class: 'sfd-pubsel-item-name', text: sn === null ? ('全部') : sn }),
                    h('span', { class: 'sfd-pubsel-item-num', text: String(sn === null ? total : (counts[sn] || 0)) })
                ]));
            });
        }
        const syncBtn = () => {
            const cur = getCurrent();
            if (cur === null) {
                nameEl.textContent = '全部';
                metaEl.title = '显示全部系列';
            } else {
                nameEl.textContent = cur;
                metaEl.title = cur;
            }
            metaEl.textContent = String(cur === null ? total : (counts[cur] || 0));
        };
        const open = () => { wrap.classList.add('open'); btn.classList.add('on'); renderList(); };
        const close = () => { wrap.classList.remove('open'); btn.classList.remove('on'); };
        const toggle = () => (wrap.classList.contains('open') ? close() : open());
        ensurePubSelCloseHooks();

        syncBtn();
        // 仅一个系列时没有筛选意义，整个下拉隐藏（与旧 chips 行为一致）
        wrap.style.display = seriesNames.length > 1 ? '' : 'none';
        return { el: wrap, syncBtn };
    }

    // 系列一览视图：逐系列渲染海报网格卡片；英雄传说/伊苏两版本沿用上下两行对照卡片
    function buildSeriesGridView(seriesMap, seriesNames, allow) {
        const fi = state.family.info;
        const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
        const avatarMap = buildAvatarMap();
        const members = fi ? (fi.family_member || []) : [];
        const hasHeroPair = !!(seriesMap[HERO_SERIES_TOP] && seriesMap[HERO_SERIES_BOTTOM]);
        const ysGames = Array.isArray(seriesMap['伊苏']) ? seriesMap['伊苏'] : null;
        let heroMerged = false;
        const blocks = [];
        seriesNames.forEach(seriesName => {
            let card = null;
            if (hasHeroPair && (seriesName === HERO_SERIES_TOP || seriesName === HERO_SERIES_BOTTOM)) {
                // 两个版本合并为一张跨列卡片：任一版本被选中即展示整张对照卡
                if (heroMerged) return;
                heroMerged = true;
                card = buildHeroPairCard(seriesMap[HERO_SERIES_TOP], seriesMap[HERO_SERIES_BOTTOM], idMap, avatarMap, members);
                blocks.push({ sns: [HERO_SERIES_TOP, HERO_SERIES_BOTTOM], el: card });
                return;
            }
            if (seriesName === '伊苏' && ysGames && ysGames.length) {
                // 伊苏：单系列内按名称后缀拆分上下两行，列序按 YS_PAIR_TAGS 固定
                card = buildHeroPairCard(
                    ysGames.filter(g => /[（(]欧美版[)）]/.test(String(g.name || ''))),
                    ysGames.filter(g => /[（(]云豹[)）]/.test(String(g.name || ''))),
                    idMap, avatarMap, members,
                    { title: '伊苏', popup: { tags: YS_PAIR_TAGS, title: '伊苏' } });
            } else {
                card = buildSeriesCard(seriesName, seriesMap[seriesName], idMap, avatarMap, members);
            }
            blocks.push({ sns: [seriesName], el: card });
        });
        const shown = allow ? blocks.filter(b => b.sns.some(sn => allow.indexOf(sn) >= 0)) : blocks;
        if (!shown.length) {
            return h('div', { class: 'sfd-series-view-scroll' }, [
                h('div', { class: 'sfd-wf-hint', html: '未选中任何系列<br>请在右上方下拉中选择系列'})
            ]);
        }
        const cards = h('div', { class: 'sfd-series-cards' });
        shown.forEach(b => cards.appendChild(b.el));
        return h('div', { class: 'sfd-series-view-scroll' }, [cards]);
    }

    // 折扣分析视图：折扣表格 / 时间轴 / 柱状图 / 预测打折；games 为单系列或全部系列合集
    function buildSeriesAnalysisView(games, view, label) {
        const lb = label || '该系列';
        const emptyEl = (msg) => h('div', { class: 'sfd-stress-empty', text: msg });
        const inner = view === 'table' ? buildSeriesTable(games)
            : view === 'chart' ? (buildSeriesChart(games) || emptyEl(lb + '无可绘制的日期数据'))
            : view === 'bars' ? (buildSeriesBars(games) || emptyEl(lb + '无折扣数据'))
            : (buildSeriesPredict(games) || emptyEl(lb + '暂无折扣数据，无法预测'));
        return h('div', { class: 'sfd-series-view-scroll' }, [inner]);
    }

    // 系列游戏 Tab 主渲染：发行商面包菜单 + 视图标签 + 系列下拉 + 内容区
    function renderFamilySeriesTab() {
        const container = h('div', { class: 'sfd-series-main' });

        // 数据加载（IndexedDB 缓存优先 → @resource 同步兜底 → 网络异步刷新落盘）
        const _seriesRc = readRemoteJsonCache('series');
        if (!_seriesCache && !_seriesLoadFailed) {
            _seriesCache = (_seriesRc && isRemoteJsonFresh(_seriesRc)) ? _seriesRc.data : readResourceJson('seriesData', '系列游戏');
        }

        if (!_seriesLoadFailed && !isRemoteJsonFresh(_seriesRc) && !isRemoteFetching('series')) {
            markRemoteFetching('series', true);
            if (!_seriesCache) container.appendChild(createLoadingEl('正在获取系列游戏…', '#94a3b8', 'sfd-stress-loading'));
            gmFetchJson(SERIES_JSON_URL, 20000)
                .then(data => { _seriesCache = data; _seriesLoadFailed = false; writeRemoteJsonCache('series', data); })
                .catch(() => { if (!_seriesCache) _seriesLoadFailed = true; })
                .finally(() => { markRemoteFetching('series', false); _gamelibPanelCache.series = null; if (state.gamelib.activeTab === 'series') renderGameLibraryPopup(); });
            if (!_seriesCache) return container;
        }

        if (_seriesLoadFailed && !_seriesCache) {
            const errWrap = h('div', { class: 'sfd-stress-empty' }, [
                h('div', { text: '数据获取失败，请检查网络', style: { marginBottom: '12px' } }),
                h('button', { class: 'sfd-btn sfd-btn-primary', text: '重试', onClick: () => { _seriesLoadFailed = false; renderGameLibraryPopup(); } })
            ]);
            container.appendChild(errWrap);
            return container;
        }

        // 预加载个人游戏库（用于已发售游戏快速对比，避免逐个网页请求）
        if (!state.personal.gamesCache) {
            // 完成后仅重建当前 Tab，其他 Tab 面板缓存保留（避免切 Tab 时海报重新请求；入库标记由下次构建自然更新）
            fetchMyOwnedGames().then(r => { _personalAppIdSet = null; if (r && gamelibPopupEl && gamelibPopupEl.classList.contains('sfd-show')) { _gamelibPanelCache[state.gamelib.activeTab] = null; renderGameLibraryPopup(true); } });
        }

        const groups = buildSeriesPubGroups();
        if (!groups.length) {
            container.appendChild(h('div', { class: 'sfd-stress-empty', text: '暂无数据'}));
            return container;
        }
        if (!groups.some(g => g.name === state.gamelib.activePub)) state.gamelib.activePub = groups[0].name;
        const group = groups.find(g => g.name === state.gamelib.activePub) || groups[0];
        const seriesNames = group.seriesNames;

        // 视图 / 分析对象 / 系列多选：非法或跨发行商失效的状态就地纠正
        if (!SERIES_VIEWS.some(v => v.k === state.gamelib.seriesView)) state.gamelib.seriesView = 'waterfall';
        if (seriesNames.indexOf(state.gamelib.seriesSingle) < 0 && state.gamelib.seriesSingle !== null) state.gamelib.seriesSingle = null;
        let allow = state.gamelib.seriesAllowMap[group.name];
        if (!Array.isArray(allow)) allow = seriesNames.slice();
        else allow = allow.filter(sn => seriesNames.indexOf(sn) >= 0);
        state.gamelib.seriesAllowMap[group.name] = allow;

        // 头部：发行商面包菜单 + 视图标签
        const pubSel = buildPublisherSelector(groups, (name) => {
            state.gamelib.activePub = name;
            renderGameLibraryPopup();
        });
        pubSel.sync(group);
        const viewTabs = h('div', { class: 'sfd-viewtabs' }, SERIES_VIEWS.map(v => h('button', {
            type: 'button', class: 'sfd-vt-btn' + (v.k === state.gamelib.seriesView ? ' sfd-active' : ''),
            text: v.zh,
            onClick: () => {
                if (state.gamelib.seriesView === v.k) return;
                state.gamelib.seriesView = v.k;
                renderGameLibraryPopup();
            }
        })));

        // 系列下拉（样式同发行商下拉）：所有视图均提供「全部」；瀑布流/系列一览=过滤，分析视图=分析对象
        const counts = {};
        seriesNames.forEach(sn => { counts[sn] = group.seriesMap[sn].length; });
        const multi = isSeriesMultiView(state.gamelib.seriesView);
        const seriesSel = buildSeriesSelector(seriesNames, counts,
            () => (multi ? (allow.length >= seriesNames.length ? null : (allow[0] || null)) : state.gamelib.seriesSingle),
            (sn) => {
                if (multi) {
                    allow = sn === null ? seriesNames.slice() : [sn];
                    state.gamelib.seriesAllowMap[group.name] = allow;
                } else {
                    state.gamelib.seriesSingle = sn; // null=全部
                }
                seriesSel.syncBtn();
                renderContent();
            });
        container.appendChild(h('div', { class: 'sfd-series-nav' }, [pubSel.el, viewTabs, seriesSel.el]));

        // 内容区：瀑布流实例按发行商复用，切视图/切系列时不重建
        const host = h('div', { class: 'sfd-series-host' });
        container.appendChild(host);
        let wfInstance = null;
        const renderContent = () => {
            const view = state.gamelib.seriesView;
            let el;
            if (view === 'waterfall') {
                if (!wfInstance) wfInstance = buildSeriesWaterfallView(group.seriesMap);
                wfInstance.update(allow);
                el = wfInstance.el;
            } else if (view === 'grid') {
                el = buildSeriesGridView(group.seriesMap, seriesNames, allow);
            } else {
                const single = state.gamelib.seriesSingle; // null=全部系列
                const games = single === null
                    ? seriesNames.reduce((acc, sn) => acc.concat(group.seriesMap[sn] || []), [])
                    : (group.seriesMap[single] || []);
                el = buildSeriesAnalysisView(games, view, single === null ? '全部系列' : null);
            }
            if (host.firstChild !== el) host.replaceChildren(el);
        };

        renderContent();
        return container;
    }

    function renderStressFamilyTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        const container = h('div', { style: { flex: '1', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '0' } });

        // 数据加载（IndexedDB 缓存优先 → @resource 同步兜底 → 网络异步刷新落盘；刷新按钮强制走网络）
        const _stressRc = readRemoteJsonCache('stress');
        if (!_stressGamesCache && !_stressLoadFailed && !_stressForceNetwork) {
            _stressGamesCache = (_stressRc && isRemoteJsonFresh(_stressRc)) ? _stressRc.data : readResourceJson('stressData', '精品游戏');
        }

        if (!_stressLoadFailed && !isRemoteFetching('stress') && (_stressForceNetwork || !isRemoteJsonFresh(_stressRc))) {
            markRemoteFetching('stress', true);
            if (!_stressGamesCache) container.appendChild(createLoadingEl('正在获取精品游戏…', '#94a3b8', 'sfd-stress-loading'));
            gmFetchJson(STRESS_JSON_URL, 20000)
                .then(data => { _stressGamesCache = data; _stressLoadFailed = false; _stressForceNetwork = false; writeRemoteJsonCache('stress', data); })
                .catch(() => { if (!_stressGamesCache) _stressLoadFailed = true; _stressForceNetwork = false; })
                .finally(() => { markRemoteFetching('stress', false); _gamelibPanelCache.stress = null; if (state.gamelib.activeTab === 'stress') renderGameLibraryPopup(); });
            if (!_stressGamesCache) return container;
        }

        if (_stressLoadFailed && !_stressGamesCache) {
            const errWrap = h('div', { class: 'sfd-stress-empty' }, [
                h('div', { text: '数据获取失败，请检查网络', style: { marginBottom: '12px' } }),
                h('button', { class: 'sfd-btn sfd-btn-primary', text: '重试', onClick: () => { _stressLoadFailed = false; _stressForceNetwork = false; renderGameLibraryPopup(); } })
            ]);
            container.appendChild(errWrap);
            return container;
        }

        // 预加载个人游戏库（用于已发售游戏快速对比，避免逐个网页请求）
        if (!state.personal.gamesCache) {
            // 完成后仅重建当前 Tab，其他 Tab 面板缓存保留（避免切 Tab 时海报重新请求；入库标记由下次构建自然更新）
            fetchMyOwnedGames().then(r => { _personalAppIdSet = null; if (r && gamelibPopupEl && gamelibPopupEl.classList.contains('sfd-show')) { _gamelibPanelCache[state.gamelib.activeTab] = null; renderGameLibraryPopup(true); } });
        }

        // 从缓存中提取数据：如果是数组按date字段的年份自动分组，否则直接按key分组
        const rawData = _stressGamesCache;
        let yearMap;
        if (Array.isArray(rawData)) {
            yearMap = {};
            rawData.forEach(game => {
                const y = game.date ? String(game.date).match(/(\d{4})/) : null;
                const key = y ? y[1] : 'unknown';
                if (!yearMap[key]) yearMap[key] = [];
                yearMap[key].push(game);
            });
        } else {
            yearMap = rawData;
        }
        const yearKeys = Object.keys(yearMap).filter(k => Array.isArray(yearMap[k]) && yearMap[k].length).sort((a, b) => b - a);

        if (!yearKeys.length) {
            container.appendChild(h('div', { class: 'sfd-stress-empty', text: '暂无数据'}));
            return container;
        }

        const avatarMap = buildAvatarMap();
        const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
        const now = new Date();

        // 统计拥有数量
        function countOwned(groupGames) {
            let n = 0;
            groupGames.forEach(g => { if (getStressOwnedInfo(Number(g.appid)).owned) n++; });
            return n;
        }

        // 分组头部/折叠切换/网格卡片均用共享工厂（与系列 Tab 同款，见通用卡片模板工厂）
        function buildStressCard(game, showPast, checking) {
            const appid = Number(game.appid);
            const { owned: isOwned, owners, ownType } = getStressOwnedInfo(appid);
            const stressRelDate = parseStressDate(game.date);
            const isPast = showPast && !!stressRelDate && stressRelDate < now;
            return buildStressCardCore({
                game, appid, isOwned, owners, ownType, checking,
                dateCls: isPast ? 'past' : '', dateText: game.date,
                avatarMap, idMap
            });
        }

        // 渲染单个分组（标题 + 内容，不折叠，返回 groupEl 用于跟踪）
        function renderGroup(title, groupGames) {
            if (!groupGames.length) return null;
            const ownedCount = countOwned(groupGames);
            const bodyWrap = h('div', { class: 'sfd-stress-group-body' });
            const grid = h('div', { class: 'sfd-stress-grid' });
            groupGames.forEach(game => grid.appendChild(buildStressCard(game, true)));
            bodyWrap.appendChild(grid);

            const header = buildGroupHeaderEx({ title, ownedCount, total: groupGames.length, groupGames, members: fi ? (fi.family_member || []) : [] });

            const groupEl = h('div', { class: 'sfd-stress-group' }, [header, bodyWrap]);
            return groupEl;
        }

        // 渲染未发售分组（带焦点卡片和检测进度条）
        function renderUnreleasedGroup(yearLabel, groupGames) {
            if (!groupGames.length) return null;
            const ownedCount = countOwned(groupGames);
            const totalCheck = groupGames.length;

            const bodyWrap = h('div', { class: 'sfd-stress-group-body' });
            const progWrap = h('div', { class: 'sfd-family-progress active', style: { marginBottom: '8px' } });
            const progBar = h('div', { class: 'sfd-family-progress-bar', style: { width: '0%' } });
            progWrap.appendChild(progBar);

            const header = buildGroupHeaderEx({ title: yearLabel + (' 未发售'), ownedCount, total: groupGames.length, groupGames, members: fi ? (fi.family_member || []) : [] });

            const groupEl = h('div', { class: 'sfd-stress-group' }, [header, progWrap, bodyWrap]);

            // 追踪检测进度
            let checkedCount = 0;
            function onCheckDone() {
                checkedCount++;
                const pct = Math.round(checkedCount / totalCheck * 100);
                progBar.style.width = pct + '%';
                if (checkedCount >= totalCheck) {
                    progBar.classList.add('done');
                    setTimeout(() => { progWrap.style.opacity = '0'; progWrap.style.height = '0'; progWrap.style.marginBottom = '0'; progWrap.style.overflow = 'hidden'; progWrap.style.transition = 'opacity 0.5s, height 0.5s, margin-bottom 0.5s'; }, 300);
                }
            }

            // 并发上限 3：未发售游戏多时避免瞬间发出几十个整页商店请求触发 Steam 限流。
            // 每条链串行推进：等当前 appid 出队（完成/失败）后再发下一个
            const checkAppids = groupGames.map(g => Number(g.appid));
            let checkCursor = 0;
            const CHECK_CONCURRENCY = 3;
            const launchNextCheck = () => {
                while (checkCursor < checkAppids.length) {
                    const appid = checkAppids[checkCursor++];
                    checkStressStoreFamilyOwnership(appid);
                    if (_stressStoreOwnedCache.has(appid)) { onCheckDone(); continue; } // 缓存命中同步完成
                    const iv = setInterval(() => {
                        if (!_stressStorePending.has(appid)) {
                            clearInterval(iv);
                            const card = document.querySelector(`[data-stress-appid="${appid}"]`);
                            if (card) card.classList.remove('checking');
                            onCheckDone();
                            launchNextCheck();
                        }
                    }, 200);
                    return; // 该 appid 在途，等待完成后再放行下一个
                }
            };
            for (let i = 0; i < Math.min(CHECK_CONCURRENCY, checkAppids.length); i++) launchNextCheck();

            // 焦点大卡片（前2个；仅1款时渲染左侧大卡，右侧由两列 grid 自然留空）
            if (groupGames.length >= 1) {
                const featWrap = h('div', { class: 'sfd-stress-featured-wrap' });
                groupGames.slice(0, 2).forEach(game => {
                    const appid = Number(game.appid);
                    const { owned: isOwned, owners, ownType } = getStressOwnedInfo(appid);
                    const releaseDate = parseStressDate(game.date);
                    const daysLeft = releaseDate ? Math.max(0, Math.ceil((releaseDate - now) / 86400000)) : null;
                    const featClass = isOwned && ownType ? `sfd-stress-featured owned owned-${ownType}` : (isOwned ? 'sfd-stress-featured owned' : 'sfd-stress-featured');
                    const featCard = h('div', {
                        class: featClass, 'data-stress-appid': appid,
                        onClick: () => openStoreApp(appid)
                    });
                    const posterImg = h('img', { class: 'sfd-stress-featured-poster' });
                    // 宽比例海报：与网格卡片/时间线同源加载链（467x181 header，避免窄版胶囊比例）
                    featCard.appendChild(dashLoadWidePosterImg(posterImg, appid));
                    const badgeClass = isOwned && ownType ? `sfd-stress-featured-badge ${ownType}` : 'sfd-stress-featured-badge';
                    const badgeText = isOwned && ownType ? stressOwnedLabel(ownType, game.date) : ('即将发售');
                    const infoWrap = h('div', { class: 'sfd-stress-featured-info' });
                    infoWrap.appendChild(h('div', { class: badgeClass, text: badgeText }));
                    infoWrap.appendChild(h('div', { class: 'sfd-stress-featured-name', text: game.name, title: game.name }));
                    infoWrap.appendChild(h('div', { class: 'sfd-stress-featured-date', text: game.date }));
                    featCard.appendChild(infoWrap);
                    const countdownWrap = h('div', { class: 'sfd-stress-featured-countdown' });
                    countdownWrap.appendChild(h('div', { class: 'sfd-stress-featured-days', text: daysLeft == null ? ('待定') : String(daysLeft) }));
                    countdownWrap.appendChild(h('div', { class: 'sfd-stress-featured-days-lbl', text: daysLeft == null ? ('发售日期待定') : ('天后发售') }));
                    featCard.appendChild(countdownWrap);
                    if (owners.length > 0) {
                        const ownersWrap = h('div', { class: 'sfd-stress-featured-owners' });
                        owners.slice(0, 6).forEach(sid => {
                            const sidStr = String(sid);
                            const avatar = avatarMap[sidStr] || DEFAULT_AVATAR; // steamid 不是合法头像 hash，拼 URL 必然 404
                            const name = idMap[sidStr] || idMap[sid] || 'ID:' + sidStr.slice(-4);
                            ownersWrap.appendChild(h('img', {
                                src: avatar, loading: 'lazy', title: name,
                                onerror: sfAvatarError
                            }));
                        });
                        if (owners.length > 6) {
                            ownersWrap.appendChild(h('span', { style: { fontSize: '11px', color: '#94a3b8' }, text: `+${owners.length - 6}` }));
                        }
                        featCard.appendChild(ownersWrap);
                    }
                    featWrap.appendChild(featCard);
                });
                bodyWrap.appendChild(featWrap);
            }

            // 剩余网格
            if (groupGames.length > 2) {
                const grid = h('div', { class: 'sfd-stress-grid' });
                groupGames.slice(2).forEach(game => {
                    const appid = Number(game.appid);
                    const checking = _stressStorePending.has(appid) || (!_stressStoreOwnedCache.has(appid));
                    grid.appendChild(buildStressCard(game, false, checking));
                });
                bodyWrap.appendChild(grid);
            }
            return groupEl;
        }

        const scrollWrap = h('div', { class: 'sfd-stress-scroll' });

        // 年份时间轴：渐变主线 + 发光年份节点（2028→2014 倒序），点击切换展示对应年份
        state.gamelib.stressYear = pickTimelineYear(yearKeys, state.gamelib.stressYear);
        const yearBlocks = {};
        container.appendChild(buildYearTimeline(yearKeys, yearBlocks, () => state.gamelib.stressYear, (k) => { state.gamelib.stressYear = k; }));

        // 遍历每个年份：该年份的未发售+已发售分组包进一个可切换的年份分块
        yearKeys.forEach(yk => {
            const yearGames = yearMap[yk];
            if (!yearGames || !yearGames.length) return;
            yearGames.sort(compareStressDateDesc);

            const released = [], unreleased = [];
            yearGames.forEach(game => { const d = parseStressDate(game.date); ((d && d < now) ? released : unreleased).push(game); });
            released.sort(compareStressDateDesc);
            unreleased.sort(compareStressDateAsc);

            const block = h('div', { class: 'sfd-stress-year-block', style: { display: yk === state.gamelib.stressYear ? '' : 'none' } });
            // 未发售（预购）：放在前面
            const unrelGroup = renderUnreleasedGroup(yk, unreleased);
            if (unrelGroup) block.appendChild(unrelGroup);

            // 已发售：放在后面（不折叠）
            const relGroup = renderGroup(yk + (' 已发售'), released);
            if (relGroup) block.appendChild(relGroup);

            if (block.children.length) { scrollWrap.appendChild(block); yearBlocks[yk] = block; }
        });

        container.appendChild(scrollWrap);
        return container;
    }

    // ==================== TGA 获奖 Tab ====================
    let _tgaCache = null;
    let _tgaLoadFailed = false;
    const TGA_JSON_URL = 'https://raw.githubusercontent.com/SmallFork/json/main/TGA_winners.json';

    // 非 Steam 平台占位封面配置：平台主色 + 内联 SVG（后续找到真图时替换对应分支即可）
    const TGA_PLATFORMS = {
        '任天堂独占': {
            color: '#ff6b6b',
            icon: '<rect x="2.5" y="3.5" width="8" height="17" rx="4"/><rect x="13.5" y="3.5" width="8" height="17" rx="4"/><circle cx="6.5" cy="8.5" r="1.5"/><circle cx="17.5" cy="16" r="1.5"/>'
        },
        'PlayStation 独占': {
            color: '#5b9cf8',
            icon: '<path d="M7.5 4.8l3.2 5.4H4.3z"/><circle cx="16.5" cy="7.5" r="2.5"/><path d="M5.2 14l4.6 4.6M9.8 14l-4.6 4.6"/><rect x="14.4" y="14.2" width="4.4" height="4.4" rx=".7"/>'
        },
        'Xbox/微软商店': {
            color: '#4ade80',
            icon: '<circle cx="12" cy="12" r="8.2"/><path d="M6.6 6.4c3 2.6 7.8 7.4 10.8 11M17.4 6.4c-3 2.6-7.8 7.4-10.8 11"/>'
        },
        '暴雪战网': {
            color: '#38bdf8',
            icon: '<path d="M12 3.2a8.8 8.8 0 1 0 8.8 8.8"/><path d="M12 6.6a5.4 5.4 0 1 1-5.4 5.4"/><path d="M12 10a2 2 0 1 0 2 2"/>'
        },
        'Epic 独占': {
            color: '#cbd5e1',
            icon: '<path d="M12 3l7.5 2.6v6.2c0 4.6-3.5 7.6-7.5 8.7-4-1.1-7.5-4.1-7.5-8.7V5.6z"/><path d="M9.4 8.6h5.2M9.4 12h4.2M9.4 15.4h5.2"/>'
        },
        '手机游戏': {
            color: '#34d399',
            icon: '<rect x="7" y="2.6" width="10" height="18.8" rx="2.4"/><path d="M10.5 5.6h3"/>'
        },
        'VR 独占': {
            color: '#a78bfa',
            icon: '<path d="M3.2 8.4a2.6 2.6 0 0 1 2.6-2.6h12.4a2.6 2.6 0 0 1 2.6 2.6v4.2a2.6 2.6 0 0 1-2.6 2.6h-2.6L12 18.4l-3.6-3.2H5.8a2.6 2.6 0 0 1-2.6-2.6z"/>'
        }
    };
    const TGA_PLATFORM_FALLBACK = {
        color: '#66c0f4',
        icon: '<rect x="2.4" y="7" width="19.2" height="9.4" rx="2.4"/><path d="M7 9.6v4.2M4.9 11.7h4.2"/><circle cx="16.6" cy="10.6" r="1"/><circle cx="18.6" cy="12.8" r="1"/>'
    };

    // 非 Steam 卡商店海报图层：img 盖于平台 SVG 占位画上方，加载失败自动移除回退占位画
    function appendTgaExclImg(container, url) {
        const img = h('img', { class: 'sfd-tga-excl-img', src: url, loading: 'lazy', alt: '' });
        img.addEventListener('error', () => img.remove());
        if (!url.startsWith('data:')) img.addEventListener('load', () => softenTgaImgWhiteBg(img, url), { once: true });
        container.appendChild(img);
    }

    // 非 Steam 占位画统一挂载：平台色 SVG 图标 + 平台名 + "封面待补充"（vertical=true 为竖版，省略平台名）；
    // 有商店图（game.url）时叠加海报图层；返回平台配色供调用方复用（如类型徽章着色）
    function mountTgaExclArt(container, game, vertical) {
        const type = String(game.appid);
        const p = TGA_PLATFORMS[type] || TGA_PLATFORM_FALLBACK;
        const art = h('div', { class: 'sfd-tga-excl-art', style: { color: p.color } });
        art.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p.icon}</svg>`
            + (vertical ? '' : `<div class="sfd-tga-excl-name">${type}</div>`)
            + '<div class="sfd-tga-excl-hint">封面待补充</div>';
        container.appendChild(art);
        if (game.url) appendTgaExclImg(container, game.url);
        return p;
    }

    // 白底图软化：白底高发域的商店图（任天堂/苹果/媒体库扫描图等）在深色卡片上白块突兀——
    // GM 取图 → canvas 四角采样确认白底 → 白色像素转透明（软阈值保抗锯齿边缘）→ 透明区透出 CSS 垫的卡片渐变底
    const TGA_WB_DOMAINS = /(^|\.)(nintendo\.com|mzstatic\.com|spong\.com|mobygames\.com|gamingbolt\.com|launchbox-app\.com|fifauteam\.com)$/;
    function softenTgaImgWhiteBg(img, url) {
        try { if (!TGA_WB_DOMAINS.test(new URL(url).hostname)) return; } catch (e) { return; }
        gmFetchBlob(url).then(blob => {
            if (!/^image\//.test(blob.type || '')) return;
            const objUrl = URL.createObjectURL(blob);
            const probe = new Image();
            probe.onload = () => {
                const done = () => URL.revokeObjectURL(objUrl);
                try {
                    const s = 8;
                    const c = document.createElement('canvas');
                    c.width = s; c.height = s;
                    const ctx = c.getContext('2d', { willReadFrequently: true });
                    ctx.drawImage(probe, 0, 0, s, s);
                    const d = ctx.getImageData(0, 0, s, s).data;
                    const lum = i => d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
                    // 四角采样：任一角偏暗/带色即非白底图，保持原样
                    if (![0, s - 1, (s - 1) * s, s * s - 1].every(p => lum(p) > 225)) { done(); return; }
                    // 全尺寸白转透明（缩至 640 宽足够卡片展示）：亮度越接近白越透明，浅灰/彩色立绘保留
                    const sc = Math.min(1, 640 / probe.naturalWidth);
                    const w = Math.max(1, Math.round(probe.naturalWidth * sc)), h = Math.max(1, Math.round(probe.naturalHeight * sc));
                    const c2 = document.createElement('canvas');
                    c2.width = w; c2.height = h;
                    const ctx2 = c2.getContext('2d');
                    ctx2.drawImage(probe, 0, 0, w, h);
                    const im = ctx2.getImageData(0, 0, w, h), dd = im.data;
                    for (let i = 0; i < dd.length; i += 4) {
                        const l = dd[i] * 0.299 + dd[i + 1] * 0.587 + dd[i + 2] * 0.114;
                        const spread = Math.max(dd[i], dd[i + 1], dd[i + 2]) - Math.min(dd[i], dd[i + 1], dd[i + 2]);
                        if (l > 216 && spread < 20) dd[i + 3] = Math.min(dd[i + 3], Math.max(0, 255 - (l - 216) * 6));
                    }
                    ctx2.putImageData(im, 0, 0);
                    c2.toBlob(b => {
                        if (b) { img.classList.add('sfd-tga-img-blend'); img.src = URL.createObjectURL(b); }
                        done();
                    }, 'image/png');
                } catch (e) { done(); }
            };
            probe.onerror = () => URL.revokeObjectURL(objUrl);
            probe.src = objUrl;
        }).catch(() => { /* 取图失败保持原样 */ });
    }

    // 非 Steam 独占类型徽章：名字右侧平台色描边小标（appid 字符串即类型，如"任天堂独占"）
    function buildTgaExclTypeTag(type, color) {
        return h('span', { class: 'sfd-tga-excl-type', text: type, title: type, style: { color: color, borderColor: hexToRgba(color, 0.42), background: hexToRgba(color, 0.13) } });
    }

    // TGA 游戏拥有判断：家庭共享库 → 个人库，不发网页请求（TGA 数据无发售日期字段）
    function getTgaOwnedInfo(appid) {
        const gl = state.family.gameList;
        if (gl && gl.GameInfo && gl.GameInfo[appid]) {
            return { owned: true, owners: gl.GameInfo[appid].owners || [], ownType: 'family' };
        }
        const personalSet = getPersonalAppIdSet();
        if (personalSet && personalSet.has(Number(appid))) return { owned: true, owners: [], ownType: 'self' };
        return { owned: false, owners: [], ownType: null };
    }

    // Steam 游戏卡：复用精品游戏卡片核心（宽海报 + 名称 + 拥有者头像/拥有标签）
    function buildTgaCard(game, avatarMap, idMap) {
        const appid = Number(game.appid);
        const info = getTgaOwnedInfo(appid);
        return buildStressCardCore({
            game, appid, isOwned: info.owned, owners: info.owners, ownType: info.ownType,
            checking: false, dateCls: 'past', dateText: '',
            avatarMap, idMap,
            ownedText: info.ownType === 'self' ? '自己拥有' : '家庭拥有'
        });
    }

    // 非 Steam 平台卡：SVG 占位封面（同宽海报比例），平台名标注在封面 SVG 下方，不可点击
    function buildTgaExclusiveCard(game) {
        const type = String(game.appid);
        const card = h('div', { class: 'sfd-stress-card not-owned sfd-tga-excl' });
        const thumb = h('div', { class: 'sfd-stress-thumb' });
        const p = mountTgaExclArt(thumb, game);
        card.appendChild(thumb);
        const info = h('div', { class: 'sfd-stress-info' });
        info.appendChild(h('div', { class: 'sfd-stress-name' }, [
            h('span', { class: 'sfd-tga-nm', text: game.name, title: game.name }),
            buildTgaExclTypeTag(type, p.color)
        ]));
        info.appendChild(h('div', { class: 'sfd-stress-meta' }));
        card.appendChild(info);
        return card;
    }

    // 年度游戏殿堂冠军徽标（金冠 SVG）
    const GOTY_CROWN_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.8 7l4.7 3.4L12 4.5l4.5 5.9L21.2 7l-1.5 9.5a1.6 1.6 0 0 1-1.6 1.4H5.9a1.6 1.6 0 0 1-1.6-1.4z"/><rect x="5.2" y="19.3" width="13.6" height="1.8" rx="0.9"/></svg>';

    // 年度游戏殿堂：历年 GOTY 冠军卡片墙（竖版海报 + 金色年份徽标 + 皇冠数=当年获奖次数 + 年份标注）
    function buildTgaGotyHall(yearMap, avatarMap, idMap) {
        const block = h('div', { class: 'sfd-stress-year-block' });
        const gotyGames = [];
        yearMap.forEach((rows, yk) => {
            const g = rows.find(x => (x.awards || 'other') === 'goty');
            // 皇冠数 = 该游戏当年获奖次数（同一游戏同年多条获奖记录）
            if (g) gotyGames.push({ year: Number(yk), game: g, count: rows.filter(x => x.name === g.name).length });
        });
        gotyGames.sort((a, b) => b.year - a.year);
        if (!gotyGames.length) {
            block.appendChild(h('div', { class: 'sfd-stress-empty', text: '暂无年度游戏数据' }));
            return block;
        }
        const hero = h('div', { class: 'sfd-goty-hero' }, [
            h('span', { class: 'sfd-goty-hero-icon', html: ICONS.trophy }),
            h('div', { style: { minWidth: '0' } }, [
                h('div', { class: 'sfd-goty-hero-title', text: '年度游戏殿堂' }),
                h('div', { class: 'sfd-goty-hero-sub', text: 'TGA · GAME OF THE YEAR' })
            ]),
            h('span', { class: 'sfd-goty-hero-count', text: `${gotyGames[gotyGames.length - 1].year}–${gotyGames[0].year} · ${gotyGames.length} 届冠军` })
        ]);
        const grid = h('div', { class: 'sfd-goty-grid' });
        gotyGames.forEach(({ year, game, count }) => grid.appendChild(buildTgaGotyCell(year, game, count, avatarMap, idMap)));
        block.appendChild(hero);
        block.appendChild(grid);
        return block;
    }

    // 殿堂单卡：竖版海报（library_600x900，2:3 完整显示）+ 左上金色年份徽标 + 右上皇冠（数量=当年获奖次数）+ 底部名称/拥有状态；未拥有灰显
    function buildTgaGotyCell(year, game, count, avatarMap, idMap) {
        const isNum = typeof game.appid === 'number';
        const ow = isNum ? getTgaOwnedInfo(Number(game.appid)) : null;
        const card = h('div', {
            class: 'sfd-goty-cell' + (isNum ? (ow.owned ? '' : ' not-owned') : ' sfd-goty-excl'),
            onClick: isNum ? () => window.open(`https://store.steampowered.com/app/${game.appid}`, '_blank', 'noopener,noreferrer') : null
        });
        const poster = h('div', { class: 'sfd-goty-poster vertical' });
        if (isNum) {
            poster.appendChild(dashLoadVerticalPosterImg(h('img', { loading: 'lazy', alt: '' }), Number(game.appid)));
        } else {
            mountTgaExclArt(poster, game, true);
        }
        card.appendChild(poster);
        card.appendChild(h('div', { class: 'sfd-goty-veil' }));
        card.appendChild(h('div', { class: 'sfd-goty-year-badge', text: String(year) }));
        // 右上皇冠数量 = 当年获奖次数
        card.appendChild(h('div', { class: 'sfd-goty-crown' + (count > 1 ? ' multi' : ''), title: `当年 ${count} 项奖项`, html: GOTY_CROWN_SVG.repeat(Math.max(1, count)) }));
        const info = h('div', { class: 'sfd-goty-info' }, [h('span', { class: 'sfd-goty-name', text: game.name, title: game.name })]);
        if (!isNum) info.appendChild(buildTgaExclTypeTag(String(game.appid), (TGA_PLATFORMS[String(game.appid)] || TGA_PLATFORM_FALLBACK).color));
        if (isNum) {
            if (ow.owned && ow.owners && ow.owners.length) info.appendChild(buildOwnerAvatars(ow.owners, 5, avatarMap, idMap));
            else if (ow.owned) info.appendChild(h('span', { class: 'sfd-goty-tag', text: ow.ownType === 'self' ? '自己拥有' : '家庭拥有' }));
        }
        card.appendChild(info);
        return card;
    }

    // 金框渐变 defs 全局唯一注入：id 重复时浏览器只认首个定义，且藏于 display:none 年份块内会导致其余引用失效
    function ensureTgaFrameDefs() {
        if (document.getElementById('sfd-gold-frame-defs')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<svg id="sfd-gold-frame-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">'
            + '<defs><linearGradient id="sfdGoldFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">'
            + '<stop offset="0%" stop-color="#fde68a"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/>'
            + '</linearGradient></defs></svg>');
    }

    // 年度游戏冠军卡金色边框（渐变描边 + 四角加粗角饰，viewBox 与海报同比例 460:181；渐变见全局 defs）
    const TGA_CHAMP_FRAME_SVG = '<svg class="sfd-tga-champ-frame" viewBox="0 0 460 181" preserveAspectRatio="none">'
        + '<rect x="2.5" y="2.5" width="455" height="176" rx="10" fill="none" stroke="url(#sfdGoldFrameGrad)" stroke-width="2" vector-effect="non-scaling-stroke"/>'
        + '<path d="M2.5 34 V12.5 Q2.5 2.5 12.5 2.5 H34" fill="none" stroke="url(#sfdGoldFrameGrad)" stroke-width="4" vector-effect="non-scaling-stroke"/>'
        + '<path d="M426 2.5 H447.5 Q457.5 2.5 457.5 12.5 V34" fill="none" stroke="url(#sfdGoldFrameGrad)" stroke-width="4" vector-effect="non-scaling-stroke"/>'
        + '<path d="M457.5 147 V168.5 Q457.5 178.5 447.5 178.5 H426" fill="none" stroke="url(#sfdGoldFrameGrad)" stroke-width="4" vector-effect="non-scaling-stroke"/>'
        + '<path d="M34 178.5 H12.5 Q2.5 178.5 2.5 168.5 V147" fill="none" stroke="url(#sfdGoldFrameGrad)" stroke-width="4" vector-effect="non-scaling-stroke"/>'
        + '</svg>';

    // 年度游戏冠军卡：年份视图顶部居中独立展示（约两格宽），金色 SVG 边框 + 皇冠（数量=当年获奖次数）+ 底部奖项徽标/名称/拥有状态
    function buildTgaChampionCard(game, count, avatarMap, idMap) {
        ensureTgaFrameDefs();
        const isNum = typeof game.appid === 'number';
        const ow = isNum ? getTgaOwnedInfo(Number(game.appid)) : null;
        const card = h('div', {
            class: 'sfd-tga-champ' + (isNum ? (ow.owned ? '' : ' not-owned') : ' sfd-tga-excl'),
            onClick: isNum ? () => window.open(`https://store.steampowered.com/app/${game.appid}`, '_blank', 'noopener,noreferrer') : null
        });
        const poster = h('div', { class: 'sfd-goty-poster' });
        if (isNum) {
            poster.appendChild(dashLoadWidePosterImg(h('img', { loading: 'lazy', alt: '' }), Number(game.appid)));
        } else {
            mountTgaExclArt(poster, game);
        }
        card.appendChild(poster);
        card.appendChild(h('div', { class: 'sfd-goty-veil' }));
        // 右上皇冠数量 = 当年获奖次数
        card.appendChild(h('div', { class: 'sfd-goty-crown' + (count > 1 ? ' multi' : ''), title: `当年 ${count} 项奖项`, html: GOTY_CROWN_SVG.repeat(Math.max(1, count)) }));
        const champNoms = Array.isArray(game.nominees) ? game.nominees.map(n => n.name) : [];
        const info = h('div', { class: 'sfd-goty-info' }, [
            h('div', { class: 'sfd-tga-award-badge goty', text: '年度游戏', title: '年度游戏 · ' + game.name + (champNoms.length ? `\n当年提名：${champNoms.join('、')}` : '') }),
            h('span', { class: 'sfd-goty-name', text: game.name, title: game.name })
        ]);
        if (!isNum) info.appendChild(buildTgaExclTypeTag(String(game.appid), (TGA_PLATFORMS[String(game.appid)] || TGA_PLATFORM_FALLBACK).color));
        if (isNum) {
            if (ow.owned && ow.owners && ow.owners.length) info.appendChild(buildOwnerAvatars(ow.owners, 5, avatarMap, idMap));
            else if (ow.owned) info.appendChild(h('span', { class: 'sfd-goty-tag', text: ow.ownType === 'self' ? '自己拥有' : '家庭拥有' }));
        }
        card.appendChild(info);
        card.insertAdjacentHTML('beforeend', TGA_CHAMP_FRAME_SVG);
        return card;
    }

    // 提名弹窗左栏：获奖者信息卡——海报外展示信息：上=年份·奖项，中=纯竖版海报（描金），下=名称/获奖徽章/拥有状态
    // Steam 未拥有灰显；非 Steam 显示独占类型徽章；海报本体干净无叠加文字
    function buildTgaWinnerPoster(game, year, catLabel, avatarMap, idMap) {
        const isNum = typeof game.appid === 'number';
        const ow = isNum ? getTgaOwnedInfo(Number(game.appid)) : null;
        const poster = h('div', { class: 'sfd-tga-winner-poster sfd-tga-nom-winner' + (isNum && !ow.owned ? ' not-owned' : ''), onClick: isNum ? () => window.open(`https://store.steampowered.com/app/${game.appid}`, '_blank', 'noopener,noreferrer') : null });
        if (isNum) {
            poster.appendChild(dashLoadVerticalPosterImg(h('img', { loading: 'lazy', alt: '' }), Number(game.appid)));
        } else {
            mountTgaExclArt(poster, game, true);
        }
        // 下方信息行：获奖徽章 + 拥有状态（Steam）或独占类型徽章（非 Steam）
        const own = h('div', { class: 'sfd-tga-noms-side-own' }, [h('div', { class: 'sfd-tga-winner-badge', text: '获奖' })]);
        if (isNum) {
            if (ow.owned && ow.owners && ow.owners.length) own.appendChild(buildOwnerAvatars(ow.owners, 5, avatarMap, idMap));
            else if (ow.owned) own.appendChild(h('span', { class: 'sfd-goty-tag', text: ow.ownType === 'self' ? '自己拥有' : '家庭拥有' }));
            else own.appendChild(h('span', { class: 'sfd-goty-tag', text: '未拥有' }));
        } else {
            const type = String(game.appid);
            own.appendChild(buildTgaExclTypeTag(type, (TGA_PLATFORMS[type] || TGA_PLATFORM_FALLBACK).color));
        }
        const side = h('div', { class: 'sfd-tga-noms-side' });
        side.appendChild(h('div', { class: 'sfd-tga-noms-side-top' }, [
            h('span', { class: 'sfd-tga-noms-side-year', text: String(year) }),
            h('span', { class: 'sfd-tga-noms-side-cat', text: catLabel })
        ]));
        side.appendChild(poster);
        side.appendChild(h('div', { class: 'sfd-tga-noms-side-name', text: game.name, title: game.name }));
        side.appendChild(own);
        return side;
    }

    // 提名弹窗开关（单例）：窗口尺寸固定统一；左栏获奖者信息卡（竖版海报 + 上下信息）+ 右栏提名横版海报 2 列网格
    // 关闭按钮/遮罩空白/ESC 均可关闭
    let _tgaNomsModal = null, _tgaNomsEsc = null;
    function closeTgaNomsModal() {
        if (_tgaNomsEsc) { document.removeEventListener('keydown', _tgaNomsEsc, true); _tgaNomsEsc = null; }
        if (_tgaNomsModal) { _tgaNomsModal.remove(); _tgaNomsModal = null; }
    }
    function openTgaNomsModal(game, year, cats, avatarMap, idMap) {
        closeTgaNomsModal();
        const catLabel = cats[game.awards || 'other'] || game.awards || 'other';
        const noms = Array.isArray(game.nominees) ? game.nominees : [];
        const modal = h('div', { class: 'sfd-tga-noms-modal' });
        const win = h('div', { class: 'sfd-tga-noms-win' });
        win.appendChild(h('div', { class: 'sfd-tga-noms-head' }, [
            h('span', { class: 'sfd-tga-award-icon', html: ICONS.trophy }),
            h('span', { text: `${catLabel} · ${year}` }),
            h('span', { class: 'sfd-tga-noms-sub', text: `获奖 1 · 提名 ${noms.length} 款` }),
            h('span', { class: 'sfd-tga-noms-close', title: '关闭', html: ICONS.close, onClick: closeTgaNomsModal })
        ]));
        const body = h('div', { class: 'sfd-tga-noms-body' });
        // 左栏：获奖者信息卡（纯竖版海报，信息在海报上下空白区）
        body.appendChild(buildTgaWinnerPoster(game, year, catLabel, avatarMap, idMap));
        // 右栏：提名横版海报网格（按定义不含获奖者；同名字段兜底跳过，防获奖者混入）
        const grid = h('div', { class: 'sfd-tga-noms-grid' });
        noms.forEach(n => {
            if (n.name === game.name) return;
            const isNum = typeof n.appid === 'number';
            grid.appendChild(isNum ? buildTgaCard(n, avatarMap, idMap) : buildTgaExclusiveCard(n));
        });
        if (grid.children.length) body.appendChild(grid);
        else body.appendChild(h('div', { class: 'sfd-tga-noms-empty', text: '暂无提名数据' }));
        win.appendChild(body);
        modal.appendChild(win);
        // 关闭：遮罩空白处点击 / ESC（capture 先于页面其它快捷键处理）
        modal.addEventListener('click', ev => { if (ev.target === modal) closeTgaNomsModal(); });
        _tgaNomsEsc = ev => { if (ev.key === 'Escape') closeTgaNomsModal(); };
        document.addEventListener('keydown', _tgaNomsEsc, true);
        _tgaNomsModal = modal;
        document.body.appendChild(modal);
    }

    // TGA Tab：年份时间轴（年度游戏 → 2025→2014）→ 年度游戏冠军卡居中独立展示，其余奖项平铺一行 4 款
    function renderTgaTab() {
        const container = h('div', { style: { flex: '1', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '0' } });

        // 数据加载（IndexedDB 缓存优先 → @resource 同步兜底 → 网络异步刷新落盘）
        const _tgaRc = readRemoteJsonCache('tga');
        if (!_tgaCache && !_tgaLoadFailed) {
            _tgaCache = (_tgaRc && isRemoteJsonFresh(_tgaRc)) ? _tgaRc.data : readResourceJson('tgaData', 'TGA');
        }

        // @resource 随脚本版本固化：IndexedDB 缓存过期/缺失时后台拉取 GitHub 最新数据并回写
        if (!_tgaLoadFailed && !isRemoteJsonFresh(_tgaRc) && !isRemoteFetching('tga')) {
            markRemoteFetching('tga', true);
            if (!_tgaCache) container.appendChild(createLoadingEl('正在获取 TGA 获奖数据…', '#f59e0b', 'sfd-stress-loading'));
            gmFetchJson(TGA_JSON_URL, 20000)
                .then(data => { _tgaCache = data; _tgaLoadFailed = false; writeRemoteJsonCache('tga', data); })
                .catch(() => { if (!_tgaCache) _tgaLoadFailed = true; })
                .finally(() => { markRemoteFetching('tga', false); _gamelibPanelCache.tga = null; if (state.gamelib.activeTab === 'tga') renderGameLibraryPopup(); });
            if (!_tgaCache) return container;
        }

        if (_tgaLoadFailed && !_tgaCache) {
            container.appendChild(h('div', { class: 'sfd-stress-empty' }, [
                h('div', { text: '数据获取失败，请检查网络', style: { marginBottom: '12px' } }),
                h('button', { class: 'sfd-btn sfd-btn-primary', text: '重试', onClick: () => { _tgaLoadFailed = false; renderGameLibraryPopup(); } })
            ]));
            return container;
        }

        // 预加载个人游戏库（拥有标记；完成后仅重建当前 Tab）
        if (!state.personal.gamesCache) {
            fetchMyOwnedGames().then(r => { _personalAppIdSet = null; if (r && gamelibPopupEl && gamelibPopupEl.classList.contains('sfd-show')) { _gamelibPanelCache[state.gamelib.activeTab] = null; renderGameLibraryPopup(true); } });
        }

        const years = (_tgaCache && Array.isArray(_tgaCache.years)) ? _tgaCache.years : [];
        if (!years.length) {
            container.appendChild(h('div', { class: 'sfd-stress-empty', text: '暂无数据'}));
            return container;
        }

        const cats = (_tgaCache._meta && _tgaCache._meta.categories) || {};
        const fi = state.family.info;
        const idMap = fi && fi.steamIdtoName ? fi.steamIdtoName : {};
        const avatarMap = buildAvatarMap();

        const yearMap = new Map();
        years.forEach(y => { if (y && y.year !== undefined) yearMap.set(String(y.year), Array.isArray(y.games) ? y.games : []); });
        const yearKeys = [...yearMap.keys()].sort((a, b) => Number(b) - Number(a));

        // 时间轴最左侧插入「年度游戏」殿堂入口（金色节点，置于 2025 之前）
        const tlKeys = ['goty', ...yearKeys];
        state.gamelib.tgaYear = pickTimelineYear(tlKeys, state.gamelib.tgaYear);
        const yearBlocks = {};
        const scrollWrap = h('div', { class: 'sfd-stress-scroll' });

        // 历年年度游戏殿堂分块（按当前选中态决定显隐，并挂入滚动容器）
        const gotyBlock = buildTgaGotyHall(yearMap, avatarMap, idMap);
        gotyBlock.style.display = state.gamelib.tgaYear === 'goty' ? '' : 'none';
        scrollWrap.appendChild(gotyBlock);
        yearBlocks.goty = gotyBlock;

        yearKeys.forEach(yk => {
            const block = h('div', { class: 'sfd-stress-year-block', style: { display: yk === state.gamelib.tgaYear ? '' : 'none' } });
            const rows = yearMap.get(yk);
            let ownedN = 0;
            // 年度游戏获奖者单独成卡：顶部居中华丽展示（金色 SVG 边框），不占用下方 4 列网格
            const gotyRow = rows.find(g => (g.awards || 'other') === 'goty');
            if (gotyRow) {
                if (typeof gotyRow.appid === 'number' && getTgaOwnedInfo(Number(gotyRow.appid)).owned) ownedN++;
                const champRows = rows.filter(x => x.name === gotyRow.name);
                const champWrap = h('div', { class: 'sfd-tga-champ-wrap' });
                // 冠军卡左右两侧：该游戏当年全部奖项荣誉目录（金色奖项目录左右对称分布）
                const honorsL = h('div', { class: 'sfd-tga-champ-honors left' });
                const honorsR = h('div', { class: 'sfd-tga-champ-honors right' });
                champRows.forEach((x, i) => {
                    const label = cats[x.awards || 'other'] || x.awards || 'other';
                    (i % 2 === 0 ? honorsL : honorsR).appendChild(h('div', { class: 'sfd-tga-honor-item', text: label, title: label }));
                });
                if (!honorsL.children.length) honorsL.style.visibility = 'hidden';
                if (!honorsR.children.length) honorsR.style.visibility = 'hidden';
                champWrap.appendChild(honorsL);
                champWrap.appendChild(buildTgaChampionCard(gotyRow, champRows.length, avatarMap, idMap));
                champWrap.appendChild(honorsR);
                // 冠军卡「年度游戏」徽标同样可点击：打开 GOTY 当年提名弹窗（阻止冒泡避免触发开商店页）
                const gotyBadge = champWrap.querySelector('.sfd-tga-award-badge.goty');
                if (gotyBadge) gotyBadge.addEventListener('click', ev => { ev.stopPropagation(); openTgaNomsModal(gotyRow, yk, cats, avatarMap, idMap); });
                block.appendChild(champWrap);
            }
            const rest = gotyRow ? rows.filter(g => g !== gotyRow) : rows;
            // 其余获奖游戏平铺：一行 4 款一眼览尽，奖项名以徽标标注在卡片信息行最左
            const grid = h('div', { class: 'sfd-tga-grid' });
            rest.forEach(g => {
                const cat = g.awards || 'other';
                const isNum = typeof g.appid === 'number';
                const card = isNum ? buildTgaCard(g, avatarMap, idMap) : buildTgaExclusiveCard(g);
                if (isNum && getTgaOwnedInfo(Number(g.appid)).owned) ownedN++;
                const catLabel = cats[cat] || cat;
                // 点击奖项徽标：打开当年提名弹窗（悬停 tooltip 仍保留提名速览）
                const noms = Array.isArray(g.nominees) ? g.nominees.map(n => n.name) : [];
                const tip = `${catLabel} · ${g.name}` + (noms.length ? `\n当年提名：${noms.join('、')}` : '');
                const badge = h('div', { class: 'sfd-tga-award-badge' + (cat === 'goty' ? ' goty' : ''), text: catLabel, title: tip, onClick: ev => { ev.stopPropagation(); openTgaNomsModal(g, yk, cats, avatarMap, idMap); } });
                const metaEl = card.querySelector('.sfd-stress-meta');
                if (metaEl) metaEl.insertBefore(badge, metaEl.firstChild);
                grid.appendChild(card);
            });
            const head = h('div', { class: 'sfd-tga-award-head' }, [
                h('span', { class: 'sfd-tga-award-icon', html: ICONS.trophy }),
                h('span', { class: 'sfd-tga-award-name', text: `${yk} 年全部奖项` }),
                h('span', { class: 'sfd-tga-award-count', text: ownedN ? `${rows.length} 项 · 已拥有 ${ownedN}` : `${rows.length} 项` })
            ]);
            block.appendChild(head);
            block.appendChild(grid);
            scrollWrap.appendChild(block);
            yearBlocks[yk] = block;
        });

        container.appendChild(buildYearTimeline(tlKeys, yearBlocks, () => state.gamelib.tgaYear, (k) => { state.gamelib.tgaYear = k; }));
        container.appendChild(scrollWrap);
        return container;
    }

    /* ================================================================
     *  PART 8 · 个人游戏库浮窗（主入口 / 通用网格 / 各标签页）
     * ================================================================ */

    // ==================== 个人游戏库浮窗（主入口） ====================
    function showPersonalLibrary() {
        // 如果已存在浮窗且仍挂在文档中，直接显示；
        // 节点已被外部移除（isConnected 为 false）时必须走重建路径，否则操作游离节点 + popupEl 非空 → 入口永久失效
        if (state.personal.popupEl && state.personal.popupEl.isConnected) {
            state.personal.popupEl.classList.add('sfd-show');
            return;
        }
        state.personal.popupEl = null;

        // 创建浮窗
        const modal = createModal({
            id: 'sfd-pl-popup',
            cls: 'sfd-pl-popup',
            noOutsideClick: true,
            headerCls: 'sfd-pl-header',
            persistent: true,
            headerContent: h('div', { class: 'sfd-pl-head-main' }, [
                h('h3', { html: `${ICONS.package} 我的游戏库` }),
                h('div', { class: 'sfd-pl-tabs-slot', id: 'sfd-pl-tabs-slot' })
            ]),
            headerActions: [
                h('span', { class: 'sfd-dash-updated', id: 'sfd-pl-updated', text: '' }),
                createRefreshBtn(() => { refreshPersonalLibraryWithProgress(); }, '刷新数据', 'sfd-header-btn')
            ],
            showProgress: true,
            progressId: 'sfd-pl-progress',
            progressBarId: 'sfd-pl-progress-bar',
            contentId: 'sfd-pl-content',
            bodyCls: 'sfd-pl-content',
            exclusions: ['.sfd-trigger-library', '.sfd-panel', '.sfd-modal', '#sfd-compare-popup', '#sfd-member-games-popup', '#sfd-month-games-popup', '#sfd-my90-games-popup', '#sfd-member90-games-popup', '#sfd-family-popup', '#sfd-gamelib-popup'],
            scrollSelector: '.sfd-pl-content, .sfd-pl-scroll'
        });
        state.personal.popupEl = modal.overlay;

        state.personal.popupEl.classList.add('sfd-show');

        // 初始渲染
        state.personal.activeTab = 'all';
        renderPersonalLibrary();
    }

    // 清空我的游戏库全部缓存与派生状态（手动刷新共用）
    function resetPersonalCacheState() {
        state.personal.gamesCache = null; state.personal.recentCache = null; state.personal.licenseHistoryCache = null; state.personal.delistedCache = null; state.personal.licenseMap = null; state.personal.coOwnedCount = 0; state.personal.licenseVerifiedCount = 0; state.personal.licenseMismatchCount = 0; state.personal.licenseCorrectedCount = 0; state.personal.activeTab = 'all'; _personalAppIdSet = null;
        // 同时丢弃在途请求句柄，否则刷新会立刻命中上一次未完成的 Promise 并写入陈旧数据（时间戳被伪造成当前）
        invalidateCache('personal.gamesCache'); invalidateCache('personal.recentCache'); invalidateCache('personal.licenseHistoryCache'); invalidateCache('personal.delistedCache');
        _dbDelete('sfd_library_history_cache'); _dbDelete('sfd_my_games_cache'); _dbDelete('sfd_my_recent_cache'); _dbDelete('sfd_my_delisted_cache');
    }

    // 刷新个人游戏库数据（带进度条）
    async function refreshPersonalLibraryWithProgress() {
        const progEl = document.getElementById('sfd-pl-progress');
        const barEl = document.getElementById('sfd-pl-progress-bar');
        if (!progEl || !barEl) {
            resetPersonalCacheState();
            renderPersonalLibrary(); return;
        }
        const setBar = (pct, cls) => { barEl.className = 'sfd-family-progress-bar' + (cls ? ' ' + cls : ''); barEl.style.width = pct + '%'; };
        progEl.classList.add('active');
        setBar(10, '');
        resetPersonalCacheState();
        setBar(30, '');
        try {
            await fetchMyOwnedGames();
            setBar(60, '');
            if (state.personal.gamesCache) { try { await fetchMyRecentGames(); } catch (e) {} }
            setBar(80, '');
            try { await fetchMyLibraryHistory(); } catch (e) {}
            setBar(95, '');
            try { await fetchMyDelisted(); } catch (e) {}
            setBar(100, 'done');
        } catch (e) {
            setBar(100, 'err');
        }
        setTimeout(() => { progEl.classList.remove('active'); setBar(0, ''); }, 800);
        renderPersonalLibrary();
    }

    // 渲染个人游戏库浮窗主体
    function renderPersonalLibrary() {
        if (!state.personal.popupEl) return;
        // 更新数据时间显示：显示缓存时间戳（缓存命中时数据并非刚请求，不能显示当前时间）
        const updatedEl = document.getElementById('sfd-pl-updated');
        if (updatedEl) {
            const entry = _dbGet('sfd_my_games_cache', null);
            updatedEl.textContent = entry && entry._ts
                ? ('更新于 ') + new Date(entry._ts).toLocaleString(locale, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
                : '';
        }
        const content = state.personal.popupEl.querySelector('#sfd-pl-content');
        content.innerHTML = '';

        const apiKey = storage.getApiKey();
        if (!apiKey) {
            content.appendChild(h('div', { class: 'sfd-pl-empty', style: { textAlign: 'center', padding: '40px 20px' } }, [
                h('div', { style: { fontSize: '32px', marginBottom: '8px' }, text: '🔑' }),
                h('div', { text: '请先在设置中配置 Steam API Key' }),
                h('a', { href: 'https://steamcommunity.com/dev/apikey', target: '_blank', style: { color: '#a78bfa', fontSize: '11px', marginTop: '6px', display: 'inline-block' }, text: 'steamcommunity.com/dev/apikey' })
            ]));
            return;
        }

        // 缓存快路径：24小时TTL内有缓存 → 不显示loading/进度条，直接渲染（不发网络请求）
        const cacheEntry = _dbGet('sfd_my_games_cache', null);
        if (state.personal.gamesCache || (cacheEntry && Date.now() - (cacheEntry._ts || 0) < MY_LIBRARY_TTL)) {
            fetchMyOwnedGames().then(async data => {
                if (!data || !document.getElementById('sfd-pl-content')) return;
                renderPersonalLibraryLoaded(data, null, null);
            });
            return;
        }

        // 缓存缺失/过期：显示loading与进度条，走网络获取
        content.replaceChildren(createLoadingEl('正在加载游戏库数据…', '#a78bfa', 'sfd-pl-loading'));
        const progEl = document.getElementById('sfd-pl-progress');
        const barEl = document.getElementById('sfd-pl-progress-bar');
        const setBar = (pct, cls) => { if (barEl) { barEl.className = 'sfd-family-progress-bar' + (cls ? ' ' + cls : ''); barEl.style.width = pct + '%'; } };
        if (progEl) progEl.classList.add('active');
        setBar(10, '');

        fetchMyOwnedGames().then(async data => {
            if (!content.isConnected) return; // 弹窗已关闭，中止回调
            renderPersonalLibraryLoaded(data, progEl, setBar);
        });
    }

    // 数据就绪后的统一渲染（data为null显示错误提示；progEl/setBar可选——缓存快路径无进度条）
    async function renderPersonalLibraryLoaded(data, progEl, setBar) {
        const content = document.getElementById('sfd-pl-content');
        if (!content || !content.isConnected) return;
        if (!data) {
            if (progEl) { setBar(100, 'err'); setTimeout(() => { progEl.classList.remove('active'); setBar(0, ''); }, 1500); }
            content.innerHTML = '';
            content.appendChild(h('div', { class: 'sfd-pl-empty', style: { textAlign: 'center', padding: '40px 20px' } }, [
                h('div', { style: { fontSize: '32px', marginBottom: '8px' }, text: '⚠️' }),
                h('div', { text: '加载失败，请检查隐私设置或 API Key' })
            ]));
            return;
        }
        if (setBar) setBar(40, '');

        // 预热最近游玩缓存（总览页"近2周"指标依赖 state.personal.recentCache）
        try { await fetchMyRecentGames(); } catch (e) {}
        if (setBar) setBar(70, '');
            const unplayedCount = data.games.filter(g => g.playtime_forever === 0).length;
            const totalHours = (data.totalMinutes / 60).toFixed(1);
            const playedCount = data.total - unplayedCount;

            const allGames = (data.games || []).slice();
            allGames.sort((a, b) => b.appid - a.appid);
            const unplayed = allGames.filter(g => g.playtime_forever === 0);
            const played = allGames.filter(g => g.playtime_forever > 0).sort((a, b) => b.playtime_forever - a.playtime_forever);
            state.personal._allGames = allGames;
            state.personal._played = played;
            state.personal._unplayed = unplayed;
            state.personal._totalHours = totalHours;

            const tabs = h('div', { class: 'sfd-pl-tabs', id: 'sfd-pl-tabs' }, [
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'all' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'all'; renderPersonalLibraryTab(); } }, [h('span', { text: `${'全部游戏'} (${data.total})` })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'played' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'played'; renderPersonalLibraryTab(); } }, [h('span', { text: `${'已玩'} (${playedCount})` })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'unplayed' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'unplayed'; renderPersonalLibraryTab(); } }, [h('span', { text: `${'未玩'} (${unplayedCount})` })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'recent' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'recent'; renderPersonalLibraryTab(); } }, [h('span', { text: '最近游玩' })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'playtime' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'playtime'; renderPersonalLibraryTab(); } }, [h('span', { text: '游玩时长' })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'activity' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'activity'; renderPersonalLibraryTab(); } }, [h('span', { text: '入库动态' })]),
                h('button', { class: `sfd-pl-tab ${state.personal.activeTab === 'delisted' ? 'active' : ''}`, onClick: () => { state.personal.activeTab = 'delisted'; renderPersonalLibraryTab(); } }, [h('span', { text: '绝版收藏' })]),
            ]);

            content.innerHTML = '';
            // 标签栏位于标题栏（headerContent 中的 slot）
            const tabsSlot = document.getElementById('sfd-pl-tabs-slot');
            if (tabsSlot) { tabsSlot.innerHTML = ''; tabsSlot.appendChild(tabs); }

            // 标签页内容容器
            const tabContent = h('div', { class: 'sfd-pl-scroll', id: 'sfd-pl-tab-content' });
            content.appendChild(tabContent);

        if (setBar) { setBar(100, 'done'); setTimeout(() => { if (progEl) { progEl.classList.remove('active'); setBar(0, ''); } }, 800); }
        const updEl = document.getElementById('sfd-pl-updated');
        const freshEntry = _dbGet('sfd_my_games_cache', null);
        if (updEl && freshEntry && freshEntry._ts) {
            updEl.textContent = ('更新于 ') + new Date(freshEntry._ts).toLocaleString(locale, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
        }
        renderPersonalLibraryTab();
    }

    function renderPersonalLibraryTab() {
        const container = document.getElementById('sfd-pl-tab-content');
        if (!container) return;
        const tabOrder = ['all', 'played', 'unplayed', 'recent', 'playtime', 'activity', 'delisted'];
        const tabs = document.querySelectorAll('#sfd-pl-tabs .sfd-pl-tab');
        tabs.forEach((tab, index) => {
            const key = tabOrder[index];
            if (state.personal.activeTab === key) tab.classList.add('active');
            else tab.classList.remove('active');
        });
        container.innerHTML = '';
        container.style.cssText = '';
        // 渲染序号：标签容器在弹窗生命周期内持久存在（isConnected 恒真），
        // 切换标签时递增使旧标签的在途异步回调失效，防止旧数据写入新标签
        state.personal.tabSeq++;

        if (state.personal.activeTab === 'all') {
            renderPLAllGamesTab(container);
        } else if (state.personal.activeTab === 'played') {
            renderPLPlayedTab(container);
        } else if (state.personal.activeTab === 'unplayed') {
            renderPLUnplayedTab(container);
        } else if (state.personal.activeTab === 'recent') {
            renderPLRecentTab(container);
        } else if (state.personal.activeTab === 'playtime') {
            renderPLPlaytimeTab(container);
        } else if (state.personal.activeTab === 'activity') {
            renderPLActivityTab(container);
        } else if (state.personal.activeTab === 'delisted') {
            renderPLDelistedTab(container);
        }
    }

    // ===== 通用游戏网格渲染（复用好友对比窗口布局） =====
    const PL_PAGE_SIZE = 25;
    const _plPageVars = { all: 1, played: 1, unplayed: 1 };

    function buildPLGameGrid(container, games, key) {
        const pageVar = _plPageVars[key];
        const totalPages = Math.ceil(games.length / PL_PAGE_SIZE);
        if (pageVar > totalPages) _plPageVars[key] = totalPages || 1;
        const start = (_plPageVars[key] - 1) * PL_PAGE_SIZE;
        const pageItems = games.slice(start, start + PL_PAGE_SIZE);

        const listScroll = h('div', { class: 'sfd-family-scroll', style: { overflow: 'hidden', display: 'flex', flexDirection: 'column' } });
        const headerArea = h('div', { style: { flexShrink: '0' } });
        const scrollArea = h('div', { style: STYLE_FILL_SCROLL });
        const pagiArea = h('div', { style: STYLE_FOOT_RIGHT });
        listScroll.appendChild(headerArea);
        listScroll.appendChild(scrollArea);
        listScroll.appendChild(pagiArea);

        // 游戏网格
        const grid = h('div', { class: 'sfd-pl-recent-grid' });
        if (games.length === 0) {
            grid.appendChild(h('div', { class: 'sfd-pl-empty', text: '无游戏'}));
        } else {
            pageItems.forEach((game) => {
                const isPlayed = game.playtime_forever > 0;
                const grey = isPlayed ? '' : 'opacity:0.5;filter:grayscale(60%);';
                const nameEl = h('a', {
                    class: 'sfd-pl-recent-name',
                    href: 'https://store.steampowered.com/app/' + game.appid,
                    target: '_blank',
                    text: game.name,
                    style: grey
                });
                loadGameZhName(nameEl, game.appid, game.name);
                const cardWrapper = h('div', { class: 'sfd-pl-recent-card sfd-fam-dyn-card', style: 'position:relative' });
                // 宽比例海报：上/左/右贴边（467x181 header 加载链），时长徽章叠加在海报左上角
                const thumb = buildWidePosterThumb(game.appid, { onclick: function() { openStorePage(game.appid); }, style: grey });
                if (isPlayed && game.playtime_forever > 0) {
                    thumb.appendChild(h('div', { style: { position: 'absolute', top: '4px', left: '4px', background: 'rgba(0,0,0,0.75)', color: '#34d399', fontSize: '10px', fontWeight: '700', padding: '1px 6px', borderRadius: '4px', pointerEvents: 'none', zIndex: '99' }, text: playtimeHoursLabel(game.playtime_forever) }));
                }
                cardWrapper.appendChild(thumb);
                cardWrapper.appendChild(h('div', { class: 'sfd-pl-recent-info' }, [nameEl]));
                grid.appendChild(cardWrapper);
            });
        }
        scrollArea.appendChild(grid);

        // 分页
        if (totalPages > 1) {
            const pagi = createPagination(_plPageVars[key], totalPages, function(newPage) {
                _plPageVars[key] = newPage;
                container.innerHTML = '';
                buildPLGameGrid(container, games, key);
            });
            mountPagi(pagi, pagiArea);
        }

        container.appendChild(listScroll);
    }

    // ===== 全部游戏标签页 =====
    function renderPLAllGamesTab(container) {
        _plPageVars.all = 1;
        buildPLGameGrid(container, state.personal._allGames || [], 'all');
    }

    // ===== 已玩标签页 =====
    function renderPLPlayedTab(container) {
        _plPageVars.played = 1;
        buildPLGameGrid(container, state.personal._played || [], 'played');
    }

    // ===== 未玩标签页 =====
    function renderPLUnplayedTab(container) {
        _plPageVars.unplayed = 1;
        buildPLGameGrid(container, state.personal._unplayed || [], 'unplayed');
    }

    // ===== 最近游玩标签页 =====
    function renderPLRecentTab(container) {
        const data = state.personal.gamesCache;
        if (!data) { container.replaceChildren(h('div', { class: 'sfd-pl-empty', text: '暂无数据' })); return; }

        // 标签页本身即"最近游玩"，直接渲染内容（不再套一层带标题的边框卡片）
        const renderRecent = function(recentGames) {
            container.innerHTML = '';
            if (!recentGames || recentGames.length === 0) {
                container.appendChild(h('div', { class: 'sfd-pl-empty', text: '最近 2 周未游玩任何游戏' }));
            } else {
                const grid = h('div', { class: 'sfd-pl-recent-grid' });
                const total2w = recentGames.reduce(function(s, g) { return s + (g.playtime_2weeks || 0); }, 0);
                recentGames.forEach(function(game) { grid.appendChild(buildRecentGameCard(game, total2w)); });
                container.appendChild(grid);
            }
        };
        if (state.personal.recentCache) {
            renderRecent(state.personal.recentCache);
        } else {
            const seq = state.personal.tabSeq;
            container.appendChild(createLoadingEl('正在加载游戏库数据…', '#a78bfa', 'sfd-pl-loading', { padding: '20px' }));
            fetchMyRecentGames().then(r => {
                if (!container.isConnected || seq !== state.personal.tabSeq) return;
                // null 表示获取失败（withCache 不缓存 null），与"最近没玩游戏"区分
                if (r === null) {
                    container.innerHTML = '';
                    container.appendChild(h('div', { class: 'sfd-pl-empty', text: '加载失败，请检查隐私设置或 API Key' }));
                    return;
                }
                renderRecent(r);
            });
        }
    }

    // ===== 游玩时长标签页 =====
    function renderPLPlaytimeTab(container) {
        const data = state.personal.gamesCache;
        if (!data) { container.replaceChildren(h('div', { class: 'sfd-pl-empty', text: '暂无数据' })); return; }

        const totalH = state.personal._totalHours || '0';
        const games = data.games || [];
        const maxGame = games.reduce((m, g) => g.playtime_forever > (m.playtime_forever || 0) ? g : m, {});
        const maxH = maxGame.playtime_forever ? (maxGame.playtime_forever / 60).toFixed(1) : '0';
        const recent2w = state.personal.recentCache ? state.personal.recentCache.reduce((s, g) => s + (g.playtime_2weeks || 0), 0) : 0;
        const recent2wH = (recent2w / 60).toFixed(1);
        const playedCount = games.filter(g => g.playtime_forever > 0).length;
        const medianH = games.length > 0 ? (function() { const p = [...games].sort((a,b) => a.playtime_forever - b.playtime_forever); const mid = Math.floor(p.length / 2); return p.length % 2 ? (p[mid].playtime_forever / 60).toFixed(1) : ((p[mid-1].playtime_forever + p[mid].playtime_forever) / 120).toFixed(1); })() : '0';
        const playRate = data.total > 0 ? (playedCount / data.total * 100).toFixed(1) : '0';

        const kpiRow = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: '8px', marginBottom: '12px' } }, [
            createMetricCard({ value: totalH, label: '总时长(h)', accent: '#34d399' }),
            createMetricCard({ value: recent2wH, label: '近2周(h)', accent: '#60a5fa' }),
            createMetricCard({ value: maxH, label: `${'最长单游'} ${maxGame.name ? '(' + maxGame.name.slice(0,6) + ')' : ''}`, accent: '#f59e0b' }),
            createMetricCard({ value: (data.total > 0 ? (data.totalMinutes / 60 / data.total).toFixed(1) : '0'), label: '平均时长(h)', accent: '#a78bfa' }),
            createMetricCard({ value: medianH, label: '中位数(h)', accent: '#f87171' }),
            createMetricCard({ value: playRate + '%', label: `${'游玩率'} (${playedCount}/${data.total})`, accent: '#c084fc' }),
        ]);
        container.appendChild(kpiRow);

        const distData = calcPlaytimeDist(data.games);
        const distSection = h('div', { class: 'sfd-pl-section' }, [
            h('div', { class: 'sfd-pl-section-title', html: `${ICONS.barChart} 时长分布` })
        ]);
        distSection.appendChild(renderPlaytimeBar(distData, data.total));
        container.appendChild(distSection);

        const sorted = [...data.games].sort((a, b) => b.playtime_forever - a.playtime_forever);
        const top20 = sorted.slice(0, 20);
        const maxPlaytime = top20.length > 0 ? top20[0].playtime_forever : 1;

        const topSection = h('div', { class: 'sfd-pl-section' }, [
            h('div', { class: 'sfd-pl-section-title', html: `${ICONS.trending} 游玩时长 Top 20` })
        ]);
        if (top20.length === 0) {
            topSection.appendChild(h('div', { class: 'sfd-pl-empty', text: '暂无数据' }));
        } else {
            const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '5px' } });
            top20.forEach((game, i) => { grid.appendChild(buildPlaytimeGameItem(game, i, maxPlaytime)); });
            topSection.appendChild(grid);
        }
        container.appendChild(topSection);
    }

    // ===== 入库动态标签页 =====
    // 入库动态：家庭共享影响检测——标记共拥游戏，交叉验证个人许可页日期
    function renderPLActivityTab(container) {
        const PAGE_SIZE = 30;
        const timeOfDay = (ms) => {
            if (!ms) return '';
            const d = new Date(ms);
            return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
        };
        const fmtLicenseDate = (ts) => {
            if (!ts) return '';
            const d = new Date(ts);
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        };
        const renderContent = (allItems) => {
            // 获取失败（无家庭组/请求出错）返回 null：给出错误提示而不是解引用崩溃成白屏
            if (!allItems) {
                container.replaceChildren(h('div', { class: 'sfd-pl-empty', text: '加载失败，请检查隐私设置或 API Key' }));
                return;
            }
            container.innerHTML = '';
            container.style.overflow = 'hidden';
            container.style.display = 'flex';
            container.style.flexDirection = 'column';

            const coOwnedCount = allItems.filter(it => it.coOwned).length;

            // ===== 顶部工具栏：筛选卡片 + 搜索 =====
            const soloCount = allItems.length - coOwnedCount;
            const topBar = h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px', flexShrink: '0', alignItems: 'center' } });
            container.appendChild(topBar);
            const filterCardEls = [];
            const makeFilterCard = (key, value, label, accent) => {
                const card = createMetricCard({ value: String(value), label, accent, layout: 'compact', active: state.personal.activityFilter === key, onClick: () => { state.personal.activityFilter = key; state.personal.activityPage = 1; filterCardEls.forEach(c => c.classList.toggle('active', c._filterKey === key)); renderList(); } });
                card._filterKey = key;
                filterCardEls.push(card);
                topBar.appendChild(card);
            };
            makeFilterCard('all', allItems.length, '入库总数', '#a78bfa');
            if (coOwnedCount > 0) {
                makeFilterCard('coOwned', coOwnedCount, '仅共享', '#fbbf24');
                makeFilterCard('solo', soloCount, '仅个人', '#34d399');
            }

            const searchInput = h('input', { type: 'text', class: 'sfd-input', placeholder: '搜索游戏名称...', value: state.personal.activitySearch, style: { flex: '1', boxSizing: 'border-box', minWidth: '0' }, onInput: (e) => { state.personal.activitySearch = e.target.value; state.personal.activityPage = 1; renderList(); } });
            topBar.appendChild(searchInput);
            const scrollArea = h('div', { style: STYLE_FILL_SCROLL });
            container.appendChild(scrollArea);
            const paginationWrap = h('div', { style: STYLE_FOOT_RIGHT });
            container.appendChild(paginationWrap);

            const renderList = () => {
                scrollArea.innerHTML = '';
                paginationWrap.innerHTML = '';
                const q = (state.personal.activitySearch || '').trim().toLowerCase();
                let items = (allItems || []).filter(it => !q || (it.name || '').toLowerCase().includes(q));
                // 应用筛选
                if (state.personal.activityFilter === 'coOwned') items = items.filter(it => it.coOwned);
                else if (state.personal.activityFilter === 'solo') items = items.filter(it => !it.coOwned);
                if (items.length === 0) {
                    scrollArea.appendChild(h('div', { class: 'sfd-pl-empty', text: '未获取到入库记录' }));
                    return;
                }
                const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
                if (state.personal.activityPage > totalPages) state.personal.activityPage = totalPages;
                if (state.personal.activityPage < 1) state.personal.activityPage = 1;
                const start = (state.personal.activityPage - 1) * PAGE_SIZE;
                const pageItems = items.slice(start, start + PAGE_SIZE);
                const list = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '8px' } });
                let curDate = null;
                pageItems.forEach(it => {
                    const dateKey = it.dateStr || ('未知日期');
                    if (dateKey !== curDate) {
                        curDate = dateKey;
                        list.appendChild(h('div', { class: 'sfd-pl-timeline-divider', style: { gridColumn: '1 / -1' } }, [
                            h('div', { class: 'sfd-pl-timeline-line' }),
                            h('span', { class: 'sfd-pl-timeline-date', text: dateKey }),
                            h('div', { class: 'sfd-pl-timeline-line' })
                        ]));
                    }
                    // 构建角标
                    const infoBadges = [];
                    let posterBadge = null;
                    const posterBadgeStyle = { position: 'absolute', top: '4px', left: '4px', zIndex: '5', textShadow: '0 1px 3px rgba(0,0,0,0.8)', pointerEvents: 'none' };
                    if (it.coOwned) {
                        posterBadge = h('span', { class: 'sfd-pl-coowned-badge', title: '该游戏被多名家庭成员拥有，入库时间可能为他人获取时间', style: posterBadgeStyle, text: `👥 ${it.ownerCount}${'人共拥'}` });
                        if (it.dateMismatch) {
                            infoBadges.push(h('span', { class: 'sfd-pl-mismatch-badge', text: `⚠ 日期不一致` }));
                        }
                    } else {
                        posterBadge = h('span', { class: 'sfd-pl-solo-badge', style: posterBadgeStyle, text: `✓ 仅个人` });
                    }
                    // 构建元信息行：显示修正后的入库时间（个人许可页时间）
                    const metaChildren = [
                        h('span', { style: { color: '#94a3b8' }, text: timeOfDay(it.ts) })
                    ];
                    // 共拥游戏：显示家庭组原始时间（被刷新的）作为参考
                    if (it.coOwned && it.familyTs) {
                        metaChildren.push(h('span', { style: { color: '#ef4444', fontSize: '9px', fontWeight: '600', textDecoration: 'line-through' }, title: '家庭组API返回的时间（已被修正）', text: `⊘ ${fmtLicenseDate(it.familyTs)}` }));
                        metaChildren.push(h('span', { style: { color: '#34d399', fontSize: '9px', fontWeight: '600' }, text: `→ 个人许可: ${fmtLicenseDate(it.ts)}` }));
                    } else if (it.coOwned && it.licenseTs) {
                        metaChildren.push(h('span', { style: { color: it.dateMismatch ? '#ef4444' : '#34d399', fontSize: '9px', fontWeight: '600' }, text: `个人许可: ${fmtLicenseDate(it.licenseTs)}` }));
                    } else if (it.coOwned) {
                        // 共拥但许可页未验证（部分数据/验证失败）：不能与"已验证一致"使用相同的绿勾，避免误导
                        metaChildren.push(h('span', { style: { color: '#94a3b8', fontSize: '9px' }, text: '待验证'}));
                    } else {
                        metaChildren.push(h('span', { style: { color: '#34d399', fontWeight: '700' }, text: '✓' }));
                    }
                    list.appendChild(h('div', { class: 'sfd-pl-recent-card sfd-fam-dyn-card', style: { position: 'relative', ...(it.coOwned ? { borderColor: 'rgba(245,158,11,0.2)' } : {}) } }, [
                        (() => {
                            // 宽比例海报：上/左/右贴边（467x181 header 加载链），共拥/仅个人徽章落在海报左上角
                            return buildWidePosterThumb(it.appid);
                        })(),
                        posterBadge,
                        h('div', { class: 'sfd-pl-recent-info' }, [
                            ...(infoBadges.length > 0 ? [h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, infoBadges)] : []),
                            (() => { const el = h('a', { class: 'sfd-pl-recent-name', href: `https://store.steampowered.com/app/${it.appid}`, target: '_blank', rel: 'noopener noreferrer', text: it.name, onClick: (e) => { e.preventDefault(); e.stopPropagation(); openStorePage(it.appid); } }); loadGameZhName(el, it.appid, it.name); return el; })(),
                            h('div', { class: 'sfd-pl-recent-meta', style: { justifyContent: 'space-between' } }, metaChildren)
                        ])
                    ]));
                });
                scrollArea.appendChild(list);
                if (totalPages > 1) {
                    const pagi = createPagination(state.personal.activityPage, totalPages, (p) => { state.personal.activityPage = p; renderList(); });
                    paginationWrap.appendChild(pagi);
                }
            };
            renderList();

            // ===== 异步交叉验证（仅当有共拥游戏且尚未验证时） =====
            if (coOwnedCount > 0 && !state.personal.licenseMap) {
                // 不因 licenseMapLoading 而跳过：fetchPersonalLicenses 内部会等待在途请求，
                // 完成后按 seq 重渲染，"待验证"角标及时更新
                const seq = state.personal.tabSeq;
                crossVerifyLicenses().then(() => {
                    // 容器仍存活且未切换标签才重渲染
                    if (container.isConnected && seq === state.personal.tabSeq) renderList();
                });
            }
        };
        if (state.personal.licenseHistoryCache) {
            renderContent(state.personal.licenseHistoryCache);
        } else {
            const seq = state.personal.tabSeq;
            container.appendChild(createLoadingEl('正在获取入库历史…', '#a78bfa', 'sfd-pl-loading', { padding: '30px' }));
            fetchMyLibraryHistory().then(d => {
                if (!container.isConnected || seq !== state.personal.tabSeq) return;
                renderContent(d); // null 时由 renderContent 内部渲染错误提示
            });
        }
    }

    // ===== 绝版收藏标签页 =====
    function renderPLDelistedTab(container) {
        const renderContent = (data) => {
            // 获取失败（库私密/网络错误）返回 null：显示错误提示而不是解引用崩溃
            if (!data || !data.owned) {
                container.replaceChildren(h('div', { class: 'sfd-pl-empty', text: '加载失败，请检查隐私设置或 API Key' }));
                return;
            }
            container.innerHTML = '';
            container.style.overflow = 'hidden';
            container.style.display = 'flex';
            container.style.flexDirection = 'column';

            const ownedIds = new Set(data.owned.map(g => g.appid));
            const allApps = data.allApps || [];
            const missingApps = allApps.filter(g => !ownedIds.has(g.appid));
            const scopeBase = state.personal.delistedScope === 'all' ? allApps :
                              state.personal.delistedScope === 'missing' ? missingApps : data.owned;
            const rerender = () => renderPLDelistedTab(container);
            const cardsRow = makeDelistedCardsRow({
                total: data.total, ownedCount: data.owned.length, missingCount: missingApps.length,
                scopeBase, scope: state.personal.delistedScope, typeFilter: state.personal.delistedTypeFilter,
                labels: ['绝版总数', '已拥有', '未拥有'],
                onScope: (s) => { state.personal.delistedScope = s; state.personal.delistedTypeFilter = 'all'; state.personal.delistedPage = 1; rerender(); },
                onType: (k) => { state.personal.delistedTypeFilter = state.personal.delistedTypeFilter === k ? 'all' : k; state.personal.delistedPage = 1; rerender(); }
            });
            container.appendChild(cardsRow);

            if (scopeBase.length === 0) {
                container.appendChild(h('div', { class: 'sfd-pl-empty', text: '暂无数据' }));
                return;
            }

            let filtered = scopeBase;
            if (state.personal.delistedTypeFilter !== 'all') {
                filtered = filtered.filter(g => g.delistedType === state.personal.delistedTypeFilter);
            }
            const totalPages = Math.max(1, Math.ceil(filtered.length / state.personal.delistedPageSize));
            if (state.personal.delistedPage > totalPages) state.personal.delistedPage = totalPages;
            const start = (state.personal.delistedPage - 1) * state.personal.delistedPageSize;
            const pageItems = filtered.slice(start, start + state.personal.delistedPageSize);

            const scrollArea = h('div', { style: STYLE_FILL_SCROLL });
            const list = h('div', { class: 'sfd-pl-recent-grid' });
            pageItems.forEach(game => {
                list.appendChild(makeDelistedCard(game, ownedIds.has(game.appid), [
                    ownedIds.has(game.appid) && game.playtime_forever > 0 ? h('span', { text: DateUtils.durationShort(game.playtime_forever) }) : null,
                    game.delistedDate ? h('span', { text: game.delistedDate }) : null
                ]));
            });
            scrollArea.appendChild(list);
            container.appendChild(scrollArea);

            const paginationWrap = h('div', { style: STYLE_FOOT_RIGHT });
            if (totalPages > 1) {
                const pagi = createPagination(state.personal.delistedPage, totalPages, (newPage) => { state.personal.delistedPage = newPage; renderPLDelistedTab(container); });
                pagi.classList.add('sfd-pagination');
                pagi.style.justifyContent = 'center';
                pagi.style.padding = '8px 12px';
                paginationWrap.appendChild(pagi);
            }
            container.appendChild(paginationWrap);
        };
        if (state.personal.delistedCache) {
            renderContent(state.personal.delistedCache);
        } else {
            const seq = state.personal.tabSeq;
            container.appendChild(createLoadingEl('正在检测绝版游戏…', '#a78bfa', 'sfd-pl-loading', { padding: '30px' }));
            fetchMyDelisted().then(d => {
                if (!container.isConnected || seq !== state.personal.tabSeq) return;
                renderContent(d); // null 时由 renderContent 内部渲染错误提示
            });
        }
    }

    /* ================================================================
     *  PART 9 · 好友对比与通用游戏弹窗
     * ================================================================ */

    // ==================== 好友库存对比 ====================
    async function showGameCompare(steamid, friendName) {
        const friend = state.friends.data ? _friendsMap.get(String(steamid)) : null;
        const friendAvatar = friend ? friend.avatar : '';
        const friendHasGame = friend && friend.gameextrainfo;

        // 构建自定义头部内容（头像 + 好友信息 + 徽章）
        const headerContent = h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', flex: '1', minWidth: '0' } }, [
            friendAvatar
                ? h('img', { src: friendAvatar, style: { width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(6,207,190,0.45)', flexShrink: '0', boxShadow: '0 4px 12px rgba(6,207,190,0.2)' }, loading: 'lazy', onerror: "this.onerror=null;this.src='https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg';" })
                : h('div', { style: { width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(6,207,190,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' }, html: ICONS.user }),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0' } }, [
                h('h3', { style: { margin: '0', fontSize: '14px', color: '#fff', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } }, [
                    h('span', { text: friendName }),
                    friend && friend.level > 0 ? h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#fbbf24', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '4px', padding: '1px 6px', fontWeight: '600' }, html: `${ICONS.level} Lv.${friend.level}` }) : null,
                    h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#34d399', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '4px', padding: '1px 6px', fontWeight: '600' }, html: `${ICONS.package} <span id="sfd-compare-gc-val">-</span>` }),
                    h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#c4b5fd', background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '4px', padding: '1px 6px', fontWeight: '600' }, html: `${ICONS.users} <span id="sfd-compare-fc-val">-</span>` })
                ]),
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } }, [
                    friend ? h('span', { class: `sfd-badge sfd-badge-status ${friendHasGame ? 'in-game' : (friend.personastate > 0 ? 'online' : 'offline')}`, text: friendHasGame ? `🎮 ${friend.gameextrainfo}` : getPersonaStateText(friend.personastate) }) : null
                ])
            ])
        ]);

        // 使用 createModal 创建弹窗
        const { overlay, header, body: content } = createModal({
            id: 'sfd-compare-popup',
            headerCls: 'sfd-family-header sfd-compare-header',
            headerContent,
            noOutsideClick: true,
            bodyStyle: { overflow: 'hidden', flex: '1', padding: '12px' }
        });

        content.appendChild(h('div', { class: 'sfd-family-empty', text: '正在加载 {name} 的游戏库...'.replace('{name}', friendName) }));

        // Fetch friend's games via GM_xmlhttpRequest + API Key
        try {
            let friendGames = new Map();
            const apiKey = storage.getApiKey();

            if (!apiKey) {
                content.innerHTML = '';
                content.appendChild(h('div', { class: 'sfd-family-empty', style: { textAlign: 'center', padding: '20px' } }, [
                    h('div', { style: { fontSize: '32px', marginBottom: '8px' }, text: '🔑' }),
                    h('div', { text: '请先在设置中配置 Steam API Key' }),
                    h('a', { href: 'https://steamcommunity.com/dev/apikey', target: '_blank', style: { color: '#66c0f4', fontSize: '11px' }, text: 'steamcommunity.com/dev/apikey' })
                ]));
                return;
            }

            // 好友游戏库与游玩时长统计（用于 KPI 和 Top50 标签页）
            let friendPlaytimeStats = { totalMinutes: 0, top50: [] };

            // Method 1: 统一游戏库缓存（优先命中缓存，未命中则请求并缓存，供我的游戏库共用）
            try {
                const cached = await fetchOwnedGamesCached(steamid);
                if (!overlay.isConnected) return; // 弹窗已关闭，中止异步流程
                if (cached && !cached.private && !cached.error && cached.games && cached.games.length) {
                    const gamesWithTime = [];
                    cached.games.forEach(g => {
                        if (g.appid && g.name) {
                            friendGames.set(Number(g.appid), g.name);
                            gamesWithTime.push({ appid: g.appid, name: g.name, playtime_forever: g.playtime_forever || 0, img_icon_url: g.img_icon_url || '' });
                        }
                    });
                    const totalMinutes = gamesWithTime.reduce((s, g) => s + g.playtime_forever, 0);
                    const top50 = gamesWithTime.filter(g => g.playtime_forever > 0).sort((a, b) => b.playtime_forever - a.playtime_forever).slice(0, 50);
                    friendPlaytimeStats = { totalMinutes, top50 };
                }
            } catch (e) { logger.silent('好友游戏库 API 方式失败', e); }

            // Method 2: Try HTML page scraping
            if (friendGames.size === 0) {
                try {
                    const html = await gmFetch(`https://steamcommunity.com/profiles/${steamid}/games/?tab=all`);
                    const match = html.match(/var\s+rgGames\s*=\s*(\[[\s\S]*?\])\s*;/);
                    if (match) {
                        const games = JSON.parse(match[1]);
                        games.forEach(g => {
                            if (g.appid && g.name) friendGames.set(Number(g.appid), g.name);
                        });
                    }
                } catch (e) { logger.silent('好友游戏库 HTML 抓取失败', e); }
            }

            // Method 3: Try XML API
            if (friendGames.size === 0) {
                try {
                    const xmlText = await gmFetch(`https://steamcommunity.com/profiles/${steamid}/games/?tab=all&xml=1`);
                    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
                    doc.querySelectorAll('game').forEach(g => {
                        const appid = g.querySelector('appID')?.textContent;
                        const name = g.querySelector('name')?.textContent;
                        if (appid && name) friendGames.set(Number(appid), name);
                    });
                } catch (e) { logger.silent('好友游戏库 XML 方式失败', e); }
            }

            if (friendGames.size === 0) {
                if (!overlay.isConnected) return;
                content.innerHTML = '';
                content.appendChild(h('div', { class: 'sfd-family-empty', style: { textAlign: 'center', padding: '20px' } }, [
                    h('div', { style: { marginBottom: '8px' }, html: `<span style="display:inline-flex;color:#94a3b8">${ICONS.lock}</span>` }),
                    h('div', { text: '加载失败，请检查隐私设置或API Key' }),
                    h('div', { style: { fontSize: '11px', color: '#6b7280', marginTop: '4px' }, text: '该好友可能将游戏详情设为私密'})
                ]));
                return;
            }

            // 更新标题中的游戏数徽章
            const gcValEl = header.querySelector('#sfd-compare-gc-val');
            if (gcValEl) gcValEl.textContent = String(friendGames.size);

            // ===== 修改：获取"自己"的游戏库（替代家庭组库） =====
            let mySteamId = storage.getSteamId() || detectCurrentSteamId();
            let myGames = new Map();

            if (mySteamId) {
                try {
                    const myCached = await fetchOwnedGamesCached(mySteamId);
                    if (!overlay.isConnected) return; // 弹窗已关闭，中止异步流程
                    if (myCached && !myCached.private && !myCached.error && myCached.games) {
                        myCached.games.forEach(g => {
                            if (g.appid && g.name) myGames.set(Number(g.appid), g.name);
                        });
                    }
                } catch (e) {
                    logger.warn('获取比较用自身游戏库失败', e);
                }
            }

            // Compare: shared = 双方都有的, friendOnly = 好友有但我没有的
            const shared = [], friendOnly = [];
            for (const [appid, name] of friendGames) {
                if (myGames.has(appid)) shared.push({ appid, name });
                else friendOnly.push({ appid, name });
            }
            // 我的独占 = 我有但好友没有的
            const myOnly = [];
            for (const [appid, name] of myGames) {
                if (!friendGames.has(appid)) myOnly.push({ appid, name });
            }

            // Fetch mutual friends — 优先使用已缓存数据，避免重复API请求
            async function fetchMutualFriends(sid) {
                if (!apiKey) return [];
                // state.friends.data 可能为 null（未拉取好友数据）：空值兜底，避免此处抛错逃逸成 unhandled rejection
                const myFriends = state.friends.data || [];
                const myFriendIds = new Set(myFriends.map(f => f.steamid));
                // 优先使用批量查询时缓存的好友列表
                if (_mutualFriendLists[sid]) {
                    // mutual 是集合语义：先构造成 Set 再做成员判定，避免数组线性 includes 的 O(n×m)
                    const mutual = new Set(_mutualFriendLists[sid].filter(id => myFriendIds.has(id)));
                    return myFriends.filter(f => mutual.has(f.steamid));
                }
                // 其次使用 _mutualCache 中的数量信息，如果 >= 0 说明之前查过但没缓存列表（私密等），直接用数量
                if (_mutualCache[sid] === -1) return []; // 私密好友，无法获取
                // 缓存中没有，需要重新请求
                try {
                    const resp = await SteamAPI.getFriendsLegacy(sid);
                    const theirFriends = (resp.friendslist?.friends || []).map(f => f.steamid);
                    // 缓存好友列表供下次使用
                    _setMutualFriendList(sid, theirFriends);
                    const mutual = new Set(theirFriends.filter(id => myFriendIds.has(id)));
                    return myFriends.filter(f => mutual.has(f.steamid));
                } catch (e) {
                    logger.warn('获取共同好友详情失败', e);
                    return [];
                }
            }
            let mutualFriendsCache = null;

            // Tabs
            let activeTab = 'play';
            let comparePage = 1;
            const PAGE_SIZE = 25;

            // 8个标签
            const tabData = [
                { key: 'play', label: '最近游玩'},
                { key: 'playtime', label: '游玩时长'},
                { key: 'newgames', label: '入库动态'},
                { key: 'mutual', label: '共同好友'},
                { key: 'delisted', label: '绝版游戏'},
                { key: 'shared', label: `共同游戏 (${shared.length})`},
                { key: 'friend', label: `好友独有 (${friendOnly.length})`},
                { key: 'myonly', label: `我的独有 (${myOnly.length})`}
            ];
            const tabBtns = [];
            const tabsWrap = h('div', { class: 'sfd-family-tabs sfd-cmp-hdr-tabs' });
            tabData.forEach((td, i) => {
                const btn = h('button', {
                    class: `sfd-family-tab${td.key === activeTab ? ' active' : ''}`,
                    onClick: () => {
                        activeTab = td.key;
                        comparePage = 1;
                        delistedPage = 1;
                        tabBtns.forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                        renderCompareList();
                    }
                }, [h('span', { text: td.label })]);
                tabBtns.push(btn);
                tabsWrap.appendChild(btn);
            });

            content.innerHTML = '';
            // 标签栏移入标题栏：靠右排列，插在关闭按钮组左侧（好友名称区 flex:1 自动收缩避让）
            header.insertBefore(tabsWrap, header.querySelector('.sfd-family-header-actions'));

            // Load mutual friends count
            fetchMutualFriends(steamid).then(mf => {
                if (!overlay.isConnected) return; // 弹窗已关闭，中止回调
                mutualFriendsCache = mf;
                // 更新共同好友标签文字
                const mutualBtn = tabBtns[3]; // 第4个标签
                if (mutualBtn) {
                    const span = mutualBtn.querySelector('span');
                    if (span) {
                        if (_mutualCache[steamid] === -1) {
                            span.textContent = '共同好友 🔒';
                        } else {
                            span.textContent = `共同好友 (${mf.length})`;
                        }
                    }
                }
                // 更新标题中的好友数徽章
                const fcValEl = header.querySelector('#sfd-compare-fc-val');
                if (fcValEl) {
                    if (_mutualCache[steamid] === -1) {
                        fcValEl.innerHTML = ICONS.lock;
                    } else {
                        const totalFriends = (_mutualFriendLists[steamid] && _mutualFriendLists[steamid].length) || mf.length;
                        fcValEl.textContent = String(totalFriends);
                    }
                }
            }).catch(err => {
                // 兜底：标签/徽章更新失败不得产生 unhandled rejection（共用好友 Tab 的错误态由 renderMutualTab 呈现）
                logger.warn('共同好友数量回调失败', err);
            });
            // Activity tab caches (lazy load)
            let playActivityCache = null;
            let ownedGamesCache = null;
            // 绝版收藏筛选状态与缓存
            let delistedDataCache = null;
            let delistedTypeFilter = 'all';
            let delistedScope = 'all';
            let delistedPage = 1;
            const DELISTED_PAGE_SIZE = 20;
            // 渲染序号：每次新渲染递增，异步续体发现序号过期立即放弃 DOM 操作
            // （数据请求与时间线记录照常完成，仅跳过渲染），杜绝切换标签后旧异步污染新视图
            let renderSeq = 0;

            async function fetchFriendPlayActivity(sid) {
                if (playActivityCache) return playActivityCache;
                if (!apiKey) return [];
                try {
                    // 共用好友批量 recent cache，避免重复请求
                    const r = await fetchRecentCached(sid);
                    playActivityCache = r.games || [];
                    return playActivityCache;
                } catch (e) {
                    logger.warn('获取好友游玩动态失败', e);
                    return [];
                }
            }

            async function fetchFriendOwnedGames(sid, force) {
                if (!force && ownedGamesCache) return ownedGamesCache;
                if (!apiKey) return { timeline: [], total: 0, isFirst: false };
                try {
                    const cached = await fetchOwnedGamesCached(sid, force);
                    if (cached.private || cached.error) return { timeline: [], total: 0, isFirst: false };
                    // 复用共享的timeline对比逻辑
                    const result = recordTimeline(sid, cached);
                    ownedGamesCache = result || { timeline: [], gameInfo: {}, total: 0, isFirst: false, allGames: [] };
                    return ownedGamesCache;
                } catch (e) {
                    logger.warn('获取好友游戏库失败', e);
                    return { timeline: [], gameInfo: {}, total: 0, isFirst: false, allGames: [] };
                }
            }

            const listScroll = h('div', { class: 'sfd-family-scroll', style: { overflow: 'hidden', display: 'flex', flexDirection: 'column' } });
            const fixedHeader = h('div', { style: { flexShrink: '0' } });
            const gameScroll = h('div', { style: STYLE_FILL_SCROLL });
            const paginationWrap = h('div', { style: STYLE_FOOT_RIGHT });
            listScroll.appendChild(fixedHeader);
            listScroll.appendChild(gameScroll);
            listScroll.appendChild(paginationWrap);

            function renderCompareList() {
                renderSeq++; // 使旧的异步渲染续体失效
                fixedHeader.innerHTML = '';
                gameScroll.innerHTML = '';
                paginationWrap.innerHTML = '';

                if (activeTab === 'play') {
                    renderPlayTab();
                    return;
                }
                if (activeTab === 'playtime') {
                    renderPlaytimeTab();
                    return;
                }
                if (activeTab === 'newgames') {
                    renderNewGamesTab();
                    return;
                }
                if (activeTab === 'delisted') {
                    renderDelistedTab();
                    return;
                }
                if (activeTab === 'mutual') {
                    renderMutualTab();
                    return;
                }

                let games;
                if (activeTab === 'shared') games = shared;
                else if (activeTab === 'friend') games = friendOnly;
                else if (activeTab === 'myonly') games = myOnly;
                else games = shared;

                const totalPages = Math.ceil(games.length / PAGE_SIZE);
                if (comparePage > totalPages) comparePage = totalPages || 1;
                const start = (comparePage - 1) * PAGE_SIZE;
                const pageItems = games.slice(start, start + PAGE_SIZE);

                // 宽海报卡片 5 列布局（inline 覆盖 sfd-pl-recent-grid 默认 5 列）
                const grid = h('div', { class: 'sfd-pl-recent-grid', style: { gridTemplateColumns: 'repeat(5,1fr)' } });
                if (games.length === 0) {
                    grid.appendChild(h('div', { class: 'sfd-family-empty', text: '无游戏'}));
                } else {
                    pageItems.forEach((game) => {
                        grid.appendChild(makeGameCard({ appid: game.appid, name: game.name, edge: true, widePoster: true }));
                    });
                }
                gameScroll.appendChild(grid);

                // Pagination
                if (totalPages > 1) {
                    const pagi = createPagination(comparePage, totalPages, (newPage) => { comparePage = newPage; renderCompareList(); });
                    mountPagi(pagi, paginationWrap);
                }
            }

            // 游玩动态渲染
            async function renderPlayTab() {
                const seq = ++renderSeq;
                let loadingEl = content.querySelector('.sfd-activity-loading');
                if (!loadingEl) {
                    loadingEl = createLoadingEl('正在加载好友动态…', '#a29bfe');
                    gameScroll.appendChild(loadingEl);
                }
                const games = await fetchFriendPlayActivity(steamid);
                if (!overlay.isConnected || seq !== renderSeq) return; // 弹窗已关闭或已切换标签，中止渲染
                if (loadingEl.isConnected) loadingEl.remove();
                const list = h('div', { class: 'sfd-pl-recent-grid' });
                if (!games || games.length === 0) {
                    list.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无游玩记录' }));
                } else {
                    const total2w = games.reduce((s, g) => s + (g.playtime_2weeks || 0), 0);
                    games.forEach(game => list.appendChild(buildRecentGameCard(game, total2w)));
                }
                gameScroll.appendChild(list);
            }

            // 游玩时长标签页：Top3 奖牌领奖台大海报卡 + 第 4 名起两行式排行列表（进度条拉长至约 700px）
            function renderPlaytimeTab() {
                const top50 = friendPlaytimeStats.top50 || [];
                if (top50.length === 0) {
                    gameScroll.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无游玩时长数据' }));
                    return;
                }
                const maxPlaytime = top50[0].playtime_forever || 1;
                if (top50.length > 3) {
                    const podium = h('div', { class: 'sfd-pt-podium' });
                    top50.slice(0, 3).forEach((game, i) => podium.appendChild(buildPodiumCard(game, i)));
                    const rest = h('div', { class: 'sfd-pt-rest' });
                    top50.slice(3).forEach((game, i) => rest.appendChild(buildPlaytimeGameItem(game, i + 3, maxPlaytime, 'row')));
                    gameScroll.appendChild(podium);
                    gameScroll.appendChild(rest);
                } else {
                    // 不足 4 款时仍按固定 3 列渲染领奖台卡片，避免仅 1-2 款游戏时单卡被拉伸铺满整行
                    const podium = h('div', { class: 'sfd-pt-podium' });
                    top50.forEach((game, i) => podium.appendChild(buildPodiumCard(game, i)));
                    gameScroll.appendChild(podium);
                }
            }

            // Top3 奖牌领奖台卡片：宽海报贴边 + 海报左上角悬浮奖牌徽章（金/银/铜）+ 名称/上次游玩 + 总时长大字；无进度条（进度条集中在下方排行列表）
            function buildPodiumCard(game, i) {
                const playtimeH = playtimeHoursLabel(game.playtime_forever);
                return h('div', { class: `sfd-podium-card p${i + 1}` }, [
                    h('div', { class: 'sfd-podium-medal', text: String(i + 1) }),
                    (() => {
                        return buildWidePosterThumb(game.appid);
                    })(),
                    h('div', { class: 'sfd-podium-info' }, [
                        h('div', { class: 'sfd-podium-main' }, [
                            h('a', { class: 'sfd-pl-game-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }),
                            lastPlayedSpan(game.rtime_last_played)
                        ]),
                        h('div', { class: 'sfd-podium-hrs ' + playtimeTierCls(game.playtime_forever), text: playtimeH })
                    ])
                ]);
            }

            // 入库动态渲染（喜加一）
            async function renderNewGamesTab() {
                const seq = ++renderSeq;
                let loadingEl = content.querySelector('.sfd-activity-loading');
                if (!loadingEl) {
                    loadingEl = createLoadingEl('正在加载库…', '#06cfbe');
                    gameScroll.appendChild(loadingEl);
                }
                // force 全量请求做软节流：5 分钟内重复进入直接用缓存，避免每次点击都全量拉库
                //（大库可达数 MB，且 timeline 是永久追加的"检查次数"记录，不应被频繁点击稀释）
                const now = Date.now();
                const softForce = !renderNewGamesTab._lastForce || now - renderNewGamesTab._lastForce > 5 * 60 * 1000;
                if (softForce) {
                    renderNewGamesTab._lastForce = now;
                    ownedGamesCache = null;
                }
                const data = await fetchFriendOwnedGames(steamid, softForce);
                if (!overlay.isConnected || seq !== renderSeq) return; // 弹窗已关闭或已切换标签，中止渲染
                if (loadingEl.isConnected) loadingEl.remove();
                const list = h('div', { class: 'sfd-compare-list' });
                // 请求失败（私密/网络错误）时回退展示已持久化的历史时间线，避免误显示"暂无数据"
                let records = data.timeline || [];
                let totalGames = data.total || 0;
                let fallbackGameInfo = null;
                if (!records.length) {
                    const tl = storage.getTimeline(steamid);
                    if (tl && Array.isArray(tl.records) && tl.records.length) {
                        records = tl.records;
                        totalGames = tl.records[tl.records.length - 1].totalGames || 0;
                        fallbackGameInfo = tl.gameInfo || null;
                    }
                }
                // Summary cards
                const summaryEl = h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' } }, [
                    h('div', { style: { background: 'rgba(6,207,190,0.1)', border: '1px solid rgba(6,207,190,0.2)', borderRadius: '8px', padding: '8px 12px', textAlign: 'center', flex: '1' } }, [
                        h('div', { style: { fontSize: '18px', fontWeight: '700', color: '#06cfbe' }, text: String(totalGames) }),
                        h('div', { style: { fontSize: '10px', color: '#8a9ba8' }, text: '当前游戏总数'})
                    ]),
                    h('div', { style: { background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '8px', padding: '8px 12px', textAlign: 'center', flex: '1' } }, [
                        h('div', { style: { fontSize: '18px', fontWeight: '700', color: '#a29bfe' }, text: String(records.length) }),
                        h('div', { style: { fontSize: '10px', color: '#8a9ba8' }, text: '检查次数'})
                    ])
                ]);
                list.appendChild(summaryEl);

                if (records.length === 0) {
                    list.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无数据'}));
                } else {
                    // Render timeline from newest to oldest
                    const sorted = [...records].reverse();

                    // 预处理：合并连续的"无变化"记录（首次记录和有新增的不合并）
                    const groups = [];
                    sorted.forEach((record, idx) => {
                        const isFirstRecord = idx === sorted.length - 1;
                        const newCount = record.newAppIds ? record.newAppIds.length : 0;
                        const isNoChange = !isFirstRecord && newCount === 0;
                        const lastGroup = groups[groups.length - 1];
                        if (isNoChange && lastGroup && lastGroup.type === 'nochange') {
                            // 追加到当前无变化组
                            lastGroup.count++;
                            lastGroup.records.push(record);
                            lastGroup.endTs = record.ts;
                        } else {
                            // 新建组
                            groups.push({
                                type: isFirstRecord ? 'first' : (newCount > 0 ? 'new' : 'nochange'),
                                count: 1,
                                records: [record],
                                startTs: record.ts,
                                endTs: record.ts,
                                isFirstRecord,
                                newCount
                            });
                        }
                    });

                    // 渲染分组
                    groups.forEach(group => {
                        const record = group.records[0]; // 最新一条
                        const tsText = DateUtils.formatMs(group.startTs);
                        const tsEndText = group.count > 1 ? DateUtils.formatMs(group.endTs) : '';

                        // 分界线
                        list.appendChild(h('div', { class: 'sfd-cmp-timeline-divider' }, [
                            h('div', { class: 'sfd-cmp-timeline-line' }),
                            h('span', { class: 'sfd-cmp-timeline-date', text: group.count > 1 ? `${tsText} → ${tsEndText}` : tsText }),
                            h('div', { class: 'sfd-cmp-timeline-line' })
                        ]));

                        // Record header
                        const headerColor = group.isFirstRecord ? '#06cfbe' : (group.newCount > 0 ? '#10b981' : '#8a9ba8');
                        const headerLabel = group.isFirstRecord
                            ? ('📌 首次记录')
                            : (group.newCount > 0
                                ? (`🎉 喜加${group.newCount > 1 ? group.newCount : '一'}`)
                                : (group.count > 1
                                    ? (`📦 无变化 ×${group.count}`)
                                    : ('📦 无变化')));
                        list.appendChild(h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', marginBottom: '6px', background: `${headerColor}10`, borderRadius: '6px', border: `1px solid ${headerColor}30` } }, [
                            h('span', { style: { fontSize: '13px', fontWeight: '600', color: headerColor }, text: headerLabel }),
                            h('span', { style: { fontSize: '11px', color: '#6b7280' }, text: `${group.isFirstRecord ? tsText + ' · ' : ''}${record.totalGames}${'款'}` })
                        ]));

                        // Record content
                        if (group.isFirstRecord) {
                            list.appendChild(h('div', { style: { fontSize: '12px', color: '#8a9ba8', padding: '4px 10px 8px' }, text: `已记录 ${record.totalGames} 款游戏，后续检查将对比显示新增`}));
                        } else if (group.newCount === 0) {
                            list.appendChild(h('div', { style: { fontSize: '12px', color: '#8a9ba8', padding: '4px 10px 8px' }, text: `该好友当前共 ${record.totalGames} 款游戏，连续 ${group.count} 次检查无变化`}));
                        } else {
                            // gameInfo 从 timeline 顶层全局缓存取（回退模式下从持久化时间线取）
                            const gi = data.gameInfo || fallbackGameInfo || {};
                            const gameGrid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '8px', marginBottom: '8px' } });
                            record.newAppIds.forEach(appid => {
                                const info = gi[appid] || {};
                                gameGrid.appendChild(makeGameCard({
                                    appid,
                                    name: info.name || `App ${appid}`,
                                    edge: true, widePoster: true,
                                    nameEl: h('a', {
                                        class: 'sfd-pl-recent-name',
                                        href: `https://store.steampowered.com/app/${appid}`,
                                        target: '_blank',
                                        rel: 'noopener noreferrer',
                                        text: info.name || `App ${appid}`,
                                        onClick: (e) => { e.preventDefault(); e.stopPropagation(); openStorePage(appid); }
                                    }),
                                    extraInfoChildren: [h('span', { style: { fontSize: '10px', color: '#34d399', fontWeight: '700' }, text: '🎉 新增' })]
                                }));
                            });
                            list.appendChild(gameGrid);
                        }
                    });
                }
                gameScroll.appendChild(list);
            }

            async function renderMutualTab() {
                const seq = ++renderSeq;
                const oldList = gameScroll.querySelector('.sfd-compare-list');
                if (oldList) oldList.remove();
                const list = h('div', { class: 'sfd-compare-list' });
                if (!mutualFriendsCache) {
                    const loadingEl = createLoadingEl('正在加载共同好友…', '#a29bfe');
                    list.appendChild(loadingEl);
                    gameScroll.appendChild(list);
                    try {
                        mutualFriendsCache = await fetchMutualFriends(steamid);
                    } catch (e) {
                        // 失败必须收尾：否则 loading 元素留在页面上 → 共同好友 Tab 永远停在"正在加载"
                        logger.error('加载共同好友失败', e);
                        if (overlay.isConnected && seq === renderSeq) {
                            list.innerHTML = '';
                            list.appendChild(h('div', { class: 'sfd-family-empty', text: '加载共同好友失败'}));
                        }
                        return;
                    }
                    if (!overlay.isConnected || seq !== renderSeq) return; // 弹窗已关闭或已切换标签，中止渲染
                    // 好友数量已由 fetchMutualFriends 完成回调更新到标签与标题徽章，无需在此重复更新
                    renderMutualTab();
                    return;
                }
                if (mutualFriendsCache.length === 0) {
                    list.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无共同好友'}));
                } else {
                    list.style.display = 'grid';
                    list.style.gridTemplateColumns = 'repeat(5, 1fr)';
                    list.style.gap = '8px';
                    mutualFriendsCache.forEach(f => {
                        list.appendChild(h('a', { class: 'sfd-family-game-item sfd-mutual-item', href: `https://steamcommunity.com/profiles/${f.steamid}`, target: '_blank' }, [
                            h('img', { src: f.avatar, loading: 'lazy', class: 'sfd-mutual-ava' }),
                            h('div', { class: 'sfd-mutual-txt' }, [
                                h('div', { style: { fontSize: '13px', fontWeight: '600', color: 'var(--sfd-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: f.personaname }),
                                h('div', { style: { fontSize: '11px', color: '#8a9ba8', display: 'flex', alignItems: 'center', gap: '4px' } }, [
                                    f.country_flag ? h('span', { style: { display: 'inline-flex', alignItems: 'center', flexShrink: '0' }, html: f.country_flag }) : null,
                                    f.country_name || f.loccountrycode || '',
                                    f.level > 0 ? h('span', { style: { color: '#fbbf24', fontWeight: '600', marginLeft: '6px' }, text: `Lv.${f.level}` }) : null
                                ])
                            ])
                        ]));
                    });
                }
                gameScroll.appendChild(list);
            }

            // 绝版游戏标签页（参考个人游戏库：分类标签筛选 + 拥有率 KPI）
            async function renderDelistedTab() {
                const seq = ++renderSeq;
                fixedHeader.innerHTML = '';
                gameScroll.innerHTML = '';
                paginationWrap.innerHTML = '';
                if (friendGames.size === 0) {
                    gameScroll.appendChild(h('div', { class: 'sfd-family-empty', text: '无法获取好友游戏列表'}));
                    return;
                }
                if (!delistedDataCache) {
                    const loadingEl = createLoadingEl('正在检测绝版游戏…', '#f44336');
                    gameScroll.appendChild(loadingEl);
                    await loadDelistedDB();
                    if (!overlay.isConnected || seq !== renderSeq) return; // 弹窗已关闭或已切换标签，中止渲染
                    // 数据构建走共享板（个人库绝版标签同款），来源为好友游戏库
                    delistedDataCache = buildDelistedBoardData([...friendGames].map(([appid, name]) => ({ appid, name })));
                    if (loadingEl.isConnected) loadingEl.remove();
                }
                const data = delistedDataCache;
                const ownedIds = new Set(data.owned.map(g => g.appid));
                const allApps = data.allApps || [];
                const missingApps = allApps.filter(g => !ownedIds.has(g.appid));
                const scopeBase = delistedScope === 'all' ? allApps :
                                  delistedScope === 'missing' ? missingApps : data.owned;
                fixedHeader.appendChild(makeDelistedCardsRow({
                    total: data.total, ownedCount: data.owned.length, missingCount: missingApps.length,
                    scopeBase, scope: delistedScope, typeFilter: delistedTypeFilter,
                    labels: ['绝版总数', '好友拥有', '未拥有'],
                    onScope: (s) => { delistedScope = s; delistedTypeFilter = 'all'; delistedPage = 1; renderDelistedTab(); },
                    onType: (k) => { delistedTypeFilter = delistedTypeFilter === k ? 'all' : k; delistedPage = 1; renderDelistedTab(); }
                }));
                if (scopeBase.length === 0) {
                    gameScroll.appendChild(h('div', { class: 'sfd-family-empty', text: '暂无数据'}));
                    return;
                }
                let filtered = scopeBase;
                if (delistedTypeFilter !== 'all') {
                    filtered = filtered.filter(g => g.delistedType === delistedTypeFilter);
                }
                const totalPages = Math.max(1, Math.ceil(filtered.length / DELISTED_PAGE_SIZE));
                if (delistedPage > totalPages) delistedPage = totalPages;
                const start = (delistedPage - 1) * DELISTED_PAGE_SIZE;
                const pageItems = filtered.slice(start, start + DELISTED_PAGE_SIZE);
                const gameList = h('div', { class: 'sfd-pl-recent-grid' });
                pageItems.forEach(game => {
                    gameList.appendChild(makeDelistedCard(game, ownedIds.has(game.appid), [
                        game.delistedDate ? h('span', { text: game.delistedDate }) : null
                    ], true));
                });
                gameScroll.appendChild(gameList);
                if (totalPages > 1) {
                    const pagi = createPagination(delistedPage, totalPages, (newPage) => { delistedPage = newPage; renderDelistedTab(); });
                    mountPagi(pagi, paginationWrap);
                }
            }

            content.appendChild(listScroll);
            renderCompareList();

        } catch (e) {
            logger.error('游戏对比失败', e);
            if (!overlay.isConnected) return;
            content.innerHTML = '';
            content.appendChild(h('div', { class: 'sfd-family-empty', text: '加载失败，请检查隐私设置或API Key' }));
        }
    }

    // ==================== 通用游戏列表弹窗 ====================
    function showGameListPopup(id, titleHtml, games, options = {}) {
        const fi = state.family.info;
        if (!fi) return;
        const { showOwnerTabs = false, emptyText = '' } = options;

        // 构建拥有者筛选标签（在 createModal 之前，作为 headerActions 传入）
        let headerActions = [];
        let activeOwnerFilter = 0;
        let tabBtns = [];

        if (showOwnerTabs && games.length > 0) {
            const countMap = {};
            games.forEach(g => {
                const n = Math.min(g.owners.length, 6);
                countMap[n] = (countMap[n] || 0) + 1;
            });

            const tabsWrap = h('div', { class: 'sfd-family-tabs', style: { margin: '0', gap: '4px', flexWrap: 'nowrap' } });
            const btnStyle = { flex: 'none', padding: '6px 14px', minWidth: '44px', textAlign: 'center' };
            const allTabBtn = h('button', {
                class: 'sfd-family-tab active',
                style: btnStyle,
                onClick: () => { activeOwnerFilter = 0; gamePage = 1; tabBtns.forEach(b => b.classList.remove('active')); allTabBtn.classList.add('active'); renderGamesList(); }
            }, [h('span', { text: '全部'})]);
            tabBtns.push(allTabBtn);
            tabsWrap.appendChild(allTabBtn);

            for (let i = 1; i <= 6; i++) {
                const n = i;
                const hasGames = countMap[n] > 0;
                const btn = h('button', {
                    class: 'sfd-family-tab',
                    style: { ...btnStyle, opacity: hasGames ? '1' : '0.4', cursor: hasGames ? 'pointer' : 'default' },
                    disabled: !hasGames,
                    onClick: hasGames ? () => { activeOwnerFilter = n; gamePage = 1; tabBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active'); renderGamesList(); } : null
                }, [h('span', { text: `${n}${'人'}` })]);
                tabBtns.push(btn);
                tabsWrap.appendChild(btn);
            }
            headerActions = [tabsWrap];
        }

        // 使用 createModal 创建弹窗（统一关闭按钮；窗口不随点击空白处关闭）
        const { body } = createModal({
            id, titleHtml, headerActions,
            noOutsideClick: true,
            bodyStyle: { padding: '0' }
        });

        const listWrap = h('div', { style: { overflow: 'auto', flex: '1', minHeight: '0', padding: '8px 12px' } });
        const pagiEl = h('div', { style: { display: 'flex', justifyContent: 'center', padding: '4px 12px 8px', flexShrink: '0' } });
        const GAME_PAGE_SIZE = 20;
        let gamePage = 1;

        function renderGamesList() {
            listWrap.innerHTML = '';
            // 计数标签把 ≥6 人归入"6人"档，过滤必须用同一口径，否则数字与列表对不上
            const filtered = activeOwnerFilter === 0 ? games : games.filter(g => Math.min(g.owners.length, 6) === activeOwnerFilter);

            if (filtered.length === 0) {
                listWrap.appendChild(h('div', { class: 'sfd-family-empty', text: emptyText || ('暂无游戏数据') }));
                if (pagiEl) { pagiEl.innerHTML = ''; }
                return;
            }

            const totalPages = Math.ceil(filtered.length / GAME_PAGE_SIZE);
            if (gamePage > totalPages) gamePage = totalPages;
            const start = (gamePage - 1) * GAME_PAGE_SIZE;
            const pageItems = filtered.slice(start, start + GAME_PAGE_SIZE);

            // 4列（原5列每卡约208px：时间戳+5头像必然溢出被截）——保证拥有者头像完整显示
            const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px' } });
            pageItems.forEach(game => {
                grid.appendChild(createFamilyGameCard(game, fi, CHART_COLORS));
            });
            listWrap.appendChild(grid);

            pagiEl.innerHTML = '';
            const pagi = createPagination(gamePage, totalPages, (newPage) => { gamePage = newPage; renderGamesList(); });
            pagiEl.appendChild(pagi);
        }

        renderGamesList();
        body.appendChild(listWrap);
        body.appendChild(pagiEl);
    }

    // ==================== 成员游戏列表弹窗 ====================
    function showMemberGames(steamid, memberName) {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl) return;

        // 绝版模式下仅筛选绝版游戏
        let delistedAppIds = null;
        if (state.family.chartShowDelisted) {
            const delistedApps = getDelistedApps();
            delistedAppIds = new Set(delistedApps.map(app => Number(app.appid)));
        }

        // 筛选该成员拥有的游戏
        const memberGames = [];
        for (let appid in gl.GameInfo) {
            if (delistedAppIds && !delistedAppIds.has(Number(appid))) continue;
            const info = gl.GameInfo[appid];
            if (info.owners && info.owners.includes(steamid)) {
                memberGames.push({ appid: Number(appid), name: info.name, time: info.time, owners: info.owners, icon_hash: info.icon_hash });
            }
        }
        memberGames.sort((a, b) => (b.time || 0) - (a.time || 0));

        const titleHtml = `${ICONS.family} ${esc(memberName)}${'的'}${state.family.chartShowDelisted ? ('绝版游戏') : ('游戏')} <span style="font-size:12px;font-weight:400;color:#8a9ba8">(${memberGames.length})</span>`;
        showGameListPopup('sfd-member-games-popup', titleHtml, memberGames, { showOwnerTabs: true });
    }

    // ==================== 月度入库游戏弹窗 ====================
    function showMonthGames(month) {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl || !gl.GameInfo) return;

        // 筛选该月入库的游戏
        const [yearStr, monStr] = month.split('-');
        const year = Number(yearStr);
        const mon = Number(monStr);
        const monthGames = [];
        for (let appid in gl.GameInfo) {
            const info = gl.GameInfo[appid];
            if (!info.time || info.time <= 0) continue;
            const d = new Date(info.time * 1000);
            if (d.getFullYear() === year && d.getMonth() + 1 === mon) {
                monthGames.push({ appid: Number(appid), name: info.name, time: info.time, owners: info.owners, icon_hash: info.icon_hash });
            }
        }
        monthGames.sort((a, b) => (b.time || 0) - (a.time || 0));

        const titleMonth = `${year}年${mon}月`;
        const titleHtml = `${ICONS.calendar} ${titleMonth}${'入库游戏'} <span style="font-size:12px;font-weight:400;color:#8a9ba8">(${monthGames.length})</span>`;
        showGameListPopup('sfd-month-games-popup', titleHtml, monthGames, { emptyText: '该月无入库游戏'});
    }

    // ==================== 90天我贡献的游戏弹窗 ====================
    function showMy90Games() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl || !gl.GameInfo) return;
        const mySteamId = (state.friends.ownProfile && state.friends.ownProfile.steamid) || state.family.popupSteamid;
        const cutoff90 = Date.now() / 1000 - 90 * SECONDS_PER_DAY;

        const myGames = [];
        for (let appid in gl.GameInfo) {
            const info = gl.GameInfo[appid];
            if (info.time && info.time >= cutoff90 && (info.owners || [])[0] === String(mySteamId)) {
                myGames.push({ appid: Number(appid), name: info.name, time: info.time, owners: info.owners, icon_hash: info.icon_hash });
            }
        }
        myGames.sort((a, b) => (b.time || 0) - (a.time || 0));

        const titleHtml = `${ICONS.trophy} ${'90天我贡献的游戏'} <span style="font-size:12px;font-weight:400;color:#8a9ba8">(${myGames.length})</span>`;
        showGameListPopup('sfd-my90-games-popup', titleHtml, myGames, { emptyText: '近90天无我贡献的游戏'});
    }

    // ==================== 90天指定成员贡献的游戏弹窗（增长曲线页成员对比卡点击） ====================
    function showMember90Games(steamid, memberName) {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl || !gl.GameInfo) return;
        const cutoff90 = Date.now() / 1000 - 90 * SECONDS_PER_DAY;

        // 与90天贡献统计口径一致：仅计 owners 首位（首次入库者）
        const games = [];
        for (let appid in gl.GameInfo) {
            const info = gl.GameInfo[appid];
            if (info.time && info.time >= cutoff90 && (info.owners || [])[0] === String(steamid)) {
                games.push({ appid: Number(appid), name: info.name, time: info.time, owners: info.owners, icon_hash: info.icon_hash });
            }
        }
        games.sort((a, b) => (b.time || 0) - (a.time || 0));

        const titleHtml = `${ICONS.trophy} ${esc(memberName)}${' 90天贡献的游戏'} <span style="font-size:12px;font-weight:400;color:#8a9ba8">(${games.length})</span>`;
        showGameListPopup('sfd-member90-games-popup', titleHtml, games, { emptyText: '近90天无该成员贡献的游戏'});
    }

    // toLocaleDateString(lang, opts) 每次调用都要重新解析 options，是 Intl 里最贵的调用之一；
    // 按语言缓存 DateTimeFormat 实例复用（format() 与 toLocaleDateString(lang, opts) 结果一致）
    const _dateKeyFormatters = new Map();
    function _dateKeyFormatter() {
        const lang = 'zh-CN';
        if (!_dateKeyFormatters.has(lang)) {
            let fmt = null;
            try { fmt = new Intl.DateTimeFormat(lang, { year: 'numeric', month: '2-digit', day: '2-digit' }); }
            catch (e) { fmt = null; }
            _dateKeyFormatters.set(lang, fmt);
        }
        return _dateKeyFormatters.get(lang);
    }
    function formatDynamicDateKey(tsSec) {
        const d = new Date(tsSec * 1000);
        const fmt = _dateKeyFormatter();
        if (fmt) return fmt.format(d);
        return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
    }

    // 分组结果按输入指纹（GameList 引用/长度 + GameInfo 引用/键数 + 独占筛选 + 语言）单槽缓存，翻页/重渲染直接复用，输入变化即失效
    let _dynamicGroupCache = null;
    function buildDynamicGroups(gl, exclusiveSid) {
        const gameInfo = gl.GameInfo;
        const infoSize = gameInfo ? Object.keys(gameInfo).length : 0;
        const c = _dynamicGroupCache;
        if (c && c.listRef === gl.GameList && c.listSize === gl.GameList.length && c.infoRef === gameInfo && c.infoSize === infoSize && c.exclusiveSid === exclusiveSid) {
            return c.result;
        }
        const dateGroups = new Map();
        const allGames = gl.GameList
            .map(appid => {
                const info = gl.GameInfo[appid];
                if (!info || !info.time) return null;
                const owners = info.owners || [];
                // 独占筛选：只保留该成员独占的游戏（owners.length===1 且是该成员）
                if (exclusiveSid) {
                    if (owners.length !== 1) return null;
                    if (String(owners[0]) !== String(exclusiveSid)) return null;
                }
                return { appid: Number(appid), name: info.name, time: info.time, owners: info.owners, icon_hash: info.icon_hash };
            })
            .filter(g => g !== null)
            .sort((a, b) => (b.time || 0) - (a.time || 0));

        allGames.forEach(game => {
            const dateKey = formatDynamicDateKey(game.time);
            if (!dateGroups.has(dateKey)) dateGroups.set(dateKey, []);
            dateGroups.get(dateKey).push(game);
        });

        const result = { allGames, dateGroups, dates: [...dateGroups.keys()] };
        _dynamicGroupCache = { listRef: gl.GameList, listSize: gl.GameList.length, infoRef: gameInfo, infoSize, exclusiveSid, result };
        return result;
    }

    function renderFamilyDynamicTab() {
        const fi = state.family.info;
        const gl = state.family.gameList;
        if (!fi || !gl) return h('div', { class: 'sfd-family-empty', text: '无数据'});
        const exclusiveSid = state.family.dynamicSelectedMembers; // null=全部，或 sid字符串

        // 按日期分组（忽略无入库时间的天数），按时间倒序排列；分组结果按输入指纹复用
        const _groups = buildDynamicGroups(gl, exclusiveSid);
        const allGames = _groups.allGames;
        const dateGroups = _groups.dateGroups;
        const dates = _groups.dates; // 已按游戏时间倒序排列
        const DAYS_PER_PAGE = state.family.dynamicPageSize; // 5天
        const totalPages = Math.max(1, Math.ceil(dates.length / DAYS_PER_PAGE));
        let page = state.family.dynamicPage;
        if (page > totalPages) page = totalPages;
        if (page < 1) page = 1;
        state.family.dynamicPage = page;

        const start = (page - 1) * DAYS_PER_PAGE;
        const pageDates = dates.slice(start, start + DAYS_PER_PAGE);

        // 4列（原5列每卡约208px：时间戳+5头像必然溢出被截）——保证拥有者头像完整显示
        const listWrap = h('div', { class: 'sfd-family-game-list', style: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px', padding: '8px' } });

        pageDates.forEach(dateKey => {
            const dayGames = dateGroups.get(dateKey) || [];
            listWrap.appendChild(h('div', { class: 'sfd-pl-timeline-divider', style: { gridColumn: '1 / -1' } }, [
                h('div', { class: 'sfd-pl-timeline-line' }),
                h('span', { class: 'sfd-pl-timeline-date', text: dateKey }),
                h('div', { class: 'sfd-pl-timeline-line' })
            ]));
            // 每日统计：成员贡献分段条（使用成员独立配色，与贡献分布等保持一致）
            (() => {
                const total = dayGames.length;
                const ownerCount = new Map();
                dayGames.forEach(g => { (g.owners||[]).forEach(sid => { const s=String(sid); ownerCount.set(s,(ownerCount.get(s)||0)+1); }); });
                const sortedOwners = [...ownerCount.entries()].sort((a,b)=>b[1]-a[1]);
                const totalOwned = sortedOwners.reduce((s,[,c])=>s+c,0);
                const avatarMap = fi.steamIdtoAvatar || {};
                const nameMap = fi.steamIdtoName || {};
                // 成员独立配色映射（与全局 CHART_COLORS 一致，按 family_member 顺序分配）
                const members = fi.family_member || [];
                const memberColorMap = {};
                members.forEach((m, i) => { memberColorMap[m.steamid] = CHART_COLORS[i % CHART_COLORS.length]; });
                const segEls = sortedOwners.map(([sid,cnt]) => {
                    const pct = (cnt/totalOwned*100);
                    const avatar = avatarMap[sid] || DEFAULT_AVATAR; // steamid 不是合法头像 hash，拼 URL 必然 404
                    const name = nameMap[sid] || ('ID:'+sid.slice(-4));
                    const mColor = memberColorMap[sid] || CHART_COLORS[0];
                    const segBg = `linear-gradient(90deg,${hexToRgba(mColor,0.18)},${hexToRgba(mColor,0.38)})`;
                    return h('div', { class: 'sfd-fd-day-seg', style: { flex: pct, background: segBg }, title: `${name} · ${cnt}${'款'} (${pct.toFixed(0)}%)` }, [
                        h('img', { src: avatar, loading: 'lazy', style: { borderColor: mColor }, onerror: function () { this.onerror = null; this.src = DEFAULT_AVATAR; } }),
                        h('span', { class: 'seg-pct', text: `+${cnt}` })
                    ]);
                });
                listWrap.appendChild(h('div', { class: 'sfd-fd-day-header' }, [
                    h('div', { class: 'sfd-fd-day-bar' }, segEls)
                ]));
            })();
            dayGames.forEach(game => {
                listWrap.appendChild(createFamilyGameCard(game, fi, CHART_COLORS));
            });
        });

        const nav = createPagination(page, totalPages, (newPage) => { state.family.dynamicPage = newPage; renderFamilyPopup(); });
        nav.classList.add('sfd-family-page-nav');

        // 滚动容器与 grid 分离：scrollWrap 负责滚动，listWrap 负责网格布局，避免 grid 被 flex 挤压
        const scrollWrap = h('div', { style: STYLE_FILL_SCROLL });
        scrollWrap.appendChild(listWrap);
        const container = h('div', { style: { display: 'flex', flexDirection: 'column', flex: '1', minHeight: '0', overflow: 'hidden' } });
        container.appendChild(scrollWrap);
        container.appendChild(nav);
        return container;
    }

    // 公共：游玩时长显示文本（分钟 → 小时一位小数；无时长显示 0 小时）
    function playtimeHoursLabel(foreverMin) {
        return foreverMin > 0 ? (foreverMin / 60).toFixed(1) + 'h' : '0 小时';
    }

    // 公共：「上次游玩 X」小字（无记录返回 null）
    function lastPlayedSpan(ts) {
        return ts > 0 ? h('span', { class: 'sfd-pl-game-time', text: `上次游玩 ${DateUtils.lastPlayed(ts)}` }) : null;
    }

    // 游玩时长分段色阶（传入 playtime_forever 分钟数）：<5h 灰蓝 / <20h 绿 / <50h 蓝 / <100h 橙金 / ≥100h 紫金
    function playtimeTierCls(foreverMin) {
        const hours = foreverMin / 60;
        return hours < 5 ? 't1' : hours < 20 ? 't2' : hours < 50 ? 't3' : hours < 100 ? 't4' : 't5';
    }

    // 公共：游玩时长排行条目（我的游戏库默认行式；好友对比窗口 mode='row' 为左海报行卡、时长分段色徽章置于进度条右侧）
    function buildPlaytimeGameItem(game, i, maxPlaytime, mode) {
        const rankClass = i === 0 ? 'r1' : i === 1 ? 'r2' : i === 2 ? 'r3' : 'rN';
        const pct = maxPlaytime > 0 ? (game.playtime_forever / maxPlaytime * 100).toFixed(1) : '0';
        const playtimeH = playtimeHoursLabel(game.playtime_forever);
        if (mode === 'row') {
            // 左海报行卡：海报贴左上下边缘（467x181 header 加载链）+ 排名徽章悬浮海报左上角；
            // 右侧 = 名称/上次游玩 + 拉长进度条，时长按数值分段渐变色卡片徽章置于进度条右侧
            const tier = playtimeTierCls(game.playtime_forever);
            return h('div', { class: 'sfd-pt-row' }, [
                h('div', { class: 'sfd-pt-row-poster' }, [
                    h('div', { class: `sfd-pl-game-rank ${rankClass}`, text: String(i + 1) }),
                    buildWidePosterThumb(game.appid)
                ]),
                h('div', { class: 'sfd-pt-row-main' }, [
                    h('div', { class: 'sfd-pt-row-top' }, [
                        h('a', { class: 'sfd-pl-game-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }),
                        lastPlayedSpan(game.rtime_last_played)
                    ]),
                    h('div', { class: 'sfd-pt-row-bottom' }, [
                        h('div', { class: 'sfd-pt-row-bar' }, [
                            h('div', { class: 'sfd-pl-game-bar-fill ' + tier, style: { width: pct + '%' } })
                        ]),
                        h('span', { class: `sfd-pt-hrs-chip ${tier}`, text: playtimeH })
                    ])
                ])
            ]);
        }
        return h('div', { class: 'sfd-pl-game-item' }, [
            h('div', { class: `sfd-pl-game-rank ${rankClass}`, text: String(i + 1) }),
            (() => { const { wrapper } = createImgWrapper(game.appid, 'sfd-img-sm'); const img = wrapper.querySelector('img'); img.className = 'sfd-pl-game-icon'; const fallback = legacyAssetUrl(game.appid, 'capsule_sm_120.jpg'); loadGameImage(wrapper, game.appid, getGameIconUrl(game.appid, game.img_icon_url), fallback, '', true); return wrapper; })(),
            h('div', { class: 'sfd-pl-game-info' }, [
                h('a', { class: 'sfd-pl-game-name', href: `https://store.steampowered.com/app/${game.appid}`, target: '_blank', text: game.name }),
                h('div', { class: 'sfd-pl-game-meta' }, [
                    h('span', { class: 'sfd-pl-game-playtime', text: playtimeH }),
                    game.rtime_last_played > 0 ? h('span', { class: 'sfd-pl-game-time', text: `· ${DateUtils.lastPlayed(game.rtime_last_played)}` }) : null
                ])
            ]),
            h('div', { class: 'sfd-pl-game-bar-wrap' }, [
                h('div', { class: 'sfd-pl-game-bar-fill', style: { width: pct + '%' } })
            ])
        ]);
    }

    // 公共：构建"最近游玩"卡片（含进度条）
    function buildRecentGameCard(game, total2w) {
        const recentH = game.playtime_2weeks > 0 ? DateUtils.durationShort(game.playtime_2weeks) : '-';
        const totalH = game.playtime_forever > 0 ? DateUtils.durationShort(game.playtime_forever) : '-';
        const pct = total2w > 0 ? Math.round((game.playtime_2weeks || 0) / total2w * 100) : 0;
        const nameEl = makeGameNameLink(game.appid, game.name);
        return h('div', { class: 'sfd-pl-recent-card sfd-fam-dyn-card' }, [
            (() => {
                // 宽比例海报：上/左/右贴边（467x181 header 加载链），我的游戏库/好友对比窗口共用
                return buildWidePosterThumb(game.appid);
            })(),
            h('div', { class: 'sfd-pl-recent-info' }, [
                nameEl,
                h('div', { class: 'sfd-pl-recent-meta' }, [
                    h('span', { text: `${'近2周'}: ${recentH}` }),
                    h('span', { text: `${'总计'}: ${totalH}` }),
                    h('span', { class: 'sfd-pl-recent-pct', text: `${'近2周占比'}: ${pct}%` }),
                    // 上次游玩时间（Steam API 仅提供 近2周/总计 两档，无更长分段；rtime_last_played 数据源已含）
                    game.rtime_last_played > 0 ? h('span', { text: `上次: ${DateUtils.lastPlayed(game.rtime_last_played)}` }) : null
                ]),
                h('div', { class: 'sfd-pl-recent-bar' }, [h('div', { class: 'sfd-pl-recent-fill', style: { width: pct + '%' } })])
            ])
        ]);
    }

    /* ================================================================
     *  PART 10 · 初始化与启动
     * ================================================================ */

    // ==================== 初始化与页面变动监听（Title Bar 美化 + init） ====================
    function beautifyTitleBar() {
        const titleBar = document.querySelector('.profile_friends.title_bar');
        if (!titleBar || titleBar.dataset.sfdBeautified) return;
        titleBar.dataset.sfdBeautified = '1';

        // 1. 美化 title_bar 整体样式
        titleBar.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;background:linear-gradient(135deg,rgba(59,130,246,0.06),rgba(15,23,42,0.4));border:1px solid rgba(59,130,246,0.15);border-radius:10px;margin-bottom:12px;';

        // 2. 好友计数 + 进度条
        const titleDiv = titleBar.querySelector('.profile_friends.title');
        let countVal = '', limitVal = '';
        if (titleDiv) {
            const countSpan = titleDiv.querySelector('.friends_count');
            const limitSpan = titleDiv.querySelector('.friends_limit');
            countVal = countSpan ? (countSpan.textContent || '').trim() : '';
            limitVal = limitSpan ? (limitSpan.textContent || '').trim() : '';
            titleDiv.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:0;';
            titleDiv.innerHTML = `<div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#c7d5e0">
                <span>${'您的好友'}</span>
                <span class="friends_count" value="${esc(countVal)}" style="display:inline-flex;align-items:center;padding:2px 10px;border-radius:20px;background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.25);color:#3b82f6;font-size:14px;font-weight:700">${esc(countVal)}</span>
                <span style="color:#64748b;font-weight:400;font-size:12px">/ </span><span class="friends_limit" style="color:#64748b;font-weight:400;font-size:12px">${esc(limitVal)}</span>
            </div>`;
        }

        // 2b. 好友进度条（放在 title_bar 上部，紧贴顶部）
        // 解析失败时不能兜底成 limit=1：那会让 pct 被 Math.min 截到 100、条恒为红色，
        // 视觉上等同于「好友已满」的误导告警；且文本可能含千分位（如 "1,234"）。
        // 这里先剥离 [,\s] 再解析，上限解析不到就退化为「未知」中性态，不画比例。
        const parseFriendNum = (v) => {
            const cleaned = String(v == null ? '' : v).replace(/[,\s]/g, '');
            const n = parseInt(cleaned, 10);
            return Number.isFinite(n) ? n : NaN;
        };
        const countNum = parseFriendNum(countVal);
        const limitNum = parseFriendNum(limitVal);
        const hasLimit = Number.isFinite(countNum) && Number.isFinite(limitNum) && limitNum > 0;
        const pct = hasLimit ? Math.min(100, Math.round(countNum / limitNum * 100)) : 0;
        const barColor = pct >= 90 ? '#ef4444' : (pct >= 70 ? '#f59e0b' : '#3b82f6');
        const progBar = document.createElement('div');
        progBar.style.cssText = `width:100%;height:4px;margin-bottom:4px;border-radius:2px;background:rgba(255,255,255,0.06);overflow:hidden;flex-basis:100%;order:-1;`;
        if (hasLimit) {
            progBar.title = `${countNum} / ${limitNum} (${pct}%)`;
            progBar.innerHTML = `<div style="height:100%;width:${pct}%;border-radius:2px;background:${barColor};transition:width 0.4s ease"></div>`;
        } else {
            progBar.title = ('好友上限未知') + (Number.isFinite(countNum) ? ` (${countNum})` : '');
            progBar.innerHTML = `<div style="height:100%;width:0%;border-radius:2px;background:#64748b"></div>`;
        }
        titleBar.insertBefore(progBar, titleBar.firstChild);

        // 3. 三个脚本按钮（紧跟在进度条后面，靠左排列）
        const btnGroup = document.createElement('div');
        btnGroup.className = 'sfd-title-btn-group'; // 哨兵类：title_bar 被局部清空时用于自愈校验
        btnGroup.style.cssText = 'display:flex;align-items:center;gap:4px;flex-shrink:0;';

        // 好友管理按钮
        const panelBtn = document.createElement('button');
        panelBtn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.2);border-radius:6px;color:#66c0f4;cursor:pointer;transition:all 0.2s;padding:0;';
        panelBtn.innerHTML = ICONS.users;
        panelBtn.title = '好友列表';
        panelBtn.onmouseenter = () => { panelBtn.style.background = 'rgba(59,130,246,0.25)'; panelBtn.style.borderColor = 'rgba(59,130,246,0.4)'; };
        panelBtn.onmouseleave = () => { panelBtn.style.background = 'rgba(59,130,246,0.12)'; panelBtn.style.borderColor = 'rgba(59,130,246,0.2)'; };
        panelBtn.onclick = () => {
            panelEl.classList.toggle('sfd-show');
            dashTipHide();   // 面板关闭时清掉挂在 body 上的 tooltip，避免残留
            if (panelEl.classList.contains('sfd-show')) {
                renderActiveTab();
                autoRefreshFriends();
                startCacheCountdown(); // E20: 隐藏时已停表，重新显示时恢复倒计时
            }
        };
        btnGroup.appendChild(panelBtn);

        // 个人游戏库按钮
        const libBtn = document.createElement('button');
        libBtn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;background:rgba(139,92,246,0.12);border:1px solid rgba(139,92,246,0.2);border-radius:6px;color:#8b5cf6;cursor:pointer;transition:all 0.2s;padding:0;';
        libBtn.innerHTML = ICONS.package;
        libBtn.title = '我的游戏库';
        libBtn.onmouseenter = () => { libBtn.style.background = 'rgba(139,92,246,0.25)'; libBtn.style.borderColor = 'rgba(139,92,246,0.4)'; };
        libBtn.onmouseleave = () => { libBtn.style.background = 'rgba(139,92,246,0.12)'; libBtn.style.borderColor = 'rgba(139,92,246,0.2)'; };
        libBtn.onclick = () => {
            if (!state.personal.popupEl) { showPersonalLibrary(); }
            else { state.personal.popupEl.classList.toggle('sfd-show'); }
        };
        btnGroup.appendChild(libBtn);

        // 家庭组按钮
        const familyBtn = document.createElement('button');
        familyBtn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.2);border-radius:6px;color:#f59e0b;cursor:pointer;transition:all 0.2s;padding:0;';
        familyBtn.innerHTML = ICONS.family;
        familyBtn.title = '家庭组';
        familyBtn.onmouseenter = () => { familyBtn.style.background = 'rgba(245,158,11,0.25)'; familyBtn.style.borderColor = 'rgba(245,158,11,0.4)'; };
        familyBtn.onmouseleave = () => { familyBtn.style.background = 'rgba(245,158,11,0.12)'; familyBtn.style.borderColor = 'rgba(245,158,11,0.2)'; };
        familyBtn.onclick = () => {
            if (!familyPopupEl) {
                const sid = ensureFamilyPopupSteamid();
                if (sid) showFamilyPopup(sid);
                return;
            }
            familyPopupEl.classList.toggle('sfd-show');
        };
        btnGroup.appendChild(familyBtn);

        // 游戏库按钮（精品游戏 / 系列游戏）
        const gamelibBtn = document.createElement('button');
        gamelibBtn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;background:rgba(6,207,190,0.12);border:1px solid rgba(6,207,190,0.2);border-radius:6px;color:#06cfbe;cursor:pointer;transition:all 0.2s;padding:0;';
        gamelibBtn.innerHTML = ICONS.grid;
        gamelibBtn.title = '游戏库';
        gamelibBtn.onmouseenter = () => { gamelibBtn.style.background = 'rgba(6,207,190,0.25)'; gamelibBtn.style.borderColor = 'rgba(6,207,190,0.4)'; };
        gamelibBtn.onmouseleave = () => { gamelibBtn.style.background = 'rgba(6,207,190,0.12)'; gamelibBtn.style.borderColor = 'rgba(6,207,190,0.2)'; };
        gamelibBtn.onclick = () => {
            if (!gamelibPopupEl) { showGameLibraryPopup(); return; }
            gamelibPopupEl.classList.toggle('sfd-show');
        };
        btnGroup.appendChild(gamelibBtn);

        // 把按钮组插到进度条后面
        progBar.insertAdjacentElement('afterend', btnGroup);

        // 4. 排序按钮区域美化
        const sortBox = titleBar.querySelector('.as-sortbox');
        if (sortBox) {
            sortBox.style.cssText = 'display:flex;align-items:center;gap:4px;';
            const sortLabel = sortBox.querySelector('.as-sortbox__label');
            if (sortLabel) sortLabel.style.cssText = 'font-size:11px;color:#94a3b8;';
            const sortTrigger = sortBox.querySelector('.as-sortbox__trigger');
            if (sortTrigger) sortTrigger.style.cssText = 'background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.15);border-radius:5px;color:#94a3b8;font-size:11px;padding:3px 8px;cursor:pointer;transition:all 0.2s;';
            const sortReverse = sortBox.querySelector('.as-sortbox__reverse');
            if (sortReverse) sortReverse.style.cssText = 'background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.15);border-radius:5px;color:#94a3b8;font-size:11px;padding:3px 6px;cursor:pointer;transition:all 0.2s;';
        }

        // 5. 管理好友列表 + 添加好友（带 SVG 图标 + tooltip）
        const manageBtn = titleBar.querySelector('#manage_friends_control');
        const addBtn = titleBar.querySelector('#add_friends_button');
        if (manageBtn && addBtn) {
            // 创建长胶囊容器
            const pillWrap = document.createElement('span');
            pillWrap.style.cssText = 'display:inline-flex;align-items:stretch;border-radius:14px;overflow:hidden;border:1px solid rgba(59,130,246,0.2);flex-shrink:0;margin-left:auto;order:98;';
            // 管理按钮（左半边）
            manageBtn.style.cssText = 'background:rgba(59,130,246,0.1)!important;background-image:none!important;color:#66c0f4!important;padding:3px 8px!important;cursor:pointer!important;border:none!important;display:inline-flex!important;align-items:center!important;gap:4px!important;transition:background 0.2s!important;white-space:nowrap!important;border-radius:0!important;box-shadow:none!important;text-shadow:none!important;line-height:normal!important;height:auto!important;font-size:11px!important;';
            manageBtn.title = '管理好友列表';
            const manageBtnSpan = manageBtn.querySelector('span');
            if (manageBtnSpan) {
                manageBtnSpan.style.cssText = 'display:inline-flex!important;align-items:center!important;gap:4px!important;background:none!important;color:inherit!important;font-size:11px!important;';
                manageBtnSpan.innerHTML = ICONS.manageList + '<span>' + ('管理好友') + '</span>';
            }
            manageBtn.onmouseenter = () => { manageBtn.style.background = 'rgba(59,130,246,0.2)'; };
            manageBtn.onmouseleave = () => { manageBtn.style.background = 'rgba(59,130,246,0.1)'; };
            // 添加按钮（右半边）
            addBtn.style.cssText = 'background:rgba(16,185,129,0.1)!important;background-image:none!important;color:#10b981!important;padding:3px 8px!important;cursor:pointer!important;border:none!important;display:inline-flex!important;align-items:center!important;gap:4px!important;transition:background 0.2s!important;white-space:nowrap!important;border-radius:0!important;box-shadow:none!important;text-shadow:none!important;line-height:normal!important;height:auto!important;font-size:11px!important;';
            addBtn.title = '添加好友';
            const addBtnSpan = addBtn.querySelector('span');
            if (addBtnSpan) {
                addBtnSpan.style.cssText = 'display:inline-flex!important;align-items:center!important;gap:4px!important;background:none!important;color:inherit!important;font-size:11px!important;';
                addBtnSpan.innerHTML = ICONS.userPlus + '<span>' + ('添加好友') + '</span>';
            }
            addBtn.onmouseenter = () => { addBtn.style.background = 'rgba(16,185,129,0.2)'; };
            addBtn.onmouseleave = () => { addBtn.style.background = 'rgba(16,185,129,0.1)'; };
            // 包裹两个按钮
            manageBtn.parentNode.insertBefore(pillWrap, manageBtn);
            pillWrap.appendChild(manageBtn);
            pillWrap.appendChild(addBtn);
        } else {
            if (manageBtn) {
                manageBtn.style.cssText = 'background:rgba(59,130,246,0.12)!important;border:1px solid rgba(59,130,246,0.2)!important;border-radius:20px!important;color:#66c0f4!important;font-size:11px!important;padding:4px 10px!important;cursor:pointer!important;transition:all 0.2s!important;display:inline-flex!important;align-items:center!important;gap:3px!important;';
                manageBtn.title = '管理好友列表';
            }
            if (addBtn) {
                addBtn.style.cssText = 'background:rgba(16,185,129,0.12)!important;border:1px solid rgba(16,185,129,0.2)!important;border-radius:20px!important;color:#10b981!important;font-size:11px!important;padding:4px 10px!important;cursor:pointer!important;transition:all 0.2s!important;display:inline-flex!important;align-items:center!important;gap:3px!important;';
                addBtn.title = '添加好友';
            }
        }

        // 6. 删除原有的右下角浮动触发按钮
        if (panelTrigger) panelTrigger.remove();
        if (familyTrigger) familyTrigger.remove();
        if (libraryTrigger) libraryTrigger.remove();
        if (gamelibTrigger) gamelibTrigger.remove();
    }

    // 初始化步骤统一兜底：name 标识步骤便于定位，任一步抛错仅记日志、不阻断后续步骤注册
    // （尤其必须保证 MutationObserver 自愈链一定被注册，否则脚本看似正常但已静默失效）
    function safeStep(name, fn) {
        try { fn(); } catch (e) { logger.error(`初始化步骤【${name}】失败: ${e?.message || e}`); }
    }

    function init() {
        if (!window.location.pathname.includes('/friends')) return;
        safeStep('界面初始化', initUI);

        // ===== Title Bar 美化 + 将三个触发按钮移入 =====
        safeStep('标题栏美化', beautifyTitleBar);

        // 首次使用无 API Key 时，自动弹出好友管理窗口并打开设置页（仅首次，之后改为静默，
        // 避免暂时不想配置 Key 的用户每次进页面都被强制弹窗）
        safeStep('首次使用提示', () => {
            if (!storage.getApiKey() && !GM_getValue('sfd_setup_hint_shown', false)) {
                GM_setValue('sfd_setup_hint_shown', true);
                panelEl.classList.add('sfd-show');
                startCacheCountdown(); // E20: 面板显示时恢复倒计时（隐藏时已停表）
                toggleSettings();
            }
        });

        safeStep('页面增强重放', () => {
            if (state.friends.data.length) {
                setTimeout(() => applyPageEnhancements(state.friends.data), 1000);
            }
        });

        // VAC 检查：先从缓存加载
        safeStep('VAC/等级缓存加载', () => {
            const apiKey = storage.getApiKey();
            if (apiKey) {
                loadVACFromCache();
                loadLevelFromCache();
            }
        });

        // 左侧导航（好友/已屏蔽/待处理邀请等）是 AJAX 客户端路由：切 tab 会整体重建内容区且不刷新页面，
        // 挂在内容区节点（.profile_friends_list）上的观察器会随容器替换而失联。挂到 document.body 永久存活，
        // 任何内容区重建都能被捕捉，统一走节流恢复链。
        safeStep('导航观察器注册', () => {
            const targetNode = document.body;
            // 滚动分页会分多批插入好友块，按 RENDER_THROTTLE_MS 节流，避免每批都触发全量增强
            let enhanceTimer = null;
            const REBUILD_SEL = '.friend_block_v2, .profile_friends.title_bar';
            const observer = new MutationObserver((mutationsList) => {
                let shouldUpdate = false;
                for (const mutation of mutationsList) {
                    if (mutation.type === 'childList') {
                        const added = Array.from(mutation.addedNodes);
                        if (added.some(node => node.nodeType === 1 && (node.matches(REBUILD_SEL) || node.querySelector(REBUILD_SEL)))) {
                            shouldUpdate = true; break;
                        }
                    }
                }
                if (!shouldUpdate || enhanceTimer) return;
                enhanceTimer = setTimeout(() => {
                    enhanceTimer = null;
                    // 自愈：title_bar 节点保留但内部被 Steam 局部清空时，防重入标记与实际状态不一致 → 清除标记强制重放
                    const curTb = document.querySelector('.profile_friends.title_bar');
                    if (curTb && curTb.dataset.sfdBeautified && !curTb.querySelector('.sfd-title-btn-group')) delete curTb.dataset.sfdBeautified;
                    // 内容区重建后 title_bar 是全新节点（dataset 防重入标记随之失效）→ 重新注入三个主面板按钮/进度条/美化
                    beautifyTitleBar();
                    // 好友块增强（天数/旗帜/等级/在线状态/VAC 徽章）
                    if (state.friends.data.length) applyPageEnhancements(state.friends.data);
                    // VAC 盾牌与等级角标重放（缓存缺失时自动增量补查）
                    if (storage.getApiKey()) { loadVACFromCache(); loadLevelFromCache(); }
                }, RENDER_THROTTLE_MS);
            });
            observer.observe(targetNode, { childList: true, subtree: true });
            state.ui.disposers.push(() => observer.disconnect());
        });

        window.addEventListener('beforeunload', () => {
            // beforeunload 冲刷：避免卸载时丢掉还在定时器窗口内的待写缓存
            try { _capsuleBk.flush(); _capsuleHdrBk.flush(); _capsuleVertBk.flush(); } catch (e) { logger.silent('卸载冲刷封面GM备份失败', e); }
            try { _zhCacheWriter.flush(); } catch (e) { logger.silent('卸载冲刷中文封面缓存失败', e); }
            try { _flushStressDetectWrites(); } catch (e) { logger.silent('卸载冲刷预购检测缓存失败', e); }
            state.ui.disposers.forEach(d => d());
            state.ui.disposers = [];
        });
    }

    // 启动链：IndexedDB 加载 → GM 备份回补 → 封面缓存恢复 → 初始化 UI。
    // 每步独立捕获异常：任何一步失败都不阻断后续步骤（存储降级为内存/GM 镜像），避免脚本静默失效
    (async function _boot() {
        // 商店页：运行家庭数据桥接（同源 /um/ 同步到 GM 缓存），家庭管理页额外注入入口按钮
        if (_IS_STORE_PAGE) {
            // 排除 API/工具路径（对齐 SteamDB manifest 排除项）：这些页面不注入 UI、不做家庭桥接
            const _p = location.pathname;
            if (_p.indexOf('/actions/') === 0 || _p.indexOf('/api/') === 0 || _p.indexOf('/dynamicstore/') === 0 || _p.indexOf('/login/') === 0 || _p.indexOf('/widget') === 0) return;
            watchBridgeRequestsOnStore();
            await runStoreFamilyBridge(location.search.indexOf('sfd_sync=1') !== -1);
            if (location.pathname.indexOf('/account/familymanagement') !== -1) {
                const sid = storage.getSteamId() || steamIdFromCookie();
                if (sid) injectFamilyPageToolbar(sid);
            }
            return;
        }
        try { await _loadIDBCache(); } catch (e) { logger.error('IndexedDB 缓存加载失败', e); }
        try { _restoreGMBackup(); } catch (e) { logger.error('GM 备份回补失败', e); }
        try { _restoreCapsuleCache(); _restoreZhCapsuleCache(); } catch (e) { logger.error('封面缓存恢复失败', e); }
        // 存储镜像已就绪，重新快照中文名缓存（求值期的初次快照发生在 IndexedDB 加载前，为空对象）
        _gameNameCache = storage.getGameNameCache() || {};
        try { init(); } catch (e) { logger.error('UI 初始化失败', e); }
        logStorageSize();
        // 请求持久化存储，防止浏览器在存储压力下自动清理好友数据（默认 best-effort 策略可被逐出）
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().then(granted => {
                if (granted) console.log('%c[SFD] 持久化存储已启用，缓存数据不会被浏览器自动清理', 'color:#34d399');
            }).catch(() => {});
        }
    })();

})();