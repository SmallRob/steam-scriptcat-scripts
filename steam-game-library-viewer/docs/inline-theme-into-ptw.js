#!/usr/bin/env node
/**
 * 把 libs/sglv-libs-theme.lib.js（token 单一来源）内联进 libs/sglv-libs-ptw.lib.js 顶部。
 *
 * 背景（样式塌陷根因）：
 *   PTW 库 CSS 自 v1.0.0 样式改造起全面消费 --sglv-sp-* / --sglv-r-* / --sglv-fs-* /
 *   --sglv-surface-* / --sglv-dur* / --sglv-shadow-* 等 token，而这些 token 的唯一定义源是
 *   sglv-libs-theme.lib.js。该库既没进 @require，也没被内联进主脚本 → 线上 token 全部未定义
 *   → padding/gap/border-radius/font-size/transition/box-shadow 集体回落初始值：
 *   Tab 文字互相叠印、pane 无内边距、圆角与阴影消失。
 *
 * 幂等：theme 层自带 `if (root.SGLVTheme) return;`，与独立 theme 库同时加载也只生效一次。
 * 用法：node docs/inline-theme-into-ptw.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const THEME = path.join(ROOT, 'libs', 'sglv-libs-theme.lib.js');
const PTW = path.join(ROOT, 'libs', 'sglv-libs-ptw-framework.lib.js');

const BEGIN = '/* ==== SGLV-THEME-INLINE-BEGIN (inline-theme-into-ptw.js 自动生成，勿手改) ==== */';
const END = '/* ==== SGLV-THEME-INLINE-END ==== */';
const ANCHOR = '/* ---------- sglv-ptw-framework.lib.js ---------- */';

let ptw = fs.readFileSync(PTW, 'utf8');
const theme = fs.readFileSync(THEME, 'utf8').trimEnd();
const themeVersion = (theme.match(/SGLV Theme \/ Token Layer v([\d.]+)/) || [, '?'])[1];

const block = [
    BEGIN,
    '/**',
    ' * Token 层内联块 —— 内容逐字来自 libs/sglv-libs-theme.lib.js（v' + themeVersion + '），',
    ' * 由 docs/inline-theme-into-ptw.js 生成，**勿手改**：要改 token / 基座样式请改 theme 库后重跑脚本。',
    ' * 为什么内联：token 是 PTW 布局样式的唯一依赖，若 PTW 库单独上线而 token 层缺席，',
    ' * 浮窗会整体塌陷（曾发生的线上故障）。内联后 PTW 自带 token，',
    ' * 与远程 @require 是否包含独立 theme 库无关。',
    ' */',
    theme,
    END
].join('\n');

// 幂等：已有内联块则整段替换
const bi = ptw.indexOf(BEGIN);
if (bi !== -1) {
    const ei = ptw.indexOf(END, bi);
    if (ei === -1) throw new Error('内联块缺少 END 标记，请手工检查');
    ptw = ptw.slice(0, bi) + block + ptw.slice(ei + END.length);
} else {
    const ai = ptw.indexOf(ANCHOR);
    if (ai === -1) throw new Error('未找到框架段锚点: ' + ANCHOR);
    ptw = ptw.slice(0, ai) + block + '\n\n' + ptw.slice(ai);
}

fs.writeFileSync(PTW, ptw);
console.log('[inline-theme] 已写入', PTW, '| theme v' + themeVersion, '| 文件行数', ptw.split('\n').length);