// ==UserScript==
// @name         Steam 收藏夹管理器
// @name:en      Steam Collection Manager
// @namespace    https://github.com/steamplus-kit/steam-badge-atlas
// @version      1.0.1
// @author       SmallRob
// @description  管理 Steam 官方收藏夹。收藏本体在 Steam 客户端本地（没有 Web API），本脚本通过你自己的 data-hub 读写：读 /collections（本地 Steam 云收藏的镜像），写 /ingest/collection + /ingest/collection_game。可查看每个夹里的游戏、新建/重命名/删除夹、导出 JSON/CSV。数据落在你自己的私有库里。
// @description:en Manage Steam's official collections. Collections live in the Steam client's local files (there is no web API), so this script reads and writes them through your own data-hub: GET /collections (a mirror of the local Steam cloud collections) and POST /ingest/collection + /ingest/collection_game. Browse games per collection, create/rename/delete collections, export JSON/CSV.
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%232563eb'/%3E%3Cpath d='M14 20h14l4 5h18v22a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z' fill='%23fff'/%3E%3Cpath d='M32 33l3.6 7.3 8 1.2-5.8 5.6 1.4 8-7.2-3.8-7.2 3.8 1.4-8-5.8-5.6 8-1.2z' fill='%23facc15'/%3E%3C/svg%3E
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/*
// @require      https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/saa-auth.lib.js
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @connect      cdn.jsdelivr.net
// @run-at       document-idle
// @noframes
// @license      MIT
// ==/UserScript==

/* =====================================================================
 * Steam 收藏夹管理器 · steam-collection-manager
 * ---------------------------------------------------------------------
 * 【为什么收藏夹要绕一圈走自己的库】
 *   Steam 官方收藏夹**没有 Web API**。实测（2026-10-28）：
 *     ISteamUser/GetCollectionList / AddToCollection / GetCollectedApps
 *     三个方法全部返回 "Method 'X' not found in interface 'ISteamUser'"，
 *     ICollectionService/* 全部 404。
 *   唯一真源是 Steam 客户端的本地云存储文件：
 *     <Steam>/userdata/<steamid3>/config/cloudstorage/cloud-storage-namespace-1.json
 *     收藏夹是里面 `user-collections.*` 键的条目（value 是 JSON 字符串：
 *     {id, name, added[], removed[]}，动态夹另带 filterSpec）。
 *   浏览器碰不到本机文件 —— 但你的 data-hub 读得到。于是链路是：
 *     Steam 客户端本地文件 ──(hub 的 steamdata-catalog 源 §⑦)──► SQLite ──(HTTP)──► 本脚本
 *   浏览器只碰 HTTP，永远不碰本地文件。
 *
 * 【写回 Steam 的现状】
 *   本脚本写的收藏夹落在库里（source='hub'），**不会**自动回到 Steam 客户端。
 *   写回 Steam 只有一条路：改本地 cloud-storage-namespace-1.json，
 *   让 Steam 客户端下次启动时拉取云端变更（见 data-hub 的 `hub collections apply`）。
 *   ★ 库里的 source 列把两边分开了：
 *     source='steam-cloud' = 从客户端文件镜像来的（同步源管它）
 *     source='hub'        = 本脚本写的（同步源不管它 —— 见下方「origin 约定」）
 *
 * 【origin 约定（为什么必须显式带 source='hub'）】
 *   同步源的清理语义是「客户端文件里没有这条 = 用户删了它」。
 *   本脚本新建的收藏夹在客户端文件里当然没有 → 下一轮同步如果按 id 清理，
 *   用户的收藏会无声消失。所以：
 *     · 本脚本写的行必须显式带 source='hub'
 *     · 脚本改一个 source='steam-cloud' 的夹时，改完也要写成 source='hub'
 *       （否则下一轮同步会用客户端版本盖掉你的修改）
 *
 * 【摄入端点的语义（★ 一定要知道）】
 *   POST /ingest/:table 是 INSERT OR REPLACE（按主键 upsert），**不会**删掉没推的行。
 *   所以：
 *     · 把游戏移出夹 → 推 collection_game 行，is_removed=1
 *     · 删掉整个夹   → 推 collection 行 is_deleted=1，并把它的每个游戏推 is_removed=1
 *     · 只是"不推"某个游戏 ≠ 移除它
 *
 * 【原生夹保护】
 *   favorite / hidden / from-tag-* 是 Steam 客户端自己管的夹（按你的标签自动生成）。
 *   本脚本**只读不改**它们 —— 改坏一个 from-tag 自动夹，客户端下次同步会整个覆盖回去。
 * ===================================================================== */

(function () {
    'use strict';

    const NS = 'scm';
    const VERSION = '1.0.1';

    // Hub 默认地址不在公开源码中硬编码：构建/打包时通过环境变量 HUB_URL 注入下方占位常量，
    // 或打包环境提供 process.env.HUB_URL；都未注入时为空，由用户在设置里填写 hub 地址（或走远程端点）。
    const HUB_BUILD_ENV_URL = (typeof process !== 'undefined' && process.env && process.env.HUB_URL)
        ? String(process.env.HUB_URL).trim().replace(/\/+$/, '')
        : '';
    const HUB_DEFAULT_BASE_URL = '__HUB_DEFAULT_BASE_URL__';
    const HUB_ENDPOINT_REMOTE_URL = 'https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/data/hub-endpoint.json';
    const HUB_ENDPOINT_GM_KEY = 'scm_hub_endpoint_v1';

    const PAGE_SIZE = 100;

    /** 收藏夹来源标记：与同步源的 'steam-cloud' 区分开 */
    const SOURCE_HUB = 'hub';
    const SOURCE_CLIENT = 'steam-cloud';

    // ★ 原生夹判定不再用白名单：口径与服务端 isManagedKey 对齐 ——「非 uc-* 即原生」
    //   （详见 Core.isNativeCollection 的注释）。原来的 NATIVE_PREFIXES 白名单已移除。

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

        /** 组装 /collections 的查询串（空值一律不拼，避免 '?q=' 这种噪声） */
        buildCollectionsQuery(opts = {}) {
            const parts = [];
            const push = (k, v) => {
                if (v === undefined || v === null || v === '') return;
                parts.push(`${k}=${encodeURIComponent(String(v))}`);
            };
            push('q', opts.q);
            push('steamid', opts.steamid);
            push('limit', opts.limit || PAGE_SIZE);
            push('offset', Number(opts.offset) ? Number(opts.offset) : '');
            return parts.join('&');
        },

        /**
         * 判断是不是 Steam 原生夹（只读，不许改）。
         * ★ 口径必须**与服务端一致**（collection-writeback.js 的 isManagedKey）：
         *   服务端是「**非 uc-* 即原生**」，客户端原来是白名单（favorite/hidden/from-tag-*）——
         *   白名单比服务端窄 → 将来 Steam 新增任何原生 id，面板会把它当成可管理夹，
         *   用户一点「删除」，脚本就会发 is_deleted=1 让服务端去删原生收藏夹
         *   （铁律①：原生夹绝对只读）。
         *   所以改成前缀规则：只有 uc-* 算 managed，其余一律原生。
         */
        isNativeCollection(id) {
            const s = String(id || '');
            if (!s) return false;
            return !s.startsWith('uc-');
        },

        /** 游戏展示名 */
        gameName(game) {
            if (!game) return '未知游戏';
            if (game.name_cn) return String(game.name_cn);
            if (game.name) return String(game.name);
            return `AppID ${game.appid}`;
        },

        /** 归一 hub 返回的一个收藏夹 */
        normalizeCollection(raw) {
            const c = raw || {};
            const games = Array.isArray(c.games) ? c.games : [];
            return {
                steamid: String(c.steamid || ''),
                collection_id: String(c.collection_id || ''),
                name: String(c.name || ''),
                source: String(c.source || ''),
                game_count: Number(c.game_count) || games.length,
                games: games.map((g) => ({
                    appid: Number(g.appid) || 0,
                    name_cn: g.name_cn || '',
                    name: g.name || '',
                })),
                isNative: Core.isNativeCollection(c.collection_id),
            };
        },

        /**
         * 生成 Steam 形态的收藏夹 id：`uc-` + 12 位 [A-Za-z0-9*+/]。
         * ★ 字符集与长度对齐真实 Steam 文件（实测 123 个 uc id：字符集 [A-Za-z0-9*+/]，
         *   长度 12-13）—— 用 hex 会生成"不像 Steam 的" id。
         */
        randomCollectionId(rand) {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789*+/';
            const get = rand || (typeof crypto !== 'undefined' && crypto.getRandomValues
                ? () => {
                    const buf = new Uint8Array(12);
                    crypto.getRandomValues(buf);
                    return buf;
                }
                : null);
            let s = '';
            if (get) {
                const buf = get();
                for (let i = 0; i < 12; i++) s += chars[buf[i] % chars.length];
            } else {
                for (let i = 0; i < 12; i++) s += chars[Math.floor(Math.random() * chars.length)];
            }
            return 'uc-' + s;
        },

        /**
         * 生成一条 hub collection 行（写库用）。
         * ★ source 恒为 'hub'：本地脚本写的不能被同步源当成"客户端已删除"清掉，
         *   也不能被客户端版本盖掉（详见文件头「origin 约定」）。
         */
        buildCollectionRow(o = {}) {
            const nowMs = Number.isFinite(o.nowMs) ? o.nowMs : Date.now();
            return {
                steamid: String(o.steamid || ''),
                collection_id: String(o.collection_id || Core.randomCollectionId()),
                name: String(o.name == null ? '' : o.name).trim(),
                source: SOURCE_HUB,
                sort_by: o.sort_by == null ? null : o.sort_by,
                is_deleted: o.is_deleted ? 1 : 0,
                last_changed_at: Number.isFinite(o.last_changed_at) ? o.last_changed_at : nowMs,
                captured_at: nowMs,
            };
        },

        /** 生成一条 hub collection_game 行（写库用） */
        buildCollectionGameRow(o = {}) {
            return {
                steamid: String(o.steamid || ''),
                collection_id: String(o.collection_id || ''),
                appid: Number(o.appid) || 0,
                is_removed: o.is_removed ? 1 : 0,
            };
        },

        /**
         * 算两个游戏集合的差：新增 / 移除。
         * @returns {{added:number[], removed:number[]}}
         */
        diffGames(current, next) {
            const cur = new Set((current || []).map((g) => Number(g.appid) || 0).filter(Boolean));
            const nxt = new Set((next || []).map((g) => Number(g.appid) || 0).filter(Boolean));
            const added = [];
            const removed = [];
            for (const id of nxt) if (!cur.has(id)) added.push(id);
            for (const id of cur) if (!nxt.has(id)) removed.push(id);
            return { added, removed };
        },

        /**
         * 规划一次收藏夹写入。
         *
         * ★ 摄入端点是 INSERT OR REPLACE（按主键 upsert），**不会**删掉没推的行。
         *   所以「移除」必须显式推 is_removed=1，不能靠"不推"。
         *
         * @param {object} o
         * @param {object|null} o.current 库里当前的夹（null = 新建）
         * @param {string} o.steamid
         * @param {string} [o.collection_id]
         * @param {string} o.name
         * @param {number[]} [o.appids] 目标游戏集合（省略 = 不动游戏）
         * @param {boolean} [o.delete] 删掉整个夹
         * @param {number} [o.nowMs]
         * @returns {{collectionRow: object, gameRows: object[], added: number[], removed: number[], deleted: boolean}}
         */
        planCollectionWrite(o = {}) {
            const nowMs = Number.isFinite(o.nowMs) ? o.nowMs : Date.now();
            const current = o.current || null;
            const collectionId = String(o.collection_id || (current && current.collection_id) || Core.randomCollectionId());
            const steamid = String(o.steamid || (current && current.steamid) || '');

            const collectionRow = Core.buildCollectionRow({
                steamid,
                collection_id: collectionId,
                name: o.name != null ? String(o.name) : (current ? current.name : ''),
                is_deleted: o.delete ? 1 : 0,
                nowMs,
            });

            // 新建时 source 也可能是 'steam-cloud'（从客户端镜像来的）→ 改成 hub 后语义变了
            if (current && current.source === SOURCE_CLIENT) {
                collectionRow.source = SOURCE_HUB;
            }

            const gameRows = [];
            let added = [];
            let removed = [];

            if (o.delete) {
                // 删整个夹：它的每个游戏都要标 is_removed（摄入不会自动清）
                const curGames = current && current.games ? current.games : [];
                for (const g of curGames) {
                    gameRows.push(Core.buildCollectionGameRow({
                        steamid, collection_id: collectionId, appid: g.appid, is_removed: 1,
                    }));
                }
                removed = curGames.map((g) => Number(g.appid) || 0).filter(Boolean);
                return { collectionRow, gameRows, added, removed, deleted: true, collectionId, steamid };
            }

            if (Array.isArray(o.appids)) {
                const curGames = current && current.games ? current.games : [];
                const d = Core.diffGames(curGames, o.appids.map((id) => ({ appid: Number(id) || 0 })));
                added = d.added;
                removed = d.removed;
                for (const id of d.added) {
                    gameRows.push(Core.buildCollectionGameRow({
                        steamid, collection_id: collectionId, appid: id, is_removed: 0,
                    }));
                }
                for (const id of d.removed) {
                    gameRows.push(Core.buildCollectionGameRow({
                        steamid, collection_id: collectionId, appid: id, is_removed: 1,
                    }));
                }
            }

            return { collectionRow, gameRows, added, removed, deleted: false, collectionId, steamid };
        },

        /** 行 → JSONL（hub 的 /ingest/:table 收 JSONL 文本） */
        toJsonl(rows) {
            return (rows || []).map((r) => JSON.stringify(r)).join('\n') + '\n';
        },

        /** 导出 JSON */
        exportJson(items) {
            return JSON.stringify({
                format: 'steam-collection-export',
                version: 1,
                exportedAt: Date.now(),
                collections: (items || []).map((c) => ({
                    id: c.collection_id,
                    name: c.name,
                    source: c.source,
                    native: c.isNative,
                    games: (c.games || []).map((g) => ({
                        appid: g.appid,
                        name: Core.gameName(g),
                    })),
                })),
            }, null, 2);
        },

        /** 导出 CSV（带 BOM，Excel 打开中文不乱码） */
        exportCsv(items) {
            const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
            const rows = [['collection_id', '收藏夹', '来源', 'appid', '游戏']];
            for (const c of items || []) {
                for (const g of c.games || []) {
                    rows.push([
                        c.collection_id, c.name,
                        c.isNative ? 'Steam 原生' : (c.source === SOURCE_HUB ? '本地脚本' : 'Steam 客户端'),
                        g.appid, Core.gameName(g),
                    ]);
                }
            }
            return '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n') + '\n';
        },

        /** HTML 转义（收藏夹名是用户数据，一律当不可信处理） */
        escapeHtml(s) {
            return String(s == null ? '' : s)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        },

        /** 毫秒时间戳 → 本地可读时间 */
        formatMs(ms) {
            const n = Number(ms);
            if (!Number.isFinite(n) || n <= 0) return '';
            const d = new Date(n);
            const p = (v) => String(v).padStart(2, '0');
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        },
    };

    // =====================================================================
    // 设置
    // =====================================================================
    const SETTINGS_KEY = 'scm_settings_v1';

    const Settings = {
        _cache: null,
        load() {
            if (Settings._cache) return Settings._cache;
            let raw = null;
            try { raw = GM_getValue(SETTINGS_KEY, null); } catch (e) { raw = null; }
            let s = {};
            if (raw) {
                // ★ 存的是 JSON **字符串**（与 steam-notes-manager 同约定）：
                //   各家油猴对 GM_setValue 存对象的处理不一致，存字符串最保险。
                try { s = JSON.parse(raw); } catch (e) { s = {}; }
            }
            Settings._cache = {
                enabled: s.enabled !== false,
                hubUrl: String(s.hubUrl || ''),
                token: String(s.token || ''),
                seal: String(s.seal || ''),
                steamid: String(s.steamid || ''),
                remoteEndpoint: s.remoteEndpoint || null,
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
            if (s.seal && typeof window !== 'undefined' && window.SAAAuth && window.SAAAuth.configure) return 'seal';
            if (s.token) return 'token';
            if (typeof window !== 'undefined' && window.SAAAuth && window.SAAAuth.configure) return 'seal';
            return '';
        },

        /** 配置 SAAAuth（有 seal 才需要） */
        _configureAuth() {
            const s = Settings.load();
            if (typeof window === 'undefined' || !window.SAAAuth || !window.SAAAuth.configure) return false;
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

        /** 读收藏夹 */
        async listCollections(opts = {}) {
            const s = Settings.load();
            const qs = Core.buildCollectionsQuery({
                q: opts.q,
                steamid: opts.steamid !== undefined ? opts.steamid : s.steamid,
                limit: opts.limit || PAGE_SIZE,
                offset: opts.offset,
            });
            const res = await Hub.request('/collections' + (qs ? '?' + qs : ''));
            if (res.status !== 200 || !res.data || res.data.ok !== true) {
                const msg = (res.data && (res.data.error || res.data.message)) || ('HTTP ' + res.status);
                const err = new Error('读取收藏夹失败：' + msg);
                err.code = (res.data && res.data.code) || 'E_HUB';
                throw err;
            }
            return {
                total: Number(res.data.total) || 0,
                items: (res.data.items || []).map(Core.normalizeCollection),
            };
        },

        /**
         * 写收藏夹（hub 的通用摄入端点，收 JSONL）。
         * @param {object} plan Core.planCollectionWrite 的产物
         */
        async saveCollection(plan) {
            if (!plan) return { inserted: 0 };
            let inserted = 0;
            if (plan.collectionRow) {
                const res = await Hub.request('/ingest/collection', {
                    method: 'POST',
                    body: Core.toJsonl([plan.collectionRow]),
                    headers: { 'Content-Type': 'text/plain' },
                });
                if (res.status !== 200 || !res.data || res.data.ok !== true) {
                    const msg = (res.data && (res.data.error || res.data.message)) || ('HTTP ' + res.status);
                    const err = new Error('保存收藏夹失败：' + msg);
                    err.code = (res.data && res.data.code) || 'E_HUB';
                    throw err;
                }
                inserted += Number(res.data.inserted) || 0;
            }
            if (plan.gameRows && plan.gameRows.length) {
                const res = await Hub.request('/ingest/collection_game', {
                    method: 'POST',
                    body: Core.toJsonl(plan.gameRows),
                    headers: { 'Content-Type': 'text/plain' },
                });
                if (res.status !== 200 || !res.data || res.data.ok !== true) {
                    const msg = (res.data && (res.data.error || res.data.message)) || ('HTTP ' + res.status);
                    const err = new Error('保存收藏夹游戏失败：' + msg);
                    err.code = (res.data && res.data.code) || 'E_HUB';
                    throw err;
                }
                inserted += Number(res.data.inserted) || 0;
            }
            return { ok: true, inserted };
        },
    };

    // =====================================================================
    // UI
    // =====================================================================
    const STYLE = `
    #${NS}-root { all: initial; }
    #${NS}-root * { box-sizing: border-box; font-family: -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    #${NS}-launcher { position: fixed; right: 18px; bottom: 18px; z-index: 2147483000;
      width: 46px; height: 46px; border-radius: 50%; cursor: pointer; border: none;
      background: linear-gradient(135deg,#2563eb,#7c3aed); color: #fff; font-size: 20px;
      box-shadow: 0 6px 20px rgba(37,99,235,.35); }
    #${NS}-launcher:hover { transform: scale(1.06); }
    #${NS}-panel { position: fixed; right: 18px; bottom: 76px; z-index: 2147483000;
      width: 420px; max-height: 72vh; display: none; flex-direction: column; overflow: hidden;
      background: rgba(17,20,28,.94); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      color: #e6e8ee; border: 1px solid rgba(255,255,255,.10); border-radius: 14px;
      box-shadow: 0 18px 50px rgba(0,0,0,.45); }
    #${NS}-panel.scm-open { display: flex; }
    #${NS}-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px;
      border-bottom: 1px solid rgba(255,255,255,.08); }
    #${NS}-title { font-size: 13px; font-weight: 600; flex: 1; }
    #${NS}-head button { background: transparent; border: 1px solid rgba(255,255,255,.12); color: #cfd3dd;
      border-radius: 7px; padding: 3px 8px; font-size: 12px; cursor: pointer; }
    #${NS}-head button:hover { background: rgba(255,255,255,.08); }
    #${NS}-toolbar { display: flex; gap: 6px; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,.06); }
    #${NS}-toolbar input { flex: 1; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.10);
      color: #e6e8ee; border-radius: 8px; padding: 6px 9px; font-size: 12px; outline: none; }
    #${NS}-toolbar input:focus { border-color: rgba(120,150,255,.5); }
    #${NS}-toolbar button { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
      color: #e6e8ee; border-radius: 8px; padding: 6px 10px; font-size: 12px; cursor: pointer; white-space: nowrap; }
    #${NS}-toolbar button:hover { background: rgba(255,255,255,.14); }
    #${NS}-status { padding: 6px 12px; font-size: 11.5px; color: #9aa3b2; min-height: 24px; }
    #${NS}-status.scm-err { color: #fca5a5; }
    #${NS}-list { overflow-y: auto; padding: 4px 8px 10px; flex: 1; }
    #${NS}-item { border: 1px solid rgba(255,255,255,.07); border-radius: 10px; margin: 6px 0;
      background: rgba(255,255,255,.03); overflow: hidden; }
    #${NS}-item.scm-native { border-style: dashed; opacity: .85; }
    #${NS}-item-head { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; }
    #${NS}-item-name { flex: 1; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #${NS}-item-count { font-size: 11px; color: #9aa3b2; }
    #${NS}-item-actions { display: none; gap: 4px; }
    #${NS}-item:hover #${NS}-item-actions { display: flex; }
    #${NS}-item-actions button { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
      color: #cfd3dd; border-radius: 6px; padding: 2px 7px; font-size: 11px; cursor: pointer; }
    #${NS}-item-games { display: none; padding: 4px 10px 9px; border-top: 1px solid rgba(255,255,255,.06); }
    #${NS}-item.scm-expanded #${NS}-item-games { display: block; }
    #${NS}-game { display: flex; gap: 8px; font-size: 12px; padding: 3px 0; color: #c3c8d4; }
    #${NS}-game span:last-child { color: #7d8494; font-size: 11px; }
    #${NS}-badge { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: rgba(255,255,255,.10); color: #aab1c0; }
    #${NS}-settings { padding: 10px 12px; border-top: 1px solid rgba(255,255,255,.08); display: none; }
    #${NS}-settings.scm-open { display: block; }
    #${NS}-settings label { display: block; font-size: 11px; color: #9aa3b2; margin: 6px 0 2px; }
    #${NS}-settings input { width: 100%; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.10);
      color: #e6e8ee; border-radius: 7px; padding: 5px 8px; font-size: 12px; outline: none; }
    #${NS}-settings .scm-btns { margin-top: 10px; display: flex; gap: 6px; }
    #${NS}-settings .scm-btns button { flex: 1; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
      color: #e6e8ee; border-radius: 7px; padding: 6px; font-size: 12px; cursor: pointer; }
    #${NS}-hint { padding: 8px 12px 10px; font-size: 11px; color: #7d8494; line-height: 1.6; }
    `;

    const TEMPLATE = `
<div id="${NS}-panel">
  <div id="${NS}-head">
    <div id="${NS}-title">🗂️ Steam 收藏夹</div>
    <button id="${NS}-new">新建</button>
    <button id="${NS}-settings-btn">⚙</button>
    <button id="${NS}-close">✕</button>
  </div>
  <div id="${NS}-toolbar">
    <input id="${NS}-search" placeholder="搜索收藏夹名…" />
    <button id="${NS}-export">导出</button>
  </div>
  <div id="${NS}-status"></div>
  <div id="${NS}-list"></div>
  <div id="${NS}-hint">
    收藏本体在 Steam 客户端本地文件里，hub 的 steamdata-catalog 源把它镜像进库，本面板读的是这份镜像。<br/>
    新建/重命名/删除只改库（source='hub'），<b>不会</b>自动回到 Steam 客户端 —— 回写要走 <code>hub collections apply</code>。
  </div>
  <div id="${NS}-settings">
    <label>hub 地址（留空走默认 / 远程热更）</label>
    <input id="${NS}-set-hub" placeholder="https://你的-hub-地址" />
    <label>hub token（本地自用最省事）</label>
    <input id="${NS}-set-token" type="password" placeholder="token" />
    <label>seal（可选，正式发布用）</label>
    <input id="${NS}-set-seal" type="password" placeholder="seal" />
    <label>steamid（留空 = 不限账号）</label>
    <input id="${NS}-set-steamid" placeholder="7656119…" />
    <div class="scm-btns">
      <button id="${NS}-settings-save">保存</button>
      <button id="${NS}-settings-close">关闭</button>
    </div>
  </div>
</div>
<button id="${NS}-launcher" title="Steam 收藏夹">🗂️</button>
`;

    const UI = {
        panel: null,
        open: false,
        state: {
            q: '',
            items: [],
            total: 0,
            expanded: {},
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
            root.querySelector('#' + NS + '-new').addEventListener('click', () => UI.createCollection());
            root.querySelector('#' + NS + '-export').addEventListener('click', () => UI.exportData());

            const search = root.querySelector('#' + NS + '-search');
            let timer = null;
            search.addEventListener('input', () => {
                clearTimeout(timer);
                timer = setTimeout(() => {
                    UI.state.q = search.value.trim();
                    UI.reload();
                }, 300);   // 防抖：中文输入法下每敲一个字都打一次 hub
            });

            root.querySelector('#' + NS + '-settings-save').addEventListener('click', () => {
                Settings.save({
                    hubUrl: root.querySelector('#' + NS + '-set-hub').value.trim(),
                    token: root.querySelector('#' + NS + '-set-token').value.trim(),
                    seal: root.querySelector('#' + NS + '-set-seal').value.trim(),
                    steamid: root.querySelector('#' + NS + '-set-steamid').value.trim(),
                });
                UI.state.error = '';
                UI.toggleSettings(false);
                UI.reload();
            });
            root.querySelector('#' + NS + '-settings-close').addEventListener('click', () => UI.toggleSettings(false));

            root.addEventListener('click', (e) => {
                const act = e.target.closest ? e.target.closest('[' + NS + '-data-act]') : null;
                if (act) {
                    e.stopPropagation();
                    const id = act.getAttribute(NS + '-data-id');
                    const kind = act.getAttribute(NS + '-data-act');
                    if (kind === 'rename') UI.renameCollection(id);
                    else if (kind === 'delete') UI.deleteCollection(id);
                    return;
                }
                const head = e.target.closest ? e.target.closest('[' + NS + '-data-item]') : null;
                if (head) {
                    const id = head.getAttribute(NS + '-data-item');
                    UI.state.expanded[id] = !UI.state.expanded[id];
                    UI.render();
                }
            });
        },

        toggle() {
            UI.open = !UI.open;
            UI.panel.querySelector('#' + NS + '-panel').classList.toggle('scm-open', UI.open);
            if (UI.open) UI.reload();
        },

        /** 直接打开面板（预览页/外部调用用） */
        show() {
            if (UI.open) return;
            UI.open = true;
            const p = UI.panel && UI.panel.querySelector('#' + NS + '-panel');
            if (p) p.classList.add('scm-open');
            UI.reload();
        },

        close() {
            UI.open = false;
            const p = UI.panel.querySelector('#' + NS + '-panel');
            if (p) p.classList.remove('scm-open');
        },

        toggleSettings(force) {
            const el = UI.panel.querySelector('#' + NS + '-settings');
            const show = force === undefined ? !el.classList.contains('scm-open') : force;
            el.classList.toggle('scm-open', show);
            if (show) {
                const s = Settings.load();
                el.querySelector('#' + NS + '-set-hub').value = s.hubUrl;
                el.querySelector('#' + NS + '-set-token').value = s.token;
                el.querySelector('#' + NS + '-set-seal').value = s.seal;
                el.querySelector('#' + NS + '-set-steamid').value = s.steamid;
            }
        },

        async reload() {
            if (UI.state.busy) return;
            UI.state.busy = true;
            UI.state.error = '';
            UI.render();
            try {
                const r = await Hub.listCollections({ q: UI.state.q });
                UI.state.items = r.items;
                UI.state.total = r.total;
                UI.state.status = `共 ${r.total} 个收藏夹`;
            } catch (e) {
                UI.state.error = String(e.message || e);
                UI.state.status = '';
            } finally {
                UI.state.busy = false;
                UI.render();
            }
        },

        /** 新建一个空收藏夹 */
        async createCollection() {
            const name = window.prompt ? window.prompt('新建收藏夹，名字：', '新收藏夹') : '新收藏夹';
            if (!name) return;
            const steamid = Settings.load().steamid || (UI.state.items[0] && UI.state.items[0].steamid) || '';
            if (!steamid) {
                UI.state.error = '不知道你的 steamid：先在 ⚙ 里填，或先同步出至少一个收藏夹';
                UI.render();
                return;
            }
            const plan = Core.planCollectionWrite({ steamid, name, appids: [] });
            try {
                await Hub.saveCollection(plan);
                UI.state.status = `已新建「${name}」`;
                await UI.reload();
            } catch (e) {
                UI.state.error = String(e.message || e);
                UI.render();
            }
        },

        /** 重命名 */
        async renameCollection(id) {
            const cur = UI.state.items.find((c) => c.collection_id === id);
            if (!cur) return;
            if (cur.isNative) {
                UI.state.error = 'Steam 原生收藏夹（favorite / hidden / from-tag-*）由客户端自己管，不能改。';
                UI.render();
                return;
            }
            const name = window.prompt ? window.prompt('新名字：', cur.name) : cur.name;
            if (!name || name === cur.name) return;
            const plan = Core.planCollectionWrite({
                current: cur, name, appids: undefined,   // 不传 appids → 不动游戏
            });
            try {
                await Hub.saveCollection(plan);
                UI.state.status = `已重命名为「${name}」`;
                await UI.reload();
            } catch (e) {
                UI.state.error = String(e.message || e);
                UI.render();
            }
        },

        /** 删除（库里标记删除；不会自动回写 Steam 客户端） */
        async deleteCollection(id) {
            const cur = UI.state.items.find((c) => c.collection_id === id);
            if (!cur) return;
            if (cur.isNative) {
                UI.state.error = 'Steam 原生收藏夹不能删。';
                UI.render();
                return;
            }
            if (!window.confirm || !window.confirm(`删除收藏夹「${cur.name}」？\n（只影响库；要回写 Steam 需再跑 hub collections apply）`)) return;
            const plan = Core.planCollectionWrite({ current: cur, delete: true });
            try {
                await Hub.saveCollection(plan);
                UI.state.status = `已删除「${cur.name}」`;
                await UI.reload();
            } catch (e) {
                UI.state.error = String(e.message || e);
                UI.render();
            }
        },

        exportData() {
            const json = Core.exportJson(UI.state.items);
            const csv = Core.exportCsv(UI.state.items);
            try {
                if (typeof GM_setClipboard === 'function') {
                    GM_setClipboard(json, 'text');
                    UI.state.status = 'JSON 已复制到剪贴板';
                }
            } catch (e) { /* ignore */ }
            UI.render();
            try {
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'steam-collections.csv';
                a.click();
            } catch (e) { /* ignore */ }
        },

        render() {
            const root = UI.panel;
            if (!root) return;
            const list = root.querySelector('#' + NS + '-list');
            const status = root.querySelector('#' + NS + '-status');
            if (!list || !status) return;

            status.textContent = UI.state.error || UI.state.status || '';
            status.className = UI.state.error ? 'scm-err' : '';

            if (!UI.state.items.length) {
                list.innerHTML = `<div style="padding:18px 10px;text-align:center;color:#7d8494;font-size:12px">
                    ${UI.state.error ? '读取失败' : (UI.state.busy ? '加载中…' : '还没有收藏夹。<br/>先跑 <code>hub sync --sources=steamdata-catalog</code> 把本地 Steam 收藏镜像进库。')}
                </div>`;
                return;
            }

            const html = UI.state.items.map((c) => {
                const expanded = !!UI.state.expanded[c.collection_id];
                const badge = c.isNative
                    ? '<span id="' + NS + '-badge">Steam 原生</span>'
                    : (c.source === SOURCE_HUB ? '<span id="' + NS + '-badge">本地脚本</span>' : '');
                const actions = c.isNative ? '' : `
                    <span id="${NS}-item-actions">
                      <button ${NS}-data-act="rename" ${NS}-data-id="${Core.escapeHtml(c.collection_id)}">改名</button>
                      <button ${NS}-data-act="delete" ${NS}-data-id="${Core.escapeHtml(c.collection_id)}">删除</button>
                    </span>`;
                const games = (c.games || []).map((g) => `
                    <div id="${NS}-game"><span>${Core.escapeHtml(Core.gameName(g))}</span><span>${g.appid}</span></div>`).join('')
                    || '<div style="padding:6px 0;color:#6b7280;font-size:11.5px">（空夹）</div>';
                return `
                <div id="${NS}-item" class="${expanded ? 'scm-expanded' : ''} ${c.isNative ? 'scm-native' : ''}" ${NS}-data-item="${Core.escapeHtml(c.collection_id)}">
                  <div id="${NS}-item-head">
                    <span id="${NS}-item-name">${Core.escapeHtml(c.name || '(未命名)')}</span>
                    ${badge}
                    <span id="${NS}-item-count">${c.game_count}</span>
                    ${actions}
                  </div>
                  <div id="${NS}-item-games">${games}</div>
                </div>`;
            }).join('');
            list.innerHTML = html;
        },
    };

    // =====================================================================
    // 启动
    // =====================================================================
    function boot() {
        try {
            if (!document.body) return;
            UI.mount();
            // 远程端点热更（失败就保留内置常量，静默）
            Hub.resolveRemoteEndpoint().then(() => {
                if (UI.open) UI.reload();
            });
        } catch (e) {
            console.warn('[Steam Collection Manager] 启动失败', e);
        }
    }

    // 暴露给单测（生产环境不依赖）
    if (typeof window !== 'undefined') {
        window.SCM = { Core, Settings, Hub, UI, VERSION };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
