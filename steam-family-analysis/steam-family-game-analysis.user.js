// ==UserScript==
// @name         steam 家庭库游戏分析
// @namespace    http://tampermonkey.net/
// @version      2.44.0
// @description  扫描 Steam 家庭库并在商店页标记「家庭库已有 / 家庭共享 / 进包」；愿望单页紫色高亮家庭组已有游戏（行高亮 + 全量统计条 + 淡化非共享筛选，适配 React 19 SSR 新版愿望单）；面板提供头部成员 Hero（头像栈 + 已解析徽章）、贡献分布（三宫格家庭概览 + 共有分层）、增长趋势、价值洞察（成员独占/共有/最近入库）、成员洞察（含成员贡献打分：人数/价值/时长三口径 + CSV 导出 + 矩阵头像）、购买动态（年份筛选）、游玩动态、入库热力图（年份条 + 年度入库分析）、家庭愿望单与「共享预测」（我的可共享 / 好友库预测）。更新日志见仓库 README.md「发布说明」。
// @author       SmallRob
// @match        https://store.steampowered.com/*
// @match        https://keylol.com/*
// @match        https://steamdb.keylol.com/tooltip*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%238b5cf6'/%3E%3Cstop offset='0.5' stop-color='%23ec4899'/%3E%3Cstop offset='1' stop-color='%23f59e0b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cg fill='%23fff'%3E%3Crect x='14' y='34' width='8' height='16' rx='2' opacity='.72'/%3E%3Crect x='25' y='27' width='8' height='23' rx='2' opacity='.85'/%3E%3Crect x='36' y='20' width='8' height='30' rx='2' opacity='.97'/%3E%3Crect x='47' y='30' width='8' height='20' rx='2' opacity='.80'/%3E%3C/g%3E%3Ccircle cx='18' cy='29' r='4.5' fill='%23fff' opacity='.92'/%3E%3Ccircle cx='29' cy='22' r='4.5' fill='%23fff' opacity='.92'/%3E%3Ccircle cx='40' cy='15' r='4.5' fill='%23fff' opacity='.92'/%3E%3Ccircle cx='51' cy='25' r='4.5' fill='%23fff' opacity='.92'/%3E%3Cpath d='M14 54 L50 54' stroke='%23fff' stroke-width='2.5' stroke-linecap='round' opacity='.6'/%3E%3C/svg%3E
// @require      https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.js
// @require      https://scriptcat.org/lib/7517/1.1.0/SGLV%20%E6%8B%BC%E9%9F%B3%E5%AD%97%E5%BA%93%20(Library).js
// @require      https://scriptcat.org/lib/7516/1.2.0/SGLV%20App%20Detail%20Library.js

// @require      https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/sglv-plugin-host.lib.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @grant        GM_info
// @connect      store.steampowered.com
// @connect      api.steampowered.com
// @connect      steamcommunity.com
// @connect      bartervg.com
// @connect      raw.githubusercontent.com
// @connect      api.augmentedsteam.com
// @connect      open.er-api.com
// @run-at       document-end
// @noframes
// @compatible   chrome
// @compatible   edge
// @compatible   firefox
// @license      GPLv3
// ==/UserScript==

var dialog,appid
var isNewUser = false
var isupdate = false
var saves
const MAX_FAMILY = 6; // Steam 家庭组最多支持6人

// 缓存基础设施：faIDB（内存镜像 + 异步落盘）、faPCC（持久化计算缓存）、faComputedCache（会话内缓存）、faRenderedTabs（Tab DOM 缓存）
var faIDB = (function () {
    var DB_NAME = 'sffa_kv', STORE = 'kv', VERSION = 1;
    var _db = null;
    var _mem = {};
    var _loaded = false;
    var _writing = new Set();
    var _pending = {};
    function open() {
        return new Promise(function (resolve, reject) {
            var idb = (typeof window !== 'undefined' ? window.indexedDB : null) || (typeof unsafeWindow !== 'undefined' ? unsafeWindow.indexedDB : null);
            if (!idb) { reject(new Error('indexedDB unavailable')); return; }
            var req = idb.open(DB_NAME, VERSION);
            req.onerror = function () { reject(req.error); };
            req.onsuccess = function () { _db = req.result; resolve(_db); };
            req.onupgradeneeded = function (e) {
                if (!e.target.result.objectStoreNames.contains(STORE)) {
                    e.target.result.createObjectStore(STORE);
                }
            };
        });
    }
    function loadAll() {
        if (_loaded) return Promise.resolve(_mem);
        return open().then(function () { return new Promise(function (resolve) {
            var tx = _db.transaction(STORE, 'readonly');
            var req = tx.objectStore(STORE).openCursor();
            req.onsuccess = function () {
                var c = req.result;
                if (c) { _mem[c.key] = c.value; c.continue(); }
                else { _loaded = true; resolve(_mem); }
            };
            req.onerror = function () { _loaded = true; resolve(_mem); };
        }); });
    }
    function get(key, fallback) {
        return _mem[key] !== undefined ? _mem[key] : fallback;
    }
    // 同一 key 在事务未完成时再次写入：记下最新值，完成后补写。
    // 旧逻辑直接 return，内存已更新但 IDB 停在旧值，刷新后缓存回退。
    function flush(key) {
        if (!_db) { _writing.delete(key); return; }
        if (!_pending.hasOwnProperty(key)) { _writing.delete(key); return; }
        var val = _pending[key];
        delete _pending[key];
        _writing.add(key);
        try {
            var tx = _db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).put(val, key);
            tx.oncomplete = function () { flush(key); };
            tx.onerror = function () { _writing.delete(key); };
        } catch (e) { _writing.delete(key); }
    }
    function set(key, val) {
        _mem[key] = val;
        if (!_db) return;
        _pending[key] = val;
        if (_writing.has(key)) return;
        flush(key);
    }
    function remove(key) {
        delete _mem[key];
        if (!_db) return;
        try {
            var tx = _db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).delete(key);
        } catch (e) {}
    }
    function keys() { return Object.keys(_mem); }
    return { loadAll: loadAll, get: get, set: set, remove: remove, keys: keys };
})();

// faPCC - PersistentComputeCache 持久化计算缓存
//   key: 业务 key,如 'fa_value_insights_kpi'
//   schemaVer: schema 版本号,升级时强制全量重算
//   inputSig: 输入签名(库存指纹 + 价格数据时间戳等)
//   computeFn: 同步重算函数
//   命中(内存+签名+schema 匹配): 立即返回
//   未命中: 同步重算 + 100ms 防抖落 IDB
var faPCC = (function () {
    var STORE_KEY_PREFIX = 'fpcc_';
    var _mem = {};
    var _writeTimers = {};
    function _strip(key) { return key.indexOf(STORE_KEY_PREFIX) === 0 ? key.slice(STORE_KEY_PREFIX.length) : key; }
    function getSyncWithMeta(key) {
        var entry = _mem[key];
        if (!entry) return null;
        return { value: entry.value, _sig: entry._sig, _ver: entry._ver, _ts: entry._ts };
    }
    function set(key, schemaVer, inputSig, value) {
        var ts = Date.now();
        _mem[key] = { _sig: inputSig, _ver: schemaVer, value: value, _ts: ts };
        if (_writeTimers[key]) clearTimeout(_writeTimers[key]);
        _writeTimers[key] = setTimeout(function () {
            delete _writeTimers[key];
            faIDB.set(STORE_KEY_PREFIX + key, { _sig: inputSig, _ver: schemaVer, value: value, _ts: ts });
        }, 100);
    }
    function getOrComputeSync(key, schemaVer, inputSig, computeFn) {
        var meta = getSyncWithMeta(key);
        if (meta && meta._ver === schemaVer && meta._sig === inputSig) return meta.value;
        // 尝试 IDB 兜底
        var persisted = faIDB.get(STORE_KEY_PREFIX + key, null);
        if (persisted && persisted._ver === schemaVer && persisted._sig === inputSig) {
            _mem[key] = { _sig: inputSig, _ver: schemaVer, value: persisted.value, _ts: persisted._ts || Date.now() };
            return persisted.value;
        }
        var v = computeFn();
        set(key, schemaVer, inputSig, v);
        return v;
    }
    function clear() {
        for (var k in _mem) faIDB.remove(STORE_KEY_PREFIX + k);
        _mem = {};
    }
    // 启动时从 IDB hydrate 全部 pcc 到内存
    function hydrate() {
        try {
            var ks = faIDB.keys();
            var count = 0;
            for (var i = 0; i < ks.length; i++) {
                var k = ks[i];
                if (typeof k === 'string' && k.indexOf(STORE_KEY_PREFIX) === 0) {
                    var v = faIDB.get(k, null);
                    if (v && v._sig != null && v._ver != null && v.value !== undefined) {
                        _mem[_strip(k)] = { _sig: v._sig, _ver: v._ver, value: v.value, _ts: v._ts || Date.now() };
                        count++;
                    }
                }
            }
            return count;
        } catch (e) { return 0; }
    }
    return { getSyncWithMeta: getSyncWithMeta, set: set, getOrComputeSync: getOrComputeSync, clear: clear, hydrate: hydrate };
})();

// faComputedCache - 通用会话内计算缓存(快速路径,同步读写)
//   用于"同 session 内同一签名复用"的场景,不跨 session(比 faPCC 轻)
//   cacheKey: 业务 key
//   computeFn: 同步重算
var faComputedCache = (function () {
    var _cache = {};
    return {
        get: function (key) { return _cache[key]; },
        set: function (key, v) { _cache[key] = v; },
        invalidate: function (key) { delete _cache[key]; },
        clear: function () { _cache = {}; }
    };
})();

// faRenderedTabs - tab 渲染结果缓存(切 tab 渐进式更新,立即显示旧 DOM)
//   旧:每次切 tab 都重跑 render 函数,重计算 + 重 DOM 构造
//   新:首次切 tab 时正常渲染 + 缓存 HTML 字符串;二次切 tab 时直接恢复 HTML,后台异步 patch 新数据
var faRenderedTabs = (function () {
    var _tabHtml = {};
    return {
        save: function (tabId, html, signature) { _tabHtml[tabId] = { html: html, signature: signature, ts: Date.now() }; },
        get: function (tabId) { return _tabHtml[tabId]; },
        clear: function (tabId) { if (tabId) delete _tabHtml[tabId]; else _tabHtml = {}; }
    };
})();

readstorage()
const url = window.location.host + window.location.pathname;
var access_token,steamid
// 安全包装 — 愿望单等 React 页面不定义 g_AccountID/g_ServerTime 全局变量,
//   裸引用会抛 ReferenceError 中断整个 IIFE。统一用 faAccountID/faServerTime 替代。
var faAccountID = (typeof g_AccountID !== 'undefined') ? g_AccountID : 0;
// 沙箱差异兜底 —— 部分浏览器/管理器组合下页面全局 g_AccountID 不可见 → faAccountID=0,
//   商店标记被 faAccountID!=0 闸门整体跳过（"Chrome 没有家庭库标记"的一类根因）。
//   改从 DOM 取 application_config 的 data-userinfo.accountid（不依赖裸全局可见性）。
var _faCfgEl = document.getElementById('application_config');
if (!faAccountID && _faCfgEl) {
    try { faAccountID = Number(JSON.parse(_faCfgEl.getAttribute('data-userinfo')).accountid) || 0; } catch (_e) { /* 未登录/缺配置保持 0 */ }
}
// v2.44.0：新版 React SSR 页（愿望单等）不再下发 #application_config 与 g_AccountID，
//   导致 faAccountID=0 → 主 IIFE 在 if(faAccountID==0) 处提前 return，商店/愿望单标记全失效。
//   这里从 unsafeWindow.SSR.loaderData 的 currentUserLinkDetails（登录用户本人，非愿望单主人）
//   或顶栏本人通知链接 /profiles/<sid64>/notifications 解析本人 SteamID64，换算 accountid32。
//   全程 typeof 守卫：在只传 document 的切片测试环境里保持原有返回行为，不抛异常。
var faSelfSid64FromDom = '';
try {
    var _pwFa = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : ((typeof window !== 'undefined') ? window : null);
    var _ssrFa = _pwFa && _pwFa.SSR;
    var _sidFa = '';
    if (_ssrFa && Array.isArray(_ssrFa.loaderData)) {
        for (var _liFa = 0; _liFa < _ssrFa.loaderData.length && _liFa < 4; _liFa++) {
            var _segFa = _ssrFa.loaderData[_liFa];
            if (typeof _segFa !== 'string' || _segFa.indexOf('currentUserLinkDetails') === -1) continue;
            try {
                var _soFa = JSON.parse(_segFa);
                var _candFa = _soFa && _soFa.currentUserLinkDetails && _soFa.currentUserLinkDetails.public_data && _soFa.currentUserLinkDetails.public_data.steamid;
                _candFa = String(_candFa == null ? '' : _candFa);
                if (/^\d{17}$/.test(_candFa)) { _sidFa = _candFa; break; }
            } catch (_peFa) {}
        }
    }
    if (!_sidFa && typeof document.querySelectorAll === 'function') {
        var _linksFa = document.querySelectorAll('a[href*="steamcommunity.com/profiles/"]');
        for (var _ljFa = 0; _ljFa < _linksFa.length; _ljFa++) {
            var _mFa = /steamcommunity\.com\/profiles\/(\d{17})\/(?:notifications|home\/invites)/.exec((_linksFa[_ljFa].getAttribute && _linksFa[_ljFa].getAttribute('href')) || '');
            if (_mFa) { _sidFa = _mFa[1]; break; }
        }
    }
    faSelfSid64FromDom = _sidFa;
    if (!faAccountID && _sidFa) {
        faAccountID = Number(BigInt(_sidFa) - 76561197960265728n) || 0;
    }
} catch (_seFa) { /* 环境缺 BigInt/SSR 时静默保持 0 */ }
var faServerTime = (typeof g_ServerTime !== 'undefined') ? g_ServerTime : Math.floor(Date.now() / 1000);
// 防御性检查 — 确保 g_AccountID 存在后再访问（避免非 Steam 商店页面报错）
// 修复 — 补充 application_config 元素守卫 + try-catch。之前直接
//   application_config.getAttribute() 无 typeof 守卫，在油猴 beta 版沙箱隔离下若页面
//   全局不可见会抛 ReferenceError，中断整个 IIFE 导致面板无法打开。getAttribute + JSON.parse
//   也可能因数据缺失抛错，统一用 try-catch 包裹保证单点失败不阻断启动。
if(window.location.host == "store.steampowered.com"
    && faAccountID != 0
    && _faCfgEl){
    try{
        access_token = JSON.parse(_faCfgEl.getAttribute("data-store_user_config")).webapi_token
        var _faUserinfo = JSON.parse(_faCfgEl.getAttribute("data-userinfo"));
        // sid64 必须是 17 位纯字符串。userinfo.steamid 若以 JSON 数字下发，
        //   JSON.parse 会按 2^53 舍入丢低位（sid64 ≈ 7.66e16 > 2^53）→ 指向不存在的账号。
        //   非干净 17 位串时用 accountid32 + 基址做十进制字符串加法重算（与 Lua 后端同纪律，不碰浮点）。
        steamid = String(_faUserinfo.steamid == null ? '' : _faUserinfo.steamid);
        if (!/^\d{17}$/.test(steamid) && _faUserinfo.accountid) {
            steamid = faFitAddDec('76561197960265728', String(_faUserinfo.accountid));
        }
    }catch(_e){
        console.warn('[FA] application_config 解析失败，跳过账号初始化:', _e);
    }
    if(saves.steamid ==""){
        saves.steamid = steamid
    }
    if(saves.steamid != steamid){
        if (saves.noPrompt == null || saves.noPrompt == false){
            ShowConfirmDialog('脚本提示','当前页面登录的账号与缓存账号不对应，脚本可能会出现一些未知的错误，是否需要重新扫描？','扫描家庭库','取消').done(()=>{scan(true)}).fail(()=>{
                ShowAlertDialog('脚本提示','如果需要手动扫描，可以在Steam主页右上角进入进行扫描','好的')
                saves.noPrompt = true
                savestorage()
            })
        }
    }
}
// v2.44.0：无 #application_config 的新版 SSR 页（愿望单等）用上面解析出的本人 sid64 补齐 steamid，
//   并回填空的 saves.steamid，保证 owners.includes(saves.steamid) 的「本人/他人共享」判定准确。
if (!steamid && /^\d{17}$/.test(faSelfSid64FromDom || '')) {
    steamid = faSelfSid64FromDom;
}
if (steamid && saves && saves.steamid === '') {
    saves.steamid = steamid;
    try { savestorage(); } catch (_ssErr) {}
}

// ==================== 同源 /um 浏览器 API 通路 ====================
// 背景（2026-12 实测）：Steam 商店页 application_config 的 data-store_user_config
//   已不再下发 webapi_token（只剩 shoppingcart / wishlist_item_count 等），
//   documentElement 全文也搜不到；旧兜底 /pointssummary/ajaxgetasyncconfig 返回 HTML（已下线）。
//   新版商店前端（store main.js 的 os 传输层）改为同源 /um/<Service>/<Method>/
//   代理：Cookie (steamLoginSecure) 鉴权，请求/响应均为 protobuf，401 时前端会
//   POST login.steampowered.com/jwt/ajaxrefresh 刷新登录 Cookie 后重试。
//   本模块在商店页用 /um 取家庭组/共享库/成员时长；其它站点仍回落到旧 access_token 通路。
//   接口形态实测与 SteamDatabase Protobufs 的 service_familygroups / service_player 一致：
//   - /um/FamilyGroups/GetFamilyGroupForUser/  (steamid varint + include_family_group_response)
//   - /um/FamilyGroups/GetFamilyGroup/          (family_groupid varint)
//   - /um/FamilyGroups/GetSharedLibraryApps/    (fixed64 family_groupid + include_own)
//   - /um/Player/GetOwnedGames/                 (steamid varint + include_appinfo/played_free_games)
//   - /um/Player/GetPlayerLinkDetails/          (repeated steamids varint)
//   GetRecentlyPlayedGames 未暴露为浏览器 API，改由 GetOwnedGames 的 playtime_2weeks 派生。
var faUmState = { loginRefreshPromise: null };

function faUmAuthAvailable() {
    return window.location.host === 'store.steampowered.com';
}

// 是否还有可用的鉴权数据源（商店页 /um Cookie 通路 / 可选 API Key / 旧 token 兜底）
// API Key 也算有效数据源 —— 否则 keylol 等非商店页 + 无 token 时，
//   价值洞察的成员时长抓取会被整体跳过（时长加权永远 0 分）
function faHasAuthSource() {
    return !!access_token || faUmAuthAvailable() || !!faFitLoadApiKey();
}

function faPbVarintBytes(n) {
    var v = BigInt(n), out = [];
    do {
        var b = Number(v & 0x7Fn);
        v >>= 7n;
        if (v > 0n) b |= 0x80;
        out.push(b);
    } while (v > 0n);
    return out;
}
function faPbKey(field, wire) { return faPbVarintBytes(BigInt(field * 8 + wire)); }
function faPbVarintField(field, n) { return faPbKey(field, 0).concat(faPbVarintBytes(n)); }
function faPbFixed64Field(field, n) {
    var v = BigInt(n), out = faPbKey(field, 1);
    for (var i = 0; i < 8; i++) { out.push(Number(v & 0xFFn)); v >>= 8n; }
    return out;
}
function faPbB64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
}
// 通用 protobuf 解码：返回 { fieldNo: [value...] }。
//   wire 0 → Number（>2^53 时保留 BigInt）；wire 1 → BigInt；wire 2 → Uint8Array；wire 5 → 跳过。
function faPbDecode(bytes) {
    var out = {}, i = 0;
    function readVarint() {
        var r = 0n, sh = 0n, b;
        do { b = bytes[i++]; r |= BigInt(b & 0x7F) << sh; sh += 7n; } while (b & 0x80);
        return r;
    }
    while (i < bytes.length) {
        var k = readVarint();
        var f = Number(k >> 3n), w = Number(k & 7n), v;
        if (w === 0) {
            v = readVarint();
            if (v <= 9007199254740991n) v = Number(v);
        } else if (w === 1) {
            var r64 = 0n;
            for (var j = 0; j < 8; j++) r64 |= BigInt(bytes[i++]) << BigInt(8 * j);
            v = r64;
        } else if (w === 2) {
            var len = Number(readVarint());
            v = bytes.slice(i, i + len);
            i += len;
        } else if (w === 5) {
            i += 4;
            v = null;
        } else {
            break;
        }
        (out[f] = out[f] || []).push(v);
    }
    return out;
}
function faPbFirst(msg, field, fallback) {
    return (msg && msg[field] && msg[field].length) ? msg[field][0] : fallback;
}
function faPbNum(v) { return typeof v === 'bigint' ? Number(v) : (v || 0); }
function faPbSid(v) { return v == null ? '' : String(v); }
function faPbStr(v) {
    if (!(v instanceof Uint8Array)) return '';
    try { return new TextDecoder().decode(v); } catch (e) { return ''; }
}

// 登录 Cookie 失效时按商店前端的做法刷新（ajaxrefresh → login/settoken）
function faUmRefreshLogin() {
    if (faUmState.loginRefreshPromise) return faUmState.loginRefreshPromise;
    faUmState.loginRefreshPromise = fetch('https://login.steampowered.com/jwt/ajaxrefresh', {
        method: 'POST',
        credentials: 'include',
        body: new URLSearchParams({ redir: window.location.href })
    }).then(function (r) {
        return r.ok ? r.json() : null;
    }).then(function (j) {
        if (!j || !j.success || !j.login_url) return false;
        var p = new URLSearchParams();
        Object.keys(j).forEach(function (k) {
            if (typeof j[k] === 'string') p.append(k, j[k]);
        });
        return fetch(j.login_url, { method: 'POST', credentials: 'include', body: p }).then(function (r2) {
            return r2.ok;
        });
    }).catch(function () {
        return false;
    }).then(function (ok) {
        faUmState.loginRefreshPromise = null;
        return ok;
    });
    return faUmState.loginRefreshPromise;
}

// 调一次 /um 接口并返回解码后的字段表；429/5xx 退避重试，401 刷新登录态后重试一次。
function faUmFetch(service, method, bodyBytes, options) {
    options = options || {};
    var timeout = options.timeout || 25000;
    var maxRetries = options.retries != null ? options.retries : 2;
    var url = '/um/' + service + '/' + method + '/';
    if (bodyBytes && bodyBytes.length) {
        url += '?input_protobuf_encoded=' + encodeURIComponent(faPbB64(bodyBytes));
    }
    var attempt = 0, refreshed = false;
    function once() {
        var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeout) : null;
        return fetch(url, { credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
            if (timer) clearTimeout(timer);
            if (r.status === 401 && !refreshed) {
                refreshed = true;
                return faUmRefreshLogin().then(function (ok) {
                    if (!ok) throw new Error('HTTP 401');
                    return once();
                });
            }
            if ((r.status === 429 || r.status >= 500) && attempt < maxRetries) {
                attempt++;
                return new Promise(function (res) { setTimeout(res, attempt * 1200); }).then(once);
            }
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer().then(function (buf) {
                return faPbDecode(new Uint8Array(buf));
            });
        }, function (err) {
            if (timer) clearTimeout(timer);
            if (attempt < maxRetries) {
                attempt++;
                return new Promise(function (res) { setTimeout(res, attempt * 1000); }).then(once);
            }
            throw err;
        });
    }
    return once();
}

// 家庭组信息 → 旧 REST 响应形状 {family_groupid, family_group, ...}
function faUmGetFamilyInfo() {
    var sid64 = /^\d{17}$/.test(String(steamid || '')) ? String(steamid)
        : (faAccountID ? faFitAddDec('76561197960265728', String(faAccountID)) : '');
    if (!sid64) return Promise.reject(new Error('缺少登录账号 SteamID'));
    var body = faPbVarintField(1, sid64).concat(faPbVarintField(2, 1));
    return faUmFetch('FamilyGroups', 'GetFamilyGroupForUser', body).then(function (d) {
        var noFamilyErr = function () {
            var e = new Error('当前账号未加入家庭组');
            e.code = 'NO_FAMILY';
            return e;
        };
        if (faPbNum(faPbFirst(d, 2, 0)) === 1) throw noFamilyErr();
        var gid = faPbSid(faPbFirst(d, 1, ''));
        if (!gid || gid === '0') throw noFamilyErr();
        var groupMsg = faPbFirst(d, 8, null);
        var groupPromise = groupMsg
            ? Promise.resolve(faPbDecode(groupMsg))
            : faUmFetch('FamilyGroups', 'GetFamilyGroup', faPbVarintField(1, gid));
        return groupPromise.then(function (g) {
            var members = (g[2] || []).map(function (m) {
                var mm = faPbDecode(m);
                return {
                    steamid: faPbSid(faPbFirst(mm, 1, '')),
                    role: faPbNum(faPbFirst(mm, 2, 0)),
                    time_joined: faPbNum(faPbFirst(mm, 3, 0))
                };
            }).filter(function (m) { return m.steamid; });
            return {
                family_groupid: gid,
                family_name: faPbStr(faPbFirst(g, 1, null)),
                family_member: members,
                steamIdtoName: {},
                steamIdtoAvatar: {}
            };
        });
    });
}

// 共享库 → 旧 getfamilyGameList 的形状 {GameList, GameInfo}
function faUmGetSharedLibraryApps(family_groupid) {
    var body = faPbFixed64Field(1, family_groupid).concat(faPbVarintField(2, 1));
    return faUmFetch('FamilyGroups', 'GetSharedLibraryApps', body, { timeout: 40000 }).then(function (d) {
        var returnjson = { GameList: [], GameInfo: {} };
        (d[1] || []).forEach(function (appBytes) {
            var m = faPbDecode(appBytes);
            var appid = faPbNum(faPbFirst(m, 1, 0));
            var exclude = faPbNum(faPbFirst(m, 10, 0));
            if (!appid || exclude !== 0) return;
            returnjson.GameList.push(appid);
            returnjson.GameInfo[appid] = {
                name: faPbStr(faPbFirst(m, 6, null)),
                owners: (m[2] || []).map(function (x) { return faPbSid(x); }),
                time: faPbNum(faPbFirst(m, 11, 0)),
                icon_hash: faPbStr(faPbFirst(m, 9, null))
            };
        });
        returnjson.GameList.sort(function (a, b) {
            return (returnjson.GameInfo[b].time || 0) - (returnjson.GameInfo[a].time || 0);
        });
        return returnjson;
    });
}

// 成员游戏库 → 旧 IPlayerService/GetOwnedGames 响应形状 {response:{game_count, games}}
function faUmGetOwnedGames(sid64, includeAppInfo) {
    var body = faPbVarintField(1, sid64)
        .concat(faPbVarintField(2, includeAppInfo ? 1 : 0), faPbVarintField(3, 1));
    return faUmFetch('Player', 'GetOwnedGames', body, { timeout: 30000 }).then(function (d) {
        var games = (d[2] || []).map(function (gameBytes) {
            var g = faPbDecode(gameBytes);
            return {
                appid: faPbNum(faPbFirst(g, 1, 0)),
                name: faPbStr(faPbFirst(g, 2, null)),
                playtime_2weeks: faPbNum(faPbFirst(g, 3, 0)),
                playtime_forever: faPbNum(faPbFirst(g, 4, 0)),
                img_icon_url: faPbStr(faPbFirst(g, 5, null)),
                rtime_last_played: faPbNum(faPbFirst(g, 11, 0))
            };
        });
        return { response: { game_count: faPbNum(faPbFirst(d, 1, games.length)), games: games } };
    });
}

// 成员昵称/头像 → 旧 IPlayerService/GetPlayerLinkDetails 响应形状 {response:{accounts}}
//   头像 URL 由 sha_digest_avatar(20 字节 SHA1) 还原，与旧接口的 avatar 字段一致。
function faUmGetPlayerLinkDetails(steamids) {
    var body = [];
    steamids.forEach(function (sid) {
        if (/^\d{17}$/.test(String(sid))) body = body.concat(faPbVarintField(1, sid));
    });
    return faUmFetch('Player', 'GetPlayerLinkDetails', body, { timeout: 20000 }).then(function (d) {
        var accounts = (d[1] || []).map(function (accountBytes) {
            var a = faPbDecode(accountBytes);
            var pubBytes = faPbFirst(a, 1, null);
            if (!(pubBytes instanceof Uint8Array)) return { public_data: {} };
            var p = faPbDecode(pubBytes);
            var digest = faPbFirst(p, 9, null);
            var avatar = '';
            if (digest instanceof Uint8Array && digest.length) {
                var hex = '';
                for (var i = 0; i < digest.length; i++) hex += ('0' + digest[i].toString(16)).slice(-2);
                avatar = 'https://avatars.fastly.steamstatic.com/' + hex + '_full.jpg';
            }
            return {
                public_data: {
                    steamid: faPbSid(faPbFirst(p, 1, '')),
                    persona_name: faPbStr(faPbFirst(p, 10, null)),
                    avatar: avatar
                }
            };
        });
        return { response: { accounts: accounts } };
    });
}

// 注入 ds_flag 系列标记的 CSS 样式 — 新版 Steam React 布局(愿望单/搜索等)不再提供
// 原生 ds_flag CSS 类(position:absolute 等),导致脚本创建的标记 div 因缺少定位样式而被
// 父容器 overflow:hidden 裁剪,不可见。此处在 Steam 商店页面全局注入样式,兼容新旧布局。
if (window.location.host == "store.steampowered.com") {
    var faFlagCss = ''
        // 基础标记样式作用域收窄 — .ds_flag → .ds_flag.ds_family_share_flag。
        //   旧版全局 .ds_flag{...!important} 会连 Steam 原生标记(已在库中/已在愿望单/
        //   购物车/已忽略)一起改写: top:14px→0、z-index:5→20、padding/字号/行高全被覆盖,
        //   且 right:0!important 与原生 left:0 叠加把原生标记拉伸为整行宽度。
        //   收窄后仅作用于脚本自建的家庭共享标记,原生标记保持 Steam 原生渲染。
        // z-index 从 5 提升至 20,确保标记层级高于 Steam 新版 React 布局中的
        //   覆盖元素(折扣徽章/平台图标/渐变遮罩等),避免家庭共享标记被盖住不可见
        // 补充 left:auto!important — 原生 .ds_flag{left:0} 未被覆盖时与 right:0
        //   叠加同样会把脚本标记拉伸为整行宽度,显式置 left:auto 保证右上角徽章形态;
        //   补充 height:auto!important — 原生 .ds_flag{height:18px} 与脚本 padding 2px +
        //   line-height 16px(合计 20px)冲突,底部 2px 文字会溢出背景。
        + '.ds_flag.ds_family_share_flag{position:absolute!important;left:auto!important;right:0!important;top:0!important;z-index:20!important;'
        + 'padding:2px 6px!important;font-size:11px!important;line-height:16px!important;height:auto!important;'
        + 'border-radius:0 0 0 3px!important;white-space:nowrap!important;text-align:right!important;'
        + 'pointer-events:auto!important;display:block!important;}'
        + '.ds_flagged{position:relative!important;}'
        // 修复首页主轮播(轮询播放)布局错位 — Steam 轮播容器
        //   .carousel_items:not(.no_paging) 的子项原生以 position:absolute;top:0;left:0
        //   叠放(store.css),仅 .focus 项 position:relative 占据布局空间。
        //   脚本给轮播卡片(首页主轮播 a.store_main_capsule 等)添加 ds_flagged 后,
        //   上方 .ds_flagged{position:relative!important} 令所有被标记项进入文档流,
        //   多张卡片垂直堆叠 → 轮播区域高度暴涨、整页布局错位。
        //   桌面端(≥911px 且非 GamepadMode)以更高特异度恢复轮播项原生定位;
        //   移动端(≤910px)与 GamepadMode 原生本就是 relative 横向滚动布局,无需恢复。
        + '@media screen and (min-width: 911px){'
        + 'html:not(.GamepadMode) .carousel_items:not(.no_paging) > .ds_flagged{position:absolute!important;top:0!important;left:0!important;}'
        + 'html:not(.GamepadMode) .carousel_items:not(.no_paging) > .ds_flagged.focus{position:relative!important;}'
        + '}'
        // 修复大捆绑包购买框条带(.bundle_contents_preview)被 .ds_flagged 全局 relative 破坏
        //   原生扇形堆叠 — Steam 对条目较多的捆绑包(如 10for10 10/10)给除首个外的条目加 .floated
        //   并内联 left:N%/z-index；原生 game.css 规则
        //   .bundle_contents_preview a.bundle_contents_preview_item.floated{position:absolute}
        //   让它们在 .bundle_contents_preview_position(position:relative;overflow:hidden) 内按百分比
        //   重叠排开(即商店原生的"堆叠"效果)。脚本给已拥有条目加 ds_flagged 后，上方
        //   .ds_flagged{position:relative!important} 以 !important 压过原生 absolute，条目退回普通流
        //   位置后再叠加 left% 偏移 → 间距被拉大、右侧条目被 overflow:hidden 裁切(截图：10/10 捆绑包
        //   只剩 4 个封面且中间大片空白)。以更高特异度(4 类 + 1 元素) + !important 恢复 .floated 条目
        //   的绝对定位；首个条目(非 floated)原生即 position:relative 且承担条带高度，保持不动。
        + '.bundle_contents_preview a.bundle_contents_preview_item.floated.ds_flagged{position:absolute!important;top:0!important;}'
        // 捆绑包购买框状态行「本人/家庭组拥有」汇总徽章 — 大捆绑包扇形堆叠/折叠时，
        //   不点开「捆绑包信息」也能直接看到拥有情况。徽章注入 p.package_contents 状态句末尾、
        //   .bundle_contents_preview 条带之前；选择器加 .package_contents 前缀，特异度压过 Steam
        //   对 .package_contents span/b 的原生配色，避免被主题色覆盖。
        + '.package_contents .fa-bundle-own-summary{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-left:10px;padding:1px 9px;border-radius:11px;font-size:11px;line-height:18px;white-space:nowrap;background:rgba(102,192,244,.10);border:1px solid rgba(102,192,244,.30);color:#c7d5e0;box-shadow:0 1px 3px rgba(0,0,0,.28);font-family:inherit;}'
        + '.package_contents .fa-bundle-own-summary .fa-bos-self{color:#9fd8ff;}'
        + '.package_contents .fa-bundle-own-summary .fa-bos-family{color:#d6b3ff;}'
        + '.package_contents .fa-bundle-own-summary .fa-bos-other{color:#e6c8ff;opacity:.92;}'
        + '.package_contents .fa-bundle-own-summary b{font-weight:600;margin:0 1px;}'
        + '.package_contents .fa-bundle-own-summary .fa-bos-sep{opacity:.35;}'
        + '@media screen and (max-width:910px){.package_contents .fa-bundle-own-summary{margin-left:6px;padding:0 7px;}}'
        // 横版条目(捆绑包/搜索结果/愿望单/标签页)紧凑家庭共享徽章
        //   覆盖 .ds_flag 的 right:0 + 原生 width:100%,改为左上角固定尺寸图标
        // 显式设置 z-index:20,避免在部分布局中被 capsule 图片容器遮挡
        // 选择器同步提权为 .ds_flag.fa-fs-compact — 基础规则收窄为
        //   .ds_flag.ds_family_share_flag(特异度 0,2,0)后,原 .fa-fs-compact(0,1,0)
        //   在 left/right/width/padding 等冲突属性上不再胜出,紧凑徽章会退化为整行标记
        + '.ds_flag.fa-fs-compact{left:0!important;right:auto!important;width:20px!important;height:20px!important;'
        + 'padding:0!important;font-size:0!important;line-height:0!important;'
        + 'border-radius:0 0 3px 0!important;text-align:center!important;z-index:20!important;}'
        // 修复搜索页(热销榜/热门推荐等)家庭共享紫色标记不可见问题
        //   根因: Steam 原生 CSS(shared_global.css)中 .ds_collapse_flag.ds_flagged .ds_flag
        //   设置了 max-width:0;overflow:hidden;,使标记默认折叠不可见,仅 hover 时展开(max-width:120px)。
        //   搜索结果行(a.search_result_row.ds_collapse_flag)被脚本添加 ds_flagged 类后,
        //   家庭共享标记被 max-width:0 裁剪为 0 宽度 → 紫色标记完全不可见。
        //   注意: max-width 优先级高于 width(即使 width 带 !important),因为它们是不同属性,
        //   CSS 盒模型约束 max-width >= width 在级联之后应用,故必须显式覆盖 max-width。
        //   仅针对 .ds_family_share_flag 覆盖,不影响 Steam 原生 owned/wishlist 标记的折叠交互。
        // 补充 width:auto!important — home.css 的容器查询
        //   @container ds_flagged_capsule (max-width:250px){.ds_flag{width:0;overflow:hidden}}
        //   会把小尺寸 capsule(如 184px 宽网格卡片)上的脚本标记折叠为 0 宽度,
        //   旧版仅覆盖 max-width/overflow 不够,width:0 依然生效,须显式恢复 width:auto。
        + '.ds_family_share_flag{max-width:none!important;width:auto!important;overflow:visible!important;transition:none!important;}'
        // 按钮行 flex 布局从 keylol 专属样式移到这里 —— 商店页此前没有这两条规则,
        //   .already_owned_actions 走原生 block/float 布局,被移入的"获取帮助" wrapper 会
        //   独占一行堆在"查看贡献者"上面(截图事故)。商店页全局注入后按钮行恒为横排。
        + '.fa-owned-actions{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:8px;}'
        + '.fa-owned-actions .game_area_already_owned_btn{float:none!important;flex-shrink:0!important;}'
        // 愿望单「家庭组已有」高亮 — 行级紫色左竖条 + 轻量紫色氛围底光(不覆盖原生 background-color/布局)，
        //   配合封面右上角既有 .ds_family_share_flag 紫色文字旗帜，整行一眼可辨且不挡购买/移除按钮。
        + '.fa-wl-fam-row{background-image:linear-gradient(90deg,rgba(168,85,247,0.22) 0%,rgba(168,85,247,0.10) 42%,rgba(168,85,247,0.03) 100%)!important;box-shadow:inset 3px 0 0 #a855f7,0 0 0 1px rgba(168,85,247,0.28)!important;}'
        // 「淡化非家庭共享」筛选 — 只调 opacity，不动 display/高度，兼容虚拟滚动列表的高度换算
        + '.fa-wl-dim-row{opacity:0.30!important;transition:opacity .15s ease!important;}'
        + '.fa-wl-dim-row:hover{opacity:0.88!important;}'
        // 无封面链接的紧凑行回退徽章（左上角小胶囊，避开整行横幅）
        + '.ds_flag.ds_family_share_flag.fa-wl-fam-flag-inline{left:6px!important;right:auto!important;top:6px!important;width:auto!important;height:auto!important;padding:2px 8px!important;font-size:11px!important;line-height:16px!important;border-radius:3px!important;border-bottom-left-radius:3px!important;}'
        // 愿望单家庭组已有汇总与筛选条（插在列表外层容器之前，不进入 React 虚拟列表子节点）
        + '.fa-wl-fam-bar{display:flex!important;align-items:center!important;justify-content:space-between!important;flex-wrap:wrap!important;gap:10px!important;margin:8px 0 12px!important;padding:9px 14px!important;border-radius:6px!important;background:linear-gradient(90deg,rgba(124,58,237,0.18),rgba(124,58,237,0.07))!important;border:1px solid rgba(168,85,247,0.38)!important;font-size:13px!important;color:#e5e7eb!important;box-sizing:border-box!important;font-family:inherit!important;}'
        + '.fa-wl-fam-bar .fa-wl-fam-bar-title{display:flex!important;align-items:center!important;flex-wrap:wrap!important;gap:6px!important;font-weight:600!important;color:#ede9fe!important;}'
        + '.fa-wl-fam-bar .fa-wl-fam-bar-title b{color:#fff!important;font-size:14px!important;font-weight:700!important;padding:0 2px!important;}'
        + '.fa-wl-fam-bar .fa-wl-fam-bar-sub{font-weight:400!important;color:#c4b5fd!important;font-size:12px!important;margin-left:6px!important;}'
        + '.fa-wl-fam-bar .fa-wl-fam-bar-sub.fa-wl-sub-strong{color:#a7f3d0!important;font-weight:600!important;}'
        + '.fa-wl-fam-bar .fa-wl-fam-bar-actions{display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:wrap!important;}'
        + '.fa-wl-fam-bar button{cursor:pointer!important;border:1px solid rgba(168,85,247,0.5)!important;background:rgba(124,58,237,0.22)!important;color:#f3e8ff!important;font-size:12px!important;padding:4px 12px!important;border-radius:4px!important;line-height:18px!important;font-family:inherit!important;}'
        + '.fa-wl-fam-bar button:hover{background:rgba(124,58,237,0.40)!important;}'
        + '.fa-wl-fam-bar button.fa-wl-btn-active{background:#7c3aed!important;color:#fff!important;border-color:#a855f7!important;}'
    if (typeof GM_addStyle === 'function') {
        GM_addStyle(faFlagCss);
    } else {
        var faFlagStyleEl = document.createElement('style');
        faFlagStyleEl.textContent = faFlagCss;
        (document.head || document.documentElement).appendChild(faFlagStyleEl);
    }
}

// ==================== Barter.vg Bundle 数据获取与缓存模块 ====================
// 数据源：https://bartervg.com/browse/bundles/json/
// 返回格式：{"18500":{"bundles":5,"bundles_packages":3},"232810":{"bundles":1},...}（Key 是 appID 字符串）
var faBundleData = null;
var faBundleLoading = false;
const FA_BUNDLE_CACHE_KEY = 'fa_bundle_cache';
const FA_BUNDLE_CACHE_TTL = 48 * 60 * 60 * 1000; // 48h，与 SWI 一致

// 返回该游戏进过的包数量（0 表示未进包）
function getBundleCount(appId) {
    if (!faBundleData || !appId) return 0;
    var entry = faBundleData[String(appId)];
    return entry ? (entry.bundles || 0) : 0;
}

function faLoadBundleData() {
    if (faBundleData || faBundleLoading) return;
    faBundleLoading = true;
    // 优先 IDB(快速),GM 兜底
    var cached = faIDB.get(FA_BUNDLE_CACHE_KEY, null);
    var cachedTime = faIDB.get(FA_BUNDLE_CACHE_KEY + '_time', 0);
    if (!cached) {
        try {
            cached = GM_getValue(FA_BUNDLE_CACHE_KEY, null);
            cachedTime = GM_getValue(FA_BUNDLE_CACHE_KEY + '_time', 0);
        } catch (e) {}
    }
    if (cached && (Date.now() - cachedTime < FA_BUNDLE_CACHE_TTL)) {
        faBundleData = cached;
        faBundleLoading = false;
        console.log('[FA] Bundle 缓存命中: ' + Object.keys(cached).length + ' 条记录');
        return;
    }
    GM_xmlhttpRequest({
        method: 'GET',
        url: 'https://bartervg.com/browse/bundles/json/',
        timeout: 30000,
        onload: function(r) {
            try {
                var json = JSON.parse(r.responseText);
                if (Object.keys(json).length < 7000) {
                    console.warn('[FA] Barter.vg bundles 数据 sanity check 失败（记录数: ' + Object.keys(json).length + '）');
                    return;
                }
                faBundleData = json;
                // IDB 优先,GM 兜底
                try { faIDB.set(FA_BUNDLE_CACHE_KEY, json); faIDB.set(FA_BUNDLE_CACHE_KEY + '_time', Date.now()); } catch (e) {}
                try { GM_setValue(FA_BUNDLE_CACHE_KEY, json); GM_setValue(FA_BUNDLE_CACHE_KEY + '_time', Date.now()); } catch (e) {}
                console.log('[FA] Bundle 数据加载完成: ' + Object.keys(json).length + ' 条记录');
            } catch(e) {
                console.warn('[FA] Bundle 数据解析失败:', e);
            } finally {
                faBundleLoading = false;
            }
        },
        onerror: function() {
            console.warn('[FA] Bundle 数据获取失败（网络错误）');
            faBundleLoading = false;
        },
        ontimeout: function() {
            console.warn('[FA] Bundle 数据获取超时');
            faBundleLoading = false;
        }
    });
}

// ==================== 年度大作(GOTY) 数据获取与缓存模块 ====================
// 参考 sglv-game-collection.lib.js 的年度大作标签页实现
// 数据源：https://raw.githubusercontent.com/steamplus-kit/steam-namespace/refs/heads/main/data/YYYYMMDD.json
// JSON 格式：[{ name: "游戏名", date: "2026年01月30日", appid: 2362060 }, ...]
// URL 含日期，每日可能更新；按当天日期回退最多 30 天查找最新可用文件
var faGotyData = null;           // [{ appid, name, date }, ...]
var faGotyLoading = false;
var faGotyAppIdSet = null;       // Set<number>，快速查找
const FA_GOTY_CACHE_KEY = 'fa_goty_cache';
const FA_GOTY_CACHE_TTL = 12 * 60 * 60 * 1000; // 12h
const FA_GOTY_DATA_BASE = 'https://raw.githubusercontent.com/steamplus-kit/steam-namespace/refs/heads/main/data/';

// 年度汇总文件优先 —— 仓库 data/ 下只有 YYYY.json(年度汇总,143 条)与
//   YYYYMMDD.json 稀疏快照(如 20260730.json),不再每日生成。旧的"当天回退 30 天"
//   策略会连发 30 个 404 并在控制台刷屏,且多数时候拿不到数据。改为按当前年份
//   直接请求年度汇总,稀疏快照仅作为可选兜底。
// 日期 → "YYYYMMDD" 字符串（保留给旧快照兜底）
function _faGotyDateKey(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + m + day;
}
// 年度汇总 URL（主数据源）：data/YYYY.json
function _faGotyYearUrl(y) { return FA_GOTY_DATA_BASE + y + '.json'; }
function _faGotyUrlForDate(d) { return FA_GOTY_DATA_BASE + _faGotyDateKey(d) + '.json'; }

// 同步从缓存加载 GOTY 数据（GM_getValue 同步读取），构建 appId Set
// 优先 IDB 读,GM 兜底 + 自动迁移
function _faGotyCacheRead() {
    var cached = faIDB.get(FA_GOTY_CACHE_KEY, null);
    if (!cached) {
        try { cached = GM_getValue(FA_GOTY_CACHE_KEY, null); } catch (e) {}
        if (cached) { try { faIDB.set(FA_GOTY_CACHE_KEY, cached); } catch (e) {} }
    }
    return cached;
}
function _faGotyCacheWrite(obj) {
    try { faIDB.set(FA_GOTY_CACHE_KEY, obj); } catch (e) {}
    try { GM_setValue(FA_GOTY_CACHE_KEY, obj); } catch (e) {}
}
function faLoadGotyFromCacheSync() {
    if (faGotyData) return;
    try {
        var cached = _faGotyCacheRead();
        if (cached && cached.timestamp && (Date.now() - cached.timestamp < FA_GOTY_CACHE_TTL) && Array.isArray(cached.data)) {
            faGotyData = cached.data;
            faGotyAppIdSet = new Set(faGotyData.map(function(g) { return g.appid; }));
            console.log('[FA] GOTY 缓存命中(sync): ' + faGotyData.length + ' 条记录');
        }
    } catch(e) { console.warn('[FA] GOTY 缓存读取失败:', e); }
}

// 异步加载 GOTY 数据（带缓存 + 30 天日期回退）
function faLoadGotyData(force) {
    if (faGotyData && !force) return Promise.resolve(faGotyData);
    if (faGotyLoading) return Promise.resolve(null);
    faGotyLoading = true;
    // 先读缓存
    if (!force) {
        try {
            var cached = _faGotyCacheRead();
            if (cached && cached.timestamp && (Date.now() - cached.timestamp < FA_GOTY_CACHE_TTL) && Array.isArray(cached.data)) {
                faGotyData = cached.data;
                faGotyAppIdSet = new Set(faGotyData.map(function(g) { return g.appid; }));
                faGotyLoading = false;
                console.log('[FA] GOTY 缓存命中: ' + faGotyData.length + ' 条记录');
                // 后台静默刷新
                _faRefreshGotyFromRemote(false);
                return Promise.resolve(faGotyData);
            }
        } catch(e) { console.warn('[FA] GOTY 缓存读取失败:', e); }
    }
    return _faRefreshGotyFromRemote(true).then(function() {
        faGotyLoading = false;
        return faGotyData;
    }).catch(function() {
        faGotyLoading = false;
        return null;
    });
}

// 远程获取：v2.32 年度汇总优先，失败再回退近 30 天的稀疏快照
function _faRefreshGotyFromRemote(showLoading) {
    return new Promise(function(resolve) {
        if (typeof GM_xmlhttpRequest !== 'function') { resolve(null); return; }
        // 主源：当前年份 + 上一年的年度汇总（跨年 1 月兜底）
        var now = new Date();
        var tryUrls = [
            _faGotyYearUrl(now.getFullYear()),
            _faGotyYearUrl(now.getFullYear() - 1)
        ];
        // 兜底：近 30 天稀疏快照（旧行为，避免年度文件临时下线时完全拿不到）
        for (var i = 0; i < 30; i++) {
            var d = new Date(now);
            d.setDate(d.getDate() - i);
            tryUrls.push(_faGotyUrlForDate(d));
        }
        var attemptIdx = 0;
        function tryNext() {
            if (attemptIdx >= tryUrls.length) {
                if (showLoading) console.warn('[FA] GOTY 数据获取失败：年度汇总与近 30 天快照均不可用');
                resolve(null);
                return;
            }
            var url = tryUrls[attemptIdx];
            attemptIdx++;
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                timeout: 15000,
                onload: function(r) {
                    try {
                        if (r.status === 404 || !r.responseText) { tryNext(); return; }
                        var data = JSON.parse(r.responseText);
                        if (!Array.isArray(data) || data.length === 0) { tryNext(); return; }
                        var games = data
                            .filter(function(g) { return g && g.appid && Number(g.appid) > 0; })
                            .map(function(g) { return { appid: Number(g.appid), name: g.name || ('App ' + g.appid), date: g.date || '' }; });
                        if (games.length === 0) { tryNext(); return; }
                        faGotyData = games;
                        faGotyAppIdSet = new Set(games.map(function(g) { return g.appid; }));
                        try {
                            _faGotyCacheWrite({ data: games, timestamp: Date.now() });
                        } catch(e) { /* 忽略 */ }
                        console.log('[FA] GOTY 数据加载完成: ' + games.length + ' 条记录');
                        resolve(faGotyData);
                    } catch(e) { tryNext(); }
                },
                onerror: function() { tryNext(); },
                ontimeout: function() { tryNext(); }
            });
        }
        tryNext();
    });
}

// 判断某 appid 是否为年度大作
function faIsGoty(appId) {
    if (!appId || !faGotyAppIdSet) return false;
    return faGotyAppIdSet.has(Number(appId));
}

// ==================== DLC 识别模块（双源检测，参考 steam-game-library-viewer v2.9.6） ====================
// 数据源1: Barter.vg DLC 数据库 https://bartervg.com/browse/dlc/json/
//   返回格式: {"239550":{"base_appID":221380,"base_item_id":125},...}（Key 是 DLC 的 appID）
// 数据源2: Steam IStoreBrowseService/GetItems 的 type 字段（type=1 为 dlc, type=6 为 music）
//   对 Barter.vg 未收录的新 DLC/冷门 DLC 进行补充识别
var faDlcDbData = null;       // { "dlcAppId": { base_appID: 123, base_item_id: 45 } }
var faDlcDbPromise = null;    // 存储 in-flight Promise，避免并发调用返回 null
const FA_DLC_DB_CACHE_KEY = 'fa_dlc_db_cache';
const FA_DLC_DB_CACHE_TTL = 48 * 60 * 60 * 1000; // 48h，与 bundle 数据一致

// 全库存应用类型映射（补充 Barter.vg 未覆盖的 DLC/music）
var faAppTypeMap = null;       // { "appId": "dlc" | "music" | "game" | ... }
var faAppTypePromise = null;
const FA_APP_TYPES_CACHE_KEY = 'fa_app_types_cache';
const FA_APP_TYPES_CACHE_TTL = 48 * 60 * 60 * 1000; // 48h

// 双源 DLC 检测：Barter.vg DLC 数据库 OR Steam type=dlc/music
function faIsDlc(appId) {
    if (!appId) return false;
    var id = String(appId);
    if (faDlcDbData && faDlcDbData[id]) return true;
    if (faAppTypeMap) {
        var t = faAppTypeMap[id];
        if (t === 'dlc' || t === 'music') return true;
    }
    return false;
}

// 优先 IDB 读,GM 兜底 + 自动迁移(用于 DLC DB / App Types 这类大对象缓存)
function _faDlcCacheRead(key) {
    var cached = faIDB.get(key, null);
    if (!cached) {
        try { cached = GM_getValue(key, null); } catch (e) {}
        if (cached) { try { faIDB.set(key, cached); } catch (e) {} }
    }
    return cached;
}
// 同步从缓存加载 DLC 数据库和应用类型映射（IDB 优先,GM 兜底）
// 在面板首次渲染前调用，确保 faIsDlc() 可用，避免 DLC 计数初始为 0
function faLoadDlcDataFromCacheSync() {
    if (!faDlcDbData) {
        try {
            var cached = _faDlcCacheRead(FA_DLC_DB_CACHE_KEY);
            if (cached && cached.timestamp && (Date.now() - cached.timestamp < FA_DLC_DB_CACHE_TTL)) {
                faDlcDbData = cached.data;
                console.log('[FA] DLC 数据库缓存命中(sync): ' + Object.keys(faDlcDbData).length + ' 条记录');
            }
        } catch(e) { console.warn('[FA] DLC 数据库缓存读取失败:', e); }
    }
    if (!faAppTypeMap) {
        try {
            var cached2 = _faDlcCacheRead(FA_APP_TYPES_CACHE_KEY);
            if (cached2 && cached2.timestamp && (Date.now() - cached2.timestamp < FA_APP_TYPES_CACHE_TTL)) {
                faAppTypeMap = cached2.data;
                console.log('[FA] 应用类型缓存命中(sync): ' + Object.keys(faAppTypeMap).length + ' 条');
            }
        } catch(e) { console.warn('[FA] 应用类型缓存读取失败:', e); }
    }
}

// 异步加载 Barter.vg DLC 数据库（带缓存 + in-flight 去重）
function faLoadDlcDatabase() {
    if (faDlcDbData) return Promise.resolve(faDlcDbData);
    if (faDlcDbPromise) return faDlcDbPromise;
    faDlcDbPromise = new Promise(function(resolve) {
        // IDB 优先,GM 兜底
        var cached = _faDlcCacheRead(FA_DLC_DB_CACHE_KEY);
        if (cached && cached.timestamp && (Date.now() - cached.timestamp < FA_DLC_DB_CACHE_TTL)) {
            faDlcDbData = cached.data;
            console.log('[FA] DLC 数据库缓存命中: ' + Object.keys(faDlcDbData).length + ' 条记录');
            resolve(faDlcDbData);
            return;
        }
        console.log('[FA] 正在从 Barter.vg 获取 DLC 数据库...');
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://bartervg.com/browse/dlc/json/',
            timeout: 30000,
            onload: function(r) {
                try {
                    var json = JSON.parse(r.responseText);
                    if (!json || Object.keys(json).length < 7000) {
                        console.warn('[FA] Barter.vg DLC 数据 sanity check 失败（记录数: ' + (json ? Object.keys(json).length : 0) + '）');
                        resolve(null);
                        return;
                    }
                    faDlcDbData = json;
                    GM_setValue(FA_DLC_DB_CACHE_KEY, { data: json, timestamp: Date.now() });
                    // 同步写 IDB
                    try { faIDB.set(FA_DLC_DB_CACHE_KEY, { data: json, timestamp: Date.now() }); } catch (e) {}
                    console.log('[FA] DLC 数据库加载完成: ' + Object.keys(json).length + ' 条记录');
                    resolve(faDlcDbData);
                } catch(e) {
                    console.warn('[FA] DLC 数据库解析失败:', e);
                    resolve(null);
                }
            },
            onerror: function() { console.warn('[FA] DLC 数据库获取失败（网络错误）'); resolve(null); },
            ontimeout: function() { console.warn('[FA] DLC 数据库获取超时'); resolve(null); }
        });
    });
    faDlcDbPromise.then(function() { faDlcDbPromise = null; });
    return faDlcDbPromise;
}

// 通过 Steam GetItems 批量获取指定 appIds 的类型，补充 Barter.vg 未覆盖的 DLC
// 增量更新：仅获取 faAppTypeMap 中缺失的 appIds，已有数据不重复请求
function faEnrichAppTypes(appIds) {
    if (!appIds || appIds.length === 0) return Promise.resolve(faAppTypeMap);
    // 筛选出类型未知的 appIds（增量更新）
    var needFetch = appIds.filter(function(id) { return !faAppTypeMap || !faAppTypeMap[String(id)]; });
    if (needFetch.length === 0) return Promise.resolve(faAppTypeMap);
    if (faAppTypePromise) return faAppTypePromise;

    faAppTypePromise = new Promise(function(resolve) {
        // 检查缓存
        if (!faAppTypeMap) {
            // IDB 优先,GM 兜底
            var cached = _faDlcCacheRead(FA_APP_TYPES_CACHE_KEY);
            if (cached && cached.timestamp && (Date.now() - cached.timestamp < FA_APP_TYPES_CACHE_TTL)) {
                faAppTypeMap = cached.data;
                // 缓存命中后重新筛选增量
                needFetch = appIds.filter(function(id) { return !faAppTypeMap[String(id)]; });
                if (needFetch.length === 0) { resolve(faAppTypeMap); faAppTypePromise = null; return; }
            }
        }
        console.log('[FA] 正在获取 ' + needFetch.length + ' 个应用的类型信息...');
        var CHUNK = 200, CONCURRENCY = 3;
        var chunks = [];
        for (var i = 0; i < needFetch.length; i += CHUNK) chunks.push(needFetch.slice(i, i + CHUNK));
        var typeMap = faAppTypeMap ? Object.assign({}, faAppTypeMap) : {};
        var qIdx = 0;
        function worker() {
            if (qIdx >= chunks.length) return Promise.resolve();
            var chunk = chunks[qIdx++];
            var input = {
                ids: chunk.map(function(id) { return { appid: Number(id) }; }),
                context: { language: 'schinese', country_code: faCurrency.cc || 'cn', steam_realm: 1 },
                data_request: { include_release: false }
            };
            var reqUrl = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
            return faGmGetJson(reqUrl, 20000).then(function(resp) {
                var storeItems = (resp && resp.response && resp.response.store_items) || [];
                storeItems.forEach(function(si) {
                    if (si && si.appid) {
                        var typeStr = 'game';
                        if (typeof si.type === 'number') {
                            typeStr = ({ 0: 'game', 1: 'dlc', 2: 'software', 3: 'video', 4: 'series', 6: 'music', 7: 'tool', 8: 'video_series' })[si.type] || 'other';
                        } else if (si.type) {
                            typeStr = String(si.type).toLowerCase();
                        }
                        typeMap[String(si.appid)] = typeStr;
                    }
                });
                return new Promise(function(r) { setTimeout(r, 150); }).then(worker);
            }).catch(function() { return worker(); });
        }
        var workers = [];
        for (var w = 0; w < CONCURRENCY; w++) workers.push(worker());
        Promise.all(workers).then(function() {
            faAppTypeMap = typeMap;
            GM_setValue(FA_APP_TYPES_CACHE_KEY, { data: typeMap, timestamp: Date.now() });
            // 同步写 IDB
            try { faIDB.set(FA_APP_TYPES_CACHE_KEY, { data: typeMap, timestamp: Date.now() }); } catch (e) {}
            console.log('[FA] 应用类型获取完成: ' + Object.keys(typeMap).length + ' 条');
            resolve(faAppTypeMap);
            faAppTypePromise = null;
        });
    });
    return faAppTypePromise;
}

// 修复：faFmtHours / faEsc / faEscAttr 三个 helper 提到 IIFE 之外的脚本顶层。
// 原因 1：addBanner 等 IIFE 顶层函数在 addEventListener / MutationObserver 回调里被异步触发，
//     此时 init() 已返回，原 helper 的闭包作用域被释放，导致 ReferenceError。
// 原因 2：faNameAvatarHtml（8166 行）在 IIFE 外层定义，原来通过内联转义绕开 faEsc 的访问问题。
//     提升到脚本顶层后，IIFE 内部函数和外部函数（如 faNameAvatarHtml）都能正常访问，统一转义实现。

function faFmtHours(minutes) {
    if (!minutes || minutes <= 0) return '0h';
    // 整数化，修复浮点误差导致 "215h 29.33333333333394m" 显示问题
    minutes = Math.round(minutes);
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    if (h >= 1000) return (h / 1000).toFixed(1) + 'kh';
    if (h > 0) return h + 'h' + (m > 0 ? ' ' + m + 'm' : '');
    return m + 'm';
}
// 中文时长格式（游玩动态封面卡片用）——"8小时37分" / "37分" / "0分"
// 与 faFmtHours（"8h 37m"）并存，卡片窄列用中文单位更直观（参考参考图排版）
function faFmtDurCn(minutes) {
    if (!minutes || minutes <= 0) return '0分';
    minutes = Math.round(minutes);
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    if (h >= 10000) return (h / 10000).toFixed(1) + '万小时';
    var out = '';
    if (h > 0) out += h + '小时';
    if (m > 0) out += m + '分';
    return out || '0分';
}
function faEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function faEscAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

(function() {
    // 插件版本清单注册（共享宿主 v0.3.0）—— 让 Steam AI Agent 能读到本插件版本号。
    // ⚠️ 共享宿主缺失时静默跳过，绝不影响本插件主流程。
    try {
        var __PH = (typeof unsafeWindow !== 'undefined' && unsafeWindow.__PLUGIN_HOST__)
              || (typeof window !== 'undefined' && window.__PLUGIN_HOST__);
        if (__PH && typeof __PH.registerPlugin === 'function') {
            __PH.registerPlugin({ id: 'fa', name: 'Steam 家庭组游戏分析', family: 'core' });
        }
    } catch (e) { /* ignore */ }

    'use strict';
    // 全局 try-catch 兜底 — 修复油猴 beta 版中"我的贡献/面板无法打开"问题。
    //   之前整个 IIFE 无异常保护，任何单点错误(如 application_config 不可见、Chart.js 未加载、
    //   saves 结构异常)都会向上冒泡杀死整个脚本，导致 init() 不执行、按钮不渲染、面板打不开。
    //   此处捕获异常后降级重试 init()，保证单点失败不再阻断全部功能。
    //   注意: IIFE 内的顶层 return(如非 store 页、未登录)是正常退出，不触发 catch。
    try {
    // 异步加载 Barter.vg bundle 数据（不阻塞页面渲染，加载失败静默降级）
    faLoadBundleData();
    // 同步加载 DLC 数据库和应用类型缓存（确保面板首次渲染时 faIsDlc 可用）
    faLoadDlcDataFromCacheSync();
    // 同步加载年度大作(GOTY)缓存（确保愿望单/共享冷却筛选可用）
    faLoadGotyFromCacheSync();
// 统一封装 addedNodes 观察器，跳过文本节点与（可选的）插件自身 UI，减少重复监听代码
function faObserveAddedNodes(target, handler, skipPluginUi) {
    if (!target || typeof MutationObserver === 'undefined') return null;
    var obs = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
            var added = mutations[i].addedNodes;
            if (!added || !added.length) continue;
            for (var j = 0; j < added.length; j++) {
                var node = added[j];
                if (!node || node.nodeType !== 1) continue;
                if (skipPluginUi && faIsPluginUiNode(node)) continue;
                handler(node);
            }
        }
    });
    obs.observe(target, { childList: true, subtree: true });
    return obs;
}

// GameList 数组的 Set 索引缓存（引用或长度变化时重建），把 O(N) includes 降为 O(1)
var _faLibSet = null, _faLibSetSrc = null, _faLibSetLen = -1;
function faInFamilyLib(appid) {
    var gl = saves && saves.familyGameList && saves.familyGameList.GameList;
    if (!Array.isArray(gl) || !gl.length) return false;
    if (_faLibSet && _faLibSetSrc === gl && _faLibSetLen === gl.length) return _faLibSet.has(Number(appid));
    _faLibSet = new Set(gl.map(Number));
    _faLibSetSrc = gl;
    _faLibSetLen = gl.length;
    return _faLibSet.has(Number(appid));
}

    if(window.location.host == "keylol.com") {
        // 注入紫色家庭共享标记样式（参考 Keylol-Steam-Key-Tracker badge 设计）
        faKeylolInjectStyles();
        keyloladHover()

faObserveAddedNodes(document, function (node) { keyloladHover(node); }, false);

    }
    if(url.startsWith("steamdb.keylol.com/tooltip")){
        let id = Number(document.baseURI.split('#')[1].split("/")[1])

        if (saves.familyGameList.GameList.includes(id) && !saves.familyGameList.GameInfo[id].owners.includes(saves.steamid)) {
            (function wait_block(){
                let block = document.querySelector('div#game_score')
                if(block){

                    let plugging = document.createElement('div');
                    let innerHTML = `由 ${saves.familyGameList.GameInfo[id].owners.length} 位成员共享（`
                                            saves.familyGameList.GameInfo[id].owners.forEach((steamid)=>{
                                                innerHTML+= `【${saves.familyInfo.steamIdtoName[steamid]}】`
                                            })
                    innerHTML+= `）。最早由【${saves.familyInfo.steamIdtoName[saves.familyGameList.GameInfo[id].owners[0]]}】于 ${timestampToTime(saves.familyGameList.GameInfo[id].time)} 购入。`

                                            plugging.innerHTML = `<b>家庭组: </b>${innerHTML}`
                block.parentNode.insertBefore(plugging, block.nextSibling);

                }else{
                    setTimeout(wait_block,100)
                }
            })();

        }
    }

    // 紫色家庭共享标记样式注入（参考 Keylol-Steam-Key-Tracker 的 GM_addStyle + badge 方案）
    function faKeylolInjectStyles() {
        var css = ''
            + '.fa-keylol-link{padding:0 2px;border-radius:3px;text-decoration:none;}'
            // 家庭共享：紫色主题 #a855f7
            + '.fa-keylol-link-family{box-shadow:inset 0 -2px 0 #a855f7;background-color:rgba(168,85,247,0.85)!important;color:#fff!important;font-weight:700!important;}'
            // badge 通用样式
            + '.fa-keylol-badge{display:inline-block;margin-left:4px;padding:1px 6px;font-size:11px;font-weight:700;line-height:1.4;border-radius:3px;vertical-align:baseline;font-family:-apple-system,system-ui,"Segoe UI",sans-serif;letter-spacing:0.3px;}'
            + '.fa-keylol-badge-family{background:#a855f7;color:#fff;}'
            // 进包标记 badge（橙色主题 #f59e0b）
            + '.fa-keylol-badge-bundle{background:#f59e0b;color:#fff;}'
            // Steam 商店页进包标记旗帜
            // 移除 display/margin-top/position/z-index(改由内联 style 设置绝对定位),
            //   避免与内联 position:absolute 冲突;保留视觉样式作为基础
            + '.fa-bundle-flag{padding:1px 6px;font-size:11px;font-weight:700;line-height:1.4;border-radius:3px;background:#f59e0b;color:#fff;white-space:nowrap;}'
            // .fa-owned-actions 两条 flex 规则已移入商店页 faFlagCss（此前仅 keylol 注入）
        ;
        if (typeof GM_addStyle === 'function') {
            GM_addStyle(css);
        } else {
            var style = document.createElement('style');
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);
        }
    }

    // 重构 keyloladHover，使用 CSS 类 + badge 替代内联样式
    // 参考 Keylol-Steam-Key-Tracker.js 的 decorateLink 设计：
    //   1. data 属性去重（避免 MutationObserver 重复处理）
    //   2. CSS 类控制样式（!important 覆盖 Keylol 页面样式）
    //   3. 链接后插入 badge 元素，显示"家庭共享"标签
    function keyloladHover(mutationnode) {
        let node = document
        if(mutationnode) { node = mutationnode}
        node.querySelectorAll('a').forEach(function (link) {
            var href = String(link.getAttribute('href') || '');
            var match;
            if (match = href.match(/\/(store\.steampowered|steamcommunity)\.com\/(app|sub)\/(\d+)/)) {
                var type = match[2];
                var id = parseInt(match[3]);
                if (type === 'app') {
                    // 使用 data 属性去重，替代旧的 classList.contains 检查
                    if (saves.familyGameList.GameList.includes(id) && !link.dataset.faKeylolDone) {
                        link.dataset.faKeylolDone = '1';
                        var gi = saves.familyGameList.GameInfo[id];
                        if (gi && gi.owners && !gi.owners.includes(saves.steamid)) {
                            // 家庭组共享游戏 — 紫色标记
                            link.classList.add('fa-keylol-link', 'fa-keylol-link-family');
                            // 构建 tooltip：显示家庭库拥有者信息
                            var idMap = saves.familyInfo.steamIdtoName || {};
                            var ownerNames = gi.owners.map(function(sid) {
                                return idMap[sid] || sid;
                            }).join('、');
                            link.title = '家庭组共享 · 由 ' + ownerNames + ' 拥有';
                            // 插入紫色 badge
                            var badge = document.createElement('span');
                            badge.className = 'fa-keylol-badge fa-keylol-badge-family';
                            badge.textContent = '家庭共享';
                            badge.title = '此游戏在家庭库中，由其他成员共享';
                            link.insertAdjacentElement('afterend', badge);
                        }
                    }
                    // 进包标记 — 独立于家庭库检查，对所有 Steam app 链接检查进包状态
                    var bundleCount = getBundleCount(id);
                    if (bundleCount > 0 && !link.dataset.faBundleDone) {
                        link.dataset.faBundleDone = '1';
                        var bundleBadge = document.createElement('span');
                        bundleBadge.className = 'fa-keylol-badge fa-keylol-badge-bundle';
                        bundleBadge.textContent = '进过' + bundleCount + '包';
                        bundleBadge.title = '此游戏曾出现在 ' + bundleCount + ' 个 bundle 中（数据来源: Barter.vg）';
                        bundleBadge.style.marginLeft = '2px';
                        // 插入在家庭共享 badge 之后（如果存在），否则插入在 link 之后，确保不重合
                        if (badge && badge.parentNode) {
                            badge.insertAdjacentElement('afterend', bundleBadge);
                        } else {
                            link.insertAdjacentElement('afterend', bundleBadge);
                        }
                    }
                }
            }
        });
    }

    if(window.location.host != "store.steampowered.com") {return ;}

    init()
    if(faAccountID == 0 && !steamid){return;}

    if(!isNewUser && saves.settings.isAutoScan && faServerTime-saves.lastupDateTime>86400){
        scan(false)
    }else if(!isupdate && faServerTime-saves.lastupDateTime>604800){
        let innerText
        if (saves.noPrompt == null || saves.noPrompt == false){
            if(saves.familyGameList.GameList.length == 0){
                innerText="您似乎没有家庭库的游戏记录，是否现在扫描家庭库游戏并记录呢？"
            }else{
                innerText="您已经超过1周没有更新家庭库的游戏列表了，是否现在去扫描?"
            }
            ShowConfirmDialog('脚本提示',innerText,'扫描家庭库','取消').done(()=>{scan(true)}).fail(()=>{
                saves.settings.isAutoScan = false
                saves.noPrompt = true
                savestorage()
                ShowAlertDialog('脚本提示','如果需要手动扫描，可以在Steam主页右上角进入进行扫描','好的')
            })
        }
    }

    var search_suggestion = document.getElementById('search_suggestion_contents')
    if(search_suggestion){
faObserveAddedNodes(search_suggestion, function (node) {
    if (node.classList.contains('match_app')) addflag(node);
}, false);
    }

    // 家庭分析和游戏库会同时改 DOM。全页观察器若把对方的浮窗、顶栏菜单、暂存箱也当成“商店变了”，
    // 就会互相叫醒：一边插入节点，另一边全页重扫再插入。页面开久了主线程被占满，先卡插件，最后整页锁死。
    var faInjectBurst = [];
    function faInjectBackoffOk() {
        var now = Date.now();
        var kept = [];
        for (var i = 0; i < faInjectBurst.length; i++) {
            if (now - faInjectBurst[i] < 15000) kept.push(faInjectBurst[i]);
        }
        faInjectBurst = kept;
        if (faInjectBurst.length >= 8) return false;
        faInjectBurst.push(now);
        return true;
    }
    function faIsPluginUiNode(node) {
        var el = node;
        if (!el) return false;
        if (el.nodeType === 3 || el.nodeType === 8) el = el.parentElement;
        if (!el || el.nodeType !== 1 || typeof el.closest !== 'function') return false;
        return !!el.closest('#familyAnalysisPanel, #sgis-panel, #setting_btn, #fa-wl-sibling, #fa_dd_item, #swe-panel, #swe-fab, .swe-settings-overlay, .swe-loading-overlay, .swe-toast, .swe-nav-entry, .sglv-panel, .sglv-overlay, .sglv-menu-wrap, .sglv-toast, .sgsh-modal-mask, [data-sglv-plugin-ui], [data-fa-plugin-ui], [data-swe-plugin-ui]');
    }
    function faMutationTouchesStore(mutation) {
        if (!mutation) return false;
        // 父节点还挂在插件界面里时，这次增删就是插件自己的。被摘下的子节点已经没有父级，closest 会失效，不能拿来判断。
        if (faIsPluginUiNode(mutation.target)) return false;
        var lists = [mutation.addedNodes, mutation.removedNodes];
        var sawElement = false;
        for (var li = 0; li < lists.length; li++) {
            var list = lists[li];
            if (!list || !list.length) continue;
            for (var j = 0; j < list.length; j++) {
                var n = list[j];
                if (!n || (n.nodeType !== 1 && n.nodeType !== 3)) continue;
                sawElement = true;
                if (!faIsPluginUiNode(n)) return true;
            }
        }
        if (sawElement) return false;
        return true;
    }
    function faMutationsTouchStore(mutations) {
        if (!mutations || !mutations.length) return false;
        for (var i = 0; i < mutations.length; i++) {
            if (faMutationTouchesStore(mutations[i])) return true;
        }
        return false;
    }
    // 顶栏/账户菜单的补注入不能用上面的判断：被 React 摘掉的正是我们自己的节点，那次变更看起来“全是插件 UI”。
    // 这里只忽略游戏库自己的子树，商店顶栏本身的变化仍然要醒来。
    function faWakeUnlessSglv(mutations) {
        if (!mutations || !mutations.length) return false;
        for (var i = 0; i < mutations.length; i++) {
            var t = mutations[i].target;
            if (t && (t.nodeType === 3 || t.nodeType === 8)) t = t.parentElement;
            if (t && typeof t.closest === 'function' && t.closest('.sglv-menu-wrap, #sgis-panel, .sglv-panel, .sglv-overlay, .sglv-toast, .sgsh-modal-mask, #swe-panel, #swe-fab, .swe-nav-entry, .swe-settings-overlay, .swe-loading-overlay, .swe-toast, [data-sglv-plugin-ui], [data-swe-plugin-ui]')) continue;
            return true;
        }
        return false;
    }

    if(url == "store.steampowered.com/" ){
        observer_3()
faObserveAddedNodes(document, function (node) {
    if (node.classList.contains('live_streams_ctn')) return;
    node.querySelectorAll('div').forEach(function (el) {
        if (!faIsPluginUiNode(el)) addflag(el);
    });
    node.querySelectorAll('a').forEach(function (el) {
        if (el.classList.contains('screenshot') || el.querySelector('div.broadcast_live_stream_icon') || faIsPluginUiNode(el)) return;
        addflag(el);
    });
}, true);

    }
    if(url.startsWith('store.steampowered.com/app/')&&faAccountID != 0){
        observer_2();
        // 新增：DLC 拥有状态检查与标记
        faCheckDlcOwnership();
    }
    if(url.startsWith('store.steampowered.com/search/')&&faAccountID != 0){
        observer_4()
        var search_results = document.getElementById('search_results')
        // 添加 null 守卫,防止 #search_results 元素不存在时 observer.observe(null) 抛出
        //   TypeError 导致后续代码(faScanCards 定义/init 调用等)全部不执行
        if(search_results){
faObserveAddedNodes(search_results, function (node) {
    if (node.classList.contains('search_result_row') && node.classList.contains('ds_collapse_flag')) {
        addflag(node, 'clear: left;');
    } else {
        node.querySelectorAll('a.search_result_row.ds_collapse_flag').forEach(function (bar) { addflag(bar, 'clear: left;'); });
    }
}, false);
        }

    }
    if(url.startsWith('store.steampowered.com/wishlist/')&&(faAccountID != 0 || steamid)){
        observer_6()
        var wishlist_results = document.getElementById('wishlist_ctn')
        if(wishlist_results){
            // 旧版愿望单布局(wishlist_ctn + wishlist_row)
faObserveAddedNodes(wishlist_results, function (node) {
    if (node.classList.contains('wishlist_row')) addflag(node);
}, true);
        }
        // 新版 Steam React 愿望单布局兼容 — 无 wishlist_ctn/wishlist_row,改扫 a[href*="/app/"]
        // 修复:React 水合(error #418)会清除脚本注入的 DOM 元素,导致标记"一闪即逝"
        //   根因:脚本 @run-at document-end 在 React 水合完成前修改 DOM,React 检测到不匹配后重渲染
        //   修复策略:
        //     1. 观察器立即挂载(不等 1.5s),确保能捕获 React 重渲染事件
        //     2. 首次扫描延迟到 3s(等 React 水合完成)
        //     3. 观察器同时检测 addedNodes(新节点)和 removedNodes(标记被清除),均触发重扫
        //     4. 重扫前清除 data-fa-wl-scanned 属性,允许重新标记 React 新建的节点
        function _faScanNewWishlist(){
            // React 水合守卫 — 水合完成前不扫描(避免 dataset/style/标记修改触发 error #418)
            if (!faIsReactHydrated()) { faSchedulePostHydrateScan(); return; }
            var gameLinks = document.querySelectorAll('a[href*="/app/"]');
            gameLinks.forEach(function(link){
                // 排除 header 区域的链接(导航栏、语言切换等)
                if(link.closest('header')) return;
                // 愿望单侧栏、游戏库浮窗里的 /app/ 链接不是商店卡片。写进去会改它们的布局，并被它们下一轮渲染再次叫醒。
                if (faIsPluginUiNode(link)) return;
                // 排除已处理的链接
                if(link.dataset.faWlScanned) return;
                // 仅处理包含图片的链接(胶囊封面),避免同一游戏的多个链接重复标记
                if(!link.querySelector('img')) return;
                // 修复:仅在确认有图片后才标记为已处理,避免 React 异步渲染图片前误标记
                link.dataset.faWlScanned = '1';
                // 确保 flag 绝对定位锚点正确（只在计算样式为 static 时补 relative，绝不覆盖 CSS 的 absolute）
                try {
                    if(window.getComputedStyle ? window.getComputedStyle(link).position === 'static' : (!link.style.position || link.style.position === 'static')){
                        link.style.position = 'relative';
                    }
                } catch (_posErr) {}
                addflag(link);
            });
            // 愿望单「家庭组已有」行高亮 + 汇总/淡化工具条（幂等，兼容 React 19 SSR 与虚拟滚动）
            try { if (typeof faScanWishlistHighlights === 'function') faScanWishlistHighlights(); } catch (_wlErr) {}
        }
        // 修复:立即挂载观察器(不等延迟),确保能捕获 React 水合重渲染事件
var _faWlScanTimer = null;
        var observer_new_wishlist = new MutationObserver(function(mutations){
            if (!faMutationsTouchStore(mutations)) return;
            var needRescan = false;
            for(var i = 0; i < mutations.length; i++){
                // 检测新节点(React 重渲染创建的新元素)
                if(mutations[i].addedNodes && mutations[i].addedNodes.length > 0){
                    needRescan = true;
                    break;
                }
                // 修复:也检测被移除的标记元素(React 重渲染清除脚本注入的 flag)
                if(mutations[i].removedNodes && mutations[i].removedNodes.length > 0){
                    for(var j = 0; j < mutations[i].removedNodes.length; j++){
                        var removed = mutations[i].removedNodes[j];
                        if(removed.nodeType === Node.ELEMENT_NODE &&
                           (removed.id === 'fa-wl-sibling' ||
                            (removed.querySelector && removed.querySelector('.ds_family_share_flag, .ds_owned_flag')))){
                            needRescan = true;
                            break;
                        }
                    }
                }
            }
            if(needRescan){
                clearTimeout(_faWlScanTimer);
                _faWlScanTimer = setTimeout(_faScanNewWishlist, 300);
            }
        });
        // 立即挂载观察器到 body(不等 section/main 渲染,body 一定存在)
        observer_new_wishlist.observe(document.body, {childList: true, subtree: true});
        // 修复: 首次扫描由 React 水合检测驱动(替代 v1.90 固定 3s/5s 延迟,
        //   慢网络下 React hydrate 可能晚于 3s,固定延迟会导致标记被水合清除甚至 error #418)。
        //   水合完成后立即首扫;再延迟 3s 补扫一次(覆盖水合后异步渲染的封面图)。
        faRunAfterHydrate(function() {
            _faScanNewWishlist();
            setTimeout(_faScanNewWishlist, 3000);
            setTimeout(_faScanNewWishlist, 8000);
        });
    }

    if(url.startsWith('store.steampowered.com/category/')&&faAccountID != 0){
        let lists = document.body.querySelectorAll("div.ImpressionTrackedElement")
            lists.forEach(function(bar){
                // 添加 null 守卫，防止 querySelector('a') 返回 null 传入 addflag
                let node_a = bar.querySelector('a')
                if(node_a){ addflag(node_a) }
            })

faObserveAddedNodes(document.body, function (node) {
    if (node.querySelector('div.ImpressionTrackedElement')) {
        node.querySelectorAll('div.ImpressionTrackedElement').forEach(function (box) {
            var node_a = box.querySelector('a');
            if (node_a) addflag(node_a);
        });
    } else if (node.classList.contains('Panel') && node.classList.contains('Focusable')) {
        var node_a = node.querySelector('a');
        if (node_a) addflag(node_a);
    } else {
        var panelEl = node.querySelector('div.Panel.Focusable');
        var linkEl = panelEl ? panelEl.querySelector('a') : null;
        if (linkEl) addflag(linkEl);
    }
}, true);
    }

    // 发行商/开发商/系列/相似推荐页适配
    // 实测卡片结构（data-ds-appid + position:relative，复用 addflag 标准路径与 ds_flag 原生样式）：
    //   publisher/developer/franchise → a.store_capsule[data-ds-appid]
    //   recommended/morelike          → a.similar_grid_capsule[data-ds-appid]
    // 无 data-ds-appid 的锚点（评测链接 recommendation_link / recommendation_btn 等）由 addflag 自动跳过
    if((url.startsWith('store.steampowered.com/publisher/')
        || url.startsWith('store.steampowered.com/developer/')
        || url.startsWith('store.steampowered.com/franchise/')
        || url.startsWith('store.steampowered.com/recommended/morelike/')) && faAccountID != 0){
        observer_capsule_pages();
faObserveAddedNodes(document.body, function (node) {
    var capSel = 'a.store_capsule[data-ds-appid], a.similar_grid_capsule[data-ds-appid], a.tab_item[data-ds-appid]';
    if (node.matches && node.matches(capSel)) addflag(node);
    else if (node.querySelectorAll) node.querySelectorAll(capSel).forEach(addflag);
}, true);
    }

    // ==================== React 水合检测与等待 ====================
    // 背景: Steam 新版商店页(愿望单/搜索/首页等)由 React SSR + hydrate 渲染。
    //   脚本在 hydrate 完成前修改 React 管理的 DOM(加标记/改 class/插节点),
    //   会触发 React error #418(Hydration failed),导致整页重渲染甚至功能异常。
    //   v1.90/v1.97 用固定 2s/3s 延迟规避,但慢网络/慢设备下 React bundle 可能
    //   晚于该时刻才加载并 hydrate,固定延迟不可靠。
    //   改为检测 React 根容器上的 __reactContainer$ 标记(hydrateRoot/createRoot
    //   执行时由 React 写入),水合完成后才执行注入;无 React 根的非 React 页面视为
    //   已水合,行为与之前完全一致。
    function faGetReactRootEl() {
        return document.querySelector('[data-react-nav-root]') || document.querySelector('#react_root');
    }
var _faHydrated = false;
function faIsReactHydrated() {
    if (_faHydrated) return true;
    var rootEl = faGetReactRootEl();
    try {
        // v2.44.0：Steam 新版 SSR 页（愿望单等）使用 React 19，hydrateRoot 容器是 document
        //   （__reactContainer$ 挂在 document 而非 #StoreTemplate 上，#StoreTemplate 只有 __reactFiber$），
        //   且官方在水合完成时才把 window.SSR.hydrated 置为 true。优先认 SSR.hydrated，避免误判未完成水合。
        var pw = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
        var ssr = pw && pw.SSR;
        if (ssr && ssr.hydrated === true) { _faHydrated = true; return true; }
        if (!rootEl && !(ssr && typeof ssr.hydrated === 'boolean')) return true;
        if (ssr && ssr.hydrated === false) return false;
        var candidates = [rootEl, document, document.documentElement];
        for (var c = 0; c < candidates.length; c++) {
            var el = candidates[c];
            if (!el) continue;
            var keys = Object.keys(el);
            for (var i = 0; i < keys.length; i++) {
                if (keys[i].indexOf('__reactContainer$') === 0 || keys[i].indexOf('_reactRootContainer') === 0) { _faHydrated = true; return true; }
            }
        }
    } catch (e) {}
    return false;
}
    // 等待 React 水合完成后执行 fn;超时(timeoutMs,默认 60s)后放弃,优先保护 Steam 页面
    function faRunAfterHydrate(fn, timeoutMs) {
        var deadline = Date.now() + (timeoutMs || 60000);
        (function check() {
            if (faIsReactHydrated()) {
                // __reactContainer$ 出现表示 hydrate 已开始(React 19 并发水合可能分片进行),
                // 再给 600ms 缓冲让 hydrate 提交完成,避免在水合中途插入节点仍触发 error #418
                setTimeout(function() { try { fn(); } catch (e) {} }, 600);
                return;
            }
            if (Date.now() > deadline) return;
            setTimeout(check, 300);
        })();
    }
    // 水合完成后的全页补扫调度(防重入;addflag/faScanCards 被守卫拦截时调用,
    // 保证水合前被跳过的卡片在水合完成后仍能被标记)
    var faPostHydrateScanScheduled = false;
    function faSchedulePostHydrateScan() {
        if (faPostHydrateScanScheduled) return;
        faPostHydrateScanScheduled = true;
        faRunAfterHydrate(function() {
            faPostHydrateScanScheduled = false;
            if (typeof faScanCards === 'function') faScanCards();
        });
    }

    // 统一兜底扫描 + 防抖观察器（参考 Steam-PSPlus-mark.js 的 scanCards + scheduleScan + observe 设计）
    // 使用统一选择器扫描全页游戏卡片，捕获各页面 observer 遗漏的异步加载元素
    // （如 home_marketing_message 仅含 href 无 data-ds-appid、React 延迟渲染的 capsule 等）
    // addflag 内部有防重复检测（ds_owned_flag / ds_family_share_flag），与各页面 observer 共存安全
    var FA_CARD_SELECTOR = [
        '[data-ds-appid]:not([data-fa-scanned])',           // 所有带 data-ds-appid 的游戏卡片
        'a.home_marketing_message:not([data-fa-scanned])',   // 首页营销消息（仅有 href）
        'a.store_capsule:not([data-fa-scanned])',            // 商店 capsule
        'a.tab_item:not([data-fa-scanned])',                 // 标签页游戏条目
        'a.similar_grid_capsule:not([data-fa-scanned])',     // 相似推荐网格
        'a.search_result_row:not([data-fa-scanned])',        // 搜索结果行
        'div.wishlist_row:not([data-fa-scanned])',           // 愿望单行
        'a.match:not([data-fa-scanned])',                    // 搜索建议
    ].join(', ');
    function faScanCards() {
        // React 水合守卫 — 水合完成前不扫描(避免设置 data-fa-scanned/标记导致 error #418)
        if (!faIsReactHydrated()) { faSchedulePostHydrateScan(); return; }
        document.querySelectorAll(FA_CARD_SELECTOR).forEach(function(node) {
            // 跳过在本轮扫描中被父元素标记为已扫描的子元素
            // (querySelectorAll 返回静态 NodeList,循环中标记的子元素仍在列表中,需运行时检查)
            if (node.hasAttribute('data-fa-scanned')) return;
            // 插件界面里的卡片不打旗帜，并标成已扫描，避免每次商店变动都再扫一遍
            if (faIsPluginUiNode(node)) {
                node.setAttribute('data-fa-scanned', '1');
                return;
            }
            node.setAttribute('data-fa-scanned', '1');
            // 标记后代带 data-ds-appid 的元素为已扫描,防止推荐卡片内按钮链接等
            //   子元素在同一轮扫描中被重复标记(addflag 内也有祖先 appid 检查作为双重保险)
            var _descendants = node.querySelectorAll('[data-ds-appid]');
            for (var _d = 0; _d < _descendants.length; _d++) {
                _descendants[_d].setAttribute('data-fa-scanned', '1');
            }
            // 部分卡片类型需要 insertBeforeStyle 参数以保证旗帜插入位置正确
            // （搜索结果行 clear:left、首页 tab_item clear:both），与各页面 observer 保持一致
            if (node.classList && node.classList.contains('search_result_row')) {
                addflag(node, 'clear: left;');
            } else if (node.classList && node.classList.contains('tab_item')) {
                addflag(node, 'clear: both;');
            } else {
                addflag(node);
            }
        });
        // 捆绑包购买框「本人/家庭组拥有」汇总（独立于卡片标记，函数内部幂等）
        try { if (typeof faScanBundleSummaries === 'function') faScanBundleSummaries(); } catch (e) {}
        // 愿望单「家庭组已有」高亮与汇总条（仅愿望单路径生效，内部幂等）
        try { if (typeof faScanWishlistHighlights === 'function') faScanWishlistHighlights(); } catch (e) {}
    }
    function faScheduleScan() {
        if (faScheduleScan._timer) clearTimeout(faScheduleScan._timer);
        faScheduleScan._timer = setTimeout(faScanCards, 250);
    }
    // 修复：初始扫描必须延迟执行（setTimeout 0），不能同步调用！
    // 原因：faScanCards → addflag 内部访问 const FAMILY_SHARE_FLAG_ICON（定义在文件后方 ~行2972），
    // 同步调用时该 const 尚处于暂时性死区（TDZ），访问会抛 ReferenceError 导致整个 IIFE 中断，
    // 后续 init()、所有页面 observer 全部不执行 → 看不到任何标记。
    // 原始 observer_3/4/6 等不受影响是因为 DOM 未就绪时走 setTimeout 延迟分支，等 IIFE 执行完才调用 addflag。
    setTimeout(faScanCards, 0);
    setTimeout(faScanCards, 1500);
    setTimeout(faScanCards, 3000);
    // 统一 MutationObserver：监听全页 DOM 变化，防抖扫描（回调是异步的，不受 TDZ 影响）
    // 只有商店自己的节点变化才全页重扫。两个插件内部的增删（含挂到 body 上的浮窗、顶栏菜单）直接忽略。
    if (window.MutationObserver) {
        var fa_observer = new MutationObserver(function(mutations) {
            if (!faMutationsTouchStore(mutations)) return;
            faScheduleScan();
        });
        fa_observer.observe(document.body, { childList: true, subtree: true });
    }

    function init(){

        let setting_btn = document.createElement('a');
        setting_btn.className = "Focusable"
        setting_btn.id = "setting_btn"
        setting_btn.style = "font-size:13px;font-weight:400;flex-direction:row;display:flex;align-items:center;cursor:pointer;gap:5px;padding: 0 10px;"

        // 新增：更新菜单入口游戏数量的函数，扫描完成后动态刷新
        function updateMenuBadge() {
            var count = saves && saves.familyGameList && saves.familyGameList.GameList ? saves.familyGameList.GameList.length : 0;
            var btn = document.getElementById('setting_btn');
            if (btn) {
                var badge = btn.querySelector('.fa-menu-count');
                if (badge) {
                    badge.textContent = count;
                }
            }
        }
        window.faUpdateMenuBadge = updateMenuBadge;

        setting_btn.innerHTML = `<span style="display:flex; width:16px;margin-top:3px"><svg viewBox="0 0 24 24" fill="none"><path d="M7.81998 15.3333C6.2349 16.4298 5.14521 18.1062 4.78665 20H1.33331V15.3333C1.33331 14.0956 1.82498 12.9086 2.70015 12.0335C3.57532 11.1583 4.7623 10.6666 5.99998 10.6666C6.27492 10.6673 6.54929 10.6918 6.81998 10.74C6.71508 11.163 6.66357 11.5975 6.66665 12.0333C6.66944 13.2316 7.07572 14.3941 7.81998 15.3333ZM5.99998 8.69995C6.59332 8.69995 7.17334 8.52401 7.66669 8.19436C8.16004 7.86472 8.54456 7.39618 8.77162 6.848C8.99868 6.29982 9.05809 5.69662 8.94234 5.11468C8.82658 4.53274 8.54086 3.99819 8.1213 3.57863C7.70174 3.15907 7.16719 2.87335 6.58525 2.7576C6.00331 2.64184 5.40011 2.70125 4.85193 2.92831C4.30375 3.15538 3.83522 3.53989 3.50557 4.03324C3.17593 4.52659 2.99998 5.10661 2.99998 5.69995C2.9991 6.09416 3.0761 6.48467 3.22655 6.84904C3.377 7.21342 3.59795 7.54448 3.8767 7.82323C4.15545 8.10198 4.48652 8.32293 4.85089 8.47338C5.21526 8.62383 5.60577 8.70083 5.99998 8.69995ZM18 8.69995C18.5933 8.69995 19.1733 8.52401 19.6667 8.19436C20.16 7.86472 20.5446 7.39618 20.7716 6.848C20.9987 6.29982 21.0581 5.69662 20.9423 5.11468C20.8266 4.53274 20.5409 3.99819 20.1213 3.57863C19.7017 3.15907 19.1672 2.87335 18.5853 2.7576C18.0033 2.64184 17.4001 2.70125 16.8519 2.92831C16.3038 3.15538 15.8352 3.53989 15.5056 4.03324C15.1759 4.52659 15 5.10661 15 5.69995C14.9991 6.09416 15.0761 6.48467 15.2266 6.84904C15.377 7.21342 15.5979 7.54448 15.8767 7.82323C16.1554 8.10198 16.4865 8.32293 16.8509 8.47338C17.2153 8.62383 17.6058 8.70083 18 8.69995ZM21.3333 12.0666C20.896 11.6293 20.3761 11.2833 19.8038 11.0487C19.2316 10.814 18.6184 10.6955 18 10.7C17.725 10.7006 17.4507 10.7251 17.18 10.7733C17.2822 11.1855 17.3336 11.6086 17.3333 12.0333C17.338 13.243 16.9313 14.4185 16.18 15.3666C17.7651 16.4631 18.8547 18.1396 19.2133 20.0333H22.6666V15.3666C22.6756 14.1337 22.1963 12.9473 21.3333 12.0666Z" fill="currentColor"></path><path d="M12 14.7C12.5274 14.7 13.043 14.5436 13.4815 14.2506C13.92 13.9576 14.2618 13.5411 14.4637 13.0539C14.6655 12.5666 14.7183 12.0304 14.6154 11.5131C14.5125 10.9958 14.2585 10.5207 13.8856 10.1477C13.5127 9.77481 13.0375 9.52083 12.5202 9.41794C12.0029 9.31505 11.4668 9.36785 10.9795 9.56969C10.4922 9.77152 10.0757 10.1133 9.78273 10.5518C9.48971 10.9904 9.33331 11.5059 9.33331 12.0334C9.33331 12.7406 9.61426 13.4189 10.1144 13.919C10.6145 14.4191 11.2927 14.7 12 14.7ZM12 16.7C10.7623 16.7 9.57532 17.1917 8.70015 18.0669C7.82498 18.942 7.33331 20.129 7.33331 21.3667H16.6666C16.6666 20.129 16.175 18.942 15.2998 18.0669C14.4246 17.1917 13.2377 16.7 12 16.7Z" fill="currentColor"></path></svg>
        </span>我的家庭库<span class="fa-menu-count" style="color: #dcdedf;font-size: 10px;">${saves.familyGameList.GameList.length}</span>`
        setting_btn.onclick = btnonclick
        // 修复: header DOM 注入改为等待 React 水合真实完成(替代 v1.90/v1.97 固定 2s 延迟,
        //   慢网络下 React hydrate 可能晚于 2s,提前注入会触发 error #418 且注入元素被清除)。
        //   faRunAfterHydrate 检测 React 根容器 __reactContainer$ 标记:水合完成后立即注入;
        //   非 React 页面(无 #react_root)立即执行;60s 超时后放弃,优先保护 Steam 页面。
        //   plug 内部已有 setTimeout(plug,200) 重试兜底,等待安全。
        faRunAfterHydrate(plug);
        faRunAfterHydrate(plugDropdown);
        // 修复: 在愿望单链接左侧增加"我的家庭库"入口,同样等待水合完成后注入
        //   (水合完成前修改 header DOM 会导致 React 检测到不匹配并重渲染,清除脚本注入的元素)
        faRunAfterHydrate(plugWishlistSibling);

        function plug(retry){
            retry = retry || 0;
            // 修复:去重检查,防止 React 重渲染后重复插入
            if(document.getElementById('setting_btn')) return;
            if (retry > 40) return;
            let headding = document.querySelector('div[aria-label="商店菜单"], div[aria-label="Store menu"]')
            if(headding){
                headding.insertBefore(setting_btn, headding.lastChild);
            }else{
                setTimeout(function(){ plug(retry + 1); }, 200)
            }
        }

        // 在顶部导航栏愿望单链接左侧插入"我的家庭库"入口
        // 新版 Steam React 布局中,愿望单链接位于 header 内 a[href*="wishlist"],文本含"愿望单"/"Wishlist"
        var faWlSiblingObserver = null;
        function plugWishlistSibling(retry){
            retry = retry || 0;
            if(document.getElementById('fa-wl-sibling')) return; // 已注入
            var wlLink = null;
            var allLinks = document.querySelectorAll('a[href*="wishlist"]');
            for(var i = 0; i < allLinks.length; i++){
                var txt = allLinks[i].textContent.trim();
                // 匹配"愿望单"或"Wishlist",且在 header 区域(排除语言切换等)
                if((txt.indexOf('愿望单') !== -1 || txt.toLowerCase().indexOf('wishlist') !== -1)
                   && allLinks[i].closest('header')){
                    wlLink = allLinks[i];
                    break;
                }
            }
            if(!wlLink){
                if (retry < 40) setTimeout(function(){ plugWishlistSibling(retry + 1); }, 500);
                return;
            }
            // 复用愿望单链接的 CSS 类名,确保样式一致
            var faLink = document.createElement('a');
            faLink.id = 'fa-wl-sibling';
            faLink.className = wlLink.className;
            faLink.setAttribute('tabindex', '0');
            faLink.setAttribute('role', 'button');
            faLink.style.cursor = 'pointer';
            // 获取愿望单链接中 badge span 的类名,用于样式一致
            var wlSpan = wlLink.querySelector('span');
            var spanClass = wlSpan ? wlSpan.className : '';
            faLink.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" role="presentation" style="width:14px;height:14px;">'
                + '<path d="M7.81998 15.3333C6.2349 16.4298 5.14521 18.1062 4.78665 20H1.33331V15.3333C1.33331 14.0956 1.82498 12.9086 2.70015 12.0335C3.57532 11.1583 4.7623 10.6666 5.99998 10.6666C6.27492 10.6673 6.54929 10.6918 6.81998 10.74C6.71508 11.163 6.66357 11.5975 6.66665 12.0333C6.66944 13.2316 7.07572 14.3941 7.81998 15.3333ZM5.99998 8.69995C6.59332 8.69995 7.17334 8.52401 7.66669 8.19436C8.16004 7.86472 8.54456 7.39618 8.77162 6.848C8.99868 6.29982 9.05809 5.69662 8.94234 5.11468C8.82658 4.53274 8.54086 3.99819 8.1213 3.57863C7.70174 3.15907 7.16719 2.87335 6.58525 2.7576C6.00331 2.64184 5.40011 2.70125 4.85193 2.92831C4.30375 3.15538 3.83522 3.53989 3.50557 4.03324C3.17593 4.52659 2.99998 5.10661 2.99998 5.69995C2.9991 6.09416 3.0761 6.48467 3.22655 6.84904C3.377 7.21342 3.59795 7.54448 3.8767 7.82323C4.15545 8.10198 4.48652 8.32293 4.85089 8.47338C5.21526 8.62383 5.60577 8.70083 5.99998 8.69995ZM18 8.69995C18.5933 8.69995 19.1733 8.52401 19.6667 8.19436C20.16 7.86472 20.5446 7.39618 20.7716 6.848C20.9987 6.29982 21.0581 5.69662 20.9423 5.11468C20.8266 4.53274 20.5409 3.99819 20.1213 3.57863C19.7017 3.15907 19.1672 2.87335 18.5853 2.7576C18.0033 2.64184 17.4001 2.70125 16.8519 2.92831C16.3038 3.15538 15.8352 3.53989 15.5056 4.03324C15.1759 4.52659 15 5.10661 15 5.69995C14.9991 6.09416 15.0761 6.48467 15.2266 6.84904C15.377 7.21342 15.5979 7.54448 15.8767 7.82323C16.1554 8.10198 16.4865 8.32293 16.8509 8.47338C17.2153 8.62383 17.6058 8.70083 18 8.69995ZM21.3333 12.0666C20.896 11.6293 20.3761 11.2833 19.8038 11.0487C19.2316 10.814 18.6184 10.6955 18 10.7C17.725 10.7006 17.4507 10.7251 17.18 10.7733C17.2822 11.1855 17.3336 11.6086 17.3333 12.0333C17.338 13.243 16.9313 14.4185 16.18 15.3666C17.7651 16.4631 18.8547 18.1396 19.2133 20.0333H22.6666V15.3666C22.6756 14.1337 22.1963 12.9473 21.3333 12.0666Z" fill="currentColor"></path>'
                + '<path d="M12 14.7C12.5274 14.7 13.043 14.5436 13.4815 14.2506C13.92 13.9576 14.2618 13.5411 14.4637 13.0539C14.6655 12.5666 14.7183 12.0304 14.6154 11.5131C14.5125 10.9958 14.2585 10.5207 13.8856 10.1477C13.5127 9.77481 13.0375 9.52083 12.5202 9.41794C12.0029 9.31505 11.4668 9.36785 10.9795 9.56969C10.4922 9.77152 10.0757 10.1133 9.78273 10.5518C9.48971 10.9904 9.33331 11.5059 9.33331 12.0334C9.33331 12.7406 9.61426 13.4189 10.1144 13.919C10.6145 14.4191 11.2927 14.7 12 14.7ZM12 16.7C10.7623 16.7 9.57532 17.1917 8.70015 18.0669C7.82498 18.942 7.33331 20.129 7.33331 21.3667H16.6666C16.6666 20.129 16.175 18.942 15.2998 18.0669C14.4246 17.1917 13.2377 16.7 12 16.7Z" fill="currentColor"></path>'
                + '</svg>我的家庭库<span class="' + spanClass + '">' + saves.familyGameList.GameList.length + '</span>';
            faLink.addEventListener('click', function(e){
                e.preventDefault();
                e.stopPropagation();
                btnonclick();
            });
            // 插入到愿望单链接之前(同一父容器内)
            wlLink.parentNode.insertBefore(faLink, wlLink);
            // 监听 header 变化,React 重渲染后重新注入
            if(!faWlSiblingObserver){
                faWlSiblingObserver = new MutationObserver(function(mutations){
                    if (!faWakeUnlessSglv(mutations)) return;
                    clearTimeout(faWlSiblingObserver._t);
                    faWlSiblingObserver._t = setTimeout(function(){
                        // React 会把脚本插进顶栏的节点清掉。连续抢插会和游戏库菜单、React 调和打成死循环，到次数就停。
                        if(!document.getElementById('fa-wl-sibling') && faInjectBackoffOk()){
                            plugWishlistSibling();
                        }
                        if(!document.getElementById('setting_btn') && faInjectBackoffOk()){
                            plug();
                        }
                    }, 400);
                });
                var headerEl = document.querySelector('header');
                if(headerEl){
                    faWlSiblingObserver.observe(headerEl, {childList: true, subtree: true});
                }
            }
        }

        // 降级入口：在账户下拉菜单（#account_dropdown）中添加"我的家庭库"
        // 当顶部导航栏入口因布局/浏览器差异找不到时，用户仍可通过账户下拉菜单访问
        var faDdObserver = null;
        var faDdRetries = 0;
        function plugDropdown(){
            var dropdown = document.querySelector('#account_dropdown');
            if(!dropdown){
                // 未登录时 #account_dropdown 不存在，最多轮询 150 次（约 30 秒）
                if (faDdRetries++ < 150) setTimeout(plugDropdown, 200);
                return;
            }
            injectDropdownItem(dropdown);
            // 监听 dropdown 内容变化（部分浏览器/React 重渲染时重新注入）
            if (!faDdObserver) {
                faDdObserver = new MutationObserver(function(mutations){
                    if (!faWakeUnlessSglv(mutations)) return;
                    clearTimeout(faDdObserver._t);
                    faDdObserver._t = setTimeout(function(){
                        var dd = document.querySelector('#account_dropdown');
                        if (!dd || dd.querySelector('#fa_dd_item')) return;
                        if (!faInjectBackoffOk()) return;
                        injectDropdownItem(dd);
                    }, 300);
                });
                faDdObserver.observe(dropdown, { childList: true, subtree: true });
            }
        }
        function injectDropdownItem(dropdown){
            var menuBody = dropdown.querySelector('.popup_body.popup_menu') || dropdown;
            if (menuBody.querySelector('#fa_dd_item')) return; // 避免重复注入
            var ddItem = document.createElement('a');
            ddItem.className = 'popup_menu_item';
            ddItem.id = 'fa_dd_item';
            ddItem.setAttribute('role', 'button');
            ddItem.style.cursor = 'pointer';
            ddItem.innerHTML = '<span style="display:inline-flex;width:14px;margin-right:6px;vertical-align:middle;">'
                + '<svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px;">'
                + '<path d="M7.81998 15.3333C6.2349 16.4298 5.14521 18.1062 4.78665 20H1.33331V15.3333C1.33331 14.0956 1.82498 12.9086 2.70015 12.0335C3.57532 11.1583 4.7623 10.6666 5.99998 10.6666C6.27492 10.6673 6.54929 10.6918 6.81998 10.74C6.71508 11.163 6.66357 11.5975 6.66665 12.0333C6.66944 13.2316 7.07572 14.3941 7.81998 15.3333ZM5.99998 8.69995C6.59332 8.69995 7.17334 8.52401 7.66669 8.19436C8.16004 7.86472 8.54456 7.39618 8.77162 6.848C8.99868 6.29982 9.05809 5.69662 8.94234 5.11468C8.82658 4.53274 8.54086 3.99819 8.1213 3.57863C7.70174 3.15907 7.16719 2.87335 6.58525 2.7576C6.00331 2.64184 5.40011 2.70125 4.85193 2.92831C4.30375 3.15538 3.83522 3.53989 3.50557 4.03324C3.17593 4.52659 2.99998 5.10661 2.99998 5.69995C2.9991 6.09416 3.0761 6.48467 3.22655 6.84904C3.377 7.21342 3.59795 7.54448 3.8767 7.82323C4.15545 8.10198 4.48652 8.32293 4.85089 8.47338C5.21526 8.62383 5.60577 8.70083 5.99998 8.69995ZM18 8.69995C18.5933 8.69995 19.1733 8.52401 19.6667 8.19436C20.16 7.86472 20.5446 7.39618 20.7716 6.848C20.9987 6.29982 21.0581 5.69662 20.9423 5.11468C20.8266 4.53274 20.5409 3.99819 20.1213 3.57863C19.7017 3.15907 19.1672 2.87335 18.5853 2.7576C18.0033 2.64184 17.4001 2.70125 16.8519 2.92831C16.3038 3.15538 15.8352 3.53989 15.5056 4.03324C15.1759 4.52659 15 5.10661 15 5.69995C14.9991 6.09416 15.0761 6.48467 15.2266 6.84904C15.377 7.21342 15.5979 7.54448 15.8767 7.82323C16.1554 8.10198 16.4865 8.32293 16.8509 8.47338C17.2153 8.62383 17.6058 8.70083 18 8.69995ZM21.3333 12.0666C20.896 11.6293 20.3761 11.2833 19.8038 11.0487C19.2316 10.814 18.6184 10.6955 18 10.7C17.725 10.7006 17.4507 10.7251 17.18 10.7733C17.2822 11.1855 17.3336 11.6086 17.3333 12.0333C17.338 13.243 16.9313 14.4185 16.18 15.3666C17.7651 16.4631 18.8547 18.1396 19.2133 20.0333H22.6666V15.3666C22.6756 14.1337 22.1963 12.9473 21.3333 12.0666Z" fill="currentColor"></path>'
                + '<path d="M12 14.7C12.5274 14.7 13.043 14.5436 13.4815 14.2506C13.92 13.9576 14.2618 13.5411 14.4637 13.0539C14.6655 12.5666 14.7183 12.0304 14.6154 11.5131C14.5125 10.9958 14.2585 10.5207 13.8856 10.1477C13.5127 9.77481 13.0375 9.52083 12.5202 9.41794C12.0029 9.31505 11.4668 9.36785 10.9795 9.56969C10.4922 9.77152 10.0757 10.1133 9.78273 10.5518C9.48971 10.9904 9.33331 11.5059 9.33331 12.0334C9.33331 12.7406 9.61426 13.4189 10.1144 13.919C10.6145 14.4191 11.2927 14.7 12 14.7ZM12 16.7C10.7623 16.7 9.57532 17.1917 8.70015 18.0669C7.82498 18.942 7.33331 20.129 7.33331 21.3667H16.6666C16.6666 20.129 16.175 18.942 15.2998 18.0669C14.4246 17.1917 13.2377 16.7 12 16.7Z" fill="currentColor"></path>'
                + '</svg></span>我的家庭库';
            ddItem.addEventListener('click', function(e){
                e.preventDefault();
                e.stopPropagation();
                var dd = document.getElementById('account_dropdown');
                if (dd) dd.style.display = 'none'; // 关闭下拉菜单
                btnonclick();
            });
            // 插入到"退出帐户"之前（多语言匹配：退出/退出帐户/log out/Sign out/Abmelden）
            var logoutLink = null;
            menuBody.querySelectorAll('a.popup_menu_item').forEach(function(a){
                if (!logoutLink) {
                    var href = a.getAttribute('href') || '';
                    var text = a.textContent || '';
                    if (href.indexOf('Logout') >= 0 || text.indexOf('退出') >= 0
                        || /log\s*out/i.test(text) || /sign\s*out/i.test(text)
                        || text.indexOf('Log off') >= 0) {
                        logoutLink = a;
                    }
                }
            });
            if (logoutLink) menuBody.insertBefore(ddItem, logoutLink);
            else menuBody.appendChild(ddItem);
        }
        function btnonclick(){
            let totalGames = saves.familyGameList.GameList.length;
            let memberCount = saves.familyInfo.family_member.length;
            // 先把持久缓存里的成员头像并回 saves，首屏头像直接命中（不发请求）
            faHydrateMemberAvatars();
            let avgGames = totalGames > 0 && memberCount > 0 ? Math.round(totalGames / memberCount) : 0;
            // 单次遍历汇总（独占 / 多人共享≥2 / 全家共有≥3 / 近 30 天） —— 走 faHeroStats 纯函数口径
            let nowSec = Date.now() / 1000;
            let heroStats = faHeroStats(saves.familyGameList.GameInfo, nowSec);
            let singleOwnerCount = heroStats.exclusive;
            let multiOwnerCount = heroStats.shared;
            let familySharedCount = heroStats.familyShared;
            let recent30Count = heroStats.recent30;
            let familyGroupId = saves.familyInfo.family_groupid || 'unknown';
            let familyName = saves.familyInfo.family_name || '未知家庭';
            // 头部成员 Hero（头像栈 + 已解析徽章；只表达资料解析度，不表达在线状态）
            var heroMembers = (saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
            var heroIdMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) || {};
            var heroState = faHeroMemberState(heroMembers, heroIdMap, faAvatarUrlForSid);
            var heroSubHtml = faHeroSubHtml(heroState, { totalGames: totalGames });
            // 贡献分布页顶部家庭概览（共享总数 / 人均贡献游戏数 / 全家共有≥3人 / 近 30 天新增）
            var overviewGridHtml = faOverviewGridHtml([
                { label: '共享游戏总数', value: totalGames, color: '#06cfbe', sub: '全家庭去重 · ' + memberCount + ' 名成员' },
                { label: '人均贡献游戏数', value: avgGames, color: '#54a0ff', sub: memberCount + ' 名成员均摊' },
                { label: '全家共有（≥3人）', value: familySharedCount, color: '#a78bfa', sub: totalGames > 0 ? '占家庭库 ' + (familySharedCount / totalGames * 100).toFixed(1) + '% · 3 人及以上共同拥有' : '暂无数据' },
                { label: '近 30 天新增', value: recent30Count, color: '#2ed573', sub: totalGames > 0 ? '占家庭库 ' + (recent30Count / totalGames * 100).toFixed(1) + '% · 按入库时间统计' : '暂无新增' }
            ]);

            // ===================== 自定义浮窗面板 =====================
            if (document.getElementById('familyAnalysisPanel')) {
                document.getElementById('familyAnalysisPanel').remove();
            }

            const panel = document.createElement('div');
            panel.id = 'familyAnalysisPanel';
            panel.setAttribute('data-fa-plugin-ui', '1');
            panel.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:99999;display:flex;align-items:center;justify-content:center;';
            const activeTabKey = '__familyActiveTab';
            window[activeTabKey] = window[activeTabKey] || 'contribution';
            // 旧版两个一级 tab（cooldown / fit）已合并到 share —— 会话内残留的旧值直接归一，
            // 否则面板会渲染出一个没有任何 pane 的空白标签。
            if (window[activeTabKey] === 'cooldown' || window[activeTabKey] === 'fit') window[activeTabKey] = 'share';

            const showTab = (tabId) => {
                window[activeTabKey] = tabId;
                panel.querySelectorAll('[data-fa-tab]').forEach(t => { t.style.display = t.getAttribute('data-fa-tab') === tabId ? '' : 'none'; });
                panel.querySelectorAll('[data-fa-nav]').forEach(b => {
                    const isActive = b.getAttribute('data-fa-nav') === tabId;
                    b.style.background = isActive ? 'rgba(6,207,190,0.2)' : 'transparent';
                    b.style.color = isActive ? '#06cfbe' : '#8097a8';
                });
                if (tabId === 'contribution') {
                    // 切换到贡献分布标签页时，重置"我的贡献"覆盖层（隐藏覆盖层、恢复默认视图）
                    var mcOverlay = panel.querySelector('[data-my-contrib-overlay]');
                    var mcDefault = panel.querySelector('[data-contrib-default]');
                    if (mcOverlay) { mcOverlay.style.display = 'none'; mcOverlay.innerHTML = ''; }
                    // 同步重置"共享分布详情"覆盖层
                    var sdOverlay = panel.querySelector('[data-share-detail-overlay]');
                    if (sdOverlay) { sdOverlay.style.display = 'none'; sdOverlay.innerHTML = ''; }
                    if (mcDefault) { mcDefault.style.display = ''; }
                    faEnsureContribCanvas(panel);
                    observer_5();
                    renderContributionExtras();
                }
                // 价值洞察标签页渲染
                // 渐进式渲染 — 已有缓存先恢复 innerHTML,后台异步调用原始 render(可能命中缓存无重算)
                if (tabId === 'value') { _faProgressiveRender('value', panel, '[data-value-content]', renderValueInsightsTab); }
                if (tabId === 'growth') { _faProgressiveRender('growth', panel, '[data-growth-content]', renderGrowthTab); }
                if (tabId === 'playactivity') { _faProgressiveRender('playactivity', panel, '[data-play-content]', renderPlayActivityTab); }
                if (tabId === 'heatmap') { _faProgressiveRender('heatmap', panel, '[data-heatmap-content]', renderHeatmapTab); }
                // faYear 与热力图共用 —— 在热力图切年后回到购买动态，内容区需按新年份重渲
                if (tabId === 'activity') {
                    var actContentForYear = panel.querySelector('[data-activity-content]');
                    if (actContentForYear && actContentForYear._faYearRendered !== faYear) renderActivityPage(currentPage);
                }
                if (tabId === 'insights') { _faProgressiveRender('insights', panel, '[data-insights-content]', renderMemberInsightsTab); }
                if (tabId === 'wishlist') { _faProgressiveRender('wishlist', panel, '[data-wishlist-content]', renderWishlistTab); }
                // 共享预测（我的可共享【默认】/ 好友库预测 二级视图）
                if (tabId === 'share') { renderShareTab(); }
            };

            // 入库热力图可视窗口（周）。0 = 全部历史。默认近 2 年，避免十几年日历一次性铺进 DOM。
            var hmRangeWeeks = 104;
            try {
                var _hmSaved = GM_getValue('faHmRangeWeeks', 104);
                if (_hmSaved === 0 || _hmSaved === 52 || _hmSaved === 104 || _hmSaved === 156) hmRangeWeeks = _hmSaved;
            } catch (e) {}

            // 年度入库分析共享年份。'' = 全部；null = 未初始化（首次渲染落到最新有数据年）。
            // 「入库热力图」年份条与「购买动态」年份下拉共用同一状态，保证两个 Tab 数字不打架。
            // 口径（归年 / 脏值 / buyer / 独占共有）统一走文件末尾纯函数区 faYearOfTime / faYearList。
            var faYear = null;
            function _faInitFaYear() {
                var gi = (saves && saves.familyGameList && saves.familyGameList.GameInfo) ? saves.familyGameList.GameInfo : {};
                var yl = faYearList(gi, Date.now() / 1000);
                faYear = yl.years.length ? String(yl.years[0]) : '';
            }

            // 标签签名。命中后直接复用已渲染 DOM，不再整页重算。
            // 价值洞察不把“更新中”编进签名，状态栏单独打补丁，避免后台刷新把整张仪表缓存打穿。
            // heatmap 签名拼入 faYear —— 切年必须打穿 faRenderedTabs 缓存，否则命中旧 innerHTML。
            function _faTabSig(tabId) {
                var lastup = (saves && saves.lastupDateTime) || 0;
                var n = (saves && saves.familyGameList && saves.familyGameList.GameList) ? saves.familyGameList.GameList.length : 0;
                if (tabId === 'heatmap') {
                    var today = new Date();
                    return lastup + '|' + n + '|hm' + hmRangeWeeks + '|' + faYear + '|' + today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
                }
                if (tabId === 'value') {
                    var c = window['__faValueInsightsCache'];
                    var up = 0, pending = 0;
                    var pc = (c && c.priceData) ? Object.keys(c.priceData).length : 0, pt = (c && c.playtimeData) ? Object.keys(c.playtimeData).length : 0;
                    up = c ? (c.updatedAt || 0) : 0;
                    pending = (c && c.playtimeData && pt > 0) ? 0 : (faHasAuthSource() ? 1 : 0);
                    return lastup + '|' + n + '|vi' + up + '|' + pc + '|' + pt + '|' + pending;
                }
                if (tabId === 'insights') return lastup + '|' + n + '|d' + new Date().toISOString().slice(0, 10);
                if (tabId === 'growth') return lastup + '|' + n + '|g';
                return '';
            }
            function _faSaveTabHtml(tabId, content) {
                if (!content) return;
                var sig = _faTabSig(tabId);
                if (!sig) return;
                faRenderedTabs.save(tabId, content.innerHTML, sig);
                content.setAttribute('data-fa-render-sig', sig);
            }
            // 去掉 MutationObserver 全树序列化。
            // 旧实现在 childList+subtree+characterData 上每次变更都读 innerHTML，
            // 热力图分块插入、价值洞察分批刷新都会把数万节点同步拷成字符串，这是切页卡顿的主因。
            function _faProgressiveRender(tabId, panel, contentSelector, renderFn) {
                var content = panel && panel.querySelector ? panel.querySelector(contentSelector) : null;
                var sig = _faTabSig(tabId);
                var cached = faRenderedTabs.get(tabId);
                if (sig && content && content._faBoundSig === sig) return;
                if (cached && content && cached.html && sig && cached.signature === sig) {
                    if (content.getAttribute('data-fa-render-sig') !== sig) {
                        content.innerHTML = cached.html;
                        content.setAttribute('data-fa-render-sig', sig);
                        content._faBoundSig = '';
                    }
                    setTimeout(function () {
                        try { renderFn(); } catch (e) { console.warn('[FA] progressive render failed:', tabId, e); }
                    }, 0);
                    return;
                }
                try { renderFn(); } catch (e) { content._faRenderingSig = null; console.warn('[FA] render failed:', tabId, e); }
            }

            // 集中管理 SVG 图标（参考 steam-friend-manager ICONS 模式）
            const FA_ICONS = {
                barChart: '<svg viewBox="0 0 24 24" width="14" height="14" fill="#8097a8"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>',
                trending: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
                insights: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M19 9a5 5 0 0 0-9-3"/><circle cx="9" cy="14" r="1.5" fill="#8097a8"/></svg>',
                activity: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
                gamepad: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="6"/></svg>',
                grid: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
                heart: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
                clock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 15 15"/><path d="M9 2h6"/></svg>',
                spinner: '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
                refresh: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
                // 价值洞察图标（¥ 符号在圆形底盘中）
                coin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 7l4 5 4-5M9 12h6M9 15h6M12 12v6"/></svg>',
                // 「加入预测」图标（user-plus —— "有人要加入家庭组"）
                target: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>',
                // 「共享预测」标签页图标（share-2 —— 共享关系网络 + 预测）
                share: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="10.5" x2="15.4" y2="6.5"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/></svg>'
            };

            // ==================== 「加入预测」标签页 UI ====================
            // 借鉴 steam-family-fit-analyzer 的交互骨架（输入 → 分析 → 指标 → 分类列表 → 多目标对比），
            // 视觉沿用本仓既有暗色卡片 / fa-btn-green / 分页样式。
            // 回答的问题："某个公开账号加入我家家庭组后，能带来什么？"
            var faFitState = {
                input: '',
                targets: [],        // [{input, steamid64, displayName, avatar, source, appids, names, excluded, error}]
                games: [],          // [{appid, name, status, shareable, finalPrice, originalPrice, priceKnown, targetOwners}]
                metrics: null,
                ownAppids: null,    // 本人个人库（用于区分"新增"与"本人已有"）；null = 尚未取到（失败不缓存）
                ownAppidsError: '', // 本人库读取失败时的原因（失败时 ownAppids 仍为 null）
                filter: 'all',      // all | new | dup | owned | unshareable
                search: '',
                sort: 'value_desc', // value_desc | name_asc | name_desc | appid_asc
                page: 1,
                pageSize: 20,
                view: 'table',      // table | grid
                loading: false,
                progress: '',
                error: '',
                // 两阶段增量渲染——列表已出、共享标记/价格仍在后台补全
                enriching: false,
                enrichDone: 0,
                enrichTotal: 0
            };
            var faFitFilterModes = [
                { id: 'all', label: '全部' },
                { id: 'new', label: '新增' },
                { id: 'dup', label: '重复' },
                { id: 'owned', label: '本人已有' },
                { id: 'unshareable', label: '不可共享' }
            ];
            var faFitSortModes = [
                { id: 'value_desc', label: '新增价值高→低' },
                { id: 'name_asc', label: '名称 A→Z' },
                { id: 'name_desc', label: '名称 Z→A' },
                { id: 'appid_asc', label: 'AppID 升序' }
            ];
            var faFitStatusMeta = {
                new: { label: '新增', color: '#34d399' },
                dup: { label: '重复', color: '#60a5fa' },
                owned: { label: '本人已有', color: '#94a3b8' },
                unshareable: { label: '不可共享', color: '#f59e0b' }
            };

            // 当前家庭共享库的游戏数（对比基准）
            function faFitFamilyCount() {
                var gl = (saves && saves.familyGameList && saves.familyGameList.GameList) || [];
                return gl.length;
            }

            // ★ sid64 查表键兼容（2^53 陷阱）
            //   Steam 的 JSON 把 steamid 当**数字**返回 → 17 位 sid64（≈7.66e16）超出 2^53，
            //   JSON.parse 会把它舍入成 76561198142011560 这种值，getUserNameBySteamId 建的表就是拿这个
            //   舍入值当键。而本模块的 steamid64 是字符串精确算出来的（76561198142011559），
            //   直接用精确串查表 → 永远 miss → 昵称/头像全空。
            //   所以查表时两种键都试：精确串（兜底路径建的表）+ 与 Steam 相同的舍入值。
            function faFitLookupBySid(map, sid) {
                if (!map || !sid) return '';
                var keys = [String(sid)];
                var rounded = String(Number(sid));
                if (rounded !== keys[0]) keys.push(rounded);
                for (var i = 0; i < keys.length; i++) {
                    if (map[keys[i]]) return map[keys[i]];
                }
                return '';
            }

            // 目标账号身份解析（steamID64 / 好友码 / 主页链接 / vanity → steamid64）
            function faFitResolveIdentities(parts) {
                var targets = [];
                var seq = Promise.resolve();
                parts.forEach(function (p) {
                    seq = seq.then(function () {
                        var parsed;
                        try { parsed = faFitParseTargetInput(p); }
                        catch (e) { targets.push({ input: p, error: e.message }); return null; }
                        if (parsed.steamid64) {
                            targets.push({ input: p, steamid64: parsed.steamid64, source: parsed.source });
                            return null;
                        }
                        return faFitResolveVanity(parsed.vanity).then(function (sid) {
                            if (sid) targets.push({ input: p, steamid64: sid, source: parsed.source });
                            else targets.push({ input: p, error: '自定义 URL 解析失败：找不到账号「' + parsed.vanity + '」' });
                        });
                    });
                });
                return seq.then(function () { return targets; });
            }

            // 构建游戏行：合并目标库 → 标注状态（新增 / 重复 / 本人已有 / 不可共享）
            // ★ 基础三分类一律走 faFitClassify（唯一事实源，受回归测试保护），
            //   这里只在其上叠加「是否支持家庭共享」这一层。
            function faFitBuildGameRows(targets, ownerMap, meta) {
                var familyAppids = (saves && saves.familyGameList && saves.familyGameList.GameList) || [];
                var ownAppids = faFitState.ownAppids || [];
                var targetById = {};
                targets.forEach(function (t) { if (t.steamid64) targetById[t.steamid64] = t; });

                // appid → 拥有该游戏的目标（已排除被勾掉的目标）
                var activeOwners = {};
                Object.keys(ownerMap).forEach(function (appid) {
                    var owners = ownerMap[appid].filter(function (sid) {
                        var t = targetById[sid];
                        return !t || !t.excluded;
                    });
                    if (owners.length) activeOwners[appid] = owners;
                });

                var cls = faFitClassify(Object.keys(activeOwners), familyAppids, ownAppids);
                var statusById = {};
                cls.dupAppids.forEach(function (id) { statusById[id] = 'dup'; });
                cls.ownedAppids.forEach(function (id) { statusById[id] = 'owned'; });
                cls.newAppids.forEach(function (id) {
                    var m = meta[id] || {};
                    // 共享支持未知（商店条目缺失 / 下架 / 锁区）时不能当"支持"算进新增价值，
                    // 但也不能直接判成"不可共享"—— 归入新增，另由指标层单独统计"共享未知"。
                    statusById[id] = (m.shareable === false) ? 'unshareable' : 'new';
                });

                var rows = [];
                Object.keys(activeOwners).forEach(function (appid) {
                    var m = meta[appid] || {};
                    rows.push({
                        appid: appid,
                        name: m.name || ('App ' + appid),
                        status: statusById[appid] || 'new',
                        shareable: m.shareable,
                        priceKnown: m._priceKnown === true,
                        finalPrice: m._priceKnown === true ? (Number(m.finalPrice) || 0) : null,
                        originalPrice: m._priceKnown === true ? (Number(m.originalPrice) || 0) : null,
                        isFree: m.isFree === true,
                        targetOwners: activeOwners[appid]
                    });
                });
                return rows;
            }

            // 执行一次完整分析
            // 分析运行序号 —— 连点两次「分析」时，旧的那条 Promise 链必须让位给新的，
            // 否则两条链会互相覆盖 st.*（先到的旧结果可能盖掉后到的新结果）。
            var faFitRunId = 0;
            function faFitIsCurrentRun(runId) {
                return runId === faFitRunId;
            }

            // 补全阶段的节流重渲——每批 GetItems 回调都全量重建 innerHTML + 重挂封面太抖，
            // 合并到 ≥400ms 一次（尾沿），进度文字仍即时更新。终态渲染走 faFitRenderBody 不节流。
            var _faFitRenderTimer = null;
            function faFitScheduleRender() {
                if (_faFitRenderTimer) return;
                _faFitRenderTimer = setTimeout(function () {
                    _faFitRenderTimer = null;
                    faFitRenderBody();
                }, 400);
            }

            // 行集合 → 三分类桶（指标层的输入）。'unshareable' 与 'new' 同属"新增"桶，
            // 由 faFitComputeMetrics 再按 shareable 拆开（不可共享不计入价值）。
            function faFitRowsToClassify(rows) {
                var cls = { newAppids: [], dupAppids: [], ownedAppids: [] };
                (rows || []).forEach(function (r) {
                    if (r.status === 'dup') cls.dupAppids.push(r.appid);
                    else if (r.status === 'owned') cls.ownedAppids.push(r.appid);
                    else cls.newAppids.push(r.appid);
                });
                return cls;
            }

            function faFitAnalyze(parts, runId) {
                var st = faFitState;
                st.progress = '正在解析目标账号…';
                faFitRenderBody();
                var ownP = null;   // 本人库与目标库并行抓取（仅首次，st.ownAppids 命中后不再抓）
                return faFitResolveIdentities(parts).then(function (targets) {
                    if (!faFitIsCurrentRun(runId)) return null;
                    st.targets = targets;
                    st.progress = '正在抓取目标账号游戏库…';
                    faFitRenderBody();
                    // 目标库改 faSmartPool 并发（3 路 + 429 自动降速），并吃按账号持久缓存；
                    //   本人库同时并行启动，不再排在所有目标之后串行等待。
                    if (st.ownAppids === null) ownP = faFitFetchOwnGames();
                    var libTasks = targets.filter(function (t) { return t.steamid64; }).map(function (t) {
                        return function () {
                            if (!faFitIsCurrentRun(runId)) return null;
                            return faFitFetchTargetGamesCached(t.steamid64).then(function (res) {
                                if (!faFitIsCurrentRun(runId)) return null;
                                if (res.ok) {
                                    t.appids = res.appids;
                                    t.names = res.names;
                                    t.fetchSource = res.source;
                                    t.fromCache = !!res.fromCache;
                                } else {
                                    t.error = res.reason;
                                }
                            });
                        };
                    });
                    var libDone = 0, libTotal = libTasks.length;
                    return faSmartPool(libTasks, 3, function () {
                        libDone++;
                        if (!faFitIsCurrentRun(runId)) return;
                        st.progress = '正在抓取目标账号游戏库 ' + libDone + '/' + libTotal + '…';
                        faFitScheduleRender();
                    });
                }).then(function () {
                    if (!faFitIsCurrentRun(runId)) return null;
                    // 昵称 / 头像（复用 GetPlayerLinkDetails）
                    var sids = st.targets.filter(function (t) { return t.steamid64 && !t.error; })
                        .map(function (t) { return { steamid: t.steamid64 }; });
                    if (!sids.length || !faHasAuthSource()) return null;
                    return getUserNameBySteamId(access_token, sids).then(function (r) {
                        if (!faFitIsCurrentRun(runId)) return;
                        st.targets.forEach(function (t) {
                            if (!t.steamid64) return;
                            var nm = faFitLookupBySid(r.steamIdtoName, t.steamid64);
                            if (nm) t.displayName = nm;
                            var av = faFitLookupBySid(r.steamIdtoAvatar, t.steamid64);
                            if (av) t.avatar = av;
                        });
                    }).catch(function () { /* 昵称失败不阻断分析 */ });
                }).then(function () {
                    if (!faFitIsCurrentRun(runId)) return null;
                    // 本人个人库（用于区分"新增"与"本人已拥有但未共享"）
                    // 失败时**不写入** st.ownAppids（保持 null）→ 下次分析会重试，不把一次抖动永久缓存成"空库"
                    // ownP 已在抓目标库时并行启动，这里只等结果，不再额外串行等待。
                    if (st.ownAppids === null && ownP) {
                        return ownP.then(function (r) {
                            if (!faFitIsCurrentRun(runId)) return null;
                            if (r.ok) {
                                st.ownAppids = r.appids || [];
                                st.ownAppidsError = '';
                            } else {
                                st.ownAppidsError = r.reason || '未能读取本人个人库';
                                console.warn('[FA-FIT] ' + st.ownAppidsError);
                            }
                        });
                    }
                    return null;
                }).then(function () {
                    if (!faFitIsCurrentRun(runId)) return null;
                    // 合并目标库 → appid → 拥有该游戏的目标列表
                    var ownerMap = {}, allAppids = [];
                    st.targets.forEach(function (t) {
                        (t.appids || []).forEach(function (a) {
                            if (!ownerMap[a]) { ownerMap[a] = []; allAppids.push(a); }
                            if (ownerMap[a].indexOf(t.steamid64) < 0) ownerMap[a].push(t.steamid64);
                        });
                    });
                    if (!allAppids.length) {
                        st.progress = '';
                        st.games = [];
                        st.metrics = null;
                        return null;
                    }
                    // 两阶段增量渲染：先用「缓存元信息 + 库内名称」立即出列表与分类（新增/重复/本人已有
                    //   不依赖商店元信息），再后台补抓缺失的共享标记 / 价格并节流刷新 —— 不必等全部 GetItems 才见结果。
                    var cache0 = faFitMetaCacheLoad();
                    var libNames = {};
                    st.targets.forEach(function (t) {
                        Object.keys(t.names || {}).forEach(function (a) { if (!libNames[a]) libNames[a] = t.names[a]; });
                    });
                    var now0 = Date.now();
                    var meta0 = {}, shareById0 = {}, priceById0 = {};
                    allAppids.forEach(function (a) {
                        var c = cache0[a];
                        var fresh = !faFitForceRefresh && c && c.ts && (now0 - c.ts) <= FA_FIT_META_TTL;
                        meta0[a] = {
                            name: (fresh && c.name) || libNames[a] || (c && c.name) || '',
                            shareable: fresh ? c.shareable : undefined,
                            finalPrice: fresh ? (c.finalPrice || 0) : 0,
                            originalPrice: fresh ? (c.originalPrice || 0) : 0,
                            isFree: fresh ? c.isFree : undefined,
                            _priceKnown: fresh ? !!c._priceKnown : false
                        };
                        shareById0[a] = { shareable: meta0[a].shareable };
                        priceById0[a] = meta0[a];
                    });
                    st.meta = meta0;
                    st.games = faFitBuildGameRows(st.targets, ownerMap, meta0);
                    st.metrics = faFitComputeMetrics(st.games.length, faFitRowsToClassify(st.games), shareById0, priceById0);
                    st.enriching = true;
                    st.enrichDone = 0;
                    st.enrichTotal = allAppids.length;
                    st.progress = '正在补全共享标记与价格 0/' + allAppids.length + '…';
                    faFitRenderBody();
                    return faFitFetchStoreMeta(allAppids, function (done, total) {
                        if (!faFitIsCurrentRun(runId)) return;
                        st.enrichDone = done;
                        st.enrichTotal = total;
                        st.progress = '正在补全共享标记与价格 ' + done + '/' + total + '…';
                        faFitScheduleRender();
                    }).then(function (meta) {
                        if (!faFitIsCurrentRun(runId)) return;
                        st.meta = meta;
                        st.games = faFitBuildGameRows(st.targets, ownerMap, meta);
                        // 三分类 → 指标
                        var cls = faFitRowsToClassify(st.games);
                        var shareById = {}, priceById = {};
                        Object.keys(meta).forEach(function (id) {
                            shareById[id] = { shareable: meta[id].shareable };
                            priceById[id] = meta[id];
                        });
                        st.metrics = faFitComputeMetrics(st.games.length, cls, shareById, priceById);
                        st.enriching = false;
                        // 写入分析历史
                        st.targets.forEach(function (t) {
                            if (t.steamid64 && !t.error) {
                                faFitPushHistory({ steamid64: t.steamid64, displayName: t.displayName, input: t.input });
                            }
                        });
                    });
                });
            }

            // 触发一次分析（按钮 / 历史回填共用）；opts.force=true 忽略库存/元信息缓存强制重抓
            function faFitRun(rawInput, opts) {
                var st = faFitState;
                faFitForceRefresh = !!(opts && opts.force);
                var parts;
                try {
                    parts = faFitSplitInputs(rawInput);
                } catch (e) {
                    faFitRunId++;   // 让在途的旧分析立即作废
                    st.error = e.message;
                    st.loading = false;
                    faFitRenderBody();
                    return;
                }
                faFitRunId++;
                var runId = faFitRunId;
                st.loading = true;
                st.error = '';
                st.progress = '正在解析目标账号…';
                st.input = rawInput;
                st.targets = [];
                st.games = [];
                st.metrics = null;
                st.meta = {};
                st.page = 1;
                st.enriching = false;
                st.enrichDone = 0;
                st.enrichTotal = 0;
                faFitRenderBody();
                faFitAnalyze(parts, runId).then(function () {
                    if (!faFitIsCurrentRun(runId)) return;   // 已被更新的分析取代
                    st.loading = false;
                    st.progress = '';
                    faFitRenderBody();
                }).catch(function (err) {
                    if (!faFitIsCurrentRun(runId)) return;
                    console.error('[FA-FIT] 分析失败:', err);
                    st.loading = false;
                    st.progress = '';
                    st.error = '分析失败：' + ((err && err.message) || '未知错误');
                    faFitRenderBody();
                });
            }

            // 过滤 + 排序
            function faFitFilteredRows() {
                var st = faFitState;
                var q = st.search.trim().toLowerCase();
                var rows = st.games.filter(function (r) {
                    if (st.filter === 'new' && r.status !== 'new') return false;
                    if (st.filter === 'dup' && r.status !== 'dup') return false;
                    if (st.filter === 'owned' && r.status !== 'owned') return false;
                    if (st.filter === 'unshareable' && r.status !== 'unshareable') return false;
                    if (q) {
                        var hay = (r.name + ' ' + r.appid).toLowerCase();
                        if (hay.indexOf(q) < 0) return false;
                    }
                    return true;
                });
                rows.sort(function (a, b) {
                    if (st.sort === 'name_asc') return a.name.localeCompare(b.name, 'zh-CN');
                    if (st.sort === 'name_desc') return b.name.localeCompare(a.name, 'zh-CN');
                    if (st.sort === 'appid_asc') return Number(a.appid) - Number(b.appid);
                    // 新增价值高→低：只有"新增"游戏参与价值排序，其余沉底
                    var av = (a.status === 'new' && a.priceKnown && !a.isFree) ? a.finalPrice : -1;
                    var bv = (b.status === 'new' && b.priceKnown && !b.isFree) ? b.finalPrice : -1;
                    if (av !== bv) return bv - av;
                    return a.name.localeCompare(b.name, 'zh-CN');
                });
                return rows;
            }

            // 分页条
            function faFitPagerHtml(total, page, pageSize) {
                if (total <= pageSize) return '';
                var totalPages = Math.ceil(total / pageSize);
                var pages = [];
                var start = Math.max(1, page - 2), end = Math.min(totalPages, start + 4);
                start = Math.max(1, end - 4);
                for (var i = start; i <= end; i++) pages.push(i);
                var h = '<div style="display:flex;align-items:center;justify-content:center;gap:4px;margin-top:12px;font-size:11px;">';
                h += '<button data-fit-page="' + (page - 1) + '" ' + (page <= 1 ? 'disabled ' : '') + 'style="padding:3px 8px;border-radius:5px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:' + (page <= 1 ? 'not-allowed' : 'pointer') + ';font-size:11px;">上一页</button>';
                if (start > 1) h += '<span style="color:#64748b;">…</span>';
                pages.forEach(function (p) {
                    var active = p === page;
                    h += '<button data-fit-page="' + p + '" style="padding:3px 8px;border-radius:5px;border:1px solid ' + (active ? '#06cfbe60' : 'rgba(255,255,255,.1)') + ';background:' + (active ? 'rgba(6,207,190,.2)' : 'rgba(255,255,255,.04)') + ';color:' + (active ? '#06cfbe' : '#8097a8') + ';cursor:pointer;font-size:11px;font-weight:' + (active ? '700' : '400') + ';">' + p + '</button>';
                });
                if (end < totalPages) h += '<span style="color:#64748b;">…</span>';
                h += '<button data-fit-page="' + (page + 1) + '" ' + (page >= totalPages ? 'disabled ' : '') + 'style="padding:3px 8px;border-radius:5px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:' + (page >= totalPages ? 'not-allowed' : 'pointer') + ';font-size:11px;">下一页</button>';
                h += '<span style="color:#64748b;margin-left:6px;">共 ' + total + ' 条 / ' + totalPages + ' 页</span>';
                h += '</div>';
                return h;
            }

            // 渲染主区域（状态 + KPI + 目标条 + 筛选条 + 列表）
            function faFitRenderBody() {
                var st = faFitState;
                var statusEl = panel.querySelector('#fa_fit_status');
                var kpiEl = panel.querySelector('#fa_fit_kpis');
                var bodyEl = panel.querySelector('#fa_fit_body');
                if (!statusEl || !kpiEl || !bodyEl) return;
                var sym = (typeof faCurrency !== 'undefined' && faCurrency.symbol) || '¥';

                // --- 状态条 ---
                var statusHtml = '';
                if (st.loading) {
                    statusHtml = '<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#06cfbe;">'
                        + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                        + '<span>' + faEsc(st.progress || '正在分析…') + '</span></div>';
                    // 补全阶段给一条细进度条（已出列表，正在补共享标记/价格），让等待有刻度
                    if (st.enrichTotal > 0) {
                        var pct = Math.max(0, Math.min(100, Math.round(st.enrichDone / st.enrichTotal * 100)));
                        statusHtml += '<div class="fa-fit-progress"><i style="width:' + pct + '%;"></i></div>';
                    }
                } else if (st.error) {
                    statusHtml = '<div style="font-size:12px;color:#ff6b6b;line-height:1.6;">' + faEsc(st.error) + '</div>';
                } else {
                    // 单个目标失败时不能静默 —— 明确列出是哪个账号、为什么失败
                    var errTargets = st.targets.filter(function (t) { return t.error; });
                    if (errTargets.length) {
                        statusHtml = '<div style="font-size:12px;color:#f59e0b;line-height:1.7;">'
                            + (errTargets.length === st.targets.length ? '全部目标均未能读取：' : '部分目标未能读取（其余目标结果照常显示）：')
                            + '<br>' + errTargets.map(function (t) {
                                return '· ' + faEsc(t.input || (t.steamid64 || '')) + ' —— ' + faEsc(t.error || '未知错误');
                            }).join('<br>')
                            + '</div>';
                    }
                    if (st.metrics && st.targets.length) {
                        // 目标昵称/ID 一定要露出来 —— 单目标时没有目标条，昵称只在这里出现
                        // 目标 + 对比基准合并成一行，整块描述压到 ≤2 行（含提示共 ≤3 行）
                        var tDesc = st.targets.map(function (t) {
                            var nm = t.displayName || (t.steamid64 ? '账号 ' + String(t.steamid64).slice(-6) : (t.input || '未知'));
                            var idTail = t.steamid64 ? ' <span style="color:#64748b;">(' + faEsc(String(t.steamid64).slice(-6)) + ')</span>' : '';
                            return '<b style="color:#c6d4df;">' + faEsc(nm) + '</b>' + idTail
                                + ' <span style="color:#64748b;">· ' + (t.appids ? t.appids.length : 0) + ' 款</span>';
                        }).join('、');
                        var tTitle = st.targets.map(function (t) {
                            var nm = t.displayName || (t.steamid64 ? '账号 ' + String(t.steamid64).slice(-6) : (t.input || '未知'));
                            return nm + '（' + (t.appids ? t.appids.length : 0) + ' 款）';
                        }).join('、');
                        statusHtml += '<div title="' + faEscAttr('目标 ' + tTitle + '｜基准 家庭库 ' + faFitFamilyCount() + ' + 个人 ' + ((st.ownAppids || []).length)) + '" style="font-size:11px;color:#8097a8;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'
                            + '目标 ' + tDesc
                            + ' <span style="color:#64748b;">｜</span> 基准 <b style="color:#8097a8;">' + faFitFamilyCount() + '</b> + 个人 <b style="color:#8097a8;">' + ((st.ownAppids || []).length) + '</b>'
                            + '</div>';
                    }
                    if (st.metrics) {
                        statusHtml += '<div style="font-size:10px;color:#64748b;line-height:1.5;margin-top:2px;">'
                            + '现价口径（免费记 0、不可共享不计价值）'
                            + (st.metrics.newUnknownShareCount
                                ? '；<b style="color:#f59e0b;">' + st.metrics.newUnknownShareCount + '</b> 款共享未知按 0 计'
                                : '')
                            + '</div>';
                    }
                    if (st.ownAppidsError) {
                        statusHtml += '<div style="font-size:11px;color:#f59e0b;line-height:1.6;margin-top:4px;">'
                            + '⚠ ' + faEsc(st.ownAppidsError) + ' —— 本次<b>未区分</b>「本人已有」与「新增」，相关游戏可能被误算为新增；下次分析会重试。</div>';
                    }
                }
                statusEl.innerHTML = statusHtml;

                // --- KPI ---
                var m = st.metrics;
                if (m) {
                    // 加入收益汇总条——把「新增可共享 / 新增价值」从 7 张平铺 KPI 里提出来，
                    // 先给结论（能多玩多少、值多少钱），再看细分指标。
                    var famCount = faFitFamilyCount();
                    var gainPct = famCount > 0 ? (m.newCount / famCount * 100) : 0;
                    // 补全阶段价格/共享标记尚未到齐，价值类指标先占位「…」，避免误显 ¥0
                    var en = st.enriching;
                    var valNow = en ? '…' : (sym + wlFmtPrice(m.addedValue));
                    var valOrig = en ? '…' : (sym + wlFmtPrice(m.addedValueOriginal));
                    var gainHtml = '<div class="fa-fit-gain">'
                        + '<div class="fa-fit-gain-main">加入收益：可共享 <b>+' + m.newCount + '</b> 款 · 现价价值 <b>' + valNow + '</b>' + (en ? ' <span style="font-size:10px;color:#8097a8;font-weight:400;">补全中</span>' : '') + '</div>'
                        + '<div class="fa-fit-gain-sub">家庭库 ' + famCount + ' 款 → +' + gainPct.toFixed(1) + '% · 重复 ' + m.dupCount + ' 款 · 不可共享 ' + m.newUnshareableCount + ' 款</div>'
                        + '</div>';
                    kpiEl.innerHTML = gainHtml + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:7px;">'
                        + buildKpiCard('目标库', m.targetCount, '#c6d4df',
                            m.newUnknownShareCount ? ('款（共享未知 ' + m.newUnknownShareCount + '）') : '款游戏', true)
                        + buildKpiCard('新增可共享', m.newCount, '#34d399', en ? '款（补全中）' : '款', true)
                        + buildKpiCard('不可共享', m.newUnshareableCount, '#f59e0b', '款', true)
                        + buildKpiCard('重复', m.dupCount, '#60a5fa', '重复率 ' + (m.dupRate * 100).toFixed(1) + '%', true)
                        + buildKpiCard('本人已有', m.ownedCount, '#94a3b8', '不计入新增', true)
                        + buildKpiCard('新增价值', valNow, '#ff6b6b', en ? '补全中' : '现价口径', true)
                        + buildKpiCard('原价合计', valOrig, '#fbbf24', en ? '补全中' : '原价口径', true)
                        + '</div>';
                } else {
                    kpiEl.innerHTML = '';
                }

                // --- 目标条（多目标时显示，可勾掉某个目标）---
                var targetHtml = '';
                if (st.targets.length > 1) {
                    targetHtml = '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;">'
                        + '<span style="font-size:11px;color:#64748b;">对比目标（点击可排除）：</span>'
                        + st.targets.map(function (t, i) {
                            var color = t.error ? '#ff6b6b' : (t.excluded ? '#64748b' : '#06cfbe');
                            var name = t.displayName || (t.steamid64 ? '账号 ' + String(t.steamid64).slice(-6) : (t.input || '未知'));
                            return '<button data-fit-exclude="' + i + '" title="' + faEscAttr(t.error || t.input || '') + '" style="padding:3px 9px;border-radius:12px;border:1px solid ' + color + '55;background:' + color + '18;color:' + color + ';cursor:pointer;font-size:11px;font-weight:600;">'
                                + (t.excluded ? '✕ ' : '✓ ') + faEsc(name) + (t.error ? '（失败）' : '') + '</button>';
                        }).join('')
                        + '</div>';
                }

                // --- 筛选条 ---
                var filterHtml = '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">'
                    + faFitFilterModes.map(function (f) {
                        var active = st.filter === f.id;
                        var cnt = 0;
                        if (f.id === 'all') cnt = st.games.length;
                        else if (f.id === 'new') cnt = st.games.filter(function (r) { return r.status === 'new'; }).length;
                        else if (f.id === 'dup') cnt = st.games.filter(function (r) { return r.status === 'dup'; }).length;
                        else if (f.id === 'owned') cnt = st.games.filter(function (r) { return r.status === 'owned'; }).length;
                        else if (f.id === 'unshareable') cnt = st.games.filter(function (r) { return r.status === 'unshareable'; }).length;
                        return '<button data-fit-filter="' + f.id + '" style="padding:4px 10px;border-radius:6px;border:1px solid ' + (active ? '#06cfbe60' : 'rgba(255,255,255,.08)') + ';background:' + (active ? 'rgba(6,207,190,.18)' : 'rgba(255,255,255,.04)') + ';color:' + (active ? '#06cfbe' : '#8097a8') + ';cursor:pointer;font-size:11px;font-weight:600;">' + f.label + (cnt ? ' ' + cnt : '') + '</button>';
                    }).join('')
                    + '<select id="fa_fit_sort" style="background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:4px 8px;border-radius:6px;font-size:11px;">'
                    + faFitSortModes.map(function (s) {
                        return '<option value="' + s.id + '"' + (st.sort === s.id ? ' selected' : '') + '>' + s.label + '</option>';
                    }).join('')
                    + '</select>'
                    + '<div style="flex:1 1 auto;"></div>'
                    + '<button data-fit-view="table" style="padding:4px 10px;border-radius:6px;border:1px solid ' + (st.view === 'table' ? '#06cfbe60' : 'rgba(255,255,255,.08)') + ';background:' + (st.view === 'table' ? 'rgba(6,207,190,.18)' : 'rgba(255,255,255,.04)') + ';color:' + (st.view === 'table' ? '#06cfbe' : '#8097a8') + ';cursor:pointer;font-size:11px;">表格</button>'
                    + '<button data-fit-view="grid" style="padding:4px 10px;border-radius:6px;border:1px solid ' + (st.view === 'grid' ? '#06cfbe60' : 'rgba(255,255,255,.08)') + ';background:' + (st.view === 'grid' ? 'rgba(6,207,190,.18)' : 'rgba(255,255,255,.04)') + ';color:' + (st.view === 'grid' ? '#06cfbe' : '#8097a8') + ';cursor:pointer;font-size:11px;">网格</button>'
                    + '</div>';

                // --- 列表 ---
                var rows = faFitFilteredRows();
                var totalPages = Math.max(1, Math.ceil(rows.length / st.pageSize));
                if (st.page > totalPages) st.page = totalPages;
                var pageRows = rows.slice((st.page - 1) * st.pageSize, st.page * st.pageSize);
                var listHtml = '';
                if (!st.metrics) {
                    // 抓库阶段先铺骨架屏（KPI  shimmer + 列表行），替代干等的空白提示
                    listHtml = st.loading ? faFitSkeletonHtml()
                        : '<div style="padding:36px 10px;text-align:center;color:#64748b;font-size:12px;line-height:1.8;">'
                        + '输入公开 Steam 账号或点「好友」，预测加入后的新增游戏与价值。'
                        + '<span style="font-size:11px;">支持 SteamID64 / 好友码 / 个人主页链接 / 自定义 URL，多个账号用空格分隔。</span></div>';
                } else if (!rows.length) {
                    listHtml = '<div style="padding:30px 10px;text-align:center;color:#64748b;font-size:12px;">没有符合当前筛选条件的游戏。</div>';
                } else if (st.view === 'grid') {
                    listHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;">'
                        + pageRows.map(function (r) {
                            var meta = faFitStatusMeta[r.status] || faFitStatusMeta.new;
                            var priceTxt = r.priceKnown ? (r.isFree ? '免费' : sym + wlFmtPrice(r.finalPrice)) : '<span style="color:#64748b;">-</span>';
                            return '<div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:8px;overflow:hidden;">'
                                + '<div style="position:relative;aspect-ratio:16/9;background:#0f172a;">'
                                + '<img src="' + FA_COVER_SVG + '" data-appid="' + r.appid + '" style="width:100%;height:100%;object-fit:cover;display:block;">'
                                + '<span style="position:absolute;left:4px;top:4px;padding:1px 6px;border-radius:4px;background:' + meta.color + '22;color:' + meta.color + ';font-size:10px;font-weight:700;border:1px solid ' + meta.color + '44;">' + meta.label + '</span>'
                                + '</div>'
                                + '<div style="padding:6px 7px;">'
                                + '<div style="font-size:11px;color:#c6d4df;line-height:1.4;height:30px;overflow:hidden;" title="' + faEscAttr(r.name) + '">' + faEsc(r.name) + '</div>'
                                + '<div style="font-size:11px;color:#8097a8;margin-top:2px;">' + priceTxt + '</div>'
                                + '</div></div>';
                        }).join('')
                        + '</div>';
                } else {
                    listHtml = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:11px;">'
                        + '<thead><tr style="color:#64748b;text-align:left;">'
                        + '<th style="padding:6px 8px;font-weight:600;">游戏</th>'
                        + '<th style="padding:6px 8px;font-weight:600;">状态</th>'
                        + '<th style="padding:6px 8px;font-weight:600;">家庭共享</th>'
                        + '<th style="padding:6px 8px;font-weight:600;">现价</th>'
                        + '<th style="padding:6px 8px;font-weight:600;">原价</th>'
                        + '<th style="padding:6px 8px;font-weight:600;">来源</th>'
                        + '</tr></thead><tbody>'
                        + pageRows.map(function (r) {
                            var meta = faFitStatusMeta[r.status] || faFitStatusMeta.new;
                            var priceTxt = r.priceKnown ? (r.isFree ? '免费' : sym + wlFmtPrice(r.finalPrice)) : '<span style="color:#64748b;">-</span>';
                            var origTxt = r.priceKnown && !r.isFree ? sym + wlFmtPrice(r.originalPrice) : '<span style="color:#64748b;">-</span>';
                            var shareTxt = r.shareable === true ? '<span style="color:#34d399;">支持</span>'
                                : (r.shareable === false ? '<span style="color:#f59e0b;">不支持</span>' : '<span style="color:#64748b;">未知</span>');
                            return '<tr style="border-top:1px solid rgba(255,255,255,.05);">'
                                + '<td style="padding:5px 8px;"><div style="display:flex;align-items:center;gap:7px;">'
                                + '<img src="' + FA_COVER_SVG + '" data-appid="' + r.appid + '" style="width:60px;height:26px;object-fit:cover;border-radius:3px;background:#0f172a;flex-shrink:0;">'
                                + '<a href="https://store.steampowered.com/app/' + r.appid + '" target="_blank" rel="noopener" style="color:#c6d4df;text-decoration:none;">' + faEsc(r.name) + '</a>'
                                + '</div></td>'
                                + '<td style="padding:5px 8px;"><span style="color:' + meta.color + ';font-weight:600;">' + meta.label + '</span></td>'
                                + '<td style="padding:5px 8px;">' + shareTxt + '</td>'
                                + '<td style="padding:5px 8px;color:#c6d4df;">' + priceTxt + '</td>'
                                + '<td style="padding:5px 8px;color:#8097a8;">' + origTxt + '</td>'
                                + '<td style="padding:5px 8px;color:#64748b;">' + (r.targetOwners || []).length + ' 个目标</td>'
                                + '</tr>';
                        }).join('')
                        + '</tbody></table></div>';
                }

                bodyEl.innerHTML = targetHtml + filterHtml + listHtml + faFitPagerHtml(rows.length, st.page, st.pageSize);

                // 封面懒加载（表格 + 网格）
                bodyEl.querySelectorAll('img[data-appid]').forEach(function (img) {
                    faLoadCover(img, img.getAttribute('data-appid'));
                });
            }

            // 抓库阶段骨架屏——8 行 shimmer 占位，给「正在加载」一个具象形态
            function faFitSkeletonHtml() {
                var row = '<div class="fa-fit-skel-row">'
                    + '<div class="fa-fit-skel fa-fit-skel-cover"></div>'
                    + '<div style="flex:1 1 auto;min-width:0;">'
                    + '<div class="fa-fit-skel" style="width:62%;height:11px;"></div>'
                    + '<div class="fa-fit-skel" style="width:38%;height:9px;margin-top:6px;"></div>'
                    + '</div>'
                    + '<div class="fa-fit-skel" style="width:52px;height:16px;border-radius:8px;"></div>'
                    + '</div>';
                var rows = '';
                for (var i = 0; i < 8; i++) rows += row;
                return '<div style="padding:2px 0;">' + rows + '</div>';
            }

            // 分析历史弹层内容（渲染与删除后刷新共用）
            function faFitHistoryHtml() {
                var list = faFitLoadHistory();
                if (!list.length) return '<div style="font-size:11px;color:#64748b;padding:4px 2px;">暂无历史记录</div>';
                return list.map(function (h) {
                    var name = h.displayName || ('账号 ' + String(h.steamid64).slice(-6));
                    return '<div style="display:flex;align-items:center;gap:6px;padding:3px 2px;">'
                        + '<button data-fit-hist-sid="' + faEscAttr(h.steamid64) + '" data-fit-hist-input="' + faEscAttr(h.input || h.steamid64) + '" style="flex:1 1 auto;text-align:left;background:transparent;border:none;color:#c6d4df;cursor:pointer;font-size:11px;">' + faEsc(name) + ' <span style="color:#64748b;">· ' + faEsc(String(h.steamid64).slice(-6)) + '</span></button>'
                        + '<button data-fit-hist-del="' + faEscAttr(h.steamid64) + '" title="删除" style="background:transparent;border:none;color:#64748b;cursor:pointer;font-size:12px;">×</button>'
                        + '</div>';
                }).join('');
            }

            // ==================== 好友 / 家庭成员选择 ====================
            // 需求："允许分析其他好友的库存" —— 旧版只能手抄 SteamID64/好友码/链接，
            //   对"随便看看某个好友加入后能带来什么"这个高频场景门槛太高。
            // 做法：GetFriendList（access_token 通路）+ GetPlayerSummaries 批量补昵称/头像，
            //   结果缓存 6 小时；失败时回落到家庭成员列表，并明确提示原因（不静默）。
            var FA_FRIEND_CACHE_KEY = 'faFriendListCache';
            var FA_FRIEND_CACHE_TTL = 6 * 60 * 60 * 1000;
            // 昵称/头像补全失败的降级列表只缓存 5 分钟（旧版把「好友 XXXX」兜底名缓存 6h，
            //   用户实测弹层永远看不到真实昵称）；正常列表仍 6h。
            var FA_FRIEND_DEGRADED_TTL = 5 * 60 * 1000;
            // page 为下拉浮窗分页页码（1 起）；搜索/刷新/重开重置
            var faFriendState = { loading: false, list: [], error: '', filter: '', selected: {}, _pending: null, page: 1, _detachOutside: null };
            var FA_FRIEND_PAGE_SIZE = 30;

            function faFriendFamilyList() {
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                var idMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) || {};
                var me = String((saves && saves.steamid) || '');
                return members.map(function (m) {
                    var sid = String(m.steamid || '');
                    return {
                        steamid64: sid,
                        name: m.userName || idMap[sid] || ('成员 ' + sid.slice(-4)),
                        source: 'family'
                    };
                }).filter(function (m) { return m.steamid64 && m.steamid64 !== me; });
            }

            function faFriendCacheRead() {
                try {
                    var c = GM_getValue(FA_FRIEND_CACHE_KEY, null);
                    if (c && Array.isArray(c.list) && c.ts) {
                        var ttl = c.degraded ? FA_FRIEND_DEGRADED_TTL : FA_FRIEND_CACHE_TTL;
                        if (Date.now() - c.ts < ttl) return c.list;
                    }
                } catch (e) {}
                return null;
            }
            function faFriendCacheWrite(list, degraded) {
                try { GM_setValue(FA_FRIEND_CACHE_KEY, { ts: Date.now(), list: list, degraded: !!degraded }); } catch (e) {}
            }

            // 读取好友列表（force=true 忽略缓存）；Promise 永不 reject，失败原因写进 state.error
            function faFriendLoad(force) {
                // 在飞去重——加载中再次点开弹层复用同一 Promise，完成后会正常重渲（旧实现立即返回陈旧 state，永远停在"读取中"）
                if (faFriendState.loading && faFriendState._pending) return faFriendState._pending;
                var cached = force ? null : faFriendCacheRead();
                if (cached && cached.length) {
                    faFriendState.list = cached;
                    faFriendState.error = '';
                    return Promise.resolve(faFriendState);
                }
                if (!saves.steamid) {
                    faFriendState.error = '缺少账号信息，无法读取好友列表；可直接粘贴 SteamID64 / 主页链接。';
                    return Promise.resolve(faFriendState);
                }
                faFriendState.loading = true;
                faFriendState.error = '';
                // ★ v2.36b：GetFriendList 对登录态（access_token）的支持并不稳定（实测部分账号直接 403），
                //   而该接口用 Web API Key 是官方文档口径。因此按「登录态 → Key」顺序逐个尝试：
                //   Key 是**可选**的，没配就只试登录态；两条都失败时把"填 Key"作为可操作建议写进错误里。
                var friendKey = faFitLoadApiKey();
                var listBase = 'https://api.steampowered.com/ISteamUser/GetFriendList/v1/?steamid='
                    + encodeURIComponent(saves.steamid) + '&relationship=friend';
                var candidates = [];
                if (access_token) candidates.push(listBase + '&access_token=' + encodeURIComponent(access_token));
                if (friendKey) candidates.push(listBase + '&key=' + encodeURIComponent(friendKey));
                function tryFriendList(i) {
                    if (i >= candidates.length) {
                        var msg = candidates.length
                            ? '好友列表不可见（隐私设置），或 API Key / 登录态无效。可在「设置」里检查 Key（可选），或直接输入账号分析。'
                            : '读取好友列表需要 Steam Web API Key：请在「设置」里填写（可选操作）。不填也能用上方输入框直接分析，家庭成员始终可选。';
                        return Promise.reject(new Error(msg));
                    }
                    return faGmGetJson(candidates[i], 20000).then(function (resp) {
                        var arr = (resp && resp.friendslist && resp.friendslist.friends) || null;
                        if (!Array.isArray(arr)) return tryFriendList(i + 1);
                        return arr;
                    });
                }
                var p = tryFriendList(0).then(function (arr) {
                    var sids = arr.map(function (f) { return String(f.steamid); }).filter(Boolean).slice(0, 300);
                    if (!sids.length) return [];
                    var chunks = [];
                    for (var i = 0; i < sids.length; i += 100) chunks.push(sids.slice(i, i + 100));
                    // 昵称/头像补全鉴权回退链（登录态 → Key，与 tryFriendList 同纪律）。
                    //   旧实现只试单一鉴权：faGmGetJson 失败静默 resolve(null) → 整表兜底
                    //   「好友 XXXX」+ 无头像，还被缓存 6h（用户实拍根因）。
                    var psAuths = [];
                    if (access_token) psAuths.push('access_token=' + encodeURIComponent(access_token));
                    if (friendKey) psAuths.push('key=' + encodeURIComponent(friendKey));
                    function fetchSummaries(ch, ai) {
                        if (ai >= psAuths.length) return Promise.resolve(null);
                        return faGmGetJson('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?'
                            + psAuths[ai] + '&steamids=' + ch.join(','), 20000).then(function (r) {
                                if (r && r.response && Array.isArray(r.response.players)) return r;
                                return fetchSummaries(ch, ai + 1);
                            });
                    }
                    return Promise.all(chunks.map(function (ch) { return fetchSummaries(ch, 0); })).then(function (resps) {
                        var map = {};
                        resps.forEach(function (r) {
                            var players = (r && r.response && r.response.players) || [];
                            players.forEach(function (p) { if (p && p.steamid) map[String(p.steamid)] = p; });
                        });
                        var gotAny = Object.keys(map).length > 0;
                        var list = sids.map(function (sid) {
                            var p = map[sid] || {};
                            return {
                                steamid64: sid,
                                name: p.personaname || ('好友 ' + sid.slice(-4)),
                                // 保留头像（GetPlayerSummaries 已返回，旧实现丢弃），弹层行展示
                                avatar: p.avatarfull || p.avatarmedium || p.avatar || '',
                                source: 'friend'
                            };
                        });
                        return { list: list, degraded: !gotAny };
                    });
                }).then(function (r) {
                    faFriendState.loading = false;
                    faFriendState._pending = null;
                    faFriendState.list = (r && r.list) || [];
                    faFriendCacheWrite(faFriendState.list, r && r.degraded);
                    return faFriendState;
                }).catch(function (err) {
                    faFriendState.loading = false;
                    faFriendState._pending = null;
                    faFriendState.error = (err && err.message) || '好友列表读取失败';
                    return faFriendState;
                });
                faFriendState._pending = p;
                return p;
            }

            // 家庭成员 + 好友（去重，自己排除）
            function faFriendOptions() {
                var out = [], seen = {};
                faFriendFamilyList().concat(faFriendState.list || []).forEach(function (x) {
                    if (!x || !x.steamid64 || seen[x.steamid64]) return;
                    seen[x.steamid64] = 1;
                    out.push(x);
                });
                return out;
            }

            // 分页数据独立成函数——renderPartial 只换列表/底栏/已选徽章，
            //   永不重建搜索输入节点（Steam CEF 中文 IME 的组合会话绑定该节点，重建即叠字）
            function faFriendPageData() {
                var st = faFriendState;
                var q = String(st.filter || '').trim().toLowerCase();
                var all = faFriendOptions();
                function filt(arr) {
                    if (!q) return arr;
                    return arr.filter(function (x) { return (x.name + ' ' + x.steamid64).toLowerCase().indexOf(q) >= 0; });
                }
                function row(x) {
                    var checked = !!st.selected[x.steamid64];
                    // 头像（有则 img，失败自删；无则首字母色块）+ 库存缓存徽章（分析过的账号秒出提示）
                    var av = x.avatar
                        ? '<img class="fa-fp-av" src="' + faEscAttr(x.avatar) + '" alt="" onerror="this.remove()">'
                        : '<span class="fa-fp-av fa-fp-av-letter">' + faEsc((x.name || '?').charAt(0).toUpperCase()) + '</span>';
                    var badge = '';
                    if (typeof faFitLibCachePeek === 'function') {
                        var pk = faFitLibCachePeek(x.steamid64);
                        if (pk) badge = pk.priv
                            ? '<span class="fa-fp-badge fa-fp-badge-priv" title="该账号库未公开（缓存）">私密</span>'
                            : '<span class="fa-fp-badge" title="已缓存库存，分析秒出">' + pk.count + ' 款</span>';
                    }
                    return '<label class="fa-fp-row"><input type="checkbox" data-fp-sid="' + faEscAttr(x.steamid64) + '"' + (checked ? ' checked' : '') + '>'
                        + av
                        + '<span class="fa-fp-name">' + faEsc(x.name) + '</span>'
                        + badge
                        // 展示完整真实 SteamID64（旧版截末 6 位，无法识别/复制真实账号）；点击复制
                        + '<span class="fa-fp-sid" data-fp-copy="' + faEscAttr(x.steamid64) + '" title="点击复制完整 SteamID64">' + faEsc(String(x.steamid64)) + '</span></label>';
                }
                var fam = filt(all.filter(function (x) { return x.source === 'family'; }));
                var fri = filt(all.filter(function (x) { return x.source !== 'family'; }));
                // 分页——对「家庭成员+好友」过滤后的扁平列表切页；组标题在组内首行所在页插入
                var rows = fam.concat(fri);
                var total = rows.length;
                var pages = Math.max(1, Math.ceil(total / FA_FRIEND_PAGE_SIZE));
                var page = Math.min(Math.max(1, st.page || 1), pages);
                st.page = page;
                var slice = rows.slice((page - 1) * FA_FRIEND_PAGE_SIZE, page * FA_FRIEND_PAGE_SIZE);
                var n = Object.keys(st.selected).length;
                var listHtml = '';
                var prevSource = null;
                slice.forEach(function (x) {
                    if (x.source !== prevSource) {
                        listHtml += '<div class="fa-fp-group">' + (x.source === 'family' ? '家庭成员' : '好友（' + fri.length + '）') + '</div>';
                        prevSource = x.source;
                    }
                    listHtml += row(x);
                });
                if (!total) {
                    if (st.loading) listHtml = '<div style="font-size:11px;color:#8097a8;padding:8px 4px;">正在读取好友列表…</div>';
                    else if (q) listHtml = '<div style="font-size:11px;color:#64748b;padding:8px 4px;">无匹配「' + faEsc(st.filter) + '」的用户。</div>';
                    else listHtml = '<div style="font-size:11px;color:#64748b;padding:8px 4px;line-height:1.6;">没有可选账号。可直接在上方粘贴 SteamID64 / 好友码 / 主页链接。</div>';
                }
                return { listHtml: listHtml, page: page, pages: pages, total: total, n: n };
            }
            // 底栏（分页 + 分析选中）独立——局部重渲整块换 foot innerHTML（内无输入节点）
            function faFriendFootHtml(d) {
                return '<div class="fa-fp-pager">'
                    + '<button type="button" data-fp-page="prev"' + (d.page <= 1 ? ' disabled' : '') + ' title="上一页">‹</button>'
                    + '<span class="fa-fp-pager-num">' + d.page + ' / ' + d.pages + '</span>'
                    + '<button type="button" data-fp-page="next"' + (d.page >= d.pages ? ' disabled' : '') + ' title="下一页">›</button>'
                    + '<span class="fa-fp-pager-total">共 ' + d.total + ' 人</span>'
                    + '</div>'
                    + '<button type="button" class="fa-btn-green fa-btn-sm" data-fp-run' + (d.n ? '' : ' disabled') + '>分析选中' + (d.n ? '（' + d.n + '）' : '') + '</button>';
            }
            function faFriendPopHtml() {
                var st = faFriendState;
                var d = faFriendPageData();
                // 浮窗壳——头（标题/已选/刷新/×）+ 搜索行 + 单滚动列表 + 底（分页/分析）。
                //   只有 .fa-fp-list 一处纵向滚动；浮窗 fixed 脱离文档流，不再把面板内容顶出多条滚动条
                var h = '<div class="fa-fp-shell">'
                    + '<div class="fa-fp-head">'
                    + '<span class="fa-fp-title">选择好友 / 家庭成员</span>'
                    + '<span class="fa-fp-head-count">已选 ' + d.n + '</span>'
                    // 手动刷新好友列表（绕过 6h 缓存）
                    + '<button type="button" data-fp-refresh title="刷新好友列表（忽略缓存）" style="margin-left:auto;flex-shrink:0;padding:3px 8px;border-radius:5px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;">↻</button>'
                    + '<button type="button" data-fp-close class="fa-fp-x" title="关闭（Esc / 点击外部）">×</button>'
                    + '</div>'
                    + '<div class="fa-fp-searchrow">'
                    + '<input id="fa_fp_filter" type="text" placeholder="查找用户：昵称 / 完整 SteamID64" value="' + faEscAttr(st.filter) + '" autocomplete="off" style="flex:1 1 auto;min-width:0;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:4px 8px;border-radius:5px;font-size:11px;outline:none;">'
                    + (st.loading ? '<span style="font-size:10px;color:#06cfbe;">读取中…</span>' : '')
                    + '</div>';
                if (st.error) {
                    h += '<div style="font-size:10px;color:#f59e0b;padding:4px 10px;line-height:1.6;flex-shrink:0;">' + faEsc(st.error)
                        + ' <button type="button" data-fp-open-set style="margin-left:2px;padding:1px 7px;border-radius:4px;border:1px solid rgba(245,158,11,.5);background:rgba(245,158,11,.12);color:#f59e0b;cursor:pointer;font-size:10px;font-weight:600;">填写 Key</button></div>';
                } else if (!faFitLoadApiKey()) {
                    h += '<div style="font-size:10px;color:#5f7183;padding:2px 10px 5px;line-height:1.6;flex-shrink:0;">'
                        + '好友列表通常需要 Steam Web API Key（「设置」里可选填写）；未配置时仍可直接选家庭成员，或粘贴账号分析。'
                        + '</div>';
                }
                h += '<div class="fa-fp-list">' + d.listHtml + '</div>';
                h += '<div class="fa-fp-foot">' + faFriendFootHtml(d) + '</div>';
                h += '</div>';
                return h;
            }

            function faFriendBind(wrap, inputEl) {
                var btn = wrap.querySelector('#fa_fit_friends');
                var pop = wrap.querySelector('#fa_fit_friend_pop');
                if (!btn || !pop) return;
                // tab 重建会换新 pop 节点——先卸掉上一次渲染挂在 document/window 上的监听，防累积
                if (faFriendState._detachOutside) { try { faFriendState._detachOutside(); } catch (e) {} faFriendState._detachOutside = null; }
                // 下拉浮窗定位——锚定「好友」按钮下方，空间不足翻到上方；夹在视口内
                function place() {
                    if (pop.style.display === 'none') return;
                    var r = btn.getBoundingClientRect();
                    var vw = window.innerWidth || 1280, vh = window.innerHeight || 800;
                    var W = Math.min(560, vw - 16);
                    pop.style.width = W + 'px';
                    pop.style.left = Math.max(8, Math.min(r.left, vw - W - 8)) + 'px';
                    var H = pop.offsetHeight || 360;
                    var top = r.bottom + 6;
                    if (top + H > vh - 8) top = Math.max(8, r.top - H - 6);
                    pop.style.top = top + 'px';
                }
                function onDocClick(e) {
                    if (pop.contains(e.target) || btn.contains(e.target)) return;
                    closePop();
                }
                function onEsc(e) {
                    if (e.key === 'Escape') { e.stopPropagation(); closePop(); }
                }
                function onScroll() {
                    if (pop.style.display === 'none') return;
                    var r = btn.getBoundingClientRect();
                    if (r.bottom < 0 || r.top > (window.innerHeight || 800)) { closePop(); return; }
                    place();
                }
                function detachOutside() {
                    document.removeEventListener('click', onDocClick, true);
                    document.removeEventListener('keydown', onEsc, true);
                    window.removeEventListener('resize', place);
                    window.removeEventListener('scroll', onScroll, true);
                    faFriendState._detachOutside = null;
                }
                function closePop() {
                    pop.style.display = 'none';
                    detachOutside();
                }
                function attachOutside() {
                    detachOutside();
                    document.addEventListener('click', onDocClick, true);
                    document.addEventListener('keydown', onEsc, true);
                    window.addEventListener('resize', place);
                    window.addEventListener('scroll', onScroll, true);
                    faFriendState._detachOutside = detachOutside;
                }
                // 全量重建仅用于打开/刷新（此时无 IME 组合会话）；不再强制 focus/setSelectionRange
                var render = function () {
                    // 重渲保留列表滚动位置（勾选/翻页不跳回顶部）
                    var oldList = pop.querySelector('.fa-fp-list');
                    var sc = oldList ? oldList.scrollTop : 0;
                    pop.innerHTML = faFriendPopHtml();
                    pop.style.display = 'block';
                    var newList = pop.querySelector('.fa-fp-list');
                    if (newList) newList.scrollTop = sc;
                    place();
                };
                // 局部重渲——只换列表/底栏/已选徽章，搜索输入节点全程存活。
                //   根因（用户实拍 rug→ruugg）：旧版每次 input 全量重建 innerHTML，销毁 IME 正在
                //   组合的输入节点 + 强制 focus/setSelectionRange；Steam CEF 的组合会话绑定 DOM 节点，
                //   节点被换后组合片段重插进已带值的新节点 → 拼音叠字、中文无法上屏。
                var renderPartial = function () {
                    var d = faFriendPageData();
                    var listEl = pop.querySelector('.fa-fp-list');
                    var sc = listEl ? listEl.scrollTop : 0;
                    if (listEl) { listEl.innerHTML = d.listHtml; listEl.scrollTop = sc; }
                    var foot = pop.querySelector('.fa-fp-foot');
                    if (foot) foot.innerHTML = faFriendFootHtml(d);
                    var hc = pop.querySelector('.fa-fp-head-count');
                    if (hc) hc.textContent = '已选 ' + d.n;
                    place();
                };
                // IME 组合守卫——拼音组合期间只记状态不重渲，compositionend 统一刷列表
                var composing = false;
                pop.addEventListener('compositionstart', function (e) {
                    if (e.target && e.target.id === 'fa_fp_filter') composing = true;
                });
                pop.addEventListener('compositionend', function (e) {
                    if (e.target && e.target.id === 'fa_fp_filter') {
                        composing = false;
                        faFriendState.filter = e.target.value;
                        faFriendState.page = 1;
                        renderPartial();
                    }
                });
                btn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (pop.style.display !== 'none') { closePop(); return; }
                    faFriendState.page = 1;
                    pop.style.display = 'block';
                    pop.innerHTML = '<div class="fa-fp-shell"><div class="fa-fp-list" style="padding:8px 10px;font-size:11px;color:#8097a8;">读取好友列表…</div></div>';
                    place();
                    attachOutside();
                    var needForce = !faFriendState.list.length;
                    faFriendLoad(needForce).then(function () { render(); });
                });
                pop.addEventListener('input', function (e) {
                    if (e.target && e.target.id === 'fa_fp_filter') {
                        faFriendState.filter = e.target.value;
                        faFriendState.page = 1;
                        // 拼音组合中：只记状态不重渲（compositionend 统一刷）；isComposing 双保险
                        if (composing || e.isComposing) return;
                        renderPartial();
                    }
                });
                pop.addEventListener('change', function (e) {
                    var cb = e.target && e.target.closest ? e.target.closest('[data-fp-sid]') : null;
                    if (!cb) return;
                    var sid = cb.getAttribute('data-fp-sid');
                    if (cb.checked) faFriendState.selected[sid] = true;
                    else delete faFriendState.selected[sid];
                    renderPartial();
                });
                pop.addEventListener('click', function (e) {
                    // 点击完整 SteamID64 复制（preventDefault 阻止 label 连带勾选复选框）
                    var copyEl = e.target.closest ? e.target.closest('[data-fp-copy]') : null;
                    if (copyEl) {
                        e.preventDefault();
                        var csid = copyEl.getAttribute('data-fp-copy') || '';
                        try { GM_setClipboard(csid); } catch (err) {}
                        copyEl.textContent = '已复制';
                        setTimeout(function () { copyEl.textContent = csid; }, 900);
                        return;
                    }
                    // 分页翻页（保留勾选；翻后列表回顶）
                    var pg = e.target.closest ? e.target.closest('[data-fp-page]') : null;
                    if (pg && !pg.disabled) {
                        faFriendState.page = (faFriendState.page || 1) + (pg.getAttribute('data-fp-page') === 'next' ? 1 : -1);
                        renderPartial();
                        var nl = pop.querySelector('.fa-fp-list');
                        if (nl) nl.scrollTop = 0;
                        return;
                    }
                    // 刷新好友列表（忽略 6h 缓存），完成后重渲弹层
                    var refresh = e.target.closest ? e.target.closest('[data-fp-refresh]') : null;
                    if (refresh) {
                        faFriendState.filter = '';
                        faFriendState.page = 1;
                        faFriendLoad(true).then(function () { render(); });
                        return;
                    }
                    var openSet = e.target.closest ? e.target.closest('[data-fp-open-set]') : null;
                    if (openSet) {
                        closePop();
                        var setBox = wrap.querySelector('#fa_fit_set_box');
                        if (setBox) {
                            setBox.style.display = 'block';
                            var keyInput = setBox.querySelector('#fa_fit_apikey');
                            if (keyInput) {
                                try { keyInput.focus(); } catch (err) {}
                                if (keyInput.scrollIntoView) { try { keyInput.scrollIntoView({ block: 'nearest' }); } catch (err) {} }
                            }
                        }
                        return;
                    }
                    var run = e.target.closest ? e.target.closest('[data-fp-run]') : null;
                    if (run && !run.disabled) {
                        var sids = Object.keys(faFriendState.selected);
                        if (!sids.length) return;
                        var v = sids.join(' ');
                        if (inputEl) inputEl.value = v;
                        faFitState.input = v;
                        closePop();
                        faFitRun(v);
                        return;
                    }
                    var close = e.target.closest ? e.target.closest('[data-fp-close]') : null;
                    if (close) closePop();
                });
            }

            // 渲染整个标签页（外壳 + 事件绑定）
            function renderFitTab() {
                var wrap = panel.querySelector('[data-fit-content]');
                if (!wrap) return;
                var st = faFitState;
                wrap.innerHTML = ''
                    + '<div class="fa-fit-toolbar" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
                    + '<input id="fa_fit_input" type="text" placeholder="目标 Steam 账号：SteamID64 / 好友码 / 主页链接" value="' + faEscAttr(st.input) + '" autocomplete="off" spellcheck="false" style="flex:1 1 220px;min-width:0;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:6px 10px;border-radius:6px;font-size:12px;box-sizing:border-box;" onfocus="this.style.borderColor=\'#06cfbe60\'" onblur="this.style.borderColor=\'rgba(255,255,255,.1)\'">'
                    // 好友 / 家庭成员选择入口——允许直接分析"其他好友"的库存，不必手抄 SteamID
                    + '<button id="fa_fit_friends" class="fa-btn-sm" title="从好友 / 家庭成员中选择（可多选）。好友列表读取通常需要 Steam Web API Key（可选，设置里填写）；家庭成员不受影响" style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:6px;border:1px solid rgba(6,207,190,.45);background:rgba(6,207,190,.12);color:#06cfbe;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;flex-shrink:0;">'
                    + '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
                    + '好友</button>'
                    + '<input id="fa_fit_search" type="text" placeholder="在结果中搜索…" value="' + faEscAttr(st.search) + '" autocomplete="off" style="width:130px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:6px 10px;border-radius:6px;font-size:12px;box-sizing:border-box;">'
                    + '<button id="fa_fit_run" class="fa-btn-green fa-btn-sm"' + (st.loading ? ' disabled' : '') + '>' + (st.loading ? '分析中…' : '分析') + '</button>'
                    // 强制重抓——忽略库存/元信息缓存（折扣变动、好友新入库时用）
                    + '<button id="fa_fit_refresh" class="fa-btn-sm" title="忽略缓存，重新抓取目标库与商店信息（折扣变动 / 好友新入库时用）" style="padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;"' + ((st.loading || !st.targets.length) ? ' disabled' : '') + '>↻ 重抓</button>'
                    + '<button id="fa_fit_hist" class="fa-btn-sm" style="padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;">历史</button>'
                    + '<button id="fa_fit_set" class="fa-btn-sm" style="padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;">设置</button>'
                    + '</div>'
                    + '<div id="fa_fit_hist_pop" style="display:none;margin-top:8px;padding:8px;border-radius:8px;background:rgba(15,23,42,.9);border:1px solid rgba(255,255,255,.1);max-height:180px;overflow-y:auto;"></div>'
                    // 好友选择改 fixed 下拉浮窗（脱离文档流单滚动区，锚定按钮，点击外部关闭）
                    + '<div id="fa_fit_friend_pop" class="fa-fp-pop" style="display:none;"></div>'
                    + '<div id="fa_fit_set_box" style="display:none;margin-top:8px;padding:8px;border-radius:8px;background:rgba(15,23,42,.9);border:1px solid rgba(255,255,255,.1);">'
                    + '<div style="font-size:11px;color:#8097a8;line-height:1.6;margin-bottom:6px;">Steam Web API Key（<b style="color:#c6d4df;">可选</b>）。目标库分析默认走浏览器登录态免 Key；<b style="color:#c6d4df;">「好友」列表读取通常需要 Key</b>（GetFriendList 对登录态支持不稳定），读不到好友时填这里即可（<a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener" style="color:#66c0f4;">申请</a>）。不填也能用：直接粘贴账号分析，家庭成员始终可选。</div>'
                    + '<div style="display:flex;gap:6px;align-items:center;">'
                    + '<input id="fa_fit_apikey" type="password" placeholder="API Key（可留空）" value="' + faEscAttr(faFitLoadApiKey()) + '" style="flex:1 1 auto;min-width:0;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:5px 9px;border-radius:6px;font-size:11px;">'
                    + '<button id="fa_fit_apikey_save" class="fa-btn-green fa-btn-sm">保存</button>'
                    + '<button id="fa_fit_apikey_clear" style="padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;">清除</button>'
                    + '</div></div>'
                    + '<div style="font-size:11px;color:#64748b;margin:6px 0 10px;line-height:1.5;">'
                    + '选「好友」或粘贴 SteamID64 / 好友码 / 主页链接；多账号空格分隔（详情需公开，好友列表建议配 Key）。'
                    + '</div>'
                    + '<div id="fa_fit_status"></div>'
                    + '<div id="fa_fit_kpis" style="margin-bottom:10px;"></div>'
                    + '<div id="fa_fit_body"></div>';

                // --- 事件绑定 ---
                var inputEl = wrap.querySelector('#fa_fit_input');
                var searchEl = wrap.querySelector('#fa_fit_search');
                var runBtn = wrap.querySelector('#fa_fit_run');
                // 好友 / 家庭成员选择（多选后直接分析）
                faFriendBind(wrap, inputEl);
                if (runBtn) {
                    runBtn.addEventListener('click', function () {
                        var v = inputEl ? inputEl.value : '';
                        faFitRun(v);
                    });
                }
                // 强制重抓（忽略缓存）
                var refreshBtn = wrap.querySelector('#fa_fit_refresh');
                if (refreshBtn) {
                    refreshBtn.addEventListener('click', function () {
                        faFitRun(st.input || (inputEl ? inputEl.value : ''), { force: true });
                    });
                }
                if (inputEl) {
                    inputEl.addEventListener('keydown', function (e) {
                        if (e.key === 'Enter') faFitRun(inputEl.value);
                    });
                    // ★ 同步到 state —— 否则切标签页（showTab → renderFitTab 重建工具栏）会丢掉
                    //   "已输入但还没点分析"的账号（st.input 只在 faFitRun 里赋值）。
                    inputEl.addEventListener('input', function (e) {
                        st.input = e.target.value;
                    });
                }
                if (searchEl) {
                    var searchTimer = null;
                    searchEl.addEventListener('input', function (e) {
                        clearTimeout(searchTimer);
                        var val = e.target.value;
                        // 先同步 state（防抖窗口内切页也不丢字），再延迟重渲染列表
                        st.search = val;
                        searchTimer = setTimeout(function () {
                            st.page = 1;
                            faFitRenderBody();
                        }, 200);
                    });
                }
                // 历史
                var histBtn = wrap.querySelector('#fa_fit_hist');
                var histPop = wrap.querySelector('#fa_fit_hist_pop');
                if (histBtn && histPop) {
                    histBtn.addEventListener('click', function (e) {
                        e.stopPropagation();
                        var open = histPop.style.display !== 'none';
                        if (open) { histPop.style.display = 'none'; return; }
                        histPop.innerHTML = faFitHistoryHtml();
                        histPop.style.display = 'block';
                    });
                    histPop.addEventListener('click', function (e) {
                        var delBtn = e.target.closest ? e.target.closest('[data-fit-hist-del]') : null;
                        if (delBtn) {
                            faFitDeleteHistory(delBtn.getAttribute('data-fit-hist-del'));
                            // 删除后重新渲染弹层内容并保持展开 —— 不能复用 toggle 按钮（那会把弹层关掉）
                            histPop.innerHTML = faFitHistoryHtml();
                            histPop.style.display = 'block';
                            return;
                        }
                        var useBtn = e.target.closest ? e.target.closest('[data-fit-hist-sid]') : null;
                        if (useBtn) {
                            var v = useBtn.getAttribute('data-fit-hist-input') || useBtn.getAttribute('data-fit-hist-sid');
                            if (inputEl) inputEl.value = v;
                            st.input = v;
                            histPop.style.display = 'none';
                            faFitRun(v);
                        }
                    });
                }
                // 设置
                var setBtn = wrap.querySelector('#fa_fit_set');
                var setBox = wrap.querySelector('#fa_fit_set_box');
                if (setBtn && setBox) {
                    setBtn.addEventListener('click', function () {
                        setBox.style.display = setBox.style.display === 'none' ? 'block' : 'none';
                    });
                    var saveBtn = setBox.querySelector('#fa_fit_apikey_save');
                    if (saveBtn) {
                        saveBtn.addEventListener('click', function () {
                            var k = setBox.querySelector('#fa_fit_apikey');
                            faFitSaveApiKey(k ? k.value : '');
                            // 换 Key 后必须让下一次「好友」重新请求：清掉失败态与内存列表（成功列表缓存仍留 GM）
                            faFriendState.list = [];
                            faFriendState.error = '';
                            // 新 Key 可能能补到家庭成员头像（缺哪个补哪个）
                            try { faEnsureMemberAvatars(); } catch (e) {}
                            setBox.style.display = 'none';
                        });
                    }
                    var clearBtn = setBox.querySelector('#fa_fit_apikey_clear');
                    if (clearBtn) {
                        clearBtn.addEventListener('click', function () {
                            faFitSaveApiKey('');
                            faFriendState.list = [];
                            faFriendState.error = '';
                            var k = setBox.querySelector('#fa_fit_apikey');
                            if (k) k.value = '';
                            setBox.style.display = 'none';
                        });
                    }
                }
                // 主体事件委托（筛选 / 排序 / 视图 / 翻页 / 排除目标）
                var bodyEl = wrap.querySelector('#fa_fit_body');
                if (bodyEl) {
                    bodyEl.addEventListener('click', function (e) {
                        var el = e.target.closest ? e.target.closest('[data-fit-filter],[data-fit-view],[data-fit-page],[data-fit-exclude]') : null;
                        if (!el) return;
                        if (el.hasAttribute('data-fit-filter')) {
                            st.filter = el.getAttribute('data-fit-filter');
                            st.page = 1;
                            faFitRenderBody();
                        } else if (el.hasAttribute('data-fit-view')) {
                            st.view = el.getAttribute('data-fit-view');
                            st.page = 1;
                            faFitRenderBody();
                        } else if (el.hasAttribute('data-fit-page')) {
                            var p = parseInt(el.getAttribute('data-fit-page'), 10);
                            if (!isNaN(p) && p >= 1) { st.page = p; faFitRenderBody(); }
                        } else if (el.hasAttribute('data-fit-exclude')) {
                            var idx = parseInt(el.getAttribute('data-fit-exclude'), 10);
                            var t = st.targets[idx];
                            if (t) { t.excluded = !t.excluded; st.page = 1; faFitReanalyzeCurrent(); }
                        }
                    });
                    bodyEl.addEventListener('change', function (e) {
                        if (e.target && e.target.id === 'fa_fit_sort') {
                            st.sort = e.target.value;
                            st.page = 1;
                            faFitRenderBody();
                        }
                    });
                }

                faFitRenderBody();
            }

            // 目标勾选后重新计算（不需要重新抓库，只重跑分类 + 指标）
            function faFitReanalyzeCurrent() {
                var st = faFitState;
                if (!st.games.length && !st.targets.length) { faFitRenderBody(); return; }
                var ownerMap = {}, allAppids = [];
                st.targets.forEach(function (t) {
                    (t.appids || []).forEach(function (a) {
                        if (!ownerMap[a]) { ownerMap[a] = []; allAppids.push(a); }
                        if (ownerMap[a].indexOf(t.steamid64) < 0) ownerMap[a].push(t.steamid64);
                    });
                });
                st.games = faFitBuildGameRows(st.targets, ownerMap, st.meta || {});
                var cls = faFitRowsToClassify(st.games);
                var shareById = {}, priceById = {};
                Object.keys(st.meta || {}).forEach(function (id) {
                    shareById[id] = { shareable: st.meta[id].shareable };
                    priceById[id] = st.meta[id];
                });
                // 没有游戏时保持 metrics = null（与 faFitAnalyze 的早退口径一致），
                // 否则分析失败后的空态会突然翻成"7 张全 0 的 KPI 卡"。
                st.metrics = st.games.length ? faFitComputeMetrics(st.games.length, cls, shareById, priceById) : null;
                faFitRenderBody();
            }

            const tabDefs = [
                { id: 'contribution', icon: FA_ICONS.barChart, label: '贡献分布' },
                { id: 'growth', icon: FA_ICONS.trending, label: '增长趋势' },
                // 价值洞察标签页（参考 html-demo/family-price-value 原型设计）
                // 移至增长趋势之后、成员洞察之前（数量维度→价值维度→成员维度）
                { id: 'value', icon: FA_ICONS.coin, label: '价值洞察' },
                { id: 'insights', icon: FA_ICONS.insights, label: '成员洞察' },
                { id: 'activity', icon: FA_ICONS.activity, label: '购买动态' },
                { id: 'playactivity', icon: FA_ICONS.gamepad, label: '游玩动态' },
                { id: 'heatmap', icon: FA_ICONS.grid, label: '入库热力图' },
                { id: 'wishlist', icon: FA_ICONS.heart, label: '家庭愿望单' },
                // 共享冷却 + 加入预测 合并为「共享预测」（二级切换：我的可共享 / 好友库预测）
                //   合并理由：两者回答的是同一类问题——「这台机器上的共享游戏，我现在能玩到什么 / 别人加入后能带来什么」，
                //   拆成两个一级 tab 会让用户先判断"我该点哪个"，默认页还是空输入框。
                //   现在默认落在「我的可共享」，预测能力退到二级视图，首屏即可操作。
                { id: 'share', icon: FA_ICONS.share, label: '共享预测' }
            ];

            // 按月聚合数据（增长趋势用）
            const growthGames = Object.entries(saves.familyGameList.GameInfo)
                .map(([appid, info]) => ({ appid: Number(appid), time: info.time, owners: info.owners }))
                .filter(g => g.time > 0)
                .sort((a, b) => a.time - b.time);
            const monthlyMap = new Map();
            growthGames.forEach(g => {
                const d = new Date(g.time * 1000);
                const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
                if (!monthlyMap.has(key)) monthlyMap.set(key, { all: 0, members: {} });
                const entry = monthlyMap.get(key);
                entry.all++;
                g.owners.forEach(sid => { entry.members[sid] = (entry.members[sid] || 0) + 1; });
            });
            const growthSorted = [...monthlyMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));

            // 分页游戏列表
            // 每页 52 个（原 30）——配合简化后的页码信息与独占筛选，减少翻页次数
            const pageSize = 52;
            let currentPage = 1;
            // 购买动态视图模式（'table' | 'cover'），持久化到 GM 存储
            const FA_ACT_VIEW_KEY = 'faActViewMode';
            let actViewMode = GM_getValue(FA_ACT_VIEW_KEY, 'table');
            if (actViewMode !== 'cover') actViewMode = 'table'; // 白名单校验
            // 购买动态成员筛选（空=全部）
            let actFilterSid = '';
            // 独占筛选（true=仅显示当前购买人独占拥有的游戏，即 owners.length===1）
            // 仅在选择了特定购买人时有效；切回"全部成员"自动重置
            let actFilterExclusive = false;
            // 当前筛选结果总页数（事件委托的分页守卫实时读取，
            // 替代旧实现中闭包捕获的 filteredPages，避免渲染后页数过期）
            var actFilteredPages = 1;
            // 贡献分布图统计范围（'all'=累计总量（默认） | 'halfyear'=近半年入库量）
            // 每次打开面板默认展示累计总量，不做持久化
            let contribRangeMode = 'all';
            // 共享分布详情游戏列表分页（每页13条）
            let shareDetailPage = 1;
            // 我的独占贡献列表分页（每页20条）
            let myExclusivePage = 1;
            // 累计总量/近半年切换按钮 HTML（位于贡献分布仪表卡片右上角）
            const contribRangeBtnHtml = function() {
                const btn = (mode, label, title) => {
                    const on = contribRangeMode === mode;
                    return '<button data-contrib-range="' + mode + '" title="' + title + '" style="border:none;border-radius:5px;padding:3px 10px;font-size:11px;font-weight:600;line-height:1.5;cursor:pointer;white-space:nowrap;transition:color 0.2s,background 0.2s;'
                        + (on ? 'background:rgba(6,207,190,0.2);color:#06cfbe;' : 'background:transparent;color:#8097a8;') + '">' + label + '</button>';
                };
                return btn('all', '累计总量', '统计全部历史入库游戏的成员贡献') + btn('halfyear', '近半年', '仅统计近6个月入库游戏的成员贡献');
            };
            // 获取筛选后的游戏列表（按购买者=owners末位筛选）
            // actFilterExclusive=true 时追加独占条件 owners.length===1
            // （购买者筛选已保证 owners 末位=该成员，owners 仅 1 人即其独占购买）
            // 购买者列表缓存 —— 购买者筛选只计算一次，独占切换直接从
            // 购买者缓存筛 owners.length===1（不再全库重扫），切购买者/数据
            // 更新（GameList 引用或长度变化）时自动失效重算
            var _actBuyerCacheSid = null;
            var _actBuyerCacheSrc = null;
            var _actBuyerCacheLen = -1;
            var _actBuyerCacheList = null;
            var _actExclCacheList = null;
            function getActivityFilteredGamesBase() {
                var all = saves.familyGameList.GameList;
                if (!actFilterSid) return all;
                if (_actBuyerCacheSid !== actFilterSid || _actBuyerCacheSrc !== all || _actBuyerCacheLen !== all.length) {
                    _actBuyerCacheSid = actFilterSid;
                    _actBuyerCacheSrc = all;
                    _actBuyerCacheLen = all.length;
                    _actBuyerCacheList = all.filter(function(appid) {
                        var gi = saves.familyGameList.GameInfo[appid];
                        if (!gi || !gi.owners || gi.owners.length === 0) return false;
                        return gi.owners[gi.owners.length - 1] == actFilterSid;
                    });
                    _actExclCacheList = null;
                }
                if (!actFilterExclusive) return _actBuyerCacheList;
                if (!_actExclCacheList) {
                    _actExclCacheList = _actBuyerCacheList.filter(function(appid) {
                        var gi = saves.familyGameList.GameInfo[appid];
                        return !!gi && !!gi.owners && gi.owners.length === 1;
                    });
                }
                return _actExclCacheList;
            }
            // 年份筛选（与热力图年份条共用 faYear 状态）。归年/脏值口径走纯函数 faYearOfTime，
            // buyer 缓存仍只按购买者失效 —— 年份过滤是纯附加条件，逐次在缓存结果上过滤即可（千条级 O(n)）。
            function getActivityFilteredGames() {
                var list = getActivityFilteredGamesBase();
                if (faYear === null) _faInitFaYear();
                if (!faYear) return list;
                var y = parseInt(faYear, 10);
                var nowSec = Date.now() / 1000;
                return list.filter(function(appid) {
                    var gi = saves.familyGameList.GameInfo[appid];
                    return !!gi && faYearOfTime(gi.time, nowSec) === y;
                });
            }
            // 成员筛选下拉框 HTML
            // 购买者右边增加"独占"筛选按钮（仅选中特定购买人时显示）
            function actFilterHtml() {
                if (faYear === null) _faInitFaYear();
                var members = saves.familyInfo.family_member || [];
                var opts = '<option value=""' + (!actFilterSid ? ' selected' : '') + '>全部成员</option>';
                members.forEach(function(m) {
                    var name = m.userName || (saves.familyInfo.steamIdtoName ? saves.familyInfo.steamIdtoName[m.steamid] : '') || ('ID:' + String(m.steamid).slice(-4));
                    var sel = (actFilterSid == m.steamid) ? ' selected' : '';
                    opts += '<option value="' + m.steamid + '"' + sel + '>' + faEsc(name) + '</option>';
                });
                // 年份下拉（与热力图年份条共用 faYear）
                var yl = faYearList(saves.familyGameList.GameInfo, Date.now() / 1000);
                var yOpts = '<option value=""' + (!faYear ? ' selected' : '') + '>全部年份</option>';
                for (var yi = 0; yi < yl.years.length; yi++) {
                    var yv = String(yl.years[yi]);
                    yOpts += '<option value="' + yv + '"' + (faYear === yv ? ' selected' : '') + '>' + yv + ' 年</option>';
                }
                var exclBtn = '';
                if (actFilterSid) {
                    exclBtn = '<button type="button" class="fa-act-excl-btn' + (actFilterExclusive ? ' active' : '') + '" data-act-exclusive="1" title="仅显示该购买人独占拥有的游戏（拥有者数=1）">独占</button>';
                }
                return '<div class="fa-act-filter"><span style="font-size:11px;color:#8097a8;white-space:nowrap;">年份</span><select data-act-year>' + yOpts + '</select>'
                    + '<span style="font-size:11px;color:#8097a8;white-space:nowrap;margin-left:8px;">购买者</span><select data-act-filter>' + opts + '</select>' + exclBtn + '</div>';
            }

            // 视图切换工具栏 HTML（列表视图 / 封面视图）
            const actViewToggleHtml = function() {
                var isTable = actViewMode === 'table';
                return '<div class="fa-act-view-toggle">'
                    + '<button class="fa-act-view-btn' + (isTable ? ' active' : '') + '" data-act-view="table" title="列表视图">'
                    +   '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>'
                    +   '<span>列表</span>'
                    + '</button>'
                    + '<button class="fa-act-view-btn' + (!isTable ? ' active' : '') + '" data-act-view="cover" title="封面视图">'
                    +   '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
                    +   '<span>封面</span>'
                    + '</button>'
                    + '</div>';
            };

            // 分页按钮 HTML（复用全局 fa-wl-pgbtn 类 + fa-btn-md 尺寸变体）
            const pageNavHtml = (pg, tp) => {
                const pb = (page, label, disabled) => '<button class="fa-wl-pgbtn fa-btn-md" data-page="' + page + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
                return '<div style="display:flex;gap:4px;">'
                    + pb(1, '首页', pg === 1)
                    + pb(pg - 1, '上一页', pg <= 1)
                    + pb(pg + 1, '下一页', pg >= tp)
                    + pb(tp, '末页', pg === tp)
                    + '</div>';
            };

            // ===================== 购买动态按日期分组（借鉴 steam-friend-manager 1.5.2 buildDynamicGroups） =====================
            // 页内按"日期变更"插入分隔行/分隔条，长列表可读性显著提升；不影响既有排序与分页逻辑
            function actDateKeyOf(timeSec) {
                var d = new Date(timeSec * 1000);
                return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            }
            function actDateLabelOf(timeSec) {
                var d = new Date(timeSec * 1000);
                var weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
                var label = d.getFullYear() !== new Date().getFullYear() ? (d.getFullYear() + '年') : '';
                label += (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + weeks[d.getDay()];
                return label;
            }
            function actDateCountsOf(pageGames) {
                var counts = {};
                pageGames.forEach(function(appid) {
                    var gi = saves.familyGameList.GameInfo[appid];
                    if (!gi) return;
                    var k = actDateKeyOf(gi.time);
                    counts[k] = (counts[k] || 0) + 1;
                });
                return counts;
            }

            // 封面视图渲染（参考 steam-friend-manager buildRecentGameCard + sfd-pl-recent-grid）
            // 精简封面卡片信息，仅保留游戏名称、购买时间和购买人名称
            function renderActivityCoverPage(pageGames, start, end, page) {
                var cards = '';
                var dateCounts = actDateCountsOf(pageGames);
                var lastDateKey = '';
                pageGames.forEach((appid, index) => {
                    var gameInfo = saves.familyGameList.GameInfo[appid];
                    var isNew = saves.lastupDateTime - gameInfo.time < 2592000 && gameInfo.owners.length == 1;
                    var buyerName = saves.familyInfo.steamIdtoName[gameInfo.owners.at(-1)] || '';
                    // 日期变更时插入分隔条（grid 容器下整行占位）
                    var dKey = actDateKeyOf(gameInfo.time);
                    if (dKey !== lastDateKey) {
                        lastDateKey = dKey;
                        cards += '<div style="grid-column:1/-1;display:flex;align-items:center;gap:8px;margin:4px 0 2px;">'
                            + '<span style="font-size:11px;font-weight:600;color:#c6d4df;background:rgba(6,207,190,0.1);border:1px solid rgba(6,207,190,0.2);border-radius:4px;padding:1px 8px;white-space:nowrap;">📅 ' + actDateLabelOf(gameInfo.time) + '</span>'
                            + '<span style="font-size:10px;color:#64748b;">' + (dateCounts[dKey] || 0) + ' 款</span>'
                            + '<span style="flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,0.1),transparent);"></span></div>';
                    }
                    // 封面视图统一使用 faLoadCover 多 CDN fallback 加载大封面图，保证清晰度
                    var capImgHtml = '<img data-fa-cover="' + appid + '" loading="lazy" src="' + FA_COVER_SVG + '" class="fa-act-cover-cap">';
                    cards += '<div class="fa-act-cover-card' + (isNew ? ' is-new' : '') + '">'
                        + '<div class="fa-act-cover-cap-wrap" onclick="window.open(\'https://store.steampowered.com/app/' + appid + '\',\'_blank\')">'
                        + capImgHtml
                        + (isNew ? '<span class="fa-act-cover-new-badge">NEW</span>' : '')
                        + '</div>'
                        + '<div class="fa-act-cover-info">'
                        + '<a data-fa-appid="' + appid + '" href="https://store.steampowered.com/app/' + appid + '" target="_blank" class="fa-act-cover-name">' + faEsc(gameInfo.name) + '</a>'
                        + '<div class="fa-act-cover-meta">'
                        + '<span>' + timestampToTime(gameInfo.time) + '</span>'
                        + '<span class="fa-act-cover-buyer">' + faEsc(buyerName) + '</span>'
                        + '</div>'
                        + '</div>'
                        + '</div>';
                });
                return '<div class="fa-act-cover-grid">' + cards + '</div>';
            }

            // 列表视图渲染（原 renderActivityPage 表格逻辑）
            function renderActivityTablePage(pageGames, start) {
                let rows = '';
                var dateCounts = actDateCountsOf(pageGames);
                var lastDateKey = '';
                pageGames.forEach((appid, index) => {
                    let gameInfo = saves.familyGameList.GameInfo[appid];
                    let isNew = saves.lastupDateTime - gameInfo.time < 2592000 && gameInfo.owners.length == 1;
                    let actualIndex = start + index;
                    let rowBg = isNew ? 'rgba(6,207,190,0.08)' : (actualIndex % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent');
                    let ownerList = gameInfo.owners.map(sid => saves.familyInfo.steamIdtoName[sid] || sid).join(', ');
                    // 日期变更时插入日期分隔行（colspan 整行）
                    var dKey = actDateKeyOf(gameInfo.time);
                    if (dKey !== lastDateKey) {
                        lastDateKey = dKey;
                        rows += '<tr><td colspan="5" style="padding:5px 12px;background:rgba(6,207,190,0.06);border-bottom:1px solid rgba(6,207,190,0.12);">'
                            + '<span style="font-size:11px;font-weight:600;color:#c6d4df;">📅 ' + actDateLabelOf(gameInfo.time) + '</span>'
                            + '<span style="font-size:10px;color:#64748b;margin-left:8px;">' + (dateCounts[dKey] || 0) + ' 款</span></td></tr>';
                    }
                    rows += '<tr style="background:' + rowBg + ';border-bottom:1px solid rgba(255,255,255,0.04);">'
                        // 小图标修复：改走 faGameIconImg（community_assets 新路径 + data-fa-icon 标记
                        // + faBindIconFallback 完整回退链）。原内联 onerror="faLoadCover(this,...)" 在
                        // TM 沙箱下运行于页面上下文，看不到脚本作用域的 faLoadCover（静默 ReferenceError，
                        // 兜底从未生效过）——统一改渲染后脚本作用域绑定。
                        + '<td style="padding:6px 12px;text-align:center;vertical-align:middle;">' + faGameIconImg(appid, 36, 4) + '</td>'
                        + '<td style="padding:8px 12px;vertical-align:middle;"><a data-fa-appid="' + appid + '" href="https://store.steampowered.com/app/' + appid + '" target="_blank" style="color:#c6d4df;text-decoration:none;" onmouseover="this.style.color=\'#06cfbe\'" onmouseout="this.style.color=\'#c6d4df\'">' + faEsc(gameInfo.name) + '</a>'
                        + (isNew ? '<span style="display:inline-block;background:#06cfbe30;color:#06cfbe;font-size:10px;padding:1px 6px;border-radius:3px;margin-left:6px;">NEW</span>' : '')
                        + '</td>'
                        + '<td style="padding:8px 12px;text-align:center;vertical-align:middle;color:#8097a8;">' + timestampToTime(gameInfo.time) + '</td>'
                        + '<td style="padding:8px 12px;text-align:center;vertical-align:middle;color:#c6d4df;">' + saves.familyInfo.steamIdtoName[gameInfo.owners.at(-1)] + '</td>'
                        + '<td style="padding:8px 12px;text-align:center;vertical-align:middle;color:#8097a8;font-size:11px;" title="' + ownerList + '">' + gameInfo.owners.length + '</td>'
                        + '</tr>';
                });
                return '<table style="width:100%;border-collapse:collapse;font-size:13px;background:#0e1824;border-radius:6px;overflow:hidden;">'
                    + '<thead><tr style="background:linear-gradient(180deg, #1a3a4a 0%, #132738 100%);">'
                    + '<th style="padding:10px 12px;text-align:left;color:#c6d4df;font-weight:500;width:54px;"></th>'
                    + '<th style="padding:10px 12px;text-align:left;color:#c6d4df;font-weight:500;">游戏名称</th>'
                    + '<th style="padding:10px 12px;text-align:center;color:#c6d4df;font-weight:500;width:180px;">购入时间</th>'
                    + '<th style="padding:10px 12px;text-align:center;color:#c6d4df;font-weight:500;width:120px;">购买者</th>'
                    + '<th style="padding:10px 12px;text-align:center;color:#c6d4df;font-weight:500;width:70px;">拥有者</th>'
                    + '</tr></thead><tbody>' + rows + '</tbody></table>';
            }

            // actContent 级事件委托 —— click/change 一次性绑定，重渲染免重绑
            // 修复"取消独占勾选数据不刷新"：旧实现每次渲染后逐元素重新绑定监听，
            // 渲染流程一旦被打断或被其他实例覆盖，新按钮将无监听、点击无响应；
            // 委托到 actContent 后无论重渲染多少次事件都不丢失、也不重复绑定
            function bindActivityDelegatedEvents(actContent) {
                if (actContent._faActEventsBound) return;
                actContent._faActEventsBound = true;
                actContent.addEventListener('click', function(ev) {
                    var t = ev.target;
                    if (!t || !t.closest) return;
                    // 独占筛选按钮（切换后回第 1 页重新筛选）
                    if (t.closest('button[data-act-exclusive]')) {
                        actFilterExclusive = !actFilterExclusive;
                        renderActivityPage(1);
                        return;
                    }
                    // 分页按钮（守卫实时读取 actFilteredPages，不闭包旧页数）
                    var pageBtn = t.closest('button[data-page]');
                    if (pageBtn) {
                        var newPage = parseInt(pageBtn.getAttribute('data-page'), 10);
                        if (newPage >= 1 && newPage <= actFilteredPages) renderActivityPage(newPage);
                        return;
                    }
                    // 视图切换按钮
                    var viewBtn = t.closest('button[data-act-view]');
                    if (viewBtn) {
                        var newMode = viewBtn.getAttribute('data-act-view');
                        if (newMode === actViewMode) return;
                        actViewMode = newMode;
                        GM_setValue(FA_ACT_VIEW_KEY, newMode);
                        renderActivityPage(currentPage);
                    }
                });
                // 成员筛选下拉框
                // 切回"全部成员"时重置独占筛选（按钮隐藏后状态不应继续生效）
                actContent.addEventListener('change', function(ev) {
                    var t = ev.target;
                    // 年份下拉（与热力图年份条共用 faYear；不重置购买者，两者叠加筛选）
                    if (t && t.closest && t.closest('select[data-act-year]')) {
                        faYear = t.value;
                        renderActivityPage(1);
                        return;
                    }
                    if (t && t.closest && t.closest('select[data-act-filter]')) {
                        actFilterSid = t.value;
                        if (!actFilterSid) actFilterExclusive = false;
                        renderActivityPage(1);
                    }
                });
            }

            function renderActivityPage(page) {
                if (page < 1) page = 1;
                // 使用筛选后的游戏列表计算分页
                var filteredGames = getActivityFilteredGames();
                var filteredTotal = filteredGames.length;
                var filteredPages = Math.max(1, Math.ceil(filteredTotal / pageSize));
                if (page > filteredPages) page = filteredPages;
                currentPage = page;
                actFilteredPages = filteredPages;
                const start = (page - 1) * pageSize;
                const end = Math.min(start + pageSize, filteredTotal);
                const pageGames = filteredGames.slice(start, end);

                // 根据视图模式选择渲染器
                var contentHtml = actViewMode === 'cover'
                    ? renderActivityCoverPage(pageGames, start, end, page)
                    : renderActivityTablePage(pageGames, start);

                const actContent = panel.querySelector('[data-activity-content]');
                if (actContent) {
                    // 渲染前清理活动内容区内残留的 ds_flag（防御性兜底）
                    // 防止未来 addflag 排除逻辑被绕过时，"在家庭库中"/"家庭共享"标记泄漏到浮窗内
                    actContent.querySelectorAll('div.ds_flag.ds_owned_flag, div.ds_flag.ds_family_share_flag').forEach(function(el){ el.remove(); });
                    actContent.innerHTML = '<div class="fa-act-toolbar">'
                        // 数量信息简化（原"共 X 个游戏 | 第 X/X 页 (起-止)"→"共 X 个，X/X 页"），腾出工具栏空间给独占筛选
                        + '<span style="font-size:13px;color:#8097a8;white-space:nowrap;">共 <b style="color:#c6d4df;">' + filteredTotal + '</b> 个，<b style="color:#06cfbe;">' + page + '/' + filteredPages + '</b> 页</span>'
                        + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
                        + actFilterHtml()
                        + actViewToggleHtml()
                        + pageNavHtml(page, filteredPages)
                        + '</div>'
                        + '</div>'
                        + contentHtml
                        + '<div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">'
                        + '<span style="font-size:11px;color:#64748b;">绿色高亮 + NEW = 近30日新入库的独占贡献</span>'
                        + pageNavHtml(page, filteredPages)
                        + '</div>';
                    // 事件委托绑定（actContent 一次绑定，重渲染不丢事件不重复绑定）
                    bindActivityDelegatedEvents(actContent);
                    // 记录本次渲染对应的共享年份，供切 Tab 回来时判断是否需要重渲
                    actContent._faYearRendered = faYear;
                    faLoadZhNamesIn(actContent, 'giOnly');
                    faLoadCoversIn(actContent, 'auto');
                    // 小图标修复：购买表图标经 faGameIconImg 产出，此处补绑定完整回退链
                    faBindIconFallback(actContent);
                }
            }

            // ===================== 增长趋势渲染 =====================
            const growthColors = ['#06cfbe', '#54a0ff', '#ff9f43', '#2ed573', '#ff6b6b', '#a29bfe', '#ffcd56'];
            function renderGrowthTab() {
                const gWrap = panel.querySelector('[data-growth-content]');
                if (!gWrap || growthGames.length === 0) {
                    if (gWrap) gWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无增长趋势数据</div>';
                    return;
                }
                if (!gWrap._faGrowthListen) {
                    gWrap._faGrowthListen = true;
                    gWrap.addEventListener('mouseover', function(ev) {
                        var el = ev.target && ev.target.closest ? ev.target.closest('.fa-growth-legend') : null;
                        if (!el || !gWrap.contains(el)) return;
                        var mi = el.getAttribute('data-mi');
                        gWrap.querySelectorAll('.fa-growth-line, .fa-growth-dot').forEach(function(l) {
                            if (l.getAttribute('data-mi') === mi) {
                                l.style.opacity = '1';
                                if (l.tagName === 'polyline') l.style.strokeWidth = '2.5';
                                if (l.tagName === 'circle') l.setAttribute('r', '3.5');
                            } else {
                                l.style.opacity = '.15';
                            }
                        });
                    });
                    gWrap.addEventListener('mouseout', function(ev) {
                        var el = ev.target && ev.target.closest ? ev.target.closest('.fa-growth-legend') : null;
                        if (!el || !gWrap.contains(el)) return;
                        var rel = ev.relatedTarget;
                        if (rel && el.contains(rel)) return;
                        gWrap.querySelectorAll('.fa-growth-line').forEach(function(l) { l.style.opacity = '.7'; l.style.strokeWidth = '1.5'; });
                        gWrap.querySelectorAll('.fa-growth-dot').forEach(function(l) { l.style.opacity = '.7'; l.setAttribute('r', '2.5'); });
                    });
                }
                var gSig = _faTabSig('growth');
                if ((gWrap._faBoundSig === gSig || gWrap.getAttribute('data-fa-render-sig') === gSig) && gWrap.querySelector('.fa-growth-line')) {
                    gWrap._faBoundSig = gSig;
                    return;
                }
                const months = growthSorted.map(x => x[0]);
                const members = saves.familyInfo.family_member;
                const cumAll = [], cumMembers = {};
                members.forEach(m => { cumMembers[m.steamid] = []; });
                let totalAll = 0;
                const totalMembers = {};
                members.forEach(m => { totalMembers[m.steamid] = 0; });
                growthSorted.forEach(([_, entry]) => {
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
                const svgW = 600, svgH = 360, pL = 50, pR = 20, pT = 20, pB = 50;
                const cW = svgW - pL - pR, cH = svgH - pT - pB;
                const step = cW / (months.length - 1 || 1);
                let grid = '';
                for (let i = 0; i <= 5; i++) {
                    const v = Math.round(maxVal / 5 * i), y = pT + cH - (cH * i / 5);
                    grid += '<line x1="' + pL + '" y1="' + y + '" x2="' + (svgW - pR) + '" y2="' + y + '" stroke="rgba(255,255,255,.08)"/>';
                    grid += '<text x="' + (pL - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#8a9ba8" font-size="11">' + v + '</text>';
                }
                const totalPoints = cumAll.map((val, i) => (pL + i * step) + ',' + (pT + cH - (val / maxVal) * cH)).join(' ');
                let lines = '<polyline points="' + totalPoints + '" fill="none" stroke="#8a9ba8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3"/>';
                // 成员对比线增加数据点标记 + 唯一 class 便于交互高亮
                members.forEach((m, mi) => {
                    const c = growthColors[mi % growthColors.length];
                    const pts = cumMembers[m.steamid].map((val, i) => (pL + i * step) + ',' + (pT + cH - (val / maxVal) * cH)).join(' ');
                    lines += '<polyline class="fa-growth-line" data-mi="' + mi + '" points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".7" style="transition:opacity .2s,stroke-width .2s"/>';
                    // 数据点圆点。月份一多就省略，避免每个成员每月一个 circle。
                    if (months.length <= 48) cumMembers[m.steamid].forEach((val, i) => {
                        if (val > 0) {
                            const cx = pL + i * step, cy = pT + cH - (val / maxVal) * cH;
                            lines += '<circle class="fa-growth-dot" data-mi="' + mi + '" cx="' + cx + '" cy="' + cy + '" r="2.5" fill="' + c + '" opacity=".7" style="transition:opacity .2s,r .2s"/>';
                        }
                    });
                });
                let xLabels = '', lastYear = '';
                months.forEach((m, i) => {
                    const year = m.split('-')[0];
                    if (year !== lastYear) {
                        xLabels += '<text x="' + (pL + i * step) + '" y="' + (pT + cH + 18) + '" text-anchor="middle" fill="#8a9ba8" font-size="11">' + year + '</text>';
                        lastYear = year;
                    }
                });
                const svgStr = '<svg width="100%" height="100%" viewBox="0 0 ' + svgW + ' ' + svgH + '" preserveAspectRatio="xMidYMid meet">' + grid + lines + xLabels + '<line x1="' + pL + '" y1="' + (pT + cH) + '" x2="' + (svgW - pR) + '" y2="' + (pT + cH) + '" stroke="rgba(255,255,255,.15)"/></svg>';
                let legendItems = ['<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#8a9ba8"><span style="width:18px;height:1.5px;border-top:1.5px dashed #8a9ba8;display:inline-block"></span>总计</span>'];
                members.forEach((m, mi) => {
                    const c = growthColors[mi % growthColors.length];
                    legendItems.push('<span class="fa-growth-legend" data-mi="' + mi + '" style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;cursor:pointer;padding:2px 6px;border-radius:4px;transition:background .2s" onmouseover="this.style.background=\'rgba(255,255,255,.06)\'" onmouseout="this.style.background=\'transparent\'"><span style="width:18px;height:2px;border-radius:2px;background:' + c + ';display:inline-block;opacity:.7"></span>' + m.userName + '</span>');
                });
                const legendHtml = '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(102,192,244,0.12)">' + legendItems.join('') + '</div>';
                // 成员对比摘要 — 贡献最多 / 最少 / 平均
                var memberTotals = members.map(function(m) {
                    var last = cumMembers[m.steamid][cumMembers[m.steamid].length - 1] || 0;
                    return { name: m.userName, count: last };
                }).sort(function(a, b) { return b.count - a.count; });
                var topM = memberTotals[0] || { name: '-', count: 0 };
                var lowM = memberTotals[memberTotals.length - 1] || { name: '-', count: 0 };
                var avgCnt = memberTotals.length > 0 ? Math.round(memberTotals.reduce(function(s, x) { return s + x.count; }, 0) / memberTotals.length) : 0;
                var compareSummary = '<div style="display:flex;justify-content:center;gap:16px;margin-top:6px;font-size:10px;color:#64748b">'
                    + '<span>贡献最多: <b style="color:#06cfbe">' + faEsc(topM.name) + '</b> (' + topM.count + ')</span>'
                    + '<span>平均: <b style="color:#94a3b8">' + avgCnt + '</b></span>'
                    + '<span>贡献最少: <b style="color:#ff9f43">' + faEsc(lowM.name) + '</b> (' + lowM.count + ')</span>'
                    + '</div>';
                const firstDate = new Date(growthGames[0].time * 1000);
                const lastDate = new Date(growthGames[growthGames.length - 1].time * 1000);
                const fmtD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
                const summary = '<div style="display:flex;justify-content:space-around;margin-top:8px;font-size:11px;color:#94a3b8">'
                    + '<span>总计: ' + growthGames.length + '</span>'
                    + '<span>首条: ' + fmtD(firstDate) + '</span>'
                    + '<span>最新: ' + fmtD(lastDate) + '</span>'
                    + '<span>月份数: ' + months.length + '</span>'
                    + '</div>';
                // 近90天入库对比（右栏）。成员入库数按 owners 归属统计（多人共有的游戏计入各拥有者）
                const nowSec = Date.now() / 1000;
                const D90 = 90 * 86400;
                const cur90Cnt = {};
                members.forEach(m => { cur90Cnt[m.steamid] = 0; });
                let cur90Total = 0, prev90Total = 0;
                growthGames.forEach(g => {
                    if (g.time >= nowSec - D90) {
                        cur90Total++;
                        g.owners.forEach(sid => { if (cur90Cnt[sid] !== undefined) cur90Cnt[sid]++; });
                    } else if (g.time >= nowSec - 2 * D90) {
                        prev90Total++;
                    }
                });
                const max90 = Math.max(1, ...members.map(m => cur90Cnt[m.steamid]));
                let bars90 = '';
                members.forEach((m, mi) => {
                    const c = growthColors[mi % growthColors.length];
                    const v = cur90Cnt[m.steamid];
                    const wPct = Math.round(v / max90 * 100);
                    // 成员名称前增加首字头像（唯一背景色区分用户）
                    var avatarHtml = faNameAvatarHtml(m.userName, 16, 'margin-right:5px;', m.steamid);
                    // 数值颜色与饼状图扇区保持一致，零贡献使用灰色
                    bars90 += '<div style="display:flex;align-items:center;gap:4px;margin-bottom:6px;" title="' + faEsc(m.userName) + ' 近90天入库 ' + v + ' 个">'
                        + avatarHtml
                        + '<span style="width:42px;font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0;">' + faEsc(m.userName) + '</span>'
                        + '<div style="flex:1;height:13px;background:rgba(255,255,255,0.04);border-radius:3px;overflow:hidden;min-width:30px;">'
                        + '<div style="width:' + (v > 0 ? Math.max(wPct, 5) : 0) + '%;height:100%;background:linear-gradient(90deg,' + c + '80,' + c + ');border-radius:3px;transition:width 0.4s;"></div></div>'
                        + '<span style="width:22px;text-align:right;font-size:11px;color:' + (v > 0 ? c : '#64748b') + ';font-weight:600;flex-shrink:0;">' + v + '</span>'
                        + '</div>';
                });
                const diff90 = cur90Total - prev90Total;
                const diff90Text = diff90 > 0 ? '+' + diff90 : String(diff90);
                const diff90Color = diff90 > 0 ? '#2ed573' : (diff90 < 0 ? '#ff6b6b' : '#8a9ba8');
                // 近90天成员入库对比饼状图（环形图，中心显示总数，置于 KPI 卡片上方）
                const d90R = 50, d90SW = 18, d90Circ = 2 * Math.PI * d90R;
                let d90Acc = 0, d90Arcs = '';
                const d90Sum = cur90Total || 1;
                members.forEach((m, mi) => {
                    const c = growthColors[mi % growthColors.length];
                    const v = cur90Cnt[m.steamid];
                    const frac = v / d90Sum;
                    const len = frac * d90Circ;
                    if (len > 0.01) {
                        d90Arcs += '<circle cx="70" cy="70" r="' + d90R + '" fill="none" stroke="' + c + '" stroke-width="' + d90SW + '"'
                            + ' stroke-dasharray="' + len.toFixed(2) + ' ' + (d90Circ - len).toFixed(2) + '" stroke-dashoffset="' + (-d90Acc).toFixed(2) + '"'
                            + ' transform="rotate(-90 70 70)" opacity="0.92">'
                            + '<title>' + faEsc(m.userName) + ': ' + v + ' 个 (' + (frac * 100).toFixed(1) + '%)</title></circle>';
                    }
                    d90Acc += len;
                });
                const donut90Html = '<div style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.06);">'
                    + '<div style="font-size:10px;color:#64748b;margin-bottom:6px;text-align:center;">成员入库占比</div>'
                    + '<svg width="140" height="140" viewBox="0 0 140 140" style="display:block;margin:0 auto;">'
                    + '<circle cx="70" cy="70" r="' + d90R + '" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="' + d90SW + '"/>'
                    + d90Arcs
                    + '<text x="70" y="66" text-anchor="middle" fill="#c7d5e0" font-size="24" font-weight="700">' + cur90Total + '</text>'
                    + '<text x="70" y="84" text-anchor="middle" fill="#8097a8" font-size="9">总入库</text>'
                    + '</svg></div>';
                const d90Html = '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
                    + '近90天入库对比</div>'
                    + donut90Html
                    + '<div style="display:flex;gap:6px;margin-bottom:12px;">'
                    + '<div style="flex:1;background:rgba(6,207,190,0.08);border:1px solid rgba(6,207,190,0.18);border-radius:8px;padding:6px 4px;text-align:center;"><div style="font-size:18px;font-weight:700;color:#06cfbe;line-height:1.2;">' + cur90Total + '</div><div style="font-size:9px;color:#8097a8;margin-top:2px;">近90天</div></div>'
                    + '<div style="flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:6px 4px;text-align:center;"><div style="font-size:18px;font-weight:700;color:#8a9ba8;line-height:1.2;">' + prev90Total + '</div><div style="font-size:9px;color:#8097a8;margin-top:2px;">前90天</div></div>'
                    + '<div style="flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:6px 4px;text-align:center;"><div style="font-size:18px;font-weight:700;color:' + diff90Color + ';line-height:1.2;">' + diff90Text + '</div><div style="font-size:9px;color:#8097a8;margin-top:2px;">环比</div></div>'
                    + '</div>'
                    + '<div style="font-size:10px;color:#64748b;margin-bottom:8px;">各成员近90天入库数</div>'
                    + bars90;
                // 左侧累计增长曲线（加宽），右侧90天入库对比（收窄给左侧更多空间）
                gWrap.innerHTML = '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start;">'
                    + '<div class="fa-card" style="flex:1 1 520px;min-width:0;min-height:200px;">'
                    + '<div style="font-size:14px;font-weight:600;color:#c7d5e0;text-align:center;margin-bottom:8px;">家庭成员游戏累计增长趋势</div>'
                    + svgStr + legendHtml + compareSummary + summary + '</div>'
                    + '<div class="fa-card" style="flex:0 0 200px;min-width:180px;padding:12px 14px;">'
                    + d90Html + '</div>'
                    + '</div>';
                gWrap._faBoundSig = gSig;
                _faSaveTabHtml('growth', gWrap);
            }

            // ===================== 贡献分布右栏渲染（v1.45 新增） =====================
            // 成员贡献占比环形图（SVG donut）+ 近半年入库增量（月度柱状图）
            function renderContributionExtras() {
                const donutWrap = panel.querySelector('[data-member-donut]');
                const hyWrap = panel.querySelector('[data-halfyear-chart]');
                if (!donutWrap && !hyWrap) return;
                const members = saves.familyInfo.family_member || [];
                if (members.length === 0) {
                    const emptyHtml = '<div style="text-align:center;padding:20px;color:#64748b;font-size:12px;">暂无成员数据</div>';
                    if (donutWrap) donutWrap.innerHTML = emptyHtml;
                    if (hyWrap) hyWrap.innerHTML = emptyHtml;
                    return;
                }
                // ---- 成员贡献占比环形图 ----
                if (donutWrap) {
                    const counts = members.map(m => ({ name: m.userName, count: 0 }));
                    const midx = {};
                    members.forEach((m, i) => { midx[m.steamid] = i; });
                    for (let key in saves.familyGameList.GameInfo) {
                        saves.familyGameList.GameInfo[key].owners.forEach(sid => {
                            if (midx[sid] !== undefined) counts[midx[sid]].count++;
                        });
                    }
                    const sum = counts.reduce((a, c) => a + c.count, 0) || 1;
                    const R = 52, SW = 20, CIRC = 2 * Math.PI * R;
                    let acc = 0, arcs = '';
                    counts.forEach((c, i) => {
                        const frac = c.count / sum;
                        const len = frac * CIRC;
                        const col = growthColors[i % growthColors.length];
                        if (len > 0.01) {
                            arcs += '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + col + '" stroke-width="' + SW + '"'
                                + ' stroke-dasharray="' + len.toFixed(2) + ' ' + (CIRC - len).toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '"'
                                + ' transform="rotate(-90 70 70)" opacity="0.92">'
                                + '<title>' + faEsc(c.name) + ': ' + c.count + ' 个 (' + (frac * 100).toFixed(1) + '%)</title></circle>';
                        }
                        acc += len;
                    });
                    let legendRows = '';
                    counts.forEach((c, i) => {
                        const col = growthColors[i % growthColors.length];
                        const pct = (c.count / sum * 100).toFixed(1);
                        legendRows += '<div style="display:flex;align-items:center;gap:5px;font-size:10px;padding:1px 0;" title="' + faEsc(c.name) + ' 持有 ' + c.count + ' 个游戏">'
                            + '<span style="width:8px;height:8px;border-radius:50%;background:' + col + ';flex-shrink:0;box-shadow:0 0 4px ' + col + '60;"></span>'
                            + '<span style="color:#94a3b8;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + faEsc(c.name) + '</span>'
                            + '<span style="color:#c7d5e0;font-weight:600;">' + c.count + '</span>'
                            + '<span style="color:#64748b;width:40px;text-align:right;flex-shrink:0;">' + pct + '%</span>'
                            + '</div>';
                    });
                    // 环形图左右居中，图例移至图形底部
                    // flex 布局上顶均匀分布，图例区可滚动适配 6+ 成员
                    donutWrap.innerHTML = '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:6px;display:flex;align-items:center;gap:6px;flex-shrink:0;">'
                        + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>'
                        + '成员贡献占比</div>'
                        + '<div style="display:flex;justify-content:center;margin-bottom:6px;flex-shrink:0;">'
                        + '<svg width="100" height="100" viewBox="0 0 140 140">' + arcs
                        + '<text x="70" y="66" text-anchor="middle" fill="#c7d5e0" font-size="20" font-weight="700">' + members.length + '</text>'
                        + '<text x="70" y="85" text-anchor="middle" fill="#64748b" font-size="10">名成员</text></svg>'
                        + '</div>'
                        + '<div style="flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;">' + legendRows + '</div>';
                }
                // ---- 近半年入库增量（最近 6 个自然月，含当月） ----
                if (hyWrap) {
                    const now = new Date();
                    const halfData = [];
                    for (let i = 5; i >= 0; i--) {
                        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                        const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
                        const entry = monthlyMap.get(key);
                        halfData.push({ label: String(d.getMonth() + 1) + '月', count: entry ? entry.all : 0, isCur: i === 0 });
                    }
                    const hyTotal = halfData.reduce((a, b) => a + b.count, 0);
                    const hyMax = Math.max(1, ...halfData.map(h => h.count));
                    let bars = '';
                    halfData.forEach(h => {
                        const hPct = Math.round(h.count / hyMax * 100);
                        const col = h.isCur ? '#06cfbe' : '#54a0ff';
                        bars += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;" title="' + h.label + '入库 ' + h.count + ' 个">'
                            + '<span style="font-size:10px;color:' + (h.isCur ? '#06cfbe' : '#8a9ba8') + ';font-weight:' + (h.isCur ? '700' : '500') + ';">' + h.count + '</span>'
                            + '<div style="width:62%;max-width:26px;min-height:2px;height:' + Math.max(hPct, 2) + '%;background:linear-gradient(180deg,' + col + ' 0%,' + col + '50 100%);border-radius:3px 3px 0 0;' + (h.isCur ? 'box-shadow:0 0 8px rgba(6,207,190,0.35);' : '') + '"></div>'
                            + '</div>';
                    });
                    let monthLabels = '';
                    halfData.forEach(h => {
                        monthLabels += '<span style="flex:1;text-align:center;font-size:10px;color:' + (h.isCur ? '#06cfbe' : '#64748b') + ';">' + h.label + '</span>';
                    });
                    // flex 布局上顶均匀分布，柱状图区域自适应高度
                    hyWrap.innerHTML = '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;">'
                        + '<span style="display:flex;align-items:center;gap:6px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#54a0ff" stroke-width="2" stroke-linecap="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>近半年入库增量</span>'
                        + '<span style="font-size:10px;color:#06cfbe;background:rgba(6,207,190,0.1);padding:1px 8px;border-radius:8px;font-weight:600;">+' + hyTotal + '</span>'
                        + '</div>'
                        + '<div style="display:flex;align-items:flex-end;gap:6px;flex:1;min-height:40px;">' + bars + '</div>'
                        + '<div style="display:flex;gap:6px;margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.08);flex-shrink:0;">' + monthLabels + '</div>';
                }
            }

function faEnsureContribCanvas(panel) {
    if (!panel || document.getElementById('Family_countChart')) return;
    var chartWrap = panel.querySelector('[data-chart-bar-card]');
    if (!chartWrap) return;
    var cv = document.createElement('canvas');
    cv.id = 'Family_countChart';
    cv.width = 560; cv.height = 415;
    cv.style.cssText = 'display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:560/415;max-width:100%;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.2))';
    chartWrap.appendChild(cv);
}

function faCloseContribOverlay(panel, overlay, onReset) {
    if (onReset) onReset();
    overlay.style.display = 'none';
    overlay.innerHTML = '';
    var defaultView = panel.querySelector('[data-contrib-default]');
    if (defaultView) defaultView.style.display = '';
    faEnsureContribCanvas(panel);
    observer_5();
    renderContributionExtras();
}

function renderMyContributionOverlay() {
                var overlay = panel.querySelector('[data-my-contrib-overlay]');
                if (!overlay) return;
                var defaultView = panel.querySelector('[data-contrib-default]');
                // 显示覆盖层，隐藏默认视图
                if (defaultView) defaultView.style.display = 'none';
                overlay.style.display = 'flex';
                overlay.style.flexDirection = 'column';
                overlay.style.gap = '12px';

                var mySid = saves.steamid || '';
                var gi = saves.familyGameList.GameInfo;
                var gameList = saves.familyGameList.GameList;
                var members = saves.familyInfo.family_member || [];
                var myGames = [];
                var myExclusive = 0, myShared = 0, myRecent30 = 0;
                var nowSec = Date.now() / 1000, D30 = 30 * 86400;

                // DLC 检测——双源（Barter.vg DLC 数据库 + Steam GetItems 类型映射）
                // faIsDlc() 同步检查 faDlcDbData 和 faAppTypeMap，两者均在面板初始化时从缓存同步加载
                var dlcSourceReady = !!(faDlcDbData || faAppTypeMap);
                var myDlcCount = 0;

                for (var i = 0; i < gameList.length; i++) {
                    var aid = gameList[i];
                    var info = gi[aid];
                    if (!info || !info.owners || info.owners.indexOf(mySid) === -1) continue;
                    var isExclusive = info.owners.length === 1;
                    var isRecent = info.time && (nowSec - info.time) < D30;
                    myGames.push({ appid: aid, name: info.name || ('App ' + aid), time: info.time || 0, owners: info.owners, isExclusive: isExclusive });
                    if (isExclusive) myExclusive++; else myShared++;
                    if (isRecent) myRecent30++;
                    // DLC 检测：双源数据就绪时精确检测，未就绪时回退名称启发式
                    if (dlcSourceReady) {
                        if (faIsDlc(aid)) myDlcCount++;
                    } else {
                        var lowerName = (info.name || '').toLowerCase();
                        if (/\b(dlc|soundtrack|season pass|ost|demo|bundle)\b/.test(lowerName)) myDlcCount++;
                    }
                }
                myGames.sort(function(a, b) { return b.time - a.time; });
                var myTotal = myGames.length;
                var myPct = totalGames > 0 ? (myTotal / totalGames * 100).toFixed(1) : '0';

                // 成员贡献排名
                var memberCounts = {};
                members.forEach(function(m) { memberCounts[m.steamid] = 0; });
                for (var mk in gi) {
                    if (gi[mk].owners) {
                        gi[mk].owners.forEach(function(sid) {
                            if (memberCounts[sid] !== undefined) memberCounts[sid]++;
                        });
                    }
                }
                var ranked = members.map(function(m) {
                    return { sid: m.steamid, name: m.userName || (saves.familyInfo.steamIdtoName || {})[m.steamid] || '成员', count: memberCounts[m.steamid] || 0 };
                }).sort(function(a, b) { return b.count - a.count; });
                var myRank = 0;
                for (var ri = 0; ri < ranked.length; ri++) { if (ranked[ri].sid == mySid) { myRank = ri + 1; break; } }

                var kpiCards = [
                    { iconType: 'game', label: '贡献游戏总数', value: myTotal, color: '#06cfbe', sub: '占家庭库 ' + myPct + '% · 排名第' + (myRank || '-') + '名' },
                    { iconType: 'exclusive', label: '独占贡献', value: myExclusive, color: '#ff9f43', sub: '仅我拥有' },
                    { iconType: 'shared', label: '共享贡献', value: myShared, color: '#a78bfa', sub: '与他人共有' },
                    { iconType: 'recent', label: '近30日新增', value: myRecent30, color: '#2ed573', sub: myTotal > 0 ? (myRecent30 / myTotal * 100).toFixed(0) + '% 增量' : '暂无新增' },
                    { iconType: 'dlc', label: 'DLC 数量', value: myDlcCount, color: '#ff6b6b', sub: dlcSourceReady ? '双源数据精确' : '名称估算·加载中' }
                ];
                function buildContribKpiIcon(type, color) {
                    var s = ' viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
                    if (type === 'game') return '<svg' + s + '><rect x="2" y="6" width="20" height="12" rx="6"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/></svg>';
                    if (type === 'exclusive') return '<svg' + s + '><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
                    if (type === 'shared') return '<svg' + s + '><circle cx="9" cy="7" r="4"/><circle cx="17" cy="9" r="3"/><path d="M3 21a6 6 0 0 1 12 0M14 14a5 5 0 0 1 7 5"/></svg>';
                    if (type === 'recent') return '<svg' + s + '><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>';
                    if (type === 'dlc') return '<svg' + s + '><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
                    return '';
                }

                var html = '';
                // 顶部栏：返回按钮 + 标题
                html += '<div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">'
                    + '<button id="faContribBack" style="display:flex;align-items:center;gap:4px;background:rgba(15,23,42,0.6);border:1px solid rgba(6,207,190,0.25);color:#06cfbe;padding:5px 12px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.2s;" onmouseover="this.style.borderColor=\'rgba(6,207,190,0.5)\';this.style.background=\'rgba(6,207,190,0.1)\'" onmouseout="this.style.borderColor=\'rgba(6,207,190,0.25)\';this.style.background=\'rgba(15,23,42,0.6)\'">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>'
                    + '返回</button>'
                    + '<div style="font-size:14px;font-weight:700;color:#c7d5e0;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
                    + '我的贡献概览</div>'
                    + '</div>';

                // KPI 卡片行（5 列，3行布局：图标+数值同行，描述占两行）
                html += '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;flex-shrink:0;">';
                kpiCards.forEach(function(k) {
                    html += '<div style="background:linear-gradient(135deg,' + k.color + '18 0%,' + k.color + '06 100%);border:1px solid ' + k.color + '25;border-radius:10px;padding:8px 6px;text-align:center;position:relative;overflow:hidden;">'
                        + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,' + k.color + ',transparent);"></div>'
                        + '<div style="display:flex;align-items:center;justify-content:center;gap:5px;margin-bottom:3px;">' + buildContribKpiIcon(k.iconType, k.color)
                        + '<span style="font-size:18px;font-weight:700;color:' + k.color + ';line-height:1.1;">' + k.value + '</span></div>'
                        + '<div style="font-size:10px;color:#8097a8;">' + k.label + '</div>'
                        + '<div style="font-size:9px;color:#64748b;margin-top:1px;line-height:1.3;">' + k.sub + '</div>'
                        + '</div>';
                });
                html += '</div>';

                // 双列面板：左（最近贡献 + 最近游玩）| 右（我的独占贡献）
                html += '<div style="display:flex;gap:12px;flex-wrap:wrap;flex:1;min-height:0;">';

                // ---- 左列容器：最近贡献 + 最近游玩（垂直堆叠）----
                html += '<div style="flex:1 1 300px;min-width:260px;display:flex;flex-direction:column;gap:12px;">';

                // ---- 左上：最近贡献 ----
                var recentContrib = myGames.slice(0, 10);
                html += '<div style="flex:0 1 auto;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);display:flex;flex-direction:column;min-height:0;overflow:hidden;">';
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-shrink:0;">'
                    + '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#c7d5e0;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
                    + '最近贡献</div>'
                    + '<span style="font-size:10px;color:#06cfbe;background:rgba(6,207,190,0.1);padding:2px 8px;border-radius:8px;font-weight:600;">' + myTotal + '</span>'
                    + '</div>';
                if (recentContrib.length > 0) {
                    html += '<div style="flex:1;min-height:0;overflow-y:auto;">';
                    recentContrib.forEach(function(g) {
                        var dateStr = g.time > 0 ? new Date(g.time * 1000).toLocaleDateString('zh-CN') : '未知';
                        var tagColor = g.isExclusive ? '#ff9f43' : '#a78bfa';
                        var tagText = g.isExclusive ? '独占' : g.owners.length + '人共享';
                        html += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
                            + faGameIconImg(g.appid, 32)
                            + '<div style="flex:1;min-width:0;">'
                            + '<a data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" style="font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;" onmouseover="this.style.color=\'#06cfbe\'" onmouseout="this.style.color=\'#e2e8f0\'">' + faEsc(g.name) + '</a>'
                            + '<div style="font-size:9px;color:#64748b;margin-top:2px;">购入于 ' + dateStr + '</div>'
                            + '</div>'
                            + '<span style="font-size:9px;padding:2px 6px;border-radius:3px;background:' + tagColor + '20;color:' + tagColor + ';font-weight:600;flex-shrink:0;">' + tagText + '</span>'
                            + '</div>';
                    });
                    html += '</div>';
                } else {
                    html += '<div style="text-align:center;font-size:11px;color:#64748b;padding:20px;flex:1;display:flex;align-items:center;justify-content:center;">暂无贡献记录</div>';
                }
                html += '</div>';

                // ---- 左下：最近游玩（v1.99：从右侧移至左侧最近贡献下方）----
                var paData = (paCache.data && paCache.data[mySid]) ? paCache.data[mySid] : null;
                var playGames = paData && paData.result && paData.result.games ? paData.result.games : [];
                playGames = playGames.slice().sort(function(a, b) {
                    return (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0) || (b.playtime_forever || 0) - (a.playtime_forever || 0);
                }).slice(0, 10);
                var playCount = paData && paData.result ? paData.result.total_count : playGames.length;
                html += '<div style="flex:1 1 0;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);display:flex;flex-direction:column;min-height:0;overflow:hidden;">';
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-shrink:0;">'
                    + '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#c7d5e0;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#54a0ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="6"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/></svg>'
                    + '最近游玩</div>'
                    + '<span style="font-size:10px;color:#54a0ff;background:rgba(84,160,255,0.1);padding:2px 8px;border-radius:8px;font-weight:600;">' + playCount + '</span>'
                    + '</div>';
                if (playGames.length > 0) {
                    html += '<div style="flex:1;min-height:0;overflow-y:auto;">';
                    playGames.forEach(function(g) {
                        var gRecent = faFmtHours(g.playtime_2weeks || 0);
                        var gTotal = faFmtHours(g.playtime_forever || 0);
                        html += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
                            + faGameIconImg(g.appid, 32)
                            + '<div style="flex:1;min-width:0;">'
                            + '<a data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" style="font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;" onmouseover="this.style.color=\'#06cfbe\'" onmouseout="this.style.color=\'#e2e8f0\'">' + faEsc(g.name) + '</a>'
                            + '<div style="font-size:9px;color:#64748b;margin-top:2px;">近2周 <span style="color:#06cfbe;font-weight:600;">' + gRecent + '</span> / 总计 <span style="color:#fbbf24;">' + gTotal + '</span></div>'
                            + '</div>'
                            + '</div>';
                    });
                    html += '</div>';
                } else {
                    html += '<div style="text-align:center;font-size:11px;color:#64748b;padding:20px;flex:1;display:flex;align-items:center;justify-content:center;">游玩数据加载中…<br>若长时间无数据，请先在"游玩动态"标签页加载</div>';
                }
                html += '</div>';

                html += '</div>';

                // ---- 右：我的独占贡献（v1.99：分页展示独占游戏，每页20条）----
                var myExclusiveGames = myGames.filter(function(g) { return g.isExclusive; });
                var exclusivePerPage = 20;
                var exclusiveTotalPages = Math.max(1, Math.ceil(myExclusiveGames.length / exclusivePerPage));
                if (myExclusivePage > exclusiveTotalPages) myExclusivePage = 1;
                var exclusiveDisplay = myExclusiveGames.slice((myExclusivePage - 1) * exclusivePerPage, myExclusivePage * exclusivePerPage);
                html += '<div style="flex:1 1 300px;min-width:260px;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);display:flex;flex-direction:column;">';
                // 标题栏：标题左侧 + 分页按钮右侧
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-shrink:0;gap:8px;">'
                    + '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#c7d5e0;flex-shrink:0;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#ff9f43" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>'
                    + '我的独占贡献</div>'
                    + (exclusiveTotalPages > 1
                        ? '<div style="display:flex;align-items:center;gap:6px;">'
                          + '<span style="font-size:10px;color:#ff9f43;background:rgba(255,159,67,0.1);padding:2px 8px;border-radius:8px;font-weight:600;white-space:nowrap;">共' + myExclusiveGames.length + '款</span>'
                          + '<button id="faExcPrevPage" style="background:rgba(15,23,42,0.6);border:1px solid rgba(255,159,67,0.25);color:#ff9f43;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;transition:all 0.2s;' + (myExclusivePage <= 1 ? 'opacity:0.4;cursor:not-allowed;' : '') + '" ' + (myExclusivePage <= 1 ? 'disabled' : '') + '>'
                          + '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:2px;"><polyline points="15 18 9 12 15 6"/></svg>上一页</button>'
                          + '<span style="font-size:11px;color:#94a3b8;font-weight:600;white-space:nowrap;">' + myExclusivePage + ' / ' + exclusiveTotalPages + '</span>'
                          + '<button id="faExcNextPage" style="background:rgba(15,23,42,0.6);border:1px solid rgba(255,159,67,0.25);color:#ff9f43;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;transition:all 0.2s;' + (myExclusivePage >= exclusiveTotalPages ? 'opacity:0.4;cursor:not-allowed;' : '') + '" ' + (myExclusivePage >= exclusiveTotalPages ? 'disabled' : '') + '>'
                          + '下一页<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-left:2px;"><polyline points="9 18 15 12 9 6"/></svg></button>'
                          + '</div>'
                        : '<span style="font-size:10px;color:#ff9f43;background:rgba(255,159,67,0.1);padding:2px 8px;border-radius:8px;font-weight:600;">' + myExclusiveGames.length + '</span>')
                    + '</div>';
                if (exclusiveDisplay.length > 0) {
                    html += '<div style="flex:1;min-height:0;overflow-y:auto;">';
                    exclusiveDisplay.forEach(function(g) {
                        var dateStr = g.time > 0 ? new Date(g.time * 1000).toLocaleDateString('zh-CN') : '未知';
                        html += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
                            + faGameIconImg(g.appid, 32)
                            + '<div style="flex:1;min-width:0;">'
                            + '<a data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" style="font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;" onmouseover="this.style.color=\'#06cfbe\'" onmouseout="this.style.color=\'#e2e8f0\'">' + faEsc(g.name) + '</a>'
                            + '<div style="font-size:9px;color:#64748b;margin-top:2px;">购入于 ' + dateStr + '</div>'
                            + '</div>'
                            + '<span style="font-size:9px;padding:2px 6px;border-radius:3px;background:#ff9f4320;color:#ff9f43;font-weight:600;flex-shrink:0;">独占</span>'
                            + '</div>';
                    });
                    html += '</div>';
                } else {
                    html += '<div style="text-align:center;font-size:11px;color:#64748b;padding:20px;flex:1;display:flex;align-items:center;justify-content:center;">暂无独占贡献游戏</div>';
                }
                html += '</div>';

                html += '</div>';

                overlay.innerHTML = html;

                var backBtn = overlay.querySelector('#faContribBack');
                if (backBtn) backBtn.addEventListener('click', function () {
                    faCloseContribOverlay(panel, overlay, function () { myExclusivePage = 1; });
                });

                // 先绑定社区小图标失败兜底（最近贡献/最近游玩），再走无 hash 游戏的封面管线
                faBindIconFallback(overlay);
                faLoadCoversIn(overlay, 'std');
                faLoadZhNamesIn(overlay, 'gi');

                // 独占贡献分页按钮事件
                var excPrevBtn = overlay.querySelector('#faExcPrevPage');
                var excNextBtn = overlay.querySelector('#faExcNextPage');
                if (excPrevBtn) {
                    excPrevBtn.addEventListener('click', function() {
                        if (myExclusivePage > 1) {
                            myExclusivePage--;
                            renderMyContributionOverlay();
                        }
                    });
                }
                if (excNextBtn) {
                    excNextBtn.addEventListener('click', function() {
                        myExclusivePage++;
                        renderMyContributionOverlay();
                    });
                }

                // 若游玩数据未缓存，后台拉取并自动刷新覆盖层（v1.99：最近游玩移至左侧后恢复此逻辑）
                if ((!paCache.data || !paCache.data[mySid]) && faHasAuthSource() && members.length > 0 && !playActivityLoading) {
                    refreshPlayActivityData(members);
                    var pollCount = 0;
                    var pollTimer = setInterval(function() {
                        pollCount++;
                        var curPanel = document.getElementById('familyAnalysisPanel');
                        if (!curPanel || pollCount > 15) { clearInterval(pollTimer); return; }
                        var curOverlay = curPanel.querySelector('[data-my-contrib-overlay]');
                        if (curOverlay && curOverlay.style.display !== 'none' && paCache.data && paCache.data[mySid]) {
                            clearInterval(pollTimer);
                            renderMyContributionOverlay();
                        }
                    }, 2000);
                }

                // DLC 数据未就绪时后台加载并自动刷新覆盖层（双源并发：Barter.vg + Steam GetItems）
                if (!dlcSourceReady) {
                    var dlcAppIds = (saves && saves.familyGameList && saves.familyGameList.GameList) ? saves.familyGameList.GameList.slice() : [];
                    Promise.all([faLoadDlcDatabase(), faEnrichAppTypes(dlcAppIds)]).then(function() {
                        var curPanel = document.getElementById('familyAnalysisPanel');
                        if (curPanel) {
                            var curOverlay = curPanel.querySelector('[data-my-contrib-overlay]');
                            if (curOverlay && curOverlay.style.display !== 'none') {
                                renderMyContributionOverlay();
                            }
                        }
                    }).catch(function(e) { console.warn('[FA] DLC 数据后台加载失败:', e); });
                }
            }

            // ===================== 共享分布详情覆盖层渲染 =====================
            // 参考好友管理插件家庭组浮窗的覆盖层模式与 renderMyContributionOverlay 的返回按钮设计
            // 点击贡献分布柱状图的"查看详情"按钮后，覆盖默认视图，展示共享分布详细数据
            function renderShareDetailOverlay() {
                var overlay = panel.querySelector('[data-share-detail-overlay]');
                if (!overlay) return;
                var defaultView = panel.querySelector('[data-contrib-default]');
                // 显示覆盖层，隐藏默认视图
                if (defaultView) defaultView.style.display = 'none';
                overlay.style.display = 'flex';
                overlay.style.flexDirection = 'column';
                overlay.style.gap = '12px';

                var gi = saves.familyGameList.GameInfo;
                var gameList = saves.familyGameList.GameList;
                var members = saves.familyInfo.family_member || [];
                var idMap = saves.familyInfo.steamIdtoName || {};

                var totalGames = gameList.length;
                var exclusiveCount = 0, sharedCount = 0, multiOwnerCount = 0;
                var ownerDist = {}; // 拥有者数量分布：{1: count, 2: count, ...}
                var maxOwners = 0;
                var memberContrib = {}; // 每个成员的独占/共享计数
                members.forEach(function(m) { memberContrib[m.steamid] = { exclusive: 0, shared: 0, total: 0 }; });

                // 收集所有共享游戏（2+拥有者）并按共享人数排序
                var sharedGames = [];

                for (var i = 0; i < gameList.length; i++) {
                    var aid = gameList[i];
                    var info = gi[aid];
                    if (!info || !info.owners) continue;
                    var oc = info.owners.length;
                    ownerDist[oc] = (ownerDist[oc] || 0) + 1;
                    if (oc > maxOwners) maxOwners = oc;
                    if (oc === 1) {
                        exclusiveCount++;
                    } else {
                        sharedCount++;
                        if (oc >= 3) multiOwnerCount++;
                        sharedGames.push({ appid: aid, name: info.name || ('App ' + aid), owners: info.owners, ownerCount: oc, time: info.time || 0 });
                    }
                    info.owners.forEach(function(sid) {
                        if (memberContrib[sid]) {
                            memberContrib[sid].total++;
                            if (oc === 1) memberContrib[sid].exclusive++;
                            else memberContrib[sid].shared++;
                        }
                    });
                }
                sharedGames.sort(function(a, b) { return b.ownerCount - a.ownerCount || a.name.localeCompare(b.name, 'zh-CN'); });

                // KPI 卡片
                var avgOwners = totalGames > 0 ? (Object.keys(ownerDist).reduce(function(sum, k) { return sum + parseInt(k) * ownerDist[k]; }, 0) / totalGames).toFixed(2) : '0';
                var shareRate = totalGames > 0 ? (sharedCount / totalGames * 100).toFixed(1) : '0';

                var html = '';
                // 顶部栏：返回按钮 + 标题
                html += '<div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">'
                    + '<button id="faShareDetailBack" style="display:flex;align-items:center;gap:4px;background:rgba(15,23,42,0.6);border:1px solid rgba(6,207,190,0.25);color:#06cfbe;padding:5px 12px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.2s;" onmouseover="this.style.borderColor=\'rgba(6,207,190,0.5)\';this.style.background=\'rgba(6,207,190,0.1)\'" onmouseout="this.style.borderColor=\'rgba(6,207,190,0.25)\';this.style.background=\'rgba(15,23,42,0.6)\'">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>'
                    + '返回</button>'
                    + '<div style="font-size:14px;font-weight:700;color:#c7d5e0;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>'
                    + '共享分布详情</div>'
                    + '<span style="font-size:11px;color:#64748b;margin-left:auto;">共 ' + sharedGames.length + ' 款共享游戏</span>'
                    + '</div>';

                // KPI 卡片行
                var sdKpiCards = [
                    { label: '共享游戏总数', value: sharedCount, color: '#06cfbe', sub: '占家庭库 ' + shareRate + '%' },
                    { label: '独占游戏数', value: exclusiveCount, color: '#ff9f43', sub: '仅1人拥有' },
                    { label: '多人共有', value: multiOwnerCount, color: '#a78bfa', sub: '≥3人共享' },
                    { label: '平均拥有者数', value: avgOwners, color: '#54a0ff', sub: '每款游戏平均' },
                    { label: '最大共享数', value: maxOwners + '人', color: '#2ed573', sub: '单款游戏最多拥有者' }
                ];
                html += '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;flex-shrink:0;">';
                sdKpiCards.forEach(function(k) {
                    html += '<div style="background:linear-gradient(135deg,' + k.color + '18 0%,' + k.color + '06 100%);border:1px solid ' + k.color + '25;border-radius:10px;padding:12px 8px;text-align:center;position:relative;overflow:hidden;">'
                        + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,' + k.color + ',transparent);"></div>'
                        + '<div style="font-size:22px;font-weight:700;color:' + k.color + ';line-height:1.1;">' + k.value + '</div>'
                        + '<div style="font-size:10px;color:#8097a8;margin-top:4px;">' + k.label + '</div>'
                        + '<div style="font-size:9px;color:#64748b;margin-top:2px;line-height:1.3;">' + k.sub + '</div>'
                        + '</div>';
                });
                html += '</div>';

                // 双列：左侧成员贡献分布 | 右侧共享游戏列表
                html += '<div style="display:flex;gap:12px;flex-wrap:wrap;flex:1;min-height:0;">';

                // ---- 左：成员共享贡献对比 ----
                // overflow-y:auto 防止内容溢出被裁剪
                html += '<div style="flex:1 1 280px;min-width:260px;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);display:flex;flex-direction:column;overflow-y:auto;min-height:0;">';
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-shrink:0;">'
                    + '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#c7d5e0;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
                    + '成员共享贡献</div>'
                    + '</div>';
                // 成员贡献柱状图（独占 vs 共享对比）
                // 紧凑布局，不撑开空间让拥有者分布紧贴下方
                var ranked = members.map(function(m) {
                    var c = memberContrib[m.steamid] || { exclusive: 0, shared: 0, total: 0 };
                    return { sid: m.steamid, name: m.userName || idMap[m.steamid] || '成员', exclusive: c.exclusive, shared: c.shared, total: c.total };
                }).sort(function(a, b) { return b.total - a.total; });
                var maxTotal = 1;
                ranked.forEach(function(r) { if (r.total > maxTotal) maxTotal = r.total; });
                html += '<div style="flex-shrink:0;">';
                ranked.forEach(function(r, idx) {
                    var exPct = maxTotal > 0 ? (r.exclusive / maxTotal * 100) : 0;
                    var shPct = maxTotal > 0 ? (r.shared / maxTotal * 100) : 0;
                    var exBarPct = r.exclusive > 0 ? Math.max(3, exPct) : 0;
                    var shBarPct = r.shared > 0 ? Math.max(3, shPct) : 0;
                    var avatarHtml = faNameAvatarHtml(r.name, 20, 'margin-right:6px;flex-shrink:0;', r.sid);
                    html += '<div style="display:flex;align-items:center;gap:4px;margin-bottom:10px;">'
                        + avatarHtml
                        + '<span style="flex-shrink:0;width:56px;font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + faEscAttr(r.name) + '">' + faEsc(r.name) + '</span>'
                        + '<div style="flex:1;height:10px;background:rgba(255,255,255,0.05);border-radius:5px;overflow:hidden;display:flex;min-width:40px;">'
                        + '<div style="height:100%;width:' + exBarPct.toFixed(1) + '%;background:#ff9f43;border-radius:5px 0 0 5px;transition:width 0.4s ease;" title="独占: ' + r.exclusive + '"></div>'
                        + '<div style="height:100%;width:' + shBarPct.toFixed(1) + '%;background:#06cfbe;border-radius:0 5px 5px 0;transition:width 0.4s ease;" title="共享: ' + r.shared + '"></div>'
                        + '</div>'
                        + '<span style="flex-shrink:0;min-width:32px;text-align:right;font-size:11px;font-weight:600;color:#c6d4df;">' + r.total + '</span>'
                        + '</div>';
                });
                html += '</div>';
                // 图例
                html += '<div style="display:flex;gap:16px;justify-content:center;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);flex-shrink:0;">'
                    + '<span style="display:flex;align-items:center;gap:6px;font-size:11px;color:#94a3b8;"><span style="width:12px;height:12px;border-radius:3px;background:#ff9f43;"></span>独占贡献</span>'
                    + '<span style="display:flex;align-items:center;gap:6px;font-size:11px;color:#94a3b8;"><span style="width:12px;height:12px;border-radius:3px;background:#06cfbe;"></span>共享贡献</span>'
                    + '</div>';
                // 拥有者数量分布移至左侧成员共享贡献下方（优化纵向柱状图）
                // 修复高度不生效问题（改用像素高度）+ 预留最多6人显示位置
                var distLabels = Object.keys(ownerDist).sort(function(a, b) { return parseInt(a) - parseInt(b); });
                if (distLabels.length > 0) {
                    var distMax = 1;
                    distLabels.forEach(function(k) { if (ownerDist[k] > distMax) distMax = ownerDist[k]; });
                    var distTotal = distLabels.reduce(function(sum, k) { return sum + ownerDist[k]; }, 0) || 1;
                    // 固定柱状图区域高度，柱子用像素值确保比例正确
                    // 容器高度需包含数值标签(顶部) + 柱子 + 底部标签，避免最高柱数值溢出遮挡标题
                    var barMaxH = 70; // 最高柱子的像素高度
                    var chartH = barMaxH + 32; // 容器总高度 = 柱子70 + 数值标签14 + 底标签12 + 间距6
                    var maxOwnersSlot = 6; // 最多展示6人拥有
                    html += '<div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.06);flex-shrink:0;">'
                        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-shrink:0;">'
                        + '<div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#c7d5e0;">'
                        + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16V8M12 16V4M17 16v-6"/></svg>'
                        + '拥有者数量分布</div>'
                        + '<span style="font-size:10px;color:#64748b;">共 ' + distTotal + ' 款</span>'
                        + '</div>'
                        + '<div style="display:flex;align-items:flex-end;gap:4px;height:' + chartH + 'px;padding:0 2px;overflow:visible;">';
                    for (var oi = 1; oi <= maxOwnersSlot; oi++) {
                        var ok = String(oi);
                        var cnt = ownerDist[ok] || 0;
                        var barH = cnt > 0 ? Math.max(2, Math.round(cnt / distMax * barMaxH)) : 0;
                        var pct = cnt > 0 ? (cnt / distTotal * 100).toFixed(1) : '0.0';
                        var col = oi === 1 ? '#ff9f43' : (oi >= 3 ? '#2ed573' : '#a78bfa');
                        var opacity = cnt > 0 ? '1' : '0.25';
                        html += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;" title="' + ok + '人拥有: ' + cnt + ' 款 (' + pct + '%)">'
                            + '<span style="font-size:9px;color:' + (cnt > 0 ? col : '#475569') + ';font-weight:600;opacity:' + opacity + ';">' + (cnt > 0 ? cnt : '—') + '</span>'
                            + '<div style="width:70%;max-width:30px;' + (cnt > 0 ? 'min-height:2px;height:' + barH + 'px;background:linear-gradient(180deg,' + col + ' 0%,' + col + '40 100%);border-radius:3px 3px 0 0;box-shadow:0 0 6px ' + col + '30;transition:height 0.4s ease;' : 'height:2px;background:rgba(255,255,255,0.06);border-radius:3px 3px 0 0;') + '"></div>'
                            + '<span style="font-size:9px;color:' + (cnt > 0 ? '#64748b' : '#475569') + ';">' + ok + '人</span>'
                            + '</div>';
                    }
                    // 共有分层计数（3/4/5/6 人各有几款；求和 = 全家共有≥3人）
                    var layerSum = 0, layerHtml = '';
                    for (var ln = 3; ln <= MAX_FAMILY; ln++) {
                        var lc = ownerDist[String(ln)] || 0;
                        layerSum += lc;
                        layerHtml += '<span class="fa-layer-chip" style="display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:5px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);font-size:10px;color:#94a3b8;">' + ln + '人 <b style="color:' + (lc > 0 ? '#c6d4df' : '#475569') + ';">' + lc + '</b></span>';
                    }
                    html += '</div>'
                        + '<div data-fa-layers style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:8px;font-size:10px;color:#64748b;">'
                        + '<span style="margin-right:2px;white-space:nowrap;">全家共有 ≥3人：<b style="color:#a78bfa;">' + layerSum + '</b> 款</span>' + layerHtml + '</div>'
                        + '</div>';
                }
                html += '</div>';

                // ---- 右：共享游戏列表 ----
                // 分页展示，每页12条（避免页面高度内出现滚动条）
                var perPage = 12;
                var totalPages = Math.max(1, Math.ceil(sharedGames.length / perPage));
                if (shareDetailPage > totalPages) shareDetailPage = 1;
                var displayGames = sharedGames.slice((shareDetailPage - 1) * perPage, shareDetailPage * perPage);
                html += '<div style="flex:1 1 380px;min-width:320px;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);display:flex;flex-direction:column;">';
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-shrink:0;">'
                    + '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#c7d5e0;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#54a0ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>'
                    + '共享游戏列表</div>'
                    + '<span style="font-size:10px;color:#54a0ff;background:rgba(84,160,255,0.1);padding:2px 8px;border-radius:8px;font-weight:600;">' + sharedGames.length + '</span>'
                    + '</div>';
                if (displayGames.length > 0) {
                    html += '<div style="flex:1;min-height:0;overflow-y:auto;">';
                    displayGames.forEach(function(g) {
                        // 统一头像栈组件（最多 4 个 + 溢出气泡）
                        var ownerAvatarStack = faAvatarStackHtml(g.owners, {
                            max: 4, size: 16, overlap: 4, ring: '#1b2838',
                            className: 'fa-avatar-stack fa-sd-owner-stack',
                            idMap: idMap
                        });
                        var tagColor = g.ownerCount >= 4 ? '#2ed573' : (g.ownerCount >= 3 ? '#54a0ff' : '#a78bfa');
                        var dateStr = g.time > 0 ? new Date(g.time * 1000).toLocaleDateString('zh-CN') : '';
                        html += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
                            + '<img data-fa-cover="' + g.appid + '" loading="lazy" src="' + FA_COVER_SVG + '" style="width:32px;height:32px;border-radius:5px;flex-shrink:0;object-fit:cover;background:#1b2838;">'
                            + '<div style="flex:1;min-width:0;">'
                            + '<a data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" style="font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;" onmouseover="this.style.color=\'#06cfbe\'" onmouseout="this.style.color=\'#e2e8f0\'">' + faEsc(g.name) + '</a>'
                            + '<div style="font-size:9px;color:#64748b;margin-top:2px;display:flex;align-items:center;gap:4px;">'
                            + '<div style="display:flex;align-items:center;">' + ownerAvatarStack + '</div>'
                            + (dateStr ? '<span>· ' + dateStr + '</span>' : '')
                            + '</div>'
                            + '</div>'
                            + '<span style="font-size:9px;padding:2px 6px;border-radius:3px;background:' + tagColor + '20;color:' + tagColor + ';font-weight:600;flex-shrink:0;">' + g.ownerCount + '人共享</span>'
                            + '</div>';
                    });
                    // 分页按钮（底部居中）
                    if (totalPages > 1) {
                        html += '<div style="display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 0 4px;flex-shrink:0;border-top:1px solid rgba(255,255,255,0.06);">'
                            + '<button id="faSdPrevPage" style="background:rgba(15,23,42,0.6);border:1px solid rgba(6,207,190,0.25);color:#06cfbe;padding:4px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;transition:all 0.2s;' + (shareDetailPage <= 1 ? 'opacity:0.4;cursor:not-allowed;' : '') + '" ' + (shareDetailPage <= 1 ? 'disabled' : '') + '>'
                            + '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:2px;"><polyline points="15 18 9 12 15 6"/></svg>上一页</button>'
                            + '<span style="font-size:11px;color:#94a3b8;font-weight:600;">' + shareDetailPage + ' / ' + totalPages + '</span>'
                            + '<button id="faSdNextPage" style="background:rgba(15,23,42,0.6);border:1px solid rgba(6,207,190,0.25);color:#06cfbe;padding:4px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;transition:all 0.2s;' + (shareDetailPage >= totalPages ? 'opacity:0.4;cursor:not-allowed;' : '') + '" ' + (shareDetailPage >= totalPages ? 'disabled' : '') + '>'
                            + '下一页<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-left:2px;"><polyline points="9 18 15 12 9 6"/></svg></button>'
                            + '</div>';
                    }
                    html += '</div>';
                } else {
                    html += '<div style="text-align:center;font-size:11px;color:#64748b;padding:20px;flex:1;display:flex;align-items:center;justify-content:center;">暂无共享游戏数据</div>';
                }
                html += '</div>';

                html += '</div>';

                overlay.innerHTML = html;

                var backBtn = overlay.querySelector('#faShareDetailBack');
                if (backBtn) backBtn.addEventListener('click', function () {
                    faCloseContribOverlay(panel, overlay, function () { shareDetailPage = 1; });
                });

                faLoadCoversIn(overlay, 'std');
                faLoadZhNamesIn(overlay, 'gi');

                // 分页按钮事件
                var prevPageBtn = overlay.querySelector('#faSdPrevPage');
                var nextPageBtn = overlay.querySelector('#faSdNextPage');
                if (prevPageBtn) {
                    prevPageBtn.addEventListener('click', function() {
                        if (shareDetailPage > 1) {
                            shareDetailPage--;
                            renderShareDetailOverlay();
                        }
                    });
                }
                if (nextPageBtn) {
                    nextPageBtn.addEventListener('click', function() {
                        shareDetailPage++;
                        renderShareDetailOverlay();
                    });
                }
            }

            // ===================== 游玩动态渲染 =====================
            // 游玩数据缓存提升到 window 级，面板关闭后重开可直接复用（10 分钟 TTL），
            // 过期时先渲染旧缓存、再后台静默刷新，避免每次重开面板都全量重新加载
            const PA_CACHE_KEY = '__faPlayActivityCache';
            const PA_CACHE_TTL = 10 * 60 * 1000; // 10 分钟
            if (!window[PA_CACHE_KEY]) window[PA_CACHE_KEY] = { data: null, updatedAt: 0 };
            const paCache = window[PA_CACHE_KEY];
            let playActivityLoading = false;

            // 家庭愿望单缓存（window 级，30 分钟 TTL，与游玩动态同样跨面板复用）
            // TTL 从 30 分钟提升至 8 小时，并新增 GM_setValue 持久化缓存层（跨页面刷新）
            const WL_CACHE_KEY = '__faWishlistCache';
            const WL_CACHE_TTL = 8 * 60 * 60 * 1000; // 30min → 8h（配合 GM_setValue 持久化缓存）
            if (!window[WL_CACHE_KEY]) {
                // 启动时从 GM_setValue 持久化缓存恢复 L1 缓存（跨页面刷新）
                window[WL_CACHE_KEY] = { data: null, updatedAt: 0 };
                var persistentWl = faWlDataLoad();
                if (persistentWl && persistentWl.data && (Date.now() - persistentWl.updatedAt < FA_WL_DATA_TTL)) {
                    window[WL_CACHE_KEY].data = persistentWl.data;
                    window[WL_CACHE_KEY].updatedAt = persistentWl.updatedAt;
                    console.log('[FA] 愿望单持久化缓存恢复成功，更新于', new Date(persistentWl.updatedAt).toLocaleTimeString('zh-CN', { hour12: false }));
                }
            }
            const wlCache = window[WL_CACHE_KEY];
            let wlState = { loading: false, search: '', filter: 'all', page: 1, enriching: false, viewMode: GM_getValue('faWlViewMode', 'list'), subFilter: 0 };

            // 修复：faFmtHours / faEsc / faEscAttr 已从 init() 内提升到脚本顶层（见 IIFE 之前）。
            // 原作用域导致 addBanner 等 IIFE 顶层函数调用时 ReferenceError，因为 addEventListener / 异步回调
            // 触发时 init() 已经返回、闭包被释放。提升到 IIFE 外后，IIFE 内外函数都能访问。
            // 统一加载动画 HTML（参考 steam-friend-manager createLoadingEl）
            function createLoadingHtml(text, size) {
                size = size || 34;
                return '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:50px 20px;gap:12px;color:#8097a8;">'
                    + '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                    + '<span style="font-size:13px;">' + text + '</span></div>';
            }
            // ===================== 价值洞察（v1.71 新增） =====================
            // 参考 html-demo/family-price-value 原型设计，展示家庭库货币价值维度
            // 数据来源：IStoreBrowseService/GetItems（价格）+ IPlayerService/GetOwnedGames（per-game 游玩时长）
            const VI_CACHE_KEY = '__faValueInsightsCache';
            const VI_CACHE_TTL = 24 * 60 * 60 * 1000; // 30分钟 → 24小时（数据变化频率低，价格/游玩时长无需频繁刷新）
            // 缓存状态挂在 window 上（init 可能被重复调用，状态必须共享）；
            //   启动时从 IDB/GM 持久化缓存恢复，跨页面刷新也能"先出 UI 再后台刷新"。
            if (!window[VI_CACHE_KEY]) {
                window[VI_CACHE_KEY] = { priceData: null, playtimeData: null, updatedAt: 0, preheated: false, loading: false, loadStart: 0, updating: false, progress: '' };
                try {
                    var _viPersist = (typeof faViCacheLoad === 'function') ? faViCacheLoad() : null;
                    if (_viPersist && _viPersist.priceData) {
                        window[VI_CACHE_KEY].priceData = _viPersist.priceData;
                        window[VI_CACHE_KEY].playtimeData = _viPersist.playtimeData || null;
                        window[VI_CACHE_KEY].updatedAt = _viPersist.updatedAt || 0;
                        console.log('[FA] 价值洞察持久化缓存已恢复：' + Object.keys(_viPersist.priceData).length + ' 条价格，更新于 ' + new Date(_viPersist.updatedAt || 0).toLocaleString('zh-CN'));
                    }
                } catch (e) { console.warn('[FA] 价值洞察缓存恢复失败:', e); }
                // IDB 异步加载可能晚于面板初始化 —— 就绪后补一次恢复（GM 写失败时的兜底）
                if (!window[VI_CACHE_KEY].priceData) {
                    try {
                        faIDB.loadAll().then(function() {
                            var c = window[VI_CACHE_KEY];
                            if (!c || c.priceData) return;
                            var p = (typeof faViCacheLoad === 'function') ? faViCacheLoad() : null;
                            if (p && p.priceData) {
                                c.priceData = p.priceData;
                                c.playtimeData = p.playtimeData || null;
                                c.updatedAt = p.updatedAt || 0;
                                console.log('[FA] 价值洞察缓存（IDB）延迟恢复：' + Object.keys(p.priceData).length + ' 条价格');
                                try { faViRenderIfNeeded(false); } catch (e2) {}
                            }
                        }).catch(function() {});
                    } catch (e) {}
                }
            }
            const viCache = window[VI_CACHE_KEY];
            let viPreheatTimer = null;
            let viRenderTimer = null; // 渐进渲染节流定时器
            let viPersistTimer = null; // 缓存落盘防抖定时器
            let viLeftoverRunning = false; // 残余 appdetails 后台任务互斥
            let viTrendMode = 'monthly'; // 'monthly' | 'cumulative'
            const VI_LEFTOVER_CAP = 300; // 后台 appdetails 兜底上限（下架/锁区条目价值占比极小）

            function fmtViMoney(v) {
                if (v >= 10000) return (v / 1000).toFixed(1) + 'k';
                return Math.round(v).toString();
            }
            // v2.18b：金额展示统一"最多 2 位小数，多余位数直接舍去（截断，不四舍五入）"
            //   根因：月度档位是按游戏累加出来的浮点数，累加噪声会显示成 888.7399999999999
            function viTrunc2(v) {
                var n = Number(v);
                if (!isFinite(n)) return 0;
                var scaled = n * 100;
                var r = Math.round(scaled);
                // 浮点乘法误差修正（如 1.29*100 = 128.99999999999997、888.74 累加后 = 888.7399999999999）：
                // 距整数不足 1e-6 视为"恰好 2 位小数"，直接取该整数，避免舍去变成 -0.01 的累计偏差
                if (Math.abs(scaled - r) < 1e-6) return r / 100;
                // 其余按"多余小数位舍去"处理
                return (n < 0 ? Math.ceil(scaled) : Math.floor(scaled)) / 100;
            }
            function viFmt2(v) {
                var n = viTrunc2(v);
                if (n === 0) return '0';
                return String(n); // 888.70 → "888.7"，556.00 → "556"，888.7399… → "888.73"
            }
            // 价值洞察 KPI 单行紧凑化——数值 + 一行「标签 · 关键数字」；
            // 完整口径（实付/省幅/人数/时长）收进 title 悬浮，卡高从 ~74px 降到 ~48px。
            function buildViKpiCard(label, value, color, sub, tipSub) {
                var oneLine = tipSub !== undefined;
                var line = label + (sub ? ' · ' + sub : '');
                var tip = label + ((tipSub || sub) ? ' · ' + (tipSub || sub) : '');
                return '<div title="' + faEscAttr(tip) + '" style="background:linear-gradient(135deg,' + color + '20 0%,' + color + '08 100%);border:1px solid ' + color + '30;border-radius:8px;padding:8px 8px 7px;text-align:center;position:relative;overflow:hidden;">'
                    + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,' + color + ',transparent);"></div>'
                    + '<div style="font-size:19px;font-weight:700;color:' + color + ';line-height:1.15;">' + value + '</div>'
                    + (oneLine
                        ? '<div style="font-size:10px;color:#8097a8;line-height:1.35;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + line + '</div>'
                        : '<div style="font-size:10px;color:#8097a8;margin-top:3px;">' + label + '</div>'
                            + (sub ? '<div style="font-size:9px;color:#64748b;margin-top:3px;line-height:1.4;">' + sub + '</div>' : ''))
                    + '</div>';
            }

            // ---- v2.18：持久化 / 渐进渲染 / 兜底渲染 基础设施 ----
            function viHasPrice() {
                var pd = viCache.priceData;
                if (!pd) return false;
                return Object.keys(pd).length > 0;
            }
            function viHasPlaytime() {
                var pt = viCache.playtimeData;
                if (!pt) return false;
                return Object.keys(pt).length > 0;
            }
            // mirrorGm=true 才同步写 GM（大对象的同步序列化会卡住主线程）。分批过程只落 IDB。
            function faViPersistNow(mirrorGm) {
                try { faViCacheSave(viCache.priceData, viCache.playtimeData, viCache.updatedAt, !!mirrorGm); } catch (e) {}
            }
            function faViPersistDebounced() {
                if (viPersistTimer) clearTimeout(viPersistTimer);
                viPersistTimer = setTimeout(function() { viPersistTimer = null; faViPersistNow(false); }, 8000);
            }
            function viValueTabVisible() {
                var el = document.querySelector('#familyAnalysisPanel [data-fa-tab="value"]');
                return !!(el && el.style.display !== 'none');
            }
            // 加载态（带进度文本节点，便于分批更新进度）
            function buildViLoadingHtml(text) {
                return '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:50px 20px;gap:12px;color:#8097a8;">'
                    + '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                    + '<span data-vi-loading-text style="font-size:13px;">' + text + '</span>'
                    + '<span style="font-size:11px;color:#64748b;">已缓存数据会在后台刷新完成后自动替换</span></div>';
            }
            function faViUpdateLoadingProgress(done, total) {
                var pct = Math.round(done / Math.max(1, total) * 100);
                viCache.progress = ' ' + pct + '%'; // v2.18b：供热力图"更新中/加载中"徽标复用
                var el = document.querySelector('#familyAnalysisPanel [data-vi-loading-text]');
                if (!el) return;
                el.textContent = '正在加载家庭库价值数据（价格 + 游玩时长）… ' + done + '/' + total + '（' + pct + '%）';
            }
            // 兜底渲染——只要缓存里有价格就渲染；标签页不可见且从未渲染过时仅写缓存（不占主线程）
            //   transient=true 表示"中间态"渲染（分批刷新中的临时视图），不写入内容 HTML 缓存，避免内存膨胀
            function faViRenderIfNeeded(playtimePending, transient) {
                if (!viHasPrice()) return;
                var w = document.querySelector('#familyAnalysisPanel [data-value-content]');
                if (!w) return;
                if (!viValueTabVisible() && w.getAttribute('data-vi-rendered') !== '1') return;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (members.length === 0) return;
                try {
                    renderValueInsightsContent(w, viCache.priceData, viCache.playtimeData || {}, members, { playtimePending: !!playtimePending, transient: !!transient });
                } catch (e) { console.warn('[FA] 价值洞察渲染失败:', e); }
            }
            // 价格完全失败时的可操作错误态（含重试按钮）
            function faViRenderErrorState() {
                var w = document.querySelector('#familyAnalysisPanel [data-value-content]');
                if (!w) return;
                if (viHasPrice()) return;
                w.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">价格数据加载失败，请检查网络后点击下方"刷新价值数据"重试</div>'
                    + '<div style="text-align:center;"><button class="fa-btn-green" id="btn_refresh_value_err">刷新价值数据</button></div>';
                var errBtn = w.querySelector('#btn_refresh_value_err');
                if (errBtn) errBtn.addEventListener('click', function() { renderValueInsightsTab(true); });
            }
            // 加载过程中只打补丁状态栏。整页重绘最多 4 秒一次，结束时再完整出图。
            function faViPatchLiveStatus(playtimePending) {
                var w = document.querySelector('#familyAnalysisPanel [data-value-content]');
                if (!w || w.getAttribute('data-vi-rendered') !== '1') return false;
                var st = w.querySelector('[data-vi-status]');
                if (st) st.innerHTML = viStatusHtml(playtimePending);
                var badge = w.querySelector('[data-vi-hm-badge]');
                if (badge) {
                    if (viCache.loading && viCache.updatedAt) {
                        badge.style.display = 'inline-flex';
                        badge.textContent = '更新中' + (viCache.progress || '');
                    } else if (!viCache.loading) {
                        badge.style.display = 'none';
                    }
                }
                return true;
            }
            function faViScheduleRender(playtimePending, transient) {
                if (viRenderTimer) return;
                viRenderTimer = setTimeout(function() {
                    viRenderTimer = null;
                    if (!viValueTabVisible()) return;
                    if (transient && viCache.loading && (Date.now() - (viCache._lastFullRender || 0) < 4000)) {
                        if (faViPatchLiveStatus(playtimePending)) return;
                    }
                    faViRenderIfNeeded(playtimePending, transient);
                    viCache._lastFullRender = Date.now();
                }, transient ? 1000 : 0);
            }
            // 残余 appdetails 兜底改为后台任务——不再阻塞主流程（v2.17 是 await，
            //   数百条单请求 + 429 降速串行会让标签页长期停在"加载中"）
            function faViFillLeftoversInBackground() {
                if (viLeftoverRunning) return;
                if (!saves || !saves.familyGameList || !saves.familyGameList.GameList) return;
                var leftovers = saves.familyGameList.GameList.filter(function(aid) {
                    var r = viCache.priceData[aid];
                    if (!r) return true;
                    if (!r.isFree && !r.isComingSoon && !(Number(r.finalPrice) > 0)) return true;
                    return false;
                });
                var skipped = Math.max(0, leftovers.length - VI_LEFTOVER_CAP);
                if (leftovers.length > VI_LEFTOVER_CAP) leftovers = leftovers.slice(0, VI_LEFTOVER_CAP);
                if (leftovers.length === 0) return;
                viLeftoverRunning = true;
                console.log('[FA] 价值洞察：' + leftovers.length + ' 个条目后台 appdetails 兜底（不阻塞渲染，跳过 ' + skipped + ' 个）');
                enrichWishlistMeta(leftovers, null, function(singleNew) {
                    var dirty = false;
                    for (var aid in singleNew) {
                        if (singleNew[aid]) { viCache.priceData[aid] = singleNew[aid]; dirty = true; }
                    }
                    if (dirty) { faViScheduleRender(false, true); faViPersistDebounced(); }
                }).then(function() {
                    viLeftoverRunning = false;
                    faViRenderIfNeeded(false);
                    faViPersistNow(true);
                    console.log('[FA] 价值洞察：后台 appdetails 兜底完成');
                }, function() { viLeftoverRunning = false; });
            }

            // 预热——面板打开后延迟 3s 后台静默拉取价值洞察数据，用户切到标签页时秒开
            // 已有历史缓存时不清空、不显示加载态，纯后台静默刷新
            function preheatValueInsightsData() {
                if (viPreheatTimer) clearTimeout(viPreheatTimer);
                viPreheatTimer = setTimeout(function() {
                    viPreheatTimer = null;
                    // 正在加载则跳过
                    if (viCache.loading) return;
                    // 缓存新鲜（24h 内）则跳过；过期缓存保留视图，后台静默刷新
                    if (viHasPrice() && (Date.now() - (viCache.updatedAt || 0) < VI_CACHE_TTL)) return;
                    var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                    if (members.length === 0) return; // 无令牌也可预热价格（匿名 GetItems）
                    viCache.preheated = !viHasPrice();
                    refreshValueInsightsData(members, true);
                }, 3000);
            }

            // 向「成员洞察 → 成员打分」暴露价值/时长数据补载入口。
            //   时长加权口径需要逐成员时长（playtimeData[aid].members），该数据仅在
            //   价值洞察加载流程里产生；缓存新鲜时预热会直接跳过，这里提供显式补载。
            window.__faRefreshValueInsights = function () {
                var ms = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (ms.length === 0) return false;
                try { refreshValueInsightsData(ms, false, true); return true; } catch (e) {
                    console.warn('[FA] 成员打分补载价值数据失败:', e);
                    return false;
                }
            };

            // DLC 数据预热——面板打开后延迟 2s 后台加载 DLC 数据库 + 应用类型映射
            // 用户查看"我的贡献"时 faIsDlc() 可直接使用缓存数据，无需等待
            var faDlcPreheatTimer = null;
            function preheatDlcData() {
                if (faDlcPreheatTimer) clearTimeout(faDlcPreheatTimer);
                faDlcPreheatTimer = setTimeout(function() {
                    faDlcPreheatTimer = null;
                    // 两源数据均已就绪则跳过
                    if (faDlcDbData && faAppTypeMap) return;
                    var allAppIds = (saves && saves.familyGameList && saves.familyGameList.GameList) ? saves.familyGameList.GameList.slice() : [];
                    if (allAppIds.length === 0) return;
                    // 双源并发：Barter.vg DLC 数据库 + Steam GetItems 应用类型
                    Promise.all([faLoadDlcDatabase(), faEnrichAppTypes(allAppIds)]).then(function() {
                        console.log('[FA] DLC 数据预热完成（双源）');
                        // 若"我的贡献"覆盖层可见则自动刷新以更新 DLC 计数
                        var curPanel = document.getElementById('familyAnalysisPanel');
                        if (curPanel) {
                            var curOverlay = curPanel.querySelector('[data-my-contrib-overlay]');
                            if (curOverlay && curOverlay.style.display !== 'none') {
                                renderMyContributionOverlay();
                            }
                        }
                    }).catch(function(e) { console.warn('[FA] DLC 数据预热失败:', e); });
                }, 2000);
            }

            function renderValueInsightsTab(forceRefresh) {
                var viWrap = panel.querySelector('[data-value-content]');
                if (!viWrap) return;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (members.length === 0) {
                    viWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无家庭成员数据，请先扫描家庭库</div>';
                    return;
                }
                // 有历史缓存时即使令牌不可用也先渲染（价格走匿名 GetItems，不需要令牌）；
                //   完全无缓存且无令牌才提示（游玩时长必须有令牌）
                if (!faHasAuthSource() && !viHasPrice()) {
                    viWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">访问令牌不可用，请在 Steam 商店页面打开此面板</div>';
                    return;
                }
                if (forceRefresh) {
                    viCache.priceData = null; viCache.playtimeData = null; viCache.updatedAt = 0;
                    viCache.preheated = false; viCache.updating = false;
                    viWrap.removeAttribute('data-vi-rendered');
                    viWrap._faBoundSig = '';
                    faRenderedTabs.clear('value');
                    faToast.info('正在刷新价值洞察数据…');
                }
                // 同一面板里签名未变就只补状态、按需后台刷新，不再重跑聚合和 SVG
                if (!forceRefresh && viHasPrice() && viWrap._faBoundSig && viWrap._faBoundSig === _faTabSig('value') && viWrap.querySelector('#btn_refresh_value')) {
                    var viEarlyStale = (Date.now() - (viCache.updatedAt || 0)) >= VI_CACHE_TTL;
                    if (viEarlyStale && !viCache.loading) {
                        viCache.updating = true;
                        faViPatchLiveStatus(!viHasPlaytime() && faHasAuthSource());
                        refreshValueInsightsData(members, true, false);
                    }
                    return;
                }
                // 有历史缓存（含跨 session 持久化缓存）→ 立即渲染旧数据，后台静默刷新；
                //   只有完全无缓存才显示加载态（且带分批进度 + 120s 硬超时兜底，不再无限转圈）
                if (viHasPrice()) {
                    var viCacheStale = (Date.now() - (viCache.updatedAt || 0)) >= VI_CACHE_TTL;
                    // 先置"后台更新中"再渲染，状态栏一次到位（避免同一帧连渲染两次）
                    if (viCacheStale || forceRefresh) viCache.updating = true;
                    renderValueInsightsContent(viWrap, viCache.priceData, viCache.playtimeData || {}, members, { playtimePending: !viHasPlaytime() && faHasAuthSource() });
                    if (!viCacheStale && !forceRefresh) return;
                    refreshValueInsightsData(members, true, !!forceRefresh);
                    return;
                }
                viWrap.innerHTML = buildViLoadingHtml(viCache.preheated ? '价值数据预热中，即将完成…' : '正在加载家庭库价值数据（价格 + 游玩时长）…');
                refreshValueInsightsData(members, false, !!forceRefresh);
            }

            function refreshValueInsightsData(members, isPreheat, force) {
                var now = Date.now();
                if (viCache.loading) {
                    // 正常在飞则忽略重复调用；超时（90s）或用户强制刷新则重启
                    if (!force && (now - (viCache.loadStart || 0)) < 90000) return;
                    console.warn('[FA] 价值洞察：上次加载超时或强制刷新，重新开始');
                    viCache.loading = false;
                }
                var appids = (saves && saves.familyGameList && saves.familyGameList.GameList) ? saves.familyGameList.GameList.slice() : [];
                if (appids.length === 0) return;
                viCache.loading = true;
                viCache.loadStart = now;
                viCache.updating = true;
                viCache.progress = '';
                if (!viCache.priceData) viCache.priceData = {};
                if (!viCache.playtimeData) viCache.playtimeData = {};
                var playtimeReady = viHasPlaytime();
                // 可能命中了持久化缓存，先补一次渲染（首屏不等任何网络）；
                //   已渲染过（刚由 renderValueInsightsTab 构建）则跳过，避免同帧重复构建
                var _viW0 = document.querySelector('#familyAnalysisPanel [data-value-content]');
                if (!_viW0 || _viW0.getAttribute('data-vi-rendered') !== '1') faViRenderIfNeeded(!playtimeReady && faHasAuthSource());

                // Step 1: 价格——GetItems 分批（100/批，3 并发），每批回写缓存并节流渲染（渐进式 UI）
                var pricePromise = faWlEnrichFromStoreBrowse(appids, function(done, total) {
                    faViUpdateLoadingProgress(done, total);
                }, function(batchNew) {
                    var dirty = false;
                    for (var aid in batchNew) {
                        if (batchNew[aid]) { viCache.priceData[aid] = batchNew[aid]; dirty = true; }
                    }
                    if (dirty) {
                        faViScheduleRender(!playtimeReady && faHasAuthSource(), true); // 中间态：不写内容缓存
                        faViPersistDebounced();
                    }
                }).then(function(priceData) {
                    for (var aid in (priceData || {})) {
                        if (priceData[aid]) viCache.priceData[aid] = priceData[aid];
                    }
                    return viCache.priceData;
                });
                // Step 2: 并发获取每个成员的 per-game 游玩时长，聚合为 { appid: { total, recent, members } }
                // 无令牌时跳过（价格走匿名 GetItems 仍可刷新），保留旧游玩时长缓存
                var playtimePromise = faHasAuthSource() ? Promise.all(members.map(function(m) {
                    return faFetchMemberPlaytimeGames(access_token, m.steamid);
                })).then(function(results) {
                    var pm = {};
                    members.forEach(function(m, i) {
                        (results[i] || []).forEach(function(g) {
                            if (!pm[g.appid]) pm[g.appid] = { total: 0, recent: 0, members: {} };
                            pm[g.appid].total += g.playtime;
                            pm[g.appid].recent += g.recent;
                            pm[g.appid].members[m.steamid] = g.playtime;
                        });
                    });
                    return pm;
                }) : Promise.resolve(null);
                var priceSafe = pricePromise.then(function() {
                    faViPersistDebounced();
                    // 残余 appdetails 兜底转为后台任务（不再 await，避免长期"加载中"）
                    try { faViFillLeftoversInBackground(); } catch (e) { console.warn('[FA] 价值洞察兜底任务启动失败:', e); }
                    return true;
                }, function(err) {
                    console.warn('[FA] 价值洞察价格数据加载失败:', err);
                    return false;
                });
                var playtimeSafe = playtimePromise.then(function(pm) {
                    playtimeReady = true;
                    if (!pm) return true; // 无令牌：跳过时长刷新（价格数据仍然可用）
                    // 只覆盖成功返回的条目，失败成员保留旧缓存值（降级展示）
                    for (var aid in pm) viCache.playtimeData[aid] = pm[aid];
                    faViScheduleRender(false, true);
                    faViPersistDebounced();
                    return true;
                }, function(err) {
                    playtimeReady = true;
                    console.warn('[FA] 价值洞察游玩时长加载失败:', err);
                    faViScheduleRender(false, true);
                    return false;
                });
                Promise.all([priceSafe, playtimeSafe]).then(function(results) {
                    viCache.loading = false;
                    viCache.preheated = false;
                    viCache.updating = false;
                    viCache.progress = '';
                    // 只有真拿到价格才记时间戳（否则失败态会被后续判为"缓存新鲜"而不再重试）
                    if (results[0] && viHasPrice()) viCache.updatedAt = Date.now();
                    faViPersistNow(true);
                    faViRenderIfNeeded(false); // 兜底渲染：预热/首次加载完成时若标签页已可见也能立刻出图
                    if (isPreheat) {
                        console.log('[FA] 价值洞察数据后台刷新完成（价格 ' + (viHasPrice() ? '有' : '无') + '，时长 ' + (viHasPlaytime() ? '有' : '无') + '）');
                        // 预热失败且标签页已打开时给出错误态（否则会一直停在"预热中…"）
                        if (!viHasPrice()) faViRenderErrorState();
                        return;
                    }
                    if (viHasPrice()) {
                        faToast.success('价值洞察数据已更新');
                    } else {
                        // 价格完全失败：给出可操作的错误提示（时长数据无价格对照无意义）
                        faViRenderErrorState();
                        faToast.error('价值洞察数据加载失败');
                    }
                });
                // 硬超时兜底——底层请求异常未 settle 时也不会永久卡在"加载中"
                setTimeout(function() {
                    if (!viCache.loading) return;
                    console.warn('[FA] 价值洞察：加载超时，先渲染已获取的数据');
                    viCache.loading = false;
                    viCache.updating = false;
                    viCache.preheated = false;
                    viCache.progress = '';
                    if (viHasPrice()) faViRenderIfNeeded(false);
                    else faViRenderErrorState();
                }, 120000);
            }

            // 价值洞察内容缓存键 — 库存指纹 + 价格数据时间戳 + 长度 + 是否 pending
            // 命中条件:相同库存 + 相同价格数据 → 直接复用 innerHTML,无重算无 DOM 构造
            // 追加 updating 位——后台刷新开始/结束时状态栏文案需要切换
            function _faViCount(obj) {
                return obj ? Object.keys(obj).length : 0;
            }
            function _faViContentCacheKey(priceData, playtimeData, opts) {
                var pCount = _faViCount(priceData);
                var ptCount = _faViCount(playtimeData);
                var pending = !!(opts && opts.playtimePending);
                var updatedAt = (typeof viCache !== 'undefined' && viCache) ? (viCache.updatedAt || 0) : 0;
                var lastup = (typeof saves !== 'undefined' && saves) ? (saves.lastupDateTime || 0) : 0;
                // 不再把 updating 编进键。后台刷新只改状态栏，不让整页 HTML 缓存失效。
                return lastup + '|' + updatedAt + '|' + pCount + '|' + ptCount + '|' + (pending ? '1' : '0');
            }

            // 状态栏文案（后台刷新中 / 时长统计中 / 正常更新时间）
            function viStatusHtml(playtimePending) {
                var spin = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
                var spinPurple = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#a78bfa" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
                if (playtimePending) {
                    return '<span style="display:inline-flex;align-items:center;gap:6px;">' + spinPurple + '价格数据已就绪，游玩时长统计中…</span>';
                }
                if (viCache.updating) {
                    var at = viCache.updatedAt ? new Date(viCache.updatedAt).toLocaleString('zh-CN') : '';
                    return '<span style="display:inline-flex;align-items:center;gap:6px;">' + spin + '后台更新中…'
                        + (at ? '当前显示 ' + at + ' 的数据' : '') + '</span>';
                }
                return '数据更新于 ' + (viCache.updatedAt ? new Date(viCache.updatedAt).toLocaleString('zh-CN') : '-');
            }

            function renderValueInsightsContent(viWrap, priceData, playtimeData, members, opts) {
                // opts.playtimePending=true 时先渲染价格维度内容，游玩时长相关区块显示加载占位，时长到达后自动重渲染
                var playtimePending = !!(opts && opts.playtimePending);
                var gi = saves.familyGameList.GameInfo;
                var gameList = saves.familyGameList.GameList;
                var idMap = saves.familyInfo.steamIdtoName || {};
                var curSym = faCurrency.symbol;
                // 命中缓存(切 tab 不重算 + 跨 session 复用)— 库存/价格数据时间戳一致
                var _viCacheKey = _faViContentCacheKey(priceData, playtimeData, opts);
                var _viCachedHtml = faComputedCache.get('viContent_' + _viCacheKey);
                if (_viCachedHtml) {
                    var tabSig = _faTabSig('value');
                    var already = viWrap.getAttribute('data-fa-render-sig') === tabSig && viWrap.querySelector('#btn_refresh_value');
                    if (!already) {
                        viWrap.innerHTML = _viCachedHtml.html;
                        viWrap.setAttribute('data-fa-render-sig', tabSig);
                    }
                    viWrap.setAttribute('data-vi-rendered', '1');
                    faViPatchLiveStatus(playtimePending);
                    if (viWrap._faBoundSig !== tabSig) {
                        _viRebindValueInsightsEvents(viWrap);
                        viWrap._faBoundSig = tabSig;
                        if (!(opts && opts.transient)) _faSaveTabHtml('value', viWrap);
                    }
                    return;
                }
                var ownerIdxMap = {};
                for (var mi0 = 0; mi0 < members.length; mi0++) ownerIdxMap[String(members[mi0].steamid)] = mi0;
                var nowSec = Date.now() / 1000, D90 = 90 * 86400;
                var totalOriginal = 0, totalActual = 0, totalPlaytimeMin = 0, new90Original = 0;
                var memberStats = {};
                members.forEach(function(m) { memberStats[m.steamid] = { original: 0, actual: 0, games: 0, playtime: 0, discountSum: 0, discountCount: 0 }; });
                var monthlyMap = {};
                var priceTiers = [
                    { name: '免费', min: 0, max: 0.01 },
                    { name: '<' + curSym + '50', min: 0.01, max: 50 },
                    { name: curSym + '50-100', min: 50, max: 100 },
                    { name: curSym + '100-200', min: 100, max: 200 },
                    { name: curSym + '200-500', min: 200, max: 500 },
                    { name: '≥' + curSym + '500', min: 500, max: Infinity }
                ];
                var scatterPoints = [];

                gameList.forEach(function(appid) {
                    var info = gi[appid];
                    if (!info) return;
                    var pr = priceData[appid], pt = playtimeData[appid];
                    var op = 0, fp = 0, dp = 0, isFree = false;
                    if (pr) { op = pr.originalPrice || 0; fp = pr.finalPrice || 0; dp = pr.discountPct || 0; isFree = pr.isFree; }
                    var actualPaid = fp > 0 ? fp : op;
                    if (!isFree && op > 0) { totalOriginal += op; totalActual += actualPaid; }
                    var playtimeMin = pt ? pt.total : 0, recentMin = pt ? pt.recent : 0;
                    totalPlaytimeMin += playtimeMin;
                    if (info.time && (nowSec - info.time) < D90 && !isFree && op > 0) new90Original += op;
                    if (info.owners) {
                        info.owners.forEach(function(sid) {
                            if (memberStats[sid]) {
                                if (!isFree && op > 0) { memberStats[sid].original += op; memberStats[sid].actual += actualPaid; }
                                memberStats[sid].games++;
                                memberStats[sid].playtime += playtimeMin;
                                if (dp > 0) { memberStats[sid].discountSum += dp; memberStats[sid].discountCount++; }
                            }
                        });
                    }
                    if (info.time > 0) {
                        var d = new Date(info.time * 1000);
                        var mk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
                        if (!monthlyMap[mk]) monthlyMap[mk] = { original: 0, actual: 0, count: 0, tiers: [0,0,0,0,0,0], members: {} };
                        monthlyMap[mk].original += op;
                        monthlyMap[mk].actual += actualPaid;
                        monthlyMap[mk].count++;
                        for (var ti = 0; ti < priceTiers.length; ti++) {
                            // v2.18b：累加即截断到 2 位小数，避免浮点噪声累积（888.7399999999999 的根源）
                            if (actualPaid >= priceTiers[ti].min && actualPaid < priceTiers[ti].max) { monthlyMap[mk].tiers[ti] = viTrunc2(monthlyMap[mk].tiers[ti] + actualPaid); break; }
                        }
                        if (info.owners) {
                            info.owners.forEach(function(sid) {
                                if (!monthlyMap[mk].members[sid]) monthlyMap[mk].members[sid] = 0;
                                if (!isFree && op > 0) monthlyMap[mk].members[sid] += op;
                            });
                        }
                    }
                    if (!isFree && op > 0 && playtimeMin > 0) {
                        var po = info.owners && info.owners.length > 0 ? info.owners[0] : '';
                        var oi = ownerIdxMap[String(po)];
                        scatterPoints.push({ name: info.name, price: op, playtime: playtimeMin / 60, recent: recentMin / 60, ownerIdx: oi === undefined ? -1 : oi });
                    }
                });

                var totalSavings = totalOriginal - totalActual;
                var savingsPct = totalOriginal > 0 ? Math.round(totalSavings / totalOriginal * 100) : 0;
                var perCapita = members.length > 0 ? totalOriginal / members.length : 0;
                var totalPlaytimeH = totalPlaytimeMin / 60;
                var costPerHour = totalPlaytimeH > 0 ? totalActual / totalPlaytimeH : 0;
                var monthlySorted = Object.entries(monthlyMap).sort(function(a, b) { return a[0].localeCompare(b[0]); });

                // KPI 卡片行
                var kpiHtml = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px;">'
                    + buildViKpiCard('共享库总价值', curSym + fmtViMoney(totalOriginal), '#06cfbe', '实付 ' + curSym + fmtViMoney(totalActual), '实际支付 ' + curSym + fmtViMoney(totalActual) + '（省 ' + savingsPct + '%）')
                    + buildViKpiCard('人均贡献价值', curSym + fmtViMoney(perCapita), '#54a0ff', members.length + ' 人', '按原价计算，共 ' + members.length + ' 人')
                    + buildViKpiCard('近90天新增价值', curSym + fmtViMoney(new90Original), '#ff9f43', '原价合计', '最近 90 天入库原价合计')
                    + (playtimePending
                        ? buildViKpiCard('平均性价比', '<span style="font-size:15px;">统计中…</span>', '#a78bfa', '时长加载中', '游玩时长加载中，完成后自动更新')
                        : buildViKpiCard('平均性价比', curSym + costPerHour.toFixed(2) + '/h', '#a78bfa', '实付 ÷ 时长', '实际支付 ÷ 总游玩时长'))
                    + '</div>';

                // v2.18d：版式调整 —— 价格档位热力图 + 成员价值贡献 上移到"价格-时长散点图"之前
                //   （顺序：KPI → 热力图 | 成员贡献 → 入库价值趋势（整行） → 价格-时长散点图（整行） → 状态栏）
                //   两张 SVG 图统一为整行同宽卡片 + 840×300 viewBox，缩放比一致，坐标轴字号与卡片标题/图例形成稳定的层级。
                viWrap.innerHTML = kpiHtml
                    + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;align-items:flex-start;">'
                    + '<div class="fa-card" style="flex:1 1 480px;min-width:0;padding:12px 14px;">' + buildViHeatmap(monthlySorted, priceTiers, curSym, {
                        // v2.18b：首次加载（尚无完整价格数据）显示加载态；有历史数据后台刷新则表格照常显示 + 标题"更新中"徽标
                        loading: !!viCache.loading && !viCache.updatedAt,
                        updating: !!viCache.loading && !!viCache.updatedAt,
                        progress: viCache.progress || ''
                    }) + '</div>'
                    + '<div class="fa-card" style="flex:1 1 340px;min-width:300px;padding:12px 14px;">' + buildViMemberContribution(memberStats, members, totalOriginal, idMap, curSym, playtimePending) + '</div>'
                    + '</div>'
                    + '<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-bottom:10px;">'
                    + '<div class="fa-card" style="min-width:0;padding:12px 14px 10px;">' + buildViTrendChart(monthlySorted, members) + '</div>'
                    + '<div class="fa-card" style="min-width:0;padding:12px 14px 10px;">' + buildViScatter(scatterPoints, curSym, playtimePending) + '</div>'
                    + '</div>'
                    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px;">'
                    + '<div data-vi-status style="font-size:12px;color:#8097a8;">' + viStatusHtml(playtimePending) + '</div>'
                    + '<button class="fa-btn-green" id="btn_refresh_value">刷新价值数据</button>'
                    + '</div>';

                // 刷新按钮
                var refreshBtn = viWrap.querySelector('#btn_refresh_value');
                if (refreshBtn) refreshBtn.addEventListener('click', function() { renderValueInsightsTab(true); });
                // 趋势图月度增量/累积价值切换
                var trendToggle = viWrap.querySelector('[data-vi-trend-toggle]');
                if (trendToggle) {
                    trendToggle.querySelectorAll('button').forEach(function(btn) {
                        btn.addEventListener('click', function() {
                            viTrendMode = this.getAttribute('data-mode');
                            trendToggle.querySelectorAll('button').forEach(function(b) {
                                b.classList.remove('active');
                                b.style.background = 'transparent'; b.style.color = '#8097a8';
                            });
                            this.classList.add('active');
                            this.style.background = 'rgba(6,207,190,.2)'; this.style.color = '#06cfbe';
                            var chartWrap = viWrap.querySelector('[data-vi-trend-svg]');
                            if (chartWrap) chartWrap.innerHTML = buildViTrendSvg(monthlySorted, members);
                        });
                    });
                }
                viWrap.setAttribute('data-vi-rendered', '1'); // 标记已渲染（预热时不可见则不渲染）
                // 缓存渲染结果(切 tab / 跨 session 0 ms 命中)
                // 中间态（transient）渲染不入缓存 —— 渐进刷新会产生数十个瞬时视图，避免内存膨胀
                if (!(opts && opts.transient)) {
                    faComputedCache.set('viContent_' + _viCacheKey, { html: viWrap.innerHTML, ts: Date.now() });
                    viWrap._faBoundSig = _faTabSig('value');
                    _faSaveTabHtml('value', viWrap);
                }
            }

            // 价值洞察事件重绑(用于缓存命中时,innerHTML 替换后重新附加事件)
            function _viRebindValueInsightsEvents(viWrap) {
                var refreshBtn = viWrap.querySelector('#btn_refresh_value');
                if (refreshBtn) refreshBtn.addEventListener('click', function() { renderValueInsightsTab(true); });
                // 趋势图月度增量/累积价值切换 — 需要重新计算 monthlySorted(从 saves 重建)
                var trendToggle = viWrap.querySelector('[data-vi-trend-toggle]');
                if (trendToggle) {
                    trendToggle.querySelectorAll('button').forEach(function(btn) {
                        btn.addEventListener('click', function() {
                            viTrendMode = this.getAttribute('data-mode');
                            trendToggle.querySelectorAll('button').forEach(function(b) {
                                b.classList.remove('active');
                                b.style.background = 'transparent'; b.style.color = '#8097a8';
                            });
                            this.classList.add('active');
                            this.style.background = 'rgba(6,207,190,.2)'; this.style.color = '#06cfbe';
                            // 缓存命中时:简化处理 — 直接重新跑一遍 renderValueInsightsContent(无缓存)
                            // 切换模式比较少见,直接重算可接受
                            var viData = (typeof viCache !== 'undefined' && viCache) ? viCache : { priceData: {}, playtimeData: {}, updatedAt: 0 };
                            var members = (saves && saves.familyInfo && saves.familyInfo.family_member) ? saves.familyInfo.family_member : [];
                            if (members.length > 0 && viData.priceData) {
                                // 临时清缓存(避免递归)
                                var k = _faViContentCacheKey(viData.priceData, viData.playtimeData, {});
                                faComputedCache.invalidate('viContent_' + k);
                                renderValueInsightsContent(viWrap, viData.priceData, viData.playtimeData, members, {});
                            }
                        });
                    });
                }
            }

            // ---- 入库价值趋势（SVG 折线图，支持月度增量/累积价值切换）----
            function buildViTrendChart(monthlySorted, members) {
                var toggleHtml = '<div data-vi-trend-toggle style="display:flex;gap:2px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:2px;margin-left:auto;">'
                    + '<button data-mode="monthly" class="active" style="background:rgba(6,207,190,.2);color:#06cfbe;border:none;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:11px;">月度增量</button>'
                    + '<button data-mode="cumulative" style="background:transparent;color:#8097a8;border:none;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:11px;">累积价值</button>'
                    + '</div>';
                var titleHtml = '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#06cfbe" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
                    + '<span>入库价值趋势</span>' + toggleHtml + '</div>';
                return titleHtml + '<div data-vi-trend-svg>' + buildViTrendSvg(monthlySorted, members) + '</div>';
            }
            function buildViTrendSvg(monthlySorted, members) {
                if (monthlySorted.length === 0) return '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无入库时间数据</div>';
                var months = monthlySorted.map(function(x) { return x[0]; });
                var curSym = (typeof faCurrency !== 'undefined' && faCurrency.symbol) || '¥';
                var fmtY = function(v) { return v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v); };
                // 横轴刻度：年份一行 + 月份一行，按实际宽度做密度控制，并避免边缘裁切/重叠
                function buildXLabels() {
                    var yearTicks = [], lastYear = '';
                    months.forEach(function(m, i) {
                        var y = m.split('-')[0];
                        if (y !== lastYear) { yearTicks.push({ i: i, year: y }); lastYear = y; }
                    });
                    var maxYears = Math.max(1, Math.floor(cW / 36)); // 每个年份至少约 36px
                    var yearInterval = Math.max(1, Math.ceil(yearTicks.length / maxYears));
                    var xLabels = '';
                    yearTicks.forEach(function(t, idx) {
                        if (idx % yearInterval !== 0) return;
                        var cx = pL + t.i * step;
                        if (cx < pL + 14) cx = pL + 14;
                        if (cx > svgW - pR - 14) cx = svgW - pR - 14;
                        xLabels += '<text x="' + cx.toFixed(1) + '" y="' + (pT + cH + 17) + '" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="600">' + t.year + '</text>';
                    });
                    var maxMonths = Math.max(1, Math.floor(cW / 46)); // 每个月份至少约 46px
                    var mInterval = Math.max(1, Math.ceil(months.length / maxMonths));
                    months.forEach(function(m, i) {
                        if (i % mInterval !== 0) return;
                        var cx = pL + i * step;
                        xLabels += '<text x="' + cx.toFixed(1) + '" y="' + (pT + cH + 33) + '" text-anchor="middle" fill="#64748b" font-size="10">' + m.split('-')[1] + '月</text>';
                    });
                    return xLabels;
                }

                if (viTrendMode === 'monthly') {
                    // 月度增量：双层柱（原价浅 / 实付深）+ **叠加趋势曲线**（参考手机 CPU 能效曲线样式：
                    //   平滑曲线 + 数据点 + 末端数值标签），柱表示"当月数值"，曲线表示"走势"
                    var vals = monthlySorted.map(function(x) { return x[1].original; });
                    var actVals = monthlySorted.map(function(x) { return x[1].actual; });
                    var maxV = Math.max.apply(null, vals.concat([1]));
                    var svgW = 840, svgH = 300, pL = 54, pR = 62, pT = 14, pB = 52;
                    var cW = svgW - pL - pR, cH = svgH - pT - pB;
                    var step = cW / (months.length > 1 ? months.length - 1 : 1);
                    var grid = '';
                    for (var i = 0; i <= 4; i++) {
                        var v = Math.round(maxV / 4 * i), y = pT + cH - (cH * i / 4);
                        grid += '<line x1="' + pL + '" y1="' + y.toFixed(1) + '" x2="' + (svgW - pR) + '" y2="' + y.toFixed(1) + '" stroke="rgba(148,163,184,.10)"/>';
                        grid += '<text x="' + (pL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="#7f93a6" font-size="10">' + fmtY(v) + '</text>';
                    }
                    var bars = '', barW = Math.min(step * 0.62, 22);
                    var origPts = [], actPts = [];
                    vals.forEach(function(val, i) {
                        var cx = pL + i * step, bh = (val / maxV) * cH, by = pT + cH - bh;
                        var av = actVals[i], ah = (av / maxV) * cH, ay = pT + cH - ah;
                        bars += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="rgba(6,207,190,.35)" rx="2"><title>' + months[i] + ' · 原价 ' + curSym + fmtViMoney(val) + ' / 实付 ' + curSym + fmtViMoney(av) + '</title></rect>';
                        if (av > 0) bars += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + ay.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + ah.toFixed(1) + '" fill="rgba(6,207,190,.9)" rx="2"/>';
                        origPts.push({ x: cx, y: by, v: val });
                        actPts.push({ x: cx, y: ay, v: av });
                    });
                    // Catmull-Rom → 三次贝塞尔：得到参考图那样的平滑曲线
                    var smoothPath = function(pts) {
                        if (!pts || pts.length < 2) return '';
                        var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
                        for (var si = 0; si < pts.length - 1; si++) {
                            var p0 = pts[si - 1] || pts[si], p1 = pts[si], p2 = pts[si + 1], p3 = pts[si + 2] || p2;
                            var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
                            var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
                            d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ',' + p2.y.toFixed(1);
                        }
                        return d;
                    };
                    var showDots = months.length <= 26; // 月份过多时省略数据点，避免糊成一片
                    var curveLayer = function(pts, color, label) {
                        if (!pts.length) return '';
                        var out = '';
                        if (pts.length >= 2) {
                            var d = smoothPath(pts);
                            out += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.1"/>'
                                + '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
                        }
                        if (showDots) {
                            pts.forEach(function(p, pi) {
                                out += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.4" fill="#0f172a" stroke="' + color + '" stroke-width="1.6">'
                                    + '<title>' + months[pi] + ' · ' + label + ' ' + curSym + fmtViMoney(p.v) + '</title></circle>';
                            });
                        }
                        return out;
                    };
                    var curves = curveLayer(origPts, '#54a0ff', '原价趋势') + curveLayer(actPts, '#ff9f43', '实付趋势');
                    // 末端数值标签（参考图风格）；两条线靠太近时错开，避免叠字
                    var oLast = origPts[origPts.length - 1], aLast = actPts[actPts.length - 1];
                    if (oLast && aLast && Math.abs(oLast.y - aLast.y) < 12) aLast = { x: aLast.x, y: aLast.y + 12, v: aLast.v };
                    var endLabels = (oLast ? '<text x="' + (oLast.x + 8).toFixed(1) + '" y="' + (oLast.y + 4).toFixed(1) + '" fill="#54a0ff" font-size="11" font-weight="700">' + fmtViMoney(oLast.v) + '</text>' : '')
                        + (aLast ? '<text x="' + (aLast.x + 8).toFixed(1) + '" y="' + (aLast.y + 4).toFixed(1) + '" fill="#ff9f43" font-size="11" font-weight="700">' + fmtViMoney(aLast.v) + '</text>' : '');
                    var xLabels = buildXLabels();
                    var legendItems = [
                        '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:12px;height:10px;border-radius:2px;background:rgba(6,207,190,.35);display:inline-block"></span>原价</span>',
                        '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8"><span style="width:12px;height:10px;border-radius:2px;background:#06cfbe;display:inline-block"></span>实付</span>',
                        '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#54a0ff"><span style="width:16px;height:2px;border-radius:2px;background:#54a0ff;display:inline-block"></span>原价趋势</span>',
                        '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#ff9f43"><span style="width:16px;height:2px;border-radius:2px;background:#ff9f43;display:inline-block"></span>实付趋势</span>'
                    ];
                    var legendHtml = '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,.12)">' + legendItems.join('') + '</div>';
                    return '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="入库价值趋势（月度增量）" style="width:100%;height:auto;display:block;">' + grid + bars + curves + endLabels + xLabels + '<line x1="' + pL + '" y1="' + (pT + cH) + '" x2="' + (svgW - pR) + '" y2="' + (pT + cH) + '" stroke="rgba(148,163,184,.22)"/></svg>' + legendHtml;
                }

                // 累计模式：原价累计(虚线) + 实付累计(实线+面积) + 节省面积(绿) + 成员价值线
                var cumOrig = [], cumAct = [], cumMembers = {};
                var tO = 0, tA = 0, tM = {};
                members.forEach(function(m) { tM[m.steamid] = 0; cumMembers[m.steamid] = []; });
                monthlySorted.forEach(function(entry) {
                    var d = entry[1];
                    tO += d.original; tA += d.actual;
                    members.forEach(function(m) { tM[m.steamid] += (d.members[m.steamid] || 0); });
                    cumOrig.push(tO); cumAct.push(tA);
                    members.forEach(function(m) { cumMembers[m.steamid].push(tM[m.steamid]); });
                });
                var maxVal = cumOrig[cumOrig.length - 1] || 1;
                var svgW = 840, svgH = 300, pL = 54, pR = 62, pT = 14, pB = 52;
                var cW = svgW - pL - pR, cH = svgH - pT - pB;
                var step = cW / (months.length > 1 ? months.length - 1 : 1);
                var grid = '';
                for (var i = 0; i <= 5; i++) {
                    var v = Math.round(maxVal / 5 * i), y = pT + cH - (cH * i / 5);
                    grid += '<line x1="' + pL + '" y1="' + y.toFixed(1) + '" x2="' + (svgW - pR) + '" y2="' + y.toFixed(1) + '" stroke="rgba(148,163,184,.10)"/>';
                    grid += '<text x="' + (pL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="#7f93a6" font-size="10">' + fmtY(v) + '</text>';
                }
                var origXY = cumOrig.map(function(val, i) { return { x: pL + i * step, y: pT + cH - (val / maxVal) * cH, v: val }; });
                var actXY = cumAct.map(function(val, i) { return { x: pL + i * step, y: pT + cH - (val / maxVal) * cH, v: val }; });
                var origPts = origXY.map(function(p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); });
                var actPts = actXY.map(function(p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); });
                // 节省面积：原价线正向 + 实付线逆向闭合
                var savePoly = origPts.slice();
                for (var j = cumAct.length - 1; j >= 0; j--) savePoly.push(actPts[j]);
                var saveArea = '<polygon points="' + savePoly.join(' ') + '" fill="rgba(46,213,115,.12)"><title>累计节省 ' + curSym + fmtViMoney(tO - tA) + '</title></polygon>';
                // 实付面积
                var actArea = '<polygon points="' + pL + ',' + (pT + cH) + ' ' + actPts.join(' ') + ' ' + (pL + (months.length - 1) * step).toFixed(1) + ',' + (pT + cH) + '" fill="rgba(6,207,190,.08)"/>';
                var actLine = '<polyline points="' + actPts.join(' ') + '" fill="none" stroke="#06cfbe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
                var origLine = '<polyline points="' + origPts.join(' ') + '" fill="none" stroke="#8a9ba8" stroke-width="1.5" stroke-dasharray="6 3" opacity=".7"/>';
                var memLines = '';
                members.forEach(function(m, mi) {
                    var c = growthColors[mi % growthColors.length];
                    var pts = cumMembers[m.steamid].map(function(val, i) { return (pL + i * step).toFixed(1) + ',' + (pT + cH - (val / maxVal) * cH).toFixed(1); }).join(' ');
                    memLines += '<polyline points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".65"/>';
                });
                var xLabels = buildXLabels();
                // v2.18d：与月度视图统一样式 —— 数据点 + 末端数值标签（参考能效曲线图）
                var cumDots = '';
                if (months.length <= 26) {
                    origXY.forEach(function(p, i) { cumDots += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.2" fill="#0f172a" stroke="#8a9ba8" stroke-width="1.4"><title>' + months[i] + ' · 原价累计 ' + curSym + fmtViMoney(p.v) + '</title></circle>'; });
                    actXY.forEach(function(p, i) { cumDots += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.4" fill="#0f172a" stroke="#06cfbe" stroke-width="1.6"><title>' + months[i] + ' · 实付累计 ' + curSym + fmtViMoney(p.v) + '</title></circle>'; });
                }
                var oEnd = origXY[origXY.length - 1], aEnd = actXY[actXY.length - 1];
                if (oEnd && aEnd && Math.abs(oEnd.y - aEnd.y) < 12) oEnd = { x: oEnd.x, y: oEnd.y - 12, v: oEnd.v };
                var cumEndLabels = (oEnd ? '<text x="' + (oEnd.x + 8).toFixed(1) + '" y="' + (oEnd.y + 4).toFixed(1) + '" fill="#94a3b8" font-size="11" font-weight="700">' + fmtViMoney(oEnd.v) + '</text>' : '')
                    + (aEnd ? '<text x="' + (aEnd.x + 8).toFixed(1) + '" y="' + (aEnd.y + 4).toFixed(1) + '" fill="#06cfbe" font-size="11" font-weight="700">' + fmtViMoney(aEnd.v) + '</text>' : '');
                var legendItems = [
                    '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#8a9ba8"><span style="width:18px;height:1.5px;border-top:1.5px dashed #8a9ba8;display:inline-block"></span>原价累计</span>',
                    '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#06cfbe"><span style="width:12px;height:2px;border-radius:2px;background:#06cfbe;display:inline-block"></span>实付累计</span>',
                    '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#2ed573"><span style="width:12px;height:10px;border-radius:2px;background:rgba(46,213,115,.25);display:inline-block"></span>节省</span>'
                ];
                members.forEach(function(m, mi) {
                    var c = growthColors[mi % growthColors.length];
                    legendItems.push('<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;"><span style="width:12px;height:2px;border-radius:2px;background:' + c + ';display:inline-block;opacity:.8;"></span>' + faEsc(m.userName || m.steamid) + '</span>');
                });
                var legendHtml = '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,.12)">' + legendItems.join('') + '</div>';
                return '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="入库价值趋势（累积价值）" style="width:100%;height:auto;display:block;">' + grid + saveArea + actArea + actLine + origLine + memLines + cumDots + cumEndLabels + xLabels + '<line x1="' + pL + '" y1="' + (pT + cH) + '" x2="' + (svgW - pR) + '" y2="' + (pT + cH) + '" stroke="rgba(148,163,184,.22)"/></svg>' + legendHtml;
            }

            // ---- 价格-时长散点图（X 对数刻度，Y 游玩时长，气泡=近两周，红框=踩雷区）----
            // pending=true 时显示时长加载占位（价格先行渲染阶段）
            function buildViScatter(points, curSym, pending) {
                var baseTitle = '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;min-height:22px;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#54a0ff" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="14" cy="14" r="1.5"/></svg>'
                    + '<span>价格-时长散点图</span>';
                if (pending) {
                    return baseTitle + '</div><div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:42px 20px;gap:10px;color:#8097a8;font-size:13px;">'
                        + '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#54a0ff" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                        + '<span>游玩时长统计中，完成后自动绘制…</span></div>';
                }
                if (points.length === 0) return baseTitle + '</div><div style="text-align:center;padding:30px 20px;color:#8097a8;font-size:13px;">暂无价格+游玩时长数据</div>';
                var scatterTotal = points.length;
                var sortedPt = points.map(function(d) { return d.playtime; }).sort(function(a, b) { return a - b; });
                var thinned = faThinScatterPoints(points, 320);
                points = thinned.points;
                // 自适应 Y 轴上限：取全量游玩时长 90 分位后上浮 15% 再取整到 50 的倍数，避免上方大面积空白
                var p90 = sortedPt.length > 0 ? sortedPt[Math.floor(sortedPt.length * 0.9)] : 50;
                var yMax = Math.max(50, Math.ceil((p90 * 1.15) / 50) * 50);
                if (yMax > 400) yMax = 400;
                // 与入库价值趋势同宽同高（840×300），保证两张图坐标轴字号在页面上完全一致
                var svgW = 840, svgH = 300, pL = 52, pR = 22, pT = 14, pB = 44;
                var cW = svgW - pL - pR, cH = svgH - pT - pB;
                var xMin = 0.5, xMax = 400;
                function p2x(p) { if (p <= 0) p = 0.5; return pL + (Math.log10(p) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * cW; }
                function t2y(t) { return pT + cH - (Math.min(t, yMax) / yMax) * cH; }
                function r2r(r) { return 2.8 + Math.min(r / 80, 1) * 5.2; }
                var grid = '';
                var yStep = yMax / 5;
                for (var yi = 0; yi <= 5; yi++) {
                    var vv = Math.round(yStep * yi), yy = pT + cH - (vv / yMax) * cH;
                    grid += '<line x1="' + pL + '" y1="' + yy.toFixed(1) + '" x2="' + (svgW - pR) + '" y2="' + yy.toFixed(1) + '" stroke="rgba(148,163,184,.10)"/>';
                    grid += '<text x="' + (pL - 10) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" fill="#7f93a6" font-size="10">' + vv + 'h</text>';
                }
                [1, 5, 10, 50, 100, 200, 400].forEach(function(v) {
                    var x = p2x(v); if (x < pL || x > svgW - pR) return;
                    grid += '<line x1="' + x.toFixed(1) + '" y1="' + pT + '" x2="' + x.toFixed(1) + '" y2="' + (pT + cH) + '" stroke="rgba(148,163,184,.06)"/>';
                    grid += '<text x="' + x.toFixed(1) + '" y="' + (pT + cH + 19) + '" text-anchor="middle" fill="#7f93a6" font-size="10">' + curSym + v + '</text>';
                });
                // 踩雷警戒区（¥100+ 且 <10h）
                var rx = p2x(100), ry = t2y(10);
                var zone = '<rect x="' + rx.toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + (svgW - pR - rx).toFixed(1) + '" height="' + (pT + cH - ry).toFixed(1) + '" fill="rgba(255,107,107,.06)" stroke="rgba(255,107,107,.2)" stroke-dasharray="4 3" rx="4"/>';
                zone += '<line x1="' + rx.toFixed(1) + '" y1="' + pT + '" x2="' + rx.toFixed(1) + '" y2="' + (pT + cH) + '" stroke="rgba(255,107,107,.2)" stroke-dasharray="4 3"/>';
                zone += '<line x1="' + pL + '" y1="' + ry.toFixed(1) + '" x2="' + (svgW - pR) + '" y2="' + ry.toFixed(1) + '" stroke="rgba(255,107,107,.2)" stroke-dasharray="4 3"/>';
                zone += '<text x="' + (rx + 8).toFixed(1) + '" y="' + (ry + 15).toFixed(1) + '" fill="#f87171" font-size="10" font-weight="600" opacity=".8">踩雷区</text>';
                var dots = '';
                points.forEach(function(d) {
                    var x = p2x(d.price), y = t2y(d.playtime), r = r2r(d.recent);
                    var c = d.ownerIdx >= 0 ? growthColors[d.ownerIdx % growthColors.length] : '#64748b';
                    var isRegret = d.price >= 100 && d.playtime < 10;
                    dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + c + '" fill-opacity="' + (isRegret ? 0.7 : 0.45) + '" stroke="' + (isRegret ? '#ff6b6b' : c) + '" stroke-width="' + (isRegret ? 1.5 : 0.5) + '" opacity="' + (isRegret ? 1 : 0.8) + '"><title>' + faEsc(d.name) + ' | ' + curSym + viFmt2(d.price) + ' | ' + d.playtime.toFixed(1) + 'h | 近两周 ' + d.recent.toFixed(1) + 'h</title></circle>';
                });
                var sampleChip = '<span style="margin-left:auto;font-size:10px;color:#94a3b8;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:999px;padding:2px 8px;white-space:nowrap;">'
                    + (thinned.sampled ? ('展示 ' + points.length + '/' + scatterTotal + ' 款') : ('共 ' + scatterTotal + ' 款')) + '</span>';
                var titleHtml = baseTitle + sampleChip + '</div>';
                var svg = '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="价格-时长散点图" style="width:100%;height:auto;display:block;">' + grid + zone + dots
                    + '<line x1="' + pL + '" y1="' + (pT + cH) + '" x2="' + (svgW - pR) + '" y2="' + (pT + cH) + '" stroke="rgba(148,163,184,.22)"/>'
                    + '<line x1="' + pL + '" y1="' + pT + '" x2="' + pL + '" y2="' + (pT + cH) + '" stroke="rgba(148,163,184,.22)"/></svg>';
                var desc = '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin-top:6px;padding-top:8px;border-top:1px solid rgba(148,163,184,.12);font-size:10px;color:#64748b;line-height:1.5;">'
                    + '<span>X 轴：价格（对数刻度） · Y 轴：总游玩时长 · 气泡大小：近两周时长' + (thinned.sampled ? ' · 优先保留高时长与踩雷区样本' : '') + '</span>'
                    + '<span style="display:inline-flex;align-items:center;gap:4px;color:#f87171;flex-shrink:0;"><span style="width:8px;height:8px;border-radius:2px;border:1px solid rgba(255,107,107,.55);background:rgba(255,107,107,.12);display:inline-block;"></span>踩雷区（' + curSym + '100+ 且 &lt;10h）</span>'
                    + '</div>';
                return titleHtml + svg + desc;
            }

            // ---- 价格档位热力图（月份 × 价格档位矩阵，近6个月）----
            // v2.18b：① 新增加载态（首次无历史缓存时显示"价格档位统计中…"，后台刷新时标题挂"更新中"徽标）；
            //         ② 数值展示统一最多 2 位小数（截断），修复 888.7399999999999 这类浮点噪声
            function buildViHeatmap(monthlySorted, priceTiers, curSym, opts) {
                var loading = !!(opts && opts.loading);
                var updating = !!(opts && opts.updating);
                var progress = (opts && opts.progress) ? String(opts.progress) : '';
                var badgeHtml = '<span data-vi-hm-badge style="display:' + (updating ? 'inline-flex' : 'none') + ';align-items:center;gap:4px;font-size:10px;font-weight:500;color:#ff9f43;background:rgba(255,159,67,.1);border:1px solid rgba(255,159,67,.3);border-radius:4px;padding:1px 6px;">'
                    + (updating ? ('更新中' + progress) : '') + '</span>';
                var titleHtml = '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#ff9f43" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
                    + '<span>价格档位热力图（近 6 个月）</span>' + badgeHtml + '</div>';
                // 加载态：还没有任何完整价格数据（首次加载 / 强制刷新）→ 出占位而不是半成品数字
                if (loading) {
                    return titleHtml + '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:46px 20px;gap:10px;color:#8097a8;font-size:13px;">'
                        + '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#ff9f43" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                        + '<span>价格档位统计中' + progress + '，完成后自动生成…</span>'
                        + '<span style="font-size:11px;color:#64748b;">按月份 × 价格档位统计实际支付金额</span></div>';
                }
                if (monthlySorted.length === 0) return titleHtml + '<div style="text-align:center;padding:30px 20px;color:#8097a8;font-size:13px;">暂无入库时间数据</div>';
                var recentMonths = monthlySorted.slice(-6);
                var maxVal = 1;
                recentMonths.forEach(function(entry) { entry[1].tiers.forEach(function(v) { if (v > maxVal) maxVal = v; }); });
                function hColor(v) {
                    if (v === 0) return 'rgba(255,255,255,.02)';
                    var t = v / maxVal;
                    if (t < 0.25) return 'rgba(84,160,255,' + (0.1 + t * 1.2).toFixed(2) + ')';
                    if (t < 0.5) return 'rgba(6,207,190,' + (0.15 + t * 0.8).toFixed(2) + ')';
                    if (t < 0.75) return 'rgba(255,159,67,' + (0.2 + t * 0.7).toFixed(2) + ')';
                    return 'rgba(255,107,107,' + (0.25 + t * 0.6).toFixed(2) + ')';
                }
                // 最多 2 位小数（截断）：888.7399999999999 → 888.74；586.789 → 586.78；1888 → 1.8k
                function fmtV(v) {
                    var n = viTrunc2(v);
                    if (n <= 0) return '-';
                    if (n >= 1000) return (Math.floor(n / 100) / 10) + 'k';
                    return String(n);
                }
                var html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:separate;border-spacing:3px;font-size:11px;"><thead><tr><th></th>';
                priceTiers.forEach(function(t) { html += '<th style="text-align:center;color:#64748b;font-size:10px;font-weight:500;padding:4px 2px;white-space:nowrap;">' + t.name + '</th>'; });
                html += '</tr></thead><tbody>';
                recentMonths.forEach(function(entry) {
                    var mk = entry[0], parts = mk.split('-');
                    html += '<tr><td style="text-align:right;color:#94a3b8;font-size:10px;font-weight:500;padding:4px;">' + parts[0] + '-' + parts[1] + '</td>';
                    entry[1].tiers.forEach(function(v) {
                        var shown = fmtV(v);
                        html += '<td style="text-align:center;padding:8px 4px;border-radius:4px;font-weight:600;font-variant-numeric:tabular-nums;background:' + hColor(v) + ';color:' + (v === 0 ? '#475569' : (viTrunc2(v) >= 1000 ? '#fff' : '#c6d4df')) + ';" title="' + mk + ' · ' + curSym + shown + '">' + shown + '</td>';
                    });
                    html += '</tr>';
                });
                html += '</tbody></table></div>';
                return titleHtml + html;
            }

            // ---- 成员价值贡献（头像 + 价值/游戏/均时/折扣 + 贡献占比条）----
            // pending=true 时"均时"列显示统计占位（时长数据未就绪）
            function buildViMemberContribution(memberStats, members, totalOriginal, idMap, curSym, pending) {
                var titleHtml = '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:10px;display:flex;align-items:center;gap:6px;">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M19 9a5 5 0 0 0-9-3"/><circle cx="9" cy="14" r="1.5" fill="#a78bfa"/></svg>'
                    + '<span>成员价值贡献</span></div>';
                // 成员视角持有明细（独占 / 共有 / 最近入库），GameInfo 一次遍历收齐，避免逐行重扫
                var viGameInfo = (saves && saves.familyGameList && saves.familyGameList.GameInfo) || {};
                var ownDetail = {};
                members.forEach(function (mm) { ownDetail[String(mm.steamid)] = faMemberOwnDetail(viGameInfo, mm.steamid); });
                var html = '';
                members.forEach(function(m, mi) {
                    var s = memberStats[m.steamid] || { original: 0, actual: 0, games: 0, playtime: 0, discountSum: 0, discountCount: 0 };
                    var c = growthColors[mi % growthColors.length];
                    var pct = totalOriginal > 0 ? (s.original / totalOriginal * 100).toFixed(1) : '0.0';
                    var avgDisc = s.discountCount > 0 ? Math.round(s.discountSum / s.discountCount) : 0;
                    var cph = s.playtime > 0 ? (s.actual / (s.playtime / 60)).toFixed(2) : '-';
                    var name = m.userName || idMap[m.steamid] || ('ID:' + String(m.steamid).slice(-4));
                    var ch = faEsc(name.charAt(0).toUpperCase());
                    var od = ownDetail[String(m.steamid)] || { exclusive: 0, shared: 0, total: 0, latestTime: 0 };
                    var lastAcq = od.latestTime > 0 ? new Date(od.latestTime * 1000).toLocaleDateString('zh-CN') : '—';
                    html += '<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.08);border-radius:8px;margin-bottom:8px;transition:border-color .2s,background .2s;" onmouseover="this.style.borderColor=\'rgba(6,207,190,.35)\';this.style.background=\'rgba(6,207,190,.04)\'" onmouseout="this.style.borderColor=\'rgba(255,255,255,.08)\';this.style.background=\'rgba(255,255,255,.02)\'">'
                        + '<span style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:' + c + ';color:#fff;font-size:13px;font-weight:700;flex-shrink:0;">' + ch + '</span>'
                        + '<div style="flex:1;min-width:0;">'
                        + '<div style="font-size:13px;font-weight:600;color:#c6d4df;">' + faEsc(name) + '</div>'
                        + '<div style="display:flex;gap:10px;margin-top:3px;font-size:10px;color:#8097a8;flex-wrap:wrap;">'
                        + '<span>游戏 <b style="color:#c6d4df;">' + s.games + '</b></span>'
                        + '<span>价值 <b style="color:#c6d4df;">' + curSym + fmtViMoney(s.original) + '</b></span>'
                        + '<span>均时 <b style="color:#c6d4df;">' + (pending ? '…' : curSym + cph + '/h') + '</b></span>'
                        + '<span>折扣 <b style="color:#c6d4df;">' + avgDisc + '%</b></span>'
                        + '<span title="仅该成员拥有的游戏数">独占 <b style="color:#ff9f43;">' + od.exclusive + '</b></span>'
                        + '<span title="与其他成员共同拥有的游戏数">共有 <b style="color:#06cfbe;">' + od.shared + '</b></span>'
                        + '<span title="该成员名下最近一款游戏的入库时间（非首次购买时间）">最近入库 <b style="color:#c6d4df;">' + lastAcq + '</b></span>'
                        + '</div></div>'
                        + '<div style="width:80px;height:6px;background:rgba(255,255,255,.06);border-radius:3px;overflow:hidden;flex-shrink:0;"><div style="height:100%;width:' + pct + '%;background:' + c + ';border-radius:3px;transition:width .4s;"></div></div>'
                        + '<span style="font-size:12px;font-weight:700;color:' + c + ';flex-shrink:0;min-width:40px;text-align:right;">' + pct + '%</span>'
                        + '</div>';
                });
                return titleHtml + html;
            }

            // 成员头像 HTML（游玩动态用）——优先真实头像（familyInfo.steamIdtoAvatar /
            // family_member.avatar，来自 GetPlayerLinkDetails public_data.avatar），无头像时回退首字色块。
            // 真实头像 <img> 覆盖在首字色块之上，加载失败时移除自身让首字兜底显示（避免破图）。
            function faMemberAvatarHtml(sid, name, avatarUrl, size, extra) {
                // API Key 抓到的头像走持久缓存，调用方没传 avatarUrl 时也能命中
                avatarUrl = avatarUrl || faAvatarUrlForSid(sid);
                var s = String(name || '?');
                var ch = faEsc(s.charAt(0).toUpperCase());
                var bg = faNameAvatarColor(s);
                var fs = Math.max(9, Math.floor(size * 0.5));
                var base = 'position:relative;display:inline-flex;align-items:center;justify-content:center;width:'
                    + size + 'px;height:' + size + 'px;border-radius:50%;background:' + bg
                    + ';color:#fff;font-size:' + fs + 'px;font-weight:700;flex-shrink:0;overflow:hidden;' + (extra || '');
                if (!avatarUrl) return '<span style="' + base + '">' + ch + '</span>';
                return '<span style="' + base + '">' + ch
                    + '<img src="' + faEscAttr(avatarUrl) + '" alt="" loading="lazy" decoding="async"'
                    + ' style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;"'
                    + ' onerror="this.remove()">'
                    + '</span>';
            }

            function renderPlayActivityTab(forceRefresh) {
                var paWrap = panel.querySelector('[data-playactivity-content]');
                if (!paWrap) return;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (members.length === 0) {
                    paWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无家庭成员数据，请先扫描家庭库</div>';
                    return;
                }
                if (!faHasAuthSource()) {
                    paWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">访问令牌不可用，请在 Steam 商店页面打开此面板</div>';
                    return;
                }
                // 手动点击"刷新动态"：清空缓存，走全量加载
                if (forceRefresh) { paCache.data = null; paCache.updatedAt = 0; faToast.info('正在刷新游玩动态…'); }
                var hasCache = paCache.data && Object.keys(paCache.data).length > 0;
                if (hasCache) {
                    // 先渲染缓存内容，重开面板秒开
                    renderPlayActivityContent(paWrap, paCache.data, members);
                    // 缓存新鲜则直接返回，不发任何请求
                    if (Date.now() - paCache.updatedAt < PA_CACHE_TTL) return;
                    // 缓存过期：后台静默刷新，完成后自动更新界面
                    refreshPlayActivityData(members);
                    return;
                }
                // 无缓存：显示加载动画并全量加载
                paWrap.innerHTML = createLoadingHtml('正在加载家庭成员游玩动态与总时长…');
                refreshPlayActivityData(members);
            }
            // 拉取全部成员的游玩数据并写入缓存；完成后仅在面板仍打开时刷新界面
            function refreshPlayActivityData(members) {
                if (playActivityLoading) return;
                playActivityLoading = true;
                Promise.all(members.map(function(m) { return fetchMemberRecentlyPlayed(access_token, m.steamid); })).then(function(results) {
                    // 同时获取每个成员的完整总游玩时长（GetOwnedGames）
                    return Promise.all(members.map(function(m) { return fetchMemberOwnedGamesTotal(access_token, m.steamid); })).then(function(totalResults) {
                        playActivityLoading = false;
                        var data = {};
                        members.forEach(function(m, i) {
                            data[m.steamid] = {
                                steamid: m.steamid,
                                memberName: m.userName || (saves.familyInfo.steamIdtoName ? saves.familyInfo.steamIdtoName[m.steamid] : '') || ('ID:' + String(m.steamid).slice(-4)),
                                result: results[i],
                                ownedTotal: totalResults[i] ? totalResults[i].totalMinutes : -1,
                                ownedGameCount: totalResults[i] ? totalResults[i].gameCount : 0
                            };
                        });
                        paCache.data = data;
                        paCache.updatedAt = Date.now();
                        // 后台静默刷新场景下面板可能已被关闭，避免写入已移除的 DOM
                        var currentPanel = document.getElementById('familyAnalysisPanel');
                        if (!currentPanel) return;
                        var currentWrap = currentPanel.querySelector('[data-playactivity-content]');
                        if (currentWrap) renderPlayActivityContent(currentWrap, paCache.data, members);
                        faToast.success('游玩动态已更新');
                    });
                }).catch(function(err) {
                    playActivityLoading = false;
                    console.warn('[FA] 游玩动态刷新失败:', err);
                    faToast.error('游玩动态刷新失败');
                });
            }
            function renderPlayActivityContent(paWrap, data, members) {
                // 统一使用家庭库贡献数（GameInfo.owners 统计），与贡献分布/雷达图等标签页保持一致
                // 不再使用 GetOwnedGames 的个人游戏总数，避免不同标签页统计逻辑不一致
                var libContribution = {};
                members.forEach(function(m) { libContribution[m.steamid] = 0; });
                var _gameInfo = saves.familyGameList.GameInfo;
                for (var _aid in _gameInfo) {
                    var _owners = _gameInfo[_aid].owners;
                    if (_owners) {
                        for (var _oi = 0; _oi < _owners.length; _oi++) {
                            if (libContribution[_owners[_oi]] !== undefined) libContribution[_owners[_oi]]++;
                        }
                    }
                }
                var stats = members.map(function(m, i) {
                    var d = data[m.steamid];
                    var games = (d && d.result && d.result.games) ? d.result.games : [];
                    var recent = 0, recentTotal = 0;
                    games.forEach(function(g) { recent += (g.playtime_2weeks || 0); recentTotal += (g.playtime_forever || 0); });
                    // 使用 GetOwnedGames 获取的真实总游玩时长（含所有拥有游戏），而非仅最近2周游玩的游戏
                    var trueTotal = (d && d.ownedTotal !== undefined && d.ownedTotal >= 0) ? d.ownedTotal : recentTotal;
                    return {
                        steamid: m.steamid,
                        name: d ? d.memberName : (m.userName || 'ID:' + String(m.steamid).slice(-4)),
                        avatar: m.avatar || ((saves.familyInfo.steamIdtoAvatar) ? saves.familyInfo.steamIdtoAvatar[m.steamid] : '') || '',
                        recent: recent, total: trueTotal, recentTotal: recentTotal, games: games,
                        libCount: libContribution[m.steamid] || 0, // 家庭库贡献数
                        personalCount: d ? d.ownedGameCount : 0,   // 个人拥有游戏数（保留用于 tooltip）
                        count: (d && d.result) ? d.result.total_count : games.length,
                        color: growthColors[i % growthColors.length]
                    };
                });
                var maxRecent = 1, maxTotal = 1, sumRecent = 0, sumTotal = 0;
                stats.forEach(function(s) {
                    if (s.recent > maxRecent) maxRecent = s.recent;
                    if (s.total > maxTotal) maxTotal = s.total;
                    sumRecent += s.recent; sumTotal += s.total;
                });
                // 找出最活跃成员
                var mostActive = stats.slice().sort(function(a, b) { return b.recent - a.recent; })[0];
                var avgRecent = stats.length > 0 ? sumRecent / stats.length : 0;

                // 展示缓存更新时间，便于感知数据新鲜度
                var paUpdatedText = paCache.updatedAt ? new Date(paCache.updatedAt).toLocaleTimeString('zh-CN', { hour12: false }) : '未知';
                var html = '';

                // ===== 置顶 KPI 仪表盘 =====
                html += '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px;">';
                // 总游玩时长（v2.36.6：单行——数值 + 标签；口径进 title）
                html += '<div title="家庭总游玩时长 · 全体成员累计" style="background:linear-gradient(135deg,#06cfbe18 0%,#06cfbe06 100%);border:1px solid #06cfbe25;border-radius:10px;padding:8px 6px 7px;text-align:center;position:relative;overflow:hidden;">'
                    + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#06cfbe,transparent);"></div>'
                    + '<div style="font-size:22px;font-weight:800;color:#06cfbe;line-height:1.1;letter-spacing:-0.5px;">' + faFmtHours(sumTotal) + '</div>'
                    + '<div style="font-size:10px;color:#8097a8;margin-top:3px;">家庭总游玩时长</div>'
                    + '</div>';
                // 近2周游玩时长
                html += '<div title="近2周游玩时长 · 全体成员合计" style="background:linear-gradient(135deg,#fbbf2418 0%,#fbbf2406 100%);border:1px solid #fbbf2425;border-radius:10px;padding:8px 6px 7px;text-align:center;position:relative;overflow:hidden;">'
                    + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#fbbf24,transparent);"></div>'
                    + '<div style="font-size:22px;font-weight:800;color:#fbbf24;line-height:1.1;letter-spacing:-0.5px;">' + faFmtHours(sumRecent) + '</div>'
                    + '<div style="font-size:10px;color:#8097a8;margin-top:3px;">近2周游玩时长</div>'
                    + '</div>';
                // 人均近2周
                html += '<div title="人均近2周 · 全体成员平均" style="background:linear-gradient(135deg,#54a0ff18 0%,#54a0ff06 100%);border:1px solid #54a0ff25;border-radius:10px;padding:8px 6px 7px;text-align:center;position:relative;overflow:hidden;">'
                    + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#54a0ff,transparent);"></div>'
                    + '<div style="font-size:22px;font-weight:800;color:#54a0ff;line-height:1.1;letter-spacing:-0.5px;">' + faFmtHours(avgRecent) + '</div>'
                    + '<div style="font-size:10px;color:#8097a8;margin-top:3px;">人均近2周</div>'
                    + '</div>';
                // 最活跃成员
                var maColor = mostActive ? mostActive.color : '#2ed573';
                var maTip = '近2周最活跃' + (mostActive ? ' · ' + faFmtHours(mostActive.recent) : '');
                html += '<div title="' + faEscAttr(maTip) + '" style="background:linear-gradient(135deg,' + maColor + '18 0%,' + maColor + '06 100%);border:1px solid ' + maColor + '25;border-radius:10px;padding:8px 6px 7px;text-align:center;position:relative;overflow:hidden;">'
                    + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,' + maColor + ',transparent);"></div>'
                    + '<div style="font-size:15px;font-weight:700;color:' + maColor + ';line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + (mostActive ? faEsc(mostActive.name) : '-') + '</div>'
                    + '<div style="font-size:10px;color:#8097a8;margin-top:3px;">近2周最活跃</div>'
                    + '</div>';
                html += '</div>';

                // ===== 工具栏 =====
                html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;flex-wrap:wrap;">'
                    + '<div style="font-size:11px;color:#64748b;">数据来源：Steam Web API · 更新于 ' + paUpdatedText + '</div>'
                    + '<button id="btn_refresh_playactivity" class="fa-btn-green">刷新动态</button>'
                    + '</div>';

                // ===== 家庭成员总游玩时长对比（v2.20 新增，参考参考图）=====
                // 横向条形图：按总时长降序，最长者占满轨道；「我」用蓝色高亮（名称与条同时变色）
                var cmpSorted = stats.slice().sort(function(a, b) { return b.total - a.total; });
                var cmpMax = 1;
                cmpSorted.forEach(function(s) { if (s.total > cmpMax) cmpMax = s.total; });
                var cmpMySid = saves.steamid || '';
                var cmpRows = '';
                cmpSorted.forEach(function(s) {
                    var cmpPct = cmpMax > 0 ? (s.total / cmpMax * 100) : 0;
                    var cmpSelf = cmpMySid !== '' && String(s.steamid) === String(cmpMySid);
                    var cmpHours = (s.total / 60).toFixed(1) + 'h';
                    cmpRows += '<div class="fa-pa-cmp-row' + (cmpSelf ? ' is-self' : '') + '"'
                        + ' title="' + faEscAttr(s.name + (cmpSelf ? '（我）' : '') + '：总时长 ' + faFmtHours(s.total) + ' · 近2周 ' + faFmtHours(s.recent)) + '">'
                        + '<span class="fa-pa-cmp-name">' + faEsc(s.name) + '</span>'
                        + '<div class="fa-pa-cmp-track"><div class="fa-pa-cmp-fill" style="width:' + cmpPct.toFixed(2) + '%;"></div></div>'
                        + '<span class="fa-pa-cmp-val">' + cmpHours + '</span>'
                        + '</div>';
                });
                html += '<div class="fa-pa-cmp">'
                    + '<div class="fa-pa-cmp-title">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>'
                    + (saves.familyInfo && saves.familyInfo.family_name ? '<span class="fa-pa-cmp-family">' + faEsc(saves.familyInfo.family_name) + '</span> · ' : '')
                    + '家庭成员总游玩时长对比'
                    + '</div>'
                    + '<div class="fa-pa-cmp-list">' + cmpRows + '</div>'
                    + '</div>';

                // ===== 成员游玩卡片（v2.20 改版：5 列高清横板封面网格，参考 steam-friend-manager 游玩动态） =====
                html += '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin:4px 2px 8px;">成员游玩详情</div>';
                var sorted = stats.slice().sort(function(a, b) { return b.recent - a.recent; });
                // 拥有者映射：家庭库 GameInfo.owners + 成员昵称/头像（封面角标用）
                var paGameInfo = saves.familyGameList.GameInfo || {};
                var paIdMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) ? saves.familyInfo.steamIdtoName : {};
                // 进度条行 HTML（标签 + 轨道 + 中文时长值）
                function paBarRow(label, pct, minutes, color, grad) {
                    return '<div class="fa-pa-bar">'
                        + '<span class="fa-pa-bar-label">' + label + '</span>'
                        + '<div class="fa-pa-bar-track"><div class="fa-pa-bar-fill" style="width:' + pct.toFixed(1) + '%;background:' + grad + ';"></div></div>'
                        + '<span class="fa-pa-bar-val" style="color:' + color + ';">' + faFmtDurCn(minutes) + '</span>'
                        + '</div>';
                }
                sorted.forEach(function(s, idx) {
                    var gamesSorted = s.games.slice().sort(function(a, b) { return (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0) || (b.playtime_forever || 0) - (a.playtime_forever || 0); });
                    var recentPct = maxRecent > 0 ? (s.recent / maxRecent * 100) : 0;
                    var totalPct = maxTotal > 0 ? (s.total / maxTotal * 100) : 0;
                    var recentBarPct = s.recent > 0 ? Math.max(2, recentPct) : 0;
                    var totalBarPct = s.total > 0 ? Math.max(2, totalPct) : 0;

                    html += '<div class="fa-member-card fa-pa-member" style="--fa-pa-accent:' + s.color + ';">';
                    // 头部行：头像 + 昵称/贡献 + 双进度条 + 刷新 + 折叠箭头
                    html += '<div class="fa-member-header fa-pa-head" data-fa-member-idx="' + idx + '">'
                        + faMemberAvatarHtml(s.steamid, s.name, s.avatar, 34, 'border:2px solid ' + s.color + '55;box-sizing:border-box;')
                        + '<div class="fa-pa-head-info">'
                        + '<div class="fa-pa-head-name-row">'
                        + '<span class="fa-pa-head-name" title="' + faEscAttr(s.name) + '">' + faEsc(s.name) + '</span>'
                        + '<span class="fa-pa-chip" title="家庭库贡献游戏数">库内 ' + s.libCount + '</span>'
                        + '<span class="fa-pa-chip fa-pa-chip-amber" title="近2周游玩游戏数">' + s.count + ' 款</span>'
                        + '</div>'
                        + '<div class="fa-pa-head-sub" title="个人库拥有 ' + s.personalCount + ' 款">近2周共 ' + faFmtDurCn(s.recent) + ' 游玩记录</div>'
                        + '</div>'
                        + '<div class="fa-pa-bars">'
                        + paBarRow('近2周', recentBarPct, s.recent, '#34d399', 'linear-gradient(90deg,#10b981,#34d399)')
                        + paBarRow('总计', totalBarPct, s.total, '#fbbf24', 'linear-gradient(90deg,#f59e0b,#fbbf24)')
                        + '</div>'
                        + '<button class="fa-pa-refresh" data-fa-pa-refresh="' + faEscAttr(s.steamid) + '" title="刷新游玩动态">'
                        + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>'
                        + '</button>'
                        + '<svg class="fa-member-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#8097a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;transition:transform 0.2s ease;"><polyline points="6 9 12 15 18 9"/></svg>'
                        + '</div>';

                    // 游戏封面网格（可折叠）：每行 5 列高清横板封面
                    html += '<div class="fa-member-body fa-pa-body">';
                    if (gamesSorted.length > 0) {
                        html += '<div class="fa-pa-grid">';
                        gamesSorted.forEach(function(g) {
                            // 封面角标：家庭库拥有者头像（最多 3 个 + 溢出计数）
                            var gi = paGameInfo[g.appid] || paGameInfo[String(g.appid)];
                            var owners = (gi && gi.owners) ? gi.owners : [];
                            var ownersHtml = '';
                            if (owners.length > 0) {
                                var ownerNames = owners.map(function(sid) { return paIdMap[sid] || paIdMap[String(sid)] || ('ID:' + String(sid).slice(-4)); });
                                // 统一头像栈组件（最多 3 个 + 溢出气泡）
                                var ownerStack = faAvatarStackHtml(owners, {
                                    max: 3, size: 15, overlap: 5, ring: 'rgba(2,6,23,0.85)',
                                    className: 'fa-pa-owner-stack',
                                    nameOf: function(sid) { var s = String(sid); return paIdMap[s] || paIdMap[sid] || ('ID:' + s.slice(-4)); }
                                });
                                ownersHtml = '<div class="fa-pa-owners" title="库内拥有者：' + faEscAttr(ownerNames.join('、')) + '">' + ownerStack + '</div>';
                            }
                            html += '<div class="fa-pa-card">'
                                + '<div class="fa-pa-cap">'
                                + '<img data-fa-coverhd="' + g.appid + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" alt="">'
                                + ownersHtml
                                + '</div>'
                                + '<div class="fa-pa-card-body">'
                                + '<a class="fa-pa-name" data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" title="' + faEscAttr(g.name) + '">' + faEsc(g.name) + '</a>'
                                + '<div class="fa-pa-meta" title="近2周 ' + faFmtDurCn(g.playtime_2weeks || 0) + ' · 总计 ' + faFmtDurCn(g.playtime_forever || 0) + '">'
                                + '<span class="fa-pa-recent">' + faFmtDurCn(g.playtime_2weeks || 0) + '</span>'
                                + '<span class="fa-pa-total">/ ' + faFmtDurCn(g.playtime_forever || 0) + '</span>'
                                + '</div>'
                                + '</div></div>';
                        });
                        html += '</div>';
                    } else {
                        html += '<div class="fa-pa-empty">最近 2 周暂无游玩记录</div>';
                    }
                    html += '</div>'; // fa-pa-body
                    html += '</div>'; // fa-pa-member
                });

                paWrap.innerHTML = html;
                var refreshBtn = paWrap.querySelector('#btn_refresh_playactivity');
                if (refreshBtn) refreshBtn.addEventListener('click', function() { renderPlayActivityTab(true); });
                faLoadZhNamesIn(paWrap, 'text');
                faLoadCoversIn(paWrap, 'hdAttr');
                // 成员头部刷新按钮：仅刷新该成员的游玩动态（不整页重算）
                paWrap.querySelectorAll('.fa-pa-refresh').forEach(function(btn) {
                    btn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        var sid = btn.getAttribute('data-fa-pa-refresh');
                        if (!sid || playActivityLoading) return;
                        btn.style.opacity = '0.5';
                        btn.style.pointerEvents = 'none';
                        var member = members.filter(function(m) { return String(m.steamid) === String(sid); })[0];
                        if (!member) return;
                        Promise.all([fetchMemberRecentlyPlayed(access_token, sid), fetchMemberOwnedGamesTotal(access_token, sid)]).then(function(res) {
                            var cur = paCache.data && paCache.data[sid] ? paCache.data[sid] : {};
                            cur.steamid = sid;
                            cur.memberName = cur.memberName || member.userName || ('ID:' + String(sid).slice(-4));
                            if (res[0]) cur.result = res[0];
                            if (res[1]) { cur.ownedTotal = res[1].totalMinutes; cur.ownedGameCount = res[1].gameCount; }
                            if (!paCache.data) paCache.data = {};
                            paCache.data[sid] = cur;
                            paCache.updatedAt = Date.now();
                            var curPanel = document.getElementById('familyAnalysisPanel');
                            var curWrap = curPanel ? curPanel.querySelector('[data-playactivity-content]') : null;
                            if (curWrap) renderPlayActivityContent(curWrap, paCache.data, members);
                            faToast.success('已刷新 ' + cur.memberName + ' 的游玩动态');
                        }).catch(function(err) {
                            console.warn('[FA] 单成员游玩动态刷新失败:', err);
                            faToast.error('刷新失败');
                            btn.style.opacity = '';
                            btn.style.pointerEvents = '';
                        });
                    });
                });
                // 按好友折叠/展开：点击成员卡片头部切换游戏列表显隐（默认全部展开）
                paWrap.querySelectorAll('.fa-member-header').forEach(function(hdr) {
                    hdr.addEventListener('click', function(e) {
                        // 点击成员名链接时不触发折叠
                        if (e.target.tagName === 'A') return;
                        var card = hdr.closest('.fa-member-card');
                        if (!card) return;
                        var body = card.querySelector('.fa-member-body');
                        var chevron = hdr.querySelector('.fa-member-chevron');
                        if (!body) return;
                        var isHidden = body.style.display === 'none';
                        body.style.display = isHidden ? 'block' : 'none';
                        if (chevron) chevron.style.transform = isHidden ? '' : 'rotate(-90deg)';
                    });
                });
            }

            // ===================== 入库热力图渲染（v2.21：窗口化 + path 合并 + HTML 缓存） =====================
            var hmCache = { gridKeys: null, gridMeta: null };
            var hmRenderGen = 0;
            var faHmShowNums = true;
            // 年度分析缓存 —— 年份清单按「扫描指纹」维度，概览 HTML 按「扫描指纹+年份」维度。
            // 库存未变时切年/切页复用字符串，砍掉每次全量渲染的 O(n) 重算 + 大字符串拼装。
            var faYearInfoCache = { key: '', yearInfo: null };
            var faYearOverviewCache = {};
            // 扫描指纹：lastup + 游戏数 + 价值缓存条数（概览的年度原价软显示依赖它，价签变化需重算）
            function _faYearCacheBase() {
                var gi = (saves && saves.familyGameList && saves.familyGameList.GameInfo) ? saves.familyGameList.GameInfo : {};
                var gameCount = Object.keys(gi).length;
                var c = window['__faValueInsightsCache'];
                var pc = (c && c.priceData) ? Object.keys(c.priceData).length : 0;
                return ((saves && saves.lastupDateTime) || 0) + '|' + gameCount + '|' + pc;
            }
            function faHmApplyNumClass(hmWrap) {
                if (!hmWrap) return;
                if (faHmShowNums) hmWrap.classList.remove('fa-hm-hide-nums');
                else hmWrap.classList.add('fa-hm-hide-nums');
            }
            function faHmScrollRight(hmWrap) {
                hmWrap.querySelectorAll('.fa-hm-scroll').forEach(function(s) { s.scrollLeft = s.scrollWidth; });
            }
            function faHmTipEl() {
                var tip = document.getElementById('faHmTip');
                if (!tip) {
                    tip = document.createElement('div');
                    tip.id = 'faHmTip';
                    tip.style.cssText = 'position:fixed;z-index:100001;pointer-events:none;display:none;background:#0f172a;color:#e2e8f0;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:4px 8px;font-size:11px;box-shadow:0 6px 18px rgba(0,0,0,.35);';
                    document.body.appendChild(tip);
                }
                return tip;
            }
            function faHmHideTip() {
                var tip = document.getElementById('faHmTip');
                if (tip) tip.style.display = 'none';
            }
            function faHmCounts(svg) {
                if (svg._hmCounts) return svg._hmCounts;
                var m = {};
                var raw = svg.getAttribute('data-hm-counts') || '';
                if (raw) {
                    var parts = raw.split(',');
                    for (var i = 0; i < parts.length; i++) {
                        var p = parts[i];
                        var c = p.lastIndexOf(':');
                        if (c > 0) m[p.slice(0, c)] = +p.slice(c + 1);
                    }
                }
                svg._hmCounts = m;
                return m;
            }
            function faHmOnMove(ev) {
                var t = ev.target;
                var svg = t && t.closest ? t.closest('svg[data-hm-origin]') : null;
                if (!svg) { faHmHideTip(); return; }
                var rect = svg.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                var vb = svg.viewBox && svg.viewBox.baseVal;
                var svgW = vb && vb.width ? vb.width : rect.width;
                var svgH = vb && vb.height ? vb.height : rect.height;
                var x = (ev.clientX - rect.left) * (svgW / rect.width);
                var y = (ev.clientY - rect.top) * (svgH / rect.height);
                var labelW = +svg.getAttribute('data-hm-labelw') || 28;
                var topH = +svg.getAttribute('data-hm-toph') || 30;
                var step = +svg.getAttribute('data-hm-step') || 16;
                var cell = +svg.getAttribute('data-hm-cell') || 13;
                var weeks = +svg.getAttribute('data-hm-weeks') || 0;
                var w = Math.floor((x - labelW) / step);
                var d = Math.floor((y - topH) / step);
                var localX = x - labelW - w * step;
                var localY = y - topH - d * step;
                if (w < 0 || w >= weeks || d < 0 || d > 6 || localX < 0 || localX > cell || localY < 0 || localY > cell) {
                    faHmHideTip();
                    return;
                }
                var origin = +svg.getAttribute('data-hm-origin');
                var cellDate = new Date(origin + (w * 7 + d) * 86400000);
                var key = cellDate.getFullYear() + '-' + String(cellDate.getMonth() + 1).padStart(2, '0') + '-' + String(cellDate.getDate()).padStart(2, '0');
                var cnt = faHmCounts(svg)[key] || 0;
                var tip = faHmTipEl();
                tip.textContent = (svg.getAttribute('data-hm-owner') || '') + '：' + key + ' · ' + (cnt > 0 ? (cnt + ' 个游戏入库') : '无入库');
                tip.style.display = 'block';
                var left = ev.clientX + 12;
                if (left + 220 > window.innerWidth) left = ev.clientX - 180;
                tip.style.left = left + 'px';
                tip.style.top = (ev.clientY + 14) + 'px';
            }
            function bindHeatmapInteractions(hmWrap) {
                if (hmWrap._faHmListen) return;
                hmWrap._faHmListen = true;
                hmWrap.addEventListener('click', function(ev) {
                    // 年份切换（年份胶囊 + 历年表行共用 data-hm-year 委托）。
                    // 与 faRenderedTabs 缓存联动：签名含 faYear、gridMeta 含年份，切年必然整页重算。
                    var yearBtn = ev.target && ev.target.closest ? ev.target.closest('[data-hm-year]') : null;
                    if (yearBtn) {
                        if (yearBtn.disabled) return;
                        var yv = yearBtn.getAttribute('data-hm-year') || '';
                        if (yv === String(faYear)) return;
                        faYear = yv;
                        hmCache.gridKeys = null;
                        hmWrap._faBoundSig = '';
                        faRenderedTabs.clear('heatmap');
                        renderHeatmapTab();
                        return;
                    }
                    var rangeBtn = ev.target && ev.target.closest ? ev.target.closest('[data-hm-weeks]') : null;
                    if (rangeBtn) {
                        var weeks = parseInt(rangeBtn.getAttribute('data-hm-weeks'), 10);
                        if (weeks !== 0 && weeks !== 52 && weeks !== 104 && weeks !== 156) return;
                        if (weeks === hmRangeWeeks) return;
                        hmRangeWeeks = weeks;
                        try { GM_setValue('faHmRangeWeeks', hmRangeWeeks); } catch (e) {}
                        hmCache.gridKeys = null;
                        hmWrap._faBoundSig = '';
                        faRenderedTabs.clear('heatmap');
                        renderHeatmapTab();
                        return;
                    }
                    var btn = ev.target && ev.target.closest ? ev.target.closest('.fa-hm-num-toggle') : null;
                    if (!btn) return;
                    faHmShowNums = !faHmShowNums;
                    faHmApplyNumClass(hmWrap);
                    hmWrap.querySelectorAll('.fa-hm-num-toggle').forEach(function(b) { b.textContent = faHmShowNums ? '隐藏数字' : '显示数字'; });
                });
                hmWrap.addEventListener('mousemove', faHmOnMove);
                hmWrap.addEventListener('mouseleave', faHmHideTip);
            }

            // ===================== 年度入库分析（年份条 + 年度概览，移植 SGLV 年度 Tab 思路） =====================
            // 计算全部在文件末尾纯函数区（faYearList / faYearlyAcqSummary / faYearRows / faYearOfTime），
            // 本段只做 HTML 组装。年份胶囊与历年表行统一带 data-hm-year，由 bindHeatmapInteractions 委托切年。
            // 年度价值为软显示：只读 window.__faValueInsightsCache.priceData（已预热才有），没有显示「—」，不触发请求。
            function faYearBarHtml(yearInfo) {
                var pill = function(yv, label, on, disabled) {
                    return '<button type="button" data-hm-year="' + yv + '"' + (disabled ? ' disabled title="该年无入库数据"' : '')
                        + ' style="border:none;border-radius:5px;padding:3px 10px;font-size:11px;font-weight:600;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';opacity:' + (disabled ? '0.45' : '1') + ';'
                        + (on ? 'background:rgba(6,207,190,0.2);color:#06cfbe;' : 'background:transparent;color:#8097a8;') + '">' + label + '</button>';
                };
                var html = pill('', '全部', faYear === '', false);
                var latest = yearInfo.years.length ? yearInfo.years[0] : 0;
                if (latest && yearInfo.earliestYear) {
                    for (var y = latest; y >= yearInfo.earliestYear; y--) {
                        html += pill(String(y), String(y), faYear === String(y), !yearInfo.yearCount[y]);
                    }
                }
                return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">'
                    + '<div style="font-size:11px;color:#64748b;">按入库年份查看年度分析与日历热力，年份与「购买动态」筛选联动。</div>'
                    + '<div style="display:flex;gap:2px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:2px;flex-wrap:wrap;">' + html + '</div></div>';
            }
            function faYearOverviewHtml(gameInfo, idMap, members) {
                var nowSec = Date.now() / 1000;
                var viPrice = (window.__faValueInsightsCache && window.__faValueInsightsCache.priceData) ? window.__faValueInsightsCache.priceData : null;
                var s = faYearlyAcqSummary(gameInfo, faYear, { nowSec: nowSec, priceData: viPrice });
                var memberNameOf = function(sid) {
                    sid = String(sid);
                    for (var i = 0; i < members.length; i++) {
                        if (String(members[i].steamid) === sid) return members[i].userName || idMap[sid] || ('ID:' + sid.slice(-4));
                    }
                    return idMap[sid] || ('ID:' + sid.slice(-4));
                };
                var card = function(title, body, style) {
                    return '<div style="background:rgba(15,23,42,.35);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:10px 12px;' + (style || '') + '">'
                        + '<div style="font-size:12px;font-weight:600;color:#c7d5e0;margin-bottom:6px;">' + title + '</div>' + body + '</div>';
                };
                // HERO：年度入库 N 款 + 同比 + 独占/共有 + 年度价值（软显示）
                var yoyHtml = '';
                if (s.prevCount > 0) {
                    var pct = Math.round(s.yoy * 100);
                    var yc = pct > 0 ? '#2ed573' : (pct < 0 ? '#ff6b6b' : '#8a9ba8');
                    yoyHtml = '<span style="font-size:12px;font-weight:600;color:' + yc + ';background:rgba(255,255,255,.05);border-radius:6px;padding:3px 8px;">同比 ' + (pct > 0 ? '+' : '') + pct + '%</span>';
                } else if (s.count > 0) {
                    yoyHtml = '<span style="font-size:11px;color:#64748b;">上年无入库数据</span>';
                }
                var valHtml = '';
                if (s.valueOriginal != null) {
                    valHtml = '<span style="font-size:12px;color:#fbbf24;" title="年度原价合计（只读价值洞察缓存，' + s.pricedGames + ' 款有价）">年度原价 ¥' + Math.round(s.valueOriginal).toLocaleString('en-US') + '</span>';
                } else {
                    valHtml = '<span style="font-size:12px;color:#475569;">年度原价 —</span>';
                }
                var hero = '<div style="background:linear-gradient(135deg, rgba(6,207,190,.12), rgba(84,160,255,.08));border:1px solid rgba(6,207,190,.22);border-radius:12px;padding:12px 16px;margin-bottom:10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">'
                    + '<span style="font-size:22px;font-weight:800;color:#c6d4df;">' + s.year + '<span style="font-size:12px;font-weight:500;color:#8097a8;"> 年度入库</span></span>'
                    + '<span style="font-size:22px;font-weight:800;color:#06cfbe;">' + s.count + ' 款</span>'
                    + yoyHtml
                    + '<span style="font-size:12px;color:#94a3b8;">独占 <b style="color:#06cfbe;">' + s.exclusive + '</b> · 共有 <b style="color:#a29bfe;">' + s.shared + '</b></span>'
                    + valHtml
                    + (s.noTime > 0 ? '<span style="font-size:10px;color:#64748b;">另 ' + s.noTime + ' 款无入库时间未计入</span>' : '')
                    + '</div>';
                // KPI 卡：活跃成员 / 峰值月 / 月均
                var kpi = function(label, value, sub, color) {
                    return '<div style="flex:1;min-width:110px;background:rgba(15,23,42,.45);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:8px 12px;">'
                        + '<div style="font-size:10px;color:#8097a8;margin-bottom:3px;">' + label + '</div>'
                        + '<div style="font-size:17px;font-weight:700;color:' + (color || '#c6d4df') + ';">' + value + '</div>'
                        + (sub ? '<div style="font-size:10px;color:#64748b;margin-top:2px;">' + sub + '</div>' : '')
                        + '</div>';
                };
                var kpis = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">'
                    + kpi('活跃成员', s.activeMembers + ' 人', '按购买者归属口径', '#54a0ff')
                    + kpi('峰值月', s.peakMonth ? (s.peakMonth + ' 月') : '—', s.peakMonth ? ('当月 ' + s.peakMonthCount + ' 款') : '', '#fbbf24')
                    + kpi('月均入库', (s.count / 12).toFixed(1), '', '#2ed573')
                    + '</div>';
                // 12 个月入库柱（独占/共有堆叠，复用 growth 柱图视觉）
                var maxMonth = 1;
                for (var m2 = 0; m2 < 12; m2++) if (s.byMonth[m2].total > maxMonth) maxMonth = s.byMonth[m2].total;
                var svgW = 640, svgH = 170, pL = 30, pR = 8, pT = 16, pB = 22;
                var cW = svgW - pL - pR, cH = svgH - pT - pB;
                var slot = cW / 12, bw = Math.min(30, slot * 0.5);
                var gridLines = '';
                for (var gi2 = 0; gi2 <= 4; gi2++) {
                    var v2 = Math.round(maxMonth / 4 * gi2), gy = pT + cH - (cH * gi2 / 4);
                    gridLines += '<line x1="' + pL + '" y1="' + gy + '" x2="' + (svgW - pR) + '" y2="' + gy + '" stroke="rgba(255,255,255,.07)"/>'
                        + '<text x="' + (pL - 6) + '" y="' + (gy + 3) + '" text-anchor="end" fill="#64748b" font-size="9">' + v2 + '</text>';
                }
                var bars = '';
                for (var m3 = 0; m3 < 12; m3++) {
                    var bm = s.byMonth[m3];
                    var x = pL + m3 * slot + (slot - bw) / 2;
                    var hEx = (bm.exclusive / maxMonth) * cH;
                    var hSh = (bm.shared / maxMonth) * cH;
                    var yEx = pT + cH - hEx;
                    var ySh = yEx - hSh;
                    if (hSh > 0) bars += '<rect x="' + x + '" y="' + ySh.toFixed(2) + '" width="' + bw + '" height="' + hSh.toFixed(2) + '" fill="#a29bfe"><title>' + (m3 + 1) + '月 共有 ' + bm.shared + ' 款</title></rect>';
                    if (hEx > 0) bars += '<rect x="' + x + '" y="' + yEx.toFixed(2) + '" width="' + bw + '" height="' + hEx.toFixed(2) + '" fill="#06cfbe"><title>' + (m3 + 1) + '月 独占 ' + bm.exclusive + ' 款</title></rect>';
                    if (bm.total > 0) bars += '<text x="' + (x + bw / 2) + '" y="' + (ySh - 4) + '" text-anchor="middle" fill="#c6d4df" font-size="9">' + bm.total + '</text>';
                    bars += '<text x="' + (x + bw / 2) + '" y="' + (pT + cH + 13) + '" text-anchor="middle" fill="#64748b" font-size="9">' + (m3 + 1) + '</text>';
                }
                var monthSvg = '<svg width="100%" viewBox="0 0 ' + svgW + ' ' + svgH + '" preserveAspectRatio="xMidYMid meet" style="display:block;">' + gridLines + bars + '</svg>';
                var monthLegend = '<div style="display:flex;gap:10px;justify-content:center;margin-top:4px;font-size:10px;color:#8a9ba8;">'
                    + '<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#06cfbe;margin-right:4px;"></span>独占</span>'
                    + '<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#a29bfe;margin-right:4px;"></span>共有</span></div>';
                // 成员年度贡献条（购买者口径，成员色与 growth / 贡献分布一致）
                var memberCnt = members.map(function(m, mi) {
                    var nm = m.userName || idMap[String(m.steamid)] || idMap[m.steamid] || ('ID:' + String(m.steamid).slice(-4));
                    return { name: nm, sid: m.steamid, cnt: s.buyerMap[String(m.steamid)] || 0, color: growthColors[mi % growthColors.length] };
                }).sort(function(a, b) { return b.cnt - a.cnt; });
                var maxMc = 1;
                memberCnt.forEach(function(r) { if (r.cnt > maxMc) maxMc = r.cnt; });
                var mBars = memberCnt.map(function(r) {
                    var pct = Math.round(r.cnt / maxMc * 100);
                    var av = faNameAvatarHtml(r.name, 16, 'margin-right:5px;', r.sid);
                    return '<div style="display:flex;align-items:center;gap:4px;margin-bottom:6px;" title="' + faEscAttr(r.name) + ' ' + s.year + ' 年购买入库 ' + r.cnt + ' 款">'
                        + av
                        + '<span style="width:52px;font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0;">' + faEsc(r.name) + '</span>'
                        + '<div style="flex:1;height:13px;background:rgba(255,255,255,0.04);border-radius:3px;overflow:hidden;min-width:30px;">'
                        + '<div style="width:' + (r.cnt > 0 ? Math.max(pct, 5) : 0) + '%;height:100%;background:linear-gradient(90deg,' + r.color + '80,' + r.color + ');border-radius:3px;"></div></div>'
                        + '<span style="width:22px;text-align:right;font-size:11px;color:' + (r.cnt > 0 ? r.color : '#64748b') + ';font-weight:600;flex-shrink:0;">' + r.cnt + '</span>'
                        + '</div>';
                }).join('');
                if (!mBars) mBars = '<div style="text-align:center;padding:10px;color:#64748b;font-size:11px;">该年无购买者数据</div>';
                // 年度 Top 入库（icon + 名称 + 独占/共有徽章 + 购买者 + 日期）
                var topRows = s.topGames.map(function(g) {
                    var d = new Date(g.time * 1000);
                    var dTxt = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
                    var badge = g.exclusive
                        ? '<span style="font-size:10px;color:#06cfbe;background:rgba(6,207,190,.12);border-radius:3px;padding:1px 6px;flex-shrink:0;">独占</span>'
                        : '<span style="font-size:10px;color:#a29bfe;background:rgba(162,155,254,.12);border-radius:3px;padding:1px 6px;flex-shrink:0;">' + g.ownerCount + ' 人共有</span>';
                    return '<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.04);">'
                        + faGameIconImg(g.appid, 28, 4)
                        + '<a data-fa-appid="' + g.appid + '" href="https://store.steampowered.com/app/' + g.appid + '" target="_blank" style="color:#c6d4df;text-decoration:none;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + faEsc(g.name || ('App ' + g.appid)) + '</a>'
                        + badge
                        + '<span style="font-size:10px;color:#94a3b8;flex-shrink:0;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + faEsc(g.buyerSid ? memberNameOf(g.buyerSid) : '—') + '</span>'
                        + '<span style="font-size:10px;color:#64748b;flex-shrink:0;width:76px;text-align:right;">' + dTxt + '</span>'
                        + '</div>';
                }).join('');
                if (!topRows) topRows = '<div style="text-align:center;padding:10px;color:#64748b;font-size:11px;">该年无入库记录</div>';
                // 历年回顾表（点行切年，与年份胶囊共用 data-hm-year 委托）
                var yearRows = faYearRows(gameInfo, nowSec);
                var histRows = yearRows.map(function(r) {
                    var on = String(r.year) === String(faYear);
                    var bg = on ? 'rgba(6,207,190,0.10)' : 'transparent';
                    return '<tr data-hm-year="' + r.year + '" style="cursor:pointer;background:' + bg + ';"'
                        + ' onmouseover="this.style.background=\'rgba(255,255,255,.06)\'"'
                        + ' onmouseout="this.style.background=\'' + bg + '\'">'
                        + '<td style="padding:5px 10px;color:' + (on ? '#06cfbe' : '#c6d4df') + ';font-weight:600;">' + r.year + '</td>'
                        + '<td style="padding:5px 10px;text-align:right;color:#c6d4df;">' + r.count + '</td>'
                        + '<td style="padding:5px 10px;text-align:right;color:#06cfbe;">' + r.exclusive + '</td>'
                        + '<td style="padding:5px 10px;text-align:right;color:#a29bfe;">' + r.shared + '</td>'
                        + '<td style="padding:5px 10px;text-align:right;color:#94a3b8;">' + r.activeMembers + '</td>'
                        + '</tr>';
                }).join('');
                var hist = '<table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="color:#8097a8;font-weight:500;">'
                    + '<th style="padding:5px 10px;text-align:left;">年份</th>'
                    + '<th style="padding:5px 10px;text-align:right;">入库</th>'
                    + '<th style="padding:5px 10px;text-align:right;">独占</th>'
                    + '<th style="padding:5px 10px;text-align:right;">共有</th>'
                    + '<th style="padding:5px 10px;text-align:right;">活跃成员</th>'
                    + '</tr></thead><tbody>' + histRows + '</tbody></table>';
                return hero + kpis
                    + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">'
                    + card(s.year + ' 年每月入库节奏', monthSvg + monthLegend, 'flex:2;min-width:300px;')
                    + card('成员年度贡献（购买者口径）', mBars, 'flex:1;min-width:220px;')
                    + '</div>'
                    + card(s.year + ' 年度 Top 入库（按入库时间）', topRows, 'margin-bottom:10px;')
                    + card('历年回顾（点行切年）', hist);
            }

            function renderHeatmapTab() {
                var hmWrap = panel.querySelector('[data-heatmap-content]');
                if (!hmWrap) return;
                // Top 入库图标回退链 + 中文名补载。缓存命中 / 恢复 / 全量渲染三条路径都要补绑，
                // faRenderedTabs 恢复出来的 innerHTML 是全新 DOM，事件委托之外的内联绑定必须重打。
                function faHmBindExtras() {
                    try { faBindIconFallback(hmWrap); } catch (e) {}
                    try { faLoadZhNamesIn(hmWrap, 'giOnly'); } catch (e) {}
                }
                var sig = _faTabSig('heatmap');
                // 渲染进行中守卫 —— 分块链未完成时切走再切回不重启全量渲染，
                // 消除「切页风暴」：反复重启让「渲染中…」永远等不到完成（慢机/后台节流下即卡死观感）
                if (hmWrap._faRenderingSig === sig) return;
                if (hmWrap._faBoundSig === sig && hmWrap.querySelector('svg[data-hm-origin]')) {
                    bindHeatmapInteractions(hmWrap);
                    faHmApplyNumClass(hmWrap);
                    return;
                }
                if (hmWrap.getAttribute('data-fa-render-sig') === sig && hmWrap.querySelector('svg[data-hm-origin]')) {
                    bindHeatmapInteractions(hmWrap);
                    faHmApplyNumClass(hmWrap);
                    faHmBindExtras();
                    hmWrap._faBoundSig = sig;
                    requestAnimationFrame(function() { faHmScrollRight(hmWrap); });
                    return;
                }
                var myGen = ++hmRenderGen;
                hmWrap._faRenderingSig = sig;
                function faHexLerp(c1, c2, t) {
                    var r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
                    var r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
                    var r = Math.round(r1 + (r2 - r1) * t), g = Math.round(g1 + (g2 - g1) * t), b = Math.round(b1 + (b2 - b1) * t);
                    return '#' + ('0' + r.toString(16)).slice(-2) + ('0' + g.toString(16)).slice(-2) + ('0' + b.toString(16)).slice(-2);
                }
                function makeColorScheme(baseColor) {
                    var darkBg = '#1a2a3a';
                    var levels = [darkBg];
                    for (var i = 1; i <= 5; i++) levels.push(faHexLerp(darkBg, baseColor, Math.pow(i / 5, 0.7)));
                    return levels;
                }
                var gameInfo = saves.familyGameList.GameInfo;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                var allHm = computeAllHeatmaps(gameInfo, members);
                var hm = allHm.family;
                if (!hm) {
                    hmWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无入库时间数据，无法生成热力图</div>';
                    return;
                }
                // 年份条 + 年度概览。faYear 共享状态（null=未初始化 → 最新有数据年）；
                // 「全部」= 原 52/104/156 周窗行为不变；选中年份时网格裁剪到该年 1/1–12/31。
                if (faYear === null) _faInitFaYear();
                // 年份清单走缓存（扫描指纹维度，与年份无关）；概览 HTML 按「指纹+年份」缓存
                var yBase = _faYearCacheBase();
                if (!faYearInfoCache.yearInfo || faYearInfoCache.key !== yBase) {
                    faYearInfoCache = { key: yBase, yearInfo: faYearList(gameInfo, Date.now() / 1000) };
                }
                var yearInfo = faYearInfoCache.yearInfo;
                var hmYearNum = faYear ? parseInt(faYear, 10) : 0;
                var today = new Date();
                var todayKey = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
                // gridMeta 比对必须含年份 —— 否则切年命中旧网格缓存（faRenderedTabs 机制）
                if (!hmCache.gridKeys || !hmCache.gridMeta || hmCache.gridMeta.firstTs !== hm.firstTs || hmCache.gridMeta.range !== hmRangeWeeks || hmCache.gridMeta.year !== faYear || hmCache.gridMeta.today !== todayKey) {
                    var endDate = new Date();
                    endDate.setHours(0, 0, 0, 0);
                    var rangeStart;
                    if (hmYearNum) {
                        // 年份模式：1/1–12/31（当前年封顶到今天，避免未来格虚增日均分母）
                        rangeStart = new Date(hmYearNum, 0, 1);
                        endDate = new Date(hmYearNum, 11, 31);
                        if (endDate > today) endDate = today;
                    } else {
                        rangeStart = new Date(hm.firstTs * 1000);
                        rangeStart.setHours(0, 0, 0, 0);
                        if (hmRangeWeeks) {
                            var win = new Date(endDate);
                            win.setDate(win.getDate() - (hmRangeWeeks * 7 - 1));
                            if (win > rangeStart) rangeStart = win;
                        }
                    }
                    var gridStart = new Date(rangeStart);
                    gridStart.setDate(gridStart.getDate() - gridStart.getDay());
                    var totalDays = Math.floor((endDate - gridStart) / 86400000) + 1;
                    var totalWeeks = Math.ceil(totalDays / 7);
                    var monthLabelPositions = [];
                    var yearBoundaries = [];
                    var lastMonthKey = -1, lastYear = -1;
                    var gridKeys = [];
                    var _ms = gridStart.getTime();
                    var rangeStartMs = rangeStart.getTime();
                    var endMs = endDate.getTime();
                    for (var w = 0; w < totalWeeks; w++) {
                        for (var d = 0; d < 7; d++) {
                            var cellTs = _ms + (w * 7 + d) * 86400000;
                            var cellDate = new Date(cellTs);
                            var cellYear = cellDate.getFullYear();
                            var cellMonth = cellDate.getMonth();
                            var key = cellYear + '-' + String(cellMonth + 1).padStart(2, '0') + '-' + String(cellDate.getDate()).padStart(2, '0');
                            var inRange = cellTs >= rangeStartMs && cellTs <= endMs;
                            gridKeys.push({ key: key, w: w, d: d, inRange: inRange });
                            if (d === 0 && inRange) {
                                var mk = cellYear * 12 + cellMonth;
                                if (mk !== lastMonthKey) {
                                    lastMonthKey = mk;
                                    monthLabelPositions.push({ w: w, month: cellMonth, year: cellYear });
                                }
                                if (cellYear !== lastYear) {
                                    lastYear = cellYear;
                                    yearBoundaries.push({ w: w, year: cellYear });
                                }
                            }
                        }
                    }
                    hmCache.gridKeys = gridKeys;
                    hmCache.gridMeta = { firstTs: hm.firstTs, range: hmRangeWeeks, year: faYear, today: todayKey, totalWeeks: totalWeeks, monthLabelPositions: monthLabelPositions, yearBoundaries: yearBoundaries, origin: _ms };
                }
                var gridKeys = hmCache.gridKeys;
                var meta = hmCache.gridMeta;
                var cellSize = 13, cellGap = 3, cellStep = cellSize + cellGap;
                var labelW = 28, yearH = 14, monthH = 16;
                var topH = yearH + monthH;
                var svgW = labelW + meta.totalWeeks * cellStep + 10;
                var svgH = topH + 7 * cellStep + 10;
                var monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
                var dayNames = ['', '一', '', '三', '', '五', ''];
                var geom = { cellSize: cellSize, cellStep: cellStep, labelW: labelW, topH: topH };
                function buildHeatmapBlock(hmData, colors, title, ownerLabel, withToggle) {
                    if (!hmData) {
                        return '<div class="fa-hm-block" style="background:rgba(15,23,42,0.3);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:10px;margin-bottom:8px;">'
                            + '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">' + faEsc(title) + '</div>'
                            + '<div style="text-align:center;padding:16px;color:#64748b;font-size:12px;">暂无入库时间数据</div></div>';
                    }
                    var packed = faPackHeatmapCells(gridKeys, hmData.dayMap, colors, geom, faHmShowNums);
                    var yearParts = [];
                    for (var yi = 0; yi < meta.yearBoundaries.length; yi++) {
                        var yb = meta.yearBoundaries[yi];
                        var lineX = labelW + yb.w * cellStep - cellGap / 2;
                        yearParts.push('<line x1="' + lineX + '" y1="' + yearH + '" x2="' + lineX + '" y2="' + (topH + 7 * cellStep) + '" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-dasharray="2,2"/>');
                        yearParts.push('<text x="' + (labelW + yb.w * cellStep) + '" y="' + (yearH - 3) + '" fill="#c6d4df" font-size="10" font-weight="600">' + yb.year + '</text>');
                    }
                    var monthParts = [];
                    for (var mi = 0; mi < meta.monthLabelPositions.length; mi++) {
                        var ml = meta.monthLabelPositions[mi];
                        monthParts.push('<text x="' + (labelW + ml.w * cellStep) + '" y="' + (yearH + monthH - 5) + '" fill="#8a9ba8" font-size="10">' + monthNames[ml.month] + '</text>');
                    }
                    var dayParts = [];
                    for (var di = 0; di < 7; di++) {
                        if (dayNames[di]) dayParts.push('<text x="0" y="' + (topH + di * cellStep + 10) + '" fill="#64748b" font-size="10">' + dayNames[di] + '</text>');
                    }
                    var svgStr = '<svg width="' + svgW + '" height="' + svgH + '" viewBox="0 0 ' + svgW + ' ' + svgH + '" style="display:block;"'
                        + ' data-hm-origin="' + meta.origin + '" data-hm-labelw="' + labelW + '" data-hm-toph="' + topH + '" data-hm-step="' + cellStep + '" data-hm-cell="' + cellSize + '" data-hm-weeks="' + meta.totalWeeks + '"'
                        + ' data-hm-owner="' + faEscAttr(ownerLabel) + '" data-hm-counts="' + packed.countsAttr + '">'
                        + yearParts.join('') + monthParts.join('') + dayParts.join('') + packed.pathsHtml + packed.textsHtml + '</svg>';
                    var thresholds = faHmThresholdLabels(packed.maxDaily);
                    var legendSquares = '';
                    for (var li = 1; li <= 5; li++) {
                        legendSquares += '<span style="display:inline-flex;flex-direction:column;align-items:center;gap:1px;"><span style="width:10px;height:10px;border-radius:2px;background:' + colors[li] + ';display:inline-block"></span><span style="font-size:8px;color:#64748b;">' + thresholds[li - 1] + '</span></span>';
                    }
                    var legend = '<div style="display:flex;align-items:flex-end;gap:4px;font-size:10px;color:#8a9ba8;margin-top:6px;justify-content:flex-end;">'
                        + '<span>少</span>' + legendSquares + '<span>多</span></div>';
                    var summary = '<div style="display:flex;gap:10px;font-size:10px;color:#94a3b8;flex-wrap:wrap;margin-top:4px;">'
                        + '<span>范围入库: <b style="color:#c6d4df;">' + packed.total + '</b></span>'
                        + '<span>峰值: <b style="color:#fbbf24;">' + packed.maxDaily + '</b></span>'
                        + '<span>日均: <b style="color:#94a3b8;">' + (packed.span ? (packed.total / packed.span).toFixed(2) : '0.00') + '</b></span>'
                        + '<span>' + (packed.firstKey || '-') + ' ~ ' + (packed.lastKey || '-') + '</span>'
                        + (packed.numsOmitted ? '<span>入库日较多，格内数字已省略，悬停可看</span>' : '')
                        + '</div>';
                    return '<div class="fa-hm-block" style="background:rgba(15,23,42,0.3);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:10px;margin-bottom:8px;">'
                        + '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">'
                        + '<span style="font-size:13px;font-weight:600;color:#c7d5e0;">' + faEsc(title) + '</span>'
                        + '<span style="font-size:10px;color:#64748b;">范围内 ' + packed.total + ' 款</span>'
                        + (withToggle ? '<button class="fa-hm-num-toggle" style="margin-left:auto;font-size:10px;padding:1px 8px;border-radius:4px;border:1px solid rgba(255,255,255,0.12);background:rgba(255,255,255,0.04);color:#8a9ba8;cursor:pointer;flex-shrink:0;">' + (faHmShowNums ? '隐藏数字' : '显示数字') + '</button>' : '')
                        + '</div>'
                        + '<div class="fa-hm-scroll" style="overflow-x:auto;overflow-y:hidden;border-radius:6px;">' + svgStr + '</div>'
                        + legend + summary + '</div>';
                }
                var familyColors = ['#1a2a3a', '#0e4429', '#006832', '#26a641', '#39d353', '#56d364'];
                var rangeBtns = [52, 104, 156, 0].map(function(wks) {
                    var on = hmRangeWeeks === wks;
                    var label = wks === 0 ? '全部' : (wks === 52 ? '近1年' : (wks === 104 ? '近2年' : '近3年'));
                    return '<button type="button" data-hm-weeks="' + wks + '" style="border:none;border-radius:5px;padding:3px 10px;font-size:11px;font-weight:600;cursor:pointer;'
                        + (on ? 'background:rgba(6,207,190,0.2);color:#06cfbe;' : 'background:transparent;color:#8097a8;') + '">' + label + '</button>';
                }).join('');
                var familyBlock = buildHeatmapBlock(hm, familyColors, hmYearNum ? ('家庭库入库动态 · ' + hmYearNum + ' 年') : '家庭库入库动态热力图', '家庭库', true);
                var idMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) ? saves.familyInfo.steamIdtoName : {};
                // 年份条在最上；选中年份时周窗按钮隐藏（无意义），概览区展示 KPI / 月柱 / 成员贡献 / Top / 历年表
                var placeholderHtml = faYearBarHtml(yearInfo);
                if (hmYearNum) {
                    // 概览 HTML 按「扫描指纹+年份」缓存 —— 切年复访/切页全量重渲时零重算
                    var ovKey = yBase + '|' + faYear;
                    var ovHtml = faYearOverviewCache[ovKey];
                    if (!ovHtml) {
                        ovHtml = faYearOverviewCache[ovKey] = faYearOverviewHtml(gameInfo, idMap, members);
                        // 简单防膨胀：缓存条目超量时整体清空（旧库存指纹的条目自然失效）
                        var ovKeys = Object.keys(faYearOverviewCache);
                        if (ovKeys.length > 24) faYearOverviewCache = {};
                    }
                    placeholderHtml += ovHtml;
                } else {
                    placeholderHtml += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">'
                        + '<div style="font-size:11px;color:#64748b;">默认展示近 2 年，悬停格子查看当日入库数；点上方年份进入年度分析。</div>'
                        + '<div style="display:flex;gap:2px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:2px;">' + rangeBtns + '</div></div>';
                }
                placeholderHtml += familyBlock;
                var placeholders = [];
                members.forEach(function(m, mi) {
                    var memberName = m.userName || idMap[m.steamid] || idMap[String(m.steamid)] || ('ID:' + String(m.steamid).slice(-4));
                    var phId = 'hm_ph_' + mi;
                    placeholders.push({ id: phId, idx: mi, name: memberName, steamid: m.steamid });
                    placeholderHtml += '<div id="' + phId + '" style="background:rgba(15,23,42,0.2);border:1px solid rgba(255,255,255,0.04);border-radius:10px;padding:10px;margin-bottom:8px;">'
                        + '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:6px;">' + faEsc(memberName) + '</div>'
                        + '<div style="text-align:center;padding:12px;color:#475569;font-size:11px;">渲染中…</div></div>';
                });
                hmWrap.innerHTML = placeholderHtml;
                faHmApplyNumClass(hmWrap);
                bindHeatmapInteractions(hmWrap);
                // 年度 Top 入库的图标/中文名补绑（概览区只在首帧 innerHTML 里，成员块是异步替换不影响）
                faHmBindExtras();
                requestAnimationFrame(function() { if (myGen === hmRenderGen) faHmScrollRight(hmWrap); });
                var phIdx = 0;
                function finishHeatmap() {
                    if (myGen !== hmRenderGen) return;
                    hmWrap._faBoundSig = sig;
                    hmWrap._faRenderingSig = null;   // 链路完成，放行后续渲染
                    _faSaveTabHtml('heatmap', hmWrap);
                    requestAnimationFrame(function() { if (myGen === hmRenderGen) faHmScrollRight(hmWrap); });
                }
                function renderNextMember() {
                    if (myGen !== hmRenderGen) return;
                    if (phIdx >= placeholders.length) { finishHeatmap(); return; }
                    var ph = placeholders[phIdx++];
                    // 单成员块失败不拖垮链路 —— 旧实现一处抛错整条 setTimeout 链死亡，
                    // 「渲染中…」永不结束且 _faRenderingSig 悬挂，之后切页全部被守卫拦住（真卡死）
                    try {
                        var baseColor = growthColors[ph.idx % growthColors.length];
                        var memberColors = makeColorScheme(baseColor);
                        var memberHm = allHm.members[ph.steamid] || allHm.members[String(ph.steamid)];
                        var blockHtml = buildHeatmapBlock(memberHm, memberColors, ph.name, ph.name);
                        var el = document.getElementById(ph.id);
                        if (el) el.outerHTML = blockHtml;
                    } catch (e) { console.warn('[FA] 成员热力块渲染失败:', ph.name, e); }
                    if (phIdx < placeholders.length) setTimeout(renderNextMember, 16);
                    else finishHeatmap();
                }
                if (placeholders.length > 0) setTimeout(renderNextMember, 16);
                else finishHeatmap();
            }

            // ===================== 成员贡献打分（取数 / 渲染 / 导出） =====================
            // 计分口径与 CSV 生成见文件末尾纯函数区（faComputeMemberScores / faScoreCsvText）。
            // 本段只做三件事：解析价格与逐成员时长数据源、渲染卡片、导出 CSV。
            var FA_SCORE_MODE_KEY = 'faScoreMode';
            var faScorePollToken = 0;

            function faScoreReadMode() {
                var m = 'count';
                try { m = GM_getValue(FA_SCORE_MODE_KEY, 'count'); } catch (e) {}
                return faScoreNormalizeMode(m);
            }

            // 价格 / 逐成员时长：优先会话内价值洞察缓存，回落持久化缓存（IDB → GM）
            // ① 返回 dataUpdatedAt（数据落盘 / 刷新时间，供卡片展示与 memo 失效）
            //   ② 旧格式时长缓存探测 —— playtimeData 有条目但没有任何一条带逐成员时长
            //   （v2.39 前的 slim 编码只有 2 位，expand 出 members:{}）→ 该数据无法支撑时长加权，
            //   返回 play = null 让卡片走「缺少游玩时长数据 + 补载」路径，而不是全员 0 分的误导视图。
            function faScoreResolveData() {
                var price = null, play = null, dataUpdatedAt = 0;
                var live = window['__faValueInsightsCache'];
                if (live) {
                    dataUpdatedAt = live.updatedAt || dataUpdatedAt;
                    if (live.priceData) price = live.priceData;
                    if (live.playtimeData) play = live.playtimeData;
                }
                if (!price || !play) {
                    var persisted = null;
                    try { persisted = (typeof faViCacheLoad === 'function') ? faViCacheLoad() : null; } catch (e) {}
                    if (persisted) {
                        if (!price && persisted.priceData) price = persisted.priceData;
                        if (!play && persisted.playtimeData) play = persisted.playtimeData;
                        if (persisted.updatedAt > dataUpdatedAt) dataUpdatedAt = persisted.updatedAt;
                    }
                }
                if (play) {
                    var hasMemberData = false;
                    for (var k in play) {
                        var ptm = play[k] && play[k].members;
                        if (ptm) {
                            for (var s in ptm) {
                                if ((Number(ptm[s]) || 0) > 0) { hasMemberData = true; break; }
                            }
                        }
                        if (hasMemberData) break;
                    }
                    if (!hasMemberData) play = null;   // 旧格式 / 全零缓存：判为无逐成员时长
                }
                return { priceData: price, playtimeData: play, dataUpdatedAt: dataUpdatedAt };
            }

            // 打分结果按「口径 + 数据签名」memo —— 6772 款全量计分每次点击都重跑
            //   是无谓的；签名 = 口径 + 扫描时间 + 价格/时长数据规模 + 数据更新时间 + 成员数，
            //   数据变化（重扫 / 补载完成 / 同 appid 集合的内容刷新）任一维度变化都会失配重算。
            //   返回缓存结果时调用方仍可能修改行内字段？不会 ——
            //   buildScoreCardHtml 只读不写；CSV 导出也只读。
            var faScoreComputeMemo = { key: null, res: null };
            function faScoreCompute() {
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                var d = faScoreResolveData();
                var dataSig = '';
                try {
                    dataSig = String((saves && saves.lastupDateTime) || 0)
                        + '|' + (d.priceData ? Object.keys(d.priceData).length : 0)
                        + '|' + (d.playtimeData ? Object.keys(d.playtimeData).length : 0)
                        + '|' + String(d.dataUpdatedAt || 0)
                        + '|' + members.length;
                } catch (e) {}
                var memoKey = faScoreReadMode() + '#' + dataSig;
                if (faScoreComputeMemo.key === memoKey && faScoreComputeMemo.res) return faScoreComputeMemo.res;
                var res = faComputeMemberScores({
                    gameInfo: (saves && saves.familyGameList && saves.familyGameList.GameInfo) || {},
                    members: members,
                    idMap: (saves && saves.familyInfo && saves.familyInfo.steamIdtoName) || {},
                    mode: faScoreReadMode(),
                    priceData: d.priceData,
                    playtimeData: d.playtimeData
                });
                res.dataUpdatedAt = d.dataUpdatedAt || 0;
                faScoreComputeMemo.key = memoKey;
                faScoreComputeMemo.res = res;
                return res;
            }

            function faScoreExportCsv() {
                var res = faScoreCompute();
                if (!res.available || !res.rows.length) {
                    faToast.error('当前口径暂无可导出的打分数据');
                    return;
                }
                var now = new Date();
                var dateStr = now.getFullYear() + ('0' + (now.getMonth() + 1)).slice(-2) + ('0' + now.getDate()).slice(-2);
                var blob = new Blob(['\uFEFF' + faScoreCsvText(res)], { type: 'text/csv;charset=utf-8' });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'steam-family-score-' + res.mode + '-' + dateStr + '.csv';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                faToast.success('打分表 CSV 导出成功');
            }

            function buildScoreCardHtml() {
                var res = faScoreCompute();
                var modeBtns = FA_SCORE_MODES.map(function (m) {
                    var on = m === res.mode;
                    return '<button type="button" data-fa-score-mode="' + m + '" style="background:' + (on ? 'rgba(84,160,255,0.18)' : 'rgba(15,23,42,0.6)')
                        + ';border:1px solid ' + (on ? '#54a0ff' : 'rgba(255,255,255,0.08)')
                        + ';color:' + (on ? '#54a0ff' : '#94a3b8')
                        + ';padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">' + FA_SCORE_MODE_LABELS[m] + '</button>';
                }).join('');
                // 数据更新时间（价格 / 逐成员时长落盘或刷新时间）——避免旧缓存误导
                var dataTimeText = res.dataUpdatedAt > 0
                    ? ' · 数据更新于 <b style="color:#94a3b8;">' + faEsc(new Date(res.dataUpdatedAt).toLocaleString('zh-CN', { hour12: false })) + '</b>'
                    : ' · 数据更新时间未知（尚未落盘）';
                var head = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">'
                    + '<div style="font-size:14px;font-weight:600;color:#c7d5e0;">成员贡献打分</div>'
                    + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' + modeBtns
                    // 常驻「刷新数据」按钮 —— 强制重跑价值洞察（时长鉴权链 v2.39.1 起可用），
                    //   把已获取的逐成员时长写回缓存并重算得分；轮询重渲由 data-fa-score-load 处理器负责
                    + '<button type="button" data-fa-score-load="1" title="重新拉取价格与逐成员时长并重算得分" style="background:rgba(6,207,190,0.12);border:1px solid rgba(6,207,190,0.35);color:#06cfbe;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">刷新数据</button>'
                    // 导出按钮移入头部（此前独占底部一行），样式与「刷新数据」区分
                    + '<button type="button" data-fa-score-export="1" title="导出当前口径打分表 CSV" style="background:rgba(15,23,42,0.6);border:1px solid rgba(255,255,255,0.12);color:#c6d4df;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">导出 CSV</button>'
                    + '</div></div>'
                    + '<div style="font-size:11px;color:#64748b;margin-bottom:10px;">'
                    + '权重 = 3.4 − 0.4 × 持有者数（1 人独占 3.0 → 6 人共有 1.0）· 计分游戏 <b style="color:#c6d4df;">' + res.scoredGames + '</b> / ' + res.totalGames + ' 款'
                    + (res.mode === 'value' ? ' · 免费 ' + res.skippedFree + ' / 无价 ' + res.skippedNoPrice + ' 不计分' : '')
                    + (res.mode === 'playtime' ? ' · 无时长 ' + res.skippedNoPlaytime + ' 不计分' : '')
                    + dataTimeText
                    + '</div>';
                if (!res.available) {
                    return head + '<div style="padding:16px;text-align:center;color:#8097a8;font-size:12px;">'
                        + faEsc(res.reason || '暂无可用数据')
                        + '<div style="margin-top:8px;"><button type="button" data-fa-score-load="1" style="background:rgba(84,160,255,0.12);border:1px solid rgba(84,160,255,0.35);color:#54a0ff;padding:4px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">加载价值 / 时长数据</button></div>'
                        + '</div>';
                }
                var maxScore = 1;
                res.rows.forEach(function (r) { if (r.score > maxScore) maxScore = r.score; });
                var body = res.rows.map(function (r) {
                    var pct = (r.ratio * 100).toFixed(1) + '%';
                    var barW = Math.max(2, Math.round(r.score / maxScore * 100));
                    return '<tr>'
                        + '<td style="padding:6px;font-size:12px;color:#c6d4df;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + faEscAttr(r.name) + '">' + faEsc(r.name) + '</td>'
                        + '<td style="padding:6px;font-size:12px;color:#c6d4df;text-align:right;">' + r.count + '</td>'
                        + '<td style="padding:6px;font-size:12px;color:#9cd5ff;text-align:right;">' + r.exclusive + '</td>'
                        + '<td style="padding:6px;font-size:12px;color:#94a3b8;text-align:right;">' + pct + '</td>'
                        + '<td style="padding:6px;font-size:12px;color:#ffc83b;font-weight:700;text-align:right;white-space:nowrap;">' + r.score.toFixed(2) + '</td>'
                        + '<td style="padding:6px;width:90px;"><div style="height:6px;border-radius:3px;background:rgba(255,255,255,0.06);overflow:hidden;"><div style="height:100%;width:' + barW + '%;background:linear-gradient(90deg,#54a0ff,#06cfbe);"></div></div></td>'
                        + '</tr>';
                }).join('');
                return head
                    + '<table style="width:100%;border-collapse:collapse;">'
                    + '<thead><tr>'
                    + '<th style="text-align:left;padding:6px;font-size:11px;color:#67c1f5;border-bottom:1px solid rgba(255,255,255,0.08);">成员</th>'
                    + '<th style="text-align:right;padding:6px;font-size:11px;color:#67c1f5;border-bottom:1px solid rgba(255,255,255,0.08);">持有</th>'
                    + '<th style="text-align:right;padding:6px;font-size:11px;color:#67c1f5;border-bottom:1px solid rgba(255,255,255,0.08);">独占</th>'
                    + '<th style="text-align:right;padding:6px;font-size:11px;color:#67c1f5;border-bottom:1px solid rgba(255,255,255,0.08);">占比</th>'
                    + '<th style="text-align:right;padding:6px;font-size:11px;color:#67c1f5;border-bottom:1px solid rgba(255,255,255,0.08);">得分</th>'
                    + '<th style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);"></th>'
                    + '</tr></thead><tbody>' + body + '</tbody></table>';
            }

            // 事件委托只绑一次（insWrap 节点在面板存续期间复用；面板重建后 _faScoreBound 会自动重置）
            function faScoreBindEvents(insWrap) {
                if (!insWrap || insWrap._faScoreBound) return;
                insWrap._faScoreBound = true;
                insWrap.addEventListener('click', function (e) {
                    var t = e.target;
                    if (!t || !t.closest) return;
                    var modeBtn = t.closest('[data-fa-score-mode]');
                    if (modeBtn) {
                        var m = faScoreNormalizeMode(modeBtn.getAttribute('data-fa-score-mode'));
                        try { GM_setValue(FA_SCORE_MODE_KEY, m); } catch (err) {}
                        faScorePollToken++;   // 取消进行中的补载轮询
                        var card = insWrap.querySelector('[data-fa-score-card]');
                        if (card) card.innerHTML = buildScoreCardHtml();
                        return;
                    }
                    if (t.closest('[data-fa-score-export]')) { faScoreExportCsv(); return; }
                    if (t.closest('[data-fa-score-load]')) {
                        if (typeof window.__faRefreshValueInsights !== 'function') {
                            faToast.error('加载入口不可用，请切到「价值洞察」页手动加载');
                            return;
                        }
                        if (!window.__faRefreshValueInsights()) {
                            faToast.error('暂无家庭成员数据，无法加载');
                            return;
                        }
                        faToast.success('正在后台加载价值 / 时长数据…');
                        var token = ++faScorePollToken;
                        [4000, 10000, 20000].forEach(function (ms) {
                            setTimeout(function () {
                                if (token !== faScorePollToken) return;
                                var c = insWrap.querySelector('[data-fa-score-card]');
                                if (c) c.innerHTML = buildScoreCardHtml();
                            }, ms);
                        });
                    }
                });
            }

            // ===================== 成员洞察渲染（v1.38 新增） =====================
            function renderMemberInsightsTab() {
                var insWrap = panel.querySelector('[data-insights-content]');
                if (!insWrap) return;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (members.length === 0) {
                    insWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无家庭成员数据，请先扫描家庭库</div>';
                    return;
                }
                var iSig = _faTabSig('insights');
                if ((insWrap._faBoundSig === iSig || insWrap.getAttribute('data-fa-render-sig') === iSig) && insWrap.querySelector('.fa-card')) {
                    insWrap._faBoundSig = iSig;
                    // faRenderedTabs 缓存恢复路径（同会话重开面板）只回填 innerHTML，
                    //   此前直接 return 不会补绑打分卡片事件 → 口径按钮 / 导出 / 补载全部失灵。
                    //   faScoreBindEvents 幂等（_faScoreBound 门闩），重复调用安全。
                    faScoreBindEvents(insWrap);
                    return;
                }
                var gameInfo = saves.familyGameList.GameInfo;
                var idMap = saves.familyInfo.steamIdtoName || {};
                var nameOf = function(m){ return m.userName || idMap[m.steamid] || ('ID:' + String(m.steamid).slice(-4)); };
                var html = '';

                // ===== 成员活跃度 + 家庭组健康分（v1.58：左右分栏，右侧炫彩能量环）=====
                var activity = computeMemberActivity(saves.familyInfo, gameInfo);
                var actColors = { active: '#10b981', warm: '#3b82f6', cold: '#f59e0b', dormant: '#ef4444', never: '#6b7280' };
                var healthPct = activity.healthScore;
                // 能量环颜色——淡紫色(#a78bfa) → 亮绿色(#22c55e)，分数越高越绿越健康
                // 插值：0分=淡紫，100分=亮绿，中间渐变
                var ringHue = 250 - (healthPct / 100) * 143;  // 250(紫) → 107(绿)
                var ringSat = 55 + (healthPct / 100) * 30;     // 55% → 85%
                var ringLight = 45 + (healthPct / 100) * 15;   // 45% → 60%
                var ringColor = 'hsl(' + ringHue.toFixed(0) + ',' + ringSat.toFixed(0) + '%,' + ringLight.toFixed(0) + '%)';
                // 能量环 SVG（圆弧按分数填充，发光效果）
                var ringSize = 130, ringStroke = 10, ringR = (ringSize - ringStroke) / 2;
                var ringCx = ringSize / 2, ringCy = ringSize / 2;
                var ringCircum = 2 * Math.PI * ringR;
                var ringDashOffset = ringCircum * (1 - healthPct / 100);
                var ringSvg = '<svg width="' + ringSize + '" height="' + ringSize + '" viewBox="0 0 ' + ringSize + ' ' + ringSize + '">'
                    + '<defs><filter id="faRingGlow" x="-50%" y="-50%" width="200%" height="200%">'
                    + '<feGaussianBlur stdDeviation="3" result="blur"/>'
                    + '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>'
                    + '</filter><linearGradient id="faRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">'
                    + '<stop offset="0%" stop-color="#a78bfa"/>'
                    + '<stop offset="' + healthPct + '%" stop-color="' + ringColor + '"/>'
                    + '<stop offset="100%" stop-color="#22c55e"/>'
                    + '</linearGradient></defs>'
                    // 底环
                    + '<circle cx="' + ringCx + '" cy="' + ringCy + '" r="' + ringR + '" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="' + ringStroke + '"/>'
                    // 能量弧（旋转 -90° 从顶部开始）
                    + '<circle cx="' + ringCx + '" cy="' + ringCy + '" r="' + ringR + '" fill="none" stroke="url(#faRingGrad)" stroke-width="' + ringStroke + '" stroke-linecap="round" stroke-dasharray="' + ringCircum.toFixed(2) + '" stroke-dashoffset="' + ringDashOffset.toFixed(2) + '" transform="rotate(-90 ' + ringCx + ' ' + ringCy + ')" filter="url(#faRingGlow)"/>'
                    // 中心分数
                    + '<text x="' + ringCx + '" y="' + (ringCy - 2) + '" text-anchor="middle" dominant-baseline="middle" fill="' + ringColor + '" font-size="34" font-weight="700">' + healthPct + '</text>'
                    + '<text x="' + ringCx + '" y="' + (ringCy + 20) + '" text-anchor="middle" dominant-baseline="middle" fill="#8097a8" font-size="10">健康分</text>'
                    + '</svg>';
                html += '<div class="fa-card" style="margin-bottom:12px;">'
                    + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">'
                    + '<div style="font-size:14px;font-weight:600;color:#c7d5e0;">成员活跃度 & 家庭组健康分</div></div>'
                    // 左右两栏：左侧活跃度详情，右侧能量环
                    + '<div style="display:flex;gap:14px;align-items:flex-start;">'
                    // 左栏：活跃度
                    + '<div style="flex:1;min-width:0;">';
                var statusCounts = { active: activity.activeCount, warm: activity.warmCount, cold: activity.coldCount, dormant: activity.dormantCount };
                var statusBadges = ['active','warm','cold','dormant'].map(function(s){
                    return '<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#94a3b8;"><span style="width:8px;height:8px;border-radius:50%;background:' + actColors[s] + ';display:inline-block;"></span>' + activity.statusLabels[s] + ' <b style="color:#c6d4df;">' + statusCounts[s] + '</b></span>';
                }).join('');
                html += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' + statusBadges + '</div>';
                activity.members.forEach(function(m, i){
                    var daysText = m.daysSinceLatest >= 0 ? (m.daysSinceLatest + ' 天前') : '从未';
                    var avatarHtml = faNameAvatarHtml(m.name, 16, 'margin-right:6px;', m.steamid);
                    html += '<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-left:3px solid ' + actColors[m.status] + ';border-radius:8px;margin-bottom:4px;">'
                        + avatarHtml
                        + '<span style="flex-shrink:0;width:64px;font-size:11px;color:#c6d4df;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + faEscAttr(m.name) + '">' + faEsc(m.name) + '</span>'
                        + '<span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;background:' + actColors[m.status] + '22;color:' + actColors[m.status] + ';">' + m.statusLabel + '</span>'
                        + '<div style="flex:1;display:flex;gap:10px;font-size:10px;color:#8097a8;justify-content:flex-end;flex-wrap:wrap;">'
                        + '<span>库内: <b style="color:#c6d4df;">' + m.total + '</b></span>'
                        + '<span>月均: <b style="color:#fbbf24;">' + m.monthlyAvg + '</b></span>'
                        + '<span>最近: <b style="color:#94a3b8;">' + daysText + '</b></span></div></div>';
                });
                html += '</div>'
                    // 右栏：能量环（v1.58：宽度与底部加入时间容器对齐，均 240px）
                    + '<div style="flex:0 0 240px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:10px;">'
                    + ringSvg
                    + '<div style="font-size:10px;color:#64748b;margin-top:6px;text-align:center;">分数越高越健康<br>紫→绿渐变</div>'
                    + '</div>'
                    + '</div>'
                    + '</div>';

                // ===== 成员贡献打分（放在活跃度之后、矩阵之前：属于"成员维度"的头部指标） =====
                html += '<div class="fa-card" data-fa-score-card style="margin-bottom:12px;">' + buildScoreCardHtml() + '</div>';

                // ===== 共同游戏矩阵 =====
                var n = members.length;
                if (n > 1) {
                    var overlap = computeMemberOverlapMatrix(gameInfo, members, idMap);
                    html += '<div class="fa-card" style="margin-bottom:12px;">'
                        + '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">共同游戏矩阵</div>'
                        + '<div style="font-size:11px;color:#64748b;margin-bottom:10px;">成员之间共同拥有的游戏数量</div>';
                    var maxShared = 1;
                    overlap.pairs.forEach(function(p){ if (p.sharedGames > maxShared) maxShared = p.sharedGames; });
                    // 矩阵行列头补成员头像（真实头像优先，无头像回退首字色块）
                    var gridHtml = '<div style="display:grid;grid-template-columns:84px repeat(' + n + ',1fr);gap:3px;font-size:11px;">';
                    gridHtml += '<div></div>';
                    members.forEach(function(m){
                        var nm = nameOf(m);
                        gridHtml += '<div style="display:flex;justify-content:center;" title="' + faEscAttr(nm) + '">' + faNameAvatarHtml(nm, 22, 'box-sizing:border-box;', m.steamid) + '</div>';
                    });
                    for (var i = 0; i < n; i++) {
                        var nmi = nameOf(members[i]);
                        gridHtml += '<div style="display:flex;align-items:center;gap:4px;min-width:0;color:#8a9ba8;font-size:10px;" title="' + faEscAttr(nmi) + '">'
                            + faNameAvatarHtml(nmi, 18, 'box-sizing:border-box;', members[i].steamid)
                            + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;">' + faEsc(nmi.slice(0, 6)) + '</span></div>';
                        for (var j = 0; j < n; j++) {
                            if (i === j) {
                                gridHtml += '<div style="text-align:center;padding:4px;background:rgba(6,207,190,0.1);border-radius:3px;color:#06cfbe;font-size:10px;">-</div>';
                            } else {
                                var val = overlap.matrix[i][j];
                                var intensity = val / maxShared;
                                var bg = val === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(84,160,255,' + (0.15 + intensity * 0.5).toFixed(2) + ')';
                                gridHtml += '<div style="text-align:center;padding:4px;background:' + bg + ';border-radius:3px;color:' + (val > 0 ? '#c6d4df' : '#475569') + ';font-weight:' + (val > 0 ? '600' : '400') + ';" title="' + faEsc(nmi) + ' 与 ' + faEsc(nameOf(members[j])) + ' 共同: ' + val + '">' + val + '</div>';
                            }
                        }
                    }
                    gridHtml += '</div>';
                    html += gridHtml;
                    if (overlap.pairs.length > 0) {
                        html += '<div style="margin-top:10px;font-size:11px;color:#64748b;margin-bottom:4px;">共同游戏最多的组合：</div>';
                        overlap.pairs.slice(0, 3).forEach(function(p){
                            html += '<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;background:rgba(84,160,255,0.06);border-radius:6px;margin-bottom:4px;">'
                                + '<span style="font-size:12px;color:#c6d4df;">' + faEsc(p.aName) + ' ↔ ' + faEsc(p.bName) + '</span>'
                                + '<span style="margin-left:auto;font-size:12px;font-weight:700;color:#54a0ff;">' + p.sharedGames + ' 个共同游戏</span></div>';
                        });
                    }
                    html += '</div>';
                }

                // ===== 成员多维度雷达 + 加入时间维度对比（v1.58：左右分栏）=====
                var radar = computeMemberRadar(gameInfo, members, idMap);
                // 左右两栏容器
                html += '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start;">';
                // 左栏：雷达图
                html += '<div class="fa-card" style="flex:1 1 340px;min-width:0;">';
                if (radar.length > 0) {
                    var axes = ['总游戏', '独占', '共享', '月均', '共享率', '库龄'];
                    var cx = 150, cy = 140, R = 95, levels = 4;
                    var radarSvg = '';
                    for (var l = 1; l <= levels; l++) {
                        var r = R * l / levels;
                        var gpts = [];
                        for (var a = 0; a < axes.length; a++) {
                            var gang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                            gpts.push((cx + r * Math.cos(gang)).toFixed(1) + ',' + (cy + r * Math.sin(gang)).toFixed(1));
                        }
                        radarSvg += '<polygon points="' + gpts.join(' ') + '" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>';
                    }
                    for (var a = 0; a < axes.length; a++) {
                        var aang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                        radarSvg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + R * Math.cos(aang)).toFixed(1) + '" y2="' + (cy + R * Math.sin(aang)).toFixed(1) + '" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>';
                        radarSvg += '<text x="' + (cx + (R + 16) * Math.cos(aang)).toFixed(1) + '" y="' + (cy + (R + 16) * Math.sin(aang)).toFixed(1) + '" text-anchor="middle" fill="#8a9ba8" font-size="10" dominant-baseline="middle">' + axes[a] + '</text>';
                    }
                    radar.forEach(function(m, mi){
                        var c = growthColors[mi % growthColors.length];
                        var vals = [m.totalGames, m.soloCount, m.sharedCount, m.monthlyAvg, m.shareRate, m.libraryAge];
                        var mpts = [];
                        for (var a = 0; a < axes.length; a++) {
                            var mang = -Math.PI / 2 + a * 2 * Math.PI / axes.length;
                            var mr = R * vals[a];
                            mpts.push((cx + mr * Math.cos(mang)).toFixed(1) + ',' + (cy + mr * Math.sin(mang)).toFixed(1));
                        }
                        radarSvg += '<polygon points="' + mpts.join(' ') + '" fill="' + c + '33" stroke="' + c + '" stroke-width="1.5"/>';
                    });
                    var radarLegend = radar.map(function(m, mi){
                        var c = growthColors[mi % growthColors.length];
                        return '<span style="display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;"><span style="width:12px;height:12px;border-radius:3px;background:' + c + ';opacity:.7;display:inline-block;"></span>' + faEsc(m.name) + '</span>';
                    }).join('');
                    html += '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">成员多维度雷达对比</div>'
                        + '<div style="font-size:11px;color:#64748b;margin-bottom:8px;">各维度按最大值归一化（0-1）</div>'
                        + '<svg width="100%" style="max-width:340px;margin:0 auto;display:block;" viewBox="0 0 300 280">' + radarSvg + '</svg>'
                        + '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:6px;">' + radarLegend + '</div>';
                } else {
                    html += '<div style="text-align:center;padding:30px;color:#64748b;font-size:12px;">暂无雷达数据</div>';
                }
                html += '</div>';
                // 右栏：加入时间 + 加入天数对比（v1.58：宽度与顶部能量环对齐，均 240px）
                html += '<div class="fa-card" style="flex:0 0 240px;min-width:200px;">'
                    + '<div style="font-size:14px;font-weight:600;color:#c7d5e0;margin-bottom:4px;">加入时间</div>'
                    + '<div style="font-size:11px;color:#64748b;margin-bottom:10px;">成员加入家庭组的时间与天数对比</div>';
                // 按加入天数降序排列（早加入的排前面）
                var sortedMembers = members.slice().sort(function(a, b) {
                    var ta = a.time_joined || 0, tb = b.time_joined || 0;
                    return ta - tb;
                });
                sortedMembers.forEach(function(m){
                    var nm = nameOf(m);
                    var origIdx = members.indexOf(m);
                    var c = growthColors[origIdx % growthColors.length];
                    var joinTime = m.time_joined || 0;
                    // 加入家庭组默认 365 天冷却，按加入时间计算，不依赖接口的 cooldown_seconds_remaining
                    // （该字段经常为 0，导致未满一年的成员显示「无冷却」）。当天加入天数为 0，冷却仍为 365 天。
                    var jc = faMemberJoinCooldown(joinTime);
                    var joinText = joinTime > 0
                        ? new Date(joinTime * 1000).toLocaleDateString('zh-CN')
                        : '未知';
                    var joinDays = jc.joinDays;
                    var cooldownDays = jc.cooldownDays;
                    var cooldownText = cooldownDays > 0
                        ? '冷却: ' + cooldownDays + ' 天'
                        : '无冷却';
                    html += '<div style="display:flex;align-items:center;gap:8px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,0.04);">'
                        + faNameAvatarHtml(nm, 28, 'border:2px solid ' + c + ';', m.steamid)
                        + '<div style="flex:1;min-width:0;">'
                        + '<div style="font-size:12px;color:#c6d4df;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + faEscAttr(nm) + '">' + faEsc(nm) + '</div>'
                        + '<div style="display:flex;align-items:center;gap:8px;margin-top:2px;">'
                        + '<span style="font-size:10px;color:#8097a8;">' + joinText + '</span>'
                        + '<span style="font-size:10px;color:#06cfbe;font-weight:600;">' + joinDays + ' 天</span>'
                        + '</div>'
                        + '<div style="font-size:10px;color:' + (cooldownDays > 0 ? '#f59e0b' : '#06cfbe') + ';">' + cooldownText + '</div>'
                        + '</div></div>';
                });
                html += '</div>';
                html += '</div>';  // 关闭左右分栏容器

                insWrap.innerHTML = html;
                insWrap._faBoundSig = iSig;
                faScoreBindEvents(insWrap);
                _faSaveTabHtml('insights', insWrap);
            }

            // ===================== 家庭愿望单渲染（v1.41 新增） =====================
            function renderWishlistTab() {
                // 渲染前确保当前用户主货币已识别（函数幂等，可重复调用）
                faDetectUserCurrency();
                // 确保年度大作(GOTY)数据已加载（用于筛选与徽章展示）
                if (!faGotyData) faLoadGotyData(false).then(function() {
                    // GOTY 数据加载完成后刷新愿望单内容（KPI 计数/徽章需更新）
                    var p = document.getElementById('familyAnalysisPanel');
                    if (p && window[activeTabKey] === 'wishlist') {
                        var w = p.querySelector('[data-wishlist-content]');
                        if (w && wlCache.data) renderWishlistContent(w, wlCache.data);
                    }
                });
                var wlWrap = panel.querySelector('[data-wishlist-content]');
                if (!wlWrap) return;
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                if (members.length === 0) {
                    wlWrap.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#8097a8;font-size:13px;">暂无家庭成员数据，请先扫描家庭库</div>';
                    return;
                }
                var hasCache = wlCache.data && wlCache.data.GameList && wlCache.data.GameList.length > 0;
                if (hasCache) {
                    renderWishlistContent(wlWrap, wlCache.data);
                    if (Date.now() - wlCache.updatedAt < WL_CACHE_TTL) {
                        // 缓存新鲜但仍可能存在占位名称/缺失价格，继续后台静默补全
                        backgroundEnrichWishlist(wlCache.data);
                        return;
                    }
                    refreshWishlistData(members);
                    return;
                }
                wlWrap.innerHTML = '<div class="fa-wl-loading-wrap" data-wishlist-loading-wrap>'
                    + '<div class="fa-wl-loading-ring" data-wishlist-loading-ring>'
                    + '<div class="fa-wl-loading-ring-inner">' + faNameAvatarHtml('?', 54, 'width:54px;height:54px;') + '</div>'
                    + '</div>'
                    + '<div class="fa-wl-loading-name" data-wishlist-loading-name>准备加载…</div>'
                    + '<div class="fa-wl-loading-progress" data-wishlist-loading>正在加载家庭成员愿望单…<span class="fa-wl-loading-dots"><span></span><span></span><span></span></span></div>'
                    + '</div>';
                refreshWishlistData(members);
            }

            function refreshWishlistData(members) {
                if (wlState.loading) return;
                wlState.loading = true;
                var merged = {};
                var memberIdx = 0;
                // 成员抓取由逐个串行改为 2 并发，多名成员时等待时间约减半
                var FETCH_CONCURRENCY = 2;
                var running = 0;
                var completed = 0;

                function updateLoadingText(text) {
                    var currentPanel = document.getElementById('familyAnalysisPanel');
                    if (!currentPanel) return;
                    var el = currentPanel.querySelector('[data-wishlist-loading]');
                    if (el) el.textContent = text;
                }

                // 更新加载进度——展示正在加载的成员头像（旋转光圈特效）与昵称
                function updateLoadingMember(member, completed, total) {
                    var currentPanel = document.getElementById('familyAnalysisPanel');
                    if (!currentPanel) return;
                    var ringEl = currentPanel.querySelector('[data-wishlist-loading-ring]');
                    var nameEl = currentPanel.querySelector('[data-wishlist-loading-name]');
                    var textEl = currentPanel.querySelector('[data-wishlist-loading]');
                    var name = member.userName || (saves.familyInfo.steamIdtoName ? saves.familyInfo.steamIdtoName[member.steamid] : '') || ('ID:' + String(member.steamid).slice(-4));
                    var avatarUrl = member.avatar || (saves.familyInfo.steamIdtoAvatar ? saves.familyInfo.steamIdtoAvatar[member.steamid] : '');
                    // 更新头像：优先使用真实头像 URL，无则回退首字头像
                    if (ringEl) {
                        var inner = ringEl.querySelector('.fa-wl-loading-ring-inner');
                        if (inner) {
                            if (avatarUrl) {
                                inner.innerHTML = '<img class="fa-wl-loading-avatar-img" src="' + faEscAttr(avatarUrl) + '" alt="" onerror="this.style.display=\'none\'">';
                            } else {
                                inner.innerHTML = faNameAvatarHtml(name, 54, 'width:54px;height:54px;');
                            }
                        }
                    }
                    if (nameEl) nameEl.textContent = name;
                    if (textEl) {
                        textEl.innerHTML = '正在获取 <b style="color:#06cfbe;">' + faEsc(name) + '</b> 的愿望单 (' + completed + '/' + total + ')'
                            + '<span class="fa-wl-loading-dots"><span></span><span></span><span></span></span>';
                    }
                }

                function mergeEntries(m, entries) {
                    entries.forEach(function(e) {
                        if (!merged[e.appid]) {
                            merged[e.appid] = {
                                appid: e.appid, name: e.name, wishers: [],
                                finalPrice: e.finalPrice || 0, originalPrice: e.originalPrice || 0,
                                discountPct: e.discountPct || 0, onSale: !!e.onSale, isFree: e.isFree || false,
                                isComingSoon: !!e.isComingSoon, releaseDate: e.releaseDate || '',
                                _releaseKnown: !!e._releaseKnown,
                                type: e.type || '', tags: e.tags || [],
                                addedDate: e.addedDate || 0, priority: e.priority || 0,
                                inLibrary: false, _metaDone: !!e._metaDone
                            };
                        }
                        merged[e.appid].wishers.push(m.steamid);
                    });
                }

                function launchNext() {
                    while (running < FETCH_CONCURRENCY && memberIdx < members.length) {
                        (function(m) {
                            running++;
                            // 展示正在加载的成员头像与昵称（旋转光圈特效）
                            updateLoadingMember(m, completed, members.length);
                            fetchMemberWishlist(m.steamid).then(function(entries) {
                                mergeEntries(m, entries);
                                running--;
                                completed++;
                                // 更新进度计数（未启动新成员时显示已完成数）
                                if (completed < members.length && running > 0 && memberIdx >= members.length) {
                                    updateLoadingText('已完成 ' + completed + '/' + members.length + ' 位成员，继续加载中…');
                                }
                                if (completed >= members.length) { finishLoading(); return; }
                                launchNext();
                            });
                        })(members[memberIdx++]);
                    }
                }

                function finishLoading() {
                    // 所有成员愿望单加载完成，显示整理数据提示
                    var pp = document.getElementById('familyAnalysisPanel');
                    if (pp) {
                        var nameEl = pp.querySelector('[data-wishlist-loading-name]');
                        var textEl = pp.querySelector('[data-wishlist-loading]');
                        if (nameEl) nameEl.textContent = '愿望单加载完成';
                        if (textEl) textEl.innerHTML = '正在整理 ' + members.length + ' 位成员的愿望单数据…';
                    }
                    var GameList = Object.keys(merged).map(Number);
                    var libSet = {};
                    if (saves.familyGameList && saves.familyGameList.GameList) {
                        saves.familyGameList.GameList.forEach(function(a) { libSet[a] = true; });
                    }
                    GameList.forEach(function(a) { merged[a].inLibrary = !!libSet[a]; });
                    // 先用跨会话元数据缓存补齐缺失条目；数据完整的条目回写缓存保温
                    var metaChanged = false;
                    GameList.forEach(function(a) {
                        var gi = merged[a];
                        // 修复（参考 1.0.8 refreshDynamicFields）：元数据缓存命中仅证明字段齐备，
                        // 价格/折扣/发售状态可能已过期（TTL 最长24h），标记 _fromMetaCache
                        // 供后台 GetItems 批量刷新校正，修复"缓存期内折扣变化不触发重取"问题
                        if (!gi._metaDone && faWlMetaApply(a, gi)) { gi._fromMetaCache = true; return; }
                        if (gi._metaDone && gi.name && gi.name !== ('App ' + a) && faWlMetaUpdate(a, gi)) metaChanged = true;
                    });
                    if (metaChanged) faWlMetaSave();
                    // 排序：多人想要优先 → 家庭库已有 → 折扣 → 名称
                    GameList.sort(function(a, b) {
                        var wDiff = merged[b].wishers.length - merged[a].wishers.length;
                        if (wDiff !== 0) return wDiff;
                        if (merged[a].inLibrary !== merged[b].inLibrary) return merged[a].inLibrary ? 1 : -1;
                        var dDiff = (merged[b].discountPct || 0) - (merged[a].discountPct || 0);
                        if (dDiff !== 0) return dDiff;
                        return (merged[a].name || '').localeCompare(merged[b].name || '', 'zh-CN');
                    });
                    var wlData = { GameList: GameList, GameInfo: merged };
                    wlCache.data = wlData;
                    wlCache.updatedAt = Date.now();
                    // P2-2: 愿望单数据加载完成后标记搜索索引需重建，下次搜索时自动重建
                    _faSearchIndexBuilt = false;
                    // 写入 GM_setValue 持久化缓存（跨页面刷新复用，8小时 TTL）
                    faWlDataSave(wlData, familyGroupId);
                    wlState.loading = false;
                    var p = document.getElementById('familyAnalysisPanel');
                    if (!p) return;
                    var w = p.querySelector('[data-wishlist-content]');
                    if (w) renderWishlistContent(w, wlData);
                    // 后台静默补全缺失的价格/标签
                    backgroundEnrichWishlist(wlData);
                }

                launchNext();
            }

            function backgroundEnrichWishlist(wlData) {
                if (wlState.enriching) return;
                // 补全判定对齐参考脚本 1.0.8/1.0.9——名称占位、发售状态未知（!_releaseKnown）、
                // 价格缺失（免费/确认未发售除外）、标签缺失的条目均需补全
                var needEnrich = wlData.GameList.filter(function(a) {
                    var gi = wlData.GameInfo[a];
                    if (!gi || gi._metaDone) return false;
                    // 名称仍为占位符 → 必须补全（免费游戏也需要补全名称）
                    if (!gi.name || gi.name === ('App ' + a)) return true;
                    // 发售状态未知 → 需补全（否则"即将推出"统计不准确）
                    if (gi._releaseKnown !== true) return true;
                    if (gi.isFree) return false;
                    // 已发售非免费但缺价格 → 需补全（未发售无价格为合法状态，不再重复补全）
                    if (!gi.isComingSoon && (!gi.finalPrice || gi.finalPrice === 0)) return true;
                    // 缺少标签 → 需补全
                    if (!gi.tags || gi.tags.length === 0) return true;
                    return false;
                });
                // 修复（参考 1.0.8 refreshDynamicFields）：元数据缓存命中且字段完备的条目，
                // 价格/折扣/发售状态可能陈旧（TTL 最长24h），一并纳入 GetItems 批量动态刷新（权威覆盖），
                // 但不进 appdetails 兜底阶段
                var needSet = {};
                needEnrich.forEach(function(a) { needSet[a] = true; });
                var dynamicOnly = wlData.GameList.filter(function(a) {
                    var gi = wlData.GameInfo[a];
                    return gi && gi._fromMetaCache && !needSet[a];
                });
                var browseQueue = needEnrich.concat(dynamicOnly);
                if (browseQueue.length === 0) return;
                wlState.enriching = true;
                // 批次刷新节流（最多 1 次/秒），避免批次连续全量重绘造成卡顿/闪烁
                var lastListRender = 0;
                var listRenderTimer = null;
                var metaDirty = false;
                function scheduleListRender() {
                    if (window[activeTabKey] !== 'wishlist') return;
                    var p = document.getElementById('familyAnalysisPanel');
                    if (!p || !p.querySelector('#wl_game_list')) return;
                    var now = Date.now();
                    var doRender = function() {
                        listRenderTimer = null;
                        lastListRender = Date.now();
                        var pp = document.getElementById('familyAnalysisPanel');
                        if (pp && pp.querySelector('#wl_game_list') && window[activeTabKey] === 'wishlist') {
                            renderWishlistGamesList(wlData);
                        }
                    };
                    if (now - lastListRender >= 1000) doRender();
                    else if (!listRenderTimer) listRenderTimer = setTimeout(doRender, 1000 - (now - lastListRender));
                }
                function updateProgressText(done, total) {
                    var p = document.getElementById('familyAnalysisPanel');
                    if (!p) return;
                    var progEl = p.querySelector('[data-wl-enrich-progress]');
                    // 补全完成后立即清空进度文本（原为残留至面板重建）
                    if (progEl) progEl.textContent = (done >= total) ? '' : '补全名称价格中… ' + done + '/' + total;
                }
                // GetItems 阶段应用——价格/折扣/发售状态为权威覆盖（可纠正陈旧缓存与已结束的折扣），
                // 名称在中文界面下始终覆盖（与 v1.54 appdetails 中文名策略一致）
                function applyBrowseResult(aid, r) {
                    var gi = wlData.GameInfo[aid];
                    if (!gi) return;
                    if (r.name) gi.name = r.name;
                    if (r.type) gi.type = r.type;
                    if (typeof r.isFree !== 'undefined') gi.isFree = !!r.isFree;
                    if (r._priceKnown) {
                        gi.finalPrice = r.finalPrice;
                        gi.originalPrice = r.originalPrice;
                        gi.discountPct = r.discountPct;
                        gi.onSale = !!r.onSale;
                    }
                    if (r._releaseKnown) {
                        gi.isComingSoon = !!r.isComingSoon;
                        gi._releaseKnown = true;
                        if (r.releaseDate) gi.releaseDate = r.releaseDate;
                    }
                    gi._fromMetaCache = false;
                    faWlMetaJudgeDone(gi);
                    if (r.name && faWlMetaUpdate(aid, gi)) metaDirty = true;
                }
                // appdetails 阶段应用——沿用原"有值才覆盖"语义，新增发售状态权威写入
                function applyAppDetailsResult(aid, r) {
                    var gi = wlData.GameInfo[aid];
                    if (!gi) return;
                    // 修复：appdetails 使用 l=schinese 请求，返回的为中文名，
                    // 应始终覆盖 SSR/API 返回的英文名，而非仅覆盖占位符。
                    if (r.name) gi.name = r.name;
                    if (r.finalPrice) gi.finalPrice = r.finalPrice;
                    if (r.originalPrice) gi.originalPrice = r.originalPrice;
                    if (r.discountPct) gi.discountPct = r.discountPct;
                    if (r.onSale) gi.onSale = true;
                    if (r.isFree) gi.isFree = true;
                    if (r.type) gi.type = r.type;
                    if (r.tags && r.tags.length > 0) gi.tags = r.tags;
                    // v1.60（参考 1.0.8）：release_date.coming_soon 为权威判定，可回退 true→false
                    if (r._releaseKnown) {
                        gi.isComingSoon = !!r.isComingSoon;
                        gi._releaseKnown = true;
                        if (r.releaseDate) gi.releaseDate = r.releaseDate;
                    }
                    faWlMetaJudgeDone(gi);
                    // 补全成功的条目写入跨会话元数据缓存
                    if (r.name && faWlMetaUpdate(aid, gi)) metaDirty = true;
                }
                function finishEnrich() {
                    wlState.enriching = false;
                    // 补全完成后一次性落盘元数据缓存
                    if (metaDirty) faWlMetaSave();
                    // 补全后同步更新 GM_setValue 持久化缓存（价格/标签/名称等已刷新）
                    if (wlData && wlData.GameList && wlData.GameList.length > 0) {
                        faWlDataSave(wlData, familyGroupId);
                    }
                    updateProgressText(1, 1);
                    // 全部完成：重建整个愿望单面板（刷新KPI和图表）
                    var p = document.getElementById('familyAnalysisPanel');
                    if (!p) return;
                    var w = p.querySelector('[data-wishlist-content]');
                    if (w && window[activeTabKey] === 'wishlist') renderWishlistContent(w, wlData);
                }
                // 三段式（参考 1.0.9 enrichItemsFromAPI）：
                // ① GetItems 批量补全（100个/批、3路并发，含元数据缓存条目的动态刷新）→
                // ② appdetails 仅兜底 GetItems 后仍不完备的少量残余（下架/锁区/缺标签等）
                faWlEnrichFromStoreBrowse(browseQueue,
                    function(processed, total) { updateProgressText(processed, total); },
                    function(batchNew) {
                        for (var aid in batchNew) applyBrowseResult(aid, batchNew[aid]);
                        scheduleListRender();
                    }
                ).then(function() {
                    var leftovers = needEnrich.filter(function(a) {
                        var gi = wlData.GameInfo[a];
                        if (!gi) return false;
                        if (!gi.name || gi.name === ('App ' + a)) return true;
                        if (gi._releaseKnown !== true) return true;
                        if (!gi.isFree && !gi.isComingSoon && !(Number(gi.finalPrice) > 0)) return true;
                        if (!gi.tags || gi.tags.length === 0) return true;
                        return false;
                    });
                    if (leftovers.length === 0) { finishEnrich(); return; }
                    enrichWishlistMeta(leftovers,
                        function(completed, total) { updateProgressText(completed, total); },
                        function(batchNew) {
                            for (var aid in batchNew) applyAppDetailsResult(aid, batchNew[aid]);
                            scheduleListRender();
                        }
                    ).then(finishEnrich);
                });
            }

            // 接入 faComputedCache — wishlist 数据(wlCache.updatedAt)未变直接命中
            function _faWishlistStatsCacheKey(wlData) {
                if (!wlData) return null;
                // wlData 中 GameList 长度 + 价格字段总和 + 类别名作为签名
                var finalSum = 0, discSum = 0, updatedAt = (typeof wlCache !== 'undefined' && wlCache) ? (wlCache.updatedAt || 0) : 0;
                if (wlData.GameList) {
                    for (var i = 0; i < wlData.GameList.length; i++) {
                        var gi = wlData.GameInfo[wlData.GameList[i]];
                        if (gi) {
                            finalSum += Number(gi.finalPrice) || 0;
                            discSum += Number(gi.discountPct) || 0;
                        }
                    }
                }
                return (wlData.GameList ? wlData.GameList.length : 0) + '|' + finalSum + '|' + discSum + '|' + updatedAt;
            }
            function computeWishlistStats(wlData) {
                var key = _faWishlistStatsCacheKey(wlData);
                if (key) {
                    var cached = faComputedCache.get('wlstats_' + key);
                    if (cached) return cached;
                    var v = _computeWishlistStatsRaw(wlData);
                    faComputedCache.set('wlstats_' + key, v);
                    return v;
                }
                return _computeWishlistStatsRaw(wlData);
            }
            function _computeWishlistStatsRaw(wlData) {
                var stats = { total: 0, inLibrary: 0, multiWant: 0, discounted: 0, comingSoon: 0, goty: 0, totalValue: 0, avgPrice: 0, maxDiscount: 0, memberDist: [], tagDist: [], priceBuckets: [], typeDist: [] };
                if (!wlData || !wlData.GameList) return stats;
                var members = saves.familyInfo.family_member || [];
                var idMap = saves.familyInfo.steamIdtoName || {};
                var tagMap = {};
                var typeMap = {};
                var memberCounts = {};
                members.forEach(function(m) { memberCounts[m.steamid] = 0; });
                var paidItems = [];
                stats.total = wlData.GameList.length;
                wlData.GameList.forEach(function(a) {
                    var gi = wlData.GameInfo[a];
                    if (!gi) return;
                    if (gi.inLibrary) stats.inLibrary++;
                    if (gi.wishers && gi.wishers.length > 1) stats.multiWant++;
                    // 修复（参考 1.0.8）：onSale 计入打折（active_discounts 无 pct 的促销此前被漏统）
                    if (gi.discountPct > 0 || gi.onSale) { stats.discounted++; if (gi.discountPct > stats.maxDiscount) stats.maxDiscount = gi.discountPct; }
                    // 即将推出（未发售）统计
                    if (gi.isComingSoon) stats.comingSoon++;
                    // 年度大作命中统计
                    if (faIsGoty(a)) stats.goty++;
                    var p = Number(gi.finalPrice) || 0;
                    if (!gi.isFree && p > 0) { stats.totalValue += p; paidItems.push(p); }
                    if (gi.wishers) gi.wishers.forEach(function(sid) { if (memberCounts[sid] !== undefined) memberCounts[sid]++; });
                    (gi.tags || []).forEach(function(t) { tagMap[t] = (tagMap[t] || 0) + 1; });
                    var tk = wlGetTypeKey(gi.type);
                    typeMap[tk] = (typeMap[tk] || 0) + 1;
                });
                stats.avgPrice = paidItems.length > 0 ? stats.totalValue / paidItems.length : 0;
                stats.memberDist = members.map(function(m) {
                    return { name: m.userName || idMap[m.steamid] || ('ID:' + String(m.steamid).slice(-4)), count: memberCounts[m.steamid] || 0 };
                }).sort(function(a, b) { return b.count - a.count; });
                stats.tagDist = Object.entries(tagMap).map(function(e) { return { name: e[0], count: e[1] }; }).sort(function(a, b) { return b.count - a.count; }).slice(0, 15);
                stats.typeDist = Object.entries(typeMap).map(function(e) { return { key: e[0], count: e[1] }; }).sort(function(a, b) { return b.count - a.count; });
                // 价格区间分布（v1.58 修复：区分"免费"与"价格未知"——
                // isFree=真免费；!isFree 且 price=0 是价格未获取到，二者不能混为一谈）
                // 再区分"未发售"（确认即将推出的无价格游戏不再计入"未知"）
                var buckets = [
                    { label: '免费', count: 0, color: '#6366f1' },
                    { label: '<50', count: 0, color: '#10b981' },
                    { label: '50-100', count: 0, color: '#22c55e' },
                    { label: '100-200', count: 0, color: '#84cc16' },
                    { label: '200-500', count: 0, color: '#f59e0b' },
                    { label: '≥500', count: 0, color: '#ef4444' },
                    { label: '未发售', count: 0, color: '#38bdf8' },
                    { label: '未知', count: 0, color: '#64748b' }
                ];
                wlData.GameList.forEach(function(a) {
                    var gi = wlData.GameInfo[a];
                    if (!gi) return;
                    if (gi.isFree) { buckets[0].count++; return; }
                    var p = Number(gi.finalPrice) || 0;
                    if (p === 0) { if (gi.isComingSoon) buckets[6].count++; else buckets[7].count++; return; }   // 无价格：未发售 vs 未获取到
                    if (p < 50) buckets[1].count++;
                    else if (p < 100) buckets[2].count++;
                    else if (p < 200) buckets[3].count++;
                    else if (p < 500) buckets[4].count++;
                    else buckets[5].count++;
                });
                stats.priceBuckets = buckets;
                return stats;
            }

            function wlGetTypeKey(type) {
                if (!type) return 'other';
                var t = String(type).toLowerCase();
                if (t === 'game' || t === '0') return 'game';
                if (t === 'dlc' || t === '1') return 'dlc';
                if (t === 'software' || t === '2') return 'software';
                return 'other';
            }

            function wlFmtPrice(v) {
                var n = Number(v) || 0;
                if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
                return n.toFixed(2);
            }

            function renderWishlistContent(wlWrap, wlData) {
                var stats = computeWishlistStats(wlData);
                var wlUpdatedText = wlCache.updatedAt ? new Date(wlCache.updatedAt).toLocaleTimeString('zh-CN', { hour12: false }) : '未知';
                var html = '';
                // KPI 行（v1.60：新增"即将推出"卡片；v1.76：新增"年度大作"卡片，7 列布局）
                html += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:10px;">';
                html += buildKpiCard('愿望单总数', stats.total, '#06cfbe', '去重后游戏数', true);
                html += buildKpiCard('家庭已有', stats.inLibrary, '#f59e0b', stats.total > 0 ? (stats.inLibrary / stats.total * 100).toFixed(0) + '% 命中' : '', true);
                html += buildKpiCard('多人想要', stats.multiWant, '#54a0ff', '≥2人共同想要', true);
                html += buildKpiCard('折扣中', stats.discounted, '#2ed573', '最大折扣 ' + stats.maxDiscount + '%', true);
                html += buildKpiCard('即将推出', stats.comingSoon, '#38bdf8', '未发售游戏', true);
                html += buildKpiCard('年度大作', stats.goty, '#f59e0b', '命中年度大作', true);
                html += buildKpiCard('总价值', faCurrency.symbol + wlFmtPrice(stats.totalValue), '#ff6b6b', '均价 ' + faCurrency.symbol + wlFmtPrice(stats.avgPrice), true);
                html += '</div>';
                // 工具栏
                html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">';
                html += '<span style="font-size:11px;color:#64748b;">更新于 ' + wlUpdatedText + '</span>';
                html += '<button id="btn_refresh_wishlist" class="fa-btn-green fa-btn-sm">刷新愿望单</button>';
                html += '<span data-wl-enrich-progress style="font-size:11px;color:#06cfbe;"></span>';
                html += '<div style="flex:1;"></div>';
                // 筛选按钮（v1.60：新增"即将推出"筛选项；v1.76：新增"年度大作"筛选项）
                var filters = [['all','全部'],['inLibrary','家庭已有'],['multiWant','多人想要'],['discount','折扣中'],['soon','即将推出'],['goty','年度大作']];
                filters.forEach(function(f) {
                    var active = wlState.filter === f[0];
                    html += '<button data-wl-filter="' + f[0] + '" style="background:' + (active ? 'rgba(6,207,190,0.2)' : 'rgba(255,255,255,0.04)') + ';border:1px solid ' + (active ? '#06cfbe40' : 'rgba(255,255,255,0.08)') + ';color:' + (active ? '#06cfbe' : '#8097a8') + ';padding:3px 10px;border-radius:4px;cursor:pointer;font-size:11px;">' + f[1] + '</button>';
                });
                html += '</div>';
                // 多人想要二级筛选所需——统计各愿望人数（2~6）对应的游戏数
                var isMultiWant = wlState.filter === 'multiWant';
                var wisherCounts = {};
                if (isMultiWant) {
                    wlData.GameList.forEach(function(a) {
                        var gi = wlData.GameInfo[a];
                        if (!gi || !gi.wishers) return;
                        var n = gi.wishers.length;
                        if (n >= 2 && n <= 6) wisherCounts[n] = (wisherCounts[n] || 0) + 1;
                    });
                }
                // 主体两栏
                html += '<div style="display:flex;gap:10px;align-items:flex-start;">';
                html += '<div style="width:274px;flex-shrink:0;display:flex;flex-direction:column;gap:12px;">';
                // 成员愿望单分布（v1.58：名称前增加首字头像；v1.66：改用 buildBarChart({avatar:true})）
                html += buildBarChart('成员愿望单分布', stats.memberDist.map(function(m) { return { name: m.name, value: m.count }; }), '#06cfbe', { avatar: true });
                // 热门标签 TOP 10
                var tagItems = stats.tagDist.slice(0, 10).map(function(t) { return { name: t.name, value: t.count }; });
                if (tagItems.length > 0) html += buildBarChart('热门标签 TOP 10', tagItems, '#54a0ff');
                // 价格区间分布（环形图）
                html += buildDonutChart('价格区间分布', stats.priceBuckets);
                // 移除类型分布横向图（基本都是游戏，意义不大）
                html += '</div>';
                // 右侧游戏列表
                html += '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;">';
                // 搜索框 + 二级筛选标签 + 视图切换同一行
                // 多人想要时搜索框缩短给二级标签让位；切换到其他筛选项时二级标签隐藏、搜索框恢复默认长度
                var searchFlex = isMultiWant ? '0 0 150px' : '1 1 auto';
                html += '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">';
                html += '<input id="wl_search" type="text" placeholder="搜索游戏名称或 AppID…" value="' + faEscAttr(wlState.search) + '" style="background:rgba(0,0,0,0.3);border:1px solid rgba(255,255,255,0.1);color:#c6d4df;padding:6px 12px;border-radius:6px;font-size:12px;flex:' + searchFlex + ';min-width:0;box-sizing:border-box;" onfocus="this.style.borderColor=\'#06cfbe60\'" onblur="this.style.borderColor=\'rgba(255,255,255,0.1)\'">';
                // 二级筛选标签（仅多人想要时显示）
                if (isMultiWant) {
                    var subTags = [['0','全部'],['2','2人'],['3','3人'],['4','4人'],['5','5人'],['6','6人']];
                    var subTagsHtml = subTags.map(function(t) {
                        var val = parseInt(t[0]);
                        var enabled = val === 0 ? stats.multiWant > 0 : (wisherCounts[val] || 0) > 0;
                        var active = wlState.subFilter === val;
                        var cls = 'fa-wl-subtag' + (active ? ' active' : '') + (enabled ? '' : ' disabled');
                        return '<button class="' + cls + '" data-wl-sub="' + val + '"' + (enabled ? '' : ' disabled') + '>' + t[1] + '</button>';
                    }).join('');
                    html += '<div class="fa-wl-subtags" id="wl_subtags">' + subTagsHtml + '</div>';
                }
                // 视图切换（列表 / 封面）
                var isList = wlState.viewMode !== 'cover';
                html += '<div class="fa-wl-view-toggle" style="flex-shrink:0;">'
                    + '<button class="fa-wl-view-btn' + (isList ? ' active' : '') + '" data-wl-view="list" title="列表视图">'
                    + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>'
                    + '<span>列表</span></button>'
                    + '<button class="fa-wl-view-btn' + (!isList ? ' active' : '') + '" data-wl-view="cover" title="封面视图">'
                    + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
                    + '<span>封面</span></button>'
                    + '</div>';
                html += '</div>';
                // 游戏列表容器
                html += '<div id="wl_game_list"></div>';
                html += '</div>';
                html += '</div>';
                wlWrap.innerHTML = html;
                // 绑定事件
                var refreshBtn = wlWrap.querySelector('#btn_refresh_wishlist');
                if (refreshBtn) refreshBtn.addEventListener('click', function() {
                    wlCache.data = null; wlCache.updatedAt = 0;
                    // 同步清除 GM_setValue 持久化缓存
                    faWlDataClear();
                    faToast.info('正在刷新家庭愿望单…');
                    renderWishlistTab();
                });
                var searchInput = wlWrap.querySelector('#wl_search');
                if (searchInput) {
                    var searchTimer = null;
                    searchInput.addEventListener('input', function(e) {
                        clearTimeout(searchTimer);
                        var val = e.target.value;
                        searchTimer = setTimeout(function() {
                            wlState.search = val;
                            wlState.page = 1;
                            renderWishlistGamesList(wlData);
                        }, 200);
                    });
                }
                wlWrap.querySelectorAll('[data-wl-filter]').forEach(function(btn) {
                    btn.addEventListener('click', function() {
                        wlState.filter = btn.getAttribute('data-wl-filter');
                        wlState.page = 1;
                        wlState.subFilter = 0;   // 切换主筛选项时重置二级筛选
                        renderWishlistContent(wlWrap, wlData);
                    });
                });
                // 二级筛选标签——仅刷新游戏列表（轻量，不重建仪表盘）
                wlWrap.querySelectorAll('.fa-wl-subtag').forEach(function(btn) {
                    if (btn.disabled) return;
                    btn.addEventListener('click', function() {
                        wlState.subFilter = parseInt(btn.getAttribute('data-wl-sub')) || 0;
                        wlState.page = 1;
                        wlWrap.querySelectorAll('.fa-wl-subtag').forEach(function(t) {
                            t.classList.toggle('active', parseInt(t.getAttribute('data-wl-sub')) === wlState.subFilter);
                        });
                        renderWishlistGamesList(wlData);
                    });
                });
                // 视图切换——仅刷新游戏列表
                wlWrap.querySelectorAll('[data-wl-view]').forEach(function(btn) {
                    btn.addEventListener('click', function() {
                        var mode = btn.getAttribute('data-wl-view');
                        if (mode === wlState.viewMode) return;
                        wlState.viewMode = mode;
                        GM_setValue('faWlViewMode', mode);
                        wlState.page = 1;
                        wlWrap.querySelectorAll('[data-wl-view]').forEach(function(b) {
                            b.classList.toggle('active', b.getAttribute('data-wl-view') === mode);
                        });
                        renderWishlistGamesList(wlData);
                    });
                });
                renderWishlistGamesList(wlData);
            }

            function buildKpiCard(label, value, color, sub, compact) {
                // compact = 单行紧凑卡（数值 + 标签，无第二行单位说明）；
                // 副标题不丢，收进 title 悬浮提示，需要时仍可看到口径。
                if (compact) {
                    return '<div title="' + faEscAttr(label + (sub ? ' · ' + sub : '')) + '" style="background:linear-gradient(135deg,' + color + '20 0%,' + color + '08 100%);border:1px solid ' + color + '30;border-radius:8px;padding:5px 5px 4px;text-align:center;">'
                        + '<div style="font-size:18px;font-weight:700;color:' + color + ';line-height:1.15;">' + value + '</div>'
                        + '<div style="font-size:10px;line-height:1.35;color:#8097a8;">' + label + '</div>'
                        + '</div>';
                }
                return '<div style="background:linear-gradient(135deg,' + color + '20 0%,' + color + '08 100%);border:1px solid ' + color + '30;border-radius:8px;padding:8px 6px;text-align:center;">'
                    + '<div style="font-size:20px;font-weight:700;color:' + color + ';line-height:1.2;">' + value + '</div>'
                    + '<div style="font-size:10px;color:#8097a8;">' + label + '</div>'
                    + (sub ? '<div style="font-size:9px;color:#64748b;margin-top:2px;">' + sub + '</div>' : '')
                    + '</div>';
            }

            // 合并 buildBarChart 与 buildMemberBarChart，通过 opts.avatar 控制头像显示
            function buildBarChart(title, items, color, opts) {
                opts = opts || {};
                var showAvatar = opts.avatar || false;
                if (!items || items.length === 0) return '';
                var max = 1;
                items.forEach(function(i) { if (i.value > max) max = i.value; });
                var gap = showAvatar ? '3px' : '6px';
                var nameW = showAvatar ? '64px' : '76px';
                var minW = showAvatar ? '30px' : '40px';
                var rows = '';
                items.forEach(function(i) {
                    var pct = max > 0 ? (i.value / max * 100) : 0;
                    var barPct = i.value > 0 ? Math.max(3, pct) : 0;
                    var avatarHtml = showAvatar ? faNameAvatarHtml(i.name, 18, 'margin-right:5px;') : '';
                    rows += '<div style="display:flex;align-items:center;gap:' + gap + ';margin-bottom:8px;">'
                        + avatarHtml
                        + '<span style="flex-shrink:0;width:' + nameW + ';font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + faEscAttr(i.name) + '">' + faEsc(i.name) + '</span>'
                        + '<div style="flex:1;height:9px;background:rgba(255,255,255,0.05);border-radius:4px;overflow:hidden;min-width:' + minW + ';">'
                        + '<div style="height:100%;width:' + barPct.toFixed(1) + '%;background:' + color + ';border-radius:4px;transition:width 0.4s ease;"></div></div>'
                        + '<span style="flex-shrink:0;min-width:28px;text-align:right;font-size:11px;font-weight:600;color:#c6d4df;">' + i.value + '</span>'
                        + '</div>';
                });
                return '<div style="background:rgba(15,23,42,0.4);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:12px 12px 4px;">'
                    + '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:10px;">' + title + '</div>'
                    + rows + '</div>';
            }

            function buildDonutChart(title, buckets) {
                if (!buckets || buckets.length === 0) return '';
                var total = 0;
                buckets.forEach(function(b) { total += b.count; });
                if (total === 0) return '';
                var size = 100, cx = size / 2, cy = size / 2;
                var outerR = 42, innerR = 26;
                var startAngle = -Math.PI / 2;
                var activeBuckets = buckets.filter(function(b) { return b.count > 0; });
                var isSingle = activeBuckets.length === 1;
                var arcs = '';
                var legend = '';
                buckets.forEach(function(b) {
                    if (b.count === 0) {
                        legend += '<div style="display:flex;align-items:center;gap:5px;font-size:10px;opacity:0.4;">'
                            + '<span style="width:9px;height:9px;border-radius:2px;background:' + b.color + ';flex-shrink:0;"></span>'
                            + '<span style="color:#64748b;flex:1;white-space:nowrap;">' + b.label + '</span>'
                            + '<span style="color:#475569;font-weight:600;">0</span>'
                            + '</div>';
                        return;
                    }
                    var pct = b.count / total;
                    if (isSingle) {
                        arcs += '<path d="M' + cx + ',' + (cy - outerR) + ' A' + outerR + ',' + outerR + ' 0 1 1 ' + (cx - 0.01) + ',' + (cy - outerR) + ' Z" fill="' + b.color + '"/>'
                            + '<path d="M' + cx + ',' + (cy - innerR) + ' A' + innerR + ',' + innerR + ' 0 1 0 ' + (cx - 0.01) + ',' + (cy - innerR) + ' Z" fill="#1b2838"/>';
                    } else {
                        var endAngle = startAngle + pct * 2 * Math.PI;
                        var x1 = cx + outerR * Math.cos(startAngle);
                        var y1 = cy + outerR * Math.sin(startAngle);
                        var x2 = cx + outerR * Math.cos(endAngle);
                        var y2 = cy + outerR * Math.sin(endAngle);
                        var x3 = cx + innerR * Math.cos(endAngle);
                        var y3 = cy + innerR * Math.sin(endAngle);
                        var x4 = cx + innerR * Math.cos(startAngle);
                        var y4 = cy + innerR * Math.sin(startAngle);
                        var largeArc = pct > 0.5 ? 1 : 0;
                        arcs += '<path d="M' + x1.toFixed(2) + ',' + y1.toFixed(2)
                            + ' A' + outerR + ',' + outerR + ' 0 ' + largeArc + ' 1 ' + x2.toFixed(2) + ',' + y2.toFixed(2)
                            + ' L' + x3.toFixed(2) + ',' + y3.toFixed(2)
                            + ' A' + innerR + ',' + innerR + ' 0 ' + largeArc + ' 0 ' + x4.toFixed(2) + ',' + y4.toFixed(2)
                            + ' Z" fill="' + b.color + '" stroke="#1b2838" stroke-width="1"/>';
                        startAngle = endAngle;
                    }
                    legend += '<div style="display:flex;align-items:center;gap:5px;font-size:10px;">'
                        + '<span style="width:9px;height:9px;border-radius:2px;background:' + b.color + ';flex-shrink:0;"></span>'
                        + '<span style="color:#94a3b8;flex:1;white-space:nowrap;">' + b.label + '</span>'
                        + '<span style="color:#c6d4df;font-weight:600;">' + b.count + '</span>'
                        + '</div>';
                });
                return '<div style="background:rgba(15,23,42,0.4);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:12px;">'
                    + '<div style="font-size:13px;font-weight:600;color:#c7d5e0;margin-bottom:10px;">' + title + '</div>'
                    + '<div style="display:flex;gap:10px;align-items:center;">'
                    + '<div style="flex-shrink:0;">'
                    + '<svg viewBox="0 0 ' + size + ' ' + size + '" width="88" height="88" style="display:block;">'
                    + arcs
                    + '<text x="' + cx + '" y="' + (cy + 1) + '" text-anchor="middle" fill="#c6d4df" font-size="16" font-weight="700">' + total + '</text>'
                    + '<text x="' + cx + '" y="' + (cy + 12) + '" text-anchor="middle" fill="#64748b" font-size="7">总数</text>'
                    + '</svg>'
                    + '</div>'
                    + '<div style="flex:1;display:flex;flex-direction:column;gap:4px;min-width:0;">' + legend + '</div>'
                    + '</div></div>';
            }

            function getFilteredWishlist(wlData) {
                if (!wlData || !wlData.GameList || !wlData.GameInfo) return [];
                var q = wlState.search.trim().toLowerCase();
                var libSet = {};
                if (saves.familyGameList && saves.familyGameList.GameList) {
                    saves.familyGameList.GameList.forEach(function(a) { libSet[a] = true; });
                }
                return wlData.GameList.filter(function(a) {
                    var gi = wlData.GameInfo[a];
                    if (!gi) return false;
                    if (q && !String(gi.name || '').toLowerCase().includes(q) && !String(a).includes(q)) return false;
                    if (wlState.filter === 'inLibrary' && !gi.inLibrary) return false;
                    if (wlState.filter === 'multiWant') {
                        var wc = (gi.wishers && gi.wishers.length) || 0;
                        if (wc < 2) return false;
                        // 二级筛选——subFilter=0 表示全部（≥2），否则精确匹配人数
                        if (wlState.subFilter > 0 && wc !== wlState.subFilter) return false;
                    }
                    // 修复（参考 1.0.8）：onSale 计入折扣中筛选（与统计口径一致）
                    if (wlState.filter === 'discount' && !(gi.discountPct > 0 || gi.onSale)) return false;
                    // 即将推出（未发售）筛选
                    if (wlState.filter === 'soon' && !gi.isComingSoon) return false;
                    // 年度大作筛选——仅显示命中年度大作数据的愿望单游戏
                    if (wlState.filter === 'goty' && !faIsGoty(a)) return false;
                    return true;
                });
            }

            // 价格 HTML（列表/封面视图共用）
            function wlPriceHtml(gi) {
                var curSym = faCurrency.symbol;
                // 确认未发售且无价格的游戏显示"即将推出"（原为空白，与价格未获取到无法区分）；
                // 未发售免费游戏同属此类（"免费"标签留给已发售免费游戏）
                if (gi.isComingSoon && !(gi.finalPrice > 0)) return '<span style="color:#38bdf8;font-size:10px;font-weight:600;white-space:nowrap;">即将推出</span>';
                if (gi.isFree) return '<span style="color:#a78bfa;font-size:10px;font-weight:600;white-space:nowrap;">免费</span>';
                if (gi.finalPrice > 0) {
                    var fp = Number(gi.finalPrice) || 0;
                    if (gi.discountPct > 0) {
                        // 有折扣时仅显示折扣价 + 折扣徽章，不再展示划线原价，节省空间
                        return '<span style="color:#fbbf24;font-size:10px;font-weight:600;white-space:nowrap;">' + curSym + (isNaN(fp) ? '0.00' : fp.toFixed(2)) + '</span>'
                            + '<span style="color:#2ed573;font-size:9px;font-weight:600;white-space:nowrap;">-' + gi.discountPct + '%</span>';
                    }
                    // onSale 但无折扣百分比（active_discounts 类促销）显示"促销"标记
                    var saleTag = (gi.onSale && !(gi.discountPct > 0))
                        ? '<span style="color:#2ed573;font-size:9px;font-weight:600;white-space:nowrap;">促销</span>' : '';
                    return '<span style="color:#c6d4df;font-size:10px;font-weight:600;white-space:nowrap;">' + curSym + (isNaN(fp) ? '0.00' : fp.toFixed(2)) + '</span>' + saleTag;
                }
                return '';
            }

            // 封面视图成员头像 HTML——名称首字头像 + 堆叠效果
            // 改走统一头像栈组件（最多 3 个 + 溢出气泡），与共享预测/共享详情/游玩动态同源
            function wlWisherAvatarsHtml(gi, idMap) {
                var wishers = gi.wishers || [];
                if (wishers.length === 0) return '';
                return faAvatarStackHtml(wishers, {
                    max: 3, size: 16, overlap: 6, ring: '#0f172a',
                    className: 'fa-avatar-stack fa-wl-cover-avatars',
                    idMap: idMap
                });
            }

            function renderWishlistGamesList(wlData) {
                var listEl = panel.querySelector('#wl_game_list');
                if (!listEl || !wlData) return;
                var filtered = getFilteredWishlist(wlData);
                var total = filtered.length;
                // 列表视图每页 30，封面视图每页 24（6 行×4 列）
                var pageSize = wlState.viewMode === 'cover' ? 24 : 30;
                var totalPages = Math.max(1, Math.ceil(total / pageSize));
                if (wlState.page > totalPages) wlState.page = totalPages;
                if (wlState.page < 1) wlState.page = 1;
                var start = (wlState.page - 1) * pageSize;
                var end = Math.min(start + pageSize, total);
                var pageItems = filtered.slice(start, end);
                var idMap = saves.familyInfo.steamIdtoName || {};
                var growthColors = ['#06cfbe', '#54a0ff', '#ff9f43', '#2ed573', '#ff6b6b', '#a29bfe'];
                var isCover = wlState.viewMode === 'cover';
                // 分页按钮/徽章/卡片/游戏名链接改用 fa-global-style 中的 CSS 类，仅保留动态颜色内联
                var pgBtn = function(page, label, disabled) {
                    return '<button class="fa-wl-pgbtn" data-wl-page="' + page + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
                };
                // 分页信息
                var html = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-wrap:wrap;gap:4px;">'
                    + '<span style="font-size:11px;color:#8097a8;">共 <b style="color:#c6d4df;">' + total + '</b> 个 · 第 <b style="color:#06cfbe;">' + wlState.page + '/' + totalPages + '</b> 页</span>'
                    + '<div style="display:flex;gap:3px;">'
                    + pgBtn(wlState.page - 1, '上一页', wlState.page <= 1)
                    + pgBtn(wlState.page + 1, '下一页', wlState.page >= totalPages)
                    + '</div></div>';
                if (pageItems.length === 0) {
                    html += '<div style="text-align:center;padding:30px 20px;color:#64748b;font-size:12px;">没有符合条件的游戏</div>';
                } else if (isCover) {
                    // ---- v1.58 封面视图：4 列精简卡片，含成员头像 ----
                    html += '<div class="fa-wl-cover-grid">';
                    pageItems.forEach(function(aid) {
                        var gi = wlData.GameInfo[aid];
                        if (!gi) return;
                        var wantCount = (gi.wishers && gi.wishers.length) || 0;
                        var nameStyle = (!gi.name || gi.name === ('App ' + aid)) ? ' style="color:#64748b;font-style:italic;font-weight:400;"' : '';
                        html += '<div class="fa-wl-cover-card"' + (gi.inLibrary ? ' style="opacity:0.7;"' : '') + '>'
                            + '<div class="fa-wl-cover-cap-wrap" onclick="window.open(\'https://store.steampowered.com/app/' + aid + '\',\'_blank\')">'
                            + '<img data-fa-cover="' + aid + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" class="fa-wl-cover-cap">'
                            + (wantCount > 0 ? '<span class="fa-wl-cover-want-badge">' + wantCount + '人想要</span>' : '')
                            + (gi.inLibrary ? '<span class="fa-wl-cover-lib-badge">已有</span>' : '')
                            + (gi.isComingSoon ? '<span class="fa-wl-cover-soon-badge">即将推出</span>' : '')
                            + (faIsGoty(aid) ? '<span class="fa-wl-cover-goty-badge">年度大作</span>' : '')
                            + '</div>'
                            + '<div class="fa-wl-cover-info">'
                            + '<a class="fa-wl-cover-name" href="https://store.steampowered.com/app/' + aid + '" target="_blank"' + nameStyle + '>' + faEsc(gi.name) + '</a>'
                            + '<div class="fa-wl-cover-bottom">'
                            + '<span style="display:flex;align-items:center;gap:3px;min-width:0;overflow:hidden;">' + wlPriceHtml(gi) + faWlCurveBtnHtml(aid, gi.name, gi.originalPrice, gi.finalPrice) + '</span>'
                            + wlWisherAvatarsHtml(gi, idMap)
                            + '</div>'
                            + '</div>'
                            + '</div>';
                    });
                    html += '</div>';
                    if (totalPages > 1) {
                        html += '<div style="display:flex;align-items:center;justify-content:center;gap:3px;margin-top:6px;">'
                            + pgBtn(1, '首页', wlState.page <= 1)
                            + pgBtn(wlState.page - 1, '上一页', wlState.page <= 1)
                            + pgBtn(wlState.page + 1, '下一页', wlState.page >= totalPages)
                            + pgBtn(totalPages, '末页', wlState.page >= totalPages)
                            + '</div>';
                    }
                } else {
                    // ---- 列表视图（2 列紧凑卡片）----
                    html += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:5px;">';
                    pageItems.forEach(function(aid) {
                        var gi = wlData.GameInfo[aid];
                        if (!gi) return;
                        var wisherBadges = (gi.wishers || []).map(function(sid, idx) {
                            var c = growthColors[idx % growthColors.length];
                            var nm = idMap[sid] || ('ID:' + String(sid).slice(-4));
                            return '<span class="fa-wl-badge" style="color:' + c + ';background:' + c + '12;">' + faEsc(nm) + '</span>';
                        }).join('');
                        var libBadge = gi.inLibrary ? '<span class="fa-wl-badge" style="color:#06cfbe;background:#06cfbe15;">已有</span>' : '';
                        var wantBadge = (gi.wishers && gi.wishers.length > 0)
                            ? '<span class="fa-wl-badge" style="color:#54a0ff;background:#54a0ff15;">' + gi.wishers.length + '人想要</span>'
                            : '';
                        // 预购（未发售但有价格）游戏显示"即将推出"徽章（无价格的已由 wlPriceHtml 展示）
                        var soonBadge = (gi.isComingSoon && gi.finalPrice > 0) ? '<span class="fa-wl-badge" style="color:#38bdf8;background:#38bdf815;">即将推出</span>' : '';
                        // 年度大作徽章
                        var gotyBadge = faIsGoty(aid) ? '<span class="fa-wl-badge" style="color:#f59e0b;background:linear-gradient(135deg,#f59e0b20,#ef444420);font-weight:600;">年度大作</span>' : '';
                        var tagsHtml = (gi.tags || []).slice(0, 2).map(function(t) {
                            return '<span class="fa-wl-badge" style="color:#64748b;background:rgba(255,255,255,0.04);">' + faEsc(t) + '</span>';
                        }).join('');
                        html += '<div class="fa-wl-card"' + (gi.inLibrary ? ' style="opacity:0.6;"' : '') + '>'
                            + '<img data-fa-cover="' + aid + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" style="width:28px;height:28px;border-radius:4px;flex-shrink:0;object-fit:cover;background:#1b2838;">'
                            + '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;">'
                            // 第一行：游戏名称（左）+ 价格/已有/N人想要（右侧对齐）
                            + '<div style="display:flex;align-items:center;gap:4px;min-width:0;">'
                            // 占位名称（App xxxxxx）以暗色斜体显示，与已获取的真实名称明确区分
                            + '<a class="fa-wl-name" href="https://store.steampowered.com/app/' + aid + '" target="_blank"' + ((!gi.name || gi.name === ('App ' + aid)) ? ' style="color:#64748b;font-style:italic;font-weight:400;"' : '') + '>' + faEsc(gi.name) + '</a>'
                            + '<span style="margin-left:auto;display:flex;align-items:center;gap:3px;flex-shrink:0;">' + wlPriceHtml(gi) + faWlCurveBtnHtml(aid, gi.name, gi.originalPrice, gi.finalPrice) + soonBadge + gotyBadge + libBadge + wantBadge + '</span>'
                            + '</div>'
                            // 第二行：成员名 + 标签
                            + '<div style="display:flex;align-items:center;gap:2px;flex-wrap:wrap;min-width:0;overflow:hidden;">' + wisherBadges + tagsHtml + '</div>'
                            + '</div>'
                            + '</div>';
                    });
                    html += '</div>';
                    // 底部分页
                    if (totalPages > 1) {
                        html += '<div style="display:flex;align-items:center;justify-content:center;gap:3px;margin-top:6px;">'
                            + pgBtn(1, '首页', wlState.page <= 1)
                            + pgBtn(wlState.page - 1, '上一页', wlState.page <= 1)
                            + pgBtn(wlState.page + 1, '下一页', wlState.page >= totalPages)
                            + pgBtn(totalPages, '末页', wlState.page >= totalPages)
                            + '</div>';
                    }
                }
                listEl.innerHTML = html;
                // 绑定分页
                listEl.querySelectorAll('[data-wl-page]').forEach(function(btn) {
                    if (btn.disabled) return;
                    btn.addEventListener('click', function() {
                        var np = parseInt(btn.getAttribute('data-wl-page'));
                        if (np >= 1) { wlState.page = np; renderWishlistGamesList(wlData); }
                    });
                });
                // 异步加载游戏中文名，覆盖 SSR/API 返回的英文名（列表 + 封面视图名称链接）
                listEl.querySelectorAll('.fa-wl-name, .fa-wl-cover-name').forEach(function(el) {
                    var href = el.getAttribute('href') || '';
                    var m = href.match(/\/app\/(\d+)/);
                    if (!m) return;
                    var aid = m[1];
                    var gi = wlData.GameInfo[aid];
                    faLoadGameZhName(el, aid, gi ? (gi.name || '') : '');
                });
                // 多 CDN 封面图 fallback（参考 steam-friend-manager dashLoadCapsule）
                listEl.querySelectorAll('img[data-fa-cover]').forEach(function(img) {
                    faLoadCover(img, img.getAttribute('data-fa-cover'));
                });
                // 封面视图成员头像已改为名称首字头像（纯 CSS 渲染，无需异步加载）
            }

            // 共享游戏总数 / 人均贡献游戏数 / 近 30 天新增 / 全家共有(≥3人) 已提升为顶部概览卡，
            //   左侧 KPI 列只保留互补维度（独占 / 多人共享≥2 / 独占率），避免同一数字出现两次。
            const kpiDefs = [
                { label: '独占贡献游戏', value: singleOwnerCount, color: '#ff9f43', sub: '仅 1 人拥有' },
                { label: '多人共享游戏', value: multiOwnerCount, color: '#a78bfa', sub: totalGames > 0 ? '≥2人共同拥有 · ' + (multiOwnerCount / totalGames * 100).toFixed(0) + '% 共享率' : '' },
                { label: '独占率', value: (totalGames > 0 ? (singleOwnerCount / totalGames * 100).toFixed(0) : 0) + '%', color: '#ffcd56', sub: '独占/总数' }
            ];
            const kpiColHtml = kpiDefs.map(k =>
                '<div style="background:rgba(15,23,42,0.6);border:1px solid ' + k.color + '30;border-radius:8px;padding:6px 10px;" title="' + k.sub + '">'
                + '<div style="font-size:16px;font-weight:700;color:' + k.color + ';line-height:1.2;">' + k.value + '</div>'
                + '<div style="font-size:10px;color:#8097a8;">' + k.label + '</div>'
                + '</div>'
            ).join('');

            // 首页增加"我加入家庭组的时间"卡片（参考截图设计：心形图标 + 加入日期 + 已加入天数）
            // 调整文案为"我于 XXXX 加入家庭组"，底部增加"查看我的贡献"按钮
            var myJoinHtml = '';
            var mySidForJoin = saves.steamid || '';
            try {
                var myMember = (saves.familyInfo.family_member || []).find(function(m) { return m.steamid == mySidForJoin; });
                if (myMember) {
                    var myJoinTs = myMember.time_joined || 0;
                    var myJoinDateStr = myJoinTs > 0
                        ? new Date(myJoinTs * 1000).toLocaleDateString('zh-CN')
                        : '未知';
                    var myJoinDays = myJoinTs > 0
                        ? Math.floor((Date.now() - myJoinTs * 1000) / 86400000)
                        : 0;
                    var myName = myMember.userName || (saves.familyInfo.steamIdtoName || {})[mySidForJoin] || '我';
                    // 紧凑垂直卡片，文案精简为"我于 XXXX 加入"，底部增加"查看我的贡献"按钮
                    myJoinHtml = '<div style="text-align:center;background:linear-gradient(135deg,rgba(168,85,247,0.12) 0%,rgba(59,130,246,0.08) 100%);border:1px solid rgba(168,85,247,0.2);border-radius:10px;padding:8px 6px;margin-bottom:6px;">'
                        + '<div style="display:flex;align-items:center;justify-content:center;gap:4px;margin-bottom:4px;white-space:nowrap;">'
                        + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
                        + '<span style="font-size:10px;color:#c6d4df;white-space:nowrap;">我于 <span style="color:#06cfbe;font-weight:600;">' + myJoinDateStr + '</span> 加入</span>'
                        + '</div>'
                        + '<div style="font-size:20px;color:#06cfbe;font-weight:700;line-height:1.2;">' + myJoinDays + '<span style="font-size:10px;color:#8097a8;font-weight:400;"> 天</span></div>'
                        + '<div style="margin-top:4px;display:flex;justify-content:center;">' + faNameAvatarHtml(myName, 24, 'border:2px solid rgba(168,85,247,0.4);', mySidForJoin) + '</div>'
                        // 查看我的贡献按钮
                        + '<button id="faViewMyContrib" style="margin-top:6px;width:100%;background:linear-gradient(135deg,rgba(6,207,190,0.25) 0%,rgba(168,85,247,0.15) 100%);border:1px solid rgba(6,207,190,0.35);color:#06cfbe;padding:5px 8px;border-radius:6px;font-size:10px;font-weight:600;cursor:pointer;transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:3px;" onmouseover="this.style.borderColor=\'rgba(6,207,190,0.6)\';this.style.background=\'linear-gradient(135deg,rgba(6,207,190,0.35) 0%,rgba(168,85,247,0.2) 100%)\'" onmouseout="this.style.borderColor=\'rgba(6,207,190,0.35)\';this.style.background=\'linear-gradient(135deg,rgba(6,207,190,0.25) 0%,rgba(168,85,247,0.15) 100%)\'">'
                        + '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
                        + '查看我的贡献</button>'
                        + '</div>';
                }
            } catch(e){console.warn('[FA]', e)}

            // ===================== 「共享预测」标签页（v1.62 共享冷却 + v2.35 加入预测 合并） =====================
            // 为什么合并：两个旧标签页回答的是同一类问题——「这份家庭共享库，我现在能玩到什么 / 别人加入后能带来什么」。
            //   拆成两个一级 tab 的代价是：默认页是空输入框（预测），真正高频的"能借什么"要再点一次；
            //   且两页各有一套工具栏/说明/分页，视觉噪音大。
            // 合并后的结构：
            //   [我的可共享]  ← 默认，四列紧凑封面 + 分页 + 列表视图，冷却中的游戏置顶
            //   [好友库预测]  ← 二级视图，复用 v2.35 的 faFit* 数据层，只重排 UI
            // 实现纪律：
            //   1) 工具栏只渲染一次，搜索/翻页/切视图只重绘 #fa_share_body（输入框不失焦）；
            //   2) 冷却记录仍走 faCooldown* 持久层（IDB + GM 双写），不新增第二份状态；
            //   3) 四列网格每页 16 款（4×4），列表视图共用同一页数据与筛选条件。
            var faShareMode = 'share';                                  // share | fit
            var faShareState = { search: '', page: 1, goty: false, view: 'grid' };
            var FA_SHARE_PAGE_SIZE = 16;                                // 4 列 × 4 行

            // 我能共享到的游戏 = 家庭库中 owners 不含自己的游戏
            function faShareSharedGames() {
                var gameInfo = (saves && saves.familyGameList && saves.familyGameList.GameInfo) ? saves.familyGameList.GameInfo : {};
                var gameList = (saves && saves.familyGameList && saves.familyGameList.GameList) ? saves.familyGameList.GameList : [];
                var me = saves ? saves.steamid : '';
                return gameList.filter(function (id) {
                    var gi = gameInfo[id];
                    return gi && Array.isArray(gi.owners) && gi.owners.length > 0 && !gi.owners.includes(me);
                });
            }

            // 拥有者头像堆叠（v2.43：统一走 faAvatarStackHtml；最多 3 个 + 溢出计数）
            function faShareOwnerAvatars(owners, idMap, size) {
                if (!owners || !owners.length) return '';
                return faAvatarStackHtml(owners, {
                    max: 3, size: size || 16, overlap: 5, ring: '#131d2b',
                    className: 'fa-avatar-stack fa-share-owners',
                    moreClass: 'fa-share-owners-more',
                    idMap: idMap
                });
            }

            // 单张卡片（grid）—— 封面 + 名称叠在封面上 + 一行操作；比旧版少一行，四列仍可读
            function faShareCardHtml(appid, gi, opt) {
                opt = opt || {};
                var idMap = opt.idMap || {};
                var name = (gi && gi.name) ? gi.name : ('App ' + appid);
                var cooling = opt.status === 'cooling';
                var goty = faIsGoty(appid) ? '<span class="fa-share-goty">年度大作</span>' : '';
                var footLeft, footRight;
                if (cooling) {
                    footLeft = '<span class="fa-share-cd" data-fa-cd-remaining="' + opt.cooldownEndsAt + '">剩余 ' + faCooldownFormat(opt.cooldownEndsAt - opt.now) + '</span>';
                    footRight = '<button type="button" class="fa-share-act is-end" data-fa-cd-end="' + appid + '">归还</button>';
                } else {
                    footLeft = faShareOwnerAvatars(gi && gi.owners, idMap, 16);
                    footRight = '<button type="button" class="fa-share-act" data-fa-cd-borrow="' + appid + '" title="标记为已借出，开始 24 小时冷却">借出</button>';
                }
                return '<article class="fa-share-card' + (cooling ? ' is-cooling' : '') + '">'
                    + '<a class="fa-share-cover" href="https://store.steampowered.com/app/' + appid + '" target="_blank" rel="noopener">'
                    + '<img data-fa-cover="' + appid + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" alt="">'
                    + goty
                    + '<span class="fa-share-cover-name" title="' + faEscAttr(name) + '">' + faEsc(name) + '</span>'
                    + '</a>'
                    + '<div class="fa-share-foot">' + footLeft + footRight + '</div>'
                    + '</article>';
            }

            // 列表行（list）
            function faShareRowHtml(appid, gi, opt) {
                opt = opt || {};
                var idMap = opt.idMap || {};
                var name = (gi && gi.name) ? gi.name : ('App ' + appid);
                var cooling = opt.status === 'cooling';
                var owners = (gi && gi.owners) || [];
                var ownerNames = owners.map(function (sid) { return idMap[sid] || ('ID:' + String(sid).slice(-4)); });
                var subTxt = cooling
                    ? ('借用人 ' + (idMap[opt.borrower] || ('ID:' + String(opt.borrower).slice(-4))))
                    : (owners.length ? (owners.length + ' 位成员拥有' + (ownerNames.length ? '：' + ownerNames.slice(0, 2).join('、') + (ownerNames.length > 2 ? ' 等' : '') : '')) : '');
                var right = cooling
                    ? '<span class="fa-share-cd" data-fa-cd-remaining="' + opt.cooldownEndsAt + '">剩余 ' + faCooldownFormat(opt.cooldownEndsAt - opt.now) + '</span>'
                        + '<button type="button" class="fa-share-act is-end" data-fa-cd-end="' + appid + '">归还</button>'
                    : faShareOwnerAvatars(owners, idMap, 16)
                        + '<button type="button" class="fa-share-act" data-fa-cd-borrow="' + appid + '" title="标记为已借出，开始 24 小时冷却">借出</button>';
                return '<div class="fa-share-row' + (cooling ? ' is-cooling' : '') + '">'
                    + '<a class="fa-share-thumb" href="https://store.steampowered.com/app/' + appid + '" target="_blank" rel="noopener">'
                    + '<img data-fa-cover="' + appid + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" alt="">'
                    + '</a>'
                    + '<div class="fa-share-row-main">'
                    + '<a class="fa-share-row-name" href="https://store.steampowered.com/app/' + appid + '" target="_blank" rel="noopener" title="' + faEscAttr(name) + '">'
                    + faEsc(name) + '</a>'
                    + '<div class="fa-share-row-sub">' + faEsc(subTxt) + '</div>'
                    + '</div>'
                    + '<div class="fa-share-row-right">' + right + '</div>'
                    + '</div>';
            }

            // 分页条：首/末页 + 5 个页码窗口 + 跳页输入（4000+ 款时靠"下一页"翻 250 次不现实）
            function faSharePagerHtml(total, page, pageSize) {
                var pages = Math.max(1, Math.ceil(total / pageSize));
                var h = '<div class="fa-share-pager">';
                h += '<button type="button" class="fa-share-pgbtn" data-share-page="1"' + (page <= 1 ? ' disabled' : '') + '>首页</button>';
                h += '<button type="button" class="fa-share-pgbtn" data-share-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>';
                if (pages > 1) {
                    var start = Math.max(1, page - 2), end = Math.min(pages, start + 4);
                    start = Math.max(1, end - 4);
                    if (start > 1) h += '<span class="fa-share-pgdots">…</span>';
                    for (var p = start; p <= end; p++) {
                        h += '<button type="button" class="fa-share-pgbtn' + (p === page ? ' is-on' : '') + '" data-share-page="' + p + '">' + p + '</button>';
                    }
                    if (end < pages) h += '<span class="fa-share-pgdots">…</span>';
                }
                h += '<button type="button" class="fa-share-pgbtn" data-share-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
                h += '<button type="button" class="fa-share-pgbtn" data-share-page="' + pages + '"' + (page >= pages ? ' disabled' : '') + '>末页</button>';
                if (pages > 1) {
                    h += '<span class="fa-share-jump">跳至<input id="fa_share_jump" type="number" min="1" max="' + pages + '" value="' + page + '" inputmode="numeric">页</span>';
                }
                h += '<span class="fa-share-pg-info">共 ' + total + ' 款 · 第 ' + page + '/' + pages + ' 页</span>';
                h += '</div>';
                return h;
            }

            // 渲染整个标签页外壳（只在进入 tab 时调用一次；内部状态变化只重绘 body）
            function renderShareTab() {
                var wrap = panel.querySelector('[data-share-content]');
                if (!wrap) return;
                if (window.__faCooldownTimer) { clearInterval(window.__faCooldownTimer); window.__faCooldownTimer = null; }
                // 年度大作数据用于筛选与角标（未加载时后台拉，不阻塞首屏）
                if (!faGotyData) {
                    faLoadGotyData(false).then(function () {
                        var p = document.getElementById('familyAnalysisPanel');
                        if (p && window[activeTabKey] === 'share' && faShareMode === 'share') faShareRenderBody();
                    });
                }
                var total = faShareSharedGames().length;
                wrap.innerHTML = ''
                    + '<div class="fa-share-switch" role="tablist">'
                    + '<button type="button" data-share-mode="share" class="fa-share-seg' + (faShareMode === 'share' ? ' is-on' : '') + '" role="tab">' + FA_ICONS.share + '<span>我的可共享</span><span class="fa-share-seg-num">' + total + '</span></button>'
                    + '<button type="button" data-share-mode="fit" class="fa-share-seg' + (faShareMode === 'fit' ? ' is-on' : '') + '" role="tab">' + FA_ICONS.target + '<span>好友库预测</span></button>'
                    + '<span class="fa-share-switch-tip">预测好友加入后的新增游戏与价值</span>'
                    + '</div>'
                    + '<div data-share-pane="share" style="display:' + (faShareMode === 'share' ? '' : 'none') + ';">'
                    + '<div class="fa-share-toolbar">'
                    + '<input id="fa_share_search" class="fa-share-search" type="text" placeholder="搜索游戏名称或 AppID…" value="' + faEscAttr(faShareState.search) + '" autocomplete="off" spellcheck="false">'
                    + '<button type="button" id="fa_share_goty" class="fa-share-toggle' + (faShareState.goty ? ' is-on' : '') + '">年度大作</button>'
                    + '<div class="fa-share-view" role="group" aria-label="视图切换">'
                    + '<button type="button" data-share-view="grid" class="' + (faShareState.view === 'grid' ? 'is-on' : '') + '" title="四列封面" aria-label="四列封面">' + FA_ICONS.grid + '</button>'
                    + '<button type="button" data-share-view="list" class="' + (faShareState.view === 'list' ? 'is-on' : '') + '" title="列表视图" aria-label="列表视图">'
                    + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/></svg>'
                    + '</button>'
                    + '</div>'
                    + '<button type="button" id="fa_share_refresh" class="fa-share-refresh" title="重新拉取家庭共享库">' + FA_ICONS.refresh + '<span>刷新</span></button>'
                    + '</div>'
                    + '<div class="fa-share-chips" id="fa_share_chips"></div>'
                    + '<div id="fa_share_body"></div>'
                    + '</div>'
                    + '<div data-share-pane="fit" style="display:' + (faShareMode === 'fit' ? '' : 'none') + ';">'
                    + '<div data-fit-content></div>'
                    + '</div>';

                // 二级切换
                wrap.querySelectorAll('[data-share-mode]').forEach(function (btn) {
                    btn.addEventListener('click', function () {
                        var mode = btn.getAttribute('data-share-mode');
                        if (mode === faShareMode) return;
                        faShareMode = mode;
                        wrap.querySelectorAll('[data-share-mode]').forEach(function (b) {
                            b.classList.toggle('is-on', b.getAttribute('data-share-mode') === faShareMode);
                        });
                        wrap.querySelectorAll('[data-share-pane]').forEach(function (p) {
                            p.style.display = p.getAttribute('data-share-pane') === faShareMode ? '' : 'none';
                        });
                        if (faShareMode === 'share') faShareRenderBody();
                        else renderFitTab();
                    });
                });

                // 搜索（防抖 200ms；只重绘 body，输入框不失焦）
                var searchInput = wrap.querySelector('#fa_share_search');
                if (searchInput) {
                    var searchTimer = null;
                    searchInput.addEventListener('input', function (e) {
                        clearTimeout(searchTimer);
                        var val = e.target.value;
                        faShareState.search = val;
                        searchTimer = setTimeout(function () {
                            faShareState.page = 1;
                            faShareRenderBody();
                        }, 200);
                    });
                }
                // 年度大作筛选
                var gotyBtn = wrap.querySelector('#fa_share_goty');
                if (gotyBtn) {
                    gotyBtn.addEventListener('click', function () {
                        faShareState.goty = !faShareState.goty;
                        gotyBtn.classList.toggle('is-on', faShareState.goty);
                        faShareState.page = 1;
                        faShareRenderBody();
                    });
                }
                // 视图切换
                wrap.querySelectorAll('[data-share-view]').forEach(function (btn) {
                    btn.addEventListener('click', function () {
                        var v = btn.getAttribute('data-share-view');
                        if (v === faShareState.view) return;
                        faShareState.view = v;
                        wrap.querySelectorAll('[data-share-view]').forEach(function (b) {
                            b.classList.toggle('is-on', b.getAttribute('data-share-view') === v);
                        });
                        faShareState.page = 1;
                        faShareRenderBody();
                    });
                });
                // 刷新共享库
                var refreshBtn = wrap.querySelector('#fa_share_refresh');
                if (refreshBtn) {
                    refreshBtn.addEventListener('click', function () {
                        if (!faHasAuthSource() || !(saves.familyInfo && saves.familyInfo.family_groupid)) {
                            refreshBtn.querySelector('span').textContent = '缺少家庭组信息';
                            return;
                        }
                        refreshBtn.disabled = true;
                        refreshBtn.querySelector('span').textContent = '刷新中…';
                        getfamilyGameList(access_token, saves.familyInfo.family_groupid).then(function (ret) {
                            saves.familyGameList = ret;
                            saves.lastupDateTime = faServerTime;
                            savestorage();
                            if (window.faUpdateMenuBadge) window.faUpdateMenuBadge();
                            refreshBtn.disabled = false;
                            refreshBtn.querySelector('span').textContent = '刷新';
                            renderShareTab();
                        }).catch(function () {
                            refreshBtn.disabled = false;
                            refreshBtn.querySelector('span').textContent = '刷新失败';
                        });
                    });
                }

                // 内容区事件委托（只绑一次：body 元素在 shell 生命周期内不变）
                var bodyEl = wrap.querySelector('#fa_share_body');
                if (bodyEl) {
                    bodyEl.addEventListener('click', function (e) {
                        var t = e.target;
                        var pageBtn = t.closest ? t.closest('[data-share-page]') : null;
                        if (pageBtn && !pageBtn.disabled) {
                            var p = parseInt(pageBtn.getAttribute('data-share-page'), 10);
                            if (!isNaN(p) && p >= 1) { faShareState.page = p; faShareRenderBody(); }
                            return;
                        }
                        var borrowBtn = t.closest ? t.closest('[data-fa-cd-borrow]') : null;
                        if (borrowBtn) {
                            var aid = Number(borrowBtn.getAttribute('data-fa-cd-borrow'));
                            var gi = (saves.familyGameList.GameInfo || {})[aid];
                            faCooldownMarkBorrow(aid, gi ? gi.name : '', saves.steamid, gi ? gi.owners : []);
                            faShareRenderBody();
                            return;
                        }
                        var endBtn = t.closest ? t.closest('[data-fa-cd-end]') : null;
                        if (endBtn) {
                            faCooldownRemove(Number(endBtn.getAttribute('data-fa-cd-end')));
                            faShareRenderBody();
                        }
                    });
                    bodyEl.addEventListener('keydown', function (e) {
                        if (e.target && e.target.id === 'fa_share_jump' && e.key === 'Enter') {
                            var pages = Math.max(1, Math.ceil(faShareState._total / FA_SHARE_PAGE_SIZE));
                            var p = parseInt(e.target.value, 10);
                            if (!isNaN(p)) { faShareState.page = Math.min(pages, Math.max(1, p)); faShareRenderBody(); }
                        }
                    });
                }

                if (faShareMode === 'fit') renderFitTab();
                else faShareRenderBody();
            }

            // 渲染列表内容（搜索/翻页/切视图/借出归还都走这里，不重建工具栏）
            function faShareRenderBody() {
                var wrap = panel.querySelector('[data-share-content]');
                if (!wrap) return;
                var bodyEl = wrap.querySelector('#fa_share_body');
                if (!bodyEl) return;
                faCooldownPrune();
                var reg = faCooldownLoad();
                var now = Math.floor(Date.now() / 1000);
                var idMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) ? saves.familyInfo.steamIdtoName : {};
                var gameInfo = (saves.familyGameList && saves.familyGameList.GameInfo) ? saves.familyGameList.GameInfo : {};
                var all = faShareSharedGames();
                var q = faShareState.search.trim().toLowerCase();
                var list = all.filter(function (id) {
                    if (faShareState.goty && !faIsGoty(id)) return false;
                    if (!q) return true;
                    var gi = gameInfo[id];
                    var nm = (gi && gi.name) ? String(gi.name).toLowerCase() : '';
                    return nm.indexOf(q) !== -1 || String(id).indexOf(q) !== -1;
                });
                var cooling = [], avail = [];
                list.forEach(function (id) {
                    var r = reg[id];
                    if (r && r.cooldownEndsAt && r.cooldownEndsAt > now) cooling.push({ appid: id, info: gameInfo[id], record: r });
                    else avail.push({ appid: id, info: gameInfo[id] });
                });
                cooling.sort(function (a, b) { return a.record.cooldownEndsAt - b.record.cooldownEndsAt; });

                // 统计 chips
                var chips = wrap.querySelector('#fa_share_chips');
                if (chips) {
                    chips.innerHTML = '<span class="fa-share-chip"><i class="fa-share-dot is-hot"></i>冷却中 <b>' + cooling.length + '</b></span>'
                        + '<span class="fa-share-chip"><i class="fa-share-dot is-ok"></i>可共享 <b>' + avail.length + '</b></span>'
                        + (q || faShareState.goty ? '<span class="fa-share-chip is-muted">筛选前 ' + all.length + ' 款</span>' : '');
                }

                var isGrid = faShareState.view === 'grid';
                var pageSize = FA_SHARE_PAGE_SIZE;
                var pages = Math.max(1, Math.ceil(avail.length / pageSize));
                if (faShareState.page > pages) faShareState.page = pages;
                if (faShareState.page < 1) faShareState.page = 1;
                faShareState._total = avail.length;
                var start = (faShareState.page - 1) * pageSize;
                var pageItems = avail.slice(start, start + pageSize);

                var html = '';
                if (cooling.length) {
                    html += '<div class="fa-share-sec"><i class="fa-share-dot is-hot"></i>冷却中 <span class="fa-share-sec-num">' + cooling.length + '</span><span class="fa-share-sec-tip">到期自动回到可共享</span></div>';
                    html += '<div class="' + (isGrid ? 'fa-share-grid' : 'fa-share-list') + '">';
                    cooling.forEach(function (it) {
                        html += isGrid
                            ? faShareCardHtml(it.appid, it.info, { status: 'cooling', borrower: it.record.borrower, cooldownEndsAt: it.record.cooldownEndsAt, now: now, idMap: idMap })
                            : faShareRowHtml(it.appid, it.info, { status: 'cooling', borrower: it.record.borrower, cooldownEndsAt: it.record.cooldownEndsAt, now: now, idMap: idMap });
                    });
                    html += '</div>';
                }
                html += '<div class="fa-share-sec"><i class="fa-share-dot is-ok"></i>可共享 <span class="fa-share-sec-num">' + avail.length + '</span></div>';
                if (!avail.length) {
                    html += '<div class="fa-share-empty">' + (q ? '没有匹配的游戏，换个关键词试试。' : (faShareState.goty ? '共享库中没有年度大作。' : '当前没有可共享的游戏。')) + '</div>';
                } else {
                    html += '<div class="' + (isGrid ? 'fa-share-grid' : 'fa-share-list') + '">';
                    pageItems.forEach(function (it) {
                        html += isGrid ? faShareCardHtml(it.appid, it.info, { idMap: idMap }) : faShareRowHtml(it.appid, it.info, { idMap: idMap });
                    });
                    html += '</div>';
                    html += faSharePagerHtml(avail.length, faShareState.page, pageSize);
                }
                bodyEl.innerHTML = html;

                // 封面（HD 优先 + 持久 LRU 缓存）
                faLoadCoversIn(bodyEl, 'hd');

                // 倒计时（每秒更新；全部到期后自动清理并重绘）
                if (window.__faCooldownTimer) { clearInterval(window.__faCooldownTimer); window.__faCooldownTimer = null; }
                if (cooling.length) {
                    window.__faCooldownTimer = setInterval(function () {
                        if (!document.getElementById('familyAnalysisPanel')) {
                            clearInterval(window.__faCooldownTimer); window.__faCooldownTimer = null; return;
                        }
                        var still = false;
                        bodyEl.querySelectorAll('[data-fa-cd-remaining]').forEach(function (el) {
                            var rem = Number(el.getAttribute('data-fa-cd-remaining')) - Math.floor(Date.now() / 1000);
                            if (rem > 0) { still = true; el.textContent = '剩余 ' + faCooldownFormat(rem); }
                            else { el.textContent = '已结束'; }
                        });
                        if (!still) {
                            clearInterval(window.__faCooldownTimer); window.__faCooldownTimer = null;
                            faCooldownPrune();
                            faShareRenderBody();
                        }
                    }, 1000);
                }
            }

            // 实心三柱领奖台。描边柱子在 16px 下边线叠在一起，看起来像个坏掉的字。
            var faPlayTopIconInner = '<rect x="3.2" y="13.5" width="4.6" height="7" rx="1.1"/><rect x="9.7" y="4.5" width="4.6" height="16" rx="1.1"/><rect x="16.2" y="8.5" width="4.6" height="12" rx="1.1" opacity=".72"/>';
            function faPlayTopIcon(size) {
                return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="currentColor" aria-hidden="true">' + faPlayTopIconInner + '</svg>';
            }

            // 每次打开面板都回到默认二级视图「我的可共享」——预测是低频动作，不该占据首屏
            faShareMode = 'share';
            panel.innerHTML = ''
                + '<div id="familyAnalysisBackdrop" style="position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.62);"></div>'
                + '<div id="familyAnalysisDialog" style="position:relative;width:900px;max-width:96vw;max-height:92vh;box-sizing:border-box;background:linear-gradient(180deg,#1b2838 0%,#171a21 100%);border:1px solid rgba(255,255,255,0.1);border-radius:14px;box-shadow:0 8px 40px rgba(0,0,0,0.65);display:flex;flex-direction:column;overflow:hidden;">'
                // 头部
                // gap 14→12，配合搜索框去掉遗留 margin-left、控件等高 30px，右侧节奏统一（组内 8px、组间 12px）
                + '  <div id="familyAnalysisDragHandle" style="background:linear-gradient(135deg,#1a3a4a 0%,#0e2430 100%);border-radius:14px 14px 0 0;padding:8px 16px;display:flex;align-items:center;gap:12px;cursor:move;user-select:none;flex-shrink:0;">'
                + '    <div style="background:linear-gradient(135deg,#a855f7 0%,#7c3aed 50%,#6d28d9 100%);width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 12px rgba(168,85,247,0.35),inset 0 1px 0 rgba(255,255,255,0.2);">'
                + '      <svg viewBox="0 0 24 24" width="20" height="20" fill="none">'
                + '        <circle cx="12" cy="7" r="3" fill="#e9d5ff"/>'
                + '        <circle cx="5.5" cy="9.5" r="2.3" fill="#c4b5fd"/>'
                + '        <circle cx="18.5" cy="9.5" r="2.3" fill="#c4b5fd"/>'
                + '        <path d="M2.5 21c0-3.8 4.2-6.5 9.5-6.5s9.5 2.7 9.5 6.5v0.5h-19z" fill="#e9d5ff"/>'
                + '        <path d="M2.5 21c0-2.5 1.8-4.5 4.3-5.5C5.7 16.4 4.8 18 4.8 19.8v1.7H2.5z" fill="#c4b5fd"/>'
                + '        <path d="M19.2 21v-1.2c0-1.8-0.9-3.4-2-4.3 2.5 1 4.3 3 4.3 5.5v0.5z" fill="#c4b5fd"/>'
                + '      </svg>'
                + '    </div>'
                // flex:1 等价于 1 1 0%，flex-basis 为 0 导致整行负向空间无处吸收；改 1 1 auto 后 Chrome 下宽度完全不变，但窄容器下标题可压缩
                + '    <div style="flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:10px;overflow:hidden;">'
                + '      <div style="font-size:15px;font-weight:600;color:#c6d4df;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0;">' + familyName + '</div>'
                + heroSubHtml
                + '    </div>'
                // 全局搜索框（中文/拼音/英文）——位于标题栏"现在扫描家庭库"按钮左侧
                // 搜索 / 扫描 / 排行榜收成一组，间距 8px（标题栏其余空隙仍是 14px）
                // 加 id 供 faHeaderFit 自愈检测（控制组宽度被引擎算窄时，让搜索框吸收差额）
                + '    <div id="faHeaderTools" style="display:flex;align-items:center;gap:8px;flex-shrink:0;">'
                + '    <div class="fa-global-search" id="fa-global-search">'
                + '      <span class="fa-global-search-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>'
                + '      <input type="text" id="fa-global-search-input" placeholder="搜索游戏（中文/拼音/英文）" autocomplete="off" spellcheck="false" maxlength="64">'
                + '      <button class="fa-global-search-clear" id="fa-global-search-clear" title="清除"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
                + '      <div class="fa-global-search-pop" id="fa-global-search-pop"></div>'
                + '    </div>'
                + '    <button id="btn_scan_now" class="fa-btn-green" style="flex-shrink:0;height:30px;display:flex;align-items:center;justify-content:center;">现在扫描家庭库</button>'
                // 家庭成员游玩时长 Top 20，位于扫描按钮右侧、关闭按钮左侧
                + '    <button id="btn_play_top" type="button" title="家庭游玩时长 Top 20" aria-label="家庭游玩时长 Top 20" style="width:30px;height:30px;background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.32);border-radius:8px;color:#fbbf24;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0;" onmouseover="this.style.background=\'rgba(251,191,36,0.22)\'" onmouseout="this.style.background=\'rgba(251,191,36,0.1)\'">'
                + faPlayTopIcon(18)
                + '    </button>'
                + '    </div>'
                // position/z-index 保证任何引擎抽风导致重叠时，关闭键仍在上层且可点
                + '    <button id="btnClosePanel" style="width:30px;height:30px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:8px;color:#8097a8;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;flex-shrink:0;position:relative;z-index:2;" onmouseover="this.style.background=\'rgba(255,100,100,0.2)\';this.style.color=\'#ff6b6b\'" onmouseout="this.style.background=\'rgba(255,255,255,0.06)\';this.style.color=\'#8097a8\'">&times;</button>'
                + '  </div>'
                // 标签导航
                + '  <div style="display:flex;background:rgba(15,23,42,0.6);padding:3px;margin:10px 14px 0;border-radius:8px;border:1px solid rgba(255,255,255,0.08);flex-shrink:0;overflow-x:auto;flex-wrap:nowrap;">'
                + tabDefs.map(t => '<button data-fa-nav="' + t.id + '" style="border:none;background:' + (window[activeTabKey] === t.id ? 'rgba(6,207,190,0.2)' : 'transparent') + ';color:' + (window[activeTabKey] === t.id ? '#06cfbe' : '#8097a8') + ';padding:6px 10px;font-size:11px;font-weight:600;border-radius:6px;cursor:pointer;display:flex;align-items:center;gap:4px;flex:1;justify-content:center;transition:color 0.2s,background 0.2s;white-space:nowrap;flex-shrink:0;" onmouseover="if(this.getAttribute(\'data-fa-nav\')!==\'' + window[activeTabKey] + '\'){this.style.color=\'#fff\'}" onmouseout="if(this.getAttribute(\'data-fa-nav\')!==\'' + window[activeTabKey] + '\'){this.style.color=\'#8097a8\'}">' + t.icon + '<span>' + t.label + '</span></button>').join('')
                + '  </div>'
                // 内容区
                + '  <div style="flex:0 1 auto;min-height:0;overflow:hidden;position:relative;">'
                // -- 贡献分布 --
                + '    <div data-fa-tab="contribution" style="' + (window[activeTabKey] !== 'contribution' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                // 默认视图容器（可被"我的贡献"覆盖层替换）
                + '      <div data-contrib-default>'
                // 家庭概览卡（共享游戏总数 / 人均贡献游戏数 / 全家共有≥3人 / 近 30 天新增）—— 原左侧 KPI 列的重复项已移到此处
                + '        ' + overviewGridHtml
                // 三列布局——左侧（加入时间卡片 + KPI 列） | 中间贡献分布柱状图 | 右侧成员占比环形图 + 近半年入库增量（上顶均匀分布）
                + '      <div style="display:flex;gap:12px;margin-bottom:12px;flex-wrap:wrap;align-items:stretch;">'
                + '        <div style="flex:0 0 148px;min-width:130px;display:flex;flex-direction:column;justify-content:flex-start;gap:6px;">' + myJoinHtml + kpiColHtml + '</div>'
                + '        <div data-chart-bar-card style="flex:1 1 380px;min-width:0;position:relative;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:16px;box-shadow:0 4px 24px rgba(0,0,0,0.35);">'
                // 累计总量/近半年切换按钮（仪表卡片右上角，默认累计总量）
                + '          <div data-contrib-range-toggle style="position:absolute;top:10px;right:12px;display:flex;gap:2px;background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.1);border-radius:7px;padding:2px;z-index:5;">' + contribRangeBtnHtml() + '</div>'
                + '          <canvas id="Family_countChart" width="560" height="415" style="display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:560/415;max-width:100%;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.2));"></canvas>'
                // 隐藏"查看详情"按钮（改为鼠标悬浮柱状图时提示"点击查看详情"）
                + '          <button id="faViewShareDetail" style="display:none;">查看详情</button>'
                + '        </div>'
                + '        <div style="flex:1 1 230px;min-width:210px;display:flex;flex-direction:column;gap:10px;">'
                + '          <div data-member-donut style="flex:1;min-height:0;display:flex;flex-direction:column;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px 14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);"></div>'
                + '          <div data-halfyear-chart style="flex:1;min-height:0;display:flex;flex-direction:column;background:rgba(30,41,59,0.95);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px 14px;box-shadow:0 4px 24px rgba(0,0,0,0.35);"></div>'
                + '        </div>'
                + '      </div>'
                + '      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">'
                // 补数据来源标注（参考 smallfork exportedAt/source；口径：本机扫描快照，不上传服务器）
                + '        <div style="font-size:12px;color:#8097a8;" title="数据来源：Steam 家庭组共享库（同源 /um + 本地持久缓存），仅保存在本机">上次扫描：' + timestampToTime(saves.lastupDateTime) + ' · 数据来源：Steam 家庭组共享库（本地快照）</div>'
                + '        <div style="display:flex;align-items:center;gap:8px;">'
                // 商店页面标记开关 — 仅控制 Steam 商店页面的家庭共享/进包标记，Keylol 始终保持开启
                + '          <label id="fa_toggle_store_marking" class="fa-toggle-switch" title="Steam商店页面游戏标记开关（Keylol页面不受影响）">'
                + '            <input type="checkbox" id="fa_cb_store_marking" ' + (saves.settings.enableStoreMarking ? 'checked' : '') + '>'
                + '            <span class="fa-toggle-slider"></span>'
                + '            <span class="fa-toggle-label">商店标记</span>'
                + '          </label>'
                // 愿望单家庭组已有高亮开关 — 默认开启（受商店标记总开关约束），愿望单页即时生效
                + '          <label id="fa_toggle_wishlist_hl" class="fa-toggle-switch" title="愿望单页紫色高亮家庭组其他成员已拥有的游戏（含汇总统计与淡化筛选）">'
                + '            <input type="checkbox" id="fa_cb_wishlist_hl" ' + (saves.settings.wishlistFamilyHighlight !== false ? 'checked' : '') + '>'
                + '            <span class="fa-toggle-slider"></span>'
                + '            <span class="fa-toggle-label">愿望单高亮</span>'
                + '          </label>'
                + '          <button id="btn_export_csv" class="fa-btn-green">导出 CSV</button>'
                + '          <button id="btn_export_json" class="fa-btn-green">导出 JSON</button>'
                + '        </div>'
                + '      </div>'
                + '      </div>'
                // 我的贡献覆盖层（默认隐藏，点击"查看我的贡献"后显示）
                + '      <div data-my-contrib-overlay style="display:none;"></div>'
                // 共享分布详情覆盖层（默认隐藏，点击柱状图或"查看详情"按钮后显示）
                + '      <div data-share-detail-overlay style="display:none;"></div>'
                + '    </div>'
                // -- 增长趋势 --
                + '    <div data-fa-tab="growth" style="' + (window[activeTabKey] !== 'growth' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-growth-content></div>'
                + '    </div>'
                // -- 价值洞察（v1.71 新增，v1.74 移至增长趋势之后） --
                + '    <div data-fa-tab="value" style="' + (window[activeTabKey] !== 'value' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-value-content></div>'
                + '    </div>'
                // -- 成员洞察（v1.58：移至购买动态之前） --
                + '    <div data-fa-tab="insights" style="' + (window[activeTabKey] !== 'insights' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-insights-content></div>'
                + '    </div>'
                // -- 购买动态 --
                + '    <div data-fa-tab="activity" style="' + (window[activeTabKey] !== 'activity' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-activity-content></div>'
                + '    </div>'
                // -- 游玩动态 --
                + '    <div data-fa-tab="playactivity" style="' + (window[activeTabKey] !== 'playactivity' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-playactivity-content></div>'
                + '    </div>'
                // -- 入库热力图（v1.38 新增） --
                + '    <div data-fa-tab="heatmap" style="' + (window[activeTabKey] !== 'heatmap' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-heatmap-content></div>'
                + '    </div>'
                // -- 家庭愿望单（v1.41 新增） --
                + '    <div data-fa-tab="wishlist" style="' + (window[activeTabKey] !== 'wishlist' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-wishlist-content></div>'
                + '    </div>'
                // -- 共享预测（v2.36：共享冷却 + 加入预测 合并；默认展示我的可共享） --
                + '    <div data-fa-tab="share" style="' + (window[activeTabKey] !== 'share' ? 'display:none;' : '') + '" class="fa-tab-pane">'
                + '      <div data-share-content></div>'
                + '    </div>'
                + '  </div>'
                // 游戏详情浮窗容器
                + '  <div class="fa-detail-overlay" id="fa-detail-overlay"></div>'
                + '  <div class="fa-detail-pop" id="fa-detail-pop"></div>'
                + '</div>';

            document.body.appendChild(panel);
            // 配了 API Key 就后台补一次家庭成员头像（只补缺失项；成功后写持久缓存并就地替换 DOM）
            // 延迟 1.2s 避开首屏渲染/图表初始化的主线程高峰。
            setTimeout(function () {
                try { faEnsureMemberAvatars(); } catch (e) {}
            }, 1200);
            // 注入全局样式（幂等）：fa-spin 动画、fa-tab-pane 标签页容器、fa-card 卡片、fa-btn-green 绿按钮、fa-wl-* 愿望单类
            faInjectGlobalStyle();

// 标题栏控制组自适应（兼容 Steam CEF 固有宽度计算偏差；Hero 文本溢出时由搜索框让出宽度）
            const faHeaderFit = () => {
                try {
                    // 面板被外部路径移除时（重新打开会直接 remove 旧面板）顺手解绑，避免监听堆积
                    if (!panel.isConnected) { window.removeEventListener('resize', faHeaderFit); return; }
                    const grp = panel.querySelector('#faHeaderTools');
                    const gs = panel.querySelector('#fa-global-search');
                    if (!grp || !gs) return;
                    const grpOverflow = grp.scrollWidth > grp.clientWidth + 1;
                    gs.style.flex = grpOverflow ? '0 1 200px' : '0 0 200px';
                    const heroText = panel.querySelector('.fa-hero-text');
                    if (!heroText) return;
                    const deficit = heroText.scrollWidth - heroText.clientWidth;
                    if (deficit > 0) {
                        gs.style.flex = (grpOverflow ? '0 1 ' : '0 0 ') + Math.max(120, 200 - deficit - 1) + 'px';
                    }
                } catch (e) { /* ignore header fit errors */ }
            };
            requestAnimationFrame(faHeaderFit);
            window.addEventListener('resize', faHeaderFit);

            // ===================== 事件绑定 =====================
            // 统一关闭入口，关闭前销毁 Chart 实例，避免重复打开时 Canvas is already in use 及实例泄漏
            const destroyFaChart = () => {
                if (window.__faChartInstance) {
                    try { window.__faChartInstance.destroy(); } catch(e){console.warn('[FA]', e)}
                    window.__faChartInstance = null;
                }
            };
            const closePanel = () => {
                destroyFaChart();
                window.removeEventListener('resize', faHeaderFit);
                // P1-1: 清理搜索/详情浮窗状态，防止内存泄漏和幽灵回调
                try {
                    if (typeof faCloseDetailPopup === 'function') faCloseDetailPopup();
                    if (_faGsDebounceTimer) { clearTimeout(_faGsDebounceTimer); _faGsDebounceTimer = null; }
                    if (_faGsDocMousedownHandler) {
                        document.removeEventListener('mousedown', _faGsDocMousedownHandler, true);
                        _faGsDocMousedownHandler = null;
                    }
                    _faGsInputEl = null; _faGsPopEl = null; _faGsSearchWrap = null; _faGsClearBtn = null;
                    _faGsLastResults = []; _faGsFocusIdx = -1; _faSearchIndexBuilt = false;
                    _faDetailToken++; // 使任何在途的详情请求失效
                } catch (e) { /* ignore cleanup errors */ }
                panel.remove();
            };
            // 关闭浮窗
            document.getElementById('btnClosePanel').addEventListener('click', closePanel);
            document.getElementById('familyAnalysisBackdrop').addEventListener('click', (e) => {
                if (e.target === e.currentTarget) closePanel();
            });
            // 拖动
            const dialogEl = document.getElementById('familyAnalysisDialog');
            const handle = document.getElementById('familyAnalysisDragHandle');
            let isDragging = false, startX, startY, startLeft, startTop;
            handle.addEventListener('mousedown', (e) => {
                // 排除搜索框及其子元素（input/button/div），否则 preventDefault 会阻止 input 获取焦点
                if (e.target.closest('button, .fa-global-search, input, .fa-global-search-pop')) return;
                isDragging = true;
                const rect = dialogEl.getBoundingClientRect();
                startX = e.clientX; startY = e.clientY;
                startLeft = rect.left; startTop = rect.top;
                dialogEl.style.position = 'fixed';
                dialogEl.style.left = startLeft + 'px';
                dialogEl.style.top = startTop + 'px';
                dialogEl.style.margin = '0';
                e.preventDefault();
            });
            document.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                dialogEl.style.left = (startLeft + e.clientX - startX) + 'px';
                dialogEl.style.top = (startTop + e.clientY - startY) + 'px';
            });
            document.addEventListener('mouseup', () => { isDragging = false; });
            // 滚动拦截
            panel.addEventListener('wheel', (e) => {
                // 好友下拉浮窗内部列表原生滚动（不劫持成 tab pane 滚动，避免浮窗滚不动）
                if (e.target.closest && e.target.closest('.fa-fp-list')) return;
                const scrollable = e.target.closest('[data-fa-tab]');
                if (scrollable) {
                    const { scrollTop, scrollHeight, clientHeight } = scrollable;
                    const atTop = e.deltaY < 0 && scrollTop <= 0;
                    const atBottom = e.deltaY > 0 && scrollTop + clientHeight >= scrollHeight;
                    if (!atTop && !atBottom) { e.preventDefault(); e.stopPropagation(); scrollable.scrollTop += e.deltaY; }
                }
            }, { passive: false });
            // ESC 关闭（排行榜遮罩打开时只关遮罩）
            const escHandler = (e) => {
                if (e.key !== 'Escape') return;
                var ptOv = document.getElementById('faPlayTopOverlay');
                if (ptOv && ptOv.classList.contains('is-open')) {
                    e.stopPropagation();
                    faClosePlayTop();
                    return;
                }
                closePanel();
                document.removeEventListener('keydown', escHandler);
            };
            document.addEventListener('keydown', escHandler);

            // ===================== 家庭成员游玩时长 Top 20 =====================
            // 参考 sglv-libs-ptw 家庭对比：每名成员按生涯时长取 Top 20，遮罩内两栏展示，标题可折叠。
            var FA_PLAYTOP_TTL = 30 * 60 * 1000;
            var faPlayTopLoading = false;
            function faPlayTopCache() {
                if (!window.__faPlayTopCache) window.__faPlayTopCache = { at: 0, map: {} };
                return window.__faPlayTopCache;
            }
            function faClosePlayTop() {
                var ov = document.getElementById('faPlayTopOverlay');
                if (ov) ov.classList.remove('is-open');
            }
            function faPlayTopIconHtml(appid, iconHash) {
                var id = String(appid);
                if (iconHash) {
                    var urls = faCommunityIconUrls(id, iconHash);
                    return '<img class="fa-pt-game-icon" loading="lazy" decoding="async" data-fa-icon="' + id + '" data-fa-icon-hash="' + faEscAttr(iconHash) + '" src="' + (urls[0] || FA_COVER_SVG) + '" alt="">';
                }
                return '<img class="fa-pt-game-icon" data-fa-cover="' + id + '" loading="lazy" decoding="async" src="' + FA_COVER_SVG + '" alt="">';
            }
            function faRenderPlayTop(statusText) {
                var ov = document.getElementById('faPlayTopOverlay');
                if (!ov) return;
                var body = ov.querySelector('[data-fa-pt-body]');
                var statusEl = ov.querySelector('[data-fa-pt-status]');
                if (statusEl) statusEl.textContent = statusText || '';
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                var cache = faPlayTopCache();
                if (!members.length) {
                    body.innerHTML = '<div class="fa-pt-empty">暂无家庭成员数据，请先扫描家庭库</div>';
                    return;
                }
                if (!faHasAuthSource() && !Object.keys(cache.map).length) {
                    body.innerHTML = '<div class="fa-pt-empty">访问令牌不可用，请在 Steam 商店页面打开此面板</div>';
                    return;
                }
                var nameMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) || {};
                var avatarMap = (saves.familyInfo && saves.familyInfo.steamIdtoAvatar) || {};
                var mySid = String(saves.steamid || '');
                if (!ov._faPtOpen) ov._faPtOpen = {};
                var items = members.map(function(m, idx) {
                    var sid = String(m.steamid);
                    var rec = cache.map[sid] || null;
                    var name = m.userName || nameMap[sid] || nameMap[m.steamid] || ('ID:' + sid.slice(-4));
                    return {
                        sid: sid,
                        idx: idx,
                        name: name,
                        avatar: m.avatar || avatarMap[sid] || avatarMap[m.steamid] || '',
                        isMe: sid === mySid,
                        rec: rec
                    };
                });
                items.sort(function(a, b) {
                    var ta = a.rec ? (a.rec.failed ? -1 : (a.rec.totalMinutes || 0)) : -2;
                    var tb = b.rec ? (b.rec.failed ? -1 : (b.rec.totalMinutes || 0)) : -2;
                    return tb - ta;
                });
                var maxMin = 1;
                items.forEach(function(it) {
                    var t = it.rec && !it.rec.failed ? (it.rec.totalMinutes || 0) : 0;
                    if (t > maxMin) maxMin = t;
                });
                var html = '<div class="fa-pt-grid">';
                items.forEach(function(it, rank) {
                    var rec = it.rec;
                    var open = ov._faPtOpen[it.sid] !== false;
                    if (!(it.sid in ov._faPtOpen)) ov._faPtOpen[it.sid] = true;
                    var c = growthColors[it.idx % growthColors.length];
                    var hours = rec && !rec.failed ? faFmtDurCn(rec.totalMinutes || 0) : (rec && rec.failed ? '读取失败' : '…');
                    var pct = rec && !rec.failed ? ((rec.totalMinutes || 0) / maxMin * 100).toFixed(1) : '0';
                    var meta = '';
                    if (rec && !rec.failed) meta = '有时长 ' + (rec.playedCount || 0) + ' 款' + (rec.gameCount ? ' · 库内 ' + rec.gameCount + ' 款' : '');
                    else if (!rec) meta = '正在读取生涯时长';
                    var gamesHtml = '';
                    if (!rec) {
                        gamesHtml = '<div class="fa-pt-empty">加载中…</div>';
                    } else if (rec.failed || !rec.top || !rec.top.length) {
                        gamesHtml = '<div class="fa-pt-empty">' + (rec.failed ? '读取失败，可能资料未公开' : '暂无游玩记录（资料可能未公开）') + '</div>';
                    } else {
                        var maxG = Math.max(1, rec.top[0].playtime || 0);
                        gamesHtml = rec.top.map(function(g, gi) {
                            var gp = ((g.playtime || 0) / maxG * 100).toFixed(1);
                            var gname = g.name || ('App ' + g.appid);
                            return '<div class="fa-pt-game">'
                                + '<span class="fa-pt-game-rank' + (gi < 3 ? ' is-top' : '') + '">' + (gi + 1) + '</span>'
                                + faPlayTopIconHtml(g.appid, g.icon)
                                + '<span class="fa-pt-game-name" data-appid="' + g.appid + '" title="' + faEscAttr(gname) + '">' + faEsc(gname) + '</span>'
                                + '<span class="fa-pt-game-bar"><i style="width:' + gp + '%"></i></span>'
                                + '<span class="fa-pt-game-hours" title="' + faEscAttr(faFmtDurCn(g.playtime || 0)) + '">' + faEsc(faFmtHours(g.playtime || 0)) + '</span>'
                                + '</div>';
                        }).join('');
                    }
                    html += '<section class="fa-pt-card' + (open ? ' is-open' : '') + (it.isMe ? ' is-me' : '') + '" data-sid="' + faEscAttr(it.sid) + '" style="--fa-pt-accent:' + c + '">'
                        + '<div class="fa-pt-mhead" data-fa-pt-toggle="' + faEscAttr(it.sid) + '">'
                        + '<span class="fa-pt-rank">' + (rank + 1) + '</span>'
                        + faMemberAvatarHtml(it.sid, it.name, it.avatar, 28, 'border:2px solid ' + c + ';')
                        + '<span class="fa-pt-id">'
                        + '<span class="fa-pt-name" title="' + faEscAttr(it.name) + '">' + faEsc(it.name) + (it.isMe ? '<em>我</em>' : '') + '</span>'
                        + '<span class="fa-pt-meta">' + faEsc(meta) + '</span>'
                        + '</span>'
                        + '<span class="fa-pt-hours">' + faEsc(hours) + '</span>'
                        + '<span class="fa-pt-chev" aria-hidden="true">▾</span>'
                        + '</div>'
                        + '<div class="fa-pt-track"><i style="width:' + pct + '%;background:' + c + '"></i></div>'
                        + '<div class="fa-pt-games">' + gamesHtml + '</div>'
                        + '</section>';
                });
                html += '</div>';
                body.innerHTML = html;
                if (typeof faBindIconFallback === 'function') faBindIconFallback(body);
                body.querySelectorAll('img[data-fa-cover]').forEach(function(img) {
                    faLoadCover(img, img.getAttribute('data-fa-cover'));
                });
                body.querySelectorAll('.fa-pt-game-name').forEach(function(el) {
                    faLoadGameZhName(el, el.getAttribute('data-appid'), el.textContent);
                });
            }
            function faLoadPlayTop(force) {
                var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
                var cache = faPlayTopCache();
                if (faPlayTopLoading) {
                    faRenderPlayTop('正在读取成员游玩时长…');
                    return;
                }
                if (force) { cache.map = {}; cache.at = 0; }
                var fresh = !force && cache.at && (Date.now() - cache.at < FA_PLAYTOP_TTL) && members.every(function(m) { return cache.map[String(m.steamid)]; });
                if (fresh || !faHasAuthSource() || !members.length) {
                    var when = cache.at ? ('更新于 ' + new Date(cache.at).toLocaleTimeString('zh-CN', { hour12: false })) : '';
                    faRenderPlayTop(when);
                    return;
                }
                if (faPlayTopLoading) {
                    faRenderPlayTop('正在读取成员游玩时长…');
                    return;
                }
                faPlayTopLoading = true;
                faRenderPlayTop(Object.keys(cache.map).length ? '正在更新…' : '正在读取成员游玩时长…');
                var tasks = members.map(function(m) {
                    return function() {
                        return faFetchMemberPlayTop(access_token, m.steamid).then(function(rec) {
                            return { sid: String(m.steamid), rec: rec };
                        });
                    };
                });
                faSmartPool(tasks, 3, function(done, total) {
                    var ov = document.getElementById('faPlayTopOverlay');
                    if (!ov || !ov.classList.contains('is-open')) return;
                    var statusEl = ov.querySelector('[data-fa-pt-status]');
                    if (statusEl) statusEl.textContent = '正在读取 ' + done + '/' + total + '…';
                }).then(function(results) {
                    faPlayTopLoading = false;
                    var failedCount = 0;
                    results.forEach(function(r, i) {
                        var sid = String(members[i].steamid);
                        var v = r && r.status === 'fulfilled' ? r.value : null;
                        var rec = v && v.rec;
                        if (!rec || rec.failed) failedCount++;
                        cache.map[sid] = rec || { totalMinutes: 0, playedCount: 0, gameCount: 0, top: [], failed: true };
                    });
                    cache.at = Date.now();
                    var ov = document.getElementById('faPlayTopOverlay');
                    if (!ov || !ov.classList.contains('is-open')) return;
                    // 未取到时长的成员在状态栏给出原因提示（区分「部分失败」与「全员失败」）
                    var when = '更新于 ' + new Date(cache.at).toLocaleTimeString('zh-CN', { hour12: false });
                    if (members.length && failedCount === members.length) {
                        when += ' · 全员未取到时长：请确认成员「游戏详情」隐私为公开，或在设置里填写 Web API Key 后刷新';
                    } else if (failedCount > 0) {
                        when += ' · ' + failedCount + ' 名成员未取到时长（游戏详情未公开或接口失败）';
                    }
                    faRenderPlayTop(when);
                });
            }
            function faEnsurePlayTop() {
                var dialogEl = document.getElementById('familyAnalysisDialog');
                var ov = document.getElementById('faPlayTopOverlay');
                if (ov) return ov;
                ov = document.createElement('div');
                ov.id = 'faPlayTopOverlay';
                ov.className = 'fa-pt-overlay';
                ov.innerHTML = '<div class="fa-pt-win" role="dialog" aria-label="家庭游玩时长 Top 20">'
                    + '<div class="fa-pt-bar">'
                    + '<div class="fa-pt-titlewrap">'
                    + '<div class="fa-pt-title">' + faPlayTopIcon(15) + '家庭游玩时长 Top 20</div>'
                    + '<div class="fa-pt-sub">按生涯总时长排序 · 每名成员最多 20 款 · 点击成员可折叠</div>'
                    + '</div>'
                    + '<span class="fa-pt-status" data-fa-pt-status></span>'
                    + '<button type="button" class="fa-pt-tool" data-fa-pt-fold>全部收起</button>'
                    + '<button type="button" class="fa-pt-tool" data-fa-pt-refresh title="重新获取">刷新</button>'
                    + '<button type="button" class="fa-pt-x" data-fa-pt-close aria-label="关闭排行榜">&times;</button>'
                    + '</div>'
                    + '<div class="fa-pt-body" data-fa-pt-body></div>'
                    + '</div>';
                dialogEl.appendChild(ov);
                ov.addEventListener('click', function(e) {
                    if (e.target === ov) faClosePlayTop();
                });
                ov.querySelector('[data-fa-pt-close]').addEventListener('click', faClosePlayTop);
                ov.querySelector('[data-fa-pt-refresh]').addEventListener('click', function() { faLoadPlayTop(true); });
                ov.querySelector('[data-fa-pt-fold]').addEventListener('click', function() {
                    var cards = ov.querySelectorAll('.fa-pt-card');
                    var anyOpen = false;
                    cards.forEach(function(card) { if (card.classList.contains('is-open')) anyOpen = true; });
                    var next = !anyOpen;
                    cards.forEach(function(card) {
                        card.classList.toggle('is-open', next);
                        var sid = card.getAttribute('data-sid');
                        if (sid) ov._faPtOpen[sid] = next;
                    });
                    this.textContent = next ? '全部收起' : '全部展开';
                });
                ov.querySelector('[data-fa-pt-body]').addEventListener('click', function(e) {
                    var head = e.target.closest('[data-fa-pt-toggle]');
                    if (!head) return;
                    var card = head.closest('.fa-pt-card');
                    if (!card) return;
                    card.classList.toggle('is-open');
                    var sid = card.getAttribute('data-sid');
                    if (!ov._faPtOpen) ov._faPtOpen = {};
                    if (sid) ov._faPtOpen[sid] = card.classList.contains('is-open');
                    var foldBtn = ov.querySelector('[data-fa-pt-fold]');
                    if (foldBtn) {
                        var anyOpen = !!ov.querySelector('.fa-pt-card.is-open');
                        foldBtn.textContent = anyOpen ? '全部收起' : '全部展开';
                    }
                });
                return ov;
            }
            var playTopBtn = document.getElementById('btn_play_top');
            if (playTopBtn) {
                playTopBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var ov = faEnsurePlayTop();
                    ov.classList.add('is-open');
                    faLoadPlayTop(false);
                });
            }

            // 标签切换
            panel.querySelectorAll('[data-fa-nav]').forEach(btn => {
                btn.addEventListener('click', () => { showTab(btn.getAttribute('data-fa-nav')); });
            });
            // 查看我的贡献按钮——点击后覆盖贡献分布默认视图，展示个人贡献 KPI + 最近贡献 + 最近游玩
            var viewMyContribBtn = document.getElementById('faViewMyContrib');
            if (viewMyContribBtn) {
                viewMyContribBtn.addEventListener('click', function() {
                    renderMyContributionOverlay();
                });
            }
            // 查看共享分布详情按钮——点击后覆盖贡献分布默认视图，展示共享分布详情
            var viewShareDetailBtn = document.getElementById('faViewShareDetail');
            if (viewShareDetailBtn) {
                viewShareDetailBtn.addEventListener('click', function() {
                    shareDetailPage = 1; // 重置分页
                    renderShareDetailOverlay();
                });
            }
            // 累计总量/近半年切换——切换后重建贡献分布图（成员位置不变，仅统计范围变化）
            panel.querySelectorAll('button[data-contrib-range]').forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var m = this.getAttribute('data-contrib-range');
                    if (m === contribRangeMode) return;
                    contribRangeMode = m;
                    panel.querySelectorAll('button[data-contrib-range]').forEach(function(b) {
                        var on = b.getAttribute('data-contrib-range') === m;
                        b.style.background = on ? 'rgba(6,207,190,0.2)' : 'transparent';
                        b.style.color = on ? '#06cfbe' : '#8097a8';
                    });
                    observer_5();
                });
            });

            // ==================== 全局游戏搜索（中文/拼音/英文）+ 游戏详情浮窗 ====================
            // 参考 steam-game-library-viewer-2.9.56 的 buildSearchIndex / searchGames / _gsJumpToGame / showGameDetailPopup
            // 适配家庭组数据模型：saves.familyGameList.GameInfo + wlCache.data.GameInfo

            // P1-2: 拼音库实时求值函数——@require 脚本可能因网络延迟晚于主脚本执行，
            // 一次性求值会导致 _faPinyinLib 永久为 null。改为函数每次实时读取。
            function _faGetPinyinLib() {
                return (typeof window !== 'undefined' && window.SGLVPinyin)
                    || (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVPinyin)
                    || null;
            }
            if (!_faGetPinyinLib()) {
                console.warn('[FA] 拼音库 SGLVPinyin 尚未加载，将在搜索时重试');
            }

            // 标点/空格剥离正则（与 sglv-pinyin.lib.js 保持一致）
            var _FA_PUNCT_STRIP_RE = /[\s\-_:：·、，,.\/\\()（）\[\]【】''""]/g;
            var _FA_PUNCT_TEST_RE = /[\s\-_:：·、，,.\/\\()（）\[\]【】''""]/;

            // 搜索索引
            var _faSearchIndex = [];
            var _faSearchIndexByAppid = new Map();
            var _faSearchIndexBuilt = false;

            // 搜索 UI 状态
            var _faGsFocusIdx = -1;
            var _faGsLastResults = [];
            var _faGsInputEl = null;
            var _faGsPopEl = null;
            var _faGsSearchWrap = null;
            var _faGsClearBtn = null;
            var _faDetailEscHandler = null;
            var _faDetailToken = 0;  // P0-2: 详情浮窗请求 token，防竞态
            var _faGsDocMousedownHandler = null;  // P1-3: 保存 mousedown 监听引用，closePanel 时移除

            // 构建搜索索引：家庭库游戏 + 家庭愿望单
            function faBuildSearchIndex() {
                _faSearchIndex.length = 0;
                _faSearchIndexByAppid.clear();
                var familySet = new Set();
                // 1) 家庭库游戏（优先级最高）
                if (saves && saves.familyGameList && saves.familyGameList.GameInfo) {
                    for (var i = 0; i < saves.familyGameList.GameList.length; i++) {
                        var appid = saves.familyGameList.GameList[i];
                        var gi = saves.familyGameList.GameInfo[appid];
                        if (!gi || !gi.name) continue;
                        var aid = Number(appid);
                        if (familySet.has(aid)) continue;
                        familySet.add(aid);
                        _faSearchIndexByAppid.set(aid, {
                            appid: aid, name: gi.name, type: 'family',
                            owned: true, wishlist: false,
                            _gameObj: gi,
                        });
                    }
                }
                // 2) 家庭愿望单
                var wlData = (wlCache && wlCache.data) ? wlCache.data : null;
                if (wlData && wlData.GameList && wlData.GameInfo) {
                    for (var j = 0; j < wlData.GameList.length; j++) {
                        var wAppid = wlData.GameList[j];
                        var wGi = wlData.GameInfo[wAppid];
                        if (!wGi || !wGi.name) continue;
                        var wAid = Number(wAppid);
                        if (familySet.has(wAid)) {
                            var ex = _faSearchIndexByAppid.get(wAid);
                            if (ex) { ex.wishlist = true; }
                            continue;
                        }
                        if (_faSearchIndexByAppid.has(wAid)) continue;
                        _faSearchIndexByAppid.set(wAid, {
                            appid: wAid, name: wGi.name, type: 'wishlist',
                            owned: false, wishlist: true,
                        });
                    }
                }
                // 转数组
                _faSearchIndexByAppid.forEach(function(entry) {
                    entry._scoreBias = entry.owned ? 30 : entry.wishlist ? 20 : 0;
                    _faSearchIndex.push(entry);
                });
                _faSearchIndexBuilt = true;
                console.log('[FA] 全局搜索索引已构建: ' + _faSearchIndex.length + ' 条 (family=' + familySet.size + ')');
            }

            // 搜索用名 = 原始名 + 中文别名。家庭库 name 来自 GetSharedLibraryApps
            //   的 app.name（英文），中文名由 faGameNameCache 异步补到 DOM，从不回写索引，
            //   导致搜"人中之龙"这类中文名零结果。把两者拼成 searchName 一起交给拼音库，
            //   英文/中文/拼音首字母三种 query 都能命中。
            function _faBuildSearchName(name, nameZh) {
                return (nameZh && nameZh !== name) ? (name + ' ' + nameZh) : name;
            }
            // 每次搜索前用最新中文名缓存刷新索引（缓存是异步填充的，构建时往往还没加载）
            function _faRefreshSearchNames() {
                var cache = null;
                try { cache = faGameNameCacheLoad(); } catch (e) {}
                if (!cache) return;
                for (var i = 0; i < _faSearchIndex.length; i++) {
                    var e = _faSearchIndex[i];
                    var c = cache[String(e.appid)];
                    var zh = (c && c.name) || '';
                    if (e._nameZh !== zh) {
                        e._nameZh = zh;
                        e.searchName = _faBuildSearchName(e.name, zh);
                    }
                }
            }
            // 搜索：委托 SGLVPinyin.searchByPinyin
            function faSearchGames(query, limit) {
                if (!_faSearchIndexBuilt) faBuildSearchIndex();
                _faRefreshSearchNames();
                var pinyinLib = _faGetPinyinLib();
                if (!pinyinLib) { console.warn('[FA] 拼音库未加载，搜索不可用'); return []; }
                return pinyinLib.searchByPinyin(query, _faSearchIndex, {
                    limit: limit || 30,
                    getName: function(e) { return e.searchName || e.name; },
                });
            }

            // 高亮匹配片段（v2.32：中文别名命中时优先展示中文名）
            function faHighlightMatch(name, query, nameZh) {
                // 中文 query 命中中文别名 → 直接高亮中文名，避免展示一串英文名找不到匹配点
                if (nameZh && query) {
                    var qCn = String(query).trim();
                    if (nameZh.toLowerCase().indexOf(qCn.toLowerCase()) >= 0) {
                        var zhEsc = faEsc(nameZh);
                        var qEsc = faEsc(qCn);
                        return zhEsc.replace(new RegExp(qEsc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>');
                    }
                }
                if (!name || !query) return faEsc(name || '');
                var escaped = faEsc(name);
                var q = String(query).trim();
                if (!q) return escaped;
                var lowerName = name.toLowerCase();
                var lowerQ = q.toLowerCase();
                var idx = lowerName.indexOf(lowerQ);
                if (idx >= 0) {
                    return faEsc(name.slice(0, idx)) + '<mark>' + faEsc(name.slice(idx, idx + q.length)) + '</mark>' + faEsc(name.slice(idx + q.length));
                }
                var nameNoSpace = lowerName.replace(_FA_PUNCT_STRIP_RE, '');
                var qNoSpace = lowerQ.replace(_FA_PUNCT_STRIP_RE, '');
                var idx2 = nameNoSpace.indexOf(qNoSpace);
                if (idx2 >= 0) {
                    var count = 0, startOrig = -1, endOrig = -1;
                    for (var i = 0; i < name.length; i++) {
                        var c = name[i].toLowerCase();
                        if (!_FA_PUNCT_TEST_RE.test(c)) {
                            if (count === idx2) startOrig = i;
                            if (count === idx2 + qNoSpace.length - 1) { endOrig = i + 1; break; }
                            count++;
                        }
                    }
                    if (startOrig >= 0 && endOrig > startOrig) {
                        return faEsc(name.slice(0, startOrig)) + '<mark>' + faEsc(name.slice(startOrig, endOrig)) + '</mark>' + faEsc(name.slice(endOrig));
                    }
                }
                return escaped;
            }

            // 切换搜索下拉浮层显隐
            function _faGsShowPop(show) {
                if (_faGsPopEl) _faGsPopEl.classList.toggle('show', show);
            }
            function faCloseSearchPop() {
                _faGsShowPop(false);
                _faGsFocusIdx = -1;
            }

            // 获取游戏封面缩略图 URL
            function _faGsGetThumbUrl(appid) {
                if (!appid) return '';
                var id = String(appid);
                // 优先使用已验证可用的 URL
                if (typeof _faCoverGood !== 'undefined' && _faCoverGood.has(id)) return _faCoverGood.get(id);
                // 默认使用 cloudflare CDN capsule_184x69
                return FA_COVER_CF + id + '/capsule_184x69.jpg';
            }

            // 渲染搜索结果下拉
            function faRenderSearchResults(query) {
                if (!_faGsPopEl) return;
                var q = String(query || '').trim();
                if (!q) { _faGsShowPop(false); _faGsLastResults = []; return; }
                var results = faSearchGames(q, 30);
                _faGsLastResults = results;
                _faGsFocusIdx = -1;
                if (results.length === 0) {
                    _faGsPopEl.innerHTML = '<div class="fa-gs-empty">'
                        + '<div class="fa-gs-empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>'
                        + '<span>未找到匹配的游戏</span></div>';
                    _faGsShowPop(true);
                    return;
                }
                var header = '<div class="fa-gs-header"><span>搜索结果</span><span class="fa-gs-header-count">' + results.length + '</span></div>';
                var items = results.map(function(entry, idx) {
                    var typeKey = entry.owned ? 'family' : 'wishlist';
                    var typeText = entry.owned ? '家庭库' : '愿望单';
                    // P2-1: 两个分支文案相同，删除无意义三元
                    var subText = '点击查看详情 · AppID ' + entry.appid;
                    var htmlName = faHighlightMatch(entry.name, q, entry._nameZh);
                    var capSrc = _faGsGetThumbUrl(entry.appid);
                    // P2-3: onerror 接入 faLoadCover 多 CDN fallback 链，而非直接隐藏
                    var thumbHtml = capSrc ? '<img src="' + faEscAttr(capSrc) + '" alt="" loading="lazy" data-fa-appid="' + entry.appid + '" onerror="if(this.dataset.faCoverTried!==\'1\'){this.dataset.faCoverTried=\'1\';faLoadCover(this,' + entry.appid + ')}else{this.style.display=\'none\'}">' : '';
                    // 家庭共享徽章
                    var sharedBadge = '';
                    if (entry.owned && entry._gameObj && entry._gameObj.owners) {
                        var ownerCount = entry._gameObj.owners.length;
                        if (ownerCount > 1) {
                            sharedBadge = '<span class="fa-gs-item-shared" title="' + faEscAttr(ownerCount + ' 位成员共享') + '">' + ownerCount + '人共享</span>';
                        }
                    }
                    return '<div class="fa-gs-item" data-idx="' + idx + '" data-appid="' + entry.appid + '" data-type="' + typeKey + '">'
                        + '<div class="fa-gs-item-thumb">' + thumbHtml + '</div>'
                        + '<div class="fa-gs-item-body">'
                        + '<div class="fa-gs-item-name">' + htmlName + '</div>'
                        + '<div class="fa-gs-item-sub">' + faEsc(subText) + '</div>'
                        + '</div>'
                        + '<div class="fa-gs-item-right">'
                        + '<span class="fa-gs-item-type ' + typeKey + '">' + typeText + '</span>'
                        + sharedBadge
                        + '</div>'
                        + '</div>';
                }).join('');
                var footer = '<div class="fa-gs-footer">'
                    + '<span class="fa-gs-footer-hint"><kbd>↑</kbd><kbd>↓</kbd> 选择</span>'
                    + '<span class="fa-gs-footer-hint"><kbd>Enter</kbd> 查看</span>'
                    + '<span class="fa-gs-footer-hint"><kbd>Esc</kbd> 关闭</span>'
                    + '</div>';
                _faGsPopEl.innerHTML = header + items + footer;
                _faGsShowPop(true);
                // 绑定每项点击
                _faGsPopEl.querySelectorAll('.fa-gs-item').forEach(function(itemEl) {
                    var idx = Number(itemEl.dataset.idx);
                    itemEl.addEventListener('mouseenter', function() {
                        _faGsFocusIdx = idx;
                        _faGsUpdateFocusClass();
                    });
                    itemEl.addEventListener('click', function(ev) {
                        ev.preventDefault(); ev.stopPropagation();
                        var target = _faGsLastResults[idx];
                        if (target) _faGsJumpToGame(target);
                    });
                });
            }

            // 更新键盘聚焦项高亮
            function _faGsUpdateFocusClass() {
                if (!_faGsPopEl) return;
                var items = _faGsPopEl.querySelectorAll('.fa-gs-item');
                items.forEach(function(el, i) {
                    if (i === _faGsFocusIdx) el.classList.add('focus');
                    else el.classList.remove('focus');
                });
                if (_faGsFocusIdx >= 0 && items[_faGsFocusIdx]) {
                    items[_faGsFocusIdx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            }

            // ==================== 游戏详情浮窗 ====================
            function faCloseDetailPopup() {
                var overlay = document.getElementById('fa-detail-overlay');
                var pop = document.getElementById('fa-detail-pop');
                if (overlay) overlay.classList.remove('show');
                if (pop) { pop.classList.remove('show'); pop.innerHTML = ''; }
                if (_faDetailEscHandler) {
                    document.removeEventListener('keydown', _faDetailEscHandler);
                    _faDetailEscHandler = null;
                }
            }

            function _faBindDetailClose(pop) {
                var overlay = document.getElementById('fa-detail-overlay');
                var closeBtn = pop.querySelector('#fa-detail-close-btn');
                if (closeBtn) closeBtn.addEventListener('click', faCloseDetailPopup);
                if (overlay) overlay.onclick = faCloseDetailPopup;
                if (_faDetailEscHandler) document.removeEventListener('keydown', _faDetailEscHandler);
                // P0-1: stopImmediatePropagation 阻止 ESC 冒泡到面板级 escHandler，避免详情浮窗和面板同时关闭
                _faDetailEscHandler = function(e) {
                    if (e.key === 'Escape') {
                        e.stopImmediatePropagation();
                        faCloseDetailPopup();
                    }
                };
                document.addEventListener('keydown', _faDetailEscHandler, true);
            }

            function faShowGameDetailPopup(appid, entry) {
                var overlay = document.getElementById('fa-detail-overlay');
                var pop = document.getElementById('fa-detail-pop');
                if (!overlay || !pop) { console.warn('[FA] 详情浮窗容器未找到'); return; }
                pop.innerHTML = '<button class="fa-detail-close" id="fa-detail-close-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
                    + '<div class="fa-detail-scroll"><div class="fa-detail-loading">'
                    + '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#06cfbe" stroke-width="2" style="animation:fa-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
                    + '<span>正在获取游戏详情…</span></div></div>';
                overlay.classList.add('show');
                pop.classList.add('show');
                _faBindDetailClose(pop);
                _faLoadAndRenderDetail(appid, entry, pop);
            }

            async function _faLoadAndRenderDetail(appid, entry, pop) {
                // P0-2: 请求 token 防竞态——快速连续点击不同搜索结果时，旧请求完成后不覆盖新请求渲染的内容
                var token = ++_faDetailToken;
                var A = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVAppDetail)
                    || (typeof window !== 'undefined' && window.SGLVAppDetail);
                if (!A || typeof A.loadDetail !== 'function') {
                    if (token === _faDetailToken) _faRenderDetailError(pop, appid, entry, 'SGLVAppDetail 库未加载');
                    return;
                }
                try {
                    var d = await A.loadDetail(appid, { useCache: true });
                    if (token !== _faDetailToken) return; // 已被新请求取代，丢弃旧结果
                    if (!d) { _faRenderDetailError(pop, appid, entry, 'API 无数据返回'); return; }
                    _faRenderDetailContent(pop, appid, entry, d);
                } catch (e) {
                    _faRenderDetailError(pop, appid, entry, e.message || String(e));
                }
            }

            function _faRenderDetailError(pop, appid, entry, msg) {
                pop.innerHTML = '<button class="fa-detail-close" id="fa-detail-close-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
                    + '<div class="fa-detail-scroll"><div class="fa-detail-error">'
                    + '<span>加载失败</span>'
                    + '<span style="font-size:10px;color:#6e7681">' + faEsc(msg) + '</span>'
                    + '<button class="fa-detail-btn fa-detail-btn-secondary" id="fa-detail-retry">重试</button>'
                    + '</div></div>';
                _faBindDetailClose(pop);
                var retry = pop.querySelector('#fa-detail-retry');
                if (retry) retry.addEventListener('click', function() { faShowGameDetailPopup(appid, entry); });
            }

            function _faRenderDetailContent(pop, appid, entry, d) {
                var platforms = [];
                if (d.platforms) {
                    if (d.platforms.win) platforms.push('Windows');
                    if (d.platforms.mac) platforms.push('macOS');
                    if (d.platforms.linux) platforms.push('SteamOS+Linux');
                }
                var priceHtml = '';
                if (d.isFree) {
                    priceHtml = '<span class="fa-detail-price-free">免费</span>';
                } else {
                    // 修复货币符号 — 优先使用 entry._gameObj 中的用户地区价格(faCurrency.cc 获取),
                    //   其次根据 d.cnPrice.currency 选择正确符号(Steam 可能对登录用户忽略 cc=cn,
                    //   返回用户实际所在地区价格如 INR,但旧代码硬编码 ¥ 导致符号错误)
                    faDetectUserCurrency();
                    var gi = (entry && entry._gameObj) ? entry._gameObj : null;
                    if (gi && Number(gi.finalPrice) > 0) {
                        priceHtml = '<span class="fa-detail-price-val">' + faCurrency.symbol + gi.finalPrice + '</span>';
                        if (gi.discountPct > 0) priceHtml += '<span class="fa-detail-price-discount">-' + gi.discountPct + '%</span>';
                    } else if (d.cnPrice) {
                        var curSym = faCurrencySymbol(d.cnPrice.currency);
                        priceHtml = '<span class="fa-detail-price-val">' + curSym + d.cnPrice.price + '</span>';
                        if (d.cnPrice.discount > 0) priceHtml += '<span class="fa-detail-price-discount">-' + d.cnPrice.discount + '%</span>';
                    }
                }
                var metaHtml = '';
                if (d.metacritic && d.metacritic.score) {
                    var s = d.metacritic.score;
                    var c = s >= 75 ? '#4ade80' : s >= 50 ? '#fbbf24' : '#f87171';
                    metaHtml = '<a class="fa-detail-metacritic" href="' + faEscAttr(d.metacritic.url || '#') + '" target="_blank" rel="noopener" style="background:' + c + '22;color:' + c + ';border:1px solid ' + c + '55">Metacritic ' + s + '</a>';
                }
                var reviewHtml = '';
                if (d.reviews && d.reviews.summary) {
                    reviewHtml = '<div style="font-size:11px;color:#8b949e;margin:6px 0">' + faEsc(d.reviews.summary) + (d.reviews.count ? ' (' + faEsc(d.reviews.count) + ')' : '') + '</div>';
                }
                var genresHtml = (d.genres && d.genres.length)
                    ? '<div class="fa-detail-tags">' + d.genres.map(function(g) { return '<span class="fa-detail-tag">' + faEsc(g) + '</span>'; }).join('') + '</div>' : '';
                var shotsHtml = (d.screenshots && d.screenshots.length)
                    ? '<div class="fa-detail-shots">' + d.screenshots.slice(0, 6).map(function(s) {
                        return '<div class="fa-detail-shot"><img src="' + faEscAttr(s.thumbnail || s.full) + '" alt="" loading="lazy" onerror="this.parentElement.style.display=\'none\'"></div>';
                      }).join('') + '</div>' : '';
                var storeUrl = 'https://store.steampowered.com/app/' + appid;
                var actionsHtml = '<a class="fa-detail-btn fa-detail-btn-primary" href="' + storeUrl + '" target="_blank" rel="noopener">商店页面</a>';
                // 家庭库游戏显示共享者信息
                if (entry && entry.owned && entry._gameObj && entry._gameObj.owners && entry._gameObj.owners.length > 0) {
                    var ownerNames = entry._gameObj.owners.map(function(sid) {
                        return (saves.familyInfo && saves.familyInfo.steamIdtoName && saves.familyInfo.steamIdtoName[sid]) ? saves.familyInfo.steamIdtoName[sid] : sid;
                    }).join('、');
                    // P2-4: 贡献者信息改为 span 展示（无点击交互，避免 button 误导用户）
                    actionsHtml += '<span class="fa-detail-btn fa-detail-btn-secondary" style="cursor:default">贡献者: ' + faEsc(ownerNames) + '</span>';
                }

                pop.innerHTML = '<button class="fa-detail-close" id="fa-detail-close-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
                    + '<div class="fa-detail-scroll">'
                    + (d.cover ? '<div class="fa-detail-hero"><img src="' + faEscAttr(d.cover) + '" alt="" onerror="this.parentElement.style.display=\'none\'"></div>' : '')
                    + '<div class="fa-detail-body">'
                    + '<div class="fa-detail-name">' + faEsc(d.name || (entry && entry.name) || '') + '</div>'
                    + metaHtml
                    + reviewHtml
                    + (d.shortDesc ? '<div class="fa-detail-desc">' + faEsc(d.shortDesc) + '</div>' : '')
                    + '<dl class="fa-detail-meta">'
                    + (d.developers && d.developers.length ? '<dt>开发商</dt><dd>' + faEsc(d.developers.join(', ')) + '</dd>' : '')
                    + (d.publishers && d.publishers.length ? '<dt>发行商</dt><dd>' + faEsc(d.publishers.join(', ')) + '</dd>' : '')
                    + (d.releaseDate ? '<dt>发售日期</dt><dd>' + faEsc(d.releaseDate) + '</dd>' : '')
                    + (platforms.length ? '<dt>平台</dt><dd>' + faEsc(platforms.join(', ')) + '</dd>' : '')
                    + (priceHtml ? '<dt>价格</dt><dd>' + priceHtml + '</dd>' : '')
                    + '</dl>'
                    + genresHtml
                    + shotsHtml
                    + '<div class="fa-detail-actions">' + actionsHtml + '</div>'
                    + '</div></div>';
                _faBindDetailClose(pop);
            }

            // 跳转游戏核心逻辑：统一弹出游戏详情浮窗
            function _faGsJumpToGame(entry) {
                if (!entry) return;
                faCloseSearchPop();
                if (_faGsInputEl) {
                    _faGsInputEl.value = '';
                    _faGsInputEl.dispatchEvent(new Event('input'));
                }
                faShowGameDetailPopup(entry.appid, entry);
            }

            // 输入防抖
            var _faGsDebounceTimer = null;
            function _faGsDebouncedRender(q) {
                if (_faGsDebounceTimer) clearTimeout(_faGsDebounceTimer);
                _faGsDebounceTimer = setTimeout(function() { faRenderSearchResults(q); }, 150);
            }

            // 绑定全局搜索框事件
            function faBindGlobalSearchEvents() {
                _faGsInputEl = panel.querySelector('#fa-global-search-input');
                _faGsPopEl = panel.querySelector('#fa-global-search-pop');
                _faGsSearchWrap = panel.querySelector('#fa-global-search');
                _faGsClearBtn = panel.querySelector('#fa-global-search-clear');
                if (!_faGsInputEl || !_faGsPopEl) return;
                // 输入事件
                _faGsInputEl.addEventListener('input', function() {
                    var v = _faGsInputEl.value;
                    if (v) _faGsSearchWrap.classList.add('has-text');
                    else _faGsSearchWrap.classList.remove('has-text');
                    if (!v.trim()) {
                        _faGsShowPop(false);
                        _faGsLastResults = [];
                        _faGsFocusIdx = -1;
                        return;
                    }
                    _faGsDebouncedRender(v);
                });
                // 焦点聚焦 → 如有内容则打开下拉
                _faGsInputEl.addEventListener('focus', function() {
                    if (_faGsInputEl.value.trim() && _faGsLastResults.length) _faGsShowPop(true);
                });
                // 键盘事件
                _faGsInputEl.addEventListener('keydown', function(e) {
                    var key = e.key;
                    if (key === 'ArrowDown') {
                        e.preventDefault();
                        if (!_faGsLastResults.length) return;
                        _faGsShowPop(true);
                        _faGsFocusIdx = (_faGsFocusIdx + 1) % _faGsLastResults.length;
                        _faGsUpdateFocusClass();
                    } else if (key === 'ArrowUp') {
                        e.preventDefault();
                        if (!_faGsLastResults.length) return;
                        _faGsShowPop(true);
                        _faGsFocusIdx = _faGsFocusIdx <= 0 ? _faGsLastResults.length - 1 : _faGsFocusIdx - 1;
                        _faGsUpdateFocusClass();
                    } else if (key === 'Enter') {
                        e.preventDefault();
                        if (_faGsFocusIdx >= 0 && _faGsLastResults[_faGsFocusIdx]) {
                            _faGsJumpToGame(_faGsLastResults[_faGsFocusIdx]);
                        } else if (_faGsLastResults.length > 0) {
                            _faGsJumpToGame(_faGsLastResults[0]);
                        }
                    } else if (key === 'Escape') {
                        e.preventDefault();
                        if (_faGsPopEl.classList.contains('show')) {
                            faCloseSearchPop();
                        } else {
                            _faGsInputEl.value = '';
                            _faGsInputEl.dispatchEvent(new Event('input'));
                            _faGsInputEl.blur();
                        }
                    }
                });
                // 清除按钮
                if (_faGsClearBtn) {
                    _faGsClearBtn.addEventListener('click', function(e) {
                        e.preventDefault(); e.stopPropagation();
                        _faGsInputEl.value = '';
                        _faGsInputEl.dispatchEvent(new Event('input'));
                        _faGsInputEl.focus();
                    });
                }
                // 点击外部关闭下拉
                // P1-3: 保存监听器引用，closePanel 时移除，避免多次开关面板后监听器堆积
                _faGsDocMousedownHandler = function(e) {
                    if (!_faGsSearchWrap) return;
                    if (_faGsSearchWrap.contains(e.target)) return;
                    faCloseSearchPop();
                };
                document.addEventListener('mousedown', _faGsDocMousedownHandler, true);
                // 切换 tab 时关闭下拉
                panel.addEventListener('click', function(e) {
                    if (e.target.closest('[data-fa-nav]')) faCloseSearchPop();
                });
            }

            // 注入 SGLVAppDetail 宿主 API
            (function faInjectSGLVAppDetailHost() {
                try {
                    var A = (typeof unsafeWindow !== 'undefined' && unsafeWindow.SGLVAppDetail)
                        || (typeof window !== 'undefined' && window.SGLVAppDetail);
                    if (!A || typeof A.setHostApi !== 'function') return;
                    A.setHostApi({
                        getOwnedGames: function() {
                            var arr = [];
                            if (saves && saves.familyGameList && saves.familyGameList.GameInfo) {
                                saves.familyGameList.GameList.forEach(function(appid) {
                                    var gi = saves.familyGameList.GameInfo[appid];
                                    if (gi) arr.push({ appid: Number(appid), name: gi.name, owners: gi.owners || [] });
                                });
                            }
                            return arr;
                        },
                        isGameOwnedByMe: function(g) {
                            if (!g || !g.owners || !saves.steamid) return false;
                            return g.owners.indexOf(saves.steamid) >= 0;
                        },
                        getGameOwnerNames: function(g) {
                            if (!g || !g.owners) return '';
                            return g.owners.map(function(sid) {
                                return (saves.familyInfo && saves.familyInfo.steamIdtoName && saves.familyInfo.steamIdtoName[sid]) ? saves.familyInfo.steamIdtoName[sid] : sid;
                            }).join(', ');
                        },
                        getActiveSteamId: function() { return saves.steamid || ''; },
                    });
                } catch (e) { /* ignore */ }
            })();

            // 绑定搜索事件 + 预构建索引
            faBindGlobalSearchEvents();
            try { faBuildSearchIndex(); } catch (e) { console.warn('[FA] 搜索索引预构建失败:', e); }

            // 初始化当前标签
            // 面板创建即初始化共享年份 —— 首次 _faTabSig('heatmap') 即拿到稳定值，
            // 消除「sig 用 null 算 / 渲染中变最新年」的签名漂移（旧路径首次切热力图必多一次全量渲染）
            try { if (faYear === null) _faInitFaYear(); } catch (e) {}
            showTab(window[activeTabKey]);
            // 初始化购买动态
            renderActivityPage(1);
            // 面板打开后预热价值洞察数据（延迟3s后台静默拉取，切到标签页时秒开）
            preheatValueInsightsData();
            // 面板打开后预热 DLC 数据库 + 应用类型映射（延迟2s双源并发加载）
            preheatDlcData();
            // 面板打开后预热年度大作(GOTY)数据（延迟2s后台加载，愿望单/共享冷却筛选可用）
            faLoadGotyData(false);

            // ===================== observer_5: Chart.js 图表 =====================
            function observer_5(retry){
                retry = retry || 0;
                let ctx = document.getElementById('Family_countChart')
                if(ctx){
                    // 修复：重复打开面板或切换标签回到贡献分布时，同一 canvas 上会残留旧 Chart 实例，
                    // 直接 new Chart 会抛 "Canvas is already in use"，此处先销毁再重建
                    destroyFaChart();
                    if (window.Chart && typeof Chart.getChart === 'function') {
                        var existingChart = Chart.getChart(ctx);
                        if (existingChart) { try { existingChart.destroy(); } catch(e){console.warn('[FA]', e)} }
                    }
                    // 修复：observer_5 会被 showTab 与面板初始化重复调用，事件监听只允许绑定一次，
                    // 否则"现在扫描"/导出按钮会重复触发
                    if (!ctx.dataset.faEventsBound) {
                        ctx.dataset.faEventsBound = '1';
                        btn_scan_now.addEventListener('click', () => {
                            scan(true)
                            closePanel()
                        })
                        // Export button handlers
                        let btnExportCSV = document.getElementById('btn_export_csv');
                        let btnExportJSON = document.getElementById('btn_export_json');
                        if(btnExportCSV) btnExportCSV.addEventListener('click', exportCSV);
                        if(btnExportJSON) btnExportJSON.addEventListener('click', exportJSON);
                        // 商店标记开关事件
                        let cbStoreMarking = document.getElementById('fa_cb_store_marking');
                        if (cbStoreMarking) {
                            cbStoreMarking.addEventListener('change', function() {
                                saves.settings.enableStoreMarking = this.checked;
                                savestorage();
                                // 提示用户：开关已变更，刷新页面后生效
                                var msg = this.checked ? '商店页面游戏标记已开启' : '商店页面游戏标记已关闭（Keylol 不受影响）';
                                faToast.success(msg);
                                try { if (typeof faScanWishlistHighlights === 'function') faScanWishlistHighlights(); } catch (_e0) {}
                            });
                        }
                        // 愿望单家庭组已有高亮开关事件
                        let cbWishlistHl = document.getElementById('fa_cb_wishlist_hl');
                        if (cbWishlistHl) {
                            cbWishlistHl.addEventListener('change', function() {
                                saves.settings.wishlistFamilyHighlight = this.checked;
                                savestorage();
                                if (typeof faScanWishlistHighlights === 'function') faScanWishlistHighlights();
                                faToast.success(this.checked ? '愿望单家庭组已有高亮已开启' : '愿望单家庭组已有高亮已关闭');
                            });
                        }
                    }

                    // Color palette
                    let palette = [
                        ['rgba(6,207,190,0.95)', 'rgba(6,207,190,0.45)'],
                        ['rgba(84,160,255,0.90)', 'rgba(84,160,255,0.40)'],
                        ['rgba(255,159,67,0.90)', 'rgba(255,159,67,0.40)'],
                        ['rgba(46,213,115,0.90)', 'rgba(46,213,115,0.40)'],
                        ['rgba(255,107,107,0.90)', 'rgba(255,107,107,0.40)'],
                        ['rgba(162,155,254,0.90)', 'rgba(162,155,254,0.40)'],
                        ['rgba(255,205,86,0.90)', 'rgba(255,205,86,0.40)']
                    ];
                    let borderColors = [
                        '#06cfbe', '#54a0ff', '#ff9f43', '#2ed573',
                        '#ff6b6b', '#a29bfe', '#ffcd56'
                    ];

                    let labels = []
                    let datasets = []
                    let membermap = {}
                    let i = 0
                    let maxOwners = Math.min(saves.familyInfo.family_member.length, MAX_FAMILY);
                    saves.familyInfo.family_member.slice(0, MAX_FAMILY).forEach((member) => {
                        labels.push(member.userName)
                        membermap[member.steamid] = i
                        let ci = maxOwners - i - 1;
                        datasets.push({
                            // 图例精简（N人共同贡献 → N人贡献，单独贡献 → 1人贡献）
                            label: `${maxOwners - i}人贡献`,
                            data: [],
                            borderWidth: 1.5,
                            backgroundColor: palette[ci % palette.length][0],
                            borderColor: borderColors[ci % borderColors.length],
                            borderRadius: 5,
                            borderSkipped: false,
                            hoverBorderWidth: 2,
                            hoverBorderColor: '#ffffff',
                            // 限制最大柱宽，避免柱子过宽显扁平
                            maxBarThickness: 56,
                        })
                        // 数据位固定为 MAX_FAMILY（6），为待加入成员预留位置（补 0）
                        for (let k = 0; k < MAX_FAMILY; k++) datasets[i].data.push(0)
                        if(i == maxOwners - 1){
                            datasets[i].label = "1人贡献"
                        }
                        i++
                    })
                    // x 轴预留待加入成员位置（如当前 4 人则补 2 个占位）
                    for (let k = maxOwners; k < MAX_FAMILY; k++) labels.push('待加入')

                    // 统计范围——近半年模式仅统计入库时间(time)在近 6 个月内的游戏，成员位置与堆叠档位保持不变
                    let rangeTotal = 0;
                    const halfYearCutoff = (function(){ const d = new Date(); d.setMonth(d.getMonth() - 6); return Math.floor(d.getTime() / 1000); })();
                    for (let key in saves.familyGameList.GameInfo){
                        let game = saves.familyGameList.GameInfo[key]
                        if (contribRangeMode === 'halfyear' && (!(game.time > 0) || game.time < halfYearCutoff)) continue;
                        rangeTotal++;
                        game.owners.forEach((owner) => {
                            if(membermap[owner] !== undefined) {
                                // 注意：数据集索引基于 datasets.length（实际成员数档位数），而非 labels.length（已含占位）
                                datasets[datasets.length - game.owners.length].data[membermap[owner]] += 1
                            }
                        })
                    }

                    // 创建渐变填充
                    let gradCtx = ctx.getContext('2d');
                    datasets.forEach((ds, idx) => {
                        let ci = maxOwners - idx - 1;
                        if (ci < 0) ci = 0;
                        let grad = gradCtx.createLinearGradient(0, 0, 0, ctx.height);
                        grad.addColorStop(0, palette[ci % palette.length][0]);
                        grad.addColorStop(1, palette[ci % palette.length][1]);
                        ds.backgroundColor = grad;
                    });

                    // 创建图表（隐藏默认图例）
                    // 点击柱状图任意柱条可打开共享分布详情覆盖层
                    // 加 Chart.js 守卫 — @require 的 chart.js 若在油猴 beta 版加载失败或
                    //   时序延迟，直接 new Chart 会抛 ReferenceError 中断 observer_5，导致贡献分布
                    //   默认视图渲染失败、"我的贡献"覆盖层无法打开。此处提前判断并安全降级。
                    if (typeof window.Chart === 'undefined') {
                        console.warn('[FA] Chart.js 未加载，贡献分布图暂不可用');
                        return;
                    }
                    let chartInstance = new Chart(ctx, {
                        type: 'bar',
                        data: { labels: labels, datasets: datasets },
                        options: {
                            animation: { duration: 800, easing: 'easeOutQuart' },
                            // 点击柱状图触发共享分布详情
                            onClick: function(evt, elements) {
                                if (elements && elements.length > 0) {
                                    shareDetailPage = 1; // 重置分页
                                    renderShareDetailOverlay();
                                }
                            },
                            onHover: (evt, elements) => {
                                evt.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
                            },
                            layout: { padding: { top: 8 } },
                            plugins: {
                                legend: { display: false },
                                title: {
                                    display: true,
                                    // 近半年模式不再在标题追加范围标识（切换按钮已表明统计范围）
                                    text: '家庭库贡献分布图',
                                    color: '#c7d5e0',
                                    font: { size: 15, weight: '600', family: "'Motiva Sans',Arial,sans-serif" },
                                    padding: { bottom: 18 }
                                },
                                tooltip: {
                                    backgroundColor: 'rgba(15,23,42,0.96)',
                                    titleColor: '#06cfbe',
                                    bodyColor: '#c7d5e0',
                                    borderColor: 'rgba(6,207,190,0.25)',
                                    borderWidth: 1,
                                    padding: 12,
                                    cornerRadius: 8,
                                    titleFont: { weight: 'bold', size: 13 },
                                    bodyFont: { size: 12 },
                                    // tooltip 底部增加"点击查看详情"提示
                                    footerColor: '#06cfbe',
                                    footerFont: { size: 11, weight: 'normal' },
                                    footerSpacing: 6,
                                    callbacks: {
                                        label: function(ctx) {
                                            return ' ' + ctx.dataset.label + ': ' + ctx.raw + ' 个游戏';
                                        },
                                        footer: function() {
                                            return '点击查看详情';
                                        }
                                    }
                                }
                            },
                            responsive: true,
                            maintainAspectRatio: true,
                            aspectRatio: 560 / 415,
                            interaction: { mode: 'index', intersect: false },
                            scales: {
                                x: {
                                    stacked: true,
                                    // 待加入占位成员标签置灰，与真实成员区分
                                    ticks: { color: function(c) { return c.index >= maxOwners ? '#475569' : '#8a9ba8'; }, font: { size: 11, weight: '500' }, padding: 6 },
                                    grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false }
                                },
                                y: {
                                    beginAtZero: true,
                                    stacked: true,
                                    ticks: {
                                        color: '#8a9ba8',
                                        font: { size: 11 },
                                        callback: function(v) { return v + ' 个' },
                                        padding: 8,
                                        stepSize: Math.max(1, Math.ceil(Math.max(rangeTotal, 1) / 8))
                                    },
                                    grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false }
                                }
                            }
                        },
                        plugins: [{
                            id: 'barShadow',
                            afterDatasetsDraw: function(chart) {
                                let ctx2 = chart.ctx;
                                ctx2.save();
                                ctx2.globalCompositeOperation = 'destination-over';
                                chart.data.datasets.forEach((_ds, di) => {
                                    let meta = chart.getDatasetMeta(di);
                                    if (!meta || !meta.data) return;
                                    meta.data.forEach((bar) => {
                                        let x = bar.x, y = bar.y, w = bar.width;
                                        let base = bar.base;
                                        if (base === undefined || bar.hidden) return;
                                        ctx2.fillStyle = 'rgba(0,0,0,0.12)';
                                        ctx2.beginPath();
                                        ctx2.moveTo(x - w/2, (y + base) / 2 + 2);
                                        ctx2.lineTo(x + w/2, (y + base) / 2 + 2);
                                        ctx2.lineTo(x + w/2, base);
                                        ctx2.lineTo(x - w/2, base);
                                        ctx2.closePath();
                                        ctx2.fill();
                                    });
                                });
                                ctx2.restore();
                            }
                        }]
                    });

                    // 保存实例引用，供关闭面板/重建前销毁
                    window.__faChartInstance = chartInstance;

                    // ===================== 自定义 HTML 图例 =====================
                    let chartContainer = ctx.parentElement;
                    let oldLegend = chartContainer.querySelector('#customChartLegend');
                    if (oldLegend) oldLegend.remove();
                    let legendHtml = '<div id="customChartLegend" style="display:flex;flex-wrap:wrap;justify-content:center;gap:16px;margin-top:14px;padding:12px 16px;'
                        + 'background:linear-gradient(135deg,rgba(6,207,190,0.06) 0%,rgba(84,160,255,0.04) 50%,rgba(255,159,67,0.06) 100%);'
                        + 'border:1px solid rgba(255,255,255,0.06);border-radius:10px;">';
                    datasets.forEach((ds, idx) => {
                        let ci = maxOwners - idx - 1;
                        if (ci < 0) ci = 0;
                        let solidColor = borderColors[ci % borderColors.length];
                        legendHtml += '<span style="display:flex;align-items:center;gap:7px;font-size:12px;color:#94a3b8;cursor:default;transition:color 0.2s;" '
                            + 'onmouseover="this.style.color=\'#e2e8f0\'" onmouseout="this.style.color=\'#94a3b8\'">'
                            + '<span style="width:14px;height:14px;border-radius:8px;background:' + solidColor + ';flex-shrink:0;box-shadow:0 0 6px ' + solidColor + '40;"></span>'
                            + '<span>' + ds.label + ': <b style="color:#c7d5e0">' + ds.data.reduce((a, b) => a + b, 0) + '</b></span></span>';
                    });
                    legendHtml += '</div>';
                    chartContainer.insertAdjacentHTML('beforeend', legendHtml);

                }else if(retry < 40){
                    setTimeout(function(){ observer_5(retry + 1); }, 200)
                }
            }

            // ===================== escapeCSV / exportCSV / exportJSON =====================
            function escapeCSV(str) {
                if (str == null) return '';
                str = String(str);
                if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
                    return '"' + str.replace(/"/g, '""') + '"';
                }
                return str;
            }

            function exportCSV() {
                let now = new Date();
                let dateStr = now.getFullYear() + ('0'+(now.getMonth()+1)).slice(-2) + ('0'+now.getDate()).slice(-2);
                let filename = 'steam-family-' + familyGroupId + '-' + dateStr + '.csv';
                let csvRows = [];
                csvRows.push('# Steam家庭库游戏数据');
                csvRows.push('# 家庭组: ' + escapeCSV(familyName) + ' (ID: ' + familyGroupId + ')');
                csvRows.push('# 成员数: ' + memberCount + ' | 游戏总数: ' + totalGames + ' | 独占贡献: ' + singleOwnerCount + ' | 人均: ' + avgGames);
                csvRows.push('# 导出时间: ' + timestampToTime(Math.floor(Date.now()/1000)));
                csvRows.push('# 上次扫描: ' + timestampToTime(saves.lastupDateTime));
                csvRows.push('');
                csvRows.push(['游戏名称', 'AppID', '购入时间', '购买者', '拥有者数', '拥有者名单'].map(escapeCSV).join(','));
                saves.familyGameList.GameList.forEach(appid => {
                    let g = saves.familyGameList.GameInfo[appid];
                    let lastOwner = saves.familyInfo.steamIdtoName[g.owners.at(-1)] || '';
                    let ownerList = g.owners.map(sid => saves.familyInfo.steamIdtoName[sid] || sid).join('; ');
                    csvRows.push([
                        g.name,
                        appid,
                        timestampToTime(g.time),
                        lastOwner,
                        g.owners.length,
                        ownerList
                    ].map(escapeCSV).join(','));
                });
                let bom = '\uFEFF';
                let blob = new Blob([bom + csvRows.join('\n')], {type: 'text/csv;charset=utf-8;'});
                let url = URL.createObjectURL(blob);
                let a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                faToast.success('CSV 导出成功');
            }

            function exportJSON() {
                let now = new Date();
                let dateStr = now.getFullYear() + ('0'+(now.getMonth()+1)).slice(-2) + ('0'+now.getDate()).slice(-2);
                let filename = 'steam-family-' + familyGroupId + '-' + dateStr + '.json';
                let exportData = {
                    export_time: timestampToTime(Math.floor(Date.now()/1000)),
                    family_groupid: familyGroupId,
                    family_name: familyName,
                    member_count: memberCount,
                    total_games: totalGames,
                    single_owner_count: singleOwnerCount,
                    avg_games_per_member: avgGames,
                    last_scan_time: timestampToTime(saves.lastupDateTime),
                    family_members: saves.familyInfo.family_member.map(m => ({steamid: m.steamid, userName: m.userName})),
                    games: saves.familyGameList.GameList.map(appid => ({
                        appid: appid,
                        name: saves.familyGameList.GameInfo[appid].name,
                        owners: saves.familyGameList.GameInfo[appid].owners.map(sid => saves.familyInfo.steamIdtoName[sid] || sid),
                        owner_steamids: saves.familyGameList.GameInfo[appid].owners,
                        time_acquired: saves.familyGameList.GameInfo[appid].time,
                        time_readable: timestampToTime(saves.familyGameList.GameInfo[appid].time),
                        icon_hash: saves.familyGameList.GameInfo[appid].icon_hash
                    }))
                };
                let blob = new Blob([JSON.stringify(exportData, null, 2)], {type: 'application/json'});
                let url = URL.createObjectURL(blob);
                let a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                faToast.success('JSON 导出成功');
            }

            // ===================== 动态加载自动更新 =====================
            observer_5();
            // 断开上一次面板实例遗留的观察器 —— 旧实例闭包持有冻结的
            // 筛选状态（actFilterSid/actFilterExclusive），触发时会用过期状态
            // 重渲染购买动态，表现为"取消独占后列表又被旧状态刷回"。面板每次
            // 打开都会新建本观察器，旧的必须先断开，避免跨实例脏渲染
            if (window.__faActivityRefreshObserver) {
                try { window.__faActivityRefreshObserver.disconnect(); } catch (e) {}
            }
            const refreshObserver = new MutationObserver((mutations) => {
                for (const mutation of mutations) {
                    if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                        if (document.getElementById('familyAnalysisPanel')) {
                            const el = mutation.addedNodes[0];
                            if (el.nodeType === 1 && (el.closest && el.closest('.family_updater'))) {
                                renderActivityPage(currentPage);
                                if (window[activeTabKey] === 'growth') renderGrowthTab();
                                if (window[activeTabKey] === 'heatmap') renderHeatmapTab();
                                if (window[activeTabKey] === 'insights') renderMemberInsightsTab();
                            }
                        }
                    }
                }
            });
            refreshObserver.observe(panel, { childList: true, subtree: true });
            window.__faActivityRefreshObserver = refreshObserver;
        }
    }
    function faScanSelector(root, sel, style) {
        if (!root) return false;
        root.querySelectorAll(sel).forEach(function (bar) { addflag(bar, style); });
        return true;
    }

    function observer_6(retry) {
        retry = retry || 0;
        if (!faScanSelector(document.getElementById('wishlist_ctn'), 'div.wishlist_row')) {
            if (retry < 50) setTimeout(function () { observer_6(retry + 1); }, 200);
        }
    }

    function observer_4(retry) {
        retry = retry || 0;
        if (!faScanSelector(document.getElementById('search_result_container'), 'a.search_result_row.ds_collapse_flag', 'clear: left;')) {
            if (retry < 40) setTimeout(function () { observer_4(retry + 1); }, 200);
        }
    }

    function observer_3(retry) {
        retry = retry || 0;
        var homeTabs = document.querySelector('div.home_tabs_content');
        if (homeTabs) {
            faScanSelector(homeTabs, 'a.tab_item', 'clear: both;');
            [
                ['div.carousel_container.maincap', 'a.store_main_capsule'],
                ['div.carousel_container.spotlight', 'div.home_area_spotlight'],
                ['div.carousel_container.spotlight', 'a.store_capsule'],
                ['#module_deep_dive', 'a.store_capsule'],
                ['#module_recommender', 'a.store_capsule'],
                ['#recommended_creators_carousel', 'a.store_capsule'],
                ['div.specials_under10_content', 'a.store_capsule'],
                ['div.marketingmessage_area', 'a.home_marketing_message']
            ].forEach(function (pair) {
                faScanSelector(document.querySelector(pair[0]), pair[1]);
            });
        } else if (retry < 40) {
            setTimeout(function () { observer_3(retry + 1); }, 200);
        }
    }

    // 发行商/开发商/系列/相似推荐页初始扫描（React 异步渲染，2s 后兜底重扫一次，
    // 后续新增/懒加载卡片由 MutationObserver 接管；addflag 内部有防重复检测）
    // 增加 1s/3s/5s 多次重扫以覆盖懒加载，选择器追加 a.tab_item[data-ds-appid]
    function observer_capsule_pages(){
        const capsuleSelector = 'a.store_capsule[data-ds-appid], a.similar_grid_capsule[data-ds-appid], a.tab_item[data-ds-appid]';
        function scan(){
            document.body.querySelectorAll(capsuleSelector).forEach(function(bar){
                addflag(bar);
            });
        }
        scan();
        setTimeout(scan, 1000);
        setTimeout(scan, 3000);
        setTimeout(scan, 5000);
    }

    function observer_2(retry){
        retry = retry || 0;
        let block = document.querySelector('div.queue_and_playtime')
        if(block){
            appid = Number(url.split('/')[2])
            if(faInFamilyLib(appid)){
                addBanner(block,appid)
                // React 重绘可能抹掉注入的标记（各浏览器 hydration 时机不同,
                //   表现为"某些浏览器整块标记消失"）。有限次校验补插:只在标记缺失时重插,
                //   addBanner 内部幂等清理保证不叠双份;标记在则什么都不做。
                ;[1500, 4000, 8000].forEach(function (ms) {
                    setTimeout(function () {
                        var b = document.querySelector('div.queue_and_playtime');
                        if (b && !b.querySelector('#see_family_benefactor')) addBanner(b, appid);
                    }, ms);
                });
            }
        }else if(retry < 40){
            setTimeout(function(){ observer_2(retry + 1); }, 200)
        }
    }
    // 统一 appId 提取函数（参考 Steam-PSPlus-mark.js 的 appIdFromNode 设计）
    // 优先从 data-ds-appid / data-app-id 属性获取，回退到 href URL 解析 /app/{appid}
    // 解决部分列表标签（如 home_marketing_message、部分 capsule）仅有 URL 无 data-ds-appid 导致匹配不到的问题
    function getAppIdFromNode(node) {
        if (!node || !node.getAttribute) return null;
        // 1. data-ds-appid（支持逗号分隔的捆绑包，取首个）
        var ds = node.getAttribute('data-ds-appid');
        if (ds) return ds.split(',')[0].trim();
        // 2. data-app-id
        var dai = node.getAttribute('data-app-id');
        if (dai) return dai.split(',')[0].trim();
        // 3. 从 href 解析 /app/{appid}（参考 PS Plus appIdFromNode 回退逻辑）
        var href = node.href || node.getAttribute('href') || '';
        var m = /\/app\/(\d+)/.exec(href);
        return m ? m[1] : null;
    }
    // 家庭共享标记图标（紫色三人家庭组 SVG 图标，白色三头一身剪影）
    const FAMILY_SHARE_FLAG_ICON = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='%23ffffff'%3E%3Ccircle cx='12' cy='6.6' r='3.4'/%3E%3Ccircle cx='4.6' cy='9.2' r='2.6'/%3E%3Ccircle cx='19.4' cy='9.2' r='2.6'/%3E%3Cpath d='M3 22.5c0-5 4-8.6 9-8.6s9 3.6 9 8.6v.5H3z'/%3E%3C/svg%3E";
    // 检测横版游戏条目 — 捆绑包/搜索结果/愿望单/标签页等宽条目布局
    // 这类条目宽远大于高,Steam 原生 .ds_flag 的 width:100% 会使家庭共享标记横跨整行,
    // 造成大面积紫色横幅。需改用紧凑图标徽章(.fa-fs-compact)定位在封面左上角。
    // 修复标准 capsule 小矩形卡片(184x69/231x87 等,宽高比>2.5)被误判为横版条目
    //   的问题。增加 capsule 类名排除 + 最小宽度阈值(>500px),确保只有真正的全宽横版条目
    //   才使用紧凑徽章。标准 capsule 卡片继续使用右上角文字旗帜(right:0;top:0)。
    function isHorizontalGameEntry(node) {
        if (!node) return false;
        // 1. 类名检测:已知的横版条目类型
        if (node.classList) {
            if (node.classList.contains('tab_item')
                || node.classList.contains('search_result_row')
                || node.classList.contains('wishlist_row')
                || node.classList.contains('bundle_package_item')) {
                return true;
            }
            // 排除标准 capsule 卡片类型 — 这些是封面网格卡片,不是横版条目
            //   store_capsule: 商店首页/分类页/推荐页等 capsule 网格
            //   store_main_capsule: 首页主轮播 capsule
            //   similar_grid_capsule: 相似推荐网格
            //   ds_collapse_flag: 带 Steam 折叠标记的通用 capsule(含搜索结果行,但搜索行已由上方规则1匹配)
            //   home_marketing_message: 首页营销消息卡片
            if (node.classList.contains('store_capsule')
                || node.classList.contains('store_main_capsule')
                || node.classList.contains('similar_grid_capsule')
                || node.classList.contains('home_marketing_message')) {
                return false;
            }
        }
        // 2. 捆绑包页面内的游戏条目(URL 含 /bundle/)
        if (url.indexOf('/bundle/') !== -1) {
            return true;
        }
        // 3. 宽高比检测:宽度明显大于高度(横版布局),覆盖未知类型的宽条目
        // 增加最小宽度阈值(>500px),避免将标准 capsule 卡片(184~352px宽)
        //   误判为横版条目。真正的横版条目(tab_item/search_result_row/wishlist_row)
        //   宽度通常>600px,capsule 卡片宽度通常<400px。
        try {
            var rect = node.getBoundingClientRect();
            if (rect.width > 500 && rect.height > 0 && rect.width > rect.height * 2.5) {
                return true;
            }
        } catch(e) {}
        return false;
    }
    function addflag(node,insertBeforeStyle){
        if (!faIsReactHydrated()) { faSchedulePostHydrateScan(); return; }
        if (saves.settings.enableStoreMarking === false) return;
        if (!node || !node.querySelector) return;
        // 先做最便宜的 appid 提取：非游戏容器直接返回，避免在普通 div 上跑多轮 closest/querySelector
        let thisappid = getAppIdFromNode(node);
        if (!thisappid) return;
        if (faIsPluginUiNode(node)) return;
        if (node.closest && node.closest('#appHubAppName, .apphub_AppName, .apphub_HomeHeaderContent, .apphub_HeaderStandardLeft, .game_title_holder, .game_area_purchase_game, #sgis-panel, .sglv-panel, .single_buttonbar, .fa-act-cover-grid, .fa-act-cover-card, .fa-act-cover-name, [data-activity-content], [data-fa-tab="activity"], [data-fa-tab="value"], [data-value-content]')) return;
        if (node.querySelector('div.ds_owned_flag, div.ds_family_share_flag')) return;
        if (url.startsWith('store.steampowered.com/category/')) {
            var capDec = node.querySelector("div.CapsuleDecorators");
            if (capDec && capDec.childElementCount > 0) return;
        }
        if (!node.querySelector('img, .store_capsule, .ds_capsule, canvas')) {
            var isReason = node.classList && (node.classList.contains('recommendation_reason') || node.classList.contains('recommendation_reason_text') || node.classList.contains('recommendation'));
            if (isReason || node.querySelector('.recommendation_reason, .recommendation_reason_text, .recommendation, .recommendation_app')) return;
        }
        // 防止推荐卡片内子元素(按钮链接等)被重复添加标记
        // 推荐卡片等复杂卡片结构中,卡片本身和内部链接(如"访问产品页面"按钮)可能都有
        // data-ds-appid,导致按钮上出现多余的紫色标记图标和进包标记,造成按钮变形。
        // 检查祖先元素(最多5层)是否有相同的 data-ds-appid,如有则跳过(父卡片已处理)。
        var _firstAppid = thisappid.split(',')[0].trim();
        var _ancestor = node.parentElement;
        var _depth = 0;
        while (_ancestor && _depth < 5) {
            var _ancestorDs = _ancestor.getAttribute && _ancestor.getAttribute('data-ds-appid');
            if (_ancestorDs && _ancestorDs.split(',')[0].trim() === _firstAppid) {
                return; // 祖先元素已有相同 appid,跳过子元素标记
            }
            _ancestor = _ancestor.parentElement;
            _depth++;
        }
        // 处理逗号分隔的 data-ds-appid（捆绑包含多个 appid），取首个在家庭库中的 appid
        let appidCandidates = thisappid.split(',').map(s => Number(s.trim())).filter(n => !isNaN(n));
        let matchedAppid = appidCandidates.find(faInFamilyLib);
        // 标记宿主元素(默认为 node)。推荐卡片含操作按钮栏(.single_buttonbar)时,
        // 改为媒体区域(.home_content 非 .single_buttonbar),避免标记出现在按钮旁边
        var flagHost = node;
        if(matchedAppid){
            thisappid = matchedAppid;
            let thisurl = node.getAttribute('href');
            if(thisurl && thisurl.startsWith('/app/')){
                node.classList.add('ds_owned');
            }
            node.classList.add('ds_flagged');
            node.classList.remove('ds_wishlist')
            // 推荐卡片含操作按钮栏时,将标记宿主改为封面图区域(含图片的 .home_content)
            // 旧逻辑选择第一个非 .single_buttonbar 的 .home_content,可能选中推荐文字容器
            //   ("因为您想要 xxx"),导致标记覆盖游戏名称。
            // 新逻辑: 优先选择包含图片元素的 .home_content;其次选择不含推荐理由文字的;
            //   最后回退到 a.store_capsule 的父元素;均无合适目标则回退到 node 本身。
            var _btnBar = node.querySelector && node.querySelector('.single_buttonbar');
            if (_btnBar) {
                var _mediaAreas = node.querySelectorAll('.home_content');
                var _bestHost = null;
                var _fallbackHost = null;
                for (var _mi = 0; _mi < _mediaAreas.length; _mi++) {
                    var _area = _mediaAreas[_mi];
                    if (_area.classList.contains('single_buttonbar')) continue;
                    // 优先选择包含图片元素的 .home_content(封面图区域)
                    if (_area.querySelector('img, .store_capsule, .ds_capsule, canvas')) {
                        _bestHost = _area;
                        break;
                    }
                    // 跳过包含推荐理由文字的 .home_content
                    if (_area.querySelector('.recommendation_reason, .recommendation_reason_text, .recommendation, .recommendation_app')) {
                        continue;
                    }
                    // 备选: 第一个非按钮栏且非推荐文字的 .home_content
                    if (!_fallbackHost) _fallbackHost = _area;
                }
                // 无 .home_content 含图片时,尝试 a.store_capsule 父元素作为回退
                if (!_bestHost && !_fallbackHost) {
                    var _cap = node.querySelector('a.store_capsule, .store_capsule');
                    if (_cap && _cap.parentElement) {
                        _fallbackHost = _cap.parentElement;
                    }
                }
                flagHost = _bestHost || _fallbackHost || node;
                if (flagHost !== node) {
                    flagHost.classList.add('ds_flagged');
                }
            }
            // 无 .single_buttonbar 但含推荐理由文字的卡片(如简化推荐卡片),
            //   也将标记宿主重定向到封面图区域,避免标记覆盖"因为您想要 xxx"等文字
            if (!_btnBar && flagHost === node) {
                var _reasonInNode = node.querySelector && node.querySelector('.recommendation_reason, .recommendation_reason_text, .recommendation, .recommendation_app');
                if (_reasonInNode) {
                    // 查找含图片的子容器作为标记宿主
                    var _imgHost = node.querySelector('.home_content:not(.single_buttonbar)');
                    while (_imgHost) {
                        if (_imgHost.querySelector('img, .store_capsule, .ds_capsule, canvas')) break;
                        _imgHost = _imgHost.nextElementSibling;
                        if (_imgHost && !_imgHost.classList.contains('home_content')) _imgHost = null;
                    }
                    if (!_imgHost) {
                        var _cap2 = node.querySelector('a.store_capsule, .store_capsule');
                        if (_cap2) _imgHost = _cap2.parentElement !== node ? _cap2.parentElement : _cap2;
                    }
                    if (_imgHost) {
                        flagHost = _imgHost;
                        flagHost.classList.add('ds_flagged');
                    }
                }
            }
            // 购买人不包含自己 → 认定为家庭共享，使用紫色家庭组图标旗帜
            const thisGameInfo = saves.familyGameList.GameInfo[Number(thisappid)];
            var isFamilyShare = thisGameInfo && Array.isArray(thisGameInfo.owners) && thisGameInfo.owners.length > 0 && !thisGameInfo.owners.includes(saves.steamid);
            var flag = document.createElement('div');
            // 横版条目使用紧凑图标徽章,避免全宽横幅覆盖游戏条目内容
            var isHorizEntry = isHorizontalGameEntry(node);
            if(isFamilyShare){
                if(isHorizEntry){
                    // 横版条目(捆绑包/搜索/愿望单/标签页)— 仅图标,无文字,左上角 20×20px
                    flag.className = "ds_flag ds_family_share_flag fa-fs-compact"
                    flag.innerHTML = ''
                    flag.title = '家庭共享：由 ' + thisGameInfo.owners.map(function(sid){ return saves.familyInfo.steamIdtoName[sid] || sid }).join('、') + ' 共享'
                    flag.style = "background:url(\"" + FAMILY_SHARE_FLAG_ICON + "\") no-repeat center / 12px 12px #7c3aed"
                }else{
                    flag.className = "ds_flag ds_family_share_flag"
                    flag.innerHTML = '家庭共享&nbsp;&nbsp;'
                    flag.title = '家庭共享：由 ' + thisGameInfo.owners.map(function(sid){ return saves.familyInfo.steamIdtoName[sid] || sid }).join('、') + ' 共享'
                    flag.style = "background:url(\"" + FAMILY_SHARE_FLAG_ICON + "\") no-repeat 4px 3px / 11px 11px #7c3aed;color:#fff;font-weight:bold"
                }
            }else{
                flag.className = "ds_flag ds_owned_flag"
                flag.innerHTML = '在家庭库中&nbsp;&nbsp;'
            flag.style = "background:url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAKCAYAAABi8KSDAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNiAoV2luZG93cykiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6OUNDNzBFNTUyMUM0MTFFNDk1REVFODRBNUU5RjA2MUYiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6OUNDNzBFNTYyMUM0MTFFNDk1REVFODRBNUU5RjA2MUYiPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmlpZDo5Q0M3MEU1MzIxQzQxMUU0OTVERUU4NEE1RTlGMDYxRiIgc3RSZWY6ZG9jdW1lbnRJRD0ieG1wLmRpZDo5Q0M3MEU1NDIxQzQxMUU0OTVERUU4NEE1RTlGMDYxRiIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/Pv3vUKAAAAAlSURBVHjaYvz//z8DsYARpFhISAivjnfv3jGSp3jUGeQ4AyDAADZHNe2nyOBrAAAAAElFTkSuQmCC') no-repeat 4px 4px #06cfbe"
            }
            // Steam 搜索结果行新结构已移除 style="clear: left;" 锚点（旧逻辑 querySelector
            // 返回 null 导致 .nextSibling 抛 TypeError，旗帜创建失败且中断整页 forEach 标记）。
            // 插入点三级降级：旧锚点 → div.ds_options 之前（与原生 ds_owned_flag 位置一致）→ 末尾追加
            // 修复:个人拥有的游戏(isFamilyShare=false)Steam 原生卡片已展示"在库中"拥有信息,
            //   脚本不再插入绿色"在家庭库中"标记,避免重复标记盖住原生信息。
            //   仅对家庭共享游戏(isFamilyShare=true)保留紫色"家庭共享"标记的插入。
            if(isFamilyShare){
                if(insertBeforeStyle){
                    var styleAnchor = flagHost.querySelector(`[style*="${insertBeforeStyle}"]`);
                    if(styleAnchor){
                        flagHost.insertBefore(flag, styleAnchor.nextSibling);
                    }else{
                        var dsOptions = flagHost.querySelector('div.ds_options');
                        if(dsOptions){
                            flagHost.insertBefore(flag, dsOptions);
                        }else{
                            flagHost.appendChild(flag);
                        }
                    }
                }else{
                    // 使用 flagHost(推荐卡片为媒体区域,其他卡片为 node 本身)
                    flagHost.appendChild(flag);
                }
            }
            node.querySelectorAll("div.ds_flag.ds_wishlist_flag").forEach((wishlist_flag)=>{wishlist_flag.remove()})

        }

        // 进包标记 — 独立于家庭库检查，对所有游戏卡片检查进包状态
        // 改为绝对定位(position:absolute),避免 display:block + clear:both 在推荐卡片等
        //   复杂布局(flexbox/grid)中占据文档流空间,导致页面元素错位、按钮变形、截图被覆盖。
        //   定位于右上角家庭共享旗帜下方(top:22px),无家庭共享旗帜时紧贴右上角。
        // 统一优化进包标记位置 — 根据家庭共享标记是否存在动态调整 top 值:
        //   有家庭共享标记(标准/紧凑) → top:22px(位于标记下方); 无家庭共享标记 → top:0px(紧贴右上角)
        var bundleCount = getBundleCount(Number(thisappid));
        if (bundleCount > 0 && !node.querySelector('div.fa-bundle-flag')) {
            var bundleFlag = document.createElement('div');
            bundleFlag.className = 'fa-bundle-flag';
            bundleFlag.innerHTML = '进过' + bundleCount + '包&nbsp;';
            bundleFlag.title = '此游戏曾出现在 ' + bundleCount + ' 个 bundle 中（数据来源: Barter.vg）';
            // 根据是否有家庭共享标记动态设置 top 值
            var bundleTop = (isFamilyShare && flag && flag.parentNode) ? '22px' : '0px';
            bundleFlag.style.cssText = 'position:absolute;right:0;top:' + bundleTop + ';padding:1px 6px;font-size:11px;font-weight:700;border-radius:0 0 0 3px;background:#f59e0b;color:#fff;z-index:10;white-space:nowrap;';
            // 使用 flagHost 作为插入目标(推荐卡片为媒体区域,其他卡片为 node)
            if (flag && flag.parentNode) {
                flag.insertAdjacentElement('afterend', bundleFlag);
            } else {
                flagHost.appendChild(bundleFlag);
            }
        }

    }

    // ==================== 愿望单「家庭组已有」高亮模块 ====================
    // 背景（2026-12-30 sctl 真机侦察 edge-87f0 / Healer007 愿望单 1,417 款）：
    //   1) 新版愿望单已全面改版为 React 19 SSR（/store/wishlist/id/<vanity>/，community 302 跳转到此），
    //      DOM 无 #wishlist_ctn / .wishlist_row / [data-ds-appid] / ds_* 类，也没有 #application_config 与 g_AccountID。
    //   2) 列表是虚拟滚动（总高占位 div 内联 height: Npx + position:relative，内部绝对定位渲染可见行），
    //      可见行容器是 div[role="button"][tabindex="0"].Panel，内含稳定属性
    //      [data-rfd-drag-handle-draggable-id="WishlistItem-<appid>-<idx>"] 与 288×135 封面 a[href*="/app/"]。
    //   3) 因此不能往虚拟列表内部插汇总节点，也不能用 display:none 隐藏行（会破坏虚拟滚动高度），
    //      「淡化非共享项」只改 opacity，筛选不掉布局。
    // ==FA-WISHLIST-HIGHLIGHT-BEGIN==
    function faWlIsWishlistPage(win) {
        try {
            var loc = win && win.location;
            if (!loc) return false;
            if (loc.host !== 'store.steampowered.com') return false;
            var p = loc.pathname || '';
            return p === '/wishlist' || p.indexOf('/wishlist/') === 0;
        } catch (e) { return false; }
    }

    // 从愿望单行提取 appid：优先拖拽句柄稳定属性 WishlistItem-<appid>-*，回退 data-ds-appid / /app/<id> href
    function faWlExtractRowAppid(row) {
        if (!row || !row.getAttribute) return null;
        var handle = null;
        if (row.getAttribute('data-rfd-drag-handle-draggable-id')) handle = row;
        else if (row.querySelector) handle = row.querySelector('[data-rfd-drag-handle-draggable-id]');
        if (handle) {
            var hm = /WishlistItem-(\d+)/.exec(handle.getAttribute('data-rfd-drag-handle-draggable-id') || '');
            if (hm && Number(hm[1]) > 0) return Number(hm[1]);
        }
        var ds = row.getAttribute('data-ds-appid') || row.getAttribute('data-app-id');
        if (ds) {
            var dn = Number(String(ds).split(',')[0].trim());
            if (dn > 0) return dn;
        }
        if (row.querySelector) {
            var a = row.querySelector('a[href*="/app/"]');
            var href = a ? (a.getAttribute('href') || a.href || '') : (row.getAttribute('href') || '');
            var am = /\/app\/(\d+)/.exec(href);
            if (am && Number(am[1]) > 0) return Number(am[1]);
        }
        return null;
    }

    // 从拖拽句柄或封面链接向上定位愿望单整行容器（不返回浮层/侧栏/推荐卡片里的普通链接）
    function faWlFindRowFromNode(node) {
        var cur = node;
        for (var i = 0; i < 6 && cur; i++) {
            if (cur.nodeType !== 1) { cur = cur.parentElement; continue; }
            if (cur.classList && cur.classList.contains('wishlist_row')) return cur;
            if (cur.getAttribute && cur.getAttribute('role') === 'button'
                && cur.getAttribute('tabindex') !== null
                && cur.querySelector && cur.querySelector('[data-rfd-drag-handle-draggable-id]')) {
                return cur;
            }
            cur = cur.parentElement;
        }
        return null;
    }

    function faWlFindCoverLink(row) {
        if (!row || !row.querySelectorAll) return null;
        var links = row.querySelectorAll('a[href*="/app/"]');
        for (var i = 0; i < links.length; i++) {
            if (links[i].querySelector && links[i].querySelector('img')) return links[i];
        }
        return null;
    }

    function faWlCollectRows(doc) {
        if (!doc || !doc.querySelectorAll) return [];
        var out = [], seen = [];
        function pushRow(r) {
            if (!r || seen.indexOf(r) !== -1) return;
            seen.push(r); out.push(r);
        }
        var classic = doc.querySelectorAll('div.wishlist_row');
        for (var i = 0; i < classic.length; i++) pushRow(classic[i]);
        var handles = doc.querySelectorAll('[data-rfd-drag-handle-draggable-id^="WishlistItem-"]');
        for (var j = 0; j < handles.length; j++) {
            var row = faWlFindRowFromNode(handles[j]);
            if (row) pushRow(row);
        }
        return out;
    }

    // 纯函数：单个 appid 在家庭库中的归属状态
    //   state='self'   本人也拥有（Steam 原生愿望单已有「已在库中」展示/过滤，不重复打紫色标）
    //   state='family' 本人未拥有但家庭组其他成员拥有（可家庭共享游玩 → 高亮核心对象）
    //   state='none'   家庭库没有
    function faWlClassifyApp(appid, ctx) {
        ctx = ctx || {};
        var aid = Number(appid);
        var list = Array.isArray(ctx.gameList) ? ctx.gameList : [];
        var infoMap = ctx.gameInfo || {};
        var info = infoMap[aid] || infoMap[String(aid)] || null;
        var inList = list.length ? list.indexOf(aid) !== -1 : !!info;
        if (inList && !info) inList = true;
        if (!inList && !info) return { appid: aid, state: 'none', ownerNames: [] };
        var owners = info && Array.isArray(info.owners) ? info.owners : [];
        var sid = ctx.steamid ? String(ctx.steamid) : '';
        var hasSelf = false;
        for (var i = 0; i < owners.length; i++) {
            if (sid && String(owners[i]) === sid) { hasSelf = true; break; }
        }
        var namesMap = ctx.names || {};
        var ownerNames = owners.map(function (o) { return namesMap[o] || String(o); });
        return { appid: aid, state: hasSelf ? 'self' : 'family', ownerNames: ownerNames };
    }

    // 纯函数：从 SSR renderContext.queryData（JSON 字符串或对象）提取全量愿望单 appid（虚拟滚动也能拿到全量统计）
    function faWlExtractFullWishlist(queryData) {
        var out = { appids: [], ownerSteamid: '' };
        if (!queryData) return out;
        var obj = queryData;
        if (typeof obj === 'string') {
            try { obj = JSON.parse(obj); } catch (e) { return out; }
        }
        var queries = obj && Array.isArray(obj.queries) ? obj.queries : (Array.isArray(obj) ? obj : null);
        if (!queries) return out;
        var seen = {};
        for (var i = 0; i < queries.length; i++) {
            var q = queries[i];
            if (!q || !Array.isArray(q.queryKey) || q.queryKey[0] !== 'WishlistSortedFiltered') continue;
            var data = q.state && q.state.data;
            var items = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : []);
            if (!out.ownerSteamid) {
                var qs = (data && data.steamid) || q.queryKey[1] || '';
                out.ownerSteamid = /^\d{17}$/.test(String(qs)) ? String(qs) : '';
            }
            for (var j = 0; j < items.length; j++) {
                var aid = Number(items[j] && items[j].appid);
                if (aid > 0 && !seen[aid]) { seen[aid] = 1; out.appids.push(aid); }
            }
        }
        return out;
    }

    // 纯函数：汇总家庭库覆盖统计（familyTotal 含本人，shareCount 仅他人共享可直接游玩）
    function faWlBuildSummaryModel(appids, ctx) {
        ctx = ctx || {};
        var list = Array.isArray(appids) ? appids : [];
        var seen = {}, total = 0, selfCount = 0, shareCount = 0;
        for (var i = 0; i < list.length; i++) {
            var aid = Number(list[i]);
            if (!(aid > 0) || seen[aid]) continue;
            seen[aid] = 1; total++;
            var c = faWlClassifyApp(aid, ctx);
            if (c.state === 'self') selfCount++;
            else if (c.state === 'family') shareCount++;
        }
        return {
            total: total,
            selfCount: selfCount,
            shareCount: shareCount,
            familyTotal: selfCount + shareCount,
            scanned: !!ctx.scanned
        };
    }

    // 定位虚拟滚动列表的外层包装节点（插在它的父容器里、排在它前面 → 不侵入 React 列表子节点数组）
    function faWlFindListOuter(doc, firstRow) {
        if (firstRow) {
            var cur = firstRow;
            for (var i = 0; i < 12 && cur; i++) {
                var st = (cur.getAttribute && cur.getAttribute('style')) || '';
                var fe = cur.firstElementChild;
                if (/height:\s*\d+px/.test(st) && cur.childElementCount === 1 && fe) {
                    var feStyle = (fe.getAttribute && fe.getAttribute('style')) || '';
                    var fePos = feStyle.indexOf('absolute') !== -1
                        || (window.getComputedStyle && window.getComputedStyle(fe).position === 'absolute');
                    if (fePos && (cur.parentElement && cur.parentElement.parentElement)) return cur.parentElement;
                }
                cur = cur.parentElement;
            }
        }
        if (doc && doc.getElementById) {
            var rowsCtn = doc.getElementById('wishlist_rows') || doc.getElementById('wishlist_ctn');
            if (rowsCtn && rowsCtn.parentNode) return rowsCtn;
        }
        return firstRow ? firstRow.parentElement : null;
    }

    function faWlRowSyncDom(row, cls, enabled, dimOthers) {
        var isFam = enabled && cls.state === 'family';
        if (isFam) {
            if (!row.classList.contains('fa-wl-fam-row')) row.classList.add('fa-wl-fam-row');
            if (row.getAttribute('data-fa-wl-state') !== 'family') row.setAttribute('data-fa-wl-state', 'family');
            row.classList.remove('fa-wl-dim-row');
            var cover = faWlFindCoverLink(row);
            var oldInline = row.querySelector('.fa-wl-fam-flag-inline');
            if (cover) {
                if (oldInline && oldInline.parentNode) oldInline.parentNode.removeChild(oldInline);
                try {
                    if (window.getComputedStyle && window.getComputedStyle(cover).position === 'static') cover.style.position = 'relative';
                } catch (e) {}
                // 复用 addflag 单源：插入右上角紫色「家庭共享」文字旗帜 + 进包角标（内部幂等）
                if (typeof addflag === 'function') addflag(cover);
            } else if (!oldInline) {
                // 紧凑文本行无封面链接时的回退紫色胶囊徽章
                var flag = document.createElement('div');
                flag.className = 'ds_flag ds_family_share_flag fa-wl-fam-flag-inline';
                flag.textContent = '家庭共享';
                flag.setAttribute('data-fa-wl-inline', '1');
                flag.title = '家庭共享：由 ' + cls.ownerNames.join('、') + ' 拥有（可直接共享游玩）';
                flag.style.cssText = 'position:absolute;left:6px;top:6px;z-index:20;padding:2px 8px;font-size:11px;line-height:16px;border-radius:3px;background:#7c3aed;color:#fff;font-weight:700;';
                row.appendChild(flag);
            }
        } else {
            row.classList.remove('fa-wl-fam-row');
            if (!enabled) row.removeAttribute('data-fa-wl-state');
            else row.setAttribute('data-fa-wl-state', cls.state);
            if (enabled && dimOthers && cls.state !== 'family') row.classList.add('fa-wl-dim-row');
            else row.classList.remove('fa-wl-dim-row');
            var inlineFlag = row.querySelector('.fa-wl-fam-flag-inline');
            if (inlineFlag && inlineFlag.parentNode) inlineFlag.parentNode.removeChild(inlineFlag);
            if (!enabled) {
                // 关闭高亮开关时立即清掉本模块作用行内的紫色家庭旗帜，无需刷新页面
                var leftover = row.querySelectorAll('.ds_family_share_flag');
                for (var k = 0; k < leftover.length; k++) {
                    if (leftover[k].parentNode) leftover[k].parentNode.removeChild(leftover[k]);
                }
            }
        }
    }

    function faWlSyncBar(doc, model, ctx, dimOthers, enabled, rows) {
        var bar = doc.getElementById('fa-wl-fam-bar');
        if (!enabled) {
            if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
            return null;
        }
        var sig = [model.total, model.selfCount, model.shareCount, model.familyTotal, model.scanned ? 1 : 0, dimOthers ? 1 : 0].join('|');
        if (!bar) {
            bar = doc.createElement('div');
            bar.id = 'fa-wl-fam-bar';
            bar.className = 'fa-wl-fam-bar';
            bar.setAttribute('data-fa-plugin-ui', '1');
            var listOuter = faWlFindListOuter(doc, rows[0] || null);
            if (listOuter && listOuter.parentNode) listOuter.parentNode.insertBefore(bar, listOuter);
            else doc.body.appendChild(bar);
        }
        if (bar.getAttribute('data-fa-sig') === sig && bar.childElementCount > 0) return bar;
        bar.setAttribute('data-fa-sig', sig);
        bar.textContent = '';

        var left = doc.createElement('div');
        left.className = 'fa-wl-fam-bar-title';
        left.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#c084fc" aria-hidden="true"><circle cx="12" cy="6.6" r="3.4"/><circle cx="4.6" cy="9.2" r="2.6"/><circle cx="19.4" cy="9.2" r="2.6"/><path d="M3 22.5c0-5 4-8.6 9-8.6s9 3.6 9 8.6v.5H3z"/></svg>';
        function addB(txt) { var b = doc.createElement('b'); b.textContent = String(txt); left.appendChild(b); }
        function addT(txt, cls) { var s = doc.createElement('span'); if (cls) s.className = cls; s.textContent = txt; left.appendChild(s); }
        if (model.scanned) {
            addT('家庭库已有');
            addB(model.familyTotal);
            addT('/ ' + model.total + ' 款');
            if (model.shareCount > 0) {
                addT('他人共享可玩 ' + model.shareCount + ' 款（已紫色高亮）', 'fa-wl-fam-bar-sub fa-wl-sub-strong');
            } else {
                addT(dimOthers ? '已开启淡化非家庭共享' : '当前口径下无「仅他人拥有」的游戏', 'fa-wl-fam-bar-sub');
            }
        } else {
            addT('家庭库尚未扫描');
            addT('扫描后即可高亮愿望单中家庭组已有的游戏', 'fa-wl-fam-bar-sub');
        }
        bar.appendChild(left);

        var actions = doc.createElement('div');
        actions.className = 'fa-wl-fam-bar-actions';
        if (model.scanned) {
            var dimBtn = doc.createElement('button');
            dimBtn.type = 'button';
            dimBtn.className = dimOthers ? 'fa-wl-btn-active' : '';
            dimBtn.setAttribute('data-fa-wl-dim-btn', '1');
            dimBtn.textContent = dimOthers ? '✓ 淡化未共享（点击恢复）' : '淡化非家庭共享';
            dimBtn.title = '淡化愿望单里家庭组没有（或仅本人已拥有）的条目，家庭组其他成员可共享的游戏保持高亮清晰；只改透明度，不影响排序与滚动';
            dimBtn.addEventListener('click', function (ev) {
                ev.preventDefault(); ev.stopPropagation();
                if (!saves.settings) saves.settings = {};
                saves.settings.wishlistFamilyDimOthers = !(saves.settings.wishlistFamilyDimOthers === true);
                if (typeof savestorage === 'function') savestorage();
                faScanWishlistHighlights();
            });
            actions.appendChild(dimBtn);

            var hlBtn = doc.createElement('button');
            hlBtn.type = 'button';
            hlBtn.setAttribute('data-fa-wl-hl-btn', '1');
            hlBtn.textContent = '关闭愿望单高亮';
            hlBtn.title = '关闭愿望单的家庭组已有行高亮与紫色标记（可在「我的家庭库」面板顶部重新开启）';
            hlBtn.addEventListener('click', function (ev) {
                ev.preventDefault(); ev.stopPropagation();
                if (!saves.settings) saves.settings = {};
                saves.settings.wishlistFamilyHighlight = false;
                var cb = doc.getElementById('fa_cb_wishlist_hl');
                if (cb) cb.checked = false;
                if (typeof savestorage === 'function') savestorage();
                faScanWishlistHighlights();
            });
            actions.appendChild(hlBtn);
        } else {
            var scanBtn = doc.createElement('button');
            scanBtn.type = 'button';
            scanBtn.className = 'fa-wl-btn-active';
            scanBtn.setAttribute('data-fa-wl-scan-btn', '1');
            scanBtn.textContent = '扫描家庭库';
            scanBtn.addEventListener('click', function (ev) {
                ev.preventDefault(); ev.stopPropagation();
                if (typeof scan === 'function') scan(true);
            });
            actions.appendChild(scanBtn);
        }
        bar.appendChild(actions);
        return bar;
    }

    function faScanWishlistHighlights() {
        if (!faWlIsWishlistPage(window)) return false;
        if (!saves || !saves.settings) return false;
        var enabled = saves.settings.enableStoreMarking !== false && saves.settings.wishlistFamilyHighlight !== false;
        var dimOthers = enabled && saves.settings.wishlistFamilyDimOthers === true;
        var rows = faWlCollectRows(document);
        var fg = saves.familyGameList || {};
        var gameList = Array.isArray(fg.GameList) ? fg.GameList : [];
        var gameInfo = fg.GameInfo || {};
        var ctx = {
            gameList: gameList,
            gameInfo: gameInfo,
            steamid: saves.steamid || '',
            names: (saves.familyInfo && saves.familyInfo.steamIdtoName) || {},
            scanned: !!(saves.lastupDateTime > 0 || gameList.length > 0)
        };
        var domAppids = [];
        for (var i = 0; i < rows.length; i++) {
            var aid = faWlExtractRowAppid(rows[i]);
            if (!aid) continue;
            domAppids.push(aid);
            if (enabled || rows[i].classList.contains('fa-wl-fam-row') || rows[i].querySelector('.ds_family_share_flag')) {
                faWlRowSyncDom(rows[i], faWlClassifyApp(aid, ctx), enabled, dimOthers);
            } else if (rows[i].classList.contains('fa-wl-dim-row')) {
                faWlRowSyncDom(rows[i], { appid: aid, state: 'none', ownerNames: [] }, false, false);
            }
        }
        var wlInfo = { appids: [] };
        try {
            var pw = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
            var qd = pw && pw.SSR && pw.SSR.renderContext && pw.SSR.renderContext.queryData;
            wlInfo = faWlExtractFullWishlist(qd);
        } catch (e) {}
        var allAppids = wlInfo.appids.length ? wlInfo.appids : domAppids;
        var model = faWlBuildSummaryModel(allAppids, ctx);
        faWlSyncBar(document, model, ctx, dimOthers, enabled, rows);
        return true;
    }
    // ==FA-WISHLIST-HIGHLIGHT-END==

    // ==================== 捆绑包购买框「本人/家庭组拥有」汇总 ====================
    // 背景：大捆绑包（如 10for10 10/10）的封面条带是扇形堆叠（.bundle_contents_preview），
    //   且条带只画封面、购买框默认折叠，不点开「捆绑包信息」看不到逐项拥有情况。本模块在
    //   p.package_contents 状态句末尾、条带之前注入一枚紧凑徽章：「本人 X/N | 家庭组 Y/N」，
    //   家庭组多于本人时追加「他人共享 Z」。本人数优先取 Steam 状态文案（覆盖条带未渲染的隐藏
    //   条目：10for10 条带只画 9 个封面，data-ds-bundle-data 全量为 10 个）；家庭组数取
    //   saves.familyGameList.GameList（家庭组共享库，含本人，与 addflag L9588 的匹配口径一致）。
    // ==FA-BUNDLE-SUMMARY-BEGIN==
    // 从 .game_area_purchase_game_wrapper 的 data-ds-bundle-data(JSON) 解析捆绑包全量 appid。
    //   m_rgItems[].m_rgIncludedAppIDs[] 是 Steam 自己用于渲染捆绑包内容的清单，与状态文案
    //   「X/Y 件物品」同口径（真机：55392 解析出 10 个，文案 10/10；条带仅 9 个封面）。
    function faBundleParseAppidsFromData(dataAttr) {
        if (!dataAttr) return [];
        var apps = [];
        try {
            var raw = JSON.parse(dataAttr);
            var items = raw && raw.m_rgItems;
            if (Array.isArray(items)) {
                for (var i = 0; i < items.length; i++) {
                    var inc = items[i] && items[i].m_rgIncludedAppIDs;
                    if (Array.isArray(inc)) {
                        for (var j = 0; j < inc.length; j++) {
                            var id = Number(inc[j]);
                            if (id) apps.push(id);
                        }
                    }
                }
            }
        } catch (e) { return []; }
        var seen = {}, out = [];
        for (var k = 0; k < apps.length; k++) {
            if (!seen[apps[k]]) { seen[apps[k]] = 1; out.push(apps[k]); }
        }
        return out;
    }

    // 解析 Steam 状态句「该捆绑包中的 1/3 件物品已在您的库中」「此合集中的 10/10 件物品已存在于您的库中」。
    function faBundleParseSteamStatus(text) {
        if (!text) return null;
        var s = String(text);
        var m = s.match(/(\d+)\s*\/\s*(\d+)\s*件物品/) || s.match(/(\d+)\s*\/\s*(\d+)/);
        if (!m) return null;
        var x = parseInt(m[1], 10), y = parseInt(m[2], 10);
        if (!isFinite(x) || !isFinite(y) || y <= 0 || x < 0 || x > y) return null;
        return { x: x, y: y };
    }

    // 纯函数：在同一 appid 宇宙上计算本人 / 家庭组两个口径。
    //   ctx.gameList  = saves.familyGameList.GameList（家庭组共享库，含本人）
    //   ctx.gameInfo  = saves.familyGameList.GameInfo（owners 为拥有该 app 的成员 sid64 数组）
    //   ctx.steamid   = saves.steamid（本人 sid64）
    //   ctx.steamStatus = faBundleParseSteamStatus 的结果（本人拥有数的权威来源，可覆盖数据口径）
    function faBundleOwnership(appids, ctx) {
        ctx = ctx || {};
        var list = Array.isArray(ctx.gameList) ? ctx.gameList : [];
        var listSet = {};
        for (var i = 0; i < list.length; i++) {
            var lid = Number(list[i]);
            if (lid) listSet[lid] = 1;
        }
        var info = ctx.gameInfo || {};
        var sid = ctx.steamid ? String(ctx.steamid) : '';
        var total = Array.isArray(appids) ? appids.length : 0;
        var familyOwned = 0, familyOthers = 0, familyUnknown = 0, dataSelf = 0;
        for (var a = 0; a < appids.length; a++) {
            var aid = Number(appids[a]);
            if (!aid || !listSet[aid]) continue;
            familyOwned++;
            var gi = info[aid] || info[String(aid)];
            var owners = (gi && Array.isArray(gi.owners)) ? gi.owners : null;
            if (!owners) { familyUnknown++; continue; }
            var hasSelf = false;
            for (var o = 0; o < owners.length; o++) {
                if (String(owners[o]) === sid) { hasSelf = true; break; }
            }
            if (hasSelf) dataSelf++;
            else familyOthers++;
        }
        var steam = ctx.steamStatus || null;
        // 本人数优先 Steam 文案（含条带未渲染的隐藏条目）；无文案时退回 GameInfo.owners。
        var selfOwned = (steam && isFinite(steam.x)) ? steam.x : dataSelf;
        // 分母优先全量 appid 数（家庭组按同一宇宙计数）；JSON 缺失时退回 Steam 文案分母。
        var denom = total || (steam && isFinite(steam.y) ? steam.y : 0);
        return {
            total: denom,
            appCount: total,
            selfOwned: selfOwned,
            familyOwned: familyOwned,
            familyOthers: familyOthers,
            familyUnknown: familyUnknown,
            familyScanned: Array.isArray(ctx.gameList),
            steamStatus: steam
        };
    }

    // 从 DOM 抽取的 appid + 状态文案 + saves 组装视图模型（供扫描器与测试共用）。
    function faBundleBuildModel(appids, statusText, saves) {
        saves = saves || {};
        var fg = saves.familyGameList || {};
        var steam = faBundleParseSteamStatus(statusText);
        return faBundleOwnership(appids, {
            gameList: fg.GameList,
            gameInfo: fg.GameInfo,
            steamid: saves.steamid,
            steamStatus: steam
        });
    }

    // 视图层：决定徽章各段文案与是否展示家庭组/他人共享。
    function faBundleSummaryView(m) {
        m = m || {};
        var total = isFinite(m.total) ? m.total : 0;
        var self = isFinite(m.selfOwned) ? m.selfOwned : null;
        // 仅当拿到全量 appid 且家庭库已扫描时才展示家庭组口径（避免 JSON 缺失时给出误导性 0/N）。
        var showFamily = !!(m.appCount > 0 && m.familyScanned);
        var family = showFamily ? m.familyOwned : null;
        var other = (showFamily && m.familyOthers > 0) ? m.familyOthers : 0;
        var title = '本人已拥有 ' + (self == null ? '?' : self) + '/' + total
            + '；家庭组共享库（含本人）已拥有 ' + (family == null ? '未扫描' : family) + '/' + total
            + (other ? '，其中其他成员共享 ' + other + ' 款' : '');
        return { self: self, total: total, family: family, other: other, showFamily: showFamily, title: title };
    }

    // 深度优先找第一个含 X/Y 分数的文本节点（跳过条带 .bundle_contents_preview 与已注入徽章，
    // 避免把徽章自身的「10/10」当成 Steam 状态句）。
    function faFindBundleStatusTextNode(p) {
        if (!p || !p.childNodes) return null;
        var re = /\d+\s*\/\s*\d+/;
        function walk(node) {
            var kids = node.childNodes;
            for (var i = 0; i < kids.length; i++) {
                var n = kids[i];
                if (n.nodeType === 3) {
                    if (re.test(n.nodeValue || '')) return n;
                } else if (n.nodeType === 1) {
                    if (n.classList && (n.classList.contains('bundle_contents_preview') || n.classList.contains('fa-bundle-own-summary'))) continue;
                    var hit = walk(n);
                    if (hit) return hit;
                }
            }
            return null;
        }
        return walk(p);
    }

    // 注入/更新单个捆绑包购买框的汇总徽章。返回是否存在（或已更新）徽章。
    function faInjectBundleSummary(wrapper) {
        if (!wrapper || !wrapper.querySelector) return false;
        var p = wrapper.querySelector('p.package_contents');
        if (!p) return false;

        // appid：优先 data-ds-bundle-data 全量清单，回退条带封面 data-ds-appid。
        var appids = faBundleParseAppidsFromData(wrapper.getAttribute('data-ds-bundle-data'));
        if (!appids.length) {
            var strip = wrapper.querySelectorAll('a.bundle_contents_preview_item[data-ds-appid]');
            var seen = {};
            for (var i = 0; i < strip.length; i++) {
                var id = Number(strip[i].getAttribute('data-ds-appid'));
                if (id && !seen[id]) { seen[id] = 1; appids.push(id); }
            }
        }

        var anchor = faFindBundleStatusTextNode(p);
        var statusText = anchor ? (anchor.nodeValue || '') : '';
        var model = faBundleBuildModel(appids, statusText, saves);
        var view = faBundleSummaryView(model);
        if (view.self == null && !view.showFamily) return false;

        var signature = view.self + '/' + view.total + '|' + (view.showFamily ? view.family : '-') + '/' + view.total + '|' + view.other;
        var existing = p.querySelector('.fa-bundle-own-summary');
        if (existing) {
            if (existing.getAttribute('data-fa-counts') === signature) return true; // 幂等：内容未变
            existing.remove();
        }

        var badge = document.createElement('span');
        badge.className = 'fa-bundle-own-summary';
        badge.setAttribute('data-fa-bundle-summary', '1');
        badge.setAttribute('data-fa-counts', signature);
        badge.title = view.title;

        function seg(cls, label, val) {
            var s = document.createElement('span');
            s.className = cls;
            s.appendChild(document.createTextNode(label));
            var b = document.createElement('b');
            b.textContent = String(val);
            s.appendChild(b);
            s.appendChild(document.createTextNode('/' + view.total));
            return s;
        }
        if (view.self != null) badge.appendChild(seg('fa-bos-self', '本人', view.self));
        if (view.showFamily) {
            if (view.self != null) {
                var sep = document.createElement('span');
                sep.className = 'fa-bos-sep';
                sep.textContent = '|';
                badge.appendChild(sep);
            }
            badge.appendChild(seg('fa-bos-family', '家庭组', view.family));
            if (view.other > 0) {
                var o = document.createElement('span');
                o.className = 'fa-bos-other';
                o.appendChild(document.createTextNode('他人共享'));
                var ob = document.createElement('b');
                ob.textContent = String(view.other);
                o.appendChild(ob);
                badge.appendChild(o);
            }
        }

        // 落点：状态文本节点之后（与状态句同一行右侧）；找不到则插在条带之前；再不行追加到 p 末尾。
        if (anchor && anchor.parentNode) {
            anchor.parentNode.insertBefore(badge, anchor.nextSibling);
        } else {
            var pv = p.querySelector('.bundle_contents_preview');
            if (pv && pv.parentNode === p) p.insertBefore(badge, pv);
            else p.appendChild(badge);
        }
        return true;
    }

    // 全页扫描：仅商店页、且商店标记开关开启时执行（与 addflag 同一闸门）。
    function faScanBundleSummaries() {
        try {
            if (typeof window === 'undefined' || !window.location) return;
            if (window.location.host.indexOf('store.steampowered.com') === -1) return;
            if (typeof saves !== 'undefined' && saves && saves.settings && saves.settings.enableStoreMarking === false) return;
            var wraps = document.querySelectorAll('.game_area_purchase_game_wrapper[data-ds-bundleid]');
            for (var i = 0; i < wraps.length; i++) {
                try { faInjectBundleSummary(wraps[i]); } catch (e) {}
            }
        } catch (e) {}
    }
    // ==FA-BUNDLE-SUMMARY-END==

    // 恢复"查看贡献者"按钮,修复贡献者标记无法查看具体贡献者信息问题
    // 的纯 tooltip 方案不够直观,恢复 v1.82 的按钮+弹窗方案,同时保留 tooltip 作为补充

    // 将原生"获取帮助"按钮移入脚本按钮行,确保"查看贡献者"始终在最后且不换行
    function _faRelocateHelpBtn(block, endplug, retries){
        retries = retries === undefined ? 6 : retries;
        var actionsDiv = endplug.querySelector('.already_owned_actions');
        var seeBtn = endplug.querySelector('#see_family_benefactor');
        if(!actionsDiv || !seeBtn) return;
        var searchRoots = [block, document];
        for(var r = 0; r < searchRoots.length; r++){
            var allLinks = searchRoots[r].querySelectorAll('a');
            for(var i = 0; i < allLinks.length; i++){
                if(endplug.contains(allLinks[i])) continue;
                // 只搬"可见"的帮助链接。家庭共享页的原生"获取帮助"藏在 display:none
                //   的购买容器里,搬进标记行会凭空多出一个链接（截图事故）;隐藏的就留在原处。
                if(!allLinks[i].getClientRects().length) continue;
                if(allLinks[i].textContent.trim() === '获取帮助'){
                    var helpWrapper = allLinks[i].closest('.game_area_already_owned_btn');
                    if(helpWrapper){
                        actionsDiv.insertBefore(helpWrapper, seeBtn);
                    }else{
                        helpWrapper = document.createElement('div');
                        helpWrapper.className = 'game_area_already_owned_btn';
                        helpWrapper.style.cssText = 'float:none;flex-shrink:0;';
                        helpWrapper.appendChild(allLinks[i]);
                        actionsDiv.insertBefore(helpWrapper, seeBtn);
                    }
                    return;
                }
            }
        }
        if(retries > 0){
            setTimeout(function(){ _faRelocateHelpBtn(block, endplug, retries - 1); }, 500);
        }
    }

    // 确保 #see_family_benefactor 始终为 already_owned_actions 的最后一个子元素
    function _faEnsureBenefactorLast(actionsDiv, retries){
        retries = retries === undefined ? 6 : retries;
        if(!actionsDiv) return;
        var seeBtn = actionsDiv.querySelector('#see_family_benefactor');
        if(!seeBtn) return;
        if(actionsDiv.lastElementChild !== seeBtn){
            actionsDiv.appendChild(seeBtn);
        }
        if(retries > 0){
            setTimeout(function(){ _faEnsureBenefactorLast(actionsDiv, retries - 1); }, 500);
        }
    }

    function addBanner(block,appid){
        // 商店标记开关 — 关闭时跳过游戏详情页标记，Keylol 不受影响
        if (saves.settings.enableStoreMarking === false) return;
        // 幂等 — 先清掉上一次插入的标记节点,React 重绘后补插不会叠出双份
        block.querySelectorAll('#see_family_benefactor, [data-fa-banner="1"]').forEach(function (n) { n.remove(); });
        // 裸全局 appHubAppName 在沙箱/早渲染时机可能取不到 → TypeError 杀死整段标记;改 DOM 取+兜底
        let appname = (document.getElementById('appHubAppName') || {}).innerText || document.title;
        let owned = false
        let thisgameInfo = saves.familyGameList.GameInfo[appid]
        // 缺信息时直接跳过整段标记，避免下面 thisgameInfo.owners 抛 TypeError 中断插旗
        if (!thisgameInfo || !Array.isArray(thisgameInfo.owners)) return;
        // 账号身份用 saves.steamid（已持久化的权威值）优先，页面全局 steamid 在油猴沙箱下
        //   可能取不到 → undefined，导致"自己已购"被误判成未购、走进错误分支。
        var _faMySid = saves.steamid || steamid;
        var _sharedTime = (thisgameInfo && thisgameInfo.time) || 0;
        var _sharedText = _sharedTime > 0 ? timestampToTime(_sharedTime) : '未知';
        var _daysSince = _sharedTime > 0 ? Math.floor((Date.now() / 1000 - _sharedTime) / 86400) : -1;
        var _daysSinceText = _daysSince === 0 ? '今天' : _daysSince === 1 ? '昨天' : _daysSince > 0 ? (_daysSince + ' 天前') : '';
        // 恢复按钮 tooltip — 贡献者数 + 入库时间
        var _btnTip = '贡献者：' + (thisgameInfo ? thisgameInfo.owners.length : 0) + ' 人\n入库时间：' + _sharedText + (_daysSinceText ? ' (' + _daysSinceText + ')' : '');
        // 贡献者名称列表,附加到"查看购买日期"tooltip（保留作为补充信息）
        var _ownerNames = (thisgameInfo && thisgameInfo.owners) ? thisgameInfo.owners.map(function(sid){
            return (saves.familyInfo && saves.familyInfo.steamIdtoName && saves.familyInfo.steamIdtoName[sid]) ? saves.familyInfo.steamIdtoName[sid] : sid;
        }).join('、') : '';
        var _contributorTip = '家庭贡献者（' + (thisgameInfo ? thisgameInfo.owners.length : 0) + ' 人）：' + _ownerNames
            + '\n共享入库时间：' + _sharedText + (_daysSinceText ? ' (' + _daysSinceText + ')' : '');
        // 将贡献者信息附加到"查看购买日期"链接的 tooltip（含重试覆盖 Steam 异步加载）
        function _faAttachContributorTip(retries){
            retries = retries === undefined ? 6 : retries;
            var ownedBanner = block.querySelector('div.game_area_already_owned.page_content');
            if(ownedBanner){
                var _links = ownedBanner.querySelectorAll('a');
                for(var _li = 0; _li < _links.length; _li++){
                    var _txt = _links[_li].textContent.trim();
                    if(_txt.indexOf('查看购买日期') !== -1 || _txt.toLowerCase().indexOf('purchase date') !== -1){
                        _links[_li].setAttribute('data-tooltip-text', _contributorTip);
                        return;
                    }
                }
            }
            if(retries > 0){
                setTimeout(function(){ _faAttachContributorTip(retries - 1); }, 500);
            }
        }
        if(block.querySelector('div.game_area_already_owned.page_content')|| thisgameInfo.owners.includes(_faMySid)){
            owned = true
            // 保留 tooltip 附加作为补充信息
            _faAttachContributorTip();
            // 恢复"查看贡献者"按钮
            let endplug = document.createElement('div');
            endplug.id = 'see_family_benefactor';
            endplug.setAttribute('data-fa-banner', '1');
            endplug.style.position = 'relative';
            endplug.style.display = 'inline-block';
            endplug.setAttribute('data-tooltip-text', _btnTip + '\n点击查看贡献者详情');
            endplug.innerHTML = `<div class="game_area_already_owned_btn">
                             <a class="btnv6_lightblue_blue btnv6_border_2px btn_medium">
                                 <span>查看贡献者</span>
                             </a>
                             <div style="position: absolute; top: -5px; right: -8px; background-color: red; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; justify-content: center; align-items: center;">
                                 <span style="font-size: 14px;">${thisgameInfo.owners.length}</span>
                             </div>
                         </div>`
            let targetElement = block.querySelector('div.already_owned_actions');
            if (targetElement) {
                targetElement.classList.add('fa-owned-actions');
                targetElement.appendChild(endplug);
                _faEnsureBenefactorLast(targetElement);
            }
            // Steam 原生横幅存在但没有 already_owned_actions 容器时，把按钮挂到可见的
            //   queue_overflow_ctn，避免"查看贡献者"整个消失。
            else {
                var _visibleHost = block.querySelector('div.queue_overflow_ctn') || block;
                endplug.className = 'game_area_play_stats fa-owned-actions';
                _visibleHost.appendChild(endplug);
                _faRelocateHelpBtn(block, endplug);
            }
        }
        if(owned == false){

            let headplug = document.createElement('div');
            let targetElement = block.querySelector('div.queue_overflow_ctn');
            headplug.style = "background:linear-gradient(to right, rgb(6 207 199 / 60%) 0%, rgb(33 105 106 / 60%) 100%);color:#06cfb5"
            headplug.className = "game_area_already_owned page_content"
            headplug.setAttribute('data-fa-banner', '1');
            headplug.innerHTML =`<div class="game_area_already_owned_ctn" >
				                   <div class="ds_owned_flag ds_flag" style="background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAKCAYAAABi8KSDAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNiAoV2luZG93cykiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6OUNDNzBFNTUyMUM0MTFFNDk1REVFODRBNUU5RjA2MUYiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6OUNDNzBFNTYyMUM0MTFFNDk1REVFODRBNUU5RjA2MUYiPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmlpZDo5Q0M3MEU1MzIxQzQxMUU0OTVERUU4NEE1RTlGMDYxRiIgc3RSZWY6ZG9jdW1lbnRJRD0ieG1wLmRpZDo5Q0M3MEU1NDIxQzQxMUU0OTVERUU4NEE1RTlGMDYxRiIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/Pv3vUKAAAAAlSURBVHjaYvz//z8DsYARpFhISAivjnfv3jGSp3jUGeQ4AyDAADZHNe2nyOBrAAAAAElFTkSuQmCC) no-repeat 4px 4px #06cfbe">在家庭库中&nbsp;&nbsp;</div>
				                   <div class="already_in_library">已在家庭库中${_sharedTime > 0 ? '<span style="color:#94a3b8;font-size:11px;margin-left:6px;" title="' + _contributorTip + '">· ' + _daysSinceText + '</span>' : ''}</div>
		                     </div>`

            // 修复：headplug 此前只创建不插入（v1.91 假设 Steam 原生横幅一定存在），
            //   但当 Steam 未渲染原生横幅时该游戏页就完全没有家庭库标记。现改为：仅当确认
            //   页面没有原生横幅时插入绿色"在家庭库中"横幅，避免与原生重复。
            if (targetElement && !block.querySelector('div.game_area_already_owned.page_content')) {
                targetElement.insertBefore(headplug, targetElement.firstChild);
            }

            let endplug = document.createElement('div');
            // 修复：purchase_options_content 在当前 Steam 商店页默认为 display:none，
            //   把"马上开玩/查看贡献者"插进去等于不可见。优先挂到可见的 queue_overflow_ctn。
            var _host = block.querySelector('div.queue_overflow_ctn') || targetElement;
            targetElement = _host || block;
            endplug.className = "game_area_play_stats"
            endplug.setAttribute('data-fa-banner', '1');
            endplug.innerHTML = `<div class="already_owned_actions fa-owned-actions">
									   <div class="game_area_already_owned_btn">
										     <a class="btnv6_lightblue_blue btnv6_border_2px btn_medium" href="steam://launch/${appid}/Dialog">
										        <span>马上开玩</span>
									         </a>
								       </div>
                                       <div id ="see_family_benefactor" style="position: relative; display: inline-block;" data-tooltip-text="${_btnTip}\n点击查看贡献者详情"><div class="game_area_already_owned_btn">
								             <a class="btnv6_lightblue_blue btnv6_border_2px btn_medium">
										        <span>查看贡献者</span>
									         </a>
                                             <div style="position: absolute; top: -5px; right: -8px; background-color: red; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; justify-content: center; align-items: center;">
                                                 <span style="font-size: 14px;">${thisgameInfo.owners.length}</span>
                                             </div>
                                       </div></div>
							     </div>
					             <div style="clear:left;"></div>`
            // 直接插入到可见宿主内部（queue_overflow_ctn），与绿色横幅相邻；
            //   不再因 purchase_options_content 为 display:none 而整块不可见。
            targetElement.appendChild(endplug);
            // 将原生"获取帮助"按钮移入按钮行,确保"查看贡献者"始终在最后
            _faRelocateHelpBtn(block, endplug);

        }

        // 恢复贡献者弹窗点击事件
        (function observer_1(retry){
            retry = retry || 0;
            let btn = document.getElementById('see_family_benefactor')
            if(btn){
                // 优化弹窗内容 — 增加共享入库时间 + 可读格式 + 距今天数
                var sharedTime = thisgameInfo.time || 0;
                var sharedDateText = sharedTime > 0 ? timestampToTime(sharedTime) : '未知';
                var daysSince = sharedTime > 0 ? Math.floor((Date.now() / 1000 - sharedTime) / 86400) : -1;
                var daysSinceText = daysSince === 0 ? '今天'
                    : daysSince === 1 ? '昨天'
                    : daysSince > 0 ? (daysSince + ' 天前')
                    : '';
                var ownedList = thisgameInfo.owners || [];
                var idMap = (saves.familyInfo && saves.familyInfo.steamIdtoName) || {};
                // 按入账时间排序(库内 API 只给游戏级 time,所以 owners 顺序无实质意义;按名字 fallback)
                var ownerItemsHtml = ownedList.map(function(sid, idx){
                    var name = idMap[sid] || sid;
                    var mark = idx === 0 ? ' <span style="color:#06cfbe;font-size:10px;">[最早]</span>' : '';
                    return '<div style="margin-bottom:4px;display:flex;align-items:center;gap:6px;">'
                        + '<span style="background:rgba(102,192,244,.15);color:#66c0f4;border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;">' + (idx + 1) + '</span>'
                        + '<span style="flex:1;">' + faEsc(name) + mark + '</span>'
                        + '</div>';
                }).join('');
                // 弹窗 HTML — 含游戏名 / 家庭组 / 共享入库时间 / 距今 / 贡献者列表
                var innerHTML = ''
                    + '<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid rgba(102,192,244,.18);">'
                    +   '<div style="font-size:13px;font-weight:700;color:#c7d5e0;margin-bottom:4px;">《' + faEsc(appname) + '》</div>'
                    +   '<div style="font-size:11px;color:#8097a8;">家庭组：<span style="color:#a78bfa;">' + faEsc(saves.familyInfo.family_name || '未命名') + '</span></div>'
                    + '</div>'
                    + '<div style="margin-bottom:6px;display:flex;align-items:center;gap:6px;">'
                    +   '<span style="color:#8097a8;font-size:11px;min-width:84px;">共享入库时间：</span>'
                    +   '<span style="color:#06cfbe;font-size:12px;font-weight:600;">' + sharedDateText + '</span>'
                    +   (daysSinceText ? '<span style="color:#64748b;font-size:10px;margin-left:4px;">(' + daysSinceText + ')</span>' : '')
                    + '</div>'
                    + '<div style="margin-bottom:10px;">'
                    +   '<div style="color:#8097a8;font-size:11px;margin-bottom:6px;">贡献者（' + ownedList.length + ' 人）：</div>'
                    +   '<div style="background:rgba(0,0,0,.18);border-radius:4px;padding:8px 10px;">' + ownerItemsHtml + '</div>'
                    + '</div>'
                    + '<div style="padding-top:8px;border-top:1px solid rgba(102,192,244,.18);font-size:10px;color:#64748b;line-height:1.5;">'
                    +   '家庭共享机制：每位成员游玩后，Steam 会启动 24 小时共享冷却，期间其他成员可正常游玩但不可借出。'
                    + '</div>';
                btn.onclick = function(){
                    ShowAlertDialog('【' + (saves.familyInfo.family_name || '') + '】游戏贡献者', innerHTML, '好的')
                }
            }else if(retry < 40){
                setTimeout(function(){ observer_1(retry + 1); }, 200)
            }
        })();

    }

    // GM_registerMenuCommand — 提供油猴菜单快捷入口（符合 Tampermonkey 最佳实践）
    if (typeof GM_registerMenuCommand === 'function') {
        GM_registerMenuCommand('打开家庭库分析面板', function() {
            if (typeof btnonclick === 'function') {
                btnonclick();
            } else if (typeof init === 'function') {
                init();
            }
        }, 'a');
        GM_registerMenuCommand('重新扫描家庭库', function() {
            if (typeof scan === 'function') {
                scan(true);
            }
        }, 's');
        // 商店页面标记开关快捷入口
        GM_registerMenuCommand('切换商店页面标记' + (saves.settings.enableStoreMarking ? ' (当前: 开)' : ' (当前: 关)'), function() {
            saves.settings.enableStoreMarking = !saves.settings.enableStoreMarking;
            savestorage();
            var msg = saves.settings.enableStoreMarking ? '商店页面游戏标记已开启（刷新页面后生效）' : '商店页面游戏标记已关闭（Keylol 不受影响，刷新页面后生效）';
            if (typeof faToast !== 'undefined' && faToast && faToast.success) {
                faToast.success(msg);
            } else {
                alert(msg);
            }
        }, 'm');
    }
    // 全局 try-catch 兜底的 catch 块（对应 IIFE 开头 line 695 的 try）
    } catch (e) {
        // 尽力降级恢复：单点错误不再杀死整个脚本，尝试重新初始化面板入口
        console.error('[FA] 脚本初始化异常，尝试降级恢复:', e);
        try {
            if (window.location.host == "store.steampowered.com" && typeof init === 'function') {
                init();
            }
        } catch (e2) {
            console.error('[FA] 降级恢复 init() 失败:', e2);
        }
    }
})();

function scan(isdialog){
    saves.noPrompt = false
    if(isdialog){
        let confirmDlg = ShowConfirmDialog('提示','即将开始扫描，请确认已加入一个有效的家庭组，否则脚本可能会出错，扫描期间不要关闭浏览器，耐心等待！','好的，开始扫描')
        confirmDlg.done(()=>{
            confirmDlg.Dismiss()
            dialog = ShowBlockingWaitDialog('正在扫描家庭组库存...')
            start()
        })
    }else{
        start()
    }

    function start(){
        getfamilyInfo(access_token).then((returnjson) => {
            saves.familyInfo = returnjson
            savestorage()
            getfamilyGameList(access_token,saves.familyInfo.family_groupid).then((returnjson) => {
                saves.familyGameList = returnjson
                saves.lastupDateTime = faServerTime
                // 扫描完成 — 失效所有依赖库存指纹的计算缓存 + 清空 tab 渲染缓存
                // 库存变了,旧缓存(heatmap/activity/radar/overlap/wishlist stats/vi content)全部失效
                faComputedCache.clear();
                faRenderedTabs.clear();
                if (typeof faPCC !== 'undefined' && faPCC && faPCC.clear) faPCC.clear();
                savestorage()
                // 修复：扫描完成后刷新菜单入口的游戏数量
                if (window.faUpdateMenuBadge) { window.faUpdateMenuBadge(); }
                if(isdialog){
                    dialog.Dismiss()
                    ShowAlertDialog('完成',`已将${saves.familyGameList.GameList.length}个家庭库游戏记录到本地缓存。`,'好的')
                }
            }).catch((err) => {
                console.error('[家庭库脚本] 获取家庭库游戏列表失败：', err);
                if(isdialog && dialog){ dialog.Dismiss(); }
                if(isdialog){
                    ShowAlertDialog('错误','获取家庭库游戏列表失败，请稍后重试。','好的')
                }
            })
        }).catch((err) => {
            console.error('[家庭库脚本] 获取家庭组信息失败：', err);
            if(isdialog && dialog){ dialog.Dismiss(); }
            if(isdialog){
                // 按错误类型给出准确提示——未加入家庭组 vs 网络/接口异常（已自动重试 3 次仍失败）
                if(err && err.code === 'NO_FAMILY'){
                    ShowAlertDialog('提示','未检测到您加入的 Steam 家庭组。\n请先在 Steam 客户端中创建或加入一个家庭组，然后再使用本脚本扫描。','好的')
                }else{
                    ShowAlertDialog('错误','获取家庭组信息失败（已自动重试 3 次）。\n可能原因：网络连接异常、Steam 接口限流或登录状态失效。\n建议：检查网络后刷新页面重新登录，稍后再试。','好的')
                }
            }
        })
    }
}

function getfamilyGameList(access_token,family_groupid){
    // 商店页优先走同源 /um（Cookie 鉴权），旧 access_token 接口仅作兜底
    if (faUmAuthAvailable()) {
        return faUmGetSharedLibraryApps(family_groupid);
    }
    return new Promise((resolve, reject) => {
        var url = `https://api.steampowered.com/IFamilyGroupsService/GetSharedLibraryApps/v1/?access_token=${access_token}&family_groupid=${family_groupid}&include_own=true&include_excluded=false&include_non_games=false`;
        faGmFetchRetry(url, {timeout: 25000}).then(function(resp) {
            var json = resp && resp.response;
            if(json){
                var returnjson = {"GameList":[],"GameInfo":{}}
                json.apps.forEach((app)=>{
                    if(app.exclude_reason == 0){
                        returnjson.GameList.push(app.appid)
                        returnjson.GameInfo[app.appid] = {
                            "name":app.name,
                            "owners":app.owner_steamids,
                            "time":app.rt_time_acquired,
                            "icon_hash":app.img_icon_hash}
                    }
                })
                returnjson.GameList.sort(function(a, b) {

                    if (returnjson.GameInfo[a].time > returnjson.GameInfo[b].time) {
                        return -1; // a 应在 b 前面
                    }else{
                        return 1; // b 应在 a 前面
                    }
                });

                resolve(returnjson)
            } else {
                reject(new Error('家庭库游戏列表响应为空'));
            }
        }).catch(function(err) {
            reject(err);
        });
    });
}

// 单次获取家庭组信息（带响应校验，错误分类：NO_FAMILY=未加入家庭组，其余=可重试的网络/接口异常）
function fetchFamilyInfoOnce(access_token){
    // 商店页优先走同源 /um（Cookie 鉴权），不再依赖页面 webapi_token
    if (faUmAuthAvailable()) {
        return faUmGetFamilyInfo().then(function(returnjson){
            return getUserNameBySteamId(access_token, returnjson.family_member).then(function(ret){
                returnjson.family_member = ret.family_member
                returnjson.steamIdtoName = ret.steamIdtoName
                returnjson.steamIdtoAvatar = ret.steamIdtoAvatar || {}
                return returnjson
            })
        })
    }
    return new Promise((resolve, reject) => {
        var url = `https://api.steampowered.com/IFamilyGroupsService/GetFamilyGroupForUser/v1/?access_token=${access_token}&include_family_group_response=true`;
        faGmFetchRetry(url, {timeout: 25000}).then(function(resp) {
            var json = resp && resp.response;
            if(!json || Object.keys(json).length === 0){
                // Steam 偶发返回空 response，属于可重试异常而非"未加入家庭组"
                return reject(new Error('家庭组信息响应为空'));
            }
            if(!json.family_groupid){
                // 明确无 family_groupid 才判定未加入家庭组
                var nf = new Error('当前账号未加入家庭组');
                nf.code = 'NO_FAMILY';
                return reject(nf);
            }
            if(!json.family_group || !Array.isArray(json.family_group.members)){
                // 有 groupid 但详情缺失：接口抖动，可重试
                return reject(new Error('家庭组详情响应不完整'));
            }
            var returnjson = {
                "family_groupid":json.family_groupid,
                "family_name":json.family_group.name,
                "family_member":json.family_group.members,
                "steamIdtoName":{},
                "steamIdtoAvatar":{}
            }
            getUserNameBySteamId(access_token,json.family_group.members).then((ret)=>{
                returnjson.family_member = ret.family_member
                returnjson.steamIdtoName = ret.steamIdtoName
                returnjson.steamIdtoAvatar = ret.steamIdtoAvatar || {}
                resolve(returnjson)
            }).catch((err) => {
                reject(err);
            })
        }).catch(function(err) {
            reject(err);
        });
    })
}

// 家庭组信息获取入口——网络/接口异常自动重试（最多 3 次，2s/4s 退避），
// 仅在明确无家庭组（NO_FAMILY）时立即失败，避免已有家庭组的用户被误提示
function getfamilyInfo(access_token){
    var MAX_ATTEMPTS = 3;
    var attempt = 0;
    function tryOnce(){
        attempt++;
        return fetchFamilyInfoOnce(access_token).catch(function(err){
            var isNoFamily = err && err.code === 'NO_FAMILY';
            if(!isNoFamily && attempt < MAX_ATTEMPTS){
                var waitMs = attempt * 2000;
                console.warn(`[家庭库脚本] 获取家庭组信息第 ${attempt} 次失败（${err && err.message}），${waitMs/1000}s 后自动重试…`);
                return new Promise(function(r){ setTimeout(r, waitMs); }).then(tryOnce);
            }
            throw err;
        });
    }
    return tryOnce();
}

function getUserNameBySteamId(access_token,family_member) {
    // 改用带超时/重试/429 处理的请求，失败时使用兜底昵称降级返回，
    // 不再因昵称接口异常导致整个家庭组信息获取失败（原裸 XHR 无 onerror，网络异常时 Promise 永不 settle）
    family_member = family_member || [];
    var url = `https://api.steampowered.com/IPlayerService/GetPlayerLinkDetails/v1/?access_token=${access_token}`
    family_member.forEach((member, i)=>{
        url+=`&steamids[${i}]=${member.steamid}`
    })
    function fallbackResult(reason){
        console.warn('[家庭库脚本] 成员昵称获取失败，使用兜底昵称:', reason);
        var steamIdtoName = {}, steamIdtoAvatar = {};
        family_member.forEach((member)=>{
            if(!member.userName) member.userName = '成员' + String(member.steamid).slice(-4);
            steamIdtoName[member.steamid] = member.userName;
        });
        return { family_member, steamIdtoName, steamIdtoAvatar };
    }
    function applyAccounts(json) {
        if(!json || !Array.isArray(json.accounts)) return fallbackResult('响应格式异常');
        var steamIdtoName = {}, steamIdtoAvatar = {};
        json.accounts.forEach((user)=>{
            var pd = user.public_data || {}
            family_member.forEach((member)=>{
                if(member.steamid == pd.steamid){
                    member.userName = pd.persona_name
                    if (pd.avatar) member.avatar = pd.avatar
                }
            })
            if (pd.steamid) {
                steamIdtoName[pd.steamid]=pd.persona_name
                if (pd.avatar) steamIdtoAvatar[pd.steamid] = pd.avatar
            }
        })
        // 个别成员昵称缺失时兜底
        family_member.forEach((member)=>{
            if(!member.userName){
                member.userName = '成员' + String(member.steamid).slice(-4);
                steamIdtoName[member.steamid] = member.userName;
            }
        });
        return { family_member, steamIdtoName, steamIdtoAvatar };
    }
    // 商店页走同源 /um（Cookie 鉴权 + protobuf），旧 access_token 接口仅作兜底
    if (faUmAuthAvailable()) {
        var sidList = family_member.map(function (m) { return String(m.steamid); })
            .filter(function (s) { return /^\d{17}$/.test(s); });
        if (sidList.length) {
            return faUmGetPlayerLinkDetails(sidList).then(function (json) {
                return applyAccounts(json && json.response);
            }).catch(function (err) {
                return fallbackResult(err && err.message);
            });
        }
        return Promise.resolve(fallbackResult('无有效 SteamID'));
    }
    return faGmFetchRetry(url, { timeout: 20000, retries: 2 }).then(function(resp) {
        return applyAccounts(resp && resp.response);
    }).catch(function(err) {
        return fallbackResult(err && err.message);
    });
}

// ==================== 成员时长鉴权链（API Key → /um → access_token） ====================
// 背景：Steam 已从全部页面移除 webapi_token（参考 steam-friend-manager 同款结论），
//   旧 access_token 实参恒为 undefined；商店页 /um/Player/GetOwnedGames 对家庭成员实测返回空库
//   → 「游玩动态」全 0h、「价值洞察」时长缺、「时长加权」全 0 分。
//   API Key 通路参考 steam-friend-manager 的最近游玩获取：GetRecentlyPlayedGames/v1?key= 与
//   GetOwnedGames/v1?key=（GM_xmlhttpRequest，@connect api.steampowered.com 已声明）。
// 链路纪律：/um「成功但空库」视为失败继续下探（家庭成员库不可能为 0）；
//   API Key 的空响应视为真实结果（成员近期没玩 / 库不可见），不再下探。
function faApiKeyUrl(endpoint, query) {
    return 'https://api.steampowered.com' + endpoint
        + '?key=' + encodeURIComponent(faFitLoadApiKey())
        + (query ? '&' + query : '');
}

// 兜底通路：community games?xml=1（免 Key 免登录态，v2.39.2）。
//   成员「游戏详情」公开时返回全量游戏，含 hoursOnRecord（生涯小时）/ hoursPlayed2Wks（近2周小时）。
//   ⚠ 粒度 0.1h，换算分钟的精度低于 Web API 通路，仅作最后兜底。
//   返回旧 REST 形状 { response: { game_count, games } } 以便复用各通路的解析器；失败/私密返回 null。
function faCommunityPlaytimeUrl(sid) {
    return 'https://steamcommunity.com/profiles/' + encodeURIComponent(String(sid)) + '/games?xml=1';
}
function faFetchCommunityPlaytime(sid) {
    return new Promise(function (resolve) {
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: faCommunityPlaytimeUrl(sid),
                timeout: 25000,
                onload: function (resp) {
                    if (!resp || resp.status < 200 || resp.status >= 300) { resolve(null); return; }
                    var txt = resp.responseText || '';
                    // 私密库返回 <error> 节点 / 空 games → 判失败（与「空库下探」纪律一致）
                    if (/<error[\s>]/i.test(txt)) { resolve(null); return; }
                    var games = [], m;
                    var re = /<game>([\s\S]*?)<\/game>/g;
                    while ((m = re.exec(txt)) !== null) {
                        var seg = m[1];
                        var idM = seg.match(/<appID>(\d+)<\/appID>/);
                        if (!idM) continue;
                        var hours = parseFloat((seg.match(/<hoursOnRecord>([\s\S]*?)<\/hoursOnRecord>/) || [])[1] || '0') || 0;
                        var hours2w = parseFloat((seg.match(/<hoursPlayed2Wks>([\s\S]*?)<\/hoursPlayed2Wks>/) || [])[1] || '0') || 0;
                        var nameM = seg.match(/<name>([\s\S]*?)<\/name>/);
                        games.push({
                            appid: parseInt(idM[1], 10),
                            name: nameM ? nameM[1].trim() : '',
                            playtime_forever: Math.round(hours * 60),
                            playtime_2weeks: Math.round(hours2w * 60),
                            img_icon_url: ''
                        });
                    }
                    if (!games.length) { resolve(null); return; }
                    resolve({ response: { game_count: games.length, games: games } });
                },
                onerror: function () { resolve(null); },
                ontimeout: function () { resolve(null); }
            });
        } catch (e) { resolve(null); }
    });
}

// 鉴权链通用降级执行：API Key → 同源 /um → access_token → 社区公开页
function faRunAuthChain(keyFetch, umFetch, tokenFetch, communityFetch) {
    return keyFetch()
        .then(function (v) { return v || umFetch(); })
        .then(function (v) { return v || tokenFetch(); })
        .then(function (v) { return v || communityFetch(); });
}

function faFetchJsonXhr(reqUrl) {
    return new Promise(function (resolve) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', reqUrl, true);
        xhr.onload = function () {
            if (xhr.status >= 200 && xhr.status < 300) {
                try { resolve(JSON.parse(xhr.responseText)); return; } catch (e) {}
            }
            resolve(null);
        };
        xhr.onerror = function () { resolve(null); };
        xhr.send();
    });
}

function faUmNonEmptyGames(sid, includeAppInfo) {
    if (!faUmAuthAvailable()) return Promise.resolve(null);
    return faUmGetOwnedGames(sid, includeAppInfo).then(function (resp) {
        var games = (resp && resp.response && resp.response.games) || [];
        return (resp && resp.response && games.length) ? resp : null;
    }).catch(function () { return null; });
}

function fetchMemberRecentlyPlayed(token, sid) {
    function mapGames(games) {
        return games.map(function (g) {
            return { appid: g.appid, name: g.name, playtime_2weeks: g.playtime_2weeks || 0, playtime_forever: g.playtime_forever || 0, img_icon_url: g.img_icon_url || '' };
        });
    }
    function parseRecent(json) {
        var r = json && json.response;
        if (!r) return null;
        var games = r.games || [];
        return { total_count: r.total_count || games.length, games: mapGames(games) };
    }
    function keyFetch() {
        if (!faFitLoadApiKey()) return Promise.resolve(null);
        return faGmGetJson(faApiKeyUrl('/IPlayerService/GetRecentlyPlayedGames/v1/', 'steamid=' + sid + '&count=0'), 15000).then(parseRecent);
    }
    function umFetch() {
        return faUmNonEmptyGames(sid, true).then(function (json) {
            if (!json) return null;
            var games = json.response.games.filter(function (g) { return (g.playtime_2weeks || 0) > 0; })
                .sort(function (a, b) { return (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0); });
            return { total_count: games.length, games: mapGames(games) };
        });
    }
    function tokenFetch() {
        return faFetchJsonXhr('https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?access_token=' + token + '&steamid=' + sid).then(parseRecent);
    }
    function communityFetch() { return faFetchCommunityPlaytime(sid).then(parseRecent); }
    return faRunAuthChain(keyFetch, umFetch, tokenFetch, communityFetch);
}

function fetchMemberOwnedGamesTotal(token, sid) {
    function parseTotal(json) {
        var r = json && json.response;
        if (!r) return null;
        var games = r.games || [];
        var totalMinutes = 0;
        games.forEach(function (g) { totalMinutes += (g.playtime_forever || 0); });
        return { totalMinutes: totalMinutes, gameCount: r.game_count || games.length };
    }
    function keyFetch() {
        if (!faFitLoadApiKey()) return Promise.resolve(null);
        return faGmGetJson(faApiKeyUrl('/IPlayerService/GetOwnedGames/v1/', 'steamid=' + sid + '&include_played_free_games=1'), 20000).then(parseTotal);
    }
    function umFetch() {
        return faUmNonEmptyGames(sid, false).then(function (json) { return json ? parseTotal(json) : null; });
    }
    function tokenFetch() {
        return faFetchJsonXhr('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=' + token + '&steamid=' + sid + '&include_played_free_games=1').then(parseTotal);
    }
    function communityFetch() { return faFetchCommunityPlaytime(sid).then(parseTotal); }
    return faRunAuthChain(keyFetch, umFetch, tokenFetch, communityFetch);
}

function faBuildMemberPlayTop(games, limit) {
    var n = limit > 0 ? limit : 20;
    var list = Array.isArray(games) ? games : [];
    var total = 0, played = [];
    for (var i = 0; i < list.length; i++) {
        var g = list[i] || {}, mins = g.playtime_forever || g.playtime || 0;
        if (mins > 0) { total += mins; played.push(g); }
    }
    played.sort(function (a, b) { return (b.playtime_forever || b.playtime || 0) - (a.playtime_forever || a.playtime || 0); });
    var top = played.slice(0, n).map(function (g) {
        var mins = g.playtime_forever || g.playtime || 0;
        return { appid: g.appid, name: g.name || ('App ' + g.appid), playtime: mins, icon: g.img_icon_url || g.icon || '' };
    });
    return { totalMinutes: total, playedCount: played.length, top: top };
}

function faFetchMemberPlayTop(token, sid) {
    if (!sid) return Promise.resolve(null);
    function build(resp) {
        if (!resp || !resp.response) return null;
        var games = resp.response.games || [];
        var built = faBuildMemberPlayTop(games, 20);
        built.gameCount = resp.response.game_count || games.length;
        built.failed = false;
        return built;
    }
    var qs = 'steamid=' + sid + '&include_appinfo=1&include_played_free_games=1';
    function keyFetch() {
        if (!faFitLoadApiKey()) return Promise.resolve(null);
        return faGmGetJsonStrict(faApiKeyUrl('/IPlayerService/GetOwnedGames/v1/', qs), 25000).then(build);
    }
    function umFetch() { return faUmNonEmptyGames(sid, true).then(build); }
    function tokenFetch() {
        return faGmGetJsonStrict('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=' + token + '&' + qs, 25000).then(build);
    }
    function communityFetch() { return faFetchCommunityPlaytime(sid).then(build); }
    return faRunAuthChain(keyFetch, umFetch, tokenFetch, communityFetch);
}

function faFetchMemberPlaytimeGames(token, sid) {
    function mapGames(resp) {
        if (!resp || !resp.response || !resp.response.games) return null;
        return resp.response.games.map(function (g) {
            return { appid: g.appid, playtime: g.playtime_forever || 0, recent: g.playtime_2weeks || 0 };
        });
    }
    var qs = 'steamid=' + sid + '&include_appinfo=1&include_played_free_games=1';
    function keyFetch() {
        if (!faFitLoadApiKey()) return Promise.resolve(null);
        return faGmGetJson(faApiKeyUrl('/IPlayerService/GetOwnedGames/v1/', qs), 20000).then(mapGames);
    }
    function umFetch() { return faUmNonEmptyGames(sid, true).then(mapGames); }
    function tokenFetch() {
        return faGmGetJson('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=' + token + '&' + qs, 20000).then(mapGames);
    }
    function communityFetch() { return faFetchCommunityPlaytime(sid).then(mapGames); }
    return faRunAuthChain(keyFetch, umFetch, tokenFetch, communityFetch).then(function (v) { return v || []; });
}

    // Toast 非阻塞通知系统（参考 steam-friend-manager toast 单例模式）
    var faToast = {
        _el: null,
        _timer: null,
        _show: function(msg, type) {
            if (!this._el) {
                this._el = document.createElement('div');
                this._el.id = 'fa-toast';
                document.body.appendChild(this._el);
            }
            this._el.textContent = msg;
            this._el.className = 'fa-toast' + (type ? ' fa-toast-' + type : '');
            requestAnimationFrame(function() { this._el.classList.add('fa-toast-show'); }.bind(this));
            if (this._timer) clearTimeout(this._timer);
            this._timer = setTimeout(function() {
                this._el.classList.remove('fa-toast-show');
            }.bind(this), 2500);
        },
        success: function(msg) { this._show(msg, 'success'); },
        error: function(msg) { this._show(msg, 'error'); },
        warning: function(msg) { this._show(msg, 'warning'); },
        info: function(msg) { this._show(msg, 'info'); }
    };

// ===================== 全局样式注入（v1.46 合并精简） =====================
// 原先分散在 renderPlayActivityTab / renderWishlistTab 的 fa-spin 与 fa-wl-* 注入块，
// 以及面板 HTML 中重复的内联样式（7 处标签页容器 / 4 处绿按钮 / 5 处卡片），统一收敛到此。
function faInjectGlobalStyle() {
    if (document.getElementById('fa-global-style')) return;
    var st = document.createElement('style');
    st.id = 'fa-global-style';
    st.textContent = '@keyframes fa-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}.fa-hm-hide-nums .fa-hm-num{display:none!important}'
        + '.fa-tab-pane{padding:18px 20px;overflow-y:auto;overflow-x:hidden;max-height:calc(92vh - 98px);box-sizing:border-box;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.12) transparent}'
        + '.fa-tab-pane::-webkit-scrollbar{width:6px;height:6px}'
        + '.fa-tab-pane::-webkit-scrollbar-track{background:transparent}'
        + '.fa-tab-pane::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.12);border-radius:3px}'
        // 卡片与卡片之间统一放宽（内联 margin-bottom:12px 用 !important 覆盖为 16px；
        //   排除覆盖层/弹窗内的卡片——它们有自己的布局语境）
        + '.fa-tab-pane > .fa-card{margin-bottom:16px!important}'
        + '.fa-tab-pane .fa-card:last-child{margin-bottom:0!important}'
        + '.fa-card{background:rgba(15,23,42,.4);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px 16px}'
        // 游玩动态改版（5 列高清横板封面网格，参考 steam-friend-manager 1.5.2 家庭组游玩动态）
        + '.fa-pa-member{background:rgba(15,23,42,.45);border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--fa-pa-accent,#06cfbe);border-radius:12px;padding:10px 12px;margin-bottom:10px}'
        // 对齐修复：成员头部改 Grid（头像 34 / 昵称列固定 180 / 进度条 1fr / 刷新 26 / 箭头 14），
        // 昵称与徽章长度不再影响进度条起始位置；进度条内部同样 Grid（标签 38 / 轨道 1fr / 数值 72），
        // 数值文案（"4353小时15分" vs "2.3万小时"）不再影响轨道右端 —— 四行进度条左右两端严格对齐。
        + '.fa-pa-head{display:grid;grid-template-columns:34px 180px minmax(0,1fr) 26px 14px;align-items:center;gap:10px;cursor:pointer;user-select:none;padding:2px 4px;border-radius:8px;transition:background .15s}'
        + '.fa-pa-head:hover{background:rgba(255,255,255,.03)}'
        + '.fa-pa-head-info{min-width:0}'
        + '.fa-pa-head-name-row{display:flex;align-items:center;gap:6px;min-width:0}'
        + '.fa-pa-head-name{font-size:13px;font-weight:700;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pa-chip{font-size:9px;font-weight:600;color:#8097a8;background:rgba(255,255,255,.06);border-radius:4px;padding:1px 6px;white-space:nowrap;flex-shrink:0}'
        + '.fa-pa-chip-amber{color:#fbbf24;background:rgba(251,191,36,.12)}'
        + '.fa-pa-head-sub{font-size:10px;color:#64748b;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pa-bars{display:flex;flex-direction:column;gap:5px;min-width:0}'
        + '.fa-pa-bar{display:grid;grid-template-columns:38px minmax(0,1fr) 72px;align-items:center;gap:8px}'
        + '.fa-pa-bar-label{font-size:10px;color:#8097a8}'
        + '.fa-pa-bar-track{height:7px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden}'
        + '.fa-pa-bar-fill{height:100%;border-radius:4px;transition:width .5s ease}'
        + '.fa-pa-bar-val{text-align:right;font-size:10px;font-weight:700;white-space:nowrap}'
        + '.fa-pa-refresh{width:26px;height:26px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:7px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:#8097a8;cursor:pointer;transition:all .2s}'
        + '.fa-pa-refresh svg{transition:transform .4s ease}'
        + '.fa-pa-refresh:hover{background:rgba(6,207,190,.15);color:#06cfbe;border-color:rgba(6,207,190,.35)}'
        + '.fa-pa-refresh:hover svg{transform:rotate(180deg)}'
        + '.fa-pa-body{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.06)}'
        + '.fa-pa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px}'
        + '.fa-pa-card{background:rgba(15,23,42,.5);border:1px solid rgba(255,255,255,.06);border-radius:8px;overflow:hidden;min-width:0;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}'
        + '.fa-pa-card:hover{transform:translateY(-2px);border-color:rgba(6,207,190,.45);box-shadow:0 6px 18px rgba(0,0,0,.45)}'
        + '.fa-pa-cap{position:relative;aspect-ratio:616/353;overflow:hidden;background:#0f172a}'
        + '.fa-pa-cap img{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-pa-owners{position:absolute;left:4px;bottom:4px;display:flex;align-items:center;background:rgba(2,6,23,.6);border-radius:10px;padding:1px 4px 1px 2px;backdrop-filter:blur(2px)}'
        + '.fa-pa-card-body{padding:5px 7px 7px}'
        + '.fa-pa-name{display:block;font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pa-name:hover{color:#06cfbe}'
        + '.fa-pa-meta{margin-top:2px;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:4px;align-items:baseline}'
        + '.fa-pa-recent{color:#06cfbe;font-weight:700}'
        + '.fa-pa-total{color:#8097a8}'
        + '.fa-pa-empty{padding:10px 12px;font-size:11px;color:#64748b;text-align:center}'
        // 家庭成员总游玩时长对比（横向条形图，"我"蓝色高亮）
        + '.fa-pa-cmp{background:rgba(15,23,42,.45);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:12px 14px;margin-bottom:12px}'
        + '.fa-pa-cmp-title{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:700;color:#e2e8f0;margin-bottom:10px}'
        + '.fa-pa-cmp-family{color:#a78bfa}'
        + '.fa-pa-cmp-list{display:flex;flex-direction:column;gap:6px;max-height:170px;overflow-y:auto;overflow-x:hidden;padding-right:4px}'
        + '.fa-pa-cmp-list::-webkit-scrollbar{width:6px}'
        + '.fa-pa-cmp-list::-webkit-scrollbar-track{background:transparent}'
        + '.fa-pa-cmp-list::-webkit-scrollbar-thumb{background:rgba(148,163,184,.35);border-radius:3px}'
        + '.fa-pa-cmp-list::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.55)}'
        + '.fa-pa-cmp-row{display:flex;align-items:center;gap:10px;flex-shrink:0}'
        + '.fa-pa-cmp-name{flex:0 0 96px;max-width:96px;font-size:12px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pa-cmp-track{flex:1 1 auto;min-width:0;height:20px;background:rgba(255,255,255,.05);border-radius:5px;overflow:hidden}'
        + '.fa-pa-cmp-fill{height:100%;min-width:3px;border-radius:5px;background:linear-gradient(90deg,#2ea043,#3fb950);transition:width .5s ease}'
        + '.fa-pa-cmp-val{flex:0 0 74px;max-width:74px;text-align:right;font-size:12px;font-weight:700;color:#e2e8f0}'
        + '.fa-pa-cmp-row.is-self .fa-pa-cmp-name{color:#54a0ff}'
        + '.fa-pa-cmp-row.is-self .fa-pa-cmp-fill{background:linear-gradient(90deg,#2f80ed,#54a0ff)}'
        // 窄屏（<760px）压缩昵称列与进度条数值列，保持四行进度条依然对齐
        + '@media(max-width:760px){.fa-pa-head{grid-template-columns:34px 118px minmax(0,1fr) 26px 14px;gap:8px}.fa-pa-bar{grid-template-columns:34px minmax(0,1fr) 64px;gap:6px}}'
        + '.fa-btn-green{background:linear-gradient(180deg,#4c7a34 0%,#3a5f28 100%);border:1px solid #5a8f3a;color:#d2e9c0;padding:4px 14px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:500}'
        + '.fa-btn-green:hover{background:linear-gradient(180deg,#5a8f3a 0%,#4c7a34 100%)}'
        + '.fa-btn-green.fa-btn-sm{padding:3px 10px;font-size:11px}'
        + '.fa-wl-pgbtn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#8097a8;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:11px}'
        + '.fa-wl-pgbtn:disabled{opacity:.4;cursor:default}'
        + '.fa-wl-pgbtn:not(:disabled):hover{background:rgba(255,255,255,.12);color:#c6d4df}'
        + '.fa-wl-pgbtn.fa-btn-md{padding:4px 10px;border-radius:4px;font-size:12px}'
        + '.fa-wl-badge{font-size:8px;padding:1px 4px;border-radius:2px;white-space:nowrap}'
        + '.fa-wl-card{display:flex;align-items:center;gap:5px;padding:4px 6px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.04);border-radius:5px;overflow:hidden;min-width:0}'
        + '.fa-wl-name{font-size:11px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto}'
        + '.fa-wl-name:hover{color:#06cfbe}'
        // 愿望单视图切换 / 二级筛选 / 封面视图 / 成员头像
        + '.fa-wl-view-toggle{display:flex;gap:2px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:2px}'
        + '.fa-wl-view-btn{background:transparent;border:none;color:#8097a8;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px;display:flex;align-items:center;gap:3px;transition:all .2s}'
        + '.fa-wl-view-btn:hover{color:#c6d4df}'
        + '.fa-wl-view-btn.active{background:rgba(6,207,190,.2);color:#06cfbe}'
        + '.fa-wl-subtags{display:flex;gap:4px;flex-wrap:wrap;flex:1 1 auto;min-width:0;align-items:center}'
        + '.fa-wl-subtag{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:#8097a8;padding:3px 9px;border-radius:4px;cursor:pointer;font-size:11px;white-space:nowrap}'
        + '.fa-wl-subtag:hover:not(.disabled){background:rgba(255,255,255,.1);color:#c6d4df}'
        + '.fa-wl-subtag.active{background:rgba(84,160,255,.2);border-color:rgba(84,160,255,.4);color:#54a0ff}'
        + '.fa-wl-subtag.disabled{opacity:.35;cursor:not-allowed}'
        + '.fa-wl-cover-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}'
        + '.fa-wl-cover-card{background:rgba(15,23,42,.4);border:1px solid rgba(255,255,255,.08);border-radius:8px;overflow:hidden;display:flex;flex-direction:column;transition:border-color .2s,background .2s}'
        + '.fa-wl-cover-card:hover{border-color:rgba(6,207,190,.35);background:rgba(6,207,190,.04)}'
        + '.fa-wl-cover-cap-wrap{position:relative;aspect-ratio:184/69;overflow:hidden;background:#0f172a;cursor:pointer}'
        + '.fa-wl-cover-cap{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-wl-cover-want-badge{position:absolute;top:4px;right:4px;background:rgba(84,160,255,.85);color:#0f172a;font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px}'
        + '.fa-wl-cover-lib-badge{position:absolute;top:4px;left:4px;background:rgba(6,207,190,.85);color:#0f172a;font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px}'
        + '.fa-wl-cover-soon-badge{position:absolute;bottom:4px;left:4px;background:rgba(56,189,248,.85);color:#0f172a;font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px}'
        + '.fa-wl-cover-goty-badge{position:absolute;bottom:4px;right:4px;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px}'
        + '.fa-wl-cover-info{padding:6px 8px;display:flex;flex-direction:column;gap:4px;min-width:0}'
        + '.fa-wl-cover-name{font-size:12px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-wl-cover-name:hover{color:#06cfbe}'
        + '.fa-wl-cover-bottom{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0}'
        + '.fa-wl-cover-avatars{display:flex;align-items:center;flex-shrink:0}'
        + '@media(max-width:900px){.fa-wl-cover-grid{grid-template-columns:repeat(3,1fr)}}'
        + '@media(max-width:600px){.fa-wl-cover-grid{grid-template-columns:repeat(2,1fr)}}'
        // 购买动态封面视图样式（参考 steam-friend-manager sfd-pl-recent-* 系列）
        + '.fa-act-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-bottom:10px}'
        + '.fa-act-view-toggle{display:flex;gap:2px;background:rgba(15,23,42,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:6px;padding:2px}'
        + '.fa-act-view-btn{background:transparent;border:none;color:#8097a8;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px;display:flex;align-items:center;gap:3px;transition:all 0.2s}'
        + '.fa-act-view-btn:hover{color:#c6d4df}'
        + '.fa-act-view-btn.active{background:rgba(6,207,190,0.2);color:#06cfbe}'
        + '.fa-act-cover-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}'
        + '.fa-act-cover-card{background:rgba(15,23,42,0.4);border:1px solid rgba(255,255,255,0.08);border-radius:8px;overflow:hidden;display:flex;flex-direction:column;transition:border-color 0.2s,background 0.2s;position:relative}'
        + '.fa-act-cover-card:hover{border-color:rgba(6,207,190,0.35);background:rgba(6,207,190,0.04)}'
        + '.fa-act-cover-card.is-new{border-color:rgba(6,207,190,0.3)}'
        + '.fa-act-cover-cap-wrap{position:relative;aspect-ratio:184/69;overflow:hidden;background:#0f172a;cursor:pointer}'
        + '.fa-act-cover-cap{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-act-cover-new-badge{position:absolute;top:4px;right:4px;background:rgba(6,207,190,0.85);color:#0f172a;font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px;letter-spacing:0.5px}'
        + '.fa-act-cover-info{padding:7px 9px;display:flex;flex-direction:column;gap:3px}'
        + '.fa-act-cover-name{font-size:12px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-act-cover-name:hover{color:#06cfbe}'
        + '.fa-act-cover-meta{display:flex;gap:8px;font-size:10px;color:#8097a8;flex-wrap:wrap;align-items:center}'
        + '.fa-act-cover-buyer{color:#54a0ff;font-weight:500}'
        + '@media(max-width:900px){.fa-act-cover-grid{grid-template-columns:repeat(3,1fr)}}'
        + '@media(max-width:600px){.fa-act-cover-grid{grid-template-columns:repeat(2,1fr)}}'
        // 共享预测——二级切换 / 四列紧凑封面 / 列表视图 / 分页 / 好友选择
        + '.fa-share-switch{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 8px}'
        + '.fa-share-seg{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:7px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;font-size:12px;font-weight:600;line-height:1.4;cursor:pointer;transition:color .15s,border-color .15s,background .15s}'
        + '.fa-share-seg svg{flex-shrink:0;opacity:.85}'
        + '.fa-share-seg svg *{stroke:currentColor}'
        + '.fa-share-view button svg *{stroke:currentColor}'
        + '.fa-share-seg:hover{color:#c6d4df;border-color:rgba(6,207,190,.35)}'
        + '.fa-share-seg.is-on{background:rgba(6,207,190,.16);border-color:rgba(6,207,190,.55);color:#06cfbe}'
        + '.fa-share-seg-num{font-size:10px;font-weight:700;padding:0 6px;border-radius:8px;background:rgba(6,207,190,.16);color:#06cfbe;font-variant-numeric:tabular-nums}'
        + '.fa-share-switch-tip{font-size:11px;color:#5f7183;margin-left:2px}'
        + '.fa-share-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}'
        + '.fa-share-search{flex:1 1 220px;min-width:120px;height:28px;box-sizing:border-box;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:0 10px;border-radius:6px;font-size:12px;outline:none;transition:border-color .15s}'
        + '.fa-share-search:focus{border-color:rgba(6,207,190,.6)}'
        + '.fa-share-toggle{height:28px;padding:0 10px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;white-space:nowrap;transition:color .15s,border-color .15s,background .15s}'
        + '.fa-share-toggle:hover{color:#c6d4df;border-color:rgba(6,207,190,.35)}'
        + '.fa-share-toggle.is-on{background:rgba(245,158,11,.14);border-color:rgba(245,158,11,.55);color:#f59e0b}'
        + '.fa-share-view{display:inline-flex;flex-shrink:0;border:1px solid rgba(255,255,255,.1);border-radius:6px;overflow:hidden;height:28px}'
        + '.fa-share-view button{display:inline-flex;align-items:center;justify-content:center;width:30px;border:none;background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;padding:0;transition:color .15s,background .15s}'
        + '.fa-share-view button+button{border-left:1px solid rgba(255,255,255,.08)}'
        + '.fa-share-view button:hover{color:#c6d4df}'
        + '.fa-share-view button.is-on{background:rgba(6,207,190,.18);color:#06cfbe}'
        + '.fa-share-refresh{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 9px;border-radius:6px;border:1px solid rgba(6,207,190,.4);background:rgba(6,207,190,.12);color:#06cfbe;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;white-space:nowrap}'
        + '.fa-share-refresh:hover{background:rgba(6,207,190,.24)}'
        + '.fa-share-refresh:disabled{opacity:.6;cursor:default}'
        + '.fa-share-chips{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:7px 0 2px;font-size:11px;color:#8097a8}'
        + '.fa-share-chip{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}'
        + '.fa-share-chip b{color:#c6d4df;font-variant-numeric:tabular-nums}'
        + '.fa-share-chip.is-muted{color:#5f7183}'
        + '.fa-share-dot{display:inline-block;width:6px;height:6px;border-radius:50%;flex-shrink:0}'
        + '.fa-share-dot.is-hot{background:#ff6b6b;box-shadow:0 0 5px rgba(255,107,107,.6)}'
        + '.fa-share-dot.is-ok{background:#06cfbe;box-shadow:0 0 5px rgba(6,207,190,.5)}'
        + '.fa-share-sec{display:flex;align-items:center;gap:6px;margin:10px 0 6px;font-size:12px;font-weight:700;color:#c6d4df}'
        + '.fa-share-sec-num{font-size:10px;font-weight:700;padding:0 6px;border-radius:8px;background:rgba(255,255,255,.08);color:#8097a8;font-variant-numeric:tabular-nums}'
        + '.fa-share-sec-tip{font-size:10px;font-weight:400;color:#5f7183}'
        + '.fa-share-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}'
        + '.fa-share-card{background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);border-radius:8px;overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s,transform .15s}'
        + '.fa-share-card:hover{border-color:rgba(6,207,190,.38);transform:translateY(-1px)}'
        + '.fa-share-card.is-cooling{border-color:rgba(255,107,107,.32)}'
        + '.fa-share-cover{position:relative;display:block;aspect-ratio:16/9;overflow:hidden;background:#0f172a;text-decoration:none}'
        + '.fa-share-cover img{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-share-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 46%,rgba(5,9,15,.9) 100%);pointer-events:none}'
        + '.fa-share-cover-name{position:absolute;left:7px;right:7px;bottom:5px;z-index:2;font-size:11.5px;font-weight:600;color:#fff;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,.9)}'
        + '.fa-share-goty{position:absolute;top:5px;right:5px;z-index:2;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px}'
        + '.fa-share-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px;min-height:26px}'
        + '.fa-share-owners{display:inline-flex;align-items:center;min-width:0;overflow:hidden}'
        + '.fa-share-owners-more{margin-left:-5px;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 2px;border-radius:8px;background:rgba(255,255,255,.15);color:#c6d4df;font-size:9px;font-weight:700;border:1.5px solid #131d2b;flex-shrink:0}'
        + '.fa-share-act{border:1px solid rgba(6,207,190,.45);background:rgba(6,207,190,.14);color:#06cfbe;font-size:10.5px;font-weight:700;line-height:1.4;padding:2px 8px;border-radius:5px;cursor:pointer;flex-shrink:0;transition:background .15s,color .15s}'
        + '.fa-share-act:hover{background:rgba(6,207,190,.3);color:#fff}'
        + '.fa-share-act.is-end{border-color:rgba(255,107,107,.45);background:rgba(255,107,107,.12);color:#ff9a9a}'
        + '.fa-share-act.is-end:hover{background:rgba(255,107,107,.28);color:#fff}'
        + '.fa-share-cd{font-size:10.5px;font-weight:700;color:#ff9a9a;font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '.fa-share-list{display:flex;flex-direction:column;gap:4px}'
        + '.fa-share-row{display:flex;align-items:center;gap:8px;padding:4px 6px;border:1px solid rgba(255,255,255,.06);border-radius:7px;background:rgba(15,23,42,.42);transition:border-color .15s,background .15s}'
        + '.fa-share-row:hover{border-color:rgba(6,207,190,.3);background:rgba(6,207,190,.05)}'
        + '.fa-share-row.is-cooling{border-color:rgba(255,107,107,.3)}'
        + '.fa-share-thumb{width:80px;height:30px;flex-shrink:0;border-radius:4px;overflow:hidden;background:#0f172a;display:block}'
        + '.fa-share-thumb img{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-share-row-main{flex:1 1 auto;min-width:0}'
        + '.fa-share-row-name{display:block;font-size:12px;font-weight:600;color:#e2e8f0;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-share-row-name:hover{color:#06cfbe}'
        + '.fa-share-row-sub{font-size:10px;color:#7b8fa1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px}'
        + '.fa-share-row-right{display:flex;align-items:center;gap:6px;flex-shrink:0}'
        + '.fa-share-pager{display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;margin:10px 0 2px;font-size:11px;color:#8097a8}'
        + '.fa-share-pgbtn{min-width:24px;height:22px;padding:0 6px;border-radius:5px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:11px;line-height:1;font-variant-numeric:tabular-nums}'
        + '.fa-share-pgbtn:hover:not(:disabled){border-color:rgba(6,207,190,.5);color:#06cfbe}'
        + '.fa-share-pgbtn.is-on{background:rgba(6,207,190,.18);border-color:rgba(6,207,190,.55);color:#06cfbe;font-weight:700}'
        + '.fa-share-pgbtn:disabled{opacity:.4;cursor:not-allowed}'
        + '.fa-share-pgdots{color:#5f7183;padding:0 1px}'
        + '.fa-share-jump{display:inline-flex;align-items:center;gap:3px;margin-left:6px;color:#8097a8}'
        + '.fa-share-jump input{width:46px;height:22px;box-sizing:border-box;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);border-radius:5px;color:#c6d4df;font-size:11px;text-align:center;padding:0 2px;outline:none}'
        + '.fa-share-jump input:focus{border-color:rgba(6,207,190,.6)}'
        + '.fa-share-pg-info{margin-left:6px;color:#64748b}'
        + '.fa-share-empty{padding:22px 8px;text-align:center;color:#64748b;font-size:12px}'
        + '@media(max-width:820px){.fa-share-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}'
        + '@media(max-width:520px){.fa-share-grid{grid-template-columns:1fr}}'
        // 好友库预测——加入收益条 / 好友选择弹层
        + '.fa-fit-toolbar input,.fa-fit-toolbar button{height:30px;box-sizing:border-box}'
        + '.fa-fit-toolbar button{display:inline-flex;align-items:center;justify-content:center}'
        + '.fa-fit-gain{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;padding:8px 10px;border-radius:8px;border:1px solid rgba(52,211,153,.28);background:linear-gradient(135deg,rgba(6,207,190,.1),rgba(52,211,153,.06))}'
        + '.fa-fit-gain-main{font-size:12px;color:#c6d4df}'
        + '.fa-fit-gain-main b{color:#34d399;font-size:15px;font-variant-numeric:tabular-nums;margin:0 1px}'
        + '.fa-fit-gain-sub{font-size:11px;color:#7b8fa1;margin-left:auto}'
        + '.fa-fp-row{display:flex;align-items:center;gap:8px;padding:4px;border-radius:5px;cursor:pointer}'
        + '.fa-fp-row:hover{background:rgba(255,255,255,.04)}'
        + '.fa-fp-row input{accent-color:#06cfbe;flex-shrink:0;margin:0}'
        + '.fa-fp-name{flex:1 1 auto;min-width:0;font-size:11px;color:#c6d4df;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-fp-sid{font-size:10px;color:#64748b;flex-shrink:0;font-family:Consolas,Menlo,monospace;cursor:pointer;user-select:all;-webkit-user-select:all}'
        + '.fa-fp-sid:hover{color:#06cfbe}'
        + '.fa-fp-group{font-size:10px;color:#64748b;padding:4px 4px 2px;border-top:1px solid rgba(255,255,255,.05);margin-top:2px}'
        + '.fa-fp-group:first-child{border-top:none;margin-top:0}'
        + '.fa-fp-foot{display:flex;align-items:center;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.06)}'
        // 库存对比加载体验——补全进度条 / 骨架屏 / 好友头像与库存缓存徽章
        + '.fa-fit-progress{height:3px;border-radius:2px;background:rgba(255,255,255,.07);overflow:hidden;margin:2px 0 8px}'
        + '.fa-fit-progress i{display:block;height:100%;background:linear-gradient(90deg,#06cfbe,#34d399);border-radius:2px;transition:width .3s ease}'
        + '@keyframes fa-fit-shimmer{0%{background-position:-200px 0}100%{background-position:200px 0}}'
        + '.fa-fit-skel{background:linear-gradient(90deg,rgba(255,255,255,.05) 25%,rgba(255,255,255,.11) 37%,rgba(255,255,255,.05) 63%);background-size:400px 100%;animation:fa-fit-shimmer 1.3s ease infinite;border-radius:4px}'
        + '.fa-fit-skel-row{display:flex;align-items:center;gap:9px;padding:6px 4px;border-bottom:1px solid rgba(255,255,255,.04)}'
        + '.fa-fit-skel-cover{width:64px;height:30px;border-radius:4px;flex-shrink:0}'
        + '.fa-fp-av{width:22px;height:22px;border-radius:5px;object-fit:cover;flex-shrink:0;background:rgba(255,255,255,.06)}'
        + '.fa-fp-av-letter{display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:#0b141a;background:linear-gradient(135deg,#06cfbe,#34d399)}'
        + '.fa-fp-badge{flex-shrink:0;font-size:9px;color:#34d399;background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.25);border-radius:8px;padding:0 6px;line-height:15px;font-variant-numeric:tabular-nums}'
        + '.fa-fp-badge-priv{color:#f59e0b;background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.25)}'
        // 好友下拉浮窗——fixed 脱离文档流（不再顶出面板纵向滚动条），壳内仅列表一处滚动
        + '.fa-fp-pop{position:fixed;z-index:100002;background:rgba(13,20,32,.97);border:1px solid rgba(6,207,190,.35);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.4);backdrop-filter:blur(10px);overflow:hidden}'
        + '.fa-fp-shell{display:flex;flex-direction:column;max-height:min(440px,calc(100vh - 96px))}'
        + '.fa-fp-head{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.06);flex-shrink:0}'
        + '.fa-fp-title{font-size:11px;font-weight:700;color:#c6d4df;white-space:nowrap}'
        + '.fa-fp-head-count{font-size:10px;color:#06cfbe;background:rgba(6,207,190,.12);padding:1px 7px;border-radius:10px;font-weight:700;white-space:nowrap}'
        + '.fa-fp-x{flex-shrink:0;width:26px;height:26px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#8097a8;cursor:pointer;font-size:14px;line-height:1;padding:0}'
        + '.fa-fp-x:hover{color:#ff6b6b;border-color:rgba(255,107,107,.4)}'
        + '.fa-fp-searchrow{display:flex;align-items:center;gap:6px;padding:8px 10px 6px;flex-shrink:0}'
        + '.fa-fp-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 6px 6px;scrollbar-width:thin;scrollbar-color:rgba(6,207,190,.35) transparent}'
        + '.fa-fp-list::-webkit-scrollbar{width:6px}'
        + '.fa-fp-list::-webkit-scrollbar-thumb{background:rgba(6,207,190,.3);border-radius:3px}'
        + '.fa-fp-foot{flex-shrink:0;margin-top:0;padding:6px 10px 8px}'
        + '.fa-fp-pager{display:flex;align-items:center;gap:6px;margin-right:auto}'
        + '.fa-fp-pager button{width:22px;height:22px;border-radius:5px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#c6d4df;cursor:pointer;font-size:12px;line-height:1;padding:0}'
        + '.fa-fp-pager button:disabled{opacity:.35;cursor:default}'
        + '.fa-fp-pager button:not(:disabled):hover{border-color:rgba(6,207,190,.5);color:#06cfbe}'
        + '.fa-fp-pager-num{font-size:10px;color:#8097a8;font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '.fa-fp-pager-total{font-size:10px;color:#5f7183;white-space:nowrap}'
        // DLC 拥有状态标记与按钮激活态
        + '.fa-btn-green.active{box-shadow:0 0 0 2px rgba(6,207,190,.4)}'
        + '.fa-dlc-owned-mark{display:inline-flex;align-items:center;gap:2px}'
        // 愿望单加载进度——成员头像旋转光圈特效
        + '@keyframes fa-wl-ring-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'
        + '@keyframes fa-wl-dot-pulse{0%,80%,100%{opacity:.3;transform:scale(.7)}40%{opacity:1;transform:scale(1.3)}}'
        + '.fa-wl-loading-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:50px 20px;gap:16px;color:#8097a8}'
        + '.fa-wl-loading-ring{position:relative;width:64px;height:64px;border-radius:50%;padding:3px;background:conic-gradient(from 0deg,transparent 0%,#06cfbe 30%,#54a0ff 60%,transparent 90%);animation:fa-wl-ring-spin 1.2s linear infinite;flex-shrink:0}'
        + '.fa-wl-loading-ring-inner{width:100%;height:100%;border-radius:50%;background:#0e1824;display:flex;align-items:center;justify-content:center;overflow:hidden}'
        + '.fa-wl-loading-avatar-img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}'
        + '.fa-wl-loading-name{font-size:15px;font-weight:600;color:#c6d4df;text-align:center;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-wl-loading-progress{font-size:12px;color:#8097a8;text-align:center;line-height:1.6}'
        + '.fa-wl-loading-dots{display:inline-flex;gap:3px;margin-left:4px;vertical-align:middle}'
        + '.fa-wl-loading-dots span{width:4px;height:4px;border-radius:50%;background:#06cfbe;animation:fa-wl-dot-pulse 1.4s ease-in-out infinite}'
        + '.fa-toast{position:fixed;bottom:50px;left:50%;transform:translateX(-50%) translateY(20px);background:rgba(15,23,42,0.95);color:#fff;border:1px solid rgba(6,207,190,0.5);padding:10px 24px;border-radius:20px;font-size:13px;font-weight:500;box-shadow:0 4px 16px rgba(0,0,0,0.3);z-index:999999;opacity:0;pointer-events:none;transition:opacity 0.3s,transform 0.3s}'
        + '.fa-toast.fa-toast-show{opacity:1;transform:translateX(-50%) translateY(0)}'
        + '.fa-toast.fa-toast-success{border-color:#2ed573}'
        + '.fa-toast.fa-toast-error{border-color:#ff6b6b}'
        + '.fa-toast.fa-toast-warning{border-color:#f59e0b}'
        + '.fa-toast.fa-toast-info{border-color:#54a0ff}'
        + '.fa-wl-loading-dots span:nth-child(2){animation-delay:.2s}'
        + '.fa-wl-loading-dots span:nth-child(3){animation-delay:.4s}'
        // 购买动态成员筛选下拉框样式（v1.75：修复"购买者"文本竖排换行——flex-shrink:0 + white-space:nowrap）
        + '.fa-act-filter{display:flex;align-items:center;gap:4px;flex-shrink:0;white-space:nowrap}'
        + '.fa-act-filter select{background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.1);color:#c6d4df;padding:4px 8px;border-radius:4px;font-size:11px;cursor:pointer;outline:none;max-width:140px;flex-shrink:0}'
        + '.fa-act-filter select:hover{border-color:rgba(6,207,190,.4)}'
        + '.fa-act-filter select:focus{border-color:#06cfbe60}'
        // 独占筛选按钮（购买者下拉右侧，仅选中特定购买人时渲染）
        // active 态用主题青绿高亮；默认态与下拉框同底色保持视觉一致
        + '.fa-act-excl-btn{background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.1);color:#8097a8;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:600;cursor:pointer;outline:none;flex-shrink:0;line-height:1.4;transition:color .15s,border-color .15s,background .15s}'
        + '.fa-act-excl-btn:hover{border-color:rgba(6,207,190,.5);color:#c6d4df}'
        + '.fa-act-excl-btn.active{background:rgba(6,207,190,.18);border-color:rgba(6,207,190,.6);color:#06cfbe}'
        // 全局游戏搜索框 + 下拉结果浮层 + 游戏详情浮窗
        + '.fa-global-search{flex:0 0 200px;position:relative;display:flex;align-items:center;gap:4px;height:28px;padding:0 6px 0 8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:6px;color:#c7d5e0;transition:border-color .15s,background .15s,box-shadow .15s;min-width:120px;max-width:240px}'
        + '.fa-global-search:hover{background:rgba(255,255,255,.09)}'
        + '.fa-global-search:focus-within{border-color:rgba(6,207,190,.55);background:rgba(255,255,255,.1);box-shadow:0 0 0 1px rgba(6,207,190,.25)}'
        + '.fa-global-search-icon{display:inline-flex;align-items:center;color:#8097a8;flex-shrink:0}'
        + '.fa-global-search-icon svg{width:12px;height:12px}'
        + '.fa-global-search input{flex:1 1 auto;min-width:0;border:none;background:transparent;color:#fff;font-size:11.5px;line-height:1;outline:none;padding:0;height:100%}'
        + '.fa-global-search input::placeholder{color:#6b7c8c;font-size:11px}'
        + '.fa-global-search-clear{flex:0 0 auto;display:none;align-items:center;justify-content:center;width:16px;height:16px;padding:0;border:none;border-radius:4px;background:rgba(255,255,255,.1);color:#c7d5e0;cursor:pointer;transition:background .15s,color .15s}'
        + '.fa-global-search-clear:hover{background:rgba(255,255,255,.2);color:#fff}'
        + '.fa-global-search-clear svg{width:9px;height:9px}'
        + '.fa-global-search.has-text .fa-global-search-clear{display:inline-flex}'
        + '.fa-global-search-pop{position:absolute;top:calc(100% + 6px);right:0;left:auto;min-width:300px;max-width:400px;max-height:calc(80vh - 80px);overflow-y:auto;background:rgba(15,23,42,.98);border:1px solid rgba(6,207,190,.35);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.7),0 0 0 1px rgba(0,0,0,.3);z-index:1000001;padding:4px 0;backdrop-filter:blur(12px);display:block;opacity:0;transform:translateY(-6px) scale(.98);visibility:hidden;transition:opacity .16s ease,transform .16s ease,visibility 0s linear .16s;transform-origin:top right}'
        + '.fa-global-search-pop::-webkit-scrollbar{width:6px}'
        + '.fa-global-search-pop::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:3px}'
        + '.fa-global-search-pop.show{opacity:1;transform:translateY(0) scale(1);visibility:visible;transition:opacity .16s ease,transform .16s ease,visibility 0s}'
        + '.fa-gs-header{padding:8px 12px 5px;font-size:10px;font-weight:700;color:#6e7681;text-transform:uppercase;letter-spacing:.05em;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.04)}'
        + '.fa-gs-header-count{background:rgba(6,207,190,.12);color:#06cfbe;font-weight:700;text-transform:none;letter-spacing:0;padding:1px 7px;border-radius:10px;font-size:10px}'
        + '.fa-gs-item{display:flex;align-items:center;gap:10px;padding:7px 12px;cursor:pointer;color:#c7d5e0;font-size:12px;transition:background .12s,color .12s;border-left:2px solid transparent}'
        + '.fa-gs-item:hover,.fa-gs-item.focus{background:rgba(6,207,190,.12);color:#fff;border-left-color:rgba(6,207,190,.6)}'
        + '.fa-gs-item-thumb{width:48px;height:18px;flex-shrink:0;background:rgba(255,255,255,.04);border-radius:3px;overflow:hidden;display:flex;align-items:center;justify-content:center;transition:transform .15s ease}'
        + '.fa-gs-item:hover .fa-gs-item-thumb,.fa-gs-item.focus .fa-gs-item-thumb{transform:scale(1.08)}'
        + '.fa-gs-item-thumb img{width:100%;height:100%;object-fit:cover}'
        + '.fa-gs-item-body{flex:1 1 auto;min-width:0}'
        + '.fa-gs-item-name{font-size:12px;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '.fa-gs-item.focus .fa-gs-item-name{color:#fff}'
        + '.fa-gs-item-name mark{background:rgba(6,207,190,.35);color:#fff;padding:0 1px;border-radius:2px}'
        + '.fa-gs-item-sub{font-size:10px;color:#8a9ba8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}'
        + '.fa-gs-item-right{display:flex;align-items:center;gap:4px;flex-shrink:0}'
        + '.fa-gs-item-type{flex-shrink:0;font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px;text-transform:uppercase;letter-spacing:.04em}'
        + '.fa-gs-item-type.family{background:rgba(6,207,190,.15);color:#06cfbe}'
        + '.fa-gs-item-type.wishlist{background:rgba(245,158,11,.15);color:#f59e0b}'
        + '.fa-gs-item-shared{background:rgba(168,85,247,.15);color:#c4b5fd;font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px;white-space:nowrap}'
        + '.fa-gs-item-ext{display:inline-flex;align-items:center;color:#6e7681}'
        + '.fa-gs-item-ext svg{width:10px;height:10px}'
        + '.fa-gs-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px 20px;gap:10px;color:#6e7681;font-size:12px}'
        + '.fa-gs-empty-icon svg{width:28px;height:28px;opacity:.4}'
        + '.fa-gs-footer{display:flex;justify-content:space-between;padding:6px 12px;border-top:1px solid rgba(255,255,255,.04);font-size:10px;color:#6e7681}'
        + '.fa-gs-footer-hint{display:inline-flex;align-items:center;gap:3px}'
        + '.fa-gs-footer-hint kbd{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:3px;padding:0 4px;font-size:9px;font-family:monospace;color:#c7d5e0}'
        // 游戏详情浮窗
        + '.fa-detail-overlay{position:absolute;inset:0;background:rgba(0,0,0,.5);z-index:1000002;border-radius:inherit;opacity:0;visibility:hidden;transition:opacity .16s ease,visibility 0s linear .16s}'
        + '.fa-detail-overlay.show{opacity:1;visibility:visible;transition:opacity .16s ease,visibility 0s}'
        + '.fa-detail-pop{position:absolute;top:50%;left:50%;transform:translate(-50%,-48%) scale(.96);width:calc(100% - 48px);max-width:560px;max-height:calc(85vh - 60px);background:linear-gradient(160deg,rgba(23,33,45,.99),rgba(15,23,42,.99));border:1px solid rgba(6,207,190,.25);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.3);z-index:1000003;overflow:hidden;display:flex;flex-direction:column;opacity:0;visibility:hidden;transition:opacity .2s ease,transform .2s ease,visibility 0s linear .2s}'
        + '.fa-detail-pop.show{opacity:1;visibility:visible;transform:translate(-50%,-50%) scale(1);transition:opacity .2s ease,transform .2s ease,visibility 0s}'
        + '.fa-detail-close{position:absolute;top:10px;right:10px;z-index:5;width:30px;height:30px;border-radius:50%;border:none;background:rgba(0,0,0,.4);color:#c7d5e0;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .16s,color .16s}'
        + '.fa-detail-close:hover{background:rgba(244,67,54,.5);color:#fff}'
        + '.fa-detail-close svg{width:16px;height:16px}'
        + '.fa-detail-scroll{overflow-y:auto;overflow-x:hidden}'
        + '.fa-detail-scroll::-webkit-scrollbar{width:6px}'
        + '.fa-detail-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:3px}'
        + '.fa-detail-hero{position:relative;width:100%;aspect-ratio:231/87;overflow:hidden;background:#1a2332}'
        + '.fa-detail-hero img{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-detail-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(15,23,42,.95))}'
        + '.fa-detail-body{padding:0 18px 18px}'
        + '.fa-detail-name{font-size:18px;font-weight:700;color:#e2e8f0;margin:-20px 0 4px;position:relative;z-index:1;text-shadow:0 2px 8px rgba(0,0,0,.8)}'
        + '.fa-detail-desc{font-size:12px;color:#8b949e;line-height:1.6;margin:10px 0}'
        + '.fa-detail-meta{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:11px;margin:10px 0}'
        + '.fa-detail-meta dt{color:#6e7681;font-weight:600}'
        + '.fa-detail-meta dd{color:#c7d5e0;margin:0}'
        + '.fa-detail-tags{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0}'
        + '.fa-detail-tag{font-size:10px;padding:2px 8px;border-radius:4px;background:rgba(6,207,190,.1);color:#06cfbe;border:1px solid rgba(6,207,190,.15)}'
        + '.fa-detail-price-val{font-size:16px;font-weight:700;color:#4ade80}'
        + '.fa-detail-price-discount{font-size:12px;color:#fbbf24}'
        + '.fa-detail-price-free{font-size:16px;font-weight:700;color:#4ade80}'
        + '.fa-detail-shots{display:flex;gap:6px;overflow-x:auto;margin:10px 0;padding-bottom:4px}'
        + '.fa-detail-shots::-webkit-scrollbar{height:4px}'
        + '.fa-detail-shots::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:2px}'
        + '.fa-detail-shot{flex-shrink:0;width:200px;height:113px;border-radius:6px;overflow:hidden;background:#1a2332}'
        + '.fa-detail-shot img{width:100%;height:100%;object-fit:cover;display:block}'
        + '.fa-detail-actions{display:flex;gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.06)}'
        + '.fa-detail-btn{display:inline-flex;align-items:center;gap:5px;padding:8px 16px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;border:none;transition:all .16s;text-decoration:none}'
        + '.fa-detail-btn-primary{background:linear-gradient(135deg,#06cfbe,#0e9e8e);color:#fff}'
        + '.fa-detail-btn-primary:hover{filter:brightness(1.1)}'
        + '.fa-detail-btn-secondary{background:rgba(255,255,255,.08);color:#c7d5e0}'
        + '.fa-detail-btn-secondary:hover{background:rgba(255,255,255,.14)}'
        + '.fa-detail-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:200px;gap:12px;color:#6e7681;font-size:12px}'
        + '.fa-detail-error{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:200px;gap:8px;color:#f87171;font-size:12px}'
        + '.fa-detail-metacritic{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 8px;border-radius:4px;font-weight:700}'
        // 商店标记开关 toggle 样式
        + '.fa-toggle-switch{display:inline-flex;align-items:center;gap:5px;cursor:pointer;user-select:none;flex-shrink:0}'
        + '.fa-toggle-switch input{display:none}'
        + '.fa-toggle-slider{position:relative;width:32px;height:18px;background:rgba(255,255,255,.12);border-radius:10px;transition:background .2s;flex-shrink:0}'
        + '.fa-toggle-slider::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;background:#8097a8;border-radius:50%;transition:transform .2s,background .2s}'
        + '.fa-toggle-switch input:checked+.fa-toggle-slider{background:rgba(6,207,190,.35)}'
        + '.fa-toggle-switch input:checked+.fa-toggle-slider::after{transform:translateX(14px);background:#06cfbe}'
        + '.fa-toggle-label{font-size:11px;color:#8097a8;white-space:nowrap;transition:color .2s}'
        + '.fa-toggle-switch input:checked~.fa-toggle-label{color:#06cfbe}'
        // 家庭游玩时长 Top 20 遮罩
        + '.fa-pt-overlay{position:absolute;inset:0;z-index:1000010;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.58);backdrop-filter:blur(2px);border-radius:14px}'
        + '.fa-pt-overlay.is-open{display:flex}'
        + '.fa-pt-win{width:min(820px,calc(100% - 28px));max-height:calc(100% - 28px);display:flex;flex-direction:column;background:linear-gradient(180deg,#1b2838 0%,#141b24 100%);border:1px solid rgba(251,191,36,.28);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.55);overflow:hidden}'
        + '.fa-pt-bar{display:flex;align-items:center;gap:8px;padding:12px 14px;background:linear-gradient(135deg,rgba(251,191,36,.12),rgba(6,207,190,.06));border-bottom:1px solid rgba(255,255,255,.06);flex-shrink:0}'
        + '.fa-pt-titlewrap{min-width:0;flex:1}'
        + '.fa-pt-title{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:#f8fafc}'
        + '.fa-pt-title svg{color:#fbbf24;flex-shrink:0}'
        + '.fa-pt-sub{margin-top:2px;font-size:11px;color:#8097a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '.fa-pt-status{font-size:11px;color:#94a3b8;flex-shrink:0;font-variant-numeric:tabular-nums}'
        + '.fa-pt-tool{flex-shrink:0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#c7d5e0;border-radius:7px;padding:4px 8px;font-size:11px;cursor:pointer}'
        + '.fa-pt-tool:hover{border-color:rgba(6,207,190,.45);color:#06cfbe}'
        + '.fa-pt-x{width:28px;height:28px;flex-shrink:0;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#8097a8;cursor:pointer;font-size:18px;line-height:1}'
        + '.fa-pt-x:hover{background:rgba(255,100,100,.2);color:#ff6b6b}'
        + '.fa-pt-body{overflow:auto;padding:12px 14px 14px;min-height:120px}'
        + '.fa-pt-body::-webkit-scrollbar{width:8px}'
        + '.fa-pt-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:4px}'
        + '.fa-pt-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start}'
        + '.fa-pt-card{background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);border-radius:10px;overflow:hidden;min-width:0}'
        + '.fa-pt-card.is-me{border-color:rgba(6,207,190,.4);background:rgba(6,207,190,.05)}'
        + '.fa-pt-mhead{display:flex;align-items:center;gap:8px;padding:8px 10px 4px;cursor:pointer;user-select:none}'
        + '.fa-pt-mhead:hover{background:rgba(255,255,255,.03)}'
        + '.fa-pt-rank{width:18px;text-align:center;font-size:12px;font-weight:800;color:#fbbf24;flex-shrink:0;font-variant-numeric:tabular-nums}'
        + '.fa-pt-id{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}'
        + '.fa-pt-name{font-size:12px;font-weight:700;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pt-name em{margin-left:6px;font-style:normal;font-size:10px;font-weight:700;color:#06cfbe;background:rgba(6,207,190,.12);border-radius:4px;padding:0 5px}'
        + '.fa-pt-meta{font-size:10px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pt-hours{flex-shrink:0;font-size:12px;font-weight:700;color:#fbbf24;font-variant-numeric:tabular-nums}'
        + '.fa-pt-chev{flex-shrink:0;color:#64748b;font-size:12px;transition:transform .18s}'
        + '.fa-pt-card.is-open .fa-pt-chev{transform:rotate(180deg)}'
        + '.fa-pt-track{height:4px;margin:2px 10px 8px;background:rgba(255,255,255,.06);border-radius:3px;overflow:hidden}'
        + '.fa-pt-track>i{display:block;height:100%;border-radius:3px}'
        + '.fa-pt-games{display:none;padding:2px 8px 8px;border-top:1px dashed rgba(255,255,255,.08);max-height:320px;overflow:auto}'
        + '.fa-pt-card.is-open .fa-pt-games{display:block}'
        + '.fa-pt-games::-webkit-scrollbar{width:6px}'
        + '.fa-pt-games::-webkit-scrollbar-thumb{background:rgba(255,255,255,.14);border-radius:3px}'
        + '.fa-pt-game{display:grid;grid-template-columns:16px 18px minmax(0,1fr) 56px 68px;align-items:center;gap:6px;padding:3px 2px}'
        + '.fa-pt-game-rank{font-size:10px;color:#64748b;text-align:right;font-variant-numeric:tabular-nums}'
        + '.fa-pt-game-rank.is-top{color:#fbbf24;font-weight:700}'
        + '.fa-pt-game-icon{width:18px;height:18px;border-radius:3px;object-fit:cover;background:#1b2838}'
        + '.fa-pt-game-name{font-size:12px;color:#c7d5e0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.fa-pt-game-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.06);overflow:hidden}'
        + '.fa-pt-game-bar>i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,var(--fa-pt-accent,#06cfbe),#fbbf24)}'
        + '.fa-pt-game-hours{text-align:right;font-size:11px;font-weight:700;color:#fbbf24;font-variant-numeric:tabular-nums}'
        + '.fa-pt-empty{padding:16px 8px;text-align:center;color:#8097a8;font-size:12px}'
        + '@media (max-width:760px){.fa-pt-grid{grid-template-columns:minmax(0,1fr)}.fa-pt-sub{display:none}}';
    document.head.appendChild(st);
}

// ===================== 家庭愿望单 API =====================
// 参考 steam-wishlist-exporter-2.1.3 和 steam-game-library-viewer 的多源降级策略：
// 来源1（主）：愿望单页面 SSR 提取（valve-ssr-data 节点 renderContext.queryData，v2.17 适配改版）
// 来源2（补/降级）：IWishlistService/GetWishlist/v1（v2.17 替换已下线的 wishlistdata 分页）
// 合并策略：SSR 提供 date_added/priority + StoreItem 详情（首批），API 补充缺失条目，
//           名称/价格由 GetItems/appdetails 富集链后台补全

// ---- SSR 辅助函数 ----

// 从愿望单页面 HTML 中提取 React Query SSR queries 数组
// 参考 steam-game-library-viewer 的 wlExtractQueryDataFromText
// 修复（参考 SGLV 2.11.49，2026-07 愿望单改版）：新版 SSR 数据迁移到
// <script type="application/json" id="valve-ssr-data"> 节点的 renderContext.queryData
// （脱水 react-query 缓存，queries 含 WishlistSortedFiltered/StoreItem/LocalizedTagNames），
// 旧版内联 JSON.parse("...") 模式已从页面移除，原扫描器解析不到任何数据。
// 节点缺失时回退旧格式扫描（兼容未改版页面/缓存页）。
function faWlExtractQueryDataFromText(text) {
    try {
        // 新版：valve-ssr-data 脚本节点
        var ssrMatch = text.match(/<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/);
        if (ssrMatch) {
            var ssr = null;
            try { ssr = JSON.parse(ssrMatch[1]); } catch (e0) { console.warn('[FA-WL] valve-ssr-data JSON 解析失败:', e0); }
            // 首选 renderContext.queryData（实测结构：{mutations:[],queries:[...]}）
            if (ssr && ssr.renderContext && typeof ssr.renderContext.queryData === 'string') {
                var qd = null;
                try { qd = JSON.parse(ssr.renderContext.queryData); } catch (e1) {}
                if (qd && Array.isArray(qd.queries)) return qd.queries;
            }
            // 兜底：loaderData（路由级字符串数组）内嵌 queryData 时扫描
            if (Array.isArray(ssr && ssr.loaderData)) {
                for (var li = 0; li < ssr.loaderData.length; li++) {
                    var seg = ssr.loaderData[li];
                    if (typeof seg !== 'string' || seg.indexOf('queryData') === -1) continue;
                    try {
                        var segObj = JSON.parse(seg);
                        var qdStr = segObj && segObj.queryData;
                        if (typeof qdStr === 'string') {
                            var qd2 = JSON.parse(qdStr);
                            if (qd2 && Array.isArray(qd2.queries)) return qd2.queries;
                        }
                    } catch (e2) {}
                }
            }
            console.warn('[FA-WL] valve-ssr-data 已找到但未含 queries（愿望单可能为空或私密）');
        }
        // 旧版格式回退：内联 JSON.parse("...") 模式
        var idx = 0;
        while ((idx = text.indexOf('JSON.parse(', idx)) !== -1) {
            var start = text.indexOf('"', idx + 11);
            if (start === -1) { idx++; continue; }
            var i = start + 1, inEsc = false;
            while (i < text.length) {
                var c = text[i];
                if (inEsc) inEsc = false;
                else if (c === '\\') inEsc = true;
                else if (c === '"') break;
                i++;
            }
            var escaped = text.substring(start + 1, i).replace(/[\n\r]/g, '');
            var decoded = '';
            try { decoded = JSON.parse('"' + escaped + '"'); } catch (_) { idx = i + 1; continue; }
            if (typeof decoded === 'string' && decoded.indexOf('queryData') !== -1) {
                try {
                    var outer = JSON.parse(decoded);
                    if (outer && typeof outer.queryData === 'string') {
                        var qd3 = JSON.parse(outer.queryData);
                        if (qd3 && Array.isArray(qd3.queries)) return qd3.queries;
                    }
                } catch (_) {}
            }
            idx = i + 1;
        }
    } catch (e) { console.warn('[FA-WL] SSR extract failed:', e); }
    return null;
}

// 从 queries 数组提取愿望单条目 / StoreItem 缓存 / 标签名映射
function faWlExtractFromQueries(queries) {
    var entries = [];
    var tagNameMap = {};
    var storeItemCache = {};
    for (var qi = 0; qi < queries.length; qi++) {
        var query = queries[qi];
        if (!query || !query.state || !query.state.data) continue;
        var data = query.state.data;
        var qKey = query.queryKey || [];
        // 愿望单条目（含 appid/priority/date_added/category_ids）
        if (qKey[0] === 'WishlistSortedFiltered') {
            var payload = Array.isArray(data) ? { items: data } : data;
            if (payload && Array.isArray(payload.items)) {
                for (var ii = 0; ii < payload.items.length; ii++) entries.push(payload.items[ii]);
            }
        }
        // 标签名映射（tagid -> name）
        if (qKey[0] === 'LocalizedTagNames' && typeof data === 'object' && !Array.isArray(data)) {
            for (var tk in data) tagNameMap[tk] = data[tk];
        }
        // StoreItem 详情（按 appid 聚合各子查询）
        if (qKey.length >= 3 && qKey[0] === 'StoreItem') {
            var appId = parseInt(String(qKey[1]).replace(/^app_/, ''), 10);
            if (!appId || isNaN(appId)) continue;
            if (!storeItemCache[appId]) storeItemCache[appId] = { _appId: appId };
            storeItemCache[appId][qKey[2]] = data;
        }
    }
    // 去重（按 appid）
    var seen = {};
    var unique = [];
    for (var ei = 0; ei < entries.length; ei++) {
        var e = entries[ei];
        if (e && e.appid && !seen[e.appid]) { seen[e.appid] = true; unique.push(e); }
    }
    return { entries: unique, storeItemCache: storeItemCache, tagNameMap: tagNameMap };
}

// 统一的条目完整度判定：名称非占位 +（免费或有价格）+ 有标签（v1.52 抽取为公共函数）
function faWlMetaJudgeDone(entry) {
    var nameOk = !!(entry.name && entry.name !== ('App ' + entry.appid));
    // 已确认未发售（isComingSoon）的游戏可以合法无价格，视为价格已知，
    // 否则未发售无价格游戏永远 _metaDone=false，每次打开面板都会重复补全
    var priceOk = entry.isFree === true || (Number(entry.finalPrice) > 0) || entry.isComingSoon === true;
    var tagsOk = Array.isArray(entry.tags) && entry.tags.length > 0;
    entry._metaDone = nameOk && priceOk && tagsOk;
}

// 将 StoreItem 缓存数据应用到条目（补全名称/价格/标签/类型）
function faWlApplyStoreItem(entry, storeData, tagNameMap) {
    if (!entry || !storeData) return;
    var di = storeData.default_info;
    if (di) {
        if (di.name && (!entry.name || entry.name === ('App ' + entry.appid))) entry.name = String(di.name);
        if (typeof di.type === 'number') {
            var typeMap = { 0: 'game', 1: 'dlc', 2: 'software', 3: 'video', 4: 'series', 6: 'music', 7: 'tool', 8: 'video_series' };
            entry.type = typeMap[di.type] || 'other';
        } else if (di.type) {
            entry.type = String(di.type).toLowerCase();
        }
        if (di.is_free === true) entry.isFree = true;
        var bpo = di.best_purchase_option;
        if (bpo) {
            var finalCents = Number(bpo.final_price_in_cents) || 0;
            var originalCents = Number(bpo.original_price_in_cents) || 0;
            entry.finalPrice = finalCents / 100;
            entry.originalPrice = (originalCents > 0 ? originalCents : finalCents) / 100;
            entry.discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
            // 有折扣但原价缺失/不合法时，由折扣价反推原价
            if (entry.discountPct > 0 && entry.discountPct < 100 && entry.originalPrice <= entry.finalPrice) {
                entry.originalPrice = entry.finalPrice / (1 - entry.discountPct / 100);
            }
            if (finalCents === 0 && entry.discountPct === 0) entry.isFree = true;
            // 修复（参考 1.0.8）：active_discounts 无 pct 字段但代表折扣事实，纳入 onSale，
            // 否则仅按 discountPct>0 统计会漏掉此类促销游戏
            entry.onSale = entry.discountPct > 0 || !!(bpo.active_discounts && bpo.active_discounts.length);
        }
    }
    // 修复（参考 1.0.8 buildItemFromStoreCache）：发售状态权威判定——
    // default_info.is_coming_soon 是权威字段（实测：未发售=true，已发售无此键），
    // 其次 include_release 的 is_coming_soon / steam_release_date 未来时间戳；
    // default_info 或 include_release 任一存在即代表发售状态已知（可回退 true→false，纠正旧缓存）
    var rel = storeData.include_release || null;
    var rdTs = rel ? (Number(rel.steam_release_date) || 0) : 0;
    var soon = (di && di.is_coming_soon === true) || (rel && rel.is_coming_soon === true);
    if (!soon && rdTs * 1000 > Date.now()) soon = true;
    if (di || rel) {
        entry.isComingSoon = !!soon;
        entry._releaseKnown = true;
        if (rdTs > 0) entry.releaseDate = new Date(rdTs * 1000).toISOString().slice(0, 10);
    }
    // top_tags -> 标签名列表
    var tt = storeData.top_tags;
    if (Array.isArray(tt) && tt.length > 0) {
        var tags = [];
        for (var ti = 0; ti < tt.length; ti++) {
            var t = tt[ti];
            if (!t) continue;
            if (t.name) tags.push(t.name);
            else if (t.tagid != null && tagNameMap[t.tagid]) tags.push(tagNameMap[t.tagid]);
        }
        if (tags.length > 0) entry.tags = tags.filter(Boolean).slice(0, 20);
    }
    // 修复：仅当名称/价格/标签均齐备时才标记完成。
    // SSR StoreItem 缓存可能只有部分子查询（如仅有 top_tags 而无 default_info），
    // 之前无条件标记 _metaDone 会导致后台 appdetails 补全被跳过，名称永远停留在占位符。
    faWlMetaJudgeDone(entry);
}

// 来源1：从愿望单页面 HTML 抓取 SSR 数据（主来源，最可靠）
function faWlFetchFromPage(steamid) {
    return new Promise(function(resolve) {
        var isProfileId = /^\d{17}$/.test(String(steamid));
        var url = isProfileId
            ? 'https://store.steampowered.com/wishlist/profiles/' + steamid + '/'
            : 'https://store.steampowered.com/wishlist/id/' + steamid + '/';
        GM_xmlhttpRequest({
            method: 'GET',
            url: url,
            timeout: 30000,
            onload: function(resp) {
                if (resp.status < 200 || resp.status >= 300 || !resp.responseText) {
                    console.warn('[FA-WL] 页面抓取失败: HTTP', resp.status);
                    resolve(null);
                    return;
                }
                var queries = faWlExtractQueryDataFromText(resp.responseText);
                if (!queries) {
                    console.warn('[FA-WL] 页面未找到 SSR queryData');
                    resolve(null);
                    return;
                }
                var data = faWlExtractFromQueries(queries);
                console.log('[FA-WL] SSR: ' + data.entries.length + ' 条目, ' + Object.keys(data.storeItemCache).length + ' 详情');
                if (data.entries.length === 0) { resolve(null); return; }
                resolve(data);
            },
            onerror: function() { console.warn('[FA-WL] 页面网络错误'); resolve(null); },
            ontimeout: function() { console.warn('[FA-WL] 页面请求超时'); resolve(null); }
        });
    });
}

// 统一 API 调用层 — 封装 GM_xmlhttpRequest 带重试机制（参考 steam-friend-manager requestSteamAPI）
function faGmFetchRetry(url, options) {
    options = options || {};
    var timeout = options.timeout || 20000;
    var maxRetries = options.retries || 2;
    var method = options.method || 'GET';
    return new Promise(function(resolve, reject) {
        var attempt = 0;
        function doRequest() {
            GM_xmlhttpRequest({
                method: method,
                url: url,
                timeout: timeout,
                onload: function(resp) {
                    // 429 限流 / 5xx 服务端错误视为可重试错误（原版本会直接交给业务层，
                    // 空响应被误判为"未加入家庭组"）
                    if (resp.status === 429 || resp.status >= 500) {
                        attempt++;
                        if (attempt <= maxRetries) {
                            console.warn('[FA] HTTP ' + resp.status + '，第 ' + attempt + ' 次重试:', url);
                            setTimeout(doRequest, attempt * 1500);
                            return;
                        }
                        reject(new Error('HTTP ' + resp.status));
                        return;
                    }
                    if (resp.status < 200 || resp.status >= 300) {
                        reject(new Error('HTTP ' + resp.status));
                        return;
                    }
                    try {
                        resolve(JSON.parse(resp.responseText));
                    } catch (e) {
                        console.warn('[FA] JSON 解析失败:', url, e);
                        reject(new Error('JSON parse failed'));
                    }
                },
                onerror: function(err) {
                    attempt++;
                    if (attempt <= maxRetries) {
                        console.warn('[FA] 请求失败，第 ' + attempt + ' 次重试:', url);
                        setTimeout(doRequest, attempt * 1000);
                    } else {
                        reject(err);
                    }
                },
                ontimeout: function() {
                    attempt++;
                    if (attempt <= maxRetries) {
                        console.warn('[FA] 请求超时，第 ' + attempt + ' 次重试:', url);
                        setTimeout(doRequest, attempt * 1000);
                    } else {
                        reject(new Error('timeout'));
                    }
                }
            });
        }
        doRequest();
    });
}

// GM_xmlhttpRequest 的 Promise 封装（JSON），失败/超时/解析错误一律 resolve(null)
function faGmGetJson(reqUrl, timeoutMs) {
    return new Promise(function(resolve) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: reqUrl,
            timeout: timeoutMs || 20000,
            onload: function(resp) {
                if (resp.status < 200 || resp.status >= 300) { resolve(null); return; }
                try { resolve(JSON.parse(resp.responseText)); } catch (e) { resolve(null); }
            },
            onerror: function() { resolve(null); },
            ontimeout: function() { resolve(null); }
        });
    });
}

// ==================== 智能并发池（借鉴 steam-friend-manager 1.5.2 _concurrentPool） ====================
// 核心能力（与参考实现对齐）：
//   1) 滑动窗口并发：worker 概念简化为 active 计数闸门，任务完成即补位；
//   2) 429 自适应降速：任务抛出含 429/rate 的错误时并发度 ×0.7（下限 3，但不高于初始并发度）；
//   3) 指数退避重试：429 任务自动重试 2 次（延迟 1s / 2s，额外 +250ms 抖动余量）；
//   4) 幻影任务复查：补位前重新判断 nextIdx >= tasks.length，避免闸门唤醒后重复消费；
//   5) onProgress 回调 try/catch 包裹，业务回调异常不崩池。
// tasks: [() => Promise]；返回 Promise<Array>，元素为 {status:'fulfilled',value}|{status:'rejected',reason}
function faSmartPool(tasks, concurrency, onProgress) {
    return new Promise(function(resolve) {
        var n = tasks.length;
        if (!n) { resolve([]); return; }
        var results = new Array(n);
        var startCap = Math.max(1, concurrency || 3);
        var cap = Math.min(startCap, n);
        // v2.17b：429 降速下限 1（持续限流时最终降为串行止血；参考实现下限 3 是因其并发 20-30，
        // 本脚本单 appid 请求场景下 3 无法真正降速）
        var floorCap = 1;
        var nextIdx = 0, active = 0, completed = 0;
        var MAX_RETRY = 2;
        function finish(idx, res) {
            results[idx] = res;
            active--;
            completed++;
            if (onProgress) { try { onProgress(completed, n); } catch (e) {} }
            runNext();
            if (completed >= n) resolve(results);
        }
        function runTask(idx, attempt) {
            var p;
            try { p = tasks[idx](); } catch (e) { p = Promise.reject(e); }
            p.then(function(v) {
                finish(idx, { status: 'fulfilled', value: v });
            }).catch(function(err) {
                var msg = err && err.message ? String(err.message) : String(err || '');
                var isRate = msg.indexOf('429') !== -1 || /rate\s*limit/i.test(msg);
                if (isRate) {
                    // 自适应降并发 ×0.7（下限 floorCap），后续补位立即受限
                    cap = Math.max(floorCap, Math.floor(cap * 0.7));
                    if (attempt < MAX_RETRY) {
                        var delay = 1000 * Math.pow(2, attempt) + 250; // 1.25s / 2.25s
                        setTimeout(function() { runTask(idx, attempt + 1); }, delay);
                        return;
                    }
                }
                finish(idx, { status: 'rejected', reason: err });
            });
        }
        function runNext() {
            // 幻影任务复查：while 条件每次重新取 nextIdx，避免闸门唤醒后越界
            while (active < cap && nextIdx < n) {
                var idx = nextIdx++;
                active++;
                runTask(idx, 0);
            }
        }
        runNext();
    });
}
// faGmGetJson 的"严格版"——429/5xx 以 reject 抛出（供 faSmartPool 感知限流），
// 其余失败（404/超时/解析错误）仍 resolve(null) 不触发降速。重试交给池的退避机制，自身不重试。
function faGmGetJsonStrict(reqUrl, timeoutMs) {
    return new Promise(function(resolve, reject) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: reqUrl,
            timeout: timeoutMs || 20000,
            onload: function(resp) {
                if (resp.status === 429 || resp.status >= 500) {
                    reject(new Error('HTTP ' + resp.status));
                    return;
                }
                if (resp.status < 200 || resp.status >= 300) { resolve(null); return; }
                try { resolve(JSON.parse(resp.responseText)); } catch (e) { resolve(null); }
            },
            onerror: function() { resolve(null); },
            ontimeout: function() { resolve(null); }
        });
    });
}

// 来源2：IWishlistService/GetWishlist API（appid/priority/date_added 全量条目）
// 修复（参考 SGLV 2.11.49，2026-07 愿望单改版）：旧 store wishlistdata 分页接口已被
// Steam 下线（实测 302→商店首页 HTML，请求被 faGmGetJson 静默吞掉 resolve(null)），
// 替换为 IWishlistService/GetWishlist/v1——匿名可访问，单次返回全部条目。
// 仅含 appid/priority/date_added，名称/价格仍靠 SSR StoreItem + 后台富集补全。
// 注意：私密愿望单返回 200 + 空 items（无法区分"空愿望单"与"私密"，均按无数据处理）。
function faWlFetchFromApi(steamid) {
    return new Promise(function(resolve) {
        var out = [];
        var sid = String(steamid || '').trim();
        if (!sid) { resolve(out); return; }
        function proceed(sid64) {
            faGmGetJson('https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=' + sid64, 20000).then(function(data) {
                var arr = (data && data.response && Array.isArray(data.response.items)) ? data.response.items : [];
                arr.forEach(function(it) {
                    if (it && it.appid) {
                        out.push(faWlParseApiEntry(Number(it.appid), { priority: it.priority, date_added: it.date_added }));
                    }
                });
                console.log('[FA-WL] IWishlistService: ' + out.length + ' 条目');
                resolve(out);
            });
        }
        // vanity 自定义 URL → steamid64 解析（API 只接受 64 位 ID；从愿望单页 HTML 提取）
        if (!/^\d{17}$/.test(sid)) {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://store.steampowered.com/wishlist/id/' + encodeURIComponent(sid) + '/',
                timeout: 30000,
                onload: function(resp) {
                    var m = resp.responseText && (
                        resp.responseText.match(/"steamid"\s*:\s*"(\d{17})"/) ||
                        resp.responseText.match(/g_steamID\s*=\s*"(\d{17})"/)
                    );
                    if (m) proceed(m[1]);
                    else { console.warn('[FA-WL] 愿望单页未解析到 steamid64:', sid); resolve(out); }
                },
                onerror: function() { resolve(out); },
                ontimeout: function() { resolve(out); }
            });
            return;
        }
        proceed(sid);
    });
}

// 从 faWlFetchFromApi 抽出的单条解析（价格/折扣/发售状态权威判定，便于复用与测试）
function faWlParseApiEntry(appid, info) {
    var finalPrice = 0, originalPrice = 0, discountPct = 0, isFree = false, onSale = false;
    // 修复（参考 1.0.8）：旧格式只读 subs[0] 会漏掉折扣在非首个购买选项的游戏，改取折扣最大的 sub
    if (info.subs && info.subs.length > 0) {
        var sub = info.subs[0];
        for (var si = 0; si < info.subs.length; si++) {
            if ((Number(info.subs[si].discount_pct) || 0) > (Number(sub.discount_pct) || 0)) sub = info.subs[si];
        }
        finalPrice = (Number(sub.price) || 0) / 100;
        discountPct = Number(sub.discount_pct) || 0;
        originalPrice = (discountPct > 0 && discountPct < 100) ? finalPrice / (1 - discountPct / 100) : finalPrice;
        isFree = Number(sub.price) === 0;
    }
    // 新格式：best_purchase_option（单位：分）
    var bpo = info.best_purchase_option;
    if (bpo) {
        finalPrice = (Number(bpo.final_price_in_cents) || 0) / 100;
        originalPrice = (Number(bpo.original_price_in_cents) || 0) / 100;
        if (originalPrice <= 0) originalPrice = finalPrice;
        discountPct = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
        if (discountPct > 0 && discountPct < 100 && originalPrice <= finalPrice) {
            originalPrice = finalPrice / (1 - discountPct / 100);
        }
        if (finalPrice === 0 && discountPct === 0) isFree = true;
        // 修复（参考 1.0.8）：active_discounts 无 pct 字段但代表折扣事实
        onSale = discountPct > 0 || !!(bpo.active_discounts && bpo.active_discounts.length);
    }
    if (!isFinite(finalPrice) || finalPrice < 0) finalPrice = 0;
    if (!isFinite(originalPrice) || originalPrice < 0) originalPrice = finalPrice;
    if (!isFinite(discountPct) || discountPct < 0 || discountPct > 100) discountPct = 0;
    if (discountPct > 0) onSale = true;
    // 修复（参考 1.0.8 applyApiInfoToItem）：发售状态多源权威判定——
    // is_coming_soon 字段 / release_date 未来时间戳 / release_string 未发售措辞
    //（即将推出/Coming Soon/TBA/Q3 等），且可回退 true→false（游戏已发售时纠正旧缓存）
    var rdTs = Number(info.release_date) || 0;
    var relStr = (typeof info.release_string === 'string') ? info.release_string : '';
    var soon = info.is_coming_soon === true;
    if (!soon && rdTs * 1000 > Date.now()) soon = true;
    if (!soon && relStr && /即将推出|即将宣布|coming soon|to be announced|\btba\b|\btbd\b|\bq[1-4]\b|summer|winter|spring|fall|autumn|^\s*\d{4}\s*$|年第[一二三四1-4]季度|[春夏秋冬]季/i.test(relStr)) soon = true;
    var relKnown = (typeof info.is_coming_soon !== 'undefined') || rdTs > 0 || soon;
    var entry = {
        appid: appid,
        name: (info.name && String(info.name).trim()) || ('App ' + appid),
        priority: Number(info.priority) || 0,
        addedDate: Number(info.date_added) || 0,
        finalPrice: finalPrice,
        originalPrice: originalPrice,
        discountPct: discountPct,
        onSale: onSale,
        isFree: !!info.is_free || isFree,
        isComingSoon: false,
        releaseDate: '',
        _releaseKnown: false,
        type: String(info.type || '').toLowerCase(),
        tags: (info.tags || []).map(function(t) {
            return typeof t === 'string' ? t : (t.name || '');
        }).filter(Boolean).slice(0, 20),
        _metaDone: false
    };
    if (relKnown) {
        entry.isComingSoon = !!soon;
        entry._releaseKnown = true;
        if (rdTs > 0) entry.releaseDate = new Date(rdTs * 1000).toISOString().slice(0, 10);
    }
    return entry;
}

// ===================== 用户主货币检测（v1.43） =====================
// 参考 Steam-Spending-History-Classifier 的主货币思路：
// 优先读取 g_rgWalletInfo.wallet_currency（Steam 钱包货币数字代码），
// 其次读取 application_config 的 country_code 推断，默认 CNY。
var faCurrency = { id: 'CNY', symbol: '¥', cc: 'cn' };
// Steam appdetails 返回的 currency 代码→符号映射
// SGLVAppDetail.loadDetail 用 cc=cn 请求,但 Steam 可能对登录用户忽略 cc= 参数,
// 返回用户实际所在地区的价格(如 INR),需根据 currency 字段选择正确符号
function faCurrencySymbol(code) {
    var map = {
        'CNY':'¥','USD':'$','EUR':'€','GBP':'£','JPY':'¥','KRW':'₩',
        'INR':'₹','RUB':'₽','BRL':'R$','TRY':'₺','AUD':'A$','CAD':'C$',
        'HKD':'HK$','TWD':'NT$','SGD':'S$','THB':'฿','MYR':'RM','PHP':'₱',
        'IDR':'Rp','VND':'₫','MXN':'Mex$','ARS':'ARS$','CLP':'CLP$','COP':'COL$',
        'PEN':'S/','ZAR':'R','UAH':'₴','PLN':'zł','NOK':'kr','CHF':'CHF ',
        'NZD':'NZ$','SAR':'SR','AED':'AED ','ILS':'₪','KZT':'₸','QAR':'QR',
        'KWD':'KD','CRC':'₡','UYU':'$U'
    };
    return map[String(code || '').toUpperCase()] || '¥';
}
function faDetectUserCurrency() {
    // Steam ECurrencyCode → [货币代码, 符号, 国家代码]
    var codeMap = {
        1: ['USD', '$', 'us'], 2: ['GBP', '£', 'gb'], 3: ['EUR', '€', 'eu'], 4: ['CHF', 'CHF ', 'ch'],
        5: ['RUB', '₽', 'ru'], 6: ['PLN', 'zł', 'pl'], 7: ['BRL', 'R$', 'br'], 8: ['JPY', '¥', 'jp'],
        9: ['NOK', 'kr', 'no'], 10: ['IDR', 'Rp', 'id'], 11: ['MYR', 'RM', 'my'], 12: ['PHP', '₱', 'ph'],
        13: ['SGD', 'S$', 'sg'], 14: ['THB', '฿', 'th'], 15: ['VND', '₫', 'vn'], 16: ['KRW', '₩', 'kr'],
        17: ['TRY', '₺', 'tr'], 18: ['UAH', '₴', 'ua'], 19: ['MXN', 'Mex$', 'mx'], 20: ['CAD', 'C$', 'ca'],
        21: ['AUD', 'A$', 'au'], 22: ['NZD', 'NZ$', 'nz'], 23: ['CNY', '¥', 'cn'], 24: ['INR', '₹', 'in'],
        25: ['CLP', 'CLP$', 'cl'], 26: ['PEN', 'S/', 'pe'], 27: ['COP', 'COL$', 'co'], 28: ['ZAR', 'R', 'za'],
        29: ['HKD', 'HK$', 'hk'], 30: ['TWD', 'NT$', 'tw'], 31: ['SAR', 'SR', 'sa'], 32: ['AED', 'AED ', 'ae'],
        34: ['ARS', 'ARS$', 'ar'], 35: ['ILS', '₪', 'il'], 37: ['KZT', '₸', 'kz'], 38: ['KWD', 'KD', 'kw'],
        39: ['QAR', 'QR', 'qa'], 40: ['CRC', '₡', 'cr'], 41: ['UYU', '$U', 'uy']
    };
    try {
        if (typeof g_rgWalletInfo !== 'undefined' && g_rgWalletInfo && g_rgWalletInfo.wallet_currency) {
            var hit = codeMap[Number(g_rgWalletInfo.wallet_currency)];
            if (hit) { faCurrency = { id: hit[0], symbol: hit[1], cc: hit[2] }; return; }
        }
    } catch (e) {}
    // 国家代码 → [货币代码, 符号]
    var ccMap = {
        cn: ['CNY', '¥'], hk: ['HKD', 'HK$'], tw: ['TWD', 'NT$'], jp: ['JPY', '¥'], kr: ['KRW', '₩'],
        us: ['USD', '$'], gb: ['GBP', '£'], uk: ['GBP', '£'], eu: ['EUR', '€'], de: ['EUR', '€'], fr: ['EUR', '€'],
        ru: ['RUB', '₽'], br: ['BRL', 'R$'], in: ['INR', '₹'], ca: ['CAD', 'C$'], au: ['AUD', 'A$'],
        nz: ['NZD', 'NZ$'], tr: ['TRY', '₺'], mx: ['MXN', 'Mex$'], ar: ['ARS', 'ARS$'], cl: ['CLP', 'CLP$'],
        th: ['THB', '฿'], sg: ['SGD', 'S$'], my: ['MYR', 'RM'], id: ['IDR', 'Rp'], ph: ['PHP', '₱'],
        vn: ['VND', '₫'], za: ['ZAR', 'R'], ua: ['UAH', '₴'], pl: ['PLN', 'zł'], no: ['NOK', 'kr'],
        ch: ['CHF', 'CHF '], sa: ['SAR', 'SR'], ae: ['AED', 'AED '], il: ['ILS', '₪'], co: ['COP', 'COL$'],
        pe: ['PEN', 'S/'], kz: ['KZT', '₸']
    };
    try {
        if (typeof application_config !== 'undefined' && application_config) {
            var cfg = JSON.parse(application_config.getAttribute('data-store_user_config') || '{}');
            var cc = String(cfg.country_code || '').toLowerCase();
            if (cc && ccMap[cc]) { faCurrency = { id: ccMap[cc][0], symbol: ccMap[cc][1], cc: cc }; }
        }
    } catch (e) {}
}

// ===================== 游戏中文名获取（参考 steam-friend-manager-1.1.2 fetchGameZhName） =====================
// 通过 store.steampowered.com/api/appdetails?l=schinese 获取简体中文名称，
// 带跨会话持久缓存（30天 TTL）和内存级防重复请求（pending Map），
// 供家庭库游戏列表、游玩动态、家庭愿望单等面板异步替换英文名。
var FA_GAME_NAME_KEY = 'faGameNameCache';
var FA_NAME_CACHE_TTL = 30 * 864e5; // 30天过期
var _faGameNameCache = null;
var _faGameNamePending = new Map();
// faGameNameCache 迁移 IDB(避免 GM_setValue 大对象全量序列化卡顿)
function faGameNameCacheLoad() {
    if (_faGameNameCache !== null) return _faGameNameCache;
    _faGameNameCache = {};
    // 优先从 IDB 读(快速 + 容量无限制)
    try {
        var idbVal = faIDB.get(FA_GAME_NAME_KEY, null);
        if (idbVal && typeof idbVal === 'object') {
            _faGameNameCache = idbVal;
            return _faGameNameCache;
        }
    } catch (e) {}
    // 兜底从 GM 读(旧版本),读后迁移到 IDB
    try {
        var raw = GM_getValue(FA_GAME_NAME_KEY);
        if (raw && typeof raw === 'object') {
            _faGameNameCache = raw;
            // 一次性迁移到 IDB
            try { faIDB.set(FA_GAME_NAME_KEY, _faGameNameCache); } catch (e) {}
        }
    } catch (e) {}
    return _faGameNameCache;
}
var _faGameNameSaveTimer = null, _faGameNameGmTimer = null;
function faGameNameGmBackup() {
    if (_faGameNameGmTimer) { clearTimeout(_faGameNameGmTimer); _faGameNameGmTimer = null; }
    try { GM_setValue(FA_GAME_NAME_KEY, _faGameNameCache || {}); } catch (e) {}
}
function faGameNameCacheSave() {
    if (_faGameNameSaveTimer) clearTimeout(_faGameNameSaveTimer);
    _faGameNameSaveTimer = setTimeout(function () {
        _faGameNameSaveTimer = null;
        try { faIDB.set(FA_GAME_NAME_KEY, _faGameNameCache || {}); } catch (e) {}
    }, 200);
    if (!_faGameNameGmTimer) _faGameNameGmTimer = setTimeout(faGameNameGmBackup, 10000);
}
window.addEventListener('pagehide', function () { if (_faGameNameSaveTimer) faGameNameGmBackup(); });
// 获取游戏中文名（异步，返回 Promise<string>，空字符串表示获取失败）
var _faNameFailCache = new Map(), _faNameQueue = [], _faNameActive = 0;
function _faNamePump() {
    while (_faNameActive < 4 && _faNameQueue.length) {
        var job = _faNameQueue.shift();
        _faNameActive++;
        job(function () { _faNameActive--; _faNamePump(); });
    }
}
function faFetchGameZhName(appid) {
    var id = String(appid);
    var cache = faGameNameCacheLoad();
    var cached = cache[id];
    if (cached && cached.name && Date.now() - (cached.ts || 0) < FA_NAME_CACHE_TTL) return Promise.resolve(cached.name);
    if (_faGameNamePending.has(id)) return _faGameNamePending.get(id);
    var failTs = _faNameFailCache.get(id);
    if (failTs && Date.now() - failTs < 300000) return Promise.resolve('');
    var p = new Promise(function (resolve) {
        _faNameQueue.push(function (next) {
            var settled = false;
            function finish(name) {
                if (settled) return;
                settled = true;
                _faGameNamePending.delete(id);
                if (name) { cache[id] = { name: name, ts: Date.now() }; _faNameFailCache.delete(id); faGameNameCacheSave(); }
                else _faNameFailCache.set(id, Date.now());
                next();
                resolve(name || '');
            }
            try {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'https://store.steampowered.com/api/appdetails?appids=' + id + '&l=schinese',
                    timeout: 10000,
                    onload: function (resp) {
                        var name = '';
                        try {
                            var json = JSON.parse(resp.responseText);
                            var d = json && json[id];
                            if (d && d.success && d.data && d.data.name) name = d.data.name;
                        } catch (e) { console.warn('[FA] 游戏名称解析失败:', id, e); }
                        finish(name);
                    },
                    onerror: function () { finish(''); },
                    ontimeout: function () { finish(''); }
                });
            } catch (e) { finish(''); }
        });
        _faNamePump();
    });
    _faGameNamePending.set(id, p);
    return p;
}
// 异步加载中文名并更新 DOM 元素（参考 steam-friend-manager loadGameZhName）
// el: 显示游戏名的元素；appid: 游戏ID；originalName: 当前显示的名称
function faLoadGameZhName(el, appid, originalName) {
    if (!el || !appid) return;
    faFetchGameZhName(appid).then(function(zhName) {
        if (zhName && zhName !== originalName) {
            el.textContent = zhName;
            el.title = zhName + ' (' + originalName + ')';
            // 修复：占位名称（App xxxxxx / 空）异步加载到真实中文名后，
            // 清除占位内联样式（灰色斜体 #64748b），让 .fa-wl-name 等类的正式样式生效。
            // 仅对占位名称精确匹配生效，不影响购买动态/游玩动态等已具备真实名称的元素。
            if (!originalName || originalName === ('App ' + appid)) {
                el.style.color = '';
                el.style.fontStyle = '';
                el.style.fontWeight = '';
            }
        }
    });
}

// 渲染后批量加载封面与中文名的统一入口
function faLoadCoversIn(root, mode) {
    if (!root) return;
    var attr = mode === 'hdAttr' ? 'data-fa-coverhd' : 'data-fa-cover';
    root.querySelectorAll('img[' + attr + ']').forEach(function (img) {
        var id = img.getAttribute(attr);
        var useHD = mode === 'hd' || mode === 'hdAttr' || (mode !== 'std' && img.classList.contains('fa-act-cover-cap'));
        if (useHD) faLoadCoverHD(img, id); else faLoadCover(img, id);
    });
}

function faLoadZhNamesIn(root, mode) {
    if (!root) return;
    var giMap = saves.familyGameList.GameInfo;
    root.querySelectorAll('a[data-fa-appid]').forEach(function (el) {
        var aid = el.getAttribute('data-fa-appid'), info = giMap[aid];
        if (mode === 'giOnly') { if (info && info.name) faLoadGameZhName(el, aid, info.name); return; }
        faLoadGameZhName(el, aid, mode === 'gi' ? (info ? (info.name || el.textContent) : el.textContent) : el.textContent);
    });
}

// ===================== 游戏封面图多 CDN fallback（参考 steam-friend-manager dashLoadCapsule） =====================
// 封面图 fallback 链（依次尝试，任一成功即停止）：
//   1. capsule_467x181.jpg  (cloudflare steam/apps) — 大横幅，最清晰
//   2. capsule_231x87.jpg   (cloudflare steam/apps) — 中等横幅
//   3. capsule_231x87.png   (cloudflare steam/apps) — PNG 版本
//   4. capsule_184x69.jpg   (cloudflare steam/apps) — 标准横幅，最通用
//   5. capsule_184x69.png   (cloudflare steam/apps) — PNG 版本
//   6. header.jpg           (cloudflare steam/apps) — 头图兜底
//   7. capsule_184x69.jpg   (akamai store_item_assets) — Akamai 兜底
//   8. header.jpg           (akamai store_item_assets) — Akamai 兜底
//   9. Steam API appdetails capsule_image / header_image
//  10. SVG placeholder（淡紫色 Steam 图标）
var _faCoverGood = new Map();   // appid → 已验证可用的封面 URL（跨标签页共享）
var _faCoverApiCache = new Map(); // appid → API 返回的 capsule_image URL
var _faCoverApiPending = new Map();
// ==================== 封面 URL 持久缓存（借鉴 steam-friend-manager 1.5.2 封面三级缓存） ====================
// 之前 _faCoverGood 仅内存级，每次刷新页面所有封面都要重走 CDN 探测链（大量 404 请求 + 白图闪烁）。
// 现在：IDB 主存（faIDB，fa_cover_ 前缀）+ GM_setValue 整体镜像（IDB 被清时兜底恢复），
// 写入 2s 防抖 + beforeunload 冲刷 + 首次加载封面时惰性恢复；LRU 上限 4000 条防无限膨胀。
var FA_COVER_GOOD_IDB_KEY = 'fa_cover_good_map';
var FA_COVER_GOOD_GM_KEY = 'faCoverGoodBkV1';
var FA_COVER_GOOD_MAX = 4000;
var _faCoverGoodTimer = null;
var _faCoverGoodDirty = false;
var _faCoverGoodRestored = false;
function faCoverGoodRestore() {
    if (_faCoverGoodRestored) return;
    _faCoverGoodRestored = true;
    var src = null;
    try { src = faIDB.get(FA_COVER_GOOD_IDB_KEY, null); } catch (e) {}
    if (!src || typeof src !== 'object') {
        // IDB 主存缺失（被清/首次启用）→ GM 镜像兜底恢复
        try {
            var gm = GM_getValue(FA_COVER_GOOD_GM_KEY);
            if (gm && typeof gm === 'object') src = gm;
        } catch (e2) {}
    }
    if (src && typeof src === 'object') {
        for (var k in src) {
            if (src[k] && typeof src[k] === 'string' && !_faCoverGood.has(k)) _faCoverGood.set(k, src[k]);
        }
        if (Object.keys(src).length > 0) console.log('[FA] 封面 URL 缓存恢复: ' + Object.keys(src).length + ' 条');
    }
}
function faCoverGoodFlush() {
    if (_faCoverGoodTimer) { clearTimeout(_faCoverGoodTimer); _faCoverGoodTimer = null; }
    if (!_faCoverGoodDirty) return;
    _faCoverGoodDirty = false;
    try {
        // LRU 裁剪：Map 迭代序即插入序，超出上限丢弃最旧条目
        if (_faCoverGood.size > FA_COVER_GOOD_MAX) {
            var oldest = Array.from(_faCoverGood.keys()).slice(0, _faCoverGood.size - FA_COVER_GOOD_MAX);
            oldest.forEach(function(k) { _faCoverGood.delete(k); });
        }
        var obj = {};
        _faCoverGood.forEach(function(url, k) { obj[k] = url; });
        faIDB.set(FA_COVER_GOOD_IDB_KEY, obj);
        try { GM_setValue(FA_COVER_GOOD_GM_KEY, obj); } catch (e2) {}
    } catch (e) { console.warn('[FA] 封面缓存落盘失败:', e); }
}
function faCoverGoodScheduleSave() {
    _faCoverGoodDirty = true;
    if (_faCoverGoodTimer) return;
    _faCoverGoodTimer = setTimeout(faCoverGoodFlush, 2000);
}
window.addEventListener('beforeunload', faCoverGoodFlush);
var FA_COVER_SVG = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">'
    + '<rect width="28" height="28" fill="#1b2838" rx="4"/>'
    + '<circle cx="14" cy="11" r="5" fill="none" stroke="#7c3aed" stroke-width="1.5"/>'
    + '<path d="M6 24c0-4 3.6-7 8-7s8 3 8 7" fill="none" stroke="#7c3aed" stroke-width="1.5"/>'
    + '</svg>'
);
// 根据名称生成唯一不变的背景色（基于字符串 hash → HSL 色相）
// 同名用户始终得到相同颜色；首字相同但全名不同的用户也能通过全名 hash 区分
function faNameAvatarColor(str) {
    var s = String(str || '?');
    var hash = 0;
    for (var i = 0; i < s.length; i++) {
        hash = s.charCodeAt(i) + ((hash << 5) - hash);
        hash = hash & hash; // 转 32 位整数
    }
    var hue = Math.abs(hash) % 360;
    return 'hsl(' + hue + ',55%,45%)';
}
// ==================== 家庭成员真实头像（可选 Web API Key + 持久缓存） ====================
// 背景：familyInfo.steamIdtoAvatar 来自 GetPlayerLinkDetails（access_token），
//      部分账号该接口不可用 → 成员头像全部退化成首字色块。
//      GetPlayerSummaries 用 Web API Key 稳定返回 avatar；
//      因此填过一次有效 Key 就拉一次头像，写进 GM 缓存 + saves，之后即使没 Key 也直接复用。
var FA_MEMBER_AVATAR_KEY = 'faMemberAvatarCache';
var _faMemberAvatarMem = null;
var _faMemberAvatarFetching = false;

function faMemberAvatarCacheLoad() {
    if (_faMemberAvatarMem) return _faMemberAvatarMem;
    var map = {};
    try {
        var c = GM_getValue(FA_MEMBER_AVATAR_KEY, null);
        if (c && typeof c === 'object') map = c;
    } catch (e) {}
    _faMemberAvatarMem = map;
    return map;
}
function faMemberAvatarCacheSave(map) {
    _faMemberAvatarMem = map || {};
    try { GM_setValue(FA_MEMBER_AVATAR_KEY, _faMemberAvatarMem); } catch (e) {}
}
// sid → 头像 URL（saves 优先，GM 缓存兜底）
function faAvatarUrlForSid(sid) {
    if (sid === undefined || sid === null || sid === '') return '';
    var s = String(sid);
    try {
        var fi = saves && saves.familyInfo;
        if (fi) {
            var ap = fi.steamIdtoAvatar || {};
            if (ap[s]) return ap[s];
            var members = fi.family_member || [];
            for (var i = 0; i < members.length; i++) {
                if (String(members[i].steamid) === s && members[i].avatar) return members[i].avatar;
            }
        }
    } catch (e) {}
    var cached = faMemberAvatarCacheLoad();
    return cached[s] || '';
}
function faApplyMemberAvatars(map) {
    if (!map || !saves || !saves.familyInfo) return;
    var fi = saves.familyInfo;
    fi.steamIdtoAvatar = fi.steamIdtoAvatar || {};
    var members = fi.family_member || [];
    Object.keys(map).forEach(function (sid) {
        var url = map[sid];
        if (!url) return;
        fi.steamIdtoAvatar[sid] = url;
        members.forEach(function (m) { if (String(m.steamid) === String(sid)) m.avatar = url; });
    });
}
// 面板打开时先把缓存并回 saves，首屏头像直接命中（不发请求）
function faHydrateMemberAvatars() {
    var cached = faMemberAvatarCacheLoad();
    if (!cached) return;
    faApplyMemberAvatars(cached);
}
// 配了 Key 才补抓缺失头像；成功后写缓存 + 就地替换 DOM（不整页重绘）
function faEnsureMemberAvatars(force) {
    if (_faMemberAvatarFetching) return Promise.resolve(false);
    var members = (saves && saves.familyInfo && Array.isArray(saves.familyInfo.family_member)) ? saves.familyInfo.family_member : [];
    if (!members.length) return Promise.resolve(false);
    var key = '';
    try { key = faFitLoadApiKey(); } catch (e) {}
    if (!key) return Promise.resolve(false);
    var missing = [];
    members.forEach(function (m) {
        var sid = String(m.steamid || '');
        if (sid && (force || !faAvatarUrlForSid(sid))) missing.push(sid);
    });
    if (!missing.length) return Promise.resolve(false);
    _faMemberAvatarFetching = true;
    var chunks = [];
    for (var i = 0; i < missing.length; i += 100) chunks.push(missing.slice(i, i + 100));
    return Promise.all(chunks.map(function (ch) {
        return faGmGetJson('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key='
            + encodeURIComponent(key) + '&steamids=' + ch.join(','), 20000);
    })).then(function (resps) {
        var map = faMemberAvatarCacheLoad();
        var found = 0;
        resps.forEach(function (r) {
            var players = (r && r.response && r.response.players) || [];
            players.forEach(function (p) {
                if (!p || !p.steamid) return;
                var url = p.avatarfull || p.avatarmedium || p.avatar || '';
                if (url) { map[String(p.steamid)] = url; found++; }
            });
        });
        if (found) {
            faMemberAvatarCacheSave(map);
            faApplyMemberAvatars(map);
            try { savestorage(); } catch (e) {}
            faPatchAvatarDom();
        }
        return found > 0;
    }).catch(function () { return false; }).then(function (r) {
        _faMemberAvatarFetching = false;
        return r;
    });
}
// 把首字占位就地补成真实头像（只处理带 data-fa-avatar-sid 且还没有 img 的节点）
function faPatchAvatarDom() {
    var nodes = document.querySelectorAll('[data-fa-avatar-sid]');
    nodes.forEach(function (el) {
        if (!el || el.querySelector('img')) return;
        var sid = el.getAttribute('data-fa-avatar-sid');
        var url = faAvatarUrlForSid(sid);
        if (!url) return;
        var img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;';
        img.onerror = function () { img.remove(); };
        el.style.position = 'relative';
        el.style.overflow = 'hidden';
        el.appendChild(img);
        el.removeAttribute('data-fa-avatar-sid');
    });
}

// 根据名称生成圆形头像 HTML（首字 + 唯一背景色）
// name: 成员名称  size: 直径 px  extra: 额外 style/属性  sid: 可选，传了就优先用真实头像（v2.36.2）
// faEsc 等 helper 提升到脚本顶层后，本函数可直接复用 faEsc()，无需再内联转义
function faNameAvatarHtml(name, size, extra, sid) {
    var s = String(name || '?');
    var ch = faEsc(s.charAt(0).toUpperCase());
    var bg = faNameAvatarColor(s);
    var fs = Math.max(9, Math.floor(size * 0.5));
    var ex = extra || '';
    var hasSid = !(sid === undefined || sid === null || sid === '');
    var sidAttr = hasSid ? ' data-fa-avatar-sid="' + faEscAttr(String(sid)) + '"' : '';
    var base = 'position:relative;display:inline-flex;align-items:center;justify-content:center;width:'
        + size + 'px;height:' + size + 'px;border-radius:50%;background:' + bg + ';color:#fff;font-size:'
        + fs + 'px;font-weight:700;flex-shrink:0;overflow:hidden;' + ex;
    var url = hasSid ? faAvatarUrlForSid(sid) : '';
    if (!url) return '<span class="fa-name-avatar"' + sidAttr + ' style="' + base + '">' + ch + '</span>';
    return '<span class="fa-name-avatar"' + sidAttr + ' style="' + base + '">' + ch
        + '<img src="' + faEscAttr(url) + '" alt="" loading="lazy" decoding="async"'
        + ' style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;"'
        + ' onerror="this.remove()"></span>';
}
function faFetchCoverFromApi(appid) {
    var id = String(appid);
    if (_faCoverApiCache.has(id)) return Promise.resolve(_faCoverApiCache.get(id));
    if (_faCoverApiPending.has(id)) return _faCoverApiPending.get(id);
    var p = new Promise(function(resolve) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://store.steampowered.com/api/appdetails?appids=' + id,
            timeout: 10000,
            onload: function(resp) {
                var url = '';
                try {
                    var json = JSON.parse(resp.responseText);
                    var d = json && json[id];
                    if (d && d.success && d.data) {
                        if (d.data.capsule_image) url = d.data.capsule_image;
                        else if (d.data.header_image) url = d.data.header_image;
                    }
                } catch (e) { console.warn('[FA] 封面图解析失败:', id, e); }
                _faCoverApiCache.set(id, url);
                _faCoverApiPending.delete(id);
                resolve(url);
            },
            onerror: function() { _faCoverApiPending.delete(id); resolve(''); },
            ontimeout: function() { _faCoverApiPending.delete(id); resolve(''); }
        });
    });
    _faCoverApiPending.set(id, p);
    return p;
}
// 封面图 CDN 路径列表（参考 steam-friend-manager DASH_CAPSULE_PATHS）
// 使用更通用的封面尺寸，解决大面积封面无法获取问题
var FA_COVER_CF = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
var FA_COVER_AKAMAI = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/';
// 小图标修复：补第四 CDN 源（部分新游戏仅在 shared.fastly store_item_assets 有封面资产，
// 对齐 FA_HD_CDNS 与 SGLV coverChainUrls 的四源结构）
var FA_COVER_FASTLY = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/';
var FA_COVER_PATHS = [
    'capsule_467x181.jpg',   // 大横幅封面（最清晰）
    'capsule_231x87.jpg',    // 中等横幅
    'capsule_231x87.png',    // PNG 版本
    'capsule_184x69.jpg',    // 标准横幅（最通用）
    'capsule_184x69.png',    // PNG 版本
    'header.jpg'             // 头图兜底
];
// 通用封面探测链执行器：依次尝试 CDN URL → Steam API → SVG 占位
function faRunCoverChain(img, id, chain, onGood) {
    var idx = 0;
    img.onload = function () {
        if (img.src && img.src.indexOf('data:image') !== 0) onGood();
    };
    function toPlaceholder() {
        img.onload = null; img.onerror = null;
        img.src = FA_COVER_SVG;
    }
    function tryNext() {
        if (idx >= chain.length) {
            faFetchCoverFromApi(id).then(function (url) {
                if (url) { img.onerror = toPlaceholder; img.src = url; } else toPlaceholder();
            }).catch(toPlaceholder);
            return;
        }
        img.onerror = function () { idx++; tryNext(); };
        img.src = chain[idx];
    }
    tryNext();
}

function faLoadCover(img, appid) {
    if (!img || !appid) return;
    var id = String(appid);
    faCoverGoodRestore();
    var chain = [];
    if (_faCoverGood.has(id)) chain.push(_faCoverGood.get(id));
    FA_COVER_PATHS.forEach(function (p) { chain.push(FA_COVER_CF + id + '/' + p); });
    chain.push(FA_COVER_AKAMAI + id + '/capsule_184x69.jpg');
    chain.push(FA_COVER_AKAMAI + id + '/header.jpg');
    chain.push(FA_COVER_FASTLY + id + '/capsule_184x69.jpg');
    chain.push(FA_COVER_FASTLY + id + '/header.jpg');
    faRunCoverChain(img, id, chain, function () {
        if (!_faCoverGood.has(id) || _faCoverGood.get(id) !== img.src) {
            _faCoverGood.set(id, img.src);
            faCoverGoodScheduleSave();
        }
    });
}
// 小图标修复：暴露到页面上下文——历史内联 onerror="faLoadCover(this,...)"（如家庭愿望单
// 缩略图 5682 行）在 TM 沙箱下运行于页面上下文，看不到脚本作用域函数，兜底从未生效（静默
// ReferenceError）；暴露后既有内联兜底真正接通（先例：window.faUpdateMenuBadge@1317）
window.faLoadCover = faLoadCover;

// ===================== 高清封面加载（参考 sglv-cover-fallback.lib.js 三级架构） =====================
// 设计目标：横版封面视图（购买动态封面页）与共享冷却卡片视图使用 capsule_616x353 高清胶囊，
//          替代 faLoadCover 的 capsule_467x181 首选，提升大尺寸卡片的显示清晰度。
// 三级缓存：L1 内存 good 缓存（同会话跨视图共享）→ L2 GM_setValue 持久化 LRU 缓存（跨会话，
//          命中后免 CDN 探测直接加载）→ 探测链（HD 文件 × 4 CDN → 标准文件 → API → SVG 占位）。
var FA_COVER_HD_FILE = 'capsule_616x353.jpg';
// HD 探测链 CDN 前缀（cloudflare/akamai 传统路径 + store_item_assets 双源，参考 SGLV lib）
var FA_HD_CDNS = [
    'https://cdn.cloudflare.steamstatic.com/steam/apps/',
    'https://cdn.akamai.steamstatic.com/steam/apps/',
    'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/',
    'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'
];
var FA_COVER_HD_KEY = 'faCoverHDGoodV1';
var FA_COVER_HD_MAX = 500;
var _faCoverGoodHD = new Map();
var _faHDPersisted = null;
var _faHDWriteTimer = null;
var _faHDDirty = false;
// L2 持久化缓存惰性加载（GM_getValue，预热 L1 内存缓存）
function faHDPersistLoad() {
    if (_faHDPersisted !== null) return _faHDPersisted;
    _faHDPersisted = {};
    try {
        var raw = GM_getValue(FA_COVER_HD_KEY);
        if (raw && typeof raw === 'object') _faHDPersisted = raw;
    } catch (e) {}
    for (var k in _faHDPersisted) {
        var ent = _faHDPersisted[k];
        if (ent && ent.url) _faCoverGoodHD.set(k, ent.url);
    }
    return _faHDPersisted;
}
// 写入持久化缓存（LRU 500 上限 + 50ms 防抖批量写，避免翻页时 GM_setValue 写风暴）
function faHDPersistSet(appid, url) {
    if (!appid || !url) return;
    var c = faHDPersistLoad();
    c[String(appid)] = { url: url, ts: Date.now() };
    var keys = Object.keys(c);
    if (keys.length > FA_COVER_HD_MAX) {
        keys.sort(function(a, b) { return (c[a].ts || 0) - (c[b].ts || 0); });
        while (keys.length > FA_COVER_HD_MAX) delete c[keys.shift()];
    }
    _faHDDirty = true;
    if (_faHDWriteTimer) return;
    _faHDWriteTimer = setTimeout(function() {
        _faHDWriteTimer = null;
        if (!_faHDDirty) return;
        _faHDDirty = false;
        try { GM_setValue(FA_COVER_HD_KEY, c); } catch (e) {}
    }, 50);
}
// HD 封面加载入口：img 初始 src 为 SVG 占位，命中缓存零探测直载；未命中走 HD 优先探测链
function faLoadCoverHD(img, appid) {
    if (!img || !appid) return;
    var id = String(appid);
    faHDPersistLoad();
    var cached = _faCoverGoodHD.get(id);
    if (cached) {
        img.onload = null;
        img.onerror = function () {
            _faCoverGoodHD.delete(id);
            delete faHDPersistLoad()[id];
            faLoadCoverHD(img, appid);
        };
        img.src = cached;
        return;
    }
    var chain = [];
    FA_HD_CDNS.forEach(function (cdn) { chain.push(cdn + id + '/' + FA_COVER_HD_FILE); });
    FA_COVER_PATHS.forEach(function (p) { chain.push(FA_COVER_CF + id + '/' + p); });
    chain.push(FA_COVER_AKAMAI + id + '/capsule_184x69.jpg');
    chain.push(FA_COVER_AKAMAI + id + '/header.jpg');
    faRunCoverChain(img, id, chain, function () {
        _faCoverGoodHD.set(id, img.src);
        faHDPersistSet(id, img.src);
    });
}

// ===================== 游玩小图标（参考 SGLV 游玩数据 Top 20 的 getGameIconUrl） =====================
// 问题: 游玩时长场景（成员游玩详情/最近游玩/最近贡献）此前用 faLoadCover 加载横版 capsule
//      (16:6) 塞进 32-36px 方形容器 + object-fit:cover，构图被裁切成中间一竖条，挤压变形。
// 方案: 改用 Steam 社区小图标（1:1 正方形，与方形容器天然匹配，即 SGLV Top 20 榜单的图标源）。
//      icon_hash 优先直出真实 URL（渲染即显示，无需 JS 后加载）；无 hash 用 SVG 占位 +
//      data-fa-cover 走既有 faLoadCover 渲染后管线兜底。
// 小图标修复(对齐 SGLV v2.11.44)：Steam 社区小图标 CDN 路径已迁移——新游戏(含未发售)的
//      社区图标不再发布到旧路径 cdn.{cloudflare,akamai}.steamstatic.com/steamcommunity/public/images/apps/
//      (实测 404，如 app 4292950)，仅存在于新路径 shared.{fastly,akamai}.steamstatic.com/community_assets/
//      images/apps/；且此类新游戏常无任何商店封面资产(capsule/header 全 404)，社区图标是唯一可用图，
//      旧代码"旧路径 + faLoadCover 封面链兜底"全链失败。实测新路径对老游戏同样可用(TF2/440 新旧均 200)
//      = 超集 → 新路径优先。faBindIconFallback 同步升级为完整回退链(见下方注释)。
// 社区图标 URL 链构建：新路径(超集) → 旧路径(老游戏；shared.* 不可达的网络兜底)
function faCommunityIconUrls(id, iconHash) {
    if (!iconHash) return [];
    return [
        'https://shared.fastly.steamstatic.com/community_assets/images/apps/' + id + '/' + iconHash + '.jpg',
        'https://shared.akamai.steamstatic.com/community_assets/images/apps/' + id + '/' + iconHash + '.jpg',
        'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/' + id + '/' + iconHash + '.jpg',
        'https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/' + id + '/' + iconHash + '.jpg'
    ];
}
function faGameIconImg(appid, size, radius) {
    var id = String(appid);
    var gi = (saves && saves.familyGameList && saves.familyGameList.GameInfo) ? saves.familyGameList.GameInfo[id] : null;
    var iconHash = (gi && gi.icon_hash) ? gi.icon_hash : '';
    var style = 'width:' + size + 'px;height:' + size + 'px;border-radius:' + (radius || 5) + 'px;flex-shrink:0;object-fit:cover;background:#1b2838;';
    if (iconHash) {
        // 主用 community_assets 新路径(超集)；data-fa-icon-hash 供 faBindIconFallback 重建完整链
        return '<img loading="lazy" data-fa-icon="' + id + '" data-fa-icon-hash="' + faEscAttr(iconHash) + '" src="' + faCommunityIconUrls(id, iconHash)[0] + '" style="' + style + '">';
    }
    return '<img data-fa-cover="' + id + '" loading="lazy" src="' + FA_COVER_SVG + '" style="' + style + '">';
}
// 社区图标成功 URL 内存缓存（appid → URL，对齐 faLoadCover 的 _faCoverGood 模式）
var _faIconGood = new Map();
// 社区图标加载失败兜底（v2.15 升级为完整回退链，对齐 SGLV _sglvIconFallback 三段式）：
//   ① 成功缓存 _faIconGood 命中 → 直载（缓存 URL 再失败时回落链式探测，无死循环）
//   ② 新路径 fastly/akamai → 旧路径 cloudflare/akamai 链式探测（从当前 src 的下一项继续，不重复请求）
//   ③ 全部失败 → faLoadCover 封面多 CDN 链 + API 兜底 + SVG 占位（faLoadCover 内置终点）
//   成功 onload 记录 _faIconGood，跨视图共享，避免重复试错
function faBindIconFallback(root) {
    function recordGood(id, img) {
        if (img.src && img.src.indexOf('data:image') !== 0) _faIconGood.set(id, img.src);
    }
    function bindOne(img) {
        var id = img.getAttribute('data-fa-icon');
        var hash = img.getAttribute('data-fa-icon-hash') || '';
        var chain = faCommunityIconUrls(id, hash);
        var cur = img.getAttribute('src') || '';
        var good = _faIconGood.get(id);
        function tryNext(i) {
            if (i >= chain.length) {
                // 社区图标全链失败 → 封面多 CDN 链兜底（faLoadCover 内部含 API 兜底与 SVG 占位终点）
                img.onload = null;
                img.onerror = null;
                faLoadCover(img, id);
                return;
            }
            img.onerror = function() { img.onerror = null; tryNext(i + 1); };
            img.onload = function() { img.onload = null; recordGood(id, img); };
            img.src = chain[i];
        }
        if (good && good === cur) {
            // 已在展示缓存 URL：仅布防（后续失败清缓存续走链，不把正常显示的图换走）
            img.onload = function() { img.onload = null; recordGood(id, img); };
            img.onerror = function() { img.onerror = null; _faIconGood.delete(id); bindOne(img); };
            return;
        }
        if (good) {
            // 缓存命中且当前 src 不同（新渲染 img 初始为新路径）→ 直载缓存 URL；
            // 缓存 URL 失败时清缓存重新进入本函数，落入下方链式探测，无死循环
            img.onload = function() { img.onload = null; recordGood(id, img); };
            img.onerror = function() { img.onerror = null; _faIconGood.delete(id); bindOne(img); };
            img.src = good;
            return;
        }
        // 无缓存：为当前 src（faGameIconImg 产出的新路径首项）布防——成功记录缓存，
        // 失败从链的下一项续走（不重复请求已失败项，也不抢先换源）
        var start = chain.indexOf(cur) + 1;
        img.onload = function() { img.onload = null; recordGood(id, img); };
        img.onerror = function() { img.onerror = null; tryNext(start); };
    }
    root.querySelectorAll('img[data-fa-icon]').forEach(function(img) { bindOne(img); });
}

// 家庭愿望单持久化缓存（GM_setValue），TTL 8小时。
// 参考 GM_Docs 最佳实践：GM_setValue/GM_getValue 可跨页面刷新持久化存储。
// 双层缓存架构：L1=window 级（wlCache，同页面秒级访问），L2=GM_setValue 级（跨刷新持久化）。
// 首次打开面板：L1 未命中 → 检查 L2 → L2 命中且未过期则直接渲染（后台静默刷新补全元数据）→ 否则全量抓取。
var FA_WL_DATA_KEY = 'faWishlistDataCache';
var FA_WL_DATA_TTL = 8 * 60 * 60 * 1000; // 8小时
function faWlDataLoad() {
    try {
        var raw = GM_getValue(FA_WL_DATA_KEY);
        if (raw && typeof raw === 'object' && raw.data && raw.updatedAt) {
            return raw;
        }
    } catch (e) {}
    return null;
}
function faWlDataSave(data, familyGroupId) {
    try {
        // 精简存储：仅保留 GameList（appid 数组）与 GameInfo 的必要字段，避免超出 GM 存储限制
        var slim = { GameList: data.GameList, GameInfo: {} };
        if (data.GameInfo) {
            for (var k in data.GameInfo) {
                var gi = data.GameInfo[k];
                if (!gi) continue;
                slim.GameInfo[k] = {
                    appid: gi.appid, name: gi.name, wishers: gi.wishers || [],
                    finalPrice: gi.finalPrice || 0, originalPrice: gi.originalPrice || 0,
                    discountPct: gi.discountPct || 0, onSale: !!gi.onSale, isFree: !!gi.isFree,
                    isComingSoon: !!gi.isComingSoon, releaseDate: gi.releaseDate || '',
                    _releaseKnown: !!gi._releaseKnown, type: gi.type || '', tags: gi.tags || [],
                    addedDate: gi.addedDate || 0, priority: gi.priority || 0,
                    inLibrary: !!gi.inLibrary, _metaDone: !!gi._metaDone
                };
            }
        }
        GM_setValue(FA_WL_DATA_KEY, { data: slim, updatedAt: Date.now(), gid: familyGroupId || '' });
    } catch (e) { console.warn('[FA] 愿望单持久化缓存写入失败:', e); }
    // 同步触发 Steam AI Agent 桥（2s 防抖）
    try { scheduleSaaFaBridge(); } catch (e) {}
}

// ==================== Steam AI Agent 缓存桥（saa-bridge）====================
// GM 存储按脚本沙箱隔离，别的脚本读不到；但同源 localStorage 共享。
// 这里把家庭愿望单镜像到 store 域 localStorage['__saa_bridge_fa__']，
// 供 Steam AI Agent 的 readPluginCache 工具只读消费（回答"我的家庭愿望单谁想要什么"）。
// 铁律：桥永远不能影响宿主——全程 try/catch 静默；
//  QuotaExceeded 或无数据时写 {v:1, updatedAt, wishlist:null}，
//  让 AI 能区分"桥在但无数据"与"桥不存在(FA 未装/未更新)"。
var SAA_FA_BRIDGE_KEY = '__saa_bridge_fa__';
var SAA_FA_BRIDGE_MAX_CHARS = 1.5 * 1024 * 1024; // 桥内体积上限，超出只带 GameList
var _saaFaBridgeTimer = null;

function scheduleSaaFaBridge() {
    if (_saaFaBridgeTimer) return;
    _saaFaBridgeTimer = setTimeout(function () {
        _saaFaBridgeTimer = null;
        try { writeSaaFaBridge(); } catch (e) { /* 桥失败静默 */ }
    }, 2000);
}

function writeSaaFaBridge() {
    try {
        var bridge = { v: 1, updatedAt: Date.now(), gid: null, wishlist: null };
        try {
            var raw = GM_getValue(FA_WL_DATA_KEY);
            if (raw && typeof raw === 'object' && raw.data) {
                bridge.gid = raw.gid || null;
                var wl = raw.data.GameList ? { GameList: raw.data.GameList, GameInfo: raw.data.GameInfo || {} } : null;
                if (wl && wl.GameList && wl.GameList.length) {
                    var full = JSON.stringify(Object.assign({}, bridge, { wishlist: wl }));
                    if (full.length <= SAA_FA_BRIDGE_MAX_CHARS) bridge.wishlist = wl;
                    else {
                        // 体积超限：只带 GameList，GameInfo 留空（AI 仍能列出家庭想要的 appid 清单）
                        bridge.wishlist = { GameList: wl.GameList, GameInfo: {}, truncated: true };
                    }
                }
            }
        } catch (e) { /* 读 GM 失败：保持 wishlist=null */ }

        var payload = JSON.stringify(bridge);
        try { window.localStorage.setItem(SAA_FA_BRIDGE_KEY, payload); }
        catch (e) {
            // QuotaExceeded：退化为最小包再试一次
            var minimal = { v: 1, updatedAt: Date.now(), gid: bridge.gid, wishlist: null };
            try { window.localStorage.setItem(SAA_FA_BRIDGE_KEY, JSON.stringify(minimal)); } catch (e2) {}
        }
    } catch (e) { /* 顶层兜底 */ }
}
// 启动补调一次：补上上次会话未落盘的更新
try { scheduleSaaFaBridge(); } catch (e) {}
function faWlDataClear() {
    try { GM_deleteValue(FA_WL_DATA_KEY); } catch (e) {}
}

// ==================== 价值洞察持久化缓存（IDB 主存 + GM 兜底） ====================
// 解决问题：v2.17 的 viCache 只活在 window 上，页面一刷新即清空 → 每次都全量拉取
//   （GetItems 数十批 + 残余 appdetails 单请求），"价值洞察"长时间停在"加载中"。
// 方案：把价格/游玩时长缓存落盘（精简数组编码降低体积），下次打开先用历史缓存渲染，
//   后台静默刷新即可（用户要求：先出 UI，不要求数据实时准确）。
var FA_VI_CACHE_KEY = 'faValueInsightsCacheV1'; // GM 兜底键
var FA_VI_IDB_KEY = 'fa_value_insights_cache';  // IDB 主存键
var FA_VI_CACHE_MAX = 20000;                    // 单次落盘最大条目数（防御性上限）
// 价格精简编码：aid -> [finalPrice, originalPrice, discountPct, isFree(0/1), isComingSoon(0/1)]
function faViSlimPrice(priceData) {
    var out = {};
    var keys = Object.keys(priceData || {});
    for (var i = 0; i < keys.length && i < FA_VI_CACHE_MAX; i++) {
        var r = priceData[keys[i]];
        if (!r) continue;
        out[keys[i]] = [
            Number(r.finalPrice) || 0,
            Number(r.originalPrice) || 0,
            Number(r.discountPct) || 0,
            r.isFree ? 1 : 0,
            r.isComingSoon ? 1 : 0
        ];
    }
    return out;
}
function faViExpandPrice(slim) {
    var out = {};
    for (var a in slim) {
        var v = slim[a];
        if (!v) continue;
        out[a] = {
            finalPrice: Number(v[0]) || 0,
            originalPrice: Number(v[1]) || 0,
            discountPct: Number(v[2]) || 0,
            onSale: (Number(v[2]) || 0) > 0,
            isFree: !!v[3],
            isComingSoon: !!v[4],
            _fromCache: true
        };
    }
    return out;
}
// 游玩时长精简编码：aid -> [total, recent, members?]
// 追加第 3 位 members（{ sid: 分钟 }），供「成员洞察 → 成员打分」的时长加权口径跨会话复用。
//   该字段此前只写不读（无任何消费者），本次为纯增量；旧 2 位数组在 expand 时仍解析为 members:{}，
//   因此历史缓存不需要迁移。
function faViSlimPlaytime(playtimeData) {
    var out = {};
    var keys = Object.keys(playtimeData || {});
    for (var i = 0; i < keys.length && i < FA_VI_CACHE_MAX; i++) {
        var r = playtimeData[keys[i]];
        if (!r) continue;
        var slim = [Number(r.total) || 0, Number(r.recent) || 0];
        if (r.members) {
            var mm = {}, has = false;
            for (var sid in r.members) {
                var v = Number(r.members[sid]) || 0;
                if (v > 0) { mm[sid] = v; has = true; }
            }
            if (has) slim.push(mm);
        }
        out[keys[i]] = slim;
    }
    return out;
}
function faViExpandPlaytime(slim) {
    var out = {};
    for (var a in slim) {
        var v = slim[a];
        if (!v) continue;
        out[a] = {
            total: Number(v[0]) || 0,
            recent: Number(v[1]) || 0,
            // 旧缓存无第 3 位 → 空对象（时长口径会判为"未覆盖"并提示补载）
            members: (v[2] && typeof v[2] === 'object') ? v[2] : {}
        };
    }
    return out;
}
// 读：IDB 优先（结构完整），GM 兜底（IDB 不可用时仍能秒开）
// 展开结果按 raw 引用 memo —— faIDB.set 每次写入都会替换 _mem[key] 为新对象，
//   引用相等即「数据未变」的完美失效信号；GM 兜底路径每次返回新对象，memo 自然失效（保正确性）。
//   背景：成员贡献打分每次口径切换都会走这里，此前每次全量展开最多 2 万条 slim 编码
//   （priceData × 6 字段 + playtimeData × 3 字段 ≈ 十万级对象分配），成本随缓存条目线性增长，
//   实测 6772 条时单次 ~5ms 且全部进老生代 → GC 压力随会话时长累积，表现为「越点越卡」。
var faViLoadMemo = { raw: null, result: null };
function faViCacheLoad() {
    var raw = null;
    try { raw = faIDB.get(FA_VI_IDB_KEY, null); } catch (e) {}
    if (!raw) { try { raw = GM_getValue(FA_VI_CACHE_KEY); } catch (e) {} }
    if (!raw || !raw.priceData) { faViLoadMemo.raw = null; faViLoadMemo.result = null; return null; }
    if (faViLoadMemo.raw === raw && faViLoadMemo.result) return faViLoadMemo.result;
    var price = faViExpandPrice(raw.priceData);
    if (Object.keys(price).length === 0) { faViLoadMemo.raw = null; faViLoadMemo.result = null; return null; }
    var out = {
        priceData: price,
        playtimeData: raw.playtimeData ? faViExpandPlaytime(raw.playtimeData) : null,
        updatedAt: Number(raw.updatedAt) || 0
    };
    faViLoadMemo.raw = raw;
    faViLoadMemo.result = out;
    return out;
}
// 写：IDB 异步落盘（主）。mirrorGm 才同步写 GM —— 大对象的 GM_setValue 会卡住主线程，
// 加载过程中只落 IDB，完成或关页时再镜像一份。
function faViCacheSave(priceData, playtimeData, updatedAt, mirrorGm) {
    if (!priceData) return;
    if (!Object.keys(priceData).length) return;
    var payload = {
        priceData: faViSlimPrice(priceData),
        playtimeData: faViSlimPlaytime(playtimeData),
        updatedAt: Number(updatedAt) || Date.now(),
        ts: Date.now()
    };
    try { faIDB.set(FA_VI_IDB_KEY, payload); } catch (e) {}
    if (mirrorGm) {
        try { GM_setValue(FA_VI_CACHE_KEY, payload); } catch (e) { /* GM 容量限制：IDB 已兜底 */ }
    }
}
if (typeof window !== 'undefined' && !window.__faViPagehide) {
    window.__faViPagehide = true;
    window.addEventListener('pagehide', function() {
        try {
            var c = window.__faValueInsightsCache;
            if (c && c.priceData) faViCacheSave(c.priceData, c.playtimeData, c.updatedAt, true);
        } catch (e) {}
    });
}
// 缓存 appid → {n,fp,op,dp,f,t,g,ts}，TTL 24h；
// 避免每次打开页面都重新跑 80+ 批 appdetails 补全，是加载提速的主要来源。
var FA_WL_META_KEY = 'faWlMetaCache';
var FA_WL_META_TTL = 24 * 60 * 60 * 1000;
var faWlMetaCache = null; // 懒加载，避免影响脚本启动
function faWlMetaLoad() {
    if (faWlMetaCache !== null) return faWlMetaCache;
    faWlMetaCache = {};
    try {
        var raw = GM_getValue(FA_WL_META_KEY);
        if (raw && typeof raw === 'object') faWlMetaCache = raw;
    } catch (e) {}
    return faWlMetaCache;
}
function faWlMetaSave() {
    if (!faWlMetaCache) return;
    try {
        var now = Date.now();
        var pruned = {};
        for (var k in faWlMetaCache) {
            var r = faWlMetaCache[k];
            if (r && r.ts && (now - r.ts < FA_WL_META_TTL * 2)) pruned[k] = r; // 顺带清理过期条目
        }
        faWlMetaCache = pruned;
        GM_setValue(FA_WL_META_KEY, faWlMetaCache);
    } catch (e) {}
}
// 将缓存元数据应用到条目；返回 true 表示条目已具备完整名称
function faWlMetaApply(appid, entry) {
    var mc = faWlMetaLoad();
    var r = mc[appid];
    if (!r || !r.ts || (Date.now() - r.ts > FA_WL_META_TTL)) return false;
    if (r.n) entry.name = r.n;
    entry.finalPrice = r.fp || 0;
    entry.originalPrice = r.op || 0;
    entry.discountPct = r.dp || 0;
    entry.onSale = !!r.os;
    entry.isFree = !!r.f;
    if (r.t) entry.type = r.t;
    if (Array.isArray(r.g)) entry.tags = r.g;
    // 发售状态字段（旧版缓存无此字段 → _releaseKnown=false → 触发一次后台补全迁移，
    // 与 1.0.8 "旧缓存缺 _releaseKnown 强制重建一次" 同理）
    entry.isComingSoon = !!r.cs;
    entry.releaseDate = r.rd || '';
    entry._releaseKnown = (r.rk === 1 || r.rk === true);
    faWlMetaJudgeDone(entry);
    return !!r.n;
}
// 将最新数据写入缓存；返回 true 表示发生了变更（用于决定是否落盘）
function faWlMetaUpdate(appid, src) {
    var mc = faWlMetaLoad();
    var old = mc[appid];
    if (old && old.ts && (Date.now() - old.ts < FA_WL_META_TTL)
        && old.n === (src.name || '') && old.fp === (src.finalPrice || 0) && old.dp === (src.discountPct || 0)) {
        return false; // 新鲜且关键字段一致，无需写入
    }
    mc[appid] = { n: src.name || '', fp: src.finalPrice || 0, op: src.originalPrice || 0, dp: src.discountPct || 0, os: src.onSale ? 1 : 0, f: !!src.isFree, t: src.type || '', g: Array.isArray(src.tags) ? src.tags.slice(0, 20) : [], cs: src.isComingSoon ? 1 : 0, rd: src.releaseDate || '', rk: src._releaseKnown ? 1 : 0, ts: Date.now() };
    return true;
}

// ==================== 打折曲线弹窗 + 新史低预测 ====================
// 借鉴 steam-friend-manager 1.5.2（buildSeriesPredict 预测算法）+ steam-game-library-viewer 2.11.50
// （AugmentedSteam prices/v2 数据源与弹窗形态）。数据源：AugmentedSteam prices/v2（匿名可用，
// 已声明；historic 为各商店记录低价序列，可作为"新史低序列"输入预测）。
// 预测算法（与 friend-manager 对齐）：
//   - 新史低序列 = 记录低价逐次加深的节点；gap = median(相邻新史低间隔天数)；
//   - 可信度：样本 ≥3 高 / 2 中 / 1 低（180 天默认周期兜底）；
//   - 状态：upcoming=预测窗口在未来 / due=超期不足 2 周期 / stalled=超期 ≥2 周期（节奏停滞或已达底线）；
//   - 下档折扣 ≈ last + median(step) 取 5 的倍数，封顶 95%。
// v2.18c：价格历史缓存 —— 成功 24h / 空数据 30min / 失败 3min（v2.17 失败也缓存 24h，
//   一次网络抖动就"锁死一天"，表现为"无论怎么点都是暂无历史价格数据"）
var _faPriceHistCache = {}; // appid → {data, ts, ttl}
var FA_PH_OK_TTL = 24 * 3600 * 1000;
var FA_PH_EMPTY_TTL = 30 * 60 * 1000;
var FA_PH_FAIL_TTL = 3 * 60 * 1000;

// v2.18c：解析 AugmentedSteam /prices/v2 真实响应（2026-10 实测，历史实现按 historic 解析是错的）
//   { prices: { "app/2479650": {
//       current: { shop:{name}, price:{amount,currency}, regular:{amount}, cut, timestamp, url },
//       lowest : { shop:{name}, price:{amount,currency}, regular:{amount}, cut, timestamp },
//       bundled: 0, urls: { info: '<ITAD info 页>', history: '<ITAD 完整历史页>' } } }, bundles: [] }
//   注意：**响应里没有 historic 字段**（完整历史只在 ITAD 网站，无匿名接口），
//   因此 v2.17 的 `aug.historic` 永远为空 → lows=[] → 弹窗恒显示"暂无历史价格数据"。
function faWlParsePriceHistory(json, key) {
    var aug = json && json.prices && (json.prices['app/' + key] || json.prices['app_' + key]);
    if (!aug) return null;
    function amt(o) { return (o && o.price && Number(o.price.amount) >= 0) ? Number(o.price.amount) : -1; }
    function reg(o) { return (o && o.regular && Number(o.regular.amount) > 0) ? Number(o.regular.amount) : 0; }
    var low = aug.lowest, cur = aug.current;
    var points = [];
    function pushPoint(t, price, store, cut, regular, currency, kind) {
        if (!(price >= 0) || !t || isNaN(t)) return;
        points.push({ t: t, price: price, store: store || '', cut: Number(cut) || 0, regular: regular || 0, currency: currency || '', kind: kind });
    }
    if (low) {
        pushPoint(low.timestamp ? new Date(low.timestamp).getTime() : 0, amt(low), (low.shop && low.shop.name) || '', low.cut, reg(low), (low.price && low.price.currency) || '', 'lowest');
    }
    // 兼容：若未来/老版带 historic 数组（形如 [{date, price, store}] 或 [{date, price:{amount}}]）
    (aug.historic || []).forEach(function(h) {
        var t = h && h.date ? new Date(h.date).getTime() : 0;
        var pr = (h && typeof h.price === 'object' && h.price) ? Number(h.price.amount) : Number(h && h.price);
        pushPoint(t, isNaN(pr) ? -1 : pr, (h && h.store) || '', h && h.cut, 0, '', 'historic');
    });
    if (cur) {
        pushPoint(cur.timestamp ? new Date(cur.timestamp).getTime() : Date.now(), amt(cur), (cur.shop && cur.shop.name) || '', cur.cut, reg(cur), (cur.price && cur.price.currency) || '', 'current');
    }
    points.sort(function(a, b) { return a.t - b.t; });
    var seen = {}, uniq = [];
    points.forEach(function(p) {
        var k = p.t + '_' + p.price;
        if (seen[k]) return;
        seen[k] = 1;
        uniq.push(p);
    });
    var lowestRec = null;
    if (low && amt(low) >= 0) {
        lowestRec = { price: amt(low), cut: Number(low.cut) || 0, regular: reg(low), store: (low.shop && low.shop.name) || '', timestamp: low.timestamp || '', currency: (low.price && low.price.currency) || '' };
    } else if (uniq.length) {
        var minPt = uniq.reduce(function(a, b) { return b.price < a.price ? b : a; });
        lowestRec = { price: minPt.price, cut: minPt.cut || 0, regular: minPt.regular || 0, store: minPt.store, timestamp: new Date(minPt.t).toISOString(), currency: minPt.currency || '' };
    }
    var curAmt = cur ? amt(cur) : -1;
    return {
        points: uniq,
        lows: uniq, // 兼容字段名（预测/曲线函数按 lows 使用）
        lowest: lowestRec,
        current: curAmt >= 0 ? curAmt : 0,
        currentCut: cur ? (Number(cur.cut) || 0) : 0,
        currentStore: (cur && cur.shop && cur.shop.name) || '',
        currentIsSteam: !!(cur && cur.shop && /steam/i.test(cur.shop.name || '')),
        currentRegular: cur ? reg(cur) : 0,
        regular: (cur ? reg(cur) : 0) || (lowestRec ? lowestRec.regular : 0),
        bundled: !!aug.bundled,
        currency: (cur && cur.price && cur.price.currency) || (lowestRec && lowestRec.currency) || '',
        itadUrl: (aug.urls && aug.urls.history) || '',
        source: 'aug'
    };
}

function faWlFetchPriceHistory(appid) {
    var key = String(appid);
    var c = _faPriceHistCache[key];
    if (c && (Date.now() - c.ts) < (c.ttl || FA_PH_OK_TTL)) return Promise.resolve(c.data);
    var cc = String(faCurrency.cc || 'cn').toUpperCase();
    return new Promise(function(resolve) {
        function done(data, ttl) {
            _faPriceHistCache[key] = { data: data, ts: Date.now(), ttl: ttl || FA_PH_OK_TTL };
            resolve(data);
        }
        GM_xmlhttpRequest({
            method: 'POST',
            url: 'https://api.augmentedsteam.com/prices/v2',
            headers: { 'Content-Type': 'application/json' },
            data: JSON.stringify({ country: cc, apps: [parseInt(appid, 10)], subs: [], bundles: [], voucher: false, shops: [] }),
            timeout: 12000,
            onload: function(resp) {
                if (resp.status < 200 || resp.status >= 300) {
                    console.warn('[FA] 价格历史接口 HTTP ' + resp.status + '（appid=' + key + '）');
                    done(null, FA_PH_FAIL_TTL);
                    return;
                }
                var parsed = null, json = null;
                try { json = JSON.parse(resp.responseText); parsed = faWlParsePriceHistory(json, key); }
                catch (e) { console.warn('[FA] 价格历史解析失败:', e); }
                if (!parsed) {
                    // JSON 正常但响应里没有该 appid（ITAD 未收录该区服）→ 空结果（30min 后可重试）；
                    // 其余情况（JSON 异常/结构不符）→ 失败（3min 后可重试）
                    done(null, (json && json.prices) ? FA_PH_EMPTY_TTL : FA_PH_FAIL_TTL);
                    return;
                }
                done(parsed, (parsed.points.length > 0 || parsed.lowest) ? FA_PH_OK_TTL : FA_PH_EMPTY_TTL);
            },
            onerror: function() { console.warn('[FA] 价格历史请求失败（网络错误，appid=' + key + '）'); done(null, FA_PH_FAIL_TTL); },
            ontimeout: function() { console.warn('[FA] 价格历史请求超时（appid=' + key + '）'); done(null, FA_PH_FAIL_TTL); }
        });
    });
}
// 预测：lows 为记录低价序列（时间升序），basePrice 为当前原价（用于折算折扣力度）
function faWlPredictNextLow(lows, basePrice) {
    var DAY = 86400000;
    var pts = lows || [];
    if (pts.length === 0) return null;
    // 折算每个低价对应的折扣档位（相对当前原价；原价缺失时无法折算，仅预测时间）
    var withCut = pts.map(function(p) {
        return { t: p.t, price: p.price, cut: (basePrice > 0 && p.price < basePrice) ? Math.round((1 - p.price / basePrice) * 100) : 0 };
    });
    var last = withCut[withCut.length - 1];
    var median = function(arr) {
        if (!arr.length) return null;
        var s = arr.slice().sort(function(a, b) { return a - b; });
        var m = s.length >> 1;
        return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
    };
    var gaps = [];
    for (var i = 1; i < withCut.length; i++) gaps.push(Math.max(1, Math.round((withCut[i].t - withCut[i - 1].t) / DAY)));
    var gap, conf;
    if (gaps.length >= 2) { gap = median(gaps); conf = gaps.length >= 3 ? 'high' : 'mid'; }
    else { gap = gaps[0] || 180; conf = 'low'; }
    gap = Math.max(1, gap);
    var now = Date.now();
    var nextTs = last.t + gap * DAY;
    var daysLeft = Math.ceil((nextTs - now) / DAY);
    var sinceLast = Math.ceil((now - last.t) / DAY);
    var state = daysLeft >= 0 ? 'upcoming' : ((sinceLast / gap) < 2 ? 'due' : 'stalled');
    var steps = [];
    for (var j = 1; j < withCut.length; j++) { if (withCut[j].cut > withCut[j - 1].cut) steps.push(withCut[j].cut - withCut[j - 1].cut); }
    var step = median(steps) || 10;
    var lastCut = last.cut;
    var nextCut = Math.min(95, Math.max(lastCut, Math.round((lastCut + step) / 5) * 5));
    return { gapDays: gap, daysLeft: daysLeft, sinceLast: sinceLast, state: state, conf: conf, lastCut: lastCut, nextCut: nextCut, nLows: withCut.length, lastPrice: last.price };
}
// v2.18c：价格曲线 —— **有没有历史点都画参考线**：
//   · 只有原价 → 原价水平直线（不再"空白"，满足"无打折曲线也画原价线"）
//   · 有史低/现价 → 原价线 + 史低虚线 + 现价虚线 + 记录价格点折线
//   pts: [{t, price, store, kind}]，opts: { basePrice, lowestPrice, lowestCut, currentPrice(未知传 -1), currentCut }
function faWlRenderPriceCurve(pts, opts) {
    opts = opts || {};
    var list = (pts || []).filter(function(p) { return p && p.t > 0 && Number(p.price) >= 0; })
        .map(function(p) { return { t: p.t, price: Number(p.price), store: p.store || '', kind: p.kind || '' }; })
        .sort(function(a, b) { return a.t - b.t; });
    var basePrice = Number(opts.basePrice) > 0 ? Number(opts.basePrice) : 0;
    var lowestPrice = Number(opts.lowestPrice) > 0 ? Number(opts.lowestPrice) : 0;
    var hasCur = opts.currentPrice !== null && opts.currentPrice !== undefined && opts.currentPrice !== ''
        && Number(opts.currentPrice) >= 0;
    var currentPrice = hasCur ? Number(opts.currentPrice) : 0;
    var refs = [];
    if (basePrice > 0) refs.push(basePrice);
    if (lowestPrice > 0) refs.push(lowestPrice);
    if (hasCur && currentPrice > 0) refs.push(currentPrice);
    list.forEach(function(p) { if (p.price > 0) refs.push(p.price); });
    if (refs.length === 0) return ''; // 连原价都没有才无图可画
    var W = 660, H = 212, PL = 52, PR = 14, PT = 14, PB = 28;
    var now = Date.now(), DAY = 86400000;
    var t0, t1;
    if (list.length === 0) { t0 = now - 180 * DAY; t1 = now; }
    else if (list.length === 1) { t0 = Math.min(list[0].t, now) - 45 * DAY; t1 = Math.max(list[0].t, now) + 10 * DAY; }
    else { t0 = list[0].t; t1 = Math.max(list[list.length - 1].t, now); }
    if (t1 - t0 < 20 * DAY) t1 = t0 + 20 * DAY;
    var pMin = Math.min.apply(null, refs), pMax = Math.max.apply(null, refs);
    if (pMax <= pMin) pMax = pMin > 0 ? pMin * 1.25 : 1;
    var pad = (pMax - pMin) * 0.1;
    pMin = Math.max(0, pMin - pad);
    pMax = pMax + pad;
    function x(t) { return PL + (t - t0) / (t1 - t0) * (W - PL - PR); }
    function y(p) { return PT + (1 - (p - pMin) / (pMax - pMin)) * (H - PT - PB); }
    function fmtP(p) { return p >= 1000 ? (Math.floor(p / 100) / 10) + 'k' : String(Math.round(p * 100) / 100); }
    function fmtDate(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
    function fmtDay(t) { var d = new Date(t); return fmtDate(t) + '-' + String(d.getDate()).padStart(2, '0'); }
    var out = '';
    for (var i = 0; i <= 3; i++) {
        var p = pMin + (pMax - pMin) * i / 3, yy = y(p).toFixed(1);
        out += '<line x1="' + PL + '" y1="' + yy + '" x2="' + (W - PR) + '" y2="' + yy + '" stroke="rgba(255,255,255,0.06)"/>'
            + '<text x="' + (PL - 6) + '" y="' + yy + '" fill="#8b949e" font-size="10" text-anchor="end">' + fmtP(p) + '</text>';
    }
    for (var k = 0; k <= 4; k++) {
        var tt = t0 + (t1 - t0) * k / 4;
        out += '<text x="' + x(tt).toFixed(1) + '" y="' + (H - 8) + '" fill="#8b949e" font-size="10" text-anchor="middle">' + fmtDate(tt) + '</text>';
    }
    var drawn = [];
    function refLine(p, color, label, dash) {
        if (!(p > 0)) return '';
        for (var di = 0; di < drawn.length; di++) { if (Math.abs(drawn[di] - p) < 0.005) return ''; } // 同价只画一条
        drawn.push(p);
        var yy = y(p).toFixed(1);
        return '<line x1="' + PL + '" y1="' + yy + '" x2="' + (W - PR) + '" y2="' + yy + '" stroke="' + color + '" stroke-dasharray="' + dash + '" opacity="0.8"/>'
            + '<text x="' + (W - PR - 2) + '" y="' + (y(p) - 4).toFixed(1) + '" fill="' + color + '" font-size="10" text-anchor="end">' + label + '</text>';
    }
    function cutTxt(c) { return Number(c) > 0 ? ' -' + Math.round(Number(c)) + '%' : ''; }
    out += refLine(basePrice, '#8097a8', '原价 ' + fmtP(basePrice), '6 4');
    out += refLine(lowestPrice, '#f59e0b', '史低 ' + fmtP(lowestPrice) + cutTxt(opts.lowestCut), '4 3');
    if (hasCur) out += refLine(currentPrice, '#66c0f4', '现价 ' + fmtP(currentPrice) + cutTxt(opts.currentCut), '2 4');
    if (list.length >= 2) {
        var path = list.map(function(p, idx) { return (idx ? 'L' : 'M') + x(p.t).toFixed(1) + ',' + y(p.price).toFixed(1); }).join(' ');
        out += '<path d="' + path + '" fill="none" stroke="#2ed573" stroke-width="1.8" stroke-linejoin="round" opacity="0.9"/>';
    }
    list.forEach(function(p) {
        var col = p.kind === 'lowest' ? '#f59e0b' : (p.kind === 'current' ? '#66c0f4' : '#2ed573');
        var tag = p.kind === 'lowest' ? '（史低）' : (p.kind === 'current' ? '（现价）' : '');
        out += '<circle cx="' + x(p.t).toFixed(1) + '" cy="' + y(p.price).toFixed(1) + '" r="3.2" fill="' + col + '" stroke="#0f172a" stroke-width="1">'
            + '<title>' + fmtDay(p.t) + ' · ' + fmtP(p.price) + (p.store ? ' @' + p.store : '') + tag + '</title></circle>';
    });
    if (list.length < 2) {
        out += '<text x="' + PL + '" y="' + (PT + 11) + '" fill="#8b949e" font-size="10">'
            + (list.length === 0 ? '暂无折扣历史记录（未收录或无该区服数据），此处显示原价/现价参考线' : '折扣历史样本不足，显示价格参考线') + '</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:8px">' + out + '</svg>';
}
// 弹窗主入口（挂 document.body，z-index 高于家庭面板 99999）
// 签名补上 ev（内联 onclick 兼容路径会传入 event）；真正的入口见文件末尾的事件委托，
//   沙箱（Tampermonkey/ScriptCat）下内联 onclick 运行在页面上下文，取不到脚本闭包中的函数，
//   的 `window._faOpenWlCurve(...)` 因此报 "is not a function"。
// v2.18c：金额展示（最多 2 位小数，舍去多余位 + 浮点噪声修正）
function faWlFmtPrice(v) {
    var n = Number(v);
    if (!isFinite(n)) return '0';
    var scaled = n * 100, r = Math.round(scaled);
    var x = Math.abs(scaled - r) < 1e-6 ? r / 100 : (n < 0 ? Math.ceil(scaled) : Math.floor(scaled)) / 100;
    return String(x);
}
function faWlFmtDay(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function faOpenWlCurve(ev, appid, name, basePrice, curPrice) {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    appid = Number(appid) || 0;
    if (!appid) return;
    var wlBase = Number(basePrice) > 0 ? Number(basePrice) : 0;                                          // 愿望单原价（Steam）
    var wlCur = (curPrice === null || curPrice === undefined || curPrice === '') ? -1 : Number(curPrice); // 愿望单现价（Steam），-1 = 未知
    if (isNaN(wlCur) || wlCur < 0) wlCur = -1;
    var old = document.getElementById('fa-wl-curve-overlay');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'fa-wl-curve-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = '<div style="position:relative;max-width:760px;width:92%;max-height:86vh;display:flex;flex-direction:column;background:#0f172a;border:1px solid rgba(255,255,255,0.1);border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,0.5)">'
        + '<div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,0.06)">'
        + '<span style="font-size:14px;font-weight:600;color:#c7d5e0;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📈 打折曲线 · ' + faEsc(name) + '</span>'
        + '<button id="fa-wl-curve-close" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:14px;">✕</button></div>'
        + '<div id="fa-wl-curve-body" style="padding:16px 18px;overflow-y:auto;">'
        + '<div style="padding:40px 0;text-align:center;color:#64748b;font-size:12px;">正在获取历史价格（AugmentedSteam / ITAD）…</div></div></div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
    overlay.querySelector('#fa-wl-curve-close').addEventListener('click', function() { overlay.remove(); });
    var body = overlay.querySelector('#fa-wl-curve-body');

    faWlFetchPriceHistory(appid).then(function(data) {
        var sym = faCurrency.symbol || '';
        var money = function(v) { return sym + faWlFmtPrice(v); };
        // ---- 汇总数据源（AugmentedSteam 缺失时回落到愿望单价格，保证总有图可画）----
        var lowestRec = (data && data.lowest) ? data.lowest : null;
        var lowestPrice = lowestRec ? Number(lowestRec.price) : 0;
        var lowestCut = lowestRec ? Number(lowestRec.cut) || 0 : 0;
        var base = wlBase > 0 ? wlBase : ((data && data.regular > 0) ? data.regular : 0);
        var showCur = -1, curStore = '';
        if (wlCur >= 0) { showCur = wlCur; curStore = 'Steam'; }                       // 优先 Steam 现价（与页面一致）
        else if (data && data.current >= 0 && data.current > 0) { showCur = data.current; curStore = data.currentStore || ''; }
        var curCut = (showCur > 0 && base > 0 && showCur < base) ? Math.round((1 - showCur / base) * 100) : 0;
        // ---- 曲线点集：史低/历史点 + 今天的现价点 ----
        var histPts = (data && data.points) ? data.points.filter(function(p) { return p.kind === 'lowest' || p.kind === 'historic'; }) : [];
        var pts = histPts.slice();
        if (showCur >= 0) pts.push({ t: Date.now(), price: showCur, store: curStore, cut: curCut, kind: 'steam' });
        var svg = faWlRenderPriceCurve(pts, {
            basePrice: base, lowestPrice: lowestPrice, lowestCut: lowestCut,
            currentPrice: showCur, currentCut: curCut
        });
        if (!svg) {
            body.innerHTML = '<div style="padding:40px 0;text-align:center;color:#64748b;font-size:12px;">无价格数据（该游戏可能未发售或价格不可用）</div>';
            return;
        }
        var html = svg;
        // ---- 数据明细行 ----
        var rows = [];
        if (base > 0) rows.push('<span>原价: <b style="color:#c6d4df;">' + money(base) + '</b></span>');
        if (lowestPrice > 0) {
            rows.push('<span>史低: <b style="color:#f59e0b;">' + money(lowestPrice) + '</b>'
                + (lowestCut > 0 ? ' <b style="color:#f59e0b;">-' + lowestCut + '%</b>' : '')
                + (lowestRec.store ? ' <span style="color:#64748b;">@' + faEsc(lowestRec.store) + '</span>' : '')
                + (lowestRec.timestamp ? ' <span style="color:#64748b;">' + faWlFmtDay(new Date(lowestRec.timestamp).getTime()) + '</span>' : '')
                + '</span>');
        }
        if (showCur >= 0) {
            rows.push('<span>现价: <b style="color:#66c0f4;">' + money(showCur) + '</b>'
                + (curCut > 0 ? ' <b style="color:#66c0f4;">-' + curCut + '%</b>' : ' <span style="color:#64748b;">未打折</span>')
                + (curStore ? ' <span style="color:#64748b;">@' + faEsc(curStore) + '</span>' : '') + '</span>');
        }
        if (data && data.bundled) rows.push('<span style="color:#a78bfa;">曾进过捆绑包</span>');
        if (data) {
            rows.push('<span style="color:#64748b;">数据源: AugmentedSteam / ITAD</span>');
            if (data.itadUrl) rows.push('<a href="' + data.itadUrl + '" target="_blank" rel="noopener" style="color:#66c0f4;text-decoration:none;">查看完整历史记录 ↗</a>');
        } else {
            rows.push('<span style="color:#64748b;">未获取到历史价格（仅显示 Steam 原价/现价参考线）</span>');
        }
        html += '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;font-size:11px;color:#8097a8;align-items:center;">' + rows.join('') + '</div>';
        if (!data) {
            html += '<div style="margin-top:10px;font-size:11px;color:#f59e0b;line-height:1.6;">历史价格接口未返回数据（ITAD 未收录该区服或网络受限）。已改为展示原价/现价参考线，可稍后重试。</div>'
                + '<div style="margin-top:8px;"><button class="fa-btn-green" id="fa-wl-curve-retry">重试获取历史价格</button></div>';
        }
        // ---- 新史低预测（需要史低样本）----
        var lowSeries = histPts.slice();
        if (lowSeries.length === 1 && lowestCut > 0) lowSeries[0].cut = lowestCut;
        var pred = lowSeries.length > 0 ? faWlPredictNextLow(lowSeries, base || lowestPrice) : null;
        if (pred) {
            var stateText = pred.state === 'upcoming'
                ? '预计 ' + Math.max(0, pred.daysLeft) + ' 天后迎来新折扣'
                : (pred.state === 'due' ? '已进入折扣窗口（随时可能）' : '折扣节奏停滞（可能已达价格底线）');
            var confText = pred.conf === 'high' ? '可信度高' : (pred.conf === 'mid' ? '可信度中' : '可信度低（样本不足）');
            var confColor = pred.conf === 'high' ? '#2ed573' : (pred.conf === 'mid' ? '#f59e0b' : '#94a3b8');
            var stateColor = pred.state === 'due' ? '#f59e0b' : (pred.state === 'upcoming' ? '#66c0f4' : '#94a3b8');
            html += '<div style="margin-top:14px;border:1px solid rgba(102,192,244,0.25);border-radius:8px;padding:12px 14px;background:rgba(102,192,244,0.06)">'
                + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">'
                + '<span style="font-size:13px;font-weight:700;color:#66c0f4;">📈 新史低预测</span>'
                + '<span style="font-size:14px;font-weight:800;color:' + stateColor + ';">' + stateText + '</span>'
                + '<span style="font-size:10px;padding:1px 6px;border-radius:4px;border:1px solid ' + confColor + '55;color:' + confColor + ';">' + confText + '</span></div>'
                + '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:8px;font-size:11px;color:#8097a8;">'
                + '<span>史低折扣: -' + pred.lastCut + '%</span>'
                + '<span>折扣周期: ' + (pred.nLows >= 2 ? '~' + pred.gapDays + ' 天' : '样本不足（按 180 天估算）') + '</span>'
                + '<span>预测下档: -' + pred.nextCut + '%</span>'
                + '<span>史低样本: ' + pred.nLows + ' 次</span></div></div>';
        }
        body.innerHTML = html;
        var retryBtn = body.querySelector('#fa-wl-curve-retry');
        if (retryBtn) retryBtn.addEventListener('click', function() {
            delete _faPriceHistCache[String(appid)]; // 失败缓存 3 分钟内可手动重试
            faOpenWlCurve(null, appid, name, wlBase, wlCur);
        });
    });
}
// 把闭包内函数暴露到页面上下文（unsafeWindow 优先）。仅作兼容兜底——
//   沙箱模式下 `window` 是脚本沙箱的代理对象，页面内联脚本读不到挂在其上的属性，
//   因此曲线按钮不再依赖内联 onclick，改用下面的 document 级事件委托。
function faExposeGlobal(name, fn) {
    try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow) unsafeWindow[name] = fn; } catch (e) {}
    try { window[name] = fn; } catch (e) {}
}
faExposeGlobal('_faOpenWlCurve', faOpenWlCurve);

// 曲线按钮（列表/封面视图共用；内联样式避免新增 CSS 块）
// 由 onclick 内联调用改为 data-* 属性 + 事件委托（见 faInitWlCurveDelegation）
// v2.18c：额外携带现价（gi.finalPrice）——接口无历史数据时也能画出"原价 + 现价"参考线
function faWlCurveBtnHtml(aid, name, basePrice, curPrice) {
    var safeName = faEscAttr(String(name || ''));
    var base = Number(basePrice) > 0 ? Number(basePrice) : 0;
    var cur = (curPrice === null || curPrice === undefined || curPrice === '') ? -1 : Number(curPrice);
    if (isNaN(cur) || cur < 0) cur = -1;
    return '<button type="button" class="fa-wl-curve-btn" title="打折曲线与新史低预测"'
        + ' data-fa-curve-appid="' + (Number(aid) || 0) + '"'
        + ' data-fa-curve-name="' + safeName + '"'
        + ' data-fa-curve-base="' + base + '"'
        + ' data-fa-curve-cur="' + cur + '"'
        + ' style="border:1px solid rgba(102,192,244,0.3);background:rgba(102,192,244,0.08);color:#66c0f4;border-radius:4px;font-size:11px;padding:0 4px;cursor:pointer;flex-shrink:0;line-height:1.5;">📈</button>';
}

// document 级事件委托（只注册一次）——直接调用脚本闭包内的 faOpenWlCurve，
//   与沙箱实现无关（内联 onclick 在 ScriptCat/TM 的沙箱模式下必然失败）。
function faInitWlCurveDelegation() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    if (window.__faWlCurveDelegated) return;
    window.__faWlCurveDelegated = true;
    document.addEventListener('click', function(ev) {
        var t = ev.target;
        if (!t || typeof t.closest !== 'function') return;
        var btn = t.closest('[data-fa-curve-appid]');
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        var rawCur = btn.getAttribute('data-fa-curve-cur');
        faOpenWlCurve(null,
            btn.getAttribute('data-fa-curve-appid'),
            btn.getAttribute('data-fa-curve-name') || '',
            Number(btn.getAttribute('data-fa-curve-base')) || 0,
            (rawCur === null || rawCur === '') ? -1 : Number(rawCur));
    }, true);
}
try { faInitWlCurveDelegation(); } catch (e) { console.warn('[FA] 打折曲线事件委托注册失败:', e); }

// 主入口：多源合并拉取成员愿望单
// 返回 [{appid, name, priority, addedDate, finalPrice, originalPrice, discountPct, isFree, type, tags, _metaDone}]
function fetchMemberWishlist(steamid) {
    return new Promise(function(resolve) {
        // 修复（参考 steam-game-library-viewer 2.3.29 loadWishlistGames）：
        // SSR 与 wishlistdata API 由"二选一"改为"并行抓取 + 字段级合并"。
        // 根因：SSR 的 StoreItem 缓存只覆盖首批可见条目（约60个），此前 SSR 成功即丢弃 API，
        // 其余条目没有任何名称来源，只能排队等后台 appdetails 补全 → 大量名称停留在占位符。
        // 合并后：API 全量名称/价格先打底，SSR 提供 priority/date_added，StoreItem 详情最后覆盖（最准）。
        Promise.all([faWlFetchFromPage(steamid), faWlFetchFromApi(steamid)]).then(function(results) {
            var ssrData = results[0];
            var apiEntries = results[1] || [];
            var ssrEntries = (ssrData && ssrData.entries) ? ssrData.entries : [];
            var storeItemCache = ssrData ? (ssrData.storeItemCache || {}) : {};
            var tagNameMap = ssrData ? (ssrData.tagNameMap || {}) : {};
            // API 条目索引（名称/价格/标签的全量来源）
            var apiMap = {};
            apiEntries.forEach(function(e) { if (e && e.appid) apiMap[e.appid] = e; });
            var result = [];
            if (ssrEntries.length > 0) {
                // 以 SSR 条目为基底（priority/date_added 最可靠）
                ssrEntries.forEach(function(ssrEntry) {
                    var appid = Number(ssrEntry.appid);
                    var entry = {
                        appid: appid,
                        name: ('App ' + appid),
                        priority: Number(ssrEntry.priority) || 0,
                        addedDate: Number(ssrEntry.added || ssrEntry.date_added) || 0,
                        finalPrice: 0, originalPrice: 0, discountPct: 0,
                        onSale: false, isFree: false,
                        isComingSoon: false, releaseDate: '', _releaseKnown: false,
                        type: 'game', tags: [], _metaDone: false
                    };
                    // ① API 填补名称/价格/标签（StoreItem 未覆盖的条目主要靠这里）
                    var api = apiMap[appid];
                    if (api) {
                        if (api.name && api.name !== ('App ' + appid)) entry.name = api.name;
                        entry.finalPrice = api.finalPrice || 0;
                        entry.originalPrice = api.originalPrice || 0;
                        entry.discountPct = api.discountPct || 0;
                        entry.onSale = !!api.onSale;
                        entry.isFree = !!api.isFree;
                        // 发售状态仅在 API 已权威判定时采纳（_releaseKnown 标记）
                        if (api._releaseKnown) {
                            entry.isComingSoon = !!api.isComingSoon;
                            entry._releaseKnown = true;
                            if (api.releaseDate) entry.releaseDate = api.releaseDate;
                        }
                        if (api.type) entry.type = api.type;
                        if (api.tags && api.tags.length > 0) entry.tags = api.tags;
                        delete apiMap[appid];
                    }
                    // ② SSR StoreItem 详情覆盖（default_info / best_purchase_option / top_tags，最准）
                    var si = storeItemCache[appid];
                    if (si) faWlApplyStoreItem(entry, si, tagNameMap);
                    faWlMetaJudgeDone(entry);
                    result.push(entry);
                });
                // ③ 防御性并入：SSR 遗漏但 API 存在的条目（罕见）
                for (var restId in apiMap) {
                    var rest = apiMap[restId];
                    faWlMetaJudgeDone(rest);
                    result.push(rest);
                }
                console.log('[FA-WL] ' + steamid + ' SSR+API 合并: ' + result.length + ' 条目（SSR ' + ssrEntries.length + ' / API ' + apiEntries.length + ' / StoreItem ' + Object.keys(storeItemCache).length + '）');
            } else if (apiEntries.length > 0) {
                apiEntries.forEach(function(e) { faWlMetaJudgeDone(e); });
                result = apiEntries;
                console.log('[FA-WL] ' + steamid + ' SSR 无数据，API 兜底: ' + result.length + ' 条目');
            } else {
                console.warn('[FA-WL] ' + steamid + ' SSR/API 均无数据');
            }
            resolve(result);
        });
    });
}

// 补全愿望单/价值洞察游戏的详情（名称、价格、标签、类型）via appdetails
// v2.17b 修复（实测 2026-10）：Steam 已下线 appdetails 批量接口——多 appid 逗号分隔
// 返回 400（登录态返回 200 + 字面量 null），单 appid 仍正常。改为单 appid 请求 +
// faSmartPool 并发调度（429 自适应降速 ×0.7 下限 1 + 指数退避重试 2 次），
// 替代原 25 个/批批量请求；1046 条兜底量级在 3 路并发下约 1-2 分钟完成。
// onBatchDone(singleNew): 语义不变，逐条回传新增结果。
// 阶段2"失败重试精查"保留：网络级失败（超时/错误/响应体异常）在主流程后重试一轮；
// HTTP 成功但 success:false 的条目为下架/锁区等真实不可用，不重试。
function enrichWishlistMeta(appids, onProgress, onBatchDone) {
    return new Promise(function(resolve) {
        var results = {};
        if (!appids || appids.length === 0) { resolve(results); return; }
        var completed = 0;
        var total = appids.length;
        var netFailed = {}; // aid -> true（网络级失败，值得重试）
        var nameCacheDirty = false;

        // 单条请求：解析响应 → 写入 results → 回调；429/5xx reject 供池降速+退避重试
        function requestSingle(aid, markNetFail) {
            return new Promise(function(singleResolve, singleReject) {
                var reqUrl = 'https://store.steampowered.com/api/appdetails?appids=' + aid + '&l=schinese&cc=' + (faCurrency.cc || 'cn');
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: reqUrl,
                    timeout: 20000,
                    onload: function(resp) {
                        if (resp.status === 429 || resp.status >= 500) { singleReject(new Error('HTTP ' + resp.status)); return; }
                        var singleNew = {};
                        var parseOk = false;
                        try {
                            var data = JSON.parse(resp.responseText);
                            // 接口异常时响应体可能是字面量 "null"（JSON.parse 得 null 不抛错），归一为网络级失败走重试
                            if (!data || typeof data !== 'object') throw new Error('响应体为 null/非对象');
                            parseOk = true;
                            var appData = data[String(aid)] || data[aid];
                            if (appData && appData.success && appData.data) {
                                var d = appData.data;
                                var po = d.price_overview;
                                var fPrice = po ? (Number(po.final) || 0) / 100 : 0;
                                var oPrice = po ? (Number(po.initial) || 0) / 100 : 0;
                                var discPct = po ? (Number(po.discount_percent) || 0) : 0;
                                // 有折扣但原价缺失/不合法时，由折扣价反推原价
                                if (discPct > 0 && discPct < 100 && (!oPrice || oPrice <= fPrice)) {
                                    oPrice = fPrice / (1 - discPct / 100);
                                }
                                results[aid] = {
                                    name: d.name || '',
                                    finalPrice: isNaN(fPrice) ? 0 : fPrice,
                                    originalPrice: isNaN(oPrice) ? 0 : oPrice,
                                    discountPct: discPct,
                                    onSale: discPct > 0,
                                    isFree: d.is_free || false,
                                    type: d.type || '',
                                    tags: (d.genres || []).map(function(g) { return g.description; }).filter(Boolean),
                                    // v1.60（参考 1.0.8）：release_date.coming_soon 为权威判定（可回退 true→false）
                                    isComingSoon: (d.release_date && typeof d.release_date.coming_soon !== 'undefined') ? !!d.release_date.coming_soon : false,
                                    releaseDate: (d.release_date && d.release_date.date) || '',
                                    _releaseKnown: !!(d.release_date && typeof d.release_date.coming_soon !== 'undefined')
                                };
                                singleNew[aid] = results[aid];
                                // 写入中文名缓存（内存），避免 faLoadGameZhName 重复请求 appdetails；
                                // v2.17b：落盘延后到阶段结束统一执行一次（单请求模式下逐条 GM_setValue 写风暴）
                                if (d.name) {
                                    var nc = faGameNameCacheLoad();
                                    nc[String(aid)] = { name: d.name, ts: Date.now() };
                                    nameCacheDirty = true;
                                }
                            }
                            // success:false = 下架/锁区等真实不可用，不算网络失败、不重试
                        } catch (e) { parseOk = false; }
                        if (!parseOk && markNetFail) netFailed[aid] = true;
                        if (onBatchDone) onBatchDone(singleNew);
                        completed++;
                        if (onProgress) onProgress(completed, total);
                        singleResolve();
                    },
                    onerror: function() {
                        if (markNetFail) netFailed[aid] = true;
                        if (onBatchDone) onBatchDone({});
                        completed++;
                        if (onProgress) onProgress(completed, total);
                        singleResolve();
                    },
                    ontimeout: function() {
                        if (markNetFail) netFailed[aid] = true;
                        if (onBatchDone) onBatchDone({});
                        completed++;
                        if (onProgress) onProgress(completed, total);
                        singleResolve();
                    }
                });
            });
        }

        // 网络失败条目重试一轮——阶段2"失败重试精查"（借鉴 friend-manager 两阶段设计）
        function retryNetFailed() {
            if (nameCacheDirty) { try { faGameNameCacheSave(); } catch (e2) {} nameCacheDirty = false; }
            var failed = Object.keys(netFailed).map(Number).filter(function(aid) { return !results[aid]; });
            netFailed = {};
            if (failed.length === 0) { resolve(results); return; }
            console.log('[FA-WL] appdetails 重试 ' + failed.length + ' 个网络失败条目');
            var retryTasks = failed.map(function(aid, i) {
                return function() {
                    var stagger = Math.min(i, 4) * 200;
                    return new Promise(function(r) { setTimeout(r, stagger); }).then(function() {
                        return requestSingle(aid, false);
                    });
                };
            });
            faSmartPool(retryTasks, 2, null).then(function() { resolve(results); });
        }

        // 主流程：单 appid 任务 → faSmartPool 3 路并发（前 8 条 80ms 错峰启动防突刺；
        // 429 自适应降速 ×0.7 下限 1 + 1s/2s 退避重试）；被拒条目（重试耗尽仍 429）并入精查
        var tasks = appids.map(function(aid, i) {
            return function() {
                var stagger = Math.min(i, 7) * 80;
                return new Promise(function(r) { setTimeout(r, stagger); }).then(function() {
                    return requestSingle(aid, true);
                });
            };
        });
        faSmartPool(tasks, 3, null).then(function(resArr) {
            if (nameCacheDirty) { try { faGameNameCacheSave(); } catch (e3) {} nameCacheDirty = false; }
            resArr.forEach(function(r, i) {
                if (r && r.status === 'rejected') netFailed[appids[i]] = true;
            });
            retryNetFailed();
        });
    });
}

// 新增（参考 Steam-Wishlist-Sidebar 1.0.9 enrichFromStoreBrowse）：
// IStoreBrowseService/GetItems 批量补全（实测匿名可用，100 个 appid/批、3 路并发），
// 一次请求即可拿到名称/价格/折扣/发售状态，替代绝大多数 appdetails 批量请求，大幅缩短补全时间。
// onBatchDone(batchNew) 回传本批增量（与 enrichWishlistMeta 语义一致）。
function faWlEnrichFromStoreBrowse(appids, onProgress, onBatchDone) {
    return new Promise(function(resolve) {
        var results = {};
        if (!appids || appids.length === 0) { resolve(results); return; }
        var CHUNK = 100, CONCURRENCY = 3;
        var chunks = [];
        for (var i = 0; i < appids.length; i += CHUNK) chunks.push(appids.slice(i, i + CHUNK));
        var processed = 0, total = appids.length;
        var cc = faCurrency.cc || 'cn';
        // 手写 3 worker 递归消费队列 → faSmartPool 统一调度（429 自适应降速 + 指数退避重试）。
        // 请求改走 faGmGetJsonStrict（429/5xx reject 供池感知限流；其余失败 resolve(null) 不触发降速）。
        // 保留小块启动错峰（i%4 × 90ms），降低同刻并发突刺。
        var tasks = chunks.map(function(chunk, ci) {
            return function() {
                var stagger = (ci % 4) * 90;
                return new Promise(function(r) { setTimeout(r, stagger); }).then(function() {
                    var input = {
                        ids: chunk.map(function(a) { return { appid: Number(a) }; }),
                        context: { language: 'schinese', country_code: cc, steam_realm: 1 },
                        data_request: { include_release: true, include_all_purchase_options: true }
                    };
                    var reqUrl = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
                    return faGmGetJsonStrict(reqUrl, 20000).then(function(resp) {
                        var batchNew = {};
                        var storeItems = (resp && resp.response && resp.response.store_items) || [];
                        var byId = {};
                        storeItems.forEach(function(si) { if (si && si.appid) byId[si.appid] = si; });
                        chunk.forEach(function(aid) {
                            var si = byId[aid];
                            // 注意：success===1 才应用（参考 1.0.9）；下架/锁区条目静默跳过，留给 appdetails 兜底
                            if (si && (si.success === 1 || si.success === true)) {
                                var r = faWlParseStoreBrowseItem(si);
                                results[aid] = r;
                                batchNew[aid] = r;
                                // 同步写入中文名缓存（与 enrichWishlistMeta 一致），避免重复请求 appdetails
                                if (r.name) {
                                    var nc = faGameNameCacheLoad();
                                    nc[String(aid)] = { name: r.name, ts: Date.now() };
                                }
                            }
                            processed++;
                        });
                        try { faGameNameCacheSave(); } catch (e2) {}
                        if (onBatchDone) onBatchDone(batchNew);
                        if (onProgress) onProgress(processed, total);
                        return batchNew;
                    });
                });
            };
        });
        faSmartPool(tasks, CONCURRENCY, null).then(function() { resolve(results); });
    });
}

// 解析 GetItems 单个 StoreItem → 统一结果结构
//（_priceKnown/_releaseKnown 为权威覆盖标记，应用方据此可纠正陈旧缓存）
function faWlParseStoreBrowseItem(si) {
    var r = { name: '', type: '', isFree: undefined,
        _priceKnown: false, finalPrice: 0, originalPrice: 0, discountPct: 0, onSale: false,
        _releaseKnown: false, isComingSoon: false, releaseDate: '' };
    if (!si) return r;
    if (si.name) r.name = String(si.name);
    // 注意：GetItems 的 type 是数值枚举（0=game），需映射为字符串（参考 1.0.9，不可直接覆盖字符串字段）
    if (typeof si.type === 'number') {
        var typeMap = { 0: 'game', 1: 'dlc', 2: 'software', 3: 'video', 4: 'series', 6: 'music', 7: 'tool', 8: 'video_series' };
        r.type = typeMap[si.type] || 'other';
    }
    if (typeof si.is_free !== 'undefined') r.isFree = !!si.is_free;
    // 价格与折扣（best_purchase_option 结构与页面 SSR default_info 一致）
    var bpo = si.best_purchase_option;
    if (bpo) {
        var fp = (Number(bpo.final_price_in_cents) || 0) / 100;
        var op = (Number(bpo.original_price_in_cents) || 0) / 100;
        if (op <= 0) op = fp;
        var dp = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
        if (!isFinite(fp) || fp < 0) fp = 0;
        if (!isFinite(op) || op < 0) op = fp;
        if (!isFinite(dp) || dp < 0 || dp > 100) dp = 0;
        if (dp > 0 && dp < 100 && op <= fp) op = fp / (1 - dp / 100);
        r.finalPrice = Math.round(fp * 100) / 100;
        r.originalPrice = Math.round(op * 100) / 100;
        r.discountPct = dp;
        r.onSale = dp > 0 || !!(bpo.active_discounts && bpo.active_discounts.length);
        if (fp === 0 && dp === 0) r.isFree = true;
        r._priceKnown = true;
    }
    // 发售状态：release 子对象与顶层 is_coming_soon 互为冗余（实测：未发售=true，已发售无此键）
    var rel = si.release || null;
    var soon = (si.is_coming_soon === true) || (rel && rel.is_coming_soon === true);
    var rdTs = rel ? (Number(rel.steam_release_date) || 0) : 0;
    if (!soon && rdTs * 1000 > Date.now()) soon = true;
    if (rel || typeof si.is_coming_soon !== 'undefined') {
        r.isComingSoon = !!soon;
        r._releaseKnown = true;
        if (rdTs > 0) r.releaseDate = new Date(rdTs * 1000).toISOString().slice(0, 10);
    }
    return r;
}

// ===================== 共享冷却追踪（参考 sffxzzp Family Sharing Cooldown 追踪模式） =====================
// 冷却记录持久化到 GM_setValue，记录每次借出/归还时间戳，计算剩余冷却时间并以倒计时展示
var FA_COOLDOWN_KEY = 'faCooldownRegistry';
var FA_COOLDOWN_DURATION = 24 * 60 * 60; // 24 小时冷却期（秒）
function faCooldownLoad() {
    var cache = {};
    // 优先 IDB,GM 兜底
    try {
        var idbVal = faIDB.get(FA_COOLDOWN_KEY, null);
        if (idbVal && typeof idbVal === 'object') {
            cache = idbVal;
            return cache;
        }
    } catch (e) {}
    try {
        var raw = GM_getValue(FA_COOLDOWN_KEY);
        if (raw && typeof raw === 'object') {
            cache = raw;
            try { faIDB.set(FA_COOLDOWN_KEY, cache); } catch (e) {}
        }
    } catch (e) {}
    return cache;
}
function faCooldownSave(cache) {
    // IDB 优先 + GM 兜底
    try { faIDB.set(FA_COOLDOWN_KEY, cache || {}); } catch (e) {}
    try { GM_setValue(FA_COOLDOWN_KEY, cache || {}); } catch (e) {}
}
// 清理已过期的冷却记录（冷却结束时间 <= 当前时间 → 移除，自动移至"可借用"列表）
function faCooldownPrune() {
    var reg = faCooldownLoad();
    var now = Math.floor(Date.now() / 1000);
    var changed = false;
    for (var k in reg) {
        var r = reg[k];
        if (r && r.cooldownEndsAt && r.cooldownEndsAt <= now) {
            r.returnTime = r.cooldownEndsAt; // 记录归还时间戳
            delete reg[k];
            changed = true;
        }
    }
    if (changed) faCooldownSave(reg);
    return changed;
}
// 标记某游戏借出（启动 24h 冷却倒计时）
function faCooldownMarkBorrow(appid, name, borrower, owners) {
    var reg = faCooldownLoad();
    var now = Math.floor(Date.now() / 1000);
    reg[appid] = {
        appid: Number(appid),
        name: name || ('App ' + appid),
        borrower: borrower || '',
        borrowTime: now,            // 借出时间戳
        returnTime: 0,              // 归还时间戳（0 表示尚未归还）
        cooldownEndsAt: now + FA_COOLDOWN_DURATION, // 冷却结束时间
        owners: owners || [],
        lastUpdated: Date.now()
    };
    faCooldownSave(reg);
}
// 结束冷却（手动移除记录）
function faCooldownRemove(appid) {
    var reg = faCooldownLoad();
    if (reg[appid]) {
        reg[appid].returnTime = Math.floor(Date.now() / 1000);
        delete reg[appid];
        faCooldownSave(reg);
    }
}
// 格式化剩余冷却时间为 HH:MM:SS
function faCooldownFormat(sec) {
    if (sec <= 0) return '已结束';
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = Math.floor(sec % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

// ===================== DLC 拥有状态检查（参考 sffxzzp Store DLC Checker 折叠/筛选模式） =====================
// 在 store.steampowered.com/app/* 页面检测 DLC 列表，逐个调用 appuserdetails 检查拥有状态，
// 为已拥有 DLC 添加绿色勾选标记，默认折叠隐藏，提供"显示已拥有 DLC"/"仅显示未拥有"切换。
// 缓存到 GM_setValue（key: dlc_owned_{appid}，TTL 24 小时）
var FA_DLC_OWNED_TTL = 24 * 60 * 60 * 1000; // 24 小时
var _faDlcLastReq = 0;            // 上次请求时间戳（预留位限速）
var FA_DLC_REQ_INTERVAL = 1000;   // 请求间隔 1 秒
var _faDlcFilterSet = new Set();  // 共享默认 filter set，必须 new Set 实例，防止跨组件引用共享
// 读取单个 DLC 拥有状态缓存（key: dlc_owned_{appid}），返回 true/false/null
function faDlcOwnedGet(dlcAppid) {
    try {
        var rec = GM_getValue('dlc_owned_' + dlcAppid);
        if (rec && typeof rec === 'object' && rec.ts && (Date.now() - rec.ts < FA_DLC_OWNED_TTL)) {
            return rec.owned === true;
        }
    } catch (e) {}
    return null;
}
// 写入单个 DLC 拥有状态缓存
function faDlcOwnedSet(dlcAppid, owned) {
    try { GM_setValue('dlc_owned_' + dlcAppid, { owned: !!owned, ts: Date.now() }); } catch (e) {}
}
// 预留位限速：在 sleep 前更新 _faDlcLastReq，防止并发 worker 竞态同时触发请求
function faDlcThrottle() {
    var now = Date.now();
    var earliest = _faDlcLastReq + FA_DLC_REQ_INTERVAL;
    if (now >= earliest) {
        _faDlcLastReq = now; // 立即触发，占用当前槽位
        return Promise.resolve();
    }
    _faDlcLastReq = earliest; // 预留下一个槽位，再 sleep
    var wait = earliest - now;
    return new Promise(function(r) { setTimeout(r, wait); });
}
// 通过 appuserdetails 检查单个 DLC 拥有状态（不支持逗号分隔批量，必须逐个请求）
// URL 使用字符串拼接（不使用 new URL() 处理相对路径）
function faDlcCheckOwned(dlcAppid) {
    var cached = faDlcOwnedGet(dlcAppid);
    if (cached !== null) return Promise.resolve(cached);
    var reqUrl = 'https://store.steampowered.com/api/appuserdetails?appids=' + dlcAppid;
    return faDlcThrottle().then(function() {
        return faGmGetJson(reqUrl, 10000);
    }).then(function(resp) {
        var owned = false;
        try {
            var d = resp && resp[String(dlcAppid)];
            if (d && d.success && d.data) {
                // appuserdetails 返回 ownership/purchased 字段标识拥有状态
                owned = !!(d.data.owned === true || d.data.purchased || (d.data.ownership && d.data.ownership.owned));
            }
        } catch (e) { console.warn('[FA] DLC 拥有状态解析失败:', dlcAppid, e); }
        faDlcOwnedSet(dlcAppid, owned);
        return owned;
    });
}
// 应用拥有状态到 DLC 行（标记 + 可见性）
function faDlcApplyOwned(row, owned) {
    if (!row) return;
    row.setAttribute('data-fa-dlc-owned', owned ? '1' : '0');
    var mark = row.querySelector('.fa-dlc-owned-mark');
    if (mark) mark.style.display = owned ? 'inline' : 'none';
    faDlcApplyDlcVisibility();
}
// 根据 filter set 应用 DLC 行可见性（默认折叠已拥有）
function faDlcApplyDlcVisibility() {
    var showOwned = _faDlcFilterSet.has('show_owned');
    var onlyUnowned = _faDlcFilterSet.has('only_unowned');
    document.querySelectorAll('[data-fa-dlc-appid]').forEach(function(row) {
        var owned = row.getAttribute('data-fa-dlc-owned') === '1';
        var hide = false;
        if (owned && !showOwned) hide = true;   // 默认折叠已拥有 DLC
        if (owned && onlyUnowned) hide = true;   // "仅显示未拥有"时隐藏已拥有
        row.style.display = hide ? 'none' : '';
    });
}
// 更新 DLC 拥有状态汇总
function faDlcUpdateSummary() {
    var rows = document.querySelectorAll('[data-fa-dlc-appid]');
    var owned = 0, total = 0;
    rows.forEach(function(r) { total++; if (r.getAttribute('data-fa-dlc-owned') === '1') owned++; });
    var el = document.getElementById('fa_dlc_summary');
    if (el) el.textContent = '已拥有 ' + owned + ' / ' + total + ' 个 DLC';
}
// 绑定工具栏按钮（幂等）
function faDlcBindToolbar() {
    var toggleBtn = document.getElementById('fa_dlc_toggle_owned');
    var filterBtn = document.getElementById('fa_dlc_filter_unowned');
    if (toggleBtn && !toggleBtn.getAttribute('data-fa-bound')) {
        toggleBtn.setAttribute('data-fa-bound', '1');
        toggleBtn.addEventListener('click', function() {
            if (_faDlcFilterSet.has('show_owned')) { _faDlcFilterSet.delete('show_owned'); toggleBtn.classList.remove('active'); }
            else { _faDlcFilterSet.add('show_owned'); toggleBtn.classList.add('active'); }
            faDlcApplyDlcVisibility();
        });
    }
    if (filterBtn && !filterBtn.getAttribute('data-fa-bound')) {
        filterBtn.setAttribute('data-fa-bound', '1');
        filterBtn.addEventListener('click', function() {
            if (_faDlcFilterSet.has('only_unowned')) { _faDlcFilterSet.delete('only_unowned'); filterBtn.classList.remove('active'); }
            else { _faDlcFilterSet.add('only_unowned'); filterBtn.classList.add('active'); }
            faDlcApplyDlcVisibility();
        });
    }
}
// 处理 DLC 行列表：注入工具栏、DOM 预标记、3 并发 worker 逐个 API 检查
function faDlcProcessRows(dlcItems) {
    var dlcList = document.querySelector('#game_area_dlc_list, .game_area_dlc_list');
    if (!dlcList) return;
    // 注入工具栏（幂等）
    if (!document.getElementById('fa_dlc_toolbar')) {
        var toolbar = document.createElement('div');
        toolbar.id = 'fa_dlc_toolbar';
        toolbar.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 10px;margin-bottom:8px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.08);border-radius:8px;';
        toolbar.innerHTML = '<span style="font-size:12px;color:#8097a8;font-weight:600;">DLC 拥有状态</span>'
            + '<button id="fa_dlc_toggle_owned" class="fa-btn-green fa-btn-sm">显示已拥有 DLC</button>'
            + '<button id="fa_dlc_filter_unowned" class="fa-btn-green fa-btn-sm">仅显示未拥有</button>'
            + '<span id="fa_dlc_summary" style="font-size:11px;color:#64748b;margin-left:auto;"></span>';
        dlcList.parentNode.insertBefore(toolbar, dlcList);
    }
    // 初始化每行：添加"✓ 已拥有"标记容器
    dlcItems.forEach(function(item) {
        if (item.row.querySelector('.fa-dlc-owned-mark')) return;
        var mark = document.createElement('span');
        mark.className = 'fa-dlc-owned-mark';
        mark.style.cssText = 'display:none;margin-left:6px;font-size:11px;color:#5a8f3a;font-weight:600;vertical-align:middle;';
        mark.innerHTML = '✓ 已拥有';
        var label = item.row.querySelector('.game_area_dlc_name, .ds_flag, a') || item.row;
        label.appendChild(mark);
        item.row.setAttribute('data-fa-dlc-appid', item.appid);
        item.row.setAttribute('data-fa-dlc-owned', '0');
    });
    // DOM 快速预标记：Steam 原生 ds_owned 标识已拥有，直接写入缓存并应用
    dlcItems.forEach(function(item) {
        if (item.row.classList.contains('ds_owned') || item.row.querySelector('.ds_owned_flag')) {
            faDlcOwnedSet(item.appid, true);
            faDlcApplyOwned(item.row, true);
        }
    });
    // 3 个并发 worker 逐个请求 appuserdetails（请求间隔 1 秒，预留位限速）
    var idx = 0;
    var total = dlcItems.length;
    function worker() {
        if (idx >= total) return Promise.resolve();
        var item = dlcItems[idx++];
        // 已由 DOM 确认拥有的跳过 API 请求
        if (item.row.getAttribute('data-fa-dlc-owned') === '1') { return worker(); }
        return faDlcCheckOwned(item.appid).then(function(owned) {
            faDlcOwnedSet(item.appid, owned);
            faDlcApplyOwned(item.row, owned);
            faDlcUpdateSummary();
            return worker();
        });
    }
    var workers = [];
    for (var w = 0; w < 3; w++) workers.push(worker());
    Promise.all(workers).then(function() { faDlcUpdateSummary(); faDlcApplyDlcVisibility(); });
    faDlcBindToolbar();
    faDlcUpdateSummary();
    faDlcApplyDlcVisibility();
}
// DLC 拥有状态检查入口：在 app 页面检测 DLC 列表并启动检查
function faCheckDlcOwnership() {
    if (!url || !url.startsWith('store.steampowered.com/app/')) return;
    if (faAccountID == 0) return;
    _faDlcFilterSet = new Set(); // 每次进入页面重置 filter set 为新 Set 实例
    var started = false;
    function run() {
        var dlcList = document.querySelector('#game_area_dlc_list, .game_area_dlc_list');
        if (!dlcList) return;
        var rows = dlcList.querySelectorAll('.game_area_dlc_row');
        if (rows.length === 0) return;
        var dlcItems = [];
        rows.forEach(function(row) {
            var dsAppid = row.getAttribute('data-ds-appid');
            if (!dsAppid) return;
            var aid = Number(dsAppid.split(',')[0].trim());
            if (!aid || isNaN(aid)) return;
            dlcItems.push({ row: row, appid: aid });
        });
        if (dlcItems.length === 0) return;
        started = true;
        faDlcProcessRows(dlcItems);
    }
    run();
    // 覆盖懒加载：多次重试
    if (!started) {
        setTimeout(run, 1500);
        setTimeout(run, 3000);
        setTimeout(run, 5000);
    }
}

// readstorage —— 同步从 GM 读保证向后兼容,异步从 IDB 升级到最新数据
//   启动时序:
//     1) readstorage() 同步从 GM_getValue('saves') 读
//     2) faIDB.loadAll() 异步加载 IDB → 完成后覆盖 saves(取 IDB/GM 中 lastupDateTime 较新的)
//     3) faPCC.hydrate() 同步预热所有 fpcc_* 计算缓存到内存
//   设计原则:首次同步从 GM 读确保兼容(用户旧缓存立即可用),IDB 升级在后台进行,完成后内存切换引用
function readstorage(){
    let newsaves = {
        version : 20240501,
        familyGameList:{"GameList":[],"GameInfo":{}},
        familyInfo:{"family_groupid":null,
                    "family_name":null,
                    "family_member":[],
                    "steamIdtoName":{}},
        familyWishlist:{"GameList":[],"GameInfo":{}, "lastUpdated":0},
        lastupDateTime:0,
        steamid:"",
        settings:{isAutoScan:true, enableStoreMarking:true}
    }
    try{
        var save = GM_getValue('saves')
        if(save !== undefined){
            if(save.version == newsaves.version){
                saves = save
                // 向后兼容 — 已有用户可能没有 enableStoreMarking 字段，默认开启
                if (saves.settings && saves.settings.enableStoreMarking === undefined) {
                    saves.settings.enableStoreMarking = true;
                }
            }else{
                // 修复：版本不匹配时清除旧缓存并写入新空存档，避免下次读取仍报错
                isupdate=true
                GM_deleteValue('saves');
                saves = newsaves;
                GM_setValue('saves', newsaves);
                if(window.location.host == "store.steampowered.com"){
                    ShowConfirmDialog('脚本提示','脚本缓存列表结构升级，缓存的家庭库列表需要重新扫描！','扫描家庭库','稍后').done(()=>{scan(true)}).fail(()=>{
                        ShowAlertDialog('脚本提示','稍后可在Steam主页右上角「我的家庭库」入口手动扫描','好的')
                    })
                }else if(window.location.host == "keylol.com"){
                    if (save?.noPrompt == null || save?.noPrompt == false){
                        alert("家庭游戏标记脚本提示：脚本缓存列表结构升级，缓存的家庭库列表需要重新扫描，请进入steam商店页面按提示扫描！")
                        saves.noPrompt = true
                        savestorage()
                    }
                }
            }
        }else{
            if(window.location.host == "keylol.com"){
                alert("家庭游戏标记脚本提示：您好像是第一次启动脚本，请进入steam商店页面按提示扫描家庭库！")
            }
            isNewUser = true
            GM_setValue('saves',newsaves)
            saves = newsaves
        }
    }catch(e){
        // 修复：缓存数据损坏时，清除旧缓存并写入新的空存档，避免反复触发读取错误
        console.error('[家庭库脚本] 缓存读取异常，已清除旧缓存：', e);
        GM_deleteValue('saves');
        saves = newsaves;
        GM_setValue('saves', newsaves);
        isupdate = true;
        if(window.location.host == "store.steampowered.com"){
            ShowConfirmDialog('脚本提示','缓存数据异常已自动清除，需要重新扫描家庭库！','扫描家庭库','稍后').done(()=>{scan(true)}).fail(()=>{
                ShowAlertDialog('脚本提示','稍后可在Steam主页右上角「我的家庭库」入口手动扫描','好的')
            })
        }
    }
    // 启动 IDB 异步升级 — IDB 数据较新时覆盖 saves(不阻塞启动)
    faIDB.loadAll().then(function() {
        try {
            var idbSaves = faIDB.get('saves', null);
            if (idbSaves && idbSaves.version === saves.version && (idbSaves.lastupDateTime || 0) > (saves.lastupDateTime || 0)) {
                // IDB 数据更新,升级内存 saves
                saves = idbSaves;
                console.log('[FA] IDB saves 升级成功: ' + Object.keys(saves.familyGameList.GameInfo || {}).length + ' 款游戏, lastupDateTime=' + saves.lastupDateTime);
            } else if (idbSaves && idbSaves.version === saves.version && !saves.lastupDateTime) {
                // IDB 有但 GM 空(可能 IDB 在某次启动中写过)— 取 IDB
                saves = idbSaves;
            }
            // 同步预热所有 fpcc_* 计算缓存(0 延迟,首次切 tab 即命中)
            var pccCount = faPCC.hydrate();
            if (pccCount > 0) console.log('[FA] PCC hydrate 完成: ' + pccCount + ' 项已就绪');
            // 触发 IDB 升级完成事件(用于切 tab 时判断是否需要 patch)
            document.dispatchEvent(new CustomEvent('sffa:idb-ready', { detail: { pccCount: pccCount, savesUpdated: !!(idbSaves && idbSaves.lastupDateTime) } }));
        } catch (e) { console.warn('[FA] IDB 升级失败,继续使用 GM 数据:', e); }
    }).catch(function(e) { console.warn('[FA] IDB 加载失败,降级到纯 GM 模式:', e); });
}
// savestorage —— IDB + GM 双写,IDB 写入是异步非阻塞,GM 仍保留作为冷备
//   关键差异:之前每次 savestorage() 都会同步阻塞主线程(序列化整个 saves 写 GM)
//           新版 IDB 写入是异步,GM 兜底(若 IDB 写失败,GM 仍能恢复)
//   兼容性:旧版/跨版本仍能从 GM 读(降级)
function savestorage(isdelete){
    if(isdelete) {
        GM_deleteValue('saves');
        faIDB.remove('saves');
        saves = null;
        return;
    }
    // 优先写 IDB(异步,非阻塞),GM 同步写兜底
    // 注意:这里同步保留 GM_setValue 是为了兼容性 — 旧版用户/异常环境下仍能从 GM 读
    try { GM_setValue('saves', saves); } catch (e) { /* GM quota */ }
    // IDB 写入是异步(防 quota 错误同步阻塞)
    try { faIDB.set('saves', saves); } catch (e) { /* IDB 暂时不可用 */ }
}
function timestampToTime(timestamp) {
    if(timestamp == 0){return '无记录'}
    timestamp = timestamp ? timestamp : null;
    timestamp *= 1000
    let date = new Date(timestamp);//时间戳为10位需*1000，时间戳为13位的话不需乘1000
    let Y = date.getFullYear() + '-';
    let M = (date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1) + '-';
    let D = (date.getDate() < 10 ? '0' + date.getDate() : date.getDate()) + ' ';
    let h = (date.getHours() < 10 ? '0' + date.getHours() : date.getHours()) + ':';
    let m = (date.getMinutes() < 10 ? '0' + date.getMinutes() : date.getMinutes()) + ':';
    let s = date.getSeconds() < 10 ? '0' + date.getSeconds() : date.getSeconds();
    return Y + M + D + h + m + s;
}

// ===================== 加入家庭组冷却（默认 365 天） =====================
// 加入家庭组默认有一年冷却。已加入天数向下取整，当天加入为 0；
// 冷却剩余天数 = 365 - 已加入天数，满 365 天起显示无冷却。
// 未知加入时间不套用默认冷却。
var FA_FAMILY_JOIN_COOLDOWN_DAYS = 365;
function faMemberJoinCooldown(joinTimeSec, nowMs) {
    if (!joinTimeSec || joinTimeSec <= 0) {
        return { joinDays: 0, cooldownDays: 0 };
    }
    var now = (typeof nowMs === 'number') ? nowMs : Date.now();
    var elapsed = now - joinTimeSec * 1000;
    if (elapsed < 0) elapsed = 0;
    var joinDays = Math.floor(elapsed / 86400000);
    var cooldownDays = FA_FAMILY_JOIN_COOLDOWN_DAYS - joinDays;
    if (cooldownDays < 0) cooldownDays = 0;
    return { joinDays: joinDays, cooldownDays: cooldownDays };
}

// ===================== 仪表计算辅助（热力图 path 合并 / 散点抽样） =====================
function faHmLevelIndex(count, maxDaily) {
    if (!count) return 0;
    if (maxDaily <= 5) {
        if (count === 1) return 1;
        if (count === 2) return 2;
        if (count <= 3) return 3;
        if (count <= 4) return 4;
        return 5;
    }
    var ratio = count / maxDaily;
    if (ratio <= 0.1) return 1;
    if (ratio <= 0.25) return 2;
    if (ratio <= 0.5) return 3;
    if (ratio <= 0.75) return 4;
    return 5;
}
function faHmThresholdLabels(max) {
    if (!max || max <= 5) return ['1', '2', '3', '4', '5+'];
    return ['≤' + Math.ceil(max * 0.1), '≤' + Math.ceil(max * 0.25), '≤' + Math.ceil(max * 0.5), '≤' + Math.ceil(max * 0.75), '>' + Math.ceil(max * 0.75)];
}
// 把日历格子收成按颜色分组的 path。DOM 节点从“一天一个 rect”降到最多 6 条 path。
function faPackHeatmapCells(gridKeys, dayMap, colors, geom, showNums) {
    var cellSize = geom.cellSize, cellStep = geom.cellStep, labelW = geom.labelW, topH = geom.topH;
    var nColors = colors.length || 1;
    var buckets = [];
    for (var c = 0; c < nColors; c++) buckets.push([]);
    var maxDaily = 0, total = 0, span = 0, nonZero = 0, firstKey = '', lastKey = '';
    for (var i = 0; i < gridKeys.length; i++) {
        var gk = gridKeys[i];
        if (!gk.inRange) continue;
        span++;
        var cnt = dayMap[gk.key] || 0;
        if (cnt > 0) {
            nonZero++;
            total += cnt;
            if (cnt > maxDaily) maxDaily = cnt;
            if (!firstKey) firstKey = gk.key;
            lastKey = gk.key;
        }
    }
    var allowNums = !!showNums && nonZero > 0 && nonZero <= 520;
    var texts = [];
    var counts = [];
    for (var j = 0; j < gridKeys.length; j++) {
        var g2 = gridKeys[j];
        if (!g2.inRange) continue;
        var cnt2 = dayMap[g2.key] || 0;
        var idx = faHmLevelIndex(cnt2, maxDaily);
        if (idx >= nColors) idx = nColors - 1;
        var x = labelW + g2.w * cellStep;
        var y = topH + g2.d * cellStep;
        buckets[idx].push('M' + x + ' ' + y + 'h' + cellSize + 'v' + cellSize + 'h-' + cellSize + 'z');
        if (cnt2 > 0) {
            counts.push(g2.key + ':' + cnt2);
            if (allowNums && cellSize >= 12) {
                texts.push('<text class="fa-hm-num" x="' + (x + cellSize / 2) + '" y="' + (y + Math.round(cellSize * 0.78)) + '" text-anchor="middle" font-size="' + Math.max(7, Math.floor(cellSize * 0.55)) + '" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.6" paint-order="stroke" pointer-events="none">' + cnt2 + '</text>');
            }
        }
    }
    var pathsHtml = '';
    for (var b = 0; b < buckets.length; b++) {
        if (!buckets[b].length) continue;
        pathsHtml += '<path fill="' + colors[b] + '" d="' + buckets[b].join('') + '"></path>';
    }
    return {
        pathsHtml: pathsHtml, textsHtml: texts.join(''), countsAttr: counts.join(','),
        total: total, maxDaily: maxDaily, span: span, nonZero: nonZero,
        firstKey: firstKey, lastKey: lastKey, numsOmitted: nonZero > 520
    };
}
// 散点超过上限时保留踩雷区（高价低时长）和高时长样本，避免几千个 circle 撑爆主线程。
function faThinScatterPoints(points, cap) {
    cap = cap || 320;
    if (!points || points.length <= cap) return { points: points || [], total: points ? points.length : 0, sampled: false };
    var regret = [], rest = [];
    for (var i = 0; i < points.length; i++) {
        var d = points[i];
        if (d.price >= 100 && d.playtime < 10) regret.push(d);
        else rest.push(d);
    }
    var regretCap = Math.min(regret.length, Math.floor(cap * 0.25));
    if (regret.length > regretCap) {
        regret.sort(function(a, b) { return b.price - a.price; });
        regret = regret.slice(0, regretCap);
    }
    rest.sort(function(a, b) { return b.playtime - a.playtime; });
    var keep = cap - regret.length;
    if (rest.length > keep) rest = rest.slice(0, keep);
    return { points: regret.concat(rest), total: points.length, sampled: true };
}

// ===================== 高级分析函数 =====================

// 性能优化：单次遍历 gameInfo，同时计算家庭整体 + 各成员热力图数据
// 避免对每个成员都遍历全部 gameInfo（N成员 × M游戏 → 1 × M）
// 接入 faComputedCache + faPCC — 切 heatmap tab 不重算,跨 session 复用
var _faObjKeyCount = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
function faInventorySig(members, gameInfo, includeDay, allowZeroTs) {
    if (typeof saves === 'undefined' || !saves || (!allowZeroTs && !saves.lastupDateTime)) return null;
    var count = 0;
    if (gameInfo && typeof gameInfo === 'object') {
        count = _faObjKeyCount ? _faObjKeyCount.get(gameInfo) : undefined;
        if (count === undefined) {
            count = Object.keys(gameInfo).length;
            if (_faObjKeyCount) _faObjKeyCount.set(gameInfo, count);
        }
    }
    var sids = [];
    members = Array.isArray(members) ? members : [];
    for (var i = 0; i < members.length; i++) sids.push(String(members[i].steamid));
    var sig = saves.lastupDateTime + '|' + count + '|' + sids.join(',');
    if (includeDay) sig += '|' + new Date().toISOString().slice(0, 10);
    return sig;
}
function computeAllHeatmaps(gameInfo, members) {
    var key = faInventorySig(members, gameInfo, false);
    if (key) {
        // 先查会话内缓存(快速路径,同步)
        var cached = faComputedCache.get('heatmap_' + key);
        if (cached) return cached;
        // 跨 session:faPCC 持久化层(IDB 落盘)
        var computed = faPCC.getOrComputeSync('fa_heatmap', 2, key, function() {
            return _computeAllHeatmapsRaw(gameInfo, members);
        });
        faComputedCache.set('heatmap_' + key, computed);
        return computed;
    }
    return _computeAllHeatmapsRaw(gameInfo, members);
}
function _computeAllHeatmapsRaw(gameInfo, members) {
    var familyDayMap = {};
    var memberDayMaps = {};
    var memberStat = {};
    var familyMin = 0, familyMax = 0, familyN = 0;
    members.forEach(function(m) {
        var map = {};
        memberDayMaps[m.steamid] = map;
        memberDayMaps[String(m.steamid)] = map;
        memberStat[String(m.steamid)] = { min: 0, max: 0, n: 0 };
    });
    for (var appid in gameInfo) {
        var gi = gameInfo[appid];
        var t = gi.time;
        if (!t || t <= 0) continue;
        var d = new Date(t * 1000);
        var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        familyDayMap[key] = (familyDayMap[key] || 0) + 1;
        if (!familyN || t < familyMin) familyMin = t;
        if (t > familyMax) familyMax = t;
        familyN++;
        var owners = gi.owners;
        if (!owners) continue;
        for (var oi = 0; oi < owners.length; oi++) {
            var sid = owners[oi];
            var mm = memberDayMaps[sid] || memberDayMaps[String(sid)];
            if (!mm) continue;
            mm[key] = (mm[key] || 0) + 1;
            var st = memberStat[String(sid)];
            if (!st) continue;
            if (!st.n || t < st.min) st.min = t;
            if (t > st.max) st.max = t;
            st.n++;
        }
    }
    function buildResult(dayMap, minT, maxT, n) {
        if (!n) return null;
        var maxDaily = 0, total = 0;
        for (var k in dayMap) { var v = dayMap[k]; if (v > maxDaily) maxDaily = v; total += v; }
        var spanDays = Math.max(1, Math.ceil((maxT - minT) / 86400) + 1);
        return { dayMap: dayMap, maxDaily: maxDaily, total: total, avgDaily: total / spanDays, firstTs: minT, lastTs: maxT };
    }
    var familyHm = buildResult(familyDayMap, familyMin, familyMax, familyN);
    var memberHms = {};
    members.forEach(function(m) {
        var st = memberStat[String(m.steamid)];
        var built = buildResult(memberDayMaps[m.steamid], st.min, st.max, st.n);
        memberHms[m.steamid] = built;
        memberHms[String(m.steamid)] = built;
    });
    var result = { family: familyHm, members: memberHms };
    // 同时写入会话内缓存(快速路径),供同 session 二次访问直接命中
    var cacheKey = faInventorySig(members, gameInfo, false);
    if (cacheKey) faComputedCache.set('heatmap_' + cacheKey, result);
    return result;
}

function computeMemberActivity(familyInfo, gameInfo) {
    var key = faInventorySig((familyInfo && familyInfo.family_member) || [], gameInfo, true);
    if (!key) return _computeMemberActivityRaw(familyInfo, gameInfo);
    var ck = 'activity_' + key;
    var cached = faComputedCache.get(ck);
    if (cached) return cached;
    var res = faPCC.getOrComputeSync('fa_member_activity', 2, key, function () {
        return _computeMemberActivityRaw(familyInfo, gameInfo);
    });
    faComputedCache.set(ck, res);
    return res;
}
function _computeMemberActivityRaw(familyInfo, gameInfo) {
    var members = (familyInfo && Array.isArray(familyInfo.family_member)) ? familyInfo.family_member : [];
    var idMap = (familyInfo && familyInfo.steamIdtoName) ? familyInfo.steamIdtoName : {};
    var nowSec = Date.now() / 1000;
    var result = { members: [], activeCount: 0, warmCount: 0, coldCount: 0, dormantCount: 0, healthScore: 0, statusLabels: { active: '活跃', warm: '温热', cold: '冷淡', dormant: '沉睡' } };
    var nameOf = function(m) { return m.userName || idMap[m.steamid] || idMap[String(m.steamid)] || ('ID:' + String(m.steamid).slice(-4)); };
    // 一次扫描库存。旧实现是成员 × 全库，并且 Math.max.apply 在游戏很多时会爆调用栈。
    var slots = {};
    var orderSlots = [];
    members.forEach(function(m) {
        var slot = { steamid: m.steamid, name: nameOf(m), games: 0, min: 0, max: 0 };
        slots[String(m.steamid)] = slot;
        orderSlots.push(slot);
    });
    for (var appid in gameInfo) {
        var gi = gameInfo[appid];
        var owners = gi && gi.owners;
        if (!owners) continue;
        for (var oi = 0; oi < owners.length; oi++) {
            var slot = slots[String(owners[oi])];
            if (!slot) continue;
            slot.games++;
            if (gi.time > 0) {
                if (!slot.min || gi.time < slot.min) slot.min = gi.time;
                if (gi.time > slot.max) slot.max = gi.time;
            }
        }
    }
    orderSlots.forEach(function(slot) {
        var sid = slot.steamid, games = slot.games;
        var latestTime = slot.max > 0 ? slot.max : -1;
        var firstTime = slot.min > 0 ? slot.min : -1;
        var daysSinceLatest = latestTime > 0 ? Math.floor((nowSec - latestTime) / 86400) : -1;
        var status, statusLabel;
        if (daysSinceLatest < 0) { status = 'dormant'; statusLabel = '从未入库'; result.dormantCount++; }
        else if (daysSinceLatest < 14) { status = 'active'; statusLabel = '活跃'; result.activeCount++; }
        else if (daysSinceLatest < 60) { status = 'warm'; statusLabel = '温热'; result.warmCount++; }
        else if (daysSinceLatest < 180) { status = 'cold'; statusLabel = '冷淡'; result.coldCount++; }
        else { status = 'dormant'; statusLabel = '沉睡'; result.dormantCount++; }
        var libMonths = firstTime > 0 ? Math.max(1, (nowSec - firstTime) / 2592000) : 1;
        result.members.push({ steamid: sid, name: slot.name, total: games, latestTime: latestTime, daysSinceLatest: daysSinceLatest, status: status, statusLabel: statusLabel, monthlyAvg: (games / libMonths).toFixed(1) });
    });
    var scoreMap = { active: 100, warm: 75, cold: 50, dormant: 25 };
    var totalScore = 0, cnt = 0;
    result.members.forEach(function(m) { totalScore += scoreMap[m.status]; cnt++; });
    result.healthScore = cnt > 0 ? Math.round(totalScore / cnt) : 0;
    var order = { active: 0, warm: 1, cold: 2, dormant: 3 };
    result.members.sort(function(a, b) { return order[a.status] - order[b.status] || b.total - a.total; });
    var cacheKey = faInventorySig(members, gameInfo, true);
    if (cacheKey) faComputedCache.set('activity_' + cacheKey, result);
    return result;
}

// ═══════════════ v2.39 成员贡献打分（纯函数区 · 开始） ═══════════════
// 计分口径借鉴 BYWled《Steam 家庭库统计》v1.0.0（GPL-3.0，ScriptCat 8842）：
//   weight = 3.4 - 0.4 × 持有者数（1 人独占 3.0 → 6 人共有 1.0，下限 1）。
//   上游靠逐卡 hover 伪造事件链抓 DOM 归属，本脚本**不借鉴该实现** ——
//   GameInfo[appid].owners 已是 /um/FamilyGroups/GetSharedLibraryApps 的权威 steamid 归属数组，
//   打分因此是零网络、零 DOM 的纯计算，也不会因 Steam 改版类名而失效。
// 本区不碰 DOM / 不发请求 / 不读 GM 存储，便于门禁直接 eval 断言。
var FA_SCORE_MODES = ['count', 'value', 'playtime'];
var FA_SCORE_MODE_LABELS = { count: '人数权重', value: '价值加权', playtime: '时长加权' };
var FA_SCORE_WEIGHT_BASE = 3.4;   // 1 人持有时的基准权重
var FA_SCORE_WEIGHT_STEP = 0.4;   // 每多 1 位持有者扣减
var FA_SCORE_WEIGHT_MIN = 1;      // 权重下限（6 人共有 = 1.0）

// 单款游戏的持有权重：n <= 0 → 0；否则 max(1, round2(3.4 - 0.4 × n))
function faScoreWeight(ownerCount) {
    var n = Number(ownerCount) || 0;
    if (n <= 0) return 0;
    var w = FA_SCORE_WEIGHT_BASE - FA_SCORE_WEIGHT_STEP * n;
    if (w < FA_SCORE_WEIGHT_MIN) w = FA_SCORE_WEIGHT_MIN;
    return Math.round(w * 100) / 100;
}

// 口径白名单：非法值一律回落默认 count（防止 GM 存储被写入脏值）
function faScoreNormalizeMode(mode) {
    return FA_SCORE_MODES.indexOf(mode) >= 0 ? mode : 'count';
}

function faScoreRound2(v) {
    return Math.round((Number(v) || 0) * 100) / 100;
}

// 计算成员得分。
// opts: { gameInfo, members, idMap, mode, priceData, playtimeData }
//   gameInfo     : { appid: { name, owners:[steamid], time } } —— owners 为权威归属
//   members      : [{ steamid, userName }]（可为空；owners 里出现的 sid 也会补行）
//   priceData    : { appid: { originalPrice, finalPrice, isFree } }（value 口径必需）
//   playtimeData : { appid: { total, recent, members:{ sid: 分钟 } } }（playtime 口径必需）
// 口径：
//   count    得分 = Σ weight(n)                          —— 参考脚本原口径
//   value    得分 = Σ weight(n) × 原价（免费 / 无价不计分）—— 衡量贡献的库价值
//   playtime 得分 = Σ weight(n) × 该成员在该游戏的时长(小时) —— 衡量「独占且真玩」
// 返回 { mode, label, available, reason, totalGames, scoredGames, skippedFree,
//        skippedNoPrice, skippedNoPlaytime, rows:[{sid,name,count,exclusive,ratio,score}], totalScore }
function faComputeMemberScores(opts) {
    opts = opts || {};
    var gameInfo = opts.gameInfo || {};
    var members = Array.isArray(opts.members) ? opts.members : [];
    var idMap = opts.idMap || {};
    var mode = faScoreNormalizeMode(opts.mode);
    var priceData = opts.priceData || null;
    var playtimeData = opts.playtimeData || null;

    var rowsBySid = {};
    var order = [];
    function ensureRow(sid) {
        var key = String(sid);
        if (!rowsBySid[key]) {
            rowsBySid[key] = { sid: sid, name: idMap[sid] || ('ID:' + key.slice(-4)), count: 0, exclusive: 0, score: 0 };
            order.push(key);
        }
        return rowsBySid[key];
    }
    members.forEach(function (m) {
        if (!m || m.steamid === undefined || m.steamid === null) return;
        var row = ensureRow(m.steamid);
        if (m.userName) row.name = m.userName;
    });

    var totalGames = 0, scoredGames = 0, skippedFree = 0, skippedNoPrice = 0, skippedNoPlaytime = 0;
    var appids = Object.keys(gameInfo);
    for (var i = 0; i < appids.length; i++) {
        var appid = appids[i];
        var info = gameInfo[appid];
        if (!info) continue;
        totalGames++;
        var owners = Array.isArray(info.owners) ? info.owners : [];
        var n = owners.length;
        if (n === 0) continue;   // 无归属信息：不猜、不计分
        var weight = faScoreWeight(n);
        var factor = 1;
        if (mode === 'value') {
            var pr = priceData ? priceData[appid] : null;
            if (pr && pr.isFree) { skippedFree++; continue; }   // 与参考脚本一致：免费游戏不计分
            var price = pr ? (Number(pr.originalPrice) || Number(pr.finalPrice) || 0) : 0;
            if (!(price > 0)) { skippedNoPrice++; continue; }
            factor = price;
        } else if (mode === 'playtime') {
            var pt = playtimeData ? playtimeData[appid] : null;
            // members 缺失 / 空对象（v2.39 前旧格式缓存 expand 出 members:{}）/
            //   全员 0 分钟 → 一律视为「无时长」跳过。旧判定只挡 !pt || !pt.members，
            //   旧格式缓存会把整库计成「已计分但 0 分」（计分游戏 6126 · 得分全 0.00 的误导视图）。
            var hasMinutes = false;
            if (pt && pt.members) {
                for (var mo = 0; mo < n; mo++) {
                    if ((Number(pt.members[owners[mo]]) || 0) > 0) { hasMinutes = true; break; }
                }
            }
            if (!hasMinutes) { skippedNoPlaytime++; continue; }
        }
        scoredGames++;
        for (var o = 0; o < n; o++) {
            var sid = owners[o];
            var row = ensureRow(sid);
            row.count++;
            if (n === 1) row.exclusive++;
            var f = factor;
            if (mode === 'playtime') {
                f = (Number(playtimeData[appid].members[sid]) || 0) / 60;   // 分钟 → 小时
            }
            row.score += weight * f;
        }
    }

    var rows = order.map(function (key) {
        var r = rowsBySid[key];
        return {
            sid: r.sid,
            name: r.name,
            count: r.count,
            exclusive: r.exclusive,
            ratio: scoredGames > 0 ? r.count / scoredGames : 0,
            score: faScoreRound2(r.score)
        };
    });
    // 得分降序 → 持有数降序 → 名称升序（保证同分时顺序稳定）
    rows.sort(function (a, b) {
        return (b.score - a.score) || (b.count - a.count) || (a.name < b.name ? -1 : (a.name > b.name ? 1 : 0));
    });

    var totalScore = 0;
    rows.forEach(function (r) { totalScore += r.score; });

    var available = true, reason = '';
    if (mode === 'value' && !priceData) {
        available = false; reason = '缺少价格数据';
    } else if (mode === 'playtime' && !playtimeData) {
        available = false; reason = '缺少游玩时长数据';
    } else if (totalGames > 0 && scoredGames === 0) {
        available = false;
        reason = mode === 'value' ? '价格数据尚未覆盖家庭库游戏'
            : (mode === 'playtime' ? '时长数据尚未覆盖家庭库游戏' : '家庭库暂无带归属信息的游戏');
    }

    return {
        mode: mode,
        label: FA_SCORE_MODE_LABELS[mode],
        available: available,
        reason: reason,
        totalGames: totalGames,
        scoredGames: scoredGames,
        skippedFree: skippedFree,
        skippedNoPrice: skippedNoPrice,
        skippedNoPlaytime: skippedNoPlaytime,
        rows: rows,
        totalScore: faScoreRound2(totalScore)
    };
}

// 打分表 → CSV 行（含表头）
function faScoreCsvRows(result) {
    var rows = [['成员', '持有', '独占', '占比', '得分', '计分口径']];
    var list = (result && result.rows) ? result.rows : [];
    var label = (result && result.label) ? result.label : '';
    list.forEach(function (r) {
        rows.push([r.name, String(r.count), String(r.exclusive), (r.ratio * 100).toFixed(1) + '%', r.score.toFixed(2), label]);
    });
    return rows;
}

// RFC4180 转义：含逗号 / 引号 / 换行时加引号并把引号翻倍
function faScoreCsvEscape(field) {
    var s = String(field === undefined || field === null ? '' : field);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
}

function faScoreCsvText(result) {
    return faScoreCsvRows(result).map(function (r) { return r.map(faScoreCsvEscape).join(','); }).join('\r\n');
}
// ═══════════════ v2.39 成员贡献打分（纯函数区 · 结束） ═══════════════

// 共同游戏矩阵结果缓存 —— 库存未变化（扫描时间+游戏数+成员列表指纹一致）时直接复用，无需重复计算
// 升级为 faComputedCache + faPCC 双层缓存(会话内 + 跨 session)
var faOverlapMatrixCache = { key: null, result: null };

// 生成库存指纹作为缓存键（扫描时间 + 游戏总数 + 成员 steamid 列表）

// 计算成员共同游戏矩阵
// 参考 steam-friend-manager 优化算法，改用反向索引法重写：
//   仅遍历一次全部游戏的 owners，对每对共拥成员递增计数，独占游戏自动跳过；
//   复杂度由原 O(n × G + n² × k)（k 为成员人均游戏数）降为 O(G × avg_owners²)，
//   家庭组最多 6 人（owners² ≤ 36），成员游戏数量再多也不会导致计算次数几何式增长。
// 双层缓存 — faComputedCache 会话内快速路径 + faPCC 跨 session 持久化
// 返回结构保持不变：{ matrix, pairs }
function computeMemberOverlapMatrix(gameInfo, members, idMap) {
    var key = faInventorySig(members, gameInfo, false, true);
    // 旧 session 内缓存(保留,快速路径)
    if (faOverlapMatrixCache.key === key && faOverlapMatrixCache.result) {
        return faOverlapMatrixCache.result;
    }
    // 会话内缓存(快速路径)
    var cached = faComputedCache.get('overlap_' + key);
    if (cached) {
        faOverlapMatrixCache.key = key;
        faOverlapMatrixCache.result = cached;
        return cached;
    }
    // 跨 session 持久化(签名匹配直接命中,无需遍历 gameInfo)
    var result = faPCC.getOrComputeSync('fa_overlap_matrix', 1, key, function() {
        return _computeMemberOverlapMatrixRaw(gameInfo, members, idMap);
    });
    faOverlapMatrixCache.key = key;
    faOverlapMatrixCache.result = result;
    faComputedCache.set('overlap_' + key, result);
    return result;
}
function _computeMemberOverlapMatrixRaw(gameInfo, members, idMap) {
    var n = members.length;
    var matrix = [];
    for (var i = 0; i < n; i++) matrix.push(new Array(n).fill(0));
    // steamid → 成员索引
    var memberIdx = {};
    members.forEach(function(m, i) { memberIdx[m.steamid] = i; });
    // 遍历游戏，仅处理共拥游戏（owners.length >= 2）
    for (var appid in gameInfo) {
        var owners = gameInfo[appid].owners;
        if (!owners || owners.length < 2) continue;
        // 映射 owner steamid → 成员索引
        var idxs = [];
        for (var o = 0; o < owners.length; o++) {
            var idx = memberIdx[owners[o]];
            if (idx !== undefined) idxs.push(idx);
        }
        // 对每对共拥成员递增矩阵
        for (var i = 0; i < idxs.length; i++) {
            for (var j = i + 1; j < idxs.length; j++) {
                matrix[idxs[i]][idxs[j]]++;
                matrix[idxs[j]][idxs[i]]++;
            }
        }
    }
    var nameOf = function(m) { return m.userName || (idMap && idMap[m.steamid]) || ('ID:' + String(m.steamid).slice(-4)); };
    var pairs = [];
    for (var i = 0; i < n; i++) {
        for (var j = i + 1; j < n; j++) {
            pairs.push({ a: i, b: j, aName: nameOf(members[i]), bName: nameOf(members[j]), sharedGames: matrix[i][j] });
        }
    }
    pairs.sort(function(a, b) { return b.sharedGames - a.sharedGames; });
    return { matrix: matrix, pairs: pairs };
}

// 计算成员雷达数据（归一化 0-1）
// 接入 faComputedCache + faPCC — 切 member tab 不重算
function computeMemberRadar(gameInfo, members, idMap) {
    var key = faInventorySig(members, gameInfo, false);
    if (key) {
        var cached = faComputedCache.get('radar_' + key);
        if (cached) return cached;
        return faPCC.getOrComputeSync('fa_member_radar', 2, key, function() {
            return _computeMemberRadarRaw(gameInfo, members, idMap);
        });
    }
    return _computeMemberRadarRaw(gameInfo, members, idMap);
}
function _computeMemberRadarRaw(gameInfo, members, idMap) {
    var nowSec = Date.now() / 1000;
    var nameOf = function(m) { return m.userName || (idMap && (idMap[m.steamid] || idMap[String(m.steamid)])) || ('ID:' + String(m.steamid).slice(-4)); };
    var slots = {};
    var raw = members.map(function(m) {
        var slot = { name: nameOf(m), total: 0, solo: 0, shared: 0, first: 0 };
        slots[String(m.steamid)] = slot;
        return slot;
    });
    for (var appid in gameInfo) {
        var g = gameInfo[appid];
        var owners = g && g.owners;
        if (!owners || !owners.length) continue;
        var soloGame = owners.length === 1;
        for (var oi = 0; oi < owners.length; oi++) {
            var slot = slots[String(owners[oi])];
            if (!slot) continue;
            slot.total++;
            if (soloGame) slot.solo++; else slot.shared++;
            if (g.time > 0 && (!slot.first || g.time < slot.first)) slot.first = g.time;
        }
    }
    raw.forEach(function(r) {
        var firstTime = r.first || nowSec;
        var libMonths = Math.max(1, (nowSec - firstTime) / 2592000);
        r.monthlyAvg = r.total / libMonths;
        r.shareRate = r.total > 0 ? r.shared / r.total : 0;
        r.libAge = (nowSec - firstTime) / 2592000;
    });
    var maxT = 1, maxS = 1, maxSh = 1, maxM = 0.0001, maxA = 0.0001;
    raw.forEach(function(r) { if (r.total > maxT) maxT = r.total; if (r.solo > maxS) maxS = r.solo; if (r.shared > maxSh) maxSh = r.shared; if (r.monthlyAvg > maxM) maxM = r.monthlyAvg; if (r.libAge > maxA) maxA = r.libAge; });
    var result = raw.map(function(r) {
        return { name: r.name, totalGames: r.total / maxT, soloCount: r.solo / maxS, sharedCount: r.shared / maxSh, monthlyAvg: r.monthlyAvg / maxM, shareRate: r.shareRate, libraryAge: r.libAge / maxA };
    });
    var cacheKey = faInventorySig(members, gameInfo, false);
    if (cacheKey) faComputedCache.set('radar_' + cacheKey, result);
    return result;
}

// ==================== 「加入预测」模块（借鉴 steam-family-fit-analyzer） ====================
// 借鉴来源：https://github.com/iMoonDay/steam-family-fit-analyzer （MIT License / iMoonDay）
// 借鉴内容：
//   ① 目标账号输入解析（SteamID64 / 好友码 / 个人主页链接 / 自定义 URL / vanity）
//   ② 当前家庭共享库 vs 目标账号库的三分类对比（新增 / 重复 / 本人已拥有）
//   ③ 批量家庭共享支持判定（IStoreBrowseService 的 categories.feature_categoryids 含 62）
//   ④ 多目标账号合并去重 + 分析历史
// 刻意不照搬上游的三点（上游方案在本仓上下文里是坑）：
//   ✗ 上游抓目标账号游戏库强制要 Steam Web API Key（GetOwnedGames/v0001?key=）。
//     本模块主路径改走浏览器登录态 token（GetOwnedGames/v1?access_token=）→ 免 Key；
//     API Key 仅作可选兜底（用户自填，存在设置里）。
//   ✗ 上游「史低价」依赖 IsThereAnyDeal API Key。本模块沿用本脚本既有商店现价/原价口径，
//     不引入新的 Key 依赖。
//   ✗ steamcommunity.com/profiles/*/games?xml=1 实测未登录会 302 跳登录，不是免 Key 通路；
//     仅作为带 Cookie 的末位兜底。真正免 Key 的 vanity 解析走 /id/<vanity>/?xml=1（实测 200）。
// ───────────────────────── 纯函数区（无副作用，可在 vm 中直接断言） ─────────────────────────

// feature_categoryids 含此值 = 该条目支持家庭共享。
// 实测（2026-11-28）：GetItems 的 feature_categoryids 含 62 ⟺ store appdetails 的
// categories[].id==62（"家庭共享"），两条口径逐条一致（HL2/TF2/CS2/GTA5 传承版等 12 款抽样）。
var FA_FIT_SHARE_CATEGORY_ID = 62;
var FA_FIT_SID64_BASE = '76561197960265728';  // 个人账号 SteamID64 基址
var FA_FIT_ACCOUNTID_MAX = '4294967295';      // accountid32 上限
var FA_FIT_APIKEY_KEY = 'faFitApiKey';         // GM 键：可选 Steam Web API Key
var FA_FIT_HISTORY_KEY = 'faFitHistory';       // GM 键：分析历史
var FA_FIT_HISTORY_MAX = 12;                  // 历史条数上限

// 十进制字符串比较（a<b → -1，a>b → 1，相等 → 0）。前导零按数值语义忽略。
function faFitCmpDec(a, b) {
    a = String(a == null ? '' : a).replace(/^0+(?=\d)/, '');
    b = String(b == null ? '' : b).replace(/^0+(?=\d)/, '');
    if (a.length !== b.length) return a.length < b.length ? -1 : 1;
    if (a === b) return 0;
    return a < b ? -1 : 1;
}

// 十进制字符串加法。
// ★ 为什么要自己写：SteamID64 ≈ 7.66e16 > 2^53，Number 存不下末几位，
//   算出来的 sid64 会指向不存在的账号 → profile XML 404 / 头像永远空。
//   这里纯字符串进位，不碰浮点。
function faFitAddDec(a, b) {
    a = String(a == null ? '' : a);
    b = String(b == null ? '' : b);
    var i = a.length - 1, j = b.length - 1, carry = 0, out = '';
    while (i >= 0 || j >= 0 || carry) {
        var s = carry;
        if (i >= 0) { s += a.charCodeAt(i) - 48; i--; }
        if (j >= 0) { s += b.charCodeAt(j) - 48; j--; }
        out = String(s % 10) + out;
        carry = s >= 10 ? 1 : 0;
    }
    return out.replace(/^0+(?=\d)/, '');
}

// 好友码（accountid32）→ SteamID64。字符串运算，规避 2^53 精度丢失。
function faFitFriendCodeToSid64(code) {
    var s = String(code == null ? '' : code).trim();
    if (!/^\d{1,10}$/.test(s)) throw new Error('好友码格式不正确（应为纯数字，最多 10 位）');
    s = s.replace(/^0+(?=\d)/, '');
    if (faFitCmpDec(s, FA_FIT_ACCOUNTID_MAX) > 0) throw new Error('好友码超出有效范围');
    return faFitAddDec(FA_FIT_SID64_BASE, s);
}

// 输入解析 → { steamid64 } 或 { vanity }。支持 SteamID64 / 好友码 / 主页链接 / 自定义 URL。
function faFitParseTargetInput(raw) {
    var input = String(raw == null ? '' : raw).trim();
    if (!input) throw new Error('请输入目标账号');
    // 17 位 SteamID64 —— 必须排在纯数字分支之前
    if (/^\d{17}$/.test(input)) return { steamid64: input, source: 'steamid64' };
    // 其余纯数字 → 好友码
    if (/^\d+$/.test(input)) return { steamid64: faFitFriendCodeToSid64(input), source: 'friendCode' };
    var m = input.match(/\/profiles\/(\d{17})/);
    if (m) return { steamid64: m[1], source: 'profileUrl' };
    m = input.match(/\/id\/([A-Za-z0-9_-]{2,64})/);
    if (m) return { vanity: m[1], source: 'vanityUrl' };
    var vanity = input.replace(/^@/, '');
    if (/^[A-Za-z0-9_-]{2,64}$/.test(vanity)) return { vanity: vanity, source: 'vanity' };
    throw new Error('无法识别该账号格式（支持 SteamID64 / 好友码 / 主页链接 / 自定义 URL）');
}

// 多账号拆分（空格分隔）
function faFitSplitInputs(raw) {
    var parts = String(raw == null ? '' : raw).split(/\s+/).filter(Boolean);
    if (!parts.length) throw new Error('请至少输入一个目标账号');
    return parts;
}

// 三分类对比：
//   new   = 家庭共享库没有，且本人也没拥有 → 真正的新增
//   dup   = 家庭共享库已有 → 重复
//   owned = 本人已拥有但没进共享库 → 不算新增（避免"我自己的库"被算成对方带来）
// ★ 这是分类的唯一事实源 —— 生产路径（faFitBuildGameRows）必须调用它，
//   不要在别处再写一份判定，否则本函数的回归测试就测不到真实行为。
function faFitClassify(targetAppids, familyAppids, ownAppids) {
    var fam = {}, own = {};
    (familyAppids || []).forEach(function (a) { fam[String(a)] = true; });
    (ownAppids || []).forEach(function (a) { own[String(a)] = true; });
    var out = { newAppids: [], dupAppids: [], ownedAppids: [] };
    (targetAppids || []).forEach(function (a) {
        var id = String(a);
        if (fam[id]) out.dupAppids.push(id);
        else if (own[id]) out.ownedAppids.push(id);
        else out.newAppids.push(id);
    });
    return out;
}

// 家庭共享支持判定（GetItems 单条 store_item）
function faFitIsFamilyShareable(storeItem) {
    if (!storeItem || typeof storeItem !== 'object') return false;
    var cats = storeItem.categories;
    if (!cats || typeof cats !== 'object') return false;
    var ids = cats.feature_categoryids;
    if (!Array.isArray(ids)) return false;
    for (var i = 0; i < ids.length; i++) {
        if (Number(ids[i]) === FA_FIT_SHARE_CATEGORY_ID) return true;
    }
    return false;
}

// 指标计算。
// shareById: { appid: { shareable: true|false|undefined } }
// priceById: { appid: { finalPrice, originalPrice, _priceKnown } }
function faFitComputeMetrics(targetCount, cls, shareById, priceById) {
    cls = cls || { newAppids: [], dupAppids: [], ownedAppids: [] };
    shareById = shareById || {};
    priceById = priceById || {};
    var shareableNew = [], unshareableNew = [], unknownShare = [];
    (cls.newAppids || []).forEach(function (id) {
        var info = shareById[id];
        if (info && info.shareable === true) shareableNew.push(id);
        else if (info && info.shareable === false) unshareableNew.push(id);
        else unknownShare.push(id);
    });
    var addedFinal = 0, addedOriginal = 0, pricedCount = 0, freeCount = 0, unknownPrice = 0;
    shareableNew.forEach(function (id) {
        var p = priceById[id];
        if (!p || p._priceKnown !== true) { unknownPrice++; return; }
        var fp = Number(p.finalPrice) || 0;
        var op = Number(p.originalPrice) || 0;
        if (op <= 0) op = fp;
        if (fp <= 0 && op <= 0) { freeCount++; return; }
        if (fp > 0) { addedFinal += fp; pricedCount++; }
        if (op > 0) addedOriginal += op;
    });
    var tc = Number(targetCount) || 0;
    var dupCount = (cls.dupAppids || []).length;
    return {
        targetCount: tc,
        newCount: shareableNew.length,
        newUnshareableCount: unshareableNew.length,
        newUnknownShareCount: unknownShare.length,
        dupCount: dupCount,
        ownedCount: (cls.ownedAppids || []).length,
        dupRate: tc > 0 ? dupCount / tc : 0,
        addedValue: Math.round(addedFinal * 100) / 100,
        addedValueOriginal: Math.round(addedOriginal * 100) / 100,
        pricedCount: pricedCount,
        freeCount: freeCount,
        unknownPriceCount: unknownPrice
    };
}

// ───────────────────────── 数据层 ─────────────────────────

// 可选 Steam Web API Key（仅作免 Key 通路失败时的兜底，用户自填）
function faFitLoadApiKey() {
    try { return String(GM_getValue(FA_FIT_APIKEY_KEY, '') || '').trim(); } catch (e) { return ''; }
}
function faFitSaveApiKey(k) {
    try { GM_setValue(FA_FIT_APIKEY_KEY, String(k || '').trim()); } catch (e) {}
}

// 分析历史（最近 N 条，同一账号去重后置顶）
function faFitLoadHistory() {
    try {
        var raw = GM_getValue(FA_FIT_HISTORY_KEY, []);
        if (Array.isArray(raw)) return raw.slice(0, FA_FIT_HISTORY_MAX);
    } catch (e) {}
    return [];
}
function faFitPushHistory(entry) {
    var list = faFitLoadHistory();
    var sid = String(entry.steamid64 || '');
    list = list.filter(function (h) { return String(h.steamid64 || '') !== sid; });
    list.unshift({
        steamid64: sid,
        displayName: entry.displayName || '',
        input: entry.input || '',
        at: Date.now()
    });
    if (list.length > FA_FIT_HISTORY_MAX) list = list.slice(0, FA_FIT_HISTORY_MAX);
    try { GM_setValue(FA_FIT_HISTORY_KEY, list); } catch (e) {}
    return list;
}
function faFitDeleteHistory(sid) {
    var list = faFitLoadHistory().filter(function (h) { return String(h.steamid64 || '') !== String(sid); });
    try { GM_setValue(FA_FIT_HISTORY_KEY, list); } catch (e) {}
    return list;
}

// vanity → SteamID64（免 Key、免登录态）。
// GET https://steamcommunity.com/id/<vanity>/?xml=1 → 200，<steamID64>7656119…</steamID64>
function faFitResolveVanity(vanity) {
    return new Promise(function (resolve) {
        var url = 'https://steamcommunity.com/id/' + encodeURIComponent(vanity) + '/?xml=1';
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                timeout: 20000,
                onload: function (resp) {
                    if (!resp || resp.status < 200 || resp.status >= 300) { resolve(null); return; }
                    var m = (resp.responseText || '').match(/<steamID64>(\d{17})<\/steamID64>/);
                    resolve(m ? m[1] : null);
                },
                onerror: function () { resolve(null); },
                ontimeout: function () { resolve(null); }
            });
        } catch (e) { resolve(null); }
    });
}

// community games?xml=1 兜底（带 Cookie；实测未登录 302 跳登录 → 多数情况拿不到）
function faFitFetchCommunityGames(sid) {
    return new Promise(function (resolve) {
        var url = 'https://steamcommunity.com/profiles/' + encodeURIComponent(sid) + '/games?xml=1';
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: url,
                timeout: 25000,
                onload: function (resp) {
                    if (!resp || resp.status < 200 || resp.status >= 300) { resolve(null); return; }
                    var txt = resp.responseText || '';
                    var games = [];
                    var re = /<game>([\s\S]*?)<\/game>/g, m;
                    while ((m = re.exec(txt)) !== null) {
                        var idM = m[1].match(/<appID>(\d+)<\/appID>/);
                        if (!idM) continue;
                        var nameM = m[1].match(/<name>([\s\S]*?)<\/name>/);
                        games.push({ appid: idM[1], name: nameM ? nameM[1].trim() : '' });
                    }
                    resolve({ games: games });
                },
                onerror: function () { resolve(null); },
                ontimeout: function () { resolve(null); }
            });
        } catch (e) { resolve(null); }
    });
}

// 抓目标账号游戏库。
// 主路径 GetOwnedGames/v1 + access_token（免 API Key）→ 兜底 v0001 + 自填 API Key → 兜底 community XML。
// 返回 { ok, appids, names, source, reason }
function faFitFetchTargetGames(sid, opts) {
    opts = opts || {};
    var token = opts.token !== undefined ? opts.token : access_token;
    var apiKey = opts.apiKey !== undefined ? opts.apiKey : faFitLoadApiKey();
    var codes = [];
    function noTok() { var e = new Error('NO_TOKEN'); e.code = 'NO_TOKEN'; throw e; }
    function noKey() { var e = new Error('NO_KEY'); e.code = 'NO_KEY'; throw e; }
    function empty() { var e = new Error('EMPTY'); e.code = 'EMPTY'; throw e; }
    function useToken() {
        if (!token) noTok();
        var url = 'https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token='
            + encodeURIComponent(token) + '&steamid=' + encodeURIComponent(sid)
            + '&include_appinfo=1&include_played_free_games=1';
        return faGmGetJsonStrict(url, 25000).then(function (resp) {
            // ★ faGmGetJsonStrict 对 401/404/超时/解析失败一律 resolve(null)（只有 429/5xx 才 reject），
            //   所以「resp 为空」= 登录态失效/请求失败，**不能**当成"对方库为空"。
            //   两者若不区分，就会把"我的 token 过期"误报成"对方没公开游戏详情"，方向完全错。
            if (!resp || !resp.response) {
                var e = new Error('TOKEN_REJECTED');
                e.code = 'TOKEN_REJECTED';
                throw e;
            }
            var games = resp.response.games || [];
            if (!games.length) empty();
            return { games: games, source: 'token' };
        });
    }
    function useApiKey() {
        if (!apiKey) noKey();
        var url = 'https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key='
            + encodeURIComponent(apiKey) + '&steamid=' + encodeURIComponent(sid)
            + '&include_appinfo=1&include_played_free_games=1&format=json';
        return faGmGetJsonStrict(url, 25000).then(function (resp) {
            if (!resp || !resp.response) {
                var e = new Error('KEY_REJECTED');
                e.code = 'KEY_REJECTED';
                throw e;
            }
            var games = resp.response.games || [];
            if (!games.length) empty();
            return { games: games, source: 'apikey' };
        });
    }
    function useCommunity() {
        return faFitFetchCommunityGames(sid).then(function (res) {
            if (!res || !res.games || !res.games.length) empty();
            return { games: res.games, source: 'community' };
        });
    }
    function useUm() {
        // 商店页同源 /um（Cookie 鉴权），优先于旧 access_token
        if (!faUmAuthAvailable()) {
            var e0 = new Error('NO_UM');
            e0.code = 'NO_UM';
            throw e0;
        }
        return faUmGetOwnedGames(sid, true).then(function (resp) {
            if (!resp || !resp.response) {
                var e = new Error('UM_REJECTED');
                e.code = 'UM_REJECTED';
                throw e;
            }
            var games = resp.response.games || [];
            if (!games.length) empty();
            return { games: games, source: 'um' };
        });
    }
    var chain = faUmAuthAvailable()
        ? [useUm, useToken, useApiKey, useCommunity]
        : [useToken, useApiKey, useCommunity];
    function run(i) {
        if (i >= chain.length) {
            var e = new Error('ALL_FAILED');
            e.code = 'ALL_FAILED';
            e.codes = codes;
            throw e;
        }
        return chain[i]().catch(function (err) {
            codes.push(err && err.code ? err.code : 'ERR');
            return run(i + 1);
        });
    }
    return run(0).then(function (ok) {
        var appids = [], names = {};
        ok.games.forEach(function (g) {
            var id = String(g && g.appid != null ? g.appid : '');
            if (!/^\d+$/.test(id)) return;
            if (appids.indexOf(id) < 0) appids.push(id);
            if (g.name) names[id] = String(g.name);
        });
        return { ok: true, appids: appids, names: names, source: ok.source };
    }).catch(function (err) {
        return {
            ok: false, appids: [], names: {}, source: '',
            // 暴露首个错误码供缓存层判定（EMPTY=私密/空库可短 TTL 缓存，其它错误不缓存）
            code: (codes && codes[0]) || (err && err.code) || '',
            reason: faFitExplainFailure(err, codes)
        };
    });
}

// 失败原因翻译（区分"没登录态" / "对方库未公开" / "我的登录态失效" / "网络异常"）
// 以**第一尝试**的结果为准（token 通路是主路径），后面的兜底通路失败不该盖掉主路径的真实原因。
function faFitExplainFailure(err, codes) {
    codes = codes || [];
    var first = codes[0] || '';
    if (first === 'NO_TOKEN') {
        return '未获取到目标账号游戏库：当前页面没有 Steam 登录态，且未配置 API Key。请在 Steam 商店页登录后重试，或在右上角「设置」中填写 Steam Web API Key。';
    }
    if (first === 'TOKEN_REJECTED' || first === 'UM_REJECTED') {
        return '当前 Steam 登录态已失效（接口未授权），不是目标账号的问题。请刷新 Steam 商店页面重新登录后重试；若仍失败，可在右上角「设置」里填写 Steam Web API Key。';
    }
    if (first === 'KEY_REJECTED') {
        return '配置的 Steam Web API Key 无效或已失效，请在「设置」里更换。';
    }
    if (first === 'EMPTY' || codes.indexOf('EMPTY') >= 0) {
        return '目标账号的游戏详情未公开（或游戏库为空），无法获取完整游戏库。请让对方在 Steam「设置 → 隐私 → 游戏详情」中设为公开后重试。';
    }
    return '获取目标账号游戏库失败：' + ((err && err.message) || '未知错误');
}

// 当前登录账号自己的库（用于区分"新增"与"本人已拥有但未共享"）
// ★ 失败与"真的没这些游戏"必须区分：faGmGetJsonStrict 在 401/404/超时/解析失败时都是 resolve(null)，
//   若当成"成功且空库"返回，全库都会被误判成"新增"，新增价值虚高。
//   失败时返回 ok:false，调用方不写入缓存（保持 null）→ 下次分析会重试。
function faFitFetchOwnGames() {
    return new Promise(function (resolve) {
        if (!steamid) {
            resolve({ ok: false, appids: [], reason: '当前页面没有 Steam 登录态，未能读取本人个人库' });
            return;
        }
        // 商店页优先同源 /um（Cookie 鉴权），旧 access_token 仅作兜底
        var reqPromise = null;
        if (faUmAuthAvailable()) {
            reqPromise = faUmGetOwnedGames(steamid, false);
        } else if (access_token) {
            var url = 'https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token='
                + encodeURIComponent(access_token) + '&steamid=' + encodeURIComponent(steamid)
                + '&include_appinfo=0&include_played_free_games=1';
            reqPromise = faGmGetJsonStrict(url, 25000);
        }
        if (!reqPromise) {
            resolve({ ok: false, appids: [], reason: '当前页面没有 Steam 登录态，未能读取本人个人库' });
            return;
        }
        reqPromise.then(function (resp) {
            if (!resp || !resp.response || !Array.isArray(resp.response.games)) {
                resolve({ ok: false, appids: [], reason: '未能读取本人个人库（登录态可能已失效或请求失败）' });
                return;
            }
            var games = resp.response.games;
            resolve({ ok: true, appids: games.map(function (g) { return String(g.appid); }), reason: '' });
        }).catch(function (e) {
            resolve({ ok: false, appids: [], reason: '未能读取本人个人库：' + ((e && e.message) || '请求失败') });
        });
    });
}

// GetItems 单条解析 + 家庭共享标记。
// 免费游戏不返回 best_purchase_option（实测 CS2: is_free=true / bpo=null），
// 这里按 is_free 判定为 0 元，避免被误算成"价格未知"。
function faFitParseStoreItem(si) {
    var r = faWlParseStoreBrowseItem(si);
    if (r._priceKnown !== true && si && si.is_free === true) {
        r.finalPrice = 0;
        r.originalPrice = 0;
        r.isFree = true;
        r._priceKnown = true;
    }
    r.shareable = faFitIsFamilyShareable(si);
    return r;
}

// 批量取商店条目：名称 + 家庭共享支持 + 价格。
// 实测：include_basic_info 单独即可拿到 name / categories.feature_categoryids / best_purchase_option，
// 且响应体最小（~2.8KB/3 条，vs basic+all_purchase_options 的 ~5.7KB）。100 个/批、3 路并发。
// ===== 库存对比加载提速 —— 持久缓存层 =====
// 借鉴 steam-friend-manager（sfd_og_<sid> 永久缓存 + forceRefresh）与
// steam-activity social-center（games:<sid> 缓存 + 并发索引）：
//   1) 按账号缓存目标库（appid + 名称），重复分析同一好友秒出；
//   2) 按 appid 缓存商店元信息（名称 / 共享 / 价格），只补抓缺失 / 过期项；
//   3) faFitForceRefresh 强制刷新开关（工具栏「重新抓取」按钮）。
// 存储优先 faIDB（跨会话）；无 faIDB 时退化为内存（测试环境不依赖 IDB）。
var FA_FIT_LIB_TTL = 24 * 3600 * 1000;       // 成功库 24h
var FA_FIT_LIB_PRIV_TTL = 6 * 3600 * 1000;   // 私密 / 空库 6h（更短，避免长期误判）
var FA_FIT_META_TTL = 12 * 3600 * 1000;      // 商店元信息 12h（价格随折扣变）
var FA_FIT_META_KEY = 'faFitMetaCache';
var faFitForceRefresh = false;
var _faFitLibMem = {};        // sid -> entry（faIDB 不可用时的兜底）
var _faFitMetaMem = null;     // appid -> entry
var _faFitMetaSaveTimer = null;

function _faFitIDBAvailable() {
    return typeof faIDB !== 'undefined' && faIDB && typeof faIDB.get === 'function';
}
function faFitLibCacheRead(sid) {
    var e = _faFitIDBAvailable() ? faIDB.get('faFitLib:' + sid, null) : (_faFitLibMem[sid] || null);
    if (!e || !e.ts) return null;
    var ttl = e.priv ? FA_FIT_LIB_PRIV_TTL : FA_FIT_LIB_TTL;
    if (Date.now() - e.ts > ttl) return null;
    return e;
}
function faFitLibCacheWrite(sid, entry) {
    entry.ts = Date.now();
    if (_faFitIDBAvailable()) faIDB.set('faFitLib:' + sid, entry);
    else _faFitLibMem[sid] = entry;
}
// 好友弹层徽章用：不过滤 TTL，返回 {count, priv, ts} 或 null
function faFitLibCachePeek(sid) {
    var e = _faFitIDBAvailable() ? faIDB.get('faFitLib:' + sid, null) : (_faFitLibMem[sid] || null);
    if (!e) return null;
    return { count: (e.appids || []).length, priv: !!e.priv, ts: e.ts || 0 };
}
function faFitMetaCacheLoad() {
    if (_faFitMetaMem) return _faFitMetaMem;
    var m = _faFitIDBAvailable() ? faIDB.get(FA_FIT_META_KEY, null) : null;
    _faFitMetaMem = (m && typeof m === 'object') ? m : {};
    return _faFitMetaMem;
}
function faFitMetaCacheSave() {
    if (_faFitMetaSaveTimer) clearTimeout(_faFitMetaSaveTimer);
    _faFitMetaSaveTimer = setTimeout(function () {
        _faFitMetaSaveTimer = null;
        if (_faFitIDBAvailable() && _faFitMetaMem) faIDB.set(FA_FIT_META_KEY, _faFitMetaMem);
    }, 800);
}
// 带缓存的目标库抓取：命中新鲜缓存秒回；未命中走 faFitFetchTargetGames 并落缓存。
// 私密 / 空库（code EMPTY）也短 TTL 缓存，避免反复打同一私密账号；其它错误不缓存。
function faFitFetchTargetGamesCached(sid, opts) {
    opts = opts || {};
    if (!faFitForceRefresh) {
        var hit = faFitLibCacheRead(sid);
        if (hit) {
            return Promise.resolve({ ok: true, appids: hit.appids || [], names: hit.names || {}, source: hit.source || 'cache', fromCache: true });
        }
    }
    return faFitFetchTargetGames(sid, opts).then(function (r) {
        if (r && r.ok) {
            faFitLibCacheWrite(sid, { appids: r.appids || [], names: r.names || {}, source: r.source || '', priv: false });
        } else if (r && r.code === 'EMPTY') {
            faFitLibCacheWrite(sid, { appids: [], names: {}, source: '', priv: true });
        }
        return r;
    });
}

function faFitFetchStoreMeta(appids, onProgress) {
    return new Promise(function (resolve) {
        var out = {};
        var list = (appids || []).map(String).filter(function (a) { return /^\d+$/.test(a); });
        if (!list.length) { resolve(out); return; }
        // 先吃持久缓存（新鲜项直接用），只补抓缺失 / 过期项 —— 重复分析秒出。
        var cache = faFitMetaCacheLoad();
        var now = Date.now();
        var need = [];
        var cachedCount = 0;
        if (!faFitForceRefresh) {
            list.forEach(function (aid) {
                var c = cache[aid];
                if (c && c.ts && (now - c.ts) <= FA_FIT_META_TTL) {
                    out[aid] = { name: c.name || '', shareable: c.shareable, finalPrice: c.finalPrice || 0, originalPrice: c.originalPrice || 0, isFree: c.isFree, _priceKnown: !!c._priceKnown };
                    cachedCount++;
                } else {
                    need.push(aid);
                }
            });
        } else {
            need = list.slice();
        }
        var total = list.length;
        var processed = cachedCount;
        if (onProgress) onProgress(processed, total);
        if (!need.length) { resolve(out); return; }
        var CHUNK = 100, CONCURRENCY = 3;
        var chunks = [];
        for (var i = 0; i < need.length; i += CHUNK) chunks.push(need.slice(i, i + CHUNK));
        var cc = (typeof faCurrency !== 'undefined' && faCurrency.cc) || 'cn';
        var tasks = chunks.map(function (chunk, ci) {
            return function () {
                var stagger = (ci % 4) * 90;
                return new Promise(function (r) { setTimeout(r, stagger); }).then(function () {
                    var input = {
                        ids: chunk.map(function (a) { return { appid: Number(a) }; }),
                        context: { language: 'schinese', country_code: cc, steam_realm: 1 },
                        data_request: { include_basic_info: true }
                    };
                    var reqUrl = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json='
                        + encodeURIComponent(JSON.stringify(input));
                    return faGmGetJsonStrict(reqUrl, 20000).then(function (resp) {
                        var items = (resp && resp.response && resp.response.store_items) || [];
                        var byId = {};
                        items.forEach(function (si) { if (si && si.appid) byId[String(si.appid)] = si; });
                        chunk.forEach(function (aid) {
                            var si = byId[aid];
                            // success===1 才算有效条目（下架/锁区静默跳过）
                            if (!si || !(si.success === 1 || si.success === true)) return;
                            var parsed = faFitParseStoreItem(si);
                            out[aid] = parsed;
                            cache[aid] = { name: parsed.name || '', shareable: parsed.shareable, finalPrice: parsed.finalPrice || 0, originalPrice: parsed.originalPrice || 0, isFree: parsed.isFree, _priceKnown: !!parsed._priceKnown, ts: Date.now() };
                            if (parsed.name) {
                                var nc = faGameNameCacheLoad();
                                nc[aid] = { name: parsed.name, ts: Date.now() };
                            }
                        });
                        try { faGameNameCacheSave(); } catch (e2) {}
                        faFitMetaCacheSave();
                        processed += chunk.length;
                        if (onProgress) onProgress(processed, total);
                    }).catch(function () {
                        processed += chunk.length;
                        if (onProgress) onProgress(processed, total);
                    });
                });
            };
        });
        faSmartPool(tasks, CONCURRENCY, null).then(function () { resolve(out); });
    });
}

// ═══════════════ v2.42 年度入库分析（纯函数区 · 开始） ═══════════════
// 口径钉死（与热力图 / growth / 购买动态筛选保持一致，两个 Tab 不能打架）：
//   归年       ：new Date(t*1000).getFullYear() 本地时区（computeAllHeatmaps 同款）。
//   脏值剔除   ：time 非数字 / <=0 / 晚于 nowSec（未来时间）一律不计入任何年份，
//                只累计进 noTime，脚注标「N 款无入库时间未计入」。
//   购买者归属 ：owners[owners.length-1]（购买动态筛选 3402 行同口径）。
//   独占/共有  ：owners.length===1 / >1。
//   同比       ：上一年同口径数量；（count-prevCount)/prevCount，上年为 0 时 yoy=null。
function faYearOfTime(t, nowSec) {
    var n = Number(t);
    if (!isFinite(n) || n <= 0) return 0;
    if (nowSec != null && n > nowSec) return 0;
    return new Date(n * 1000).getFullYear();
}

// 年份清单：{ years(降序), yearCount, noTime, earliestYear }。
// 年份条用：earliestYear..latest 连续补全，yearCount[y]===0 的年份置灰。
function faYearList(gameInfo, nowSec) {
    var yearCount = {}, noTime = 0, earliest = 0;
    for (var appid in gameInfo) {
        var gi = gameInfo[appid];
        var y = faYearOfTime(gi && gi.time, nowSec);
        if (!y) { noTime++; continue; }
        yearCount[y] = (yearCount[y] || 0) + 1;
        if (!earliest || y < earliest) earliest = y;
    }
    var years = Object.keys(yearCount).map(Number).sort(function(a, b) { return b - a; });
    return { years: years, yearCount: yearCount, noTime: noTime, earliestYear: earliest };
}

// 某一年入库汇总（单次遍历 gameInfo；同遍顺带统计上一年数量算同比）。
// opts: { nowSec, priceData }。priceData 只读 window.__faValueInsightsCache.priceData
// （已预热才有），没有则 valueOriginal=null，渲染端显示「—」，绝不触发请求。
function faYearlyAcqSummary(gameInfo, year, opts) {
    opts = opts || {};
    var nowSec = (opts.nowSec != null) ? opts.nowSec : Date.now() / 1000;
    var priceData = opts.priceData || null;
    var y = parseInt(year, 10);
    var byMonth = [];
    for (var mi = 0; mi < 12; mi++) byMonth.push({ total: 0, exclusive: 0, shared: 0 });
    var out = {
        year: y, count: 0, prevCount: 0, yoy: null, exclusive: 0, shared: 0,
        byMonth: byMonth, byBuyer: [], buyerMap: {}, activeMembers: 0,
        topGames: [], peakMonth: 0, peakMonthCount: 0,
        noTime: 0, earliestYear: 0, valueOriginal: null, pricedGames: 0
    };
    if (!y || y < 1970 || y > 2999) return out;
    var buyerCnt = {};
    var yearGames = [];
    var valueOriginal = priceData ? 0 : null;
    for (var appid in gameInfo) {
        var gi = gameInfo[appid];
        if (!gi) continue;
        var t = Number(gi.time);
        var gy = faYearOfTime(t, nowSec);
        if (!gy) { out.noTime++; continue; }
        if (!out.earliestYear || gy < out.earliestYear) out.earliestYear = gy;
        if (gy !== y && gy !== y - 1) continue;
        var owners = Array.isArray(gi.owners) ? gi.owners : [];
        var n = owners.length;
        var isEx = n === 1;
        if (gy === y - 1) { out.prevCount++; continue; }
        out.count++;
        if (isEx) out.exclusive++; else out.shared++;
        var mIdx = new Date(t * 1000).getMonth();
        byMonth[mIdx].total++;
        if (isEx) byMonth[mIdx].exclusive++; else byMonth[mIdx].shared++;
        var buyerSid = n ? String(owners[n - 1]) : '';
        if (buyerSid) buyerCnt[buyerSid] = (buyerCnt[buyerSid] || 0) + 1;
        yearGames.push({ appid: String(appid), name: gi.name || '', time: t, ownerCount: n, exclusive: isEx, buyerSid: buyerSid });
        if (priceData) {
            var pr = priceData[appid];
            if (pr && !pr.isFree && Number(pr.originalPrice) > 0) { valueOriginal += Number(pr.originalPrice); out.pricedGames++; }
        }
    }
    out.byBuyer = Object.keys(buyerCnt).map(function(sid) { return { sid: sid, count: buyerCnt[sid] }; })
        .sort(function(a, b) { return b.count - a.count; });
    out.buyerMap = buyerCnt;
    out.activeMembers = out.byBuyer.length;
    yearGames.sort(function(a, b) { return b.time - a.time; });
    out.topGames = yearGames.slice(0, 10);
    for (var m = 0; m < 12; m++) {
        if (byMonth[m].total > out.peakMonthCount) { out.peakMonthCount = byMonth[m].total; out.peakMonth = m + 1; }
    }
    if (out.prevCount > 0) out.yoy = (out.count - out.prevCount) / out.prevCount;
    out.valueOriginal = valueOriginal;
    return out;
}

// 历年回顾表（单次遍历）：[{ year, count, exclusive, shared, activeMembers }]，年份降序。
// 点行切年由渲染端 data-hm-year 委托，口径与 faYearlyAcqSummary 完全一致。
function faYearRows(gameInfo, nowSec) {
    var acc = {};
    for (var appid in gameInfo) {
        var gi = gameInfo[appid];
        if (!gi) continue;
        var y = faYearOfTime(gi.time, nowSec);
        if (!y) continue;
        var r = acc[y];
        if (!r) { r = acc[y] = { year: y, count: 0, exclusive: 0, shared: 0, buyerCnt: {} }; }
        r.count++;
        var owners = Array.isArray(gi.owners) ? gi.owners : [];
        if (owners.length === 1) r.exclusive++; else r.shared++;
        var buyerSid = owners.length ? String(owners[owners.length - 1]) : '';
        if (buyerSid) r.buyerCnt[buyerSid] = (r.buyerCnt[buyerSid] || 0) + 1;
    }
    return Object.keys(acc).map(function(k) {
        var r = acc[k];
        return { year: r.year, count: r.count, exclusive: r.exclusive, shared: r.shared, activeMembers: Object.keys(r.buyerCnt).length };
    }).sort(function(a, b) { return b.year - a.year; });
}
// ═══════════════ v2.42 年度入库分析（纯函数区 · 结束） ═══════════════
// ═══════════════ v2.43 家庭成员 Hero / 头像栈 / 全家概览（纯函数区 · 开始） ═══════════════
// 背景：成员展示散落 4 处（愿望单封面 / 共享预测卡片 / 游玩动态角标 / 共享详情列表），
//   头部只有纯文字摘要。本区收敛成单一头像栈 + Hero 模型 + 三宫格概览，全部纯函数，便于门禁覆盖。
// 口径：
//   - 已解析 = 有成员昵称（GetFamilyGroupForUser / GetPlayerLinkDetails 均可给），不表示在线状态。
//   - 头像完整度单独统计，不混入「已解析」；无 Key 时头像缺失属正常，DOM 自动回退首字色块。
//   - 全家共有 = owners.length >= 3；layers 按 3/4/5/6 人分层，>6 归入 6（Steam 家庭组上限 6）。
//   - 近 30 天新增 = time > 0 且 nowSec - time < 2592000（与贡献页 KPI 同口径，不剔除未来脏值）。
//   - 独占 / 共有 / 最近入库：以成员为视角，遍历 GameInfo.owners；time 为入库时间非购买时间。

// 家庭库汇总（单次遍历）：total 以 GameInfo 条目计，显示总数仍以调用方 GameList.length 为准
function faHeroStats(gameInfo, nowSec) {
    var st = { total: 0, exclusive: 0, shared: 0, familyShared: 0, recent30: 0, layers: {} };
    if (!gameInfo || typeof gameInfo !== 'object') return st;
    var now = (nowSec === undefined || nowSec === null) ? (Date.now() / 1000) : Number(nowSec);
    for (var k in gameInfo) {
        if (!Object.prototype.hasOwnProperty.call(gameInfo, k)) continue;
        var gi = gameInfo[k];
        if (!gi) continue;
        st.total++;
        var owners = Array.isArray(gi.owners) ? gi.owners : [];
        if (owners.length === 1) st.exclusive++;
        else if (owners.length > 1) {
            st.shared++;
            if (owners.length >= 3) {
                st.familyShared++;
                var lk = owners.length > MAX_FAMILY ? MAX_FAMILY : owners.length;
                st.layers[lk] = (st.layers[lk] || 0) + 1;
            }
        }
        var t = Number(gi.time) || 0;
        if (t > 0 && (now - t) < 2592000) st.recent30++;
    }
    return st;
}

// 成员视角的持有明细：{ exclusive, shared, total, latestTime }
function faMemberOwnDetail(gameInfo, sid) {
    var out = { exclusive: 0, shared: 0, total: 0, latestTime: 0 };
    if (!gameInfo || typeof gameInfo !== 'object') return out;
    var target = String(sid === undefined || sid === null ? '' : sid);
    if (!target) return out;
    for (var k in gameInfo) {
        if (!Object.prototype.hasOwnProperty.call(gameInfo, k)) continue;
        var gi = gameInfo[k];
        if (!gi || !Array.isArray(gi.owners) || gi.owners.length === 0) continue;
        var owned = false;
        for (var i = 0; i < gi.owners.length; i++) {
            if (String(gi.owners[i]) === target) { owned = true; break; }
        }
        if (!owned) continue;
        out.total++;
        if (gi.owners.length === 1) out.exclusive++; else out.shared++;
        var t = Number(gi.time) || 0;
        if (t > out.latestTime) out.latestTime = t;
    }
    return out;
}

// 成员资料解析状态：list[{sid,name,resolved,hasAvatar}] + 汇总计数
function faHeroMemberState(members, idMap, avatarOf) {
    var list = Array.isArray(members) ? members : [];
    var map = idMap || {};
    var items = list.map(function (m) {
        var sid = String((m && (m.steamid !== undefined ? m.steamid : m.sid)) || '');
        var name = (m && (m.userName || m.name)) || map[sid] || '';
        var av = '';
        try { av = avatarOf ? (avatarOf(sid) || '') : ((m && (m.avatar || m.avatarUrl)) || ''); } catch (e) { av = ''; }
        var resolved = !!((m && (m.userName || m.name)) || map[sid]);
        if (!name) name = 'ID:' + sid.slice(-4);
        return { sid: sid, name: name, resolved: resolved, hasAvatar: !!av };
    });
    var resolvedCount = 0, withAvatar = 0;
    items.forEach(function (it) { if (it.resolved) resolvedCount++; if (it.hasAvatar) withAvatar++; });
    return { total: items.length, resolved: resolvedCount, pending: items.length - resolvedCount, withAvatar: withAvatar, list: items };
}

// 统一头像栈组件：members 可为 [{sid,name}] 或 [sid] 数组
// opts: { max=3, size=16, ring='#1b2838', overlap=5, className, moreClass, idMap, nameOf, style, itemStyle }
// 行为：前 max 个头像负 margin 重叠，剩余折叠为 +N 气泡；首字色块由 faNameAvatarHtml 兜底，
//       头像图加载失败时 onerror 移除 img，首字色块自动露出（不破图）。
function faAvatarStackHtml(members, opts) {
    opts = opts || {};
    var list = Array.prototype.slice.call(members || []);
    if (!list.length) return '';
    var max = parseInt(opts.max, 10);
    if (!(max > 0)) max = 3;
    var size = parseInt(opts.size, 10);
    if (!(size > 0)) size = 16;
    var ring = opts.ring || '#1b2838';
    var overlap = opts.overlap !== undefined ? parseInt(opts.overlap, 10) : 5;
    if (!(overlap >= 0)) overlap = 5;
    var idMap = opts.idMap || {};
    var nameOf = typeof opts.nameOf === 'function' ? opts.nameOf : null;
    var cls = opts.className || 'fa-avatar-stack';
    var shown = list.slice(0, max);
    var overflow = list.length - max;
    var h = '<span class="' + faEscAttr(cls) + '" style="display:inline-flex;align-items:center;flex-shrink:0;' + (opts.style || '') + '">';
    shown.forEach(function (m, idx) {
        var sid = '', nm = '';
        if (m && typeof m === 'object') {
            sid = (m.sid !== undefined) ? m.sid : (m.steamid !== undefined ? m.steamid : '');
            nm = m.name || m.userName || '';
        } else {
            sid = m;
        }
        sid = (sid === undefined || sid === null) ? '' : String(sid);
        if (!nm) nm = nameOf ? nameOf(sid) : (idMap[sid] || '');
        if (!nm) nm = 'ID:' + sid.slice(-4);
        var ex = (idx === 0 ? '' : 'margin-left:-' + overlap + 'px;')
            + 'z-index:' + Math.max(1, 20 - idx) + ';'
            + 'border:1.5px solid ' + ring + ';box-sizing:border-box;'
            + (opts.itemStyle || '');
        h += faNameAvatarHtml(nm, size, ex, sid);
    });
    if (overflow > 0) {
        var moreCls = opts.moreClass ? ' class="' + faEscAttr(opts.moreClass) + '"' : ' class="fa-avatar-more"';
        var moreFs = Math.max(8, Math.round(size * 0.5));
        h += '<span' + moreCls + ' style="margin-left:-' + Math.max(2, overlap) + 'px;z-index:21;display:inline-flex;align-items:center;justify-content:center;min-width:' + size + 'px;height:' + size + 'px;padding:0 3px;border-radius:999px;background:rgba(255,255,255,0.15);color:#c6d4df;font-size:' + moreFs + 'px;font-weight:700;flex-shrink:0;box-sizing:border-box;border:1.5px solid ' + ring + ';" title="' + faEscAttr('还有 ' + overflow + ' 人') + '">+' + overflow + '</span>';
    }
    h += '</span>';
    return h;
}

// 头部 Hero 副标题：头像栈 + 成员数/共享游戏 + 已解析徽章（无在线状态语义）
function faHeroSubHtml(state, opts) {
    opts = opts || {};
    var st = state || { total: 0, resolved: 0, pending: 0, withAvatar: 0, list: [] };
    var stack = faAvatarStackHtml(st.list, {
        max: opts.max || 5, size: opts.size || 20, overlap: 5,
        ring: 'rgba(15,23,42,0.9)', className: 'fa-hero-avatars'
    });
    var resColor = st.pending > 0 ? '#fbbf24' : '#34d399';
    var names = (st.list || []).map(function (i) { return i.name + (i.resolved ? '' : '（未解析）'); }).join('、');
    var tip = (names ? '成员：' + names + '\n' : '')
        + '已解析资料 ' + st.resolved + '/' + st.total + ' · 已有头像 ' + st.withAvatar + '/' + st.total;
    // 只留成员数 + 共享游戏数（去掉「Steam 家庭组 · 」前缀），避免 900px 面板下尾部被省略号截断
    var text = st.total + ' 名成员';
    if (opts.totalGames !== undefined && opts.totalGames !== null) text += ' · ' + opts.totalGames + ' 个共享游戏';
    var label = opts.label || ('已解析 ' + st.resolved + '/' + st.total);
    return '<div class="fa-hero-sub" title="' + faEscAttr(tip) + '" style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;overflow:hidden;font-size:12px;color:#8097a8;">'
        + stack
        + '<span class="fa-hero-text" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;">' + faEsc(text) + '</span>'
        + '<span class="fa-hero-resolved" style="flex-shrink:0;font-size:10px;font-weight:600;padding:1px 7px;border-radius:999px;white-space:nowrap;background:' + resColor + '1f;color:' + resColor + ';">' + faEsc(label) + '</span>'
        + '</div>';
}

// 家庭概览卡（贡献分布页顶部，列数随卡片数量自适应；数据由调用方按 faHeroStats 口径传入）
function faOverviewGridHtml(defs) {
    var arr = Array.isArray(defs) ? defs : [];
    var cols = arr.length > 0 ? arr.length : 3;
    var html = '<div class="fa-ov-grid" style="display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:10px;margin-bottom:10px;">';
    arr.forEach(function (d) {
        var c = d.color || '#06cfbe';
        var val = (d.value === undefined || d.value === null) ? '—' : d.value;
        html += '<div class="fa-ov-card" title="' + faEscAttr(d.sub || '') + '" style="position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:10px;background:linear-gradient(135deg,' + c + '1a 0%,rgba(30,41,59,0.95) 60%);border:1px solid ' + c + '30;border-radius:10px;padding:7px 12px;min-width:0;">'
            + '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,' + c + ',transparent);"></div>'
            + '<div style="min-width:0;flex:1;">'
            + '<div class="fa-ov-label" style="font-size:11px;color:#c6d4df;font-weight:600;white-space:nowrap;">' + faEsc(d.label || '') + '</div>'
            + '<div class="fa-ov-sub" style="font-size:10px;color:#8097a8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + faEsc(d.sub || '') + '</div>'
            + '</div>'
            + '<div class="fa-ov-val" style="font-size:20px;font-weight:700;line-height:1;color:' + c + ';flex-shrink:0;">' + faEsc(val) + '</div>'
            + '</div>';
    });
    html += '</div>';
    return html;
}
// ═══════════════ v2.43 家庭成员 Hero（纯函数区 · 结束） ═══════════════