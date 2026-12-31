// ==UserScript==
// @name         GitHub 增强套件
// @name:zh-CN   GitHub 增强套件
// @namespace    https://github.com/steamplus-kit/steam-scriptcat-scripts
// @version      0.3.1
// @description  汉化 GitHub 与 Gist（含 discover）界面 + 个人主页美化 + 下载/克隆加速 + 仓库大小 + 文件大小徽标 + 列表过滤 + 行链接 + 快捷键 + 正文目录，全功能可开关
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

  const VERSION = '0.3.1';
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
  function zhRuleText(s) {
    const t = String(s || '').trim();
    if (!t) return null;
    for (let i = 0; i < ZH_RULES.length; i++) {
      const m = ZH_RULES[i][0].exec(t);
      if (m) {
        const r = ZH_RULES[i][1](m);
        if (r && r !== t) return r;
      }
    }
    return null;
  }
  function zhTranslateValue(raw) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return null;
    const direct = DICT.get(trimmed);
    if (direct && direct !== trimmed) return direct;
    const collapsed = trimmed.replace(/\s+/g, ' ');
    if (collapsed !== trimmed) {
      const z2 = DICT.get(collapsed);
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
      if (!p || (p.closest && p.closest(ZH_EXCLUDE))) return;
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
    if (n.matches && n.matches(ZH_EXCLUDE)) return;
    if (zhRuleEl(n)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) walkNode(c);
  }
  function zhAttrs(root) {
    if (!root.querySelectorAll) return;
    ZH_ATTRS.forEach(function (attr) {
      root.querySelectorAll('[' + attr + ']').forEach(function (elm) {
        if (elm.closest && elm.closest(ZH_ATTR_EXCLUDE)) return;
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