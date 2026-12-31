# Steam AI Agent v1.29.0 · 技能库、结论回灌与身份层

> 对应本轮（第五轮）两件事：
> ① **agent 自己也有 skills** —— 通过 `@resource` 引用技能文件，必要时才读取；
> ② **高级能力通道接 data-hub** —— agent 把算出来的结论通过服务上报，幂等回灌进数据库。
>
> **v1.28.0 追加**：`pushObservation` —— 把**游玩时长明细 + 关键指标**也一并上报（见 §5）。
>
> 设计文档见 `../docs/private-database-design.md §4.11`（推送通道）与 `§4.12`（技能库）。

---

## 1. 技能库（`readSkill`）

### 1.1 技能是什么

技能 = 一份「**遇到这类问题该怎么用工具**」的操作手册。它给的是：

- **意图路由**：用户问法 → 该用哪个工具/命令
- **口径纪律**：哪些指标不能折算成 0、价格是不是 proxy、缺失怎么办
- **交付路径**：结论要落成什么形态（报告 / 图表 / 回灌）

它**不给事实**。事实仍然必须靠工具查。

### 1.2 单一事实来源

```
data-hub/skills/hub-skill/SKILL.md        ← 唯一手写的地方
        │
        ├─ data-hub 解析（src/skills.js）
        │     → GET /skills      索引（小节标题，无正文）
        │     → GET /skills/:id  全文（含 content 与每节 body）
        │
        └─ node steam-ai-agent/scripts/build-skills.js
              → script_libs/saa-skills.json   CDN 分发副本（纯数据）
              → script_libs/saa-skills.lib.js  JS 包装（window.SAASkills）
```

副本由**同一个解析器**生成，所以 CDN 副本与本机服务返回的内容永远一致。
`node steam-ai-agent/scripts/build-skills.js --check` 做漂移校验（CI 用）。

> ⚠️ **改了 `SKILL.md` 一定要重新生成副本**，否则 CDN 兜底读到的是旧版。

### 1.3 三级取用降级

`readSkill` 按此顺序取技能，**任一级失败自动降级**：

| 级别 | 来源 | 特点 |
|---|---|---|
| ① | 本机 data-hub `/skills` + `/skills/:id` | 最新、与本机 schema 一致 |
| ② | `@resource saaSkills`（CDN 纯 JSON） | 没装 data-hub 时的兜底；**不执行远程代码** |
| ③ | 内置最小索引 | 连 CDN 都没有时，至少让模型知道有哪些技能 |

降级到 ③ 时**读正文会明确报错**（「正文暂时取不到」），不返回空白冒充成功。

> `@resource` 声明在 userscript 头部，指向公开仓 `steamplus-kit/steam-namespace` 的
> `data/saa-skills.json`（**已发布**：raw 与 jsDelivr 双源实测 200，且与本地源**字节一致**）。
>
> 该资源取不到时**脚本照常运行**（这是选 `@resource` 而不是 `@require` 的原因：
> `@require` 404 会让整个脚本加载失败）—— 已有内置最小索引兜底。
>
> 发布时的纪律：`saa-skills.json` 是**生成物**，不要手改。改技能请改
> `data-hub/skills/*/SKILL.md` → 跑 `build-skills.js` 重新生成 → 覆盖分发仓的
> `data/saa-skills.json`。`note` 字段（说明来源与同步流程）写在生成器里，
> 手改会在下次重新生成时丢失。

### 1.4 用法

| 调用 | 效果 |
|---|---|
| `readSkill()` | 列出全部技能（id / 标题 / 摘要 / 小节列表 / 相关工具） |
| `readSkill(name)` | 读技能全文（`content` + 小节列表） |
| `readSkill(name, section)` | 只读某一个小节 |
| `readSkill(query)` | 全文检索，返回命中片段 |

### 1.5 ⚠️ 索引里没有正文

`GET /skills` 返回的是**索引**：有小节的 `id/title/chars`，**没有 `body`**。
要读正文必须再取 `GET /skills/:id`。拿到索引就当全文用，会得到「小节存在但内容为空」的假象。

### 1.6 ⚠️ 正文有回灌预算

工具结果上限是 `TOOL_RESULT_MAX_CHARS = 12000`。技能正文可能十几 KB
（`hub-skill` 约 10.7 KB），整份塞进去会被 `truncateToolResult` 截成**一坨带引号的 JSON 残骸**。

所以 `readSkill` 自己管预算：`SKILL_CONTENT_MAX_CHARS = 6000`。

- 超预算 → `content` 截断到 6000 字符，同时回 `contentChars`（总长）、`truncated: true`
  与 `hint`（告诉你可以按 `section` 精确读哪一节）。
- **不假装读全了** —— 这是「缺失 ≠ 0」纪律在工具层的同一条原则。
- 拿到小节清单（`sections`）后，需要哪节就用 `section` 参数单独取。

---

## 2. 玩家画像（`localDbProfile`）

走 data-hub 的 `/profile` 与 `/report`，直接取**已按统一口径算好**的画像，
不要自己用 `searchLocalDb` 拼凑。

| `format` | 返回 |
|---|---|
| `json`（默认） | 结构化画像：未开封率 / 时长阶梯 / 清灰倒计时 / 被冷落的神作 / 最亏最值 / 每小时价值 / 人格称号+稀有度 |
| `markdown` | 可读的 Markdown 报告正文（模型能直接读） |
| `html` | 报告的**落盘路径**（完整版含内联 SVG 图表、零外链）+ 结构化画像 |

### 2.1 为什么 HTML 报告给路径而不是全文

HTML 报告是**给人看**的（内联 SVG 图表、零外链），体积远大于工具结果上限
（`TOOL_RESULT_MAX_CHARS = 12000`）。整份塞进模型上下文会被截断成无意义的 JSON 片段，
所以：服务端 `?save=1` 落盘 → 工具回 `savedPath` + 体积 → 模型依据 `profile` 字段解读。
用户要「看报告」时，给他那个路径。

### 2.2 三条解读纪律（与技能文件同源）

1. **先看 `data.library.durationEvidence`**：为 `missing` 时，正确回答是
   「库里没有游玩时长数据，算不了」，**不是**「你 100% 没打开过」。
2. **价格类指标是 proxy**：`app.price_cny` 是当前折后价，不是实付价。
3. **好评率只覆盖部分游戏**：任何「好评榜」都要带覆盖率。

---

## 3. 结论回灌（`pushInsight`）

把 agent 算出来的**结论**回灌到本机 data-hub，落进 `insight` / `analysis_*` 表 ——
成为可复算、可追溯的库资产，而不是只留在聊天记录里。

### 3.1 幂等键 = 内容指纹

工具按 `title + message + appid` 算出 `runId = ai.insight:<steamid>:<hash8>`：

- **同样内容重复上报** → 同样的 `runId` → **不增长行数**（服务端先删后插）
- **换措辞** → 新的 `runId` → 被当成新结论

所以同一结论的措辞要尽量稳定。

### 3.2 只报结论

| 报 | 不报 |
|---|---|
| 「某厂商集中度偏高」这类有依据、可复用的判断 | 过程性废话、对话内容 |
| 本次算出的数值指标（`metrics`） | 缓存快照（走 `imports/` JSONL 投递区） |

没有结论就别调这个工具（会直接报错拒绝）。

### 3.3 服务端纪律

- `runId` 只允许以 `ai.` / `agent.` 开头 —— 内置分析的命名空间服务端直接拒绝，
  外部上报**覆盖不了**内置结论。
- 闸门：条目 ≤100 / 标题 ≤200 字 / 正文 ≤4000 字 / 指标 ≤200 个 / 频率 30 次·分钟。
- `insight` 追加两列 `source`（上报方）+ `agent_version`，与内置结论可区分。

---

## 4. Prompt 路由规则（v1.27.0 新增 25~27 条）

| 规则 | 内容 |
|---|---|
| 25 | **复杂多步任务先调 `readSkill`** 读操作技能库，拿到意图路由与口径纪律后再按路由调工具 |
| 26 | **画像类问题优先 `localDbProfile`**，不要自己用 `searchLocalDb` 拼凑画像；必看 `durationEvidence` |
| 27 | 分析出有依据、可复用的结论后，**用 `pushInsight` 回灌**；只报结论，措辞保持稳定 |

---

## 5. 观测上报（`pushObservation`，v1.28.0）

把**数据本身**（不只是结论）回灌到本机 data-hub：游玩时长明细 + 关键指标。

### 5.1 数据来源是 Steam 官方 API

`pushObservation` 调 `IPlayerService/GetOwnedGames`，取 `playtime_forever` /
`playtime_2weeks` 的**原始分钟**：

- **零精度损失**（不经「小时」换算）
- **能补上库里的缺口** —— 真实库 `playtime_2weeks` 覆盖率为 0%，这里能补
- **「未知」不会被折算成 0** —— 官方给了才算数

也就是说**浏览器端成为数据源之一**，而不只是库的消费者。

### 5.2 三层落库与两道护栏

| 层 | 目标表 | 内容 | 何时写 |
|---|---|---|---|
| ① | `analysis_app` | 逐游戏时长明细 | 总是写 |
| ② | `library_metric_daily` | 账号级聚合指标 | 只更新 agent 提供的列（不冲列） |
| ③ | `owned_game` | 新时长快照 | **仅 `scope=full` 且过护栏** |

护栏（服务端强制，因为 `v_owned_latest` 取的是 `MAX(captured_at)` 那批行，
部分数据写进去会顶掉真实全量快照）：

- **规模**：观测条目数 ≥ 库内该账号已有快照的游戏数
- **时效**：观测时刻 > 库内该账号 `MAX(captured_at)`

不通过**不是错误** —— 观测仍完整落进 ①②，只是事实表不刷新，
返回里给 `facts.applied=false` + `facts.reason`。
**这时要把降级原因如实告诉用户，不能谎称已更新。**

### 5.3 用法

| 参数 | 说明 |
|---|---|
| `scope` | `partial`（默认，安全）/ `full`（尝试刷新事实表） |
| `includeProfile` | 是否顺带上报画像级标量（走 `metrics` → `analysis_result`），默认 true |
| `dryRun` | 只预览不落库 |

---

## 6. 身份层（v1.29.0）

「你是如何区分不同用户的？」—— 在库里是**三层**，agent 侧对应三个动作。

### 6.1 三层身份

| 层 | 标识 | 谁产生 | agent 侧动作 |
|---|---|---|---|
| owner（库的主人） | `meta.hub_owner` | data-hub 自动生成 | 上报时带上，服务端据此拒绝「推错库」 |
| subject（库内 Steam 账号） | `steamid` | 库内账号清单 | 选一个明确的账号来查/写 |
| actor（请求发起方） | `client@instance#identity` | agent 生成 | 声明「是谁在调、认得出谁」 |

### 6.2 未登录 Steam 时的身份解析（降级路径）

`localDbProfile` / `pushInsight` / `pushObservation` 共用 `pcHubResolveIdentity()`，
优先级固定：

1. 显式参数 `steamid` → `identitySource=param`，`identified`
2. 设置里配置的 SteamID → `settings`，`identified`
3. 浏览器登录态（`steamLoginSecure` cookie / 页面注入的 `g_steamID`）→ `cookie`，`identified`
4. **库主账号回退**（读 `GET /accounts` 的 `primary`）→ `library-primary`，**`unidentified`**
5. 都没有 → 明确报错 + 可操作指引（配置 SteamID 或直接给出账号）

第 4 级的关键前提：**`GetOwnedGames` 是公开 API**（只需 API Key，不需要浏览器登录态），
所以回退到库主账号后 `pushObservation` 照样能拉到官方时长。

第 4/5 级都会带 `identityNote` —— **必须转达**，不能悄悄把兜底结果当成「用户本人」。

### 6.3 actor 段

```json
{ "client": "steam-ai-agent", "instance": "a3f9c2",
  "identity": "identified", "identitySource": "cookie" }
```

- `instance` 持久化在 GM 存储（`sa_agent_instance`）—— 区分「哪个客户端实例在调」。
- 服务端落库成 `insight.actor = steam-ai-agent@a3f9c2#identified(cookie)`。
- 服务端另校验 `owner`：与 `meta.hub_owner` 不符 → `E_PUSH_OWNER`，一条数据都不写。

### 6.4 全库口径 vs 单人口径

- `searchLocalDb` 的 `scope=all` / `scope=mine` 是**全库口径**（mine = 库内任何人拥有）。
- 工具返回值里的 `library.accountCount` / `library.primary` 告诉模型库里有几个账号。
- 用户问「我的」而库里有多个账号时，按 prompt 规则 29 提示确认，或用 `localDbProfile` 按账号查。

---

## 7. 自检清单

改动本插件的 skill / push 相关行为后，依次确认：

```powershell
node --check steam-ai-agent/steam-ai-agent.user.js          # 语法
node --test steam-ai-agent/test/agent-runtime.test.js       # 工具面与降级
node steam-ai-agent/scripts/build-skills.js                 # 重新生成 CDN 副本
node steam-ai-agent/scripts/build-skills.js --check         # 漂移校验
node --test data-hub/test/*.test.js                         # data-hub 侧回归
```

端到端（需先 `node bin/hub.js serve`）：

```powershell
node bin/hubq.js skills                                     # 技能索引
node bin/hubq.js skills hub-skill                           # 技能全文
node bin/hubq.js --local push C:/tmp/insight.json           # 上报（幂等）
```
