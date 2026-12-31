// ==UserScript==
// @name         Better_SEE_Inventory
// @namespace    https://scriptcat.org/zh-CN/users/222033
// @version      1.2.2
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22128%22%20height%3D%22128%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23203c59%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23081426%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22top%22%20x2%3D%221%22%20y2%3D%22.65%22%3E%3Cstop%20stop-color%3D%22%23f1ffff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2363eeff%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22url(%23bg)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20stroke%3D%22%23398aff%22%20d%3D%22m10%2041%2022%2012%2022-12%22%2F%3E%3Cpath%20stroke%3D%22%2328cbff%22%20d%3D%22m10%2031%2022%2012%2022-12%22%2F%3E%3C%2Fg%3E%3Cpath%20fill%3D%22url(%23top)%22%20d%3D%22M32%207%2042%2012.5%2032%2018%2022%2012.5ZM19%2014%2029%2019.5%2019%2025%209%2019.5ZM45%2014%2055%2019.5%2045%2025%2035%2019.5ZM32%2021%2042%2026.5%2032%2032%2022%2026.5Z%22%2F%3E%3C%2Fsvg%3E
// @description  延续了 Steam Economy Enhancer 的经典功能与操作习惯，重新设计了库存页面的布局与交互方式，在保留 Steam 原生视觉风格的同时，让库存管理更加直观、高效。
// @match        *://steamcommunity.com/id/*/inventory*
// @match        *://steamcommunity.com/profiles/*/inventory*
// @grant        none
// @run-at       document-idle
// @license MIT
// ==/UserScript==

(function () {
  "use strict";

/* 界面文案集中表 */
var TEXT = {
  switchAppTitle: "切换应用",
  searchPlaceholder: "搜索",
  clearTitle: "清除",
  empty: "没有符合筛选条件的物品",
  filterCatsLabel: "筛选项类目",
  filterActiveLabel: "已生效的筛选条件",
  filterClear: "清除",
  filterClearAll: "清除全部",
  filterLocate: "定位到 ",
  filterRemove: "移除 ",
  filterZeroHint: "当前条件下无匹配",
  filterLoading: "正在读取全部库存以构建筛选项",
  filterReadyPrefix: "筛选项已就绪，共 ",
  filterReadySuffix: " 个类目",
  filterCondition: "条件 ",
  filterOn: " 已启用",
  filterOff: " 已移除",
  filterCleared: "已清除条件",
  filterLocated: "已定位到 ",
  selPrefix: "已选 ",
  selSuffix: " 件",
  selectedCount: function (n) { return "出售选中物品 (" + n + ")"; },
  sellManualCount: function (n) { return "手动出售 " + n + " 件物品"; },
  sellAll: "出售全部物品",
  more: "更多 ▾",
  moreGroup: "聚合展示",
  moreUngroup: "恢复原始展示",
  moreCards: "出售全部卡牌",
  moreCrates: "出售全部箱子",
  moreDup: "出售全部重复物品",
  moreGems: "将选中物品转为宝石",
  moreUnpack: "拆开选中补充包",
  moreSelectAll: "全选当前筛选结果",
  moreClearSel: "清空选择",
  moreSettings: "定价与出售设置…",
  setTitle: "定价与出售设置",
  setAlgo: "定价算法",
  setAlgo1: "历史均价与最低挂单取最大",
  setAlgo2: "最低挂单",
  setAlgo3: "最高求购价或最低挂单",
  setAlgo4: "仅历史均价",
  setHistoryHours: "历史均价小时数",
  setOffset: function (s) { return "价格偏移 (" + s + ")"; },
  setIgnoreLowestQ: "低挂单量时采用次低挂单",
  setMinListPrice: function (s) { return "最小上架价 (" + s + ")"; },
  setInventoryPriceLabels: "显示价格角标",
  setQuickSellButtons: "显示快捷出售",
  setNormalPrice: function (s) { return "普通卡牌最低 / 最高 (" + s + ")"; },
  setFoilPrice: function (s) { return "闪亮卡牌最低 / 最高 (" + s + ")"; },
  setMiscPrice: function (s) { return "其他物品最低 / 最高 (" + s + ")"; },
  setSaved: "设置已保存",
  setRangeError: "最低价不能高于最高价",
  moreReload: "重新加载库存",
  pagerJumpLabel: "跳转到指定页",
  pagerGo: "前往",
  pagerFirst: "首页",
  pagerPrev: "上一页",
  pagerNext: "下一页",
  pagerLast: "尾页",
  pagerPagePrefix: "第 ",
  pagerMid: " 页，共 ",
  pagerSuffix: " 页",
  tabNative: "物品信息",
  tabMarket: "市场信息",
  marketSub: "Steam 社区市场",
  statusFree: "可上架",
  statusListed: "在市场中",
  statusProtected: "交易保护",
  statusUntradable: "不可交易/出售",
  statLowest: "最低在售价",
  statHighest: "最高求购价",
  statAvg: function (h) { return "近 " + h + " 小时均价"; },
  statVol: "24h 成交量",
  sparkTitle: "价格走势 · 近 30 天",
  ordersTitle: "买卖订单",
  ordersSell: "出售",
  ordersBuy: "购买",
  quickSell: "快捷出售",
  sellBoxTitle: "出售操作",
  customPriceLabel: "自定义售价",
  netReceived: "到手 ",
  listAction: "上架出售",
  modalTitleManualSell: "手动出售多个物品",
  logTitle: "操作日志",
  logClear: "清空",
  logNoItems: "这些物品无法上架到社区市场",
  logPriceUnavailable: "行情获取失败或无有效价格，已跳过",
  logIgnoredPrice: "低于最小上架价，已跳过",
  logPriceInfo: function (buyer, net) { return "挂单价格 " + buyer + "，实际收到 " + net; },
  logListed: function (info) { return "已上架，" + info; },
  logFailed: function (info, msg) { return "未能上架（" + info + "）" + (msg ? "：" + msg : ""); },
  logPending: function (info) { return "待确认（" + info + "）"; },
  logSkipped: function (info) { return "未执行（" + info + "）"; },
  logFinished: function (n) { return "处理完成，共 " + n + " 件"; },
  logTotal: function (buyer, net) { return "总计挂单价格 " + buyer + "，实际收到 " + net; },
  logPendingTotal: function (n, buyer, net) { return "待确认 " + n + " 件 · 挂单价格 " + buyer + "，实际收到 " + net; },
  modalTitleSellPricing: "出售物品 · 定价",
  modalTitleSellConfirm: "出售物品",
  modalTitleSellResult: "出售结果",
  colQty: "数量",
  colOwned: "拥有",
  colName: "名称",
  colPriceDual: "买方支付 / 您将收到",
  labelBuyer: "买方支付",
  labelReceive: "您将收到",
  totalReceived: "您总计收到 ",
  confirmTotalPrefix: "共 ",
  confirmTotalMid: " 件 · 您将收到 ",
  btnCancel: "取消",
  btnNext: "下一步",
  btnBack: "返回修改",
  btnConfirm: "确认",
  btnClose: "关闭",
  resultWaiting: "等待",
  resultRunning: "处理中",
  resultDone: "完成",
  resultFailed: "失败",
  resultPending: "待确认",
  resultSkipped: "未执行",
  resultSumDone: "完成 ",
  resultSumFail: "失败 ",
  resultSumPending: "待确认 ",
  resultSumSkipped: "未执行 ",
  cardTypeKeyword: "卡牌",
  toastNotSelectable: "该物品不可选中",
  toastExclusive: "不可同时选中",
  toastNoItems: "没有可操作的物品",
  toastInventoryFailed: "库存加载失败",
  dash: "—",
  titleProtectUntil: "交易保护至 ",
  titleProtected: "交易保护",
  titleUntradable: "不可交易 / 出售",
  titleListed: "在市场中",
  titleFree: "无保护 · 可上架",
  badgeProtected: "保护 ",
  badgeUntradable: "不可交易",
  badgeListed: "在市场中",
  badgeGroupListed: "挂单"
};

var STATUS = { FREE: "free", LISTED: "listed", PROTECTED: "protected", UNTRADABLE: "untradable" };

var CONFIG = {
  perPage: 25,
  inventoryCount: 1000,
  lazyBatchCount: 100,
  requestTimeout: 15000,
  longRequestTimeout: 20000,
  retryDelay: 900,
  retryMax: 4,
  quoteConcurrency: 3,
  quoteIntervalMs: 1000,
  quoteIntervalMax: 8000,
  quoteCooldownMs: 5000,
  quoteCooldownMax: 60000,
  quoteRetryMax: 3,
  tileQuoteDelayMin: 1000,
  tileQuoteDelayMax: 1500,
  tileQuoteRetryDelayMin: 1000,
  tileQuoteRetryDelayMax: 1500,
  sellDelayMin: 1000,
  sellDelayMax: 1500,
  minListPrice: 0.03,
  listingConcurrency: 3
};

var FALLBACK_ICON = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#2b2f34"/>' +
  '<circle cx="48" cy="44" r="22" fill="#3a424d" stroke="#66c0f4" stroke-opacity=".35"/>' +
  '<text x="48" y="50" text-anchor="middle" fill="#8f98a0" font-size="14" font-family="Arial">?</text></svg>'
);

var ICON_BASE = "https://community.steamstatic.com/economy/image/";
var STEAM_ID_FALLBACK = "";

/* 定价与出售设置（键名与 SEE 设置项一致，只保留本脚本实际生效的项） */
var SETTINGS_KEY = "sih_settings_v2";
var SETTINGS_DEFAULTS = {
  PRICE_ALGORITHM: 1,
  PRICE_HISTORY_HOURS: 12,
  PRICE_OFFSET: 0.00,
  PRICE_IGNORE_LOWEST_Q: 1,
  PRICE_MIN_LIST_PRICE: 0.03,
  INVENTORY_PRICE_LABELS: 1,
  QUICK_SELL_BUTTONS: 1
};
var SETTINGS_RULES = {
  PRICE_ALGORITHM: { min: 1, max: 4, int: 1 },
  PRICE_HISTORY_HOURS: { min: 0, max: 8760, int: 1 },
  PRICE_OFFSET: { min: -1000, max: 1000 },
  PRICE_MIN_LIST_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MIN_NORMAL_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MAX_NORMAL_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MIN_FOIL_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MAX_FOIL_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MIN_MISC_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 },
  MAX_MISC_PRICE: { min: 0, max: Number.MAX_SAFE_INTEGER / 100 }
};

function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
  });
}

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

function roundMoney(v) { return Math.round(Number(v) * 100) / 100; }

function setText(el, s) { if (el) el.textContent = String(s == null ? "" : s); }

function parseIntSafe(v, d) {
  var n = parseInt(v, 10);
  return isFinite(n) ? n : d;
}

function pad2(n) { return (n < 10 ? "0" : "") + n; }

function formatDateTime(unixSeconds) {
  var d = new Date(unixSeconds * 1000);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function isAbortError(err) {
  return !!(err && (err.name === "AbortError" || (err.message && /aborted/i.test(err.message))));
}

function toast(msg) {
  var root = document.getElementById("tabcontent_inventory") || document.body;
  var el = document.getElementById("sih-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "sih-toast";
    root.appendChild(el);
  }
  el.textContent = String(msg == null ? "" : msg);
  el.classList.add("show");
  clearTimeout(el._sihTimer);
  el._sihTimer = setTimeout(function () { el.classList.remove("show"); }, 3200);
}

/* 货币与手续费模型：与 Steam 页面自带的 ToValidMarketPrice / CalculateFee / GetTotalWithFees / GetItemPriceFromTotal 保持一致 */
var CURRENCY_SYMBOLS = { 1: "$", 2: "£", 3: "€", 23: "¥" };

var WALLET = {
  currencyId: 23,
  country: "CN",
  ppct: 0.10,
  spct: 0.05,
  increment: 1,
  floor: 1,
  tradeMax: 0,
  symbol: "¥"
};

function initWallet() {
  var w = (typeof window !== "undefined" && window.g_rgWalletInfo) || null;
  if (!w) return;
  var cur = parseIntSafe(w.wallet_currency, 23);
  WALLET.currencyId = cur;
  WALLET.country = String(w.wallet_country || "CN");
  var ppct = parseFloat(w.wallet_publisher_fee_percent_default);
  if (isFinite(ppct)) WALLET.ppct = ppct;
  var spct = parseFloat(w.wallet_fee_percent);
  if (isFinite(spct)) WALLET.spct = spct;
  var inc = parseIntSafe(w.wallet_currency_increment, 1);
  WALLET.increment = inc > 0 ? inc : 1;
  var floor = parseIntSafe(w.wallet_market_minimum, parseIntSafe(w.wallet_fee_minimum, 1));
  WALLET.floor = floor > 0 ? floor : 1;
  WALLET.tradeMax = Math.max(0, parseIntSafe(w.wallet_trade_max_balance, 0));
  WALLET.symbol = resolveCurrencySymbol(cur);
  if (typeof SETTINGS !== "undefined") applyWalletSettings(SETTINGS);
}

function resolveCurrencySymbol(currencyId) {
  if (CURRENCY_SYMBOLS[currencyId]) return CURRENCY_SYMBOLS[currencyId];
  try {
    if (typeof window !== "undefined" && typeof window.GetCurrencySymbol === "function" && typeof window.GetCurrencyCode === "function") {
      var sym = String(window.GetCurrencySymbol(window.GetCurrencyCode(currencyId)) || "").trim();
      if (sym && !/^\d+$/.test(sym)) return sym;
    }
  } catch (e) { /* ignore */ }
  return "";
}

/* 与 Steam ToValidMarketPrice 相同：不低于市场最低价，按货币步进取整 */
function toValidPrice(n) {
  var floor = WALLET.floor;
  var inc = WALLET.increment;
  if (n <= floor) return floor;
  if (n <= inc) return inc;
  if (inc > 1) {
    var d = n / inc;
    var sign = d < 0 ? -1 : 1;
    d = (sign * Math.floor(Math.abs(d) + 0.5)) * inc;
    return d;
  }
  return n;
}

function calcFee(base, pct) {
  if (pct > 0) return toValidPrice(Math.floor(base * pct));
  return 0;
}

/* 卖方实收 → 买方支付（Steam GetTotalWithFees） */
function totalWithFees(baseCents) {
  var base = toValidPrice(baseCents);
  return base + calcFee(baseCents, WALLET.ppct) + calcFee(baseCents, WALLET.spct);
}

/* 买方支付 → 卖方实收（Steam GetItemPriceFromTotal） */
function priceFromTotal(totalCents) {
  var ppct = WALLET.ppct;
  var spct = WALLET.spct;
  var inc = WALLET.increment;
  var floor = WALLET.floor;
  var guess = Math.floor(totalCents / (1.0 + ppct + spct));
  var maxBase = totalCents - (2 * floor);
  var base = toValidPrice(Math.min(guess, maxBase));
  for (var i = 0; i < 3; i++) {
    var calc = totalWithFees(base);
    if (calc === totalCents) return base;
    if (calc < totalCents) base += inc;
    else { base -= inc; break; }
  }
  return Math.max(floor, base);
}

function minBuyerCents() { return totalWithFees(1); }

function centsFromMoney(v) {
  var n = Number(v);
  if (!isFinite(n)) return 0;
  return Math.max(0, Math.round(n * 100));
}

function netCentsFromBuyer(buyerCents) { return priceFromTotal(Math.max(0, Math.round(buyerCents))); }

function buyerCentsFromNet(netCents) { return totalWithFees(Math.max(WALLET.floor, Math.round(netCents))); }

function minBuyerYuan() { return minBuyerCents() / 100; }

/* 按实际到手价反推可达的买方价格，跨过手续费产生的空档。 */
function walletPriceBoundary(cents, up) {
  var floor = minBuyerCents(), inc = WALLET.increment;
  var units = Math.max(0, cents - floor) / inc;
  var target = floor + (up ? Math.ceil(units) : Math.floor(units)) * inc;
  for (var i = 0; i < 100 && target >= floor; i++) {
    if (buyerCentsFromNet(netCentsFromBuyer(target)) === target) return target;
    target += up ? inc : -inc;
  }
  return up ? Number.MAX_SAFE_INTEGER : floor;
}

function walletMaxBuyerCents() {
  return walletPriceBoundary(WALLET.tradeMax || 10000000, false);
}

function netYuanFromBuyerYuan(buyerYuan) { return netCentsFromBuyer(centsFromMoney(buyerYuan)) / 100; }

function buyerYuanFromNetYuan(netYuan) { return buyerCentsFromNet(centsFromMoney(netYuan)) / 100; }

function fmtCents(cents) {
  return WALLET.symbol + (Math.max(0, Math.round(cents)) / 100).toFixed(2);
}

function fmtMoney(yuan) {
  return WALLET.symbol + (Number(yuan) || 0).toFixed(2);
}

function getSessionId() {
  try {
    if (typeof window !== "undefined" && window.g_sessionID) return String(window.g_sessionID);
  } catch (e) { /* ignore */ }
  var meta = document.querySelector('meta[name="sessionid"]');
  if (meta && meta.content) return meta.content;
  var m = String(document.cookie || "").match(/(?:^|;\s*)sessionid=([^;]+)/);
  if (m) return decodeURIComponent(m[1]);
  try {
    var html = document.documentElement ? document.documentElement.innerHTML : "";
    var m2 = html.match(/g_sessionID\s*=\s*["']([0-9a-f]+)["']/i) || html.match(/"sessionid"\s*:\s*"([0-9a-f]+)"/i);
    if (m2) return m2[1];
  } catch (e) { /* ignore */ }
  return "";
}

function ownInventory() {
  var user = window.g_ActiveUser && window.g_ActiveUser.strSteamId;
  var login = String(window.g_steamID || "");
  var profile = location.pathname.match(/^\/profiles\/(\d+)\//);
  if (!login || window.g_bViewingOwnProfile === false || (profile && profile[1] !== login)) return false;
  return user ? String(user) === login : window.g_bViewingOwnProfile === true;
}

function getSteamId() {
  try {
    if (typeof window !== "undefined" && window.g_steamID) return String(window.g_steamID);
  } catch (e) { /* ignore */ }
  try {
    var pd = typeof window !== "undefined" ? window.g_rgProfileData : null;
    if (pd && pd.steamid) return String(pd.steamid);
  } catch (e2) { /* ignore */ }
  try {
    var m = String(location.pathname || "").match(/^\/(?:id|profiles)\/([^/]+)/);
    if (m) {
      var id = decodeURIComponent(m[1]);
      if (/^\d{17}$/.test(id)) return id;
    }
  } catch (e3) { /* ignore */ }
  return STEAM_ID_FALLBACK || "";
}

function currentLang() {
  try {
    if (typeof window !== "undefined" && window.g_strLanguage) return String(window.g_strLanguage);
  } catch (e) { /* ignore */ }
  return "schinese";
}

var state = {
  appid: "",
  items: [],
  itemById: new Map(),
  inventoryDone: false,
  invLoaded: 0,
  invExpected: 0,
  totalCount: 0,
  loading: false,
  pageLoading: false,
  query: "",
  tagFilters: {},
  activeCat: "",
  advanced: false,
  tab: "native",
  grouped: false,
  grouping: false,
  page: 1,
  maxPage: 1,
  perPage: CONFIG.perPage,
  activeId: null,
  selected: new Set(),
  lastSelIndex: -1,
  pinned: false,
  modal: {
    items: [],
    running: false,
    kind: ""
  },
  locks: {
    assets: new Set()
  }
};

var pageUnits = [];
var submittedKeys = new Set();
var quoteCache = new Map();
var marketCache = new Map();
var app = {
  bound: false,
  loadCtrl: null,
  loadSeq: 0,
  observer: null,
  marketListener: null,
  quoteJob: 0,
  inv: null,
  filterDefs: null,
  filterDefsJob: null,
  filterDefsComplete: false,
  progress: {
    token: 0,
    show: false,
    invLoaded: 0,
    invExpected: 0
  }
};

/* ---------- 定价与出售设置：localStorage 持久化，三类物品的默认区间随钱包变化 ---------- */
function sanitizeSetting(key, value, fallback) {
  if (typeof SETTINGS_RULES[key] === "undefined") {
    return (value === 1 || value === true || value === "1") ? 1 : 0;
  }
  var n = Number(value);
  if (!isFinite(n)) return fallback;
  var rule = SETTINGS_RULES[key];
  n = Math.min(rule.max, Math.max(rule.min, n));
  return rule.int ? Math.round(n) : roundMoney(n);
}

// 仅未保存过的区间端点跟随钱包，保留用户明确设置的金额。
var defaultRangeKeys = new Set();
["NORMAL", "FOIL", "MISC"].forEach(function (type) {
  defaultRangeKeys.add("MIN_" + type + "_PRICE");
  defaultRangeKeys.add("MAX_" + type + "_PRICE");
});

function updateRangeDefaults(values) {
  var min = minBuyerYuan(), max = walletMaxBuyerCents() / 100;
  defaultRangeKeys.forEach(function (key) {
    SETTINGS_DEFAULTS[key] = key.startsWith("MIN_") ? min : max;
    if (values) values[key] = SETTINGS_DEFAULTS[key];
  });
}

updateRangeDefaults();

function applyWalletSettings(values) {
  var signature = [WALLET.currencyId, WALLET.increment, WALLET.floor, WALLET.tradeMax, WALLET.ppct, WALLET.spct].join("|");
  if (values.walletRules === signature) return;
  Object.defineProperty(values, "walletRules", { value: signature, configurable:true });
  updateRangeDefaults(values);
  var max = walletMaxBuyerCents();
  values.PRICE_MIN_LIST_PRICE = walletPriceBoundary(centsFromMoney(values.PRICE_MIN_LIST_PRICE), true) / 100;
  ["NORMAL", "FOIL", "MISC"].forEach(function (type) {
    var lo = "MIN_" + type + "_PRICE", hi = "MAX_" + type + "_PRICE";
    values[lo] = walletPriceBoundary(centsFromMoney(values[lo]), true) / 100;
    values[hi] = Math.min(max, walletPriceBoundary(centsFromMoney(values[hi]), false)) / 100;
  });
  CONFIG.minListPrice = values.PRICE_MIN_LIST_PRICE;
}

var SETTINGS = (function () {
  var out = {};
  Object.keys(SETTINGS_DEFAULTS).forEach(function (k) { out[k] = SETTINGS_DEFAULTS[k]; });
  try {
    var raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === "object") {
        Object.keys(SETTINGS_DEFAULTS).forEach(function (k) {
          if (typeof saved[k] !== "undefined") {
            defaultRangeKeys.delete(k);
            out[k] = sanitizeSetting(k, saved[k], out[k]);
          }
        });
        if (saved.PRICE_MIN_LIST_PRICE != null && !saved.inclusiveMinPrice) {
          out.PRICE_MIN_LIST_PRICE = roundMoney(out.PRICE_MIN_LIST_PRICE + 0.01);
        }
      }
    }
  } catch (e) { /* 存储不可用时用默认值 */ }
  CONFIG.minListPrice = out.PRICE_MIN_LIST_PRICE;
  return out;
})();

function getSetting(key) {
  return typeof SETTINGS[key] !== "undefined" ? SETTINGS[key] : SETTINGS_DEFAULTS[key];
}

function saveSettings(patch) {
  var next = {};
  Object.keys(SETTINGS_DEFAULTS).forEach(function (k) { next[k] = SETTINGS[k]; });
  if (patch && typeof patch === "object") {
    Object.keys(SETTINGS_DEFAULTS).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        defaultRangeKeys.delete(k);
        next[k] = sanitizeSetting(k, patch[k], SETTINGS_DEFAULTS[k]);
      }
    });
  }
  applyWalletSettings(next);
  SETTINGS = next;
  CONFIG.minListPrice = SETTINGS.PRICE_MIN_LIST_PRICE;
  try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(Object.assign({ inclusiveMinPrice:true }, SETTINGS))); } catch (e) { /* ignore */ }
  if (typeof renderAll === "function") renderAll();
  return SETTINGS;
}

function httpFetch(url, opts) {
  opts = opts || {};
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, opts.timeout || CONFIG.requestTimeout);
  var external = opts.signal || null;
  var onExternalAbort = function () { ctrl.abort(); };
  if (external) {
    if (external.aborted) ctrl.abort();
    else external.addEventListener("abort", onExternalAbort);
  }
  var init = {
    method: opts.method || "GET",
    credentials: "include",
    headers: opts.headers || {},
    signal: ctrl.signal,
    cache: "no-store"
  };
  if (opts.body !== undefined) init.body = opts.body;
  function cleanup() {
    clearTimeout(timer);
    if (external) external.removeEventListener("abort", onExternalAbort);
  }
  return Promise.resolve().then(function () {
    return fetch(url, init);
  }).then(function (res) {
    cleanup();
    if (!res.ok) {
      var err = new Error("HTTP " + res.status);
      err.status = res.status;
      var retryAfter = 0;
      try {
        if (res.headers && typeof res.headers.get === "function") retryAfter = parseInt(res.headers.get("retry-after"), 10) || 0;
      } catch (e) { retryAfter = 0; }
      if (retryAfter > 0) err.retryAfter = retryAfter;
      throw err;
    }
    return res;
  }, function (err) {
    cleanup();
    throw err;
  });
}

function httpJson(url, opts) { return httpFetch(url, opts).then(function (r) { return r.json(); }); }

/* ---------- 库存（现代接口，逐页拉取；失败回退旧 json 接口） ---------- */
/* 现代接口 descriptions 为数组（键为序号），统一按 classid_instanceid 建索引 */
function mergeDescriptionMap(target, raw) {
  if (!raw) return;
  var list = Array.isArray(raw) ? raw : Object.keys(raw).map(function (k) { return raw[k]; });
  list.forEach(function (d) {
    if (!d) return;
    var key = String(d.classid) + "_" + String(d.instanceid);
    target[key] = d;
  });
}

function inventoryUrl(steamid, appid, contextid, lang, count, startAssetid) {
  var url = "/inventory/" + encodeURIComponent(steamid) + "/" + appid + "/" + contextid +
    "?l=" + encodeURIComponent(lang || "schinese") + "&count=" + count + "&preserve_bbcode=1&raw_asset_properties=1";
  if (startAssetid) url += "&start_assetid=" + encodeURIComponent(startAssetid);
  return url;
}

/* 拉取单个库存分页（count 可调；按 start_assetid 续拉） */
function fetchInventoryPage(steamid, appid, contextid, lang, signal, opts) {
  opts = opts || {};
  var count = parseIntSafe(opts.count, CONFIG.lazyBatchCount) || CONFIG.lazyBatchCount;
  var url = inventoryUrl(steamid, appid, contextid, lang, count, opts.startAssetid || "");
  function fetchWithRetry(u, tries) {
    return httpJson(u, { signal: signal }).then(function (j) {
      if (!j || j.success === false) throw new Error("inventory error");
      return j;
    }).catch(function (err) {
      if (isAbortError(err) || (signal && signal.aborted)) throw err;
      if (tries <= 1) throw err;
      var attempt = CONFIG.retryMax - tries + 1;
      return sleep(CONFIG.retryDelay * attempt).then(function () { return fetchWithRetry(u, tries - 1); });
    });
  }
  return fetchWithRetry(url, CONFIG.retryMax).then(function (j) {
    var raw = j.assets || {};
    var list = Array.isArray(raw) ? raw : Object.keys(raw).map(function (k) { return raw[k]; });
    var assets = list.filter(function (a) { return a && a.assetid; });
    var descriptions = {};
    mergeDescriptionMap(descriptions, j.descriptions || {});
    var total = parseIntSafe(j.total_inventory_count, assets.length) || assets.length;
    var more = !!(j.more_items && j.last_assetid && assets.length);
    return {
      assets: assets,
      descriptions: descriptions,
      total: total,
      more: more,
      lastAssetid: more ? String(j.last_assetid) : ""
    };
  });
}

/* ---------- 上架 ---------- */
function postSellItem(params) {
  var body = "sessionid=" + encodeURIComponent(getSessionId()) +
    "&appid=" + encodeURIComponent(params.appid) +
    "&contextid=" + encodeURIComponent(params.contextid) +
    "&assetid=" + encodeURIComponent(params.assetid) +
    "&amount=" + encodeURIComponent(params.amount || 1) +
    "&price=" + encodeURIComponent(params.priceCents);
  return httpJson("/market/sellitem/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "x-requested-with": "XMLHttpRequest"
    },
    body: body,
    timeout: CONFIG.longRequestTimeout
  });
}

function boolFlag(v) {
  return v === true || v === 1 || v === "1" || v === "true";
}

function iconUrl(url) {
  if (!url) return FALLBACK_ICON;
  if (/^https?:\/\//i.test(url)) return url;
  if (/^data:image\//i.test(url)) return url;
  return ICON_BASE + url + "/96fx96f";
}

function descriptionsText(list) {
  var out = [];
  (list || []).forEach(function (p) { if (p && p.value) out.push(String(p.value)); });
  return out.join(" ");
}

function parseProtectUnix(ownerDescriptions) {
  var text = descriptionsText(ownerDescriptions);
  var m = text.match(/\[date\](\d+)\[\/date\]/);
  if (m) return parseIntSafe(m[1], 0);
  return 0;
}

function hasProtectText(descriptions, ownerDescriptions) {
  var text = descriptionsText(descriptions) + " " + descriptionsText(ownerDescriptions);
  return /交易保护|trade protected/i.test(text);
}

/* 原生 CInventory.AddInventoryData 拿到库存响应后，会按描述属性向 tags 追加 misc 类目标准标签。
   这些标签是原生高级筛选「杂项」类目的唯一来源，定义全部读取页面原生常量，不自定义条件。 */
function nativeStandardTags(desc) {
  if (!desc) return [];
  var out = [];
  function push(tag) {
    if (tag && typeof tag.category === "string" && tag.internal_name) out.push(tag);
  }
  if (boolFlag(desc.sealed) && String(desc.sealed_type) === "1") {
    push(window.kStandardTag_OnMarket);
    return out;
  }
  if (boolFlag(desc.sealed)) push(window.kStandardTag_Sealed);
  if (!window.g_bIsTrading && !window.g_bShowTradableItemsOnly) {
    push(boolFlag(desc.tradable) ? window.kStandardTag_Tradable : window.kStandardTag_Untradable);
  }
  if (window.g_bUseMarketLinks) {
    push(boolFlag(desc.marketable) ? window.kStandardTag_Marketable : window.kStandardTag_Unmarketable);
  }
  return out;
}

/* 描述标签 = 接口原始 tags + 原生补充的标准 tags（按 category|internal_name 去重） */
function descriptionTags(desc) {
  var out = [], seen = {};
  ((desc && desc.tags) || []).concat(nativeStandardTags(desc)).forEach(function (t) {
    if (!t || typeof t.category !== "string" || !t.internal_name) return;
    var key = t.category + "|" + t.internal_name;
    if (seen[key]) return;
    seen[key] = 1;
    out.push(t);
  });
  return out;
}

/* 把多上下文库存响应整理为物品条目（每个资产一条；状态在挂单匹配阶段定稿） */
function buildItemEntries(ctxList) {
  var items = [];
  (ctxList || []).forEach(function (ctx) {
    var descs = ctx.descriptions || {};
    (ctx.assets || []).forEach(function (a) {
      if (!a || !a.assetid) return;
      var key = String(a.classid) + "_" + String(a.instanceid);
      var desc = descs[key] || {};
      var ownerDescriptions = desc.owner_descriptions || [];
      var protectUnix = parseProtectUnix(ownerDescriptions);
      var sealed = boolFlag(desc.sealed) || (desc.tags || []).some(function (t) {
        return t && /sealed/i.test(String(t.internal_name || t.name || ""));
      });
      /* 原生 kStandardTag_OnMarket 规则：sealed && sealed_type==1 表示已在社区市场挂售，
         并不是交易保护；只有其余 sealed（或带 [date] 保护文本）才算保护。 */
      var onMarket = boolFlag(desc.sealed) && String(desc.sealed_type) === "1";
      var isProtected = protectUnix > 0 || !!ctx.ctxProtected || (sealed && !onMarket) ||
        hasProtectText(desc.descriptions, ownerDescriptions);
      var marketable = desc.marketable === undefined ? true : boolFlag(desc.marketable);
      /* 挂单查询只补充单价和操作凭据，不添加资产或覆盖库存状态。 */
      var status = onMarket ? STATUS.LISTED :
        (isProtected ? STATUS.PROTECTED : (!marketable ? STATUS.UNTRADABLE : STATUS.FREE));
      items.push({
        id: String(a.appid) + "_" + String(a.contextid) + "_" + String(a.assetid),
        appid: String(a.appid),
        contextid: String(a.contextid),
        assetid: String(a.assetid),
        classid: String(a.classid),
        instanceid: String(a.instanceid),
        amount: parseIntSafe(a.amount, 1) || 1,
        name: desc.market_name || desc.name || ("#" + a.assetid),
        marketHash: desc.market_hash_name || desc.market_name || desc.name || "",
        missingMarketHash: !String(desc.market_hash_name || "").trim(),
        /* SEE 手动出售（market/multisell）只支持 commodity 物品且同一 contextid */
        commodity: desc.commodity === undefined ? true : boolFlag(desc.commodity),
        type: desc.type || "",
        icon: iconUrl(desc.icon_url),
        marketable: marketable,
        ownerActions: inventoryOwnerActions(desc),
        protected: isProtected,
        protectUnix: protectUnix,
        protectUntil: protectUnix ? formatDateTime(protectUnix) : "",
        tags: descriptionTags(desc).map(function (t) { return t.internal_name; }),
        status: status
      });
    });
  });
  return items;
}

function supportsInplaceListing(appid) {
  var info = window.g_rgAppContextData && window.g_rgAppContextData[appid];
  return !!info && boolFlag(info.inplace_listing);
}

function normalizeListing(l) {
  var a = l.asset;
  var net = Number(l.original_price_per_unit ?? l.price);
  var fee = Number(l.fee_per_unit ?? (l.steam_fee_per_unit != null && l.publisher_fee_per_unit != null
    ? Number(l.steam_fee_per_unit) + Number(l.publisher_fee_per_unit) : l.fee));
  var currency = Number(l.currencyid);
  if (!Number.isSafeInteger(net) || net <= 0 || !Number.isSafeInteger(fee) || fee < 0 ||
      !Number.isSafeInteger(net + fee) || currency !== 2000 + WALLET.currencyId ||
      !/^\d+$/.test(a.id) || !/^\d+$/.test(a.contextid) || !/^\d+$/.test(l.listingid) ||
      (l.steamid_lister && String(l.steamid_lister) !== getSteamId())) return null;
  return { id: String(l.listingid), buyer: net + fee, net: net, currency: currency,
    asset: String(a.id), context: String(a.contextid), classid: String(a.classid),
    inventoryContext: String(a.unowned_contextid || a.contextid),
    amount: Number(a.amount), pending: boolFlag(l.has_pending_price_change) };
}

async function readActiveListings(session, onPage) {
  var index = new Map(), seen = new Set(), total, count = 100, stopped = false;
  async function page(start) {
    if (app.inv !== session || !ownInventory() || !supportsInplaceListing(session.appid)) throw new Error("库存已切换");
    var args = [start, count, { bGetAllData: true, category: "active" }];
    var result = await httpJson("/market/actions?q=QueryMyListings&qp=" + encodeURIComponent(JSON.stringify(args)), {
      signal: session.ctrl.signal, headers: { "x-valve-request-type": "queryAction" }
    });
    var data = result && result.data;
    if (!data || data.eResult !== 1) throw new Error("挂单查询失败");
    var rows = data.rgItems || data.rgListings;
    var size = Number(data.cTotal ?? data.cTotalListings);
    if (!Array.isArray(rows) || !Number.isSafeInteger(size) || size < 0 || (start && size !== total))
      throw new Error("挂单数量已变化，请刷新");
    total = size;
    if (!start && rows.length === 50 && total > 50) count = 50;
    if (rows.length !== Math.min(count, total - start)) throw new Error("挂单分页不完整");
    rows.forEach(function (row) {
      var l = row.listing, a = l && l.asset;
      if (!l || !l.listingid || seen.has(l.listingid)) throw new Error("挂单数据重复或缺失");
      seen.add(l.listingid);
      if (!a || String(a.appid) !== session.appid) return;
      var key = String(a.unowned_id || a.id);
      index.set(key, index.has(key) ? null : normalizeListing(l));
    });
    if (!stopped && onPage && seen.size < total) onPage(index, seen.size, total);
  }
  await page(0);
  var next = count;
  async function worker(lane) {
    if (lane) await sleep(120 * lane);
    while (!stopped && next < total) {
      var start = next;
      next += count;
      await page(start);
    }
  }
  try {
    var jobs = [];
    for (var i = 0; i < CONFIG.listingConcurrency && (i + 1) * count < total; i++) jobs.push(worker(i));
    await Promise.all(jobs);
  } finally {
    stopped = true;
  }
  if (seen.size !== total) throw new Error("挂单数据不完整");
  return index;
}

function matchedListing(it, index) {
  var l = index.get(it.assetid);
  return l && l.classid === it.classid && l.amount === it.amount &&
    (l.inventoryContext === it.contextid || l.context === it.contextid) ? l : null;
}

function attachListings(items, index) {
  items.forEach(function (it) {
    if (it.status === STATUS.LISTED) it.listing = matchedListing(it, index);
  });
}

async function loadListingPrices(session) {
  session.listingState = "loading";
  session.listingProgress = "";
  var timer;
  function refresh() {
    timer = null;
    if (app.inv !== session || session.seq !== app.loadSeq) return;
    attachListings(state.items, session.listings);
    if (!state.grouped && !pageUnits.some(function (it) { return it.status === STATUS.LISTED; })) return;
    renderAll();
  }
  try {
    session.listings = await readActiveListings(session, function (index, loaded, total) {
      session.listings = index;
      session.listingProgress = loaded + "/" + total;
      if (!timer) timer = setTimeout(refresh, 150);
    });
    session.listingState = "ready";
  } catch (err) {
    session.listingState = "error";
    session.listings = new Map();
  }
  clearTimeout(timer);
  refresh();
}

/* 仅读取 Steam 声明的能力和数字参数，不执行库存中的脚本链接。 */
var ownerLocks = new Set();
var ownerBusy = false;

function inventoryOwnerActions(desc) {
  var result = {};
  var feeApp = String(desc.market_fee_app || "");
  if (!/^[1-9]\d*$/.test(feeApp)) return result;
  Object.values(desc.owner_actions || {}).forEach(function (a) {
    var link = String(a && a.link || "").trim();
    if (/^javascript:GetGooValue\s*\(/.test(link)) {
      var match = link.match(/GetGooValue\s*\(\s*['"]%contextid%['"]\s*,\s*['"]%assetid%['"]\s*,\s*['"]?(\d+)/);
      result.gems = { appid: feeApp, valueApp: match ? match[1] : feeApp };
    }
    if (/^javascript:OpenBooster(?:Pack)?\s*\(/.test(link)) result.unpack = { appid: feeApp };
  });
  return result;
}

function canUseOwnerAction(it, action) {
  return !!(it && ownInventory() && String(it.appid) === "753" &&
    it.ownerActions && it.ownerActions[action] && !isLocked(it) &&
    (it.status === STATUS.FREE || it.status === STATUS.UNTRADABLE));
}

function selectedOwnerItems(action) {
  if (String(state.appid) !== "753") return [];
  return Array.from(state.selected).map(getItem).filter(function (it) { return canUseOwnerAction(it, action); });
}

function inventoryOwnerItems(action) {
  var seen = new Set();
  return state.items.filter(function (it) {
    if (!canUseOwnerAction(it, action)) return false;
    if (action === "unpack") return true;
    if (!/^[1-9]\d*$/.test(it.classid)) return false;
    var key = String(it.classid);
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
}

function openOwnerAction(action, full) {
  if (full && (!state.inventoryDone || String(state.appid) !== "753")) return;
  var items = full ? inventoryOwnerItems(action) : selectedOwnerItems(action);
  if (full && !items.length) return toast("全库存中没有符合条件的物品");
  if (!items.length || ownerBusy) return;
  if (listingBusy || quickSellRunning || quickSellQueue.length || state.loading) return toast("请等待库存操作完成");
  var seq = app.loadSeq;
  var title = ownerActionTitle(action, full);
  var names = new Map();
  items.forEach(function (it) { names.set(it.name, (names.get(it.name) || 0) + 1); });
  state.modal.kind = "owner";
  document.getElementById("sih-modal-title").textContent = title;
  document.getElementById("sih-modal-body").innerHTML = "<p>以下物品将被消耗，操作无法撤销。</p>" +
    Array.from(names, function (pair) { return "<p>" + esc(pair[0]) + " × " + pair[1] + "</p>"; }).join("");
  var scope = full ? (action === "gems" ? "全库存，每类可转换物品保留首件" : "全库存") : "选中 " + state.selected.size + " 件";
  document.getElementById("sih-modal-total").textContent = scope + "，处理 " + items.length + " 件";
  document.getElementById("sih-modal-btns").innerHTML =
    '<button class="abtn" id="owner-cancel">取消</button><button class="abtn sell" id="owner-confirm">' +
    (action === "gems" ? "确认转为宝石" : "确认拆包") + "</button>";
  document.getElementById("owner-cancel").onclick = closeModal;
  document.getElementById("owner-confirm").onclick = function () {
    if (state.modal.kind !== "owner" || ownerBusy) return;
    closeModal();
    if (seq !== app.loadSeq || quickSellRunning || quickSellQueue.length || !getSessionId() ||
        !items.every(function (it) {
          return (full || state.selected.has(it.id)) && getItem(it.id) === it && canUseOwnerAction(it, action);
        })) return toast("库存状态已变化，请重新选择");
    runOwnerBatch(action, items, seq);
  };
  openModal();
  document.getElementById("owner-cancel").focus();
}

async function runOwnerBatch(action, items, seq) {
  ownerBusy = true;
  var base = location.pathname.replace(/\/inventory\/?$/, "/");
  var headers = { "X-Requested-With": "XMLHttpRequest" };
  var sessionid = getSessionId();
  var done = 0, gems = 0, submitted = false;
  function current() {
    return app.loadSeq === seq && String(state.appid) === "753" &&
      ownInventory() && sessionid === getSessionId();
  }
  items.forEach(function (it) { ownerLocks.add(it.id); });
  try {
    renderAll();
    for (var i = 0; i < items.length; i++) {
      var it = items[i], spec = it.ownerActions[action];
      var label = (i + 1) + " / " + items.length + " - " + it.name + " ";
      var posted = false;
      try {
        if (!current() || getItem(it.id) !== it) break;
        var params = new URLSearchParams({ sessionid: sessionid, appid: spec.appid });
        var path = "ajaxunpackbooster/";
        var value = 0;
        if (action === "gems") {
          path = "ajaxgrindintogoo/";
          params.set("contextid", it.contextid);
          params.set("assetid", it.assetid);
          params.set("appid", spec.valueApp);
          var quote = await httpJson(base + "ajaxgetgoovalue/?" + params, { headers: headers });
          value = Number(quote && quote.goo_value);
          if (!Number.isSafeInteger(value) || value <= 0 || (quote.success != null && Number(quote.success) !== 1)) {
            throw new Error("invalid goo value");
          }
          params.set("appid", spec.appid);
          params.set("goo_value_expected", String(value));
        } else {
          params.set("communityitemid", it.assetid);
        }
        if (!current() || getItem(it.id) !== it) break;
        submitted = posted = true;
        var data = await httpJson(base + path, { method: "POST", headers: { "X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }, body: params.toString(),
          timeout: CONFIG.longRequestTimeout });
        var ok = data && (data.success != null ? Number(data.success) === 1 :
          (action === "gems" ? !!data.strHTML : Array.isArray(data.rgItems) && data.rgItems.length > 0));
        if (!ok) {
          if (!data || data.success == null) throw new Error("unknown response");
          logDOM(label + "操作失败，已停止");
          break;
        }
        done++;
        gems += value;
        sellLogTotals.gems += value;
        updateSellTotals();
        logDOM(label + (action === "gems" ? "已转为 " + value + " 颗宝石" : "已拆开补充包"));
        if (i + 1 < items.length) await sleep(sellLogRand());
      } catch (err) {
        if (posted && current()) addPendingLocks(it.assetid);
        logDOM(label + (posted ? "结果未确认，已停止，请核对库存" : "宝石估值失败，已停止"));
        break;
      }
    }
  } finally {
    items.forEach(function (it) { ownerLocks.delete(it.id); });
    logDOM("处理完成 " + done + " / " + items.length + " 件" + (gems ? "，共 " + gems + " 颗宝石" : ""));
    try {
      if (submitted && current()) await loadData({ keepLocks: true });
    } finally {
      ownerBusy = false;
      renderAll();
    }
  }
}

/* 市场行情：orderbook+ priceoverview + pricehistory，按 appid|marketHash 缓存 */
var HISTORY_MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

function marketKeyOf(it) { return it.appid + "|" + it.marketHash; }

function parseMoneyToCents(str) {
  if (str == null) return 0;
  var s = String(str).replace(/,/g, "");
  var m = s.match(/(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  var v = parseFloat(m[1]);
  return isFinite(v) ? Math.round(v * 100) : 0;
}

function parseHistoryDate(s) {
  var m = String(s || "").match(/^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s+(\d{1,2})/);
  if (!m) return 0;
  var month = HISTORY_MONTHS[m[1]];
  if (month === undefined) return 0;
  return new Date(parseInt(m[3], 10), month, parseInt(m[2], 10), parseInt(m[4], 10), 0, 0, 0).getTime();
}

/* priceoverview 限流器：全局串行排队 + 自适应间隔 + 429 全局冷却后重试
   - 所有价格查询（卡片角标、市场面板、定价弹框）共用同一队列，避免并发触发 Steam 429
   - 成功逐步缩短间隔，429 逐步拉长间隔并全队列冷却（优先遵守 Retry-After）
   - priority 请求（面板/弹框）插到队首；isStale 请求（已翻走的卡片）出队时直接丢弃 */
var quoteGate = {
  queue: [],
  busy: false,
  timer: 0,
  lastStartAt: 0,
  cooldownUntil: 0,
  intervalMs: 0,
  streak: 0
};

function quoteGateInterval() {
  return Math.max(CONFIG.quoteIntervalMs, quoteGate.intervalMs || 0);
}

function quoteGateEnqueue(job, priority) {
  if (priority) quoteGate.queue.unshift(job);
  else quoteGate.queue.push(job);
  quoteGatePump();
}

function quoteGatePromote(job) {
  job.isStale = null;
  var i = quoteGate.queue.indexOf(job);
  if (i > 0) {
    quoteGate.queue.splice(i, 1);
    quoteGate.queue.unshift(job);
  }
}

function quoteGatePump() {
  if (quoteGate.busy || quoteGate.timer) return;
  while (quoteGate.queue.length) {
    var job = quoteGate.queue.shift();
    if (job.isStale && job.isStale()) {
      var staleErr = new Error("quote stale");
      staleErr.aborted = true;
      job.reject(staleErr);
      continue;
    }
    quoteGate.busy = true;
    var now = Date.now();
    var wait = Math.max(quoteGate.cooldownUntil - now, quoteGate.lastStartAt + quoteGateInterval() - now, 0);
    (function (j) {
      quoteGate.timer = setTimeout(function () {
        quoteGate.timer = 0;
        quoteGate.lastStartAt = Date.now();
        quoteGateRun(j);
      }, wait);
    })(job);
    return;
  }
}

function quoteGateRun(job) {
  if (job.isStale && job.isStale()) {
    quoteGate.busy = false;
    var staleErr = new Error("quote stale");
    staleErr.aborted = true;
    job.reject(staleErr);
    quoteGatePump();
    return;
  }
  httpJson(job.url, { timeout: 12000 }).then(function (j) {
    if (!j || !j.success) throw new Error("priceoverview failed");
    return j;
  }).then(function (j) {
    quoteGate.streak = 0;
    quoteGate.intervalMs = Math.max(CONFIG.quoteIntervalMs, Math.round(quoteGateInterval() * 0.85));
    quoteGate.busy = false;
    job.resolve(j);
    quoteGatePump();
  }, function (err) {
    if (err && err.status === 429 && job.retries > 0) {
      job.retries--;
      quoteGate.streak++;
      var backoff = Math.min(CONFIG.quoteCooldownMax, CONFIG.quoteCooldownMs * Math.pow(2, Math.min(quoteGate.streak, 5) - 1));
      if (err.retryAfter) backoff = Math.max(backoff, err.retryAfter * 1000);
      quoteGate.cooldownUntil = Math.max(quoteGate.cooldownUntil, Date.now() + backoff);
      quoteGate.intervalMs = Math.min(CONFIG.quoteIntervalMax, Math.round(quoteGateInterval() * 1.6));
      quoteGate.queue.unshift(job);
      quoteGate.busy = false;
      quoteGatePump();
      return;
    }
    quoteGate.busy = false;
    job.reject(err);
    quoteGatePump();
  });
}

function fetchQuote(it, opts) {
  var key = marketKeyOf(it);
  if (quoteCache.has(key)) {
    var existing = quoteCache.get(key);
    var existingStale = existing.state === "loading" && existing.job && existing.job.isStale && existing.job.isStale();
    if (!existingStale) {
      if (opts && opts.priority && existing.job) quoteGatePromote(existing.job);
      return existing.promise;
    }
    /* 旧请求已因翻页/筛选作废：丢弃占位，重新排队真正需要的请求 */
    quoteCache.delete(key);
  }
  var entry = { state: "loading", data: null, promise: null, job: null };
  var url = "/market/priceoverview/?country=" + encodeURIComponent(WALLET.country || "CN") +
    "&currency=" + WALLET.currencyId +
    "&appid=" + encodeURIComponent(it.appid) +
    "&market_hash_name=" + encodeURIComponent(it.marketHash);
  var job = {
    url: url,
    retries: CONFIG.quoteRetryMax,
    isStale: opts && opts.isStale ? opts.isStale : null,
    resolve: null,
    reject: null
  };
  entry.job = job;
  entry.promise = new Promise(function (resolve, reject) {
    job.resolve = resolve;
    job.reject = reject;
    quoteGateEnqueue(job, !!(opts && opts.priority));
  }).then(function (j) {
    var data = {
      low: parseMoneyToCents(j.lowest_price) / 100,
      avg: parseMoneyToCents(j.median_price) / 100,
      vol: parseIntSafe(String(j.volume == null ? "0" : j.volume).replace(/,/g, ""), 0)
    };
    entry.state = "ok";
    entry.data = data;
    entry.job = null;
    notifyMarket(it);
    return data;
  }).catch(function (err) {
    entry.state = "error";
    entry.data = null;
    entry.job = null;
    if (quoteCache.get(key) === entry) quoteCache.delete(key);
    throw err;
  });
  quoteCache.set(key, entry);
  return entry.promise;
}

function fetchPriceHistory(it, forPricing) {
  var url = "/market/pricehistory/?appid=" + encodeURIComponent(it.appid) +
    "&market_hash_name=" + encodeURIComponent(it.marketHash) +
    "&currency=" + WALLET.currencyId;
  return httpJson(url, { timeout: 15000 }).then(function (j) {
    if (!j || !j.success || !Array.isArray(j.prices)) {
      throw new Error("price history unavailable");
    }
    var hours = forPricing ? Math.max(1, Number(getSetting("PRICE_HISTORY_HOURS"))) : 30 * 24;
    var cutoff = Date.now() - hours * 3600 * 1000;
    var pts = [];
    j.prices.forEach(function (row) {
      if (!row || row.length < 2) return;
      var t = parseHistoryDate(row[0]);
      if (!t || t < cutoff) return;
      var price = parseFloat(row[1]);
      if (!isFinite(price)) return;
      var vol = row.length > 2 ? (parseInt(row[2], 10) || 0) : 0;
      pts.push({ t: t, price: price, priceCents: Math.round(price * 100), vol: vol });
    });
    pts.sort(function (a, b) { return a.t - b.t; });
    return pts;
  });
}

/* SEE 的自动出售使用 orderbook 接口，价格单位为买方支付分。 */
function compactOrderPairs(raw) {
  var pairs = [];
  if (!Array.isArray(raw)) return pairs;
  for (var i = 0; i + 1 < raw.length; i += 2) {
    var price = parseInt(raw[i], 10), quantity = parseInt(raw[i + 1], 10);
    if (isFinite(price) && price > 0 && isFinite(quantity) && quantity >= 0) pairs.push([price, quantity]);
  }
  return pairs;
}

/* 角标与详情共享订单簿。自动出售仍单独获取实时订单簿。 */
var displayBooks = new Map();
var displayBookCooldown = 0;
var displayCacheKey = "sih_books_v1";
var displayCacheLoaded = false;
function displayBookKey(it) { return WALLET.currencyId + "|" + marketKeyOf(it); }

function cachedDisplayBook(it) {
  if (!displayCacheLoaded) {
    displayCacheLoaded = true;
    try {
      if (new URLSearchParams(location.search).has("no-cache")) sessionStorage.removeItem(displayCacheKey);
      var saved = JSON.parse(sessionStorage.getItem(displayCacheKey) || "[]");
      saved.forEach(function (pair) {
        var v = pair[1];
        if (v.expires > Date.now() && v.expires <= Date.now() + marketLifetime && v.book &&
            Array.isArray(v.book.sellOrders) && Array.isArray(v.book.buyOrders)) displayBooks.set(pair[0], v);
      });
    } catch (err) { /* 隐私模式或缓存损坏时使用内存 */ }
  }
  var entry = displayBooks.get(displayBookKey(it));
  return entry && entry.expires > Date.now() ? entry.book : null;
}

function displayOrderBook(it, force) {
  var book = cachedDisplayBook(it);
  var key = displayBookKey(it);
  var entry = displayBooks.get(key);
  if (entry && entry.promise) return entry.promise;
  if (book && !force) return Promise.resolve(book);
  if (displayBookCooldown > Date.now()) {
    return Promise.reject({ status: 429, retryAfter: Math.ceil((displayBookCooldown - Date.now()) / 1000) });
  }
  var job = fetchSeeOrderBook(it).then(function (data) {
    displayBooks.set(key, { book: data, expires: Date.now() + marketLifetime });
    var saved = [];
    displayBooks.forEach(function (v, k) {
      if (v.expires > Date.now()) saved.push([k, v]);
      else if (!v.promise) displayBooks.delete(k);
    });
    try { sessionStorage.setItem(displayCacheKey, JSON.stringify(saved.slice(-100))); } catch (err) { /* 内存仍可用 */ }
    refreshTilesForKey(marketKeyOf(it));
    return data;
  }, function (err) {
    displayBooks.delete(key);
    if (err && err.status === 429) displayBookCooldown = Date.now() + (err.retryAfter || 30) * 1000;
    throw err;
  });
  displayBooks.set(key, { promise: job });
  return job;
}

function fetchSeeOrderBook(it) {
  var query = encodeURIComponent(JSON.stringify([Number(it.appid), it.marketHash]));
  return httpJson("/market/orderbook?q=Load&qp=" + query).then(function (j) {
    /* Steam 当前返回 { data: { success, data: book } }。 */
    if (j && j.data && typeof j.data.success !== "undefined") j = j.data;
    if (!j || !j.success || !j.data) throw new Error("order book unavailable");
    var book = j.data;
    return {
      sellOrders: compactOrderPairs(book.rgCompactSellOrders),
      buyOrders: compactOrderPairs(book.rgCompactBuyOrders),
      low: Math.max(0, parseIntSafe(book.amtMinSellOrder, 0)) / 100,
      buyOrder: Math.max(0, parseIntSafe(book.amtMaxBuyOrder, 0)) / 100
    };
  });
}

function downsample(points, maxN) {
  if (points.length <= maxN) return points.slice();
  var out = [];
  var step = (points.length - 1) / (maxN - 1);
  for (var i = 0; i < maxN; i++) out.push(points[Math.round(i * step)]);
  return out;
}

function composeMarketData(it, page, quote, history) {
  var sell = page && page.sellOrders ? page.sellOrders : [];
  var buy = page && page.buyOrders ? page.buyOrders : [];
  var hist = history || [];
  var lowCents = 0;
  if (sell.length) lowCents = sell[0][0];
  else if (quote && quote.low) lowCents = Math.round(quote.low * 100);
  else if (hist.length) lowCents = hist[hist.length - 1].priceCents;
  var buyCents = buy.length ? buy[0][0] : 0;
  var highCents = 0;
  hist.forEach(function (p) { if (p.priceCents > highCents) highCents = p.priceCents; });
  /* SEE calculateAverageHistoryPriceBeforeFees：按 PRICE_HISTORY_HOURS 窗口成交量加权平均 */
  var cutoff = Date.now() - Number(getSetting("PRICE_HISTORY_HOURS")) * 3600 * 1000;
  var sum = 0, total = 0;
  hist.forEach(function (p) {
    if (p && p.t > cutoff && p.priceCents > 0) {
      var w = typeof p.vol === "number" ? p.vol : 1;
      if (w <= 0) return;
      sum += p.priceCents * w;
      total += w;
    }
  });
  var avg = total ? Math.floor(sum / total) / 100 : (quote && quote.avg ? quote.avg : 0);
  return {
    low: lowCents / 100,
    buyOrder: buyCents / 100,
    high: highCents / 100,
    avg: avg,
    vol: quote && quote.vol ? quote.vol : 0,
    sellOrders: sell,
    buyOrders: buy,
    history: downsample(hist, 60),
    hasOrders: sell.length > 0 || buy.length > 0
  };
}

function notifyMarket(it) {
  if (typeof app.marketListener === "function") {
    try { app.marketListener(marketKeyOf(it)); } catch (e) { /* ignore */ }
  }
}

var marketLifetime = 60000;
function fetchMarket(it, force) {
  var key = marketKeyOf(it);
  var old = marketCache.get(key);
  var now = Date.now();
  if (old && (old.state === "loading" || old.cooldownUntil > now ||
      (!force && old.expiresAt > now))) return old.promise;
  var reuse = old && old.partial && now - old.startedAt < marketLifetime && (!old.parts[0] || cachedDisplayBook(it));
  var parts = reuse ? old.parts : [];
  if (!reuse && (force || old) && getQuoteEntry(it) && getQuoteEntry(it).state !== "loading") quoteCache.delete(key);
  var entry = { state: "loading", data: null, promise: null };
  entry.startedAt = reuse ? old.startedAt : now;
  function failed(err) {
    if (err && err.status === 429) {
      entry.cooldownUntil = Math.max(entry.cooldownUntil || 0, Date.now() + (err.retryAfter || 30) * 1000);
    }
    return null;
  }
  entry.promise = Promise.all([
    (!force && parts[0]) || displayOrderBook(it, force || !!old).catch(failed),
    parts[1] || fetchQuote(it, { priority: true }).catch(failed),
    parts[2] || fetchPriceHistory(it).catch(failed)
  ]).then(function (res) {
    entry.parts = res;
    entry.partial = res.includes(null);
    entry.updatedAt = Date.now();
    entry.expiresAt = entry.updatedAt + (entry.partial ? 10000 : marketLifetime);
    var page = res[0], quote = res[1], history = res[2];
    var cached = displayBooks.get(displayBookKey(it));
    if (page && cached && cached.book === page) {
      entry.updatedAt = cached.expires - marketLifetime;
      entry.expiresAt = Math.min(entry.expiresAt, cached.expires);
    }
    if (!page && !quote && (history === null || history === undefined)) throw new Error("market unavailable");
    var data = composeMarketData(it, page, quote, history || []);
    data.orderBookReady = !!page;
    data.bookLow = page ? page.low : 0;
    data.bookHigh = page ? page.buyOrder : 0;
    entry.state = "ok";
    entry.data = data;
    notifyMarket(it);
    return data;
  }).catch(function (err) {
    entry.state = "error";
    entry.data = null;
    entry.expiresAt = Date.now() + 10000;
    notifyMarket(it);
    throw err;
  });
  marketCache.set(key, entry);
  return entry.promise;
}

function getQuoteEntry(it) { return quoteCache.get(marketKeyOf(it)) || null; }
function getQuote(it) {
  var e = getQuoteEntry(it);
  return e && e.state === "ok" ? e.data : null;
}

function getMarketEntry(it) { return marketCache.get(marketKeyOf(it)) || null; }
function getMarketData(it) {
  var e = getMarketEntry(it);
  return e && e.state === "ok" ? e.data : null;
}

function ensureMarket(it, force) {
  if (!it.marketHash) return Promise.resolve(null);
  return fetchMarket(it, force).catch(function () { return null; });
}

function clearMarketErrors() {
  Array.from(quoteCache.keys()).forEach(function (k) { if (quoteCache.get(k).state === "error") quoteCache.delete(k); });
  marketCache.forEach(function (entry) {
    if (entry.partial || entry.state === "error") entry.expiresAt = 0;
  });
}

/* 顶部应用栏：当前应用图标/名称 + 切换按钮 + 悬浮应用列表 + 迁移后的原生右侧按钮 */
var HEADER_SWITCH_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>';
var headerState = { closeTimer: null };

function syncAppHash(appid) {
  if (!/^\d+$/.test(String(appid)) || location.hash === "#" + appid) return;
  try {
    history.replaceState(history.state, "", location.pathname + location.search + "#" + appid);
  } catch (e) { /* ignore */ }
}

function getAppTabs() {
  var list = document.querySelector("#games_list_public");
  return list ? Array.prototype.slice.call(list.querySelectorAll(".games_list_tab")) : [];
}

function getActiveAppTab() {
  var tabs = getAppTabs();
  var active = tabs.filter(function (a) { return a.classList.contains("active"); })[0];
  if (!active) {
    var appLogo = document.getElementById("inventory_applogo");
    if (appLogo && appLogo.src) {
      var m = appLogo.src.match(/\/apps\/(\d+)\//);
      if (m) active = tabs.filter(function (a) { return (a.id || "").indexOf("inventory_link_" + m[1]) === 0; })[0];
    }
  }
  if (!active && /^#\d+$/.test(location.hash)) {
    var appid = location.hash.slice(1);
    active = tabs.filter(function (a) { return (a.id || "").indexOf("inventory_link_" + appid) === 0; })[0];
  }
  return active || tabs[0] || null;
}

function readTabInfo(tab) {
  if (!tab) return null;
  var icon = tab.querySelector(".games_list_tab_icon img");
  var name = tab.querySelector(".games_list_tab_name");
  var num = tab.querySelector(".games_list_tab_number");
  var appid = (tab.id || "").replace("inventory_link_", "");
  if (!/^\d+$/.test(appid)) {
    var m = (tab.getAttribute("onclick") || "").match(/(\d+)/);
    appid = m ? m[1] : "";
  }
  return {
    appid: appid,
    icon: icon ? icon.src : "",
    name: name ? name.textContent.trim() : "",
    count: num ? num.textContent.trim() : "",
    onclick: tab.getAttribute("onclick") || ""
  };
}

function showCurrentApp(info) {
  if (!info) return;
  var current = document.getElementById("sih-current-app");
  if (!current) return;
  var icon = current.querySelector(".sih-icon");
  var name = current.querySelector(".sih-name");
  var count = current.querySelector(".sih-count");
  if (icon && info.icon && icon.getAttribute("src") !== info.icon) icon.src = info.icon;
  setText(name, info.name);
  setText(count, info.count);
  var list = document.getElementById("sih-app-list");
  if (list) {
    $$(".sih-app-item", list).forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.appid === info.appid);
    });
  }
}

function buildAppList(listEl, tabs, currentAppid) {
  listEl.innerHTML = "";
  tabs.forEach(function (tab) {
    var info = readTabInfo(tab);
    if (!info || !info.appid) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sih-app-item" + (info.appid === currentAppid ? " active" : "");
    btn.dataset.appid = info.appid;
    btn.innerHTML = (info.icon ? '<img src="' + esc(info.icon) + '" alt="">' : "") +
      '<span class="sih-item-name"></span><span class="sih-item-num"></span>';
    btn.querySelector(".sih-item-name").textContent = info.name;
    btn.querySelector(".sih-item-num").textContent = info.count;
    btn.addEventListener("click", function () {
      closeAppList();
      if (typeof window.ShowItemInventory === "function") {
        window.ShowItemInventory(parseInt(info.appid, 10) || info.appid);
      } else if (typeof tab.onclick === "function") {
        tab.onclick.call(tab);
      }
      syncAppHash(info.appid);
      showCurrentApp(info);
      setTimeout(function () { if (typeof ensureUI === "function") ensureUI(); }, 350);
    });
    listEl.appendChild(btn);
  });
}

function openAppList() {
  var list = document.getElementById("sih-app-list");
  var switcher = document.getElementById("sih-switcher");
  var btn = document.getElementById("sih-switch-btn");
  if (!list || !switcher) return;
  var current = readTabInfo(getActiveAppTab());
  buildAppList(list, getAppTabs(), current ? current.appid : "");
  switcher.classList.add("open");
  if (btn) btn.setAttribute("aria-expanded", "true");
}

function closeAppList() {
  clearTimeout(headerState.closeTimer);
  state.pinned = false;
  var switcher = document.getElementById("sih-switcher");
  var btn = document.getElementById("sih-switch-btn");
  if (switcher) switcher.classList.remove("open");
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function scheduleHeaderClose() {
  clearTimeout(headerState.closeTimer);
  headerState.closeTimer = setTimeout(function () {
    if (!state.pinned) closeAppList();
  }, 180);
}

function updateHeaderActiveApp() {
  var header = document.getElementById("sih-app-header");
  if (!header) return;
  showCurrentApp(readTabInfo(getActiveAppTab()));
}

function ensureReloadButton(rightNav) {
  if (!rightNav || document.getElementById("sih-reload-inventory")) return;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "sih-reload-inventory";
  btn.className = "sih-reload-inventory";
  btn.textContent = TEXT.moreReload;
  btn.addEventListener("click", function () {
    if (typeof loadData === "function") loadData({ keepLocks: false });
  });
  var trade = rightNav.querySelector(".new_trade_offer_btn, .sih-trade, a[class*=\"trade_offer\"]");
  if (trade && trade.parentNode) trade.parentNode.insertBefore(btn, trade);
  else rightNav.insertBefore(btn, rightNav.firstChild);
}

function initAppHeader() {
  if (document.getElementById("sih-app-header")) {
    updateHeaderActiveApp();
    ensureReloadButton(document.getElementById("sih-right-nav"));
    return;
  }
  var content = document.getElementById("tabcontent_inventory");
  var links = document.querySelector(".inventory_links");
  var tabsCtn = document.querySelector(".tabitems_ctn");
  var gamesList = document.querySelector("#games_list_public");
  if (!content) return;
  if (links) links.style.display = "none";
  if (tabsCtn) tabsCtn.style.display = "none";
  var logo = document.querySelector(".view_inventory_logo") || document.getElementById("inventory_logos");

  var header = document.createElement("div");
  header.id = "sih-app-header";
  header.innerHTML =
    '<div id="sih-switcher">' +
      '<div id="sih-current-app">' +
        '<img class="sih-icon" alt="">' +
        '<span class="sih-name"></span>' +
        '<span class="sih-count"></span>' +
        '<button type="button" id="sih-switch-btn" title="' + esc(TEXT.switchAppTitle) + '" aria-label="' + esc(TEXT.switchAppTitle) + '" aria-expanded="false">' + HEADER_SWITCH_SVG + '</button>' +
      '</div>' +
      '<div id="sih-app-list" role="listbox"></div>' +
    '</div>';

  var rightNav = null;
  if (links) {
    rightNav = links.querySelector(".inventory_rightnav");
    if (!rightNav) rightNav = links;
    rightNav.id = "sih-right-nav";
    header.appendChild(rightNav);
    ensureReloadButton(rightNav);
  }

  if (logo && logo.parentNode) logo.parentNode.insertBefore(header, logo);
  else content.insertBefore(header, content.firstChild);

  if (logo && logo.parentNode) logo.parentNode.removeChild(logo);
  var remainingLogo = document.getElementById("inventory_logos");
  if (remainingLogo && remainingLogo.parentNode) remainingLogo.parentNode.removeChild(remainingLogo);
  /* 原生 ShowItemInventory 仍会按 id 写入应用 logo，保留隐藏占位节点避免切换应用时报错 */
  if (!document.getElementById("inventory_applogo")) {
    var logoHolder = document.createElement("img");
    logoHolder.id = "inventory_applogo";
    logoHolder.alt = "";
    logoHolder.setAttribute("aria-hidden", "true");
    content.insertBefore(logoHolder, header);
  }

  showCurrentApp(readTabInfo(getActiveAppTab()));

  var switcher = document.getElementById("sih-switcher");
  var current = document.getElementById("sih-current-app");
  var btn = document.getElementById("sih-switch-btn");

  switcher.addEventListener("mouseenter", function () {
    clearTimeout(headerState.closeTimer);
    openAppList();
  });
  switcher.addEventListener("mouseleave", scheduleHeaderClose);
  header.addEventListener("mouseleave", scheduleHeaderClose);
  if (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (switcher.classList.contains("open")) {
        if (state.pinned) closeAppList();
        else state.pinned = true;
      } else {
        state.pinned = true;
        openAppList();
      }
      btn.setAttribute("aria-expanded", switcher.classList.contains("open") ? "true" : "false");
    });
  }
  if (current) {
    current.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#sih-switch-btn")) return;
      e.stopPropagation();
      if (switcher.classList.contains("open")) {
        if (state.pinned) closeAppList();
        else state.pinned = true;
      } else {
        state.pinned = true;
        openAppList();
      }
    });
  }

  if (gamesList) {
    var observer = new MutationObserver(function () { updateHeaderActiveApp(); });
    observer.observe(gamesList, { attributes: true, attributeFilter: ["class"], subtree: true });
  }
  window.addEventListener("hashchange", function () { updateHeaderActiveApp(); });
}

/* 左栏：迁移原生筛选 + 完全由原生筛选项动态构建的高级筛选（Master–Detail）+ 操作条与更多菜单 */
function buildChipsHtml() {
  /* 高级筛选条件只由原生描述 tags 动态构建，不加入脚本自定义条件 */
  return '<div class="af-panel" id="af-panel" aria-busy="false">' +
    '<div class="af-cats" id="af-cats" role="tablist" aria-orientation="vertical" aria-label="' + esc(TEXT.filterCatsLabel) + '"></div>' +
    '<div class="af-detail" role="tabpanel" id="af-tags-panel">' +
      '<div class="af-detail-head">' +
        '<span class="af-title" id="af-title"></span>' +
        '<span class="af-meta" id="af-meta"></span>' +
        '<button class="af-clear" id="af-clear" type="button" hidden>' + esc(TEXT.filterClear) + '</button>' +
      '</div>' +
      '<div class="af-tags" id="af-tags"></div>' +
      '<div class="af-empty" id="af-empty"></div>' +
    '</div>' +
  '</div>' +
  '<div class="filter_summary" aria-hidden="true" hidden><span id="filter-count" aria-hidden="true" hidden></span><span id="filter-active-tags"></span></div>';
}

function buildActiveBarHtml() {
  return '<div id="af-active-bar" role="group" aria-label="' + esc(TEXT.filterActiveLabel) + '" hidden>' +
    '<span class="af-ab-mark" aria-hidden="true"></span>' +
    '<div class="af-ab-groups" id="af-tokens"></div>' +
    '<button class="af-clear-all" id="af-clear-all" type="button">' + esc(TEXT.filterClearAll) + '</button>' +
  '</div>';
}

function buildActionsHtml() {
  return '<div class="sel-hint">' + esc(TEXT.selPrefix) + '<b id="sel-count">0</b>' + esc(TEXT.selSuffix) + '</div>' +
    '<div class="action-btns">' +
      '<button class="abtn" id="act-sell-manual" style="display:none"></button>' +
      '<button class="abtn" id="act-group">' + esc(TEXT.moreGroup) + '</button>' +
      '<button class="abtn more-btn" id="act-more">' + esc(TEXT.more) + '</button>' +
      '<div class="action-more-menu" id="action-more-menu">' +
        '<button id="act-sell-all">' + esc(TEXT.sellAll) + '</button>' +
        '<button id="act-sell-selected" style="display:none"></button>' +
        '<div class="sep"></div>' +
        '<button data-more="crates" data-app="440">' + esc(TEXT.moreCrates) + '</button>' +
        '<button data-more="cards" data-app="753">' + esc(TEXT.moreCards) + '</button>' +
        '<button data-more="dup">' + esc(TEXT.moreDup) + '</button>' +
        '<button data-more="gems" data-app="753" style="display:none"></button>' +
        '<button data-more="unpack" data-app="753" style="display:none"></button>' +
        '<button data-more="gems-all" data-app="753" style="display:none"></button>' +
        '<button data-more="unpack-all" data-app="753" style="display:none"></button>' +
        '<div class="sep"></div>' +
        '<button data-more="select-all">' + esc(TEXT.moreSelectAll) + '</button>' +
        '<button data-more="clear-sel" data-need-sel="1">' + esc(TEXT.moreClearSel) + '</button>' +
        '<button data-more="settings">' + esc(TEXT.moreSettings) + '</button>' +
      '</div>' +
    '</div>';
}

/* ---------- 高级筛选：按原生描述里的 tags 动态构建，首次展开时才加载当前应用全量库存与挂单 ---------- */

function buildFilterDefs(session) {
  var cats = [];
  var catMap = {};
  function addTag(t, amount) {
    if (!t || typeof t.category !== "string" || !t.internal_name) return;
    var catKey = t.category;
    var cat = catMap[catKey];
    if (!cat) {
      cat = catMap[catKey] = { key: catKey, name: String(t.localized_category_name || t.category), tags: [], tagMap: {} };
      cats.push(cat);
    }
    var tag = cat.tagMap[t.internal_name];
    if (!tag) {
      tag = cat.tagMap[t.internal_name] = {
        internal: String(t.internal_name),
        name: String(t.localized_tag_name || t.internal_name),
        color: t.color ? String(t.color) : "",
        count: 0
      };
      cat.tags.push(tag);
    }
    tag.count += amount;
  }
  if (session) {
    session.order.forEach(function (id) {
      var c = session.ctx[id];
      (c.assets || []).forEach(function (a) {
        if (!a || !a.assetid) return;
        var desc = (c.descriptions || {})[String(a.classid) + "_" + String(a.instanceid)];
        if (!desc) return;
        var amount = parseIntSafe(a.amount, 1) || 1;
        descriptionTags(desc).forEach(function (t) { addTag(t, amount); });
      });
    });
  }
  cats.forEach(function (cat) {
    cat.tags.sort(function (a, b) {
      var an = a.name.toUpperCase();
      var bn = b.name.toUpperCase();
      if (an < bn) return -1;
      if (an > bn) return 1;
      return 0;
    });
    delete cat.tagMap;
  });
  return { categories: cats };
}

function filterDefCategories() {
  var defs = app.filterDefs;
  return defs && defs.categories ? defs.categories : [];
}

function filterCatByKey(key) {
  var cats = filterDefCategories();
  for (var i = 0; i < cats.length; i++) {
    if (cats[i].key === key) return cats[i];
  }
  return null;
}

function filterTagName(catKey, internal) {
  var cat = filterCatByKey(catKey);
  if (cat) {
    for (var i = 0; i < cat.tags.length; i++) {
      if (cat.tags[i].internal === internal) return cat.tags[i].name;
    }
  }
  return internal;
}

function filterActiveCount() {
  var n = 0;
  Object.keys(state.tagFilters || {}).forEach(function (k) {
    var list = state.tagFilters[k];
    if (list && list.length) n += list.length;
  });
  return n;
}

function filterAnnounce(msg) {
  var el = document.getElementById("af-live");
  if (el) el.textContent = msg;
}

function ensureToggleBadge(btn) {
  if (!btn || btn.querySelector(".af-toggle-badge")) return;
  var badge = document.createElement("span");
  badge.className = "af-toggle-badge";
  badge.id = "toggle-badge";
  btn.appendChild(badge);
}

function ensureLiveRegion() {
  var el = document.getElementById("af-live");
  if (!el) {
    el = document.createElement("div");
    el.id = "af-live";
    el.className = "sih-sr-only";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    (document.getElementById("tabcontent_inventory") || document.body).appendChild(el);
  }
  return el;
}

function ensureActiveCat() {
  var cats = filterDefCategories();
  if (!cats.length) { state.activeCat = ""; return ""; }
  if (!state.activeCat || !filterCatByKey(state.activeCat)) state.activeCat = cats[0].key;
  return state.activeCat;
}

/* 预测「其它条件 + 本标签」的结果数，用于就地标记会产生空结果的组合 */
function filterResultCountWith(catKey, val) {
  if (typeof filteredItems !== "function") return 0;
  var saved = state.tagFilters[catKey];
  var list = (saved || []).slice();
  if (list.indexOf(val) < 0) list.push(val);
  state.tagFilters[catKey] = list;
  var n = 0;
  try { n = filteredItems().length; } catch (e) { n = 0; }
  if (saved) state.tagFilters[catKey] = saved;
  else delete state.tagFilters[catKey];
  return n;
}

function renderFilterSkeleton() {
  var cats = document.getElementById("af-cats");
  var tags = document.getElementById("af-tags");
  var a = "", b = "", i;
  for (i = 0; i < 6; i++) a += '<div class="af-skel-cat"></div>';
  for (i = 0; i < 10; i++) b += '<div class="af-skel-chip"></div>';
  if (cats) cats.innerHTML = a;
  if (tags) tags.innerHTML = b;
  setText(document.getElementById("af-title"), "");
  setText(document.getElementById("af-meta"), "");
  var clear = document.getElementById("af-clear");
  if (clear) clear.hidden = true;
  var panel = document.getElementById("af-panel");
  if (panel) panel.setAttribute("aria-busy", "true");
}

function renderFilterCats() {
  var box = document.getElementById("af-cats");
  if (!box) return;
  var html = "";
  filterDefCategories().forEach(function (cat) {
    var n = (state.tagFilters[cat.key] || []).length;
    var sel = cat.key === state.activeCat;
    html += '<button type="button" class="af-cat' + (n ? " has-active" : "") + '" role="tab" id="af-tab-' + esc(cat.key) +
      '" data-cat="' + esc(cat.key) + '" aria-selected="' + sel + '" aria-controls="af-tags-panel" tabindex="' + (sel ? "0" : "-1") + '">' +
      '<span class="af-cat-name">' + esc(cat.name) + '</span><span class="af-cat-badge">' + n + '</span></button>';
  });
  box.innerHTML = html;
}

function renderFilterTags() {
  var box = document.getElementById("af-tags");
  var cat = filterCatByKey(state.activeCat);
  if (!box || !cat) return;
  var panel = document.getElementById("af-tags-panel");
  if (panel) panel.setAttribute("aria-labelledby", "af-tab-" + cat.key);
  var chosen = state.tagFilters[cat.key] || [];
  setText(document.getElementById("af-title"), cat.name);
  setText(document.getElementById("af-meta"), chosen.length ? chosen.length + " / " + cat.tags.length : String(cat.tags.length));
  var clear = document.getElementById("af-clear");
  if (clear) clear.hidden = !chosen.length;
  box.innerHTML = cat.tags.map(function (t) {
    var on = chosen.indexOf(t.internal) >= 0;
    var zero = !on && filterResultCountWith(cat.key, t.internal) === 0;
    var dot = t.color ? '<i class="af-dot" style="background:#' + esc(t.color) + '"></i>' : "";
    return '<button type="button" class="af-chip' + (zero ? " zero" : "") + '" role="checkbox" aria-checked="' + on +
      '" data-fcat="' + esc(cat.key) + '" data-fval="' + esc(t.internal) +
      '" title="' + esc(t.name + " (" + t.count + ")" + (zero ? " · " + TEXT.filterZeroHint : "")) + '">' +
      '<span class="af-check">✓</span>' + dot + '<span class="af-label">' + esc(t.name) + '</span>' +
      '<span class="af-count">' + esc(t.count) + '</span></button>';
  }).join("");
  var empty = document.getElementById("af-empty");
  if (empty) empty.classList.remove("show");
}

/* 已选中选项条：面板之外常驻，按类目分组（组内 / 表 OR、组间 · 表 AND） */
function renderActiveBar() {
  var bar = document.getElementById("af-active-bar");
  var box = document.getElementById("af-tokens");
  if (!bar || !box) return;
  var html = "", groups = 0;
  filterDefCategories().forEach(function (cat) {
    var list = state.tagFilters[cat.key] || [];
    if (!list.length) return;
    if (groups) html += '<span class="af-group-sep" aria-hidden="true">·</span>';
    html += '<div class="af-group" data-group="' + esc(cat.key) + '">' +
      '<button type="button" class="af-group-name" data-goto="' + esc(cat.key) +
      '" aria-label="' + esc(TEXT.filterLocate + cat.name) + '">' + esc(cat.name) + '</button>';
    list.forEach(function (v, i) {
      if (i) html += '<span class="af-group-or" aria-hidden="true">/</span>';
      var label = cat.name + ":" + filterTagName(cat.key, v);
      html += '<button type="button" class="af-token" data-cat="' + esc(cat.key) + '" data-val="' + esc(v) +
        '" aria-label="' + esc(TEXT.filterRemove + label) + '" title="' + esc(label) + '">' +
        esc(filterTagName(cat.key, v)) + '<span class="x" aria-hidden="true">×</span></button>';
    });
    html += '</div>';
    groups++;
  });
  box.innerHTML = html;
  var wasHidden = bar.hidden;
  bar.hidden = groups === 0;
  if (groups && wasHidden) {
    bar.classList.add("enter");
    setTimeout(function () { bar.classList.remove("enter"); }, 20);
  }
  var badge = document.getElementById("toggle-badge");
  if (badge) setText(badge, filterActiveCount());
}

function renderFilterPanel() {
  if (!state.advanced) {
    /* 切换应用/收起后清掉隐藏面板里的旧条件 DOM */
    var cats = document.getElementById("af-cats");
    var tags = document.getElementById("af-tags");
    if (cats) cats.innerHTML = "";
    if (tags) tags.innerHTML = "";
    var p = document.getElementById("af-panel");
    if (p) p.setAttribute("aria-busy", "false");
    return;
  }
  var panel = document.getElementById("af-panel");
  if (app.filterDefsLoading) {
    renderFilterSkeleton();
    return;
  }
  if (panel) panel.setAttribute("aria-busy", "false");
  ensureActiveCat();
  renderFilterCats();
  renderFilterTags();
}

function applyAdvancedUI() {
  var opts = document.getElementById("filter_options");
  if (opts) {
    opts.classList.add("filter_collapsed");
    opts.classList.remove("filter_expanded");
  }
  var show = document.getElementById("filter_tag_show");
  var hide = document.getElementById("filter_tag_hide");
  if (show) show.style.visibility = state.advanced ? "hidden" : "visible";
  if (hide) hide.style.visibility = state.advanced ? "visible" : "hidden";
  var chips = document.getElementById("sih-filter-chips");
  if (chips) chips.classList.toggle("open", !!state.advanced);
  var btn = document.querySelector(".filter_tag_button");
  if (btn) {
    ensureToggleBadge(btn);
    btn.setAttribute("aria-expanded", String(!!state.advanced));
    btn.setAttribute("aria-controls", "sih-filter-chips");
    btn.classList.toggle("has-active", filterActiveCount() > 0);
  }
  ensureLiveRegion();
  renderFilterPanel();
  renderActiveBar();
  syncFilterUI();
}

function focusActiveTab() {
  if (!state.advanced) return;
  var t = document.getElementById("af-tab-" + state.activeCat);
  if (t && t.focus) t.focus();
}

function selectFilterCat(key, focus) {
  if (!filterCatByKey(key)) return;
  state.activeCat = key;
  renderFilterCats();
  renderFilterTags();
  if (focus) focusActiveTab();
}

function toggleFilterTag(catKey, val) {
  var list = state.tagFilters[catKey] ? state.tagFilters[catKey].slice() : [];
  var idx = list.indexOf(val);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(val);
  if (list.length) state.tagFilters[catKey] = list;
  else delete state.tagFilters[catKey];
  state.page = 1;
  state.selected.clear();
  state.activeId = null;
  syncFilterUI();
  renderAll();
  if (typeof ensureFilterData === "function") ensureFilterData();
  filterAnnounce(TEXT.filterCondition + (filterCatByKey(catKey) ? filterCatByKey(catKey).name : catKey) + ":" +
    filterTagName(catKey, val) + (idx >= 0 ? TEXT.filterOff : TEXT.filterOn));
}

function clearFilterTags(catKey) {
  var keys = catKey ? [catKey] : Object.keys(state.tagFilters || {});
  var had = false;
  keys.forEach(function (k) {
    if (state.tagFilters[k] && state.tagFilters[k].length) had = true;
    delete state.tagFilters[k];
  });
  if (!had) return;
  state.page = 1;
  state.selected.clear();
  state.activeId = null;
  syncFilterUI();
  renderAll();
  filterAnnounce(TEXT.filterCleared);
}

function setAdvancedFilters(open) {
  state.advanced = !!open;
  applyAdvancedUI();
  if (!state.advanced) {
    /* D1：收起时保留已选条件；按钮徽标与面板外的已选中选项条继续可见 */
    var btn = document.querySelector(".filter_tag_button");
    if (btn && btn.focus) btn.focus();
    return;
  }
  ensureFilterDefs().then(function () {
    if (!state.advanced) return;
    renderFilterPanel();
    syncFilterUI();
    focusActiveTab();
  });
}

function toggleAdvancedFilters() {
  setAdvancedFilters(!state.advanced);
}

function ensureFilterDefs() {
  var session = app.inv;
  if (!session) {
    renderFilterPanel();
    return Promise.resolve(false);
  }
  var seq = session.seq;
  if (app.filterDefs && app.filterDefsSeq === seq) {
    return Promise.resolve(true);
  }
  if (app.filterDefsJob && app.filterDefsSeq === seq) return app.filterDefsJob;
  app.filterDefsSeq = seq;
  app.filterDefs = null;
  app.filterDefsComplete = false;
  app.filterDefsLoading = true;
  renderFilterPanel();
  filterAnnounce(TEXT.filterLoading);
  /* 库存全量到位即构建筛选项，与网格口径一致，不再依赖挂单接口 */
  var job = Promise.resolve(typeof ensureInventoryLoaded === "function" ? ensureInventoryLoaded(Infinity) : false).then(function () {
    if (app.inv !== session || seq !== app.loadSeq) return false;
    app.filterDefs = buildFilterDefs(session);
    app.filterDefsComplete = true;
    return true;
  }, function () {
    return false;
  }).then(function (ok) {
    if (app.filterDefsJob === job) {
      app.filterDefsLoading = false;
      app.filterDefsJob = null;
      if (seq === app.loadSeq) {
        renderAll();
        renderFilterPanel();
        syncFilterUI();
        var n = filterDefCategories().length;
        filterAnnounce(TEXT.filterReadyPrefix + n + TEXT.filterReadySuffix);
      }
    }
    return ok;
  });
  app.filterDefsJob = job;
  return job;
}

function activeFilterSummary() {
  var tags = [];
  filterDefCategories().forEach(function (cat) {
    var vals = state.tagFilters[cat.key];
    if (!vals || !vals.length) return;
    var names = vals.map(function (v) { return filterTagName(cat.key, v); });
    tags.push(cat.name + ":" + names.join("/"));
  });
  return tags.join(" · ");
}

function bindChips(chips) {
  var cats = document.getElementById("af-cats");
  var tags = document.getElementById("af-tags");
  if (cats) {
    cats.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".af-cat") : null;
      if (t && !app.filterDefsLoading) selectFilterCat(t.getAttribute("data-cat"), true);
    });
    cats.addEventListener("keydown", function (e) {
      if (app.filterDefsLoading) return;
      var list = filterDefCategories(), idx = -1, i;
      for (i = 0; i < list.length; i++) {
        if (list[i].key === state.activeCat) { idx = i; break; }
      }
      if (idx < 0 || !list.length) return;
      var next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (idx + 1) % list.length;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (idx - 1 + list.length) % list.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = list.length - 1;
      if (next < 0) return;
      e.preventDefault();
      selectFilterCat(list[next].key, true);
    });
  }
  if (tags) {
    tags.addEventListener("click", function (e) {
      var c = e.target && e.target.closest ? e.target.closest(".af-chip") : null;
      if (c) toggleFilterTag(c.getAttribute("data-fcat"), c.getAttribute("data-fval"));
    });
  }
  var clear = document.getElementById("af-clear");
  if (clear) {
    clear.addEventListener("click", function () { clearFilterTags(state.activeCat); });
  }
  var bar = document.getElementById("af-active-bar");
  if (bar) {
    bar.addEventListener("click", function (e) {
      var g = e.target && e.target.closest ? e.target.closest(".af-group-name") : null;
      if (g) {
        var key = g.getAttribute("data-goto");
        if (!state.advanced) setAdvancedFilters(true);
        selectFilterCat(key, true);
        var cat = filterCatByKey(key);
        filterAnnounce(TEXT.filterLocated + (cat ? cat.name : key));
        return;
      }
      var t = e.target && e.target.closest ? e.target.closest(".af-token") : null;
      if (t) toggleFilterTag(t.getAttribute("data-cat"), t.getAttribute("data-val"));
    });
  }
  var clearAll = document.getElementById("af-clear-all");
  if (clearAll) {
    clearAll.addEventListener("click", function () { clearFilterTags(); });
  }
}

function bindActions(actions) {
  var moreBtn = actions.querySelector("#act-more");
  var menu = actions.querySelector("#action-more-menu");
  actions.querySelector("#act-sell-selected").addEventListener("click", function () {
    if (menu) menu.classList.remove("open");
    var items = selectedSellableItems();
    if (state.selected.size === 1 && items.length === 1) return openNativeSale(items[0]);
    quickSellItems(items);
  });
  actions.querySelector("#act-sell-manual").addEventListener("click", function () {
    var items = selectedSellableItems();
    if (state.selected.size === 1 && items.length === 1) return openNativeSale(items[0]);
    if (items.length > 1 && canSellSelectedItemsManually(items)) openManualSellDialog(items);
  });
  actions.querySelector("#act-sell-all").addEventListener("click", function () {
    if (menu) menu.classList.remove("open");
    runWithFullData(function () { quickSellItems(sellableItems()); });
  });
  actions.querySelector("#act-group").addEventListener("click", function () {
    menu.classList.remove("open");
    toggleGrouping();
  });
  moreBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (menu) menu.classList.toggle("open");
  });
  $$("button[data-more]", menu).forEach(function (b) {
    b.addEventListener("click", function () {
      var action = b.getAttribute("data-more");
      if (menu) menu.classList.remove("open");
      handleMoreAction(action, b);
    });
  });
}

/* ---------- 操作条：SEE 式快捷出售入口与低频操作可见性 ---------- */

/* SEE 的 getInventorySelectedMarketableItems / sellAll* 都只处理可售资产 */
function sellableFree(it) {
  return !!it && it.status === STATUS.FREE && it.marketable !== false && !isLocked(it) && ownInventory();
}
function sellableItems() { return filteredItems().filter(sellableFree); }
function selectedSellableItems() {
  var out = [];
  state.selected.forEach(function (id) {
    var it = getItem(id);
    if (sellableFree(it)) out.push(it);
  });
  return out;
}

function openNativeSale(it) {
  if (window.g_bMarketAllowed === false || it.appid !== state.appid) return toast("当前无法出售该物品");
  if (listingBusy || ownerBusy || quickSellRunning || quickSellQueue.length || state.loading || state.modal.running)
    return toast("请等待库存操作完成");
  // 框选或 Ctrl 取消选择后，原生详情可能仍指向另一件物品。
  selectNativeItem(it);
  var nativeItem = window.g_ActiveInventory && window.g_ActiveInventory.selectedItem;
  if (!nativeItem || String(nativeItem.appid) !== it.appid || String(nativeItem.contextid) !== it.contextid ||
      String(nativeItem.assetid) !== it.assetid || !nativeItem.description ||
      !boolFlag(nativeItem.description.marketable) || boolFlag(nativeItem.description.sealed) ||
      !sellableFree(it) || typeof window.SellCurrentSelection !== "function")
    return toast("无法确认 Steam 当前选中的物品，请重新选择");
  window.SellCurrentSelection();
}

/* SEE canSellSelectedItemsManually：multisell 需要同一 contextid 且均为 commodity 物品 */
function canSellSelectedItemsManually(items) {
  if (!items || !items.length) return false;
  var contextid = items[0].contextid;
  for (var i = 0; i < items.length; i++) {
    if (String(items[i].contextid) !== String(contextid) || items[i].commodity === false) return false;
  }
  return true;
}

/* SEE getIsTradingCard / getIsCrate：优先原生 tags，缺失时按 type 回退 */
function seeIsTradingCard(it) {
  var tags = it && it.tags ? it.tags : [];
  var type = String((it && it.type) || "");
  return tags.indexOf("item_class_2") >= 0 || /trading card/i.test(type) || type.indexOf(TEXT.cardTypeKeyword) >= 0;
}
function seeIsCrate(it) {
  var tags = it && it.tags ? it.tags : [];
  var type = String((it && it.type) || "");
  return tags.indexOf("Supply Crate") >= 0 || /武器箱|supply crate/i.test(type);
}

/* 每次网格渲染后同步「手动出售」按钮与更多菜单（SEE updateButtons + updateInventoryUI 的应用条件） */
function ownerActionTitle(action, full) {
  if (full) return action === "gems" ? "重复物品转宝石" : "拆开全部补充包";
  return action === "gems" ? TEXT.moreGems : TEXT.moreUnpack;
}

function syncActionUI() {
  var items = selectedSellableItems();
  var manual = document.getElementById("act-sell-manual");
  if (manual) {
    var single = state.selected.size === 1 && items.length === 1;
    var multi = items.length > 1 && canSellSelectedItemsManually(items);
    manual.style.display = window.g_bMarketAllowed !== false && (single || multi) ? "inline-flex" : "none";
    manual.textContent = single ? "出售" : TEXT.sellManualCount(items.length);
  }
  var menu = document.getElementById("action-more-menu");
  if (!menu) return;
  var kids = Array.prototype.slice.call(menu.children);
  function scopeLabel(scope, items) {
    var count = items.reduce(function (sum, it) { return sum + (Number(it.amount) || 1); }, 0);
    return "（" + scope + (state.inventoryDone ? " " + count + " 件" : "") + "）";
  }
  var all = menu.querySelector("#act-sell-all");
  var filtered = sellableItems();
  all.textContent = TEXT.sellAll;
  all.disabled = state.inventoryDone && !filtered.length;
  if (String(state.appid) === "753") {
    var cards = menu.querySelector("[data-more=cards]");
    var eligible = state.items.filter(function (it) { return sellableFree(it) && seeIsTradingCard(it); });
    cards.textContent = TEXT.moreCards + scopeLabel("全库存", eligible);
    cards.disabled = state.inventoryDone && !eligible.length;
  }
  kids.forEach(function (el) {
    if (el.tagName !== "BUTTON" || !el.hasAttribute("data-more")) return;
    var only = el.getAttribute("data-app");
    var needSel = el.getAttribute("data-need-sel") === "1";
    var show = (!only || only === String(state.appid)) && (!needSel || state.selected.size > 0);
    var action = el.dataset.more;
    if (show && (action === "gems-all" || action === "unpack-all")) {
      var kind = action.split("-")[0];
      var n = state.inventoryDone ? inventoryOwnerItems(kind).length : null;
      el.textContent = ownerActionTitle(kind, true) + "（全库存" + (n === null ? "" : " " + n + " 件") + "）";
      el.disabled = ownerBusy || n === 0 || state.loading;
    }
    if (action === "gems" || action === "unpack") {
      var count = selectedOwnerItems(action).length;
      show = show && count > 0;
      el.disabled = ownerBusy;
      el.textContent = (action === "gems" ? TEXT.moreGems : TEXT.moreUnpack) + " (" + count + ")";
    }
    el.style.display = show ? "" : "none";
  });
  kids.forEach(function (el, i) {
    if (!el.classList.contains("sep")) return;
    var visible = function (list) {
      return list.some(function (x) { return x.tagName === "BUTTON" && x.style.display !== "none"; });
    };
    el.style.display = (visible(kids.slice(0, i)) && visible(kids.slice(i + 1))) ? "" : "none";
  });
}

function handleMoreAction(action, btn) {
  if (action === "gems-all" || action === "unpack-all") {
    if (!ownInventory() || String(state.appid) !== "753" || ownerBusy || state.grouping || state.loading) return;
    runWithFullData(function () { openOwnerAction(action.split("-")[0], true); });
    return;
  }
  if (action === "gems" || action === "unpack") {
    openOwnerAction(action);
    return;
  }
  if (action === "select-all") {
    runWithFullData(function () {
      filteredItems().forEach(function (it) {
        if (isSelectable(it)) state.selected.add(it.id);
      });
      state.lastSelIndex = -1;
      renderGrid();
    });
    return;
  }
  if (action === "clear-sel") {
    state.selected.clear();
    state.lastSelIndex = -1;
    renderGrid();
    return;
  }
  if (action === "dup") {
    runWithFullData(function () {
      var seen = new Set();
      var dups = [];
      sellableItems().forEach(function (it) {
        var k = it.classid || it.marketHash || it.name;
        if (seen.has(k)) dups.push(it);
        else seen.add(k);
      });
      quickSellItems(dups);
    });
    return;
  }
  if (action === "cards" || action === "crates") {
    runWithFullData(function () {
      var match = action === "cards" ? seeIsTradingCard : seeIsCrate;
      /* SEE 的出售全部卡牌遍历当前应用的完整库存，搜索和筛选不限制范围。 */
      var items = action === "cards" ? state.items.filter(sellableFree) : sellableItems();
      quickSellItems(items.filter(match));
    });
    return;
  }
  if (action === "settings") {
    openSettingsDialog();
    return;
  }
}

function bindFilterToggle(btn) {
  if (!btn) return;
  if (!btn.dataset.sihFilterToggle) {
    btn.dataset.sihFilterToggle = "1";
    btn.removeAttribute("onclick");
    ensureToggleBadge(btn);
    /* 原生按钮是 div，补齐 button 语义与键盘触发 */
    if (btn.tagName !== "BUTTON") {
      btn.setAttribute("role", "button");
      if (!btn.hasAttribute("tabindex")) btn.setAttribute("tabindex", "0");
      btn.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") return;
        e.preventDefault();
        toggleAdvancedFilters();
      });
    }
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      toggleAdvancedFilters();
    });
  }
}

function syncFilterUI() {
  $$("#sih-filter-chips .af-chip").forEach(function (c) {
    var cat = c.getAttribute("data-fcat");
    var v = c.getAttribute("data-fval");
    var list = state.tagFilters[cat] || [];
    c.setAttribute("aria-checked", list.indexOf(v) >= 0 ? "true" : "false");
  });
  $$("#sih-filter-chips .af-cat").forEach(function (c) {
    var key = c.getAttribute("data-cat");
    var list = state.tagFilters[key] || [];
    c.classList.toggle("has-active", list.length > 0);
    var badge = c.querySelector(".af-cat-badge");
    if (badge) setText(badge, list.length);
  });
  var btn = document.querySelector(".filter_tag_button");
  if (btn) {
    btn.classList.toggle("has-active", filterActiveCount() > 0);
    var badge = document.getElementById("toggle-badge");
    if (badge) setText(badge, filterActiveCount());
  }
  renderActiveBar();
  var input = document.getElementById("filter_control");
  if (input) {
    var want = state.query || "";
    if (input.value !== want) input.value = want;
    if (input.placeholder !== TEXT.searchPlaceholder) input.placeholder = TEXT.searchPlaceholder;
  }
  var clearBtn = document.getElementById("filter_clear_btn");
  if (clearBtn) {
    if (!clearBtn.dataset.sihInit) {
      clearBtn.dataset.sihInit = "1";
      clearBtn.textContent = "×";
      clearBtn.title = TEXT.clearTitle;
    }
    clearBtn.style.display = state.query ? "block" : "none";
  }
}

function orderZoneChildren(zone, filterCtn, chips, opts, activeBar, actions) {
  var order = [filterCtn, chips, opts, activeBar, actions].filter(Boolean);
  if (!order.length) return;
  var cur = Array.prototype.slice.call(zone.children);
  /* af-live 是追加到容器末尾的兼容节点，不参与排序 */
  for (var i = 0; i < order.length; i++) {
    if (cur[i] !== order[i]) {
      order.forEach(function (n) { zone.appendChild(n); });
      return;
    }
  }
}

function mountFilterZone() {
  var left = document.querySelector(".inventory_page_left");
  if (!left) return null;
  var zone = document.getElementById("sih-filter-zone");
  if (!zone) {
    zone = document.createElement("div");
    zone.id = "sih-filter-zone";
    left.insertBefore(zone, left.firstChild);
  }

  var filterCtn = document.querySelector(".filter_ctn.inventory_filters") || document.querySelector(".filter_ctn");
  if (filterCtn && filterCtn.parentElement !== zone) zone.appendChild(filterCtn);

  var chips = document.getElementById("sih-filter-chips");
  if (!chips) {
    chips = document.createElement("div");
    chips.id = "sih-filter-chips";
    chips.innerHTML = buildChipsHtml();
    zone.appendChild(chips);
  }

  var opts = document.getElementById("filter_options");
  if (opts && opts.parentElement !== zone) zone.appendChild(opts);

  var activeBar = document.getElementById("af-active-bar");
  if (!activeBar) {
    var holder = document.createElement("div");
    holder.innerHTML = buildActiveBarHtml();
    activeBar = holder.firstElementChild;
    zone.appendChild(activeBar);
  }

  var actions = document.getElementById("sih-actions");
  if (!actions) {
    actions = document.createElement("div");
    actions.id = "sih-actions";
    actions.innerHTML = buildActionsHtml();
    zone.appendChild(actions);
    bindActions(actions);
  }

  if (!chips.dataset.sihChipsBound) {
    chips.dataset.sihChipsBound = "1";
    bindChips(chips);
  }
  orderZoneChildren(zone, filterCtn, chips, opts, activeBar, actions);

  var toggleBtn = filterCtn ? filterCtn.querySelector(".filter_tag_button") : null;
  bindFilterToggle(toggleBtn);
  bindZoneToggleFallback(zone);
  applyAdvancedUI();
  syncFilterUI();
  return zone;
}

/* 兜底：若原生按钮节点被 Steam 重新渲染，仍由本脚本接管展开/收起 */
function bindZoneToggleFallback(zone) {
  if (!zone || zone.dataset.sihZoneToggle) return;
  zone.dataset.sihZoneToggle = "1";
  zone.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(".filter_tag_button") : null;
    if (!btn) return;
    if (btn.dataset.sihFilterToggle) return;
    e.preventDefault();
    e.stopPropagation();
    bindFilterToggle(btn);
    toggleAdvancedFilters();
  }, true);
}

/* 网格、聚合、分页、物品选择 */
function getItem(id) { return state.itemById.get(id); }

function isLocked(it) {
  return !!it && (state.locks.assets.has(it.assetid) || ownerLocks.has(it.id));
}

/* 原生消耗操作可用于部分不可售物品，出售入口仍单独按 sellableFree 过滤。 */
function isSelectable(it) {
  return sellableFree(it) || canUseOwnerAction(it, "gems") || canUseOwnerAction(it, "unpack");
}

function matchesTagFilters(it) {
  var cats = Object.keys(state.tagFilters || {});
  if (!cats.length) return true;
  var tags = it.tags || [];
  for (var i = 0; i < cats.length; i++) {
    var sel = state.tagFilters[cats[i]];
    if (!sel || !sel.length) continue;
    var hit = false;
    for (var j = 0; j < sel.length; j++) {
      if (tags.indexOf(sel[j]) >= 0) { hit = true; break; }
    }
    if (!hit) return false;
  }
  return true;
}

function matches(it) {
  if (state.query) {
    var q = state.query.toLowerCase();
    if (it.name.toLowerCase().indexOf(q) < 0) return false;
  }
  if (!matchesTagFilters(it)) return false;
  return true;
}

function miscKey(it) {
  if (it.status === STATUS.PROTECTED) return "protected|" + (it.protectUntil ? String(it.protectUntil).split(" ")[0] : "");
  if (it.status === STATUS.UNTRADABLE) return "untradable";
  if (it.status === STATUS.LISTED) return "listed";
  return "free";
}

function filteredItems() { return state.items.filter(matches); }

function inventoryGroupKey(it) {
  var hash = !it.missingMarketHash && String(it.marketHash || "").trim();
  var price = it.status === STATUS.LISTED && supportsInplaceListing(it.appid)
    ? (it.listing ? it.listing.buyer : app.inv && app.inv.listingState === "loading" ? "loading" : it.id) : null;
  return JSON.stringify([String(it.appid), it.name, miscKey(it), hash ? it.marketHash : null, hash ? null : it.id, price]);
}

function buildGroups(list) {
  var map = new Map();
  list.forEach(function (it) {
    var key = inventoryGroupKey(it);
    if (!map.has(key)) map.set(key, { rep: it, ids: [] });
    map.get(key).ids.push(it.id);
  });
  return Array.from(map.values());
}

function allUnits() { return state.grouped ? buildGroups(filteredItems()) : filteredItems(); }
function unitFirstId(u) { return u.ids ? u.ids[0] : u.id; }
function unitHasId(u, id) { return u.ids ? u.ids.indexOf(id) >= 0 : u.id === id; }

/* 非聚合且无筛选时按当前应用预计总数计算页数（未加载的后续页按需拉取） */
function pageTotalUnits(units) {
  var total = units.length;
  if (!state.grouped && !hasActiveFilter()) total = Math.max(total, state.totalCount || 0);
  return total;
}

function displayTotalCount() {
  var filtered = filteredItems().length;
  if (state.grouped || hasActiveFilter()) return filtered;
  return Math.max(filtered, state.totalCount || 0);
}

function recompute() {
  var u = allUnits();
  state.maxPage = Math.max(1, Math.ceil(pageTotalUnits(u) / state.perPage));
  state.page = clamp(state.page || 1, 1, state.maxPage);
  pageUnits = u.slice((state.page - 1) * state.perPage, state.page * state.perPage);
  if (!state.activeId || !pageUnits.some(function (x) { return unitHasId(x, state.activeId); })) {
    state.activeId = pageUnits.length ? unitFirstId(pageUnits[0]) : null;
  }
}

function renderAll() {
  recompute();
  renderGrid();
  renderRight();
  renderPager();
}

function renderPager() {
  var cur = document.getElementById("pagecontrol_cur");
  var max = document.getElementById("pagecontrol_max");
  var input = document.getElementById("pagecontrol_input");
  var first = document.getElementById("pagebtn_first");
  var prev = document.getElementById("pagebtn_previous");
  var next = document.getElementById("pagebtn_next");
  var last = document.getElementById("pagebtn_last");
  setText(cur, state.page);
  setText(max, state.maxPage);
  if (input && document.activeElement !== input) input.value = state.page;
  if (first) first.disabled = state.page <= 1;
  if (prev) prev.disabled = state.page <= 1;
  if (next) next.disabled = state.page >= state.maxPage;
  if (last) last.disabled = state.page >= state.maxPage;
}

function goPage(p) {
  var mp = Math.max(1, Math.ceil(pageTotalUnits(allUnits()) / state.perPage));
  state.page = clamp(parseInt(p, 10) || 1, 1, mp);
  state.selected.clear();
  state.lastSelIndex = -1;
  state.activeId = null;
  state.pageLoading = !state.grouped && !hasActiveFilter() && !state.inventoryDone &&
    (state.page * state.perPage > state.items.length);
  renderAll();
  if (typeof ensurePageReady === "function") ensurePageReady(state.page);
}

function statusText(it) {
  if (it.status === STATUS.PROTECTED) return it.protectUntil ? TEXT.titleProtectUntil + it.protectUntil : TEXT.titleProtected;
  if (it.status === STATUS.UNTRADABLE) return TEXT.titleUntradable;
  if (it.status === STATUS.LISTED) return TEXT.titleListed;
  return TEXT.titleFree;
}

function priceCentsForTile(it) {
  if (getSetting("INVENTORY_PRICE_LABELS") !== 1) return 0;
  if (it.status === STATUS.LISTED) return it.listing ? it.listing.buyer : 0;
  if (!it.marketable) return 0;
  var book = cachedDisplayBook(it);
  if (!book) return 0;
  var algo = Number(getSetting("PRICE_ALGORITHM"));
  var listing = seeListingNetCents(book.sellOrders) || (book.low ? netCentsFromBuyer(centsFromMoney(book.low)) : 0);
  var buy = book.buyOrder ? netCentsFromBuyer(centsFromMoney(book.buyOrder)) : seeBuyOrderNetCents(book.buyOrders);
  var net = algo === 3 && buy ? buy : listing;
  if (algo === 4 || !net) return Infinity; /* SEE 无可用价格时的角标，仅用于展示 */
  return buyerCentsFromNet(Math.max(net, buy));
}

function decorateTile(tile, unit, index) {
  var it = unit.rep || unit;
  var count = unit.ids ? unit.ids.length : 0;
  var selected = count ? unit.ids.filter(function (id) { return state.selected.has(id); }).length : 0;
  tile.parentElement.classList.add("sih-visible");
  tile.parentElement.style.order = index;
  tile.dataset.id = it.id;
  tile.dataset.mkey = it.marketHash ? marketKeyOf(it) : "";
  tile.classList.toggle("selectable", isSelectable(it));
  tile.classList.toggle("group-rep", !!count);
  tile.classList.toggle("partial", selected > 0 && selected < count);
  tile.classList.toggle("activeInfo", unitHasId(unit, state.activeId));
  tile.classList.toggle("selected", count ? selected === count : state.selected.has(it.id));
  tile.classList.toggle("dimmed", isLocked(it));
  applyPriceBadgeToTile(tile, it);
  var badge = "";
  if (it.status === STATUS.PROTECTED) {
    badge = '<span data-sih-badge class="state-badge protected">' + esc(TEXT.badgeProtected + (it.protectUntil ? it.protectUntil.slice(5, 10) : "")) + '</span>';
  } else if (it.status === STATUS.UNTRADABLE) {
    badge = '<span data-sih-badge class="state-badge untradable">' + esc(TEXT.badgeUntradable) + '</span>';
  } else if (it.status === STATUS.LISTED) {
    var pending = !it.listing && app.inv && app.inv.listingState === "loading";
    badge = '<span data-sih-badge class="state-badge listed">' + esc(pending ? "查价中" : count ? TEXT.badgeGroupListed : TEXT.badgeListed) + '</span>';
  }
  tile.insertAdjacentHTML("beforeend", badge +
    (count ? '<div data-sih-badge class="group-count">×' + count + '</div>' : '') +
    '<div data-sih-badge class="item-name">' + esc(it.name) + '</div>');
}

function gridIsWaiting() {
  if (state.pageLoading) return true;
  return !!(state.loading && !pageUnits.length && !state.items.length);
}

/* 当前页卡片价格角标：按 SEE 的逐格串行加载方式取价，到价只更新对应格子角标，失败重试一次，不重绘整个网格 */
var tileQuotePool = null;
var tileQuoteFailed = {};

function tileQuoteSig() {
  return pageUnits.map(unitFirstId).join(",");
}

/* 当前页是否仍包含该 marketKey：翻页/筛选后据此丢弃不再需要的排队任务 */
function tilePageHasKey(key) {
  for (var i = 0; i < pageUnits.length; i++) {
    var it = getItem(unitFirstId(pageUnits[i]));
    if (it && it.marketHash && marketKeyOf(it) === key) return true;
  }
  return false;
}

function tileQuoteRand(min, max) {
  if (max <= min) return Math.max(0, min);
  return min + Math.floor(Math.random() * (max - min + 1));
}

function tileQuoteCandidates() {
  if (getSetting("INVENTORY_PRICE_LABELS") !== 1) return [];
  var jobs = [];
  var seen = {};
  pageUnits.forEach(function (u) {
    var it = getItem(unitFirstId(u));
    if (!it || !it.marketHash) return;
    if (it.status === STATUS.LISTED || it.status === STATUS.UNTRADABLE) return;
    if (it.marketable === false) return;
    if (cachedDisplayBook(it)) return;
    var key = marketKeyOf(it);
    if (seen[key] || tileQuoteFailed[key] > Date.now()) return;
    seen[key] = 1;
    jobs.push({ it: it, key: key, retried: false });
  });
  return jobs;
}

function applyPriceBadgeToTile(tile, it) {
  var pc = priceCentsForTile(it);
  var priceEl = tile.querySelector(".inventory_item_price[data-sih-badge]");
  if (!pc) {
    if (priceEl) priceEl.remove();
    return;
  }
  if (!priceEl) {
    priceEl = document.createElement("div");
    priceEl.dataset.sihBadge = "";
    var icon = tile.querySelector("img");
    if (icon && icon.nextSibling) tile.insertBefore(priceEl, icon.nextSibling);
    else tile.appendChild(priceEl);
  }
  priceEl.className = "inventory_item_price" + (it.status === STATUS.LISTED ? " listed" : "");
  priceEl.textContent = pc === Infinity ? "∞" : fmtCents(pc);
}

function refreshTilesForKey(key) {
  var holder = document.getElementById("inventories");
  if (!holder) return;
  var tiles = holder.querySelectorAll(".sih-visible .item[data-id]");
  for (var i = 0; i < tiles.length; i++) {
    var tile = tiles[i];
    if (tile.getAttribute("data-mkey") !== key) continue;
    var it = getItem(tile.getAttribute("data-id"));
    if (it) applyPriceBadgeToTile(tile, it);
  }
}

function tileQuoteRelease(pool) {
  if (tileQuotePool === pool) tileQuotePool = null;
}

function tileQuoteAfter(pool, min, max) {
  pool.active = false;
  if (pool.stale) {
    tileQuoteRelease(pool);
    return;
  }
  var delay = max > 0 ? tileQuoteRand(min, max) : 0;
  if (delay <= 0) {
    tileQuotePump(pool);
    return;
  }
  pool.timer = setTimeout(function () {
    pool.timer = 0;
    tileQuotePump(pool);
  }, delay);
}

function tileQuotePump(pool) {
  if (pool.stale) {
    if (!pool.active) tileQuoteRelease(pool);
    return;
  }
  if (pool.active || pool.timer) return;
  while (pool.idx < pool.jobs.length) {
    var job = pool.jobs[pool.idx++];
    if (cachedDisplayBook(job.it) || tileQuoteFailed[job.key] > Date.now() || !tilePageHasKey(job.key)) continue;
    pool.active = true;
    (function (j) {
      displayOrderBook(j.it).then(function () {
        tileQuoteAfter(pool, CONFIG.tileQuoteDelayMin, CONFIG.tileQuoteDelayMax);
      }, function (err) {
        if (err && err.aborted) {
          tileQuoteAfter(pool, 0, 0);
          return;
        }
        if (pool.stale) {
          tileQuoteAfter(pool, 0, 0);
          return;
        }
        if (!j.retried) {
          j.retried = true;
          pool.jobs.push(j);
          tileQuoteAfter(pool, CONFIG.tileQuoteRetryDelayMin, CONFIG.tileQuoteRetryDelayMax);
          return;
        }
        tileQuoteFailed[j.key] = Date.now() + 10000;
        tileQuoteAfter(pool, CONFIG.tileQuoteDelayMin, CONFIG.tileQuoteDelayMax);
      });
    })(job);
    return;
  }
  tileQuoteRelease(pool);
}

function requestTileQuotes() {
  if (getSetting("INVENTORY_PRICE_LABELS") !== 1) {
    if (tileQuotePool) {
      tileQuotePool.stale = true;
      if (tileQuotePool.timer) { clearTimeout(tileQuotePool.timer); tileQuotePool.timer = 0; }
    }
    tileQuotePool = null;
    return;
  }
  if (!app.batchReady) return;
  if (typeof gridIsWaiting === "function" && gridIsWaiting()) return;
  var jobs = tileQuoteCandidates();
  var sig = tileQuoteSig();
  var pool = tileQuotePool;
  if (pool && !pool.stale && pool.sig === sig) {
    jobs.forEach(function (job) {
      if (pool.known[job.key]) return;
      pool.known[job.key] = 1;
      pool.jobs.push(job);
    });
    if (!pool.active && !pool.timer && pool.idx < pool.jobs.length) tileQuotePump(pool);
    return;
  }
  if (pool) {
    pool.stale = true;
    if (pool.timer) {
      clearTimeout(pool.timer);
      pool.timer = 0;
    }
  }
  if (!jobs.length) {
    tileQuotePool = null;
    return;
  }
  var known = {};
  jobs.forEach(function (job) { known[job.key] = 1; });
  pool = { sig: sig, stale: false, jobs: jobs, known: known, idx: 0, active: false, timer: 0 };
  tileQuotePool = pool;
  tileQuotePump(pool);
}

/* 原生分页会延迟挂载。先取已有节点，再取 Steam 缓存，尚未加载的资产交给同一套 Steam 构造方法。 */
function sessionAsset(it, element) {
  var session = app.inv && app.inv.ctx[it.contextid];
  var desc = session && session.descriptions[it.classid + "_" + it.instanceid];
  if (!desc) return null;
  return { appid: it.appid, contextid: it.contextid, assetid: it.assetid,
    classid: it.classid, instanceid: it.instanceid, amount: it.amount,
    description: desc, element: element, homeElement: element && element.parentElement };
}

function nativeTile(root, page, it) {
  var data = window.g_rgAppContextData && window.g_rgAppContextData[it.appid];
  var ctx = data && data.rgContexts && data.rgContexts[it.contextid];
  var inv = ctx && ctx.inventory;
  var asset = inv && inv.m_rgAssets && inv.m_rgAssets[it.assetid];
  var tile = document.getElementById(it.id);
  if (tile && tile.dataset.sihTemporary && asset && asset.element && tile !== asset.element) {
    tile.parentElement.remove();
    tile = asset.element;
  }
  if (tile && tile.isConnected && !root.contains(tile)) return null;
  if (!tile && asset) tile = asset.element;
  if (!tile && inv && inv.CreateEmptyItemHolder && inv.BuildItemElement) {
    var slot = inv.CreateEmptyItemHolder(state.page - 1);
    var item = slot.children(".item");
    asset = sessionAsset(it, item[0]);
    if (!asset) return null;
    inv.BuildItemElement(asset, item);
    tile = item[0];
    tile.dataset.sihTemporary = "1";
  }
  if (!tile || tile.id !== it.id || !tile.parentElement) return null;
  if (!root.contains(tile)) page.appendChild(tile.parentElement);
  if (inv && inv.LoadItemImage && window.$J) inv.LoadItemImage(window.$J(tile));
  return tile;
}

function drawNativeGrid(holder) {
  var waiting = gridIsWaiting();
  var active = window.g_ActiveInventory;
  var first = active && active.m_rgPages && active.m_rgPages[0];
  var page = first && first.m_$Page && first.m_$Page[0];
  if (!page || !holder.contains(page)) page = holder.querySelector('.inventory_ctn:not([style*="display: none"]) .inventory_page');
  var root = page && page.parentElement;
  var visible = new Set(waiting ? [] : pageUnits.map(unitFirstId));
  $$(".sih-visible", holder).forEach(function (slot) {
    slot.classList.remove("sih-visible");
    slot.style.order = "";
    var tile = slot.querySelector(".item[data-id]");
    if (!tile) return;
    if (tile.dataset.sihTemporary && (!visible.has(tile.id) || !root || !root.contains(tile))) {
      slot.remove();
      return;
    }
    tile.classList.remove("selectable", "selected", "partial", "activeInfo", "dimmed", "group-rep");
    delete tile.dataset.id;
    delete tile.dataset.mkey;
    $$("[data-sih-badge]", tile).forEach(function (el) { el.remove(); });
  });
  $$(".sih-grid-active", holder).forEach(function (el) { el.classList.remove("sih-grid-active"); });
  holder.setAttribute("aria-busy", String(waiting));
  holder.dataset.sihHint = waiting ? "正在加载库存…" : pageUnits.length ? "" : TEXT.empty;
  if (!root || (active && active.m_appid && String(active.m_appid) !== String(state.appid))) return;
  root.classList.add("sih-grid-active");
  var shown = 0;
  if (!waiting) pageUnits.forEach(function (unit, i) {
    var tile = nativeTile(root, page, unit.rep || unit);
    if (!tile) return;
    decorateTile(tile, unit, i);
    shown++;
  });

  // 与 Steam 的 EnsurePageItemsCreated 一致，空格仅用于补齐页面，不绑定资产。
  var needed = state.perPage - shown;
  var blanks = $$(".inventory_page > .itemHolder.disabled:empty", root);
  blanks.forEach(function (slot, i) {
    slot.classList.toggle("sih-fill", i < needed);
  });
  for (var i = blanks.length; i < needed; i++) {
    var blank = document.createElement("div");
    blank.className = "itemHolder disabled sih-fill";
    page.appendChild(blank);
  }
}

function renderGrid() {
  var holder = document.getElementById("inventories");
  if (!holder) return;
  var waiting = gridIsWaiting();
  drawNativeGrid(holder);
  var totalFiltered = filteredItems().length;
  var countEl = document.getElementById("filter-count");
  if (countEl) {
    countEl.textContent = state.grouped
      ? pageUnits.length + " / " + allUnits().length + " 组 · " + totalFiltered + " 件"
      : pageUnits.length + " / " + displayTotalCount() + " 件";
  }
  var tagEl = document.getElementById("filter-active-tags");
  if (tagEl) {
    var tags = typeof activeFilterSummary === "function" ? activeFilterSummary() : "";
    tagEl.textContent = tags;
  }

  setText(document.getElementById("sel-count"), state.selected.size);

  var freeN = 0;
  state.selected.forEach(function (id) {
    var it = getItem(id);
    if (sellableFree(it)) freeN++;
  });
  var sellBtn = document.getElementById("act-sell-selected");
  if (sellBtn) {
    sellBtn.style.display = freeN ? "inline-flex" : "none";
    sellBtn.textContent = TEXT.selectedCount(freeN);
  }
  if (typeof syncActionUI === "function") syncActionUI();
  if (typeof renderActiveBar === "function") renderActiveBar();
  if (!waiting) requestTileQuotes();
}

/* SEE 式选择：点击卡片即选中（同时刷新右侧详情）；Ctrl/Meta 追加或移除，Shift 从上一次选中位置批量选择。
   jQuery UI selectable 的 selecting/selected 语义在本脚本里由一次 click 完成，范围限于当前页可见单元。 */
function unitIndexOf(id) {
  for (var i = 0; i < pageUnits.length; i++) {
    if (unitHasId(pageUnits[i], id)) return i;
  }
  return -1;
}

function selectableIdsOfUnit(u) {
  var ids = u.ids || [u.id];
  return ids.filter(function (x) {
    var m = getItem(x);
    return m && isSelectable(m);
  });
}

function selectionRejectReason(unit) {
  var ids = unit.ids || [unit.id];
  var anyUnselectable = ids.some(function (x) { var m = getItem(x); return m && !isSelectable(m); });
  return anyUnselectable ? TEXT.toastNotSelectable : (ids.length ? TEXT.toastExclusive : "");
}

function onGridClick(e) {
  var tile = e.target && e.target.closest ? e.target.closest(".item") : null;
  if (!tile || !tile.closest("#inventories")) return;
  var id = tile.getAttribute("data-id");
  var it = getItem(id);
  if (!it) return;
  e.preventDefault();
  e.stopPropagation();
  handleGridSelection(e, it, id);
  selectItem(id);
}

function handleGridSelection(e, it, id) {
  var idx = unitIndexOf(id);
  if (idx < 0) return;
  var unit = pageUnits[idx];

  /* Shift：把上一次选中位置与当前位置之间的可见单元全部选中（追加，不清空已有选择） */
  if (e.shiftKey && state.lastSelIndex > -1) {
    var lo = Math.min(state.lastSelIndex, idx);
    var hi = Math.max(state.lastSelIndex, idx);
    for (var k = lo; k <= hi; k++) {
      selectableIdsOfUnit(pageUnits[k]).forEach(function (x) { state.selected.add(x); });
    }
    state.lastSelIndex = -1; /* SEE: 范围选择后重置 previousSelection */
    return;
  }

  state.lastSelIndex = idx;
  var candidates = selectableIdsOfUnit(unit);
  if (e.ctrlKey || e.metaKey) {
    if (!candidates.length) return;
    var allSel = candidates.every(function (x) { return state.selected.has(x); });
    candidates.forEach(function (x) {
      if (allSel) state.selected.delete(x);
      else state.selected.add(x);
    });
    return;
  }

  /* SEE 的 selectable 单选语义：普通点击（含不可售物品）先清空已有选择 */
  state.selected.clear();
  if (!candidates.length) {
    if (it.status !== STATUS.LISTED || !supportsInplaceListing(it.appid)) toast(selectionRejectReason(unit));
    return;
  }
  candidates.forEach(function (x) { state.selected.add(x); });
}

function bindGridDrag(holder) {
  holder.addEventListener("dragstart", function (e) { e.preventDefault(); });
  holder.addEventListener("mousedown", function (down) {
    if (down.button !== 0 || !ownInventory() || gridIsWaiting()) return;
    var units = pageUnits;
    var tiles = $$(".item[data-id]", holder);
    var box, hits = [];
    function move(e) {
      if (units !== pageUnits || !tiles.length || !tiles[0].isConnected) return finish();
      var w = Math.abs(e.clientX - down.clientX), h = Math.abs(e.clientY - down.clientY);
      if (!box && Math.max(w, h) < 5) return;
      if (!box) {
        box = document.createElement("div");
        box.id = "sih-marquee";
        document.body.appendChild(box);
      }
      var x = Math.min(e.clientX, down.clientX), y = Math.min(e.clientY, down.clientY);
      Object.assign(box.style, { left:x+"px", top:y+"px", width:w+"px", height:h+"px" });
      hits = [];
      tiles.forEach(function (tile) {
        var i = unitIndexOf(tile.dataset.id);
        if (i < 0) return;
        var r = tile.getBoundingClientRect();
        var hit = r.left <= x+w && r.right >= x && r.top <= y+h && r.bottom >= y;
        var ids = hit ? selectableIdsOfUnit(units[i]) : [];
        tile.classList.toggle("sih-drag-hit", ids.length > 0);
        if (ids.length) hits.push(i);
      });
    }
    function finish(e) {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", finish);
      window.removeEventListener("blur", finish);
      document.removeEventListener("keydown", cancel);
      if (!box) return;
      box.remove();
      tiles.forEach(function (tile) { tile.classList.remove("sih-drag-hit"); });
      if (!e || e.type !== "mouseup" || pageUnits !== units) return;
      function suppress(click) { click.stopImmediatePropagation(); }
      window.addEventListener("click", suppress, true);
      setTimeout(function () { window.removeEventListener("click", suppress, true); }, 0);
      if (!down.ctrlKey && !down.metaKey && !down.shiftKey) state.selected.clear();
      hits.forEach(function (i) {
        selectableIdsOfUnit(units[i]).forEach(function (id) { state.selected.add(id); });
      });
      state.lastSelIndex = hits.length ? hits[hits.length - 1] : -1;
      if (hits.length) selectItem(unitFirstId(units[state.lastSelIndex]));
      else renderGrid();
    }
    function cancel(e) { if (e.key === "Escape") finish(); }
    document.addEventListener("keydown", cancel);
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", finish);
    window.addEventListener("blur", finish);
  });
}

function mountGrid() {
  var holder = document.getElementById("inventories");
  if (!holder) return;
  var zone = document.getElementById("sih-filter-zone");
  var toolbar = document.querySelector("fieldset.sme-inv-toolbar");
  if (zone && toolbar && zone.nextElementSibling !== toolbar) zone.after(toolbar);
  if (app.grid === holder) return;
  app.grid = holder;
  bindGridDrag(holder);
  holder.addEventListener("click", onGridClick, true);
  if (app.gridObserver) app.gridObserver.disconnect();
  app.gridObserver = new MutationObserver(function (changes) {
    if (changes.some(function (change) {
      return Array.from(change.addedNodes).some(function (el) {
        return el.matches && el.matches(".inventory_ctn, .inventory_page, .itemHolder:not(.sih-visible):not(.sih-fill), .item");
      });
    })) drawNativeGrid(holder);
  });
  app.gridObserver.observe(holder, { childList: true, subtree: true });
  drawNativeGrid(holder);
}

function bindPageControls() {
  var first = document.getElementById("pagebtn_first");
  var prev = document.getElementById("pagebtn_previous");
  var next = document.getElementById("pagebtn_next");
  var last = document.getElementById("pagebtn_last");
  var goBtn = document.getElementById("pagecontrol_go");
  var input = document.getElementById("pagecontrol_input");
  function jumpTo() {
    if (!input) return;
    var v = parseInt(input.value, 10);
    goPage(isNaN(v) ? state.page : v);
    input.value = state.page;
  }
  if (first) first.addEventListener("click", function () { goPage(1); });
  if (prev) prev.addEventListener("click", function () { goPage(state.page - 1); });
  if (next) next.addEventListener("click", function () { goPage(state.page + 1); });
  if (last) last.addEventListener("click", function () { goPage(state.maxPage); });
  if (goBtn) goBtn.addEventListener("click", jumpTo);
  if (input) input.addEventListener("keydown", function (e) { if (e.key === "Enter") jumpTo(); });
}

function cleanupForeignPager() {
  var pc = document.getElementById("inventory_pagecontrols");
  if (!pc) return;
  function sweep(parent) {
    Array.prototype.slice.call(parent.children).forEach(function (ch) {
      if (!ch.classList.contains("sih-pager-node")) parent.removeChild(ch);
    });
  }
  sweep(pc);
  var btns = pc.querySelector(".page-btns");
  if (btns) sweep(btns);
}

function mountPagecontrols() {
  var pc = document.getElementById("inventory_pagecontrols");
  if (!pc) return;
  if (!document.getElementById("pagecontrol_input")) {
    pc.innerHTML = '<div class="sih-pager-node page-jump">' +
        '<input class="sih-pager-node" type="text" id="pagecontrol_input" value="1" aria-label="' + esc(TEXT.pagerJumpLabel) + '">' +
        '<button class="sih-pager-node" type="button" id="pagecontrol_go">' + esc(TEXT.pagerGo) + '</button>' +
      '</div>' +
      '<div class="sih-pager-node page-btns">' +
        '<button class="sih-pager-node pagecontrol_element pagebtn" id="pagebtn_first" title="' + esc(TEXT.pagerFirst) + '">&lt;&lt;</button>' +
        '<button class="sih-pager-node pagecontrol_element pagebtn" id="pagebtn_previous" title="' + esc(TEXT.pagerPrev) + '">&lt;</button>' +
        '<div class="sih-pager-node pagecontrol_element pagecounts">' + esc(TEXT.pagerPagePrefix) + '<span id="pagecontrol_cur">1</span>' + esc(TEXT.pagerMid) + '<span id="pagecontrol_max">1</span>' + esc(TEXT.pagerSuffix) + '</div>' +
        '<button class="sih-pager-node pagecontrol_element pagebtn" id="pagebtn_next" title="' + esc(TEXT.pagerNext) + '">&gt;</button>' +
        '<button class="sih-pager-node pagecontrol_element pagebtn" id="pagebtn_last" title="' + esc(TEXT.pagerLast) + '">&gt;&gt;</button>' +
      '</div>';
    bindPageControls();
  }
  cleanupForeignPager();
  if (!app.pagecontrolsObserver && typeof MutationObserver !== "undefined") {
    app.pagecontrolsObserver = new MutationObserver(function () { cleanupForeignPager(); });
    app.pagecontrolsObserver.observe(pc, { childList: true, subtree: true });
  }
  renderPager();
}

function setGroupMenuLabel() {
  var btn = document.getElementById("act-group");
  if (btn) btn.textContent = state.grouped ? TEXT.moreUngroup : TEXT.moreGroup;
}

function toggleGrouping() {
  if (state.grouping) return;
  function switchView() {
    state.grouped = !state.grouped;
    setGroupMenuLabel();
    state.page = 1;
    state.selected.clear();
    state.activeId = null;
    renderAll();
  }
  if (state.grouped || state.inventoryDone) return switchView();
  var session = app.inv;
  if (!session) return;
  state.grouping = true;
  if (supportsInplaceListing(session.appid) && !session.listingState) loadListingPrices(session);
  ensureFullData().then(function () {
    if (session !== app.inv) return;
    state.grouping = false;
    if (state.inventoryDone) switchView();
  }, function () {
    if (session === app.inv) state.grouping = false;
  });
}

function selectItem(id) {
  state.activeId = id;
  renderGrid();
  renderRight();
}

/* 右侧双标签：物品信息（原生 #iteminfo）+ 市场信息（#panel-market）；SEE 式快捷出售无队列条，日志由 mountOverlays 挂载 */
function marketStatusLabel(status) {
  if (status === STATUS.PROTECTED) return TEXT.statusProtected;
  if (status === STATUS.UNTRADABLE) return TEXT.statusUntradable;
  if (status === STATUS.LISTED) return TEXT.statusListed;
  return TEXT.statusFree;
}

function mountRightPanel() {
  var right = document.querySelector(".inventory_page_right");
  if (!right) return null;
  bindNativeMarketLinks(right);
  if (!document.getElementById("sih-right-tabs")) {
    var tabs = document.createElement("div");
    tabs.id = "sih-right-tabs";
    tabs.innerHTML = '<button class="right-tab active" data-tab="native">' + esc(TEXT.tabNative) + '</button>' +
      '<button class="right-tab" data-tab="market">' + esc(TEXT.tabMarket) + '</button>';
    right.insertBefore(tabs, right.firstChild);
    tabs.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".right-tab") : null;
      if (!b) return;
      switchRightTab(b.getAttribute("data-tab"));
    });
  }
  if (!document.getElementById("panel-market")) {
    var panel = document.createElement("div");
    panel.id = "panel-market";
    panel.className = "right-panel";
    right.appendChild(panel);
  }
  applyRightTab();
  return right;
}

/* Steam 会重新渲染原生物品信息。为每次生成的市场链接设置新标签页。 */
function bindNativeMarketLinks(right) {
  function updateLinks() {
    $$("#iteminfo0 a[href*='/market/listings/'], #iteminfo1 a[href*='/market/listings/']", right).forEach(function (a) {
      if (a.target !== "_blank") a.target = "_blank";
      if (a.rel !== "noopener noreferrer") a.rel = "noopener noreferrer";
    });
    $$("#iteminfo0 button, #iteminfo1 button, #iteminfo0 a, #iteminfo1 a", right).forEach(function (el) {
      if (el.closest(".container")) return;
      var label = el.textContent.trim();
      if (/快速出售|立刻出售|立即出售|quick sell|sell instantly/i.test(label)) {
        el.setAttribute("data-sih-native-quick", "1");
      } else if (el.hasAttribute("data-sih-native-quick")) {
        el.removeAttribute("data-sih-native-quick");
      }
    });
    $$(":is(#iteminfo0, #iteminfo1) :is(button, a, [role='button'])", right).forEach(function (el) {
      if (el.closest(".container")) return;
      var label = el.textContent.trim();
      if (/^(在个人资料上展示|在个人资料中展示|showcase on profile|display on profile)$/i.test(label)) {
        if (!el.hasAttribute("data-sih-profile-showcase")) el.setAttribute("data-sih-profile-showcase", "1");
        if (window.getComputedStyle(el).display === "inline") el.setAttribute("data-sih-profile-inline", "1");
      } else if (el.hasAttribute("data-sih-profile-showcase")) {
        el.removeAttribute("data-sih-profile-showcase");
        el.removeAttribute("data-sih-profile-inline");
      }
    });
  }
  updateLinks();
  if (app.nativeMarketTarget === right) return;
  if (app.nativeMarketObserver) app.nativeMarketObserver.disconnect();
  app.nativeMarketTarget = right;
  right.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href*='/market/listings/']") : null;
    if (a && a.closest("#iteminfo0, #iteminfo1")) updateLinks();
  }, true);
  if (typeof MutationObserver !== "undefined") {
    app.nativeMarketObserver = new MutationObserver(updateLinks);
    app.nativeMarketObserver.observe(right, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  }
}

function switchRightTab(tab) {
  state.tab = tab === "market" ? "market" : "native";
  applyRightTab();
  if (state.tab === "market") renderMarket();
}

function applyRightTab() {
  var right = document.querySelector(".inventory_page_right");
  if (!right) return;
  right.classList.toggle("sih-market-mode", state.tab === "market");
  $$(".right-tab", right).forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-tab") === state.tab);
  });
}

/* 调原生 SelectItem 刷新原生 #iteminfo（只读 UI）。
   原生 m_rgAssets 只含原生自己加载过的资产；脚本按需续拉的资产不在其中，
   此时用库存会话里的 description 构造影子资产，保证右侧物品信息始终随点击切换。 */
function selectNativeItem(it) {
  if (!it) return;
  try {
    var ctxData = window.g_rgAppContextData && window.g_rgAppContextData[String(it.appid)];
    var ctx = ctxData && ctxData.rgContexts && ctxData.rgContexts[String(it.contextid)];
    var inv = ctx && ctx.inventory;
    if (!inv || typeof inv.SelectItem !== "function") return;
    var el = document.getElementById(it.id);
    var rg = (inv.m_rgAssets && inv.m_rgAssets[it.assetid]) || (el && el.rgItem) || sessionAsset(it, el);
    if (!rg) return;
    inv.SelectItem(null, rg.element, rg, false);
  } catch (e) { /* ignore */ }
}

function renderRight() {
  var it = getItem(state.activeId);
  selectNativeItem(it);
  if (state.tab === "market") renderMarket();
}

function statHtml(label, value, cls) {
  return '<div class="m-stat"><div class="k">' + esc(label) + '</div><div class="v' + (cls ? " " + cls : "") + '">' + esc(value) + '</div></div>';
}

function orderRowsHtml(orders) {
  if (!orders || !orders.length) return '<tr><td>' + esc(TEXT.dash) + '</td><td></td></tr>';
  return orders.slice(0, 10).map(function (o) {
    return '<tr><td>' + esc(fmtCents(o[0])) + '</td><td>' + esc(o[1]) + '</td></tr>';
  }).join("");
}

function sparkHtml(md) {
  if (!md || !md.history || md.history.length < 2) {
    return '<div class="m-spark"><div class="t"><span>' + esc(TEXT.sparkTitle) + '</span><span>' + esc(TEXT.dash) + '</span></div></div>';
  }
  var pts = md.history.map(function (p) { return p.priceCents; });
  var min = Math.min.apply(null, pts);
  var max = Math.max.apply(null, pts);
  var span = Math.max(1, max - min);
  var poly = pts.map(function (v, i) {
    var x = (i / (pts.length - 1) * 320).toFixed(1);
    var y = (44 - (v - min) / span * 36).toFixed(1);
    return x + "," + y;
  }).join(" ");
  return '<div class="m-spark"><div class="t"><span>' + esc(TEXT.sparkTitle) + '</span><span>' + esc(fmtCents(min) + " – " + fmtCents(max)) + '</span></div>' +
    '<svg viewBox="0 0 320 46" preserveAspectRatio="none"><defs><linearGradient id="sih-spark-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#66c0f4" stop-opacity=".28"/><stop offset="1" stop-color="#66c0f4" stop-opacity="0"/></linearGradient></defs>' +
    '<polygon points="0,46 ' + poly + ' 320,46" fill="url(#sih-spark-g)"/><polyline points="' + poly + '" fill="none" stroke="#66c0f4" stroke-width="1.5"/></svg></div>';
}

/* SEE 使用买方支付分生成候选价，排序并去重。 */
function seeQuickSellPrices(md) {
  if (!md || !md.orderBookReady) return [];
  var low = centsFromMoney(md.bookLow), high = centsFromMoney(md.bookHigh);
  var prices = [];
  if (high > 0) prices.push(high);
  if (low > 0) {
    if (low > minBuyerCents()) prices.push(low - 1);
    prices.push(low);
  }
  return prices.filter(function (v) { return v >= minBuyerCents(); })
    .map(function (v) { return walletPriceBoundary(v, false); })
    .filter(function (v) { return v <= walletMaxBuyerCents(); })
    .filter(function (v, i, a) { return a.indexOf(v) === i; })
    .sort(function (a, b) { return a - b; });
}

/* 聚合模式按网格中的同一组出售，每个资产单独提交。 */
function marketSellItems(it) {
  if (!it) return [];
  if (!state.grouped) return sellableFree(it) ? [it] : [];
  var group = pageUnits.find(function (unit) { return unitHasId(unit, it.id); });
  if (!group || !group.ids) return [];
  var key = inventoryGroupKey(it);
  return group.ids.map(getItem).filter(function (item) {
    return sellableFree(item) && inventoryGroupKey(item) === key;
  });
}

function marketQuantity(items) {
  return items.reduce(function (sum, item) { return sum + item.amount; }, 0);
}

// 按库存顺序取前 N 件。库存堆叠可部分出售，现有挂单只能整笔撤销或改价。
function marketPortion(items, quantity, listed) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return [];
  var entries = [];
  for (var item of items) {
    var amount = Math.min(quantity, item.amount);
    if (listed && amount !== item.amount) return [];
    entries.push({ item: item, amount: amount });
    quantity -= amount;
    if (!quantity) return entries;
  }
  return [];
}

function enqueueMarketSell(it, price, quantity, useDefault) {
  if (state.activeId !== it.id || getItem(it.id) !== it || !validMarketPrice(price)) return;
  var items = marketSellItems(it);
  if (useDefault) quantity = Math.min(quantity, marketQuantity(items));
  var entries = marketPortion(items, quantity, false);
  if (!entries.length) return toast("请核对可出售数量");
  entries.forEach(function (entry) { entry.price = price; });
  enqueueQuickSell(entries);
}

function validMarketPrice(price) {
  var cents = centsFromMoney(price);
  return Number.isFinite(price) && Number.isSafeInteger(cents) && cents / 100 === price &&
    cents >= minBuyerCents() && cents <= walletMaxBuyerCents() && buyerCentsFromNet(netCentsFromBuyer(cents)) === cents;
}

// 两个表单共用 Steam 手续费换算。切换物品或重新加载库存时丢弃草稿。
function bindMarketFields(panel, input, items, draft, listing) {
  var box = input.closest(".m-sell-box");
  var action = box.querySelector(listing ? "#m-relist" : "#m-list");
  var delist = box.querySelector("#m-delist");
  var info = box.querySelector(".net-v");
  var max = marketQuantity(items);
  var qty, receive;
  if (draft.buyer != null) input.value = draft.buyer;
  if (state.grouped) {
    var row = input.parentElement;
    row.querySelector("label").htmlFor = input.id;
    row.querySelector("label").textContent = listing ? "新单价" : "买方单价";
    row.insertAdjacentHTML("beforebegin", '<div class="m-sell-row"><label for="m-quantity">数量</label>' +
      '<input id="m-quantity" type="number" required min="1" step="1" max="' + max + '">' +
      '<button class="abtn" type="button" id="m-all">全部</button></div>');
    row.insertAdjacentHTML("afterend", '<div class="m-sell-row"><label for="m-receive">每件到手</label>' +
      '<input id="m-receive" type="number" required step="0.01" min="' + WALLET.floor / 100 + '"></div>');
    box.querySelector(".m-sell-btns").before(info);
    qty = box.querySelector("#m-quantity");
    receive = box.querySelector("#m-receive");
    qty.value = draft.quantity ?? max;
    if (draft.net != null) receive.value = draft.net;
    qty.oninput = function () {
      draft.quantity = qty.value;
      update();
    };
    box.querySelector("#m-all").onclick = function () { qty.value = max; qty.oninput(); };
    receive.oninput = function () {
      draft.net = receive.value;
      var value = receive.valueAsNumber, net = centsFromMoney(value);
      var buyer = buyerCentsFromNet(net);
      var ok = receive.validity.valid && net / 100 === value && buyer <= walletMaxBuyerCents() &&
        netCentsFromBuyer(buyer) === net;
      input.value = ok ? (buyer / 100).toFixed(2) : "";
      draft.buyer = input.value;
      update();
    };
  }
  function quantity() {
    if (!qty) return max;
    var n = qty.valueAsNumber;
    return qty.validity.valid && Number.isSafeInteger(n) && n >= 1 && n <= max ? n : 0;
  }
  function update() {
    var n = quantity();
    var amountOK = n > 0 && (!listing || marketPortion(items, n, true).length > 0);
    var buyer = centsFromMoney(input.valueAsNumber);
    var ok = input.validity.valid && validMarketPrice(input.valueAsNumber);
    var net = ok ? netCentsFromBuyer(buyer) : 0;
    if (receive && draft.net == null) receive.value = ok ? (net / 100).toFixed(2) : "";
    if (receive && draft.net != null) ok = ok && receive.validity.valid && receive.valueAsNumber === net / 100;
    action.disabled = !amountOK || !ok || !!(listing && buyer === listing.buyer);
    if (delist) delist.disabled = !amountOK;
    input.setAttribute("aria-invalid", String(!ok));
    if (qty) {
      qty.setAttribute("aria-invalid", String(!amountOK));
      receive.setAttribute("aria-invalid", String(!ok));
      var label = panel.querySelector(".m-quick-label span");
      if (label) label.textContent = TEXT.quickSell + (amountOK ? " · " + n + " 件" : "");
      $$("[data-quick]", panel).forEach(function (btn) { btn.disabled = !amountOK; });
    }
    info.textContent = !n ? "请输入 1 至 " + max + " 的整数" : !amountOK ? "数量需对应完整挂单" :
      !ok ? "售价无效" : qty ? n + " 件 · 合计到手 " + fmtCents(net * n) : TEXT.netReceived + fmtCents(net);
    return amountOK && ok ? buyer : 0;
  }
  input.oninput = function () {
    draft.buyer = input.value;
    draft.net = null;
    update();
  };
  update();
  return { update: update, quantity: quantity };
}

function renderMarket() {
  var panel = document.getElementById("panel-market");
  if (!panel) return;
  var it = getItem(state.activeId);
  var draftKey = it && [it.id, state.grouped, it.listing?.id || "", app.loadSeq].join("/");
  if (panel.marketDraft?.key !== draftKey) panel.marketDraft = { key: draftKey };
  var draft = panel.marketDraft;
  if (!it) {
    panel.innerHTML = "";
    return;
  }
  var entry = getMarketEntry(it);
  if (it.marketHash && (!entry || entry.expiresAt <= Date.now())) {
    ensureMarket(it);
    entry = getMarketEntry(it);
  }
  var md = getMarketData(it);
  var loading = entry && entry.state === "loading";
  var status = loading ? "行情加载中…" : !md ? "行情获取失败" :
    (entry.partial ? "部分行情缺失 · " : "更新于 ") + new Date(entry.updatedAt).toLocaleTimeString();
  var lowest = md ? md.low : 0;
  var highest = md && md.orderBookReady ? md.bookHigh : 0;
  /* SEE 只对可售资产给出售操作；在市场中 / 交易保护 / 不可交易的物品不展示出售区 */
  var saleItems = marketSellItems(it);
  var groupCount = marketQuantity(saleItems);
  var sellable = state.grouped ? groupCount > 0 : sellableFree(it);
  var groupHint = state.grouped ? " · " + groupCount + " 件" : "";
  var minBuyer = minBuyerYuan();
  var customVal = minBuyer;
  if (md && md.orderBookReady && md.bookLow > 0) customVal = Math.max(minBuyer, roundMoney(md.bookLow));
  var quick = seeQuickSellPrices(md);

  var sellSection = "";
  if (sellable && md && md.orderBookReady && getSetting("QUICK_SELL_BUTTONS") === 1) {
    var quickHtml = "";
    if (quick.length) {
      quickHtml = '<div class="m-quick-label"><span>' + esc(TEXT.quickSell + groupHint) + '</span></div><div>' +
        quick.map(function (cents) {
          var p = cents / 100;
          var title = fmtCents(cents) + " · " + TEXT.netReceived + fmtCents(netCentsFromBuyer(cents));
          return '<button class="quick_sell net" data-quick="' + p.toFixed(2) + '" title="' + esc(title) + '">' +
            '<span class="quick_sell_price">' + esc(fmtCents(cents)) + '</span></button>';
        }).join("") + '</div>';
    }
    var customNetCents = netCentsFromBuyer(centsFromMoney(customVal));
    sellSection = quickHtml +
      '<div class="m-sell-box"><h4>' + esc(TEXT.sellBoxTitle + groupHint) + '</h4>' +
        '<div class="m-sell-row"><label>' + esc(TEXT.customPriceLabel) + '</label>' +
          '<input id="m-price" type="number" required step="0.01" min="' + minBuyer.toFixed(2) + '" value="' + customVal.toFixed(2) + '">' +
          '<span class="net-v" id="m-net">' + esc(TEXT.netReceived + fmtCents(customNetCents)) + '</span></div>' +
        '<div class="m-sell-btns">' +
          '<button class="m-btn sell" id="m-list">' + esc(TEXT.ordersSell) + '</button>' +
        '</div>' +
      '</div>';
  }

  panel.innerHTML =
    '<div class="m-head"><img src="' + esc(it.icon) + '" alt=""><div class="m-title">' + esc(it.name) +
      '<div class="m-sub">' + esc((it.type ? it.type + " · " : "") + TEXT.marketSub) + '</div></div>' +
      '<span class="m-status ' + esc(it.status) + '">' + esc(marketStatusLabel(it.status)) + '</span></div>' +
    '<div class="m-refresh"><span>' + esc(status) + '</span><button class="abtn" id="m-refresh"' +
      (loading || !it.marketHash ? ' disabled' : '') + '>刷新行情</button></div>' +
    '<div class="m-stats">' +
      statHtml(TEXT.statLowest, md ? fmtMoney(lowest) : TEXT.dash, "min") +
      statHtml(TEXT.statHighest, md ? fmtMoney(highest) : TEXT.dash, "max") +
      statHtml(TEXT.statAvg(getSetting("PRICE_HISTORY_HOURS")), md && md.avg ? fmtMoney(md.avg) : TEXT.dash, "avg") +
      statHtml(TEXT.statVol, md && md.vol ? md.vol : TEXT.dash, "") +
    '</div>' +
    sparkHtml(md) +
    '<div class="m-orders-title"><span>' + esc(TEXT.ordersTitle) + '</span></div>' +
    '<div class="m-orders-grid">' +
      '<div class="m-orders"><h4>' + esc(TEXT.ordersSell) + '</h4><table>' + orderRowsHtml(md ? md.sellOrders : null) + '</table></div>' +
      '<div class="m-orders buy"><h4>' + esc(TEXT.ordersBuy) + '</h4><table>' + orderRowsHtml(md ? md.buyOrders : null) + '</table></div>' +
    '</div>' +
    sellSection;

  panel.querySelector("#m-refresh").addEventListener("click", function () {
    if (entry && entry.cooldownUntil > Date.now()) {
      toast("请求受限，请在 " + Math.ceil((entry.cooldownUntil - Date.now()) / 1000) + " 秒后重试");
      return;
    }
    ensureMarket(it, true);
    renderMarket();
  });
  if (it.status === STATUS.LISTED && supportsInplaceListing(it.appid)) {
    mountListingControls(panel, it, draft);
    return;
  }
  if (!sellable) return;

  var pEl = document.getElementById("m-price");
  if (!pEl) return;
  var fields = bindMarketFields(panel, pEl, saleItems, draft);

  function submitMarketPrice(price) {
    if (!listBtn || !panel.contains(listBtn) || getMarketEntry(it) !== entry) return;
    if (entry.expiresAt <= Date.now()) {
      renderMarket();
      toast("行情已过期，请核对新价格后再出售");
      return;
    }
    enqueueMarketSell(it, price, fields.quantity(), draft.quantity == null);
  }
  $$("[data-quick]", panel).forEach(function (b) {
    b.addEventListener("click", function () {
      var p = parseFloat(b.getAttribute("data-quick"));
      submitMarketPrice(p);
    });
  });

  var listBtn = document.getElementById("m-list");
  if (listBtn && pEl) {
    listBtn.addEventListener("click", function () {
      if (fields.update()) submitMarketPrice(pEl.valueAsNumber);
    });
  }

}

function listingTargets(it) {
  if (!state.grouped) return [it];
  var key = inventoryGroupKey(it);
  return filteredItems().filter(function (m) { return inventoryGroupKey(m) === key; });
}

function mountListingControls(panel, it, draft) {
  var session = app.inv;
  if (!session || session.appid !== it.appid || !ownInventory()) return;
  var box = document.createElement("div");
  box.className = "m-sell-box";
  panel.appendChild(box);
  var l = it.listing;
  if (session.listingState === "loading") {
    box.textContent = (l ? "挂单单价 " + fmtCents(l.buyer) + " · " : "") +
      "正在读取挂单 " + (session.listingProgress || "…");
    return;
  }
  if (!l) {
    box.innerHTML = '<div class="m-sell-btns"><button class="m-btn blue">重新读取挂单价格</button></div>';
    box.querySelector("button").onclick = function () {
      if (listingBusy || session.listingState === "loading" || app.inv !== session) return;
      loadListingPrices(session);
      renderMarket();
    };
    return;
  }
  var targets = listingTargets(it);
  var count = marketQuantity(targets);
  var title = "挂单单价 " + fmtCents(l.buyer) + " · " + count + " 件";
  if (listingBusy || state.loading || (state.grouped && !state.inventoryDone) ||
      targets.some(function (m) { return m.listing.pending || isLocked(m); })) {
    box.textContent = title + (listingBusy ? " · 操作中" : " · 等待确认或库存刷新");
    return;
  }
  var key = targets.map(function (m) { return m.listing.id; }).join(",");
  var initial = (l.buyer / 100).toFixed(2);
  box.innerHTML = '<h4>' + esc(title) + '</h4>' +
    '<div class="m-sell-row"><label for="m-reprice">新单价</label>' +
    '<input type="number" id="m-reprice" required step="0.01" min="' + minBuyerYuan() + '" value="' + initial + '">' +
    '<span class="net-v" id="m-reprice-net"></span></div>' +
    '<div class="m-sell-btns"><button class="m-btn blue" id="m-delist">下架</button>' +
    '<button class="m-btn sell" id="m-relist" disabled>重新上架</button></div>';
  var input = box.querySelector("input"), relist = box.querySelector("#m-relist");
  var fields = bindMarketFields(panel, input, targets, draft, l);
  function submit(change) {
    var buyer = change ? fields.update() : 0;
    var quantity = fields.quantity();
    var chosen = marketPortion(targets, quantity, true).map(function (entry) { return entry.item; });
    if (!chosen.length || state.activeId !== it.id) return;
    if ((change && (!buyer || buyer === l.buyer)) || !panel.contains(box) || app.inv !== session ||
        listingTargets(it).map(function (m) { return m.listing.id; }).join(",") !== key) return;
    var message = (change ? "重新上架" : "下架") + "「" + it.name + "」共 " + quantity + " 件？\n原单价 " + fmtCents(l.buyer);
    if (change) message += "\n新单价 " + fmtCents(buyer) + "，每件到手 " + fmtCents(netCentsFromBuyer(buyer)) +
      (chosen.length > 1 ? "\n将逐笔下架后重新上架。" : "\n优先原地改价，明确失败后将下架再上架。") +
      "重新上架失败时物品可能留在库存中。";
    var action = change ? "重新上架" : "下架";
    showTradeNotice("确认" + action, [message], action, function () {
      if (app.inv !== session || state.activeId !== it.id || getItem(it.id) !== it ||
          listingTargets(it).map(function (m) { return m.listing.id; }).join(",") !== key)
        return toast("库存已变化，请重新选择");
      runListingAction(session, chosen, buyer);
    });
  }
  box.querySelector("#m-delist").onclick = function () { submit(false); };
  relist.onclick = function () { submit(true); };
}

/* 弹框：定价表（买方支付 ↔ 您将收到）、确认页、结果视图 */
function mountOverlays() {
  var root = document.getElementById("tabcontent_inventory") || document.body;
  if (!document.getElementById("sih-modal")) {
    var bd = document.createElement("div");
    bd.className = "backdrop";
    bd.id = "sih-modal";
    bd.innerHTML = '<div class="modal">' +
      '<div class="modal-head"><b id="sih-modal-title"></b><button type="button" id="sih-modal-x">×</button></div>' +
      '<div class="modal-body" id="sih-modal-body"></div>' +
      '<div class="modal-foot"><div class="total" id="sih-modal-total"></div><div class="btns" id="sih-modal-btns"></div></div>' +
      '</div>';
    root.appendChild(bd);
    bd.addEventListener("click", function (e) {
      if (e.target === bd && !state.modal.running) closeModal();
    });
    bd.querySelector("#sih-modal-x").addEventListener("click", function () {
      if (!state.modal.running) closeModal();
    });
  }
  if (!document.getElementById("sih-toast")) {
    var t = document.createElement("div");
    t.id = "sih-toast";
    root.appendChild(t);
  }
  mountSellLogger();
}

/* SEE #logger：位于 #sih-app-header 下方，平时隐藏、写日志时展示（自动滚到底，用户手动上滚后不抢滚动）+ 合计行 */
var sellLoggerUserScrolled = false;
function mountSellLogger() {
  if (document.getElementById("sih-logger")) return;
  var header = document.getElementById("sih-app-header");
  var box = document.createElement("div");
  box.id = "sih-logger";
  box.hidden = true;
  box.innerHTML = '<div class="sih-log-head"><span>' + esc(TEXT.logTitle) + '</span>' +
    '<button type="button" id="sih-log-clear">' + esc(TEXT.logClear) + '</button></div>' +
    '<div class="sih-log-list" id="sih-log-list" role="log" aria-live="polite"></div>' +
    '<div class="sih-log-total" id="sih-log-total"></div>';
  if (header && header.parentNode) header.parentNode.insertBefore(box, header.nextSibling);
  else root.appendChild(box);
  var list = document.getElementById("sih-log-list");
  list.addEventListener("scroll", function () {
    sellLoggerUserScrolled = !(list.scrollHeight - list.clientHeight <= list.scrollTop + 1);
  });
  document.getElementById("sih-log-clear").addEventListener("click", function () {
    list.textContent = "";
    box.hidden = true;
    sellLoggerUserScrolled = false;
    if (typeof sellLogTotals !== "undefined") {
      sellLogTotals.withFees = 0;
      sellLogTotals.gems = 0;
      sellLogTotals.withoutFees = 0;
      sellLogTotals.pendingCount = 0;
      sellLogTotals.pendingWithFees = 0;
      sellLogTotals.pendingWithoutFees = 0;
    }
    updateSellTotals();
  });
}

function logDOM(text) {
  var box = document.getElementById("sih-logger");
  var list = document.getElementById("sih-log-list");
  if (!box || !list) return;
  var line = document.createElement("div");
  line.className = "sih-log-line";
  var msg = String(text == null ? "" : text);
  line.textContent = msg;
  list.appendChild(line);
  if (msg) box.hidden = false;
  if (!sellLoggerUserScrolled) list.scrollTop = list.scrollHeight;
}

function updateSellTotals() {
  var el = document.getElementById("sih-log-total");
  if (!el || typeof sellLogTotals === "undefined") return;
  var lines = [];
  if (sellLogTotals.withFees > 0) {
    lines.push(TEXT.logTotal(fmtCents(sellLogTotals.withFees), fmtCents(sellLogTotals.withoutFees)));
  }
  if (sellLogTotals.pendingCount > 0) {
    lines.push(TEXT.logPendingTotal(
      sellLogTotals.pendingCount,
      fmtCents(sellLogTotals.pendingWithFees),
      fmtCents(sellLogTotals.pendingWithoutFees)
    ));
  }
  if (sellLogTotals.gems) lines.push("累计获得 " + sellLogTotals.gems + " 颗宝石");
  el.textContent = lines.join("\n");
}

/* SEE sellSelectedItemsManually：构造 /market/multisell 链接，在弹框 iframe 中交给原生页面处理 */
function openManualSellDialog(items) {
  if (listingBusy) return toast("请等待挂单操作完成");
  if (!ownInventory() || ownerBusy || quickSellRunning) return;
  var list = items || [];
  if (typeof canSellSelectedItemsManually !== "function" || !canSellSelectedItemsManually(list)) {
    toast(TEXT.toastNoItems);
    return;
  }
  var withQty = {};
  list.forEach(function (it) {
    var key = it.marketHash || it.name;
    withQty[key] = (withQty[key] || 0) + 1;
  });
  var pairs = "";
  Object.keys(withQty).forEach(function (key) {
    pairs += "&items[]=" + encodeURIComponent(key) + "&qty[]=" + withQty[key];
  });
  var url = window.location.origin + "/market/multisell?appid=" + encodeURIComponent(list[0].appid) +
    "&contextid=" + encodeURIComponent(list[0].contextid) + pairs;
  setText(document.getElementById("sih-modal-title"), TEXT.modalTitleManualSell);
  document.getElementById("sih-modal-body").innerHTML =
    '<iframe class="sih-multisell-frame" frameborder="0" height="650" width="900" src="' + esc(url) + '"></iframe>';
  document.getElementById("sih-modal-btns").innerHTML =
    '<button class="abtn" id="sih-modal-cancel">' + esc(TEXT.btnClose) + '</button>';
  document.getElementById("sih-modal-total").textContent = "";
  document.getElementById("sih-modal-cancel").addEventListener("click", closeModal);
  state.modal.kind = "manual";
  state.modal.items = list;
  var modal = document.getElementById("sih-modal");
  if (modal) modal.classList.add("manual");
  openModal();
}

/* ---------- 定价与出售设置（对齐 SEE 设置项，仅保留本脚本生效项） ---------- */
function settingsRowHtml(label, controlHtml, id) {
  return '<div class="sih-set-row"><label' + (id ? ' for="' + esc(id) + '"' : '') + '>' + esc(label) + '</label>' + controlHtml + '</div>';
}

function settingsNum(el, fallback) {
  if (!el) return fallback;
  var v = parseFloat(el.value);
  return isFinite(v) ? v : fallback;
}

function settingsFlag(el) { return el && el.checked ? 1 : 0; }

function collectSettingsForm() {
  var g = function (id) { return document.getElementById(id); };
  var prices = $$(".sih-settings-form input[data-price]");
  for (var p = 0; p < prices.length; p++) {
    var field = prices[p], price = field.valueAsNumber;
    var offset = field.id === "sih-set-offset";
    if (!field.validity.valid || (!offset && !validMarketPrice(price))) {
      field.focus();
      if (!field.validity.valid) field.reportValidity();
      else {
        var cents = centsFromMoney(price);
        field.setCustomValidity("手续费换算后无法精确上架，请使用 " +
          fmtCents(walletPriceBoundary(cents, false)) + " 或 " + fmtCents(walletPriceBoundary(cents, true)));
        field.reportValidity();
        field.setCustomValidity("");
      }
      return null;
    }
  }
  var ranges = [
    ["MIN_NORMAL_PRICE", "MAX_NORMAL_PRICE", "sih-set-min-normal", "sih-set-max-normal"],
    ["MIN_FOIL_PRICE", "MAX_FOIL_PRICE", "sih-set-min-foil", "sih-set-max-foil"],
    ["MIN_MISC_PRICE", "MAX_MISC_PRICE", "sih-set-min-misc", "sih-set-max-misc"]
  ];
  var vals = {};
  for (var i = 0; i < ranges.length; i++) {
    var r = ranges[i];
    var lo = settingsNum(g(r[2]), SETTINGS_DEFAULTS[r[0]]);
    var hi = settingsNum(g(r[3]), SETTINGS_DEFAULTS[r[1]]);
    if (lo > hi) { toast(TEXT.setRangeError); return null; }
    vals[r[0]] = lo;
    vals[r[1]] = hi;
  }
  vals.PRICE_ALGORITHM = settingsNum(g("sih-set-algo"), SETTINGS_DEFAULTS.PRICE_ALGORITHM);
  vals.PRICE_HISTORY_HOURS = settingsNum(g("sih-set-history"), SETTINGS_DEFAULTS.PRICE_HISTORY_HOURS);
  vals.PRICE_OFFSET = settingsNum(g("sih-set-offset"), SETTINGS_DEFAULTS.PRICE_OFFSET);
  vals.PRICE_MIN_LIST_PRICE = settingsNum(g("sih-set-min-list"), SETTINGS_DEFAULTS.PRICE_MIN_LIST_PRICE);
  vals.PRICE_IGNORE_LOWEST_Q = settingsFlag(g("sih-set-ignore-q"));
  vals.INVENTORY_PRICE_LABELS = settingsFlag(g("sih-set-price-labels"));
  vals.QUICK_SELL_BUTTONS = settingsFlag(g("sih-set-quick-buttons"));
  return vals;
}

function openSettingsDialog() {
  initWallet();
  var s = SETTINGS;
  var sym = WALLET.symbol || "钱包货币";
  var stepMoney = WALLET.increment / 100;
  var maxMoney = walletMaxBuyerCents() / 100;
  var algos = [1, 2, 3, 4].map(function (n) {
    var label = n === 1 ? TEXT.setAlgo1 : n === 2 ? TEXT.setAlgo2 : n === 3 ? TEXT.setAlgo3 : TEXT.setAlgo4;
    return '<option value="' + n + '"' + (Number(s.PRICE_ALGORITHM) === n ? ' selected' : '') + '>' + esc(label) + '</option>';
  }).join("");
  var num = function (id, val, step, min) {
    if (id !== "sih-set-history") {
      var offset = id === "sih-set-offset";
      var limit = offset ? Math.min(SETTINGS_RULES.PRICE_OFFSET.max, maxMoney) : maxMoney;
      return '<input type="number" data-price required id="' + id + '" value="' + Number(val) +
        '" min="' + (offset ? -limit : minBuyerYuan()) + '" max="' + limit + '" step="' + stepMoney + '">';
    }
    return '<input type="number" id="' + id + '" value="' + Number(val) + '" step="' + (step || "0.01") +
      '"' + (typeof min === "number" ? ' min="' + min + '"' : '') + '>';
  };
  var chk = function (id, val) {
    return '<input type="checkbox" id="' + id + '"' + (Number(val) === 1 ? ' checked' : '') + '>';
  };
  var range = function (idLo, idHi, lo, hi) {
    return '<span class="sih-set-range">' + num(idLo, lo) + num(idHi, hi) + '</span>';
  };
  var html = '<div class="sih-settings-form">' +
    '<div class="sih-wallet-rule">' + esc("买家支付最低 " + fmtCents(minBuyerCents()) +
      "（到手 " + fmtCents(WALLET.floor) + "）" + (WALLET.tradeMax ? " · 单件上限 " + fmtCents(walletMaxBuyerCents()) : "") +
      " · 步进 " + fmtCents(WALLET.increment)) + '</div>' +
    settingsRowHtml(TEXT.setAlgo, '<select id="sih-set-algo">' + algos + '</select>', "sih-set-algo") +
    settingsRowHtml(TEXT.setHistoryHours, num("sih-set-history", s.PRICE_HISTORY_HOURS, "2", 0), "sih-set-history") +
    settingsRowHtml(TEXT.setOffset(sym), num("sih-set-offset", s.PRICE_OFFSET), "sih-set-offset") +
    settingsRowHtml(TEXT.setIgnoreLowestQ, chk("sih-set-ignore-q", s.PRICE_IGNORE_LOWEST_Q), "sih-set-ignore-q") +
    settingsRowHtml(TEXT.setMinListPrice(sym), num("sih-set-min-list", s.PRICE_MIN_LIST_PRICE), "sih-set-min-list") +
    '<div class="sih-set-sep"></div>' +
    settingsRowHtml(TEXT.setInventoryPriceLabels, chk("sih-set-price-labels", s.INVENTORY_PRICE_LABELS), "sih-set-price-labels") +
    settingsRowHtml(TEXT.setQuickSellButtons, chk("sih-set-quick-buttons", s.QUICK_SELL_BUTTONS), "sih-set-quick-buttons") +
    '<div class="sih-set-sep"></div>' +
    settingsRowHtml(TEXT.setNormalPrice(sym), range("sih-set-min-normal", "sih-set-max-normal", s.MIN_NORMAL_PRICE, s.MAX_NORMAL_PRICE)) +
    settingsRowHtml(TEXT.setFoilPrice(sym), range("sih-set-min-foil", "sih-set-max-foil", s.MIN_FOIL_PRICE, s.MAX_FOIL_PRICE)) +
    settingsRowHtml(TEXT.setMiscPrice(sym), range("sih-set-min-misc", "sih-set-max-misc", s.MIN_MISC_PRICE, s.MAX_MISC_PRICE)) +
    '</div>';

  setText(document.getElementById("sih-modal-title"), TEXT.setTitle);
  document.getElementById("sih-modal-body").innerHTML = html;
  document.getElementById("sih-modal-total").textContent = "";
  document.getElementById("sih-modal-btns").innerHTML =
    '<button class="abtn" id="sih-modal-cancel">' + esc(TEXT.btnCancel) + '</button>' +
    '<button class="abtn primary" id="sih-modal-save">' + esc(TEXT.btnConfirm) + '</button>';
  document.getElementById("sih-modal-cancel").addEventListener("click", closeModal);
  document.getElementById("sih-modal-save").addEventListener("click", function () {
    var vals = collectSettingsForm();
    if (!vals) return;
    saveSettings(vals);
    closeModal();
    toast(TEXT.setSaved);
  });
  state.modal.kind = "settings";
  state.modal.items = [];
  var modal = document.getElementById("sih-modal");
  if (modal) modal.classList.add("settings");
  openModal();
}

function openModal() {
  var m = document.getElementById("sih-modal");
  if (m) m.classList.add("open");
}

function closeModal() {
  var m = document.getElementById("sih-modal");
  if (m) {
    m.classList.remove("open");
    m.classList.remove("manual");
    m.classList.remove("settings");
  }
  /* SEE dialog.OnDismiss：把手动出售涉及的卡片标为待确认色，不重试、不自动刷新 */
  if (state.modal.kind === "manual" && state.modal.items && typeof markTile === "function") {
    state.modal.items.forEach(function (it) { markTile(it, "pending"); });
  }
  state.modal.items = [];
  state.modal.running = false;
  state.modal.kind = "";
}

function priceCellHtml(it, buyerPrice) {
  var minBuyer = minBuyerYuan();
  var b = Math.max(minBuyer, roundMoney(buyerPrice || minBuyer));
  var buyerCents = centsFromMoney(b);
  var netCents = netCentsFromBuyer(buyerCents);
  var minNet = netCentsFromBuyer(minBuyerCents()) / 100;
  return '<td class="price-cell"><div class="price-dual">' +
    '<label class="price-field"><span class="pf-label">' + esc(TEXT.labelBuyer) + '</span>' +
      '<span class="pf-box"><span class="cur">' + esc(WALLET.symbol) + '</span>' +
      '<input class="price-input buyer-input" type="number" step="0.01" min="' + minBuyer.toFixed(2) + '" value="' + b.toFixed(2) + '" data-buyer="' + esc(it.id) + '"></span></label>' +
    '<label class="price-field"><span class="pf-label">' + esc(TEXT.labelReceive) + '</span>' +
      '<span class="pf-box"><span class="cur">' + esc(WALLET.symbol) + '</span>' +
      '<input class="price-input receive-input" type="number" step="0.01" min="' + minNet.toFixed(2) + '" value="' + (netCents / 100).toFixed(2) + '" data-receive="' + esc(it.id) + '"></span></label>' +
  '</div></td>';
}

function bindPriceInputs(root) {
  var minBuyer = minBuyerYuan();
  function netStr(buyerYuan) { return (netCentsFromBuyer(centsFromMoney(buyerYuan)) / 100).toFixed(2); }
  $$("[data-buyer]", root).forEach(function (bEl) {
    var id = bEl.getAttribute("data-buyer");
    var rEl = root.querySelector('[data-receive="' + id + '"]');
    if (!rEl) return;
    var lastB = parseFloat(bEl.value) || minBuyer;
    function applyBuyer(doClamp) {
      var v = parseFloat(bEl.value);
      if (!isFinite(v)) return false;
      v = Math.max(minBuyer, roundMoney(v));
      lastB = v;
      if (doClamp) bEl.value = v.toFixed(2);
      rEl.value = netStr(v);
      return true;
    }
    function applyReceive(doClamp) {
      var v = parseFloat(rEl.value);
      if (!isFinite(v)) return false;
      var b = Math.max(minBuyer, roundMoney(buyerYuanFromNetYuan(v)));
      lastB = b;
      bEl.value = b.toFixed(2);
      if (doClamp) rEl.value = netStr(b);
      return true;
    }
    bEl.addEventListener("input", function () {
      if (applyBuyer(false)) updateModalTotal();
    });
    bEl.addEventListener("blur", function () {
      if (!applyBuyer(true)) {
        bEl.value = lastB.toFixed(2);
        rEl.value = netStr(lastB);
      }
      updateModalTotal();
    });
    rEl.addEventListener("input", function () {
      if (applyReceive(false)) updateModalTotal();
    });
    rEl.addEventListener("blur", function () {
      if (!applyReceive(true)) {
        rEl.value = netStr(lastB);
      }
      updateModalTotal();
    });
  });
}

function renderPricingTable(items, priceOf) {
  var rows = items.map(function (it) {
    return '<tr><td><input class="qty-input" type="number" min="1" max="1" value="1" data-qty="' + esc(it.id) + '"></td>' +
      '<td>' + esc(it.amount || 1) + '</td><td>' + esc(it.name) + '</td>' + priceCellHtml(it, priceOf(it)) + '</tr>';
  }).join("");
  return '<table><thead><tr><th>' + esc(TEXT.colQty) + '</th><th>' + esc(TEXT.colOwned) + '</th><th>' + esc(TEXT.colName) + '</th><th>' + esc(TEXT.colPriceDual) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
}

function collectModalEntries() {
  var body = document.getElementById("sih-modal-body");
  var items = state.modal.items || [];
  var minBuyer = minBuyerYuan();
  var out = [];
  items.forEach(function (it) {
    if (!it) return;
    var bEl = body ? body.querySelector('[data-buyer="' + it.id + '"]') : null;
    if (!bEl) return;
    var p = parseFloat(bEl.value);
    if (!isFinite(p)) p = minBuyer;
    p = Math.max(minBuyer, roundMoney(p));
    out.push({ item: it, price: p });
  });
  return out;
}

function updateModalTotal() {
  var total = collectModalEntries().reduce(function (s, e) { return s + netCentsFromBuyer(centsFromMoney(e.price)); }, 0);
  var el = document.getElementById("sih-modal-total");
  if (el) el.innerHTML = esc(TEXT.totalReceived) + '<b>' + esc(fmtCents(total)) + '</b>';
}

function batchList(mode) {
  if (mode === "all") return filteredItems().filter(function (it) { return it.status === STATUS.FREE && !isLocked(it); });
  return state.items.filter(function (it) { return state.selected.has(it.id) && it.status === STATUS.FREE && !isLocked(it); });
}

function defaultBuyerPrice(it) {
  var md = getMarketData(it);
  var q = getQuote(it);
  var low = md && md.low ? md.low : (q && q.low ? q.low : 0);
  var minBuyer = minBuyerYuan();
  if (low > 0) return Math.max(minBuyer, roundMoney(low - 0.01));
  return minBuyer;
}

function applyRowDefault(it) {
  if (state.modal.kind !== "batch") return;
  var modal = document.getElementById("sih-modal");
  if (!modal || !modal.classList.contains("open")) return;
  var body = document.getElementById("sih-modal-body");
  if (!body) return;
  var bEl = body.querySelector('[data-buyer="' + it.id + '"]');
  if (!bEl || bEl.dataset.edited === "1" || document.activeElement === bEl) return;
  var rEl = body.querySelector('[data-receive="' + it.id + '"]');
  var p = defaultBuyerPrice(it);
  bEl.value = p.toFixed(2);
  if (rEl) rEl.value = (netCentsFromBuyer(centsFromMoney(p)) / 100).toFixed(2);
  updateModalTotal();
}

function preloadModalQuotes(list) {
  var token = ++app.quoteJob;
  var queue = list.filter(function (it) { return it.marketHash && !getQuote(it) && !getMarketData(it); });
  if (!queue.length) return;
  var total = queue.length;
  var done = 0;
  var cursor = 0;
  progressShow(0);
  function worker() {
    if (token !== app.quoteJob || cursor >= queue.length) return Promise.resolve();
    var it = queue[cursor++];
    return fetchQuote(it, { priority: true }).catch(function () { return null; }).then(function () {
      done++;
      if (token !== app.quoteJob) return;
      applyRowDefault(it);
      progressShow(total ? done / total : 1);
      return worker();
    });
  }
  var workers = [];
  for (var w = 0; w < Math.min(CONFIG.quoteConcurrency, queue.length); w++) workers.push(worker());
  Promise.all(workers).then(function () {
    if (token !== app.quoteJob) return;
    progressHide();
    renderGrid();
  });
}

function openBatchModal(mode, presetEntries) {
  var list = batchList(mode);
  if (!list.length) {
    toast(TEXT.toastNoItems);
    return;
  }
  var preset = {};
  (presetEntries || []).forEach(function (e) { if (e && e.item) preset[e.item.id] = e.price; });
  state.modal.kind = "batch";
  state.modal.items = list;
  setText(document.getElementById("sih-modal-title"), TEXT.modalTitleSellPricing);
  document.getElementById("sih-modal-body").innerHTML = renderPricingTable(list, function (it) {
    return preset[it.id] !== undefined ? preset[it.id] : defaultBuyerPrice(it);
  });
  document.getElementById("sih-modal-btns").innerHTML =
    '<button class="abtn" id="sih-modal-cancel">' + esc(TEXT.btnCancel) + '</button>' +
    '<button class="abtn sell" id="sih-modal-next">' + esc(TEXT.btnNext) + '</button>';
  $$("#sih-modal-body [data-buyer], #sih-modal-body [data-receive]").forEach(function (inp) {
    inp.addEventListener("input", function () {
      var row = inp.closest("tr");
      if (!row) return;
      $$("[data-buyer], [data-receive]", row).forEach(function (x) { x.dataset.edited = "1"; });
    });
  });
  bindPriceInputs(document.getElementById("sih-modal-body"));
  updateModalTotal();
  document.getElementById("sih-modal-cancel").addEventListener("click", closeModal);
  document.getElementById("sih-modal-next").addEventListener("click", function () {
    var entries = collectModalEntries();
    openConfirm(TEXT.modalTitleSellConfirm, entries, "sell", {
      backFn: function () { openBatchModal(mode, entries); }
    });
  });
  openModal();
  preloadModalQuotes(list);
}

function openConfirm(title, entries, mode, opts) {
  opts = opts || {};
  state.modal.kind = "confirm";
  setText(document.getElementById("sih-modal-title"), title);
  document.getElementById("sih-modal-body").innerHTML = '<ul class="confirm-list">' + entries.map(function (e) {
    return '<li>' + esc(e.item.name) + ' · <b>' + esc(TEXT.listAction) + '</b> · ' +
      esc(TEXT.labelBuyer) + ' ' + esc(fmtMoney(e.price)) + ' · ' +
      esc(TEXT.labelReceive) + ' ' + esc(fmtMoney(netYuanFromBuyerYuan(e.price))) + '</li>';
  }).join("") + '</ul>';
  var totalNet = entries.reduce(function (s, e) { return s + netCentsFromBuyer(centsFromMoney(e.price)); }, 0);
  document.getElementById("sih-modal-total").innerHTML = esc(TEXT.confirmTotalPrefix) + '<b>' + entries.length + '</b>' +
    esc(TEXT.confirmTotalMid) + '<b>' + esc(fmtCents(totalNet)) + '</b>';
  var btns = [];
  if (opts.backFn) btns.push('<button class="abtn" id="sih-modal-back">' + esc(TEXT.btnBack) + '</button>');
  else btns.push('<button class="abtn" id="sih-modal-cancel">' + esc(TEXT.btnCancel) + '</button>');
  btns.push('<button class="abtn sell" id="sih-modal-commit">' + esc(TEXT.btnConfirm) + '</button>');
  document.getElementById("sih-modal-btns").innerHTML = btns.join("");
  var back = document.getElementById("sih-modal-back");
  if (back) back.addEventListener("click", function () { if (!state.modal.running && opts.backFn) opts.backFn(); });
  var cancel = document.getElementById("sih-modal-cancel");
  if (cancel) cancel.addEventListener("click", closeModal);
  document.getElementById("sih-modal-commit").addEventListener("click", function () {
    if (state.modal.running) return;
    runBatch(entries, mode);
  });
  openModal();
}

function runBatch(entries, mode) {
  if (listingBusy) return toast("请等待挂单操作完成");
  state.modal.running = true;
  state.modal.kind = "result";
  setText(document.getElementById("sih-modal-title"), TEXT.modalTitleSellResult);
  var body = document.getElementById("sih-modal-body");
  body.innerHTML = '<ul class="confirm-list">' + entries.map(function (e, i) {
    return '<li data-res="' + i + '">' + esc(e.item.name) + ' · ' + esc(fmtMoney(e.price)) +
      ' <span class="res-state" data-state="' + esc(TEXT.resultWaiting) + '">' + esc(TEXT.resultWaiting) + '</span></li>';
  }).join("") + '</ul>';
  document.getElementById("sih-modal-btns").innerHTML = '<button class="abtn sell" id="sih-modal-close" disabled>' + esc(TEXT.btnClose) + '</button>';
  document.getElementById("sih-modal-total").textContent = "";

  var counts = { success: 0, fail: 0, pending: 0, skipped: 0 };
  var labelOf = function (state) {
    if (state === "success") return TEXT.resultDone;
    if (state === "fail") return TEXT.resultFailed;
    if (state === "pending") return TEXT.resultPending;
    if (state === "skipped") return TEXT.resultSkipped;
    return TEXT.resultRunning;
  };
  var saleSummary = newSaleSummary();
  executeBatch(entries, function (i, st, message, result) {
    if (st !== "running") countSale(saleSummary, result || { state: st }, entries[i].amount || entries[i].item.amount || 1);
    if (counts[st] !== undefined) counts[st]++;
    var node = body.querySelector('li[data-res="' + i + '"] .res-state');
    if (!node) return;
    var label = labelOf(st);
    node.textContent = label + (message ? " · " + message : "");
    node.setAttribute("data-state", label);
  }, function () { return false; }).then(function () {
    return refreshAfterBatch();
  }).then(function () {
    state.modal.running = false;
    var summary = TEXT.resultSumDone + counts.success + " · " + TEXT.resultSumFail + counts.fail + " · " + TEXT.resultSumPending + counts.pending;
    if (counts.skipped) summary += " · " + TEXT.resultSumSkipped + counts.skipped;
    setText(document.getElementById("sih-modal-total"), summary);
    var closeBtn = document.getElementById("sih-modal-close");
    if (closeBtn) {
      closeBtn.disabled = false;
      closeBtn.addEventListener("click", closeModal);
    }
    showSaleSummary(saleSummary);
  });
}

/* 独立于定价弹框，完成通知不覆盖原来的操作记录。 */
function showTradeNotice(title, lines, label, onAccept) {
  var current = document.getElementById("sih-trade-notice");
  if (current) {
    if (!onAccept) current.addEventListener("sih-dismiss", function () {
      showTradeNotice(title, lines, label);
    }, { once: true });
    return;
  }
  var dialog = document.createElement("dialog");
  dialog.id = "sih-trade-notice";
  dialog.setAttribute("aria-labelledby", "sih-trade-title");
  dialog.innerHTML = '<h2 id="sih-trade-title"></h2><button class="notice-x" type="button" aria-label="关闭">×</button>' +
    '<div class="notice-body"></div><footer>' +
    (onAccept ? '<button type="button" id="sih-trade-cancel">取消</button>' : '') +
    '<button type="button" id="sih-trade-ok"></button></footer>';
  dialog.querySelector("h2").textContent = title;
  lines.forEach(function (line) {
    var p = document.createElement("p");
    p.textContent = typeof line === "string" ? line : line.highlight;
    if (typeof line !== "string") p.className = "notice-highlight";
    dialog.querySelector(".notice-body").appendChild(p);
  });
  var ok = dialog.querySelector("#sih-trade-ok");
  var cancel = dialog.querySelector("#sih-trade-cancel");
  ok.textContent = label || "确定";
  if (onAccept) ok.className = "notice-action";
  function dismiss(accepted) {
    if (!dialog.isConnected) return;
    if (dialog.close) dialog.close();
    dialog.remove();
    dialog.dispatchEvent(new Event("sih-dismiss"));
    if (accepted && onAccept) onAccept();
  }
  ok.onclick = function () { dismiss(true); };
  dialog.querySelector(".notice-x").onclick = function () { dismiss(false); };
  if (cancel) cancel.onclick = function () { dismiss(false); };
  dialog.oncancel = function (event) { event.preventDefault(); dismiss(false); };
  dialog.onkeydown = function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      dismiss(false);
    }
  };
  document.body.appendChild(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open", "");
  (cancel || ok).focus();
}

function newSaleSummary() {
  return { created: 0, changed: 0, pending: 0, email: 0, unknown: 0, failed: 0 };
}

function countSale(summary, result, amount) {
  if (result.state === TX.OK || result.confirmation) {
    summary.created += amount;
    if (result.confirmation === "email") summary.email += amount;
    else if (result.confirmation) summary.pending += amount;
  } else if (result.state === TX.PENDING) summary.unknown += amount;
  else summary.failed += amount;
}

function showSaleSummary(summary) {
  var lines = [];
  if (summary.created) lines.push("我们已在社区市场上创建 " + summary.created + " 件新的上架物品。");
  if (summary.changed) lines.push("已提交 " + summary.changed + " 件物品的改价请求。");
  if (summary.pending) {
    lines.push({ highlight: "其中 " + summary.pending + " 件需要在您的 Steam 手机应用中进行确认。" });
    lines.push("请打开 Steam 手机应用，前往菜单中的「确认」页面核对并确认挂单。");
  }
  if (summary.email) lines.push({ highlight: summary.email + " 件需要通过 Steam 邮件确认。" });
  if (summary.unknown) lines.push(summary.unknown + " 件提交结果未明，请先核对社区市场挂单。");
  if (summary.failed) lines.push(summary.failed + " 件未上架，请查看操作记录。");
  if (summary.stopped) lines.push("操作已停止，仍有 " + summary.stopped + " 件未核实完成，请查看操作记录和社区市场挂单。");
  if (lines.length) showTradeNotice(summary.created ? "创建上架物品" : summary.changed ? "修改上架价格" : "上架结果", lines);
}

/* 交易执行层：出售 / 幂等去重、pending 暂停与锁定、批后对账；SEE 式快捷出售直接上架并输出日志 */
var TX = { OK: "success", FAIL: "fail", PENDING: "pending", SKIPPED: "skipped" };

/* pending 锁定：重新加载全部库存前保持，避免对结果未明的资产再次提交 */
var pendingLocks = {
  assets: new Set()
};

function clearPendingLocks() {
  pendingLocks.assets.clear();
}

function addPendingLocks(assetid) {
  if (!assetid) return;
  var aid = String(assetid);
  pendingLocks.assets.add(aid);
  state.locks.assets.add(aid);
}

function applyPendingLocksOnly() {
  var assets = new Set();
  pendingLocks.assets.forEach(function (x) { assets.add(x); });
  state.locks.assets = assets;
}

function sellOutcome(j) {
  if (!j || typeof j !== "object") return { state: TX.PENDING };
  if (j.success === true || j.success === 1 || j.success === "1") {
    if (boolFlag(j.requires_confirmation) || boolFlag(j.needs_mobile_confirmation) || boolFlag(j.needs_email_confirmation)) {
      return { state: TX.PENDING, confirmation: boolFlag(j.needs_email_confirmation) ? "email" : "mobile",
        message: j.message ? String(j.message) : "需要确认" };
    }
    return { state: TX.OK };
  }
  if (j.success === false || j.success === 0 || j.success === "0") {
    return { state: TX.FAIL };
  }
  return { state: TX.PENDING };
}

function executeSellOne(entry) {
  if (!ownInventory()) return Promise.resolve({ state: TX.SKIPPED });
  var it = entry && entry.item;
  if (!it) return Promise.resolve({ state: TX.FAIL });
  if (it.status !== STATUS.FREE) return Promise.resolve({ state: TX.SKIPPED });
  if (isLocked(it)) return Promise.resolve({ state: TX.SKIPPED });

  var receiveCents = entry.netCents != null
    ? Math.max(WALLET.floor, Math.round(entry.netCents))
    : netCentsFromBuyer(centsFromMoney(entry.price));
  if (WALLET.tradeMax && buyerCentsFromNet(receiveCents) > WALLET.tradeMax) {
    return Promise.resolve({ state: TX.SKIPPED });
  }
  var amount = entry.amount || Math.max(1, parseIntSafe(it.amount) || 1);
  var key = "sell|" + it.id + "|" + receiveCents + "|" + amount;
  if (submittedKeys.has(key)) return Promise.resolve({ state: TX.SKIPPED });
  submittedKeys.add(key);
  state.locks.assets.add(it.assetid);

  return postSellItem({
    appid: it.appid,
    contextid: it.contextid,
    assetid: it.assetid,
    amount: amount,
    priceCents: receiveCents
  }).then(function (j) {
    var out = sellOutcome(j);
    if (out.state === TX.OK) return out;
    if (out.state === TX.FAIL) {
      submittedKeys.delete(key);
      state.locks.assets.delete(it.assetid);
      return out;
    }
    addPendingLocks(it.assetid);
    return out;
  }, function (err) {
    addPendingLocks(it.assetid);
    return { state: TX.PENDING, message: err && err.message ? String(err.message) : "" };
  });
}

/* 顺序执行批次：任一条进入 pending 立即暂停后续提交（标记为 skipped）；不重试、不重放 */
function executeBatch(entries, onResult, isCanceled) {
  var list = entries || [];
  var index = 0;
  var halted = false;
  function report(i, st, res) {
    if (typeof onResult !== "function") return;
    onResult(i, st, res && res.message ? res.message : "", res);
  }
  function skipRest(from) {
    for (var k = from; k < list.length; k++) report(k, TX.SKIPPED, null);
  }
  function step() {
    if (halted || (typeof isCanceled === "function" && isCanceled())) {
      skipRest(index);
      index = list.length;
      return Promise.resolve();
    }
    if (index >= list.length) return Promise.resolve();
    var i = index++;
    report(i, "running", null);
    return executeSellOne(list[i]).then(function (res) {
      var st = res && res.state ? res.state : TX.PENDING;
      report(i, st, res);
      if (st === TX.PENDING) halted = true;
      return step();
    }, function () {
      report(i, TX.PENDING, null);
      halted = true;
      return step();
    });
  }
  return step();
}

/* ---------- SEE 式快捷出售：按设定价格串行直接上架并输出日志 ---------- */
var quickSellQueue = [];
var queuedSaleIds = new Set();
var quickSellRunning = false;
var quickSellProcessed = 0;
var quickSellTotal = 0;
var quickSaleSummary = newSaleSummary();
var sellLogTotals = {
  gems: 0,
  withFees: 0, withoutFees: 0,
  pendingCount: 0, pendingWithFees: 0, pendingWithoutFees: 0
};

/* ---------- SEE 定价算法（由「定价与出售设置」驱动） ----------
   本脚本价格口径是「买方支付（元）」；SEE 在实收（分）空间完成均价/挂单/求购计算、
   偏移、类别上下限钳制，再换算回买方支付价。 */
function seeIsFoilCard(it) {
  if (typeof seeIsTradingCard !== "function" || !seeIsTradingCard(it)) return false;
  var tags = (it && it.tags) || [];
  if (tags.indexOf("cardborder_1") >= 0) return true;
  return /foil|闪亮/i.test(String((it && it.type) || ""));
}

function seePriceBoundsNetCents(it) {
  var isCard = typeof seeIsTradingCard === "function" && seeIsTradingCard(it);
  var isFoil = seeIsFoilCard(it);
  var lo, hi;
  if (!isCard) { lo = getSetting("MIN_MISC_PRICE"); hi = getSetting("MAX_MISC_PRICE"); }
  else if (isFoil) { lo = getSetting("MIN_FOIL_PRICE"); hi = getSetting("MAX_FOIL_PRICE"); }
  else { lo = getSetting("MIN_NORMAL_PRICE"); hi = getSetting("MAX_NORMAL_PRICE"); }
  /* SEE getPriceInformation：设置的价格区间是买方支付价，先扣手续费转为实收分再钳制 */
  var min = netCentsFromBuyer(centsFromMoney(lo));
  return { min: min, max: Math.max(min, netCentsFromBuyer(centsFromMoney(hi))) };
}

function seeHistoryNetCents(history) {
  /* SEE calculateAverageHistoryPriceBeforeFees：窗口内按成交量加权平均后扣手续费 */
  if (!history || !history.length) return 0;
  var cutoff = Date.now() - Number(getSetting("PRICE_HISTORY_HOURS")) * 3600 * 1000;
  var sum = 0, total = 0;
  history.forEach(function (p) {
    if (p && p.t > cutoff && p.priceCents > 0) {
      var w = typeof p.vol === "number" ? p.vol : 1;
      if (w <= 0) return;
      sum += p.priceCents * w;
      total += w;
    }
  });
  if (!total) return 0;
  return netCentsFromBuyer(Math.floor(sum / total));
}

function seeListingNetCents(orders) {
  if (!orders || !orders.length) return 0;
  var price = netCentsFromBuyer(orders[0][0]);
  /* SEE calculateListingPriceBeforeFees：最低挂单量偏低时改用次低挂单 */
  if (Number(getSetting("PRICE_IGNORE_LOWEST_Q")) === 1 && orders.length >= 2) {
    var second = netCentsFromBuyer(orders[1][0]);
    if (second > price) {
      var qLow = orders[0][1] || 0;
      var q2 = orders[1][1] || 0;
      if (q2 > 0) {
        var pct = 100 * (qLow / q2);
        if ((q2 >= 1000 && pct <= 5) || (q2 < 1000 && pct <= 10) ||
            (q2 < 100 && pct <= 15) || (q2 < 50 && pct <= 20) ||
            (q2 < 25 && pct <= 25) || (q2 < 10 && pct <= 30)) {
          price = second;
        }
      }
    }
  }
  return price;
}

function seeBuyOrderNetCents(orders) {
  return orders && orders.length && orders[0][0] > 0 ? netCentsFromBuyer(orders[0][0]) : 0;
}

function quickSellPrice(it, pricingData) {
  var md = pricingData || getMarketData(it);
  var q = pricingData ? null : getQuote(it);
  var bounds = seePriceBoundsNetCents(it);
  var history = seeHistoryNetCents(md && md.history ? md.history : null);
  var listing = seeListingNetCents(md && md.sellOrders ? md.sellOrders : null);
  if (!listing) {
    var low = md && md.low ? md.low : (q && q.low ? q.low : 0);
    listing = low > 0 ? netCentsFromBuyer(centsFromMoney(low)) : 0;
  }
  var buy = seeBuyOrderNetCents(md && md.buyOrders ? md.buyOrders : null);
  if (!buy && md && md.buyOrder) buy = netCentsFromBuyer(centsFromMoney(md.buyOrder));

  var algo = Number(getSetting("PRICE_ALGORITHM"));
  var shouldUseAverage = algo === 1;
  var shouldUseBuyOrder = algo === 3;
  var shouldUseHistory = algo === 4;
  var price = 0;
  if (shouldUseBuyOrder && buy > 0) price = buy;
  else if ((history < listing || !shouldUseAverage) && !shouldUseHistory) price = listing;
  else price = history;

  /* SEE calculateSellPriceBeforeFees：无行情时取类别最高价且不应用偏移 */
  var changedToMax = false;
  if (price === 0) {
    if (pricingData) return null;
    price = bounds.max;
    changedToMax = true;
  }
  if (!changedToMax) price += Math.round(Number(getSetting("PRICE_OFFSET")) * 100);
  price = Math.min(bounds.max, Math.max(bounds.min, price));
  if (!shouldUseHistory && buy > price) price = buy;
  return roundMoney(Math.max(minBuyerCents(), buyerCentsFromNet(price)) / 100);
}

function sellLogRand() {
  return CONFIG.sellDelayMin + Math.floor(Math.random() * (CONFIG.sellDelayMax - CONFIG.sellDelayMin));
}
function sellLogPad() {
  var digits = String(quickSellTotal).length;
  var s = String(quickSellProcessed);
  while (s.length < digits) s = "0" + s;
  return s + " / " + quickSellTotal;
}

/* SEE 用 $(#appid_contextid_assetid).css('background', ...)；v2 卡片用 data-see-state + CSS 着色 */
function markTile(it, kind) {
  if (!it) return;
  var tile = document.querySelector('#inventories .item[data-id="' + it.id + '"]');
  if (tile) tile.setAttribute("data-see-state", kind);
}

function quickSellItems(items) {
  if (ownerBusy) return toast("请等待库存操作完成");
  queueSaleEntries((items || []).filter(sellableFree).map(function (it) {
    return { item: it, autoPrice: true };
  }));
}

/* 同批同名资产复用行情。读取失败时不缓存，也不提交出售。 */
var autoPricingCache = new Map();
function prepareAutoPrice(it) {
  if (!it.marketHash) return Promise.reject(new Error("missing market name"));
  var key = marketKeyOf(it);
  if (autoPricingCache.has(key)) return autoPricingCache.get(key);
  var algo = Number(getSetting("PRICE_ALGORITHM"));
  function read(attempt) {
    var history = algo === 1 || algo === 4 ? fetchPriceHistory(it, true) : Promise.resolve([]);
    return history.then(function (points) {
      return fetchSeeOrderBook(it).then(function (book) {
        book.history = points;
        return book;
      });
    }).catch(function (err) {
      if (attempt >= 2) throw err;
      return sleep(CONFIG.retryDelay).then(function () { return read(attempt + 1); });
    });
  }
  var job = read(0).catch(function (err) { autoPricingCache.delete(key); throw err; });
  autoPricingCache.set(key, job);
  return job;
}

/* SEE sellQueue.task：挂单价格（买方支付）与实际收到（扣费后）一次算定，与提交价格同源 */
function normalizeSellEntry(e) {
  if (!e || !e.item || !sellableFree(e.item)) return null;
  var it = e.item;
  var buyerCents = e.buyerCents != null
    ? Math.max(minBuyerCents(), Math.round(e.buyerCents))
    : centsFromMoney(e.price != null ? e.price : quickSellPrice(it));
  var netCents = e.netCents != null
    ? Math.max(WALLET.floor, Math.round(e.netCents))
    : netCentsFromBuyer(buyerCents);
  var available = Math.max(1, parseIntSafe(it.amount) || 1);
  var amount = e.amount == null ? available : e.amount;
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > available) return null;
  return { item: it, price: buyerCents / 100, buyerCents: buyerCents, netCents: netCents, amount: amount };
}

function enqueueQuickSell(entries) {
  if (ownerBusy) return toast("请等待库存操作完成");
  var list = [];
  (entries || []).forEach(function (e) {
    var n = normalizeSellEntry(e);
    if (n) list.push(n);
  });
  queueSaleEntries(list);
}

function queueSaleEntries(list) {
  if (listingBusy) return toast("请等待挂单操作完成");
  if (!ownInventory()) return;
  var added = 0;
  list.forEach(function (e) {
    if (queuedSaleIds.has(e.item.id)) return;
    queuedSaleIds.add(e.item.id);
    quickSellQueue.push(e);
    added++;
  });
  if (!added) return toast(list.length ? "物品已在出售队列中" : TEXT.logNoItems);
  quickSellTotal += added;
  quickSellPump();
}

function quickSellPump() {
  if (quickSellRunning) return;
  var entry = quickSellQueue.shift();
  if (!entry) {
    queuedSaleIds.clear();
    autoPricingCache.clear();
    if (quickSellProcessed) {
      logDOM(TEXT.logFinished(quickSellProcessed));
      quickSellProcessed = 0;
      quickSellTotal = 0;
      var summary = quickSaleSummary;
      quickSaleSummary = newSaleSummary();
      refreshAfterBatch();
      showSaleSummary(summary);
    }
    return;
  }
  if (entry.autoPrice) {
    quickSellRunning = true;
    prepareAutoPrice(entry.item).then(function (data) {
      var price = quickSellPrice(entry.item, data);
      if (price == null || !isFinite(price) || price <= 0) throw new Error("no usable price");
      var prepared = normalizeSellEntry({ item: entry.item, price: price });
      if (!prepared) throw new Error("item unavailable");
      quickSellQueue.unshift(prepared);
      quickSellRunning = false;
      quickSellPump();
    }).catch(function () {
      quickSellProcessed++;
      quickSaleSummary.failed += entry.item.amount || 1;
      logDOM(sellLogPad() + " - " + entry.item.name + " " + TEXT.logPriceUnavailable);
      markTile(entry.item, "notchecked");
      scheduleNextQuickSell();
    });
    return;
  }
  quickSellRunning = true;
  quickSellProcessed++;
  var it = entry.item;
  var amount = entry.amount;
  var itemName = amount > 1 ? amount + "x " + it.name : it.name;
  var pad = sellLogPad();
  var listedCents = entry.buyerCents * amount;
  var receivedCents = entry.netCents * amount;
  var priceInfo = TEXT.logPriceInfo(fmtCents(listedCents), fmtCents(receivedCents));
  function next() {
    scheduleNextQuickSell();
  }
  function report(st, msg, result) {
    var s = st || TX.PENDING;
    countSale(quickSaleSummary, result || { state: s }, amount);
    if (s === TX.OK) {
      logDOM(pad + " - " + itemName + " " + TEXT.logListed(priceInfo));
      markTile(it, "success");
      sellLogTotals.withFees += listedCents;
      sellLogTotals.withoutFees += receivedCents;
      updateSellTotals();
    } else if (s === TX.PENDING) {
      logDOM(pad + " - " + itemName + " " + TEXT.logPending(priceInfo));
      markTile(it, "pending");
      sellLogTotals.pendingCount++;
      sellLogTotals.pendingWithFees += listedCents;
      sellLogTotals.pendingWithoutFees += receivedCents;
      updateSellTotals();
    } else if (s === TX.SKIPPED) {
      logDOM(pad + " - " + itemName + " " + TEXT.logSkipped(priceInfo));
    } else {
      logDOM(pad + " - " + itemName + " " + TEXT.logFailed(priceInfo, msg));
      markTile(it, "error");
    }
    next();
  }
  if (entry.buyerCents > walletMaxBuyerCents()) {
    quickSaleSummary.failed += amount;
    logDOM(pad + " - " + itemName + " 超过钱包单件价格上限，已跳过");
    next();
    return;
  }
  if (centsFromMoney(getSetting("PRICE_MIN_LIST_PRICE")) > entry.buyerCents) {
    quickSaleSummary.failed += amount;
    logDOM(pad + " - " + itemName + " " + TEXT.logIgnoredPrice + "（" + priceInfo + "）");
    markTile(it, "notchecked");
    next();
    return;
  }
  executeSellOne(entry).then(function (res) {
    report((res && res.state) || TX.PENDING, res && res.message ? res.message : "", res);
  }, function (err) {
    report(TX.PENDING, err && err.message ? String(err.message) : "");
  });
}

function scheduleNextQuickSell() {
  setTimeout(function () {
    quickSellRunning = false;
    quickSellPump();
  }, sellLogRand());
}

/* 批次结束后的只读对账：重新拉取库存，仅保留 pending 锁定 */
function refreshAfterBatch() {
  submittedKeys.clear();
  var reload = typeof loadData === "function" ? loadData({ keepLocks: true }) : Promise.resolve();
  function reconcile() {
    applyPendingLocksOnly();
    renderAll();
  }
  return Promise.resolve(reload).then(reconcile, reconcile);
}

/* 库存挂单操作串行执行。写请求不自动重试，确认撤单后只找原资产。 */
var listingBusy = false;

function checkListingSession(session) {
  if (session !== app.inv || session.seq !== app.loadSeq || session.appid !== state.appid ||
      !ownInventory() || getSteamId() !== session.steamid || !getSessionId() || !supportsInplaceListing(session.appid))
    throw new Error("账号或库存已切换");
}

async function listingMutation(session, method, args) {
  checkListingSession(session);
  var response = await httpJson("/market/actions", {
    method: "POST", timeout: CONFIG.longRequestTimeout,
    headers: { "Content-Type": "application/json; charset=utf-8", "x-valve-request-type": "mutationAction" },
    body: JSON.stringify({ m: method, mp: args })
  });
  return response && response.data;
}

function verifyListing(it, index) {
  var before = it.listing, now = matchedListing(it, index);
  if (!now || !before || now.pending || now.id !== before.id || now.net !== before.net ||
      now.buyer !== before.buyer || now.asset !== before.asset || now.context !== before.context ||
      now.currency !== before.currency) throw new Error("原挂单已变更或待确认");
}

async function returnedAsset(session, it) {
  var l = it.listing;
  for (var attempt = 0; attempt < 4; attempt++) {
    await sleep(sellLogRand());
    var cursor = "", visited = new Set();
    do {
      checkListingSession(session);
      if (visited.has(cursor)) throw new Error("库存分页异常");
      visited.add(cursor);
      var page = await fetchInventoryPage(session.steamid, it.appid, l.context, session.lang, session.ctrl.signal,
        { count: CONFIG.inventoryCount, startAssetid: cursor });
      var asset = page.assets.find(function (a) {
        return String(a.appid) === it.appid && String(a.contextid) === l.context &&
          String(a.assetid) === l.asset && String(a.classid) === it.classid && Number(a.amount) === it.amount;
      });
      if (asset) {
        var desc = page.descriptions[asset.classid + "_" + asset.instanceid];
        var item = buildItemEntries([{ assets: [asset], descriptions: page.descriptions }])[0];
        if (desc && boolFlag(desc.marketable) && item.status === STATUS.FREE && item.marketHash === it.marketHash) return item;
        break;
      }
      cursor = page.lastAssetid;
    } while (cursor);
  }
  throw new Error("已下架，未确认原物品回库，未重新上架");
}

async function changeListing(session, it, buyer, batch, summary) {
  var l = it.listing, net = buyer ? netCentsFromBuyer(buyer) : 0;
  if (buyer && !batch) {
    var change = await listingMutation(session, "UpdateSellListingPrice", [l.id, net, l.currency]);
    if (change && change.eResult === 1 && change.eUpdateResult === 1) {
      summary.changed += it.amount;
      if (change.bRequiresConfirmation) {
        if (change.eConfirmationMethod === 1) summary.email += it.amount;
        else summary.pending += it.amount;
        return { message: "改价待确认", pending: true };
      }
      return { message: "原地改价成功" };
    }
    if (change && change.bRequiresConfirmation) throw new Error("请查看 Steam 确认状态");
    // 无响应、无明确拒绝、请求受限时，不能推断价格未变。
    if (!change || !Number.isInteger(change.eResult) || [0, 16, 20, 25, 84].includes(change.eResult) ||
        (change.eResult !== 1 && change.eUpdateResult === 1) ||
        (change.eResult === 1 && !(Number.isInteger(change.eUpdateResult) && change.eUpdateResult > 1)))
      throw new Error("改价结果未明或受限，请核对原挂单");
    verifyListing(it, await readActiveListings(session));
    logDOM(it.name + " · 原地改价失败，已核对原挂单，改用下架再上架");
  }
  var cancel = await listingMutation(session, "CancelSellListing", [l.id]);
  if (cancel !== 1) throw new Error("下架未确认成功，请核对挂单");
  if (!buyer) return { message: "下架成功" };
  var returned = await returnedAsset(session, it);
  checkListingSession(session);
  if (returned.assetid !== it.assetid) addPendingLocks(returned.assetid);
  var sale = sellOutcome(await postSellItem({ appid: returned.appid, contextid: returned.contextid,
    assetid: returned.assetid, amount: returned.amount, priceCents: net }));
  countSale(summary, sale, returned.amount);
  // 已受理且等待用户确认的挂单可继续下一笔，响应不明则停止，避免重复提交。
  if (sale.confirmation) return { message: "重新上架待确认", pending: true };
  if (sale.state === TX.PENDING) throw new Error("重新上架结果未明，请核对挂单");
  if (sale.state !== TX.OK) throw new Error("已下架，重新上架失败，请检查库存");
  return { message: "重新上架成功" };
}

async function runListingAction(session, targets, buyer) {
  if (listingBusy || !targets.length || state.loading || state.modal.running || ownerBusy ||
      quickSellRunning || quickSellQueue.length || session.listingState !== "ready") return toast("请等待库存操作完成");
  if (buyer !== 0 && (!Number.isSafeInteger(buyer) || !validMarketPrice(buyer / 100))) return toast("售价无效");
  var first = targets[0], key = inventoryGroupKey(first), seen = new Set();
  if (targets.some(function (it) {
    if (it.appid !== session.appid || it !== getItem(it.id) || it.status !== STATUS.LISTED || !it.listing ||
        isLocked(it) || it.listing.pending || it.listing.buyer === buyer || seen.has(it.listing.id) ||
        inventoryGroupKey(it) !== key) return true;
    seen.add(it.listing.id);
    return false;
  })) return toast("挂单已变化，请重新选择");
  listingBusy = true;
  var summary = newSaleSummary();
  var done = 0;
  try {
    checkListingSession(session);
    renderMarket();
    logDOM(first.name + " · 正在核对 " + targets.length + " 笔挂单");
    var current = await readActiveListings(session);
    targets.forEach(function (it) { verifyListing(it, current); });
    for (var i = 0; i < targets.length; i++) {
      if (i) await sleep(sellLogRand());
      checkListingSession(session);
      var it = targets[i];
      addPendingLocks(it.assetid);
      var result = await changeListing(session, it, buyer, targets.length > 1, summary);
      if (!result.pending) {
        pendingLocks.assets.delete(it.assetid);
        pendingLocks.assets.delete(it.listing.asset);
      }
      done++;
      logDOM(done + "/" + targets.length + " · " + it.name + " · " + result.message + (buyer ? " " + fmtCents(buyer) : ""));
    }
  } catch (err) {
    if (buyer) {
      var remaining = marketQuantity(targets) - summary.created - summary.changed - summary.failed - summary.unknown;
      if (remaining > 0) summary.stopped = remaining;
    }
    logDOM(first.name + " · 已完成 " + done + "/" + targets.length + "，已停止 · " + err.message);
  } finally {
    try {
      if (session === app.inv && session.seq === app.loadSeq) await loadData({ keepLocks: true });
    } finally {
      listingBusy = false;
      if (buyer) showSaleSummary(summary);
      if (session.appid === state.appid) {
        applyPendingLocksOnly();
        renderAll();
      }
    }
  }
}

/* 样式注入：全部规则收敛在 #tabcontent_inventory 内，不改动页面全局与原生物品信息样式 */
var STYLE_ID = "sih-style";

var CSS_TEXT = [
  "#tabcontent_inventory {",
  "  --panel:#1c1f21; --panel-2:#171a20; --line:#2c3235; --line-2:#3d4450;",
  "  --text:#c7d5e0; --muted:#8f98a0; --blue:#66c0f4; --blue-btn:#2a475e; --green:#5c7e10;",
  "  --green-hover:#75b022;",
  "  --font:'Motiva Sans', Arial, 'Microsoft YaHei', sans-serif;",
  "  margin-top:0 !important; background:var(--panel); padding-bottom:24px; position:relative; border:1px solid var(--line);",
  "  color:var(--text); font-family:var(--font); font-size:13px;",
  "}",
  "#tabcontent_inventory > #inventory_applogo { display:none !important; width:0 !important; height:0 !important; position:absolute !important; visibility:hidden !important; }",
  "#tabcontent_inventory #sih-app-header, #tabcontent_inventory #sih-app-header *,",
  "#tabcontent_inventory #sih-filter-zone, #tabcontent_inventory #sih-filter-zone *,",
  "#tabcontent_inventory #inventories .item > img, #tabcontent_inventory #inventories [data-sih-badge],",
  "#tabcontent_inventory #inventory_pagecontrols, #tabcontent_inventory #inventory_pagecontrols *,",
  "#tabcontent_inventory #sih-right-tabs, #tabcontent_inventory #sih-right-tabs *,",
  "#tabcontent_inventory #panel-market, #tabcontent_inventory #panel-market *,",
  "#tabcontent_inventory #sih-modal, #tabcontent_inventory #sih-modal *,",
  "#tabcontent_inventory #sih-toast { box-sizing:border-box; }",

  /* 进度条：覆盖容器上边框，不占布局 */
  "#tabcontent_inventory #sih-progress { display:none; position:absolute; top:-1px; left:0; right:0; height:2px; z-index:900; overflow:hidden; pointer-events:none; }",
  "#tabcontent_inventory #sih-progress .sih-progress-fill { height:100%; width:0; background:#66c0f4; transition:width .12s linear; }",

  /* 顶部应用栏 */
  "#tabcontent_inventory #sih-app-header { display:flex; align-items:center; justify-content:flex-start; gap:12px; position:relative; height:71px; padding:16px 10px; border-bottom:1px solid var(--line); font-family:var(--font); color:var(--text); font-size:13px; }",
  "#tabcontent_inventory #sih-switcher { position:relative; width:340px; max-width:100%; }",
  "#tabcontent_inventory #sih-switcher.open { position:absolute; top:0; left:0; z-index:120; display:flex; flex-direction:column; max-height:500px; background:var(--panel); border:1px solid var(--line); box-shadow:0 8px 24px rgba(0,0,0,.6); }",
  "#tabcontent_inventory #sih-current-app { display:flex; align-items:center; gap:10px; cursor:pointer; user-select:none; }",
  "#tabcontent_inventory #sih-switcher.open #sih-current-app { height:70px; padding:15px 9px 16px; border-bottom:1px solid var(--line); flex:none; }",
  "#tabcontent_inventory #sih-current-app .sih-icon { width:36px; height:36px; object-fit:cover; border-radius:3px; border:1px solid rgba(255,255,255,.14); flex:none; background:#2a2f3a; }",
  "#tabcontent_inventory #sih-current-app .sih-name { color:#fff; font-size:16px; font-weight:500; line-height:1.25; }",
  "#tabcontent_inventory #sih-current-app .sih-count { color:var(--muted); font-size:12px; margin-left:2px; }",
  "#tabcontent_inventory #sih-switch-btn { display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; padding:0; margin-left:2px; background:transparent; border:1px solid transparent; border-radius:3px; color:var(--blue); cursor:pointer; }",
  "#tabcontent_inventory #sih-switch-btn:hover, #tabcontent_inventory #sih-switch-btn[aria-expanded=\"true\"] { background:#2a2f3a; border-color:var(--blue); color:#fff; }",
  "#tabcontent_inventory #sih-right-nav { float:none !important; position:relative; display:flex; align-items:center; gap:8px; margin-left:auto; }",
  "#tabcontent_inventory #sih-right-nav > a { float:none; }",
  /* 迁移进 #sih-right-nav 的原生按钮：.new_trade_offer_btn / #inventory_more_trigger，覆盖回统一视觉 */
  "#tabcontent_inventory #sih-right-nav .new_trade_offer_btn { display:inline-flex !important; align-items:center; justify-content:center; height:32px !important; padding:0 22px !important; margin:0 !important; background:#3a6b8a !important; background-image:none !important; border:0 !important; border-radius:2px !important; color:#fff !important; font-family:var(--font) !important; font-size:13px !important; line-height:normal !important; text-decoration:none !important; text-shadow:none !important; }",
  "#tabcontent_inventory #sih-right-nav .new_trade_offer_btn:hover { background:#66c0f4 !important; color:#111 !important; }",
  "#tabcontent_inventory #sih-right-nav .new_trade_offer_btn span { color:inherit !important; background:none !important; border:0 !important; padding:0 !important; font-weight:400 !important; }",
  /* 重新加载库存：迁移到交易请求按钮左侧，与交易请求按钮同风格、绿色背景 */
  "#tabcontent_inventory #sih-right-nav #sih-reload-inventory { display:inline-flex !important; align-items:center; justify-content:center; height:32px !important; padding:0 22px !important; margin:0 !important; background:var(--green) !important; background-image:none !important; border:0 !important; border-radius:2px !important; color:#fff !important; font-family:var(--font) !important; font-size:13px !important; font-weight:400 !important; line-height:normal !important; text-decoration:none !important; text-shadow:none !important; cursor:pointer !important; }",
  "#tabcontent_inventory #sih-right-nav #sih-reload-inventory:hover { background:var(--green-hover) !important; color:#fff !important; }",
  "#tabcontent_inventory #sih-right-nav #inventory_more_dselect_container { width:auto !important; margin:0 !important; }",
  "#tabcontent_inventory #sih-right-nav #inventory_more_trigger { display:inline-flex !important; align-items:center; justify-content:center; height:32px !important; min-width:101px !important; margin:0 !important; padding:0 26px !important; background:rgba(0,0,0,.5) !important; background-image:none !important; border:1px solid #4a5560 !important; border-radius:2px !important; color:var(--text) !important; font-family:var(--font) !important; font-size:13px !important; font-weight:400 !important; line-height:normal !important; text-shadow:none !important; }",
  "#tabcontent_inventory #sih-right-nav #inventory_more_trigger:hover { background:#2a475e !important; color:#fff !important; }",
  "#tabcontent_inventory #sih-app-list { display:none; overflow-y:auto; min-height:0; flex:1 1 auto; overscroll-behavior:contain; padding:4px; }",
  "#tabcontent_inventory #sih-switcher.open #sih-app-list { display:block; }",
  "#tabcontent_inventory .sih-app-item { display:flex; align-items:center; gap:10px; width:100%; padding:7px 8px; border:0; border-left:2px solid transparent; background:transparent; color:var(--text); text-align:left; cursor:pointer; font-size:13px; font-family:inherit; }",
  "#tabcontent_inventory .sih-app-item:hover { background:#2a2f3a; color:#fff; }",
  "#tabcontent_inventory .sih-app-item.active { background:#2a475e; border-left-color:var(--blue); color:#fff; }",
  "#tabcontent_inventory .sih-app-item img { width:28px; height:28px; object-fit:cover; border-radius:2px; flex:none; }",
  "#tabcontent_inventory .sih-app-item .sih-item-name { flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }",
  "#tabcontent_inventory .sih-app-item .sih-item-num { color:var(--muted); font-size:12px; flex:none; }",
  "#tabcontent_inventory .sih-more-menu { display:none; position:absolute; top:38px; right:0; z-index:130; min-width:180px; background:var(--panel-2); border:1px solid var(--line-2); box-shadow:0 8px 20px rgba(0,0,0,.6); padding:4px; }",
  "#tabcontent_inventory .sih-more-menu.open { display:block; }",
  "#tabcontent_inventory .sih-more-menu button { display:block; width:100%; text-align:left; padding:7px 10px; background:transparent; border:0; color:var(--text); cursor:pointer; font-size:12px; }",
  "#tabcontent_inventory .sih-more-menu button:hover { background:#2a475e; color:#fff; }",
  "@media (max-width: 620px) {",
  "  #tabcontent_inventory #sih-current-app .sih-name { font-size:14px; }",
  "  #tabcontent_inventory #sih-switcher { width:100%; }",
  "}",

  /* 主体两栏：528 + 6 + 370 */
  "#tabcontent_inventory #active_inventory_page { display:flex; align-items:flex-start; padding:10px; gap:6px; min-height:900px; }",
  /* 原生 DOM 中 .inventory_page_right 在 .inventory_page_left 之前，靠 float 分列；改为 flex 后必须显式排回「左栏在前、右栏在后」 */
  "#tabcontent_inventory #active_inventory_page .inventory_page_left { width:528px; flex:none; float:none !important; order:1; }",
  "#tabcontent_inventory #active_inventory_page .inventory_page_right { width:370px; flex:none; float:none !important; order:2; box-sizing:border-box; border:1px solid var(--line); background:#16191d; min-height:760px; position:relative; font-family:var(--font); color:var(--text); font-size:13px; }",

  /* 左栏：筛选与操作 */
  "#tabcontent_inventory #sih-filter-zone { background:var(--panel-2); border:1px solid var(--line); padding:10px 12px 11px; margin-bottom:8px; font-family:var(--font); color:var(--text); font-size:13px; }",
  "#tabcontent_inventory #sih-filter-zone .filter_ctn { display:flex !important; align-items:center; gap:8px; padding:0 !important; margin:0 !important; width:100% !important; height:auto !important; min-height:0; background:transparent; border:0; }",
  "#tabcontent_inventory #sih-filter-zone .filter_ctn .filter_label { display:none !important; }",
  "#tabcontent_inventory #sih-filter-zone .filter_control_ctn { position:relative; flex:1; display:flex; align-items:center; }",
  "#tabcontent_inventory #sih-filter-zone .filter_search_box, #tabcontent_inventory #sih-filter-zone #filter_control { width:100%; height:30px; padding:0 28px 0 10px; background:#101317; border:1px solid #3d4554; border-radius:2px; color:#fff; font-size:12px; outline:none; }",
  "#tabcontent_inventory #sih-filter-zone .filter_search_box:focus, #tabcontent_inventory #sih-filter-zone #filter_control:focus { border-color:var(--blue); box-shadow:0 0 0 1px rgba(102,192,244,.25); }",
  "#tabcontent_inventory #sih-filter-zone .filter_search_box::placeholder, #tabcontent_inventory #sih-filter-zone #filter_control::placeholder { color:#6d7680; }",
  "#tabcontent_inventory #sih-filter-zone #filter_clear_btn { display:none; position:absolute; right:6px; top:5px; width:20px; height:20px; line-height:18px; text-align:center; color:#8f98a0; cursor:pointer; font-size:15px; border-radius:2px; background:transparent !important; border:0; padding:0; text-decoration:none; }",
  "#tabcontent_inventory #sih-filter-zone #filter_clear_btn:hover { background:#2a2f3a !important; color:#fff; }",
  "#tabcontent_inventory .sih-sr-only { position:absolute !important; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button { display:inline-flex !important; align-items:center; gap:6px; height:30px !important; padding:0 10px !important; background:var(--green) !important; background-image:none !important; border:1px solid transparent !important; border-radius:2px !important; color:#fff !important; font-family:var(--font) !important; font-size:12px !important; line-height:normal !important; white-space:nowrap; cursor:pointer; text-shadow:none; transition:transform .2s ease, border-color .2s ease; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button:hover { transform:translateY(-1px); border-color:#8fae32 !important; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button:active { transform:scale(.96); }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button .filter_tag_button_content { display:inline-flex; align-items:center; gap:4px; padding:0 !important; line-height:normal; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button .filter_tag_button_content[style*=\"hidden\"] { display:none !important; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button .filter_tag_button_content > span:first-child { padding:0 !important; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button .btn_details_arrow { display:inline-block; flex:none; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button .af-toggle-badge, #tabcontent_inventory #sih-filter-chips .af-cat .af-cat-badge { display:none; min-width:16px; height:16px; padding:0 4px; border-radius:8px; background:var(--blue); color:#101317; font-size:10px; line-height:16px; text-align:center; font-weight:600; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button.has-active .af-toggle-badge { display:inline-block; }",
  "#tabcontent_inventory #sih-filter-zone .filter_tag_button:focus-visible, #tabcontent_inventory #sih-filter-chips .af-cat:focus-visible, #tabcontent_inventory #sih-filter-chips .af-chip:focus-visible, #tabcontent_inventory #sih-filter-chips .af-clear:focus-visible, #tabcontent_inventory #sih-filter-zone #af-active-bar button:focus-visible { outline:none; box-shadow:0 0 0 2px rgba(102,192,244,.9); }",
  "#tabcontent_inventory #sih-filter-zone #filter_options { display:none !important; margin-top:9px; padding:9px 10px; background:#101317; border:1px solid var(--line); border-radius:2px; font-size:12px; color:var(--text); }",
  "#tabcontent_inventory #sih-filter-chips { display:none; margin-top:9px; padding:9px 10px; background:#101317; border:1px solid var(--line); border-radius:2px; opacity:0; transform:translateY(-4px); transition:opacity .22s ease-out, transform .22s ease-out; }",
  "#tabcontent_inventory #sih-filter-chips.open { display:block; opacity:1; transform:translateY(0); }",
  "#tabcontent_inventory #sih-filter-chips .af-panel { display:grid; grid-template-columns:132px 1fr; grid-template-rows:minmax(0,1fr); gap:0; height:208px; border:1px solid var(--line-2); border-radius:2px; overflow:hidden; }",
  "#tabcontent_inventory #sih-filter-chips .af-cats { display:flex; flex-direction:column; min-height:0; overflow-y:auto; overscroll-behavior:contain; background:#14181d; border-right:1px solid var(--line); padding:4px 0; scrollbar-width:thin; scrollbar-color:#3d4450 #14181d; }",
  "#tabcontent_inventory #sih-filter-chips .af-cat { display:flex; align-items:center; gap:6px; flex:none; width:100%; min-height:28px; padding:4px 8px 4px 9px; border:0; border-left:2px solid transparent; background:transparent; color:var(--text); font-family:var(--font); font-size:11px; text-align:left; cursor:pointer; white-space:nowrap; transition:background .2s ease, color .2s ease; }",
  "#tabcontent_inventory #sih-filter-chips .af-cat:hover { background:#242a32; color:#fff; }",
  "#tabcontent_inventory #sih-filter-chips .af-cat[aria-selected=\"true\"] { background:var(--blue-btn); border-left-color:var(--blue); color:#fff; }",
  "#tabcontent_inventory #sih-filter-chips .af-cat .af-cat-name { flex:1; overflow:hidden; text-overflow:ellipsis; }",
  "#tabcontent_inventory #sih-filter-chips .af-cat.has-active .af-cat-badge { display:inline-block; }",
  "#tabcontent_inventory #sih-filter-chips .af-detail { display:flex; flex-direction:column; min-width:0; min-height:0; padding:8px; background:#101317; }",
  "#tabcontent_inventory #sih-filter-chips .af-detail-head { display:flex; align-items:center; gap:8px; flex:none; height:24px; padding:0 2px 4px; border-bottom:1px solid #24292e; margin-bottom:6px; }",
  "#tabcontent_inventory #sih-filter-chips .af-detail-head .af-title { font-size:12px; color:#fff; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }",
  "#tabcontent_inventory #sih-filter-chips .af-detail-head .af-meta { font-size:10px; color:var(--muted); }",
  "#tabcontent_inventory #sih-filter-chips .af-clear { border:0; background:transparent; color:var(--blue); font-size:11px; cursor:pointer; padding:2px 4px; margin-left:auto; font-family:var(--font); }",
  "#tabcontent_inventory #sih-filter-chips .af-clear:hover { color:#fff; text-decoration:underline; }",
  "#tabcontent_inventory #sih-filter-chips .af-tags { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:6px; align-content:start; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; flex:1; padding:2px; scrollbar-width:thin; scrollbar-color:#3d4450 #101317; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip { display:inline-flex; align-items:center; gap:5px; min-height:24px; padding:4px 8px; border:1px solid #3d6c8a; border-radius:2px; background:#1c2026; color:#a9b6c2; font-family:var(--font); font-size:11px; line-height:14px; text-align:left; cursor:pointer; user-select:none; transition:transform .2s ease, border-color .2s ease, color .2s ease; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip:hover { transform:translateY(-1px); border-color:var(--blue); color:#fff; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip:active { transform:scale(.96); }",
  "#tabcontent_inventory #sih-filter-chips .af-chip .af-dot { width:6px; height:6px; border-radius:50%; flex:none; display:inline-block; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip .af-label { flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip .af-count { color:var(--muted); font-size:10px; flex:none; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip .af-check { display:none; flex:none; width:12px; color:#fff; font-size:11px; line-height:1; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip[aria-checked=\"true\"] { background:var(--blue-btn); border-color:var(--blue); color:#fff; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip[aria-checked=\"true\"] .af-check { display:inline-block; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip[aria-checked=\"true\"] .af-count { color:#bfe3fa; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip.zero { color:#8f98a0; }",
  "#tabcontent_inventory #sih-filter-chips .af-chip.zero .af-count { color:#6d7680; }",
  "#tabcontent_inventory #sih-filter-chips .af-empty { display:none; align-items:center; justify-content:center; height:100%; color:var(--muted); font-size:11px; }",
  "#tabcontent_inventory #sih-filter-chips .af-empty.show { display:flex; }",
  "#tabcontent_inventory #sih-filter-chips .af-panel[aria-busy=\"true\"] .af-cats, #tabcontent_inventory #sih-filter-chips .af-panel[aria-busy=\"true\"] .af-tags { overflow:hidden; }",
  "#tabcontent_inventory #sih-filter-chips .af-skel-cat { height:20px; margin:6px 8px; border-radius:2px; background:linear-gradient(90deg,#1c2026 25%,#2a3138 37%,#1c2026 63%); background-size:400% 100%; animation:sih-shimmer 1.2s ease infinite; }",
  "#tabcontent_inventory #sih-filter-chips .af-skel-chip { height:24px; border-radius:2px; background:linear-gradient(90deg,#1c2026 25%,#2a3138 37%,#1c2026 63%); background-size:400% 100%; animation:sih-shimmer 1.2s ease infinite; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar[hidden] { display:none !important; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar { display:flex; align-items:center; gap:8px; height:36px; margin-top:8px; padding:0 8px; background:#101317; border:1px solid var(--line); border-radius:2px; opacity:1; transform:translateY(0); transition:opacity .2s ease-out, transform .2s ease-out; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar.enter { opacity:0; transform:translateY(-3px); }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-ab-mark { flex:none; width:2px; height:16px; background:var(--blue); border-radius:1px; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-ab-groups { display:flex; align-items:center; gap:7px; flex:1; min-width:0; height:100%; overflow-x:auto; overflow-y:hidden; white-space:nowrap; scrollbar-width:thin; scrollbar-color:#3d4450 #101317; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-group { display:inline-flex; align-items:center; gap:3px; flex:none; padding:2px 5px; border:1px solid #3d6c8a; border-radius:2px; background:#18242e; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-group-name { flex:none; border:0; background:transparent; color:var(--text); font-family:var(--font); font-size:11px; cursor:pointer; padding:2px 3px; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-group-name:hover { color:var(--blue); text-decoration:underline; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-group-or { color:#8f98a0; font-size:11px; padding:0 1px; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-token { display:inline-flex; align-items:center; gap:4px; min-height:24px; padding:2px 6px; border:1px solid #3d6c8a; border-radius:2px; background:var(--blue-btn); color:#fff; font-family:var(--font); font-size:11px; cursor:pointer; transition:transform .2s ease, border-color .2s ease; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-token:hover { transform:translateY(-1px); border-color:var(--blue); }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-token .x { color:#bfe3fa; font-size:12px; line-height:1; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-group-sep { color:#8f98a0; font-size:13px; padding:0 1px; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-clear-all { display:inline-flex; align-items:center; flex:none; height:24px; border:0; border-left:1px solid var(--line); background:transparent; color:var(--blue); font-family:var(--font); font-size:11px; cursor:pointer; padding:0 4px 0 10px; }",
  "#tabcontent_inventory #sih-filter-zone #af-active-bar .af-clear-all:hover { color:#fff; text-decoration:underline; }",
  "#tabcontent_inventory #sih-filter-zone .filter_summary[hidden] { display:none !important; }",
  "@media (max-width:991px) { #tabcontent_inventory #sih-filter-chips .af-panel { grid-template-columns:108px 1fr; height:232px; } #tabcontent_inventory #sih-filter-chips .af-tags { grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); } }",
  "@media (max-width:767px) { #tabcontent_inventory #sih-filter-chips .af-panel { display:flex; flex-direction:column; height:240px; } #tabcontent_inventory #sih-filter-chips .af-cats { flex:none; flex-direction:row; overflow-x:auto; overflow-y:hidden; border-right:0; border-bottom:1px solid var(--line); padding:4px; } #tabcontent_inventory #sih-filter-chips .af-cat { width:auto; flex:none; border-left:0; border-bottom:2px solid transparent; } #tabcontent_inventory #sih-filter-chips .af-cat[aria-selected=\"true\"] { border-bottom-color:var(--blue); } #tabcontent_inventory #sih-filter-chips .af-detail { flex:1; min-height:0; } }",
  "@media (prefers-reduced-motion:reduce) { #tabcontent_inventory #sih-filter-zone *, #tabcontent_inventory #sih-filter-chips * { animation:none !important; transition:none !important; } }",
  "#tabcontent_inventory #sih-actions { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:9px; padding-top:9px; border-top:1px solid var(--line); }",
  "#tabcontent_inventory .sel-hint { font-size:11px; color:var(--muted); display:flex; align-items:center; gap:6px; white-space:nowrap; }",
  "#tabcontent_inventory .sel-hint b { color:var(--blue); font-weight:600; }",
  "#tabcontent_inventory .action-btns { display:flex; align-items:center; gap:6px; margin-left:auto; position:relative; }",
  "#tabcontent_inventory .abtn { height:28px; padding:0 11px; border:1px solid #3d4554; border-radius:2px; background:#2a2f3a; color:#dbe4ec; font-size:12px; font-family:var(--font); cursor:pointer; white-space:nowrap; display:inline-flex; align-items:center; gap:5px; }",
  "#tabcontent_inventory .abtn:hover { background:#3a424d; border-color:#63758a; color:#fff; }",
  "#tabcontent_inventory .abtn.primary { background:#2a475e; border-color:#3d6c8a; color:#fff; }",
  "#tabcontent_inventory .abtn.primary:hover { background:#36627f; border-color:var(--blue); }",
  "#tabcontent_inventory .abtn.sell { background:var(--green); border-color:#6f9620; color:#fff; }",
  "#tabcontent_inventory .abtn.sell:hover { background:var(--green-hover); }",
  "#tabcontent_inventory .abtn:disabled { opacity:.42; cursor:not-allowed; background:#252a30; color:#7f8a94; }",
  "#tabcontent_inventory .abtn.more-btn { padding:0 10px; }",
  "#tabcontent_inventory .action-more-menu { display:none; position:absolute; top:33px; right:0; z-index:80; min-width:208px; background:var(--panel-2); border:1px solid var(--line-2); box-shadow:0 10px 24px rgba(0,0,0,.65); padding:4px; }",
  "#tabcontent_inventory .action-more-menu.open { display:block; }",
  "#tabcontent_inventory .action-more-menu button { display:flex; justify-content:space-between; align-items:center; width:100%; padding:7px 10px; background:transparent; border:0; color:var(--text); font-size:12px; text-align:left; cursor:pointer; font-family:var(--font); }",
  "#tabcontent_inventory .action-more-menu button:hover { background:#2a475e; color:#fff; }",
  "#tabcontent_inventory .action-more-menu .sep { height:1px; background:var(--line); margin:4px 2px; }",

  /* 网格与单元格 */
  "#inventories { user-select:none; }",
  "#sih-marquee { position:fixed; pointer-events:none; z-index:10000; background:rgba(102,192,244,.16); border:1px solid #66c0f4; box-sizing:border-box; }",
  "#inventories .item.sih-drag-hit { outline:2px solid #66c0f4; outline-offset:-2px; }",
  "#tabcontent_inventory #sih-filter-zone + .sme-inv-toolbar { width:100%; box-sizing:border-box; margin:6px 0; min-width:0; }",
  "#tabcontent_inventory #inventories { position:relative; }",
  "#inventories .sih-grid-active { display:flex !important; flex-wrap:wrap; }",
  "#inventories .sih-grid-active .itemHolder.disabled.sih-fill { display:block !important; order:100; pointer-events:none; }",
  "#inventories .sih-grid-active::before, #inventories .sih-grid-active::after, #inventories .sih-grid-active .inventory_page::after { display:none !important; }",
  "#inventories .sih-grid-active .inventory_page { display:contents !important; }",
  "#inventories .sih-grid-active .itemHolder { display:none !important; }",
  "#inventories .sih-grid-active .itemHolder.sih-visible { display:block !important; }",
  "#inventories .sih-visible .item > :is(.inventory_item_price,.item-name,.group-count,.state-badge) { pointer-events:none; z-index:3; }",
  "#inventories .sih-visible :is(.provisional_item_badge,.listed_item_badge) { display:none; }",
  "#inventories[data-sih-hint]:not([data-sih-hint=''])::after { position:absolute; inset:0; display:grid; place-items:center; content:attr(data-sih-hint); pointer-events:none; }",
  /* 第三方扩展（Augmented Steam）自带的页码跳转与自建分页重复，隐藏 */
  "#tabcontent_inventory #es_pagego { display:none !important; }",
  "#tabcontent_inventory #inventories .item { position:relative; background:linear-gradient(160deg,#2b2d31,#232528) !important; border:1px solid #363b42 !important; border-radius:0 !important; overflow:hidden; cursor:pointer; user-select:none; }",
  "#tabcontent_inventory #inventories .item:hover { border-color:#b0c3d9 !important; background:linear-gradient(160deg,#3a3d42,#2c2f34) !important; z-index:5; }",
  "#tabcontent_inventory #inventories .item.activeInfo { border-color:#b0c3d9 !important; background:#393b3e !important; }",
  "#tabcontent_inventory #inventories .item.selected { border-color:var(--blue) !important; box-shadow:inset 0 0 0 1px var(--blue); }",
  "#tabcontent_inventory #inventories .item > img:first-child { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; padding:4px; }",
  "#tabcontent_inventory #inventories .item .item-name { position:absolute; left:0; right:0; bottom:0; background:rgba(0,0,0,.78); color:#d8e3ec; font-size:10px; line-height:14px; text-align:center; padding:0 3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; opacity:0; transition:opacity .15s; }",
  "#tabcontent_inventory #inventories .item:hover .item-name { opacity:1; }",
  "#tabcontent_inventory #inventories .item .inventory_item_price { position:absolute; top:0; right:0; background:#3571a5; color:#fff; padding:1px 4px; font-size:10px; line-height:14px; border:1px solid #5b7c97; border-top:0; border-right:0; }",
  "#tabcontent_inventory #inventories .item .inventory_item_price.listed { background:#5c7e10; border-color:#7aa62a; }",
  "#tabcontent_inventory #inventories .item .state-badge { position:absolute; bottom:0; left:0; font-size:9px; line-height:14px; padding:0 4px; color:#fff; background:rgba(0,0,0,.72); border-top-right-radius:2px; max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }",
  "#tabcontent_inventory #inventories .item .state-badge.protected { color:#f0c36d; }",
  "#tabcontent_inventory #inventories .item .state-badge.listed { color:#a9e06c; }",
  "#tabcontent_inventory #inventories .item .state-badge.untradable { color:#e08a8a; }",
  "#tabcontent_inventory #inventories .item.dimmed { opacity:.28; }",
  "@keyframes sih-shimmer { 0% { background-position:100% 0; } 100% { background-position:-100% 0; } }",
  "#tabcontent_inventory #inventories .group-count { position:absolute; right:0; bottom:0; background:#2a475e; border:1px solid #66c0f4; border-right:0; border-bottom:0; color:#fff; font-size:11px; font-weight:600; padding:1px 5px; line-height:15px; }",
  "#tabcontent_inventory #inventories .item.group-rep:hover .item-name { opacity:1; bottom:16px; }",

  /* 分页 */
  "#tabcontent_inventory #inventory_pagecontrols { display:flex !important; align-items:center; justify-content:space-between; gap:12px; height:38px !important; width:100% !important; float:none !important; clear:both; margin-top:12px !important; padding:0 !important; background:transparent; border:0; color:var(--text); font-family:var(--font); font-size:13px; line-height:normal; text-align:left; }",
  "#tabcontent_inventory #inventory_pagecontrols .page-jump { display:flex; align-items:center; gap:8px; width:auto; }",
  "#tabcontent_inventory #inventory_pagecontrols .page-jump input { width:56px; height:28px; padding:0 6px; background:#101317; border:1px solid #3d4554; border-radius:2px; color:#fff; font-family:inherit; font-size:13px; line-height:normal; outline:none; text-align:left; }",
  "#tabcontent_inventory #inventory_pagecontrols .page-jump input:focus { border-color:var(--blue); }",
  "#tabcontent_inventory #inventory_pagecontrols .page-jump button { background:transparent; border:0; color:#fff; font-family:inherit; font-size:14px; font-weight:600; line-height:normal; cursor:pointer; padding:2px 0; height:auto; }",
  "#tabcontent_inventory #inventory_pagecontrols .page-jump button:hover { color:var(--blue); }",
  "#tabcontent_inventory #inventory_pagecontrols .page-btns { display:flex; align-items:center; gap:4px; width:auto; }",
  "#tabcontent_inventory #inventory_pagecontrols .pagebtn { height:24px; min-width:32px; padding:0 8px; margin:0 !important; opacity:1 !important; border:0; border-radius:3px; background:#3a4048; color:#dbe4ec; font-family:inherit; font-size:12px; line-height:normal; cursor:pointer; }",
  "#tabcontent_inventory #inventory_pagecontrols .pagebtn:hover:not(:disabled) { background:#4a525c; color:#fff; }",
  "#tabcontent_inventory #inventory_pagecontrols .pagebtn:disabled { background:#24282d; color:#5d656e; cursor:default; }",
  "#tabcontent_inventory #inventory_pagecontrols .pagecounts { padding:0 10px; color:#969696; font-family:inherit; font-size:14px; line-height:normal; white-space:nowrap; text-align:left; }",
  "#tabcontent_inventory #inventory_pagecontrols .pagecounts span { color:#c7d5e0; font-weight:600; }",

  /* 右侧双标签 */
  "#tabcontent_inventory #sih-right-tabs { display:flex; height:38px; border-bottom:1px solid var(--line); background:var(--panel-2); }",
  "#tabcontent_inventory #sih-right-tabs .right-tab { flex:1; background:transparent; border:0; border-right:1px solid var(--line); color:var(--muted); font-size:13px; font-family:var(--font); cursor:pointer; position:relative; }",
  "#tabcontent_inventory #sih-right-tabs .right-tab:last-child { border-right:0; }",
  "#tabcontent_inventory #sih-right-tabs .right-tab:hover { color:#fff; background:#1e2229; }",
  "#tabcontent_inventory #sih-right-tabs .right-tab.active { color:#fff; font-weight:600; background:#1c2026; }",
  "#tabcontent_inventory #sih-right-tabs .right-tab.active::after { content:''; position:absolute; left:0; right:0; bottom:-1px; height:2px; background:var(--blue); }",
  "#tabcontent_inventory #panel-market { display:none; padding:12px; }",
  "#tabcontent_inventory .inventory_page_right.sih-market-mode #panel-market { display:block; }",
  "#tabcontent_inventory .inventory_page_right.sih-market-mode #iteminfo0, #tabcontent_inventory .inventory_page_right.sih-market-mode #iteminfo1 { display:none !important; }",
  /* 原生物品信息：保留原生内容，只去掉原生卡片 2px 描边并对齐右栏 12px 内边距 */
  "#tabcontent_inventory #iteminfo0, #tabcontent_inventory #iteminfo1 { padding:12px; box-sizing:border-box; }",
  "#tabcontent_inventory .inventory_page_right [data-sih-profile-showcase] { width:100% !important; min-width:0 !important; max-width:none !important; box-sizing:border-box; flex:0 0 auto; }",
  "#tabcontent_inventory .inventory_page_right [data-sih-profile-inline] { display:inline-flex !important; }",
  "#tabcontent_inventory #iteminfo0 > div > div[style*=\"--border\"], #tabcontent_inventory #iteminfo1 > div > div[style*=\"--border\"] { border:0 !important; }",
  "#tabcontent_inventory #iteminfo0 > div > div[style*=\"--border\"], #tabcontent_inventory #iteminfo1 > div > div[style*=\"--border\"] { background:transparent !important; }",
  /* 原生市场区只保留查看链接。Steam 的出售按钮和行情文字位于链接的同级节点。 */
  "#tabcontent_inventory :is(#iteminfo0, #iteminfo1) div:has(> a[href*='/market/listings/']) > :not(a[href*='/market/listings/']):not([data-sih-profile-showcase]):not(:has([data-sih-profile-showcase])) { display:none !important; }",
  "#tabcontent_inventory :is(#iteminfo0, #iteminfo1) .item_market_actions:not(:has(a[href*='/market/listings/'])) { display:none !important; }",
  "#tabcontent_inventory :is(#iteminfo0, #iteminfo1) :is(#price_buttons, #sell_button, .quick_sell, .quick_sell_custom, .m-sell-box, .m-sell-btns), #tabcontent_inventory .inventory_page_right > :is(#price_buttons, #sell_button) { display:none !important; }",
  "#tabcontent_inventory :is(#iteminfo0, #iteminfo1) [data-sih-native-quick] { display:none !important; }",
  "#tabcontent_inventory #iteminfo0 > div > div[style*=\"--border\"] > div:first-child, #tabcontent_inventory #iteminfo1 > div > div[style*=\"--border\"] > div:first-child { padding:0 !important; }",

  /* 市场信息面板 */
  "#tabcontent_inventory #panel-market .m-refresh { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; font-size:12px; color:var(--muted); }",
  "#tabcontent_inventory #panel-market #m-price[aria-invalid=true] { border-color:#ef8078; }",
  "#tabcontent_inventory .action-more-menu button:disabled, #tabcontent_inventory #m-refresh:disabled { opacity:.5; cursor:not-allowed; }",
  "#tabcontent_inventory #panel-market .m-head { display:flex; align-items:center; gap:9px; margin-bottom:10px; }",
  "#tabcontent_inventory #panel-market .m-head img { width:42px; height:42px; object-fit:contain; background:#2b2f34; border:1px solid #3d4554; border-radius:2px; padding:2px; }",
  "#tabcontent_inventory #panel-market .m-head .m-title { font-size:13px; font-weight:600; color:#fff; line-height:1.3; flex:1; }",
  "#tabcontent_inventory #panel-market .m-head .m-sub { font-size:11px; color:var(--muted); font-weight:400; margin-top:2px; }",
  "#tabcontent_inventory #panel-market .m-status { font-size:10px; padding:2px 6px; border-radius:2px; white-space:nowrap; }",
  "#tabcontent_inventory #panel-market .m-status.free { background:#244b28; color:#9ee08a; }",
  "#tabcontent_inventory #panel-market .m-status.listed { background:#4a5c20; color:#c7e86c; }",
  "#tabcontent_inventory #panel-market .m-status.protected { background:#5a4622; color:#f0c36d; }",
  "#tabcontent_inventory #panel-market .m-status.untradable { background:#4a2a2a; color:#e6a3a3; }",
  "#tabcontent_inventory #panel-market .m-stats { display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; margin-bottom:10px; }",
  "#tabcontent_inventory #panel-market .m-stat { background:#111418; border:1px solid var(--line); padding:7px 9px; border-radius:2px; }",
  "#tabcontent_inventory #panel-market .m-stat .k { font-size:10px; color:var(--muted); margin-bottom:3px; }",
  "#tabcontent_inventory #panel-market .m-stat .v { font-size:15px; font-weight:600; color:#fff; }",
  "#tabcontent_inventory #panel-market .m-stat .v.min { color:#8fd66a; }",
  "#tabcontent_inventory #panel-market .m-stat .v.max { color:#66c0f4; }",
  "#tabcontent_inventory #panel-market .m-stat .v.avg { color:#f0c36d; }",
  "#tabcontent_inventory #panel-market .m-spark { background:#111418; border:1px solid var(--line); padding:8px 9px; margin-bottom:10px; border-radius:2px; }",
  "#tabcontent_inventory #panel-market .m-spark .t { display:flex; justify-content:space-between; font-size:10px; color:var(--muted); margin-bottom:4px; }",
  "#tabcontent_inventory #panel-market .m-spark svg { display:block; width:100%; height:46px; }",
  "#tabcontent_inventory #panel-market .m-orders-title { display:flex; justify-content:space-between; align-items:center; font-size:11px; color:#8f98a0; margin:9px 0 5px; }",
  "#tabcontent_inventory #panel-market .m-orders-grid { display:grid; grid-template-columns:1fr 1fr; gap:7px; }",
  "#tabcontent_inventory #panel-market .m-orders { background:#111418; border:1px solid var(--line); border-radius:2px; padding:6px 7px; }",
  "#tabcontent_inventory #panel-market .m-orders h4 { margin:0 0 5px; font-size:11px; font-weight:600; color:#589328; }",
  "#tabcontent_inventory #panel-market .m-orders.buy h4 { color:#66c0f4; }",
  "#tabcontent_inventory #panel-market .m-orders table { width:100%; border-collapse:collapse; font-size:10px; }",
  "#tabcontent_inventory #panel-market .m-orders td { padding:2px; color:#b8c4ce; }",
  "#tabcontent_inventory #panel-market .m-orders td:last-child { text-align:right; color:#8f98a0; }",
  "#tabcontent_inventory #panel-market .m-orders tr:hover td { color:#fff; background:#1c2229; }",
  "#tabcontent_inventory #panel-market .m-quick-label { font-size:11px; color:var(--muted); margin:11px 0 5px; display:flex; justify-content:space-between; }",
  "#tabcontent_inventory #panel-market .quick_sell { display:inline-flex; align-items:center; gap:4px; margin:0 4px 5px 0; padding:4px 8px; background:#2a475e; border:1px solid #3d6c8a; border-radius:2px; color:#fff; font-size:11px; cursor:pointer; }",
  "#tabcontent_inventory #panel-market .quick_sell:hover { background:#66c0f4; border-color:#66c0f4; color:#111; }",
  "#tabcontent_inventory #panel-market .quick_sell .sep { width:1px; height:10px; background:rgba(255,255,255,.35); }",
  "#tabcontent_inventory #panel-market .quick_sell.net { background:var(--green); border-color:#6f9620; }",
  "#tabcontent_inventory #panel-market .quick_sell.net:hover { background:var(--green-hover); color:#fff; }",
  "#tabcontent_inventory #panel-market .m-sell-box { margin-top:10px; background:#111418; border:1px solid var(--line); border-radius:2px; padding:10px; }",
  "#tabcontent_inventory #panel-market .m-sell-box h4 { margin:0 0 8px; font-size:12px; color:#fff; display:flex; justify-content:space-between; }",
  "#tabcontent_inventory #panel-market .m-sell-row { display:flex; align-items:center; gap:6px; margin-bottom:7px; }",
  "#tabcontent_inventory #panel-market .m-sell-row label { font-size:11px; color:var(--muted); width:62px; flex:none; }",
  "#tabcontent_inventory #panel-market .m-sell-row input { flex:1; height:28px; background:#1a1e23; border:1px solid #3d4554; border-radius:2px; color:#fff; padding:0 8px; font-size:12px; outline:none; }",
  "#tabcontent_inventory #panel-market .m-sell-row input:focus { border-color:var(--blue); }",
  "#tabcontent_inventory #panel-market .m-sell-row input { min-width:0; }",
  "#tabcontent_inventory #panel-market .m-sell-box:has(input[aria-invalid=true]) > .net-v { color:#eea084; }",
  "#tabcontent_inventory #panel-market .m-sell-row input[aria-invalid=true] { border-color:#ee886b; }",
  "#tabcontent_inventory #panel-market .m-sell-box > .net-v { display:block; color:#9ee08a; font-size:12px; text-align:right; }",
  "#tabcontent_inventory #panel-market .quick_sell:disabled { opacity:.45; cursor:not-allowed; }",
  "#tabcontent_inventory #panel-market .m-sell-row .net-v { font-size:12px; color:#9ee08a; font-weight:600; min-width:72px; text-align:right; }",
  "#tabcontent_inventory #panel-market .m-sell-btns { display:flex; gap:6px; margin-top:8px; }",
  "#tabcontent_inventory #panel-market .m-btn { flex:1; height:30px; border:1px solid #3d4554; border-radius:2px; background:#2a2f3a; color:#dbe4ec; font-size:12px; font-family:var(--font); cursor:pointer; }",
  "#tabcontent_inventory #panel-market .m-btn:hover { background:#3a424d; color:#fff; }",
  "#tabcontent_inventory #panel-market .m-btn.sell { background:var(--green); border-color:#6f9620; color:#fff; }",
  "#tabcontent_inventory #panel-market .m-btn.sell:hover { background:var(--green-hover); }",
  "#tabcontent_inventory #panel-market .m-btn.blue { background:#2a475e; border-color:#3d6c8a; color:#fff; }",
  "#tabcontent_inventory #panel-market .m-btn.blue:hover { background:#36627f; }",
  "#tabcontent_inventory #panel-market .m-btn:disabled { opacity:.4; cursor:not-allowed; }",
  /* SEE 式出售日志：位于 #sih-app-header 下方，平时隐藏、写日志时展示，200px 内滚动、自动跟随 */
  "#tabcontent_inventory #sih-logger { position:relative; background:#101317; border-bottom:1px solid var(--line); font-size:12px; color:#8f98a0; font-family:var(--font); }",
  "#tabcontent_inventory #sih-logger[hidden] { display:none !important; }",
  "#tabcontent_inventory .sih-log-head { display:flex; justify-content:space-between; align-items:center; padding:6px 12px; color:var(--muted); border-bottom:1px solid var(--line); }",
  "#tabcontent_inventory .sih-log-head button { background:transparent; border:0; color:var(--muted); font-size:11px; cursor:pointer; font-family:var(--font); }",
  "#tabcontent_inventory .sih-log-head button:hover { color:#fff; }",
  "#tabcontent_inventory .sih-log-list { max-height:200px; overflow-y:auto; padding:8px 12px; line-height:1.7; scrollbar-width:thin; scrollbar-color:#3d4450 #101317; }",
  "#tabcontent_inventory .sih-log-line { white-space:pre-wrap; word-break:break-all; }",
  "#tabcontent_inventory .sih-log-total { padding:0 12px 8px; color:#c7e86c; font-weight:700; white-space:pre-line; }",
  "#tabcontent_inventory .sih-log-total:empty { display:none; }",
  /* SEE 用卡片背景色标记上架结果：success / error / pending / 未检查价格 */
  "#tabcontent_inventory #inventories .item[data-see-state=success] { background:#407736 !important; }",
  "#tabcontent_inventory #inventories .item[data-see-state=error] { background:#8a4243 !important; }",
  "#tabcontent_inventory #inventories .item[data-see-state=pending] { background:#908f44 !important; }",
  "#tabcontent_inventory #inventories .item[data-see-state=notchecked] { background:#26566c !important; }",

  /* 弹框与提示 */
  "#tabcontent_inventory #sih-modal { display:none; position:fixed; inset:0; z-index:5000; background:rgba(0,0,0,.72); align-items:center; justify-content:center; }",
  "#tabcontent_inventory #sih-modal.open { display:flex; }",
  "#tabcontent_inventory #sih-modal .modal { width:640px; max-width:94vw; background:#1c1f21; border:1px solid var(--line-2); box-shadow:0 18px 50px rgba(0,0,0,.7); border-radius:3px; overflow:hidden; font-family:var(--font); }",
  "#tabcontent_inventory #sih-modal .modal-head { display:flex; justify-content:space-between; align-items:center; padding:14px 18px; background:var(--panel-2); border-bottom:1px solid var(--line); }",
  "#tabcontent_inventory #sih-modal .modal-head b { font-size:15px; color:#fff; }",
  "#tabcontent_inventory #sih-modal .modal-head button { background:transparent; border:0; color:var(--muted); font-size:18px; cursor:pointer; }",
  "#tabcontent_inventory #sih-modal .modal-body { padding:16px 18px; max-height:64vh; overflow:auto; }",
  "#tabcontent_inventory #sih-modal .modal-body table { width:100%; border-collapse:collapse; font-size:12px; }",
  "#tabcontent_inventory #sih-modal .modal-body th { text-align:left; color:var(--muted); font-weight:400; border-bottom:1px solid var(--line); padding:7px 6px; }",
  "#tabcontent_inventory #sih-modal .modal-body td { padding:7px 6px; border-bottom:1px solid #262b30; color:#dbe4ec; }",
  "#tabcontent_inventory #sih-modal .modal-body input.price-input { width:78px; height:26px; background:#111418; border:1px solid #3d4554; color:#fff; padding:0 6px 0 18px; border-radius:2px; text-align:right; font-size:12px; }",
  "#tabcontent_inventory #sih-modal .modal-body input.price-input:focus { outline:none; border-color:var(--blue); }",
  "#tabcontent_inventory #sih-modal .modal-body input.price-input::-webkit-outer-spin-button, #tabcontent_inventory #sih-modal .modal-body input.price-input::-webkit-inner-spin-button { -webkit-appearance:none; margin:0; }",
  "#tabcontent_inventory #sih-modal .modal-body input.qty-input { width:48px; height:26px; background:#111418; border:1px solid #3d4554; color:#fff; padding:0 6px; border-radius:2px; text-align:center; }",
  "#tabcontent_inventory #sih-modal .modal-body td.price-cell { min-width:250px; white-space:nowrap; }",
  "#tabcontent_inventory #sih-modal .price-dual { display:flex; align-items:center; gap:12px; }",
  "#tabcontent_inventory #sih-modal .price-field { display:inline-flex; align-items:center; gap:6px; color:var(--muted); font-size:12px; white-space:nowrap; cursor:default; }",
  "#tabcontent_inventory #sih-modal .price-field .pf-box { position:relative; display:inline-flex; align-items:center; }",
  "#tabcontent_inventory #sih-modal .price-field .cur { position:absolute; left:7px; top:50%; transform:translateY(-50%); font-size:12px; color:#fff; pointer-events:none; }",
  "#tabcontent_inventory #sih-modal .modal-foot { padding:12px 18px; background:var(--panel-2); border-top:1px solid var(--line); display:flex; justify-content:space-between; align-items:center; }",
  "#tabcontent_inventory #sih-modal .modal-foot .total { font-size:12px; color:var(--muted); }",
  "#tabcontent_inventory #sih-modal .modal-foot .total b { color:#fff; font-size:14px; }",
  "#tabcontent_inventory #sih-modal .modal-foot .btns { display:flex; gap:8px; }",
  "#tabcontent_inventory #sih-modal .confirm-list { margin:0; padding:0; list-style:none; }",
  "#tabcontent_inventory #sih-modal .confirm-list li { padding:8px 0; border-bottom:1px solid #262b30; font-size:12px; color:#dbe4ec; }",
  "#tabcontent_inventory #sih-modal .confirm-list li b { color:var(--blue); }",
  "#tabcontent_inventory #sih-modal .res-state { color:var(--blue); margin-left:6px; }",
  /* 手动出售：弹框内嵌原生 /market/multisell 页面 */
  "#tabcontent_inventory #sih-modal.manual .modal { width:1060px; }",
  "#tabcontent_inventory #sih-modal.manual .modal-body { padding:0; max-height:none; overflow:hidden; }",
  "#tabcontent_inventory #sih-modal .sih-multisell-frame { display:block; width:100%; height:650px; max-height:76vh; border:0; background:#1b2838; }",
  /* 定价与出售设置 */
  "#tabcontent_inventory #sih-modal .sih-wallet-rule { color:#9bd6f9; font-size:12px; line-height:1.6; padding:8px 10px; background:#142534; }",
  "#tabcontent_inventory #sih-modal .sih-set-row input[data-price]:invalid { border-color:#ef8078; }",
  "#tabcontent_inventory #sih-modal.settings .modal { width:560px; }",
  "#tabcontent_inventory #sih-modal .sih-set-row { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 0; border-bottom:1px solid #262b30; font-size:12px; color:#dbe4ec; }",
  "#tabcontent_inventory #sih-modal .sih-set-row:last-child { border-bottom:0; }",
  "#tabcontent_inventory #sih-modal .sih-set-row label { color:var(--muted); flex:1; }",
  "#tabcontent_inventory #sih-modal .sih-set-row select, #tabcontent_inventory #sih-modal .sih-set-row input[type=\"number\"] { height:28px; background:#111418; border:1px solid #3d4554; border-radius:2px; color:#fff; padding:0 8px; font-family:var(--font); font-size:12px; outline:none; }",
  "#tabcontent_inventory #sih-modal .sih-set-row select { width:240px; }",
  "#tabcontent_inventory #sih-modal .sih-set-row input[type=\"number\"] { width:86px; text-align:right; }",
  "#tabcontent_inventory #sih-modal .sih-set-row select:focus, #tabcontent_inventory #sih-modal .sih-set-row input[type=\"number\"]:focus { border-color:var(--blue); }",
  "#tabcontent_inventory #sih-modal .sih-set-row input[type=\"checkbox\"] { width:16px; height:16px; accent-color:var(--blue); margin:0; }",
  "#tabcontent_inventory #sih-modal .sih-set-range { display:flex; gap:6px; }",
  "#tabcontent_inventory #sih-modal .sih-set-sep { height:1px; background:var(--line); margin:8px 0; }",
  "#tabcontent_inventory #sih-modal .abtn { height:30px; padding:0 14px; border:1px solid #3d4554; border-radius:2px; background:#2a2f3a; color:#dbe4ec; font-size:12px; font-family:var(--font); cursor:pointer; }",
  "#tabcontent_inventory #sih-modal .abtn:hover { background:#3a424d; color:#fff; }",
  "#tabcontent_inventory #sih-modal .abtn.primary { background:var(--green); border-color:#6f9620; color:#fff; }",
  "#tabcontent_inventory #sih-modal .abtn.primary:hover { background:var(--green-hover); }",
  "#tabcontent_inventory #sih-toast { position:fixed; right:24px; bottom:24px; z-index:5100; background:#23303a; border:1px solid var(--blue); color:#fff; padding:10px 16px; border-radius:3px; box-shadow:0 8px 24px rgba(0,0,0,.5); font-size:12px; font-family:var(--font); display:none; max-width:380px; }",
  "#tabcontent_inventory #sih-toast.show { display:block; }",
  "#sih-trade-notice { position:fixed; inset:0; margin:auto; box-sizing:border-box; width:min(604px,94vw); max-height:90vh; overflow:auto; padding:22px 25px 26px; border:0; background:linear-gradient(120deg,#323740,#25282e 55%); color:#acb9c9; box-shadow:0 12px 40px #0009; font:16px/1.55 Arial,'Microsoft YaHei',sans-serif; }",
  "#sih-trade-notice::backdrop { background:rgba(0,0,0,.76); }",
  "#sih-trade-notice h2 { margin:0 28px 34px 0; color:#fff; font-size:22px; font-weight:600; }",
  "#sih-trade-notice p { white-space:pre-line; overflow-wrap:anywhere; margin:10px 0; }",
  "#sih-trade-notice .notice-highlight { color:#69afff; font-size:20px; }",
  "#sih-trade-notice footer { display:flex; justify-content:flex-end; gap:10px; margin-top:26px; }",
  "#sih-trade-notice button { border:0; border-radius:2px; padding:6px 15px; color:#edf3fd; background:#343943; font:14px Arial,'Microsoft YaHei',sans-serif; cursor:pointer; box-shadow:0 2px 4px #0004; }",
  "#sih-trade-notice .notice-action { background:#286b9e; }",
  "#sih-trade-notice button:hover { background:#526477; color:white; }",
  "#sih-trade-notice button.notice-x { position:absolute; right:4px; top:2px; padding:4px 7px; background:transparent; color:#aaa; font-size:24px; box-shadow:none; }"
].join("\n");

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  var style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS_TEXT;
  (document.head || document.documentElement).appendChild(style);
}

/* 应用入口：挂载、数据加载、应用切换、进度条与全局事件 */
function mountProgress() {
  var root = document.getElementById("tabcontent_inventory");
  if (!root || document.getElementById("sih-progress")) return;
  var box = document.createElement("div");
  box.id = "sih-progress";
  box.innerHTML = '<div class="sih-progress-fill" id="sih-progress-fill"></div>';
  root.insertBefore(box, root.firstChild);
}

function progressShow(ratio) {
  var box = document.getElementById("sih-progress");
  var fill = document.getElementById("sih-progress-fill");
  if (!box || !fill) return;
  var r = Number(ratio);
  if (!isFinite(r)) r = 0;
  r = Math.max(0, Math.min(1, r));
  box.style.display = "block";
  fill.style.width = Math.round(r * 100) + "%";
}

function progressHide() {
  var box = document.getElementById("sih-progress");
  var fill = document.getElementById("sih-progress-fill");
  if (box) box.style.display = "none";
  if (fill) fill.style.width = "0%";
}

function readyToMount() {
  return !!(document.getElementById("tabcontent_inventory") &&
    document.querySelector("#active_inventory_page .inventory_page_left") &&
    document.querySelector("#active_inventory_page .inventory_page_right") &&
    document.querySelector(".filter_ctn"));
}

function resolveCurrentAppId() {
  try {
    var info = readTabInfo(getActiveAppTab());
    if (info && info.appid) return String(info.appid);
  } catch (e) { /* ignore */ }
  try {
    if (/^#\d+$/.test(location.hash)) return location.hash.slice(1);
  } catch (e2) { /* ignore */ }
  try {
    var data = typeof window !== "undefined" ? window.g_rgAppContextData : null;
    if (data) {
      var keys = Object.keys(data);
      for (var i = 0; i < keys.length; i++) {
        var d = data[keys[i]];
        if (d && d.asset_count) return String(keys[i]);
      }
      if (keys.length) return String(keys[0]);
    }
  } catch (e3) { /* ignore */ }
  return "";
}

function contextIdsFor(appid) {
  try {
    var data = typeof window !== "undefined" ? window.g_rgAppContextData : null;
    var appData = data && data[String(appid)];
    var map = appData && appData.rgContexts;
    if (map) {
      /* 与原生 CUser.LoadContexts 一致：hide_context 的上下文依次前插，其余保持枚举顺序 */
      var ids = [];
      Object.keys(map).forEach(function (k) {
        var ctx = map[k];
        if (!ctx) return;
        if (ctx.hide_context) ids.unshift(k);
        else ids.push(k);
      });
      if (ids.length) return ids;
    }
  } catch (e) { /* ignore */ }
  return ["2"];
}

function resetForApp() {
  state.items = [];
  state.itemById = new Map();
  state.inventoryDone = false;
  state.invLoaded = 0;
  state.invExpected = 0;
  state.totalCount = 0;
  state.pageLoading = false;
  state.query = "";
  state.tagFilters = {};
  state.activeCat = "";
  state.advanced = false;
  state.grouped = false;
  state.grouping = false;
  state.page = 1;
  state.maxPage = 1;
  state.activeId = null;
  state.selected.clear();
  state.lastSelIndex = -1;
  state.locks.assets.clear();
  state.modal.items = [];
  state.modal.kind = "";
  state.modal.running = false;
  if (typeof clearPendingLocks === "function") clearPendingLocks();
  submittedKeys.clear();
  pageUnits = [];
  app.inv = null;
  app.filterDefs = null;
  app.filterDefsJob = null;
  app.filterDefsLoading = false;
  app.filterDefsSeq = 0;
  app.filterDefsComplete = false;
  app.batchReady = false;
  app.progress.show = false;
  progressHide();
  var modal = document.getElementById("sih-modal");
  if (modal) modal.classList.remove("open");
  setGroupMenuLabel();
  if (typeof applyAdvancedUI === "function") applyAdvancedUI();
  syncFilterUI();
  renderAll();
}

/* ---------- 库存分页加载：非聚合按需加载，聚合/筛选/批量操作加载当前应用全量 ---------- */

function hasActiveFilter() {
  if (state.query) return true;
  var tf = state.tagFilters || {};
  for (var k in tf) {
    if (Object.prototype.hasOwnProperty.call(tf, k) && tf[k] && tf[k].length) return true;
  }
  return false;
}

function contextExpectedCount(appid, contextid) {
  try {
    var data = typeof window !== "undefined" ? window.g_rgAppContextData : null;
    var appData = data && data[String(appid)];
    var ctx = appData && appData.rgContexts && appData.rgContexts[String(contextid)];
    if (ctx && typeof ctx.asset_count === "number") return ctx.asset_count;
    if (appData && typeof appData.asset_count === "number" && appData.rgContexts && Object.keys(appData.rgContexts).length === 1) {
      return appData.asset_count;
    }
  } catch (e) { /* ignore */ }
  return 0;
}

function createInvSession(appid, ctxIds, steamid, lang, ctrl, seq) {
  var order = [];
  var ctx = {};
  (ctxIds || []).forEach(function (raw) {
    var cid = String(raw);
    if (ctx[cid]) return;
    order.push(cid);
    ctx[cid] = {
      contextid: cid,
      assets: [],
      descriptions: {},
      nextAssetid: "",
      more: true,
      done: false,
      failed: false,
      total: 0,
      expected: contextExpectedCount(appid, cid)
    };
  });
  return {
    appid: String(appid),
    steamid: steamid,
    lang: lang,
    ctrl: ctrl,
    seq: seq,
    order: order,
    ctx: ctx,
    busy: null,
    failed: false,
    anyOk: false,
    toastShown: false
  };
}

function invSessionDone(session) {
  if (!session) return true;
  for (var i = 0; i < session.order.length; i++) {
    if (!session.ctx[session.order[i]].done) return false;
  }
  return true;
}

function invSessionLoaded(session) {
  var n = 0;
  if (session) {
    session.order.forEach(function (id) { n += session.ctx[id].assets.length; });
  }
  return n;
}

function invSessionExpected(session) {
  var sum = 0;
  if (session) {
    session.order.forEach(function (id) {
      var c = session.ctx[id];
      sum += c.expected || c.total || c.assets.length || 0;
    });
  }
  return sum;
}

/* 根据当前已加载的库存重建渲染条目；分页总数只以预计库存数为准，加载过程中不再叠加重复计数 */
function rebuildItems() {
  var session = app.inv;
  var ctxList = [];
  if (session) {
    session.order.forEach(function (id) {
      var c = session.ctx[id];
      ctxList.push({ appid: session.appid, contextid: id, assets: c.assets, descriptions: c.descriptions });
    });
  }
  var items = buildItemEntries(ctxList);
  if (session && supportsInplaceListing(session.appid) && items.some(function (it) { return it.status === STATUS.LISTED; })) {
    if (!session.listingState) loadListingPrices(session);
    if (session.listings) attachListings(items, session.listings);
  }
  state.items = items;
  state.itemById = new Map();
  items.forEach(function (it) { state.itemById.set(it.id, it); });
  state.inventoryDone = !session || invSessionDone(session);
  state.invLoaded = invSessionLoaded(session);
  state.invExpected = invSessionExpected(session);
  state.totalCount = state.inventoryDone ? items.length : Math.max(items.length, state.invExpected);

  state.selected.forEach(function (id) {
    if (!state.itemById.has(id)) state.selected.delete(id);
  });
  if (state.activeId && !state.itemById.has(state.activeId)) state.activeId = null;
}

function updateLoadProgress() {
  var p = app.progress;
  if (!p.show) return;
  var invR = p.invExpected > 0 ? Math.min(1, p.invLoaded / p.invExpected) : (state.inventoryDone ? 1 : 0);
  progressShow(state.inventoryDone ? 1 : invR);
}

function progressStart() {
  app.progress.show = true;
  var token = ++app.progress.token;
  app.progress.invLoaded = state.invLoaded;
  app.progress.invExpected = state.invExpected;
  updateLoadProgress();
  return token;
}

function progressStop(token) {
  if (token && app.progress.token !== token) return;
  app.progress.show = false;
  progressHide();
}

function fetchNextInventoryChunk(targetCount) {
  var session = app.inv;
  if (!session || session.seq !== app.loadSeq) return Promise.resolve(false);
  if (session.busy) return session.busy;
  var cid = "";
  for (var i = 0; i < session.order.length; i++) {
    var c0 = session.ctx[session.order[i]];
    if (!c0.done) { cid = session.order[i]; break; }
  }
  if (!cid) return Promise.resolve(false);
  var ctx = session.ctx[cid];
  var count = CONFIG.lazyBatchCount;
  if (targetCount === Infinity) {
    count = CONFIG.inventoryCount;
  } else if (targetCount > 0) {
    count = clamp(targetCount - state.invLoaded, CONFIG.lazyBatchCount, CONFIG.inventoryCount);
  }
  var signal = session.ctrl ? session.ctrl.signal : null;
  var job = fetchInventoryPage(session.steamid, session.appid, cid, session.lang, signal, {
    count: count,
    startAssetid: ctx.nextAssetid
  }).then(function (res) {
    if (app.inv !== session || session.seq !== app.loadSeq) return false;
    session.anyOk = true;
    var list = res.assets || [];
    list.forEach(function (a) { ctx.assets.push(a); });
    var descs = res.descriptions || {};
    Object.keys(descs).forEach(function (k) { ctx.descriptions[k] = descs[k]; });
    if (res.total) ctx.total = res.total;
    if (res.more && res.lastAssetid && list.length) {
      ctx.more = true;
      ctx.nextAssetid = res.lastAssetid;
    } else {
      ctx.more = false;
      ctx.done = true;
    }
    rebuildItems();
    app.progress.invLoaded = state.invLoaded;
    app.progress.invExpected = state.invExpected;
    updateLoadProgress();
    renderAll();
    return true;
  }, function (err) {
    if (app.inv !== session || session.seq !== app.loadSeq) return false;
    if (isAbortError(err) || (signal && signal.aborted)) return false;
    ctx.failed = true;
    session.failed = true;
    if (!session.toastShown) {
      session.toastShown = true;
      toast(TEXT.toastInventoryFailed);
    }
    return false;
  }).then(function (ok) {
    if (session.busy === job) session.busy = null;
    return ok;
  });
  session.busy = job;
  return job;
}

/* 加载库存直到累计数量达到 targetCount；Infinity 表示当前应用全部上下文 */
function ensureInventoryLoaded(targetCount) {
  var session = app.inv;
  if (!session) return Promise.resolve(false);
  var seq = session.seq;
  session.failed = false;
  function step() {
    if (app.inv !== session || session.seq !== app.loadSeq || seq !== app.loadSeq) return Promise.resolve();
    if (invSessionDone(session)) return Promise.resolve();
    if (targetCount !== Infinity && state.invLoaded >= targetCount) return Promise.resolve();
    if (session.failed) return Promise.resolve();
    return fetchNextInventoryChunk(targetCount).then(function (progressed) {
      if (!progressed) return;
      return step();
    });
  }
  return step();
}

/* 加载当前应用全部库存：聚合展示、筛选搜索、批量操作等需要完整数据时调用 */
function ensureFullData() {
  var session = app.inv;
  if (!session) return Promise.resolve();
  var seq = session.seq;
  if (invSessionDone(session)) return Promise.resolve();
  var token = progressStart();
  return ensureInventoryLoaded(Infinity).then(function () {
    if (seq !== app.loadSeq) return;
    progressStop(token);
    rebuildItems();
    renderAll();
  }, function () {
    if (seq === app.loadSeq) progressStop(token);
  });
}

/* 筛选激活时确保搜索范围是当前应用全量物品 */
function ensureFilterData() {
  if (!hasActiveFilter()) return Promise.resolve();
  if (state.inventoryDone) return Promise.resolve();
  if (!app.inv) return Promise.resolve();
  var seq = app.loadSeq;
  return ensureFullData().then(function () {
    if (seq === app.loadSeq) renderAll();
  });
}

function runWithFullData(fn) {
  if (state.inventoryDone || !app.inv) {
    fn();
    return;
  }
  var seq = app.loadSeq;
  ensureFullData().then(function () {
    if (seq !== app.loadSeq || !state.inventoryDone) return;
    fn();
  });
}

/* 翻页到尚未加载的页时按需续拉库存分页 */
function ensurePageReady(page) {
  if (!app.inv) return Promise.resolve();
  if (state.grouped || hasActiveFilter() || state.inventoryDone) return Promise.resolve();
  var needItems = page * state.perPage;
  if (state.items.length >= needItems) return Promise.resolve();
  var target = Math.min(needItems, state.totalCount || needItems);
  var job = ensureInventoryLoaded(Math.max(target, CONFIG.lazyBatchCount));
  var seq = app.loadSeq;
  state.pageLoading = true;
  var token = progressStart();
  return Promise.resolve(job).then(function () {
    if (seq !== app.loadSeq) return;
    state.pageLoading = false;
    progressStop(token);
    renderAll();
  }, function () {
    if (seq !== app.loadSeq) return;
    state.pageLoading = false;
    progressStop(token);
  });
}

function loadData(opts) {
  if (!ownInventory()) return Promise.resolve();
  opts = opts || {};
  var appid = resolveCurrentAppId();
  if (!appid) return Promise.resolve();
  var appKey = String(appid);
  /* 同一应用加载中时复用进行中的任务：ensureUI 会被 DOM 变更反复触发，若重复 loadData 会中止当前请求并重来 */
  if (app.loadingApp === appKey && app.loadingPromise) return app.loadingPromise;
  clearMarketErrors();
  if (!opts.keepLocks) {
    state.locks.assets.clear();
    if (typeof clearPendingLocks === "function") clearPendingLocks();
    submittedKeys.clear();
  }
  if (app.loadCtrl) {
    try { app.loadCtrl.abort(); } catch (e) { /* ignore */ }
  }
  var ctrl = new AbortController();
  app.loadCtrl = ctrl;
  var seq = ++app.loadSeq;
  var prevInvLoaded = state.invLoaded || 0;
  var full = !!opts.full || !!state.grouped;
  var targetInv = full ? Infinity : Math.max(CONFIG.lazyBatchCount, opts.keepLocks ? prevInvLoaded : 0);
  state.loading = true;
  app.batchReady = false;
  state.pageLoading = false;
  state.appid = appKey;
  app.loadingApp = appKey;
  state.selected.clear();
  if (!opts.keepLocks) state.page = 1;

  var ctxIds = contextIdsFor(appid);
  var session = createInvSession(appid, ctxIds, getSteamId(), currentLang(), ctrl, seq);
  app.inv = session;
  state.inventoryDone = false;
  state.invLoaded = 0;
  state.invExpected = invSessionExpected(session);
  state.totalCount = state.invExpected;
  renderAll();

  app.progress.token++;
  app.progress.show = false;
  app.progress.invLoaded = 0;
  app.progress.invExpected = state.invExpected;
  var showBar = full || targetInv > CONFIG.lazyBatchCount;
  var barToken = 0;
  if (showBar) barToken = progressStart();
  else progressHide();

  var job = ensureInventoryLoaded(targetInv).then(function () {
    if (seq !== app.loadSeq) return;
    if (app.loadingApp === appKey) app.loadingApp = "";
    app.loadingPromise = null;
    state.loading = false;
    if (showBar) progressStop(barToken);
    if (!session.anyOk && !state.inventoryDone) {
      state.items = [];
      state.itemById = new Map();
      state.totalCount = 0;
      pageUnits = [];
      renderAll();
      return;
    }
    if (session.anyOk) app.loadedApp = appKey;
    app.batchReady = true;
    rebuildItems();
    renderAll();
  }, function (err) {
    if (seq !== app.loadSeq) return;
    if (app.loadingApp === appKey) app.loadingApp = "";
    app.loadingPromise = null;
    state.loading = false;
    if (showBar) progressStop(barToken);
    if (isAbortError(err)) return;
    if (!session.toastShown) {
      session.toastShown = true;
      toast(TEXT.toastInventoryFailed);
    }
  });
  app.loadingPromise = job;
  return job;
}

function scheduleEnsure() {
  if (app.ensureTimer) return;
  app.ensureTimer = setTimeout(function () {
    app.ensureTimer = null;
    if (!readyToMount()) return;
    ensureUI();
  }, 60);
}

function observeMounts() {
  if (typeof MutationObserver === "undefined") return;
  if (!app.observed) app.observed = new Set();
  if (!app.observer) {
    app.observer = new MutationObserver(function () { scheduleEnsure(); });
  }
  var targets = [
    document.getElementById("tabcontent_inventory"),
    document.getElementById("active_inventory_page"),
    document.getElementById("inventories"),
    document.querySelector(".inventory_page_left"),
    document.querySelector(".inventory_page_right")
  ].filter(Boolean);
  targets.forEach(function (t) {
    if (app.observed.has(t)) return;
    app.observed.add(t);
    try { app.observer.observe(t, { childList: true }); } catch (e) { /* ignore */ }
  });
  var pc = document.getElementById("inventory_pagecontrols");
  if (pc && app.pageObserverTarget !== pc) {
    if (app.pageObserver) app.pageObserver.disconnect();
    app.pageObserver = new MutationObserver(function () {
      if (!document.getElementById("pagecontrol_input")) {
        mountPagecontrols();
        renderPager();
      }
    });
    try { app.pageObserver.observe(pc, { childList: true }); } catch (e2) { /* ignore */ }
    app.pageObserverTarget = pc;
  }
}

function bindDocEvents() {
  if (app.bound) return;
  app.bound = true;
  document.addEventListener("click", function (e) {
    var header = document.getElementById("sih-app-header");
    if (header && !header.contains(e.target)) closeAppList();
    var actionBtns = document.querySelector(".action-btns");
    if (actionBtns && !actionBtns.contains(e.target)) {
      var menu = document.getElementById("action-more-menu");
      if (menu) menu.classList.remove("open");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (document.querySelector("#sih-trade-notice[open]")) return;
    var menu = document.querySelector("#action-more-menu.open");
    if (menu) {
      menu.classList.remove("open");
      document.getElementById("act-more").focus();
      return;
    }
    closeAppList();
    if (!state.modal.running) closeModal();
  });
  window.addEventListener("hashchange", function () {
    setTimeout(function () {
      if (readyToMount()) ensureUI();
    }, 350);
  });
}

function bindZoneEvents() {
  var zone = document.getElementById("sih-filter-zone");
  if (!zone || zone.dataset.sihBound) return;
  zone.dataset.sihBound = "1";
  zone.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || t.id !== "filter_control") return;
    state.query = String(t.value || "").trim();
    state.page = 1;
    state.selected.clear();
    var clearBtn = document.getElementById("filter_clear_btn");
    if (clearBtn) clearBtn.style.display = state.query ? "block" : "none";
    renderAll();
    ensureFilterData();
  });
  zone.addEventListener("click", function (e) {
    var t = e.target;
    var clear = t && t.closest ? t.closest("#filter_clear_btn") : null;
    if (!clear) return;
    state.query = "";
    var input = document.getElementById("filter_control");
    if (input) input.value = "";
    state.page = 1;
    state.selected.clear();
    syncFilterUI();
    renderAll();
  });
}

function ensureUI() {
  if (!ownInventory()) return false;
  var content = document.getElementById("tabcontent_inventory");
  if (!content) return false;
  initWallet();
  injectStyles();
  var appid = resolveCurrentAppId();
  var prevApp = state.appid;
  var switched = !!(appid && prevApp && String(appid) !== String(prevApp));

  initAppHeader();
  mountProgress();
  mountFilterZone();
  mountGrid();
  mountRightPanel();
  mountPagecontrols();
  mountOverlays();
  bindDocEvents();
  bindZoneEvents();
  if (typeof app.marketListener !== "function") {
    app.marketListener = function (key) {
      if (typeof refreshTilesForKey === "function") refreshTilesForKey(key);
      if (state.tab !== "market") return;
      var it = getItem(state.activeId);
      if (it && marketKeyOf(it) === key) renderMarket();
    };
  }
  observeMounts();
  updateHeaderActiveApp();

  if (switched) {
    syncAppHash(appid);
    resetForApp();
    state.appid = String(appid);
    app.loadedApp = "";
    loadData({ keepLocks: false });
    return true;
  }
  if (appid && app.loadedApp !== String(appid) && app.loadingApp !== String(appid)) {
    state.appid = String(appid);
    loadData({ keepLocks: false });
  }
  return true;
}

function init() {
  var tries = 0;
  function attempt() {
    if (!readyToMount() || !ownInventory()) return false;
    try {
      ensureUI();
    } catch (e) { /* ignore */ }
    return true;
  }
  if (attempt()) return;
  var timer = setInterval(function () {
    tries++;
    if (attempt() || tries > 80) clearInterval(timer);
  }, 150);
}

init();
})();
