// ==UserScript==
// @name         Steam 免费入库助手
// @namespace    steam-free-library.local
// @storageName  70b71b8a-51f1-44f1-a602-acf588c311cc
// @version      3.0.0
// @icon         data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20128%20128'%3E%3Cdefs%3E%3ClinearGradient%20id='a'%20x2='128'%20y2='128'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20stop-color='%232b4255'/%3E%3Cstop%20offset='1'%20stop-color='%23111d29'/%3E%3C/linearGradient%3E%3ClinearGradient%20id='b'%20x1='24'%20y1='34'%20x2='96'%20y2='100'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20stop-color='%23315873'/%3E%3Cstop%20offset='1'%20stop-color='%231b2c3d'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20stroke-width='2'%3E%3Crect%20x='1'%20y='1'%20width='126'%20height='126'%20rx='27'%20fill='url(%23a)'%20stroke='%23526779'/%3E%3Crect%20x='31'%20y='21'%20width='68'%20height='69'%20rx='10'%20fill='%232b4255'%20stroke='%23698398'/%3E%3C/g%3E%3Crect%20x='23'%20y='32'%20width='75'%20height='68'%20rx='11'%20fill='url(%23b)'%20stroke='%2366c0f4'%20stroke-width='2.5'/%3E%3Cpath%20d='M45%2053h29c6%200%2010%206%2011%2013l2%2010c1%206-5%2010-9%206l-8-7H49l-8%207c-5%204-11%200-9-6l2-10c1-7%205-13%2011-13Z'%20fill='%23e4edf4'/%3E%3Cpath%20d='M45%2061v12m-6-6h12'%20fill='none'%20stroke='%231b2838'%20stroke-width='3.5'%20stroke-linecap='round'/%3E%3Cg%20fill='%231b2838'%3E%3Ccircle%20cx='72'%20cy='63'%20r='2.7'/%3E%3Ccircle%20cx='79'%20cy='70'%20r='2.7'/%3E%3Ccircle%20cx='96'%20cy='96'%20r='23'/%3E%3C/g%3E%3Ccircle%20cx='96'%20cy='96'%20r='20'%20fill='%238bc53f'/%3E%3Cpath%20d='M96%2086v20m-10-10h20'%20fill='none'%20stroke='%2314202d'%20stroke-width='5'%20stroke-linecap='round'/%3E%3C/svg%3E
// @description  无需配套后台脚本；在当前 Steam 标签页完成清单同步、分类、核验、记录导入与分批领取。关闭面板后继续，关闭执行标签页后中断。
// @match        https://store.steampowered.com/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.setValues
// @grant        GM.registerMenuCommand
// @grant        GM.addValueChangeListener
// @grant        GM.xmlHttpRequest
// @grant        GM.listValues
// @grant        GM.deleteValue
// @connect      api.steampowered.com
// @connect      steamcommunity.com
// @connect      steamdb.info
// @run-at       document-idle
// @sandbox      DOM
// @noframes
// @license MIT
// ==/UserScript==
'use strict';
"use strict";
(() => {
  // src/core/relevance.ts
  function isRelatedPackage(p, owned) {
    return p.parents.length > 0 ? p.parents.every((id) => owned.has(id)) : p.relatedParents.some((id) => owned.has(id));
  }

  // src/core/free-library.ts
  var sourcePreferenceKey = (id) => `sfl:source:v1:${id}`;
  var KINDS = { all: "全部", game: "游戏", software: "软件", dlc: "DLC", soundtrack: "音轨", video: "视频", tool: "工具", demo: "Demo", other: "其他", unknown: "未知" };
  var catalogKey = (id, cc, source = "steamdb") => `sfl:fp:catalog:v3:${id}:${cc}${source === "guide" ? ":guide" : ""}`;
  var ledgerKey = (id, cc) => `sfl:fp:ledger:v3:${id}:${cc}`;
  var DETAIL_KEY = "sfl:fp:details:v3";
  var partKey = (revision, i) => `sfl:fp:part:v3:${revision}:${i}`;
  function freshLedger(id, cc) {
    return { schema: 1, accountId: id, country: cc, receipts: {}, run: "idle", cooldownUntil: 0, message: "正在初始化 Free Packages…" };
  }
  async function loadCatalog(store, id, cc, source = "steamdb") {
    const raw = await store.getValue(catalogKey(id, cc, source), null);
    if (!raw)
      return null;
    const { schema, accountId, country, revision, parts: partCount, count, syncedAt } = raw;
    const head = { schema, accountId, country, revision, parts: partCount, count, syncedAt };
    if (head.schema !== 3 || head.accountId !== id || head.country !== cc || !Number.isInteger(head.parts) || head.parts < 0 || head.parts > 100)
      throw Error("来源缓存格式异常，未覆盖旧数据。");
    const parts = await Promise.all(Array.from({ length: head.parts }, (_, i) => store.getValue(partKey(head.revision, i), null)));
    if (parts.some((p) => !Array.isArray(p)))
      throw Error("来源缓存分片不完整，未开始领取。");
    const records = parts.flat();
    if (records.length !== head.count)
      throw Error("来源缓存数量不一致，未开始领取。");
    return { head, records, needsCleanup: "newApps" in raw };
  }
  async function publishCatalog(store, id, snapshot, previous, signal, onProgress) {
    if (previous?.records.length && !snapshot.records.length && !snapshot.excludedDemos)
      throw Error("SteamDB 本次返回空目录，未删除旧清单；请重新同步确认。");
    const revision = crypto.randomUUID(), parts = Math.ceil(snapshot.records.length / 2e3);
    onProgress?.(0, parts);
    for (let i = 0; i < parts; i++) {
      signal.throwIfAborted();
      await store.setValue(partKey(revision, i), snapshot.records.slice(i * 2e3, (i + 1) * 2e3));
      onProgress?.(i + 1, parts);
    }
    signal.throwIfAborted();
    const head = { schema: 3, accountId: id, country: snapshot.country, revision, parts, count: snapshot.records.length, syncedAt: snapshot.fetchedAt };
    await store.setValue(catalogKey(id, snapshot.country, snapshot.source === "steam-guide" ? "guide" : "steamdb"), head);
    return head;
  }
  async function loadLedger(store, id, cc) {
    const saved = await store.getValue(ledgerKey(id, cc), null);
    if (saved?.schema === 1 && saved.accountId === id && saved.country === cc) {
      if (saved.run === "running") {
        saved.run = "paused";
        saved.message = "上次任务已中断，请先核验；不会自动领取。";
      }
      return saved;
    }
    const result = freshLedger(id, cc);
    const legacy = await store.getValue("sfl:library:v2", null);
    for (const item of legacy?.accounts?.[id]?.items ?? [])
      if (["verified", "owned", "pending", "unknown", "retry", "invalid", "base-required"].includes(item.status)) {
        result.receipts[item.subId] = { status: item.status, attempts: item.attempts || 0, message: item.message || "", at: item.updatedAt || Date.now() };
      }
    result.cooldownUntil = legacy?.accounts?.[id]?.cooldownUntil || 0;
    return result;
  }
  var FreeLibrary = class {
    records = [];
    head = null;
    details = {};
    apps = /* @__PURE__ */ new Map();
    packages = /* @__PURE__ */ new Map();
    ownedApps = /* @__PURE__ */ new Set();
    ownedPackages = /* @__PURE__ */ new Set();
    ownershipKnown = false;
    ledger;
    mode;
    constructor(ledger, mode = "guide") {
      this.ledger = ledger;
      this.mode = mode;
    }
    setCatalog(records, head) {
      this.records = records.filter((p) => p.type === 0 || p.type === 1);
      this.head = head;
      this.apps.clear();
      this.packages.clear();
      for (const p of this.records) {
        this.packages.set(p.subId, p);
        for (const a of p.appIds) {
          let list = this.apps.get(a);
          if (!list) {
            list = [];
            this.apps.set(a, list);
          }
          list.push(p);
        }
      }
      this.expandOwned();
    }
    setOwnership(packages, apps) {
      this.ownedPackages = new Set(packages);
      this.ownedApps = new Set(apps);
      this.ownershipKnown = Boolean(apps);
      this.expandOwned();
      for (const [id, r] of Object.entries(this.ledger.receipts))
        if (packages.has(Number(id))) {
          if (!["verified", "owned"].includes(r.status))
            r.status = ["pending", "unknown", "retry"].includes(r.status) ? "verified" : "owned";
          r.message = "已在当前账号的已拥有包列表中核验到此 SubID";
        }
    }
    expandOwned() {
      for (const id of this.ownedPackages)
        for (const app of this.packages.get(id)?.appIds ?? [])
          this.ownedApps.add(app);
    }
    views(scope = "all") {
      const out = [];
      for (const [id, candidates] of this.apps) {
        const packages = scope === "related" ? candidates.filter((p) => isRelatedPackage(p, this.ownedApps)) : candidates;
        if (!packages.length) continue;
        const d = this.details[id], fallback = packages.find((p) => p.appIds.length === 1 && (p.type === 1 || p.type === 2)) ?? packages[0];
        const cachedKind = d?.kind && Object.hasOwn(KINDS, d.kind) && d.kind !== "all" && d.kind !== "other" ? d.kind : void 0;
        const kind = cachedKind ?? "unknown";
        const classification = d?.steamType ? `分类依据：Steam 应用类型 ${d.steamType}` : d ? "分类依据：已保存的应用分类，可通过补齐分类重新核对。" : "尚未取得明确的应用类型，请补齐分类。";
        const row = { id, name: d?.name || fallback.name, kind, packages, status: "error", label: "待核对", message: "", cover: d?.cover, classification };
        const owned = packages.find((p) => this.ownedPackages.has(p.subId) || ["verified", "owned"].includes(this.ledger.receipts[p.subId]?.status));
        const pending2 = candidates.find((p) => ["pending", "unknown"].includes(this.ledger.receipts[p.subId]?.status));
        const available = packages.find((p) => p.claimable !== false && p.parents.every((a) => this.ownedApps.has(a)) && (!d?.requiredAppId || this.ownedApps.has(d.requiredAppId)) && (!this.ledger.receipts[p.subId] || this.ledger.receipts[p.subId].status === "retry" && this.ledger.receipts[p.subId].attempts < 3));
        row.classificationEligible = Boolean(this.ownershipKnown && !owned && !this.ownedApps.has(id) && !pending2 && available);
        if (owned) {
          row.status = "owned";
          row.label = this.ledger.receipts[owned.subId]?.status === "verified" ? "已验证入库" : "已拥有";
          row.subId = owned.subId;
          row.message = "已核验对应免费包。";
        } else if (this.ownedApps.has(id)) {
          row.status = "owned";
          row.label = "应用已拥有";
          row.message = "应用已拥有；不代表所有候选 SubID 均已获得。";
        } else if (!this.ownershipKnown) {
          row.message = "当前拥有状态未确认，请点击“核验已拥有”。";
        } else {
          if (pending2) {
            row.status = "pending";
            row.label = "待核验";
            row.subId = pending2.subId;
            row.message = this.ledger.receipts[pending2.subId].message;
          } else if (kind === "unknown" || d?.blocked) {
            row.message = d?.error || "需要补齐分类；当前不会自动领取。";
          } else {
            if (available) {
              row.status = "ready";
              row.label = "可领取";
              row.subId = available.subId;
              row.message = "来源提供免费包；最终能否领取由 Steam 判定。";
            } else {
              const receipt = packages.map((p) => this.ledger.receipts[p.subId]).find(Boolean);
              row.message = receipt?.message || packages.find((p) => p.reason)?.reason || "缺少所需本体或当前没有满足条件的免费包。";
            }
          }
        }
        out.push(row);
      }
      for (const p of this.records)
        if (!p.appIds.length && (scope !== "related" || isRelatedPackage(p, this.ownedApps)))
          out.push({ id: -p.subId, name: p.name, kind: "unknown", packages: [p], status: "error", label: "信息未完整", message: "来源没有提供 AppID，无法分类或领取。" });
      return out;
    }
  };
  var defaultFilters = (source) => ({ kind: "all", status: source === "steamdb" ? "related" : "ready", query: "" });
  function filterApps(apps, f) {
    const words = f.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return apps.filter((a) => (f.kind === "all" || (f.kind === "other" ? a.kind !== "game" : a.kind === f.kind)) && (f.status === "all" || a.status === (f.status === "related" ? "ready" : f.status)) && words.every((w) => `${a.name} ${a.id} ${a.packages.map((p) => p.subId).join(" ")}`.toLowerCase().includes(w)));
  }
  function packageSelection(apps) {
    return [...new Set(apps.filter((a) => a.status === "ready" && a.subId).map((a) => a.subId))];
  }

  // src/core/background-task.ts
  var BG = { heartbeat: "sfl:bg:v1:heartbeat", request: "sfl:bg:v1:request", state: "sfl:bg:v1:state", control: "sfl:bg:v1:control" };
  var BACKGROUND_VERSION = "2.2.0";
  var HEARTBEAT_TTL = 6e4;
  var CLAIM_BATCH_SIZE = 5;
  var CLAIM_BATCH_DELAY = 15e3;
  var isTaskActive = (state) => state?.status === "queued" || state?.status === "running";
  function taskState(job, status, message, now = Date.now()) {
    const { id, accountId, country, source, kind } = job;
    return { id, accountId, country, source, kind, status, message, updatedAt: now };
  }
  var heartbeatFresh = (heartbeat, now = Date.now()) => Boolean(heartbeat && typeof heartbeat.instance === "string" && heartbeat.instance.length && typeof heartbeat.at === "number" && Number.isFinite(heartbeat.at) && now - heartbeat.at >= 0 && now - heartbeat.at < HEARTBEAT_TTL);
  var heartbeatOnline = (heartbeat, now = Date.now()) => heartbeatFresh(heartbeat, now) && heartbeat?.version === BACKGROUND_VERSION;
  function backgroundHealth(heartbeat, now = Date.now()) {
    if (heartbeatOnline(heartbeat, now)) return { status: "ready", title: "后台助手在线", message: "已连接兼容的后台助手。" };
    if (heartbeatFresh(heartbeat, now) && typeof heartbeat?.version === "string") return {
      status: "incompatible",
      title: "后台助手版本不兼容",
      message: `检测到后台 v${heartbeat.version}，当前页面需要后台 v${BACKGROUND_VERSION}。请安装或更新配套后台脚本。`
    };
    return { status: "unavailable", title: "未检测到可用后台助手", message: heartbeat ? "后台心跳已中断，可能已停用或启动异常；目前无法提交同步、导入和领取任务。" : "可能尚未安装、未启用或尚未启动完成；目前无法提交同步、导入和领取任务。" };
  }
  async function submitTask(store, task, now = Date.now()) {
    const heartbeat = await store.getValue(BG.heartbeat, null);
    if (!heartbeatOnline(heartbeat, now)) throw Error(`后台助手未就绪。请安装并启用兼容的后台助手（v${BACKGROUND_VERSION}），再重试。`);
    const current = await store.getValue(BG.state, null);
    if (isTaskActive(current)) throw Error("已有后台任务正在处理，请先暂停或停止。");
    const request = { ...task, id: crypto.randomUUID(), worker: heartbeat.instance, issuedAt: now };
    const state = taskState(request, "queued", "任务已提交，等待后台接收…", now);
    await store.setValue(BG.state, state);
    try {
      await store.setValue(BG.request, request);
    } catch (error) {
      await store.setValue(BG.state, { ...state, status: "error", message: "任务提交失败，请重试。" });
      throw error;
    }
    return state;
  }

  // src/core/model.ts
  function candidate(subId, sourceUrl = "manual") {
    return {
      subId,
      appIds: [],
      name: `Sub ${subId}`,
      sourceUrl,
      discoveredAt: Date.now(),
      offer: "unknown",
      content: "unknown",
      countHint: "unknown"
    };
  }

  // src/core/import.ts
  function validSubId(value) {
    const text = String(value);
    if (!/^[1-9]\d{0,9}$/.test(text)) return;
    const id = Number(text);
    return id <= 4294967295 ? id : void 0;
  }

  // src/core/backup.ts
  var BACKUP_FORMAT = "steam-free-library";
  var importKeyValid = (key) => typeof key === "string" && /^sfl:import:v1:[a-f\d-]{36}$/.test(key);
  var record = (value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("导入文件结构无效。");
    return value;
  };
  function ids(value) {
    if (!Array.isArray(value) || value.length > 1e3 || !value.every((id) => typeof id === "number" && validSubId(id) === id)) throw Error("导入文件中的应用 ID 列表无效。");
    return [...new Set(value)];
  }
  function parseBackup(value, accountId, country, now = Date.now()) {
    const data = record(value), ledger = record(data.ledger);
    const legacy = data.format === void 0;
    if (!legacy && (data.format !== BACKUP_FORMAT || data.schema !== 1)) throw Error("不支持此导出文件格式或版本。");
    if (ledger.schema !== 1 || ledger.accountId !== accountId || ledger.country !== country) throw Error("导入记录的 Steam 账号或地区与当前页面不一致。");
    const rawReceipts = record(ledger.receipts), receipts = {};
    if (Object.keys(rawReceipts).length > 2e5) throw Error("导入记录数量超过限制。");
    for (const [key, raw] of Object.entries(rawReceipts)) {
      const r = record(raw);
      if (!validSubId(key) || String(validSubId(key)) !== key || !["pending", "unknown", "verified", "owned", "invalid", "base-required", "retry"].includes(r.status) || !Number.isInteger(r.attempts) || r.attempts < 0 || r.attempts > 3 || typeof r.message !== "string" || r.message.length > 4e3 || !Number.isSafeInteger(r.at) || r.at < 0) throw Error("导入文件包含无效的领取记录。");
      const historical = r.status === "verified" || r.status === "owned";
      receipts[key] = {
        status: historical ? "unknown" : r.status,
        attempts: r.attempts,
        at: r.at,
        message: historical ? "导入的历史领取记录，等待当前账号核验。" : r.message
      };
    }
    if (!Number.isSafeInteger(ledger.cooldownUntil) || ledger.cooldownUntil < 0 || ledger.cooldownUntil > now + 7 * 864e5) throw Error("导入文件中的冷却时间无效。");
    let source;
    if (!legacy) {
      if (data.source !== "steamdb" && data.source !== "guide") throw Error("导出文件缺少有效数据源。");
      source = data.source;
    }
    const rows = data.records ?? [];
    if (!Array.isArray(rows) || rows.length > 2e5) throw Error("导入清单数量无效。");
    let syncedAt = 0;
    if (data.head != null) {
      const head = record(data.head);
      if (head.schema !== 3 || head.accountId !== accountId || head.country !== country || head.count !== rows.length || !Number.isSafeInteger(head.syncedAt) || head.syncedAt < 0) throw Error("导入清单的账号、地区或数量不一致。");
      syncedAt = head.syncedAt;
    } else if (rows.length) throw Error("导入清单缺少完整头信息。");
    const seen = /* @__PURE__ */ new Set();
    const records = rows.map((raw) => {
      const r = record(raw);
      if (typeof r.subId !== "number" || validSubId(r.subId) !== r.subId || seen.has(r.subId) || ![0, 1].includes(r.type) || typeof r.name !== "string" || r.name.length > 2e3 || r.claimable !== void 0 && typeof r.claimable !== "boolean" || r.reason !== void 0 && (typeof r.reason !== "string" || r.reason.length > 4e3)) throw Error("导入清单包含无效或重复的免费包。");
      seen.add(r.subId);
      return {
        subId: r.subId,
        appIds: ids(r.appIds),
        parents: ids(r.parents),
        relatedParents: ids(r.relatedParents),
        name: r.name,
        type: r.type,
        claimable: r.claimable,
        reason: r.reason
      };
    });
    return { source, records: legacy ? [] : records, syncedAt, receipts, cooldownUntil: ledger.cooldownUntil, legacy };
  }
  async function applyBackup(store, current, backup, source, signal, commit) {
    if (backup.source && backup.source !== source) throw Error("导入任务的数据源不一致。");
    signal.throwIfAborted();
    const ledger = {
      ...current.ledger,
      receipts: { ...current.ledger.receipts },
      run: current.ledger.queue ? "paused" : "idle",
      cooldownUntil: Math.max(current.ledger.cooldownUntil, backup.cooldownUntil)
    };
    let addedReceipts = 0;
    for (const [id, receipt] of Object.entries(backup.receipts)) if (!Object.hasOwn(ledger.receipts, id)) {
      ledger.receipts[id] = receipt;
      addedReceipts++;
    }
    let head = current.head, records = current.records, addedPackages = 0;
    if (backup.source && backup.records.length) {
      const packages = new Map(current.records.map((p) => [p.subId, p]));
      for (const p of backup.records) if (!packages.has(p.subId)) {
        packages.set(p.subId, p);
        addedPackages++;
      }
      records = [...packages.values()];
      if (records.length > 2e5) throw Error("合并清单数量超过限制。");
      if (addedPackages) {
        const key = catalogKey(ledger.accountId, ledger.country, source);
        const staging = { getValue: (k, d) => store.getValue(k, d), setValue: async (k, v) => {
          if (k !== key) await store.setValue(k, v);
        } };
        head = await publishCatalog(
          staging,
          ledger.accountId,
          {
            source: source === "guide" ? "steam-guide" : "steamdb-freepackages",
            country: ledger.country,
            complete: true,
            fetchedAt: current.head ? Math.min(current.head.syncedAt, backup.syncedAt) : backup.syncedAt,
            records
          },
          current.head ? { head: current.head, records: current.records } : null,
          signal
        );
      }
    }
    const message = `导入完成：新增 ${addedReceipts} 条领取记录${backup.legacy ? "；旧格式未包含来源，未导入清单" : `、${addedPackages} 个包`}。本地已有记录已保留；导入历史须核验，不会自动领取。`;
    ledger.message = message;
    signal.throwIfAborted();
    const values = { [ledgerKey(ledger.accountId, ledger.country)]: ledger };
    if (head && head !== current.head) values[catalogKey(ledger.accountId, ledger.country, source)] = head;
    await commit(values);
    return { ledger, head, records, message, addedReceipts, addedPackages };
  }

  // src/steam/session.ts
  var STEAM_ID_BASE = 76561197960265728n;
  function accountIdentity(doc) {
    const account = doc.querySelector('#account_pulldown, [data-miniprofile][id="account_pulldown"]');
    if (!account) return;
    const scripts = [...doc.querySelectorAll("script:not([src])")].map((s) => s.textContent ?? "").join("\n");
    let accountId = scripts.match(/\bg_steamID\s*=\s*["'](7656\d{13})["']/)?.[1];
    const accountNumber = scripts.match(/\bg_AccountID\s*=\s*(\d+)/)?.[1];
    if (!accountId && accountNumber && Number(accountNumber) > 0 && Number(accountNumber) <= 4294967295) {
      accountId = String(STEAM_ID_BASE + BigInt(accountNumber));
    }
    for (const el of doc.querySelectorAll("[data-userinfo], #application_config[data-config]")) {
      try {
        const data = JSON.parse(el.getAttribute("data-userinfo") ?? el.getAttribute("data-config") ?? "{}");
        const id = data.steamid ?? data.STEAMID ?? data.userinfo?.steamid;
        if (/^7656\d{13}$/.test(String(id))) accountId ??= String(id);
      } catch {
      }
    }
    if (!accountId) {
      const profile = doc.querySelector('#global_actions a.user_avatar, #global_actions a[href*="/profiles/"]');
      accountId = profile?.getAttribute("href")?.match(/\/profiles\/(7656\d{13})(?:\/|$)/)?.[1];
    }
    if (!accountId) return;
    return { accountId, name: account.textContent?.trim() || "Steam 账号" };
  }
  function readSession(doc, cookie) {
    const identity = accountIdentity(doc);
    if (!identity) throw new Error("无法确认当前 Steam 账号。请登录商店并刷新许可证页。");
    const scripts = [...doc.querySelectorAll("script:not([src])")].map((s) => s.textContent ?? "").join("\n");
    const cookieValue = cookie.split(";").map((p) => p.trim()).find((p) => p.startsWith("sessionid="))?.slice(10);
    const sessionId = cookieValue ?? scripts.match(/\bg_sessionID\s*=\s*["']([a-zA-Z0-9]+)["']/)?.[1];
    if (!sessionId || !/^[a-zA-Z0-9]{12,128}$/.test(sessionId)) throw new Error("Steam 会话不可用，请刷新许可证页后重试。");
    return { ...identity, sessionId };
  }

  // src/steam/claim.ts
  function retryAfterMs(value, now = Date.now()) {
    if (!value) return;
    const ms = /^\d+$/.test(value.trim()) ? Number(value) * 1e3 : Date.parse(value) - now;
    return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 7 * 24 * 60 * 6e4) : void 0;
  }
  function classifyResponse(status, body, retryAfter) {
    if (status === 429) return { kind: "rate-limit", message: "Steam 请求限流，队列已暂停", retryAfterMs: retryAfterMs(retryAfter ?? null) };
    if (status === 401) return { kind: "auth", message: "Steam 未授权（HTTP 401），请确认商店登录后刷新；未继续提交队列" };
    if (status === 403) return /login|parentalunlock|parentalfeaturerequest|captcha/i.test(body) ? { kind: "auth", message: "Steam 要求登录或解除访问验证（HTTP 403），队列已暂停，请检查商店页面" } : { kind: "invalid", message: "Steam 拒绝该包的领取（HTTP 403），已跳过；具体访问条件请查看商店页面" };
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      return {
        kind: /login|parentalunlock|parentalfeaturerequest|captcha/i.test(body) ? "auth" : "unknown",
        message: "收到非预期页面，请检查登录或验证提示；领取结果待核验"
      };
    }
    if (status >= 200 && status < 300 && Array.isArray(data) && data.length === 0) {
      return { kind: "accepted", message: "Steam 已接受请求，等待许可证核验" };
    }
    const code = data && typeof data === "object" ? data.purchaseresultdetail : void 0;
    switch (code) {
      case 5:
        return { kind: "invalid", message: "Steam 返回无效包（5）" };
      case 9:
        return { kind: "owned", message: "Steam 返回已拥有（9）" };
      case 24:
        return { kind: "base-required", message: "缺少所需游戏本体（24）" };
      case 53:
        return { kind: "rate-limit", message: "Steam 激活限流（53），队列已暂停", retryAfterMs: retryAfterMs(retryAfter ?? null) };
      default:
        return { kind: "unknown", message: `未识别的 Steam 响应（HTTP ${status}${typeof code === "number" ? `，代码 ${code}` : ""}），请核验许可证` };
    }
  }
  async function claimFreeLicense(subId, session, request = fetch) {
    if (!validSubId(subId)) throw new Error("SubID 无效");
    if (typeof location !== "undefined" && location.origin !== "https://store.steampowered.com" && request === fetch) {
      throw new Error("请从 Steam 商店许可证页领取");
    }
    try {
      const response = await request(`https://store.steampowered.com/freelicense/addfreelicense/${subId}`, {
        method: "POST",
        credentials: "same-origin",
        signal: AbortSignal.timeout(2e4),
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "X-Requested-With": "XMLHttpRequest" },
        body: new URLSearchParams({ ajax: "true", sessionid: session.sessionId })
      });
      return classifyResponse(response.status, await response.text(), response.headers.get("Retry-After"));
    } catch {
      return { kind: "unknown", message: "网络中断或请求超时，可能已经提交；先核验许可证再决定是否重试" };
    }
  }

  // src/steam/discovery.ts
  function readStoreCountry(doc, cookie = "") {
    const valid = (value) => typeof value === "string" && /^[a-z]{2}$/i.test(value) ? value.toLowerCase() : void 0;
    for (const el of doc.querySelectorAll("[data-config]")) {
      try {
        const data = JSON.parse(el.getAttribute("data-config") ?? "{}");
        const cc2 = valid(data.COUNTRY ?? data.country);
        if (cc2) return cc2;
      } catch {
      }
    }
    const script = [...doc.querySelectorAll("script:not([src])")].map((s) => s.textContent ?? "").join("\n");
    const cc = valid(script.match(/\bg_strCountryCode\s*=\s*["']([a-z]{2})["']/i)?.[1]);
    if (cc) return cc;
    try {
      return valid(decodeURIComponent(cookie.split(";").map((s) => s.trim()).find((s) => s.startsWith("steamCountry="))?.slice(13) ?? "").split("|")[0]);
    } catch {
      return;
    }
  }

  // src/steam/guide.ts
  var GUIDE_URL = "https://steamcommunity.com/sharedfiles/filedetails/?id=2827818083";
  function parseGuide(doc) {
    const sections = [...doc.querySelectorAll(".subSection")];
    const section = sections.find((el) => /^ii\)\s*Add licenses with ASF$/i.test(el.querySelector(".subSectionTitle")?.textContent?.trim() ?? "")) ?? doc.getElementById("5484125");
    if (!section || !/ii\)\s*Add licenses with ASF/i.test(section.textContent ?? "")) throw new Error("指南集中清单章节不可读，已保留原缓存。");
    const body = section.querySelector(".subSectionDesc") ?? section;
    const code = [...body.querySelectorAll(".bb_code, pre, code")].find((el) => /^\s*!addlicense\s+ASF\b/i.test(el.textContent ?? ""));
    const text = code?.textContent?.trim() ?? (body.textContent ?? "").split(/\r?\n/).find((line) => /^\s*!addlicense\s+ASF\b/i.test(line))?.trim() ?? "";
    const command = text.match(/^!addlicense\s+ASF\s+(s\/\d+(?:\s*,\s*s\/\d+)*)\s*$/i)?.[1];
    if (!command) throw new Error("指南未返回完整有效的 SubID 清单，已保留原缓存。");
    const ids3 = [...new Set([...command.matchAll(/s\/(\d+)/g)].map((m) => validSubId(m[1])))];
    if (ids3.some((id) => id === void 0) || !ids3.length || ids3.length > 500) throw new Error("指南清单数量或 ID 异常，已保留原缓存。");
    const stats = [...doc.querySelectorAll(".detailsStatRight")].map((el) => el.textContent?.trim() ?? "");
    return { ids: ids3, updatedLabel: stats.at(-1) ?? "" };
  }
  async function fetchGuide(signal) {
    signal.throwIfAborted();
    const task = GM.xmlHttpRequest({
      method: "GET",
      url: GUIDE_URL,
      anonymous: true,
      timeout: 2e4,
      headers: { Accept: "text/html" }
    });
    const abort = () => {
      if (typeof task.abort === "function") task.abort();
    };
    signal.addEventListener("abort", abort, { once: true });
    try {
      const response = await task;
      signal.throwIfAborted();
      if (response.status === 429) throw new Error("Steam 指南请求受限（HTTP 429），请稍后手动同步；原缓存已保留。");
      const finalUrl = new URL(response.finalUrl || GUIDE_URL);
      if (response.status !== 200 || finalUrl.origin !== "https://steamcommunity.com" || finalUrl.pathname !== "/sharedfiles/filedetails/" || finalUrl.searchParams.get("id") !== "2827818083") {
        throw new Error("指南请求失败或跳转登录页，已保留原缓存。");
      }
      return parseGuide(new DOMParser().parseFromString(response.responseText, "text/html"));
    } catch (error) {
      if (signal.aborted) throw new DOMException("同步已取消", "AbortError");
      if (error instanceof Error) throw error;
      throw new Error("无法读取 Steam 指南，请检查脚本管理器的网络权限后手动同步。");
    } finally {
      signal.removeEventListener("abort", abort);
    }
  }

  // src/sources/freepackages.ts
  var FREEPACKAGES_URL = "https://steamdb.info/freepackages/";
  var FreePackagesError = class extends Error {
    code;
    retryAfterMs;
    constructor(code, message, retryAfter) {
      super(message);
      this.code = code;
      this.retryAfterMs = retryAfter;
    }
  };
  function ids2(value) {
    if (!Array.isArray(value) || value.length > 1e3 || !value.every((id) => typeof id === "number" && validSubId(id)))
      throw new Error("无效的应用或本体 ID");
    return [...new Set(value)];
  }
  function parseFreePackages(doc, country) {
    const body = doc.body?.textContent ?? "";
    if (/just a moment|verify you are human|checking your browser/i.test(doc.title)) {
      throw new FreePackagesError("challenge", "SteamDB 正在验证浏览器，请打开 SteamDB 手动完成验证后重新同步。原缓存已保留。");
    }
    if (/Sign in via Steam to unlock this page/i.test(body)) {
      throw new FreePackagesError("login", "SteamDB 返回登录提示，本次脚本请求没有取得登录后的清单；网页已登录时，请检查脚本猫请求权限或浏览器验证。");
    }
    const scripts = [...doc.querySelectorAll("script")].filter((s) => /^\s*window\.SteamDB\.FreePackageData\s*=/.test(s.textContent ?? ""));
    if (scripts.length !== 1)
      throw new FreePackagesError("structure", "未识别到完整 SteamDB 清单，请打开 SteamDB 确认登录后重新同步；也可能是页面结构变化。原缓存已保留。");
    const selected = doc.querySelector("#js-country-selector")?.value;
    if (selected && selected.toLowerCase() !== country.toLowerCase())
      throw new FreePackagesError("country", "SteamDB 返回的地区与 Steam 商店地区不一致，未更新缓存，请重新同步。");
    try {
      const text = (scripts[0].textContent ?? "").replace(/^\s*window\.SteamDB\.FreePackageData\s*=\s*/, "").trim().replace(/;$/, "");
      const raw = JSON.parse(text);
      if (!Array.isArray(raw) || raw.length > 2e5)
        throw new Error("异常清单容量");
      const seen = /* @__PURE__ */ new Set();
      const records = [];
      let excludedDemos = 0;
      for (const row of raw) {
        if (!Array.isArray(row) || row.length !== 6 || typeof row[0] !== "number" || !validSubId(row[0]) || typeof row[4] !== "string" || row[4].length > 2e3 || ![0, 1, 2].includes(row[5]))
          throw new Error("清单字段异常");
        const appIds = ids2(row[1]), parents = ids2(row[2]), relatedParents = ids2(row[3]);
        if (seen.has(row[0]))
          throw new Error("重复的包 ID");
        seen.add(row[0]);
        if (row[5] === 2) {
          excludedDemos++;
          continue;
        }
        records.push({ subId: row[0], appIds, parents, relatedParents, name: row[4].trim() || `Sub ${row[0]}`, type: row[5] });
      }
      return { source: "steamdb-freepackages", country: country.toLowerCase(), complete: true, fetchedAt: Date.now(), records, excludedDemos };
    } catch {
      throw new FreePackagesError("structure", "SteamDB 清单不完整或格式已变化，未应用新增/删除差集。原缓存已保留。");
    }
  }
  async function fetchFreePackages(country, signal, onProgress) {
    if (!/^[a-z]{2}$/i.test(country))
      throw new FreePackagesError("country", "无法确认 Steam 商店地区，请刷新商店后重新同步。");
    const read = async (url) => {
      signal.throwIfAborted();
      let task, timedOut = false;
      const abort = () => {
        if (typeof task?.abort === "function") task.abort();
      };
      signal.addEventListener("abort", abort, { once: true });
      try {
        onProgress?.({ stage: "download", loaded: 0 });
        task = GM.xmlHttpRequest({
          method: "GET",
          url: url.href,
          anonymous: false,
          fetch: true,
          timeout: 9e4,
          headers: { Accept: "text/html" },
          ontimeout: () => {
            timedOut = true;
          },
          onprogress: (e) => {
            if (!signal.aborted) onProgress?.({ stage: "download", loaded: e.loaded, total: e.lengthComputable && e.total > 0 ? e.total : void 0 });
          }
        });
        const r = await task;
        signal.throwIfAborted();
        if (r.status === 429) {
          const retry = r.responseHeaders?.match(/^retry-after:\s*(.+)$/im)?.[1]?.trim();
          throw new FreePackagesError("rate-limit", "SteamDB 请求限流（HTTP 429），请稍后手动同步。", retryAfterMs(retry ?? null));
        }
        if (r.status === 401) throw new FreePackagesError("login", "SteamDB 返回 HTTP 401，当前脚本请求未取得登录访问权限。");
        if (r.status === 403) throw new FreePackagesError("challenge", "SteamDB 返回 HTTP 403：本次脚本请求被拒绝；即使网页已登录，也可能仍需浏览器验证。");
        if (r.status !== 200) throw new FreePackagesError("network", `SteamDB 读取失败（HTTP ${r.status}），请检查网络及脚本猫跨域访问权限。`);
        onProgress?.({ stage: "parse", loaded: 0 });
        const doc = new DOMParser().parseFromString(r.responseText, "text/html");
        const final = new URL(r.finalUrl || url.href);
        if (final.hostname === "steamcommunity.com" || /^\/(?:login|signin)(?:\/|$)/.test(final.pathname))
          throw new FreePackagesError("login", "SteamDB 请求跳转到登录页面，本次脚本请求未取得已登录清单。");
        if (final.origin !== "https://steamdb.info" || final.pathname !== "/freepackages/")
          throw new FreePackagesError("structure", "SteamDB 请求跳转到非清单页面。");
        return parseFreePackages(doc, country);
      } catch (error) {
        if (signal.aborted) throw new DOMException("同步已取消", "AbortError");
        if (error instanceof FreePackagesError) throw error;
        const detail = error instanceof Error ? `${error.name} ${error.message}` : typeof error === "string" ? error : String(error?.error ?? "");
        if (timedOut || /timeout|timed.?out|超时/i.test(detail))
          throw new FreePackagesError("timeout", "SteamDB 读取超时（最长等待 90 秒），首次大清单可能较慢；请检查网络后重试。");
        if (/not_permitted|not_whitelisted|not_enabled|permission|权限/i.test(detail))
          throw new FreePackagesError("network", "脚本猫尚未允许此请求，请在脚本设置中允许访问 steamdb.info 后重试。");
        throw new FreePackagesError("network", "SteamDB 请求未完成，未收到可解析的响应；请检查网络及脚本猫跨域访问权限。");
      } finally {
        signal.removeEventListener("abort", abort);
      }
    };
    try {
      return await read(new URL(FREEPACKAGES_URL));
    } catch (error) {
      if (!(error instanceof FreePackagesError) || error.code !== "country") throw error;
      const regional = new URL(FREEPACKAGES_URL);
      regional.searchParams.set("country", country.toUpperCase());
      return read(regional);
    }
  }

  // src/steam/packages.ts
  var MetadataRateLimit = class extends Error {
  };
  function safeCover(value) {
    if (typeof value !== "string") return;
    try {
      const u = new URL(value);
      if (u.protocol === "https:" && (/^(?:[a-z0-9-]+\.)*steamstatic\.com$/i.test(u.hostname) || u.hostname === "steamcdn-a.akamaihd.net")) return u.href;
    } catch {
    }
  }
  function coverFallback(appId) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
  }
  function missingEntry(subId, message, kind = "missing") {
    return {
      ...candidate(subId, GUIDE_URL),
      countHint: "possible",
      infoStatus: kind,
      infoError: message,
      fetchedAt: Date.now()
    };
  }
  var PackageReader = class {
    request;
    apps = /* @__PURE__ */ new Map();
    country;
    signal;
    constructor(country, signal, request = fetch) {
      this.country = country;
      this.signal = signal;
      this.request = (url, options) => request(url, options);
    }
    async json(url) {
      this.signal.throwIfAborted();
      const controller = new AbortController();
      const abort = () => controller.abort();
      this.signal.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(abort, 2e4);
      try {
        const response = await this.request(url.href, { credentials: "same-origin", cache: "no-store", signal: controller.signal });
        this.signal.throwIfAborted();
        if (response.status === 429) throw new MetadataRateLimit("Steam 详情读取限流，请稍后手动同步；原缓存已保留。");
        if (!response.ok) throw new Error(`Steam 详情读取失败（HTTP ${response.status}）`);
        return await response.json();
      } finally {
        clearTimeout(timer);
        this.signal.removeEventListener("abort", abort);
      }
    }
    app(appId) {
      let task = this.apps.get(appId);
      if (!task) {
        const url = new URL("https://store.steampowered.com/api/appdetails");
        url.search = new URLSearchParams({ appids: String(appId), cc: this.country, l: "schinese" }).toString();
        task = this.json(url).then((data) => data?.[appId]?.success === true ? data[appId].data : void 0);
        this.apps.set(appId, task);
      }
      return task;
    }
    async read(subId) {
      const url = new URL("https://store.steampowered.com/api/packagedetails");
      url.search = new URLSearchParams({ packageids: String(subId), cc: this.country, l: "schinese" }).toString();
      const payload = await this.json(url);
      const entry = payload?.[subId];
      if (entry?.success !== true || !entry.data || typeof entry.data.name !== "string") {
        return missingEntry(subId, "当前地区的包详情不可用，可能受地区或上架状态限制；可手动同步重试。");
      }
      const data = entry.data;
      const appIds = [...new Set((Array.isArray(data.apps) ? data.apps : []).map((app) => validSubId(app.id)).filter((id) => id !== void 0))].slice(0, 100);
      const c = {
        ...candidate(subId, GUIDE_URL),
        appIds,
        name: data.name.slice(0, 200),
        infoStatus: "ready",
        fetchedAt: Date.now(),
        countHint: "possible",
        offer: "evergreen"
      };
      c.releaseDate = typeof data.release_date?.date === "string" ? data.release_date.date : void 0;
      let first;
      for (const appId of appIds.slice(0, 4)) {
        try {
          const info = await this.app(appId);
          if (info && (!first || info.type === "game")) first = info;
          if (info?.type === "game") break;
        } catch (error) {
          if (this.signal.aborted || error instanceof MetadataRateLimit) throw error;
          c.infoError = "包信息已缓存，部分应用详情读取失败；可手动同步重试。";
        }
      }
      if (first) {
        c.content = first.type === "game" ? "game" : first.type === "dlc" ? "dlc" : first.type === "demo" ? "demo" : first.type === "playtest" ? "playtest" : "other";
        c.coverUrl = safeCover(first.header_image) ?? safeCover(first.capsule_image);
      }
      c.coverUrl ??= safeCover(data.page_image) ?? safeCover(data.small_logo) ?? (appIds[0] ? coverFallback(appIds[0]) : void 0);
      if (typeof data.price?.final === "number" && data.price.final > 0) {
        c.infoStatus = "missing";
        c.infoError = "商店当前显示此包有价格，暂停自动领取；请核对包信息。";
      }
      return c;
    }
  };

  // src/steam/cover-assets.ts
  function assetCover(item) {
    const format = item?.assets?.asset_url_format, file = item?.assets?.header;
    if (!Number.isSafeInteger(item?.id) || item.id <= 0 || typeof format !== "string" || !format.startsWith(`steam/apps/${item.id}/`) || !format.includes("${FILENAME}") || typeof file !== "string" || !/^[a-zA-Z0-9_./-]+$/.test(file) || file.includes("..")) return;
    return safeCover(`https://shared.fastly.steamstatic.com/store_item_assets/${format.replace("${FILENAME}", file)}`);
  }
  async function fetchCoverAssets(ids3, request = fetch) {
    if (!ids3.length || ids3.length > 50 || !ids3.every((id) => Number.isSafeInteger(id) && id > 0)) throw Error("封面批次无效");
    const url = new URL("https://api.steampowered.com/IStoreBrowseService/GetItems/v1/");
    url.searchParams.set("input_json", JSON.stringify({ ids: ids3.map((appid) => ({ appid })), context: { language: "schinese", country_code: "US" }, data_request: { include_assets: true } }));
    const response = await request(url.href, { credentials: "omit", signal: AbortSignal.timeout(15e3) });
    if (!response.ok) throw Error(`封面查询 HTTP ${response.status}`);
    if (response.url && new URL(response.url).origin !== url.origin) throw Error("封面接口跳转异常");
    const data = await response.json(), out = /* @__PURE__ */ new Map(), wanted = new Set(ids3);
    for (const item of Array.isArray(data?.response?.store_items) ? data.response.store_items : []) {
      if (item?.success !== 1 || item.item_type !== 0 || item.appid !== item.id || !wanted.has(item.id)) continue;
      const cover = assetCover(item);
      if (cover) out.set(item.id, cover);
    }
    return out;
  }
  var pending = /* @__PURE__ */ new Map();
  var cache = /* @__PURE__ */ new Map();
  var scheduled = false;
  var running = false;
  var cooldown = 0;
  function schedule() {
    if (scheduled || running || !pending.size) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      void flush();
    }, 100);
  }
  async function flush() {
    running = true;
    const ids3 = [...pending.keys()].slice(0, 50);
    const callbacks = ids3.map((id) => {
      const list = pending.get(id);
      pending.delete(id);
      return list;
    });
    let covers = /* @__PURE__ */ new Map();
    try {
      if (Date.now() >= cooldown) covers = await fetchCoverAssets(ids3);
    } catch {
      cooldown = Date.now() + 5 * 6e4;
    }
    for (let i = 0; i < ids3.length; i++) {
      const url = covers.get(ids3[i]);
      cache.delete(ids3[i]);
      cache.set(ids3[i], { url, until: Date.now() + (url ? 30 : 5) * 6e4 });
      if (cache.size > 512) cache.delete(cache.keys().next().value);
      for (const resolve of callbacks[i]) resolve(url);
    }
    running = false;
    schedule();
  }
  function lookupCover(id) {
    if (!Number.isSafeInteger(id) || id <= 0) return Promise.resolve(void 0);
    const saved = cache.get(id);
    if (saved && saved.until > Date.now()) return Promise.resolve(saved.url);
    return new Promise((resolve) => {
      const listeners = pending.get(id) ?? [];
      listeners.push(resolve);
      pending.set(id, listeners);
      schedule();
    });
  }

  // src/ui/cover-image.ts
  var LIMIT = 512;
  var FAILURE_TTL = 5 * 6e4;
  var SUCCESS_TTL = 30 * 6e4;
  var failures = /* @__PURE__ */ new Map();
  var successes = /* @__PURE__ */ new Map();
  function remember(cache2, key, value) {
    cache2.delete(key);
    cache2.set(key, value);
    if (cache2.size > LIMIT) cache2.delete(cache2.keys().next().value);
  }
  function coverCandidates(appId, supplied) {
    const candidates = [safeCover(supplied)];
    if (Number.isSafeInteger(appId) && appId > 0) candidates.push(
      coverFallback(appId),
      `https://shared.fastly.steamstatic.com/steam/apps/${appId}/header.jpg`,
      `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`
    );
    return [...new Set(candidates.filter((url) => Boolean(url)))].slice(0, 3);
  }
  function appendCover(container, placeholder, appId, supplied, lookup = lookupCover) {
    const candidates = coverCandidates(appId, supplied);
    const key = `${appId}:${safeCover(supplied) ?? ""}`;
    const cached = successes.get(key);
    if (cached && Date.now() - cached.at < SUCCESS_TTL) {
      const index = candidates.indexOf(cached.url);
      if (index >= 0) candidates.splice(index, 1);
      candidates.unshift(cached.url);
    }
    const img = container.ownerDocument.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    let current = "";
    let queried = false;
    const next = () => {
      const now = Date.now();
      const url = candidates.shift();
      if (!url) {
        img.remove();
        placeholder.hidden = false;
        if (!queried && Number.isSafeInteger(appId) && appId > 0) {
          queried = true;
          void lookup(appId).then((value) => {
            const resolved = safeCover(value), failedAt2 = resolved ? failures.get(resolved) : void 0;
            if (!resolved || resolved === current || failedAt2 !== void 0 && Date.now() - failedAt2 < FAILURE_TTL || !container.isConnected) return;
            candidates.push(resolved);
            container.append(img);
            next();
          }).catch(() => {
          });
        }
        return;
      }
      const failedAt = failures.get(url);
      if (failedAt !== void 0 && now - failedAt < FAILURE_TTL) {
        next();
        return;
      }
      failures.delete(url);
      current = url;
      img.src = url;
    };
    img.onload = () => {
      failures.delete(current);
      remember(successes, key, { url: current, at: Date.now() });
      placeholder.hidden = true;
    };
    img.onerror = () => {
      remember(failures, current, Date.now());
      if (successes.get(key)?.url === current) successes.delete(key);
      placeholder.hidden = false;
      next();
    };
    container.append(img);
    next();
  }

  // src/ui/styles.ts
  var panelStyles = `
:host{--bg:#1b1e20;--surface:#202427;--raised:#2a2e31;--border:#3b4146;--text:#d8dadd;--muted:#a4acb3;--blue:#66c0f4;--green:#28c978;color-scheme:dark;color:var(--text);font:14px/1.5 Arial,"Microsoft YaHei",sans-serif}*{box-sizing:border-box}[hidden]{display:none!important}p,h2,h3{margin:0}button,input,select{font:inherit}button,a,input,select{-webkit-tap-highlight-color:transparent}:focus-visible{outline:2px solid var(--blue);outline-offset:3px}button{min-height:32px;padding:5px 12px;border:1px solid var(--border);border-radius:5px;background:var(--raised);color:var(--text);cursor:pointer;transition:background .12s}button:hover:not(:disabled){background:#383f44;color:#fff}button:disabled{opacity:.45;cursor:default}button.primary{color:#dff2ff;border-color:#4283a7;background:#294d63}button.primary:hover:not(:disabled){background:#32647f}a{color:var(--blue)}
dialog{display:flex;flex-direction:column;width:min(1240px,calc(100vw - 32px));height:min(900px,calc(100dvh - 32px));max-width:none;max-height:calc(100dvh - 32px);margin:auto;padding:0;background:var(--bg);border:1px solid var(--border);border-radius:10px;box-shadow:0 18px 70px #0009;color:inherit;font:inherit;overflow:hidden}dialog:not([open]){display:none}dialog::backdrop{background:#0009}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 22px;border-bottom:1px solid var(--border);background:linear-gradient(#262a2d,#202427);flex-shrink:0}header>div:first-child{min-width:0}h2{font-size:20px;font-weight:600;letter-spacing:.2px}.subtitle,.account{color:var(--muted);font-size:12px;margin-top:3px}.account{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:850px}.header-actions{display:flex;gap:8px;flex-shrink:0}.header-actions button{width:36px;height:36px;padding:0;font-size:18px;color:var(--muted);border-radius:3px;background:transparent}.workspace{display:flex;flex:1;flex-direction:column;min-height:0;padding:0 20px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tabs{order:0;display:flex;gap:14px;flex-shrink:0;overflow-x:auto;padding:0 0 0 2px;border-bottom:1px solid #30363a}.tabs button{position:relative;flex-shrink:0;white-space:nowrap;min-height:48px;border:0;border-radius:0;background:transparent;padding:10px 12px;color:var(--muted);font-size:14px}.tabs button[aria-pressed=true]{color:var(--blue);background:#242a2f;font-weight:600}.tabs button[aria-pressed=true]:after{content:'';position:absolute;inset:auto 9px 0;height:2px;background:var(--blue)}.filter-form{display:flex;align-items:center;flex-shrink:0;gap:10px;padding:16px 0 10px;margin:0}.fields{display:grid;flex:1;min-width:0;grid-template-columns:minmax(150px,1.2fr) minmax(150px,.8fr);gap:10px}.fields label{min-width:0}input:not([type=checkbox]):not([type=radio]),select{width:100%;min-width:0;min-height:34px;border:1px solid #464c51;border-radius:6px;background:#2a2e31;color:var(--text);padding:6px 10px}input::placeholder{color:#9aa4ad}.form-actions{display:flex;gap:8px;flex-wrap:wrap}.form-actions button{font-size:13px;white-space:nowrap}.feedback{flex-shrink:0;padding:0 0 8px;font-size:12px;color:var(--muted)}.feedback #notice{line-height:20px;max-height:44px;overflow:auto;overflow-wrap:anywhere}.task-progress{display:flex;align-items:center;gap:10px;padding:5px 0;width:100%}.task-progress progress{flex:1;min-width:30px;height:5px;border:0;border-radius:5px;overflow:hidden;accent-color:var(--green)}progress::-webkit-progress-bar{background:#34393d;border-radius:5px}progress::-webkit-progress-value{background:linear-gradient(90deg,#63c8e7,#28c978);border-radius:5px}progress::-moz-progress-bar{background:#28c978}.text-button{flex:none;min-height:30px;padding:4px 2px;border:0;border-radius:2px;background:transparent;color:var(--blue);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.text-button:hover:not(:disabled){background:transparent;color:#b7e5ff}.task-progress span{font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}.heading-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px}.background-line{display:inline-flex;align-items:center;gap:7px;color:var(--muted);font-size:12px;white-space:nowrap}.background-line:before{content:'';width:6px;height:6px;border-radius:50%;background:#d3ac61}.background-line[data-online=true]:before{background:var(--green)}.source-help{padding:6px 0;color:#d5bd91;font-size:12px;flex-shrink:0}.selection{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 0;border-top:1px solid #30363a;border-bottom:1px solid #30363a;flex-shrink:0;font-size:12px}.selection>label{display:flex;align-items:center;gap:6px;min-height:32px;white-space:nowrap;cursor:pointer}.selection-count{margin-right:auto;color:var(--muted)}.selection button{font-size:12px;padding:5px 10px}input[type=checkbox]{width:16px;height:16px;accent-color:var(--blue);cursor:pointer;flex-shrink:0}
.results-scroll{flex:1;min-height:120px;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-top:4px}.card{display:grid;grid-template-columns:28px 140px minmax(0,1fr) 180px;gap:12px;align-items:center;min-height:88px;padding:10px;margin:0 0 3px;background:var(--surface);border:1px solid transparent;border-radius:3px;contain:layout style}.card:hover{background:#262c30}.card.selected{background:#25313a;border-color:#466379}.check{display:flex;align-items:center;justify-content:center;min-height:44px;cursor:pointer}.cover{position:relative;width:140px;height:auto;aspect-ratio:460/215;border-radius:6px;overflow:hidden;background:#30363a}.cover img{display:block;width:100%;height:100%;object-fit:contain}.cover span{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:10px}.info{min-width:0}.title-line a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);font-size:14px;font-weight:500;text-decoration:none}.title-line a:hover{color:var(--blue)}.info p{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:18px}.info p:last-child:empty{display:none}.item-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;min-width:0}.item-actions button{font-size:12px;min-width:48px}.status{font-size:12px;text-align:right;color:#c0c7cd}.status.good{color:#7bd9a1}.empty{padding:36px 12px;text-align:center;color:var(--muted)}.pagination{display:flex;justify-content:center;align-items:center;flex-shrink:0;gap:6px;border-top:1px solid #34393d;padding:10px 0;font-size:12px;color:var(--muted)}.pagination button{font-size:12px;min-height:30px;padding:4px 10px}.pagination span{min-width:90px;text-align:center;font-variant-numeric:tabular-nums}footer{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0 14px;border-top:1px solid #30363a;flex-shrink:0;font-size:12px;color:var(--muted)}.footer-meta{min-width:0}.sync-info{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.footer-actions{display:flex;gap:6px;flex-shrink:0}.footer-actions button{font-size:12px}.load-status{display:none}
dialog.is-picking{width:min(440px,calc(100vw - 24px));height:auto}dialog.is-picking header{padding:16px 20px}dialog.is-picking .subtitle{display:none}.source-picker{padding:20px}.source-picker h3{font-size:18px;font-weight:500;margin-bottom:16px}.source-options{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:3px}.source-option{display:flex;align-items:center;gap:10px;min-height:60px;padding:12px;background:#24292d;border:1px solid #495159;border-radius:6px;cursor:pointer}.source-option:hover{background:#2c3339}.source-option[data-checked=true]{background:#253641;border-color:var(--blue)}.source-option:focus-within{outline:2px solid var(--blue);outline-offset:2px}.source-option input{width:16px;height:16px;margin:0;accent-color:var(--blue)}.source-option strong{font-size:14px;white-space:nowrap;font-weight:500}.picker-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding-top:16px;margin-top:18px;border-top:1px solid var(--border)}#source-import{margin-right:auto}#source-notice{font-size:12px;color:var(--muted);margin-top:10px}#source-notice:empty{display:none}
#mini{position:fixed;right:16px;bottom:24px;width:300px;max-width:calc(100vw - 24px);padding:16px;background:#202427;border:1px solid var(--border);border-radius:9px;box-shadow:0 8px 28px #0008;z-index:2147483647;color:var(--text)}#mini h3{font-size:15px;font-weight:500}#mini-notice{font-size:12px;color:var(--muted);overflow-wrap:anywhere;max-height:100px;overflow:auto;margin:8px 0 12px}.mini-actions{display:flex;gap:8px}.mini-actions button{flex:1;font-size:12px}
@media(max-width:700px){dialog{width:calc(100vw - 16px);height:calc(100dvh - 24px);max-height:calc(100dvh - 24px);border-radius:8px}header{padding:12px}h2{font-size:17px}.subtitle{font-size:11px}.account{max-width:220px;font-size:11px}.workspace{padding:0 10px}.tabs{gap:2px}.tabs button{min-height:44px;padding:9px 10px;font-size:13px}.filter-form{flex-wrap:wrap;padding-top:10px}.fields{flex:1 1 100%;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}.form-actions{width:100%;gap:6px}.form-actions button{flex:1;min-height:40px;padding:6px}.selection{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.selection>label{grid-column:1}.selection-count{grid-column:2;margin:0;text-align:right;overflow-wrap:anywhere}.selection button{min-height:40px}.selection #start,.selection #automatic-start{flex:1 1 44%}.card{grid-template-columns:22px 96px minmax(0,1fr) 58px;gap:6px;padding:8px 6px;min-height:92px}.cover{width:96px;height:auto;aspect-ratio:460/215}.title-line a{font-size:13px}.info p{font-size:11px}.item-actions{flex-direction:column;gap:4px;align-items:flex-end}.item-actions button{min-height:36px;padding:4px 8px}.status{font-size:11px}.pagination{gap:4px}.pagination button{min-height:40px;padding:5px 8px}.pagination span{min-width:65px}footer{gap:6px;align-items:flex-start;padding:8px 0}.footer-meta{flex:0 1 90px}.footer-actions{flex:1 1 auto;min-width:0;flex-wrap:wrap;justify-content:flex-end}.footer-meta{font-size:11px}.footer-meta>span{display:none}.sync-info{max-width:140px;font-size:11px}#source-info{display:none}.footer-actions button{min-height:40px;padding:5px 8px;font-size:11px}.feedback #notice{max-height:40px;font-size:11px;line-height:18px}.task-progress{flex-wrap:wrap}.task-progress span{font-size:11px}.heading-row{gap:6px 10px}.background-line{font-size:11px}.text-button{min-height:40px;padding-inline:4px}.source-option{padding:10px;gap:6px}.picker-actions button{min-height:44px}#mini{right:12px;bottom:16px}}
@media(max-height:450px){dialog.is-picking header{padding:10px 16px}.source-picker{padding:12px}.source-picker h3{margin-bottom:8px}.source-option{min-height:44px}.picker-actions{margin-top:10px;padding-top:10px}}
dialog.is-picking{height:fit-content;min-height:0;max-height:calc(100dvh - 24px);overflow-y:auto}.is-picking .source-picker{flex-shrink:0}.is-picking .heading-row{flex-wrap:wrap}#mini .task-progress{flex-wrap:wrap}#mini .task-progress progress{flex:1 1 100%}#mini .task-progress .text-button{margin-left:auto}
.background-help{flex-shrink:0;margin:14px 20px 4px;padding:14px 16px;border:1px solid #bf934a;border-left:4px solid #e5b45f;border-radius:6px;background:#302a20;color:#ead7b4;font-size:12px;line-height:1.7;overflow-wrap:anywhere}.background-help strong{display:block;font-size:15px;color:#ffe1a6;margin-bottom:3px}.background-help-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.install-link{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:6px 13px;border:1px solid #e5b45f;border-radius:5px;background:#775821;color:#fff4d6;text-decoration:none;font-weight:600}.install-link:hover{background:#906b29;color:#fff}.needs-background{overflow-y:auto}#mini-background-install{display:block;font-size:12px;margin-top:8px;color:#ffe1a6}@media(max-width:700px){.background-help{margin:10px 12px 4px;padding:10px 12px}.background-help-actions>*{min-height:40px}.background-help strong{font-size:14px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
`;

  // src/config.ts
  var BACKGROUND_INSTALL_URL = "https://scriptcat.org/scripts/code/9383/Steam%20%E5%85%8D%E8%B4%B9%E5%85%A5%E5%BA%93%E5%8A%A9%E6%89%8B%20%C2%B7%20%E5%90%8E%E5%8F%B0%E4%BB%BB%E5%8A%A1.user.js";

  // src/ui/freepackages-panel.ts
  var FreePackagesPanel = class {
    root;
    dialog;
    filters = defaultFilters();
    selected = /* @__PURE__ */ new Set();
    limit = 50;
    view = { initializing: true, apps: [], head: null, busy: false, remote: false, notice: "正在打开…", activity: "", sourceIssue: false };
    actions;
    timer;
    focus = null;
    minimized = false;
    resumeFocus = null;
    scrollFrame = 0;
    choosing = false;
    filterSource;
    page = 1;
    pageSize = 50;
    rowsDataset;
    rowsSignature = "";
    filterDataset;
    filterSignature = "";
    filtered = [];
    constructor(doc, actions, standalone = false) {
      this.actions = actions;
      const host = doc.createElement("div");
      host.id = "steam-free-library";
      this.root = host.attachShadow({ mode: "open" });
      this.root.innerHTML = `<style>${panelStyles}      </style><dialog aria-labelledby="sfl-title"><header><div><div class="heading-row"><h2 id="sfl-title">免费入库</h2><span id="background-status" class="background-line" role="status"></span></div><p id="account" class="account"></p></div><div class="header-actions"><button id="minimize" title="缩小到侧边，后台任务继续" aria-label="缩小面板">−</button><button id="close" title="关闭面板，后台任务继续" aria-label="关闭面板">×</button></div></header>
      <section id="background-help" class="background-help" role="status" aria-live="polite" aria-labelledby="background-help-title" hidden><div><strong id="background-help-title">未检测到可用后台助手</strong><p id="background-help-message"></p><p>已安装？点击脚本猫图标 → 管理面板 → 启用「Steam 免费入库助手 · 后台任务」。页面脚本不能直接启用其他脚本。</p></div><div class="background-help-actions"><a id="background-install" class="install-link" href="${BACKGROUND_INSTALL_URL}" target="_blank" rel="noopener noreferrer">安装 / 更新后台助手</a><button id="background-recheck" type="button">重新检测</button></div></section>
      <section id="source-picker" class="source-picker" hidden aria-labelledby="source-title"><h3 id="source-title">选择数据源</h3><div class="source-options" role="group" aria-label="选择数据源"><label class="source-option" data-checked="true"><input type="radio" name="source" value="steamdb" checked><strong>SteamDB</strong></label><label class="source-option" data-checked="false"><input type="radio" name="source" value="guide"><strong>Steam 指南</strong></label></div><div class="picker-actions"><button id="source-import">导入记录</button><button id="source-cancel" hidden>返回列表</button><button id="source-confirm" class="primary"><span id="source-confirm-label">使用 SteamDB</span></button></div><p id="source-notice" role="status"></p></section><div id="workspace" class="workspace" hidden>
      <div id="tabs" class="tabs" role="group" aria-label="应用分类"></div><form class="filter-form"><div class="fields"><label><span class="sr-only">关键词</span><input id="query" type="search" placeholder="应用名称、AppID 或 SubID"></label><label><span class="sr-only">领取状态</span><select id="filter"><option value="related" hidden>可领取 · 与我相关</option><option value="ready">可领取 · 全部</option><option value="all">全部状态</option><option value="owned">已拥有 / 已领取</option><option value="pending">待核验</option><option value="error">异常 / 待核对</option></select></label></div><div class="form-actions"><button type="button" id="sync">手动同步</button><button type="button" id="check">核验已拥有</button><button type="button" id="details">补齐分类</button></div></form>
      <div class="feedback"><div id="progress-wrap" class="task-progress" hidden><progress id="progress" aria-label="任务进度"></progress><span id="progress-label"></span><button id="stop" class="text-button" hidden>取消任务</button></div><p id="notice" role="status" aria-live="polite"></p></div>
      <div id="source-help" class="source-help" hidden><span id="source-help-message">未取得来源清单，请先</span><span id="source-help-action"><a href="${FREEPACKAGES_URL}" target="_blank" rel="noopener noreferrer">打开 SteamDB 检查页面</a>后再点击“手动同步”。</span></div>
      <div class="selection"><label><input type="checkbox" id="all"> 全选本页</label><span id="selection" class="selection-count"></span><button id="start">领取选中</button><button id="automatic-start" class="primary">领取当前结果</button><button id="resume" hidden>继续上次队列</button><button id="pause" hidden>暂停</button></div>
      <div id="list" class="results-scroll" tabindex="0" aria-label="免费应用清单"></div>
      <nav class="pagination" aria-label="清单分页"><button id="first-page">首页</button><button id="prev-page">上一页</button><span id="page-info"></span><button id="next-page">下一页</button><button id="last-page">末页</button></nav><footer><div class="footer-meta"><span>v${"3.0.0"} · 免费许可不保证游戏数 +1</span><p class="sync-info"><a href="${FREEPACKAGES_URL}" target="_blank" rel="noopener noreferrer">SteamDB</a><span id="source-info"></span></p></div><div class="footer-actions"><button id="source-change">切换数据源</button><button id="import">导入记录</button><button id="export">导出记录</button><input id="import-file" type="file" accept=".json,application/json" hidden aria-label="导入记录文件"></div></footer></div></dialog><aside id="mini" hidden aria-label="免费入库任务"><h3 id="mini-title">免费入库</h3><a id="mini-background-install" href="${BACKGROUND_INSTALL_URL}" target="_blank" rel="noopener noreferrer" hidden>后台未连接：安装 / 更新助手</a><div id="mini-progress-wrap" class="task-progress"><progress id="mini-progress" aria-label="侧边任务进度"></progress><span id="mini-progress-label"></span><button id="mini-stop" class="text-button" hidden>取消任务</button></div><p id="mini-notice" role="status" aria-live="polite"></p><div class="mini-actions"><button id="restore">展开</button><button id="mini-dismiss" hidden>关闭</button></div></aside>`;
      doc.body.append(host);
      this.dialog = this.root.querySelector("dialog");
      if (standalone) {
        this.el("sfl-title").textContent = "免费入库";
        this.el("minimize").title = "缩小面板，本页任务继续；请保持执行标签页打开";
        this.el("close").title = "关闭面板，本页任务继续；关闭执行标签页会中断任务";
      }
      const bind = (id, fn) => {
        this.el(id).onclick = () => void this.perform(fn);
      };
      bind("close", () => this.close());
      bind("background-recheck", async () => {
        this.el("background-recheck").disabled = true;
        try {
          await actions.recheckBackground();
        } finally {
          this.el("background-recheck").disabled = false;
        }
      });
      const go = (page) => {
        this.page = page;
        this.el("list").scrollTop = 0;
        this.render(this.view);
      };
      bind("first-page", () => go(1));
      bind("prev-page", () => go(Math.max(1, this.page - 1)));
      bind("next-page", () => go(Math.min(Math.max(1, Math.ceil(this.current().length / this.pageSize)), this.page + 1)));
      bind("last-page", () => go(Math.max(1, Math.ceil(this.current().length / this.pageSize))));
      bind("sync", actions.sync);
      bind("source-change", () => {
        for (const radio of this.root.querySelectorAll("input[name=source]")) radio.checked = radio.value === this.view.source;
        this.updateSourceChoice();
        this.choosing = true;
        this.render(this.view);
        this.el("source-confirm").focus();
      });
      bind("source-cancel", () => {
        this.choosing = false;
        this.render(this.view);
      });
      bind("source-confirm", () => {
        this.choosing = false;
        return actions.chooseSource(this.root.querySelector("input[name=source]:checked").value);
      });
      bind("check", actions.check);
      bind("details", actions.details);
      bind("minimize", () => this.minimize());
      bind("restore", () => this.restore());
      bind("mini-stop", actions.stop);
      bind("mini-dismiss", () => this.close());
      bind("resume", actions.resume);
      bind("pause", actions.pause);
      bind("stop", actions.stop);
      bind("export", actions.export);
      bind("import", () => this.el("import-file").click());
      bind("source-import", () => this.el("import-file").click());
      this.el("import-file").onchange = () => {
        const input = this.el("import-file"), file = input.files?.[0];
        input.value = "";
        if (file) void this.perform(() => actions.importRecords(file));
      };
      bind("start", () => actions.claim([...this.selected], this.claimScope()));
      bind("automatic-start", () => actions.claim(this.current().filter((a) => a.status === "ready").map((a) => a.id), this.claimScope()));
      for (const radio of this.root.querySelectorAll("input[name=source]")) radio.onchange = () => this.updateSourceChoice();
      this.root.querySelector("form").onsubmit = (e) => e.preventDefault();
      this.el("query").oninput = () => {
        if (this.filtersLocked()) {
          this.el("query").value = this.filters.query;
          return;
        }
        clearTimeout(this.timer);
        this.timer = setTimeout(() => {
          this.timer = void 0;
          this.changeFilters();
        }, 150);
      };
      this.el("filter").onchange = () => this.changeFilters();
      this.el("all").onchange = () => {
        const checked = this.el("all").checked;
        for (const a of this.currentPageReady()) {
          if (checked) this.selected.add(a.id);
          else this.selected.delete(a.id);
        }
        this.render(this.view);
      };
      this.dialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        this.close();
      });
    }
    clearResults() {
      this.view = { ...this.view, apps: [], relatedApps: [] };
      this.selected.clear();
      this.limit = 50;
      this.page = 1;
      this.filters = defaultFilters(this.view.source);
      this.el("list").replaceChildren();
      this.el("list").scrollTop = 0;
      this.el("query").value = "";
      this.el("filter").value = this.filters.status;
    }
    updateSourceChoice() {
      const radios = this.root.querySelectorAll("input[name=source]");
      for (const radio of radios) radio.closest(".source-option").dataset.checked = String(radio.checked);
      const selected = [...radios].find((radio) => radio.checked)?.value;
      this.el("source-confirm-label").textContent = selected === "guide" ? "使用 Steam 指南" : "使用 SteamDB";
    }
    el(id) {
      return this.root.getElementById(id);
    }
    async perform(fn) {
      try {
        await fn();
      } catch (e) {
        const message = e instanceof Error ? e.message : "操作失败，请稍后重试。";
        this.actions.reportError?.(e);
        this.el("notice").textContent = message;
        this.el("source-notice").textContent = message;
      }
    }
    open() {
      if (this.minimized) {
        this.restore();
        return;
      }
      if (this.dialog.open)
        return;
      this.focus = document.activeElement;
      this.filters = defaultFilters(this.view.source);
      this.el("query").value = "";
      this.el("filter").value = this.filters.status;
      this.selected.clear();
      this.limit = 50;
      this.page = 1;
      this.dialog.showModal();
      this.el("close").focus();
    }
    minimize() {
      this.resumeFocus = this.root.activeElement;
      this.minimized = true;
      this.dialog.close();
      this.render(this.view);
      this.el("restore").focus();
    }
    restore() {
      this.minimized = false;
      this.el("mini").hidden = true;
      this.dialog.showModal();
      this.actions.refresh();
      if (this.resumeFocus?.isConnected) this.resumeFocus.focus();
      else this.el("minimize").focus();
    }
    close() {
      if (this.view.busy) {
        this.minimize();
        return;
      }
      this.minimized = false;
      this.el("mini").hidden = true;
      this.dialog.close();
      if (this.focus instanceof HTMLElement)
        this.focus.focus();
    }
    filtersLocked() {
      return Boolean(this.view.busy || this.view.remote || this.view.initializing || this.view.initialError);
    }
    resultsPending() {
      return Boolean(this.view.initializing);
    }
    changeFilters() {
      if (this.filtersLocked()) {
        this.el("query").value = this.filters.query;
        this.el("filter").value = this.filters.status;
        return;
      }
      clearTimeout(this.timer);
      this.timer = void 0;
      this.filters.query = this.el("query").value;
      this.filters.status = this.el("filter").value;
      this.selected.clear();
      this.limit = 50;
      this.page = 1;
      this.el("list").scrollTop = 0;
      this.render(this.view);
    }
    claimScope() {
      return this.view.source === "steamdb" && this.filters.status === "related" ? "related" : "all";
    }
    dataset() {
      return this.claimScope() === "related" ? this.view.relatedApps ?? [] : this.view.apps;
    }
    current() {
      const dataset = this.dataset(), signature = JSON.stringify(this.filters);
      if (dataset !== this.filterDataset || signature !== this.filterSignature) {
        this.filterDataset = dataset;
        this.filterSignature = signature;
        this.filtered = filterApps(dataset, this.filters);
      }
      return this.filtered;
    }
    currentPageReady() {
      return this.current().slice((this.page - 1) * this.pageSize, this.page * this.pageSize).filter((a) => a.status === "ready");
    }
    render(v) {
      this.view = v;
      const locked = this.filtersLocked();
      this.el("background-status").dataset.online = String(Boolean(v.backgroundOnline));
      const checked = v.backgroundChecked ?? !v.initializing;
      const needsBackground = Boolean(!v.standalone && checked && !v.backgroundOnline);
      this.el("background-status").textContent = v.standalone ? v.standaloneRemote ? "另一标签页执行中" : "本页运行 · 保持此页打开" : !checked ? "正在检测后台…" : v.backgroundOnline ? "后台助手在线" : v.backgroundHealth?.status === "incompatible" ? "后台版本不兼容" : "后台助手未就绪";
      this.el("background-help").hidden = !needsBackground;
      this.dialog.classList.toggle("needs-background", needsBackground);
      this.el("background-help-title").textContent = v.backgroundHealth?.title ?? "未检测到可用后台助手";
      this.el("background-help-message").textContent = v.backgroundHealth?.message ?? "请安装并启用配套后台脚本。无法仅凭心跳缺失判断是否未安装。";
      this.el("mini-background-install").hidden = !needsBackground;
      this.el("background-status").title = v.standalone ? "无需配套后台脚本。关闭面板后继续；刷新或关闭执行标签页会中断，重新打开后先核验再手动继续。每批 5 包，批间休息 15 秒。" : v.backgroundOnline ? "关闭面板或许可页面后任务继续；领取每批 5 包，批间休息 15 秒。" : "请安装并启用兼容的后台任务脚本。";
      if (locked) {
        if (this.timer) {
          this.filters.query = this.el("query").value;
          this.selected.clear();
          this.limit = 50;
          this.page = 1;
        }
        clearTimeout(this.timer);
        this.timer = void 0;
      }
      this.el("query").disabled = locked;
      this.el("filter").disabled = locked;
      for (const button of this.root.querySelectorAll("#tabs button")) button.disabled = locked;
      this.dialog.setAttribute("aria-busy", String(v.busy));
      this.el("mini").hidden = !this.minimized;
      const message = v.notice || v.ledger?.message || "正在读取…";
      this.el("mini-title").textContent = v.busy ? "免费入库 · 任务进行中" : "免费入库 · 任务已结束";
      this.el("mini-notice").textContent = message;
      this.el("mini-stop").hidden = !v.busy;
      this.el("mini-stop").textContent = "取消任务";
      this.el("mini-dismiss").hidden = v.busy;
      for (const prefix of ["", "mini-"]) {
        this.el(`${prefix}progress-wrap`).hidden = !v.busy;
        const pg = this.el(`${prefix}progress`), p = v.progress;
        const label = v.initializing ? "加载数据" : p?.label ?? ({ sync: "同步清单", details: "补齐全部分类", check: "核验已拥有", claim: "领取应用", import: "导入记录" }[v.activity] ?? "正在准备");
        let text = `${label}…`;
        if (p && p.total > 0) {
          pg.max = p.total;
          pg.value = p.done;
          const percent = Math.min(100, Math.floor(p.done / p.total * 100));
          text = p.unit === "bytes" ? `${label} ${percent}%` : `${label} ${p.done}/${p.total}${p.unit === "parts" ? " 分片" : ""} · ${percent}%`;
        } else {
          pg.removeAttribute("value");
          if (p?.unit === "bytes" && p.done > 0) text += ` 已读取 ${(p.done / 1024).toFixed(0)} KB`;
        }
        pg.setAttribute("aria-valuetext", text);
        this.el(`${prefix}progress-label`).textContent = text;
      }
      this.el("notice").setAttribute("aria-live", this.minimized ? "off" : "polite");
      if (this.minimized) return;
      const loading = Boolean(v.initializing || v.initialError);
      const picking = !loading && (this.choosing || !v.source);
      this.dialog.classList.toggle("is-picking", picking);
      this.el("account").hidden = picking;
      this.el("minimize").hidden = picking;
      this.el("source-picker").hidden = !picking;
      this.el("workspace").hidden = picking;
      this.el("source-confirm").disabled = v.busy || v.remote;
      this.el("source-import").disabled = v.busy || v.remote || !v.backgroundOnline || !v.ledger;
      for (const radio of this.root.querySelectorAll("input[name=source]")) radio.disabled = v.busy || v.remote;
      this.el("source-cancel").hidden = !v.source;
      this.el("source-change").disabled = v.busy || v.remote;
      this.el("source-notice").textContent = v.busy ? "正在准备所选数据源…" : "首次使用该来源自动同步；已有缓存则直接显示。";
      if (picking) return;
      if (v.source !== this.filterSource) {
        this.filterSource = v.source;
        this.filters = defaultFilters(v.source);
        this.el("filter").value = this.filters.status;
        this.selected.clear();
        this.limit = 50;
        this.page = 1;
      }
      const relatedOption = this.root.querySelector("option[value=related]");
      relatedOption.hidden = relatedOption.disabled = v.source !== "steamdb";
      const sourceName = v.source === "guide" ? "Steam 指南" : v.source === "steamdb" ? "SteamDB" : "待选择";
      const sourceLink = this.root.querySelector("footer .sync-info a");
      sourceLink.href = v.source === "guide" ? GUIDE_URL : FREEPACKAGES_URL;
      sourceLink.textContent = sourceName;
      const blocked = loading || v.busy || v.remote || !v.ledger || !v.source, cooling = (v.ledger?.cooldownUntil ?? 0) > Date.now();
      this.dialog.setAttribute("aria-busy", String(v.busy));
      this.el("account").textContent = v.ledger ? `${v.ledger.accountId} · ${v.ledger.country.toUpperCase()} · 来源：${sourceName}` : v.initializing ? "正在读取账号与来源…" : "请登录 Steam 商店";
      this.el("notice").textContent = v.initialError || (v.initializing ? "正在读取设置与本地缓存…" : v.notice || v.ledger?.message || "正在读取…");
      if (cooling)
        this.el("notice").textContent += ` 冷却至 ${new Date(v.ledger.cooldownUntil).toLocaleTimeString()}，请届时手动继续。`;
      this.el("source-help").hidden = !v.sourceIssue || v.source !== "steamdb";
      this.el("source-help-message").textContent = v.head ? "已保留上次同步数据。" : "";
      this.el("source-help-action").hidden = !["login", "challenge", "structure"].includes(v.sourceProblem?.code ?? "structure");
      this.el("details").hidden = false;
      this.el("account").title = this.el("account").textContent ?? "";
      this.el("source-info").textContent = v.head ? ` · 上次同步 ${new Date(v.head.syncedAt).toLocaleString()} · ${v.head.count} 包 / ${v.apps.filter((a) => a.id > 0).length} 应用` : " · 点击手动同步获取清单";
      for (const id of ["sync", "check", "details"])
        this.el(id).disabled = blocked || !v.backgroundOnline;
      this.el("sync").textContent = v.activity === "sync" ? "正在同步…" : "手动同步";
      this.el("check").textContent = v.activity === "check" ? "正在核验…" : "核验已拥有";
      this.el("pause").hidden = !v.busy || v.activity !== "claim";
      this.el("stop").hidden = !v.busy;
      this.el("stop").textContent = "取消任务";
      const tabs = this.el("tabs");
      tabs.replaceChildren();
      const base = filterApps(this.dataset(), { ...this.filters, kind: "all" }), counts = /* @__PURE__ */ new Map();
      for (const a of base)
        counts.set(a.kind, (counts.get(a.kind) || 0) + 1);
      for (const k of ["all", "game", "software", "dlc", "soundtrack", "video", "tool", "unknown"]) {
        const b = document.createElement("button");
        b.type = "button";
        b.disabled = locked;
        const count = k === "all" ? base.length : counts.get(k) || 0;
        b.textContent = `${KINDS[k]} (${count})`;
        b.setAttribute("aria-pressed", String(this.filters.kind === k));
        b.onclick = () => {
          if (this.filtersLocked()) return;
          this.filters.kind = k;
          this.selected.clear();
          this.limit = 50;
          this.page = 1;
          this.el("list").scrollTop = 0;
          this.render(this.view);
        };
        tabs.append(b);
      }
      const apps = this.current(), ready = apps.filter((a) => a.status === "ready");
      const pages = Math.max(1, Math.ceil(apps.length / this.pageSize));
      this.page = Math.min(this.page, pages);
      const pageReady = this.currentPageReady();
      const visible = new Set(ready.map((a) => a.id));
      for (const id of this.selected)
        if (!visible.has(id))
          this.selected.delete(id);
      this.el("selection").textContent = this.resultsPending() ? "正在准备结果…" : `已选 ${this.selected.size} · ${apps.length} 应用 / ${packageSelection(ready).length} 包`;
      this.el("start").disabled = blocked || !v.backgroundOnline || cooling || !this.selected.size;
      this.el("automatic-start").disabled = blocked || !v.backgroundOnline || cooling || !ready.length;
      this.el("resume").hidden = !v.ledger?.queue || v.ledger.queue.source !== v.source || v.ledger.run !== "paused" || v.ledger.queue.cursor >= v.ledger.queue.ids.length;
      this.el("resume").disabled = blocked || !v.backgroundOnline || cooling;
      this.el("start").textContent = `领取选中 (${this.selected.size})`;
      this.el("automatic-start").textContent = `领取当前结果 (${ready.length})`;
      const all = this.el("all");
      all.disabled = blocked || !pageReady.length;
      all.checked = Boolean(pageReady.length && pageReady.every((a) => this.selected.has(a.id)));
      all.indeterminate = Boolean(pageReady.some((a) => this.selected.has(a.id)) && !all.checked);
      this.el("export").disabled = blocked;
      this.el("import").disabled = blocked || !v.backgroundOnline;
      this.el("page-info").textContent = `${this.page} / ${pages} · ${apps.length} 项`;
      for (const id of ["first-page", "prev-page"]) this.el(id).disabled = this.page <= 1;
      for (const id of ["next-page", "last-page"]) this.el(id).disabled = this.page >= pages;
      const signature = JSON.stringify([this.filters, [...this.selected], this.page, blocked, cooling, this.resultsPending(), v.initialError, v.backgroundOnline]);
      if (this.rowsDataset === this.dataset() && this.rowsSignature === signature) return;
      this.rowsDataset = this.dataset();
      this.rowsSignature = signature;
      const list = this.el("list"), scroll = list.scrollTop;
      list.replaceChildren();
      list.setAttribute("aria-busy", String(this.resultsPending()));
      if (this.resultsPending()) {
        const wait = document.createElement("p");
        wait.className = "empty";
        wait.id = "results-loading";
        wait.textContent = "正在完成加载、核验或分类，请等待处理结束…";
        list.append(wait);
        return;
      }
      if (!apps.length) {
        const p = document.createElement("p");
        p.className = "empty";
        p.textContent = v.head ? `当前没有匹配的应用。可切换“全部状态”，或点击“补齐分类”。` : "尚未取得所选来源的清单，请查看上方提示。";
        list.append(p);
      }
      for (const a of apps.slice((this.page - 1) * this.pageSize, this.page * this.pageSize))
        list.append(this.row(a, blocked || cooling || !v.backgroundOnline));
      this.updateLoadStatus(apps.length);
      list.scrollTop = scroll;
    }
    updateLoadStatus(total) {
      let status = this.root.getElementById("load-status");
      if (!status) {
        status = document.createElement("p");
        status.id = "load-status";
        status.className = "load-status";
        this.el("list").append(status);
      }
      status.textContent = total > this.limit ? `已显示 ${this.limit}/${total} · 继续向下滚动加载` : total > 0 ? `已显示全部 ${total} 项` : "";
    }
    row(a, blocked) {
      const card = document.createElement("article");
      card.className = `card${this.selected.has(a.id) ? " selected" : ""}`;
      card.dataset.appid = String(a.id);
      const check = document.createElement("label");
      check.className = "check";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = this.selected.has(a.id);
      input.disabled = blocked || a.status !== "ready";
      input.setAttribute("aria-label", `选择 ${a.name}`);
      input.onchange = () => {
        if (input.checked)
          this.selected.add(a.id);
        else
          this.selected.delete(a.id);
        this.render(this.view);
      };
      check.append(input);
      const cover = document.createElement("div");
      cover.className = "cover";
      const placeholder = document.createElement("span");
      placeholder.textContent = "Steam";
      cover.append(placeholder);
      appendCover(cover, placeholder, a.id, a.cover);
      const info = document.createElement("div");
      info.className = "info";
      const title = document.createElement("div");
      title.className = "title-line";
      const link = document.createElement("a");
      link.textContent = a.name;
      link.href = a.id > 0 ? `https://store.steampowered.com/app/${a.id}/` : `https://steamdb.info/sub/${-a.id}/`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      title.append(link);
      info.append(title);
      info.title = [a.message, a.classification].filter(Boolean).join("\n");
      for (const text of [`${KINDS[a.kind]} · ${a.id > 0 ? `App ${a.id} · ` : ""}Sub ${a.packages.map((p) => p.subId).join(", ")}`]) {
        const p = document.createElement("p");
        p.textContent = text;
        p.title = text;
        info.append(p);
      }
      const actions = document.createElement("div");
      actions.className = "item-actions";
      const status = document.createElement("span");
      status.className = `status${a.status === "owned" ? " good" : ""}`;
      status.textContent = a.label;
      const claim = document.createElement("button");
      claim.textContent = "领取";
      claim.disabled = blocked || a.status !== "ready";
      claim.onclick = () => void this.perform(() => this.actions.claim([a.id], this.claimScope()));
      actions.append(status, claim);
      card.append(check, cover, info, actions);
      return card;
    }
  };

  // src/ui/store-entry.ts
  var PANEL_URL = "https://store.steampowered.com/account/licenses/#steam-free-library";
  var isLicensePage = (url) => url.hostname === "store.steampowered.com" && /^\/account\/licenses\/?$/.test(url.pathname);
  var handlers = /* @__PURE__ */ new WeakMap();
  var specialLabel = /^(?:特别栏目|特別欄目|特別專區|Special Sections)$/i;
  var siblingLabel = /^(?:浏览|瀏覽|推荐|推薦|分类|分類|畅玩方式|暢玩方式|Browse|Recommendations|Categories|Ways to Play)/i;
  function insertStoreEntry(doc, openPanel, options = {}) {
    if (new URL(doc.URL).hostname !== "store.steampowered.com") return 0;
    if (!handlers.has(doc)) doc.addEventListener("click", (event) => {
      const entry = event.target?.closest?.("a[data-sfl-store-entry],a[data-sfl-standalone-entry]");
      if (entry && isLicensePage(new URL(doc.URL)) && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        const attribute2 = entry.hasAttribute("data-sfl-standalone-entry") ? "data-sfl-standalone-entry" : "data-sfl-store-entry";
        const handler = handlers.get(doc)?.get(`${attribute2}:${entry.getAttribute(attribute2) ?? "true"}`);
        if (handler) {
          event.preventDefault();
          handler();
        }
      }
    });
    const entries = handlers.get(doc) ?? /* @__PURE__ */ new Map();
    const id = options.id ?? "true";
    const attribute = options.attribute ?? "data-sfl-store-entry";
    entries.set(`${attribute}:${id}`, openPanel);
    handlers.set(doc, entries);
    if ([...doc.querySelectorAll(`[${attribute}]`)].some((el) => el.getAttribute(attribute) === id)) return 0;
    for (const root of doc.querySelectorAll('[data-featuretarget="store-menu-v7"], #store_nav_area, #store_nav')) {
      const label = [...root.querySelectorAll("a,button,[role=button],span,div")].find((el) => specialLabel.test(el.textContent?.trim() ?? ""));
      if (!label) continue;
      const control = label.closest("a,button,[role=button]") ?? label;
      let target = control;
      while (target.parentElement && target.parentElement !== root) {
        if ([...target.parentElement.children].some((el) => el !== target && siblingLabel.test(el.textContent?.trim() ?? ""))) break;
        target = target.parentElement;
      }
      const entry = doc.createElement("a");
      entry.href = options.url ?? PANEL_URL;
      entry.setAttribute(attribute, id);
      entry.className = control.className;
      entry.style.cssText = "display:inline-flex;align-items:center;justify-content:center;align-self:stretch;padding:0 14px;white-space:nowrap;text-decoration:none;font:inherit;cursor:pointer;flex-shrink:0;";
      const computed = doc.defaultView?.getComputedStyle(control);
      if (computed?.color) entry.style.color = computed.color;
      if (computed?.font) entry.style.font = computed.font;
      entry.textContent = options.label ?? "免费入库";
      target.after(entry);
      return 1;
    }
    return 0;
  }
  function watchStoreEntry(doc, openPanel, options = {}) {
    if (new URL(doc.URL).hostname !== "store.steampowered.com") return () => {
    };
    insertStoreEntry(doc, openPanel, options);
    let scheduled2 = false;
    const observer = new MutationObserver(() => {
      if (scheduled2) return;
      scheduled2 = true;
      queueMicrotask(() => {
        scheduled2 = false;
        insertStoreEntry(doc, openPanel, options);
      });
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }

  // src/core/classification.ts
  var CLASSIFICATION_VERSION = 4;
  function classificationTargets(apps, cache2, now = Date.now()) {
    return apps.filter((a) => {
      if (a.id <= 0) return false;
      const detail = cache2[a.id];
      const stale = detail && detail.classificationVersion !== CLASSIFICATION_VERSION;
      if (detail?.blocked && !stale) return false;
      if (a.kind === "game") return Boolean(stale);
      if (a.kind !== "unknown") return false;
      return !detail || detail.blocked && stale || now - detail.fetchedAt > 36e5;
    });
  }
  async function completeClassification(targets, cache2, services) {
    let done = 0;
    try {
      for (const app of targets) {
        services.signal.throwIfAborted();
        services.assertAccount();
        let detail;
        try {
          detail = await services.read(app.id);
        } catch (error) {
          if (services.signal.aborted || error instanceof Error && /429/.test(error.message)) throw error;
          detail = { id: app.id, name: app.name, kind: "unknown", classificationVersion: CLASSIFICATION_VERSION, fetchedAt: Date.now(), error: error instanceof Error ? error.message : "应用信息读取失败，可稍后重试。" };
        }
        services.signal.throwIfAborted();
        services.assertAccount();
        cache2[app.id] = detail;
        await services.progress(++done, targets.length);
        if (done % 20 === 0) await services.save();
        if (done < targets.length) await services.wait();
      }
      return done;
    } finally {
      await services.save();
    }
  }

  // src/sources/guide-catalog.ts
  async function fetchGuideCatalog(country, signal, progress, request = fetch) {
    const guide = await fetchGuide(signal), reader = new PackageReader(country, signal, request), records = [];
    progress(0, guide.ids.length);
    for (const subId of guide.ids) {
      signal.throwIfAborted();
      let record2 = { subId, appIds: [], parents: [], relatedParents: [], name: `Sub ${subId}`, type: 0, claimable: false, reason: "包信息暂不可用，可手动同步重试。" };
      try {
        const url = new URL("https://store.steampowered.com/api/packagedetails");
        url.search = new URLSearchParams({ packageids: String(subId), cc: country, l: "schinese" }).toString();
        const data = (await reader.json(url))?.[subId];
        if (data?.success === true && typeof data.data?.name === "string" && Array.isArray(data.data.apps)) {
          const appIds = [...new Set(data.data.apps.map((a) => validSubId(a.id)).filter((id) => id !== void 0))];
          const paid = typeof data.data.price?.final === "number" && data.data.price.final > 0;
          record2 = { ...record2, name: data.data.name.slice(0, 500), appIds, claimable: !paid && appIds.length > 0, reason: paid ? "商店当前显示此包有价格，已暂停领取。" : appIds.length ? void 0 : record2.reason };
        }
      } catch (error) {
        if (signal.aborted || error instanceof MetadataRateLimit) throw error;
        record2.reason = error instanceof Error ? error.message : record2.reason;
      }
      signal.throwIfAborted();
      records.push(record2);
      progress(records.length, guide.ids.length);
      if (records.length < guide.ids.length) await new Promise((resolve) => setTimeout(resolve, 300));
    }
    return { source: "steam-guide", country, complete: true, fetchedAt: Date.now(), records };
  }

  // src/steam/licenses.ts
  function parseLicenses(doc, expectedAccountId) {
    const identity = accountIdentity(doc);
    if (identity?.accountId !== expectedAccountId) throw new Error("登录账号已变化或失效，请刷新页面。");
    const tables = [...doc.querySelectorAll(".account_table, #licenses_table, [data-license-table]")];
    const owned = /* @__PURE__ */ new Set();
    for (const table of tables) {
      for (const el of table.querySelectorAll("[data-packageid], [data-subid], a[href], [onclick]")) {
        for (const attr of ["data-packageid", "data-subid"]) {
          const id = validSubId(el.getAttribute(attr));
          if (id) owned.add(id);
        }
        for (const attr of ["href", "onclick"]) {
          const source = el.getAttribute(attr) ?? "";
          for (const match of source.matchAll(/\bRemoveFreeLicense\s*\(\s*['"]?(\d+)['"]?\s*[,)]/g)) {
            const id = validSubId(match[1]);
            if (id) owned.add(id);
          }
        }
      }
    }
    return { accountId: expectedAccountId, owned, readable: tables.length > 0 };
  }
  async function fetchLicenses(accountId, request = fetch, currentDocument = document) {
    const assertCurrentAccount = () => {
      if (accountIdentity(currentDocument)?.accountId !== accountId) throw new Error("当前页面账号已变化或未登录，请刷新后核验。");
    };
    assertCurrentAccount();
    const url = new URL("https://store.steampowered.com/dynamicstore/userdata/");
    url.searchParams.set("_", String(Date.now()));
    let packageError = "";
    try {
      const packagesResponse = await request(url.href, {
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(2e4)
      });
      if (!packagesResponse.ok) throw new Error(`已拥有包接口 HTTP ${packagesResponse.status}`);
      if (packagesResponse.url && new URL(packagesResponse.url).pathname.includes("/login")) throw new Error("已拥有包接口跳转登录页");
      const payload = await packagesResponse.json();
      if (!Array.isArray(payload?.rgOwnedPackages) || !payload.rgOwnedPackages.every((id) => typeof id === "number" && (id === 0 || validSubId(id)))) throw new Error("已拥有包列表格式异常");
      assertCurrentAccount();
      const ownedApps = Array.isArray(payload.rgOwnedApps) && payload.rgOwnedApps.every((id) => typeof id === "number" && (id === 0 || validSubId(id))) ? new Set(payload.rgOwnedApps.filter((id) => id !== 0)) : void 0;
      return { accountId, owned: new Set(payload.rgOwnedPackages.filter((id) => id !== 0)), readable: true, ownedApps };
    } catch (error) {
      assertCurrentAccount();
      packageError = error instanceof Error ? error.message : "已拥有包接口读取失败";
    }
    try {
      const response = await request("https://store.steampowered.com/account/licenses/", {
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(2e4)
      });
      if (!response.ok) throw new Error(`许可证页 HTTP ${response.status}`);
      if (response.url && new URL(response.url).pathname.includes("/login")) throw new Error("许可证页跳转登录页");
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      const snapshot = parseLicenses(doc, accountId);
      assertCurrentAccount();
      if (!snapshot.readable || !snapshot.owned.size) throw new Error("许可证页未提供可核验的 SubID");
      snapshot.warning = `${packageError}；当前仅核验页面中带明确 SubID 的条目。`;
      return snapshot;
    } catch (error) {
      assertCurrentAccount();
      throw new Error(`核验失败：${packageError}；${error instanceof Error ? error.message : "许可证页读取失败"}。未重新提交领取。`);
    }
  }

  // src/steam/app-metadata.ts
  async function readAppMetadata(id, country, signal, request = fetch) {
    const controller = new AbortController(), abort = () => controller.abort();
    signal.throwIfAborted();
    signal.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, 2e4);
    try {
      const url = new URL("https://store.steampowered.com/api/appdetails");
      url.search = new URLSearchParams({ appids: String(id), cc: country, l: "schinese" }).toString();
      const r = await request(url.href, { credentials: "same-origin", cache: "no-store", signal: controller.signal });
      if (r.status === 429)
        throw Error("Steam 分类读取限流（HTTP 429），请稍后继续补齐。");
      if (!r.ok)
        throw Error(`应用信息 HTTP ${r.status}`);
      const data = (await r.json())?.[id];
      if (data?.success !== true || !data.data)
        return { id, name: `App ${id}`, kind: "unknown", classificationVersion: CLASSIFICATION_VERSION, error: "Steam 未返回应用信息，可稍后补齐重试。", fetchedAt: Date.now() };
      const d = data.data;
      const kinds = { game: "game", application: "software", software: "software", dlc: "dlc", music: "soundtrack", soundtrack: "soundtrack", demo: "demo", tool: "tool", video: "video", movie: "video" };
      const steamType = typeof d.type === "string" ? d.type.toLowerCase() : "";
      return { id, name: typeof d.name === "string" ? d.name.slice(0, 500) : `App ${id}`, kind: kinds[steamType] ?? "unknown", cover: safeCover(d.header_image), requiredAppId: steamType === "dlc" && Number.isSafeInteger(Number(d.fullgame?.appid)) && Number(d.fullgame.appid) > 0 ? Number(d.fullgame.appid) : void 0, classificationVersion: CLASSIFICATION_VERSION, steamType, classificationSource: "steam-appdetails", blocked: steamType === "playtest", fetchedAt: Date.now(), error: kinds[steamType] ? void 0 : "应用类型暂不支持自动领取。" };
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
  }

  // src/steam/store-types.ts
  var TYPE_NAMES = { 0: "game", 1: "demo", 2: "mod", 3: "movie", 4: "dlc", 5: "guide", 6: "software", 7: "video", 8: "series", 9: "episode", 10: "hardware", 11: "music", 12: "beta", 13: "tool", 14: "advertising" };
  var KINDS2 = { 0: "game", 1: "demo", 2: "game", 3: "video", 4: "dlc", 6: "software", 7: "video", 8: "video", 9: "video", 11: "soundtrack", 13: "tool" };
  async function fetchStoreTypes(ids3, country, signal, request) {
    if (!ids3.length || ids3.length > 50 || !ids3.every((id) => Number.isSafeInteger(id) && id > 0)) throw Error("应用类型批次无效。");
    signal.throwIfAborted();
    const url = new URL("https://api.steampowered.com/IStoreBrowseService/GetItems/v1/");
    url.searchParams.set("input_json", JSON.stringify({ ids: ids3.map((appid) => ({ appid })), context: { language: "schinese", country_code: country.toUpperCase() }, data_request: { include_assets: true } }));
    let payload;
    if (request) {
      const response = await request(url.href, { credentials: "omit", signal });
      if (response.status === 429) throw Error("Steam 批量分类限流（HTTP 429），请稍后继续。");
      if (!response.ok) throw Error(`Steam 批量分类 HTTP ${response.status}`);
      payload = await response.json();
    } else {
      const task = GM.xmlHttpRequest({ method: "GET", url: url.href, anonymous: true, fetch: true, timeout: 2e4 });
      const abort = () => task.abort();
      signal.addEventListener("abort", abort, { once: true });
      try {
        const response = await task;
        signal.throwIfAborted();
        if (response.status === 429) throw Error("Steam 批量分类限流（HTTP 429），请稍后继续。");
        if (response.status !== 200 || new URL(response.finalUrl || url.href).origin !== url.origin) throw Error("Steam 批量分类接口不可用。");
        payload = JSON.parse(response.responseText);
      } finally {
        signal.removeEventListener("abort", abort);
      }
    }
    signal.throwIfAborted();
    const items = payload?.response?.store_items;
    if (!Array.isArray(items)) throw Error("Steam 批量分类格式异常。");
    const wanted = new Set(ids3), out = /* @__PURE__ */ new Map();
    for (const item of items) {
      if (item?.success !== 1 || item.item_type !== 0 || !wanted.has(item.id) || item.appid !== item.id || !Number.isInteger(item.type) || !Object.hasOwn(TYPE_NAMES, item.type) || typeof item.name !== "string" || !item.name.trim()) continue;
      const kind = KINDS2[item.type] ?? "unknown";
      let cover = coverFallback(item.id);
      const format = item.assets?.asset_url_format, header = item.assets?.header;
      if (typeof format === "string" && format.startsWith(`steam/apps/${item.id}/`) && typeof header === "string") {
        cover = safeCover(`https://shared.fastly.steamstatic.com/${format.replace("${FILENAME}", header)}`) ?? cover;
      }
      out.set(item.id, { id: item.id, name: item.name.slice(0, 500), kind, cover, classificationVersion: CLASSIFICATION_VERSION, steamType: TYPE_NAMES[item.type], classificationSource: "steam-storebrowse", fetchedAt: Date.now(), blocked: item.type === 12, error: kind === "unknown" ? "Steam 返回的应用类型暂不支持领取。" : void 0 });
    }
    return out;
  }
  var StoreTypeReader = class {
    batches = /* @__PURE__ */ new Map();
    positions;
    constructor(ids3, country, signal, wait) {
      this.ids = ids3;
      this.country = country;
      this.signal = signal;
      this.wait = wait;
      this.positions = new Map(ids3.map((id, i) => [id, i]));
    }
    ids;
    country;
    signal;
    wait;
    async read(id) {
      const position = this.positions.get(id);
      if (position === void 0) return;
      const batch = Math.floor(position / 50);
      let task = this.batches.get(batch);
      if (!task) {
        task = (async () => {
          if (this.batches.size) await this.wait();
          try {
            return await fetchStoreTypes(this.ids.slice(batch * 50, (batch + 1) * 50), this.country, this.signal);
          } catch (error) {
            if (this.signal.aborted || error instanceof Error && /429/.test(error.message)) throw error;
            return /* @__PURE__ */ new Map();
          }
        })();
        this.batches.set(batch, task);
      }
      return (await task).get(id);
    }
  };

  // src/background/transport.ts
  var backgroundFetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (new URL(url).origin !== "https://store.steampowered.com") throw Error("后台 Steam 请求地址不受支持。");
    init.signal?.throwIfAborted();
    const task = GM.xmlHttpRequest({
      method: init.method ?? "GET",
      url,
      headers: Object.fromEntries(new Headers(init.headers).entries()),
      data: init.body instanceof URLSearchParams ? init.body.toString() : init.body,
      anonymous: false,
      fetch: true,
      timeout: 2e4
    });
    const abort = () => task.abort();
    init.signal?.addEventListener("abort", abort, { once: true });
    try {
      const response = await task;
      init.signal?.throwIfAborted();
      const headers = new Headers();
      for (const line of (response.responseHeaders ?? "").split(/\r?\n/)) {
        const index = line.indexOf(":");
        if (index > 0) headers.append(line.slice(0, index).trim(), line.slice(index + 1).trim());
      }
      return {
        ok: response.status >= 200 && response.status < 300,
        status: response.status,
        url: response.finalUrl || url,
        headers,
        text: async () => response.responseText,
        json: async () => JSON.parse(response.responseText)
      };
    } finally {
      init.signal?.removeEventListener("abort", abort);
    }
  };

  // src/background/engine.ts
  var BackgroundEngine = class {
    lib;
    state;
    controller = new AbortController();
    control = "run";
    pendingProgress = Promise.resolve();
    services;
    store;
    job;
    constructor(store, job, services) {
      this.store = store;
      this.job = job;
      this.services = { request: backgroundFetch, wait: (ms) => new Promise((r) => setTimeout(r, ms)), log: async (message) => {
        await console.info(message, "info");
      }, ...services };
      this.state = taskState(job, "running", "后台任务开始…");
    }
    async update(message, progress) {
      this.state = { ...this.state, message, progress: progress ?? this.state.progress, updatedAt: Date.now() };
      await this.store.setValue(BG.state, this.state);
    }
    async save() {
      await this.store.setValue(ledgerKey(this.job.accountId, this.job.country), this.lib.ledger);
    }
    applyControl(command) {
      if (command?.id !== this.job.id || !["pause", "stop"].includes(command.action)) return;
      this.control = command.action;
      if (this.job.kind !== "claim") this.controller.abort();
    }
    async controls() {
      this.applyControl(await this.store.getValue(BG.control, null));
      return this.control;
    }
    async wait(ms) {
      for (let left = ms; left > 0; left -= 250) {
        if (await this.controls() !== "run") return;
        await this.services.wait(Math.min(250, left));
      }
    }
    async session() {
      const response = await this.services.request("https://store.steampowered.com/?l=english", { credentials: "same-origin", signal: AbortSignal.timeout(2e4) });
      if (!response.ok || response.url && new URL(response.url).origin !== "https://store.steampowered.com") throw Error("无法确认后台 Steam 登录状态，请刷新商店后重试。");
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      const session = readSession(doc, "");
      if (session.accountId !== this.job.accountId) throw Error("Steam 登录账号已变化，后台任务已暂停；未向新账号继续提交。");
      const cc = readStoreCountry(doc, "");
      if (!cc || cc.toLowerCase() !== this.job.country.toLowerCase()) throw Error("Steam 商店地区已变化或不可确认，请刷新页面后重试。");
      return { doc, session };
    }
    async verify() {
      const { doc } = await this.session();
      const snapshot = await fetchLicenses(this.job.accountId, this.services.request, doc);
      if (!snapshot.ownedApps) throw Error("无法完整读取已拥有应用，后台领取已暂停。");
      this.lib.setOwnership(snapshot.owned, snapshot.ownedApps);
      await this.store.setValue(`sfl:fp:owned:v3:${this.job.accountId}`, { accountId: this.job.accountId, packages: [...snapshot.owned], apps: [...snapshot.ownedApps], at: Date.now() });
      return snapshot;
    }
    async run() {
      await this.update("后台正在读取任务缓存…");
      try {
        const ledger = await loadLedger(this.store, this.job.accountId, this.job.country);
        this.lib = new FreeLibrary(ledger, this.job.source);
        const [catalog, details] = await Promise.all([
          this.job.kind === "check" ? null : loadCatalog(this.store, this.job.accountId, this.job.country, this.job.source),
          ["check", "import"].includes(this.job.kind) ? {} : this.store.getValue(`${DETAIL_KEY}:${this.job.country}`, {})
        ]);
        this.lib.details = details;
        if (catalog) this.lib.setCatalog(catalog.records, catalog.head);
        if (await this.controls() !== "run") return;
        await this.session();
        if (this.job.kind === "claim") await this.claim();
        else if (this.job.kind === "import") await this.importRecords();
        else if (this.job.kind === "sync") await this.sync();
        else if (this.job.kind === "details") {
          await this.verify();
          await this.details(this.job.scope);
        } else {
          const snapshot = await this.verify();
          await this.update(`后台核验完成：${snapshot.owned.size} 个包。`);
        }
        if (this.control === "run" && this.state.status === "running") this.state.status = "completed";
      } catch (error) {
        await this.pendingProgress.catch(() => {
        });
        this.state.status = this.job.kind === "claim" ? "paused" : "error";
        const message = error instanceof Error ? error.message : "后台请求失败，请检查脚本猫权限。";
        this.state.message = message;
        if (error instanceof FreePackagesError) {
          this.state.sourceProblem = { code: error.code, message };
          if (error.code === "rate-limit" && this.lib) this.lib.ledger.cooldownUntil = Date.now() + (error.retryAfterMs ?? 3e5);
        }
        await this.services.log(`任务 ${this.job.kind} 暂停：${message}`);
      } finally {
        await this.pendingProgress.catch(() => {
        });
        if (this.control !== "run") {
          this.state.status = this.control === "stop" ? "stopped" : "paused";
          this.state.message = this.control === "stop" ? "后台任务已停止；已提交请求的回执已保留。" : "后台任务已暂停；已保存断点，可手动继续。";
        }
        if (this.lib) {
          if (this.control === "stop" && this.job.kind === "claim") delete this.lib.ledger.queue;
          this.lib.ledger.run = this.lib.ledger.queue ? "paused" : this.state.status === "completed" ? "idle" : this.state.status === "stopped" ? "stopped" : "paused";
          this.lib.ledger.message = this.state.message;
          this.state.cooldownUntil = this.lib.ledger.cooldownUntil;
          await this.save();
        }
        await this.update(this.state.message);
      }
    }
    async importRecords() {
      if (!importKeyValid(this.job.importKey)) throw Error("导入任务缺少有效文件。");
      const raw = await this.store.getValue(this.job.importKey, null);
      const backup = parseBackup(raw, this.job.accountId, this.job.country);
      await this.update("后台正在校验并合并导入记录…", { done: 0, total: 1, label: "导入记录" });
      const previous = this.lib.head;
      const result = await applyBackup(
        this.store,
        { ledger: this.lib.ledger, head: this.lib.head, records: this.lib.records },
        backup,
        this.job.source,
        this.controller.signal,
        // ScriptCat supports this API; the bundled older Tampermonkey types omit it.
        (values) => GM.setValues(values)
      );
      this.lib.ledger = result.ledger;
      if (result.head) this.lib.setCatalog(result.records, result.head);
      if (previous && result.head !== previous) for (let i = 0; i < previous.parts; i++) await GM.deleteValue(`sfl:fp:part:v3:${previous.revision}:${i}`).catch(() => {
      });
      await this.update(result.message, { done: 1, total: 1, label: "导入完成" });
    }
    async sync() {
      const signal = this.controller.signal;
      let last = 0;
      const progress = (p) => {
        if (Date.now() - last < 350 && p.done !== p.total) return;
        last = Date.now();
        this.pendingProgress = this.pendingProgress.then(() => this.update(`后台${p.label}…`, p));
      };
      await this.update("后台正在同步来源，关闭面板后仍会继续…", { done: 0, total: 0, label: "读取清单" });
      const snapshot = this.job.source === "guide" ? await fetchGuideCatalog(this.job.country, signal, (done, total) => progress({ done, total, label: "读取指南包信息" }), this.services.request) : await fetchFreePackages(this.job.country, signal, (p) => progress({ done: p.loaded, total: p.total ?? 0, label: p.stage === "parse" ? "解析清单" : "读取清单", unit: "bytes" }));
      await this.pendingProgress;
      signal.throwIfAborted();
      await this.verify();
      const previous = this.lib.head ? { head: this.lib.head, records: this.lib.records } : null;
      const head = await publishCatalog(this.store, this.job.accountId, snapshot, previous, signal);
      this.lib.setCatalog(snapshot.records, head);
      await this.save();
      if (previous) for (let i = 0; i < previous.head.parts; i++) await GM.deleteValue(`sfl:fp:part:v3:${previous.head.revision}:${i}`).catch(() => {
      });
      await this.update(`后台同步完成：${snapshot.records.length} 个包；清单已保存。`, { done: 1, total: 1, label: "清单已保存" });
      if (this.job.source === "guide" || this.job.scope === "related") {
        try {
          await this.details(this.job.scope);
        } catch (error) {
          if (signal.aborted) throw error;
          await this.update(`清单已同步；分类补齐暂停：${error instanceof Error ? error.message : "读取失败"}。可手动继续补齐。`);
        }
      }
    }
    async details(scope) {
      if (!this.lib.head) throw Error("请先手动同步清单。");
      const signal = this.controller.signal;
      const targets = classificationTargets(this.lib.views(scope).filter((a) => scope !== "related" || a.classificationEligible), this.lib.details);
      const types = new StoreTypeReader(targets.map((a) => a.id), this.job.country, signal, () => this.wait(500));
      let usedAppDetails = false, lastProgress = 0;
      const done = await completeClassification(targets, this.lib.details, {
        signal,
        read: async (id) => {
          usedAppDetails = false;
          const typed = await types.read(id);
          if (typed && typed.kind !== "dlc") return typed;
          usedAppDetails = true;
          const detail = await readAppMetadata(id, this.job.country, signal, this.services.request);
          if (!typed && detail.kind === "game") return { ...detail, kind: "unknown", error: "细分类接口暂未返回可靠类型，请稍后补齐。" };
          if (typed?.kind === "dlc" && detail.kind !== "dlc") return { ...detail, kind: "unknown", error: "DLC 本体要求暂未完整返回，已暂停领取。" };
          return detail;
        },
        assertAccount: () => signal.throwIfAborted(),
        save: () => this.store.setValue(`${DETAIL_KEY}:${this.job.country}`, this.lib.details),
        wait: async () => {
          await this.wait(usedAppDetails ? 500 : 0);
          signal.throwIfAborted();
        },
        progress: async (done2, total) => {
          if (done2 !== total && done2 !== 1 && Date.now() - lastProgress < 500) return;
          await this.update(`后台补齐分类 ${done2}/${total}；每 20 项保存，可取消后继续。`, { done: done2, total, label: "补齐分类" });
          lastProgress = Date.now();
        }
      });
      await this.pendingProgress;
      await this.update(`后台处理完成：本轮补齐 ${done} 项分类。`, { done, total: targets.length, label: "分类处理完成" });
    }
    async claim() {
      if (!this.lib.head) throw Error("请先手动同步所选来源清单。");
      if (this.lib.ledger.cooldownUntil > Date.now()) throw Error("Steam 仍在冷却中，请冷却结束后手动继续。");
      await this.verify();
      const wanted = new Set(this.job.appIds ?? []);
      const queue = this.job.resume ? this.lib.ledger.queue : void 0;
      if (this.job.resume && !queue) throw Error("没有可继续的队列。");
      if (queue && queue.source !== this.job.source) throw Error("队列来源不同或属于旧版本，请重新选择领取范围。");
      const scope = queue?.scope ?? this.job.scope;
      const tasks = queue?.ids ?? packageSelection(this.lib.views(scope).filter((a) => wanted.has(a.id)));
      this.lib.ledger.queue = queue ?? { ids: tasks, cursor: 0, scope, source: this.job.source };
      this.lib.ledger.run = "running";
      let success = 0, failed = 0, unverified = 0, consecutiveFailures = 0, pauseReason = "";
      const q = this.lib.ledger.queue;
      while (q.cursor < tasks.length && await this.controls() === "run") {
        await this.verify();
        const batchEnd = Math.min(tasks.length, q.cursor + CLAIM_BATCH_SIZE);
        const accepted = [];
        await this.services.log(`领取批次 ${Math.floor(q.cursor / CLAIM_BATCH_SIZE) + 1}，最多 ${CLAIM_BATCH_SIZE} 个包。`);
        while (q.cursor < batchEnd && await this.controls() === "run") {
          const index = q.cursor, subId = tasks[index], p = this.lib.packages.get(subId);
          const before = this.lib.ledger.receipts[subId];
          if (!p || !p.appIds.length || this.lib.ownedPackages.has(subId) || p.appIds.every((id) => this.lib.ownedApps.has(id)) || scope === "related" && !isRelatedPackage(p, this.lib.ownedApps) || p.claimable === false || !p.parents.every((id) => this.lib.ownedApps.has(id)) || p.appIds.some((id) => this.lib.details[id]?.requiredAppId && !this.lib.ownedApps.has(this.lib.details[id].requiredAppId)) || before && before.status !== "retry" || (before?.attempts ?? 0) >= 3) {
            q.cursor++;
            await this.save();
            continue;
          }
          const { session } = await this.session();
          if (await this.controls() !== "run") break;
          this.lib.ledger.receipts[subId] = { status: "pending", attempts: (before?.attempts ?? 0) + 1, at: Date.now(), message: "后台已提交请求；中断后先核验，不自动重发。" };
          await this.save();
          await this.update(`后台领取 ${index + 1}/${tasks.length} · 每批 ${CLAIM_BATCH_SIZE} 包`, { done: index, total: tasks.length, label: "分批领取" });
          const result = await claimFreeLicense(subId, session, this.services.request);
          const receipt = this.lib.ledger.receipts[subId];
          receipt.message = result.message;
          receipt.status = result.kind === "accepted" ? "pending" : ["rate-limit", "auth"].includes(result.kind) ? "retry" : result.kind;
          if (result.kind === "rate-limit") this.lib.ledger.cooldownUntil = Date.now() + (result.retryAfterMs ?? 36e5);
          q.cursor = ["rate-limit", "auth"].includes(result.kind) ? index : index + 1;
          if (result.kind === "accepted") {
            accepted.push(subId);
            consecutiveFailures = 0;
          } else if (result.kind === "owned") {
            this.lib.ownedPackages.add(subId);
            this.lib.expandOwned();
            consecutiveFailures = 0;
          } else {
            failed++;
            consecutiveFailures++;
          }
          await this.save();
          if (["rate-limit", "auth"].includes(result.kind) || consecutiveFailures >= 3) {
            pauseReason = `Sub ${subId}：${result.message}`;
            if (!["rate-limit", "auth"].includes(result.kind)) pauseReason = `连续 3 项异常，${pauseReason}`;
            await this.services.log(`领取暂停，${pauseReason}`);
            this.state.status = "paused";
            break;
          }
          if (!["accepted", "owned"].includes(result.kind)) {
            await this.services.log(`已跳过 Sub ${subId}：${result.message}`);
            await this.update(`已跳过 Sub ${subId}：${result.message}`, { done: q.cursor, total: tasks.length, label: "分批领取" });
          }
          if (q.cursor < batchEnd) await this.wait(3e3 + Math.floor(Math.random() * 2001));
        }
        if (accepted.length) {
          await this.verify();
          for (const subId of accepted) {
            if (this.lib.ownedPackages.has(subId)) success++;
            else {
              this.lib.ledger.receipts[subId].message = "Steam 已接受，暂未核验；请稍后核验，未自动重发。";
              unverified++;
            }
          }
        }
        await this.save();
        await this.update(`已处理 ${q.cursor}/${tasks.length} · 成功 ${success} · 异常 ${failed}`, { done: q.cursor, total: tasks.length, label: "分批领取" });
        if (this.state.status === "paused") break;
        if (q.cursor < tasks.length && await this.controls() === "run") {
          await this.update(`本批完成，休息 ${CLAIM_BATCH_DELAY / 1e3} 秒后处理下一批…`);
          await this.wait(CLAIM_BATCH_DELAY);
        }
      }
      if (q.cursor >= tasks.length) delete this.lib.ledger.queue;
      await this.update(`${this.state.status === "paused" ? "队列已暂停" : "本轮结束"}：已处理 ${q.cursor}/${tasks.length}，成功 ${success}，异常 ${failed}${unverified ? `，待核验 ${unverified}` : ""}。${pauseReason ? `原因：${pauseReason}` : ""}`, { done: q.cursor, total: tasks.length, label: "分批领取" });
    }
  };

  // src/runtime/page-runtime.ts
  var PAGE_EXECUTION_LOCK = "sfl:standalone:execution:v1";
  var pageMessage = (message) => message.replaceAll("后台", "本页");
  var pageFetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (new URL(url).origin !== "https://store.steampowered.com") throw Error("本页 Steam 请求地址不受支持。");
    const response = await fetch(input, { ...init, credentials: "same-origin", cache: "no-store" });
    if (response.url && new URL(response.url).origin !== "https://store.steampowered.com") throw Error("Steam 登录状态需要确认，请刷新商店后重试。");
    return response;
  };
  var PageRuntime = class {
    instance = crypto.randomUUID();
    engine;
    taskStore;
    store;
    locks;
    request;
    constructor(store, locks = navigator.locks, request = pageFetch) {
      this.store = store;
      this.locks = locks;
      this.request = request;
      this.taskStore = {
        getValue: (key, fallback) => store.getValue(key, fallback),
        setValue: (key, value) => {
          if (value && typeof value === "object" && "message" in value && typeof value.message === "string") {
            value = { ...value, message: pageMessage(value.message) };
          }
          return store.setValue(key, value);
        }
      };
    }
    owns(id) {
      return Boolean(id && this.engine?.job.id === id);
    }
    applyControl(control) {
      this.engine?.applyControl(control);
    }
    async recoverLocked() {
      const previous = await this.store.getValue(BG.state, null);
      if (!previous || !isTaskActive(previous)) return;
      const message = "执行标签页已关闭或刷新，任务已中断；请先核验，再手动继续。未自动重发请求。";
      const key = ledgerKey(previous.accountId, previous.country);
      const ledger = await this.store.getValue(key, null);
      if (ledger) await this.store.setValue(key, { ...ledger, run: "paused", message });
      await this.store.setValue(BG.state, { ...previous, status: "interrupted", message, updatedAt: Date.now() });
      const job = await this.store.getValue(BG.request, null);
      if (job?.id === previous.id && job.kind === "import" && importKeyValid(job.importKey)) await GM.deleteValue(job.importKey);
    }
    /** A held Web Lock, rather than timers/heartbeats, identifies a live executor. */
    async recover() {
      if (!this.locks) throw Error("浏览器不支持任务互斥，请更新浏览器。");
      if (!isTaskActive(await this.store.getValue(BG.state, null))) return;
      await this.locks.request(PAGE_EXECUTION_LOCK, { ifAvailable: true }, async (lock) => {
        if (lock) await this.recoverLocked();
      });
    }
    async submit(task) {
      if (!this.locks) throw Error("浏览器不支持任务互斥，请更新浏览器。");
      if (!/^7656\d{13}$/.test(task.accountId) || !/^[a-z]{2}$/.test(task.country) || !["steamdb", "guide"].includes(task.source) || !["sync", "check", "details", "claim", "import"].includes(task.kind) || !["all", "related"].includes(task.scope) || task.kind === "import" && !importKeyValid(task.importKey) || task.appIds && (task.appIds.length > 2e5 || !task.appIds.every((id) => Number.isSafeInteger(id) && id > 0))) throw Error("本页任务参数无效。");
      return new Promise((resolve, reject) => {
        let accepted = false;
        const execution = this.locks.request(PAGE_EXECUTION_LOCK, { ifAvailable: true }, async (lock) => {
          if (!lock) throw Error("另一标签页正在执行单脚本任务，请等待完成或先取消任务。");
          await this.recoverLocked();
          const job = { ...task, id: crypto.randomUUID(), worker: this.instance, issuedAt: Date.now() };
          const state = taskState(job, "queued", "任务已在本页启动；请保持此标签页打开。");
          await this.store.setValue(BG.request, job);
          await this.store.setValue(BG.state, state);
          this.engine = new BackgroundEngine(this.taskStore, job, {
            request: this.request,
            wait: (ms) => new Promise((r) => setTimeout(r, ms)),
            log: async (message) => {
              console.info("[免费入库·单脚本]", pageMessage(message));
            }
          });
          accepted = true;
          resolve(state);
          try {
            await this.engine.run();
          } catch (error) {
            await this.store.setValue(BG.state, taskState(job, "error", error instanceof Error ? error.message : "本页任务失败。"));
          } finally {
            this.engine = void 0;
            if (job.kind === "import" && importKeyValid(job.importKey)) await GM.deleteValue(job.importKey);
          }
        });
        void execution.catch((error) => {
          if (!accepted) reject(error);
          else console.error("[免费入库·单脚本] 任务结束时保存失败", error);
        });
      });
    }
  };

  // src/main.ts
  async function boot() {
    if (location.hostname !== "store.steampowered.com") return;
    const store = { getValue: (k, d) => GM.getValue(k, d), setValue: (k, v) => GM.setValue(k, v) };
    const standalone = true;
    const runtime = true ? new PageRuntime(store) : null;
    const panelHash = "#steam-free-library";
    const panelUrl = PANEL_URL;
    let panel, lib, source = null;
    let state = null, heartbeat = null, backgroundChecked = false;
    let initializing = false, error = "", notice = "", listening = false, opening = false, submitting = false;
    let apps = [], relatedApps = [];
    let loadChain = Promise.resolve();
    let renderTimer;
    let terminalId = "", activeBefore = false;
    const matching = () => state?.accountId === lib?.ledger.accountId && state?.country === lib?.ledger.country;
    const active = () => isTaskActive(state);
    function render() {
      if (!panel) return;
      const own = matching(), running2 = Boolean(active() || submitting), online = runtime ? Boolean(navigator.locks) : heartbeatOnline(heartbeat);
      const message = error || notice || (own ? state?.message : "") || lib?.ledger.message || "请选择数据源，不会自动领取。";
      panel.render({
        apps,
        relatedApps,
        source,
        head: lib?.head ?? null,
        ledger: lib?.ledger,
        busy: running2,
        standalone,
        standaloneRemote: Boolean(runtime && active() && !runtime.owns(state?.id)),
        remote: running2 && !own,
        notice: runtime ? pageMessage(message) : message,
        activity: running2 && state ? state.kind : "",
        initializing,
        initialError: error,
        sourceIssue: Boolean(own && state?.sourceProblem),
        sourceProblem: own ? state?.sourceProblem : void 0,
        progress: own ? state?.progress : void 0,
        backgroundOnline: online,
        backgroundChecked,
        backgroundHealth: backgroundHealth(heartbeat)
      });
    }
    async function readState() {
      if (runtime) await runtime.recover();
      [state, heartbeat] = await Promise.all([store.getValue(BG.state, null), store.getValue(BG.heartbeat, null)]);
      backgroundChecked = true;
      if (matching() && lib) {
        if (active()) lib.ledger.run = "running";
        else if (state?.status === "paused" || state?.status === "interrupted") lib.ledger.run = "paused";
      }
    }
    async function load() {
      const id = readSession(document, document.cookie).accountId;
      const cc = readStoreCountry(document, document.cookie)?.toLowerCase();
      if (!cc) throw Error("当前页面无法确认商店地区，请刷新 Steam 商店后重试。");
      const chosen = await store.getValue(sourcePreferenceKey(id), null);
      source = chosen === "guide" || chosen === "steamdb" ? chosen : null;
      const next = new FreeLibrary(await loadLedger(store, id, cc), source ?? "steamdb");
      const [catalog, details, owned] = await Promise.all([
        source ? loadCatalog(store, id, cc, source) : null,
        store.getValue(`${DETAIL_KEY}:${cc}`, {}),
        store.getValue(`sfl:fp:owned:v3:${id}`, null)
      ]);
      next.details = details;
      if (catalog) next.setCatalog(catalog.records, catalog.head);
      if (owned?.accountId === id && Array.isArray(owned.packages) && Array.isArray(owned.apps)) next.setOwnership(new Set(owned.packages), new Set(owned.apps));
      lib = next;
      await readState();
      apps = next.views();
      relatedApps = source === "steamdb" ? next.views("related") : [];
    }
    async function refreshState() {
      if (!panel) return;
      await readState();
      if (state && !isTaskActive(state) && terminalId !== `${state.id}:${state.status}`) {
        terminalId = `${state.id}:${state.status}`;
        loadChain = loadChain.then(load).catch((e) => {
          error = e instanceof Error ? e.message : "读取缓存失败";
        });
        await loadChain;
      }
      activeBefore = Boolean(active());
      render();
    }
    async function listen() {
      if (listening) return;
      listening = true;
      await GM.addValueChangeListener(BG.state, () => {
        clearTimeout(renderTimer);
        renderTimer = setTimeout(() => {
          void refreshState().catch(report);
        }, 150);
      });
      if (!runtime) await GM.addValueChangeListener(BG.heartbeat, (_key, _old, value) => {
        heartbeat = value;
        backgroundChecked = true;
        render();
      });
      if (runtime) await GM.addValueChangeListener(BG.control, (_key, _old, value) => runtime.applyControl(value));
      setInterval(() => {
        if (panel?.dialog.open || panel?.minimized || activeBefore) void refreshState().catch(report);
      }, 5e3);
    }
    function report(e) {
      notice = e instanceof Error ? e.message : "任务状态读取失败";
      render();
    }
    async function task(kind, appIds, scope = "all", resume = false, importing) {
      if (!lib || !source && !importing) throw Error("请先选择数据源。");
      if (submitting) throw Error("正在提交任务，请等待。");
      if (!navigator.locks) throw Error("浏览器不支持任务互斥，请更新 Edge。");
      const identity = readSession(document, document.cookie).accountId;
      if (identity !== lib.ledger.accountId) throw Error("Steam 账号已变化，请刷新后重试。");
      const accountId = lib.ledger.accountId, country = lib.ledger.country, sourceId = importing?.source ?? source;
      submitting = true;
      notice = runtime ? "正在启动本页任务…" : "正在提交后台任务…";
      render();
      try {
        await navigator.locks.request(runtime ? "sfl:standalone:submit:v1" : "sfl:background:submit:v1", async () => {
          const request = { accountId, country, source: sourceId, kind, appIds, scope, resume, importKey: importing?.key };
          state = runtime ? await runtime.submit(request) : await submitTask(store, request);
        });
        notice = "";
        error = "";
        await readState();
      } catch (e) {
        notice = e instanceof Error ? e.message : "任务启动失败，请重试。";
        throw e;
      } finally {
        submitting = false;
        render();
      }
    }
    async function importRecords(file) {
      if (!lib) throw Error("无法确认 Steam 账号，请刷新后重试。");
      if (active() || submitting) throw Error("请先结束当前后台任务。");
      if (file.size > 64 * 1024 * 1024) throw Error("导入文件超过 64 MiB，请选择较小的导出文件。");
      let data;
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw Error("无法解析 JSON，请选择本脚本导出的记录文件。");
      }
      const parsed = parseBackup(data, lib.ledger.accountId, lib.ledger.country);
      const checked = panel?.root.querySelector("input[name=source]:checked")?.value;
      const importSource = parsed.source ?? source ?? (checked === "guide" ? "guide" : "steamdb");
      if (!source) {
        await store.setValue(sourcePreferenceKey(lib.ledger.accountId), importSource);
        await load();
        panel.clearResults();
      }
      panel.choosing = false;
      const key = `sfl:import:v1:${crypto.randomUUID()}`;
      await store.setValue(key, data);
      try {
        await task("import", void 0, "all", false, { key, source: importSource });
      } catch (error2) {
        await GM.deleteValue(key).catch(() => {
        });
        throw error2;
      }
    }
    async function command(action) {
      await readState();
      if (!state || !isTaskActive(state)) return;
      await store.setValue(BG.control, { id: state.id, action });
      notice = action === "pause" ? "已发送暂停指令；当前请求结束并核验后暂停。" : "已发送停止指令；已提交请求仍会完成核验。";
      render();
    }
    async function chooseSource(chosen) {
      if (!lib || !["guide", "steamdb"].includes(chosen)) throw Error("无效数据源。");
      await readState();
      if (active() || submitting) throw Error("后台任务正在运行，请结束后切换来源。");
      await store.setValue(sourcePreferenceKey(lib.ledger.accountId), chosen);
      await load();
      panel.clearResults();
      const cached = Boolean(lib.head);
      notice = cached ? "已加载此来源缓存；需要更新时请点击“手动同步”。" : "首次使用此来源，正在启动后台同步…";
      render();
      if (!cached) await task("sync", void 0, chosen === "steamdb" ? "related" : "all");
    }
    async function open() {
      if (!isLicensePage(new URL(location.href))) {
        location.assign(panelUrl);
        return;
      }
      if (opening) return;
      if (panel?.dialog.open || panel?.minimized) {
        panel.open();
        return;
      }
      opening = true;
      if (!panel) panel = new FreePackagesPanel(document, {
        reportError: report,
        recheckBackground: async () => {
          await readState();
          render();
        },
        sync: () => task("sync", void 0, panel?.claimScope() ?? "all"),
        check: () => task("check"),
        details: () => task("details", void 0, panel?.claimScope() ?? "all"),
        claim: (ids3, scope) => task("claim", ids3, scope),
        resume: () => task("claim", void 0, "all", true),
        chooseSource,
        pause: () => {
          void command("pause").catch(report);
        },
        stop: () => {
          void command("stop").catch(report);
        },
        refresh: render,
        importRecords,
        export: () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify({ format: BACKUP_FORMAT, schema: 1, source, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), head: lib?.head, records: lib?.records, ledger: lib?.ledger }, null, 2)], { type: "application/json" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = `steam-freepackages-${Date.now()}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1e3);
        }
      }, standalone);
      initializing = true;
      error = "";
      notice = "";
      render();
      panel.open();
      try {
        await load();
        await listen();
        if (!matching()) notice = "已加载本地缓存；同步和核验需手动执行。";
      } catch (e) {
        error = e instanceof Error ? e.message : "读取缓存失败，请刷新重试。";
      } finally {
        initializing = false;
        opening = false;
        render();
      }
    }
    watchStoreEntry(document, () => {
      void open().catch(report);
    });
    window.addEventListener("hashchange", () => {
      if (location.hash === panelHash) void open().catch(report);
    });
    await GM.registerMenuCommand("打开免费入库", () => {
      void open().catch(report);
    });
    if (isLicensePage(new URL(location.href)) && location.hash === panelHash) await open();
  }
  void boot().catch(() => console.error("[免费入库] 初始化失败，请检查脚本猫权限。"));
})();
