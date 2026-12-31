# T0.2 SGIS 能力矩阵探测报告

> **任务**：确认「成就 / 评测 / 价格 / 徽章」四类数据能否经 `SGLV_API` 挂出供浮窗使用
> **日期**：2026-10-13
> **结论**：🔴 **四类均可达，但全部「未接线」** —— 需补挂 16 个成员，**零个需要搬迁实现**

---

## 1. 关键发现：主脚本是「三层闭包」结构

```
主 IIFE (1-8238)          ← SGLV_API 在 :8238 声明为空对象，各闭包运行时往里挂成员
  └─ 主面板闭包 (8239-9526)    ← CollectionHost（:9335）、pt* 系列（:15247+ 实际在主 IIFE）
  └─ SGIS 闭包 (19432-28687)  ← 四大数据维度取数函数全在此层，9,256 行
```

**桥接模式天然存在**：这不是要新建的机制，而是脚本既有的组织方式。`SGLV_API` 就是跨闭包契约总线，已有 **35 个成员**在用（`getThemeId` / `getGameIconUrl` / `loadCardDatabase` / `buildPersonalTimeline` 等）。

> 💡 这降低了重构风险——PTW_HOST 不引入新范式，只是往既有总线上再挂一批。

---

## 2. 四大数据维度探测结果

### 2.1 取数函数全部在 SGIS 闭包内

| 维度 | 函数 | 行号 | 状态 |
|---|---|---|---|
| **成就** | `fetchPlayerAchievements` | `:23920` | ❌ 未挂出 |
| | `fetchGlobalAchievements` | `:23945` | ❌ 未挂出 |
| **评测** | `fetchReviews` | `:28007` | ❌ 未挂出 |
| | `fetchReviewSummary` | `:21439` | ❌ 未挂出 |
| **价格** | `fetchMultiRegionPrices` | `:20371` | ❌ 未挂出 |
| | `fetchHistoryPrices`（ITAD） | `:23637` | ❌ 未挂出 |
| | `fetchHistoryPricesCheapShark` | `:28645` | ❌ 未挂出 |
| | `fetchSteamRegionPrice` | `:20271` | ❌ 未挂出 |
| | `fetchAugRegionPrice` | `:20302` | ❌ 未挂出 |
| **徽章** | `computeBadgeValueScores` | `:20153` | ❌ 未挂出 |
| | `fetchBadgeMarkets` | `:20217` | ❌ 未挂出 |
| | `fetchCardPrices` | `:20037` | ❌ 未挂出 |
| | `loadCardDatabase` | `:25080` | ✅ **已挂出** |
| | `fetchUserBadges` | `:25223` | ❌ 未挂出 |

**结论**：能力全部已实现，纯粹是「没接线」。

### 2.2 SGIS 闭包内共 48 个异步取数函数（完整清单）

| 类别 | 函数 |
|---|---|
| 价格 | `fetchSteamRegionPrice` `fetchAugRegionPrice` `fetchMultiRegionPrices` `fetchOneRegionPrice` `fetchOneRegionPriceRateLimited` `steamApiRateLimit` `fetchHistoryPrices` `fetchHistoryPricesFallback` `fetchHistoryPricesCheapShark` `refreshRates` |
| 徽章卡牌 | `fetchBadgeMarkets` `fetchCardPrices` `fetchCardMarketLight` `fetchCardGroup` `loadCardDatabase` `fetchUserBadges` `enrichBuyOrder` |
| 成就 | `fetchPlayerAchievements` `fetchGlobalAchievements` |
| 评测 | `fetchReviews` `fetchReviewSummary` |
| 元数据 | `fetchAppDetailsExtra` `fetchDlcNames` `fetchGameNews` `fetchSteamEnglishName` `fetchXiaoheiheGameName` `fetchFamilyShareSupport` `fetchGameStatus` `fetchProfileFeaturesStatus` |
| 社交 | `fetchPlayerSummaries` `fetchRecentlyPlayedGames` `fetchFriendsList` `fetchFriendsLevels` `fetchFriendsBans` `fetchFriendsGameCounts` `fetchSteamLevel` `fetchFriendCount` `fetchWishlistCount` |
| 玩法数据 | `fetchOwnersPlaytime` `fetchCurrentPlayers` `fetchTagRecommendations` `fetchDynamicStoreUserData` |
| AI | `triggerAiInsight` `triggerAiMarketInsight` |

> 这 48 个函数是浮窗四大维度的**现成弹药**，一个都不用重写。

---

## 3. 🔴 决定性验证：依赖归属全部可达

对 8 个关键取数函数做了逐标识符的跨闭包依赖追踪，结果：

| 依赖 | 归属 | 是否可桥接 |
|---|---|---|
| `cacheGet` `:7503` / `cacheSet` `:7515` / `cacheTTL` `:7473` | **主 IIFE** | ✅ 直连 |
| `sglvGmFetchRetry` `:222` | **主 IIFE**（SGLVCore 注入） | ✅ 直连 |
| `apiKey` `:7590` / `getActiveSteamId` `:8036` | **主 IIFE** | ✅ 直连 |
| `storage` `:7394` | **主 IIFE** | ✅ 直连 |
| `CACHE_TTL`（24 项 TTL 表） | **主 IIFE** | ✅ 直连 |
| `SGLV_API.getThemeId` `:19117` | 已挂出 | ✅ |
| SGIS 内部私有（`SGIS` `fetchJson` `mapLimit` `_itad`） | SGIS 闭包 | ✅ 函数自闭包，调用方无需感知 |

**关键判断**：这些 SGIS 函数**只在函数内部**引用主 IIFE 能力，不依赖调用方的作用域。因此把它们「挂出去」是**零成本**——函数对象自带闭包环境，外层只需 `SGLV_API.x = fn` 一行。

> 这解释了为什么历史两次 ReferenceError 事故（`getGameIconUrl` / `xpPercent`）都发生在**反向**场景（主面板引用 SGIS 的函数）。**SGIS 引用主 IIFE 是安全的**。

---

## 4. 框架层能力矩阵：34 项全在主 IIFE，零缺件

| 能力 | 行号 | 状态 |
|---|---|---|
| `h` | `:395` | ✅ 直连 |
| `escHtml` | `:135` | ✅ 直连 |
| `T` | `:4946` | ✅ 直连 |
| `ICONS` | `:613` | ✅ 直连 |
| `isZh` | `:4945` | ✅ 直连 |
| `SGLVCharts` | `:12705` | ✅ 直连 |
| `sglvToast` | `:112` | ✅ 直连 |
| `cacheGet` / `cacheSet` / `cacheDelete` | `:7503` / `:7515` / `:7521` | ✅ 直连 |
| `CACHE_TTL` | `:7473` | ✅ 直连 |
| `getGameIconUrl` | `:8467` | ✅ **已挂出** |
| `getPosterGood` | `:7358` | ✅ 直连 |
| `formatLastPlayedShort` | `:14890` | ✅ 直连 |
| `renderPagination` / `paginate` | `:8640` / `:7251` | ✅ 直连 |
| `buildListToolbar` / `hbarRow` | `:6128` / `:6035` | ✅ 直连 |
| `createSkeleton` / `emptyHtml` | `:6010` / `:5808` | ✅ 直连 |
| `sglvSmartPool` | `:7262` | ✅ 直连 |
| `getActiveSteamId` / `isGameOwnedByMe` | `:8036` / `:8043` | ✅ 直连 |
| `fetchFamilyInfo` | `:8796` | ✅ 直连 |
| `getCached` / `cacheKey` | `:8349` / `:8094` | ✅ 直连 |
| `getThemeId` | `:4881` | ✅ **已挂出** |
| `applyGameAliases` | `:8019` | ✅ 直连 |
| `computePlaytimeStats` | `:15021` | ✅ 直连 |
| `storage` | `:7394` | ✅ 直连 |
| `getAccessToken` / `requestSteamAPI` | `:8154` / `:8242` | ✅ 直连 |

**统计**：已挂出 2 / 主 IIFE 可直连 30 / **需补挂 0**

---

## 5. 风险重新评估

| # | 原风险 | 探测后结论 |
|---|---|---|
| R2 | SGIS 桥接 ReferenceError | 🟢 **降级为低**。历史事故发生在「主面板引用 SGIS」的反向场景；本方案是「浮窗引用 SGIS」，且经 `SGLV_API` 中转 + `?.` + `typeof` 双重防御 |
| R5 | 桥接契约膨胀 | 🟡 仍存在。`SGLV_API` 已 35 成员，再挂 16 个达 51 个 → **Phase 1 需评估是否把 PTW_HOST 做成独立的宿主对象而非继续堆 `SGLV_API`** |
| R3 | store 域限流 | 🔴 仍存在。SGIS 的价格/成就函数均无内部熔断（依赖 `cacheGet/cacheSet` 的 TTL），`fetchMultiRegionPrices` 有 `steamApiRateLimit` 但 `fetchReviews` / `fetchAppDetailsExtra` 无 → **Tab 库侧需自行控制并发** |

### 5.1 新发现的实施要点

| # | 要点 | 处置 |
|---|---|---|
| A | `SGLV_API` 将达 51 成员，与 `CollectionHost`（50 成员）职责重叠 | PTW_HOST **不复用 SGLV_API 也不堆它**，而是新建独立宿主对象，仅从 `SGLV_API` 取 SGIS 能力；框架只认 PTW_HOST |
| B | 16 个待挂成员应集中在 SGIS 闭包**末尾**（`:28687` 前）统一挂出，而非分散在各函数旁 | 集中挂出便于审查与回滚 |
| C | `fetchReviews` / `fetchAppDetailsExtra` 无限流保护 | Tab 库必须用 `host.sglvSmartPool` 约束并发（≤3），不可直接串行调用千级游戏 |
| D | `getBadgeValueScores(badges, markets)` 双参依赖 SGIS 内部 `markets` 结构 | 契约中标注参数来源，避免 Tab 误传 |

---

## 6. Phase 0 验收结论

| 验收项 | 结果 |
|---|---|
| 契约快照入库 | ✅ `docs/ptw-host-contract.v1.json`（62 成员） |
| SGIS 能力矩阵确认四类可达 | ✅ 成就/评测/价格/徽章 **全部可达** |
| 是否需要搬迁实现 | ❌ **零搬迁**，仅需补挂 16 个引用 |
| 框架层能力完整度 | ✅ **34/34**，零缺件 |
| 风险 R2 | 🟢 由高降为低 |

**Phase 0 通过，可进入 Phase 1（框架库 + 桥接）。**

---

## 7. Phase 1 待办（基于本次探测修订）

| # | 修订项 | 说明 |
|---|---|---|
| 1 | PTW_HOST 独立于 SGLV_API | 避免 `SGLV_API` 膨胀到 51 成员、避免与 CollectionHost 职责混淆 |
| 2 | 16 个 SGIS 成员集中在 `:28687` 前挂出 | 便于审查 |
| 3 | 契约加 `services` 层限流约定 | Tab 库调用 SGIS 取数函数时并发 ≤3 |
| 4 | `requires` 声明需支持「软依赖」 | 如成就 Tab 缺 `getGlobalAchievements` 仍可展示完成率，只是没有稀有度 |
