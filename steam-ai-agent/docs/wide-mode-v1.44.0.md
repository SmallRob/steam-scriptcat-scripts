# v1.44.0 宽屏浮窗（史诗级增强）

> 参考：`github.com/SuCaiJun/Steam_Buff`（beta 分支 `ai/chat.html` + `chat.css` + `chat.js`）的聊天形态
> 与用户提供的浮窗截图。只借鉴**设计**，不引入其扩展架构（我们仍是单文件油猴脚本 + `@require` 库）。

![宽屏浮窗](images/wide-mode.png)

## 1. 交互

| 动作 | 结果 |
|---|---|
| 头部「⤢」按钮 | 侧栏 ⇄ 居中宽屏浮窗 |
| `Ctrl/Cmd + Shift + W` | 同上；面板未打开时先打开再切宽屏 |
| 点遮罩空白 / `Esc` | 退出宽屏，回到侧栏（面板不关）；再按 `Esc` 不关面板，交给原本的关闭按钮 |
| 拖动标题栏空白处 | 移动浮窗（只会改 `transform`，不重排）；双击空白处回正 |
| 窗口 resize | 偏移自动归零，避免浮窗被顶出可视区 |
| 重开面板 | 记住上次形态（`sa_panel_wide`） |

快捷键与遮罩点击只在**已开面板**时生效；设置浮窗打开时不抢 `Esc`（判 `.sa-overlay`）。

## 2. 形态实现（为什么不是新开一个窗口）

- 复用同一个 `#sa-panel`：`sa-wide` 只改几何（居中、`min(1180px, 100vw-96px)` × `min(880px, 100vh-96px)`、圆角 18、加深阴影）。
  ⇒ 对话状态、输入框草稿、附件、流式 rAF、脱水高度记忆**全部零改动**，不存在两套状态同步问题。
- 关闭态 `opacity: 0` + 沿用侧栏 `translateX(100%)`，不会在页面正中露出半个窗口。
- 位置偏移用 CSS 变量 `--sa-dx/--sa-dy`，拖拽只写 `transform: translate(calc(-50% + dx), …)`；
  拖动时给面板加 `sa-dragging` 关掉过渡，松手恢复。
- 阅读列：消息区与输入区都按 `max(26px, (100% - 900px)/2)` 居中（对齐参考项目 `#transcript` 的 880px 带）。
- 窄屏：`<=900px` 隐藏宽屏标题（把宽度让给智能体名，避免两个都截断）；`<=600px` 浮窗贴边、建议问题单列。
- 宽屏时隐藏右下浮球（`body.sa-wide-lock #sa-fab`），避免压着遮罩重复入口。

## 3. 顺带借来的对话体验

1. **「查看过程」聚合**：`buildToolCallsHtml(calls, runningIndex, live)`
   - 运行中 / 流式中途（`live=true`）：保持展开，逐条进度可见；
   - 终态 / 历史回放：折叠成 `查看过程 · N 次工具调用`（失败数、总耗时进 meta），点开看完整参数与结果；
   - 内部仍是原来的 `details.sa-tool-chip`，参数/结果/耗时展示不变。
2. **吸底滚动**：`msgStickBottom` 只在距底 `<=72px` 时跟随；用户上翻后流式输出不再把他拽回底部，
   底部出现「回到底部」圆钮，生成中带未读点。渲染路径 `scrollMessagesToBottom()` 不再每帧读 `scrollHeight`。
3. **表格不再拆金额**：`td` 由 `word-break: break-word` 改为 `overflow-wrap: break-word`，
   `¥198` 不会被拆成「¥19 / 8」。
4. **消息区 `overflow-x: hidden`**：表格自带横向滚动容器，外层再出横向滚动条只会多一条紫线。

## 4. 验证

```bash
node steam-ai-agent/test/wide-mode.test.js      # 35 条：CSS 形态/接线/过程折叠/吸底
node steam-ai-agent/test/render-perf.test.js    # 13 条：长会话脱水 + 工具签名
node steam-ai-agent/test/agent-runtime.test.js  # 全链路（无 hub 会话时 searchLocalDb 段有既有红基线）
```

`wide-mode.test.js` 的静态断言做过**变异验证**：删 `classList.add('sa-wide')`、删 `if (active) return body`、
删贴底判断，各自对应用例立刻变红。

视觉核对：`test/preview-wide.html`（GM_* 全 stub + 种子会话，零网络）用无头 Edge 截图，
覆盖宽屏 / 侧栏 / 窄屏宽屏 / 空会话欢迎页；`#diag` 哈希下页面内直接派发 `PointerEvent` 与
`KeyboardEvent`，校验拖动 100,40、双击回正 0,0、`Ctrl+Shift+W` 与 `Esc` 的状态迁移。
