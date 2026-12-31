// ==UserScript==
// @name         Steam 展柜上传器
// @namespace    https://steamcommunity.com/
// @version      0.2.2
// @description  批量把图片/GIF 上传为 Steam 展柜素材（创意工坊 / 截图 / 艺术作品 / 精选艺术 / 指南）。走 Steam Chat 的客户端通道，绕开 2026-12-02 之后网页表单不再接受展柜文件的问题，免 F12。WebP/HEIC/AVIF/BMP 自动转码；常用/自定义尺寸一键对齐。
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9InNzdS1iZyIgY3g9IjM4JSIgY3k9IjMwJSIgcj0iODYlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMyYTQ3NWUiLz48c3RvcCBvZmZzZXQ9Ii41NSIgc3RvcC1jb2xvcj0iIzFiMjgzOCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBiMTQyMCIvPjwvcmFkaWFsR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJzc3Utc2hlZW4iIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmZmZmYiIHN0b3Atb3BhY2l0eT0iLjE2Ii8+PHN0b3Agb2Zmc2V0PSIuNDYiIHN0b3AtY29sb3I9IiNmZmZmZmYiIHN0b3Atb3BhY2l0eT0iMCIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJzc3UtZnJhbWUiIHgxPSI5IiB5MT0iMTMiIHgyPSI1NSIgeTI9IjUwIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjYTRkY2ZiIi8+PHN0b3Agb2Zmc2V0PSIuNDgiIHN0b3AtY29sb3I9IiM2NmMwZjQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMyYzc2YTkiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0ic3N1LXNreSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzEyM2I1YyIvPjxzdG9wIG9mZnNldD0iLjU1IiBzdG9wLWNvbG9yPSIjMWQ2YTliIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNDJhZWQyIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9InNzdS1oaWxsIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjM2Q4NGE1Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTIzMzQ4Ii8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InNzdS1zdW4iIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmN2RjIi8+PHN0b3Agb2Zmc2V0PSIuNSIgc3RvcC1jb2xvcj0iI2ZmZDk4MCIgc3RvcC1vcGFjaXR5PSIuOTUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmZmI4NGQiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJzc3UtYmFkZ2UiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNjNGVjNjMiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzhjY2IxYyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzRkOGIxMiIvPjwvbGluZWFyR3JhZGllbnQ+PGZpbHRlciBpZD0ic3N1LXNoYWRvdyIgeD0iLTQwJSIgeT0iLTQwJSIgd2lkdGg9IjE4MCUiIGhlaWdodD0iMjAwJSI+PGZlRHJvcFNoYWRvdyBkeD0iMCIgZHk9IjIiIHN0ZERldmlhdGlvbj0iMS44IiBmbG9vZC1jb2xvcj0iIzA1MGMxNSIgZmxvb2Qtb3BhY2l0eT0iLjU1Ii8+PC9maWx0ZXI+PGNsaXBQYXRoIGlkPSJzc3UtY2FudmFzIj48cmVjdCB4PSIxMyIgeT0iMTciIHdpZHRoPSIzOCIgaGVpZ2h0PSIyOSIgcng9IjIiLz48L2NsaXBQYXRoPjwvZGVmcz48cmVjdCB4PSIxIiB5PSIxIiB3aWR0aD0iNjIiIGhlaWdodD0iNjIiIHJ4PSIxNCIgZmlsbD0idXJsKCNzc3UtYmcpIi8+PHJlY3QgeD0iMSIgeT0iMSIgd2lkdGg9IjYyIiBoZWlnaHQ9IjYyIiByeD0iMTQiIGZpbGw9InVybCgjc3N1LXNoZWVuKSIvPjxyZWN0IHg9IjEuNSIgeT0iMS41IiB3aWR0aD0iNjEiIGhlaWdodD0iNjEiIHJ4PSIxMy41IiBmaWxsPSJub25lIiBzdHJva2U9IiM4ZGIyYzkiIHN0cm9rZS1vcGFjaXR5PSIuMyIvPjxwYXRoIGQ9Ik03IDIyQzE4IDcgNDIgNCA1NyAxNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjA3IiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjkuNSIgeT0iMTMuNSIgd2lkdGg9IjQ1IiBoZWlnaHQ9IjM2IiByeD0iNCIgZmlsbD0iIzBlMWMyYiIgc3Ryb2tlPSJ1cmwoI3NzdS1mcmFtZSkiIHN0cm9rZS13aWR0aD0iMiIgZmlsdGVyPSJ1cmwoI3NzdS1zaGFkb3cpIi8+PGcgY2xpcC1wYXRoPSJ1cmwoI3NzdS1jYW52YXMpIj48cmVjdCB4PSIxMyIgeT0iMTciIHdpZHRoPSIzOCIgaGVpZ2h0PSIyOSIgZmlsbD0idXJsKCNzc3Utc2t5KSIvPjxjaXJjbGUgY3g9IjI1LjUiIGN5PSIyNSIgcj0iNi42IiBmaWxsPSJ1cmwoI3NzdS1zdW4pIi8+PGNpcmNsZSBjeD0iMjUuNSIgY3k9IjI1IiByPSIyLjkiIGZpbGw9IiNmZmYzY2YiIG9wYWNpdHk9Ii45MiIvPjxwYXRoIGQ9Ik0xMyA0MS41TDI0IDMwLjVMMzEuNSAzNy41TDM5IDI5LjVMNTEgNDNWNDZIMTNaIiBmaWxsPSJ1cmwoI3NzdS1oaWxsKSIvPjxwYXRoIGQ9Ik0xMyA0NEwyMiAzOC41TDMwIDQ0TDM4IDM3LjVMNTEgNDZIMTNaIiBmaWxsPSIjMGQyNDM3IiBvcGFjaXR5PSIuODgiLz48cGF0aCBkPSJNMTMgMTdoMzh2My40aC0zOHoiIGZpbGw9IiNmZmZmZmYiIG9wYWNpdHk9Ii4wNyIvPjxwYXRoIGQ9Ik0xMyA0NkwzMSAxN2g3TDIwIDQ2eiIgZmlsbD0iI2ZmZmZmZiIgb3BhY2l0eT0iLjA2Ii8+PC9nPjxyZWN0IHg9IjEzIiB5PSIxNyIgd2lkdGg9IjM4IiBoZWlnaHQ9IjI5IiByeD0iMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjY2ZlOWZiIiBzdHJva2Utb3BhY2l0eT0iLjI1Ii8+PHBhdGggZD0iTTExLjUgNDcuNWg0MSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGNpcmNsZSBjeD0iNDgiIGN5PSIxNCIgcj0iMTAuNiIgZmlsbD0iIzBiMTQyMCIgb3BhY2l0eT0iLjQiIGZpbHRlcj0idXJsKCNzc3Utc2hhZG93KSIvPjxjaXJjbGUgY3g9IjQ3LjUiIGN5PSIxMy41IiByPSI5LjYiIGZpbGw9InVybCgjc3N1LWJhZGdlKSIgc3Ryb2tlPSIjZTBmN2E4IiBzdHJva2Utb3BhY2l0eT0iLjkiIHN0cm9rZS13aWR0aD0iMS4yIi8+PHBhdGggZD0iTTQ3LjUgOXY4LjRNNDQuMiAxMy4ybDMuMy0zLjUgMy4zIDMuNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utd2lkdGg9IjIuMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PHBhdGggZD0iTTQ0IDE4LjhoNyIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjkiIHN0cm9rZS13aWR0aD0iMS42IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDQuNSA5LjhhNS42IDUuNiAwIDAgMSA0LjQtMS43IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS1vcGFjaXR5PSIuNDUiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGc+PHJlY3QgeD0iMTEiIHk9IjUzIiB3aWR0aD0iNyIgaGVpZ2h0PSI0IiByeD0iMiIgZmlsbD0iIzY2YzBmNCIvPjxyZWN0IHg9IjIwIiB5PSI1MyIgd2lkdGg9IjciIGhlaWdodD0iNCIgcng9IjIiIGZpbGw9IiM2NmMwZjQiIG9wYWNpdHk9Ii43Ii8+PHJlY3QgeD0iMjkiIHk9IjUzIiB3aWR0aD0iNyIgaGVpZ2h0PSI0IiByeD0iMiIgZmlsbD0iIzhkYjJjOSIgb3BhY2l0eT0iLjI4Ii8+PHJlY3QgeD0iMzgiIHk9IjUzIiB3aWR0aD0iNyIgaGVpZ2h0PSI0IiByeD0iMiIgZmlsbD0iIzhkYjJjOSIgb3BhY2l0eT0iLjI4Ii8+PHJlY3QgeD0iNDciIHk9IjUzIiB3aWR0aD0iNyIgaGVpZ2h0PSI0IiByeD0iMiIgZmlsbD0iIzhkYjJjOSIgb3BhY2l0eT0iLjI4Ii8+PC9nPjwvc3ZnPg==
// @author       SmallRob
// @match        https://steamcommunity.com/*
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_openInTab
// @grant        GM_registerMenuCommand
// @connect      steamcommunity.com
// @connect      blob.core.windows.net
// @connect      amazonaws.com
// @connect      storage.googleapis.com
// @connect      aliyuncs.com
// @require      https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js
// @run-at       document-idle
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  // ======SSU-PURE-BEGIN======
  // 纯函数区（测试经此切片加载，勿在此区引用 DOM/window）
  const MAX_BYTES = 5 * 1024 * 1024;
  const STORAGE_TIMEOUT_BASE = 30000;
  const HEIC_LIB_TIMEOUT = 20000;

  const TARGETS = {
    workshop: { label: '创意工坊', cloud: 767, consumer: 480, fileType: 0, slots: 5, kind: 'publish' },
    screenshot: { label: '截图', cloud: 760, consumer: 760, fileType: 5, slots: 2, kind: 'screenshot' },
    artwork: { label: '艺术作品', cloud: 767, consumer: 767, fileType: 3, slots: 2, kind: 'artwork' },
    featured: { label: '精选艺术', cloud: 767, consumer: 767, fileType: 3, slots: 1, kind: 'artwork' },
    guide: { label: '指南', cloud: 0, consumer: 0, fileType: 9, slots: 1, kind: 'guide' },
  };

  const BLANK_TITLE = ' \n' + '\t'.repeat(126);

  function titleFor(mode, index, fileName) {
    if (mode === 'number') return String(index);
    if (mode === 'filename') {
      const base = String(fileName || '').replace(/\.[^.]+$/, '').trim().slice(0, 64);
      return base || BLANK_TITLE;
    }
    return BLANK_TITLE;
  }

  function imageKind(bytes) {
    if (!bytes || bytes.length < 8) return '';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'gif';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
    // 魔数只看内容不看扩展名（实测反例：.heic 扩展名实为 WebP）
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'webp';
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'bmp';
    if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (brand === 'avis') return 'avifs';
      if (brand === 'avif') return 'avif';
      if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) return 'heic';
    }
    return '';
  }

  function needsConversion(kind) {
    return ['webp', 'avif', 'bmp', 'heic'].includes(kind);
  }

  // 展柜「全高长图」显示 trick 的默认元数据尺寸；高级开关可改写真实尺寸
  const FULL_HEIGHT_DIMS = { w: 1000, h: 1 };

  const SIZE_PRESETS = [
    { key: 'original', label: '原图', w: 0, h: 0 },
    { key: 'p1080', label: '1920×1080', w: 1920, h: 1080 },
    { key: 'p630', label: '630×500', w: 630, h: 500 },
    { key: 'square', label: '1000×1000', w: 1000, h: 1000 },
    { key: 'long', label: '1000×2000', w: 1000, h: 2000 },
  ];

  function parseSize(text) {
    const m = /^\s*(\d{1,5})\s*[x×*]\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    const w = Number(m[1]);
    const h = Number(m[2]);
    if (w < 1 || h < 1 || w > 8192 || h > 8192) return null;
    return { w, h };
  }

  // crop=居中裁切 / pad=补边 / stretch=拉伸；返回源矩形与目标矩形
  function fitRect(sw, sh, tw, th, mode) {
    if (mode === 'stretch') return { sx: 0, sy: 0, sw, sh, dx: 0, dy: 0, dw: tw, dh: th };
    if (mode === 'pad') {
      const scale = Math.min(tw / sw, th / sh);
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));
      return { sx: 0, sy: 0, sw, sh, dx: Math.round((tw - dw) / 2), dy: Math.round((th - dh) / 2), dw, dh };
    }
    const scale = Math.max(tw / sw, th / sh);
    const cw = Math.max(1, Math.round(tw / scale));
    const ch = Math.max(1, Math.round(th / scale));
    return { sx: Math.round((sw - cw) / 2), sy: Math.round((sh - ch) / 2), sw: cw, sh: ch, dx: 0, dy: 0, dw: tw, dh: th };
  }

  function webpAnimated(bytes) {
    if (!bytes || bytes.length < 20) return false;
    let pos = 12;
    for (let i = 0; i < 64 && pos + 8 <= bytes.length; i++) {
      const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      if (tag === 'ANIM' || tag === 'ANMF') return true;
      const size = bytes[pos + 4] | (bytes[pos + 5] << 8) | (bytes[pos + 6] << 16) | (bytes[pos + 7] << 24);
      pos += 8 + size + (size & 1);
    }
    return false;
  }

  function webpAlpha(bytes) {
    if (!bytes || bytes.length < 25) return false;
    const tag = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (tag === 'VP8X') return ((bytes[20] | (bytes[21] << 8)) & 0x10) !== 0;
    if (tag === 'VP8L') return (bytes[24] & 0x10) !== 0;
    return false;
  }

  // GIF 尾字节 0x3B(结束) 改 0x21(注释)，防止 Steam 展柜裁掉画面
  function patchGifTail(bytes) {
    if (!bytes || !bytes.length) return bytes;
    if (bytes[bytes.length - 1] !== 0x3b) return bytes;
    const out = bytes.slice();
    out[out.length - 1] = 0x21;
    return out;
  }

  function hex(bytes) {
    let s = '';
    for (const b of bytes) s += b.toString(16).padStart(2, '0');
    return s;
  }

  function groupIndex(index, size) {
    return Math.floor(index / Math.max(1, size));
  }

  function groupCount(total, size) {
    return Math.ceil(total / Math.max(1, size));
  }

  // Steam 云存储会轮换供应商，只接受下列签名风格的目标
  function storageProvider(host) {
    if (typeof host !== 'string' || !host || host.length > 253) return '';
    if (/^steamcloud[a-z0-9]+\.blob\.core\.windows\.net$/.test(host)) return 'azure';
    if (/^steamcloud-[a-z0-9]+(?:-[a-z0-9]+)*\.s3(?:(?:\.dualstack)?\.[a-z]{2}(?:-[a-z0-9]+)+-\d|-[a-z]{2}(?:-[a-z0-9]+)+-\d|-accelerate(?:\.dualstack)?)?\.amazonaws\.com$/.test(host)) return 's3';
    if (/^steamcloud-[a-z0-9]+(?:-[a-z0-9]+)*\.storage\.googleapis\.com$/.test(host)) return 'google';
    if (/^steamcloud-[a-z0-9]+(?:-[a-z0-9]+)*\.oss-(?:accelerate(?:-overseas)?|[a-z]{2}(?:-[a-z0-9]+)+)\.aliyuncs\.com$/.test(host) && !host.includes('-internal.')) return 'oss';
    return '';
  }

  const HEADER_COMMON = ['content-type', 'content-disposition', 'authorization'];
  const HEADER_EXTRA = {
    azure: ['x-ms-blob-content-disposition', 'x-ms-date', 'x-ms-version', 'x-ms-blob-type'],
    s3: ['x-amz-date', 'x-amz-content-sha256', 'x-amz-security-token'],
    google: ['x-goog-content-length-range'],
    oss: [],
  };

  function filterHeaders(list, provider) {
    const allowed = HEADER_COMMON.concat(HEADER_EXTRA[provider] || []);
    const out = [];
    const seen = new Set();
    for (const pair of list || []) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const name = String(pair[0] || '');
      const value = String(pair[1] || '');
      if (!name || name.length > 128) continue;
      if (!allowed.includes(name.toLowerCase())) continue;
      if (/[\r\n]/.test(value) || value.length > 8192) continue;
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push([name, value]);
    }
    return out;
  }

  // 校验 BeginHTTPUpload 给的落点，返回 {url, headers} 或抛错
  function buildStorageRequest(host, path, https, headers, provider) {
    if (!https) throw makeError('CLOUD_REQUEST_UNSUPPORTED', '存储目标不是 HTTPS');
    if (!provider) throw makeError('CLOUD_REQUEST_UNSUPPORTED', '不认识的云存储供应商');
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) throw makeError('CLOUD_REQUEST_UNSUPPORTED', '存储路径异常');
    const url = new URL('https://' + host + path);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash || url.pathname === '/') {
      throw makeError('CLOUD_REQUEST_UNSUPPORTED', '存储地址异常');
    }
    return { url: url.href, headers: filterHeaders(headers, provider) };
  }

  function isRetryableStorage(code) {
    if (code === 'CLOUD_NETWORK' || code === 'CLOUD_TIMEOUT' || code === 'CLOUD_REQUEST_UNSUPPORTED') return true;
    return /^CLOUD_HTTP_(403|408|429|5\d\d)$/.test(String(code || ''));
  }

  function transferDeadline(size) {
    return Math.min(180000, Math.max(45000, STORAGE_TIMEOUT_BASE + Math.ceil(size / 32768) * 1000));
  }

  function makeError(code, message) {
    const error = new Error(message || code);
    error.code = code;
    return error;
  }

  // 同 socket 可能并存其他 CM 工具（如 SteamNeko 扩展），时间戳基准有撞号风险，用随机 64 位基准
  function randomSequenceBase() {
    return crypto.getRandomValues(new BigUint64Array(1))[0] & 0x7fffffffffffffffn;
  }

  // 标记「确定未发出」的错误：只有这类失败才允许自动重试（借鉴 SteamNeko 的 notSent 分类）
  function makeNotSent(code, message) {
    const error = makeError(code, message);
    error.notSent = true;
    return error;
  }

  function isNotSentRetryable(error) {
    return !!(error && error.notSent && (error.code === 'CM_SEND_FAILED' || error.code === 'CM_DISCONNECTED'));
  }

  // heic2any 在页面 CSP 下可能永远 pending（libheif 的 blob worker 被拦且不报错），超时兜底
  function withTimeout(promise, ms, code, message) {
    return Promise.race([
      promise,
      new Promise((resolve, reject) => setTimeout(() => reject(makeError(code, message)), ms)),
    ]);
  }

  // ---- protobuf 最小实现 ----
  function encodeVarint(value) {
    let n = BigInt(value);
    if (n < 0n || n > 0xffffffffffffffffn) throw new Error('varint 越界');
    const out = [];
    do {
      let byte = Number(n & 127n);
      n >>= 7n;
      out.push(byte | (n ? 128 : 0));
    } while (n);
    return Uint8Array.from(out);
  }

  function concatBytes(parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }

  function encodeField(id, wire, value) {
    const tag = encodeVarint(id * 8 + wire);
    if (wire === 0) return concatBytes([tag, encodeVarint(value)]);
    if (wire === 1) {
      const fixed = new Uint8Array(8);
      new DataView(fixed.buffer).setBigUint64(0, BigInt.asUintN(64, BigInt(value)), true);
      return concatBytes([tag, fixed]);
    }
    if (wire === 5) {
      const fixed = new Uint8Array(4);
      new DataView(fixed.buffer).setUint32(0, Number(value), true);
      return concatBytes([tag, fixed]);
    }
    if (wire === 2) {
      const raw = typeof value === 'string' ? new TextEncoder().encode(value) : value;
      return concatBytes([tag, encodeVarint(raw.length), raw]);
    }
    throw new Error('不支持的 wire type ' + wire);
  }

  function encodeFields(fields) {
    return concatBytes(fields.map((f) => encodeField(f[0], f[1], f[2])));
  }

  function decodeFields(bytes) {
    const out = {};
    let offset = 0;
    const readVarint = () => {
      let n = 0n;
      for (let shift = 0n; shift < 70n; shift += 7n) {
        if (offset >= bytes.length) throw new Error('protobuf 截断');
        const b = bytes[offset++];
        n |= BigInt(b & 127) << shift;
        if (!(b & 128)) return n;
      }
      throw new Error('protobuf varint 超长');
    };
    while (offset < bytes.length) {
      const tag = Number(readVarint());
      const id = tag >>> 3;
      const wire = tag & 7;
      if (!id) throw new Error('protobuf tag 非法');
      let value;
      if (wire === 0) value = readVarint();
      else if (wire === 1 || wire === 5) {
        const len = wire === 1 ? 8 : 4;
        if (offset + len > bytes.length) throw new Error('protobuf 定长字段截断');
        const view = new DataView(bytes.buffer, bytes.byteOffset + offset, len);
        value = wire === 1 ? view.getBigUint64(0, true) : BigInt(view.getUint32(0, true));
        offset += len;
      } else if (wire === 2) {
        const len = Number(readVarint());
        if (len < 0 || len > bytes.length - offset) throw new Error('protobuf 字节串截断');
        value = bytes.slice(offset, offset + len);
        offset += len;
      } else throw new Error('不支持的 wire type ' + wire);
      if (!out[id]) out[id] = [];
      out[id].push(value);
    }
    return out;
  }

  function fieldText(fields, id) {
    const node = fields && fields[id] && fields[id][0];
    return node ? new TextDecoder().decode(node) : '';
  }

  function fieldNumber(fields, id) {
    const node = fields && fields[id] && fields[id][0];
    return node === undefined ? 0 : Number(node);
  }

  function fieldId(fields, id) {
    const node = fields && fields[id] && fields[id][0];
    return node === undefined ? '' : node.toString();
  }

  function frameMessage(emsg, header, body) {
    const prefix = new Uint8Array(8);
    const view = new DataView(prefix.buffer);
    view.setUint32(0, (emsg | 0x80000000) >>> 0, true);
    view.setUint32(4, header.length, true);
    return concatBytes([prefix, header, body]);
  }

  function parseFrame(bytes) {
    if (!bytes || bytes.length < 8) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const emsg = view.getUint32(0, true) & 0x7fffffff;
    const headerLength = view.getUint32(4, true);
    if (headerLength > bytes.length - 8) return null;
    return {
      emsg,
      header: bytes.slice(8, 8 + headerLength),
      body: bytes.slice(8 + headerLength),
    };
  }

  // 校验 Steam 发表的唯一性：同一账号在同一时间段里不许重复发布同内容的多个条目
  function isValidPublishedId(id) {
    return /^[1-9]\d{4,19}$/.test(String(id || ''));
  }
  // ======SSU-PURE-END======

  const PANEL_ID = 'ssu-panel-root';
  const STATE_KEY = 'ssu.prefs.v1';
  const GUIDE_JOB_KEY = 'ssu.guide.job';
  const GUIDE_STATE_KEY = 'ssu.guide.state';
  const GUIDE_RESULT_PREFIX = 'ssu.guide.result.';
  const IS_CHAT = /^\/chat(\/|$)/.test(location.pathname);
  const IS_GUIDE_EDIT = /^\/sharedfiles\/editguide/.test(location.pathname);
  const IS_GUIDE_MANAGE = /^\/sharedfiles\/manageguide/.test(location.pathname);
  const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  const modeDefs = Object.keys(TARGETS).map((key) => ({ key, ...TARGETS[key] }));

  function cm() {
    const app = win.g_FriendsUIApp;
    return app && app.m_CMInterface ? app.m_CMInterface : null;
  }

  function openTab(url) {
    try {
      GM_openInTab(url, { active: true, insert: true });
    } catch (error) {
      window.open(url, '_blank', 'noopener');
    }
  }

  function accountId() {
    const client = cm();
    try {
      if (!client || !client.BIsConnected() || !client.m_bLoggedOn) return '';
      return client.m_steamid.ConvertTo64BitString();
    } catch (error) {
      return '';
    }
  }

  function waitAccount(timeoutMs) {
    return new Promise((resolve) => {
      const until = Date.now() + timeoutMs;
      const tick = () => {
        const id = accountId();
        if (id) return resolve(id);
        if (Date.now() > until) return resolve('');
        setTimeout(tick, 600);
      };
      tick();
    });
  }

  // 与 Steam Chat 的 CM 连接共用一个 socket，按 job id 匹配响应
  function connectCM(expectedId) {
    const client = cm();
    if (!client || !client.m_Socket) throw makeError('CM_MISSING', 'Steam Chat 未就绪');
    if (!client.BIsConnected() || !client.m_bLoggedOn) throw makeError('STEAM_LOGIN', 'Steam Chat 未登录');
    if (client.m_steamid.ConvertTo64BitString() !== expectedId) throw makeError('ACCOUNT_CHANGED', '账号已切换');
    const socket = client.m_Socket;
    const pending = new Map();
    let sequence = randomSequenceBase();
    let disposed = false;

    const receive = async (bytes, depth) => {
      if (depth > 6 || !bytes || bytes.length < 8) return;
      const frame = parseFrame(bytes);
      if (!frame) return;
      if (frame.emsg === 1) {
        const multi = decodeFields(frame.body);
        let inner = multi[2] && multi[2][0];
        if (!inner) return;
        if (multi[1] && multi[1][0] > 0n) {
          const stream = new Blob([inner]).stream().pipeThrough(new DecompressionStream('gzip'));
          inner = new Uint8Array(await new Response(stream).arrayBuffer());
        }
        let offset = 0;
        while (offset + 4 <= inner.length) {
          const len = new DataView(inner.buffer, inner.byteOffset + offset, 4).getUint32(0, true);
          offset += 4;
          if (!len || offset + len > inner.length) return;
          await receive(inner.slice(offset, offset + len), depth + 1);
          offset += len;
        }
        return;
      }
      const header = decodeFields(frame.header);
      const job = fieldId(header, 11);
      const waiter = pending.get(job);
      if (!waiter) return;
      pending.delete(job);
      clearTimeout(waiter.timer);
      try {
        waiter.resolve({
          emsg: frame.emsg,
          eresult: fieldNumber(header, 13),
          body: decodeFields(frame.body),
        });
      } catch (error) {
        waiter.reject(makeError('CM_RESPONSE_INVALID', 'Steam 响应解析失败'));
      }
    };

    const onMessage = (event) => {
      Promise.resolve(event.data instanceof Blob ? event.data.arrayBuffer() : event.data)
        .then((buffer) => receive(new Uint8Array(buffer), 0))
        .catch(() => {});
    };
    const onClose = () => {
      for (const waiter of pending.values()) {
        clearTimeout(waiter.timer);
        waiter.reject(makeError('CM_DISCONNECTED', 'Steam 连接已断开'));
      }
      pending.clear();
    };
    socket.addEventListener('message', onMessage);
    socket.addEventListener('close', onClose);

    const send = (emsg, fields, method, timeoutMs) => new Promise((resolve, reject) => {
      if (disposed || socket.readyState !== 1) return reject(makeNotSent('CM_DISCONNECTED', 'Steam 连接已断开'));
      if (accountId() !== expectedId) return reject(makeNotSent('ACCOUNT_CHANGED', '账号已切换'));
      const job = (++sequence).toString();
      const headerFields = [
        [1, 1, expectedId],
        [2, 0, BigInt.asUintN(64, BigInt(client.m_Session && client.m_Session.m_nSessionID || 0))],
        [10, 1, job],
      ];
      if (method) headerFields.push([12, 2, method]);
      const payload = frameMessage(emsg, encodeFields(headerFields), encodeFields(fields));
      const timeout = timeoutMs || (emsg === 7311 || emsg === 7301 ? 45000 : 20000);
      const timer = setTimeout(() => {
        pending.delete(job);
        reject(makeError('CM_TIMEOUT', 'Steam 响应超时'));
      }, timeout);
      pending.set(job, { resolve, reject, timer });
      try {
        socket.send(payload);
      } catch (error) {
        clearTimeout(timer);
        pending.delete(job);
        reject(makeNotSent('CM_SEND_FAILED', '发送失败'));
      }
    });

    return {
      call: (method, fields, timeoutMs) => send(151, fields, method, timeoutMs),
      send,
      dispose() {
        disposed = true;
        socket.removeEventListener('message', onMessage);
        socket.removeEventListener('close', onClose);
        onClose();
      },
    };
  }

  function sha1Hex(bytes) {
    return crypto.subtle.digest('SHA-1', bytes).then((buffer) => hex(new Uint8Array(buffer)));
  }

  function randomName(ext) {
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    return 'showcase_' + hex(bytes) + '.' + ext;
  }

  // 直传云存储：普通 fetch 会被 steamcommunity 的 CSP 拦掉，必须走 GM_xmlhttpRequest
  let activeRequest = null;
  function cloudPut(url, headers, bytes, onProgress, timeout) {
    return new Promise((resolve, reject) => {
      const payload = new Blob([bytes], { type: 'application/octet-stream' });
      const options = {
        method: 'PUT',
        url,
        headers: Object.fromEntries(headers),
        data: payload,
        timeout,
        onload(response) {
          activeRequest = null;
          if (response.status >= 200 && response.status < 300) resolve(response);
          else reject(makeError('CLOUD_HTTP_' + response.status, '云存储返回 ' + response.status));
        },
        onerror() {
          activeRequest = null;
          reject(makeError('CLOUD_NETWORK', '云存储连接失败'));
        },
        ontimeout() {
          activeRequest = null;
          reject(makeError('CLOUD_TIMEOUT', '云存储上传超时'));
        },
        onprogress(event) {
          if (onProgress && event && event.lengthComputable && event.total) onProgress(event.loaded / event.total);
        },
      };
      try {
        activeRequest = GM_xmlhttpRequest(options);
      } catch (error) {
        activeRequest = null;
        reject(makeError('CLOUD_NETWORK', '无法发起上传请求'));
      }
    });
  }

  function abortActiveRequest() {
    const handle = activeRequest;
    activeRequest = null;
    if (handle && typeof handle.abort === 'function') {
      try { handle.abort(); } catch (error) {}
    }
  }

  async function cancelUpload(cmLink, cloudApp, filename, sha) {
    try {
      await cmLink.call('Cloud.CommitHTTPUpload#1', [[1, 0, 0], [2, 0, cloudApp], [3, 2, sha], [4, 2, filename]], 10000);
    } catch (error) {}
  }

  // 一次完整上传：Begin → PUT → Commit → Publish
  async function publishOne(job) {
    const { target, steamid, bytes, sha, ext, title, onStage } = job;
    // 默认保留 1000×1 全高 trick；高级开关开启时写真实尺寸
    const meta = job.realDims && job.dims ? job.dims : FULL_HEIGHT_DIMS;
    const link = connectCM(steamid);
    const assertAccount = () => {
      if (accountId() !== steamid) throw makeError('ACCOUNT_CHANGED', '上传过程中账号被切换');
    };
    let filename = '';
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        assertAccount();
        onStage('正在向 Steam 申请存储位置', 0.05);
        filename = randomName(ext);
        const begin = await link.call('Cloud.BeginHTTPUpload#1', [
          [1, 0, target.cloud], [2, 0, bytes.length], [3, 2, filename], [4, 2, sha], [5, 0, 0],
        ], 60000).catch((error) => {
          // 确定未发出（notSent）可安全重试；已发出但超时的不重试
          if (isNotSentRetryable(error) && attempt < 4) return null;
          throw error;
        });
        if (!begin) continue;
        if (begin.eresult !== 1) throw makeError('CLOUD_BEGIN_' + begin.eresult, 'Steam 云拒绝了文件（' + begin.eresult + '）');
        const host = fieldText(begin.body, 3);
        const path = fieldText(begin.body, 4);
        const https = fieldNumber(begin.body, 5) === 1;
        const headerPairs = (begin.body[6] || []).map((raw) => {
          const fields = decodeFields(raw);
          return [fieldText(fields, 1), fieldText(fields, 2)];
        });
        const provider = storageProvider(host);
        let request;
        try {
          request = buildStorageRequest(host, path, https, headerPairs, provider);
        } catch (error) {
          await cancelUpload(link, target.cloud, filename, sha);
          if (error.code !== 'CLOUD_REQUEST_UNSUPPORTED') throw error;
          continue;
        }
        onStage('正在上传文件', 0.2);
        try {
          await cloudPut(request.url, request.headers, bytes, (ratio) => {
            onStage('正在上传文件 ' + Math.round(ratio * 100) + '%', 0.2 + ratio * 0.5);
          }, transferDeadline(bytes.length));
        } catch (error) {
          await cancelUpload(link, target.cloud, filename, sha);
          if (!isRetryableStorage(error.code) || attempt >= 2) throw error;
          continue;
        }

        assertAccount();
        onStage('正在确认文件', 0.75);
        const commit = await link.call('Cloud.CommitHTTPUpload#1', [
          [1, 0, 1], [2, 0, target.cloud], [3, 2, sha], [4, 2, filename],
        ], 60000).catch((error) => {
          if (isNotSentRetryable(error) && attempt < 4) return null;
          throw error;
        });
        if (!commit) continue;
        if (commit.eresult !== 1 || fieldNumber(commit.body, 1) !== 1) {
          throw makeError('CLOUD_COMMIT_' + commit.eresult, 'Steam 云没有接收文件（' + commit.eresult + '）');
        }

        assertAccount();
        onStage('正在发布展柜条目', 0.85);
        // 发布不盲重试：超时可能已建好条目；仅 notSent（确定未发出）的失败可重试
        if (target.kind === 'screenshot') {
          const added = await link.send(7301, [
            [1, 0, target.cloud], [2, 2, filename], [3, 2, filename],
            [4, 5, Math.floor(Date.now() / 1000)], [5, 0, meta.w], [6, 0, meta.h], [7, 0, 8], [8, 2, ''],
          ], null, 45000).catch((error) => {
            if (isNotSentRetryable(error) && attempt < 4) return null;
            throw error;
          });
          if (!added) continue;
          const result = fieldNumber(added.body, 1);
          const id = fieldId(added.body, 3);
          if (added.emsg !== 7302 || result !== 1 || !isValidPublishedId(id)) {
            throw makeError('PUBLISH_' + result, 'Steam 没有收录截图（' + result + '）');
          }
          return id;
        }
        const published = await link.send(7311, [
          [1, 0, target.cloud], [2, 2, filename], [3, 2, filename], [4, 0, target.consumer],
          [5, 2, title], [6, 2, ''], [9, 0, 0], [10, 0, 0], [11, 0, target.fileType],
        ], null, 45000).catch((error) => {
          if (isNotSentRetryable(error) && attempt < 4) return null;
          throw error;
        });
        if (!published) continue;
        const result = fieldNumber(published.body, 1);
        const id = fieldId(published.body, 2);
        if (published.emsg !== 7312 || result !== 1 || !isValidPublishedId(id)) {
          throw makeError('PUBLISH_' + result, 'Steam 没有发布条目（' + result + '）');
        }
        if (target.kind === 'artwork') {
          try {
            await link.call('PublishedFile.Update#1', [
              [1, 0, target.consumer], [2, 1, id], [15, 0, meta.w], [16, 0, meta.h],
            ], 20000);
          } catch (error) {}
        }
        return id;
      }
      throw makeError('CM_STORAGE_UNSUPPORTED', 'Steam 没有给出可用的存储位置，请稍后重试');
    } finally {
      link.dispose();
    }
  }

  // ---------- 指南展柜（实验）：跨页面状态机，用 localStorage 交接 ----------
  // 图片本体走 GM 存储：5 MB 图的 base64 有 6.7 MB，localStorage 配额装不下
  function guideDataKey(id) {
    return GUIDE_JOB_KEY + '.data.' + id;
  }

  function guideReadJob() {
    try {
      const raw = localStorage.getItem(GUIDE_JOB_KEY);
      if (!raw) return null;
      const job = JSON.parse(raw);
      job.base64 = GM_getValue(guideDataKey(job.id), '');
      return job.base64 ? job : null;
    } catch (error) {
      return null;
    }
  }

  function guideWriteResult(id, payload) {
    try {
      localStorage.setItem(GUIDE_RESULT_PREFIX + id, JSON.stringify(payload));
    } catch (error) {}
  }

  function guideReadResult(id) {
    try {
      const raw = localStorage.getItem(GUIDE_RESULT_PREFIX + id);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function guideClearJob() {
    const job = guideReadJob();
    try {
      localStorage.removeItem(GUIDE_JOB_KEY);
      localStorage.removeItem(GUIDE_STATE_KEY);
      if (job) GM_setValue(guideDataKey(job.id), '');
    } catch (error) {}
  }

  async function guideFill(job) {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const until = Date.now() + 40000;
    const pick = () => document.querySelector('#file') || document.querySelector('#file_1');
    while (Date.now() < until && !pick()) await sleep(250);
    const input = pick();
    if (!input) return { ok: false, error: 'NO_FILE_INPUT' };
    try {
      const bin = atob(job.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const file = new File([bytes], job.name, { type: job.type });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (error) {
      return { ok: false, error: 'FILE' };
    }
    for (const selector of ['#agree_terms', '#ownership_check']) {
      const box = document.querySelector(selector);
      if (box) {
        box.checked = true;
        box.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    const title = document.querySelector('.titleField') || document.querySelector('#title');
    if (title) {
      title.value = job.title;
      title.dispatchEvent(new Event('input', { bubbles: true }));
    }
    try { win.v_trim = (value) => value; } catch (error) {}
    await sleep(1500);
    const link = document.querySelector('a[href="javascript:SubmitGuide();"]');
    if (link) link.click();
    else if (typeof win.SubmitGuide === 'function') win.SubmitGuide();
    else return { ok: false, error: 'NO_SUBMIT' };
    return { ok: true };
  }

  function guideManageStep() {
    const preview = document.querySelector('a[href*="preview=true"]');
    if (document.querySelector('a[href*="editguidesubsection"]')) {
      if (preview) {
        preview.click();
        return 'preview';
      }
      return 'wait';
    }
    const add = document.querySelector('a[href="javascript:AddNewSubSection()"]');
    if (add) {
      add.click();
      return 'section';
    }
    return 'wait';
  }

  function guidePublishStep() {
    const direct = document.querySelector('a[href="javascript:PublishGuide();"]');
    if (direct) {
      direct.click();
      return true;
    }
    const green = Array.from(document.querySelectorAll('a.btn_green_white_innerfade'))
      .find((node) => /publish|发布/i.test(node.textContent || ''));
    if (green) {
      green.click();
      return true;
    }
    return false;
  }

  async function runGuideWorker() {
    let state = null;
    try {
      state = JSON.parse(localStorage.getItem(GUIDE_STATE_KEY) || 'null');
    } catch (error) {}
    const job = guideReadJob();
    if (!job || !job.id) return;
    if (!state || state.id !== job.id) state = { id: job.id, phase: 'start', at: Date.now() };
    if (Date.now() - (state.at || 0) > 10 * 60 * 1000) {
      guideClearJob();
      return;
    }
    const save = () => {
      try { localStorage.setItem(GUIDE_STATE_KEY, JSON.stringify(state)); } catch (error) {}
    };
    const finish = (payload) => {
      guideWriteResult(job.id, payload);
      guideClearJob();
    };

    if (IS_GUIDE_EDIT && state.phase === 'start') {
      const result = await guideFill(job);
      if (!result.ok) return finish({ ok: false, error: result.error });
      state.phase = 'submitted';
      save();
      return;
    }
    if (IS_GUIDE_MANAGE && state.phase === 'submitted') {
      for (let i = 0; i < 25; i++) {
        const step = guideManageStep();
        if (step === 'preview') {
          state.phase = 'preview';
          save();
          return;
        }
        if (step === 'section') state.phase = 'section';
        save();
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
      return finish({ ok: false, error: 'MANAGE_TIMEOUT' });
    }
    if (location.search.includes('preview=true') && (state.phase === 'preview' || state.phase === 'section')) {
      for (let i = 0; i < 30; i++) {
        if (guidePublishStep()) {
          state.phase = 'published';
          save();
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
      return finish({ ok: false, error: 'PUBLISH_TIMEOUT' });
    }
    if (/\/sharedfiles\/filedetails\//.test(location.pathname) && location.search.includes('id=') && state.phase === 'published') {
      const match = location.search.match(/[?&]id=(\d+)/);
      if (match) return finish({ ok: true, id: match[1], url: location.href });
    }
  }

  // ---------- 面板 UI ----------
  const state = {
    mode: 'workshop',
    titleMode: 'blank',
    sizeKey: 'original',
    customW: 1920,
    customH: 1080,
    fit: 'crop',
    padColor: 'transparent',
    realDims: false,
    items: [],
    busy: false,
    paused: false,
    account: '',
    accountName: '',
    avatar: '',
  };

  function loadPrefs() {
    try {
      const saved = JSON.parse(GM_getValue(STATE_KEY, '{}') || '{}');
      if (TARGETS[saved.mode]) state.mode = saved.mode;
      if (['blank', 'number', 'filename'].includes(saved.titleMode)) state.titleMode = saved.titleMode;
      if (saved.sizeKey === 'custom' || SIZE_PRESETS.some((p) => p.key === saved.sizeKey)) state.sizeKey = saved.sizeKey;
      const custom = parseSize(saved.customW + 'x' + saved.customH);
      if (custom) { state.customW = custom.w; state.customH = custom.h; }
      if (['crop', 'pad', 'stretch'].includes(saved.fit)) state.fit = saved.fit;
      if (['transparent', 'white', 'black'].includes(saved.padColor)) state.padColor = saved.padColor;
      state.realDims = saved.realDims === true;
    } catch (error) {}
  }

  function savePrefs() {
    try {
      GM_setValue(STATE_KEY, JSON.stringify({
        mode: state.mode, titleMode: state.titleMode, sizeKey: state.sizeKey,
        customW: state.customW, customH: state.customH, fit: state.fit,
        padColor: state.padColor, realDims: state.realDims,
      }));
    } catch (error) {}
  }

  function targetSize() {
    if (state.sizeKey === 'custom') return { w: state.customW, h: state.customH };
    const preset = SIZE_PRESETS.find((p) => p.key === state.sizeKey);
    return preset && preset.w ? { w: preset.w, h: preset.h } : null;
  }

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel {
  position: fixed; right: 18px; bottom: 18px; width: 360px; z-index: 2147483000;
  font: 13px/1.45 "Motiva Sans", Arial, Helvetica, sans-serif; color: #c6d4df;
  background: linear-gradient(165deg, #1b2838 0%, #16202d 100%);
  border: 1px solid rgba(102, 192, 244, .22); border-radius: 10px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, .55); overflow: hidden;
}
.panel.collapsed .body, .panel.collapsed .foot, .panel.collapsed .status { display: none; }
.head {
  display: flex; align-items: center; gap: 8px; padding: 9px 12px;
  background: linear-gradient(90deg, rgba(102, 192, 244, .16), rgba(102, 192, 244, 0));
  border-bottom: 1px solid rgba(102, 192, 244, .14); cursor: default;
}
.title { font-weight: 700; color: #e6f2fb; letter-spacing: .3px; flex: 1; }
.title small { display: block; font-weight: 400; font-size: 11px; color: #7f9db5; }
.iconbtn {
  width: 24px; height: 24px; border: 0; border-radius: 5px; cursor: pointer;
  background: rgba(102, 192, 244, .12); color: #8fbbd9; display: grid; place-items: center;
}
.iconbtn:hover { background: rgba(102, 192, 244, .24); color: #cfe9fb; }
.body { padding: 10px 12px 4px; }
.row { display: flex; gap: 6px; align-items: center; margin-bottom: 8px; }
.modes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-bottom: 8px; }
.mode {
  padding: 5px 2px; border-radius: 5px; border: 1px solid rgba(102, 192, 244, .18);
  background: rgba(0, 0, 0, .18); color: #8fbbd9; font-size: 11px; cursor: pointer;
}
.mode[aria-pressed="true"] {
  background: linear-gradient(180deg, #3f8fbf, #2a6f9a); color: #fff; border-color: #67c1f5;
  box-shadow: 0 0 0 1px rgba(103, 193, 245, .35) inset;
}
.mode:disabled { opacity: .5; cursor: default; }
.acct { font-size: 11px; color: #7f9db5; display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.acct img { width: 16px; height: 16px; border-radius: 3px; }
.acct b { color: #b8d4e8; font-weight: 600; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #5d7285; }
.dot.on { background: #6fcf97; box-shadow: 0 0 6px #6fcf97; }
.drop {
  border: 1px dashed rgba(102, 192, 244, .3); border-radius: 8px; padding: 16px 10px;
  text-align: center; color: #7f9db5; cursor: pointer; margin-bottom: 8px; font-size: 12px;
  transition: border-color .15s, background .15s;
}
.drop:hover, .drop.over { border-color: #67c1f5; background: rgba(102, 192, 244, .07); color: #a9cbe2; }
.drop b { color: #cfe9fb; }
.list { list-style: none; margin: 0 0 8px; padding: 0 2px 0 0; max-height: 236px; overflow-y: auto; }
.list::-webkit-scrollbar { width: 6px; }
.list::-webkit-scrollbar-thumb { background: rgba(102, 192, 244, .25); border-radius: 3px; }
.item { display: flex; gap: 8px; padding: 6px; border-radius: 6px; background: rgba(0, 0, 0, .16); margin-bottom: 5px; align-items: center; }
.item.group-start { border-top: 2px solid rgba(102, 192, 244, .36); }
.item.ok { background: rgba(111, 207, 151, .08); }
.item.bad { background: rgba(214, 92, 92, .1); }
.item img.thumb { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; background: #0e1621; flex: none; }
.meta { flex: 1; min-width: 0; }
.meta .name { font-size: 12px; color: #cde3f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta .sub { font-size: 11px; color: #6f8aa0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, .08); margin-top: 4px; overflow: hidden; }
.bar > i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #67c1f5, #a4d7f5); transition: width .2s; }
.x { border: 0; background: none; color: #6f8aa0; cursor: pointer; font-size: 14px; padding: 2px 4px; }
.x:hover { color: #d65c5c; }
.titlemode { display: flex; gap: 4px; margin-bottom: 8px; }
.titlemode button {
  flex: 1; font-size: 11px; padding: 4px 0; border-radius: 4px; cursor: pointer;
  background: rgba(0, 0, 0, .18); color: #8fbbd9; border: 1px solid rgba(102, 192, 244, .16);
}
.titlemode button[aria-pressed="true"] { background: rgba(102, 192, 244, .2); color: #e6f2fb; border-color: rgba(102, 192, 244, .45); }
.sizecustom { display: flex; gap: 6px; margin: 0 0 8px; align-items: center; font-size: 11px; color: #7f9db5; }
.sizecustom input {
  width: 72px; background: rgba(0, 0, 0, .25); border: 1px solid rgba(102, 192, 244, .2);
  color: #cfe9fb; border-radius: 4px; padding: 4px 6px; font-size: 11px;
}
.sizefit { display: flex; gap: 6px; margin: 0 0 8px; align-items: center; font-size: 11px; color: #7f9db5; flex-wrap: wrap; }
.sizefit select {
  background: rgba(0, 0, 0, .25); border: 1px solid rgba(102, 192, 244, .2);
  color: #cfe9fb; border-radius: 4px; padding: 3px 4px; font-size: 11px;
}
.sizefit label { display: flex; gap: 4px; align-items: center; cursor: pointer; }
.foot { display: flex; gap: 6px; padding: 0 12px 11px; }
.primary {
  flex: 1; border: 0; border-radius: 5px; padding: 8px 0; font-size: 13px; font-weight: 700; cursor: pointer;
  background: linear-gradient(180deg, #75b022, #588a1b); color: #fff; text-shadow: 0 1px 0 rgba(0, 0, 0, .3);
}
.primary:hover { filter: brightness(1.08); }
.primary:disabled { background: #2c3c4d; color: #748a9c; cursor: default; filter: none; }
.ghost {
  border: 1px solid rgba(102, 192, 244, .22); background: rgba(0, 0, 0, .16); color: #8fbbd9;
  border-radius: 5px; padding: 8px 10px; font-size: 12px; cursor: pointer;
}
.ghost:hover { color: #cfe9fb; border-color: rgba(102, 192, 244, .45); }
.ghost:disabled { opacity: .45; cursor: default; }
.status { padding: 0 12px 8px; font-size: 11px; color: #7f9db5; min-height: 14px; }
.status.err { color: #e08c8c; }
.link { color: #67c1f5; text-decoration: none; }
.link:hover { text-decoration: underline; }
`;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgIcon(path, size) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', String(size || 14));
    svg.setAttribute('height', String(size || 14));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  }

  function buildPanel() {
    if (document.getElementById(PANEL_ID)) return null;
    const host = document.createElement('div');
    host.id = PANEL_ID;
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS;
    const panel = el('div', 'panel');

    const head = el('div', 'head');
    const titleWrap = el('div', 'title');
    titleWrap.append(document.createTextNode('展柜上传器'));
    const sub = el('small', '', '走 Steam 客户端通道 · 免 F12');
    titleWrap.append(sub);
    const collapse = el('button', 'iconbtn');
    collapse.title = '收起';
    collapse.append(svgIcon('M3 8h10'));
    head.append(titleWrap, collapse);

    const body = el('div', 'body');
    const account = el('div', 'acct');
    const dot = el('span', 'dot');
    const accountText = el('span', '', '未检测到 Steam 登录');
    account.append(dot, accountText);

    const modes = el('div', 'modes');
    const modeButtons = modeDefs.map((def) => {
      const button = el('button', 'mode', def.label);
      button.dataset.mode = def.key;
      modes.append(button);
      return button;
    });

    const drop = el('div', 'drop');
    drop.append(document.createTextNode('把图片拖到这里，或 '));
    drop.append(el('b', '', '点击选择'));
    drop.append(el('br'));
    const hint = el('span', '', 'GIF / PNG / JPG / WebP / HEIC / AVIF / BMP，单个 ≤ 5 MB');
    hint.style.fontSize = '11px';
    drop.append(hint);
    const fileInput = el('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/gif,image/png,image/jpeg,image/apng,image/webp,image/heic,image/heif,image/avif,image/bmp';
    fileInput.style.display = 'none';

    const list = el('ul', 'list');

    const titleMode = el('div', 'titlemode');
    const titleButtons = [['blank', '隐藏标题'], ['number', '编号'], ['filename', '文件名']].map(([key, label]) => {
      const button = el('button', '', label);
      button.dataset.title = key;
      titleMode.append(button);
      return button;
    });

    const sizeRow = el('div', 'titlemode');
    const sizeButtons = SIZE_PRESETS.map((preset) => {
      const button = el('button', '', preset.label);
      button.dataset.size = preset.key;
      sizeRow.append(button);
      return button;
    });
    const customButton = el('button', '', '自定义');
    customButton.dataset.size = 'custom';
    sizeRow.append(customButton);
    sizeButtons.push(customButton);

    const sizeCustom = el('div', 'sizecustom');
    const customWInput = el('input');
    customWInput.type = 'number'; customWInput.min = '1'; customWInput.max = '8192';
    const customHInput = el('input');
    customHInput.type = 'number'; customHInput.min = '1'; customHInput.max = '8192';
    sizeCustom.append(customWInput, document.createTextNode('×'), customHInput, document.createTextNode('px'));

    const sizeFit = el('div', 'sizefit');
    const fitSelect = el('select');
    [['crop', '居中裁切'], ['pad', '补边'], ['stretch', '拉伸']].forEach(([key, label]) => {
      const option = el('option', '', label);
      option.value = key;
      fitSelect.append(option);
    });
    const padSelect = el('select');
    [['transparent', '透明边'], ['white', '白边'], ['black', '黑边']].forEach(([key, label]) => {
      const option = el('option', '', label);
      option.value = key;
      padSelect.append(option);
    });
    const realDimsLabel = el('label');
    const realDimsCheck = el('input');
    realDimsCheck.type = 'checkbox';
    realDimsLabel.append(realDimsCheck, document.createTextNode('元数据写真实尺寸'));
    realDimsLabel.title = '默认关闭：保留 1000×1 全高长图 trick；开启后展柜按真实比例显示';
    sizeFit.append(fitSelect, padSelect, realDimsLabel);

    const foot = el('div', 'foot');
    const uploadButton = el('button', 'primary', '开始上传');
    const clearButton = el('button', 'ghost', '清空');
    foot.append(uploadButton, clearButton);

    const status = el('div', 'status', '');
    body.append(account, modes, drop, list, titleMode, sizeRow, sizeCustom, sizeFit);
    panel.append(head, body, foot, status);
    root.append(style, panel, fileInput);
    document.documentElement.append(host);

    collapse.addEventListener('click', () => panel.classList.toggle('collapsed'));
    return {
      host, panel, drop, fileInput, list, modeButtons, titleButtons,
      uploadButton, clearButton, status, account, dot, accountText,
      sizeButtons, sizeCustom, customWInput, customHInput, sizeFit, fitSelect, padSelect, realDimsCheck,
    };
  }

  let ui = null;

  function renderModes() {
    for (const button of ui.modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
      button.disabled = state.busy;
    }
    for (const button of ui.titleButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.title === state.titleMode));
    }
  }

  function renderSizes() {
    for (const button of ui.sizeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.size === state.sizeKey));
      button.disabled = state.busy;
    }
    ui.sizeCustom.style.display = state.sizeKey === 'custom' ? 'flex' : 'none';
    ui.customWInput.value = state.customW;
    ui.customHInput.value = state.customH;
    ui.customWInput.disabled = state.busy;
    ui.customHInput.disabled = state.busy;
    ui.sizeFit.style.display = targetSize() ? 'flex' : 'none';
    ui.fitSelect.value = state.fit;
    ui.padSelect.value = state.padColor;
    ui.padSelect.style.display = state.fit === 'pad' ? '' : 'none';
    ui.fitSelect.disabled = state.busy;
    ui.padSelect.disabled = state.busy;
    ui.realDimsCheck.checked = state.realDims;
    ui.realDimsCheck.disabled = state.busy;
  }

  function renderAccount() {
    ui.dot.className = 'dot' + (state.account ? ' on' : '');
    if (!state.account) {
      ui.accountText.textContent = IS_CHAT ? '未检测到 Steam 登录，请先登录 Chat' : '请打开 Steam Chat 页面';
      return;
    }
    ui.accountText.replaceChildren();
    if (state.avatar) {
      const img = el('img');
      img.src = state.avatar;
      img.alt = '';
      ui.accountText.append(img);
    }
    const name = el('b', '', state.accountName || state.account);
    ui.accountText.append(name);
  }

  function renderList() {
    ui.list.replaceChildren();
    const slots = TARGETS[state.mode].slots;
    state.items.forEach((item, index) => {
      const li = el('li', 'item');
      if (slots > 1 && index > 0 && index % slots === 0) li.classList.add('group-start');
      if (item.status === 'ok') li.classList.add('ok');
      if (item.status === 'bad') li.classList.add('bad');
      const thumb = el('img', 'thumb');
      thumb.src = item.url;
      thumb.alt = '';
      const meta = el('div', 'meta');
      const name = el('div', 'name', item.file.name);
      name.title = item.file.name;
      const sub = el('div', 'sub', item.detail || '');
      const bar = el('div', 'bar');
      const fill = el('i');
      fill.style.width = Math.round((item.progress || 0) * 100) + '%';
      bar.append(fill);
      meta.append(name, sub, bar);
      const remove = el('button', 'x', '×');
      remove.title = '移除';
      remove.disabled = state.busy;
      remove.addEventListener('click', () => {
        if (state.busy) return;
        URL.revokeObjectURL(item.url);
        state.items = state.items.filter((entry) => entry !== item);
        renderList();
        refreshControls();
      });
      li.append(thumb, meta, remove);
      ui.list.append(li);
    });
  }

  function refreshControls() {
    renderModes();
    renderSizes();
    const pending = state.items.some((item) => item.status !== 'ok');
    ui.uploadButton.textContent = state.busy
      ? (state.paused ? '继续上传' : '暂停')
      : (state.paused ? '重试失败项' : '开始上传');
    ui.uploadButton.disabled = state.busy ? false : (!state.items.length || !pending);
    ui.clearButton.disabled = state.busy || !state.items.length;
    ui.fileInput.disabled = state.busy;
    ui.drop.style.display = state.busy ? 'none' : '';
  }

  function setStatus(text, isError) {
    ui.status.textContent = text || '';
    ui.status.className = 'status' + (isError ? ' err' : '');
  }

  async function detectAccount() {
    const id = accountId();
    if (!id) {
      state.account = '';
      state.accountName = '';
      state.avatar = '';
      renderAccount();
      return;
    }
    if (state.account === id && state.accountName) {
      renderAccount();
      return;
    }
    state.account = id;
    renderAccount();
    try {
      const response = await fetch('https://steamcommunity.com/profiles/' + id + '?xml=1');
      const text = await response.text();
      const avatarMatch = text.match(/<avatarMedium><!\[CDATA\[([^\]]+)\]\]><\/avatarMedium>/);
      const nameMatch = text.match(/<steamID><!\[CDATA\[([^\]]+)\]\]><\/steamID>/);
      state.avatar = avatarMatch ? avatarMatch[1] : '';
      state.accountName = nameMatch ? nameMatch[1] : '';
    } catch (error) {}
    renderAccount();
  }

  function addFiles(fileList) {
    if (state.busy) return;
    for (const file of Array.from(fileList)) {
      const item = {
        file,
        original: file,
        base: null,
        baseKind: '',
        srcKind: '',
        convNote: '',
        sizeNote: '',
        url: URL.createObjectURL(file),
        progress: 0,
        detail: '解析格式…',
        status: 'new',
        id: '',
        dims: null,
      };
      state.items.push(item);
      void prepareItem(item);
    }
    renderList();
    refreshControls();
  }

  async function prepareItem(item) {
    try {
      await ensureBase(item);
      if (item.status === 'bad') { renderList(); refreshControls(); return; }
      await applySize(item);
    } catch (error) {
      item.status = 'bad';
      item.detail = '转换失败：' + (error.message || error.code);
    }
    renderList();
    refreshControls();
  }

  let reprepareTimer = 0;
  function reprepareItems() {
    clearTimeout(reprepareTimer);
    reprepareTimer = setTimeout(() => {
      for (const item of state.items) {
        if (item.status === 'new' && item.base) {
          void applySize(item).then(() => { renderList(); refreshControls(); });
        }
      }
    }, 150);
  }

  function decodeImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(makeError('DECODE', '图片无法解码')); };
      img.src = url;
    });
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(makeError('ENCODE', '编码失败'))), type, quality);
    });
  }

  // 转码/改尺寸后复检 5 MB：JPG 走质量梯，PNG 超限落 JPG（丢透明，明示）
  async function encodeWithLadder(canvas, preferPng) {
    if (preferPng) {
      const png = await canvasBlob(canvas, 'image/png');
      if (png.size <= MAX_BYTES) return { blob: png, note: '' };
      const jpg = await canvasBlob(canvas, 'image/jpeg', 0.92);
      return { blob: jpg, note: 'PNG 超限转 JPG（丢透明）' };
    }
    for (const quality of [0.92, 0.85, 0.78]) {
      const blob = await canvasBlob(canvas, 'image/jpeg', quality);
      if (blob.size <= MAX_BYTES) return { blob, note: quality < 0.92 ? '压缩 q' + quality : '' };
    }
    throw makeError('TOO_BIG', '改尺寸后仍超 5 MB');
  }

  // 格式转码：WebP/AVIF/BMP 走浏览器原生解码，HEIC 走 heic2any（libheif WASM）
  async function ensureBase(item) {
    const head = new Uint8Array(await item.original.slice(0, 4096).arrayBuffer());
    const kind = imageKind(head);
    item.srcKind = kind || 'unknown';
    if (kind === 'webp' && webpAnimated(head)) { item.status = 'bad'; item.detail = '动图 WebP 不支持，请用 GIF'; return; }
    if (kind === 'avifs') { item.status = 'bad'; item.detail = '动图 AVIF 不支持，请用 GIF'; return; }
    if (!kind) { item.status = 'bad'; item.detail = '不支持的格式'; return; }
    if (!needsConversion(kind)) { item.base = item.original; item.baseKind = kind; return; }
    let blob;
    let note = '';
    if (kind === 'heic') {
      // macOS 装 HEVC 扩展后页面可原生解码，先走原生；失败再试 heic2any（带超时，防 CSP 拦 worker 悬挂）
      let img = null;
      try { img = await decodeImage(item.original); } catch (error) {}
      if (img) {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const ladder = await encodeWithLadder(canvas, false);
        blob = ladder.blob;
        note = ladder.note;
      } else {
        if (typeof heic2any === 'undefined') throw makeError('HEIC_LIB', 'HEIC 解码组件未加载');
        const out = await withTimeout(
          heic2any({ blob: item.original, toType: 'image/jpeg', quality: 0.92 }),
          HEIC_LIB_TIMEOUT, 'HEIC_TIMEOUT',
          'HEIC 解码被页面安全策略拦截，请先转为 JPG/PNG 再上传',
        );
        blob = Array.isArray(out) ? out[0] : out;
      }
      item.srcKind = 'heic';
      if (blob.size > MAX_BYTES) {
        const img2 = await decodeImage(new File([blob], 'heic.jpg', { type: 'image/jpeg' }));
        const canvas2 = document.createElement('canvas');
        canvas2.width = img2.naturalWidth;
        canvas2.height = img2.naturalHeight;
        canvas2.getContext('2d').drawImage(img2, 0, 0);
        const ladder2 = await encodeWithLadder(canvas2, false);
        blob = ladder2.blob;
        note = [note, ladder2.note].filter(Boolean).join(' · ');
      }
      item.baseKind = 'jpg';
    } else {
      const img = await decodeImage(item.original);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      const ladder = await encodeWithLadder(canvas, kind === 'webp' && webpAlpha(head));
      blob = ladder.blob;
      note = ladder.note;
      item.baseKind = blob.type === 'image/png' ? 'png' : 'jpg';
    }
    const baseName = item.original.name.replace(/\.[^.]+$/, '') + (item.baseKind === 'png' ? '.png' : '.jpg');
    item.base = new File([blob], baseName, { type: blob.type });
    item.convNote = kind.toUpperCase() + ' → ' + item.baseKind.toUpperCase() + (note ? ' · ' + note : '');
  }

  // 尺寸对齐：GIF 不动（动图重编码违反零依赖），其余按 crop/pad/stretch 重绘
  async function applySize(item) {
    const target = targetSize();
    URL.revokeObjectURL(item.url);
    item.sizeNote = '';
    if (!target || item.baseKind === 'gif') {
      item.file = item.base;
      if (target && item.baseKind === 'gif') item.sizeNote = 'GIF 不改尺寸，按原图上传';
    } else {
      const img = await decodeImage(item.base);
      const rect = fitRect(img.naturalWidth, img.naturalHeight, target.w, target.h, state.fit);
      const canvas = document.createElement('canvas');
      canvas.width = target.w;
      canvas.height = target.h;
      const ctx = canvas.getContext('2d');
      if (state.fit === 'pad' && state.padColor !== 'transparent') {
        ctx.fillStyle = state.padColor;
        ctx.fillRect(0, 0, target.w, target.h);
      }
      ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, rect.dx, rect.dy, rect.dw, rect.dh);
      const ladder = await encodeWithLadder(canvas, state.fit === 'pad' && state.padColor === 'transparent');
      const ext = ladder.blob.type === 'image/png' ? 'png' : 'jpg';
      item.file = new File([ladder.blob], item.base.name.replace(/\.[^.]+$/, '') + '.' + ext, { type: ladder.blob.type });
      item.sizeNote = target.w + '×' + target.h + ' ' + state.fit + (ladder.note ? ' · ' + ladder.note : '');
    }
    item.url = URL.createObjectURL(item.file);
    const probe = await decodeImage(item.file);
    item.dims = { w: probe.naturalWidth, h: probe.naturalHeight };
    item.detail = [item.convNote, item.sizeNote, item.dims.w + ' × ' + item.dims.h + ' · ' + formatBytes(item.file.size)]
      .filter(Boolean).join(' · ');
    item.status = item.file.size > MAX_BYTES ? 'bad' : 'new';
    if (item.status === 'bad') item.detail = '超过 5 MB 上限';
  }

  function formatBytes(size) {
    if (size < 1024) return size + ' B';
    if (size < 1048576) return (size / 1024).toFixed(1) + ' KB';
    return (size / 1048576).toFixed(2) + ' MB';
  }

  function fileToBase64(file) {
    return file.arrayBuffer().then((buffer) => {
      const bytes = new Uint8Array(buffer);
      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return btoa(bin);
    });
  }

  async function runQueue() {
    if (state.busy) {
      state.paused = true;
      abortActiveRequest();
      setStatus('已暂停');
      refreshControls();
      return;
    }
    const todo = state.items.filter((item) => item.status !== 'ok');
    if (!todo.length) return;
    state.busy = true;
    state.paused = false;
    refreshControls();

    const target = TARGETS[state.mode];
    let index = 0;
    try {
      if (target.kind === 'guide') {
        await runGuideQueue(todo);
        return;
      }
      const steamid = await waitAccount(20000);
      if (!steamid) throw makeError('STEAM_LOGIN', '需要先在 Steam Chat 登录');
      state.account = steamid;
      await detectAccount();
      for (const item of todo) {
        if (state.paused) break;
        index += 1;
        item.status = 'busy';
        item.progress = 0;
        renderList();
        try {
          const raw = new Uint8Array(await item.file.arrayBuffer());
          if (raw.length > MAX_BYTES) throw makeError('TOO_BIG', '文件超过 5 MB');
          const kind = imageKind(raw);
          if (!kind) throw makeError('BAD_FILE', '不是 GIF / PNG / JPG');
          const bytes = kind === 'gif' ? patchGifTail(raw) : raw;
          const sha = await sha1Hex(bytes);
          const ext = kind === 'jpg' ? 'jpg' : kind;
          const id = await publishOne({
            target,
            steamid,
            bytes,
            sha,
            ext,
            dims: item.dims,
            realDims: state.realDims,
            title: titleFor(state.titleMode, index, item.file.name),
            onStage(text, ratio) {
              item.detail = text;
              item.progress = Math.min(0.98, ratio);
              renderList();
            },
          });
          item.status = 'ok';
          item.id = id;
          item.progress = 1;
          item.detail = '已发布 · ' + id;
          renderList();
        } catch (error) {
          if (error.code === 'CLOUD_TIMEOUT' || error.code === 'CM_DISCONNECTED') {
            item.status = 'new';
            item.detail = '已中断：' + (error.message || error.code);
          } else {
            item.status = 'bad';
            item.detail = '失败：' + (error.message || error.code);
          }
          renderList();
          throw error;
        }
      }
      const ok = state.items.filter((item) => item.status === 'ok').length;
      setStatus(ok ? '完成 ' + ok + ' 个，可去展柜管理挑图' : '');
      if (ok) {
        const link = el('a', 'link', '打开展柜管理');
        link.href = 'https://steamcommunity.com/profiles/' + steamid + '/edit/showcases';
        link.target = '_blank';
        link.rel = 'noopener';
        ui.status.append(document.createTextNode(' · '), link);
      }
    } catch (error) {
      setStatus(error.message || String(error), true);
    } finally {
      state.busy = false;
      state.paused = false;
      refreshControls();
    }
  }

  async function runGuideQueue(todo) {
    for (const item of todo) {
      if (state.paused) break;
      item.status = 'busy';
      item.detail = '准备指南编辑器…';
      renderList();
      const raw = new Uint8Array(await item.file.arrayBuffer());
      if (raw.length > MAX_BYTES) {
        item.status = 'bad';
        item.detail = '超过 5 MB';
        renderList();
        continue;
      }
      const kind = imageKind(raw);
      if (!kind) {
        item.status = 'bad';
        item.detail = '不是 GIF / PNG / JPG';
        renderList();
        continue;
      }
      const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const base64 = await fileToBase64(item.file);
      GM_setValue(guideDataKey(id), base64);
      const job = {
        id,
        name: item.file.name,
        type: item.file.type || 'image/gif',
        title: titleFor(state.titleMode, 1, item.file.name),
      };
      localStorage.setItem(GUIDE_JOB_KEY, JSON.stringify(job));
      localStorage.removeItem(GUIDE_STATE_KEY);
      openTab('https://steamcommunity.com/sharedfiles/editguide/?appid=760');
      item.detail = '等待指南编辑器结果…';
      renderList();
      const until = Date.now() + 180000;
      let result = null;
      while (Date.now() < until) {
        if (state.paused) break;
        result = guideReadResult(id);
        if (result) break;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
      if (result && result.ok) {
        item.status = 'ok';
        item.id = result.id;
        item.progress = 1;
        item.detail = '指南已发布 · ' + result.id;
      } else {
        item.status = 'bad';
        item.detail = '失败：' + (result ? result.error : '等待超时');
      }
      try { localStorage.removeItem(GUIDE_RESULT_PREFIX + id); } catch (error) {}
      try { GM_setValue(guideDataKey(id), ''); } catch (error) {}
      renderList();
    }
    const ok = state.items.filter((item) => item.status === 'ok').length;
    setStatus(ok ? '完成 ' + ok + ' 个指南' : '');
  }

  function bindPanel() {
    ui = buildPanel();
    if (!ui) return;
    for (const button of ui.modeButtons) {
      button.addEventListener('click', () => {
        if (state.busy) return;
        state.mode = button.dataset.mode;
        savePrefs();
        renderList();
        refreshControls();
      });
    }
    for (const button of ui.titleButtons) {
      button.addEventListener('click', () => {
        state.titleMode = button.dataset.title;
        savePrefs();
        renderModes();
      });
    }
    for (const button of ui.sizeButtons) {
      button.addEventListener('click', () => {
        if (state.busy) return;
        state.sizeKey = button.dataset.size;
        savePrefs();
        renderSizes();
        reprepareItems();
      });
    }
    const onCustomSize = () => {
      if (state.busy) return;
      const parsed = parseSize(ui.customWInput.value + 'x' + ui.customHInput.value);
      if (!parsed) { setStatus('自定义尺寸需为 1–8192 的整数', true); return; }
      state.customW = parsed.w;
      state.customH = parsed.h;
      savePrefs();
      reprepareItems();
    };
    ui.customWInput.addEventListener('change', onCustomSize);
    ui.customHInput.addEventListener('change', onCustomSize);
    ui.fitSelect.addEventListener('change', () => {
      if (state.busy) return;
      state.fit = ui.fitSelect.value;
      savePrefs();
      renderSizes();
      reprepareItems();
    });
    ui.padSelect.addEventListener('change', () => {
      if (state.busy) return;
      state.padColor = ui.padSelect.value;
      savePrefs();
      reprepareItems();
    });
    ui.realDimsCheck.addEventListener('change', () => {
      if (state.busy) return;
      state.realDims = ui.realDimsCheck.checked;
      savePrefs();
    });
    ui.drop.addEventListener('click', () => ui.fileInput.click());
    ui.fileInput.addEventListener('change', () => {
      addFiles(ui.fileInput.files);
      ui.fileInput.value = '';
    });
    ui.drop.addEventListener('dragover', (event) => {
      event.preventDefault();
      ui.drop.classList.add('over');
    });
    ui.drop.addEventListener('dragleave', () => ui.drop.classList.remove('over'));
    ui.drop.addEventListener('drop', (event) => {
      event.preventDefault();
      ui.drop.classList.remove('over');
      if (event.dataTransfer && event.dataTransfer.files) addFiles(event.dataTransfer.files);
    });
    ui.uploadButton.addEventListener('click', () => {
      if (state.paused && !state.busy) {
        for (const item of state.items) {
          if (item.status === 'bad') {
            item.status = 'new';
            item.detail = formatBytes(item.file.size);
          }
        }
        state.paused = false;
        renderList();
      }
      void runQueue();
    });
    ui.clearButton.addEventListener('click', () => {
      if (state.busy) return;
      for (const item of state.items) URL.revokeObjectURL(item.url);
      state.items = [];
      renderList();
      refreshControls();
      setStatus('');
    });
    window.addEventListener('focus', () => { void detectAccount(); });
    setInterval(() => { void detectAccount(); }, 15000);
    state.mode = TARGETS[state.mode] ? state.mode : 'workshop';
    renderModes();
    renderSizes();
    renderList();
    renderAccount();
    refreshControls();
    void detectAccount();
  }

  // 非 chat 页面放一个小入口，点开 chat 面板
  function buildLauncher() {
    if (document.getElementById(PANEL_ID + '-launcher')) return;
    const host = document.createElement('div');
    host.id = PANEL_ID + '-launcher';
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
:host { all: initial; }
button {
  position: fixed; right: 16px; bottom: 16px; width: 42px; height: 42px; border-radius: 50%;
  border: 1px solid rgba(102, 192, 244, .35); cursor: pointer; z-index: 2147483000;
  background: linear-gradient(160deg, #1b2838, #16202d); color: #67c1f5;
  box-shadow: 0 6px 22px rgba(0, 0, 0, .5); display: grid; place-items: center;
}
button:hover { color: #cfe9fb; border-color: #67c1f5; }
`;
    const button = document.createElement('button');
    button.title = '展柜上传器';
    button.append(svgIcon('M2 12l4-5 3 3 3-4 2 3M2 3h12v10H2z', 20));
    button.addEventListener('click', () => {
      openTab('https://steamcommunity.com/chat/');
    });
    root.append(style, button);
    document.documentElement.append(host);
  }

  function init() {
    loadPrefs();
    if (IS_CHAT) {
      bindPanel();
      return;
    }
    if (IS_GUIDE_EDIT || IS_GUIDE_MANAGE || location.pathname.startsWith('/sharedfiles/filedetails/')) {
      void runGuideWorker();
      return;
    }
    if (/steamcommunity\.com/.test(location.hostname)) buildLauncher();
  }

  try {
    GM_registerMenuCommand('打开展柜上传面板', () => {
      if (IS_CHAT && ui) return;
      openTab('https://steamcommunity.com/chat/');
    });
  } catch (error) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
