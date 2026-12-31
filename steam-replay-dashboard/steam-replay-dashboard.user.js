// ==UserScript==
// @name         Steam 年度回顾仪表板
// @name:en      Steam Replay Dashboard
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      1.7.0
// @description  在 Steam 年度回顾页叠加浮窗仪表板：Top3 封面焦点、总时长、每月游戏时间（占比）、一句话短评（换一句）、每月最爱网格、游玩标签雷达、游戏发行年代环、游玩设备表、社区动态、5套配色主题、隐私模式，并提供年度大奖回顾（2016 起历届获奖名单与你的回顾交集）、年度消费与年度入库视图，可一键导出 JSON。
// @description:en  A floating year-in-review dashboard over Steam Replay: playtime, monthly curve, top games, achievements and platform split, plus a Steam Awards retrospective (winners since 2016 cross-referenced with your replay), a yearly spending view (multi-currency purchase history) and a yearly license view that classifies CDKey, store, free and gift acquisitions. One-click JSON export.
// @author       SmallFork & SmallRob
// @match        https://store.steampowered.com/replay/*
// @match        https://store.steampowered.com/account/history*
// @match        https://store.steampowered.com/account/licenses*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3CradialGradient id='bg' cx='28%25' cy='16%25' r='96%25'%3E%3Cstop offset='0' stop-color='%2314243a'/%3E%3Cstop offset='.55' stop-color='%230c1523'/%3E%3Cstop offset='1' stop-color='%23070b11'/%3E%3C/radialGradient%3E%3CradialGradient id='glowC' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0' stop-color='%2322d3ee' stop-opacity='.55'/%3E%3Cstop offset='1' stop-color='%2322d3ee' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='glowB' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0' stop-color='%233b82f6' stop-opacity='.5'/%3E%3Cstop offset='1' stop-color='%233b82f6' stop-opacity='0'/%3E%3C/radialGradient%3E%3ClinearGradient id='barA' x1='0' y1='1' x2='0' y2='0'%3E%3Cstop offset='0' stop-color='%231d4ed8'/%3E%3Cstop offset='.55' stop-color='%233b82f6'/%3E%3Cstop offset='1' stop-color='%2367e8f9'/%3E%3C/linearGradient%3E%3ClinearGradient id='barB' x1='0' y1='1' x2='0' y2='0'%3E%3Cstop offset='0' stop-color='%232563eb'/%3E%3Cstop offset='.5' stop-color='%2322d3ee'/%3E%3Cstop offset='1' stop-color='%23a5f3fc'/%3E%3C/linearGradient%3E%3ClinearGradient id='curve' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%23a5f3fc' stop-opacity='.5'/%3E%3Cstop offset='.6' stop-color='%2367e8f9'/%3E%3Cstop offset='1' stop-color='%23ffffff'/%3E%3C/linearGradient%3E%3ClinearGradient id='rim' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%2367e8f9' stop-opacity='.85'/%3E%3Cstop offset='.5' stop-color='%233b82f6' stop-opacity='.55'/%3E%3Cstop offset='1' stop-color='%2322d3ee' stop-opacity='.25'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23bg)'/%3E%3Crect width='64' height='64' rx='14' fill='none' stroke='url(%23rim)' stroke-width='1.2' stroke-opacity='.75'/%3E%3Cellipse cx='17' cy='14' rx='24' ry='19' fill='url(%23glowC)'/%3E%3Cellipse cx='53' cy='52' rx='22' ry='18' fill='url(%23glowB)' opacity='.85'/%3E%3Cpath d='M3 14a11 11 0 0 1 11-11h14c-8 2-14 8-16 15z' fill='%23ffffff' opacity='.08'/%3E%3Cpath d='M11 47.5h42M11 38h42' stroke='%2367e8f9' stroke-opacity='.1' stroke-width='1'/%3E%3Cpath d='M11 48h42' stroke='%233b82f6' stroke-opacity='.45' stroke-width='1.4' stroke-linecap='round'/%3E%3Cg%3E%3Crect x='12.5' y='35' width='7' height='13' rx='2.4' fill='url(%23barA)' opacity='.92'/%3E%3Crect x='22.5' y='29' width='7' height='19' rx='2.4' fill='url(%23barB)'/%3E%3Crect x='32.5' y='32' width='7' height='16' rx='2.4' fill='url(%23barA)'/%3E%3Crect x='42.5' y='21' width='7' height='27' rx='2.4' fill='url(%23barB)'/%3E%3Crect x='42.5' y='21' width='7' height='27' rx='2.4' fill='none' stroke='%23a5f3fc' stroke-opacity='.55' stroke-width='.9'/%3E%3C/g%3E%3Cpath d='M12 37.5c5-2 9-4.5 13-4 5 .6 8-6.5 13-9 4-2 7-6.5 12.5-8.5' stroke='%2322d3ee' stroke-opacity='.35' stroke-width='4.6' fill='none' stroke-linecap='round'/%3E%3Cpath d='M12 37.5c5-2 9-4.5 13-4 5 .6 8-6.5 13-9 4-2 7-6.5 12.5-8.5' stroke='url(%23curve)' stroke-width='1.9' fill='none' stroke-linecap='round'/%3E%3Ccircle cx='46' cy='20' r='2.6' fill='%23ffffff'/%3E%3Ccircle cx='46' cy='20' r='5' fill='%2367e8f9' opacity='.22'/%3E%3Cpath d='M50.5 10.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z' fill='%23a5f3fc' opacity='.9'/%3E%3Cpath d='M13.5 17.5l.7 1.85 1.85.7-1.85.7-.7 1.85-.7-1.85-1.85-.7 1.85-.7z' fill='%2367e8f9' opacity='.55'/%3E%3Ccircle cx='56' cy='33' r='1.2' fill='%23ffffff' opacity='.7'/%3E%3C/svg%3E
// @run-at       document-idle
// @grant        none
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  if (window.__SYR_LOCK__) return;
  window.__SYR_LOCK__ = true;

  /* SYR_LIB_START */
  (function (root, factory) {
    root.SteamReplayReport = factory();
  })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    function num(v) {
      return typeof v === 'number' && isFinite(v) ? v : 0;
    }

    // 2026 起回顾页改为 SSR 接口：demo / playtest / new_this_year 由 0/1 变成布尔值。
    function flag(v) {
      return v === true || num(v) > 0;
    }

    // 时长字段在部分 SSR 响应里是数字字符串：只在这里放宽，避免 num() 全局改口径。
    function secondsOf(v) {
      if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
      return num(v);
    }

    function trimZeros(text) {
      if (text.indexOf('.') === -1) return text;
      return text.replace(/0+$/, '').replace(/\.$/, '');
    }

    function formatHours(seconds) {
      const h = num(seconds) / 3600;
      if (!(h > 0)) return '0';
      const digits = h >= 10 ? 1 : 2;
      return trimZeros(h.toFixed(digits));
    }

    function formatDays(seconds) {
      const d = num(seconds) / 86400;
      if (!(d > 0)) return '0';
      let text = d.toFixed(1);
      if (text.endsWith('.0')) text = text.slice(0, -2);
      return text;
    }

    function formatInt(v) {
      return Math.round(num(v)).toLocaleString('en-US');
    }

    function formatPct(n) {
      const v = Math.round(num(n) * 10) / 10;
      let text = v.toFixed(1);
      if (text.endsWith('.0')) text = text.slice(0, -2);
      return text + '%';
    }

    function formatMinutes(seconds) {
      const s = num(seconds);
      if (!(s > 0)) return '0 分钟';
      if (s < 90) return Math.max(1, Math.round(s)) + ' 秒';
      return Math.round(s / 60) + ' 分钟';
    }

    function utcParts(unix) {
      if (!(num(unix) > 0)) return null;
      const d = new Date(num(unix) * 1000);
      if (isNaN(d.getTime())) return null;
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
    }

    function formatMonthDay(unix) {
      const p = utcParts(unix);
      if (!p) return '';
      return p.month + '月' + p.day + '日';
    }

    // 回顾页的「玩过」不含试用版和游戏测试：289 = 297 - 5 - 3。
    function isPlayed(g) {
      return !flag(g && g.demo) && !flag(g && g.playtest);
    }

    function releaseBuckets(played, year, cutoffYears) {
      const cutoff = year - (cutoffYears > 0 ? cutoffYears : 7);
      const buckets = { released: 0, recent: 0, classic: 0 };
      played.forEach((g) => {
        const p = utcParts(g.rtime_release_date);
        if (!p) return;
        if (p.year >= year) buckets.released += 1;
        else if (p.year >= cutoff) buckets.recent += 1;
        else buckets.classic += 1;
      });
      return buckets;
    }

    function buildMonths(list, totalSeconds) {
      const by = {};
      (list || []).forEach((mo) => {
        const p = utcParts(mo.rtime_month);
        if (!p) return;
        const seconds = secondsOf(mo.stats && mo.stats.total_playtime_seconds);
        const apps = Array.isArray(mo.appid) ? mo.appid : [];
        let top = null;
        apps.forEach((a) => {
          const sec = secondsOf(a.stats && a.stats.total_playtime_seconds);
          if (!top || sec > top.seconds) top = { appid: num(a.appid), seconds: sec, sessions: num(a.stats && a.stats.total_sessions) };
        });
        by[p.month] = {
          month: p.month,
          seconds: seconds,
          games: Array.isArray(mo.game_summary) ? mo.game_summary.length : apps.length,
          topAppid: top ? top.appid : 0,
          topSeconds: top ? top.seconds : 0,
          topSessions: top ? top.sessions : 0,
          share: totalSeconds ? seconds / totalSeconds : 0,
        };
      });
      const out = [];
      for (let month = 1; month <= 12; month += 1) {
        out.push(by[month] || {
          month: month, seconds: 0, games: 0, topAppid: 0, topSeconds: 0, topSessions: 0, share: 0,
        });
      }
      return out;
    }

    function buildGames(list, totalSeconds) {
      return (list || []).map((g) => {
        const seconds = secondsOf(g.stats && g.stats.total_playtime_seconds);
        return {
          appid: num(g.appid),
          seconds: seconds,
          sessions: num(g.stats && g.stats.total_sessions),
          share: totalSeconds ? seconds / totalSeconds : 0,
          firstPlayed: num(g.rtime_first_played),
        };
      }).filter((g) => g.appid && g.seconds > 0)
        .sort((a, b) => b.seconds - a.seconds || a.appid - b.appid);
    }

    // 某些年度只有月度明细没有 games 数组：从每月 appid 统计回推排行，口径与 buildGames 一致。
    function gamesFromMonths(list) {
      const by = {};
      (list || []).forEach((mo) => {
        const apps = Array.isArray(mo && mo.appid) ? mo.appid : [];
        apps.forEach((a) => {
          const appid = num(a && a.appid);
          const sec = secondsOf(a && a.stats && a.stats.total_playtime_seconds);
          if (!appid || !(sec > 0)) return;
          if (!by[appid]) by[appid] = { appid: appid, stats: { total_playtime_seconds: 0, total_sessions: 0 } };
          by[appid].stats.total_playtime_seconds += sec;
          by[appid].stats.total_sessions += num(a.stats && a.stats.total_sessions);
        });
      });
      return Object.keys(by).map((key) => by[key]);
    }

    function buildPlatforms(stats, summary) {
      const s = stats || {};
      const played = Array.isArray(summary) ? summary.filter(isPlayed) : [];
      function countGames(key) {
        if (!played.length) return 0;
        return played.filter((g) => flag(g[key])).length;
      }
      function row(id, label, pctKey, sessionKey, gameKey) {
        return {
          id: id,
          label: label,
          pct: num(s[pctKey]) / 100,
          sessions: num(s[sessionKey]),
          games: gameKey ? countGames(gameKey) : 0,
        };
      }
      return [
        row('windows', 'Windows', 'windows_playtime_percentagex100', 'windows_sessions', 'played_windows'),
        row('linux', 'Linux', 'linux_playtime_percentagex100', 'linux_sessions', 'played_linux'),
        row('mac', 'macOS', 'macos_playtime_percentagex100', 'macos_sessions', 'played_mac'),
        row('deck', 'Steam Deck', 'deck_playtime_percentagex100', 'deck_sessions', 'played_deck'),
        row('controller', '手柄', 'controller_playtime_percentagex100', 'controller_sessions', 'played_controller'),
        row('vr', 'VR', 'vr_playtime_percentagex100', 'vr_sessions', 'played_vr'),
        row('steam_machine', 'Steam Machine', 'steam_machine_playtime_percentagex100', 'steam_machine_sessions', 'played_steam_machine'),
      ];
    }

    // 游玩标签画像（「玩出真我」）：Steam 回顾页 tag_stats.stats 的权重排序，取前 5 个做雷达。
    // ratio = 相对第一名归一化（雷达半径）；share = 占全部标签权重比例。
    function buildTags(tagStats) {
      const stats = tagStats && Array.isArray(tagStats.stats) ? tagStats.stats : [];
      const rows = stats.map((t) => ({
        id: num(t && t.tag_id),
        weight: num(t && t.tag_weight),
      })).filter((t) => t.id > 0 && t.weight > 0)
        .sort((a, b) => b.weight - a.weight || a.id - b.id);
      const top = rows.slice(0, 5);
      const max = top.length ? top[0].weight : 0;
      const total = rows.reduce((sum, t) => sum + t.weight, 0) || 1;
      return top.map((t) => ({
        id: t.id,
        weight: t.weight,
        ratio: max ? t.weight / max : 0,
        share: t.weight / total,
      }));
    }

    function buildPercentiles(n) {
      const src = n || {};
      return [
        { key: 'games', label: '游戏数量', pct: num(src.games_played_pct), avg: num(src.games_played_avg), unit: '款' },
        { key: 'ach', label: '成就数量', pct: num(src.achievements_pct), avg: num(src.achievements_avg), unit: '个' },
        { key: 'streak', label: '连续游玩', pct: num(src.game_streak_pct), avg: num(src.game_streak_avg), unit: '天' },
      ];
    }

    // ===== 年度消费（数据来自 Steam 账号消费历史页） =====
    // 分类与口径对齐《Steam 消费历史分类器》：退款 / 充值 / 市场卖出计入收入，其余计入支出。
    const SPEND_CATEGORIES = [
      { id: 'store', label: '直购', color: '#5b89d6' },
      { id: 'ingame', label: '内购', color: '#22d3ee' },
      { id: 'gift', label: '送礼', color: '#d96570' },
      { id: 'market_buy', label: '市场买入', color: '#f2b84b' },
      { id: 'refund', label: '退款', color: '#f97316' },
      { id: 'convert', label: '充值', color: '#9b72cb' },
      { id: 'market_sell', label: '市场卖出', color: '#34a853' },
    ];
    const SPEND_EXPENSE_IDS = ['store', 'ingame', 'gift', 'market_buy'];
    const SPEND_INCOME_IDS = ['refund', 'convert', 'market_sell'];
    // 币种匹配顺序与消费历史分类器保持一致（长符号优先，避免 $ 误判）。
    const SPEND_CURRENCIES = [
      { id: 'HKD', label: '港币', symbol: 'HK$', match: /HK\$\s*[\d,. ]+/ },
      { id: 'TWD', label: '新台币', symbol: 'NT$', match: /NT\$\s*[\d,. ]+/ },
      { id: 'AUD', label: '澳元', symbol: 'A$', match: /A\$\s*[\d,. ]+/ },
      { id: 'CAD', label: '加元', symbol: 'CDN$', match: /CDN\$\s*[\d,. ]+/ },
      { id: 'NZD', label: '新西兰元', symbol: 'NZ$', match: /NZ\$\s*[\d,. ]+/ },
      { id: 'ARS', label: '阿根廷比索', symbol: 'ARS$', dc: true, match: /ARS\$\s*[\d,. ]+/ },
      { id: 'SGD', label: '新加坡元', symbol: 'S$', match: /(?<![A-Z])S\$\s*[\d,. ]+/ },
      { id: 'COL', label: '哥伦比亚比索', symbol: 'COL$', match: /COL\$\s*[\d,. ]+/ },
      { id: 'CLP', label: '智利比索', symbol: 'CLP$', match: /CLP\$\s*[\d,. ]+/ },
      { id: 'MexP', label: '墨西哥比索', symbol: 'Mex$', match: /Mex\$\s*[\d,. ]+/ },
      { id: 'BRL', label: '巴西雷亚尔', symbol: 'R$', dc: true, match: /R\$\s*[\d,. ]+/ },
      { id: 'UYU', label: '乌拉圭比索', symbol: '$U', dc: true, match: /\$U\s*[\d,. ]+/ },
      { id: 'USD', label: '美元', symbol: '$', match: /(?<![A-Za-z])\$\s*[\d,. ]+|[\d,. ]+\s*USD/i },
      { id: 'CNY', label: '人民币', symbol: '¥', match: /¥\s*[\d,. ]+/ },
      { id: 'JPY', label: '日元', symbol: '¥', match: /JP¥\s*[\d,. ]+|[\d,. ]+\s*JPY/i },
      { id: 'EUR', label: '欧元', symbol: '€', dc: true, match: /€\s*[\d,. ]+|[\d,. ]+\s*€/ },
      { id: 'GBP', label: '英镑', symbol: '£', match: /£\s*[\d,. ]+/ },
      { id: 'KRW', label: '韩元', symbol: '₩', match: /₩\s*[\d,. ]+/ },
      { id: 'RUB', label: '俄罗斯卢布', symbol: 'руб.', dc: true, match: /[\d,. ]+\s*(руб\.?|₽)/ },
      { id: 'TRY', label: '土耳其里拉', symbol: 'TL', dc: true, match: /[\d,. ]+\s*TL/i },
      { id: 'UAH', label: '乌克兰格里夫纳', symbol: '₴', dc: true, match: /[\d,. ]+\s*₴/ },
      { id: 'INR', label: '印度卢比', symbol: '₹', match: /₹\s*[\d,. ]+/ },
      { id: 'VND', label: '越南盾', symbol: '₫', match: /[\d,. ]+\s*₫/ },
      { id: 'IDR', label: '印尼卢比', symbol: 'Rp', match: /Rp\s*[\d,. ]+/i },
      { id: 'PHP', label: '菲律宾比索', symbol: '₱', match: /₱\s*[\d,. ]+|P\s*[\d,. ]+/ },
      { id: 'KZT', label: '哈萨克斯坦腾格', symbol: '₸', match: /[\d,. ]+\s*₸/ },
      { id: 'THB', label: '泰铢', symbol: '฿', match: /฿\s*[\d,. ]+/ },
      { id: 'MYR', label: '马来西亚林吉特', symbol: 'RM', match: /RM\s*[\d,. ]+/i },
      { id: 'CRC', label: '哥斯达黎加科朗', symbol: '₡', match: /₡\s*[\d,. ]+/ },
      { id: 'PEN', label: '秘鲁索尔', symbol: 'S/.', match: /S\/\.\s*[\d,. ]+/ },
      { id: 'PLN', label: '波兰兹罗提', symbol: 'zł', dc: true, match: /[\d,. ]+\s*zł/i },
      { id: 'NOK', label: '挪威克朗', symbol: 'kr', match: /[\d,. ]+\s*kr\b/i },
      { id: 'CHF', label: '瑞士法郎', symbol: 'CHF', match: /CHF\s*[\d,. ]+/i },
      { id: 'ILS', label: '以色列新谢克尔', symbol: '₪', match: /₪\s*[\d,. ]+/ },
      { id: 'SAR', label: '沙特里亚尔', symbol: 'SR', match: /[\d,. ]+\s*SR/i },
      { id: 'QAR', label: '卡塔尔里亚尔', symbol: 'QR', match: /[\d,. ]+\s*QR/i },
      { id: 'KWD', label: '科威特第纳尔', symbol: 'KD', match: /[\d,. ]+\s*KD/i },
      { id: 'AED', label: '阿联酋迪拉姆', symbol: 'AED', match: /[\d,. ]+\s*AED/i },
    ];
    const SPEND_RE = {
      refund: /退款|Refund/i,
      convert: /转换|轉換|Convert/i,
      ingame: /游戏内购买|遊戲內物品購買|In-Game\s*Purchase/i,
      market: /市场交易|市集交易|Market\s*Transaction/i,
      gift: /礼物购买|禮物購買|Gift\s*Purchase/i,
      purchase: /购买|購買|Purchase/i,
      wallet: /钱包资金|錢包資金|Wallet/i,
    };

    function spendCategoryMeta(id) {
      const hit = SPEND_CATEGORIES.filter((c) => c.id === id)[0];
      return hit ? { id: hit.id, label: hit.label, color: hit.color } : { id: id, label: id, color: '#8f8f9c' };
    }

    // 行分类：与消费历史分类器的 classifyRow 同口径，输入改为纯文本，方便单测。
    function spendCategory(typeText, itemsText, walletChangeText) {
      const text = String(typeText || '');
      if (!text) return 'other';
      if (SPEND_RE.refund.test(text)) return 'refund';
      if (SPEND_RE.convert.test(text)) return 'convert';
      if (SPEND_RE.ingame.test(text)) return 'ingame';
      if (SPEND_RE.market.test(text)) {
        const change = String(walletChangeText || '');
        if (change.indexOf('+') >= 0) return 'market_sell';
        if (change.indexOf('-') >= 0) return 'market_buy';
        return 'other';
      }
      if (SPEND_RE.gift.test(text)) return 'gift';
      if (SPEND_RE.purchase.test(text)) return SPEND_RE.wallet.test(String(itemsText || '')) ? 'convert' : 'store';
      return 'other';
    }

    // ¥ 在人民币和日元里都出现：带小数按人民币，整数按日元（与消费历史分类器一致）。
    function spendYenId(text) {
      return /\.\d+/.test(String(text || '')) ? 'CNY' : 'JPY';
    }

    function spendCurrency(texts) {
      const list = (texts || []).map((t) => String(t == null ? '' : t).trim()).filter((t) => t && t !== '--');
      const yen = list.filter((t) => /¥/.test(t) && !/JP¥|JPY/i.test(t))[0];
      if (yen) return spendYenId(yen);
      const all = list.join(' ');
      for (let i = 0; i < SPEND_CURRENCIES.length; i += 1) {
        const cur = SPEND_CURRENCIES[i];
        if (cur.id === 'CNY') continue;
        if (cur.match.test(all)) return cur.id;
      }
      return '';
    }

    function spendCurrencyMeta(id) {
      const hit = SPEND_CURRENCIES.filter((c) => c.id === id)[0]
        || SPEND_CURRENCIES.filter((c) => c.id === 'CNY')[0];
      return { id: hit.id, label: hit.label, symbol: hit.symbol, dc: !!hit.dc };
    }

    // 按币种汇总已解析记录：跨区账号会同时存在 CNY / INR 等币种，
    // 面板据此列出可选币种，并默认选中当前回顾年份使用最多的币种。
    function spendCurrencyStats(records) {
      const map = {};
      (records || []).forEach((r) => {
        if (!r) return;
        const amount = num(r.amount);
        const category = String(r.category || '');
        const isExpense = SPEND_EXPENSE_IDS.indexOf(category) >= 0;
        const isIncome = SPEND_INCOME_IDS.indexOf(category) >= 0;
        if (!(amount > 0) || (!isExpense && !isIncome)) return;
        const id = r.currency || 'CNY';
        let stat = map[id];
        if (!stat) stat = map[id] = { id: id, count: 0, incomeCount: 0, spend: 0, income: 0, years: [], yearSet: {} };
        const year = num(r.year);
        if (year > 0 && !stat.yearSet[year]) {
          stat.yearSet[year] = true;
          stat.years.push(year);
        }
        if (isExpense) { stat.count += 1; stat.spend += amount; }
        else { stat.incomeCount += 1; stat.income += amount; }
      });
      return Object.keys(map).map((key) => {
        const stat = map[key];
        const meta = spendCurrencyMeta(stat.id);
        return {
          id: stat.id, label: meta.label, symbol: meta.symbol,
          count: stat.count, incomeCount: stat.incomeCount,
          spend: stat.spend, income: stat.income,
          years: stat.years.sort((a, b) => a - b),
        };
      }).sort((a, b) => b.years.length - a.years.length || b.count - a.count || b.spend - a.spend);
    }

    // 默认币种：优先当前回顾年份有记录的币种（避免跨区后只剩最新一年），
    // 否则选覆盖年份最多的币种。
    function pickSpendCurrency(records, preferredYear) {
      const stats = spendCurrencyStats(records);
      if (!stats.length) return 'CNY';
      const year = num(preferredYear);
      const inYear = stats.filter((stat) => stat.years.indexOf(year) >= 0);
      if (inYear.length) {
        inYear.sort((a, b) => b.count - a.count || b.spend - a.spend);
        return inYear[0].id;
      }
      return stats[0].id;
    }

    function parseSpendNumber(text, decimalComma) {
      const m = String(text == null ? '' : text).match(/\d+(?:[ ,.]\d+)*/);
      if (!m) return 0;
      let s = m[0].replace(/ /g, '');
      const li = s.lastIndexOf('.');
      const ci = s.lastIndexOf(',');
      if (decimalComma) {
        s = ci >= 0 ? s.replace(/\./g, '').replace(',', '.') : s.replace(/\./g, '');
      } else if (li > 0 && ci > 0) {
        s = li > ci ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
      return parseFloat(s) || 0;
    }

    // 支持「2025年11月29日」和英文日期；返回本地日历日期，避免时区把日期挪一天。
    function parseSpendDate(text) {
      const s = String(text == null ? '' : text).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      if (!s) return null;
      const cn = s.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
      if (cn) return { year: Number(cn[1]), month: Number(cn[2]), day: Number(cn[3]) };
      const d = new Date(s);
      if (isNaN(d.getTime())) return null;
      return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
    }

    function formatMoney(value, symbol) {
      const v = num(value);
      const sym = symbol == null ? '' : symbol;
      if (!(Math.abs(v) > 0)) return sym + '0';
      return (v < 0 ? '-' : '') + sym + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function formatMoneyCompact(value, symbol) {
      const v = num(value);
      const sym = symbol == null ? '' : symbol;
      if (!(v > 0)) return sym + '0';
      if (v >= 10000) return sym + trimZeros((v / 10000).toFixed(1)) + '万';
      if (v >= 1000) return sym + Math.round(v).toLocaleString('en-US');
      return sym + trimZeros(v.toFixed(2));
    }

    function emptySpendYear(year) {
      const months = [];
      for (let month = 1; month <= 12; month += 1) {
        months.push({ month: month, spend: 0, income: 0, count: 0, cats: {} });
      }
      return {
        year: year, spend: 0, income: 0, net: 0, count: 0, incomeCount: 0,
        cats: {}, incomeCats: {}, months: months, items: [],
        activeMonths: 0, avgMonth: 0, peakMonth: null, catRows: [], incomeRows: [],
      };
    }

    function spendRowsOf(ids, cats, sum) {
      return SPEND_CATEGORIES.filter((c) => ids.indexOf(c.id) >= 0 && num(cats && cats[c.id]) > 0)
        .map((c) => ({
          id: c.id, label: c.label, color: c.color,
          amount: num(cats[c.id]), share: sum > 0 ? num(cats[c.id]) / sum : 0,
        }))
        .sort((a, b) => b.amount - a.amount);
    }

    // 单次遍历按年 / 月 / 分类归集；统计指定币种，其他币种只计数不合并。
    function aggregateSpend(records, primaryId) {
      const meta = spendCurrencyMeta(primaryId);
      const map = {};
      const allItems = [];
      let skipped = 0;
      let matched = 0;
      let totalRecords = 0;
      (records || []).forEach((r) => {
        if (!r) return;
        totalRecords += 1;
        const category = String(r.category || '');
        const amount = num(r.amount);
        const isExpense = SPEND_EXPENSE_IDS.indexOf(category) >= 0;
        const isIncome = SPEND_INCOME_IDS.indexOf(category) >= 0;
        if (!isExpense && !isIncome) return;
        if (!(amount > 0)) return;
        if (r.currency && r.currency !== meta.id) { skipped += 1; return; }
        matched += 1;
        const year = num(r.year);
        if (!(year > 0)) return;
        let row = map[year];
        if (!row) row = map[year] = emptySpendYear(year);
        const month = Math.min(12, Math.max(1, num(r.month) || 1));
        const mo = row.months[month - 1];
        if (isExpense) {
          row.spend += amount;
          row.count += 1;
          row.cats[category] = num(row.cats[category]) + amount;
          mo.spend += amount;
          mo.count += 1;
          mo.cats[category] = num(mo.cats[category]) + amount;
          const item = {
            name: String(r.item || '').trim() || '未命名条目',
            amount: amount, category: category, year: year, month: month, day: num(r.day),
          };
          row.items.push(item);
          allItems.push(item);
        } else {
          row.income += amount;
          row.incomeCount += 1;
          row.incomeCats[category] = num(row.incomeCats[category]) + amount;
          mo.income += amount;
        }
      });
      const years = Object.keys(map).map((k) => map[k]).sort((a, b) => a.year - b.year);
      years.forEach((row) => {
        row.net = row.spend - row.income;
        let active = 0;
        row.months.forEach((m) => { if (m.spend > 0) active += 1; });
        row.activeMonths = active;
        row.avgMonth = active ? row.spend / active : 0;
        let peak = null;
        row.months.forEach((m) => { if (m.spend > 0 && (!peak || m.spend > peak.spend)) peak = m; });
        row.peakMonth = peak;
        row.catRows = spendRowsOf(SPEND_EXPENSE_IDS, row.cats, row.spend);
        row.incomeRows = spendRowsOf(SPEND_INCOME_IDS, row.incomeCats, row.income);
        row.items.sort((a, b) => b.amount - a.amount);
        row.items = row.items.slice(0, 8);
      });
      let totalSpend = 0;
      let totalIncome = 0;
      let totalCount = 0;
      let totalIncomeCount = 0;
      const totalCats = {};
      const totalIncomeCats = {};
      years.forEach((row) => {
        totalSpend += row.spend;
        totalIncome += row.income;
        totalCount += row.count;
        totalIncomeCount += row.incomeCount;
        SPEND_EXPENSE_IDS.forEach((id) => { totalCats[id] = num(totalCats[id]) + num(row.cats[id]); });
        SPEND_INCOME_IDS.forEach((id) => { totalIncomeCats[id] = num(totalIncomeCats[id]) + num(row.incomeCats[id]); });
      });
      allItems.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
      const peakYear = years.reduce((best, row) => (!best || row.spend > best.spend ? row : best), null);
      const total = {
        spend: totalSpend, income: totalIncome, net: totalSpend - totalIncome,
        count: totalCount, incomeCount: totalIncomeCount,
        years: years.length, avgYear: years.length ? totalSpend / years.length : 0,
        peakYear: peakYear && peakYear.spend > 0 ? { year: peakYear.year, spend: peakYear.spend } : null,
        catRows: spendRowsOf(SPEND_EXPENSE_IDS, totalCats, totalSpend),
        incomeRows: spendRowsOf(SPEND_INCOME_IDS, totalIncomeCats, totalIncome),
        items: allItems.slice(0, 8),
      };
      return {
        primaryCurrency: meta,
        years: years,
        yearList: years.map((row) => row.year),
        total: total,
        skipped: skipped,
        matched: matched,
        totalRecords: totalRecords,
      };
    }

    function spendYearRow(spend, yearKey) {
      if (!spend) return null;
      if (String(yearKey) === 'all') return spend.total;
      return spend.years.filter((row) => String(row.year) === String(yearKey))[0] || null;
    }

    function spendSummaryText(spend, yearKey, persona) {
      if (!spend || !spend.yearList.length) return '暂无消费数据。';
      const cur = spend.primaryCurrency;
      const all = String(yearKey) === 'all';
      const row = spendYearRow(spend, yearKey);
      if (!row) return '该年度没有可汇总的消费记录。';
      const who = persona ? persona + ' · ' : '';
      const title = all ? '全部年度' : row.year + ' 年';
      const lines = [who + title + ' Steam 消费总结', '统计币种：' + cur.symbol + ' ' + cur.id, ''];
      lines.push('支出 ' + formatMoney(row.spend, cur.symbol) + '，共 ' + formatInt(row.count) + ' 笔；收入 '
        + formatMoney(row.income, cur.symbol) + '，净支出 ' + formatMoney(row.net, cur.symbol) + '。');
      if (all) {
        if (row.peakYear) {
          lines.push('覆盖 ' + formatInt(row.years) + ' 个年度，年均支出 ' + formatMoney(row.avgYear, cur.symbol)
            + '；最高是 ' + row.peakYear.year + ' 年，支出 ' + formatMoney(row.peakYear.spend, cur.symbol) + '。');
        }
      } else if (row.peakMonth) {
        lines.push('活跃 ' + formatInt(row.activeMonths) + ' 个月，月均 ' + formatMoney(row.avgMonth, cur.symbol)
          + '；' + row.peakMonth.month + ' 月最高，支出 ' + formatMoney(row.peakMonth.spend, cur.symbol) + '。');
      }
      if (row.catRows.length) {
        lines.push('支出构成：' + row.catRows.map((c) => c.label + ' ' + formatMoney(c.amount, cur.symbol)).join('、') + '。');
      }
      if (row.incomeRows.length) {
        lines.push('收入构成：' + row.incomeRows.map((c) => c.label + ' ' + formatMoney(c.amount, cur.symbol)).join('、') + '。');
      }
      if (spend.skipped > 0) lines.push('其他币种 ' + formatInt(spend.skipped) + ' 笔未计入（可在面板切换统计币种）。');
      return lines.join('\n');
    }

    // 导出消费数据：数值字段保持数字，scope=year 时带月度明细，scope=all 时带全部年度汇总。
    function spendJson(spend, yearKey, persona) {
      if (!spend || !spend.yearList.length) return null;
      const cur = spend.primaryCurrency;
      const all = String(yearKey) === 'all';
      const row = spendYearRow(spend, yearKey);
      if (!row) return null;
      const yearOut = (y) => ({
        year: num(y.year),
        spend: num(y.spend),
        income: num(y.income),
        net: num(y.net),
        expenseCount: num(y.count),
        incomeCount: num(y.incomeCount),
        categories: (y.catRows || []).map((c) => ({ id: c.id, label: c.label, amount: num(c.amount), share: Math.round(c.share * 1000) / 1000 })),
        incomeCategories: (y.incomeRows || []).map((c) => ({ id: c.id, label: c.label, amount: num(c.amount), share: Math.round(c.share * 1000) / 1000 })),
      });
      const base = yearOut(row);
      return {
        schema: 'steam-spend-export@1',
        generatedAt: new Date().toISOString(),
        source: 'steam-replay-dashboard',
        persona: persona || '',
        scope: all ? 'all' : 'year',
        year: all ? null : num(row.year),
        currency: { id: cur.id, symbol: cur.symbol, label: cur.label },
        summary: {
          spend: num(row.spend), income: num(row.income), net: num(row.net),
          expenseCount: num(row.count), incomeCount: num(row.incomeCount),
          activeMonths: all ? null : num(row.activeMonths),
          avgMonth: all ? null : num(row.avgMonth),
          peakMonth: all ? null : (row.peakMonth ? num(row.peakMonth.month) : null),
          peakMonthSpend: all ? null : (row.peakMonth ? num(row.peakMonth.spend) : null),
          years: all ? num(row.years) : 1,
          avgYear: all ? num(row.avgYear) : null,
          peakYear: all && row.peakYear ? num(row.peakYear.year) : null,
          peakYearSpend: all && row.peakYear ? num(row.peakYear.spend) : null,
        },
        categories: base.categories,
        incomeCategories: base.incomeCategories,
        monthly: all ? null : row.months.map((m) => ({
          month: num(m.month), spend: num(m.spend), income: num(m.income), count: num(m.count),
        })),
        years: all ? spend.years.map(yearOut) : [base],
        topItems: (row.items || []).map((i) => ({
          name: i.name, amount: num(i.amount), category: i.category,
          year: num(i.year) || (all ? null : num(row.year)), month: num(i.month), day: num(i.day),
        })),
        records: num(spend.totalRecords),
        matchedRecords: num(spend.matched),
        skippedOtherCurrency: num(spend.skipped),
      };
    }

    // ===== 年度入库（数据来自 Steam 账号许可页） =====
    // 分类口径对齐《Steam 许可分类器》：按「获取方式」列分组。
    // 注意 Steam 把 CDKey 激活显示为「零售 / Retail」，不是字面上的 CDKey。
    const LICENSE_CATEGORIES = [
      { id: 'store', label: '商店购买', short: '购买', color: '#5b89d6' },
      { id: 'cdkey', label: 'CDKey 激活', short: 'CDKey', color: '#f2b84b' },
      { id: 'free', label: '免费入库', short: '免费', color: '#34a853' },
      { id: 'gift', label: '礼物 / 通行证', short: '礼物', color: '#d96570' },
      { id: 'other', label: '其他', short: '其他', color: '#8f8f9c' },
    ];
    const LICENSE_IDS = LICENSE_CATEGORIES.map((c) => c.id);

    function licenseCategoryMeta(id) {
      return LICENSE_CATEGORIES.filter((c) => c.id === id)[0]
        || { id: id, label: id, short: id, color: '#8f8f9c' };
    }

    function licenseCategory(text) {
      const s = String(text == null ? '' : text).trim();
      if (!s) return '';
      if (/Steam\s*商店|Steam\s*Store|商店購買|商店购买/i.test(s)) return 'store';
      if (/零售|Retail|CD\s*Key|序列号|序號|產品代碼|产品代码/i.test(s)) return 'cdkey';
      if (/免费赠送|免費贈送|贈品|Complimentary/i.test(s)) return 'free';
      if (/礼物|禮物|Gift|Guest\s*Pass|玩家通行证|玩家通行證|招待券/i.test(s)) return 'gift';
      return 'other';
    }

    function emptyLicenseYear(year) {
      const months = [];
      for (let month = 1; month <= 12; month += 1) {
        months.push({ month: month, total: 0, counts: {}, catRows: [] });
      }
      return {
        year: year, total: 0, counts: {}, months: months, items: [], catRows: [],
        peakMonth: null, activeMonths: 0,
      };
    }

    function licenseCatRows(counts, total) {
      return LICENSE_CATEGORIES.filter((c) => num(counts && counts[c.id]) > 0)
        .map((c) => ({
          id: c.id, label: c.label, short: c.short, color: c.color,
          count: num(counts[c.id]), share: total > 0 ? num(counts[c.id]) / total : 0,
        }))
        .sort((a, b) => b.count - a.count || LICENSE_IDS.indexOf(a.id) - LICENSE_IDS.indexOf(b.id));
    }

    // 单次遍历按年 / 月 / 分类归集；无日期或许可获取方式为空的行只计数不计入统计。
    function aggregateLicenses(records) {
      const map = {};
      const allItems = [];
      let totalRecords = 0;
      let matched = 0;
      let skipped = 0;
      (records || []).forEach((r) => {
        if (!r) return;
        totalRecords += 1;
        const year = num(r.year);
        if (!(year > 0)) { skipped += 1; return; }
        const cat = LICENSE_IDS.indexOf(String(r.category || '')) >= 0 ? String(r.category) : 'other';
        matched += 1;
        let row = map[year];
        if (!row) row = map[year] = emptyLicenseYear(year);
        row.total += 1;
        row.counts[cat] = num(row.counts[cat]) + 1;
        const month = Math.min(12, Math.max(1, num(r.month) || 1));
        const mo = row.months[month - 1];
        mo.total += 1;
        mo.counts[cat] = num(mo.counts[cat]) + 1;
        const item = {
          name: String(r.name || '').trim() || '未命名许可',
          category: cat, method: String(r.method || '').trim(),
          year: year, month: month, day: num(r.day),
        };
        row.items.push(item);
        allItems.push(item);
      });
      const years = Object.keys(map).map((k) => map[k]).sort((a, b) => a.year - b.year);
      years.forEach((row) => {
        row.catRows = licenseCatRows(row.counts, row.total);
        row.months.forEach((mo) => { mo.catRows = licenseCatRows(mo.counts, mo.total); });
        let active = 0;
        let peak = null;
        row.months.forEach((mo) => {
          if (!(mo.total > 0)) return;
          active += 1;
          if (!peak || mo.total > peak.total) peak = mo;
        });
        row.activeMonths = active;
        row.peakMonth = peak;
        row.items.sort((a, b) => b.year - a.year || b.month - a.month || b.day - a.day || a.name.localeCompare(b.name));
      });
      allItems.sort((a, b) => b.year - a.year || b.month - a.month || b.day - a.day || a.name.localeCompare(b.name));
      let totalCount = 0;
      const totalCats = {};
      years.forEach((row) => {
        totalCount += row.total;
        LICENSE_IDS.forEach((id) => { totalCats[id] = num(totalCats[id]) + num(row.counts[id]); });
      });
      const peakYear = years.reduce((best, row) => (!best || row.total > best.total ? row : best), null);
      const catRows = licenseCatRows(totalCats, totalCount);
      return {
        years: years,
        yearList: years.map((row) => row.year),
        totalRecords: totalRecords,
        matched: matched,
        skipped: skipped,
        total: {
          total: totalCount, counts: totalCats, catRows: catRows, years: years.length,
          avgYear: years.length ? totalCount / years.length : 0,
          peakYear: peakYear && peakYear.total > 0 ? { year: peakYear.year, total: peakYear.total } : null,
          topCategory: catRows[0] || null,
          items: allItems.slice(0, 20),
        },
      };
    }

    // 按年抓取的翻页闸门：许可页按日期倒序，最后一条已早于目标年且本页没有更晚年份时，
    // 目标年度已完整覆盖，无需继续翻页。records 为本页按 DOM 顺序解析出的许可记录。
    function licensePageYearGate(records, targetYear) {
      const target = num(targetYear);
      const years = (records || []).map((r) => num(r && r.year)).filter((y) => y > 0);
      if (!(target > 0) || !years.length) return { min: 0, max: 0, last: 0, older: 0, found: 0, done: false };
      const last = years[years.length - 1];
      const min = Math.min.apply(null, years);
      const max = Math.max.apply(null, years);
      return {
        min: min,
        max: max,
        last: last,
        older: years.filter((y) => y < target)[0] || 0,
        found: years.filter((y) => y === target).length,
        done: last < target && max <= target,
      };
    }

    function licenseYearRow(stats, yearKey) {
      if (!stats) return null;
      if (String(yearKey) === 'all') return stats.total;
      return stats.years.filter((row) => String(row.year) === String(yearKey))[0] || null;
    }

    function licenseSummaryText(stats, yearKey, persona) {
      if (!stats || !stats.yearList.length) return '暂无入库许可数据。';
      const all = String(yearKey) === 'all';
      const row = licenseYearRow(stats, yearKey);
      if (!row) return '该年度没有入库记录。';
      const who = persona ? persona + ' · ' : '';
      const title = all ? '全部年度' : row.year + ' 年';
      const lines = [who + title + ' Steam 入库许可统计', ''];
      lines.push('共入库 ' + formatInt(row.total) + ' 项：'
        + row.catRows.map((c) => c.label + ' ' + formatInt(c.count)).join('、') + '。');
      if (all) {
        if (row.peakYear) {
          lines.push('覆盖 ' + formatInt(row.years) + ' 个年度，年均 ' + formatInt(row.avgYear) + ' 项；'
            + row.peakYear.year + ' 年最多，' + formatInt(row.peakYear.total) + ' 项。');
        }
      } else {
        if (row.peakMonth) {
          const peakMonths = row.months.filter((m) => m.total === row.peakMonth.total);
          const avg = row.activeMonths ? Math.round(row.total / row.activeMonths) : 0;
          lines.push('活跃 ' + formatInt(row.activeMonths) + ' 个月，月均 ' + formatInt(avg) + ' 项；'
            + (peakMonths.length === 1
              ? row.peakMonth.month + ' 月最多（' + formatInt(row.peakMonth.total) + ' 项）。'
              : '单月最多 ' + formatInt(row.peakMonth.total) + ' 项。'));
        }
        const prev = stats.years.filter((y) => y.year === num(row.year) - 1)[0];
        if (prev) {
          const delta = row.total - prev.total;
          lines.push('比 ' + prev.year + ' 年' + (delta > 0 ? '多 ' + formatInt(delta) : delta < 0 ? '少 ' + formatInt(-delta) : '持平') + ' 项。');
        }
      }
      if (stats.skipped > 0) lines.push('另有 ' + formatInt(stats.skipped) + ' 条无日期记录未计入。');
      return lines.join('\n');
    }

    // 导出许可统计：数值字段保持数字，scope=year 时带月度明细，scope=all 时带全部年度汇总。
    function licenseJson(stats, yearKey, persona) {
      if (!stats || !stats.yearList.length) return null;
      const all = String(yearKey) === 'all';
      const row = licenseYearRow(stats, yearKey);
      if (!row) return null;
      const catsOf = (r) => (r.catRows || []).map((c) => ({
        id: c.id, label: c.label, count: num(c.count), share: Math.round(c.share * 1000) / 1000,
      }));
      const yearOut = (y) => ({
        year: num(y.year),
        total: num(y.total),
        categories: catsOf(y),
      });
      return {
        schema: 'steam-license-export@1',
        generatedAt: new Date().toISOString(),
        source: 'steam-replay-dashboard',
        persona: persona || '',
        scope: all ? 'all' : 'year',
        year: all ? null : num(row.year),
        summary: {
          total: num(row.total),
          categories: catsOf(row),
          years: all ? num(row.years) : 1,
          avgYear: all ? Math.round(num(row.avgYear) * 100) / 100 : null,
          peakYear: all && row.peakYear ? num(row.peakYear.year) : null,
          peakYearTotal: all && row.peakYear ? num(row.peakYear.total) : null,
          activeMonths: all ? null : num(row.activeMonths),
          peakMonth: all ? null : (row.peakMonth ? num(row.peakMonth.month) : null),
          peakMonthTotal: all ? null : (row.peakMonth ? num(row.peakMonth.total) : null),
        },
        monthly: all ? null : row.months.map((mo) => ({
          month: num(mo.month), total: num(mo.total),
          categories: (mo.catRows || []).map((c) => ({ id: c.id, count: num(c.count) })),
        })),
        years: all ? stats.years.map(yearOut) : [yearOut(row)],
        items: (all ? stats.total.items : row.items).slice(0, 20).map((it) => ({
          name: it.name, category: it.category, method: it.method,
          year: num(it.year), month: num(it.month), day: num(it.day),
        })),
        records: num(stats.totalRecords),
        matchedRecords: num(stats.matched),
        skippedInvalid: num(stats.skipped),
      };
    }

    function secondHalfShare(months) {
      let all = 0;
      let h2 = 0;
      (months || []).forEach((m) => {
        all += m.seconds;
        if (m.month >= 7) h2 += m.seconds;
      });
      return all ? h2 / all : 0;
    }

    function buildReport(replay, ctx) {
      const extra = ctx || {};
      const src = replay || {};
      const ps = src.playtime_stats || {};
      const totalStats = ps.total_stats || {};
      let totalSeconds = secondsOf(totalStats.total_playtime_seconds);
      let totalSource = totalSeconds > 0 ? 'total_stats' : '';
      const sessions = num(totalStats.total_sessions);
      const summary = Array.isArray(ps.game_summary) ? ps.game_summary : [];
      const played = summary.filter(isPlayed);
      const year = num(src.year) || num(extra.year);
      const cutoffYears = num(extra.cutoffYears) || 7;
      // 个别年度 SSR 的总计字段为 0，但月度 / 游戏明细仍有值：回推总时长，别让汇总变成「没有时长」。
      if (!(totalSeconds > 0)) {
        const fromMonths = (ps.months || []).reduce((sum, mo) => sum + secondsOf(mo && mo.stats && mo.stats.total_playtime_seconds), 0);
        if (fromMonths > 0) {
          totalSeconds = fromMonths;
          totalSource = 'months';
        }
      }
      if (!(totalSeconds > 0)) {
        const fromGames = (ps.games || []).reduce((sum, g) => sum + secondsOf(g && g.stats && g.stats.total_playtime_seconds), 0);
        if (fromGames > 0) {
          totalSeconds = fromGames;
          totalSource = 'games';
        }
      }
      const months = buildMonths(ps.months, totalSeconds);
      let games = buildGames(ps.games, totalSeconds);
      if (!games.length) {
        games = buildGames(gamesFromMonths(ps.months), totalSeconds);
        if (games.length && !totalSource) totalSource = 'months';
      }
      const peak = months.reduce((best, m) => (m.seconds > (best ? best.seconds : 0) ? m : best), null);
      const streak = ps.playtime_streak || {};
      const ach = ps.summary_stats || {};
      const previous = extra.previous;
      return {
        year: year,
        persona: extra.persona || '',
        steamid: extra.steamid || '',
        totalSeconds: totalSeconds,
        totalSource: totalSource,
        sessions: sessions,
        avgSessionSeconds: sessions ? totalSeconds / sessions : 0,
        played: played.length,
        fresh: played.filter((g) => flag(g.new_this_year)).length,
        demos: summary.filter((g) => flag(g.demo)).length,
        playtests: summary.filter((g) => flag(g.playtest)).length,
        buckets: releaseBuckets(played, year, cutoffYears),
        cutoffYears: cutoffYears,
        months: months,
        games: games,
        peak: peak && peak.seconds > 0 ? peak : null,
        halfShare: secondHalfShare(months),
        streak: {
          days: num(streak.longest_consecutive_days),
          start: num(streak.rtime_start),
          games: Array.isArray(streak.streak_games) ? streak.streak_games.length : 0,
        },
        achievements: {
          total: num(ach.total_achievements),
          games: num(ach.total_games_with_achievements),
          rare: num(ach.total_rare_achievements),
        },
        numbers: {
          screenshots: num(ps.by_numbers && ps.by_numbers.screenshots_shared),
          reviews: num(ps.by_numbers && ps.by_numbers.written_reviews),
          badges: num(ps.by_numbers && ps.by_numbers.badges_earned),
          friends: num(ps.by_numbers && ps.by_numbers.friends_added),
          workshopItems: num(ps.by_numbers && ps.by_numbers.workshop_contributions),
          workshopSubs: num(ps.by_numbers && ps.by_numbers.workshop_subscriptions),
          forumPosts: num(ps.by_numbers && ps.by_numbers.forum_posts),
          gifts: num(ps.by_numbers && ps.by_numbers.gifts_sent),
          reactions: num(ps.by_numbers && ps.by_numbers.loyalty_reactions),
          guides: num(ps.by_numbers && ps.by_numbers.guides_submitted),
          guideSubs: num(ps.by_numbers && ps.by_numbers.guide_subscribers),
          workshopSubscribers: num(ps.by_numbers && ps.by_numbers.workshop_subscribers),
        },
        percentiles: buildPercentiles(ps.by_numbers),
        tags: buildTags(ps.tag_stats),
        previous: previous ? {
          games: num(previous.games_played),
          achievements: num(previous.unlocked_achievements),
          streak: num(previous.longest_streak),
        } : null,
        platforms: buildPlatforms(totalStats, summary),
        otherYears: Array.isArray(extra.otherYears) ? extra.otherYears.filter((y) => num(y) > 0) : [],
      };
    }

    function appLabel(appid, nameOf) {
      const name = nameOf ? nameOf(appid) : '';
      return name || ('App ' + appid);
    }

    function narrative(report, nameOf) {
      if (!report || !(report.totalSeconds > 0)) return ['这一年没有可汇总的游玩时长。'];
      const lines = [];
      lines.push(
        report.year + ' 年一共 ' + formatHours(report.totalSeconds) + ' 小时（约 ' + formatDays(report.totalSeconds) + ' 天），玩了 '
        + formatInt(report.played) + ' 款游戏，其中 ' + formatInt(report.fresh) + ' 款是今年第一次打开。'
      );
      if (report.halfShare >= 0.6 && report.peak) {
        lines.push(
          '下半年占了全年 ' + formatPct(report.halfShare * 100) + '，' + report.peak.month + '月单月 '
          + formatHours(report.peak.seconds) + ' 小时，是全年高峰。'
        );
      } else if (report.peak) {
        lines.push(report.peak.month + '月是全年高峰，单月 ' + formatHours(report.peak.seconds) + ' 小时。');
      }
      if (report.streak && report.streak.days > 0) {
        let streakLine = '最长连续游玩 ' + formatInt(report.streak.days) + ' 天';
        const from = formatMonthDay(report.streak.start);
        if (from) streakLine += '，从 ' + from + ' 开始';
        if (report.streak.games > 0) streakLine += '，期间碰过 ' + formatInt(report.streak.games) + ' 款';
        lines.push(streakLine + '。');
      }
      if (report.games && report.games[0]) {
        const top = report.games[0];
        const top3 = report.games.slice(0, 3).reduce((sum, g) => sum + g.seconds, 0);
        let line = '时长第一是「' + appLabel(top.appid, nameOf) + '」，占全年 ' + formatPct(top.share * 100);
        if (report.games.length >= 3 && report.totalSeconds) {
          line += '；前三名合计 ' + formatPct(top3 / report.totalSeconds * 100);
        }
        line += '。';
        const best = report.percentiles.reduce((max, row) => Math.max(max, row.pct), 0);
        if (best >= 50) {
          const hits = report.percentiles.filter((row) => row.pct === best);
          if (hits.length === 1) line += hits[0].label + '超过 ' + formatInt(best) + '% 的玩家。';
          else line += hits.map((row) => row.label).join('和') + '都超过 ' + formatInt(best) + '% 的玩家。';
        }
        lines.push(line);
      }
      return lines;
    }

    // 一句话玩家短评：从报告里取多个确定性的角度，UI 侧按索引轮播「换一句」。
    // 纯函数、不随机，保证同一份报告每次生成同样的候选顺序（便于测试与导出）。
    // parts 版本：游戏名是 { appid } 占位，交给 UI 包成 `.syr-fill[data-appid]`，异步回填名称可自动更新。
    function oneLinerParts(report) {
      if (!report || !(report.totalSeconds > 0)) return [];
      const lines = [];
      const games = Array.isArray(report.games) ? report.games : [];
      const app = (id) => ({ appid: num(id) });
      if (games.length >= 2 && report.totalSeconds) {
        const top2 = games.slice(0, 2);
        const share = top2.reduce((sum, g) => sum + num(g.seconds), 0) / report.totalSeconds;
        lines.push(['玩了 ', formatInt(report.played), ' 款游戏，', formatPct(share * 100),
          ' 的时间都在', app(top2[0].appid), '和', app(top2[1].appid), '里轮班。']);
      }
      if (games.length >= 3 && report.totalSeconds) {
        const top3 = games.slice(0, 3);
        const share = top3.reduce((sum, g) => sum + num(g.seconds), 0) / report.totalSeconds;
        lines.push(['前三名 ', app(top3[0].appid), '、', app(top3[1].appid), '、', app(top3[2].appid),
          '吃掉了 ', formatPct(share * 100), ' 的游玩时间。']);
      }
      if (report.played > 0 && report.fresh >= 0) {
        lines.push(['今年开了 ', formatInt(report.played), ' 款新坑，其中 ', formatInt(report.fresh),
          ' 款是第一次打开', (report.played ? '，' + formatPct(report.fresh / report.played * 100) + ' 都是新面孔' : ''), '。']);
      }
      if (report.peak) {
        lines.push([formatHours(report.totalSeconds), ' 小时铺满一整年，', String(report.peak.month),
          '月最上头，单月 ', formatHours(report.peak.seconds), ' 小时。']);
      }
      if (report.streak && report.streak.days > 0) {
        lines.push(['最长连玩 ', formatInt(report.streak.days), ' 天，一口气碰了 ',
          formatInt(report.streak.games), ' 款游戏。']);
      }
      const deck = (report.platforms || []).filter((p) => p.id === 'deck' && (p.pct > 0 || p.sessions > 0))[0];
      if (deck) {
        lines.push(['有 ', formatPct(deck.pct), ' 的时间窝在 Steam Deck 上，', formatInt(deck.sessions), ' 次启动。']);
      }
      if (report.sessions > 0) {
        lines.push(['全年 ', formatInt(report.sessions), ' 次启动，平均每次 ', formatMinutes(report.avgSessionSeconds), '。']);
      }
      if (report.achievements && report.achievements.total > 0) {
        lines.push(['顺手解锁 ', formatInt(report.achievements.total), ' 个成就，其中 ',
          formatInt(report.achievements.rare), ' 个稀有。']);
      }
      return lines;
    }

    function oneLiners(report, nameOf) {
      return oneLinerParts(report).map((parts) => parts.map((part) => (
        typeof part === 'string' ? part : '《' + appLabel(part.appid, nameOf) + '》'
      )).join(''));
    }

    // 每月最爱：把每个月的 top 游戏整理成一行（有数据时才出），供「每月最爱」卡片展示。
    function monthlyFavorites(report, nameOf) {
      if (!report || !Array.isArray(report.months)) return [];
      return report.months.filter((m) => m && m.topAppid > 0 && m.topSeconds > 0 && m.seconds > 0)
        .map((m) => ({
          month: num(m.month),
          appid: num(m.topAppid),
          name: appLabel(m.topAppid, nameOf),
          seconds: num(m.topSeconds),
          sessions: num(m.topSessions),
          share: num(m.seconds) ? num(m.topSeconds) / num(m.seconds) : 0,
        }));
    }

    function summaryText(report, nameOf) {
      const lines = [];
      const who = report.persona ? report.persona + ' · ' : '';
      lines.push(who + report.year + ' Steam 年度总结');
      lines.push('');
      narrative(report, nameOf).forEach((line) => lines.push(line));
      lines.push('');
      lines.push('月份\t时长');
      report.months.forEach((m) => {
        lines.push(m.month + '月\t' + formatHours(m.seconds) + ' 小时');
      });
      lines.push('合计\t' + formatHours(report.totalSeconds) + ' 小时');
      return lines.join('\n');
    }

    function toHours(seconds) {
      return Math.round(num(seconds) / 36) / 100;
    }

    // 导出用：把整份总结序列化成结构稳定的 JSON，其他应用可以直接消费。
    // 原则：数值字段一律数字（不做字符串格式化），未知一律 null/空串。
    function reportJson(report, nameOf) {
      const r = report || {};
      const name = (id) => (nameOf ? String(nameOf(id) || '') : '');
      const pct = (v) => Math.round(num(v) * 1000) / 1000;
      return {
        schema: 'steam-replay-export@1',
        generatedAt: new Date().toISOString(),
        source: 'steam-replay-dashboard',
        year: num(r.year),
        persona: r.persona || '',
        steamid: r.steamid || '',
        summary: {
          totalSeconds: num(r.totalSeconds),
          totalHours: toHours(r.totalSeconds),
          totalSource: r.totalSource || 'total_stats',
          sessions: num(r.sessions),
          avgSessionMinutes: Math.round(num(r.avgSessionSeconds) / 6) / 10,
          gamesPlayed: num(r.played),
          newThisYear: num(r.fresh),
          demos: num(r.demos),
          playtests: num(r.playtests),
        },
        releaseBuckets: {
          cutoffYears: num(r.cutoffYears),
          releasedThisYear: num(r.buckets && r.buckets.released),
          recentYears: num(r.buckets && r.buckets.recent),
          older: num(r.buckets && r.buckets.classic),
        },
        months: (r.months || []).map((m) => ({
          month: num(m.month),
          seconds: num(m.seconds),
          hours: toHours(m.seconds),
          games: num(m.games),
          topAppid: num(m.topAppid),
          topAppName: m.topAppid ? name(m.topAppid) : '',
          topSeconds: num(m.topSeconds),
          topSessions: num(m.topSessions),
          yearShare: pct(m.share),
        })),
        games: (r.games || []).map((g, i) => ({
          rank: i + 1,
          appid: num(g.appid),
          name: name(g.appid),
          seconds: num(g.seconds),
          hours: toHours(g.seconds),
          sessions: num(g.sessions),
          yearShare: pct(g.share),
          firstPlayed: num(g.firstPlayed) || null,
        })),
        peakMonth: r.peak ? {
          month: num(r.peak.month),
          seconds: num(r.peak.seconds),
          topAppid: num(r.peak.topAppid),
          topSeconds: num(r.peak.topSeconds),
        } : null,
        secondHalfShare: pct(r.halfShare),
        streak: {
          longestDays: num(r.streak && r.streak.days),
          startedAt: num(r.streak && r.streak.start) || null,
          gamesCount: num(r.streak && r.streak.games),
        },
        achievements: {
          total: num(r.achievements && r.achievements.total),
          gamesWithAchievements: num(r.achievements && r.achievements.games),
          rare: num(r.achievements && r.achievements.rare),
        },
        activity: {
          screenshots: num(r.numbers && r.numbers.screenshots),
          reviews: num(r.numbers && r.numbers.reviews),
          badges: num(r.numbers && r.numbers.badges),
          friendsAdded: num(r.numbers && r.numbers.friends),
          workshopItems: num(r.numbers && r.numbers.workshopItems),
          workshopSubscriptions: num(r.numbers && r.numbers.workshopSubs),
          forumPosts: num(r.numbers && r.numbers.forumPosts),
          giftsSent: num(r.numbers && r.numbers.gifts),
          loyaltyReactions: num(r.numbers && r.numbers.reactions),
          guidesSubmitted: num(r.numbers && r.numbers.guides),
          guideSubscribers: num(r.numbers && r.numbers.guideSubs),
          workshopSubscribers: num(r.numbers && r.numbers.workshopSubscribers),
        },
        percentiles: (r.percentiles || []).map((p) => ({
          key: p.key,
          label: p.label,
          percent: num(p.pct),
          average: num(p.avg),
          unit: p.unit || '',
        })),
        platforms: (r.platforms || []).map((p) => ({
          id: p.id,
          label: p.label,
          playtimePercent: pct(p.pct),
          sessions: num(p.sessions),
          games: num(p.games),
        })),
        tags: (r.tags || []).map((t) => ({
          id: num(t.id),
          weight: pct(t.weight),
          ratio: pct(t.ratio),
          share: pct(t.share),
        })),
        comparisonWithPreviousYear: r.previous ? {
          year: num(r.year) - 1,
          gamesPlayed: num(r.previous.games),
          achievements: num(r.previous.achievements),
          longestStreakDays: num(r.previous.streak),
        } : null,
        otherYears: (r.otherYears || []).map(num),
        narrative: narrative(r, nameOf),
      };
    }

    // 账户页缓存桥接记录归一化：只保留展示需要的字段，过滤无效记录。
    function normalizeBridgeSpendRecords(records) {
      const out = [];
      (Array.isArray(records) ? records : []).forEach((r) => {
        if (!r) return;
        const year = num(r.year), month = num(r.month), day = num(r.day);
        const category = String(r.category || '');
        const amount = num(r.amount);
        if (!(year > 0) || !SPEND_CATEGORIES.some((c) => c.id === category) || !(amount > 0)) return;
        out.push({
          year: year, month: Math.min(12, Math.max(1, month || 1)), day: Math.max(0, day),
          category: category, amount: amount,
          currency: String(r.currency || 'CNY').toUpperCase(),
          item: String(r.item == null ? '' : r.item).slice(0, 120),
        });
      });
      return out;
    }

    function normalizeBridgeLicenseRecords(records) {
      const out = [];
      (Array.isArray(records) ? records : []).forEach((r) => {
        if (!r) return;
        const year = num(r.year), month = num(r.month), day = num(r.day);
        if (!(year > 0)) return;
        const method = String(r.method == null ? '' : r.method).trim();
        const name = String(r.name == null ? '' : r.name).trim().slice(0, 160);
        if (!name) return;
        let category = String(r.category || '');
        if (LICENSE_IDS.indexOf(category) < 0) category = licenseCategory(method) || 'other';
        out.push({
          year: year, month: Math.min(12, Math.max(1, month || 1)), day: Math.max(0, day),
          name: name, method: method, category: category,
          key: String(r.key || (year + '-' + (month || 1) + '-' + (day || 0) + '|' + name + '|' + method)),
        });
      });
      return out;
    }

    // ===== 年度大奖回顾（数据来自公开的 Steam 大奖页 store.steampowered.com/steamawards/<year>） =====
    // 三代页面结构（2026-12 真机核对）：
    //   2016–2017 legacy：.vote_result_ctn（.awardtitle / .winner a / .runnerups），无「年度最佳游戏」奖；
    //   2018–2022 classic：.vote_category_ctn（.category_title / .winner_name / .category_nomination），
    //     GOTY 恒为第一类；个别奖（如 2018 最佳开发者）得主是厂商而非游戏，appid 记 0；
    //   2023+ SSR：#valve-ssr-data（application/json）→ renderContext.queryData 里
    //     StoreSales.GetVoteDefinitions（votes[].winner_appid / localization / app_discounts）
    //     + StoreItem app_<id> 的 default_info（名称）与 include_assets_without_overrides（封面）。
    //   投票进行中的年份 winner_appid 为 null，loaderData.bVotingOpen=true。
    function awardsAppidFromHref(href) {
      const hit = String(href || '').match(/\/app\/(\d+)/);
      // 正则捕获是字符串，lib 的 num() 只认 number，先转数字。
      return hit ? num(Number(hit[1])) : 0;
    }

    function awardsNameFromHref(href) {
      const hit = String(href || '').match(/\/app\/\d+\/([^/?#]+)/);
      if (!hit) return '';
      try {
        return decodeURIComponent(hit[1]).replace(/_/g, ' ').trim();
      } catch (e) {
        return hit[1].replace(/_/g, ' ').trim();
      }
    }

    function awardsCleanTitle(text) {
      return String(text || '').replace(/\s+/g, ' ').trim().replace(/^[\u201c"']+|[\u201d"']+$/g, '');
    }

    function awardsFromLegacyDoc(doc) {
      const cats = [];
      Array.prototype.forEach.call(doc.querySelectorAll('.vote_result_ctn'), (c) => {
        const titleEl = c.querySelector('.awardtitle');
        const winA = c.querySelector('.winner a[href*="/app/"]');
        if (!titleEl || !winA) return;
        const href = String(winA.getAttribute('href') || '');
        const img = c.querySelector('.winner img');
        const nominees = [];
        Array.prototype.forEach.call(c.querySelectorAll('.runnerups .runnerup a[href*="/app/"]'), (a) => {
          const id = awardsAppidFromHref(a.getAttribute('href'));
          if (id && nominees.indexOf(id) < 0) nominees.push(id);
        });
        const descEl = c.querySelector('.award_description');
        cats.push({
          title: awardsCleanTitle(titleEl.textContent),
          internal: '',
          desc: descEl ? String(descEl.textContent).replace(/\s+/g, ' ').trim() : '',
          winner: {
            appid: awardsAppidFromHref(href),
            name: awardsNameFromHref(href),
            img: img ? String(img.getAttribute('src') || '') : '',
            href: href.split('?')[0],
          },
          nominees: nominees,
        });
      });
      return cats;
    }

    function awardsFromClassicDoc(doc) {
      const cats = [];
      Array.prototype.forEach.call(doc.querySelectorAll('.vote_category_ctn'), (c) => {
        const titleEl = c.querySelector('.category_title');
        const wctn = c.querySelector('.category_winner_ctn');
        if (!titleEl || !wctn) return;
        const a = wctn.querySelector('a[href]');
        const href = a ? String(a.getAttribute('href') || '') : '';
        const img = wctn.querySelector('img:not(.category_winner_trophy)') || wctn.querySelector('img');
        const nameEl = c.querySelector('.winner_name');
        const nominees = [];
        Array.prototype.forEach.call(c.querySelectorAll('.category_nomination a[href*="/app/"]'), (x) => {
          const id = awardsAppidFromHref(x.getAttribute('href'));
          if (id && nominees.indexOf(id) < 0) nominees.push(id);
        });
        cats.push({
          title: awardsCleanTitle(titleEl.textContent),
          internal: '',
          desc: '',
          winner: {
            appid: awardsAppidFromHref(href),
            name: nameEl ? String(nameEl.textContent).replace(/\s+/g, ' ').trim() : awardsNameFromHref(href),
            img: img ? String(img.getAttribute('src') || '') : '',
            href: href.split('?')[0],
          },
          nominees: nominees,
        });
      });
      return cats;
    }

    function awardsSsrAssetUrl(assetData, appid) {
      const fmt = assetData && assetData.asset_url_format;
      const file = assetData && (assetData.header || assetData.main_capsule);
      if (fmt && file) {
        return 'https://shared.fastly.steamstatic.com/store_item_assets/' + String(fmt).replace('${FILENAME}', file);
      }
      return 'https://cdn.akamai.steamstatic.com/steam/apps/' + appid + '/capsule_231x87.jpg';
    }

    function awardsFromSsrData(data) {
      const rc = data && data.renderContext;
      const raw = rc && rc.queryData;
      let qd = null;
      try { qd = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { qd = null; }
      const queries = qd && Array.isArray(qd.queries) ? qd.queries : [];
      const vq = queries.filter((q) => q && Array.isArray(q.queryKey) && q.queryKey[0] === 'StoreSales.GetVoteDefinitions')[0];
      const votes = vq && vq.state && vq.state.data && Array.isArray(vq.state.data.votes) ? vq.state.data.votes : [];
      const info = {};
      const assets = {};
      queries.forEach((q) => {
        const key = q && Array.isArray(q.queryKey) ? q.queryKey : [];
        if (key[0] !== 'StoreItem' || !/^app_\d+$/.test(String(key[1]))) return;
        const id = String(key[1]).slice(4);
        const d = q.state && q.state.data;
        if (!d) return;
        if (key[2] === 'default_info') info[id] = d;
        else if (key[2] === 'include_assets_without_overrides') assets[id] = d;
      });
      const cats = [];
      votes.forEach((v) => {
        const appid = num(v.winner_appid);
        if (!(appid > 0)) return;
        const loc = v.localization || {};
        const id = String(appid);
        cats.push({
          title: awardsCleanTitle(loc.title || loc.title_award || v.internal_name || ''),
          internal: String(v.internal_name || ''),
          desc: String(loc.award_description || '').replace(/\s+/g, ' ').trim(),
          winner: {
            appid: appid,
            name: String((info[id] && info[id].name) || '') || ('App ' + appid),
            img: awardsSsrAssetUrl(assets[id], appid),
            href: 'https://store.steampowered.com/app/' + appid + '/',
          },
          nominees: (Array.isArray(v.app_discounts) ? v.app_discounts : []).map((x) => num(x && x.appid)).filter((x) => x > 0),
        });
      });
      let votingOpen = false;
      const ld = data && Array.isArray(data.loaderData) ? data.loaderData : [];
      ld.forEach((entry) => {
        let obj = entry;
        if (typeof entry === 'string') { try { obj = JSON.parse(entry); } catch (e) { obj = null; } }
        if (obj && obj.bVotingOpen === true) votingOpen = true;
      });
      return { categories: cats, votingOpen: votingOpen };
    }

    // 统一入口：按页面结构自动分流；返回 null 表示完全识别不了（页面改版 / 错误页）。
    function parseAwardsDoc(doc, year) {
      let categories = [];
      let era = '';
      let votingOpen = false;
      const ssrEl = doc.querySelector('#valve-ssr-data');
      if (ssrEl) {
        let data = null;
        try { data = JSON.parse(ssrEl.textContent || ''); } catch (e) { data = null; }
        if (data) {
          const parsed = awardsFromSsrData(data);
          categories = parsed.categories;
          votingOpen = parsed.votingOpen;
          era = 'ssr';
        }
      }
      if (!era && doc.querySelectorAll('.vote_result_ctn').length) {
        categories = awardsFromLegacyDoc(doc);
        era = 'legacy';
      }
      if (!era && doc.querySelectorAll('.vote_category_ctn').length) {
        categories = awardsFromClassicDoc(doc);
        era = 'classic';
      }
      if (!era) return null;
      return {
        year: num(year),
        era: era,
        announced: categories.length > 0,
        votingOpen: votingOpen,
        categories: categories,
      };
    }

    function awardsGoty(awards) {
      if (!awards || !awards.categories.length) return null;
      const byInternal = awards.categories.filter((c) => c.internal === 'GOTY')[0];
      if (byInternal) return byInternal;
      // 2018 起 GOTY 恒为第一类；2016/2017 未设年度最佳。
      if (num(awards.year) >= 2018) return awards.categories[0];
      return null;
    }

    function awardsStats(awards) {
      const cats = (awards && awards.categories) || [];
      const byApp = {};
      let nominees = 0;
      cats.forEach((c) => {
        nominees += c.nominees.length;
        const id = c.winner.appid;
        if (!(id > 0)) return;
        if (!byApp[id]) byApp[id] = { appid: id, name: c.winner.name, wins: 0, titles: [] };
        byApp[id].wins += 1;
        byApp[id].titles.push(c.title);
      });
      const winners = Object.keys(byApp).map((k) => byApp[k]).sort((a, b) => b.wins - a.wins || a.appid - b.appid);
      return { categories: cats.length, unique: winners.length, nominees: nominees, winners: winners, goty: awardsGoty(awards) };
    }

    // 获奖游戏与本年度回顾的交集：只认 appid，时长按回顾口径。
    function awardsPlayed(awards, games) {
      const played = {};
      (games || []).forEach((g) => { played[String(g.appid)] = g; });
      const rows = [];
      awardsStats(awards).winners.forEach((w) => {
        const g = played[String(w.appid)];
        if (!g) return;
        rows.push({ appid: w.appid, name: w.name, seconds: num(g.seconds), wins: w.wins, titles: w.titles });
      });
      rows.sort((a, b) => b.seconds - a.seconds);
      return rows;
    }

    function awardsAllStats(list) {
      const years = (list || []).filter((a) => a && a.announced).slice().sort((a, b) => a.year - b.year);
      const byApp = {};
      let total = 0;
      let nominees = 0;
      const gotyTimeline = [];
      years.forEach((a) => {
        const st = awardsStats(a);
        total += st.categories;
        nominees += st.nominees;
        st.winners.forEach((w) => {
          if (!byApp[w.appid]) byApp[w.appid] = { appid: w.appid, name: w.name, wins: 0, years: [] };
          byApp[w.appid].wins += w.wins;
          if (byApp[w.appid].years.indexOf(a.year) < 0) byApp[w.appid].years.push(a.year);
        });
        gotyTimeline.push({ year: a.year, winner: st.goty ? st.goty.winner : null });
      });
      const top = Object.keys(byApp).map((k) => byApp[k]).sort((a, b) => b.wins - a.wins || a.appid - b.appid);
      return { years: years, count: years.length, categories: total, nominees: nominees, unique: top.length, topWinners: top, gotyTimeline: gotyTimeline };
    }

    function awardsPlayedAll(list, games) {
      const played = {};
      (games || []).forEach((g) => { played[String(g.appid)] = g; });
      const rows = [];
      const seen = {};
      (list || []).forEach((a) => {
        if (!a || !a.announced) return;
        awardsStats(a).winners.forEach((w) => {
          const g = played[String(w.appid)];
          if (!g || seen[w.appid]) return;
          seen[w.appid] = true;
          rows.push({ appid: w.appid, name: w.name, seconds: num(g.seconds) });
        });
      });
      rows.sort((a, b) => b.seconds - a.seconds);
      return rows;
    }

    function awardsSummaryText(awards, persona) {
      if (!awards || !awards.announced) return '';
      const st = awardsStats(awards);
      const lines = [];
      lines.push((persona ? persona + ' 的' : '') + awards.year + ' 年 Steam 大奖：共 ' + st.categories + ' 个奖项、' + st.unique + ' 款获奖游戏。');
      if (st.goty) lines.push('年度最佳游戏：《' + st.goty.winner.name + '》。');
      st.winners.filter((w) => w.wins > 1).slice(0, 3).forEach((w) => {
        lines.push('《' + w.name + '》独得 ' + w.wins + ' 项大奖。');
      });
      return lines.join('\n');
    }

    function awardsAllSummaryText(list, persona) {
      const st = awardsAllStats(list);
      if (!st.count) return '';
      const lines = [];
      lines.push((persona ? persona + ' 的' : '') + 'Steam 大奖历届回顾（' + st.years[0].year + '–' + st.years[st.count - 1].year + '）：' + st.count + ' 届、' + st.categories + ' 个奖项、' + st.unique + ' 款获奖游戏。');
      st.gotyTimeline.filter((g) => g.winner).slice(-3).forEach((g) => {
        lines.push(g.year + ' 年度最佳：《' + g.winner.name + '》。');
      });
      const top = st.topWinners[0];
      if (top && top.wins > 1) lines.push('获奖最多：《' + top.name + '》共 ' + top.wins + ' 项。');
      return lines.join('\n');
    }

    function awardsJson(awards, persona) {
      if (!awards || !awards.announced) return null;
      const st = awardsStats(awards);
      return {
        schema: 'steam-awards@1',
        year: awards.year,
        era: awards.era,
        persona: persona || '',
        generatedAt: new Date().toISOString(),
        stats: { categories: st.categories, uniqueWinners: st.unique, nominees: st.nominees },
        gameOfTheYear: st.goty ? { appid: st.goty.winner.appid, name: st.goty.winner.name } : null,
        categories: awards.categories.map((c) => ({
          title: c.title,
          internal: c.internal,
          winner: { appid: c.winner.appid, name: c.winner.name },
          nominees: c.nominees,
        })),
      };
    }

    function awardsAllJson(list, persona) {
      const st = awardsAllStats(list);
      if (!st.count) return null;
      return {
        schema: 'steam-awards-all@1',
        persona: persona || '',
        generatedAt: new Date().toISOString(),
        stats: { editions: st.count, categories: st.categories, uniqueWinners: st.unique, nominees: st.nominees },
        gotyTimeline: st.gotyTimeline.map((g) => ({ year: g.year, winner: g.winner ? { appid: g.winner.appid, name: g.winner.name } : null })),
        topWinners: st.topWinners.slice(0, 20).map((w) => ({ appid: w.appid, name: w.name, wins: w.wins, years: w.years })),
        editions: st.years.map((a) => awardsJson(a, persona)),
      };
    }

    return {
      buildReport: buildReport,
      narrative: narrative,
      oneLiners: oneLiners,
      oneLinerParts: oneLinerParts,
      monthlyFavorites: monthlyFavorites,
      buildTags: buildTags,
      summaryText: summaryText,
      reportJson: reportJson,
      formatHours: formatHours,
      formatDays: formatDays,
      formatInt: formatInt,
      formatPct: formatPct,
      formatMinutes: formatMinutes,
      formatMonthDay: formatMonthDay,
      appLabel: appLabel,
      spendCategory: spendCategory,
      spendCategoryMeta: spendCategoryMeta,
      spendCurrency: spendCurrency,
      spendCurrencyMeta: spendCurrencyMeta,
      spendCurrencyStats: spendCurrencyStats,
      pickSpendCurrency: pickSpendCurrency,
      parseSpendNumber: parseSpendNumber,
      parseSpendDate: parseSpendDate,
      formatMoney: formatMoney,
      formatMoneyCompact: formatMoneyCompact,
      aggregateSpend: aggregateSpend,
      spendYearRow: spendYearRow,
      spendSummaryText: spendSummaryText,
      spendJson: spendJson,
      spendCategories: SPEND_CATEGORIES,
      licenseCategory: licenseCategory,
      licenseCategoryMeta: licenseCategoryMeta,
      licenseCategories: LICENSE_CATEGORIES,
      aggregateLicenses: aggregateLicenses,
      licensePageYearGate: licensePageYearGate,
      licenseYearRow: licenseYearRow,
      licenseSummaryText: licenseSummaryText,
      licenseJson: licenseJson,
      normalizeBridgeSpendRecords: normalizeBridgeSpendRecords,
      normalizeBridgeLicenseRecords: normalizeBridgeLicenseRecords,
      parseAwardsDoc: parseAwardsDoc,
      awardsFromLegacyDoc: awardsFromLegacyDoc,
      awardsFromClassicDoc: awardsFromClassicDoc,
      awardsFromSsrData: awardsFromSsrData,
      awardsNameFromHref: awardsNameFromHref,
      awardsGoty: awardsGoty,
      awardsStats: awardsStats,
      awardsPlayed: awardsPlayed,
      awardsAllStats: awardsAllStats,
      awardsPlayedAll: awardsPlayedAll,
      awardsSummaryText: awardsSummaryText,
      awardsAllSummaryText: awardsAllSummaryText,
      awardsJson: awardsJson,
      awardsAllJson: awardsAllJson,
    };
  });
  /* SYR_LIB_END */

  const Report = window.SteamReplayReport;
  // 外层数字转换（pure lib 的 num 只认 number；这里偏好值来自 sessionStorage 是字符串）。
  function num(v) {
    const n = typeof v === 'number' ? v : Number(v);
    return typeof n === 'number' && isFinite(n) ? n : 0;
  }
  const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Steam 客户端内置浏览器（steamwebhelper / 游戏内覆盖）：抓取账户页用的弹窗在那里加载不了（报 -47），
  // 而年度消费 / 年度入库全靠这个弹窗读 DOM、点「加载更多」、逐页翻许可。替代路线都走不通：
  //   · 同源隐藏 iframe —— 被 Steam 的 CSP `frame-ancestors 'none'` 挡死；
  //   · 直接 fetch 续页 —— 真机实测被 Steam 拒绝；
  //   · GameVault 的 SteamClient.URL.ExecuteSteamURL('steam://openurl/…') —— 那是 Millennium 注入的
  //     客户端 UI realm 才有的全局对象，油猴页面上下文拿不到；原生页也没有句柄，读不了 DOM。
  // v1.6.0：客户端里不再弹窗，改为「用户手动打开账户页缓存 → 同源 IndexedDB 桥接 → 回顾页读取」；
  // 客户端内仍会显示两个视图，但 startSync / licenseStart 会直接拦截，绝不调用 window.open。
  const IN_STEAM_CLIENT = isSteamClient();

  const CSS = `
/* 光学 UI：对齐 obsidian-prism 的 Obsidian Neutral 设计令牌（specular 顶边受光 / sheen 切面 / 发丝线描边 / 三层景深 / 棱镜四色 accent / 弹簧动效） */
#syr-root{--sy-cobalt:#5b89d6;--sy-iris:#9b72cb;--sy-coral:#d96570;--sy-amber:#f2b84b;--sy-cobalt-rgb:91,137,214;--sy-iris-rgb:155,114,203;--sy-stat-a:#5b89d6;--sy-stat-b:#9b72cb;--sy-fg:#f2f2f5;--sy-fg2:#bdbdc8;--sy-mut:#8f8f9c;--sy-dim:#62626f;--sy-line:rgba(255,255,255,.115);--sy-spec:rgba(255,255,255,.095);--sy-ease:cubic-bezier(.16,1,.3,1);--sy-spring:cubic-bezier(.34,1.4,.64,1);--sy-sheen:linear-gradient(172deg,rgba(255,255,255,.032) 0%,rgba(255,255,255,0) 38%);position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(5,5,8,.68);backdrop-filter:blur(10px) saturate(1.15);-webkit-backdrop-filter:blur(10px) saturate(1.15);box-sizing:border-box;color:var(--sy-fg);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI Variable","Segoe UI",Roboto,"PingFang SC","Microsoft YaHei UI",sans-serif}
#syr-root.syr-open{display:flex}
#syr-root *{box-sizing:border-box}
#syr-panel{position:relative;width:min(1080px,100%);height:min(860px,100%);display:flex;flex-direction:column;background-color:#0e0e11;background-image:radial-gradient(900px 340px at 12% -60px,rgba(91,137,214,.17),transparent 62%),radial-gradient(900px 360px at 88% -80px,rgba(155,114,203,.14),transparent 62%),linear-gradient(180deg,#131319,#0e0e11);border:1px solid var(--sy-line);border-radius:14px;box-shadow:inset 0 1px 0 var(--sy-spec),0 0 0 .5px rgba(0,0,0,.5),0 2px 4px rgba(0,0,0,.42),0 10px 24px -6px rgba(0,0,0,.5),0 30px 70px -14px rgba(0,0,0,.75);overflow:hidden;animation:syr-in .42s var(--sy-ease)}
#syr-panel::before,#syr-panel::after{content:"";position:absolute;border-radius:50%;filter:blur(100px);pointer-events:none;z-index:0}
#syr-panel::before{width:480px;height:480px;left:-160px;top:-200px;background:radial-gradient(circle,rgba(91,137,214,.2),transparent 68%)}
#syr-panel::after{width:520px;height:520px;right:-180px;bottom:-240px;background:radial-gradient(circle,rgba(155,114,203,.16),transparent 68%)}
@keyframes syr-in{from{transform:translateY(10px) scale(.985);opacity:0}to{transform:none;opacity:1}}
#syr-panel>*{position:relative;z-index:1}
#syr-panel>.syr-grain{position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.03;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.syr-top{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;height:56px;padding:0 14px 0 16px;background-color:rgba(9,9,11,.42);background-image:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.012) 58%,rgba(255,255,255,0));box-shadow:inset 0 1px 0 rgba(255,255,255,.1);flex-shrink:0}
.syr-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(91,137,214,.5),rgba(155,114,203,.38) 42%,rgba(242,184,75,.22) 72%,rgba(255,255,255,.06));pointer-events:none}
.syr-brand{display:flex;align-items:center;gap:10px;min-width:0}
.syr-logo{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--sy-cobalt),var(--sy-iris));box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 0 18px rgba(91,137,214,.3);flex-shrink:0;color:#fff}
.syr-logo svg{width:16px;height:16px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.syr-titles{min-width:0;overflow:hidden}
.syr-titles b{display:block;font-size:14px;font-weight:800;color:var(--sy-fg);letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-titles span{display:block;font-size:11px;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.syr-years{display:flex;gap:4px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
.syr-years::-webkit-scrollbar{display:none}
.syr-years a,.syr-years i{flex-shrink:0;border-radius:7px;padding:6px 10px;font-size:12px;font-weight:700;font-style:normal;color:#a2a2ae;text-decoration:none;white-space:nowrap;transition:background .18s var(--sy-ease),color .18s var(--sy-ease)}
.syr-years a:hover{color:#e6e6ea;background:rgba(255,255,255,.055)}
.syr-years .on{color:#fff;background:rgba(91,137,214,.14);box-shadow:inset 0 0 0 1px rgba(91,137,214,.38)}
.syr-years i.off{color:#55555f;opacity:.72;cursor:default}
.syr-yearbar{position:relative;display:flex;align-items:center;gap:5px;padding:2px 14px 9px;background-color:rgba(9,9,11,.32);flex-shrink:0}
.syr-year-label{flex-shrink:0;font-size:10.5px;font-weight:700;color:var(--sy-dim);letter-spacing:.6px;margin-right:2px}
.syr-yearbar .syr-years{flex:1;min-width:0;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain;padding:1px 0}
.syr-year-arrow{flex-shrink:0;width:24px;height:24px;border-radius:6px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.045);color:#c9c9d4;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:background .18s var(--sy-ease),border-color .18s var(--sy-ease),opacity .18s var(--sy-ease)}
.syr-year-arrow svg{width:13px;height:13px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
.syr-year-arrow:hover:not(:disabled){background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);color:#fff}
.syr-year-arrow:disabled{opacity:.28;cursor:default}
.syr-year-arrow[hidden]{display:none}
.syr-actions{display:flex;gap:8px;flex-shrink:0;margin-left:auto;justify-self:end}
.syr-btn{border:1px solid rgba(255,255,255,.125);background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.016));color:#e6e6ea;border-radius:7px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.08);transition:background .18s var(--sy-ease),border-color .18s var(--sy-ease),transform .18s var(--sy-spring)}
.syr-btn:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)}
.syr-btn:active{transform:translateY(1px)}
.syr-btn.accent{color:#fff;border-color:rgba(91,137,214,.45);background:linear-gradient(180deg,rgba(91,137,214,.3),rgba(91,137,214,.16));box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 1px 8px rgba(91,137,214,.22)}
.syr-btn.accent:hover{background:linear-gradient(180deg,rgba(91,137,214,.4),rgba(91,137,214,.24))}
.syr-x{width:34px;height:34px;border-radius:7px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.045);color:#e6e6ea;cursor:pointer;font-size:16px;line-height:1;box-shadow:inset 0 1px 0 rgba(255,255,255,.08);transition:background .18s var(--sy-ease),border-color .18s var(--sy-ease)}
.syr-x:hover{background:rgba(229,83,75,.2);border-color:rgba(229,83,75,.42);color:#fff}
.syr-scroll{flex:1;min-height:0;overflow:auto;padding:14px 16px 18px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.16) transparent}
.syr-scroll::-webkit-scrollbar{width:8px}
.syr-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:4px}
.syr-story{position:relative;overflow:hidden;margin-bottom:12px;padding:14px 16px;border-radius:10px;background:linear-gradient(140deg,rgba(91,137,214,.13),rgba(155,114,203,.07) 52%,rgba(255,255,255,.02));border:1px solid rgba(91,137,214,.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.syr-story p{margin:0;font-size:13px;line-height:1.7;color:#dcdde4}
.syr-story p+p{margin-top:4px}
.syr-hero{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:12px}
.syr-hero-card{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;padding:12px 12px;border-radius:10px;background-color:#151519;background-image:var(--sy-sheen);border:1px solid rgba(255,255,255,.088);box-shadow:inset 0 1px 0 var(--sy-spec),0 1px 2px rgba(0,0,0,.32)}
.syr-hero-card::after{content:"";position:absolute;right:-28px;top:-28px;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle,var(--g1),transparent 70%);opacity:.14;pointer-events:none}
.syr-hero-ico{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,var(--g1),var(--g2));color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 2px 10px -2px var(--g1)}
.syr-hero-ico svg{width:18px;height:18px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.syr-hero-card b{display:block;font-size:20px;font-weight:800;color:var(--sy-fg);line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap}
.syr-hero-card b small{font-size:11px;font-weight:700;color:var(--sy-mut);margin-left:3px}
.syr-lbl{display:block;margin-top:3px;font-size:11.5px;font-weight:700;color:#c9c9d4}
.syr-sub{display:block;margin-top:1px;font-size:10.5px;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(280px,.82fr);gap:12px;align-items:start}
.syr-col{display:flex;flex-direction:column;gap:12px;min-width:0}
.syr-card{background-color:#141418;background-image:var(--sy-sheen);border:1px solid rgba(255,255,255,.082);border-radius:10px;padding:14px 14px 12px;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.syr-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:12px}
.syr-hd b{font-size:13.5px;font-weight:800;color:var(--sy-fg);white-space:nowrap}
.syr-hd span{margin-left:auto;font-size:11px;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-months{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;align-items:end}
.syr-m{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0}
.syr-plot{height:148px;width:100%;display:flex;align-items:flex-end}
.syr-bar{width:100%;height:0;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,#b6a8f4,#5b89d6);transition:height .9s var(--sy-ease)}
.syr-bar.on{min-height:4px}
.syr-m.peak .syr-bar{background:linear-gradient(180deg,#f7cd77,#d9902b);box-shadow:0 0 14px rgba(242,184,75,.3)}
.syr-m .mo{font-size:10px;color:var(--sy-mut)}
.syr-m.peak .mo,.syr-m.peak .hr{color:var(--sy-amber);font-weight:800}
.syr-m .hr{font-size:10px;color:#c9c9d4;font-variant-numeric:tabular-nums;white-space:nowrap}
.syr-m .hr.zero{color:#4a4a55}
.syr-peak{margin:10px 0 0;font-size:12px;color:#a2a4b0;line-height:1.6}
.syr-peak b{color:var(--sy-fg2)}
.syr-grow{display:flex;align-items:center;gap:10px;padding:8px 8px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);margin-bottom:8px;text-decoration:none;color:inherit;transition:border-color .18s var(--sy-ease),background-color .18s var(--sy-ease),transform .18s var(--sy-spring)}
.syr-grow:last-child{margin-bottom:0}
.syr-grow:hover{border-color:rgba(91,137,214,.42);background-color:rgba(91,137,214,.08);transform:translateY(-1px)}
.syr-medal{width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex-shrink:0;background:rgba(255,255,255,.07);color:#9a9aa6}
.syr-medal.m1{background:linear-gradient(135deg,#f2b84b,#c98a2e);color:#fff;box-shadow:0 0 12px rgba(242,184,75,.35)}
.syr-medal.m2{background:linear-gradient(135deg,#c9c9d4,#71717e);color:#fff}
.syr-medal.m3{background:linear-gradient(135deg,#d96570,#8f3a42);color:#fff}
.syr-cap{width:92px;height:34px;object-fit:cover;border-radius:5px;background:#1c1c21;flex-shrink:0}
.syr-gmain{flex:1;min-width:0}
.syr-gname{display:block;font-size:13px;font-weight:700;color:#ececf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-gmeta{display:block;margin-top:2px;font-size:10.5px;color:var(--sy-mut)}
.syr-gbar{height:4px;border-radius:2px;background:rgba(255,255,255,.09);margin-top:6px;overflow:hidden}
.syr-gbar i{display:block;height:100%;width:0;border-radius:2px;background:linear-gradient(90deg,var(--sy-stat-a),var(--sy-stat-b));transition:width .9s var(--sy-ease)}
.syr-ghrs{flex-shrink:0;text-align:right;font-variant-numeric:tabular-nums}
.syr-ghrs b{display:block;font-size:14px;font-weight:800;color:var(--sy-amber)}
.syr-ghrs small{display:block;font-size:10px;color:#9a7420;font-weight:700}
.syr-row{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 0;font-size:12px}
.syr-row .k{color:#b0b0bc;white-space:nowrap}
.syr-row .t{height:8px;border-radius:4px;background:rgba(255,255,255,.09);overflow:hidden}
.syr-row .t i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,var(--sy-stat-a),var(--sy-stat-b));transition:width .9s var(--sy-ease)}
.syr-row .v{text-align:right;font-weight:800;color:var(--sy-fg2);font-variant-numeric:tabular-nums;white-space:nowrap}
.syr-row .v.up{color:#8fb0f9}
.syr-row .v.down{color:#e5534b}
.syr-note{margin:8px 0 0;font-size:10.5px;color:var(--sy-dim);line-height:1.55}
.syr-stack{display:flex;height:12px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,.07);gap:2px}
.syr-stack i{display:block;height:100%;width:0;transition:width .9s var(--sy-ease)}
.syr-stack .a{background:linear-gradient(90deg,#5b89d6,#8fb0f9)}
.syr-stack .b{background:linear-gradient(90deg,#9b72cb,#b6a8f4)}
.syr-stack .c{background:linear-gradient(90deg,#55555f,#6e6e7a)}
.syr-legend{display:flex;flex-wrap:wrap;gap:8px 14px;margin-top:8px;font-size:11px;color:#b0b0bc}
.syr-legend b{color:var(--sy-fg2);font-variant-numeric:tabular-nums}
.syr-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}
.syr-chips{display:flex;flex-wrap:wrap;gap:6px}
.syr-chip{padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.045);font-size:12px;color:#c9c9d4;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.syr-chip b{color:#fff;font-variant-numeric:tabular-nums}
.syr-foot{margin-top:12px;font-size:10.5px;color:var(--sy-dim);line-height:1.6}
#syr-toast{position:absolute;left:50%;bottom:18px;transform:translateX(-50%) translateY(8px);background:rgba(27,27,33,.95);border:1px solid rgba(91,137,214,.4);color:#e6e6ea;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:700;opacity:0;pointer-events:none;transition:opacity .2s var(--sy-ease),transform .2s var(--sy-ease);z-index:2;box-shadow:0 8px 30px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.08)}
#syr-toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
#syr-fab{position:fixed;right:22px;bottom:22px;z-index:100000;display:inline-flex;align-items:center;gap:8px;border:none;border-radius:999px;padding:11px 16px;cursor:pointer;color:#fff;font-size:13px;font-weight:800;background:linear-gradient(135deg,#5b89d6,#9b72cb);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 8px 26px rgba(91,137,214,.32)}
#syr-fab svg{width:16px;height:16px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
#syr-fab:hover{filter:brightness(1.08)}
#syr-fab[hidden]{display:none}
.syr-cmp{grid-template-columns:52px minmax(0,1fr)}
.syr-views{display:flex;gap:2px;padding:3px;border-radius:8px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.085);flex-shrink:0;justify-self:center}
.syr-view-btn{border:0;background:transparent;color:#9a9aa6;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .18s var(--sy-ease),color .18s var(--sy-ease)}
.syr-view-btn:hover{color:#e6e6ea;background:rgba(255,255,255,.055)}
.syr-view-btn.on{color:#fff;background:rgba(91,137,214,.18);box-shadow:inset 0 0 0 1px rgba(91,137,214,.38)}
.syr-review-body[hidden],.syr-spend-body[hidden],.syr-awards-body[hidden]{display:none}
.syr-spend-hero{grid-template-columns:repeat(4,minmax(0,1fr))}
.syr-spend-status{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.075);font-size:11.5px;color:#b0b0bc;line-height:1.5}
.syr-spend-status .dot{width:7px;height:7px;border-radius:50%;background:var(--sy-cobalt);box-shadow:0 0 0 4px rgba(91,137,214,.16);flex-shrink:0}
.syr-spend-status.loading .dot{animation:syr-pulse 1.2s ease-in-out infinite}
.syr-spend-status.ok .dot{background:#34a853;box-shadow:0 0 0 4px rgba(52,168,83,.16)}
.syr-spend-status.warn .dot{background:var(--sy-amber);box-shadow:0 0 0 4px rgba(242,184,75,.16)}
.syr-spend-status.err .dot{background:#e5534b;box-shadow:0 0 0 4px rgba(229,83,75,.16)}
.syr-spend-status b{color:#ececf1}
.syr-spend-status .acts{margin-left:auto;display:flex;gap:6px;flex-shrink:0}
.syr-spend-link{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e6e6ea;border-radius:6px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;text-decoration:none}
.syr-spend-link:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)}
.syr-spend-curbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:-2px 0 12px;padding:8px 12px;border-radius:9px;background:rgba(255,255,255,.022);border:1px solid rgba(255,255,255,.065);font-size:11px;color:#9a9aa6}
.syr-spend-curbar .lbl{font-weight:700;color:#bdbdc8;margin-right:2px}
.syr-cur-btn{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:#c9c9d4;border-radius:7px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:background .18s var(--sy-ease),border-color .18s var(--sy-ease),color .18s var(--sy-ease)}
.syr-cur-btn small{font-size:9.5px;font-weight:600;color:#8f8f9c}
.syr-cur-btn:hover{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.2);color:#fff}
.syr-cur-btn.on{background:rgba(91,137,214,.18);border-color:rgba(91,137,214,.5);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.syr-cur-btn.on small{color:#afc6f5}
.syr-spend-curbar .hint{margin-left:auto;color:var(--sy-dim);font-size:10px;white-space:nowrap}
.syr-spend-wait{display:flex;align-items:center;justify-content:center;min-height:280px;padding:20px;color:#8f8f9c;font-size:13px;text-align:center;line-height:1.8}
.syr-sbar{display:flex;flex-direction:column-reverse;width:100%;height:0;border-radius:6px 6px 2px 2px;overflow:hidden;transition:height .9s var(--sy-ease)}
.syr-sbar i{display:block;width:100%}
.syr-spend-year{cursor:pointer}
.syr-spend-year:hover .syr-sbar{filter:brightness(1.12)}
.syr-year-scroll{overflow-x:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.16) transparent;padding-bottom:2px}
.syr-year-scroll::-webkit-scrollbar{height:7px}
.syr-year-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:4px}
.syr-spend-item{cursor:default}
.syr-spend-item .syr-ghrs b{color:var(--sy-amber)}
.syr-license-body[hidden]{display:none}
/* v1.7.0 年度大奖回顾：GOTY 焦点 / 获奖墙 / 历届时间线 */
.syr-aw-goty{position:relative;overflow:hidden;display:flex;align-items:flex-end;min-height:150px;margin-bottom:12px;padding:14px 16px;border-radius:11px;border:1px solid rgba(242,184,75,.45);background:#151519;text-decoration:none;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 4px 18px -6px rgba(242,184,75,.3);transition:transform .2s var(--sy-spring),border-color .18s var(--sy-ease)}
.syr-aw-goty:hover{transform:translateY(-2px);border-color:rgba(242,184,75,.7)}
.syr-aw-goty-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.9;z-index:0}
.syr-aw-goty-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(8,8,12,.18) 0%,rgba(8,8,12,.42) 46%,rgba(8,8,12,.94) 100%)}
.syr-aw-goty-info{position:relative;z-index:2;min-width:0;flex:1}
.syr-aw-goty-tag{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;color:#ffe9a8;background:rgba(15,15,22,.62);border:1px solid rgba(242,184,75,.4);border-radius:999px;padding:3px 9px;margin-bottom:6px;white-space:nowrap}
.syr-aw-goty-tag svg{width:12px;height:12px;flex-shrink:0;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.syr-aw-goty-name{display:block;font-size:19px;font-weight:900;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-aw-goty-sub{display:block;margin-top:3px;font-size:11px;color:#cfd0da;text-shadow:0 1px 6px rgba(0,0,0,.85)}
.syr-aw-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.syr-aw-card{position:relative;display:flex;flex-direction:column;min-width:0;border-radius:9px;border:1px solid rgba(255,255,255,.085);background:rgba(255,255,255,.028);overflow:hidden;text-decoration:none;color:inherit;transition:border-color .18s var(--sy-ease),background-color .18s var(--sy-ease),transform .18s var(--sy-spring)}
.syr-aw-card:hover{border-color:rgba(91,137,214,.45);background-color:rgba(91,137,214,.07);transform:translateY(-1px)}
.syr-aw-card.played{border-color:rgba(242,184,75,.4)}
.syr-aw-cap{width:100%;aspect-ratio:460/215;object-fit:cover;background:#1c1c21;display:block}
.syr-aw-main{padding:8px 10px 9px;min-width:0}
.syr-aw-cat{display:block;font-size:10px;font-weight:700;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-aw-name{display:block;margin-top:2px;font-size:12.5px;font-weight:800;color:#ececf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-aw-badge{display:inline-flex;align-items:center;gap:4px;margin-top:5px;font-size:10px;font-weight:800;color:#ffe9a8;background:rgba(242,184,75,.12);border:1px solid rgba(242,184,75,.35);border-radius:999px;padding:2px 7px}
.syr-aw-tl{display:flex;flex-direction:column;gap:7px}
.syr-aw-tl-row{display:grid;grid-template-columns:52px 92px minmax(0,1fr) auto;gap:9px;align-items:center;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);text-decoration:none;color:inherit;transition:border-color .18s var(--sy-ease),background-color .18s var(--sy-ease)}
.syr-aw-tl-row:hover{border-color:rgba(91,137,214,.42);background-color:rgba(91,137,214,.08)}
.syr-aw-tl-year{font-size:13px;font-weight:900;color:var(--sy-amber);font-variant-numeric:tabular-nums}
.syr-aw-tl-cap{width:92px;height:43px;object-fit:cover;border-radius:5px;background:#1c1c21}
.syr-aw-tl-name{font-size:12.5px;font-weight:700;color:#ececf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-aw-tl-none{font-size:11.5px;color:var(--sy-dim)}
.syr-aw-tl-wins{font-size:10.5px;color:var(--sy-mut);white-space:nowrap}
@media(max-width:980px){.syr-aw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){.syr-aw-grid{grid-template-columns:1fr}.syr-aw-tl-row{grid-template-columns:44px minmax(0,1fr) auto}.syr-aw-tl-cap{display:none}}
.syr-lic-tag{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;min-width:48px;padding:3px 7px;border-radius:6px;font-size:10px;font-weight:800;border:1px solid currentColor;background:rgba(255,255,255,.03);white-space:nowrap}
.syr-lic-row{padding:7px 9px}
.syr-lic-row .syr-gname{font-size:12.5px}
.syr-lic-catrow{grid-template-columns:92px minmax(0,1fr) auto}
#syr-panel>.syr-corner-tip{position:absolute;right:14px;bottom:8px;z-index:2;font-size:10px;color:var(--sy-dim);line-height:1.4}
#syr-panel>.syr-corner-tip a{color:#8fb0f9;text-decoration:none;border-bottom:1px dotted rgba(143,176,249,.45)}
#syr-panel>.syr-corner-tip a:hover{color:#fff}
#syr-root.syr-spend-mode .syr-scroll{padding-bottom:36px}
@keyframes syr-pulse{0%,100%{opacity:.45}50%{opacity:1}}
@media(max-width:980px){.syr-grid,.syr-hero{grid-template-columns:1fr 1fr}.syr-hero{grid-template-columns:repeat(2,minmax(0,1fr))}.syr-spend-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){.syr-hero{grid-template-columns:1fr 1fr}.syr-top{display:flex;height:auto;padding:10px 12px;flex-wrap:wrap}.syr-cap{display:none}.syr-views{order:3;width:100%;justify-content:center}.syr-year-label{display:none}.syr-yearbar{padding:2px 10px 8px;gap:3px}}
@media (prefers-reduced-motion:reduce){#syr-root *,#syr-root *::before,#syr-root *::after{animation:none!important;transition:none!important}}
/* 主题令牌：默认「极光」沿用手写强调色；其余四套只覆盖变量，保持原有布局/动效不变。 */
#syr-root[data-theme="green"]{--sy-cobalt:#4a9d6e;--sy-iris:#6fc48f;--sy-coral:#d96570;--sy-amber:#e8c25a;--sy-cobalt-rgb:74,157,110;--sy-iris-rgb:111,196,143}
#syr-root[data-theme="twilight"]{--sy-cobalt:#8f6fd6;--sy-iris:#d68fb0;--sy-coral:#e57a86;--sy-amber:#f0b063;--sy-cobalt-rgb:143,111,214;--sy-iris-rgb:214,143,176}
#syr-root[data-theme="ocean"]{--sy-cobalt:#3d8fd6;--sy-iris:#4bb6c4;--sy-coral:#e06a72;--sy-amber:#f2c35a;--sy-cobalt-rgb:61,143,214;--sy-iris-rgb:75,182,196}
#syr-root[data-theme="sunset"]{--sy-cobalt:#e08a52;--sy-iris:#e0686f;--sy-coral:#f0655f;--sy-amber:#f6c453;--sy-cobalt-rgb:224,138,82;--sy-iris-rgb:224,104,111}
#syr-root[data-theme="green"] #syr-panel{background-image:radial-gradient(900px 340px at 12% -60px,rgba(74,157,110,.17),transparent 62%),radial-gradient(900px 360px at 88% -80px,rgba(111,196,143,.14),transparent 62%),linear-gradient(180deg,#0f1712,#0b100d)}
#syr-root[data-theme="twilight"] #syr-panel{background-image:radial-gradient(900px 340px at 12% -60px,rgba(143,111,214,.18),transparent 62%),radial-gradient(900px 360px at 88% -80px,rgba(214,143,176,.14),transparent 62%),linear-gradient(180deg,#15101b,#0e0b12)}
#syr-root[data-theme="ocean"] #syr-panel{background-image:radial-gradient(900px 340px at 12% -60px,rgba(45,156,219,.17),transparent 62%),radial-gradient(900px 360px at 88% -80px,rgba(75,196,196,.14),transparent 62%),linear-gradient(180deg,#0c1620,#09111a)}
#syr-root[data-theme="sunset"] #syr-panel{background-image:radial-gradient(900px 340px at 12% -60px,rgba(242,153,74,.17),transparent 62%),radial-gradient(900px 360px at 88% -80px,rgba(235,87,87,.14),transparent 62%),linear-gradient(180deg,#1a110c,#120d0b)}
/* 主题切换器 / 短评横幅 / 每月最爱 / 隐私开关 */
.syr-yearbar .syr-extras{margin-left:auto;flex-shrink:0;flex-wrap:nowrap;gap:5px;padding-left:6px}
.syr-yearbar .syr-chip-btn{padding:3px 8px;font-size:10.5px}
.syr-oneliner{display:flex;align-items:center;gap:10px;margin-bottom:10px;padding:10px 12px;border-radius:9px;background:linear-gradient(135deg,rgba(var(--sy-cobalt-rgb,91,137,214),.16),rgba(var(--sy-iris-rgb,155,114,203),.08));border:1px solid rgba(var(--sy-cobalt-rgb,91,137,214),.32);border-left:3px solid var(--sy-cobalt)}
.syr-one-txt{flex:1;min-width:0;font-size:12.5px;line-height:1.6;font-weight:700;color:#ececf1}
.syr-one-btn{flex-shrink:0;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c9c9d4;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .18s var(--sy-ease),color .18s var(--sy-ease),border-color .18s var(--sy-ease)}
.syr-btn:hover,.syr-one-btn:hover{background:rgba(255,255,255,.1);color:#fff}
.syr-extras{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.syr-chip-btn{border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.045);color:#c9c9d4;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .18s var(--sy-ease),border-color .18s var(--sy-ease)}
.syr-chip-btn:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.22);color:#fff}
.syr-chip-btn.on{color:#fff;border-color:rgba(91,137,214,.5);background:rgba(91,137,214,.16)}
.syr-chip-btn b{color:var(--sy-amber);font-variant-numeric:tabular-nums}
.syr-fav-row{display:grid;grid-template-columns:34px 26px minmax(0,1fr) auto;gap:7px;align-items:center;padding:5px 0;font-size:11.5px}
.syr-fav-row+.syr-fav-row{border-top:1px solid rgba(255,255,255,.055)}
.syr-fav-mo{color:var(--sy-mut);font-variant-numeric:tabular-nums}
.syr-fav-cap{width:24px;height:18px;object-fit:cover;border-radius:3px;background:#1c1c21}
.syr-fav-name{color:#dcdce4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-fav-hr{color:var(--sy-amber);font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
#syr-root.syr-private #syr-subtitle{visibility:hidden}
#syr-root.syr-private .syr-fav-cap,#syr-root.syr-private .syr-cap,#syr-root.syr-private .syr-pod-art{visibility:hidden}
/* v1.5.0 丰富展示：Top3 焦点 / 设备表 / 标签雷达 / 发行年代环 / 每月最爱网格 / 社区指标 */
.syr-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}
.syr-pod{position:relative;overflow:hidden;min-height:132px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:#151519;display:flex;flex-direction:column;justify-content:flex-end;padding:11px 12px;text-decoration:none;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 2px 10px rgba(0,0,0,.35);transition:transform .2s var(--sy-spring),border-color .18s var(--sy-ease)}
.syr-pod:hover{transform:translateY(-2px);border-color:rgba(91,137,214,.5)}
.syr-pod.p1{border-color:rgba(242,184,75,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 4px 18px -6px rgba(242,184,75,.35)}
.syr-pod-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.92;z-index:0;transition:transform .5s var(--sy-ease),opacity .2s var(--sy-ease)}
.syr-pod:hover .syr-pod-art{transform:scale(1.05)}
.syr-pod-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(8,8,12,.12) 0%,rgba(8,8,12,.32) 42%,rgba(8,8,12,.94) 100%)}
.syr-pod-top{position:absolute;z-index:2;top:9px;left:11px;right:11px;display:flex;align-items:center;justify-content:space-between}
.syr-pod-rank{font-size:18px;font-weight:900;color:#fff;letter-spacing:.5px;text-shadow:0 1px 8px rgba(0,0,0,.75);font-variant-numeric:tabular-nums}
.syr-pod-share{font-size:12px;font-weight:800;color:#ffe9a8;background:rgba(15,15,22,.62);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:2px 8px;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.syr-pod-info{position:relative;z-index:2;min-width:0}
.syr-pod-name{display:block;font-size:14px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 8px rgba(0,0,0,.85)}
.syr-pod-meta{display:block;margin-top:2px;font-size:10.5px;color:#cfd0da;text-shadow:0 1px 6px rgba(0,0,0,.85)}
.syr-mpct{height:10px;line-height:10px;font-size:9px;font-weight:700;color:#8f8f9c;font-variant-numeric:tabular-nums;white-space:nowrap}
.syr-m.peak .syr-mpct{color:var(--sy-amber)}
.syr-mpct:empty{visibility:hidden}
.syr-plat{display:flex;flex-direction:column}
.syr-plat-row{display:grid;grid-template-columns:66px 38px 44px minmax(0,1fr) 48px;gap:6px;align-items:center;padding:4px 0;font-size:11.5px;font-variant-numeric:tabular-nums}
.syr-plat-row.hd{font-size:10px;color:var(--sy-dim);padding:0 0 3px;margin-bottom:1px;border-bottom:1px solid rgba(255,255,255,.07)}
.syr-plat-row .pn{color:#c9c9d4;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-plat-row .pg,.syr-plat-row .ps{color:var(--sy-mut);text-align:right;white-space:nowrap}
.syr-plat-row .pb{height:5px;border-radius:2.5px;background:rgba(255,255,255,.08);overflow:hidden}
.syr-plat-row .pb i{display:block;height:100%;width:0;border-radius:2.5px;background:linear-gradient(90deg,var(--sy-stat-a),var(--sy-stat-b));transition:width .9s var(--sy-ease)}
.syr-plat-row .pp{text-align:right;font-weight:800;color:var(--sy-fg2);white-space:nowrap}
.syr-donut-wrap{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.syr-donut{position:relative;width:112px;height:112px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.syr-donut::after{content:"";position:absolute;inset:17px;border-radius:50%;background:#141418;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.syr-donut span{position:relative;z-index:1;text-align:center;display:block}
.syr-donut b{display:block;font-size:20px;font-weight:900;color:var(--sy-amber);line-height:1.1;font-variant-numeric:tabular-nums}
.syr-donut small{display:block;font-size:10px;color:var(--sy-mut);margin-top:2px}
.syr-donut-legend{flex:1;min-width:128px}
.syr-donut-row{display:flex;align-items:center;gap:7px;padding:3px 0;font-size:11.5px;color:#c9c9d4}
.syr-donut-row i{width:8px;height:8px;border-radius:2px;flex-shrink:0}
.syr-donut-row b{margin-left:auto;color:var(--sy-fg2);font-variant-numeric:tabular-nums}
.syr-donut-row small{color:var(--sy-mut);font-size:10.5px}
.syr-radar{display:block;width:100%;max-width:290px;height:auto;margin:0 auto}
.syr-radar text{font-size:10px;fill:#bdbdc8;font-family:inherit}
.syr-radar .syr-radar-lbl{font-weight:700}
.syr-fav-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.syr-fav-item{display:flex;align-items:center;gap:6px;padding:7px 7px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.065);min-width:0}
.syr-fav-mo{flex-shrink:0;width:28px;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--sy-cobalt),var(--sy-iris));font-variant-numeric:tabular-nums}
.syr-fav-item .syr-fav-cap{width:26px;height:18px;object-fit:cover;border-radius:4px;flex-shrink:0;background:#1c1c21}
.syr-fav-main{min-width:0;flex:1}
.syr-fav-item .syr-fav-name{display:block;font-size:11.5px;font-weight:700;color:#ececf1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-fav-meta{display:block;margin-top:2px;font-size:9.5px;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.syr-metric{padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);text-align:center;min-width:0}
.syr-metric b{display:block;font-size:16px;font-weight:800;color:var(--sy-fg);font-variant-numeric:tabular-nums;line-height:1.15}
.syr-metric span{display:block;margin-top:1px;font-size:10px;color:var(--sy-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.syr-cmp .v small{color:var(--sy-mut);font-weight:600}
@media(max-width:980px){.syr-fav-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){.syr-podium{grid-template-columns:1fr}.syr-pod{min-height:112px}.syr-fav-grid{grid-template-columns:1fr}.syr-plat-row{grid-template-columns:60px 34px 40px minmax(0,1fr) 44px;gap:4px}}
`;

  const ICONS = {
    clock: 'M12 8v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M9 20h6M12 13v7',
    flame: 'M12 21a6 6 0 0 0 4-10c0 2-1 3-2 3 1-4-2-7-6-9 1 4-1 6-2 7a6 6 0 0 0 6 9z',
    play: 'M8 5v14l11-7z',
    bars: 'M4 19V10M10 19V5M16 19v-7M21 19H3',
    wallet: 'M4 7h16v12H4zM4 7V5h12v2M16 13h4',
    receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4',
    coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9h6M9 15h6M12 6v12',
    key: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3m-3-3l-3 3',
    gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
    store: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
    download: 'M12 3v12m0 0l-4-4m4 4l4-4M4 21h16',
  };

  function svg(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
  }

  // 主题 / 排行 / 隐私偏好：会话内持久化，切年份重载后仍保持。
  const THEMES = [
    { id: 'aurora', label: '极光' },
    { id: 'green', label: '经典绿' },
    { id: 'twilight', label: '暮光' },
    { id: 'ocean', label: '深海' },
    { id: 'sunset', label: '落日' },
  ];
  function pref(key, value) {
    const k = 'syr-pref-' + key;
    try {
      if (arguments.length < 2) return sessionStorage.getItem(k);
      sessionStorage.setItem(k, String(value));
    } catch (e) { /* 隐私模式可能禁用存储 */ }
    return null;
  }

  // 与 steam-market-enhancer 的 isSteamClient 同口径：内置浏览器 UA 带 Valve Steam Client（steamwebhelper
  // 的 --user-agent-product），覆盖层带 Valve Steam GameOverlay，另有 Tenfoot / 旧版 Valve Client 变体。
  function isSteamClient() {
    try {
      const ua = navigator.userAgent || '';
      if (/Valve Steam (?:Client|GameOverlay|Tenfoot)|Valve Client|steamwebhelper/i.test(ua)) return true;
    } catch (e) { /* 没有 navigator 时按普通浏览器处理 */ }
    try {
      if (window.SteamClient || window.Millennium) return true;
    } catch (e) { /* 忽略 */ }
    return false;
  }

  // 视图标签：年度大奖走公开大奖页同源 fetch；年度消费 / 年度入库走同源账户页缓存桥接，Steam 客户端里也照常显示（不再依赖弹窗）。
  function viewTabsHtml(blocked) {
    void blocked;
    return '<button type="button" class="syr-view-btn on" data-view="review" role="tab" aria-selected="true">年度回顾</button>'
      + '<button type="button" class="syr-view-btn" data-view="awards" role="tab" aria-selected="false">年度大奖</button>'
      + '<button type="button" class="syr-view-btn" data-view="spend" role="tab" aria-selected="false">年度消费</button>'
      + '<button type="button" class="syr-view-btn" data-view="license" role="tab" aria-selected="false">年度入库</button>';
  }

  // 视图归一：客户端不再隐藏消费 / 入库（桥接缓存路径不需要 window.open，拦截在抓取入口）。
  function resolveView(mode, blocked) {
    void blocked;
    return mode === 'spend' ? 'spend' : mode === 'license' ? 'license' : mode === 'awards' ? 'awards' : 'review';
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 一句话短评渲染：游戏名包成 .syr-fill[data-appid]（《》在外层，名称回填不吞书名号），
  // fillNames 异步拿到真名后 paintStory 统一回填，短评不会长期停在「App 5249210」。
  function linerPartsHtml(parts, nameOf) {
    return (parts || []).map((part) => {
      if (typeof part === 'string') return esc(part);
      const id = part.appid;
      const name = Report.appLabel(id, nameOf);
      return '《<span class="syr-fill" data-appid="' + id + '">' + esc(name) + '</span>》';
    }).join('');
  }

  function memory(key, value) {
    try {
      if (arguments.length < 2) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
    } catch (e) { /* 隐私模式可能禁掉 sessionStorage */ }
    return null;
  }

  function personaFromTitle(title, year) {
    const text = String(title || '');
    const hit = text.match(new RegExp('^(.+?)\\s*的\\s*' + year + '\\s*年'));
    if (hit) return hit[1].trim();
    const loose = text.match(/^(.+?)\s*的\s*\d{4}/);
    return loose ? loose[1].trim() : '';
  }

  function parseJson(raw) {
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function readPage() {
    return readLegacyPage() || readSsrPage();
  }

  function readLegacyPage() {
    const node = document.querySelector('#application_config');
    if (!node || !node.dataset) return null;
    const ds = node.dataset;
    const key = Object.keys(ds).find((k) => /^yearinreview_\d+_\d{4}$/.test(k));
    if (!key) return null;
    const replay = parseJson(ds[key]);
    if (!replay || !replay.playtime_stats) return null;
    const year = replay.year;
    const path = (location.pathname || '').match(/\/replay\/(\d+)\/(\d{4})/);
    let cutoffYears = 7;
    const dist = parseJson(ds['yearinreview_' + year + '_distribution']);
    if (dist && dist.recent_cutoff_year > 0) cutoffYears = dist.recent_cutoff_year;
    let otherYears = [];
    Object.keys(ds).forEach((k) => {
      if (!/^yearinreview_otheryears_/.test(k)) return;
      const arr = parseJson(ds[k]);
      if (Array.isArray(arr)) otherYears = arr;
    });
    let lang = 'schinese';
    const cfg = parseJson(ds.config);
    if (cfg && /^[a-z]{2,16}$/.test(String(cfg.LANGUAGE || ''))) lang = String(cfg.LANGUAGE);
    return {
      replay: replay,
      lang: lang,
      ctx: {
        year: year,
        previous: parseJson(ds['yearinreview_' + year + '_previous_year_summary']),
        cutoffYears: cutoffYears,
        otherYears: otherYears,
        persona: personaFromTitle(document.title, year),
        steamid: path ? path[1] : '',
      },
    };
  }

  // 2026 起回顾页改成 React SSR：数据不再挂在 #application_config 的 dataset，
  // 而是序列化在 window.SSR.renderContext.queryData（TanStack Query 脱水状态）里，
  // queryKey 为 ["YIR", "Get", steamid, year]，state.data 形如
  // { eResult, privacy_state, stats: { year, playtime_stats, … }, distribution, previous_year_summary }。
  // 其它年份与昵称在 window.SSR.loaderData 的页面 loader 数据里，语言在 window.Config.LANGUAGE。
  function findSsrReplay(ssr) {
    try {
      const ctx = ssr && ssr.renderContext;
      if (!ctx) return null;
      const raw = ctx.queryData;
      const qd = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const list = qd && Array.isArray(qd.queries) ? qd.queries : [];
      let fallback = null;
      for (let i = 0; i < list.length; i += 1) {
        const q = list[i];
        const key = q && Array.isArray(q.queryKey) ? q.queryKey : [];
        const data = q && q.state && q.state.data;
        if (!data || !data.stats || !data.stats.playtime_stats) continue;
        if (key[0] === 'YIR' && key[1] === 'Get') return data;
        if (!fallback) fallback = data;
      }
      return fallback;
    } catch (e) {
      return null;
    }
  }

  function readSsrMeta(ssr) {
    const meta = { persona: '', steamid: '', otherYears: [], lang: '' };
    const cfg = typeof window !== 'undefined' ? window.Config : null;
    if (cfg && /^[a-z]{2,16}$/.test(String(cfg.LANGUAGE || ''))) meta.lang = String(cfg.LANGUAGE);
    const ld = ssr && Array.isArray(ssr.loaderData) ? ssr.loaderData : [];
    ld.forEach((entry) => {
      const obj = typeof entry === 'string' ? parseJson(entry) : entry;
      if (!obj || typeof obj !== 'object') return;
      if (!meta.persona && typeof obj.strPersonaName === 'string') meta.persona = obj.strPersonaName.trim();
      const pd = obj.pageData;
      if (!pd || typeof pd !== 'object') return;
      if (!meta.steamid && pd.steamid) meta.steamid = String(pd.steamid);
      if (!meta.otherYears.length && Array.isArray(pd.rgOtherYears)) meta.otherYears = pd.rgOtherYears;
    });
    return meta;
  }

  function readSsrPage() {
    const ssr = typeof window !== 'undefined' ? window.SSR : null;
    if (!ssr) return null;
    const data = findSsrReplay(ssr);
    if (!data || !data.stats || !data.stats.playtime_stats) return null;
    const stats = data.stats;
    const replay = { year: stats.year, playtime_stats: stats.playtime_stats };
    const path = (location.pathname || '').match(/\/replay\/(\d+)\/(\d{4})/);
    const year = replay.year || (path ? Number(path[2]) : 0);
    const dist = data.distribution;
    const cutoffYears = dist && dist.recent_cutoff_year > 0 ? dist.recent_cutoff_year : 7;
    const meta = readSsrMeta(ssr);
    return {
      replay: replay,
      lang: meta.lang || 'schinese',
      ctx: {
        year: year,
        previous: data.previous_year_summary || null,
        cutoffYears: cutoffYears,
        otherYears: meta.otherYears,
        persona: meta.persona || personaFromTitle(document.title, year),
        steamid: meta.steamid || (path ? path[1] : ''),
      },
    };
  }

  // Steam 年度回顾自 2022 年起每年一届：标签应连续齐全（2022…当前年），
  // 缺失年份（账号那一年没有回顾）也留标签、置灰不可点，避免用户以为年份条残缺。
  const REPLAY_FIRST_YEAR = 2022;
  function yearList(report) {
    const known = [];
    (report.otherYears || []).forEach((y) => {
      const n = num(y);
      if (n >= 2004 && n <= 2100) known.push(n);
    });
    if (report.year) known.push(num(report.year));
    if (!known.length) return [];
    const first = Math.min(REPLAY_FIRST_YEAR, Math.min.apply(null, known));
    const last = Math.max.apply(null, known);
    const out = [];
    for (let y = first; y <= last; y += 1) out.push(y);
    return out;
  }
  function yearAvailable(report, year) {
    const target = num(year);
    if (!target) return false;
    if (target === num(report.year)) return true;
    return (report.otherYears || []).some((y) => num(y) === target);
  }

  function heroCard(g1, g2, icon, valueHtml, label, sub) {
    return '<article class="syr-hero-card" style="--g1:' + g1 + ';--g2:' + g2 + '">'
      + '<span class="syr-hero-ico">' + svg(icon) + '</span><span><b>' + valueHtml + '</b>'
      + '<span class="syr-lbl">' + esc(label) + '</span><span class="syr-sub">' + esc(sub) + '</span></span></article>';
  }

  function countHtml(n, text, dec) {
    return '<span data-count="' + n + '" data-dec="' + (dec || 0) + '" data-text="' + esc(text) + '">' + (REDUCED ? esc(text) : '0') + '</span>';
  }

  function mount(report, lang) {
    const names = harvestNames();
    const arts = harvestArt();
    const nameOf = (id) => names[String(id)] || '';
    injectStyle();

    const maxMonth = report.months.reduce((max, m) => Math.max(max, m.seconds), 0) || 1;
    const topSeconds = report.games.length ? report.games[0].seconds : 1;
    const years = yearList(report);
    const yearHtml = years.map((y) => {
      if (y === report.year || !report.steamid) return '<i class="on">' + y + '</i>';
      if (!yearAvailable(report, y)) {
        return '<i class="off" title="Steam 没有这一年的回顾" aria-disabled="true">' + y + '</i>';
      }
      return '<a href="https://store.steampowered.com/replay/' + report.steamid + '/' + y + '">' + y + '</a>';
    }).join('');

    const monthHtml = report.months.map((m) => {
      const h = maxMonth ? (m.seconds / maxMonth * 100) : 0;
      const peak = report.peak && report.peak.month === m.month;
      const pct = m.seconds > 0 ? Report.formatPct(m.share * 100) : '';
      return '<div class="syr-m' + (peak ? ' peak' : '') + '" title="' + esc(m.month + '月 ' + Report.formatHours(m.seconds) + ' 小时 · 占 ' + (pct || '0%')) + '">'
        + '<span class="syr-mpct">' + pct + '</span>'
        + '<div class="syr-plot"><i class="syr-bar' + (m.seconds > 0 ? ' on' : '') + '" data-h="' + h.toFixed(2) + '%"></i></div>'
        + '<span class="mo">' + m.month + '月</span><span class="hr' + (m.seconds > 0 ? '' : ' zero') + '">' + Report.formatHours(m.seconds) + '</span></div>';
    }).join('');

    let peakHtml = '';
    if (report.peak) {
      peakHtml = '<p class="syr-peak">' + report.peak.month + '月最高，占全年 ' + Report.formatPct(report.peak.share * 100) + '。';
      if (report.peak.topAppid) {
        peakHtml += '当月主力 <b class="syr-fill" data-appid="' + report.peak.topAppid + '">'
          + esc(Report.appLabel(report.peak.topAppid, nameOf)) + '</b>，'
          + Report.formatHours(report.peak.topSeconds) + ' 小时。';
      }
      peakHtml += '</p>';
    }

    const gameRowHtml = (g, i) => {
      const medal = i < 3 ? ' m' + (i + 1) : '';
      const when = Report.formatMonthDay(g.firstPlayed);
      const meta = Report.formatInt(g.sessions) + ' 次' + (when ? ' · ' + when + '首次' : '');
      const width = topSeconds ? (g.seconds / topSeconds * 100) : 0;
      return '<a class="syr-grow" target="_blank" rel="noopener" href="https://store.steampowered.com/app/' + g.appid + '">'
        + '<span class="syr-medal' + medal + '">' + (i + 1) + '</span>'
        + '<img class="syr-cap" alt="" data-appid="' + g.appid + '"' + (arts[String(g.appid)] ? ' src="' + esc(arts[String(g.appid)]) + '"' : '') + '>'
        + '<span class="syr-gmain"><span class="syr-gname syr-fill" data-appid="' + g.appid + '">'
        + esc(Report.appLabel(g.appid, nameOf)) + '</span><span class="syr-gmeta">' + esc(meta) + '</span>'
        + '<span class="syr-gbar"><i data-bar="' + width.toFixed(1) + '%"></i></span></span>'
        + '<span class="syr-ghrs"><b>' + Report.formatHours(g.seconds) + '</b><small>小时 · ' + Report.formatPct(g.share * 100) + '</small></span></a>';
    };
    const initialTopN = Math.min(10, Math.max(3, num(pref('topn')) || 10));
    const gameHtml = report.games.slice(0, initialTopN).map(gameRowHtml).join('');

    const favorites = Report.monthlyFavorites(report, nameOf);
    const favHtml = favorites.map((f) => {
      const src = arts[String(f.appid)];
      return '<div class="syr-fav-item"><span class="syr-fav-mo">' + f.month + '月</span>'
        + (src ? '<img class="syr-fav-cap" alt="" src="' + esc(src) + '">' : '<i class="syr-fav-cap"></i>')
        + '<div class="syr-fav-main"><span class="syr-fav-name syr-fill" data-appid="' + f.appid + '" title="' + esc(f.name) + '">' + esc(f.name) + '</span>'
        + '<span class="syr-fav-meta" title="' + esc(f.name) + '">' + Report.formatHours(f.seconds) + 'h · ' + Report.formatInt(f.sessions) + ' 次 · 占本月 ' + Report.formatPct(f.share * 100) + '</span></div></div>';
    }).join('');
    const favBlock = favorites.length
      ? '<section class="syr-card syr-favs"><div class="syr-hd"><b>每月最爱</b><span>' + favorites.length + ' 个月 · 当月时长第一</span></div><div class="syr-fav-grid">' + favHtml + '</div></section>'
      : '';

    const podiumBlock = report.games.length
      ? '<div class="syr-podium">' + report.games.slice(0, 3).map((g, i) => {
        const art = arts[String(g.appid)];
        return '<a class="syr-pod' + (i === 0 ? ' p1' : '') + '" target="_blank" rel="noopener" href="https://store.steampowered.com/app/' + g.appid + '">'
          + (art ? '<img class="syr-pod-art" alt="" data-appid="' + g.appid + '" src="' + esc(art) + '">' : '')
          + '<span class="syr-pod-shade"></span>'
          + '<span class="syr-pod-top"><b class="syr-pod-rank">0' + (i + 1) + '</b><span class="syr-pod-share">' + Report.formatPct(g.share * 100) + '</span></span>'
          + '<span class="syr-pod-info"><b class="syr-pod-name syr-fill" data-appid="' + g.appid + '">' + esc(Report.appLabel(g.appid, nameOf)) + '</b>'
          + '<span class="syr-pod-meta">' + Report.formatHours(g.seconds) + ' 小时 · ' + Report.formatInt(g.sessions) + ' 次</span></span></a>';
      }).join('') + '</div>'
      : '';

    const linerParts = Report.oneLinerParts(report);
    const linerHtml = linerParts.length
      ? '<div class="syr-oneliner"><span class="syr-liner-text" id="syr-liner-text">' + linerPartsHtml(linerParts[0], nameOf) + '</span>'
        + '<button type="button" class="syr-one-btn" id="syr-liner-next">换一句</button></div>'
      : '';
    const themeNow = THEMES.filter((t) => t.id === pref('theme'))[0] || THEMES[0];
    const initialPrivate = pref('private') === '1';

    const compareHtml = report.previous ? compareBlock(report) : '';
    const pctHtml = percentileBlock(report);
    const platHtml = platformBlock(report);
    const tagNames = readTagNames(lang);
    const tagHtml = tagBlock(report, tagNames);
    const bucketHtml = bucketBlock(report);
    const chipHtml = chipBlock(report);

    const freshSub = '新开 ' + Report.formatInt(report.fresh) + ' 款'
      + (report.demos || report.playtests ? ' · 试用 ' + Report.formatInt(report.demos) + ' · 测试 ' + Report.formatInt(report.playtests) : '');
    const achSub = '稀有 ' + Report.formatInt(report.achievements.rare)
      + (report.achievements.games ? ' · ' + Report.formatInt(report.achievements.games) + ' 款有成就' : '');
    const streakSub = Report.formatMonthDay(report.streak.start) ? (Report.formatMonthDay(report.streak.start) + '起') : '连续游玩';

    const root = document.createElement('div');
    root.id = 'syr-root';
    root.setAttribute('data-theme', themeNow.id);
    if (initialPrivate) root.classList.add('syr-private');
    root.innerHTML = '<div id="syr-panel" role="dialog" aria-modal="true" aria-label="Steam 年度报告" data-ready="1">'
      + '<i class="syr-grain" aria-hidden="true"></i>'
      + '<header class="syr-top"><div class="syr-brand"><span class="syr-logo">' + svg('bars') + '</span>'
      + '<span class="syr-titles"><b id="syr-title">' + esc(report.year) + ' 年度报告</b><span id="syr-subtitle">' + esc(report.persona || 'Steam 回顾') + '</span></span></div>'
      + '<div class="syr-views" role="tablist" aria-label="视图切换">'
      + viewTabsHtml(IN_STEAM_CLIENT)
      + '</div>'
      + '<div class="syr-actions"><button type="button" class="syr-btn" id="syr-copy">复制总结</button>'
      + '<button type="button" class="syr-btn accent" id="syr-export">导出 JSON</button>'
      + '<button type="button" class="syr-x" id="syr-close" aria-label="关闭">×</button></div></header>'
      + '<div class="syr-yearbar" id="syr-yearbar"><span class="syr-year-label">年份</span>'
      + '<button type="button" class="syr-year-arrow" data-year-scroll="-1" aria-label="向前滚动年份" hidden><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
      + '<nav class="syr-years" id="syr-years">' + yearHtml + '</nav>'
      + '<button type="button" class="syr-year-arrow" data-year-scroll="1" aria-label="向后滚动年份" hidden><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>'
      + '<div class="syr-extras">'
      + '<button type="button" class="syr-chip-btn" id="syr-theme-btn" title="切换配色">配色 · <b id="syr-theme-label">' + themeNow.label + '</b></button>'
      + '<button type="button" class="syr-chip-btn' + (initialPrivate ? ' on' : '') + '" id="syr-private-btn" title="隐藏昵称与头像">隐私' + (initialPrivate ? '开' : '关') + '</button>'
      + '</div></div>'
      + '<div class="syr-scroll"><div class="syr-review-body" id="syr-review-body">'
      + '<div class="syr-story" id="syr-story"></div>'
      + linerHtml
      + '<div class="syr-hero">'
      + heroCard('#5b89d6', '#9b72cb', 'clock', countHtml(report.totalSeconds / 3600, Report.formatHours(report.totalSeconds), 1) + '<small>小时</small>', '总时长', '约 ' + Report.formatDays(report.totalSeconds) + ' 天')
      + heroCard('#5b89d6', '#4c8df6', 'grid', countHtml(report.played, Report.formatInt(report.played), 0) + '<small>款</small>', '玩过', freshSub)
      + heroCard('#f2b84b', '#d96570', 'trophy', countHtml(report.achievements.total, Report.formatInt(report.achievements.total), 0), '成就', achSub)
      + heroCard('#34a853', '#5b89d6', 'flame', countHtml(report.streak.days, Report.formatInt(report.streak.days), 0) + '<small>天</small>', '连玩', streakSub)
      + heroCard('#9b72cb', '#d96570', 'play', countHtml(report.sessions, Report.formatInt(report.sessions), 0) + '<small>次</small>', '启动', '场均 ' + Report.formatMinutes(report.avgSessionSeconds))
      + '</div>' + podiumBlock + '<div class="syr-grid"><div class="syr-col">'
      + '<section class="syr-card"><div class="syr-hd"><b>每月游戏时间</b><span>' + (report.peak ? '最活跃 ' + report.peak.month + '月 · 占比' : '小时 · 占比') + '</span></div><div class="syr-months">' + monthHtml + '</div>' + peakHtml + '</section>'
      + '<section class="syr-card" id="syr-rank-card"><div class="syr-hd"><b>时长排行</b><span class="syr-extras">'
      + [3, 5, 10].map((n) => '<button type="button" class="syr-chip-btn' + (n === initialTopN ? ' on' : '') + '" data-topn="' + n + '">前' + n + '</button>').join('')
      + '</span></div><div id="syr-rank-list">' + (gameHtml || '<p class="syr-note">今年没有可排行的游戏。</p>') + '</div></section>'
      + favBlock
      + '</div><div class="syr-col">' + compareHtml + pctHtml + platHtml + tagHtml + bucketHtml + chipHtml + '</div></div>'
      + (report.totalSource && report.totalSource !== 'total_stats' ? '<p class="syr-foot">Steam 未给出年度总时长，上方总时长由'
        + (report.totalSource === 'games' ? '游戏明细' : '每月时长') + '汇总，可能与官方口径略有出入。</p>' : '')
      + '<p class="syr-foot">数字来自本页 Steam 回顾。玩过的游戏不含试用版（' + report.demos + '）和游戏测试（' + report.playtests + '），和回顾页的计数一致。月份按 UTC 归月。</p>'
      + (IN_STEAM_CLIENT ? '<p class="syr-foot">当前是 Steam 客户端内置浏览器：年度消费与年度入库通过账户页缓存桥接显示。请先在客户端内打开 store.steampowered.com/account/history 与 /account/licenses 加载一次，再回到本页查看。</p>' : '')
      + '</div><div class="syr-awards-body" id="syr-awards-body" hidden></div>'
      + '<div class="syr-spend-body" id="syr-spend-body" hidden></div>'
      + '<div class="syr-license-body" id="syr-license-body" hidden></div>'
      + '</div><div class="syr-corner-tip" id="syr-corner-tip" hidden>安装「Steam 消费历史分类器」增强脚本后可快速汇总数据 · 官网 <a href="https://steamkit.cn" target="_blank" rel="noopener noreferrer">steamkit.cn</a></div>'
      + '<div id="syr-toast" role="status"></div></div>';

    const fab = document.createElement('button');
    fab.id = 'syr-fab';
    fab.type = 'button';
    fab.innerHTML = svg('bars') + '<span>年度报告</span>';

    document.body.appendChild(root);
    document.body.appendChild(fab);
    paintStory(report, nameOf);
    hydrateTagNames(root, lang, report);
    const spendCtl = createSpendController(root, report, lang);
    bindReviewExtras(root, report, nameOf, linerParts, arts, gameRowHtml);
    bind(root, fab, report, nameOf, spendCtl);
    const opened = memory('syr-dash') !== '0';
    setOpen(root, fab, opened);
    animate(root);
    watchCovers(root, arts);
    fillNames(collectIds(report), names, lang, () => paintStory(report, nameOf));
  }

  function watchCovers(root, arts) {
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      const found = harvestArt();
      root.querySelectorAll('img.syr-cap,img.syr-pod-art').forEach((img) => {
        const id = img.getAttribute('data-appid');
        const url = found[id];
        if (!url) return;
        if (!arts[id] || artScore(url) >= artScore(arts[id])) arts[id] = url;
        if (img.src !== url) img.src = url;
      });
      const waiting = Array.from(root.querySelectorAll('img.syr-cap,img.syr-pod-art')).some((img) => {
        const id = img.getAttribute('data-appid');
        return !(img.naturalWidth > 0) && !found[id];
      });
      if (ticks < 12 && waiting) return;
      clearInterval(timer);
      root.querySelectorAll('img.syr-cap,img.syr-pod-art').forEach((img) => {
        if (img.naturalWidth > 0 || found[img.getAttribute('data-appid')]) return;
        img.addEventListener('error', () => img.remove(), { once: true });
        img.src = capsuleUrl(img.getAttribute('data-appid'));
      });
    }, 500);
  }

  function compareBlock(report) {
    const prev = report.previous;
    const med = {};
    (report.percentiles || []).forEach((row) => { med[row.key] = row.avg; });
    const rows = [
      ['游戏', report.played, prev.games, ' 款', med.games],
      ['成就', report.achievements.total, prev.achievements, '', med.ach],
      ['连玩', report.streak.days, prev.streak, ' 天', med.streak],
    ];
    const body = rows.map((row) => {
      const delta = row[1] - row[2];
      const cls = delta > 0 ? 'up' : delta < 0 ? 'down' : '';
      const sign = delta > 0 ? '+' : '';
      return '<div class="syr-row syr-cmp"><span class="k">' + row[0] + '</span>'
        + '<span class="v ' + cls + '">' + Report.formatInt(row[2]) + ' → ' + Report.formatInt(row[1])
        + ' <b>' + sign + Report.formatInt(delta) + row[3] + '</b>'
        + (row[4] ? '<small> · 中位 ' + Report.formatInt(row[4]) + '</small>' : '') + '</span></div>';
    }).join('');
    return '<section class="syr-card"><div class="syr-hd"><b>和去年比</b><span>' + (report.year - 1) + ' → ' + report.year + '</span></div>' + body + '</section>';
  }

  function percentileBlock(report) {
    const body = report.percentiles.map((row) => {
      return '<div class="syr-row"><span class="k">' + esc(row.label) + '</span><span class="t"><i data-bar="' + Math.max(0, Math.min(100, row.pct)) + '%"></i></span>'
        + '<span class="v">超过 ' + Report.formatInt(row.pct) + '% · 中位 ' + Report.formatInt(row.avg) + ' ' + esc(row.unit) + '</span></div>';
    }).join('');
    return '<section class="syr-card"><div class="syr-hd"><b>超过多少玩家</b><span>回顾页百分位</span></div>' + body + '</section>';
  }

  function platformBlock(report) {
    const rows = report.platforms.filter((p) => p.pct > 0 || p.sessions > 0 || p.games > 0);
    if (!rows.length) return '';
    const body = rows.map((p) => {
      const w = Math.max(0, Math.min(100, p.pct)).toFixed(1) + '%';
      return '<div class="syr-plat-row"><span class="pn">' + esc(p.label) + '</span>'
        + '<span class="pg">' + Report.formatInt(p.games) + '</span>'
        + '<span class="ps">' + Report.formatInt(p.sessions) + '</span>'
        + '<span class="pb"><i data-bar="' + w + '"></i></span>'
        + '<span class="pp">' + Report.formatPct(p.pct) + '</span></div>';
    }).join('');
    return '<section class="syr-card"><div class="syr-hd"><b>游玩设备</b><span>时长占比</span></div>'
      + '<div class="syr-plat"><div class="syr-plat-row hd"><span class="pn">平台</span><span class="pg">游戏</span><span class="ps">会话</span><span class="pb"></span><span class="pp">占比</span></div>'
      + body + '</div>'
      + '<p class="syr-note">Windows、Linux、macOS 按游玩时长划分。手柄、Steam Deck、VR 和 Steam Machine 另外统计，可与系统同时发生。</p></section>';
  }

  function bucketBlock(report) {
    const b = report.buckets;
    const sum = b.released + b.recent + b.classic;
    if (!sum) return '';
    const p1 = b.released / sum * 100;
    const p2 = b.recent / sum * 100;
    const p3 = 100 - p1 - p2;
    const n1 = p1.toFixed(1);
    const n2 = (p1 + p2).toFixed(1);
    const c1 = '#5b89d6';
    const c2 = '#9b72cb';
    const c3 = '#6e6e7a';
    const segs = [
      { p: p1, label: '本年新作' },
      { p: p2, label: '近 ' + report.cutoffYears + ' 年' },
      { p: p3, label: '更早经典' },
    ];
    const main = segs.reduce((a, b) => (b.p > a.p ? b : a), segs[0]);
    return '<section class="syr-card"><div class="syr-hd"><b>游戏发行年代</b><span>按玩过数量</span></div>'
      + '<div class="syr-donut-wrap"><div class="syr-donut" style="background:conic-gradient(' + c1 + ' 0 ' + n1 + '%,' + c2 + ' ' + n1 + '% ' + n2 + '%,' + c3 + ' ' + n2 + '% 100%)">'
      + '<span><b>' + main.p.toFixed(0) + '%</b><small>' + esc(main.label) + '</small></span></div>'
      + '<div class="syr-donut-legend">'
      + '<div class="syr-donut-row"><i style="background:' + c1 + '"></i>本年发售 <b>' + Report.formatInt(b.released) + ' 款 <small>' + n1 + '%</small></b></div>'
      + '<div class="syr-donut-row"><i style="background:' + c2 + '"></i>近 ' + report.cutoffYears + ' 年 <b>' + Report.formatInt(b.recent) + ' 款 <small>' + p2.toFixed(1) + '%</small></b></div>'
      + '<div class="syr-donut-row"><i style="background:' + c3 + '"></i>更早 <b>' + Report.formatInt(b.classic) + ' 款 <small>' + p3.toFixed(1) + '%</small></b></div>'
      + '</div></div><p class="syr-note">不含试用版与游戏测试。</p></section>';
  }

  function chipBlock(report) {
    const n = report.numbers;
    const items = [
      ['截图', n.screenshots],
      ['评测', n.reviews],
      ['徽章', n.badges],
      ['新好友', n.friends],
      ['工坊订阅', n.workshopSubs],
      ['工坊投稿', n.workshopItems],
      ['礼物', n.gifts],
      ['互动', n.reactions],
      ['论坛', n.forumPosts],
      ['指南', n.guides],
      ['指南订阅', n.guideSubs],
      ['工坊关注', n.workshopSubscribers],
    ].filter((item) => item[1] > 0);
    if (!items.length) return '';
    return '<section class="syr-card"><div class="syr-hd"><b>社区动态</b><span>这一年还留下</span></div><div class="syr-metrics">'
      + items.map((item) => '<div class="syr-metric"><b>' + Report.formatInt(item[1]) + '</b><span>' + esc(item[0]) + '</span></div>').join('')
      + '</div></section>';
  }

  // ===== 游玩标签雷达（玩出真我）+ 标签名异步获取 =====
  const TAG_CACHE_PREFIX = 'syr-tag-names-v2-';
  function readTagNames(lang) {
    try {
      const raw = sessionStorage.getItem(TAG_CACHE_PREFIX + (lang || 'english'));
      if (!raw) return {};
      const obj = JSON.parse(raw);
      if (!obj || !obj.map || Date.now() - (Number(obj.at) || 0) > 7 * 24 * 3600 * 1000) return {};
      return obj.map;
    } catch (e) {
      return {};
    }
  }
  function saveTagNames(lang, map) {
    try {
      sessionStorage.setItem(TAG_CACHE_PREFIX + (lang || 'english'), JSON.stringify({ at: Date.now(), map }));
    } catch (e) { /* 存储禁用不影响展示 */ }
  }
  async function loadTagNames(lang) {
    const code = lang || 'english';
    try {
      let res = await fetch('/tagdata/populartags/' + encodeURIComponent(code), { credentials: 'include' });
      let list = res.ok ? await res.json() : null;
      if ((!Array.isArray(list) || !list.length) && code !== 'english') {
        res = await fetch('/tagdata/populartags/english', { credentials: 'include' });
        list = res.ok ? await res.json() : null;
      }
      if (!Array.isArray(list)) return {};
      const map = {};
      list.forEach((t) => { if (t && t.tagid && t.name) map[String(t.tagid)] = String(t.name); });
      if (Object.keys(map).length) saveTagNames(lang, map);
      return map;
    } catch (e) {
      return {};
    }
  }
  function tagShort(name) {
    const text = String(name || '');
    return text.length > 6 ? text.slice(0, 5) + '…' : text;
  }
  function radarSvg(tags, tagNames) {
    const n = tags.length;
    if (n < 3) return '';
    const cx = 120;
    const cy = 100;
    const R = 64;
    const fmt = (v) => (Math.round(v * 10) / 10).toString();
    const angle = (i) => -Math.PI / 2 + i * 2 * Math.PI / n;
    const pt = (i, r) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];
    let grid = '';
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      const pts = tags.map((_, i) => pt(i, R * f).map(fmt).join(',')).join(' ');
      grid += '<polygon points="' + pts + '" fill="none" stroke="rgba(255,255,255,.085)" stroke-width="1"/>';
    });
    let axes = '';
    tags.forEach((_, i) => {
      const p = pt(i, R);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + fmt(p[0]) + '" y2="' + fmt(p[1]) + '" stroke="rgba(255,255,255,.09)" stroke-width="1"/>';
    });
    const dataPts = tags.map((t, i) => pt(i, Math.max(0.08, Math.min(1, t.ratio)) * R).map(fmt).join(',')).join(' ');
    const dots = tags.map((t, i) => {
      const p = pt(i, Math.max(0.08, Math.min(1, t.ratio)) * R);
      return '<circle cx="' + fmt(p[0]) + '" cy="' + fmt(p[1]) + '" r="3" fill="#9b72cb" stroke="#fff" stroke-width="1"/>';
    }).join('');
    let labels = '';
    tags.forEach((t, i) => {
      const p = pt(i, R + 20);
      const dx = p[0] - cx;
      const anchor = Math.abs(dx) < 8 ? 'middle' : dx > 0 ? 'start' : 'end';
      const name = tagNames && tagNames[String(t.id)] ? tagNames[String(t.id)] : ('标签 ' + t.id);
      labels += '<text class="syr-radar-lbl" x="' + fmt(p[0]) + '" y="' + fmt(p[1] + 3) + '" text-anchor="' + anchor + '" data-tagid="' + t.id + '">'
        + esc(tagShort(name)) + '</text>';
    });
    return '<svg class="syr-radar" viewBox="0 0 240 204" role="img" aria-label="游玩标签雷达">'
      + grid + axes
      + '<polygon points="' + dataPts + '" fill="rgba(155,114,203,.24)" stroke="#b6a8f4" stroke-width="1.8" stroke-linejoin="round"/>'
      + dots + labels + '</svg>';
  }
  function tagBlock(report, tagNames) {
    const tags = report.tags || [];
    if (tags.length < 3) return '';
    return '<section class="syr-card"><div class="syr-hd"><b>玩出真我</b><span>游玩标签权重</span></div>'
      + radarSvg(tags, tagNames)
      + '<p class="syr-note">来自 Steam 回顾的游玩标签权重，越靠外越偏爱。</p></section>';
  }
  function hydrateTagNames(root, lang, report) {
    const tags = (report && report.tags) || [];
    if (!tags.length) return;
    const apply = (map) => {
      if (!map) return;
      root.querySelectorAll('.syr-radar [data-tagid]').forEach((el) => {
        const name = map[String(el.getAttribute('data-tagid'))];
        if (name) el.textContent = tagShort(name);
      });
    };
    const cached = readTagNames(lang);
    if (tags.every((t) => cached[String(t.id)])) {
      apply(cached);
      return;
    }
    loadTagNames(lang).then(apply);
  }

  function paintStory(report, nameOf) {
    const host = document.getElementById('syr-story');
    if (!host) return;
    host.textContent = '';
    Report.narrative(report, nameOf).forEach((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      host.appendChild(p);
    });
    document.querySelectorAll('.syr-fill[data-appid]').forEach((node) => {
      const name = nameOf(node.getAttribute('data-appid'));
      if (name) node.textContent = name;
    });
  }

  function capsuleUrl(appid) {
    return 'https://cdn.akamai.steamstatic.com/steam/apps/' + appid + '/capsule_231x87.jpg';
  }

  function artScore(src) {
    if (/capsule_231x87/.test(src)) return 100;
    if (/capsule_/.test(src)) return 80;
    if (/header/.test(src)) return 70;
    if (/library_600x900|library_capsule/.test(src)) return 60;
    if (/library_hero/.test(src)) return 50;
    if (/community_assets/.test(src)) return 30;
    if (/page_bg/.test(src)) return 5;
    return 20;
  }

  function considerArt(map, src) {
    const hit = String(src || '').match(/\/apps\/(\d+)\//);
    if (!hit) return;
    const id = hit[1];
    if (!map[id] || artScore(src) > artScore(map[id])) map[id] = src;
  }

  function harvestArt() {
    const map = {};
    document.querySelectorAll('img').forEach((img) => {
      if (img.closest && img.closest('#syr-root')) return;
      considerArt(map, img.currentSrc || img.src);
    });
    document.querySelectorAll('[style*="/apps/"]').forEach((el) => {
      const hit = String(el.getAttribute('style') || '').match(/url\(["']?([^"')]+)/);
      if (hit) considerArt(map, hit[1]);
    });
    return map;
  }

  function harvestNames() {
    const map = {};
    document.querySelectorAll('a[href*="/app/"]').forEach((a) => {
      const hit = String(a.getAttribute('href') || '').match(/\/app\/(\d+)\/([^/?#]+)/);
      if (!hit || map[hit[1]]) return;
      try {
        const name = decodeURIComponent(hit[2]).replace(/_/g, ' ').trim();
        if (name) map[hit[1]] = name;
      } catch (e) { /* 坏链接跳过 */ }
    });
    return map;
  }

  function collectIds(report) {
    const ids = [];
    report.games.slice(0, 10).forEach((g) => ids.push(g.appid));
    report.months.forEach((m) => { if (m.topAppid) ids.push(m.topAppid); });
    return ids.filter((id, i) => id && ids.indexOf(id) === i);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function fetchName(appid, lang) {
    const url = '/api/appdetails?appids=' + appid + '&l=' + encodeURIComponent(lang) + '&filters=basic';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch(url, { credentials: 'include' });
        if (res.status === 429) { await sleep(700); continue; }
        const json = await res.json();
        const row = json && json[String(appid)];
        if (row && row.success && row.data && row.data.name) return String(row.data.name);
        return '';
      } catch (e) {
        await sleep(400);
      }
    }
    return '';
  }

  async function fillNames(ids, names, lang, onUpdate) {
    const missing = ids.filter((id) => !names[String(id)]);
    if (!missing.length) return;
    let cursor = 0;
    async function run() {
      while (cursor < missing.length) {
        const id = missing[cursor];
        cursor += 1;
        const name = await fetchName(id, lang);
        if (!name) continue;
        names[String(id)] = name;
        onUpdate();
      }
    }
    const workers = [];
    const n = Math.min(4, missing.length);
    for (let i = 0; i < n; i += 1) workers.push(run());
    await Promise.all(workers);
  }

  function injectStyle() {
    if (document.getElementById('syr-style')) return;
    const style = document.createElement('style');
    style.id = 'syr-style';
    style.textContent = CSS;
    document.documentElement.appendChild(style);
  }

  let prevOverflow = '';
  function setOpen(root, fab, open) {
    root.classList.toggle('syr-open', open);
    fab.hidden = open;
    if (open) {
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      memory('syr-dash', '1');
    } else {
      document.body.style.overflow = prevOverflow;
      memory('syr-dash', '0');
    }
  }

  function animate(root) {
    const bars = root.querySelectorAll('[data-h],[data-bar]');
    const apply = () => {
      bars.forEach((node) => {
        if (node.hasAttribute('data-h')) node.style.height = node.getAttribute('data-h');
        if (node.hasAttribute('data-bar')) node.style.width = node.getAttribute('data-bar');
      });
      root.querySelectorAll('[data-count]').forEach(countUp);
    };
    if (REDUCED) apply();
    else requestAnimationFrame(apply);
  }

  function countUp(node) {
    const target = Number(node.getAttribute('data-count'));
    const dec = Number(node.getAttribute('data-dec') || 0);
    const finalText = node.getAttribute('data-text') || '';
    if (REDUCED || !(target > 0)) {
      node.textContent = finalText;
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 900);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = target * eased;
      node.textContent = dec ? value.toFixed(dec) : Math.round(value).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
      else node.textContent = finalText;
    };
    requestAnimationFrame(step);
  }

  // ===== 账户页 DOM 解析（弹窗抓取与账户页缓存共用同一套口径） =====
  function isLoginPage(doc) {
    try {
      if (/\/login\/?/.test(doc.location.pathname || '')) return true;
      if (doc.querySelector('#login_form, input[name="username"]')) return true;
      return false;
    } catch (e) {
      return true;
    }
  }

  function readRows(doc) {
    const tb = doc.querySelector('table.wallet_history_table tbody');
    if (!tb) return [];
    return Array.prototype.slice.call(tb.querySelectorAll('tr.wallet_table_row'))
      .filter((r) => r.id !== 'more_history' && !r.querySelector('th') && r.cells.length >= 4);
  }

  function cellText(row, sel) {
    const el = row.querySelector(sel);
    return el ? String(el.textContent == null ? '' : el.textContent).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : '';
  }

  function itemName(row) {
    const td = row.querySelector('td.wht_items');
    if (!td) return '';
    const first = td.querySelector('div');
    return String((first || td).textContent == null ? '' : (first || td).textContent)
      .replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  }

  function detectPrimaryCurrency(rows) {
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const hit = Report.spendCurrency([
        cellText(row, 'td.wht_total'),
        cellText(row, 'td.wht_price'),
        cellText(row, 'td.wht_wallet_change'),
        cellText(row, 'td.wht_wallet_balance'),
      ]);
      if (hit) return hit;
    }
    return 'CNY';
  }

  function parseRow(row, fallbackCurrency) {
    const type = cellText(row, 'td.wht_type');
    const items = cellText(row, 'td.wht_items');
    const change = cellText(row, 'td.wht_wallet_change');
    const category = Report.spendCategory(type, items, change);
    if (category === 'other') return null;
    const date = Report.parseSpendDate(cellText(row, '.wht_date'));
    if (!date) return null;
    const total = cellText(row, 'td.wht_total');
    const price = cellText(row, 'td.wht_price');
    const balance = cellText(row, 'td.wht_wallet_balance');
    const currency = Report.spendCurrency([total, price, change, balance]) || fallbackCurrency || 'CNY';
    const cur = Report.spendCurrencyMeta(currency);
    let amount = category === 'ingame' ? Report.parseSpendNumber(change, cur.dc) : 0;
    if (!(amount > 0)) amount = Report.parseSpendNumber(total, cur.dc);
    if (!(amount > 0)) return null;
    return {
      year: date.year, month: date.month, day: date.day,
      category: category, amount: amount, currency: currency, item: itemName(row),
    };
  }

  function isLicenseRow(row) {
    if (!row || row.querySelector('th')) return false;
    const dc = row.querySelector('td.license_date_col');
    if (!dc) return false;
    const text = String(dc.textContent || '').replace(/\u00a0/g, ' ').trim();
    if (!text || !/\d/.test(text)) return false;
    return !!row.querySelector('td.license_acquisition_col');
  }

  function licenseName(row) {
    const cell = row.querySelector('td:not(.license_date_col):not(.license_acquisition_col):not(.steamdb_license_id_col)');
    if (!cell) return '';
    let text = '';
    try {
      const clone = cell.cloneNode(true);
      Array.prototype.slice.call(clone.querySelectorAll('.free_license_remove_link, a')).forEach((a) => {
        const label = String(a.textContent || '').trim();
        if (/^(移除|Remove|删除|Delete|卸载|Uninstall)$/i.test(label)) a.remove();
      });
      text = clone.textContent || '';
    } catch (e) {
      text = cell.textContent || '';
    }
    text = String(text).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    text = text.replace(/^\s*(移除|Remove|删除|Delete|卸载|Uninstall)\s+/i, '');
    return text.slice(0, 160);
  }

  function parseLicenseRow(row) {
    const date = Report.parseSpendDate(cellText(row, 'td.license_date_col'));
    if (!date) return null;
    const method = cellText(row, 'td.license_acquisition_col');
    const category = Report.licenseCategory(method);
    if (!category) return null;
    const name = licenseName(row);
    if (!name) return null;
    return {
      year: date.year, month: date.month, day: date.day,
      name: name, method: method, category: category,
      key: date.year + '-' + date.month + '-' + date.day + '|' + name + '|' + method,
    };
  }

  function ingestLicenseRows(rows, records, seen) {
    const local = {};
    const pageRecords = [];
    let added = 0;
    rows.forEach((row) => {
      const rec = parseLicenseRow(row);
      if (!rec) return;
      pageRecords.push(rec);
      const seenBefore = seen[rec.key] || 0;
      const seenNow = (local[rec.key] || 0) + 1;
      local[rec.key] = seenNow;
      if (seenNow <= seenBefore) return;
      seen[rec.key] = seenNow;
      records.push(rec);
      added += 1;
    });
    return { added: added, pageRecords: pageRecords };
  }

  function readLicenseRows(doc) {
    const tb = doc.querySelector('table.account_table tbody');
    if (!tb) return null;
    return Array.prototype.slice.call(tb.rows).filter(isLicenseRow);
  }

  // ===== 账户页缓存桥接：同源 IndexedDB（store.steampowered.com 下所有脚本/标签页共享） =====
  const BRIDGE_DB_NAME = 'syr_bridge_v1';
  const BRIDGE_DB_VERSION = 1;
  const BRIDGE_STORE = 'snapshots';
  const BRIDGE_SCHEMA = 'steam-replay-bridge@1';
  const BRIDGE_CAPTURE_MAX_MS = 10 * 60 * 1000;

  function bridgeKey(kind, steamid) {
    return kind + ':' + (steamid || 'anon');
  }

  function accountPageKind() {
    const path = location.pathname || '';
    if (/^\/account\/history(\/|$)/.test(path)) return 'spend';
    if (/^\/account\/licenses(\/|$)/.test(path)) return 'license';
    return '';
  }

  function detectAccountSteamId() {
    try {
      const w = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      if (w && /^\d{17}$/.test(String(w.g_steamID || ''))) return String(w.g_steamID);
    } catch (e) { /* ignore */ }
    try {
      if (window && /^\d{17}$/.test(String(window.g_steamID || ''))) return String(window.g_steamID);
    } catch (e) { /* ignore */ }
    try {
      const el = document.getElementById('application_config');
      if (el) {
        const raw = el.getAttribute('data-userinfo') || '';
        if (raw) {
          const obj = parseJson(raw);
          if (obj && /^\d{17}$/.test(String(obj.steamid || ''))) return String(obj.steamid);
        }
      }
    } catch (e) { /* ignore */ }
    try {
      const html = document.documentElement.innerHTML || '';
      const res = [/g_steamID\s*=\s*["'](\d{17})["']/, /"steamid"\s*:\s*"(\d{17})"/, /steamid["']?\s*[:=]\s*["'](\d{17})["']/];
      for (let i = 0; i < res.length; i += 1) {
        const m = html.match(res[i]);
        if (m) return m[1];
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  function openBridgeDb() {
    return new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined' || !indexedDB) { resolve(null); return; }
        const req = indexedDB.open(BRIDGE_DB_NAME, BRIDGE_DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(BRIDGE_STORE)) db.createObjectStore(BRIDGE_STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  function bridgePut(snapshot) {
    return new Promise((resolve) => {
      if (!snapshot || !snapshot.kind) { resolve(false); return; }
      openBridgeDb().then((db) => {
        if (!db) { resolve(false); return; }
        try {
          const tx = db.transaction(BRIDGE_STORE, 'readwrite');
          tx.objectStore(BRIDGE_STORE).put(snapshot);
          tx.oncomplete = () => { try { db.close(); } catch (e) { /* ignore */ } resolve(true); };
          tx.onerror = () => { try { db.close(); } catch (e) { /* ignore */ } resolve(false); };
          tx.onabort = () => { try { db.close(); } catch (e) { /* ignore */ } resolve(false); };
        } catch (e) { try { db.close(); } catch (e2) { /* ignore */ } resolve(false); }
      });
    });
  }

  function validateBridgeSnapshot(snap, kind) {
    return !!(snap && snap.schema === BRIDGE_SCHEMA && snap.kind === kind && Array.isArray(snap.records));
  }

  function bridgeGet(kind, steamid) {
    return openBridgeDb().then((db) => new Promise((resolve) => {
      if (!db) { resolve(null); return; }
      let done = false;
      const finish = (val) => { if (done) return; done = true; try { db.close(); } catch (e) { /* ignore */ } resolve(val); };
      const timer = setTimeout(() => finish(null), 3000);
      try {
        const tx = db.transaction(BRIDGE_STORE, 'readonly');
        const req = tx.objectStore(BRIDGE_STORE).get(bridgeKey(kind, steamid ? String(steamid) : ''));
        req.onsuccess = () => {
          clearTimeout(timer);
          const snap = req.result;
          finish(validateBridgeSnapshot(snap, kind) ? snap : null);
        };
        req.onerror = () => { clearTimeout(timer); finish(null); };
      } catch (e) { clearTimeout(timer); finish(null); }
    }));
  }

  async function readBridgeCache(kind, steamid) {
    const snap = await bridgeGet(kind, steamid);
    if (!snap) return null;
    const records = kind === 'spend'
      ? Report.normalizeBridgeSpendRecords(snap.records)
      : Report.normalizeBridgeLicenseRecords(snap.records);
    if (!records.length) return null;
    return {
      ts: num(snap.ts) || 0,
      loaded: num(snap.loaded) || records.length,
      complete: snap.complete !== false,
      records: records,
      source: String(snap.source || ''),
    };
  }

  // ===== 年度消费视图控制器：打开消费历史页 → 抓取 → 按年汇总 → 同步渲染 =====
  function createSpendController(root, report, lang) {
    const HISTORY_URL = 'https://store.steampowered.com/account/history/?l=' + encodeURIComponent(lang || 'schinese');
    const LICENSE_URL = 'https://store.steampowered.com/account/licenses/?l=' + encodeURIComponent(lang || 'schinese');
    const CACHE_KEY = 'syr-spend-v2-' + (report.steamid || 'anon');
    const LICENSE_CACHE_PREFIX = 'syr-license-v2-' + (report.steamid || 'anon') + '-';
    const AWARDS_CACHE_PREFIX = 'syr-awards-v1-' + (lang || 'schinese') + '-';
    const AWARDS_FIRST_YEAR = 2016;
    const nav = root.querySelector('#syr-years');
    const reviewYearsHtml = nav ? nav.innerHTML : '';
    const titleEl = root.querySelector('#syr-title');
    const subtitleEl = root.querySelector('#syr-subtitle');
    const reviewEl = root.querySelector('#syr-review-body');
    const bodyEl = root.querySelector('#syr-spend-body');
    const licenseBodyEl = root.querySelector('#syr-license-body');
    const awardsBodyEl = root.querySelector('#syr-awards-body');
    const tipEl = root.querySelector('#syr-corner-tip');
    const view = {
      mode: 'review',
      spendYear: String(report.year),
      spend: null,
      records: [],
      currencies: [],
      spendCurrency: '',
      status: 'idle',
      message: '',
      loaded: 0,
      at: 0,
      source: null,
      fromBridge: false,
      cancelled: false,
      license: {
        year: String(report.year),
        targetYear: Number(report.year) || 0,
        stats: null,
        records: [],
        status: 'idle',
        message: '',
        loaded: 0,
        at: 0,
        cancelled: false,
        source: null,
        fromBridge: false,
      },
      awards: {
        year: String(Math.max(2016, Math.min(Number(report.year) || new Date().getUTCFullYear(), new Date().getUTCFullYear()))),
        byYear: {},
        all: null,
        latest: 0,
        pending: {},
        status: 'idle',
        message: '',
        at: 0,
      },
    };
    // 大奖得主名称回填（legacy/classic 页只有 URL slug 名，走 appdetails 补全）。
    const awardsNames = {};
    let syncing = false;
    let licenseSyncing = false;
    let navMode = 'review';
    let navSig = '';
    const yearbar = root.querySelector('#syr-yearbar');
    const yearLeft = root.querySelector('[data-year-scroll="-1"]');
    const yearRight = root.querySelector('[data-year-scroll="1"]');
    let yearScrollFrame = 0;

    function updateYearArrows() {
      if (!nav || !yearLeft || !yearRight) return;
      const max = nav.scrollWidth - nav.clientWidth;
      const over = max > 2;
      yearLeft.hidden = !over;
      yearRight.hidden = !over;
      if (!over) return;
      yearLeft.disabled = nav.scrollLeft <= 1;
      yearRight.disabled = nav.scrollLeft >= max - 1;
    }

    // 当前年份已完整可见时不再滚动：切换币种 / 重建年份栏时按钮不会无谓位移。
    function scrollActiveYear() {
      if (!nav) return;
      const active = nav.querySelector('.on');
      if (!active) return;
      const navRect = nav.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      if (activeRect.left >= navRect.left - 1 && activeRect.right <= navRect.right + 1) return;
      const delta = activeRect.left - navRect.left - (navRect.width - activeRect.width) / 2;
      if (Math.abs(delta) > 1) nav.scrollLeft += delta;
    }

    function scheduleYearScroll() {
      if (!yearbar) return;
      requestAnimationFrame(() => {
        scrollActiveYear();
        updateYearArrows();
      });
    }

    function scrollYears(dir) {
      if (!nav) return;
      const step = Math.max(180, Math.round(nav.clientWidth * 0.7));
      nav.scrollBy({ left: dir * step, behavior: REDUCED ? 'auto' : 'smooth' });
    }

    function bindYearScroll() {
      if (!nav || !yearbar) return;
      nav.addEventListener('scroll', () => {
        if (yearScrollFrame) return;
        yearScrollFrame = requestAnimationFrame(() => {
          yearScrollFrame = 0;
          updateYearArrows();
        });
      }, { passive: true });
      // 年份条溢出时，鼠标纵向滚轮也可以横向浏览。
      nav.addEventListener('wheel', (e) => {
        if (nav.scrollWidth <= nav.clientWidth) return;
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        nav.scrollLeft += e.deltaY;
        e.preventDefault();
      }, { passive: false });
      if (yearLeft) yearLeft.addEventListener('click', () => scrollYears(-1));
      if (yearRight) yearRight.addEventListener('click', () => scrollYears(1));
      window.addEventListener('resize', updateYearArrows);
      // 浮窗从隐藏变为显示时尺寸会从 0 变成实际宽度，需要重新判断箭头可见性。
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => {
          updateYearArrows();
          scrollActiveYear();
        });
        ro.observe(yearbar);
      }
      updateYearArrows();
    }

    function timeText(ts) {
      const d = new Date(ts);
      return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
    }

    function pickSpendYear(spend) {
      if (!spend || !spend.yearList.length) return String(report.year);
      if (spend.yearList.indexOf(report.year) >= 0) return String(report.year);
      return String(spend.yearList[spend.yearList.length - 1]);
    }

    // 跨区账号会同时有 CNY / INR 等记录：按币种拆分，默认跟随当前回顾年份。
    function updateSpendState(preferredYear) {
      view.currencies = Report.spendCurrencyStats(view.records);
      if (!view.currencies.length) {
        view.spend = Report.aggregateSpend([], view.spendCurrency || 'CNY');
        return;
      }
      const hasSelected = view.currencies.some((c) => c.id === view.spendCurrency);
      if (!view.spendCurrency || (!hasSelected && view.status !== 'loading')) {
        view.spendCurrency = Report.pickSpendCurrency(view.records, preferredYear || report.year);
      }
      view.spend = Report.aggregateSpend(view.records, view.spendCurrency);
      if (view.spendYear !== 'all' && !Report.spendYearRow(view.spend, view.spendYear)) {
        view.spendYear = pickSpendYear(view.spend);
      }
    }

    function readCache() {
      try {
        const raw = sessionStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !Array.isArray(obj.records) || !obj.records.length) return null;
        if (Date.now() - (Number(obj.ts) || 0) > 12 * 3600 * 1000) return null;
        return obj;
      } catch (e) {
        return null;
      }
    }

    function writeCache() {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({
          ts: Date.now(), loaded: view.loaded, records: view.records, currency: view.spendCurrency,
        }));
      } catch (e) { /* 缓存失败不影响展示 */ }
    }

    function spendSubtitle() {
      return '数据来自 Steam 消费历史页';
    }

    function renderNav() {
      if (!nav) return;
      if (view.mode === 'review') {
        if (navMode !== 'review') {
          nav.innerHTML = reviewYearsHtml;
          navMode = 'review';
          navSig = '';
          scheduleYearScroll();
        }
        return;
      }
      if (view.mode === 'awards') {
        const cur = awardsCurrentYear();
        const latest = view.awards.latest || cur - 1;
        const years = [];
        for (let y = AWARDS_FIRST_YEAR; y <= cur; y += 1) years.push(y);
        const sel = String(view.awards.year);
        const sig = 'awards|' + years.join(',') + '|' + sel + '|' + latest + '|' + Object.keys(view.awards.pending).sort().join(',');
        if (sig === navSig) return;
        navSig = sig;
        navMode = 'awards';
        let html = '<a href="#" data-awards-year="all" class="' + (sel === 'all' ? 'on' : '') + '">全部</a>';
        html += years.map((y) => {
          const d = view.awards.byYear[y];
          if (y > latest && !(d && d.announced)) {
            return '<i class="off" title="投票进行中，尚未揭晓" aria-disabled="true">' + y + '</i>';
          }
          return '<a href="#" data-awards-year="' + y + '" class="' + (sel === String(y) ? 'on' : '') + '">' + y + '</a>';
        }).join('');
        nav.innerHTML = html;
        scheduleYearScroll();
        return;
      }
      const spendMode = view.mode === 'spend';
      let years = [];
      if (spendMode) {
        years = view.spend ? view.spend.yearList.slice() : [];
      } else {
        years = view.license.stats ? view.license.stats.yearList.slice() : [];
      }
      if (!years.length && report.year) years.push(report.year);
      const sel = spendMode ? String(view.spendYear) : String(view.license.year);
      const attr = spendMode ? 'data-spend-year' : 'data-license-year';
      const sig = view.mode + '|' + years.join(',') + '|' + sel;
      if (sig === navSig) return;
      navSig = sig;
      navMode = view.mode;
      let html = '<a href="#" ' + attr + '="all" class="' + (sel === 'all' ? 'on' : '') + '">全部</a>';
      html += years.map((y) => '<a href="#" ' + attr + '="' + y + '" class="' + (sel === String(y) ? 'on' : '') + '">' + y + '</a>').join('');
      nav.innerHTML = html;
      scheduleYearScroll();
    }

    function setTitle() {
      if (!titleEl) return;
      if (view.mode === 'review') {
        titleEl.textContent = report.year + ' 年度报告';
        if (subtitleEl) subtitleEl.textContent = report.persona || 'Steam 回顾';
        return;
      }
      if (view.mode === 'awards') {
        titleEl.textContent = String(view.awards.year) === 'all' ? '历届大奖总览' : view.awards.year + ' 年度大奖';
        if (subtitleEl) subtitleEl.textContent = '数据来自 Steam 大奖页';
        return;
      }
      if (view.mode === 'license') {
        titleEl.textContent = String(view.license.year) === 'all' ? '入库许可总览' : view.license.year + ' 年度入库';
        if (subtitleEl) subtitleEl.textContent = view.license.fromBridge ? '数据来自账户页缓存' : '数据来自 Steam 账号许可页';
        return;
      }
      titleEl.textContent = String(view.spendYear) === 'all' ? '年度消费总览' : view.spendYear + ' 年度消费';
      if (subtitleEl) subtitleEl.textContent = view.fromBridge ? '数据来自账户页缓存' : spendSubtitle();
    }

    function selectYear(year) {
      view.spendYear = String(year);
      setTitle();
      renderNav();
      render();
      const scrollEl = root.querySelector('.syr-scroll');
      if (scrollEl) scrollEl.scrollTop = 0;
    }

    function selectCurrency(id) {
      const next = String(id || '');
      if (!next || next === view.spendCurrency) return;
      view.spendCurrency = next;
      view.spend = Report.aggregateSpend(view.records, next);
      view.spendYear = pickSpendYear(view.spend);
      setTitle();
      renderNav();
      render();
      const scrollEl = root.querySelector('.syr-scroll');
      if (scrollEl) scrollEl.scrollTop = 0;
    }

    function selectLicenseYear(year) {
      view.license.year = String(year);
      setTitle();
      renderNav();
      render();
      const scrollEl = root.querySelector('.syr-scroll');
      if (scrollEl) scrollEl.scrollTop = 0;
    }

    function stop() {
      if (!syncing) return;
      view.cancelled = true;
      view.message = '正在停止…';
      render();
    }

    // ===== 年度入库：打开账号许可页窗口，按分页器逐页读取（与消费记录同步同思路） =====
    function licenseStop() {
      if (!licenseSyncing) return;
      view.license.cancelled = true;
      view.license.message = '正在停止…';
      render();
    }

    function focusLicenseSource() {
      if (view.license.source && !view.license.source.closed) {
        try { view.license.source.focus(); } catch (e) { /* 忽略 */ }
      }
    }

    // 按年抓取：目标年来自当前选择的年份；「全部年度」= 0 表示不提前停止。
    function licenseTargetYear() {
      if (String(view.license.year) === 'all') return 0;
      const selected = String(view.license.year);
      if (/^\d{4}$/.test(selected)) return Number(selected);
      return Number(report.year) || new Date().getUTCFullYear();
    }

    function licenseCacheKey(year) {
      return LICENSE_CACHE_PREFIX + (year > 0 ? String(year) : 'all');
    }

    function readLicenseCache() {
      try {
        const year = licenseTargetYear();
        const raw = sessionStorage.getItem(licenseCacheKey(year));
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !Array.isArray(obj.records) || !obj.records.length) return null;
        if (Number(obj.year) !== (year || 0)) return null;
        if (Date.now() - (Number(obj.ts) || 0) > 12 * 3600 * 1000) return null;
        return obj;
      } catch (e) {
        return null;
      }
    }

    function writeLicenseCache() {
      try {
        sessionStorage.setItem(licenseCacheKey(view.license.targetYear), JSON.stringify({
          ts: Date.now(), year: view.license.targetYear,
          loaded: view.license.loaded, records: view.license.records,
        }));
      } catch (e) { /* 缓存失败不影响展示 */ }
    }

    function licensePickYear(stats) {
      if (!stats || !stats.yearList.length) return String(report.year);
      if (stats.yearList.indexOf(Number(report.year)) >= 0) return String(report.year);
      return String(stats.yearList[stats.yearList.length - 1]);
    }

    function updateLicenseState() {
      view.license.stats = Report.aggregateLicenses(view.license.records);
      if (String(view.license.year) !== 'all' && !Report.licenseYearRow(view.license.stats, view.license.year)) {
        view.license.year = licensePickYear(view.license.stats);
      }
    }

    function applyLicenseCache(records, loaded, ts, complete, fromBridge) {
      view.license.records = records;
      view.license.loaded = Number(loaded) || records.length;
      view.license.status = complete === false ? 'partial' : 'ready';
      view.license.message = complete === false
        ? '账户页缓存尚未加载完整（已读取 ' + Report.formatInt(records.length) + ' 条），可重新打开许可页等待加载完成'
        : '';
      view.license.at = Number(ts) || 0;
      view.license.targetYear = 0;
      view.license.fromBridge = !!fromBridge;
      updateLicenseState();
      setTitle();
      renderNav();
      render();
    }

    async function licenseRefresh(force) {
      if (licenseSyncing) return;
      if (!force) {
        const local = readLicenseCache();
        const bridge = await readBridgeCache('license', report.steamid);
        if (bridge && (!local || num(bridge.ts) >= num(local.ts))) {
          applyLicenseCache(bridge.records, bridge.loaded, bridge.ts, bridge.complete, true);
          return;
        }
        if (local) {
          view.license.records = local.records;
          view.license.loaded = Number(local.loaded) || local.records.length;
          view.license.status = 'ready';
          view.license.message = '';
          view.license.at = Number(local.ts) || 0;
          view.license.targetYear = Number(local.year) || licenseTargetYear();
          view.license.fromBridge = false;
          updateLicenseState();
          setTitle();
          renderNav();
          render();
          return;
        }
      }
      if (IN_STEAM_CLIENT) {
        if (force) {
          const bridge = await readBridgeCache('license', report.steamid);
          if (bridge) {
            applyLicenseCache(bridge.records, bridge.loaded, bridge.ts, bridge.complete, true);
            return;
          }
        }
        view.license.status = view.license.records.length ? 'partial' : 'error';
        view.license.message = view.license.records.length
          ? '当前显示的是账户页缓存；如需更新，请在客户端内打开账号许可页等待加载完成'
          : '未找到入库缓存。请在当前 Steam 客户端内置浏览器打开账号许可页，等待许可加载完成后返回本页。';
        view.license.source = null;
        setTitle();
        renderNav();
        render();
        return;
      }
      licenseStart();
    }

    function licenseStart() {
      if (licenseSyncing) return;
      if (IN_STEAM_CLIENT) {
        view.license.status = view.license.records.length ? 'partial' : 'error';
        view.license.message = 'Steam 客户端无法打开账户页弹窗，请先在客户端内打开账号许可页缓存数据。';
        setTitle();
        renderNav();
        render();
        return;
      }
      const targetYear = licenseTargetYear();
      view.license.targetYear = targetYear;
      view.license.fromBridge = false;
      // 必须在点击事件里同步打开窗口：后续 Steam 分页要靠真实页面导航，直接 fetch 续页令牌会被拒。
      let win = null;
      try { win = window.open(LICENSE_URL, 'syr-license-source'); } catch (e) { win = null; }
      if (!win) {
        view.license.source = null;
        view.license.status = view.license.records.length ? 'partial' : 'error';
        view.license.message = '浏览器拦截了弹窗，请允许本站弹窗后点「重新读取」再试。';
        setTitle();
        renderNav();
        render();
        return;
      }
      licenseSyncing = true;
      view.license.cancelled = false;
      view.license.source = win;
      view.license.status = 'loading';
      view.license.message = targetYear > 0
        ? '正在打开账号许可页，按 ' + targetYear + ' 年抓取，读到更早日期即停止…'
        : '正在打开账号许可页，读取全部年度…';
      view.license.at = 0;
      view.license.records = [];
      view.license.loaded = 0;
      updateLicenseState();
      setTitle();
      renderNav();
      render();
      try { win.blur(); window.focus(); } catch (e) { /* 忽略 */ }
      runLicenseWindow(win).then(() => {
        licenseSyncing = false;
        updateLicenseState();
        setTitle();
        renderNav();
        render();
        if (view.license.status === 'ready') {
          toast('入库许可已汇总：' + Report.formatInt(view.license.loaded) + ' 条');
        }
      }).catch((err) => {
        licenseSyncing = false;
        const hasData = view.license.records.length > 0;
        view.license.status = hasData ? 'partial' : 'error';
        view.license.message = (hasData ? '后续页读取失败：' : '读取许可失败：')
          + (err && err.message ? err.message : '未知错误');
        updateLicenseState();
        setTitle();
        renderNav();
        render();
      });
    }

    async function runLicenseWindow(win) {
      const started = Date.now();
      const MAX_MS = 5 * 60 * 1000;
      const MAX_PAGES = 400;
      const records = [];
      const seen = {};
      const targetYear = view.license.targetYear || 0;
      let clicks = 0;
      let complete = false;
      let yearStopped = false;
      let yearBoundary = 0;
      let yearFound = 0;
      let capped = false;
      let stalled = false;
      let showAllClicked = false;
      let lastGrowthAt = Date.now();
      let loginHint = false;
      let tableSeen = false;
      let clickedHref = '';
      let clickedAt = 0;
      let lastHref = '';
      let lastRowCount = -1;

      while (Date.now() - started < MAX_MS) {
        if (view.license.cancelled) break;
        if (win.closed) break;
        let doc = null;
        let href = '';
        try {
          doc = win.document;
          href = win.location.href || '';
        } catch (e) {
          doc = null;
        }
        if (!doc) {
          if (!loginHint) {
            loginHint = true;
            view.license.message = '请在弹出的窗口登录 Steam，登录后会自动继续…';
            render();
          }
          await sleep(600);
          continue;
        }
        if (doc.readyState === 'loading') { await sleep(300); continue; }
        if (isLoginPage(doc)) {
          if (!loginHint) {
            loginHint = true;
            view.license.message = '请在弹出的窗口登录 Steam，登录后会自动继续…';
            render();
          }
          await sleep(600);
          continue;
        }
        const rows = readLicenseRows(doc);
        if (!rows) {
          if (tableSeen) break; // 已读过分页后跳到没有表格的页面（限流/错误页），保留已读数据
          if (Date.now() - started > 20000) {
            throw new Error('许可页没有出现许可表格（可能页面结构变化）');
          }
          await sleep(400);
          continue;
        }
        tableSeen = true;
        const prevRowCount = lastRowCount;
        // 新版许可页用「显示全部」按钮分批向表格追加行；旧链接带 &amp; 且直接导航会被重置，
        // 不能再按 a.license_paginator_next 翻页，否则会一直停在第一页。
        const showAllBtn = doc.querySelector('button.pager-btn[data-action="showAll"]');
        const progressive = !!showAllBtn;
        if (progressive && !showAllClicked) {
          showAllClicked = true;
          try { showAllBtn.click(); } catch (e) { /* 忽略 */ }
          view.license.status = 'loading';
          view.license.message = '许可页为分批加载，已请求展开全部；正在按日期读取…';
          render();
        }
        if (href !== lastHref || rows.length !== lastRowCount) {
          const grewOnSamePage = href === lastHref && rows.length > lastRowCount;
          lastHref = href;
          lastRowCount = rows.length;
          if (grewOnSamePage) clickedHref = ''; // 追加式分页：URL 没变但行变多了，允许继续点下一页
          const result = ingestLicenseRows(rows, records, seen);
          if (result.added) {
            view.license.records = records.slice();
            view.license.loaded = records.length;
            updateLicenseState();
          }
          const gate = targetYear > 0
            ? Report.licensePageYearGate(result.pageRecords, targetYear) : null;
          if (gate && gate.max > 0) {
            yearFound = records.filter((r) => r.year === targetYear).length;
            view.license.message = (progressive ? '正在读取分批加载的许可' : '正在读取第 ' + (clicks + 1) + ' 页')
              + ' · 日期 ' + gate.max + ' → ' + gate.min
              + (targetYear > 0 ? ' · ' + targetYear + ' 年 ' + Report.formatInt(yearFound) + ' 条' : '');
            if (gate.done) {
              yearBoundary = gate.older || gate.min;
              yearStopped = true;
            }
          } else {
            view.license.message = '正在读取第 ' + (clicks + 1) + ' 页…';
          }
          view.license.status = 'loading';
          renderNav();
          render();
          if (yearStopped) break; // 目标年度已读全：不继续翻到更早年份
        }
        if (progressive) {
          // 等表格自己追加行；60 秒没有新行视为加载停住，保留已读数据。
          if (rows.length !== prevRowCount) lastGrowthAt = Date.now();
          else if (Date.now() - lastGrowthAt > 60000) { stalled = true; break; }
          await sleep(400);
          continue;
        }

        const next = doc.querySelector('a.license_paginator_next');
        // 旧版链接里的 &amp; 是 HTML 实体，直接交给 URL() 会变成 amp;offset 而永远停在第 1 页。
        const rawHref = next ? String(next.getAttribute('href') || '').replace(/&amp;/g, '&') : '';
        let nextHref = '';
        try {
          nextHref = rawHref ? new URL(rawHref, href || LICENSE_URL).href : '';
        } catch (e) {
          nextHref = '';
        }
        const samePage = !nextHref || nextHref.split('#')[0] === String(href).split('#')[0];
        if (samePage) {
          complete = true;
          break;
        }
        if (clickedHref === href) {
          // 已点过下一页，等浏览器完成导航；15 秒仍未跳转视为卡住。
          if (Date.now() - clickedAt > 15000) break;
          await sleep(400);
          continue;
        }
        if (clicks >= MAX_PAGES) { capped = true; break; }
        try {
          win.location.href = nextHref;
        } catch (e) {
          try { next.click(); } catch (e2) { break; }
        }
        clickedHref = href;
        clickedAt = Date.now();
        clicks += 1;
        await sleep(600);
      }

      const timedOut = Date.now() - started >= MAX_MS;
      if (view.license.cancelled) {
        view.license.status = records.length ? 'partial' : 'error';
        view.license.message = records.length ? '已停止读取，仅统计已读取的许可' : '已停止，且没有读取到许可';
      } else if (capped) {
        view.license.status = 'partial';
        view.license.message = '页数达到上限，仅统计已读取的许可';
      } else if (stalled) {
        view.license.status = records.length ? 'partial' : 'error';
        view.license.message = records.length ? '许可页停止追加新行，仅统计已读取的许可' : '许可页没有加载出许可';
      } else if (yearStopped) {
        view.license.status = 'ready';
        view.license.message = '已按 ' + targetYear + ' 年抓取（读到 ' + yearBoundary + ' 年日期即停止）：'
          + Report.formatInt(yearFound) + ' 条，更早年度未继续翻页';
        view.license.at = Date.now();
        writeLicenseCache();
      } else if (win.closed) {
        view.license.status = records.length ? 'partial' : 'error';
        view.license.message = records.length ? '许可页已关闭，仅统计已读取的许可' : '许可页已关闭，没有读取到许可';
      } else if (timedOut) {
        view.license.status = records.length ? 'partial' : 'error';
        view.license.message = records.length ? '读取超时，仅统计已读取的许可' : '读取超时，没有读取到许可';
      } else if (!records.length) {
        throw new Error('没有读取到许可记录');
      } else if (!complete) {
        view.license.status = 'partial';
        view.license.message = '分页没有继续，仅统计已读取的许可';
      } else {
        view.license.status = 'ready';
        view.license.message = '';
        view.license.at = Date.now();
        writeLicenseCache();
      }
      updateLicenseState();
    }

    // ===== 年度大奖：同源 fetch 公开大奖页（无需登录、不弹窗），三代页面结构由 Report.parseAwardsDoc 分流 =====
    function awardsCurrentYear() {
      return new Date().getUTCFullYear();
    }

    function awardsCacheKey(year) {
      return AWARDS_CACHE_PREFIX + year;
    }

    function readAwardsCache(year) {
      try {
        const raw = sessionStorage.getItem(awardsCacheKey(year));
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !obj.data || !obj.data.announced) return null;
        if (Number(obj.data.year) !== Number(year)) return null;
        // 已揭晓的获奖名单不会变，缓存一周；投票中的年份不缓存。
        if (Date.now() - (Number(obj.ts) || 0) > 7 * 24 * 3600 * 1000) return null;
        return obj.data;
      } catch (e) {
        return null;
      }
    }

    function writeAwardsCache(data) {
      if (!data || !data.announced) return;
      try {
        sessionStorage.setItem(awardsCacheKey(data.year), JSON.stringify({ ts: Date.now(), data: data }));
      } catch (e) { /* 缓存失败不影响展示 */ }
    }

    async function fetchAwardsYear(year) {
      const y = Number(year);
      if (view.awards.byYear[y]) return view.awards.byYear[y];
      const cached = readAwardsCache(y);
      if (cached) {
        view.awards.byYear[y] = cached;
        if (y > view.awards.latest) view.awards.latest = y;
        return cached;
      }
      const res = await fetch('/steamawards/' + y + '?l=' + encodeURIComponent(lang || 'schinese'), { credentials: 'include' });
      if (!res.ok) throw new Error('Steam 大奖页返回 ' + res.status);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const data = Report.parseAwardsDoc(doc, y);
      if (!data) throw new Error('没有识别出大奖页结构（页面可能改版）');
      view.awards.byYear[y] = data;
      if (data.announced) {
        writeAwardsCache(data);
        if (y > view.awards.latest) view.awards.latest = y;
      } else if (data.votingOpen) {
        view.awards.pending[y] = true;
      }
      return data;
    }

    // 最新一届：先探当年页，已揭晓则当年，否则退回上一年（投票中的年份 winner 为空）。
    async function awardsEnsureLatest() {
      if (view.awards.latest) return view.awards.latest;
      const cur = awardsCurrentYear();
      try {
        const data = await fetchAwardsYear(cur);
        if (data.announced) return cur;
      } catch (e) { /* 网络错误也退回上一年 */ }
      view.awards.latest = cur - 1;
      return view.awards.latest;
    }

    function hydrateAwardsNames(data) {
      if (!data || !data.announced || data.era === 'ssr') return; // SSR 页自带官方名，不用补
      const ids = [];
      data.categories.forEach((c) => {
        if (c.winner.appid > 0 && !awardsNames[String(c.winner.appid)]) ids.push(c.winner.appid);
      });
      if (!ids.length) return;
      fillNames(ids, awardsNames, lang, () => {
        if (view.mode === 'awards') render();
      });
    }

    async function awardsRefresh(force) {
      if (view.awards.status === 'loading') return;
      const st = view.awards;
      if (String(st.year) === 'all') { await awardsLoadAll(force); return; }
      st.status = 'loading';
      st.message = '正在读取 ' + st.year + ' 年 Steam 大奖…';
      render();
      try {
        let y = Number(st.year);
        if (force) {
          delete st.byYear[y];
          try { sessionStorage.removeItem(awardsCacheKey(y)); } catch (e) { /* 忽略 */ }
        }
        let data = st.byYear[y] || readAwardsCache(y);
        if (!data) data = await fetchAwardsYear(y);
        if (!data.announced) {
          const latest = await awardsEnsureLatest();
          if (y > latest) {
            st.year = String(latest);
            y = latest;
            data = await fetchAwardsYear(y);
          }
        }
        st.at = Date.now();
        st.status = data.announced ? 'ready' : 'error';
        st.message = data.announced ? ''
          : data.votingOpen ? y + ' 年大奖投票进行中，获奖名单尚未揭晓。'
          : '没有读取到 ' + y + ' 年的获奖名单。';
        hydrateAwardsNames(data);
      } catch (e) {
        st.status = 'error';
        st.message = '读取大奖页失败：' + (e && e.message ? e.message : '未知错误');
      }
      setTitle();
      renderNav();
      render();
    }

    async function awardsLoadAll(force) {
      const st = view.awards;
      if (st.status === 'loading') return;
      st.status = 'loading';
      st.message = '正在汇总历届 Steam 大奖…';
      render();
      try {
        const latest = await awardsEnsureLatest();
        const list = [];
        for (let y = AWARDS_FIRST_YEAR; y <= latest; y += 1) {
          if (force) {
            delete st.byYear[y];
            try { sessionStorage.removeItem(awardsCacheKey(y)); } catch (e) { /* 忽略 */ }
          }
          st.message = '正在读取 ' + y + ' 年大奖（' + (y - AWARDS_FIRST_YEAR + 1) + '/' + (latest - AWARDS_FIRST_YEAR + 1) + '）…';
          render();
          let data = st.byYear[y] || readAwardsCache(y);
          if (!data) data = await fetchAwardsYear(y);
          if (data.announced) list.push(data);
          await sleep(150);
        }
        st.all = list;
        st.at = Date.now();
        st.status = list.length ? 'ready' : 'error';
        st.message = list.length ? '' : '没有读取到历届获奖名单。';
      } catch (e) {
        st.status = 'error';
        st.message = '读取大奖页失败：' + (e && e.message ? e.message : '未知错误');
      }
      setTitle();
      renderNav();
      render();
    }

    function selectAwardsYear(year) {
      view.awards.year = String(year);
      setTitle();
      renderNav();
      const scrollEl = root.querySelector('.syr-scroll');
      if (scrollEl) scrollEl.scrollTop = 0;
      if (String(year) === 'all') {
        if (view.awards.all && view.awards.all.length) {
          view.awards.status = 'ready';
          view.awards.message = '';
          render();
        } else {
          awardsLoadAll(false);
        }
        return;
      }
      const y = Number(year);
      const data = view.awards.byYear[y] || readAwardsCache(y);
      if (data && data.announced) {
        view.awards.byYear[y] = data;
        view.awards.status = 'ready';
        view.awards.message = '';
        hydrateAwardsNames(data);
        render();
        return;
      }
      awardsRefresh(false);
    }

    function awardsNameOf(c) {
      return awardsNames[String(c.winner.appid)] || c.winner.name;
    }

    function awardsStatusHtml() {
      const st = view.awards;
      const cls = st.status === 'loading' ? 'loading' : st.status === 'error' ? 'err' : st.status === 'ready' ? 'ok' : '';
      const time = st.at ? ' · 更新于 ' + timeText(st.at) : '';
      const label = st.status === 'loading' ? (st.message || '正在读取…')
        : st.status === 'error' ? (st.message || '读取失败')
        : String(st.year) === 'all' ? '已汇总 ' + (st.all ? st.all.length : 0) + ' 届大奖' + time
        : '获奖名单已就绪' + time;
      const href = 'https://store.steampowered.com/steamawards/' + (String(st.year) === 'all' ? 'archive' : st.year);
      return '<div class="syr-spend-status ' + cls + '"><i class="dot"></i><span>' + esc(label) + '</span>'
        + '<span class="acts"><button type="button" class="syr-spend-link" data-awards-refresh="1">重新读取</button>'
        + '<a class="syr-spend-link" href="' + href + '" target="_blank" rel="noopener">官方页面</a></span></div>';
    }

    function awardsCardHtml(c, playedRow) {
      const w = c.winner;
      const name = awardsNameOf(c);
      const href = w.appid > 0 ? 'https://store.steampowered.com/app/' + w.appid + '/' : (w.href || '#');
      const badge = playedRow
        ? '<span class="syr-aw-badge">' + report.year + ' 年玩过 · ' + Report.formatHours(playedRow.seconds) + 'h</span>'
        : '';
      return '<a class="syr-aw-card' + (playedRow ? ' played' : '') + '" target="_blank" rel="noopener" href="' + esc(href) + '" title="' + esc(c.title + '：' + name) + '">'
        + (w.img ? '<img class="syr-aw-cap" alt="" loading="lazy" src="' + esc(w.img) + '">' : '')
        + '<span class="syr-aw-main"><span class="syr-aw-cat">' + esc(c.title) + '</span>'
        + '<span class="syr-aw-name">' + esc(name) + '</span>' + badge + '</span></a>';
    }

    function awardsGotyHtml(goty, playedRow) {
      if (!goty) return '';
      const w = goty.winner;
      const name = awardsNameOf(goty);
      const sub = playedRow
        ? '你在 ' + report.year + ' 年玩了 ' + Report.formatHours(playedRow.seconds) + ' 小时'
        : (w.appid > 0 ? '社区票选 · 点击查看商店页' : '社区票选');
      return '<a class="syr-aw-goty" target="_blank" rel="noopener" href="' + esc(w.appid > 0 ? 'https://store.steampowered.com/app/' + w.appid + '/' : (w.href || '#')) + '">'
        + (w.img ? '<img class="syr-aw-goty-art" alt="" src="' + esc(w.img) + '">' : '')
        + '<span class="syr-aw-goty-shade"></span>'
        + '<span class="syr-aw-goty-info"><span class="syr-aw-goty-tag">' + svg('trophy') + '年度最佳游戏</span>'
        + '<b class="syr-aw-goty-name">' + esc(name) + '</b>'
        + '<span class="syr-aw-goty-sub">' + esc(sub) + '</span></span></a>';
    }

    function awardsContentHtml() {
      const st = view.awards;
      if (st.status === 'loading') {
        return '<div class="syr-card"><div class="syr-spend-wait">' + esc(st.message || '正在读取 Steam 大奖页…')
          + '<br>获奖名单来自公开的 Steam 大奖页，无需登录账户。</div></div>';
      }
      if (String(st.year) === 'all') return awardsAllContentHtml();
      const data = st.byYear[Number(st.year)];
      if (!data || !data.announced) {
        return '<div class="syr-card"><div class="syr-spend-wait">' + esc(st.message || '暂无获奖名单。') + '</div></div>';
      }
      const stats = Report.awardsStats(data);
      // 跨年交集：本届得主 × 你回顾年的游玩（与「全部」视图同口径），不再限制同年。
      const played = Report.awardsPlayed(data, report.games);
      const playedById = {};
      played.forEach((p) => { playedById[String(p.appid)] = p; });
      const goty = stats.goty;
      const gotyPlayed = goty ? playedById[String(goty.winner.appid)] : null;
      const hero = '<div class="syr-hero syr-spend-hero">'
        + heroCard('#f2b84b', '#d96570', 'trophy', goty ? esc(awardsNameOf(goty)) : '本届未设', '年度最佳游戏', goty ? '社区票选最高荣誉' : '2016/2017 届未设此奖')
        + heroCard('#5b89d6', '#9b72cb', 'grid', countHtml(stats.categories, Report.formatInt(stats.categories), 0), '奖项', '含提名 ' + Report.formatInt(stats.nominees) + ' 款次')
        + heroCard('#34a853', '#5b89d6', 'play', countHtml(stats.unique, Report.formatInt(stats.unique), 0), '获奖游戏', '去重后款数')
        + heroCard('#9b72cb', '#d96570', 'flame', countHtml(played.length, Report.formatInt(played.length), 0), '你玩过', '与 ' + report.year + ' 年回顾交集')
        + '</div>';
      const grid = '<section class="syr-card"><div class="syr-hd"><b>获奖名单</b><span>' + data.year + ' 年 · ' + stats.categories + ' 项</span></div>'
        + '<div class="syr-aw-grid">' + data.categories.map((c) => awardsCardHtml(c, playedById[String(c.winner.appid)])).join('') + '</div>'
        + (played.length ? '<p class="syr-note">金色边框 = 你在 ' + report.year + ' 年玩过的获奖游戏。</p>' : '')
        + '</section>';
      const multi = stats.winners.filter((w) => w.wins > 1);
      const multiBlock = multi.length
        ? '<section class="syr-card"><div class="syr-hd"><b>多项大奖得主</b><span>同届拿奖最多</span></div>'
          + multi.map((w) => '<div class="syr-row syr-cmp"><span class="k">' + esc(awardsNames[String(w.appid)] || w.name) + '</span>'
            + '<span class="v">' + w.wins + ' 项 · ' + esc(w.titles.join(' / ')) + '</span></div>').join('')
          + '</section>'
        : '';
      const playedBlock = played.length
        ? '<section class="syr-card"><div class="syr-hd"><b>你玩过的获奖游戏</b><span>按 ' + report.year + ' 年时长</span></div>'
          + played.map((p) => '<div class="syr-grow syr-spend-item"><span class="syr-gmain"><span class="syr-gname">' + esc(awardsNames[String(p.appid)] || p.name) + '</span>'
            + '<span class="syr-gmeta">' + esc(p.titles.join(' / ')) + '</span></span>'
            + '<span class="syr-ghrs"><b>' + Report.formatHours(p.seconds) + '</b><small>小时</small></span></div>').join('')
          + '</section>'
        : '';
      const foot = '<p class="syr-foot">获奖名单来自 Steam 大奖页（steamawards/' + data.year + '），公开数据无需登录。'
        + (data.era === 'legacy' ? '本届为早期趣味奖项，未设「年度最佳游戏」。' : '')
        + '「你玩过」= 本届获奖游戏与你在 ' + report.year + ' 年回顾的游玩交集。</p>';
      return hero + awardsGotyHtml(goty, gotyPlayed)
        + '<div class="syr-grid"><div class="syr-col">' + grid + '</div>'
        + '<div class="syr-col">' + multiBlock + playedBlock + '</div></div>' + foot;
    }

    function awardsAllContentHtml() {
      const st = view.awards;
      const list = st.all || [];
      if (!list.length) {
        return '<div class="syr-card"><div class="syr-spend-wait">' + esc(st.message || '暂无历届获奖名单。') + '</div></div>';
      }
      const stats = Report.awardsAllStats(list);
      const played = Report.awardsPlayedAll(list, report.games);
      const hero = '<div class="syr-hero syr-spend-hero">'
        + heroCard('#5b89d6', '#9b72cb', 'grid', countHtml(stats.count, Report.formatInt(stats.count), 0), '届数', stats.years[0].year + '–' + stats.years[stats.count - 1].year)
        + heroCard('#f2b84b', '#d96570', 'trophy', countHtml(stats.categories, Report.formatInt(stats.categories), 0), '奖项总数', '提名 ' + Report.formatInt(stats.nominees) + ' 款次')
        + heroCard('#34a853', '#5b89d6', 'play', countHtml(stats.unique, Report.formatInt(stats.unique), 0), '获奖游戏', '历届去重')
        + heroCard('#9b72cb', '#d96570', 'flame', countHtml(played.length, Report.formatInt(played.length), 0), '你玩过', '与 ' + report.year + ' 年回顾交集')
        + '</div>';
      const tl = '<section class="syr-card"><div class="syr-hd"><b>年度最佳时间线</b><span>2018 起设立 GOTY</span></div><div class="syr-aw-tl">'
        + stats.gotyTimeline.slice().reverse().map((g) => {
          if (!g.winner) {
            return '<div class="syr-aw-tl-row"><span class="syr-aw-tl-year">' + g.year + '</span>'
              + '<span class="syr-aw-tl-none">本届未设年度最佳游戏奖</span></div>';
          }
          const w = g.winner;
          const name = awardsNames[String(w.appid)] || w.name;
          const wins = stats.topWinners.filter((t) => t.appid === w.appid)[0];
          return '<a class="syr-aw-tl-row" target="_blank" rel="noopener" href="https://store.steampowered.com/app/' + w.appid + '/">'
            + '<span class="syr-aw-tl-year">' + g.year + '</span>'
            + (w.img ? '<img class="syr-aw-tl-cap" alt="" loading="lazy" src="' + esc(w.img) + '">' : '<i class="syr-aw-tl-cap"></i>')
            + '<span class="syr-aw-tl-name">' + esc(name) + '</span>'
            + '<span class="syr-aw-tl-wins">' + (wins && wins.wins > 1 ? '历届共 ' + wins.wins + ' 项' : '') + '</span></a>';
        }).join('')
        + '</div></section>';
      const top = '<section class="syr-card"><div class="syr-hd"><b>历届获奖最多</b><span>前 8 款</span></div>'
        + stats.topWinners.slice(0, 8).map((w, i) => '<div class="syr-grow syr-spend-item" style="cursor:default">'
          + '<span class="syr-medal' + (i < 3 ? ' m' + (i + 1) : '') + '">' + (i + 1) + '</span>'
          + '<span class="syr-gmain"><span class="syr-gname">' + esc(awardsNames[String(w.appid)] || w.name) + '</span>'
          + '<span class="syr-gmeta">' + esc(w.years.join(' / ')) + '</span></span>'
          + '<span class="syr-ghrs"><b>' + w.wins + '</b><small>项大奖</small></span></div>').join('')
        + '</section>';
      const playedBlock = played.length
        ? '<section class="syr-card"><div class="syr-hd"><b>你玩过的历届获奖游戏</b><span>按 ' + report.year + ' 年时长</span></div>'
          + played.slice(0, 10).map((p) => '<div class="syr-grow syr-spend-item"><span class="syr-gmain"><span class="syr-gname">' + esc(awardsNames[String(p.appid)] || p.name) + '</span></span>'
            + '<span class="syr-ghrs"><b>' + Report.formatHours(p.seconds) + '</b><small>小时</small></span></div>').join('')
          + '</section>'
        : '';
      const foot = '<p class="syr-foot">历届名单来自 Steam 大奖存档（steamawards/archive），共 ' + stats.count + ' 届。'
        + '「你玩过」= 历届获奖游戏与你在 ' + report.year + ' 年回顾的游玩交集。</p>';
      return hero + '<div class="syr-grid"><div class="syr-col">' + tl + '</div>'
        + '<div class="syr-col">' + top + playedBlock + '</div></div>' + foot;
    }

    function awardsSummary() {
      const st = view.awards;
      if (String(st.year) === 'all') return Report.awardsAllSummaryText(st.all || [], report.persona);
      return Report.awardsSummaryText(st.byYear[Number(st.year)], report.persona);
    }

    function awardsExport() {
      const st = view.awards;
      const all = String(st.year) === 'all';
      const data = all ? Report.awardsAllJson(st.all || [], report.persona) : Report.awardsJson(st.byYear[Number(st.year)], report.persona);
      if (!data) { toast('暂无可导出的大奖数据'); return; }
      const filename = 'steam-awards-' + (all ? 'all' : st.year) + '.json';
      downloadJson(data, filename, '已导出大奖 JSON');
    }

    function focusSource() {
      if (view.source && !view.source.closed) {
        try { view.source.focus(); } catch (e) { /* 忽略 */ }
        return;
      }
      refresh(true);
    }

    function applySpendCache(records, loaded, ts, complete, fromBridge) {
      view.records = records;
      view.loaded = Number(loaded) || records.length;
      view.status = complete === false ? 'partial' : 'ready';
      view.message = complete === false
        ? '账户页缓存尚未加载完整（已读取 ' + Report.formatInt(records.length) + ' 条），可重新打开消费历史页等待加载完成'
        : '';
      view.at = Number(ts) || 0;
      view.fromBridge = !!fromBridge;
      updateSpendState(report.year);
      setTitle();
      renderNav();
      render();
    }

    async function refresh(force) {
      if (syncing) return;
      if (!force) {
        const local = readCache();
        const bridge = await readBridgeCache('spend', report.steamid);
        if (bridge && (!local || num(bridge.ts) >= num(local.ts))) {
          applySpendCache(bridge.records, bridge.loaded, bridge.ts, bridge.complete, true);
          return;
        }
        if (local) {
          view.records = local.records;
          view.loaded = Number(local.loaded) || 0;
          view.spendCurrency = String(local.currency || '');
          updateSpendState(report.year);
          view.status = 'ready';
          view.message = '';
          view.at = Number(local.ts) || 0;
          view.fromBridge = false;
          setTitle();
          renderNav();
          render();
          return;
        }
      }
      if (IN_STEAM_CLIENT) {
        if (force) {
          const bridge = await readBridgeCache('spend', report.steamid);
          if (bridge) {
            applySpendCache(bridge.records, bridge.loaded, bridge.ts, bridge.complete, true);
            return;
          }
        }
        view.status = view.records.length ? 'partial' : 'error';
        view.message = view.records.length
          ? '当前显示的是账户页缓存；如需更新，请在客户端内打开消费历史页等待加载完成'
          : '未找到消费缓存。请在当前 Steam 客户端内置浏览器打开消费历史页，等待列表加载完成后返回本页。';
        view.source = null;
        setTitle();
        renderNav();
        render();
        return;
      }
      startSync();
    }

    function startSync() {
      if (syncing) return;
      if (IN_STEAM_CLIENT) {
        view.status = view.records.length ? 'partial' : 'error';
        view.message = 'Steam 客户端无法打开账户页弹窗，请先在客户端内打开消费历史页缓存数据。';
        renderNav();
        render();
        return;
      }
      let win = null;
      try { win = window.open(HISTORY_URL, 'syr-spend-source'); } catch (e) { win = null; }
      if (!win) {
        view.source = null;
        view.status = 'error';
        view.message = '浏览器拦截了弹窗，请允许本站弹窗后点「打开消费记录页」再试。';
        renderNav();
        render();
        return;
      }
      view.source = win;
      view.cancelled = false;
      view.status = 'loading';
      view.message = '正在打开消费记录页…';
      view.at = 0;
      view.fromBridge = false;
      syncing = true;
      setTitle();
      renderNav();
      render();
      try { win.blur(); window.focus(); } catch (e) { /* 忽略 */ }
      runSync(win).catch((err) => {
        view.status = view.spend && view.spend.yearList.length ? 'partial' : 'error';
        view.message = '汇总中断：' + (err && err.message ? err.message : '未知错误');
        syncing = false;
        renderNav();
        render();
      });
    }

    async function runSync(win) {
      const started = Date.now();
      const MAX_MS = 5 * 60 * 1000;
      const MAX_CLICKS = 600;
      let parsed = 0;
      let records = [];
      let primary = '';
      let lastGrow = Date.now();
      let lastClick = 0;
      let waiting = false;
      let clicks = 0;
      let tableSeen = false;
      let loginHint = false;
      let complete = false;
      let capped = false;

      while (Date.now() - started < MAX_MS) {
        if (view.cancelled) break;
        if (win.closed) break;
        let doc = null;
        try { doc = win.document; } catch (e) { doc = null; }
        if (!doc) {
          if (!loginHint) {
            loginHint = true;
            view.message = '请在弹出的窗口登录 Steam，登录后会自动继续…';
            render();
          }
          await sleep(600);
          continue;
        }
        if (doc.readyState === 'loading') { await sleep(300); continue; }
        if (isLoginPage(doc)) {
          if (!loginHint) {
            loginHint = true;
            view.message = '请在弹出的窗口登录 Steam，登录后会自动继续…';
            render();
          }
          await sleep(600);
          continue;
        }
        const rows = readRows(doc);
        if (!tableSeen && doc.querySelector('table.wallet_history_table')) tableSeen = true;
        if (!primary && rows.length) primary = detectPrimaryCurrency(rows) || 'CNY';
        if (rows.length < parsed) { parsed = 0; records = []; }
        if (rows.length > parsed) {
          for (let i = parsed; i < rows.length; i += 1) {
            const rec = parseRow(rows[i], primary || 'CNY');
            if (rec) records.push(rec);
          }
          parsed = rows.length;
          lastGrow = Date.now();
          waiting = false;
          view.records = records;
          view.loaded = rows.length;
          updateSpendState(report.year);
          view.status = 'loading';
          view.message = '已读取 ' + Report.formatInt(rows.length) + ' 条记录，正在加载更多…';
          renderNav();
          render();
        }
        const btn = doc.querySelector('#load_more_button');
        const usable = !!(btn && btn.offsetParent !== null && !btn.disabled && btn.style.display !== 'none');
        const nowMs = Date.now();
        if (waiting) {
          // 已点过「加载更多」，等页面把新记录插进 tbody；8 秒无增长视为到底。
          if (nowMs - lastClick > 8000) {
            complete = true;
            break;
          }
        } else if (usable && rows.length > 0) {
          if (nowMs - lastClick > 800) {
            if (clicks >= MAX_CLICKS) { capped = true; break; }
            try { btn.click(); } catch (e) { /* 按钮失效时下一轮再试 */ }
            clicks += 1;
            lastClick = nowMs;
            lastGrow = nowMs;
            waiting = true;
            view.message = '正在加载更多记录…';
            render();
          }
        } else if (rows.length > 0 && nowMs - lastGrow > 1600) {
          complete = true;
          break;
        } else if (tableSeen && rows.length === 0 && nowMs - started > 20000) {
          complete = true;
          break;
        } else if (!tableSeen && nowMs - started > 20000) {
          throw new Error('消费记录页没有出现表格，请确认已登录且页面正常');
        }
        await sleep(350);
      }

      const timedOut = Date.now() - started >= MAX_MS;
      const hasData = records.length > 0;
      if (complete && !hasData && view.loaded > 0) {
        view.status = 'error';
        view.message = '已读取 ' + Report.formatInt(view.loaded) + ' 行，但没有识别出可汇总的消费或收入记录（可能是页面语言或结构变化）。';
      } else if (complete) {
        view.status = 'ready';
        view.message = '';
        view.at = Date.now();
        writeCache();
        toast('消费数据已汇总：' + Report.formatInt(view.loaded) + ' 条记录');
      } else if (hasData) {
        view.status = 'partial';
        view.message = view.cancelled ? '已停止加载，仅汇总已读取的记录'
          : capped ? '加载达到上限，仅汇总已读取的记录'
            : timedOut ? '加载超时，仅汇总已读取的记录'
              : '消费记录页已关闭，仅汇总已读取的记录';
      } else {
        view.status = 'error';
        view.message = view.cancelled ? '已停止，且没有读取到记录'
          : capped ? '加载达到上限，没有读取到记录'
            : timedOut ? '加载超时，没有读取到记录'
              : '消费记录页已关闭，没有读取到记录';
      }
      updateSpendState(report.year);
      syncing = false;
      renderNav();
      render();
    }

    function statusHtml() {
      const cls = view.status === 'ready' ? 'ok'
        : view.status === 'partial' ? 'warn'
          : view.status === 'error' ? 'err' : 'loading';
      const refreshLabel = IN_STEAM_CLIENT ? '重新读取缓存' : '重新汇总';
      let text = '';
      let acts = '';
      if (view.status === 'loading') {
        text = '<b>正在汇总消费记录</b> · ' + esc(view.message || '正在打开 Steam 消费历史页…');
        if (view.loaded) text += ' · 已读取 ' + Report.formatInt(view.loaded) + ' 条';
        if (view.source && !view.source.closed) {
          acts += '<button type="button" class="syr-spend-link" data-spend-focus="1">查看窗口</button>';
        }
        acts += '<button type="button" class="syr-spend-link" data-spend-stop="1">停止</button>';
      } else if (view.status === 'ready') {
        const curCount = view.spend ? view.spend.matched : 0;
        text = '<b>已同步</b>' + (view.fromBridge ? '（账户页缓存）' : '') + ' · ' + Report.formatInt(view.loaded) + ' 条记录'
          + (view.currencies.length > 1 ? ' · ' + Report.formatInt(view.currencies.length) + ' 种币种' : '')
          + (view.spendCurrency ? ' · 当前选择 ' + esc(view.spendCurrency) + ' ' + Report.formatInt(curCount) + ' 条' : '')
          + (view.at ? ' · ' + timeText(view.at) : '');
        acts += '<button type="button" class="syr-spend-link" data-spend-refresh="1">' + refreshLabel + '</button>';
      } else if (view.status === 'partial') {
        text = '<b>部分数据</b> · ' + esc(view.message || '未加载完整');
        acts += '<button type="button" class="syr-spend-link" data-spend-refresh="1">' + refreshLabel + '</button>';
      } else if (view.status === 'error') {
        text = '<b>' + (IN_STEAM_CLIENT ? '未找到缓存' : '汇总失败') + '</b> · ' + esc(view.message || '未知错误');
        if (IN_STEAM_CLIENT) {
          acts += '<a class="syr-spend-link" href="' + HISTORY_URL + '">打开消费历史页</a>';
          acts += '<button type="button" class="syr-spend-link" data-spend-refresh="1">重新读取缓存</button>';
        } else {
          acts += '<button type="button" class="syr-spend-link" data-spend-refresh="1">打开消费记录页</button>';
        }
      } else {
        text = IN_STEAM_CLIENT ? '尚未读取账户页缓存。' : '尚未汇总消费数据。';
        acts += '<button type="button" class="syr-spend-link" data-spend-refresh="1">' + (IN_STEAM_CLIENT ? '读取缓存' : '开始汇总') + '</button>';
      }
      return '<div class="syr-spend-status ' + cls + '"><i class="dot"></i><span>' + text + '</span><span class="acts">' + acts + '</span></div>';
    }

    function currencyBarHtml() {
      const list = view.currencies || [];
      if (list.length < 2) return '';
      return '<div class="syr-spend-curbar"><span class="lbl">统计币种</span>'
        + list.map((c) => '<button type="button" class="syr-cur-btn' + (c.id === view.spendCurrency ? ' on' : '')
          + '" data-spend-cur="' + esc(c.id) + '">' + esc(c.symbol + ' ' + c.id)
          + '<small>' + Report.formatInt(c.years.length) + ' 年</small></button>').join('')
        + '<span class="hint">各币种独立统计，不做汇率折算</span></div>';
    }

    function moneyHtml(value, symbol) {
      return esc(Report.formatMoney(value, symbol));
    }

    function monthBlock(row, cur) {
      const max = row.months.reduce((m, x) => Math.max(m, x.spend), 0) || 1;
      const cells = row.months.map((m) => {
        const peak = row.peakMonth && row.peakMonth.month === m.month;
        const h = m.spend / max * 100;
        const tip = m.month + '月 支出 ' + Report.formatMoney(m.spend, cur.symbol) + ' · 收入 '
          + Report.formatMoney(m.income, cur.symbol) + ' · ' + m.count + ' 笔';
        return '<div class="syr-m' + (peak ? ' peak' : '') + '" title="' + esc(tip) + '">'
          + '<div class="syr-plot"><i class="syr-bar' + (m.spend > 0 ? ' on' : '') + '" style="height:' + h.toFixed(2) + '%"></i></div>'
          + '<span class="mo">' + m.month + '月</span><span class="hr' + (m.spend > 0 ? '' : ' zero') + '">'
          + esc(Report.formatMoneyCompact(m.spend, cur.symbol)) + '</span></div>';
      }).join('');
      let note = '活跃 ' + Report.formatInt(row.activeMonths) + ' 个月，月均 ' + moneyHtml(row.avgMonth, cur.symbol) + '。';
      if (row.peakMonth) note += ' ' + row.peakMonth.month + ' 月最高，支出 ' + moneyHtml(row.peakMonth.spend, cur.symbol) + '。';
      return '<section class="syr-card"><div class="syr-hd"><b>每月支出</b><span>' + esc(cur.symbol + ' ' + cur.id) + '</span></div>'
        + '<div class="syr-months">' + cells + '</div><p class="syr-peak">' + note + '</p></section>';
    }

    function yearBars(spend, cur) {
      const years = spend.years;
      const max = years.reduce((m, y) => Math.max(m, y.spend), 0) || 1;
      const cols = years.map((y) => {
        const h = y.spend / max * 100;
        const stack = y.catRows.slice().sort((a, b) => {
          const ia = Report.spendCategories.findIndex((c) => c.id === a.id);
          const ib = Report.spendCategories.findIndex((c) => c.id === b.id);
          return ia - ib;
        });
        const segs = stack.map((c) => '<i style="height:'
          + (y.spend ? c.amount / y.spend * 100 : 0).toFixed(2) + '%;background:' + c.color + '" title="'
          + esc(c.label + ' ' + Report.formatMoney(c.amount, cur.symbol)) + '"></i>').join('');
        const tip = [y.year + ' 年 支出 ' + Report.formatMoney(y.spend, cur.symbol) + '（' + y.count + ' 笔）']
          .concat(y.catRows.map((c) => c.label + ' ' + Report.formatMoney(c.amount, cur.symbol)));
        if (y.income > 0) tip.push('收入 ' + Report.formatMoney(y.income, cur.symbol));
        return '<div class="syr-m syr-spend-year" data-spend-year="' + y.year + '" title="' + esc(tip.join('\n')) + '">'
          + '<div class="syr-plot"><span class="syr-sbar" style="height:' + h.toFixed(2) + '%">' + segs + '</span></div>'
          + '<span class="mo">' + y.year + '</span><span class="hr">' + esc(Report.formatMoneyCompact(y.spend, cur.symbol)) + '</span></div>';
      }).join('');
      const chartMin = Math.max(1, years.length) * 46 + Math.max(0, years.length - 1) * 6;
      return '<section class="syr-card"><div class="syr-hd"><b>年度支出</b><span>点击年份查看月度'
        + (years.length > 14 ? ' · 可横向滚动' : '') + '</span></div>'
        + '<div class="syr-year-scroll"><div class="syr-months" style="grid-template-columns:repeat('
        + Math.max(1, years.length) + ',minmax(46px,1fr));min-width:' + chartMin + 'px">' + cols + '</div></div>'
        + '<p class="syr-peak">覆盖 ' + Report.formatInt(years.length) + ' 个年度，累计 '
        + moneyHtml(spend.total.spend, cur.symbol)
        + (spend.total.peakYear ? '；' + spend.total.peakYear.year + ' 年最高。' : '。') + '</p></section>';
    }

    function catBlock(title, rows, cur, note, emptyText) {
      const max = rows.reduce((m, c) => Math.max(m, c.amount), 0) || 1;
      const body = rows.length
        ? rows.map((c) => '<div class="syr-row"><span class="k">' + esc(c.label) + '</span>'
          + '<span class="t"><i style="width:' + (c.amount / max * 100).toFixed(1) + '%;background:' + c.color + '"></i></span>'
          + '<span class="v">' + esc(Report.formatMoney(c.amount, cur.symbol)) + ' · '
          + esc(Report.formatPct(c.share * 100)) + '</span></div>').join('')
        : '<p class="syr-note">' + esc(emptyText) + '</p>';
      return '<section class="syr-card"><div class="syr-hd"><b>' + esc(title) + '</b><span>'
        + esc(cur.symbol + ' ' + cur.id) + '</span></div>' + body
        + (note ? '<p class="syr-note">' + esc(note) + '</p>' : '') + '</section>';
    }

    function compareBlock(spend, row, cur) {
      const prev = spend.years.filter((y) => y.year === row.year - 1)[0];
      if (!prev) return '';
      const body = [
        ['支出', prev.spend, row.spend],
        ['收入', prev.income, row.income],
        ['笔数', prev.count, row.count],
      ].map((item) => {
        const delta = item[2] - item[1];
        const cls = delta > 0 ? 'up' : delta < 0 ? 'down' : '';
        const sign = delta > 0 ? '+' : delta < 0 ? '-' : '';
        const text = item[0] === '笔数'
          ? Report.formatInt(item[1]) + ' → ' + Report.formatInt(item[2]) + '  ' + sign + Report.formatInt(Math.abs(delta)) + ' 笔'
          : Report.formatMoney(item[1], cur.symbol) + ' → ' + Report.formatMoney(item[2], cur.symbol)
            + '  ' + sign + Report.formatMoney(Math.abs(delta), cur.symbol);
        return '<div class="syr-row syr-cmp"><span class="k">' + item[0] + '</span>'
          + '<span class="v ' + cls + '">' + esc(text) + '</span></div>';
      }).join('');
      return '<section class="syr-card"><div class="syr-hd"><b>和去年比</b><span>' + (row.year - 1) + '</span></div>' + body + '</section>';
    }

    function itemsBlock(row, cur, all) {
      const items = (row.items || []).slice(0, 5);
      if (!items.length) return '';
      const body = items.map((it, i) => {
        const cat = Report.spendCategoryMeta(it.category);
        const when = (all && it.year ? it.year + ' 年 ' : '')
          + (it.month ? it.month + ' 月 ' : '') + (it.day ? it.day + ' 日' : '');
        return '<div class="syr-grow syr-spend-item">'
          + '<span class="syr-medal' + (i < 3 ? ' m' + (i + 1) : '') + '">' + (i + 1) + '</span>'
          + '<span class="syr-gmain"><span class="syr-gname">' + esc(it.name) + '</span>'
          + '<span class="syr-gmeta">' + esc(cat.label + (when ? ' · ' + when : '')) + '</span></span>'
          + '<span class="syr-ghrs"><b>' + esc(Report.formatMoney(it.amount, cur.symbol)) + '</b></span></div>';
      }).join('');
      return '<section class="syr-card"><div class="syr-hd"><b>单笔排行</b><span>前 ' + Math.min(5, items.length) + ' 笔</span></div>' + body + '</section>';
    }

    // ----- 年度入库视图 -----
    function licenseStatusHtml() {
      const st = view.license;
      const cls = st.status === 'ready' ? 'ok'
        : st.status === 'partial' ? 'warn'
          : st.status === 'error' ? 'err' : 'loading';
      const refreshLabel = IN_STEAM_CLIENT ? '重新读取缓存' : '重新汇总';
      let text = '';
      let acts = '';
      if (st.status === 'loading') {
        text = '<b>正在读取入库许可</b> · ' + esc(st.message || '正在打开 Steam 账号许可页…');
        if (st.loaded) text += ' · 已读取 ' + Report.formatInt(st.loaded) + ' 条';
        if (st.source && !st.source.closed) {
          acts += '<button type="button" class="syr-spend-link" data-license-focus="1">查看窗口</button>';
        }
        acts += '<button type="button" class="syr-spend-link" data-license-stop="1">停止</button>';
      } else if (st.status === 'ready') {
        const stats = st.stats;
        const cats = stats ? stats.total.catRows.length : 0;
        const row = stats && String(st.year) !== 'all' ? Report.licenseYearRow(stats, st.year) : null;
        text = '<b>已同步</b>' + (st.fromBridge ? '（账户页缓存）' : '') + ' · ' + Report.formatInt(st.loaded) + ' 条许可'
          + (cats ? ' · ' + Report.formatInt(cats) + ' 类' : '')
          + (row ? ' · 当前 ' + esc(st.year) + ' 年 ' + Report.formatInt(row.total) + ' 条' : '')
          + (st.targetYear > 0 ? ' · 按 ' + st.targetYear + ' 年抓取' : '')
          + (st.message ? ' · ' + esc(st.message) : '')
          + (st.at ? ' · ' + timeText(st.at) : '');
        acts += '<button type="button" class="syr-spend-link" data-license-refresh="1">' + refreshLabel + '</button>';
      } else if (st.status === 'partial') {
        text = '<b>部分数据</b> · ' + esc(st.message || '未加载完整');
        if (st.loaded) text += ' · 已读取 ' + Report.formatInt(st.loaded) + ' 条';
        if (st.source && !st.source.closed) {
          acts += '<button type="button" class="syr-spend-link" data-license-focus="1">查看窗口</button>';
        }
        acts += '<button type="button" class="syr-spend-link" data-license-refresh="1">' + refreshLabel + '</button>';
      } else if (st.status === 'error') {
        text = '<b>' + (IN_STEAM_CLIENT ? '未找到缓存' : '读取失败') + '</b> · ' + esc(st.message || '未知错误');
        if (st.source && !st.source.closed) {
          acts += '<button type="button" class="syr-spend-link" data-license-focus="1">查看窗口</button>';
        }
        if (IN_STEAM_CLIENT) {
          acts += '<a class="syr-spend-link" href="' + LICENSE_URL + '">打开账号许可页</a>';
          acts += '<button type="button" class="syr-spend-link" data-license-refresh="1">重新读取缓存</button>';
        } else {
          acts += '<button type="button" class="syr-spend-link" data-license-refresh="1">重新读取</button>';
        }
      } else {
        text = IN_STEAM_CLIENT ? '尚未读取账户页缓存。' : '尚未读取入库许可。';
        acts += '<button type="button" class="syr-spend-link" data-license-refresh="1">' + (IN_STEAM_CLIENT ? '读取缓存' : '开始汇总') + '</button>';
      }
      return '<div class="syr-spend-status ' + cls + '"><i class="dot"></i><span>' + text + '</span><span class="acts">' + acts + '</span></div>';
    }

    function licenseHero(row, stats, all) {
      const n = (id) => Report.formatInt(row.counts[id] || 0);
      const share = (id) => row.total ? Report.formatPct((row.counts[id] || 0) / row.total * 100) : '0%';
      let firstSub = '覆盖 ' + Report.formatInt(row.years) + ' 年 · 年均 ' + Report.formatInt(row.avgYear);
      if (!all) {
        const prev = stats.years.filter((y) => y.year === Number(row.year) - 1)[0];
        if (!prev) firstSub = '首次有记录的一年';
        else {
          const d = row.total - prev.total;
          firstSub = d > 0 ? '较 ' + prev.year + ' 年 +' + Report.formatInt(d)
            : d < 0 ? '较 ' + prev.year + ' 年 ' + Report.formatInt(d) : '与 ' + prev.year + ' 年持平';
        }
      }
      return heroCard('#5b89d6', '#9b72cb', 'grid', Report.formatInt(row.total), all ? '累计入库' : row.year + ' 年入库', firstSub)
        + heroCard('#5b89d6', '#4c8df6', 'store', n('store'), '商店购买', share('store'))
        + heroCard('#f2b84b', '#d9902b', 'key', n('cdkey'), 'CDKey 激活', share('cdkey'))
        + heroCard('#34a853', '#5b89d6', 'download', n('free'), '免费入库', share('free'))
        + heroCard('#d96570', '#9b72cb', 'gift', n('gift'), '礼物 / 通行证', share('gift'));
    }

    function licenseMonthBlock(row) {
      const max = row.months.reduce((m, x) => Math.max(m, x.total), 0) || 1;
      const peakTotal = row.peakMonth ? row.peakMonth.total : 0;
      const cells = row.months.map((m) => {
        const peak = peakTotal > 0 && m.total === peakTotal;
        const h = m.total / max * 100;
        const tip = m.month + '月 入库 ' + m.total + ' 项'
          + (m.catRows.length ? '（' + m.catRows.map((c) => c.short + ' ' + c.count).join(' · ') + '）' : '');
        return '<div class="syr-m' + (peak ? ' peak' : '') + '" title="' + esc(tip) + '">'
          + '<div class="syr-plot"><i class="syr-bar' + (m.total > 0 ? ' on' : '') + '" style="height:' + h.toFixed(2) + '%"></i></div>'
          + '<span class="mo">' + m.month + '月</span><span class="hr' + (m.total > 0 ? '' : ' zero') + '">'
          + m.total + '</span></div>';
      }).join('');
      let note = '入库 ' + Report.formatInt(row.activeMonths) + ' 个月';
      if (row.activeMonths) note += '，月均 ' + Report.formatInt(row.total / row.activeMonths) + ' 项';
      if (row.peakMonth) {
        const tied = row.months.filter((m) => m.total === row.peakMonth.total).length > 1;
        note += tied
          ? '，单月最多 ' + Report.formatInt(row.peakMonth.total) + ' 项'
          : '，' + row.peakMonth.month + ' 月最多（' + Report.formatInt(row.peakMonth.total) + ' 项）';
      }
      return '<section class="syr-card"><div class="syr-hd"><b>每月入库</b><span>' + row.year + ' 年</span></div>'
        + '<div class="syr-months">' + cells + '</div><p class="syr-peak">' + note + '。</p></section>';
    }

    function licenseYearBars(stats) {
      const years = stats.years;
      const max = years.reduce((m, y) => Math.max(m, y.total), 0) || 1;
      const cols = years.map((y) => {
        const segs = Report.licenseCategories.filter((c) => (y.counts[c.id] || 0) > 0)
          .map((c) => '<i style="height:' + (y.total ? (y.counts[c.id] / y.total * 100).toFixed(2) : 0)
            + '%;background:' + c.color + '" title="' + esc(c.label + ' ' + y.counts[c.id]) + '"></i>').join('');
        const tip = [y.year + ' 年 入库 ' + y.total + ' 项'].concat(
          Report.licenseCategories.filter((c) => (y.counts[c.id] || 0) > 0).map((c) => c.label + ' ' + y.counts[c.id])
        );
        return '<div class="syr-m syr-spend-year" data-license-year="' + y.year + '" title="' + esc(tip.join('\n')) + '">'
          + '<div class="syr-plot"><span class="syr-sbar" style="height:' + (y.total / max * 100).toFixed(2) + '%">' + segs + '</span></div>'
          + '<span class="mo">' + y.year + '</span><span class="hr">' + y.total + '</span></div>';
      }).join('');
      const chartMin = Math.max(1, years.length) * 46 + Math.max(0, years.length - 1) * 6;
      return '<section class="syr-card"><div class="syr-hd"><b>年度入库</b><span>点击年份查看月度'
        + (years.length > 14 ? ' · 可横向滚动' : '') + '</span></div>'
        + '<div class="syr-year-scroll"><div class="syr-months" style="grid-template-columns:repeat('
        + Math.max(1, years.length) + ',minmax(46px,1fr));min-width:' + chartMin + 'px">' + cols + '</div></div>'
        + '<div class="syr-legend">' + Report.licenseCategories.filter((c) => (stats.total.counts[c.id] || 0) > 0).map((c) => '<span><i style="background:' + c.color + '"></i>' + esc(c.label) + '</span>').join('') + '</div>'
        + '<p class="syr-peak">覆盖 ' + Report.formatInt(years.length) + ' 个年度，累计 '
        + Report.formatInt(stats.total.total) + ' 项'
        + (stats.total.peakYear ? '；' + stats.total.peakYear.year + ' 年最多。' : '。') + '</p></section>';
    }

    function licenseCatBlock(row, all) {
      const rows = row.catRows || [];
      const total = row.total || 0;
      const body = rows.length
        ? rows.map((c) => '<div class="syr-row syr-lic-catrow"><span class="k">' + esc(c.label) + '</span>'
          + '<span class="t"><i style="width:' + (total ? c.count / total * 100 : 0).toFixed(1)
          + '%;background:' + c.color + '"></i></span>'
          + '<span class="v">' + Report.formatInt(c.count) + ' 项 · ' + esc(Report.formatPct(c.share * 100)) + '</span></div>').join('')
        : '<p class="syr-note">暂无入库记录</p>';
      return '<section class="syr-card"><div class="syr-hd"><b>获取方式构成</b><span>'
        + (all ? '全部年度' : row.year + ' 年') + '</span></div>' + body
        + '<p class="syr-note">商店购买 = Steam 商店结算；CDKey 对应许可页的「零售 / Retail」；免费入库含免费赠送与促销赠送。</p></section>';
    }

    function licenseCompare(stats, row) {
      const prev = stats.years.filter((y) => y.year === Number(row.year) - 1)[0];
      if (!prev) return '';
      const items = [
        ['入库', prev.total, row.total],
        ['购买', prev.counts.store || 0, row.counts.store || 0],
        ['CDKey', prev.counts.cdkey || 0, row.counts.cdkey || 0],
        ['免费', prev.counts.free || 0, row.counts.free || 0],
        ['礼物', prev.counts.gift || 0, row.counts.gift || 0],
      ];
      const body = items.map((it) => {
        const d = it[2] - it[1];
        const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
        const sign = d > 0 ? '+' : '';
        return '<div class="syr-row syr-cmp"><span class="k">' + it[0] + '</span>'
          + '<span class="v ' + cls + '">' + Report.formatInt(it[1]) + ' → ' + Report.formatInt(it[2])
          + '  ' + sign + Report.formatInt(d) + ' 项</span></div>';
      }).join('');
      return '<section class="syr-card"><div class="syr-hd"><b>和去年比</b><span>' + (Number(row.year) - 1) + '</span></div>' + body + '</section>';
    }

    function licenseItems(row, all) {
      const items = (row.items || []).slice(0, 6);
      if (!items.length) return '';
      const body = items.map((it) => {
        const cat = Report.licenseCategoryMeta(it.category);
        const when = (all && it.year ? it.year + ' 年 ' : '') + it.month + ' 月 ' + (it.day ? it.day + ' 日' : '');
        return '<div class="syr-grow syr-spend-item syr-lic-row">'
          + '<span class="syr-lic-tag" style="color:' + cat.color + '">' + esc(cat.short) + '</span>'
          + '<span class="syr-gmain"><span class="syr-gname">' + esc(it.name) + '</span>'
          + '<span class="syr-gmeta">' + esc(when + (it.method ? ' · ' + it.method : '')) + '</span></span></div>';
      }).join('');
      return '<section class="syr-card"><div class="syr-hd"><b>' + (all ? '最近入库' : '当年入库明细') + '</b><span>'
        + (all ? '最新 ' + items.length + ' 项' : '共 ' + Report.formatInt(row.total) + ' 项') + '</span></div>' + body + '</section>';
    }

    function licenseAllTimeCard(stats) {
      const years = stats.years;
      if (!years.length) return '';
      const first = years[0];
      const peak = stats.total.peakYear;
      const rows = [
        ['入库最多', peak ? peak.year + ' 年 · ' + Report.formatInt(peak.total) + ' 项' : '—'],
        ['首次入库', first.year + ' 年 · ' + Report.formatInt(first.total) + ' 项'],
        ['年均入库', Report.formatInt(stats.total.avgYear) + ' 项'],
      ].map((it) => '<div class="syr-row syr-cmp"><span class="k">' + it[0] + '</span><span class="v">' + esc(it[1]) + '</span></div>').join('');
      return '<section class="syr-card"><div class="syr-hd"><b>历年概览</b><span>' + Report.formatInt(first.year) + ' 起</span></div>' + rows + '</section>';
    }

    function licenseContentHtml() {
      const st = view.license;
      if (!st.stats || !st.stats.yearList.length) {
        if (st.status === 'loading') {
          return '<div class="syr-card"><div class="syr-spend-wait">正在从 Steam 账号许可页读取入库许可…<br>读取完成后会自动分类汇总，无需手动操作。</div></div>';
        }
        if (st.status === 'error') {
          const hint = IN_STEAM_CLIENT
            ? '请先在本客户端内置浏览器打开账号许可页，等待许可加载完成后返回本页点击「重新读取缓存」。'
            : '请确认当前浏览器已登录 Steam，且能正常打开账号许可页。';
          return '<div class="syr-card"><div class="syr-spend-wait">' + esc(st.message || '没有读取到许可记录。')
            + '<br>' + esc(hint) + '</div></div>';
        }
        return '<div class="syr-card"><div class="syr-spend-wait">该账号暂无可汇总的入库许可。</div></div>';
      }
      const stats = st.stats;
      const all = String(st.year) === 'all';
      const row = Report.licenseYearRow(stats, st.year);
      if (!row) {
        return '<div class="syr-card"><div class="syr-spend-wait">' + esc(st.year) + ' 年没有入库记录。'
          + '<br><button type="button" class="syr-spend-link" data-license-year="all">查看全部年度</button></div></div>';
      }
      const foot = '<p class="syr-foot">入库数据来自 Steam 账号许可页（account/licenses），按「获取方式」分为商店购买 / CDKey（零售）/ 免费 / 礼物；日期按许可证发放日归年。'
        + (st.targetYear > 0 ? '按 ' + st.targetYear + ' 年抓取，读到更早日期即停止；更早年度仅含停止页数据。' : '') + '</p>';
      if (all) {
        return '<div class="syr-hero">' + licenseHero(stats.total, stats, true) + '</div>'
          + '<div class="syr-grid"><div class="syr-col">' + licenseYearBars(stats) + licenseItems(stats.total, true) + '</div>'
          + '<div class="syr-col">' + licenseCatBlock(stats.total, true) + licenseAllTimeCard(stats) + '</div></div>' + foot;
      }
      return '<div class="syr-hero">' + licenseHero(row, stats, false) + '</div>'
        + '<div class="syr-grid"><div class="syr-col">' + licenseMonthBlock(row) + licenseItems(row, false) + '</div>'
        + '<div class="syr-col">' + licenseCatBlock(row, false) + licenseCompare(stats, row) + '</div></div>' + foot;
    }

    function contentHtml() {
      if (!view.spend || !view.spend.yearList.length) {
        if (view.status === 'loading') {
          return '<div class="syr-card"><div class="syr-spend-wait">正在从 Steam 消费历史页读取记录…<br>弹出的页面会自动加载更多，读取完成后此面板会同步更新。</div></div>';
        }
        if (view.status === 'error') {
          const hint = IN_STEAM_CLIENT
            ? '请先在本客户端内置浏览器打开消费历史页，等待列表加载完成后返回本页点击「重新读取缓存」。'
            : '请确认弹出的消费记录页已登录 Steam 且能正常显示表格。';
          return '<div class="syr-card"><div class="syr-spend-wait">' + esc(view.message || '没有读取到消费记录。')
            + '<br>' + esc(hint) + '</div></div>';
        }
        if (view.currencies.length) {
          return '<div class="syr-card"><div class="syr-spend-wait">当前币种暂无可汇总的消费记录，可在上方切换其他币种。</div></div>';
        }
        return '<div class="syr-card"><div class="syr-spend-wait">该账号暂无可汇总的消费记录。</div></div>';
      }
      const spend = view.spend;
      const cur = spend.primaryCurrency;
      const all = String(view.spendYear) === 'all';
      const row = Report.spendYearRow(spend, view.spendYear);
      if (!row) {
        return '<div class="syr-card"><div class="syr-spend-wait">' + esc(view.spendYear) + ' 年没有消费记录。'
          + '<br><button type="button" class="syr-spend-link" data-spend-all="1">查看全部年度</button></div></div>';
      }
      const hero = all
        ? heroCard('#5b89d6', '#9b72cb', 'wallet', moneyHtml(row.spend, cur.symbol), '累计支出', '覆盖 ' + Report.formatInt(row.years) + ' 年 · 年均 ' + moneyHtml(row.avgYear, cur.symbol))
          + heroCard('#f2b84b', '#d96570', 'coin', moneyHtml(row.income, cur.symbol), '收入合计', '退款 / 充值 / 卖出')
          + heroCard('#34a853', '#5b89d6', 'receipt', moneyHtml(row.net, cur.symbol), '净支出', '支出减去收入')
          + heroCard('#9b72cb', '#d96570', 'clock', row.peakYear ? String(row.peakYear.year) : '—', '最高年度', row.peakYear ? moneyHtml(row.peakYear.spend, cur.symbol) : '暂无')
        : heroCard('#5b89d6', '#9b72cb', 'wallet', moneyHtml(row.spend, cur.symbol), row.year + ' 年支出', Report.formatInt(row.count) + ' 笔 · 活跃 ' + Report.formatInt(row.activeMonths) + ' 月')
          + heroCard('#f2b84b', '#d96570', 'coin', moneyHtml(row.income, cur.symbol), '收入', '退款 / 充值 / 卖出')
          + heroCard('#34a853', '#5b89d6', 'receipt', moneyHtml(row.net, cur.symbol), '净支出', '支出减去收入')
          + heroCard('#9b72cb', '#d96570', 'coin', row.items[0] ? moneyHtml(row.items[0].amount, cur.symbol) : '—', '最大单笔', row.items[0] ? row.items[0].name : '暂无记录');
      const foot = '<p class="syr-foot">消费数据来自 Steam 消费历史页；当前统计币种 '
        + esc(cur.symbol + ' ' + cur.id)
        + (spend.skipped ? '，其他币种 ' + Report.formatInt(spend.skipped) + ' 笔未合并（可在上方切换）' : '')
        + '。退款、充值、市场卖出计入收入，不冲抵支出。</p>';
      if (all) {
        return '<div class="syr-hero syr-spend-hero">' + hero + '</div>'
          + '<div class="syr-grid"><div class="syr-col">' + yearBars(spend, cur) + itemsBlock(row, cur, true) + '</div>'
          + '<div class="syr-col">'
          + catBlock('支出构成', row.catRows, cur, '', '暂无支出记录')
          + catBlock('收入构成', row.incomeRows, cur, '', '暂无收入记录')
          + '</div></div>' + foot;
      }
      return '<div class="syr-hero syr-spend-hero">' + hero + '</div>'
        + '<div class="syr-grid"><div class="syr-col">' + monthBlock(row, cur) + itemsBlock(row, cur, false) + '</div>'
        + '<div class="syr-col">'
        + catBlock('支出构成', row.catRows, cur, '退款、充值、市场卖出计入收入，不冲抵支出。', '暂无支出记录')
        + catBlock('收入构成', row.incomeRows, cur, '', '暂无收入记录')
        + compareBlock(spend, row, cur)
        + '</div></div>' + foot;
    }

    function render() {
      if (view.mode === 'spend' && bodyEl) {
        bodyEl.innerHTML = statusHtml() + currencyBarHtml() + contentHtml();
      } else if (view.mode === 'license' && licenseBodyEl) {
        licenseBodyEl.innerHTML = licenseStatusHtml() + licenseContentHtml();
      } else if (view.mode === 'awards' && awardsBodyEl) {
        awardsBodyEl.innerHTML = awardsStatusHtml() + awardsContentHtml();
        // hero 数字用了 countHtml（初始为 0）：mount 时的 animate 只盖回顾视图，这里要自己点火。
        const counts = awardsBodyEl.querySelectorAll('[data-count]');
        if (REDUCED) counts.forEach(countUp);
        else requestAnimationFrame(() => counts.forEach(countUp));
      }
      setTitle();
    }

    function setMode(mode) {
      const next = resolveView(mode, IN_STEAM_CLIENT);
      const changed = view.mode !== next;
      view.mode = next;
      const spend = view.mode === 'spend';
      const license = view.mode === 'license';
      const awards = view.mode === 'awards';
      root.classList.toggle('syr-spend-mode', spend);
      if (reviewEl) reviewEl.hidden = spend || license || awards;
      if (bodyEl) bodyEl.hidden = !spend;
      if (licenseBodyEl) licenseBodyEl.hidden = !license;
      if (awardsBodyEl) awardsBodyEl.hidden = !awards;
      if (tipEl) tipEl.hidden = !spend;
      root.querySelectorAll('.syr-view-btn').forEach((btn) => {
        const on = btn.getAttribute('data-view') === view.mode;
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      setTitle();
      renderNav();
      render();
      if (changed) {
        const scrollEl = root.querySelector('.syr-scroll');
        if (scrollEl) scrollEl.scrollTop = 0;
      }
      if (spend && !view.spend && view.status !== 'loading') {
        // 直接在点击事件里调用，保证 window.open 仍处于用户手势内。
        refresh(false);
      }
      if (license && view.license.status === 'idle') {
        licenseRefresh(false);
      }
      if (awards && view.awards.status === 'idle') {
        awardsRefresh(false);
      }
    }

    function summaryText() {
      return Report.spendSummaryText(view.spend, view.spendYear, report.persona);
    }

    function licenseSummary() {
      return Report.licenseSummaryText(view.license.stats, view.license.year, report.persona);
    }

    function exportJson() {
      const data = Report.spendJson(view.spend, view.spendYear, report.persona);
      if (!data) { toast('暂无可导出的消费数据'); return; }
      const filename = 'steam-spend-' + (String(view.spendYear) === 'all' ? 'all' : view.spendYear)
        + '-' + (view.spendCurrency || 'cur')
        + (report.steamid ? '-' + report.steamid : '') + '.json';
      downloadJson(data, filename, '已导出消费 JSON');
    }

    function licenseExport() {
      const data = Report.licenseJson(view.license.stats, view.license.year, report.persona);
      if (!data) { toast('暂无可导出的入库数据'); return; }
      const filename = 'steam-licenses-' + (String(view.license.year) === 'all' ? 'all' : view.license.year)
        + (report.steamid ? '-' + report.steamid : '') + '.json';
      downloadJson(data, filename, '已导出入库 JSON');
    }

    bindYearScroll();

    return {
      view: view,
      setMode: setMode,
      selectYear: selectYear,
      selectCurrency: selectCurrency,
      selectLicenseYear: selectLicenseYear,
      selectAwardsYear: selectAwardsYear,
      awardsRefresh: awardsRefresh,
      awardsSummary: awardsSummary,
      awardsExport: awardsExport,
      refresh: refresh,
      stop: stop,
      focusSource: focusSource,
      licenseRefresh: licenseRefresh,
      licenseStop: licenseStop,
      focusLicenseSource: focusLicenseSource,
      summaryText: summaryText,
      exportJson: exportJson,
      licenseSummary: licenseSummary,
      licenseExport: licenseExport,
    };
  }

  // 年度回顾的增强交互：配色主题、隐私模式、一句话短评轮播、排行条数切换。
  // 与消费/入库视图的 bind 分开，避免改动那两套已稳定的事件链。
  function bindReviewExtras(root, report, nameOf, linerParts, arts, gameRowHtml) {
    const themeBtn = root.querySelector('#syr-theme-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const now = root.getAttribute('data-theme') || 'aurora';
        const index = THEMES.map((t) => t.id).indexOf(now);
        const next = THEMES[(index + 1) % THEMES.length];
        root.setAttribute('data-theme', next.id);
        const label = root.querySelector('#syr-theme-label');
        if (label) label.textContent = next.label;
        pref('theme', next.id);
      });
    }
    const privateBtn = root.querySelector('#syr-private-btn');
    if (privateBtn) {
      privateBtn.addEventListener('click', () => {
        const on = !root.classList.contains('syr-private');
        root.classList.toggle('syr-private', on);
        privateBtn.classList.toggle('on', on);
        privateBtn.textContent = on ? '隐私开' : '隐私关';
        pref('private', on ? '1' : '0');
      });
    }
    const nextBtn = root.querySelector('#syr-liner-next');
    const linerText = root.querySelector('#syr-liner-text');
    if (nextBtn && linerText && linerParts.length > 1) {
      let i = 0;
      nextBtn.addEventListener('click', () => {
        i = (i + 1) % linerParts.length;
        linerText.innerHTML = linerPartsHtml(linerParts[i], nameOf);
      });
    } else if (nextBtn) {
      nextBtn.hidden = true;
    }
    const rankList = root.querySelector('#syr-rank-list');
    root.querySelectorAll('[data-topn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = Math.max(3, Math.min(10, num(btn.getAttribute('data-topn')) || 10));
        root.querySelectorAll('[data-topn]').forEach((b) => b.classList.toggle('on', b === btn));
        pref('topn', n);
        if (!rankList) return;
        rankList.innerHTML = report.games.slice(0, n).map(gameRowHtml).join('')
          || '<p class="syr-note">今年没有可排行的游戏。</p>';
        // 重新填充游戏名（从页面水合的 name 映射）与封面来源，保持与初次渲染一致。
        rankList.querySelectorAll('.syr-fill[data-appid]').forEach((node) => {
          const name = nameOf(node.getAttribute('data-appid'));
          if (name) node.textContent = name;
        });
        rankList.querySelectorAll('.syr-cap[data-appid]').forEach((img) => {
          const src = arts[String(img.getAttribute('data-appid'))];
          if (src && !img.getAttribute('src')) img.setAttribute('src', src);
        });
        rankList.querySelectorAll('.syr-gbar i[data-bar]').forEach((bar) => {
          const target = bar.getAttribute('data-bar');
          bar.style.width = '0';
          requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = target; }));
        });
      });
    });
  }

  function bind(root, fab, report, nameOf, spendCtl) {
    const panel = root.querySelector('#syr-panel');
    root.addEventListener('click', (e) => {
      if (e.target === root) setOpen(root, fab, false);
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    panel.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('.syr-view-btn');
      if (viewBtn) {
        e.preventDefault();
        spendCtl.setMode(viewBtn.getAttribute('data-view'));
        return;
      }
      if (spendCtl.view.mode === 'awards') {
        const awYear = e.target.closest('[data-awards-year]');
        if (awYear) {
          e.preventDefault();
          spendCtl.selectAwardsYear(awYear.getAttribute('data-awards-year'));
          return;
        }
        if (e.target.closest('[data-awards-refresh]')) {
          e.preventDefault();
          spendCtl.awardsRefresh(true);
        }
        return;
      }
      if (spendCtl.view.mode === 'license') {
        const licYear = e.target.closest('[data-license-year]');
        if (licYear) {
          e.preventDefault();
          spendCtl.selectLicenseYear(licYear.getAttribute('data-license-year'));
          return;
        }
        if (e.target.closest('[data-license-refresh]')) {
          e.preventDefault();
          spendCtl.licenseRefresh(true);
          return;
        }
        if (e.target.closest('[data-license-focus]')) {
          e.preventDefault();
          spendCtl.focusLicenseSource();
          return;
        }
        if (e.target.closest('[data-license-stop]')) {
          e.preventDefault();
          spendCtl.licenseStop();
        }
        return;
      }
      if (spendCtl.view.mode !== 'spend') return;
      const curBtn = e.target.closest('[data-spend-cur]');
      if (curBtn) {
        e.preventDefault();
        spendCtl.selectCurrency(curBtn.getAttribute('data-spend-cur'));
        return;
      }
      const yearLink = e.target.closest('[data-spend-year]');
      if (yearLink) {
        e.preventDefault();
        spendCtl.selectYear(yearLink.getAttribute('data-spend-year'));
        return;
      }
      if (e.target.closest('[data-spend-refresh]')) {
        e.preventDefault();
        spendCtl.refresh(true);
        return;
      }
      if (e.target.closest('[data-spend-focus]')) {
        e.preventDefault();
        spendCtl.focusSource();
        return;
      }
      if (e.target.closest('[data-spend-stop]')) {
        e.preventDefault();
        spendCtl.stop();
        return;
      }
      if (e.target.closest('[data-spend-all]')) {
        e.preventDefault();
        spendCtl.selectYear('all');
      }
    });
    root.querySelector('#syr-close').addEventListener('click', () => setOpen(root, fab, false));
    fab.addEventListener('click', () => setOpen(root, fab, true));
    root.querySelector('#syr-copy').addEventListener('click', () => {
      if (spendCtl.view.mode === 'spend') {
        if (!spendCtl.view.spend) { toast('暂无可复制的消费数据'); return; }
        copyText(spendCtl.summaryText(), '已复制消费总结');
        return;
      }
      if (spendCtl.view.mode === 'license') {
        if (!spendCtl.view.license.stats) { toast('暂无可复制的入库数据'); return; }
        copyText(spendCtl.licenseSummary(), '已复制入库总结');
        return;
      }
      if (spendCtl.view.mode === 'awards') {
        const text = spendCtl.awardsSummary();
        if (!text) { toast('暂无可复制的大奖数据'); return; }
        copyText(text, '已复制大奖总结');
        return;
      }
      copyText(Report.summaryText(report, nameOf));
    });
    root.querySelector('#syr-export').addEventListener('click', () => {
      if (spendCtl.view.mode === 'spend') spendCtl.exportJson();
      else if (spendCtl.view.mode === 'license') spendCtl.licenseExport();
      else if (spendCtl.view.mode === 'awards') spendCtl.awardsExport();
      else exportJson(report, nameOf);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root.classList.contains('syr-open')) setOpen(root, fab, false);
    });
  }

  function downloadJson(data, filename, successMessage) {
    let text;
    try {
      text = JSON.stringify(data, null, 2);
    } catch (e) {
      toast('导出失败');
      return;
    }
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(successMessage || '已导出 JSON');
    } catch (e) {
      toast('导出失败');
    }
  }

  // 导出整份年度总结 JSON（schema 见 Report.reportJson），供其他应用分析。
  function exportJson(report, nameOf) {
    let data;
    try {
      data = Report.reportJson(report, nameOf);
    } catch (e) {
      toast('导出失败');
      return;
    }
    downloadJson(data, 'steam-replay-' + report.year + (report.steamid ? '-' + report.steamid : '') + '.json',
      '已导出 ' + report.year + ' 年度总结 JSON');
  }

  function copyText(text, doneText) {
    const done = () => toast(doneText || '已复制年度总结');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
      return;
    }
    fallbackCopy(text, done);
  }

  function fallbackCopy(text, done) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-999px';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败'); }
    area.remove();
  }

  function toast(message) {
    const node = document.getElementById('syr-toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('on');
    setTimeout(() => node.classList.remove('on'), 1600);
  }

  // ===== 账户页缓存模式（方案 B）：用户手动打开 /account/history 或 /account/licenses 时自动解析并写入桥接 IDB =====
  async function captureSpendPage(steamid) {
    const started = Date.now();
    const MAX_MS = BRIDGE_CAPTURE_MAX_MS;
    const MAX_CLICKS = 800;
    let parsed = 0;
    let records = [];
    let primary = '';
    let lastGrow = Date.now();
    let lastClick = 0;
    let waiting = false;
    let clicks = 0;
    let tableSeen = false;
    let lastWrite = 0;
    let lastWriteCount = -1;
    let complete = false;

    const write = (isComplete, force) => {
      const now = Date.now();
      if (!force && now - lastWrite < 1200) return Promise.resolve(false);
      if (!force && records.length === lastWriteCount && !isComplete) return Promise.resolve(false);
      lastWrite = now;
      lastWriteCount = records.length;
      return bridgePut({
        id: bridgeKey('spend', steamid),
        schema: BRIDGE_SCHEMA,
        kind: 'spend',
        steamid: steamid || '',
        ts: now,
        complete: !!isComplete,
        loaded: records.length,
        source: 'steam-replay-dashboard',
        records: records,
      });
    };

    while (Date.now() - started < MAX_MS) {
      const rows = readRows(document);
      if (!tableSeen && document.querySelector('table.wallet_history_table')) tableSeen = true;
      if (!primary && rows.length) primary = detectPrimaryCurrency(rows) || 'CNY';
      if (rows.length < parsed) { parsed = 0; records = []; }
      if (rows.length > parsed) {
        for (let i = parsed; i < rows.length; i += 1) {
          const rec = parseRow(rows[i], primary || 'CNY');
          if (rec) records.push(rec);
        }
        parsed = rows.length;
        lastGrow = Date.now();
        waiting = false;
        write(false, false).catch(() => {});
      }
      const btn = document.querySelector('#load_more_button');
      const usable = !!(btn && btn.offsetParent !== null && !btn.disabled && btn.style.display !== 'none');
      const nowMs = Date.now();
      if (waiting) {
        if (nowMs - lastClick > 8000) { complete = true; break; }
      } else if (usable && rows.length > 0) {
        if (nowMs - lastClick > 800) {
          if (clicks >= MAX_CLICKS) break;
          try { btn.click(); } catch (e) { /* 下轮再试 */ }
          clicks += 1;
          lastClick = nowMs;
          lastGrow = nowMs;
          waiting = true;
        }
      } else if (rows.length > 0 && nowMs - lastGrow > 1600) {
        complete = true;
        break;
      } else if (tableSeen && rows.length === 0 && nowMs - started > 20000) {
        complete = true;
        break;
      } else if (!tableSeen && nowMs - started > 30000) {
        break;
      }
      await sleep(350);
    }
    if (records.length || complete) await write(complete, true);
  }

  function readLicenseTotalCount() {
    try {
      const el = document.querySelector('.license_paginator_ctn span') || document.querySelector('.license_paginator_ctn');
      const m = String(el ? el.textContent : '').match(/共\s*(\d+)\s*个/);
      return m ? Number(m[1]) : 0;
    } catch (e) { return 0; }
  }

  async function captureLicensePage(steamid) {
    const started = Date.now();
    const MAX_MS = BRIDGE_CAPTURE_MAX_MS;
    const records = [];
    const seen = {};
    let complete = false;

    const write = (isComplete, force) => {
      const now = Date.now();
      if (!force && now - lastWrite < 1200) return Promise.resolve(false);
      if (!force && records.length === lastWriteCount && !isComplete) return Promise.resolve(false);
      lastWrite = now;
      lastWriteCount = records.length;
      return bridgePut({
        id: bridgeKey('license', steamid),
        schema: BRIDGE_SCHEMA,
        kind: 'license',
        steamid: steamid || '',
        ts: now,
        complete: !!isComplete,
        loaded: records.length,
        source: 'steam-replay-dashboard',
        records: records.slice(),
      });
    };
    let lastWrite = 0;
    let lastWriteCount = -1;

    // 首选同源 fetch 分页：从第 1 页重新拉取，沿 a.license_paginator_next 链翻到底。
    // 不依赖 DOM（页面里许可分类器会恢复缓存 / 注入自己的「显示全部」按钮，避免互相干扰）。
    let fetched = false;
    try {
      let href = location.href;
      let pages = 0;
      let more = true;
      let rawSeen = 0;
      let totalKnown = 0;
      while (href && pages < 600 && Date.now() - started < MAX_MS) {
        const res = await fetch(href, { credentials: 'include' });
        if (!res.ok) break;
        const html = await res.text();
        if (!totalKnown) {
          const tm = html.match(/共\s*(\d+)\s*个/);
          if (tm) totalKnown = Number(tm[1]) || 0;
        }
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const pageRows = readLicenseRows(doc);
        if (!pageRows || !pageRows.length) { more = false; break; }
        fetched = true;
        rawSeen += pageRows.length;
        const result = ingestLicenseRows(pageRows, records, seen);
        if (result.added) write(false, false).catch(() => {});
        pages += 1;
        if (totalKnown > 0 && rawSeen >= totalKnown) { more = false; break; }
        const n = doc.querySelector('a.license_paginator_next');
        const nRaw = n ? String(n.getAttribute('href') || '').replace(/&amp;/g, '&') : '';
        let nHref = '';
        try { nHref = nRaw ? new URL(nRaw, href).href : ''; } catch (e) { nHref = ''; }
        if (!nHref || nHref.split('#')[0] === href.split('#')[0]) { more = false; break; }
        href = nHref;
        await sleep(150);
      }
      if (fetched) {
        // Steam 分页器返回的「共 N 个」会把不可见/隐藏许可也计入总数，不能作为完整度硬标准；
        // 以翻页链正常结束为准，并把当前 DOM 表（许可分类器可能已恢复的缓存行）合并进来补齐更早许可。
        const domRows = readLicenseRows(document);
        if (domRows && domRows.length) {
          const merged = ingestLicenseRows(domRows, records, seen);
          if (merged.added) write(false, false).catch(() => {});
        }
        complete = !more && Date.now() - started < MAX_MS;
        if (records.length || complete) { await write(complete, true); return; }
      }
    } catch (e) { /* fetch 失败走 DOM 回退 */ }

    // DOM 回退：新版 Steam「显示全部」分批追加（排除许可分类器自己注入的按钮）/ 旧版 load_more_buttons。
    // 回退路径用 DOM 行数 + 分页器总数判断完整度，避免把分类器恢复中的中间态误标为完整。
    let tableSeen = false;
    let showAllClicked = false;
    let lastRowCount = -1;
    let lastGrowthAt = Date.now();
    while (Date.now() - started < 30000) {
      if (readLicenseRows(document)) break;
      await sleep(400);
    }
    while (Date.now() - started < MAX_MS) {
      const rows = readLicenseRows(document);
      if (!rows) {
        if (tableSeen || Date.now() - started > 30000) break;
        await sleep(500);
        continue;
      }
      tableSeen = true;
      const totalCount = readLicenseTotalCount();
      if (rows.length !== lastRowCount) {
        lastRowCount = rows.length;
        lastGrowthAt = Date.now();
        const result = ingestLicenseRows(rows, records, seen);
        if (result.added) write(false, false).catch(() => {});
      }
      if (totalCount > 0 && rows.length >= totalCount) { complete = true; break; }
      const showAllBtn = Array.prototype.slice.call(document.querySelectorAll('button.pager-btn[data-action="showAll"]'))
        .filter((b) => !b.closest('#steam-license-filter'))[0] || null;
      if (showAllBtn) {
        if (!showAllClicked) {
          showAllClicked = true;
          try { showAllBtn.click(); } catch (e) { /* ignore */ }
          lastGrowthAt = Date.now();
        }
        if (Date.now() - lastGrowthAt > 30000) {
          complete = !(totalCount > 0 && rows.length < totalCount);
          break;
        }
        await sleep(500);
        continue;
      }
      const moreBtn = document.querySelector('#load_more_buttons, .load_more_buttons');
      if (moreBtn && !moreBtn.disabled) {
        try { moreBtn.click(); } catch (e) { /* ignore */ }
        lastGrowthAt = Date.now();
        await sleep(1200);
        continue;
      }
      if (Date.now() - lastGrowthAt > 30000) {
        complete = !(totalCount > 0 && rows.length < totalCount);
        break;
      }
      await sleep(500);
    }
    if (records.length || complete) await write(complete, true);
  }

  async function runAccountBridgeCapture() {
    const kind = accountPageKind();
    if (!kind) return;
    const steamid = detectAccountSteamId();
    if (kind === 'spend') await captureSpendPage(steamid);
    else if (kind === 'license') await captureLicensePage(steamid);
  }

  function boot(tries) {
    if (accountPageKind()) {
      runAccountBridgeCapture().catch((e) => console.warn('[syr][bridge] 账户页缓存失败', e));
      return;
    }
    try {
      const page = readPage();
      if (!page) {
        if (tries < 40) setTimeout(() => boot(tries + 1), 250);
        else window.__SYR_LOCK__ = false;
        return;
      }
      mount(Report.buildReport(page.replay, page.ctx), page.lang);
    } catch (e) {
      window.__SYR_LOCK__ = false;
      console.error('[syr]', e);
    }
  }

  boot(0);
})();
