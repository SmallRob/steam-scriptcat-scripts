# Ubisoft 平台增强 · Ubisoft Platform Enhancer

![概览页签](../docs/images/platform-ubisoft-panel.png)

> **Ubisoft Connect 的库，是「按 IP 成簇」的。**
> 刺客信条十几款、孤岛惊魂七八款、看门狗三部 —— 但官方界面只给你一个平铺列表。
> 这个脚本按系列帮你重新组织，顺便把平台覆盖、可用性和授权级别一次算清楚。

- 适用站点：`connect.ubisoft.com`、`*.ubisoft.com`、`*.ubisoft.com.cn`
- 权限：`@grant none`
- 快捷键：`Alt + U`

---

## 一、为什么值得装

| 痛点 | 本脚本的做法 |
|---|---|
| 库是一个平铺长列表，看不出系列 | **IP 系列聚类**：规则表匹配名字前缀，Assassin's Creed / Far Cry / Watch Dogs / Tom Clancy 等自动成簇；只有 ≥2 款的系列才进「系列分布」，不硬凑 |
| 不知道同一款游戏有几个平台版本 | 平台从四个数据源取并集去重（`platform` / `availablePlatformGroups` / `availablePlatforms` / `crossplay`），给出「平台覆盖」分布 |
| 不知道哪些是「真拥有」 | 按 `accessLevel` 区分，默认只统计 owned；试用/订阅类条目可选择性纳入 |
| 库里重复条目对不上 | 同一 `spaceId` 多条权益收敛成一条，重复数单独记 `duplicatedSpaceIds` |
| 想拿数据 | JSON / CSV / 汇总 CSV / Markdown 报告 / 剪贴板摘要 |

## 二、四个页签

| 页签 | 内容 |
|---|---|
| **概览** | KPI（总款数 / 系列数 / 平台数）、平台覆盖柱状图、可用性分布、系列分布、数据审计 |
| **游戏库** | 支持搜索与排序（名称 / 平台），显示平台标签、授权级别、所属系列 |
| **导出** | 读取进度与日志、四类导出、快照历史、环境自检（分别报告「有没有票 / 能不能换 / 能不能读库」） |
| **设置** | 是否纳入非 owned 权益、库列表排序方式 |

## 三、会话与换票（这套接口最容易踩的坑，也是很多人做不出这类脚本的原因）

1. 网页登录把整份会话写进 **localStorage**，但不同域的形状不一样：
   - `connect.ubisoft.com` → `PRODloginData = {ticket, sessionId, userId, ...}`
   - 区域站（如 `zh-cn.ubisoft.com`）→ `PRODOverlayConnectLoginData = {opId, ticket, user_id, sessionId, ...}`
2. localStorage 是**按 origin 隔离**的 —— 在 A 域登录、到 B 域读永远是空。这就是「登录完被甩到别处就报没会话」的根因；
3. 网页拿到的票属于「登录 appId」，直接调库存接口会 401；脚本先 `POST /v2/profiles/sessions` 换成本脚本 AppID 的票；
4. 任一请求 401/403 会自动换票重试一次，仍失败才报「登录过期」。

> 脚本对三种权益载荷形态（裸数组 / `entitlements[]` / `entitlements.nodes[]`）都做了兼容，
> 不会因为接口换了个包装就整份数据读空。

## 四、数据口径

- **没有年度时间线**：Ubisoft 的权益接口不提供入库/购买时间，所以分析维度是
  平台覆盖 / 可用性 / 授权级别 / 系列聚类 —— 报告里也明确写了这条限制，不会拿假时间糊弄你。
- **过滤**：`type` 非 `game`（DLC、内购）、`availability=expired`、`accessLevel` 非 `owned`（默认排除，设置可放开）。
- **标题缺失不致命**：拿不到标题时保留 `spaceId` 主键，导出不失败，错误码记在 `summary.titleError`。
- **系列规则**：同时兼容 ASCII 撇号 `'` 与弯撇号 `’`（`Assassin's Creed` / `Assassin’s Creed` 都能命中）。

## 五、导出物

| 文件 | 说明 |
|---|---|
| `*.json` | 完整结构化数据，含 `analysis` |
| `*.csv` | 明细（带系列列）：游戏名、spaceId、产品 ID、accessLevel、availability、平台、系列 |
| `*-summary.csv` | 平台 / 可用性 / 授权级别 / 系列 四段汇总 |
| `*.md` | 报告：概览、平台、可用性、授权、系列分布、与上次导出对比 |
| 剪贴板 | 一行摘要，含系列 Top3 |

**快照差异**：最多 20 份，导出后自动与上一份比对新增/移除。

## 六、怎么用

1. 打开 [connect.ubisoft.com](https://connect.ubisoft.com) 并登录；
2. 悬浮球或 `Alt + U` 打开面板；
3. 「导出」页签点「读取库存」；
4. 看「概览」或下载文件。

> 如果你走的是区域站（如 `zh-cn.ubisoft.com`）也没问题，脚本在区域站同样能读票 ——
> 前提是能换票成功，环境自检会分别告诉你三个环节哪个卡住了。

## 七、隐私

- 不上传任何数据，无第三方服务器；
- 配置与快照写在同源 `localStorage`（`ubie.cfg.v1` / `ubie.snapshots.v1`）；
- 会话票只在你本机内存与请求头里流转，不落盘、不外发。

## 八、常见问题

**Q：提示「没有会话」/「登录过期」？**
确认是在 `connect.ubisoft.com`（或 ubisoft.com 系）域登录的。换域登录会导致读不到票。

**Q：为什么没有入库年份？**
Ubisoft 接口不给这个字段，任何声称有的工具大概是用抓包手记的时间。

**Q：系列分布是空的？**
只有命中 ≥2 款的系列才显示。库里如果每个 IP 都只有一款，这里就是空的，属正常。

**Q：为什么游戏列表不全？**
默认只统计 owned 且 availability 非 expired 的真拥有条目；去「设置」里放开非 owned 会变多。

## 九、已知限制

- 代理 / 换区场景可能落到区域站，要求换票成功；
- 标题接口偶发失败时只保留 spaceId；
- 面板列表最多 300 条，全量看 CSV。

## 十、免责声明

个人自用工具，与 Ubisoft 无任何关联。请合理控制请求频率。
