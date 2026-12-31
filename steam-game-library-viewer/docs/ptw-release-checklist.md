# PTW（游戏数据浮窗）发布清单 —— 走发布流程前逐项打勾

> 目标版本：v2.42.2 · 前置条件：`bash test-scripts/verify-all-ptw.sh` 全绿
>
> ⚠️ v2.42.2 重写：此前这份清单停留在 v2.22.0 形态（9 个单库 + PENDING 占位 + `scripts/` 路径），
> 与现在的「框架库 + Tab 集库」两库结构、`test-scripts/` 路径都对不上了。
> 按旧清单执行会删错段、跑错脚本。

## 0. 本地验收（已自动化，一条命令）

```bash
bash test-scripts/verify-all-ptw.sh      # Windows: "C:\Program Files\Git\bin\bash.exe" -c "cd '<repo>' && bash test-scripts/verify-all-ptw.sh"
```

当前关卡（9 步，全部必须 ✅）：

1. 依赖预检（acorn 就绪）
2. 语法校验（主脚本 + 7 个 `libs/*.lib.js`）
3. 生成物同步性（内联块 ↔ `libs/` ↔ `script_libs/` 逐字节一致）
4. **远程依赖校验**（头部 ↔ 依赖清单 ↔ 本地真源 ↔ 远程实际内容，四方比对）
5. 作用域守卫（跨闭包越界 + TDZ）
6. 门禁自检（所有 `verify-*.js` 必须在统一入口里）
7. 桥接契约（SGIS 挂出完整性 + 框架层能力 + 契约快照）
8. 删除完整性（悬空引用 / 入口函数 / Tab 注册）
9. Tab 依赖闭合 + 运行时（框架 33 + 价值 23 + 足迹 29 + 行情 43 + 冒烟 21 + SGIS 21 + HLTB 24）

## 1. PTW 两库的发布（scriptcat.org）

| # | 库文件 | 已发布 lib | 当前版本 | 头部 @require |
|---|---|---|---|---|
| 1 | `libs/sglv-libs-ptw-framework.lib.js` | `8427` | 3.0.0 | `https://scriptcat.org/lib/8427/3.0.0/SGLV%20PTW%20Framework.js` |
| 2 | `libs/sglv-libs-ptw-tabs.lib.js` | `8430` | **头部钉 3.1.2** / 本地真源 **3.2.0** | `https://scriptcat.org/lib/8430/3.1.2/SGLV%20PTW%20Tab%20All.js` |

- ⚠️ **Tab 集库待发布 3.2.0**：本地真源已从 10 个 Tab 减到 9 个（移除旧成就模块，
  成就 Tab 改由主脚本同名覆盖注册），`PTW_TABS_VERSION` 升到 **3.2.0**；
  远程仍钉 **3.1.2**，`remote-deps.config.json` 用 `pinNote` 显式声明这是**待发布差异、不是漂移**。
- ⚠️ **发布顺序（v2.51.0 起）**：① 先发主脚本 `2.51.0`（同名覆盖先生效）→
  ② 再发 `lib/8430/3.2.0` → ③ 等该路径 HEAD 连续 3 次 200 → ④ 最后把头部与清单改成 3.2.0。
  **反了会让还没更新的 2.50.x 用户丢失成就 Tab**（远程旧 Tab 已删、主脚本还没有覆盖注册）。
- 顺序不可调换：**框架必须最先**（Tab 集要在 `window.SGLVPTW` 存在时注册）。
- 两库各自独立 `@version`（`PTW_FRAMEWORK_VERSION` / `PTW_TABS_VERSION`），可分别升级。
- 框架库内嵌了一份 token 层副本 → PTW 单独上线也带样式，不依赖独立 theme 库。
- 发布后先单独灰度确认可拉取（受限网络下外部 require 静默失败 = 浮窗整体不可用）。

### ⚠️ 1.1 发布后必须等 HEAD 稳定 200（2026-11-22 事故，同类已发生两次）

**现象**：2026-11-19（3.1.2）与 2026-11-22（3.1.3）两次都是「库刚发布 → 主脚本跟着钉新版本 →
用户更新 → 管理器拉 @require 拿到非 200 → **把拉取失败缓存住** → 脚本哑火 / 浮窗变成
「Tab "overview" 未注册」空壳，且**不会自动重试**」。

**实测（2026-11-22）**：`lib/8430/3.1.3/` 这条**刚发布**的路径

| 方法 | 结果 |
|---|---|
| GET | 200（正文与本地真源逐字节一致） |
| HEAD | **间歇 404**（同一分钟内可 200 也可 404，实测 `200/404/200`、`404/200/404`） |

已发布一段时间的 3.1.1 / 3.1.2 路径 HEAD 稳定 200（CDN 已缓存）→ 所以「3.1.2 正常、3.1.3 不正常」。

**用户脚本管理器可能用 HEAD 探测 @require** —— 拿到 404 就当「资源不存在」，并把这次失败缓存住。

- [ ] 发布新版本后，**先只发 lib，不推主脚本**
- [ ] 等该路径 **HEAD 连续 3 次 200**（`node test-scripts/verify-remote-deps.js` 会自动探 3 次）
- [ ] 再推主脚本（头部钉新版本）
- [ ] 已中招的用户：让对方在编辑器里 **Ctrl+S 重新保存脚本**（强制重新拉 @require），
      或临时把头部改成上一版 URL（换 URL 必定重新拉）
- [ ] 兜底（彻底不要这条外部依赖）：`node test-scripts/build-ptw-inline.js` 切内联形态

**为什么不能只靠 GET 校验**：2026-11-22 事故当天，`verify-remote-deps.js` 用 GET 校验**全绿**，
用户照样中招 —— 门禁从 v2.50.1 起改为 **GET + HEAD 连探 3 次**，HEAD 非 200 记告警并进「待发布清单」
（`--strict` 下升级为失败）。


## 2. core 库发布（当前唯一的待发布项）

| 位置 | 版本 |
|---|---|
| 头部 URL | `scriptcat.org/lib/7432/2.0.6/` |
| 远程内容 `@version` | 2.0.5 |
| 本地真源 `libs/sglv-libs-core.lib.js` | 2.0.7 |

三处内容**只差 `@version` 那一行**（6452 行逐行比对，差异 1 行）。

- [ ] 把 `libs/sglv-libs-core.lib.js` 发布为 scriptcat `lib/7432/2.0.7/`
- [ ] 发布成功后把头部改成 `https://scriptcat.org/lib/7432/2.0.7/SGLV%20Core%20Library.js`
- [ ] 重跑 `node test-scripts/verify-remote-deps.js` 确认转绿

⚠️ **发布完成前头部必须继续指向已存在且可用的 2.0.6**：
core 缺失会让整个脚本致命早退（主 IIFE 里 `C === null` 直接 return），
指向未发布版本 = 整脚本哑火，不是降级。

## 3. 加载形态（PTW 远程 ⇄ 内联）

当前形态：**纯远程 @require**（主脚本内没有 PTW 内联块）。

两种形态用一条命令切换，内联块与 `@require` 的启停是同一次原子操作，
不存在「只做了一半」的双载中间态：

```bash
node test-scripts/build-ptw-inline.js            # 切到内联（应急回退）
node test-scripts/build-ptw-inline.js --remote   # 切回远程（默认形态）
```

切换后必须重跑 `node test-scripts/verify-remote-deps.js` ——
它的「加载形态互斥」检查会拦住双载。

## 4. 灰度验证（重点回归清单）

| Tab | 回归点 | 为什么重点 |
|---|---|---|
| 家庭对比 | 成员列表渲染、实时拉取 | 曾因 storage 契约缺失**静默空白** |
| 游玩足迹 | 采样写入、日历三态、里程碑 | IDB 读写真实环境验证 |
| 全部游戏 | Tab 切换、搜索、分页 | P0 选择器 bug 的直接受害路径 |
| 价值分析 | 徽章列表、市场抓取（前 10 个） | getBadgeMarkets 桥接刚修过 |
| 库价行情 | 商店区域下拉（展开态可读性） | 原生弹层不受暗色主题管辖，曾整排看不清 |
| 成就 | 选择游戏按钮默认态 | 组件 CSS 注入时机晚于挂载 |
| 设置卡 | ⚙ 入口、清除历史、熔断列表 | 熔断器是 Tab 挂载失败的兜底 |
| 键盘 | Tab 栏 ←/→ 切换 | 无障碍 tablist |

真机检查 `SGLVPTW.diagnose()`：`breakers` 应为空、`unavailableTabs` 应为空。

## 5. 发布主脚本

- `@version` 2.42.2
- `@description` 已含 v2.42.2 依赖链清理摘要
- 发布后自检：打开浮窗 → 9 个库内 Tab + 主脚本成就 Tab 齐全 → `diagnose().winOpen === true`
- **额外自检**：浏览器网络面板确认 scriptcat 只拉了 3 个 PTW 相关库
  （core / theme / framework / tabs），**没有重复下载 PTW 内联块**

## 6. 回退预案

- **scriptcat 不可达**：切内联形态
  `node test-scripts/build-ptw-inline.js` → 发 hotfix（注意 hotfix 体积会涨 480 KB）。
  恢复远程：`node test-scripts/build-ptw-inline.js --remote`。
- **单 Tab 线上事故**：该 Tab 由熔断器自动停用（连续 3 次 mount 失败），其余 Tab 不受影响；
  热修对应 lib 版本号 +1 即可（改 `libs/` → 发布 → 改头部 URL → 重跑校验）。
- **依赖漂移**：改 `libs/` 后忘了发布 → `verify-remote-deps.js` 会在门禁里直接判红，
  并给出「发到哪个 lib ID 的哪个版本」；**不要**手改头部版本号跳过它。
