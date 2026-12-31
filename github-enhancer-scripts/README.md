# GitHub 增强套件（github-plus-enhancer）

全新全功能的 GitHub 增强油猴脚本：**界面汉化（含 Gist / discover）+ 个人主页美化 + 下载/克隆加速 + 12 项功能增强**，
单文件 IIFE、零 GM 权限、MIT 许可。

- 主文件：`github-plus-enhancer.user.js`（文件名不带版本号，版本只在头部 `@version`）
- 生效域名：`https://github.com/*`、`https://gist.github.com/*`（含 `gist.github.com/discover`）

## 功能清单（全部可在 ⚙ 设置面板独立开关）

| 模块 | 说明 |
|---|---|
| 界面汉化 | 内置 300+ 通用词条 + 1200+ 组织设置专用词条 + 动态句式规则（贡献总数/活动汇总/日期区间/仓库安全与质量页/个人主页/组织设置等），覆盖导航/仓库/议题/PR/发行版/设置/安全页/Gist discover/组织设置全部分组与弹窗等界面；翻译 placeholder/aria-label/title 属性与 relative-time 相对时间；**只译界面，不碰用户内容**（README/评论/代码/提交消息/仓库名/用户名/置顶仓库描述保持原文）；关闭时还原已译文本 |
| 个人主页美化 | 仅作用于 `github.com/<用户名>` 主页：渐变头像环 + 用户名渐变字、关注按钮渐变、置顶仓库卡片圆角/悬停浮起/顶部光条、贡献热力图卡片与格子悬停放大、年份胶囊选中态、贡献活动时间线徽章与「显示更多活动」按钮美化、资料 README 卡片投影；自动适配亮/暗主题，离开主页或关闭开关即移除 |
| 下载加速 | archive / releases 附件 / checks artifacts 链接改走可配置镜像（默认 ghproxy.net），原链接保留在 `data-gpe-orig`，关闭即还原 |
| 克隆面板 | 仓库代码页注入 HTTPS / SSH / 加速 HTTPS / **浅克隆命令**（`git clone --depth 1`）四行复制面板 |
| 仓库大小 | About 侧栏显示仓库体积（公开 API `size` 字段，免 Key，按仓库缓存） |
| 发行版批量加速 | Release 页一键复制全部附件的加速链接 |
| 文件大小徽标 | 文件列表每行显示体积（目录 contents API 一次取回，按目录缓存；徽标插在文件图标之后） |
| 列表过滤 chips | Issue / PR 列表页「全部 / 开放 / 已关闭 / 草稿」客户端过滤（仅过滤已加载行，面板有明示） |
| 行链接复制 | blob 页带 `#L10` / `#L10-L20` 时出现「复制本行链接」浮标 |
| 快捷键 | `t` 文件查找、`y` 复制永久链接、`?` 帮助浮层、`Esc` 关闭；输入框内不触发，不与 GitHub 原生热键冲突 |
| 正文目录 | Issue / PR 首楼 ≥2 个标题时生成目录浮块，点击平滑滚动 |
| 设置面板 | 右下角 ⚙ 浮钮：11 个功能开关 + 加速镜像输入框，localStorage 持久化 |

## 借鉴来源（仅思路，未复制代码）

| 来源 | 许可 | 借鉴点 |
|---|---|---|
| [setube/github-chinese](https://github.com/setube/github-chinese)（浏览器扩展） | 扩展 | 界面/用户内容分离纪律、词典驱动、跟随 React 渲染实时重译、加速覆盖 archive/release/clone、gist 站点支持 |
| `reference/Github-Chinese.js`（Eq52 v2.1.0） | **GPL-3.0-only** ⚠️ | 词典两档格式（精确文本 + selector 范围）、选择器稳定性分级（稳定属性 > 类名子串 > 避开哈希类名）。**GPL 代码未复制进本 MIT 脚本** |
| `reference/github-plus.user.js`（NemoKing1210 v0.36.2） | MIT | 模块化功能组织、逐项开关 |
| `reference/GitHub Repo Size.js`（OmiChrome v2.5.1） | MIT | 克隆前展示仓库大小、浅克隆命令 |

## 技术要点

- **零 GM 权限**：设置走 `localStorage`，数据走公开 REST API（未认证限流 60 次/时，已按仓库/目录缓存），复制走 `navigator.clipboard`
- **SPA 适配**：hook `history.pushState/replaceState` + `popstate` + `turbo:render`；汉化另挂 MutationObserver（250ms 防抖，替换收敛后自然停振）
- **选择器纪律**：优先稳定属性（`role` / `data-testid` / `itemprop` / octicon 类名），不依赖 CSS Modules 哈希类名
- **页面守卫**：每个模块按页面类型注入/清理，离开页面即移除浮层，SPA 往返不残留

## 验证

```bash
node --check github-enhancer-scripts/github-plus-enhancer.user.js
node github-enhancer-scripts/test/run-tests.js
```

测试覆盖：纯函数（URL/加速/体积/过滤/行号/slug/时间汉化/页面判定/动态句式/主页判定）+ 假 DOM 行为
（汉化与还原/整元素动态翻译/用户内容排除/个人主页美化开关与路由清理/加速改写与还原/克隆面板/仓库大小/发行版批量/文件徽标/过滤 chips/行链接/快捷键/目录/设置面板/toast 单例/SPA 清理）
+ 静态守卫（许可/署名/@match/零 GM 权限等）+ **变异自检**（故意注入违规确认守卫变红）。

## 版本历史

- **v0.3.2**（2026-12-31）：补全组织设置界面汉化 —— 新增组织设置专用词典（侧边栏、成员权限、组织资料、
  组织/存储库角色、仓库默认值、Actions、Copilot、安全与机密、个人访问令牌、合规等子页与弹窗），
  支持组织名/数量/日期等动态句式；组织设置页放行 `.markdown-body` 说明文案；修正权限语境下
  `Read` / `Write` 的误译（读取 / 写入）。
- **v0.3.1**（2026-12-29）：修复登录态本人主页适配 —— 头像渐变环兼容 `a.Link.d-block`（无 `itemprop=image` 时），
  「编辑个人资料」按钮同步渐变，贡献热力图卡片去掉左右内边距避免 1024px 宽度下出现横向滚动条。
- **v0.3.0**（2026-12-29）：完善界面汉化（扩充仓库安全与质量页 / 个人主页 / 贡献图 / 月份星期等词条，
  新增动态句式规则与整元素翻译：贡献总数、贡献活动汇总、日期区间、`aria-label` 年份说明等，
  补全 `followers/following` 等后缀词条并加强置顶仓库描述/用户名等内容排除）；
  新增「个人主页美化」模块（`profile` 开关，亮/暗主题自适应，离开主页自动撤销）。
- **v0.2.0**（2026-12-19）：全功能首版。整合汉化（含 gist discover、属性/相对时间翻译、可还原开关）、
  下载/克隆加速、仓库大小、发行版批量加速、文件徽标、列表过滤、行链接、快捷键、正文目录、设置面板共 11 模块。