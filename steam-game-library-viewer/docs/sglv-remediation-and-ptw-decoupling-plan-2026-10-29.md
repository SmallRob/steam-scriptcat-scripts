# SGLV 整改与 PTW 解耦实施计划（2026-10-29）

> **基线**：`steam-game-library-viewer.user.js` v2.42.1（44,516 行 / 2.64 MB）
> **触发**：2026-10-29 全量审计（加载性能 / 安全漏洞 / 模块边界三线并行 + 主会话逐条复核）
> **硬约束**（用户 2026-10-29 明确）：
> 1. 性能问题、技术债务按审计建议整改；
> 2. **PTW 浮窗的框架与核心代码必须拆成两个独立依赖**，之前的合并过于粗暴、放弃了 P3「框架与功能分离」原则；
> 3. 拆分后两库**可独立维护、独立升级**。

---

## 0. 为什么必须拆（而不是再合一次）

现状 `libs/sglv-libs-ptw.lib.js`（8,434 行 / 475 KB）是**框架 + 10 个 Tab 挤在一个文件**里。这不是一开始就有的设计，是一次**事故倒逼的合并**：

`libs/sglv-libs-ptw.lib.js:754-764` 的注释把来龙去脉写清楚了 ——

> v2.33.0 修复：把助手显式挂到全局。
> 背景：**各 Tab 模块是同文件内的独立 IIFE**，靠词法作用域直接调 `__sglvPtwInjectStyle` 没问题；
> 但 v2.32.0 新增的两个 Tab 写成了 `root.__sglvPtwInjectStyle(...)` ——
> 脚本管理器的默认沙箱会把本文件顶层声明包进函数作用域，此时 window 上根本没有这个符号，
> typeof 判断不报错、**静默跳过** ⇒ 两个新 Tab 的私有 CSS 全部丢失
> （KPI 不横排 / 甜甜圈被 width:100% 撑满窗口 / 雷达标签等比放大 4 倍 / 面板互相压盖）。

因果链：

```
原本框架库与 Tab 库分文件 @require
  → 沙箱把每份库的顶层声明包进各自函数作用域
  → Tab 库取不到框架库的顶层 helper（不在 window 上）
  → typeof 守卫静默跳过 → 私有 CSS 全丢
  → 当时的"修复"：把两个库合并成一个文件，靠词法作用域兜住
  → 症状消失，模块边界消失，解耦原则（P3）作废
```

`test-scripts/smoke-ptw-runtime.js:546-552` 记录了同一事故的**测试侧假象**：vm 直跑时顶层 `function` 恰好落在 vm 全局上 → 守卫通过、CSS 也注入了 → 冒烟全绿；真机里该符号不在 window 上 → 两个 Tab 裸奔。

> **结论**：合并不是"简化"，是**用架构换掉了故障**。正确解法不是合并，而是**把隐式词法作用域换成显式、可版本化的 API 契约** —— 沙箱问题由此根治，且两个库能各自发版。

---

## 1. 拆分设计

### 1.1 两个依赖的职责边界

| | **Lib A · 框架** | **Lib B · Tab 集** |
|---|---|---|
| 文件 | `libs/sglv-libs-ptw-framework.lib.js` | `libs/sglv-libs-ptw-tabs.lib.js` |
| 导出 | `window.SGLVPTW` | 无全局导出（注册式） |
| 内容 | Tab 注册表 / 懒挂载 / 生命周期 / 浮窗外壳 / 拖拽 / 位置记忆 / 熔断器 / 降级卡 / 诊断卡 / 设置卡 / tooltip 委托层 / CSV 导出 / 列表选择浮窗 / 框架 CSS | 10 个 Tab 的 mount 实现（总览 / 全部 / 日历 / 家庭组 / 成就 / 价值 / 足迹 / 库价 / 引用 / 其他） |
| **不认识** | 任何具体 Tab（只认 `registerTab` 进来的 key） | 框架的**任何**内部符号 |
| 版本 | `@version` 独立 | `@version` 独立 |
| 发版 | 框架改了只发框架 | 加一个 Tab 只发 Tab 集 |

### 1.2 契约（`SGLVPTW` 公开 API，apiVersion = 2）

现有 24 个成员全部保留，**新增 3 个**：

| 新增 | 签名 | 用途 |
|---|---|---|
| `injectStyle(id, css)` | `(id: string, css: string) => boolean` | 替换全局泄漏的 `__sglvPtwInjectStyle`；幂等缓存 + 主题库复用 |
| `apiVersion` | `2` | 与 Tab 集握手；不匹配 → Tab 集整体降级，不崩 |
| `frameworkReady` | `() => boolean` | Tab 集探测框架是否可用（框架缺失 → 显示"不可用"卡片） |

**Tab 侧铁律（拆分后由静态校验强制）**：

1. Tab 库**只能**通过 `root.SGLVPTW.*` 与 `ctx.*` 取能力；
2. Tab 库**禁止**出现框架库的内部符号（`__sglvPtwInjectStyle` / `probe` / `renderTabs` / `ensurePane` / `switchTab` / `buildContext` …）；
3. Tab 库**禁止**直接调用 `GM_getValue` / `GM_setValue`（缓存统一走 `ctx.host.cacheGet/cacheSet`）—— 现存 1 处违规（`libs/sglv-libs-ptw.lib.js:7374/7388`），拆分时一并整改；
4. Tab 库**禁止**自行发请求（数据统一走 `ctx.host`）；
5. 框架缺失时，Tab 集**不抛错**，只输出一次警告并让框架侧显示降级卡。

### 1.3 切分点（实测行号，基线 `libs/sglv-libs-ptw.lib.js`）

```
L1-765      头部 + 顶层 helper（__sglvPtwInjectStyle / __sglvPtwInjectedStyle / 全局挂载）
            → 归入 Lib A，并把 helper 收进 API
L766-2351   框架 IIFE（root.SGLVPTW = api）        → Lib A
L2352-8434  10 个 Tab IIFE                        → Lib B
```

`@require` 顺序（阻塞式，必须先框架后 Tab）：

```js
// @require https://scriptcat.org/lib/XXXX/3.0.0/SGLV%20PTW%20Framework.js   ← Lib A
// @require https://scriptcat.org/lib/YYYY/3.0.0/SGLV%20PTW%20Tabs.js          ← Lib B
```

主脚本的握手 `window.SGLVPTW.init(PTW_HOST)` **保持不变** —— 这正是解耦的收益：主脚本只认框架契约，不认 Tab。

### 1.4 沙箱问题的根治方式

拆分后 Tab 库与框架库**各自独立顶层作用域**，词法作用域不再互相兜底。
`injectStyle` 因此**必须**走 `root.SGLVPTW.injectStyle`（显式 API），不再依赖任何顶层符号可见性。
这也让「Tab 私有 CSS 静默丢失」这类事故**在结构上不可能再发生**：Tab 取不到 `injectStyle` 时会走**显式降级**（自建 `<style>`），而不是 `typeof` 守卫静默跳过。

> 对照检查表（拆分后必须全绿）：
> - [ ] Tab 库源码中 `__sglvPtwInjectStyle` 出现次数 = 0
> - [ ] Tab 库源码中 `GM_getValue` / `GM_setValue` 出现次数 = 0
> - [ ] 框架库源码中不含任何 Tab 的 mount 函数名
> - [ ] 两库 `apiVersion` 一致（框架 2 / Tab 集 2）
> - [ ] 框架缺失时 Tab 集不抛异常（有单测覆盖）

---

## 2. 整改工作流

### A · 正确性与护栏（**先做**，否则重构没有安全网）

| # | 项 | 验收 |
|---|---|---|
| A1 | 修 `verify-ptw-tdz.js` 误报（注释锚点 → AST 锚点；区分 `function` 提升与 `const/let` TDZ） | 退出码 0，且**故意把一个 `const` 移到 PTW_HOST 之后时它会红**（变异测试） |
| A2 | 新增 `verify-ptw-scope.js`：主 IIFE 作用域越界守卫（AST 扫「主作用域不得引用子闭包私有标识符」） | 修复前红（7 处）、修复后绿；**按类建不按个例建** |
| A3 | 全部 `verify-*.js` 接进 `verify-all-ptw.sh` 统一入口 | 入口跑到「3 个分叉校验」且当前应绿 |
| A4 | 修 7 处作用域越界（见 §2.1） | A2 绿 + 无行为回归 |
| A5 | `resolveLib()` 改为**优先读生产源 `libs/`** | `test-scripts/test/` 全绿；陈旧副本降级为兼容测试 |
| A6 | 修 5 个 ENOENT 测试 + 5 个 glob 失效测试 | `test-scripts/test/` 13 个全绿 |

### A · 2.1 七处越界的修法

| 位置 | 标识符 | 修法 |
|---|---|---|
| `:21541/21545` | `lsSet` | 改用主 IIFE 自己的 `localStorage.setItem` 包装（新增 `sglvLocalSet`），**不依赖 shelf IIFE 私有符号** |
| `:20368` | `token` | 由 `_renderDetailContent` 形参传入（与 `pop/appid/entry/d` 同级） |
| `:20549` | `getGameOwnerNames` | 走已导出的 `CollectionHost.getGameOwnerNames` |
| `:24143/24161` | `fetchJson` | 提升到 `PTW_HOST` 所在作用域（或改用 `ctx.host.services`） |
| `:44494` | `BUNDLE_DB_CACHE_KEY_V2` | 提升到模块顶层常量 |
| `:41634` | `profileUrl` | 由 `renderProfileContent` 形参传入 |
| `:33408` | `appid` | 改形参名 `appId` |

### B · 性能（审计 §一.4 / §二 / §三）

| # | 项 | 预期收益 |
|---|---|---|
| B1 | `DELISTED_DB` 顶层 IIFE → 惰性 getter | 启动省一次 3.46 MiB `JSON.parse` + ~10 MB 堆 |
| B2 | `cacheSet('delistedDbRemote', obj)` → 存归一化后的 appid 数组 | GM 单值降一个量级，TTL 缓存不再静默失效 |
| B3 | 删 `@require` `:54`(cover-fallback) / `:65`(shelf) —— 已有内联块 | 每页少下 + 少解析 130 KB |
| B4 | `CSS_INLINE` 改按需注入（Tab 首次打开时） | 启动少注入 201 KB CSS |
| B5 | `parseStored` eager default → 函数式默认值 | 每页少 2 次 `GM_getValue` + 1 次整库 `JSON.parse` |
| B6 | `migrateLegacyGmKeysToIDB` 迁移后删旧 key | 消除 B5 的永久重复 |
| B7 | `sglvIDB.loadAll()` 按前缀分片扫描 | 避免全库进内存 |
| B8 | `cached.sort(localeCompare)` 加脏标记 | 避免每次开页整库 ICU 排序 |
| B9 | 两个隐藏面板改惰性构建 | 首屏少建 ~50 元素 + 15 内联 SVG |

### C · 安全（审计 §二）

| # | 项 |
|---|---|
| C1 | 所有 `@require` 钉 commit SHA（`@main` → `@<sha>`）；`@resource` 同理或加 hash 校验 |
| C2 | hub `baseUrl` 远程配置加**主机名白名单**（仅 `hub.leansoftx.com` 及备案备用域名）；登录跳转单独校验必须 `steamcommunity.com` |
| C3 | `getAiApiUrl/getAiApiKey/getAiModel` 入属性前 `escHtml`；共享配置**不得覆盖**用户显式设置 |
| C4 | 补 `escHtml`：`libs/sglv-libs-ptw.lib.js:2467`（`game.name`）、`libs/sglv-libs-game-collection.lib.js:4652/4675`（`pubName`/`seriesName`） |
| C5 | `getActiveSteamId()` 改页面登录态优先，配置值仅兜底且标注来源；回流前本地断言 `sid === 当前登录态` |

### D · 技术债

| # | 项 |
|---|---|
| D1 | `libs/` ← 内联块**回灌**（shelf 的 9 处 `data-sglv-plugin-ui` + MutationObserver 改进），再重建发布物 |
| D2 | 发布物重建：game-collection 内联 2.9.5 → 2.9.6（补 37 行 CSS） |
| D3 | PTW 生产改用**本地拆分库**（钉 commit），补上 v2.42.0 的 `yDec` 修复 |
| D4 | 注释独占 468 KB（17.7%）——归档旧版注释到 `docs/` 或删除 |

---

## 3. 阶段与顺序

```
P0 护栏   A1 → A2 → A3          ← 没有这一步，后面任何重构都可能静默破坏
P1 正确性 A4（7 处越界）         ← 小改动、高收益，先把静默失效止血
P2 解耦   §1 拆分 + A5/A6        ← 架构核心，独立可回滚（git revert 一个 commit）
P3 性能   B1→B9                 ← 互不依赖，可并行
P4 安全   C1→C5                 ← C1 影响发布方式，放最后便于统一发版
P5 债务   D1→D4                 ← D1/D2 必须在重建发布物时一起做
```

**回滚策略**：每个阶段一个 commit，P2 拆分单独一个 commit（`git revert` 即回到合并态，功能不丢）。

---

## 4. 风险与对策

| 风险 | 对策 |
|---|---|
| 拆分后 Tab 私有 CSS 丢失（历史事故重演） | `injectStyle` 走显式 API + **变异测试**：故意把框架 `injectStyle` 摘掉，确认 Tab 走降级而非静默丢样式 |
| `@require` 顺序错位（框架未就绪） | 框架库 `apiVersion` 握手 + Tab 集 `frameworkReady()` 探测；主脚本 init 顺序不变 |
| 拆分后总字节变大（两个库各带一份头） | 可接受：换来独立发版能力；且 B3 去掉重复 require 后总字节仍下降 |
| 改 7 处越界时误改行为 | 每处一个 commit + 变异测试（改回去确认新守卫会红） |

---

## 5. 验收标准（拆分的「完成」定义）

1. `libs/sglv-libs-ptw-framework.lib.js` 与 `libs/sglv-libs-ptw-tabs.lib.js` **各自独立可发布**（各自有 `@version`、各自有 `@require` 目标位）；
2. Tab 库源码中 `__sglvPtwInjectStyle` / `GM_getValue` / `GM_setValue` 出现次数 **= 0**；
3. 框架库源码中不含任何 Tab 的 mount 实现；
4. 两库 `apiVersion` 握手通过，Tab 全部正常挂载（截图/冒烟）；
5. 框架缺失时：Tab 集不抛错，浮窗显示降级卡，其余功能正常（P5 优雅降级）；
6. `verify-ptw-split.js`（新增静态校验）全绿，并已接进 `verify-all-ptw.sh`；
7. 框架库与 Tab 集**可以分别升级**：单独发 Tab 集不需重发框架（新增 Tab 不改框架行）。

---

## 6. 实施进度（2026-10-29 当日）

### ✅ 已完成

| 阶段 | 内容 | 验收 |
|---|---|---|
| P0 护栏 | ① 新增 `verify-main-scope.js`（AST 作用域链守卫，按类建）<br>② 重写 `verify-ptw-tdz.js`（复用同一套作用域分析器，**消除误报**）<br>③ 新增 `verify-gate-coverage.js`（门禁自检：所有 `verify-*.js` 必须在统一入口内）<br>④ 统一入口从 6 步扩到 **8 步** | 门禁 exit=0；守卫经**变异测试**验证（注入越界/TDZ 均会红） |
| P0 正确性 | 修 **8 处**跨闭包越界：`lsSet` / `token` / `getGameOwnerNames` / `fetchJson` / `BUNDLE_DB_CACHE_KEY_V2` / `profileUrl` / `appid` / `getSteamId`；另修 PTW 内联后新暴露的 `dayKey`（连胜 Tab 引用了日历 Tab 的私有符号） | 作用域守卫：越界 0 / TDZ 0；PTW 全部单测与冒烟零回归 |
| P0 发布物 | 把 shelf 内联的新版**回灌**进 `libs/`（重建不再回退修复）；game-collection 内联由 2.9.5 重建到 **2.9.6**（补回 37 行 CSS，含已修的「KPI 光斑遮挡」） | 4 个同步校验全绿 |
| **PTW 拆分** | 新增 `libs/sglv-libs-ptw-framework.lib.js`（2,387 行）与 `libs/sglv-libs-ptw-tabs.lib.js`（6,172 行）；删除合并库；`injectStyle` 收进公开 API；Tab 集只经 `root.SGLVPTW` 取能力；框架缺失走**显式降级**；新增 `verify-ptw-split.js` 守契约 | 解耦契约 6 项全绿；主脚本改为内联双库（远程 PTW `@require` 停用，顺带修掉「远程 2.11.3 长期落后源码」） |
| 性能（部分） | ① `DELISTED_DB` 3.46 MiB 资源改**惰性解析**（原来每个商店页启动即 parse）<br>② `sglvIDB.get` 的 eager default 改惰性兜底（省每次 2 次 `GM_getValue` + 整库 `JSON.parse`）<br>③ 停用 2 条与内联块重复的 `@require`（省 ~130 KB 下载 + 解析） | 生效 `@require` 8 条 → 5 条 |
| 安全（部分） | ① PTW `game.name` 2 处、game-collection `pubName`/`seriesName` **11 处**补转义（后者此前**完全没有**转义助手）<br>② 设置页 AI 配置 3 处 `value="${…}"` 补 `escHtml`（值可来自页面可写的 `unsafeWindow.SteamAgent`） | 语法 + 门禁全绿 |

### ⏳ 未完成（下一轮）

| 项 | 状态 |
|---|---|
| `test-scripts/test/` 11 个测试 | 3 个通过（审计前 2 个，且现在**测的是生产源**而非陈旧副本）；其余 8 个已从「文件找不到」推进到「**提取标记与新结构不匹配**」，需逐个重写提取逻辑 |
| 安全 C1/C2/C5 | `@require` 钉 commit SHA、hub `baseUrl` 主机白名单、`getActiveSteamId()` 页面登录态优先 |
| 性能 B2/B4/B7/B8 | `cacheSet` 瘦身、`CSS_INLINE` 按需注入、`loadAll()` 分片、整库排序加脏标记 |
| 发布 | 两个新 lib 上传 scriptcat 后，把主脚本头部的占位 `@require` 取消注释、删内联块 |
