# T0.3 Tab 库 `requires` 依赖声明规范

> **用途**：Tab 库声明自己依赖 `PTW_HOST` 的哪些能力，框架据此决定 Tab 可用性
> **核心原则**：🔴 **单个能力缺失只降级该 Tab，不影响其他 Tab**（非全或无）

---

## 1. 声明格式

```js
SGLVPTW.registerTab({
    key: 'price',
    label: T.ptwTabPrice,
    icon: ICONS.chart,
    order: 60,
    requires: ['getOwnedGames', 'services.getAugmentedAppData'],  // 硬依赖
    softRequires: ['getHistoryPrices'],                          // 软依赖
    mount(container, ctx) { /* ... */ },
});
```

---

## 2. 硬依赖 vs 软依赖

| 类型 | 缺失时行为 | 适用场景 |
|---|---|---|
| **`requires`（硬）** | 该 Tab 显示「数据源不可用」卡片 + 缺失能力清单 + 重试按钮 | 没有它 Tab 无法工作 |
| **`softRequires`（软）** | Tab 正常打开，对应区块显示「该维度数据暂不可用」 | 锦上添花的能力 |

### 示例

```js
// 成就 Tab：稀有度需要全球成就数据，但完成率不需要
requires: ['getPlayerAchievements'],
softRequires: ['getGlobalAchievements'],
// → 缺 globalAchievements 时，仍展示完成率环形图，稀有度区块显示占位

// 价格 Tab：没有价格源完全无法工作
requires: ['getOwnedGames'],
softRequires: ['services.getAugmentedAppData', 'getHistoryPrices', 'getMultiRegionPrices'],
```

---

## 3. 框架侧能力探测流程

```js
function probe(host, requires, soft) {
    const missingHard = requires.filter(k => !resolve(host, k));
    const missingSoft = soft.filter(k => !resolve(host, k));
    return {
        available: missingHard.length === 0,
        missingHard, missingSoft,
    };
}

// 支持 'a.b.c' 路径解析
function resolve(host, path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), host);
}
```

---

## 4. 降级 UI 规范

### 4.1 硬依赖缺失

```html
<div class="sglv-ptw-degraded">
    <svg class="sglv-ptw-degraded-icon">⚠</svg>
    <div class="sglv-ptw-degraded-title">该数据源不可用</div>
    <div class="sglv-ptw-degraded-desc">缺失能力：getPlayerAchievements</div>
    <div class="sglv-ptw-degraded-desc">该功能需要更新脚本版本，或检查 API Key 配置</div>
    <button class="sglv-ptw-btn-retry">重试探测</button>
</div>
```

### 4.2 软依赖缺失

在对应区块位置显示内联占位，**不遮挡其他区块**：

```html
<div class="sglv-ptw-soft-missing">
    稀有度数据暂不可用（需访问 Steam 全球成就接口）
</div>
```

---

## 5. Tab 库自身加载失败的降级

| 情况 | 表现 |
|---|---|
| Tab 库 JS 未加载 | 该 Tab **按钮不渲染**（框架只渲染已注册的 Tab） |
| Tab 库注册时抛错 | 框架捕获 → 记入 `diagnostics` → 控制台警告，其余 Tab 正常 |
| Tab 的 `mount` 执行时抛错 | 该 pane 显示错误卡片 + 堆栈摘要，**其他 pane 不受影响** |
| 框架库整体未加载 | 主脚本 `showFallback()` 显示提示卡（见 Phase 1 T1.6） |

```js
// mount 错误隔离
try {
    tab.mount(pane, ctx);
} catch (e) {
    console.error(`[PTW] Tab "${tab.key}" mount 失败`, e);
    pane.innerHTML = renderErrorCard(tab, e);
    ctx.diagnostics.push({ tab: tab.key, error: e.message });
}
```

---

## 6. 诊断接口（供设置面板与排障）

```js
SGLVPTW.diagnose() // → {
    //   framework: { loaded: true, version: '1.0.0' },
    //   host: { apiVersion: 1, missing: ['fetchReviews'] },
    //   tabs: [
    //     { key:'overview', status:'ok' },
    //     { key:'price',    status:'degraded', missing:['getHistoryPrices'] },
    //     { key:'achieve',  status:'error', error:'...' }
    //   ]
    // }
```

**用途**：
1. 设置面板显示「诊断」按钮，一键输出诊断报告
2. 用户报障时可直接截图此输出
3. CI 契约快照测试的比对基线

---

## 7. 契约变更规则

| 变更类型 | 要求 |
|---|---|
| 新增成员 | `apiVersion` 不变，但消费方**必须**容错 `undefined` |
| 废弃成员 | 标记 `deprecated: true`，保留 2 个版本后再删 |
| 语义变更 | **必须**提升 `apiVersion`，并同步更新 `ptw-host-contract.v1.json` |
| 移除成员 | 提升 `apiVersion`（→ v2），旧框架拒绝 init 并降级 |

**校验**：Phase 5 T5.4 会做契约快照测试，成员名单/类型变更需显式更新快照文件。

---

## 8. 各 Tab 依赖声明草案

| Tab | `requires` | `softRequires` |
|---|---|---|
| overview | `getOwnedGames` | — |
| all | `getOwnedGames`, `renderPagination` | `applyGameAliases` |
| family | `getFamilyInfo` | `getOwnedGames` |
| calendar | `getOwnedGames` | `getAcquiredMap` |
| achievements | `getPlayerAchievements` | `getGlobalAchievements`, `applyGameAliases` |
| price | `getOwnedGames` | `services.getAugmentedAppData`, `getHistoryPrices`, `getMultiRegionPrices` |
| value | `getOwnedGames` | `loadCardDatabase`, `getBadgeValueScores`, `services.getCheapSharkDeals` |
| trend | `getOwnedGames` | — |

> 注：`value` Tab 的硬依赖刻意宽松——没有卡牌数据库也能展示徽章基础信息，只是没有市场估价。
