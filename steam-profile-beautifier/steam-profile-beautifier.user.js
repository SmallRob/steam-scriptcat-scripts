// ==UserScript==
// @name         Steam 个人主页美化增强
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      1.25.0
// @description  重排个人主页右栏为深色仪表盘：SteamID 卡 · 在线状态 · 计数磁贴 · 最近游玩 · 好友 Top20，顶部 Hero 卡（昵称等级徽章 · 好友数进度环），并嵌入可开关、可排序的游戏展柜（封面墙 / 书架 / 图标台 / 游戏盒）与徽章展柜（木架 / 格柜），支持与好友对比游戏库重合度，可选 API Key 加速。
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4IiB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJiZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMC40IiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTQxYzJjIi8+PHN0b3Agb2Zmc2V0PSIwLjUiIHN0b3AtY29sb3I9IiMwYjBmMTgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwNTA3MGIiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iZ2xvd0EiIGN4PSIwLjA1IiBjeT0iMCIgcj0iMC44Ij48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM1Yjg5ZDYiIHN0b3Atb3BhY2l0eT0iMC43NSIvPjxzdG9wIG9mZnNldD0iMC41NSIgc3RvcC1jb2xvcj0iIzViODlkNiIgc3RvcC1vcGFjaXR5PSIwLjE4Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNWI4OWQ2IiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iZ2xvd0IiIGN4PSIxIiBjeT0iMSIgcj0iMC43Ij48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM5YjcyY2IiIHN0b3Atb3BhY2l0eT0iMC42Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOWI3MmNiIiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0iY2FyZCIgeDE9IjAuMSIgeTE9IjAiIHgyPSIwLjY1IiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMjQzMTQ5Ii8+PHN0b3Agb2Zmc2V0PSIwLjUiIHN0b3AtY29sb3I9IiMxNDFiMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTEzMWMiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0iZWRnZSIgeDE9IjAiIHkxPSIwIiB4Mj0iMC45IiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmZmZmIiBzdG9wLW9wYWNpdHk9IjAuOTgiLz48c3RvcCBvZmZzZXQ9IjAuNDIiIHN0b3AtY29sb3I9IiM5ZGMwZmYiIHN0b3Atb3BhY2l0eT0iMC41NSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2RmZWFmZiIgc3RvcC1vcGFjaXR5PSIwLjgiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0iZ29sZCIgeDE9IjAiIHkxPSIwIiB4Mj0iMC4zNSIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZjZkYSIvPjxzdG9wIG9mZnNldD0iMC40IiBzdG9wLWNvbG9yPSIjZmZjZjVjIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZTA4YTEwIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9InJhaWwiIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNhOWNjZmYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM0Zjc0YzQiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0ibGluZSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZmZmZiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2NmZTBmZiIgc3RvcC1vcGFjaXR5PSIwLjc4Ii8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InN0YXJHbG93IiBjeD0iMC41IiBjeT0iMC41IiByPSIwLjUiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZDQ3OSIgc3RvcC1vcGFjaXR5PSIwLjg1Ii8+PHN0b3Agb2Zmc2V0PSIwLjQ1IiBzdG9wLWNvbG9yPSIjZmZiMzQ3IiBzdG9wLW9wYWNpdHk9IjAuMzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmZmIzNDciIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PGZpbHRlciBpZD0ic29mdCIgeD0iLTYwJSIgeT0iLTYwJSIgd2lkdGg9IjIyMCUiIGhlaWdodD0iMjIwJSI+PGZlR2F1c3NpYW5CbHVyIHN0ZERldmlhdGlvbj0iNC41Ii8+PC9maWx0ZXI+PGZpbHRlciBpZD0ic29mdGVyIiB4PSItNDAlIiB5PSItNDAlIiB3aWR0aD0iMTgwJSIgaGVpZ2h0PSIxODAlIj48ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSIyLjQiLz48L2ZpbHRlcj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEyOCIgaGVpZ2h0PSIxMjgiIHJ4PSIyOCIgZmlsbD0iIzA1MDcwYiIvPjxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iMjgiIGZpbGw9InVybCgjYmcpIi8+PHJlY3Qgd2lkdGg9IjEyOCIgaGVpZ2h0PSIxMjgiIHJ4PSIyOCIgZmlsbD0idXJsKCNnbG93QSkiLz48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgcng9IjI4IiBmaWxsPSJ1cmwoI2dsb3dCKSIvPjxnIHRyYW5zZm9ybT0icm90YXRlKC03IDY0IDY2KSI+PHJlY3QgeD0iMzQiIHk9IjI0IiB3aWR0aD0iNzQiIGhlaWdodD0iNjIiIHJ4PSIxMyIgZmlsbD0iI2ZmZmZmZiIgb3BhY2l0eT0iMC4xIi8+PHJlY3QgeD0iMjIiIHk9IjM0IiB3aWR0aD0iODQiIGhlaWdodD0iNjIiIHJ4PSIxMyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNWI4OWQ2IiBzdHJva2Utd2lkdGg9IjYiIG9wYWNpdHk9IjAuNDUiIGZpbHRlcj0idXJsKCNzb2Z0KSIvPjxyZWN0IHg9IjIyIiB5PSIzNCIgd2lkdGg9Ijg0IiBoZWlnaHQ9IjYyIiByeD0iMTMiIGZpbGw9InVybCgjY2FyZCkiIHN0cm9rZT0idXJsKCNlZGdlKSIgc3Ryb2tlLXdpZHRoPSIyLjIiLz48cmVjdCB4PSIyMiIgeT0iNDYiIHdpZHRoPSIzLjIiIGhlaWdodD0iMzgiIHJ4PSIxLjYiIGZpbGw9InVybCgjcmFpbCkiLz48Y2lyY2xlIGN4PSI0MyIgY3k9IjYxIiByPSIxMyIgZmlsbD0iI2ZmY2Y1YyIgb3BhY2l0eT0iMC4zNSIgZmlsdGVyPSJ1cmwoI3NvZnRlcikiLz48Y2lyY2xlIGN4PSI0MyIgY3k9IjYxIiByPSI5LjIiIGZpbGw9InVybCgjZ29sZCkiLz48cGF0aCBkPSJNNTEuNCA3OS44YzAtNS4zLTMuOC05LjItOC40LTkuMnMtOC40IDMuOS04LjQgOS4yeiIgZmlsbD0idXJsKCNnb2xkKSIvPjxyZWN0IHg9IjU4IiB5PSI1Ni40IiB3aWR0aD0iMzkiIGhlaWdodD0iNS44IiByeD0iMi45IiBmaWxsPSJ1cmwoI2xpbmUpIi8+PHJlY3QgeD0iNTgiIHk9IjY3LjIiIHdpZHRoPSIyNiIgaGVpZ2h0PSI0LjYiIHJ4PSIyLjMiIGZpbGw9IiNiOWNkZTgiIG9wYWNpdHk9IjAuNzIiLz48cmVjdCB4PSI1OCIgeT0iNzYuMiIgd2lkdGg9IjE3IiBoZWlnaHQ9IjMuNCIgcng9IjEuNyIgZmlsbD0iI2I5Y2RlOCIgb3BhY2l0eT0iMC40MiIvPjxjaXJjbGUgY3g9IjEwMCIgY3k9Ijg2IiByPSIxNyIgZmlsbD0idXJsKCNzdGFyR2xvdykiLz48cGF0aCBkPSJNMTAwIDc4LjJsMi41NSA1LjMgNS44NS43LTQuMzIgNC4wMyAxLjEyIDUuNzctNS4yLTIuODItNS4yIDIuODIgMS4xMi01Ljc3LTQuMzItNC4wMyA1Ljg1LS43eiIgZmlsbD0idXJsKCNnb2xkKSIgc3Ryb2tlPSIjZmZmM2NmIiBzdHJva2Utd2lkdGg9IjAuNyIgc3Ryb2tlLW9wYWNpdHk9IjAuODUiLz48L2c+PHJlY3QgeD0iMS4xIiB5PSIxLjEiIHdpZHRoPSIxMjUuOCIgaGVpZ2h0PSIxMjUuOCIgcng9IjI3IiBmaWxsPSJub25lIiBzdHJva2U9IiM3ZmIwZmYiIHN0cm9rZS1vcGFjaXR5PSIwLjI4IiBzdHJva2Utd2lkdGg9IjEuNiIvPjwvc3ZnPg==
// @homepageURL  https://github.com/steamplus-kit/steam-scriptcat-scripts/tree/main/steam-profile-beautifier
// @supportURL   https://github.com/steamplus-kit/steam-scriptcat-scripts/issues
// @tag          steam
// @tag          个人主页
// @tag          美化
// @tag          SteamID
// @tag          好友
// @tag          游戏展柜
// @tag          徽章展柜
// @tag          热力图
// @tag          好友对比
// @author       SmallRob
// @license      MIT
// @match        https://steamcommunity.com/id/*
// @match        https://steamcommunity.com/profiles/*
// @run-at       document-end
// @grant        none
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const VERSION = '1.25.0';
  const LEVEL_CACHE_KEY = 'spb_levels_v1';
  const LEVEL_TTL = 7 * 24 * 3600 * 1000;
  const FRIEND_LIMIT = 20;

  /* ------------------------------------------------------------------ *
   * 纯函数区（可离线测试：window.__spbPure）
   * ------------------------------------------------------------------ */

  const STATUS_RANK = { ingame: 0, online: 1, offline: 2 };

  function parseLastSeenMinutes(text) {
    const s = String(text || '');
    if (!s) return null;
    if (/刚刚/.test(s)) return 0;
    let mins = 0;
    let hit = false;
    const d = s.match(/(\d+)\s*天/);
    const h = s.match(/(\d+)\s*(?:小时|小時|hour)/);
    const m = s.match(/(\d+)\s*分钟/);
    if (d) { mins += Number(d[1]) * 1440; hit = true; }
    if (h) { mins += Number(h[1]) * 60; hit = true; }
    if (m) { mins += Number(m[1]); hit = true; }
    return hit ? mins : null;
  }

  function formatLastSeen(minutes) {
    if (minutes == null) return '离线';
    if (minutes < 1) return '刚刚在线';
    if (minutes < 60) return minutes + ' 分钟前';
    if (minutes < 1440) return Math.floor(minutes / 60) + ' 小时前';
    return Math.floor(minutes / 1440) + ' 天前';
  }

  function levelTier(level) {
    if (!level || level < 1) return 0;
    return Math.min(9, Math.floor(level / 100));
  }

  /* v1.18.0 头部：等级解析（昵称旁等级胶囊用）。
     ★ v1.18.2 已撤回：好友环（friendLimit / friendRing）与头部 Hero 玻璃卡 —— 与 Steam 原生头部不搭，别再加回来 */
  /** 从右侧等级卡的文案解析页主等级（「113 级」/「Level 193」都认），取不到返回 null（unknown ≠ 0） */
  function parseHeaderLevel(text) {
    const m = String(text || '').match(/(\d+)/);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return n > 0 && n <= 99999 ? n : null;
  }

  /* v1.19.0 等级框升级进度：徽章页 XP 区块解析 / 每级花费 / 进度换算 */
  /**
   * 从徽章页 HTML 读「总 XP」「距下一级还差多少」与官方进度百分比。
   *
   * ★ 真实 DOM（2026-12-12 sctl 实测 /id/Healer007/badges，l=english 与中文页各抓一次）：
   *   <div class="profile_xp_block">
   *     <div class="profile_xp_block_left">
   *       <span class="profile_xp_block_level">Level <span class="friendPlayerLevelNum">113</span></span>
   *       <span class="profile_xp_block_xp">XP 70,010</span>            ← 总 XP（中文页「70,010 点经验值」）
   *     </div>
   *     <div class="profile_xp_block_mid">
   *       <div class="profile_xp_block_remaining">790 XP to reach Level 114</div>
   *                                                                ← 还差（中文页「升到 114 级还需 790 点经验值」）
   *       <div class="profile_xp_block_remaining_bar">
   *         <div class="profile_xp_block_remaining_bar_progress" style="width: 34%"></div>   ← 官方进度
   *       </div>
   *     </div>
   *   </div>
   *   ★ v1.19.0 首版找的是 profile_xp_block_pad + 「N XP needed」——页面上根本没有这两个东西，
   *     need 永远是 null → 界面只能写「—」（用户实测：填了 API Key 也拿不到进度）。
   *     真实类名是 profile_xp_block_remaining，英文文案是「N XP to reach Level M」。
   * 兜底链：类名 remaining → 旧版 pad（保留兼容）→ 区块文本「N XP to reach / N XP needed / 还需 N 点经验」。
   * 都读不到 → null（unknown ≠ 0，不画成 0%）。满级页面没有 remaining 行 → need = null。
   * 返回 { xp, need, pct }：pct 为官方进度条百分比（读不到为 null，交给 levelProgress 按公式兜底）。
   */
  function parseBadgePageXp(html) {
    const s = String(html || '');
    const at = s.indexOf('profile_xp_block');
    if (at < 0) return null;
    const block = s.slice(at, at + 4000);
    const num = function (t) {
      const m = String(t || '').replace(/,/g, '').match(/\d+/);
      return m ? parseInt(m[0], 10) : null;
    };
    const pick = function (cls) {
      const m = block.match(new RegExp('class="' + cls + '"[^>]*>([^<]*)<'));
      return m ? num(m[1]) : null;
    };
    let xp = pick('profile_xp_block_xp');
    // 「还差」行单独取：它的文字里也有「N XP」，不能混进总 XP 的候选
    const remainM = block.match(/<[^>]*class="profile_xp_block_remaining"[^>]*>([^<]*)</i);
    const padM = block.match(/<[^>]*profile_xp_block_pad[^>]*>([^<]*)</i);
    let need = null;
    if (remainM) {
      // 英文「790 XP to reach Level 114」/ 中文「升到 114 级还需 790 点经验值」（中文首数字是「114 级」，必须单独匹配）
      const en = remainM[1].match(/([\d,]+)\s*XP/i);
      const cn = remainM[1].match(/还需\s*([\d,]+)/);
      need = en ? num(en[1]) : (cn ? num(cn[1]) : null);
    }
    if (need == null) need = padM ? num(padM[1]) : pick('profile_xp_block_pad');
    if (xp == null) {
      const strip = remainM ? block.replace(/<[^>]*class="profile_xp_block_remaining"[^>]*>[^<]*</i, '')
        : (padM ? block.replace(/<[^>]*profile_xp_block_pad[^>]*>[^<]*</i, '') : block);
      const m = strip.match(/([\d,]+)\s*XP/i);
      if (m) xp = num(m[1]);
    }
    // 没有「还差」元素：再看区块文本里有没有对应文案；仍没有 = 满级或不完整，不冒充
    if (need == null) {
      const m = block.match(/([\d,]+)\s*XP\s+(?:to\s+reach|needed)/i) || block.match(/还需\s*([\d,]+)\s*点经验/);
      if (m) need = num(m[1]);
    }
    // 官方进度条：<div class="profile_xp_block_remaining_bar_progress" style="width: 34%">
    let pct = null;
    const barTag = block.match(/<[^>]*profile_xp_block_remaining_bar_progress[^>]*>/i);
    if (barTag) {
      const w = barTag[0].match(/width\s*:\s*([\d.]+)\s*%/i);
      if (w) {
        const v = parseFloat(w[1]);
        if (Number.isFinite(v)) pct = Math.max(0, Math.min(100, Math.round(v)));
      }
    }
    if (xp == null) return null;
    return { xp: xp, need: need, pct: pct };
  }

  /**
   * 从 level 升到 level+1 要多少 XP。
   * Steam 规则：1~9 级每级 100，之后每满 10 级 +100（10~19 级 200，20~29 级 300 …）。
   * ★ 2026-12-12 sctl 实测校正：100 级以上**不封顶**——113 级升 114 级要 1200 XP
   *   （官方进度条 34% + 还差 790 XP 反推：790 / (1 − 0.34) ≈ 1197）。
   *   v1.19.0 首版按「100 级起封顶 1000」算，113 级会得到 21% 的假进度。
   */
  function levelCost(level) {
    const lv = Math.floor(Number(level));
    if (!Number.isFinite(lv) || lv < 1) return 0;
    return Math.ceil((lv + 1) / 10) * 100;
  }

  /**
   * 升级进度：官方进度条百分比优先（pct），读不到才按公式 pct = (本级花费 − 还差) / 本级花费。
   * 还差值与官方百分比都读不到、或等级未知 → pct = null（界面不冒充 0%）。
   * 还差值比公式算出的花费还大（公式与 Steam 实际不符）→ 以实测还差值为准，进度记 0。
   */
  function levelProgress(level, need, officialPct) {
    const cost = levelCost(level);
    const off = officialPct == null ? NaN : Number(officialPct);
    const raw = need == null ? NaN : Number(need);
    if (Number.isFinite(off)) {
      const p = Math.max(0, Math.min(100, Math.round(off)));
      return { cost: cost, pct: p, full: p >= 100 || raw === 0 };
    }
    if (!Number.isFinite(raw)) return { cost: cost, pct: null, full: false };
    const n = Math.max(0, Math.floor(raw));
    if (cost <= 0) return { cost: n, pct: null, full: false };
    const base = Math.max(cost, n);
    return { cost: base, pct: Math.round(((base - n) / base) * 100), full: n === 0 };
  }

  function steamIdForms(steamId) {
    const id = String(steamId || '');
    if (!/^\d{17}$/.test(id)) return { id64: id, accountId: '', id32: '' };
    const accountId = Number(BigInt(id) - 76561197960265728n);
    return { id64: id, accountId: String(accountId), id32: '[U:1:' + accountId + ']' };
  }

  function rankFriends(list, levels, limit) {
    const max = limit || FRIEND_LIMIT;
    return list.slice().sort(function (a, b) {
      const sa = STATUS_RANK[a.state] == null ? 9 : STATUS_RANK[a.state];
      const sb = STATUS_RANK[b.state] == null ? 9 : STATUS_RANK[b.state];
      if (sa !== sb) return sa - sb;
      const la = levels && levels[a.miniprofile] ? levels[a.miniprofile] : 0;
      const lb = levels && levels[b.miniprofile] ? levels[b.miniprofile] : 0;
      if (la !== lb) return lb - la;
      const ta = a.lastSeenMinutes == null ? 1e9 : a.lastSeenMinutes;
      const tb = b.lastSeenMinutes == null ? 1e9 : b.lastSeenMinutes;
      if (ta !== tb) return ta - tb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN');
    }).slice(0, max);
  }

  function parseCountText(text) {
    const raw = String(text || '').replace(/\u00a0/g, ' ').trim();
    if (!raw) return '—';
    return raw;
  }

  /** 书脊底部色标色相：djb2 同 appid 恒定；明度/饱和压低，避免在木板上变成糖果灯带（对齐 GameVault shelfAccent） */
  function shelfAccent(appid) {
    const s = String(appid == null ? '' : appid);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 2147483647;
    return 'hsl(' + (h % 360) + ',46%,52%)';
  }

  /** 指针侧倾角（v1.22.0 封面墙 / 书架悬停 3D 侧身，对齐 GameVault v1.23 指针跟随）：
      rect 为元素矩形，(px,py) 为指针视口坐标，max 为上限（度）。
      中心 → 0；横向位置 → rotateY（右偏为正）、纵向位置 → rotateX（上偏为正）；
      零尺寸 rect / 非法 max → 0（不产 NaN 或极端角）；越界指针夹到边缘角。 */
  function tiltDeg(rect, px, py, max) {
    const w = rect && rect.width;
    const h = rect && rect.height;
    const m = Number(max) > 0 ? Number(max) : 0;
    if (!w || !h || !m) return { x: 0, y: 0 };
    const nx = Math.max(-0.5, Math.min(0.5, (px - rect.left) / w - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (py - rect.top) / h - 0.5));
    return { x: -ny * 2 * m, y: nx * 2 * m };
  }

  function parseFriendBlocks(root) {
    const blocks = root.querySelectorAll('.friend_block_v2');
    const out = [];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const content = b.querySelector('.friend_block_content');
      let name = '';
      if (content) {
        for (let n = 0; n < content.childNodes.length; n++) {
          const node = content.childNodes[n];
          if (node.nodeType === 3 && node.textContent.trim()) { name = node.textContent.trim(); break; }
        }
        if (!name) name = content.textContent.trim();
      }
      const seenEl = b.querySelector('.friend_last_online_text') || b.querySelector('.friend_small_text');
      const seenText = seenEl ? seenEl.textContent.trim() : '';
      name = name.replace(/\s+/g, ' ').trim();
      const cls = b.className || '';
      let state = 'offline';
      if (/\bin-game\b/.test(cls)) state = 'ingame';
      else if (/\bonline\b/.test(cls)) state = 'online';
      const gameEl = b.querySelector('.friend_game_link');
      const avatarEl = b.querySelector('.player_avatar img');
      const linkEl = b.querySelector('a.selectable_overlay') || b.querySelector('a[href*="/profiles/"], a[href*="/id/"]');
      out.push({
        steamid: b.getAttribute('data-steamid') || '',
        miniprofile: b.getAttribute('data-miniprofile') || '',
        name: name || '未知好友',
        state: state,
        game: gameEl ? gameEl.textContent.trim() : '',
        lastSeenMinutes: state === 'offline' ? parseLastSeenMinutes(seenText) : 0,
        avatar: avatarEl ? avatarEl.getAttribute('src') || '' : '',
        href: linkEl ? linkEl.getAttribute('href') || '' : ''
      });
    }
    return out;
  }

  function parseRecentGames(root) {
    const nodes = root.querySelectorAll('.recent_game');
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const g = nodes[i];
      const nameEl = g.querySelector('.game_name a');
      const capEl = g.querySelector('.game_capsule');
      const detail = (g.querySelector('.game_info_details') || {}).textContent || '';
      const achEl = g.querySelector('.game_info_achievement_summary');
      const hours = (detail.match(/总时数\s*([\d.,]+)\s*小时/) || [])[1] || '';
      const last = (detail.match(/最后运行日期[：:]\s*([^\n\r]+)/) || [])[1] || '';
      let done = 0, total = 0;
      if (achEl) {
        const a = achEl.textContent.match(/(\d+)\s*项成就中的\s*(\d+)\s*项/);
        if (a) { total = Number(a[1]); done = Number(a[2]); }
      }
      out.push({
        name: nameEl ? nameEl.textContent.trim() : '',
        href: nameEl ? nameEl.getAttribute('href') || '' : '',
        capsule: capEl ? capEl.getAttribute('src') || '' : '',
        hours: hours,
        last: last.trim(),
        achDone: done,
        achTotal: total
      });
    }
    return out;
  }

  /* ------------------------------------------------------------------ *
   * 徽章解析（纯函数，可离线测试）
   * 数据源：公开徽章页 /profiles/<id>/badges/?sort=c&p=N
   *   - 社区徽章行 id = badge_badge_<badgeId>
   *   - 游戏卡牌徽章行 id = badge_gamebadge_<appid>_<level>_<n>
   *   - 图在 data-delayed-image 上（src 是 trans.gif 占位，必须读 data-*）
   *   - 实测：一页 150 行；社区徽章会跨页（18 枚被拆成 15 + 3）
   * ------------------------------------------------------------------ */

  const BADGE_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  function badgeMonthIndex(name) {
    return BADGE_MONTHS.indexOf(String(name || '').slice(0, 3).toLowerCase());
  }

  /** "1,772 XP" / "2,883 点经验值" → 1772；取不到返回 null（不填 0） */
  function parseBadgeXp(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    const m = /([\d][\d,.]*)\s*(?:XP|点经验值)/i.exec(s);
    if (!m) return null;
    const n = Number(String(m[1]).replace(/,/g, ''));
    return isFinite(n) ? n : null;
  }

  /** "Unlocked 30 Nov @ 4:37am" / "Unlocked 9 Nov, 2015 @ 5:17pm" → 时间戳；取不到返回 null */
  function parseBadgeUnlocked(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    // 2025-11-30 / 2025年11月30日
    let m = /(\d{4})[-\/年](\d{1,2})[-\/月](\d{1,2})/.exec(s);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0);
      return isNaN(d.getTime()) ? null : d.getTime();
    }
    // 30 Nov @ 4:37am（年份可省；省略时若落在未来则视为去年）
    m = /(\d{1,2})\s+([A-Za-z]{3,9}),?\s*(\d{4})?\s*@\s*(\d{1,2}):(\d{2})\s*([ap]m)?/i.exec(s);
    if (m) {
      const mon = badgeMonthIndex(m[2]);
      if (mon < 0) return null;
      const day = Number(m[1]);
      let year = m[3] ? Number(m[3]) : new Date().getFullYear();
      let hour = Number(m[4]);
      const min = Number(m[5]);
      const ap = (m[6] || '').toLowerCase();
      if (ap === 'pm' && hour < 12) hour += 12;
      if (ap === 'am' && hour === 12) hour = 0;
      const d = new Date(year, mon, day, hour, min, 0, 0);
      if (isNaN(d.getTime())) return null;
      if (!m[3] && d.getTime() > Date.now()) d.setFullYear(year - 1);
      return d.getTime();
    }
    // 11月30日（中文）
    m = /(\d{1,2})月(\d{1,2})日(?:\s*(\d{4})年)?/.exec(s);
    if (m) {
      const year = m[3] ? Number(m[3]) : new Date().getFullYear();
      const d = new Date(year, Number(m[2]) - 1, Number(m[1]), 0, 0, 0);
      return isNaN(d.getTime()) ? null : d.getTime();
    }
    return null;
  }

  /** 清理 HTML 文本实体与多余空白（Steam 的标题里混着 &nbsp;） */
  function cleanBadgeText(text) {
    return String(text || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** 徽章页 HTML → 徽章对象数组（社区 + 游戏卡牌） */
  function parseBadgeRows(html) {
    const s = String(html || '');
    const re = /<div[^>]*\bid="(badge_badge_\d+|badge_gamebadge_\d+_\d+_\d+)"[^>]*>/g;
    const marks = [];
    let m;
    while ((m = re.exec(s))) marks.push({ id: m[1], from: re.lastIndex, to: m.index });
    const out = [];
    for (let i = 0; i < marks.length; i++) {
      const chunk = s.slice(marks[i].from, i + 1 < marks.length ? marks[i + 1].to : s.length);
      const id = marks[i].id;
      const isGame = id.indexOf('badge_gamebadge_') === 0;
      const parts = id.split('_');
      const nameM = /badge_info_title"[^>]*>([^<]*)/.exec(chunk);
      const gameM = /badge_title"[^>]*>([^<]*)/.exec(chunk);
      const imgM = /data-delayed-image="([^"]+)"/.exec(chunk) || /<img[^>]*\ssrc="([^"]+)"/.exec(chunk);
      const urlM = /badge_row_overlay"[^>]*href="([^"]+)"/.exec(chunk);
      const xpM = /badge_info_description"[^>]*>([\s\S]{0,240}?)badge_info_unlocked/.exec(chunk);
      const unM = /badge_info_unlocked"[^>]*>([^<]*)/.exec(chunk);
      let img = imgM ? imgM[1] : '';
      if (/trans\.gif(\?|$)/i.test(img)) img = '';
      const badge = {
        key: id,
        id: isGame ? parts[3] + '_' + parts[4] : parts[2],
        kind: isGame ? 'game' : 'community',
        appid: isGame ? Number(parts[2]) : null,
        name: nameM ? cleanBadgeText(nameM[1]) : '',
        xp: parseBadgeXp(xpM ? xpM[1] : ''),
        unlockedAt: parseBadgeUnlocked(unM ? unM[1] : ''),
        img: img,
        url: urlM ? urlM[1] : ''
      };
      if (isGame) badge.game = gameM ? cleanBadgeText(gameM[1]) : '';
      out.push(badge);
    }
    return out;
  }

  /** 徽章页异常类型识别：私密主页 / 不存在或错误页 / 正常但无徽章 */
  function badgePageErrorKind(html) {
    const s = String(html || '');
    if (/profile is private|该(?:个人)?资料是私密|this profile is private/i.test(s)) return 'private';
    if (/<title>[^<]{0,80}Error[^<]{0,80}<\/title>/i.test(s)) return 'error';
    return '';
  }

  /** 徽章页最大页码（从 pager 链接里取） */
  function badgeMaxPage(html) {
    const s = String(html || '');
    let max = 1;
    const re = /[?&]p=(\d+)/g;
    let m;
    while ((m = re.exec(s))) max = Math.max(max, Number(m[1]));
    return max;
  }

  /** 徽章页自报的徽章总数（pager 文案 "Showing 1-150 of 252 badges"）——含游戏卡牌徽章 */
  function badgeTotalFromHtml(html) {
    const m = /of\s+([\d,]+)\s+badges/i.exec(String(html || ''));
    if (!m) return 0;
    const n = Number(String(m[1]).replace(/,/g, ''));
    return isFinite(n) && n > 0 ? n : 0;
  }

  /** 合并多页结果，按 key 去重（先到先得） */
  function mergeBadgeRows(pages) {
    const seen = {};
    const out = [];
    (pages || []).forEach(function (page) {
      (page || []).forEach(function (b) {
        if (!b || !b.key || seen[b.key]) return;
        seen[b.key] = 1;
        out.push(b);
      });
    });
    return out;
  }

  /**
   * 排序（全部本地，不额外发请求）
   *   xp     → XP 高→低（稀有度的近似代理；Steam 的 rarity % 页面不给）
   *   recent → 最近解锁（按解锁时间倒序）
   *   name   → 名称 A-Z
   *   other  → 保持服务端顺序
   */
  function sortBadges(list, mode) {
    const arr = (list || []).slice();
    if (mode === 'xp') {
      arr.sort(function (a, b) { return (b.xp || 0) - (a.xp || 0); });
    } else if (mode === 'recent') {
      arr.sort(function (a, b) { return (b.unlockedAt || 0) - (a.unlockedAt || 0); });
    } else if (mode === 'name') {
      arr.sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); });
    }
    return arr;
  }

  /** 筛选 + 截断：kind 只留 community / game；limit<=0 表示不截断 */
  function pickBadges(list, opt) {
    const o = opt || {};
    let arr = (list || []).slice();
    if (o.kind && o.kind !== 'all') {
      arr = arr.filter(function (b) { return b && b.kind === o.kind; });
    }
    if (o.sort) arr = sortBadges(arr, o.sort);
    const limit = Number(o.limit);
    if (isFinite(limit) && limit > 0) arr = arr.slice(0, limit);
    return arr;
  }

  /** 徽章底部色标：djb2 同 id 恒定（与书脊色标同一套语言） */
  function badgeAccent(seed) {
    const s = String(seed == null ? '' : seed);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 2147483647;
    return 'hsl(' + (h % 360) + ',46%,52%)';
  }

  /** 徽章摆放的确定性微倾斜（-3°~+3°），同 id 恒定 */
  function badgeTilt(seed) {
    const s = String(seed == null ? '' : seed);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 2147483647;
    return ((h % 61) - 30) / 10;
  }

  /** 徽章图 URL 里的系列键：/badges/<dir>/<file>（分类只看这个，不猜名称） */
  function badgeSeries(b) {
    const m = /\/badges\/([^/?#]+)\/([^?#]+)/.exec(String((b && b.img) || ''));
    return m ? { dir: m[1].toLowerCase(), file: m[2].toLowerCase() } : { dir: '', file: '' };
  }

  /**
   * 徽章图 URL → 增强图标资产键。
   * 去 query（?v=4）、去扩展名（同一徽章 png / webp 都出现过）、去已知尺寸后缀（_80 / _184）。
   * 尺寸后缀只剥白名单里的值，`_2` 这类变体编号必须原样保留，否则会撞键。
   * 非徽章图返回 ''。
   */
  function badgeIconKey(url) {
    const m = /\/badges\/([^/?#]+)\/([^?#]+)/.exec(String(url || ''));
    if (!m) return '';
    const dir = m[1].toLowerCase();
    let file = m[2].toLowerCase().replace(/\.(png|webp|jpe?g)$/, '');
    const sm = /^(.*)_(\d+)$/.exec(file);
    if (sm && BADGE_ICON_SIZES.indexOf(Number(sm[2])) >= 0) file = sm[1];
    return dir + '/' + file;
  }

  /** 徽章类别：游戏卡牌徽章单列，社区徽章按图片系列键归类。
   *  ★ 服役年限 / 社区 / 游戏收藏 三类都是「社区荣誉」性质，合并成一栏展示（v1.14.0 起不再拆开）。 */
  function badgeCategory(b) {
    if (b && b.kind === 'game') return { key: 'card', label: '游戏卡牌' };
    const s = badgeSeries(b);
    if (/_years$|^02_years/.test(s.dir)) return { key: 'honor', label: '社区荣誉' };
    if (/steamaward/.test(s.dir)) return { key: 'awards', label: '年度评选' };
    if (/yir|replay/.test(s.file)) return { key: 'replay', label: '年度回顾' };
    if (/summer|winter|lny|autumn|spring|halloween|holiday|sale|auction/.test(s.dir)) return { key: 'event', label: '节日活动' };
    if (/community/.test(s.dir)) return { key: 'honor', label: '社区荣誉' };
    if (/gamecollector/.test(s.dir)) return { key: 'honor', label: '社区荣誉' };
    return { key: 'other', label: '其他' };
  }

  const BADGE_GROUP_ORDER = ['honor', 'awards', 'replay', 'event', 'card', 'other'];

  /** 分组（组内保持传入顺序） */
  function groupBadges(list) {
    const map = {};
    (list || []).forEach(function (b) {
      if (!b) return;
      const c = badgeCategory(b);
      if (!map[c.key]) map[c.key] = { key: c.key, label: c.label, items: [] };
      map[c.key].items.push(b);
    });
    return BADGE_GROUP_ORDER.filter(function (k) { return map[k]; }).map(function (k) { return map[k]; });
  }

  /** 轮转配额：每组轮流取 1 枚直到凑满 limit —— 保证每个类别都露面，而不是前几类把配额吃光 */
  function allocateBadges(list, limit) {
    const groups = groupBadges(list);
    const cap = Number(limit);
    const total = isFinite(cap) && cap > 0 ? Math.min(cap, (list || []).length) : (list || []).length;
    const queues = groups.map(function (g) { return g.items; });
    groups.forEach(function (g) { g.items = []; });
    let n = 0;
    let moved = true;
    while (n < total && moved) {
      moved = false;
      for (let i = 0; i < queues.length && n < total; i++) {
        if (!queues[i].length) continue;
        groups[i].items.push(queues[i].shift());
        n++;
        moved = true;
      }
    }
    return groups.filter(function (g) { return g.items.length; });
  }

  /** 徽章展柜配置归一化 */
  function normalizeBadgeCfg(raw) {
    const d = { enabled: true, position: 1, view: 'shelf', sort: 'xp', count: 18, tilt: true, gameBadges: false, collapsed: false, plate: false, enhancedIcons: false };
    if (!raw || typeof raw !== 'object') return d;
    const sort = BADGE_SORTS.some(function (s) { return s.value === raw.sort; }) ? raw.sort : 'xp';
    return {
      enabled: raw.enabled !== false,
      position: Number.isFinite(Number(raw.position)) ? Math.max(0, Math.min(40, Math.floor(Number(raw.position)))) : 1,
      view: raw.view === 'case' ? 'case' : 'shelf',
      sort: sort,
      count: BADGE_COUNTS.indexOf(Number(raw.count)) >= 0 ? Number(raw.count) : 18,
      tilt: raw.tilt !== false,
      gameBadges: raw.gameBadges === true,
      collapsed: raw.collapsed === true,
      // 底板 / 增强图标都默认关：资产在自建服务上，必须用户显式开
      plate: raw.plate === true,
      enhancedIcons: raw.enhancedIcons === true
    };
  }

  /* ------------------------------------------------------------------ *
   * 右栏原生徽章预览自定义（v1.23.0）
   * 目标：右栏 .profile_badges 里那 4 枚预览（服务端固定为 ?sort=c Completed 前 4 枚，混游戏卡牌）。
   * 纪律：默认 native 完全不动 DOM；原地替换预览子节点、可无损切回原生；他人主页不套用手动清单。
   * ------------------------------------------------------------------ */

  const SIDE_BADGE_MODES = ['native', 'auto', 'custom'];
  const SIDE_BADGE_COUNTS = [4, 6, 8];

  /** 稳定的挑选主键：社区按 badgeId、游戏卡牌按 appid（不用行 id 里的 level，卡牌升级后不失效） */
  function badgePinKey(b) {
    if (!b) return '';
    if (b.kind === 'game') return b.appid != null && b.appid !== '' ? 'g:' + b.appid : '';
    return b.id != null && b.id !== '' ? 'c:' + b.id : '';
  }

  /** 当前页实际生效的展示模式：custom 的手动清单只在本人主页生效，他人主页自动套用 auto 规则 */
  function sideBadgeEffectiveMode(cfg, self) {
    const m = cfg && cfg.mode;
    if (m === 'custom') return self ? 'custom' : 'auto';
    return m === 'auto' ? 'auto' : 'native';
  }

  /** 右栏徽章展示配置归一化（默认 native 关闭） */
  function normalizeSideBadgeCfg(raw) {
    if (!raw || typeof raw !== 'object') {
      return { mode: 'native', sort: 'xp', count: 4, gameBadges: false, fill: false, pins: [] };
    }
    const mode = SIDE_BADGE_MODES.indexOf(raw.mode) >= 0 ? raw.mode : 'native';
    const sort = raw.sort === 'recent' || raw.sort === 'name' ? raw.sort : 'xp';
    const count = SIDE_BADGE_COUNTS.indexOf(Number(raw.count)) >= 0 ? Number(raw.count) : 4;
    const pins = [];
    if (Array.isArray(raw.pins)) {
      raw.pins.forEach(function (v) {
        if (typeof v !== 'string' || !/^[cg]:\d+$/.test(v) || pins.indexOf(v) >= 0) return;
        pins.push(v);
      });
    }
    const cappedPins = pins.slice(0, count);
    return {
      mode: mode,
      sort: sort,
      count: count,
      gameBadges: raw.gameBadges === true,
      fill: raw.fill === true,
      pins: cappedPins
    };
  }

  /**
   * 右栏预览应展示的徽章列表（纯函数；mode==='native' 或结果为空时调用方保持原生 DOM）。
   * opt = { self: 当前页是否本人主页 }
   */
  function pickSideBadges(list, cfg, opt) {
    const c = normalizeSideBadgeCfg(cfg);
    const self = !!(opt && opt.self);
    const mode = sideBadgeEffectiveMode(c, self);
    if (mode === 'native') return [];
    const byPin = {};
    const autoPool = [];
    (list || []).forEach(function (b) {
      const pk = badgePinKey(b);
      if (!pk || byPin[pk]) return;
      byPin[pk] = b;
      autoPool.push(b);
    });
    const autoCandidates = function (exclude) {
      const src = autoPool.filter(function (b) {
        const pk = badgePinKey(b);
        if (exclude && exclude[pk]) return false;
        return c.gameBadges || b.kind !== 'game';
      });
      return sortBadges(src, c.sort);
    };
    if (mode === 'auto') {
      return autoCandidates(null).slice(0, c.count);
    }
    // custom：严格按 pins 顺序，不受 sort 影响；显式挑中的游戏徽章即使 gameBadges=false 也保留
    const picked = [];
    const used = {};
    (c.pins || []).forEach(function (pk) {
      if (!byPin[pk] || used[pk]) return;
      used[pk] = true;
      picked.push(byPin[pk]);
    });
    if (c.fill && picked.length < c.count) {
      const fillList = autoCandidates(used);
      for (let i = 0; i < fillList.length && picked.length < c.count; i++) {
        picked.push(fillList[i]);
      }
    }
    return picked.slice(0, c.count);
  }

  /* ------------------------------------------------------------------ *
   * 成就纯函数（v1.10.0）
   *
   * ★ 口径来源（勿凭印象改，全部有出处）：
   *   · 稀有度五档阈值与 `shared/steam-achievement-collector.lib.js` 的 TIERS、
   *     `steam-activity/libs/steam-social-core.lib.js` 的 ACH_TIERS、
   *     SGLV 的 ACH_PARSE.TIERS **三处完全一致** —— 这里只做单源引用，不另写一套。
   *   · 全球完成率 pct 是 **Steam 官方数据**（通道 B 的 player_percent_unlocked，
   *     或 SSR 页的 globalpercentages）—— 与徽章不同，这里**有真实百分比**。
   *     语义：该游戏被 Steam 计入的玩家中解锁该成就的百分比。
   *   · pct 未知一律落 **-1**，绝不落 0（0 的语义是「几乎没人拿到」）。
   *   · 解锁时间一律 **毫秒**（SSR 的 unlock_time / WebAPI 的 unlocktime 都是秒 → ×1000）。
   *   · archived 成就必须剔出完成率分母。
   *   · **unknown ≠ 0**：user_achievements 整条缺失 = 私密（unknown），不是「0 解锁」。
   *   · 通道 A（GetGlobalAchievementPercentagesForApp）**实测无 CORS 头**，
   *     油猴里不可用；通道 B 一次给全（定义 + 中文名 + 图标 + pct），故只用 B。
   * ------------------------------------------------------------------ */

  const ACH_TIERS = [
    { key: 'mythic', max: 1, weight: 50, label: '神话', color: '#f43f5e' },
    { key: 'legend', max: 5, weight: 20, label: '传说', color: '#f59e0b' },
    { key: 'rare', max: 20, weight: 8, label: '稀有', color: '#a855f7' },
    { key: 'uncommon', max: 50, weight: 3, label: '少见', color: '#3b82f6' },
    { key: 'common', max: 101, weight: 1, label: '常见', color: '#94a3b8' }
  ];
  const ACH_TIER_BY_KEY = ACH_TIERS.reduce(function (m, t) { m[t.key] = t; return m; }, {});
  const ACH_TIER_ORDER = ACH_TIERS.map(function (t) { return t.key; });
  const ACH_RARE_PCT = 5;          // 「稀有成就」阈值，沿用 SGLV 的 ACH_RARE_PCT
  const ACH_FLAG_HIDDEN = 1;       // items[i][5] bit0
  const ACH_FLAG_ARCHIVED = 2;     // items[i][5] bit1（archived 剔除出分母）

  /** 数字转 null-safe：空串 / null / NaN 一律 null（绝不静默变 0） */
  function achNumOrNull(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
  }

  /** 秒 → 毫秒（<1e11 判秒；Steam 的 unlock_time / unlocktime 都是秒） */
  function achToMs(v) {
    const n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    return n < 1e11 ? n * 1000 : n;
  }

  /** pct → 稀有度档；未知（null / <0）返回 null，**绝不并进 common** */
  function achTierOf(pct) {
    const v = achNumOrNull(pct);
    if (v === null || v < 0) return null;
    for (let i = 0; i < ACH_TIERS.length; i++) if (v < ACH_TIERS[i].max) return ACH_TIERS[i].key;
    return 'common';
  }

  /** 成就图标 URL 现算（只存文件名，不存 URL） */
  function achIconUrl(appid, icon) {
    const a = String(appid == null ? '' : appid).trim();
    const f = String(icon == null ? '' : icon).trim();
    if (!a || !f) return '';
    if (/^https?:\/\//i.test(f)) return f;
    const file = /\.(jpe?g|png|webp|gif)$/i.test(f) ? f : f + '.jpg';
    return 'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/'
      + encodeURIComponent(a) + '/' + encodeURIComponent(file);
  }

  /* ---------- SSR 成就页解析（无 Key 降级路径） ---------- */

  const ACH_SSR_RE = /<script[^>]*id=["']valve-ssr-data["'][^>]*>([\s\S]*?)<\/script>/i;

  function achExtractSsr(html) {
    if (typeof html !== 'string' || !html) return null;
    const m = html.match(ACH_SSR_RE);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  }

  function achPickQueries(ssr) {
    if (!ssr || !ssr.renderContext) return [];
    let qd = ssr.renderContext.queryData;
    if (typeof qd === 'string') { try { qd = JSON.parse(qd); } catch (e) { return []; } }
    return (qd && Array.isArray(qd.queries)) ? qd.queries : [];
  }

  function achQueryPayload(q) {
    if (!q || typeof q !== 'object') return null;
    if (q.queryData !== undefined && q.queryData !== null) return q.queryData;
    if (q.state && q.state.data !== undefined && q.state.data !== null) return q.state.data;
    return null;
  }

  /**
   * queryKey 的 kind 匹配。
   * ★ Valve 给成就 schema 的 queryKey 加了版本后缀 —— 实测 kind 实为 `schema_v2`
   *   （不再是 `schema`）。严格相等会**每一页都判 no-schema** → 整条链路失效。
   *   规则：精确匹配优先；**只有 schema 家族**接受 `schema` / `schema_vN`，
   *   不做前缀通配（user_achievements / globalpercentages 误配会写脏数据）。
   *   与 shared/steam-achievement-collector.lib.js 的 kindMatches 同一套算法。
   */
  function achKindMatches(actual, want) {
    if (actual === want) return true;
    if (want === 'schema') return /^schema(_v\d+)?$/.test(String(actual));
    return false;
  }

  function achFindQuery(queries, appid, kind) {
    if (!Array.isArray(queries)) return null;
    const want = Number(appid);
    for (let i = 0; i < queries.length; i++) {
      const q = queries[i];
      const k = q && q.queryKey;
      if (!Array.isArray(k) || k.length < 3) continue;
      if (String(k[0]) !== 'achievements') continue;
      if (!isFinite(Number(k[1])) || Number(k[1]) !== want) continue;
      if (!achKindMatches(String(k[2]), kind)) continue;
      return achQueryPayload(q);
    }
    return null;
  }

  /**
   * 解析一页 SSR 成就页 → 归一 record。
   * 实测口径：
   *   ① 三条 query 全部以 internal_key（数字）为键，api_name 只存在于 schema；
   *      必须先建 internal_key → api_name 映射，映射不上就丢弃。
   *   ② user_achievements 只列已解锁项，字段是 unlocked / unlock_time（秒）。
   *   ③ schema.archived 必须剔出完成率分母。
   *   ④ user_achievements 整条缺失 = 私密（unknown）；存在但为空 = 真的 0 解锁。
   */
  function achParseSsr(html, appid, steamid) {
    const want = Number(appid);
    if (!isFinite(want) || want <= 0) return { ok: false, reason: 'bad-appid' };
    const ssr = achExtractSsr(html);
    if (!ssr) return { ok: false, reason: 'no-ssr' };
    const queries = achPickQueries(ssr);
    if (!queries.length) return { ok: false, reason: 'no-query' };
    const schemaData = achFindQuery(queries, want, 'schema');
    if (!schemaData) return { ok: false, reason: 'no-schema' };

    const rawGroups = Array.isArray(schemaData.groups) ? schemaData.groups
      : (schemaData.groups && typeof schemaData.groups === 'object'
        ? Object.keys(schemaData.groups).map(function (k) { return schemaData.groups[k]; }) : []);

    const defs = [];
    const keyToApi = {};
    const seen = {};
    let archivedCount = 0;
    rawGroups.forEach(function (g) {
      const list = (g && Array.isArray(g.achievements)) ? g.achievements : [];
      list.forEach(function (a) {
        if (!a || typeof a !== 'object') return;
        const apiName = String(a.api_name || '').trim();
        if (!apiName || seen[apiName]) return;   // 主键是 api_name，缺了跳过
        seen[apiName] = 1;
        const archived = a.archived === true;
        defs.push({
          apiName: apiName,
          name: String(a.name || apiName),
          hidden: a.hidden === true,
          archived: archived,
          icon: ''
        });
        const ik = Number(a.internal_key);
        if (isFinite(ik)) keyToApi[ik] = apiName;
        if (archived) archivedCount++;
      });
    });
    if (!defs.length) return { ok: false, reason: 'no-defs' };

    // 全球完成率：key 是 internal_key，必须经 schema 映射
    const pctMap = {};
    const pctData = achFindQuery(queries, want, 'globalpercentages');
    const pcts = pctData && pctData.percentages;
    if (pcts && typeof pcts === 'object') {
      Object.keys(pcts).forEach(function (k) {
        const apiName = keyToApi[Number(k)];
        if (!apiName) return;                    // 映射不上就放弃（不猜）
        const v = achNumOrNull(pcts[k]);
        if (v !== null) pctMap[apiName] = v;
      });
    }

    // 用户解锁：query 缺失 = 私密（unknown），存在但为空 = 真的 0 解锁
    const userData = achFindQuery(queries, want, 'user_achievements');
    let privacy = 'unknown';
    const unlockedMap = {};
    if (userData && typeof userData === 'object') {
      privacy = 'public';
      const ua = userData.achievements;
      if (ua && typeof ua === 'object') {
        Object.keys(ua).forEach(function (k) {
          const v = ua[k];
          if (!v || typeof v !== 'object' || v.unlocked !== true) return;
          const apiName = keyToApi[Number(k)] || keyToApi[Number(v.internal_key)];
          if (!apiName) return;                  // 映射不上就不认（宁少不错）
          unlockedMap[apiName] = achToMs(v.unlock_time);
        });
      }
    }

    let unlocked = 0;
    const items = defs.map(function (d) {
      const has = Object.prototype.hasOwnProperty.call(unlockedMap, d.apiName);
      if (has) unlocked++;
      const pct = isFinite(pctMap[d.apiName]) ? pctMap[d.apiName] : -1;
      const flags = (d.hidden ? ACH_FLAG_HIDDEN : 0) | (d.archived ? ACH_FLAG_ARCHIVED : 0);
      return [d.apiName, d.name, has ? 1 : 0, has ? unlockedMap[d.apiName] : 0, pct, flags];
    });

    return {
      ok: true,
      record: {
        appid: want,
        steamid: steamid ? String(steamid) : null,
        source: 'ssr',
        privacy: privacy,
        total: defs.length,
        activeTotal: defs.length - archivedCount,
        archived: archivedCount,
        unlocked: unlocked,
        items: items,
        icons: {},
        ts: Date.now()
      }
    };
  }

  /**
   * 只取 SSR 里的**个人解锁状态**（配合通道 B 的定义用）。
   * 免 Key 时定义 / 图标 / 中文名 / 完成率走通道 B（几 KB），
   * SSR 整页（0.2~2.3MB）只用来回答「谁解锁了」——图标和中文名不再依赖它。
   */
  function achParseSsrUnlock(html, appid) {
    const want = Number(appid);
    if (!isFinite(want) || want <= 0) return { ok: false, reason: 'bad-appid' };
    const ssr = achExtractSsr(html);
    if (!ssr) return { ok: false, reason: 'no-ssr' };
    const queries = achPickQueries(ssr);
    if (!queries.length) return { ok: false, reason: 'no-query' };
    const schemaData = achFindQuery(queries, want, 'schema');
    if (!schemaData) return { ok: false, reason: 'no-schema' };
    const rawGroups = Array.isArray(schemaData.groups) ? schemaData.groups
      : (schemaData.groups && typeof schemaData.groups === 'object'
        ? Object.keys(schemaData.groups).map(function (k) { return schemaData.groups[k]; }) : []);
    const keyToApi = {};
    rawGroups.forEach(function (g) {
      const list = (g && Array.isArray(g.achievements)) ? g.achievements : [];
      list.forEach(function (a) {
        if (!a || typeof a !== 'object') return;
        const apiName = String(a.api_name || '').trim();
        const ik = Number(a.internal_key);
        if (apiName && isFinite(ik)) keyToApi[ik] = apiName;
      });
    });
    const userData = achFindQuery(queries, want, 'user_achievements');
    let privacy = 'unknown';   // query 整条缺失 = 私密
    const map = {};
    if (userData && typeof userData === 'object') {
      privacy = 'public';
      const ua = userData.achievements;
      if (ua && typeof ua === 'object') {
        Object.keys(ua).forEach(function (k) {
          const v = ua[k];
          if (!v || typeof v !== 'object' || v.unlocked !== true) return;
          const apiName = keyToApi[Number(k)] || keyToApi[Number(v.internal_key)];
          if (!apiName) return;                 // 映射不上就不认（宁少不错）
          map[apiName] = { unlocked: true, t: achToMs(v.unlock_time) };
        });
      }
    }
    return { ok: true, privacy: privacy, map: map };
  }

  /** 完成率文案：保留 1 位小数，去掉接口给的浮点尾巴（17.700000762939453 → 17.7%） */
  function achPctText(pct) {
    const v = Number(pct);
    if (!isFinite(v) || v < 0) return '完成率未知';
    return (Math.round(v * 10) / 10) + '%';
  }

  /* ---------- 通道 B / 通道 D 解析（有 Key 的轻量路径） ---------- */

  /**
   * 通道 B：GetGameAchievements —— 免 Key，一次给全
   * 定义 + 中文名 + 中文描述 + 图标文件名 + hidden + archived + **全球完成率**。
   */
  function achParseDef(json) {
    const resp = (json && json.response) || null;
    if (!resp || !Array.isArray(resp.achievements) || !resp.achievements.length) return null;
    const defs = {};
    const pcts = {};
    resp.achievements.forEach(function (a) {
      if (!a || typeof a !== 'object') return;
      const apiName = String(a.internal_name || '').trim();
      if (!apiName) return;
      const pct = achNumOrNull(a.player_percent_unlocked);
      defs[apiName] = {
        apiName: apiName,
        name: String(a.localized_name || '').trim(),
        desc: String(a.localized_desc || '').trim(),
        icon: String(a.icon || '').trim(),
        hidden: a.hidden === true,
        archived: a.archived === true
      };
      if (pct !== null) pcts[apiName] = pct;
    });
    if (!Object.keys(defs).length) return null;
    return { defs: defs, pcts: pcts };
  }

  /** 通道 D：GetPlayerAchievements —— 个人解锁状态（几 KB/款） */
  function achParsePlayer(json) {
    const ps = (json && json.playerstats) || null;
    if (!ps || ps.success === false) return null;
    const list = Array.isArray(ps.achievements) ? ps.achievements : [];
    const map = {};
    list.forEach(function (a) {
      if (!a || typeof a !== 'object') return;
      const apiName = String(a.apiname || '').trim();
      if (!apiName) return;
      map[apiName] = {
        unlocked: (a.achieved === 1 || a.achieved === true),
        t: achToMs(a.unlocktime),
        name: String(a.name || '').trim()
      };
    });
    return { map: map, gameName: String(ps.gameName || '').trim() };
  }

  /** 通道 B 定义 + 通道 D 个人状态 → 归一 record */
  function achBuildRecord(appid, steamid, defData, playerData) {
    const defs = (defData && defData.defs) || {};
    const pcts = (defData && defData.pcts) || {};
    const umap = (playerData && playerData.map) || null;
    const names = Object.keys(defs);
    if (!names.length) return null;
    const icons = {};
    let archived = 0;
    let unlocked = 0;
    const items = names.map(function (apiName) {
      const d = defs[apiName];
      if (d.icon) icons[apiName] = d.icon;
      if (d.archived) archived++;
      const u = umap ? umap[apiName] : null;
      const on = !!(u && u.unlocked);
      if (on) unlocked++;
      const nm = (d.name || (u && u.name) || apiName);
      const pct = isFinite(pcts[apiName]) ? pcts[apiName] : -1;
      const flags = (d.hidden ? ACH_FLAG_HIDDEN : 0) | (d.archived ? ACH_FLAG_ARCHIVED : 0);
      return [apiName, nm, on ? 1 : 0, on ? (u.t || 0) : 0, pct, flags];
    });
    return {
      appid: Number(appid),
      steamid: steamid ? String(steamid) : null,
      source: 'webapi',
      privacy: (playerData && playerData.privacy) || (umap ? 'public' : 'unknown'),
      total: items.length,
      activeTotal: items.length - archived,
      archived: archived,
      unlocked: unlocked,
      items: items,
      icons: icons,
      ts: Date.now()
    };
  }

  /** 多款 record → 展柜条目（扁平化；archived 剔除；默认只留已解锁） */
  function achFlatten(records, opt) {
    const o = opt || {};
    const gameNames = o.gameName || {};
    const out = [];
    (records || []).forEach(function (rec) {
      if (!rec || !Array.isArray(rec.items)) return;
      const icons = rec.icons || {};
      rec.items.forEach(function (it) {
        if (!Array.isArray(it)) return;
        const flags = Number(it[5]) || 0;
        if ((flags & ACH_FLAG_ARCHIVED) === ACH_FLAG_ARCHIVED) return;   // archived 不进展示
        const on = Number(it[2]) === 1;
        if (o.unlockedOnly !== false && !on) return;
        const pct = isFinite(Number(it[4])) ? Number(it[4]) : -1;
        out.push({
          appid: rec.appid,
          apiName: it[0],
          name: it[1],
          unlocked: on,
          pct: pct,
          tier: achTierOf(pct),
          unlockedAt: Number(it[3]) || 0,
          icon: achIconUrl(rec.appid, icons[it[0]]),
          game: String(rec.gameName || gameNames[rec.appid] || ''),
          hidden: (flags & ACH_FLAG_HIDDEN) === ACH_FLAG_HIDDEN
        });
      });
    });
    return out;
  }

  /** 排序（全部本地，不额外发请求） */
  function achSort(list, mode) {
    const arr = (list || []).slice();
    const pctOf = function (x) { return (x.pct < 0 || !isFinite(x.pct)) ? 1e9 : x.pct; };
    if (mode === 'rare') {
      arr.sort(function (a, b) {
        const pa = pctOf(a); const pb = pctOf(b);
        if (pa !== pb) return pa - pb;                            // 越稀有越前
        return (a.unlockedAt || 0) - (b.unlockedAt || 0);        // 同稀有度：先解锁的更值得炫
      });
    } else if (mode === 'recent') {
      arr.sort(function (a, b) { return (b.unlockedAt || 0) - (a.unlockedAt || 0); });
    } else if (mode === 'tier') {
      arr.sort(function (a, b) {
        const ta = a.tier ? ACH_TIER_ORDER.indexOf(a.tier) : 99;
        const tb = b.tier ? ACH_TIER_ORDER.indexOf(b.tier) : 99;
        if (ta !== tb) return ta - tb;
        return pctOf(a) - pctOf(b);
      });
    } else if (mode === 'game') {
      arr.sort(function (a, b) {
        const g = String(a.game || '').localeCompare(String(b.game || ''));
        if (g) return g;
        return pctOf(a) - pctOf(b);
      });
    }
    return arr;
  }

  /** 截断（limit<=0 表示不截断） */
  function achPick(list, opt) {
    const o = opt || {};
    let arr = (list || []).slice();
    if (o.sort) arr = achSort(arr, o.sort);
    const limit = Number(o.limit);
    if (isFinite(limit) && limit > 0) arr = arr.slice(0, limit);
    return arr;
  }

  /**
   * 按游戏分组（组内保持传入顺序）。
   * ★ 组序按 order（cfg.apps 的下标）排 —— Object.keys(ACH.records) 是插入序，
   *   移出再勾回的游戏会排到末尾，不能直接用；order 里没有的按首次出现序排末尾。
   */
  function achGroupByGame(list, order) {
    const rank = {};
    (order || []).forEach(function (v, i) { rank[String(v)] = i; });
    const map = {};
    const out = [];
    (list || []).forEach(function (x) {
      if (!x) return;
      const id = String(x.appid);
      if (!map[id]) {
        map[id] = { appid: x.appid, game: x.game || '', items: [], seen: out.length };
        out.push(map[id]);
      }
      map[id].items.push(x);
    });
    out.sort(function (a, b) {
      const ra = rank[String(a.appid)] == null ? 1e9 : rank[String(a.appid)];
      const rb = rank[String(b.appid)] == null ? 1e9 : rank[String(b.appid)];
      if (ra !== rb) return ra - rb;
      return a.seen - b.seen;
    });
    return out;
  }

  /** 按游戏轮转配额：每款轮流取 1 枚直到凑满 limit —— 保证每款都露面（与徽章 allocateBadges 同一套算法） */
  function achAllocate(list, limit, order) {
    const groups = achGroupByGame(list, order);
    const cap = Number(limit);
    const total = isFinite(cap) && cap > 0 ? Math.min(cap, (list || []).length) : (list || []).length;
    const queues = groups.map(function (g) { return g.items; });
    groups.forEach(function (g) { g.items = []; });
    let n = 0;
    let moved = true;
    while (n < total && moved) {
      moved = false;
      for (let i = 0; i < queues.length && n < total; i++) {
        if (!queues[i].length) continue;
        groups[i].items.push(queues[i].shift());
        n++;
        moved = true;
      }
    }
    return groups.filter(function (g) { return g.items.length; });
  }

  /**
   * 分组分页：每页装满 pageSize 张，分组块不跨页（装不下整块移到下一页，页尾留白不回填）。
   * ★ 单组超过 pageSize 时先切成 chunk，每个 chunk 是一个原子块（否则「整块不跨页」会死循环）；
   *   续页块带 cont（如 2/3），渲染时组头要标出来，否则第二页看着像另一款游戏。
   * 空输入返回 []（不是 [[]]）。
   */
  function achPaginateGroups(groups, pageSize) {
    const size = Number(pageSize) > 0 ? Number(pageSize) : ACH_PAGE_SIZE;
    const blocks = [];
    (groups || []).forEach(function (g) {
      if (!g || !g.items || !g.items.length) return;
      const total = Math.ceil(g.items.length / size);
      for (let i = 0; i < total; i++) {
        blocks.push({
          appid: g.appid,
          game: g.game,
          items: g.items.slice(i * size, (i + 1) * size),
          cont: total > 1 ? (i + 1) + '/' + total : ''
        });
      }
    });
    const pages = [];
    let cur = null;
    let count = 0;
    blocks.forEach(function (b) {
      if (!cur || count + b.items.length > size) {
        cur = [];
        pages.push(cur);
        count = 0;
      }
      cur.push(b);
      count += b.items.length;
    });
    return pages;
  }

  /** 扁平分页（汇总模式）：按 size 切块，空输入返回 [] */
  function achChunk(list, size) {
    const arr = (list || []).slice();
    const n = Number(size) > 0 ? Number(size) : ACH_PAGE_SIZE;
    const pages = [];
    for (let i = 0; i < arr.length; i += n) pages.push(arr.slice(i, i + n));
    return pages;
  }

  /** 成就展柜配置归一化 */
  function normalizeAchCfg(raw) {
    const d = { enabled: true, position: 2, view: 'album', sort: 'rare', count: 15, apps: [], onOthers: false, collapsed: false, mode: 'group' };
    if (!raw || typeof raw !== 'object') return d;
    const sort = ACH_SORTS.some(function (s) { return s.value === raw.sort; }) ? raw.sort : 'rare';
    let apps = [];
    if (Array.isArray(raw.apps)) {
      const seen = {};
      raw.apps.forEach(function (v) {
        const n = Number(v);
        if (!isFinite(n) || n <= 0) return;
        if (seen[n]) return;
        seen[n] = 1;
        apps.push(n);
      });
      apps = apps.slice(0, ACH_MAX_APPS);
    }
    return {
      enabled: raw.enabled !== false,
      position: Number.isFinite(Number(raw.position)) ? Math.max(0, Math.min(40, Math.floor(Number(raw.position)))) : 2,
      view: raw.view === 'gems' ? 'gems' : 'album',
      sort: sort,
      count: ACH_COUNTS.indexOf(Number(raw.count)) >= 0 ? Number(raw.count) : 15,
      // 卡册视图：group = 按游戏分组 + 分页；all = 跨游戏全局排序（保留旧视角）。宝石墙始终分组
      mode: raw.mode === 'all' ? 'all' : 'group',
      apps: apps,
      // 他人主页默认不挂成就展柜：选单属于访问者、数据属于页主，两者错配只会得到空展柜 + 重请求
      onOthers: raw.onOthers === true,
      collapsed: raw.collapsed === true
    };
  }

  /* v1.24.0 热力图展柜：日期 / 全量游戏解析 / 本地入库账本 / 热力分档 / 网格模型（纯函数，不碰 DOM 与存储） */
  const HM_DAY_MS = 86400000;
  const HM_LEDGER_MAX_ADDED = 20000;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function dayKeyOf(y, m, d) {
    return String(y) + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseDayKey(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1970 || y > 2100) return null;
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d };
  }

  function dayMsOf(dayKey) {
    const p = parseDayKey(dayKey);
    return p ? Date.UTC(p.y, p.m - 1, p.d) : NaN;
  }

  function dayKeyFromMs(ms) {
    const d = new Date(ms);
    return dayKeyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getDate());
  }

  function addDays(dayKey, n) {
    const ms = dayMsOf(dayKey);
    if (!Number.isFinite(ms) || !Number.isFinite(n)) return null;
    return dayKeyFromMs(ms + Math.round(n) * HM_DAY_MS);
  }

  /** 周日=0 … 周六=6（UTC 计算，不受本机时区影响；周一=1、周三=3、周五=5 行号固定） */
  function weekdayOf(dayKey) {
    const ms = dayMsOf(dayKey);
    return Number.isFinite(ms) ? new Date(ms).getUTCDay() : 0;
  }

  /** 秒级时间戳 → 本地日历日 YYYY-MM-DD（Steam rtime_last_played 是 Unix 秒） */
  function tsToLocalDayKey(sec) {
    const s = Number(sec);
    if (!Number.isFinite(s) || s <= 0) return null;
    const d = new Date(Math.round(s * 1000));
    if (!Number.isFinite(d.getTime())) return null;
    return dayKeyOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  function normalizeHmCfg(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const yNum = Number(src.year);
    const year = src.year === 'past' || src.year == null
      ? 'past'
      : (Number.isInteger(yNum) && yNum >= 2007 && yNum <= 2100 ? yNum : 'past');
    return {
      enabled: src.enabled !== false,
      tab: src.tab === 'active' ? 'active' : 'add',
      year: year,
      position: Number.isFinite(Number(src.position)) ? Math.max(0, Math.min(40, Math.floor(Number(src.position)))) : 40
    };
  }

  /**
   * 从 /games/?tab=all 原始 HTML 解析全量游戏（含未游玩 playtime_forever=0 的游戏）。
   * ★ 必须解析 HTTP 原文（reqText 的 res.text），不能解析水合后的 document：SSR 转义 JSON 在页面渲染后会被 React 回收。
   * 同时兼容 SSR 转义形态 {\"appid\":...} 与 API 普通 JSON {"appid":...}；同一 appid 多次出现时 min / lastPlayed 取最大。
   * ★ 真机实测（2026-12-30，14.9MB /games/?tab=all）：页面共 12,841 处 appid，仅 3,928 处属本人库存；其余约 8,913 处是
   *   [appid,{\"appid\":...,\"name\":\"...\"}] 好友在玩/推荐短对象，**只有 playtime_forever 键是本人库存条目的判别特征**（值可为 0）。
   */
  function parseHmGamesBlob(text) {
    const s = String(text || '');
    const re = /appid\\?":\s*(\d+)/g;
    const map = new Map();
    let m;
    while ((m = re.exec(s))) {
      const appid = parseInt(m[1], 10);
      if (!(appid > 0)) continue;
      let end = m.index + 1800;
      const rest = s.slice(m.index + m[0].length, end);
      const nx = rest.search(/appid\\?":/);
      if (nx >= 0) end = m.index + m[0].length + nx;
      const seg = s.slice(m.index, end);
      const pm = /playtime_forever\\?":\s*(\d+)/.exec(seg);
      if (!pm) continue;
      const lm = /rtime_last_played\\?":\s*(\d+)/.exec(seg);
      const nm = /name\\?":\\?"([^"\\]{0,160})/.exec(seg);
      const mins = pm ? Number(pm[1]) : 0;
      const last = lm ? Number(lm[1]) : 0;
      const name = nm ? nm[1].trim() : '';
      const prev = map.get(appid);
      if (!prev) {
        map.set(appid, { appid: appid, min: mins, lastPlayed: last, name: name });
      } else {
        if (mins > prev.min) prev.min = mins;
        if (last > prev.lastPlayed) prev.lastPlayed = last;
        if (!prev.name && name) prev.name = name;
      }
    }
    return Array.from(map.values()).sort(function (a, b) { return a.appid - b.appid; });
  }

  /** GetOwnedGames API → 热力图全量列表（保留 0 时长未玩游戏，不像 mapApiGames 那样过滤 min>0） */
  function mapApiHmGames(json) {
    const games = (json && json.response && Array.isArray(json.response.games)) ? json.response.games : [];
    const map = new Map();
    games.forEach(function (g) {
      const appid = Number(g && g.appid);
      if (!(appid > 0)) return;
      const mins = Math.max(0, Math.floor(Number(g.playtime_forever) || 0));
      const last = Math.max(0, Math.floor(Number(g.rtime_last_played) || 0));
      const name = g.name ? String(g.name) : '';
      const prev = map.get(appid);
      if (!prev) {
        map.set(appid, { appid: appid, min: mins, lastPlayed: last, name: name });
      } else {
        prev.min = Math.max(prev.min, mins);
        prev.lastPlayed = Math.max(prev.lastPlayed, last);
        if (!prev.name && name) prev.name = name;
      }
    });
    return Array.from(map.values()).sort(function (a, b) { return a.appid - b.appid; });
  }

  /**
   * 本地入库账本推进（纯函数，不改动传入 prev）：
   * - 首次建账（prev 为空或结构不完整）：全部现存 appid 记入 base 基线，added={}，addedNow=0（不把存量伪造成今日入库）；
   * - 后续扫描：不在 base 且尚未在 added 里的 appid 记到首次发现日 todayStr；已记录日期永不覆盖；
   * - 后来移除/退款出库的游戏仍保留在 added 里（历史入库事实不抹掉）；added 上限 2 万条防爆配额。
   */
  function updateLedger(prev, appids, todayStr) {
    const ids = [];
    const seen = new Set();
    (Array.isArray(appids) ? appids : []).forEach(function (v) {
      const n = Number(v);
      if (!Number.isInteger(n) || n <= 0 || seen.has(n)) return;
      seen.add(n);
      ids.push(n);
    });
    ids.sort(function (a, b) { return a - b; });
    const validToday = parseDayKey(todayStr) ? todayStr : null;
    const hasBase = !!(prev && typeof prev === 'object' && Array.isArray(prev.base) && prev.added && typeof prev.added === 'object');

    if (!hasBase) {
      return {
        ledger: { v: 1, base: ids, added: {} },
        addedNow: 0,
        baselineCount: ids.length
      };
    }

    const baseSet = new Set();
    prev.base.forEach(function (v) {
      const n = Number(v);
      if (Number.isInteger(n) && n > 0) baseSet.add(n);
    });
    const added = {};
    Object.keys(prev.added).forEach(function (k) {
      const n = Number(k);
      const day = prev.added[k];
      if (Number.isInteger(n) && n > 0 && parseDayKey(day)) added[String(n)] = day;
    });
    let addedNow = 0;
    if (validToday) {
      ids.forEach(function (id) {
        const key = String(id);
        if (baseSet.has(id) || Object.prototype.hasOwnProperty.call(added, key)) return;
        added[key] = validToday;
        addedNow++;
      });
    }
    let nextAdded = added;
    const keys = Object.keys(added);
    if (keys.length > HM_LEDGER_MAX_ADDED) {
      keys.sort(function (a, b) { return added[a] < added[b] ? 1 : added[a] > added[b] ? -1 : Number(b) - Number(a); });
      nextAdded = {};
      keys.slice(0, HM_LEDGER_MAX_ADDED).forEach(function (k) { nextAdded[k] = added[k]; });
    }
    return {
      ledger: { v: 1, base: Array.from(baseSet).sort(function (a, b) { return a - b; }), added: nextAdded },
      addedNow: addedNow,
      baselineCount: baseSet.size
    };
  }

  function ledgerToDateCounts(ledger) {
    const out = {};
    const added = ledger && ledger.added && typeof ledger.added === 'object' ? ledger.added : {};
    Object.keys(added).forEach(function (k) {
      const day = added[k];
      if (!parseDayKey(day)) return;
      out[day] = (out[day] || 0) + 1;
    });
    return out;
  }

  function activeToDateCounts(games) {
    const out = {};
    (Array.isArray(games) ? games : []).forEach(function (g) {
      const day = tsToLocalDayKey(g && g.lastPlayed);
      if (!day) return;
      out[day] = (out[day] || 0) + 1;
    });
    return out;
  }

  /** 每天的游戏名称预览（悬停浮层用；每个日期最多留 30 个名字） */
  function hmItemsByDate(tab, ledger, games) {
    const out = {};
    const push = function (day, name) {
      if (!day || !parseDayKey(day)) return;
      if (!out[day]) out[day] = [];
      if (out[day].length < 30) out[day].push(name);
    };
    if (tab === 'active') {
      (Array.isArray(games) ? games : []).forEach(function (g) {
        const day = tsToLocalDayKey(g && g.lastPlayed);
        if (day) push(day, (g && g.name) ? String(g.name) : ('App ' + (g && g.appid ? g.appid : '?')));
      });
      return out;
    }
    const byId = {};
    (Array.isArray(games) ? games : []).forEach(function (g) {
      if (g && g.appid) byId[String(g.appid)] = g.name ? String(g.name) : ('App ' + g.appid);
    });
    const added = ledger && ledger.added && typeof ledger.added === 'object' ? ledger.added : {};
    Object.keys(added).forEach(function (k) {
      const day = added[k];
      if (parseDayKey(day)) push(day, byId[k] || ('App ' + k));
    });
    return out;
  }

  /**
   * 五档色阶阈值（0 档留给无数据；返回 [t1,t2,t3]，t1<=t2<=t3 且 t1>=1）。
   * 取非零计数的 25/50/75 分位（nearest-rank 向下取位）向上取整并做单调收敛；
   * 全部非零值相等时 t1=t2=t3=v → 非零格统一落 1 档，不伪造颜色层次；无数据给 [1,2,3]。
   */
  function heatThresholds(counts) {
    const vals = [];
    const src = counts && typeof counts === 'object' ? counts : {};
    Object.keys(src).forEach(function (k) {
      const v = Number(src[k]);
      if (Number.isFinite(v) && v > 0) vals.push(Math.floor(v));
    });
    if (!vals.length) return [1, 2, 3];
    vals.sort(function (a, b) { return a - b; });
    const q = function (p) { return vals[Math.floor((vals.length - 1) * p)]; };
    const t1 = Math.max(1, Math.ceil(q(0.25)));
    const t2 = Math.max(t1, Math.ceil(q(0.5)));
    const t3 = Math.max(t2, Math.ceil(q(0.75)));
    return [t1, t2, t3];
  }

  function heatLevel(count, th) {
    const c = Number(count);
    if (!Number.isFinite(c) || c <= 0) return 0;
    const t = Array.isArray(th) && th.length === 3 ? th : [1, 2, 3];
    if (c <= t[0]) return 1;
    if (c <= t[1]) return 2;
    if (c <= t[2]) return 3;
    return 4;
  }

  /**
   * 热力图网格模型：与 GitHub 一致「周日开头整周列」× 7 行（行 0=周日 … 行 1=周一、行 3=周三、行 5=周五）。
   * - year='past'：today 往前 364 天到 today（含首尾共 365 天），两端补齐整周；恒为 53 列（365+周偏移+尾偏移=371=53×7）。
   * - year=具体年份：1 月 1 日～12 月 31 日；年末补齐到周六、年初补齐到周日的格子 inRange=false（前端隐藏）；
   *   当年晚于 today 的未来日期同样 inRange=false、不计数不着色。
   * months 标签非重叠：相邻标签至少隔 3 列（≈42px，容得下「12月」）。
   */
  function buildHeatmapModel(dateCounts, opts) {
    const o = opts || {};
    const src = dateCounts && typeof dateCounts === 'object' ? dateCounts : {};
    const today = parseDayKey(o.today) ? o.today : tsToLocalDayKey(Math.floor(Date.now() / 1000));
    const todayMs = dayMsOf(today);
    let year = 'past';
    let startDay;
    let endDay;
    const yNum = Number(o.year);
    if (o.year === 'past' || o.year == null || !(Number.isInteger(yNum) && yNum >= 2007 && yNum <= 2100)) {
      year = 'past';
      startDay = addDays(today, -364);
      endDay = today;
    } else {
      year = yNum;
      startDay = dayKeyOf(year, 1, 1);
      endDay = dayKeyOf(year, 12, 31);
    }
    const startMs = dayMsOf(startDay);
    const endMs = dayMsOf(endDay);
    const gridStartMs = startMs - weekdayOf(startDay) * HM_DAY_MS;
    const gridEndMs = endMs + (6 - weekdayOf(endDay)) * HM_DAY_MS;
    const spanDays = Math.round((gridEndMs - gridStartMs) / HM_DAY_MS) + 1;
    const weekCount = spanDays / 7;

    const rangeCounts = {};
    let total = 0;
    let activeDays = 0;
    let maxCount = 0;
    const columns = [];
    for (let c = 0; c < weekCount; c++) {
      const col = [];
      for (let r = 0; r < 7; r++) {
        const ms = gridStartMs + (c * 7 + r) * HM_DAY_MS;
        const date = dayKeyFromMs(ms);
        const inRange = ms >= startMs && ms <= endMs && ms <= todayMs;
        const rawCount = Number(src[date]);
        const count = inRange && Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : 0;
        col.push({ date: date, count: count, level: 0, inRange: inRange });
        if (count > 0) {
          rangeCounts[date] = count;
          total += count;
          activeDays++;
          if (count > maxCount) maxCount = count;
        }
      }
      columns.push(col);
    }
    const thresholds = heatThresholds(rangeCounts);
    for (let c2 = 0; c2 < weekCount; c2++) {
      for (let r2 = 0; r2 < 7; r2++) columns[c2][r2].level = heatLevel(columns[c2][r2].count, thresholds);
    }

    const months = [];
    let lastCol = -99;
    for (let m = 1; m <= 12; m++) {
      for (let c = 0; c < weekCount; c++) {
        const hit = columns[c].some(function (cell) {
          return cell.inRange && cell.date.slice(8, 10) === '01' && Number(cell.date.slice(5, 7)) === m;
        });
        if (hit) {
          if (c - lastCol >= 3) {
            months.push({ label: m + '月', month: m, col: c });
            lastCol = c;
          }
          break;
        }
      }
    }

    return {
      year: year,
      startDate: startDay,
      endDate: endDay,
      columns: columns,
      months: months,
      total: total,
      activeDays: activeDays,
      maxCount: maxCount,
      thresholds: thresholds,
      weekCount: weekCount
    };
  }

  /** 右侧年份栏：首项「过去一年」，其后从当前年倒序列出可用年份（至少回看 5 年，最多 20 个年份，不早于 2007） */
  function hmYearOptions(tab, games, ledger, todayStr) {
    const p = parseDayKey(todayStr);
    const curY = p ? p.y : new Date().getFullYear();
    let minY = curY - 4;
    if (tab === 'active') {
      (Array.isArray(games) ? games : []).forEach(function (g) {
        const day = tsToLocalDayKey(g && g.lastPlayed);
        if (!day) return;
        const y = Number(day.slice(0, 4));
        if (y < minY) minY = y;
      });
    } else {
      const added = ledger && ledger.added && typeof ledger.added === 'object' ? ledger.added : {};
      Object.keys(added).forEach(function (k) {
        const day = added[k];
        if (!parseDayKey(day)) return;
        const y = Number(day.slice(0, 4));
        if (y < minY) minY = y;
      });
    }
    minY = Math.max(2007, Math.min(curY, minY));
    const out = [{ value: 'past', label: '过去一年' }];
    for (let y = curY; y >= minY && out.length < 21; y--) {
      out.push({ value: y, label: String(y) });
    }
    return out;
  }

  window.__spbPure = {
    parseLibraryBlob: parseLibraryBlob,
    compareLibraries: compareLibraries,
    parseTargetInput: parseTargetInput,
    mapApiGames: mapApiGames,
    mapApiFriends: mapApiFriends,
    normalizeShowcaseCfg: normalizeShowcaseCfg,
    tiltDeg: tiltDeg,
    parseBadgeRows: parseBadgeRows,
    badgeSeries: badgeSeries,
    badgeIconKey: badgeIconKey,
    badgeIconFile: badgeIconFile,
    badgeCategory: badgeCategory,
    groupBadges: groupBadges,
    allocateBadges: allocateBadges,
    parseBadgeXp: parseBadgeXp,
    parseBadgeUnlocked: parseBadgeUnlocked,
    badgeMaxPage: badgeMaxPage,
    badgePageErrorKind: badgePageErrorKind,
    badgeTotalFromHtml: badgeTotalFromHtml,
    mergeBadgeRows: mergeBadgeRows,
    sortBadges: sortBadges,
    pickBadges: pickBadges,
    badgeAccent: badgeAccent,
    badgeTilt: badgeTilt,
    normalizeBadgeCfg: normalizeBadgeCfg,
    badgePinKey: badgePinKey,
    sideBadgeEffectiveMode: sideBadgeEffectiveMode,
    normalizeSideBadgeCfg: normalizeSideBadgeCfg,
    pickSideBadges: pickSideBadges,
    normalizeHmCfg: normalizeHmCfg,
    dayKeyOf: dayKeyOf,
    parseDayKey: parseDayKey,
    addDays: addDays,
    weekdayOf: weekdayOf,
    tsToLocalDayKey: tsToLocalDayKey,
    parseHmGamesBlob: parseHmGamesBlob,
    mapApiHmGames: mapApiHmGames,
    updateLedger: updateLedger,
    ledgerToDateCounts: ledgerToDateCounts,
    activeToDateCounts: activeToDateCounts,
    hmItemsByDate: hmItemsByDate,
    heatThresholds: heatThresholds,
    heatLevel: heatLevel,
    buildHeatmapModel: buildHeatmapModel,
    hmYearOptions: hmYearOptions,
    achNumOrNull: achNumOrNull,
    achToMs: achToMs,
    achTierOf: achTierOf,
    achIconUrl: achIconUrl,
    achExtractSsr: achExtractSsr,
    achPickQueries: achPickQueries,
    achQueryPayload: achQueryPayload,
    achKindMatches: achKindMatches,
    achFindQuery: achFindQuery,
    achParseSsr: achParseSsr,
    achParseSsrUnlock: achParseSsrUnlock,
    achPctText: achPctText,
    achParseDef: achParseDef,
    achParsePlayer: achParsePlayer,
    achBuildRecord: achBuildRecord,
    achFlatten: achFlatten,
    achSort: achSort,
    achPick: achPick,
    achGroupByGame: achGroupByGame,
    achAllocate: achAllocate,
    achPaginateGroups: achPaginateGroups,
    achChunk: achChunk,
    normalizeAchCfg: normalizeAchCfg,
    achTiers: ACH_TIERS,
    achRarePct: ACH_RARE_PCT,
    achFlags: { hidden: ACH_FLAG_HIDDEN, archived: ACH_FLAG_ARCHIVED },
    formatHours: formatHours,
    formatStamp: formatStamp,
    parseLastSeenMinutes: parseLastSeenMinutes,
    formatLastSeen: formatLastSeen,
    levelTier: levelTier,
    parseHeaderLevel: parseHeaderLevel,
    parseBadgePageXp: parseBadgePageXp,
    levelCost: levelCost,
    levelProgress: levelProgress,
    steamIdForms: steamIdForms,
    rankFriends: rankFriends,
    parseCountText: parseCountText,
    shelfAccent: shelfAccent,
    parseFriendBlocks: parseFriendBlocks,
    parseRecentGames: parseRecentGames,
    version: VERSION
  };

  /* ------------------------------------------------------------------ *
   * 页面初始化
   * ------------------------------------------------------------------ */

  const state = {
    levels: {},
    friendRaw: null,
    myFriends: null,
    myFriendsLoading: false,
    levelStop: false,
    hydrated: 0
  };

  /* ------------------------------------------------------------------ *
   * 基础设施层 · 请求治理（REQ）
   * 所有出网请求统一从这里走：全局串行 + 分通道最小间隔 + 超时 + 429 熔断。
   * 新增数据源只管调 reqText，不要再自己写一套 fetch 循环（历史三套限流逻辑 = 返工温床）。
   * ------------------------------------------------------------------ */

  const REQ = {
    channels: {
      html: { gap: 1200 },   // 公开页面（游戏库 / 好友 / 徽章 / 个性 ID）
      mini: { gap: 300 },    // miniprofile 等级补全（批量小请求）
      api: { gap: 220 },     // api.steampowered.com（轻接口）
      store: { gap: 500 },   // 商店 appdetails
      achdef: { gap: 700 },  // 成就定义 GetGameAchievements（3.6KB~185KB）
      ach: { gap: 1500 }     // 成就 SSR 整页（0.2~2.3MB/款，必须最慢）
    },
    queue: [],
    busy: false,
    lastAt: {},
    breakerUntil: 0,
    breakerReason: '',
    okCount: 0,
    errCount: 0
  };

  /** 是否处于限流熔断期（429 后 5 分钟内不再发请求） */
  function reqBreakerActive() {
    return REQ.breakerUntil > Date.now();
  }

  function reqTripBreaker(reason) {
    REQ.breakerUntil = Date.now() + 5 * 60 * 1000;
    REQ.breakerReason = reason || 'HTTP 429';
  }

  function reqEnqueue(task, channel, gap) {
    return new Promise(function (resolve) {
      REQ.queue.push({ task: task, channel: channel || 'html', gap: gap, resolve: resolve });
      if (!REQ.busy) reqDrain();
    });
  }

  async function reqDrain() {
    REQ.busy = true;
    while (REQ.queue.length) {
      const item = REQ.queue.shift();
      let out;
      try {
        const ch = REQ.channels[item.channel] || REQ.channels.html;
        // 间隔：通道默认值，可被单次调用覆盖（o.gap 优先）
        const gap = item.gap == null ? ch.gap : item.gap;
        const wait = gap - (Date.now() - (REQ.lastAt[item.channel] || 0));
        if (wait > 0) await sleep(wait);
        REQ.lastAt[item.channel] = Date.now();
        out = { ok: true, data: await item.task(), err: '', status: 200, breaker: false };
      } catch (e) {
        const msg = (e && e.name === 'AbortError') ? '请求超时' : String(e && e.message ? e.message : e);
        out = { ok: false, data: null, err: msg, status: 0, breaker: false };
      }
      item.resolve(out);
    }
    REQ.busy = false;
  }

  /**
   * 统一出网入口。
   * @param {string} url  同源相对路径（或已授权的 API 绝对地址）
   * @param {object} opt  {channel:'html'|'api', timeout, retries, retryGap, ignoreBreaker}
   * @returns {Promise<{ok:boolean,status:number,text:string,err:string,breaker:boolean}>}
   */
  async function reqText(url, opt) {
    const o = opt || {};
    if (reqBreakerActive() && !o.ignoreBreaker) {
      return { ok: false, status: 0, text: '', err: '已触发 Steam 限流，5 分钟内不再请求', breaker: true };
    }
    const timeout = o.timeout || 8000;
    const attempts = Math.max(1, (o.retries || 0) + 1);
    let lastErr = '';
    let lastStatus = 0;
    for (let i = 0; i < attempts; i++) {
      const res = await reqEnqueue(function () {
        return fetchWithTimeout(url, timeout).then(function (r) {
          return r.text().then(function (t) {
            return { status: r.status, ok: r.ok, text: t };
          });
        });
      }, o.channel || 'html', o.gap);
      if (res.ok && res.data && res.data.ok) {
        REQ.okCount++;
        return { ok: true, status: res.data.status, text: res.data.text, err: '', breaker: false };
      }
      lastStatus = res.data ? res.data.status : 0;
      lastErr = res.err || ('HTTP ' + lastStatus);
      if (lastStatus === 429) {
        reqTripBreaker('HTTP 429');
        return { ok: false, status: 429, text: '', err: 'HTTP 429（已被 Steam 限流，5 分钟内不再请求）', breaker: true };
      }
      if (lastStatus === 403 || lastStatus === 401) {
        return { ok: false, status: lastStatus, text: '', err: 'HTTP ' + lastStatus + '（对方未公开）', breaker: false };
      }
      if (i < attempts - 1) await sleep((o.retryGap || 800) * (i + 1));
    }
    REQ.errCount++;
    return { ok: false, status: lastStatus, text: '', err: lastErr, breaker: false };
  }

  /* ------------------------------------------------------------------ *
   * 基础设施层 · 缓存（CACHE）
   * 统一 TTL + 命名空间 LRU + stale-while-error（抓取失败时先退回旧数据）。
   * ------------------------------------------------------------------ */

  const CACHE = {
    read(key) {
      const raw = readJson(key);
      if (!raw || typeof raw !== 'object') return null;
      if (raw.data !== undefined) return { ts: raw.ts || 0, data: raw.data };
      // 兼容旧结构 {ts, apps, via}
      if (raw.apps !== undefined) return { ts: raw.ts || 0, data: raw.apps };
      return null;
    },
    write(key, data) {
      writeJson(key, { ts: Date.now(), data: data });
    },
    /** 未过期才返回 */
    fresh(key, ttl) {
      const c = CACHE.read(key);
      if (!c || c.data == null) return null;
      if (Date.now() - c.ts >= ttl) return null;
      return c.data;
    },
    /** 过期也返回（给 stale-while-error 用） */
    stale(key) {
      const c = CACHE.read(key);
      return c && c.data != null ? c.data : null;
    },
    /** 命名空间 LRU：超过 keep 个就删掉最旧的缓存条目 */
    lru(ns, id, keep, prefix) {
      const key = 'spb_' + ns + '_lru_v1';
      const order = (readJson(key) || []).filter(function (x) { return x !== id; });
      order.unshift(id);
      const dropped = order.slice(keep);
      dropped.forEach(function (x) {
        if (!prefix) return;
        try { localStorage.removeItem(prefix + x); } catch (e) { /* 隐私模式 */ }
      });
      writeJson(key, order.slice(0, keep));
      return dropped;
    }
  };

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function readLevelCache() {
    try {
      const raw = localStorage.getItem(LEVEL_CACHE_KEY);
      if (!raw) return {};
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return {};
      const now = Date.now();
      const out = {};
      Object.keys(obj).forEach(function (k) {
        const v = obj[k];
        if (v && typeof v.lv === 'number' && now - (v.t || 0) < LEVEL_TTL) out[k] = v.lv;
      });
      return out;
    } catch (e) { return {}; }
  }

  function writeLevelCache(levels) {
    try {
      const now = Date.now();
      const obj = {};
      Object.keys(levels).forEach(function (k) { obj[k] = { lv: levels[k], t: now }; });
      localStorage.setItem(LEVEL_CACHE_KEY, JSON.stringify(obj));
    } catch (e) { /* 忽略隐私模式写入失败 */ }
  }

  function toast(msg) {
    let t = q('.spb-toast');
    if (!t) {
      t = el('div', 'spb-toast');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('spb-toast-on');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('spb-toast-on'); }, 1600);
  }

  function copy(text, label) {
    const done = function () { toast((label || '已复制') + '：' + text); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopy(text); done(); });
    } else {
      legacyCopy(text);
      done();
    }
  }

  function legacyCopy(text) {
    const ta = el('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* noop */ }
    ta.remove();
  }

  const ICONS = {
    award: 'M12 2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 16.8 6.2 19.9l1.1-6.5L2.6 8.8l6.5-.9z',
    badge: 'M12 2l7 3v6c0 5-3.4 8.6-7 10-3.6-1.4-7-5-7-10V5z',
    games: 'M6 8h12a4 4 0 014 4v4a3 3 0 01-5.2 2.1L15 16H9l-1.8 2.1A3 3 0 012 16v-4a4 4 0 014-4zm1 3v2H5v2h2v2h2v-2h2v-2H9v-2H7zm9 1.5a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm2.5 3a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z',
    box: 'M3 8l9-5 9 5v8l-9 5-9-5V8zm9-2.8L5.6 8.6 12 11.9l6.4-3.3L12 5.2zM5 10.6v4.6l6 3.3v-4.6l-6-3.3zm8 7.9l6-3.3v-4.6l-6 3.3v4.6z',
    camera: 'M9 3h6l1.6 2H21v14H3V5h4.4L9 3zm3 4.5a5 5 0 100 10 5 5 0 000-10zm0 2a3 3 0 110 6 3 3 0 010-6z',
    video: 'M3 6h12v12H3V6zm13 4l5-3v10l-5-3v-4z',
    workshop: 'M20.4 3.6a5.5 5.5 0 00-7.2 7.2l-8 8a2.2 2.2 0 003.1 3.1l8-8a5.5 5.5 0 007.2-7.2l-3.4 3.4-2.4-2.4 3.4-3.4c-.2-.2-.5-.4-.7-.7z',
    review: 'M2 4h20v13H8l-6 4V4zm5 4v2h10V8H7zm0 4v2h7v-2H7z',
    guide: 'M4 3h7a3 3 0 013 3v14a3 3 0 00-3-3H4V3zm16 0h-4a3 3 0 00-3 3v14a3 3 0 013-3h4V3z',
    art: 'M4 4h16v16H4V4zm3 12l3.5-4.5 2.5 3 2-2.5L18 16H7z',
    group: 'M9 11a4 4 0 110-8 4 4 0 010 8zm7.5 0a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-3.3 3.1-6 7-6s7 2.7 7 6H2zm16.5 0c-.3-2-1.3-3.7-2.8-4.8.9-.2 1.8-.2 2.8-.2 3.9 0 7 2.2 7 5h-7z',
    friends: 'M12 12a4.5 4.5 0 110-9 4.5 4.5 0 010 9zm-7 9a7 7 0 1114 0H5z'
  };

  const ICON_BY_PATH = [
    [/\/awards\//, 'award'],
    [/\/badges\//, 'badge'],
    [/\/games\//, 'games'],
    [/\/inventory\//, 'box'],
    [/\/screenshots\//, 'camera'],
    [/\/videos\//, 'video'],
    [/\/myworkshopfiles\//, 'workshop'],
    [/\/recommended\//, 'review'],
    [/\/images\//, 'art'],
    [/\/groups\//, 'group'],
    [/\/friends\//, 'friends']
  ];

  function svgIcon(path, size) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 14));
    svg.setAttribute('height', String(size || 14));
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', path);
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('fill-rule', 'evenodd');
    svg.appendChild(p);
    return svg;
  }

  function iconFor(href) {
    for (let i = 0; i < ICON_BY_PATH.length; i++) {
      if (ICON_BY_PATH[i][0].test(href)) return ICON_BY_PATH[i][1];
    }
    return 'badge';
  }

  /* ------------------------------- CSS ------------------------------- */

  const CSS = [
    'body.spb-on{--spb-panel:#17171d;--spb-panel2:#101014;--spb-line:rgba(255,255,255,.13);--spb-spec:rgba(255,255,255,.11);--spb-txt:#f2f2f5;--spb-mut:#8f8f9c;--spb-dim:#6a6a76;--spb-cobalt:#5b89d6;--spb-iris:#9b72cb;--spb-amber:#f2b84b;--spb-blue:#57cbde;--spb-green:#8fd14f;--spb-ease:cubic-bezier(.16,1,.3,1);--spb-glass:rgba(23,23,29,.94);--spb-glass2:rgba(16,16,20,.96);--spb-blur:none;--spb-radius:14px;--spb-grain:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iMTYwIj48ZmlsdGVyIGlkPSJuIiB4PSIwIiB5PSIwIiB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC44MiIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjxmZUNvbG9yTWF0cml4IHR5cGU9InNhdHVyYXRlIiB2YWx1ZXM9IjAiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTYwIiBoZWlnaHQ9IjE2MCIgZmlsdGVyPSJ1cmwoI24pIiBvcGFjaXR5PSIwLjA4Ii8+PC9zdmc+")}',
    /* 支持 backdrop-filter 时才放半透明，否则保持接近实色（避免亮背景图上文字糊掉） */
    '@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){body.spb-on{--spb-glass:rgba(22,24,31,.58);--spb-glass2:rgba(15,16,22,.74);--spb-blur:blur(30px) saturate(1.65) brightness(1.05)}}',
    'body.spb-on .profile_rightcol{width:288px;background:none!important;border:0!important;padding:0!important;box-shadow:none!important}',
    'body.spb-on .spb-card{position:relative;background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.13),transparent 58%),radial-gradient(120% 90% at 100% 100%,rgba(155,114,203,.10),transparent 60%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);box-shadow:inset 0 1px 0 var(--spb-spec),inset 0 -24px 34px -26px rgba(126,168,255,.22),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);backdrop-filter:var(--spb-blur);-webkit-backdrop-filter:var(--spb-blur);padding:12px;margin-bottom:9px;color:var(--spb-txt);overflow:hidden}',
    'body.spb-on .spb-card::before{content:"";position:absolute;inset:0 0 auto 0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.22) 30%,rgba(255,255,255,.22) 70%,transparent);pointer-events:none}',
    'body.spb-on .spb-card-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}',
    'body.spb-on .spb-card-title{display:flex;align-items:baseline;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--spb-mut)}',
    'body.spb-on .spb-card-title b{font-size:15px;line-height:1.1;letter-spacing:0;color:var(--spb-txt);font-weight:800;font-variant-numeric:tabular-nums}',
    'body.spb-on .spb-eyebrow{font-size:9.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--spb-mut)}',

    'body.spb-on .spb-id-main{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;border-radius:8px;border:1px solid rgba(91,137,214,.34);background:linear-gradient(135deg,rgba(91,137,214,.17),rgba(155,114,203,.07));box-shadow:inset 0 1px 0 rgba(255,255,255,.09);margin-bottom:8px}',
    'body.spb-on .spb-id-main code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14px;font-weight:700;letter-spacing:.02em;color:#dfe8ff;text-shadow:0 0 14px rgba(91,137,214,.35);overflow-wrap:anywhere}',
    'body.spb-on .spb-id-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}',
    'body.spb-on .spb-id-cell{background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:6px 8px;min-width:0}',
    'body.spb-on .spb-id-cell span{display:block;font-size:9.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--spb-dim);margin-bottom:2px}',
    'body.spb-on .spb-id-cell code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;color:#cfd8e6;overflow-wrap:anywhere}',
    'body.spb-on .spb-id-actions{display:flex;gap:6px;flex-wrap:wrap}',
    'body.spb-on .spb-chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#c2c2cd;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.10);border-radius:99px;padding:3px 9px;cursor:pointer;transition:background .18s var(--spb-ease),border-color .18s var(--spb-ease),color .18s var(--spb-ease)}',
    'body.spb-on .spb-chip:hover{background:rgba(91,137,214,.16);border-color:rgba(91,137,214,.42);color:#e8f0ff}',
    'body.spb-on .spb-chip svg{width:11px;height:11px;flex:0 0 auto}',

    'body.spb-on .spb-hd-id{display:flex;align-items:center;gap:6px;width:max-content;margin-top:10px;padding:2px 9px;border-radius:99px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.12);color:#dfe6ef;font-size:11px;line-height:18px;cursor:pointer;transition:border-color .18s var(--spb-ease),background .18s var(--spb-ease)}',
    'body.spb-on .spb-hd-id:hover{border-color:rgba(91,137,214,.5);background:rgba(91,137,214,.14)}',
    'body.spb-on .spb-hd-id em{font-style:normal;font-size:8.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8fb0f9;opacity:.95}',
    'body.spb-on .spb-hd-id code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:#e3eaf4}',

    'body.spb-on .profile_rightcol>*{margin-top:0!important;margin-bottom:9px!important}',
    'body.spb-on .profile_rightcol>*:last-child{margin-bottom:0!important}',
    'body.spb-on .responsive_status_info{margin:0 0 9px!important}',
    'body.spb-on .responsive_status_info .profile_in_game{margin-bottom:0!important}',
    'body.spb-on .responsive_status_info .profile_in_game{position:relative;display:flex;flex-direction:column;gap:2px;margin:0!important;padding:11px 12px 10px 34px;border-radius:var(--spb-radius,14px);background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.13),transparent 58%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);box-shadow:inset 0 1px 0 var(--spb-spec),0 2px 4px rgba(0,0,0,.34),0 12px 26px -14px rgba(0,0,0,.62);backdrop-filter:var(--spb-blur);overflow:hidden}',
    'body.spb-on .responsive_status_info .profile_in_game::before{content:"";position:absolute;left:14px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:#6d7683;box-shadow:0 0 0 3px rgba(109,118,131,.16)}',
    'body.spb-on .responsive_status_info .profile_in_game.spb-online::before{background:var(--spb-blue);box-shadow:0 0 0 3px rgba(87,203,222,.16),0 0 10px rgba(87,203,222,.35)}',
    'body.spb-on .responsive_status_info .profile_in_game.spb-ingame::before{background:var(--spb-green);box-shadow:0 0 0 3px rgba(143,209,79,.16),0 0 10px rgba(143,209,79,.32)}',
    'body.spb-on .responsive_status_info .profile_in_game_header{font-size:12.5px;font-weight:700;letter-spacing:.02em;color:#eef1f6;line-height:1.3}',
    'body.spb-on .responsive_status_info .profile_in_game_name{font-size:10.5px;color:var(--spb-mut);line-height:1.35}',

    'body.spb-on .responsive_count_link_area{margin:0 0 9px!important}',
    'body.spb-on .responsive_count_link_area .profile_item_links{margin-bottom:0!important}',
    'body.spb-on .responsive_count_link_area>.profile_awards,body.spb-on .responsive_count_link_area>.profile_badges{background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.09),transparent 58%),linear-gradient(172deg,rgba(255,255,255,.03),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);padding:10px 12px;margin:0 0 9px!important;box-shadow:inset 0 1px 0 var(--spb-spec),0 2px 4px rgba(0,0,0,.34),0 12px 26px -14px rgba(0,0,0,.62);backdrop-filter:var(--spb-blur)}',
    'body.spb-on .responsive_count_link_area>.profile_awards .profile_count_link_preview_ctn>div,body.spb-on .responsive_count_link_area>.profile_badges .profile_count_link_preview_ctn>div{padding:0}',
    'body.spb-on .responsive_count_link_area>.profile_awards .profile_count_link>a,body.spb-on .responsive_count_link_area>.profile_badges .profile_count_link>a{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
    'body.spb-on .responsive_count_link_area>.profile_awards .count_link_label,body.spb-on .responsive_count_link_area>.profile_badges .count_link_label{font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--spb-mut)}',
    'body.spb-on .responsive_count_link_area>.profile_awards .profile_count_link_total,body.spb-on .responsive_count_link_area>.profile_badges .profile_count_link_total{font-size:18px;font-weight:800;color:var(--spb-txt);font-variant-numeric:tabular-nums}',
    'body.spb-on .responsive_count_link_area>.profile_awards .profile_count_link_preview,body.spb-on .responsive_count_link_area>.profile_badges .profile_count_link_preview{margin-top:7px;display:flex;align-items:center;gap:6px;flex-wrap:nowrap;overflow:hidden}',
    'body.spb-on .responsive_count_link_area>.profile_awards .profile_badges_badge,body.spb-on .responsive_count_link_area>.profile_badges .profile_badges_badge{flex:0 1 auto;width:34px!important;height:34px!important;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);border-radius:7px;padding:2px!important;overflow:hidden}',
    'body.spb-on .responsive_count_link_area>.profile_awards img,body.spb-on .responsive_count_link_area>.profile_badges img{height:28px;width:auto;max-width:100%;display:block}',

    'body.spb-on .profile_item_links{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:none;border:0;padding:0;margin:0!important}',
    'body.spb-on .profile_item_links .profile_count_link{background-color:rgba(18,18,22,.62);background-image:linear-gradient(172deg,rgba(255,255,255,.025),rgba(255,255,255,0) 42%);border:1px solid var(--spb-line);border-radius:8px;padding:8px 9px;margin:0!important;transition:border-color .18s var(--spb-ease),background-color .18s var(--spb-ease),transform .18s var(--spb-ease);overflow:hidden}',
    'body.spb-on .profile_item_links .profile_count_link:hover{border-color:rgba(91,137,214,.42);background-color:#15151b;transform:translateY(-1px)}',
    'body.spb-on .profile_item_links .profile_count_link>a{display:grid!important;grid-template-columns:16px 1fr;grid-template-areas:"ico val" "ico lbl";column-gap:8px;align-items:center;text-decoration:none}',
    'body.spb-on .profile_item_links .spb-ico{grid-area:ico;display:flex;align-items:center;justify-content:center;color:#a9c8ff;filter:drop-shadow(0 0 4px rgba(91,137,214,.45))}',
    'body.spb-on .profile_item_links .profile_count_link_total{grid-area:val;font-size:15px;font-weight:800;line-height:1.12;color:var(--spb-txt);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .profile_item_links .count_link_label{grid-area:lbl;font-size:10px;line-height:1.25;color:var(--spb-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

    'body.spb-on .profile_group_links{background-color:var(--spb-glass);margin:0 0 9px!important;background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.09),transparent 58%),linear-gradient(172deg,rgba(255,255,255,.03),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);padding:12px;box-shadow:inset 0 1px 0 var(--spb-spec),0 2px 4px rgba(0,0,0,.34),0 12px 26px -14px rgba(0,0,0,.62);backdrop-filter:var(--spb-blur)}',
    'body.spb-on .profile_group_links .count_link_label{font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--spb-mut)}',
    'body.spb-on .profile_group_links .profile_count_link_total{font-size:18px;font-weight:800;color:var(--spb-txt)}',
    'body.spb-on .profile_group_links .profile_group{display:grid!important;grid-template-columns:22px minmax(0,1fr);grid-template-rows:auto auto;gap:0 8px;align-items:center;align-content:center;line-height:1.35!important;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.055);border-radius:8px;padding:5px 7px;margin-top:5px;min-height:0!important;height:auto!important;transition:background .18s var(--spb-ease),border-color .18s var(--spb-ease)}',
    'body.spb-on .profile_group_links .profile_group_avatar{grid-row:1/3;grid-column:1;width:22px;height:22px;float:none!important;background:none!important;overflow:hidden;border-radius:4px}',
    'body.spb-on .profile_group_links .profile_group_avatar a{display:block;width:22px;height:22px}',
    'body.spb-on .profile_group_links .profile_group_avatar img{width:22px;height:22px;object-fit:cover;display:block;border-radius:4px}',
    'body.spb-on .profile_group_links .profile_group>a.whiteLink{grid-column:2;font-size:11.5px;line-height:1.3;color:#dfe4ec;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:none}',
    'body.spb-on .profile_group_links .profile_group>a.whiteLink:hover{color:#bcd2f7}',
    'body.spb-on .profile_group_links .profile_group_membercount{grid-column:2;font-size:10px;line-height:1.3;color:var(--spb-dim)}',
    'body.spb-on .profile_group_links .profile_group>div[style]{display:none!important}',
    'body.spb-on .profile_group_links .profile_group:hover{background:rgba(91,137,214,.10);border-color:rgba(91,137,214,.26)}',
    'body.spb-on .profile_friend_links{display:none!important}',

    /* v1.19.0 等级框：与右栏 .spb-card 同一套语言（顶部高光线 + 双向氛围光 + 同款层叠投影） */
    'body.spb-on .profile_header_badgeinfo{position:relative;background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.13),transparent 58%),radial-gradient(120% 90% at 100% 100%,rgba(155,114,203,.10),transparent 60%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);padding:11px 12px 12px;box-shadow:inset 0 1px 0 var(--spb-spec),inset 0 -24px 34px -26px rgba(126,168,255,.22),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);backdrop-filter:var(--spb-blur)}',
    'body.spb-on .profile_header_badgeinfo::before{content:"";position:absolute;inset:0 0 auto 0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.22) 30%,rgba(255,255,255,.22) 70%,transparent);pointer-events:none}',
    // 等级行：等级徽标靠左、总 XP 靠右（Steam 原生是 40px 行高 + 13px 下边距，留白过大）
    'body.spb-on .profile_header_badgeinfo .persona_level{display:flex;align-items:center;gap:8px;min-height:28px;line-height:1.2;margin:0 0 10px;font-size:13px;color:#e3e8f0}',
    'body.spb-on .profile_header_badgeinfo .persona_level .friendPlayerLevel{flex:0 0 auto}',
    'body.spb-on .spb-lvl-total{margin-left:auto;font-size:11px;font-weight:600;color:var(--spb-dim);font-variant-numeric:tabular-nums;white-space:nowrap}',
    'body.spb-on .spb-lvl-total b{font-weight:800;color:var(--spb-txt)}',
    // 升级进度条：轨道 / 填充与展柜对比条（.spbsc-bar-*）同尺寸同配色；满级转鎏金
    'body.spb-on .spb-lvl-xp{margin:-2px 0 11px}',
    'body.spb-on .spb-lvl-xp-bar{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.055);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}',
    'body.spb-on .spb-lvl-xp-fill{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#5b89d6,#7aa6ff);box-shadow:0 0 10px rgba(91,137,214,.45);transition:width .5s var(--spb-ease)}',
    'body.spb-on .spb-lvl-xp-fill.spb-is-full{background:linear-gradient(90deg,#ffe07a,#ffd659);box-shadow:0 0 10px rgba(255,214,89,.45)}',
    // 读取中：整条 shimmer（复用既有 @keyframes spbSkel），不画假进度
    'body.spb-on .spb-lvl-xp.spb-is-loading .spb-lvl-xp-fill{width:100%;background:linear-gradient(90deg,rgba(255,255,255,.06) 25%,rgba(255,255,255,.14) 37%,rgba(255,255,255,.06) 63%);background-size:400% 100%;box-shadow:none;animation:spbSkel 1.4s ease infinite}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .spb-lvl-xp.spb-is-loading .spb-lvl-xp-fill{animation:none}}',
    'body.spb-on .spb-lvl-xp-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:6px;font-size:10.5px;color:var(--spb-mut)}',
    'body.spb-on .spb-lvl-xp-row b{margin-left:4px;font-size:12.5px;font-weight:800;color:var(--spb-txt);font-variant-numeric:tabular-nums}',
    'body.spb-on .spb-lvl-xp-need{font-variant-numeric:tabular-nums;white-space:nowrap}',
    // v1.20.0 未配置 API Key 时进度块整块隐藏：等级行下边距收回到与卡内其它块一致的 9px，避免少一块后留一段突兀空白
    'body.spb-on .profile_header_badgeinfo.spb-lvl-nobar .persona_level{margin-bottom:9px}',
    // 展示徽章块：对齐右栏信息格（.spb-id-cell）的底 / 边 / 圆角，徽章图加一圈细描边
    'body.spb-on .profile_header_badgeinfo .favorite_badge{display:flex;align-items:center;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:7px 9px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05);transition:border-color .18s var(--spb-ease),background .18s var(--spb-ease)}',
    'body.spb-on .profile_header_badgeinfo .favorite_badge:hover{border-color:rgba(91,137,214,.42);background:rgba(91,137,214,.10)}',
    'body.spb-on .profile_header_badgeinfo .favorite_badge img{border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 2px 6px rgba(0,0,0,.45)}',
    'body.spb-on .profile_header_badgeinfo .favorite_badge_description{padding-left:9px}',
    'body.spb-on .profile_header_badgeinfo .favorite_badge_description .name{font-size:12.5px;font-weight:600;color:#eef1f6}',
    'body.spb-on .profile_header_badgeinfo .favorite_badge_description .xp{margin-top:1px;font-size:10.5px;color:var(--spb-mut)}',
    'body.spb-on .profile_header_badgeinfo .profile_header_actions{margin-top:10px}',
    // 操作按钮：Steam 原生是黄底深字，压在深色玻璃卡上最不协调 → 统一成卡内次级按钮。
    //   ★ 必须 !important：原生按钮带渐变底图，非重要声明压不住。
    'body.spb-on .profile_header .profile_header_actions .btn_profile_action{background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:8px!important;color:#e3e8f0!important;text-shadow:none!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06);transition:background .18s var(--spb-ease),border-color .18s var(--spb-ease),color .18s var(--spb-ease)}',
    'body.spb-on .profile_header .profile_header_actions .btn_profile_action:hover{background:rgba(91,137,214,.18)!important;border-color:rgba(91,137,214,.45)!important;color:#e8f0ff!important}',

    'body.spb-on .spb-hd-lvl{margin-left:8px;min-width:0;height:20px;padding:0 8px;font-size:11.5px;border-radius:5px;vertical-align:middle;transform:translateY(-2px)}',
    'body.spb-on .spb-f-list{display:flex;flex-direction:column;gap:1px;max-height:560px;overflow-y:auto;padding:0 2px 14px 0;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.14) transparent;mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),rgba(0,0,0,.12) 100%);-webkit-mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),rgba(0,0,0,.12) 100%)}',
    'body.spb-on .spb-f-list::-webkit-scrollbar{width:4px}',
    'body.spb-on .spb-f-list::-webkit-scrollbar-thumb{background:rgba(255,255,255,.14);border-radius:99px}',
    'body.spb-on .spb-f-row{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 5px;border-radius:7px;text-decoration:none;transition:background .16s var(--spb-ease)}',
    'body.spb-on .spb-f-row:hover{background:rgba(91,137,214,.11)}',
    'body.spb-on .spb-f-av{position:relative;width:30px;height:30px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.05);display:block;box-shadow:0 0 0 1px rgba(255,255,255,.06)}',
    'body.spb-on .spb-f-av img{width:100%;height:100%;object-fit:cover;display:block}',
    'body.spb-on .spb-f-av::after{content:"";position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:50%;border:2px solid #14161b;background:#62626f}',
    'body.spb-on .spb-f-row.spb-is-ingame .spb-f-av::after{background:var(--spb-green);box-shadow:0 0 6px rgba(143,209,79,.55)}',
    'body.spb-on .spb-f-row.spb-is-online .spb-f-av::after{background:var(--spb-blue);box-shadow:0 0 6px rgba(87,203,222,.5)}',
    'body.spb-on .spb-f-main{min-width:0;display:flex;flex-direction:column;gap:0}',
    'body.spb-on .spb-f-name{font-size:12px;font-weight:600;line-height:1.32;color:#e6eaf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .spb-f-row.spb-is-ingame .spb-f-name{color:#c9e79a}',
    'body.spb-on .spb-f-sub{font-size:10px;line-height:1.3;color:var(--spb-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .spb-lvl{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:18px;padding:0 5px;border-radius:4px;font-size:10px;font-weight:800;font-variant-numeric:tabular-nums;color:#fff;letter-spacing:.02em;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 3px rgba(0,0,0,.3);background:#4d5563}',
    'body.spb-on .spb-lvl.t1{background:linear-gradient(160deg,#5f7fa4,#3f5d80)}',
    'body.spb-on .spb-lvl.t2{background:linear-gradient(160deg,#4f9d6a,#337049)}',
    'body.spb-on .spb-lvl.t3{background:linear-gradient(160deg,#a08a3c,#77642a)}',
    'body.spb-on .spb-lvl.t4{background:linear-gradient(160deg,#b4693a,#8a4a25)}',
    'body.spb-on .spb-lvl.t5{background:linear-gradient(160deg,#b54747,#8a2f2f)}',
    'body.spb-on .spb-lvl.t6{background:linear-gradient(160deg,#9a4fa8,#6f3578)}',
    'body.spb-on .spb-lvl.t7{background:linear-gradient(160deg,#5651b8,#3b3787)}',
    'body.spb-on .spb-lvl.t8{background:linear-gradient(160deg,#3f97a5,#2b6a75)}',
    'body.spb-on .spb-lvl.t9{background:linear-gradient(160deg,#d9b34a,#a5822a);color:#241a00}',
    'body.spb-on .spb-f-foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.07);font-size:10.5px;color:var(--spb-mut)}',
    'body.spb-on .spb-f-foot a{color:#8fb0f9;text-decoration:none}',
    'body.spb-on .spb-f-foot a:hover{text-decoration:underline}',
    'body.spb-on .spb-f-empty{padding:14px 6px;font-size:11px;line-height:1.6;color:var(--spb-mut)}',
    'body.spb-on .spb-f-meta{display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--spb-mut);letter-spacing:.02em}',
    'body.spb-on .spb-f-meta i{width:6px;height:6px;border-radius:50%;background:var(--spb-green);box-shadow:0 0 0 2px rgba(143,209,79,.16),0 0 8px rgba(143,209,79,.4);font-style:normal}',

    'body.spb-on .spb-rg-row{display:grid;grid-template-columns:86px minmax(0,1fr);gap:9px;align-items:center;padding:6px 5px;border-radius:8px;text-decoration:none;transition:background .16s var(--spb-ease)}',
    'body.spb-on .spb-rg-row:hover{background:rgba(91,137,214,.10)}',
    'body.spb-on .spb-rg-cap{width:86px;height:32px;border-radius:4px;overflow:hidden;background:rgba(255,255,255,.05);display:block;box-shadow:0 0 0 1px rgba(255,255,255,.06)}',
    'body.spb-on .spb-rg-cap img{width:100%;height:100%;object-fit:cover;display:block}',
    'body.spb-on .spb-rg-name{font-size:12px;font-weight:600;color:#e6eaf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}',
    'body.spb-on .spb-rg-meta{font-size:10px;color:var(--spb-mut);margin-top:2px;display:flex;gap:6px;flex-wrap:wrap;line-height:1.3}',
    'body.spb-on .spb-rg-bar{margin:6px 0 3px;height:3px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden}',
    'body.spb-on .spb-rg-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--spb-cobalt),var(--spb-iris))}',

    'body.spb-on .spb-toast{position:fixed;left:50%;bottom:42px;transform:translate(-50%,14px);padding:9px 16px;border-radius:999px;background:rgba(18,18,22,.96);border:1px solid rgba(91,137,214,.42);color:#e6eaf1;font-size:12px;font-weight:600;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 12px 32px rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .18s var(--spb-ease),transform .18s var(--spb-ease);z-index:99999;max-width:80vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spb-toast.spb-toast-on{opacity:1;transform:translate(-50%,0)}',

    'body.spb-on .profile_comment_area{background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.09),transparent 58%),linear-gradient(172deg,rgba(255,255,255,.03),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);box-shadow:inset 0 1px 0 var(--spb-spec),inset 0 -24px 34px -26px rgba(126,168,255,.22),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);margin-top:12px!important;margin-bottom:12px;padding:0}',
    'body.spb-on .profile_comment_area .commentthread_area{padding:0;background:none;border:0}',
    'body.spb-on .profile_comment_area .commentthread_header{display:block!important;padding:0!important;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.012));border-radius:9px 9px 0 0}',
    'body.spb-on .profile_comment_area .commentthread_header_and_count{display:flex;align-items:center;justify-content:space-between;gap:10px;width:auto!important;min-width:0;margin:0!important;padding:9px 12px;box-sizing:border-box}',
    'body.spb-on .profile_comment_area .commentthread_count{display:flex;align-items:center;gap:6px;min-width:0}',
'body.spb-on .profile_comment_area .commentthread_header_label{position:relative;padding-left:10px;font-size:13px;font-weight:700;letter-spacing:.05em;color:#f1f5fb}',
    'body.spb-on .profile_comment_area .commentthread_header_label::before{content:"";position:absolute;left:0;top:50%;width:3px;height:12px;margin-top:-6px;border-radius:2px;background:linear-gradient(180deg,#a9ccff,#5b89d6);box-shadow:0 0 6px rgba(91,137,214,.55)}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_ctn{display:inline-flex;align-items:center;gap:6px;padding:2px 6px;border-radius:6px;font-size:11px;color:#9fb0c4;cursor:pointer;transition:background .16s var(--spb-ease),color .16s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_ctn:hover{background:rgba(255,255,255,.06);color:#dce7f5}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_checkbox{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:4px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.24);transition:background .16s var(--spb-ease),border-color .16s var(--spb-ease),box-shadow .16s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_ctn.checked .commentthread_subscribe_checkbox{background:linear-gradient(160deg,#ffe0a0,#f0b429);border-color:rgba(255,224,160,.95);box-shadow:0 0 9px rgba(240,180,41,.42)}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_ctn.checked .commentthread_subscribe_check{filter:brightness(0) saturate(0) opacity(.82)}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_checkbox_ctn{display:flex;align-items:center;gap:4px}',
    'body.spb-on .profile_comment_area .commentthread_subscribe_hint{display:inline-block;line-height:1;font-size:9.5px;color:#6f7c8c}',
    'body.spb-on .profile_comment_area .commentthread_paging{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;width:auto!important;margin:0!important;box-sizing:border-box;padding:7px 12px;background:rgba(0,0,0,.16);border-bottom:1px solid rgba(255,255,255,.05)}',
    'body.spb-on .profile_comment_area .commentthread_allcommentslink{font-size:11.5px;color:#8fb0f9;text-decoration:none;transition:color .16s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_allcommentslink:hover{color:#c3d8fb;text-decoration:underline}',
    'body.spb-on .profile_comment_area .commentthread_pagelinks{display:inline-flex;align-items:center;gap:2px}',
    'body.spb-on .profile_comment_area .commentthread_pagelink{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;font-size:11px;color:#9aa8ba;cursor:pointer;transition:background .15s var(--spb-ease),color .15s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_pagelink:hover{background:rgba(255,255,255,.09);color:#e6eefb}',
    'body.spb-on .profile_comment_area .commentthread_pagelink.active{background:linear-gradient(180deg,#5b89d6,#3f68ac);color:#fff;font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.25)}',
    'body.spb-on .profile_comment_area .commentthread_paging .pagebtn{display:inline-flex;align-items:center;justify-content:center;width:20px;min-width:20px;height:20px;padding:0!important;box-sizing:border-box;border-radius:5px;font-size:11px;color:#9aa8ba;text-decoration:none;transition:background .15s var(--spb-ease),color .15s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_paging .pagebtn:hover:not(.disabled){background:rgba(91,137,214,.24);color:#fff}',
    'body.spb-on .profile_comment_area .commentthread_paging .pagebtn.disabled{opacity:.3;cursor:default}',
    'body.spb-on .profile_comment_area .commentthread_entry{display:grid!important;grid-template-columns:34px minmax(0,1fr);align-items:start;gap:8px 9px;padding:11px 12px;border-bottom:1px solid rgba(255,255,255,.06)}',
    'body.spb-on .profile_comment_area .commentthread_user_avatar{grid-column:1;width:34px!important;height:34px!important}',
    'body.spb-on .profile_comment_area .commentthread_user_avatar .profile_avatar_frame{width:34px;height:34px;border-radius:7px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.12)}',
    'body.spb-on .profile_comment_area .commentthread_user_avatar img{width:34px;height:34px;object-fit:cover;border-radius:7px;display:block}',
    'body.spb-on .profile_comment_area .commentthread_entry_quotebox{grid-column:2;grid-row:1;min-width:0;width:auto!important;padding:0!important;margin:0!important}',
    'body.spb-on .profile_comment_area .commentthread_textarea{display:block;box-sizing:border-box;width:100%!important;min-height:34px!important;max-height:200px;padding:8px 11px;border-radius:8px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.13);color:#e8eef6;font-size:12.5px;line-height:1.55;font-family:inherit;outline:none;resize:vertical;transition:border-color .16s var(--spb-ease),background .16s var(--spb-ease),box-shadow .16s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_textarea::placeholder{color:#7c8899}',
    'body.spb-on .profile_comment_area .commentthread_textarea:focus{background:rgba(91,137,214,.1);border-color:rgba(122,166,255,.6);box-shadow:0 0 0 3px rgba(91,137,214,.16)}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink{grid-column:2;grid-row:2;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:2px}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_grey_black{display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#c8d4e4;font-size:11px;text-decoration:none;transition:background .16s var(--spb-ease),border-color .16s var(--spb-ease),color .16s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_grey_black:hover{background:rgba(91,137,214,.2);border-color:rgba(91,137,214,.46);color:#eaf2ff}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_green_white_innerfade{display:inline-flex;align-items:center;height:24px;padding:0 12px;border-radius:6px;background:linear-gradient(180deg,#6c9bea,#3f68ac)!important;border:1px solid rgba(160,198,255,.55)!important;color:#fff!important;font-size:11.5px;font-weight:600;text-decoration:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 1px 3px rgba(0,0,0,.35);transition:filter .16s var(--spb-ease),transform .12s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_green_white_innerfade > span{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;height:auto!important;line-height:1.2!important;color:#fff!important;font-size:11.5px!important;font-weight:600!important;text-shadow:0 1px 2px rgba(0,0,0,.45)!important}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_green_white_innerfade:hover{filter:brightness(1.12)}',
    'body.spb-on .profile_comment_area .commentthread_entry_submitlink .btn_green_white_innerfade:active{transform:translateY(1px)}',
    'body.spb-on .profile_comment_area .commentthread_entry_error{grid-column:2;grid-row:3;font-size:11px;color:#ff9b8f}',
    'body.spb-on .profile_comment_area .commentthread_paging:last-child{border-bottom:0;border-radius:0 0 9px 9px}',
    'body.spb-on .profile_comment_area .commentthread_comment_container{background:none;border:0;padding:0}',
    'body.spb-on .profile_comment_area .commentthread_comment{position:relative;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.055);transition:background .15s var(--spb-ease)}',
    'body.spb-on .profile_comment_area .commentthread_comment:last-child{border-bottom:0}',
    'body.spb-on .profile_comment_area .commentthread_comment:hover{background:rgba(91,137,214,.06)}',
    'body.spb-on .profile_comment_area .commentthread_comment_avatar{width:34px!important;height:34px!important;flex:0 0 auto}',
    'body.spb-on .profile_comment_area .commentthread_comment_avatar .profile_avatar_frame{width:34px;height:34px;border-radius:7px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.12)}',
    'body.spb-on .profile_comment_area .commentthread_comment_avatar img{width:34px;height:34px;object-fit:cover;border-radius:7px;display:block}',
    'body.spb-on .profile_comment_area .commentthread_comment_author{display:flex;align-items:flex-start;gap:10px;margin-bottom:2px}',
    'body.spb-on .profile_comment_area .author_name_group{display:flex;flex-direction:column;gap:1px;min-width:0;padding-top:1px}',
    'body.spb-on .profile_comment_area .author_name_group .commentthread_author_link{font-size:12.5px;font-weight:600;line-height:1.35;color:#e8eefb;text-decoration:none}',
    'body.spb-on .profile_comment_area .author_name_group .commentthread_author_link:hover{color:#a9c8ff;text-decoration:underline}',
    'body.spb-on .profile_comment_area .commentthread_comment_timestamp{font-size:10.5px;line-height:1.4;color:#7f8b9a}',
    'body.spb-on .profile_comment_area .commentthread_comment_text{padding-left:44px;font-size:12.5px;line-height:1.72;color:#d7e0ec;word-break:break-word}',
    'body.spb-on .profile_comment_area .commentthread_comment_text a{color:#9dc0ff;text-decoration:none}',
    'body.spb-on .profile_comment_area .commentthread_comment_text a:hover{text-decoration:underline}',
    'body.spb-on .profile_comment_area .commentthread_comment_text img{max-width:100%;border-radius:6px}',
    'body.spb-on .profile_comment_area .comment_footer_ctn{padding-left:44px;font-size:11px;color:#7f8b9a}',
    'body.spb-on .profile_comment_area .comment_footer_ctn a{color:#8fa0b4;text-decoration:none}',
    'body.spb-on .profile_comment_area .comment_footer_ctn a:hover{color:#c3d8fb}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .spb-card,body.spb-on .spb-f-row,body.spb-on .spb-rg-row,body.spb-on .spb-chip{transition:none!important}}',
    '@media (max-width:900px){body.spb-on .spb-card{margin-bottom:8px}body.spb-on .spb-f-list{max-height:360px}}'
  ].join('\n');

  function injectCSS() {
    const style = document.createElement('style');
    style.id = 'spb-style';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ----------------------------- 构建 UI ----------------------------- */

  function buildIdCard(profile) {
    const forms = steamIdForms(profile.steamid);
    const card = el('section', 'spb-card spb-id');

    const hd = el('div', 'spb-card-hd');
    hd.appendChild(el('div', 'spb-eyebrow', 'Steam ID'));
    const copyBtn = el('button', 'spb-chip');
    copyBtn.type = 'button';
    copyBtn.appendChild(svgIcon(ICONS.review, 11));
    copyBtn.appendChild(document.createTextNode('复制'));
    copyBtn.addEventListener('click', function () { copy(forms.id64, '已复制 SteamID'); });
    hd.appendChild(copyBtn);
    card.appendChild(hd);

    const main = el('div', 'spb-id-main');
    main.appendChild(el('code', null, forms.id64));
    card.appendChild(main);

    const grid = el('div', 'spb-id-grid');
    const cells = [
      ['账户 ID', forms.accountId || '—'],
      ['32 位', forms.id32 || '—']
    ];
    cells.forEach(function (row) {
      const cell = el('div', 'spb-id-cell');
      cell.appendChild(el('span', null, row[0]));
      cell.appendChild(el('code', null, row[1]));
      grid.appendChild(cell);
    });
    card.appendChild(grid);

    const actions = el('div', 'spb-id-actions');
    const vanity = (location.pathname.match(/^\/id\/([^/]+)/) || [])[1];
    if (vanity) {
      const c = el('span', 'spb-chip', vanity);
      c.title = '个性 URL';
      actions.appendChild(c);
    }
    const db = el('a', 'spb-chip', 'SteamDB');
    db.href = 'https://steamdb.info/calculator/' + forms.id64 + '/';
    db.target = '_blank';
    db.rel = 'noopener noreferrer';
    actions.appendChild(db);
    const link = el('button', 'spb-chip');
    link.type = 'button';
    link.textContent = '复制主页链接';
    link.addEventListener('click', function () { copy(profile.url || location.href, '已复制主页链接'); });
    actions.appendChild(link);
    card.appendChild(actions);
    return card;
  }

  function buildRecentCard(games) {
    if (!games.length) return null;
    const card = el('section', 'spb-card spb-recent');
    const hd = el('div', 'spb-card-hd');
    const title = el('div', 'spb-card-title');
    title.appendChild(document.createTextNode('最近游玩'));
    title.appendChild(el('b', null, String(games.length)));
    hd.appendChild(title);
    hd.appendChild(el('span', 'spb-eyebrow', 'Recent'));
    card.appendChild(hd);

    games.slice(0, 4).forEach(function (g) {
      const row = el('a', 'spb-rg-row');
      row.href = g.href || '#';
      const cap = el('span', 'spb-rg-cap');
      if (g.capsule) {
        const img = el('img');
        img.src = g.capsule;
        img.alt = '';
        img.loading = 'lazy';
        cap.appendChild(img);
      }
      row.appendChild(cap);

      const main = el('span');
      main.appendChild(el('span', 'spb-rg-name', g.name || '未知游戏'));
      const meta = el('span', 'spb-rg-meta');
      if (g.hours) meta.appendChild(el('span', null, '共 ' + g.hours + ' 小时'));
      if (g.last) meta.appendChild(el('span', null, '最后运行 ' + g.last));
      main.appendChild(meta);

      if (g.achTotal > 0) {
        const pct = Math.max(0, Math.min(100, Math.round(g.achDone / g.achTotal * 100)));
        const bar = el('span', 'spb-rg-bar');
        const fill = el('i');
        fill.style.width = pct + '%';
        bar.appendChild(fill);
        main.appendChild(bar);
        main.appendChild(el('span', 'spb-rg-meta', '成就 ' + g.achDone + '/' + g.achTotal + ' · ' + pct + '%'));
      }
      row.appendChild(main);
      card.appendChild(row);
    });
    return card;
  }

  function levelBadge(level) {
    const b = el('span', 'spb-lvl t' + levelTier(level), String(level));
    b.title = 'Steam 等级 ' + level;
    return b;
  }

  function friendRow(f) {
    const row = el('a', 'spb-f-row');
    row.href = f.href || '#';
    row.dataset.mp = f.miniprofile;
    if (f.state === 'ingame') row.classList.add('spb-is-ingame');
    else if (f.state === 'online') row.classList.add('spb-is-online');

    const av = el('span', 'spb-f-av');
    if (f.avatar) {
      const img = el('img');
      img.src = f.avatar;
      img.alt = '';
      img.loading = 'lazy';
      av.appendChild(img);
    }
    row.appendChild(av);

    const main = el('span', 'spb-f-main');
    main.appendChild(el('span', 'spb-f-name', f.name));
    let sub = '离线';
    if (f.state === 'ingame') sub = f.game ? '正在游玩 ' + f.game : '游戏中';
    else if (f.state === 'online') sub = '在线';
    else if (f.lastSeenMinutes != null) sub = '上次在线 ' + formatLastSeen(f.lastSeenMinutes);
    const subEl = el('span', 'spb-f-sub', sub);
    subEl.title = sub;
    main.appendChild(subEl);
    row.appendChild(main);

    const lv = state.levels[f.miniprofile];
    if (lv) row.appendChild(levelBadge(lv));
    else {
      const ph = el('span', 'spb-lvl', '·');
      ph.style.opacity = '.35';
      row.appendChild(ph);
    }
    return row;
  }

  function buildFriendsCard(profile) {
    const card = el('section', 'spb-card spb-friends');
    const hd = el('div', 'spb-card-hd');
    const title = el('div', 'spb-card-title');
    title.appendChild(document.createTextNode('好友 Top'));
    const countEl = el('b', null, '20');
    title.appendChild(countEl);
    hd.appendChild(title);
    const meta = el('span', 'spb-f-meta');
    hd.appendChild(meta);
    card.appendChild(hd);

    const list = el('div', 'spb-f-list');
    list.appendChild(el('div', 'spb-f-empty', '正在读取好友列表…'));
    card.appendChild(list);

    const foot = el('div', 'spb-f-foot');
    foot.appendChild(el('span', null, '在线优先 · 等级排序'));
    const all = el('a', null, '全部好友');
    all.href = (profile.url || '/') + 'friends/';
    foot.appendChild(all);
    card.appendChild(foot);

    card._meta = meta;
    card._list = list;
    card._count = countEl;
    return card;
  }

  function renderFriends(card, friends, levels) {
    const meta = card._meta;
    const list = card._list;
    meta.textContent = '';
    list.textContent = '';

    if (!friends.length) {
      const why = card._emptyReason ? '（' + card._emptyReason + '）' : '';
      list.appendChild(el('div', 'spb-f-empty', '未能读取好友列表' + why + '。可能未登录、好友列表设为私密，或 Steam 暂时限流。'));
      card._count.textContent = '0';
      return;
    }

    const online = friends.filter(function (f) { return f.state !== 'offline'; }).length;
    const ingame = friends.filter(function (f) { return f.state === 'ingame'; }).length;
    if (online > 0) {
      const dot = el('i');
      meta.appendChild(dot);
    }
    meta.appendChild(document.createTextNode(online + ' 在线' + (ingame ? ' · ' + ingame + ' 游戏中' : '')));

    card._count.textContent = String(friends.length);
    rankFriends(friends, levels, FRIEND_LIMIT).forEach(function (f) {
      list.appendChild(friendRow(f));
    });
  }

  async function hydrateLevels(card, friends) {
    const shown = rankFriends(friends, state.levels, FRIEND_LIMIT);
    const todo = shown.filter(function (f) { return f.miniprofile && !state.levels[f.miniprofile]; }).slice(0, 12);
    for (let i = 0; i < todo.length; i++) {
      if (state.levelStop) return;
      const f = todo[i];
      try {
        const res = await reqText('/miniprofile/' + f.miniprofile, { channel: 'mini', timeout: 6000 });
        if (res.status === 429 || res.breaker) { state.levelStop = true; return; }
        if (!res.ok) continue;
        const html = res.text;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const numEl = doc.querySelector('.friendPlayerLevelNum');
        const lv = numEl ? parseInt(numEl.textContent, 10) : 0;
        if (lv > 0) {
          state.levels[f.miniprofile] = lv;
          const row = card._list.querySelector('[data-mp="' + f.miniprofile + '"]');
          if (row) {
            const old = row.querySelector('.spb-lvl');
            if (old) old.remove();
            row.appendChild(levelBadge(lv));
          }
        }
      } catch (e) {
        /* 单个失败忽略 */
      }
      await sleep(220);
    }
    if (!state.levelStop) writeLevelCache(state.levels);
  }

  function fetchWithTimeout(url, ms) {
    if (typeof AbortController !== 'function') return fetch(url, { credentials: 'same-origin' });
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, { credentials: 'same-origin', signal: ctrl.signal }).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  async function fetchFriendsHTML(profile, attempts) {
    const target = profile.steamid || '';
    const res = await reqText('/profiles/' + target + '/friends/?ajax=1', {
      channel: 'html',
      timeout: 8000,
      retries: Math.max(0, (attempts || 3) - 1),
      retryGap: 700
    });
    if (res.ok) return { html: res.text, err: '' };
    return { html: '', err: res.err || ('HTTP ' + res.status) };
  }

  async function loadFriends(card, profile) {
    const res = await fetchFriendsHTML(profile, 3);
    let friends = [];
    if (res.html) {
      const doc = new DOMParser().parseFromString(res.html, 'text/html');
      friends = parseFriendBlocks(doc);
    }
    // API 只能拿自己的好友；用来补 HTML 抓取失败的情况（含在线状态与头像）
    if (!friends.length && readApiKey() && profile.steamid === resolveSelfSteamId()) {
      try { friends = await apiFriendList(profile.steamid); } catch (e) { /* 保持空 */ }
    }
    if (!friends.length) {
      card._emptyReason = res.err || '好友列表为空或不可见';
      renderFriends(card, [], state.levels);
      return;
    }
    state.friendRaw = friends;
    renderFriends(card, friends, state.levels);
    if (friends.some(function (f) { return f.miniprofile; })) hydrateLevels(card, friends);
  }

  /* 「我的好友」：别人主页上的好友卡是页主的好友，不能拿来当对比选人列表 */
  async function ensureMyFriends() {
    const self = resolveSelfSteamId();
    if (!self) return [];
    if (state.myFriends) return state.myFriends;
    if (state.myFriendsLoading) return [];
    state.myFriendsLoading = true;
    try {
      if (readApiKey()) {
        try {
          const viaApi = await apiFriendList(self);
          if (viaApi.length) { state.myFriends = viaApi; return viaApi; }
        } catch (e) { /* 回落 HTML */ }
      }
      const res = await fetchFriendsHTML({ steamid: self }, 2);
      if (res.html) {
        const doc = new DOMParser().parseFromString(res.html, 'text/html');
        const list = parseFriendBlocks(doc);
        if (list.length) state.myFriends = list;
      }
    } catch (e) {
      /* 保持空，选人面板会提示直接粘贴 ID */
    }
    state.myFriendsLoading = false;
    return state.myFriends || [];
  }

  function seedLevelsFromPage() {
    qa('.profile_topfriends .friendBlock[data-miniprofile]').forEach(function (b) {
      const lvEl = b.querySelector('.friendPlayerLevelNum');
      const mp = b.getAttribute('data-miniprofile');
      const lv = lvEl ? parseInt(lvEl.textContent, 10) : 0;
      if (mp && lv > 0) state.levels[mp] = lv;
    });
  }

  function decorateCounts() {
    qa('.profile_item_links .profile_count_link').forEach(function (item) {
      const link = item.querySelector('a');
      if (!link || item.querySelector('.spb-ico')) return;
      const icon = el('span', 'spb-ico');
      icon.appendChild(svgIcon(ICONS[iconFor(link.getAttribute('href') || '')], 14));
      const total = item.querySelector('.profile_count_link_total');
      if (total) total.textContent = parseCountText(total.textContent);
      link.insertBefore(icon, link.firstChild);
    });
  }

  function decorateStatus() {
    const box = q('.responsive_status_info .profile_in_game');
    if (!box) return;
    if (/\bin-game\b/.test(box.className)) box.classList.add('spb-ingame');
    else if (/\bonline\b/.test(box.className)) box.classList.add('spb-online');
    else box.classList.add('spb-offline');
  }

  function decorateHeader(profile) {
    const anchor = q('.profile_header_centered_persona .header_location');
    if (anchor && !q('.spb-hd-id')) {
      const chip = el('div', 'spb-hd-id');
      chip.title = '点击复制 SteamID64';
      chip.appendChild(el('em', null, 'SteamID'));
      chip.appendChild(el('code', null, steamIdForms(profile.steamid).id64));
      chip.addEventListener('click', function () { copy(steamIdForms(profile.steamid).id64, '已复制 SteamID'); });
      anchor.insertAdjacentElement('afterend', chip);
    }
    /* 等级胶囊：贴在昵称旁。等级数字从右侧等级卡文案解析，零新增请求 */
    const nameEl = q('.profile_header_centered_persona .actual_persona_name');
    const lvlText = q('.profile_header_badgeinfo .persona_level');
    const lv = lvlText ? parseHeaderLevel(lvlText.textContent) : null;
    if (nameEl && lv && !q('.spb-hd-lvl')) {
      const chip = levelBadge(lv);
      chip.classList.add('spb-hd-lvl');
      nameEl.insertAdjacentElement('afterend', chip);
    }
  }

  /* ------------------------------------------------------------------ *
   * 自定义游戏展柜（嵌入官方展柜之间）
   * ------------------------------------------------------------------ */

  const SHOWCASE_KEY = 'spb_showcase_v1';
  const LIB_KEY_PREFIX = 'spb_lib_v3_';
  const LIB_TTL = 12 * 3600 * 1000;
  const LIB_KEEP = 6;
  const SHOWCASE_COUNTS = [12, 15, 18, 21];
  const SHELF_PER_ROW = 16;
  const COMPARE_TOP = 8;
  const COMPARE_MIN_DIFF = 60;

  /* 徽章展柜（v1.9.0）：公开徽章页 + 本地缓存，请求走 REQ 层 */
  const BADGE_CFG_KEY = 'spb_badge_cfg_v1';
  const BADGE_CACHE_PREFIX = 'spb_badges_v1_';
  const BADGE_TTL = 12 * 3600 * 1000;
  const BADGE_KEEP = 6;
  const BADGE_PAGES_MAX = 3;
  const BADGE_PAGE_HARD_MAX = 8;
  const BADGE_PAGE_GAP = 1200;
  const BADGE_COUNTS = [12, 18, 24, 36];
  const BADGE_SORTS = [
    { value: 'xp', label: 'XP 高→低' },
    { value: 'recent', label: '最近获得' },
    { value: 'name', label: '名称 A-Z' }
  ];
  const BADGE_VIEWS = [
    { value: 'shelf', label: '木架' },
    { value: 'case', label: '格柜' }
  ];

  /* 增强版徽章图标（v1.15.0）：资产在自建服务 /gamevault/badge-icons/，
     客户端用 <img> 按需探测 + 浏览器缓存（CSP 挡住 fetch，不能用 IndexedDB 存 blob）。
     两个开关默认都关 —— 关闭态零请求。只覆盖社区徽章；
     游戏卡牌徽章（kind==='game'）按 appid 派生，资产量无解，不参与。 */
  const BADGE_ICON_BASE = 'https://hub.leansoftx.com/gamevault/badge-icons/';
  const BADGE_ICON_MISS_KEY = 'spb_badge_icon_miss_v1';
  const BADGE_ICON_MISS_TTL = 24 * 3600 * 1000;
  const BADGE_ICON_MISS_KEEP = 300;
  const BADGE_ICON_PAR = 6;
  /** 尺寸后缀白名单：只剥这些，避免把 `_2` 这类变体编号误当尺寸 */
  const BADGE_ICON_SIZES = [54, 64, 80, 96, 128, 160, 184];

  /* 成就展柜（v1.10.0）
   * 数据源分两档：
   *   有 API Key → 通道 B（GetGameAchievements，免 Key，定义+中文名+图标+全球完成率）
   *                + 通道 D（GetPlayerAchievements，几 KB/款）= 轻量精确档
   *   无 API Key → 同源 SSR 成就页（/profiles/<id>/achievements/<appid>）
   *                一次给全三项，但 **0.2~2.3MB/款** = 重量降级档，必须限量 + 渐进采集
   * 范围：**手动挑选游戏**（最多 ACH_MAX_APPS 款），不做全库扫描。
   */
  const ACH_CFG_KEY = 'spb_ach_cfg_v1';
  const ACH_DEF_CACHE_PREFIX = 'spb_achdef_v1_';
  const ACH_CACHE_PREFIX = 'spb_ach_v1_';
  const ACH_DEF_TTL = 7 * 24 * 3600 * 1000;   // 通道 B 定义：按游戏共享，7 天
  const ACH_TTL = 12 * 3600 * 1000;           // 个人成就行：12 小时
  const ACH_KEEP = 40;
  const ACH_DEF_KEEP = 60;
  const ACH_MAX_APPS = 12;                    // 手动挑选上限
  const ACH_SSR_GAP = 1500;                   // SSR 整页间隔（页面大，别更密）
  const ACH_SSR_TIMEOUT = 20000;
  const ACH_PAGE_SIZE = 15;                 // 卡册每页固定 15 张（分组块不跨页）
  const ACH_COUNTS = [15, 30, 45, 60];       // 展示数量必须是 15 的倍数（页数 = count / 15）
  const ACH_SORTS = [
    { value: 'rare', label: '最稀有' },
    { value: 'recent', label: '最近获得' },
    { value: 'tier', label: '按稀有度分档' },
    { value: 'game', label: '按游戏' }
  ];
  const ACH_VIEWS = [
    { value: 'album', label: '卡册' },
    { value: 'gems', label: '宝石墙' }
  ];

  const SHOWCASE_CSS = [
    /* 官方展柜面积大、数量多，模糊半径压低一档以省合成开销 */
    'body.spb-on .profile_content_inner .profile_customization{backdrop-filter:blur(18px) saturate(1.25);-webkit-backdrop-filter:blur(18px) saturate(1.25)}',
    'body.spb-on .spbsc{backdrop-filter:var(--spb-blur);-webkit-backdrop-filter:var(--spb-blur)}',
    'body.spb-on .profile_content_inner .profile_customization{position:relative;background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.10),transparent 58%),radial-gradient(120% 90% at 100% 100%,rgba(155,114,203,.07),transparent 60%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);box-shadow:inset 0 1px 0 var(--spb-spec),inset 0 -24px 34px -26px rgba(126,168,255,.22),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);transition:border-color .18s var(--spb-ease),box-shadow .18s var(--spb-ease)}',
    'body.spb-on .profile_content_inner .profile_customization:hover{border-color:rgba(255,255,255,.14);box-shadow:inset 0 1px 0 var(--spb-spec),0 3px 6px rgba(0,0,0,.38),0 16px 30px -14px rgba(0,0,0,.68)}',
    'body.spb-on .profile_content_inner .profile_customization .profile_customization_header{border-radius:var(--spb-radius,14px) var(--spb-radius,14px) 0 0!important}',
    'body.spb-on .profile_content_inner .profile_customization .profile_customization_block{border-radius:0 0 var(--spb-radius,14px) var(--spb-radius,14px)}',
    /* 官方物品 / 交易展柜槽位优化（v1.21.0）：
       ★ 真实 DOM（2026-12-19 sctl 实测 /id/Healer007）：
         物品展柜 .item_showcase .showcase_slot.item_showcase_item —— 稀有度边框色是行内样式
           （border-color:#258ED4 / #B0B0B0 / transparent…，逐物品不同）；
         交易展柜 .trade_showcase .showcase_slot.tradable_item —— 行内 border-color + background-color
           （稀有度染色底，如 #4b69ff + #2d3042）。页面里两种展柜都只渲染有物品的槽位，无空槽。
       行内样式只能 !important 压掉；★ 保留 border-width 只把颜色改透明：槽位是 content-box 96px
       + float 排布，border:0 会让外框缩 2px、整网格错位。透明边框 = 视觉移除且几何不变。
       统一垫一层极淡深色底 + 圆角裁切：贴纸 / 表情等透明底物品图不再直接漂在玻璃上，
       交易展柜的稀有度染色底也一并收齐；hover 提亮微浮，与封面墙交互同语言。 */
    'body.spb-on .item_showcase .showcase_slot,body.spb-on .trade_showcase .showcase_slot{border-color:transparent!important;background-color:rgba(255,255,255,.045)!important;border-radius:8px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 2px 6px rgba(0,0,0,.32);transition:background-color .16s var(--spb-ease),box-shadow .16s var(--spb-ease),transform .16s var(--spb-ease)}',
    'body.spb-on .item_showcase .showcase_slot:hover,body.spb-on .trade_showcase .showcase_slot:hover{background-color:rgba(255,255,255,.09)!important;transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 6px 14px rgba(0,0,0,.45)}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .item_showcase .showcase_slot,body.spb-on .trade_showcase .showcase_slot{transition:none}body.spb-on .item_showcase .showcase_slot:hover,body.spb-on .trade_showcase .showcase_slot:hover{transform:none}}',
    'body.spb-on .spbsc{position:relative;margin:0 0 12px;background-color:var(--spb-glass);background-image:var(--spb-grain),radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.10),transparent 58%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);border:1px solid var(--spb-line);border-radius:var(--spb-radius,14px);box-shadow:inset 0 1px 0 var(--spb-spec),inset 0 -24px 34px -26px rgba(126,168,255,.22),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);padding:0}',
    'body.spb-on .spbsc .spbsc-hd{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;padding:5px 10px!important;min-height:40px;height:auto!important;min-width:0;border:0;border-radius:var(--spb-radius,14px) var(--spb-radius,14px) 0 0;font-size:16px;font-weight:200;letter-spacing:normal;line-height:1.3;color:#fff;background:linear-gradient(90deg,rgba(33,78,76,.85),rgba(70,53,31,.85));backdrop-filter:var(--spb-blur);-webkit-backdrop-filter:var(--spb-blur);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);box-sizing:border-box}',
    'body.spb-on .spbsc .spbsc-title{font:inherit;color:inherit;letter-spacing:inherit;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
    'body.spb-on .spbsc .spbsc-sub{display:none}',
    'body.spb-on .spbsc .spbsc-tools{margin-left:auto;display:flex;align-items:center;gap:2px;flex:0 0 auto;padding:2px;border-radius:9px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.26);box-shadow:inset 0 1px 0 rgba(255,255,255,.30),0 2px 8px rgba(0,0,0,.30);backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);opacity:.94;transition:opacity .18s var(--spb-ease)}',
    'body.spb-on .spbsc:hover .spbsc-tools,body.spb-on .spbsc:focus-within .spbsc-tools{opacity:1}',
    'body.spb-on .spbsc .spbsc-tool{appearance:none;display:inline-flex;align-items:center;justify-content:center;height:22px;min-width:22px;padding:0 9px;border:0;border-radius:7px;background:none;color:rgba(255,255,255,.9);font-size:11.5px;font-weight:600;line-height:1;letter-spacing:.02em;font-family:inherit;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.55);transition:background .16s var(--spb-ease),color .16s var(--spb-ease),box-shadow .16s var(--spb-ease),transform .12s var(--spb-ease)}',
    'body.spb-on .spbsc .spbsc-tool:hover{background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.1));color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 3px rgba(0,0,0,.32)}',
    'body.spb-on .spbsc .spbsc-tool:active{transform:translateY(1px);box-shadow:inset 0 1px 3px rgba(0,0,0,.4)}',
    'body.spb-on .spbsc .spbsc-tool.is-on{background:linear-gradient(180deg,#ffffff,#dce6f7);color:#1b2130;text-shadow:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 4px rgba(0,0,0,.35),0 0 10px rgba(214,230,255,.28)}',
    'body.spb-on .spbsc .spbsc-tool.is-on:hover{background:linear-gradient(180deg,#ffffff,#eaf1ff);color:#141a26}',
    'body.spb-on .spbsc .spbsc-tool.spbsc-up,body.spb-on .spbsc .spbsc-tool.spbsc-down{padding:0;font-size:13px;opacity:.92}',
    'body.spb-on .spbsc .spbsc-tool.spbsc-up{margin-left:3px;border-left:1px solid rgba(255,255,255,.16)}',
    'body.spb-on .spbsc .spbsc-tool.spbsc-x{padding:0;font-size:14px;opacity:.9;margin-left:3px;border-left:1px solid rgba(255,255,255,.16)}',
    'body.spb-on .spbsc .spbsc-tool.spbsc-x:hover{background:linear-gradient(180deg,rgba(255,96,96,.92),rgba(198,42,42,.86));color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 1px 4px rgba(0,0,0,.35)}',
    'body.spb-on .spbsc .spbsc-body{position:relative;background:none;border:0;padding:16px 10px 12px!important;min-height:120px}',
    'body.spb-on .spbsc.spbsc-off .spbsc-body{display:none}',
    'body.spb-on .spbsc .spbsc-empty{display:flex;align-items:center;justify-content:center;gap:10px;min-height:96px;font-size:12px;color:#9aa6b5}',
    'body.spb-on .spbsc .spbsc-empty button{margin-left:6px}',

    /* 封面墙 */
    'body.spb-on .spbsc-wall{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
    'body.spb-on .spbsc-cover{position:relative;display:block;padding:0;border:0;background:#141821;border-radius:8px;overflow:hidden;cursor:pointer;aspect-ratio:460/215;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 6px 16px rgba(0,0,0,.4);transition:transform .18s,box-shadow .18s}',
    /* v1.22.0 指针跟随 3D 侧倾（对齐 GameVault gv-card hover）：--spb-tilt-x/y 由 mousemove 写，
       上限 5°；发丝描边悬停提亮一档，投影加深做「抬起来」的手感 */
    'body.spb-on .spbsc-cover:hover{transform:perspective(900px) rotateX(var(--spb-tilt-x,0deg)) rotateY(var(--spb-tilt-y,0deg)) translateY(-4px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 18px 34px rgba(0,0,0,.62)}',
    'body.spb-on .spbsc-cover img{width:100%;height:100%;object-fit:cover;display:block;background:#141821}',
    'body.spb-on .spbsc-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(3,5,8,.5) 62%,rgba(3,5,8,.94));pointer-events:none}',
    'body.spb-on .spbsc-cover-ov{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:16px 8px 7px;display:flex;flex-direction:column;gap:1px;text-align:left;background:linear-gradient(180deg,rgba(3,5,8,0),rgba(3,5,8,.72) 45%,rgba(3,5,8,.92))}',
    'body.spb-on .spbsc-cover-ov b{font-size:11px;font-weight:600;line-height:1.3;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.6);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    'body.spb-on .spbsc-cover-ov i{font-style:normal;font-size:10px;color:#ffcf6b;letter-spacing:.02em;text-shadow:0 1px 3px rgba(0,0,0,.9)}',
    'body.spb-on .spbsc-ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:700;color:rgba(255,255,255,.16);background:linear-gradient(150deg,#1d2733,#0d1219);letter-spacing:.02em}',
    'body.spb-on .spbsc-spine .spbsc-ph{font-size:18px}',
    'body.spb-on .spbsc-cover .spbsc-rank{position:absolute;top:6px;left:6px;z-index:1;font-size:9.5px;letter-spacing:.06em;color:#0b0d11;background:linear-gradient(135deg,#f0b429,#ff9f45);border-radius:4px;padding:2px 5px;font-weight:600}',

    /* 书架（立体感对齐 GameVault 盒脊：更实的投影 + 悬停浮起 + 圆柱明暗遮罩 + 标题带 + 底部色标） */
    'body.spb-on .spbsc-shelf{padding:2px 2px 6px}',
    'body.spb-on .spbsc-rowwrap{margin-bottom:14px}',
    /* v1.22.0 放行 overflow：镜面倒影 / 暖光斑要 spill 到木板面上（row 裁掉就看不见倒影）；
       盒脊不再整体上抬（改绕底边侧身），不会纵向窜出 row */
    'body.spb-on .spbsc-row{display:flex;align-items:flex-end;gap:3px;height:168px;padding:0 6px;overflow:visible}',
    /* slot/case 两层（对齐 GameVault gv-shelf-slot/case）：尺寸 + 倒影 + 光斑落 slot，
       裁切只留给盒脊（overflow:hidden 会裁掉倒影）；悬停抬 slot 层级盖过邻盒 */
    'body.spb-on .spbsc-slot{position:relative;flex:1 1 0;min-width:18px;max-width:38px;height:158px}',
    'body.spb-on .spbsc-slot:hover,body.spb-on .spbsc-slot:focus-within{z-index:6}',
    /* ★ isolation:isolate（2026-12-12 修「设置浮窗被书架盖住」）：书脊平时没有 transform，
       自身不建层叠上下文 → ::after(z:1) / ::before(z:2) / 标题(z:3) / 色标(z:4) 全都泄漏到 .spbsc
       的层叠上下文里，和标题栏的 z-index 抢位，把打开的设置浮窗盖住（书架视图实测）。
       让书脊自己成栈上下文，内部层级只在自己盒子里比。 */
    'body.spb-on .spbsc-spine{position:absolute;inset:0;padding:0;border:0;border-radius:2px 3px 3px 2px;background:#16212c;cursor:pointer;overflow:hidden;isolation:isolate;transform-origin:50% 100%;box-shadow:0 3px 10px rgba(0,0,0,.55),0 7px 14px -4px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.16),inset 0 -2px 0 rgba(0,0,0,.6);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}',
    /* v1.22.0 悬停绕底边侧身（rotateY 跟随指针横向位置，上限 4°，对齐 GameVault v1.23）：
       盒底留在木板上，不再 translateY 上抬——否则倒影跟盒体脱节 */
    'body.spb-on .spbsc-slot:hover .spbsc-spine,body.spb-on .spbsc-slot:focus-within .spbsc-spine{transform:perspective(700px) rotateY(var(--spb-shelf-tilt,0deg)) rotateZ(-1.2deg) translateZ(8px);filter:brightness(1.1);box-shadow:0 16px 28px rgba(0,0,0,.62),0 0 0 1px rgba(214,232,255,.5),inset 0 1px 0 rgba(255,255,255,.2)}',
    'body.spb-on .spbsc-slot:active .spbsc-spine{transform:perspective(700px) rotateY(var(--spb-shelf-tilt,0deg)) rotateZ(-.4deg) translateZ(4px)}',
    'body.spb-on .spbsc-spine img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.9) brightness(.86)}',
    /* 圆柱明暗遮罩：左右压暗 + 中段高光棱线（模拟盒脊圆柱反光），再叠上下渐变 */
    'body.spb-on .spbsc-spine::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(0,0,0,.74) 0%,rgba(0,0,0,.16) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,.17) 44%,rgba(0,0,0,.18) 62%,rgba(0,0,0,.64) 100%),linear-gradient(180deg,rgba(0,0,0,.38),rgba(0,0,0,.08) 30%,rgba(0,0,0,.56) 100%);pointer-events:none}',
    /* 标题带：中央压暗一竖条，竖排标题落在上面更易读 */
    'body.spb-on .spbsc-spine::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:62%;transform:translateX(-50%);z-index:2;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,.5) 24%,rgba(0,0,0,.54) 76%,rgba(0,0,0,0)),linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,0) 18%,rgba(0,0,0,0) 82%,rgba(0,0,0,.4));pointer-events:none}',
    'body.spb-on .spbsc-spine-t{position:absolute;inset:6px 0 8px;z-index:3;display:flex;align-items:center;justify-content:flex-start;writing-mode:vertical-rl;text-orientation:mixed;font-size:9.5px;line-height:1.15;color:#f6f2e8;text-shadow:0 1px 3px rgba(0,0,0,.9);overflow:hidden;letter-spacing:.02em;max-height:100%;padding-left:2px}',
    'body.spb-on .spbsc-spine-foot{position:absolute;left:0;right:0;bottom:0;height:3px;z-index:4;opacity:.55;box-shadow:0 -1px 0 rgba(255,255,255,.13);pointer-events:none}',
    /* v1.22.0 脊顶色标（对齐 GameVault v1.19）：与底部同色同宽，高光镜像（迎光面在下缘），
       上下各一条才像立在木架上的实体盒（顶盖 + 底托） */
    'body.spb-on .spbsc-spine-cap{position:absolute;left:0;right:0;top:0;height:3px;z-index:4;opacity:.55;box-shadow:inset 0 -1px 0 rgba(255,255,255,.13);pointer-events:none}',
    /* v1.22.0 镜面地板（对齐 GameVault v1.23）：倒影复用盒脊同一张封面（缓存命中零出网），
       只在悬停时挂载（全库每盒挂一张会吃光显存）；mask 越往下越淡 + 湿木板暖光覆层 */
    'body.spb-on .spbsc-reflect{position:absolute;left:0;right:0;top:calc(100% + 2px);height:26px;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .2s ease;-webkit-mask-image:linear-gradient(to bottom,rgba(0,0,0,.6),rgba(0,0,0,0));mask-image:linear-gradient(to bottom,rgba(0,0,0,.6),rgba(0,0,0,0))}',
    'body.spb-on .spbsc-reflect img{position:absolute;left:0;bottom:100%;width:100%;object-fit:cover;display:block;transform:scaleY(-1);transform-origin:bottom center;filter:blur(1px) saturate(.85);opacity:.9}',
    'body.spb-on .spbsc-reflect::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,240,214,.12),rgba(0,0,0,.30))}',
    'body.spb-on .spbsc-slot:hover .spbsc-reflect,body.spb-on .spbsc-slot:focus-within .spbsc-reflect{opacity:.7}',
    'body.spb-on .spbsc-spot{position:absolute;left:-8px;right:-8px;top:calc(100% + 2px);height:22px;pointer-events:none;opacity:0;transition:opacity .22s ease;background:radial-gradient(72% 100% at 50% 0,rgba(255,214,150,.32),rgba(255,214,150,0) 72%)}',
    'body.spb-on .spbsc-slot:hover .spbsc-spot,body.spb-on .spbsc-slot:focus-within .spbsc-spot{opacity:1}',
    'body.spb-on .spbsc-spine.spbsc-sel{transform:perspective(700px) rotateY(var(--spb-shelf-tilt,0deg)) translateZ(6px);filter:brightness(1.2);box-shadow:0 0 0 1px rgba(240,180,41,.8),0 12px 24px rgba(240,180,41,.32),0 14px 26px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.22)}',
    /* v1.22.0 木板加木纹（对齐 GameVault gv-shelf-plank）：细竖纹 + 顶迎光 + 底投影唇 */
    'body.spb-on .spbsc-wood{position:relative;height:12px;border-radius:2px;background:repeating-linear-gradient(90deg,rgba(0,0,0,.16) 0 2px,rgba(255,224,178,.07) 2px 5px,rgba(0,0,0,0) 5px 13px),linear-gradient(180deg,#8a5f3a,#5d3f27 45%,#3c2818);box-shadow:inset 0 1px 0 rgba(255,214,170,.4),inset 0 -2px 0 rgba(0,0,0,.55),0 5px 12px rgba(0,0,0,.5)}',
    'body.spb-on .spbsc-wood::before,body.spb-on .spbsc-wood::after{content:"";position:absolute;top:-5px;width:12px;height:16px;background:linear-gradient(180deg,#6d4a2d,#3f2a19);border-radius:2px}',
    'body.spb-on .spbsc-wood::before{left:-8px}',
    'body.spb-on .spbsc-wood::after{right:-8px}',

    /* 图标台（v1.22.0，对齐 GameVault v1.23 启动台 gv-launch-*）：方形托板图标平铺 + 单行名称。
       ★ 公开游戏列表拿不到 icon_hash（那是客户端 appStore 口径）→ 托板图用横版封面
         中心方裁（object-fit:cover，与封面墙同 URL 缓存命中零新增请求）；绝不放大位图。
       ★ 托板 44px 内容 + 5px 内衬 + 1px 描边 = 56px 外沿；名称单行截断居中。
       ★ 单击 = 打开游戏盒（与封面墙/书架同口径，网页侧不直接 steam:// 启动他人库游戏）；
         悬停/聚焦才显形的 ⋯ 微标告知「点开看档案」。 */
    'body.spb-on .spbsc-launch{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:10px 6px}',
    'body.spb-on .spbsc-ltile{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:6px 2px 5px;border:1px solid transparent;border-radius:12px;background:transparent;color:inherit;font:inherit;cursor:pointer;transition:transform .14s ease,background .14s ease,border-color .14s ease,box-shadow .14s ease}',
    'body.spb-on .spbsc-ltile:hover{transform:translateY(-3px);background:rgba(91,137,214,.14);border-color:rgba(122,166,255,.35);box-shadow:0 10px 24px rgba(0,0,0,.45)}',
    'body.spb-on .spbsc-ltile:active{transform:translateY(-1px) scale(.94)}',
    'body.spb-on .spbsc-ltile:focus-visible{outline:none;border-color:rgba(122,166,255,.8);box-shadow:0 0 0 2px rgba(91,137,214,.3)}',
    'body.spb-on .spbsc-licon{position:relative;box-sizing:content-box;width:44px;height:44px;padding:5px;border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(160deg,#232c3b,#141a24);border:1px solid rgba(255,255,255,.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 6px 14px rgba(0,0,0,.4)}',
    'body.spb-on .spbsc-licon img{display:block;width:100%;height:100%;object-fit:cover;border-radius:7px}',
    'body.spb-on .spbsc-licon .spbsc-ph{font-size:16px}',
    'body.spb-on .spbsc-lplay{position:absolute;right:2px;bottom:2px;width:16px;height:16px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(6,9,14,.78);border:1px solid rgba(122,166,255,.4);color:#dfe7f1;font-size:9px;line-height:1;opacity:0;transition:opacity .14s ease}',
    'body.spb-on .spbsc-ltile:hover .spbsc-lplay,body.spb-on .spbsc-ltile:focus-visible .spbsc-lplay{opacity:1}',
    'body.spb-on .spbsc-lname{display:block;max-width:100%;font-size:10px;font-weight:500;line-height:1.3;color:#a9b4c2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}',

    /* 游戏盒 */
    'body.spb-on .spbsc-box{position:relative;max-height:0;opacity:0;overflow:hidden;transition:max-height .32s ease,opacity .24s ease,margin .2s}',
    'body.spb-on .spbsc-box.spbsc-open{max-height:640px;opacity:1;margin-top:8px}',
    'body.spb-on .spbsc-box-in{position:relative;display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,.82fr);gap:14px;background:linear-gradient(140deg,rgba(12,15,20,.9),rgba(16,24,34,.88) 60%,rgba(10,13,18,.92));backdrop-filter:var(--spb-blur);-webkit-backdrop-filter:var(--spb-blur);border:1px solid rgba(240,180,41,.28);border-radius:var(--spb-radius,14px);padding:14px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),0 18px 40px rgba(0,0,0,.5)}',
    'body.spb-on .spbsc-box-in::before{content:"";position:absolute;inset:0;border-radius:var(--spb-radius,14px);background:radial-gradient(120% 80% at 78% 18%,rgba(240,180,41,.12),transparent 60%);pointer-events:none}',
    'body.spb-on .spbsc-box-l{position:relative;min-width:0;display:flex;flex-direction:column;gap:8px}',
    'body.spb-on .spbsc-eyebrow{font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:#8f9aa8;display:flex;justify-content:space-between;gap:8px}',
    'body.spb-on .spbsc-eyebrow b{font-weight:500;color:#f0b429;letter-spacing:.1em}',
    'body.spb-on .spbsc-box-title{font-size:19px;line-height:1.25;font-weight:600;color:#fff;margin:0;letter-spacing:.01em}',
    'body.spb-on .spbsc-play{display:flex;align-items:baseline;gap:6px;padding:7px 10px;border:1px solid rgba(255,255,255,.1);border-radius:8px;background:rgba(255,255,255,.03)}',
    'body.spb-on .spbsc-play span{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#93a0b1;margin-right:auto}',
    'body.spb-on .spbsc-play b{font-size:26px;line-height:1;font-weight:600;color:#fff;font-variant-numeric:tabular-nums}',
    'body.spb-on .spbsc-play em{font-style:normal;font-size:10px;color:#93a0b1}',
    'body.spb-on .spbsc-meta{display:grid;grid-template-columns:auto 1fr;gap:5px 10px;margin:0;font-size:11px;line-height:1.5}',
    'body.spb-on .spbsc-meta dt{color:#8793a3;white-space:nowrap}',
    'body.spb-on .spbsc-meta dd{margin:0;color:#e4ebf4;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spbsc-actions{display:flex;gap:8px;margin-top:auto;flex-wrap:wrap}',
    'body.spb-on .spbsc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:11.5px;line-height:1;padding:8px 12px;border-radius:7px;text-decoration:none;color:#1a1204;background:linear-gradient(135deg,#f0c24a,#ff9a4a);border:1px solid rgba(255,255,255,.18);box-shadow:0 6px 16px rgba(240,180,41,.22);transition:.15s}',
    'body.spb-on .spbsc-btn:hover{filter:brightness(1.06)}',
    'body.spb-on .spbsc-btn.ghost{color:#dfe7f1;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);backdrop-filter:var(--spb-blur);-webkit-backdrop-filter:var(--spb-blur)}',
    'body.spb-on .spbsc-btn.ghost:hover{background:rgba(255,255,255,.08)}',
    'body.spb-on .spbsc-box-r{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:0}',
    'body.spb-on .spbsc-disc{position:relative;width:190px;height:190px;border-radius:50%;overflow:hidden;display:block;text-decoration:none;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 14px 30px rgba(0,0,0,.55),inset 0 0 30px rgba(0,0,0,.6);transition:transform .5s cubic-bezier(.2,.8,.3,1)}',
    'body.spb-on .spbsc-disc:hover{transform:rotate(18deg) scale(1.02)}',
    'body.spb-on .spbsc-disc img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.95) contrast(1.03)}',
    'body.spb-on .spbsc-disc::after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.05) 0 1px,transparent 1px 4px),radial-gradient(circle at 32% 26%,rgba(255,255,255,.22),transparent 42%)}',
    'body.spb-on .spbsc-disc-hole{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#080a0e;box-shadow:inset 0 0 0 2px rgba(255,255,255,.4),0 0 0 6px rgba(4,6,9,.5),0 0 18px rgba(0,0,0,.6);z-index:2}',
    'body.spb-on .spbsc-disc-cap{font-size:10px;color:#93a0b1;text-align:center;line-height:1.4}',
    'body.spb-on .spbsc-barcode{display:flex;gap:2px;height:16px;opacity:.5}',
    'body.spb-on .spbsc-barcode i{display:block;width:2px;height:100%;background:#cfd7e2}',
    'body.spb-on .spbsc-box-close{position:absolute;right:8px;top:8px;z-index:3;appearance:none;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.35);color:#cfd7e2;border-radius:6px;width:22px;height:22px;line-height:1;font-size:13px;cursor:pointer}',
    'body.spb-on .spbsc-box-close:hover{color:#ffe2a6;border-color:rgba(240,180,41,.4)}',

    /* 对比视图 */
    'body.spb-on .spbsc-cmp{display:flex;flex-direction:column;gap:12px}',
    'body.spb-on .spbsc-cmp-hd{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px}',
    'body.spb-on .spbsc-cmp-side{min-width:0;display:flex;flex-direction:column;gap:2px;align-items:flex-start}',
    'body.spb-on .spbsc-cmp-side.spbsc-peer{align-items:flex-end;text-align:right}',
    'body.spb-on .spbsc-cmp-name{max-width:100%;font-size:13px;font-weight:600;color:#eef3fa;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .spbsc-cmp-name:hover{color:#ffcf6b}',
    'body.spb-on .spbsc-cmp-num{font-size:10.5px;color:#93a0b1;font-variant-numeric:tabular-nums}',
    'body.spb-on .spbsc-cmp-swap{appearance:none;margin-top:2px;padding:1px 7px;border:1px solid rgba(255,255,255,.16);border-radius:99px;background:rgba(255,255,255,.05);color:#c9d4e2;font-size:9.5px;font-family:inherit;line-height:1.6;cursor:pointer}',
    'body.spb-on .spbsc-cmp-swap:hover{background:rgba(91,137,214,.28);border-color:rgba(122,166,255,.6);color:#fff}',
    'body.spb-on .spbsc-ring{position:relative;width:78px;height:78px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 8px 18px rgba(0,0,0,.45)}',
    'body.spb-on .spbsc-ring-in{width:60px;height:60px;border-radius:50%;background:#12151c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}',
    'body.spb-on .spbsc-ring-in b{font-size:16px;line-height:1;font-weight:600;color:#fff;font-variant-numeric:tabular-nums}',
    'body.spb-on .spbsc-ring-in em{font-style:normal;font-size:8.5px;letter-spacing:.1em;color:#8f9aa8}',
    'body.spb-on .spbsc-cmp-say{display:flex;flex-wrap:wrap;gap:4px 10px;padding:7px 10px;border-radius:8px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);font-size:11px;line-height:1.5;color:#b9c4d2}',
    'body.spb-on .spbsc-cmp-say b{color:#fff;font-weight:600}',
    'body.spb-on .spbsc-cmp-h{margin:0 0 6px;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#8f9aa8;font-weight:500}',
    'body.spb-on .spbsc-diff{padding:6px 0;border-top:1px solid rgba(255,255,255,.055)}',
    'body.spb-on .spbsc-diff:first-of-type{border-top:0}',
    'body.spb-on .spbsc-diff-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}',
    'body.spb-on .spbsc-diff-hd b{min-width:0;font-size:11.5px;font-weight:600;color:#eef3fa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spbsc-diff-d{margin-left:auto;font-style:normal;font-size:10px;color:#8f9aa8;white-space:nowrap}',
    'body.spb-on .spbsc-diff-d.spbsc-me{color:#8fb6f0}',
    'body.spb-on .spbsc-diff-d.spbsc-peer{color:#c3a6ea}',
    'body.spb-on .spbsc-bar-line{display:grid;grid-template-columns:14px minmax(0,1fr) 56px;align-items:center;gap:6px;font-size:9.5px;color:#8793a3}',
    'body.spb-on .spbsc-bar-line em{font-style:normal}',
    'body.spb-on .spbsc-bar-track{position:relative;display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.055);overflow:hidden}',
    'body.spb-on .spbsc-bar-fill{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#5b89d6,#7aa6ff)}',
    'body.spb-on .spbsc-bar-line.spbsc-peer .spbsc-bar-fill{background:linear-gradient(90deg,#8f6bc4,#b48ae0)}',
    'body.spb-on .spbsc-bar-line b{font-weight:500;color:#c2ccd9;text-align:right;font-variant-numeric:tabular-nums}',
    'body.spb-on .spbsc-owned{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    'body.spb-on .spbsc-own{min-width:0;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}',
    'body.spb-on .spbsc-own-hd{display:flex;align-items:baseline;justify-content:space-between;gap:6px;margin-bottom:5px}',
    'body.spb-on .spbsc-own-hd b{font-size:10.5px;color:#dfe7f1}',
    'body.spb-on .spbsc-own-hd span{font-size:9.5px;color:#7f8b9a}',
    'body.spb-on .spbsc-own-strip{display:flex;align-items:center;gap:4px}',
    'body.spb-on .spbsc-own-c{position:relative;flex:1 1 0;min-width:0;aspect-ratio:460/215;border-radius:4px;overflow:hidden;background:#141821;box-shadow:0 3px 8px rgba(0,0,0,.4)}',
    'body.spb-on .spbsc-own-c .spbsc-ph{font-size:12px}',
    'body.spb-on .spbsc-own-c img{width:100%;height:100%;object-fit:cover;display:block}',
    'body.spb-on .spbsc-own-more{flex:0 0 auto;font-size:9.5px;color:#93a0b1}',
    'body.spb-on .spbsc-own-none{font-size:10px;color:#6a7482}',
    'body.spb-on .spbsc-pick{margin-top:2px;padding-top:10px;border-top:1px solid rgba(255,255,255,.07)}',
    'body.spb-on .spbsc-pick-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-size:11px;color:#cfd8e4}',
    'body.spb-on .spbsc-pick-in{display:flex;gap:6px}',
    'body.spb-on .spbsc-pick-input{flex:1 1 auto;min-width:0;height:26px;padding:0 8px;border-radius:6px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#eaf0f8;font-size:11px;font-family:inherit;outline:none;box-sizing:border-box}',
    'body.spb-on .spbsc-pick-input:focus{border-color:rgba(122,166,255,.7);background:rgba(91,137,214,.14)}',
    'body.spb-on .spbsc-pick-note{margin-top:6px;font-size:10px;color:#7f8b9a}',
    'body.spb-on .spbsc-faces{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-top:8px}',
    'body.spb-on .spbsc-face{position:relative;appearance:none;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;border:1px solid transparent;border-radius:7px;background:none;cursor:pointer;min-width:0;font-family:inherit}',
    'body.spb-on .spbsc-face:hover{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12)}',
    'body.spb-on .spbsc-face-dot{position:absolute;right:5px;top:5px;z-index:1;width:7px;height:7px;border-radius:50%;background:var(--spb-green);box-shadow:0 0 0 1.5px #0f1420}',
    'body.spb-on .spbsc-face.spbsc-ingame .spbsc-face-dot{background:var(--spb-blue)}',
    'body.spb-on .spbsc-pick-api{font-size:9px;letter-spacing:.06em;color:#8fd14f;border:1px solid rgba(143,209,79,.32);border-radius:99px;padding:1px 6px;background:rgba(143,209,79,.1)}',
    'body.spb-on .spbsc-face img,body.spb-on .spbsc-face-ph{width:100%;aspect-ratio:1;border-radius:6px;object-fit:cover;background:#1b2230;font-size:14px;color:rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center}',
    'body.spb-on .spbsc-face em{font-style:normal;font-size:9px;color:#a9b4c2;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spbsc-cmp-load{display:flex;flex-direction:column;gap:8px;min-height:96px;justify-content:center}',
    'body.spb-on .spbsc-skel{height:10px;border-radius:5px;background:linear-gradient(90deg,rgba(255,255,255,.06),rgba(255,255,255,.13),rgba(255,255,255,.06));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    'body.spb-on .spbsc-skel-w{width:62%}',
    'body.spb-on .spbsc-cmp-step{font-size:11px;color:#93a0b1;text-align:center}',
    '@keyframes spbSkel{to{background-position:-200% 0}}',

    /* 设置面板 */
    'body.spb-on .spbsc-set{white-space:normal;text-align:left;position:absolute;right:10px;top:42px;z-index:20;width:264px;background:linear-gradient(165deg,rgba(31,34,43,.985),rgba(15,17,22,.995));backdrop-filter:blur(20px) saturate(1.15);-webkit-backdrop-filter:blur(20px) saturate(1.15);border:1px solid rgba(255,255,255,.16);border-radius:var(--spb-radius,14px);box-shadow:0 18px 40px rgba(0,0,0,.6);padding:12px;display:flex;flex-direction:column;gap:9px}',
    'body.spb-on .spbsc-set[hidden]{display:none}',
    'body.spb-on .spbsc-set-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#e6ebf2}',
    /* 面板底色接近不透明 + 说明文字提亮：半透明底会让封面图透上来，10px 灰字糊在花色背景上看不清（2026-12-12 实测） */
    'body.spb-on .spbsc-set-row .spbsc-dd{position:relative;display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:92px;max-width:138px;padding:4px 7px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);color:#eaf0f8;font-size:11px;line-height:1.35;cursor:pointer;user-select:none;outline:none;transition:background .16s var(--spb-ease),border-color .16s var(--spb-ease)}',
    'body.spb-on .spbsc-set-row .spbsc-dd:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.28)}',
    'body.spb-on .spbsc-set-row .spbsc-dd.spbsc-dd-open{border-color:rgba(122,166,255,.72);background:rgba(91,137,214,.18)}',
    'body.spb-on .spbsc-set-row .spbsc-dd-cur{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .spbsc-set-row .spbsc-dd-caret{flex:0 0 auto;font-size:10px;color:#93a3b8;transition:transform .16s var(--spb-ease),color .16s var(--spb-ease)}',
    'body.spb-on .spbsc-set-row .spbsc-dd.spbsc-dd-open .spbsc-dd-caret{transform:rotate(180deg);color:#cfe0ff}',
    'body.spb-on .spbsc-set-row .spbsc-dd-menu{position:absolute;right:-1px;top:calc(100% + 5px);z-index:40;min-width:100%;width:max-content;max-width:214px;display:flex;flex-direction:column;gap:1px;padding:4px;max-height:190px;overflow-y:auto;background:rgba(18,21,28,.95);backdrop-filter:blur(18px) saturate(1.1);-webkit-backdrop-filter:blur(18px) saturate(1.1);border:1px solid rgba(255,255,255,.16);border-radius:8px;box-shadow:0 18px 36px rgba(0,0,0,.68),inset 0 1px 0 rgba(255,255,255,.07);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}',
    'body.spb-on .spbsc-set-row .spbsc-dd-menu[hidden]{display:none}',
    'body.spb-on .spbsc-set-row .spbsc-dd-item{appearance:none;text-align:left;width:auto;align-self:stretch;box-sizing:border-box;padding:5px 9px;border:0;border-radius:5px;background:none;color:#d7e2f0;font-size:11.5px;font-family:inherit;line-height:1.3;cursor:pointer;white-space:nowrap}',
    'body.spb-on .spbsc-set-row .spbsc-dd-item:hover{background:rgba(91,137,214,.26);color:#fff}',
    'body.spb-on .spbsc-set-row .spbsc-dd-item.spbsc-dd-on{background:linear-gradient(90deg,rgba(91,137,214,.55),rgba(155,114,203,.34));color:#fff;font-weight:600;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}',
    'body.spb-on .spbsc-set-row input[type=checkbox]{appearance:none;-webkit-appearance:none;flex:0 0 auto;position:relative;width:15px;height:15px;margin:0;border-radius:4px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.24);cursor:pointer;transition:background .16s var(--spb-ease),border-color .16s var(--spb-ease),box-shadow .16s var(--spb-ease)}',
    'body.spb-on .spbsc-set-row input[type=checkbox]:hover{border-color:rgba(255,212,121,.7)}',
    'body.spb-on .spbsc-set-row input[type=checkbox]:checked{background:linear-gradient(160deg,#ffe0a0,#f0b429);border-color:rgba(255,224,160,.95);box-shadow:0 0 10px rgba(240,180,41,.45)}',
    'body.spb-on .spbsc-set-row input[type=checkbox]:checked::after{content:"";position:absolute;left:4px;top:1px;width:5px;height:9px;border:2px solid #241a00;border-top:0;border-left:0;transform:rotate(42deg)}',
    'body.spb-on .spbsc-set-key{display:flex;flex-direction:column;gap:5px;font-size:11.5px;color:#cfd8e4}',
    'body.spb-on .spbsc-set-keyline{display:flex;gap:6px;align-items:center}',
    'body.spb-on .spbsc-set-key .spbsc-set-input{flex:1 1 auto}',
    'body.spb-on .spbsc-set-input{min-width:0;height:22px;padding:0 6px;border-radius:5px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#eaf0f8;font-size:10.5px;font-family:inherit;outline:none;box-sizing:border-box}',
    'body.spb-on .spbsc-set-input:focus{border-color:rgba(122,166,255,.7);background:rgba(91,137,214,.14)}',
    'body.spb-on .spbsc-set-key .spbsc-key-save{height:22px;padding:0 8px;font-size:10.5px;white-space:nowrap}',
    'body.spb-on .spbsc-set-hint{font-size:10.5px;line-height:1.55;white-space:normal;color:#b4bdc9;border-top:1px solid rgba(255,255,255,.09);padding-top:8px}',
    'body.spb-on .spbsc-set-note{font-size:10.5px;line-height:1.5;white-space:normal;color:#b4bdc9;padding:0 0 2px}',
    'body.spb-on .spbsc-set-input::placeholder{color:#a3aeba;opacity:1}',
    /* 设置浮窗会向下溢出 section（sctl 实测：浮窗 556px / 空展柜只有 190px，溢出 409px）。
       ★ 两个真实机制（2026-12-10 实测）：
         ① Steam 的 .profile_customization 自带 overflow:hidden，我们从没覆盖 → 浮窗被自己的 section 裁掉；
         ② 相邻展柜各自是 backdrop-filter 栈上下文，溢出的浮窗会被后一个兄弟展柜按树序盖住。
       → 打开浮窗时同时放行 overflow 并抬高自身层级。
       ★ 不用 :has()（2026-12-12 修）：Steam 客户端内嵌 CEF 老 Chromium 不支持 :has()，
         @supports(selector(:has(*))) 整段被跳过 → 浮窗在老 CEF 里开了却被裁掉/盖住，看着像「点设置没反应」。
         改为开关 class .spbsc-set-open，由三个 toggle* 同步增删，任何浏览器都生效。 */
    'body.spb-on .spbsc.spbsc-set-open{overflow:visible!important;z-index:60}',
    /* ★ 第三层（2026-12-12 sctl 真机实测钉死）：浮窗挂在标题栏里（top:42px），标题栏只有 40px 高，
       而标题栏 computed overflow 是 hidden → 整块浮窗都在标题栏盒子之外，被标题栏自己裁光
       （面板 hidden=false / 有几何，但 elementFromPoint 5 个采样点 0 个命中面板，全打在下方封面上）。
       同时标题栏带 backdrop-filter 自成层叠上下文，需要显式抬到 body 之上。
       → 打开浮窗时：标题栏放行 overflow + 抬层。
       ★ z-index 从 2 抬到 30（2026-12-12 修「书架盖住设置浮窗」）：书脊 hover / 选中态自己带
       z-index:2，与标题栏同级时按 DOM 序后者（body 在 hd 之后）胜出 → 悬停的书脊仍会压住浮窗；
       抬到 30 后标题栏整块（含浮窗）稳定高于展柜正文里的任何层级。 */
    'body.spb-on .spbsc.spbsc-set-open .spbsc-hd{position:relative;z-index:30;overflow:visible!important}',
    /* 浮窗打开时正文整体压到标题栏之下（正文里书脊 hover z-index:2 / 游戏盒 z-index:3 都不再够得着浮窗） */
    'body.spb-on .spbsc.spbsc-set-open .spbsc-body{z-index:0}',

    /* 加载骨架（v1.16.0）：封面墙 / 书架同构占位，shimmer 复用既有 @keyframes spbSkel */
    'body.spb-on .spbsc .spbsc-skel-cover{display:block;aspect-ratio:460/215;border-radius:8px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    'body.spb-on .spbsc .spbsc-skel-spine{display:block;flex:1 1 0;min-width:18px;max-width:38px;height:158px;border-radius:2px 3px 3px 2px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    /* 图标台骨架（v1.22.0）：托板 + 名称条同构占位 */
    'body.spb-on .spbsc-skel-tile{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 2px 5px}',
    'body.spb-on .spbsc-skel-ic{display:block;width:56px;height:56px;border-radius:12px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    'body.spb-on .spbsc-skel-nm{display:block;width:70%;height:10px;border-radius:5px;background:rgba(255,255,255,.08)}',
    'body.spb-on .spbsc .spbsc-note{margin-top:8px;font-size:10px;color:#8f9aa8;text-align:center}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .spbsc .spbsc-skel-cover,body.spb-on .spbsc .spbsc-skel-spine,body.spb-on .spbsc-skel-ic{animation:none}body.spb-on .spbsc-cover:hover,body.spb-on .spbsc-slot:hover .spbsc-spine,body.spb-on .spbsc-ltile:hover,body.spb-on .spbsc-ltile:active{transform:none}}',

    '@media (max-width:900px){body.spb-on .spbsc-wall{grid-template-columns:repeat(2,minmax(0,1fr))}body.spb-on .spbsc-box-in{grid-template-columns:1fr}body.spb-on .spbsc-disc{width:150px;height:150px}body.spb-on .spbsc-owned{grid-template-columns:1fr}body.spb-on .spbsc-faces{grid-template-columns:repeat(4,minmax(0,1fr))}}'
  ].join('\n');

  function injectShowcaseCSS() {
    if (q('#spbsc-style')) return;
    const style = el('style');
    style.id = 'spbsc-style';
    style.textContent = SHOWCASE_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ------------------------- 徽章展柜样式（v1.9.0） ------------------------- */
  /* 外壳（玻璃卡片 / 标题栏 / 工具条 / 设置面板 / 木板）全部复用 .spbsc-*，
     这里只补徽章专属的陈列件，避免两套视觉语言分叉。 */
  const BADGE_CSS = [

    'body.spb-on .spbb .spbsc-body{overflow:visible}',
    'body.spb-on .spbb.spbsc-fold .spbsc-body{display:none}',
    'body.spb-on .spbb .spbb-shelf{padding:2px 2px 4px}',
    'body.spb-on .spbb .spbb-rowwrap{margin-bottom:9px}',
    'body.spb-on .spbb .spbb-row{display:flex;align-items:flex-end;justify-content:center;gap:4px;padding:0 4px}',
    'body.spb-on .spbb .spbb-tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;flex:1 1 0;min-width:48px;max-width:78px;padding:0;border:0;background:none;text-decoration:none;color:inherit;cursor:pointer;font-family:inherit}',
    'body.spb-on .spbb .spbb-badge{position:relative;display:flex;align-items:center;justify-content:center;width:62px;height:62px;background:none;border:0;transition:transform .18s var(--spb-ease),filter .18s var(--spb-ease)}',
    'body.spb-on .spbb .spbb-tilt{transform:rotateZ(var(--spbb-tilt,0deg))}',
    'body.spb-on .spbb .spbb-tile:hover .spbb-badge{transform:translateY(-5px) scale(1.08);filter:brightness(1.12)}',
    'body.spb-on .spbb .spbb-tile:hover .spbb-tilt{transform:rotateZ(0deg)}',
    'body.spb-on .spbb .spbb-badge img{width:100%;height:100%;object-fit:contain;display:block;filter:contrast(1.1) saturate(1.18) brightness(1.04) drop-shadow(0 1px 1px rgba(0,0,0,.75)) drop-shadow(0 4px 6px rgba(0,0,0,.62)) drop-shadow(0 9px 16px rgba(0,0,0,.45))}',
    'body.spb-on .spbb .spbb-tile:hover .spbb-badge img{filter:contrast(1.14) saturate(1.26) brightness(1.1) drop-shadow(0 1px 1px rgba(0,0,0,.8)) drop-shadow(0 8px 12px rgba(0,0,0,.7)) drop-shadow(0 16px 24px rgba(0,0,0,.5))}',
    // 套了底板：景深由底板承担，图只保留贴身投影，尺寸收进金属环内圈
    'body.spb-on .spbb .spbb-badge.spbb-plated{background-size:100% 100%;background-repeat:no-repeat;background-position:center}',
    'body.spb-on .spbb .spbb-badge.spbb-plated img{width:68%;height:68%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.72)) drop-shadow(0 3px 5px rgba(0,0,0,.5))}',
    'body.spb-on .spbb .spbb-tile:hover .spbb-badge.spbb-plated img{filter:drop-shadow(0 1px 1px rgba(0,0,0,.8)) drop-shadow(0 5px 9px rgba(0,0,0,.6))}',
    'body.spb-on .spbb .spbb-ph{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:24px;font-weight:700;color:rgba(255,255,255,.22);background:linear-gradient(150deg,#1d2733,#0d1219);border-radius:7px}',
    'body.spb-on .spbb .spbb-groups{display:flex;flex-direction:column;gap:9px}',
    'body.spb-on .spbb .spbb-grouphead{display:flex;align-items:baseline;gap:7px;margin:0 0 2px 4px;padding-left:7px;border-left:2px solid rgba(240,180,41,.75)}',
    'body.spb-on .spbb .spbb-groupnm{font-size:11px;font-weight:600;color:#e3eaf4;letter-spacing:.02em}',
    'body.spb-on .spbb .spbb-groupct{font-size:9.5px;color:#8b96a5}',
    'body.spb-on .spbb .spbb-foot{display:block;width:62px;height:3px;border-radius:2px;opacity:.85;box-shadow:0 -1px 0 rgba(255,255,255,.14),0 2px 6px rgba(0,0,0,.5)}',
    'body.spb-on .spbb .spbb-tip{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%) translateY(-4px);z-index:6;width:max-content;max-width:220px;padding:8px 10px;border-radius:9px;background:linear-gradient(140deg,rgba(12,15,20,.95),rgba(16,24,34,.93));border:1px solid rgba(255,255,255,.13);box-shadow:0 14px 30px rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .16s var(--spb-ease),transform .16s var(--spb-ease);text-align:left}',
    'body.spb-on .spbb .spbb-tile:hover .spbb-tip{opacity:1;transform:translateX(-50%) translateY(0)}',
    /* 提示向下弹出，最后一行的提示会伸出展柜底部，被外框自带的 overflow:hidden 切掉最后一行
       （同成就展柜 .spba:has(.spba-card:hover) 的做法：悬停期放行外框并抬高层级） */
    '@supports selector(:has(*)){body.spb-on .spbb:has(.spbb-tile:hover){overflow:visible!important;z-index:5}}',
    'body.spb-on .spbb .spbb-tip b{display:block;font-size:11.5px;font-weight:600;color:#fff;margin-bottom:2px;line-height:1.3}',
    'body.spb-on .spbb .spbb-tip span{display:block;font-size:10px;color:#93a0b1;line-height:1.5}',
    'body.spb-on .spbb .spbb-case{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:6px}',
    'body.spb-on .spbb .spbb-cell{display:flex;align-items:center;justify-content:center;padding:7px 3px;border-radius:8px;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(0,0,0,.28));border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 3px 8px -4px rgba(0,0,0,.6)}',
    'body.spb-on .spbb .spbb-cell .spbb-tile{flex:none;width:100%;max-width:none}',
    'body.spb-on .spbb .spbb-cell .spbb-badge{width:66px;height:66px}',
    'body.spb-on .spbb .spbb-cell .spbb-foot{width:66px}',
    'body.spb-on .spbb .spbb-note{margin-top:8px;font-size:10px;color:#8f9aa8;text-align:center}',
    /* 加载骨架（v1.16.0）：与木架同构，shimmer 复用既有 @keyframes spbSkel */
    'body.spb-on .spbb .spbb-skel-tile{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1 1 0;min-width:48px;max-width:78px}',
    'body.spb-on .spbb .spbb-skel-badge{display:block;width:62px;height:62px;border-radius:7px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    'body.spb-on .spbb .spbb-skel-foot{display:block;width:62px;height:3px;border-radius:2px;background:rgba(255,255,255,.1)}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .spbb .spbb-skel-badge{animation:none}}',
    /* ---- 光效（v1.16.0）：全部渐进增强，浏览器不支持时保持原样 ---- */
    /* 展柜顶灯：只挂 body 级这一处。★ 挂 .spbb-shelf / .spbb-case 会让每个分类各出一条硬上沿光带，
       把分类标签切成横向分界线（v1.16.0 首版踩过）；径向衰减到左右 / 下方全透明，任意方向都没有硬边。
       纯渐变、无动画，没有可检测的能力差异，不假门 */
    'body.spb-on .spbb .spbsc-body::before{content:"";position:absolute;left:0;right:0;top:0;height:200px;pointer-events:none;background:radial-gradient(60% 130% at 50% -10%,rgba(255,240,205,.085) 0%,rgba(255,240,205,.03) 45%,transparent 70%)}',
    /* 常驻氛围底光：与底部色标同色（--spbb-accent）。z-index:-1 必须由 isolation 兜住，否则会逃到 section 背景之下 */
    '@supports (isolation:isolate){body.spb-on .spbb .spbb-badge{isolation:isolate}body.spb-on .spbb .spbb-badge::before{content:"";position:absolute;inset:-10px;z-index:-1;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 50% 58%,var(--spbb-accent,transparent) 0%,transparent 68%);opacity:.22;transition:opacity .18s var(--spb-ease)}body.spb-on .spbb .spbb-tile:hover .spbb-badge::before{opacity:.46}}',
    /* 底板金属环反光：mask 到板子的不透明像素，光带只落在金属环上（未开底板时整条规则不生效） */
    '@supports ((mask-image:linear-gradient(#000,#000)) or (-webkit-mask-image:linear-gradient(#000,#000))){body.spb-on .spbb .spbb-badge.spbb-plated::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,transparent 38%,rgba(255,255,255,.34) 50%,transparent 62%);mix-blend-mode:screen;mask-image:var(--spbb-plate,none);-webkit-mask-image:var(--spbb-plate,none);mask-size:100% 100%;-webkit-mask-size:100% 100%;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat}}',
    /* 悬停高光扫过：必须挂 .spbb-tile —— .spbb-badge 带 transform 会自成栈上下文，混合会失效并在空白处露出整条光带 */
    '@supports (mix-blend-mode:overlay){body.spb-on .spbb .spbb-tile::after{content:"";position:absolute;left:50%;top:0;width:62px;height:62px;margin-left:-31px;pointer-events:none;border-radius:8px;opacity:0;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.55) 50%,transparent 62%);background-size:260% 100%;background-position:130% 0;mix-blend-mode:overlay;transition:opacity .12s linear}body.spb-on .spbb .spbb-cell .spbb-tile::after{width:66px;height:66px;margin-left:-33px}}',
    '@media (prefers-reduced-motion:no-preference){@keyframes spbbGlint{to{background-position:-30% 0}}body.spb-on .spbb .spbb-tile:hover::after{opacity:1;animation:spbbGlint .62s var(--spb-ease) 1}}',
    'body.spb-on .spbb .spbb-more{margin:10px auto 0;display:flex;width:max-content}'
  ].join('\n');

  function injectBadgeCSS() {
    if (q('#spbb-style')) return;
    const style = el('style');
    style.id = 'spbb-style';
    style.textContent = BADGE_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* 右栏徽章自定义样式（v1.23.0）：全部收在 .profile_badges 作用域内，不污染原生块以外的节点 */
  const SIDEBADGE_CSS = [
    'body.spb-on .profile_badges{position:relative}',
    'body.spb-on .profile_badges.spbsb-set-open{z-index:70}',
    'body.spb-on .profile_badges.spbsb-custom .profile_count_link_preview .profile_badges_badge a{text-decoration:none;color:inherit}',
    'body.spb-on .profile_badges .spbsb-gear{appearance:none;position:absolute;right:10px;top:45px;width:22px;height:22px;margin:0;padding:0;border:1px solid rgba(255,255,255,.08);border-radius:6px;background:rgba(255,255,255,.04);color:#9aa6b5;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:.45;z-index:5;transition:opacity .16s,background-color .16s,color .16s}',
    'body.spb-on .profile_badges:hover .spbsb-gear{opacity:1}',
    'body.spb-on .profile_badges .spbsb-gear:hover{background:rgba(91,137,214,.22);color:#eaf0f8;opacity:1}',
    'body.spb-on .profile_badges .spbsb-gear.spbsb-on{color:#a9c8ff;border-color:rgba(91,137,214,.38);background:rgba(91,137,214,.14);opacity:.95}',
    'body.spb-on .profile_badges .spbsb-gear svg{display:block;width:13px;height:13px}',
    'body.spb-on .profile_badges .spbsb-set{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:80;box-sizing:border-box;background:linear-gradient(165deg,rgba(31,34,43,.99),rgba(15,17,22,.995));backdrop-filter:blur(20px) saturate(1.15);-webkit-backdrop-filter:blur(20px) saturate(1.15);border:1px solid rgba(255,255,255,.16);border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06);padding:12px;display:flex;flex-direction:column;gap:9px;font-family:inherit;font-size:12px;color:#e6ebf2;text-align:left;white-space:normal}',
    'body.spb-on .profile_badges .spbsb-set[hidden]{display:none}',
    'body.spb-on .profile_badges .spbsc-dd-menu[hidden]{display:none}',
    'body.spb-on .profile_badges .spbsb-set-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:2px}',
    'body.spb-on .profile_badges .spbsb-set-title{font-size:12.5px;font-weight:700;color:#eef2f8}',
    'body.spb-on .profile_badges .spbsb-set-status{font-size:10px;color:#8fa3bf}',
    'body.spb-on .profile_badges .spbsb-chk{width:15px;height:15px;margin:0;accent-color:#5b89d6;cursor:pointer}',
    'body.spb-on .profile_badges .spbsb-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:24px;padding:3px 10px;border:1px solid rgba(255,255,255,.14);border-radius:7px;background:rgba(255,255,255,.06);color:#dfe7f3;font-family:inherit;font-size:11px;font-weight:600;line-height:1.3;cursor:pointer;text-shadow:none;white-space:nowrap;transition:background-color .15s,border-color .15s,color .15s}',
    'body.spb-on .profile_badges .spbsb-btn:hover{background:rgba(91,137,214,.2);border-color:rgba(91,137,214,.42);color:#fff}',
    'body.spb-on .profile_badges .spbsb-btn.spbsb-on{background:linear-gradient(180deg,#ffffff,#dce6f7);color:#1b2130;border-color:transparent}',
    'body.spb-on .profile_badges .spbsb-btn:disabled{opacity:.5;cursor:default}',
    'body.spb-on .profile_badges .spbsb-btn-block{width:100%}',
    'body.spb-on .profile_badges .spbsb-picker{margin-top:2px;padding-top:9px;border-top:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:7px}',
    'body.spb-on .profile_badges .spbsb-picker[hidden]{display:none}',
    'body.spb-on .profile_badges .spbsb-pick-head{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:#b9c4d4}',
    'body.spb-on .profile_badges .spbsb-pick-actions{display:flex;gap:5px}',
    'body.spb-on .profile_badges .spbsb-pick-actions .spbsb-btn{padding:2px 7px;min-height:21px;font-size:10.5px}',
    'body.spb-on .profile_badges .spbsb-sel-list{display:flex;flex-direction:column;gap:4px;max-height:156px;overflow-y:auto;scrollbar-width:thin}',
    'body.spb-on .profile_badges .spbsb-sel-item{display:flex;align-items:center;gap:6px;padding:4px 5px;border-radius:7px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.07)}',
    'body.spb-on .profile_badges .spbsb-sel-item img{width:26px;height:26px;flex:0 0 auto;display:block}',
    'body.spb-on .profile_badges .spbsb-sel-no{flex:0 0 auto;width:16px;height:16px;border-radius:4px;background:rgba(91,137,214,.28);color:#dbe8ff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center}',
    'body.spb-on .profile_badges .spbsb-sel-nm{flex:1 1 auto;min-width:0;font-size:11px;color:#e6ebf2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.spb-on .profile_badges .spbsb-mini{appearance:none;flex:0 0 auto;width:20px;height:20px;margin:0;padding:0;border:1px solid rgba(255,255,255,.1);border-radius:5px;background:rgba(255,255,255,.05);color:#cdd7e5;font-family:inherit;font-size:11px;line-height:1;cursor:pointer;text-shadow:none}',
    'body.spb-on .profile_badges .spbsb-mini:hover{background:rgba(91,137,214,.25);color:#fff}',
    'body.spb-on .profile_badges .spbsb-mini:disabled{opacity:.35;cursor:default}',
    'body.spb-on .profile_badges .spbsb-tabs{display:flex;gap:4px}',
    'body.spb-on .profile_badges .spbsb-tabs .spbsb-btn{flex:1 1 0;padding:3px 4px;font-size:10.5px}',
    'body.spb-on .profile_badges .spbsb-search{width:100%;box-sizing:border-box;padding:5px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.32);color:#eef2f8;font-family:inherit;font-size:11px;outline:none}',
    'body.spb-on .profile_badges .spbsb-search:focus{border-color:rgba(91,137,214,.55)}',
    'body.spb-on .profile_badges .spbsb-search::placeholder{color:#7f8b9b}',
    'body.spb-on .profile_badges .spbsb-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;max-height:196px;overflow-y:auto;padding:2px;scrollbar-width:thin}',
    'body.spb-on .profile_badges .spbsb-cand{appearance:none;position:relative;margin:0;padding:5px 2px 4px;border:1px solid rgba(255,255,255,.08);border-radius:8px;background:rgba(255,255,255,.035);display:flex;align-items:center;justify-content:center;cursor:pointer}',
    'body.spb-on .profile_badges .spbsb-cand:hover{border-color:rgba(91,137,214,.45);background:rgba(91,137,214,.14)}',
    'body.spb-on .profile_badges .spbsb-cand.spbsb-sel{border-color:rgba(91,137,214,.8);background:rgba(91,137,214,.2);box-shadow:0 0 0 1px rgba(91,137,214,.35)}',
    'body.spb-on .profile_badges .spbsb-cand img{width:34px;height:34px;object-fit:contain;display:block}',
    'body.spb-on .profile_badges .spbsb-cand-ord{position:absolute;left:3px;top:2px;min-width:14px;height:14px;padding:0 3px;border-radius:4px;background:#5b89d6;color:#fff;font-size:9.5px;font-weight:800;line-height:14px;text-align:center;font-style:normal}',
    'body.spb-on .profile_badges .spbsb-empty{font-size:10.5px;line-height:1.5;color:#9aa6b5;padding:6px 2px}'
  ].join('\n');

  function injectSideBadgeCSS() {
    if (q('#spbsb-style')) return;
    const style = el('style');
    style.id = 'spbsb-style';
    style.textContent = SIDEBADGE_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   * 成就展柜样式（v1.10.0）
   *
   * ★ 两条硬纪律（徽章展柜踩过）：
   *   ① CSS 数组必须 `.join('\n')` —— 逗号连接会让浏览器把整张表塌成 1 条规则。
   *   ② 全部规则收在 `.spba` 作用域内 —— 共享样式 `.spbsc .spbsc-tool` 的
   *      特异性 (0,3,1) 会压过外部的 (0,2,1)，作用域外写规则会被吃掉。
   * ------------------------------------------------------------------ */
  const ACH_CSS = [
    'body.spb-on .spba.spbsc-fold .spbsc-body{display:none}',
    /* tip 悬在卡片上方（bottom:calc(100%+6px)），首行卡片的 tip 会探出 body 顶沿：
       Steam 原生 .profile_customization_block 自带 overflow:hidden，实测裁掉 43px。
       body 层常驻放行（同 spbb L2195 的既定方案）；section 层（原生 overflow:hidden，
       顶沿再裁 2px，左右探出同理）只在悬停时释放，避免玻璃壳圆角常驻失去裁剪。 */
    'body.spb-on .spba .spbsc-body{overflow:visible}',
    '@supports selector(:has(*)){body.spb-on .spba:has(.spba-card:hover){overflow:visible!important;z-index:5}}',
    'body.spb-on .spba .spba-album{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}',
    'body.spb-on .spba .spba-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px 9px;border-radius:var(--spb-radius,14px);text-decoration:none;color:inherit;background:linear-gradient(170deg,rgba(255,255,255,.055),rgba(0,0,0,.3));border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 4px 12px -6px rgba(0,0,0,.6);transition:transform .18s var(--spb-ease),box-shadow .18s var(--spb-ease),border-color .18s var(--spb-ease)}',
    'body.spb-on .spba .spba-card::after{content:"";position:absolute;left:12%;right:12%;top:0;height:2px;border-radius:2px;background:var(--spba-accent,rgba(255,255,255,.22));opacity:.85;box-shadow:0 0 8px var(--spba-accent,transparent)}',
    'body.spb-on .spba .spba-card:hover{transform:translateY(-3px);border-color:var(--spba-accent,rgba(255,255,255,.2));box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 22px -8px rgba(0,0,0,.75),0 0 14px -4px var(--spba-accent,transparent);z-index:2}',
    'body.spb-on .spba .spba-ic{position:relative;display:flex;align-items:center;justify-content:center;width:58px;height:58px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.1),rgba(0,0,0,.45));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 4px 10px -4px rgba(0,0,0,.7)}',
    'body.spb-on .spba .spba-ic img{width:100%;height:100%;object-fit:cover;display:block}',
    'body.spb-on .spba .spba-ph{font-size:20px;font-weight:700;color:rgba(255,255,255,.5)}',
    'body.spb-on .spba .spba-nm{display:block;width:100%;font-size:11.5px;line-height:1.35;text-align:center;color:#e8eef7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spba .spba-foot{display:flex;flex-direction:column;align-items:center;gap:1px;width:100%}',
    'body.spb-on .spba .spba-pct{font-size:10.5px;font-weight:700;color:var(--spba-accent,#9fb0c6);letter-spacing:.02em}',
    'body.spb-on .spba .spba-game{font-size:9.5px;color:#8b96a5;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spba .spba-tip{position:absolute;left:50%;bottom:calc(100% + 6px);transform:translate(-50%,4px);z-index:9;display:none;width:max-content;max-width:260px;padding:7px 10px;border-radius:8px;background:rgba(6,9,14,.96);border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 26px rgba(0,0,0,.6);pointer-events:none;text-align:left}',
    'body.spb-on .spba .spba-card:hover .spba-tip{display:block;transform:translate(-50%,0)}',
    'body.spb-on .spba .spba-tip b{display:block;font-size:11.5px;color:#fff;margin-bottom:2px}',
    'body.spb-on .spba .spba-tip span{display:block;font-size:10px;color:#93a0b1;line-height:1.5}',
    'body.spb-on .spba .spba-gems{display:flex;flex-direction:column;gap:9px}',
    'body.spb-on .spba .spba-tierrow{padding:7px 9px 8px;border-radius:9px;background:linear-gradient(160deg,rgba(255,255,255,.04),rgba(0,0,0,.24));border:1px solid rgba(255,255,255,.07);border-left:2px solid var(--spba-accent,rgba(255,255,255,.2))}',
    'body.spb-on .spba .spba-tierhead{display:flex;align-items:center;gap:6px;margin-bottom:6px}',
    'body.spb-on .spba .spba-tierdot{width:8px;height:8px;border-radius:50%;background:var(--spba-accent,#9fb0c6);box-shadow:0 0 8px var(--spba-accent,transparent)}',
    'body.spb-on .spba .spba-tiernm{font-size:12px;font-weight:600;color:#e8eef7}',
    'body.spb-on .spba .spba-tierct{font-size:10px;color:#8b96a5}',
    'body.spb-on .spba .spba-gemlist{display:flex;flex-wrap:wrap;gap:5px}',
    'body.spb-on .spba .spba-gem{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border-radius:999px;text-decoration:none;color:inherit;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);transition:transform .16s var(--spb-ease),border-color .16s var(--spb-ease)}',
    'body.spb-on .spba .spba-gem:hover{transform:translateY(-2px);border-color:var(--spba-accent,rgba(255,255,255,.25))}',
    'body.spb-on .spba .spba-gem img{width:22px;height:22px;border-radius:50%;object-fit:cover;display:block;background:#0d1219}',
    'body.spb-on .spba .spba-gemph{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;color:rgba(255,255,255,.6);background:#141a23}',
    'body.spb-on .spba .spba-gempct{font-size:10.5px;font-weight:600;color:#d6e0ee}',
    'body.spb-on .spba .spba-note{margin-top:8px;font-size:10px;color:#8f9aa8;text-align:center}',
    'body.spb-on .spba .spba-stop{margin:8px auto 0;display:flex;width:max-content}',
    'body.spb-on .spba .spba-picker{margin:6px 0 2px;padding:8px;border-radius:8px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08)}',
    'body.spb-on .spba .spba-pick-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10.5px;color:#9aa6b5;margin-bottom:6px}',
    'body.spb-on .spba .spba-pick-list{display:flex;flex-direction:column;gap:2px;max-height:220px;overflow:auto}',
    'body.spb-on .spba .spba-pick-item{display:flex;align-items:center;gap:6px;padding:3px 5px;border-radius:5px;font-size:11px;color:#cbd5e1;cursor:pointer}',
    'body.spb-on .spba .spba-pick-item:hover{background:rgba(255,255,255,.05)}',
    'body.spb-on .spba .spba-pick-nm{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spba .spba-pick-h{flex:none;font-size:9.5px;color:#7d8896}',
    /* 加载骨架（v1.16.0）：卡册 / 宝石墙同构占位，shimmer 复用既有 @keyframes spbSkel */
    'body.spb-on .spba .spba-skel-card{pointer-events:none}',
    'body.spb-on .spba .spba-skel-ic{display:block;width:58px;height:58px;border-radius:50%;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    'body.spb-on .spba .spba-skel-nm{display:block;width:72%;height:11px;border-radius:6px;background:rgba(255,255,255,.08)}',
    'body.spb-on .spba .spba-skel-pct{display:block;width:38%;height:9px;border-radius:5px;background:rgba(255,255,255,.06)}',
    'body.spb-on .spba .spba-skel-line{display:block;width:96px;height:12px;border-radius:6px;background:rgba(255,255,255,.08)}',
    'body.spb-on .spba .spba-skel-gem{display:inline-block;width:74px;height:28px;border-radius:999px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:spbSkel 1.2s linear infinite}',
    '@media (prefers-reduced-motion:reduce){body.spb-on .spba .spba-skel-ic,body.spb-on .spba .spba-skel-gem{animation:none}}',
    /* 按游戏分组（v1.17.0）：组头 + 分组容器；翻页按钮 */
    'body.spb-on .spba .spba-groups{display:flex;flex-direction:column;gap:14px}',
    'body.spb-on .spba .spba-grouphead{display:flex;align-items:baseline;gap:8px;margin:0 0 6px 2px;padding-left:8px;border-left:2px solid rgba(240,180,41,.75)}',
    'body.spb-on .spba .spba-groupnm{font-size:12px;font-weight:600;color:#e8eef7;letter-spacing:.02em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.spb-on .spba .spba-groupct{flex:0 0 auto;font-size:10px;color:#8b96a5}',
    'body.spb-on .spba .spba-prev,body.spb-on .spba .spba-next{padding:0;font-size:13px;opacity:.92}',
    'body.spb-on .spba .spba-pick-orphan{margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.08)}',
    'body.spb-on .spba .spba-pick-note{font-size:10.5px;color:#9aa6b5;line-height:1.6}'
  ].join('\n');

  function injectAchCSS() {
    if (q('#spba-style')) return;
    const style = el('style');
    style.id = 'spba-style';
    style.textContent = ACH_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function normalizeShowcaseCfg(raw) {
    const d = { enabled: true, view: 'wall', count: 12, position: 1, compareOn: true };
    if (!raw || typeof raw !== 'object') return d;
    const compareOn = raw.compareOn !== false;
    let view = raw.view === 'shelf' || raw.view === 'icon' || raw.view === 'compare' ? raw.view : 'wall';
    // 关掉入口还停在 compare 会变成「无从退出的空视图」，直接回封面墙
    if (!compareOn && view === 'compare') view = 'wall';
    return {
      enabled: raw.enabled !== false,
      view: view,
      count: SHOWCASE_COUNTS.indexOf(Number(raw.count)) >= 0 ? Number(raw.count) : 12,
      position: Number.isFinite(Number(raw.position)) ? Math.max(0, Math.min(40, Math.floor(Number(raw.position)))) : 1,
      compareOn: compareOn
    };
  }

  function readJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 配额或隐私模式 */ }
  }

  function parseLibraryBlob(text, limit) {
    const SPLIT = '{\\"appid\\":';
    const KP = '\\"playtime_forever\\":';
    const KN = '\\"name\\":\\"';
    const KL = '\\"rtime_last_played\\":';
    const parts = String(text || '').split(SPLIT);
    const map = new Map();
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i].slice(0, 2400);
      const id = parseInt(seg, 10);
      if (!id) continue;
      const ni = seg.indexOf(KN);
      let name = '';
      if (ni >= 0) {
        const rest = seg.slice(ni + KN.length);
        const end = rest.indexOf('\\"');
        name = (end >= 0 ? rest.slice(0, end) : rest.slice(0, 80)).trim();
      }
      const pi = seg.indexOf(KP);
      if (pi < 0) continue;
      const pm = /^(\d+)/.exec(seg.slice(pi + KP.length));
      if (!pm) continue;
      const mins = Number(pm[1]);
      if (!(mins > 0)) continue;
      let last = 0;
      const li = seg.indexOf(KL);
      if (li >= 0) {
        const lm = /^(\d+)/.exec(seg.slice(li + KL.length));
        if (lm) last = Number(lm[1]);
      }
      const prev = map.get(id);
      if (!prev || prev.min < mins) map.set(id, { appid: id, min: mins, lastPlayed: last, name: name });
    }
    const list = Array.from(map.values());
    list.sort(function (a, b) { return b.min - a.min || b.lastPlayed - a.lastPlayed; });
    // limit 传 0 / null / undefined 都表示「不截断」—— `limit || 24` 会把合法的 0 变成 24
    return limit > 0 ? list.slice(0, limit) : list;
  }

  /* 对比分析（纯函数）：以「有游玩记录的游戏」为口径 */
  function compareLibraries(mine, theirs, opt) {
    const o = opt || {};
    const topN = o.topN == null ? COMPARE_TOP : o.topN;
    const minDiff = o.minDiff == null ? COMPARE_MIN_DIFF : o.minDiff;
    const A = Array.isArray(mine) ? mine : [];
    const B = Array.isArray(theirs) ? theirs : [];
    const mapA = new Map();
    const mapB = new Map();
    let myMins = 0;
    let theirMins = 0;

    A.forEach(function (a) {
      const id = a && Number(a.appid);
      if (!id) return;
      const prev = mapA.get(id);
      if (!prev || (a.min || 0) > (prev.min || 0)) mapA.set(id, a);
    });
    B.forEach(function (b) {
      const id = b && Number(b.appid);
      if (!id) return;
      const prev = mapB.get(id);
      if (!prev || (b.min || 0) > (prev.min || 0)) mapB.set(id, b);
    });
    mapA.forEach(function (a) { myMins += a.min || 0; });
    mapB.forEach(function (b) { theirMins += b.min || 0; });

    const common = [];
    const mineOnly = [];
    const theirsOnly = [];
    mapA.forEach(function (a, id) {
      const b = mapB.get(id);
      if (!b) { mineOnly.push(a); return; }
      const am = a.min || 0;
      const bm = b.min || 0;
      common.push({
        appid: id,
        name: a.name || b.name || 'App ' + id,
        mine: am,
        theirs: bm,
        diff: am - bm
      });
    });
    mapB.forEach(function (b, id) { if (!mapA.has(id)) theirsOnly.push(b); });

    const union = mapA.size + mapB.size - common.length;
    const commonMins = common.reduce(function (s, c) { return s + c.mine + c.theirs; }, 0);
    const topDiffs = common.filter(function (c) { return Math.abs(c.diff) >= minDiff; })
      .sort(function (x, y) { return Math.abs(y.diff) - Math.abs(x.diff); })
      .slice(0, topN);
    const ratio = function (n, d) { return d > 0 ? n / d : 0; };

    return {
      common: common,
      mineOnly: mineOnly,
      theirsOnly: theirsOnly,
      topDiffs: topDiffs,
      stats: {
        commonCount: common.length,
        myCount: mapA.size,
        theirCount: mapB.size,
        union: union,
        jaccard: ratio(common.length, union),
        coverMine: ratio(common.length, mapA.size),
        coverTheirs: ratio(common.length, mapB.size),
        commonMins: commonMins,
        myMins: myMins,
        theirMins: theirMins
      }
    };
  }

  /* 对比对象输入：SteamID64 / 个性 ID / 主页链接 / 整条 URL */
  function parseTargetInput(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return null;
    if (/^\d{17}$/.test(s)) return { kind: 'id', value: s };
    const path = s.replace(/^https?:\/\/(?:www\.)?steamcommunity\.com/i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '');
    const byId = /^\/?profiles\/(\d{17})$/i.exec(path);
    if (byId) return { kind: 'id', value: byId[1] };
    const byVanity = /^\/?id\/([^/]+)$/i.exec(path);
    if (byVanity) return { kind: 'vanity', value: decodeURIComponent(byVanity[1]) };
    if (/^[A-Za-z0-9_.-]{2,64}$/.test(s)) return { kind: 'vanity', value: s };
    return null;
  }

  function formatHours(min) {
    if (!(min > 0)) return '0';
    const h = Math.round(min / 6) / 10;
    return String(h);
  }

  /* 对比条用短刻度：不足 1 小时显示分钟，避免「0h」看起来像没玩 */
  function shortHours(min) {
    if (!(min > 0)) return '0';
    if (min < 60) return min + 'm';
    return formatHours(min) + 'h';
  }

  function formatStamp(ts) {
    if (!ts) return '—';
    try {
      const d = new Date(ts * 1000);
      return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
    } catch (e) { return '—'; }
  }

  const SHOWCASE = { profile: null, sec: null, cfg: null, apps: null, loading: false, loaded: false, error: '', selected: 0, observer: null };

  /* 对比状态：独立于展柜，切视图不丢结果 */
  const PEER = {
    steamid: '', name: '', avatar: '', mine: null, theirs: null, result: null,
    loading: false, step: '', error: '', picker: false
  };

  function libraryKey(steamid) { return LIB_KEY_PREFIX + steamid; }

  function wideChain(app) {
    const base = 'https://cdn.akamai.steamstatic.com/steam/apps/' + app.appid + '/';
    const chain = [];
    if (app.header) chain.push(app.header);
    chain.push(base + 'header.jpg', base + 'capsule_616x353.jpg', base + 'library_600x900.jpg', base + 'capsule_231x87.jpg');
    if (app.capsule) chain.push(app.capsule);
    return chain.filter(function (v, i, arr) { return v && arr.indexOf(v) === i; });
  }

  function imageChain(app) {
    const base = 'https://cdn.akamai.steamstatic.com/steam/apps/' + app.appid + '/';
    const chain = [base + 'library_600x900.jpg', base + 'header.jpg', base + 'capsule_231x87.jpg'];
    if (app.header) chain.unshift(app.header);
    if (app.capsule) chain.push(app.capsule);
    return chain.filter(function (v, i, arr) { return v && arr.indexOf(v) === i; });
  }

  function imgWithChain(chain, alt) {
    const list = (chain || []).slice();
    const img = el('img');
    img.alt = alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    let idx = 0;
    img.addEventListener('error', function onErr() {
      idx++;
      if (idx < list.length) { img.src = list[idx]; return; }
      img.removeEventListener('error', onErr);
      if (!img.parentNode || img.parentNode.querySelector('.spbsc-ph')) return;
      img.parentNode.appendChild(el('span', 'spbsc-ph', String(alt || '?').slice(0, 1)));
    });
    img.src = list[0] || '';
    return img;
  }

  function enrichCovers() {
    if (SHOWCASE.enriching) return;
    SHOWCASE.enriching = true;
    const limit = SHOWCASE.cfg.view === 'shelf' ? 18 : SHOWCASE.cfg.count;
    const targets = SHOWCASE.apps.slice(0, limit).filter(function (a) { return !a.genres && !a.dev; }).slice(0, 16);
    let cursor = 0;
    const worker = async function () {
      while (cursor < targets.length) {
        const app = targets[cursor++];
        try {
          const fresh = await loadAppDetail(app);
          const i = SHOWCASE.apps.findIndex(function (a) { return a.appid === app.appid; });
          if (i >= 0) SHOWCASE.apps[i] = fresh;
          const nodes = qa('[data-appid="' + app.appid + '"]', SHOWCASE.sec);
          nodes.forEach(function (node) {
            const img = node.querySelector('img');
            if (img && fresh.header && img.src !== fresh.header) img.src = fresh.header;
            const b = node.querySelector('b');
            if (b && fresh.name) b.textContent = fresh.name;
          });
        } catch (e) { /* 单个失败保留占位 */ }
        await sleep(220);
      }
    };
    const jobs = [];
    const n = Math.min(3, targets.length);
    for (let i = 0; i < n; i++) jobs.push(worker());
    Promise.all(jobs).then(function () { SHOWCASE.enriching = false; });
  }

  /* Steam Web API（可选加速；Key 只存本机 localStorage，不上传、不写进 DOM 之外的地方） */
  const APIKEY_KEY = 'spb_apikey_v1';
  const API_BASE = 'https://api.steampowered.com';

  function readApiKey() {
    const v = readJson(APIKEY_KEY);
    return typeof v === 'string' ? v : '';
  }

  function saveApiKey(key) {
    const k = String(key || '').trim();
    try {
      if (k) writeJson(APIKEY_KEY, k);
      else localStorage.removeItem(APIKEY_KEY);
    } catch (e) { /* 隐私模式 */ }
  }

  function apiUrl(path, params, key) {
    const qs = Object.keys(params || {}).map(function (k) {
      return k + '=' + encodeURIComponent(params[k]);
    });
    if (key) qs.push('key=' + encodeURIComponent(key));
    return API_BASE + path + '?' + qs.join('&');
  }

  function apiGet(path, params) {
    const key = readApiKey();
    if (!key) return Promise.reject(new Error('未配置 API Key'));
    return reqText(apiUrl(path, params, key), { channel: 'api', timeout: 12000 }).then(function (res) {
      if (!res.ok) throw new Error(res.status ? ('API HTTP ' + res.status) : (res.err || 'API 请求失败'));
      return JSON.parse(res.text);
    });
  }

  /* 响应 → 内部结构（纯函数，便于离线测试） */
  function mapApiGames(json) {
    const games = (json && json.response && json.response.games) || [];
    return games.map(function (g) {
      return {
        appid: Number(g.appid),
        min: Number(g.playtime_forever) || 0,
        lastPlayed: Number(g.rtime_last_played) || 0,
        name: g.name || ('App ' + g.appid)
      };
    }).filter(function (g) { return g.appid > 0 && g.min > 0; })
      .sort(function (a, b) { return b.min - a.min || b.lastPlayed - a.lastPlayed; });
  }

  function mapApiFriends(friendList, players) {
    const map = {};
    (players || []).forEach(function (p) { map[String(p.steamid)] = p; });
    const friends = (friendList && friendList.friendslist && friendList.friendslist.friends) || [];
    return friends.map(function (f) {
      const p = map[String(f.steamid)] || {};
      const online = Number(p.personastate) > 0;
      return {
        steamid: String(f.steamid),
        miniprofile: '',
        name: p.personaname || '好友 ' + String(f.steamid).slice(-4),
        state: !online ? 'offline' : (p.gameid ? 'ingame' : 'online'),
        game: p.gameextrainfo || '',
        lastSeenMinutes: online ? 0 : null,
        avatar: p.avatarfull || p.avatarmedium || p.avatar || '',
        href: '/profiles/' + f.steamid + '/'
      };
    });
  }

  async function apiLibrary(steamid) {
    const json = await apiGet('/IPlayerService/GetOwnedGames/v1/', {
      steamid: steamid,
      include_appinfo: 1,
      include_played_free_games: 1
    });
    const list = mapApiGames(json);
    if (!list.length) throw new Error('API 未返回游戏');
    return list;
  }

  async function apiFriendList(selfId) {
    const list = await apiGet('/ISteamUser/GetFriendList/v1/', { steamid: selfId, relationship: 'friend' });
    const ids = ((list.friendslist && list.friendslist.friends) || [])
      .map(function (f) { return String(f.steamid); }).slice(0, 200);
    if (!ids.length) return [];
    let players = [];
    for (let i = 0; i < ids.length; i += 100) {
      const sum = await apiGet('/ISteamUser/GetPlayerSummaries/v2/', { steamids: ids.slice(i, i + 100).join(',') });
      players = players.concat((sum.response && sum.response.players) || []);
      if (i + 100 < ids.length) await sleep(220);
    }
    return mapApiFriends(list, players);
  }

  async function validateApiKey(key, selfId) {
    const res = await reqText(apiUrl('/ISteamUser/GetPlayerSummaries/v2/', { steamids: selfId }, key), { channel: 'api', timeout: 12000 });
    if (res.status === 401 || res.status === 403) throw new Error('Key 无效或被拒绝');
    if (!res.ok) throw new Error(res.err || ('HTTP ' + res.status));
    const json = JSON.parse(res.text);
    const ps = (json.response && json.response.players) || [];
    if (!ps.length) throw new Error('未返回玩家信息');
    return ps[0];
  }

  /* 游戏库：v3 缓存存全量（展柜与对比共用同一份） */
  const libMem = {};

  /** 命名空间 LRU：库缓存键前缀 LIB_KEY_PREFIX，LRU 表键 = spb_lib_lru_v1（CACHE.lru 内部生成） */
  function touchLibraryLru(steamid) {
    const dropped = CACHE.lru('lib', steamid, LIB_KEEP, LIB_KEY_PREFIX);
    dropped.forEach(function (id) { delete libMem[id]; });
  }

  function cachedLibrary(steamid) {
    if (libMem[steamid]) return libMem[steamid];
    const apps = CACHE.fresh(libraryKey(steamid), LIB_TTL);
    if (!Array.isArray(apps) || !apps.length) return null;
    libMem[steamid] = apps;
    return apps;
  }

  const libInflight = {};

  async function libraryOf(steamid, force) {
    const id = String(steamid || '');
    if (!/^\d{17}$/.test(id)) throw new Error('无效的 SteamID');
    if (!force) {
      const hit = cachedLibrary(id);
      if (hit) { touchLibraryLru(id); return hit; }
    }
    // 同一份库并发请求合并：切视图 / 双入口同时触发时只发一次
    if (libInflight[id]) return libInflight[id];
    const job = (async function () {
      let list = null;
      // 有 Key 先走 API（< 200 KB），失败再回落 14 MB 的公开列表页
      if (readApiKey()) {
        try {
          list = await apiLibrary(id);
        } catch (e) { list = null; }
      }
      if (!list) {
        const res = await reqText('/profiles/' + id + '/games/?tab=all&sort=playtime', { channel: 'html', timeout: 25000 });
        if (!res.ok) throw new Error(res.err || ('HTTP ' + res.status));
        const text = res.text;
        list = parseLibraryBlob(text, null);
        // 空结果分不清「真没游戏」还是「被限流/未公开」，按失败处理
        if (!list.length) throw new Error('未读到游戏数据');
      }
      libMem[id] = list;
      CACHE.write(libraryKey(id), list);
      touchLibraryLru(id);
      return list;
    })();
    libInflight[id] = job;
    try {
      return await job;
    } finally {
      delete libInflight[id];
    }
  }

  /* 我是谁：他人主页上 g_steamID 是登录者，g_rgProfileData.steamid 才是页主 */
  function resolveSelfSteamId() {
    const g = window.g_steamID;
    if (typeof g === 'string' && /^\d{17}$/.test(g)) return g;
    const a = q('#global_actions a[href*="/profiles/"], #global_actions a[href*="/id/"]');
    if (a) {
      const parsed = parseTargetInput(a.getAttribute('href') || '');
      if (parsed && parsed.kind === 'id') return parsed.value;
    }
    return '';
  }

  async function resolveVanity(vanity) {
    const res = await reqText('/id/' + encodeURIComponent(vanity) + '/?xml=1', { channel: 'html', timeout: 10000 });
    if (!res.ok) throw new Error(res.err || ('HTTP ' + res.status));
    const xml = res.text;
    const m = /<steamID64>(\d{17})<\/steamID64>/.exec(xml);
    if (!m) throw new Error('无法解析该 ID');
    return m[1];
  }

  async function fetchLibrary(profile, limit) {
    const list = await libraryOf(profile && profile.steamid, false);
    return limit == null ? list : list.slice(0, limit);
  }

  const detailCache = {};

  function appDetailKey(appid) { return 'spb_app_' + appid; }

  function mergeDetail(app, d) {
    return Object.assign({}, app, {
      name: d.name || app.name || 'App ' + app.appid,
      header: d.header_image || app.header || '',
      capsule: d.capsule_image || app.capsule || '',
      genres: d.genres ? d.genres.map(function (g) { return g.description; }).join(' · ') : '',
      dev: d.developers ? d.developers.slice(0, 2).join(' / ') : '',
      pub: d.publishers ? d.publishers.slice(0, 2).join(' / ') : '',
      release: d.release_date ? d.release_date.date : '',
      achTotal: d.achievements ? d.achievements.total : 0
    });
  }

  async function loadAppDetail(app) {
    if (app.genres || app.dev) return app;
    if (detailCache[app.appid]) return detailCache[app.appid];
    const cached = CACHE.read(appDetailKey(app.appid));
    if (cached && cached.data && Date.now() - cached.ts < 30 * 24 * 3600 * 1000) {
      const merged = mergeDetail(app, cached.data);
      detailCache[app.appid] = merged;
      return merged;
    }
    const url = 'https://store.steampowered.com/api/appdetails?appids=' + app.appid + '&l=schinese';
    const res = await reqText(url, { channel: 'store', timeout: 12000 });
    if (!res.ok) throw new Error(res.err || ('HTTP ' + res.status));
    const json = JSON.parse(res.text);
    const entry = json[String(app.appid)];
    if (!entry || !entry.success) throw new Error('无详情');
    CACHE.write(appDetailKey(app.appid), entry.data);
    const merged = mergeDetail(app, entry.data);
    detailCache[app.appid] = merged;
    return merged;
  }

  async function ensureLibrary(force) {
    const profile = SHOWCASE.profile;
    if (!profile || SHOWCASE.loading) return;
    if (!force) {
      const hit = cachedLibrary(profile.steamid);
      if (hit) {
        SHOWCASE.apps = hit;
        SHOWCASE.error = '';
        SHOWCASE.loaded = true;
        renderShowcase();
        return;
      }
    }
    SHOWCASE.loading = true;
    SHOWCASE.error = '';
    renderShowcase();
    try {
      SHOWCASE.apps = await libraryOf(profile.steamid, force);
    } catch (e) {
      SHOWCASE.error = String(e && e.message ? e.message : e);
    }
    SHOWCASE.loading = false;
    SHOWCASE.loaded = true;
    renderShowcase();
  }

  function showcaseEmpty(text, actionText, onAction) {
    const box = el('div', 'spbsc-empty');
    box.appendChild(el('span', null, text));
    if (actionText) {
      const b = el('button', 'spbsc-tool', actionText);
      b.type = 'button';
      b.addEventListener('click', onAction);
      box.appendChild(b);
    }
    return box;
  }

  /**
   * 加载骨架：按当前视图出同构占位（封面墙 3 列 / 书架每排 16 根盒脊），
   * 尺寸与真实陈列件一致，渲染完成不跳变。shimmer 复用既有 @keyframes spbSkel。
   */
  function showcaseSkeleton(view) {
    const box = el('div', 'spbsc-skel-box');
    if (view === 'shelf') {
      const shelf = el('div', 'spbsc-shelf');
      for (let r = 0; r < 2; r++) {
        const wrap = el('div', 'spbsc-rowwrap');
        const row = el('div', 'spbsc-row');
        for (let i = 0; i < SHELF_PER_ROW; i++) row.appendChild(el('span', 'spbsc-skel-spine'));
        wrap.appendChild(row);
        wrap.appendChild(el('div', 'spbsc-wood'));
        shelf.appendChild(wrap);
      }
      box.appendChild(shelf);
    } else if (view === 'icon') {
      const launch = el('div', 'spbsc-launch');
      const n = Math.max(1, SHOWCASE.cfg.count || 12);
      for (let i = 0; i < n; i++) {
        const tile = el('span', 'spbsc-skel-tile');
        tile.appendChild(el('span', 'spbsc-skel-ic'));
        tile.appendChild(el('span', 'spbsc-skel-nm'));
        launch.appendChild(tile);
      }
      box.appendChild(launch);
    } else {
      const wall = el('div', 'spbsc-wall');
      const n = Math.max(1, SHOWCASE.cfg.count || 12);
      for (let i = 0; i < n; i++) wall.appendChild(el('span', 'spbsc-skel-cover'));
      box.appendChild(wall);
    }
    return box;
  }

  function renderShowcase() {
    const sec = SHOWCASE.sec;
    if (!sec) return;
    const cfg = SHOWCASE.cfg;
    const body = sec.querySelector('.spbsc-body');
    const sub = sec.querySelector('.spbsc-sub');
    const tools = sec.querySelector('.spbsc-tools');
    body.textContent = '';
    tools.textContent = '';
    sec.classList.toggle('spbsc-off', !cfg.enabled);
    const view = cfg.view;
    sub.textContent = !cfg.enabled ? '已关闭'
      : view === 'compare'
        ? (PEER.result ? '共同 ' + PEER.result.stats.commonCount + ' 款' : (PEER.loading ? '对比中' : '和好友比库'))
        : view === 'wall'
          ? (SHOWCASE.apps ? '最常游玩 · ' + Math.min(cfg.count, SHOWCASE.apps.length) + ' 款' : '最常游玩')
          : view === 'icon'
            ? (SHOWCASE.apps ? '图标台 · ' + Math.min(cfg.count, SHOWCASE.apps.length) + ' 款' : '图标台')
            : (SHOWCASE.apps ? '书架 · ' + Math.min(32, SHOWCASE.apps.length) + ' 款' : '书架');

    const toolsDef = [];
    if (cfg.enabled) {
      toolsDef.push({ t: '封面墙', on: view === 'wall', cls: 'spbsc-wall-btn', fn: function () { setView('wall'); } });
      toolsDef.push({ t: '游戏架', on: view === 'shelf', cls: 'spbsc-shelf-btn', fn: function () { setView('shelf'); } });
      toolsDef.push({ t: '图标', on: view === 'icon', cls: 'spbsc-icon-btn', fn: function () { setView('icon'); } });
      if (cfg.compareOn) {
        toolsDef.push({ t: '对比', on: view === 'compare', cls: 'spbsc-cmp-btn', fn: function () { setView('compare'); } });
      }
      toolsDef.push({ t: '↑', cls: 'spbsc-up', title: '上移展柜', fn: function () { setCfg({ position: Math.max(0, cfg.position - 1) }); } });
      toolsDef.push({ t: '↓', cls: 'spbsc-down', title: '下移展柜', fn: function () { setCfg({ position: cfg.position + 1 }); } });
      toolsDef.push({ t: '设置', cls: 'spbsc-cfg', fn: function () { toggleSettings(); } });
      toolsDef.push({ t: '×', cls: 'spbsc-x', title: '关闭展柜', fn: function () { setCfg({ enabled: false }); } });
    } else {
      toolsDef.push({ t: '开启展柜', cls: 'spbsc-on', fn: function () { setCfg({ enabled: true }); } });
      // 展柜关掉时也必须留「设置」：徽章 / 成就的总开关只在这里，否则会变成死路
      toolsDef.push({ t: '设置', cls: 'spbsc-cfg', fn: function () { toggleSettings(); } });
    }
    toolsDef.forEach(function (d) {
      const b = el('button', 'spbsc-tool ' + d.cls + (d.on ? ' is-on' : ''), d.t);
      b.type = 'button';
      if (d.title) b.title = d.title;
      b.addEventListener('click', d.fn);
      tools.appendChild(b);
    });

    if (!cfg.enabled) {
      return;
    }
    if (view === 'compare') {
      // 对比渲染失败也必须留住文案，不能清空 body 后空白（历史 bug：整块「闪一下没了」）
      try {
        body.appendChild(renderCompare());
      } catch (e) {
        body.appendChild(showcaseEmpty('对比渲染失败：' + String(e && e.message ? e.message : e), '重试', function () {
          ensureCompare(true);
        }));
      }
      return;
    }
    if (SHOWCASE.loading) {
      body.appendChild(showcaseSkeleton(view));
      body.appendChild(el('div', 'spbsc-note', '正在读取游戏库…（首次约 14 MB，之后走缓存）'));
      return;
    }
    if (SHOWCASE.error) {
      body.appendChild(showcaseEmpty('读取失败：' + SHOWCASE.error, '重试', function () { ensureLibrary(true); }));
      return;
    }
    if (!SHOWCASE.apps || !SHOWCASE.apps.length) {
      // 懒加载尚未触发 ≠ 没有数据：observer 还没跑就别下「暂无」结论
      body.appendChild(SHOWCASE.loaded
        ? showcaseEmpty('暂无可展示的游戏', '重新读取', function () { ensureLibrary(true); })
        : showcaseEmpty('滚动到此处时自动读取游戏库', '立即读取', function () { ensureLibrary(true); }));
      return;
    }

    body.appendChild(view === 'wall' ? renderWall() : view === 'icon' ? renderIcon() : renderShelf());
    body.appendChild(buildBox());
    if (typeof requestIdleCallback === 'function') requestIdleCallback(function () { enrichCovers(); }, { timeout: 1500 });
    else setTimeout(enrichCovers, 600);
  }

  function renderWall() {
    const apps = SHOWCASE.apps.slice(0, SHOWCASE.cfg.count);
    const wall = el('div', 'spbsc-wall');
    apps.forEach(function (a, i) {
      const card = el('button', 'spbsc-cover');
      card.type = 'button';
      card.title = a.name;
      card.dataset.appid = String(a.appid);
      if (i < 3) card.appendChild(el('span', 'spbsc-rank', '#' + (i + 1)));
      card.appendChild(imgWithChain(wideChain(a), a.name));
      const ov = el('span', 'spbsc-cover-ov');
      ov.appendChild(el('b', null, a.name));
      ov.appendChild(el('i', null, formatHours(a.min) + ' 小时'));
      card.appendChild(ov);
      card.addEventListener('click', function () { openBox(a); });
      // v1.22.0 指针跟随侧倾（对齐 GameVault gv-card）：角度只写 CSS 变量，
      // 纯函数 tiltDeg 算角（上限 5°），离开归零让 transition 收回
      card.addEventListener('mousemove', function (e) {
        const t = tiltDeg(card.getBoundingClientRect(), e.clientX, e.clientY, 5);
        card.style.setProperty('--spb-tilt-x', t.x.toFixed(2) + 'deg');
        card.style.setProperty('--spb-tilt-y', t.y.toFixed(2) + 'deg');
      });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--spb-tilt-x', '0deg');
        card.style.setProperty('--spb-tilt-y', '0deg');
      });
      wall.appendChild(card);
    });
    return wall;
  }

  function renderShelf() {
    const apps = SHOWCASE.apps.slice(0, 32);
    const shelf = el('div', 'spbsc-shelf');
    for (let start = 0; start < apps.length; start += SHELF_PER_ROW) {
      const chunk = apps.slice(start, start + SHELF_PER_ROW);
      const wrap = el('div', 'spbsc-rowwrap');
      const row = el('div', 'spbsc-row');
      chunk.forEach(function (a, i) {
        // v1.22.0 slot/case 两层（对齐 GameVault gv-shelf-slot/case）：
        // slot 持尺寸 + 倒影 + 光斑，spine 只做裁切与侧身
        const slot = el('div', 'spbsc-slot');
        const spine = el('button', 'spbsc-spine');
        spine.type = 'button';
        spine.dataset.appid = String(a.appid);
        spine.title = a.name + ' · ' + formatHours(a.min) + ' 小时';
        if (SHOWCASE.selected === a.appid) spine.classList.add('spbsc-sel');
        spine.appendChild(imgWithChain(imageChain(a), a.name));
        spine.appendChild(el('span', 'spbsc-spine-t', a.name));
        // 底部色标：appid 决定色相（同款恒定），只留一条 3px 色标
        const foot = el('i', 'spbsc-spine-foot');
        foot.style.background = shelfAccent(a.appid);
        spine.appendChild(foot);
        // v1.22.0 脊顶色标：与底部同色，高光镜像（顶盖 + 底托才像实体盒）
        const cap = el('i', 'spbsc-spine-cap');
        cap.style.background = shelfAccent(a.appid);
        spine.appendChild(cap);
        spine.addEventListener('click', function () { openBox(a); });
        slot.appendChild(spine);
        // 悬停绕底边侧身：rotateY 跟随指针横向位置（上限 4°），盒底留在木板上
        slot.addEventListener('mousemove', function (e) {
          const t = tiltDeg(slot.getBoundingClientRect(), e.clientX, e.clientY, 4);
          slot.style.setProperty('--spb-shelf-tilt', t.y.toFixed(2) + 'deg');
        });
        slot.addEventListener('mouseenter', function () { mountReflect(slot, spine); });
        slot.addEventListener('mouseleave', function () {
          slot.style.setProperty('--spb-shelf-tilt', '0deg');
          unmountReflect(slot);
        });
        row.appendChild(slot);
      });
      wrap.appendChild(row);
      wrap.appendChild(el('div', 'spbsc-wood'));
      shelf.appendChild(wrap);
    }
    return shelf;
  }

  /** v1.22.0 倒影挂载：只在悬停时建 DOM（全库每盒挂一张会吃光显存）；
      复用盒脊同一张封面（缓存命中零出网），离开即摘（unmountReflect） */
  function mountReflect(slot, spine) {
    if (!slot.querySelector('.spbsc-reflect')) {
      const img = spine.querySelector('img');
      const src = img && (img.currentSrc || img.src);
      if (src) {
        const rf = el('div', 'spbsc-reflect');
        const im = el('img');
        im.alt = '';
        im.src = src;
        rf.appendChild(im);
        slot.appendChild(rf);
      }
    }
    if (!slot.querySelector('.spbsc-spot')) slot.appendChild(el('div', 'spbsc-spot'));
  }

  function unmountReflect(slot) {
    const rf = slot.querySelector('.spbsc-reflect');
    if (rf && rf.parentNode) rf.parentNode.removeChild(rf);
    const sp = slot.querySelector('.spbsc-spot');
    if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
  }

  /** v1.22.0 图标台（对齐 GameVault 启动台 gv-launch-*）：方形托板 + 单行名称。
      ★ 公开游戏列表拿不到 icon_hash（客户端 appStore 口径）→ 托板图用 wideChain
        横版封面中心方裁（object-fit:cover，与封面墙同 URL 缓存命中零新增请求）。
      ★ 单击 = 打开游戏盒（与封面墙/书架同口径）；名称用 b 以便 enrichCovers 刷新。 */
  function renderIcon() {
    const apps = SHOWCASE.apps.slice(0, SHOWCASE.cfg.count);
    const launch = el('div', 'spbsc-launch');
    apps.forEach(function (a) {
      const tile = el('button', 'spbsc-ltile');
      tile.type = 'button';
      tile.dataset.appid = String(a.appid);
      tile.title = a.name + ' · ' + formatHours(a.min) + ' 小时 · 点击查看游戏盒';
      const plate = el('span', 'spbsc-licon');
      plate.appendChild(imgWithChain(wideChain(a), a.name));
      const play = el('span', 'spbsc-lplay', '⋯');
      play.setAttribute('aria-hidden', 'true');
      plate.appendChild(play);
      tile.appendChild(plate);
      tile.appendChild(el('b', 'spbsc-lname', a.name));
      tile.addEventListener('click', function () { openBox(a); });
      launch.appendChild(tile);
    });
    return launch;
  }

  /* ---------------------------- 对比视图 ---------------------------- */

  function pageOwnerName() {
    const n = q('.actual_persona_name');
    const t = n ? n.textContent.trim() : '';
    return t || (SHOWCASE.profile && SHOWCASE.profile.personaname) || '';
  }

  function pageOwnerAvatar() {
    const img = q('.profile_header .playerAvatar img, .profile_header img.profile_avatar');
    return img ? (img.getAttribute('src') || '') : '';
  }

  function selfName() {
    const p = q('#account_pulldown');
    const t = p ? p.textContent.replace(/\s+/g, ' ').trim() : '';
    return t || '我';
  }

  function setPeer(steamid, name, avatar) {
    PEER.steamid = String(steamid || '');
    PEER.name = name || '';
    PEER.avatar = avatar || '';
    PEER.mine = null;
    PEER.theirs = null;
    PEER.result = null;
    PEER.error = '';
  }

  async function ensureCompare(force) {
    if (PEER.loading) return;
    const self = resolveSelfSteamId();
    if (!self) { PEER.error = '登录 Steam 后才能和自己对比'; renderShowcase(); return; }
    if (!PEER.steamid) {
      const owner = SHOWCASE.profile && SHOWCASE.profile.steamid;
      if (owner && owner !== self) setPeer(owner, pageOwnerName(), pageOwnerAvatar());
      else { PEER.picker = true; renderShowcase(); return; }
    }
    if (PEER.steamid === self) {
      setPeer('');
      PEER.error = '这是你自己，换个人吧';
      PEER.picker = true;
      renderShowcase();
      return;
    }
    // 已有结果：切视图来回不重新抓，也不闪加载态
    if (PEER.result && !force) { renderShowcase(); return; }
    const fast = !!readApiKey();
    PEER.loading = true;
    PEER.error = '';
    PEER.step = fast ? '正在通过 API 读取我的游戏库…' : '正在读取我的游戏库…（首次约 14 MB）';
    renderShowcase();
    try {
      PEER.mine = await libraryOf(self, force);
      PEER.step = (fast ? '正在通过 API 读取' : '正在读取') + (PEER.name || '对方') + '的游戏库…';
      renderShowcase();
      PEER.theirs = await libraryOf(PEER.steamid, force);
      PEER.result = compareLibraries(PEER.mine, PEER.theirs, {});
    } catch (e) {
      PEER.error = String(e && e.message ? e.message : e);
    }
    PEER.loading = false;
    PEER.step = '';
    renderShowcase();
  }

  async function pickPeer(raw) {
    if (PEER.loading) return;
    const parsed = parseTargetInput(raw);
    if (!parsed) { PEER.error = '无法识别这个 ID 或链接'; renderShowcase(); return; }
    let id = parsed.value;
    if (parsed.kind === 'vanity') {
      PEER.loading = true;
      PEER.step = '正在解析 ID…';
      renderShowcase();
      try {
        id = await resolveVanity(parsed.value);
      } catch (e) {
        PEER.loading = false;
        PEER.step = '';
        PEER.error = '解析 ID 失败：' + String(e && e.message ? e.message : e);
        renderShowcase();
        return;
      }
      PEER.loading = false;
      PEER.step = '';
    }
    if (id === resolveSelfSteamId()) {
      setPeer('');
      PEER.error = '这是你自己，换个人吧';
      PEER.picker = true;
      renderShowcase();
      return;
    }
    setPeer(id, '', '');
    ensureCompare(false);
  }

  function pickFriend(f) {
    if (!f) return;
    if (/^\d{17}$/.test(f.steamid || '')) {
      setPeer(f.steamid, f.name, f.avatar);
      ensureCompare(false);
      return;
    }
    pickPeer(f.href || '');
  }

  function cmpSide(name, href, count, mins, who) {
    const box = el('div', 'spbsc-cmp-side ' + who);
    const a = el('a', 'spbsc-cmp-name', name || '未知');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    box.appendChild(a);
    box.appendChild(el('span', 'spbsc-cmp-num', count + ' 款 · ' + formatHours(mins) + 'h'));
    if (who === 'spbsc-peer') {
      const sw = el('button', 'spbsc-cmp-swap', '换人');
      sw.type = 'button';
      sw.addEventListener('click', function () {
        PEER.picker = true;
        renderShowcase();
      });
      box.appendChild(sw);
    }
    return box;
  }

  function barLine(label, min, max, who) {
    const line = el('div', 'spbsc-bar-line ' + who);
    line.appendChild(el('em', null, label));
    const track = el('span', 'spbsc-bar-track');
    const fill = el('i', 'spbsc-bar-fill');
    fill.style.width = Math.max(2, Math.round((min / max) * 100)) + '%';
    track.appendChild(fill);
    line.appendChild(track);
    line.appendChild(el('b', null, shortHours(min)));
    return line;
  }

  function diffRow(c, max) {
    const row = el('div', 'spbsc-diff');
    const hd = el('div', 'spbsc-diff-hd');
    hd.appendChild(el('b', null, c.name));
    hd.appendChild(el('i', 'spbsc-diff-d ' + (c.diff > 0 ? 'spbsc-me' : 'spbsc-peer'),
      (c.diff > 0 ? '你多 ' : '对方多 ') + formatHours(Math.abs(c.diff)) + ' 小时'));
    row.appendChild(hd);
    row.appendChild(barLine('我', c.mine, max, 'spbsc-me'));
    row.appendChild(barLine('他', c.theirs, max, 'spbsc-peer'));
    return row;
  }

  function ownStrip(title, list, who) {
    const box = el('div', 'spbsc-own ' + who);
    const hd = el('div', 'spbsc-own-hd');
    hd.appendChild(el('b', null, title));
    hd.appendChild(el('span', null, list.length + ' 款'));
    box.appendChild(hd);
    const strip = el('div', 'spbsc-own-strip');
    list.slice(0, 6).forEach(function (a) {
      const cell = el('a', 'spbsc-own-c');
      cell.href = 'https://store.steampowered.com/app/' + a.appid + '/';
      cell.target = '_blank';
      cell.rel = 'noopener';
      cell.title = a.name + ' · ' + formatHours(a.min) + ' 小时';
      cell.appendChild(imgWithChain(wideChain(a), a.name));
      strip.appendChild(cell);
    });
    if (!list.length) strip.appendChild(el('span', 'spbsc-own-none', '无'));
    else if (list.length > 6) strip.appendChild(el('span', 'spbsc-own-more', '+' + (list.length - 6)));
    box.appendChild(strip);
    return box;
  }

  function buildPeerPicker() {
    const box = el('div', 'spbsc-pick');
    const hd = el('div', 'spbsc-pick-hd');
    hd.appendChild(el('b', null, '对比对象'));
    if (readApiKey()) hd.appendChild(el('span', 'spbsc-pick-api', 'API 加速'));
    box.appendChild(hd);

    const line = el('div', 'spbsc-pick-in');
    const input = el('input', 'spbsc-pick-input');
    input.type = 'text';
    input.placeholder = 'SteamID64 / 个性 ID / 主页链接';
    const go = el('button', 'spbsc-tool spbsc-pick-go', '对比');
    go.type = 'button';
    const submit = function () {
      const v = input.value.trim();
      if (v) pickPeer(v);
    };
    go.addEventListener('click', submit);
    input.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      submit();
    });
    line.appendChild(input);
    line.appendChild(go);
    box.appendChild(line);

    const isOwner = !!SHOWCASE.profile && SHOWCASE.profile.steamid === resolveSelfSteamId();
    const source = state.myFriends || (isOwner ? state.friendRaw : null) || [];
    const friends = rankFriends(source, state.levels, 12);
    if (!friends.length) {
      box.appendChild(el('div', 'spbsc-pick-note', '好友列表还没读到，可以直接粘贴 ID 或主页链接'));
      return box;
    }
    const grid = el('div', 'spbsc-faces');
    friends.forEach(function (f) {
      const b = el('button', 'spbsc-face');
      b.type = 'button';
      b.title = f.name;
      if (f.avatar) {
        const img = el('img');
        img.src = f.avatar;
        img.alt = f.name;
        img.loading = 'lazy';
        b.appendChild(img);
      } else {
        b.appendChild(el('span', 'spbsc-face-ph', String(f.name || '?').slice(0, 1)));
      }
      b.appendChild(el('em', null, f.name));
      if (f.state !== 'offline') {
        if (f.state === 'ingame') b.classList.add('spbsc-ingame');
        b.appendChild(el('i', 'spbsc-face-dot'));
      }
      b.addEventListener('click', function () { pickFriend(f); });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    return box;
  }

  function renderCompare() {
    const wrap = el('div', 'spbsc-cmp');
    const self = resolveSelfSteamId();
    if (!self) {
      wrap.appendChild(showcaseEmpty('登录 Steam 后才能和自己对比'));
      return wrap;
    }
    if (PEER.loading) {
      const box = el('div', 'spbsc-cmp-load');
      box.appendChild(el('div', 'spbsc-skel spbsc-skel-w'));
      box.appendChild(el('div', 'spbsc-skel'));
      box.appendChild(el('div', 'spbsc-cmp-step', PEER.step || '正在读取…'));
      wrap.appendChild(box);
      return wrap;
    }
    if (PEER.error) {
      wrap.appendChild(showcaseEmpty(PEER.error, PEER.steamid ? '重试' : '', function () { ensureCompare(true); }));
      wrap.appendChild(buildPeerPicker());
      return wrap;
    }
    if (!PEER.steamid || !PEER.result) {
      wrap.appendChild(showcaseEmpty('选一个好友，看看你们的游戏库有多像'));
      wrap.appendChild(buildPeerPicker());
      return wrap;
    }

    const st = PEER.result.stats;
    const hd = el('div', 'spbsc-cmp-hd');
    hd.appendChild(cmpSide(selfName(), '/profiles/' + self, st.myCount, st.myMins, 'spbsc-me'));

    const pct = Math.round(st.jaccard * 100);
    const ring = el('div', 'spbsc-ring');
    ring.style.background = 'conic-gradient(from -90deg,#5b89d6 0%,#9b72cb ' + pct + '%,rgba(255,255,255,.10) ' + pct + '%)';
    const inner = el('div', 'spbsc-ring-in');
    inner.appendChild(el('b', null, pct + '%'));
    inner.appendChild(el('em', null, '库重合'));
    ring.appendChild(inner);
    hd.appendChild(ring);

    hd.appendChild(cmpSide(PEER.name || '对方', '/profiles/' + PEER.steamid, st.theirCount, st.theirMins, 'spbsc-peer'));
    wrap.appendChild(hd);

    const say = el('div', 'spbsc-cmp-say');
    say.appendChild(el('b', null, '共同 ' + st.commonCount + ' 款'));
    const minsEl = el('span', null, '合计 ' + formatHours(st.commonMins) + 'h');
    minsEl.title = '共同游戏的双方累计时长之和';
    say.appendChild(minsEl);
    say.appendChild(el('span', null, '占你的库 ' + Math.round(st.coverMine * 100) + '%'));
    say.appendChild(el('span', null, '占他的库 ' + Math.round(st.coverTheirs * 100) + '%'));
    wrap.appendChild(say);

    if (PEER.result.topDiffs.length) {
      const sec = el('div', 'spbsc-cmp-sec');
      sec.appendChild(el('h4', 'spbsc-cmp-h', '时长差 Top ' + PEER.result.topDiffs.length));
      const max = PEER.result.topDiffs.reduce(function (m, c) { return Math.max(m, c.mine, c.theirs); }, 1);
      PEER.result.topDiffs.forEach(function (c) { sec.appendChild(diffRow(c, max)); });
      wrap.appendChild(sec);
    } else {
      wrap.appendChild(el('div', 'spbsc-cmp-say', '共同游戏的时长差距都很小，口味高度同步。'));
    }

    const owned = el('div', 'spbsc-owned');
    owned.appendChild(ownStrip('我独有', PEER.result.mineOnly, 'spbsc-me'));
    owned.appendChild(ownStrip('对方独有', PEER.result.theirsOnly, 'spbsc-peer'));
    wrap.appendChild(owned);

    wrap.appendChild(buildPeerPicker());
    return wrap;
  }

  function buildBarcode() {
    const bar = el('div', 'spbsc-barcode');
    for (let i = 0; i < 26; i++) bar.appendChild(el('i'));
    return bar;
  }

  function buildBox() {
    const box = el('div', 'spbsc-box');
    const inner = el('div', 'spbsc-box-in');
    inner.appendChild(el('div', 'spbsc-box-l'));
    inner.appendChild(el('div', 'spbsc-box-r'));
    box.appendChild(inner);

    const close = el('button', 'spbsc-box-close', '×');
    close.type = 'button';
    close.title = '收起游戏盒';
    close.addEventListener('click', function (ev) {
      ev.stopPropagation();
      closeBox();
    });
    box.appendChild(close);

    if (SHOWCASE.selected) {
      const app = SHOWCASE.apps.filter(function (a) { return a.appid === SHOWCASE.selected; })[0];
      if (app) {
        fillBox(box, app);
        // 重建（切视图 / 重新渲染）时保持「已展开」与书脊浮起一致
        box.classList.add('spbsc-open');
      }
    }
    return box;
  }

  function fillBox(box, app) {
    const left = box.querySelector('.spbsc-box-l');
    const right = box.querySelector('.spbsc-box-r');
    left.textContent = '';
    right.textContent = '';

    const idx = SHOWCASE.apps.findIndex(function (a) { return a.appid === app.appid; }) + 1;
    const eyebrow = el('div', 'spbsc-eyebrow');
    eyebrow.appendChild(el('span', null, "Collector's Archive"));
    eyebrow.appendChild(el('b', null, 'No.' + String(idx).padStart(2, '0')));
    left.appendChild(eyebrow);

    left.appendChild(el('h3', 'spbsc-box-title', app.name));

    const play = el('div', 'spbsc-play');
    play.appendChild(el('span', null, '总游戏时间'));
    play.appendChild(el('b', null, formatHours(app.min)));
    play.appendChild(el('em', null, '小时'));
    left.appendChild(play);

    const meta = el('dl', 'spbsc-meta');
    const pending = !app.genres && !app.dev;
    const dash = pending ? '读取中…' : '—';
    const rows = [
      ['最后运行', formatStamp(app.lastPlayed)],
      ['发行日期', app.release || dash],
      ['开发商', app.dev || dash],
      ['发行商', app.pub || dash],
      ['类型', app.genres || dash],
      ['成就', app.achTotal ? app.achTotal + ' 项（社区总数）' : dash]
    ];
    rows.forEach(function (r) {
      meta.appendChild(el('dt', null, r[0]));
      meta.appendChild(el('dd', null, r[1]));
    });
    left.appendChild(meta);

    const actions = el('div', 'spbsc-actions');
    const store = el('a', 'spbsc-btn', '打开商店页');
    store.href = 'https://store.steampowered.com/app/' + app.appid + '/';
    store.target = '_blank';
    store.rel = 'noopener noreferrer';
    actions.appendChild(store);
    const stats = el('a', 'spbsc-btn ghost', '查看统计');
    stats.href = 'https://steamcommunity.com/profiles/' + SHOWCASE.profile.steamid + '/stats/' + app.appid + '/achievements/';
    stats.target = '_blank';
    stats.rel = 'noopener noreferrer';
    actions.appendChild(stats);
    left.appendChild(actions);

    const disc = el('a', 'spbsc-disc');
    disc.href = store.href;
    disc.target = '_blank';
    disc.rel = 'noopener noreferrer';
    disc.title = '前往 Steam 商店';
    disc.appendChild(imgWithChain(imageChain(app), app.name));
    disc.appendChild(el('span', 'spbsc-disc-hole'));
    right.appendChild(disc);
    right.appendChild(el('div', 'spbsc-disc-cap', '点击盘面前往 Steam 商店'));
    right.appendChild(buildBarcode());
  }

  function markSelected(appid) {
    if (!SHOWCASE.sec) return;
    const id = Number(appid) || 0;
    qa('.spbsc-spine', SHOWCASE.sec).forEach(function (s) {
      s.classList.toggle('spbsc-sel', Number(s.dataset.appid) === id);
    });
  }

  function closeBox() {
    const box = SHOWCASE.sec && SHOWCASE.sec.querySelector('.spbsc-box');
    if (box) box.classList.remove('spbsc-open');
    SHOWCASE.selected = 0;
    markSelected(0);
  }

  function openBox(app) {
    if (!app || !SHOWCASE.sec) return;
    const box = SHOWCASE.sec.querySelector('.spbsc-box');
    if (!box) return;
    // 同一个游戏再点一次 = 收起（书脊与封面墙卡片都适用）
    if (box.classList.contains('spbsc-open') && SHOWCASE.selected === app.appid) {
      closeBox();
      return;
    }
    SHOWCASE.selected = app.appid;
    markSelected(app.appid);
    fillBox(box, app);
    box.classList.add('spbsc-open');
    loadAppDetail(app).then(function (fresh) {
      if (SHOWCASE.selected !== app.appid) return;
      const cur = SHOWCASE.sec.querySelector('.spbsc-box');
      if (cur && cur.classList.contains('spbsc-open')) fillBox(cur, fresh);
    }).catch(function () { /* 详情失败保留基础信息 */ });
  }

  /* ------------------------------------------------------------------ *
   * 通用展柜外壳（v1.9.0）
   * 游戏展柜与徽章展柜共用同一套骨架与位置语义，避免两套结构各自腐化。
   *   位置语义：0 = 最前；k = 第 k 个官方展柜之后；> 官方展柜数 = 最后
   *   （只数官方展柜，两个自定义展柜互不挤，刷新后位置不跳）
   * ------------------------------------------------------------------ */

  /**
   * 官方展柜（排除本脚本注入的自定义展柜）
   *
   * ★ v1.10.0 起统一用 `data-spb-sc="1"` 标记**所有**自定义展柜。
   *   原来写的是 `!s.dataset.spbsc && !s.dataset.spbb` —— 每加一个展柜就要改这里，
   *   漏改会让新展柜被当成官方展柜，位置语义当场失效。
   *   现在只认一个统一标记，新增展柜不必再动本函数。
   */
  function officialSections(area) {
    if (!area) return [];
    return qa('.profile_customization', area).filter(function (s) {
      return s.parentElement === area && !s.dataset.spbSc;
    });
  }

  function placeSection(sec, position) {
    const area = sec.parentElement;
    if (!area) return;
    const official = officialSections(area);
    const idx = Math.max(0, Math.min(Number(position) || 0, official.length + 1));
    let ref = null;
    if (idx <= 0) ref = official[0] || null;
    else if (idx <= official.length) ref = official[idx] || null;
    else ref = null;
    if (!ref || ref.parentElement !== area) area.appendChild(sec);
    else area.insertBefore(sec, ref);
  }

  /** 插入位置下拉选项（与 placeSection 语义一致） */
  function positionOptions(sec) {
    const official = officialSections(sec.parentElement).length;
    const opts = [];
    for (let i = 0; i <= official + 1; i++) {
      const label = i === 0 ? '最前' : (i > official ? '最后' : '第 ' + i + ' 个之后');
      opts.push({ value: i, label: label });
    }
    return opts;
  }

  /* ------------------------------------------------------------------ *
   * 徽章展柜（v1.9.0）
   * 数据源：公开徽章页 /profiles/<id>/badges/?sort=c&p=N（无公开 XML 端点）
   * 请求走 REQ 层（串行 + 1.2s 间隔 + 429 熔断），缓存走 CACHE 层（12h + stale 兜底）
   * ------------------------------------------------------------------ */

  const BADGE = {
    sec: null,
    cfg: null,
    community: [],
    game: [],
    pages: 0,
    maxPage: 1,
    total: 0,
    target: 0,
    loading: false,
    loaded: false,     // 首次读取是否已结束（区分「还没滚到」与「真没数据」）
    error: '',
    stale: false,
    inflight: null,
    observer: null,
    docClick: null     // 挂载期注册的全局点击监听（卸载时要一并摘掉）
  };

  const BADGE_PER_ROW = 8;

  function badgeCacheKey(steamid) { return BADGE_CACHE_PREFIX + steamid; }

  /**
   * 徽章页地址。`/profiles/<steamid>/badges/` 恒被 302 到 `/id/<vanity>/badges`（每页多一次往返），
   * 当前页本身就是 vanity 路径时直接沿用，省掉重定向。
   */
  function badgePageUrl(steamid, page) {
    const path = String(location.pathname || '').replace(/\/+$/, '');
    const base = /^\/id\/[^/]+$/.test(path) ? path : '/profiles/' + steamid;
    return base + '/badges/?sort=c&p=' + page + '&l=english';
  }

  function badgeSortLabel(sort) {
    const hit = BADGE_SORTS.filter(function (s) { return s.value === sort; })[0];
    return hit ? hit.label : 'XP 高→低';
  }

  /* ------------------------------------------------------------------ *
   * v1.19.0 等级框升级进度（badgeinfo 内，挂在 .persona_level 下方）
   * 数据源 = 徽章页第 1 页的 XP 区块。主页本身不带总 XP，所以这一项**必须**读一次徽章页；
   * 但与徽章展柜共用同一页响应（谁先抓到都回填另一方），12 小时缓存，稳态零额外请求。
   * ------------------------------------------------------------------ */
  /* ★ 缓存键升 v2（2026-12-12）：v1 解析器读的是不存在的 profile_xp_block_pad，
     落盘的缓存全是 { xp, need: null } —— 不换键的话修好解析器后 12 小时内仍显示「—」。 */
  const LVLXP_CACHE_KEY_PREFIX = 'spb_lvl_v2_';
  const LVLXP_TTL = 12 * 3600 * 1000;
  /** 第 1 页响应的内存复用窗口：展柜紧跟着要抓第 1 页时直接用，不再发一次 */
  const LVLXP_PAGE1_REUSE_MS = 60 * 1000;
  const LVLXP = { xp: null, need: null, pct: null, state: 'idle', page1: null, inflight: null }; // idle | loading | ready | error

  function levelCacheKey(steamid) { return LVLXP_CACHE_KEY_PREFIX + steamid; }

  function applyLevelXp(xp, need, pct) {
    LVLXP.xp = xp;
    LVLXP.need = need;
    LVLXP.pct = pct == null ? null : pct;
    LVLXP.state = 'ready';
    renderLevelXp();
  }

  /** 从徽章页 HTML 里读 XP 并落缓存；读不到返回 false（绝不写空缓存） */
  function noteLevelXp(html, steamid) {
    const r = parseBadgePageXp(html);
    if (!r || r.xp == null) return false;
    applyLevelXp(r.xp, r.need, r.pct);
    CACHE.write(levelCacheKey(steamid), { xp: r.xp, need: r.need, pct: r.pct });
    CACHE.lru('lvl', steamid, BADGE_KEEP, LVLXP_CACHE_KEY_PREFIX);
    return true;
  }

  /**
   * 保证升级进度有数据：新鲜缓存 → 直接用；展柜正在抓第 1 页 → 等它回填；
   * 否则自己抓一次第 1 页。失败时退回过期缓存；连过期缓存都没有 → 整块不显示（不留破占位）。
   */
  async function ensureLevelXp(steamid) {
    const sid = String(steamid || '');
    if (!sid || LVLXP.state === 'loading' || LVLXP.state === 'ready' || LVLXP.inflight) return;
    // v1.20.0：未配置 API Key 时不单独为升级进度发请求（进度算不出来，条也不显示）；
    // 徽章展柜抓到第 1 页仍会顺带回填总 XP，那条路径不受影响。
    if (!levelBarEnabled()) { renderLevelXp(); return; }
    const key = levelCacheKey(sid);
    const hit = CACHE.fresh(key, LVLXP_TTL);
    if (hit && hit.xp != null) { applyLevelXp(hit.xp, hit.need, hit.pct); return; }
    if (BADGE.inflight) {
      LVLXP.state = 'loading';
      renderLevelXp();
      try { await BADGE.inflight; } catch (e) { /* 下面按状态兜底 */ }
      if (LVLXP.state !== 'ready') LVLXP.state = 'error';
      renderLevelXp();
      return;
    }
    LVLXP.state = 'loading';
    renderLevelXp();
    const job = (async function () {
      const res = await reqText(badgePageUrl(sid, 1), { channel: 'html', timeout: 8000, gap: BADGE_PAGE_GAP, retries: 1 });
      if (res.ok) LVLXP.page1 = { ts: Date.now(), res: res };
      if (res.ok && noteLevelXp(res.text, sid)) return;
      // stale-while-error：XP 变化很慢，过期缓存仍比「不显示」有用
      const stale = CACHE.stale(key);
      if (stale && stale.xp != null) { applyLevelXp(stale.xp, stale.need, stale.pct); return; }
      LVLXP.state = 'error';
      renderLevelXp();
    })();
    LVLXP.inflight = job;
    try { await job; } finally { LVLXP.inflight = null; }
  }

  /**
   * v1.20.0：未配置 API Key 时升级进度算不出来 —— 还差值读不到，界面只剩一条空轨道 + 「升级进度 —」，
   * 看着像坏了一半。→ 无 Key 时整块隐藏（只留等级行与总 XP），不发额外请求。
   * 有 Key 时行为不变（读取中 shimmer / 读不到撤掉 / 满级鎏金）。
   */
  function levelBarEnabled() { return !!readApiKey(); }

  /** 设置面板里存 / 清 API Key 后同步等级框：清掉就撤条，存上就补读一次（不必刷新整页） */
  function refreshLevelXpBar() {
    renderLevelXp();
    const sid = SHOWCASE.profile && SHOWCASE.profile.steamid;
    if (levelBarEnabled() && sid && LVLXP.state !== 'ready' && LVLXP.state !== 'loading' && !LVLXP.inflight) {
      ensureLevelXp(sid).catch(function () { /* 已在内部降级为不显示 */ });
    }
  }

  /** 把升级进度画进等级框。幂等：同一节点上原地重建内容。 */
  function renderLevelXp() {
    const info = q('.profile_header_badgeinfo');
    if (!info) return;
    const lvRow = q('.persona_level', info);
    // 总 XP 挂到等级行右端
    let total = q('.spb-lvl-total', info);
    if (LVLXP.xp != null) {
      if (!total && lvRow) {
        total = el('span', 'spb-lvl-total');
        lvRow.appendChild(total);
      }
      if (total) {
        while (total.firstChild) total.removeChild(total.firstChild);
        total.appendChild(el('b', null, LVLXP.xp.toLocaleString('en-US')));
        total.appendChild(document.createTextNode(' XP'));
      }
    } else if (total) {
      total.remove();
    }
    // 进度块：取不到就整块撤掉（不显示「0%」或空条）
    let box = q('.spb-lvl-xp', info);
    if (!levelBarEnabled()) {
      if (box) box.remove();
      info.classList.add('spb-lvl-nobar');
      return;
    }
    info.classList.remove('spb-lvl-nobar');
    if (LVLXP.state !== 'loading' && LVLXP.state !== 'ready') {
      if (box) box.remove();
      return;
    }
    if (!box) {
      box = el('div', 'spb-lvl-xp');
      if (lvRow) lvRow.insertAdjacentElement('afterend', box);
      else info.insertAdjacentElement('afterbegin', box);
    }
    while (box.firstChild) box.removeChild(box.firstChild);
    const loading = LVLXP.state === 'loading';
    const lv = lvRow ? parseHeaderLevel(lvRow.textContent) : null;
    const prog = levelProgress(lv, LVLXP.need, LVLXP.pct);
    const pct = loading ? null : prog.pct;
    const fill = el('i', 'spb-lvl-xp-fill' + (!loading && prog.full ? ' spb-is-full' : ''));
    fill.style.width = pct == null ? '100%' : pct + '%';
    // 读取中：整条交给 shimmer；读取完但比例未知：填充层透明（只留空轨道，不画假进度）
    if (pct == null && !loading) fill.style.opacity = '0';
    box.appendChild(el('span', 'spb-lvl-xp-bar')).appendChild(fill);
    const row = el('div', 'spb-lvl-xp-row');
    const left = el('span', null, '升级进度');
    left.appendChild(el('b', null, loading ? '读取中…' : pct == null ? '—' : pct + '%'));
    row.appendChild(left);
    let needText = '';
    if (!loading && pct != null) {
      needText = prog.full ? '已满级' : (LVLXP.need == null ? '' : '还差 ' + Number(LVLXP.need).toLocaleString('en-US') + ' XP');
    }
    row.appendChild(el('span', 'spb-lvl-xp-need', needText));
    box.appendChild(row);
    box.classList.toggle('spb-is-loading', loading);
  }

  /** 主页右栏的徽章总数（零额外请求）。
   *  ⚠ 口径：这是**总徽章数**（社区徽章 + 游戏卡牌徽章），实测 17 枚社区 + 3 枚游戏 = 主页显示 17。
   *  因此只作翻页兜底信号，不能当「社区徽章总数」用。 */
  function badgeTargetFromPage() {
    const box = q('.profile_badges');
    if (!box) return 0;
    const total = q('.profile_count_link_total', box);
    if (!total) return 0;
    const n = parseCountText(total.textContent);
    return n > 0 ? n : 0;
  }

  /** 徽章展柜当前要展示的分组（排序 → 分类 → 轮转配额） */
  function badgeVisibleGroups() {
    const cfg = BADGE.cfg;
    const src = cfg.gameBadges ? BADGE.community.concat(BADGE.game) : BADGE.community;
    return allocateBadges(sortBadges(src, cfg.sort), cfg.count);
  }

  /** 展柜实际展示的徽章总数（分组拍平） */
  function badgeVisibleList() {
    const out = [];
    badgeVisibleGroups().forEach(function (g) { g.items.forEach(function (b) { out.push(b); }); });
    return out;
  }

  function badgeMoreAvailable() {
    if (!BADGE.maxPage || BADGE.pages >= BADGE.maxPage) return false;
    return BADGE.pages < BADGE_PAGE_HARD_MAX;
  }

  /** 抓取徽章页（可从指定页开始，用于「继续加载」） */
  async function fetchBadgePages(startPage, reset, onePage) {
    const profile = SHOWCASE.profile;
    const steamid = String((profile && profile.steamid) || '');
    if (!steamid) return;
    if (BADGE.inflight) return BADGE.inflight;
    const key = badgeCacheKey(steamid);
    const job = (async function () {
      if (reset) {
        BADGE.community = [];
        BADGE.game = [];
        BADGE.pages = 0;
      }
      BADGE.loading = true;
      BADGE.error = '';
      renderBadgeShowcase();
      const pages = [];
      let maxPage = BADGE.maxPage || 1;
      let err = '';
      let breaker = false;
      // 自动读取最多 BADGE_PAGES_MAX 页；「继续加载」一次一页，最多到 BADGE_PAGE_HARD_MAX
      const limit = onePage ? startPage : BADGE_PAGES_MAX;
      for (let p = startPage; p <= limit; p++) {
        const url = badgePageUrl(steamid, p);
        // v1.19.0：升级进度刚抓过第 1 页 → 直接复用那份响应（同一页不连发两次）
        const reuse = p === 1 && LVLXP.page1 && Date.now() - LVLXP.page1.ts < LVLXP_PAGE1_REUSE_MS ? LVLXP.page1.res : null;
        const res = reuse || await reqText(url, { channel: 'html', timeout: 8000, gap: BADGE_PAGE_GAP, retries: 1 });
        if (res.breaker) { breaker = true; err = res.err; break; }
        if (!res.ok) { err = res.err || ('HTTP ' + res.status); break; }
        // v1.19.0：第 1 页里顺带读 XP 区块回填等级框的升级进度（展柜先抓到时走这里，零额外请求）
        if (p === 1) noteLevelXp(res.text, steamid);
        pages.push(parseBadgeRows(res.text));
        if (!pages[pages.length - 1].length) {
          const kind = badgePageErrorKind(res.text);
          if (kind === 'private') err = '对方的徽章未公开（主页设为私密）';
          else if (kind === 'error') err = '该主页不存在或无法访问';
          else if (!err) err = '该主页没有可展示的徽章';
          break;
        }
        maxPage = badgeMaxPage(res.text);
        const acc = mergeBadgeRows([BADGE.community, BADGE.game].concat(pages));
        // 逐页渐进渲染：每抓到一页就把已解析的徽章摆出来（对齐成就展柜的逐款刷新），
        // 否则 3 页账号首屏要干等 3×(1.2s+请求) 才出第一枚。
        // 循环后的最终赋值仍是权威值（mergeBadgeRows 按 key 去重，重复合并不改变结果）
        BADGE.community = acc.filter(function (b) { return b.kind === 'community'; });
        BADGE.game = acc.filter(function (b) { return b.kind === 'game'; }).slice(0, 120);
        BADGE.pages = p;
        BADGE.maxPage = maxPage;
        renderBadgeShowcase();
        renderSideBadges();
        // 终止信号：徽章页自报总数（"Showing 1-150 of 252 badges"），主页计数只作兜底
        const total = badgeTotalFromHtml(res.text) || badgeTargetFromPage();
        if (total) BADGE.total = total;
        if (total && acc.length >= total) break;
        if (p >= maxPage) break;
      }
      const acc = mergeBadgeRows([BADGE.community, BADGE.game].concat(pages));
      BADGE.community = acc.filter(function (b) { return b.kind === 'community'; });
      BADGE.game = acc.filter(function (b) { return b.kind === 'game'; }).slice(0, 120);
      BADGE.pages = Math.max(BADGE.pages, pages.length ? startPage + pages.length - 1 : 0);
      BADGE.maxPage = maxPage;
      BADGE.target = BADGE.total || acc.length;
      BADGE.loading = false;
      BADGE.loaded = true;
      BADGE.stale = false;
      // 错误分型：限流 / 私密 / 不存在 / 无徽章 —— 一律给出人话，不留空白
      if (breaker) BADGE.error = err || '已触发 Steam 限流，5 分钟内不再请求';
      else if (!BADGE.community.length) BADGE.error = err || (pages.length ? '该主页没有可展示的徽章' : '未读到徽章数据');
      else BADGE.error = '';
      // 只有真的抓到数据才写缓存：失败/限流/空结果绝不能把空数组写进去
      // （否则 12 小时内缓存命中会显示成「没有徽章」，且不再重抓）
      const fetched = !BADGE.error && BADGE.community.length > 0;
      if (fetched) {
        CACHE.write(key, {
          community: BADGE.community,
          game: BADGE.game,
          pages: BADGE.pages,
          target: BADGE.target,
          total: BADGE.total
        });
        CACHE.lru('badges', steamid, BADGE_KEEP, BADGE_CACHE_PREFIX);
      }
      renderBadgeShowcase();
      renderSideBadges();
    })();
    BADGE.inflight = job;
    try {
      await job;
    } finally {
      BADGE.inflight = null;
    }
  }

  /**
   * 零请求预读：命中新鲜缓存就直接灌进 BADGE 并返回 true。
   * 不预读的话每次进页都要先画一帧「滚动到此处时自动读取徽章」，等 observer 异步触发才读缓存
   * （成就展柜的 hydrateAchFromCache 是同一套做法）。
   * 命中条件与 ensureBadges 的 fresh 分支逐字一致：空数组不算命中。
   */
  function hydrateBadgesFromCache() {
    const profile = SHOWCASE.profile;
    const steamid = String((profile && profile.steamid) || '');
    if (!steamid) return false;
    const hit = CACHE.fresh(badgeCacheKey(steamid), BADGE_TTL);
    if (!hit || !Array.isArray(hit.community) || !hit.community.length) return false;
    BADGE.community = hit.community;
    BADGE.game = Array.isArray(hit.game) ? hit.game : [];
    BADGE.pages = hit.pages || 0;
    BADGE.target = hit.target || 0;
    BADGE.total = hit.total || 0;
    BADGE.stale = false;
    BADGE.error = '';
    BADGE.loaded = true;
    return true;
  }

  /** 读取徽章：先看缓存（命中即秒开），否则抓取 */
  async function ensureBadges(force) {
    const profile = SHOWCASE.profile;
    const steamid = String((profile && profile.steamid) || '');
    if (!steamid) return;
    const key = badgeCacheKey(steamid);
    if (force) {
      // 强制刷新必须从第 1 页重来（否则会沿用旧页数漏掉前几页）
      await fetchBadgePages(1, true);
      return;
    }
    const hit = CACHE.fresh(key, BADGE_TTL);
    if (hit && Array.isArray(hit.community) && hit.community.length) {
      BADGE.community = hit.community;
      BADGE.game = Array.isArray(hit.game) ? hit.game : [];
      BADGE.pages = hit.pages || 0;
      BADGE.target = hit.target || 0;
      BADGE.total = hit.total || 0;
      BADGE.stale = false;
      BADGE.error = '';
      BADGE.loaded = true;
      renderBadgeShowcase();
      return;
    }
    // 过期缓存先摆出来（stale-while-error），抓取失败也不至于空白
    const old = CACHE.stale(key);
    if (old && Array.isArray(old.community) && old.community.length) {
      BADGE.community = old.community;
      BADGE.game = Array.isArray(old.game) ? old.game : [];
      BADGE.pages = old.pages || 1;
      BADGE.target = old.target || 0;
      BADGE.total = old.total || 0;
      BADGE.stale = true;
      renderBadgeShowcase();
    }
    await fetchBadgePages(BADGE.pages + 1, false);
  }

  /* ------------------------- 增强版徽章图标（v1.15.0） ------------------------- */
  /* ★ 实测：Steam 主页 CSP 的 connect-src 只放行 Valve 域名，脚本又是 @grant none，
     fetch/XHR 取自建服务的资产会被直接拦掉（控制台报 CSP violation）。
     所以改走 <img>：default-src 允许 https: 图片，图标与底板都能直接加载。
     由此定下契约：
       ① 文件名必须能由「归一化键」算出来（sha256 前 12 位）→ 不需要 manifest；
       ② 缓存靠服务端 max-age + ETag；未收录的 404 由本地负缓存兜住，避免每次进页重打。 */
  const BADGE_ICON = {
    active: 0,
    waiting: [],
    inflight: {}     // url → Promise（同一资产只探一次）
  };

  /** 并发闸：一次进页会探测十几张，限 6 个并发 */
  function badgeIconSlot() {
    if (BADGE_ICON.active < BADGE_ICON_PAR) {
      BADGE_ICON.active++;
      return Promise.resolve();
    }
    return new Promise(function (resolve) { BADGE_ICON.waiting.push(resolve); });
  }
  function badgeIconRelease() {
    const next = BADGE_ICON.waiting.shift();
    if (next) next(); else BADGE_ICON.active--;
  }

  /** 负缓存：未收录 / 加载失败的键 24 小时内不再重试（否则每次进页都打一遍 404） */
  function badgeIconMissMap() {
    const m = readJson(BADGE_ICON_MISS_KEY);
    return m && typeof m === 'object' ? m : {};
  }
  function badgeIconMissHit(key) {
    const ts = badgeIconMissMap()[key];
    return !!ts && Date.now() - ts < BADGE_ICON_MISS_TTL;
  }
  function badgeIconMissMark(key) {
    const m = badgeIconMissMap();
    m[key] = Date.now();
    const keep = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, BADGE_ICON_MISS_KEEP);
    const out = {};
    keep.forEach(function (k) { out[k] = m[k]; });
    writeJson(BADGE_ICON_MISS_KEY, out);
  }

  /**
   * 归一化键 → 资产文件名。必须与 tools/badge-icons/build.mjs 的 keyFile 逐字一致，
   * 两边一漂移客户端就会把图标当成未收录而静默回落原图。
   */
  async function badgeIconFile(key) {
    const c = typeof crypto !== 'undefined' ? crypto : null;
    if (!c || !c.subtle || typeof TextEncoder !== 'function') return '';
    const buf = await c.subtle.digest('SHA-256', new TextEncoder().encode(key));
    let hex = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return hex.slice(0, 12) + '.webp';
  }

  /** 用离屏 <img> 探测资产；成功 resolve URL，失败 reject。探测命中后展柜换 src 走浏览器缓存 */
  function badgeIconProbe(url) {
    if (BADGE_ICON.inflight[url]) return BADGE_ICON.inflight[url];
    const job = new Promise(function (resolve, reject) {
      const probe = new Image();
      probe.decoding = 'async';
      probe.onload = function () { resolve(url); };
      probe.onerror = function () { reject(new Error('资产不可用')); };
      probe.src = url;
    });
    BADGE_ICON.inflight[url] = job;
    job.then(function () { delete BADGE_ICON.inflight[url]; }, function () { delete BADGE_ICON.inflight[url]; });
    return job;
  }

  function badgeIconProbeLimited(url) {
    return badgeIconSlot().then(function () {
      return badgeIconProbe(url).then(function (u) { badgeIconRelease(); return u; }, function (e) { badgeIconRelease(); throw e; });
    });
  }

  /** 把一枚徽章的 img 换成增强版；未收录 / 任何失败都保持原图并写负缓存 */
  function upgradeBadgeIcon(img, url) {
    const key = badgeIconKey(url);
    if (!key || badgeIconMissHit(key)) return;
    badgeIconFile(key).then(function (file) {
      if (!file) return null;
      return badgeIconProbeLimited(BADGE_ICON_BASE + file);
    }).then(function (u) {
      if (!u || !img.isConnected) return;
      img.src = u;
      img.dataset.spbEnhanced = '1';
    }).catch(function () {
      badgeIconMissMark(key);   // 静默回落原图
    });
  }

  /** 给徽章盒套上分类底板；底板不可用就保持无底板 */
  function applyBadgePlate(box, catKey) {
    const missKey = 'plate:' + catKey;
    if (badgeIconMissHit(missKey)) return;
    badgeIconProbeLimited(BADGE_ICON_BASE + 'plate-' + catKey + '.webp').then(function (u) {
      if (!box.isConnected) return;
      box.classList.add('spbb-plated');
      box.style.backgroundImage = 'url(' + u + ')';
      // 金属环反光用同一张板子做 mask，光带只落在环上
      box.style.setProperty('--spbb-plate', 'url(' + u + ')');
    }).catch(function () {
      badgeIconMissMark(missKey);   // 静默保持无底板
    });
  }

  /** 徽章图 + 铭牌 + 悬停浮层 */
  function badgeTile(b, cfg) {
    const tile = el('a', 'spbb-tile');
    tile.href = b.url || '#';
    tile.target = '_blank';
    tile.rel = 'noopener noreferrer';
    tile.title = b.name || '';
    const box = el('span', 'spbb-badge' + (cfg.tilt ? ' spbb-tilt' : ''));
    if (cfg.tilt) box.style.setProperty('--spbb-tilt', badgeTilt(b.key) + 'deg');
    // 氛围底光与底部色标同色同源（badgeAccent 按 key 恒定），光效用 CSS 变量取色，不新造一套语义
    const accent = badgeAccent(b.key);
    box.style.setProperty('--spbb-accent', accent);
    // 增强图标与底板只作用于社区徽章；游戏卡牌徽章按 appid 派生，资产量无解
    const community = b.kind !== 'game';
    if (b.img) {
      const img = el('img');
      img.src = b.img;
      img.alt = b.name || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      box.appendChild(img);
      if (community && cfg.enhancedIcons) upgradeBadgeIcon(img, b.img);
    } else {
      box.appendChild(el('span', 'spbb-ph', (b.name || '?').slice(0, 1)));
    }
    if (community && cfg.plate) applyBadgePlate(box, badgeCategory(b).key);
    tile.appendChild(box);
    // 铭牌标题已移除：名称改由悬停浮层给出，徽章本体只留图形
    const foot = el('i', 'spbb-foot');
    foot.style.background = accent;
    tile.appendChild(foot);
    const tip = el('div', 'spbb-tip');
    tip.appendChild(el('b', null, b.name || '未命名徽章'));
    const meta = [];
    if (b.xp) meta.push(b.xp.toLocaleString() + ' XP');
    if (b.unlockedAt) meta.push('解锁于 ' + formatStamp(b.unlockedAt));
    if (b.kind === 'game' && b.game) meta.push(b.game);
    tip.appendChild(el('span', null, meta.length ? meta.join(' · ') : '点击查看 Steam 徽章详情'));
    tile.appendChild(tip);
    return tile;
  }

  /** 分类小标题（类别名 + 枚数） */
  function badgeGroupHead(g) {
    const head = el('div', 'spbb-grouphead');
    head.appendChild(el('span', 'spbb-groupnm', g.label));
    head.appendChild(el('span', 'spbb-groupct', g.items.length + ' 枚'));
    return head;
  }

  /** 木架陈列：按类别分块，块内每排徽章立在一块木板上 */
  function renderBadgeShelf(groups, cfg) {
    const box = el('div', 'spbb-groups');
    groups.forEach(function (g) {
      const wrap = el('div', 'spbb-group');
      wrap.appendChild(badgeGroupHead(g));
      const shelf = el('div', 'spbb-shelf');
      for (let start = 0; start < g.items.length; start += BADGE_PER_ROW) {
        const chunk = g.items.slice(start, start + BADGE_PER_ROW);
        const rowwrap = el('div', 'spbb-rowwrap');
        const row = el('div', 'spbb-row');
        chunk.forEach(function (b) { row.appendChild(badgeTile(b, cfg)); });
        rowwrap.appendChild(row);
        rowwrap.appendChild(el('div', 'spbsc-wood'));
        shelf.appendChild(rowwrap);
      }
      wrap.appendChild(shelf);
      box.appendChild(wrap);
    });
    return box;
  }

  /** 格柜：按类别分块的集卡册式网格 */
  function renderBadgeCase(groups, cfg) {
    const box = el('div', 'spbb-groups');
    groups.forEach(function (g) {
      const wrap = el('div', 'spbb-group');
      wrap.appendChild(badgeGroupHead(g));
      const grid = el('div', 'spbb-case');
      g.items.forEach(function (b) {
        const cell = el('div', 'spbb-cell');
        cell.appendChild(badgeTile(b, cfg));
        grid.appendChild(cell);
      });
      wrap.appendChild(grid);
      box.appendChild(wrap);
    });
    return box;
  }

  /**
   * 加载骨架：与木架同构（每排 8 枚 + 木板），占位件尺寸与真实徽章一致，渲染完成不跳变。
   * shimmer 复用既有 @keyframes spbSkel，不新建第二套动画。
   */
  function badgeSkeleton() {
    const box = el('div', 'spbb-skel');
    for (let r = 0; r < 2; r++) {
      const rowwrap = el('div', 'spbb-rowwrap');
      const row = el('div', 'spbb-row');
      for (let i = 0; i < BADGE_PER_ROW; i++) {
        const tile = el('span', 'spbb-skel-tile');
        tile.appendChild(el('i', 'spbb-skel-badge'));
        tile.appendChild(el('i', 'spbb-skel-foot'));
        row.appendChild(tile);
      }
      rowwrap.appendChild(row);
      rowwrap.appendChild(el('div', 'spbsc-wood'));
      box.appendChild(rowwrap);
    }
    return box;
  }

  function renderBadgeShowcase() {
    const sec = BADGE.sec;
    if (!sec) return;
    const cfg = BADGE.cfg;
    const body = sec.querySelector('.spbsc-body');
    const sub = sec.querySelector('.spbsc-sub');
    const tools = sec.querySelector('.spbsc-tools');
    if (!body || !sub || !tools) return;
    body.textContent = '';
    tools.textContent = '';
    sec.classList.toggle('spbsc-off', !cfg.enabled);
    sec.classList.toggle('spbsc-fold', !!cfg.collapsed);
    const groups = badgeVisibleGroups();
    const list = badgeVisibleList();
    sub.textContent = !cfg.enabled ? '已关闭'
      : BADGE.loading ? '读取中 ' + BADGE.pages + '/' + (BADGE.maxPage || 1) + '…'
        : list.length ? list.length + ' 枚 · ' + badgeSortLabel(cfg.sort) + (cfg.collapsed ? ' · 已折叠' : '')
          : BADGE.loaded ? '暂无徽章' : '待读取';

    const defs = [];
    // 关闭态整块不挂载，所以这里永远只有「已开启」这一套工具（没有「开启…」按钮）
    defs.push({ t: '木架', on: cfg.view === 'shelf', cls: 'spbb-shelf-btn', fn: function () { setBadgeCfg({ view: 'shelf' }); } });
    defs.push({ t: '格柜', on: cfg.view === 'case', cls: 'spbb-case-btn', fn: function () { setBadgeCfg({ view: 'case' }); } });
    defs.push({ t: '↑', cls: 'spbb-up', title: '上移展柜', fn: function () { setBadgeCfg({ position: Math.max(0, cfg.position - 1) }); } });
    defs.push({ t: '↓', cls: 'spbb-down', title: '下移展柜', fn: function () { setBadgeCfg({ position: cfg.position + 1 }); } });
    defs.push({ t: cfg.collapsed ? '展开' : '折叠', cls: 'spbb-fold', title: cfg.collapsed ? '展开徽章展柜' : '折叠徽章展柜（只留标题栏）', fn: function () { setBadgeCfg({ collapsed: !cfg.collapsed }); } });
    defs.push({ t: '设置', cls: 'spbb-cfg', fn: function () { toggleBadgeSettings(); } });
    defs.push({ t: '×', cls: 'spbb-x', title: '关闭徽章展柜（回游戏展柜设置里可重新打开）', fn: function () { setBadgeCfg({ enabled: false }); } });
    defs.forEach(function (d) {
      const b = el('button', 'spbsc-tool ' + d.cls + (d.on ? ' is-on' : ''), d.t);
      b.type = 'button';
      if (d.title) b.title = d.title;
      b.addEventListener('click', d.fn);
      tools.appendChild(b);
    });

    if (!cfg.enabled) return;
    // 折叠态只留标题栏：不渲染内容，也不触发任何请求
    if (cfg.collapsed) return;
    if (BADGE.loading && !list.length) {
      body.appendChild(badgeSkeleton());
      body.appendChild(el('div', 'spbb-note', '正在读取徽章…（公开徽章页，缓存 12 小时）'));
      return;
    }
    if (BADGE.error && !list.length) {
      body.appendChild(showcaseEmpty(BADGE.error, '重试', function () { ensureBadges(true); }));
      return;
    }
    if (!list.length) {
      // 懒加载尚未触发 ≠ 没有徽章：observer 还没跑就别下「该主页没有」结论
      body.appendChild(BADGE.loaded
        ? showcaseEmpty(BADGE.error || '该主页没有可展示的徽章', '重新读取', function () { ensureBadges(true); })
        : showcaseEmpty('滚动到此处时自动读取徽章', '立即读取', function () { ensureBadges(true); }));
      return;
    }
    body.appendChild(cfg.view === 'case' ? renderBadgeCase(groups, cfg) : renderBadgeShelf(groups, cfg));
    if (BADGE.stale) {
      body.appendChild(el('div', 'spbb-note', '读取失败，下面展示的是上次缓存（可能已过期）'));
    }
    // 采集中不显示「继续加载」：此时按钮点了也只会命中 inflight 去重，纯属误导
    if (!BADGE.loading && badgeMoreAvailable()) {
      const note = '已载入 ' + list.length + ' 枚徽章'
        + (BADGE.total ? '，该账号共 ' + BADGE.total + ' 枚（含游戏卡牌徽章），可继续加载' : '，还有更多页可加载');
      body.appendChild(el('div', 'spbb-note', note));
      const more = el('button', 'spbsc-tool spbb-more', '继续加载');
      more.type = 'button';
      more.title = '再抓一页徽章（串行请求，间隔 1.2 秒）';
      more.addEventListener('click', function () { fetchBadgePages(BADGE.pages + 1, false, true); });
      body.appendChild(more);
    }
  }

  function setBadgeCfg(patch) {
    if (!BADGE.cfg) BADGE.cfg = normalizeBadgeCfg(readJson(BADGE_CFG_KEY));
    BADGE.cfg = normalizeBadgeCfg(Object.assign({}, BADGE.cfg, patch));
    writeJson(BADGE_CFG_KEY, BADGE.cfg);
    if (patch.enabled != null) {
      // 总开关（唯一入口在游戏展柜设置里）：开 → 挂载，关 → 整块卸载，页面不留标题栏入口
      if (BADGE.cfg.enabled) {
        mountBadge();
        if (BADGE.sec && !BADGE.community.length) ensureBadges(false);
      } else {
        unmountBadge();
      }
      return;
    }
    if (!BADGE.sec) return;   // 未挂载时只落盘，不碰 DOM
    if (patch.position != null) placeSection(BADGE.sec, BADGE.cfg.position);
    renderBadgeShowcase();
    // 从折叠展开回来：之前折叠时没挂 observer，现在补一次读取（命中缓存则零请求）
    if (patch.collapsed === false && !BADGE.loaded && !BADGE.loading) ensureBadges(false);
  }

  /* ------------------------- 徽章展柜设置面板 ------------------------- */

  function buildBadgeSettings(sec) {
    const panel = el('div', 'spbsc-set');
    panel.hidden = true;
    const row = function (label, control) {
      const r = el('label', 'spbsc-set-row');
      r.appendChild(el('span', null, label));
      r.appendChild(control);
      return r;
    };
    const chk = function (label, checked, onChange) {
      const c = el('input');
      c.type = 'checkbox';
      c.className = 'spbb-set-chk';
      c.checked = checked;
      c.addEventListener('change', function () { onChange(c.checked); });
      panel.appendChild(row(label, c));
      return c;
    };

    // 总开关已移到「游戏展柜 → 设置」，这里不再放第二个开关，避免出现两个入口互相打架
    panel.appendChild(el('div', 'spbsc-set-note', '总开关：游戏展柜 → 设置'));

    const posDd = buildDropdown('spbb-pos', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setBadgeCfg({ position: n });
    });
    panel.appendChild(row('插入位置', posDd.root));
    panel.__posDd = posDd;

    const sortDd = buildDropdown('spbb-sort', function (v) {
      if (v) setBadgeCfg({ sort: v });
    });
    panel.appendChild(row('排序', sortDd.root));
    panel.__sortDd = sortDd;

    const countDd = buildDropdown('spbb-count', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setBadgeCfg({ count: n });
    });
    panel.appendChild(row('展示数量', countDd.root));
    panel.__countDd = countDd;

    chk('随机微倾斜', BADGE.cfg.tilt, function (v) { setBadgeCfg({ tilt: v }); });
    chk('包含游戏卡牌徽章', BADGE.cfg.gameBadges, function (v) { setBadgeCfg({ gameBadges: v }); });

    // 外观增强：底板（100% 覆盖）与增强图标（看收录覆盖率）分开，默认都关
    chk('统一底板（金属环）', BADGE.cfg.plate, function (v) { setBadgeCfg({ plate: v }); });
    chk('增强版图标', BADGE.cfg.enhancedIcons, function (v) { setBadgeCfg({ enhancedIcons: v }); });

    const refresh = el('button', 'spbsc-tool', '刷新徽章');
    refresh.type = 'button';
    refresh.addEventListener('click', function () { ensureBadges(true); });
    panel.appendChild(row('数据', refresh));

    const hint = el('div', 'spbsc-set-hint', '数据来自公开徽章页。');
    panel.appendChild(hint);
    sec.querySelector('.spbsc-hd').appendChild(panel);
    panel.__hint = hint;
    return panel;
  }

  function buildBadgeSettingsOptions(panel) {
    if (!panel) return;
    const cfg = BADGE.cfg;
    if (panel.__posDd) {
      const opts = positionOptions(BADGE.sec);
      panel.__posDd.setOptions(opts, Math.min(cfg.position, opts.length - 1));
    }
    if (panel.__sortDd) {
      panel.__sortDd.setOptions(BADGE_SORTS.map(function (s) { return { value: s.value, label: s.label }; }), cfg.sort);
    }
    if (panel.__countDd) {
      panel.__countDd.setOptions(BADGE_COUNTS.map(function (n) { return { value: n, label: n + ' 枚' }; }), cfg.count);
    }
    const hint = panel.__hint;
    if (!hint) return;
    const cached = CACHE.read(badgeCacheKey((SHOWCASE.profile || {}).steamid));
    let age = '';
    if (cached && cached.ts) {
      const mins = Math.round((Date.now() - cached.ts) / 60000);
      age = mins < 60 ? mins + ' 分钟' : Math.round(mins / 60) + ' 小时';
    }
    hint.textContent = '公开徽章页 · 缓存' + (age ? ' ' + age + '前' : '') + '（12 小时刷新）';
  }

  function toggleBadgeSettings(force) {
    const panel = BADGE.sec && BADGE.sec.querySelector('.spbsc-set');
    if (!panel) return;
    const show = force != null ? force : panel.hidden;
    panel.hidden = !show;
    BADGE.sec.classList.toggle('spbsc-set-open', show);
    if (show) buildBadgeSettingsOptions(panel);
  }

  function initBadgeShowcase(profile) {
    BADGE.cfg = normalizeBadgeCfg(readJson(BADGE_CFG_KEY));
    // 总开关在游戏展柜的设置浮窗里：关掉就整块不挂载，页面上不留任何标题栏入口
    if (!BADGE.cfg.enabled) return;
    mountBadge();
  }

  /** 挂载徽章展柜（已挂载直接返回，内存里的徽章数据保留，重开不重抓） */
  function mountBadge() {
    if (BADGE.sec) return;
    let area = q('.profile_customization_area');
    if (!area) area = q('.profile_leftcol');
    if (!area) return;
    injectBadgeCSS();
    const sec = el('section', 'profile_customization spbsc spbb');
    sec.dataset.spbSc = '1';
    sec.dataset.spbb = '1';
    const hd = el('div', 'profile_customization_header spbsc-hd');
    hd.appendChild(el('span', 'spbsc-title', '徽章展柜'));
    hd.appendChild(el('span', 'spbsc-sub', '徽章'));
    const tools = el('div', 'spbsc-tools');
    hd.appendChild(tools);
    sec.appendChild(hd);
    const body = el('div', 'profile_customization_block spbsc-body');
    sec.appendChild(body);
    BADGE.sec = sec;
    area.appendChild(sec);
    placeSection(sec, BADGE.cfg.position);
    adoptHeaderStyle(sec, area);
    const panel = buildBadgeSettings(sec);
    BADGE.docClick = function (ev) {
      if (panel.hidden) return;
      if (!panel.contains(ev.target) && !ev.target.closest('.spbb-cfg')) toggleBadgeSettings(false);
    };
    document.addEventListener('click', BADGE.docClick);
    renderBadgeShowcase();

    if (!BADGE.cfg.enabled) return;
    // 折叠态只留标题栏：不挂 observer、不发请求，等用户展开时再读（setBadgeCfg 里补）
    if (BADGE.cfg.collapsed) return;
    // 缓存预读：零请求。命中就直接渲染，避免每次进页先闪一帧「滚动到此处时自动读取徽章」
    if (hydrateBadgesFromCache()) renderBadgeShowcase();
    if (typeof IntersectionObserver === 'function') {
      BADGE.observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          BADGE.observer.disconnect();
          BADGE.observer = null;
          ensureBadges(false);
        }
      }, { rootMargin: '600px 0px' });
      BADGE.observer.observe(sec);
    } else {
      ensureBadges(false);
    }
  }

  /** 卸载：关掉总开关后页面上不留标题栏入口，只能回游戏展柜设置里打开 */
  function unmountBadge() {
    if (BADGE.observer) { BADGE.observer.disconnect(); BADGE.observer = null; }
    if (BADGE.docClick) { document.removeEventListener('click', BADGE.docClick); BADGE.docClick = null; }
    if (BADGE.sec && BADGE.sec.parentNode) BADGE.sec.parentNode.removeChild(BADGE.sec);
    BADGE.sec = null;
  }

  /* ------------------------------------------------------------------ *
   * 右栏原生徽章预览自定义（v1.23.0）
   * 原地接管 .profile_badges 的 .profile_count_link_preview：
   *   - 保留原生「徽章 N」标题、总数与跳转链接，不动计数口径；
   *   - 首次初始化保存原生 childNodes 快照，切回 native 或结果为空时原样插回；
   *   - 手动 pins 仅本人主页生效；他人主页自动套用 auto 规则（sideBadgeEffectiveMode）。
   *   - 数据与徽章展柜共用 BADGE 内存、spb_badges_v1_ 缓存与 REQ 限流层，不另起请求循环。
   * ------------------------------------------------------------------ */

  const SIDE_BADGE_CFG_KEY = 'spb_sidebadges_v1';
  const SB = {
    cfg: null,
    box: null,
    preview: null,
    nativeNodes: [],
    gear: null,
    panel: null,
    statusEl: null,
    pickBtn: null,
    modeDd: null,
    sortDd: null,
    countDd: null,
    gameChk: null,
    fillChk: null,
    pickerEl: null,
    pickerBuilt: false,
    pickerOpen: false,
    selWrap: null,
    gridWrap: null,
    noteEl: null,
    searchIn: null,
    pickHeadText: null,
    moreBtn: null,
    tabBtns: {},
    pickerFilter: 'community',
    pickerQuery: '',
    note: '',
    loading: false,
    dataJob: null,
    renderedSig: null,
    docClick: null,
    keyHandler: null
  };

  function sideOnOwnProfile() {
    const owner = String((SHOWCASE.profile && SHOWCASE.profile.steamid) || '');
    const self = resolveSelfSteamId();
    return !!(owner && self && owner === self);
  }

  function sidePoolList() {
    const c = Array.isArray(BADGE.community) ? BADGE.community : [];
    const g = Array.isArray(BADGE.game) ? BADGE.game : [];
    return c.concat(g);
  }

  function sideBadgeIndexByPin() {
    const map = {};
    sidePoolList().forEach(function (b) {
      const pk = badgePinKey(b);
      if (pk && !map[pk]) map[pk] = b;
    });
    return map;
  }

  /** 无损切回 Steam 原生预览（原 childNodes 原顺序插回，事件与 tooltip 属性原封不动） */
  function restoreNativeSideBadges() {
    if (!SB.preview || !SB.box) return;
    if (SB.preview.dataset.spbsbRendered === '1') {
      SB.preview.textContent = '';
      SB.nativeNodes.forEach(function (n) { SB.preview.appendChild(n); });
      delete SB.preview.dataset.spbsbRendered;
    }
    SB.preview.style.boxSizing = '';
    SB.preview.style.paddingRight = '';
    SB.preview.style.flexWrap = '';
    SB.preview.style.maxWidth = '';
    SB.preview.style.columnGap = '';
    SB.preview.style.rowGap = '';
    SB.renderedSig = null;
    SB.box.classList.remove('spbsb-custom');
  }

  function renderSideBadges() {
    if (!SB.cfg || !SB.box || !SB.preview) return;
    const self = sideOnOwnProfile();
    const mode = sideBadgeEffectiveMode(SB.cfg, self);
    if (SB.gear) SB.gear.classList.toggle('spbsb-on', mode !== 'native');
    if (mode === 'native') {
      restoreNativeSideBadges();
      return;
    }
    const list = pickSideBadges(sidePoolList(), SB.cfg, { self: self });
    if (!list.length) {
      restoreNativeSideBadges();
      return;
    }
    const sig = mode + '|' + list.map(function (b) { return badgePinKey(b) + '=' + (b.img || ''); }).join(',');
    if (SB.renderedSig === sig && SB.preview.dataset.spbsbRendered === '1') return;

    while (SB.preview.firstChild) SB.preview.removeChild(SB.preview.firstChild);
    SB.preview.dataset.spbsbRendered = '1';
    // 行内样式单源控制（不与原生 :1552 规则争特异性）：右侧固定预留 26px 给齿轮；6 枚单行 5px 间距；8 枚 4×2 两行
    SB.preview.style.boxSizing = 'border-box';
    SB.preview.style.paddingRight = '26px';
    SB.preview.style.flexWrap = SB.cfg.count > 6 ? 'wrap' : 'nowrap';
    SB.preview.style.maxWidth = SB.cfg.count > 6 ? '184px' : '';
    SB.preview.style.columnGap = SB.cfg.count >= 6 ? '5px' : '6px';
    SB.preview.style.rowGap = SB.cfg.count > 6 ? '6px' : '';
    SB.box.classList.add('spbsb-custom');

    const fallbackUrl = '/profiles/' + ((SHOWCASE.profile && SHOWCASE.profile.steamid) || '') + '/badges/';
    list.forEach(function (b, i) {
      const item = el('div', 'profile_badges_badge' + (i === list.length - 1 ? ' last' : ''));
      item.style.boxSizing = 'border-box';
      const a = el('a');
      a.href = b.url || fallbackUrl;
      a.title = (b.name || '徽章') + (b.xp ? ' · ' + b.xp.toLocaleString('en-US') + ' XP' : '');
      if (b.img) {
        const img = el('img', 'badge_icon small');
        img.src = b.img;
        img.alt = b.name || '';
        img.loading = 'lazy';
        img.decoding = 'async';
        a.appendChild(img);
      } else {
        a.textContent = (b.name || '?').slice(0, 1);
      }
      item.appendChild(a);
      SB.preview.appendChild(item);
    });
    SB.renderedSig = sig;
  }

  function setSideBadgeCfg(patch) {
    if (!SB.cfg) SB.cfg = normalizeSideBadgeCfg(readJson(SIDE_BADGE_CFG_KEY));
    SB.cfg = normalizeSideBadgeCfg(Object.assign({}, SB.cfg, patch));
    writeJson(SIDE_BADGE_CFG_KEY, SB.cfg);
    renderSideBadges();
    buildSideBadgeSettingsOptions();
    if (sideBadgeEffectiveMode(SB.cfg, sideOnOwnProfile()) !== 'native') {
      ensureSideBadgePool({ needPins: SB.cfg.mode === 'custom' });
    }
  }

  /** 按需补齐徽章池：先缓存预读 → 首 3 页（ensureBadges）→ custom 未命中的 pins 再补最多 3 页 */
  async function ensureSideBadgePool(opts) {
    if (SB.dataJob) return SB.dataJob;
    const o = opts || {};
    const job = (async function () {
      SB.loading = true;
      updateSideBadgeStatus();
      refreshSidePickerLists();
      try {
        if (BADGE.inflight) {
          try { await BADGE.inflight; } catch (e) { /* 下面按状态兜底 */ }
        }
        if (!BADGE.community.length) hydrateBadgesFromCache();
        if (!BADGE.community.length) {
          await ensureBadges(false);
          renderSideBadges();
          refreshSidePickerLists();
        }
        if (o.needPins && sideOnOwnProfile()) {
          let extra = 0;
          while (extra < BADGE_PAGES_MAX) {
            const idx = sideBadgeIndexByPin();
            const missing = (SB.cfg.pins || []).filter(function (pk) { return !idx[pk]; });
            if (!missing.length) break;
            const cap = BADGE.maxPage > 1 ? BADGE.maxPage : BADGE_PAGE_HARD_MAX;
            if (BADGE.pages >= cap || BADGE.pages >= BADGE_PAGE_HARD_MAX) break;
            const beforePages = BADGE.pages;
            const beforeSize = sidePoolList().length;
            await fetchBadgePages(Math.max(1, BADGE.pages) + 1, false, true);
            extra++;
            renderSideBadges();
            refreshSidePickerLists();
            // 失败 / 429 熔断 / 无新行：立即收手，绝不空转重试
            if (BADGE.pages <= beforePages) break;
            if (sidePoolList().length <= beforeSize) break;
          }
        }
      } finally {
        SB.loading = false;
        updateSideBadgeStatus();
        renderSideBadges();
        refreshSidePickerLists();
      }
    })();
    SB.dataJob = job;
    try { await job; } finally { SB.dataJob = null; }
  }

  async function loadMoreSideBadges() {
    if (SB.loading) return;
    SB.loading = true;
    updateSideBadgeStatus();
    refreshSidePickerLists();
    try {
      await fetchBadgePages(Math.max(1, BADGE.pages) + 1, false, true);
    } finally {
      SB.loading = false;
      renderSideBadges();
      updateSideBadgeStatus();
      refreshSidePickerLists();
    }
  }

  function moveSidePin(i, delta) {
    const pins = (SB.cfg && SB.cfg.pins ? SB.cfg.pins : []).slice();
    const j = i + delta;
    if (i < 0 || j < 0 || i >= pins.length || j >= pins.length) return;
    const t = pins[i];
    pins[i] = pins[j];
    pins[j] = t;
    SB.note = '';
    setSideBadgeCfg({ pins: pins });
  }

  function toggleSidePin(pk) {
    const cur = (SB.cfg.pins || []).slice();
    const pos = cur.indexOf(pk);
    if (pos >= 0) {
      cur.splice(pos, 1);
      SB.note = '';
    } else {
      if (cur.length >= SB.cfg.count) {
        SB.note = '最多展示 ' + SB.cfg.count + ' 枚：先移除一枚或调高「展示数量」。';
        refreshSidePickerLists();
        return;
      }
      cur.push(pk);
      SB.note = '';
    }
    setSideBadgeCfg({ pins: cur });
  }

  function buildSideBadgeSettingsOptions() {
    if (!SB.panel || !SB.cfg) return;
    if (SB.modeDd) {
      SB.modeDd.setOptions([
        { value: 'native', label: '原生（默认关闭）' },
        { value: 'auto', label: '自动规则' },
        { value: 'custom', label: '自定义挑选（本人）' }
      ], SB.cfg.mode);
    }
    if (SB.sortDd) {
      SB.sortDd.setOptions(BADGE_SORTS.map(function (s) { return { value: s.value, label: s.label }; }), SB.cfg.sort);
    }
    if (SB.countDd) {
      SB.countDd.setOptions(SIDE_BADGE_COUNTS.map(function (n) { return { value: n, label: n + ' 枚' }; }), SB.cfg.count);
    }
    if (SB.gameChk) SB.gameChk.checked = !!SB.cfg.gameBadges;
    if (SB.fillChk) SB.fillChk.checked = !!SB.cfg.fill;
    updateSideBadgeStatus();
    refreshSidePickerLists();
  }

  function updateSideBadgeStatus() {
    if (!SB.cfg) return;
    const self = sideOnOwnProfile();
    const mode = sideBadgeEffectiveMode(SB.cfg, self);
    if (SB.statusEl) {
      SB.statusEl.textContent = SB.loading ? '读取中…'
        : mode === 'native' ? '原生顺序'
          : mode === 'auto' ? '自动规则'
            : '手动清单';
    }
    if (SB.gear) {
      SB.gear.title = mode === 'native' ? '自定义右栏徽章展示（当前为原生）'
        : '自定义右栏徽章展示（当前：' + SB.statusEl.textContent + '）';
    }
    if (SB.pickBtn) {
      SB.pickBtn.textContent = '挑选徽章（' + (SB.cfg.pins || []).length + '/' + SB.cfg.count + '）';
      SB.pickBtn.disabled = !self;
      SB.pickBtn.title = self ? '挑选要展示的徽章并调整顺序（仅本人主页生效）'
        : '手动挑选仅在自己主页可用；当前他人主页自动按规则展示';
    }
  }

  function toggleSideBadgeSettings(force) {
    if (!SB.panel || !SB.box) return;
    const show = force != null ? !!force : SB.panel.hidden;
    SB.panel.hidden = !show;
    SB.box.classList.toggle('spbsb-set-open', show);
    if (!show) {
      SB.pickerOpen = false;
      if (SB.pickerEl) SB.pickerEl.hidden = true;
    } else {
      buildSideBadgeSettingsOptions();
      if (sideBadgeEffectiveMode(SB.cfg, sideOnOwnProfile()) !== 'native') {
        ensureSideBadgePool({ needPins: SB.cfg.mode === 'custom' });
      }
    }
  }

  function buildSideBadgeSettings() {
    const box = SB.box;
    const gear = el('button', 'spbsb-gear');
    gear.type = 'button';
    gear.title = '自定义右栏徽章展示';
    gear.setAttribute('aria-label', '自定义右栏徽章展示');
    gear.appendChild(svgIcon('M4 5h16v2H4z M4 11h16v2H4z M4 17h16v2H4z M7 3h2v6H7z M15 9h2v6h-2z M9 15h2v6H9z', 13));
    gear.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      toggleSideBadgeSettings();
    });
    SB.gear = gear;
    box.appendChild(gear);

    const panel = el('div', 'spbsb-set');
    panel.hidden = true;
    const row = function (label, control) {
      const r = el('label', 'spbsc-set-row');
      r.appendChild(el('span', null, label));
      r.appendChild(control);
      return r;
    };
    const chkRow = function (label, initial, onChange) {
      const c = el('input', 'spbsb-chk');
      c.type = 'checkbox';
      c.checked = !!initial;
      c.addEventListener('change', function () { onChange(c.checked); });
      panel.appendChild(row(label, c));
      return c;
    };

    const head = el('div', 'spbsb-set-head');
    head.appendChild(el('span', 'spbsb-set-title', '右栏徽章展示'));
    SB.statusEl = el('span', 'spbsb-set-status', '原生顺序');
    head.appendChild(SB.statusEl);
    panel.appendChild(head);

    SB.modeDd = buildDropdown('spbsb-mode-dd', function (v) { setSideBadgeCfg({ mode: v }); });
    panel.appendChild(row('展示方式', SB.modeDd.root));
    SB.sortDd = buildDropdown('spbsb-sort-dd', function (v) { setSideBadgeCfg({ sort: v }); });
    panel.appendChild(row('规则排序', SB.sortDd.root));
    SB.countDd = buildDropdown('spbsb-count-dd', function (v) { setSideBadgeCfg({ count: Number(v) }); });
    panel.appendChild(row('展示数量', SB.countDd.root));

    SB.gameChk = chkRow('规则含游戏卡牌', SB.cfg.gameBadges, function (v) { setSideBadgeCfg({ gameBadges: v }); });
    SB.fillChk = chkRow('手动不足自动补齐', SB.cfg.fill, function (v) { setSideBadgeCfg({ fill: v }); });

    SB.pickBtn = el('button', 'spbsb-btn spbsb-btn-block spbsb-pick-btn', '挑选徽章');
    SB.pickBtn.type = 'button';
    SB.pickBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!sideOnOwnProfile()) return;
      if (SB.cfg.mode === 'native') {
        SB.pickerOpen = true;
        setSideBadgeCfg({ mode: 'custom' });
      } else {
        SB.pickerOpen = !SB.pickerOpen;
      }
      if (!SB.pickerBuilt) buildSideBadgePicker();
      SB.pickerEl.hidden = !SB.pickerOpen;
      refreshSidePickerLists();
      if (SB.pickerOpen) ensureSideBadgePool({ needPins: true });
    });
    panel.appendChild(SB.pickBtn);

    SB.pickerEl = el('div', 'spbsb-picker');
    SB.pickerEl.hidden = true;
    panel.appendChild(SB.pickerEl);

    panel.appendChild(el('div', 'spbsc-set-note', '手动清单仅本人主页生效；他人主页自动套用上方排序/过滤/数量规则。手动不足补齐与规则含游戏卡牌作用于自动候选池。'));

    const refreshRow = el('div', 'spbsc-set-row');
    refreshRow.appendChild(el('span', null, '数据'));
    const refreshBtn = el('button', 'spbsb-btn', '刷新徽章数据');
    refreshBtn.type = 'button';
    refreshBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (SB.loading) return;
      SB.loading = true;
      updateSideBadgeStatus();
      ensureBadges(true).then(function () {
        return ensureSideBadgePool({ needPins: SB.cfg.mode === 'custom' });
      }).then(function () {
        SB.loading = false;
        renderSideBadges();
        buildSideBadgeSettingsOptions();
      }, function () {
        SB.loading = false;
        renderSideBadges();
        buildSideBadgeSettingsOptions();
      });
    });
    refreshRow.appendChild(refreshBtn);
    panel.appendChild(refreshRow);

    panel.appendChild(el('div', 'spbsc-set-hint', '原地接管右栏预览，保留标题与总数；切回「原生」立即恢复原样。数据与徽章展柜共用缓存（12 小时）与限流通道。'));
    SB.panel = panel;
    box.appendChild(panel);

    if (!SB.docClick) {
      SB.docClick = function (ev) {
        if (!SB.panel || SB.panel.hidden) return;
        if (SB.panel.contains(ev.target) || (SB.gear && SB.gear.contains(ev.target))) return;
        toggleSideBadgeSettings(false);
      };
      document.addEventListener('click', SB.docClick);
    }
    if (!SB.keyHandler) {
      SB.keyHandler = function (ev) {
        if (ev.key === 'Escape' && SB.panel && !SB.panel.hidden) toggleSideBadgeSettings(false);
      };
      document.addEventListener('keydown', SB.keyHandler);
    }
  }

  function buildSideBadgePicker() {
    if (SB.pickerBuilt || !SB.pickerEl) return;
    SB.pickerBuilt = true;
    const box = SB.pickerEl;

    const head = el('div', 'spbsb-pick-head');
    SB.pickHeadText = el('span', null, '');
    head.appendChild(SB.pickHeadText);
    const actions = el('div', 'spbsb-pick-actions');
    const clearBtn = el('button', 'spbsb-btn', '清空');
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      SB.note = '';
      setSideBadgeCfg({ pins: [] });
    });
    actions.appendChild(clearBtn);
    SB.moreBtn = el('button', 'spbsb-btn', '加载更多');
    SB.moreBtn.type = 'button';
    SB.moreBtn.title = '再抓一页公开徽章（串行，间隔 1.2 秒）';
    SB.moreBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      loadMoreSideBadges();
    });
    actions.appendChild(SB.moreBtn);
    head.appendChild(actions);
    box.appendChild(head);

    SB.selWrap = el('div');
    box.appendChild(SB.selWrap);

    const tabs = el('div', 'spbsb-tabs');
    [['community', '社区徽章'], ['game', '游戏卡牌'], ['all', '全部']].forEach(function (pair) {
      const b = el('button', 'spbsb-btn', pair[1]);
      b.type = 'button';
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        SB.pickerFilter = pair[0];
        refreshSidePickerLists();
      });
      SB.tabBtns[pair[0]] = b;
      tabs.appendChild(b);
    });
    box.appendChild(tabs);

    SB.searchIn = el('input', 'spbsb-search');
    SB.searchIn.type = 'text';
    SB.searchIn.placeholder = '搜索徽章名称…';
    SB.searchIn.addEventListener('input', function () {
      SB.pickerQuery = SB.searchIn.value || '';
      buildSideBadgeCandidateGrid();
    });
    box.appendChild(SB.searchIn);

    SB.gridWrap = el('div', 'spbsb-grid');
    box.appendChild(SB.gridWrap);
    SB.noteEl = el('div', 'spbsb-empty');
    box.appendChild(SB.noteEl);
  }

  function refreshSidePickerLists() {
    if (!SB.pickerBuilt || !SB.pickerEl || SB.pickerEl.hidden || !SB.cfg) return;
    const cfg = SB.cfg;
    const idx = sideBadgeIndexByPin();
    const pins = cfg.pins || [];
    SB.pickHeadText.textContent = '已选 ' + pins.length + '/' + cfg.count + ' · ↑↓ 调序';

    SB.selWrap.textContent = '';
    if (!pins.length) {
      SB.selWrap.appendChild(el('div', 'spbsb-empty', '从下方点选徽章；已选徽章按右侧顺序展示，用 ↑↓ 调整。'));
    } else {
      const list = el('div', 'spbsb-sel-list');
      pins.forEach(function (pk, i) {
        const b = idx[pk];
        const item = el('div', 'spbsb-sel-item');
        item.appendChild(el('span', 'spbsb-sel-no', String(i + 1)));
        if (b && b.img) {
          const im = el('img');
          im.src = b.img;
          im.alt = '';
          item.appendChild(im);
        }
        const nm = b ? (b.name || pk) : (pk + '（未加载到）');
        const nmEl = el('span', 'spbsb-sel-nm', nm);
        nmEl.title = nm;
        item.appendChild(nmEl);

        const up = el('button', 'spbsb-mini', '↑');
        up.type = 'button';
        up.title = '上移';
        up.disabled = i === 0;
        up.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          moveSidePin(i, -1);
        });
        item.appendChild(up);

        const down = el('button', 'spbsb-mini', '↓');
        down.type = 'button';
        down.title = '下移';
        down.disabled = i === pins.length - 1;
        down.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          moveSidePin(i, 1);
        });
        item.appendChild(down);

        const del = el('button', 'spbsb-mini', '×');
        del.type = 'button';
        del.title = '移除';
        del.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          toggleSidePin(pk);
        });
        item.appendChild(del);
        list.appendChild(item);
      });
      SB.selWrap.appendChild(list);
    }

    Object.keys(SB.tabBtns).forEach(function (k) {
      SB.tabBtns[k].classList.toggle('spbsb-on', SB.pickerFilter === k);
    });
    if (SB.moreBtn) {
      const noMore = BADGE.pages >= BADGE_PAGE_HARD_MAX || (BADGE.maxPage > 1 && BADGE.pages >= BADGE.maxPage);
      SB.moreBtn.disabled = SB.loading || noMore;
      SB.moreBtn.textContent = SB.loading ? '读取中…' : noMore ? '已到底' : '加载更多';
    }
    buildSideBadgeCandidateGrid();

    if (SB.noteEl) {
      const txt = SB.note || (SB.loading ? '正在读取公开徽章页…' : '');
      SB.noteEl.textContent = txt;
      SB.noteEl.style.display = txt ? '' : 'none';
    }
  }

  function buildSideBadgeCandidateGrid() {
    if (!SB.gridWrap || !SB.cfg) return;
    SB.gridWrap.textContent = '';
    let pool = SB.pickerFilter === 'game' ? BADGE.game.slice()
      : SB.pickerFilter === 'all' ? sidePoolList()
        : BADGE.community.slice();
    const query = String(SB.pickerQuery || '').trim().toLowerCase();
    if (query) {
      pool = pool.filter(function (b) {
        return String(b.name || '').toLowerCase().indexOf(query) >= 0
          || String(b.game || '').toLowerCase().indexOf(query) >= 0;
      });
    }
    const pins = SB.cfg.pins || [];
    pool.slice(0, 120).forEach(function (b) {
      const pk = badgePinKey(b);
      if (!pk) return;
      const pos = pins.indexOf(pk);
      const btn = el('button', 'spbsb-cand' + (pos >= 0 ? ' spbsb-sel' : ''));
      btn.type = 'button';
      btn.title = (b.name || '徽章') + (b.kind === 'game' ? '（游戏卡牌）' : '')
        + (pos >= 0 ? ' · 已选第 ' + (pos + 1) + ' 位（点击移除）' : '（点击添加）');
      if (b.img) {
        const im = el('img');
        im.src = b.img;
        im.alt = b.name || '';
        im.loading = 'lazy';
        im.decoding = 'async';
        btn.appendChild(im);
      }
      if (pos >= 0) btn.appendChild(el('em', 'spbsb-cand-ord', String(pos + 1)));
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        toggleSidePin(pk);
      });
      SB.gridWrap.appendChild(btn);
    });
    if (!SB.gridWrap.childNodes.length) {
      const empty = el('div', 'spbsb-empty', pool.length ? '徽章缺少有效编号，无法挑选' : '暂无匹配的徽章（可切换分类或点「加载更多」翻页）');
      empty.style.gridColumn = '1 / -1';
      SB.gridWrap.appendChild(empty);
    }
  }

  function initSideBadges(profile) {
    SB.cfg = normalizeSideBadgeCfg(readJson(SIDE_BADGE_CFG_KEY));
    if (!SHOWCASE.profile) SHOWCASE.profile = profile;
    if (SB.gear && SB.box) { renderSideBadges(); return; }
    const box = q('.profile_badges');
    if (!box) return;
    const preview = q('.profile_count_link_preview', box);
    if (!preview) return;
    SB.box = box;
    SB.preview = preview;
    SB.nativeNodes = Array.prototype.slice.call(preview.childNodes);

    // buildDropdown 与 .spbsc-set-row 依赖 SHOWCASE_CSS；游戏展柜未挂载时也保证已注入
    injectShowcaseCSS();
    injectSideBadgeCSS();
    buildSideBadgeSettings();
    renderSideBadges();

    if (SB.cfg.mode === 'native') return;
    // 首屏零请求预读新鲜缓存：命中即首帧就是自定义顺序，不闪原生再跳变
    if (!BADGE.community.length) hydrateBadgesFromCache();
    renderSideBadges();
    ensureSideBadgePool({ needPins: SB.cfg.mode === 'custom' });
  }

  /* ------------------------------------------------------------------ *
   * 成就展柜（v1.10.0）
   *
   * 数据源两档（由「有没有 API Key」决定，不需要用户额外设置）：
   *   轻量档（有 Key）：通道 B 定义+稀有度（免 Key，7 天缓存）
   *                   + 通道 D 个人解锁状态（几 KB/款）
   *   降级档（无 Key）：同源 SSR 成就页，**0.2~2.3MB/款**
   *                   → 严格限速 + 限量 + 渐进采集 + 逐款刷新 + 可中断
   * 范围：**手动挑选游戏**，不做全库扫描（库有几百款，全扫必然被限流）。
   * ------------------------------------------------------------------ */

  const ACH = {
    sec: null,
    cfg: null,
    records: {},      // appid → record
    loading: false,
    loaded: false,    // 首次采集是否已结束（区分「还没滚到」与「真没数据」）
    progress: 0,
    total: 0,
    error: '',
    privateCount: 0, // privacy==='unknown' 的款数（对方成就未公开）
    page: 0,         // 卡册当前页（0 基，临时态：绝不落盘，normalizeAchCfg 会静默丢弃未知字段）
    stale: false,
    inflight: null,
    aborted: false,
    observer: null,
    docClick: null     // 挂载期注册的全局点击监听（卸载时要一并摘掉）
  };

  function achCacheKey(steamid, appid) { return ACH_CACHE_PREFIX + steamid + '_' + appid; }
  function achDefCacheKey(appid) { return ACH_DEF_CACHE_PREFIX + appid; }

  function achSortLabel(sort) {
    const hit = ACH_SORTS.filter(function (s) { return s.value === sort; })[0];
    return hit ? hit.label : '最稀有';
  }

  /** 游戏名优先取 record 里的（通道 D 的 gameName），其次取游戏库 */
  function achGameNameMap() {
    const map = {};
    (SHOWCASE.apps || []).forEach(function (a) { if (a && a.appid) map[a.appid] = a.name || ''; });
    return map;
  }

  /** 展柜当前要展示的成就条目 */
  function achVisibleList() {
    const recs = Object.keys(ACH.records).map(function (k) { return ACH.records[k]; });
    const flat = achFlatten(recs, { gameName: achGameNameMap() });
    return achPick(flat, { sort: ACH.cfg.sort, limit: ACH.cfg.count });
  }

  /**
   * 零请求预读：把选中游戏的缓存记录灌进 ACH.records。
   * 无 API Key 时不会自动采集（每款 0.2~2.3MB），缓存命中就必须直接渲染，
   * 否则每次刷新都显示「还没采集过」，用户得手动重采一遍。
   * 返回命中款数；只命中过期缓存时标记 ACH.stale。
   */
  function hydrateAchFromCache() {
    const profile = SHOWCASE.profile;
    const steamid = String((profile && profile.steamid) || '');
    if (!steamid) return 0;
    let n = 0;
    let usedStale = false;
    (ACH.cfg.apps || []).forEach(function (appid) {
      const key = achCacheKey(steamid, appid);
      let rec = CACHE.fresh(key, ACH_TTL);
      if (!rec) {
        rec = CACHE.stale(key);
        if (rec) usedStale = true;
      }
      if (rec && Array.isArray(rec.items) && rec.items.length) {
        ACH.records[appid] = rec;
        n++;
      }
    });
    if (n) ACH.stale = usedStale;
    return n;
  }

  /**
   * 采集一款游戏的成就。
   * force=true 时跳过新鲜缓存（用户点「重新采集」必须真的重抓）。
   * 返回 { ok, record, cached } | { ok:false, err, breaker }
   */
  async function fetchAchievementRecord(appid, steamid, force) {
    const key = achCacheKey(steamid, appid);
    const cached = force ? null : CACHE.fresh(key, ACH_TTL);
    if (cached && Array.isArray(cached.items) && cached.items.length) {
      return { ok: true, record: cached, cached: true };
    }

    if (readApiKey()) {
      /* ---- 轻量档：通道 B（定义 + 稀有度，免 Key，7 天缓存）+ 通道 D（个人状态） ---- */
      const defKey = achDefCacheKey(appid);
      let defData = CACHE.fresh(defKey, ACH_DEF_TTL);
      if (!defData) {
        const url = 'https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid='
          + appid + '&language=schinese';
        const res = await reqText(url, { channel: 'achdef', timeout: 15000 });
        if (res.breaker) return { ok: false, breaker: true, err: res.err };
        if (!res.ok) return { ok: false, err: res.err || ('HTTP ' + res.status) };
        let json;
        try { json = JSON.parse(res.text); } catch (e) { return { ok: false, err: '成就定义解析失败' }; }
        const parsed = achParseDef(json);
        if (!parsed) return { ok: false, err: '该游戏没有成就数据' };
        defData = parsed;
        CACHE.write(defKey, parsed);
        CACHE.lru('achdef', String(appid), ACH_DEF_KEEP, ACH_DEF_CACHE_PREFIX);
      }
      const pUrl = apiUrl('/ISteamUserStats/GetPlayerAchievements/v0001/',
        { appid: appid, steamid: steamid, l: 'schinese' }, readApiKey());
      const pRes = await reqText(pUrl, { channel: 'api', timeout: 12000 });
      if (pRes.breaker) return { ok: false, breaker: true, err: pRes.err };
      if (!pRes.ok) return { ok: false, err: pRes.err || ('HTTP ' + pRes.status) };
      let pJson;
      try { pJson = JSON.parse(pRes.text); } catch (e) { return { ok: false, err: '成就状态解析失败' }; }
      const playerData = achParsePlayer(pJson);
      if (!playerData) return { ok: false, err: '对方未公开成就数据' };
      const record = achBuildRecord(appid, steamid, defData, playerData);
      if (!record) return { ok: false, err: '该游戏没有成就数据' };
      record.gameName = playerData.gameName || '';
      CACHE.write(key, record);
      CACHE.lru('ach', steamid + '_' + appid, ACH_KEEP, ACH_CACHE_PREFIX);
      return { ok: true, record: record };
    }

    /* ---- 降级档（无 Key）：定义走通道 B（免 Key，几 KB，含图标 / 中文名 / 完成率），
            个人解锁状态只能靠同源 SSR 整页（重，必须限量 + 渐进） ---- */
    let defData = CACHE.fresh(achDefCacheKey(appid), ACH_DEF_TTL);
    if (!defData) {
      const dUrl = 'https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid='
        + appid + '&language=schinese';
      const dRes = await reqText(dUrl, { channel: 'achdef', timeout: 15000 });
      if (dRes.ok) {
        try { defData = achParseDef(JSON.parse(dRes.text)); } catch (e) { defData = null; }
        if (defData) {
          CACHE.write(achDefCacheKey(appid), defData);
          CACHE.lru('achdef', String(appid), ACH_DEF_KEEP, ACH_DEF_CACHE_PREFIX);
        }
      }
    }
    const url = '/profiles/' + steamid + '/achievements/' + appid + '?l=schinese';
    const res = await reqText(url, { channel: 'ach', timeout: ACH_SSR_TIMEOUT, gap: ACH_SSR_GAP, retries: 1 });
    if (res.breaker) return { ok: false, breaker: true, err: res.err };
    if (!res.ok) return { ok: false, err: res.err || ('HTTP ' + res.status) };
    if (defData) {
      const un = achParseSsrUnlock(res.text, appid);
      if (un.ok) {
        const rec = achBuildRecord(appid, steamid, defData, { map: un.map, gameName: '', privacy: un.privacy });
        if (rec) {
          rec.source = 'ssr+def';
          CACHE.write(key, rec);
          CACHE.lru('ach', steamid + '_' + appid, ACH_KEEP, ACH_CACHE_PREFIX);
          return { ok: true, record: rec };
        }
      }
    }
    // 通道 B 拿不到（老游戏 / 接口异常）→ 回落整页 SSR 解析（英文名、无图标）
    const parsed = achParseSsr(res.text, appid, steamid);
    if (!parsed.ok) {
      if (parsed.reason === 'no-schema' || parsed.reason === 'no-defs' || parsed.reason === 'no-ssr') {
        return { ok: false, err: '该游戏没有成就数据' };
      }
      return { ok: false, err: '成就页面解析失败（' + parsed.reason + '）' };
    }
    CACHE.write(key, parsed.record);
    CACHE.lru('ach', steamid + '_' + appid, ACH_KEEP, ACH_CACHE_PREFIX);
    return { ok: true, record: parsed.record };
  }

  /** 采集选中的游戏（逐款刷新，可中断；遇 429 立刻停） */
  async function ensureAchievements(force) {
    const profile = SHOWCASE.profile;
    const steamid = String((profile && profile.steamid) || '');
    if (!steamid) return;
    if (ACH.inflight) return ACH.inflight;
    const apps = (ACH.cfg.apps || []).slice();
    if (!apps.length) { renderAchShowcase(); return; }

    const job = (async function () {
      ACH.loading = true;
      ACH.error = '';
      ACH.aborted = false;
      ACH.privateCount = 0;
      ACH.progress = 0;
      ACH.total = apps.length;
      renderAchShowcase();
      let breaker = false;
      let firstErr = '';
      for (let i = 0; i < apps.length; i++) {
        if (ACH.aborted) break;
        const appid = apps[i];
        const r = await fetchAchievementRecord(appid, steamid, force);
        if (r.breaker) { breaker = true; firstErr = r.err || ''; break; }
        if (r.ok) {
          ACH.records[appid] = r.record;
          // 对方成就设为私密：user_achievements 整条缺失 → privacy='unknown'（不是 0 解锁）
          if (r.record.privacy === 'unknown') ACH.privateCount++;
          ACH.progress = i + 1;
          renderAchShowcase();          // 逐款刷新：不用等全部跑完
        } else if (!firstErr) {
          firstErr = r.err || '读取失败';
        }
      }
      ACH.loading = false;
      ACH.loaded = true;
      ACH.stale = false;
      if (breaker) ACH.error = firstErr || '已触发 Steam 限流，5 分钟内不再请求';
      else if (ACH.aborted) ACH.error = '已停止采集';
      else if (!Object.keys(ACH.records).length) ACH.error = firstErr || '未读到成就数据';
      else if (ACH.privateCount && !achVisibleList().length) ACH.error = '对方的成就未公开（主页设为私密）';
      else ACH.error = '';
      renderAchShowcase();
    })();
    ACH.inflight = job;
    try {
      await job;
    } finally {
      ACH.inflight = null;
    }
  }

  /** 成就卡（卡册视图的单张） */
  function achCard(x) {
    const tier = ACH_TIER_BY_KEY[x.tier];
    const card = el('a', 'spba-card' + (tier ? ' spba-t-' + tier.key : ''));
    card.href = 'https://steamcommunity.com/stats/' + x.appid + '/achievements/' + encodeURIComponent(x.apiName);
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    if (tier) card.style.setProperty('--spba-accent', tier.color);
    const box = el('span', 'spba-ic');
    if (x.icon) {
      const img = el('img');
      img.src = x.icon;
      img.alt = x.name || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      box.appendChild(img);
    } else {
      box.appendChild(el('span', 'spba-ph', (x.name || '?').slice(0, 1)));
    }
    card.appendChild(box);
    card.appendChild(el('span', 'spba-nm', x.name || x.apiName || '未命名成就'));
    const foot = el('span', 'spba-foot');
    foot.appendChild(el('span', 'spba-pct', achPctText(x.pct)));
    if (x.game) foot.appendChild(el('span', 'spba-game', x.game));
    card.appendChild(foot);
    const tip = el('div', 'spba-tip');
    tip.appendChild(el('b', null, x.name || x.apiName || '未命名成就'));
    const meta = [];
    if (x.pct >= 0) meta.push('全球 ' + achPctText(x.pct) + ' 的玩家解锁');
    if (tier) meta.push(tier.label);
    if (x.game) meta.push(x.game);
    if (x.unlockedAt) meta.push('解锁于 ' + formatStamp(x.unlockedAt));
    tip.appendChild(el('span', null, meta.length ? meta.join(' · ') : '点击查看成就详情'));
    card.appendChild(tip);
    return card;
  }

  /** 卡册视图：收藏册式的卡槽网格 */
  function renderAchAlbum(list) {
    const box = el('div', 'spba-album');
    list.forEach(function (x) { box.appendChild(achCard(x)); });
    return box;
  }

  /** 宝石墙视图：按稀有度分档陈列 */
  function renderAchGems(list) {
    const wrap = el('div', 'spba-gems');
    ACH_TIERS.forEach(function (tier) {
      const group = list.filter(function (x) { return x.tier === tier.key; });
      if (!group.length) return;
      const row = el('div', 'spba-tierrow');
      row.style.setProperty('--spba-accent', tier.color);
      const head = el('div', 'spba-tierhead');
      head.appendChild(el('span', 'spba-tierdot'));
      head.appendChild(el('span', 'spba-tiernm', tier.label));
      head.appendChild(el('span', 'spba-tierct', group.length + ' 枚'));
      row.appendChild(head);
      const gems = el('div', 'spba-gemlist');
      group.forEach(function (x) {
        const g = el('a', 'spba-gem');
        g.href = 'https://steamcommunity.com/stats/' + x.appid + '/achievements/' + encodeURIComponent(x.apiName);
        g.target = '_blank';
        g.rel = 'noopener noreferrer';
        g.title = x.name + ' · 全球 ' + achPctText(x.pct);
        if (x.icon) {
          const img = el('img');
          img.src = x.icon;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          g.appendChild(img);
        } else {
          g.appendChild(el('span', 'spba-gemph', (x.name || '?').slice(0, 1)));
        }
        g.appendChild(el('span', 'spba-gempct', x.pct >= 0 ? achPctText(x.pct) : '—'));
        gems.appendChild(g);
      });
      row.appendChild(gems);
      wrap.appendChild(row);
    });
    return wrap;
  }

  /**
   * 采集骨架：按当前视图出同构占位（卡册卡片 / 宝石墙分档行），
   * 尺寸与真实陈列件一致，渲染完成不跳变。shimmer 复用既有 @keyframes spbSkel。
   */
  function achSkeleton() {
    const cfg = ACH.cfg;
    if (cfg.view === 'gems') {
      const gems = el('div', 'spba-gems');
      for (let r = 0; r < 5; r++) {
        const row = el('div', 'spba-tierrow');
        const head = el('div', 'spba-tierhead');
        head.appendChild(el('span', 'spba-tierdot'));
        head.appendChild(el('span', 'spba-skel-line'));
        row.appendChild(head);
        const list = el('div', 'spba-gemlist');
        for (let i = 0; i < 6; i++) list.appendChild(el('span', 'spba-skel-gem'));
        row.appendChild(list);
        gems.appendChild(row);
      }
      return gems;
    }
    const box = el('div', 'spba-album');
    const n = Math.max(1, cfg.count || 15);
    for (let i = 0; i < n; i++) {
      const card = el('div', 'spba-card spba-skel-card');
      card.appendChild(el('span', 'spba-skel-ic'));
      card.appendChild(el('span', 'spba-skel-nm'));
      card.appendChild(el('span', 'spba-skel-pct'));
      box.appendChild(card);
    }
    return box;
  }

  /** 全部已解锁成就（不截断），按当前排序 —— 分组 / 宝石墙用；achVisibleList 的截断语义保持不变 */
  function achAllSorted() {
    const recs = Object.keys(ACH.records).map(function (k) { return ACH.records[k]; });
    return achSort(achFlatten(recs, { gameName: achGameNameMap() }), ACH.cfg.sort);
  }

  /** 页码夹取：不重置 ACH.page（ensureAchievements 逐款刷新时页数会变），只把越界值夹回有效范围 */
  function achClampPage(total) {
    if (!total) { ACH.page = 0; return 0; }
    ACH.page = Math.min(Math.max(0, ACH.page || 0), total - 1);
    return ACH.page;
  }

  /**
   * 当前要渲染的模型。
   * 卡册·分组：轮转配额 → 按游戏分组 → 每页 15 张（分组块不跨页）
   * 卡册·汇总：全局排序 + 截断 count → 扁平分页（保留旧视角）
   * 宝石墙：按游戏分组、不分页，每款最多 count 枚（不套合计配额，否则 15 枚 ÷ 5 款只剩 3 枚）
   */
  function achPageModel() {
    const cfg = ACH.cfg;
    if (cfg.view === 'gems') {
      const groups = achGroupByGame(achAllSorted(), cfg.apps);
      groups.forEach(function (g) { g.items = g.items.slice(0, cfg.count); });
      return { kind: 'gems', groups: groups.filter(function (g) { return g.items.length; }), pages: [], page: 0 };
    }
    if (cfg.mode === 'all') {
      const flat = achChunk(achVisibleList(), ACH_PAGE_SIZE);
      return { kind: 'flat', groups: [], pages: flat, page: achClampPage(flat.length) };
    }
    const pages = achPaginateGroups(achAllocate(achAllSorted(), cfg.count, cfg.apps), ACH_PAGE_SIZE);
    return { kind: 'group', groups: [], pages: pages, page: achClampPage(pages.length) };
  }

  /** 组头：游戏名 · 枚数 · 该组最稀有%（游戏名可能为空 → App <appid> 兜底；续页标 i/n） */
  function achGroupHead(block) {
    const head = el('div', 'spba-grouphead');
    head.appendChild(el('span', 'spba-groupnm', block.game || ('App ' + block.appid)));
    let rarest = -1;
    (block.items || []).forEach(function (x) {
      if (x.pct >= 0 && (rarest < 0 || x.pct < rarest)) rarest = x.pct;
    });
    head.appendChild(el('span', 'spba-groupct',
      (block.items || []).length + ' 枚' + (rarest >= 0 ? ' · 最稀有 ' + achPctText(rarest) : '') + (block.cont ? ' · ' + block.cont : '')));
    return head;
  }

  /** 卡册·分组模式：一页 = 若干分组块（块不跨页） */
  function renderAchAlbumPage(blocks) {
    const box = el('div', 'spba-groups');
    (blocks || []).forEach(function (b) {
      const g = el('div', 'spba-group');
      g.appendChild(achGroupHead(b));
      const album = el('div', 'spba-album');
      b.items.forEach(function (x) { album.appendChild(achCard(x)); });
      g.appendChild(album);
      box.appendChild(g);
    });
    return box;
  }

  /** 宝石墙·分组模式：每款一组，组内仍按稀有度五档 */
  function renderAchGemsGroups(groups) {
    const box = el('div', 'spba-groups');
    (groups || []).forEach(function (g) {
      const wrap = el('div', 'spba-group');
      wrap.appendChild(achGroupHead(g));
      wrap.appendChild(renderAchGems(g.items));
      box.appendChild(wrap);
    });
    return box;
  }

  function renderAchShowcase() {
    const sec = ACH.sec;
    if (!sec) return;
    const cfg = ACH.cfg;
    const body = sec.querySelector('.spbsc-body');
    const sub = sec.querySelector('.spbsc-sub');
    const tools = sec.querySelector('.spbsc-tools');
    if (!body || !sub || !tools) return;
    body.textContent = '';
    tools.textContent = '';
    sec.classList.toggle('spbsc-off', !cfg.enabled);
    sec.classList.toggle('spbsc-fold', !!cfg.collapsed);
    const list = achVisibleList();
    const appCount = (cfg.apps || []).length;
    const model = achPageModel();
    const pageTotal = model.pages.length;
    sub.textContent = !cfg.enabled ? '已关闭'
      : ACH.loading ? '采集中 ' + ACH.progress + '/' + ACH.total
        : list.length ? list.length + ' 枚 · ' + achSortLabel(cfg.sort) + (cfg.collapsed ? ' · 已折叠' : '')
          + (cfg.view === 'album' && pageTotal > 1 ? ' · 第 ' + (model.page + 1) + '/' + pageTotal + ' 页' : '')
          : appCount ? '已选 ' + appCount + ' 款游戏' : '未选游戏';

    const defs = [];
    // 关闭态整块不挂载，所以这里永远只有「已开启」这一套工具（没有「开启…」按钮）
    defs.push({ t: '卡册', on: cfg.view === 'album', cls: 'spba-album-btn', fn: function () { setAchCfg({ view: 'album' }); } });
    defs.push({ t: '宝石墙', on: cfg.view === 'gems', cls: 'spba-gems-btn', fn: function () { setAchCfg({ view: 'gems' }); } });
    // 分组 / 汇总只对卡册有意义（宝石墙始终按游戏分组）
    if (cfg.view === 'album') {
      defs.push({ t: '分组', on: cfg.mode !== 'all', cls: 'spba-mode-group-btn', title: '按游戏分组，每页 15 张', fn: function () { setAchCfg({ mode: 'group' }); } });
      defs.push({ t: '汇总', on: cfg.mode === 'all', cls: 'spba-mode-all-btn', title: '跨游戏全局排序（不分组）', fn: function () { setAchCfg({ mode: 'all' }); } });
      // 翻页只改临时页码 + 重渲染：零请求（ACH.records 已持有全部数据）
      if (pageTotal > 1) {
        defs.push({ t: '‹', cls: 'spba-prev', title: '上一页', fn: function () { ACH.page = Math.max(0, model.page - 1); renderAchShowcase(); } });
        defs.push({ t: '›', cls: 'spba-next', title: '下一页', fn: function () { ACH.page = Math.min(pageTotal - 1, model.page + 1); renderAchShowcase(); } });
      }
    }
    defs.push({ t: '↑', cls: 'spba-up', title: '上移展柜', fn: function () { setAchCfg({ position: Math.max(0, cfg.position - 1) }); } });
    defs.push({ t: '↓', cls: 'spba-down', title: '下移展柜', fn: function () { setAchCfg({ position: cfg.position + 1 }); } });
    defs.push({ t: cfg.collapsed ? '展开' : '折叠', cls: 'spba-fold', title: cfg.collapsed ? '展开成就展柜' : '折叠成就展柜（只留标题栏）', fn: function () { setAchCfg({ collapsed: !cfg.collapsed }); } });
    defs.push({ t: '设置', cls: 'spba-cfg', fn: function () { toggleAchSettings(); } });
    defs.push({ t: '×', cls: 'spba-x', title: '关闭成就展柜（回游戏展柜设置里可重新打开）', fn: function () { setAchCfg({ enabled: false }); } });
    defs.forEach(function (d) {
      const b = el('button', 'spbsc-tool ' + d.cls + (d.on ? ' is-on' : ''), d.t);
      b.type = 'button';
      if (d.title) b.title = d.title;
      b.addEventListener('click', d.fn);
      tools.appendChild(b);
    });

    if (!cfg.enabled) return;
    // 折叠态只留标题栏：不渲染内容，也不发请求
    if (cfg.collapsed) return;
    if (!appCount) {
      // 必须截断冒泡：这个按钮在浮窗之外，点击冒泡到 document 会被「点浮窗外即关闭」的监听器
      // 当成外部点击，把刚打开的浮窗当场关掉（2026-12-12 sctl 实测复现）
      body.appendChild(showcaseEmpty('还没选游戏。点「去选游戏」从游戏库里挑几款，成就展柜只采集你选中的。',
        '去选游戏', function (ev) { ev.stopPropagation(); toggleAchSettings(true); openAchPicker(); }));
      return;
    }
    if (ACH.loading && !list.length) {
      body.appendChild(achSkeleton());
      body.appendChild(el('div', 'spba-note', '正在采集成就…（' + ACH.progress + '/' + ACH.total + '）'));
      return;
    }
    if (ACH.error && !list.length) {
      body.appendChild(showcaseEmpty(ACH.error, '重试', function () { ensureAchievements(true); }));
      return;
    }
    if (!list.length) {
      const never = !Object.keys(ACH.records).length;
      // 有 Key 且还没滚到：observer 尚未触发，不能说成「还没采集过」
      const pending = never && !ACH.loaded && !!readApiKey();
      const msg = ACH.error || (pending
        ? '滚动到此处时自动采集成就'
        : never
          ? '还没采集过。未配置 API Key 时每款游戏要下载 0.2~2.3MB 的公开成就页，建议只挑几款。'
          : '这几款游戏没有可展示的已解锁成就');
      body.appendChild(showcaseEmpty(msg, pending ? '立即采集' : (never ? '采集成就' : '重新采集'),
        function () { ensureAchievements(true); }));
      return;
    }
    if (cfg.view === 'gems') body.appendChild(renderAchGemsGroups(model.groups));
    else if (model.kind === 'flat') body.appendChild(renderAchAlbum(model.pages[model.page] || []));
    else body.appendChild(renderAchAlbumPage(model.pages[model.page] || []));
    if (ACH.stale) body.appendChild(el('div', 'spba-note', '读取失败，下面展示的是上次缓存（可能已过期）'));
    if (ACH.loading) {
      body.appendChild(el('div', 'spba-note', '正在采集 ' + ACH.progress + '/' + ACH.total + ' 款…'));
      const stop = el('button', 'spbsc-tool spba-stop', '停止');
      stop.type = 'button';
      stop.addEventListener('click', function () { ACH.aborted = true; });
      body.appendChild(stop);
    }
  }

  /** 当前页是否本人主页（g_steamID 是登录者，g_rgProfileData.steamid 才是页主） */
  function achOnOwnProfile() {
    const owner = String((SHOWCASE.profile && SHOWCASE.profile.steamid) || '');
    const self = resolveSelfSteamId();
    return !!(owner && self && owner === self);
  }

  /** 成就展柜在此页是否允许挂载：本人主页始终允许，他人主页要显式开 onOthers */
  function achAllowedHere() {
    if (!ACH.cfg || !ACH.cfg.enabled) return false;
    return achOnOwnProfile() || ACH.cfg.onOthers === true;
  }

  function setAchCfg(patch) {
    if (!ACH.cfg) ACH.cfg = normalizeAchCfg(readJson(ACH_CFG_KEY));
    ACH.cfg = normalizeAchCfg(Object.assign({}, ACH.cfg, patch));
    writeJson(ACH_CFG_KEY, ACH.cfg);
    // 这些变更会改变页数 / 页内容：页码归零（页码是临时态，绝不落盘 —— normalizeAchCfg 会静默丢弃未知字段）
    if (patch.sort != null || patch.count != null || patch.mode != null || patch.apps != null || patch.view != null || patch.collapsed === false) ACH.page = 0;
    if (patch.enabled != null || patch.onOthers != null) {
      // 总开关 / 他人主页开关：按「当前页是否允许」重新决定挂载或整块卸载
      if (achAllowedHere()) { mountAch(); startAch(); } else { unmountAch(); }
      return;
    }
    // 换了选单就把不在选单里的内存记录丢掉（否则移走的游戏成就还留在展柜上）
    if (patch.apps) {
      const keep = {};
      (ACH.cfg.apps || []).forEach(function (v) { keep[v] = 1; });
      Object.keys(ACH.records).forEach(function (id) {
        if (!keep[id]) delete ACH.records[id];
      });
      ACH.privateCount = 0;
    }
    if (!ACH.sec) return;   // 未挂载时只落盘，不碰 DOM
    if (patch.position != null) placeSection(ACH.sec, ACH.cfg.position);
    // 折叠时正在跑的采集立刻收手（无 Key 每款 0.2~2.3MB，折起来了还接着抓纯属浪费）
    if (patch.collapsed === true && ACH.loading) ACH.aborted = true;
    renderAchShowcase();
    if (ACH.cfg.enabled && !ACH.cfg.collapsed && patch.apps) startAch();
    // 从折叠展开回来：之前没预读缓存也没挂 observer，现在补上（命中缓存则零请求）
    if (patch.collapsed === false && !ACH.loading) {
      if (!ACH.loaded && hydrateAchFromCache()) { ACH.loaded = true; renderAchShowcase(); }
      if (readApiKey() && !Object.keys(ACH.records).length) ensureAchievements(false);
    }
  }

  /** 开启 / 变更选单后启动采集 */
  function startAch() {
    if (!ACH.cfg.enabled) return;
    if (!(ACH.cfg.apps || []).length) { renderAchShowcase(); return; }
    // 折叠态只留标题栏：不预读也不发请求
    if (ACH.cfg.collapsed) { renderAchShowcase(); return; }
    // 有 Key 走轻量档，自动采；无 Key 走降级档（重量），必须用户点了才动
    if (readApiKey()) ensureAchievements(false);
    else renderAchShowcase();
  }

  /* ------------------------- 成就展柜设置面板 ------------------------- */

  function buildAchSettings(sec) {
    const panel = el('div', 'spbsc-set');
    panel.hidden = true;
    const row = function (label, control) {
      const r = el('label', 'spbsc-set-row');
      r.appendChild(el('span', null, label));
      r.appendChild(control);
      return r;
    };

    // 总开关已移到「游戏展柜 → 设置」，这里不再放第二个开关，避免出现两个入口互相打架
    panel.appendChild(el('div', 'spbsc-set-note', '总开关：游戏展柜 → 设置'));

    const posDd = buildDropdown('spba-pos', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setAchCfg({ position: n });
    });
    panel.appendChild(row('插入位置', posDd.root));
    panel.__posDd = posDd;

    const sortDd = buildDropdown('spba-sort', function (v) {
      if (v) setAchCfg({ sort: v });
    });
    panel.appendChild(row('排序', sortDd.root));
    panel.__sortDd = sortDd;

    const countDd = buildDropdown('spba-count', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setAchCfg({ count: n });
    });
    panel.appendChild(row('展示数量', countDd.root));
    panel.__countDd = countDd;

    const pickBtn = el('button', 'spbsc-tool spba-pick-btn', '选择游戏');
    pickBtn.type = 'button';
    pickBtn.addEventListener('click', function () { openAchPicker(); });
    panel.appendChild(row('采集范围', pickBtn));
    panel.__pickBtn = pickBtn;

    const picker = el('div', 'spba-picker');
    picker.hidden = true;
    panel.appendChild(picker);
    panel.__picker = picker;

    const refresh = el('button', 'spbsc-tool', '重新采集');
    refresh.type = 'button';
    refresh.addEventListener('click', function () { ensureAchievements(true); });
    panel.appendChild(row('数据', refresh));

    const hint = el('div', 'spbsc-set-hint', '');
    panel.appendChild(hint);
    sec.querySelector('.spbsc-hd').appendChild(panel);
    panel.__hint = hint;
    return panel;
  }

  /** 选游戏面板：从对方的游戏库里勾选（最多 ACH_MAX_APPS 款） */
  function openAchPicker() {
    const panel = ACH.sec && ACH.sec.querySelector('.spbsc-set');
    if (!panel || !panel.__picker) return;
    const picker = panel.__picker;
    const build = function () {
      picker.textContent = '';
      // 按钮文案（选择游戏 N/12）只在 buildAchSettingsOptions 里刷新，而它原本只由打开浮窗触发 →
      // 勾选后不刷新就会陈旧（实测显示 3/12 而实际已选 5 款），所以每次重建都刷一次
      buildAchSettingsOptions(panel);
      const apps = SHOWCASE.apps || [];
      if (!apps.length) {
        picker.appendChild(el('div', 'spba-pick-note', SHOWCASE.loading ? '正在读取游戏库…' : '还没读到游戏库，点上面的「选择游戏」重新加载。'));
        return;
      }
      const chosen = {};
      (ACH.cfg.apps || []).forEach(function (v) { chosen[v] = 1; });
      const head = el('div', 'spba-pick-head');
      head.appendChild(el('span', null, '已选 ' + (ACH.cfg.apps || []).length + ' / ' + ACH_MAX_APPS + ' 款'));
      const clear = el('button', 'spbsc-tool', '清空');
      clear.type = 'button';
      clear.addEventListener('click', function () { setAchCfg({ apps: [] }); build(); });
      head.appendChild(clear);
      picker.appendChild(head);
      // 已选但不在库里的游戏：主列表来自页主游戏库前 200 款，选中的游戏若不在其中，
      // UI 里既看不到也无法取消勾选（实测 5 选只显示 3 个勾）。单独列一段，只做「取消」。
      const inLib = {};
      apps.slice(0, 200).forEach(function (a) { inLib[a.appid] = 1; });
      const orphans = (ACH.cfg.apps || []).filter(function (v) { return !inLib[v]; });
      if (orphans.length) {
        const olist = el('div', 'spba-pick-list spba-pick-orphan');
        orphans.forEach(function (v) {
          const lab = el('label', 'spba-pick-item');
          const c = el('input');
          c.type = 'checkbox';
          c.checked = true;
          c.addEventListener('change', function () {
            setAchCfg({ apps: (ACH.cfg.apps || []).filter(function (x) { return x !== v; }) });
            build();
          });
          lab.appendChild(c);
          lab.appendChild(el('span', 'spba-pick-nm', 'App ' + v + '（不在当前游戏库）'));
          olist.appendChild(lab);
        });
        picker.appendChild(olist);
      }
      const list = el('div', 'spba-pick-list');
      apps.slice(0, 200).forEach(function (a) {
        const lab = el('label', 'spba-pick-item');
        const c = el('input');
        c.type = 'checkbox';
        c.checked = !!chosen[a.appid];
        c.addEventListener('change', function () {
          const cur = (ACH.cfg.apps || []).slice();
          const idx = cur.indexOf(a.appid);
          if (c.checked && idx < 0) {
            if (cur.length >= ACH_MAX_APPS) { c.checked = false; return; }
            cur.push(a.appid);
          } else if (!c.checked && idx >= 0) {
            cur.splice(idx, 1);
          }
          setAchCfg({ apps: cur });
          build();
        });
        lab.appendChild(c);
        lab.appendChild(el('span', 'spba-pick-nm', a.name || ('App ' + a.appid)));
        if (a.min) lab.appendChild(el('span', 'spba-pick-h', formatHours(a.min) + ' 小时'));
        list.appendChild(lab);
      });
      picker.appendChild(list);
    };
    picker.hidden = false;
    build();
    if (!SHOWCASE.apps && !SHOWCASE.loading) ensureLibrary(false);
  }

  function buildAchSettingsOptions(panel) {
    if (!panel) return;
    const cfg = ACH.cfg;
    if (panel.__posDd) {
      const opts = positionOptions(ACH.sec);
      panel.__posDd.setOptions(opts, Math.min(cfg.position, opts.length - 1));
    }
    if (panel.__sortDd) {
      panel.__sortDd.setOptions(ACH_SORTS.map(function (s) { return { value: s.value, label: s.label }; }), cfg.sort);
    }
    if (panel.__countDd) {
      panel.__countDd.setOptions(ACH_COUNTS.map(function (n) { return { value: n, label: n + ' 枚' }; }), cfg.count);
    }
    if (panel.__pickBtn) {
      panel.__pickBtn.textContent = '选择游戏（' + (cfg.apps || []).length + '/' + ACH_MAX_APPS + '）';
    }
    const hint = panel.__hint;
    if (!hint) return;
    const parts = [];
    parts.push(readApiKey() ? 'API 加速已启用' : '无 API Key：点「重新采集」才会下载');
    // 卡册与宝石墙对「展示数量」的语义不同，必须写明，否则用户会以为坏了
    parts.push(cfg.view === 'gems'
      ? '展示数量 = 每款最多显示的枚数'
      : '展示数量 = 全部游戏合计，每页 15 张');
    hint.textContent = parts.join(' · ') + ' · 缓存 12 小时';
  }

  function toggleAchSettings(force) {
    const panel = ACH.sec && ACH.sec.querySelector('.spbsc-set');
    if (!panel) return;
    const show = force != null ? force : panel.hidden;
    panel.hidden = !show;
    ACH.sec.classList.toggle('spbsc-set-open', show);
    if (show) buildAchSettingsOptions(panel);
  }

  function initAchShowcase(profile) {
    ACH.cfg = normalizeAchCfg(readJson(ACH_CFG_KEY));
    // 总开关在游戏展柜的设置浮窗里：关掉就整块不挂载，页面上不留任何标题栏入口
    // 他人主页默认也不挂载（选单是访问者的、数据是页主的，错配只会空展柜 + 重请求）
    if (!achAllowedHere()) return;
    mountAch();
  }

  /** 挂载成就展柜（已挂载直接返回，内存里的成就记录保留，重开不重抓） */
  function mountAch() {
    if (ACH.sec) return;
    ACH.page = 0;   // ACH 是模块级单例，跨页面残留的页码必须归零
    let area = q('.profile_customization_area');
    if (!area) area = q('.profile_leftcol');
    if (!area) return;
    injectAchCSS();
    const sec = el('section', 'profile_customization spbsc spba');
    sec.dataset.spbSc = '1';
    sec.dataset.spba = '1';
    const hd = el('div', 'profile_customization_header spbsc-hd');
    hd.appendChild(el('span', 'spbsc-title', '成就展柜'));
    hd.appendChild(el('span', 'spbsc-sub', '最稀有'));
    const tools = el('div', 'spbsc-tools');
    hd.appendChild(tools);
    sec.appendChild(hd);
    const body = el('div', 'profile_customization_block spbsc-body');
    sec.appendChild(body);
    ACH.sec = sec;
    area.appendChild(sec);
    placeSection(sec, ACH.cfg.position);
    adoptHeaderStyle(sec, area);
    const panel = buildAchSettings(sec);
    ACH.docClick = function (ev) {
      if (panel.hidden) return;
      if (!panel.contains(ev.target) && !ev.target.closest('.spba-cfg')) toggleAchSettings(false);
    };
    document.addEventListener('click', ACH.docClick);
    renderAchShowcase();

    if (!ACH.cfg.enabled) return;
    if (!(ACH.cfg.apps || []).length) return;   // 没选游戏就不发任何请求
    // 折叠态只留标题栏：不预读缓存、不挂 observer，等用户展开时再动（setAchCfg 里补）
    if (ACH.cfg.collapsed) return;
    // 缓存预读：零请求。命中就直接渲染（无 Key 时不会自动采集，不预读就永远是空白）
    if (hydrateAchFromCache()) {
      ACH.loaded = true;
      renderAchShowcase();
    }
    if (readApiKey()) {
      // 轻量档：进入视口自动采
      if (typeof IntersectionObserver === 'function') {
        ACH.observer = new IntersectionObserver(function (entries) {
          if (entries.some(function (e) { return e.isIntersecting; })) {
            ACH.observer.disconnect();
            ACH.observer = null;
            ensureAchievements(false);
          }
        }, { rootMargin: '600px 0px' });
        ACH.observer.observe(sec);
      } else {
        ensureAchievements(false);
      }
    }
  }

  /** 卸载：关掉总开关后页面上不留标题栏入口，只能回游戏展柜设置里打开 */
  function unmountAch() {
    if (ACH.observer) { ACH.observer.disconnect(); ACH.observer = null; }
    if (ACH.docClick) { document.removeEventListener('click', ACH.docClick); ACH.docClick = null; }
    // 正在跑的采集立刻收手：无 Key 时每款 0.2~2.3MB，卸载了还接着抓纯属浪费
    if (ACH.loading) ACH.aborted = true;
    if (ACH.sec && ACH.sec.parentNode) ACH.sec.parentNode.removeChild(ACH.sec);
    ACH.sec = null;
  }

  function buildDropdown(cls, onChange) {
    const root = el('div', 'spbsc-dd ' + cls);
    root.tabIndex = 0;
    const cur = el('span', 'spbsc-dd-cur');
    const caret = el('span', 'spbsc-dd-caret', '⌄');
    const menu = el('div', 'spbsc-dd-menu');
    menu.hidden = true;
    root.appendChild(cur);
    root.appendChild(caret);
    root.appendChild(menu);

    let items = [];
    let value = '';

    function close() {
      menu.hidden = true;
      root.classList.remove('spbsc-dd-open');
    }
    function open() {
      menu.hidden = false;
      root.classList.add('spbsc-dd-open');
    }
    function apply(v) {
      value = String(v);
      items.forEach(function (it) {
        const on = String(it.value) === value;
        it.node.classList.toggle('spbsc-dd-on', on);
        if (on) cur.textContent = it.label;
      });
    }

    root.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (menu.hidden) open();
      else close();
    });
    root.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { close(); return; }
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        if (menu.hidden) open();
        else close();
      }
    });
    document.addEventListener('click', function (ev) {
      if (!root.contains(ev.target)) close();
    });

    return {
      root: root,
      get value() { return value; },
      setOptions: function (list, selected) {
        items = [];
        menu.textContent = '';
        (list || []).forEach(function (opt) {
          const b = el('button', 'spbsc-dd-item', opt.label);
          b.type = 'button';
          b.dataset.value = String(opt.value);
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            apply(opt.value);
            close();
            if (onChange) onChange(opt.value);
          });
          menu.appendChild(b);
          items.push({ value: opt.value, label: opt.label, node: b });
        });
        const hit = (list || []).filter(function (o) { return String(o.value) === String(selected); })[0];
        apply(hit ? hit.value : (list && list[0] ? list[0].value : ''));
      }
    };
  }

  function toggleSettings(force) {
    const panel = SHOWCASE.sec.querySelector('.spbsc-set');
    if (!panel) return;
    const next = typeof force === 'boolean' ? force : panel.hidden;
    panel.hidden = !next;
    SHOWCASE.sec.classList.toggle('spbsc-set-open', next);
    if (next) buildSettingsOptions(panel);
  }

  function buildSettingsOptions(panel) {
    const cfg = SHOWCASE.cfg;
    const posOpts = positionOptions(SHOWCASE.sec);
    if (panel.__posDd) panel.__posDd.setOptions(posOpts, Math.min(cfg.position, posOpts.length - 1));
    if (panel.__countDd) {
      panel.__countDd.setOptions(SHOWCASE_COUNTS.map(function (n) { return { value: n, label: n + ' 款' }; }), cfg.count);
    }
    // 徽章 / 成就总开关：勾选态必须跟各自落盘配置一致（面板可能是在别处关掉后重开的）
    if (panel.__badgeChk) panel.__badgeChk.checked = !!(BADGE.cfg && BADGE.cfg.enabled);
    if (panel.__achChk) panel.__achChk.checked = !!(ACH.cfg && ACH.cfg.enabled);
    if (panel.__achOthersChk) panel.__achOthersChk.checked = !!(ACH.cfg && ACH.cfg.onOthers);
    if (panel.__hmChk) panel.__hmChk.checked = hmCfgEnabled();
    if (panel.__scNote) {
      const badgeOn = !!(BADGE.cfg && BADGE.cfg.enabled);
      const achOn = !!(ACH.cfg && ACH.cfg.enabled);
      const own = achOnOwnProfile();
      const badgeTxt = badgeOn ? (BADGE.community.length ? '徽章 ' + BADGE.community.length + ' 枚' : '徽章 待读取') : '徽章 已隐藏';
      let achTxt = achOn ? ((ACH.cfg.apps || []).length ? '成就 已选 ' + ACH.cfg.apps.length + ' 款' : '成就 未选游戏') : '成就 已隐藏';
      if (achOn && !own && !(ACH.cfg && ACH.cfg.onOthers)) achTxt += '（本页是他人主页，未显示）';
      panel.__scNote.textContent = badgeTxt + ' · ' + achTxt;
    }
    const hint = panel.querySelector('.spbsc-set-hint');
    if (!hint) return;
    const cache = CACHE.read(libraryKey(SHOWCASE.profile.steamid));
    let age = '';
    if (cache && cache.ts) {
      const mins = Math.round((Date.now() - cache.ts) / 60000);
      age = mins < 60 ? mins + ' 分钟' : Math.round(mins / 60) + ' 小时';
    }
    if (readApiKey()) {
      hint.textContent = 'API 加速已启用' + (age ? ' · 缓存 ' + age + '前' : '') + ' · 缓存 12 小时';
    } else if (age) {
      hint.textContent = '缓存 ' + age + '前 · 填 API Key 可秒开';
    } else {
      hint.textContent = '首次读取约 14 MB · 填 API Key 可秒开';
    }
  }

  function setCfg(patch) {
    const wasOff = !SHOWCASE.cfg.enabled;
    SHOWCASE.cfg = normalizeShowcaseCfg(Object.assign({}, SHOWCASE.cfg, patch));
    writeJson(SHOWCASE_KEY, SHOWCASE.cfg);
    if (patch.position != null) placeSection(SHOWCASE.sec, SHOWCASE.cfg.position);
    renderShowcase();
    if (wasOff && SHOWCASE.cfg.enabled && !SHOWCASE.apps) ensureLibrary(false);
    // 关掉对比入口后视图会回落到封面墙：把库补上，别停在空态
    else if (SHOWCASE.cfg.enabled && SHOWCASE.cfg.view !== 'compare' && !SHOWCASE.apps && !SHOWCASE.loading) {
      ensureLibrary(false);
    }
  }

  function setView(view) {
    setCfg({ view: view });
    if (view === 'compare') {
      kickMyFriends();
      ensureCompare(false);
    } else if (!SHOWCASE.apps) {
      ensureLibrary(false);
    }
  }

  /* 不阻塞对比：好友列表到货后只补一次选人网格 */
  function kickMyFriends() {
    if (state.myFriends || state.myFriendsLoading) return;
    ensureMyFriends().then(function () {
      if (SHOWCASE.cfg && SHOWCASE.cfg.view === 'compare' && !PEER.loading) renderShowcase();
    });
  }

  function buildShowcase(profile) {
    const sec = el('section', 'profile_customization spbsc');
    sec.dataset.spbSc = '1';

    const hd = el('div', 'profile_customization_header spbsc-hd');
    hd.appendChild(el('span', 'spbsc-title', '游戏展柜'));
    hd.appendChild(el('span', 'spbsc-sub', '最常游玩'));
    const tools = el('div', 'spbsc-tools');
    hd.appendChild(tools);
    sec.appendChild(hd);

    const body = el('div', 'profile_customization_block spbsc-body');
    sec.appendChild(body);

    const panel = el('div', 'spbsc-set');
    panel.hidden = true;
    const row = function (label, control) {
      const r = el('label', 'spbsc-set-row');
      r.appendChild(el('span', null, label));
      r.appendChild(control);
      return r;
    };
    const chk = el('input');
    chk.type = 'checkbox';
    chk.className = 'spbsc-on-chk';
    chk.checked = SHOWCASE.cfg.enabled;
    chk.addEventListener('change', function () { setCfg({ enabled: chk.checked }); });
    panel.appendChild(row('启用展柜', chk));

    const posDd = buildDropdown('spbsc-pos', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setCfg({ position: n });
    });
    panel.appendChild(row('插入位置', posDd.root));
    panel.__posDd = posDd;

    const countDd = buildDropdown('spbsc-count', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setCfg({ count: n });
    });
    // v1.22.0 起封面墙 / 图标台共用该数量（书架固定 32）
    panel.appendChild(row('展示数量', countDd.root));
    panel.__countDd = countDd;

    const cmpChk = el('input');
    cmpChk.type = 'checkbox';
    cmpChk.className = 'spbsc-cmp-chk';
    cmpChk.checked = SHOWCASE.cfg.compareOn;
    cmpChk.addEventListener('change', function () {
      // 关掉入口时把选人面板一起收掉，不留半开的对比状态
      if (!cmpChk.checked) PEER.picker = false;
      setCfg({ compareOn: cmpChk.checked });
    });
    panel.appendChild(row('显示对比入口', cmpChk));

    // 徽章 / 成就展柜的总开关只放这里：关掉后页面整块不挂载，不留任何标题栏入口
    const badgeChk = el('input');
    badgeChk.type = 'checkbox';
    badgeChk.className = 'spbsc-badge-chk';
    badgeChk.addEventListener('change', function () {
      setBadgeCfg({ enabled: badgeChk.checked });
      buildSettingsOptions(panel);
    });
    panel.appendChild(row('徽章展柜', badgeChk));
    panel.__badgeChk = badgeChk;

    const achChk = el('input');
    achChk.type = 'checkbox';
    achChk.className = 'spbsc-ach-chk';
    achChk.addEventListener('change', function () {
      setAchCfg({ enabled: achChk.checked });
      buildSettingsOptions(panel);
    });
    panel.appendChild(row('成就展柜', achChk));
    panel.__achChk = achChk;

    const achOthersChk = el('input');
    achOthersChk.type = 'checkbox';
    achOthersChk.className = 'spbsc-ach-others-chk';
    achOthersChk.title = '他人主页上选单是访问者的、数据是页主的，容易空展柜并触发重请求，默认关闭';
    achOthersChk.addEventListener('change', function () {
      setAchCfg({ onOthers: achOthersChk.checked });
      buildSettingsOptions(panel);
    });
    panel.appendChild(row('他人主页也显示成就', achOthersChk));
    panel.__achOthersChk = achOthersChk;

    const hmChk = el('input');
    hmChk.type = 'checkbox';
    hmChk.className = 'spbsc-hm-chk';
    hmChk.addEventListener('change', function () {
      setHmCfg({ enabled: hmChk.checked });
      buildSettingsOptions(panel);
    });
    panel.appendChild(row('热力图展柜', hmChk));
    panel.__hmChk = hmChk;

    const scNote = el('div', 'spbsc-set-note', '');
    panel.appendChild(scNote);
    panel.__scNote = scNote;

    const keyRow = el('div', 'spbsc-set-key');
    keyRow.appendChild(el('span', 'spbsc-set-keylabel', 'API Key（可选，加速）'));
    const keyLine = el('div', 'spbsc-set-keyline');
    const keyIn = el('input', 'spbsc-set-input');
    keyIn.type = 'password';
    keyIn.autocomplete = 'off';
    keyIn.spellcheck = false;
    keyIn.placeholder = '粘贴 Steam Web API Key';
    keyIn.value = readApiKey();
    const keySave = el('button', 'spbsc-tool spbsc-key-save', readApiKey() ? '更新' : '保存');
    keySave.type = 'button';
    keySave.title = 'Steam Web API Key（只存本机；用于加速游戏库与好友列表）';
    keySave.addEventListener('click', async function () {
      const key = keyIn.value.trim();
      if (!key) {
        saveApiKey('');
        refreshLevelXpBar();
        buildSettingsOptions(panel);
        toast('已清除 API Key');
        return;
      }
      const self = resolveSelfSteamId();
      if (!self) { toast('请先登录 Steam'); return; }
      keySave.disabled = true;
      keySave.textContent = '验证中';
      try {
        const p = await validateApiKey(key, self);
        saveApiKey(key);
        toast('API Key 已保存：' + (p.personaname || ''));
      } catch (e) {
        toast('Key 验证失败：' + String(e && e.message ? e.message : e));
      }
      keySave.disabled = false;
      keySave.textContent = readApiKey() ? '更新' : '保存';
      refreshLevelXpBar();
      buildSettingsOptions(panel);
    });
    keyLine.appendChild(keyIn);
    keyLine.appendChild(keySave);
    keyRow.appendChild(keyLine);
    panel.appendChild(keyRow);

    const refresh = el('button', 'spbsc-tool', '刷新游戏库');
    refresh.type = 'button';
    refresh.addEventListener('click', function () { ensureLibrary(true); });
    panel.appendChild(row('数据', refresh));

    const hint = el('div', 'spbsc-set-hint', '数据来自公开游戏列表。');
    panel.appendChild(hint);
    hd.appendChild(panel);

    document.addEventListener('click', function (ev) {
      if (panel.hidden) return;
      if (!panel.contains(ev.target) && !ev.target.closest('.spbsc-cfg')) toggleSettings(false);
    });

    return sec;
  }

  function adoptHeaderStyle(sec, area) {
    const hd = sec.querySelector('.spbsc-hd');
    if (!hd) return;
    const ref = qa('.profile_customization_header', area).filter(function (h) { return !h.closest('.spbsc'); })[0];
    if (!ref) return;
    const cs = getComputedStyle(ref);
    if (cs.backgroundImage && cs.backgroundImage !== 'none') hd.style.backgroundImage = cs.backgroundImage;
    hd.style.backgroundColor = cs.backgroundColor;
    hd.style.color = cs.color;
    hd.style.fontSize = cs.fontSize;
    hd.style.fontWeight = cs.fontWeight;
    hd.style.fontFamily = cs.fontFamily;
    hd.style.letterSpacing = cs.letterSpacing;
    hd.style.padding = cs.padding;
    if (cs.textShadow && cs.textShadow !== 'none') hd.style.textShadow = cs.textShadow;
  }

  function initShowcase(profile) {
    let area = q('.profile_customization_area');
    if (!area) area = q('.profile_leftcol');
    if (!area) return;
    injectShowcaseCSS();
    SHOWCASE.profile = profile;
    SHOWCASE.cfg = normalizeShowcaseCfg(readJson(SHOWCASE_KEY));
    const sec = buildShowcase(profile);
    SHOWCASE.sec = sec;
    area.appendChild(sec);
    placeSection(sec, SHOWCASE.cfg.position);
    adoptHeaderStyle(sec, area);
    renderShowcase();

    if (!SHOWCASE.cfg.enabled) return;
    // 对比视图自己管数据（两份库串行抓），不要和展柜并发抢同一份 14 MB
    if (SHOWCASE.cfg.view === 'compare') {
      kickMyFriends();
      ensureCompare(false);
      return;
    }
    if (SHOWCASE.apps) return;
    if (typeof IntersectionObserver === 'function') {
      SHOWCASE.observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          SHOWCASE.observer.disconnect();
          SHOWCASE.observer = null;
          ensureLibrary(false);
        }
      }, { rootMargin: '600px 0px' });
      SHOWCASE.observer.observe(sec);
    } else {
      ensureLibrary(false);
    }
  }

  /* ------------------------------------------------------------------ *
   * 热力图展柜（v1.24.0）
   * 外观仿 GitHub 贡献热力图：双标签「入库热力图 / 活跃热力图」+ 右侧年份栏 + 月份/星期刻度 + 五档绿格。
   * 口径诚实：
   *  - Steam 不公开每款游戏的入库/购买时间（GetOwnedGames 只有 rtime_last_played 最后运行时间）；
   *  - 入库热力图走本机 localStorage 账本（按页主 SteamID 分账）：首次建库把现存库存记为基线（不伪造历史日期），
   *    此后每次读取游戏库时，未见过的新 appid 记入「首次发现日期」，已记日期永不覆盖、出库保留；
   *  - 活跃热力图按每款游戏 rtime_last_played 归组到「最后运行日期」计数（Steam 网页无逐次游玩流水，非当日时长）。
   * 默认挂在 .profile_customization_area 末尾（最后一个展柜、留言板 .profile_comment_area 之上），可 ↑↓/下拉移动、× 关闭。
   * 重开入口：游戏展柜 → 设置 → 热力图展柜（与徽章展柜 / 成就展柜同一模式）。
   * ------------------------------------------------------------------ */

  const HM_CFG_KEY = 'spb_hm_cfg_v1';
  const HM_LEDGER_PREFIX = 'spb_hm_ledger_v1_';
  const HM_GAMES_PREFIX = 'spb_hm_games_v1_';
  const HM_GAMES_TTL = 12 * 3600 * 1000;
  const HM_GAMES_KEEP = 6;

  const HM = {
    profile: null,
    sec: null,
    cfg: null,
    ledger: null,
    baselineCount: 0,
    games: null,
    loading: false,
    loaded: false,
    error: '',
    stale: false,
    observer: null,
    domObserver: null,
    pinning: false,
    docClick: null,
    inflight: null,
    tip: null
  };

  const HM_CSS = [
    'body.spb-on .spbhm .spbsc-body{position:relative}',
    'body.spb-on .spbhm .spbhm-main{display:flex;align-items:flex-start;gap:14px}',
    'body.spb-on .spbhm .spbhm-left{flex:1 1 auto;min-width:0}',
    'body.spb-on .spbhm .spbhm-headline{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 2px 10px;color:#e8eef7;font-size:12.5px;line-height:1.4}',
    'body.spb-on .spbhm .spbhm-headline b{color:#f6f8fa;font-weight:700}',
    'body.spb-on .spbhm .spbhm-headside{font-size:11px;color:#8b949e;white-space:nowrap}',
    'body.spb-on .spbhm .spbhm-frame{position:relative;background:#0d1117;border:1px solid rgba(255,255,255,.09);border-radius:10px;padding:10px 14px 10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.03)}',
    'body.spb-on .spbhm .spbhm-frame-top{display:flex;justify-content:flex-end;margin:-2px 0 2px}',
    'body.spb-on .spbhm .spbhm-cfglink{appearance:none;background:none;border:0;padding:2px 4px;color:#8b949e;font-family:inherit;font-size:11px;line-height:1.3;cursor:pointer;text-shadow:none}',
    'body.spb-on .spbhm .spbhm-cfglink:hover{color:#e6edf3}',
    'body.spb-on .spbhm .spbhm-scroll{overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.22) transparent}',
    'body.spb-on .spbhm .spbhm-grid{display:grid;grid-template-columns:30px repeat(var(--spbhm-cols,53),12px);grid-template-rows:16px repeat(7,12px);gap:3px;width:max-content;align-items:center}',
    'body.spb-on .spbhm .spbhm-m{font-size:10.5px;line-height:16px;color:#adbac7;width:0;overflow:visible;white-space:nowrap;user-select:none}',
    'body.spb-on .spbhm .spbhm-w{font-size:10.5px;line-height:12px;color:#adbac7;white-space:nowrap;user-select:none}',
    'body.spb-on .spbhm .spbhm-c{display:block;width:12px;height:12px;border-radius:2px;background:#161b22;cursor:default}',
    'body.spb-on .spbhm .spbhm-c:hover{box-shadow:0 0 0 1px rgba(255,255,255,.5)}',
    'body.spb-on .spbhm .spbhm-void{visibility:hidden}',
    'body.spb-on .spbhm .spbhm-c.lv0{background:#161b22}',
    'body.spb-on .spbhm .spbhm-c.lv1{background:#0e4429}',
    'body.spb-on .spbhm .spbhm-c.lv2{background:#006d32}',
    'body.spb-on .spbhm .spbhm-c.lv3{background:#26a641}',
    'body.spb-on .spbhm .spbhm-c.lv4{background:#39d353}',
    'body.spb-on .spbhm .spbhm-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;color:#8b949e;font-size:10.5px;line-height:1.45}',
    'body.spb-on .spbhm .spbhm-note{flex:1 1 auto;min-width:0}',
    'body.spb-on .spbhm .spbhm-warn{color:#f0b429}',
    'body.spb-on .spbhm .spbhm-legend{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;color:#adbac7}',
    'body.spb-on .spbhm .spbhm-lg{display:inline-block;width:10px;height:10px;border-radius:2px}',
    'body.spb-on .spbhm .spbhm-lg.lv0{background:#161b22;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
    'body.spb-on .spbhm .spbhm-lg.lv1{background:#0e4429}',
    'body.spb-on .spbhm .spbhm-lg.lv2{background:#006d32}',
    'body.spb-on .spbhm .spbhm-lg.lv3{background:#26a641}',
    'body.spb-on .spbhm .spbhm-lg.lv4{background:#39d353}',
    'body.spb-on .spbhm .spbhm-years{flex:0 0 68px;width:68px;display:flex;flex-direction:column;gap:4px;max-height:236px;overflow-y:auto;padding:38px 2px 4px 0;box-sizing:border-box;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}',
    'body.spb-on .spbhm .spbhm-y{appearance:none;display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:26px;padding:3px 4px;border:0;border-radius:6px;background:transparent;color:#adbac7;font-family:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap;text-align:center;text-shadow:none;transition:background-color .15s,color .15s}',
    'body.spb-on .spbhm .spbhm-y:hover{background:rgba(255,255,255,.07);color:#f0f6fc}',
    'body.spb-on .spbhm .spbhm-y.spbhm-y-on{background:linear-gradient(90deg,#1d4ed8,#4f46e5);color:#ffffff;font-weight:600;box-shadow:0 2px 10px rgba(59,90,246,.35)}',
    'body.spb-on .spbhm-tip{position:fixed;left:0;top:0;z-index:99999;max-width:280px;padding:8px 10px;border-radius:8px;background:rgba(13,17,23,.97);border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 28px rgba(0,0,0,.65);color:#e6edf3;font-size:11.5px;line-height:1.45;pointer-events:none;text-align:left;white-space:normal}',
    'body.spb-on .spbhm-tip[hidden]{display:none}',
    'body.spb-on .spbhm-tip b{display:block;font-size:11.5px;color:#ffffff;margin-bottom:2px}',
    'body.spb-on .spbhm-tip .spbhm-tip-c{color:#7ee787;font-weight:600;margin-bottom:3px}',
    'body.spb-on .spbhm-tip .spbhm-tip-g{display:block;font-size:10.5px;color:#b8c2d0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}',
    'body.spb-on .spbhm .spbhm-skel-grid{display:grid;grid-template-columns:repeat(26,minmax(0,1fr));gap:3px;margin-top:8px}',
    'body.spb-on .spbhm .spbhm-skel-c{aspect-ratio:1;border-radius:2px;background:rgba(255,255,255,.06)}',
    'body.spb-on .spbhm .spbhm-hint{margin-top:8px;font-size:10.5px;line-height:1.55;color:#8b949e}'
  ].join('\n');

  function injectHmCSS() {
    if (q('#spbhm-style')) return;
    const style = el('style');
    style.id = 'spbhm-style';
    style.textContent = HM_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function hmCfgEnabled() {
    return HM.cfg ? HM.cfg.enabled : normalizeHmCfg(readJson(HM_CFG_KEY)).enabled;
  }

  function hmLedgerKey(steamid) { return HM_LEDGER_PREFIX + steamid; }
  function hmGamesCacheKey(steamid) { return HM_GAMES_PREFIX + steamid; }
  function localTodayKey() { return tsToLocalDayKey(Math.floor(Date.now() / 1000)); }

  function readHmLedger(steamid) {
    const raw = readJson(hmLedgerKey(steamid));
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.base) || !raw.added || typeof raw.added !== 'object') {
      return { ledger: null, baselineCount: 0 };
    }
    const clean = updateLedger(raw, [], localTodayKey());
    return { ledger: clean.ledger, baselineCount: clean.baselineCount };
  }

  function applyGamesToLedger(games) {
    if (!Array.isArray(games) || !games.length || !HM.profile || !HM.profile.steamid) return false;
    const res = updateLedger(HM.ledger, games.map(function (g) { return g.appid; }), localTodayKey());
    HM.ledger = res.ledger;
    HM.baselineCount = res.baselineCount;
    writeJson(hmLedgerKey(HM.profile.steamid), HM.ledger);
    return true;
  }

  function hideHmTip() {
    if (HM.tip) HM.tip.hidden = true;
  }

  function unmountHm() {
    if (HM.observer) { HM.observer.disconnect(); HM.observer = null; }
    if (HM.domObserver) { HM.domObserver.disconnect(); HM.domObserver = null; }
    if (HM.docClick) { document.removeEventListener('click', HM.docClick); HM.docClick = null; }
    hideHmTip();
    if (HM.tip && HM.tip.parentNode) HM.tip.parentNode.removeChild(HM.tip);
    HM.tip = null;
    if (HM.sec && HM.sec.parentNode) HM.sec.parentNode.removeChild(HM.sec);
    HM.sec = null;
  }

  async function fetchHmGames(steamid) {
    const id = String(steamid || '');
    let list = null;
    let lastErr = '';
    const res = await reqText('/profiles/' + id + '/games/?tab=all&sort=playtime&l=english', { channel: 'html', timeout: 25000 });
    if (res.ok) {
      list = parseHmGamesBlob(res.text);
      if (!list.length) {
        list = null;
        lastErr = '未读到游戏数据（库存可能未公开）';
      }
    } else {
      lastErr = res.err || ('HTTP ' + res.status);
    }
    if (!list && readApiKey()) {
      try {
        const json = await apiGet('/IPlayerService/GetOwnedGames/v1/', {
          steamid: id, include_appinfo: 1, include_played_free_games: 1
        });
        const apiList = mapApiHmGames(json);
        if (apiList.length) list = apiList;
        else lastErr = lastErr || 'API 未返回游戏';
      } catch (e) {
        lastErr = String(e && e.message ? e.message : e);
      }
    }
    if (!list || !list.length) throw new Error(lastErr || '游戏库读取失败');
    return list;
  }

  function applyHmGames(list, stale) {
    HM.games = list;
    HM.loaded = true;
    HM.stale = !!stale;
    applyGamesToLedger(list);
  }

  function ensureHmData(force) {
    if (!HM.profile || !HM.profile.steamid) return Promise.resolve(null);
    const id = String(HM.profile.steamid);
    if (!force) {
      const fresh = CACHE.fresh(hmGamesCacheKey(id), HM_GAMES_TTL);
      if (Array.isArray(fresh) && fresh.length) {
        HM.error = '';
        applyHmGames(fresh, false);
        if (HM.sec) renderHm();
        return Promise.resolve(fresh);
      }
    }
    if (HM.inflight) return HM.inflight;
    HM.loading = true;
    HM.error = '';
    renderHm();
    HM.inflight = (async function () {
      try {
        const list = await fetchHmGames(id);
        applyHmGames(list, false);
        HM.error = '';
        CACHE.write(hmGamesCacheKey(id), list);
        CACHE.lru('hmg', id, HM_GAMES_KEEP, HM_GAMES_PREFIX);
      } catch (e) {
        HM.loaded = true;
        HM.error = String(e && e.message ? e.message : e);
        const staleList = HM.games && HM.games.length ? HM.games : CACHE.stale(hmGamesCacheKey(id));
        if (Array.isArray(staleList) && staleList.length) {
          HM.games = staleList;
          applyGamesToLedger(staleList);
          HM.stale = true;
        }
      } finally {
        HM.loading = false;
        HM.inflight = null;
        renderHm();
      }
      return HM.games;
    })();
    return HM.inflight;
  }

  function setHmCfg(patch) {
    if (!HM.cfg) HM.cfg = normalizeHmCfg(readJson(HM_CFG_KEY));
    HM.cfg = normalizeHmCfg(Object.assign({}, HM.cfg, patch));
    writeJson(HM_CFG_KEY, HM.cfg);
    if (patch.enabled != null) {
      if (HM.cfg.enabled) mountHm();
      else unmountHm();
      const globalChk = SHOWCASE.sec && SHOWCASE.sec.querySelector('.spbsc-hm-chk');
      if (globalChk) globalChk.checked = HM.cfg.enabled;
      return;
    }
    if (!HM.sec) return;
    if (patch.position != null) placeSection(HM.sec, HM.cfg.position);
    hideHmTip();
    renderHm();
  }

  /**
   * 按 DOM 相邻位置逐格移动（从「最后」position=40 点一次 ↑ 也能立刻动一格），
   * 落盘的 position 换算为「它前面有几个官方展柜」，与 placeSection 的刷新后语义保持一致。
   */
  function moveHmBy(delta) {
    const sec = HM.sec;
    if (!sec || !sec.parentElement || !HM.cfg) return;
    const area = sec.parentElement;
    if (delta < 0 && sec.previousElementSibling) {
      area.insertBefore(sec, sec.previousElementSibling);
    } else if (delta > 0 && sec.nextElementSibling) {
      area.insertBefore(sec.nextElementSibling, sec);
    } else {
      return;
    }
    const kids = Array.prototype.slice.call(area.children || []);
    let officialBefore = 0;
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i];
      if (k === sec) break;
      if (k.classList && k.classList.contains('profile_customization') && !k.dataset.spbSc) officialBefore++;
    }
    HM.cfg = normalizeHmCfg(Object.assign({}, HM.cfg, { position: officialBefore }));
    writeJson(HM_CFG_KEY, HM.cfg);
    hideHmTip();
    renderHm();
  }

  function toggleHmSettings(force) {
    const panel = HM.sec && HM.sec.querySelector('.spbsc-set');
    if (!panel) return;
    const show = force != null ? force : panel.hidden;
    panel.hidden = !show;
    HM.sec.classList.toggle('spbsc-set-open', show);
    if (show) buildHmSettingsOptions(panel);
  }

  function buildHmSettings(sec) {
    const panel = el('div', 'spbsc-set');
    panel.hidden = true;
    const row = function (label, control) {
      const r = el('label', 'spbsc-set-row');
      r.appendChild(el('span', null, label));
      r.appendChild(control);
      return r;
    };

    panel.appendChild(el('div', 'spbsc-set-note', '重开总开关：游戏展柜 → 设置 → 热力图展柜'));

    const posDd = buildDropdown('spbhm-pos', function (v) {
      const n = Number(v);
      if (Number.isFinite(n)) setHmCfg({ position: n });
    });
    panel.appendChild(row('插入位置', posDd.root));
    panel.__posDd = posDd;

    const refresh = el('button', 'spbsc-tool spbhm-refresh', '刷新数据');
    refresh.type = 'button';
    refresh.title = '立即重新读取游戏库并更新本地账本';
    refresh.addEventListener('click', function () {
      ensureHmData(true);
    });
    panel.appendChild(row('数据', refresh));

    const hint = el('div', 'spbsc-set-hint', '');
    panel.appendChild(hint);
    panel.__hint = hint;
    sec.querySelector('.spbsc-hd').appendChild(panel);
    return panel;
  }

  function buildHmSettingsOptions(panel) {
    if (!panel) return;
    if (panel.__posDd && HM.sec && HM.cfg) {
      const opts = positionOptions(HM.sec);
      panel.__posDd.setOptions(opts, Math.min(HM.cfg.position, opts.length - 1));
    }
    if (panel.__hint) {
      const id = (HM.profile || {}).steamid || '';
      const c = CACHE.read(hmGamesCacheKey(id));
      let age = '';
      if (c && c.ts) {
        const mins = Math.round((Date.now() - c.ts) / 60000);
        age = mins < 1 ? '刚刚' : (mins < 60 ? mins + ' 分钟前' : Math.round(mins / 60) + ' 小时前');
      }
      panel.__hint.textContent = 'Steam 不公开真实入库时间：入库标签为本机账本（基线 '
        + HM.baselineCount + ' 款，按主页分开记账）；活跃标签按最后运行日期归组。游戏库缓存 12 小时'
        + (age ? ' · 上次 ' + age : '');
    }
  }

  function hmSkeletonNode() {
    const box = el('div', 'spbhm-frame');
    const grid = el('div', 'spbhm-skel-grid');
    for (let i = 0; i < 156; i++) {
      const c = el('i', 'spbhm-skel-c');
      c.style.opacity = String(0.35 + ((i * 37) % 60) / 100);
      grid.appendChild(c);
    }
    box.appendChild(grid);
    return box;
  }

  function buildHmGrid(model, tab, itemsByDate) {
    const grid = el('div', 'spbhm-grid');
    grid.style.setProperty('--spbhm-cols', String(model.weekCount));
    model.months.forEach(function (m) {
      const lab = el('span', 'spbhm-m', m.label);
      lab.style.gridColumn = String(m.col + 2);
      lab.style.gridRow = '1';
      grid.appendChild(lab);
    });
    [{ r: 1, t: '周一' }, { r: 3, t: '周三' }, { r: 5, t: '周五' }].forEach(function (w) {
      const lab = el('span', 'spbhm-w', w.t);
      lab.style.gridColumn = '1';
      lab.style.gridRow = String(w.r + 2);
      grid.appendChild(lab);
    });
    for (let c = 0; c < model.columns.length; c++) {
      for (let r = 0; r < 7; r++) {
        const cell = model.columns[c][r];
        const sq = el('i', 'spbhm-c lv' + cell.level + (cell.inRange ? '' : ' spbhm-void'));
        sq.style.gridColumn = String(c + 2);
        sq.style.gridRow = String(r + 2);
        sq.dataset.day = cell.date;
        sq.dataset.count = String(cell.count);
        sq.dataset.level = String(cell.level);
        grid.appendChild(sq);
      }
    }

    grid.addEventListener('mousemove', function (ev) {
      if (!HM.tip) return;
      const sq = ev.target && ev.target.closest ? ev.target.closest('.spbhm-c') : null;
      if (!sq || sq.classList.contains('spbhm-void')) { hideHmTip(); return; }
      const day = sq.dataset.day || '';
      const count = Number(sq.dataset.count) || 0;
      const p = parseDayKey(day);
      HM.tip.textContent = '';
      HM.tip.appendChild(el('b', null, p ? (p.y + ' 年 ' + p.m + ' 月 ' + p.d + ' 日') : day));
      HM.tip.appendChild(el('div', 'spbhm-tip-c', count + (tab === 'active' ? ' 款最后活跃' : ' 款入库')));
      const names = itemsByDate[day] || [];
      names.slice(0, 5).forEach(function (nm) { HM.tip.appendChild(el('span', 'spbhm-tip-g', nm)); });
      if (names.length > 5) HM.tip.appendChild(el('span', 'spbhm-tip-g', '… 共 ' + names.length + ' 款'));
      HM.tip.hidden = false;
      const tw = HM.tip.offsetWidth || 180;
      const th = HM.tip.offsetHeight || 60;
      const vw = (typeof window !== 'undefined' && window.innerWidth) || 1200;
      const vh = (typeof window !== 'undefined' && window.innerHeight) || 900;
      let left = ev.clientX + 14;
      if (left + tw > vw - 8) left = ev.clientX - tw - 14;
      left = Math.max(8, Math.min(left, Math.max(8, vw - tw - 8)));
      let top = ev.clientY + 14;
      if (top + th > vh - 8) top = ev.clientY - th - 14;
      top = Math.max(8, Math.min(top, Math.max(8, vh - th - 8)));
      HM.tip.style.left = Math.round(left) + 'px';
      HM.tip.style.top = Math.round(top) + 'px';
    });
    grid.addEventListener('mouseleave', hideHmTip);
    return grid;
  }

  function renderHm() {
    const sec = HM.sec;
    if (!sec || !HM.cfg) return;
    const cfg = HM.cfg;
    const body = sec.querySelector('.spbsc-body');
    const sub = sec.querySelector('.spbsc-sub');
    const tools = sec.querySelector('.spbsc-tools');
    if (!body || !sub || !tools) return;
    body.textContent = '';
    tools.textContent = '';
    sub.textContent = cfg.tab === 'active' ? '最后运行日' : '本地账本';

    const tabDefs = [
      { t: '入库热力图', tab: 'add', title: '按本地入库账本统计每天首次入库的游戏数' },
      { t: '活跃热力图', tab: 'active', title: '按每款游戏最后运行日期归组计数（非当日游玩时长）' }
    ];
    tabDefs.forEach(function (d) {
      const on = cfg.tab === d.tab;
      const b = el('button', 'spbsc-tool spbhm-tab' + (on ? ' is-on' : '') + ' spbhm-tab-' + d.tab, d.t);
      b.type = 'button';
      b.title = d.title;
      b.addEventListener('click', function () { if (cfg.tab !== d.tab) setHmCfg({ tab: d.tab }); });
      tools.appendChild(b);
    });

    const defs = [
      { t: '↑', cls: 'spbhm-up', title: '上移展柜', fn: function () { moveHmBy(-1); } },
      { t: '↓', cls: 'spbhm-down', title: '下移展柜', fn: function () { moveHmBy(1); } },
      { t: '设置', cls: 'spbhm-cfg', title: '热力图展柜设置', fn: function () { toggleHmSettings(); } },
      { t: '×', cls: 'spbhm-x', title: '关闭热力图展柜（在「游戏展柜 → 设置 → 热力图展柜」可重新打开）', fn: function () { setHmCfg({ enabled: false }); } }
    ];
    defs.forEach(function (d) {
      const b = el('button', 'spbsc-tool ' + d.cls, d.t);
      b.type = 'button';
      if (d.title) b.title = d.title;
      b.addEventListener('click', d.fn);
      tools.appendChild(b);
    });

    if (!cfg.enabled) return;

    if (!HM.games || !HM.games.length) {
      if (HM.loaded && HM.error) {
        body.appendChild(showcaseEmpty(HM.error, '重试', function () { ensureHmData(true); }));
        body.appendChild(el('div', 'spbhm-hint', '提示：游戏库未公开时无法统计；也可在「游戏展柜 → 设置」填写 API Key 作为备选通道。'));
      } else {
        body.appendChild(hmSkeletonNode());
        body.appendChild(el('div', 'spbhm-hint', HM.loading ? '正在读取游戏库并更新本地账本…' : '滚动到此处时自动读取游戏库（缓存 12 小时）'));
      }
      return;
    }

    const today = localTodayKey();
    const yearOpts = hmYearOptions(cfg.tab, HM.games, HM.ledger, today);
    const yearVal = yearOpts.some(function (o) { return o.value === cfg.year; }) ? cfg.year : 'past';
    const counts = cfg.tab === 'active' ? activeToDateCounts(HM.games) : ledgerToDateCounts(HM.ledger);
    const itemsByDate = hmItemsByDate(cfg.tab, HM.ledger, HM.games);
    const model = buildHeatmapModel(counts, { year: yearVal, today: today });

    const main = el('div', 'spbhm-main');
    const left = el('div', 'spbhm-left');

    const headline = el('div', 'spbhm-headline');
    const hlLeft = el('span', 'spbhm-hl-txt');
    const periodLabel = model.year === 'past' ? '过去一年 ' : (model.year + ' 年 ');
    hlLeft.appendChild(document.createTextNode(periodLabel));
    hlLeft.appendChild(el('b', 'spbhm-total', model.total.toLocaleString ? model.total.toLocaleString('en-US') : String(model.total)));
    hlLeft.appendChild(document.createTextNode(cfg.tab === 'active' ? ' 款最后活跃' : ' 款入库'));
    headline.appendChild(hlLeft);
    headline.appendChild(el('span', 'spbhm-headside', model.activeDays + ' 天有记录'));
    left.appendChild(headline);

    const frame = el('div', 'spbhm-frame');
    const ftop = el('div', 'spbhm-frame-top');
    const cfgLink = el('button', 'spbhm-cfglink', '热力图设置 ⌄');
    cfgLink.type = 'button';
    cfgLink.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleHmSettings(true);
    });
    ftop.appendChild(cfgLink);
    frame.appendChild(ftop);

    const scroll = el('div', 'spbhm-scroll');
    scroll.appendChild(buildHmGrid(model, cfg.tab, itemsByDate));
    frame.appendChild(scroll);

    const foot = el('div', 'spbhm-foot');
    const note = el('span', 'spbhm-note');
    const noteText = cfg.tab === 'active'
      ? '按每款游戏「最后运行日期」归组 · 非当日游玩时长'
      : '本地账本统计 · 首次建库记为基线（不含存量），此后按首次发现日期计入';
    note.appendChild(document.createTextNode(noteText));
    if (HM.stale || HM.error) {
      note.appendChild(document.createTextNode(' · '));
      note.appendChild(el('span', 'spbhm-warn', HM.stale ? '刷新失败，当前为缓存数据' : HM.error));
    }
    foot.appendChild(note);
    const legend = el('span', 'spbhm-legend');
    legend.appendChild(el('span', null, '少'));
    for (let lv = 0; lv <= 4; lv++) legend.appendChild(el('i', 'spbhm-lg lv' + lv));
    legend.appendChild(el('span', null, '更多'));
    foot.appendChild(legend);
    frame.appendChild(foot);
    left.appendChild(frame);
    main.appendChild(left);

    const rail = el('div', 'spbhm-years');
    let onBtn = null;
    yearOpts.forEach(function (o) {
      const on = o.value === yearVal;
      const b = el('button', 'spbhm-y' + (on ? ' spbhm-y-on' : ''), o.label);
      b.type = 'button';
      b.dataset.year = String(o.value);
      if (on) onBtn = b;
      b.addEventListener('click', function () { setHmCfg({ year: o.value }); });
      rail.appendChild(b);
    });
    main.appendChild(rail);
    body.appendChild(main);

    // 横向滚动默认停在最右（最近月份），年份栏若选中了较早年份则滚动到可见位置
    scroll.scrollLeft = scroll.scrollWidth;
    if (onBtn) rail.scrollTop = Math.max(0, onBtn.offsetTop - rail.offsetTop - 40);

    const panel = sec.querySelector('.spbsc-set');
    if (panel && !panel.hidden) buildHmSettingsOptions(panel);
  }

  function mountHm() {
    if (HM.sec) return;
    let area = q('.profile_customization_area');
    if (!area) area = q('.profile_leftcol');
    if (!area) return;
    if (!HM.profile || !HM.profile.steamid) return;
    qa('.profile_customization.spbhm', area).forEach(function (n) {
      if (n !== HM.sec && n.parentNode) n.parentNode.removeChild(n);
    });
    injectHmCSS();

    const sec = el('section', 'profile_customization spbsc spbhm');
    sec.dataset.spbSc = '1';
    sec.dataset.spbhm = '1';
    const hd = el('div', 'profile_customization_header spbsc-hd');
    hd.appendChild(el('span', 'spbsc-title', '热力图'));
    hd.appendChild(el('span', 'spbsc-sub', '本地账本'));
    const tools = el('div', 'spbsc-tools');
    hd.appendChild(tools);
    sec.appendChild(hd);
    const body = el('div', 'profile_customization_block spbsc-body');
    sec.appendChild(body);
    HM.sec = sec;

    area.appendChild(sec);
    placeSection(sec, HM.cfg.position);
    adoptHeaderStyle(sec, area);
    const panel = buildHmSettings(sec);

    HM.ledger = null;
    HM.baselineCount = 0;
    const savedLedger = readHmLedger(HM.profile.steamid);
    HM.ledger = savedLedger.ledger;
    HM.baselineCount = savedLedger.baselineCount;

    if (!HM.tip) {
      HM.tip = el('div', 'spbhm-tip');
      HM.tip.hidden = true;
      document.body.appendChild(HM.tip);
    }

    HM.docClick = function (ev) {
      if (panel.hidden) return;
      const t = ev.target;
      if (!t) return;
      if (!panel.contains(t) && !(t.closest && (t.closest('.spbhm-cfg') || t.closest('.spbhm-cfglink')))) {
        toggleHmSettings(false);
      }
    };
    document.addEventListener('click', HM.docClick);

    // 默认「最后」位置固定贴尾：其它展柜后续 append 到容器末尾时，热力图仍保持在最后（留言板之上），直到用户手动上移它
    if (typeof MutationObserver === 'function') {
      HM.domObserver = new MutationObserver(function (records) {
        if (HM.pinning || !HM.sec || !HM.cfg) return;
        const curArea = HM.sec.parentElement;
        if (!curArea) return;
        if (HM.cfg.position < officialSections(curArea).length) return;
        if (curArea.lastElementChild === HM.sec) return;
        // 只响应「别的节点被插到热力图后面」；热力图自己被 moveHmBy / placeSection 移动时不回拽
        const foreignAfter = (records || []).some(function (r) {
          return Array.prototype.some.call(r.addedNodes || [], function (n) {
            if (n === HM.sec || n.nodeType !== 1 || n.parentElement !== curArea) return false;
            const kids = Array.prototype.slice.call(curArea.children);
            return kids.indexOf(n) > kids.indexOf(HM.sec);
          });
        });
        if (!foreignAfter) return;
        HM.pinning = true;
        try { placeSection(HM.sec, HM.cfg.position); } finally { HM.pinning = false; }
      });
      HM.domObserver.observe(area, { childList: true });
    }

    const fresh = CACHE.fresh(hmGamesCacheKey(HM.profile.steamid), HM_GAMES_TTL);
    if (Array.isArray(fresh) && fresh.length) {
      applyHmGames(fresh, false);
      HM.error = '';
      renderHm();
      return;
    }
    const staleList = CACHE.stale(hmGamesCacheKey(HM.profile.steamid));
    if (Array.isArray(staleList) && staleList.length) {
      HM.games = staleList;
      HM.stale = true;
    }
    renderHm();

    if (typeof IntersectionObserver === 'function') {
      HM.observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          if (HM.observer) { HM.observer.disconnect(); HM.observer = null; }
          ensureHmData(false);
        }
      }, { rootMargin: '600px 0px' });
      HM.observer.observe(sec);
    } else {
      ensureHmData(false);
    }
  }

  function initHmShowcase(profile) {
    HM.profile = profile;
    HM.cfg = normalizeHmCfg(readJson(HM_CFG_KEY));
    if (!HM.cfg.enabled) return;
    mountHm();
  }

  function init() {
    const rightcol = q('.profile_rightcol');
    if (!rightcol) return false;
    const profile = window.g_rgProfileData;
    if (!profile || !profile.steamid) return false;

    document.body.classList.add('spb-on');
    injectCSS();
    state.levels = readLevelCache();
    seedLevelsFromPage();

    decorateHeader(profile);
    // v1.19.0 等级框升级进度：异步补，不阻塞首屏；失败只影响这一块
    ensureLevelXp(profile.steamid).catch(function () { /* 已在内部降级为不显示 */ });
    decorateStatus();
    decorateCounts();

    const idCard = buildIdCard(profile);
    rightcol.insertBefore(idCard, rightcol.firstChild);

    const recentCard = buildRecentCard(parseRecentGames(document));
    const friendsCard = buildFriendsCard(profile);
    // anchor 必须提升为 rightcol 的直接子节点，否则 insertBefore 会抛 NotFoundError
    // （部分主页把 .profile_group_links 嵌在 .responsive_count_link_area 里）
    let anchor = q('.profile_group_links', rightcol);
    while (anchor && anchor.parentElement !== rightcol) anchor = anchor.parentElement;
    if (anchor && anchor.parentElement === rightcol) {
      if (recentCard) rightcol.insertBefore(recentCard, anchor);
      rightcol.insertBefore(friendsCard, anchor);
    } else {
      if (recentCard) rightcol.appendChild(recentCard);
      rightcol.appendChild(friendsCard);
    }

    loadFriends(friendsCard, profile);
    try {
      initShowcase(profile);
    } catch (e) {
      /* 展柜是增强项，失败不能拖垮整页 */
      if (window.console && console.warn) console.warn('[spb] showcase init failed', e);
    }
    try {
      initBadgeShowcase(profile);
    } catch (e) {
      /* 徽章展柜同样是增强项 */
      if (window.console && console.warn) console.warn('[spb] badge showcase init failed', e);
    }
    try {
      initSideBadges(profile);
    } catch (e) {
      /* 右栏徽章自定义失败不影响右栏原生块 */
      if (window.console && console.warn) console.warn('[spb] side badges init failed', e);
    }
    try {
      initAchShowcase(profile);
    } catch (e) {
      /* 成就展柜同样是增强项 */
      if (window.console && console.warn) console.warn('[spb] achievement showcase init failed', e);
    }
    try {
      initHmShowcase(profile);
    } catch (e) {
      /* 热力图展柜同样是增强项，失败不影响主页其余部分 */
      if (window.console && console.warn) console.warn('[spb] heatmap showcase init failed', e);
    }
    return true;
  }

  // 只在个人主页根路径生效（/id/x/friends/ 等子页面直接退出，避免空转重试）
  if (!/^\/(id|profiles)\/[^/]+\/?$/.test(location.pathname)) return;

  if (!init()) {
    let tries = 0;
    const timer = setInterval(function () {
      tries++;
      if (init() || tries > 10) clearInterval(timer);
    }, 400);
  }
})();
