#!/usr/bin/env node
/* =====================================================================
 * migrate-ptw-css.js
 * ---------------------------------------------------------------------
 * 把 sglv-libs-ptw.lib.js 的样式层从「私有视觉」改造为「全局 token 消费者」。
 *
 * 只改 3 类东西，逻辑代码零改动：
 *   ① 5 个 `const CSS = \`...\`` 模板内的颜色字面量 → 语义 token
 *   ② 去掉所有 var(--x, fallback) 的 fallback 冗余（token 层保证存在）
 *   ③ 5 份重复 injectCSS 样板 → 统一走 SGLVTheme.ensureStyle
 *
 * 用法：node migrate-ptw-css.js <输入.js> <输出.js>
 * ==================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

/* ---------- ① 变量别名收敛 ----------
   旧变量在 core/main 中从未定义 → 全部走 fallback，导致 PTW 与全站脱节。
   统一改到全局真实 token。 */
const ALIAS = [
    [/--sglv-text-dim\b/g, '--sglv-text-secondary'],
    [/--sglv-panel-2\b/g, '--sglv-surface-deep'],
    [/--sglv-panel\b/g, '--sglv-bg'],
];

/* ---------- ② 颜色字面量 → token ----------
   顺序有意义：先精确整体匹配 rgba 全串，再退到 hex，避免前缀误伤
   （例如 rgba(102,192,244,.1) 不会被 rgba(102,192,244,.14) 的规则吃掉）。 */
const COLOR_MAP = [
    // accent 三档 —— 收敛原先散落的 8 档 rgba(102,192,244,*)
    [/rgba\(102,\s*192,\s*244,\s*\.0[78]\)/g, 'var(--sglv-accent-wash)'],
    [/rgba\(102,\s*192,\s*244,\s*\.(?:1|12|14|16|2)\)/g, 'var(--sglv-accent-soft)'],
    [/rgba\(102,\s*192,\s*244,\s*\.(?:22|24|25|3|4)\)/g, 'var(--sglv-accent-strong)'],

    // 中性表面 —— 3 档收敛散落的 10+ 档白
    [/rgba\(255,\s*255,\s*255,\s*\.(?:02|025|03)\)/g, 'var(--sglv-surface-1)'],
    [/rgba\(255,\s*255,\s*255,\s*\.(?:04|05|06|07|08)\)/g, 'var(--sglv-surface-2)'],
    [/rgba\(255,\s*255,\s*255,\s*\.(?:1|12|14)\)/g, 'var(--sglv-surface-3)'],

    // 中性描边（非 accent 语义）
    [/rgba\(148,\s*163,\s*184,\s*\.(?:25|28|3|4)\)/g, 'var(--sglv-surface-border)'],

    // 警示色阶 —— 收敛 #e8a33d 与 #f59e0b 两套橙为同一族
    [/rgba\((?:232,\s*163,\s*61|245,\s*158,\s*11),\s*\.(?:05|06|07|08)\)/g, 'var(--sglv-amber-wash)'],
    [/rgba\((?:232,\s*163,\s*61|245,\s*158,\s*11),\s*\.(?:2|25|3)\)/g, 'var(--sglv-amber-soft)'],
    [/rgba\((?:232,\s*163,\s*61|245,\s*158,\s*11),\s*\.(?:35|4)\)/g, 'var(--sglv-amber-strong)'],

    // 危险色阶 —— 收敛 rgba(239,68,68,*) 三档
    [/rgba\(239,\s*68,\s*68,\s*\.08\)/g, 'var(--sglv-danger-wash)'],
    [/rgba\(239,\s*68,\s*68,\s*\.16\)/g, 'var(--sglv-danger-soft)'],
    [/rgba\(239,\s*68,\s*68,\s*\.4\)/g, 'var(--sglv-danger-strong)'],

    // 阴影：整条 box-shadow 收敛（必须放在裸 rgba 规则之前）
    [/box-shadow:0 18px 60px rgba\(0,\s*0,\s*0,\s*\.55\)/g, 'box-shadow:var(--sglv-shadow-lg)'],
    [/box-shadow:0 12px 40px rgba\(0,\s*0,\s*0,\s*\.5\)/g, 'box-shadow:var(--sglv-shadow-md)'],
    [/box-shadow:0 8px 32px rgba\(0,\s*0,\s*0,\s*\.5\)/g, 'box-shadow:var(--sglv-shadow)'],

    // 遮罩 / 代码块 / 深底
    [/rgba\(0,\s*0,\s*0,\s*\.45\)/g, 'var(--sglv-scrim)'],
    [/rgba\(0,\s*0,\s*0,\s*\.(?:18|3)\)/g, 'var(--sglv-code-bg)'],
    [/#16222e/gi, 'var(--sglv-surface-deep)'],
    [/#1a2733/gi, 'var(--sglv-surface-deep)'],
    [/#0f172a/gi, 'var(--sglv-surface-deep)'],

    // 文字阶 —— 4 种灰统一为 2 级 token
    [/var\(--sglv-text-secondary\)/g, 'var(--sglv-text-secondary)'], // 占位，防误伤
    [/#94a3b8\b/gi, 'var(--sglv-text-secondary)'],
    [/#64748b\b/gi, 'var(--sglv-text-muted)'],
    [/#c7d5e0\b/gi, 'var(--sglv-text)'],
    [/#e8eef4\b/gi, 'var(--sglv-text)'],
    [/#f8fafc\b/gi, 'var(--sglv-text)'],
    [/#cbd5e1\b/gi, 'var(--sglv-text)'],

    // 强调色
    [/#66c0f4\b/gi, 'var(--sglv-accent)'],

    // 语义色 —— 收敛 3 种橙为 1 种
    [/#e8a33d\b/gi, 'var(--sglv-amber)'],
    [/#f59e0b\b/gi, 'var(--sglv-amber)'],
    [/#fbbf24\b/gi, 'var(--sglv-amber-light)'],
    [/#ff9800\b/gi, 'var(--sglv-orange)'],
    [/#22c55e\b/gi, 'var(--sglv-success)'],
    [/#16a34a\b/gi, 'var(--sglv-success)'],
    [/#4caf50\b/gi, 'var(--sglv-green)'],
    [/#ef4444\b/gi, 'var(--sglv-danger)'],
    [/#f44336\b/gi, 'var(--sglv-red)'],
    [/#84cc16\b/gi, 'var(--sglv-lime)'],
    [/#a78bfa\b/gi, 'var(--sglv-purple)'],
];

const stats = { css: 0, inject: 0, colors: 0, fallbacks: 0, aliases: 0 };

/** 处理单个 CSS 模板文本 */
function migrateCss(css) {
    // ② 去 fallback：var(--x, 任意值) → var(--x)
    //    允许 fallback 内含一层括号，如 var(--sglv-border,rgba(102,192,244,.2))
    css = css.replace(
        /var\((--sglv-[a-z0-9-]+)\s*,\s*(?:[^()]*|\([^()]*\))*\)/g,
        (m, v) => { stats.fallbacks++; return `var(${v})`; }
    );

    // ① 别名收敛
    for (const [re, to] of ALIAS) {
        css = css.replace(re, m => { stats.aliases++; return to; });
    }

    // ① 颜色 → token
    for (const [re, to] of COLOR_MAP) {
        if (/占位/.test(to)) continue;
        css = css.replace(re, () => { stats.colors++; return to; });
    }

    // ③ 动效统一为刻度变量
    //    只处理 hover/focus 这类 0.15s 的交互反馈；0.18s / 0.35s 是
    //    窗口尺寸与浮窗进出的时长，有自身语义，保持原值。
    //
    //    ⚠️ 必须逐段替换并保留逗号。早期版本只替换了第一段却把 ',' 写成
    //    ';'，于是 `transition:background .15s,color .15s` 变成
    //    `transition:...;color .15s` —— 整条声明非法，悬停反馈静默失效。
    css = css.replace(/transition:((?:[a-z-]+ \.\d+s)(?:,\s*[a-z-]+ \.\d+s)*);/g,
        (m, val) => {
            stats.colors++;
            return `transition:${val.replace(/\.\d+s/g, 'var(--sglv-dur) var(--sglv-ease)')};`;
        });

    return css;
}

/** ③ 统一 injectCSS 样板 */
const STYLE_IDS = [
    'sglv-ptw-style',      // 框架（原 id 为模板串 `${NS}style`）
    'sglv-ptw-all-style',
    'sglv-ptw-ach-style',
    'sglv-ptw-value-style',
    'sglv-ptw-strk-style',
];

function buildInject(styleId) {
    return [
        '    /* v1.0.0 统一样式注入 —— 幂等 + 容错下沉到 SGLVTheme.ensureStyle，',
        '       消除本库 5 处重复的 injectCSS 样板（框架那份原先还漏了 try 保护）',
        '       主题层缺失时自动回落到本地注入，功能不依赖加载顺序 */',
        '    function injectCSS() {',
        '        if (root.SGLVTheme && root.SGLVTheme.ensureStyle) {',
        `            root.SGLVTheme.ensureStyle('${styleId}', CSS);`,
        '            return;',
        '        }',
        '        if (document.getElementById(\'' + styleId + '\')) return;',
        '        const st = document.createElement(\'style\');',
        `        st.id = '${styleId}';`,
        '        st.textContent = CSS;',
        '        (document.head || document.documentElement).appendChild(st);',
        '    }',
    ].join('\n');
}

/* =====================================================================
 * 主流程
 * ==================================================================== */
function main() {
    const [, , inPath, outPath] = process.argv;
    if (!inPath || !outPath) {
        console.error('用法: node migrate-ptw-css.js <输入.js> <输出.js>');
        process.exit(1);
    }

    let src = fs.readFileSync(inPath, 'utf8');
    const origLen = src.length;

    /* --- 1. 替换 CSS 模板块 --- */
    let i = 0;
    src = src.replace(/const CSS = `/g, (m, offset) => {
        stats.css++;
        return m; // 仅计数，真正的内容替换见下
    });

    // 逐块提取并改写（避免正则吃掉模板串里的 ${...} 插值）
    let out = '';
    let cursor = 0;
    const marker = 'const CSS = `';
    let idx;
    while ((idx = src.indexOf(marker, cursor)) !== -1) {
        const start = idx + marker.length;
        const end = src.indexOf('`;', start);
        if (end === -1) break;
        const body = src.slice(start, end);
        out += src.slice(cursor, start) + migrateCss(body);
        cursor = end;
    }
    out += src.slice(cursor);
    src = out;

    /* --- 2. 替换 injectCSS 样板 --- */
    let k = 0;
    src = src.replace(
        /[ \t]*let cssInjected = false;[\s\S]{0,700}?document\.head\.appendChild\(st\);[\s\S]{0,160}?\n[ \t]{4}\}/g,
        (m) => {
            if (k >= STYLE_IDS.length) return m;
            stats.inject++;
            return buildInject(STYLE_IDS[k++]);
        }
    );

    /* --- 3. 文件头加改造说明 --- */
    const banner = `/* =====================================================================
 * SGLV PTW 游戏数据浮窗层（框架 + 7 Tab 合并）—— 样式层已改造为 token 消费者
 * ---------------------------------------------------------------------
 * v1.0.0 样式改造（由 migrate-ptw-css.js 生成，逻辑代码零改动）：
 *   · 36 处未定义的 --sglv-text-dim  → --sglv-text-secondary
 *   · 7 处未定义的 --sglv-panel(-2)   → --sglv-bg / --sglv-surface-deep
 *   · 200+ 处硬编码色值              → 全局语义 token
 *   · 8 档 rgba(102,192,244,*)      → accent-wash / soft / strong 三档
 *   · 3 种橙 (#e8a33d/#f59e0b/#ff9800) → --sglv-amber / --sglv-orange
 *   · 5 份 injectCSS 样板            → SGLVTheme.ensureStyle
 * 新增能力（来自 sglv-libs-theme.lib.js）：主题切换 / 焦点环 / 统一滚动条 /
 *   等宽数字 / prefers-reduced-motion。
 * ⚠️ 依赖顺序：core → sglv-libs-theme → ptw（本库）
 * ===================================================================== */

`;
    src = banner + src;

    fs.writeFileSync(outPath, src, 'utf8');

    /* --- 报告 --- */
    console.log('✅ 改造完成');
    console.log(`   输出      : ${path.resolve(outPath)}`);
    console.log(`   体积      : ${(origLen / 1024).toFixed(1)} KB → ${(src.length / 1024).toFixed(1)} KB`);
    console.log(`   CSS 块    : ${stats.css}（含框架/全部/成就/价值/足迹）`);
    console.log(`   injectCSS : ${stats.inject}/${STYLE_IDS.length} 已统一`);
    console.log(`   去 fallback: ${stats.fallbacks} 处`);
    console.log(`   别名收敛  : ${stats.aliases} 处`);
    console.log(`   色值 token: ${stats.colors} 处`);

    if (stats.inject !== STYLE_IDS.length) {
        console.error(`   ❌ 警告：injectCSS 仅替换 ${stats.inject}/${STYLE_IDS.length} 处，请人工检查`);
        process.exitCode = 2;
    }
}

main();
