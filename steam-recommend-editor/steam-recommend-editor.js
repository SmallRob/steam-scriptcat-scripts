// ==UserScript==
// @name         Steam 评测编辑器
// @namespace    http://tampermonkey.net/
// @version      1.0.2
// @description  为 Steam 评测输入框添加 BBCode 格式工具栏：加粗、斜体、下划线、删除线、标题、列表、引用、剧透、代码、链接、表格、分隔线一键插入，支持实时预览与字数统计；商店页评测控制区（可见性/语言/推荐/提交按钮）自动上移至编辑器旁；内置 BBCode 栈式解析器驱动预览渲染，支持 BBCode↔Markdown 双向转换（复制为 Markdown/纯文本导出）、富文本粘贴自动转 BBCode、选中文字粘贴链接自动包裹、发布成功自动清草稿；界面跟随 Steam 语言中英文自适应。标签清单与官方「格式帮助」完全一致。
// @author       SmallFork
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/*
// @grant        none
// @noframes
// @license      MIT
// @tag          Steam
// @homepageURL  https://steamkit.cn/
// @icon         data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><radialGradient id='a' cx='50%25' cy='42%25' r='75%25'><stop offset='0' stop-color='%232a475e'/><stop offset='1' stop-color='%230f1620'/></radialGradient><linearGradient id='b' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%2366c0f4'/><stop offset='1' stop-color='%232a6f9e'/></linearGradient><linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='%23f4f8fb'/><stop offset='1' stop-color='%23d8e4ec'/></linearGradient><linearGradient id='d' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%238fd455'/><stop offset='1' stop-color='%2358851b'/></linearGradient></defs><circle cx='50' cy='50' r='48.5' fill='url(%23a)' stroke='url(%23b)' stroke-width='3'/><rect x='21.5' y='24.5' width='46' height='56' rx='6' fill='%23101820' opacity='.35'/><rect x='20' y='22' width='46' height='56' rx='6' fill='url(%23c)'/><text x='26' y='41' font-size='14' font-weight='bold' fill='%233d6c8f' font-family='Consolas,monospace'>[</text><text x='56' y='41' font-size='14' font-weight='bold' fill='%233d6c8f' font-family='Consolas,monospace'>]</text><text x='43' y='41' font-size='16' font-weight='bold' text-anchor='middle' fill='%23171a21' font-family='Georgia'>B</text><rect x='26' y='50' width='30' height='3.5' rx='1.75' fill='%2322303c' opacity='.9'/><rect x='26' y='59' width='34' height='3.5' rx='1.75' fill='%2322303c' opacity='.5'/><path d='M26 60.75 H60' stroke='%23c23b3b' stroke-width='1.8'/><path d='M29.5 66 L53 66 L50.5 69.5 L27 69.5 Z' fill='%2322303c' opacity='.5'/><g transform='rotate(45 68 68)'><rect x='65.5' y='40' width='9' height='7' rx='2' fill='%2366c0f4'/><rect x='65.5' y='47' width='9' height='3.5' fill='%239fb2c0'/><rect x='65.5' y='50.5' width='9' height='23' fill='url(%23d)'/><path d='M65.5 73.5 L74.5 73.5 L70 82 Z' fill='%23e9d9ab'/><path d='M68.6 79.3 L70 82.5 L71.4 79.3 Z' fill='%2330393f'/></g></svg>
// ==/UserScript==

(function() {
    'use strict';

    // ==================== 配置 ====================
    const CFG = {
        OBS_DEBOUNCE: 300,        // DOM 监听去抖（毫秒）
        DRAFT_DEBOUNCE: 600,      // 草稿保存防抖（毫秒）
        MAX_LEN: 8000             // Steam 评测长度上限（仅用于字数提示）
    };

    // ==================== 中英文自适应（跟随 Steam 页面语言） ====================

    const PAGE_LANG = (document.cookie.match(/Steam_Language=([^;]+)/) || [])[1] || '';
    const ZH = PAGE_LANG
        ? /^(zh|schinese|tchinese)/i.test(PAGE_LANG)
        : /^(zh)/i.test(navigator.language || document.documentElement.lang || '');
    function L(zh, en) { return ZH ? zh : en; }

    // ==================== BBCode 解析器（迁移自 Steam-Text-Editing-Enhancer MIT） ====================
    // 标签 → 元素节点 {t:'el',name,arg,attrs,children}，文本 → {t:'text',v}；RAW 标签内部按原文保留

    const ALIAS = { s: 'strike', sp: 'spoiler', q: 'quote', ul: 'list', ol: 'olist' };
    const KNOWN = {
        h1: 1, h2: 1, h3: 1, b: 1, i: 1, u: 1, strike: 1, spoiler: 1,
        url: 1, quote: 1, code: 1, noparse: 1, list: 1, olist: 1, '*': 1,
        table: 1, tr: 1, th: 1, td: 1, hr: 1
    };
    const RAW = { noparse: 1, code: 1 };
    const VOID = { hr: 1 };
    const AUTO_CLOSE = { '*': { '*': 1 }, tr: { td: 1, th: 1, tr: 1 }, td: { td: 1, th: 1 }, th: { td: 1, th: 1 } };
    const BLOCK_TAGS = { h1: 1, h2: 1, h3: 1, quote: 1, code: 1, list: 1, olist: 1, table: 1, hr: 1 };
    const TAG_RE = /\[(\/?)([a-zA-Z0-9*]+)([^\]\n]*)\]/g;

    // 把节点还原为原始 BBCode 文本
    function rawToken(tk) {
        if (tk.raw) return tk.raw;
        return '[' + (tk.close ? '/' : '') + tk.name +
            (tk.arg != null ? '=' + tk.arg : (tk.attrs ? ' ' + tk.attrs : '')) + ']';
    }

    function parseBB(src) {
        const tokens = [];
        const re = new RegExp(TAG_RE.source, 'g'); // 独立实例，避免共享 lastIndex
        let last = 0, m;
        while ((m = re.exec(src))) {
            if (m.index > last) tokens.push({ t: 'text', v: src.slice(last, m.index) });
            const rest = m[3];
            tokens.push({
                t: 'tag', close: m[1] === '/', name: m[2].toLowerCase(),
                arg: rest.charAt(0) === '=' ? rest.slice(1) : undefined,
                attrs: rest.charAt(0) === '=' ? '' : rest.trim(),
                raw: m[0]
            });
            last = re.lastIndex;
        }
        if (last < src.length) tokens.push({ t: 'text', v: src.slice(last) });

        const root = { name: 'root', children: [] };
        const stack = [root];
        const top = () => stack[stack.length - 1];
        const autoClose = names => { while (stack.length > 1 && names[top().name]) stack.pop(); };
        for (const tk of tokens) {
            if (tk.t === 'text') { top().children.push({ t: 'text', v: tk.v }); continue; }
            if (ALIAS[tk.name]) tk.name = ALIAS[tk.name];
            if (RAW[top().name]) {
                if (tk.close && tk.name === top().name) stack.pop();
                else top().children.push({ t: 'text', v: rawToken(tk) });
                continue;
            }
            if (!tk.close && KNOWN[tk.name]) {
                if (AUTO_CLOSE[tk.name]) autoClose(AUTO_CLOSE[tk.name]);
                const node = { t: 'el', name: tk.name, arg: tk.arg, attrs: tk.attrs, children: [] };
                top().children.push(node);
                if (!VOID[tk.name]) stack.push(node);
            } else if (tk.close) {
                // 向上找同名未闭合节点，中间未闭合的一并闭合
                let idx = -1;
                for (let s = stack.length - 1; s > 0; s--) if (stack[s].name === tk.name) { idx = s; break; }
                if (idx > 0) stack.length = idx;
                else if (tk.name !== 'hr') top().children.push({ t: 'text', v: rawToken(tk) });
            } else {
                top().children.push({ t: 'text', v: rawToken(tk) });
            }
        }
        groupListItems(root);
        return root;
    }

    // list/olist 里裸露的内容（没写 [*]）按行归组为隐式列表项，纯换行丢弃
    function groupListItems(node) {
        if (!node.children) return;
        for (const ch of node.children) {
            if (ch.t !== 'el') continue;
            if (ch.name === 'list' || ch.name === 'olist') {
                const kept = [];
                let group = null;
                const pushText = v => {
                    for (const line of v.split('\n')) {
                        if (!line.trim()) continue;
                        // 每个非空行独立成一个隐式列表项
                        group = { t: 'el', name: '*', arg: null, attrs: '', children: [{ t: 'text', v: line }] };
                        kept.push(group);
                    }
                };
                for (const sub of ch.children) {
                    if (sub.t === 'el' && (sub.name === '*' || sub.name === 'list' || sub.name === 'olist')) {
                        group = null; kept.push(sub);
                    } else if (sub.t === 'text') pushText(sub.v);
                    else {
                        if (!group) { group = { t: 'el', name: '*', arg: null, attrs: '', children: [] }; kept.push(group); }
                        group.children.push(sub);
                    }
                }
                ch.children = kept;
            }
            groupListItems(ch);
        }
    }

    // 取 RAW 类节点（code/noparse）内部的原始文本
    function rawInner(n) {
        let out = '';
        for (const ch of n.children) {
            out += ch.t === 'text' ? ch.v : rawToken(ch) + rawInner(ch) + (ch.name === 'hr' ? '' : '[/' + ch.name + ']');
        }
        return out;
    }

    // ==================== 工具栏按钮定义（与官方格式帮助页一致） ====================
    const BUTTONS = [
        { sep: true },
        { label: 'H1', title: L('一级标题', 'Heading 1'), open: '[h1]', close: '[/h1]', ph: L('标题文本', 'Heading text') },
        { label: 'H2', title: L('二级标题', 'Heading 2'), open: '[h2]', close: '[/h2]', ph: L('标题文本', 'Heading text') },
        { label: 'H3', title: L('三级标题', 'Heading 3'), open: '[h3]', close: '[/h3]', ph: L('标题文本', 'Heading text') },
        { sep: true },
        { label: 'B', title: L('加粗', 'Bold'), open: '[b]', close: '[/b]', ph: L('粗体文本', 'Bold text'), bold: true },
        { label: 'I', title: L('斜体', 'Italic'), open: '[i]', close: '[/i]', ph: L('斜体文本', 'Italic text'), italic: true },
        { label: 'U', title: L('下划线', 'Underline'), open: '[u]', close: '[/u]', ph: L('下划线文本', 'Underlined text'), underline: true },
        { label: 'S', title: L('删除线', 'Strikethrough'), open: '[strike]', close: '[/strike]', ph: L('带删除线文本', 'Struck text'), strike: true },
        { sep: true },
        { label: L('列表', 'List'), title: L('无序列表', 'Bullet list'), list: 'list' },
        { label: L('序表', 'Numbered'), title: L('有序列表', 'Numbered list'), list: 'olist' },
        { sep: true },
        { label: L('引用', 'Quote'), title: L('引用（可填作者）', 'Quote (optional author)'), prompt: 'quote', ph: L('引用文本', 'Quoted text') },
        { label: L('剧透', 'Spoiler'), title: L('防剧透折叠', 'Spoiler fold'), open: '[spoiler]', close: '[/spoiler]', ph: L('防剧透文本', 'Spoiler text') },
        { label: L('代码', 'Code'), title: L('等宽字体并保留空格', 'Monospace, preserves whitespace'), open: '[code]', close: '[/code]', ph: L('代码或文本', 'Code or text') },
        { label: L('链接', 'Link'), title: L('插入超链接', 'Insert hyperlink'), prompt: 'url', ph: L('链接文字', 'Link text') },
        { sep: true },
        { label: L('表格', 'Table'), title: L('插入自定义表格（最多 9x9）', 'Insert custom table (up to 9x9)'), table: true },
        { label: L('分隔线', 'Rule'), title: L('水平分隔线', 'Horizontal rule'), block: '[hr]' },
        { sep: true },
        { label: 'Ytb', title: L('粘贴 YouTube 链接自动生成视频组件', 'Paste a YouTube link to embed a video'), prompt: 'youtube' },
        { label: L('商店', 'Store'), title: L('粘贴 Steam 商店链接自动生成游戏组件', 'Paste a Steam store link to embed a game box'), prompt: 'store' },
        { sep: true },
        { label: L('👁 预览', '👁 Preview'), title: L('切换实时预览', 'Toggle live preview'), preview: true },
        { label: L('MD转Steam', 'MD→BB'), title: L('粘贴 Markdown 文本，转换为 Steam BBCode 并插入', 'Paste Markdown, convert to Steam BBCode and insert'), prompt: 'md2bb' },
        { label: L('复制MD', 'Copy MD'), title: L('把当前评测内容转换为 Markdown 并复制到剪贴板', 'Convert current review to Markdown and copy'), copy: 'md' },
        { label: L('复制文本', 'Copy TXT'), title: L('把当前评测内容去除 BBCode 标签后复制为纯文本', 'Strip BBCode and copy as plain text'), copy: 'plain' }
    ];

    // ==================== 核心插入逻辑 ====================

    // 用 BBCode 标签包裹选中文本；无选中文本时插入占位文本
    function wrapSelection(ta, open, close, placeholder) {
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? start;
        const selected = ta.value.slice(start, end) || placeholder;
        ta.setRangeText(open + selected + close, start, end, 'end');
        afterInsert(ta);
    }

    // 在光标处插入整块模板
    function insertBlock(ta, block) {
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? start;
        ta.setRangeText(block, start, end, 'end');
        afterInsert(ta);
    }

    // 列表/序表块：选中文字时按行拆成 [*] 列表项（保留内容），未选中时插入空模板
    function buildListBlock(ta, tag) {
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? start;
        const lines = ta.value.slice(start, end).replace(/\r/g, '')
            .split('\n').map(s => s.trim()).filter(Boolean);
        if (!lines.length) {
            return tag === 'olist'
                ? '[olist]\n[*]项目一\n[*]项目二\n[*]项目三\n[/olist]'
                : '[list]\n[*]项目\n[*]项目\n[*]项目\n[/list]';
        }
        return '[' + tag + ']\n' + lines.map(l => '[*]' + l).join('\n') + '\n[/' + tag + ']';
    }

    function afterInsert(ta) {
        ta.focus();
        // 触发 input 事件，让 Steam 自己的字数统计等逻辑同步
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        updateCounter(ta);
    }

    // 需要 prompt 的按钮
    function handlePrompt(ta, type) {
        if (type === 'url') {
            openLinkDialog(ta);
        } else if (type === 'quote') {
            openPromptDialog(ta, L('被引用者昵称（留空为普通引用）', 'Quote author (blank for a plain quote)'), v => {
                const a = v.trim();
                wrapSelection(ta, a ? '[quote=' + a + ']' : '[quote]', '[/quote]', L('引用文本', 'Quoted text'));
            });
        } else if (type === 'youtube') {
            openPromptDialog(ta, L('粘贴 YouTube 视频链接', 'Paste a YouTube video link'), v => {
                if (v.trim()) insertBlock(ta, v.trim());
            });
        } else if (type === 'store') {
            openPromptDialog(ta, L('粘贴 Steam 商店/创意工坊链接', 'Paste a Steam store/workshop link'), v => {
                if (v.trim()) insertBlock(ta, v.trim());
            });
        } else if (type === 'md2bb') {
            openMdDialog(ta);
        }
    }

    // ==================== 以下功能迁移自 Steam-Text-Editing-Enhancer（MIT） ====================

    // ---------- 链接对话框（样式化弹窗替代 window.prompt） ----------
    function normUrl(u) {
        if (/^(javascript|data|vbscript):/i.test(u)) return null; // 危险协议拦截
        if (/^(https?:\/\/|steam:\/\/|\/\/)/i.test(u)) return u;
        return 'http://' + u; // 裸域名自动补协议
    }

    function openLinkDialog(ta) {
        const selText = ta.value.slice(ta.selectionStart, ta.selectionEnd);
        const mask = document.createElement('div');
        mask.className = 'sre-dlg-mask';
        mask.innerHTML = '<div class="sre-dlg">' +
            '<div class="sre-dlg-field"><div class="sre-dlg-label">' + L('链接地址', 'Link URL') + '</div>' +
            '<input type="text" class="sre-dlg-input" spellcheck="false"></div>' +
            '<div class="sre-dlg-err">' + L('仅支持 http/https/steam 链接', 'Only http/https/steam links are supported') + '</div>' +
            '<div class="sre-dlg-field"><div class="sre-dlg-label">' + L('链接文字（可留空，默认使用选中文本）', 'Link text (optional, defaults to selection)') + '</div>' +
            '<input type="text" class="sre-dlg-input" spellcheck="false"></div>' +
            '<div class="sre-dlg-btns"><a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-cancel"><span>' + L('取消', 'Cancel') + '</span></a>' +
            '<a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-ok"><span>' + L('确定', 'OK') + '</span></a></div></div>';
        document.body.appendChild(mask);
        const inputs = mask.querySelectorAll('.sre-dlg-input');
        const urlIn = inputs[0], textIn = inputs[1];
        const err = mask.querySelector('.sre-dlg-err');
        textIn.value = selText;
        function close() {
            mask.removeEventListener('keydown', onKey, true);
            mask.remove();
            ta.focus();
        }
        function submit() {
            const text = textIn.value.trim();
            const url = urlIn.value.trim();
            const fixed = url ? normUrl(url) : null;
            if (!fixed) { err.classList.add('sre-dlg-err-on'); urlIn.focus(); return; }
            close();
            insertBlock(ta, '[url=' + fixed + ']' + (text || fixed) + '[/url]');
        }
        function onKey(e) {
            if (e.isComposing || e.keyCode === 229) return;
            if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'Enter') { e.preventDefault(); submit(); }
        }
        mask.addEventListener('keydown', onKey, true);
        mask.querySelectorAll('.sre-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
        mask.querySelector('.sre-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
        mask.querySelector('.sre-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
        mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
        urlIn.focus();
    }

    // ---------- Markdown → Steam BBCode 转换与对话框 ----------

    function mdToBBCode(src) {
        const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
        const out = [];
        let i = 0;
        // 行内元素：先保护 `行内代码`，再逐类替换
        const inline = s => {
            let t = String(s);
            const codes = [];
            t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push('[code]' + c + '[/code]'); return '\x00MD' + (codes.length - 1) + '\x00'; });
            t = t
                .replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_, txt, u) => '[url=' + u + ']' + (txt || u) + '[/url]') // 图片 → 链接
                .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, txt, u) => '[url=' + u + ']' + txt + '[/url]')
                .replace(/<((?:https?:\/\/|steam:\/\/)[^>\s]+)>/g, '[url]$1[/url]')
                .replace(/\*\*\*([^*]+)\*\*\*/g, '[b][i]$1[/i][/b]')
                .replace(/\*\*([^*]+)\*\*/g, '[b]$1[/b]')
                .replace(/\*([^*]+)\*/g, '[i]$1[/i]')
                .replace(/___([^_]+)___/g, '[b][i]$1[/i][/b]')
                .replace(/__([^_]+)__/g, '[b]$1[/b]')
                .replace(/(?<![\w\\])_([^_]+)_(?![\w])/g, '[i]$1[/i]')
                .replace(/~~([^~]+)~~/g, '[strike]$1[/strike]')
                .replace(/<u>([\s\S]*?)<\/u>/gi, '[u]$1[/u]')
                .replace(/\|\|([\s\S]*?)\|\|/g, '[spoiler]$1[/spoiler]')
                .replace(/\\([|*_[\]#>~`])/g, '$1'); // Markdown 转义还原
            t = t.replace(/\x00MD(\d+)\x00/g, (_, n) => codes[+n]);
            return t;
        };
        while (i < lines.length) {
            const line = lines[i];
            // 围栏代码块 ``` … ```
            if (/^\s*```/.test(line)) {
                const buf = [];
                i++;
                while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
                i++; // 跳过结束围栏
                out.push('[code]' + buf.join('\n') + '[/code]');
                continue;
            }
            // ATX 标题 # ## ###（4-6 级并入 h3）
            const h = line.match(/^(#{1,6})\s+(.*)$/);
            if (h) {
                const lvl = Math.min(h[1].length, 3);
                out.push('[h' + lvl + ']' + inline(h[2].trim()) + '[/h' + lvl + ']');
                i++;
                continue;
            }
            // 分隔线 --- *** ___
            if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('[hr]'); i++; continue; }
            // 表格：表头行 + |:---:| 分隔行
            if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
                // 先按「非转义竖线」拆列，再还原 \| 为字面竖线
                const parseRow = r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
                const header = parseRow(lines[i]);
                i += 2;
                const rows = [header];
                while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(parseRow(lines[i])); i++; }
                let t = '[table]\n[tr]' + header.map(c => '[th]' + inline(c) + '[/th]').join('') + '[/tr]';
                for (let r = 1; r < rows.length; r++) {
                    t += '\n[tr]' + rows[r].map(c => '[td]' + inline(c) + '[/td]').join('') + '[/tr]';
                }
                out.push(t + '\n[/table]');
                continue;
            }
            // 列表：- * + 无序，1. 有序（连续行合并为一块）
            if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
                const ordered = /^\s*\d+\.\s+/.test(line);
                const items = [];
                while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
                    items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, ''));
                    i++;
                }
                out.push((ordered ? '[olist]' : '[list]') + '\n' + items.map(s => '[*]' + inline(s)).join('\n') + '\n' + (ordered ? '[/olist]' : '[/list]'));
                continue;
            }
            // 引用块：> 行；「引用自 作者：」识别为带作者引用
            if (/^\s*>\s?/.test(line)) {
                const buf = [];
                let author = '';
                while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
                    const q = lines[i].replace(/^\s*>\s?/, '');
                    const am = q.match(/^引用自\s*(.+?)：\s*$/);
                    if (am && !buf.length) author = am[1];
                    else buf.push(q);
                    i++;
                }
                out.push((author ? '[quote=' + author + ']' : '[quote]') + buf.join('\n') + '[/quote]');
                continue;
            }
            out.push(line.trim() === '' ? '' : inline(line));
            i++;
        }
        return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function openMdDialog(ta) {
        const mask = document.createElement('div');
        mask.className = 'sre-dlg-mask';
        mask.innerHTML = '<div class="sre-dlg sre-dlg-wide">' +
            '<div class="sre-dlg-label">' + L('粘贴 Markdown 文本，转换为 Steam BBCode 后插入输入框光标处', 'Paste Markdown text; it will be converted to Steam BBCode at the cursor') + '</div>' +
            '<textarea class="sre-dlg-ta" spellcheck="false" placeholder="' + L('支持：# 标题、**加粗**、*斜体*、~~删除线~~、列表、> 引用、表格、```代码块```、[文字](链接)、||剧透||', 'Supports: # headings, **bold**, *italic*, ~~strike~~, lists, > quotes, tables, ```code blocks```, [text](links), ||spoilers||') + '"></textarea>' +
            '<div class="sre-dlg-btns"><a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-cancel"><span>' + L('取消', 'Cancel') + '</span></a>' +
            '<a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-ok"><span>' + L('转换并插入', 'Convert & Insert') + '</span></a></div></div>';
        document.body.appendChild(mask);
        const mdIn = mask.querySelector('.sre-dlg-ta');
        function close() {
            mask.removeEventListener('keydown', onKey, true);
            mask.remove();
            ta.focus();
        }
        function submit() {
            const md = mdIn.value;
            close();
            if (md.trim()) insertBlock(ta, mdToBBCode(md));
        }
        function onKey(e) {
            if (e.isComposing || e.keyCode === 229) return;
            if (e.key === 'Escape') { e.preventDefault(); close(); }
        }
        mask.addEventListener('keydown', onKey, true);
        mask.querySelectorAll('.sre-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
        mask.querySelector('.sre-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
        mask.querySelector('.sre-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
        mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
        mdIn.focus();
    }

    // ==================== BBCode → Markdown / 纯文本导出（迁移自 Steam-Text-Editing-Enhancer MIT） ====================

    function bbSerialize(n) {
        if (n.t === 'text') return n.v;
        const kids = n.children.map(bbSerialize).join('');
        if (VOID[n.name]) return '[hr][/hr]';
        let open = '[' + n.name;
        if (n.arg != null) open += '=' + n.arg;
        if (n.attrs) open += ' ' + n.attrs;
        open += ']';
        return open + kids + '[/' + n.name + ']';
    }

    // 导出时无效协议直接丢弃链接
    function mdUrl(u) {
        u = String(u || '').trim();
        if (!u || /^(javascript|data|vbscript):/i.test(u)) return '';
        if (/^(https?:\/\/|steam:\/\/|\/\/)/i.test(u)) return u;
        return 'https://' + u;
    }

    function mdNode(n) {
        if (n.t === 'text') return n.v.replace(/([\\`*_{}\[\]()#+\-.!|])/g, '\\$1');
        switch (n.name) {
            case 'b': return '**' + n.children.map(mdNode).join('') + '**';
            case 'i': return '_' + n.children.map(mdNode).join('') + '_';
            case 'strike': return '~~' + n.children.map(mdNode).join('') + '~~';
            case 'url': {
                const href = mdUrl(n.arg != null ? n.arg : rawInner(n));
                const kids = n.children.map(mdNode).join('');
                if (!href) return kids || '';
                const label = kids || href;
                return label === href ? ('<' + href + '>') : ('[' + label + '](' + href + ')');
            }
            case 'code': return '`' + rawInner(n).replace(/`/g, '\\`') + '`';
            // 列表项内嵌套的列表继续转 Markdown；过滤列表项里携带的纯换行文本
            case '*': return n.children.filter(c => !(c.t === 'text' && !c.v.trim())).map(mdNode).join('');
            case 'list': case 'olist': return '\n' + mdList(n, 0);
            case 'td': case 'th': case 'tr': return n.children.map(mdNode).join('');
            default: return bbSerialize(n); // u/spoiler/noparse 及未知标签原样保留
        }
    }

    // 顶层文本按空行切分成 Markdown 段落
    function mdBlocks(root) {
        let out = '', pending = '';
        const flush = () => { if (pending) { out += pending.trim() + '\n\n'; pending = ''; } };
        for (const ch of root.children) {
            if (ch.t === 'text') {
                const lines = ch.v.split('\n');
                lines.forEach((ln, li) => {
                    if (li === 0) pending += ln;
                    else if (ln === '') flush();
                    else { flush(); pending = ln; }
                });
            } else if (BLOCK_TAGS[ch.name]) { flush(); out += mdBlock(ch); }
            else pending += mdNode(ch);
        }
        flush();
        return out.replace(/\n{3,}/g, '\n\n').trim();
    }

    function mdBlock(n) {
        switch (n.name) {
            case 'h1': case 'h2': case 'h3': {
                const lvl = parseInt(n.name.charAt(1), 10);
                return '#'.repeat(lvl) + ' ' + n.children.map(mdNode).join('').replace(/^#{1,6}\s*/, '').trim() + '\n\n';
            }
            case 'hr': return '---\n\n';
            case 'code': {
                const body = rawInner(n).replace(/^\n/, '').replace(/\n$/, '');
                let fence = '```';
                while (body.indexOf(fence) >= 0) fence += '`';
                return fence + '\n' + body + '\n' + fence + '\n\n';
            }
            case 'quote': {
                const qlines = mdBlocks(n).split('\n');
                return qlines.map(q => '> ' + q).join('\n') + '\n\n';
            }
            case 'list': case 'olist': return mdList(n, 0);
            case 'table': return mdTable(n) + '\n\n';
        }
    }

    function mdList(n, depth) {
        const ordered = n.name === 'olist';
        const indent = '  '.repeat(depth);
        const items = [];
        let cur = null;
        for (const ch of n.children) {
            if (ch.t === 'text') { if (!ch.v.trim()) continue; if (cur) cur.push(ch); else items.push([ch]); }
            else if (ch.name === '*') { cur = [ch]; items.push(cur); }
            else if (ch.name === 'list' || ch.name === 'olist') { if (cur) cur.push(ch); else items.push([ch]); }
            else if (cur) cur.push(ch);
        }
        let out = '';
        items.forEach((item, j) => {
            let first = '', sub = '';
            for (const ik of item) {
                if (ik.t === 'el' && (ik.name === 'list' || ik.name === 'olist')) sub += mdList(ik, depth + 1);
                else first += mdNode(ik);
            }
            let label = ordered ? ((j + 1) + '.') : '-';
            first.split('\n').forEach(line => {
                out += indent + label + ' ' + line + '\n';
                label = '  ';
            });
            out += sub;
        });
        return out;
    }

    function mdTable(n) {
        const rows = [];
        for (const ch of n.children) {
            if (ch.t !== 'el' || ch.name !== 'tr') continue;
            const cur = [];
            for (const cc of ch.children) {
                if (cc.t === 'el' && (cc.name === 'td' || cc.name === 'th')) cur.push({ text: cc.children.map(mdNode).join('') });
            }
            if (cur.length) rows.push(cur);
        }
        if (!rows.length) return '';
        const colCount = Math.max(...rows.map(r => r.length));
        rows.forEach(r => { while (r.length < colCount) r.push({ text: '' }); });
        const ep = s => String(s).replace(/\\.|\|/g, m => m === '|' ? '\\|' : m).replace(/\n/g, '<br>');
        let out = '| ' + rows[0].map(c => c.text || ' ').map(ep).join(' | ') + ' |\n';
        out += '| ' + rows[0].map(() => '---').join(' | ') + ' |\n';
        for (const r of rows.slice(1)) out += '| ' + r.map(c => c.text).map(ep).join(' | ') + ' |\n';
        return out;
    }

    // 导出头部：游戏名 + 商店链接（商店页可取到，社区页回退用标题）
    function withGameHeader(text, isMd) {
        const m = location.pathname.match(/\/app\/(\d+)/);
        const url = m ? 'https://store.steampowered.com/app/' + m[1] + '/' : '';
        const el = document.querySelector('.apphub_AppName');
        const name = el ? el.textContent.trim() : document.title.replace(/ on Steam$/, '').trim();
        let prefix = '';
        if (name) prefix += (isMd ? '# ' : '') + name + '\n';
        if (url) prefix += url + '\n\n';
        return prefix + text;
    }

    function bbToMarkdown(src) {
        if (!src || !src.trim()) return '';
        return withGameHeader(mdBlocks(parseBB(src)), true);
    }

    function bbToPlainText(src) {
        if (!src) return '';
        const body = String(src).replace(/\[\/?[a-zA-Z0-9*]+[^\]]*\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
        return withGameHeader(body, false);
    }

    // ---------- 剪贴板写入（navigator.clipboard 优先，execCommand 兜底） ----------

    function copyToClipboard(text) {
        return new Promise(resolve => {
            const done = ok => resolve(ok);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => done(true), () => copyFallback(text, done));
            } else copyFallback(text, done);
        });
    }

    function copyFallback(text, cb) {
        const ta = document.createElement('textarea');
        try {
            ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
            cb(document.execCommand('copy'));
        } catch (e) { cb(false); }
        finally { if (ta.parentNode) ta.parentNode.removeChild(ta); }
    }

    // 操作反馈气泡（按钮下方出现，约 1.4 秒后消失）
    function hintTip(anchor, text) {
        const old = document.querySelector('.sre-hint');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        const tip = document.createElement('div');
        tip.className = 'sre-hint';
        tip.textContent = text;
        document.body.appendChild(tip);
        const box = (anchor || document.body).getBoundingClientRect();
        const left = box.left + box.width / 2 - tip.offsetWidth / 2;
        tip.style.left = Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
        tip.style.top = (box.bottom + 6) + 'px';
        setTimeout(() => { if (tip.parentNode) tip.parentNode.removeChild(tip); }, 1400);
    }

    // ---------- HTML → BBCode（富文本粘贴用，未知标签展开为内容） ----------

    function htmlToBBCode(html) {
        if (!html) return '';
        let host;
        try { host = new DOMParser().parseFromString(html, 'text/html').body; } catch (e) { return ''; }
        if (!host || !host.querySelector('b,strong,i,em,u,s,strike,del,a,blockquote,pre,ul,ol,table,hr,p,div,h1,h2,h3,h4,h5,h6')) return '';
        return htmlNodeToBB(host).replace(/\u200B/g, '').replace(/\n{3,}/g, '\n\n').trim();
    }

    const HTML_BB_INLINE = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', s: 'strike', strike: 'strike', del: 'strike' };

    function htmlNodeToBB(node) {
        if (node.nodeType === 3) return node.nodeValue.replace(/\s*\n\s*/g, ' ');
        if (node.nodeType !== 1) return '';
        const tag = node.tagName;
        const inner = () => Array.from(node.childNodes).map(htmlNodeToBB).join('');
        if (tag === 'BR') return '\n';
        if (tag === 'HR') return '\n[hr]\n';
        if (tag === 'PRE') return '\n[code]' + node.textContent.replace(/^\n+|\n+$/g, '') + '[/code]\n';
        if (tag === 'BLOCKQUOTE') return '\n[quote]' + inner().trim() + '[/quote]\n';
        if (tag === 'UL' || tag === 'OL') {
            const items = [];
            for (const li of node.children) {
                if (li.tagName !== 'LI') continue;
                let item = '';
                for (const sub of li.childNodes) {
                    if (sub.nodeType === 1 && (sub.tagName === 'UL' || sub.tagName === 'OL')) item += '\n' + htmlNodeToBB(sub).trim();
                    else item += htmlNodeToBB(sub);
                }
                items.push('[*]' + item.trim());
            }
            const t = tag === 'OL' ? 'olist' : 'list';
            return '\n[' + t + ']\n' + items.join('\n') + '\n[/' + t + ']\n';
        }
        if (tag === 'TABLE') {
            let t = '\n[table]\n';
            for (const tr of node.querySelectorAll('tr')) {
                t += '[tr]';
                for (const cell of tr.querySelectorAll('th,td')) {
                    const ct = cell.tagName === 'TH' ? 'th' : 'td';
                    t += '[' + ct + ']' + Array.from(cell.childNodes).map(htmlNodeToBB).join('').trim() + '[/' + ct + ']';
                }
                t += '[/tr]\n';
            }
            return t + '[/table]\n';
        }
        if (/^H[1-6]$/.test(tag)) {
            const lvl = Math.min(+tag.charAt(1), 3);
            return '\n[h' + lvl + ']' + inner().trim() + '[/h' + lvl + ']\n';
        }
        if (tag === 'A') {
            const href = (node.getAttribute('href') || '').trim();
            if (!href || /^(javascript|data|vbscript):/i.test(href)) return inner();
            const url = /^(https?:\/\/|steam:\/\/)/i.test(href) ? href : 'https://' + href.replace(/^\/\//, '');
            return '[url=' + url + ']' + inner() + '[/url]';
        }
        const bb = HTML_BB_INLINE[tag.toLowerCase()];
        if (bb) return '[' + bb + ']' + inner() + '[/' + bb + ']';
        if (tag === 'P' || tag === 'DIV') return '\n' + inner() + '\n';
        return inner();
    }

    // 单输入框样式化弹窗（替代 window.prompt，Esc 取消 / Enter 确定）
    function openPromptDialog(ta, label, onSubmit) {
        const mask = document.createElement('div');
        mask.className = 'sre-dlg-mask';
        mask.innerHTML = '<div class="sre-dlg">' +
            '<div class="sre-dlg-field"><div class="sre-dlg-label">' + label + '</div>' +
            '<input type="text" class="sre-dlg-input" spellcheck="false"></div>' +
            '<div class="sre-dlg-btns"><a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-cancel"><span>取消</span></a>' +
            '<a href="javascript:void(0)" class="sre-dlg-btn sre-dlg-ok"><span>确定</span></a></div></div>';
        document.body.appendChild(mask);
        const input = mask.querySelector('.sre-dlg-input');
        function close() {
            mask.removeEventListener('keydown', onKey, true);
            mask.remove();
            ta.focus();
        }
        function submit() {
            const v = input.value;
            close();
            onSubmit(v);
        }
        function onKey(e) {
            if (e.isComposing || e.keyCode === 229) return;
            if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'Enter') { e.preventDefault(); submit(); }
        }
        mask.addEventListener('keydown', onKey, true);
        mask.querySelectorAll('.sre-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
        mask.querySelector('.sre-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
        mask.querySelector('.sre-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
        mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
        input.focus();
    }

    // ---------- 表格尺寸选择器（最多 9x9） ----------
    let closeGridPop = null;

    function insertTable(ta, rows, cols) {
        let t = '[table]\n[tr]';
        for (let c = 0; c < cols; c++) t += '[th]' + L('表头', 'Header') + (c + 1) + '[/th]';
        t += '[/tr]';
        for (let r = 0; r < rows - 1; r++) {
            t += '\n[tr]';
            for (let c = 0; c < cols; c++) t += '[td]' + L('内容', 'Cell') + '[/td]';
            t += '[/tr]';
        }
        t += '\n[/table]';
        insertBlock(ta, t);
    }

    function openTablePicker(anchor, ta) {
        if (closeGridPop) {
            const same = closeGridPop.anchor === anchor;
            closeGridPop();
            if (same) return;
        }
        const MAX = 9;
        const pop = document.createElement('div');
        pop.className = 'sre-grid-pop';
        pop.innerHTML = '<div class="sre-grid-body"><div class="sre-grid"></div><div class="sre-grid-size"></div></div>';
        const grid = pop.querySelector('.sre-grid');
        grid.style.gridTemplateColumns = 'repeat(' + MAX + ', 14px)';
        const label = pop.querySelector('.sre-grid-size');
        const cells = [];
        let curR = 2, curC = 2;
        function paint() {
            cells.forEach(el => {
                el.className = 'sre-grid-cell' + (+el.dataset.c <= curC && +el.dataset.r <= curR ? ' sre-grid-on' : '');
            });
            label.textContent = curC + ' x ' + curR;
        }
        for (let r = 1; r <= MAX; r++) {
            for (let c = 1; c <= MAX; c++) {
                const cell = document.createElement('div');
                cell.className = 'sre-grid-cell';
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.addEventListener('mousedown', e => e.preventDefault());
                cell.addEventListener('mouseenter', () => { curC = +cell.dataset.c; curR = +cell.dataset.r; paint(); });
                cell.addEventListener('click', () => { close(); insertTable(ta, +cell.dataset.r, +cell.dataset.c); });
                grid.appendChild(cell);
                cells.push(cell);
            }
        }
        paint();
        document.body.appendChild(pop);
        const ar = anchor.getBoundingClientRect();
        pop.style.left = Math.max(8, Math.min(ar.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
        pop.style.top = (ar.bottom + 4 + window.scrollY) + 'px';
        function close() {
            if (closeGridPop === close) closeGridPop = null;
            document.removeEventListener('mousedown', onDoc, true);
            document.removeEventListener('keydown', onEsc, true);
            pop.remove();
        }
        closeGridPop = close;
        close.anchor = anchor;
        function onDoc(e) { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); }
        function onEsc(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } }
        document.addEventListener('mousedown', onDoc, true);
        document.addEventListener('keydown', onEsc, true);
    }

    // ---------- 快捷键：Ctrl+B/I/U、Ctrl+K 链接、Ctrl+Shift+S 剧透、Ctrl+Alt+1/2/3 标题 ----------
    function bindShortcuts(ta) {
        ta.addEventListener('keydown', e => {
            if (e.isComposing || e.keyCode === 229) return; // 中文输入法组合中
            const mod = e.ctrlKey || e.metaKey;
            if (!mod) return;
            const k = String(e.key || '').toLowerCase();
            const run = fn => { e.preventDefault(); e.stopPropagation(); fn(); };
            if (e.shiftKey && !e.altKey && k === 's') run(() => wrapSelection(ta, '[spoiler]', '[/spoiler]', L('防剧透文本', 'Spoiler text')));
            else if (e.altKey && (k === '1' || k === '2' || k === '3')) run(() => wrapSelection(ta, '[h' + k + ']', '[/h' + k + ']', L('标题文本', 'Heading text')));
            else if (!e.shiftKey && !e.altKey && k === 'b') run(() => wrapSelection(ta, '[b]', '[/b]', L('粗体文本', 'Bold text')));
            else if (!e.shiftKey && !e.altKey && k === 'i') run(() => wrapSelection(ta, '[i]', '[/i]', L('斜体文本', 'Italic text')));
            else if (!e.shiftKey && !e.altKey && k === 'u') run(() => wrapSelection(ta, '[u]', '[/u]', L('下划线文本', 'Underlined text')));
            else if (!e.shiftKey && !e.altKey && k === 'k') run(() => openLinkDialog(ta));
        });
    }

    // ---------- 粘贴增强：URL 包选区 / 富文本转 BBCode ----------
    function bindPasteEnhance(ta) {
        ta.addEventListener('paste', e => {
            const cd = e.clipboardData;
            if (!cd) return;
            const text = (cd.getData('text/plain') || '').trim();
            const html = cd.getData('text/html') || '';
            const start = ta.selectionStart, end = ta.selectionEnd;
            if (text && /^(https?:\/\/|steam:\/\/)\S+$/i.test(text) && start !== end) {
                e.preventDefault();
                ta.setRangeText('[url=' + text + ']' + ta.value.slice(start, end) + '[/url]', start, end, 'end');
                afterInsert(ta);
                return;
            }
            if (html && /<(?:b|strong|i|em|u|s|strike|del|a|blockquote|pre|ul|ol|table|hr)\b/i.test(html)) {
                const bb = htmlToBBCode(html);
                if (bb) {
                    e.preventDefault();
                    ta.setRangeText(bb, start, end, 'end');
                    afterInsert(ta);
                }
            }
        });
    }

    // ---------- 草稿自动保存（localStorage，7 天过期） ----------
    const DRAFT_PREFIX = 'sre_draft_';
    const DRAFT_TTL = 7 * 24 * 3600 * 1000;

    function draftKey(ta) {
        return DRAFT_PREFIX + location.hostname + location.pathname + '#' + (ta.id || 'input');
    }

    function saveDraft(ta) {
        try {
            if (document.querySelector('.review_posted_ctn')) return; // 评测已发布成功，不再保存草稿
            const v = ta.value;
            if (!v.trim()) { localStorage.removeItem(draftKey(ta)); return; }
            localStorage.setItem(draftKey(ta), JSON.stringify({ v: v, t: Date.now() }));
        } catch (e) {}
    }

    function loadDraft(ta) {
        try {
            const raw = localStorage.getItem(draftKey(ta));
            if (!raw) return null;
            const o = JSON.parse(raw);
            if (!o || !o.v || Date.now() - (o.t || 0) > DRAFT_TTL) { localStorage.removeItem(draftKey(ta)); return null; }
            return o.v;
        } catch (e) { return null; }
    }

    // 启动时清理过期/损坏草稿，避免存储只增不减
    function gcDrafts() {
        try {
            Object.keys(localStorage).forEach(k => {
                if (k.indexOf(DRAFT_PREFIX) !== 0) return;
                try {
                    const o = JSON.parse(localStorage.getItem(k));
                    if (!o || !o.v || Date.now() - (o.t || 0) > DRAFT_TTL) localStorage.removeItem(k);
                } catch (e) { localStorage.removeItem(k); }
            });
        } catch (e) {}
    }

    // ==================== 字数统计 ====================

    function updateCounter(ta) {
        const counter = ta._sreCounter;
        if (!counter) return;
        const len = ta.value.length;
        counter.textContent = len + ' / ' + CFG.MAX_LEN;
        counter.style.color = len > CFG.MAX_LEN ? '#e58c8c' : (len > CFG.MAX_LEN * 0.9 ? '#e5c58c' : '#8f98a0');
    }

    // ==================== BBCode 预览渲染 ====================

    function escHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // 链接地址白名单校验，拦截 javascript:/data:/vbscript:
    function safeUrl(url) {
        const u = url.trim();
        if (/^(javascript|data|vbscript):/i.test(u)) return '#';
        if (/^(https?:\/\/|\/\/)/i.test(u)) return u;
        return 'http://' + u;
    }

    // 用 BBCode 解析器渲染预览，嵌套标签不会错位
    function renderBBCode(src) {
        return bbAstNode(parseBB(src));
    }

    // root 节点直接展开内容，文本节点统一把换行转 <br>
    function bbAstNode(n) {
        if (n.t === 'text') return escHtml(n.v).replace(/\n/g, '<br>');
        const inner = n.children.map(c => bbAstNode(c)).join('');
        switch (n.name) {
            case 'root': return inner;
            case 'b': return '<b>' + inner + '</b>';
            case 'i': return '<i>' + inner + '</i>';
            case 'u': return '<u>' + inner + '</u>';
            case 'strike': return '<del>' + inner + '</del>';
            case 'h1': return '<h3 class="sre-ph">' + inner + '</h3>';
            case 'h2': return '<h4 class="sre-ph">' + inner + '</h4>';
            case 'h3': return '<h5 class="sre-ph">' + inner + '</h5>';
            case 'url': {
                const href = safeUrl(n.arg != null ? n.arg : rawInner(n));
                const label = inner || escHtml(rawInner(n));
                if (!href || href === '#') return label;
                return '<a class="sre-plink" href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
            }
            case 'code': return '<pre class="sre-pcode">' + escHtml(rawInner(n).replace(/^\n+|\n+$/g, '')) + '</pre>';
            case 'noparse': return escHtml(rawInner(n));
            case 'quote': {
                const head = n.arg
                    ? '<span class="sre-pquote-a">' + L('引用自 ', 'Quoted from ') + escHtml(n.arg) + L('：', ':') + '</span>'
                    : '';
                return '<blockquote class="sre-pquote">' + head + inner + '</blockquote>';
            }
            case 'spoiler': return '<span class="sre-pspoiler" title="' + L('点击显示', 'Click to reveal') + '">' + inner + '</span>';
            case 'list': case 'olist': {
                const tag = n.name === 'olist' ? 'ol' : 'ul';
                const items = n.children.map(item => {
                    if (item.t === 'el' && item.name === '*') return '<li>' + item.children.map(c => bbAstNode(c)).join('') + '</li>';
                    return bbAstNode(item); // groupListItems 已归组，剩余应为嵌套列表
                }).join('');
                return '<' + tag + '>' + items + '</' + tag + '>';
            }
            case 'table': {
                const cls = /noborder/i.test(n.attrs || '') ? ' class="sre-ptable sre-pnoborder"' : ' class="sre-ptable"';
                const eq = /equalcells/i.test(n.attrs || '') ? ' style="width:100%;table-layout:fixed"' : '';
                const body = n.children
                    .filter(c => c.t === 'el' && c.name === 'tr')
                    .map(tr => '<tr>' + tr.children
                        .filter(c => c.t === 'el' && (c.name === 'td' || c.name === 'th'))
                        .map(cell => '<' + cell.name + '>' + cell.children.map(c => bbAstNode(c)).join('') + '</' + cell.name + '>')
                        .join('') + '</tr>')
                    .join('');
                return '<table' + cls + eq + '>' + body + '</table>';
            }
            case 'hr': return '<hr class="sre-phr">';
            default: return inner;
        }
    }

    function updatePreview(ta) {
        const pane = ta._srePreview;
        if (!pane || !pane.classList.contains('sre-open')) return;
        const src = ta.value;
        pane.innerHTML = src.trim() ? renderBBCode(src) : '<div class="sre-pempty">输入内容后这里会实时显示评测的最终效果</div>';
    }

    function togglePreview(ta, btn) {
        const pane = ta._srePreview;
        const open = pane.classList.toggle('sre-open');
        btn.classList.toggle('sre-on', open);
        if (open) updatePreview(ta);
    }

    // 剧透块点击显示（事件委托，无需每次渲染后重新绑定）
    document.addEventListener('click', e => {
        if (e.target && e.target.classList && e.target.classList.contains('sre-pspoiler')) {
            e.target.classList.toggle('sre-reveal');
        }
    });

    // ==================== 商店页控制区重排 ====================
    // 重排后结构：标题 → 说明 → 选项行 → 工具栏 → 输入框 → 字数条 → 提交行 → 预览区；
    // 新版页面（标题内含 .es_review_toggle）标题与说明保持原位，避免破坏 Svelte 组件

    // 精简选项文字（原始文字保留在悬停提示里）
    function shortenOptionLabels(root) {
        const map = {
            AttachedPCHardware: 'PC配置',
            ReviewReceivedCompensation: '免费获取',
            EnableReviewComments: '允许留言'
        };
        Object.entries(map).forEach(([id, text]) => {
            const label = root.querySelector('label[for="' + id + '"]');
            if (label && !label._sreShortened) {
                label.title = label.textContent.replace(/\s+/g, ' ').trim(); // 悬停可看原始完整说明
                label.textContent = text;
                label._sreShortened = true;
            }
        });
    }

    // 好评率进度条：数据源为页面评测总结，取不到时兜底请求 Steam 评测接口；
    // 由每次重排独立调用重试，社区评测编辑页无数据自然跳过
    function insertVoteBar(submitBar, pct, rating, title) {
        if (submitBar.querySelector('.sre-votebar')) return true;
        const submit = submitBar.querySelector('#recommendation_submit');
        if (!submit) return false;
        const voteBar = document.createElement('div');
        voteBar.className = 'sre-votebar sre-votebar-' + rating;
        voteBar.title = title;
        voteBar.innerHTML = '<div class="sre-votebar-track"><div class="sre-votebar-fill"></div></div>' +
            '<span class="sre-votebar-label">' + pct + '%</span>';
        submitBar.insertBefore(voteBar, submit);
        // 动效：等插入渲染后下一帧再展开，宽度过渡生效
        const fill = voteBar.querySelector('.sre-votebar-fill');
        requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = pct + '%'; }));
        return true;
    }

    function buildVoteBar(submitBar) {
        if (submitBar.querySelector('.sre-votebar')) return;
        // 1) 页面评测总结：百分比在 .summary.column 容器文本里，档位取 .game_review_summary 的 class
        const summaryEl = document.querySelector('.game_review_summary');
        if (summaryEl) {
            const summaryBox = summaryEl.closest('.summary') || summaryEl.parentNode;
            const summaryTip = (summaryEl.getAttribute('data-tooltip-html') || summaryBox.textContent || '').trim();
            const pctMatch = summaryTip.match(/(\d+)\s*%/);
            if (pctMatch) {
                const cls = summaryEl.className || '';
                const rating = /mixed/i.test(cls) ? 'mixed' : (/negative/i.test(cls) ? 'negative' : 'positive');
                if (insertVoteBar(submitBar, Math.min(100, parseInt(pctMatch[1], 10)), rating,
                    summaryTip.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '))) return;
            }
        }
        // 2) 兜底：Steam 评测接口 appreviews
        if (submitBar._sreApiTried) return;
        submitBar._sreApiTried = true;
        const appMatch = location.pathname.match(/\/app\/(\d+)/);
        if (!appMatch) return;
        fetch('https://store.steampowered.com/appreviews/' + appMatch[1] +
            '?json=1&num_per_page=0&language=' + (ZH ? 'schinese' : 'english') + '&purchase_type=all')
            .then(r => r.json())
            .then(d => {
                const qs = d && d.query_summary;
                if (!qs || !qs.total_reviews) return;
                const pct = Math.min(100, parseInt(qs.positive_percentual, 10) || 0);
                const rating = qs.review_score >= 7 ? 'positive' : (qs.review_score >= 6 ? 'mixed' : 'negative');
                insertVoteBar(submitBar, pct, rating, (qs.review_score_desc || '') + ' ' + pct + '%');
            })
            .catch(() => { submitBar._sreApiTried = false; }); // 失败允许下次重试
    }

    function arrangeStoreControls(ta) {
        const wrap = ta.closest('.sre-wrap');
        if (!wrap) return;
        // 控制区必须与评测框同属 #review_create，避免误抓其他区域的同名结构
        const scope = ta.closest('#review_create') || document;

        // 幂等可反复重试（Steam 渐进式渲染，各部件允许分批搬移）；
        // 新版页面标题含 Svelte 组件的展开/收起按钮，保持标题与说明文字原位不动
        const h2 = scope.querySelector('h2');
        const svelteMode = !!(h2 && h2.querySelector('.es_review_toggle'));
        let desc = scope.querySelector('#review_describe');
        if (svelteMode) {
            desc = null; // Svelte 模式：标题与说明文字都留在 Steam 原始位置
        } else {
            if (h2 && !wrap.contains(h2)) {
                wrap.querySelectorAll('h2').forEach(x => x.remove());
                wrap.insertBefore(h2, wrap.firstChild);
            }
            if (desc && !wrap.contains(desc)) {
                wrap.querySelectorAll('#review_describe').forEach(x => x.remove());
                wrap.insertBefore(desc, wrap.contains(h2) ? h2.nextSibling : wrap.firstChild);
            }
        }

        // 选项行：各组 controlblock 直接搬进选项行，并用内联样式强制水平排列
        const controls = scope.querySelector('.review_controls');
        if (controls && !wrap.contains(controls)) {
            const subctns = controls.querySelectorAll('.review_controls_subctn');
            if (subctns.length) {
                let optionsRow = wrap.querySelector('.sre-options-row');
                if (!optionsRow) {
                    optionsRow = document.createElement('div');
                    optionsRow.className = 'sre-options-row';
                    wrap.insertBefore(optionsRow, wrap.contains(desc) ? desc.nextSibling : wrap.firstChild);
                }
                subctns.forEach(s => {
                    s.querySelectorAll('.controlblock').forEach(el => {
                        el.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:0;padding:0;white-space:nowrap;';
                        // 若 controlblock 内还有单个包裹层，一并水平化
                        if (el.children.length === 1) {
                            el.children[0].style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:0;padding:0;white-space:nowrap;';
                        }
                        optionsRow.appendChild(el);
                    });
                });
            }
        }

        // 提交行（是/否 + 更新评测）放到预览区上方；元素在 div.controls > .review_controls_row 中
        if (!wrap._sreInboxBuilt) {
            const row = scope.querySelector('.review_controls_row');
            const voteCtn = row && row.querySelector('#VoteUpDownBtnCtn');
            const submit = row && row.querySelector('#recommendation_submit');
            if (voteCtn && submit) {
                const submitBar = document.createElement('div');
                submitBar.className = 'sre-submitbar';
                const vote = document.createElement('span');
                vote.className = 'sre-vote';
                vote.appendChild(voteCtn);
                submitBar.appendChild(vote);
                submitBar.appendChild(submit);
                const preview = ta._srePreview;
                if (preview && wrap.contains(preview)) wrap.insertBefore(submitBar, preview);
                else wrap.appendChild(submitBar);
                wrap._sreInboxBuilt = true;
            }
        }

        // subctn 可能先以空壳出现、文字稍后才填入，每次都补跑一遍短标签处理（幂等）
        const optionsRow = wrap.querySelector('.sre-options-row');
        if (optionsRow) shortenOptionLabels(optionsRow);

        // 好评率进度条：每次重排都尝试补插（评测总结晚于提交行渲染的场景）
        const submitBar = wrap.querySelector('.sre-submitbar');
        if (submitBar) buildVoteBar(submitBar);

        // 头像上移：缩小后绝对定位到说明文字左侧，编辑区自然恢复全宽（幂等重应用）
        const avatarBlock = scope.querySelector('.avatar_block');
        const reviewSection = ta.closest('.es_review_section');
        if (avatarBlock && reviewSection && avatarBlock.offsetWidth > 0) {
            const avatarDesc = reviewSection.querySelector('#review_describe');
            if (avatarDesc && !wrap.contains(avatarDesc)) {
                // Steam 在此区域按原始尺寸渲染头像，会压到下方编辑区，缩小为标准 40px
                const avatarBox = avatarBlock.querySelector('.avatar');
                const avatarImg = avatarBlock.querySelector('img');
                if (avatarBox) { avatarBox.style.width = '40px'; avatarBox.style.height = '40px'; avatarBox.classList.add('sre-avatar-ring'); }
                if (avatarImg) { avatarImg.style.width = '40px'; avatarImg.style.height = '40px'; }
                const pad = avatarBlock.offsetWidth + 12; // 缩小后实测宽度，含边框
                reviewSection.style.position = 'relative';
                avatarBlock.style.cssText = 'position:absolute;left:0;top:0;float:none;margin:0';
                avatarDesc.style.paddingLeft = pad + 'px';
                avatarDesc.style.minHeight = (avatarBlock.offsetHeight + 8) + 'px'; // 适当加高头像行，留出呼吸空间
            }
        }

        // 编辑器宽度：清掉 .content 为右侧列预留的边距后，按实测设置像素宽度，与预览开关无关
        if (!wrap._sreWidthFixed) {
            const contentBox = ta.closest('.content');
            if (contentBox) {
                const cs = getComputedStyle(contentBox);
                if (parseFloat(cs.marginRight) > 2 || cs.float !== 'none' || cs.display === 'inline-block') {
                    contentBox.style.marginRight = '0';
                    contentBox.style.float = 'none';
                    contentBox.style.width = 'auto';
                }
            }
            const outer = ta.closest('.es_review_section') || ta.closest('#review_create') || scope;
            if (outer && outer.clientWidth > 300) {
                const or = outer.getBoundingClientRect();
                const wr = wrap.getBoundingClientRect();
                const w = Math.round(or.right - wr.left - 2);
                if (w > 300 && w > wr.width) wrap.style.width = w + 'px';
            }
            wrap._sreWidthFixed = true;
        }

        // 原控制区内容搬完后整体隐藏，保证编辑器右侧不留任何东西
        const controlsBox = scope.querySelector('.controls');
        if (controlsBox && wrap._sreInboxBuilt &&
            !(controls && controls.querySelector('.review_controls_subctn .controlblock'))) {
            controlsBox.style.display = 'none';
        }
    }

    // ==================== 工具栏 UI ====================

    const STYLE = `
.sre-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:4px;background:linear-gradient(180deg,#2e3843,#242e39);
border:1px solid #3d4450;border-bottom:none;border-radius:6px 6px 0 0;padding:5px 8px;margin-bottom:-1px;
font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif;user-select:none}
.sre-toolbar .sre-sep{width:1px;height:18px;background:#4b5563;margin:0 4px}
.sre-toolbar button{background:transparent;border:1px solid transparent;border-radius:3px;color:#c6d4df;
font-size:12px;line-height:1;padding:4px 8px;cursor:pointer;font-family:inherit}
.sre-toolbar button:hover{background:#3d5975;color:#fff;border-color:#5c8f3e}
.sre-toolbar button:active{background:#2a475e}
.sre-toolbar .sre-bold{font-weight:bold;font-family:Georgia,serif}
.sre-toolbar .sre-italic{font-style:italic;font-family:Georgia,serif}
.sre-toolbar .sre-underline{text-decoration:underline}
.sre-toolbar .sre-strike{text-decoration:line-through}
.sre-toolbar .sre-h1{font-size:15px;font-weight:bold}
.sre-toolbar .sre-h2{font-size:13px;font-weight:bold}
.sre-toolbar .sre-h3{font-size:12px;font-weight:bold}
.sre-countbar{display:flex;justify-content:flex-end;background:#242e39;border:1px solid #3d4450;border-top:none;
border-radius:0 0 6px 6px;padding:2px 10px 4px}
.sre-count{font-size:11px;color:#8f98a0;font-family:inherit}
.sre-toolbar .sre-on{background:#417a2b;border-color:#5c8f3e;color:#d3f0bd}
/* 预览区（模仿 Steam 评测的深色渲染样式） */
.sre-preview{display:none;background:#16202d;border:1px solid #32455f;border-radius:6px;margin-top:8px;padding:14px 18px;
color:#c6d4df;font-size:13px;line-height:1.7;font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif;overflow-x:auto}
.sre-preview.sre-open{display:block}
.sre-preview h3.sre-ph{font-size:17px;color:#fff;font-weight:bold;margin:10px 0 6px}
.sre-preview h4.sre-ph{font-size:15px;color:#d0d8e0;font-weight:bold;margin:8px 0 5px}
.sre-preview h5.sre-ph{font-size:13px;color:#b8c2cc;font-weight:bold;margin:7px 0 4px}
.sre-preview .sre-plink{color:#66c0f4;text-decoration:none}
.sre-preview .sre-plink:hover{text-decoration:underline}
.sre-preview .sre-phr{border:none;border-top:1px solid #32455f;margin:12px 0}
.sre-preview .sre-pquote{border-left:3px solid #4c6b8a;background:#1e2834;margin:8px 0;padding:6px 12px;color:#9aa8b4;font-size:12px}
.sre-preview .sre-pquote .sre-pquote-a{display:block;color:#66c0f4;font-size:11px;margin-bottom:3px}
.sre-preview .sre-pspoiler{background:#101822;color:transparent;border-radius:3px;padding:0 4px;cursor:pointer}
.sre-preview .sre-pspoiler.sre-reveal{background:transparent;color:inherit;cursor:default}
.sre-preview .sre-pcode{background:#101822;border:1px solid #32455f;border-radius:3px;padding:8px 12px;
font-family:Consolas,monospace;font-size:12px;color:#d3e0d3;overflow-x:auto;margin:8px 0;white-space:pre-wrap}
.sre-preview .sre-ptable{border-collapse:collapse;margin:8px 0}
.sre-preview .sre-ptable th,.sre-preview .sre-ptable td{border:1px solid #32455f;padding:4px 10px;font-size:12px}
.sre-preview .sre-ptable th{background:#1e2834;color:#fff;font-weight:bold}
.sre-preview .sre-ptable.sre-pnoborder th,.sre-preview .sre-ptable.sre-pnoborder td{border:none}
.sre-preview ul,.sre-preview ol{margin:6px 0;padding-left:26px}
.sre-preview .sre-pempty{color:#56697a;font-size:12px;text-align:center;padding:6px 0}
/* 说明文字（标题下方，全宽） */
.sre-wrap #review_describe{font-size:12px;color:#8f98a0;line-height:1.6;margin:0 0 6px}
.sre-wrap #review_describe a{color:#66c0f4}
/* 选项行（说明文字下方，严格一行，不换行） */
.sre-wrap .sre-options-row{display:flex!important;flex-wrap:nowrap!important;align-items:center;
gap:2px 12px;font-size:12px;margin:0 0 8px;white-space:nowrap}
/* 覆盖 Steam 自带的宽度与浮动，避免选项被压到换行堆叠 */
.sre-wrap .sre-options-row .review_controls_subctn{display:flex!important;flex-wrap:nowrap!important;
align-items:center;gap:2px 12px;margin:0!important;padding:0!important;border:none!important;
background:none!important;float:none!important;width:auto!important;max-width:none!important;min-width:0}
.sre-wrap .sre-options-row .review_controls_subctn::after{content:none!important}
.sre-wrap .sre-options-row .controlblock{margin:0!important;padding:0!important;white-space:nowrap;
float:none!important;width:auto!important;max-width:none!important;display:flex!important;
align-items:center;gap:6px}
.sre-wrap .sre-options-row label{white-space:nowrap;cursor:pointer}
.sre-wrap .sre-options-row select{font-size:12px;width:auto!important;max-width:120px;min-width:0}
/* 移入编辑器顶部的标题 */
.sre-wrap h2{margin:0 0 4px;font-size:16px;color:#fff;font-weight:normal}
.sre-wrap h2 .btnv6_lightblue_blue{vertical-align:middle}
/* 输入框：宽度跟随容器撑满外层，高度可拖拽调整 */
.sre-wrap{max-width:100%}
.sre-wrap .sre-ta-box{position:relative}
/* border-box 让 width:100% 含内边距边框，否则输入框超宽、拖拽手柄被裁出可视区 */
.sre-wrap .sre-ta-box textarea{display:block;width:100%!important;max-width:100%!important;min-width:0;
box-sizing:border-box!important;resize:vertical!important;overflow:auto!important;min-height:160px}
/* 提交行：推荐 是/否（左） + 更新评测按钮（右），位于预览区上方 */
.sre-submitbar{display:flex;justify-content:space-between;align-items:center;gap:10px;
background:#242e39;border:1px solid #3d4450;border-radius:6px;margin-top:8px;padding:6px 10px}
.sre-submitbar .sre-vote{display:flex;align-items:center;gap:6px}
.sre-submitbar #recommendation_submit{background:linear-gradient(135deg,#75b022 5%,#58851b 95%);border-radius:2px;
padding:3px 14px;cursor:pointer;font-size:12px}
.sre-submitbar #recommendation_submit span{color:#d2efa9;font-size:12px}
.sre-submitbar #recommendation_submit:hover{filter:brightness(1.15)}
/* 表格尺寸选择器（迁移自 Steam-Text-Editing-Enhancer，最多 9x9） */
.sre-grid-pop{position:absolute;z-index:2147483001;background:#2e3843;border:1px solid #3d4450;border-radius:4px;
box-shadow:0 4px 12px rgba(0,0,0,.5)}
.sre-grid-body{padding:10px 10px 6px}
.sre-grid{display:grid;gap:2px}
.sre-grid-cell{width:14px;height:14px;box-sizing:border-box;background:#1e2834;border:1px solid #3d4450;cursor:pointer}
.sre-grid-cell.sre-grid-on{background:#66c0f4;border-color:#66c0f4}
.sre-grid-size{margin-top:6px;line-height:1;text-align:center;color:#8f98a0;font-size:11px}
/* 链接对话框（样式化弹窗，替代 window.prompt） */
.sre-dlg-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(20,26,33,.7);
display:flex;align-items:center;justify-content:center}
.sre-dlg{background:#2e3843;border:1px solid #3d4450;border-radius:6px;padding:16px 18px;width:320px;
box-shadow:0 8px 24px rgba(0,0,0,.6)}
.sre-dlg-field{margin-bottom:10px}
.sre-dlg-label{font-size:12px;color:#8f98a0;margin-bottom:4px}
.sre-dlg-input{width:100%;box-sizing:border-box;background:#1e2834;border:1px solid #3d4450;border-radius:3px;
color:#c6d4df;font-size:13px;padding:6px 8px;outline:none;font-family:inherit}
.sre-dlg-input:focus{border-color:#66c0f4}
.sre-dlg-err{font-size:11px;color:#8f98a0;margin:-4px 0 10px}
.sre-dlg-err-on{color:#e58c8c}
.sre-dlg-btns{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}
.sre-dlg-btn{border-radius:2px;padding:5px 14px;font-size:12px;cursor:pointer}
.sre-dlg-btn span{pointer-events:none}
.sre-dlg-cancel{background:#3d4450;color:#c6d4df}
.sre-dlg-ok{background:linear-gradient(135deg,#75b022 5%,#58851b 95%);color:#d2efa9}
/* Markdown 转换对话框（MD转Steam 按钮） */
.sre-dlg-wide{width:560px;max-width:90vw}
.sre-dlg-ta{width:100%;height:180px;box-sizing:border-box;background:#1b2838;border:1px solid #3d4450;
border-radius:3px;color:#c6d4df;font-family:Consolas,monospace;font-size:12px;padding:8px;outline:none;resize:vertical}
.sre-dlg-ta:focus{border-color:#66c0f4}
/* 草稿恢复提示条 */
.sre-draftbar{display:flex;align-items:center;justify-content:space-between;background:#2e3843;
border:1px solid #3d4450;border-radius:4px;padding:6px 10px;margin:6px 0 0;font-size:12px;color:#c6d4df}
.sre-draftbar a{color:#66c0f4;cursor:pointer;margin-left:10px}
/* 操作反馈气泡（复制成功/失败等，1.4 秒自动消失） */
.sre-hint{position:fixed;z-index:2147483002;background:#3d4450;border:1px solid #4b5563;color:#d8e0e8;
font-size:12px;line-height:1;padding:6px 10px;border-radius:3px;box-shadow:0 2px 8px rgba(0,0,0,.5);
pointer-events:none;font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif}
/* 头像描边 + 悬停发光特效（Steam 蓝，柔和光晕） */
.sre-avatar-ring{border-radius:3px;box-shadow:0 0 0 1px #223c53,0 0 8px rgba(102,192,244,.35);
transition:box-shadow .25s ease,transform .25s ease;cursor:pointer}
.sre-avatar-ring:hover{box-shadow:0 0 0 1px #66c0f4,0 0 14px rgba(102,192,244,.65);transform:scale(1.06)}
.sre-avatar-ring img{display:block;border-radius:2px}
/* 好评率进度条（提交行中间，是/否 与 更新按钮 之间） */
.sre-votebar{flex:1;display:flex;align-items:center;gap:8px;margin:0 14px;min-width:0}
.sre-votebar-track{flex:1;height:8px;background:#1e2834;border:1px solid #3d4450;border-radius:4px;overflow:hidden}
.sre-votebar-fill{height:100%;width:0;border-radius:4px;transition:width .8s ease-out}
.sre-votebar-positive .sre-votebar-fill{background:linear-gradient(90deg,#4c6b22,#75b022 60%,#8fd455)}
.sre-votebar-mixed .sre-votebar-fill{background:linear-gradient(90deg,#6d5b1e,#a38b2d 60%,#d3b74a)}
.sre-votebar-negative .sre-votebar-fill{background:linear-gradient(90deg,#5e2626,#a24c4c 60%,#d26a6a)}
.sre-votebar-label{font-size:12px;white-space:nowrap}
.sre-votebar-positive .sre-votebar-label{color:#8fd455}
.sre-votebar-mixed .sre-votebar-label{color:#e5c58c}
.sre-votebar-negative .sre-votebar-label{color:#e58c8c}
`;

    function injectStyle() {
        if (document.getElementById('sre-style')) return;
        const style = document.createElement('style');
        style.id = 'sre-style';
        style.textContent = STYLE;
        document.head.appendChild(style);
    }

    function buildToolbar(ta) {
        const bar = document.createElement('div');
        bar.className = 'sre-toolbar';

        BUTTONS.forEach(b => {
            if (b.sep) {
                const sep = document.createElement('span');
                sep.className = 'sre-sep';
                bar.appendChild(sep);
                return;
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = b.label;
            // 悬停提示：附上标签预览（prompt 类按钮无固定标签则省略括号）
            const hint = b.open || (b.block ? b.block.split('\n')[0] : '');
            btn.title = b.title + (hint ? '（' + hint + '…）' : '');
            if (b.bold) btn.classList.add('sre-bold');
            if (b.italic) btn.classList.add('sre-italic');
            if (b.underline) btn.classList.add('sre-underline');
            if (b.strike) btn.classList.add('sre-strike');
            if (b.label.startsWith('H')) btn.classList.add('sre-' + b.label.toLowerCase());
            btn.addEventListener('mousedown', e => e.preventDefault()); // 防止抢走输入框选区
            btn.addEventListener('click', () => {
                if (b.preview) togglePreview(ta, btn);
                else if (b.table) openTablePicker(btn, ta);
                else if (b.copy) {
                    const txt = b.copy === 'md' ? bbToMarkdown(ta.value) : bbToPlainText(ta.value);
                    copyToClipboard(txt).then(ok => hintTip(btn, ok ? L('复制成功', 'Copied') : L('复制失败', 'Copy failed')));
                }
                else if (b.list) insertBlock(ta, buildListBlock(ta, b.list));
                else if (b.block) insertBlock(ta, b.block);
                else if (b.prompt) handlePrompt(ta, b.prompt);
                else wrapSelection(ta, b.open, b.close, b.ph || '');
            });
            bar.appendChild(btn);
        });

        const countBar = document.createElement('div');
        countBar.className = 'sre-countbar';
        countBar.innerHTML = '<span class="sre-count"></span>';

        // 预览区（点「👁 预览」显示，实时同步）
        const preview = document.createElement('div');
        preview.className = 'sre-preview';

        // 包一层容器，把工具栏 / 输入框 / 字数条 / 预览区按顺序排列
        const wrap = document.createElement('div');
        wrap.className = 'sre-wrap';
        ta.parentNode.insertBefore(wrap, ta);
        wrap.appendChild(bar);
        // 输入框外层定位容器
        const taBox = document.createElement('div');
        taBox.className = 'sre-ta-box';
        wrap.appendChild(taBox);
        taBox.appendChild(ta);
        wrap.appendChild(countBar);
        wrap.appendChild(preview);

        ta._sreToolbar = bar;
        ta._sreCounter = countBar.querySelector('.sre-count');
        ta._srePreview = preview;
        ta.addEventListener('input', () => {
            updateCounter(ta);
            updatePreview(ta);
            // 草稿保存防抖：避免长评测时每个按键写一次 localStorage
            clearTimeout(ta._sreSaveTimer);
            ta._sreSaveTimer = setTimeout(() => saveDraft(ta), CFG.DRAFT_DEBOUNCE);
        });
        bindPasteEnhance(ta);
        bindShortcuts(ta);
        updateCounter(ta);

        // 草稿恢复：仅输入框为空时自动填入，避免覆盖 Steam 预填的已发布评测
        gcDrafts();
        const draft = ta.value.trim() ? null : loadDraft(ta);
        if (draft) {
            ta.value = draft;
            const dbar = document.createElement('div');
            dbar.className = 'sre-draftbar';
            dbar.innerHTML = '<span>' + L('已自动恢复之前未发布的草稿', 'Unpublished draft restored') + '</span>';
            const drop = document.createElement('a');
            drop.textContent = L('放弃草稿', 'Discard');
            drop.addEventListener('click', () => {
                try { localStorage.removeItem(draftKey(ta)); } catch (e) {}
                dbar.remove();
            });
            dbar.appendChild(drop);
            wrap.insertBefore(dbar, countBar);
            updateCounter(ta);
        }
        return bar;
    }

    // ==================== 注入目标 ====================

    // 评测输入框：store 页 #game_recommendation / 社区评测编辑页 #ReviewEditTextArea
    const TARGETS = ['#game_recommendation', '#ReviewEditTextArea'];

    function tryInject() {
        // 发布成功（.review_posted_ctn 出现）时清掉对应草稿
        if (document.querySelector('.review_posted_ctn')) {
            const ta = document.querySelector('#game_recommendation');
            if (ta) { try { localStorage.removeItem(draftKey(ta)); } catch (e) {} }
        }
        TARGETS.forEach(sel => {
            const ta = document.querySelector(sel);
            if (!ta) return;
            if (!ta._sreToolbar) {
                injectStyle();
                buildToolbar(ta);
            }
            // 重排允许未完成时反复重试（Steam 渐进式渲染的场景）
            if (sel === '#game_recommendation') arrangeWhenSafe(ta);
        });
    }

    let _sreArmDone = false;

    // 只有编辑器显示后才重排（Steam 异步初始化完成前搬移 DOM 会出问题）；
    // 隐藏时先挂「编辑评测」点击监听，点开后再延迟重排
    function arrangeWhenSafe(ta) {
        const container = ta.closest('#review_container');
        if (!container || getComputedStyle(container).display !== 'none') {
            try { arrangeStoreControls(ta); } catch (e) { /* 单次重排失败不影响其他功能 */ }
            return;
        }
        armArrangeOnEditClick();
    }

    function armArrangeOnEditClick() {
        if (_sreArmDone) return;
        const success = document.getElementById('recommendation_success');
        const btn = success && success.querySelector('#recommendation_submit');
        if (!btn) return;
        _sreArmDone = true;
        btn.addEventListener('click', () => {
            [400, 1500].forEach(delay => setTimeout(() => {
                const t = document.querySelector('#game_recommendation');
                if (t) { try { arrangeStoreControls(t); } catch (e) { /* 忽略 */ } }
            }, delay));
        }, { once: true });
    }

    function startObserver() {
        let timer = null;
        const observer = new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(tryInject, CFG.OBS_DEBOUNCE);
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    // ==================== 启动 ====================

    function main() {
        if (window.top !== window.self) return; // @noframes 双保险
        tryInject();
        startObserver();
        // 页面卸载时把还在防抖等待中的草稿立即写入，避免关闭页面丢草稿
        window.addEventListener('pagehide', () => {
            TARGETS.forEach(sel => {
                const ta = document.querySelector(sel);
                if (!ta || !ta._sreToolbar || !ta._sreSaveTimer) return;
                clearTimeout(ta._sreSaveTimer);
                saveDraft(ta);
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', main);
    } else {
        main();
    }
})();
