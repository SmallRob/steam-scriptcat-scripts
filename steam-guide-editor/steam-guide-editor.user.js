// ==UserScript==
// @name         Steam 指南编辑器
// @namespace    https://steamkit.cn/
// @version      1.1.3
// @description  Steam 指南写作全能助手：BBCode 工具栏+实时预览、Markdown 互转、富文本粘贴、AI 润色/校对/撰写（DeepSeek 等，标签原样保留）、图片拖放上传与草稿保护。免 F12，中英自适应。
// @author       SmallRob
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2264%22%20height%3D%2264%22%20viewBox%3D%220%200%2064%2064%22%3E%20%3Cdefs%3E%20%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%20%3Cstop%20offset%3D%220%22%20stop-color%3D%22%238b5cf6%22%2F%3E%20%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%233b82f6%22%2F%3E%20%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2306b6d4%22%2F%3E%20%3C%2FlinearGradient%3E%20%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%20%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23ffffff%22%2F%3E%20%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23dbeafe%22%2F%3E%20%3C%2FlinearGradient%3E%20%3C%2Fdefs%3E%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22url%28%23bg%29%22%2F%3E%20%3Crect%20x%3D%2211%22%20y%3D%229%22%20width%3D%2232%22%20height%3D%2246%22%20rx%3D%225%22%20fill%3D%22url%28%23paper%29%22%2F%3E%20%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%2218%22%20height%3D%224.4%22%20rx%3D%222.2%22%20fill%3D%22url%28%23bg%29%22%2F%3E%20%3Ccircle%20cx%3D%2214%22%20cy%3D%2227%22%20r%3D%221.15%22%20fill%3D%22%2306b6d4%22%2F%3E%20%3Ccircle%20cx%3D%2214%22%20cy%3D%2233%22%20r%3D%221.15%22%20fill%3D%22%2306b6d4%22%2F%3E%20%3Ccircle%20cx%3D%2214%22%20cy%3D%2239%22%20r%3D%221.15%22%20fill%3D%22%2306b6d4%22%2F%3E%20%3Crect%20x%3D%2217.5%22%20y%3D%2225.9%22%20width%3D%2221%22%20height%3D%222.2%22%20rx%3D%221.1%22%20fill%3D%22%2393c5fd%22%2F%3E%20%3Crect%20x%3D%2217.5%22%20y%3D%2231.9%22%20width%3D%2221%22%20height%3D%222.2%22%20rx%3D%221.1%22%20fill%3D%22%2393c5fd%22%2F%3E%20%3Crect%20x%3D%2217.5%22%20y%3D%2237.9%22%20width%3D%2214%22%20height%3D%222.2%22%20rx%3D%221.1%22%20fill%3D%22%2393c5fd%22%2F%3E%20%3Cg%20transform%3D%22rotate%2838%2046%2044%29%22%3E%20%3Crect%20x%3D%2243%22%20y%3D%2229%22%20width%3D%226%22%20height%3D%2221%22%20rx%3D%221.5%22%20fill%3D%22%23ffffff%22%2F%3E%20%3Crect%20x%3D%2243%22%20y%3D%2229%22%20width%3D%226%22%20height%3D%223.5%22%20rx%3D%221.5%22%20fill%3D%22%23fde68a%22%2F%3E%20%3Cpath%20d%3D%22M43%2050h6l-3%205z%22%20fill%3D%22%23fbbf24%22%2F%3E%20%3Cpath%20d%3D%22M45.2%2052.4l1.1%201.8%201.1-1.8z%22%20fill%3D%22%231f2937%22%2F%3E%20%3C%2Fg%3E%20%3Cpath%20d%3D%22M50%206.5l1.9%205%205%201.9-5%201.9-1.9%205-1.9-5-5-1.9%205-1.9z%22%20fill%3D%22%23ffffff%22%2F%3E%20%3C%2Fsvg%3E
// @match        https://steamcommunity.com/sharedfiles/editguidesubsection/*
// @match        https://steamcommunity.com/sharedfiles/editguide/*
// @grant        GM_xmlhttpRequest
// @connect      api.deepseek.com
// @connect      open.bigmodel.cn
// @connect      dashscope.aliyuncs.com
// @connect      api.moonshot.cn
// @connect      api.minimaxi.com
// @connect      api.openai.com
// @run-at       document-idle
// @noframes
// @license      MIT
// @tag          Steam
// @homepageURL  https://steamkit.cn/
// ==/UserScript==

/*
 * Steam 指南编辑器（SmallRob）
 *
 * 参考脚本 / 项目（功能与实现思路来源，在此致谢）：
 *   1. NASGE — Not A Steam Guide Editor  https://github.com/JohnS3248/NASGE （MIT）
 *      所见即所得编辑、章节草稿持久化、图片上传队列与图库插入 [previewimg] 的思路。
 *   2. Steam-Text-Editing-Enhancer     https://github.com/beerleexc/Steam-Text-Editing-Enhancer （MIT）
 *      BBCode 词法/语法解析器、工具栏、快捷键、Markdown↔BBCode 双向转换、富文本粘贴转 BBCode。
 *   3. 本仓 steam-showcase-uploader/steam-showcase-uploader.user.js
 *      指南图片上传通道（抓 manageguide 的 PreviewFileUpload 表单 → 隐藏 iframe 提交 → 读 previewid[]）、
 *      图片格式嗅探 / 尺寸处理 / 转码压缩。
 *   4. 本仓 steam-recommend-editor/steam-recommend-editor.js
 *      BBCode 工具栏与预览渲染、样式化对话框、表格选择器、草稿恢复、Steam 页面语言自适应、中英文案。
 *   5. 本仓 scripts-tools/data-reader.js 与 scripts-tools/markdown-reader.js
 *      分段解析 / 让出主线程（大段粘贴不冻结页面）、安全 HTML 转义与 Markdown 渲染思路。
 *   6. 本仓 steam-ai-agent/steam-ai-agent.user.js
 *      AI 接入范式：OpenAI 兼容 /chat/completions + GM_xmlhttpRequest / @connect、Bearer Key
 *      仅存本机、模型白名单与响应解析；AI 润色严格保留 BBCode 标签即由此约定。
 *   7. Steam 官方指南 BBCode 语法（h1-h3 / b / i / u / strike / spoiler / quote / code / noparse / list /
 *      olist / [*] / table / tr / th / td / url / hr / previewimg）与 guide-bbcode.js 的预览语义。
 *
 * 页面适配：
 *   · /sharedfiles/editguidesubsection/  主界面：完整工具栏 + 实时预览 + 传图 + 草稿
 *   · /sharedfiles/editguide/            创建/编辑指南基本信息页：标题与简介草稿自动保存与恢复
 */

(function () {
  'use strict';

  // ==SGE-PURE-BEGIN==
  // 纯函数区（测试经此切片在 Node vm 中加载，勿在此区引用 DOM 或浏览器全局对象）
  const MAX_LEN = 8000;                       // 单章节字节上限（Steam 服务端按 UTF-8 字节算，Failure code 8 即超限）
  const MAX_IMAGE = 2 * 1024 * 1024;          // 指南图片库单图 2 MB 上限
  const DRAFT_TTL = 14 * 24 * 3600 * 1000;    // 草稿保留 14 天

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // UTF-8 字节数：Steam 指南章节的真实上限是 8000 字节，中文按 3 字节算。
  // 不依赖 TextEncoder（纯函数区在 Node vm 里加载，环境只有 URL/console）。
  function utf8Bytes(s) {
    const str = String(s == null ? '' : s);
    let n = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        const lo = str.charCodeAt(i + 1);
        if (lo >= 0xDC00 && lo <= 0xDFFF) { n += 4; i++; } else n += 3;
      } else n += 3;
    }
    return n;
  }

  function safeHref(value) {
    let s = String(value == null ? '' : value).trim();
    if (!s) return '';
    if (/^(javascript|data|vbscript):/i.test(s)) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
    try {
      const u = new URL(s);
      if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'steam:') return u.href;
    } catch (e) { /* 无效地址 */ }
    return '';
  }

  function youtubeId(value) {
    let s = String(value || '').trim();
    let m;
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    try {
      const u = new URL(s);
      const host = u.hostname.replace(/^(www|m|music)\./, '');
      if (host === 'youtu.be') m = u.pathname.slice(1);
      else if (host === 'youtube.com') m = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1];
      return m && /^[A-Za-z0-9_-]{6,20}$/.test(m) ? m : '';
    } catch (e) { return ''; }
  }

  function linkify(line) {
    const re = /\bhttps?:\/\/[^\s<>"'\]]+/gi;
    let out = '', last = 0, m;
    while ((m = re.exec(line))) {
      out += escHtml(line.slice(last, m.index));
      let url = m[0], trail = '';
      const tm = url.match(/[),.;:!?，。；：！？、）】》」』]+$/);
      if (tm) { trail = tm[0]; url = url.slice(0, -trail.length); }
      const href = safeHref(url);
      out += href
        ? '<a class="sge-plink" href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + escHtml(url) + '</a>'
        : escHtml(url);
      out += escHtml(trail);
      last = re.lastIndex;
    }
    return out + escHtml(line.slice(last));
  }

  // ---------- BBCode 解析器（迁移自 Steam-Text-Editing-Enhancer MIT，扩展指南语法 previewimg / noparse） ----------
  const ALIAS = { s: 'strike', sp: 'spoiler', q: 'quote', ul: 'list', ol: 'olist' };
  const KNOWN = {
    h1: 1, h2: 1, h3: 1, b: 1, i: 1, u: 1, strike: 1, spoiler: 1,
    url: 1, quote: 1, code: 1, noparse: 1, list: 1, olist: 1, '*': 1,
    table: 1, tr: 1, th: 1, td: 1, hr: 1, previewimg: 1
  };
  const RAW = { noparse: 1, code: 1 };
  const VOID = { hr: 1, previewimg: 1 };
  const AUTO_CLOSE = { '*': { '*': 1 }, tr: { td: 1, th: 1, tr: 1 }, td: { td: 1, th: 1 }, th: { td: 1, th: 1 } };
  const BLOCK_TAGS = { h1: 1, h2: 1, h3: 1, quote: 1, code: 1, list: 1, olist: 1, table: 1, hr: 1 };
  const TAG_RE_SRC = '\\[(\\/?)([a-zA-Z0-9*]+)([^\\]\\n]*)\\]';

  function rawToken(tk) {
    if (tk.raw) return tk.raw;
    return '[' + (tk.close ? '/' : '') + tk.name +
      (tk.arg != null ? '=' + tk.arg : (tk.attrs ? ' ' + tk.attrs : '')) + ']';
  }

  function parseBB(src) {
    const text = String(src == null ? '' : src);
    const tokens = [];
    const re = new RegExp(TAG_RE_SRC, 'g');
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) tokens.push({ t: 'text', v: text.slice(last, m.index) });
      const rest = m[3];
      tokens.push({
        t: 'tag', close: m[1] === '/', name: m[2].toLowerCase(),
        arg: rest.charAt(0) === '=' ? rest.slice(1) : undefined,
        attrs: rest.charAt(0) === '=' ? '' : rest.trim(),
        raw: m[0]
      });
      last = re.lastIndex;
    }
    if (last < text.length) tokens.push({ t: 'text', v: text.slice(last) });

    const root = { t: 'el', name: 'root', arg: null, attrs: '', children: [] };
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
        if (VOID[tk.name]) continue;           // 吞掉 [/hr] / [/previewimg]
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

  // list/olist 里裸露的文本行归组为隐式 [*] 列表项；纯换行丢弃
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
            group = { t: 'el', name: '*', arg: null, attrs: '', children: [{ t: 'text', v: line }] };
            kept.push(group);
          }
        };
        for (const sub of ch.children) {
          if (sub.t === 'el' && (sub.name === '*' || sub.name === 'list' || sub.name === 'olist')) {
            group = null;
            kept.push(sub);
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

  function rawInner(n) {
    let out = '';
    for (const ch of (n.children || [])) {
      if (ch.t === 'text') out += ch.v;
      else if (ch.name === 'hr') out += rawToken(ch) + rawInner(ch);
      else if (ch.name === 'previewimg') out += rawToken(ch) + rawInner(ch);
      else out += rawToken(ch) + rawInner(ch) + '[/' + ch.name + ']';
    }
    return out;
  }

  // ---------- 指南图片 BBCode：[previewimg=ID;sizeFull,inline;name.png][/previewimg] ----------
  function parseImageArg(arg) {
    const parts = String(arg == null ? '' : arg).split(';');
    const id = String(parts[0] || '').trim();
    const opts = String(parts[1] || '').split(',');
    let size = 'sizeFull', float = 'inline';
    opts.forEach(o => {
      o = o.trim();
      if (/^size(Thumb|Full|Original)$/.test(o)) size = o;
      else if (/^(floatLeft|floatRight|inline)$/.test(o)) float = o;
    });
    return { id, size, float, name: parts.slice(2).join(';').trim() };
  }

  function buildImageTag(id, size, float, name) {
    const s = /^size(Thumb|Full|Original)$/.test(size) ? size : 'sizeFull';
    const f = /^(floatLeft|floatRight|inline)$/.test(float) ? float : 'inline';
    const nm = String(name || 'image').replace(/[\]\r\n;]/g, '_').trim() || 'image';
    const safeId = String(id == null ? '' : id).replace(/[^a-zA-Z0-9_-]/g, '');
    return '[previewimg=' + safeId + ';' + s + ',' + f + ';' + nm + '][/previewimg]';
  }

  function extractPreviewIds(href) {
    const out = [];
    const re = /[?&](?:previewid(?:\[\])?|previewid%5B%5D)=(\d+)/g;
    const s = String(href || '');
    let m;
    while ((m = re.exec(s))) out.push(m[1]);
    return out;
  }

  function extractPreviewIdFromHtml(html, unique) {
    const text = String(html || '');
    const re = /\b(?:gPreviewImages|uploadDetails)\s*=\s*(\[[\s\S]*?\]);/g;
    let m;
    while ((m = re.exec(text))) {
      try {
        const list = JSON.parse(m[1]);
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item && item.previewid != null && String(item.filename || '').indexOf(unique) >= 0) {
              return String(item.previewid);
            }
          }
        }
      } catch (e) { /* 不是合法 JSON，继续 */ }
    }
    if (unique) {
      const objRe = /\{[^{}]*"previewid"\s*:\s*"?(\d+)"?[^{}]*\}/g;
      while ((m = objRe.exec(text))) {
        if (m[0].indexOf(unique) >= 0) return m[1];
      }
    }
    return '';
  }

  // ---------- 图片格式嗅探（对齐 steam-showcase-uploader 的魔数判定，不看扩展名） ----------
  function imageKind(bytes) {
    if (!bytes || bytes.length < 8) return '';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'gif';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'webp';
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'bmp';
    if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (brand === 'avis') return 'avifs';
      if (brand === 'avif') return 'avif';
      if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].indexOf(brand) >= 0) return 'heic';
    }
    return '';
  }

  function fmtBytes(n) {
    const size = Number(n) || 0;
    if (size < 1024) return size + ' B';
    if (size < 1048576) return (size / 1024).toFixed(1) + ' KB';
    return (size / 1048576).toFixed(2) + ' MB';
  }

  function sanitizeImageName(name, ext) {
    const base = String(name || '').replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'image';
    const e = String(ext || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    return base + '.' + e;
  }

  // ---------- 预览渲染（对齐 Steam 指南 BBCode 语义） ----------
  function renderBBCode(src, ctx) {
    ctx = ctx || {};
    return bbRenderNode(parseBB(String(src == null ? '' : src).replace(/\r\n?/g, '\n')), ctx);
  }

  function textHtml(s, ctx) {
    return String(s).split('\n').map((line, i) => {
      const id = youtubeId(line.trim());
      let out;
      if (id && /^\s*\S+\s*$/.test(line)) {
        out = '<a class="sge-yt" href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener noreferrer nofollow">' +
          '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy"><span>' + escHtml(ctx.ytLabel || 'YouTube') + '</span></a>';
      } else {
        out = linkify(line);
      }
      return (i ? '<br>' : '') + out;
    }).join('');
  }

  function bbRenderNode(n, ctx) {
    if (n.t === 'text') return textHtml(n.v, ctx);
    const inner = () => (n.children || []).map(c => bbRenderNode(c, ctx)).join('');
    switch (n.name) {
      case 'root': return inner();
      case 'b': return '<b>' + inner() + '</b>';
      case 'i': return '<i>' + inner() + '</i>';
      case 'u': return '<u>' + inner() + '</u>';
      case 'strike': return '<del>' + inner() + '</del>';
      case 'spoiler':
        return '<span class="sge-spoiler" tabindex="0" title="' + escHtml(ctx.spoilerTitle || 'Spoiler') + '"><span>' + inner() + '</span></span>';
      case 'h1': return '<div class="sge-bh sge-bh1">' + inner() + '</div>';
      case 'h2': return '<div class="sge-bh sge-bh2">' + inner() + '</div>';
      case 'h3': return '<div class="sge-bh sge-bh3">' + inner() + '</div>';
      case 'url': {
        const href = safeHref(n.arg != null ? n.arg : rawInner(n));
        const label = inner() || escHtml(rawInner(n));
        if (!href) return label;
        return '<a class="sge-plink" href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + label + '</a>';
      }
      case 'code': return '<pre class="sge-pcode">' + escHtml(rawInner(n).replace(/^\n+|\n+$/g, '')) + '</pre>';
      case 'noparse': return escHtml(rawInner(n)).replace(/\n/g, '<br>');
      case 'quote': {
        const author = n.arg ? String(n.arg).split(';')[0].trim() : '';
        const who = author ? '<span class="sge-pquote-a">' + escHtml(author) + (ctx.quoteColon || ':') + '</span>' : '';
        return '<blockquote class="sge-pquote">' + who + inner() + '</blockquote>';
      }
      case 'list': case 'olist': {
        const tag = n.name === 'olist' ? 'ol' : 'ul';
        // 注意：Steam 页面加载 Prototype.js 后 Array.prototype.map 被换成 collect，
        // 回调只有 (value, index) 两个参数，绝不能依赖第三个 arr 参数判末项。
        const liInner = item => {
          const kids = item.children || [];
          return kids.map((c, idx) => {
            if (c.t === 'text') {
              let v = c.v;
              if (idx === 0) v = v.replace(/^\n+/, '');
              if (idx === kids.length - 1) v = v.replace(/\n+$/, '');
              return textHtml(v, ctx);
            }
            return bbRenderNode(c, ctx);
          }).join('');
        };
        const items = (n.children || []).map(item => {
          if (item.t === 'el' && item.name === '*') return '<li>' + liInner(item) + '</li>';
          if (item.t === 'el' && (item.name === 'list' || item.name === 'olist')) return '<li>' + bbRenderNode(item, ctx) + '</li>';
          return '<li>' + bbRenderNode(item, ctx) + '</li>';
        }).join('');
        return '<' + tag + ' class="' + (tag === 'ol' ? 'sge-pol' : 'sge-pul') + '">' + items + '</' + tag + '>';
      }
      case 'table': {
        const arg = String(n.arg || '');
        const cls = 'sge-ptable' + (/noborder\s*=\s*1/.test(arg) ? ' sge-pnoborder' : '') +
          (/equalcells\s*=\s*1/.test(arg) ? ' sge-pequal' : '');
        const rows = (n.children || [])
          .filter(c => c.t === 'el' && c.name === 'tr')
          .map(tr => {
            const cells = (tr.children || [])
              .filter(c => c.t === 'el' && (c.name === 'td' || c.name === 'th'))
              .map(cell => '<' + cell.name + '>' + (cell.children || []).map(c => bbRenderNode(c, ctx)).join('') + '</' + cell.name + '>')
              .join('');
            return '<tr>' + cells + '</tr>';
          }).join('');
        return '<table class="' + cls + '"><tbody>' + rows + '</tbody></table>';
      }
      case 'hr': return '<hr class="sge-phr">';
      case 'previewimg': {
        const img = parseImageArg(n.arg);
        const url = ctx.imageUrl ? ctx.imageUrl(img.id) : '';
        const cls = 'sge-pimg sge-' + img.size + ' sge-' + img.float;
        if (!url) {
          return '<span class="' + cls + ' sge-missing" title="previewimg #' + escHtml(img.id) + '">' + escHtml(img.name || ('#' + img.id)) + '</span>';
        }
        return '<span class="' + cls + '"><img src="' + escHtml(url) + '" alt="' + escHtml(img.name || img.id) + '"></span>';
      }
      default: return inner();
    }
  }

  // ==================== Markdown → Steam BBCode（迁移自 Steam-Text-Editing-Enhancer MIT） ====================
  function mdToBBCode(src) {
    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;
    const inline = s => {
      let t = String(s);
      const codes = [];
      t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push('[code]' + c + '[/code]'); return '\x00MD' + (codes.length - 1) + '\x00'; });
      t = t
        .replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_, txt, u) => '[url=' + u + ']' + (txt || u) + '[/url]')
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
        .replace(/\\([|*_[\]#>~`])/g, '$1');
      t = t.replace(/\x00MD(\d+)\x00/g, (_, n) => codes[+n]);
      return t;
    };
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push('[code]' + buf.join('\n') + '[/code]');
        continue;
      }
      const h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const lvl = Math.min(h[1].length, 3);
        out.push('[h' + lvl + ']' + inline(h[2].trim()) + '[/h' + lvl + ']');
        i++;
        continue;
      }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('[hr]'); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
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

  // ==================== BBCode → Markdown / 纯文本导出 ====================
  function bbSerialize(n) {
    if (n.t === 'text') return n.v;
    if (n.name === 'hr') return '[hr][/hr]';
    if (n.name === 'previewimg') {
      return '[previewimg' + (n.arg != null ? '=' + n.arg : '') + '][/previewimg]';
    }
    const kids = n.children.map(bbSerialize).join('');
    let open = '[' + n.name;
    if (n.arg != null) open += '=' + n.arg;
    if (n.attrs) open += ' ' + n.attrs;
    open += ']';
    return open + kids + '[/' + n.name + ']';
  }

  function mdNode(n) {
    if (n.t === 'text') return n.v.replace(/([\\`*_{}\[\]()#+\-.!|])/g, '\\$1');
    switch (n.name) {
      case 'b': return '**' + n.children.map(mdNode).join('') + '**';
      case 'i': return '_' + n.children.map(mdNode).join('') + '_';
      case 'strike': return '~~' + n.children.map(mdNode).join('') + '~~';
      case 'url': {
        const href = safeHref(n.arg != null ? n.arg : rawInner(n));
        const kids = n.children.map(mdNode).join('');
        if (!href) return kids || '';
        const label = kids || href;
        return label === href ? ('<' + href + '>') : ('[' + label + '](' + href + ')');
      }
      case 'code': return '`' + rawInner(n).replace(/`/g, '\\`') + '`';
      case '*': return n.children.filter(c => !(c.t === 'text' && !c.v.trim())).map(mdNode).join('');
      case 'list': case 'olist': return '\n' + mdList(n, 0);
      case 'td': case 'th': case 'tr': return n.children.map(mdNode).join('');
      default: return bbSerialize(n);
    }
  }

  function mdBlocks(root) {
    let out = '', pending = '';
    const flush = () => { if (pending) { out += pending.trim() + '\n\n'; pending = ''; } };
    for (const ch of (root.children || [])) {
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
      default: return '';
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
    const colCount = Math.max.apply(null, rows.map(r => r.length));
    rows.forEach(r => { while (r.length < colCount) r.push({ text: '' }); });
    const ep = s => String(s).replace(/\\?\|/g, '\\|').replace(/\n/g, '<br>');
    let out = '| ' + rows[0].map(c => c.text || ' ').map(ep).join(' | ') + ' |\n';
    out += '| ' + rows[0].map(() => '---').join(' | ') + ' |\n';
    for (const r of rows.slice(1)) out += '| ' + r.map(c => c.text).map(ep).join(' | ') + ' |\n';
    return out;
  }

  function bbToMarkdown(src) {
    if (!src || !String(src).trim()) return '';
    return mdBlocks(parseBB(src));
  }

  function bbToPlainText(src) {
    if (!src) return '';
    return String(src).replace(/\[\/?[a-zA-Z0-9*]+[^\]]*\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }

  // ---------- HTML → BBCode（富文本粘贴用，未知标签展开为内容） ----------
  const HTML_BB_INLINE = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', s: 'strike', strike: 'strike', del: 'strike' };

  function htmlToBBCode(html) {
    if (!html) return '';
    let host;
    try { host = new DOMParser().parseFromString(html, 'text/html').body; } catch (e) { return ''; }
    if (!host || !host.querySelector('b,strong,i,em,u,s,strike,del,a,blockquote,pre,ul,ol,table,hr,p,div,h1,h2,h3,h4,h5,h6')) return '';
    return htmlNodeToBB(host).replace(/\u200B/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }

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
      const url = /^(https?:\/\/|steam:\/\/)/i.test(href) ? href : 'https://' + href.replace(/^\/+/, '');
      return '[url=' + url + ']' + inner() + '[/url]';
    }
    const bb = HTML_BB_INLINE[tag.toLowerCase()];
    if (bb) return '[' + bb + ']' + inner() + '[/' + bb + ']';
    if (tag === 'P' || tag === 'DIV') return '\n' + inner() + '\n';
    return inner();
  }

  // ---------- AI 润色 / 写作（对齐 steam-ai-agent 的 OpenAI 兼容 /chat/completions 协议） ----------
  const AI_DEFAULT_URL = 'https://api.deepseek.com/v1/chat/completions';
  const AI_DEFAULT_MODEL = 'deepseek-flash';
  const AI_ALLOW_HOSTS = [
    'api.deepseek.com', 'open.bigmodel.cn', 'dashscope.aliyuncs.com',
    'api.moonshot.cn', 'api.minimaxi.com', 'api.openai.com'
  ];
  // 润色/写作预设：sys 为任务内核；compose 不要求保留原文，其余必须逐字保留 BBCode 标签
  const AI_POLISH_MODES = {
    polish: { zh: '润色', en: 'Polish', sys: '在不改变原意的前提下润色文字，使表达更流畅、专业、易读。' },
    concise: { zh: '精简', en: 'Concise', sys: '精简冗余表达，保留全部关键信息，缩短篇幅。' },
    expand: { zh: '扩写', en: 'Expand', sys: '在保持原意与事实不变的前提下适当扩充细节与过渡，使内容更完整。' },
    proofread: { zh: '校对', en: 'Proofread', sys: '仅修正错别字、标点、语法与明显笔误，不改写风格、不增删内容。' },
    compose: { zh: '撰写', en: 'Write', sys: '按用户给出的主题与要求，从零撰写一篇结构清晰的指南正文。' }
  };
  const AI_SYS_KEEP_TAGS =
    '你是 Steam 社区指南的 BBCode 写作助手。严格遵守：' +
    '(1) 只输出 BBCode 正文，不要任何解释、开场白、结尾客套或 Markdown 代码围栏；' +
    '(2) 原文中的所有 BBCode 标签（形如 [h1]、[b]、[url=...]、[previewimg=...]、[list]/[*] 等）必须逐字保留，标签名、属性、顺序不得改变，只能在标签之间的可见文字上作业；' +
    '(3) 保留原文语言（中文原文用中文处理，其他语言同理），不擅自翻译；' +
    '(4) 保留段落与换行结构，不要合并或删除整段；' +
    '(5) 不要新增、篡改 [previewimg] 的图片 ID 与 [url] 的链接地址。';
  const AI_SYS_COMPOSE =
    '你是 Steam 社区指南的 BBCode 写作助手。按用户主题撰写一篇中文指南。' +
    '只输出 BBCode 正文，不要任何解释或 Markdown 代码围栏。' +
    '只使用这些 BBCode 标签：[h1]/[h2]/[h3]、[b]/[i]/[u]/[strike]、[list]/[*]/[olist]、[quote]、[code]、[hr]、[url=...]、[spoiler]。' +
    '结构建议：一个标题、简短引言、若干带小标题的章节、要点列表、结尾提示。不要使用 [previewimg]（图片需玩家自行上传）。';

  function aiHostAllowed(url) {
    try {
      const u = new URL(String(url == null ? '' : url));
      if (u.protocol !== 'https:') return false;
      const host = u.hostname.toLowerCase();
      return AI_ALLOW_HOSTS.some(h => host === h || host.endsWith('.' + h));
    } catch (e) { return false; }
  }

  function buildPolishRequest(text, mode, custom, model) {
    const m = AI_POLISH_MODES[mode] ? mode : 'polish';
    const preset = AI_POLISH_MODES[m];
    const extra = custom ? '\n【额外要求】' + String(custom).trim() : '';
    const system = (m === 'compose' ? AI_SYS_COMPOSE : AI_SYS_KEEP_TAGS) + '\n【任务】' + preset.sys;
    const userText = (m === 'compose' ? '【写作主题与要点】\n' : '【待处理 BBCode 原文】\n') + String(text == null ? '' : text);
    return {
      model: /^[A-Za-z0-9._:-]{1,64}$/.test(String(model || '')) ? model : AI_DEFAULT_MODEL,
      messages: [{ role: 'system', content: system }, { role: 'user', content: userText + extra }],
      temperature: 0.7,
      stream: false
    };
  }

  function stripCodeFence(text) {
    let s = String(text == null ? '' : text).trim();
    const m = s.match(/^```(?:bbcode|bb|text|markdown|md)?[ \t]*\r?\n([\s\S]*?)\r?\n?```$/i);
    if (m) s = m[1].trim();
    return s;
  }

  function parseAiReply(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) throw new Error('AI 返回为空');
    let data;
    try { data = JSON.parse(s); }
    catch (e) {
      // 非标准 JSON：尝试按 SSE data: 块抽取最后一段 content（兼容误开 stream 的服务端）
      const lines = s.split(/\r?\n/).filter(l => l.indexOf('data:') === 0);
      let merged = '';
      for (const line of lines) {
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const j = JSON.parse(payload);
          const d = j && j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
          if (d) merged += d;
        } catch (e2) { /* 忽略坏块 */ }
      }
      if (merged.trim()) return stripCodeFence(merged);
      throw new Error('AI 返回格式错误');
    }
    if (data && data.error) throw new Error('AI 错误：' + (data.error.message || '未知错误'));
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof content !== 'string' || !content.trim()) throw new Error('AI 返回内容为空');
    return stripCodeFence(content);
  }
  // ==SGE-PURE-END==

  // ==================== 环境与文案 ====================
  const PAGE_LANG = (document.cookie.match(/Steam_Language=([^;]+)/) || [])[1] || '';
  const ZH = PAGE_LANG
    ? /^(zh|schinese|tchinese)/i.test(PAGE_LANG)
    : /^(zh)/i.test(navigator.language || document.documentElement.lang || '');
  function L(zh, en) { return ZH ? zh : en; }

  const PREFS_KEY = 'sge_prefs_v1';
  const DRAFT_PREFIX = 'sge_draft_v1:';
  const BASIC_DRAFT_PREFIX = 'sge_basics_v1:';
  const IS_SECTION = /^\/sharedfiles\/editguidesubsection\/?$/i.test(location.pathname);
  const IS_BASICS = /^\/sharedfiles\/editguide\/?$/i.test(location.pathname);
  const QS = new URLSearchParams(location.search);
  const GUIDE_ID = QS.get('id') || '';
  const SECTION_ID = QS.get('sectionid') || '';

  const prefs = { size: 'sizeFull', float: 'inline', preview: true };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    if (/^size(Thumb|Full|Original)$/.test(saved.size)) prefs.size = saved.size;
    if (/^(inline|floatLeft|floatRight)$/.test(saved.float)) prefs.float = saved.float;
    if (typeof saved.preview === 'boolean') prefs.preview = saved.preview;
  } catch (e) { /* 忽略 */ }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* 忽略 */ }
  }

  // ==================== AI 配置 / 传输 ====================
  // API Key 只存本机 localStorage，绝不写进脚本源码或发布包
  const AI_CFG_KEY = 'sge_ai_cfg_v1';
  const aiCfg = { apiKey: '', apiUrl: AI_DEFAULT_URL, model: AI_DEFAULT_MODEL };
  try {
    const savedAi = JSON.parse(localStorage.getItem(AI_CFG_KEY) || '{}');
    if (typeof savedAi.apiKey === 'string') aiCfg.apiKey = savedAi.apiKey.trim();
    if (aiHostAllowed(savedAi.apiUrl)) aiCfg.apiUrl = savedAi.apiUrl;
    if (typeof savedAi.model === 'string' && /^[A-Za-z0-9._:-]{1,64}$/.test(savedAi.model)) aiCfg.model = savedAi.model;
  } catch (e) { /* 忽略 */ }
  function saveAiCfg() {
    try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(aiCfg)); } catch (e) { /* 忽略 */ }
  }

  function aiFetch(url, body, apiKey, timeout) {
    const ms = timeout || 120000;
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'POST', url, timeout: ms,
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
          data: JSON.stringify(body),
          onload(resp) {
            if (resp.status >= 200 && resp.status < 300) resolve(resp.responseText || '');
            else reject(new Error('HTTP ' + resp.status + ': ' + String(resp.responseText || '').slice(0, 200)));
          },
          onerror: () => reject(new Error(L('网络错误', 'Network error'))),
          ontimeout: () => reject(new Error(L('请求超时', 'Request timed out')))
        });
      });
    }
    // 无 GM 环境（如本地调试桩）：用原生 fetch，超时用 AbortController
    const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctl) ctl.abort(); }, ms);
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
      body: JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined
    }).then(resp => {
      clearTimeout(timer);
      if (!resp.ok) return resp.text().then(t => { throw new Error('HTTP ' + resp.status + ': ' + t.slice(0, 200)); });
      return resp.text();
    }, err => {
      clearTimeout(timer);
      throw err;
    });
  }

  // 本次会话已上传图片：previewid -> { url: dataURL, name }（用 dataURL 避免页面 CSP 拦 blob:）
  const sessionImages = new Map();
  const enhanced = [];

  // ==================== 工具 ====================
  function hintTip(anchor, text) {
    const old = document.querySelector('.sge-hint');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const tip = document.createElement('div');
    tip.className = 'sge-hint';
    tip.textContent = text;
    document.body.appendChild(tip);
    const box = (anchor || document.body).getBoundingClientRect();
    const left = box.left + box.width / 2 - tip.offsetWidth / 2;
    tip.style.left = Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = (box.bottom + 6) + 'px';
    setTimeout(() => { if (tip.parentNode) tip.parentNode.removeChild(tip); }, 1600);
  }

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

  function fmtTime(t) {
    try {
      const d = new Date(t || Date.now());
      const p = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  function gcDrafts() {
    try {
      const now = Date.now();
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      keys.forEach(k => {
        if (!k || (k.indexOf(DRAFT_PREFIX) !== 0 && k.indexOf(BASIC_DRAFT_PREFIX) !== 0)) return;
        try {
          const o = JSON.parse(localStorage.getItem(k));
          if (!o || !o.t || now - o.t > DRAFT_TTL) localStorage.removeItem(k);
        } catch (e) { localStorage.removeItem(k); }
      });
    } catch (e) { /* 忽略 */ }
  }

  // ==================== 样式 ====================
  const STYLE = `
.sge-wrap{margin:8px 0 12px;font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif;color:#c6d4df;max-width:100%}
.sge-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:3px;background:linear-gradient(180deg,#2e3843,#242e39);
border:1px solid #3d4450;border-bottom:none;border-radius:6px 6px 0 0;padding:5px 7px;user-select:none}
.sge-toolbar .sge-sep{width:1px;height:18px;background:#4b5563;margin:0 4px}
.sge-toolbar button{background:transparent;border:1px solid transparent;border-radius:3px;color:#c6d4df;
font-size:12px;line-height:1;padding:4px 7px;cursor:pointer;font-family:inherit;white-space:nowrap}
.sge-toolbar button:hover{background:#3d5975;color:#fff;border-color:#5c8f3e}
.sge-toolbar button:active{background:#2a475e}
.sge-toolbar button.sge-on{background:#417a2b;border-color:#5c8f3e;color:#d3f0bd}
.sge-toolbar .sge-bold{font-weight:bold;font-family:Georgia,serif}
.sge-toolbar .sge-italic{font-style:italic;font-family:Georgia,serif}
.sge-toolbar .sge-underline{text-decoration:underline}
.sge-toolbar .sge-strike{text-decoration:line-through}
.sge-toolbar .sge-h1{font-size:15px;font-weight:bold}
.sge-toolbar .sge-h2{font-size:13px;font-weight:bold}
.sge-toolbar .sge-h3{font-size:12px;font-weight:bold}
.sge-subbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;background:#242e39;border:1px solid #3d4450;
border-bottom:none;padding:4px 9px;font-size:11px;color:#8f98a0}
.sge-subbar label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.sge-subbar select{background:#1e2834;color:#c6d4df;border:1px solid #3d4450;border-radius:3px;font-size:11px;
padding:1px 4px;font-family:inherit;outline:none}
.sge-subbar select:focus{border-color:#66c0f4}
.sge-subbar .sge-status{margin-left:auto;text-align:right;line-height:1.4}
.sge-subbar .sge-status.sge-err{color:#e58c8c}
.sge-ta-box{position:relative}
.sge-wrap .sge-ta-box textarea{display:block;width:100%!important;max-width:100%!important;min-width:0;
box-sizing:border-box!important;resize:vertical!important;overflow:auto!important;min-height:220px;margin:0!important}
.sge-ta-box.sge-dragover::after{content:attr(data-drop);position:absolute;inset:0;display:flex;align-items:center;
justify-content:center;background:rgba(27,40,56,.9);border:2px dashed #66c0f4;color:#66c0f4;font-size:16px;
border-radius:4px;pointer-events:none;z-index:2}
.sge-countbar{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#242e39;
border:1px solid #3d4450;border-top:none;border-radius:0 0 6px 6px;padding:3px 10px 4px;font-size:11px;color:#8f98a0}
.sge-countbar .sge-saved{color:#7fa45f}
.sge-draftbar{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#2e3843;
border:1px solid #3d4450;border-radius:4px;padding:6px 10px;margin:6px 0 0;font-size:12px;color:#c6d4df}
.sge-draftbar a{color:#66c0f4;cursor:pointer;margin-left:10px;text-decoration:none}
.sge-draftbar a:hover{text-decoration:underline}
.sge-preview{display:none;background:#16202d;border:1px solid #32455f;border-radius:6px;margin-top:8px;padding:16px 20px;
color:#c6d4df;font-size:13px;line-height:1.75;overflow-x:auto;max-height:70vh;overflow-y:auto}
.sge-preview.sge-open{display:block}
.sge-preview::after{content:'';display:block;clear:both}
.sge-preview .sge-bh{color:#fff;font-weight:bold;line-height:1.35;margin:12px 0 6px}
.sge-preview .sge-bh1{font-size:20px}
.sge-preview .sge-bh2{font-size:17px}
.sge-preview .sge-bh3{font-size:14px;color:#d6e2ec}
.sge-preview .sge-plink{color:#66c0f4;text-decoration:none}
.sge-preview .sge-plink:hover{text-decoration:underline}
.sge-preview .sge-phr{border:none;border-top:1px solid #32455f;margin:14px 0}
.sge-preview .sge-pquote{border-left:3px solid #4c6b8a;background:#1e2834;margin:10px 0;padding:8px 14px;
color:#a4b2be;font-size:12.5px;white-space:pre-wrap}
.sge-preview .sge-pquote-a{display:block;color:#66c0f4;font-size:11.5px;margin-bottom:3px;font-weight:bold}
.sge-preview .sge-pcode{background:#101822;border:1px solid #32455f;border-radius:3px;padding:10px 12px;
font-family:Consolas,monospace;font-size:12px;color:#d3e0d3;overflow-x:auto;margin:10px 0;white-space:pre-wrap;line-height:1.5}
.sge-preview .sge-pspoiler span{background:#101822;color:transparent;border-radius:3px;padding:1px 5px;cursor:pointer;user-select:none}
.sge-preview .sge-pspoiler.sge-reveal span{background:transparent;color:#f0b8b8;user-select:auto}
.sge-preview .sge-spoiler > span{background:#101822;color:transparent;border-radius:3px;padding:1px 5px;cursor:pointer;user-select:none}
.sge-preview .sge-spoiler.sge-reveal > span{background:transparent;color:#f0b8b8;user-select:auto}
.sge-preview .sge-ptable{border-collapse:collapse;margin:10px 0;font-size:12.5px;width:auto;max-width:100%}
.sge-preview .sge-ptable th,.sge-preview .sge-ptable td{border:1px solid #32455f;padding:5px 11px;vertical-align:top}
.sge-preview .sge-ptable th{background:#1e2834;color:#fff;font-weight:bold}
.sge-preview .sge-ptable.sge-pnoborder th,.sge-preview .sge-ptable.sge-pnoborder td{border:none}
.sge-preview .sge-ptable.sge-pequal{table-layout:fixed;width:100%}
.sge-preview .sge-pul,.sge-preview .sge-pol{margin:8px 0;padding-left:26px}
.sge-preview .sge-pul li,.sge-preview .sge-pol li{margin:3px 0}
.sge-preview .sge-pimg{display:inline-block;max-width:100%;vertical-align:top;margin:6px 0}
.sge-preview .sge-pimg img{max-width:100%;display:block;border-radius:3px;border:1px solid #32455f}
.sge-preview .sge-pimg.sge-sizeThumb img{max-width:240px}
.sge-preview .sge-pimg.sge-sizeFull img{max-width:640px}
.sge-preview .sge-pimg.sge-sizeOriginal img{max-width:100%}
.sge-preview .sge-pimg.sge-floatLeft{float:left;margin:4px 14px 8px 0;max-width:50%}
.sge-preview .sge-pimg.sge-floatRight{float:right;margin:4px 0 8px 14px;max-width:50%}
.sge-preview .sge-pimg.sge-floatLeft img,.sge-preview .sge-pimg.sge-floatRight img{max-width:100%}
.sge-preview .sge-pimg.sge-missing{display:inline-flex;align-items:center;gap:6px;background:#1e2834;
border:1px dashed #4b6a85;color:#8fb4cc;padding:10px 14px;border-radius:4px;font-size:12px}
.sge-preview .sge-yt{display:flex;flex-direction:column;align-items:center;gap:4px;width:320px;max-width:100%;
margin:10px 0;padding:8px;background:#101822;border:1px solid #32455f;border-radius:4px;text-decoration:none;
color:#66c0f4;font-size:12px}
.sge-preview .sge-yt img{width:100%;display:block;border-radius:2px}
.sge-preview .sge-yt:hover span{text-decoration:underline}
.sge-preview .sge-pempty{color:#56697a;font-size:12px;text-align:center;padding:12px 0}
.sge-preview .sge-imgerr{color:#e58c8c;font-size:12px;margin:4px 0 0}
/* 对话框 */
.sge-dlg-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(20,26,33,.72);
display:flex;align-items:center;justify-content:center;font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif}
.sge-dlg{background:#2e3843;border:1px solid #3d4450;border-radius:6px;padding:16px 18px;width:340px;max-width:92vw;
box-shadow:0 8px 24px rgba(0,0,0,.6);color:#c6d4df}
.sge-dlg.sge-dlg-wide{width:580px}
.sge-dlg-field{margin-bottom:10px}
.sge-dlg-label{font-size:12px;color:#8f98a0;margin-bottom:4px;line-height:1.5}
.sge-dlg-input{width:100%;box-sizing:border-box;background:#1e2834;border:1px solid #3d4450;border-radius:3px;
color:#c6d4df;font-size:13px;padding:6px 8px;outline:none;font-family:inherit}
.sge-dlg-input:focus{border-color:#66c0f4}
.sge-dlg-ta{width:100%;height:190px;box-sizing:border-box;background:#1b2838;border:1px solid #3d4450;
border-radius:3px;color:#c6d4df;font-family:Consolas,monospace;font-size:12px;padding:8px;outline:none;resize:vertical}
.sge-dlg-ta:focus{border-color:#66c0f4}
.sge-dlg-err{font-size:11px;color:#8f98a0;margin:-4px 0 10px}
.sge-dlg-err.sge-dlg-err-on{color:#e58c8c}
.sge-dlg-btns{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
.sge-dlg-btn{border-radius:2px;padding:5px 14px;font-size:12px;cursor:pointer;text-decoration:none}
.sge-dlg-btn span{pointer-events:none}
.sge-dlg-cancel{background:#3d4450;color:#c6d4df}
.sge-dlg-ok{background:linear-gradient(135deg,#75b022 5%,#58851b 95%);color:#d2efa9}
/* 表格尺寸选择器 */
.sge-grid-pop{position:absolute;z-index:2147483001;background:#2e3843;border:1px solid #3d4450;border-radius:4px;
box-shadow:0 4px 12px rgba(0,0,0,.5);font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif}
.sge-grid-body{padding:10px 10px 6px}
.sge-grid{display:grid;gap:2px}
.sge-grid-cell{width:14px;height:14px;box-sizing:border-box;background:#1e2834;border:1px solid #3d4450;cursor:pointer}
.sge-grid-cell.sge-grid-on{background:#66c0f4;border-color:#66c0f4}
.sge-grid-size{margin-top:6px;line-height:1;text-align:center;color:#8f98a0;font-size:11px}
/* 反馈气泡 */
.sge-hint{position:fixed;z-index:2147483002;background:#3d4450;border:1px solid #4b5563;color:#d8e0e8;
font-size:12px;line-height:1;padding:6px 10px;border-radius:3px;box-shadow:0 2px 8px rgba(0,0,0,.5);
pointer-events:none;font-family:"Motiva Sans",Arial,"Microsoft YaHei",sans-serif;max-width:80vw;white-space:nowrap}
/* AI 润色对话框 */
.sge-dlg.sge-dlg-ai{width:720px;max-width:94vw;max-height:92vh;overflow:auto}
.sge-ai-row{display:flex;gap:10px;align-items:flex-end;margin-bottom:10px}
.sge-ai-row .sge-dlg-field{flex:1;margin-bottom:0}
.sge-ai-ta{width:100%;height:150px;box-sizing:border-box;background:#1b2838;border:1px solid #3d4450;
border-radius:3px;color:#c6d4df;font-family:Consolas,monospace;font-size:12px;padding:8px;outline:none;resize:vertical}
.sge-ai-ta:focus{border-color:#66c0f4}
.sge-ai-out{background:#16202d;border-color:#32455f}
.sge-ai-hint{font-size:11px;color:#8f98a0;line-height:1.5;margin:4px 0 8px}
.sge-ai-msg{font-size:12px;line-height:1.5;margin:8px 0 0;color:#8f98a0;min-height:18px}
.sge-ai-msg.sge-ai-err{color:#e58c8c}
.sge-ai-msg.sge-ai-ok{color:#7fa45f}
.sge-ai-spinner{display:inline-block;width:12px;height:12px;border:2px solid #4b6a85;border-top-color:#66c0f4;
border-radius:50%;vertical-align:-2px;margin-right:6px;animation:sge-spin .8s linear infinite}
@keyframes sge-spin{to{transform:rotate(360deg)}}
`;

  function injectStyle() {
    if (document.getElementById('sge-style')) return;
    const style = document.createElement('style');
    style.id = 'sge-style';
    style.textContent = STYLE;
    (document.head || document.documentElement).appendChild(style);
  }

  // ==================== 编辑器注入 ====================
  function afterInsert(ta, focus) {
    if (focus !== false) {
      try { ta.focus(); } catch (e) { /* 忽略 */ }
    }
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    if (ta._sgeUpdate) ta._sgeUpdate();
  }

  function wrapSelection(ta, open, close, placeholder) {
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : start;
    const selected = ta.value.slice(start, end) || placeholder;
    ta.setRangeText(open + selected + close, start, end, 'end');
    afterInsert(ta);
  }

  function insertBlock(ta, block) {
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : start;
    ta.setRangeText(block, start, end, 'end');
    afterInsert(ta);
  }

  // 插图片标签：空选区时前后补换行，避免与正文粘连
  function insertImageTag(ta, tag) {
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : start;
    let pre = '', post = '';
    if (start === end) {
      const before = ta.value.slice(Math.max(0, start - 1), start);
      const after = ta.value.slice(end, end + 1);
      if (before && before !== '\n') pre = '\n';
      if (after && after !== '\n') post = '\n';
    }
    ta.setRangeText(pre + tag + post, start, end, 'end');
    afterInsert(ta, false);
  }

  function buildListBlock(ta, tag) {
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : start;
    const lines = ta.value.slice(start, end).replace(/\r/g, '')
      .split('\n').map(s => s.trim()).filter(Boolean);
    if (!lines.length) {
      return tag === 'olist'
        ? '[olist]\n[*]' + L('第一项', 'First item') + '\n[*]' + L('第二项', 'Second item') + '\n[*]' + L('第三项', 'Third item') + '\n[/olist]'
        : '[list]\n[*]' + L('项目', 'Item') + '\n[*]' + L('项目', 'Item') + '\n[*]' + L('项目', 'Item') + '\n[/list]';
    }
    return '[' + tag + ']\n' + lines.map(l => '[*]' + l).join('\n') + '\n[/' + tag + ']';
  }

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

  // ---------- 样式化对话框（替代 window.prompt / confirm） ----------
  function makeMask(className) {
    const mask = document.createElement('div');
    mask.className = 'sge-dlg-mask';
    return mask;
  }

  function openPromptDialog(ta, label, initial, onSubmit) {
    const mask = makeMask();
    const card = document.createElement('div');
    card.className = 'sge-dlg';
    const field = document.createElement('div'); field.className = 'sge-dlg-field';
    const lab = document.createElement('div'); lab.className = 'sge-dlg-label'; lab.textContent = label;
    const input = document.createElement('input'); input.type = 'text'; input.className = 'sge-dlg-input'; input.spellcheck = false;
    if (initial) input.value = initial;
    field.append(lab, input);
    const btns = document.createElement('div'); btns.className = 'sge-dlg-btns';
    const cancel = document.createElement('a'); cancel.href = 'javascript:void(0)'; cancel.className = 'sge-dlg-btn sge-dlg-cancel';
    const cancelSpan = document.createElement('span'); cancelSpan.textContent = L('取消', 'Cancel'); cancel.append(cancelSpan);
    const ok = document.createElement('a'); ok.href = 'javascript:void(0)'; ok.className = 'sge-dlg-btn sge-dlg-ok';
    const okSpan = document.createElement('span'); okSpan.textContent = L('确定', 'OK'); ok.append(okSpan);
    btns.append(cancel, ok);
    card.append(field, btns);
    mask.append(card);
    document.body.appendChild(mask);
    function close() {
      mask.removeEventListener('keydown', onKey, true);
      mask.remove();
      if (ta) { try { ta.focus(); } catch (e) {} }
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
    [cancel, ok].forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    cancel.addEventListener('click', e => { e.preventDefault(); close(); });
    ok.addEventListener('click', e => { e.preventDefault(); submit(); });
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    input.focus();
  }

  function openLinkDialog(ta) {
    const selText = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    const mask = makeMask();
    const card = document.createElement('div');
    card.className = 'sge-dlg';
    card.innerHTML =
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('链接地址（http/https/steam）', 'Link URL (http/https/steam)')) + '</div>' +
      '<input type="text" class="sge-dlg-input" data-f="url" spellcheck="false"></div>' +
      '<div class="sge-dlg-err">' + escHtml(L('仅支持 http / https / steam 链接', 'Only http/https/steam links are supported')) + '</div>' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('链接文字（可留空，默认用选中文本或地址）', 'Link text (optional, defaults to selection or URL)')) + '</div>' +
      '<input type="text" class="sge-dlg-input" data-f="text" spellcheck="false"></div>' +
      '<div class="sge-dlg-btns"><a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel"><span>' + escHtml(L('取消', 'Cancel')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-ok"><span>' + escHtml(L('确定', 'OK')) + '</span></a></div>';
    mask.appendChild(card);
    document.body.appendChild(mask);
    const urlIn = card.querySelector('[data-f="url"]');
    const textIn = card.querySelector('[data-f="text"]');
    const err = card.querySelector('.sge-dlg-err');
    textIn.value = selText || '';
    function close() {
      mask.removeEventListener('keydown', onKey, true);
      mask.remove();
      try { ta.focus(); } catch (e) {}
    }
    function submit() {
      const raw = urlIn.value.trim();
      if (!raw) { err.classList.add('sge-dlg-err-on'); urlIn.focus(); return; }
      let href = '';
      if (/^steam:\/\//i.test(raw)) href = raw;
      else href = safeHref(raw);
      if (!href) { err.classList.add('sge-dlg-err-on'); urlIn.focus(); return; }
      const text = textIn.value.trim() || raw;
      close();
      insertBlock(ta, '[url=' + href + ']' + text + '[/url]');
    }
    function onKey(e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    }
    mask.addEventListener('keydown', onKey, true);
    card.querySelectorAll('.sge-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    card.querySelector('.sge-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
    card.querySelector('.sge-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    urlIn.focus();
  }

  function openMdDialog(ta) {
    const mask = makeMask();
    const card = document.createElement('div');
    card.className = 'sge-dlg sge-dlg-wide';
    card.innerHTML =
      '<div class="sge-dlg-label">' + escHtml(L('粘贴 Markdown 文本，转换为 Steam BBCode 后插入光标处', 'Paste Markdown; it is converted to Steam BBCode and inserted at the cursor')) + '</div>' +
      '<textarea class="sge-dlg-ta" spellcheck="false" placeholder="' +
      escHtml(L('支持：# 标题、**加粗**、*斜体*、~~删除线~~、列表、> 引用、表格、```代码块```、[文字](链接)、||剧透||',
        'Supports: # headings, **bold**, *italic*, ~~strike~~, lists, > quotes, tables, ```code blocks```, [text](links), ||spoilers||')) + '"></textarea>' +
      '<div class="sge-dlg-btns"><a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel"><span>' + escHtml(L('取消', 'Cancel')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-ok"><span>' + escHtml(L('转换并插入', 'Convert & Insert')) + '</span></a></div>';
    mask.appendChild(card);
    document.body.appendChild(mask);
    const mdIn = card.querySelector('.sge-dlg-ta');
    function close() {
      mask.removeEventListener('keydown', onKey, true);
      mask.remove();
      try { ta.focus(); } catch (e) {}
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
    card.querySelectorAll('.sge-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    card.querySelector('.sge-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
    card.querySelector('.sge-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    mdIn.focus();
  }

  // ---------- AI 设置 / 润色对话框 ----------
  function openAiSettingsDialog(ta, onSaved) {
    const mask = makeMask();
    const card = document.createElement('div');
    card.className = 'sge-dlg sge-dlg-ai';
    const modeOptions = Object.keys(AI_POLISH_MODES).map(k =>
      '<option value="' + k + '">' + escHtml(AI_POLISH_MODES[k].zh + ' / ' + AI_POLISH_MODES[k].en) + '</option>').join('');
    card.innerHTML =
      '<div class="sge-dlg-label">' + escHtml(L('AI 润色设置（配置为 OpenAI 兼容的 /chat/completions 接口）', 'AI Polish setup (OpenAI-compatible /chat/completions endpoint)')) + '</div>' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('API Key（仅保存在本机浏览器，不会上传或写入脚本）', 'API Key (stored locally only, never uploaded or written into the script)')) + '</div>' +
      '<input type="password" class="sge-dlg-input" data-f="key" autocomplete="off" spellcheck="false" placeholder="sk-..."></div>' +
      '<div class="sge-ai-row">' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('接口地址', 'Endpoint URL')) + '</div>' +
      '<input type="text" class="sge-dlg-input" data-f="url" spellcheck="false"></div>' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('模型', 'Model')) + '</div>' +
      '<input type="text" class="sge-dlg-input" data-f="model" spellcheck="false"></div>' +
      '</div>' +
      '<div class="sge-ai-hint">' + escHtml(L('默认 DeepSeek：deepseek-flash（支持文本/图片）；也支持 deepseek-v4-pro、智谱 / 通义 / Kimi / OpenAI 兼容端点。',
        'Default DeepSeek: deepseek-flash; also deepseek-v4-pro, Zhipu / DashScope / Kimi / OpenAI-compatible endpoints.')) + '</div>' +
      '<div class="sge-ai-msg" data-f="msg"></div>' +
      '<div class="sge-dlg-btns"><a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel"><span>' + escHtml(L('取消', 'Cancel')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-ok"><span>' + escHtml(L('保存', 'Save')) + '</span></a></div>';
    mask.appendChild(card);
    document.body.appendChild(mask);
    const keyIn = card.querySelector('[data-f="key"]');
    const urlIn = card.querySelector('[data-f="url"]');
    const modelIn = card.querySelector('[data-f="model"]');
    const msg = card.querySelector('[data-f="msg"]');
    keyIn.value = aiCfg.apiKey; urlIn.value = aiCfg.apiUrl; modelIn.value = aiCfg.model;
    function close() {
      mask.removeEventListener('keydown', onKey, true);
      mask.remove();
      if (ta) { try { ta.focus(); } catch (e) {} }
    }
    function submit() {
      const key = keyIn.value.trim();
      const url = urlIn.value.trim();
      const model = modelIn.value.trim();
      if (!key) { msg.className = 'sge-ai-msg sge-ai-err'; msg.textContent = L('请填写 API Key', 'Please enter the API Key'); keyIn.focus(); return; }
      if (!aiHostAllowed(url)) {
        msg.className = 'sge-ai-msg sge-ai-err';
        msg.textContent = L('接口地址须为白名单内的 HTTPS 端点（如 api.deepseek.com）', 'Endpoint must be an allowed HTTPS host (e.g. api.deepseek.com)');
        urlIn.focus(); return;
      }
      aiCfg.apiKey = key; aiCfg.apiUrl = url;
      aiCfg.model = /^[A-Za-z0-9._:-]{1,64}$/.test(model) ? model : AI_DEFAULT_MODEL;
      saveAiCfg();
      close();
      if (onSaved) onSaved();
    }
    function onKey(e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    }
    mask.addEventListener('keydown', onKey, true);
    card.querySelectorAll('.sge-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    card.querySelector('.sge-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
    card.querySelector('.sge-dlg-ok').addEventListener('click', e => { e.preventDefault(); submit(); });
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    (aiCfg.apiKey ? urlIn : keyIn).focus();
  }

  function openAiDialog(ta, inst) {
    if (!aiCfg.apiKey) {
      openAiSettingsDialog(ta, () => hintTip(ta, L('请先配置 API Key，再使用 AI 润色', 'Configure the API Key first, then use AI polish')));
      return;
    }
    const start = ta.selectionStart != null ? ta.selectionStart : 0;
    const end = ta.selectionEnd != null ? ta.selectionEnd : start;
    const hasSel = end > start;
    const source = hasSel ? ta.value.slice(start, end) : ta.value;
    const mask = makeMask();
    const card = document.createElement('div');
    card.className = 'sge-dlg sge-dlg-ai';
    const modeOptions = Object.keys(AI_POLISH_MODES).map(k =>
      '<option value="' + k + '"' + (k === aiCfg.mode ? ' selected' : '') + '>' +
      escHtml(AI_POLISH_MODES[k].zh + ' / ' + AI_POLISH_MODES[k].en) + '</option>').join('');
    card.innerHTML =
      '<div class="sge-dlg-label">' + escHtml(L('AI 润色：标签会被原样保留，只处理可见文字', 'AI polish: BBCode tags are preserved; only visible text is processed')) + '</div>' +
      '<div class="sge-ai-row">' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('模式', 'Mode')) + '</div>' +
      '<select class="sge-dlg-input" data-f="mode">' + modeOptions + '</select></div>' +
      '<div class="sge-dlg-field"><div class="sge-dlg-label">' + escHtml(L('额外要求（可选）', 'Extra instruction (optional)')) + '</div>' +
      '<input type="text" class="sge-dlg-input" data-f="custom" spellcheck="false" placeholder="' +
      escHtml(L('如：面向新手、语气轻松', 'e.g. beginner-friendly, casual tone')) + '"></div>' +
      '</div>' +
      '<div class="sge-dlg-label">' + escHtml(L('原文' + (hasSel ? '（当前选区）' : '（全文）'), 'Source ' + (hasSel ? '(selection)' : '(whole section)'))) + '</div>' +
      '<textarea class="sge-ai-ta" data-f="src" spellcheck="false">' + escHtml(source) + '</textarea>' +
      '<div class="sge-ai-hint">' + escHtml(L('“撰写”模式忽略原文，按额外要求里的主题新写一篇指南。', '“Write” mode ignores the source and composes a new guide from the extra instruction.')) + '</div>' +
      '<div class="sge-dlg-label">' + escHtml(L('润色结果（可直接编辑后再替换）', 'Result (editable before replacing)')) + '</div>' +
      '<textarea class="sge-ai-ta sge-ai-out" data-f="out" spellcheck="false" placeholder="' + escHtml(L('点击“开始 AI 润色”生成…', 'Click “Start AI polish” to generate…')) + '"></textarea>' +
      '<div class="sge-ai-msg" data-f="msg"></div>' +
      '<div class="sge-dlg-btns">' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel"><span>' + escHtml(L('关闭', 'Close')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel" data-f="settings"><span>' + escHtml(L('设置', 'Settings')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-cancel" data-f="copy"><span>' + escHtml(L('复制结果', 'Copy')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-ok" data-f="run"><span>' + escHtml(L('开始 AI 润色', 'Start AI polish')) + '</span></a>' +
      '<a href="javascript:void(0)" class="sge-dlg-btn sge-dlg-ok" data-f="apply"><span>' + escHtml(L('替换原文', 'Replace source')) + '</span></a>' +
      '</div>';
    mask.appendChild(card);
    document.body.appendChild(mask);
    const modeSel = card.querySelector('[data-f="mode"]');
    const customIn = card.querySelector('[data-f="custom"]');
    const srcTa = card.querySelector('[data-f="src"]');
    const outTa = card.querySelector('[data-f="out"]');
    const msg = card.querySelector('[data-f="msg"]');
    const runBtn = card.querySelector('[data-f="run"]');
    const applyBtn = card.querySelector('[data-f="apply"]');
    let busy = false;
    function setMsg(text, kind) {
      msg.className = 'sge-ai-msg' + (kind ? ' sge-ai-' + kind : '');
      msg.innerHTML = text;
    }
    function close() {
      if (busy) return;
      mask.removeEventListener('keydown', onKey, true);
      mask.remove();
      try { ta.focus(); } catch (e) {}
    }
    function run() {
      if (busy) return;
      const text = srcTa.value;
      if (modeSel.value !== 'compose' && !text.trim()) {
        setMsg(L('原文为空，无可润色内容', 'Source is empty, nothing to polish'), 'err'); return;
      }
      busy = true;
      runBtn.style.pointerEvents = 'none';
      runBtn.innerHTML = '<span><span class="sge-ai-spinner"></span>' + escHtml(L('处理中…', 'Working…')) + '</span>';
      setMsg(L('正在请求 AI，请稍候…', 'Requesting AI, please wait…'), '');
      const custom = customIn.value.trim();
      aiCfg.mode = modeSel.value; saveAiCfg();
      const reqBody = buildPolishRequest(text, modeSel.value, custom, aiCfg.model);
      aiFetch(aiCfg.apiUrl, reqBody, aiCfg.apiKey).then(raw => {
        const result = parseAiReply(raw);
        outTa.value = result;
        setMsg(L('完成：结果已生成，可编辑后点“替换原文”写回编辑器。', 'Done: edit the result if needed, then click “Replace source”.'), 'ok');
      }).catch(err => {
        setMsg(L('失败：', 'Failed: ') + escHtml((err && err.message) ? err.message : String(err)), 'err');
      }).then(() => {
        busy = false;
        runBtn.style.pointerEvents = '';
        runBtn.innerHTML = '<span>' + escHtml(L('开始 AI 润色', 'Start AI polish')) + '</span>';
      });
    }
    function apply() {
      const result = outTa.value;
      if (!result.trim()) { setMsg(L('结果为空，无可替换内容', 'Result is empty, nothing to replace'), 'err'); return; }
      const s = hasSel ? start : 0;
      const e = hasSel ? end : ta.value.length;
      ta.setRangeText(result, s, e, 'end');
      afterInsert(ta, false);
      close();
      hintTip(ta, L('已写回编辑器', 'Applied to editor'));
    }
    function onKey(e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    }
    mask.addEventListener('keydown', onKey, true);
    card.querySelectorAll('.sge-dlg-btn').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
    card.querySelector('.sge-dlg-cancel').addEventListener('click', e => { e.preventDefault(); close(); });
    card.querySelector('[data-f="settings"]').addEventListener('click', e => {
      e.preventDefault();
      if (busy) return;
      mask.remove();
      openAiSettingsDialog(ta, () => openAiDialog(ta, inst));
    });
    card.querySelector('[data-f="copy"]').addEventListener('click', e => {
      e.preventDefault();
      copyToClipboard(outTa.value).then(ok => hintTip(card.querySelector('[data-f="copy"]'), ok ? L('已复制', 'Copied') : L('复制失败', 'Copy failed')));
    });
    runBtn.addEventListener('click', e => { e.preventDefault(); run(); });
    applyBtn.addEventListener('click', e => { e.preventDefault(); apply(); });
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    modeSel.focus();
  }

  // ---------- 表格尺寸选择器（最多 9x9） ----------
  let closeGridPop = null;
  function openTablePicker(anchor, ta) {
    if (closeGridPop) {
      const same = closeGridPop.anchor === anchor;
      closeGridPop();
      if (same) return;
    }
    const MAX = 9;
    const pop = document.createElement('div');
    pop.className = 'sge-grid-pop';
    const body = document.createElement('div'); body.className = 'sge-grid-body';
    const grid = document.createElement('div'); grid.className = 'sge-grid';
    grid.style.gridTemplateColumns = 'repeat(' + MAX + ', 14px)';
    const label = document.createElement('div'); label.className = 'sge-grid-size';
    body.append(grid, label);
    pop.appendChild(body);
    const cells = [];
    let curR = 2, curC = 2;
    function paint() {
      cells.forEach(el => {
        el.className = 'sge-grid-cell' + (+el.dataset.c <= curC && +el.dataset.r <= curR ? ' sge-grid-on' : '');
      });
      label.textContent = curC + ' x ' + curR;
    }
    for (let r = 1; r <= MAX; r++) {
      for (let c = 1; c <= MAX; c++) {
        const cell = document.createElement('div');
        cell.className = 'sge-grid-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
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
    pop.style.left = Math.max(8, Math.min(ar.left + window.scrollX, window.innerWidth - pop.offsetWidth - 8 + window.scrollX)) + 'px';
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

  // ==================== 图片处理与上传 ====================
  function decodeImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(L('图片无法解码', 'Cannot decode image'))); };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error(L('编码失败', 'Encoding failed'))), type, quality);
      } catch (e) { reject(e); }
    });
  }

  function scaleCanvas(src, ratio) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * ratio));
    c.height = Math.max(1, Math.round(src.height * ratio));
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  async function encodeJpegLadder(canvas) {
    let src = canvas;
    for (let round = 0; round < 3; round++) {
      for (const q of [0.9, 0.82, 0.72, 0.6]) {
        const blob = await canvasToBlob(src, 'image/jpeg', q);
        if (blob.size <= MAX_IMAGE) return blob;
      }
      src = scaleCanvas(canvas, Math.pow(0.75, round + 1));
    }
    throw new Error(L('压缩后仍超过 2 MB 上限', 'Still over 2 MB after compression'));
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error(L('读取图片失败', 'Failed to read image')));
      fr.readAsDataURL(blob);
    });
  }

  // 返回 { blob, name, mime, note }
  async function prepareGuideImage(file) {
    const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    let kind = imageKind(head);
    const looksImage = kind || /^image\//i.test(file.type || '') || /\.(heic|heif|webp|avif|bmp)$/i.test(file.name || '');
    if (!looksImage) throw new Error(L('仅支持 PNG / JPG / GIF / WebP / AVIF / BMP 图片', 'PNG/JPG/GIF/WebP/AVIF/BMP only'));

    if (kind === 'gif') {
      if (file.size > MAX_IMAGE) throw new Error(L('GIF 超过 2 MB 无法自动压缩：', 'GIF over 2 MB cannot be auto-compressed: ') + fmtBytes(file.size));
      return { blob: file, mime: 'image/gif', name: sanitizeImageName(file.name, 'gif'), note: '' };
    }
    if ((kind === 'png' || kind === 'jpg') && file.size <= MAX_IMAGE) {
      const ext = kind === 'jpg' ? 'jpg' : 'png';
      return { blob: file, mime: kind === 'jpg' ? 'image/jpeg' : 'image/png', name: sanitizeImageName(file.name, ext), note: '' };
    }

    let img;
    try { img = await decodeImage(file); }
    catch (e) {
      if (kind === 'heic' || /\.(heic|heif)$/i.test(file.name || '')) {
        throw new Error(L('浏览器无法解码 HEIC，请先转为 JPG/PNG 再上传', 'Cannot decode HEIC here; convert to JPG/PNG first'));
      }
      throw e;
    }
    const maxSide = 4096;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const ctx = canvas.getContext('2d');
    // JPEG 无透明通道：非透明转码时铺白底，避免透明区域变黑
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await encodeJpegLadder(canvas);
    const label = (kind || 'img').toUpperCase() + '→JPG';
    const note = kind === 'png'
      ? L('原图超 2 MB，已转为 JPG（透明区域将变白）', 'Over 2 MB, converted to JPG (transparency lost)')
      : L(label + ' 已自动转为 JPG 并压缩', label + ' converted to JPG and compressed');
    return { blob, mime: 'image/jpeg', name: sanitizeImageName(file.name, 'jpg'), note };
  }

  function uploadHostAllowed(url) {
    if (!url || url.protocol !== 'https:') return false;
    const host = url.hostname;
    return url.origin === 'https://steamcommunity.com' ||
      /(^|\.)steamserver\.net$/.test(host) ||
      /(^|\.)steampowered\.com$/.test(host);
  }

  async function fetchManageUploadForm(guideId) {
    const url = 'https://steamcommunity.com/sharedfiles/manageguide/?id=' + encodeURIComponent(guideId);
    const res = await fetch(url, { credentials: 'include', cache: 'no-store' });
    if (!res.ok) throw new Error(L('读取指南管理页失败（HTTP ', 'Failed to load manage page (HTTP ') + res.status + '）');
    const html = await res.text();
    if (/global_action_link[^>]*href="[^"]*\/login/i.test(html) || /g_steamID\s*=\s*false/.test(html)) {
      throw new Error(L('Steam 登录已失效，请刷新页面重新登录', 'Steam login expired, please sign in again'));
    }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const source = doc.querySelector('form#PreviewFileUpload, form[name="PreviewFileUpload"], form[action*="ugcupload"]');
    if (!source) {
      throw new Error(L('未找到图片上传表单（可能没有该指南的编辑权限）', 'Upload form not found (no edit permission?)'));
    }
    const action = new URL(source.getAttribute('action') || '', 'https://steamcommunity.com/');
    if (!uploadHostAllowed(action)) throw new Error(L('上传地址不在 Steam 域内，已阻止', 'Upload host not allowed'));
    const hidden = [];
    source.querySelectorAll('input[type="hidden"][name]').forEach(i => hidden.push([i.name, i.value]));
    return { action: action.href, hidden };
  }

  function submitUploadForm(formInfo, file) {
    return new Promise((resolve, reject) => {
      const unique = 'sge' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '_' + file.name;
      const frameName = 'sgeUpload' + Date.now() + Math.random().toString(36).slice(2, 6);
      const frame = document.createElement('iframe');
      frame.name = frameName;
      frame.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;top:0;border:0;';
      document.body.appendChild(frame);
      const form = document.createElement('form');
      form.method = 'post';
      form.enctype = 'multipart/form-data';
      form.action = formInfo.action;
      form.target = frameName;
      form.style.display = 'none';
      formInfo.hidden.forEach(pair => {
        const i = document.createElement('input');
        i.type = 'hidden'; i.name = pair[0]; i.value = pair[1];
        form.appendChild(i);
      });
      const input = document.createElement('input');
      input.type = 'file';
      input.name = 'file';
      const dt = new DataTransfer();
      dt.items.add(new File([file], unique, { type: file.type || 'image/png' }));
      input.files = dt.files;
      form.appendChild(input);
      document.body.appendChild(form);

      let done = false;
      const cleanup = () => { clearTimeout(timer); form.remove(); frame.remove(); };
      const finish = (err, id) => {
        if (done) return;
        done = true;
        cleanup();
        if (err) reject(err); else resolve(id);
      };
      const timer = setTimeout(() => finish(new Error(L('上传超时，请重试', 'Upload timed out, try again'))), 150000);

      frame.addEventListener('load', () => {
        if (done) return;
        let href = '';
        try { href = frame.contentWindow.location.href; } catch (e) { return; } // 仍在上传域，继续等
        if (!href || href.indexOf('about:blank') === 0) return;
        if (!/^https:\/\/steamcommunity\.com\//i.test(href)) return;
        const ids = extractPreviewIds(href);
        if (ids.length) return finish(null, ids[ids.length - 1]);
        let html = '';
        try { html = frame.contentDocument.documentElement.outerHTML; } catch (e) { /* 忽略 */ }
        const id = extractPreviewIdFromHtml(html, unique);
        if (id) return finish(null, id);
        let why = '';
        try {
          const box = frame.contentDocument.querySelector('#message h3, .error_ctn h3, #error_display, .formRowError');
          if (box) why = box.textContent.trim().slice(0, 160);
        } catch (e) { /* 忽略 */ }
        finish(new Error(L('Steam 未接受图片', 'Steam rejected the image') + (why ? '：' + why : '')));
      });
      try { form.submit(); }
      catch (e) { finish(new Error(L('无法提交上传表单', 'Cannot submit upload form'))); }
    });
  }

  async function uploadGuideImage(guideId, file) {
    const prepared = await prepareGuideImage(file);
    const formInfo = await fetchManageUploadForm(guideId);
    const id = await submitUploadForm(formInfo, prepared.blob);
    return { id, name: prepared.name, note: prepared.note, blob: prepared.blob };
  }

  // ==================== 编辑器实例 ====================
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
    { label: L('剧透', 'Spoiler'), title: L('防剧透折叠（点击预览中展开）', 'Spoiler (click to reveal in preview)'), open: '[spoiler]', close: '[/spoiler]', ph: L('防剧透文本', 'Spoiler text') },
    { sep: true },
    { label: L('引用', 'Quote'), title: L('引用块（可填被引用者）', 'Quote (optional author)'), act: 'quote' },
    { label: L('代码', 'Code'), title: L('等宽代码块', 'Code block'), open: '[code]', close: '[/code]', ph: L('代码或文本', 'Code or text') },
    { label: 'Noparse', title: L('原样显示，不解析内部 BBCode', 'Show raw text without parsing BBCode'), open: '[noparse]', close: '[/noparse]', ph: L('原样文本', 'Raw text') },
    { label: L('链接', 'Link'), title: L('插入超链接（Ctrl+K）', 'Insert link (Ctrl+K)'), act: 'link' },
    { sep: true },
    { label: L('列表', 'List'), title: L('无序列表', 'Bullet list'), act: 'list:list' },
    { label: L('序表', 'Numbered'), title: L('有序列表', 'Numbered list'), act: 'list:olist' },
    { label: L('表格', 'Table'), title: L('插入自定义表格（最多 9x9）', 'Insert table (up to 9x9)'), act: 'table' },
    { label: L('分隔线', 'Rule'), title: L('水平分隔线', 'Horizontal rule'), block: '[hr]' },
    { sep: true },
    { label: L('传图', 'Image'), title: L('上传图片到指南图片库并插入（也可拖放或直接粘贴图片）', 'Upload image to guide library & insert (or drop/paste an image)'), act: 'image' },
    { label: 'Ytb', title: L('粘贴 YouTube 链接（独占一行，预览显示视频卡片）', 'Paste a YouTube link (own line renders a video card)'), act: 'youtube' },
    { sep: true },
    { label: L('MD转BB', 'MD→BB'), title: L('粘贴 Markdown 文本，转换为 Steam BBCode 并插入', 'Paste Markdown, convert to Steam BBCode and insert'), act: 'md2bb' },
    { label: L('复制MD', 'Copy MD'), title: L('把当前章节转换为 Markdown 并复制到剪贴板', 'Convert current section to Markdown and copy'), act: 'copyMd' },
    { sep: true },
    { label: '✦ ' + L('AI润色', 'AI Polish'), title: L('用 AI 润色/校对/撰写当前选区或全文（严格保留 BBCode 标签）', 'AI polish / proofread / write the selection or whole section (BBCode tags preserved)'), act: 'ai' },
    { label: L('AI设置', 'AI Setup'), title: L('配置 AI 接口地址、模型与 API Key（仅存本机）', 'Configure AI endpoint, model & API Key (local only)'), act: 'aisetup' },
    { sep: true },
    { label: '👁 ' + L('预览', 'Preview'), title: L('切换实时预览', 'Toggle live preview'), act: 'preview' }
  ];

  function buildToolbar(ta, inst) {
    const bar = document.createElement('div');
    bar.className = 'sge-toolbar';
    BUTTONS.forEach(b => {
      if (b.sep) {
        const sep = document.createElement('span');
        sep.className = 'sge-sep';
        bar.appendChild(sep);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      btn.title = b.title;
      if (b.bold) btn.classList.add('sge-bold');
      if (b.italic) btn.classList.add('sge-italic');
      if (b.underline) btn.classList.add('sge-underline');
      if (b.strike) btn.classList.add('sge-strike');
      if (b.label === 'H1' || b.label === 'H2' || b.label === 'H3') btn.classList.add('sge-' + b.label.toLowerCase());
      if (b.act === 'preview') btn._sgePreviewBtn = true;
      btn.addEventListener('mousedown', e => e.preventDefault());
      btn.addEventListener('click', () => handleToolbarClick(b, btn, ta, inst));
      bar.appendChild(btn);
    });
    return bar;
  }

  function handleToolbarClick(b, btn, ta, inst) {
    if (b.act === 'preview') { togglePreview(ta, btn, inst); return; }
    if (b.act === 'quote') {
      openPromptDialog(ta, L('被引用者昵称（留空为普通引用）', 'Quote author (blank for plain quote)'), '', v => {
        const a = String(v || '').trim();
        wrapSelection(ta, a ? '[quote=' + a + ']' : '[quote]', '[/quote]', L('引用文本', 'Quoted text'));
      });
      return;
    }
    if (b.act === 'link') { openLinkDialog(ta); return; }
    if (b.act === 'image') {
      inst.savedSel = [ta.selectionStart, ta.selectionEnd];
      requestImageUpload(ta, btn);
      return;
    }
    if (b.act === 'youtube') {
      openPromptDialog(ta, L('粘贴 YouTube 视频链接', 'Paste a YouTube video link'), '', v => {
        const u = String(v || '').trim();
        if (!u) return;
        const id = youtubeId(u);
        const text = id ? 'https://www.youtube.com/watch?v=' + id : u;
        const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
        const before = ta.value.slice(Math.max(0, start - 1), start);
        insertBlock(ta, (before && before !== '\n' ? '\n' : '') + text + '\n');
      });
      return;
    }
    if (b.act === 'md2bb') { openMdDialog(ta); return; }
    if (b.act === 'ai') { openAiDialog(ta, inst); return; }
    if (b.act === 'aisetup') { openAiSettingsDialog(ta); return; }
    if (b.act === 'copyMd') {
      const txt = bbToMarkdown(ta.value);
      copyToClipboard(txt).then(ok => hintTip(btn, ok ? L('已复制为 Markdown', 'Copied as Markdown') : L('复制失败', 'Copy failed')));
      return;
    }
    if (b.act === 'table') { openTablePicker(btn, ta); return; }
    if (b.act === 'list:list') { insertBlock(ta, buildListBlock(ta, 'list')); return; }
    if (b.act === 'list:olist') { insertBlock(ta, buildListBlock(ta, 'olist')); return; }
    if (b.block) { insertBlock(ta, b.block); return; }
    if (b.open) { wrapSelection(ta, b.open, b.close, b.ph || ''); }
  }

  function togglePreview(ta, btn, inst) {
    const pane = inst.preview;
    const open = pane.classList.toggle('sge-open');
    if (btn) btn.classList.toggle('sge-on', open);
    prefs.preview = open;
    savePrefs();
    if (open) updatePreview(inst);
  }

  function updatePreview(inst) {
    const ta = inst.ta;
    const pane = inst.preview;
    if (!pane.classList.contains('sge-open')) return;
    const src = ta.value;
    if (!src.trim()) {
      pane.innerHTML = '<div class="sge-pempty">' + escHtml(L('输入内容后这里会实时显示指南章节的渲染效果', 'The rendered section preview appears here as you type')) + '</div>';
      return;
    }
    pane.innerHTML = renderBBCode(src, {
      imageUrl: id => {
        const hit = sessionImages.get(String(id));
        return hit ? hit.url : '';
      },
      ytLabel: L('点击打开 YouTube 视频', 'Open on YouTube'),
      spoilerTitle: L('点击显示剧透', 'Click to reveal'),
      quoteColon: L('：', ': ')
    });
  }

  function updateCounter(inst) {
    const ta = inst.ta;
    const chars = ta.value.length;
    const bytes = utf8Bytes(ta.value);
    const imgs = (ta.value.match(/\[previewimg=/gi) || []).length;
    // 以字节为准：Steam 章节上限 8000 字节，中文约 3 字节/字，按字符数看会严重低估
    inst.counter.textContent = bytes.toLocaleString('en-US') + ' / ' + MAX_LEN.toLocaleString('en-US') + L(' 字节', ' bytes') +
      ' (' + chars.toLocaleString('en-US') + L(' 字符', ' chars') + ') · ' + imgs + L(' 张图片', ' image(s)');
    inst.counter.style.color = bytes > MAX_LEN ? '#e58c8c' : (bytes > MAX_LEN * 0.9 ? '#e5c58c' : '#8f98a0');
    inst.counter.title = bytes > MAX_LEN
      ? L('已超过 Steam 8000 字节上限，保存会报 Failure code 8，请拆分到多个章节', 'Over Steam’s 8000-byte limit; saving fails with Failure code 8. Split into sections.')
      : '';
  }

  // ---------- 草稿 ----------
  function draftKeyFor() {
    return DRAFT_PREFIX + (GUIDE_ID || 'new') + ':' + (SECTION_ID || location.pathname);
  }

  function readDraft(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || typeof o.v !== 'string' || !o.t || Date.now() - o.t > DRAFT_TTL) {
        localStorage.removeItem(key);
        return null;
      }
      return o;
    } catch (e) { return null; }
  }

  function writeDraft(inst) {
    const key = inst.draftKey;
    const v = inst.ta.value;
    if (!v.trim()) {
      try { localStorage.removeItem(key); } catch (e) { /* 忽略 */ }
      return;
    }
    if (inst.lastSaved === v) return;
    try {
      localStorage.setItem(key, JSON.stringify({ v: v, t: Date.now() }));
      inst.lastSaved = v;
      const p = n => String(n).padStart(2, '0');
      const d = new Date();
      inst.saved.textContent = L('草稿已保存 ', 'Draft saved ') + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { /* 存储满等情况忽略 */ }
  }

  function buildDraftBar(inst, draft) {
    const bar = document.createElement('div');
    bar.className = 'sge-draftbar';
    const txt = document.createElement('span');
    txt.textContent = L('发现 ', 'Found a local draft from ') + fmtTime(draft.t) + L(' 保存的本地草稿', '');
    const actions = document.createElement('span');
    const restore = document.createElement('a');
    restore.href = 'javascript:void(0)';
    restore.textContent = L('恢复草稿', 'Restore');
    restore.addEventListener('click', e => {
      e.preventDefault();
      inst.ta.value = draft.v;
      inst.lastSaved = null;
      afterInsert(inst.ta, false);
      bar.remove();
      hintTip(inst.ta, L('已恢复本地草稿', 'Draft restored'));
    });
    const drop = document.createElement('a');
    drop.href = 'javascript:void(0)';
    drop.textContent = L('放弃草稿', 'Discard');
    drop.addEventListener('click', e => {
      e.preventDefault();
      try { localStorage.removeItem(inst.draftKey); } catch (err) { /* 忽略 */ }
      inst.lastSaved = null;
      bar.remove();
    });
    actions.append(restore, drop);
    bar.append(txt, actions);
    return bar;
  }

  // ---------- 图片上传（队列） ----------
  function requestImageUpload(ta, anchor) {
    const inst = ta._sgeInst;
    if (!inst) return;
    if (!GUIDE_ID) {
      hintTip(anchor, L('缺少指南 ID，无法传图（请从指南管理页进入章节编辑）', 'No guide id; open section editor from guide management'));
      return;
    }
    inst.fileInput.click();
  }

  function queueImages(inst, files) {
    const list = Array.from(files || []).filter(Boolean);
    if (!list.length) return;
    if (!GUIDE_ID) {
      hintTip(inst.ta, L('缺少指南 ID，无法传图', 'No guide id; cannot upload'));
      return;
    }
    inst.uploadChain = inst.uploadChain.then(async () => {
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        setStatus(inst, L('正在上传图片 ', 'Uploading image ') + (i + 1) + '/' + list.length + '：' + (file.name || 'image') + '…', false);
        try {
          const res = await uploadGuideImage(GUIDE_ID, file);
          const url = await blobToDataUrl(res.blob);
          sessionImages.set(res.id, { url: url, name: res.name });
          const tag = buildImageTag(res.id, prefs.size, prefs.float, res.name);
          insertImageTag(inst.ta, tag);
          updatePreview(inst);
          setStatus(inst, L('已上传并插入：', 'Uploaded & inserted: ') + res.name + '（#' + res.id + '）' + (res.note ? ' · ' + res.note : ''), false);
          inst.saved.textContent = '';
        } catch (err) {
          const msg = (err && err.message) ? err.message : String(err);
          setStatus(inst, L('上传失败：', 'Upload failed: ') + msg, true);
          hintTip(inst.ta, L('上传失败：', 'Upload failed: ') + msg);
        }
      }
    }).catch(() => {});
  }

  function setStatus(inst, text, isErr) {
    inst.status.textContent = text || '';
    inst.status.className = 'sge-status' + (isErr ? ' sge-err' : '');
  }

  // ---------- 粘贴增强 / 拖放 / 快捷键 ----------
  function bindPaste(inst) {
    const ta = inst.ta;
    ta.addEventListener('paste', e => {
      const cd = e.clipboardData;
      if (!cd) return;
      // 1) 剪贴板图片
      let imgFile = null;
      const items = cd.items ? Array.from(cd.items) : [];
      for (const it of items) {
        if (it.kind === 'file' && /^image\//i.test(it.type || '')) {
          try { imgFile = it.getAsFile(); } catch (err) { imgFile = null; }
          if (imgFile) break;
        }
      }
      if (imgFile) {
        e.preventDefault();
        queueImages(inst, [imgFile]);
        return;
      }
      const text = (cd.getData('text/plain') || '').trim();
      const html = cd.getData('text/html') || '';
      const start = ta.selectionStart, end = ta.selectionEnd;
      // 2) 选中文字时粘贴 URL → 包成链接
      if (text && /^(https?:\/\/|steam:\/\/)\S+$/i.test(text) && start !== end) {
        const href = /^steam:\/\//i.test(text) ? text : safeHref(text);
        if (href) {
          e.preventDefault();
          ta.setRangeText('[url=' + href + ']' + ta.value.slice(start, end) + '[/url]', start, end, 'end');
          afterInsert(ta);
          return;
        }
      }
      // 3) 富文本粘贴 → BBCode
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

  function bindDrop(inst) {
    const box = inst.taBox;
    let depth = 0;
    const hasFiles = e => {
      const dt = e.dataTransfer;
      if (!dt) return false;
      const types = dt.types ? Array.from(dt.types) : [];
      return types.indexOf('Files') >= 0;
    };
    box.addEventListener('dragenter', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      box.classList.add('sge-dragover');
    });
    box.addEventListener('dragover', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      box.classList.add('sge-dragover');
    });
    box.addEventListener('dragleave', e => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) box.classList.remove('sge-dragover');
    });
    box.addEventListener('drop', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      box.classList.remove('sge-dragover');
      const files = Array.from(e.dataTransfer.files || []);
      const images = files.filter(f => /^image\//i.test(f.type || '') || /\.(png|jpe?g|gif|webp|avif|bmp|heic|heif)$/i.test(f.name || ''));
      if (images.length) queueImages(inst, images);
      else hintTip(inst.ta, L('仅支持拖入图片文件', 'Drop image files only'));
    });
  }

  function bindShortcuts(inst) {
    const ta = inst.ta;
    ta.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = String(e.key || '').toLowerCase();
      const run = fn => { e.preventDefault(); e.stopPropagation(); fn(); };
      if (k === 's' && !e.shiftKey && !e.altKey) {
        run(() => {
          try { writeDraft(inst); } catch (err) { /* 忽略 */ }
          const ok = clickNativeSave();
          hintTip(ta, ok ? L('已触发页面保存', 'Page save triggered') : L('未找到页面保存按钮，请手动点击保存', 'No native save button found, click Save manually'));
        });
      } else if (e.shiftKey && !e.altKey && k === 's') {
        run(() => wrapSelection(ta, '[spoiler]', '[/spoiler]', L('防剧透文本', 'Spoiler text')));
      } else if (e.altKey && (k === '1' || k === '2' || k === '3')) {
        run(() => wrapSelection(ta, '[h' + k + ']', '[/h' + k + ']', L('标题文本', 'Heading text')));
      } else if (!e.shiftKey && e.altKey && k === 'a') {
        run(() => openAiDialog(ta, ta._sgeInst));
      } else if (!e.shiftKey && !e.altKey && k === 'b') {
        run(() => wrapSelection(ta, '[b]', '[/b]', L('粗体文本', 'Bold text')));
      } else if (!e.shiftKey && !e.altKey && k === 'i') {
        run(() => wrapSelection(ta, '[i]', '[/i]', L('斜体文本', 'Italic text')));
      } else if (!e.shiftKey && !e.altKey && k === 'u') {
        run(() => wrapSelection(ta, '[u]', '[/u]', L('下划线文本', 'Underlined text')));
      } else if (!e.shiftKey && !e.altKey && k === 'k') {
        run(() => openLinkDialog(ta));
      }
    });
  }

  // 触发 Steam 页面自带的保存按钮
  function clickNativeSave() {
    const inOurUi = el => !!(el.closest && el.closest('.sge-wrap, .sge-dlg-mask, .sge-hint'));
    const visible = el => {
      if (!el || inOurUi(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    // 1) javascript:SaveXxx() / SubmitXxx() 链接
    const jsLinks = Array.from(document.querySelectorAll('a[href^="javascript:"]')).filter(visible);
    for (const a of jsLinks) {
      const href = a.getAttribute('href') || '';
      if (/javascript:\s*(?:void\()?.*(?:Save|Submit|Publish)/i.test(href)) return fireClick(a);
    }
    // 2) 看起来像保存按钮的元素（文字 / value / id）
    const all = Array.from(document.querySelectorAll('a.btn_green_white_innerfade, a.btnv6_lightblue_blue, input[type="submit"], button, a.button, a[role="button"]')).filter(visible);
    const saveWord = L('保存|提交|继续|发布', 'save|submit|continue|publish');
    const re = new RegExp(saveWord, 'i');
    for (const el of all) {
      const label = (el.textContent || '').trim() + ' ' + (el.value || '') + ' ' + (el.id || '');
      if (re.test(label)) {
        if (/cancel|取消|delete|删除|remove|移除/i.test(label)) continue;
        return fireClick(el);
      }
    }
    return false;
  }
  function fireClick(el) {
    try { el.click(); return true; } catch (e) { return false; }
  }

  // ==================== 组装单个编辑器 ====================
  function enhanceTextarea(ta, opts) {
    if (!ta || ta._sgeEnhanced) return;
    ta._sgeEnhanced = true;

    const inst = {
      ta, uploadChain: Promise.resolve(), lastSaved: null,
      draftKey: draftKeyFor(), guideId: (opts && opts.guideId) || GUIDE_ID
    };

    const wrap = document.createElement('div');
    wrap.className = 'sge-wrap';

    const toolbar = buildToolbar(ta, inst);

    // 子栏：图片尺寸 / 浮动 + 状态
    const subbar = document.createElement('div');
    subbar.className = 'sge-subbar';
    const sizeLab = document.createElement('label');
    sizeLab.append(document.createTextNode(L('传图尺寸', 'Image size')));
    const sizeSel = document.createElement('select');
    [['sizeFull', L('完整', 'Full')], ['sizeThumb', L('缩略', 'Thumb')], ['sizeOriginal', L('原始', 'Original')]].forEach(([v, label]) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = label;
      sizeSel.appendChild(o);
    });
    sizeSel.value = prefs.size;
    sizeLab.appendChild(sizeSel);

    const floatLab = document.createElement('label');
    floatLab.append(document.createTextNode(L('排版', 'Layout')));
    const floatSel = document.createElement('select');
    [['inline', L('行内', 'Inline')], ['floatLeft', L('左浮', 'Float left')], ['floatRight', L('右浮', 'Float right')]].forEach(([v, label]) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = label;
      floatSel.appendChild(o);
    });
    floatSel.value = prefs.float;
    floatLab.appendChild(floatSel);

    sizeSel.addEventListener('change', () => { prefs.size = sizeSel.value; savePrefs(); });
    floatSel.addEventListener('change', () => { prefs.float = floatSel.value; savePrefs(); });

    const status = document.createElement('span');
    status.className = 'sge-status';
    subbar.append(sizeLab, floatLab, status);

    // 输入框外层
    const taBox = document.createElement('div');
    taBox.className = 'sge-ta-box';
    taBox.dataset.drop = L('松开鼠标上传图片到指南图片库', 'Drop to upload to the guide image library');
    const parent = ta.parentNode;
    parent.insertBefore(wrap, ta);
    wrap.appendChild(toolbar);
    wrap.appendChild(subbar);
    wrap.appendChild(taBox);
    taBox.appendChild(ta);

    // 字数条
    const countBar = document.createElement('div');
    countBar.className = 'sge-countbar';
    const counter = document.createElement('span');
    counter.className = 'sge-count';
    const saved = document.createElement('span');
    saved.className = 'sge-saved';
    countBar.append(counter, saved);
    wrap.appendChild(countBar);

    // 草稿恢复提示
    const existingDraft = readDraft(inst.draftKey);
    if (existingDraft && existingDraft.v !== ta.value) {
      const bar = buildDraftBar(inst, existingDraft);
      wrap.appendChild(bar);
    }

    // 预览区
    const preview = document.createElement('div');
    preview.className = 'sge-preview';
    wrap.appendChild(preview);

    // 隐藏文件选择器
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/png,image/jpeg,image/gif,image/webp,image/avif,image/bmp,image/heic,image/heif';
    fileInput.style.display = 'none';
    wrap.appendChild(fileInput);
    fileInput.addEventListener('change', () => {
      const files = Array.from(fileInput.files || []);
      fileInput.value = '';
      if (inst.savedSel && inst.savedSel[0] != null) {
        try { ta.setSelectionRange(inst.savedSel[0], inst.savedSel[1]); } catch (e) { /* 忽略 */ }
      }
      inst.savedSel = null;
      queueImages(inst, files);
    });

    inst.toolbar = toolbar;
    inst.subbar = subbar;
    inst.taBox = taBox;
    inst.counter = counter;
    inst.saved = saved;
    inst.preview = preview;
    inst.status = status;
    inst.fileInput = fileInput;
    inst.sizeSel = sizeSel;
    inst.floatSel = floatSel;
    ta._sgeInst = inst;

    inst.update = function () {
      updateCounter(inst);
      updatePreview(inst);
    };
    ta._sgeUpdate = inst.update;

    // 预览区默认展开状态
    const previewBtn = Array.from(toolbar.querySelectorAll('button')).find(b => b._sgePreviewBtn);
    if (prefs.preview) {
      preview.classList.add('sge-open');
      if (previewBtn) previewBtn.classList.add('sge-on');
    }

    // 事件
    ta.addEventListener('input', () => {
      updateCounter(inst);
      updatePreview(inst);
      clearTimeout(inst.saveTimer);
      inst.saveTimer = setTimeout(() => writeDraft(inst), 700);
      setStatus(inst, '', false);
    });
    bindPaste(inst);
    bindDrop(inst);
    bindShortcuts(inst);
    updateCounter(inst);
    updatePreview(inst);
    enhanced.push(inst);
  }

  // ==================== 指南基本信息页草稿保护 ====================
  function enhanceBasicsPage() {
    const title = document.querySelector('#title, input[name="title"]');
    const desc = document.querySelector('textarea#description, textarea[name="description"]');
    if (!title && !desc) return;
    const anchor = desc || title;
    if (anchor._sgeBasicsDone) return;
    anchor._sgeBasicsDone = true;

    const key = BASIC_DRAFT_PREFIX + (QS.get('id') || QS.get('appid') || location.pathname);
    let timer = 0;
    const readVals = () => ({ title: title ? title.value : '', desc: desc ? desc.value : '' });
    const writeDraft = () => {
      clearTimeout(timer);
      const v = readVals();
      if (!v.title.trim() && !v.desc.trim()) {
        try { localStorage.removeItem(key); } catch (e) { /* 忽略 */ }
        return;
      }
      try { localStorage.setItem(key, JSON.stringify({ title: v.title, desc: v.desc, t: Date.now() })); } catch (e) { /* 忽略 */ }
    };
    const onInput = () => {
      clearTimeout(timer);
      timer = setTimeout(writeDraft, 700);
    };
    if (title) title.addEventListener('input', onInput);
    if (desc) desc.addEventListener('input', onInput);
    window.addEventListener('pagehide', writeDraft);

    const cur = readVals();
    if (cur.title.trim() || cur.desc.trim()) return; // 已有内容（编辑旧指南），不覆盖
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { draft = null; }
    if (!draft || !draft.t || Date.now() - draft.t > DRAFT_TTL) return;
    const hasText = String(draft.title || '').trim() || String(draft.desc || '').trim();
    if (!hasText) return;

    if (title && draft.title) {
      title.value = draft.title;
      title.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (desc && draft.desc) {
      desc.value = draft.desc;
      desc.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const bar = document.createElement('div');
    bar.className = 'sge-draftbar sge-basics-draft';
    const txt = document.createElement('span');
    txt.textContent = L('已恢复 ', 'Restored ') + fmtTime(draft.t) + L(' 保存的指南基本信息草稿', ' guide basics draft');
    const drop = document.createElement('a');
    drop.href = 'javascript:void(0)';
    drop.textContent = L('放弃草稿', 'Discard');
    drop.addEventListener('click', e => {
      e.preventDefault();
      try { localStorage.removeItem(key); } catch (err) { /* 忽略 */ }
      bar.remove();
    });
    bar.append(txt, drop);
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);
  }

  // ==================== 注入调度 ====================
  function pickTextareas() {
    const all = Array.from(document.querySelectorAll('textarea')).filter(ta => {
      if (ta.closest && ta.closest('.sge-wrap')) return false;
      if (ta._sgeEnhanced) return false;
      const r = ta.getBoundingClientRect();
      return r.width > 180 && r.height > 60;
    });
    const preferred = all.filter(ta => {
      const id = (ta.id || '').toLowerCase();
      const name = (ta.name || '').toLowerCase();
      return id === 'description' || name === 'description' || /section|guide|content|body/.test(id + ' ' + name);
    });
    if (preferred.length) return [preferred[0]];
    if (all.length) return [all[0]];
    return [];
  }

  let injectTimer = null;
  function tryInject() {
    if (IS_SECTION) {
      const list = pickTextareas();
      if (!list.length) return;
      injectStyle();
      list.forEach(ta => enhanceTextarea(ta, { guideId: GUIDE_ID }));
    } else if (IS_BASICS) {
      if (!document.querySelector('#title, input[name="title"], textarea#description, textarea[name="description"]')) return;
      injectStyle();
      enhanceBasicsPage();
    }
  }

  function startObserver() {
    const obs = new MutationObserver(() => {
      clearTimeout(injectTimer);
      injectTimer = setTimeout(tryInject, 300);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // 剧透点击展开（事件委托）
  document.addEventListener('click', e => {
    const t = e.target;
    if (t && t.closest) {
      const sp = t.closest('.sge-spoiler');
      if (sp) sp.classList.toggle('sge-reveal');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target;
    if (t && t.classList && t.classList.contains('sge-spoiler')) {
      e.preventDefault();
      t.classList.toggle('sge-reveal');
    }
  });

  function main() {
    if (window.top !== window.self) return;
    try { gcDrafts(); } catch (e) { /* 忽略 */ }
    tryInject();
    startObserver();
    window.addEventListener('pagehide', () => {
      enhanced.forEach(inst => {
        clearTimeout(inst.saveTimer);
        writeDraft(inst);
      });
      if (IS_BASICS) {
        const desc = document.querySelector('textarea#description, textarea[name="description"]');
        const title = document.querySelector('#title, input[name="title"]');
        if (desc || title) {
          const key = BASIC_DRAFT_PREFIX + (QS.get('id') || QS.get('appid') || location.pathname);
          const tv = title ? title.value : '';
          const dv = desc ? desc.value : '';
          try {
            if (tv.trim() || dv.trim()) localStorage.setItem(key, JSON.stringify({ title: tv, desc: dv, t: Date.now() }));
          } catch (e) { /* 忽略 */ }
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
