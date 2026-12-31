# steam-local-clients · 本地脚本（直连自己的 data-hub）

> 这一类脚本的共同点：**跑在你自己的浏览器里，但数据落在你自己的库里**。
> 它们不是「再做一个 Steam 增强」，而是**你个人数据资产的读写入口** ——
> 读走 `GET /notes` 这类查询端点，写走 `POST /ingest/:table` 这类摄入端点。
>
> 📄 收藏夹域的完整设计（真实数据结构 / filterSpec 槽位语义 / 写回协议 / 与
> data-hub 的分工）见 [`docs/steam-collections-pipeline.md`](../../docs/steam-collections-pipeline.md)。

```
┌─ 本仓（私有 · 源码 + 单测）────────────────────────────────┐
│  steam-local-clients/                                       │
│    ├── steam-notes-manager/   ← 本地脚本（油猴）              │
│    │     └── test/            ← 纯逻辑单测 + 端到端 + 预览页  │
│    └── README.md              ← 本文件：这一类脚本的约定       │
└─────────────────────────────────────────────────────────────┘
         │  GM_xmlhttpRequest（绕开 CORS）
         ▼
┌─ data-hub（本地 daemon · SQLite + FTS5）────────────────────┐
│  GET  /notes?q=…            读（查询端点）                   │
│  POST /ingest/steam_note    写（投递区摄入端点，JSONL）        │
└─────────────────────────────────────────────────────────────┘
         ▲
         │  同步源（读本机文件 / 抓公开接口）
┌─ 数据来源 ─────────────────────────────────────────────────┐
│  Steam 客户端本地文件 / Steam 公开接口 / 其它脚本的回传        │
└─────────────────────────────────────────────────────────────┘
```

---

## 0. 为什么要有这个文件夹

以前「本地脚本回传数据」这件事散落在各个插件里（`hub-relay.lib.js` 管的是
**观测数据回流**：价格、成就、好友…），但**用户自己产生的数据**（笔记、
清单、标签、评分）没有归属 —— 各自为战，鉴权、端点解析、错误处理各写一遍。

这一类脚本统一放这里，共用同一套约定：

| 约定 | 做法 |
|---|---|
| 端点 | 三级回落：用户设置 → 远程 `hub-endpoint.json` → 内置常量 |
| 鉴权 | 三档：seal（设备签名会话）→ 手动 token → 明确报错，绝不静默失败 |
| 传输 | **必须** `GM_xmlhttpRequest`（见下） |
| 代码结构 | `Core`（纯逻辑，可单测）/ `Hub`（网络）/ `UI`（DOM）三段分离 |
| 测试 | 纯逻辑单测 + 端到端（真起 hub）+ 预览页（截图自查） |
| 写库 | 只能走 `POST /ingest/:table`（JSONL），**不要**自己造端点 |

---

## 1. ★ 为什么必须用 GM_xmlhttpRequest

data-hub 的 CORS 预检返回的是：

```
access-control-allow-origin: null
```

`null` 只对**本地工具**（file:// 页面、无 origin 的请求）有效。
在 `steamcommunity.com` 的页面里用 `fetch('http://127.0.0.1:18777/notes')`，
浏览器会因为响应头不匹配而**直接拦掉**（连报错都轮不到脚本手里）。

油猴的 `GM_xmlhttpRequest` 是特权请求，不受 CORS 约束 —— 这是唯一能用的通道。

公网端点 `https://hub.leansoftx.com` 经 nginx 反代到本机生产 hub，
所以脚本侧不需要连 `127.0.0.1`（`127.0.0.1:18777` 只是服务器本地调试地址，
**发布物一律不许用**）。

---

## 2. 鉴权三档

| 档 | 凭据 | 适用 | 怎么拿 |
|---|---|---|---|
| ① seal | 设备密封凭据 | 正式发布给别人的脚本 | 发布机跑 `hub auth seal --release=… --token=…`，把密文嵌进脚本 |
| ② token | hub 本地 token | **本地自用（默认走这条）** | `hub` 侧 `<dataDir>/token` |
| ③ Steam 绑定 | 无 | hub 开了远程托管模式时 | `SAAAuth.loginWithSteam()`，用户点一次 Steam 登录 |

脚本侧的处理原则：

- 有 seal → 走 `SAAAuth.request()`（自带 challenge / activate / refresh / 设备签名）
- 没 seal 但有 token → `Authorization: Bearer <token>`
- 都没有 → **抛 `E_NO_CREDENTIAL`**，面板上明确提示怎么连，**绝不静默失败**

> seal 走的是**设备签名会话**，签名载荷是
> `SAA-REQ-V1\n{METHOD}\n{path+query}\n{ts}\n{sha256hex(body)}`，
> 且 path 必须与**实际发出的那串**逐字节相同 ——
> 所以 `path+query` 的构造与编码方式不能随手换（用 `encodeURIComponent`，
> 它把空格编成 `%20` 而不是 `+`）。

---

## 3. 写库：只用摄入端点

写数据走 hub 已有的**投递区摄入端点**：

```
POST /ingest/<table>
Content-Type: text/plain
Authorization: Bearer <token>

{"表名字段": …}
{"表名字段": …}
```

（JSONL，一行一条。目标表必须在 `ingest.js` 的 `JSONL_TARGETS` 白名单里。）

**为什么不给脚本开专用写端点**：
① 摄入端点已有幂等（`INSERT OR REPLACE` + 唯一键）、单位归一、坏行跳过；
② 新开端点就要重新实现一遍这四件事，且大概率实现得不一样；
③ 摄入端点后面统一挂了写闸门（`WRITE_GATE`），队列满时返回 429 而不是把内存撑爆。

> ⚠️ 通用摄入路径**不写 FTS** —— 所以摄入完某个带全文索引的表，
> 必须显式补一次索引重建（data-hub 侧 `ingest.js` 的 `afterIngest()` → `db.rebuildNoteFts()`）。
> 漏了这步的症状是「导入成功、库里明明有行、但一条都搜不到」。

---

## 4. ★ 写入的数据不会被同步源吃掉（origin 约定）

hub 里的数据分两类，**必须用 origin 列分开**：

| origin | 谁写的 | 同步源管不管 |
|---|---|---|
| `client` | 从客户端文件 / 公开接口**镜像**来的 | 管（更新 + 清理） |
| `hub` | 本地脚本**写入**的 | **不管**（不覆盖、不清理） |

不分开会怎样：同步源的清理语义是「客户端文件里没有这条 = 用户删了它」。
本地脚本写的笔记在客户端文件里当然没有 → 下一轮同步**全部清掉**，用户的笔记无声消失。

所以约定：

- 脚本写库时**必须显式带 `origin: 'hub'`**
- 脚本改一条 `origin='client'` 的笔记时，**改完也要写成 `origin='hub'`**
  （否则下一轮同步会用客户端版本盖掉你的修改）

---

## 5. 脚本清单

| 脚本 | 目录 | 干什么 | 状态 |
|---|---|---|---|
| Steam 笔记管理器 | `steam-notes-manager/` | 读 Steam 游戏笔记（中文全文检索、按游戏分组）、新建/编辑、**回写 Steam**、导出 JSON/Markdown/CSV | ✅ 可用 |
| Steam 收藏夹管理器 | `steam-collection-manager/` | 读 Steam 官方收藏夹（本地 Steam 云收藏的镜像）、看每个夹里的游戏、新建/改名/删除、导出 JSON/CSV | ✅ 可用 |

### steam-notes-manager · 速览

- **读**：`GET /notes?q=&appid=&steamid3=&origin=&limit=&offset=`
- **写**：`POST /ingest/steam_note`（JSONL）
- **回写 Steam**：`POST /notes/writeback`（把 `origin='hub'` 的合并回客户端本地文件）
- **鉴权**：设置面板里填 hub token（本地自用最省事），或填 seal
- **界面**：右下角悬浮入口 → 暗色玻璃面板
- **测试**：`node --test steam-local-clients/steam-notes-manager/test/*.test.js`
  （11 例纯逻辑 + 3 例端到端）
- **预览**：`steam-notes-manager/test/preview.html`（跑的是生产脚本本体，
  只有 hub 请求换成假数据 —— 直接用浏览器打开即可看界面）

### steam-collection-manager · 速览

- **读**：`GET /collections?q=&steamid=&limit=&offset=&includeRemoved=`
- **写**：`POST /ingest/collection` + `POST /ingest/collection_game`（JSONL）
- **鉴权**：同 notes（token 优先，seal 备选）
- **界面**：右下角悬浮入口 → 暗色玻璃面板；原生夹（`favorite`/`hidden`/`from-tag-*`）只读
- **测试**：`node --test steam-local-clients/steam-collection-manager/test/*.test.js`
  （16 例纯逻辑 + 2 例端到端）
- **预览**：`steam-collection-manager/test/preview.html`

> ⚠️ Steam 官方收藏夹**没有 Web API**（实测 `ISteamUser/GetCollectionList` /
> `AddToCollection` / `GetCollectedApps` 三个方法全部
> "Method not found in interface 'ISteamUser'"，`ICollectionService/*` 全部 404）。
> 真源是客户端本地文件
> `<Steam>/userdata/<steamid3>/config/cloudstorage/cloud-storage-namespace-1.json`
> 里的 `user-collections.*` 条目。hub 的 **steamdata-catalog 源 §⑦** 读它 →
> 脚本经 HTTP 读 hub。**浏览器永远碰不到本机文件。**
>
> ★ 写库时**必须显式带 `source='hub'`**：同步源的清理语义是「客户端文件里没有这条 =
> 用户删了它」，本脚本新建的收藏夹在客户端文件里当然没有 → 下一轮同步会全部清掉。
> 这与 notes 域的 `origin='hub'` 是同一条约定。
>
> ★ 摄入端点是 `INSERT OR REPLACE`（按主键 upsert），**不会**删掉没推的行 ——
> 移除游戏必须显式推 `is_removed=1`，删整个夹必须把它的每个游戏都推 `is_removed=1`。
>
> 写回 Steam 客户端：本脚本写的夹只在库里。回写要改本地
> `cloud-storage-namespace-1.json`，走 data-hub 的 `hub collections apply`
> （只增不删、原生夹只读、备份 + 原子写 + 同用户校验）。

> ⚠️ Steam 笔记**没有 Web API**（`api.steampowered.com/ISteamNotes/GetNotes/v1` → 404）。
> 真源是客户端本地文件 `<Steam>/userdata/<steamid3>/2371090/remote/notes_<appid>`
> （**文件名无扩展名**，内容是 JSON）。hub 的 `steam-notes` 源读它 →
> 脚本经 HTTP 读 hub。**浏览器永远碰不到本机文件。**
>
> **回写已实现**：面板里点「回写 Steam」→ hub 把库里 `origin='hub'` 的笔记
> **合并**进客户端本地 `notes_<appid>`（★ 只加不改不删：客户端独有的笔记原样保留，
> 同 `note_id` 取 `time_modified` 新的那个）→ 客户端下一轮同步推上 Steam Cloud。
> 回写成功后该行 `origin` 转回 `'client'`（客户端重新成为权威）。
> ★ 写的是**文件**不是云端（推云端是客户端比对 sha 后自己做的）。
> ★ HTTP 端点的写盘目录**只从服务端配置取**，请求里带路径一律忽略
> （否则远程客户端能让服务往任意路径写文件）。

---

## 6. 新增一个这类脚本的 checklist

1. **建目录** `steam-local-clients/<脚本名>/`，主文件 `<脚本名>.user.js`
2. **元数据**：`@match` 收窄到真正需要的页面；`@connect` 只列实际用到的域名
   （`hub.leansoftx.com` + 需要拉远程配置时加 `cdn.jsdelivr.net`）
3. **三段分离**：
   - `Core` —— 纯逻辑，**不许碰 DOM**（这样才能被单测直接调）
   - `Hub` —— 网络层，只有它发请求
   - `UI` —— DOM 渲染
4. **端点三级回落**：照抄 `resolveHubUrl` + `sanitizeRemoteEndpoint`
   （远程配置**只接受 https 公网地址**，明文/带凭据/IP 一律拒绝）
5. **鉴权**：seal 优先、token 回落、都没有就抛 `E_NO_CREDENTIAL`
6. **写库**：只走 `POST /ingest/:table`；**显式带 `origin`**（若目标表有 origin 列）
7. **测试**（别省，这是本类的硬要求）：
   - `test/<name>.test.js` —— vm 沙箱加载**生产脚本本体**，测 `Core` 纯逻辑
   - `test/e2e-hub.test.js` —— 真起一个 hub，脚本经 HTTP 读写，跑完整链路
   - `test/preview.html` —— 假数据预览页（截图自查用）
8. **沙箱纪律**：vm 沙箱里**不许伪造生产环境不存在的全局**，也不许漏掉生产代码会用的
   —— 两者都会让「测过的」和「跑的」脱节（历史上栽过：沙箱多给了一个全局，
   真实浏览器里那个变量不存在，代码静默失效，测试全绿）

---

## 7. 相关文档

- data-hub 侧：`../../data-hub/README.md`（域说明 / HTTP API / 踩坑记录）
- 私有主仓 = 源码；公开分发副本 = `steamplus-kit/steam-namespace`（供 `@require` 走 CDN）
  —— `steam-ai-agent/test/dist-parity.test.js` 盯的就是「发出去的和测过的是不是同一个文件」
- 共享库：`../../shared/hub-relay.lib.js`（**观测数据回流**，不是个人数据写入；
  这一类脚本用不到它，别混）
