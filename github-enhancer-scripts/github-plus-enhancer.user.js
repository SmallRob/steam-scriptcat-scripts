// ==UserScript==
// @name         GitHub 增强套件
// @name:zh-CN   GitHub 增强套件
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      0.3.2
// @description  汉化 GitHub 与 Gist（含 discover / 组织设置）界面 + 个人主页美化 + 下载/克隆加速 + 仓库大小 + 文件大小徽标 + 列表过滤 + 行链接 + 快捷键 + 正文目录，全功能可开关
// @author       SmallRob
// @license      MIT
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4IiB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCI+DQogIDxkZWZzPg0KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iYmciIHgxPSIwIiB5MT0iMCIgeDI9IjAuMzUiIHkyPSIxIj4NCiAgICAgIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzFjMjMzMCIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwLjU1IiBzdG9wLWNvbG9yPSIjMTExNjFmIi8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwYTBlMTQiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICAgIDxyYWRpYWxHcmFkaWVudCBpZD0iZ2xvd0JsdWUiIGN4PSIwLjE4IiBjeT0iMC4xIiByPSIwLjkiPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNThhNmZmIiBzdG9wLW9wYWNpdHk9IjAuMjgiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iMC41IiBzdG9wLWNvbG9yPSIjNThhNmZmIiBzdG9wLW9wYWNpdHk9IjAuMDgiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzU4YTZmZiIgc3RvcC1vcGFjaXR5PSIwIi8+DQogICAgPC9yYWRpYWxHcmFkaWVudD4NCiAgICA8cmFkaWFsR3JhZGllbnQgaWQ9Imdsb3dHb2xkIiBjeD0iMC44NSIgY3k9IjAuOSIgcj0iMC43NSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmMGEwMjAiIHN0b3Atb3BhY2l0eT0iMC4yMiIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZjBhMDIwIiBzdG9wLW9wYWNpdHk9IjAiLz4NCiAgICA8L3JhZGlhbEdyYWRpZW50Pg0KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iYmx1ZSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNzljMGZmIi8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxZjZmZWIiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iZ29sZCIgeDE9IjAiIHkxPSIwIiB4Mj0iMC40IiB5Mj0iMSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmUwOGEiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iMC41IiBzdG9wLWNvbG9yPSIjZjdjOTQ4Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlODkxMmQiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ic2hlZW4iIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj4NCiAgICAgIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZmZmZiIgc3RvcC1vcGFjaXR5PSIwLjEiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iMC40IiBzdG9wLWNvbG9yPSIjZmZmZmZmIiBzdG9wLW9wYWNpdHk9IjAiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICAgIDxmaWx0ZXIgaWQ9ImJvbHRHbG93IiB4PSItNjAlIiB5PSItNjAlIiB3aWR0aD0iMjIwJSIgaGVpZ2h0PSIyMjAlIj4NCiAgICAgIDxmZUdhdXNzaWFuQmx1ciBzdGREZXZpYXRpb249IjUiLz4NCiAgICA8L2ZpbHRlcj4NCiAgICA8ZmlsdGVyIGlkPSJzb2Z0U2hhZG93IiB4PSItNDAlIiB5PSItNDAlIiB3aWR0aD0iMTgwJSIgaGVpZ2h0PSIxODAlIj4NCiAgICAgIDxmZURyb3BTaGFkb3cgZHg9IjAiIGR5PSIyIiBzdGREZXZpYXRpb249IjIuNSIgZmxvb2QtY29sb3I9IiMwNTA3MGIiIGZsb29kLW9wYWNpdHk9IjAuNiIvPg0KICAgIDwvZmlsdGVyPg0KICA8L2RlZnM+DQogIDxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iMjgiIGZpbGw9InVybCgjYmcpIi8+DQogIDxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iMjgiIGZpbGw9InVybCgjZ2xvd0JsdWUpIi8+DQogIDxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iMjgiIGZpbGw9InVybCgjZ2xvd0dvbGQpIi8+DQogIDxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iMjgiIGZpbGw9InVybCgjc2hlZW4pIi8+DQogIDxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSIxMjYiIGhlaWdodD0iMTI2IiByeD0iMjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzNkNDQ1MCIgc3Ryb2tlLW9wYWNpdHk9IjAuNTUiIHN0cm9rZS13aWR0aD0iMS41Ii8+DQogIDxnIGZpbHRlcj0idXJsKCNzb2Z0U2hhZG93KSI+DQogICAgPHBhdGggZD0iTTQwIDUxIFY3OSIgc3Ryb2tlPSJ1cmwoI2JsdWUpIiBzdHJva2Utd2lkdGg9IjkiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPg0KICAgIDxwYXRoIGQ9Ik00MCA3NCBDNDAgNTYgNTggNDIgNzQgNDIiIHN0cm9rZT0idXJsKCNibHVlKSIgc3Ryb2tlLXdpZHRoPSI5IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiLz4NCiAgICA8Y2lyY2xlIGN4PSI0MCIgY3k9IjM4IiByPSIxMSIgZmlsbD0iIzBkMTExNyIgc3Ryb2tlPSJ1cmwoI2JsdWUpIiBzdHJva2Utd2lkdGg9IjgiLz4NCiAgICA8Y2lyY2xlIGN4PSI0MCIgY3k9IjkwIiByPSIxMSIgZmlsbD0iIzBkMTExNyIgc3Ryb2tlPSJ1cmwoI2JsdWUpIiBzdHJva2Utd2lkdGg9IjgiLz4NCiAgICA8Y2lyY2xlIGN4PSI4NiIgY3k9IjQyIiByPSIxMSIgZmlsbD0iIzBkMTExNyIgc3Ryb2tlPSJ1cmwoI2JsdWUpIiBzdHJva2Utd2lkdGg9IjgiLz4NCiAgPC9nPg0KICA8cGF0aCBkPSJNOTYgNTYgTDc0IDg4IEg4NyBMODAgMTEwIEwxMDQgNzggSDkwIEw5OSA1NiBaIiBmaWxsPSIjZjdjOTQ4IiBvcGFjaXR5PSIwLjU1IiBmaWx0ZXI9InVybCgjYm9sdEdsb3cpIi8+DQogIDxwYXRoIGQ9Ik05NiA1NiBMNzQgODggSDg3IEw4MCAxMTAgTDEwNCA3OCBIOTAgTDk5IDU2IFoiIGZpbGw9InVybCgjZ29sZCkiIHN0cm9rZT0iIzBkMTExNyIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBwYWludC1vcmRlcj0ic3Ryb2tlIi8+DQogIDxwYXRoIGQ9Ik05NCA2MiBMODAgODMiIHN0cm9rZT0iI2ZmZjZkYSIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iMC44Ii8+DQogIDxwYXRoIGQ9Ik0xMDggMjIgbDIuMiA2IDYgMi4yIC02IDIuMiAtMi4yIDYgLTIuMiAtNiAtNiAtMi4yIDYgLTIuMiBaIiBmaWxsPSIjZmZlOWE4IiBvcGFjaXR5PSIwLjk1Ii8+DQogIDxjaXJjbGUgY3g9IjI0IiBjeT0iMjIiIHI9IjIuMiIgZmlsbD0iIzc5YzBmZiIgb3BhY2l0eT0iMC43Ii8+DQogIDxjaXJjbGUgY3g9IjExMiIgY3k9IjEwNCIgcj0iMiIgZmlsbD0iI2Y3Yzk0OCIgb3BhY2l0eT0iMC42Ii8+DQogIDxjaXJjbGUgY3g9IjU4IiBjeT0iMTA2IiByPSIxLjYiIGZpbGw9IiM3OWMwZmYiIG9wYWNpdHk9IjAuNDUiLz4NCjwvc3ZnPg==
// @homepageURL  https://github.com/steamplus-kit/steam-scriptcat-scripts/tree/main/github-enhancer-scripts
// @supportURL   https://github.com/steamplus-kit/steam-scriptcat-scripts/issues
// @match        https://github.com/*
// @match        https://gist.github.com/*
// @run-at       document-end
// @grant        none
// @noframes
// ==/UserScript==
// Copyright (c) 2026 SmallRob — MIT License
// 借鉴（仅思路，未复制代码）：
//   - setube/github-chinese（浏览器扩展）：界面/用户内容分离、词典驱动、跟随 React 实时重译、加速融入原生元素
//   - reference/Github-Chinese.js（Eq52, GPL-3.0-only）：词典两档格式与选择器稳定性分级 —— GPL 代码未复制进本 MIT 脚本
//   - reference/github-plus.user.js（NemoKing1210, MIT）：模块化功能组织、逐项开关
//   - reference/GitHub Repo Size.js（OmiChrome, MIT）：克隆前展示仓库大小、浅克隆命令

(function () {
  'use strict';

  const VERSION = '0.3.2';
  const CFG_KEY = 'gpe-cfg-v1';
  const DEFAULT_CFG = {
    zh: true, profile: true, accel: true, clone: true, size: true, release: true,
    badge: true, filter: true, linelink: true, keys: true, toc: true,
    mirror: 'https://ghproxy.net/'
  };
  let cfg = loadCfg();

  function loadCfg() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (raw) return Object.assign({}, DEFAULT_CFG, JSON.parse(raw));
    } catch (e) { /* 隐私模式等场景忽略 */ }
    return Object.assign({}, DEFAULT_CFG);
  }
  function saveCfg() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) { /* 忽略 */ }
  }

  // ========== 基础工具 ==========

  const RESERVED_FIRST = new Set([
    'orgs', 'settings', 'notifications', 'new', 'import', 'login', 'join', 'explore',
    'topics', 'collections', 'events', 'sponsors', 'marketplace', 'pulls', 'issues',
    'codespaces', 'packages', 'stars', 'watching', 'account', 'apps', 'features',
    'security', 'about', 'pricing', 'enterprise', 'team', 'customer-stories', 'readme',
    'site', 'mobile', 'git-guides', 'discover', 'trending', 'users', 'search', 'session',
    'sessions', 'password_reset', 'signup', 'logout', 'dashboard', 'feed'
  ]);

  function repoMeta() {
    const seg = location.pathname.split('/').filter(Boolean);
    if (seg.length < 2) return null;
    if (RESERVED_FIRST.has(seg[0])) return null;
    return { owner: seg[0], repo: seg[1], path: '/' + seg[0] + '/' + seg[1] };
  }
  function isGist() { return location.hostname === 'gist.github.com'; }
  function isRepoPage() { const m = repoMeta(); return !!m && location.pathname.indexOf(m.path) === 0; }
  function repoRest() { const m = repoMeta(); return m ? location.pathname.slice(m.path.length).replace(/^\//, '') : ''; }
  function isCodePage() {
    if (!isRepoPage() || isGist()) return false;
    const rest = repoRest();
    return rest === '' || rest.indexOf('tree/') === 0 || rest.indexOf('blob/') === 0 || rest.indexOf('find/') === 0;
  }
  function isReleasePage() { return isRepoPage() && !isGist() && /\/releases(\/|$)/.test(location.pathname); }
  function isListPage() {
    if (!isRepoPage() || isGist()) return false;
    const rest = repoRest();
    return /^(issues|pulls)(\/|$|\?)/.test(rest) && !/^(issues|pulls)\/\d+/.test(rest);
  }
  function isConvPage() { return isRepoPage() && !isGist() && /\/(issues|pull)\/\d+/.test(location.pathname); }
  function isProfilePage() {
    if (isGist()) return false;
    const seg = location.pathname.split('/').filter(Boolean);
    if (seg.length !== 1) return false;
    return !RESERVED_FIRST.has(seg[0].toLowerCase());
  }
  function isOrgPage() {
    return /^\/(?:organizations\/[^/]+\/settings|orgs\/[^/]+)(?:\/|$)/.test(location.pathname);
  }
  function isOrgSettingsPage() {
    return /^\/(?:organizations\/[^/]+\/settings|orgs\/[^/]+\/settings)(?:\/|$)/.test(location.pathname);
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function GM_addStyle(css) {
    const s = document.createElement('style');
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
    return s;
  }
  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('gpe-toast');
    if (!t) { t = el('div', 'gpe-toast'); t.id = 'gpe-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('gpe-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('gpe-show'); }, 2500);
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { toast(okMsg || '已复制'); },
        function () { toast('复制失败'); }
      );
    } else { toast('当前环境不支持剪贴板'); }
  }

  // ========== URL / 加速 ==========

  function downloadUrl(u) {
    try {
      const url = new URL(u, location.href);
      if (url.hostname !== 'github.com') return null;
      if (/\/(archive\/.+|releases\/download\/.+|suites\/.+\/artifacts\/.+)$/.test(url.pathname)) return url.href;
    } catch (e) { /* 非法 URL */ }
    return null;
  }
  function cloneUrl(kind) {
    const m = repoMeta();
    if (!m) return '';
    return kind === 'ssh'
      ? 'git@github.com:' + m.owner + '/' + m.repo + '.git'
      : 'https://github.com/' + m.owner + '/' + m.repo + '.git';
  }
  function humanSize(kb) {
    if (!isFinite(kb) || kb < 0) return '';
    if (kb < 1024) return Math.round(kb) + ' KB';
    const mb = kb / 1024;
    if (mb < 1024) return (mb >= 100 ? Math.round(mb) : mb.toFixed(1)) + ' MB';
    return (mb / 1024).toFixed(2) + ' GB';
  }
  function mirrorBase() {
    let b = String(cfg.mirror || DEFAULT_CFG.mirror).trim();
    if (!b) b = DEFAULT_CFG.mirror;
    if (!/^https?:\/\//.test(b)) b = 'https://' + b;
    return b.replace(/\/+$/, '') + '/';
  }
  function accelUrl(u) {
    if (!cfg.accel) return u;
    const d = downloadUrl(u);
    if (!d) return u;
    return mirrorBase() + d;
  }

  function refreshAccelLinks() {
    if (!cfg.accel) { restoreAccelLinks(); return; }
    document.querySelectorAll('a[href*="/archive/"], a[href*="/releases/download/"], a[href*="/suites/"]').forEach(function (a) {
      const href = a.getAttribute('href');
      if (!href) return;
      const orig = a.getAttribute('data-gpe-orig') || href;
      const d = downloadUrl(orig);
      if (!d) return;
      const acc = accelUrl(d);
      if (a.getAttribute('href') !== acc) {
        a.setAttribute('data-gpe-orig', orig);
        a.setAttribute('href', acc);
        a.setAttribute('title', (a.getAttribute('title') || '') + '（加速）');
        a.classList.add('gpe-accel');
      }
    });
  }
  function restoreAccelLinks() {
    document.querySelectorAll('a[data-gpe-orig]').forEach(function (a) {
      a.setAttribute('href', a.getAttribute('data-gpe-orig'));
      a.removeAttribute('data-gpe-orig');
      a.classList.remove('gpe-accel');
    });
  }

  // ========== 汉化（借鉴 setube：只译界面，不碰用户内容） ==========

  const DICT = new Map([
    ['Pull requests', '拉取请求'], ['Issues', '议题'], ['Actions', '操作'], ['Releases', '发行版'],
    ['Fork', '复刻'], ['Star', '星标'], ['Unstar', '取消星标'], ['Forks', '复刻'], ['Stars', '星标'],
    ['Repository', '存储库'], ['Repositories', '存储库'], ['Explore', '探索'], ['Trending', '趋势'],
    ['Topics', '主题'], ['Collections', '合集'], ['Events', '活动'], ['Discussions', '讨论'],
    ['Sponsors', '赞助'], ['Marketplace', '市场'], ['Pricing', '定价'], ['Enterprise', '企业版'],
    ['Team', '团队'], ['Docs', '文档'], ['Contact', '联系'], ['Terms', '条款'], ['Privacy', '隐私'],
    ['Status', '状态'], ['Manage cookies', '管理 Cookie'], ['Do not share my personal information', '不要分享我的个人信息'],
    ['Home', '首页'], ['Dashboard', '仪表盘'], ['Feed', '动态'], ['Recent activity', '最近活动'],
    ['Starred', '已加星标'], ['Search', '搜索'], ['Search GitHub', '搜索 GitHub'],
    ['Search or jump to…', '搜索或跳转…'], ['Advanced search', '高级搜索'], ['New issue', '新建议题'],
    ['New pull request', '新建拉取请求'], ['Projects', '项目'], ['Wiki', '维基'], ['Security', '安全'],
    ['Insights', '洞察'], ['Settings', '设置'], ['Code', '代码'], ['Open', '开放'], ['Closed', '已关闭'],
    ['Merged', '已合并'], ['Draft', '草稿'], ['Ready for review', '准备接受审查'],
    ['Review changes', '审查变更'], ['Approve', '批准'], ['Request changes', '请求变更'],
    ['Merge pull request', '合并拉取请求'], ['Confirm merge', '确认合并'], ['Squash and merge', '压缩并合并'],
    ['Rebase and merge', '变基并合并'], ['Create a merge commit', '创建合并提交'], ['Commits', '提交'],
    ['Checks', '检查'], ['Files changed', '变更文件'], ['Conversation', '对话'], ['Assignees', '指派'],
    ['Labels', '标签'], ['Milestone', '里程碑'], ['Linked pull requests', '关联的拉取请求'],
    ['Participants', '参与者'], ['Close issue', '关闭议题'], ['Reopen issue', '重新打开议题'],
    ['Close pull request', '关闭拉取请求'], ['Reopen pull request', '重新打开拉取请求'],
    ['Author', '作者'], ['Sort', '排序'], ['Newest', '最新'], ['Oldest', '最早'],
    ['Most commented', '评论最多'], ['Least commented', '评论最少'], ['Recently updated', '最近更新'],
    ['Least recently updated', '最久未更新'], ['Latest', '最新'], ['Pre-release', '预发布'],
    ['Assets', '资产'], ['Source code', '源代码'], ['Packages', '包'], ['Contributors', '贡献者'],
    ['Languages', '语言'], ['About', '关于'], ['Readme', '自述文件'], ['View license', '查看许可证'],
    ['Go to file', '转到文件'], ['Add file', '添加文件'], ['Create new file', '新建文件'],
    ['Upload files', '上传文件'], ['History', '历史'], ['Latest commit', '最新提交'], ['Branches', '分支'],
    ['Tags', '标签'], ['Switch branches/tags', '切换分支/标签'], ['Find file', '查找文件'],
    ['Copy path', '复制路径'], ['Copy permalink', '复制永久链接'], ['Blame', '追溯'],
    ['Normal view', '普通视图'], ['Watch', '关注'], ['Unwatch', '取消关注'], ['Notifications', '通知'],
    ['Unread', '未读'], ['Read', '已读'], ['Done', '完成'], ['Unsubscribe', '取消订阅'],
    ['Participating', '参与中'], ['Watching', '关注中'], ['Customize', '自定义'], ['Profile', '个人资料'],
    ['Your profile', '你的个人资料'], ['Your repositories', '你的存储库'], ['Your projects', '你的项目'],
    ['Your stars', '你的星标'], ['Your gists', '你的 Gist'], ['Your issues', '你的议题'],
    ['Your pull requests', '你的拉取请求'], ['Your discussions', '你的讨论'],
    ['Your organizations', '你的组织'], ['Signed in as', '登录身份'], ['Sign out', '退出登录'],
    ['Sign in', '登录'], ['Sign up', '注册'], ['Set status', '设置状态'], ['Edit status', '编辑状态'],
    ['Busy', '忙碌'], ['Clear status', '清除状态'], ['Follow', '关注'], ['Unfollow', '取消关注'],
    ['Followers', '关注者'], ['Following', '正在关注'], ['Contributions', '贡献'],
    ['Contribution activity', '贡献活动'], ['Popular repositories', '热门存储库'], ['Pinned', '置顶'],
    ['Customize your pins', '自定义置顶'], ['Account', '账户'], ['Appearance', '外观'], ['Billing', '账单'],
    ['Emails', '邮箱'], ['Password and authentication', '密码与认证'], ['Sessions', '会话'],
    ['SSH and GPG keys', 'SSH 与 GPG 密钥'], ['Applications', '应用'], ['Organizations', '组织'],
    ['Moderation', '审核'], ['Blocked users', '已屏蔽用户'], ['Interaction limits', '互动限制'],
    ['Create', '创建'], ['New repository', '新建存储库'], ['New organization', '新建组织'],
    ['New project', '新建项目'], ['Import repository', '导入存储库'], ['New gist', '新建 Gist'],
    ['Compare', '比较'], ['Compare changes', '比较变更'], ['View changes', '查看变更'],
    ['Copy', '复制'], ['Copied!', '已复制！'], ['Download', '下载'], ['Download ZIP', '下载 ZIP'],
    ['View all', '查看全部'], ['See all', '查看全部'], ['Learn more', '了解更多'], ['Dismiss', '忽略'],
    ['Got it', '知道了'], ['Try again', '重试'], ['Retry', '重试'], ['Refresh', '刷新'],
    ['Filter', '筛选'], ['Filters', '筛选器'], ['Clear filters', '清除筛选'], ['Apply', '应用'],
    ['Reset', '重置'], ['Select', '选择'], ['Selected', '已选'], ['Optional', '可选'], ['Required', '必填'],
    ['Description', '描述'], ['Name', '名称'], ['Visibility', '可见性'], ['Private', '私有'],
    ['Public', '公开'], ['Secret', '私密'], ['Internal', '内部'], ['Owner', '所有者'], ['Type', '类型'],
    ['Language', '语言'], ['Updated', '更新于'], ['Created', '创建于'], ['Size', '大小'],
    ['Activity', '活动'], ['Overview', '概览'], ['Users', '用户'], ['Teams', '团队'], ['Members', '成员'],
    ['People', '成员'], ['Invite', '邀请'], ['Remove', '移除'], ['Leave', '离开'], ['Transfer', '转移'],
    ['Rename', '重命名'], ['Export', '导出'], ['Import', '导入'], ['Share', '分享'], ['Save', '保存'],
    ['Cancel', '取消'], ['Delete', '删除'], ['Edit', '编辑'], ['Update', '更新'], ['Submit', '提交'],
    ['Confirm', '确认'], ['Close', '关闭'], ['Reopen', '重新打开'], ['Comment', '评论'],
    ['Leave a comment', '发表评论'], ['Write', '撰写'], ['Preview', '预览'],
    ['Nothing to preview', '暂无可预览内容'], ['Markdown supported', '支持 Markdown'],
    ['Loading…', '加载中…'], ['Loading', '加载中'], ['No results', '无结果'], ['All', '全部'],
    ['None', '无'], ['Default', '默认'], ['Template', '模板'], ['Archive', '归档'], ['Archived', '已归档'],
    ['Previous', '上一页'], ['Next', '下一页'], ['Newer', '较新'], ['Older', '较旧'],
    ['Embed', '嵌入'], ['Clone', '克隆'], ['Raw', '原始'], ['Revisions', '修订'], ['Permalink', '永久链接'],
    ['Create gist', '创建 Gist'], ['Create secret gist', '创建私密 Gist'], ['Create public gist', '创建公开 Gist'],
    ['Discover gists', '发现 Gist'], ['Search gists', '搜索 Gist'], ['All gists', '全部 Gist'],
    ['Starred gists', '星标 Gist'], ['Forked gists', '复刻的 Gist'], ['What are gists?', '什么是 Gist？'],
    ['Instantly share code, notes, and snippets.', '即时分享代码、笔记与片段。'],
    ['Embed this gist', '嵌入此 Gist'], ['Clone this gist', '克隆此 Gist'], ['Download this gist', '下载此 Gist'],
    ['Gist description…', 'Gist 描述…'], ['Add another file', '再添加一个文件'], ['Cancel creation', '取消创建'],
    // 仓库导航与页面（含 Agents / Security and quality 等新标签）
    ['Agents', '智能体'], ['Security and quality', '安全与质量'], ['Security & quality', '安全与质量'],
    ['Deployments', '部署'], ['Environments', '环境'], ['Used by', '使用者'], ['Watchers', '关注者'],
    ['Report repository', '举报存储库'], ['Create a new release', '创建新发行版'], ['Draft a new release', '起草新发行版'],
    ['No releases published', '尚未发布任何发行版'], ['No packages published', '尚未发布任何包'],
    ['No deployments', '暂无部署'], ['Add a README', '添加自述文件'], ['Add a description', '添加描述'],
    ['Add topics', '添加主题'], ['Open in GitHub Desktop', '在 GitHub Desktop 中打开'],
    ['Filter files', '筛选文件'], ['Search this repository', '搜索此存储库'], ['Tree', '目录树'],
    ['No results matched your search.', '没有匹配的搜索结果。'], ['Jump to', '跳转到'],
    ['Community', '社区'], ['Traffic', '流量'], ['Network', '网络'], ['New', '新建'],
    // 安全与质量页
    ['Findings', '发现'], ['Reporting', '报告'], ['Security policy', '安全策略'], ['Security policies', '安全策略'],
    ['Security overview', '安全概览'], ['View security policy', '查看安全策略'],
    ['Set up security policy', '设置安全策略'], ['No security policy', '无安全策略'],
    ['Dependabot alerts', 'Dependabot 警报'], ['Code scanning alerts', '代码扫描警报'],
    ['Secret scanning alerts', '机密扫描警报'], ['Code scanning', '代码扫描'], ['Secret scanning', '机密扫描'],
    ['Security advisories', '安全公告'], ['Advisories', '安全公告'], ['Vulnerabilities', '漏洞'],
    ['Malware', '恶意软件'], ['Dependency graph', '依赖关系图'], ['Disabled', '已禁用'], ['Enabled', '已启用'],
    ['Define how users should report security vulnerabilities for this repository', '定义用户应如何报告此存储库的安全漏洞'],
    ['Get notified when one of your dependencies has a vulnerability', '当依赖项存在漏洞时收到通知'],
    ['Advanced Security is only available for Organizations', 'Advanced Security 仅适用于组织'],
    ['Policy', '策略'], ['Code security', '代码安全'], ['Secret protection', '机密保护'],
    ['No security policy detected', '未检测到安全策略'], ['Add a security policy', '添加安全策略'],
    ['Set up a security policy', '设置安全策略'],
    ['This project has not set up a SECURITY.md file yet.', '此项目尚未设置 SECURITY.md 文件。'],
    ['This project has not set up a', '此项目尚未设置'], ['file yet.', '文件。'],
    ['Advanced Security is only available for', 'Advanced Security 仅适用于'],
    ["There aren't any published security advisories", '尚未发布任何安全公告'],
    // 个人主页 / 贡献图
    ['Contribution settings', '贡献设置'], ['Contribution Graph', '贡献图'], ['Contribution graph', '贡献图'],
    ['Contribution Calendar', '贡献日历'], ['Day of Week', '星期'],
    ['Learn how we count contributions', '了解我们如何统计贡献'], ['Less', '少'], ['More', '更多'],
    ['No contributions', '无贡献'], ['Low contributions', '低活跃贡献'], ['Medium-low contributions', '中低活跃贡献'],
    ['Medium-high contributions', '中高活跃贡献'], ['High contributions', '高活跃贡献'],
    ['Skip to contributions year list', '跳到贡献年份列表'], ['Skip to content', '跳到正文'],
    ['Show more activity', '显示更多活动'], ['GitHub profile guide', 'GitHub 个人资料指南'],
    ['Seeing something unexpected? Take a look at the', '遇到意外情况？查看'],
    ['Seeing something unexpected? Take a look at the GitHub profile guide.', '遇到意外情况？查看 GitHub 个人资料指南。'],
    ['Highlights', '亮点'], ['Achievements', '成就'], ['Joined GitHub', '加入 GitHub'],
    ['Block or Report', '屏蔽或举报'], ['Report abuse', '举报滥用'], ['Share profile', '分享个人资料'],
    ['Edit profile', '编辑个人资料'], ['Pronouns', '代词'], ['Location', '位置'], ['Website', '网站'],
    ['Social accounts', '社交账号'], ['Links', '链接'], ['Sponsor', '赞助'], ['Sponsoring', '赞助中'],
    ['Activity overview', '活动概览'], ['Published', '发布于'],
    // 月份与星期
    ['January', '1 月'], ['February', '2 月'], ['March', '3 月'], ['April', '4 月'], ['May', '5 月'], ['June', '6 月'],
    ['July', '7 月'], ['August', '8 月'], ['September', '9 月'], ['October', '10 月'],
    ['November', '11 月'], ['December', '12 月'], ['Jan', '1 月'], ['Feb', '2 月'], ['Mar', '3 月'],
    ['Apr', '4 月'], ['Jun', '6 月'], ['Jul', '7 月'], ['Aug', '8 月'], ['Sep', '9 月'], ['Oct', '10 月'],
    ['Nov', '11 月'], ['Dec', '12 月'],
    ['Sunday', '周日'], ['Monday', '周一'], ['Tuesday', '周二'], ['Wednesday', '周三'], ['Thursday', '周四'],
    ['Friday', '周五'], ['Saturday', '周六'], ['Sun', '周日'], ['Mon', '周一'], ['Tue', '周二'],
    ['Wed', '周三'], ['Thu', '周四'], ['Fri', '周五'], ['Sat', '周六'],
    // 通用界面补充
    ['Change theme', '更改主题'], ['Color mode', '颜色模式'], ['Appearance settings', '外观设置'],
    ['Filter repositories', '筛选存储库'], ['Find a repository…', '查找存储库…'], ['Last updated', '最后更新'],
    ['Most stars', '最多星标'], ['Most forks', '最多复刻'], ['Recently starred', '最近加星'],
    ['Select type', '选择类型'], ['Select language', '选择语言'], ['Sort by', '排序方式'],
    ['Hide', '隐藏'], ['Show', '显示'], ['No repositories found', '未找到存储库'], ['Beta', '测试版'],
    ['Feedback', '反馈'], ['Give feedback', '提供反馈'], ['Report a problem', '报告问题'],
    ['Release notes', '发行说明'], ['Back to top', '返回顶部'],
    ['Products', '产品'], ['Developers', '开发者'], ['Businesses', '企业'], ['Resources', '资源'],
    ['Solutions', '解决方案'], ['Open Source', '开源'], ['Support', '支持'],
    ['followers', '位关注者'], ['following', '人正在关注'], ['Block or report user', '屏蔽或举报用户'],
    ['Report user', '举报用户'], ['User profile', '用户主页'], ['Forked from', '复刻自']
  ]);

  // 组织设置 / 组织管理页面专用词典（仅 isOrgPage() 命中时生效，优先于全局词典，
  // 用于修正 Read/Write 等上下文冲突词条并补齐组织设置各子页与弹窗文案）
  const ORG_DICT = new Map([
    ['Organization', '组织'], ['settings', '设置'], ['Switch', '切换'], ['context', '上下文'],
    ['Organization navigation', '组织导航'], ['Global navigation menu', '全局导航菜单'],
    ['Breadcrumbs', '面包屑导航'], ['Footer', '页脚'], ['Footer navigation', '页脚导航'],
    ['Dismiss error', '关闭错误'], ['Open Copilot…', '打开 Copilot…'],
    ['Open quick search dialog, type / to search', '打开快速搜索对话框，输入 / 进行搜索'],
    ['GitHub Homepage', 'GitHub 主页'], ['to search', '进行搜索'], ['then', '然后'],
    ['More actions, you have unread notifications', '更多操作，你有未读通知'],
    ['General', '常规'], ['Policies', '策略'],
    ['Access', '访问权限'], ['Billing and licensing', '账单与许可'],
    ['Organization roles', '组织角色'], ['Repository roles', '存储库角色'],
    ['Member privileges', '成员权限'], ['Import/Export', '导入/导出'],
    ['Code, planning, and automation', '代码、规划与自动化'], ['Custom properties', '自定义属性'],
    ['Codespaces', '代码空间'], ['Planning', '规划'],
    ['Webhooks', 'Web 钩子'], ['Pages', 'Pages 页面'],
    ['Authentication security', '身份验证安全'], ['Advanced Security', '高级安全'],
    ['Code quality', '代码质量'], ['Deploy keys', '部署密钥'],
    ['Compliance', '合规'], ['Verified and approved domains', '已验证和已批准域'],
    ['Secrets and variables', '机密和变量'], ['Third-party Access', '第三方访问'],
    ['Installed GitHub Apps', '已安装的 GitHub Apps'], ['OAuth app policy', 'OAuth 应用策略'],
    ['Personal access tokens', '个人访问令牌'], ['Integrations', '集成'],
    ['Scheduled reminders', '计划提醒'], ['Logs', '日志'],
    ['Deleted repositories', '已删除的存储库'], ['Developer settings', '开发者设置'],
    ['Organization settings', '组织设置'], ['Feature Release Label: Public preview', '功能发布标签：公开预览'],
    ['Runner type', '运行器类型'], ['Policy insights', '策略洞察'],
    ['Runners', '运行器'], ['Runner groups', '运行器组'],
    ['Caches', '缓存'], ['Cloud', '云端'],
    ['Code review', '代码审查'], ['Internet access', '互联网访问'],
    ['Private registries', '私有注册表'], ['Off', '关闭'],
    ['Code review limits', '代码审查限制'], ['Moderators', '审核员'],
    ['results', '条结果'], ['Close menu', '关闭菜单'],
    ['GitHub Copilot', 'GitHub Copilot'], ['encrypted', '加密'],
    ['Close dialog', '关闭对话框'], ['Start free for 30 days', '免费试用 30 天'],
    ['Two-factor authentication', '双重身份验证'], ['Please reload this page', '请重新加载此页面'],
    ['Issue types', '议题类型'], ['Issue fields', '议题字段'],
    ['Recommended', '推荐'], ['Copilot code review', 'Copilot 代码审查'],
    ['Please consider', '请考虑'], ['upgrading your plan', '升级你的计划'],
    ['if you require this functionality.', '如果你需要此功能。'], ['Organization secrets', '组织机密'],
    ['This organization has no secrets.', '此组织没有机密。'], ['New organization secret', '新建组织机密'],
    ['Active tokens', '活跃令牌'], ['Pending requests', '待处理请求'],
    ['OAuth Apps', 'OAuth 应用'], ['Registered GitHub Apps', '已注册的 GitHub Apps'],
    ['Publisher Verification', '发布者验证'], ['You haven\'t created any policies', '你尚未创建任何策略'],
    ['Learn more about', '了解更多关于'], ['policies', '策略'],
    ['New policy', '新建策略'], ['items', '项'],
    ['and', '和'], ['Search by username, full name or email address', '按用户名、全名或电子邮件地址搜索'],
    ['Organization permissions', '组织权限'], ['Outside collaborators', '外部协作者'],
    ['Pending collaborators', '待处理协作者'], ['Invitations', '邀请'],
    ['Failed invitations', '失败的邀请'], ['Security Managers', '安全管理员'],
    ['Invite member', '邀请成员'], ['You are the only owner of this organization! We recommend a minimum of two people within each organization have the owner role.', '你是此组织的唯一所有者！建议每个组织至少有两名成员拥有所有者角色。'],
    ['Membership', '成员关系'], ['Member', '成员'],
    ['Membership via:', '成员资格来源：'], ['direct assignment', '直接分配'],
    ['Authenticate your members with SAML single sign-on', '使用 SAML 单点登录验证成员'], ['dismiss this message', '关闭此消息'],
    ['Not available', '不可用'], ['SAML single sign-on', 'SAML 单点登录'],
    ['Copilot in the cloud', '云端 Copilot'], ['All repositories', '所有存储库'],
    ['Let repositories decide', '由存储库决定'], ['Learn about GitHub Actions runners.', '了解 GitHub Actions 运行器。'],
    ['Standard GitHub runner', '标准 GitHub 运行器'], ['Add a domain', '添加域'],
    ['Configurations', '配置'], ['Global settings', '全局设置'],
    ['Secrets and variables allow you to manage reusable configuration data. Secrets are', '机密和变量可让你管理可复用的配置数据。机密是'], ['and are used for sensitive data.', '并用于敏感数据。'],
    ['Learn more about encrypted secrets', '了解更多关于加密机密'], ['. Variables are shown as plain text and are used for', '。变量以纯文本显示，用于'],
    ['non-sensitive', '非敏感'], ['data.', '数据。'],
    ['Learn more about variables', '了解更多关于变量'], ['Secrets', '机密'],
    ['Variables', '变量'], ['Secrets or variables tab', '机密或变量标签页'],
    ['Organization secrets cannot be used by private repositories with your plan.', '在当前计划下，私有存储库无法使用组织机密。'], ['collaborator', '协作者'],
    ['Fine-grained personal access tokens', '细粒度个人访问令牌'], ['Permissions', '权限'],
    ['Filter by owner', '按所有者筛选'], ['Filter by repository', '按存储库筛选'],
    ['Filter by permission', '按权限筛选'], ['Sponsorship log', '赞助日志'],
    ['Audit log', '审计日志'], ['Organization display name', '组织显示名称'],
    ['Email (will be public)', '电子邮件（将公开）'], ['URL', '网址'],
    ['Billing email', '账单邮箱'], ['(Private)', '（私有）'],
    ['Add more billing email recipients in the', '在以下页面添加更多账单邮箱收件人：'], ['billing page', '账单页面'],
    ['Gravatar email', 'Gravatar 邮箱'], ['Sponsors update email', '赞助者更新邮箱'],
    ['The developers and organizations that your organization sponsors can send you updates to this email.', '你的组织所赞助的开发者和组织可以向此邮箱发送更新。'], ['Update profile', '更新个人资料'],
    ['Profile picture', '头像'], ['Upload new picture', '上传新头像'],
    ['Note: To apply for a publisher verification your organization\'s profile picture should not be irrelevant, abusive or vulgar. It should not be a default image provided by GitHub.', '注意：申请发布者验证时，你的组织头像不应无关、辱骂或低俗，也不应使用 GitHub 提供的默认图片。'], ['Product guidance and recommendations', '产品引导与推荐'],
    ['Allow GitHub to use product usage data to provide members of your organization with personalized product guidance and recommendations.', '允许 GitHub 使用产品使用数据，为组织成员提供个性化的产品引导和推荐。'], ['In-product messages', '产品内消息'],
    ['Promotions', '促销'], ['Notify account admins about exclusive GitHub products, services, offers, and events.', '向账户管理员通知独家的 GitHub 产品、服务、优惠和活动。'],
    ['Member requests', '成员请求'], ['Allow members in your organization to request access to products, budget, or features.', '允许组织成员申请使用产品、预算或功能。'],
    ['Tips', '提示'], ['Show your organization members tips about enabled products and features.', '向组织成员显示有关已启用产品和功能的提示。'],
    ['Customer Research', '客户研究'], ['Allow GitHub to contact members in your organization for research and feedback surveys.', '允许 GitHub 联系组织成员进行研究与反馈调查。'],
    ['Link Patreon account', '关联 Patreon 账户'], ['Connect a Patreon account for', '关联 Patreon 账户以'],
    ['to sponsor maintainers with. Get recognition on GitHub for sponsorships made on Patreon when the sponsored person has linked Patreon and GitHub, too, and has a public GitHub Sponsors profile.', '赞助维护者。当被赞助者同时关联了 Patreon 和 GitHub，并拥有公开的 GitHub Sponsors 主页时，在 Patreon 上进行的赞助也可在 GitHub 上获得认可。'], ['Connect with Patreon', '关联 Patreon'],
    ['GitHub Developer Program', 'GitHub 开发者计划'], ['Building an application, service, or tool that integrates with GitHub?', '正在构建与 GitHub 集成的应用、服务或工具？'],
    ['Join the GitHub Developer Program', '加入 GitHub 开发者计划'], [', or read more about it at our', '，或在我们网站了解更多：'],
    ['GitHub developer program', 'GitHub 开发者计划'], ['Terms of Service', '服务条款'],
    ['Standard', '标准版'], ['Best for individuals wanting the freedom to move data and remain independent of a corporation.', '最适合希望自由迁移数据并保持独立于公司的个人。'],
    ['Read the Standard Terms of Service', '阅读标准服务条款'], ['Corporate', '企业版'],
    ['Best for businesses that need to protect their intellectual property and secure visibility into their data.', '最适合需要保护知识产权并安全掌控数据可见性的企业。'], ['Read the GitHub customer agreement', '阅读 GitHub 客户协议'],
    ['Sign GitHub customer terms', '签署 GitHub 客户条款'], ['Danger zone', '危险区域'],
    ['Rename organization', '重命名组织'], ['Renaming your organization can have', '重命名组织可能会带来'],
    ['unintended side effects', '意外副作用'], ['Archive this organization', '归档此组织'],
    ['Mark this organization and all its repositories as archived and read-only.', '将此组织及其所有存储库标记为已归档且只读。'], ['Delete this organization', '删除此组织'],
    ['Once deleted, it will be gone forever. Please be certain.', '一旦删除，将永久消失。请务必确认。'], ['Accept GitHub customer agreement', '接受 GitHub 客户协议'],
    ['Delete organization', '删除组织'], ['Repository policies', '存储库策略'],
    ['Define whether members can perform operations on repositories such as delete and transfer.', '定义成员是否可以对存储库执行删除、转移等操作。'], ['Organization rulesets won\'t be enforced', '组织规则集不会被执行'],
    ['until you upgrade this organization account to GitHub Team.', '直到你将此组织账户升级到 GitHub Team。'], ['Usage', '用量'],
    ['AI usage', 'AI 用量'], ['Budgets and alerts', '预算与提醒'],
    ['Licensing', '许可'], ['Payment information', '付款信息'],
    ['Payment history', '付款历史'], ['Additional billing details', '其他账单详情'],
    ['Current metered usage', '当前按量计费用量'], ['Gross metered usage for December 1 - December 31, 2026.', '2026 年 12 月 1 日至 12 月 31 日的按量计费总用量。'],
    ['Current included usage', '当前包含的用量'], ['More details', '更多详情'],
    ['Included usage discounts for December 1 - December 31, 2026.', '2026 年 12 月 1 日至 12 月 31 日包含的用量折扣。'], ['Next payment due', '下次应付金额'],
    ['Subscriptions', '订阅'], ['Manage subscriptions', '管理订阅'],
    ['GitHub Free', 'GitHub Free'], ['per', '每'],
    ['month', '月'], ['Metered usage', '按量计费用量'],
    ['Timeframe: Current month', '时间范围：当前月份'], ['Usage by products', '按产品划分的用量'],
    ['Products selector navigation', '产品选择器导航'], ['Git LFS', 'Git LFS'],
    ['Models', '模型'], ['Billable usage', '计费用量'],
    ['View details', '查看详情'], ['Total billable usage after subtracting discounts from consumed usage', '扣除已消耗用量折扣后的计费总用量'],
    ['consumed usage', '已消耗用量'], ['discounts', '折扣'],
    ['Billable spend for Actions and Actions Runners for the selected timeframe. Applicable discounts cover Actions usage in public repositories and included usage for Actions minutes and storage.', '所选时间范围内 Actions 和 Actions Runners 的计费支出。适用折扣涵盖公共存储库中的 Actions 用量，以及 Actions 分钟数和存储空间的包含用量。'], ['Included usage', '包含用量'],
    ['Manage budgets', '管理预算'], ['Compute', '计算'],
    ['Actions and Packages storage', 'Actions 与 Packages 存储'], ['Included usage limits reset in', '包含用量限额重置倒计时'],
    ['day', '天'], ['Usage by repository', '按存储库划分的用量'],
    ['No usage found', '未找到用量'], ['Products selector', '产品选择器'],
    ['Minus', '减'], ['Included compute usage', '包含的计算用量'],
    ['Role management', '角色管理'], ['Role assignments', '角色分配'],
    ['Organization roles are used to grant access to specific organization and repository settings. Repository permissions are granted across every repository in the organization.', '组织角色用于授予对特定组织和存储库设置的访问权限。存储库权限会授予组织中的每个存储库。'], ['All-repository read', '所有存储库读取'],
    ['Grants read access to all repositories in the organization.', '授予对组织中所有存储库的读取权限。'], ['All-repository write', '所有存储库写入'],
    ['Grants write access to all repositories in the organization.', '授予对组织中所有存储库的写入权限。'], ['All-repository triage', '所有存储库分诊'],
    ['Grants triage access to all repositories in the organization.', '授予对组织中所有存储库的分诊权限。'], ['All-repository moderate', '所有存储库审核'],
    ['Grants Moderate access to all repositories in the organization.', '授予对组织中所有存储库的审核权限。'], ['All-repository maintain', '所有存储库维护'],
    ['Grants maintenance access to all repositories in the organization.', '授予对组织中所有存储库的维护权限。'], ['All-repository admin', '所有存储库管理员'],
    ['Grants admin access to all repositories in the organization.', '授予对组织中所有存储库的管理员权限。'], ['Apps manager', '应用管理员'],
    ['Grants the ability to manage all GitHub Apps owned by an organization.', '授予管理组织拥有的所有 GitHub Apps 的能力。'], ['CI/CD Admin', 'CI/CD 管理员'],
    ['Grants admin access to manage Actions policies, runners, runner groups, network configurations, secrets, variables, and usage metrics for an organization.', '授予管理组织 Actions 策略、运行器、运行器组、网络配置、机密、变量和用量指标的管理员权限。'], ['Security manager', '安全管理员'],
    ['Grants the ability to manage security policies, security alerts, and security configurations for an organization and all its repositories.', '授予管理组织及其所有存储库的安全策略、安全警报和安全配置的能力。'], ['Open-source license manager', '开源许可管理员'],
    ['Grants the ability to review open-source license compliance closure requests and update repository license policies.', '授予审查开源许可合规关闭请求并更新存储库许可策略的能力。'], ['Roles are used to grant access and permissions for teams and members.', '角色用于为团队和成员授予访问权限和许可。'],
    ['Pre-defined roles', '预定义角色'], ['You can', '你可以'],
    ['set the base role', '设置基础角色'], ['for this organization from one of these roles.', '从此类角色中为此组织设置。'],
    ['Read and clone repositories. Open and comment on issues and pull requests.', '读取和克隆存储库。开启并评论议题和拉取请求。'], ['Triage', '分诊'],
    ['Read permissions plus manage issues and pull requests.', '读取权限，外加管理议题和拉取请求。'], ['Moderate', '审核'],
    ['Triage permissions plus edit and moderate issues, manage labels, milestones, etc.', '分诊权限，外加编辑和审核议题、管理标签和里程碑等。'], ['Triage permissions plus read, clone and push to repositories.', '分诊权限，外加读取、克隆和推送到存储库。'],
    ['Maintain', '维护'], ['Write permissions plus manage issues, pull requests and some repository settings.', '写入权限，外加管理议题、拉取请求和部分存储库设置。'],
    ['Admin', '管理员'], ['Full access to repositories including sensitive and destructive actions.', '对存储库的完全访问权限，包括敏感和破坏性操作。'],
    ['Modify Admin Role', '修改管理员角色'], ['Create custom roles with GitHub Enterprise', '使用 GitHub Enterprise 创建自定义角色'],
    ['Enterprise accounts offer organizations more granular control over permissions by allowing you to configure up to 20 custom repository roles. This enables greater control over who and how your users access code and data in your organization.', '企业账户允许组织配置最多 20 个自定义存储库角色，从而更精细地控制权限，更好地掌控组织内用户访问代码和数据的方式。'], ['Base permissions', '基础权限'],
    ['Base permissions to the organization’s repositories apply to all members and excludes outside collaborators. Since organization members can have permissions from multiple sources, members and collaborators who have been granted a higher level of access than the base permissions will retain their higher permission privileges.', '组织存储库的基础权限适用于所有成员，不包含外部协作者。由于组织成员可能拥有来自多个来源的权限，被授予高于基础权限的成员和协作者将保留其更高的权限。'], ['Repository creation', '存储库创建'],
    ['Members will be able to create only selected repository types. Outside collaborators can never create repositories.', '成员只能创建所选类型的存储库。外部协作者永远无法创建存储库。'], ['Members will be able to create public repositories, visible to anyone.', '成员将能够创建公开存储库，任何人都可见。'],
    ['Why is this option disabled?', '为什么此选项被禁用？'], ['Members will be able to create private repositories, visible to organization members with permission.', '成员将能够创建私有存储库，仅对具有权限的组织成员可见。'],
    ['Repository forking', '存储库复刻'], ['Allow forking of private repositories', '允许复刻私有存储库'],
    ['If enabled, forking is allowed on private and public repositories. If disabled, forking is only allowed on public repositories. This setting is also configurable per-repository.', '如果启用，允许复刻私有和公开存储库。如果禁用，仅允许复刻公开存储库。此设置也可按存储库单独配置。'], ['Repository discussions', '存储库讨论'],
    ['Allow users with read access to create discussions', '允许拥有读取权限的用户创建讨论'], ['If disabled, discussion creation is limited to users with at least triage permission. Users with read access can still comment on discussions.', '如果禁用，只有至少拥有分诊权限的用户才能创建讨论。拥有读取权限的用户仍然可以评论讨论。'],
    ['Projects base permissions', '项目基础权限'], ['Projects created by members will default to the selected role below.', '成员创建的项目将默认使用下方所选角色。'],
    ['Pages creation', 'Pages 创建'], ['Members will be able to publish sites with only the selected access controls.', '成员只能使用所选访问控制发布站点。'],
    ['Members will be able to create public sites, visible to anyone.', '成员将能够创建公开站点，任何人都可见。'], ['Members will be able to create private sites, visible to anyone with permission.', '成员将能够创建私有站点，仅对具有权限的人可见。'],
    ['App access requests', '应用访问请求'], ['Choose who can request GitHub or OAuth apps to use with resources in this organization', '选择谁可以请求使用 GitHub 或 OAuth 应用访问此组织中的资源'],
    ['Members and outside collaborators', '成员和外部协作者'], ['Both members and outside collaborators can request apps for this organization.', '成员和外部协作者都可以为此组织请求应用。'],
    ['Members only', '仅成员'], ['Members can request apps, while outside collaborators cannot.', '成员可以请求应用，外部协作者不可以。'],
    ['Disable app access requests', '禁用应用访问请求'], ['Neither members nor outside collaborators can request apps.', '成员和外部协作者都不能请求应用。'],
    ['GitHub Apps', 'GitHub Apps'], ['Allow repository admins to install GitHub Apps for their repositories.', '允许存储库管理员为其存储库安装 GitHub Apps。'],
    ['Repository admins will be able to install and configure GitHub Apps on their repositories without requesting first, if the app doesn\'t require organization or repository administration permissions.', '如果应用不需要组织或存储库管理权限，存储库管理员将能够在无需事先请求的情况下在其存储库上安装和配置 GitHub Apps。'], ['Admin repository permissions', '存储库管理员权限'],
    ['Repository visibility change', '存储库可见性更改'], ['Allow members to change repository visibilities for this organization', '允许成员更改此组织的存储库可见性'],
    ['If enabled, members with admin permissions for the repository will be able to change its visibility. If disabled, only organization owners can change repository visibilities.', '如果启用，拥有存储库管理员权限的成员将能够更改其可见性。如果禁用，只有组织所有者可以更改存储库可见性。'], ['Repository deletion and transfer', '存储库删除和转移'],
    ['Allow members to delete or transfer repositories for this organization', '允许成员删除或转移此组织的存储库'], ['If enabled, members with admin permissions for the repository will be able to delete or transfer', '如果启用，拥有存储库管理员权限的成员将能够删除或转移'],
    ['public', '公开'], ['private', '私有'],
    ['repositories. If disabled, only organization owners can delete or transfer repositories.', '存储库。如果禁用，只有组织所有者可以删除或转移存储库。'], ['Issue deletion', '议题删除'],
    ['Allow repository administrators to delete issues for this organization', '允许存储库管理员删除此组织的议题'], ['If enabled, members with admin permissions for the repository will be able to delete issues. If disabled, only organization owners can delete issues.', '如果启用，拥有存储库管理员权限的成员将能够删除议题。如果禁用，只有组织所有者可以删除议题。'],
    ['Learn more about allowing people to delete issues in your organization', '了解更多关于允许他人删除组织议题的信息'], ['Branch renames', '分支重命名'],
    ['Allow repository administrators to rename branches protected by organization rules', '允许存储库管理员重命名受组织规则保护的分支'], ['If enabled, members with admin permissions for the repository will be able to rename branches targeted by organization-level rulesets, provided the new name is still covered by those same rulesets or the repository admin has bypass permission. If disabled, only organization owners can rename such branches.', '如果启用，拥有存储库管理员权限的成员将能够重命名组织级规则集所针对的分支，前提是新名称仍被同一规则集覆盖，或者存储库管理员拥有绕过权限。如果禁用，只有组织所有者可以重命名此类分支。'],
    ['Member team permissions', '成员团队权限'], ['Team creation rules', '团队创建规则'],
    ['Allow members to create teams', '允许成员创建团队'], ['If enabled, any member of the organization will be able to create new teams. If disabled, only organization owners can create new teams.', '如果启用，组织的任何成员都将能够创建新团队。如果禁用，只有组织所有者可以创建新团队。'],
    ['Mannequins', '马甲账号'], ['Attribution Invitations', '归属邀请'],
    ['There are no mannequins in this organization', '此组织中没有马甲账号'], ['Import/Export Navigation', '导入/导出导航'],
    ['Mannequins represent authors of imported contributions. They do not have profile pages and cannot sign in. Their contributions can be reattributed to other members of your organization.', '马甲账号代表导入贡献的作者。它们没有个人资料页，也无法登录。其贡献可以重新归属给组织中的其他成员。'], ['You can block a user to deny them access to repositories and more.', '你可以屏蔽用户，拒绝其访问存储库等资源。'],
    ['Learn more about blocking a user', '了解更多关于屏蔽用户的信息'], ['Block a user', '屏蔽用户'],
    ['Block user', '屏蔽用户'], ['Currently blocked', '当前已屏蔽'],
    ['Search by username, full name, or public email', '按用户名、全名或公开邮箱搜索'], ['You have not blocked anyone.', '你尚未屏蔽任何人。'],
    ['Temporarily restrict which external users can interact with your repositories (comment, open issues, or create pull requests) for a configurable period of time. Users who are members of this organization will not be affected by these limits.', '在可配置的时间段内临时限制哪些外部用户可以与你的存储库交互（评论、开启议题或创建拉取请求）。此组织的成员不受这些限制影响。'], ['This may be used to force a "cool-down" period during heated discussions or prevent unwanted interactions.', '这可用于在激烈讨论期间强制设置“冷却”期，或防止不必要的互动。'],
    ['Interaction limits may already exist in your organization\'s', '你的组织中可能已存在互动限制：'], ['public repositories', '公开存储库'],
    ['. Any changes here will override those limits.', '。此处的任何更改都将覆盖这些限制。'], ['Limit to existing users', '限制为现有用户'],
    ['Users that have recently created their account will be unable to interact with this organization\'s repositories.', '最近创建账户的用户将无法与此组织的存储库交互。'], ['New users', '新用户'],
    ['Collaborators', '协作者'], ['Organization members', '组织成员'],
    ['Enable', '启用'], ['Limit to prior contributors', '限制为先前贡献者'],
    ['Users that have not previously committed to the default branch of a repository in this organization will be unable to interact with that repository.', '先前未向此组织中存储库默认分支提交过的用户将无法与该存储库交互。'], ['Limit to repository collaborators', '限制为存储库协作者'],
    ['Users that are not collaborators of a repository in this organization will not be able to interact with that repository.', '不是此组织中存储库协作者的用户将无法与该存储库交互。'], ['Pull request limits', '拉取请求限制'],
    ['Restrict how many pull requests users without write access can have open at one time in any single public repository in this organization. A limit configured on an individual repository overrides this setting. This setting stays in effect until you change it.', '限制没有写入权限的用户在此组织的任一公开存储库中同时可开启的拉取请求数量。单个存储库上配置的限制会覆盖此设置。此设置会一直生效，直到你更改它。'], ['Currently, users without write access can open an unlimited number of pull requests.', '目前，没有写入权限的用户可以开启无限数量的拉取请求。'],
    ['Limit open pull requests from users without write access', '限制没有写入权限的用户开启拉取请求'], ['Enable interaction limit to existing users', '为现有用户启用互动限制'],
    ['Enable interaction limit to prior contributors', '为先前贡献者启用互动限制'], ['Enable interaction limit to repository collaborators', '为存储库协作者启用互动限制'],
    ['Restrict users who are permitted to approve or request changes on pull requests in public repositories within this organization.', '限制允许在此组织内公开存储库的拉取请求上批准或请求变更的用户。'], ['Code review limits may already be specified by individual repositories. Any changes here will override those limits until unset.', '各个存储库可能已指定代码审查限制。此处的任何更改都会覆盖这些限制，直到取消设置。'],
    ['Code review limits are currently managed individually for all repositories. Enable limits to permit only users who have explicitly been granted access to each repository to submit reviews that "approve" or "request changes". Remove limits to allow all users to submit pull request reviews. All users able to submit comment pull request reviews will continue to be able to do so.', '目前所有存储库的代码审查限制都单独管理。启用限制后，只有明确获得每个存储库访问权限的用户才能提交“批准”或“请求变更”的审查。移除限制后，所有用户都可以提交拉取请求审查。所有能够提交评论式拉取请求审查的用户仍可继续这样做。'], ['Limit reviews on all repositories', '限制所有存储库的审查'],
    ['Remove review limits from all repositories', '移除所有存储库的审查限制'], ['You can add organization members or teams as moderators for your organization. Moderators can block and unblock users from the organization, minimize comments, and manage interaction limits for all public organization repositories.', '你可以将组织成员或团队添加为组织的审核员。审核员可以屏蔽和解屏组织用户、折叠评论，并管理所有公开组织存储库的互动限制。'],
    ['You may add up to', '你最多可以添加'], ['members or teams as moderators.', '名成员或团队作为审核员。'],
    ['You don\'t have any moderators for this organization.', '此组织没有审核员。'], ['Rulesets', '规则集'],
    ['Ruleset insights', '规则集洞察'], ['Ruleset dashboard', '规则集仪表盘'],
    ['Repository default branch', '存储库默认分支'], ['Choose the default branch for new repositories in this organization. You might want to change the default name due to different workflows, or because your integrations still require “master” as the default branch name. You can always change the default branch name on individual repositories.', '为此组织中的新存储库选择默认分支。你可能因工作流不同，或集成仍要求使用“master”作为默认分支名而需要更改默认名称。你随时可以在单个存储库上更改默认分支名。'],
    ['Learn more about default branches.', '了解更多关于默认分支的信息。'], ['Commit signoff', '提交签署'],
    ['Choose whether repositories will require contributors to sign off on commits they make through GitHub\'s web interface. Signing off is a way for contributors to affirm that their commit complies with the repository\'s terms, commonly the', '选择存储库是否要求贡献者对其通过 GitHub 网页界面所做的提交进行签署。签署是贡献者确认其提交符合存储库条款的一种方式，通常对应'], ['Developer Certificate of Origin (DCO)', '开发者原创声明（DCO）'],
    ['Learn more about signing off on commits', '了解更多关于提交签署的信息'], ['No policy', '无策略'],
    ['Commit comments', '提交评论'], ['Choose whether', '选择是否'],
    ['commit comments', '提交评论'], ['are enabled or disabled by default for repositories in this organization. Individual repositories can override this default. Existing commit comments are not affected by this setting and will remain viewable, editable, and deletable.', '默认为此组织中的存储库启用或禁用。单个存储库可以覆盖此默认值。现有提交评论不受此设置影响，仍可查看、编辑和删除。'],
    ['Commit comments:', '提交评论：'], ['Enabled by default', '默认启用'],
    ['Choose whether repositories will publish immutable releases. Immutable releases improve security by disallowing changes to assets and tags after the release is published.', '选择存储库是否发布不可变发行版。不可变发行版会在发行版发布后禁止更改资产和标签，从而提高安全性。'], ['Repository labels', '存储库标签'],
    ['Set the labels that will be included when a new repository is created in this organization.', '设置在此组织中创建新存储库时将包含的标签。'], ['Learn more about managing default labels for your organization.', '了解更多关于管理组织默认标签的信息。'],
    ['New label', '新建标签'], ['labels', '标签'],
    ['accessibility', '无障碍'], ['Barrier affecting people with disabilities', '影响残障人士的障碍'],
    ['bug', '缺陷'], ['Something isn\'t working', '某些功能无法正常工作'],
    ['documentation', '文档'], ['Improvements or additions to documentation', '文档的改进或补充'],
    ['duplicate', '重复'], ['This issue or pull request already exists', '此议题或拉取请求已存在'],
    ['enhancement', '增强'], ['New feature or request', '新功能或请求'],
    ['good first issue', '适合新手'], ['Good for newcomers', '适合新贡献者'],
    ['help wanted', '需要帮助'], ['Extra attention is needed', '需要额外关注'],
    ['invalid', '无效'], ['This doesn\'t seem right', '这似乎不正确'],
    ['question', '问题'], ['Further information is requested', '需要更多信息'],
    ['wontfix', '不修复'], ['This will not be worked on', '此问题不会被处理'],
    ['Loading...', '加载中...'], ['Pull request policies', '拉取请求策略'],
    ['No pull request policies yet', '尚无拉取请求策略'], ['Create a policy to automatically enroll matching pull requests in Agent merge.', '创建策略以自动将匹配的拉取请求纳入 Agent merge。'],
    ['New pull request policy', '新建拉取请求策略'], ['Invite Member', '邀请成员'],
    ['Invite a billing manager', '邀请账单管理员'], ['Authenticate members with', '使用以下方式验证成员：'],
    ['Try it in a 30-day trial of GitHub Enterprise.', '在 GitHub Enterprise 30 天试用中体验。'], ['To manage Codespace ownership settings, please', '要管理 Codespace 所有权设置，请'],
    ['upgrade your plan', '升级你的计划'], ['to enable your organization.', '以为你的组织启用此功能。'],
    ['Codespaces access', '代码空间访问'], ['Manage access to GitHub Codespaces for your organization\'s members on private and internal repositories. Codespaces are always available on public repositories.', '管理组织成员在私有和内部存储库上访问 GitHub Codespaces 的权限。公开存储库始终可以使用 Codespaces。'],
    ['By enabling Codespaces, you agree to GitHub’s', '启用 Codespaces 即表示你同意 GitHub 的'], ['additional products and features terms', '附加产品与功能条款'],
    ['and approve of these terms on behalf of your organization.', '并代表你的组织批准这些条款。'], ['Disable GitHub Codespaces for all organization owned private and internal repositories', '为所有组织拥有的私有和内部存储库禁用 GitHub Codespaces'],
    ['Enable for specific members or teams', '为特定成员或团队启用'], ['Enable GitHub Codespaces for specific organization members or teams on all organization owned private and internal repositories', '为特定组织成员或团队在所有组织拥有的私有和内部存储库上启用 GitHub Codespaces'],
    ['Enable for all members', '为所有成员启用'], ['Enable GitHub Codespaces for all organization members on all organization owned private and internal repositories', '为所有组织成员在所有组织拥有的私有和内部存储库上启用 GitHub Codespaces'],
    ['Enable for all members and outside collaborators', '为所有成员和外部协作者启用'], ['Enable GitHub Codespaces for all organization members and outside collaborators on all organization owned private and internal repositories', '为所有组织成员和外部协作者在所有组织拥有的私有和内部存储库上启用 GitHub Codespaces'],
    ['Codespace ownership', 'Codespace 所有权'], ['Control who owns codespaces created by your organization’s members on organization owned repositories. Codespace ownership dictates who is billed for usage, whose policies apply, and where audit logs are sent.', '控制组织成员在组织拥有的存储库上创建的 Codespace 归谁所有。Codespace 所有权决定由谁支付用量费用、适用哪些策略以及审计日志发送到何处。'],
    ['Organization ownership', '组织所有'], ['All codespaces created by your organization’s members on your organization’s repositories are owned by the organization', '组织成员在组织存储库上创建的所有 Codespace 均归组织所有'],
    ['User ownership', '用户所有'], ['All codespaces created by your organization’s members on your organization’s repositories are owned by the creating member', '组织成员在组织存储库上创建的所有 Codespace 均归创建成员所有'],
    ['Save user access settings', '保存用户访问设置'], ['Projects on GitHub help you organize and prioritize your work. You can create projects for specific feature work, comprehensive roadmaps, or even release checklists.', 'GitHub 上的项目可帮助你组织和安排工作优先级。你可以为特定功能工作、综合路线图，甚至发布检查清单创建项目。'],
    ['Enable Projects for the organization', '为组织启用项目'], ['This allows members to create projects for the', '这允许成员为以下对象创建项目：'],
    ['organization. Members can create projects to organize and track issues from any', '组织。成员可以创建项目来组织和跟踪来自任何'], ['-owned repository.', '拥有的存储库的议题。'],
    ['Allow members to change project visibilities for this organization', '允许成员更改此组织的项目可见性'], ['If enabled, members with admin permissions on a project can make the project public or private. If disabled, only organization owners can make the project public or private. All projects are private by default.', '如果启用，拥有项目管理员权限的成员可以将项目设为公开或私有。如果禁用，只有组织所有者可以将项目设为公开或私有。所有项目默认都是私有的。'],
    ['Recommended templates', '推荐模板'], ['Customize a selection of recommended project templates for this organization. These templates will be surfaced first when a member of the organization creates a new project.', '为此组织自定义推荐项目模板。当组织成员创建新项目时，这些模板会优先显示。'],
    ['Create your first GitHub project template', '创建你的第一个 GitHub 项目模板'], ['Templates can be used to quickly get started with a new project.', '模板可用于快速开始新项目。'],
    ['New template', '新建模板'], ['New type', '新建类型'],
    ['Customize your issue types. Issue types can be used to classify and manage issues in your repositories.', '自定义议题类型。议题类型可用于对存储库中的议题进行分类和管理。'], ['(max 25)', '（最多 25 个）'],
    ['Task', '任务'], ['A specific piece of work', '一项具体工作'],
    ['Bug', '缺陷'], ['An unexpected problem or behavior', '意外问题或行为'],
    ['Feature', '功能'], ['A request, idea, or new functionality', '请求、想法或新功能'],
    ['List of issue types', '议题类型列表'], ['"Task" Issue type list item', '“任务”议题类型列表项'],
    ['"Bug" Issue type list item', '“缺陷”议题类型列表项'], ['"Feature" Issue type list item', '“功能”议题类型列表项'],
    ['New field', '新建字段'], ['Issue fields let you define structured data to capture for each issue, helping you keep information consistent across all of your repositories.', '议题字段让你可以为每个议题定义要捕获的结构化数据，帮助你在所有存储库中保持信息一致。'],
    ['Priority', '优先级'], ['Current importance level assigned to this issue', '分配给此议题的当前重要程度'],
    ['Start date', '开始日期'], ['Date when work on issue will begin', '开始处理此议题的日期'],
    ['Target date', '目标日期'], ['Expected completion date for this issue', '此议题的预计完成日期'],
    ['Effort', '工作量'], ['Relative level of effort for completing this issue', '完成此议题的相对工作量'],
    ['Issue field: Priority', '议题字段：优先级'], ['Issue field: Start date', '议题字段：开始日期'],
    ['Issue field: Target date', '议题字段：目标日期'], ['Issue field: Effort', '议题字段：工作量'],
    ['AI coding agent for tasks, projects, and automated work. Once you complete onboarding, you’ll have the ability to manage policies and control which users or teams will have access to', '面向任务、项目和自动化工作的 AI 编码代理。完成入门引导后，你将能够管理策略，并控制哪些用户或团队可以访问'], ['inside your organization.', '组织内的 Copilot。'],
    ['Enable GitHub Copilot', '启用 GitHub Copilot'], ['With', '使用'],
    [', developers can delegate tasks to Copilot, freeing them to focus on the creative, complex, and high-impact work that matters most. Simply assign a task to Copilot, wait for the agent to request review, then leave feedback on the pull request to iterate.', '，开发者可以将任务委派给 Copilot，从而专注于最具创造性的、复杂的和高影响力的工作。只需将任务分配给 Copilot，等待代理请求审查，然后在拉取请求上留下反馈以迭代。'], ['Learn more in the docs.', '在文档中了解更多。'],
    ['Repository access', '存储库访问'], ['Choose which repositories Copilot in the cloud should be enabled in. You can select up to 500 repositories or enable all repositories. To be able to assign an issue to Copilot, the user must have access to Copilot in the cloud and it must be enabled for the repository.', '选择应在哪些存储库中启用云端 Copilot。你可以选择最多 500 个存储库，或启用所有存储库。要将议题分配给 Copilot，用户必须拥有云端 Copilot 的访问权限，并且该存储库必须已启用此功能。'],
    ['Automations', '自动化'], ['Allow automations', '允许自动化'],
    ['Let users with write access create automations that run on a schedule or in response to events.', '允许拥有写入权限的用户创建按计划运行或响应事件运行的自动化。'], ['Allow shared automations', '允许共享自动化'],
    ['Shared automations belong to the repository and run as the organization, so their usage is billed to the organization. When disabled, shared automations are hidden and the organization isn\'t billed for them.', '共享自动化属于存储库并以组织身份运行，因此其用量计入组织账单。禁用后，共享自动化会被隐藏，组织也不会为其计费。'], ['Require write access to trigger automations', '要求写入权限才能触发自动化'],
    ['Automations only run for events from users with write access.', '自动化仅对拥有写入权限的用户产生的事件运行。'], ['Only allow automations to update the resource that triggered them', '仅允许自动化更新触发它的资源'],
    ['Runs can only change the issue, pull request, or discussion that triggered them, and anything the run created. Doesn\'t apply to scheduled runs, security alert runs, or runs started by another automation.', '运行只能更改触发它的议题、拉取请求或讨论，以及该次运行创建的任何内容。不适用于计划运行、安全警报运行或由其他自动化启动的运行。'], ['Require approval for workflows on automation pull requests', '自动化拉取请求上的工作流需要审批'],
    ['Workflows on automation pull requests wait for approval, even in repositories that let workflows run on Copilot\'s changes without approval.', '自动化拉取请求上的工作流会等待审批，即使在允许工作流无需审批即可对 Copilot 更改运行的存储库中也是如此。'], ['Some settings have moved', '部分设置已迁移'],
    ['Runner type configuration has moved to its own', '运行器类型配置已迁移到其独立的'], ['settings page.', '设置页面。'],
    ['Internet access configuration has moved to its own', '互联网访问配置已迁移到其独立的'], ['Partner agents', '合作伙伴代理'],
    ['Enabling an agent allows it to be mentioned in issues and pull requests, and assigned to issues and open pull requests. Agents can only be triggered by organization members and repository collaborators, and can only be used in this organization\'s repositories where the cloud agent feature is enabled.', '启用代理后，可以在议题和拉取请求中提及它，并将其分配给议题和开放的拉取请求。代理只能由组织成员和存储库协作者触发，并且只能在此组织已启用云端代理功能的存储库中使用。'], ['Allow', '允许'],
    ['Claude', 'Claude'], ['coding agent', '编码代理'],
    ['Learn more about Claude on GitHub', '了解 GitHub 上的 Claude'], ['Codex', 'Codex'],
    ['Learn more about Codex on GitHub', '了解 GitHub 上的 Codex'], ['Copilot reviews your pull requests, flagging bugs and suggesting improvements as inline comments.', 'Copilot 会审查你的拉取请求，标记缺陷并以行内评论形式提出改进建议。'],
    ['Learn more about Copilot code review.', '了解更多关于 Copilot 代码审查的信息。'], ['No Copilot code review access', '无 Copilot 代码审查访问权限'],
    ['Copilot isn\'t enabled for this organization, but these settings still apply to members who have access to Copilot code review.', '此组织尚未启用 Copilot，但这些设置仍适用于拥有 Copilot 代码审查访问权限的成员。'], ['Default review effort level', '默认审查投入级别'],
    ['Controls the depth of analysis when Copilot reviews pull requests.', '控制 Copilot 审查拉取请求时的分析深度。'], ['Repositories can override this default.', '存储库可以覆盖此默认值。'],
    ['Learn more about review effort level pricing.', '了解更多关于审查投入级别定价的信息。'], ['Starting January 14, 2027, Default uses Adaptive instead of Balanced.', '从 2027 年 1 月 14 日起，“默认”将使用“自适应”而非“均衡”。'],
    ['Default (Balanced)', '默认（均衡）'], ['Maximum review effort', '最大审查投入'],
    ['Limits the review effort Copilot can use in this organization. Repositories can only set a stricter limit.', '限制 Copilot 在此组织中可使用的审查投入。存储库只能设置更严格的限制。'], ['No limit', '无限制'],
    ['Enable all', '全部启用'], ['security scans', '安全扫描'],
    ['These are the defaults for this organization\'s repositories. Repository admins can override them.', '这些是此组织存储库的默认值。存储库管理员可以覆盖它们。'], ['Secret Protection AI Scan', 'Secret Protection AI 扫描'],
    ['Uses machine learning and known patterns to detect secrets when Copilot reviews pull requests.', '在 Copilot 审查拉取请求时，使用机器学习和已知模式检测机密。'], ['Scans use', '扫描会消耗'],
    ['Secret Protection AI credits', 'Secret Protection AI 额度'], ['License compliance', '许可合规'],
    ['Checks added dependencies for licenses outside a default set of commonly allowed open source licenses.', '检查新增依赖项的许可证是否超出默认常用开源许可证集合。'], ['Learn more about open source license compliance', '了解更多关于开源许可合规的信息'],
    ['Scans add to the', '扫描会增加'], ['AI credits a review uses', '一次审查消耗的 AI 额度'],
    ['Dependency vulnerabilities', '依赖项漏洞'], ['Checks dependencies added in pull request diffs for known security vulnerabilities and advisories during code reviews.', '在代码审查期间检查拉取请求差异中新增的依赖项是否存在已知安全漏洞和公告。'],
    ['Learn more about Dependabot alerts', '了解更多关于 Dependabot 警报的信息'], ['Approvals', '审批'],
    ['Allow Copilot to approve pull requests', '允许 Copilot 批准拉取请求'], ['Choose where Copilot can approve pull requests and where those approvals can count toward merge requirements.', '选择 Copilot 可以在哪些位置批准拉取请求，以及这些批准可以在哪些位置计入合并要求。'],
    ['Disabled everywhere', '所有位置均禁用'], ['Access and licensing', '访问与许可'],
    ['Block reviews requested with an external Copilot license', '阻止使用外部 Copilot 许可证请求的审查'], ['External licenses', '外部许可证'],
    ['include personal Copilot licenses.', '包括个人 Copilot 许可证。'], ['Automatic reviews from rulesets still run.', '来自规则集的自动审查仍会运行。'],
    ['Configure firewall rules for Copilot in the cloud across all repositories in this organization.', '为此组织中所有存储库的云端 Copilot 配置防火墙规则。'], ['Learn more about customizing network access.', '了解更多关于自定义网络访问的信息。'],
    ['Enable firewall', '启用防火墙'], ['Limit Internet access for Copilot in the cloud to only allow access to allowlisted locations.', '将云端 Copilot 的互联网访问限制为仅允许访问白名单中的位置。'],
    ['Recommended allowlist', '推荐白名单'], ['Allow access to locations frequently used to install tools, packages, and dependencies.', '允许访问常用于安装工具、包和依赖项的位置。'],
    ['Allow repository custom rules', '允许存储库自定义规则'], ['Allow repository administrators to add their own custom allowlist rules in addition to the organization allowlist.', '允许存储库管理员在组织白名单之外添加自己的自定义白名单规则。'],
    ['Organization custom allowlist', '组织自定义白名单'], ['Allow access to specific domains, IP addresses, or URLs for all repositories in this organization.', '允许此组织中所有存储库访问特定域、IP 地址或 URL。'],
    ['Configure firewall rules for Copilot code review across all repositories in this organization.', '为此组织中所有存储库的 Copilot 代码审查配置防火墙规则。'], ['Limit Internet access for Copilot code review to only allow access to allowlisted locations.', '将 Copilot 代码审查的互联网访问限制为仅允许访问白名单中的位置。'],
    ['Learn more about the recommended allowlist', '了解更多关于推荐白名单的信息'], ['Copilot cloud agent', 'Copilot 云端代理'],
    ['Select the default runner type for', '选择默认运行器类型，用于'], ['sessions.', '会话。'],
    ['Repositories in this organization will use the selected runner type unless overridden at the repository level.', '此组织中的存储库将使用所选运行器类型，除非在存储库级别覆盖。'], ['Runner type configuration', '运行器类型配置'],
    ['Select the runner type for', '选择运行器类型，用于'], ['Allow repositories to customize the runner type', '允许存储库自定义运行器类型'],
    ['When enabled, repositories can specify their own runner via their copilot-setup-steps.yml file.', '启用后，存储库可以通过其 copilot-setup-steps.yml 文件指定自己的运行器。'], ['When enabled, repositories can specify their own runner via their copilot-code-review.yml file.', '启用后，存储库可以通过其 copilot-code-review.yml 文件指定自己的运行器。'],
    ['General actions permissions', '常规 Actions 权限'], ['Choose which repositories are permitted to use GitHub Actions.', '选择允许哪些存储库使用 GitHub Actions。'],
    ['Allow all actions and reusable workflows', '允许所有操作和可重用工作流'], ['Any action or reusable workflow can be used, regardless of who authored it or where it is defined.', '可以使用任何操作或可重用工作流，无论其作者或定义位置如何。'],
    ['Learn more about allowing specific actions and reusable workflows to run.', '了解更多关于允许特定操作和可重用工作流运行的信息。'], ['Require actions to be pinned to a full-length commit SHA', '要求操作固定到完整长度的提交 SHA'],
    ['Repository self-hosted runners', '存储库自托管运行器'], ['Choose which repositories are allowed to create repository-level self-hosted runners.', '选择允许哪些存储库创建存储库级自托管运行器。'],
    ['Custom images', '自定义镜像'], ['Choose the default settings for custom image retention in this enterprise.', '选择此企业中自定义镜像保留的默认设置。'],
    ['Maximum versions per image', '每个镜像的最大版本数'], ['versions', '个版本'],
    ['Your enterprise has set a maximum limit of', '你的企业已设置最大限制：'], ['versions per image.', '个版本/镜像。'],
    ['Unused version retention', '未使用版本保留时间'], ['days', '天'],
    ['days for unused version retention.', '天未使用版本保留期。'], ['Maximum version age', '最大版本期限'],
    ['days for maximum version age.', '天最大版本期限。'], ['Standard hosted runners', '标准托管运行器'],
    ['Choose if repositories are allowed to use standard hosted runner labels. If disabled, hosted runners can only be accessed via a runner group.', '选择是否允许存储库使用标准托管运行器标签。如果禁用，托管运行器只能通过运行器组访问。'], ['Disable for all repositories', '对所有存储库禁用'],
    ['Note:', '注意：'], ['Once disabled you will lose any concurrency settings you have set up.', '一旦禁用，你将丢失已设置的任何并发设置。'],
    ['For more information on concurrency see our documentation.', '有关并发的更多信息，请参阅我们的文档。'], ['Allow live debugging on self-hosted runners. Repositories must individually opt in.', '允许在自托管运行器上进行实时调试。存储库必须单独选择启用。'],
    ['Not allowed', '不允许'], ['Check, workflow run, status, artifact and log retention', '检查、工作流运行、状态、产物和日志保留'],
    ['Choose the default repository settings for checks, workflow runs, statuses, artifacts, and logs.', '选择检查、工作流运行、状态、产物和日志的默认存储库设置。'], ['You can set a maximum limit of', '你可以设置最大限制为'],
    ['days.', '天。'], ['Learn more about the check, workflow run, status, artifact and log retention policy.', '了解更多关于检查、工作流运行、状态、产物和日志保留策略的信息。'],
    ['Approval for running fork pull request workflows from contributors', '批准运行来自贡献者的复刻拉取请求工作流'], ['Choose which subset of users will require approval before running workflows on their pull requests. Both the pull request author and the actor of the pull request event triggering the workflow will be checked to determine if approval is required. If approval is required, a user with write access to the repository must', '选择哪些用户在其拉取请求上运行工作流之前需要审批。系统会检查拉取请求作者和触发工作流的拉取请求事件操作者，以确定是否需要审批。如果需要审批，拥有存储库写入权限的用户必须'],
    ['approve the pull request workflow to be run.', '批准拉取请求工作流才能运行。'], ['Require approval for first-time contributors who are new to GitHub', '要求首次贡献者（GitHub 新用户）审批'],
    ['Only users who are both new on GitHub and who have never had a commit or pull request merged into this repository will require approval to run workflows.', '仅同时满足以下条件的用户需要审批才能运行工作流：在 GitHub 上是新用户，且从未有提交或拉取请求合并到此存储库。'], ['Require approval for first-time contributors', '要求首次贡献者审批'],
    ['Only users who have never had a commit or pull request merged into this repository will require approval to run workflows.', '仅从未有提交或拉取请求合并到此存储库的用户需要审批才能运行工作流。'], ['Require approval for all external contributors', '要求所有外部贡献者审批'],
    ['Fork pull request workflows in private and internal repositories', '私有和内部存储库中的复刻拉取请求工作流'], ['These settings apply to private and internal repositories. Repository administrators will only be able to change the settings that are enabled here.', '这些设置适用于私有和内部存储库。存储库管理员只能更改此处启用的设置。'],
    ['Run workflows from fork pull requests', '运行来自复刻拉取请求的工作流'], ['This tells Actions to run workflows from pull requests originating from repository forks. Note that doing so will give maintainers of those forks the ability to use tokens with read permissions on the source repository.', '这会让 Actions 运行来自存储库复刻的拉取请求中的工作流。请注意，这样做会让这些复刻的维护者能够使用对源存储库具有读取权限的令牌。'],
    ['Workflow permissions', '工作流权限'], ['Choose the default permissions granted to the GITHUB_TOKEN when running workflows in this organization. You can specify more granular permissions in the workflow using YAML.', '选择在此组织中运行工作流时授予 GITHUB_TOKEN 的默认权限。你可以在工作流中使用 YAML 指定更细粒度的权限。'],
    ['Learn more about managing permissions.', '了解更多关于管理权限的信息。'], ['Repository administrators will only be able to change the default permissions to a more restrictive setting.', '存储库管理员只能将默认权限更改为更严格的设置。'],
    ['Read and write permissions', '读写权限'], ['Workflows have read and write permissions in the repository for all scopes.', '工作流在存储库中拥有所有范围的读写权限。'],
    ['Read repository contents and packages permissions', '读取存储库内容和包权限'], ['Workflows have read permissions in the repository for the contents and packages scopes only.', '工作流在存储库中仅拥有内容和包范围的读取权限。'],
    ['Choose whether GitHub Actions can create pull requests or submit approving pull request reviews.', '选择 GitHub Actions 是否可以创建拉取请求或提交批准拉取请求审查。'], ['Allow GitHub Actions to create and approve pull requests', '允许 GitHub Actions 创建和批准拉取请求'],
    ['Save artifact and log retention setting', '保存产物和日志保留设置'], ['Save fork pull request workflows setting', '保存复刻拉取请求工作流设置'],
    ['Save fork pull request workflows settings', '保存复刻拉取请求工作流设置'], ['Save workflow permissions settings', '保存工作流权限设置'],
    ['Actions policies', 'Actions 策略'], ['GitHub restricts', 'GitHub 默认限制'],
    ['on public repositories by default. To allow the event trigger, configure an Actions policy.', '在公开存储库上的使用。要允许此事件触发器，请配置 Actions 策略。'], ['Define whether actions can run in specific contexts.', '定义操作是否可以在特定上下文中运行。'],
    ['Learn more about pull_request_target restrictions', '了解更多关于 pull_request_target 限制的信息'], ['Includes all runners across self-hosted and GitHub-hosted runners.', '包含自托管和 GitHub 托管的所有运行器。'],
    ['Host your own runners and customize the environment used to run jobs in your GitHub Actions workflows. Runners added to this organization can be used to process jobs in multiple repositories in your organization.', '托管你自己的运行器，并自定义在 GitHub Actions 工作流中运行作业所用的环境。添加到此组织的运行器可用于处理组织中多个存储库的作业。'], ['Learn more about self-hosted runners', '了解更多关于自托管运行器的信息'],
    ['New runner', '新建运行器'], ['Standard GitHub-hosted runners', '标准 GitHub 托管运行器'],
    ['Ready-to-use runners managed by GitHub.', '由 GitHub 管理的即用型运行器。'], ['Learn more about GitHub-hosted runners', '了解更多关于 GitHub 托管运行器的信息'],
    ['Control access to your runners by specifying the repositories that are able to use your shared organization runners. New runners will be automatically assigned to the default group if no other group is specified.', '通过指定可以使用共享组织运行器的存储库来控制对运行器的访问。如果未指定其他组，新运行器会自动分配到默认组。'], ['New runner group', '新建运行器组'],
    ['Group', '组'], ['All repositories, excluding public repositories', '所有存储库（不包括公开存储库）'],
    ['You can use caches for dependencies and other commonly reused files to speed up your workflows. The data on this page have at least 5 minutes of latency.', '你可以使用缓存来存储依赖项和其他常用文件，以加速工作流。此页面上的数据至少有 5 分钟延迟。'], ['Learn more about caches', '了解更多关于缓存的信息'],
    ['Sort:', '排序：'], ['Largest size', '最大体积'],
    ['No repository uses caches', '没有存储库使用缓存'], ['Nothing has been cached by workflows running in any repositories of this organization.', '此组织任何存储库中运行的工作流都尚未缓存任何内容。'],
    ['Learn more about caching', '了解更多关于缓存的信息'], ['dependencies and build outputs to improve workflow execution time.', '依赖项和构建产物，以缩短工作流执行时间。'],
    ['OIDC configuration', 'OIDC 配置'], ['Customize claims included in the OIDC token.', '自定义 OIDC 令牌中包含的声明。'],
    ['Learn more about OIDC tokens.', '了解更多关于 OIDC 令牌的信息。'], ['Subject claim', '主题声明'],
    ['Customize the subject (sub) claim in the OIDC token, used to identify the workflow run context.', '自定义 OIDC 令牌中的主题（sub）声明，用于标识工作流运行上下文。'], ['Subject claim template', '主题声明模板'],
    ['Order-dependent list of comma-separated template variables.', '以逗号分隔的模板变量列表，顺序有关。'], ['List of available template variables.', '可用模板变量列表。'],
    ['Use immutable subject claim', '使用不可变主题声明'], ['Improve security by including unique identifiers in the subject claim, ensuring that trust policies cannot be assumed by a different repository or organization with the same name.', '通过在主题声明中包含唯一标识符来提高安全性，确保信任策略不会被同名但不同的存储库或组织冒用。'],
    ['Learn more about immutable subject claims.', '了解更多关于不可变主题声明的信息。'], ['Save subject claim', '保存主题声明'],
    ['Custom property claims', '自定义属性声明'], ['Specify which custom properties should be included as claims in the OIDC token.', '指定应将哪些自定义属性作为声明包含在 OIDC 令牌中。'],
    ['No custom properties defined', '未定义自定义属性'], ['Define custom properties to include them as claims in OIDC tokens.', '定义自定义属性，将其作为声明包含在 OIDC 令牌中。'],
    ['Learn more about repository custom properties.', '了解更多关于存储库自定义属性的信息。'], ['Manage custom properties', '管理自定义属性'],
    ['Add webhook', '添加 Web 钩子'], ['Webhooks allow external services to be notified when certain events happen. When the specified events happen, we\'ll send a POST request to each of the URLs you provide. Learn more in our', 'Web 钩子允许在发生特定事件时通知外部服务。当指定事件发生时，我们会向你提供的每个 URL 发送 POST 请求。在我们的'],
    ['Webhooks Guide', 'Webhooks 指南'], ['Discussions for your organization', '组织讨论'],
    ['Setting up Discussions for your organization will allow you to broadcast updates, answer questions, and hold conversations for the entire organization.', '为组织设置讨论后，你可以发布更新、回答问题，并与整个组织进行对话。'], ['Enable discussions for this organization', '为此组织启用讨论'],
    ['Packages permissions', '包权限'], ['Package creation', '包创建'],
    ['Members will be able to publish only the selected visibility types for packages and containers. Outside collaborators can never publish packages or containers.', '成员只能发布所选可见性类型的包和容器。外部协作者永远无法发布包或容器。'], ['Members will be able to create public packages, visible to anyone.', '成员将能够创建公开包，任何人都可见。'],
    ['Members will be able to create private packages, visible to organization members with permission.', '成员将能够创建私有包，仅对具有权限的组织成员可见。'], ['Members will be able to create internal packages, visible to all organization/enterprise members.', '成员将能够创建内部包，对所有组织/企业成员可见。'],
    ['Default package settings', '默认包设置'], ['This setting will be applied to new Container, npm, rubygems and NuGet packages.', '此设置将应用于新的 Container、npm、rubygems 和 NuGet 包。'],
    ['Inherit access from source repository', '从源存储库继承访问权限'], ['Deleted packages', '已删除的包'],
    ['These are packages that have been previously deleted belonging to this organization. You can restore a package deleted within the last 30 days.', '这些是此组织之前已删除的包。你可以恢复最近 30 天内删除的包。'], ['Verified domains', '已验证域'],
    ['There are no verified domains for this organization.', '此组织没有已验证的域。'], ['Verify domains to restrict who can publish GitHub Pages on them.', '验证域以限制谁可以在其上发布 GitHub Pages。'],
    ['Two-factor authentication adds another level of security for your organization.', '双重身份验证为你的组织增加了一层安全保障。'], ['Learn more about requiring two-factor authentication in your organization.', '了解更多关于在组织中要求双重身份验证的信息。'],
    ['Organization members who do not have two-factor authentication enabled will be unable to access resources owned by the', '未启用双重身份验证的组织成员将无法访问以下对象拥有的资源：'], ['organization, but will remain a member of', '组织，但仍将是以下组织的成员：'],
    ['until they update their settings. Outside collaborators who do not have two-factor authentication enabled will be removed from the organization and notified.', '直到他们更新设置。未启用双重身份验证的外部协作者将被移出组织并收到通知。'], ['View organization membership', '查看组织成员'],
    ['to see which users will be impacted.', '以查看哪些用户会受到影响。'], ['Only allow secure two-factor methods', '仅允许安全的双重身份验证方式'],
    ['Users can only use secure two-factor methods: authenticator apps, passkeys, security keys, and the GitHub mobile app.', '用户只能使用安全的双重身份验证方式：身份验证器应用、通行密钥、安全密钥和 GitHub 移动应用。'], ['Learn more about two-factor authentication', '了解更多关于双重身份验证的信息'],
    ['Secure your data and people with GitHub Enterprise', '使用 GitHub Enterprise 保护你的数据和人员'], ['SAML single sign-on (SSO) gives GitHub Enterprise accounts a way to control and secure access to organization resources like repositories, issues, and pull requests.', 'SAML 单点登录（SSO）让 GitHub Enterprise 账户可以控制和保护对组织资源（如存储库、议题和拉取请求）的访问。'],
    ['SSH certificate authorities', 'SSH 证书颁发机构'], ['With an SSH certificate authority, enterprise accounts can provide SSH certificates that members can use to access your resources with Git.', '借助 SSH 证书颁发机构，企业账户可以提供 SSH 证书，成员可使用这些证书通过 Git 访问你的资源。'],
    ['Certified for compliance', '合规认证'], ['GitHub Enterprise Cloud is certified for SOC 1 Type 2, SOC 2 Type 2, FedRAMP LiSaaS. Enterprise customers can download these reports, and more, at any time.', 'GitHub Enterprise Cloud 已获得 SOC 1 Type 2、SOC 2 Type 2、FedRAMP LiSaaS 认证。企业客户可随时下载这些报告及更多内容。'],
    ['Team Synchronization', '团队同步'], ['Enable and disable team synchronization between your identity provider (IdP) and your organizations on GitHub Enterprise accounts.', '在 GitHub Enterprise 账户上启用或禁用身份提供商（IdP）与组织之间的团队同步。'],
    ['IP allow list', 'IP 允许列表'], ['GitHub Enterprise accounts can restrict access to private organization assets by configuring an allow list for specific IP addresses.', 'GitHub Enterprise 账户可以通过为特定 IP 地址配置允许列表来限制对私有组织资产的访问。'],
    ['Information', '信息'], ['This organization does not have GitHub Advanced Security, which is free for public repositories and billed per active committer for private and internal repositories. To apply configurations with GitHub Advanced Security features to private repositories,', '此组织没有 GitHub Advanced Security。它对公开存储库免费，对私有和内部存储库按活跃提交者计费。要将包含 GitHub Advanced Security 功能的配置应用到私有存储库，请'],
    ['upgrade to GitHub Advanced Security.', '升级到 GitHub Advanced Security。'], ['Set up Advanced Security', '设置高级安全'],
    ['Manage', '管理'], ['and Dependabot.', '和 Dependabot。'],
    ['Set up', '设置'], ['Global Advanced Security settings', '全局高级安全设置'],
    ['Global Advanced Security settings are enabled for all repositories in this organization where the parent feature is enabled. By enabling these features, you\'re granting us permission to perform read-only analysis on your organization\'s repositories.', '全局高级安全设置会应用于此组织中所有启用了父功能的存储库。启用这些功能即表示你授权我们对组织存储库执行只读分析。'], ['Dependabot rules', 'Dependabot 规则'],
    ['Create your own custom rules and manage alert presets.', '创建自定义规则并管理警报预设。'], ['Grouped security updates', '分组安全更新'],
    ['Groups all available updates that resolve a Dependabot alert into one pull request (per package manager and directory of requirement manifests). This option may be overridden by group rules specified in dependabot.yml -', '将所有可解决某个 Dependabot 警报的可用更新分组到一个拉取请求中（按包管理器和依赖清单目录）。此选项可能被 dependabot.yml 中指定的分组规则覆盖 -'], ['Learn how to group updates.', '了解如何分组更新。'],
    ['Select the runner type used by Dependabot for scans and version and security updates.', '选择 Dependabot 用于扫描以及版本和安全更新时使用的运行器类型。'], ['Recommend the extended query suite for repositories enabling default setup', '为启用默认设置的存储库推荐扩展查询套件'],
    ['The extended query includes the default suite, plus lower severity and precision queries.', '扩展查询包含默认套件，以及更低严重性和精度的查询。'], ['Copilot Autofix', 'Copilot 自动修复'],
    ['Suggest fixes for CodeQL alerts using AI. CodeQL default or advanced setup must be enabled for this feature to work. Learn more about the', '使用 AI 为 CodeQL 警报建议修复方案。必须启用 CodeQL 默认或高级设置，此功能才能生效。了解更多关于'], ['limitations of autofix code suggestions', '自动修复代码建议的限制'],
    ['Agentic autofix', '代理式自动修复'], ['Assign code scanning alerts to Copilot to create a fix and open a pull request. This feature consumes AI credits.', '将代码扫描警报分配给 Copilot，以创建修复并开启拉取请求。此功能会消耗 AI 额度。'],
    ['Keep scheduled scans running every 30 days for inactive repositories', '为不活跃存储库保持每 30 天运行一次计划扫描'], ['Inactive repositories are repositories with no pushes or pull requests in the last 6 months. Applies only to repositories using code scanning default setup.', '不活跃存储库是指过去 6 个月内没有推送或拉取请求的存储库。仅适用于使用代码扫描默认设置的存储库。'],
    ['Expand CodeQL analysis', '扩展 CodeQL 分析'], ['Expand CodeQL to recognize more libraries and frameworks in repositories using CodeQL default setup.', '扩展 CodeQL，使其在使用 CodeQL 默认设置的存储库中识别更多库和框架。'],
    ['Configure', '配置'], ['AI Scan', 'AI 扫描'],
    ['Identify code security findings using AI. All features', '使用 AI 识别代码安全问题。所有功能'], ['consume AI credits', '都会消耗 AI 额度'],
    ['Learn more about AI scan', '了解更多关于 AI 扫描的信息'], ['AI Scan for repositories', '存储库 AI 扫描'],
    ['Scan repository default branches with AI for additional security findings.', '使用 AI 扫描存储库默认分支，以获取更多安全问题。'], ['AI Scan for pull requests', '拉取请求 AI 扫描'],
    ['Run AI code scan on pull requests. Only applies for non-CodeQL languages.', '对拉取请求运行 AI 代码扫描。仅适用于非 CodeQL 语言。'], ['A valid payment method is required to use AI Scan.', '使用 AI 扫描需要有效的付款方式。'],
    ['Add a payment method', '添加付款方式'], ['Scan for AI applications', '扫描 AI 应用'],
    ['Find risks such as indirect prompt injection in AI applications and agents, in any language. Only scans pull requests.', '查找 AI 应用和代理中的风险，例如间接提示注入，支持任何语言。仅扫描拉取请求。'], ['A valid payment method is required to use Scan for AI applications.', '使用 AI 应用扫描需要有效的付款方式。'],
    ['Push protection', '推送保护'], ['Add a resource link in the CLI and web UI when a commit is blocked', '提交被阻止时在 CLI 和网页界面中添加资源链接'],
    ['Configure CodeQL model packs', '配置 CodeQL 模型包'], ['Find and fix code quality issues like code coverage, maintainability risks, reliability problems, and more. Get quality insights directly in your development workflow with Copilot-powered autofix.', '查找并修复代码质量问题，如代码覆盖率、可维护性风险、可靠性问题等。借助由 Copilot 驱动的自动修复，在开发工作流中直接获得质量洞察。'],
    ['Build resilient code, at scale', '大规模构建稳健代码'], ['Ensure your codebases are reliable, maintainable, and efficient by proactively scanning for best practices, reducing bugs, improving readability, and enabling easier testing, collaboration, and scalability. Enabling this feature will incur charges in', '通过主动扫描最佳实践、减少缺陷、提高可读性并让测试、协作和扩展更轻松，确保代码库可靠、可维护且高效。启用此功能将按以下单位计费：'],
    ['action minutes.', '操作分钟数。'], ['Enable Code Quality', '启用代码质量'],
    ['Frequently asked questions', '常见问题'], ['What happens once I turn on code quality scanning?', '开启代码质量扫描后会发生什么？'],
    ['GitHub will perform a point-in-time scan of the default branch of the repository, reporting back code quality findings and suggestions to developers. It will also proactively start scanning pull requests for code quality issues.', 'GitHub 会对存储库默认分支执行一次即时扫描，向开发者报告代码质量问题与建议，还会主动开始扫描拉取请求中的代码质量问题。'], ['To enable code coverage reports, you will need to manually commit a workflow file, once code quality is enabled.', '要启用代码覆盖率报告，在启用代码质量后，你需要手动提交一个工作流文件。'],
    ['Learn how to configure code coverage', '了解如何配置代码覆盖率'], ['Does Code Quality use AI?', '代码质量会使用 AI 吗？'],
    ['Along with standard findings that are detected using the default CodeQL query suite, Code Quality also uses AI to detect additional findings, labeled as AI findings.', '除了使用默认 CodeQL 查询套件检测的标准问题外，代码质量还会使用 AI 检测额外问题，标记为 AI 问题。'], ['What quality rules and languages are supported?', '支持哪些质量规则和语言？'],
    ['We will support quality rules and languages found in this', '我们将支持在此找到的质量规则和语言：'], ['open source repository', '开源存储库'],
    ['. The languages supported with CodeQL for standard findings are: C#, Java, JavaScript/TypeScript, Python, Ruby, and Go. Other languages may be scanned with AI, but will not generate standard findings with CodeQL.', '。CodeQL 标准问题支持的语言包括：C#、Java、JavaScript/TypeScript、Python、Ruby 和 Go。其他语言可以使用 AI 扫描，但不会生成 CodeQL 标准问题。'], ['Deploy keys use an SSH key to grant readonly or write access to a single repository. If you have a more complex project or want more fine-grain control over permissions, consider using a GitHub App instead. For more information, see', '部署密钥使用 SSH 密钥授予对单个存储库的只读或写入权限。如果你有更复杂的项目或希望更细粒度地控制权限，建议改用 GitHub App。更多信息请参阅'],
    ['the GitHub Apps documentation', 'GitHub Apps 文档'], ['. Please note that deploy keys are not protected by a passphrase and can be a security risk if your server is compromised. For more information on deploy keys, see', '。请注意，部署密钥不受密码短语保护，如果服务器被攻破，可能存在安全风险。有关部署密钥的更多信息，请参阅'],
    ['managing deploy keys', '管理部署密钥'], ['Deploy keys are not allowed to be created and used within this organization. Cloning public repositories will be unaffected by this policy.', '此组织内不允许创建和使用部署密钥。克隆公开存储库不受此策略影响。'],
    ['Deploy keys are allowed to be created and used within this organization.', '此组织内允许创建和使用部署密钥。'], ['Report', '报告'],
    ['Coverage period', '覆盖期间'], ['SOC 3 Report', 'SOC 3 报告'],
    ['Our SOC 2 reports assume the use of certain security features only available to Enterprise customers, such as SAML SSO. As a non-Enterprise customer, your account cannot make use of these security features and the SOC 2 report does not apply; as such, we cannot share this report where it is not applicable.', '我们的 SOC 2 报告假设使用了某些仅限 Enterprise 客户的安全功能（如 SAML SSO）。作为非 Enterprise 客户，你的账户无法使用这些安全功能，SOC 2 报告不适用；因此，我们无法在不适用的情况下分享此报告。'], ['We provide a SOC 3 report to non-Enterprise customers in order to confirm:', '我们向非 Enterprise 客户提供 SOC 3 报告，以确认：'],
    ['that controls have been operating throughout the period (as in our SOC 1 and 2 reports, the Auditor’s opinion is included in our SOC 3 report);', '控制措施在整个期间内持续运行（与我们的 SOC 1 和 SOC 2 报告一样，SOC 3 报告中包含审计师意见）；'], ['the scope of GitHub’s services;', 'GitHub 服务的范围；'],
    ['our CUECs (Complementary User Entity Controls), which prospective customers want to see so they know what controls they need to have/implement on their side in order to rely on GitHub’s SOC reports.', '我们的 CUEC（补充用户实体控制），潜在客户希望了解这些内容，以便知道为了依赖 GitHub 的 SOC 报告，他们需要在自身一侧具备/实施哪些控制。'], ['GitHub ISO certifications', 'GitHub ISO 认证'],
    ['ISO, the International Organization for Standardization, brings global experts together to agree on the best way of doing things.', 'ISO（国际标准化组织）汇聚全球专家，共同商定最佳做法。'], ['GitHub.com ISO/IEC 27001:2022 certification', 'GitHub.com ISO/IEC 27001:2022 认证'],
    ['GitHub.com ISO/IEC 42001:2023 certification', 'GitHub.com ISO/IEC 42001:2023 认证'], ['CSA CAIQ', 'CSA CAIQ'],
    ['The Cloud Security Alliance Consensus Assessment Initiative Questionnaire (CSA-CAIQ or CAIQ) is a self-assessment that evaluates a cloud provider against CSA\'s Cloud Control Matrix.', '云安全联盟共识评估计划问卷（CSA-CAIQ 或 CAIQ）是一种自评估，依据 CSA 云控制矩阵评估云提供商。'], ['View', '查看'],
    ['Download SOC 3 Report', '下载 SOC 3 报告'], ['Download GitHub.com ISO/IEC 27001:2022 certification', '下载 GitHub.com ISO/IEC 27001:2022 认证'],
    ['Download GitHub.com ISO/IEC 42001:2023 certification', '下载 GitHub.com ISO/IEC 42001:2023 认证'], ['View CSA CAIQ', '查看 CSA CAIQ'],
    ['Verified & approved domains', '已验证和已批准域'], ['You can verify the domains controlled by your organization to confirm your organization\'s identity on GitHub. A', '你可以验证组织控制的域，以在 GitHub 上确认组织身份。如果个人资料页上显示的所有域（例如公开邮箱或网站 URL）都经过验证，'],
    ['Verified', '已验证'], ['badge will be added to your organization\'s profile page if all of the domains displayed on your profile (e.g. public email or website URL) are verified. You may also approve a domain by first adding it to the list of eligible domains. Approved domains may be used for email notification routing to users with verified emails that do not belong to a domain that you can verify.', '徽章将添加到组织个人资料页。你也可以先将域添加到可用域列表中来批准它。已批准的域可用于将电子邮件通知路由到已验证邮箱但不属于你可验证域的用户。'],
    ['Learn more about verifying or approving a domain for your enterprise.', '了解更多关于为企业验证或批准域的信息。'], ['Label: Verified', '标签：已验证'],
    ['Actions secrets and variables', 'Actions 机密和变量'], ['Anyone with collaborator access to the repositories with access to a secret or variable can use it for Actions. They are not passed to workflows that are triggered by a pull request from a fork.', '任何对这些存储库具有协作者访问权限且能访问某个机密或变量的人都可以将其用于 Actions。它们不会传递给由复刻拉取请求触发的工作流。'],
    ['Organization secrets and variables cannot be used by private repositories with your plan.', '在当前计划下，私有存储库无法使用组织机密和变量。'], ['Agents secrets and variables', '代理机密和变量'],
    ['Anyone with collaborator access to the repositories with access to a secret or variable can use it for the Copilot cloud agent.', '任何对这些存储库具有协作者访问权限且能访问某个机密或变量的人都可以将其用于 Copilot 云端代理。'], ['Codespaces secrets', 'Codespaces 机密'],
    ['Development environment secrets are environment variables that are', '开发环境机密是以下类型的环境变量：'], ['. They are available to any codespace user with', '。任何 codespace 用户只要拥有'],
    ['access to the repositories with access to that secret.', '对该机密的访问权限以及相关存储库的访问权限，即可使用。'], ['Development environment secrets', '开发环境机密'],
    ['This organization has no development environment secrets.', '此组织没有开发环境机密。'], ['New codespace secret', '新建 codespace 机密'],
    ['Dependabot secrets', 'Dependabot 机密'], ['Secrets are credentials that are', '机密是以下类型的凭据：'],
    ['. Anyone with', '。任何拥有'], ['access to the repositories with access to each secret can use it for Dependabot.', '相关存储库访问权限且能访问每个机密的人都可以将其用于 Dependabot。'],
    ['Secrets are not passed to forks.', '机密不会传递给复刻。'], ['Private Registries', '私有注册表'],
    ['Private registry configurations include passwords or tokens that are handled as encrypted secrets. Access to private registry configurations is limited to', '私有注册表配置包含密码或令牌，作为加密机密处理。私有注册表配置的访问权限仅限于'], ['CodeQL default setup', 'CodeQL 默认设置'],
    ['Private registry secrets', '私有注册表机密'], ['New private registry', '新建私有注册表'],
    ['Manage the access of apps installed on this organization here. Apps registered by this organization are managed separately under Registered GitHub Apps.', '在此管理安装到此组织上的应用访问权限。由此组织注册的应用在“已注册的 GitHub Apps”下单独管理。'], ['No installed GitHub Apps', '没有已安装的 GitHub Apps'],
    ['You have no GitHub Apps installed on this account.', '此账户没有安装任何 GitHub Apps。'], ['Visit Marketplace', '访问市场'],
    ['My GitHub Apps', '我的 GitHub Apps'], ['Pending GitHub Apps installation requests', '待处理的 GitHub Apps 安装请求'],
    ['Members in your organization can request that GitHub Apps be installed. Pending requests are listed below.', '组织成员可以请求安装 GitHub Apps。待处理请求列在下方。'], ['Third-party application access policy', '第三方应用访问策略'],
    ['Policy:', '策略：'], ['Access restricted', '访问受限'],
    ['Only approved applications can access data in this organization. Applications owned by', '只有已批准的应用可以访问此组织中的数据。由以下组织拥有的应用'], ['always have access.', '始终拥有访问权限。'],
    ['Remove restrictions', '移除限制'], ['No pending requests', '没有待处理请求'],
    ['As members request access for specific applications, those requests will be listed here for your approval. You can start by browsing', '当成员请求访问特定应用时，这些请求会列在此处供你批准。你可以先浏览'], ['your own authorized applications', '你自己已授权的应用'],
    ['When authorized, applications can act on behalf of organization members. Your access policy determines which applications can access data in your organization.', '获得授权后，应用可以代表组织成员行事。你的访问策略决定哪些应用可以访问组织中的数据。'], ['Read more about third-party access and organizations.', '阅读更多关于第三方访问与组织的信息。'],
    ['Are you sure?', '你确定吗？'], ['Fine-grained tokens', '细粒度令牌'],
    ['Tokens (classic)', '令牌（经典）'], ['By default, fine-grained personal access tokens cannot access content owned by your organization via the Public API or Git. This includes both public and private resources such as repositories.', '默认情况下，细粒度个人访问令牌无法通过公共 API 或 Git 访问你的组织拥有的内容。这包括存储库等公开和私有资源。'],
    ['Allow access via fine-grained personal access tokens', '允许通过细粒度个人访问令牌访问'], ['API and Git access will be allowed using approved organization member\'s fine-grained personal access tokens', '将允许使用已批准组织成员的细粒度个人访问令牌进行 API 和 Git 访问'],
    ['Restrict access via fine-grained personal access tokens', '限制通过细粒度个人访问令牌访问'], ['Organization members will not be allowed to access your organization using a fine-grained personal access token', '组织成员将无法使用细粒度个人访问令牌访问你的组织'],
    ['Require approval of fine-grained personal access tokens', '要求批准细粒度个人访问令牌'], ['Access requests by organization members can be subject to review by administrator before approval.', '组织成员的访问请求在批准前可能需要管理员审查。'],
    ['Require administrator approval', '要求管理员批准'], ['All access requests by organization members to this organization must be approved before the token is usable.', '组织成员对此组织的所有访问请求都必须先获得批准，令牌才能使用。'],
    ['Do not require administrator approval', '不要求管理员批准'], ['Tokens requested for this organization will work immediately, and organization members are not required to provide a justification when creating the token.', '为此组织请求的令牌会立即生效，组织成员在创建令牌时无需提供理由。'],
    ['Set maximum lifetimes for personal access tokens', '设置个人访问令牌的最长有效期'], ['Control the maximum lifetime for fine-grained personal access tokens in your organizations. If set, your organization members can only use fine-grained personal access tokens against your resources if the tokens are set to expire within the period you provide.', '控制组织中细粒度个人访问令牌的最长有效期。如果设置，组织成员只能使用在你提供的期限内过期的细粒度个人访问令牌访问你的资源。'],
    ['Learn more about token expiration policies.', '了解更多关于令牌过期策略的信息。'], ['Fine-grained personal access tokens must expire', '细粒度个人访问令牌必须过期'],
    ['Select a maximum lifetime for fine-grained personal access tokens to be allowed to access your organizations.', '选择细粒度个人访问令牌可访问你的组织的最长有效期。'], ['Personal Access tokens categories navigation', '个人访问令牌类别导航'],
    ['Select the maximum lifetime for fine-grained personal access tokens', '选择细粒度个人访问令牌的最长有效期'], ['Tokens', '令牌'],
    ['There aren\'t any fine-grained tokens for this organization', '此组织没有任何细粒度令牌'], ['Fine-grained personal access token requests', '细粒度个人访问令牌请求'],
    ['Requests', '请求'], ['There aren\'t any personal access token requests for this organization', '此组织没有任何个人访问令牌请求'],
    ['No scheduled reminders created.', '尚未创建计划提醒。'], ['To keep projects moving, you can now remind your teams about pull requests they need to review.', '为了保持项目推进，你现在可以提醒团队审查他们需要审查的拉取请求。'],
    ['New sponsorships, changes, and cancellations', '新赞助、变更和取消'], ['Period:', '时间段：'],
    ['All-time', '全部时间'], ['No sponsorship activity in this time period', '此时间段内没有赞助活动'],
    ['Recent events', '最近事件'], ['Unknown location', '未知位置'],
    ['GitHub System', 'GitHub 系统'], ['ProTip!', '专业提示！'],
    ['Exclude events created by you with', '使用以下筛选条件排除由你创建的事件：'], ['Audit Log', '审计日志'],
    ['Show more details', '显示更多详情'], ['Deleted Repositories', '已删除的存储库'],
    ['It may take up to an hour for repositories to be displayed here. You can only restore repositories that are not forks, or have not been forked.', '存储库可能需要最多一小时才会显示在此处。你只能恢复不是复刻或未被复刻的存储库。'], ['Learn more about restoring deleted repositories', '了解更多关于恢复已删除存储库的信息'],
    ['OAuth apps', 'OAuth 应用'], ['No Organization Owned Apps', '没有组织拥有的应用'],
    ['Do you want to develop an App that uses the GitHub API? Register an App to generate OAuth tokens.', '想开发使用 GitHub API 的应用吗？注册应用以生成 OAuth 令牌。'], ['New OAuth app', '新建 OAuth 应用'],
    ['GitHub API', 'GitHub API'], ['Manage apps registered by this organization here. Apps installed on this organization, including its own apps, are managed separately under Installed GitHub Apps.', '在此管理由此组织注册的应用。安装到此组织上的应用（包括其自有应用）在“已安装的 GitHub Apps”下单独管理。'],
    ['No GitHub Apps', '没有 GitHub Apps'], ['Want to build something that integrates with and extends GitHub? Register a new GitHub App to get started developing on the GitHub API.', '想构建与 GitHub 集成并扩展 GitHub 的内容吗？注册新的 GitHub App 以开始基于 GitHub API 开发。'],
    ['New GitHub App', '新建 GitHub App'], ['View documentation', '查看文档'],
    ['Management', '管理'], ['To see or change who can manage GitHub Apps belonging to your organization, see', '要查看或更改谁可以管理属于你的组织的 GitHub Apps，请参阅'],
    ['organization role assignments', '组织角色分配'], ['. All organization owners can manage Apps, as well as users and teams with one or more of the app management permissions.', '。所有组织所有者以及拥有一个或多个应用管理权限的用户和团队都可以管理应用。'],
    ['There must be 1 or more GitHub/OAuth App registered by the organization to request publisher verification', '组织必须注册至少 1 个 GitHub/OAuth 应用才能请求发布者验证'], ['You can request publisher verification for your organization. A', '你可以为组织请求发布者验证。'],
    ['badge will be added to your apps published in the marketplace, recognizing that apps and other published materials were created by you.', '徽章将添加到你在市场上发布的应用，以表明这些应用和其他发布材料由你创建。'], ['Learn more about publisher verification.', '了解更多关于发布者验证的信息。'],
    ['Open menu', '打开菜单'], ['Homepage', '主页'],
    ['Command palette', '命令面板'], ['Chat with Copilot', '与 Copilot 对话'],
    ['Create new...', '新建...'], ['All issues', '所有议题'],
    ['All pull requests', '所有拉取请求'], ['You have unread notifications', '你有未读通知'],
    ['Open user navigation menu', '打开用户导航菜单'], ['Dismiss alert', '关闭警报'],
    ['Reload', '重新加载'], ['You signed in with another tab or window.', '你已在另一个标签页或窗口中登录。'],
    ['to refresh your session.', '以刷新会话。'], ['You signed out in another tab or window.', '你已在另一个标签页或窗口中退出登录。'],
    ['You switched accounts on another tab or window.', '你已在另一个标签页或窗口中切换账户。'], ['Menu', '菜单'],
    ['Settings menu', '设置菜单'], ['Repository properties', '存储库属性'],
    ['Select settings context', '选择设置上下文'], ['Sorry, something went wrong.', '抱歉，出了点问题。'],
    ['No results found', '未找到结果'], ['Organization member permissions', '组织成员权限'],
    ['No permission', '无权限'], ['Members will only be able to clone and pull public repositories. To give a member additional access, you’ll need to add them to an authorized team or make them a collaborator on individual repositories.', '成员只能克隆和拉取公开存储库。要授予成员额外访问权限，你需要将他们添加到已授权的团队，或设为单个存储库的协作者。'],
    ['Members will be able to clone and pull all repositories.', '成员将能够克隆和拉取所有存储库。'], ['Members will be able to clone, pull, and push all repositories.', '成员将能够克隆、拉取和推送所有存储库。'],
    ['Members will be able to clone, pull, push, and add new collaborators to all repositories.', '成员将能够克隆、拉取、推送所有存储库，并添加新的协作者。'], ['Change base permission to "No permission"', '将基础权限更改为“无权限”'],
    ['You are about to change the base repository permission for this organization.', '你即将更改此组织的基础存储库权限。'], ['Change base permission to "Read"', '将基础权限更改为“读取”'],
    ['Change base permission to "Write"', '将基础权限更改为“写入”'], ['Change base permission to "Admin"', '将基础权限更改为“管理员”'],
    ['No access', '无访问权限'], ['Members will only be able to see projects that are made public. To give an organization member additional access, they can be added as part of a team or as a collaborator.', '成员只能看到已公开的项目。要授予组织成员额外访问权限，可以将其添加为团队成员或协作者。'],
    ['Members can see projects.', '成员可以查看项目。'], ['Members can see and make changes to projects.', '成员可以查看并更改项目。'],
    ['Members can see, make changes to, and add new collaborators to projects.', '成员可以查看、更改项目并添加新的协作者。'], ['Change base permissions to "No access"', '将基础权限更改为“无访问权限”'],
    ['You are about to change the base projects permission for this organization.', '你即将更改此组织的基础项目权限。'], ['This won\'t affect any existing projects.', '这不会影响任何现有项目。'],
    ['Change base permissions to "Read"', '将基础权限更改为“读取”'], ['Change base permissions to "Write"', '将基础权限更改为“写入”'],
    ['Change base permissions to "Admin"', '将基础权限更改为“管理员”'], ['You can’t perform that action at this time.', '你现在无法执行此操作。'],
    ['Clear Location', '清除位置'], ['Uploading...', '上传中...'],
    ['This file is empty.', '此文件为空。'], ['Please upload a picture smaller than 1 MB.', '请上传小于 1 MB 的图片。'],
    ['Please upload a picture smaller than 10,000x10,000.', '请上传小于 10,000x10,000 的图片。'], ['We only support PNG, GIF, or JPG pictures.', '我们仅支持 PNG、GIF 或 JPG 图片。'],
    ['Something went really wrong and we can’t process that picture.', '发生了严重错误，我们无法处理该图片。'], ['File contents don’t match the file extension.', '文件内容与文件扩展名不匹配。'],
    ['Do you want to give ownership of your organization to your business?', '你想将组织的所有权交给你的企业吗？'], ['Yes, I want to sign the GitHub customer agreement on behalf of my business.', '是的，我想代表我的企业签署 GitHub 客户协议。'],
    ['What is the name of the business that owns this account?', '拥有此账户的企业名称是什么？'], ['This business — not', '此企业——而非'],
    ['(your user account), will own and/or control any content posted to the organization', '（你的用户账户）——将拥有和/或控制发布到组织的任何内容'], ['Accept terms', '接受条款'],
    ['By clicking “Accept terms”, you agree to the', '点击“接受条款”即表示你同意'], ['GitHub customer agreement', 'GitHub 客户协议'],
    ['and the', '以及'], ['privacy statement', '隐私声明'],
    ['GitHub\'s customer agreement requires you to transfer the ownership of your organization to your business. Enter your business details below to continue. You can change these at any time by accessing your organization’s billing information.', 'GitHub 客户协议要求你将组织的所有权转移给你的企业。请在下方输入企业详细信息以继续。你可以随时通过访问组织的账单信息来更改这些内容。'], ['Business/Institution name', '企业/机构名称'],
    ['VAT/GST ID', '增值税/GST 税号'], ['Address', '地址'],
    ['(Street, P.O. box)', '（街道、邮政信箱）'], ['Address line 2', '地址第 2 行'],
    ['(Apartment, suite, unit)', '（公寓、套房、单元）'], ['City', '城市'],
    ['Country/Region', '国家/地区'], ['Choose your country/region', '选择你的国家/地区'],
    ['State/Province', '州/省'], ['Select state', '选择州'],
    ['Select province', '选择省'], ['Required for certain countries', '某些国家/地区必填'],
    ['Postal/Zip code', '邮政编码'], ['(9-digit zip code for US)', '（美国为 9 位邮政编码）'],
    ['I agree to the', '我同意'], ['Corporate Terms of Service', '企业服务条款'],
    ['cancel', '取消'], ['Rename your organization?', '重命名你的组织？'],
    ['Unexpected bad things will happen if you don’t read this!', '如果你不阅读此内容，可能会发生意外！'], ['will', '将'],
    ['create redirects for your repositories (web and git access).', '为你的存储库创建重定向（网页和 Git 访问）。'], ['You will need to update your local repositories to point to the new location.', '你需要更新本地存储库以指向新位置。'],
    ['Renaming may take a few minutes to complete.', '重命名可能需要几分钟才能完成。'], ['Change organization’s name', '更改组织名称'],
    ['Archive organization', '归档组织'], ['This organization will be archived.', '此组织将被归档。'],
    ['Modifying settings will be limited and creating new repositories will be blocked.', '修改设置将受到限制，创建新存储库将被阻止。'], ['All repositories will be', '所有存储库将被'],
    ['archived', '归档'], ['and be read-only.', '并变为只读。'],
    ['Before you archive, please consider:', '归档前，请考虑：'], ['Updating any organization settings', '更新任何组织设置'],
    ['Making a note in your', '在你的以下位置留下说明：'], ['organization README', '组织 README'],
    ['Please type', '请输入'], ['to confirm.', '以确认。'],
    ['I understand the consequences, archive this organization', '我了解后果，归档此组织'], ['Are you sure you want to delete this?', '你确定要删除此内容吗？'],
    ['Deleting the', '删除'], ['organization will delete all of its repositories. The', '组织将删除其所有存储库。该'],
    ['username will be unavailable for 90 days.', '用户名将在 90 天内不可用。'], ['Before proceeding, please be sure to review the', '继续前，请务必查看'],
    ['regarding account deletion.', '中关于账户删除的内容。'], ['Enter this organization’s name to confirm', '输入此组织名称以确认'],
    ['Cancel plan and delete the organization', '取消计划并删除组织'], ['Require signoff on web-based commits for all repositories in this organization', '要求此组织中所有存储库的网页提交必须签署'],
    ['Each repository chooses whether to require signoff on web-based commits', '每个存储库自行选择是否要求网页提交签署'], ['Disabled by default', '默认禁用'],
    ['Require immutable releases for all repositories', '要求所有存储库使用不可变发行版'], ['Selected repositories', '选定的存储库'],
    ['Require immutable releases for specifically selected repositories', '要求特定选定的存储库使用不可变发行版'], ['Each repository chooses whether to make releases immutable', '每个存储库自行选择是否将发行版设为不可变'],
    ['Label preview', '标签预览'], ['Label name', '标签名称'],
    ['Color', '颜色'], ['Get a new color', '获取新颜色'],
    ['Hex colors should only contain numbers and letters from a-f', '十六进制颜色只能包含数字和 a-f 字母'], ['Choose from default colors:', '从默认颜色中选择：'],
    ['Create label', '创建标签'], ['No labels!', '没有标签！'],
    ['There aren’t any labels for this organization quite yet. Click on the "New Label" button above to create one.', '此组织还没有任何标签。点击上方的“新建标签”按钮创建一个。'], ['Save changes', '保存更改'],
    ['Actions can be run by any repository in the organization', '组织中的任何存储库都可以运行 Actions'], ['Actions can only be run by specifically selected repositories', '只有特定选定的存储库可以运行 Actions'],
    ['GitHub Actions is disabled for all repositories in the organization', '组织中所有存储库的 GitHub Actions 均已禁用'], ['Allow actions created by GitHub', '允许由 GitHub 创建的操作'],
    ['Allow actions by Marketplace', '允许 Marketplace 上的操作'], ['verified creators', '已验证的创建者'],
    ['Allow or block specified actions and reusable workflows', '允许或阻止指定的操作和可重用工作流'], ['Wildcards, tags, and SHAs are allowed. Use', '允许使用通配符、标签和 SHA。使用'],
    ['prefix to block.', '前缀进行阻止。'], ['Action examples:', '操作示例：'],
    ['Reusable workflow examples:', '可重用工作流示例：'], ['Entire organization or repository examples:', '整个组织或存储库示例：'],
    ['Your list contains a', '你的列表包含一个'], ['wildcard pattern, which will', '通配符模式，这将'],
    ['allow all actions and reusable workflows', '允许所有操作和可重用工作流'], ['except those that are explicitly blocked.', '除明确阻止的之外。'],
    ['Your list contains', '你的列表包含'], ['only blocked patterns', '仅阻止模式'],
    ['. By default, only allowed patterns specified in the list can be used. To allow all actions and reusable workflows except those that are explicitly blocked, add a', '。默认情况下，只能使用列表中指定的允许模式。要允许除明确阻止之外的所有操作和可重用工作流，请添加一个'], ['wildcard pattern.', '通配符模式。'],
    ['Repo-level self-hosted runners can be used by any repository in the organization', '组织中的任何存储库都可以使用存储库级自托管运行器'], ['Repo-level self-hosted runners can be used by specifically selected repositories', '只有特定选定的存储库可以使用存储库级自托管运行器'],
    ['Repo-level self-hosted runners are disabled for all repositories in the organization', '组织中所有存储库的存储库级自托管运行器均已禁用'], ['Allowed', '允许'],
    ['Allow live debugging on self-hosted runners', '允许在自托管运行器上进行实时调试'], ['Do not allow live debugging on self-hosted runners', '不允许在自托管运行器上进行实时调试'],
    ['Duration must be 400 or less', '时长必须小于等于 400'], ['Duration must be 1 or more.', '时长必须大于等于 1。'],
    ['Send write tokens to workflows from fork pull requests.', '向复刻拉取请求的工作流发送写入令牌。'], ['This tells Actions to send tokens with', '这会告诉 Actions 发送具有'],
    ['write', '写入'], ['permissions to workflows from pull requests originating from repository forks. Note that doing so will give maintainers of those forks', '权限的令牌给来自存储库复刻拉取请求的工作流。请注意，这样做会让这些复刻的维护者'],
    ['permissions against the source repository.', '针对源存储库的权限。'], ['Send secrets and variables to workflows from fork pull requests.', '向复刻拉取请求的工作流发送机密和变量。'],
    ['This tells Actions to send repository secrets and variables to workflows from pull requests originating from repository forks.', '这会告诉 Actions 将存储库机密和变量发送给来自存储库复刻拉取请求的工作流。'], ['Require approval for fork pull request workflows.', '要求复刻拉取请求工作流获得批准。'],
    ['Fork pull requests from users without write access will require approval to run workflows.', '来自没有写入权限用户的复刻拉取请求需要批准才能运行工作流。'], ['2 members', '2 名成员'],
    ['do not have two-factor authentication configured. Members without two-factor authentication will be required to set it up to regain access to the organization. See which', '尚未配置双重身份验证。未启用双重身份验证的成员需要设置后才能重新访问组织。查看哪些'], ['members', '成员'],
    ['do not have two-factor authentication set up.', '尚未设置双重身份验证。'], ['Users\' two-factor authentication methods will not be affected.', '用户的双重身份验证方式不会受到影响。'],
    ['You are about to block:', '你即将屏蔽：'], ['Blocking a user prevents the following on all your repositories:', '屏蔽用户会阻止其对所有存储库执行以下操作：'],
    ['opening or commenting on issues or pull requests', '开启或评论议题或拉取请求'], ['starring, forking, or watching', '加星标、复刻或关注'],
    ['adding or editing wiki pages', '添加或编辑 Wiki 页面'], ['Block:', '屏蔽时长：'],
    ['Until I unblock them', '直到我取消屏蔽'], ['For 1 day', '1 天'],
    ['For 3 days', '3 天'], ['For 7 days', '7 天'],
    ['For 30 days', '30 天'], ['Close all open issues, pull requests, and discussions opened by this user', '关闭此用户开启的所有开放议题、拉取请求和讨论'],
    ['Add an optional note', '添加可选备注'], ['250 characters remaining.', '剩余 250 个字符。'],
    ['Maximum 250 characters. Please don’t include any personal information such as legal names or email addresses. All org admins and moderators can see this note.', '最多 250 个字符。请不要包含任何个人信息，例如法定姓名或电子邮件地址。所有组织管理员和审核员都可以看到此备注。'], ['Enable interaction limits for:', '启用互动限制时长：'],
    ['24 hours', '24 小时'], ['3 days', '3 天'],
    ['1 week', '1 周'], ['1 month', '1 个月'],
    ['6 months', '6 个月'], ['Currently, users without write access can have up to', '目前，没有写入权限的用户最多可以同时拥有'],
    ['open pull request at a time in each public repository in this organization. Draft pull requests do not count toward this limit.', '个开放的拉取请求（每个公开存储库）。草稿拉取请求不计入此限制。'], ['Maximum open pull requests per user', '每个用户的最大开放拉取请求数'],
    ['Enter a number from 1 to 1000', '输入 1 到 1000 之间的数字'], ['Enter a number from 1 to 1000. Users who have more open pull requests than the above limit will not be able to create new pull requests in the repository.', '输入 1 到 1000 之间的数字。开放拉取请求超过上述限制的用户将无法在存储库中创建新的拉取请求。'],
    ['Count draft pull requests toward the limit', '将草稿拉取请求计入限制'], ['Save limit settings', '保存限制设置'],
    ['Exemption rules', '豁免规则'], ['Users who meet any enabled rule can open pull requests regardless of the configured limit.', '符合任何已启用规则的用户都可以不受配置限制地开启拉取请求。'],
    ['Exempt users based on account age', '根据账户年龄豁免用户'], ['Minimum account age in days', '最低账户年龄（天）'],
    ['Exempt users based on merged pull requests', '根据已合并拉取请求豁免用户'], ['Minimum merged pull requests in each repository', '每个存储库的最低已合并拉取请求数'],
    ['Enter a number from 1 to 100', '输入 1 到 100 之间的数字'], ['Save exemption rules', '保存豁免规则'],
    ['Repository rulesets', '存储库规则集'], ['You haven\'t created any rulesets', '你尚未创建任何规则集'],
    ['Define whether collaborators can delete or force push and set requirements for any pushes, such as passing status checks or a linear commit history.', '定义协作者是否可以删除或强制推送，并为推送设置要求，例如通过状态检查或线性提交历史。'], ['rulesets', '规则集'],
    ['New ruleset', '新建规则集'], ['Repository custom properties', '存储库自定义属性'],
    ['New property', '新建属性'], ['Add metadata to your repositories, such as compliance frameworks, data sensitivity, or project details.', '为存储库添加元数据，例如合规框架、数据敏感性或项目详情。'],
    ['Page selector navigation', '页面选择器导航'], ['Properties', '属性'],
    ['Set values', '设置值'], ['Filter properties', '筛选属性'],
    ['Suggested custom properties', '推荐的自定义属性'], ['See more', '查看更多'],
    ['Open type options for Task', '打开“任务”的类型选项'], ['Open type options for Bug', '打开“缺陷”的类型选项'],
    ['Open type options for Feature', '打开“功能”的类型选项'], ['Open field options for Priority', '打开“优先级”的字段选项'],
    ['Open field options for Start date', '打开“开始日期”的字段选项'], ['Open field options for Target date', '打开“目标日期”的字段选项'],
    ['Open field options for Effort', '打开“工作量”的字段选项'], ['There was an error while loading.', '加载时出错。'],
    ['Edit runner type', '编辑运行器类型'], ['Edit runner type for Dependabot', '编辑 Dependabot 的运行器类型'],
    ['Dependabot will use standard GitHub runners to run scans', 'Dependabot 将使用标准 GitHub 运行器运行扫描'], ['Labeled runner', '带标签的运行器'],
    ['Dependabot will use labeled GitHub or self-hosted runners that you may define.', 'Dependabot 将使用你定义的带标签 GitHub 或自托管运行器。'], ['Optional runner information', '可选运行器信息'],
    ['Provide any existing runner information you would like to use for Dependabot.', '提供你希望用于 Dependabot 的任何现有运行器信息。'], ['Runner group name', '运行器组名称'],
    ['Verify spelling matches an existing runner group to ensure proper setup.', '验证拼写与现有运行器组匹配以确保正确设置。'], ['Runner label', '运行器标签'],
    ['The', '此'], ['label is used by default. Learn how to', '标签默认使用。了解如何'],
    ['use or create custom labels', '使用或创建自定义标签'], ['Verify spelling matches an existing label to ensure proper setup.', '验证拼写与现有标签匹配以确保正确设置。'],
    ['Save runner selection', '保存运行器选择'], ['Link will show in addition to', '链接将额外显示在'],
    ['the message GitHub displays', 'GitHub 显示的消息之外'], ['Save link', '保存链接'],
    ['0 repositories', '0 个存储库'], ['use deploy keys. Disabling deploy keys may break existing workflows.', '使用部署密钥。禁用部署密钥可能会破坏现有工作流。'],
    ['Are you sure you want to disable deploy keys?', '你确定要禁用部署密钥吗？'], ['Existing deploy keys in', '现有部署密钥在'],
    ['will disabled.', '将被禁用。'], ['You’re about to remove all third-party application restrictions. Please read this carefully.', '你即将移除所有第三方应用限制。请仔细阅读。'],
    ['Removing third-party application restrictions will immediately give member authorized applications access to private data in the', '移除第三方应用限制将立即允许成员已授权的应用访问以下对象中的私有数据：'], ['organization.', '组织。'],
    ['Please be sure you want to do this.', '请确认你确实要这样做。'], ['Yes, remove application restrictions', '是的，移除应用限制'],
    ['7 days', '7 天'], ['30 days', '30 天'],
    ['60 days', '60 天'], ['90 days', '90 天'],
    ['366 days', '366 天'], ['Custom', '自定义'],
    ['between 1 and 366 days', '1 到 366 天之间'], ['Export job successfully created. Please don\'t close this window and note that an export job may take up to one hour to complete.', '导出任务已成功创建。请不要关闭此窗口，导出任务可能需要最多一小时才能完成。'],
    ['Too many exports in progress. Please try again later.', '正在进行的导出过多。请稍后再试。'], ['Filter audit logs', '筛选审计日志'],
    ['Yesterday\'s activity', '昨天的活动'], ['Organization membership', '组织成员关系'],
    ['Team management', '团队管理'], ['Repository management', '存储库管理'],
    ['Billing updates', '账单更新'], ['Copilot activity', 'Copilot 活动'],
    ['Hook activity', 'Web 钩子活动'], ['Personal access token activity', '个人访问令牌活动'],
    ['View advanced search syntax', '查看高级搜索语法'], ['Exporting', '正在导出'],
    ['JSON', 'JSON'], ['CSV', 'CSV'],
    ['Exported results are truncated. Size limit reached for the requested time range. Please, try a smaller time range or the', '导出结果已被截断。已达到所请求时间范围的大小限制。请尝试更小的时间范围，或使用'], ['REST API', 'REST API'],
    ['for complete results.', '获取完整结果。'], ['Filter by Member', '按成员筛选'],
    ['Filter by Action', '按操作筛选'], ['Filter events by country with', '使用以下条件按国家/地区筛选事件：'],
    ['Open repository usage options', '打开存储库用量选项'], ['Show role permissions', '显示角色权限'],
    ['Hide role permissions', '隐藏角色权限'], ['Base repository role:', '基础存储库角色：'],
    ['Issue and Pull Request', '议题和拉取请求'], ['Apps and automation', '应用与自动化'],
    ['Choose a source repository that will host the discussions.', '选择将托管讨论的源存储库。'], ['All discussions on the source repository will be surfaced to the organization Discussions tab.', '源存储库上的所有讨论都会显示在组织的“讨论”标签页中。'],
    ['Permissions from the repository will be applied to the organization Discussions. By default, all members of the organization will be able to create and comment on discussions.', '存储库的权限将应用于组织讨论。默认情况下，组织中的所有成员都可以创建和评论讨论。'], ['Members can now share updates or ask questions to the entire organization.', '成员现在可以向整个组织分享更新或提问。'],
    ['For more information, see our documentation.', '更多信息，请参阅我们的文档。'], ['Choose a repository', '选择存储库'],
    ['Dismiss banner', '关闭横幅'], ['New self-hosted runner', '新建自托管运行器'],
    ['Bring your own infrastructure', '使用你自己的基础设施'], ['New GitHub-hosted runner', '新建 GitHub 托管运行器'],
    ['Pay-as-you-go, customizable, secure, scaled &', '按量付费、可自定义、安全、可扩展且'], ['managed by GitHub', '由 GitHub 管理'],
    ['Only available on paid Team or Enterprise plans', '仅在付费 Team 或 Enterprise 计划中可用'], ['Smallest size', '最小体积'],
    ['Configure dependabot rules', '配置 Dependabot 规则'], ['You have no unread notifications', '你没有未读通知'],
    ['More actions', '更多操作'], ['Contributed by me', '我贡献的'],
    ['Admin access', '管理员访问'], ['Sources', '来源'],
    ['Templates', '模板'], ['Collapse sidebar', '折叠侧边栏'],
    ['Search repositories', '搜索存储库'], ['Repositories list', '存储库列表'],
    ['Last pushed', '最后推送'], ['Comfortable display density', '舒适显示密度'],
    ['Compact display density', '紧凑显示密度'], ['Repository settings', '存储库设置'],
    ['Other', '其他'], ['Repository filters', '存储库筛选器'],
    ['Repository views', '存储库视图'], ['Suggestions', '建议'],
    ['Sort by Last pushed descending', '按最后推送降序排序'], ['Repositories list display density', '存储库列表显示密度'],
    ['When viewing an organization\'s repositories, you can use the', '查看组织存储库时，你可以使用'], ['filter to filter by custom property.', '筛选器按自定义属性筛选。'],
    ['Open Repository filters', '打开存储库筛选器'], ['Read', '读取'],
    ['Write', '写入'],
    ['About included compute usage', '关于包含的计算用量'], ['Issue', '议题'],
    ['Pull Request', '拉取请求'], ['Merge Queue', '合并队列'],
    ['• Assign or remove a user', '• 分配或移除用户'], ['• Add or remove a label', '• 添加或移除标签'],
    ['• Create a milestone', '• 创建里程碑'], ['• Create a label', '• 创建标签'],
    ['• Remove an assigned user', '• 移除已分配的用户'], ['• Remove a label', '• 移除标签'],
    ['• Edit a milestone', '• 编辑里程碑'], ['• Edit a label', '• 编辑标签'],
    ['• Close an issue', '• 关闭议题'], ['• Comment on a locked issue', '• 评论已锁定的议题'],
    ['• Edit an issue title and body', '• 编辑议题标题和正文'], ['• Edit a comment on an issue', '• 编辑议题评论'],
    ['• Lock and unlock an issue conversation', '• 锁定和解锁议题对话'], ['• Mark an issue as a duplicate', '• 将议题标记为重复'],
    ['• Minimize an issue comment', '• 折叠议题评论'], ['• Reopen a closed issue', '• 重新打开已关闭的议题'],
    ['• Set an issue type', '• 设置议题类型'], ['• Transfer an issue', '• 转移议题'],
    ['• Unminimize an issue comment', '• 取消折叠议题评论'], ['• Close a pull request', '• 关闭拉取请求'],
    ['• Reopen a closed pull request', '• 重新打开已关闭的拉取请求'], ['• Request a pull request review', '• 请求拉取请求审查'],
    ['• Set milestones', '• 设置里程碑'], ['• View code quality alerts', '• 查看代码质量警报'],
    ['• View code scanning alerts', '• 查看代码扫描警报'], ['• Dismiss or reopen Dependabot alerts', '• 忽略或重新打开 Dependabot 警报'],
    ['• View Dependabot alerts', '• 查看 Dependabot 警报'], ['• Dismiss or reopen code quality alerts', '• 忽略或重新打开代码质量警报'],
    ['• Dismiss or reopen code scanning alerts', '• 忽略或重新打开代码扫描警报'], ['• Close a discussion', '• 关闭讨论'],
    ['• Convert issues to discussions', '• 将议题转换为讨论'], ['• Create a discussion category', '• 创建讨论分类'],
    ['• Delete a discussion', '• 删除讨论'], ['• Delete a discussion comment', '• 删除讨论评论'],
    ['• Edit category on a discussion', '• 编辑讨论的分类'], ['• Edit a discussion category', '• 编辑讨论分类'],
    ['• Edit a discussion comment', '• 编辑讨论评论'], ['• Award and revoke discussion badges', '• 授予和撤销讨论徽章'],
    ['• Reopen a discussion', '• 重新打开讨论'], ['• Mark or unmark discussion answers', '• 标记或取消标记讨论答案'],
    ['• Hide or unhide discussion comments', '• 隐藏或取消隐藏讨论评论'], ['• Manage repository Actions secrets', '• 管理存储库 Actions 机密'],
    ['• Manage repository Actions variables', '• 管理存储库 Actions 变量'], ['• Create a protected tag', '• 创建受保护的标签'],
    ['• Edit repository announcement banners', '• 编辑存储库公告横幅'], ['• Edit repository metadata', '• 编辑存储库元数据'],
    ['• Manage pull request merging settings', '• 管理拉取请求合并设置'], ['• Manage GitHub Page settings', '• 管理 GitHub Pages 设置'],
    ['• Manage project settings', '• 管理项目设置'], ['• Manage wiki settings', '• 管理 Wiki 设置'],
    ['• Manage topics', '• 管理主题'], ['• Push commits to protected branches', '• 向受保护分支推送提交'],
    ['• Set interaction limits', '• 设置互动限制'], ['• Set the social preview', '• 设置社交预览'],
    ['• Delete an issue', '• 删除议题'], ['• Request a solo merge', '• 请求单独合并'],
    ['• Jump to the front of the queue', '• 跳到队列最前'], ['• Bypass branch protections', '• 绕过分支保护'],
    ['• Delete a protected tag', '• 删除受保护的标签'], ['• Edit repository custom properties values at the repository level', '• 在存储库级别编辑存储库自定义属性值'],
    ['• Edit repository rules', '• 编辑存储库规则'], ['• Manage deploy keys', '• 管理部署密钥'],
    ['• Manage webhooks', '• 管理 Web 钩子'], ['• Delete code scanning analyses', '• 删除代码扫描分析'],
    ['• Publish security advisories and request CVEs. Requires Read or Write security advisories.', '• 发布安全公告并请求 CVE。需要安全公告的读取或写入权限。'], ['• View security advisories', '• 查看安全公告'],
    ['• Dismiss, reopen, or assign secret scanning alerts', '• 忽略、重新打开或分配机密扫描警报'], ['• Accept private vulnerability reports and close or reopen security advisories. Requires Read or Write security advisories.', '• 接受私有漏洞报告并关闭或重新打开安全公告。需要安全公告的读取或写入权限。'],
    ['• View secret scanning alerts', '• 查看机密扫描警报'], ['• Create, edit, and manage security advisories (includes Read)', '• 创建、编辑和管理安全公告（包含读取）'],
    ['• Manage repository environments, environment secrets and variables', '• 管理存储库环境、环境机密和变量'], ['• Manage repository Actions runners', '• 管理存储库 Actions 运行器'],
    ['• Manage repository Actions policies', '• 管理存储库 Actions 策略'], ['• Create organization owned integrations', '• 创建组织拥有的集成'],
    ['• Delete organization owned integrations', '• 删除组织拥有的集成'], ['• Edit organization owned integrations', '• 编辑组织拥有的集成'],
    ['• View all organization owned integrations', '• 查看所有组织拥有的集成'], ['• View organization Actions usage metrics', '• 查看组织 Actions 用量指标'],
    ['• Manage organization Actions secrets', '• 管理组织 Actions 机密'], ['• Manage organization Actions policies', '• 管理组织 Actions 策略'],
    ['• Manage organization Actions variables', '• 管理组织 Actions 变量'], ['• Edit organization hosted compute network configurations', '• 编辑组织托管计算网络配置'],
    ['• Manage organization hosted runner custom images', '• 管理组织托管运行器自定义镜像'], ['• Manage organization runners and runner groups', '• 管理组织运行器和运行器组'],
    ['• Bypass code scanning alert dismissal requests', '• 绕过代码扫描警报忽略请求'], ['• Bypass Dependabot alert dismissal requests', '• 绕过 Dependabot 警报忽略请求'],
    ['• Bypass secret scanning alert closure requests', '• 绕过机密扫描警报关闭请求'], ['• Review and manage secret scanning bypass requests', '• 审查和管理机密扫描绕过请求'],
    ['• Review and manage secret scanning alert dismissal requests', '• 审查和管理机密扫描警报忽略请求'], ['• Review code scanning alert dismissal requests', '• 审查代码扫描警报忽略请求'],
    ['• Review Dependabot alert dismissal requests', '• 审查 Dependabot 警报忽略请求'], ['• View code scanning alert dismissal requests', '• 查看代码扫描警报忽略请求'],
    ['• View Dependabot alert dismissal requests', '• 查看 Dependabot 警报忽略请求'], ['All read permissions plus…', '所有读取权限，外加…'],
    ['• Review license compliance closure requests', '• 审查许可合规关闭请求'], ['• View license compliance closure requests', '• 查看许可合规关闭请求'],
    ['• View repository license policy', '• 查看存储库许可策略'],
  ]);

  // 月份/星期 → 中文（动态日期规则与词典共用口径）
  const MONTH_ZH = {
    January: '1 月', February: '2 月', March: '3 月', April: '4 月', May: '5 月',
    June: '6 月', July: '7 月', August: '8 月', September: '9 月', October: '10 月',
    November: '11 月', December: '12 月',
    Jan: '1 月', Feb: '2 月', Mar: '3 月', Apr: '4 月', Jun: '6 月', Jul: '7 月',
    Aug: '8 月', Sep: '9 月', Oct: '10 月', Nov: '11 月', Dec: '12 月'
  };
  const ACTIVITY_VERB = { Opened: '开启', Closed: '关闭', Merged: '合并', Reviewed: '审查', 'Commented on': '评论' };
  const ACTIVITY_UNIT = {
    issue: '议题', issues: '议题', 'pull request': '拉取请求', 'pull requests': '拉取请求',
    discussion: '讨论', discussions: '讨论', gist: 'Gist', gists: 'Gist'
  };
  function zhDateLabel(month, day) {
    const mm = MONTH_ZH[month];
    return mm ? mm + ' ' + parseInt(day, 10) + ' 日' : null;
  }
  function zhActivitySummary(m) {
    const verb = ACTIVITY_VERB[m[1]];
    const unit = ACTIVITY_UNIT[m[3]];
    if (!verb || !unit) return null;
    return '在 ' + m[4] + ' 个存储库中' + verb + '了 ' + m[2] + ' 个' + unit;
  }
  function zhActivitySingle(m) {
    const verb = ACTIVITY_VERB[m[1]];
    const unit = ACTIVITY_UNIT[m[3]];
    if (!verb || !unit) return null;
    return verb + '了 ' + m[2] + ' 个' + unit;
  }
  // 动态句式（数字/日期/活动汇总）；仅匹配整段文本，避免误伤正文
  const ZH_RULES = [
    [/^([\d,]+)\s+contributions?\s+in the last year$/, function (m) { return '过去一年 ' + m[1] + ' 次贡献'; }],
    [/^([\d,]+)\s+contributions?\s+in (\d{4})$/, function (m) { return m[2] + ' 年 ' + m[1] + ' 次贡献'; }],
    [/^([\d,]+)\s+contributions?\s+in private repositories$/, function (m) { return '私有存储库中有 ' + m[1] + ' 次贡献'; }],
    [/^No contributions on ([A-Z][a-z]+) (\d{1,2})(?:st|nd|rd|th)?\.?$/, function (m) {
      const d = zhDateLabel(m[1], m[2]); return d ? d + '：无贡献' : null;
    }],
    [/^([\d,]+)\s+contributions? on ([A-Z][a-z]+) (\d{1,2})(?:st|nd|rd|th)?\.?$/, function (m) {
      const d = zhDateLabel(m[2], m[3]); return d ? d + '：' + m[1] + ' 次贡献' : null;
    }],
    [/^This contribution was made on ([A-Z][a-z]{2}) (\d{1,2})$/, function (m) {
      const d = zhDateLabel(m[1], m[2]); return d ? '此贡献完成于 ' + d : null;
    }],
    [/^Created ([\d,]+) commits? in ([\d,]+) repositor(?:y|ies)$/, function (m) {
      return '在 ' + m[2] + ' 个存储库中创建了 ' + m[1] + ' 次提交';
    }],
    [/^Created ([\d,]+) repositor(?:y|ies)$/, function (m) { return '创建了 ' + m[1] + ' 个存储库'; }],
    [/^Created ([\d,]+) commits?$/, function (m) { return '创建了 ' + m[1] + ' 次提交'; }],
    [/^([\d,]+) commits?$/, function (m) { return m[1] + ' 次提交'; }],
    [/^(Opened|Closed|Merged|Reviewed|Commented on) ([\d,]+) (issues?|pull requests?|discussions?|gists?) in ([\d,]+) repositor(?:y|ies)$/, zhActivitySummary],
    [/^(Opened|Closed|Merged|Reviewed|Commented on) ([\d,]+) (issues?|pull requests?|discussions?|gists?)$/, zhActivitySingle],
    [/^([A-Z][a-z]+) (\d{4})$/, function (m) {
      const mm = MONTH_ZH[m[1]];
      return mm ? m[2] + ' 年 ' + mm : null;
    }],
    [/^([A-Z][a-z]{2}) (\d{1,2})\s*[–-]\s*([A-Z][a-z]{2}) (\d{1,2})$/, function (m) {
      const a = zhDateLabel(m[1], m[2]), b = zhDateLabel(m[3], m[4]);
      return a && b ? a + ' – ' + b : null;
    }],
    [/^([A-Z][a-z]{2}) (\d{1,2})$/, function (m) { return zhDateLabel(m[1], m[2]); }],
    [/^Contribution activity in (\d{4}), (\d+) of (\d+)$/, function (m) {
      return m[1] + ' 年贡献活动（第 ' + m[2] + '/' + m[3] + ' 项）';
    }],
    [/^Joined (?:GitHub )?on (.+)$/, function (m) { return '加入于 ' + m[1]; }]
  ];
  // 组织设置 / 组织管理页面的动态句式（含组织名、数量、日期等变量）
  const ZH_ORG_RULES = [
    [/^If enabled, all users with read access can create and comment on discussions in (.+?)[’']s repositories\.$/, function (m) {
      return '如果启用，所有拥有读取权限的用户都可以在 ' + m[1] + ' 的存储库中创建和评论讨论。';
    }],
    [/^Allow (.+) actions and reusable workflows$/, function (m) { return '允许 ' + m[1] + ' 操作和可重用工作流'; }],
    [/^Allow (.+), and select non-(.+), actions and reusable workflows$/, function (m) {
      return '允许 ' + m[1] + ' 以及选定的非 ' + m[2] + ' 操作和可重用工作流';
    }],
    [/^Any action or reusable workflow defined in a repository within the (.+) organization can be used\.$/, function (m) {
      return '可以使用在 ' + m[1] + ' 组织内存储库中定义的任何操作或可重用工作流。';
    }],
    [/^Any action or reusable workflow that matches the specified criteria, plus those defined in a repository within the (.+) organization, can be used\.$/, function (m) {
      return '可以使用符合指定条件的任何操作或可重用工作流，以及 ' + m[1] + ' 组织内存储库中定义的任何操作或可重用工作流。';
    }],
    [/^All users that are not a member or owner of the repository and not a member of the (.+) organization will require approval to run workflows\.$/, function (m) {
      return '所有既不是存储库成员或所有者，也不是 ' + m[1] + ' 组织成员的用户都需要批准才能运行工作流。';
    }],
    [/^Require two-factor authentication for everyone in the (.+) organization\.$/, function (m) {
      return '要求 ' + m[1] + ' 组织中的所有人启用双重身份验证。';
    }],
    [/^Are you sure you want to require two-factor authentication for all users in (.+)\?$/, function (m) {
      return '你确定要为 ' + m[1] + ' 中的所有用户要求双重身份验证吗？';
    }],
    [/^(\d+) people in the (.+) organization$/, function (m) {
      return m[2] + ' 组织中有 ' + m[1] + ' 位成员';
    }],
    [/^Invite a member to (.+)$/, function (m) { return '邀请成员加入 ' + m[1]; }],
    [/^No recoverable packages were found for (.+)\.$/, function (m) { return '未找到 ' + m[1] + ' 可恢复的包。'; }],
    [/^No recoverable repositories were found for (.+)\.$/, function (m) { return '未找到 ' + m[1] + ' 可恢复的存储库。'; }],
    [/^This is where you can review activity from (.+?)[’']s sponsorships\.$/, function (m) {
      return '你可以在此查看 ' + m[1] + ' 的赞助活动。';
    }],
    [/^This may change the permission that the organization[’']s (\d+) members have on its (\d+) repositories\.$/, function (m) {
      return '这可能会更改组织内 ' + m[1] + ' 名成员在其 ' + m[2] + ' 个存储库上的权限。';
    }],
    [/^(?:Gross metered usage|Included usage discounts) for ([A-Z][a-z]+) (\d{1,2}) - ([A-Z][a-z]+) (\d{1,2}), (\d{4})\.$/, function (m) {
      const a = zhDateLabel(m[1], m[2]), b = zhDateLabel(m[3], m[4]);
      if (!a || !b) return null;
      return (m[0].indexOf('Gross') === 0 ? '按量计费总用量：' : '包含用量折扣：') + m[5] + ' 年 ' + a + ' 至 ' + b + '。';
    }],
    [/^(\$[\d.]+) used \/ (\$[\d.]+) included$/, function (m) { return '已使用 ' + m[1] + ' / 包含 ' + m[2]; }],
    [/^([\d.]+) (GB|MB|TB) used \/ ([\d.]+) (GB|MB|TB) included$/, function (m) {
      return '已使用 ' + m[1] + ' ' + m[2] + ' / 包含 ' + m[3] + ' ' + m[4];
    }],
    [/^(\d+) teams?$/, function (m) { return m[1] + ' 个团队'; }],
    [/^(\d+) roles?$/, function (m) { return m[1] + ' 个角色'; }],
    [/^(\d+) active jobs?$/, function (m) { return m[1] + ' 个活动作业'; }],
    [/^(\d+) caches?$/, function (m) { return m[1] + ' 个缓存'; }],
    [/^(\d+) rules? enabled$/, function (m) { return '已启用 ' + m[1] + ' 条规则'; }],
    [/^(\d+) types?$/, function (m) { return m[1] + ' 种类型'; }],
    [/^(\d+) Issue fields$/, function (m) { return m[1] + ' 个议题字段'; }],
    [/^(\d+) repositories?$/, function (m) { return m[1] + ' 个存储库'; }],
    [/^(\d+) members?$/, function (m) { return m[1] + ' 名成员'; }],
    [/^(\d+) remaining$/, function (m) { return '剩余 ' + m[1]; }],
    [/^Color (#[0-9a-fA-F]{3,8})$/, function (m) { return '颜色 ' + m[1]; }],
    [/^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/, function (m) {
      const d = zhDateLabel(m[1], m[2]);
      return d ? m[3] + ' 年 ' + d : null;
    }]
  ];
  function zhRuleText(s) {
    const t = String(s || '').trim();
    if (!t) return null;
    const lists = isOrgPage() ? [ZH_RULES, ZH_ORG_RULES] : [ZH_RULES];
    for (let li = 0; li < lists.length; li++) {
      const rules = lists[li];
      for (let i = 0; i < rules.length; i++) {
        const m = rules[i][0].exec(t);
        if (m) {
          const r = rules[i][1](m);
          if (r && r !== t) return r;
        }
      }
    }
    return null;
  }
  function zhTranslateValue(raw) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return null;
    const org = isOrgPage();
    const direct = (org && ORG_DICT.get(trimmed)) || DICT.get(trimmed);
    if (direct && direct !== trimmed) return direct;
    const collapsed = trimmed.replace(/\s+/g, ' ');
    if (collapsed !== trimmed) {
      const z2 = (org && ORG_DICT.get(collapsed)) || DICT.get(collapsed);
      if (z2 && z2 !== collapsed) return z2;
    }
    const zr = zhRuleText(collapsed);
    if (zr) return zr;
    const zt = zhTimeText(trimmed);
    if (zt) return zt;
    return null;
  }

  // 用户内容与我们自己的 UI 一律不译（setube 核心纪律）
  const ZH_EXCLUDE = 'script,style,noscript,textarea,input,code,pre,' +
    '.markdown-body,.comment-body,[data-testid="comment-body"],.blob-code,.highlight,' +
    '.js-commit-message,.markdown-title,[data-hovercard-type="user"],[data-hovercard-type="repository"],' +
    '[data-hovercard-type="issue"],[data-hovercard-type="pull_request"],[itemprop="name"],.repo-and-owner,' +
    '[role="row"] a[href*="/blob/"],[role="row"] a[href*="/tree/"],.react-directory-row a,' +
    '.pinned-item-desc,.p-note,.user-status-message-wrapper,.vcard-names,.pinned-item-list-item a.Link,' +
    '.js-issue-title,.js-navigation-open,' +
    '[contenteditable="true"],.gpe-toast,.gpe-clone-panel,.gpe-filter-bar,.gpe-line-link,' +
    '.gpe-toc,.gpe-keys-help,.gpe-settings,.gpe-settings-btn,.gpe-size-badge,.gpe-release-bar';

  const zhTextRecords = [];
  const zhAttrRecords = [];
  const zhElemRecords = [];
  const ZH_ATTRS = ['placeholder', 'aria-label', 'title'];
  // 属性翻译时 input/textarea 本身不算用户内容（placeholder/aria-label 是界面文案）
  const ZH_ATTR_EXCLUDE = ZH_EXCLUDE.replace('textarea,input,', '');
  // 组织设置页的说明文案也使用 .markdown-body（如合规报告），仅在设置页放行该容器
  const ZH_EXCLUDE_ORG = ZH_EXCLUDE.replace('.markdown-body,', '');
  const ZH_ATTR_EXCLUDE_ORG = ZH_ATTR_EXCLUDE.replace('.markdown-body,', '');
  let zhExcludeCur = ZH_EXCLUDE;
  let zhAttrExcludeCur = ZH_ATTR_EXCLUDE;
  // 整元素替换的规则：多段文本节点/嵌套标签拼成的界面句子（仅限稳定选择器）
  const ZH_ELEM_SELECTORS = [
    '#js-contribution-activity-description',
    '.contribution-activity-listing h3 [data-sr-feedback]'
  ];
  function zhRuleEl(elm) {
    if (!elm || !elm.matches) return false;
    let hit = false;
    for (let i = 0; i < ZH_ELEM_SELECTORS.length; i++) {
      if (elm.matches(ZH_ELEM_SELECTORS[i])) { hit = true; break; }
    }
    if (!hit) return false;
    const txt = String(elm.textContent || '').replace(/\s+/g, ' ').trim();
    const zh = zhRuleText(txt);
    if (!zh || zh === txt) return false;
    if (zhElemRecords.length < 5000) zhElemRecords.push({ el: elm, html: elm.innerHTML });
    elm.textContent = zh;
    return true;
  }
  function walkNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (!p || (p.closest && p.closest(zhExcludeCur))) return;
      const raw = n.nodeValue;
      const key = raw.trim();
      if (!key) return;
      const zh = zhTranslateValue(raw);
      if (zh && zh !== key) {
        if (zhTextRecords.length < 20000) zhTextRecords.push({ node: n, orig: raw });
        n.nodeValue = raw.replace(key, zh);
      }
      return;
    }
    if (n.nodeType !== 1) return;
    if (n.matches && n.matches(zhExcludeCur)) return;
    if (zhRuleEl(n)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) walkNode(c);
  }
  function zhAttrs(root) {
    if (!root.querySelectorAll) return;
    ZH_ATTRS.forEach(function (attr) {
      root.querySelectorAll('[' + attr + ']').forEach(function (elm) {
        if (elm.closest && elm.closest(zhAttrExcludeCur)) return;
        const v = elm.getAttribute(attr);
        if (!v) return;
        const zh = zhTranslateValue(v);
        if (zh && zh !== v) {
          if (zhAttrRecords.length < 20000) zhAttrRecords.push({ el: elm, attr: attr, orig: v });
          elm.setAttribute(attr, zh);
        }
      });
    });
  }
  const TIME_PATTERNS = [
    [/^just now$/i, '刚刚'], [/^now$/i, '现在'], [/^yesterday$/i, '昨天'],
    [/^less than a minute ago$/i, '不到一分钟前'], [/^a minute ago$/i, '一分钟前'],
    [/^an hour ago$/i, '一小时前'], [/^a day ago$/i, '一天前'], [/^a week ago$/i, '一周前'],
    [/^a month ago$/i, '一个月前'], [/^a year ago$/i, '一年前'],
    [/^last week$/i, '上周'], [/^last month$/i, '上个月'], [/^last year$/i, '去年'],
    [/^(\d+)\s+seconds?\s+ago$/i, '$1 秒前'], [/^(\d+)\s+minutes?\s+ago$/i, '$1 分钟前'],
    [/^(\d+)\s+hours?\s+ago$/i, '$1 小时前'], [/^(\d+)\s+days?\s+ago$/i, '$1 天前'],
    [/^(\d+)\s+weeks?\s+ago$/i, '$1 周前'],
    [/^(\d+)\s+months?\s+ago$/i, '$1 个月前'], [/^(\d+)\s+years?\s+ago$/i, '$1 年前']
  ];
  function zhTimeText(s) {
    const t = String(s || '').trim();
    for (let i = 0; i < TIME_PATTERNS.length; i++) {
      if (TIME_PATTERNS[i][0].test(t)) return t.replace(TIME_PATTERNS[i][0], TIME_PATTERNS[i][1]);
    }
    return null;
  }
  function zhTimes(root) {
    if (!root.querySelectorAll) return;
    root.querySelectorAll('relative-time').forEach(function (elm) {
      const sr = elm.shadowRoot;
      const txt = (sr || elm).textContent;
      const zh = zhTimeText(txt);
      if (zh) { if (sr) { sr.textContent = zh; } else { elm.textContent = zh; } }
    });
  }
  function zhWalk(root) {
    if (!cfg.zh) return;
    root = root || document.body;
    if (!root) return;
    const orgSettings = isOrgSettingsPage();
    zhExcludeCur = orgSettings ? ZH_EXCLUDE_ORG : ZH_EXCLUDE;
    zhAttrExcludeCur = orgSettings ? ZH_ATTR_EXCLUDE_ORG : ZH_ATTR_EXCLUDE;
    walkNode(root);
    zhAttrs(root);
    zhTimes(root);
  }
  function zhRestore() {
    zhTextRecords.forEach(function (r) { if (r.node.parentNode) r.node.nodeValue = r.orig; });
    zhAttrRecords.forEach(function (r) { if (r.el.setAttribute) r.el.setAttribute(r.attr, r.orig); });
    zhElemRecords.forEach(function (r) { if (r.el) r.el.innerHTML = r.html; });
    zhTextRecords.length = 0;
    zhAttrRecords.length = 0;
    zhElemRecords.length = 0;
  }
  let zhTimer = null;
  function zhSchedule() {
    if (!cfg.zh) return;
    clearTimeout(zhTimer);
    zhTimer = setTimeout(function () { zhWalk(document.body); }, 250);
  }
  const zhObserver = new MutationObserver(function () { zhSchedule(); });
  function zhStart() {
    zhWalk(document.body);
    zhObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // ========== 克隆面板（借鉴 Repo Size：浅克隆命令） ==========

  function buildClonePanel() {
    const m = repoMeta();
    if (!m) return null;
    const panel = el('div', 'gpe-clone-panel');
    panel.id = 'gpe-clone-panel';
    const https = cloneUrl('https');
    const rows = [
      ['HTTPS', https],
      ['SSH', cloneUrl('ssh')],
      ['加速 HTTPS', mirrorBase() + https],
      ['浅克隆', 'git clone --depth 1 ' + https]
    ];
    rows.forEach(function (pair) {
      const row = el('div', 'gpe-clone-row');
      row.appendChild(el('span', 'gpe-clone-label', pair[0]));
      row.appendChild(el('code', 'gpe-clone-url', pair[1]));
      const btn = el('button', 'gpe-btn', '复制');
      btn.type = 'button';
      btn.setAttribute('data-gpe-clone', pair[1]);
      btn.addEventListener('click', function () { copyText(pair[1], '已复制：' + pair[0]); });
      row.appendChild(btn);
      panel.appendChild(row);
    });
    return panel;
  }
  function refreshClonePanel() {
    const old = document.getElementById('gpe-clone-panel');
    if (!cfg.clone || !isCodePage()) { if (old) old.remove(); return; }
    if (old) return;
    const panel = buildClonePanel();
    if (!panel) return;
    const anchor = document.querySelector('#repository-container-header') ||
      document.querySelector('.repository-content') || document.querySelector('main');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor);
    else document.body.appendChild(panel);
  }

  // ========== 仓库大小 ==========

  const sizeCache = new Map();
  function fetchRepoSize(m) {
    const key = m.path;
    if (sizeCache.has(key)) return Promise.resolve(sizeCache.get(key));
    return fetch('https://api.github.com/repos' + m.path, { headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        const kb = j && typeof j.size === 'number' ? j.size : null;
        sizeCache.set(key, kb);
        return kb;
      })
      .catch(function () { return null; });
  }
  function refreshRepoSize() {
    const old = document.getElementById('gpe-size-badge');
    if (!cfg.size || !isRepoPage() || isGist()) { if (old) old.remove(); return; }
    if (old) return;
    const m = repoMeta();
    const anchor = document.querySelector('.BorderGrid-cell') || document.querySelector('#repository-container-header');
    if (!anchor) return;
    const badge = el('span', 'gpe-size-badge', '仓库大小 …');
    badge.id = 'gpe-size-badge';
    anchor.appendChild(badge);
    fetchRepoSize(m).then(function (kb) {
      if (!badge.parentNode) return;
      badge.textContent = kb == null ? '仓库大小 未知' : '仓库大小 ' + humanSize(kb);
    });
  }

  // ========== 发行版批量加速 ==========

  function refreshReleaseBar() {
    const old = document.getElementById('gpe-release-bar');
    if (!cfg.release || !isReleasePage()) { if (old) old.remove(); return; }
    if (old) return;
    const links = document.querySelectorAll('a[href*="/releases/download/"]');
    if (!links.length) return;
    const bar = el('div', 'gpe-release-bar');
    bar.id = 'gpe-release-bar';
    const btn = el('button', 'gpe-btn', '复制全部附件加速链接');
    btn.type = 'button';
    btn.addEventListener('click', function () {
      const urls = [];
      document.querySelectorAll('a[href*="/releases/download/"]').forEach(function (a) {
        const href = a.getAttribute('data-gpe-orig') || a.getAttribute('href');
        const d = downloadUrl(href);
        if (d) urls.push(accelUrl(d));
      });
      if (urls.length) copyText(urls.join('\n'), '已复制 ' + urls.length + ' 个加速链接');
      else toast('未找到附件链接');
    });
    bar.appendChild(btn);
    const anchor = document.querySelector('[data-testid="release-card"]') || document.querySelector('main');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor);
    else document.body.appendChild(bar);
  }

  // ========== 文件大小徽标 ==========

  const dirCache = new Map();
  function dirApiUrl() {
    const m = repoMeta();
    if (!m) return null;
    const rest = repoRest();
    let dir = '', ref = '';
    if (rest.indexOf('tree/') === 0) {
      const parts = rest.slice(5).split('/');
      ref = parts.shift() || '';
      dir = parts.join('/');
    } else if (rest.indexOf('blob/') === 0) {
      const parts = rest.slice(5).split('/');
      ref = parts.shift() || '';
      parts.pop();
      dir = parts.join('/');
    }
    return 'https://api.github.com/repos' + m.path + '/contents/' + dir + (ref ? '?ref=' + encodeURIComponent(ref) : '');
  }
  function fetchDirSizes() {
    const url = dirApiUrl();
    if (!url) return Promise.resolve(null);
    if (dirCache.has(url)) return Promise.resolve(dirCache.get(url));
    return fetch(url, { headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        const map = new Map();
        if (Array.isArray(j)) j.forEach(function (it) {
          if (it && it.type === 'file' && typeof it.size === 'number') map.set(it.name, it.size);
        });
        dirCache.set(url, map);
        return map;
      })
      .catch(function () { return null; });
  }
  function placeBadge(row, sizeBytes) {
    if (row.querySelector('.gpe-size-badge')) return;
    const badge = el('span', 'gpe-size-badge', humanSize(sizeBytes / 1024));
    badge.setAttribute('data-gpe-file', '1');
    const icon = row.querySelector('.octicon-file-code, .octicon-file, [data-testid="file-icon"]');
    if (icon && icon.parentNode) icon.parentNode.insertBefore(badge, icon.nextSibling);
    else row.appendChild(badge);
  }
  function refreshFileBadges() {
    document.querySelectorAll('.gpe-size-badge[data-gpe-file]').forEach(function (b) { b.remove(); });
    if (!cfg.badge || !isCodePage()) return;
    const rows = document.querySelectorAll('[role="row"], .react-directory-row');
    if (!rows.length) return;
    fetchDirSizes().then(function (map) {
      if (!map || !cfg.badge || !isCodePage()) return;
      rows.forEach(function (row) {
        const a = row.querySelector('a[href*="/blob/"]');
        if (!a) return;
        const name = (a.textContent || '').trim();
        if (map.has(name)) placeBadge(row, map.get(name));
      });
    });
  }

  // ========== 列表过滤 chips ==========

  const FILTERS = [
    { key: 'all', label: '全部' },
    { key: 'open', label: '开放' },
    { key: 'closed', label: '已关闭' },
    { key: 'draft', label: '草稿' }
  ];
  function rowState(row) {
    if (row.querySelector('.octicon-issue-closed, .octicon-git-pull-request-closed, .octicon-git-merge, [data-testid="closed-issue-icon"], [data-testid="merged-pr-icon"]')) return 'closed';
    if (row.querySelector('.octicon-git-pull-request-draft, [data-testid="draft-pr-icon"]')) return 'draft';
    return 'open';
  }
  function applyFilter(rows, key) {
    rows.forEach(function (row) {
      const show = key === 'all' || rowState(row) === key;
      row.style.display = show ? '' : 'none';
    });
  }
  const LIST_ROW_SEL = '.js-issue-row, [data-testid="issue-row"], .js-pr-row, .Box-row';
  function refreshListFilter() {
    const old = document.getElementById('gpe-filter-bar');
    if (!cfg.filter || !isListPage()) { if (old) old.remove(); return; }
    if (old) return;
    const rows = document.querySelectorAll(LIST_ROW_SEL);
    if (!rows.length) return;
    const bar = el('div', 'gpe-filter-bar');
    bar.id = 'gpe-filter-bar';
    FILTERS.forEach(function (f) {
      const chip = el('button', 'gpe-chip' + (f.key === 'all' ? ' gpe-chip-on' : ''), f.label);
      chip.type = 'button';
      chip.setAttribute('data-filter', f.key);
      chip.addEventListener('click', function () {
        bar.querySelectorAll('.gpe-chip').forEach(function (c) { c.classList.toggle('gpe-chip-on', c === chip); });
        applyFilter(document.querySelectorAll(LIST_ROW_SEL), f.key);
      });
      bar.appendChild(chip);
    });
    bar.appendChild(el('span', 'gpe-filter-hint', '仅过滤已加载行'));
    const parent = rows[0].parentNode;
    if (parent) parent.insertBefore(bar, rows[0]);
  }

  // ========== 代码行链接 ==========

  function lineNoFromHash(h) {
    const m = /^#L(\d+)(?:-L(\d+))?/.exec(h || '');
    return m ? parseInt(m[1], 10) : null;
  }
  function refreshLineLinks() {
    const old = document.getElementById('gpe-line-link');
    const onBlob = isRepoPage() && !isGist() && /\/blob\//.test(location.pathname);
    if (!cfg.linelink || !onBlob || lineNoFromHash(location.hash) == null) { if (old) old.remove(); return; }
    if (old) return;
    const a = el('a', 'gpe-line-link', '复制本行链接');
    a.id = 'gpe-line-link';
    a.href = location.href;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      copyText(location.href, '已复制行链接');
    });
    document.body.appendChild(a);
  }

  // ========== 快捷键 ==========

  function showKeysHelp() {
    let help = document.getElementById('gpe-keys-help');
    if (help) { help.remove(); return; }
    help = el('div', 'gpe-keys-help');
    help.id = 'gpe-keys-help';
    help.innerHTML = '<div class="gpe-keys-title">GitHub 增强快捷键</div>' +
      '<ul><li><kbd>t</kbd> 打开文件查找</li><li><kbd>y</kbd> 复制当前页永久链接</li>' +
      '<li><kbd>?</kbd> 显示/关闭本帮助</li><li><kbd>Esc</kbd> 关闭浮层</li></ul>' +
      '<div class="gpe-keys-note">输入框内不触发；GitHub 原生快捷键仍有效</div>';
    help.addEventListener('click', function () { help.remove(); });
    document.body.appendChild(help);
  }
  function onKeydown(e) {
    if (!cfg.keys) return;
    const t = e.target;
    const tag = ((t && t.tagName) || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === '?') { e.preventDefault(); showKeysHelp(); }
    else if (k === 'Escape') { const help = document.getElementById('gpe-keys-help'); if (help) help.remove(); }
    else if (k === 'y') {
      const perma = document.querySelector('link[rel="permalink"]');
      copyText(perma ? perma.href : location.href, '已复制永久链接');
    } else if (k === 't') {
      const m = repoMeta();
      if (m && isRepoPage() && !isGist()) {
        const rest = repoRest();
        let ref = 'HEAD';
        if (rest.indexOf('tree/') === 0 || rest.indexOf('blob/') === 0) ref = rest.split('/')[1] || 'HEAD';
        location.href = m.path + '/find/' + ref;
      }
    }
  }

  // ========== 正文目录 ==========

  function slugify(text) {
    return String(text).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\u4e00-\u9fa5-]/g, '') || 'section';
  }
  function buildToc(md) {
    const heads = md.querySelectorAll('h1,h2,h3,h4');
    if (heads.length < 2) return null;
    const toc = el('div', 'gpe-toc');
    toc.id = 'gpe-toc';
    toc.appendChild(el('div', 'gpe-toc-title', '目录'));
    const list = el('ul', 'gpe-toc-list');
    heads.forEach(function (h, i) {
      const text = (h.textContent || '').trim();
      if (!text) return;
      const id = 'gpe-h-' + slugify(text) + '-' + i;
      h.id = id;
      const li = el('li', 'gpe-toc-item gpe-toc-' + h.tagName.toLowerCase());
      const a = el('a', 'gpe-toc-link', text);
      a.href = '#' + id;
      a.setAttribute('data-gpe-target', id);
      a.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.getElementById(id);
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    if (!list.children.length) return null;
    toc.appendChild(list);
    return toc;
  }
  function refreshToc() {
    const old = document.getElementById('gpe-toc');
    if (!cfg.toc || !isConvPage()) { if (old) old.remove(); return; }
    if (old) return;
    const md = document.querySelector('.markdown-body');
    if (!md || !md.parentNode) return;
    const toc = buildToc(md);
    if (toc) md.parentNode.insertBefore(toc, md);
  }

  // ========== 个人主页美化（仅 github.com/<user>） ==========

  function refreshProfile() {
    const on = !!(cfg.profile && isProfilePage());
    const root = document.documentElement;
    if (root && root.classList) root.classList.toggle('gpe-profile', on);
    return on;
  }

  // ========== 设置面板 ==========

  const TOGGLES = [
    ['zh', '界面汉化'], ['profile', '个人主页美化'], ['accel', '下载加速'], ['clone', '克隆面板'],
    ['size', '仓库大小'], ['release', '发行版批量加速'], ['badge', '文件大小徽标'],
    ['filter', '列表过滤 chips'], ['linelink', '行链接复制'], ['keys', '快捷键'], ['toc', '正文目录']
  ];
  function buildSettingsPanel() {
    const panel = el('div', 'gpe-settings');
    panel.id = 'gpe-settings';
    panel.appendChild(el('div', 'gpe-settings-title', 'GitHub 增强套件 v' + VERSION));
    TOGGLES.forEach(function (pair) {
      const key = pair[0], label = pair[1];
      const row = el('label', 'gpe-set-row');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = !!cfg[key];
      cb.setAttribute('data-cfg', key);
      cb.addEventListener('change', function () {
        cfg[key] = cb.checked;
        saveCfg();
        if (key === 'zh') { if (cb.checked) zhWalk(document.body); else zhRestore(); }
        if (key === 'accel') refreshAccelLinks();
        refreshAll();
        toast(label + (cb.checked ? ' 已开启' : ' 已关闭'));
      });
      row.appendChild(cb);
      row.appendChild(el('span', '', label));
      panel.appendChild(row);
    });
    const mrow = el('label', 'gpe-set-row gpe-set-mirror');
    mrow.appendChild(el('span', '', '加速镜像'));
    const inp = el('input');
    inp.type = 'text';
    inp.id = 'gpe-mirror-input';
    inp.value = cfg.mirror || '';
    inp.addEventListener('change', function () {
      cfg.mirror = inp.value.trim() || DEFAULT_CFG.mirror;
      saveCfg();
      const oldClone = document.getElementById('gpe-clone-panel');
      if (oldClone) oldClone.remove();
      refreshAccelLinks();
      refreshClonePanel();
      toast('镜像已更新');
    });
    mrow.appendChild(inp);
    panel.appendChild(mrow);
    return panel;
  }
  function injectSettings() {
    if (document.getElementById('gpe-settings-btn')) return;
    const btn = el('button', 'gpe-settings-btn', '⚙');
    btn.id = 'gpe-settings-btn';
    btn.type = 'button';
    btn.title = 'GitHub 增强套件设置';
    btn.addEventListener('click', function () {
      let panel = document.getElementById('gpe-settings');
      if (panel) { panel.remove(); return; }
      panel = buildSettingsPanel();
      document.body.appendChild(panel);
    });
    document.body.appendChild(btn);
  }

  // ========== SPA 路由与启动 ==========

  let lastPath = '';
  function onRouteChange(fn) {
    const wrap = function (orig) {
      return function () {
        const r = orig.apply(this, arguments);
        try { fn(); } catch (e) { /* 单模块出错不拖垮路由 */ }
        return r;
      };
    };
    history.pushState = wrap(history.pushState);
    history.replaceState = wrap(history.replaceState);
    window.addEventListener('popstate', function () { fn(); });
    document.addEventListener('turbo:render', function () { fn(); });
  }
  function refreshAll() {
    const p = location.pathname;
    const changed = p !== lastPath;
    lastPath = p;
    refreshAccelLinks();
    refreshClonePanel();
    refreshRepoSize();
    refreshReleaseBar();
    refreshListFilter();
    refreshLineLinks();
    refreshToc();
    refreshProfile();
    if (changed) refreshFileBadges();
    zhSchedule();
  }

  const CSS = [
    '.gpe-toast{position:fixed;left:50%;bottom:32px;transform:translateX(-50%) translateY(20px);z-index:99999;',
    'background:#1f2328;color:#fff;padding:8px 16px;border-radius:8px;font-size:13px;opacity:0;pointer-events:none;transition:.25s}',
    '.gpe-toast.gpe-show{opacity:1;transform:translateX(-50%) translateY(0)}',
    '.gpe-btn{cursor:pointer;border:1px solid rgba(127,127,127,.4);border-radius:6px;background:rgba(127,127,127,.1);',
    'color:inherit;font-size:12px;padding:2px 10px}',
    '.gpe-btn:hover{background:rgba(127,127,127,.25)}',
    '.gpe-clone-panel{margin:8px 0;padding:8px 12px;border:1px solid rgba(127,127,127,.35);border-radius:8px;font-size:12px}',
    '.gpe-clone-row{display:flex;align-items:center;gap:8px;margin:4px 0}',
    '.gpe-clone-label{flex:0 0 72px;font-weight:600;opacity:.8}',
    '.gpe-clone-url{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,monospace}',
    '.gpe-size-badge{display:inline-block;margin-left:6px;padding:0 6px;border-radius:10px;font-size:11px;',
    'background:rgba(9,105,218,.12);color:#0969da;vertical-align:middle}',
    '@media(prefers-color-scheme:dark){.gpe-size-badge{background:rgba(68,147,248,.15);color:#4493f8}}',
    '.gpe-release-bar{margin:8px 0}',
    '.gpe-filter-bar{display:flex;align-items:center;gap:6px;margin:8px 0;flex-wrap:wrap}',
    '.gpe-chip{cursor:pointer;border:1px solid rgba(127,127,127,.4);border-radius:14px;background:transparent;',
    'color:inherit;font-size:12px;padding:2px 12px}',
    '.gpe-chip-on{background:#0969da;border-color:#0969da;color:#fff}',
    '.gpe-filter-hint{font-size:11px;opacity:.6}',
    '.gpe-line-link{position:fixed;right:20px;bottom:76px;z-index:99998;padding:6px 12px;border-radius:8px;',
    'background:#0969da;color:#fff !important;font-size:12px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.gpe-toc{margin:10px 0;padding:10px 14px;border:1px solid rgba(127,127,127,.35);border-radius:8px;font-size:13px}',
    '.gpe-toc-title{font-weight:600;margin-bottom:6px}',
    '.gpe-toc-list{margin:0;padding-left:18px;list-style:none}',
    '.gpe-toc-item{margin:2px 0}.gpe-toc-h3{padding-left:12px}.gpe-toc-h4{padding-left:24px}',
    '.gpe-toc-link{color:inherit;text-decoration:none;opacity:.85}.gpe-toc-link:hover{opacity:1;text-decoration:underline}',
    '.gpe-keys-help{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99999;min-width:300px;',
    'padding:18px 22px;border-radius:12px;background:#1f2328;color:#fff;font-size:13px;box-shadow:0 8px 30px rgba(0,0,0,.5)}',
    '.gpe-keys-help ul{margin:8px 0;padding-left:4px;list-style:none}',
    '.gpe-keys-help li{margin:6px 0}',
    '.gpe-keys-help kbd{display:inline-block;min-width:20px;text-align:center;padding:1px 6px;margin-right:8px;',
    'border:1px solid rgba(255,255,255,.4);border-radius:4px;font-family:ui-monospace,monospace}',
    '.gpe-keys-title{font-weight:700;font-size:14px}.gpe-keys-note{opacity:.6;font-size:11px}',
    '.gpe-settings-btn{position:fixed;right:20px;bottom:24px;z-index:99998;width:40px;height:40px;border-radius:50%;',
    'border:1px solid rgba(127,127,127,.4);background:#1f2328;color:#fff;font-size:18px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.gpe-settings{position:fixed;right:20px;bottom:76px;z-index:99998;width:240px;max-height:70vh;overflow:auto;',
    'padding:14px 16px;border-radius:12px;background:#1f2328;color:#fff;font-size:13px;box-shadow:0 8px 30px rgba(0,0,0,.5)}',
    '.gpe-settings-title{font-weight:700;margin-bottom:8px}',
    '.gpe-set-row{display:flex;align-items:center;gap:8px;margin:6px 0;cursor:pointer}',
    '.gpe-set-mirror{flex-wrap:wrap}',
    '.gpe-set-mirror input{flex:1 1 100%;min-width:0;background:#2d333b;border:1px solid rgba(255,255,255,.25);',
    'border-radius:6px;color:#fff;padding:4px 8px;font-size:12px}',
    'a.gpe-accel{outline:1px dashed rgba(9,105,218,.5);outline-offset:2px}',
    // —— 个人主页美化（作用域 html.gpe-profile，离开主页/关闭开关即整体失效） ——
    'html.gpe-profile body{background-image:radial-gradient(820px 340px at 8% -160px,rgba(88,166,255,.16),transparent 70%),',
    'radial-gradient(720px 320px at 92% -140px,rgba(163,113,247,.13),transparent 72%);background-repeat:no-repeat}',
    'html.gpe-profile a[itemprop="image"],html.gpe-profile .js-profile-editable-replace a.Link.d-block{display:block;box-sizing:border-box;max-width:100%;padding:4px;border-radius:50%;',
    'background:conic-gradient(from 210deg,#58a6ff,#a371f7,#f778ba,#ffa657,#58a6ff);',
    'box-shadow:0 10px 30px rgba(88,166,255,.26);transition:transform .35s ease,box-shadow .35s ease}',
    'html.gpe-profile a[itemprop="image"]:hover,html.gpe-profile .js-profile-editable-replace a.Link.d-block:hover{transform:translateY(-3px) scale(1.015);box-shadow:0 16px 40px rgba(163,113,247,.34)}',
    'html.gpe-profile a[itemprop="image"] .avatar,html.gpe-profile .js-profile-editable-replace a.Link.d-block .avatar{display:block;width:100%;height:auto;border-radius:50% !important;',
    'border:3px solid var(--color-canvas-default,#fff) !important;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}',
    'html.gpe-profile .vcard-fullname{width:fit-content;max-width:100%;letter-spacing:-.02em;',
    'background:linear-gradient(92deg,#0969da 0%,#8250df 48%,#bf3989 100%);-webkit-background-clip:text;background-clip:text;',
    '-webkit-text-fill-color:transparent;color:transparent}',
    'html.gpe-profile .vcard-username{font-weight:300;letter-spacing:.01em;opacity:.72}',
    'html.gpe-profile .user-following-container .btn,html.gpe-profile .js-profile-editable-edit-button{border:0 !important;border-radius:10px !important;',
    'background:linear-gradient(135deg,#1f6feb,#8250df) !important;color:#fff !important;',
    'box-shadow:0 6px 18px rgba(31,111,235,.28);transition:filter .18s ease,transform .18s ease,box-shadow .18s ease}',
    'html.gpe-profile .user-following-container .btn:hover,html.gpe-profile .js-profile-editable-edit-button:hover{filter:brightness(1.08);transform:translateY(-1px);',
    'box-shadow:0 10px 24px rgba(31,111,235,.36)}',
    'html.gpe-profile .user-profile-nav .UnderlineNav-item{border-radius:9px 9px 0 0;transition:background .16s ease,color .16s ease}',
    'html.gpe-profile .user-profile-nav .UnderlineNav-item:hover{background:var(--color-neutral-subtle,rgba(127,127,127,.1))}',
    'html.gpe-profile .user-profile-nav .UnderlineNav-item[aria-current="page"]{font-weight:600}',
    'html.gpe-profile .p-note.user-profile-bio{padding:8px 12px;border-left:3px solid #58a6ff;border-radius:0 10px 10px 0;',
    'background:color-mix(in srgb,var(--color-accent-subtle,#ddf4ff) 55%,transparent)}',
    'html.gpe-profile .vcard-details li svg{color:var(--color-accent-fg,#0969da)}',
    // 置顶仓库卡片
    'html.gpe-profile .pinned-item-list-item > .Box{position:relative;overflow:hidden;border-radius:14px !important;',
    'border-color:var(--color-border-default,rgba(127,127,127,.35)) !important;',
    'background:linear-gradient(180deg,color-mix(in srgb,var(--color-accent-subtle,#ddf4ff) 45%,transparent),transparent 130px),',
    'var(--color-canvas-default,#fff);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}',
    'html.gpe-profile .pinned-item-list-item > .Box::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;',
    'background:linear-gradient(90deg,#58a6ff,#a371f7,#f778ba);opacity:0;transition:opacity .2s ease}',
    'html.gpe-profile .pinned-item-list-item > .Box:hover{transform:translateY(-3px);border-color:rgba(88,166,255,.65) !important;',
    'box-shadow:0 12px 28px rgba(31,111,235,.16),0 2px 6px rgba(0,0,0,.06)}',
    'html.gpe-profile .pinned-item-list-item > .Box:hover::before{opacity:1}',
    'html.gpe-profile .pinned-item-list-item .pinned-item-desc{line-height:1.55}',
    'html.gpe-profile .pinned-item-list-item .Link{color:var(--color-accent-fg,#0969da)}',
    'html.gpe-profile .pinned-item-list-item .Link .repo{font-weight:600}',
    // 贡献图与年份列表
    'html.gpe-profile #js-contribution-activity-description{font-size:20px;font-weight:700;letter-spacing:-.01em}',
    'html.gpe-profile .js-calendar-graph{box-sizing:border-box;margin-top:6px;padding:12px 0 8px;padding-top:12px !important;border-radius:16px;',
    'border:1px solid var(--color-border-default,rgba(127,127,127,.3));',
    'background:linear-gradient(180deg,var(--color-canvas-subtle,rgba(127,127,127,.06)),var(--color-canvas-default,transparent));',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.04),0 10px 28px rgba(31,111,235,.08)}',
    'html.gpe-profile .ContributionCalendar-day{border-radius:3px;transition:transform .12s ease,filter .12s ease}',
    'html.gpe-profile .ContributionCalendar-day[data-level]:hover{transform:scale(1.35);filter:brightness(1.25)}',
    'html.gpe-profile .js-profile-timeline-year-list .js-year-link{display:block;text-align:center;padding:6px 10px;margin-bottom:6px;',
    'border-radius:10px;transition:background .18s ease,color .18s ease,transform .18s ease}',
    'html.gpe-profile .js-profile-timeline-year-list .js-year-link:hover{background:var(--color-neutral-subtle,rgba(127,127,127,.12));',
    'transform:translateX(-2px)}',
    'html.gpe-profile .js-profile-timeline-year-list .js-year-link.selected{color:#fff !important;border:0 !important;',
    'background:linear-gradient(135deg,#1f6feb,#8250df) !important;box-shadow:0 4px 14px rgba(31,111,235,.32)}',
    // 贡献活动时间线与 README 卡片
    'html.gpe-profile #js-contribution-activity h2{font-weight:700;letter-spacing:-.01em}',
    'html.gpe-profile .contribution-activity-listing .TimelineItem-badge{border-radius:10px;color:var(--color-accent-fg,#0969da);',
    'border:1px solid color-mix(in srgb,var(--color-accent-emphasis,#0969da) 35%,transparent);',
    'background:color-mix(in srgb,var(--color-accent-emphasis,#0969da) 14%,transparent)}',
    'html.gpe-profile .contribution-activity-show-more{border-radius:12px;border:1px solid var(--color-border-default,rgba(127,127,127,.35));',
    'background:var(--color-canvas-subtle,rgba(127,127,127,.08));transition:border-color .18s ease,box-shadow .18s ease}',
    'html.gpe-profile .contribution-activity-show-more:hover{border-color:rgba(88,166,255,.65);box-shadow:0 4px 14px rgba(88,166,255,.18)}',
    'html.gpe-profile .profile-readme{border-radius:16px;box-shadow:0 8px 28px rgba(31,111,235,.07)}',
    // 深色主题适配
    'html.gpe-profile[data-color-mode="dark"] .vcard-fullname{background-image:linear-gradient(92deg,#79c0ff 0%,#d2a8ff 48%,#ff9bce 100%)}',
    'html.gpe-profile[data-color-mode="dark"] .pinned-item-list-item > .Box{',
    'background:linear-gradient(180deg,rgba(56,139,253,.10),transparent 130px),var(--color-canvas-default,#0d1117)}',
    '@media(prefers-color-scheme:dark){html.gpe-profile[data-color-mode="auto"] .vcard-fullname{',
    'background-image:linear-gradient(92deg,#79c0ff 0%,#d2a8ff 48%,#ff9bce 100%)}',
    'html.gpe-profile[data-color-mode="auto"] .pinned-item-list-item > .Box{',
    'background:linear-gradient(180deg,rgba(56,139,253,.10),transparent 130px),var(--color-canvas-default,#0d1117)}}'
  ].join('');

  function boot() {
    GM_addStyle(CSS);
    injectSettings();
    if (cfg.zh) zhStart();
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('hashchange', refreshLineLinks);
    onRouteChange(refreshAll);
    refreshAll();
    console.log('[GPE] GitHub 增强套件 v' + VERSION + ' 已加载');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 测试/调试句柄（仅供测试与预览，业务代码勿跨模块调用）
  window.__gpeTest = {
    VERSION: VERSION, DICT: DICT, FILTERS: FILTERS, TOGGLES: TOGGLES,
    downloadUrl: downloadUrl, cloneUrl: cloneUrl, humanSize: humanSize, accelUrl: accelUrl, mirrorBase: mirrorBase,
    repoMeta: repoMeta, isGist: isGist, isRepoPage: isRepoPage, isCodePage: isCodePage,
    isReleasePage: isReleasePage, isListPage: isListPage, isConvPage: isConvPage, isProfilePage: isProfilePage,
    isOrgPage: isOrgPage, ORG_DICT: ORG_DICT,
    rowState: rowState, applyFilter: applyFilter, lineNoFromHash: lineNoFromHash,
    slugify: slugify, buildToc: buildToc, zhTimeText: zhTimeText, zhRuleText: zhRuleText,
    zhTranslateValue: zhTranslateValue, MONTH_ZH: MONTH_ZH,
    toast: toast, copyText: copyText,
    refreshAccelLinks: refreshAccelLinks, refreshClonePanel: refreshClonePanel, refreshRepoSize: refreshRepoSize,
    refreshReleaseBar: refreshReleaseBar, refreshFileBadges: refreshFileBadges, refreshListFilter: refreshListFilter,
    refreshLineLinks: refreshLineLinks, refreshToc: refreshToc, refreshProfile: refreshProfile, refreshAll: refreshAll,
    showKeysHelp: showKeysHelp, onKeydown: onKeydown, zhWalk: zhWalk, zhRestore: zhRestore,
    injectSettings: injectSettings,
    getCfg: function () { return cfg; },
    setCfg: function (patch) { Object.assign(cfg, patch); }
  };
})();