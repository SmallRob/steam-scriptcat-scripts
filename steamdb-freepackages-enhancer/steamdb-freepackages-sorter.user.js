// ==UserScript==
// @name         Steamdb 增强
// @namespace    https://steamdb.info/
// @version      1.1.2
// @description  免费包列表排序（添加顺序跟随）+ 添加队列预览（全部已添加保留 + 待添加分页，可隐藏官方日志）+ sub/app/bundle 价格表与货币切换器中文化（可开关）
// @author       SmallFork
// @license      MIT
// @noframes
// @homepageURL  https://steamkit.cn/
// @match        https://steamdb.info/*
// @icon         data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect x='3' y='3' width='94' height='94' rx='20' fill='%23171a21' stroke='%2366c0f4' stroke-width='2'/><polygon points='27,20 14,42 22,42 22,72 32,72 32,42 40,42' fill='%232ed573'/><rect x='50' y='28' width='14' height='7' rx='3' fill='%2366c0f4' opacity='0.35'/><rect x='50' y='44' width='28' height='7' rx='3' fill='%2366c0f4' opacity='0.65'/><rect x='50' y='60' width='42' height='7' rx='3' fill='%2366c0f4'/></svg>
// @grant        none
// @run-at       document-start
// @tag          Steam
// ==/UserScript==

(function () {
    'use strict';

    // 添加间隔由站点 freepackages.js 决定（默认 180s），URL 加 ?delay=秒数 可指定；本脚本仅打印当前生效间隔
    console.log(`[SFP] 当前添加间隔：${currentDelaySec()} 秒`);

    const PANEL_ID = 'freepackages';
    const TOOLBAR_ID = 'sfd-fp-sort-toolbar';

    /* ============ 排序模块 ============ */

    let currentSort = null;
    let isSorting = false;
    let observer = null;
    let debounceTimer = null;
    let nextOrigIdx = 0;

    // 元素 → 首次出现时的 DOM 序号（用于"原始"恢复）
    const origIdx = new WeakMap();

    // toggle 型排序按钮：模式 → 倒序模式（点击循环 正序↔倒序，按钮文案带 ↑/↓）
    const TOGGLE_SORTS = { 'name-asc': 'name-desc', 'len-asc': 'len-desc' };

    /* 添加监视状态（排序函数需检查添加是否进行中） */
    const ACT = {
        queue: [],          // [{subid, name}] 点击添加时的队列快照
        idxOf: new Map(),   // subid → 索引
        status: new Map(),  // subid → {ok, text}
        ignored: new Set(), // 本轮经预览 [Ignore] 标记的 subid（跨 pvRender 保持按钮状态）
        current: -1,        // 正在添加的索引
        done: 0,            // 已处理数（重试不重复计数）
        okCount: 0,         // 成功数（分层标题用）
        errCount: 0,        // 失败数
        lastSub: 0,
        rateUntil: 0,       // 限制恢复时间戳（进度条用）
        rateStart: 0,       // 限制触发时间戳（进度条总时长）
        rateSub: 0,         // 触发限制的 subid（进度条只挂在该行）
        realTotal: 0,       // 站点添加队列真实长度（#js-activate-count）
        started: false,
        finished: false,
        limited: false,     // 未点击 view all（快照只是队列前缀，添加时实时补充）
        pendPage: 1,        // 待添加分页：当前页（1 起，相对待添加区首条）
        pendManual: false,  // 待添加：用户手动翻页后暂停自动跟随（« 回第 1 页恢复）
        donePage: 1,        // 已成功分页：当前页
        doneManual: false,  // 已成功：手动翻页后停在某页（» 跟到最新页恢复）
        els: {},            // 预览骨架元素引用
        preview: null, progEl: null, segEl: null, hideEl: null,
    };

    function rememberElements(packages) {
        for (const pkg of packages) {
            if (!origIdx.has(pkg)) origIdx.set(pkg, nextOrigIdx++);
        }
    }

    /** 行内最后一个非空文本节点 = 游戏名（在 subid 链接后的纯文本里） */
    function domName(el) {
        const kids = el.childNodes;
        for (let i = kids.length - 1; i >= 0; i--) {
            const n = kids[i];
            if (n.nodeType === Node.TEXT_NODE && n.textContent.trim()) {
                return n.textContent.trim();
            }
        }
        return '';
    }

    /** 节点内容不可变（移动节点不改变内容），直接从 DOM 解析排序键 */
    function parsePackage(el) {
        const a = el.getElementsByTagName('a')[0];
        const subId = a ? parseInt(a.textContent.trim(), 10) : Infinity;
        return { subId, name: domName(el).toLowerCase() };
    }

    /** 站点添加队列只在筛选函数 E() 运行时按 DOM 顺序重建：排序后必须点击筛选按钮，添加顺序才会跟随 */
    function triggerSiteFilter() {
        const active = document.querySelector('.js-filter.btn-info');
        if (active) {
            active.click();
        } else {
            console.warn('[SFP] 未找到添加的筛选按钮，添加顺序可能不会跟随排序');
        }
    }

    function finishSort() {
        isSorting = false;
        setBtnLoading(false);
        refreshPreActivation();
        if (observer) {
            const panel = document.getElementById(PANEL_ID);
            if (panel) observer.observe(panel, { childList: true, subtree: false });
        }
    }

    /** 移动节点排序（data-i 跟随节点走，站点取数始终正确）；三阶段各让一帧：内存排序 → 移动节点 → 触发站点 E() */
    function sortPackages(mode) {
        if (isSorting) return;
        if (ACT.started && !ACT.finished) return; // 添加进行中禁止排序
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        const packages = Array.from(panel.querySelectorAll('.package'));
        if (packages.length === 0) return;

        isSorting = true;
        setBtnLoading(true);
        if (observer) observer.disconnect();

        // 阶段1：内存中排序（同步、快速）
        rememberElements(packages);
        const items = packages.map((el, i) => {
            const { subId, name } = parsePackage(el);
            return { el, subId, name, oi: origIdx.get(el) ?? i };
        });
        if (mode === null) {
            items.sort((a, b) => a.oi - b.oi);
        } else if (mode === 'id-asc') {
            items.sort((a, b) => a.subId - b.subId);
        } else if (mode === 'name-desc') {
            items.sort((a, b) => b.name.localeCompare(a.name, 'zh-CN') || b.subId - a.subId);
        } else if (mode === 'len-asc') {
            items.sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name, 'zh-CN') || a.subId - b.subId);
        } else if (mode === 'len-desc') {
            items.sort((a, b) => b.name.length - a.name.length || b.name.localeCompare(a.name, 'zh-CN') || b.subId - a.subId);
        } else {
            items.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN') || a.subId - b.subId);
        }

        const seenIds = new Set();
        let dups = 0;
        for (const it of items) {
            if (it.subId === Infinity) continue;
            if (seenIds.has(it.subId)) dups++;
            else seenIds.add(it.subId);
        }
        if (dups > 0) console.warn('[SFP] 检测到重复 subid:', dups, '条（DOM 可能被重复渲染），排序仍会执行');

        // 阶段2：下一帧移动节点（先让按钮加载态绘制出来）
        requestAnimationFrame(() => {
            const p = document.getElementById(PANEL_ID);
            if (!p) { finishSort(); return; }
            const frag = document.createDocumentFragment();
            for (const it of items) frag.appendChild(it.el);
            p.appendChild(frag);

            // 阶段3：再让一帧（排序列表先绘制），再触发站点 E() 重建添加队列
            requestAnimationFrame(() => {
                triggerSiteFilter();
                finishSort();
            });
        });
    }

    function setBtnLoading(loading) {
        document.querySelectorAll('#' + TOOLBAR_ID + ' .sfd-fp-sort-btn').forEach(btn => {
            btn.disabled = loading;
            btn.style.opacity = loading ? '0.5' : '';
            btn.style.cursor = loading ? 'wait' : '';
        });
    }

    function updateButtonStates() {
        document.querySelectorAll('#' + TOOLBAR_ID + ' .sfd-fp-sort-btn').forEach(btn => {
            const mode = btn.getAttribute('data-mode');
            // toggle 型按钮（名称/长度）：正↔倒循环，选中时文案带方向箭头（↑正序 ↓倒序）
            const pair = TOGGLE_SORTS[mode];
            if (pair) {
                const active = currentSort === mode || currentSort === pair;
                const base = btn.dataset.base;
                btn.textContent = active ? base + (currentSort === pair ? '↓' : '↑') : base;
                btn.classList.toggle('btn-info', active);
                btn.classList.toggle('btn-outline', !active);
                return;
            }
            const active = mode === (currentSort === null ? 'original' : currentSort);
            btn.classList.toggle('btn-info', active);
            btn.classList.toggle('btn-outline', !active);
        });
    }

    function doSort(mode) {
        currentSort = mode;
        sortPackages(mode);
        updateButtonStates();
    }

    function injectToolbar() {
        if (document.getElementById(TOOLBAR_ID)) return true;
        const filterBar = document.querySelector('.app-history-filters');
        if (!filterBar) return false;

        const toolbar = document.createElement('span');
        toolbar.id = TOOLBAR_ID;
        toolbar.style.cssText = 'display:inline-flex;align-items:center;gap:5px;margin-left:8px;';

        const label = document.createElement('span');
        label.className = 'b';
        label.textContent = '排序:';
        toolbar.appendChild(label);

        [
            { mode: 'original', label: '原始' },
            { mode: 'id-asc',   label: '升序' },
            { mode: 'name-asc', label: '名称' },
            { mode: 'len-asc',  label: '长度' },
        ].forEach(({ mode, label: text }) => {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-outline sfd-fp-sort-btn';
            btn.textContent = text;
            btn.setAttribute('data-mode', mode);
            if (TOGGLE_SORTS[mode]) btn.dataset.base = text; // toggle 型按钮的基础文案
            btn.addEventListener('click', () => {
                if (mode === 'original') { doSort(null); return; }
                // toggle 型（名称/长度）：再次点击在正/倒序间切换
                const pair = TOGGLE_SORTS[mode];
                if (pair) {
                    doSort(currentSort === mode ? pair : mode);
                    return;
                }
                doSort(mode);
            });
            toolbar.appendChild(btn);
        });

        filterBar.appendChild(toolbar);
        return true;
    }

    /* ============ sub → 名称（仅用页面自身数据，无任何 fetch） ============
       站点读取内嵌 window.SteamDB.FreePackageData 后即 delete（时机不定，注入稍晚就会错过）；
       双路捕获：① document-start 轮询快照 window 属性 ② 错过则解析常驻 DOM 的内嵌 <script> 文本兜底 */

    const SUB_NAMES = new Map();  // subid → 名称
    let fpCaptured = false;
    let fpScriptDead = false;     // 内嵌脚本已完整却提取不出数据：不再重复扫描大文本

    function fillSubNames(rows) {
        for (const row of rows) {
            if (Array.isArray(row) && row[0] && typeof row[4] === 'string' && row[4]) {
                SUB_NAMES.set(row[0], row[4]);
            }
        }
    }

    function fpFinish(source) {
        if (SUB_NAMES.size === 0) return false;
        fpCaptured = true;
        console.log('[SFP] FreePackageData 快照:', SUB_NAMES.size, '条 sub→名称（' + source + '）');
        // 名称到位后重渲染（加载态期间不抢渲染，避免空骨架顶掉加载动画）
        if (ACT.preview && ACT.preview.isConnected && !ACT.preview.classList.contains('loading')) pvRender();
        return true;
    }

    function tryCaptureFp() {
        if (fpCaptured) return true;
        const d = window.SteamDB && window.SteamDB.FreePackageData;
        if (Array.isArray(d) && d.length > 0) {
            fillSubNames(d);
            return fpFinish('window 属性');
        }
        if (fpScriptDead) return false;
        return captureFromInlineScript();
    }

    /** 兜底解析：script 文本不受属性 delete 影响；进行中的脚本只有半截文本，
     *  按元素记录扫描进度（位置/深度/字符串态），轮询下轮增量续扫，避免每轮从头重复逐字符扫描 */
    const fpScanState = new WeakMap(); // script 元素 → { start, pos, depth, inStr }

    function captureFromInlineScript() {
        for (const s of document.querySelectorAll('script')) {
            const t = s.textContent;
            // "==UserScript==" 排除自身（本脚本文本同样含 "FreePackageData" 字样）
            if (!t || t.indexOf('FreePackageData') === -1 || t.indexOf('==UserScript==') !== -1) continue;

            let st = fpScanState.get(s);
            if (!st) {
                let start = t.indexOf('=', t.indexOf('FreePackageData')) + 1;
                while (start < t.length && (t[start] === ' ' || t[start] === '\t')) start++;
                if (t[start] !== '[') continue;
                st = { start, pos: start + 1, depth: 1, inStr: false }; // 起始 '[' 已计入深度
                fpScanState.set(s, st);
            }

            let end = -1;
            for (let i = st.pos; i < t.length; i++) {
                const c = t[i];
                if (st.inStr) {
                    if (c === '\\') i++;
                    else if (c === '"') st.inStr = false;
                    continue;
                }
                if (c === '"') st.inStr = true;
                else if (c === '[') st.depth++;
                else if (c === ']' && --st.depth === 0) { end = i; break; }
            }
            if (end < 0) { st.pos = t.length; continue; } // 尚未闭合：下轮从新增长部分续扫

            const arrText = t.slice(st.start, end + 1);
            try {
                fillSubNames(JSON.parse(arrText));
                return fpFinish('内嵌脚本');
            } catch (e) { /* 非 JSON 语法，退化为逐行正则提取 */ }
            const re = /\[\s*(\d+)\s*,\s*\[[^\]]*\]\s*,\s*\[[^\]]*\]\s*,\s*\[[^\]]*\]\s*,\s*"((?:[^"\\]|\\.)*)"/g;
            let m;
            while ((m = re.exec(arrText)) !== null) {
                let name = m[2];
                try { name = JSON.parse('"' + m[2] + '"'); } catch (e2) { }
                SUB_NAMES.set(parseInt(m[1], 10), name);
            }
            if (SUB_NAMES.size > 0) return fpFinish('内嵌脚本·正则');
            fpScriptDead = true;
            return false;
        }
        return false;
    }

    (function pollFp(n) {
        if (tryCaptureFp()) return;
        // 包列表已渲染且两条数据源均未命中：放弃捕获（分段条保持隐藏）
        if (document.querySelector('#freepackages .package')) return;
        if (n > 0) setTimeout(() => pollFp(n - 1), 60);
    })(1000);

    /* ============ 样式注入 ============ */

    function injectStyles() {
        if (document.getElementById('sfp-style') || !document.head) return;
        const style = document.createElement('style');
        style.id = 'sfp-style';
        // css 标签（=String.raw）仅为了让编辑器按 CSS 语法着色模板字面量；无替换无转义，运行时返回原文
        const css = String.raw;
        style.textContent = css`
/* 添加队列预览（位于原生添加框上方） */
#sfp-pv{margin:0 0 8px;border:1px solid hsl(204deg 100% 21%);border-radius:6px;background:rgba(0,0,0,.3);font-size:12px;overflow:hidden}
#sfp-pv .sfp-pv-head{display:flex;align-items:center;gap:10px;padding:5px 10px;border-bottom:1px solid rgba(255,255,255,.08)}
#sfp-pv .sfp-pv-title{font-weight:700;color:#c7d5e0;flex-shrink:0}
#sfp-pv .sfp-pv-prog{color:#66c0f4;font-weight:700;margin-left:auto;flex-shrink:0}
#sfp-pv .sfp-pv-prog.done{color:#2ed573}
/* 十万分段占比条（跟随当前筛选，1段=10万 subid 区间，宽度∝数量；色相随区间从青蓝渐变到红，悬停显示数据） */
/* 分段条弹性铺满：flex:1 占据标题与总数之间的全部剩余宽度（数据未就绪 display:none 时由 prog 的 margin-left:auto 兜底右推） */
#sfp-pv .sfp-pv-seg{display:flex;height:6px;flex:1 1 60px;min-width:60px;gap:1px;border-radius:3px;overflow:hidden;background:hsla(204deg 100% 21% / .25)}
#sfp-pv .sfp-pv-seg i{display:block;height:100%;min-width:2px;opacity:.8;transition:filter .15s,opacity .15s}
#sfp-pv .sfp-pv-seg i:hover{opacity:1;filter:brightness(1.3)}
/* 上下 padding 归零：分节标题（自带底色与内边距）吸顶后，容器顶部 padding 会在标题上方裸露出缝隙 */
#sfp-pv .sfp-pv-list{padding:0;max-height:300px;overflow-y:auto;position:relative}
#sfp-pv.big .sfp-pv-list{max-height:900px}
#sfp-pv .sfp-pv-done,#sfp-pv .sfp-pv-cur,#sfp-pv .sfp-pv-pend{display:grid;grid-template-columns:1fr 1fr;column-gap:14px;align-content:start}
#sfp-pv .sfp-pv-msg{display:flex;align-items:center;gap:8px;padding:2px 10px;white-space:nowrap;min-height:22px;color:#8f98a0}
#sfp-pv .sfp-pv-row{display:flex;align-items:center;gap:8px;padding:2px 10px;white-space:nowrap;min-height:22px;position:relative}
/* 左侧状态竖条（绿=成功 红=失败）：left:1px 右移 1px，避免贴住预览框边框 */
#sfp-pv .sfp-pv-row.ok::before,#sfp-pv .sfp-pv-row.err::before{content:'';position:absolute;left:1px;top:0;bottom:0;width:2px}
#sfp-pv .sfp-pv-row.ok{background:rgba(46,213,115,.1)}
#sfp-pv .sfp-pv-row.ok::before{background:#2ed573}
#sfp-pv .sfp-pv-row.err{background:rgba(255,107,107,.08)}
#sfp-pv .sfp-pv-row.err::before{background:#ff6b6b}
#sfp-pv .sfp-pv-ico{width:14px;text-align:center;flex-shrink:0;color:#8f98a0}
#sfp-pv .sfp-pv-ico svg{vertical-align:-2px}
#sfp-pv .sfp-pv-row.cur .sfp-pv-ico{color:hsl(204deg 100% 35%)}
#sfp-pv .sfp-pv-row.ok .sfp-pv-ico{color:#2ed573}
#sfp-pv .sfp-pv-row.err .sfp-pv-ico{color:#ff6b6b}
#sfp-pv .sfp-pv-no{color:#8f98a0;flex-shrink:0}
#sfp-pv .sfp-pv-row a{color:#66c0f4;flex-shrink:0}
#sfp-pv .sfp-pv-name{color:#c7d5e0;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}
/* 添加失败行名称后的 [Ignore]（点击转发到站点列表行自己的忽略按钮） */
#sfp-pv .sfp-pv-ignore{flex-shrink:0;margin-left:4px;cursor:pointer;color:#66c0f4;font-size:11px;user-select:none;white-space:nowrap}
#sfp-pv .sfp-pv-ignore:hover{border-bottom:1px solid rgba(102,192,244,.6)}
#sfp-pv .sfp-pv-ignore.ignored{color:#8f98a0;cursor:default}
#sfp-pv .sfp-pv-ignore.ignored:hover{border-bottom:none}
#sfp-pv .sfp-pv-cd{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto}
#sfp-pv .sfp-cd-bar{width:450px;max-width:32vw;height:6px;border-radius:3px;background:hsla(204deg 100% 21% / .35);overflow:hidden;flex-shrink:0}
#sfp-pv .sfp-cd-bar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,hsl(204deg 100% 27%),hsl(204deg 100% 45%),hsl(204deg 100% 35%));transition:width .8s linear;position:relative;overflow:hidden}
/* 充电动效：亮带从左到右持续扫过填充区 */
#sfp-pv .sfp-cd-bar i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,hsla(204deg 100% 75% / .55),transparent);animation:sfp-charge 2s linear infinite}
@keyframes sfp-charge{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
#sfp-pv .sfp-cd-txt{color:hsl(204deg 100% 65%);font-weight:700;min-width:42px;text-align:right;font-variant-numeric:tabular-nums;flex-shrink:0}
#sfp-pv .sfp-cd-txt.firing{min-width:96px;animation:sfp-firing 1s ease-in-out infinite}
@keyframes sfp-firing{0%,100%{opacity:.55}50%{opacity:1}}
#sfp-pv .sfp-pv-row.full{grid-column:1 / -1}
/* 分节标题（已添加/添加中/待添加）：状态色底整行，文字统一白灰 */
#sfp-pv .sfp-pv-sec-h{position:sticky;top:0;z-index:3;padding:4px 10px 2px;color:#c7d5e0;font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 吸顶底色须不透明（半透明会透出滚过的行）：原节色叠面板底(≈#171a21)的合成色 */
#sfp-pv .sfp-pv-sec-h.sec-done{background:#1d4735}
#sfp-pv .sfp-pv-sec-h.sec-cur{background:#203b56}
#sfp-pv .sfp-pv-sec-h.sec-pend{background:#3e2e4e}
#sfp-pv .sfp-pv-sec-h.paged{display:flex;align-items:center;gap:8px}
#sfp-pv .sfp-pv-sec-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 待添加数字右侧的剩余时间估算（待添加数 × 单条延迟，每秒走字） */
#sfp-pv .sfp-pv-eta{margin-left:10px;color:#66c0f4;font-weight:700;font-variant-numeric:tabular-nums}
#sfp-pv .sfp-pv-sec-hint{color:#8f98a0;font-weight:400;font-size:11px;flex-shrink:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
/* 待添加分页控件（位于"待添加 N"标题行右侧） */
#sfp-pv .sfp-pv-pg{display:flex;align-items:center;gap:3px;flex-shrink:0}
#sfp-pv .sfp-pv-pg button{min-width:22px;height:18px;padding:0 5px;border:1px solid rgba(255,255,255,.2);border-radius:3px;background:rgba(255,255,255,.04);color:#8f98a0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;line-height:1}
#sfp-pv .sfp-pv-pg button:hover:not(:disabled){border-color:rgba(102,192,244,.5);background:rgba(102,192,244,.1);color:#66c0f4}
#sfp-pv .sfp-pv-pg button:disabled{opacity:.35;cursor:default}
#sfp-pv .sfp-pv-pg .pg-lbl{color:#66c0f4;font-weight:700;font-size:11px;min-width:64px;text-align:center;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
#sfp-pv .sfp-pv-pg .pg-lbl input{width:44px;height:16px;padding:0 2px;font-size:11px;font-family:inherit;color:#c7d5e0;background:rgba(255,255,255,.06);border:1px solid rgba(102,192,244,.5);border-radius:3px;outline:none;text-align:center}
/* 已成功行右侧的 Steam 许可记录外链（新标签打开） */
#sfp-pv .sfp-pv-lic{display:inline-flex;align-items:center;height:18px;padding:0 8px;border:1px solid rgba(102,192,244,.35);border-radius:3px;background:rgba(102,192,244,.08);color:#66c0f4;font-size:11px;font-weight:700;text-decoration:none;cursor:pointer;font-family:inherit;line-height:1;flex-shrink:0}
#sfp-pv .sfp-pv-lic:hover{border-color:rgba(102,192,244,.6);background:rgba(102,192,244,.18)}
/* 显示全部按钮（未点 view all 时挂在"待添加 N"标题行右侧，点击触发站点 view all） */
#sfp-pv .sfp-pv-viewall{height:18px;padding:0 8px;border:1px solid rgba(102,192,244,.35);border-radius:3px;background:rgba(102,192,244,.08);color:#66c0f4;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;line-height:1;flex-shrink:0}
#sfp-pv .sfp-pv-viewall:hover{border-color:rgba(102,192,244,.6);background:rgba(102,192,244,.18)}
/* 隐藏官方添加框按钮（常驻显示，添加前禁用） */
#sfp-pv .sfp-pv-hide{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border:1px solid rgba(255,255,255,.28);border-radius:4px;background:rgba(255,255,255,.05);color:#8f98a0;font-weight:700;font-size:11px;cursor:pointer;font-family:inherit;line-height:1.4;flex-shrink:0}
#sfp-pv .sfp-pv-hide:hover:not(:disabled){background:rgba(255,255,255,.14)}
#sfp-pv .sfp-pv-hide:disabled{opacity:.4;cursor:not-allowed}
#sfp-pv .sfp-pv-hide.on{border-color:rgba(102,192,244,.5);background:rgba(102,192,244,.08);color:#66c0f4}
#sfp-pv .sfp-pv-hide.on:hover:not(:disabled){background:rgba(102,192,244,.22)}
/* 加载态科技动效 */
#sfp-pv.loading{border-color:rgba(102,192,244,.35);animation:sfp-glow 2.4s ease-in-out infinite}
@keyframes sfp-glow{0%,100%{box-shadow:0 0 6px rgba(102,192,244,.08)}50%{box-shadow:0 0 16px rgba(102,192,244,.28)}}
#sfp-pv .sfp-pv-load{grid-column:1 / -1;display:flex;align-items:center;gap:12px;padding:16px 12px;min-height:56px}
#sfp-pv .sfp-pv-ring{width:15px;height:15px;border-radius:50%;border:2px solid rgba(102,192,244,.18);border-top-color:#66c0f4;animation:sfp-spin .8s linear infinite;flex-shrink:0}
@keyframes sfp-spin{to{transform:rotate(360deg)}}
#sfp-pv .sfp-pv-loadtxt{font-weight:700;letter-spacing:3px;flex-shrink:0;background:linear-gradient(90deg,rgba(102,192,244,.25) 0%,#66c0f4 50%,rgba(102,192,244,.25) 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:sfp-shimmer 1.5s linear infinite}
@keyframes sfp-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
#sfp-pv .sfp-pv-scan{position:relative;flex:1;height:2px;border-radius:1px;background:rgba(102,192,244,.14);overflow:hidden}
#sfp-pv .sfp-pv-scan i{position:absolute;top:0;left:-35%;width:35%;height:100%;border-radius:1px;background:linear-gradient(90deg,transparent,#66c0f4,transparent);animation:sfp-scan 1.2s linear infinite}
@keyframes sfp-scan{to{left:100%}}
`;
        document.head.appendChild(style);
    }

    /* ============ 添加监视 ============
       站点添加：点击 #js-activate-now → 逐个 window.postMessage(StoreAddFreeLicense) →
       扩展结果经 BroadcastChannel("steamdb-extension") 回传，站点追加日志并调度下一发。
       本模块零全局污染（不包装原生方法，避免 SteamDB 反篡改检测卡死）：capture 快照队列、
       message 监听请求标记"正在添加"、BroadcastChannel 监听响应标记结果 */

    /** 站点队列含全部匹配包，hidden 只是显示限制："Showing first 500" 不影响添加范围，
     *  #js-activate-count 即队列真实长度（可见快照只是前缀，后续条目实时补充） */
    function readRealTotal() {
        const el = document.getElementById('js-activate-count');
        const n = el ? parseInt(el.textContent, 10) : NaN;
        return (isNaN(n) || n < 1) ? 0 : n;
    }

    /** 点击添加时快照当前可见队列（DOM 顺序 = 站点添加队列顺序） */
    function actSnapshot() {
        const g = document.getElementById(PANEL_ID);
        if (!g) return { queue: [], limited: false };
        const queue = [];
        const seen = new Set();
        let limited = false;
        for (const el of g.children) {
            if (el.classList.contains('package')) {
                if (el.hidden) continue;
                const a = el.getElementsByTagName('a')[0];
                if (!a) continue;
                const subid = parseInt(a.textContent.trim(), 10);
                if (!subid || seen.has(subid)) continue;
                seen.add(subid);
                queue.push({ subid, name: SUB_NAMES.get(subid) || domName(el) });
            } else if (el.tagName === 'DIV' && el.textContent.includes('Showing first')) {
                // 未点击 "view all"：可见列表只是队列前缀，队列全长看 #js-activate-count
                limited = true;
            }
        }
        return { queue, limited };
    }

    /* ---------- 原生添加框上方的队列预览 ---------- */

    let userScrolled = false;      // 用户手动滚动查看历史时暂停自动跟随
    let autoScrolling = false;     // 程序滚动中（不误判为用户滚动）

    function wireListScroll(list) {
        if (list.dataset.sfpWired) return;
        list.dataset.sfpWired = '1';
        list.addEventListener('scroll', () => {
            if (autoScrolling) return;
            const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 4;
            userScrolled = !atBottom;
        }, { passive: true });
    }

    /** 自动跟随对位：显示官方日志（窗口 300px）时"添加中"行居中；隐藏日志 big 模式（900px）时贴底（大窗口居中体验差） */
    function pvFollowScroll() {
        if (!ACT.preview) return;
        const list = ACT.preview.querySelector('.sfp-pv-list');
        const curEl = list && list.querySelector('.cur');
        if (!curEl) return;
        const maxTop = list.scrollHeight - list.clientHeight;
        const target = ACT.preview.classList.contains('big')
            ? maxTop
            : Math.min(maxTop, Math.max(0, curEl.offsetTop - (list.clientHeight - curEl.offsetHeight) / 2));
        if (Math.abs(list.scrollTop - target) > 2) {
            if (userScrolled) {
                // 用户在查看历史：若添加中行已远离可视区（超过1屏），恢复跟随
                const dist = curEl.offsetTop - list.scrollTop;
                if (dist < -list.clientHeight || dist > list.clientHeight * 2) {
                    userScrolled = false;
                } else {
                    return;
                }
            }
            autoScrolling = true;
            list.scrollTo({ top: target, behavior: 'smooth' });
            setTimeout(() => { autoScrolling = false; }, 400);
        }
    }

    function pvBuild() {
        if (ACT.preview && ACT.preview.isConnected) return;
        const loading = document.getElementById('loading');
        if (!loading || !loading.parentElement) return;

        const box = document.createElement('div');
        box.id = 'sfp-pv';

        const head = document.createElement('div');
        head.className = 'sfp-pv-head';

        const title = document.createElement('span');
        title.className = 'sfp-pv-title';
        title.textContent = '添加队列预览';

        const seg = document.createElement('span');
        seg.className = 'sfp-pv-seg';
        seg.style.display = 'none';

        const prog = document.createElement('span');
        prog.className = 'sfp-pv-prog';

        const hideBtn = document.createElement('button');
        hideBtn.type = 'button';
        hideBtn.className = 'sfp-pv-hide';
        hideBtn.disabled = !ACT.started; // 添加前禁用，pvRender 每次刷新状态
        hideBtn.addEventListener('click', () => toggleLoading());

        head.append(title, seg, prog, hideBtn);

        const list = document.createElement('div');
        list.className = 'sfp-pv-list';

        box.append(head, list);
        // 放在原生添加框（#loading）上方，添加前后位置不变
        loading.parentElement.insertBefore(box, loading);
        wireListScroll(list);
        // 待添加翻页：事件委托（列表内容每次全量重建，按钮不重复绑定）
        list.addEventListener('click', onPagerClick);

        ACT.preview = box;
        ACT.progEl = prog;
        ACT.segEl = seg;
        ACT.hideEl = hideBtn;
        ACT.els = {};
        segSig = -1; // 新 seg 元素初始 display:none，沿用旧 sig 缓存会让它永远隐藏
    }

    /** 数据未到位时的加载态（页面一加载就显示，带科技感动效） */
    function pvShowLoading() {
        if (!ACT.started && ACT.queue.length > 0) return; // 已有数据，无需加载态
        pvBuild();
        if (!ACT.preview || !ACT.preview.isConnected) return;
        if (ACT.preview.classList.contains('loading')) return; // 轮询不重置动画
        ACT.preview.classList.add('loading');
        ACT.progEl.textContent = '';

        const row = document.createElement('div');
        row.className = 'sfp-pv-load';
        const ring = document.createElement('span');
        ring.className = 'sfp-pv-ring';
        const txt = document.createElement('span');
        txt.className = 'sfp-pv-loadtxt';
        txt.textContent = '正在加载队列数据';
        const scan = document.createElement('span');
        scan.className = 'sfp-pv-scan';
        scan.appendChild(document.createElement('i'));
        row.append(ring, txt, scan);

        ACT.preview.querySelector('.sfp-pv-list').replaceChildren(row);
    }

    const PEND_PAGE = 50;   // 待添加分页：每页条数（全部条目可翻页浏览，性能友好）

    const NAME_MAX = 60;

    /** 游戏名过长截断（完整名称见悬停 title） */
    function truncName(n) {
        if (!n || n.length <= NAME_MAX) return n || '';
        return n.slice(0, NAME_MAX).trimEnd() + ' ...';
    }

    /** 行内 SVG 图标（octicon 风格，fill=currentColor 跟随 CSS color）：不用 ✔✖▶ 文本字符，
     *  Windows 下它们会落入彩色 emoji 字体（Segoe UI Emoji）导致图标颜色失控 */
    function svgIcon(kind) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('width', '13');
        svg.setAttribute('height', '13');
        svg.setAttribute('aria-hidden', 'true');
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('fill', 'currentColor');
        p.setAttribute('d', kind === 'ok'
            ? 'M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z'
            : kind === 'err'
                ? 'M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z'
                : kind === 'cur'
                    ? 'M4.5 3.2a.8.8 0 0 1 1.23-.67l7.4 4.7a.8.8 0 0 1 0 1.35l-7.4 4.7A.8.8 0 0 1 4.5 12.6V3.2z'
                    : 'M8 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z');
        svg.appendChild(p);
        return svg;
    }

    /** 构建单行（st 为结果状态，isCur 为当前添加项） */
    function pvRow(it, i, st, isCur) {
        // 挂 450px 限制进度条的行保持整行（半宽列放不下）
        const hasBar = !!(st && !st.ok && /rate limited/i.test(st.text)
            && ACT.rateSub === it.subid && ACT.rateUntil > 0);
        const row = document.createElement('div');
        row.className = 'sfp-pv-row'
            + (isCur || hasBar ? ' full' : '')
            + (isCur ? ' cur' : (st ? (st.ok ? ' ok' : ' err') : ''));

        const ico = document.createElement('span');
        ico.className = 'sfp-pv-ico';
        ico.appendChild(svgIcon(st ? (st.ok ? 'ok' : 'err') : (isCur ? 'cur' : 'dot')));
        if (isCur && st && !st.ok) ico.style.color = '#ff6b6b'; // 重试中的 ✖ 同样红（▶ 仍为蓝）

        const no = document.createElement('span');
        no.className = 'sfp-pv-no';
        no.textContent = '#' + (i + 1);

        const link = document.createElement('a');
        link.href = '/sub/' + it.subid + '/';
        link.textContent = it.subid;
        link.target = '_blank';
        link.rel = 'noopener';

        const name = document.createElement('span');
        name.className = 'sfp-pv-name';
        name.textContent = truncName(it.name);
        name.title = it.name;

        row.append(ico, no, link, name);

        // 触发限制：带时间的进度条（只挂在触发限制的那一行）
        if (hasBar) {
            const firing = ACT.rateUntil <= Date.now(); // 已到点：重试网络空窗期
            const cd = buildRateBar(firing);
            if (firing) cd.querySelector('.sfp-cd-txt').classList.add('firing');
            row.appendChild(cd);
            startCountdown();
        }

        // 添加失败行（已落定，非重试中）：名称后挂 [Ignore]——转发点击站点列表行自己的忽略按钮
        // （站点的忽略事件委托在包列表上，预览行不在列表内，直接挂同 class 按钮不会生效）
        if (st && !st.ok && !isCur) {
            const done = ACT.ignored.has(it.subid);
            const ig = document.createElement('span');
            ig.className = 'sfp-pv-ignore' + (done ? ' ignored' : '');
            ig.textContent = done ? '[已忽略]' : '[Ignore]';
            ig.title = done ? '已加入 SteamDB 忽略列表' : '将该包加入 SteamDB 忽略列表';
            if (!done) {
                ig.addEventListener('click', () => {
                    const btn = findSiteIgnore(it.subid);
                    if (!btn) return;
                    btn.click();
                    ACT.ignored.add(it.subid);
                    ig.textContent = '[已忽略]';
                    ig.classList.add('ignored');
                    ig.title = '已加入 SteamDB 忽略列表';
                });
            }
            row.appendChild(ig);
        }

        return row;
    }

    /** 在站点包列表中找到该 subid 行的 [Ignore] 按钮（添加中列表被隐藏，click() 对隐藏元素同样生效） */
    function findSiteIgnore(subid) {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return null;
        for (const pkg of panel.querySelectorAll('.package')) {
            const a = pkg.getElementsByTagName('a')[0];
            if (a && parseInt(a.textContent.trim(), 10) === subid) {
                return pkg.querySelector('.js-remove');
            }
        }
        return null;
    }

    function pvMsgRow(text) {
        const row = document.createElement('div');
        row.className = 'sfp-pv-row full';
        const ico = document.createElement('span');
        ico.className = 'sfp-pv-ico';
        ico.appendChild(svgIcon('dot'));
        const name = document.createElement('span');
        name.className = 'sfp-pv-name';
        name.textContent = text;
        row.append(ico, name);
        return row;
    }

    /** 分节标题行右侧的灰色提示（如"未点 view all"） */
    function pvHintEl(text) {
        const h = document.createElement('span');
        h.className = 'sfp-pv-sec-hint';
        h.textContent = text;
        return h;
    }

    /** 触发站点 view all：点击 "Showing first" 行内的链接/按钮（与 actSnapshot 同一识别方式） */
    function triggerViewAll() {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        for (const el of panel.children) {
            if (el.tagName === 'DIV' && el.textContent.includes('Showing first')) {
                const target = el.querySelector('a, button');
                if (target) { target.click(); return; }
            }
        }
        // 兜底：面板内任何 "view all" 字样的链接/按钮
        const fallback = Array.from(panel.querySelectorAll('a, button'))
            .find(el => /view all/i.test(el.textContent || ''));
        if (fallback) fallback.click();
    }

    /** "显示全部"按钮（未点 view all 时显示，点击加载全量后预览/分段条自动重算） */
    function pvViewAllBtn(rendered) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sfp-pv-viewall';
        b.textContent = '显示全部';
        b.title = `当前仅渲染前 ${rendered} 条（添加范围不受影响），点击加载全部`;
        b.addEventListener('click', triggerViewAll);
        return b;
    }

    /** 待添加区在队列中的起始索引（添加中=当前项后一位；添加前=0；结束后=队列末尾） */
    function pendStart() {
        if (!ACT.started) return 0;
        return ACT.finished ? ACT.queue.length : ACT.current + 1;
    }

    /** 已成功区条数（结束前=添加中前一位；结束=全部） */
    function doneCount() {
        if (!ACT.started) return 0;
        return ACT.finished ? ACT.queue.length : Math.max(0, ACT.current);
    }

    /** 分页计算：count 条每页 PEND_PAGE 条；manual=false 时取 anchor 页（待添加=第1页，已成功=最后一页） */
    function secPageInfo(count, manual, page, anchor) {
        const pages = Math.max(1, Math.ceil(Math.max(0, count) / PEND_PAGE));
        let p = manual ? page : anchor;
        if (p < 1) p = 1;
        if (p > pages) { p = pages; page = p; }
        return { page: p, pages };
    }

    /** 翻页控件（« ‹ 1/N › »，挂在分节标题行右侧） */
    function buildPager(page, pages, sec) {
        const pg = document.createElement('span');
        pg.className = 'sfp-pv-pg';
        pg.dataset.sec = sec;
        const mk = (label, act, dis, title) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = label;
            b.dataset.pg = act;
            b.title = title;
            if (dis) b.disabled = true;
            pg.appendChild(b);
        };
        mk('«', 'first', page <= 1, '回到第 1 页');
        mk('‹', 'prev', page <= 1, '上一页');
        const lbl = document.createElement('span');
        lbl.className = 'pg-lbl';
        lbl.textContent = page + ' / ' + pages;
        lbl.dataset.pg = 'goto';
        lbl.title = '点击输入页码跳转';
        pg.appendChild(lbl);
        mk('›', 'next', page >= pages, '下一页');
        mk('»', 'last', page >= pages, sec === 'done' ? '最后一页并跟随进度' : '最后一页');
        return pg;
    }

    /** 应用跳转页码：钳位到有效范围，写回对应分节状态并重渲染
     *  （待添加第 1 页 / 已成功最后一页 = 自动跟随位置，回到该页即恢复跟随） */
    function applyPage(p, pages, isDone) {
        p = Math.min(Math.max(1, p), pages);
        const anchor = isDone ? pages : 1;
        if (isDone) {
            ACT.doneManual = p !== anchor;
            ACT.donePage = p;
        } else {
            ACT.pendManual = p !== anchor;
            ACT.pendPage = p;
        }
        pvRender();
    }

    /** 页码跳转：点击页码标签就地变输入框（原生 prompt 会阻塞且部分环境被禁用）。
     *  Enter 确认跳转，Esc/失焦取消还原；closed 标记防移除后 blur 双触发 */
    function gotoPageEdit(lbl, cur, pages, isDone) {
        if (lbl.querySelector('input')) return;
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '1';
        input.max = String(pages);
        input.value = String(cur);
        input.title = `输入页码（1 - ${pages}），Enter 跳转，Esc 取消`;
        let closed = false;
        const done = (commit) => {
            if (closed) return;
            closed = true;
            if (commit) {
                const v = parseInt(input.value, 10);
                if (!isNaN(v)) applyPage(v, pages, isDone);
                else pvRender();
            } else {
                pvRender();
            }
        };
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') done(true);
            else if (e.key === 'Escape') done(false);
        });
        input.addEventListener('blur', () => done(false));
        lbl.replaceChildren(input);
        input.focus();
        input.select();
    }

    function onPagerClick(e) {
        const el = e.target.closest('[data-pg]');
        if (!el) return;
        const pg = el.closest('.sfp-pv-pg');
        const sec = pg ? pg.dataset.sec : '';
        const isDone = sec === 'done';
        const count = isDone ? doneCount()
            : (!ACT.started ? (ACT.realTotal || ACT.queue.length)
                : (ACT.finished ? 0 : Math.max(0, (ACT.realTotal || ACT.queue.length) - pendStart())));
        const pages = Math.max(1, Math.ceil(Math.max(0, count) / PEND_PAGE));
        const cur = (isDone ? ACT.doneManual : ACT.pendManual) ? (isDone ? ACT.donePage : ACT.pendPage) : (isDone ? pages : 1);
        const act = el.dataset.pg;
        let p = cur;
        if (act === 'first') p = 1;
        else if (act === 'prev') p = cur - 1;
        else if (act === 'next') p = cur + 1;
        else if (act === 'last') p = pages;
        else if (act === 'goto') { gotoPageEdit(el, cur, pages, isDone); return; }
        applyPage(p, pages, isDone);
    }

    /** 预览骨架：已成功 / 添加中 / 待添加 三节 */
    function pvEnsureSkeleton(list) {
        if (ACT.els.list === list && ACT.els.doneGrid && ACT.els.doneGrid.isConnected) return;
        const mk = cls => { const d = document.createElement('div'); d.className = cls; return d; };
        const doneH = mk('sfp-pv-sec-h paged sec-done');
        const doneGrid = mk('sfp-pv-done');
        const curH = mk('sfp-pv-sec-h sec-cur');
        const curGrid = mk('sfp-pv-cur');
        const pendH = mk('sfp-pv-sec-h paged sec-pend');
        const pendGrid = mk('sfp-pv-pend');
        const msg = mk('sfp-pv-msg');
        list.replaceChildren(doneH, doneGrid, curH, curGrid, pendH, pendGrid, msg);
        ACT.els = { list, doneH, doneGrid, curH, curGrid, pendH, pendGrid, msg };
    }

    /** 十万分段占比条：按 subid 每 10 万一个区间分桶，段宽∝数量（悬停显示区间/数量/占比）
     *  数据源与预览列表一致（ACT.queue，跟随当前筛选/排序），切换筛选即同步重算 */
    let segSig = -1;
    function pvRenderSeg() {
        const el = ACT.segEl;
        if (!el) return;
        const q = ACT.queue;
        // 集合不变仅重排（排序）时分段结果相同：条数+最小/最大/全量和与顺序无关，
        // 纯重排签名不变（跳过重算），不同集合也不会因哈希碰撞漏刷新
        let min = Infinity, max = 0, sum = 0;
        for (const it of q) {
            const v = it.subid;
            if (v < min) min = v;
            if (v > max) max = v;
            sum += v;
        }
        const sig = q.length + ':' + min + ':' + max + ':' + sum;
        if (sig === segSig) return;
        segSig = sig;
        el.replaceChildren();
        if (q.length < 2) { el.style.display = 'none'; return; }
        el.style.display = '';

        const W = 100000;
        const buckets = new Map();
        for (const it of q) {
            const b = Math.floor(it.subid / W);
            buckets.set(b, (buckets.get(b) || 0) + 1);
        }
        const ks = [...buckets.keys()].sort((a, b) => a - b);
        const m = ks.length;
        for (let i = 0; i < m; i++) {
            const k = ks[i];
            const n = buckets.get(k);
            const seg = document.createElement('i');
            seg.style.flex = n;
            // 色相随区间位置铺开色谱：低 subid 青蓝(200°) → 高 subid 红(0°)，次序一目了然
            seg.style.background = `hsl(${m > 1 ? 200 - (200 * i / (m - 1)) : 200}deg 65% 52%)`;
            const from = (k * W).toLocaleString();
            const to = (k * W + W - 1).toLocaleString();
            seg.title = `subid ${from} - ${to}：${n} 个（${(n / q.length * 100).toFixed(1)}%）`;
            el.appendChild(seg);
        }
        // 未点 view all 时队列只是已渲染前缀：标题注明覆盖范围
        el.title = (ACT.limited && ACT.realTotal > q.length)
            ? `当前筛选共 ${ACT.realTotal} 条，此处仅统计已渲染 ${q.length} 条（点击"待添加"行"显示全部"加载完整）`
            : `当前筛选 ${q.length} 条`;
    }

    function pvRender() {
        if (!ACT.preview || !ACT.preview.isConnected) return;
        ACT.preview.classList.remove('loading');
        const list = ACT.preview.querySelector('.sfp-pv-list');
        if (!list) return;
        pvEnsureSkeleton(list);
        const E = ACT.els;
        const total = ACT.queue.length;

        // 进度与待添加计数以站点真实队列长度为准（未点 view all 时快照只是前缀）
        const realTotal = ACT.realTotal || total;
        let progText = `${ACT.done} / ${realTotal}`;
        if (ACT.finished) progText += ' · 结束';
        ACT.progEl.classList.toggle('done', !!ACT.finished);
        ACT.progEl.textContent = (total === 0 && !ACT.started) ? '' : progText;
        pvRenderSeg();

        // 隐藏官方日志按钮：常驻显示；添加前禁用（官方日志框尚无内容，隐藏无意义）
        ACT.hideEl.disabled = !ACT.started;
        updateHideBtn();

        // 添加中的条目可能还在重试（如触发限制）：其结果未落入上方区块，计数暂不计入
        const active = ACT.started && !ACT.finished && ACT.current >= 0 && ACT.current < total;
        const curSt = active ? ACT.status.get(ACT.queue[ACT.current].subid) : null;
        let okN = ACT.okCount, errN = ACT.errCount;
        if (curSt) curSt.ok ? okN-- : errN--;

        // ---- 已成功层：分页（默认最后一页跟随进度；手动翻页后停留，» 恢复跟随） ----
        const dCnt = doneCount();
        if (dCnt > 0) {
            const { page, pages } = secPageInfo(dCnt, ACT.doneManual, ACT.donePage, Infinity);
            ACT.donePage = page;
            E.doneH.style.display = '';
            E.doneGrid.style.display = '';

            const t = document.createElement('span');
            t.className = 'sfp-pv-sec-t';
            t.textContent = `已成功 ${okN}` + (errN ? ` · 失败 ${errN}` : '');
            // 许可记录外链：新标签打开 Steam 许可页面，核对添加结果
            const lic = document.createElement('a');
            lic.className = 'sfp-pv-lic';
            lic.href = 'https://store.steampowered.com/account/licenses';
            lic.target = '_blank';
            lic.rel = 'noopener noreferrer';
            lic.textContent = '许可记录';
            lic.title = '在新标签页打开 Steam 许可记录页面';
            E.doneH.replaceChildren(t, lic, ...(pages > 1 ? [buildPager(page, pages, 'done')] : []));

            const from = (page - 1) * PEND_PAGE;
            const to = Math.min(from + PEND_PAGE, dCnt);
            const frag = document.createDocumentFragment();
            for (let i = from; i < to; i++) {
                frag.appendChild(pvRow(ACT.queue[i], i, ACT.status.get(ACT.queue[i].subid), false));
            }
            E.doneGrid.replaceChildren(frag);
        } else {
            E.doneH.style.display = 'none';
            E.doneGrid.style.display = 'none';
        }

        // ---- 添加中 ----（active 已在上方计算，与计数口径一致）
        const cur = ACT.current;
        if (active) {
            E.curH.style.display = '';
            E.curGrid.style.display = '';
            E.curH.textContent = '添加中';
            E.curGrid.replaceChildren(pvRow(ACT.queue[cur], cur, ACT.status.get(ACT.queue[cur].subid), true));
        } else {
            E.curH.style.display = 'none';
            E.curGrid.style.display = 'none';
        }

        // ---- 待添加层：分页（默认第 1 页跟随添加进度；手动翻页后停留，« 恢复跟随） ----
        const ps = pendStart();
        const pendCount = !ACT.started ? realTotal : (ACT.finished ? 0 : Math.max(0, realTotal - ps));
        if (pendCount > 0) {
            const { page, pages } = secPageInfo(pendCount, ACT.pendManual, ACT.pendPage, 1);
            ACT.pendPage = page;
            E.pendH.style.display = '';
            E.pendGrid.style.display = '';
            E.msg.style.display = 'none';

            const t = document.createElement('span');
            t.className = 'sfp-pv-sec-t';
            const cnt = document.createElement('span');
            cnt.textContent = `待添加 ${pendCount}`;
            t.appendChild(cnt);

            // 剩余时间 = 待添加数 × 单条延迟（大队列几乎条条限流，实际节奏即每条一个 delay）；
            // 添加前静态显示不走字；添加中基准仅在待添加集变化时重设（条数+首条 subid 签名），每秒递减
            const etaEl = document.createElement('span');
            etaEl.className = 'sfp-pv-eta';
            etaEl.title = `按每条 ${rateDelayMs() / 1000} 秒估算`;
            if (!ACT.started) {
                etaBase = null; // 清旧轮基准，开始添加时从当前时刻起算
                etaEl.textContent = '预计剩余 ' + fmtEta(pendCount * rateDelayMs() / 1000);
            } else {
                const etaQid = pendCount + ':' + (ps < ACT.queue.length ? ACT.queue[ps].subid : 0);
                if (!etaBase || etaBase.qid !== etaQid) {
                    etaBase = { count: pendCount, qid: etaQid, t0: Date.now() };
                }
                etaEl.textContent = '预计剩余 ' + fmtEta(etaBase.count * rateDelayMs() / 1000 - (Date.now() - etaBase.t0) / 1000);
                startEtaTimer();
            }
            t.appendChild(etaEl);

            // 未点 view all：添加前显示"显示全部"按钮（点击触发站点 view all）；添加后越过前缀时文字提示
            let hintEl = null;
            if (ACT.limited) {
                if (!ACT.started) {
                    if (total < realTotal) hintEl = pvViewAllBtn(total);
                } else if (ps >= total && ps < realTotal) {
                    hintEl = pvHintEl('未点 view all：后续条目添加时实时显示');
                }
            }
            E.pendH.replaceChildren(t, ...(hintEl ? [hintEl] : []), ...(pages > 1 ? [buildPager(page, pages, 'pend')] : []));

            const from = ps + (page - 1) * PEND_PAGE;
            const to = Math.min(from + PEND_PAGE, total);
            const frag = document.createDocumentFragment();
            for (let i = from; i < to; i++) {
                frag.appendChild(pvRow(ACT.queue[i], i, null, false));
            }
            if (from >= to) frag.appendChild(pvMsgRow('本页暂无条目（未点 view all：后续条目添加时实时补充）'));
            E.pendGrid.replaceChildren(frag);
        } else {
            E.pendH.style.display = 'none';
            E.pendGrid.style.display = 'none';
            E.pendH.replaceChildren(); // 清掉残留 eta 元素：倒计时器检测不到元素自动停止
            if (ACT.started) {
                E.msg.style.display = '';
                E.msg.textContent = '队列已处理完毕';
            } else if (total === 0) {
                E.msg.style.display = '';
                E.msg.textContent = '当前筛选无条目';
            } else {
                E.msg.style.display = 'none';
            }
        }

        // 自动跟随对位（模式见 pvFollowScroll；人工向上滚动查看历史时暂不抢滚动条）
        pvFollowScroll();
    }

    /* ---------- 限制等待进度条（delay 来源：站点默认 180s；URL ?delay= 手动指定，脚本自动跟随） ---------- */

    /** 与站点 freepackages.js 完全一致的 delay 读取（秒）；document-start 的间隔报告同样复用 */
    function currentDelaySec() {
        const d = parseInt(new URLSearchParams(location.search).get('delay'), 10);
        return isNaN(d) || d < 10 ? 180 : d;
    }

    function rateDelayMs() {
        return currentDelaySec() * 1000;
    }

    /** 秒数折算为 年/月(30天)/天/小时/分/秒，零值单位省略 */
    function fmtEta(sec) {
        sec = Math.max(0, Math.floor(sec));
        const y = Math.floor(sec / 31536000);
        const mo = Math.floor(sec % 31536000 / 2592000);
        const d = Math.floor(sec % 2592000 / 86400);
        const h = Math.floor(sec % 86400 / 3600);
        const m = Math.floor(sec % 3600 / 60);
        const s = sec % 60;
        const parts = [];
        if (y) parts.push(y + '年');
        if (mo) parts.push(mo + '月');
        if (d) parts.push(d + '天');
        if (h) parts.push(h + '小时');
        if (m) parts.push(m + '分');
        if (!parts.length || s) parts.push(s + '秒');
        return parts.join('');
    }

    /** 待添加剩余时间估算：仅添加中每秒走字（添加前静态显示，etaBase=null 时自停） */
    let etaBase = null;
    let etaTimer = 0;

    function startEtaTimer() {
        if (etaTimer) return;
        etaTimer = setInterval(() => {
            const el = document.querySelector('#sfp-pv .sfp-pv-eta');
            if (!el || !etaBase || !ACT.started || ACT.finished) {
                clearInterval(etaTimer);
                etaTimer = 0;
                return;
            }
            const remain = etaBase.count * rateDelayMs() / 1000 - (Date.now() - etaBase.t0) / 1000;
            el.textContent = '预计剩余 ' + fmtEta(remain);
        }, 1000);
    }

    /** 限制进度：已等待占比（0-100）与剩余秒数 */
    function rateProgress() {
        const total = Math.max(1, ACT.rateUntil - ACT.rateStart);
        const remainMs = ACT.rateUntil - Date.now();
        const pct = Math.min(100, Math.max(0, Math.round((1 - remainMs / total) * 100)));
        const left = Math.max(0, Math.ceil(remainMs / 1000));
        return { pct, left };
    }

    function buildRateBar(firing) {
        const { pct, left } = rateProgress();
        const cd = document.createElement('span');
        cd.className = 'sfp-pv-cd';
        const bar = document.createElement('span');
        bar.className = 'sfp-cd-bar';
        const fill = document.createElement('i');
        fill.style.width = firing ? '100%' : pct + '%';
        bar.appendChild(fill);
        const txt = document.createElement('span');
        txt.className = 'sfp-cd-txt';
        txt.textContent = firing ? '正在添加......' : left + 's';
        cd.append(bar, txt);
        return cd;
    }

    let cdTimer = 0;

    function startCountdown() {
        if (cdTimer) return;
        cdTimer = setInterval(() => {
            const els = document.querySelectorAll('#sfp-pv .sfp-pv-cd');
            if (ACT.finished || els.length === 0) {
                clearInterval(cdTimer);
                cdTimer = 0;
                els.forEach(el => el.remove());
                return;
            }
            // 到点后不再移除进度条：保持满格，行内文案切为"正在添加......"
            // （站点实际重试有 2-3s 网络空窗，避免状态闪断）
            if (ACT.rateUntil <= Date.now()) {
                for (const el of els) {
                    const fill = el.querySelector('.sfp-cd-bar i');
                    if (fill) fill.style.width = '100%';
                    const txt = el.querySelector('.sfp-cd-txt');
                    if (txt) { txt.textContent = '正在添加......'; txt.classList.add('firing'); }
                }
                return;
            }
            const { pct, left } = rateProgress();
            for (const el of els) {
                const fill = el.querySelector('.sfp-cd-bar i');
                if (fill) fill.style.width = pct + '%';
                const txt = el.querySelector('.sfp-cd-txt');
                if (txt) txt.textContent = left + 's';
            }
        }, 1000);
    }

    /* ---------- 暂停 / 继续 ---------- */

    /* 隐藏/恢复官方添加框（#loading） */
    let loadingHidden = false;

    function toggleLoading() {
        const loading = document.getElementById('loading');
        if (!loading) return;
        loadingHidden = !loadingHidden;
        loading.style.display = loadingHidden ? 'none' : '';
        // 联动预览高度：官方日志让位后预览撑到 900px，恢复则回落 300px
        if (ACT.preview) {
            ACT.preview.classList.toggle('big', loadingHidden);
            // 高度模式切换后立即按新模式对位：隐藏日志→贴底，恢复日志→添加行居中
            userScrolled = false;
            pvFollowScroll();
        }
        updateHideBtn();
    }

    function updateHideBtn() {
        if (!ACT.hideEl) return;
        ACT.hideEl.textContent = loadingHidden ? '显示官方日志' : '隐藏官方日志';
        ACT.hideEl.classList.toggle('on', loadingHidden);
    }

    function actSetSortDisabled(dis) {
        if (isSorting) return; // 排序流程自身管理按钮状态
        document.querySelectorAll('#' + TOOLBAR_ID + ' .sfd-fp-sort-btn').forEach(btn => {
            btn.disabled = dis;
            btn.style.opacity = dis ? '0.5' : '';
            btn.style.cursor = dis ? 'not-allowed' : '';
        });
    }

    /** 添加进行中禁用站点筛选按钮（中途换筛选会重建站点队列，预览与计数全部失真），结束时恢复 */
    function actSetFilterDisabled(dis) {
        document.querySelectorAll('.js-filter').forEach(btn => {
            btn.disabled = dis;
            btn.style.opacity = dis ? '0.5' : '';
            btn.style.cursor = dis ? 'not-allowed' : '';
        });
    }

    /* ---------- 监视初始化 ---------- */

    /** 整轮复位：空态 / 添加前刷新 / 开始新一轮 三个入口共用的状态清理 */
    function resetRound() {
        ACT.queue = [];
        ACT.idxOf.clear();
        ACT.status.clear();
        ACT.ignored.clear();
        ACT.current = -1;
        ACT.done = 0;
        ACT.okCount = 0;
        ACT.errCount = 0;
        ACT.lastSub = 0;
        ACT.rateUntil = 0;
        ACT.rateStart = 0;
        ACT.rateSub = 0;
        ACT.realTotal = 0;
        ACT.limited = false;
        ACT.started = false;
        ACT.finished = false;
        ACT.pendPage = 1;
        ACT.pendManual = false;
        ACT.donePage = 1;
        ACT.doneManual = false;
    }

    /** 筛选结果为空：空态视图（此前直接返回会一直残留上一筛选的旧数据或永久加载态） */
    function pvShowEmpty() {
        resetRound();
        pvBuild();
        pvRender();
    }

    /** 添加前：队列就绪即显示预览（跟随排序/筛选实时刷新）；
     *  force=true 时强制刷新并复位上一轮汇总（换筛选/排序后允许再次开始） */
    function refreshPreActivation(force) {
        if (ACT.started && !ACT.finished) return; // 添加进行中
        if (ACT.started && !force) return;        // 已结束：保留汇总，仅显式刷新时复位
        const snap = actSnapshot();
        if (snap.queue.length === 0) { pvShowEmpty(); return; } // 空筛选：空态

        // 上一轮已结束：整轮复位，回到"待添加"预览并允许再次开始
        resetRound();
        ACT.queue = snap.queue;
        ACT.limited = snap.limited;
        ACT.realTotal = Math.max(readRealTotal(), snap.queue.length);

        pvBuild();
        pvRender();
    }

    function onActivateClick() {
        if (ACT.started && !ACT.finished) return; // 进行中忽略重复点击；已结束允许再次开始
        let snap = actSnapshot();
        if (snap.queue.length === 0) return;
        // 未点 view all：先自动触发站点 view all 展开全量列表并重新快照，
        // 预览/分段条/行内名称随即完整（添加范围本就不受渲染条数限制影响）
        if (snap.limited) {
            triggerViewAll();
            snap = actSnapshot();
            if (snap.queue.length === 0) return;
        }

        // 二次开始不经过 refreshPreActivation：整轮复位（lastSub 残留会让新轮首条与上一轮末条相同时漏计 1 条）
        resetRound();
        ACT.started = true;
        ACT.queue = snap.queue;
        ACT.limited = snap.limited;
        ACT.realTotal = Math.max(readRealTotal(), snap.queue.length);
        snap.queue.forEach((it, i) => ACT.idxOf.set(it.subid, i));

        // 站点 handler 同步清空 #loading 后重建预览（此时位置已移到 #loading 上方）
        setTimeout(() => {
            pvBuild();
            pvRender();
        }, 0);

        actSetSortDisabled(true);
        actSetFilterDisabled(true);
        console.log('[SFP] 添加队列:', ACT.realTotal, '条（可见前缀', snap.queue.length, '条）',
            snap.limited ? '，未点 view all' : '');
    }

    function onMessage(e) {
        if (e.origin !== window.location.origin) return;
        const msg = e.data;
        if (!msg || typeof msg !== 'object') return;

        if (!ACT.started || ACT.finished) return;
        if (msg.type !== 'steamdb:extension-query' || msg.contentScriptQuery !== 'StoreAddFreeLicense') return;

        const idx = ACT.idxOf.get(msg.subid);
        if (idx !== undefined) {
            ACT.current = idx;
        } else if (ACT.limited) {
            // 越过可见前缀：添加请求到达时实时补充进队列
            ACT.queue.push({ subid: msg.subid, name: SUB_NAMES.get(msg.subid) || '' });
            ACT.idxOf.set(msg.subid, ACT.queue.length - 1);
            ACT.current = ACT.queue.length - 1;
        } else {
            return;
        }
        pvRender();
    }

    function onResponse(d) {
        if (!ACT.started || ACT.finished) return;
        if (!d || d.type !== 'steamdb:extension-response') return;
        const req = d.request;
        if (!req || req.contentScriptQuery !== 'StoreAddFreeLicense') return;
        // 只认本页队列内的 subid：BroadcastChannel 全标签页广播，杂散响应不得污染计数
        if (!ACT.idxOf.has(req.subid)) return;

        // 站点串行添加，同一 subid 连续出现 = rate limit 重试，不重复计数
        if (req.subid !== ACT.lastSub) {
            ACT.done++;
            ACT.lastSub = req.subid;
        }
        const err = (d.response && d.response.error) || '';
        // 重试会覆盖旧状态，先回退旧计数
        const prev = ACT.status.get(req.subid);
        if (prev) prev.ok ? ACT.okCount-- : ACT.errCount--;
        ACT.status.set(req.subid, { ok: !err, text: err || 'OK' });
        err ? ACT.errCount++ : ACT.okCount++;
        if (/rate limited/i.test(err)) {
            ACT.rateStart = Date.now();
            ACT.rateUntil = ACT.rateStart + rateDelayMs();
            ACT.rateSub = req.subid;
            startCountdown();
        }
        // 兜底结束判定：末条成功响应即收尾（日志检测为主路，这里防日志文案变更/日志框缺失）
        // 仅认成功：末条首响若是 rate limit，重试成功前不能提前定格
        if (!err && ACT.realTotal > 0 && ACT.done >= ACT.realTotal) markFinished();
        pvRender();
    }

    /** 结束：恢复排序/筛选按钮，预览定格"已处理完毕"。日志检测与响应计数兜底双路都经此去重 */
    function markFinished() {
        if (ACT.finished) return;
        ACT.finished = true;
        actSetSortDisabled(false);
        actSetFilterDisabled(false);
        pvRender();
    }

    let loadingObsWired = false;

    function wireLoadingObserver() {
        const loading = document.getElementById('loading');
        if (!loading || loadingObsWired) return;
        loadingObsWired = true;

        const obs = new MutationObserver((muts) => {
            // 站点日志追加：只检查本次新增节点（全量扫描 loading.children 是 O(n²)，4.8万条日志会拖死页面）
            if (ACT.started && !ACT.finished) {
                outer:
                for (const mut of muts) {
                    for (const el of mut.addedNodes) {
                        if (!(el instanceof HTMLElement) || el.tagName !== 'H4') continue;
                        const txt = el.textContent || '';
                        if (txt.includes('Script finished') || txt.includes('Received license activation')) {
                            markFinished();
                            break outer;
                        }
                    }
                }
            }
            if (ACT.started && ACT.preview && !ACT.preview.isConnected) {
                pvBuild();
                pvRender();
            }
        });
        // subtree：日志行即使被站点写进子容器也能检测到结束标记
        obs.observe(loading, { childList: true, subtree: true });
    }

    function initActMonitor() {
        // 1. 捕获添加按钮点击（capture 先于站点 handler，此时列表尚未隐藏）
        document.addEventListener('click', (e) => {
            const t = e.target instanceof Element ? e.target : null;
            if (t && t.closest('#js-activate-now')) onActivateClick();
            // 站点筛选按钮点击后刷新预览（E() 同步执行，稍等一拍确保 hidden 全部写完）；
            // 上一轮结束后换筛选也强制刷新（复位回"待添加"预览，允许再次开始）
            if (t && t.closest('.js-filter') && (!ACT.started || ACT.finished)) {
                setTimeout(() => refreshPreActivation(true), 600);
            }
        }, true);

        // 2. window message 事件监听添加请求 + 暂停时扣下响应（同源自派发，零全局污染）
        window.addEventListener('message', onMessage);

        // 3. BroadcastChannel 监听响应 → 标记结果
        try {
            const bc = new BroadcastChannel('steamdb-extension');
            bc.addEventListener('message', (c) => onResponse(c.data));
        } catch (e) {
            console.warn('[SFP] BroadcastChannel 不可用，预览将无结果标记');
        }
    }

    /* ============ 货币名称中文化（/sub/* 与 /app/* 的价格表 + 货币切换器） ============ */

    // 按英文全名匹配而非 data-cc（多个 cc 共用同一货币变体，新增 cc 只要名称已知即可翻译）；
    // 未命中保持英文，末两条是已移除货币（底部 Removed 行以代码显示）
    const CURRENCY_ZH = {
        'Chinese Yuan': '人民币',
        'Indian Rupee': '印度卢比',
        'Philippine Peso': '菲律宾比索',
        'Indonesian Rupiah': '印尼盾',
        'Ukrainian Hryvnia': '乌克兰格里夫纳',
        'CIS - U.S. Dollar': '独联体 - 美元',
        'MENA - U.S. Dollar': '中东北非 - 美元',
        'LATAM - U.S. Dollar': '拉丁美洲 - 美元',
        'SASIA - U.S. Dollar': '南亚 - 美元',
        'Chilean Peso': '智利比索',
        'Uruguayan Peso': '乌拉圭比索',
        'Vietnamese Dong': '越南盾',
        'Peruvian Sol': '秘鲁索尔',
        'Thai Baht': '泰铢',
        'Costa Rican Colon': '哥斯达黎加科朗',
        'Brazilian Real': '巴西雷亚尔',
        'Japanese Yen': '日元',
        'Mexican Peso': '墨西哥比索',
        'Malaysian Ringgit': '马来西亚林吉特',
        'South Korean Won': '韩元',
        'Kazakhstani Tenge': '哈萨克斯坦坚戈',
        'South African Rand': '南非兰特',
        'Taiwan Dollar': '新台币',
        'Hong Kong Dollar': '港币',
        'Singapore Dollar': '新加坡元',
        'Kuwaiti Dinar': '科威特第纳尔',
        'Qatari Riyal': '卡塔尔里亚尔',
        'Canadian Dollar': '加拿大元',
        'Saudi Riyal': '沙特里亚尔',
        'U.S. Dollar': '美元',
        'Colombian Peso': '哥伦比亚比索',
        'New Zealand Dollar': '新西兰元',
        'U.A.E. Dirham': '阿联酋迪拉姆',
        'Australian Dollar': '澳大利亚元',
        'Polish Zloty': '波兰兹罗提',
        'British Pound': '英镑',
        'Euro': '欧元',
        'Norwegian Krone': '挪威克朗',
        'Swiss Franc': '瑞士法郎',
        'Israeli New Shekel': '以色列新谢克尔',
        'Russian Ruble': '俄罗斯卢布',
        'ARS': '阿根廷比索',
        'TRY': '土耳其里拉',
    };

    // 货币切换器区域的界面文案
    const UI_ZH = {
        'Set your currency': '设置你的货币',
        'Compare all currencies': '对比所有货币',
    };

    // 中文 → 英文反向映射：翻译开关关闭时据此还原原文
    const ZH_EN = {};
    for (const [en, zh] of Object.entries(CURRENCY_ZH)) ZH_EN[zh] = en;
    for (const [en, zh] of Object.entries(UI_ZH)) ZH_EN[zh] = en;

    const zhFor = (en) => CURRENCY_ZH[en] || UI_ZH[en];

    function onPricePage() {
        // 严格匹配路径段，避免 /subscribe 之类前缀误报
        return /^\/(sub|app|bundle)(\/|$)/.test(location.pathname);
    }

    /** 单个元素全部文本节点逐一查表替换（幂等，已是中文时查表 miss 自然跳过）；
     *  仅命中时才标 data-sfp-zh：未译元素不进还原扫描集 */
    function zhOne(el) {
        if (!el) return;
        let hit = false;
        for (const n of el.childNodes) {
            if (n.nodeType !== Node.TEXT_NODE || !n.textContent.trim()) continue;
            const en = n.textContent.trim();
            const zh = zhFor(en);
            if (zh) {
                n.textContent = n.textContent.replace(en, zh);
                hit = true;
                if (!el.title) el.title = en; // hover 可见英文原名
            }
        }
        if (hit) el.dataset.sfpZh = '1';
    }

    /** 翻译价格表 + 货币切换器（当前货币按钮 / 下拉列表 / 移动端对比按钮）；
     *  仅 sub/app/bundle 页执行：freepackages 页 6 万行 DOM 上跑类选择器开销可观，直接跳过。
     *  幂等全量而非按 data 标记跳过：站点切换货币只改既有文本节点内容，靠标记会漏译 */
    function translateCurrencies() {
        if (!onPricePage()) return;
        for (const el of document.querySelectorAll('.price-line, #js-currency-selector button[data-cc]')) {
            zhOne(el);
        }
        const sel = document.getElementById('js-currency-selector-btn');
        if (sel) {
            zhOne(sel.querySelector('.single-price-name'));
            zhOne(sel.querySelector('.single-price-generic'));
        }
        zhOne(document.getElementById('js-currency-comparer'));
    }

    /** 关闭翻译：已译元素（data-sfp-zh 定位）按反向映射还原英文原文（与 zhOne 同为全文本节点扫描） */
    function restoreCurrencies() {
        for (const el of document.querySelectorAll('[data-sfp-zh]')) {
            for (const n of el.childNodes) {
                if (n.nodeType !== Node.TEXT_NODE || !n.textContent.trim()) continue;
                const zh = n.textContent.trim();
                const en = ZH_EN[zh];
                if (en) n.textContent = n.textContent.replace(zh, en);
            }
            if (zhFor(el.title)) el.removeAttribute('title'); // 只删翻译时写入的英文原名，站点原生 title 不动
            delete el.dataset.sfpZh;
        }
    }

    /** 送礼阈值：两区差价 ≤15% 才可送（便宜区价 ×1.15 ≥ 主货币价）；localStorage 写 sfp-gift-ratio（如 1.20）可覆盖 */
    const GIFT_RATIO = (() => {
        try {
            const v = parseFloat(localStorage.getItem('sfp-gift-ratio'));
            if (v >= 1) return v;
        } catch (e) { }
        return 1.15;
    })();

    /** 送礼判定图标（差价 ≤ GIFT_RATIO 才显示），在货币名右侧画粉色礼物 */
    const GIFT_HTML = `<svg class="sfp-gift" width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><title>差价≤${Math.round((GIFT_RATIO - 1) * 100)}%，可跨区送礼</title><path fill-rule="evenodd" d="M3.3 3.2A2.1 1.5 0 1 0 7.5 3.2 2.1 1.5 0 1 0 3.3 3.2ZM4.4 3.2A1 .6 0 1 0 6.4 3.2 1 .6 0 1 0 4.4 3.2ZM8.5 3.2A2.1 1.5 0 1 0 12.7 3.2 2.1 1.5 0 1 0 8.5 3.2ZM9.6 3.2A1 .6 0 1 0 11.6 3.2 1 .6 0 1 0 9.6 3.2Z"/><rect x="6.7" y="1.9" width="2.6" height="2.9" rx=".6"/><rect x="2.2" y="5.4" width="11.6" height="2.2" rx=".6"/><rect x="3.2" y="8.4" width="4.2" height="6.2" rx=".6"/><rect x="8.6" y="8.4" width="4.2" height="6.2" rx=".6"/></svg>`;

    /** 主货币行检测（markPriceCompare / markCnyCurrent 共用）：
     *  优先站点标记的当前行 tr.table-prices-current；缺失时按切换器选中按钮（btn-primary）的 data-cc 兜底 */
    function findMainRow(table) {
        let tr = table.querySelector('tbody tr.table-prices-current');
        if (!tr) {
            const sel = document.querySelector('#js-currency-selector .btn-primary[data-cc]');
            const td = sel ? table.querySelector(`tbody td.price-line[data-cc="${sel.dataset.cc}"]`) : null;
            tr = td ? td.closest('tr') : null;
        }
        return tr;
    }

    /** 价格对比标注：Converted Price 低于主货币的行 → sfp-below（绿底），差价 ≤ GIFT_RATIO 的行加礼物图标，
     *  全表最低 → sfp-lowest（更强突出）；主货币 N/A 或行缺失时无基准，只标全表最低价。
     *  Converted 列只带 data-sort，最低记录列多带 data-sort-column-key，据此区分；N/A（-1）跳过。
     *  换货币/点列头重排后表格重渲染，观察器触发重算（先清旧标记与旧图标，幂等） */
    function markPriceCompare() {
        if (!onPricePage()) return;
        for (const table of document.querySelectorAll('table.table-prices')) {
            const mainTr = findMainRow(table);
            // 主货币 Converted 基准：N/A 行为 -1、行缺失为 NaN，均不构成可对比项（mainV > 0 才有效）
            const mainTd = mainTr ? mainTr.querySelector('td[data-sort]:not([data-sort-column-key])') : null;
            const mainV = mainTd ? parseFloat(mainTd.dataset.sort) : NaN;

            let min = Infinity;
            const hits = [];
            for (const tr of table.querySelectorAll('tbody tr')) {
                tr.classList.remove('sfp-lowest', 'sfp-below');
                for (const g of tr.querySelectorAll('.sfp-gift')) g.remove();
                const td = tr.querySelector('td[data-sort]:not([data-sort-column-key])');
                const v = td ? parseFloat(td.dataset.sort) : NaN;
                if (!(v > 0)) continue;
                hits.push([tr, v]);
                if (v < min) min = v;
            }
            for (const [tr, v] of hits) {
                if (mainV > 0 && v < mainV) {
                    tr.classList.add('sfp-below');
                    const nameTd = tr.querySelector('td.price-line');
                    if (nameTd && v * GIFT_RATIO >= mainV) nameTd.insertAdjacentHTML('beforeend', GIFT_HTML);
                }
                if (v === min) tr.classList.add('sfp-lowest');
            }
        }
    }

    /** 取单元格文本里最后一个数字串：折扣游戏现价格式为 "-50% ¥ 160"，
     *  首个数字是折扣百分比（取首串会把 50 当价格，换算值整体缩小 3 倍+），价格在末尾 */
    const lastNum = (text) => {
        const a = text.match(/\d[\d.,]*/g);
        return a ? a[a.length - 1] : null;
    };

    /** CNY 参考价格式化：千分位 + 固定两位小数（等价旧手写 toFixed+正则） */
    const fmtCny = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    /** Current Price 列追加 CNY 参考价（灰色括号）：主货币 = CNY 时直接复用换算列文本（站点精确人民币价）；
     *  否则按 data-sort 比例换算（data-sort 是站点内部固定基准单位，与所选主货币无关，结果稳定）。
     *  CNY 行现价用 lastNum 跳过折扣徽标；CNY 行自身现价就是人民币不加括号，N/A 时无基准整表跳过 */
    function markCnyCurrent() {
        if (!onPricePage()) return;
        for (const table of document.querySelectorAll('table.table-prices')) {
            for (const s of table.querySelectorAll('.sfp-cny')) s.remove();
            const cnyName = table.querySelector('tbody td.price-line[data-cc="cn"]');
            if (!cnyName) continue;
            const cnyTr = cnyName.closest('tr');
            const cnySortTd = cnyTr.querySelector('td[data-sort]:not([data-sort-column-key])');
            const cnySort = cnySortTd ? parseFloat(cnySortTd.dataset.sort) : NaN;
            const cnyCur = cnyName.nextElementSibling;
            const m = cnyCur ? lastNum(cnyCur.textContent) : null;
            const cnyPrice = m ? parseFloat(m.replace(/,/g, '')) : NaN;
            if (!(cnyPrice > 0)) continue;
            const cnyMain = findMainRow(table) === cnyTr;
            for (const tr of table.querySelectorAll('tbody tr')) {
                if (tr === cnyTr) continue;
                const td = tr.querySelector('td[data-sort]:not([data-sort-column-key])');
                const v = td ? parseFloat(td.dataset.sort) : NaN;
                if (!(v > 0)) continue;
                const name = tr.querySelector('td.price-line');
                const cur = name ? name.nextElementSibling : null;
                // Current Price 格：紧跟货币名、不带 data-sort（换算列才带）
                if (!cur || cur.tagName !== 'TD' || cur.hasAttribute('data-sort')) continue;
                const dm = lastNum(td.textContent);
                let cny;
                if (cnyMain && dm) cny = dm.replace(/,/g, '');
                else if (cnySort > 0) cny = fmtCny.format(v / cnySort * cnyPrice);
                else continue;
                cur.insertAdjacentHTML('beforeend', `<span class="sfp-cny">(¥ ${cny})</span>`);
            }
        }
    }

    /* ---------- 翻译开关：Steam price history 标题右侧，状态存 localStorage（默认开） ---------- */

    const ZH_KEY = 'sfp-cur-zh';
    let zhOn = true;
    try { zhOn = localStorage.getItem(ZH_KEY) !== '0'; } catch (e) {}

    function updateZhToggle() {
        // 列宽覆盖挂 html.sfp-zh-on：英文货币名比中文长，180px 固定宽仅适配中文，
        // 英文模式须让站点原生列宽生效，否则首列换行
        document.documentElement.classList.toggle('sfp-zh-on', zhOn);
        const btn = document.getElementById('sfp-zh-toggle');
        if (!btn) return;
        btn.textContent = zhOn ? '中' : 'EN';
        btn.classList.toggle('sfp-on', zhOn);
        btn.classList.toggle('sfp-off', !zhOn);
        btn.title = zhOn ? '货币名已中文化，点击恢复英文' : '货币名为英文原文，点击中文化';
    }

    /** 注入开关（tab 重渲染后按钮消失，观察器触发会重注入；已存在时跳过） */
    function injectZhToggle() {
        if (!onPricePage()) return;
        const header = document.querySelector('.prices-header');
        if (!header || document.getElementById('sfp-zh-toggle')) return;
        const btn = document.createElement('button');
        btn.id = 'sfp-zh-toggle';
        btn.type = 'button';
        btn.className = 'btn btn-outline';
        btn.addEventListener('click', () => {
            zhOn = !zhOn;
            try { localStorage.setItem(ZH_KEY, zhOn ? '1' : '0'); } catch (e) {}
            if (zhOn) translateCurrencies();
            else restoreCurrencies();
            updateZhToggle();
        });
        // 开关插进 h2 内、紧跟标题文字：标题不随翻译变宽窄，位置固定；
        // 放 h2 之后（flex-grow 拉伸区右端）会随货币按钮宽度差漂移
        const h2 = header.querySelector('h2');
        if (h2) h2.appendChild(btn);
        else header.appendChild(btn);
        updateZhToggle();
    }

    function injectZhStyles() {
        if (document.getElementById('sfp-zh-style')) return;
        const s = document.createElement('style');
        s.id = 'sfp-zh-style';
        s.textContent = String.raw`
#sfp-zh-toggle{margin-left:8px;height:26px;padding:0 10px;font-size:12px;line-height:24px;vertical-align:middle}
#sfp-zh-toggle.sfp-on{color:#66c0f4;border-color:rgba(102,192,244,.5)}
#sfp-zh-toggle.sfp-off{opacity:.55}
/* 列宽：Currency 220→180 仅中文模式（html.sfp-zh-on）生效，英文模式还原站点原生 220px 防长货币名换行；
   Current Price 220→280 为 CNY 参考价服务，与语言无关全局生效；
   !important 覆盖站点表头内联宽度，table-fixed 布局列宽由表头首行决定（bundle 页容器非 #prices，选择器不加前缀） */
.sfp-zh-on .table-prices thead th:nth-child(1){width:180px!important}
.table-prices thead th:nth-child(2){width:280px!important}
/* 主货币行（站点标记 .table-prices-current，站点将其吸顶固定 = “固定价格不动条”）：高亮底色必须不透明，
   半透明底色会让下滚的数据行透出杂色。color-mix 把 18% Steam 蓝混入页面基色（保留原 rgba(.18) 视觉），
   主题自动适配；前置静态色为不支持 color-mix 的浏览器兜底。
   bg 加 !important 压站点原生样式，且置于 sfp-* 之前——主货币同时是全表最低时，后面的 sfp-lowest 绿色（更强）按顺序优先 */
.table-prices tbody tr.table-prices-current td{background:#283a4e!important;background-color:color-mix(in srgb,#66c0f4 18%,var(--body-bg-color,#1b1d2a))!important}
.table-prices tbody tr.table-prices-current td:first-child{box-shadow:inset 2px 0 0 #66c0f4}
.table-prices tbody tr.table-prices-current td[data-sort]:not([data-sort-column-key]){color:#66c0f4;font-weight:600}
/* 比主货币便宜的行：绿色底（与最低价原样式一致），同样不透明（该行可能与主货币行同行吸顶）；靠顺序在蓝行之后取胜 */
.table-prices tbody tr.sfp-below td{background:#1e3935!important;background-color:color-mix(in srgb,#2ed573 15%,var(--body-bg-color,#1b1d2a))!important}
.table-prices tbody tr.sfp-below td:first-child{box-shadow:inset 2px 0 0 #2ed573}
.table-prices tbody tr.sfp-below td[data-sort]:not([data-sort-column-key]){color:#2ed573;font-weight:600}
/* 全表最低价行：更突出（更深底色 + 更宽竖条 + 加粗发光），同样不透明 */
.table-prices tbody tr.sfp-lowest td{background:#215440!important;background-color:color-mix(in srgb,#2ed573 30%,var(--body-bg-color,#1b1d2a))!important}
.table-prices tbody tr.sfp-lowest td:first-child{box-shadow:inset 3px 0 0 #2ed573}
.table-prices tbody tr.sfp-lowest td[data-sort]:not([data-sort-column-key]){color:#7dffab;font-weight:700;text-shadow:0 0 8px rgba(46,213,115,.55)}
/* 可跨区送礼行：货币名右侧粉色礼物图标 */
td.price-line .sfp-gift{margin-left:6px;color:#ff7eb9;vertical-align:-2px}
/* Current Price 列 CNY 参考价 */
.sfp-cny{margin-left:6px;color:var(--muted-color,#8f98a0);font-size:12px}`;
        document.head.appendChild(s);
    }

    /** 观察器/启动共用：开关确保在 + 按当前状态翻译 + 价格对比标注 + CNY 参考价 */
    function applyZh() {
        injectZhToggle();
        if (zhOn) translateCurrencies();
        markPriceCompare();
        markCnyCurrent();
    }

    /* ---------- 常驻观察：站内 tabnav 切换是 AJAX（不刷新页面），重渲染后翻译不丢失 ---------- */

    let fpStarted = false;

    /** freepackages 排序/预览模块只在该页启动；从 sub/app 经站内 AJAX 导航进入时由 watchDom 补启动 */
    function maybeStartFreePackages() {
        if (fpStarted || !/^\/freepackages(\/|$)/.test(location.pathname)) return;
        fpStarted = true;
        initActMonitor();
        waitForPackages();
    }

    function watchDom() {
        let timer = 0;
        const mo = new MutationObserver(() => {
            if (timer) return;
            timer = setTimeout(() => {
                timer = 0;
                applyZh();
                maybeStartFreePackages();
            }, 100);
        });
        // document-start 时 body 尚未生成，就绪后再挂观察器
        const boot = () => {
            if (document.body) {
                injectZhStyles();
                mo.observe(document.body, { childList: true, subtree: true });
                applyZh();
                maybeStartFreePackages();
            } else {
                setTimeout(boot, 50);
            }
        };
        boot();
    }

    /* ============ 启动（document-start：抢在站点 delete 前捕获 FreePackageData） ============ */

    function waitForPackages() {
        let lastCount = 0;
        let dataReady = false;
        let emptySince = 0; // 面板持续 0 包的起始时刻（宽限期满切换空态）

        const check = () => {
            const panel = document.getElementById(PANEL_ID);
            if (!panel) return;

            // 早期：工具栏 + 预览加载态先行（按钮禁用，等数据到位）
            if (!injectToolbar()) return;

            const count = panel.querySelectorAll('.package').length;
            if (count > 0) emptySince = 0;

            if (!dataReady) {
                if (count > 0) {
                    dataReady = true;
                    actSetSortDisabled(false);
                    rememberElements(panel.querySelectorAll('.package'));
                } else {
                    // 面板为空先给 3 秒宽限（E() 未跑完/扩展握手/分批渲染）；
                    // 超时仍为 0 = 当前筛选无条目，显示空态而非永久"正在加载"
                    if (!emptySince) emptySince = Date.now();
                    actSetSortDisabled(true);
                    if (Date.now() - emptySince >= 3000) pvShowEmpty();
                    else pvShowLoading();
                    return;
                }
            }
            if (count === 0) return;

            updateButtonStates();

            if (count !== lastCount) {
                // 仅节点新增时才需重排；[Ignore] 等移除操作不破坏现有顺序（避免每次忽略都全量重排 4.8万节点）
                const grew = count > lastCount;
                lastCount = count;
                if (currentSort && grew) sortPackages(currentSort);
            }
            // 添加前：列表变化（排序/筛选/view all）后刷新预览队列
            refreshPreActivation();
        };

        const debouncedCheck = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(check, 300);
        };

        const attach = () => {
            const panel = document.getElementById(PANEL_ID);
            if (panel && !observer) {
                observer = new MutationObserver(debouncedCheck);
                observer.observe(panel, { childList: true, subtree: false });
                return true;
            }
            return !!observer;
        };

        let retries = 0;
        const poll = () => {
            injectStyles();
            wireLoadingObserver();
            attach();
            check();
            // 数据到位即停轮询（observer 兜底后续变化）
            if (retries++ < 200 && !dataReady) {
                setTimeout(poll, 300);
            }
        };
        poll();
    }

    maybeStartFreePackages();
    watchDom();
})();
