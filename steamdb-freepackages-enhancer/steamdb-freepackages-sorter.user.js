// ==UserScript==
// @name         Steamdb 增强
// @namespace    https://steamdb.info/
// @version      1.2.0
// @description  SteamDB 全站中文翻译（顶栏按钮一键中英无刷新切换、自建按钮同步中英、大列表不卡顿）+ 免费包队列预览与防卡死看门狗 + 价格表货币中文化与比价
// @author       SmallFork
// @license      MIT
// @noframes
// @homepageURL  https://steamkit.cn/
// @updateURL    https://scriptcat.org/scripts/code/7631/Steamdb%20%E5%A2%9E%E5%BC%BA.user.js
// @downloadURL  https://scriptcat.org/scripts/code/7631/Steamdb%20%E5%A2%9E%E5%BC%BA.user.js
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
        txt.textContent = firing ? firingLabelText() : left + 's';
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
                    if (txt) { txt.textContent = firingLabelText(); txt.classList.add('firing'); }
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

    /* ---------- 后台保活（v1.1.4）：音频免冻结 + Web Lock + Worker 看门狗三管齐下 ----------
     * 旧版只用静音 WAV / 25Hz 超低频音频，易被声卡滤波或浏览器判无声而忽略；且放音频救不了在途响应丢失或定时器被吞的停队。
     * 这里改用 160Hz 极低幅正弦（0.5s 恰好 80 个整周期，循环无爆音；避开滤波器又远低于普通对话感知），
     * <audio> 挂入 DOM 让浏览器媒体服务可靠登记为“正在播放音频”，Web Audio 振荡器双保险；
     * 并配合 navigator.locks 防页面冻结锁 + Web Worker 心跳驱动看门狗，真正兜住最小化场景。 */
    let keepAliveAudio = null;
    let keepAliveUrl = '';
    let keepAliveCtx = null;
    let keepAliveOsc = null;

    /** 运行时拼出 0.5 秒 8kHz 16bit 单声道低幅 160Hz 正弦 WAV（80 个完整周期，非静音，避免被判为无声） */
    function buildKeepAliveWavUrl() {
        const rate = 8000, samples = 4000, freq = 160, amp = 0.025 * 32767;
        const buf = new ArrayBuffer(44 + samples * 2);
        const dv = new DataView(buf);
        const u8 = new Uint8Array(buf);
        const ascii = (off, s) => { for (let i = 0; i < s.length; i++) u8[off + i] = s.charCodeAt(i); };
        ascii(0, 'RIFF'); dv.setUint32(4, 36 + samples * 2, true); ascii(8, 'WAVE');
        ascii(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
        dv.setUint16(22, 1, true); dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true);
        dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
        ascii(36, 'data'); dv.setUint32(40, samples * 2, true);
        for (let i = 0; i < samples; i++) {
            dv.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * freq * i / rate) * amp), true);
        }
        return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    }

    /** 播放并监听失败：play() 可能异步拒绝（自动播放策略/解码失败），失败时清空引用，
     *  使后续调用（下次点击添加或切后台时）可以重建实例重试，不会永久失效 */
    function playKeepAlive(a) {
        try {
            const p = a.play();
            if (p && typeof p.catch === 'function') {
                p.catch((e) => {
                    if (keepAliveAudio === a) keepAliveAudio = null;
                    console.warn('[SFP] 后台保活音频启动失败（最小化时添加可能被浏览器暂停）', e);
                });
            }
        } catch (e) {
            if (keepAliveAudio === a) keepAliveAudio = null;
            console.warn('[SFP] 后台保活音频不可用（最小化时添加可能被浏览器暂停）', e);
        }
    }

    function startKeepAlive() {
        // 1) Web Audio 振荡器：160Hz 正弦 + 极低增益（人耳几乎不可闻，但音频信号非零且不被滤波忽略）
        if (!keepAliveCtx) {
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) {
                    const ctx = new AC();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = 160;
                    gain.gain.value = 0.02;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    keepAliveCtx = ctx;
                    keepAliveOsc = osc;
                }
            } catch (e) {
                console.warn('[SFP] Web Audio 保活不可用，改用音频元素', e);
            }
        }
        if (keepAliveCtx && keepAliveCtx.state === 'suspended' && typeof keepAliveCtx.resume === 'function') {
            try { keepAliveCtx.resume().catch(() => {}); } catch (e) { /* 忽略 */ }
        }
        // 2) <audio> 低幅正弦 WAV（兜底 / 双保险）
        if (keepAliveAudio) {
            if (keepAliveAudio.paused) playKeepAlive(keepAliveAudio); // 被暂停则续播
            return;
        }
        if (!keepAliveUrl) keepAliveUrl = buildKeepAliveWavUrl();
        const a = new Audio(keepAliveUrl);
        a.loop = true;
        a.preload = 'auto';
        a.style.display = 'none';
        a.setAttribute('aria-hidden', 'true');
        keepAliveAudio = a;
        try { (document.body || document.documentElement).appendChild(a); } catch (e) { /* 忽略 */ }
        playKeepAlive(a);
    }

    function stopKeepAlive() {
        if (keepAliveOsc) {
            try { keepAliveOsc.stop(); } catch (e) { /* 忽略 */ }
            try { keepAliveOsc.disconnect(); } catch (e) { /* 忽略 */ }
            keepAliveOsc = null;
        }
        if (keepAliveCtx) {
            try { keepAliveCtx.close(); } catch (e) { /* 忽略 */ }
            keepAliveCtx = null;
        }
        if (!keepAliveAudio) return;
        try {
            keepAliveAudio.pause();
            keepAliveAudio.removeAttribute('src');
            keepAliveAudio.load();
            keepAliveAudio.remove();
        } catch (e) { /* 忽略 */ }
        keepAliveAudio = null;
    }

    /* ---------- 后台队列看门狗（v1.1.4 核心修复） ----------
     * 官方 freepackages.js 队列规则（已从站点脚本核实）：
     * 1) h() 通过 window.postMessage 发 {type:'steamdb:extension-query', contentScriptQuery:'StoreAddFreeLicense', subid, freeLicensesPageHash}；
     * 2) 站点 setTimeout(h, p) 只在收到 BroadcastChannel 响应后才会创建（o 变量），请求发出后到收到响应前 o 恒为 null；
     *    响应永不返回（扩展 MV3 服务进程被杀 / 网络 fetch 挂起 / 最小化冻结丢回调）→ 队列永久停在“添加中”；
     * 3) 响应回来后按 p 排 setTimeout(h, p)（限流 p=180s 或 ?delay=），若标签被整页冻结 / 定时器丢失则下一发永远不发；
     * 4) 回包必须带本站相同 freeLicensesPageHash，否则站点清空 o 并永久停止（a=-1337）。
     * 本看门狗严格按上述协议驱动恢复：
     * - 专用 Web Worker 每秒级心跳（Worker 定时器不受页面隐藏降频影响），消息直达主线程执行看门狗；
     * - 救援 A：在途请求 45s 无响应 → 带原 freeLicensesPageHash 自动补发（同一代次 gen）；
     * - 救援 B：响应已放行、超过站点应发间隔 + 20s 仍无下一发 → 自动推进队列下一 subid；
     * - 去重护栏：同一 gen 只放行第一个有效响应给站点 globals.js，其余迟到/重复响应在 window 阶段拦截，
     *   避免站点因多收到一个响应而多排一个 setTimeout 导致并发/跳号；放行逻辑只针对本页 pageHash。 */

    const WD = {
        gen: 0, curSub: 0, allowedGen: -1, lastAllowedSub: 0,
        pageHash: null, rawQuery: null,
        inFlight: false, lastQueryAt: 0, lastRespAt: 0,
        lastRespErr: '', lastRespRate: false,
        retryCount: 0, retrying: false, nudged: 0,
        worker: null, workerUrl: '', timer: 0, bc: null,
        lockRelease: null, running: false,
    };
    const WD_RESP_TIMEOUT = 45000;    // 单发响应超时阈值（正常 Steam 接口 <5s，45s 绝不误伤正常慢请求）
    const WD_NEXT_GRACE_MS = 20000;   // 下一发定时器额外宽限（站点 180s 限流排程则 200s 未触发才介入）

    function firingLabelText() {
        if (WD.retrying) return '响应超时，自动补发×' + WD.retryCount + '...';
        const overSec = Math.floor((Date.now() - ACT.rateUntil) / 1000);
        if (overSec >= 15) return WD.lastRespRate ? '等待下一发 ' + overSec + 's' : '等待响应 ' + overSec + 's';
        return '正在添加......';
    }

    function trackWatchQuery(msg) {
        if (!WD.running) startWatchdog(); // 确保任何在途请求都有看门狗守护
        const now = Date.now();
        if (typeof msg.freeLicensesPageHash === 'number') WD.pageHash = msg.freeLicensesPageHash;
        if (msg.__sfpRetry) {
            // 当前代次的补发：代次不变，只刷新在途时间
            WD.inFlight = true;
            WD.lastQueryAt = now;
            return;
        }
        // 新查询：开启新代次，重置放行与重试状态
        WD.gen++;
        WD.curSub = msg.subid;
        WD.rawQuery = Object.assign({}, msg);
        WD.inFlight = true;
        WD.lastQueryAt = now;
        WD.retryCount = 0;
        WD.retrying = false;
    }

    function allowWatchResponse(d) {
        WD.allowedGen = WD.gen;
        WD.lastAllowedSub = WD.curSub;
        WD.inFlight = false;
        WD.lastRespAt = Date.now();
        const err = (d.response && d.response.error) || '';
        WD.lastRespErr = err;
        WD.lastRespRate = /rate limited/i.test(err);
        WD.retrying = false;
    }

    // 在 window 捕获阶段尽早拦截（脚本 document-start 同步注册，先于站点 globals.js 的转发监听）：
    // 被拦截的重复响应不会进入 BroadcastChannel，站点与预览都只会看到唯一一次有效回包
    let wdEarlyWired = false;
    function wireWatchdogEarly() {
        if (wdEarlyWired || !/^\/freepackages(\/|$)/.test(location.pathname)) return;
        wdEarlyWired = true;
        window.addEventListener('message', (e) => {
            if (!ACT.started || ACT.finished) return;
            if (e.origin !== window.location.origin) return;
            const d = e.data;
            if (!d || d.type !== 'steamdb:extension-response') return;
            const req = d.request;
            if (!req || req.contentScriptQuery !== 'StoreAddFreeLicense') return;
            if (WD.pageHash === null || req.freeLicensesPageHash !== WD.pageHash) return; // 其他标签页/非本队列，绝不触碰

            if (WD.allowedGen === WD.gen || req.subid !== WD.curSub) {
                // 当前代次已消费过响应（补发后迟到的原响应等）或上一代迟到响应：拦截防站点重复排 setTimeout
                e.stopImmediatePropagation();
                console.warn('[SFP] 拦截重复/迟到的添加响应 subid=' + req.subid + '，保持队列串行不跳号');
                return;
            }
            allowWatchResponse(d);
        }, true);
    }

    function wdTick() {
        if (!ACT.started || ACT.finished || !WD.running) return;
        const now = Date.now();

        // 保活健康自检：音频被系统暂停或 AudioContext 被挂起时立即拉起
        if (keepAliveAudio && keepAliveAudio.paused) playKeepAlive(keepAliveAudio);
        if (keepAliveCtx && keepAliveCtx.state === 'suspended' && typeof keepAliveCtx.resume === 'function') {
            try { keepAliveCtx.resume().catch(() => {}); } catch (e) { /* 忽略 */ }
        }

        // 救援 A：请求已发出但迟迟无响应 → 补发同一请求（原 subid + 原 pageHash）
        if (WD.inFlight) {
            if (WD.pageHash !== null && WD.curSub && now - WD.lastQueryAt >= WD_RESP_TIMEOUT) {
                WD.retryCount++;
                WD.retrying = true;
                const payload = Object.assign({}, WD.rawQuery || {}, {
                    type: 'steamdb:extension-query',
                    contentScriptQuery: 'StoreAddFreeLicense',
                    subid: WD.curSub,
                    freeLicensesPageHash: WD.pageHash,
                    __sfpRetry: WD.gen + '_' + WD.retryCount,
                });
                WD.lastQueryAt = now;
                try {
                    window.postMessage(payload, window.location.origin);
                    console.warn('[SFP] 添加请求 ' + (WD_RESP_TIMEOUT / 1000) + 's 未收到响应（疑似最小化丢回调/扩展挂起），自动补发 subid=' + WD.curSub + ' 第 ' + WD.retryCount + ' 次');
                    pvRender();
                } catch (e) { /* 忽略 */ }
            }
        } else if (WD.pageHash !== null && WD.lastRespAt > 0 && WD.lastRespErr.indexOf('Family View') === -1) {
            // 救援 B：响应已返回，站点本该排的下一发 setTimeout(h, p) 超时未发 → 唤醒站点自己的 h()
            // 做法：投递一条与上次已完成请求同哈希的本地“已完成”通知，站点收到后会自行排 setTimeout(h, ~0ms)
            // 并由站点自己的 h() 发出内部索引 i 指向的下一条 subid —— 不额外打 Steam 接口、不重复发新包、不跳号。
            const expectedMs = WD.lastRespRate ? rateDelayMs() : 1000;
            if (now - WD.lastRespAt >= expectedMs + WD_NEXT_GRACE_MS && now - (WD.lastKickAt || 0) >= 15000) {
                WD.lastKickAt = now;
                WD.lastRespAt = now; // 重新计时，给站点 h() 留出触发与请求时间
                try {
                    const kickMsg = {
                        type: 'steamdb:extension-response',
                        request: {
                            contentScriptQuery: 'StoreAddFreeLicense',
                            subid: WD.lastAllowedSub,
                            freeLicensesPageHash: WD.pageHash,
                        },
                        response: { success: true },
                    };
                    if (WD.bc) {
                        WD.bc.postMessage(kickMsg);
                    } else {
                        const tmp = new BroadcastChannel('steamdb-extension');
                        tmp.postMessage(kickMsg);
                        setTimeout(() => { try { tmp.close(); } catch (e) { /* 忽略 */ } }, 2000);
                    }
                    WD.nudged++;
                    console.warn('[SFP] 站点下一发定时器超时未触发（已延迟 ' + Math.round((now - WD.lastQueryAt) / 1000) + 's），已用本地消息唤醒站点继续下一发');
                    // 预览可能收到本条合成通知（同 subid 不重复计数），触发一次刷新
                    setTimeout(() => pvRender(), 50);
                } catch (e) { /* 忽略 */ }
            }
        }

        // 实时更新“正在添加”行的等待文案（Worker 消息驱动，即使页面 setInterval 被降频也照常刷新）
        if (ACT.rateUntil > 0 && ACT.rateUntil <= now) {
            const label = firingLabelText();
            document.querySelectorAll('#sfp-pv .sfp-cd-txt').forEach(el => {
                if (el.textContent !== label) {
                    el.textContent = label;
                    el.classList.add('firing');
                }
            });
        }
    }

    function startWatchdog() {
        if (WD.running) return;
        WD.running = true;
        // 1) Web Worker 独立心跳（1.5s）：Worker 内定时器不参与页面隐藏降频
        try {
            const code = 'function loop(){setTimeout(function(){self.postMessage(1);loop();},1500);}loop();';
            WD.workerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
            WD.worker = new Worker(WD.workerUrl);
            WD.worker.onmessage = () => wdTick();
            WD.worker.onerror = () => {
                // Worker 被 CSP 等拦截时退回主线程定时器，保活音频负责维持主线程不降频
                try { WD.worker.terminate(); } catch (e) { /* 忽略 */ }
                WD.worker = null;
            };
        } catch (e) {
            WD.worker = null;
            console.warn('[SFP] Worker 看门狗不可用，改用页面定时器心跳', e);
        }
        // 2) 页面定时器兜底（Worker 正常时双保险，任一先触发都能推进；wdTick 幂等）
        WD.timer = setInterval(wdTick, 2000);

        // 3) BroadcastChannel 兜底信号：若响应未先经 window 被本脚本观察到（例如其他桥直接投递 BC），同步在途状态
        try {
            WD.bc = new BroadcastChannel('steamdb-extension');
            WD.bc.addEventListener('message', (c) => {
                const d = c && c.data;
                if (!d || d.type !== 'steamdb:extension-response' || !d.request) return;
                if (d.request.contentScriptQuery !== 'StoreAddFreeLicense') return;
                if (WD.pageHash === null || d.request.freeLicensesPageHash !== WD.pageHash) return;
                if (WD.inFlight) allowWatchResponse(d);
            });
        } catch (e) { WD.bc = null; }

        // 4) Web Lock 挂起锁：降低后台页面被 Chromium 整页冻结的概率（不支持则忽略）
        try {
            if (navigator.locks && navigator.locks.request) {
                navigator.locks.request('sfp-queue-active-lock', () => new Promise((resolve) => {
                    WD.lockRelease = resolve;
                })).catch(() => {});
            }
        } catch (e) { /* 忽略 */ }
    }

    function stopWatchdog() {
        WD.running = false;
        if (WD.worker) { try { WD.worker.terminate(); } catch (e) { /* 忽略 */ } WD.worker = null; }
        if (WD.workerUrl) { try { URL.revokeObjectURL(WD.workerUrl); } catch (e) { /* 忽略 */ } WD.workerUrl = ''; }
        if (WD.timer) { clearInterval(WD.timer); WD.timer = 0; }
        if (WD.bc) { try { WD.bc.close(); } catch (e) { /* 忽略 */ } WD.bc = null; }
        if (WD.lockRelease) { try { WD.lockRelease(); } catch (e) { /* 忽略 */ } WD.lockRelease = null; }
    }

    function resetWatchdog() {
        stopWatchdog();
        WD.gen = 0; WD.curSub = 0; WD.allowedGen = -1; WD.lastAllowedSub = 0;
        WD.pageHash = null; WD.rawQuery = null;
        WD.inFlight = false; WD.lastQueryAt = 0; WD.lastRespAt = 0;
        WD.lastRespErr = ''; WD.lastRespRate = false;
        WD.retryCount = 0; WD.retrying = false; WD.nudged = 0; WD.lastKickAt = 0;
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
        stopKeepAlive();
        resetWatchdog();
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
        startKeepAlive(); // 添加期间保活，防止最小化/后台时被浏览器冻结而暂停
        startWatchdog();  // 启动看门狗：请求超时补发 + 定时器停滞推进 + Worker 心跳
        console.log('[SFP] 添加队列:', ACT.realTotal, '条（可见前缀', snap.queue.length, '条）',
            snap.limited ? '，未点 view all' : '');
    }

    function onMessage(e) {
        if (e.origin !== window.location.origin) return;
        const msg = e.data;
        if (!msg || typeof msg !== 'object') return;

        if (!ACT.started || ACT.finished) return;
        if (msg.type !== 'steamdb:extension-query' || msg.contentScriptQuery !== 'StoreAddFreeLicense') return;

        trackWatchQuery(msg); // 看门狗记录请求（含 freeLicensesPageHash / 重发标记）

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
        stopKeepAlive();
        stopWatchdog();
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

        // 4. 切后台时确保保活音频在播（失败重试/续播）；切回前台立即刷新一次倒计时/剩余时间
        document.addEventListener('visibilitychange', () => {
            if (!ACT.started || ACT.finished) return;
            if (document.hidden) { startKeepAlive(); wdTick(); }
            else { startKeepAlive(); wdTick(); pvRender(); }
        });

        // 5. 离开页面时停止保活并释放 Blob URL（bfcache 恢复后若仍在添加，重新启动保活）
        window.addEventListener('pagehide', () => {
            stopKeepAlive();
            if (keepAliveUrl) {
                URL.revokeObjectURL(keepAliveUrl);
                keepAliveUrl = '';
            }
        });
        window.addEventListener('pageshow', (e) => {
            if (e.persisted && ACT.started && !ACT.finished) startKeepAlive();
        });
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

    /* ============ 全站界面中文翻译（v1.2.0）：顶栏官方风按钮中英无刷新切换 ============ */

    function initSiteI18n() {
        if (window.__sfpSiteI18nInit) return;
        window.__sfpSiteI18nInit = true;

        const SDB_DICT = {"global":{"Store":"商店","Home":"主页","Library":"库","Community":"社区","Profile":"个人资料","Settings":"设置","Support":"客服","News":"新闻","About":"关于","Search":"搜索","Sign in":"登录","Sign out":"退出登录","Register":"注册","Cart":"购物车","Wishlist":"添加至愿望单","Add to Wishlist":"加入愿望单","Add to wishlist":"加入愿望单","Friends":"好友","Messages":"消息","Inventory":"库存","Market":"市场","Workshop":"创意工坊","Discussions":"讨论","Guides":"指南","Reviews":"评测","Status":"状态","Discovery Queue":"探索队列","Points Shop":"点数商店","Early Access":"抢先体验","Demo":"试玩版","Privacy Policy":"隐私政策","Refunds":"退款","Accessibility":"无障碍","Today's Deals":"今日特惠","Global Top Sellers":"全球热销商品","Discounts & Events":"折扣与活动","Released":"发行于","Install":"安装","Play":"游玩","Download":"下载","Update":"更新","Remove":"移除","Cancel":"取消","Save":"保存","Delete":"删除","Edit":"编辑","Close":"关闭","Open":"打开","Enable":"启用","Disable":"禁用","Refresh":"刷新","Retry":"重试","Continue":"继续","Back":"返回","Next":"下一步","Previous":"上一步","Apply":"应用","Reset":"重置","Confirm":"确认","Submit":"提交","Price":"价格","Current":"当前在线","Lowest":"最低","Highest":"最高","Median":"中位数","Average":"平均","Discount":"折扣","Release Date":"发行日期","Developer":"开发商","Publisher":"发行商","Genre":"类型","Tags":"标签","Achievements":"成就","Trading Cards":"集换式卡牌","Bundle":"捆绑包","Owners":"拥有者","Players":"玩家模式","Online":"在线","Popular":"热门","New":"新品","Upcoming":"即将发行","Top Sellers":"热销商品","Specials":"优惠","Trending":"趋势","Featured":"精选","Recently Updated":"最近更新","Free to Play":"免费开玩","Historical Low":"历史低价","All Time Low":"历史最低价","Release Date:":"发行日期：","Price:":"价格：","Discount:":"折扣：","Developer:":"开发商：","Publisher:":"发行商：","Genre:":"类型：","Tags:":"标签：","Skip to content":"跳到正文","This list is empty.":"此列表为空。","Collections":"收藏夹","Watched":"已关注","In Cart":"购物车中","In Library":"已在库中","In Wishlist":"愿望单中","Daily Active Users":"日活跃用户","AI Content Disclosed":"已披露 AI 生成内容","Wishlist Activity":"愿望单趋势","Previous Releases":"过往发行","Top Rated Games":"好评游戏榜","Trending by Followers":"按关注者趋势","Upcoming Releases":"即将发行","Upcoming only":"仅显示即将发行","Menu":"菜单","POPULAR TODAY":"今日热门","Discovery":"发现","Socials":"社交平台","Steam group":"Steam 组","Steam curator":"Steam 鉴赏家","X (Twitter)":"X（Twitter）","SteamDB is a hobby project and is not affiliated with Valve or Steam.":"SteamDB 是一个业余项目，与 Valve 或 Steam 无关。","All times on the site are UTC.":"本站所有时间均为 UTC。","Enable JavaScript":"请启用 JavaScript","For SteamDB to function correctly, JavaScript should be enabled.":"要让 SteamDB 正常工作，请启用 JavaScript。","SteamDB is a free, independent database covering the entire Steam catalog. Player charts, price history across all regions, update histories, and detailed data for every product — kept current through fast, automatic updates.":"SteamDB 是一个免费、独立的数据库，覆盖完整的 Steam 商品目录，提供玩家曲线、各区价格历史、更新记录和每款产品的详细数据，并通过快速的自动更新保持最新。","Frequently asked questions":"常见问题","Most Played Games":"最多人玩的游戏","Trending Games":"趋势游戏","Popular Releases":"热门新品","Hot Releases":"好评新品","Swipe right on a game to view details.":"在游戏条目上向右滑动可查看详情。","Steam Sale Events":"Steam 特卖活动","View countdown…":"查看倒计时…","Browse all deals":"浏览全部优惠","View all sale events…":"查看全部特卖活动…","Steam News Pop-ups":"Steam 新闻弹窗","View all popups…":"查看全部弹窗…","Recent app events":"最近的应用事件","Recent package events":"最近的 SUB 事件","View more app history entries…":"查看更多应用历史记录…","View more package history entries…":"查看更多 SUB 历史记录…","Follow":"关注","Ignore":"忽略","Launch":"启动","Watch":"加入关注列表","Unwatch":"移出关注列表","Watching":"关注列表","Watch list":"关注列表","Your Watchlist":"你的关注列表","Technologies":"所用技术","Last Changenumber":"最后变更编号","In-Game":"游戏中","Store info":"商店信息","Metadata":"元数据","Cloud saves":"云存档","Related apps":"相关应用","Update history":"更新历史","Apps":"应用","Bundles":"捆绑包","Charts":"在线人数榜","Files":"文件","Privacy":"隐私","App info":"应用信息","Linked apps":"关联应用","APPID":"AppID","App ID":"AppID","App Type":"应用类型","APP TYPE":"应用类型","DEPOTID":"Depot ID","DEPOT UPDATE":"Depot 更新","APP UPDATE":"应用更新","Depot from":"Depot 来源","Release":"发行","Original Release Date":"最初发行日期","Store Release Date":"商店发行日期","Steam Release Date":"Steam 发行日期","Store Asset Modification Time":"商店素材修改时间","DLCForAppID":"DLC 本体 AppID","DemoOfAppID":"Demo 本体 AppID","Parent App":"所属应用 AppID","MusicAlbumForAppID":"原声带本体 AppID","MustOwnAppToPurchase":"购买前必须拥有的应用","hasdepotsindlc":"DLC 包含 Depot","workshopdepot":"创意工坊 Depot","released":"已发行","prerelease":"预发行","Packages that include this app":"包含此应用的 SUB","Bundles that include this app":"包含此应用的捆绑包","Other apps that reference this app":"引用此应用的其他应用","Depots in this package":"此 SUB 中的 Depot","Apps in this package":"此 SUB 中的应用","Your watch list":"你的关注列表","Your watch list is public, you can share it with this link:":"你的关注列表是公开的，可通过此链接分享：","\"Watch\"":"“加入关注列表”","button on app pages to add apps to this list.":"按钮即可将应用添加到此列表。","Get SteamDB extension for your browser":"获取 SteamDB 浏览器扩展","Sales":"特卖","Get disappointed in your life™":"计算账户价值","Get disappointed in your life":"计算账户价值","Play on Steam":"在 Steam 上游玩","View lowest recorded prices on Steam store pages":"在 Steam 商店页面查看历史最低价格","by using our browser extension":"使用我们的浏览器扩展","Categories":"分类","Hardware Categories":"硬件类别","Accessibility Categories":"辅助功能类别","Multi-player":"多人游戏","Cross-Platform Multiplayer":"跨平台多人联机","In-App Purchases":"应用内购买","Remote Play on Phone":"在手机上远程畅玩","Remote Play on Tablet":"平板远程游玩","Remote Play on TV":"在电视上远程畅玩","Steam Timeline":"Steam 时间线","Valve Anti-Cheat":"Valve 反作弊保护","Cloud Gaming":"云游戏","Native Steam Controller":"原生支持 Steam 控制器","Adjustable Text Size":"可调整文字大小","Color Alternatives":"可选颜色","Camera Comfort":"镜头舒适度","Custom Volume Controls":"自定义音量控制","Stereo Sound":"立体声","Surround Sound":"环绕声","Playable without Timed Input":"无需限时输入即可游玩","Steam price history":"Steam 价格历史","Set your currency":"设置你的货币","Compare all currencies":"比较全部货币","Current Price":"当前价格","Lowest Recorded Price":"有记录以来的最低价","Initializing price history graph…":"正在初始化价格历史图表…","Price history is limited.":"当前仅显示部分价格历史。","View full data for free by signing in.":"登录后可免费查看完整数据。","Click on a currency name to load price history for that particular currency.":"点击货币名称可加载该货币的价格历史。","Valve suggested prices are shown on package pages.":"Valve 建议价格会显示在 SUB 页面中。","This game is excluded from Steam Family Sharing because: The publisher has marked this game as ineligible":"此游戏不支持 Steam 家庭共享：发行商已将其标记为不符合条件。","Supported Languages":"支持的语言","Languages":"种语言","Assets":"资源文件","Load all asset images":"加载全部资源图片","Hub":"社区中心","Patches":"补丁","Packages":"SUB","DLCs":"DLC","Depots":"Depot","Configuration":"配置","Screenshots":"截图","Price history":"价格历史","Additional Information":"补充信息","Content Descriptors":"内容描述","Anti-Cheat Software":"反作弊软件","First seen on SteamDB":"首次被 SteamDB 收录","General Mature Content":"一般成人内容","Frequent Violence or Gore":"频繁暴力或血腥内容","Search powered by Algolia":"搜索由 Algolia 提供支持","Submit to view all results.":"提交以查看全部结果。","View and filter in instant search.":"在即时搜索中查看并筛选。","Use slash key (/ ) to focus search from anywhere":"在任意位置按 / 键聚焦搜索框","Use escape (Esc) to close search":"按 Esc 关闭搜索","Enter an appid to be redirected to the app page":"输入 AppID 可跳转到应用页面","Enter a steamid (7656…) to be redirected to calculator":"输入 SteamID（7656…）可跳转到计算器","Any profile link containing id/ or profiles/":"任何包含 id/ 或 profiles/ 的个人资料链接","Any text containing app/ or sub/ or bundle/ or depot/":"任何包含 app/、sub/、bundle/ 或 depot/ 的文本","Donate & contribute":"捐赠与贡献","Browser extension":"浏览器扩展","Sales & Deals":"特卖与优惠","Upcoming releases":"即将发行","Release calendar":"发行日历","Free promotions":"免费促销","Price changes":"价格变动","When is next sale?":"下次特卖是什么时候？","Patch notes":"补丁说明","Instant search":"即时搜索","Game tags":"游戏标签","Badges leaderboard":"徽章排行榜","Engines & technologies":"引擎与技术","Game releases by year":"按年份查看游戏发行","Top rated games":"好评游戏榜","Global top sellers":"全球热销榜","Weekly top sellers":"每周热销榜","Most followed games":"最多关注游戏","Most wishlisted games":"最多愿望单游戏","Wishlist activity":"愿望单趋势","Daily active users":"每日活跃用户","Sign in via Steam":"通过 Steam 登录","Free packages":"免费包","Use slash key (":"按斜杠键（",") to focus search from anywhere":"）可在任意位置聚焦搜索框","Use arrow keys (":"使用方向键（",") to navigate suggestions, then":"）浏览建议，然后按","to go":"前往","Use escape (":"按退出键（",") to close search":"）关闭搜索","toggle this menu":"切换此菜单","focus search":"聚焦搜索框","Current Steam Sales":"当前 Steam 特卖","Browse current Steam sale deals with powerful filters. Filter by price, discount, tags, features, and more. See historical lows and track your wishlist.":"使用强大的筛选器浏览当前 Steam 特卖，可按价格、折扣、标签、功能等条件筛选，并查看历史最低价和跟踪愿望单。","When is the next Steam Sale?":"下次 Steam 特卖是什么时候？","Expand filters":"展开筛选器","Close filters":"收起筛选器","Filter your library":"筛选你的游戏库","Match any":"匹配任意条件","Owned":"已拥有","Wished":"愿望单中","Followed":"已关注","In Family":"家庭库中","Ignored":"已忽略","Show only historical lows":"仅显示史低","Show only matching lows":"只显示持平历史最低价","Show only 2-year lows":"仅显示两年内最低","Show only rare deals":"仅显示罕见优惠","Currency":"货币","Filter by type":"按类型筛选","All, except DLCs":"全部（DLC 除外）","Games only":"仅游戏","Software only":"仅软件","Packages only":"仅 SUB","Videos only":"仅视频","Series only":"仅系列","DLCs only":"仅 DLC","Music only":"仅音乐","DLCs for owned games (sale)":"已拥有游戏的促销 DLC","DLCs for owned games (all)":"已拥有游戏的全部 DLC","Your watchlist":"你的关注列表","Your owned games":"你已拥有的游戏","Your wishlist":"你的愿望单","Filter by system":"按系统筛选","Browse and filter all current deals":"浏览并筛选当前全部优惠","Reload the page with your filters":"应用筛选条件并重新加载页面","Clear filters":"清除筛选条件","Filter by feature or OS":"按功能或操作系统筛选","Filter by type (No DLC)":"按类型筛选（不含 DLC）","Packages only (unfiltered)":"仅 SUB（不应用筛选）","- Filter by tag -":"-按标签筛选-","- Filter by category -":"-按类别筛选-","All":"全部","Steam Deck Compatible":"兼容 Steam Deck","Steam Frame Compatible":"兼容 Steam Frame","SteamOS Compatible":"兼容 SteamOS","Filter by features":"按功能筛选","All included features must match":"必须匹配所选的全部功能","Adult Only":"仅限成人","Single-player":"单人游戏","Co-op":"合作","Captions available":"支持字幕","Has Commentary":"包含解说","Includes Source SDK":"包含 Source SDK","Includes level editor":"内置关卡编辑器","Partial Controller":"部分支持控制器","Full Controller":"完全支持控制器","Split Screen":"分屏","Steam Leaderboards":"Steam 排行榜","VR Support":"支持 VR","Steam Turn Notifications":"Steam 回合提醒","Steam Controller":"Steam 控制器","Online PvP":"在线玩家对战","Split Screen PvP":"分屏玩家对战","Online Co-op":"在线合作","Split Screen Co-op":"分屏合作","Remote Play Together":"远程同乐","Family Sharing":"家庭共享","Subtitle Options":"字幕选项","Narrated Game Menus":"朗读游戏菜单","Chat Speech-to-text":"聊天语音转文字","Chat Text-to-speech":"聊天文字转语音","Keyboard Only Option":"可以仅用键盘","Mouse Only Option":"可以仅用鼠标","Touch Only Option":"可以仅用触控","Adjustable Difficulty":"可调整难度","Save Anytime":"随时保存","Playable At Your Own Pace":"可按自己的节奏游玩","Playable without Vision":"无需视觉也可游玩","Contrast Controls":"对比度控制","Profile Features Limited":"个人资料部分功能受限","Steam is learning":"Steam 正在了解该游戏","Steam Charts by SteamDB":"SteamDB Steam 在线人数榜","High-resolution Steam charts with concurrent player counts for all Steam games, including historic data.":"高分辨率 Steam 图表，包含全部 Steam 游戏的同时在线人数和历史数据。","We update data and charts for the current top thousand games every 5 minutes, and the rest every 10 minutes.":"当前排名前一千的游戏每 5 分钟更新数据和图表，其余游戏每 10 分钟更新。","Concurrent Steam Users":"Steam 当前在线用户","Initializing chart…":"正在初始化图表…","Sign in to be able to view peaks for a specific month":"登录后可查看指定月份的峰值","Get Steam charts in your Discord":"在 Discord 中获取 Steam 图表","Most played games":"最多人玩的游戏","Compare":"比较","Downloading more RAM…":"正在下载更多内存…","Rank":"排名","Name":"名称","24h Peak":"24 小时峰值","All-Time Peak":"历史峰值","Steam Calculator":"Steam 计算器","Calculate your Steam account value and convert any SteamID":"计算你的 Steam 账户价值并转换任意 SteamID","Any SteamID format is accepted, enter anything you want and we will convert it on the fly for you.":"支持任意 SteamID 格式，输入内容后会即时转换。","You cannot enter your login username or nickname.":"不能输入登录用户名或昵称。","Having a hard time figuring out what you need to enter?":"不知道该输入什么？","Sign in via Steam and we'll do it for you.":"通过 Steam 登录，我们会替你完成。","Profile badges":"个人资料徽章","Top game owners":"拥有游戏最多的用户","Top profile levels":"个人资料等级榜","SteamID Lookup: Examples of what can be entered to find a SteamID":"SteamID 查询：以下内容均可用来查找 SteamID","Steam trade offer":"Steam 交易报价链接","Any Steam site":"任意 Steam 站点链接","CS2 friend code":"CS2 好友代码","How much is my Steam account worth?":"我的 Steam 账户值多少钱？","How much have I spent on Steam?":"我在 Steam 上花了多少钱？","How do I find my SteamID?":"如何查找我的 SteamID？","What is a SteamID?":"什么是 SteamID？","What is my pile of shame?":"什么是我的“吃灰库”？","How old is my Steam account?":"我的 Steam 账户注册多久了？","Why does the calculator show N/A or wrong data?":"为什么计算器显示 N/A 或错误数据？","More details in our FAQ":"更多详情请见常见问题","Now":"当前","Hot":"热门","← Prev":"← 上一个","Next →":"下一个 →","(Esc)":"（Esc）","No":"否","to":"至","and":"和","Yes":"是","Away":"离开","Key":"密钥","KEY":"键","Mod":"模组","War":"战争","DATE":"日期","DISC":"分区","Free":"免费","full":"完整","Gain":"涨幅","Game":"游戏","GAME":"游戏","Golf":"高尔夫","Gore":"血腥","icon":"图标","logo":"标志","Loot":"战利品","NAME":"名称","New:":"新增：","Page":"页面","PATH":"路径","Peak":"峰值","RANK":"排名","Show":"显示","SIZE":"大小","Thai":"泰语","TYPE":"类型","Year":"年份","1980s":"1980 年代","Bikes":"自行车","Blood":"血液","Chess":"国际象棋","Crime":"犯罪","Czech":"捷克语","Drama":"剧情","Dutch":"荷兰语","Faith":"信仰","Funny":"搞笑","Games":"游戏","Greek":"希腊语","ICONS":"图标","Image":"图片","IMAGE":"图片","Level":"等级","LEVEL":"等级","Links":"链接","Logic":"逻辑","Magic":"魔法","Mechs":"机甲","Month":"月份","Movie":"电影","Music":"音乐","Naval":"海军","Ninja":"忍者","Other":"其他","PRICE":"价格","Retro":"复古","Share":"分享","Space":"太空","Stats":"统计","Tanks":"坦克","Tools":"工具","Total":"总计","TRACK":"曲目","Value":"价值","VALUE":"价值","Video":"视频","Voxel":"体素","years":"年","% Gain":"涨幅","1990's":"1990 年代","Aliens":"外星人","Arabic":"阿拉伯语","Arcade":"街机","Badges":"徽章","Boxing":"拳击","BUNDLE":"捆绑包","Combat":"战斗","Comedy":"喜剧","Danish":"丹麦语","Demons":"恶魔","Flight":"飞行","French":"法语","Friday":"星期五","Gaming":"游戏","German":"德语","Gothic":"哥特","Groups":"群组","Hockey":"冰球","Horses":"马","Korean":"韩语","Linear":"线性","Mature":"成人","Mining":"采矿","Modern":"现代","Monday":"星期一","Nature":"自然","Nudity":"裸露","Parody":"恶搞","Polish":"波兰语","Prices":"价格","Rating":"评分","Reboot":"重启","Remake":"重制","Rhythm":"节奏","Robots":"机器人","Satire":"讽刺","Sequel":"续作","Skiing":"滑雪","Sniper":"狙击","Soccer":"足球","Sunday":"星期日","Tennis":"网球","Trains":"火车","Trivia":"问答","Typing":"打字","Unused":"未使用","account":"账户","Aliases":"别名","Ambient":"氛围","Archery":"射箭","Bowling":"保龄球","Cartoon":"卡通","Classic":"经典","Cooking":"烹饪","Created":"创建于","Cycling":"骑行","DONATOR":"捐赠者","Dragons":"龙","Driving":"驾驶","Economy":"经济","Ends in":"结束于","English":"英语","entries":"条目","Fantasy":"奇幻","Farming":"农耕","Filters":"筛选","Finnish":"芬兰语","Fishing":"钓鱼","Foreign":"外文","Hacking":"黑客","Hidden.":"隐藏。","History":"历史","Hunting":"狩猎","Italian":"意大利语","LAN PvP":"局域网对战","Level 1":"等级 1","Level 2":"等级 2","Level 3":"等级 3","Level 4":"等级 4","Level 5":"等级 5","Match 3":"三消","Mystery":"悬疑","No size":"无大小","Offline":"离线","Offroad":"越野","Parkour":"跑酷","partial":"部分","PATTERN":"模式","Physics":"物理","Pinball":"弹球","Pirates":"海盗","Private":"私密","Romance":"恋爱","Russian":"俄语","Sailing":"航海","Sandbox":"沙盒","Science":"科学","Search:":"搜索：","Shooter":"射击","Skating":"滑冰","Sokoban":"推箱子","Started":"开始于","Stealth":"潜行","Surreal":"超现实","Swedish":"瑞典语","Trading":"交易","Tuesday":"星期二","Turkish":"土耳其语","Vampire":"吸血鬼","Vikings":"维京","Violent":"暴力","VR Only":"仅限 VR","Wargame":"战争游戏","Western":"西部","Zombies":"僵尸","7d Trend":"7 天趋势","Abstract":"抽象","API NAME":"API 名称","Assassin":"刺客","Baseball":"棒球","Branches":"分支","Building":"建造","Cartoony":"卡通风格","Cold War":"冷战","Colorful":"多彩","Crafting":"制作","CURRENCY":"货币","Database":"数据库","DURATION":"时长","Episodic":"章节式","Football":"足球","Gambling":"赌博","God Game":"上帝模拟","Hex Grid":"六边形网格","Japanese":"日语","Life Sim":"生活模拟","Max Size":"最大大小","MAX SIZE":"最大大小","Medieval":"中世纪","Moddable":"可模组化","Negative":"负面","New DLC:":"新 DLC：","Owns DLC":"拥有 DLC","PLATFORM":"平台","Politics":"政治","Positive":"正面","Rankings":"排行","Relaxing":"放松","Releases":"发行","Renamed:":"更名：","Retired:":"停运：","Romanian":"罗马尼亚语","Saturday":"星期六","Scarcity":"稀缺","Software":"软件","Spelling":"拼写","Stylized":"风格化","Survival":"生存","Tabletop":"桌游","Tactical":"战术","Thriller":"惊悚","Thursday":"星期四","Top-Down":"俯视角","Tracking":"追踪","Tutorial":"教程","VAC Bans":"VAC 封禁","360 Video":"360 视频","Addictive":"上瘾","All Types":"全部类型","Arguments":"参数","Available":"可用","Beautiful":"唯美","Benchmark":"基准测试","Boss Rush":"首领连战","Bulgarian":"保加利亚语","Card Game":"卡牌游戏","Cinematic":"电影化","Cyberpunk":"赛博朋克","Detective":"侦探","Difficult":"困难","Dinosaurs":"恐龙","Diplomacy":"外交","Dystopian":"反乌托邦","Education":"教育","Emoticons":"表情符号","Emotional":"感人","FILE NAME":"文件名","followers":"关注者","Followers":"关注者","Franchise":"系列","Game Bans":"游戏封禁","Hungarian":"匈牙利语","Immersive":"沉浸式","Interface":"界面","INTERFACE":"界面","Isometric":"等距视角","LAN Co-op":"局域网合作","Lore-Rich":"剧情丰富","Manifests":"清单","Max Level":"最高等级","MAX LEVEL":"最高等级","Mini Golf":"迷你高尔夫","Minigames":"小游戏","Motocross":"摩托越野","Motorbike":"摩托车","Mythology":"神话","Narration":"旁白","Narrative":"叙事","New Beta:":"新测试版：","New Demo:":"新试玩版：","New Game:":"新游戏：","Nonlinear":"非线性","Norwegian":"挪威语","Nostalgia":"怀旧","Package »":"组合包 »","Real-Time":"即时","Realistic":"写实","Solitaire":"纸牌","Space Sim":"太空模拟","Steampunk":"蒸汽朋克","Submarine":"潜艇","Subtitles":"字幕","SUBTITLES":"字幕","Superhero":"超级英雄","Swordplay":"剑术","Thai Baht":"泰铢","Trade Ban":"交易封禁","Ukrainian":"乌克兰语","User tags":"用户标签","Utilities":"实用工具","View data":"查看数据","Wednesday":"星期三","Word Game":"文字游戏","Wrestling":"摔跤","100 points":"100 点数","2D Fighter":"2D 格斗","3D Fighter":"3D 格斗","500 points":"500 点数","Action RPG":"动作角色扮演","Action RTS":"动作即时战略","All (slow)":"全部（较慢）","Automation":"自动化","Avg % Gain":"平均涨幅","Background":"背景","Basketball":"篮球","Blue count":"蓝色数量","Board Game":"桌游","Capitalism":"资本主义","Changelist":"变更列表","Colony Sim":"殖民地模拟","Comic Book":"漫画","Conspiracy":"阴谋","Controller":"控制器","Dark Humor":"黑色幽默","Dating Sim":"恋爱模拟","Electronic":"电子","Executable":"可执行文件","Experience":"体验","Extra Info":"额外信息","EXTRA INFO":"额外信息","Fast-Paced":"快节奏","Find games":"查找游戏","Full Audio":"完整音频","FULL AUDIO":"完整音频","Futuristic":"未来主义","Hand-drawn":"手绘","Historical":"历史","Invite URL":"邀请链接","Level foil":"闪卡等级","Management":"管理","Minimalist":"极简","Mouse only":"仅鼠标","New Music:":"新音乐：","Old School":"怀旧","Only Games":"仅游戏","Open World":"开放世界","Party Game":"派对游戏","Peak Today":"今日峰值","Platformer":"平台跳跃","Rock Music":"摇滚音乐","Rogue-like":"肉鸽","Rogue-lite":"肉鸽（轻量）","Roguevania":"肉鸽银河城","Souls-like":"魂系","Soundtrack":"原声带","Spaceships":"飞船","Store data":"商店数据","Store Name":"商店名称","Story Rich":"剧情丰富","Team-Based":"团队协作","Text-Based":"文字","Turn-Based":"回合制","Underwater":"水下","Vanity URL":"自定义链接","Vietnamese":"越南语","VR: Seated":"VR：坐姿","Web Assets":"网页资源","Werewolves":"狼人","Your Level":"你的等级","YOUR VALUE":"你的价值","64-bit only":"仅 64 位","8-bit Music":"8 位音乐","Agriculture":"农业","Application":"应用程序","Atmospheric":"氛围感","Beat 'em up":"清版动作","Beta Branch":"测试版分支","Bullet Hell":"弹幕","Bullet Time":"子弹时间","Class-Based":"职业制","Cloud Saves":"云存档","Coming Soon":"即将推出","Competitive":"竞技","Crowdfunded":"众筹","Dark Comedy":"黑色喜剧","Description":"描述","DESCRIPTION":"描述","Destruction":"破坏","Documentary":"纪录片","Escape Room":"密室逃脱","Exploration":"探索","Farming Sim":"农场模拟","Foil badges":"闪卡徽章","Green count":"绿色数量","Information":"信息","Last 7 days":"最近 7 天","Last Update":"最后更新","LAST UPDATE":"最后更新","Launch Type":"启动类型","Local Co-Op":"本地合作","Medical Sim":"医疗模拟","Multiplayer":"多人","Patch Notes":"更新日志","PATCH TITLE":"补丁标题","Perma Death":"永久死亡","Players Now":"当前玩家","Programming":"编程","Psychedelic":"迷幻","Saudi Riyal":"沙特里亚尔","STEAM LINKS":"Steam 链接","Swiss Franc":"瑞士法郎","Time Attack":"计时挑战","Time Travel":"时间旅行","Twitch Peak":"Twitch 峰值","U.S. Dollar":"美元","Underground":"地下","Unforgiving":"严酷","Unlock Date":"解锁日期","Unspecified":"未指定","View images":"查看图片","VR: Gamepad":"VR：手柄","World War I":"第一次世界大战","0 to 1 hours":"0 至 1 小时","1 to 2 hours":"1 至 2 小时","1,000 points":"1,000 点数","2 to 3 hours":"2 至 3 小时","2,000 points":"2,000 点数","24-hour peak":"24 小时峰值","3 to 6 hours":"3 至 6 小时","3,000 points":"3,000 点数","ACHIEVEMENTS":"成就","Album Assets":"专辑资源","Album Tracks":"专辑曲目","Associations":"关联","Auto Battler":"自走棋","Avatar frame":"头像边框","Billing Type":"计费类型","BILLING TYPE":"计费类型","Card Battler":"卡牌对战","Chilean Peso":"智利比索","Chinese Yuan":"人民币","City Builder":"城市建造","Collectathon":"收集","Conversation":"对话","CS:GO Friend":"CS:GO 好友","Cult Classic":"邪典经典","Dark Fantasy":"黑暗奇幻","Deckbuilding":"卡组构筑","DISPLAY NAME":"显示名称","empty string":"空字符串","Enhancements":"增强","Event Badges":"活动徽章","Experimental":"实验性","Feature Film":"长片电影","First-Person":"第一人称","Hero Shooter":"英雄射击","Indian Rupee":"印度卢比","Japanese Yen":"日元","Level Editor":"关卡编辑器","Load filters":"加载筛选","Localization":"本地化","Martial Arts":"武术","Metroidvania":"银河城","Mexican Peso":"墨西哥比索","Mini profile":"迷你个人资料","Naval Combat":"海战","Never played":"从未游玩","New Unknown:":"新未知：","Online Co-Op":"在线合作","Outbreak Sim":"疫情模拟","Peruvian Sol":"秘鲁索尔","Polish Zloty":"波兰兹罗提","Price / Hour":"价格/小时","Qatari Riyal":"卡塔尔里亚尔","Replay Value":"重玩价值","Score Attack":"得分挑战","Shoot 'Em Up":"弹幕射击","Singleplayer":"单人","Snowboarding":"单板滑雪","Steam charts":"Steam 图表","Store Genres":"商店类型","Strategy RPG":"策略角色扮演","Supernatural":"超自然","Tactical RPG":"战术角色扮演","Third Person":"第三人称","Time Updated":"更新时间","TIME UPDATED":"更新时间","Turkish Lira":"土耳其里拉","Twitch stats":"Twitch 统计","Twitch Stats":"Twitch 统计","Visual Novel":"视觉小说","VR Supported":"支持 VR","VR: Standing":"VR：站姿","Well-Written":"文笔优秀","World War II":"第二次世界大战","10,000 points":"10,000 点数","2D Platformer":"2D 平台跳跃","3D Platformer":"3D 平台跳跃","3rd-Party DRM":"第三方 DRM","6 to 12 hours":"6 至 12 小时","Account value":"账户价值","all-time peak":"历史峰值","Arena Shooter":"竞技场射击","Asymmetric VR":"非对称 VR","Avatar frames":"头像边框","Average price":"平均价格","Base Building":"基地建造","Battle Royale":"大逃杀","Blue discount":"蓝色折扣","Booster packs":"补充包","British Pound":"英镑","Chat stickers":"聊天贴纸","Combat Racing":"战斗竞速","Community Ban":"社区封禁","Current Deals":"当前优惠","CURRENT PRICE":"当前价格","DEFAULT VALUE":"默认值","Free Packages":"免费包","Hidden Object":"寻物","Immersive Sim":"沉浸式模拟","Investigation":"调查","Kuwaiti Dinar":"科威特第纳尔","New on store:":"商店新增：","Normal badges":"普通徽章","Philosophical":"哲学","Photo Editing":"照片编辑","Point & Click":"点击冒险","Political Sim":"政治模拟","Primary Genre":"主要类型","Psychological":"心理","Russian Ruble":"俄罗斯卢布","Sales History":"促销历史","Show giftable":"显示可赠送","Side Scroller":"横版卷轴","Skateboarding":"滑板","Taiwan Dollar":"新台币","Tower Defense":"塔防","Trading cards":"集换式卡牌","U.A.E. Dirham":"阿联酋迪拉姆","Voice Control":"语音控制","(Buy Restrict)":"（购买限制）","4 Player Local":"4 人本地","Album Metadata":"专辑元数据","Argentine Peso":"阿根廷比索","Automobile Sim":"汽车模拟","Avg Daily Peak":"日均峰值","Booster pack 1":"补充包 1","Brazilian Real":"巴西雷亚尔","Choices Matter":"选择影响剧情","Co-op Campaign":"合作战役","Colombian Peso":"哥伦比亚比索","Filter by year":"按年份筛选","FOIL MAX LEVEL":"闪卡最高等级","Grand Strategy":"大战略","Green discount":"绿色折扣","Hack and Slash":"砍杀","in top sellers":"在热销榜中","Launch Options":"启动选项","Looter Shooter":"刷宝射击","Min Daily Peak":"最低日峰值","Pixel Graphics":"像素画风","Sexual Content":"性内容","Shared Install":"共享安装","Special badges":"特殊徽章","Steam Workshop":"创意工坊","Touch-Friendly":"触屏友好","Transportation":"交通","Uruguayan Peso":"乌拉圭比索","VR: Room-Scale":"VR：房间级","Web Publishing":"网页发布","Badge breakdown":"徽章明细","Buttons & links":"按钮与链接","Canadian Dollar":"加拿大元","Community Items":"社区物品","Converted Price":"换算价格","CONVERTED PRICE":"换算价格","Dungeon Crawler":"地牢探索","Family Friendly":"阖家欢乐","Last Known Name":"最后已知名称","Mystery Dungeon":"迷宫探索","Norwegian Krone":"挪威克朗","Party-Based RPG":"组队角色扮演","Philippine Peso":"菲律宾比索","Purple discount":"紫色折扣","Raw Information":"原始信息","Single Purchase":"单次购买","Spanish - Spain":"西班牙语（西班牙）","Special profile":"特殊个人资料","Steam vanity id":"Steam 自定义 ID","SteamDB Website":"SteamDB 网站","Store or CD Key":"商店或 CD 密钥","Suggested Price":"建议价格","Survival Horror":"生存恐怖","Time Management":"时间管理","Vietnamese Dong":"越南盾","view logo image":"查看标志图片","12 or more hours":"12 小时以上","Action Roguelike":"动作肉鸽","Action-Adventure":"动作冒险","Animated avatars":"动态头像","apps in database":"数据库中的应用","Audio Production":"音频制作","Average playtime":"平均游戏时间","Based On A Novel":"基于小说","CPU Architecture":"CPU 架构","Electronic Music":"电子音乐","Game Development":"游戏开发","Great Soundtrack":"优质原声","Hide owned games":"隐藏已拥有的游戏","Hong Kong Dollar":"港元","In good standing":"信誉良好","join our Discord":"加入我们的 Discord","Multiple Endings":"多结局","negative reviews":"负面评测","New Application:":"新应用程序：","On-Rails Shooter":"轨道射击","Operating System":"操作系统","positive reviews":"正面评测","Post-apocalyptic":"后末日","Products by cost":"按价格筛选","Rating Breakdown":"评分分布","Singapore Dollar":"新加坡元","Social Deduction":"社交推理","South Asia - USD":"南亚 - 美元","South Korean Won":"韩元","Steam /user/ url":"Steam /user/ 链接","Steam invite url":"Steam 邀请链接","Steam Status FAQ":"Steam 状态常见问题","Steam vanity url":"Steam 自定义链接","Top-Down Shooter":"俯视角射击","User File System":"用户文件系统","Vehicular Combat":"载具战斗","Video Production":"视频制作","View screenshots":"查看截图","3rd-Party Account":"第三方账户","Alternate History":"架空历史","Australian Dollar":"澳元","CIS - U.S. Dollar":"独联体 - 美元","Costa Rican Colon":"哥斯达黎加科朗","CS:GO friend code":"CS:GO 好友代码","Developer package":"开发者组合包","Dynamic Narration":"动态叙事","Gun Customization":"枪械改装","Indonesian Rupiah":"印尼盾","Jump to a section":"跳转到章节","Kazakhstani Tenge":"哈萨克斯坦坚戈","Local Multiplayer":"本地多人","Malaysian Ringgit":"马来西亚林吉特","Monthly breakdown":"月度明细","New DLC on store:":"商店新 DLC：","Owner estimations":"拥有者估算","players right now":"当前玩家数","Puzzle-Platformer":"解谜平台跳跃","Quick-Time Events":"快速反应事件","Real Time Tactics":"即时战术","Renamed on store:":"商店更名：","Software Training":"软件培训","Spectacle fighter":"观赏性格斗","Steam profile url":"Steam 个人资料链接","Supported Systems":"支持的系统","Time Manipulation":"时间操控","Top selling games":"热销游戏","Top Selling Games":"热销游戏","Trading Card Game":"集换式卡牌游戏","Turn-Based Combat":"回合制战斗","Ukrainian Hryvnia":"乌克兰格里夫纳","viewers right now":"当前观众数","Walking Simulator":"步行模拟","Who's the author?":"作者是谁？","Concurrent players":"同时在线玩家","Creature Collector":"生物收集","Female Protagonist":"女性主角","FiveM's hex format":"FiveM 十六进制格式","Hide ignored games":"隐藏已忽略的游戏","Hours per platform":"各平台游戏时间","Instrumental Music":"器乐","Israeli New Shekel":"以色列新谢克尔","Known restrictions":"已知限制","Last Change Number":"最后变更编号","Last Record Update":"最后记录更新","New Game on store:":"商店新游戏：","new historical low":"新历史低价","New Zealand Dollar":"新西兰元","releases this year":"今年发行","Show only followed":"仅显示已关注","Silent Protagonist":"沉默主角","Simplified Chinese":"简体中文","South African Rand":"南非兰特","Steam Achievements":"Steam 成就","SteamDB in numbers":"SteamDB 数据一览","Turn-Based Tactics":"回合制战术","Twin Stick Shooter":"双摇杆射击","bundles in database":"数据库中的捆绑包","Filter by user tags":"按用户标签筛选","Grid-Based Movement":"网格移动","Hide ≤100 followers":"隐藏关注数 ≤100","How to contact you?":"如何联系你？","Interactive Fiction":"互动小说","Inventory & Trading":"库存与交易","Most Followed Games":"最受关注游戏","New Music on store:":"商店新音乐：","Past 7 day releases":"过去 7 天发行","Portuguese - Brazil":"葡萄牙语（巴西）","Profile backgrounds":"个人资料背景","Removed from store:":"已从商店移除：","Resource Management":"资源管理","Save File Locations":"存档位置","Shared/Split Screen":"共享/分屏","Steam Trading Cards":"Steam 集换式卡牌","Technical Item Data":"技术条目数据","Traditional Chinese":"繁体中文","Turn-Based Strategy":"回合制策略","view portrait image":"查看竖版图片","Villain Protagonist":"反派主角","Animation & Modeling":"动画与建模","Checkbox explanation":"复选框说明","Commentary available":"提供解说","Compare with others…":"与他人比较…","Downloadable Content":"可下载内容","Games by time played":"按游戏时间排列游戏","Inventory Management":"库存管理","Localization Strings":"本地化字符串","Our latest blog post":"我们最新的博客文章","packages in database":"数据库中的组合包","Precision Platformer":"精确平台跳跃","Psychological Horror":"心理恐怖","Real-Time with Pause":"即时制可暂停","Show only wishlisted":"仅显示已加入愿望单","Steam China Workshop":"Steam 中国创意工坊","Steam Profile Badges":"Steam 个人资料徽章","SteamVR Collectibles":"SteamVR 收藏品","Third-Person Shooter":"第三人称射击","View all sale events":"查看全部促销活动","view hero background":"查看主视觉背景","VR: Keyboard / Mouse":"VR：键盘/鼠标","Achievement Languages":"成就支持的语言","Bans and restrictions":"封禁与限制","Character Action Game":"角色动作游戏","Cloud Gaming (NVIDIA)":"云游戏（NVIDIA）","Design & Illustration":"设计及插画","Detected Technologies":"检测到的技术","Donate or contribute.":"捐赠或贡献。","Hide complete bundles":"隐藏完整捆绑包","I have read the rules":"我已阅读规则","Install Configuration":"安装参数配置","Is free on the store?":"商店里是免费的吗？","Low Confidence Metric":"低置信度指标","LOWEST RECORDED PRICE":"历史最低记录价格","Massively Multiplayer":"大型多人","Most Wishlisted Games":"最受期待游戏","players live on Steam":"Steam 实时玩家","Portuguese - Portugal":"葡萄牙语（葡萄牙）","Procedural Generation":"程序化生成","Roguelike Deckbuilder":"肉鸽卡组构筑","Technical Definitions":"技术定义","Traditional Roguelike":"传统肉鸽","Account ID (Dota 2 ID)":"账户 ID（Dota 2 ID）","Follow SteamDB curator":"关注 SteamDB 的鉴赏家账号","Join SteamDB's Discord":"加入 SteamDB 的 Discord","Most followed upcoming":"最受关注即将推出","Profile Customizations":"个人资料自定义","View Steam Points Shop":"查看 Steam 点数商店","Why are we doing this?":"我们为什么这样做？","Artificial Intelligence":"AI（人工智能）","Character Customization":"角色外观自定义","Full controller support":"完全支持控制器","join our Discord server":"加入我们的 Discord 服务器","Shared/Split Screen PvP":"共享/分屏对战","Show \"Complete The Set\"":"显示\"补全套装\"","Spanish - Latin America":"西班牙语（拉丁美洲）","Steam China profile url":"Steam 中国个人资料链接","Top Rated Apps on Steam":"Steam 高分应用","Upcoming Steam Releases":"即将推出的 Steam 游戏","0. Unnamed launch option":"0. 未命名的启动参数","1. Unnamed launch option":"1. 未命名的启动参数","2. Unnamed launch option":"2. 未命名的启动参数","Asynchronous Multiplayer":"异步联机","How can you help SteamDB":"如何帮助 SteamDB","Mini profile backgrounds":"迷你资料页背景","Steam Deck Compatibility":"Steam Deck 支持情况","SteamDB rating algorithm":"SteamDB 的评分机制","Top Rated Games on Steam":"Steam 高分游戏","Top Steam Users By Level":"Steam 等级排行","Valve Anti-Cheat enabled":"已启用 Valve 反作弊","Choose Your Own Adventure":"选择式冒险","Does SteamDB have an API?":"SteamDB 有 API 吗？","Most Followed Steam Games":"最受关注 Steam 游戏","New Application on store:":"商店新应用程序：","Open World Survival Craft":"开放世界生存建造","Shared/Split Screen Co-op":"共享/分屏合作","Technologies & built with":"技术栈与构建工具","View all previous popups…":"查看全部历史弹窗…","we are not Valve or Steam":"我们并非 Valve 或 Steam","Discount color explanation":"折扣颜色含义说明","Follow @SteamDB on Twitter":"在 Twitter 关注 @SteamDB","Frequently Asked Questions":"常见问题","Most played games on Steam":"Steam 最多游玩游戏","Partial Controller Support":"部分支持控制器","Steam Game Release Summary":"Steam 游戏发行统计","Tracked Controller Support":"追踪式控制器支持","View global stats on Steam":"查看 Steam 全局统计","Exclude from family sharing":"排除在家庭共享外","Level 6 and higher (events)":"6 级及以上（活动）","Most Wishlisted Steam Games":"最受期待 Steam 游戏","products match your filters":"产品符合你的筛选条件","Steam Game Releases by Year":"按年份统计 Steam 游戏发行","Steam prices in all regions":"各区域 Steam 价格","Top selling games last week":"上周热销游戏","You own apps in this bundle":"你拥有此捆绑包中的应用","DISPLAY NAME AND DESCRIPTION":"显示名称与描述","High-resolution Steam charts":"高清 Steam 图表","Install from Mozilla Add-ons":"从 Mozilla 附加组件安装","Most Followed Upcoming Games":"最受关注即将推出游戏","Steam Game Releases by Month":"按月份统计 Steam 游戏发行","When is the next Steam sale?":"下一次 Steam 促销是什么时候？","Additional High-Quality Audio":"额外高质量音频","For Developers and Publishers":"面向开发者和发行商","Lifetime player count history":"累计玩家数历史","Show \"Must Purchase Together\"":"显示\"必须一起购买\"","Filter history to a single key":"按单个键筛选历史","Intentionally Awkward Controls":"故意别扭的操作","Most Wishlisted Upcoming Games":"最受期待即将推出游戏","Some rules before you continue":"继续前请阅读一些规则","Steam game hub followers chart":"Steam 游戏中心关注者图表","View all previous sale events…":"查看全部历史促销活动…","VR: Tracked Motion Controllers":"VR：追踪式体感控制器","You are currently signed in as":"你当前以…登录","Currently applied page filters:":"当前应用的页面筛选：","Examples on what can be entered":"可输入内容的示例","Steam Weekly Global Top Sellers":"Steam 每周全球热销","(all products owned in a bundle)":"（捆绑包中拥有的所有产品）","Database of everything on Steam.":"Steam 上所有内容的数据库。","Embed this chart on your website":"将此图表嵌入你的网站","Find out how you can contribute.":"了解如何贡献。","Playtime estimations by SteamSpy":"SteamSpy 游戏时间估算","Steam Profile Badges Leaderboard":"Steam 资料徽章排行榜","View all known upcoming releases":"查看全部已知即将发行","can craft trading cards to badges":"可以将集换式卡牌合成为徽章","Click here if you understand that":"点击此处即表示你理解","Install from the Chrome Web Store":"从 Chrome 网上应用店安装","Music-Based Procedural Generation":"音乐程序生成","SteamWebPipes, a real-time stream":"SteamWebPipes 实时数据流","Upcoming and previous Steam sales":"即将进行与历史 Steam 促销","You can donate the key to SteamDB":"你可以将密钥捐赠给 SteamDB","Most followed upcoming Steam games":"最受关注即将推出 Steam 游戏","This website is being developed by":"此网站由…开发","Curated patch notes for Steam games":"精选 Steam 游戏更新日志","Install from Microsoft Edge Add-ons":"从 Microsoft Edge 加载项安装","No cross region trading and gifting":"禁止跨区交易与赠送","Show only bundles currently on sale":"仅显示正在促销的捆绑包","your Steam profile privacy settings":"你的 Steam 个人资料隐私设置","Click on a card to view large image.":"点击卡片查看大图。","How are we getting this information?":"我们如何获取这些信息？","You own over half of apps in a bundle":"你拥有捆绑包中一半以上的应用","\"How are we getting this information?\"":"\"我们如何获取这些信息？\"","Only apps with a store page are suggested.":"仅建议有商店页面的应用。","Look through our frequently asked questions":"浏览我们的常见问题","SteamDB has been running ad-free since 2012.":"SteamDB 自 2012 年起无广告运行。","View all previous Steam sales and their dates":"查看全部历史 Steam 促销及日期","Why are upcoming sales marked as unconfirmed?":"为什么即将进行的促销标记为未确认？","This package is not shared using Family Sharing":"此组合包不通过家庭共享分享","Enter an appid to be redirected to the app page.":"输入 appid 以跳转到应用页面。","This build has not been seen in a public branch.":"此构建未在公共分支中出现过。","This package is not shared using Family Sharing.":"此组合包不通过家庭共享分享。","donating Steam keys or using token dumper program":"捐赠 Steam 密钥或使用 token dumper 程序","Want to calculate value of your own Steam account?":"想计算你 Steam 账户的价值？","We also do not allow scraping/crawling on SteamDB.":"我们也不允许在 SteamDB 上抓取数据。","Product is priced on par with lowest recorded price":"产品定价与历史最低价持平","Compare — Click the plus button to add to comparison":"比较 — 点击加号按钮加入比较","Looking for bundles? Take a look at our bundles page":"寻找捆绑包？请查看我们的捆绑包页面","Show only bundles that have products on your wishlist":"仅显示包含你愿望单产品的捆绑包","If you are trying to contact Steam, use Steam Support.":"如果你想联系 Steam，请使用 Steam 支持。","Price does not take into account what you already own.":"价格不包含你已拥有的内容。","We limit upcoming releases view to 30 days by default.":"默认将即将发行视图限制为 30 天。","Hide \"Must Purchase Together\" if any products are owned":"拥有任一产品时隐藏\"必须一起购买\"","Enter a steamid (765...) to be redirected to calculator.":"输入 steamid（765...）以跳转到计算器。","Read more about cloud saves in Steamworks documentation.":"在 Steamworks 文档中了解更多云存档信息。","Cross region trading and gifting is disabled for this item.":"此物品已禁用跨区交易与赠送。","Product has not been this cheap before (new historical low)":"产品从未如此便宜（新历史低价）","Click anywhere outside the search field to close this popup.":"点击搜索框外任意位置关闭此弹窗。","This package is intended for developers and publishers only.":"此组合包仅面向开发者和发行商。","Lookup a SteamID and calculate the value of any Steam account":"查找 SteamID 并计算任意 Steam 账户的价值","Do you have a key for this package? (even if it was already used)":"你有此组合包的密钥吗？（即使已经用过）","We are not interested in selling ads on our website at this time.":"我们目前无意在我们的网站上出售广告。","Do you know when the next sale is and what discounts will it have?":"你知道下一次促销的时间和折扣吗？","No, there's a chance you'll get automatically banned for doing so.":"不行，这样做有可能被自动封禁。","Product is priced on par with lowest recorded price in last two years":"产品定价与近两年历史最低价持平","Can I use auto-refreshing plugins or automatically scrape/crawl SteamDB?":"我可以使用自动刷新插件或自动抓取 SteamDB 吗？","Paste a profile link (/id/ or /profiles/) to be redirected to calculator.":"粘贴个人资料链接（/id/ 或 /profiles/）以跳转到计算器。","We also automatically display the list of changed files for every single patch.":"我们还会自动显示每个补丁的变更文件列表。","SteamDB is not affiliated with Valve or Steam. We do not sell games or trade items.":"SteamDB 与 Valve 或 Steam 无关。我们不销售游戏或交易物品。","Based on the configuration above, this is where we think the save files are located.":"根据上述配置，我们认为存档文件位于以下位置。","Start typing to see game suggestions. This only suggests apps that have a store page.":"开始输入以查看游戏建议。仅建议有商店页面的应用。","The data for this package may be outdated, as our bot can no longer access the package info.":"此组合包的数据可能已过时，因为我们的机器人无法再访问组合包信息。","At the request of the publisher, this app has been retired. You may not be able to buy or get it.":"应发行商要求，此应用已停运。你可能无法再购买或获取它。","Paste any url that contains app/, sub/, bundle/, or depot/ to be redirected to the relevant page.":"粘贴包含 app/、sub/、bundle/ 或 depot/ 的任何链接以跳转到相应页面。","There is only partial information available about this app as SteamDB is missing the access token.":"由于 SteamDB 缺少访问令牌，此应用仅有部分信息可用。","SteamDB is a hobby project and is not affiliated with Valve or Steam. All times on the site are UTC.":"SteamDB 是一个业余项目，与 Valve 或 Steam 无关。网站上的所有时间均为 UTC。","We update data and charts for the current top 800 games every 5 minutes, and the rest every 10 minutes.":"我们每 5 分钟更新当前前 800 名游戏的数据和图表，其余每 10 分钟更新。","SteamDB is a purely informational website, it does not provide any downloads, and does not solicit piracy.":"SteamDB 是一个纯信息网站，不提供任何下载，也不鼓励盗版。","We track every new build on Steam, and try connect these builds to announcements by the game developers in their hub.":"我们追踪 Steam 上的每个新构建，并尝试将这些构建与开发者在游戏中心发布的公告关联起来。","Due to a Steam change in June 2020, packages do not return any information until it is available in the store or owned.":"由于 2020 年 6 月的 Steam 变更，组合包在商店上架或被拥有前不会返回任何信息。","Steam and the Steam logo are trademarks of Valve Corporation. All other trademarks are property of their respective owners.":"Steam 和 Steam 标志是 Valve Corporation 的商标。所有其他商标归各自所有者所有。","This page is generated dynamically and lists most free packages that can be activated if you own base game, including demos.":"此页面动态生成，列出大多数拥有基础游戏即可激活的免费组合包，包括试玩版。","We can calculate account worth in all currencies supported by Steam. Our site has price history for all games in all currencies!":"我们可以用 Steam 支持的所有货币计算账户价值。我们的网站有所有游戏的所有货币价格历史！","This app is not included in any package known to us. As packages now require tokens, SteamDB needs a token to access package info.":"此应用不在我们已知的任何组合包中。由于组合包现在需要令牌，SteamDB 需要一个令牌来访问组合包信息。","Deleted bundles, bundles with no price in your currency, and bundles with no base discount are hidden from this page. You can use search in the navbar.":"已删除的捆绑包、无你所在货币价格的捆绑包以及无基础折扣的捆绑包会从此页面隐藏。你可以使用导航栏中的搜索。","In short, no. We believe if you need to get Steam data, you can get it from Steam directly using their WebAPI or using libraries like SteamKit (see above).":"简而言之，不行。我们相信如果你需要 Steam 数据，可以直接使用 Steam 的 WebAPI 或 SteamKit 等库获取（见上文）。","This page will calculate the approximate value of your Steam account by looking up your games on your Steam community profile, using the current prices for each game on the Steam store.":"此页面将根据你的 Steam 社区个人资料中的游戏，使用 Steam 商店中每款游戏的当前价格，计算你 Steam 账户的近似价值。","SteamDB is a community website and we do not make money, and maintaining the site is already enough work for us. Creating a good API is a lot of work and a big vector for abuse which we are not equipped to deal with.":"SteamDB 是一个社区网站，我们不赚钱，维护网站已经够辛苦了。制作一个好的 API 需要大量工作，而且是一个很大的滥用入口，我们不具备处理能力。","Users claiming to be a Valve employee or Steam moderator, accounts asking to verify your items, and users who send you a message which insist you need to trade your items to them for investigation or security reasons should immediately be reported for trade scams.":"声称是 Valve 员工或 Steam 版主的用户、要求验证你物品的账户，以及坚持要你为调查或安全原因将物品交易给他们的用户，应立即举报为交易诈骗。","Account":"账户","ACCOUNT":"账户","Ends":"结束","Ends: Activate to sort":"结束：点击排序","Started: Activate to sort":"开始：点击排序","#: Activate to remove sorting":"#：点击取消排序","pagination":"分页","entries per page":"条/页","Open link":"打开链接","Support us":"支持我们","FAQ & help":"常见问题与帮助","Steam Status":"Steam 状态","Steam Group":"Steam 组","SteamDB Blog":"SteamDB 博客","SteamDB Rating":"SteamDB 评分","Blog":"博客","Calculator":"计算器","Calendar":"日历","Developers":"开发者","Publishers":"发行商","Discord Bot":"Discord 机器人","Change history":"变更历史","Your Games":"我的游戏","Your Profile":"你的个人资料","Your Wishlist":"我的愿望单","Hide owned":"隐藏已拥有","Show only owned":"仅显示已拥有","Hide in family":"隐藏家庭共享","Show only in family":"仅显示家庭共享","Deal Rank":"优惠排名","Discount percentage":"折扣百分比","Apply new filters":"应用新筛选","tomorrow":"明天","Fair use disclaimer":"合理使用声明","Blue discount — Product has not been this cheap before":"蓝色折扣 — 价格从未如此之低","Green discount — Product is priced on par with lowest recorded price":"绿色折扣 — 价格与历史最低价持平","Purple discount — Product is priced on par with lowest recorded price in last two years":"紫色折扣 — 价格与近两年最低价持平","Lighter blue highlight: Previous low was 1.5+ years ago OR 50%+ price drop":"浅蓝高亮：上次最低价在 1.5 年前，或降价超 50%","When this discount will expire":"该折扣何时到期","When was this product discounted":"该产品何时有过折扣","By default multiple inclusion filters use AND logic. Check this to use OR logic instead.":"默认多个包含筛选采用与逻辑，勾选后改用或逻辑。","Requires our browser extension to enable all filters (including showing all your DLC)":"需安装浏览器扩展才能启用全部筛选（含显示你的全部 DLC）","Only numbers (with or without fractions)":"仅数字（可含小数）","Use keywords to find matches. \"Quotes\" for exact phrases. Exclude terms with ! symbol, e.g. \"!demo\"":"用关键词查找匹配。\"引号\"为精确短语，! 排除词条，如 \"!demo\"","Steam data for everyone since 2012 Support us by donating or becoming a sponsor":"自 2012 年起为所有人提供 Steam 数据——欢迎通过捐赠或赞助支持我们","Depots: Activate to sort":"Depot：点击排序","last month":"上个月","yesterday":"昨天","TBA":"待定","PEAK":"峰值","New concurrent players max peak today":"今日同时在线峰值新高","Next events":"后续活动","Next messages":"后续消息","Previous events":"过往活动","Previous messages":"过往消息","Filter events":"筛选活动","Trending on SteamDB":"SteamDB 趋势","View event on Steam":"在 Steam 上查看活动","Your profile url or steamid":"输入个人资料链接或 SteamID","64-bit SteamID":"64 位 SteamID","Euro":"欧元","3D Vision":"3D 视觉","6DOF":"六自由度","America":"美国","BMX":"自行车越野","Cats":"猫","Clicker":"点击游戏","CRPG":"电脑角色扮演","Cute":"可爱","Dark":"黑暗","Dog":"狗","Epic":"史诗级","eSports":"电竞","FMV":"全动态影像","Heist":"劫掠","Idler":"挂机游戏","Illuminati":"光明会","Jet":"喷气机","JRPG":"日系角色扮演","Lemmings":"旅鼠","Lovecraftian":"洛夫克拉夫特式","Mars":"火星","Memes":"网络梗","MMO":"大型多人在线","MMORPG":"大型多人在线角色扮演","MOBA":"多人在线战术竞技","Noir":"黑色","NSFW":"成人内容","Otome":"少女游戏","Party":"社交聚会","Political":"政治性","Pool":"台球","PvE":"玩家对战环境","PvP":"玩家对战","Rome":"罗马","RTS":"即时战略","Runner":"跑酷","Sci-fi":"科幻","Short":"短篇","Snow":"雪","Steam Machine":"Steam 主机","Transhumanism":"超人类主义","VR":"虚拟现实","AccountID":"账户 ID","album_cover":"专辑封面","AllowCrossRegionTradingAndGifting":"允许跨区交易或送礼","AllowPurchaseFromRestrictedCountries":"允许在限购国家购买","AllowPurchaseInSteamChina":"允许在 Steam 中国购买","AlwaysCountsAsOwned":"始终计为已拥有","anti_cheat_support_url":"反作弊支持链接","baselanguages":"基础语言","BillingType":"计费类型","clienticon":"桌面图标","clienttga":"客户端标签","community_hub_visible":"社区中心可见","community_visible_stats":"社区可见统计","controller_support":"控制器支持","ControllerVr":"支持的 VR 控制器","DevComp":"开发者专用","DLCAvailableOnStore":"DLC 商店可见","encrypted_video":"加密视频","eulas":"用户协议","ExcludeFromSharing":"排除在家庭共享外","has_adult_content":"成人内容","has_adult_content_sex":"成人内容（性）","has_adult_content_violence":"成人内容（暴力）","header_image":"商店小图","installdir":"安装目录","IsFreeApp":"免费应用","languages_macos":"macOS 语言","library_assets":"库资源","library_capsule":"库封面","library_hero":"库横幅","library_logo":"库标志","LicenseType":"许可证类型","LinuxClientIcon":"Linux 客户端图标","LoadAllBeforeLaunch":"启动前全部加载","logo_small":"商店小图标","market_presence":"市场存在","maxnumfiles":"最大文件数","metacritic_fullurl":"Metacritic 链接","metacritic_name":"Metacritic 名称","metacritic_score":"Metacritic 评分","MusicAlbumAvailableOnStore":"原声带商店可见","name_localized":"本地化名称","onlyvrsupport":"仅支持 VR","osarch":"系统架构","osextended":"扩展操作系统","PlayAreaVr":"VR 游玩区域","PreserveOnWishlist":"保留在愿望单","PurchaseRestrictedCountries":"限购国家","quota":"配额","ReleaseState":"发布状态","ReleaseStateOverride":"发布状态覆写","ReleaseStateSteamChina":"Steam 中国发布状态","review_percentage":"好评率","review_percentage_bombs":"好评率（去除跑题评测）","review_score":"评测得分","review_score_bombs":"评测得分（去除跑题评测）","savefiles":"存档文件","serverbrowsername":"服务器浏览器名称","small_capsule":"小预览图","steam_china_only":"仅 Steam 中国","SteamChinaApproved":"Steam 中国已批准","ValidOSList":"有效操作系统列表","vrheadsetstreaming":"VR 头显串流","workshop_visible":"创意工坊可见","Channels we have":"现有频道","Profile modifiers":"个人资料修饰器","Token Dumper":"Token 转储","Token Dumper FAQ":"Token Dumper 常见问题","Source 2 Viewer":"Source 2 查看器","Build ID":"Build ID","SUB ID":"Sub ID","SUBID":"Sub ID","AppID":"AppID","SteamDB was created to give more insight into the Steam database. We track updates for both applications and packages, we keep a history of all changes made to both applications and packages. We also have a range of other tools such as the":"创建 SteamDB 是为了更深入地了解 Steam 数据库。我们跟踪应用和子项的更新，并保留所有变更的历史记录。我们还提供一系列其他工具，例如：","All of the basic application and package information we provide (unless noted otherwise) is publicly available from Steam itself, and can be acquired by anyone with a regular Steam account. For example, if you launch Steam with the":"我们提供的基础应用与子项信息（除非另有注明）均来自 Steam 公开数据，任何普通 Steam 账号用户都可获取。例如，如果你以带参数的方式启动 Steam：",". There are libraries to interact with Steam in many different languages, if you prefer something else just search for it.":"市面上有多种语言的库可与 Steam 交互，若你有其他偏好自行搜索即可。",". Click this or your avatar in the navbar to view your profile.":"点击此处或导航栏中的头像可查看你的个人资料。","to give people insight into their Steam accounts that would otherwise be impossible.":"让人们得以深入了解 Steam 账户，这在其他途径下是无法实现的。","to interface with the Steam network. We request changes for all applications and packages once in a while, but mostly rely on Steam's own update system which automatically notifies us when an application or package updates.":"用于与 Steam 网络交互。我们会定期请求所有应用与子项的更新，但主要依赖 Steam 自身的更新系统，应用或子项更新时会自动通知我们。","We also do not allow scraping/crawling on SteamDB. Please get the information from Steam itself, take a look at":"我们不允许在 SteamDB 上爬取数据，请直接从 Steam 获取信息，可参考：","Game playtime is hidden by default on Steam, you can change":"Steam 默认隐藏游戏时长，你可以在","This third-party website gives you better insight into the":"这个第三方网站可以让你更深入地了解","If you want to download specific depots and manifests, use":"如需下载特定的仓库和清单，请使用：","If you want a Node.JS library, take a look at":"如需 Node.JS 库，可参考：","If you want a Python library to get data from Steam, take a look at":"如需 Python 库从 Steam 获取数据，可参考：","If parsing appinfo.vdf is enough for your use case (accessing games you own), then a look at a":"如果解析 appinfo.vdf 足以满足你的需求（访问已拥有的游戏），可参考：","If you are looking to get real time updates, you can fork our":"如需实时更新，你可以派生我们的：","it'll display most of the information we have on our page for":"它会在我们的页面上显示大部分相关信息：","Calculate the value of your":"计算你的","🙏 Help SteamDB continue tracking data by":"🙏 请通过以下方式帮助 SteamDB 继续追踪数据：",", our bot will be able to update the package name.":"，我们的机器人即可更新此子项的名称。","(an alternative to steamcmd).":"（steamcmd 的替代品）。","By default DLCs, soundtracks, and videos are hidden from the table above. You can see these by using \"filter by type\".":"默认情况下，DLC、原声带和视频已从上方表格中隐藏，可通过「按类型筛选」查看。","Product has not been this cheap before (new historical low).":"从未如此便宜（新的历史最低价）。","Lighter blue discount":"浅蓝色折扣","New historical low (rare discount): Previous historical low was set 1.5+ years ago, or significant price drop (50%+).":"新历史最低价（稀有折扣）：此前历史最低价在 1.5 年以上，或出现大幅降价（50% 以上）。","Product is priced on par with lowest recorded price.":"价格与历史最低记录持平。","Product is priced on par with lowest recorded price in last two years.":"价格与近两年最低记录持平。","Game icon explanation":"游戏图标含义说明","This page contains: Browse current Steam sale deals with powerful filters. Filter by price, discount, tags, features, and more. See historical lows and track your wishlist. Filters: ≥ 50% discount, ≥ 500 reviews":"此页面包含：浏览当前 Steam 促销特卖，支持强大的筛选功能。可按价格、折扣、标签、特性等筛选，查看历史最低价并追踪愿望单。常用筛选：≥ 50% 折扣、≥ 500 条评测。","Discount intervention: DB persistance is not defined":"折扣干预：数据库尚未就绪","at steamdb.pet.vet":"在 steamdb.pet.vet","Table is filtered to games with enough players, click here to view all. (sign in required)":"表格已筛选出玩家数足够的游戏，点击此处查看全部。（需要登录）","This page is cached for up to an hour.":"此页面最多缓存一小时。","Update any profile in our Steam calculator.":"在 Steam 计算器中更新任意个人资料。","View badge on Steam community":"在 Steam 社区查看徽章","View your badge on Steam community":"在 Steam 社区查看你的徽章","SPONSOR Sponsor SteamDB and support its development":"SPONSOR 赞助 SteamDB 并支持其开发","Sponsor SteamDB and support its development":"赞助 SteamDB 并支持其开发","Community Market Maker":"社区市场参与者","all-time low:":"历史最低价：","current 2-year low":"当前近两年最低价","2-year low:":"近两年最低价：","24h Peak:":"24 小时峰值：","Account Value":"账户价值","All games":"所有游戏","Awards Given":"已送出的奖励","Awards Received":"收到的奖励","lowest prices":"最低价格","Highlight your owned, wished games, and DLCs.":"高亮你拥有的、愿望单中的游戏和 DLC。","Install our extension":"安装我们的扩展","Match all included tags":"匹配所有包含的标签","Release date":"发行日期",", Renamed:":"，重命名：",". All data is cached up to one hour.":"。所有数据最多缓存一小时。","button on product pages.":"产品页面上的按钮。","button to add items to this list. You can have 25 collections and 1000 items on your watchlist.":"点击按钮即可将项目添加到此列表。你最多可创建 25 个收藏、关注 1000 个项目。","click here to view all.":"点击此处查看全部。","Current filters:":"当前筛选：","Filters: Your owned games":"筛选：你拥有的游戏","Filters: Your wishlist":"筛选：你的愿望单","If you do not sign in to SteamDB within a year, your watchlist will be deleted, and eventually your account.":"若一年内未登录 SteamDB，你的关注列表将被删除，最终账号也会被删除。","Show only major patches":"仅显示主要补丁","Show only owned games":"仅显示已拥有的游戏","Table is filtered to games with enough players,":"表格已筛选出玩家数足够的游戏，","Table is limited to most played games to limit page size,":"表格限于最热门的游戏以控制页面大小，","Take a look at our deep discounts!":"看看我们的深度折扣！","Your watchlist is public, you can share it with the current link.":"你的关注列表是公开的，可通过当前链接分享。","≥ 500 reviews":"≥ 500 条评测","Depot: Activate to sort":"Depot：点击排序","25 or more hours":"25 小时以上","Price History":"价格历史","Steam Price History":"Steam 价格历史","Package Price History":"SUB 价格历史","Price History Chart":"价格历史图表","Configuration details":"配置详情","Store Packages":"商店 SUB","Items":"物品","Backgrounds":"个人资料背景","Current Players":"当前在线","Change":"变化","Type":"类型","Free To Play":"免费开玩","Very Positive":"特别好评","Mostly Positive":"多半好评","Mixed":"褒贬不一","Overwhelmingly Positive":"好评如潮","Mostly Negative":"多半差评","Very Negative":"特别差评","Overwhelmingly Negative":"差评如潮","Related Packages":"相关 SUB","Downloadable content":"DLC（可下载内容）","Owners estimations":"拥有者估算","External Links":"外部链接","Community Hub":"社区中心","Add to Cart":"加入购物车","Play Game":"开始游戏","Filter":"筛选","Sort":"排序","View all":"查看全部","Load more":"加载更多","More":"更多","Less":"收起","None":"无","Any":"任意","Last updated":"最后更新","Last Updated":"最后更新","Added":"已添加","Removed":"已移除","Added on":"添加于","To be announced":"待公布","Sign in to SteamDB":"登录 SteamDB","Sign in with Steam":"通过 Steam 登录","Dark theme":"深色主题","Light theme":"浅色主题","Log in":"登录","Logout":"退出登录","Lowest Price":"最低价格","Discounts":"折扣","Compare with...":"对比…","Regions":"区域","Region":"区域","Currencies":"货币","Convert to":"转换为","Conversion":"换算","Activate on Steam":"在 Steam 上激活","Add free license":"添加免费许可","Adding...":"添加中……","Prev":"上一页","First":"第一个","Results":"结果","Entries":"条目","Records":"记录","Get on Steam":"在 Steam 上获取","Hold Shift to sort by multiple columns.":"按住 Shift 可按多列排序。","Hold Shift to sort by multiple columns":"按住 Shift 可多列排序","or":"或","button":"按钮","Click":"点击","Close ×":"关闭 ×","Enter":"回车","Week":"周","Cookies":"Cookie 政策","Discord":"Discord","Mastodon":"Mastodon","Bluesky":"Bluesky","Steam Web API":"Steam Web API","SteamDB is not affiliated with Valve or Steam.":"SteamDB 与 Valve 或 Steam 无隶属关系。","Install our browser extension":"安装我们的浏览器扩展","Leave the page open, it will continue running automatically":"保持此页面打开，队列将自动继续运行","Free games will not give +1 to your game count.":"免费游戏不会为你的游戏数量 +1。","Activate these packages now":"立即激活这些 SUB","Enter a steamid (":"输入 SteamID（",") to be redirected to calculator":"）跳转至计算器","Any profile link containing":"包含任意个人资料链接","Any text containing":"包含任意文本","Load older history":"加载更早的历史记录","Displaying change":"正在显示变更","Name is unknown for this package,":"此 SUB 名称未知，","even if it is already used.":"即使该许可已被使用。","If you own this package":"如果你已拥有此 SUB","for SteamDB to have access to the information.":"以便 SteamDB 获取相关信息。","Sign in to view older history":"登录以查看更早的历史记录","Crunching history, just for you…":"正在为你计算历史记录…","Sub ID":"SUB ID","CD Key":"CD 密钥","No Price":"无价格","Package":"SUB","DepotID":"Depot ID","License":"许可","Licenses":"许可","Steam Release Calendar":"Steam 发行日历","View all upcoming game releases here.":"在此查看全部即将推出的游戏。","View all upcoming game releases":"查看全部即将推出的游戏","View all recent releases here.":"在此查看全部近期发行的游戏。","View all recent releases":"查看全部近期发行的游戏","View all Dec 2026 releases":"查看 2026年12月 全部发行","Automatically cycle games":"自动轮播游戏","For each calendar day the most followed game is shown.":"每个日历日展示关注数最高的游戏。","Green indicates games with over 10000 followers.":"绿色表示关注数超过 10000 的游戏。","Adult games are hidden.":"成人游戏已隐藏。","Permanent link to the perpetually current month":"常驻当前月份的永久链接","most wishlisted upcoming":"最受期待的即将发行","top selling games":"热销游戏","lists are boosted.":"榜单的游戏优先展示。","Free Package":"免费包","Steam Curator":"Steam 鉴赏家","This page is generated dynamically and lists all of the free games and demos on Steam, including free content for games that you own.":"本页面由程序动态生成，列出了 Steam 上的所有免费游戏与试玩版，包括你所拥有游戏的免费内容。","Login into Steam store in this browser":"在此浏览器中登录 Steam 商店","and enter family pin if you use family view":"并输入家庭监护 PIN 码（如果你启用了家庭监护）","Important:":"重要提示：","There is no good reason to add all the games to your library, it will only make it slower. You will regret it later.":"没必要把所有免费游戏都添加进你的库，这只会让 Steam 变得更卡，之后你会后悔的。","There is a Steam rate limit that prevents activating everything at once, it is not avoidable.":"Steam 有频率限制，无法一次性全部激活，这是不可避免的。","Sign in via Steam to unlock this page":"通过 Steam 登录以解锁此页面","SteamDB is not affiliated with Valve or Steam. All times on the site are UTC.":"SteamDB 与 Valve 或 Steam 无隶属关系。本站所有时间均为 UTC（世界标准时间）。","Support the site's creator directly":"直接支持本站创作者","SteamDB continues to be completely ad-free, and this is the only way to directly support us monetarily. Keep in mind this does not provide any additional features on the site.":"SteamDB 始终保持完全无广告，这是直接以金钱支持我们的唯一方式。请注意，这不会为你提供网站上的任何额外功能。","Sponsors receive a":"赞助期间你将获得","badge while your sponsorship is active (or 30 days for one-time sponsors), which will be replaced by a permanent":"徽章（赞助期间有效，一次性赞助为 30 天），赞助结束后会替换为永久","badge if the sponsorship ends. This also gives you a":"徽章，此外还会授予你","role.":"社区身份组。","Sponsor xPaw on GitHub":"在 GitHub 赞助 xPaw","Donate once":"单次捐助","Link your GitHub account on the settings page":"在设置页面绑定你的 GitHub 账号","to receive your badges.":"以领取你的徽章。","Helping SteamDB":"支持 SteamDB","Donate a Steam key to our bot":"向我们的机器人捐赠 Steam 密钥","You can give your spare and unused Steam keys to our bot. If a key gets activated successfully, we will give you a donator badge.":"你可以把闲置未用的 Steam 密钥送给我们机器人。密钥成功激活后，我们会为你颁发捐赠者徽章。","Donate a Steam gift to our bot":"向我们的机器人赠送 Steam 礼物","You can send game gifts to our bot directly on Steam":"你可以直接在 Steam 上向我们的机器人发送游戏礼物","(not trade offer)":"（不是交易报价）","If a gift is activated successfully, we will give you a donator badge. Add the bot to your friends list and send a gift to it.":"礼物成功激活后，我们会为你颁发捐赠者徽章。请将机器人加为好友并向它发送礼物。",". If a gift is activated successfully, we will give you a donator badge. Add the bot to your friends list and send a gift to it.":"。礼物成功激活后，我们会为你颁发捐赠者徽章。请将机器人加为好友并向它发送礼物。","Use our token dumper program":"使用我们的 Token 提取工具","If you submit enough new information that we do not yet have, we will give you a donator badge.":"如果你提交足够多的、我们尚未掌握的新数据，我们会为你颁发捐赠者徽章。","Use Steam Curator Connect":"使用 Steam 鉴赏家连接（Curator Connect）","Game developers can send their games using the curator connect system from the partner website.":"游戏开发者可以通过合作伙伴网站的鉴赏家连接系统向我们发送游戏。","Premium or deluxe version":"高级版/豪华版","ownership is required for SteamDB to track player charts.":"版本的所有权是 SteamDB 追踪玩家在线数据的必要条件。","Our bot currently does not own the following":"我们的机器人目前尚未拥有以下","advanced access":"抢先体验","games:":"游戏：","View our bot's already owned products":"查看机器人已拥有的产品","View Wishlist":"查看愿望单","Steam keys, can be in any format as keys will be automatically found in your input. You can simply press Ctrl-A (select all) from a keys page like Humble Bundle and paste it here.":"Steam 密钥可以是任意格式，系统会自动从你的输入中识别出密钥。\n\n你可以直接在 Humble Bundle 等密钥页面按 Ctrl+A 全选复制，然后粘贴到这里。",",":"，","Contribute Steam keys to SteamDB":"为 SteamDB 贡献 Steam 密钥","Submit your keys anonymously":"匿名提交你的密钥","Submit your keys":"提交你的密钥","You are not signed in. Submitted keys will be anonymous.":"你当前未登录，提交的密钥将以匿名方式显示。","View wished games":"查看心愿游戏","Why submit game keys to SteamDB?":"为什么要向 SteamDB 提交游戏密钥？","There are several benefits to providing SteamDB with Steam keys:":"向 SteamDB 提供 Steam 密钥有以下几个好处：","Ownership allows our system to download and track file lists in each depot, generating detailed patch notes automatically for every update (":"拥有游戏让我们的系统能够下载并追踪每个 Depot 的文件列表，为每次更新自动生成详细的补丁说明（","example patches list":"补丁列表示例","individual patch example":"单次补丁示例","We identify and catalog the engines and technologies a game uses (":"我们识别并归档游戏所使用的引擎与技术（","see list here":"在此查看列表","For non-public games (like beta versions for Kickstarter backers), we can gather and display common information":"对于非公开游戏（例如 Kickstarter 支持者测试版），我们能够收集并展示相关信息","For games in Advanced Access, ownership enables us to track player numbers (":"对于抢先体验资格的游戏，拥有该游戏使我们能够追踪其在线人数（","more info":"更多信息","Submitting a key is a wonderful way to say \"thank you\" to SteamDB for the services we provide to the gaming community. Many developers have benefited from our tracking tools, historical data, and community insights — contributing a key helps us continue improving our platform while supporting the ecosystem that benefits both players and developers alike.":"提交一枚密钥是对 SteamDB 为游戏社区提供服务表达感谢的好方式。许多开发者都受益于我们的追踪工具、历史数据和社区洞察——贡献一枚密钥能帮助我们继续改进平台，同时支持惠及玩家和开发者的生态。","For Publishers":"致发行商","If you have a publisher key (for press, friends, or family) which grants access to all your current and future releases, that's a great way to make SteamDB automatically keep up with all your releases. Submit just one key, and SteamDB will automatically track all your games. Even if you don't have a catch-all key, one key per game is also good!":"如果你拥有发行商密钥（用于媒体、亲友等），可访问当前及未来全部作品，那是让 SteamDB 自动跟进你所有发行作品的极佳方式。只需提交一枚密钥，SteamDB 就会自动追踪你的全部游戏。即使没有通用密钥，每个游戏提交一枚也同样很棒！","You may also send a game through the curator system to \"SteamDB\"":"你也可以通过鉴赏家系统把游戏发送给“SteamDB”","Security & Processing":"安全与处理机制","After activation, all keys are hashed (SHA1) in our database, making the original Steam key inaccessible":"激活后，所有密钥在我们的数据库中都会以哈希值（SHA1）存储，原始 Steam 密钥将无法被读取","We store only hashed keys for statistics and preventing duplicates":"我们只存储哈希后的密钥，用于统计和防止重复提交","We never sell or share these keys with anyone":"我们绝不会向任何人出售或分享这些密钥","Successfully activated keys will update the package name on our site":"成功激活的密钥会更新我们网站上的 SUB 名称","If our system already owns the game, you can reuse the key as we no longer store the original":"如果我们的系统已经拥有该游戏，你可以重复使用这个密钥，因为我们不再保存原始密钥","We operate multiple bots in different regions (":"我们在不同地区运行多个机器人（","Europe,":"欧洲、","China,":"中国、","Russia,":"俄罗斯、","United States,":"美国、","Brazil,":"巴西、","Thailand,":"泰国、","Japan,":"日本、","Turkey,":"土耳其、","South Korea).":"韩国）。","If a key is region restricted, we will keep trying to activate it on the next regional bot, as activation is the only way to identify the package name a key belongs to. This means your key may still be consumed even if one bot already owns the game.":"如果密钥存在区域限制，我们会继续在下一个地区机器人上尝试激活，因为激活是确认密钥所属 SUB 名称的唯一途径。这意味着即使某个机器人已拥有该游戏，你的密钥仍可能被消耗。","South Korea). If a key is region restricted, we will keep trying to activate it on the next regional bot, as activation is the only way to identify the package name a key belongs to. This means your key may still be consumed even if one bot already owns the game.":"韩国）。如果密钥存在区域限制，我们会继续在下一个地区机器人上尝试激活，因为激活是确认密钥所属 SUB 名称的唯一途径。这意味着即使某个机器人已拥有该游戏，你的密钥仍可能被消耗。","Only submit keys you intend to lose.":"请只提交你不打算保留的密钥。","If a key was already used before submitting it to us, and the bot already owns the game it will still say":"如果密钥在提交给我们之前已被使用，且机器人已拥有该游戏，这里仍会显示","Bot already owns this":"机器人已拥有此游戏","instead of":"而不是","Key already used":"密钥已被使用",". Some keys":"。部分密钥","Some keys":"部分密钥","Timeout":"超时","on the bot account, unfortunately even retrying does not help.":"会在机器人账户上超时，遗憾的是即使重试也无法解决。","Your Rewards":"你的奖励","When your key is successfully activated, you'll receive:":"当你的密钥成功激活后，你将获得：","A donator badge on SteamDB":"一枚 SteamDB 捐赠者徽章","Donator role in our Discord community":"我们 Discord 社区的捐赠者身份组","You have to be logged in when submitting a key. Key activation isn't instantaneous upon submission.":"提交密钥时必须处于登录状态，密钥在提交后不会立即完成激活。","Submitted keys breakdown":"已提交密钥结果统计","Result":"结果","Count":"数量","Not yet activated":"尚未激活","Invalid key":"无效密钥","Key activated":"密钥已激活","Bot does not own base game":"机器人未拥有本体游戏","Restricted in bot's region":"在机器人所在地区受限","Bot owns disallowed game":"机器人拥有不允许的游戏","If you submit keys while you are":"如果你在","results for each submitted key will be shown here.":"时提交密钥，这里会显示每个已提交密钥的结果。",", results for each submitted key will be shown here.":"时提交密钥，这里会显示每个已提交密钥的结果。","Steam token dumper for SteamDB":"SteamDB Token 提取工具","Thousands of users have contributed so far!":"已有数千名用户贡献了数据！","Read more about token dumper in our FAQ section":"在我们的常见问题（FAQ）中阅读更多关于 Token 提取工具的说明","Purpose":"用途","This program retrieves all possible app tokens, package tokens, and depot keys using your Steam account that you have access to.":"此程序会使用你的 Steam 账户，获取你有权访问的所有应用令牌（app token）、SUB 令牌（package token）和 Depot 密钥。","This enables our website to display information for a wider range of apps on Steam. It is particularly useful for accessing details of removed, upcoming, private games, and any other content that our bot cannot directly access.":"这使我们网站能够展示 Steam 上更多游戏的信息，特别有助于获取已下架、即将发行、私人游戏以及其他我们机器人无法直接访问的内容详情。","Login":"登录方式","When you run the program, it will prompt you to enter your Steam username and password. Alternatively, you can enter":"运行程序时，会提示你输入 Steam 用户名和密码。或者你也可以输入","in the username field to scan a QR code using the Steam mobile app.":"作为用户名，以便使用 Steam 手机应用扫描二维码。","It uses an open source library":"它使用开源库","to emulate a Steam client.":"来模拟 Steam 客户端。","The application only uses your credentials to log in to Steam; they are not sent anywhere.":"该程序仅使用你的凭据登录 Steam，绝不会将它们发送到任何其他地方。","Incognito":"匿名模式","You can press Enter without entering anything in the username field, and it will perform an anonymous dump by only reading the files from your Steam client installation.":"你可以不在用户名栏输入任何内容直接按回车，程序将仅读取你 Steam 客户端本地安装文件执行匿名提取。","Anonymous dump will only reliably work for games that are currently installed. Dumping by logging into the application is preferred, as it ensures the dumping of all tokens and depot keys accessible to your account.":"匿名提取只对当前已安装的游戏可靠有效。推荐登录后提取，以确保获取你账户有权访问的所有令牌与 Depot 密钥。","Tokens":"令牌（Token）","All tokens and keys are global and identical for every Steam user. They are not unique to your account and do not serve as identifiers.":"所有令牌和密钥都是全局通用的，对每位 Steam 用户都一样。它们不是你账户独有的，也不能作为身份标识。","This program exists because it is not practical for our bot to own every single game.":"由于我们的机器人不可能拥有每一款游戏，因此才有了这个程序。","Private Betas":"私密测试（Private Betas）","If you are involved in a closed or limited beta, have signed a non-disclosure agreement, or wish to avoid any potential leakage of private information,":"如果你参与了封闭或限量测试、签署了保密协议，或希望避免任何私密信息泄露的风险，","refrain from using this program.":"请不要使用此程序。","Developers may potentially identify the submitter through a process of elimination.":"开发者有可能通过排除法识别出数据提交者。","If you wish to exclude specific games, you can set":"如果你希望排除特定游戏，可以在","options in the configuration file":"配置文件中设置选项","Use ASF? It comes with an official token dumper plugin for SteamDB!":"正在使用 ASF？它有 SteamDB 官方 Token 提取插件！","Add":"添加","to the global configuration file (config/ASF.json).":"到全局配置文件（config/ASF.json）。","You can run it once with the":"你可以用","command.":"命令运行一次。","See ASF wiki page for more information.":"查看 ASF Wiki 页面了解更多信息。","Contributions to date":"截至目前的数据贡献","app tokens":"个应用令牌","package tokens":"个 SUB 令牌","depot keys":"个 Depot 密钥","apps need a token":"个应用需要令牌","packages need a token":"个 SUB 需要令牌","depots need a key":"个 Depot 需要密钥","View a list of which apps and depots we need a token for":"查看我们需要令牌的应用与 Depot 列表","ArchiSteamFarm contributions:":"ArchiSteamFarm 贡献量：","app tokens,":"个应用令牌，","package tokens,":"个 SUB 令牌，","depot keys.":"个 Depot 密钥。","Average Players":"平均在线人数","Markers":"标记","in daily active users":"在日活跃用户榜中","in wishlist activity":"在愿望单动态榜中","by PlayTracker":"来源：PlayTracker","by Gamalytic":"来源：Gamalytic","by VG Insights":"来源：VG Insights","by SteamSpy":"来源：SteamSpy","View Twitch chart":"查看 Twitch 数据图表","View Twitch Chart":"查看 Twitch 数据图表","Monthly players breakdown":"每月在线人数统计","Monthly Players Breakdown":"每月在线人数统计","Charts data is limited.":"图表数据受限。","Charts data is limited":"图表数据受限","Last 30 days":"最近 30 天","Remove from wishlist":"移出愿望单","Remove from Wishlist":"移出愿望单","Wishlist on the Steam Store via browser extension":"通过浏览器扩展在 Steam 商店管理愿望单","Install our browser extension to be able to wishlist on Steam store directly":"安装我们的浏览器扩展即可直接在 Steam 商店管理愿望单","Special Promotion":"特别促销","Builds heatmap":"构建热力图","Builds":"版本构建","Current time is":"当前时间为","UTC. Click cell to filter.":"UTC。点击格子筛选。","View with non-public builds":"查看非公开构建","Date":"日期","Day":"星期","Time":"时间","Patch Title":"补丁标题","BuildID":"构建 ID","Mon":"周一","Tue":"周二","Wed":"周三","Thu":"周四","Fri":"周五","Sat":"周六","Sun":"周日","Nexus Mods stats":"Nexus Mods 统计","unique downloads":"独立下载量","Monthly modders":"每月模组用户数","monthly modders now":"当前月活跃模组用户","View on Nexus Mods":"前往 Nexus Mods 查看","Popular collections":"热门模组合集","Popular mods":"热门模组","Downloads counted over":"统计下载量时间范围","Total size on disk is":"磁盘总占用为","and total download size is":"，总下载大小为","when filtered to Windows, English, no DLC depots.":"筛选条件为 Windows、English、不含 DLC Depot","Time Built":"构建时间","Size":"大小","Size on disk":"磁盘占用大小","This app does not have":"此应用未配置","Steam Auto-Cloud":"Steam 自动云","configured, which likely means save files are in":"，这意味着存档文件很可能位于","folder.":"文件夹中。","You have no achievements.":"你还没有解锁任何成就。","You have no achievements":"你还没有解锁任何成就","API Name":"API 名称","Display Name":"显示名称","Default Value":"默认值","Your Value":"你的数值","Upcoming releases on Steam for the next 7 days":"未来 7 天 Steam 即将发行的游戏","Show lows in the table":"在表格中显示历史最低价","Show lows in table":"在表格中显示历史最低价","Follows":"关注数","7d Gain":"7日增长","If you want to view per day, sort by the release column, then click on followers while holding shift.":"如需按天查看，请点击「发行」列排序，然后按住 Shift 点击关注人数。","This page contains: Upcoming game releases on the PC gaming platform Steam with release dates for every day.":"本页内容：PC 游戏平台 Steam 的即将发行游戏列表，包含每天的发行日期。","Always up to date.":"数据实时更新。","Followers of this game":"本游戏的关注人数","How many new people followed in last seven days":"过去 7 天内新增的关注人数","Click here to ignore filters.":"点击此处忽略筛选条件。"},"attrs":{"Any profile link containing id/ or profiles/":"包含 id/ 或 profiles/ 的任意个人资料链接","Any text containing app/ or sub/ or bundle/ or depot/":"包含 app/、sub/、bundle/ 或 depot/ 的文本","Enter a steamid (7656…) to be redirected to calculator":"输入 SteamID（7656…）可跳转到计算器","Enter an appid to be redirected to the app page":"输入 AppID 可跳转到应用页面","Your profile url or steamid":"你的个人资料链接或 SteamID","#: Activate to remove sorting":"序号：点击取消排序","Depots: Activate to sort":"Depot：点击排序","Ends: Activate to sort":"结束时间：点击排序","Started: Activate to sort":"开始时间：点击排序","Blue discount — Product has not been this cheap before":"蓝色折扣：商品价格创下历史新低","Green discount — Product is priced on par with lowest recorded price":"绿色折扣：商品价格与历史最低价持平","Purple discount — Product is priced on par with lowest recorded price in last two years":"紫色折扣：商品价格与近两年最低价持平","Lighter blue highlight: Previous low was 1.5+ years ago OR 50%+ price drop":"浅蓝色高亮：上次最低价距今超过一年半，或价格下降超过 50%","By default multiple inclusion filters use AND logic. Check this to use OR logic instead.":"多个包含条件默认需同时满足。勾选后改为满足其中任一条件即可。","Requires our browser extension to enable all filters (including showing all your DLC)":"安装 SteamDB 浏览器扩展后可启用全部筛选功能，包括显示你拥有的所有 DLC","When this discount will expire":"本次折扣的结束时间","When was this product discounted":"商品本次折扣的开始时间","Use arrow keys (↑ and ↓) to navigate suggestions, then Enter to go":"使用上下方向键选择建议，按 Enter 打开","Use escape (Esc) to close search":"按 Esc 关闭搜索","Use slash key (/) to focus search from anywhere":"在任意位置按 / 键进入搜索框","View all previous Steam sales and their dates":"查看历次 Steam 特卖及其日期","Search":"搜索","Search games":"搜索游戏","Search by name":"按名称搜索","Filter":"筛选","Sort":"排序","All":"全部","Any":"任意","Clear":"清除","Type":"类型","Date":"日期","Region":"地区","Currency":"货币","Minimum price":"最低价格","Maximum price":"最高价格","Toggle menu":"切换菜单","Homepage":"主页","User menu":"用户菜单","Search…":"搜索…","Close":"关闭","Search tags…":"搜索标签…","Open search":"打开搜索","Perform search":"执行搜索","Reveal IP addresses":"显示 IP 地址","Profile URL or SteamID":"个人资料链接或 SteamID",": Activate to remove sorting":"：激活以取消排序","24h Peak: Activate to sort":"24 小时峰值：激活以排序","All-Time Peak: Activate to sort":"历史峰值：激活以排序","Current: Activate to sort":"当前在线：激活以排序","Name: Activate to sort":"名称：激活以排序","#: Activate to sort":"编号：激活以排序","%: Activate to sort":"百分比：激活以排序","Price: Activate to sort":"价格：激活以排序","Rating: Activate to sort":"好评率：激活以排序","Release: Activate to sort":"发行日期：激活以排序","Updated: Activate to invert sorting":"更新时间：激活以反向排序","Name… Tip: use emojis!":"名称… 提示：可使用表情符号！","Add to collection":"添加到收藏","Filter by category":"按分类筛选","Filter by tag":"按标签筛选","Remove from watchlist":"从关注列表移除","Search all patch notes…":"搜索全部补丁说明","View on Steam community":"在 Steam 社区查看","Last time public branch was updated":"上次公共分支更新时间"},"regex":[{"source":"^Starts (.+)$","target":"$1 开始"},{"source":"^Ends (.+)$","target":"$1 结束"},{"source":"^Page (\\d+) of (\\d+)$","target":"第 $1 页，共 $2 页"},{"source":"^([\\d,.]+(?:[kKM])?) apps in database$","target":"数据库收录 $1 个应用"},{"source":"^([\\d,.]+(?:[kKM])?) packages in database$","target":"数据库收录 $1 个 SUB"},{"source":"^([\\d,.]+(?:[kKM])?) bundles in database$","target":"数据库收录 $1 个捆绑包"},{"source":"^([\\d,.]+(?:[kKM])?) releases this year$","target":"今年已发行 $1 款"},{"source":"^Packages (\\d+)$","target":"SUB $1"},{"source":"^DLCs (\\d+)$","target":"DLC $1"},{"source":"^Depots (\\d+)$","target":"Depot $1"},{"source":"^([\\d,.]+(?:[kKM])?) reviews$","target":"$1 篇评测"},{"source":"^(\\d+) Languages$","target":"$1 种语言"},{"source":"^View more (.+) entries…$","target":"查看更多$1记录…"},{"source":"^([\\d,]+) products match your filters$","target":"$1 个产品符合筛选条件"},{"source":"^(.+) starts on (.+)$","target":"$1 将于 $2 开始"},{"source":"^Releases in (.+) without a specific day$","target":"$1 未指定具体日期的发行内容"},{"source":"^View all (.+) releases$","target":"查看 $1 的全部发行内容"},{"source":"^Jan '(\\d{2})$","target":"20$1 年 1 月"},{"source":"^Feb '(\\d{2})$","target":"20$1 年 2 月"},{"source":"^Mar '(\\d{2})$","target":"20$1 年 3 月"},{"source":"^Apr '(\\d{2})$","target":"20$1 年 4 月"},{"source":"^May '(\\d{2})$","target":"20$1 年 5 月"},{"source":"^Jun '(\\d{2})$","target":"20$1 年 6 月"},{"source":"^Jul '(\\d{2})$","target":"20$1 年 7 月"},{"source":"^Aug '(\\d{2})$","target":"20$1 年 8 月"},{"source":"^Sep '(\\d{2})$","target":"20$1 年 9 月"},{"source":"^Oct '(\\d{2})$","target":"20$1 年 10 月"},{"source":"^Nov '(\\d{2})$","target":"20$1 年 11 月"},{"source":"^Dec '(\\d{2})$","target":"20$1 年 12 月"},{"source":"^You have ([\\d,]+) items? on your watched list\\.$","target":"你的关注列表中有 $1 个项目。"},{"source":"^Your games were last synced (\\d+) minutes? ago\\.$","target":"你的游戏数据最后同步于 $1 分钟前。"},{"source":"^Your games were last synced (\\d+) hours? ago\\.$","target":"你的游戏数据最后同步于 $1 小时前。"},{"source":"^Your games were last synced (\\d+) days? ago\\.$","target":"你的游戏数据最后同步于 $1 天前。"},{"source":"^(\\d+) minutes? ago$","target":"$1 分钟前"},{"source":"^(\\d+) hours? ago$","target":"$1 小时前"},{"source":"^(\\d+) days? ago$","target":"$1 天前"},{"source":"^(\\d+) months? ago$","target":"$1 个月前"},{"source":"^(\\d+) years? ago$","target":"$1 年前"},{"source":"^in (\\d+) hours?$","target":"$1 小时后"},{"source":"^in (\\d+) days?$","target":"$1 天后"},{"source":"^in (\\d+) weeks?$","target":"$1 周后"},{"source":"^in (\\d+) minutes?$","target":"$1 分钟后"},{"source":"^Remove '(.*)' filter$","target":"移除'$1'筛选"},{"source":"^Rating: ≥(\\d+)%$","target":"评分：≥$1%"},{"source":"^Last (\\d+) months?$","target":"最近 $1 个月"},{"source":"^Last (\\d+) days?$","target":"最近 $1 天"},{"source":"^Jan (\\d{4})$","target":"$1 年 1 月"},{"source":"^Feb (\\d{4})$","target":"$1 年 2 月"},{"source":"^Mar (\\d{4})$","target":"$1 年 3 月"},{"source":"^Apr (\\d{4})$","target":"$1 年 4 月"},{"source":"^May (\\d{4})$","target":"$1 年 5 月"},{"source":"^Jun (\\d{4})$","target":"$1 年 6 月"},{"source":"^Jul (\\d{4})$","target":"$1 年 7 月"},{"source":"^Aug (\\d{4})$","target":"$1 年 8 月"},{"source":"^Sep (\\d{4})$","target":"$1 年 9 月"},{"source":"^Oct (\\d{4})$","target":"$1 年 10 月"},{"source":"^Nov (\\d{4})$","target":"$1 年 11 月"},{"source":"^Dec (\\d{4})$","target":"$1 年 12 月"},{"source":"^Showing (\\d+) to (\\d+) of ([\\d,]+) entries$","target":"显示第 $1 至 $2 条，共 $3 条"},{"source":"^Show other (\\d+) users$","target":"显示另外 $1 位用户"},{"source":"^(\\d+) seconds? ago$","target":"$1 秒前"},{"source":"^Level (\\d+), ([\\d,]+) XP$","target":"等级 $1，$2 XP"},{"source":"^/ ([\\d,]+) XP to next level$","target":"距下一级还差 $1 XP"},{"source":"^Game Collector: ([\\d,]+) games owned$","target":"游戏收藏家：拥有 $1 款游戏"},{"source":"^(\\d+) to (\\d+) hours$","target":"$1 至 $2 小时"},{"source":"^(\\d+) Ban[s]? \\(([\\d,]+) days ago\\)$","target":"$1 次封禁（$2 天前）"},{"source":"^(\\d+(?:\\.\\d+)?) minutes? ago$","target":"$1 分钟前"},{"source":"^(\\d+(?:\\.\\d+)?) hours? ago$","target":"$1 小时前"},{"source":"^(\\d+(?:\\.\\d+)?) days? ago$","target":"$1 天前"},{"source":"^(\\d+(?:\\.\\d+)?) weeks? ago$","target":"$1 周前"},{"source":"^(\\d+(?:\\.\\d+)?) months? ago$","target":"$1 个月前"},{"source":"^(\\d+(?:\\.\\d+)?) years? ago$","target":"$1 年前"},{"source":"^([\\d.,]+\\s*[KMB]?) reviews$","target":"$1 条评测"},{"source":"^(.+) ends on (.+)$","target":"$1 将于 $2 结束"},{"source":"^\\(across (\\d+) apps?\\)$","target":"（涉及 $1 个应用）"},{"source":"^View all ([A-Za-z]{3}) (\\d{4}) releases$","target":"查看全部 $1 $2 发行"},{"source":"^Displaying change (\\d+) of (\\d+)$","target":"正在显示变更 $1 / $2"}],"contexts":[{"path":"/freepackages/","selector":"body","terms":{"were filtered.":"），已被筛选。"}},{"selector":".app-chart-numbers-big","terms":{"mods":"模组","collections":"合集"}},{"selector":".chart-container, .highcharts-container","terms":{"Zoom":"缩放","View 3 months":"近 3 个月","View 6 months":"近 6 个月","View 1 year":"近 1 年","View 3 years":"近 3 年","View 6 years":"近 6 年"}},{"selector":".highcharts-legend, .highcharts-axis-labels, g.highcharts-series-labels","terms":{"Players":"在线人数","Average Players":"平均在线人数","Markers":"标记"}},{"path":"/keys/","selector":"p","terms":{"signed in":"登录状态"}},{"path":"/app/","selector":"th","terms":{"Languages":"语言","Players":"玩家人数","Interface":"界面","Full Audio":"完整音频","Subtitles":"字幕"}},{"path":"/app/","selector":"table tr > td:first-child","terms":{"Developer":"开发商","Publisher":"发行商","Release Date":"发行日期","Last Update":"最后更新","Last Updated":"最后更新","SteamDB Rating":"SteamDB 评分"}},{"path":"/charts/","selector":"th","terms":{"Players":"玩家人数","Current Players":"当前玩家人数","Peak Today":"今日峰值","All-Time Peak":"历史峰值"}},{"path":"/sales/","selector":"th","terms":{"Price":"价格","Discount":"折扣","Release Date":"发行日期","SteamDB Rating":"SteamDB 评分"}},{"selector":"button,[role=button]","terms":{"Reset filters":"重置筛选条件","Apply filters":"应用筛选条件","Clear filters":"清除筛选条件"}},{"selector":".pagination, .pager, nav[aria-label*='pagination' i], nav[aria-label*='page' i]","terms":{"Next":"下一页","Previous":"上一页","Prev":"上一页","First":"首页","Last":"末页"}},{"selector":".tabnav-tabs","terms":{"Store info":"商店信息","Charts":"图表","Patches":"补丁","Mods":"模组","Metadata":"元数据","Packages":"SUB","DLCs":"DLC","Depots":"Depot"}},{"selector":"a[href*='/tag/'], a[href*='/tags/'], .app-tag","terms":{"Action":"动作","Adventure":"冒险","RPG":"RPG","Simulation":"模拟","Strategy":"策略","Casual":"休闲","Indie":"独立","Sports":"体育","Racing":"竞速","Horror":"恐怖","Shooter":"射击","FPS":"FPS","Third Person Shooter":"第三人称射击","First-Person":"第一人称","Third Person":"第三人称","Open World":"开放世界","Survival":"生存","Crafting":"制作","Building":"建造","Multiplayer":"多人","Singleplayer":"单人","Co-op":"合作","Online Co-Op":"在线合作","Local Co-Op":"本地合作","Co-op Campaign":"合作战役","PvP":"PvP","Online PvP":"在线 PvP","Local Multiplayer":"本地多人","Massively Multiplayer":"大型多人在线","MMORPG":"MMORPG","Turn-Based Strategy":"回合制策略","Turn-Based Tactics":"回合制战术","Turn-Based Combat":"回合制战斗","Real-Time Strategy":"即时战略","RTS":"RTS","Tactics":"战术","Tower Defense":"塔防","Card Game":"卡牌游戏","Card Battler":"卡牌对战","Deckbuilding":"卡组构筑","Roguelike Deckbuilder":"肉鸽卡组构筑","Roguelike":"肉鸽","Roguelite":"轻度肉鸽","Traditional Roguelike":"传统肉鸽","Action Roguelike":"动作肉鸽","Rogue-like":"肉鸽","Dungeon Crawler":"地牢探索","Metroidvania":"类银河战士恶魔城","Platformer":"平台跳跃","2D Platformer":"2D 平台跳跃","3D Platformer":"3D 平台跳跃","Precision Platformer":"精准平台跳跃","Side Scroller":"横版卷轴","Beat 'em up":"清版动作","Hack and Slash":"砍杀","Fighting":"格斗","2D Fighter":"2D 格斗","Martial Arts":"武术","Stealth":"潜行","Puzzle":"解谜","Logic":"逻辑","Point & Click":"指向点击","Hidden Object":"隐藏物体","Detective":"侦探","Investigation":"调查","Mystery":"悬疑","Thriller":"惊悚","Psychological Horror":"心理恐怖","Survival Horror":"生存恐怖","Zombies":"僵尸","Aliens":"外星人","Space":"太空","Space Sim":"太空模拟","Sci-fi":"科幻","Cyberpunk":"赛博朋克","Dystopian":"反乌托邦","Post-apocalyptic":"后启示录","Fantasy":"奇幻","Dark Fantasy":"黑暗奇幻","Medieval":"中世纪","Historical":"历史","Alternate History":"架空历史","World War II":"二战","World War I":"第一次世界大战","Cold War":"冷战","War":"战争","Military":"军事","Shmup":"清版射击","Bullet Hell":"弹幕地狱","Arcade":"街机","Classic":"经典","Retro":"复古","Pixel Graphics":"像素图形","2D":"2D","3D":"3D","Anime":"动漫","Cartoon":"卡通","Colorful":"色彩丰富","Cute":"可爱","Stylized":"风格化","Realistic":"写实","Minimalist":"极简主义","Abstract":"抽象","Atmospheric":"氛围","Story Rich":"剧情丰富","Narrative":"叙事","Choices Matter":"选择取向","Multiple Endings":"多结局","Interactive Fiction":"互动小说","Visual Novel":"视觉小说","Text-Based":"文字游戏","Choose Your Own Adventure":"自选冒险","Dating Sim":"恋爱模拟","Romance":"恋爱","Sexual Content":"色情内容","Nudity":"裸露","Adult Content":"成人内容","Gore":"血腥","Violent":"暴力","Comedy":"喜剧","Dark Comedy":"黑色幽默","Dark Humor":"黑色幽默","Funny":"搞笑","Parody":"恶搞","Memes":"梗","Surreal":"超现实","Psychological":"心理","Philosophical":"哲学","Education":"教育","Educational":"教育","Programming":"编程","Game Development":"游戏开发","Software":"软件","Utilities":"实用工具","Design & Illustration":"设计与插画","Animation & Modeling":"动画与建模","Photo Editing":"照片编辑","Video Production":"视频制作","Audio Production":"音频制作","Web Publishing":"网页出版","Accounting":"会计","Training":"培训","Tutorial":"教程","Character Customization":"角色自定义","Character Action Game":"角色动作游戏","Action-Adventure":"动作冒险","Action RPG":"动作角色扮演","CRPG":"CRPG","JRPG":"JRPG","Party-Based RPG":"组队角色扮演","Role-Playing":"角色扮演","Role-Playing Genres":"角色扮演类型","Isometric":"等角视角","Top-Down":"俯视视角","Top-Down Shooter":"俯视射击","Twin Stick Shooter":"双摇杆射击","Grid-Based Movement":"网格移动","Turn-Based":"回合制","Hex Grid":"六边形网格","City Builder":"城市营造","Colony Sim":"殖民地模拟","Management":"管理","Economy":"经济","Resource Management":"资源管理","Farming Sim":"农场模拟","Farming":"农业","Agriculture":"农业","Life Sim":"生活模拟","Dating":"约会","Cooking":"烹饪","Restaurant":"餐厅","Shop Keeper":"开店经营","Tycoon":"大亨","Automaton":"自动机","Automation":"自动化","Base Building":"基地建设","Hunting":"狩猎","Fishing":"钓鱼","Mining":"采矿","Hobby Sim":"爱好模拟","Job Simulator":"工作模拟","Driving":"驾驶","Car":"汽车","Automobile Sim":"汽车模拟","Flight":"飞行","Combat Flight Simulator":"空战飞行模拟","Flying":"飞行","Sailing":"航海","Naval":"海战","Submarine":"潜艇","Trains":"火车","Bikes":"自行车","Motorbike":"摩托车","Motocross":"越野摩托","Skating":"滑冰","Skateboarding":"滑板","Skiing":"滑雪","Snowboarding":"单板滑雪","Basketball":"篮球","Baseball":"棒球","Football (Soccer)":"足球","Football (American)":"美式橄榄球","Volleyball":"排球","Rugby":"橄榄球","Tennis":"网球","Hockey":"冰球","Golf":"高尔夫","Mini Golf":"迷你高尔夫","Boxing":"拳击","Wrestling":"摔跤","Bowling":"保龄球","Billiards":"台球","Archery":"射箭","Horses":"马匹","Mars":"火星","Mechs":"机甲","Tanks":"坦克","Dragons":"龙","Dinosaurs":"恐龙","Dogs":"狗","Cats":"猫","Animals":"动物","Wildlife":"野生动物","Music":"音乐","Rhythm":"节奏","Music-Based Procedural Generation":"基于音乐的程序化生成","Board Game":"桌游","Tabletop":"桌面游戏","Chess":"国际象棋","Local Co-op":"本地合作","Split Screen":"分屏","Lan":"局域网","Family Friendly":"合家欢","Level Editor":"关卡编辑器","Moddable":"支持模组","Mod":"模组","Procedural Generation":"程序化生成","Permadeath":"永久死亡","Difficulty":"高难度","Great Soundtrack":"配乐优秀","Good Soundtrack":"配乐出色","Wholesome":"温馨治愈","Decorating":"装饰布置","Assassins":"刺客","Pinball":"弹球","Builder":"建造","Female Protagonist":"女性主角","Male Protagonist":"男性主角","Protagonist":"主角","Time Manipulation":"时间操控","Time Travel":"时空旅行","Time Loop":"时间循环","Physics":"物理","Parkour":"跑酷","Exploration":"探索","Hacking":"黑客"}}],"pages":[{"path":"/app/","terms":{"Details":"详情","Update History":"更新历史","Languages":"语言","Similar":"相似","More Like This":"更多类似","System Requirements":"系统需求","Recommended":"推荐配置","Minimum":"最低配置","Single-player":"单人","Multi-player":"多人","Co-op":"合作","Steam Cloud":"Steam 云","Controller Support":"控制器支持"}},{"path":"/calculator/","terms":{"64-bit SteamID":"64 位 SteamID","Account ID (Dota 2 ID)":"账户 ID（Dota 2 ID）","CS2 friend code":"CS2 好友代码","FiveM's hex format":"FiveM 十六进制格式","Steam /user/ url":"Steam /user/ 链接","Steam invite url":"Steam 邀请链接","Steam profile url":"Steam 个人资料链接","Steam trade offer":"Steam 交易报价","Steam vanity id":"Steam 自定义 ID","Steam vanity url":"Steam 自定义链接","Your profile url or steamid":"你的个人资料链接或 SteamID","You cannot enter your login username or nickname.":"不能输入登录用户名或昵称。","Any SteamID format is accepted, enter anything you want and we will convert it on the fly for you.":"支持任意 SteamID 格式，输入后即可自动转换。","Account ID: A unique number for your account.":"账户 ID：你账户的唯一数字编号。","SteamID64: The full 64-bit format used by Steam's web APIs and profile URLs.":"SteamID64：Steam 网页 API 和个人资料链接使用的完整 64 位格式。","SteamID2: Legacy format like STEAM_0:1:1234, still used by older games and tools.":"SteamID2：旧式格式，例如 STEAM_0:1:1234，一些旧游戏和工具仍在使用。","SteamID3: Modern format like [U:1:1234], used in console commands.":"SteamID3：现代格式，例如 [U:1:1234]，常用于控制台命令。","Steam Hex: Hexadecimal format like steam:110000101234, used by FiveM and other servers.":"Steam 十六进制：例如 steam:110000101234，供 FiveM 和其他服务器使用。","We calculate your account value by looking up your games and using current Steam store prices. We support all 41 currencies without conversion.":"我们会查询你拥有的游戏并采用当前 Steam 商店价格来计算账户价值，支持 Steam 的全部 41 种货币，无需换算。","Lowest prices":"最低价格","shows historical minimums for each game — the least you could have paid.":"表示每款游戏的历史最低价，也就是理论上的最低购入成本。","Today's prices":"今日价格","shows current Steam store prices including any active discounts.":"表示当前 Steam 商店价格，包括正在生效的折扣。","Free-to-play games and demos are excluded from the value calculation. Playtime under 5 minutes counts as \"never played\" for the pile of shame calculation.":"免费游戏和试玩版不计入账户价值；在“吃灰库”统计中，游玩不足 5 分钟会被视为“从未玩过”。","This calculator shows your library value (current game prices), not your actual spending. To see exactly how much money you've spent, use":"此计算器显示的是游戏库按当前价格计算的价值，并非你的实际消费金额。要查看准确消费金额，请使用","This calculator shows your":"此计算器显示的是","library value (current game prices)":"游戏库价值（按当前游戏价格计算）","not your actual spending.":"而不是你的实际消费金额。","To see exactly how much money you've spent, use":"要查看准确消费金额，请使用","Steam's official spending page":"Steam 官方消费记录页面","— look for \"TotalSpend\".":"，并查看“TotalSpend”。","Your actual spending is usually lower than library value because of sales, bundles, and gifts. Third-party keys (Humble Bundle, Fanatical, etc.) don't appear in Steam's spending data at all. Spending can also be higher if you bought in-game items or market transactions.":"由于特卖、捆绑包和礼物的存在，实际消费通常低于游戏库价值。第三方平台密钥（如 Humble Bundle、Fanatical）不会计入 Steam 消费数据；如果购买过游戏内物品或进行过市场交易，实际消费也可能更高。","Enter any Steam profile URL, vanity URL, trade offer link, or existing SteamID above and we'll convert it instantly. We support SteamID64, SteamID2, SteamID3, Steam Hex (FiveM), CS2 friend codes, and Account IDs (Dota 2).":"在上方输入任意 Steam 个人资料链接、自定义链接、交易报价链接或现有 SteamID，即可立即转换。支持 SteamID64、SteamID2、SteamID3、Steam 十六进制格式（FiveM）、CS2 好友代码和账户 ID（Dota 2）。","Enter any Steam profile URL, vanity URL, trade offer link, or existing SteamID above and we'll convert it instantly. We":"在上方输入任意 Steam 个人资料链接、自定义链接、交易报价链接或现有 SteamID，即可立即转换。我们","support SteamID64, SteamID2, SteamID3, Steam Hex (FiveM), CS2 friend codes, and Account IDs (Dota 2).":"支持 SteamID64、SteamID2、SteamID3、Steam 十六进制格式（FiveM）、CS2 好友代码和账户 ID（Dota 2）。","A SteamID is a unique identifier for every Steam account. It comes in multiple formats, all representing the same account:":"SteamID 是每个 Steam 账户的唯一标识，存在多种格式，但都指向同一个账户：","Account ID:":"账户 ID：","A unique number for your account.":"你账户的唯一数字编号。","SteamID64:":"SteamID64：","The full 64-bit format used by Steam's web APIs and profile URLs.":"Steam 网页 API 和个人资料链接使用的完整 64 位格式。","SteamID2:":"SteamID2：","Legacy format like":"旧式格式，例如",", still used by older games and tools.":"，一些旧游戏和工具仍在使用。","SteamID3:":"SteamID3：","Modern format like":"现代格式，例如",", used in console commands.":"，常用于控制台命令。","Steam Hex:":"Steam 十六进制：","Hexadecimal format like":"十六进制格式，例如",", used by FiveM and other servers.":"，供 FiveM 和其他服务器使用。","Your \"pile of shame\" is the collection of games you own but have never played (less than 5 minutes). The calculator shows what percentage of your library you've actually played and breaks down the value of played vs unplayed games.":"“吃灰库”是指你拥有但从未游玩（不足 5 分钟）的游戏集合。计算器会显示实际玩过的游戏占比，并分别统计已玩和未玩游戏的价值。","The calculator shows your account age next to the Years of Service badge. Hover over it to see the exact date your account was created. Steam has been tracking account creation dates since 2003.":"计算器会在“服务年资”徽章旁显示账户年龄；悬停可查看准确注册日期。Steam 自 2003 年起记录账户创建日期。","Your Steam profile privacy settings control what we can see. To use the calculator, set your":"Steam 个人资料隐私设置决定了我们能读取哪些内容。要使用计算器，请将","profile and game details to Public":"个人资料和游戏详情设为公开","If you recently changed settings, wait up to an hour for changes to take effect due to caching.":"如果刚修改设置，受缓存影响，最多可能需要等待一小时才会生效。","Game counts may differ from your Steam library because free-to-play games, some DLCs, and removed games are counted differently.":"由于免费游戏、部分 DLC 和已下架游戏的统计方式不同，此处游戏数量可能与 Steam 游戏库不一致。","LATAM - U.S. Dollar":"拉丁美洲－美元","SASIA - U.S. Dollar":"南亚－美元","MENA - U.S. Dollar":"中东和北非－美元","What data does SteamDB store?":"SteamDB 会存储哪些数据？","Full privacy details":"完整隐私说明","ID conversions powered by SteamID.php":"ID 转换由 SteamID.php 提供","More details in our FAQ":"更多详情请见常见问题","our leaderboards":"我们的排行榜","View your profile.":"查看你的个人资料。","Awards":"奖项","Average price calculation only includes products that have a price":"平均价格仅统计标有价格的产品","Average price per hour":"每小时平均价格","click here to view all games":"点击此处查看全部游戏","Copy":"复制","Copy [b]BBCode[/b] (Forums)":"复制 [b]BBCode[/b]（论坛）","Copy **Markdown** (Discord)":"复制 **Markdown**（Discord）","Copy AccountID":"复制账户 ID","Copy CS2 Friend Code":"复制 CS2 好友代码","Copy plain text":"复制纯文本","Copy Short URL":"复制短链接","Copy Steam2 ID":"复制 SteamID2","Copy Steam3 Hex":"复制 Steam 十六进制 ID","Copy Steam3 ID":"复制 SteamID3","Copy SteamID":"复制 SteamID","Copy Vanity URL":"复制自定义链接","Filter their owned games":"筛选其拥有的游戏","Game Collector":"游戏收藏家","Hours on record":"记录的游戏时长","In Library":"已在库中","More privacy info here.":"更多隐私说明。","Name History":"昵称历史","Play now":"立即游玩","Post History":"动态历史","Price/Hour":"价格/小时","Prices of this user's products if they were bought today including discounts":"按今日价格（含折扣）购买该用户产品的价格","Profile customizations":"个人资料自定义内容","Rarest badges":"最稀有徽章","Recently completed badges":"最近完成的徽章","View all games":"查看全部游戏","View badges on Steam":"在 Steam 中查看徽章","View games on Steam":"在 Steam 中查看游戏","View in the points shop":"在点数商店中查看","View profile on Steam":"在 Steam 中查看个人资料","view their wishlist":"查看其愿望单","library value (current game prices), not your actual spending. To see exactly how much money you've spent, use":"游戏库价值（按当前游戏价格计算），并非你的实际消费金额。要查看准确消费金额，请使用","Calculator results are cached for up to one hour, then deleted.":"计算器结果最多缓存一小时，之后删除。","We only permanently store data for profiles that appear on":"我们仅永久存储出现在排行榜上的个人资料数据","Make your profile private to automatically remove your data.":"将个人资料设为私密即可自动移除你的数据。","Calculator results are cached for up to one hour, then deleted. We only permanently store data for profiles that appear on":"计算器结果最多缓存一小时，之后删除。我们仅永久存储出现在排行榜上的个人资料数据",". Make your profile private to automatically remove your data.":"。将个人资料设为私密即可自动移除你的数据。",". If you recently changed settings, wait up to an hour for changes to take effect due to caching.":"。如果刚修改设置，受缓存影响，最多可能需要等待一小时才会生效。","library value (current game prices), not your actual spending. To see exactly how much money you’ve spent, use":"游戏库价值（按当前游戏价格计算），并非你的实际消费金额。要查看准确消费金额，请使用","— look for “TotalSpend”.":"，并查看“TotalSpend”。","library value":"游戏库价值","(current game prices), not your actual spending. To see exactly how much money you’ve spent, use":"（按当前游戏价格计算），并非你的实际消费金额。要查看准确消费金额，请使用"}},{"path":"/calendar/","terms":{"Steam Release Calendar":"Steam 发行日历","For each calendar day the most followed game is shown.":"日历每天显示当天最受关注的游戏。","View all upcoming game releases here.":"在此查看所有即将发行的游戏。","View all recent releases here.":"在此查看所有最近发行的游戏。","Rolling":"滚动月份","Week":"周","View all upcoming game releases":"查看所有即将发行的游戏","View all recent releases":"查看所有最近发行的游戏","For each calendar day the most followed game with at least 500 followers on Steam is selected.":"每天会选出 Steam 上至少有 500 名关注者且最受关注的游戏。","Green indicates games with over 10000 followers.":"绿色表示关注者超过 10,000 人的游戏。","Adult games are hidden.":"成人游戏已隐藏。","Apps in":"位于","most wishlisted upcoming":"即将发行愿望单榜","top selling games":"热销游戏榜","lists are boosted.":"中的应用会提高显示优先级。","Click on the day number to view releases for that day, or the week number for that week.":"点击日期数字可查看当天发行内容，点击周数可查看该周内容。","Permanent link to the perpetually current month":"始终指向当前月份的永久链接","Automatically cycle games":"自动轮播游戏","← Prev":"← 上一个","Next →":"下一个 →","Open link":"打开链接","Close (Esc)":"关闭（Esc）","Fair use disclaimer":"合理使用声明","Privacy":"隐私"}},{"path":"/charts/","terms":{"Steam Charts by SteamDB":"SteamDB 提供的 Steam 排行榜","Table is filtered to games with enough players, click here to view all. (sign in required)":"此表仅显示达到玩家人数门槛的游戏，点击查看全部（需要登录）。","click here to view all.":"点击此处查看全部。","Most Played":"最多玩家","Most Wishlisted":"最多愿望单","Top":"排行","Rank":"排名","Change":"变化","Gainers":"上升","Losers":"下降","Steam Charts":"Steam 图表","by SteamDB":"（由 SteamDB 提供）","or":"或","Concurrent Steam Users":"Steam 在线用户数","Online":"在线","In-Game":"游戏中","View peak in a specific month:":"查看指定月份的峰值：","Get Steam charts in your Discord":"在 Discord 中获取 Steam 图表","Most played games":"最常玩的游戏","Compare":"比较","entries per page.":"条/页。","Hold Shift to sort by multiple columns.":"按住 Shift 可按多列排序。","Name":"名称","Current":"当前在线","24h Peak":"24 小时峰值","All-Time Peak":"历史峰值","Demo Available":"提供试玩版","AI Content Disclosed":"已披露 AI 生成内容","Roguelike":"类 Rogue","Roguelite":"轻度 Rogue","Incremental":"增量游戏","Puzzle Platformer":"解谜平台","Dialogue Heavy":"大量对话","Cozy":"温馨惬意","Wholesome":"治愈系","Shop Keeper":"商店经营","Dogs":"狗","Boomer Shooter":"复古射击","Vampires":"吸血鬼","Bullet Heaven":"弹幕天堂","Mouse Only":"仅鼠标","Animals":"动物","Assassins":"刺客","Job Simulator":"职业模拟","Football (Soccer)":"足球","Desktop Companion":"桌面伙伴","Dwarves":"矮人","Dice":"骰子","Extraction Shooter":"撤离射击","Organizing":"整理","Decorating":"装饰","Jump Scare":"突发惊吓","Cleaning":"清洁","Football (American)":"美式橄榄球","Wuxia":"武侠","Billiards":"台球","Xianxia":"仙侠","Elves":"精灵","Mahjong":"麻将","Espionage":"谍报","Poker":"扑克","Falling Blocks":"方块消除","Cult":"邪教","Birds":"鸟","Samurai":"武士","Foxes":"狐狸","Language Learning":"语言学习","Musou":"无双","Hobby Sim":"爱好模拟","Capybaras":"水豚","Wolves":"狼","Cricket":"板球","Volleyball":"排球","Zoo":"动物园","Rugby":"橄榄球","Snooker":"斯诺克","New all-time peaks":"新历史峰值","Mods (require HL2)":"模组（需要 HL2）","Mods (require HL1)":"模组（需要 HL1）","Mods":"模组","Game demo":"游戏试玩版","HDR rendering":"HDR 渲染","Full Controller Support":"完全支持控制器","DualShock Controllers (USB Only)":"DualShock 控制器（仅 USB）","DualShock Controllers":"DualShock 控制器","DualSense Controllers (USB Only)":"DualSense 控制器（仅 USB）","DualSense Controllers":"DualSense 控制器","Steam Input API Supported":"支持 Steam Input API","Gamepad Preferred":"推荐使用游戏手柄","HDR Supported":"支持 HDR","entries per page":"条/页"}},{"path":"/freepackages/","terms":{"Andorra":"安道尔","United Arab Emirates":"阿拉伯联合酋长国","Afghanistan":"阿富汗","Antigua and Barbuda":"安提瓜和巴布达","Anguilla":"安圭拉","Albania":"阿尔巴尼亚","Armenia":"亚美尼亚","Angola":"安哥拉","Antarctica":"南极洲","Argentina":"阿根廷","American Samoa":"美属萨摩亚","Austria":"奥地利","Australia":"澳大利亚","Aruba":"阿鲁巴","Aland Islands":"奥兰群岛","Azerbaijan":"阿塞拜疆","Bosnia and Herzegovina":"波斯尼亚和黑塞哥维那","Barbados":"巴巴多斯","Bangladesh":"孟加拉国","Belgium":"比利时","Burkina Faso":"布基纳法索","Bulgaria":"保加利亚","Bahrain":"巴林","Burundi":"布隆迪","Benin":"贝宁","Saint Barthélemy":"圣巴泰勒米","Bermuda":"百慕大","Brunei Darussalam":"文莱","Bolivia":"玻利维亚","Bonaire/Sint Eustatius/Saba":"荷属加勒比区","Brazil":"巴西","Bahamas":"巴哈马","Bhutan":"不丹","Bouvet Island":"布韦岛","Botswana":"博茨瓦纳","Belarus":"白俄罗斯","Belize":"伯利兹","Canada":"加拿大","Cocos (Keeling) Islands":"科科斯（基林）群岛","Democratic Republic of the Congo":"刚果（金）","Central African Republic":"中非共和国","Congo":"刚果（布）","Switzerland":"瑞士","Côte d'Ivoire":"科特迪瓦","Cook Islands":"库克群岛","Chile":"智利","Cameroon":"喀麦隆","China":"中国","Colombia":"哥伦比亚","Costa Rica":"哥斯达黎加","Cuba":"古巴","Cabo Verde":"佛得角","Curaçao":"库拉索","Christmas Island":"圣诞岛","Cyprus":"塞浦路斯","Czech Republic":"捷克","Germany":"德国","Djibouti":"吉布提","Denmark":"丹麦","Dominica":"多米尼克","Dominican Republic":"多米尼加共和国","Algeria":"阿尔及利亚","Ecuador":"厄瓜多尔","Estonia":"爱沙尼亚","Egypt":"埃及","Western Sahara":"西撒哈拉","Eritrea":"厄立特里亚","Spain":"西班牙","Ethiopia":"埃塞俄比亚","Finland":"芬兰","Fiji":"斐济","Falkland Islands (Malvinas)":"福克兰群岛","Federated States of Micronesia":"密克罗尼西亚","Faroe Islands":"法罗群岛","France":"法国","Gabon":"加蓬","Great Britain":"英国","Grenada":"格林纳达","Georgia":"格鲁吉亚","French Guiana":"法属圭亚那","Guernsey":"根西岛","Ghana":"加纳","Gibraltar":"直布罗陀","Greenland":"格陵兰","Gambia":"冈比亚","Guinea":"几内亚","Guadeloupe":"瓜德罗普","Equatorial Guinea":"赤道几内亚","Greece":"希腊","South Georgia and the South Sandwich Islands":"南乔治亚和南桑威奇群岛","Guatemala":"危地马拉","Guam":"关岛","Guinea-Bissau":"几内亚比绍","Guyana":"圭亚那","Hong Kong":"中国香港特别行政区","Heard and Mc Donald Islands":"赫德岛和麦克唐纳群岛","Honduras":"洪都拉斯","Croatia":"克罗地亚","Haiti":"海地","Hungary":"匈牙利","Indonesia":"印度尼西亚","Ireland":"爱尔兰","Israel":"以色列","Isle of Man":"马恩岛","India":"印度","British Indian Ocean Territory":"英属印度洋领地","Iraq":"伊拉克","Iran":"伊朗","Iceland":"冰岛","Italy":"意大利","Jersey":"泽西岛","Jamaica":"牙买加","Jordan":"约旦","Japan":"日本","Kenya":"肯尼亚","Kyrgyzstan":"吉尔吉斯斯坦","Cambodia":"柬埔寨","Kiribati":"基里巴斯","Comoros":"科摩罗","Saint Kitts and Nevis":"圣基茨和尼维斯","North Korea":"朝鲜","South Korea":"韩国","Kuwait":"科威特","Cayman Islands":"开曼群岛","Kazakhstan":"哈萨克斯坦","Laos":"老挝","Lebanon":"黎巴嫩","Saint Lucia":"圣卢西亚","Liechtenstein":"列支敦士登","Sri Lanka":"斯里兰卡","Liberia":"利比里亚","Lesotho":"莱索托","Lithuania":"立陶宛","Luxembourg":"卢森堡","Latvia":"拉脱维亚","Libya":"利比亚","Morocco":"摩洛哥","Monaco":"摩纳哥","Moldova":"摩尔多瓦","Montenegro":"黑山","Saint Martin":"法属圣马丁","Madagascar":"马达加斯加","Marshall Islands":"马绍尔群岛","North Macedonia":"北马其顿","Mali":"马里","Myanmar":"缅甸","Mongolia":"蒙古","Macau":"中国澳门特别行政区","Northern Mariana Islands":"北马里亚纳群岛","Martinique":"马提尼克","Mauritania":"毛里塔尼亚","Montserrat":"蒙特塞拉特","Malta":"马耳他","Mauritius":"毛里求斯","Maldives":"马尔代夫","Malawi":"马拉维","Mexico":"墨西哥","Malaysia":"马来西亚","Mozambique":"莫桑比克","Namibia":"纳米比亚","New Caledonia":"新喀里多尼亚","Niger":"尼日尔","Norfolk Island":"诺福克岛","Nigeria":"尼日利亚","Nicaragua":"尼加拉瓜","Netherlands":"荷兰","Norway":"挪威","Nepal":"尼泊尔","Nauru":"瑙鲁","Niue":"纽埃","New Zealand":"新西兰","Oman":"阿曼","Panama":"巴拿马","Peru":"秘鲁","French Polynesia":"法属波利尼西亚","Papua New Guinea":"巴布亚新几内亚","Philippines":"菲律宾","Pakistan":"巴基斯坦","Poland":"波兰","Saint Pierre and Miquelon":"圣皮埃尔和密克隆群岛","Pitcairn":"皮特凯恩群岛","Puerto Rico":"波多黎各","State of Palestine":"巴勒斯坦领土","Portugal":"葡萄牙","Palau":"帕劳","Paraguay":"巴拉圭","Qatar":"卡塔尔","Réunion":"留尼汪","Romania":"罗马尼亚","Serbia":"塞尔维亚","Russian Federation":"俄罗斯","Rwanda":"卢旺达","Saudi Arabia":"沙特阿拉伯","Solomon Islands":"所罗门群岛","Seychelles":"塞舌尔","Sudan":"苏丹","Sweden":"瑞典","Singapore":"新加坡","Saint Helena":"圣赫勒拿","Slovenia":"斯洛文尼亚","Svalbard and Jan Mayen":"斯瓦尔巴和扬马延","Slovakia":"斯洛伐克","Sierra Leone":"塞拉利昂","San Marino":"圣马力诺","Senegal":"塞内加尔","Somalia":"索马里","Suriname":"苏里南","South Sudan":"南苏丹","Sao Tome and Principe":"圣多美和普林西比","El Salvador":"萨尔瓦多","Sint Maarten (Dutch part)":"荷属圣马丁","Syria":"叙利亚","Eswatini":"斯威士兰","Turks and Caicos Islands":"特克斯和凯科斯群岛","Chad":"乍得","French Southern Territories":"法属南部领地","Togo":"多哥","Thailand":"泰国","Tajikistan":"塔吉克斯坦","Tokelau":"托克劳","Timor-Leste":"东帝汶","Turkmenistan":"土库曼斯坦","Tunisia":"突尼斯","Tonga":"汤加","Turkey":"土耳其","Trinidad and Tobago":"特立尼达和多巴哥","Tuvalu":"图瓦卢","Taiwan":"台湾","Tanzania":"坦桑尼亚","Ukraine":"乌克兰","Uganda":"乌干达","United States Minor Outlying Islands":"美国本土外小岛屿","United States":"美国","Uruguay":"乌拉圭","Uzbekistan":"乌兹别克斯坦","Holy See (Vatican City State)":"梵蒂冈","Saint Vincent and the Grenadines":"圣文森特和格林纳丁斯","Venezuela":"委内瑞拉","British Virgin Islands":"英属维尔京群岛","U.S. Virgin Islands":"美属维尔京群岛","Viet Nam":"越南","Vanuatu":"瓦努阿图","Wallis and Futuna":"瓦利斯和富图纳","Samoa":"萨摩亚","Kosovo":"科索沃","Yemen":"也门","Mayotte":"马约特","South Africa":"南非","Zambia":"赞比亚","Zimbabwe":"津巴布韦","European Union":"欧盟","United Kingdom":"英国","Steam China":"Steam 中国","Content for your games":"你的游戏内容","All without demos":"全部（不含试玩版）","Demos":"试玩版","Others":"其他","Activate":"激活","packages":"个 SUB","Clear packages":"清除 SUB","You have no ignored packages":"你没有忽略任何 SUB","Clear extension userdata cache":"清除扩展用户数据缓存","Ignore all currently visible packages":"忽略当前显示的全部 SUB"}},{"path":"/","terms":{"Players":"玩家人数"}},{"path":"/sales/","terms":{"Hide in family":"隐藏家庭库游戏","Hide owned":"隐藏已拥有的游戏","Show only in family":"仅显示家庭库游戏","Show only owned":"仅显示已拥有的游戏","In Wishlist":"已加入愿望单","Discount percentage":"折扣百分比","Price to":"最高价格","Search powered by Algolia":"搜索由 Algolia 提供支持","Remove '≥ 50% discount' filter":"移除“折扣 ≥ 50%”筛选条件","Remove '≥ 500 reviews' filter":"移除“评测数 ≥ 500”筛选条件","Sales":"特卖","Ends in":"结束于","Limited Offer":"限时优惠","Deals":"优惠","On Sale":"促销中","Default":"默认","From":"从","Preset…":"预设…","Updated":"已更新","Expand filters Close filters":"展开筛选器 关闭筛选器","Filter by minimum and maximum amount of user reviews on Steam":"按 Steam 用户评测数量的最小值和最大值筛选","Filter by minimum and maximum price in selected currency":"按所选货币的最低和最高价格筛选","Game icon explanation":"游戏图标说明","Hide followed":"隐藏已关注","Hide ignored":"隐藏已忽略","Hide watched":"隐藏已关注列表项目","Hide wishlisted":"隐藏愿望单游戏","Last time depots section was updated (any branch)":"Depot 区域上次更新的时间（任意分支）","Match any":"匹配任意条件","Maximum price":"最高价格","Maximum reviews":"最多评测数","Minimum price":"最低价格","Minimum reviews":"最少评测数","Next 30 days":"未来 30 天","Previous Releases":"过往发行","Remove 'Your owned games' filter":"移除“你拥有的游戏”筛选器","Show only ignored":"仅显示已忽略项","Show only rare deals":"仅显示罕见优惠","Show only watched":"仅显示已关注列表项目","Top Rated Games":"好评游戏榜","Trending by Followers":"按关注者趋势","Upcoming only":"仅显示即将发行","Upcoming Releases":"即将发行","Your Owned Games":"你拥有的游戏"}},{"path":"/sub/","terms":{"Includes":"包含","Entitlements":"权益","Purchase":"购买","Retail":"零售"}},{"path":"/tags/","terms":{"Games":"游戏","Software":"软件","Anime":"动漫","Action":"动作","Adventure":"冒险","RPG":"角色扮演","Strategy":"策略","Simulation":"模拟元素","Sports":"体育","Racing":"竞速","Horror":"恐怖","Puzzle":"解谜","Casual":"休闲","Indie":"独立","FPS":"第一人称射击","All Steam Game Tags":"全部 Steam 游戏标签","Sort tags by time":"按出现时间排序标签","Categories":"分类","Themes & Moods":"主题与氛围","Top-Level Genres":"一级类型","Visuals & Viewpoint":"视觉与视角","Features":"游戏特性","Genres":"游戏类型","Sub-Genres":"细分类型","Video Genres":"视频类型","Miscellaneous":"其他","Players":"玩家模式","Story":"故事","Actions & Activities":"动作与活动","Scary":"恐怖元素","Level Design":"关卡设计","Science Fiction":"科幻","Challenge":"挑战性","Time":"时间元素","Adult Content":"成人内容","Role-Playing Genres":"角色扮演类型","Humor":"幽默","Card & Board Genres":"卡牌与桌游类型","Character":"角色","Software Genres":"软件类型","Controls":"操作方式","Violence":"暴力元素","Audio":"音频","Customization":"自定义","Military":"军事","Fighting":"格斗","Mods":"模组","Combat Sports":"格斗运动","Ball Sports":"球类运动","Team Sports":"团队运动","Uncategorized":"未分类","Winter Sports":"冬季运动","Hardware":"硬件"}},{"path":"/user/","terms":{"Owned":"已拥有","Wishlisted":"已加入愿望单","Playtime":"游戏时间","Recently Played":"最近游玩","Total Games":"游戏总数","Achievement Progress":"成就进度","Account":"账户","Badges leaderboard":"徽章排行榜","Blog":"博客","Browser extension":"浏览器扩展","Bundles":"捆绑包","Calculator":"计算器","Calendar":"日历","Change history":"变更历史","Charts":"在线人数榜","Close":"关闭","Close (Esc)":"关闭（Esc）","click here":"点击此处","Click here to disconnect":"点击此处断开连接","Consider donating to get a donator badge!":"考虑捐赠以获得捐赠者徽章！","Daily active users":"每日活跃用户","Developers":"开发商","Discord Bot":"Discord 机器人","Donate & contribute":"捐赠与贡献","Engines & technologies":"游戏引擎与所用技术","Fair use disclaimer":"合理使用声明","FAQ & help":"常见问题与帮助","Free packages":"免费 SUB","Free promotions":"免费促销","Game releases by year":"各年份的游戏发行情况","Game tags":"游戏标签","Global top sellers":"全球热销榜","Instant search":"即时搜索","IP Address":"IP 地址","Last Use":"最后使用时间","Link Discord Account":"关联 Discord 账户","Menu":"菜单","Most followed games":"最多关注游戏","Most wishlisted games":"被加入愿望单最多的游戏","No active sponsorship found.":"未找到有效的赞助。","Next →":"下一个 →","Open link":"打开链接","Open search":"打开搜索","Options":"选项","Patch notes":"补丁说明","Patches":"补丁","Price changes":"价格变动","Privacy":"隐私","Publishers":"发行商","Perform search":"执行搜索","Release calendar":"发行日历","Reveal IP addresses":"显示 IP 地址","Sales":"特卖","Sales & Deals":"特卖与优惠","Search powered by Algolia":"搜索由 Algolia 提供支持","Search":"搜索","Search…":"搜索…","Skip to content":"跳到正文","Your page":"个人主页","Your calculator":"账户价值","Your games":"你的游戏","Your Games":"你的游戏","Your Wishlist":"你的愿望单","Your Watchlist":"你的关注列表","Watch list":"关注列表","Watching":"关注列表","Watch":"加入关注列表","Unwatch":"移出关注列表","Settings":"设置","sign out":"退出登录","Sign out":"退出登录","Steam curator":"Steam 鉴赏家","Steam data for everyone since 2012 Support us by donating or becoming a sponsor":"自 2012 年起为所有人提供 Steam 数据——欢迎通过捐赠或赞助支持我们","Steam group":"Steam 组","Steam Group":"Steam 组","Steam Status":"Steam 状态","Steam Web API":"Steam Web API","Support us":"支持我们","Sync Now":"立即同步","Tags":"标签","Toggle menu":"切换菜单","Top rated games":"好评游戏榜","Unlink my account":"解除账户关联","Upcoming releases":"即将发行","User menu":"用户菜单","Weekly top sellers":"每周热销榜","When is next sale?":"下次特卖是什么时候？","Wishlist activity":"愿望单趋势","X (Twitter)":"X（Twitter）","← Prev":"← 上一个","You have 0 items on your watched list.":"你的关注列表中没有项目。","Your Profile":"你的个人资料","Extension is installed and working":"扩展已安装并正常工作","Discord Connect":"连接 Discord","GitHub Connect":"连接 GitHub","Your account is not linked to our Discord guild. This is required to chat in our server.":"你的账户尚未关联我们的 Discord 服务器；关联后才能在服务器中聊天。","Linked to GitHub ID":"已关联 GitHub ID","Active Sessions":"活动会话","This is a list of devices that have signed into your account.":"以下是曾登录你账户的设备列表。","Current session":"当前会话","Permissions":"权限","You have no special permissions.":"你没有特殊权限。","Audit Log":"审计日志","This is an audit log of important events involving your account. Old logs are periodically deleted.":"这里记录与你账户有关的重要事件；旧记录会定期删除。","why: Inactivity":"原因：长期未活动","Your data on SteamDB":"你在 SteamDB 上的数据","If you want to export all the data we have on you in JSON format,":"如果你想以 JSON 格式导出我们保存的全部个人数据，","You can delete your account on the":"你可以在","page.":"页面删除账户。","Steam data for everyone since 2012":"自 2012 年起为所有人提供 Steam 数据","Support us by donating or becoming a sponsor":"欢迎通过捐赠或赞助支持我们","Your privacy":"你的隐私","Owned Games":"已拥有的游戏","Latest updated products you own":"你拥有的最近更新产品"}},{"path":"/watching/","terms":{"Collection":"收藏夹","Delete":"删除","Filter on sales page":"在特卖页面筛选","Import now":"立即导入","Import Steam wishlist":"导入 Steam 愿望单","Public Update":"公开更新","Save":"保存","View all your games sorted by last update here":"在此查看按最后更新时间排序的全部游戏","Watchlist":"关注列表"}}]};
        const SITE_ZH_KEY = 'sfp-site-zh';
        let siteZh = true;
        try { siteZh = localStorage.getItem(SITE_ZH_KEY) !== '0'; } catch (e) {}

        const MAX_TEXT = 1500;
        const ATTRS = ['placeholder', 'aria-label', 'title', 'value'];

        // 跳过列表含 .package：免费包页 5 万个包行整棵子树剪枝，是消除切换卡顿的关键。
        // 自建排序栏与预览面板由下方专用双语模块精确维护，不走通用词典。
        const SKIP_SELECTOR = [
            'script', 'style', 'noscript', 'pre', 'code', 'kbd', 'samp', 'canvas',
            'video', 'audio', 'textarea', '[contenteditable="true"]', '[contenteditable=""]',
            '[contenteditable="plaintext-only"]', '[translate="no"]', '.notranslate',
            '.app-name', '.apphub_AppName', '.steamdb-badge', '.username', '.user-content', '[data-user-content]',
            '.game_description_snippet', '.sysreq_contents', '.package',
            '.price-line', '#js-currency-selector', '#js-currency-comparer', '.sfp-gift', '.sfp-cny', '#sfp-zh-toggle',
            '#sfp-pv', '#sfd-fp-sort-toolbar', '#sfp-lang-wrap', '[data-sfp-i18n-ui]',
        ].join(',');
        const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'PRE', 'CODE', 'KBD', 'SAMP', 'CANVAS', 'VIDEO', 'AUDIO', 'TEXTAREA']);
        const APP_LINK_HREF = /^(?:\/(?:app|sub|depot|bundle)\/[^/?#]+\/?$|https?:\/\/(?:www\.)?steamdb\.info\/(?:app|sub)\/[^/?#]+\/?$)/;

        const normalize = (text) => String(text || '')
            .replace(/[\u2010\u2011]/g, '-')
            .replace(/\s+/g, ' ')
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201c\u201d]/g, '"')
            .trim();

        const EMOJI_PREFIX = /^((?:\p{Extended_Pictographic}|\uFE0F|\u200D|\u20E3|\s)+)(.+)$/u;
        const LEAD_DECO = /^([←‹«→\s]+)([\s\S]+)$/;
        const TAIL_DECO = /^([\s\S]+?)(\s*[→›»×•·]+)$/;
        const BRANDS = new Set(['Steam', 'SteamDB', 'SteamDB.info', 'Discord', 'macOS', 'Linux', 'Windows', 'iOS', 'Android', 'Steam Deck', 'CD', 'PCGW', 'IGDB', 'AppID', 'AppId']);

        const MONTHS = {
            january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
            jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
        };
        const MONTH_RE = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/i;

        function translateDate(bare) {
            let m;
            if (/^(\d{1,2})(st|nd|rd|th)$/.test(bare)) {
                m = bare.match(/^(\d{1,2})(st|nd|rd|th)$/);
                return m[1] + '日';
            }
            if (!MONTH_RE.test(bare)) return null;
            // 23 December 2026 – 20:21:11 UTC
            m = bare.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{4})([\s\S]*)$/i);
            if (m) {
                const mon = MONTHS[m[2].toLowerCase()];
                if (mon) return m[3] + '年' + mon + '月' + parseInt(m[1], 10) + '日' + m[4];
            }
            // 4th January, 2027 / January 4, 2027
            m = bare.match(/^(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})([\s\S]*)$/i);
            if (m && m[1]) {
                const mon = MONTHS[m[2].toLowerCase()];
                if (mon) return m[4] + '年' + mon + '月' + parseInt(m[1], 10) + '日' + m[5];
            }
            m = bare.match(/^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{1,2})(?:st|nd|rd|th)?,\s+(\d{4})([\s\S]*)$/i);
            if (m) {
                const mon = MONTHS[m[1].toLowerCase()];
                if (mon) return m[3] + '年' + mon + '月' + parseInt(m[2], 10) + '日' + m[4];
            }
            // Nov '26
            m = bare.match(/^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+'(\d{2})$/i);
            if (m) {
                const mon = MONTHS[m[1].toLowerCase()];
                if (mon) return '20' + m[2] + '年' + mon + '月';
            }
            // December 2026 / Dec 2026
            m = bare.match(/^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{4})$/i);
            if (m) {
                const mon = MONTHS[m[1].toLowerCase()];
                if (mon) return m[2] + '年' + mon + '月';
            }
            // Releases in December 2026 without a specific day
            m = bare.match(/^Releases in (.+) without a specific day$/i);
            if (m) {
                const innerDate = translateDate(m[1]);
                if (innerDate) return '在 ' + innerDate + ' 发行（未指定具体日期）';
            }
            // 24 Dec 图表刻度
            m = bare.match(/^(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/i);
            if (m) {
                const mon = MONTHS[m[2].toLowerCase()];
                if (mon) return mon + '月' + parseInt(m[1], 10) + '日';
            }
            return null;
        }

        const normObj = (obj) => {
            const m = new Map();
            for (const [k, v] of Object.entries(obj || {})) {
                if (typeof v === 'string' && v.trim()) m.set(normalize(k), v);
            }
            return m;
        };

        const globalMap = normObj(SDB_DICT.global);
        const attrsMap = normObj(SDB_DICT.attrs);
        // 为正则提取字面锚点：非匹配文本先 includes 预筛，避免每条字符串跑几十次正则
        const regexRules = (SDB_DICT.regex || [])
            .filter(r => r && typeof r.source === 'string' && typeof r.target === 'string')
            .map(r => {
                try {
                    // 去掉字符类/转义序列后提取最长英文词组作为快速预筛锚点
                    const cleaned = r.source.replace(/\[[^\]]*\]/g, '').replace(/\\[dwsSbB]/g, ' ').replace(/\\(.)/g, '$1').replace(/[()^$?+*{}|\.]/g, ' ');
                    const parts = cleaned.split(/[^A-Za-z]+/).filter(s => s.length >= 3).sort((a, b) => b.length - a.length);
                    return { re: new RegExp(r.source), target: r.target, anchor: (parts[0] || '').toLowerCase() };
                } catch (e) { return null; }
            })
            .filter(Boolean);

        const contexts = (SDB_DICT.contexts || []).map(r => ({
            path: r.path || null,
            selector: r.selector,
            attribute: r.attribute || null,
            terms: normObj(r.terms),
        }));
        const pageEntries = (SDB_DICT.pages || [])
            .filter(p => p && typeof p.path === 'string')
            .map(p => ({ path: p.path, terms: normObj(p.terms) }))
            .sort((a, b) => b.path.length - a.path.length);

        let pageMap = new Map();
        let pagePathname = '';
        let activeContexts = [];
        let detailPage = false;
        const lookupCache = new Map();

        function refreshPageIndex() {
            if (pagePathname === location.pathname) return;
            pagePathname = location.pathname;
            pageMap = new Map();
            const sortedPages = [...pageEntries].sort((a, b) => b.path.length - a.path.length);
            for (const p of sortedPages) {
                if (location.pathname.startsWith(p.path)) { pageMap = p.terms; break; }
            }
            activeContexts = contexts.filter(r => !r.path || location.pathname.startsWith(r.path));
            detailPage = /^\/(app|sub|bundle|depot)(\/|$)/.test(location.pathname);
            lookupCache.clear();
        }
        refreshPageIndex();

        function isSkippedSelf(el, inTabnav, inChart) {
            if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
            if (SKIP_TAGS.has(el.tagName)) return true;
            if (el.tagName === 'SVG') return !inChart;
            if (el.tagName === 'H1' && detailPage) return true;
            if (el.tagName === 'A' && !inTabnav) {
                const href = el.getAttribute('href') || '';
                if (APP_LINK_HREF.test(href) || /steamcommunity\.com\/(profiles|id)\//.test(href)) {
                    // 富内容卡片链接（内部含标题/段落/容器）不能整棵跳过，只跳过纯文本游戏/资料名链接
                    if (!el.querySelector('h1,h2,h3,h4,h5,p,div,ul,table')) return true;
                }
            }
            if (el.classList && el.classList.contains('tabnav-tab')) {
                if (el.hasAttribute('aria-hidden') && el.getAttribute('aria-hidden') === 'true') return true;
            }
            return el.matches(SKIP_SELECTOR);
        }

        function pickTerm(bare, map) {
            if (!map) return null;
            if (map.has(bare)) return map.get(bare);
            const deco = bare.match(EMOJI_PREFIX);
            if (deco && map.has(deco[2])) return deco[1] + map.get(deco[2]);
            return null;
        }

        function lookupContext(bare, el, attribute = null) {
            if (!el) return null;
            for (const rule of activeContexts) {
                if (rule.attribute !== attribute) continue;
                try {
                    if (el.closest(rule.selector)) {
                        const hit = pickTerm(bare, rule.terms);
                        if (hit !== null) return hit;
                    }
                } catch (e) {}
            }
            return null;
        }

        function lookupCore(bare) {
            if (lookupCache.has(bare)) return lookupCache.get(bare);
            if (lookupCache.size > 12000) lookupCache.clear();
            refreshPageIndex();
            let out = pickTerm(bare, pageMap) || pickTerm(bare, globalMap) || null;
            if (!out) out = translateDate(bare);
            if (!out) {
                const low = bare.toLowerCase();
                for (const r of regexRules) {
                    if (r.anchor && !low.includes(r.anchor)) continue;
                    if (r.re.test(bare)) { out = bare.replace(r.re, r.target); break; }
                }
            }
            lookupCache.set(bare, out);
            return out;
        }

        const US_MONTH_MAP = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
        function replaceUsDates(str) {
            if (!/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(str)) return str;
            return str.replace(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?,\s*(\d{4})\b/g, (all, mon, d, y) => {
                const m = US_MONTH_MAP[mon.slice(0, 3).toLowerCase()];
                return m ? `${y}年${m}月${parseInt(d, 10)}日` : all;
            });
        }

        const TITLE_ZH = {
            'Donate to SteamDB': '捐助 SteamDB',
            'Contribute Steam keys to SteamDB': '为 SteamDB 贡献 Steam 密钥',
            'Token Dumper': 'Token 提取工具',
            'Free Packages': '免费包',
            'All Steam Game Tags': '全部 Steam 游戏标签',
            'Steam Release Calendar': 'Steam 发行日历',
        };
        let origDocTitle = document.title;
        let docTitleZhVal = null;
        function applyDocTitle() {
            try {
                if (siteZh) {
                    if (docTitleZhVal && document.title !== docTitleZhVal) origDocTitle = document.title;
                    const m = document.title.match(/^(.*?)\s*·\s*SteamDB\s*$/);
                    const base = m ? m[1] : document.title;
                    const mapped = TITLE_ZH[base] || (m ? lookupCore(base) : null);
                    if (mapped) {
                        const next = m ? mapped + ' · SteamDB' : mapped;
                        if (document.title !== next) { origDocTitle = document.title; document.title = next; docTitleZhVal = next; }
                    }
                } else if (docTitleZhVal) {
                    if (document.title === docTitleZhVal) document.title = origDocTitle;
                    docTitleZhVal = null;
                }
            } catch (e) {}
        }

        function replaceInlineDates(str) {
            if (!/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(str)) return str;
            return str.replace(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{4})\b/gi, (all, d, mon, y) => {
                const m = MONTHS[mon.toLowerCase()];
                return m ? `${y}年${m}月${parseInt(d, 10)}日` : all;
            });
        }

        function lookupText(raw, el) {
            const bare = normalize(raw);
            if (!bare || BRANDS.has(bare)) return null;
            refreshPageIndex();
            const ctx = lookupContext(bare, el, null);
            if (ctx !== null) return ctx;

            // 参数化模板规则（区域码后缀 / 促销截止 / 更新时间 / 周导航 / 筛选日期范围 / 免费包地区栏）
            let pm;
            if ((pm = bare.match(/^(Price history)\s*(\([A-Za-z0-9]{2,5}\))$/))) {
                const inner = lookupCore(pm[1]);
                if (inner) return inner + ' ' + pm[2];
            }
            if ((pm = bare.match(/^(.+?),\s*ends\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})(.*)$/))) {
                const labelZh = lookupCore(pm[1]) || pm[1];
                const dZh = translateDate(pm[2]);
                if (dZh) return labelZh + '，截止至 ' + dZh + (pm[3] || '');
            }
            if ((pm = bare.match(/^Updated\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})(\s*·\s*)?$/i))) {
                const dZh = translateDate(pm[1]);
                if (dZh) return '更新于 ' + dZh + (pm[2] ? ' · ' : '');
            }
            if ((pm = bare.match(/^Week\s+(\d+),\s*(\d{4})$/i))) return pm[2] + ' 年第 ' + pm[1] + ' 周';
            if ((pm = bare.match(/^Week\s+(\d+)$/i))) return '第 ' + pm[1] + ' 周';
            if ((pm = bare.match(/^View\s+(\d{4})$/i))) return '查看 ' + pm[1] + ' 年';
            if ((pm = bare.match(/^Upcoming releases on Steam for the next (\d+) days$/i))) return '未来 ' + pm[1] + ' 天 Steam 即将发行的游戏';
            if ((pm = bare.match(/^([\d,]+)\s+packages that can not be activated in$/i))) return pm[1] + ' 个礼包无法激活（地区：';
            if (bare.startsWith('Filters:')) {
                return '筛选条件：' + replaceInlineDates(bare.slice(8)).replace(/,\s*(?=[≤≥])/g, '，');
            }
            const gm = bare.match(/^([≥≤])\s*(.+)$/);
            if (gm) {
                const inner = lookupText(gm[2], el);
                if (inner) return gm[1] + ' ' + inner;
            }

            // 尾冒号（Release Date:）
            if (bare.endsWith(':')) {
                const inner = lookupText(bare.slice(0, -1), el);
                if (inner) return inner + '：';
            }
            // 箭头/装饰符号包裹（← Prev / Next → / Package » / Close ×）
            let dm = bare.match(LEAD_DECO);
            if (dm) {
                const inner = lookupText(dm[2], el);
                if (inner) return dm[1] + inner;
            }
            dm = bare.match(TAIL_DECO);
            if (dm) {
                const inner = lookupText(dm[1], el);
                if (inner) return inner + dm[2];
            }
            const direct = lookupCore(bare);
            if (direct) return direct;
            // 括号包裹相对时间 "(8 days ago)"
            if (bare.startsWith('(') && bare.endsWith(')') && bare.length < 120) {
                const inner = lookupCore(bare.slice(1, -1).trim());
                if (inner) return '（' + inner + '）';
            }
            // 行内标签拆句留下的首尾标点兜底（如 ". Some keys"、"role."、"to receive..."）
            if (/^[.,!?:]\s+\S/.test(bare)) {
                const inner = lookupText(bare.slice(2), el);
                if (inner) return ({ '.': '。', ',': '，', '!': '！', ':': '：', '?': '？' }[bare[0]]) + inner;
            }
            if (bare.length > 4 && /[.,!]$/.test(bare)) {
                const inner = lookupCore(bare.slice(0, -1)) || lookupText(bare.slice(0, -1), el);
                if (inner) return inner + ({ '.': '。', ',': '，', '!': '！' }[bare.slice(-1)]);
            }
            // 同一文本节点含多个完整英文句子（如页脚两句合并）逐句翻译
            if (bare.includes('. ')) {
                const parts = bare.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
                if (parts.length > 1) {
                    const zhParts = parts.map(p => lookupCore(p) || lookupText(p, el));
                    if (zhParts.every(Boolean)) return zhParts.join(' ');
                }
            }
            // 句内嵌美式日期（如 "Jan 19, 2027 开始："）
            const dated = replaceUsDates(bare);
            if (dated !== bare) return dated;
            return null;
        }

        function lookupAttr(raw, el, name) {
            const bare = normalize(raw);
            if (!bare || BRANDS.has(bare)) return null;
            const ctx = lookupContext(bare, el, name);
            if (ctx !== null) return ctx;
            const direct = pickTerm(bare, attrsMap);
            if (direct) return direct;
            return lookupText(raw, el);
        }

        /* ---- 可逆记录 ---- */
        let textRecords = new Map();        // Text -> { original, output }
        let groupRecords = new Set();
        let groupNodes = new WeakSet();
        let attrRecords = new Map();
        let origHtmlLang = document.documentElement.getAttribute('lang') || 'en';
        let applying = false;

        function setNodeVal(node, val) { if (node.nodeValue !== val) node.nodeValue = val; }
        function setAttrSafe(el, name, val) { if (el.getAttribute(name) !== val) el.setAttribute(name, val); }

        function nodeEl(n) {
            if (n.parentElement) return n.parentElement;
            const rn = n.getRootNode && n.getRootNode();
            return (rn && rn.host) || null;
        }

        function translateTextNode(n) {
            if (groupNodes.has(n)) return true;
            const el = nodeEl(n);
            if (!el) return true;
            const cur = n.nodeValue;
            const rec = textRecords.get(n);
            if (rec && cur !== rec.output) textRecords.delete(n);
            const raw = rec ? rec.original : cur;
            if (!raw || raw.length > MAX_TEXT || !/[A-Za-z]/.test(raw)) return true;

            const zh = lookupText(raw, el);
            if (zh && zh !== normalize(raw)) {
                const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
                let lead = m[1], tail = m[3];
                if (/^[，。！？、；：）】》」』]/.test(zh)) lead = '';
                if (/[（【《「『：]$/.test(zh)) tail = '';
                const out = lead + zh + tail;
                setNodeVal(n, out);
                textRecords.set(n, { original: raw, output: out });
                return true;
            }
            return false;
        }

        /* 内联标签拆分短语拼接（仅小范围父节点，不跨链接/按钮） */
        const INLINE_TAGS = new Set(['b', 'strong', 'em', 'i', 'span', 'u', 'small', 'mark']);
        function tryInlineGroup(startNode) {
            if (groupNodes.has(startNode)) return false;
            const parent = startNode.parentElement;
            if (!parent || parent.querySelector('a,button,[role="button"]')) return false;
            if (parent.textContent.length > MAX_TEXT) return false;

            const leaves = [];
            for (const ch of parent.childNodes) {
                if (ch.nodeType === Node.TEXT_NODE) {
                    if (ch.nodeValue) leaves.push(ch);
                } else if (ch.nodeType === Node.ELEMENT_NODE) {
                    if (ch.childNodes.length !== 1 || ch.firstChild.nodeType !== Node.TEXT_NODE || !ch.firstChild.nodeValue) return false;
                    if (!INLINE_TAGS.has(ch.tagName.toLowerCase())) return false;
                    leaves.push(ch.firstChild);
                }
            }
            if (leaves.length < 2 || !leaves.includes(startNode)) return false;
            if (leaves.some(n => textRecords.has(n) || groupNodes.has(n))) return false;

            const full = leaves.map(n => n.nodeValue).join('');
            if (full.length > MAX_TEXT || !/[A-Za-z]/.test(full)) return false;
            const zh = lookupText(full, parent);
            if (!zh || zh === normalize(full)) return false;

            const m = full.match(/^(\s*)([\s\S]*?)(\s*)$/);
            const firstOut = m[1] + zh + m[3];
            const originals = leaves.map(n => n.nodeValue);
            setNodeVal(leaves[0], firstOut);
            for (let i = 1; i < leaves.length; i++) setNodeVal(leaves[i], '');
            for (const n of leaves) groupNodes.add(n);
            groupRecords.add({ nodes: leaves, originals, firstOut });
            return true;
        }

        function translateAttribute(el, name) {
            if (name === 'value' && !(el.tagName === 'INPUT' && /^(submit|button|reset)$/i.test(el.getAttribute('type') || ''))) return;
            const current = el.getAttribute(name);
            if (!current || current.length > MAX_TEXT || !/[A-Za-z]/.test(current)) return;
            let map = attrRecords.get(el);
            const prev = map && map.get(name);
            const raw = (prev && current === prev.output) ? prev.original : current;
            const zh = lookupAttr(raw, el, name);
            if (zh && zh !== normalize(raw)) {
                const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
                const out = m[1] + zh + m[3];
                setAttrSafe(el, name, out);
                if (!map) { map = new Map(); attrRecords.set(el, map); }
                map.set(name, { original: raw, output: out });
            } else if (prev && current === prev.output) {
                setAttrSafe(el, name, raw);
                map.delete(name);
            }
        }

        /* 单步节点处理：返回要压栈的子项（跳过则剪枝不进子树） */
        const shadowRootsObserved = new WeakSet();
        function observeShadow(sr) {
            if (shadowRootsObserved.has(sr)) return;
            shadowRootsObserved.add(sr);
            try { shadowObserver.observe(sr, { childList: true, characterData: true, subtree: true }); } catch (e) {}
        }

        function processStackSlice(stack, budgetMs, startTime) {
            while (stack.length) {
                if (budgetMs && performance.now() - startTime > budgetMs) return false;
                const item = stack.pop();
                const n = item.n;
                if (n.nodeType === Node.TEXT_NODE) {
                    if (item.skip) continue;
                    const v = n.nodeValue;
                    if (!v || v.length > MAX_TEXT || !/[A-Za-z]/.test(v)) continue;
                    if (!translateTextNode(n)) tryInlineGroup(n);
                    continue;
                }
                // 元素或 ShadowRoot / DocumentFragment
                if (n.nodeType === Node.ELEMENT_NODE) {
                    if (item.skip) continue;
                    if (n.tagName === 'TEXTAREA') { if (n.hasAttribute('placeholder')) translateAttribute(n, 'placeholder'); continue; }
                    if (isSkippedSelf(n, item.tabnav, item.chart)) continue;
                    const tabnav = item.tabnav || n.classList.contains('tabnav-tabs') || n.classList.contains('tabnav');
                    const chart = item.chart || (n.classList && n.classList.contains('highcharts-container'));
                    // 属性翻译（不做额外查询，顺手处理）
                    if (n.hasAttribute('placeholder')) translateAttribute(n, 'placeholder');
                    if (n.hasAttribute('aria-label')) translateAttribute(n, 'aria-label');
                    if (n.hasAttribute('title')) translateAttribute(n, 'title');
                    if (n.tagName === 'INPUT' && n.hasAttribute('value')) translateAttribute(n, 'value');
                    // 开放 ShadowRoot 遍历
                    if (n.shadowRoot) {
                        observeShadow(n.shadowRoot);
                        stack.push({ n: n.shadowRoot, skip: false, tabnav: false, chart: false });
                    }
                    for (let ch = n.lastChild; ch; ch = ch.previousSibling) {
                        const nt = ch.nodeType;
                        if (nt === Node.TEXT_NODE || nt === Node.ELEMENT_NODE) {
                            stack.push({ n: ch, skip: false, tabnav: tabnav, chart: chart });
                        }
                    }
                } else if (n.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
                    for (let ch = n.lastChild; ch; ch = ch.previousSibling) {
                        if (ch.nodeType === Node.TEXT_NODE || ch.nodeType === Node.ELEMENT_NODE) {
                            stack.push({ n: ch, skip: false, tabnav: item.tabnav, chart: item.chart });
                        }
                    }
                }
            }
            return true;
        }

        function applyTabnavInline() {
            // 直接给十几个侧栏标签写内联样式，避免修改 html class/lang 引发 5 万包行整页样式重算
            document.querySelectorAll('.tabnav-tabs .tabnav-tab').forEach(el => {
                el.style.setProperty('flex', '0 0 100%', 'important');
                el.style.setProperty('white-space', 'nowrap', 'important');
            });
        }
        function restoreTabnavInline() {
            document.querySelectorAll('.tabnav-tabs .tabnav-tab').forEach(el => {
                el.style.removeProperty('flex');
                el.style.removeProperty('white-space');
            });
        }

        function restoreAllTrackedSync() {
            for (const [node, rec] of textRecords) {
                if (node.isConnected && node.nodeValue === rec.output) setNodeVal(node, rec.original);
            }
            restoreTabnavInline();
            textRecords = new Map();

            for (const g of groupRecords) {
                const n0 = g.nodes[0];
                if (n0 && n0.isConnected && n0.nodeValue === g.firstOut) {
                    for (let i = 0; i < g.nodes.length; i++) {
                        const n = g.nodes[i];
                        if (n && n.isConnected) setNodeVal(n, g.originals[i]);
                    }
                }
            }
            groupRecords = new Set();
            groupNodes = new WeakSet();

            for (const [el, map] of attrRecords) {
                if (!el.isConnected) continue;
                for (const [attr, rec] of map) {
                    if (el.getAttribute(attr) === rec.output) {
                        if (rec.original == null) el.removeAttribute(attr);
                        else el.setAttribute(attr, rec.original);
                    }
                }
            }
            attrRecords = new Map();
            if (document.documentElement.getAttribute('lang') !== origHtmlLang) {
                document.documentElement.setAttribute('lang', origHtmlLang);
            }
        }

        function observeAll() {
            try {
                siteObserver.observe(document.documentElement, {
                    subtree: true, childList: true, characterData: true,
                    attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'value'],
                });
                // 已发现的开放阴影根重新挂载观察（disconnect 只断开自身，shadowObserver 独立不受影响）
            } catch (e) {}
        }

        /* ---- 全页分片异步扫描（12ms 一帧时间片，绝不卡死主线程；代次取消防止连点堆积） ---- */
        let scanGen = 0;
        let sliceTimer = 0;
        let bigScanning = false;

        function startFullScanAsync() {
            scanGen++;
            const gen = scanGen;
            if (sliceTimer) { clearTimeout(sliceTimer); sliceTimer = 0; }
            if (!document.body) return;
            const stack = [{ n: document.body, skip: false, tabnav: false, chart: false }];
            bigScanning = true;
            siteObserver.disconnect();
            const runSlice = () => {
                if (gen !== scanGen || !siteZh) return; // 被取消或已切英文
                const done = processStackSlice(stack, 12, performance.now());
                if (done) {
                    bigScanning = false;
                    if (gen === scanGen) {
                        try { siteObserver.takeRecords(); } catch (e) {}
                        observeAll();
                        applyDocTitle();
                        applyTabnavInline();
                        applyOwnUiLang();
                        if (pendingMissed.size) {
                            const missed = Array.from(pendingMissed); pendingMissed.clear();
                            setTimeout(() => { if (siteZh) missed.forEach(m => enqueueNode(m)); }, 30);
                        }
                    }
                } else {
                    sliceTimer = setTimeout(runSlice, 0);
                }
            };
            runSlice();
        }

        function abortFullScan() {
            scanGen++;
            if (sliceTimer) { clearTimeout(sliceTimer); sliceTimer = 0; }
            bigScanning = false;
        }

        /* ---- 动态增量更新 ---- */
        const pending = new Set();
        let flushTimer = 0;
        let btnTimer = 0;

        function enqueueNode(root) {
            if (!root) return;
            if (root.getRootNode && root.getRootNode() !== document && root.getRootNode().nodeType === 11) {
                // 阴影根内部变更：根为 host
                root = root.getRootNode().host || root;
            }
            const el = root.nodeType === Node.TEXT_NODE ? (root.parentElement || nodeEl(root)) : root;
            if (!el || el.nodeType !== Node.ELEMENT_NODE || !el.isConnected) return;
            if (el.closest(SKIP_SELECTOR)) return;
            if (detailPage && el.tagName === 'H1') return;
            for (const item of pending) {
                if (item === el || item.contains(el)) return;
                if (el.contains(item)) pending.delete(item);
            }
            pending.add(el);
            if (!flushTimer) {
                flushTimer = setTimeout(() => {
                    flushTimer = 0;
                    if (!siteZh || bigScanning) return;
                    const items = Array.from(pending);
                    pending.clear();
                    applying = true;
                    try {
                        const stack = items.filter(it => it.isConnected).map(it => ({ n: it, skip: false, tabnav: false, chart: false }));
                        processStackSlice(stack, 0, 0);
                    } finally {
                        try { siteObserver.takeRecords(); } catch (e) {}
                        applying = false;
                    }
                }, 40);
            }
        }

        function scheduleBtnCheck() {
            if (btnTimer) return;
            btnTimer = setTimeout(() => { btnTimer = 0; ensureLangButton(); }, 150);
        }

        const pendingMissed = new Set();
        function handleMutations(records) {
            if (applying) return;
            if (bigScanning) {
                // 扫描期间站点异步插入的新元素先暂存，扫描完成后增量补翻，不遗漏
                if (siteZh) {
                    for (const rec of records) {
                        if (rec.type !== 'childList') continue;
                        for (const an of rec.addedNodes) {
                            if (an.nodeType === Node.ELEMENT_NODE && pendingMissed.size < 300) pendingMissed.add(an);
                        }
                    }
                }
                return;
            }
            scheduleBtnCheck();
            if (!siteZh) return;
            for (const rec of records) {
                if (rec.type === 'characterData') {
                    const t = rec.target;
                    const r = textRecords.get(t);
                    if (r && t.nodeValue === r.output) continue;
                    enqueueNode(t);
                } else if (rec.type === 'attributes') {
                    enqueueNode(rec.target);
                } else {
                    for (const added of rec.addedNodes) {
                        if (added.nodeType === Node.ELEMENT_NODE || added.nodeType === Node.TEXT_NODE) enqueueNode(added);
                    }
                }
            }
        }

        const siteObserver = new MutationObserver(handleMutations);
        const shadowObserver = new MutationObserver(handleMutations);

        /* ============ 自建 UI 中英切换（免费包页排序栏 + 添加队列预览面板） ============ */
        const OWN_EXACT_ZH_EN = [
            ['添加队列预览', 'Add Queue Preview'],
            ['隐藏官方日志', 'Hide official log'],
            ['显示官方日志', 'Show official log'],
            ['显示全部', 'View all'],
            ['许可记录', 'Licenses'],
            ['添加中', 'Adding'],
            ['队列已处理完毕', 'Queue finished'],
            ['当前筛选无条目', 'No items for current filter'],
            ['正在加载队列数据', 'Loading queue data...'],
            ['未点 view all：后续条目添加时实时显示', 'view all not clicked: later items appear live'],
            ['本页暂无条目（未点 view all：后续条目添加时实时补充）', 'Nothing on this page (click view all to load remaining items)'],
            ['正在添加......', 'Adding...'],
            ['[已忽略]', '[Ignored]'],
            ['已加入 SteamDB 忽略列表', 'Added to SteamDB ignore list'],
            ['将该包加入 SteamDB 忽略列表', 'Ignore this package on SteamDB'],
            ['回到第 1 页', 'First page'],
            ['上一页', 'Previous page'],
            ['下一页', 'Next page'],
            ['最后一页', 'Last page'],
            ['最后一页并跟随进度', 'Last page (follow progress)'],
            ['点击输入页码跳转', 'Click to enter a page number'],
            ['本页暂无条目（未点 view all：后续条目添加时实时补充）', 'No items on this page (future items appear live)'],
            ['未点 view all：后续条目添加时实时显示', 'Without clicking view all: new items appear live'],
            ['正在加载队列数据', 'Loading queue data'],
        ];
        const OWN_ZH2EN = new Map(OWN_EXACT_ZH_EN);
        const OWN_EN2ZH = new Map(OWN_EXACT_ZH_EN.map(([z, e]) => [e, z]));

        const SORT_LABELS = {
            'original': ['原始', 'Default'],
            'id-asc': ['升序', 'Ascending'],
            'name-asc': ['名称', 'Name'],
            'len-asc': ['长度', 'Length'],
        };

        function fmtDurEn(sec) {
            // 直接由秒数计算英文紧凑时长，不依赖中文分词
            sec = Math.max(0, Math.floor(sec));
            const d = Math.floor(sec / 86400);
            const h = Math.floor(sec % 86400 / 3600);
            const m = Math.floor(sec % 3600 / 60);
            const s = sec % 60;
            const parts = [];
            if (d) parts.push(d + 'd');
            if (h) parts.push(h + 'h');
            if (m) parts.push(m + 'm');
            if (s || !parts.length) parts.push(s + 's');
            return parts.join(' ');
        }

        function ownZhTextToEn(text) {
            const t = text;
            const tr = t.trim();
            if (!tr) return null;
            if (OWN_ZH2EN.has(tr)) return t.replace(tr, OWN_ZH2EN.get(tr));
            let out = t;
            let m;
            // 已成功 X · 失败 Y / 已成功 X
            if ((m = tr.match(/^已成功 (\d+)(?: · 失败 (\d+))?$/))) {
                return m[2] ? `Succeeded ${m[1]} · Failed ${m[2]}` : `Succeeded ${m[1]}`;
            }
            if ((m = tr.match(/^待添加 (\d+)$/))) return `Pending ${m[1]}`;
            if ((m = tr.match(/^(\d+)\s*\/\s*(\d+)\s*·\s*结束$/))) return `${m[1]} / ${m[2]} · Done`;
            if ((m = tr.match(/^预计剩余 (.+)$/))) {
                const dur = m[1].replace(/年/g, 'y ').replace(/月/g, 'mo ').replace(/天/g, 'd ')
                    .replace(/小时/g, 'h ').replace(/分/g, 'm ').replace(/秒/g, 's').replace(/\s+/g, ' ').trim();
                return `ETA ${dur}`;
            }
            if ((m = tr.match(/^响应超时，自动补发×(\d+)\.\.\.$/))) return `Timeout, auto-resending x${m[1]}...`;
            if ((m = tr.match(/^等待下一发 (\d+)s$/))) return `Next attempt in ${m[1]}s`;
            if ((m = tr.match(/^等待响应 (\d+)s$/))) return `Waiting response ${m[1]}s`;
            if ((m = tr.match(/^当前仅渲染前 (\d+) 条（添加范围不受影响），点击加载全部$/))) {
                return `Only first ${m[1]} shown (queue unaffected), click to load all`;
            }
            if ((m = tr.match(/^输入页码（1 - (\d+)），Enter 跳转，Esc 取消$/))) {
                return `Enter page (1 - ${m[1]}), Enter to go, Esc to cancel`;
            }
            if ((m = tr.match(/^按每条 ([\d.]+) 秒估算$/))) return `Estimated at ${m[1]}s per package`;
            return null;
        }

        function applyToolbarLang() {
            const bar = document.getElementById('sfd-fp-sort-toolbar');
            if (!bar) return;
            for (const ch of bar.children) {
                if (ch.tagName === 'SPAN' && ch.classList.contains('b')) {
                    const want = siteZh ? '排序:' : 'Sort:';
                    if (ch.textContent !== want) ch.textContent = want;
                }
            }
            bar.querySelectorAll('.sfd-fp-sort-btn').forEach(btn => {
                const mode = btn.getAttribute('data-mode');
                const pair = SORT_LABELS[mode];
                if (!pair) return;
                btn.dataset.base = siteZh ? pair[0] : pair[1];
                if (mode === 'original' || mode === 'id-asc') {
                    const want = siteZh ? pair[0] : pair[1];
                    if (btn.textContent !== want) btn.textContent = want;
                } else {
                    btn.textContent = btn.dataset.base;
                }
            });
            // 调用原生状态渲染，正/倒序箭头与选中态保持一致
            try { updateButtonStates(); } catch (e) {}
        }

        function applyPreviewZh() {
            const box = document.getElementById('sfp-pv');
            if (!box) return;
            const t = box.querySelector('.sfp-pv-title');
            if (t && t.textContent !== '添加队列预览') t.textContent = '添加队列预览';
            try { pvRender(); } catch (e) {}
        }

        function applyPreviewLang() {
            const box = document.getElementById('sfp-pv');
            if (!box) return;
            if (siteZh) return; // 中文由 applyPreviewZh 恢复

            const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {
                acceptNode: (n) => {
                    const el = n.parentElement;
                    if (!el || el.closest('.sfp-pv-no, a[href^="/sub/"], .pg-lbl, script, style')) return NodeFilter.FILTER_SKIP;
                    if (!n.nodeValue || !/[一-龥]/.test(n.nodeValue)) return NodeFilter.FILTER_SKIP;
                    // 仅在能匹配已知模板时才处理，游戏名不受影响
                    return ownZhTextToEn(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
                },
            });
            const nodes = [];
            let t; while ((t = walker.nextNode())) nodes.push(t);
            for (const n of nodes) {
                const en = ownZhTextToEn(n.nodeValue);
                if (en && en !== n.nodeValue) setNodeVal(n, en);
            }
            // title 提示翻译（动态模板单独处理）
            box.querySelectorAll('[title]').forEach(el => {
                if (el.closest('.sfp-pv-name')) return;
                const cur = el.getAttribute('title') || '';
                const direct = OWN_ZH2EN.get(cur);
                if (direct) { setAttrSafe(el, 'title', direct); return; }
                const en = ownZhTextToEn(cur);
                if (en) setAttrSafe(el, 'title', en);
            });
        }

        function applyOwnUiLang() {
            applyToolbarLang();
            if (siteZh) {
                applyPreviewZh();
            } else {
                applyPreviewLang();
            }
        }

        // 预览面板自带定时重渲染（每秒 ETA、添加进度刷新）会写回中文，用局部观察器在绘制前同步成英文
        let ownPending = false;
        const ownFilterObserver = new MutationObserver((records) => {
            if (siteZh || ownPending) return;
            let touch = false;
            for (const r of records) {
                const el = r.target.nodeType === Node.ELEMENT_NODE ? r.target : r.target.parentElement;
                if (el && el.closest && el.closest('#sfp-pv')) { touch = true; break; }
            }
            if (!touch) return;
            ownPending = true;
            queueMicrotask(() => {
                ownPending = false;
                if (!siteZh) applyPreviewLang();
            });
        });
        const observeOwnPanel = () => {
            try {
                ownFilterObserver.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title'] });
            } catch (e) {}
        };

        /* ---- 顶栏按钮 ---- */
        const LANG_BTN_STYLE = `
.sfp-lang-wrap{height:100%;display:flex;align-items:center;flex-shrink:0}
.sfp-lang-btn{appearance:none;-webkit-appearance:none;background:transparent;border:0;box-shadow:none;margin:0;padding:0 10px;font-family:inherit;font-size:14px;font-weight:400;line-height:inherit;color:#fff;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;cursor:pointer;outline:none;transition:color .15s ease;text-decoration:none}
.sfp-lang-btn:hover,.sfp-lang-btn:focus-visible{color:#66c0f4}
.sfp-lang-btn .sfp-lang-ico{width:14px;height:14px;flex-shrink:0;opacity:.9}
.sfp-lang-btn .sfp-lang-state{font-weight:600}
.sfp-lang-btn[data-zh="1"] .sfp-lang-state{color:#7cc7f8}
.sfp-lang-btn[data-zh="1"]:hover .sfp-lang-state{color:#9ed6ff}
`;

        function ensureLangStyles() {
            if (document.getElementById('sfp-lang-style') || !document.head) return;
            const st = document.createElement('style');
            st.id = 'sfp-lang-style';
            st.setAttribute('data-sfp-i18n-ui', '1');
            st.textContent = LANG_BTN_STYLE;
            document.head.appendChild(st);
        }

        function getNavbar() {
            return document.querySelector('header.header nav.header-navbar, header.header .header-navbar, nav.header-navbar');
        }

        function updateLangButton() {
            const btn = document.getElementById('sfp-lang-btn');
            if (!btn) return;
            btn.dataset.zh = siteZh ? '1' : '0';
            btn.title = siteZh ? '界面语言：中文（点击切换为 English）' : 'Language: English (点击切换为中文)';
            const txt = btn.querySelector('.sfp-lang-state');
            if (txt) txt.textContent = siteZh ? '中文' : 'English';
            // 同步 aria-label 一次性设置即可（按钮在 SKIP_SELECTOR 内，通用翻译器跳过）
            if (btn.getAttribute('aria-label') !== btn.title) btn.setAttribute('aria-label', btn.title);
        }

        function ensureLangButton() {
            const nav = getNavbar();
            if (!nav) return;
            const existing = document.getElementById('sfp-lang-btn');
            if (existing && nav.contains(existing)) { updateLangButton(); return; }

            ensureLangStyles();
            const wrap = document.createElement('div');
            wrap.className = 'sfp-lang-wrap';
            wrap.setAttribute('data-sfp-i18n-ui', '1');

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'sfp-lang-btn';
            btn.className = 'sfp-lang-btn';
            btn.innerHTML = '<svg class="sfp-lang-ico octicon octicon-globe" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" stroke-width="1.4"/><ellipse cx="8" cy="8" rx="2.9" ry="6.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M1.6 8h12.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><span class="sfp-lang-state"></span>';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setSiteZh(!siteZh, true);
            });
            wrap.appendChild(btn);

            const closeBtn = nav.querySelector('button.header-search-close');
            const support = nav.querySelector('a.navbar-support, a[href="/donate/"]');
            if (closeBtn) nav.insertBefore(wrap, closeBtn);
            else if (support && support.parentNode === nav) {
                if (support.nextSibling) nav.insertBefore(wrap, support.nextSibling);
                else nav.appendChild(wrap);
            } else {
                nav.appendChild(wrap);
            }
            updateLangButton();
        }

        function setSiteZh(on, persist) {
            siteZh = !!on;
            if (persist) {
                try { localStorage.setItem(SITE_ZH_KEY, siteZh ? '1' : '0'); } catch (e) {}
            }
            // 先取消上一轮可能仍在跑的分片扫描
            abortFullScan();

            if (siteZh) {
                try {
                    zhOn = true;
                    localStorage.setItem(ZH_KEY, '1');
                    translateCurrencies();
                    updateZhToggle();
                } catch (e) {}
                refreshPageIndex();
                applyDocTitle();
                applyTabnavInline();
                applyOwnUiLang(); // 立即同步恢复自建中文按钮
                startFullScanAsync();
            } else {
                restoreAllTrackedSync(); // 自建 UI 不进 textRecords，随后立即转英文
                try {
                    zhOn = false;
                    localStorage.setItem(ZH_KEY, '0');
                    restoreCurrencies();
                    updateZhToggle();
                } catch (e) {}
                applyDocTitle();
                applyOwnUiLang(); // 立即同步把自建按钮与面板文案切成英文
            }
            updateLangButton();
        }

        /* ---- 启动 ---- */
        const boot = () => {
            if (!document.body) { setTimeout(boot, 50); return; }
            ensureLangStyles();
            ensureLangButton();

            refreshPageIndex();
            if (siteZh) {
                applyDocTitle();
                applyTabnavInline();
                startFullScanAsync();
            } else {
                try {
                    zhOn = false;
                    localStorage.setItem(ZH_KEY, '0');
                    restoreCurrencies();
                    updateZhToggle();
                } catch (e) {}
                applyDocTitle();
                applyOwnUiLang();
            }

            observeAll();
            observeOwnPanel();

            const onNav = () => {
                setTimeout(() => {
                    pagePathname = '';
                    refreshPageIndex();
                    ensureLangButton();
                    applyOwnUiLang();
                    if (siteZh) { startFullScanAsync(); setTimeout(applyDocTitle, 150); }
                }, 60);
            };
            window.addEventListener('popstate', onNav);
            window.addEventListener('turbo:load', onNav);
            window.addEventListener('turbo:render', onNav);

            setInterval(() => {
                const nav = getNavbar();
                const btn = document.getElementById('sfp-lang-btn');
                if (nav && (!btn || !nav.contains(btn))) ensureLangButton();
            }, 1000);
        };
        boot();
    }

    wireWatchdogEarly();
    maybeStartFreePackages();
    watchDom();
    initSiteI18n();
})();
