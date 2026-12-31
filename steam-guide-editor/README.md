# Steam 指南编辑器（steam-guide-editor.user.js）

为 Steam 社区指南编辑页提供完整写作体验的油猴脚本：BBCode 工具栏 + 实时预览 + 图片一键上传到指南图片库 + 草稿保护。作者 **SmallRob**。

## 适用页面

| 页面 | 注入能力 |
|---|---|
| `/sharedfiles/editguidesubsection/`（指南章节编辑） | 完整编辑器：工具栏、实时预览、传图、Markdown 互转、草稿、快捷键、字数/图片统计 |
| `/sharedfiles/editguide/`（创建/编辑指南基本信息） | 标题 + 简介草稿自动保存；表单为空时自动恢复上次草稿 |

> 章节编辑页通过抓取 `/sharedfiles/manageguide/?id=<指南ID>` 的 `PreviewFileUpload` 表单完成传图，无需打开指南管理页。

## 功能

- **BBCode 工具栏**：H1–H3、加粗/斜体/下划线/删除线、剧透、引用（可填作者）、代码块、Noparse、链接、无序/有序列表、表格（9×9 尺寸选择器）、分隔线、YouTube 视频卡片、传图、MD→BB、复制为 Markdown。
- **AI 润色**：调用 OpenAI 兼容 `/chat/completions`（默认 DeepSeek `deepseek-flash`），对选区或全文做润色/精简/扩写/校对，或从零撰写指南。**严格保留原文所有 BBCode 标签与 URL / 图片 ID，只处理标签间的可见文字**。接口地址/模型/API Key 在「AI设置」里配置，Key 只存本机 localStorage，不写入脚本或发往第三方。`@connect` 已覆盖 DeepSeek / 智谱 / 通义 / Kimi / MiniMax / OpenAI；无 GM 环境（本地调试桩）自动回落原生 fetch。快捷键 `Alt+A`。
- **实时预览**：按 Steam 指南 BBCode 语义渲染（`h1-h3 / b / i / u / strike / spoiler / quote / code / noparse / list / olist / [*] / table / tr / th / td / url / hr / previewimg`），支持剧透点击展开、链接自动识别、独占一行的 YouTube 链接渲染为视频卡片、表格 `noborder=1;equalcells=1` 属性、`previewimg` 尺寸/浮动排版。
- **传图**：
  - 点「传图」/ 拖放图片到输入框 / 直接 Ctrl+V 粘贴剪贴板图片（支持一次多张，顺序队列上传）。
  - 自动嗅探格式：PNG / JPG ≤ 2 MB 原样上传；GIF ≤ 2 MB 原样上传；WebP / AVIF / BMP / HEIC（浏览器可解码时）自动转 JPG；超限 PNG/JPG 自动质量梯度压缩（仍超限再缩尺寸）。
  - 上传成功后自动插入 `[previewimg=<id>;<size>,<float>;<name>][/previewimg]`，可在子栏选择尺寸（完整/缩略/原始）与排版（行内/左浮/右浮）。
  - 上传通道复刻 Steam 原生 `PreviewFileUpload` 表单：隐藏 iframe 提交到 Steam 上传域，从回跳地址 `previewid[]` 或页面 `uploadDetails / gPreviewImages` 反查图片 ID。
- **Markdown 互转**：粘贴 Markdown 一键转 Steam BBCode；当前章节可复制为 Markdown（供外部保存/分享）。
- **粘贴增强**：选中文字后粘贴 URL 自动包 `[url]`；粘贴网页富文本（加粗/斜体/链接/列表/表格/代码等）自动转 BBCode。
- **草稿**：按「指南 ID + 章节 ID」自动保存到 localStorage（14 天过期），刷新/误关后可一键恢复或放弃；发布前不再怕丢内容。
- **快捷键**：`Ctrl+B/I/U`、`Ctrl+K` 链接、`Ctrl+Shift+S` 剧透、`Ctrl+Alt+1/2/3` 标题、`Alt+A` AI 润色、`Ctrl+S` 先存草稿再触发页面自带保存。
- **计数**：字符数（对照 8000 提示上限变色）与 `[previewimg]` 图片数量。
- 中英文界面跟随 Steam 页面语言（`Steam_Language` Cookie）。

## 参考脚本 / 项目（致谢）

| 来源 | 借鉴内容 | 许可 |
|---|---|---|
| [NASGE — Not A Steam Guide Editor](https://github.com/JohnS3248/NASGE)（JohnS3248） | 指南所见即所得编辑、草稿持久化、图片上传与 `[previewimg]` 图库插入思路 | MIT |
| [Steam-Text-Editing-Enhancer](https://github.com/beerleexc/Steam-Text-Editing-Enhancer)（beerleexc） | BBCode 解析器、工具栏/快捷键、Markdown↔BBCode 双向转换、富文本粘贴转 BBCode、表格选择器 | MIT |
| `steam-ai-agent/steam-ai-agent.user.js` | AI 接入范式：`GM_xmlhttpRequest` + `@connect`、Bearer Key 仅存本机、模型白名单与响应解析 | 本仓 |
| `steam-showcase-uploader/steam-showcase-uploader.user.js` | 指南图片上传通道（manageguide 的 `PreviewFileUpload` 隐藏 iframe 提交、`previewid[]` 解析）、图片魔数嗅探/转换/5 MB 压缩梯度思路 | 本仓 |
| `steam-recommend-editor/steam-recommend-editor.js` | BBCode 工具栏与预览渲染、样式化对话框、表格选择器、草稿恢复、Steam 语言自适应、中英文案写法 | 本仓 |
| `scripts-tools/data-reader.js`、`scripts-tools/markdown-reader.js` | 大段文本分片/防冻结思路、安全 HTML 转义与 Markdown 处理约定 | 本仓 |
| Steam 官方指南 BBCode 语法 / `guide-bbcode.js` 预览语义 | 标签集合、`previewimg` 参数结构、YouTube 卡片与剧透渲染语义 | — |

## 验证

```bash
node steam-guide-editor/test/run-tests.mjs
```

覆盖：`node --check` 语法、脚本头署名/参考标注/纯函数区边界守卫、AI 授权与 `@connect` / Key 不入库守卫、BBCode 解析与渲染（XSS / 危险协议拦截 / 列表归组 / 表格属性 / previewimg / YouTube）、Markdown↔BBCode、previewid 提取、图片魔数嗅探与命名、AI 端点白名单 / 请求构造 / 代码围栏剥离 / 标准+SSE 响应解析（30 项离线断言，含 Prototype.js 污染 map 回归守卫）。

## 已知边界

- 指南图片上限按 2 MB 处理（与 Steam 指南图片库校验一致）；如后续 Steam 调整上限，改 `MAX_IMAGE` 一处即可。
- 已存在但非本次会话上传的 `[previewimg]` 在预览里显示为带文件名的占位卡片（Steam 不暴露由 previewid 推导图片 URL 的稳定接口）。
- HEIC 依赖浏览器原生解码能力；无法解码时会提示先转 JPG/PNG。
- 上传失败时保留原文不变，错误原因显示在子栏状态区与气泡提示中。
- AI 润色需要用户自备 API Key 并自行承担模型费用；Key 不明文出现在脚本里，清除站点数据即消失。模型偶发的措辞改动属正常 LLM 行为，标签结构由系统提示约束保留，替换前可在结果框里人工复核。
