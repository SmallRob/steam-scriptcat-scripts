# PTW 样式层优化：分析与改造说明

> 目标：让 `sglv-libs-ptw.lib.js` 不再自建一套私有视觉，而是成为**全局 token 的纯消费者**，
> 与主面板 / 收藏浮窗 / 侧滑栏在同一个设计系统里。
>
> 涉及文件：核心脚本 1 个 + 依赖库 2 个 · 逻辑代码零改动 · 仅动样式层

---

## 一、诊断：PTW 的样式问题不是"不够好看"，而是**没接上全局体系**

改造前实测数据：

| 检查项 | 结果 |
|---|---|
| `--sglv-text-dim` 使用次数（PTW） | **36 次** |
| `--sglv-text-dim` 定义处（core + 主脚本） | **0 次** |
| `--sglv-panel` / `--sglv-panel-2`（PTW 引用 7 次） | 全局同样**未定义** |
| `var(--x, fallback)` 形式的冗余 fallback | **83 处** |
| PTW CSS 块内硬编码色值 | **141 处**（8 档 accent 透明度、6 种灰、3 种橙） |
| PTW `<style>` 块 / 重复 injectCSS 样板 | **5 个 / 5 份**（框架那份还漏了 try 保护） |

### 由此产生的 5 个具体症状

**① 同一个语义，两套灰**
PTW 的次要文字全部 fallback 到 `#94a3b8`，而全站其他地方的次要文字是
`--sglv-text-secondary: #8a9ba8`。所以浮窗里的说明文字、时间戳、轴标签
比主面板**偏亮偏蓝**，并排放置时肉眼可见色差。

**② 同一个"面板"，两种材质**
`--sglv-panel` 未定义 → 浮窗窗口背景 fallback 到 `#1a2733`（**不透明纯色**），
而主面板是 `rgba(21,30,46,.97)` **半透明玻璃**。浮窗盖在主面板上时，
边缘没有材质衔接感。

**③ 同屏两种蓝**
主脚本侧滑栏 purple 主题的强调色是 `#1a9fff`，PTW 浮窗是 `#66c0f4`。
侧滑栏和浮窗经常同时打开，蓝色对不上。

**④ 三种橙表达同一件事**
警告/连胜在 PTW 里用了 `#e8a33d`、`#f59e0b`、`#ff9800` 三个值，
而 core 只有 `--sglv-orange: #ff9800`。同一语义三个色值。

**⑤ 主题切换是"半成品"**
主脚本有 `storage.getUiTheme()`，但全项目 CSS 里**没有任何**
`[data-theme]` 或 `prefers-color-scheme` 分支（实测 0 处）。
主题切换只切 DOM 结构，**颜色不变**——这是"全局样式统一"最大的结构性缺口。

---

## 二、方案：单一 token 源 + 三主题

新增 `sglv-libs-theme.lib.js`，承担四件事：

```
core（既有 16 个 token）  →  兼容，不动取值
        ↓
theme（本库）            →  补齐缺失 + 收敛语义 + 三主题
        ↓
ptw / 主脚本 / 侧滑栏     →  只消费 var(--sglv-*)，不再硬编码
```

**A. 补齐与收敛**：把 PTW 实际在用、全局却没有的 token 补上，并建立别名，
让旧写法零改动继续可用：

```css
--sglv-text-dim:  var(--sglv-text-secondary);  /* 36 处旧引用自动归位 */
--sglv-panel:     var(--sglv-bg);              /* 浮窗材质对齐主面板 */
--sglv-panel-2:   var(--sglv-surface-deep);
```

同时把散落的色阶收敛为**语义三档**，这是视觉统一的关键：

| 语义档 | 取代 | 用在哪 |
|---|---|---|
| `--sglv-accent-wash` | `rgba(102,192,244,.07/.08)` | hover 底 |
| `--sglv-accent-soft` | `rgba(102,192,244,.1~.2)` | 选中底 / 常规描边 |
| `--sglv-accent-strong` | `rgba(102,192,244,.22~.4)` | hover 底 / 强调描边 |
| `--sglv-surface-1/2/3` | 10+ 档 `rgba(255,255,255,.02~.14)` | 行 / 卡 / 悬浮 |

**B. 主题分支**：`dark`（默认）/ `purple`（对齐侧滑栏）/ `light`。
因为全站已 token 化，**加一个浅色主题只需覆盖约 30 个变量**，无需碰任何组件。

```js
SGLVTheme.setTheme('purple')   // 浮窗与侧滑栏同蓝
SGLVTheme.setTheme('auto')     // 跟随系统
```

**C. 统一样式注入器**：5 份各写各的 `injectCSS` → 全部收敛为

```js
root.SGLVTheme.ensureStyle('sglv-ptw-ach-style', CSS);
```

同 id 只注入一次，天然幂等；主题层缺失时自动回落本地注入，**功能不依赖加载顺序**。

**D. PTW 浮窗基座**：Tab 库只写业务布局，视觉统一交给基座。新增：
- 头部接入 `--sglv-header-bg`，与主面板 `.sglv-header` 完全同一渐变
- Tab 激活态：整块底色 → **淡底 + 底部指示线**（色值仍与主面板一致）
- `focus-visible` 焦点环、统一滚动条接入全局变量
- `font-variant-numeric: tabular-nums`，数值列不再跳动
- `prefers-reduced-motion` 与 `forced-colors` 降级

---

## 三、改动清单（实测数据）

```
sglv-libs-ptw.lib.js   203.3 KB → 205.3 KB
  injectCSS    5/5 统一
  去 fallback  83 处
  别名收敛     43 处
  色值 token  141 处
  验证: 5 个 CSS 块裸色值 = 0，非法 transition = 0，未定义 token = 0
```

**没有动的**：所有业务逻辑、DOM 结构、事件、接口契约（`apiVersion: 1` 桥接不变）、
`0.18s / 0.35s` 的窗口进出场时长（有自身语义）、图表 JS 里的色值（见下）。

---

## 四、落地步骤（v2.22.6 已按「内联」方案落地）

```bash
# 1. 改造 PTW 库
node migrate-ptw-css.js  sglv-libs-ptw.lib.js            sglv-libs-ptw.lib.js.new

# 2. 把 token 层内联进 PTW 库顶部（幂等，可重复执行）
node docs/inline-theme-into-ptw.js

# 3. 放回 script_libs/ 目录并发布，重启 Tampermonkey
```

> **为什么改成内联而不是新增 @require**（v2.22.6 线上事故复盘）：
> ① token 层若单独发布，PTW 库与 token 库就变成两次独立发布，任一环节漏发/命中旧缓存，
>    PTW 全部 `var(--sglv-sp-*)` 失效 → 浮窗整体塌陷（Tab 叠字、内容贴边、圆角阴影消失）
>    **且不抛任何异常**，冒烟测试 16/16 全绿也发现不了；
> ② 内联后「PTW 能显示」与「PTW 样式完整」变成同一件事，
>    不再依赖多个远程 @require 的组合正确性。
>
> `@require` 顺序仍为 core → ptw；theme 库若同时走 @require，
> 其 `if (root.SGLVTheme) return;` 幂等保护保证「先加载者生效」，与内联块不冲突。

**id 分工（v2.22.6 修复，勿再合并）**：

| style id | 归属 | 内容 | 写入方 |
| --- | --- | --- | --- |
| `sglv-theme-base` | token 基座 | `:root` 全量 token + PTW 基座样式 | `SGLVTheme.ensureBase()` |
| `sglv-theme-style` | 主题覆盖层 | 典雅紫 / 经典蓝的 accent 覆盖 | 主脚本 `applySglvTheme()`（整体替换 textContent） |

> 二者曾共用 `sglv-theme-style` → `applySglvTheme()` 一执行就把基座整个抹掉，
> 是本次「样式塌陷」的第二层根因。

文件头最终顺序（**行序 = 加载顺序，不可颠倒**）：

```js
// @require .../sglv-libs-core.lib.js
// @require .../sglv-libs-theme.lib.js   ← 新增
// @require .../sglv-libs-ptw.lib.js   （token 层已内联其中）
```

---

## 五、本次**故意没做**的部分（附理由）

1. **图表 JS 里的色值**（成就稀有度、价值柱状图等）
   SVG 的 `fill="var(--x)"` 属性形式**在浏览器里不生效**，必须 JS 读取实际值。
   改法已备好：
   ```js
   { key: 'legendary', color: SGLVTheme.readToken('--sglv-danger') }
   ```
   但需在**渲染时**调用（主题切换后才生效），且会触碰图表逻辑，
   本次按"零逻辑改动"原则留给后续独立一轮。

2. **间距/圆角的全量刻度化**
   PTW 里散落着 `5/6/7/9/10/12/14px` 间距和 `5/6/7/8/9/10/12/16px` 圆角。
   token 层已备好 `--sglv-sp-*` / `--sglv-r-*` 刻度，但**批量替换会改变实际尺寸**，
   需要逐组件核对视觉，属于独立的设计重构，不适合与本次解耦改造混在一起。

3. **浅色主题的组件级适配**
   token 已全部覆盖、切换即可用；但 SVG 图表轴线、Steam 封面拼接等
   仍需实机走查一遍。

---

## 六、验收清单（实机 5 分钟）

- [ ] 打开浮窗，次要文字颜色与主面板**一致**（原先可见色差应消失）
- [ ] 浮窗盖在主面板上，边缘材质衔接自然（原先的不透明黑边应消失）
- [ ] 侧滑栏 + 浮窗同时打开，强调色**同蓝**
- [ ] `SGLVTheme.setTheme('purple')` 后全站同步变色
- [ ] `SGLVTheme.setTheme('light')` 无破图、无文字看不见
- [ ] 反复开关浮窗 5 次，`SGLVTheme.listStyles()` 中**无重复 style id**
- [ ] Tab 键可遍历浮窗，焦点环清晰可见
- [ ] 系统开启「减少动态效果」后过渡动画关闭
