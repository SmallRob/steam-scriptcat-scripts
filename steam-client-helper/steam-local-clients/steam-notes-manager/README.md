# steam-notes-manager · Steam 笔记管理器

> 管理 Steam 游戏笔记。笔记本体在 **Steam 客户端本地**（没有 Web API），
> 本脚本通过你自己的 **data-hub** 读写：读 `GET /notes`，写 `POST /ingest/steam_note`。

类级约定（端点回落 / 鉴权 / 写库 / origin 语义 / 新增脚本 checklist）见
[../README.md](../README.md)。

---

## 安装

1. **先让 hub 读到你的笔记**（一次性，之后增量同步）：

   ```bash
   cd data-hub
   node bin/hub.js sync --sources=steam-notes
   ```

   hub 会从 Steam 客户端的本地目录读：
   `<Steam>/userdata/<steamid3>/2371090/remote/notes_<appid>`
   （macOS：`~/Library/Application Support/Steam/userdata/…`）。
   源目录也可以显式指定：`hub.config.json` → `paths.steamUserData`。

2. **拿到 hub token**：`data-hub/<dataDir>/token`（macOS 默认 `~/.steam-data-hub/token`）。

3. **装脚本**：把 `steam-notes-manager.user.js` 装进油猴，然后点右下角 📝 →
   ⚙ → 填 **hub 地址**（默认 `https://hub.leansoftx.com`）和 **token** → 保存。

---

## 用法

| 操作 | 怎么做 |
|---|---|
| 打开面板 | 点右下角 📝 悬浮入口 |
| 搜索 | 顶部搜索框（中文/片段都能搜，走 bigram 全文索引） |
| 按来源筛 | 「全部来源 / Steam 同步 / 本地」下拉 |
| 编辑 | 点任意笔记卡片 → 改标题/正文 → 保存 |
| 新建 | 点「新建」→ 填 **游戏 AppID**（纯数字）+ 标题 + 正文 → 保存 |
| 回写 Steam | 「回写 Steam」按钮（也可先点「试算」看会改什么） |
| 导出 | 底部「导出 JSON / Markdown / CSV」 |

> 「游戏 AppID」就是 `store.steampowered.com/app/<数字>` 里的那个数字。
> 面板里现成的笔记卡片上直接标了 appid，照抄即可。

> ★ **正文编辑框里是 Steam 原生 BBCode**（如 `[p][b]加粗[/b][/p]`），不是去标签的纯文本。
> 这样保存时**原样保留**你的格式 —— 早前用纯文本回填，一保存就把 BBCode 永久抹掉
> （而且这类行 `origin='hub'`，同步源不覆盖，客户端原版再也回灌不回来）。
> 编辑框下方有一行「纯文本预览」，方便确认渲染后的样子。

> ★ **保存前必须能认出账号（steamid3）**：认不出时保存会被拦下并提示。
> 因为 `steamid3=0` 的笔记回写时会被 hub 拒写（硬写出去也是 `<userdata>/0/` 假账号目录，
> Steam 永远读不到 = 笔记静默丢失）。面板会先从笔记列表识别，库里一条笔记都没有时
> 退到 hub 的账号清单（`GET /accounts`）取主账号换算。

---

## 关键行为（别踩）

1. **浏览器碰不到本机文件**。笔记在 Steam 客户端目录里，只有 hub 读得到；
   脚本只走 HTTP。这是架构决定的，不是偷懒。

2. **回写 Steam 已实现**：面板里点「回写 Steam」→ hub 把库里 `origin='hub'` 的笔记
   **合并**进客户端本地 `notes_<appid>` → 客户端下一轮同步推上 Steam Cloud。
   ★ 合并语义是**只加不改不删**：客户端独有的笔记原样保留，同 `note_id` 取
   `time_modified` 新的那个。回写成功后该行 `origin` 转回 `'client'`
   （客户端重新成为权威，之后你在客户端里改也能同步回库）。
   面板上「试算」按钮可以先看会改什么而不写盘。
   ★ 写的是**文件**不是云端 —— 推云端是客户端自己的活（它比对 sha 后上传）。
   另一条路是直接调 Steamworks `ISteamRemoteStorage`（立刻推云端），但需要客户端在线
   + `libsteam_api`，浏览器与纯 Node 都做不到 —— 参考实现见
   `dtq1997/Steam-Game-Notes` 的 `cloud_uploader.py`（它那段「子进程隔离」是真坑，值得照抄）。

3. **改客户端镜像的笔记会被「接管」**。你在本脚本里改了某条 `origin='client'` 的笔记，
   保存后它变成 `origin='hub'` —— 同步源不再覆盖它。点「回写 Steam」写回客户端后，
   它转回 `origin='client'`，客户端重新成为权威（这时客户端里再改也能同步回库）。

4. **时间戳是秒**。hub 的笔记域保留 Steam 原生单位（`timeUnit:'s'`），
   和库里其它「统一转毫秒」的域不一样。

5. **删除暂不可用**。hub 还没有受控删除端点（摄入端点只做 upsert），
   面板里会明确提示，不会假装删成功。

---

## 测试

```bash
cd steam-local-clients/steam-notes-manager
node --test test/notes-manager.test.js   # 11 例：纯逻辑（vm 加载生产脚本本体）
node --test test/e2e-hub.test.js         # 6 例：端到端（真起 hub，跑完整读写 + 回写链路）
```

> ⚠️ e2e 用例**每个都自带隔离的假 Steam 目录**（服务端配置钉死），即使测试不小心
> 调了回写，也碰不到真实 Steam 目录。写这条纪律是因为最初那版没隔离，
> 回写真的写进了本机的 Steam 笔记文件。

**预览页**（跑的是生产脚本本体，只把 hub 请求换成假数据）：
直接用浏览器打开 `test/preview.html`。

界面截图（用 Edge Dev + CDP 抓的，非内置浏览器截图）：
`test/preview-panel.png`（列表态）/ `test/preview-editor.png`（编辑态）。

---

## 依赖

`@require` 的是 `saa-auth.lib.js`（设备签名会话），
来源：`https://cdn.jsdelivr.net/gh/steamplus-kit/steam-namespace@main/libs/saa-auth.lib.js`
（钉 commit，与 `Steam-Wishlist-Sidebar.user.js` 同一份）。

**没有它也能跑** —— 脚本会退到「手动 token」模式；两者都没有时给出明确报错，
不会静默失败。
