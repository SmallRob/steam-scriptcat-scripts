# DeepSeek chat-demo 对标分析与 AI Agent 升级路线（含 v1.43.0 图片识别落地）

> 参考实现：`https://github.com/deepseek-ai/chat-demo.git`（官方静态站，无后端，浏览器直连 API）
> 目标插件：`steam-ai-agent/steam-ai-agent.user.js`（油猴 · PTW 单文件）
> 事实来源：DeepSeek 官方 API 文档（2026-11 核实） + 本仓源码实测
> 纪律：**「参考 X」永远指 X 是参考实现，本仓是另一个东西**；本文件只借鉴协议与交互范式，不搬目录结构。

---

## 一、结论先行

1. **chat-demo 最值得抄的不是 UI，是它对「DeepSeek 新 API 面」的完整利用**。
   它用的是 **Anthropic 兼容 Messages/Files API**（`POST https://api.deepseek.com/anthropic/v1/messages`），
   而不是通用的 `POST /v1/chat/completions`。原因：只有 Messages 协议能拿到
   **联网搜索 / 阅读链接 / 会话标题 / 安全拒答 / 服务端工具计数** 这一整套扩展字段。

2. **但本仓不能整体切到 Messages 协议** —— 本仓是 ReAct 单 prompt 架构（历史被文本化进一个大 prompt），
   Messages 的多轮 content-block 语义与之不兼容。**结论：留在 OCI（OpenAI 兼容）端点，把它的扩展字段按需用起来。**

3. **v1.43.0 已落地：图片识别 OCI 接口**（用户上传图片 → 模型看图 → 对话），
   走 `content` 块数组的 `image_url`，**base64 内联 + 链接直取双通道**，
   客户端预缩放到 1300px（与服务端内部缩放目标对齐 ⇒ 视觉零损失、请求体小一个量级）。

4. **顺手修掉一个真实故障源**：原预设里的 `deepseek-v4-flash` 这个 model id **官方已不存在**
   （`GET /models` 现在返回 `deepseek-flash` / `deepseek-v4-pro`），照旧配置会直接 400 `model not found`。
   同时 `deepseek-v4-pro` 的 `input_modalities` 只有 `text` —— **只有 flash 档支持图片**。

5. **下一批最值得做的三个点**（都是 OCI 原生支持、改动小、收益直接）：
   **自动会话标题**（`title:{enabled:true}`）、**`reasoning_effort` 取代现有的「仅推理」重试 hack**、
   **原生 `deepseek_web_search` 取代自研 webSearch 工具**。详见 §五。

---

## 二、chat-demo 拆解（只拆与本仓相关的部分）

### 2.1 协议选型

| | chat-demo | 本仓（改造前） |
|---|---|---|
| 端点 | `POST /anthropic/v1/messages` | `POST {cfg.apiUrl}`（默认 `/v1/chat/completions`） |
| 对话形态 | 多轮 `messages[]`，content 为块数组 | **单 prompt ReAct**：历史文本化进一个大 prompt |
| 图片 | Files API 上传 → `{type:'image', source:{type:'file', file_id}}` | 无 |
| 流式 | Anthropic 事件流（`content_block_delta` 等），`message_stop` 收尾 | OpenAI SSE（`data: {choices[0].delta}`），`[DONE]` 收尾 |
| 鉴权 | `x-api-key`（兼容 `Authorization: Bearer`） | `Authorization: Bearer` |
| 特殊头 | 引用文件时必须带 `anthropic-beta: files-api-2025-04-14` | — |

### 2.2 它的文件/图片策略（值得抄的三点）

1. **上传即引用**：`POST /v1/files`（purpose=`user_data`）→ `file_id` → 对话里 `{type:'file', file_id}`。
   好处：同一张图在多轮请求里复用，请求体只有几十字节；不受 48 MiB 内联限制；单图上限 64 MiB。
2. **图片与文档分 purpose**：图片/`user_data`、PDF·Word·PPT/`rich_layout_recognition`。
3. **服务端能力声明**：`GET /models` 会返回每个模型的 `input_modalities`（`["text","image"]`）、
   `context_window`、`effort.supported_levels`。**这比任何硬编码的「哪些模型支持视觉」都可靠。**

### 2.3 它的交互范式（可借鉴清单）

多会话 + **自动标题** / 编辑重问 / **重新生成** / **消息分支切换** / 附件上传·粘贴·拖拽 /
语音输入 + 朗读 / Markdown·代码高亮·KaTeX·Mermaid / 中英 i18n / 亮暗主题 / **ZIP 历史导入导出** /
联网搜索 + **来源引用渲染** / 阅读链接 / 停止生成 + 继续生成。

---

## 三、DeepSeek 当前 API 面（2026-11 官方文档核实）

| 端点 | 用途 | 与本仓的关系 |
|---|---|---|
| `POST /v1/chat/completions` | OCI 补全 | **本仓主通道**。扩展字段见下 |
| `POST /v1/responses` | OCI Responses | 可选，暂不接 |
| `POST /anthropic/v1/messages` | Anthropic 兼容 | chat-demo 的通道；**本仓不切**（架构不兼容） |
| `POST /v1/files` | 文件上传 | 🔜 大图复用 / PDF 解析 |
| `POST /v1/tools/ocr` | **OCR 识别** | 🔜 截图取文字，比视觉理解省 token |
| `POST /v1/tools/search` `POST /v1/tools/fetch` | 联网检索/抓取 | 🔜 可换掉自研 webSearch |
| `POST /v1/asr` `POST /v1/tts` | 语音识别/合成 | 🔜 语音输入 / 朗读 |
| `GET /models` | 模型列表 + **能力元数据** | 🔜 用于运行时探测视觉能力 |

### OCI 端点的 DeepSeek 扩展字段（**这一节是本文最有价值的部分**）

| 字段 | 作用 | 本仓现状 |
|---|---|---|
| `title: {enabled:true}` | 响应 `message.title` 自动生成会话标题 | ❌ 现在靠截断用户首句 |
| `reasoning_effort: none/low/high/max` | 思考开关与强度（默认 `high`） | ❌ 现在靠「仅推理」重试 hack |
| `thinking: {type:'enabled'/'disabled'}` | 显式思考开关 | ❌ |
| `safety_check: {level:'high'}` | 开启风控；拒答时 `message.refusal` 指出被拦的图 | ❌ |
| `annotations[]` | 联网工具的**来源引用** | ❌ 有 webSearch 无引用渲染 |
| `server_tool_calls[]` | 服务端工具调用明细（**下一轮要原样回传**） | ❌ |
| `deepseek_web_search` / `deepseek_read_url` | **原生联网工具**（可声明进 `tools`） | ❌ 自研 webSearch/webFetch |
| `latest_reminder` 角色 | 注入 `<date>,<weekday>,<location>,<platform>,<language>` | ❌ 靠提示词注入日期 |
| `usage.prompt_cache_hit/miss_tokens` | **缓存命中统计** | ❌ 只记总 token |
| `stream_options.include_usage` | 流式末尾带 usage | ❌ |
| `user_id` | KVCache 隔离与调度隔离 | ❌ |

### 模型能力矩阵（`GET /models` 实测样例）

```
deepseek-flash     input_modalities=[text, image]   ← 唯一支持图片
deepseek-v4-pro    input_modalities=[text]          ← 不支持图片
```

⚠️ 老 model id `deepseek-chat` / `deepseek-v4-flash` **已下线**，配置里还留着就会 400。

---

## 四、本仓现状 vs chat-demo 对比矩阵

| 能力 | chat-demo | steam-ai-agent（改造前） | 差距判定 |
|---|---|---|---|
| 流式回复 | ✅ | ✅ | 无差距 |
| 深度思考 | ✅ | ✅（靠 `reasoning_content` 分流） | 无差距 |
| **图片识别** | ✅ Files + Anthropic 块 | ❌ | 🔴 **大缺口** |
| **附件上传/粘贴/拖拽** | ✅ | ❌ | 🔴 大缺口 |
| **会话自动标题** | ✅ | ❌ 截断首句冒充 | 🟡 中 |
| **重新生成 / 编辑重问** | ✅ | ❌ | 🔴 大缺口 |
| **消息分支** | ✅ | ❌ | 🟡 中 |
| **联网搜索** | ✅ 原生工具 + 引用 | 🟡 自研 webSearch，无引用渲染 | 🟡 中 |
| 阅读链接 | ✅ 原生 `deepseek_read_url` | 🟡 自研 webFetch（实测成功率低） | 🟡 中 |
| 代码高亮 / KaTeX / Mermaid | ✅ | 🟡 仅 Markdown + 表格 | 🟡 中 |
| 语音输入 / 朗读 | ✅ | ❌ | 🟢 低（Steam 场景非核心） |
| 深色主题 / i18n | ✅ | ❌（固定深色 + 中文） | 🟢 低 |
| 历史导入导出 ZIP | ✅ | 🟡 有 JSON 导出 | 🟢 低 |
| 多会话 | ✅ | ✅ | 无差距 |
| 停止生成 | ✅ | ✅ | 无差距 |

**关键判断**：本仓的差异化不在「聊天应用」，而在 **Steam 数据能力**（工具面 24 个、插件缓存桥、
data-hub 个人数据资产）。所以 chat-demo 的价值 = **协议与多模态交互**，不是它的产品形态。

---

## 五、可落地的升级优化点（按性价比排序）

### ⭐ P0-1：图片识别 OCI 接口 —— ✅ v1.43.0 已落地

**需求**：用户上传图片 → 模型解析 → 继续对话。

**协议依据**（官方 图像理解 指南）：图片必须走 **content 块数组**：

```jsonc
{ "role": "user", "content": [
  { "type": "text", "text": "这张图里是什么？" },
  { "type": "image_url", "image_url": { "url": "data:image/jpeg;base64,..." } }   // 内联
  // 或 { "type": "image_url", "image_url": { "url": "https://..." } }            // 外部 URL
  // 或 { "type": "file", "file_id": "file-api-..." }                             // Files API
]}
```

**本仓的实现要点（都是踩过才知道的）**：

1. **客户端预缩放到 1300px 长边**。服务端本来就会把图缩到 ~1300×1300 总像素再送模型（每图 token 上限 1024），
   提前缩放 = **视觉零损失 + 请求体小一个量级**。不缩的话一张手机原图 base64 能到 3~5 MB。
2. **base64 与链接双通道**：
   - 本地文件 / 拖拽 / 粘贴 → 浏览器内 canvas 缩放 → base64 内联（**不产生网络上传**，也不依赖厂商专有接口，任意 OCI 厂商都能用）；
   - 图片链接（Steam CDN、用户粘贴）→ **服务端直取**，零上传字节，且历史可长期复用。
   - ⚠️ 不要试图把 Steam 页面上已有的 `<img>` 转 base64：Steam CDN 不发 CORS 头，canvas 会被污染。
     **页面图片一律走 URL 直传。**
3. **每轮迭代都要带图**。本仓 ReAct 是无状态多轮：第 2 轮是**全新请求**，若不带图模型立刻失明。
4. **token 估算必须剔除 base64**。一张图的 base64 约 20 万字符，当文本算会把统计撑成几万个假 token。
   图片按服务端规则计：**每图上限 1024 token**。
5. **历史落盘只存缩略图**（长边 200px JPEG），base64 全量只活在内存。单条消息缩略图预算 60 KB，
   防止多图会话撑爆 GM 存储（会话上限 30×200 条）。
6. **模型能力判定分三档**：预设显式标记 > 已知 id 表 > 启发式。
   **只拦「确定不支持」的**（`deepseek-v4-pro`），**不确定的一律放行**——
   误拦截的代价（用户没法用图）远大于误放行（API 返回 400，我们再翻译成可操作提示）。
7. **detail 字段默认不下发**。`detail: 'auto'` 与不传等价，但部分厂商对未知字段直接 400；
   只有用户显式选「低」时才下发 `detail:'low'`（服务端缩到 512×512，更快更省 token）。

---

### ⭐ P0-2：自动会话标题（`title:{enabled:true}`）—— 🔜 建议下一版做

**动机**：现在 `ConversationManager.addMessage` 用 `content.slice(0,30)` 当标题，
用户第一句是「你好」就会得到标题「你好」，30 个会话后历史面板全是垃圾。

**改动**：请求里加 `title:{enabled:true}` → 响应 `message.title` / 流式最后一个 chunk 的 `delta.title`。
拿到就回写 `conv.title`。

**注意**：`title` 是 **DeepSeek 扩展字段**（非 OpenAI 标准），发给 OpenAI/Gemini 可能被拒 ⇒ **必须按 host 判定**，
只在 `*.deepseek.com` 时下发。改动量约 20 行，收益立竿见影。

---

### ⭐ P0-3：`reasoning_effort` 取代「仅推理」重试 hack —— 🔜 建议下一版做

**动机**：本仓现在有一段"模型只吐 `reasoning_content` 不吐正文 ⇒ 透明重试一次"的兜底
（`callAiChat` 的 `reqRetried` 逻辑 + `isReasoningOnly` 错误）。这是**用重试掩盖参数缺失**。

**正解**：`reasoning_effort` 直接控制（`none` 关闭思考 / `low`/`high`/`max` 强度）。
工具调用轮用 `low`、最终回答轮用 `high`，**从根上消除「思考但不产出」这一类失败**，
也省掉一次重试的 token。

**注意**：思考模式下 `tool_choice: required` 与指定具体 tool 会 400；`top_p`/`temperature` 在思考模式下不生效。
本仓 ReAct 依赖原生 tool 调用 ⇒ **需要把思考模式与工具调用轮的兼容性测清楚**再上。

---

### 🔶 P1-1：OCR 端点（`POST /v1/tools/ocr`）—— 🔜

Steam 场景高频需求是**「这张截图里写了什么」**（成就列表、错误提示、活动公告截图）。
视觉理解能读，但那是「理解」；OCR 是「取字」，**更准、更省、不会幻觉**。

- `purpose=text_recognition`（不含图片的文档直接抽字）/ `rich_layout_recognition`（图文混排逐页识别）
- 响应 `pages[].text` + `finish_reason`（`length` 表示该页被截断，**必须如实告诉用户**）
- 文件不入 Files API，识别完即走

**建议**：做成工具（`ocrImage`），与视觉识别并存 —— 让模型自己选：问「写了什么」走 OCR，问「这是什么」走视觉。

---

### 🔶 P1-2：原生联网工具 + 引用渲染 —— 🔜

**动机**：本仓自研 `webSearch`/`webFetch` 绕 DeepSeek `/v1/tools/*`（`getWebToolsConfig`），
实测 webFetch 成功率很低（README 里 ReAct 规则 17 已承认这点）。
官方原生工具 `deepseek_web_search` / `deepseek_read_url` **直接声明进 `tools`**，
且返回 `annotations`（引用）与 `server_tool_calls`（明细）。

**改动**：
1. 在 `ToolRegistry.toOpenAITools()` 里按 host 追加这两个原生工具；
2. 渲染 `annotations` 成可点击的来源角标（chat-demo 的 `CitationLink` / `SearchPanel` 可参考）；
3. **服务端工具调用块必须在下一轮原样回传**（官方要求），否则上下文断链。

⚠️ 风险：原生工具与本仓自研工具**双通道并存**会让模型二选一、行为不可预测。
建议做法是**按 host 切换**（DeepSeek host 用原生，其余用自研），而不是同时提供。

---

### 🔶 P1-3：Files API（大图复用 / PDF 解析）—— 🔜

- 上传一次 → `file_id` → 之后每轮只发几十字节，**彻底解决「多轮重发 base64」的带宽问题**；
- 支持 PDF/Word/PPT（`rich_layout_recognition`）⇒ **可以直接把游戏手册 PDF 丢进对话问细节**；
- 代价：占账号配额（25 GiB / 10000 文件），**必须提供删除入口**（`DELETE /v1/files/{id}`）。

本仓 v1.43.0 已把图片缩到 1300px，内联成本可接受 ⇒ **Files API 优先级低于 P1-1/P1-2**，但它是「长文档问答」的前置。

---

### 🔶 P1-4：重新生成 / 编辑重问 / 消息分支 —— 🔜

chat-demo 最有价值的交互能力，本仓完全没有。

- **重新生成**：保留同一提问，重跑一轮（对 AI 答案不满意时的第一需求）；
- **编辑重问**：改用户消息后，从该点重新分支；
- **消息分支**：同一提问的多次生成并存，可来回切换。

**本仓的特殊约束**：ReAct 历史是**文本化**的，分支需要把「某条消息之后的原文」重新灌回 prompt ⇒
比普通 chat 实现难，但**数据结构上是可行的**（`conv.messages` 已是数组，只需加 `parentId` 与分支表）。

---

### 🔵 P2：语音输入 / 朗读（`/v1/asr`、`/v1/tts`）—— 🔜 可选

Steam 页面场景下语音输入价值一般，但「读出这条成就说明」对无障碍场景有真实价值。

### 🔵 P2：`latest_reminder` 注入日期/位置/语言 —— 🔜 小成本

现在日期靠提示词拼，`latest_reminder` 是官方字段（`<date>,<weekday>,<location>,<platform>,<language>`），
**必须紧挨着放在它所属的 user 消息之前**，放错位置 400。本仓历史是拼成单 prompt 的 ⇒ 需要在拼 prompt 时插入。

### 🔵 P2：缓存命中 token 统计 —— 🔜 小成本

`usage.prompt_cache_hit_tokens` / `prompt_cache_miss_tokens` 能让「这个长提示词为什么这么贵」可见。
本仓 `TokenStatsManager` 现在只有总量，加两个字段即可。

---

## 六、明确不要抄的部分

| chat-demo 做法 | 不抄的原因 |
|---|---|
| 整体切 Anthropic Messages 协议 | 本仓 ReAct 单 prompt 架构与之不兼容，改协议 = 重写对话层 |
| React + rspack + pnpm 工程化 | 本仓是单文件油猴脚本，产物形态不同 |
| IndexedDB 存全部会话与附件 | 本仓用 GM 存储 + 内存缓存；GM 配额与 IndexedDB 行为不同 |
| 服务端 Tools（`mcp_servers`） | 官方明确「会被忽略」，纯摆设 |
| `container` / `service_tier` / `top_k` | 官方明确「会被忽略」 |
| 移动端频谱动画、亮暗主题切换 | Steam 页面自带主题，收益低 |
| 聊天历史 ZIP 导入导出 | 本仓已有 JSON 导出，ZIP 是低频需求 |

---

## 七、v1.43.0 实施结果

### 7.1 改了什么

| 层 | 改动 |
|---|---|
| 配置 | `CONFIG.VISION_*`（最大张数 4 / 缩放边长 1300 / 缩略图边长 200 / 质量档位） |
| 模型预设 | `deepseek-v4-flash` → **`deepseek-flash`**（官方现行 id）；标注 `vision: true`；`gpt-4o/gpt-4o-mini` 同样标注 |
| 失效 id 迁移 | `MODEL_ID_MIGRATIONS`：`deepseek-chat`/`deepseek-v4-flash` → `deepseek-flash`，加载时自动改写用户老配置 |
| 新模块 | `VisionSupport`（能力判定 / 缩放 / base64+URL 双通道 / content block 构建 / 落盘白名单）、`VisionAttachments`（待发附件）、`VisionImageCache`（会话内 base64 缓存） |
| 调用链 | `callAiChat` 支持 `opts.imageBlocks`（content 块数组）；token 估算剔除 base64 + 图片按 1024/张 计 |
| ReAct 循环 | `runAgentLoop(..., images)`：**每轮迭代都带图**；提示词声明「本轮附加了 N 张图片」 |
| 发送链路 | `handleSend`：视觉能力拦截（确定不支持才拦）→ 存图 → 下发 → 清空附件 |
| 追问支持 | `collectPrevVisionImages()`：下一轮自动带上「上一条带图消息」的图（内存优先，链接图跨刷新可用） |
| UI | 附件条（缩略图 + 移除）、图片按钮、链接插入行、细节档位开关、拖拽遮罩、粘贴捕获 |
| 渲染 | 用户气泡内显示图片（正文仍走文本节点，图片走白名单校验后的 HTML） |
| 报错 | `explainVisionError()`：模型拒绝图片时翻译成「请切换到支持视觉的模型」，而不是甩 400 原文 |

### 7.2 测试与回归结果

**新增 35 条断言**（`test/agent-runtime.test.js` 的 `v1.43.0 多模态图片输入` 段），覆盖：

- 视觉能力判定（预设 / 已知 id / 启发式 / 未知放行 / 确定不支持才拦）
- content block 形状（`image_url` / `detail` 只在 low 时下发 / 空列表）
- 链接通道校验（非 http 拒绝 / 超 8192 字符拒绝）
- 落盘白名单（拒 `javascript:` / 拒非图片 data URL / 拒超长）
- 落盘瘦身（不存 base64 全量 / 单条消息缩略图预算）
- token 估算剔除 base64（20 万字符 → 不计入）+ 图片 1024/张
- **端到端请求体实锤**：捕获真实请求体，断言 user 消息是内容块数组且含 `image_url`
- **多轮迭代每轮都带图**（`aiBodies.every(...)`）
- 模型拒绝图片 → 可操作提示；非图片错误不误报

**变异验证**（按仓库纪律，故意注入违规确认守卫变红）：

| 变异 | 结果 |
|---|---|
| M1 `callAiChat` 不下发 `imageBlocks` | ✅ 对应断言变红，且仅 1 条 vision 失败 |
| M2 `runAgentLoop` 只在第一轮带图 | ✅ 对应断言变红，且仅 1 条 vision 失败 |
| M3 token 估算不再剔除 base64 | ✅ 对应断言变红，且仅 1 条 vision 失败 |

**真实浏览器 canvas 测试**（`test/vision-canvas.browser.test.js`，13 项，全绿）：
node 沙箱没有 canvas，**`processFile` 的缩放路径是唯一没有单测兜底的一段**，
所以单独用 CDP 驱动本机 Chrome headless 跑（从真实脚本里切 `VisionSupport` 实现，避免测与实现漂移）。
它当场抓出一个真缺陷：

> ⚠️ **源文件闸门设错了层级**。初版把 `VISION_MAX_SOURCE_BYTES` 设成 12 MB，
> 真机实测「3000×2000 高熵 PNG 照片 ≈ 19.7 MB」**被直接误杀**（用户根本传不进来）。
> 根因：**该管的是缩放后的体积，不是源文件体积** —— 缩放后 base64 只有 722 KB。
> 已改为 **32 MiB（对齐服务端单图限制）**，报错文案也加了「可先转成 JPG 再试」。

真机实测体积（高熵随机噪声 = 最坏情况，真实照片 JPEG 压得更好）：

| 输入 | 源文件 | 缩放后 base64 | 占比 |
|---|---|---|---|
| 3000×2000 PNG（高熵） | 19.7 MB | 722 KB | **3.6%** |
| 3000×2000 JPEG | 5.0 MB | 686 KB | **13.4%** |

其余覆盖：缩放后长边精确 1300、输出是合法 jpeg base64、缩略图长边 ≤200、
**透明底转 JPEG 后是白底而不是黑底**（canvas 先铺白再 drawImage）、小图不放大、
非图片类型被拒、超过 32 MiB 被拒、GIF 取首帧可解码。

**全量回归**：`agent-runtime` 307 PASS（基线 272 + 新增 35），
`vision-canvas.browser` 13 PASS，其余 8 个测试脚本 PASS/FAIL 数与 HEAD 基线**逐项一致**。

> ⚠️ **诚实边界**：`agent-runtime` / `bridge-contract` / `bridge-writers` / `cross-domain-library`
> 这 4 个脚本有 5+2+1+2 条失败，**在本次改动前的 HEAD 上完全相同**（已用 `git stash` 取基线逐项比对）——
> 它们依赖本机的远程 data-hub 会话、宿主插件桥缓存与 IndexedDB 环境，不是本次回归。
> 真实网络路径（DeepSeek 图片识别）**未做线上实测**（本机无 DS Key），协议形状以官方文档 + 请求体断言为准。
---

## 八、下一步建议（按投入产出）

1. **P0-2 自动标题** —— 20 行，零风险，立刻改善历史面板。
2. **P0-3 `reasoning_effort`** —— 删掉重试 hack，省一次重试的 token。
3. **P1-1 OCR 工具** —— 与图片识别互补，Steam 截图场景高频。
4. **P1-4 重新生成 / 编辑重问** —— 用户体验缺口最大的交互能力。
5. **P1-2 原生联网 + 引用渲染** —— 需按 host 切换双通道，改造面较大。
