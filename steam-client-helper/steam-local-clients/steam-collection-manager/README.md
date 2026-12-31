# steam-collection-manager · Steam 收藏夹管理器

> 管理 Steam **官方收藏夹**。收藏本体在 **Steam 客户端本地**（没有 Web API），
> 本脚本通过你自己的 **data-hub** 读写：读 `GET /collections`，写
> `POST /ingest/collection` + `POST /ingest/collection_game`。

类级约定（端点回落 / 鉴权 / 写库 / origin 语义 / 新增脚本 checklist）见
[../README.md](../README.md)。

---

## 安装

1. **先让 hub 读到你的收藏夹**（一次性，之后增量同步）：

   ```bash
   cd data-hub
   node bin/hub.js sync --sources=steamdata-catalog
   ```

   hub 会从 Steam 客户端的本地目录读：
   `<Steam>/userdata/<steamid3>/config/cloudstorage/cloud-storage-namespace-1.json`
   （macOS：`~/Library/Application Support/Steam/userdata/…`）。
   源目录也可以显式指定：`hub.config.json` → `paths.steamGameData`。

2. **拿到 hub token**：`data-hub/<dataDir>/token`（macOS 默认 `~/.steam-data-hub/token`）。

3. **装脚本**：把 `steam-collection-manager.user.js` 装进油猴，然后点右下角 🗂️ →
   ⚙ → 填 **hub 地址**（默认 `https://hub.leansoftx.com`）和 **token** → 保存。

---

## 用法

| 操作 | 怎么做 |
|---|---|
| 打开面板 | 点右下角 🗂️ 悬浮入口 |
| 搜索 | 顶部搜索框（按收藏夹名过滤） |
| 看游戏 | 点任意收藏夹展开，里面是游戏名 + AppID |
| 新建 | 点「新建」→ 填名字 → 保存（**空夹**，之后靠其它工具填游戏） |
| 改名 | 鼠标悬停收藏夹 → 「改名」 |
| 删除 | 鼠标悬停收藏夹 → 「删除」 |
| 导出 | 顶部「导出」→ JSON 复制到剪贴板 + CSV 下载 |

> 面板里的角标：
> **Steam 原生** = `favorite` / `hidden` / `from-tag-*`（Steam 客户端自己管的夹，只读不可改）
> **本地脚本** = 本脚本写的（`source='hub'`）

---

## 关键行为（别踩）

1. **浏览器碰不到本机文件**。收藏夹在 Steam 客户端目录里，只有 hub 读得到；
   脚本只走 HTTP。这是架构决定的，不是偷懒。

2. **★ 写回 Steam 客户端目前没有实现**。本脚本写的收藏夹落在库里（`source='hub'`），
   **不会**自动出现在 Steam 客户端的收藏夹里。回写只有一条路：改本地
   `cloud-storage-namespace-1.json` 让 Steam 客户端下次启动时拉取云端变更 ——
   那是 `hub collections apply` 的活（data-hub 侧，见下）。

3. **`source` 列把两边分开**（对应 notes 域的 `origin`）：
   - `source='steam-cloud'` = 从客户端文件镜像来的 → **同步源管它**（更新 + 清理）
   - `source='hub'` = 本脚本写的 → **同步源不管它**（不覆盖、不清理）

   不分开的后果：同步源的清理语义是「客户端文件里没有这条 = 用户删了它」。
   本脚本新建的收藏夹在客户端文件里当然没有 → 下一轮同步**全部清掉**，用户的整理无声消失。
   所以脚本写库时**必须显式带 `source='hub'`**，改一个客户端镜像来的夹时也要改成 `hub`。

4. **★ 摄入端点是 `INSERT OR REPLACE`（按主键 upsert），不会删掉没推的行**。
   所以：
   - 把游戏移出夹 → 推 `collection_game` 行，`is_removed=1`
   - 删掉整个夹 → 推 `collection` 行 `is_deleted=1`，**并把它的每个游戏都推 `is_removed=1`**
   - 「只是不推某个游戏」**≠** 移除它

5. **原生夹不可改**。`favorite` / `hidden` / `from-tag-*` 由客户端自己管：
   改坏一个 `from-tag` 自动夹，客户端下次同步会整个覆盖回去。

6. **动态收藏夹（`filterSpec`）在库里没有对应字段**。Steam 的动态夹靠
   `filterSpec`（槽位语义见 data-hub `src/collection-writeback.js` 注释）表达，
   库里的 `collection` 表只存静态的 `added`/`removed` 列表 —— 所以面板里看到的
   是它的**当前命中快照**，不是筛选规则。要保留筛选规则，请用 data-hub 侧的
   `hub collections` 系列命令（它操作的是原始 JSON）。

---

## 测试

```bash
cd steam-local-clients/steam-collection-manager
node --test test/steam-collection-manager.test.js   # 16 例：纯逻辑（vm 加载生产脚本本体）
node --test test/e2e-hub.test.js                     # 2 例：端到端（真起 hub，跑完整读写链路）
```

e2e 覆盖的关键一条：**脚本写的收藏夹，在下一轮同步源跑完之后仍然在库里**
（`source='hub'` 的保护语义真的生效，不是靠嘴说）。

**预览页**（跑的是生产脚本本体，只把 hub 请求换成假数据）：
直接用浏览器打开 `test/preview.html`。

界面截图（用 Edge Dev + CDP 抓的，非内置浏览器截图）：
`test/preview-panel.png`（列表态）/ `test/preview-expanded.png`（展开态）。

---

## 依赖

`@require` 的是 `saa-auth.lib.js`（设备签名会话），
来源：`https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/saa-auth.lib.js`
