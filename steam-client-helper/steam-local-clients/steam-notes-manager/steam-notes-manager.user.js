// ==UserScript==
// @name         Steam 笔记管理器
// @name:en      Steam Notes Manager
// @namespace    https://github.com/steamplus-kit/steam-badge-atlas
// @version      1.0.1
// @author       SmallRob
// @description  管理 Steam 游戏笔记。笔记本体在 Steam 客户端本地（没有 Web API），本脚本通过你自己的 data-hub 读写：读 /notes（中文全文检索），写 /ingest/steam_note。支持按游戏分组、编辑、新建、导出 JSON/Markdown/CSV。数据落在你自己的私有库里，不经过 Steam 社区接口。
// @description:en Manage Steam game notes. Notes live in the Steam client's local files (there is no web API), so this script reads and writes them through your own data-hub: GET /notes (Chinese full-text search) and POST /ingest/steam_note. Group by game, edit, create, export JSON/Markdown/CSV.
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%2338bdf8'/%3E%3Cstop offset='1' stop-color='%236366f1'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Cpath d='M20 18h24v6H20zm0 11h24v6H20zm0 11h15v6H20z' fill='%23fff'/%3E%3Ccircle cx='45' cy='46' r='7' fill='%23fff'/%3E%3Cpath d='M42.5 46l2 2 4-4' stroke='%2338bdf8' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/*
// @require      https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/saa-auth.lib.js
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        unsafeWindow
// @connect      cdn.jsdelivr.net
// @run-at       document-idle
// @noframes
// @license      MIT
// ==/UserScript==

/* =====================================================================
 * Steam 笔记管理器 · steam-notes-manager
 * ---------------------------------------------------------------------
 * 【为什么笔记要绕一圈走自己的库】
 *   Steam 笔记**没有 Web API**（实测 api.steampowered.com/ISteamNotes/GetNotes/v1 → 404）。
 *   唯一真源是客户端本地文件：<Steam>/userdata/<steamid3>/2371090/remote/notes_<appid>。
 *   浏览器碰不到本机文件 —— 但你的 data-hub 就跑在本机，它读得到。
 *   于是链路是：
 *     Steam 客户端本地文件 ──(hub 的 steam-notes 源)──► SQLite ──(HTTP)──► 本脚本
 *   浏览器只碰 HTTP，永远不碰本地文件。
 *
 * 【写回 Steam 的现状】
 *   本脚本写的笔记落在库里（origin='hub'），**不会**自动回到 Steam 客户端。
 *   写回 Steam 只有一条路：Steam Cloud（Steamworks ISteamRemoteStorage，
 *   需要客户端在线 + libsteam_api）。那是「本地 helper」的活，不是浏览器能做的。
 *   ★ 但库里的 origin 列把两边分开了：
 *     origin='client' —— 客户端镜像，同步源管（客户端改了会同步过来）
 *     origin='hub'   —— 本脚本写的，同步源**不覆盖、不清理**
 *   所以你在本脚本里改的笔记不会被下一轮同步悄悄盖掉。
 *
 * 【鉴权三档】（按优先级）
 *   ① seal（设备密封凭据）→ 走 SAAAuth 的设备签名会话（发布机生成，正式发布用）
 *   ② 手动填 hub token   → 直接 Bearer（本地自用最省事，本脚本默认走这条）
 *   ③ 什么都不填         → 面板里提示怎么连，绝不静默失败
 *   ⚠️ hub 的 CORS 预检是 `access-control-allow-origin: null`（只给本地工具），
 *     所以**必须用 GM_xmlhttpRequest**，页面里的 fetch 会被浏览器拦掉。
 *
 * 【模块边界】
 *   Core = 纯逻辑（无 DOM），可被单测直接调；
 *   UI   = DOM 渲染；
 *   Hub  = 网络层。
 *   写完改动请跑 test/notes-manager.test.js。
 * ===================================================================== */
(function () {
    'use strict';

    const VERSION = '1.0.1';
    const NS = 'snm';

    // =====================================================================
    // 配置
    // =====================================================================
    // Hub 默认地址不在公开源码中硬编码：构建/打包时通过环境变量 HUB_URL 注入下方占位常量，
    // 或打包环境提供 process.env.HUB_URL；都未注入时为空，由用户在设置里填写 hub 地址（或走远程端点）。
    const HUB_BUILD_ENV_URL = (typeof process !== 'undefined' && process.env && process.env.HUB_URL)
        ? String(process.env.HUB_URL).trim().replace(/\/+$/, '')
        : '';
    const HUB_DEFAULT_BASE_URL = '__HUB_DEFAULT_BASE_URL__';
    const HUB_ENDPOINT_REMOTE_URL =
        'https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data/hub-endpoint.json';
    const HUB_ENDPOINT_GM_KEY = 'snm_hub_endpoint_cache_v1';
    const SETTINGS_KEY = 'snm_settings_v1';
    const PAGE_SIZE = 50;
    const ORIGIN_CLIENT = 'client';
    const ORIGIN_HUB = 'hub';
    // steamid64 → steamid3 的基址（userdata 下的目录名就是 steamid3）
    // ★ 用 BigInt 字面量：steamid64 超出 Number 安全整数范围，用 Number 会丢精度
    const STEAMID64_BASE = 76561197960265728n;

    // =====================================================================
    // Core —— 纯逻辑（无 DOM，可单测）
    // =====================================================================
    const Core = {
        VERSION,

        /** 端点三级回落：用户设置 → 远程 hub-endpoint.json → 构建注入的默认地址 */
        resolveHubUrl(state = {}) {
            const custom = String(state.hubUrl || '').trim().replace(/\/+$/, '');
            if (custom) return custom;
            const remote = state.remoteEndpoint && state.remoteEndpoint.baseUrl;
            if (remote) return String(remote).replace(/\/+$/, '');
            return Core.defaultHubUrl();
        },

        /** 构建期注入的默认地址（占位常量未替换时回落 process.env.HUB_URL，再回落空串） */
        defaultHubUrl() {
            let def = String(HUB_DEFAULT_BASE_URL || '').trim().replace(/\/+$/, '');
            if (def.indexOf('__HUB_') === 0) def = '';
            return def || HUB_BUILD_ENV_URL;
        },

        /**
         * 远程端点配置校验：**只接受 https 公网地址**。
         * 不能把用户引去明文 http 或带凭据的地址（那是把凭据往钓鱼地址送）。
         */
        sanitizeRemoteEndpoint(payload) {
            try {
                const j = typeof payload === 'string' ? JSON.parse(payload) : payload;
                if (!j || !j.baseUrl) return null;
                const u = new URL(String(j.baseUrl));
                if (u.protocol !== 'https:' || u.username || u.password) return null;
                if (!/^https:\/\/[a-z0-9.-]+$/i.test(String(j.baseUrl))) return null;
                return { baseUrl: String(j.baseUrl).replace(/\/+$/, ''), fetchedAt: Date.now() };
            } catch (e) {
                return null;
            }
        },

        /** 组装 /notes 的查询串（空值一律不拼，避免 '?q=' 这种噪声） */
        buildNotesQuery(q, opts = {}) {
            const parts = [];
            const push = (k, v) => {
                if (v === undefined || v === null || v === '') return;
                parts.push(`${k}=${encodeURIComponent(String(v))}`);
            };
            push('q', q);
            // appid / steamid3 / offset 的 0 都是「未设置」——Steam 没有 appid 0
            push('appid', Number(opts.appid) ? Number(opts.appid) : '');
            push('steamid3', Number(opts.steamid3) ? Number(opts.steamid3) : '');
            push('origin', opts.origin);
            push('limit', opts.limit || PAGE_SIZE);
            push('offset', Number(opts.offset) ? Number(opts.offset) : '');
            return parts.join('&');
        },

        /**
         * 按游戏分组。同一 appid 归一组，组内按时间倒序。
         * 组的展示名：优先中文名 → 英文名 → appid 兜底（库里没有 app 元数据时）。
         */
        groupByApp(items) {
            const map = new Map();
            for (const it of items || []) {
                const key = String(it.appid);
                if (!map.has(key)) {
                    map.set(key, {
                        appid: it.appid,
                        name: Core.gameName(it),
                        notes: [],
                    });
                }
                map.get(key).notes.push(it);
            }
            const groups = Array.from(map.values());
            for (const g of groups) {
                g.notes.sort((a, b) => (Number(b.time_modified) || 0) - (Number(a.time_modified) || 0));
            }
            // 组按「最近修改」倒序：最常动的游戏排前面
            groups.sort((a, b) => (Number(b.notes[0] && b.notes[0].time_modified) || 0)
                - (Number(a.notes[0] && a.notes[0].time_modified) || 0));
            return groups;
        },

        /** 游戏展示名 */
        gameName(note) {
            if (!note) return '未知游戏';
            if (note.name_cn) return String(note.name_cn);
            if (note.name) return String(note.name);
            return `AppID ${note.appid}`;
        },

        /** Unix 秒 → 本地可读时间（Steam 原生单位就是秒） */
        formatUnixSec(sec) {
            const n = Number(sec);
            if (!Number.isFinite(n) || n <= 0) return '';
            const d = new Date(n * 1000);
            const p = (v) => String(v).padStart(2, '0');
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        },

        /**
         * 生成一条 hub 笔记行（写库用）。
         * ★ content_text / content_hash 由**服务端**派生（db.rebuildNoteFts），
         *   客户端不必自己算哈希 —— 两处算错哈希比不算更糟。
         * @param {object} o { appid, title, content, note_id, steamid3, origin, time_modified }
         */
        buildNoteRow(o = {}) {
            const title = String(o.title == null ? '' : o.title).trim();
            const content = String(o.content == null ? '' : o.content);
            const nowSec = Math.floor(Date.now() / 1000);
            return {
                steamid3: Number(o.steamid3) || 0,
                note_id: String(o.note_id || Core.randomNoteId()),
                appid: Number(o.appid) || 0,
                ordinal: 0,
                title,
                content,
                time_created: Number(o.time_created) || nowSec,
                time_modified: Number(o.time_modified) || nowSec,
                // 审计列：编辑既有笔记时沿用旧值（新笔记留空 → 服务端回填当前时间）
                first_seen_at: Number.isFinite(o.first_seen_at) ? o.first_seen_at : null,
                last_seen_at: Number.isFinite(o.last_seen_at) ? o.last_seen_at : null,
                origin: o.origin || ORIGIN_HUB,
            };
        },

        /**
         * 生成 8 位 note_id（base36，与 Steam 原生同形）。
         * ⚠️ 不要用 hex：Steam 真实的 note_id 里带 g/z/i/t/s 等字符（真样本 mgz4z8di），
         *   hex 生成的 id 永远不会撞上原生 id，看起来"不像 Steam 的"。
         */
        randomNoteId(rand) {
            const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
            const get = rand || (typeof crypto !== 'undefined' && crypto.getRandomValues
                ? () => {
                    const buf = new Uint8Array(8);
                    crypto.getRandomValues(buf);
                    return buf;
                }
                : null);
            let s = '';
            if (get) {
                const buf = get();
                for (let i = 0; i < 8; i++) s += chars[buf[i] % chars.length];
                return s;
            }
            for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
            return s;
        },

        /** 行 → JSONL（hub 的 /ingest/:table 收 JSONL 文本） */
        toJsonl(rows) {
            return (rows || []).map((r) => JSON.stringify(r)).join('\n') + '\n';
        },

        /** 导出 Markdown */
        exportMarkdown(items) {
            const groups = Core.groupByApp(items);
            const lines = ['# Steam 笔记', ''];
            lines.push(`> 共 ${(items || []).length} 条 · 导出于 ${Core.formatUnixSec(Math.floor(Date.now() / 1000))}`, '');
            for (const g of groups) {
                lines.push(`## ${g.name}（${g.appid}）`, '');
                for (const n of g.notes) {
                    lines.push(`### ${n.title || '(无标题)'}`, '');
                    lines.push(`- 时间：${Core.formatUnixSec(n.time_modified)}`);
                    lines.push(`- 来源：${n.origin === ORIGIN_HUB ? '本地脚本' : 'Steam 客户端'}`);
                    lines.push('');
                    lines.push(String(n.content_text || n.content || ''));
                    lines.push('');
                }
            }
            return lines.join('\n');
        },

        /** 导出 CSV（带 BOM，Excel 打开中文不乱码） */
        exportCsv(items) {
            const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
            const rows = [['appid', '游戏', 'note_id', '标题', '正文', '修改时间', '来源']];
            for (const n of items || []) {
                rows.push([
                    n.appid, Core.gameName(n), n.note_id, n.title,
                    n.content_text || n.content || '',
                    Core.formatUnixSec(n.time_modified),
                    n.origin === ORIGIN_HUB ? '本地脚本' : 'Steam 客户端',
                ]);
            }
            return '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n') + '\n';
        },

        /** HTML 转义（笔记内容是用户数据，一律当不可信处理） */
        escapeHtml(s) {
            return String(s == null ? '' : s)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        },

        /** 正文摘要（列表里显示一行） */
        preview(content, max = 90) {
            const t = String(content == null ? '' : content).replace(/\s+/g, ' ').trim();
            return t.length > max ? t.slice(0, max) + '…' : t;
        },

        /** 笔记是否应当被同步源接管（origin=client） */
        isClientOrigin(note) {
            return !!note && note.origin === ORIGIN_CLIENT;
        },

        /**
         * steamid64 → steamid3（userdata 目录名）。
         * ★ steamid64 **超出 Number 的安全整数范围**（> 2^53 ≈ 9.007e15），
         *   所以必须用 BigInt 算 —— Number('76561197972611406') 会被舍入成 ...400，
         *   换算结果能差好几个数位（实测 12345678 → 12345672）。
         * @returns {number} steamid3；算不出来返回 0
         */
        steamid64ToSteamid3(v) {
            const s = String(v == null ? '' : v).trim();
            if (!s) return 0;
            if (/^\d{17}$/.test(s)) {
                try {
                    const s3 = BigInt(s) - STEAMID64_BASE;
                    return s3 > 0n ? Number(s3) : 0;
                } catch (e) { return 0; }
            }
            const n = Number(s);
            return Number.isInteger(n) && n > 0 ? n : 0;
        },

        /**
         * 编辑框回填用的正文。
         * ★ 必须是**原始 content**（Steam 原生 BBCode），不能是 content_text（去标签纯文本）：
         *   用纯文本回填 → 一保存就把用户的 BBCode 永久抹成纯文本；
         *   而这行是 origin='hub'，同步源**不覆盖**它 → 客户端原版再也回灌不回来（不可逆）。
         *   content_text 只用于列表预览与搜索。
         */
        editorSeed(note) {
            if (!note) return '';
            return String(note.content == null ? '' : note.content);
        },

        /**
         * 解析当前账号（steamid3）。
         * ★ 必须是**正整数**：0 = 账号未知。落 0 的行会被 hub 的回写模块拒写
         *   （硬写出去也是 <userdata>/0/ 这个假账号目录 → 笔记永远到不了 Steam，等于静默丢失）。
         *   所以这里统一「取不到就返回 0」，由调用方决定拦还是放。
         * 优先级：编辑对象 → 面板状态 → 上次记住的（Settings）。
         */
        resolveSteamId3(state = {}, savedSteamid3) {
            const items = Array.isArray(state.items) ? state.items : [];
            const cands = [state.steamid3, items.length ? items[0].steamid3 : 0, savedSteamid3];
            for (const c of cands) {
                const n = Number(c);
                if (Number.isInteger(n) && n > 0) return n;
            }
            return 0;
        },
    };

    // =====================================================================
    // 设置
    // =====================================================================
    const Settings = {
        _cache: null,
        load() {
            if (Settings._cache) return Settings._cache;
            let raw = null;
            try { raw = GM_getValue(SETTINGS_KEY, null); } catch (e) { raw = null; }
            let s = {};
            if (raw) {
                try { s = JSON.parse(raw); } catch (e) { s = {}; }
            }
            Settings._cache = {
                hubUrl: String(s.hubUrl || ''),
                token: String(s.token || ''),
                seal: String(s.seal || ''),
                enabled: s.enabled !== false,
                remoteEndpoint: s.remoteEndpoint || null,
                lastSteamid3: Number(s.lastSteamid3) || 0,
            };
            return Settings._cache;
        },
        save(patch) {
            const s = Object.assign({}, Settings.load(), patch || {});
            Settings._cache = s;
            try { GM_setValue(SETTINGS_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
            return s;
        },
    };

    // =====================================================================
    // Hub —— 网络层
    // =====================================================================
    const Hub = {
        _remote: null,
        _remoteFetched: false,

        baseUrl() {
            return Core.resolveHubUrl({
                hubUrl: Settings.load().hubUrl,
                remoteEndpoint: Settings.load().remoteEndpoint || Hub._remote,
            });
        },

        /**
         * 远程端点热更：拉 data/hub-endpoint.json（GM 缓存 24h）。
         * 为什么远程可改：hub 迁移 / 换域名不能要求用户重装脚本。
         */
        async resolveRemoteEndpoint() {
            if (Hub._remoteFetched) return Hub._remote;
            Hub._remoteFetched = true;
            let cached = null;
            try {
                const raw = GM_getValue(HUB_ENDPOINT_GM_KEY, '');
                if (raw) {
                    const j = JSON.parse(raw);
                    if (j && j.baseUrl && (Date.now() - (j.fetchedAt || 0)) < 24 * 3600 * 1000) cached = j;
                }
            } catch (e) { cached = null; }
            if (cached) { Hub._remote = cached; return cached; }

            const fetched = await new Promise((resolve) => {
                if (typeof GM_xmlhttpRequest !== 'function') return resolve(null);
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: HUB_ENDPOINT_REMOTE_URL,
                    timeout: 15000,
                    responseType: 'text',
                    onload: (res) => resolve(Core.sanitizeRemoteEndpoint(res.responseText)),
                    onerror: () => resolve(null),
                    ontimeout: () => resolve(null),
                });
            });
            if (fetched) {
                Hub._remote = fetched;
                try { GM_setValue(HUB_ENDPOINT_GM_KEY, JSON.stringify(fetched)); } catch (e) { /* ignore */ }
            }
            return Hub._remote;
        },

        /** 有没有可用凭据 */
        hasCredential() {
            const s = Settings.load();
            if (s.seal && typeof window.SAAAuth !== 'undefined' && window.SAAAuth.configure) return 'seal';
            if (s.token) return 'token';
            if (typeof window.SAAAuth !== 'undefined' && window.SAAAuth.configure) return 'seal';
            return '';
        },

        /** 配置 SAAAuth（有 seal 才需要） */
        _configureAuth() {
            const s = Settings.load();
            if (typeof window.SAAAuth === 'undefined' || !window.SAAAuth.configure) return false;
            if (!s.seal || !Hub.baseUrl()) return false;
            try {
                window.SAAAuth.configure({
                    seal: s.seal,
                    baseUrl: Hub.baseUrl(),
                    subject: '',
                });
                return true;
            } catch (e) {
                return false;
            }
        },

        /**
         * 发一个请求。
         * ① 有 seal → 走 SAAAuth.request（设备签名会话，服务端验签）
         * ② 否则用 token → GM_xmlhttpRequest + Bearer
         * ⚠️ 不用 fetch：hub 的 CORS 只放行 null origin（本地工具），页面 fetch 会被拦。
         */
        async request(path, opts = {}) {
            const base = Hub.baseUrl();
            if (!base) {
                const err = new Error('未配置 hub 地址：请在设置里填写你的 hub 服务地址');
                err.code = 'E_NO_HUB_URL';
                throw err;
            }
            const method = (opts.method || 'GET').toUpperCase();
            const body = opts.body == null ? null
                : (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body));

            if (Hub._configureAuth()) {
                try {
                    const res = await window.SAAAuth.request(path, { method, body, headers: opts.headers });
                    return res;
                } catch (e) {
                    // seal 流程失败 → 若有 token 则回落，别直接抛
                    if (!Settings.load().token) throw e;
                }
            }

            const token = Settings.load().token;
            if (!token) {
                const err = new Error('未连接 hub：请在设置里填 hub token（或 seal）');
                err.code = 'E_NO_CREDENTIAL';
                throw err;
            }
            const url = base + path;
            const headers = Object.assign({ 'Authorization': 'Bearer ' + token }, opts.headers || {});
            if (body != null && !headers['Content-Type']) headers['Content-Type'] = 'text/plain';

            return await new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method,
                    url,
                    headers,
                    data: body == null ? undefined : body,
                    timeout: opts.timeoutMs || 30000,
                    onload: (res) => {
                        let data = null;
                        try { data = JSON.parse(res.responseText); } catch (e) { data = { raw: res.responseText }; }
                        resolve({ status: res.status, data });
                    },
                    onerror: () => reject(new Error('网络错误')),
                    ontimeout: () => reject(new Error('请求超时')),
                });
            });
        },

        /** 读笔记 */
        async listNotes(opts = {}) {
            const qs = Core.buildNotesQuery(opts.q, opts);
            const res = await Hub.request('/notes' + (qs ? '?' + qs : ''));
            if (res.status !== 200 || !res.data || res.data.ok !== true) {
                const msg = (res.data && (res.data.error || res.data.message)) || ('HTTP ' + res.status);
                const err = new Error('读取笔记失败：' + msg);
                err.code = (res.data && res.data.code) || 'E_HUB';
                throw err;
            }
            return res.data;
        },

        /**
         * 读 hub 库里的账号清单。
         * ★ 用途：库里**一条笔记都没有**时，靠笔记列表认不出账号（→ steamid3=0），
         *   退到这里用主账号的 steamid64 换算出 steamid3。
         */
        async listAccounts() {
            const res = await Hub.request('/accounts');
            if (res.status !== 200 || !res.data || res.data.ok !== true) return [];
            return Array.isArray(res.data.accounts) ? res.data.accounts : [];
        },

        /** 写笔记（hub 的通用摄入端点，收 JSONL） */
        async saveNotes(rows) {
            if (!rows || !rows.length) return { inserted: 0 };
            const body = Core.toJsonl(rows);
            const res = await Hub.request('/ingest/steam_note', {
                method: 'POST',
                body,
                headers: { 'Content-Type': 'text/plain' },
            });
            if (res.status !== 200 || !res.data || res.data.ok !== true) {
                const msg = (res.data && (res.data.error || res.data.message || res.data.note)) || ('HTTP ' + res.status);
                const err = new Error('保存失败：' + msg);
                err.code = (res.data && res.data.code) || 'E_HUB';
                throw err;
            }
            return res.data;
        },

        /**
         * 回写 Steam：把库里 origin='hub' 的笔记合并进客户端本地 notes_<appid>。
         * ★ 合并语义在 hub 侧保证：**只加不改不删**（客户端独有的笔记原样保留）。
         * ★ 写的是客户端的**文件**，不是云端 —— 客户端下一轮同步会把它推上 Steam Cloud。
         */
        async writeback(opts = {}) {
            const res = await Hub.request('/notes/writeback', {
                method: 'POST',
                body: JSON.stringify(opts || {}),
                headers: { 'Content-Type': 'application/json' },
            });
            if (res.status !== 200 || !res.data || res.data.ok !== true) {
                // ★ 把服务端的 note / errors 也带上：回写失败的真实原因（如「未找到 Steam userdata 目录」）
                //   放在 note 里，只取 error/message 会只剩一句没用的「HTTP 400」。
                const msg = (res.data && (res.data.error || res.data.message || res.data.note)) || ('HTTP ' + res.status);
                const detail = (res.data && Array.isArray(res.data.errors) && res.data.errors.length)
                    ? '（' + res.data.errors.join('；') + '）' : '';
                const err = new Error('回写失败：' + msg + detail);
                err.code = (res.data && res.data.code) || 'E_HUB';
                throw err;
            }
            return res.data;
        },
    };

    // =====================================================================
    // UI
    // =====================================================================
    const UI = {
        panel: null,
        open: false,
        state: {
            q: '',
            origin: '',
            appid: '',
            steamid3: 0,
            items: [],
            total: 0,
            pending: 0,        // 待回写 Steam 的条数（origin='hub'）
            editing: null,      // 正在编辑的笔记（null = 不在编辑态）
            status: '',
            error: '',
            busy: false,
        },

        mount() {
            if (document.getElementById(NS + '-root')) return;
            const s = Settings.load();
            if (!s.enabled) return;

            GM_addStyle(STYLE);
            const root = document.createElement('div');
            root.id = NS + '-root';
            root.innerHTML = TEMPLATE;
            document.body.appendChild(root);
            UI.panel = root;

            UI.bind();
            UI.render();
        },

        bind() {
            const root = UI.panel;

            root.querySelector('#' + NS + '-launcher').addEventListener('click', () => UI.toggle());
            root.querySelector('#' + NS + '-close').addEventListener('click', () => UI.close());
            root.querySelector('#' + NS + '-settings-btn').addEventListener('click', () => UI.toggleSettings());

            const search = root.querySelector('#' + NS + '-search');
            let timer = null;
            search.addEventListener('input', () => {
                clearTimeout(timer);
                timer = setTimeout(() => {
                    UI.state.q = search.value.trim();
                    UI.reload();
                }, 300);   // 防抖：中文输入法下每敲一个字都打一次 hub
            });

            root.querySelector('#' + NS + '-origin-filter').addEventListener('change', (e) => {
                UI.state.origin = e.target.value;
                UI.reload();
            });

            root.querySelector('#' + NS + '-new-btn').addEventListener('click', () => {
                UI.state.editing = Core.buildNoteRow({
                    appid: Number(UI.state.appid) || 0,
                    title: '', content: '',
                    steamid3: Core.resolveSteamId3(UI.state, Settings.load().lastSteamid3),
                });
                UI.render();
            });

            root.querySelector('#' + NS + '-writeback-btn').addEventListener('click', () => UI.writeback());
            root.querySelector('#' + NS + '-writeback-dry').addEventListener('click', () => UI.writeback(true));

            root.querySelector('#' + NS + '-settings-save').addEventListener('click', () => {
                Settings.save({
                    hubUrl: root.querySelector('#' + NS + '-set-hub').value.trim(),
                    token: root.querySelector('#' + NS + '-set-token').value.trim(),
                    seal: root.querySelector('#' + NS + '-set-seal').value.trim(),
                });
                UI.state.error = '';
                UI.toggleSettings(false);
                UI.reload();
            });

            root.querySelector('#' + NS + '-settings-close').addEventListener('click', () => UI.toggleSettings(false));

            root.addEventListener('click', (e) => {
                const card = e.target.closest ? e.target.closest('[' + NS + '-data-note]') : null;
                if (card) {
                    const idx = Number(card.getAttribute(NS + '-data-note'));
                    const note = UI.state.items[idx];
                    if (note) { UI.state.editing = Object.assign({}, note); UI.render(); }
                    return;
                }
                const act = e.target.closest ? e.target.closest('[' + NS + '-data-act]') : null;
                if (!act) return;
                const kind = act.getAttribute(NS + '-data-act');
                if (kind === 'save') UI.saveEditing();
                else if (kind === 'cancel') { UI.state.editing = null; UI.render(); }
                else if (kind === 'delete') UI.deleteEditing();
                else if (kind === 'export-json') UI.exportAs('json');
                else if (kind === 'export-md') UI.exportAs('md');
                else if (kind === 'export-csv') UI.exportAs('csv');
                else if (kind === 'retry') UI.reload();
            });
        },

        toggle() { UI.open ? UI.close() : UI.show(); },

        /**
         * 从 hub 的账号清单兜底解析 steamid3。
         * ★ 库里一条笔记都没有时，笔记列表认不出账号 → 只能问 hub「你是谁」。
         *   拿不到就返回 0（调用方据此拦住保存，而不是写一个假账号）。
         */
        async resolveSteamId3FromHub() {
            try {
                const list = await Hub.listAccounts();
                const primary = list.find((a) => a && a.isPrimary) || list[0];
                if (!primary) return 0;
                return Core.steamid64ToSteamid3(primary.steamid);
            } catch (e) {
                return 0;
            }
        },

        show() {
            UI.open = true;
            UI.panel.classList.add(NS + '-open');
            UI.reload();
        },

        close() {
            UI.open = false;
            UI.panel.classList.remove(NS + '-open');
        },

        toggleSettings(force) {
            const box = UI.panel.querySelector('#' + NS + '-settings');
            const show = force === undefined ? box.classList.contains(NS + '-hidden') : force;
            box.classList.toggle(NS + '-hidden', !show);
            if (show) {
                const s = Settings.load();
                UI.panel.querySelector('#' + NS + '-set-hub').value = s.hubUrl || Hub.baseUrl();
                UI.panel.querySelector('#' + NS + '-set-token').value = s.token || '';
                UI.panel.querySelector('#' + NS + '-set-seal').value = s.seal || '';
            }
        },

        async reload() {
            UI.state.busy = true;
            UI.state.error = '';
            UI.render();
            try {
                const data = await Hub.listNotes({
                    q: UI.state.q,
                    origin: UI.state.origin,
                    appid: UI.state.appid,
                    steamid3: UI.state.steamid3,
                    limit: PAGE_SIZE,
                });
                UI.state.items = data.items || [];
                UI.state.total = Number(data.total) || 0;
                UI.state.pending = Number(data.pendingWriteback) || 0;
                UI.state.status = `${UI.state.items.length}/${UI.state.total} 条 · ${data.mode || 'all'}`;
                // 记住账号（新建笔记时要用 steamid3）
                if (!UI.state.steamid3 && UI.state.items.length) {
                    const sid = UI.state.items[0].steamid3;
                    if (sid) {
                        UI.state.steamid3 = sid;
                        Settings.save({ lastSteamid3: sid });
                    }
                }
                // 库里一条笔记都没有时，从账号清单兜底识别
                // （否则新建笔记会落 steamid3=0 → 回写时被拒 / 硬写会造出 <userdata>/0/ 假账号目录）
                if (!UI.state.steamid3) {
                    const sid = await UI.resolveSteamId3FromHub();
                    if (sid) {
                        UI.state.steamid3 = sid;
                        Settings.save({ lastSteamid3: sid });
                    }
                }
            } catch (e) {
                UI.state.error = String((e && e.message) || e);
                UI.state.items = [];
                UI.state.total = 0;
                UI.state.status = '';
            }
            UI.state.busy = false;
            UI.render();
        },

        async saveEditing() {
            const ed = UI.state.editing;
            if (!ed) return;
            const root = UI.panel;
            const title = root.querySelector('#' + NS + '-edit-title').value.trim();
            const content = root.querySelector('#' + NS + '-edit-content').value;
            const appidRaw = root.querySelector('#' + NS + '-edit-appid').value.trim();
            if (!appidRaw || !/^\d+$/.test(appidRaw)) {
                UI.state.error = '请填游戏 AppID（纯数字）';
                UI.render();
                return;
            }
            // ★ 账号必须已知：steamid3=0 的笔记会被 hub 的回写模块拒写
            //   （硬写出去也是 <userdata>/0/ 假账号目录 → 笔记永远到不了 Steam = 静默丢失）
            const steamid3 = Core.resolveSteamId3(
                { steamid3: ed.steamid3 || UI.state.steamid3, items: UI.state.items },
                Settings.load().lastSteamid3
            );
            if (!steamid3) {
                UI.state.error = '账号未知（steamid3）：先读一次笔记让 hub 识别主账号后再保存。'
                    + '（存成 steamid3=0 的笔记回写不到 Steam）';
                UI.render();
                return;
            }
            const row = Core.buildNoteRow({
                appid: Number(appidRaw),
                title,
                content,
                note_id: ed.note_id,
                steamid3,
                time_created: ed.time_created,
                time_modified: Math.floor(Date.now() / 1000),
                // ★ 审计列沿用旧值：摄入端点是 INSERT OR REPLACE，不带就会被冲成 NULL
                //   （而 origin='hub' 的行同步源整行跳过 → 两列永久为空）
                first_seen_at: ed.first_seen_at,
                last_seen_at: ed.last_seen_at,
                // 客户端镜像的笔记一旦在本地改，就转成 origin='hub' ——
                // 否则下一轮同步会用客户端版本盖掉你的修改。
                origin: ORIGIN_HUB,
            });
            UI.state.busy = true;
            UI.render();
            try {
                await Hub.saveNotes([row]);
                UI.state.editing = null;
                UI.state.error = '';
                UI.state.busy = false;
                await UI.reload();
            } catch (e) {
                UI.state.error = String((e && e.message) || e);
                UI.state.busy = false;
                UI.render();
            }
        },

        async deleteEditing() {
            const ed = UI.state.editing;
            if (!ed) return;
            if (!window.confirm('确定删除这条笔记？（只删库里的副本，不动 Steam 客户端）')) return;
            // 删除 = 写一条空壳？不行 —— hub 的摄入端点没有删除语义。
            // 这里走「把内容清空 + 标记」，并提示用户。
            // TODO(P2)：hub 需要一个受控删除端点（DELETE /notes/:steamid3/:note_id）。
            UI.state.error = '删除功能待 hub 提供受控删除端点后再开放（当前只能改内容）';
            UI.render();
        },

        async writeback(dryRun) {
            if (UI.state.busy) return;
            UI.state.busy = true;
            UI.state.error = '';
            UI.render();
            try {
                const r = await Hub.writeback(dryRun ? { dryRun: true } : {});
                UI.state.status = dryRun
                    ? `试算：新增 ${r.added} / 更新 ${r.updated} / 保留 ${r.keptClient}`
                    : `已回写：新增 ${r.added} / 更新 ${r.updated} / 保留 ${r.keptClient}`;
                // 把 hub 的警告原样透出（客户端在跑 → 可能互相覆盖）
                const warns = (r.warnings || []).concat(r.errors || []);
                if (warns.length) UI.state.error = warns.join('；');
            } catch (e) {
                UI.state.error = String((e && e.message) || e);
            }
            UI.state.busy = false;
            await UI.reload();
            UI.state.status = UI.state.error ? '' : UI.state.status;
            UI.render();
        },

        exportAs(kind) {
            const items = UI.state.items;
            if (!items.length) return;
            let text = '';
            let name = '';
            if (kind === 'json') {
                text = JSON.stringify(items, null, 2);
                name = 'steam-notes.json';
            } else if (kind === 'md') {
                text = Core.exportMarkdown(items);
                name = 'steam-notes.md';
            } else {
                text = Core.exportCsv(items);
                name = 'steam-notes.csv';
            }
            const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
        },

        render() {
            const root = UI.panel;
            if (!root) return;
            const st = UI.state;

            root.querySelector('#' + NS + '-status').textContent = st.error ? '' : st.status;
            const pending = root.querySelector('#' + NS + '-pending');
            pending.textContent = `待回写 ${st.pending || 0} 条`;
            pending.classList.toggle(NS + '-pending-hot', (st.pending || 0) > 0);
            const wbBtn = root.querySelector('#' + NS + '-writeback-btn');
            wbBtn.disabled = !(st.pending > 0) || st.busy;
            wbBtn.title = (st.pending > 0)
                ? '把库里的笔记合并进 Steam 客户端本地文件（只加不改不删），客户端下次同步会推上 Steam Cloud'
                : '没有待回写的笔记';
            const errBox = root.querySelector('#' + NS + '-error');
            errBox.textContent = st.error || '';
            errBox.classList.toggle(NS + '-hidden', !st.error);

            const listBox = root.querySelector('#' + NS + '-list');
            if (st.editing) {
                listBox.innerHTML = UI.editorHtml(st.editing);
            } else {
                listBox.innerHTML = UI.listHtml(st.items, st.total);
            }
        },

        listHtml(items, total) {
            if (!items.length) {
                return '<div class="' + NS + '-empty">'
                    + (Hub.hasCredential() ? '没有匹配的笔记。' : '还没连上 hub —— 点右上角「设置」填 token。')
                    + '</div>';
            }
            const groups = Core.groupByApp(items);
            const out = [];
            for (const g of groups) {
                out.push('<div class="' + NS + '-group">');
                out.push(`<div class="${NS}-group-head"><span class="${NS}-game">${Core.escapeHtml(g.name)}</span>`
                    + `<span class="${NS}-appid">${g.appid}</span>`
                    + `<span class="${NS}-count">${g.notes.length} 条</span></div>`);
                for (const n of g.notes) {
                    const idx = items.indexOf(n);
                    const badge = n.origin === ORIGIN_HUB
                        ? `<span class="${NS}-badge ${NS}-badge-hub">本地</span>`
                        : `<span class="${NS}-badge ${NS}-badge-client">Steam</span>`;
                    out.push('<div class="' + NS + '-card" ' + NS + '-data-note="' + idx + '">');
                    out.push('<div class="' + NS + '-card-top">');
                    out.push('<span class="' + NS + '-title">' + Core.escapeHtml(n.title || '(无标题)') + '</span>');
                    out.push(badge);
                    out.push('<span class="' + NS + '-time">' + Core.escapeHtml(Core.formatUnixSec(n.time_modified)) + '</span>');
                    out.push('</div>');
                    out.push('<div class="' + NS + '-body">' + Core.escapeHtml(Core.preview(n.content_text || n.content)) + '</div>');
                    out.push('</div>');
                }
                out.push('</div>');
            }
            if (total > items.length) {
                out.push(`<div class="${NS}-more">只显示前 ${items.length} 条，共 ${total} 条 —— 搜索可缩小范围</div>`);
            }
            return out.join('');
        },

        editorHtml(ed) {
            const isNew = !ed.note_id;
            const sid = ed.steamid3 || UI.state.steamid3 || Settings.load().lastSteamid3 || 0;
            return '<div class="' + NS + '-editor">'
                + '<div class="' + NS + '-ed-head">' + (isNew ? '新建笔记' : '编辑笔记') + '</div>'
                + '<label class="' + NS + '-field">游戏 AppID'
                + '<input id="' + NS + '-edit-appid" type="text" inputmode="numeric" value="' + (ed.appid || '') + '"></label>'
                + '<label class="' + NS + '-field">标题'
                + '<input id="' + NS + '-edit-title" type="text" value="' + Core.escapeHtml(ed.title || '') + '"></label>'
                + '<label class="' + NS + '-field">正文'
                // ★ 回填**原始 content**（Steam 原生 BBCode），不是 content_text（去标签纯文本）：
                //   用 content_text 回填 → 一保存就把用户的 BBCode 永久抹成纯文本；
                //   而这行是 origin='hub'，同步源**不覆盖**它 → 客户端原版再也回灌不回来（不可逆）。
                + '<textarea id="' + NS + '-edit-content" rows="8">' + Core.escapeHtml(Core.editorSeed(ed)) + '</textarea></label>'
                + (ed.content_text && ed.content_text !== ed.content
                    ? '<div class="' + NS + '-ed-note">正文是 Steam 原生 BBCode，保存时原样保留。纯文本预览：'
                        + Core.escapeHtml(ed.content_text) + '</div>'
                    : '')
                + '<div class="' + NS + '-ed-note">账号 steamid3：' + (sid || '未知（先读一次笔记以识别账号）')
                + ' · 保存后写入 hub 的 origin=hub，不会自动回写 Steam 客户端</div>'
                + '<div class="' + NS + '-ed-actions">'
                + '<button class="' + NS + '-btn" ' + NS + '-data-act="save">保存</button>'
                + '<button class="' + NS + '-btn ' + NS + '-btn-ghost" ' + NS + '-data-act="cancel">取消</button>'
                + '</div></div>';
        },
    };

    // =====================================================================
    // 样式（暗色玻璃）
    // =====================================================================
    const STYLE = `
#${NS}-root { position: fixed; z-index: 2147483000; right: 18px; bottom: 18px;
  font: 13px/1.6 -apple-system, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; color: #e6edf7; }
#${NS}-root * { box-sizing: border-box; }
#${NS}-launcher { width: 46px; height: 46px; border-radius: 14px; cursor: pointer;
  background: linear-gradient(135deg, #38bdf8, #6366f1); color: #fff; display: flex;
  align-items: center; justify-content: center; font-size: 20px; margin-left: auto;
  box-shadow: 0 6px 20px rgba(56,189,248,.35); border: 1px solid rgba(255,255,255,.18); }
#${NS}-launcher:hover { filter: brightness(1.08); }
#${NS}-panel { position: absolute; right: 0; bottom: 58px; width: 420px; max-width: calc(100vw - 36px);
  max-height: min(640px, calc(100vh - 120px)); display: none; flex-direction: column;
  background: rgba(17,24,39,.86); backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  border: 1px solid rgba(148,163,184,.22); border-radius: 16px;
  box-shadow: 0 18px 48px rgba(0,0,0,.45); overflow: hidden; }
#${NS}-root.${NS}-open #${NS}-panel { display: flex; }
#${NS}-head { display: flex; align-items: center; gap: 8px; padding: 12px 14px;
  border-bottom: 1px solid rgba(148,163,184,.16); }
#${NS}-head .${NS}-h1 { font-size: 14px; font-weight: 600; letter-spacing: .3px; }
#${NS}-status { font-size: 11px; color: #94a3b8; flex: 1; }
#${NS}-icon-btn { background: transparent; border: 1px solid rgba(148,163,184,.25); color: #cbd5e1;
  border-radius: 8px; width: 26px; height: 26px; cursor: pointer; font-size: 13px; line-height: 1; }
#${NS}-icon-btn:hover { background: rgba(148,163,184,.16); color: #fff; }
#${NS}-toolbar { display: flex; gap: 8px; padding: 10px 14px; border-bottom: 1px solid rgba(148,163,184,.12); }
#${NS}-search { flex: 1; background: rgba(15,23,42,.7); border: 1px solid rgba(148,163,184,.25);
  color: #e6edf7; border-radius: 9px; padding: 7px 10px; font-size: 13px; outline: none; }
#${NS}-search:focus { border-color: #38bdf8; }
#${NS}-origin-filter { background: rgba(15,23,42,.7); border: 1px solid rgba(148,163,184,.25);
  color: #cbd5e1; border-radius: 9px; padding: 7px 8px; font-size: 12px; }
#${NS}-list { flex: 1; overflow-y: auto; padding: 10px 14px 14px; }
.${NS}-group { margin-bottom: 14px; }
.${NS}-group-head { display: flex; align-items: baseline; gap: 8px; padding: 4px 0 6px;
  border-bottom: 1px dashed rgba(148,163,184,.2); margin-bottom: 6px; }
.${NS}-game { font-weight: 600; font-size: 13px; color: #e2e8f0; }
.${NS}-appid { font-size: 11px; color: #64748b; }
.${NS}-count { font-size: 11px; color: #64748b; margin-left: auto; }
.${NS}-card { background: rgba(30,41,59,.55); border: 1px solid rgba(148,163,184,.16);
  border-radius: 10px; padding: 8px 10px; margin-bottom: 6px; cursor: pointer; }
.${NS}-card:hover { border-color: rgba(56,189,248,.55); background: rgba(30,41,59,.75); }
.${NS}-card-top { display: flex; align-items: center; gap: 6px; }
.${NS}-title { font-size: 12.5px; color: #f1f5f9; flex: 1; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; }
.${NS}-badge { font-size: 10px; padding: 1px 6px; border-radius: 999px; border: 1px solid; }
.${NS}-badge-client { color: #7dd3fc; border-color: rgba(125,211,252,.4); }
.${NS}-badge-hub { color: #c4b5fd; border-color: rgba(196,181,253,.4); }
.${NS}-time { font-size: 10.5px; color: #64748b; }
.${NS}-body { font-size: 12px; color: #94a3b8; margin-top: 4px; word-break: break-word; }
.${NS}-empty { color: #64748b; text-align: center; padding: 30px 10px; font-size: 12.5px; }
.${NS}-more { text-align: center; font-size: 11px; color: #64748b; padding: 6px 0; }
.${NS}-error { margin: 0 14px 8px; padding: 8px 10px; border-radius: 8px; font-size: 12px;
  background: rgba(239,68,68,.14); border: 1px solid rgba(239,68,68,.35); color: #fca5a5; }
.${NS}-hidden { display: none !important; }
.${NS}-editor { display: flex; flex-direction: column; gap: 8px; }
.${NS}-ed-head { font-size: 13px; font-weight: 600; }
.${NS}-field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #94a3b8; }
.${NS}-field input, .${NS}-field textarea { background: rgba(15,23,42,.75);
  border: 1px solid rgba(148,163,184,.25); color: #e6edf7; border-radius: 8px;
  padding: 7px 9px; font: inherit; font-size: 13px; outline: none; resize: vertical; }
.${NS}-field input:focus, .${NS}-field textarea:focus { border-color: #38bdf8; }
.${NS}-ed-note { font-size: 11px; color: #64748b; }
.${NS}-ed-actions { display: flex; gap: 8px; }
.${NS}-btn { background: linear-gradient(135deg, #38bdf8, #6366f1); color: #fff; border: none;
  border-radius: 9px; padding: 7px 14px; cursor: pointer; font: inherit; font-size: 12.5px; }
.${NS}-btn-ghost { background: transparent; border: 1px solid rgba(148,163,184,.3); color: #cbd5e1; }
.${NS}-settings { padding: 12px 14px; border-top: 1px solid rgba(148,163,184,.16);
  background: rgba(15,23,42,.6); display: flex; flex-direction: column; gap: 8px; }
.${NS}-settings .${NS}-field input { font-size: 12px; }
.${NS}-wb-row { display: flex; align-items: center; gap: 8px; padding: 9px 14px;
  border-top: 1px solid rgba(148,163,184,.12); background: rgba(15,23,42,.35); }
.${NS}-pending { font-size: 11.5px; color: #64748b; flex: 1; }
.${NS}-pending-hot { color: #c4b5fd; }
.${NS}-wb-row .${NS}-btn { padding: 5px 11px; font-size: 11.5px; }
.${NS}-wb-row .${NS}-btn[disabled] { opacity: .4; cursor: not-allowed; }
.${NS}-foot { display: flex; gap: 6px; padding: 9px 14px; border-top: 1px solid rgba(148,163,184,.12); }
.${NS}-foot .${NS}-btn { padding: 5px 10px; font-size: 11.5px; }
`;

    const TEMPLATE = `
<div id="${NS}-launcher" title="Steam 笔记">📝</div>
<div id="${NS}-panel">
  <div id="${NS}-head">
    <span class="${NS}-h1">Steam 笔记</span>
    <span id="${NS}-status"></span>
    <button class="${NS}-icon-btn" id="${NS}-settings-btn" title="设置">⚙</button>
    <button class="${NS}-icon-btn" id="${NS}-close" title="关闭">×</button>
  </div>
  <div id="${NS}-toolbar">
    <input id="${NS}-search" type="search" placeholder="搜索笔记（中文/片段，如 taptap）">
    <select id="${NS}-origin-filter">
      <option value="">全部来源</option>
      <option value="client">Steam 同步</option>
      <option value="hub">本地</option>
    </select>
    <button class="${NS}-btn" id="${NS}-new-btn">新建</button>
  </div>
  <div id="${NS}-error" class="${NS}-hidden"></div>
  <div id="${NS}-list"></div>
  <div class="${NS}-wb-row">
    <span id="${NS}-pending" class="${NS}-pending">待回写 0 条</span>
    <button class="${NS}-btn ${NS}-btn-ghost" id="${NS}-writeback-dry" title="只算会改什么，不写盘">试算</button>
    <button class="${NS}-btn" id="${NS}-writeback-btn" title="回写 Steam 客户端">回写 Steam</button>
  </div>
  <div class="${NS}-foot">
    <button class="${NS}-btn ${NS}-btn-ghost" ${NS}-data-act="export-json">导出 JSON</button>
    <button class="${NS}-btn ${NS}-btn-ghost" ${NS}-data-act="export-md">Markdown</button>
    <button class="${NS}-btn ${NS}-btn-ghost" ${NS}-data-act="export-csv">CSV</button>
  </div>
  <div id="${NS}-settings" class="${NS}-settings ${NS}-hidden">
    <label class="${NS}-field">Hub 地址
      <input id="${NS}-set-hub" type="text" placeholder="https://你的-hub-地址"></label>
    <label class="${NS}-field">Hub Token（本地自用最省事）
      <input id="${NS}-set-token" type="text" placeholder="粘贴 hub 的 token"></label>
    <label class="${NS}-field">Seal（可选；正式发布用，走设备签名会话）
      <input id="${NS}-set-seal" type="text" placeholder="U0FB..."></label>
    <div class="${NS}-ed-actions">
      <button class="${NS}-btn" id="${NS}-settings-save">保存</button>
      <button class="${NS}-btn ${NS}-btn-ghost" id="${NS}-settings-close">关闭</button>
    </div>
  </div>
</div>`;

    // =====================================================================
    // 启动
    // =====================================================================
    function boot() {
        try {
            if (!document.body) return;
            UI.mount();
            // 远程端点热更（失败则回落构建注入的默认地址，静默）
            Hub.resolveRemoteEndpoint().then(() => {
                if (UI.open) UI.reload();
            });
        } catch (e) {
            console.warn('[Steam Notes Manager] 启动失败', e);
        }
    }

    // 暴露给单测（生产环境不依赖）
    if (typeof window !== 'undefined') {
        window.SNM = { Core, Settings, Hub, UI, VERSION };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
