#!/usr/bin/env node
/* =====================================================================
 * patch-userscript.js
 * ---------------------------------------------------------------------
 * 接入样式改造到主脚本 steam-game-library-viewer.user.js。
 * 只动文件头 @require 区块与一处重复 CSS，逻辑代码零改动。
 *
 * 用法：
 *   node patch-userscript.js <主脚本.js> <输出.js> [--drop-dup]
 *     --drop-dup  额外删除主脚本中与 ptw 库重复的「全部游戏」Tab 布局 CSS
 *                 （默认保留 —— 两处并存不冲突，仅冗余；确认 ptw 库已加载后可加）
 * ==================================================================== */
'use strict';
const fs = require('fs');

const THEME_REQUIRE =
    '// @require file:///D:/Code/steam/%E8%90%9D%E5%8D%9C/steam-game-library-viewer/script_libs/sglv-libs-theme.lib.js\n';

function main() {
    const [, , inPath, outPath, ...flags] = process.argv;
    if (!inPath || !outPath) {
        console.error('用法: node patch-userscript.js <主脚本.js> <输出.js> [--drop-dup]');
        process.exit(1);
    }

    let src = fs.readFileSync(inPath, 'utf8');
    const before = src.length;
    let injected = 0, deduped = 0;

    /* --- 1. 在 ptw @require 之前插入 theme @require（行序即加载顺序）--- */
    const ptwRequire = src.match(/^\/\/ @require .*sglv-libs-ptw\.lib\.js$/m);
    if (!ptwRequire) {
        console.error('❌ 未找到 sglv-libs-ptw.lib.js 的 @require 行，请手工插入：');
        console.error('   ' + THEME_REQUIRE.trim());
        process.exit(1);
    }
    if (src.includes('sglv-libs-theme.lib.js')) {
        console.log('ℹ️  theme 库 @require 已存在，跳过');
    } else {
        src = src.replace(ptwRequire[0], THEME_REQUIRE + ptwRequire[0]);
        injected++;
    }

    /* --- 2. 可选：删除与 ptw 库重复的「全部游戏」Tab 布局 CSS --- */
    if (flags.includes('--drop-dup')) {
        const dup = [
            '.sglv-ptw-pane.active{display:flex;flex-direction:column;}',
            '.sglv-ptw-pane > .sglv-pt-all-list{flex:1 1 0;min-height:0;max-height:none;}',
            '.sglv-ptw-pane > .sglv-pt-pagination{flex-shrink:0;margin-top:8px;}',
            '.sglv-ptw-pane .sglv-pt-all-item{padding:4px 8px;margin-bottom:2px;}',
        ];
        for (const d of dup) {
            if (src.includes(d)) { src = src.replace(d + '\n', ''); deduped++; }
        }
    }

    fs.writeFileSync(outPath, src, 'utf8');
    console.log('✅ 主脚本接入完成');
    console.log(`   @require 插入 : ${injected} 处（theme → ptw，顺序不可颠倒）`);
    console.log(`   重复 CSS 清理 : ${deduped}/4 行${deduped < 4 ? '（加 --drop-dup 可清理全部）' : ''}`);
    console.log(`   体积          : ${(before / 1024).toFixed(1)} KB → ${(src.length / 1024).toFixed(1)} KB`);
}

main();
