// ==UserScript==
// @name         Steam 许可分类器
// @namespace    https://steamkit.cn/scripts/slc
// @version      2.6.6
// @description  对 Steam 账户许可按商店、零售、礼物、免费智能分类，提供许可分布、月度占比、许可频率、增加曲线、日历热力等统计图表，支持排除免费、搜索排序、绝版游戏检查、相同许可分析、CDKey 批量激活、CSV/JSON 导出、本地缓存与备份还原。
// @author       SmallFork
// @match        https://store.steampowered.com/account/licenses*
// @grant        GM_info
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        GM_getResourceText
// @grant        unsafeWindow
// @resource     delistedData https://raw.githubusercontent.com/SmallFork/json/main/steam_delisted_apps.json
// @connect      store.steampowered.com
// @connect      raw.githubusercontent.com
// @license      MIT
// @tag          Steam
// @homepageURL  https://steamkit.cn/scripts/slc
// @icon         data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='48' fill='%23171a21'/><rect x='28' y='18' width='44' height='56' rx='4' fill='%2366c0f4' opacity='.9'/><rect x='34' y='28' width='32' height='4' rx='2' fill='%23171a21' opacity='.5'/><rect x='34' y='36' width='24' height='4' rx='2' fill='%23171a21' opacity='.5'/><rect x='34' y='44' width='28' height='4' rx='2' fill='%23171a21' opacity='.5'/><circle cx='38' cy='58' r='5' fill='%234caf50'/><circle cx='50' cy='58' r='5' fill='%23ff9800'/><circle cx='62' cy='58' r='5' fill='%239c27b0'/><circle cx='50' cy='68' r='5' fill='%23e91e63'/></svg>
// ==/UserScript==

(function() {
    'use strict';

    // ==================== 配置 ====================
    const CFG = {
        PAGE_SIZE: 50, DEBOUNCE: 150, BLOB_CLEANUP: 500,
        DATE_W: 160, DAY_MS: 864e5, OBS_DEBOUNCE: 150,
        STICKY: 0,
        REDEEM_MAX: 9, REDEEM_WAIT: 20,
        MAX_PAGES: 3000, PAGE_DELAY: 150,
        CACHE_TTL: 7 * 864e5, // 缓存有效期 7 天（毫秒）
        INCREMENTAL_MAX_PAGES: 500, // 增量加载兜底：最多抓取页数，防止缓存指纹失配导致死循环
        STALE_CACHE_THRESHOLD: 30, // 连续全新页达到此数时判定缓存失效（提高阈值避免大量新增时误判）
        STALE_CACHE_RATIO: 0.5 // 全新行占比超过此比例且持续STALE_CACHE_THRESHOLD页时才判定缓存失效
    };

    // ==================== I18N ====================
    const ZH = {
        store:'商店',retail:'零售',free:'免费',gift:'礼物',all:'全部',total:'总计',
        pageTitle:'{nickname} 的许可',searchPlaceholder:'搜索游戏名称...',
        showAll:'显示全部',pagedView:'分页显示',prev:'上一页',next:'下一页',
        historyLink:'消费历史记录',
        dateFrom:'从',dateTo:'到',
        sortBy:'排序',nameAsc:'名称 A-Z',nameDesc:'名称 Z-A',dateLabel:'日期',clearFilter:'清除筛选',
        donutTitle:'许可分布详情',
        analysisBtn:'许可分析',tabDonut:'许可分布',tabYear:'年份',tabPredict:'许可频率',tabTrend:'增加曲线',tabCal:'日历热力',tabDelisted:'绝版检查',tabDelistedStats:'绝版分析',tabSimilar:'相同许可',
        exportCSV:'CSV',exportJSON:'JSON',exportFailed:'导出失败',exportNoData:'导出失败: 没有数据',exportSuccess:'导出成功',
        csvDate:'日期',csvName:'名称',csvCategory:'分类',csvDetails:'获取方式',
        redeemBtn:'激活',redeemTitle:'CDKey 批量激活',
        redeemPlaceholder:'输入CDKey，支持批量激活',
        activateBtn:'激活Key',pasteBtn:'粘贴',clearBtn:'清空',copySub:'复制Sub',noSubData:'没有可复制的Sub',pasteNoKey:'没提取到Key',pasteKeyCount:'共提取{count}个Key',
        indexLabel:'#',resultLabel:'结果',itemLabel:'项目',
        success:'成功',redeeming:'激活中',waiting:'等待中',
        copyFailed:'复制失败Key',noFailedKeys:'没有失败的Key',copiedKeys:'复制成功',clearHistory:'清空历史',
        redeemDone:'激活完成：共{total}个，成功{success}个，失败{fail}个',
        noRedeemRecord:'暂无激活记录，输入CDKey后点击「激活Key」开始',
        coverEmpty:'激活游戏后此处显示封面',
        totalLabel:'总计',successLabel:'成功',failLabel:'失败',
        networkError:'网络错误或超时',othersError:'其他错误',
        invalidKey:'无效激活码',duplicateKey:'重复激活',rateLimit:'次数上限',regionRestrict:'地区限制',alreadyOwned:'已拥有',missingDep:'缺少主游戏',walletCode:'这是充值码',successDetail:'激活成功',
        withoutFree:'排除免费',freeDisabled:'已排除免费，无法查看免费分类',yearTitle:'年份',noData:'暂无数据',
        mpTitle:'月度占比',mpMonths:'月份数',mpPeak:'峰值',mpPerMonth:'款/月',mpAdded:'许可',tabMp:'月度占比',backLabel:'返回',
        calendarTitle:'日历热力图',calendarNoData:'没有数据',calendarLess:'少',calendarMore:'多',countUnit:'个',
        filterCleared:'已清除筛选',clearCache:'清除缓存并刷新',clearCacheConfirm:'确定要清除所有缓存并刷新页面吗？',confirmOk:'确定',confirmCancel:'取消',noKeyInput:'没有输入Key',inputCleared:'已清空',
        backupExport:'备份',backupImport:'还原',backupPreparing:'正在收集缓存数据…',backupReading:'正在读取备份文件…',backupDone:'缓存备份已导出（{rows} 行 / {covers} 封面 / {size}）',backupImportConfirm:'还原将覆盖当前全部缓存（备份含 {rows} 行）。请仅还原自己或完全可信来源的备份，确定继续？',backupImportDuringLoad:'页面正在后台加载数据；还原将覆盖缓存（备份含 {rows} 行）并在完成后自动刷新、中断本次加载。建议直接还原而不要等待加载，确定继续？',backupImportDone:'缓存已恢复（{rows} 行 / {covers} 封面），即将刷新页面',backupInvalid:'备份文件无效或与当前脚本版本不兼容',backupFailed:'备份操作失败：{msg}',cacheInfo:'缓存信息',ciScriptVer:'脚本版本',ciIdbDb:'数据库',ciIdbRows:'缓存许可行（条数 · 占用）',ciIdbCovers:'绝版封面缓存（条数）',ciFps:'指纹缓存（条数 · 更新时间）',ciLsKeys:'localStorage 键（占用）',ciQuota:'浏览器存储用量（已用 / 配额）',ciDomRows:'当前页面数据行数',ciCounts:'当前统计总数',officialSite:'官网：steamkit.cn',
        monthlyDistribution:'月度分布',
        similarTitle:'相同许可猜测',similarPrefixLen:'前缀单词数',similarCount:'数量',
        dataNote:'数据仅供参考，实际以系统记录为准',
        trendTitle:'许可增加曲线',trendCumulative:'累加模式',
        predictTitle:'添加许可频率分析',
        predictDays:'天',
        predictNextDate:'预计下次添加',predictLastDate:'最后添加日期',
        predictTotalGames:'添加许可总天数',predictTotalItems:'非免费许可总数',
        predictAvgPerDay:'平均每日许可数',predictOverallAvg:'平均间隔',
        predictYearAvg:'年均间隔',predictYearCount:'添加天数',
        predictYearLicenses:'许可数',predictDailyLicenses:'每日许可数',predictYearRatio:'一年占比',predictNote:'基于历史数据预测，仅供参考',
        delistedTitle:'绝版游戏检查',delistedTotal:'绝版总数',delistedOwned:'已拥有',delistedMissing:'未拥有',
        delistedOwnership:'绝版拥有率',delistedSearch:'搜索绝版游戏...',delistedFetching:'正在获取游戏库...',
        delistedStatsTitle:'绝版分析',delistedStatsHeat:'下架月份热力图',delistedStatsBar:'下架年份柱状图',delistedStatsPie:'类别分布',delistedNoDate:'无下架日期',
        delistedFetchFail:'获取游戏库失败',delistedNoData:'暂无绝版游戏数据',delistedLoaded:'已加载绝版数据',
        typeDelisted:'已下架',typePurchaseDisabled:'已禁售',typeF2P:'F2P不可用',typeRetailOnly:'仅零售',typeTestApp:'测试应用',
        delistedOwners:'拥有占比',delistedDate:'下架时间',delistedCardName:'游戏名称',delistedCover:'封面',
        autoLoadingLicenses:'正在加载入库记录...',
        autoLoadingDone:'入库记录加载完成，共 {count} 条',autoLoadingError:'加载入库记录失败: {msg}',
        autoLoadingRedirect:'检测到非第一页，正在跳转以加载全部记录...',
        loadStatusInit:'正在加载入库记录，请耐心等待...',
        loadStatusCache:'正在恢复缓存...',
        loadStatusCheck:'正在检查新增 (已对比 {count} 条)...',
        loadStatusFetch:'正在加第{page}页... ({loaded}/{total})...',
        loadStatusDone:'加载完成',
    };
    const ZH_TW = { ...ZH, free:'贈品',gift:'禮物',total:'總計',pageTitle:'{nickname} 的授權',
        searchPlaceholder:'搜尋遊戲名稱...',showAll:'顯示全部',pagedView:'分頁顯示',
        historyLink:'消費歷史記錄',dateFrom:'從',
        nameAsc:'名稱 A-Z',nameDesc:'名稱 Z-A',clearFilter:'清除篩選',
        donutTitle:'許可分佈詳情',
        analysisBtn:'許可分析',tabDonut:'許可分佈',tabYear:'年份',tabPredict:'許可頻率',tabTrend:'增加曲線',tabCal:'日曆熱力',tabDelisted:'絕版檢查',tabDelistedStats:'絕版分析',tabSimilar:'相同許可',
        exportFailed:'匯出失敗',exportNoData:'匯出失敗: 沒有資料',exportSuccess:'匯出成功',
        csvName:'名稱',csvCategory:'分類',csvDetails:'取得方式',
        redeemPlaceholder:'輸入CDKey，支持批量激活',
        pasteBtn:'貼上',clearBtn:'清空',copySub:'複製Sub',noSubData:'沒有可複製的Sub',pasteNoKey:'沒提取到Key',pasteKeyCount:'共提取{count}個Key',
        indexLabel:'#',resultLabel:'結果',itemLabel:'項目',
        success:'成功',
        copyFailed:'複製失敗Key',noFailedKeys:'沒有失敗的Key',copiedKeys:'複製成功',clearHistory:'清空歷史',
        redeemDone:'激活完成：共{total}個，成功{success}個，失敗{fail}個',
        noRedeemRecord:'暫無激活記錄，輸入CDKey後點擊「激活Key」開始',
        coverEmpty:'激活遊戲後此處顯示封面',
        totalLabel:'總計',successLabel:'成功',failLabel:'失敗',
        networkError:'網路錯誤或超時',othersError:'其他錯誤',
        invalidKey:'無效激活碼',duplicateKey:'重複激活',rateLimit:'次數上限',regionRestrict:'地區限制',alreadyOwned:'已擁有',missingDep:'缺少主遊戲',walletCode:'這是充值碼',successDetail:'激活成功',
        withoutFree:'排除免費',freeDisabled:'已排除免費，無法查看免費分類',yearTitle:'年份',noData:'暫無數據',
        mpTitle:'月度佔比',mpMonths:'月份數',mpPeak:'峰值',mpPerMonth:'款/月',mpAdded:'許可',tabMp:'月度佔比',backLabel:'返回',
        calendarTitle:'日曆熱力圖',calendarNoData:'沒有數據',calendarLess:'少',calendarMore:'多',countUnit:'個',
        filterCleared:'已清除篩選',clearCache:'清除快取並重新整理',clearCacheConfirm:'確定要清除所有快取並重新整理嗎？',confirmOk:'確定',confirmCancel:'取消',noKeyInput:'沒有輸入Key',inputCleared:'已清空',
        backupExport:'備份',backupImport:'還原',backupPreparing:'正在收集快取資料…',backupReading:'正在讀取備份檔案…',backupDone:'快取備份已匯出（{rows} 行 / {covers} 封面 / {size}）',backupImportConfirm:'還原將覆蓋當前全部快取（備份含 {rows} 行）。請僅還原自己或完全可信來源的備份，確定繼續？',backupImportDuringLoad:'頁面正在背景載入資料；還原將覆蓋快取（備份含 {rows} 行）並在完成後自動重新整理、中斷本次載入。建議直接還原而不要等待載入，確定繼續？',backupImportDone:'快取已恢復（{rows} 行 / {covers} 封面），即將重新整理頁面',backupInvalid:'備份檔案無效或與當前腳本版本不相容',backupFailed:'備份操作失敗：{msg}',cacheInfo:'快取資訊',ciScriptVer:'腳本版本',ciIdbDb:'資料庫',ciIdbRows:'快取許可行（條數 · 佔用）',ciIdbCovers:'絕版封面快取（條數）',ciFps:'指紋快取（條數 · 更新時間）',ciLsKeys:'localStorage 鍵（佔用）',ciQuota:'瀏覽器儲存用量（已用 / 配額）',ciDomRows:'當前頁面資料行數',ciCounts:'當前統計總數',officialSite:'官網：steamkit.cn',
        monthlyDistribution:'月度分布',
        similarTitle:'相同許可猜測',similarPrefixLen:'前綴單詞數',similarCount:'數量',
        dataNote:'數據僅供參考，實際以系統記錄為準',
        trendTitle:'許可增加曲線',trendCumulative:'累加模式',
        predictTitle:'添加許可頻率分析',
        predictDays:'天',
        predictNextDate:'預計下次添加',predictLastDate:'最後添加日期',
        predictTotalGames:'添加許可總天數',predictTotalItems:'非免費許可總數',
        predictAvgPerDay:'平均每日許可數',predictOverallAvg:'平均間隔',
        predictYearAvg:'年均間隔',predictYearCount:'添加天數',
        predictYearLicenses:'許可數',predictDailyLicenses:'每日許可數',predictYearRatio:'一年占比',predictNote:'基於歷史數據預測，僅供參考',
        delistedTitle:'絕版遊戲檢查',delistedTotal:'絕版總數',delistedOwned:'已擁有',delistedMissing:'未擁有',
        delistedOwnership:'絕版擁有率',delistedSearch:'搜尋絕版遊戲...',delistedFetching:'正在獲取遊戲庫...',
        delistedStatsTitle:'絕版分析',delistedStatsHeat:'下架月份熱力圖',delistedStatsBar:'下架年份柱狀圖',delistedStatsPie:'類別分佈',delistedNoDate:'無下架日期',
        delistedFetchFail:'獲取遊戲庫失敗',delistedNoData:'暫無絕版遊戲數據',delistedLoaded:'已載入絕版數據',
        typeDelisted:'已下架',typePurchaseDisabled:'已禁售',typeF2P:'F2P不可用',typeRetailOnly:'僅零售',typeTestApp:'測試應用',
        delistedOwners:'擁有佔比',delistedDate:'下架時間',delistedCardName:'遊戲名稱',delistedCover:'封面',
        autoLoadingLicenses:'正在載入入庫記錄...',
        autoLoadingDone:'入庫記錄載入完成，共 {count} 條',autoLoadingError:'載入入庫記錄失敗: {msg}',
        autoLoadingRedirect:'檢測到非第一頁，正在跳轉以載入全部記錄...',
        loadStatusInit:'正在載入入庫記錄，請耐心等待...',
        loadStatusCache:'正在恢復快取...',
        loadStatusCheck:'正在檢查新增 (已對比 {count} 條)...',
        loadStatusFetch:'正在載入第{page}頁... ({loaded}/{total})...',
        loadStatusDone:'載入完成',
    };
    const EN = { ...ZH, store:'Store',retail:'Retail',free:'Free',gift:'Gift',all:'All',total:'Total',
        pageTitle:"{nickname}'s Licenses",searchPlaceholder:'Search game name...',
        showAll:'Show All',pagedView:'Paged',prev:'Prev',next:'Next',
        historyLink:'Purchase History',
        dateFrom:'From',dateTo:'To',
        sortBy:'Sort',nameAsc:'Name A-Z',nameDesc:'Name Z-A',dateLabel:'Date',clearFilter:'Clear Filters',
        donutTitle:'License Distribution Detail',
        analysisBtn:'Analysis',tabDonut:'Distribution',tabYear:'Year',tabPredict:'Frequency',tabTrend:'Trend',tabCal:'Heatmap',tabDelisted:'Delisted',tabDelistedStats:'Delisted Stats',tabSimilar:'Similar',
        exportFailed:'Export Failed',exportNoData:'Export failed: No data',exportSuccess:'Export successful',
        csvDate:'Date',csvName:'Name',csvCategory:'Category',csvDetails:'Source',
        redeemBtn:'Redeem',redeemTitle:'Batch CDKey Activation',
        redeemPlaceholder:'Enter CDKeys, supports batch activation',
        activateBtn:'Redeem Keys',pasteBtn:'Paste',clearBtn:'Clear',copySub:'Copy Sub',noSubData:'No Sub data to copy',pasteNoKey:'No keys extracted',pasteKeyCount:'Extracted {count} keys',
        indexLabel:'#',resultLabel:'Result',itemLabel:'Item',
        success:'Success',redeeming:'Redeeming',waiting:'Waiting',
        copyFailed:'Copy Failed Keys',noFailedKeys:'No failed keys',copiedKeys:'Copied successfully',clearHistory:'Clear History',
        redeemDone:'Activation complete: {total} total, {success} succeeded, {fail} failed',
        noRedeemRecord:'No activation records yet. Enter CDKeys and click "Redeem Keys"',
        coverEmpty:'Game covers appear here after activation',
        totalLabel:'Total',successLabel:'Success',failLabel:'Failed',
        networkError:'Network error/timeout',othersError:'Other error',
        invalidKey:'Invalid key',duplicateKey:'Duplicate key',rateLimit:'Rate limit',regionRestrict:'Region restricted',alreadyOwned:'Already owned',missingDep:'Missing dependency',walletCode:'Wallet code',successDetail:'Activated',
        withoutFree:'Without Free',freeDisabled:'Free excluded, cannot view free category',yearTitle:'Year',noData:'No data',
        mpTitle:'Monthly Share',mpMonths:'Months',mpPeak:'Peak',mpPerMonth:'/mo',mpAdded:'added',tabMp:'Monthly',backLabel:'Back',
        calendarTitle:'Calendar Heatmap',calendarNoData:'No data',calendarLess:'Less',calendarMore:'More',countUnit:'',
        filterCleared:'Filters cleared',clearCache:'Clear cache & reload',clearCacheConfirm:'Are you sure you want to clear all cache and reload?',confirmOk:'Confirm',confirmCancel:'Cancel',noKeyInput:'No keys entered',inputCleared:'Cleared',
        backupExport:'Backup',backupImport:'Restore',backupPreparing:'Collecting cache data…',backupReading:'Reading backup file…',backupDone:'Backup exported ({rows} rows / {covers} covers / {size})',backupImportConfirm:'Restoring will overwrite all current cache (backup contains {rows} rows). Only restore backups from yourself or fully trusted sources. Continue?',backupImportDuringLoad:'The page is still loading data in the background; restoring will overwrite the cache (backup contains {rows} rows) and auto-reload, cancelling the load. Restoring now is recommended — continue?',backupImportDone:'Cache restored ({rows} rows / {covers} covers). Reloading…',backupInvalid:'Invalid backup file or incompatible with current script version',backupFailed:'Backup operation failed: {msg}',cacheInfo:'Cache info',ciScriptVer:'Script version',ciIdbDb:'Database',ciIdbRows:'Cached license rows (count · size)',ciIdbCovers:'Delisted cover cache (count)',ciFps:'Fingerprint cache (count · updated)',ciLsKeys:'localStorage keys (size)',ciQuota:'Browser storage usage (used / quota)',ciDomRows:'Rows on page',ciCounts:'Current count total',officialSite:'Website: steamkit.cn',
        monthlyDistribution:'Monthly Distribution',
        similarTitle:'Similar License Guess',similarPrefixLen:'Prefix Words',similarCount:'Count',
        dataNote:'Data is for reference only, actual records prevail',
        trendTitle:'License Growth Trend',trendCumulative:'Cumulative',
        predictTitle:'Add License Frequency',
        predictDays:'days',
        predictNextDate:'Predicted Next',predictLastDate:'Last Added',
        predictTotalGames:'Total License Days',predictTotalItems:'Non-free Licenses',
        predictAvgPerDay:'Avg Licenses/Day',predictOverallAvg:'Avg Interval',
        predictYearAvg:'Year Avg',predictYearCount:'Add Days',
        predictYearLicenses:'Licenses',predictDailyLicenses:'Daily Licenses',predictYearRatio:'Year Ratio',predictNote:'Prediction based on historical data, for reference only',
        delistedTitle:'Delisted Games Check',delistedTotal:'Total Delisted',delistedOwned:'Owned',delistedMissing:'Missing',
        delistedOwnership:'Delisted Ownership',delistedSearch:'Search delisted games...',delistedFetching:'Fetching game library...',
        delistedStatsTitle:'Delisted Analysis',delistedStatsHeat:'Delisted Month Heatmap',delistedStatsBar:'Delisted by Year',delistedStatsPie:'Type Distribution',delistedNoDate:'No date',
        delistedFetchFail:'Failed to fetch game library',delistedNoData:'No delisted game data',delistedLoaded:'Delisted data loaded',
        typeDelisted:'Delisted',typePurchaseDisabled:'Purchase Disabled',typeF2P:'F2P Unavailable',typeRetailOnly:'Retail Only',typeTestApp:'Test App',
        delistedOwners:'Owner %',delistedDate:'Delisted Date',delistedCardName:'Name',delistedCover:'Cover',
        autoLoadingLicenses:'Loading licenses...',
        autoLoadingDone:'Loaded {count} licenses',autoLoadingError:'Failed to load licenses: {msg}',
        autoLoadingRedirect:'Not on first page, redirecting to load all records...',
        loadStatusInit:'Loading licenses, please wait...',
        loadStatusCache:'Restoring from cache...',
        loadStatusCheck:'Checking for updates (compared {count})...',
        loadStatusFetch:'Loading page {page}... ({loaded}/{total})...',
        loadStatusDone:'Loading complete',
    };
    const I18N = { 'zh-CN': ZH, 'zh-TW': ZH_TW, 'zh-HK': ZH_TW, 'zh-MO': ZH_TW, 'en': EN };
    let locale = 'zh-CN';
    function detectLang() {
        const l = (document.documentElement.lang || '').trim().toLowerCase().replace(/_/g, '-');
        if (!l) return 'en';
        if (l === 'zh-tw' || l === 'zh-hk' || l === 'zh-mo' || l.includes('hant')) return 'zh-TW';
        if (l.startsWith('zh')) return 'zh-CN';
        if (l.startsWith('en')) return 'en';
        return 'en';
    }
    const t = k => I18N[locale]?.[k] ?? ZH[k] ?? k;
    const stopEv = (e, fn) => { e.stopPropagation(); e.preventDefault(); fn?.(); };

    // 让出主线程：优先 scheduler.yield()（Chrome 129+，无 4ms 定时器钳制，且以"继续当前工作"的
    // 优先级调度、不插队渲染）；回退到 MessageChannel 宏任务（同样无钳制）。
    // 仅用于长任务处理中的让出；带延时的限速等待仍用 setTimeout
    const yieldToMain = (() => {
        if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') return () => scheduler.yield();
        const ch = new MessageChannel();
        const queue = [];
        ch.port1.onmessage = () => { queue.shift()?.(); };
        return () => new Promise(resolve => { queue.push(resolve); ch.port2.postMessage(0); });
    })();

    function toast(msg, type = 'info', ms = 3000) {
        const el = document.createElement('div');
        el.className = `slc-toast slc-toast--${type}`; el.textContent = msg;
        document.body.appendChild(el);
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('slc-toast--visible')));
        let timer = null, hidden = false;
        const hide = () => {
            if (hidden) return; hidden = true;
            if (timer) { clearTimeout(timer); timer = null; }
            el.classList.remove('slc-toast--visible');
            setTimeout(() => el.remove(), 300);
        };
        // ms<=0：长驻提示，不自动隐藏，由调用方持有句柄手动关闭
        if (ms > 0) timer = setTimeout(hide, ms);
        el.addEventListener('click', hide);
        return { el, hide };
    }

    function showConfirm(msg) {
        return new Promise(resolve => {
            const modal = document.createElement('div');
            modal.className = 'slc-confirm-modal';
            modal.innerHTML = `<div class="slc-confirm-card"><div class="slc-confirm-icon"><svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg></div><div class="slc-confirm-msg">${escHtml(msg)}</div><div class="slc-confirm-btns"><button class="slc-confirm-cancel">${escHtml(t('confirmCancel'))}</button><button class="slc-confirm-ok">${escHtml(t('confirmOk'))}</button></div></div>`;
            document.body.appendChild(modal);
            requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('visible')));
            let done = false;
            const onKey = e => { if (e.key === 'Escape') close(false); };
            const close = (result) => {
                if (done) return; done = true;
                document.removeEventListener('keydown', onKey);
                modal.classList.remove('visible');
                setTimeout(() => modal.remove(), 250);
                resolve(result);
            };
            modal.querySelector('.slc-confirm-ok').addEventListener('click', () => close(true));
            modal.querySelector('.slc-confirm-cancel').addEventListener('click', () => close(false));
            modal.addEventListener('click', e => { if (e.target === modal) close(false); });
            document.addEventListener('keydown', onKey);
        });
    }

    // ==================== SVG 公共属性 ====================
    const _S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

    // ==================== 分类 ====================
    const MATCH_CFG = [
        { id:'store', color:'#3b82f6', icon:`<svg ${_S}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`, kw:['Steam 商店','Steam Store'] },
        { id:'retail', color:'#eab308', icon:`<svg ${_S}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a4 4 0 0 0-8 0v2"/><line x1="12" y1="16" x2="12" y2="12"/></svg>`, kw:['零售','Retail'] },
        { id:'free', color:'#10b981', icon:`<svg ${_S}><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>`, kw:['免费赠送','贈品','Complimentary'] },
        { id:'gift', color:'#ec4899', icon:`<svg ${_S}><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>`, kw:['礼物','玩家通行证','禮物','招待券','Gift','Guest Pass'] }
    ];
    const CATS = ['store','retail','gift','free'].map(id => {
        const c = MATCH_CFG.find(x => x.id === id);
        return { id, color: c.color, icon: c.icon, get label() { return t(id); } };
    });
    const ALL_TYPE = Object.freeze({ id:'all', get label(){ return t('all'); }, color:'#4792c4', icon:`<svg ${_S}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>` });
    const CAT_RE = new Map(MATCH_CFG.map(c => [
        new RegExp(c.kw.map(s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'i'), c.id
    ]));
    const isNoFree = () => state.noFree && state.filter !== 'free';
    const chartCounts = () => {
        if (!isNoFree()) return state.counts;
        const m = new Map(CATS.map(c => [c.id, 0])); let tot = 0;
        for (const c of CATS) { if (c.id==='free') continue; const v = state.counts.get(c.id)||0; m.set(c.id,v); tot+=v; }
        m.set('total',tot); return m;
    };
    const chartCats = () => isNoFree() ? CATS.filter(c=>c.id!=='free') : CATS;

    const SEL = { tbl:'table.account_table', tb:'table.account_table tbody', hdr:'h2', fc:'#steam-license-filter' };
    const VER = GM_info.script.version;
    const disposers = [];

    const state = {
        filter:'all', filterCls:'', search:'', page:1,
        showAll:false, totalPages:1,
        counts: new Map([...CATS.map(c=>[c.id,0]),['total',0]]),
        dateFrom:'', dateTo:'', sortBy:'date-desc', noFree:false,
        isProcessing: false, isLoading: false, cachedTb: null, cachedDataRows: null,
        timers: { search: null, obs: null },
        obs: null
    };

    const getSessionID = () => { try { return unsafeWindow.g_sessionID || window.g_sessionID || ''; } catch { return window.g_sessionID || ''; } };

    // ==================== 样式 ====================
    const _rgba = (h, a) => { const v = parseInt(h.slice(1), 16); return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`; };
    const _catCSS = CATS.flatMap(c => [
        `table.account_table tbody tr[data-category="${c.id}"]{background:${_rgba(c.color, .15)}}`,
        `table.account_table tbody tr[data-category="${c.id}"]:hover{background:${_rgba(c.color, .25)}}`,
        `table.account_table tbody.filter-${c.id} tr[data-category]:not([data-category="${c.id}"]){display:none}`
    ]);
    const CSS_CRITICAL = [
        ':root{--bg-page:#0B1120;--bg-card:#1E293B;--border-card:#334155;--text-primary:#F1F5F9;--text-secondary:#94A3B8;--accent-blue:#3B82F6;--accent-amber:#F59E0B;--accent-pink:#EC4899;--accent-green:#10B981;--accent-purple:#8B5CF6;--radius-md:8px;--radius-lg:12px;--shadow-sm:0 2px 8px rgba(0,0,0,.3);--transition:all .2s ease}',
        'table.account_table{margin-top:0;border-collapse:separate;border-spacing:0;contain:layout paint}',
        'table.account_table tr{transition:background-color .2s ease;contain:layout}',
        `table.account_table th{position:sticky;top:var(--filter-h,${CFG.STICKY}px);z-index:99;background:#0B1120;text-transform:none;font-size:13px;font-weight:bold;color:#F1F5F9;padding:12px 12px;border-bottom:1px solid #334155}`,
        `table.account_table td.license_date_col{width:${CFG.DATE_W}px!important;min-width:${CFG.DATE_W}px;white-space:nowrap;text-align:left}`,
        'table.account_table th.license_date_col{text-align:left}',
        'table.account_table td{padding:12px 12px;border-bottom:1px solid rgba(51,65,85,.5);color:#F1F5F9;vertical-align:middle}',
        'table.account_table tr:hover td{background:rgba(59,130,246,.08)}',
        '#steam-license-filter{margin:0 0 4px;padding:16px 20px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:var(--radius-lg);backdrop-filter:blur(4px);position:sticky;top:0;z-index:100;contain:layout;display:flex;flex-direction:column;gap:12px}',
        `.stats-row{display:flex;gap:10px;flex-wrap:wrap}`,
        `.stat-card{background:rgba(15,23,42,.6);border:1px solid var(--border-card);border-radius:var(--radius-md);padding:10px 16px;min-width:100px;text-align:center;cursor:pointer;position:relative;overflow:hidden}`,
        `.stat-card:hover{transform:translateY(-2px);border-color:var(--card-color,var(--accent-blue));background:rgba(59,130,246,.1);box-shadow:var(--shadow-sm)}`,
        `.stat-card.active{border-color:var(--card-color,var(--accent-blue));background:rgba(59,130,246,.15);box-shadow:var(--shadow-sm)}`,
        `.stat-card.active .stat-number,.stat-card.active .stat-label{color:var(--card-color,var(--accent-blue))}`,
        `.stat-card.disabled{opacity:.4;cursor:not-allowed}`,
        `.stat-number{font-size:1.5rem;font-weight:700;line-height:1.2;color:var(--text-primary)}`,
        `.stat-label{font-size:.7rem;letter-spacing:.5px;color:var(--text-secondary);margin-top:2px;display:flex;align-items:center;justify-content:center;gap:3px}`,
        `.stat-label svg{width:12px;height:12px;flex-shrink:0}`,
        `.stat-bar{height:3px;background:rgba(255,255,255,.08);border-radius:2px;margin-top:6px;overflow:hidden}`,
        `.stat-bar-fill{height:100%;border-radius:2px;transition:width .3s ease}`,
        `.stat-tools{display:flex;align-items:center;gap:4px;flex-wrap:wrap}`,
        `.tool-btn{background:rgba(15,23,42,.6)!important;border:1px solid var(--border-card)!important;border-radius:var(--radius-md)!important;padding:0 10px!important;font-size:13px!important;height:34px!important;width:auto!important;color:var(--text-secondary)!important;cursor:pointer;transition:var(--transition);display:flex;align-items:center;justify-content:center;box-sizing:border-box}`,
        `.tool-btn:hover{background:rgba(59,130,246,.2)!important;color:var(--text-primary)!important;border-color:var(--accent-blue)!important;transform:translateY(-1px)}`,
        `.toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px}`,
        `.toolbar .search-box{flex:2;min-width:180px;background:#0F172A;border:1px solid var(--border-card);border-radius:40px;padding:8px 16px;color:#F1F5F9;font-size:13px;outline:none;transition:var(--transition)}`,
        `.toolbar .search-box::placeholder{color:var(--text-secondary)}`,
        `.toolbar .search-box:focus{border-color:var(--accent-blue);box-shadow:0 0 0 2px rgba(59,130,246,.3)}`,
        `.adv-group{display:flex;align-items:center;gap:6px;flex-wrap:wrap}`,
        `.adv-lbl{color:var(--text-secondary);font-size:12px;white-space:nowrap}`,
        `.adv-date{position:relative;background:#0F172A!important;border:1px solid var(--border-card);border-radius:40px;color:#F1F5F9!important;padding:8px 16px;font-size:13px;outline:none;transition:var(--transition);color-scheme:dark;height:36px;width:140px;-webkit-appearance:none;appearance:none;box-sizing:border-box;line-height:normal;text-align:center}`,
        `.adv-date::-webkit-calendar-picker-indicator{opacity:0;cursor:pointer;width:20px;height:20px}`,
        `.adv-date::after{content:'';position:absolute;right:10px;top:50%;transform:translateY(-50%);width:16px;height:16px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='4' width='18' height='18' rx='2'/%3E%3Cline x1='16' y1='2' x2='16' y2='6'/%3E%3Cline x1='8' y1='2' x2='8' y2='6'/%3E%3Cline x1='3' y1='10' x2='21' y2='10'/%3E%3C/svg%3E") no-repeat center}`,
        `.adv-date::-webkit-datetime-edit,.adv-date::-webkit-datetime-edit-fields-wrapper,.adv-date::-webkit-datetime-edit-text,.adv-date::-webkit-datetime-edit-month-field,.adv-date::-webkit-datetime-edit-day-field,.adv-date::-webkit-datetime-edit-year-field{background:transparent;color:#F1F5F9}`,
        `.adv-date:focus{border-color:var(--accent-blue);box-shadow:0 0 0 2px rgba(59,130,246,.3)}`,
        `.adv-sort{background:#0F172A;border:1px solid var(--border-card);border-radius:40px;color:#F1F5F9;padding:8px 16px;font-size:13px;outline:none;transition:var(--transition);color-scheme:dark;height:36px;-webkit-appearance:none;appearance:none;box-sizing:border-box;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:32px;cursor:pointer}`,
        `.adv-sort option{background:#0B1120;color:var(--text-primary)}`,
        `.adv-sort:focus{border-color:var(--accent-blue);box-shadow:0 0 0 2px rgba(59,130,246,.3)}`,
        `.adv-clr{background:rgba(15,23,42,.6)!important;border:1px solid var(--border-card)!important;border-radius:40px!important;padding:0 10px!important;font-size:13px!important;height:36px!important;width:auto!important;color:var(--text-secondary)!important;cursor:pointer;transition:var(--transition);display:flex;align-items:center;justify-content:center;box-sizing:border-box}`,
        `.adv-clr:hover{background:rgba(59,130,246,.2)!important;color:var(--text-primary)!important;border-color:var(--accent-blue)!important;transform:translateY(-1px)}`,
        `.pager{display:flex;align-items:center;gap:6px;margin-left:auto}`,
        `#steam-license-filter button.pager-btn{background:rgba(15,23,42,.6);border:1px solid var(--border-card);border-radius:var(--radius-md);padding:6px 14px;font-size:13px;height:auto;color:var(--text-primary);cursor:pointer;transition:var(--transition)}`,
        `#steam-license-filter button.pager-btn:hover{background:rgba(59,130,246,.2);transform:translateY(-1px)}`,
        `#steam-license-filter button.pager-btn:disabled{opacity:.4;cursor:not-allowed;transform:none}`,
        `.page-info{display:inline-flex;align-items:center;gap:2px;font-size:13px;font-weight:500;white-space:nowrap;color:var(--text-secondary)}`,
        `.page-input{width:30px;text-align:center;background:rgba(0,0,0,.3);border:1px solid #4a6a7a;border-radius:4px;color:#c7d5e0;font-size:13px;padding:2px 4px;outline:none}`,
        `.page-input:focus{border-color:var(--accent-blue)}`,
        `#steam-license-filter button{border:2px solid transparent;border-radius:6px;background:transparent;color:var(--text-primary);cursor:pointer;font-weight:500;transition:var(--transition);outline:none;will-change:transform}`,
        `#steam-license-filter button:hover{transform:translateY(-2px);box-shadow:0 4px 12px rgba(0,0,0,.4)}`,
        ..._catCSS,
        'table.account_table tbody.paginated tr[data-category]:not(.page-visible){display:none}',
        'table.account_table tbody tr[data-category="other"]{display:none}',
        'h2 .search-box{display:none}',
        '#slc-no-free{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;user-select:none;font-size:12px;color:var(--text-secondary);white-space:nowrap}',
        '#slc-no-free input[type="checkbox"]{position:absolute;opacity:0;width:0;height:0}',
        '#slc-no-free .tg-track{position:relative;width:44px;height:20px;background:#1E293B;border:1px solid var(--border-card);border-radius:10px;cursor:pointer;transition:var(--transition);flex-shrink:0}',
        '#slc-no-free .tg-track::after{content:"";position:absolute;left:2px;top:2px;width:14px;height:14px;background:var(--text-secondary);border-radius:50%;transition:var(--transition)}',
        '#slc-no-free input:checked+.tg-track{background:rgba(139,92,246,.3);border-color:var(--accent-purple)}',
        '#slc-no-free input:checked+.tg-track::after{left:26px;background:var(--accent-purple)}',
        '.stats[class*="svelte-"]{display:none!important}',
        '#license-stats{display:none}',
        '#steam-license-filter button[data-action]:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 2px 8px rgba(0,0,0,.4);background:rgba(59,130,246,.2)}',
        '#steam-license-filter button[data-action]:disabled{opacity:.4;cursor:not-allowed}',
        '#steam-license-filter button[data-action].active-mode{background:var(--accent-purple);color:#fff}',
        'table.account_table tbody.search-filtered tr[data-category]:not(.search-match){display:none}',
        `@media(max-width:899px){.stat-card{min-width:80px;padding:8px 10px}.stat-number{font-size:1.2rem}.toolbar .search-box{min-width:140px}.stat-tools{gap:3px}.tool-btn{padding:0 6px!important;height:30px!important}.adv-date{width:115px;padding:6px 10px;font-size:12px;height:32px}}`,
        `@media(max-width:599px){.stat-card{min-width:70px;padding:6px 8px}.stat-number{font-size:1rem}.pager-btn{padding:4px 8px!important;font-size:.75rem!important}.stat-tools{gap:2px}.tool-btn svg{width:14px;height:14px}.tool-btn{height:26px!important}#slc-no-free{font-size:11px}.adv-date{width:105px;height:30px;padding:6px 8px;font-size:12px}.adv-sort{font-size:12px;height:30px;padding:6px 10px}}`,
        '.slc-toast{position:fixed;bottom:20px;right:20px;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:500;z-index:10001;opacity:0;transform:translateY(10px);transition:all .3s ease;pointer-events:auto;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.4)}',
        '.slc-toast--visible{opacity:1;transform:translateY(0)}',
        '.slc-toast--info{background:#2a475e;color:#c7d5e0;border:1px solid #4a6a7a}',
        '.slc-toast--success{background:rgba(16,185,129,.9);color:#fff}',
        '.slc-toast--error{background:rgba(239,68,68,.9);color:#fff}',
        '.slc-toast--warning{background:rgba(245,158,11,.9);color:#fff}',
        '.slc-load-bar{width:100%;height:4px;background:rgba(255,255,255,.08);overflow:hidden;border-radius:2px;margin:0 0 4px}',
        '.slc-load-bar.hidden{opacity:0;transition:opacity .3s ease}',
        '.slc-load-bar-fill{height:100%;width:100%;background:linear-gradient(90deg,var(--accent-blue),var(--accent-purple));border-radius:2px;transform:scaleX(0);transform-origin:0 50%;transition:transform .25s linear}',
        '.slc-load-status{display:inline;margin-left:8px;font-size:13px;color:var(--text-secondary);font-weight:400;white-space:nowrap;animation:slc-pulse 1.5s ease-in-out infinite}',
        '@keyframes slc-pulse{0%,100%{opacity:.6}50%{opacity:1}}'
    ].join('');

    const CSS_DEFERRED = [
        '.slc-modal{position:fixed;inset:0;background:rgba(11,17,32,.85);backdrop-filter:blur(4px);z-index:10000;display:flex;opacity:0;visibility:hidden}',
        '#slc-analysis-modal,#slc-redeem-modal,#slc-ci-modal{align-items:center;justify-content:center}',
        '.slc-modal.visible{opacity:1;visibility:visible}',
        '.slc-mc{background:rgba(30,41,59,.95);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.5);width:90%;position:relative;transform:scale(.95);opacity:0;transition:transform .3s ease,opacity .3s ease}',
        '.slc-modal.visible .slc-mc{transform:scale(1);opacity:1}',
        '#slc-analysis-c{width:1100px;max-width:96vw;height:720px;max-height:92vh;contain:layout}',
        '#slc-redeem-c{width:1100px;max-width:96vw;height:720px;max-height:92vh;display:flex;flex-direction:column;contain:layout}',
        '#slc-ci-c{width:680px;max-width:94vw;max-height:86vh}',
        /* ===== 窗口标题栏（学习好友管理器家庭组窗口） ===== */
        '.slc-win{padding:0!important;display:flex;flex-direction:column;overflow:hidden}',
        '.slc-win-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,.1);flex-shrink:0;user-select:none;padding:10px 16px;border-radius:15px 15px 0 0}',
        '.slc-win-title{margin:0;color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden;white-space:nowrap}',
        '.slc-win-title .slc-win-ico{display:inline-flex;flex-shrink:0}',
        '.slc-win-title .slc-win-ico svg{width:18px;height:18px;stroke:currentColor;fill:none}',
        '.slc-win-sub{font-size:12px;font-weight:400;color:#8a9ba8;flex-shrink:0}',
        '.slc-win-actions{display:flex;align-items:center;gap:4px;flex-shrink:0;margin-left:12px}',
        '.slc-win-close{background:rgba(255,255,255,.06);border:none;color:#94a3b8;cursor:pointer;width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;transition:all .2s}',
        '.slc-win-close:hover{background:rgba(244,63,94,.2);color:#fb7185}',
        '.slc-win-close svg{width:14px;height:14px}',
        '.slc-win-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:10px 10px 10px}',
        '.slc-mf{margin-top:8px;padding-top:8px;border-top:1px solid #334155;display:flex;align-items:center;gap:8px;flex-shrink:0}',
        '.slc-mf svg{width:12px;height:12px;stroke:#64748b;fill:none;flex-shrink:0}',
        '.slc-mf-t{font-size:11px;color:#64748b;line-height:1.3}',
        /* ===== 统一分析窗口：标题栏内标签栏（右对齐，位于关闭按钮左侧） ===== */
        '.slc-tabs{display:flex;gap:2px;background:rgba(15,23,42,.6);padding:3px;border-radius:8px;border:1px solid rgba(255,255,255,.08);margin-left:auto;flex-shrink:0}',
        '.slc-win-header .slc-tab{flex:0 0 auto;padding:5px 8px}',
        '.slc-tab{flex:1;border:none;background:transparent;color:var(--text-secondary);padding:7px 4px;font-size:12px;font-weight:600;border-radius:6px;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;overflow:hidden}',
        '.slc-tab svg{width:14px;height:14px;stroke:currentColor;fill:none;flex-shrink:0}',
        '.slc-tab:hover{color:#fff}',
        '.slc-tab.active{color:var(--c,#06cfbe);background:var(--cb,rgba(6,207,190,.15))}',
        '.slc-panels{flex:1;min-height:0;display:flex;flex-direction:column}',
        '.slc-panel{display:none;flex:1;min-height:0;flex-direction:column;overflow:hidden}',
        '.slc-panel.active{display:flex}',
        '.slc-pbody{flex:1;min-height:0;overflow-y:auto}',
        // 相同许可：外层面板不滚动，由结果区接管唯一滚动条（避免双滚动条；!important 兜底防覆盖）
        '#slc-similar-body{display:flex!important;flex-direction:column!important;overflow:hidden!important}',
        '#slc-similar-body>#slc-similar-result{flex:1!important;min-height:0!important;overflow-y:auto!important;padding-right:8px}',
        '.slc-panel>.slc-cal-legend{flex:0 0 auto;margin-top:16px}',
        '.slc-cal-container{display:flex;flex-direction:column;gap:24px}',
        '.slc-cal-year{display:flex;flex-direction:column;gap:8px}',
        '.slc-cal-year-label{font-size:16px;font-weight:600;color:#f8fafc}',
        '.slc-cal-grid{display:flex;flex-direction:column;gap:4px}',
        '.slc-cal-months{display:flex;gap:4px;padding-left:32px}',
        '.slc-cal-months span{flex:1;text-align:center;font-size:11px;color:#64748b}',
        '.slc-cal-days{display:flex;gap:4px}',
        '.slc-cal-weekdays{display:flex;flex-direction:column;gap:4px;width:24px}',
        '.slc-cal-weekdays span{font-size:10px;color:#64748b;text-align:center;height:14px;line-height:14px}',
        '.slc-cal-cells{display:grid;grid-template-columns:repeat(53,1fr);grid-template-rows:repeat(7,1fr);grid-auto-flow:column;gap:2px;flex:1}',
        '.slc-cal-cell{width:14px;height:14px;border-radius:2px;transition:all .15s}',
        '.slc-cal-cell:hover{transform:scale(1.2);z-index:1}',
        '.slc-cal-empty{background:transparent}',
        '.slc-cal-legend{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;padding:8px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px}',
        '.slc-cal-legend-label{font-size:12px;color:#64748b}',
        '.slc-cal-legend-cells{display:flex;gap:3px}',
        '.slc-cal-legend-cells div{width:14px;height:14px;border-radius:2px}',
        /* ===== 通用：卡片内 SVG 自适应填充 ===== */
        '.slc-svg-fill{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}',
        '.slc-sec-title{font-size:12px;font-weight:700;color:#c7d5e0;display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-shrink:0}',
        '.slc-sec-title .dot{width:8px;height:8px;border-radius:2px;display:inline-block;flex-shrink:0}',
        /* ===== 许可分布 tab：年份柱状图(左) + 饼图/柱状图(右上/右下) ===== */
        '#slc-donut-body{display:flex;flex-direction:column;overflow:hidden}',
        '#slc-dt-wrap{flex:1;min-height:0;display:flex;gap:12px}',
        '#slc-dt-left{flex:7;min-width:0;display:flex;flex-direction:column;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px}',
        '.slc-dt-head{display:flex;align-items:center;justify-content:space-between;flex-shrink:0;margin-bottom:8px}',
        '.slc-dt-head .slc-sec-title{margin-bottom:0}',
        '.slc-dt-back{display:none;align-items:center;gap:4px;padding:3px 10px;background:rgba(102,192,244,.12);border:1px solid rgba(102,192,244,.4);border-radius:6px;color:#66c0f4;font-size:11px;font-weight:600;cursor:pointer;transition:all .2s}',
        '.slc-dt-back.show{display:inline-flex}',
        '.slc-dt-back:hover{background:rgba(102,192,244,.25)}',
        '#slc-dt-right{flex:4;min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px}',
        '#slc-dt-pie{flex:1;min-height:0;display:flex;flex-direction:column;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px;overflow:hidden}',
        '#slc-dt-pie svg{max-width:100%;max-height:100%}',
        '#slc-dt-bars{flex:1;min-height:0;display:flex;flex-direction:column;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px;overflow:hidden}',
        '#slc-dt-bars .bar-chart{flex:1;min-height:0;display:flex;align-items:stretch;justify-content:space-around;gap:10px}',
        '#slc-dt-bars .bar-col{display:flex;flex-direction:column;align-items:center;width:52px;flex:1;min-height:0;justify-content:flex-end}',
        '#slc-dt-bars .bar-track-v{width:100%;flex:1;background:rgba(255,255,255,.06);border-radius:6px 6px 0 0;position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:0}',
        '#slc-dt-bars .bar-fill-v{width:100%;border-radius:6px 6px 0 0;transition:height .3s ease}',
        '#slc-dt-bars .bar-value{font-size:12px;color:#c7d5e0;margin-bottom:3px;font-weight:600}',
        '#slc-dt-bars .bar-label{font-size:11px;color:#94a3b8;margin-top:4px;text-align:center;white-space:nowrap}',
        '.slc-donut-legend-c{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;padding-top:8px;flex-shrink:0}',
        '.slc-donut-legend-c .li{display:flex;align-items:center;gap:5px;font-size:11px;color:#94a3b8;white-space:nowrap}',
        '.slc-donut-legend-c .lc{width:9px;height:9px;border-radius:2px;flex-shrink:0}',
        '.slc-donut-legend-c .ll{color:#c7d5e0}',
        '.slc-donut-legend-c .lv{color:#8a9ba8}',
        /* ===== 月度占比 tab（学习好友管理器家庭组月度饼图） ===== */
        '#slc-mp-body{display:flex;flex-direction:column;overflow:hidden}',
        '.slc-mp-wrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px;overflow:hidden}',
        '.slc-mp-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;padding:2px 0 8px;border-bottom:1px solid rgba(255,255,255,.06);flex-shrink:0}',
        '.slc-mp-scroll{flex:1;overflow-y:auto;min-height:0;padding:4px 2px}',
        '.slc-mp-year-group{margin-bottom:10px}',
        '.slc-mp-year-title{font-size:12px;font-weight:700;color:#a78bfa;margin-bottom:5px;padding-left:8px;border-left:3px solid #8b5cf6;display:flex;align-items:center;gap:6px}',
        '.slc-mp-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:5px}',
        '.slc-mp-item{display:flex;flex-direction:column;align-items:center;gap:2px;background:rgba(15,23,42,.35);border:1px solid rgba(255,255,255,.04);border-radius:8px;padding:5px 2px 4px;transition:all .2s;min-width:0}',
        '.slc-mp-item:hover{background:rgba(255,255,255,.04);border-color:rgba(6,207,190,.25);transform:translateY(-1px)}',
        '.slc-mp-item.empty{background:rgba(15,23,42,.15);border-color:rgba(255,255,255,.02);opacity:.5}',
        '.slc-mp-svg-wrap{width:100%;aspect-ratio:1;margin:0 auto;display:flex;align-items:center;justify-content:center}',
        '.slc-mp-label{font-size:10px;font-weight:700;color:#e2e8f0;line-height:1.2}',
        '.slc-mp-summary{display:flex;justify-content:space-around;font-size:11px;color:#94a3b8;padding:6px 0 0;border-top:1px solid rgba(255,255,255,.06);flex-shrink:0}',
        /* ===== 增加曲线 tab：图表卡片盛满 ===== */
        '#slc-trend-body{display:flex;flex-direction:column;overflow:hidden}',
        '.slc-trend-chart{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px}',
        '#slc-year-legend{display:flex;gap:16px;justify-content:center;margin-top:12px;flex-wrap:wrap;padding:16px;background:#1e293b;border:1px solid #334155;border-radius:12px}',
        '#slc-year-legend .yl{display:flex;align-items:center;gap:6px;font-size:13px;color:#c7d5e0}',
        '#slc-year-legend .yc{width:12px;height:12px;border-radius:2px;flex-shrink:0}',
        '#slc-redeem-c .ra{display:flex;gap:8px;margin-top:16px;align-items:center;flex-wrap:wrap;justify-content:flex-end}',
        '#slc-rstats{display:flex;gap:6px}',
        '#slc-rstats .pc{background:rgba(30,41,59,.8);border:1px solid #334155;border-radius:6px;padding:3px 8px;display:flex;align-items:center;gap:6px}',
        '#slc-rstats .pc-i{width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
        '#slc-rstats .pc-i svg{width:11px;height:11px}',
        '#slc-rstats .pc-i.blue{background:rgba(59,130,246,.15)}',
        '#slc-rstats .pc-i.green{background:rgba(34,197,94,.15)}',
        '#slc-rstats .pc-i.red{background:rgba(239,68,68,.15)}',
        '#slc-rstats .pc-t{display:flex;align-items:center;gap:5px;min-width:0}',
        '#slc-rstats .pc-l{font-size:10px;color:#64748b;letter-spacing:.3px;white-space:nowrap}',
        '#slc-rstats .pc-v{font-size:13px;font-weight:700;color:#f8fafc}',
        '#slc-rt,#slc-pt{width:100%;border-collapse:collapse;font-size:13px;background:#1e293b;border:1px solid #334155;overflow:hidden}',
        '#slc-rt{border-radius:12px;flex:1;min-height:0;overflow:auto;display:block}',
        '#slc-rside{flex:3;min-width:0;background:#1e293b;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;overflow:hidden}',
        '#slc-rside #slc-rgrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:10px;align-content:start}',
        '#slc-rside .s-empty{grid-column:1/-1;margin:auto;display:flex;flex-direction:column;align-items:center;gap:10px;opacity:.6;padding:20px 0}',
        '#slc-rside .s-ico{width:40px;height:40px;border-radius:50%;background:rgba(59,130,246,.15);display:flex;align-items:center;justify-content:center}',
        '#slc-rside .s-ico svg{width:20px;height:20px;stroke:#3b82f6;fill:none}',
        '#slc-rside .s-t{font-size:13px;color:#64748b;letter-spacing:.5px}',
        '#slc-rside .cv{display:flex;flex-direction:column;gap:4px;text-decoration:none;border-radius:8px;background:rgba(0,0,0,.25);padding:5px;transition:background .15s;min-width:0;overflow:hidden}',
        '#slc-rside .cv:hover{background:rgba(59,130,246,.15)}',
        '#slc-rside .cv img{width:100%;aspect-ratio:184/69;object-fit:cover;border-radius:4px;display:block;background:rgba(0,0,0,.3)}',
        '#slc-rside .cv-n{font-size:11px;color:#c7d5e0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '#slc-rside .cv-ph{width:100%;aspect-ratio:184/69;border-radius:4px;background:linear-gradient(90deg,rgba(59,130,246,.08) 0%,rgba(59,130,246,.15) 50%,rgba(59,130,246,.08) 100%);background-size:200% 100%;animation:cv-sk 1.2s ease-in-out infinite}',
        '#slc-rside .cv-na{width:100%;aspect-ratio:184/69;border-radius:4px;background:rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center}',
        '#slc-rside .cv-na svg{width:32px;height:32px;stroke:#475569;fill:none}',
        '@keyframes cv-sk{0%{background-position:200% 0}100%{background-position:-200% 0}}',
        '#slc-rt thead th{position:sticky;top:0;z-index:1;background:#16202e}',
        '#slc-redeem-c .slc-mf{margin-top:auto;align-items:center}',
        '#slc-pt{border-radius:10px}',
        '#slc-rt th,#slc-pt th{padding:8px 10px;text-align:left;color:#8f98a0;font-size:12px;text-transform:uppercase;letter-spacing:.5px;background:rgba(0,0,0,.4);border-bottom:1px solid rgba(255,255,255,.08)}',
        '#slc-rt td,#slc-pt td{padding:7px 10px;border-bottom:1px solid rgba(255,255,255,.05);color:#c7d5e0;vertical-align:middle;white-space:nowrap}',
        '#slc-rt tr:hover td,#slc-pt tr:hover td{background:rgba(255,255,255,.03)}',
        '#slc-rt tr.r-empty:hover td{background:transparent}',
        '#slc-rt .rkey{cursor:pointer}',
        '#slc-rt .rkey:not(.unmasked) code{border-bottom:1px dashed #475569}',
        '#slc-rt .rkey:hover code{color:#fff}',
        '#slc-rt code{color:#66c0f4;font-size:13px;background:rgba(0,0,0,.2);padding:1px 5px;border-radius:3px}',
        '#slc-rt a{color:#66c0f4;text-decoration:none;transition:color .15s}',
        '#slc-rt a:hover{color:#fff}',
        '#slc-rview{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;border:1px solid rgba(102,192,244,.3);background:transparent;color:#66c0f4;cursor:pointer;transition:background .15s;margin-right:4px;flex-shrink:0}',
        '#slc-rview:hover{background:rgba(59,130,246,.2)}',
        '#slc-rview svg{width:15px;height:15px}',
        '#slc-rcards{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:4px;align-content:start}',
        '.slc-rcard{background:rgba(0,0,0,.2);border:1px solid #334155;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:5px;min-width:0}',
        '.slc-rcard.rs{border-left:3px solid #22c55e}',
        '.slc-rcard.rf{border-left:3px solid #ef4444}',
        '.slc-rc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}',
        '.slc-rc-res{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.slc-rc-key{cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.slc-rc-key:not(.unmasked) code{border-bottom:1px dashed #475569}',
        '.slc-rc-body{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#8a9ba8}',
        '.slc-rc-body code,#slc-rcards a code{color:#66c0f4;font-size:12px;background:rgba(0,0,0,.2);padding:1px 4px;border-radius:3px}',
        '#slc-rcards a{color:#66c0f4;text-decoration:none;transition:color .15s}',
        '#slc-rcards a:hover{color:#fff}',
        '.slc-rc-game{font-size:12px;color:#c7d5e0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '#slc-rcards .rc-ph{width:100%;aspect-ratio:184/69;border-radius:4px;background:linear-gradient(90deg,rgba(59,130,246,.08) 0%,rgba(59,130,246,.15) 50%,rgba(59,130,246,.08) 100%);background-size:200% 100%;animation:cv-sk 1.2s ease-in-out infinite}',
        '#slc-rcards .rc-na{width:100%;aspect-ratio:184/69;border-radius:4px;background:rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center}',
        '#slc-rcards .rc-na svg{width:28px;height:28px;stroke:#475569;fill:none}',
        '#slc-rcards .rc-cover img{width:100%;aspect-ratio:184/69;object-fit:cover;border-radius:4px;display:block;background:rgba(0,0,0,.3)}',
        '#slc-ps{display:flex;flex-direction:column;gap:8px;min-width:160px}',
        '#slc-ps .pc{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:14px;display:flex;align-items:center;gap:12px}',
        '#slc-ps .pc-i{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
        '#slc-ps .pc-i svg{width:20px;height:20px;stroke:#fff;fill:none}',
        '#slc-ps .pc-i.blue{background:rgba(59,130,246,.15)}#slc-ps .pc-i.blue svg{stroke:#3b82f6}',
        '#slc-ps .pc-i.purple{background:rgba(139,92,246,.15)}#slc-ps .pc-i.purple svg{stroke:#8b5cf6}',
        '#slc-ps .pc-i.cyan{background:rgba(6,182,212,.15)}#slc-ps .pc-i.cyan svg{stroke:#06b6d4}',
        '#slc-ps .pc-i.green{background:rgba(34,197,94,.15)}#slc-ps .pc-i.green svg{stroke:#22c55e}',
        '#slc-ps .pc-i.orange{background:rgba(245,158,11,.15)}#slc-ps .pc-i.orange svg{stroke:#f59e0b}',
        '#slc-ps .pc-i.rose{background:rgba(236,72,153,.15)}#slc-ps .pc-i.rose svg{stroke:#ec4899}',
        '#slc-ps .pc-t{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}',
        '#slc-ps .pc-l{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.3px}',
        '#slc-ps .pc-v{font-size:18px;font-weight:700;color:#f8fafc}',
        '#slc-ps .pc-v.ac{color:#ec4899}',
        '#slc-pb{display:flex;gap:20px;align-items:flex-start}',
        '#slc-pr{flex:1;min-width:0}',
        '#slc-pt .pb{height:5px;background:#334155;border-radius:2px;margin-top:3px;overflow:hidden}',
        '#slc-pt .pb-f{height:100%;background:#f59e0b;border-radius:2px;transition:width .3s ease}',
        '#slc-redeem-c textarea,#slc-redeem-c input[type="text"]{background:rgba(0,0,0,.3);border:1px solid #4a6a7a;border-radius:6px;padding:8px 14px;color:#c7d5e0;font-size:13px;outline:none;transition:all .2s ease;box-sizing:border-box}',
        '#slc-redeem-c textarea:focus,#slc-redeem-c input[type="text"]:focus{border-color:#66c0f4;background:rgba(0,0,0,.4);box-shadow:0 0 0 2px rgba(102,192,244,.2)}',
        '#slc-redeem-c button.rb{background:rgba(15,23,42,.6);border:1px solid var(--border-card);border-radius:var(--radius-md);padding:8px 18px;font-size:13px;font-weight:500;color:var(--text-secondary);cursor:pointer;transition:var(--transition);outline:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}',
        '#slc-redeem-c button.rb:hover{background:rgba(59,130,246,.2);color:var(--text-primary);border-color:var(--accent-blue);transform:translateY(-1px)}',
        '#slc-redeem-c button.rb:active{transform:translateY(0)}',
        '#slc-redeem-c button.rb:disabled{opacity:.4;cursor:not-allowed;transform:none}',
        '#slc-redeem-c button.rb1{background:var(--accent-blue);border-color:var(--accent-blue);color:#fff;font-weight:600}',
        '#slc-redeem-c #slc-ra svg{width:14px;height:14px}',
        '#slc-redeem-c button.rb1:hover:not(:disabled){background:#2563eb;border-color:#2563eb;color:#fff}',
        '.slc-edd{position:relative;display:inline-flex;z-index:999999}',
        '.slc-edd .em{display:none;position:absolute;top:100%;right:0;margin-top:4px;background:#0F172A;border:1px solid var(--border-card);border-radius:8px;overflow:hidden;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,.4);min-width:100px}',
        '.slc-edd.open .em{display:block}',
        '.slc-edd .em button{display:block;width:100%;padding:8px 16px;background:none;border:none;color:#F1F5F9;font-size:13px;cursor:pointer;text-align:left;white-space:nowrap;transition:background .15s}',
        '.slc-edd .em button:hover{background:rgba(59,130,246,.2);color:var(--accent-blue)}',
        /* ===== 绝版游戏检查窗口 ===== */
        '#slc-delisted-body{flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden}',
        '.slc-delisted-header{flex-shrink:0;padding-bottom:8px}',
        '.slc-delisted-scroll{flex:1;overflow-y:auto;min-height:0;padding-right:4px;overscroll-behavior:auto}',
        '.slc-delisted-top{display:flex;gap:12px;margin-bottom:8px;align-items:stretch}',
        '.slc-delisted-kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;flex:1;min-width:0}',
        '.slc-delisted-kpi-card{background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:5px 6px;text-align:center;transition:all .2s;min-width:0}',
        '.slc-delisted-kpi-card:hover{background:rgba(255,255,255,.06)}',
        '.slc-delisted-kpi-card.active{background:rgba(255,255,255,.1);box-shadow:0 0 0 2px rgba(255,255,255,.15) inset}',
        '.slc-delisted-kpi-value{font-size:.95rem;font-weight:700;color:#f8fafc;line-height:1.2}',
        '.slc-delisted-kpi-label{font-size:10px;color:#64748b;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.slc-delisted-divider{width:1px;flex-shrink:0;background:linear-gradient(180deg,transparent,rgba(255,255,255,.18),transparent)}',
        '.slc-delisted-type-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;flex:1.15;min-width:0;align-content:center}',
        '.slc-delisted-progress{height:5px;background:#334155;border-radius:2px;overflow:hidden;margin-bottom:12px}',
        '.slc-delisted-progress-fill{height:100%;background:linear-gradient(90deg,#22c55e,#66c0f4);border-radius:2px;transition:width .3s ease}',
        '.slc-delisted-type-btn{font-size:10px;padding:3px 6px;border-radius:6px;cursor:pointer;transition:filter .2s;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:24px}',
        '.slc-delisted-type-btn:hover{filter:brightness(1.2)}',
        '.slc-delisted-type-btn.active{font-weight:700}',
        '.slc-delisted-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}',
        '.slc-delisted-toolbar input[type=text]{flex:1;min-width:160px;background:rgba(0,0,0,.3);border:1px solid #4a6a7a;border-radius:20px;padding:6px 14px;color:#c7d5e0;font-size:12px;outline:none;transition:all .2s}',
        '.slc-delisted-toolbar input[type=text]:focus{border-color:#66c0f4;box-shadow:0 0 0 2px rgba(102,192,244,.2)}',
        '.slc-delisted-toolbar button,.slc-delisted-pagination button{background:rgba(15,23,42,.6)!important;border:1px solid #334155!important;border-radius:6px!important;padding:4px 10px!important;font-size:11px!important;height:28px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s}',
        '.slc-delisted-toolbar button:hover,.slc-delisted-pagination button:hover{background:rgba(59,130,246,.2)!important;color:#f1f5f9!important}',
        '.slc-delisted-toolbar button.active{background:rgba(102,192,244,.2)!important;border-color:rgba(102,192,244,.4)!important;color:#66c0f4!important}',
'.slc-delisted-toolbar .slc-dlst-sort-group{display:flex;gap:0;border:1px solid #334155;border-radius:6px;overflow:hidden}',
'.slc-delisted-toolbar .slc-dlst-sort-btn{background:rgba(15,23,42,.6)!important;border:none!important;border-right:1px solid #334155!important;border-radius:0!important;padding:4px 10px!important;font-size:11px!important;height:28px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s}',
'.slc-delisted-toolbar .slc-dlst-sort-btn:last-child{border-right:none!important}',
'.slc-delisted-toolbar .slc-dlst-sort-btn:hover{background:rgba(59,130,246,.2)!important;color:#f1f5f9!important}',
'.slc-delisted-toolbar .slc-dlst-sort-btn.active{background:rgba(102,192,244,.2)!important;color:#66c0f4!important}',
        '.slc-delisted-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px}',
        '.slc-delisted-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:8px;overflow:hidden;transition:background .2s,border-color .2s,transform .2s;cursor:pointer;position:relative;display:flex;flex-direction:column}',
        '.slc-delisted-card:hover{background:rgba(255,255,255,.08);border-color:rgba(244,67,54,.3);transform:translateY(-2px)}',
        '.slc-dlst-cv{position:relative;width:100%;aspect-ratio:292/136;flex-shrink:0;overflow:hidden;background:linear-gradient(135deg,rgba(15,23,42,.9),rgba(30,41,59,.7))}',
        '.slc-dlst-cv::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,transparent 0%,rgba(102,192,244,.1) 50%,transparent 100%);animation:slc-cv-sk 1.6s ease-in-out infinite;pointer-events:none}',
        '.slc-dlst-cv::after{content:"";position:absolute;top:50%;left:50%;z-index:2;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid rgba(102,192,244,.2);border-top-color:rgba(102,192,244,.75);border-radius:50%;animation:slc-spin .8s linear infinite;pointer-events:none}',
        '.slc-dlst-cv img{position:relative;z-index:3;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .35s ease}',
        '.slc-dlst-cv.loaded::before{animation:none;opacity:0;transition:opacity .3s ease}',
        '.slc-dlst-cv.loaded::after{display:none}',
        '.slc-dlst-cv.loaded img{opacity:1}',
        '.slc-delisted-card.missing .slc-dlst-cv.loaded img{filter:grayscale(100%) brightness(0.6);transition:opacity .35s ease,filter .3s ease}',
        '.slc-delisted-card.missing:hover .slc-dlst-cv.loaded img{filter:grayscale(0) brightness(1)}',
        '.slc-dlst-cv.broken::before{animation:none;opacity:0}',
        '.slc-dlst-cv.broken::after{display:none}',
        '.slc-dlst-cv.broken img{display:none}',
        '.slc-dlst-cv-broken{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;color:rgba(102,192,244,.35);pointer-events:none}',
        '.slc-dlst-cv-broken svg{width:26px;height:26px}',
        '@keyframes slc-cv-sk{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}',
        '.slc-delisted-card-body{padding:8px 10px;flex:1;min-width:0}',
        '.slc-delisted-card-name{font-size:13px;font-weight:600;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px}',
        '.slc-delisted-card-meta{font-size:11px;color:#64748b;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
        '.slc-delisted-badge{display:inline-block;font-size:10px;font-weight:600;padding:1px 6px;border-radius:3px}',
        '.slc-delisted-badge.type-delisted{background:rgba(244,67,54,.2);color:#f44336}',
        '.slc-delisted-badge.type-purchase_disabled{background:rgba(255,152,0,.2);color:#ff9800}',
        '.slc-delisted-badge.type-f2p_unavailable{background:rgba(156,39,176,.2);color:#ce93d8}',
        '.slc-delisted-badge.type-retail_only{background:rgba(33,150,243,.2);color:#64b5f6}',
        '.slc-delisted-badge.type-test_app{background:rgba(38,198,218,.2);color:#26c6da}',
        '.slc-delisted-card-achievements,.slc-delisted-card-owners{font-size:10px}',
        '.slc-delisted-card-achievements{color:#66c0f4}',
        '.slc-delisted-card-owners{color:#94a3b8}',
        '.slc-delisted-pagination{display:flex;align-items:center;gap:6px;justify-content:center}',
        '.slc-delisted-pagination button:disabled{opacity:.4;cursor:not-allowed}',
        '.slc-delisted-pagination .page-info{font-size:12px;color:#64748b}',
        /* ===== 绝版分析标签（下架热力图/柱状图/扇形图） ===== */
        '.slc-dlst-stats{display:flex;flex-direction:column;gap:10px;animation:slc-fade-in .25s ease}',
        '@keyframes slc-fade-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
        '.slc-dlst-stats-sub{font-size:11px;color:#64748b;flex-shrink:0}',
        '.slc-dlst-stats-grid{display:grid;grid-template-columns:1.55fr 1fr;gap:10px}',
        '.slc-dlst-stats-card{background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 12px;overflow:hidden}',
        '.slc-dlst-stats-card.heat-card{grid-column:1/-1}',
        '.slc-dlst-stats-card h4{font-size:12px;font-weight:600;color:#94a3b8;margin:0 0 8px}',
        '.slc-dlst-nodata{color:#475569;font-size:12px;text-align:center;padding:30px 0}',
        '.slc-dlst-heat{display:grid;grid-template-columns:32px repeat(12,1fr);gap:3px;align-items:center}',
        '.slc-dlst-heat-m{font-size:9px;color:#475569;text-align:center}',
        '.slc-dlst-heat-y{font-size:10px;color:#64748b}',
        '.slc-dlst-hc{height:14px;border-radius:2px;transition:transform .15s}',
        '.slc-dlst-hc:hover{transform:scale(1.25);outline:1px solid rgba(102,192,244,.6)}',
        '.slc-dlst-heat-legend{display:flex;align-items:center;gap:4px;margin-top:8px;font-size:9px;color:#475569}',
        '.slc-dlst-heat-legend span{width:12px;height:10px;border-radius:2px;display:inline-block}',
        '.slc-dlst-bc{display:flex;align-items:flex-end;gap:4px;height:210px}',
        '.slc-dlst-bc-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:default}',
        '.slc-dlst-bc-v{font-size:9px;color:#94a3b8;white-space:nowrap;margin-bottom:3px}',
        '.slc-dlst-bc-col i{width:70%;max-width:26px;transition:filter .15s;min-height:2px}',
        '.slc-dlst-bc-col:hover i{filter:brightness(1.3)}',
        '.slc-dlst-bc-y{font-size:9px;color:#475569;white-space:nowrap;margin-top:3px}',
        '.slc-dlst-pie-wrap{display:flex;align-items:center;gap:14px;min-height:210px}',
        '.slc-dlst-pie-svg{width:150px;height:150px;flex-shrink:0}',
        '.slc-dlst-pie-seg{transition:stroke-width .15s,filter .15s;cursor:default}',
        '.slc-dlst-pie-seg:hover{stroke-width:18;filter:brightness(1.2)}',
        '.slc-dlst-pie-num{font-size:17px;font-weight:700;fill:#f1f5f9}',
        '.slc-dlst-pie-cap{font-size:7.5px;fill:#64748b}',
        '.slc-dlst-pie-legend{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}',
        '.slc-dlst-pie-li{display:flex;align-items:center;gap:7px;font-size:12px}',
        '.slc-dlst-pie-dot{width:10px;height:10px;border-radius:3px;flex-shrink:0}',
        '.slc-dlst-pie-name{color:#cbd5e1;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.slc-dlst-pie-n{color:#94a3b8;font-size:11px;white-space:nowrap}',
        '.slc-dlst-pie-n em{font-style:normal;color:#64748b;margin-left:3px}',
        '.slc-delisted-loading{text-align:center;padding:40px;color:#64748b;font-size:14px}',
        '.slc-delisted-loading .spinner{display:inline-block;width:24px;height:24px;border:3px solid rgba(102,192,244,.2);border-top-color:#66c0f4;border-radius:50%;animation:slc-spin .8s linear infinite;margin-bottom:10px}',
        '@keyframes slc-spin{to{transform:rotate(360deg)}}',
        /* ===== 确认弹窗 ===== */
        '.slc-confirm-modal{position:fixed;inset:0;background:rgba(11,17,32,.85);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:10001;display:flex;align-items:center;justify-content:center;opacity:0;visibility:hidden;transition:opacity .25s ease}',
        '.slc-confirm-modal.visible{opacity:1;visibility:visible}',
        '.slc-confirm-card{background:var(--bg-card);border:1px solid var(--border-card);border-radius:var(--radius-lg);padding:28px 32px 24px;width:90%;max-width:380px;box-shadow:0 8px 32px rgba(0,0,0,.5);transform:scale(.92);opacity:0;transition:transform .25s ease,opacity .25s ease;text-align:center}',
        '.slc-confirm-modal.visible .slc-confirm-card{transform:scale(1);opacity:1}',
        '.slc-confirm-icon{width:52px;height:52px;margin:0 auto 16px;border-radius:50%;background:rgba(239,68,68,.15);display:flex;align-items:center;justify-content:center}',
        '.slc-confirm-icon svg{width:26px;height:26px;stroke:#ef4444;fill:none}',
        '.slc-confirm-msg{font-size:14px;color:var(--text-primary);line-height:1.6;margin-bottom:24px}',
        '.slc-confirm-btns{display:flex;gap:10px;justify-content:center}',
        '.slc-ci-body{border:1px solid var(--border-card);border-radius:var(--radius-lg);overflow:hidden}',
        '.slc-ci-row{display:flex;justify-content:space-between;gap:12px;padding:7px 12px;font-size:12.5px;line-height:1.5}',
        '.slc-ci-row+.slc-ci-row{border-top:1px solid var(--border-card)}',
        '.slc-ci-row:nth-child(odd){background:rgba(255,255,255,.025)}',
        '.slc-ci-row span{color:var(--text-secondary);flex-shrink:0}',
        '.slc-ci-row b{color:var(--text-primary);font-weight:600;text-align:right;word-break:break-all}',
        '.slc-official-link{color:#66c0f4;text-decoration:none}',
        '.slc-official-link:hover{text-decoration:underline}',
        '.slc-confirm-cancel{flex:1;padding:9px 0;border-radius:var(--radius-md);font-size:13px;font-weight:500;cursor:pointer;transition:var(--transition);background:rgba(255,255,255,.06);border:1px solid var(--border-card);color:var(--text-secondary)}',
        '.slc-confirm-cancel:hover{background:rgba(255,255,255,.12);color:var(--text-primary)}',
        '.slc-confirm-ok{flex:1;padding:9px 0;border-radius:var(--radius-md);font-size:13px;font-weight:600;cursor:pointer;transition:var(--transition);background:rgba(239,68,68,.9);border:none;color:#fff}',
        '.slc-confirm-ok:hover{background:rgba(220,38,38,.9);transform:translateY(-1px)}'
    ].join('');

    function injectCSS(id, text) {
        if (document.getElementById(id)) return;
        const s = h('style', { id, text });
        document.head.appendChild(s);
        disposers.push(() => s.remove());
    }

    // ==================== 工具函数 ====================
    const escHtml = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\n/g,' ');
    const noDataHtml = () => `<div style="text-align:center;padding:40px;color:#64748b">${escHtml(t('noData'))}</div>`;
    const fmtD = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

    function getTb() {
        if (state.cachedTb && !state.cachedTb.isConnected) { state.cachedTb = null; startObs(); }
        return state.cachedTb || (state.cachedTb = document.querySelector(SEL.tb));
    }

    function waitEl(sel, ms = 10000) {
        return new Promise((res, rej) => {
            const el = document.querySelector(sel);
            if (el) return res(el);
            let done = false;
            const fin = e => { if (done) return; done = true; obs.disconnect(); clearTimeout(t); res(e); };
            const root = document.querySelector('#page_body') || document.documentElement;
            const obs = new MutationObserver(() => { const e = document.querySelector(sel); if (e) fin(e); });
            obs.observe(root, { childList: true, subtree: true });
            const t = setTimeout(() => { if (!done) { done = true; obs.disconnect(); rej(new Error(`waitEl timeout: ${sel}`)); } }, ms);
        });
    }

    function classify(text) {
        // 空白规范化：与日期列处理一致，避免多余空格/不换行空格导致关键词失配
        const s = String(text ?? '').replace(/[\s\u00a0]+/g, ' ').trim();
        for (const [re, id] of CAT_RE) { if (re.test(s)) return id; }
        return 'other';
    }

    // 仅凭 th / thead / 明确表头标记判断表头行；缺列的数据行交给 markRow 显式标为 other
    const isHdr = row => {
        if (row.closest('thead')) return true;
        if (row.querySelector('th')) return true;
        if (row.dataset.header === '1') return true;
        return /(^|\s)(hdr|header|month_row)(\s|$)/i.test(row.className || '');
    };

    function dataRows() {
        if (state.cachedDataRows) return state.cachedDataRows;
        const tb = getTb();
        const rows = tb ? Array.from(tb.rows).filter(r => !isHdr(r)) : [];
        state.cachedDataRows = rows;
        return rows;
    }
    const invalidateDataRows = () => { state.cachedDataRows = null; };

    const MON = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
    function parseDate(str) {
        const s = String(str ?? '').trim();
        // 构造后回校验年月日一致，避免 2024-02-30 之类被 Date 静默滚动成其他日期
        const mk = (y, mo, d) => {
            const dt = new Date(y, mo, d);
            return (dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d) ? dt.getTime() : null;
        };
        const m1 = s.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
        if (m1) return mk(+m1[1], +m1[2] - 1, +m1[3]);
        const m2 = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
        if (m2) { const mo = MON[m2[1].toLowerCase().slice(0,3)]; if (mo !== undefined) return mk(+m2[3], mo, +m2[2]); }
        const m3 = s.match(/(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);
        if (m3) { const mo = MON[m3[2].toLowerCase().slice(0,3)]; if (mo !== undefined) return mk(+m3[3], mo, +m3[1]); }
        const d = new Date(s); return isNaN(d) ? null : d.getTime();
    }

    // ==================== DOM Helper ====================
    const BOOL_A = new Set(['disabled','checked','selected','readonly','required','hidden','multiple','autofocus','open']);
    function h(tag, p = {}, ch = []) {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(p)) {
            if (v == null) continue;
            if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { sk.startsWith('--') ? el.style.setProperty(sk, sv) : el.style[sk] = sv; } }
            else if (k === 'dataset') Object.assign(el.dataset, v);
            else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
            else if (k === 'text') el.textContent = v;
            else if (k === 'html') el.innerHTML = v;
            else if (BOOL_A.has(k)) { v ? el.setAttribute(k, '') : el.removeAttribute(k); }
            else el.setAttribute(k, v);
        }
        for (const c of ch) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        return el;
    }

    // ==================== 昵称 ====================
    const getNick = () => document.querySelector('#account_pulldown')?.textContent.trim()
        || document.querySelector('#global_header .user_persona')?.textContent.trim() || '';

    function updateTitle() {
        const nick = getNick();
        if (!nick) return;
        const hdr = document.querySelector(SEL.hdr);
        if (!hdr) return;
        const orig = hdr.dataset.origTitle || hdr.textContent.trim();
        const title = t('pageTitle').replace('{nickname}', nick);
        let span = hdr.querySelector('.page-title-text');
        if (!span) {
            span = h('span', { class:'page-title-text', text:title });
            hdr.textContent = ''; hdr.appendChild(span);
            hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;cursor:pointer';
            span.style.cssText = 'max-width:500px;overflow-wrap:break-word';
        }
        // 只更新标题文本节点，保留子元素（如 .slc-load-status）
        const setTitleText = text => {
            const textNode = Array.from(span.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
            if (textNode) textNode.nodeValue = text;
            else span.insertBefore(document.createTextNode(text), span.firstChild);
        };
        if (!hdr.dataset.titleInit) {
            hdr.dataset.titleInit = '1';
            const handler = e => {
                if (e.target.closest('.search-box')) return;
                const show = hdr.dataset.showOrig === '1';
                const newText = show ? hdr.dataset.newTitle : hdr.dataset.origTitle;
                setTitleText(newText);
                hdr.dataset.showOrig = show ? '0' : '1';
            };
            hdr.addEventListener('click', handler);
            // BFCache 恢复重跑时 disposer 已解绑并清除 titleInit，确保重新绑定
            disposers.push(() => { hdr.removeEventListener('click', handler); delete hdr.dataset.titleInit; });
        } else { setTitleText(title); }
        hdr.dataset.origTitle = orig; hdr.dataset.newTitle = title;
        document.title = title;
    }

    function addBreadcrumb() {
        const cur = document.querySelector('.blockbg .breadcrumb_current_page');
        if (!cur || cur.dataset.done) return;
        cur.dataset.done = '1';
        const p = cur.parentElement;
        p.appendChild(h('span', { class:'breadcrumb_separator', text:'>' }));
        p.appendChild(h('a', { href:'https://store.steampowered.com/account/history', target:'_blank', text:t('historyLink'), 'data-panel':'{"noFocusRing":true}' }));
    }

    // ==================== UI Refs ====================
    const ui = {
        btns: new Map(), statTotal: null, statCounts: new Map(), statBars: new Map(), statCards: new Map(),
        pageTotal: null, prevBtn: null, nextBtn: null, showAllBtn: null, pageInput: null,
        searchInput: null,
        donutRefs: null, mpRefs: null, predictRefs: null,
        trendRefs: null, similarRefs: null, resizeObs: null,
        trendVisible: null, trendCumulative: true, similarPrefixWords: undefined
    };

    // ==================== Core Logic ====================
    // Steam 各语言下"未找到许可"无效行的文案（用于识别并删除该行）
    // Steam 各语言下"未找到许可"无效行的文案（用于识别并删除该行）—— 合并为单次正则扫描
    const NO_LICENSE_RE = /未找到许可|找不到許可|No licenses? found|ライセンスが見つかりません/;
    // 标记单行并返回：新标记的分类（字符串）/ false=此前已标记过 / null=非数据行。
    // 加载期间的增量统计依赖"仅新标记才计数"来避免重复累加
    function markRow(row) {
        // 已标记行快速返回：IndexedDB 恢复的行 dataset 已含 category，
        // 若先走下方 textContent 全行扫描，缓存恢复的每一行都要白付 4 次大字符串遍历。
        // 安全性：无效行在首次标记时即被 remove，缓存中不可能存在含无效文案的已标记行。
        if (row.dataset.category) return false;
        if (isHdr(row)) { delete row.dataset.category; delete row.dataset.dateTimestamp; delete row.dataset.searchText; return null; }
        // 删除 "未找到许可" 的无效行（仅未标记的新行需要检查）
        if (NO_LICENSE_RE.test(row.textContent)) { row.remove(); return null; }
        const dc = row.querySelector('td.license_date_col');
        const nc = row.querySelector('td:not(.license_date_col):not(.license_acquisition_col):not(.steamdb_license_id_col)');
        const ac = row.querySelector('td.license_acquisition_col');
        if (!dc || !nc || !ac) {
            // 缺列的非表头行（如月份分隔行/异常行）显式标为 other，由 CSS 与筛选统一隐藏/跳过
            row.dataset.category = 'other';
            return 'other';
        }
        const raw = dc.textContent.trim();
        row.dataset.dateTimestamp = parseDate(raw) ?? 0;
        const norm = raw.replace(/\s+/g,' ').trim().replace(/ *([年月日]) */g,'$1');
        if (dc.textContent !== norm) dc.textContent = norm;
        row.dataset.category = classify(ac.textContent);
        // 排除 "移除" 按钮节点后提取游戏名（克隆节点删除移除链接，避免游戏名含"移除/Remove"被误删）
        const removeLink = nc.querySelector('.free_license_remove_link');
        let fullText;
        if (removeLink) {
            const clone = nc.cloneNode(true);
            clone.querySelectorAll('.free_license_remove_link').forEach(el => el.remove());
            fullText = clone.textContent?.trim() || '';
        } else {
            fullText = nc.textContent?.trim() || '';
        }
        row.dataset.gameName = fullText;
        row.dataset.searchText = row.dataset.gameName.toLowerCase();
        return row.dataset.category;
    }

    function markRows() {
        const tb = getTb();
        if (!tb) return;
        try {
            for (const row of tb.rows) markRow(row);
        } catch (err) { console.error('[SLC] markRows error:', err); }
    }

    function recalc() {
        try {
            for (const k of state.counts.keys()) state.counts.set(k, 0);
            for (const row of dataRows()) {
                const cat = row.dataset.category;
                if (cat && state.counts.has(cat)) {
                    state.counts.set(cat, state.counts.get(cat) + 1);
                    state.counts.set('total', state.counts.get('total') + 1);
                }
            }
        } catch (err) { console.error('[SLC] recalc error:', err); }
    }

    function refreshNums(vis, catCnts) {
        const filtering = !!state.search || state.dateFrom || state.dateTo || state.noFree;
        const total = filtering ? [...catCnts.values()].reduce((s,v)=>s+v,0) : state.counts.get('total');
        ui.statTotal.textContent = total;
        for (const c of CATS) {
            const val = filtering ? (catCnts.get(c.id)||0) : state.counts.get(c.id);
            const el = ui.statCounts.get(c.id);
            if (el) el.textContent = val;
            const bar = ui.statBars.get(c.id);
            if (bar) bar.style.width = total ? (val/total*100)+'%' : '0%';
        }
        const totalBar = ui.statBars.get('all');
        if (totalBar) totalBar.style.width = '100%';
    }

    function lockWidths() {
        const d = String(state.counts.get('total')).length;
        if (ui.statTotal) ui.statTotal.style.minWidth = `${d}ch`;
        for (const [, el] of ui.statCounts) el.style.minWidth = `${Math.max(1,d-1)}ch`;
    }

    // 加载期间的增量统计：只标记并累计本次新入 DOM 的行，避免每页全表扫描（超大账号 O(n²) → O(n)）
    function ingestRows(rows) {
        try {
            // 使 dataRows() 缓存失效：加载途中打开图表/导出时能取到包含新行的最新数据
            // （失效本身 O(1)，只有确实有人调用 dataRows() 时才会付出重建成本）
            invalidateDataRows();
            let added = 0;
            for (const row of rows) {
                const cat = markRow(row);
                if (cat && state.counts.has(cat)) {
                    state.counts.set(cat, state.counts.get(cat) + 1);
                    state.counts.set('total', state.counts.get('total') + 1);
                    added++;
                }
            }
            if (!added) return;
            lockWidths();
            updateLoadingNums();
        } catch (err) { console.error('[SLC] ingestRows error:', err); }
    }

    // 加载期间的轻量数字刷新：仅更新分类和数字，不做分页渲染
    function updateLoadingNums() {
        if (!ui.statTotal) return; // 面板尚未创建
        // 从 state.counts 构建显示用计数，处理排除免费（搜索/日期筛选在最终applyPage时生效）
        const catCnts = new Map(CATS.map(c => [c.id, state.noFree && c.id === 'free' ? 0 : state.counts.get(c.id)]));
        refreshNums([], catCnts);
    }

    function applyFilter(ft) {
        const tb = getTb(); if (!tb) return;
        state.filter = ft;
        if (state.filterCls) tb.classList.remove(state.filterCls);
        state.filterCls = ft !== 'all' ? `filter-${ft}` : '';
        if (state.filterCls) tb.classList.add(state.filterCls);
        ui.btns.forEach((b, id) => b.classList.toggle('active', id === ft));
        if (ui.statCards) ui.statCards.forEach((el, id) => { const card = el?.closest('.stat-card'); if (card) card.classList.toggle('active', id === ft); });
        state.page = 1; applyPage();
    }

    function sortRows(rows) {
        const [f, dir] = state.sortBy.split('-');
        return rows.sort((a, b) => {
            let c = 0;
            if (f === 'date') c = (+a.dataset.dateTimestamp||0) - (+b.dataset.dateTimestamp||0);
            else if (f === 'name') c = (a.dataset.gameName||'').localeCompare(b.dataset.gameName||'');
            return dir === 'asc' ? c : -c;
        });
    }

    // 行数据只有日期（parseDate 均为本地零点整），日期输入值同样按本地零点解析，
    // 两边同为本地零点即可直接比较（new Date("YYYY-MM-DD") 按 UTC 解析会偏 8h）
    const dateInputTs = v => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
        return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : new Date(v).getTime();
    };

    function getVisible() {
        const all = dataRows();
        const fromT = state.dateFrom ? dateInputTs(state.dateFrom) : 0;
        const toT = state.dateTo ? dateInputTs(state.dateTo) : Infinity;
        const sq = state.search;
        const fcat = state.filter;
        const vis = [], catCnts = new Map(CATS.map(c=>[c.id,0]));
        const dateActive = !!(state.dateFrom || state.dateTo);
        for (const row of all) {
            const cat = row.dataset.category;
            if (!cat || cat === 'other') continue;
            const rd = +row.dataset.dateTimestamp||0;
            // 日期筛选激活时隐藏无法解析日期的 ts=0 行，与图表/排序口径一致
            if (dateActive && (!rd || rd < fromT || rd > toT)) { row.classList.remove('search-match'); continue; }
            const match = !sq || (row.dataset.searchText||'').includes(sq);
            row.classList.toggle('search-match', match);
            if (!match) continue;
            if (state.noFree && cat === 'free') { row.classList.remove('search-match'); continue; }
            catCnts.set(cat, (catCnts.get(cat)||0)+1);
            if (fcat !== 'all' && cat !== fcat) { row.classList.remove('search-match'); continue; }
            vis.push(row);
        }
        if (state.sortBy !== 'date-desc') sortRows(vis);
        return { vis, catCnts };
    }

    function applyPage() {
        try {
            const tb = getTb(); if (!tb) return;
            const { vis, catCnts } = getVisible();
            const hasF = !!state.search || state.dateFrom || state.dateTo || state.noFree;
            tb.classList.toggle('search-filtered', hasF);
            refreshNums(vis, catCnts);
            let nextVisible;
            if (state.showAll) {
                tb.classList.remove('paginated'); state.totalPages = 1;
                nextVisible = new Set();
            } else {
                tb.classList.add('paginated');
                const newTotalPages = Math.max(1, Math.ceil(vis.length / CFG.PAGE_SIZE));
                state.totalPages = newTotalPages;
                // 修复分页同步：当 totalPages 减少时校正页码
                if (state.page > state.totalPages) {
                    state.page = state.totalPages;
                }
                state.page = Math.max(1, state.page);
                const start = (state.page-1)*CFG.PAGE_SIZE, end = start+CFG.PAGE_SIZE;
                nextVisible = new Set(vis.slice(start, end));
            }
            // 仅对可见集合差集切换 page-visible 类，避免每次全表扫描
            const prevVisible = state.pageVisibleSet || new Set();
            for (const r of prevVisible) { if (!nextVisible.has(r)) r.classList.remove('page-visible'); }
            for (const r of nextVisible) { if (!prevVisible.has(r)) r.classList.add('page-visible'); }
            state.pageVisibleSet = nextVisible;
            updatePager();
        } catch (err) { console.error('[SLC] applyPage error:', err); }
    }

    // ==================== 分页 ====================
    function createPager() {
        const prev = h('button',{class:'pager-btn','data-action':'prev',text:t('prev')});
        const inp = h('input',{type:'text',class:'page-input'});
        const tot = h('span',{style:{color:'#c7d5e0',minWidth:'30px',display:'inline-block',textAlign:'center'}});
        const sep = h('span',{style:{color:'#8a9ba8'},text:' / '});
        const info = h('span',{class:'page-info'},[inp,sep,tot]);
        const next = h('button',{class:'pager-btn','data-action':'next',text:t('next')});
        const show = h('button',{class:'pager-btn','data-action':'showAll',text:t('showAll')});
        inp.addEventListener('blur',()=>handlePageInp(inp));
        inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();inp.blur();}});
        ui.prevBtn=prev; ui.nextBtn=next; ui.showAllBtn=show; ui.pageTotal=tot; ui.pageInput=inp;
        return {prev,info,next,show};
    }

    function handlePageInp(inp) {
        const v = parseInt(inp.value,10);
        if (!isNaN(v) && v>=1 && v<=state.totalPages && v!==state.page) { state.page=v; applyPage(); }
        else inp.value=state.page;
    }

    function updatePager() {
        if (!ui.prevBtn) return;
        const ss = document.querySelector('#slc-sort');
        if (state.showAll) {
            ui.showAllBtn.textContent=t('pagedView'); ui.showAllBtn.classList.add('active-mode');
            ui.prevBtn.disabled=ui.nextBtn.disabled=true; ui.pageInput.value=1; ui.pageInput.disabled=true;
            // 显示全部模式仅禁用排序控件，不改写 state.sortBy；退出后恢复原排序显示
            if(ss)ss.disabled=true;
        } else {
            ui.showAllBtn.textContent=t('showAll'); ui.showAllBtn.classList.remove('active-mode');
            ui.prevBtn.disabled=state.page<=1; ui.nextBtn.disabled=state.page>=state.totalPages;
            ui.pageInput.value=state.page; ui.pageInput.disabled=false;
            if(ss){ss.disabled=false;ss.value=state.sortBy;}
        }
        ui.pageTotal.textContent=state.totalPages;
    }

    // ==================== Modal Factory ====================
    const ICONS = {
        donut: `<svg ${_S}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>`,
        pie: `<svg ${_S}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/><path d="M12 12V2"/><path d="M12 12l8.5 5"/></svg>`,
        predict: `<svg ${_S}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
        trend: `<svg ${_S}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
        similar: `<svg ${_S}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
        key: `<svg ${_S}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`,
        info: `<svg ${_S}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
        calendarHeatmap: `<svg ${_S}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
        export: `<svg ${_S}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
        shield: `<svg ${_S}><rect x="1" y="6" width="22" height="12" rx="3" fill="none"/><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><circle cx="16" cy="9.5" r="1" fill="none"/><circle cx="18" cy="11.5" r="1" fill="none"/><line x1="4" y1="3" x2="20" y2="21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
        stats: `<svg ${_S}><line x1="6" y1="20" x2="6" y2="13"/><line x1="12" y1="20" x2="12" y2="7"/><line x1="18" y1="20" x2="18" y2="10"/><line x1="3" y1="20" x2="21" y2="20"/></svg>`,
        clock: `<svg ${_S}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
    };

    // ==================== 统一分析窗口（标签栏并入标题栏右侧，节省纵向空间） ====================
    const _analysisMeta = {};  // prefix -> { title, iconBg, icon, noteKey }
    let _analysisShell = null; // { modal, panelsEl, iconEl, titleEl, noteEl }

    function ensureAnalysisShell() {
        if (_analysisShell) return _analysisShell;
        const modal = document.createElement('div');
        modal.id = 'slc-analysis-modal'; modal.className = 'slc-modal';
        const tabsHtml = MODAL_NAV.map(nav =>
            `<button class="slc-tab" data-tab="${nav.prefix}" title="${escHtml(t(nav.titleKey))}" style="--c:${nav.color};--cb:${nav.color}26">${nav.icon}<span>${escHtml(t(nav.tabKey))}</span></button>`
        ).join('');
        modal.innerHTML = `<div id="slc-analysis-c" class="slc-mc slc-win"><div class="slc-win-header" id="slc-analysis-header"><div class="slc-win-title"><span class="slc-win-ico" id="slc-analysis-hi"></span><span id="slc-analysis-ht"></span><span class="slc-win-sub">${escHtml(t('analysisBtn'))}</span></div><div class="slc-tabs">${tabsHtml}</div><div class="slc-win-actions"><button class="slc-win-close" id="slc-analysis-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div></div><div class="slc-win-body"><div class="slc-panels" id="slc-analysis-panels"></div><div class="slc-mf">${ICONS.info}<span id="slc-analysis-note" class="slc-mf-t"></span></div></div></div>`;
        document.body.appendChild(modal);
        const hide = () => modal.classList.remove('visible');
        modal.addEventListener('click', e => { if (e.target === modal) hide(); });
        modal.querySelector('#slc-analysis-close').addEventListener('click', hide);
        // 防止滚轮事件穿透到页面
        const mc = modal.querySelector('.slc-mc');
        mc.addEventListener('wheel', e => { e.stopPropagation(); }, { passive: true });
        // 标签点击：始终调用 showFn（内部 hash 未变时仅激活面板；数据变化如切换"排除免费"则自动重渲染）
        modal.querySelectorAll('.slc-tab').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                const nav = MODAL_NAV.find(n => n.prefix === btn.dataset.tab);
                if (nav) nav.showFn();
            });
        });
        disposers.push(() => {
            modal.remove(); _analysisShell = null; ui._lastAnalysisTab = null;
            // 同步清理 ui 中指向已销毁面板的引用，避免 BFCache 恢复后拿到游离 bodyEl
            _modalKeys.forEach(k => { if (ui[k] && !ui[k].bodyEl?.isConnected) ui[k] = null; });
        });
        _analysisShell = {
            modal,
            panelsEl: modal.querySelector('#slc-analysis-panels'),
            iconEl: modal.querySelector('#slc-analysis-hi'),
            titleEl: modal.querySelector('#slc-analysis-ht'),
            noteEl: modal.querySelector('#slc-analysis-note')
        };
        return _analysisShell;
    }

    // 激活统一窗口中的指定面板：标题栏图标/标题/渐变背景随标签主题色切换
    function activateAnalysisPanel(prefix) {
        const shell = ensureAnalysisShell();
        const meta = _analysisMeta[prefix] || {};
        const nav = MODAL_NAV.find(n => n.prefix === prefix);
        const color = nav?.color || meta.iconBg || '#3b82f6';
        shell.modal.classList.add('visible');
        shell.panelsEl.querySelectorAll('.slc-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === prefix));
        ui._lastAnalysisTab = prefix;
        shell.modal.querySelectorAll('.slc-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === prefix));
        const header = shell.modal.querySelector('#slc-analysis-header');
        header.style.background = `linear-gradient(135deg,${color}26,rgba(15,23,42,.8))`;
        header.style.borderBottomColor = `${color}40`;
        shell.iconEl.style.color = color;
        shell.iconEl.innerHTML = meta.icon || ICONS.info;
        if (meta.title) shell.titleEl.textContent = meta.title;
        shell.noteEl.textContent = t(meta.noteKey || 'dataNote');
    }

    // 打开统一分析窗口（主面板"许可分析"按钮入口；记住上次标签；showFn 内部 hash 保证数据变化时重渲染）
    function openAnalysis() {
        const nav = MODAL_NAV.find(n => n.prefix === ui._lastAnalysisTab) || MODAL_NAV[0];
        nav.showFn();
    }

    // 各功能共用统一窗口：bodyEl 为该功能的专属面板容器；modal 为替身对象，
    // show* 函数内部的 modal.classList.add('visible') / dataset.hash / querySelector 行为保持不变
    function createChartModal(prefix, title, iconBg, noteKey = 'dataNote') {
        const shell = ensureAnalysisShell();
        const nav = MODAL_NAV.find(n => n.prefix === prefix);
        _analysisMeta[prefix] = { title, iconBg, icon: nav?.icon || ICONS[prefix] || ICONS.info, noteKey };
        let bodyEl = shell.panelsEl.querySelector(`#slc-${prefix}-body`);
        if (!bodyEl || !bodyEl.isConnected) {
            const panel = document.createElement('div');
            panel.className = 'slc-panel'; panel.dataset.panel = prefix;
            bodyEl = document.createElement('div');
            bodyEl.id = `slc-${prefix}-body`; bodyEl.className = 'slc-pbody';
            panel.appendChild(bodyEl);
            shell.panelsEl.appendChild(panel);
        }
        const proxy = {
            dataset: {},
            classList: {
                add: c => { if (c === 'visible') activateAnalysisPanel(prefix); },
                remove: c => { if (c === 'visible') shell.modal.classList.remove('visible'); },
                contains: c => c === 'visible' && shell.modal.classList.contains('visible')
            },
            querySelector: sel => shell.modal.querySelector(sel)
        };
        return { modal: proxy, hide: () => shell.modal.classList.remove('visible'), bodyEl };
    }

    const _modalKeys = ['donutRefs','mpRefs','predictRefs','trendRefs','similarRefs','calRefs','delistedRefs','delistedStatsRefs'];

    // 标签栏配置（tabKey 为标签短文本；年份已并入许可分布 tab）
    const MODAL_NAV = [
        { key: 'donutRefs', prefix: 'donut', icon: ICONS.donut, titleKey: 'donutTitle', tabKey: 'tabDonut', showFn: showDonut, color: '#3b82f6' },
        { key: 'mpRefs', prefix: 'mp', icon: ICONS.pie, titleKey: 'mpTitle', tabKey: 'tabMp', showFn: showMp, color: '#06cfbe' },
        { key: 'predictRefs', prefix: 'predict', icon: ICONS.predict, titleKey: 'predictTitle', tabKey: 'tabPredict', showFn: showPredict, color: '#f59e0b' },
        { key: 'trendRefs', prefix: 'trend', icon: ICONS.trend, titleKey: 'trendTitle', tabKey: 'tabTrend', showFn: showTrend, color: '#3b82f6' },
        { key: 'similarRefs', prefix: 'similar', icon: ICONS.similar, titleKey: 'similarTitle', tabKey: 'tabSimilar', showFn: showSimilar, color: '#f97316' },
        { key: 'calRefs', prefix: 'cal', icon: ICONS.calendarHeatmap, titleKey: 'calendarTitle', tabKey: 'tabCal', showFn: showCalendarHeatmap, color: '#10b981' },
        { key: 'delistedRefs', prefix: 'delisted', icon: ICONS.shield, titleKey: 'delistedTitle', tabKey: 'tabDelisted', showFn: showDelisted, color: '#f44336' },
        { key: 'delistedStatsRefs', prefix: 'delistedStats', icon: ICONS.stats, titleKey: 'delistedStatsTitle', tabKey: 'tabDelistedStats', showFn: showDelistedStats, color: '#66c0f4' }
    ];

    function hideAllModals() {
        _modalKeys.forEach(k => ui[k]?.modal.classList.remove('visible'));
        rs.modal?.classList.remove('visible');
    }

    function buildGrid(max, pL, pR, pT, cH) {
        let grid = '';
        for (let i = 0; i <= 5; i++) {
            const v = Math.round(max / 5 * i), y = pT + cH - (cH * i / 5);
            grid += `<line x1="${pL}" y1="${y}" x2="${pR}" y2="${y}" stroke="rgba(255,255,255,.08)"/><text x="${pL - 8}" y="${y + 4}" text-anchor="end" fill="#8a9ba8" font-size="11">${v}</text>`;
        }
        return grid;
    }

    function buildStackedSvg({ labels, data, cats, max, svgW, svgH, pL, pR, pT, pB, bW, clickable, compact }) {
        const cW = svgW - pL - pR, cH = svgH - pT - pB;
        const gap = cW / labels.length;
        const grid = buildGrid(max, pL, svgW - pR, pT, cH);
        let bars = '';
        labels.forEach((label, i) => {
            const item = data[i], cx = pL + gap * i + gap / 2;
            let sh = 0;
            const tot = cats.reduce((s, c) => s + (item.get(c.id) || 0), 0);
            let barStack = '';
            for (const c of cats) {
                const n = item.get(c.id) || 0, ht = max ? (n / max) * cH : 0, y = pT + cH - sh - ht;
                barStack += `<rect x="${cx - bW / 2}" y="${y}" width="${bW}" height="${ht}" fill="${c.color}" opacity=".85" rx="1"><title>${label} ${escHtml(c.label)}: ${n} (${tot ? (n / tot * 100).toFixed(1) : 0}%)</title></rect>`;
                sh += ht;
            }
            if (clickable) {
                bars += `<g class="year-bar-group" data-year="${label}" style="cursor:pointer">${barStack}<rect x="${cx - bW / 2}" y="${pT}" width="${bW}" height="${cH}" fill="transparent"/><text x="${cx}" y="${pT + cH + 18}" text-anchor="middle" fill="#8a9ba8" font-size="11" style="pointer-events:none">${label}</text></g>`;
            } else {
                bars += `${barStack}<text x="${cx}" y="${pT + cH + 18}" text-anchor="middle" fill="#8a9ba8" font-size="11">${label}</text>`;
            }
        });
        // compact 模式：嵌入卡片内（自适应填充、无卡片包装与图例）
        if (compact) {
            return `<div style="display:flex;width:100%;height:100%;align-items:center;justify-content:center"><svg width="100%" height="100%" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet">${grid}${bars}<line x1="${pL}" y1="${pT + cH}" x2="${svgW - pR}" y2="${pT + cH}" stroke="rgba(255,255,255,.15)"/></svg></div>`;
        }
        const legend = cats.map(c => `<span class="yl"><span class="yc" style="background:${c.color}"></span>${escHtml(c.label)}</span>`).join('');
        return `<div style="margin:16px 0;padding:20px;background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px"><div style="display:flex;justify-content:center"><svg width="100%" viewBox="0 0 ${svgW} ${svgH}" style="max-width:${svgW}px">${grid}${bars}<line x1="${pL}" y1="${pT + cH}" x2="${svgW - pR}" y2="${pT + cH}" stroke="rgba(255,255,255,.15)"/></svg></div></div><div id="slc-year-legend">${legend}</div>`;
    }

    // 构建年度/月度图表数据（年份柱状图与月度下钻共用）
    function buildYearChartData(timeUnit, filterYear = null) {
        const cats = isNoFree() ? CATS.filter(c => c.id !== 'free') : CATS;
        const timeMap = new Map();

        for (const row of dataRows()) {
            const cat = row.dataset.category;
            if (!cat || cat === 'other' || (isNoFree() && cat === 'free')) continue;
            const ts = +row.dataset.dateTimestamp || 0;
            if (!ts) continue;

            const d = new Date(ts);
            if (filterYear && d.getFullYear() !== filterYear) continue;

            const timeKey = timeUnit === 'year' ? d.getFullYear() : d.getMonth() + 1;
            if (!timeMap.has(timeKey)) timeMap.set(timeKey, new Map(cats.map(c => [c.id, 0])));
            const td = timeMap.get(timeKey);
            if (td.has(cat)) td.set(cat, td.get(cat) + 1);
        }

        return { cats, timeMap };
    }

    // ==================== Donut Chart（许可分布：年份柱状图 + 饼图 + 柱状图） ====================
    function showDonut() {
        if (!ui.donutRefs) ui.donutRefs = createChartModal('donut', t('donutTitle'), '#3b82f6');
        const { modal } = ui.donutRefs;
        const cnts=chartCounts(), total=cnts.get('total')||0;
        // hash 包含下钻年份状态，避免下钻后数据未变时重开显示错位
        const hash=CATS.map(c=>cnts.get(c.id)).join(',')+'|'+(ui.donutDrillYear||'');
        if(hash===modal.dataset.hash){modal.classList.add('visible');return;}
        modal.dataset.hash=hash;
        renderDonutTab(cnts, total);
        if(ui.donutDrillYear) drillToMonth(ui.donutDrillYear);
        modal.classList.add('visible');
    }

    // 许可分布默认视图：左年份柱状图（点击下钻）+ 右上饼图 + 右下分布柱状图
    function renderDonutTab(cnts, total) {
        const { bodyEl } = ui.donutRefs;

        // ===== 左：年份堆叠柱状图（占比较大，盛满卡片；点击在卡片内下钻月度分布） =====
        const { cats, timeMap } = buildYearChartData('year');
        const times=[...timeMap.keys()].sort((a,b)=>a-b);
        let yearHtml;
        if(!times.length){
            yearHtml=noDataHtml();
        }else{
            const maxVal=Math.max(...times.map(tm=>[...timeMap.get(tm).values()].reduce((s,v)=>s+v,0)));
            const svgW=640,svgH=470,pL=44,pR=12,pT=14,pB=32;
            const bW=Math.min(38,((svgW-pL-pR)/times.length)*.6);
            yearHtml=buildStackedSvg({labels:times,data:times.map(tm=>timeMap.get(tm)),cats,max:maxVal,svgW,svgH,pL,pR,pT,pB,bW,clickable:true,compact:true});
        }

        // ===== 右上：饼状图（环形图自适应 + 紧凑图例） =====
        const dCats=chartCats(), data=dCats.map(c=>({...c,count:cnts.get(c.id)||0})).filter(d=>d.count>0);
        const sz=180,sw=30,r=(sz-sw)/2,C=2*Math.PI*r;
        let off=0;
        const segs=data.map(d=>{
            const dash=(d.count/total)*C;
            const s=`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${sw}" stroke-dasharray="${dash} ${C-dash}" stroke-dashoffset="${-off}" transform="rotate(-90 ${sz/2} ${sz/2})" style="transition:all .3s ease"/>`;
            off+=dash; return s;
        }).join('');
        const pieSvg=`<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" style="filter:drop-shadow(0 4px 12px rgba(0,0,0,.3))">${segs}<text x="50%" y="45%" text-anchor="middle" fill="#c7d5e0" font-size="24" font-weight="bold">${total}</text><text x="50%" y="58%" text-anchor="middle" fill="#8a9ba8" font-size="11">${escHtml(t('total'))}</text></svg>`;
        const legendHtml=data.map(d=>`<div class="li"><div class="lc" style="background:${d.color}"></div><div class="ll">${escHtml(d.label)}</div><div class="lv">${(d.count/total*100).toFixed(1)}%</div></div>`).join('');

        // ===== 右下：分布柱状图 =====
        const maxCount=Math.max(...data.map(d=>d.count),1);
        const barCols=data.map(d=>{
            const pct=(d.count/maxCount*100).toFixed(1);
            return `<div class="bar-col"><div class="bar-value">${d.count}</div><div class="bar-track-v"><div class="bar-fill-v" style="height:${pct}%;background:${d.color}"></div></div><div class="bar-label">${escHtml(d.label)}</div></div>`;
        }).join('');

        bodyEl.innerHTML=`<div id="slc-dt-wrap">
<div id="slc-dt-left">
<div class="slc-dt-head"><div class="slc-sec-title"><span class="dot" style="background:#8b5cf6"></span><span id="slc-dt-left-title">${escHtml(t('tabYear'))}</span></div><button id="slc-dt-back" class="slc-dt-back" title="${escHtml(t('backLabel'))}">← ${escHtml(t('backLabel'))}</button></div>
<div class="slc-svg-fill" id="slc-dt-chart">${yearHtml}</div>
</div>
<div id="slc-dt-right">
<div id="slc-dt-pie"><div class="slc-svg-fill">${pieSvg}</div><div class="slc-donut-legend-c">${legendHtml}</div></div>
<div id="slc-dt-bars"><div class="bar-chart">${barCols}</div></div>
</div></div>`;
        bodyEl.querySelectorAll('.year-bar-group').forEach(g => {
            g.addEventListener('click', () => drillToMonth(+g.dataset.year));
        });
        bodyEl.querySelector('#slc-dt-back').addEventListener('click', () => {
            ui.donutDrillYear = null;
            const c = chartCounts();
            renderDonutTab(c, c.get('total') || 0);
            // 返回按钮渲染后同步 hash，保证下次打开命中当前基础视图
            const m = ui.donutRefs?.modal;
            if (m) m.dataset.hash = CATS.map(cc => c.get(cc.id)).join(',') + '|';
        });
    }

    // 年份下钻：左卡片内绘制该年 12 个月堆叠柱状图（标题切为月份，右上角显示返回按钮）
    function drillToMonth(year) {
        const bodyEl = ui.donutRefs?.bodyEl;
        const left = bodyEl?.querySelector('#slc-dt-left');
        if (!left || !left.isConnected) return;
        ui.donutDrillYear = year;
        const c0 = chartCounts();
        const m = ui.donutRefs?.modal;
        if (m) m.dataset.hash = CATS.map(cc => c0.get(cc.id)).join(',') + '|' + year;
        const { cats: detailCats, timeMap } = buildYearChartData('month', year);
        const months = [1,2,3,4,5,6,7,8,9,10,11,12];
        const monthData = months.map(m => timeMap.get(m) || new Map(detailCats.map(c => [c.id, 0])));
        const sumOf = m => [...m.values()].reduce((s, v) => s + v, 0);
        const maxM = Math.max(...monthData.map(sumOf), 1);
        const svgW=640,svgH=470,pL=44,pR=12,pT=14,pB=32;
        const bW=Math.min(38,((svgW-pL-pR)/12)*.6);
        const isEn = locale === 'en';
        const chartHtml=buildStackedSvg({labels:months.map(m=>isEn?String(m).padStart(2,'0'):m+'月'),data:monthData,cats:detailCats,max:maxM,svgW,svgH,pL,pR,pT,pB,bW,clickable:false,compact:true});

        left.querySelector('#slc-dt-left-title').textContent = `${year} · ${t('monthlyDistribution')}`;
        left.querySelector('#slc-dt-back').classList.add('show');
        left.querySelector('#slc-dt-chart').innerHTML = chartHtml;
    }

    // ==================== Monthly Share（月度占比标签页） ====================
    // 按年→月聚合分类计数（月度占比数据源）
    function buildMonthlyMap() {
        const cats = isNoFree() ? CATS.filter(c => c.id !== 'free') : CATS;
        const map = new Map();
        for (const row of dataRows()) {
            const cat = row.dataset.category;
            if (!cat || cat === 'other' || (isNoFree() && cat === 'free')) continue;
            const ts = +row.dataset.dateTimestamp || 0;
            if (!ts) continue;
            const d = new Date(ts);
            const y = d.getFullYear(), m = d.getMonth() + 1;
            if (!map.has(y)) map.set(y, new Map());
            const ym = map.get(y);
            if (!ym.has(m)) ym.set(m, new Map(cats.map(c => [c.id, 0])));
            const mm = ym.get(m);
            if (mm.has(cat)) mm.set(cat, mm.get(cat) + 1);
        }
        return { cats, map };
    }

    // 单月饼图 SVG（学习好友管理器家庭组月度饼图：扇区=分类、中心=总数）
    function buildMpPieSvg(entry, cats) {
        const slices = cats.map(c => ({ label: c.label, count: entry ? (entry.get(c.id) || 0) : 0, color: c.color })).filter(s => s.count > 0);
        const total = slices.reduce((s, sl) => s + sl.count, 0);
        if (total === 0) return null;
        const r = 38, cx = 50, cy = 50;
        let paths = '';
        if (slices.length === 1) {
            const sl = slices[0];
            paths = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${sl.color}" opacity="0.8"><title>${escHtml(sl.label)}: ${sl.count} (100%)</title></circle>`;
        } else {
            let a0 = -Math.PI / 2;
            slices.forEach(sl => {
                const ang = (sl.count / total) * Math.PI * 2;
                const a1 = a0 + ang;
                const x1 = cx + r * Math.cos(a0), y1 = cy + r * Math.sin(a0);
                const x2 = cx + r * Math.cos(a1), y2 = cy + r * Math.sin(a1);
                const la = ang > Math.PI ? 1 : 0;
                const pct = Math.round(sl.count / total * 100);
                paths += `<path d="M${cx},${cy} L${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${la},1 ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="${sl.color}" opacity="0.8" stroke="#1e293b" stroke-width="1.5"><title>${escHtml(sl.label)}: ${sl.count} (${pct}%)</title></path>`;
                a0 = a1;
            });
        }
        paths += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">${total}</text>`;
        return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">${paths}</svg>`;
    }

    function showMp() {
        if (!ui.mpRefs) ui.mpRefs = createChartModal('mp', t('mpTitle'), '#06cfbe');
        const { modal, bodyEl } = ui.mpRefs;
        const cnts=chartCounts();
        const hash=CATS.map(c=>cnts.get(c.id)).join(',');
        if(hash===modal.dataset.hash){modal.classList.add('visible');return;}
        modal.dataset.hash=hash;

        const { cats: mpCats, map: mpMap } = buildMonthlyMap();
        const isEn = locale === 'en';
        if(!mpMap.size){
            bodyEl.innerHTML=noDataHtml();
            modal.classList.add('visible');
            return;
        }
        const legendItems=mpCats.map(c=>`<span style="display:flex;align-items:center;gap:5px;font-size:10px;color:#94a3b8"><span style="width:10px;height:10px;border-radius:3px;background:${c.color};display:inline-block"></span>${escHtml(c.label)}</span>`).join('');
        const years=[...mpMap.keys()].sort((a,b)=>b-a);
        let peak=1,monthCount=0,grand=0;
        const groupsHtml=years.map(year=>{
            const ym=mpMap.get(year);
            let items='',yearTotal=0;
            for(let m=1;m<=12;m++){
                const entry=ym.get(m);
                const mLabel=isEn?String(m).padStart(2,'0'):m+'月';
                if(entry){
                    monthCount++;
                    const mSum=[...entry.values()].reduce((s,v)=>s+v,0);
                    yearTotal+=mSum;
                    if(mSum>peak)peak=mSum; // 峰值=单月许可总量（此前误取单分类最大值）
                    items+=`<div class="slc-mp-item"><div class="slc-mp-svg-wrap">${buildMpPieSvg(entry,mpCats)}</div><div class="slc-mp-label">${mLabel}</div></div>`;
                }else{
                    items+=`<div class="slc-mp-item empty"><div class="slc-mp-svg-wrap"></div><div class="slc-mp-label" style="color:#475569">${mLabel}</div></div>`;
                }
            }
            grand+=yearTotal;
            return `<div class="slc-mp-year-group"><div class="slc-mp-year-title">${year}<span style="font-size:10px;font-weight:400;color:#94a3b8">${t('mpAdded')} ${yearTotal}</span></div><div class="slc-mp-grid">${items}</div></div>`;
        }).join('');

        bodyEl.innerHTML=`<div class="slc-mp-wrap"><div class="slc-mp-legend">${legendItems}</div><div class="slc-mp-scroll">${groupsHtml}</div><div class="slc-mp-summary"><span>${t('total')}: ${grand}</span><span>${t('mpMonths')}: ${monthCount}</span><span>${t('mpPeak')}: ${peak} ${t('mpPerMonth')}</span></div></div>`;
        modal.classList.add('visible');
    }

    // ==================== 预测（许可频率标签页） ====================

    function buildPredictSum({ rows, udates, apd, avg, lastD, predD }) {
        return `<div id="slc-ps">
            <div class="pc"><div class="pc-i blue">${ICONS.similar}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictTotalItems'))}</span><span class="pc-v">${rows}</span></div></div>
            <div class="pc"><div class="pc-i purple">${ICONS.calendarHeatmap}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictTotalGames'))}</span><span class="pc-v">${udates}</span></div></div>
            <div class="pc"><div class="pc-i cyan">${ICONS.predict}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictAvgPerDay'))}</span><span class="pc-v">${apd}</span></div></div>
            <div class="pc"><div class="pc-i green">${ICONS.clock}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictOverallAvg'))}</span><span class="pc-v">${avg.toFixed(1)} ${escHtml(t('predictDays'))}</span></div></div>
            <div class="pc"><div class="pc-i orange">${ICONS.donut}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictLastDate'))}</span><span class="pc-v">${fmtD(lastD)}</span></div></div>
            <div class="pc"><div class="pc-i rose">${ICONS.trend}</div><div class="pc-t"><span class="pc-l">${escHtml(t('predictNextDate'))}</span><span class="pc-v ac">${fmtD(predD)}</span></div></div>
        </div>`;
    }

    function buildPredictTable(ym, ycMap, ylMap) {
        const yrs = [...ym.keys()].sort((a, b) => b - a);
        const tRows = yrs.map(y => {
            const info = ym.get(y), a = info.ints.length > 0 ? info.ints.reduce((s, v) => s + v, 0) / info.ints.length : 0;
            const daysInYear = ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365;
            const cnt = ycMap.get(y) || 0, lic = ylMap.get(y) || 0, daily = cnt > 0 ? (lic / cnt).toFixed(2) : '0.00', pct = Math.min(100, cnt / daysInYear * 100).toFixed(1);
            return `<tr><td style="font-weight:600">${y}</td><td>${lic}</td><td>${cnt}</td><td>${daily}</td><td>${a > 0 ? a.toFixed(1) + ' ' + escHtml(t('predictDays')) : '-'}</td><td style="min-width:120px"><div class="pb"><div class="pb-f" style="width:${pct}%"></div></div></td></tr>`;
        }).join('');
        return `<div id="slc-pr"><table id="slc-pt"><thead><tr><th>${escHtml(t('yearTitle'))}</th><th>${escHtml(t('predictYearLicenses'))}</th><th>${escHtml(t('predictYearCount'))}</th><th>${escHtml(t('predictDailyLicenses'))}</th><th>${escHtml(t('predictYearAvg'))}</th><th>${escHtml(t('predictYearRatio'))}</th></tr></thead><tbody>${tRows}</tbody></table></div>`;
    }

    function showPredict() {
        if (!ui.predictRefs) ui.predictRefs = createChartModal('predict', t('predictTitle'), '#f59e0b', 'predictNote');
        const { modal, bodyEl } = ui.predictRefs;
        const rows = dataRows().filter(r => r.dataset.category && r.dataset.category !== 'free' && +r.dataset.dateTimestamp > 0);
        if (rows.length < 2) { bodyEl.innerHTML = noDataHtml(); modal.classList.add('visible'); return; }

        const dateSet = new Set(), udates = [];
        for (const r of rows) { const ts = +r.dataset.dateTimestamp; if (ts > 0 && !dateSet.has(ts)) { dateSet.add(ts); udates.push(ts); } }
        udates.sort((a, b) => a - b);
        if (udates.length < 2) { bodyEl.innerHTML = noDataHtml(); modal.classList.add('visible'); return; }

        const intervals = [];
        for (let i = 1; i < udates.length; i++) intervals.push(Math.round((udates[i] - udates[i - 1]) / CFG.DAY_MS));
        const avg = intervals.reduce((s, v) => s + v, 0) / intervals.length;

        const ym = new Map();
        for (let i = 1; i < udates.length; i++) {
            const y = new Date(udates[i]).getFullYear();
            if (!ym.has(y)) ym.set(y, { ints: [], cnt: 0 });
            ym.get(y).ints.push(Math.round((udates[i] - udates[i - 1]) / CFG.DAY_MS));
            ym.get(y).cnt++;
        }
        const ycMap = new Map(), ylMap = new Map();
        for (const ts of udates) { const y = new Date(ts).getFullYear(); ycMap.set(y, (ycMap.get(y) || 0) + 1); }
        for (const r of rows) { const ts = +r.dataset.dateTimestamp; if (ts > 0) { const y = new Date(ts).getFullYear(); ylMap.set(y, (ylMap.get(y) || 0) + 1); } }

        const lastD = new Date(udates[udates.length - 1]);
        const predD = new Date(lastD.getTime() + avg * CFG.DAY_MS);
        const apd = udates.length > 0 ? (rows.length / udates.length).toFixed(2) : '0';

        bodyEl.innerHTML = `<div id="slc-pb">${buildPredictSum({ rows: rows.length, udates: udates.length, apd, avg, lastD, predD })}${buildPredictTable(ym, ycMap, ylMap)}</div>`;
        modal.classList.add('visible');
    }

    // ==================== 增加曲线（趋势标签页：按月折线，SVG 随窗口自适应盛满） ====================
    function showTrend() {
        if (!ui.trendRefs) ui.trendRefs = createChartModal('trend', t('trendTitle'), '#3b82f6', 'dataNote');
        const { modal, bodyEl } = ui.trendRefs;

        // 分类颜色（与主分类统一）
        const catColors = { all: '#64748b', ...Object.fromEntries(CATS.map(c => [c.id, c.color])) };
        const activeCats = isNoFree() ? CATS.filter(c => c.id !== 'free') : CATS;
        const catOrder = activeCats.map(c => c.id);

        // 初始化可见性（默认不显示总和，只显示4个分类）
        if (!ui.trendVisible) ui.trendVisible = new Set(catOrder);

        // 尊重"排除免费"筛选：排除免费时不计入 free 行
        const allRows = dataRows().filter(r => r.dataset.category && r.dataset.category !== 'other' && +r.dataset.dateTimestamp > 0 && !(isNoFree() && r.dataset.category === 'free'));

        // 创建图表容器（筛选按钮行 + 图表卡片盛满面板）
        const chartContainerId = 'slc-trend-chart';
        bodyEl.innerHTML = `<div id="${chartContainerId}" class="slc-trend-chart">${noDataHtml()}</div>`;
        const chartContainer = bodyEl.querySelector(`#${chartContainerId}`);

        // 清理上一次的事件处理器（修复 #2）
        if (bodyEl._trendCleanup) { bodyEl._trendCleanup(); bodyEl._trendCleanup = null; }
        let trendFilterHandler = null;
        let trendCumHandler = null;

        function renderTrend() {
            const visibleCats = catOrder.filter(c => ui.trendVisible.has(c));
            const showAll = ui.trendVisible.has('all');
            if (!visibleCats.length && !showAll) { chartContainer.innerHTML = noDataHtml(); return; }

            const rows = allRows.filter(r => ui.trendVisible.has(r.dataset.category) || showAll);
            if (!rows.length) { chartContainer.innerHTML = noDataHtml(); return; }

            // 按月统计每个分类和总和
            const emptyMonth = () => ({ all: 0, ...Object.fromEntries(catOrder.map(c => [c, 0])) });
            const monthly = new Map();
            for (const row of rows) {
                const ts = +row.dataset.dateTimestamp;
                const d = new Date(ts);
                const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
                if (!monthly.has(key)) monthly.set(key, emptyMonth());
                const cat = row.dataset.category;
                if (monthly.get(key)[cat] !== undefined) {
                    monthly.get(key)[cat]++;
                    monthly.get(key).all++;
                }
            }

            const sorted = [...monthly.entries()].sort((a, b) => a[0].localeCompare(b[0]));

            // 补齐中间空月为 0，按真实月份差定位横轴（连续月份序列，索引即真实月份偏移）
            const monthList = [];
            if (sorted.length) {
                const [sy, sm] = sorted[0][0].split('-').map(Number);
                const [ey, em] = sorted[sorted.length - 1][0].split('-').map(Number);
                let cy = sy, cm = sm;
                while (cy < ey || (cy === ey && cm <= em)) {
                    const key = `${cy}-${String(cm).padStart(2, '0')}`;
                    monthList.push({ y: cy, data: monthly.get(key) || emptyMonth() });
                    cm++; if (cm > 12) { cm = 1; cy++; }
                }
            }

            // 累加模式下计算累计值
            let data = monthList.map(x => ({ ...x.data }));
            if (ui.trendCumulative) {
                const cum = emptyMonth();
                data = data.map(d => {
                    for (const c of ['all', ...catOrder]) cum[c] += d[c];
                    return { ...cum };
                });
            }

            const max = Math.max(...data.map(x => {
                let m = 0;
                if (showAll) m = Math.max(m, x.all);
                catOrder.forEach(c => { if (ui.trendVisible.has(c)) m = Math.max(m, x[c]); });
                return m;
            })) || 1;
            const svgW = 1000, svgH = 540, pL = 56, pR = 24, pT = 20, pB = 64;
            const cW = svgW - pL - pR, cH = svgH - pT - pB;
            const step = cW / (monthList.length - 1 || 1);

            // 生成每条可见曲线
            const lineKeys = [...(showAll ? ['all'] : []), ...visibleCats];
            const lines = lineKeys.map(cat => {
                const points = data.map((item, i) => {
                    const x = pL + i * step;
                    const y = pT + cH - (item[cat] / max * cH);
                    return `${x},${y}`;
                }).join(' ');
                return `<polyline points="${points}" fill="none" stroke="${catColors[cat]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
            }).join('');

            // 网格
            const grid = buildGrid(max, pL, svgW - pR, pT, cH);

            // 年份标签（连续月份序列下按真实月份位置定位）
            let labels = '';
            let lastYear = '';
            monthList.forEach((mo, i) => {
                if (String(mo.y) !== lastYear) {
                    const x = pL + i * step;
                    labels += `<text x="${x}" y="${pT + cH + 18}" text-anchor="middle" fill="#8a9ba8" font-size="11">${mo.y}</text>`;
                    lastYear = String(mo.y);
                }
            });

            const svg = `<svg width="100%" height="100%" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet">${grid}${lines}${labels}<line x1="${pL}" y1="${pT+cH}" x2="${svgW-pR}" y2="${pT+cH}" stroke="rgba(255,255,255,.15)"/></svg>`;

            chartContainer.innerHTML = svg;
        }

        // 筛选按钮
        const filterBtns = document.createElement('div');
        filterBtns.setAttribute('data-trend-filter-btns', 'true');
        filterBtns.style.cssText = 'display:flex;gap:12px;justify-content:center;flex-shrink:0;margin-bottom:10px;padding:12px;background:rgba(0,0,0,.2);border-radius:8px';

        // 累加模式切换开关（内联到筛选按钮行）
        const cumToggle = document.createElement('div');
        cumToggle.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:16px;padding-left:16px;border-left:1px solid rgba(255,255,255,.15)';
        cumToggle.innerHTML = `<span style="font-size:13px;color:#c7d5e0">${t('trendCumulative')}</span><label style="position:relative;width:36px;height:20px;cursor:pointer"><input type="checkbox" id="slc-trend-cum" style="opacity:0;width:0;height:0;position:absolute"><span class="tg-track" style="position:absolute;inset:0;background:#2a475e;border:1px solid #4a6a7a;border-radius:10px;transition:all .2s"><span style="position:absolute;top:2px;width:14px;height:14px;border-radius:50%;transition:all .2s"></span></span></label>`;
        const cumInput = cumToggle.querySelector('#slc-trend-cum');
        const cumTrack = cumToggle.querySelector('.tg-track');
        const cumThumb = cumTrack.querySelector('span');
        cumInput.checked = ui.trendCumulative;
        function updateCumStyle() {
            const on = ui.trendCumulative;
            cumTrack.style.background = on ? 'rgba(59,130,246,.3)' : '#2a475e';
            cumTrack.style.borderColor = on ? '#3b82f6' : '#4a6a7a';
            cumThumb.style.left = on ? '16px' : '2px';
            cumThumb.style.background = on ? '#3b82f6' : '#8a9ba8';
        }
        updateCumStyle();
        
        trendCumHandler = () => {
            ui.trendCumulative = cumInput.checked;
            updateCumStyle();
            renderTrend();
        };
        cumInput.addEventListener('change', trendCumHandler);

        // 注册清理函数，下次打开时移除旧监听器（修复 #2）
        bodyEl._trendCleanup = () => {
            cumInput.removeEventListener('change', trendCumHandler);
            filterBtns.removeEventListener('click', trendFilterHandler);
        };

        function updateFilterBtns() {
            const allVisible = ui.trendVisible.has('all');
            filterBtns.innerHTML = `<button class="slc-trend-filter" data-cat="all" style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:${allVisible ? 'rgba(255,255,255,.1)' : 'transparent'};border:1px solid ${allVisible ? catColors.all : 'rgba(255,255,255,.2)'};border-radius:6px;cursor:pointer;transition:all .2s"><div style="width:12px;height:12px;border-radius:2px;background:${allVisible ? catColors.all : 'rgba(255,255,255,.3)'}"></div><span style="font-size:13px;color:${allVisible ? '#c7d5e0' : '#64748b'}">${escHtml(t('all'))}</span></button>` + catOrder.map(cat => {
                const visible = ui.trendVisible.has(cat);
                return `<button class="slc-trend-filter" data-cat="${cat}" style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:${visible ? 'rgba(255,255,255,.1)' : 'transparent'};border:1px solid ${visible ? catColors[cat] : 'rgba(255,255,255,.2)'};border-radius:6px;cursor:pointer;transition:all .2s"><div style="width:12px;height:12px;border-radius:2px;background:${visible ? catColors[cat] : 'rgba(255,255,255,.3)'}"></div><span style="font-size:13px;color:${visible ? '#c7d5e0' : '#64748b'}">${escHtml(t(cat))}</span></button>`;
            }).join('');
            filterBtns.appendChild(cumToggle);
        }

        updateFilterBtns();
        bodyEl.insertBefore(filterBtns, chartContainer);
        renderTrend();

        // 绑定筛选事件（使用引用以便清理）
        trendFilterHandler = e => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const cat = btn.dataset.cat;
            if (ui.trendVisible.has(cat)) {
                ui.trendVisible.delete(cat);
            } else {
                ui.trendVisible.add(cat);
            }
            renderTrend();
            updateFilterBtns();
        };
        filterBtns.addEventListener('click', trendFilterHandler);

        modal.classList.add('visible');
    }

    // ==================== Similar License Guess ====================
    function showSimilar() {
        if (!ui.similarRefs) ui.similarRefs = createChartModal('similar', t('similarTitle'), '#f97316', 'dataNote');
        const { modal, bodyEl } = ui.similarRefs;

        // 获取所有非免费游戏名称
        const catMap = new Map(CATS.map(c => [c.id, c]));
        const rows = dataRows().filter(r => r.dataset.gameName && r.dataset.category && r.dataset.category !== 'other' && !(isNoFree() && r.dataset.category === 'free'));
        const names = rows.map(r => {
            const cat = catMap.get(r.dataset.category);
            return {
                name: r.dataset.gameName.trim(),
                cat: r.dataset.category,
                catLabel: cat?.label || r.dataset.category,
                catColor: cat?.color || '#64748b'
            };
        });

        if (names.length < 2) {
            bodyEl.innerHTML = noDataHtml();
            modal.classList.add('visible');
            return;
        }

        // 前缀单词数选择
        if (ui.similarPrefixWords === undefined) ui.similarPrefixWords = 5;
        let prefixWords = ui.similarPrefixWords;
        const prefixBtns = Array.from({length:10},(_,i)=>i+1).map(n=>`<button class="slc-similar-pbtn" data-n="${n}" style="padding:4px 12px;background:${prefixWords===n?'rgba(249,115,22,.2)':'transparent'};border:1px solid ${prefixWords===n?'#f97316':'rgba(255,255,255,.2)'};border-radius:4px;cursor:pointer;color:${prefixWords===n?'#f97316':'#8a9ba8'};font-size:13px;transition:all .2s">${n}</button>`).join('');
        const prefixBar = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;padding:12px;background:rgba(0,0,0,.2);border-radius:8px"><span style="font-size:13px;color:#c7d5e0">${t('similarPrefixLen')}:</span>${prefixBtns}</div>`;

        function getWordPrefix(name, count) {
            // 按空格/特殊字符分词，取前 count 个单词
            const words = name.split(/[\s\-:_,]+/).filter(w => w.length > 0);
            return { key: words.slice(0, count).join(' ').toLowerCase(), display: words.slice(0, count).join(' ') };
        }

        function groupByPrefix(wordCount) {
            const groups = new Map();
            for (const item of names) {
                const { key, display } = getWordPrefix(item.name, wordCount);
                const words = item.name.split(/[\s\-:_,]+/).filter(w => w.length > 0);
                if (words.length < wordCount) continue;
                if (!groups.has(key)) groups.set(key, { display, items: [] });
                groups.get(key).items.push(item);
            }
            return [...groups.entries()].filter(g => g[1].items.length >= 2).sort((a, b) => b[1].items.length - a[1].items.length);
        }

        function renderSimilar(count) {
            const groups = groupByPrefix(count);
            if (!groups.length) {
                return noDataHtml();
            }

            const list = groups.map((g, i) => {
                const [key, { display, items }] = g;
                const itemList = items.map(it => `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05)"><span style="width:8px;height:8px;border-radius:2px;background:${it.catColor};flex-shrink:0"></span><span style="font-size:13px;color:#c7d5e0;flex:1">${escHtml(it.name)}</span><span style="font-size:12px;color:${it.catColor}">${escHtml(it.catLabel)}</span></div>`).join('');
                return `<div class="slc-similar-group" style="background:var(--bg-card);border:1px solid var(--border-card);border-radius:12px;margin-bottom:12px;overflow:hidden"><div class="slc-similar-hd" style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:rgba(0,0,0,.2);cursor:pointer;user-select:none"><span style="font-size:14px;font-weight:600;color:#f97316">${escHtml(display)}</span><span style="display:flex;align-items:center;gap:8px"><span style="font-size:13px;color:#8a9ba8">${t('similarCount')}: ${items.length}</span><svg class="slc-similar-arrow" style="width:14px;height:14px;color:#8a9ba8;transition:transform .2s;transform:rotate(-90deg)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span></div><div class="slc-similar-bd" style="padding:0 16px;max-height:0;overflow:hidden;transition:max-height .3s ease,padding .3s ease">${itemList}</div></div>`;
            }).join('');

            return list;
        }

        bodyEl.innerHTML = prefixBar + `<div id="slc-similar-result">${renderSimilar(prefixWords)}</div>`;

        // 折叠/展开事件：bodyEl 在多次打开间复用，只绑定一次
        if (!bodyEl._similarFoldBound) {
            bodyEl._similarFoldBound = true;
            bodyEl.addEventListener('click', e => {
                const hd = e.target.closest('.slc-similar-hd');
                if (!hd) return;
                const card = hd.closest('.slc-similar-group');
                const bd = card.querySelector('.slc-similar-bd');
                const arrow = hd.querySelector('.slc-similar-arrow');
                const expanded = bd.style.maxHeight !== '0px';
                if (expanded) {
                    bd.style.maxHeight = '0px';
                    bd.style.padding = '0 16px';
                    arrow.style.transform = 'rotate(-90deg)';
                } else {
                    bd.style.maxHeight = bd.scrollHeight + 32 + 'px';
                    bd.style.padding = '12px 16px';
                    arrow.style.transform = 'rotate(0deg)';
                }
            });
        }

        // 前缀单词数选择事件：old firstElementChild 随 innerHTML 替换被销毁，无需手动解绑
        bodyEl.firstElementChild.addEventListener('click', e => {
            const btn = e.target.closest('.slc-similar-pbtn');
            if (!btn) return;
            prefixWords = ui.similarPrefixWords = +btn.dataset.n;
            bodyEl.querySelectorAll('.slc-similar-pbtn').forEach(b => {
                const active = +b.dataset.n === prefixWords;
                b.style.background = active ? 'rgba(249,115,22,.2)' : 'transparent';
                b.style.borderColor = active ? '#f97316' : 'rgba(255,255,255,.2)';
                b.style.color = active ? '#f97316' : '#8a9ba8';
            });
            bodyEl.querySelector('#slc-similar-result').innerHTML = renderSimilar(prefixWords);
        });

        modal.classList.add('visible');
    }

    // ==================== CDKey Redeem ====================
    const FAIL_MAP = {14:'invalidKey',15:'duplicateKey',53:'rateLimit',13:'regionRestrict',9:'alreadyOwned',24:'missingDep',50:'walletCode'};
    const SVG_OK='<svg viewBox="0 0 24 24" style="width:16px;height:16px;vertical-align:middle;margin-right:4px" fill="none"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M7 12l2.5 2.5L17 7" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const SVG_FAIL='<svg viewBox="0 0 24 24" style="width:16px;height:16px;vertical-align:middle;margin-right:4px" fill="none"><circle cx="12" cy="12" r="10" fill="#ef4444"/><path d="M8 8l8 8M16 8l-8 8" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const NO_COVER_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
    const rs = { keyN:0, recvN:0, failSet:new Set(), recvSet:new Set(), modal:null, batchT:null, rowMap:new Map(), refs:{}, activeRequests:0, coverShown:new Set(), subApps:new Map(), cardView:false, batchGen:0, curBatch:null };

    const extractKeys = text => [...new Set((text||'').trim().toUpperCase().match(/([0-9A-Z]{5}-){2,4}[0-9A-Z]{5}/g)||[])];
    const maskKey = key => key.replace(/-[^-]+$/, '-*****');

    function showRedeem(){if(!rs.modal)createRedeem();rs.modal.classList.add('visible');}

    function redeemDone(){
        const{refs:{act:$$a,inp:$$i,stTotal:$$t,stSuccess:$$s,stFail:$$f}}=rs;
        const fc=rs.failSet.size,sc=rs.recvN-fc;
        if($$t)$$t.textContent=rs.recvN;
        if($$s)$$s.textContent=sc;
        if($$f)$$f.textContent=fc;
        // 完成提示按"本批"统计：连续多次激活时不再累计上一批的数量
        const b=rs.curBatch;
        if(b&&b.recv>=b.total){
            rs.curBatch=null;
            if(rs.activeRequests===0){if($$a)$$a.disabled=false;if($$i)$$i.disabled=false;}
            toast(t('redeemDone').replace('{total}',b.total).replace('{success}',b.recv-b.fail).replace('{fail}',b.fail),b.fail>0?'error':'success',5000);
        }
    }

    const REDEEM_SVG = {
        key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
        total: '<svg viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><line x1="8" y1="14" x2="16" y2="14"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
        ok: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M7 12l2.5 2.5L17 7" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        fail: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#ef4444"/><path d="M8 8l8 8M16 8l-8 8" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    function createRedeem(){
        const modal=document.createElement('div');
        modal.id='slc-redeem-modal';modal.className='slc-modal';
        modal.innerHTML=`<div id="slc-redeem-c" class="slc-mc slc-win">
            <div class="slc-win-header" style="background:linear-gradient(135deg,rgba(59,130,246,.15),rgba(15,23,42,.8));border-bottom-color:rgba(59,130,246,.25)"><div class="slc-win-title"><span class="slc-win-ico" style="color:#3b82f6">${REDEEM_SVG.key}</span><span>${t('redeemTitle')}</span></div><div id="slc-rstats" style="margin-left:auto;display:flex;gap:6px"><div class="pc"><div class="pc-i blue">${REDEEM_SVG.total}</div><div class="pc-t"><span class="pc-l">${t('totalLabel')}</span><span class="pc-v" id="slc-rs-total">0</span></div></div><div class="pc"><div class="pc-i green">${REDEEM_SVG.ok}</div><div class="pc-t"><span class="pc-l">${t('successLabel')}</span><span class="pc-v" id="slc-rs-success">0</span></div></div><div class="pc"><div class="pc-i red">${REDEEM_SVG.fail}</div><div class="pc-t"><span class="pc-l">${t('failLabel')}</span><span class="pc-v" id="slc-rs-fail">0</span></div></div></div><div class="slc-win-actions"><button id="slc-rview" title="切换视图"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></button><button class="slc-win-close" id="slc-redeem-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div></div>
            <div class="slc-win-body">
            <div style="display:flex;gap:10px;align-items:stretch"><textarea id="slc-rinp" rows="3" placeholder="${t('redeemPlaceholder')}" style="flex:1;height:92px;resize:vertical"></textarea><div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr;gap:8px;flex-shrink:0;min-width:140px"><button id="slc-rpaste" class="rb" style="height:36px;padding:0 8px;font-size:13px">${t('pasteBtn')}</button><button id="slc-rclear" class="rb" style="height:36px;padding:0 8px;font-size:13px">${t('clearBtn')}</button><button id="slc-ra" class="rb rb1" style="grid-column:1/3;font-size:13px;gap:6px;padding:0 8px">${REDEEM_SVG.key}${t('activateBtn')}</button></div></div>
            <div style="display:flex;gap:12px;margin-top:12px;flex:1;min-height:0;align-items:stretch">
            <div style="flex:7;min-width:0;display:flex;flex-direction:column">
            <table id="slc-rt"><colgroup><col><col><col><col><col><col></colgroup><thead><tr><th>${t('indexLabel')}</th><th>Key</th><th>${t('resultLabel')}</th><th>Sub</th><th>${t('itemLabel')}</th><th>AppID</th></tr></thead><tbody id="slc-rtb"><tr class="r-empty"><td colspan="6" style="text-align:center;color:#64748b;padding:28px 10px;font-size:13px">${t('noRedeemRecord')}</td></tr></tbody></table>
            <div id="slc-rcards" style="display:none"></div>
            </div>
            <div id="slc-rside"><div id="slc-rgrid"><div class="s-empty"><div class="s-ico">${REDEEM_SVG.key}</div><div class="s-t">${t('coverEmpty')}</div></div></div></div>
            </div>
            <div class="slc-mf">${ICONS.info}<span class="slc-mf-t">${t('dataNote')}</span><div style="margin-left:auto;display:flex;gap:8px;align-items:center"><button id="slc-rch" class="rb">${t('clearHistory')}</button><button id="slc-rcf" class="rb">${t('copyFailed')}</button><button id="slc-rcs" class="rb">${t('copySub')}</button></div></div></div></div>`;
        document.body.appendChild(modal);
        const $=s=>modal.querySelector(s);
        const $inp=$('#slc-rinp'),$tbody=$('#slc-rtb'),$act=$('#slc-ra');
        const $stTotal=$('#slc-rs-total'),$stSuccess=$('#slc-rs-success'),$stFail=$('#slc-rs-fail');
        rs.refs={inp:$inp,tbody:$tbody,act:$act,stTotal:$stTotal,stSuccess:$stSuccess,stFail:$stFail,covers:$('#slc-rgrid'),cards:$('#slc-rcards')};
        const hideModal=()=>rs.modal.classList.remove('visible');
        modal.addEventListener('click',e=>{if(e.target===modal)hideModal();});
        $('#slc-redeem-close').addEventListener('click',hideModal);
        $('#slc-rpaste').addEventListener('click',e=>{stopEv(e,()=>navigator.clipboard.readText().then(text=>{const keys=extractKeys(text);$inp.value=keys.reduce((s,k,i)=>s+(i%4===0&&i?'\n':'    ')+k,'').trim();toast(keys.length?t('pasteKeyCount').replace('{count}',keys.length):t('pasteNoKey'),keys.length?'success':'error');}).catch(()=>{}));});
        $('#slc-rclear').addEventListener('click',e=>{stopEv(e,()=>{$inp.value='';toast(t('inputCleared'),'info');});});
        $('#slc-rch').addEventListener('click',e=>{stopEv(e,()=>{$tbody.innerHTML=`<tr class="r-empty"><td colspan="6" style="text-align:center;color:#64748b;padding:28px 10px;font-size:13px">${t('noRedeemRecord')}</td></tr>`;rs.refs.cards.innerHTML='';rs.failSet.clear();rs.recvSet.clear();rs.rowMap.clear();rs.keyN=0;rs.recvN=0;rs.batchGen++;rs.curBatch=null;clearInterval(rs.batchT);rs.batchT=null;resetCovers();$stTotal.textContent='0';$stSuccess.textContent='0';$stFail.textContent='0';
            // 有在途旧请求时保持按钮禁用，待其归零后由回调恢复，避免并发失控
            const busy=rs.activeRequests>0;$act.disabled=busy;$inp.disabled=busy;
            toast(t('clearBtn'),'info');});});
        $('#slc-rcf').addEventListener('click',e=>{stopEv(e,()=>{if(rs.failSet.size){GM_setClipboard([...rs.failSet].join(','));toast(`${t('copiedKeys')} (${rs.failSet.size})`,'success');}else{toast(t('noFailedKeys'),'error');}});});
        $('#slc-rcs').addEventListener('click',e=>{stopEv(e,()=>{const lines=[...modal.querySelectorAll('#slc-rtb tr:not(.r-empty)')].map(row=>{const subId=row.querySelector('.rsub code')?.textContent.trim()||'';const gn=row.querySelector('.rgame')?.textContent.trim()||'';return(subId&&subId!=='——')?`${subId}\t${gn}`:'';}).filter(Boolean);if(lines.length){GM_setClipboard(lines.join('\n'));toast(`${t('copiedKeys')} (${lines.length})`,'success');}else{toast(t('noSubData'),'error');}});});
        $('#slc-ra').addEventListener('click',e=>{stopEv(e,()=>{const keys=extractKeys($inp.value);if(keys.length)doRedeem(keys);else toast(t('noKeyInput'),'error');});});
        $tbody.addEventListener('click',e=>{const td=e.target.closest('.rkey');if(!td)return;const key=td.closest('tr').dataset.key;const full=td.classList.toggle('unmasked');td.querySelector('code').textContent=full?key:maskKey(key);GM_setClipboard(key);toast(t('copiedKeys'),'success');});
        rs.refs.cards.addEventListener('click',e=>{const el=e.target.closest('.slc-rc-key');if(!el)return;const key=el.closest('.slc-rcard').dataset.key;const full=el.classList.toggle('unmasked');el.querySelector('code').textContent=full?key:maskKey(key);GM_setClipboard(key);toast(t('copiedKeys'),'success');});
        $('#slc-rview').addEventListener('click',()=>{
            rs.cardView=!rs.cardView;
            const tbl=$('#slc-rt'),cds=rs.refs.cards,rside=$('#slc-rside'),btn=$('#slc-rview'),leftCol=tbl.parentElement;
            if(rs.cardView){tbl.style.display='none';rside.style.display='none';cds.style.display='grid';leftCol.style.flex='1';btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>';renderAllCards();}
            else{tbl.style.display='block';rside.style.display='';cds.style.display='none';leftCol.style.flex='7';btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';}
        });
        rs.modal=modal;
        disposers.push(()=>{clearInterval(rs.batchT);modal?.remove();rs.modal=null;});
    }

    const COVER_CACHE=new Map();
    function loadCover(ph,appid,naCls){
        if(!ph||!ph.isConnected)return;
        const fail=()=>{if(ph.isConnected)ph.replaceWith(Object.assign(document.createElement('div'),{className:naCls,innerHTML:NO_COVER_SVG}));};
        if(COVER_CACHE.has(appid)){
            const cached=COVER_CACHE.get(appid);
            if(!cached){fail();return;}
            const img=new Image();img.alt='';
            img.onload=()=>{if(ph.isConnected)ph.replaceWith(img);};
            img.onerror=fail;
            img.src=cached;
            return;
        }
        const cdnUrls=[
            `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/capsule_231x87.jpg`,
            `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/capsule_231x87.jpg`,
            `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`
        ];
        let i=0;
        const tryApi=()=>{
            fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us`)
                .then(r=>r.json())
                .then(d=>{
                    if(!ph.isConnected)return;
                    const data=d?.[appid]?.data;
                    const url=data?.capsule_imagev5||data?.capsule_image||data?.header_image;
                    if(!url){COVER_CACHE.set(appid,null);fail();return;}
                    COVER_CACHE.set(appid,url);
                    const img=new Image();img.alt='';
                    img.onload=()=>{if(ph.isConnected)ph.replaceWith(img);};
                    img.onerror=fail;
                    img.src=url;
                })
                .catch(()=>{COVER_CACHE.set(appid,null);fail();});
        };
        const img=new Image();img.alt='';
        img.onload=()=>{COVER_CACHE.set(appid,cdnUrls[i]);if(ph.isConnected)ph.replaceWith(img);};
        img.onerror=()=>{i++;if(i<cdnUrls.length)img.src=cdnUrls[i];else tryApi();};
        img.src=cdnUrls[0];
    }

    function syncCard(key){
        if(!rs.cardView)return;
        const row=rs.rowMap.get(key);if(!row)return;
        const container=rs.refs.cards;if(!container||!container.isConnected)return;
        let card=container.querySelector(`.slc-rcard[data-key="${CSS.escape(key)}"]`);
        const cells=row.querySelectorAll('td');
        const isMasked=!row.querySelector('.rkey.unmasked');
        if(!card){
            card=document.createElement('div');
            card.className='slc-rcard';
            card.dataset.key=key;
            container.prepend(card);
        }
        card.className='slc-rcard'+(row.className?' '+row.className:'');
        const resHTML=cells[2].innerHTML;
        const keyHTML=`<span class="slc-rc-key${isMasked?'':' unmasked'}"><code>${isMasked?escHtml(maskKey(key)):escHtml(key)}</code></span>`;
        const subHTML=cells[3].innerHTML;
        const gameHTML=cells[4].innerHTML;
        const appHTML=cells[5].innerHTML;
        const bodyParts=[];
        if(subHTML&&subHTML!=='——')bodyParts.push(`<span>Sub: ${subHTML}</span>`);
        bodyParts.push(`<span>AppID: ${appHTML&&appHTML!=='——'?appHTML:'—'}</span>`);
        const appid=row.dataset.appid;
        const coverHTML=`<div class="rc-cover"><div class="${appid?'rc-ph':'rc-na'}">${appid?'':NO_COVER_SVG}</div></div>`;
        card.innerHTML=`${coverHTML}<div class="slc-rc-hd"><span class="slc-rc-res">${resHTML}</span>${keyHTML}</div>${bodyParts.length?`<div class="slc-rc-body">${bodyParts.join(' ')}</div>`:''}${gameHTML&&gameHTML!=='——'?`<div class="slc-rc-game" title="${escHtml(row.querySelector('.rgame')?.textContent?.trim()||'')}">${gameHTML}</div>`:''}`;
        if(appid){
            const ph=card.querySelector('.rc-ph');
            if(ph)loadCover(ph,appid,'rc-na');
        }
    }

    function renderAllCards(){
        const container=rs.refs.cards;
        if(!container||!container.isConnected)return;
        container.innerHTML='';
        // 按插入顺序 prepend，最终顺序与表格一致（最新行在前）
        for(const[key,row]of rs.rowMap.entries())syncCard(key);
    }

    function doRedeem(keys){
        const{inp,tbody,act}=rs.refs;
        // 跨批次过滤已在列表中的 Key，避免 rowMap 覆盖旧行/序号重复/统计重复
        const fresh=keys.filter(k=>!rs.rowMap.has(k));
        if(!fresh.length){toast(t('noRedeemRecord'),'info');return;}
        act.disabled=true;inp.disabled=true;
        inp.value='';
        tbody.querySelector('.r-empty')?.remove();
        rs.keyN+=fresh.length;
        rs.batchGen++; // 批次代数：清空历史后使在途请求的响应回调失效
        rs.curBatch={total:fresh.length,recv:0,fail:0};
        const gen=rs.batchGen;
        const base=rs.rowMap.size;
        let hasWaiting=false;
        fresh.forEach((key,i)=>{
            const row=document.createElement('tr');row.dataset.key=key;
            row.innerHTML=`<td>${base+i+1}</td><td class="rkey"><code>${escHtml(maskKey(key))}</code></td><td class="rres" data-status="pending" style="color:#facc15">${escHtml(t('redeeming'))}...</td><td class="rsub"></td><td class="rgame"></td><td class="rapp"></td>`;
            tbody.prepend(row);rs.rowMap.set(key,row);
            if(rs.cardView)syncCard(key);
            // 并发上限按真实在途请求数控制（含清空历史后仍在途的旧批次请求）
            if(i<CFG.REDEEM_MAX&&rs.activeRequests<CFG.REDEEM_MAX)redeemOne(key,gen);
            else{const cell=row.querySelector('[data-status]');cell.textContent=`${t('waiting')} (${CFG.REDEEM_WAIT}s)...`;cell.dataset.waiting='true';hasWaiting=true;}
        });
        if(hasWaiting)startBatch();
    }

    function redeemOne(key, gen = rs.batchGen){
        // 批次已失效（清空历史）时丢弃在途响应，避免污染重置后的统计
        const stale=()=>gen!==rs.batchGen;
        const fail=(detail,rk='networkError')=>{if(!stale())updateRow(key,'fail',detail,rk,0,'');};
        const sessionID = getSessionID();
        if (!sessionID) { fail('No session ID', 'othersError'); return; }
        rs.activeRequests++;
        // 真实请求归零后恢复按钮状态（清空历史时若有在途请求按钮保持禁用）
        const reqDone=()=>{
            rs.activeRequests=Math.max(0,rs.activeRequests-1);
            if(rs.activeRequests===0&&!rs.curBatch){
                if(rs.refs.act)rs.refs.act.disabled=false;
                if(rs.refs.inp)rs.refs.inp.disabled=false;
            }
        };
        GM_xmlhttpRequest({
            url:'https://store.steampowered.com/account/ajaxregisterkey/',
            headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8',Origin:'https://store.steampowered.com',Referer:'https://store.steampowered.com/account/registerkey'},
            data:`product_key=${encodeURIComponent(key)}&sessionid=${encodeURIComponent(sessionID)}`,method:'POST',responseType:'json',timeout:15000,
            onload(resp){
                reqDone();
                if(stale())return;
                if(resp.status!==200||!resp.response){fail(t('networkError'));return;}
                const d=resp.response,it=d.purchase_receipt_info?.line_items?.[0];
                if(d.success===1)updateRow(key,'success',t('successDetail'),'',Number(it?.packageid)||0,it?.line_item_description||'');
                else{const rk=FAIL_MAP[d.purchase_result_details]||'othersError';updateRow(key,'fail',t(rk),rk,Number(it?.packageid)||0,it?.line_item_description||'');}
            },ontimeout:()=>{reqDone();fail(t('networkError'));},
            onerror:()=>{reqDone();fail(t('networkError'));}
        });
    }

    function resetCovers(){
        rs.coverShown.clear();
        rs.subApps.clear();
        const g=rs.refs.covers;
        if(g)g.innerHTML=`<div class="s-empty"><div class="s-ico">${REDEEM_SVG.key}</div><div class="s-t">${t('coverEmpty')}</div></div>`;
    }

    const CC_CHAIN = ['us','cn','ru','de','jp'];
    function addCoverCard(subId,subName){
        if(!subId)return;
        const sid=String(subId);
        const fillAppIdCells=apps=>{
            const rows=rs.refs.tbody?.querySelectorAll(`tr[data-subid="${CSS.escape(sid)}"]`)||[];
            for(const row of rows){
                const cell=row.querySelector('.rapp');
                if(!cell||!cell.isConnected)continue;
                cell.innerHTML=apps.map(app=>`<a href="https://store.steampowered.com/app/${encodeURIComponent(app.id)}/" target="_blank"><code>${escHtml(String(app.id))}</code></a>`).join(' ');
                row.dataset.appid=String(apps.reduce((min,app)=>app.id<min?app.id:min,apps[0].id));
                if(rs.cardView)syncCard(row.dataset.key);
            }
        };
        // 同一 Sub 的后续行：已有缓存则直接补填 AppID/封面数据，不重复请求
        if(rs.subApps.has(sid)){
            const apps=rs.subApps.get(sid);
            if(apps&&apps.length)fillAppIdCells(apps);
            return;
        }
        if(rs.coverShown.has(sid))return; // 首个请求仍在途，完成后会统一填充所有同 subid 行
        rs.coverShown.add(sid);
        const grid=rs.refs.covers;
        if(!grid||!grid.isConnected)return;
        grid.querySelector('.s-empty')?.remove();
        const a=document.createElement('a');
        a.className='cv';a.target='_blank';a.title=subName||'';
        a.href=`https://store.steampowered.com/sub/${encodeURIComponent(sid)}/`;
        a.innerHTML=`<div class="cv-ph"></div><span class="cv-n">${escHtml(subName||'')}</span>`;
        grid.appendChild(a);
        const fillCard=(card,appid,name)=>{
            const ph=card.querySelector('.cv-ph');
            if(!ph)return;
            loadCover(ph,appid,'cv-na');
        };
        const fail=()=>{if(a.isConnected)a.querySelector('.cv-ph')?.replaceWith(Object.assign(document.createElement('div'),{className:'cv-na',innerHTML:NO_COVER_SVG}));};
        const tryCc=(idx)=>{
            if(idx>=CC_CHAIN.length){fail();return;}
            fetch(`https://store.steampowered.com/api/packagedetails?packageids=${encodeURIComponent(sid)}&cc=${CC_CHAIN[idx]}`,{credentials:'include'})
                .then(r=>r.json())
                .then(d=>{
                    if(!a.isConnected)return;
                    const apps=d?.[sid]?.data?.apps;
                    if(!apps?.length){tryCc(idx+1);return;}
                    rs.subApps.set(sid,apps);
                    fillAppIdCells(apps);
                    if(apps.length===1){fillCard(a,apps[0].id,subName);return;}
                    a.remove();
                    for(const app of apps){
                        const c=document.createElement('a');
                        c.className='cv';c.target='_blank';c.title=app.name||'';
                        c.href=`https://store.steampowered.com/app/${encodeURIComponent(app.id)}/`;
                        c.innerHTML=`<div class="cv-ph"></div><span class="cv-n">${escHtml(app.name||'')}</span>`;
                        grid.appendChild(c);
                        fillCard(c,app.id,app.name);
                    }
                }).catch(()=>tryCc(idx+1));
        };
        tryCc(0);
    }

    function updateRow(key,status,detail,rk,subId,subName){
        const ok=status==='success',isFail=status==='fail';
        // 口径一致：failSet 表示当前失败 Key 集合（先败后成会移除）；recvN 按唯一 Key 计数
        const isNewRecv=!rs.recvSet.has(key);
        if(isNewRecv){rs.recvSet.add(key);rs.recvN++;}
        if(ok)rs.failSet.delete(key);else rs.failSet.add(key);
        const row=rs.rowMap.get(key);
        if(rs.curBatch){
            if(isNewRecv)rs.curBatch.recv++;
            const wasFailed=row&&row.dataset.failed==='1';
            if(isFail&&!wasFailed){rs.curBatch.fail++;if(row)row.dataset.failed='1';}
            else if(ok&&wasFailed){rs.curBatch.fail=Math.max(0,rs.curBatch.fail-1);if(row)delete row.dataset.failed;}
        }
        if(!row)return;
        row.className=ok?'rs':(isFail?'rf':'');
        if(subId)row.dataset.subid=String(subId);
        const cells=row.querySelectorAll('td');
        cells[2].innerHTML=ok?SVG_OK+t('success'):(isFail?SVG_FAIL+escHtml(detail):escHtml(detail));
        cells[2].removeAttribute('data-status');cells[2].removeAttribute('style');
        cells[3].innerHTML=subId?`<a href="https://steamdb.info/sub/${encodeURIComponent(subId)}/" target="_blank"><code>${escHtml(String(subId))}</code></a>`:'\u2014\u2014';
        cells[4].innerHTML=(subId&&subName)?`<a class="rgame-link" href="https://store.steampowered.com/sub/${encodeURIComponent(subId)}/" target="_blank">${escHtml(subName)}</a>`:escHtml(subName||'\u2014\u2014');
        cells[5].textContent='\u2014\u2014';
        if(subId&&subName)addCoverCard(subId,subName);
        syncCard(key);
        redeemDone();
    }

    function startBatch(){
        clearInterval(rs.batchT);
        rs.batchT=setInterval(()=>{
            const waiting=rs.modal.querySelectorAll('#slc-rtb tr [data-waiting="true"]');
            if(!waiting.length){
                // 检查是否还有活跃请求
                if (rs.activeRequests === 0) {
                    clearInterval(rs.batchT);
                    rs.batchT = null;
                }
                return;
            }
            for(const cell of waiting){
                if(rs.activeRequests>=CFG.REDEEM_MAX)return;
                const row=cell.closest('tr');
                if(!row||rs.rowMap.get(row.dataset.key)!==row)continue; // 已被清空/覆盖的旧行不再发起请求
                cell.textContent=`${t('redeeming')}...`;
                cell.removeAttribute('data-waiting');
                redeemOne(row.dataset.key, rs.batchGen);
            }
        },CFG.REDEEM_WAIT*1000);
    }

    // ==================== 日历热力图 ====================
    const CAL_MONTHS = { zh:['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'], en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] };
    const CAL_WEEKS = { zh:['日','一','二','三','四','五','六'], en:['Su','Mo','Tu','We','Th','Fr','Sa'] };

    function showCalendarHeatmap(){
        const rows=dataRows().filter(r=>{
            const cat=r.dataset.category;
            if(!cat||cat==='other')return false;
            if(state.noFree&&cat==='free')return false;
            return +r.dataset.dateTimestamp>0;
        });
        if(!rows.length){toast(t('calendarNoData'),'error');return;}

        const dateMap=new Map();
        for(const r of rows){
            const ts=+r.dataset.dateTimestamp;
            const d=new Date(ts);
            const key=fmtD(d);
            dateMap.set(key,(dateMap.get(key)||0)+1);
        }

        const dates=[...dateMap.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
        const years=[...new Set(dates.map(([d])=>d.slice(0,4)))].sort((a,b)=>b.localeCompare(a));
        const maxCount=Math.max(...dateMap.values());

        const getColor=v=>{
            if(v===0)return'#2a475e';
            const p=v/maxCount;
            if(p<0.25)return'#0e4429';
            if(p<0.5)return'#006d32';
            if(p<0.75)return'#26a641';
            return'#39d353';
        };

        const isZh = locale.startsWith('zh');
        const monthLabels = isZh ? CAL_MONTHS.zh : CAL_MONTHS.en;
        const weekDayLabels = isZh ? CAL_WEEKS.zh : CAL_WEEKS.en;

        const buildYear=y=>{
            const startDate=new Date(y,0,1);
            const endDate=new Date(y,11,31);
            const startDay=startDate.getDay();
            const totalDays=Math.round((endDate-startDate)/CFG.DAY_MS)+1;

            let html=`<div class="slc-cal-year"><div class="slc-cal-year-label">${y}</div><div class="slc-cal-grid">`;
            html+=`<div class="slc-cal-months">${monthLabels.map(m=>`<span>${m}</span>`).join('')}</div>`;
            html+=`<div class="slc-cal-days">`;
            html+=`<div class="slc-cal-weekdays">${weekDayLabels.map(d=>`<span>${d}</span>`).join('')}</div>`;
            html+=`<div class="slc-cal-cells">`;
            for(let i=0;i<startDay;i++)html+=`<div class="slc-cal-cell slc-cal-empty"></div>`;
            for(let i=0;i<totalDays;i++){
                const cd=new Date(startDate);cd.setDate(cd.getDate()+i);
                const key=fmtD(cd);
                const count=dateMap.get(key)||0;
                html+=`<div class="slc-cal-cell" style="background:${getColor(count)}" title="${key}: ${count}${t('countUnit')}"></div>`;
            }
            html+=`</div></div></div></div>`;
            return html;
        };

        if (!ui.calRefs) ui.calRefs = createChartModal('cal', t('calendarTitle'), '#10b981');
        const { modal, bodyEl } = ui.calRefs;

        // hash 缓存：数据未变时跳过重建（首尾时间戳+总数+时间戳合计，中部变化也能命中）
        let tsSum = 0; for (const r of rows) tsSum += +r.dataset.dateTimestamp || 0;
        const hash = `${rows.length}_${rows[0]?.dataset.dateTimestamp || ''}_${rows[rows.length-1]?.dataset.dateTimestamp || ''}_${tsSum}`;
        if (hash === modal.dataset.hash) { modal.classList.add('visible'); return; }
        modal.dataset.hash = hash;

        bodyEl.innerHTML = `<div class="slc-cal-container">${years.map(buildYear).join('')}</div>`;
        // 图例放在 bodyEl 外面，不跟随滚动
        const legendCls = 'slc-cal-legend';
        let legend = bodyEl.nextElementSibling;
        if (!legend || !legend.classList.contains(legendCls)) {
            bodyEl.insertAdjacentHTML('afterend', `<div class="${legendCls}"><span class="slc-cal-legend-label">${t('calendarLess')}</span><div class="slc-cal-legend-cells"><div style="background:#2a475e"></div><div style="background:#0e4429"></div><div style="background:#006d32"></div><div style="background:#26a641"></div><div style="background:#39d353"></div></div><span class="slc-cal-legend-label">${t('calendarMore')}</span></div>`);
        }
        modal.classList.add('visible');
    }

    // ==================== 导出 ====================
    const _RE_REMOVE = /\s*(移除|Remove|删除|Delete|卸载|Uninstall)\s*/gi;
    const _CAT_LABEL_MAP = new Map(CATS.map(c => [c.id, c.label]));
    function getExportData(){
        const re=_RE_REMOVE;
        return dataRows().filter(r=>r.dataset.category&&r.dataset.category!=='other'&&!(state.noFree&&r.dataset.category==='free')).map(r=>({
            date:r.querySelector('td.license_date_col')?.textContent.trim()||'',
            name:(r.dataset.gameName||'').replace(re,'').trim(),
            category:_CAT_LABEL_MAP.get(r.dataset.category)||r.dataset.category,
            details:r.querySelector('td.license_acquisition_col')?.textContent.trim()||''
        }));
    }

    function dlBlob(blob,name){
        const url=URL.createObjectURL(blob),a=h('a',{href:url,download:name,style:{display:'none'}});
        document.body.appendChild(a);a.click();
        setTimeout(()=>{a.remove();URL.revokeObjectURL(url);},CFG.BLOB_CLEANUP);
    }

    function exportData(fmt){
        try{
            const data=getExportData();
            if(!data.length){toast(t('exportNoData'),'error');return;}
            const now=new Date(),ts=fmtD(now)+'_'+[now.getHours(),now.getMinutes(),now.getSeconds()].map(v=>String(v).padStart(2,'0')).join('');
            if(fmt==='csv'){
                const hdr=[t('csvDate'),t('csvName'),t('csvCategory'),t('csvDetails')];
                // CSV 公式注入防护：以 = + - @ 制表符/回车开头的字段前置单引号
                const esc=s=>{let v=String(s??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`;};
                const csv=[hdr.join(','),...data.map(r=>[r.date,r.name,r.category,r.details].map(esc).join(','))].join('\n');
                dlBlob(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'}),`steam-licenses-${ts}.csv`);
            }else{
                dlBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8;'}),`steam-licenses-${ts}.json`);
            }
            toast(t('exportSuccess'),'success');
        }catch(err){console.error(`Export ${fmt} failed:`,err);toast(t('exportFailed')+': '+err.message,'error');}
    }

    // ==================== Main UI ====================
    function addFilterBtns(){
        const table=document.querySelector(SEL.tbl);
        if(!table||document.querySelector(SEL.fc))return;
        const ctn=h('div',{id:'steam-license-filter'});

        // ===== 统计卡片区 =====
        const statsRow=h('div',{class:'stats-row'});
        const allCats=[{id:'all',color:ALL_TYPE.color,label:ALL_TYPE.label,icon:ALL_TYPE.icon},...CATS.map(c=>({id:c.id,color:c.color,label:c.label,icon:c.icon}))];
        const statCards=new Map();
        const statBars=new Map();
        for(const c of allCats){
            const card=h('div',{class:'stat-card'+(c.id==='all'?' active':''),'data-filter':c.id,style:{'--card-color':c.color}});
            const num=h('div',{class:'stat-number',text:'0'});
            const lbl=h('div',{class:'stat-label',html:c.icon+' '+c.label});
            const bar=h('div',{class:'stat-bar'});
            const barFill=h('div',{class:'stat-bar-fill',style:{width:'0%',background:c.color}});
            bar.appendChild(barFill);
            card.append(lbl,num,bar);
            statsRow.appendChild(card);
            statCards.set(c.id,num);
            statBars.set(c.id,barFill);
            if(c.id==='all') ui.statTotal=num;
            else ui.statCounts.set(c.id,num);

            // 免费卡片右侧：排除免费开关 + 功能按钮
            if(c.id==='free'){
                // 排除免费开关（独立容器）
                const nfWrap=h('div',{class:'stat-tools',style:{gap:'6px',padding:'0 12px'}});
                const nfLabel=h('label',{id:'slc-no-free',html:`<input type="checkbox" id="slc-nf"${state.noFree?' checked':''}><span class="tg-track"></span>${t('withoutFree')}`});
                nfWrap.appendChild(nfLabel);
                statsRow.appendChild(nfWrap);
                // 功能按钮 - 单排布局：许可分析（合并窗口）、激活、导出、清除缓存
                const tools=h('div',{class:'stat-tools',style:{gap:'4px'}});
                const svg16 = s => s.replace('<svg ', '<svg width="16" height="16" ');
                // 许可分析按钮（统一标签窗口：分布/年份/频率/曲线/热力图/绝版/相同）
                const analysisBtn=h('button',{class:'tool-btn',id:'slc-analysis-btn',title:`${t('analysisBtn')} (D/Y/M/F/T/C/S/G)`,html:svg16(ICONS.donut)+`<span style="margin-left:6px">${t('analysisBtn')}</span>`});
                tools.appendChild(analysisBtn);
                // 激活按钮
                const redeemBtn=h('button',{class:'tool-btn',id:'slc-redeem-btn',title:`${t('redeemBtn')} (R)`,html:svg16(ICONS.key)});
                tools.appendChild(redeemBtn);
                // 导出下拉
                const expDd=h('div',{class:'slc-edd',id:'slc-edd'});
                const expBtn=h('button',{class:'tool-btn',id:'slc-ebtn',title:'Export',html:svg16(ICONS.export)});
                const expMenu=h('div',{class:'em'});
                expMenu.appendChild(h('button',{id:'slc-ecsv',text:t('exportCSV')}));
                expMenu.appendChild(h('button',{id:'slc-ejson',text:t('exportJSON')}));
                expMenu.appendChild(h('button',{id:'slc-ebackup',text:t('backupExport')}));
                expMenu.appendChild(h('button',{id:'slc-ibackup',text:t('backupImport')}));
                expDd.append(expBtn,expMenu);
                tools.appendChild(expDd);
                // 清除缓存按钮
                const cacheClrBtn=h('button',{class:'tool-btn',id:'slc-cache-clr',title:t('clearCache'),html:svg16('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>')});
                cacheClrBtn.addEventListener('click',async()=>{
                    if(!await showConfirm(t('clearCacheConfirm')))return;
                    try{
                        localStorage.removeItem(CACHE_KEY);
                        localStorage.removeItem(CACHE_TS_KEY);
                        localStorage.removeItem(CACHE_TOTAL_KEY);
                        localStorage.removeItem(CACHE_VER_KEY);
                        localStorage.removeItem(DELISTED_CACHE_KEY);
                        localStorage.removeItem(DELISTED_CACHE_TS_KEY);
                        localStorage.removeItem(OWNED_IDS_KEY);
                        localStorage.removeItem(OWNED_IDS_TS_KEY);
                        await metaSet(CACHE_META_KEY, null); // v2.6.1：指纹缓存在 IndexedDB meta store，必须一并清除
                        await clearRowDB();
                        await clearCoverDB(); // 绝版封面缓存（含负缓存）一并清空
                        _dlstCvGood.clear(); _dlstCvFail.clear(); _dlstCvTemp.clear(); _dlstCvPending.clear(); _dlstCvRestored = null;
                    }catch(e){console.warn('[SLC] clear cache failed:',e);}
                    location.reload();
                });
                tools.appendChild(cacheClrBtn);
                // 缓存信息按钮：查看缓存底层信息
                const infoBtn=h('button',{class:'tool-btn',id:'slc-info-btn',title:t('cacheInfo'),html:svg16('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>')});
                tools.appendChild(infoBtn);

                statsRow.appendChild(tools);
            }
        }
        ui.statBars=statBars;
        ui.statCards=statCards;
        ctn.appendChild(statsRow);

        // 绑定排除免费和功能按钮事件
        const nfCb=ctn.querySelector('#slc-nf');
        if(nfCb)nfCb.addEventListener('change',e=>{
            state.noFree=e.target.checked;state.page=1;e.target.blur();
            // 切换免费卡片禁用状态
            const freeCard=statCards.get('free')?.closest('.stat-card');
            if(freeCard){
                freeCard.classList.toggle('disabled',state.noFree);
                if(state.noFree&&state.filter==='free'){state.filter='all';applyFilter('all');}
            }
            applyPage();
        });
        const expDdEl=ctn.querySelector('#slc-edd');
        const toolActs={'slc-analysis-btn':openAnalysis,'slc-redeem-btn':showRedeem,'slc-ecsv':()=>{expDdEl.classList.remove('open');exportData('csv');},'slc-ejson':()=>{expDdEl.classList.remove('open');exportData('json');},'slc-ebackup':()=>{expDdEl.classList.remove('open');exportBackup();},'slc-ibackup':()=>{expDdEl.classList.remove('open');importBackup();},'slc-info-btn':()=>showCacheInfo()};
        for(const[id,fn]of Object.entries(toolActs)){const el=ctn.querySelector(`#${id}`);if(el)el.addEventListener('click',e=>stopEv(e,fn));}
        const ebtnEl=ctn.querySelector('#slc-ebtn');
        if(ebtnEl)ebtnEl.addEventListener('click',e=>stopEv(e,()=>expDdEl.classList.toggle('open')));
        const closeExpDd=()=>expDdEl?.classList.remove('open');
        document.addEventListener('click',closeExpDd);
        disposers.push(()=>document.removeEventListener('click',closeExpDd));

        // ===== 工具栏 =====
        const toolbar=h('div',{class:'toolbar'});

        // 搜索框
        ui.searchInput=h('input',{type:'text',class:'search-box',placeholder:t('searchPlaceholder')});
        ui.searchInput.addEventListener('input',e=>{state.search=e.target.value.trim().toLowerCase();clearTimeout(state.timers.search);state.timers.search=setTimeout(()=>{state.page=1;applyPage();},dataRows().length>1000?300:CFG.DEBOUNCE);});
        ui.searchInput.addEventListener('keydown',e=>{if(e.key==='Escape'){ui.searchInput.value='';state.search='';applyPage();}});
        ui.searchInput.addEventListener('click',e=>e.stopPropagation());
        toolbar.appendChild(ui.searchInput);

        // 日期与排序控件
        const advGroup=h('div',{class:'adv-group'});
        const dfInput=h('input',{type:'date',class:'adv-date',id:'slc-df',value:state.dateFrom,title:t('dateFrom')});
        const dtInput=h('input',{type:'date',class:'adv-date',id:'slc-dt',value:state.dateTo,title:t('dateTo')});
        const sortSelect=h('select',{class:'adv-sort',id:'slc-sort',title:t('sortBy'),html:`<option value="date-desc" ${state.sortBy==='date-desc'?'selected':''}>${t('dateLabel')} ↓</option><option value="date-asc" ${state.sortBy==='date-asc'?'selected':''}>${t('dateLabel')} ↑</option><option value="name-asc" ${state.sortBy==='name-asc'?'selected':''}>${t('nameAsc')}</option><option value="name-desc" ${state.sortBy==='name-desc'?'selected':''}>${t('nameDesc')}</option>`});
        const clrBtn=h('button',{class:'adv-clr',id:'slc-clr',title:t('clearFilter'),html:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>'});
        advGroup.append(h('span',{class:'adv-lbl',text:t('dateFrom')}),dfInput,h('span',{class:'adv-lbl',text:t('dateTo')}),dtInput,sortSelect,clrBtn);
        toolbar.appendChild(advGroup);

        const onDC=k=>e=>{state[k]=e.target.value;state.page=1;applyPage();};
        dfInput.addEventListener('change',onDC('dateFrom'));
        dtInput.addEventListener('change',onDC('dateTo'));
        sortSelect.addEventListener('change',e=>{state.sortBy=e.target.value;applyPage();});
        clrBtn.addEventListener('click',()=>{
            Object.assign(state,{dateFrom:'',dateTo:'',sortBy:'date-desc',search:'',noFree:false});
            dfInput.value='';dtInput.value='';sortSelect.value='date-desc';
            const nfCb=document.querySelector('#slc-nf');if(nfCb)nfCb.checked=false;
            const freeCard=statCards.get('free')?.closest('.stat-card');if(freeCard)freeCard.classList.remove('disabled');
            if(ui.searchInput)ui.searchInput.value='';
            applyFilter('all'); // 一并重置分类卡片筛选与高亮（内部含 applyPage）
            toast(t('filterCleared'),'info');
        });

        // 分页控件
        const pg=h('div',{class:'pager'});
        const{prev,info,next,show}=createPager();
        pg.append(prev,info,next,show);
        toolbar.appendChild(pg);

        ctn.appendChild(toolbar);

        // 事件委托
        ctn.addEventListener('click',e=>{
            // 统计卡片点击筛选
            const sc=e.target.closest('.stat-card[data-filter]');
            if(sc){
                if(sc.classList.contains('disabled')){toast(t('freeDisabled'),'warning');return;}
                const fid=sc.dataset.filter;
                ui.btns.forEach(b=>b.classList.remove('active'));
                const fb=ui.btns.get(fid);
                if(fb)fb.classList.add('active');
                statCards.forEach((_,id)=>{const card=statCards.get(id)?.closest('.stat-card');if(card)card.classList.toggle('active',id===fid);});
                applyFilter(fid);return;
            }
            const ab=e.target.closest('button[data-action]');
            if(!ab||ab.disabled)return;
            const act=ab.dataset.action;
            if(act==='prev'){state.page=Math.max(1,state.page-1);applyPage();}
            else if(act==='next'){state.page=Math.min(state.totalPages,state.page+1);applyPage();}
            else if(act==='showAll'){state.showAll=!state.showAll;if(state.showAll)state.page=1;applyPage();}
        });

        table.parentNode.insertBefore(ctn,table);

        // 隐藏原h2中的搜索框（如有）
        const hdr=document.querySelector(SEL.hdr);
        if(hdr){
            const oldSearch=hdr.querySelector('.search-box');
            if(oldSearch)oldSearch.style.display='none';
        }

        // 监听尺寸变化以调整吸顶偏移
        const updH=()=>document.documentElement.style.setProperty('--filter-h',ctn.offsetHeight+'px');
        updH();ui.resizeObs=new ResizeObserver(updH);ui.resizeObs.observe(ctn);

        disposers.push(()=>{ctn.remove();document.documentElement.style.removeProperty('--filter-h');if(ui.searchInput?.parentNode)ui.searchInput.remove();ui.resizeObs?.disconnect();ui.resizeObs=null;});
        invalidateDataRows();
        requestAnimationFrame(() => {
            state.isProcessing = true;
            try { markRows(); recalc(); lockWidths(); applyPage(); } finally { state.isProcessing = false; }
            startObs();
        });
    }

    // ==================== 本地缓存存储 ====================
    const CACHE_KEY = 'slc_license_cache';       // [legacy v2.6.1-] 存储指纹数组 JSON
    const CACHE_TS_KEY = 'slc_license_cache_ts';  // [legacy] 存储时间戳
    const CACHE_TOTAL_KEY = 'slc_license_total';   // [legacy] 缓存时的总记录数
    const CACHE_VER_KEY = 'slc_license_cache_ver'; // [legacy] 缓存版本号
    const CACHE_META_KEY = 'license_cache'; // v2.6.1：指纹缓存在 IndexedDB meta store 中的键，记录 {fps, total, ts, ver}
    const CACHE_VERSION = 4; // 缓存数据结构版本，升级时递增以自动失效旧缓存（v4：指纹带同指纹出现序号，同日同名同类型的重复许可可各自独立缓存，需重建缓存）

    // 指纹缓存（存 IndexedDB meta store；更早版本存 localStorage——
    // 大账号指纹 JSON 约 2MB+，Steam store 域 localStorage 被 Steam 自身数据占掉大半，
    // setItem 直接 QuotaExceeded，导致"每次刷新都全量加载"。旧键在首次读取时自动迁移并清理）
    async function loadLicenseCache() {
        try {
            let rec = await metaGet(CACHE_META_KEY);
            if (!rec) {
                // 一次性迁移旧 localStorage 缓存
                const fingerprints = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
                const ts = parseInt(localStorage.getItem(CACHE_TS_KEY) || '0');
                const ver = parseInt(localStorage.getItem(CACHE_VER_KEY) || '0');
                if (Array.isArray(fingerprints) && fingerprints.length && ts &&
                    Date.now() - ts <= CFG.CACHE_TTL && ver === CACHE_VERSION) {
                    rec = { fps: fingerprints, total: parseInt(localStorage.getItem(CACHE_TOTAL_KEY) || '0'), ts, ver: CACHE_VERSION };
                    await metaSet(CACHE_META_KEY, rec);
                    console.log(`[SLC] migrated ${fingerprints.length} fingerprints from localStorage to IndexedDB meta`);
                }
                // 无论迁移与否都清掉旧键：旧版本下它们根本写不进去，留着只占配额（可能为空）
                [CACHE_KEY, CACHE_TS_KEY, CACHE_TOTAL_KEY, CACHE_VER_KEY].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
            }
            if (!rec || Date.now() - rec.ts > CFG.CACHE_TTL || !Array.isArray(rec.fps) || rec.ver !== CACHE_VERSION) {
                return { fps: new Set(), fpsOrder: [], total: 0, ts: 0, complete: false };
            }
            // fpsOrder：保序指纹数组（新在前、旧在后），恢复路径按它重建 DOM 行序；fps Set 供增量查重
            // complete：抓取是否完整结束；旧数据无该字段时按完整处理（兼容旧缓存）
            return { fps: new Set(rec.fps), fpsOrder: rec.fps, total: rec.total || 0, ts: rec.ts, complete: rec.complete !== false };
        } catch (e) { return { fps: new Set(), fpsOrder: [], total: 0, ts: 0, complete: false }; }
    }

    async function saveLicenseCache(fpList, totalCount, complete = true) {
        try {
            await metaSet(CACHE_META_KEY, { fps: fpList, total: totalCount, ts: Date.now(), ver: CACHE_VERSION, complete: !!complete });
            console.log(`[SLC] saved ${fpList.length} fingerprints to IndexedDB meta (complete=${!!complete})`);
        } catch (e) { console.warn('[SLC] save cache failed:', e); }
    }

    // SAA 桥已于 2.6.3 移除（性能考量）：清理旧版本写入 localStorage 的镜像键，避免 AI Agent 读到过期数据
    try { localStorage.removeItem('__saa_bridge_slc__'); } catch (e) { /* ignore */ }

    function extractRowFingerprint(row) {
        // 从行中提取基础指纹：日期+名称+类型
        // 必须跳过SteamDB扩展列：该列由外部扩展异步注入、时有时无，
        // 若按固定下标取cells[2]会因该列存在与否产生两种指纹，增量对比将全部判新
        const cells = Array.from(row.querySelectorAll('td')).filter(td => !td.classList.contains('steamdb_license_id_col'));
        if (cells.length < 3) return null;
        const date = cells[0]?.textContent?.trim() || '';
        const product = cells[1]?.textContent?.trim() || '';
        const type = cells[2]?.textContent?.trim() || '';
        return `${date}||${product}||${type}`;
    }

    // 带出现序号的指纹：同日同名同类型的真实重复许可（Steam 各显示一行）也能各自独立缓存。
    // 纯基础指纹会把第 2 份重复许可误判为"缓存命中"而丢行；序号在同一轮抓取内按行序分配，
    // 且 Steam 行序稳定、新增许可只带新日期（新日期=新基础指纹），故旧行的序号可跨会话稳定复现。
    // 已知边界：若当天已抓取并存缓存的同款许可（同日同名同类型、深度超过首屏）之后当天又追加同款，
    // 新增行会使旧行序号漂移，被漂移的缓存行会被判新而重复插入；跨天后新日期即新基础指纹不再漂移，
    // 残留的重复行可通过"清除缓存并刷新"或缓存失效兜底重建消除
    function rowFingerprint(row, occMap) {
        const base = extractRowFingerprint(row);
        if (!base) return null;
        const n = occMap.get(base) || 0;
        occMap.set(base, n + 1);
        return `${base}#${n}`;
    }

    // ==================== IndexedDB 缓存（rows 存 HTML 行；covers 存绝版封面真实链接；meta 存指纹缓存） ====================
    const DB_NAME = 'slc_cache_v1';
    const DB_STORE = 'rows';
    const DB_COVER_STORE = 'covers';
    const DB_META_STORE = 'meta'; // v2.6.1：指纹等元数据从 localStorage 迁入——27k+ 指纹 JSON 直接撑爆 localStorage 配额
    let _db = null;
    let _dbPromise = null;

    function openRowDB() {
        if (_db) return Promise.resolve(_db);
        if (_dbPromise) return _dbPromise; // open Promise 单例去重
        _dbPromise = new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, 3);
            req.onerror = () => { _dbPromise = null; reject(req.error); };
            req.onblocked = () => { _dbPromise = null; reject(new Error('IndexedDB blocked')); };
            req.onsuccess = () => {
                const db = req.result;
                _db = db;
                // 其他标签页升级数据库时主动让路：关闭连接并置空，下次重新打开
                db.onversionchange = () => { try { db.close(); } catch (e) { /* ignore */ } if (_db === db) { _db = null; _dbPromise = null; } };
                db.onclose = () => { if (_db === db) { _db = null; _dbPromise = null; } };
                resolve(db);
            };
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(DB_STORE)) {
                    db.createObjectStore(DB_STORE, { keyPath: 'fp' });
                }
                if (!db.objectStoreNames.contains(DB_COVER_STORE)) {
                    db.createObjectStore(DB_COVER_STORE);
                }
                if (!db.objectStoreNames.contains(DB_META_STORE)) {
                    db.createObjectStore(DB_META_STORE);
                }
            };
        });
        return _dbPromise;
    }

    // meta store 通用读写。val 传 null/undefined 时删除该键
    async function metaSet(key, val) {
        const db = await openRowDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(DB_META_STORE, 'readwrite');
            const st = tx.objectStore(DB_META_STORE);
            if (val === null || val === undefined) st.delete(key); else st.put(val, key);
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
        });
    }
    async function metaGet(key) {
        const db = await openRowDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(DB_META_STORE, 'readonly');
            const req = tx.objectStore(DB_META_STORE).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
            tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
        });
    }

    async function saveRowsToDB(rows) {
        try {
            const db = await openRowDB();
            const tx = db.transaction(DB_STORE, 'readwrite');
            const store = tx.objectStore(DB_STORE);
            for (const row of rows) {
                if (row.fp) store.put({ fp: row.fp, html: row.html });
            }
            await new Promise((resolve, reject) => {
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
            console.log(`[SLC] saved ${rows.length} rows to IndexedDB`);
        } catch (e) {
            console.warn('[SLC] IndexedDB save failed:', e);
        }
    }

    async function clearRowDB() {
        try {
            const db = await openRowDB();
            const tx = db.transaction(DB_STORE, 'readwrite');
            const store = tx.objectStore(DB_STORE);
            store.clear();
            await new Promise((resolve, reject) => {
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
        } catch (e) {
            console.warn('[SLC] IndexedDB clear failed:', e);
        }
    }

    async function clearCoverDB() {
        try {
            const db = await openRowDB();
            const tx = db.transaction(DB_COVER_STORE, 'readwrite');
            tx.objectStore(DB_COVER_STORE).clear();
            await new Promise((resolve, reject) => {
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
        } catch (e) {
            console.warn('[SLC] IndexedDB cover clear failed:', e);
        }
    }

    // 修剪 IndexedDB：删除不在当前指纹列表中的行（缓存版本升级/失效后遗留的孤儿数据）
    async function pruneRowsDB(validFps) {
        try {
            const db = await openRowDB();
            const tx = db.transaction(DB_STORE, 'readwrite');
            const store = tx.objectStore(DB_STORE);
            const req = store.openCursor();
            req.onsuccess = () => {
                const cursor = req.result;
                if (!cursor) return;
                if (!validFps.has(cursor.key)) cursor.delete();
                cursor.continue();
            };
            await new Promise(resolve => {
                tx.oncomplete = resolve;
                tx.onerror = () => resolve();
                tx.onabort = () => resolve();
            });
            console.log(`[SLC] pruned IndexedDB rows not in current cache (${validFps.size} kept)`);
        } catch (e) {
            console.warn('[SLC] IndexedDB prune failed:', e);
        }
    }

    // ==================== 缓存备份导出/导入（跨设备迁移 IndexedDB 全量缓存） ====================
    // 导出：rows（行 HTML）+ covers（绝版封面链接）+ meta（指纹缓存）打包为单文件；
    // 优先 gzip 压缩（CompressionStream，27k 行 HTML 压缩率 ~85%），不支持时落回纯 JSON。
    // 导入：校验 app/schema/cacheVer → 清空三 store → 整库还原 → 刷新页面生效。
    const BACKUP_SCHEMA = 1;
    const OFFICIAL_SITE_URL = 'https://steamkit.cn/';

    async function collectBackupPayload() {
        const db = await openRowDB();
        const readKV = store => new Promise((resolve, reject) => {
            const out = [];
            const tx = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).openCursor();
            req.onsuccess = () => {
                const c = req.result;
                if (!c) return resolve(out);
                out.push([c.key, c.value]);
                c.continue();
            };
            req.onerror = () => reject(req.error);
            tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
        });
        const rowsKV = await readKV(DB_STORE); // [[fp, {fp, html}]]
        let coversKV = [];
        try { coversKV = await readKV(DB_COVER_STORE); } catch (e) { /* covers 缺失不阻塞备份 */ }
        const metaRec = await metaGet(CACHE_META_KEY).catch(() => null);
        return {
            app: 'steam-license-classifier',
            schema: BACKUP_SCHEMA,
            cacheVer: CACHE_VERSION, // 导入端校验：指纹结构版本不兼容时拒绝导入
            exportedAt: new Date().toISOString(),
            rows: rowsKV.map(([fp, r]) => [fp, r && r.html || '']),
            covers: coversKV,
            meta: { [CACHE_META_KEY]: metaRec },
        };
    }

    async function exportBackup() {
        const preparing = toast(t('backupPreparing'), 'info', 0); // 长驻提示，完成/失败时手动关闭
        try {
            const payload = await collectBackupPayload();
            const json = JSON.stringify(payload);
            const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            let blob, ext;
            if (typeof CompressionStream === 'function') {
                const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
                blob = await new Response(stream).blob();
                ext = 'json.gz';
            } else {
                blob = new Blob([json], { type: 'application/json' });
                ext = 'json';
            }
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `slc-backup-${date}-${payload.rows.length}rows.${ext}`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            preparing.hide();
            toast(t('backupDone').replace('{rows}', payload.rows.length).replace('{covers}', payload.covers.length).replace('{size}', `${(blob.size / 1024 / 1024).toFixed(1)}MB`), 'success', 5000);
        } catch (e) {
            preparing.hide();
            console.warn('[SLC] backup export failed:', e);
            toast(t('backupFailed').replace('{msg}', (e && e.message) || String(e)), 'error', 5000);
        }
    }

    function pickBackupFile() {
        return new Promise(resolve => {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = '.json,.gz,application/gzip,application/json';
            let done = false;
            const finish = v => {
                if (done) return; done = true;
                window.removeEventListener('focus', onFocus);
                inp.onchange = null;
                resolve(v);
            };
            // 窗口重新获得焦点作为兜底（部分浏览器取消选择时不触发 change/cancel）
            const onFocus = () => setTimeout(() => finish(inp.files && inp.files[0] || null), 300);
            inp.onchange = () => finish(inp.files && inp.files[0] || null);
            inp.addEventListener('cancel', () => finish(null));
            window.addEventListener('focus', onFocus);
            inp.click();
        });
    }

    // 备份行 HTML 消毒（标签/属性白名单）：备份可能来自不可信来源，HTML 直接插入已登录的
    // Steam 页面等同放任意脚本进来。整包单次解析（比逐行 DOMParser 快得多），
    // 仅保留功能所需标签与属性；消毒后行数与指纹数不一致说明文件被构造过，拒绝导入
    const BACKUP_ALLOWED_TAGS = new Set(['TR','TD','TH','A','DIV','SPAN','BR','CODE','IMG','B','I','EM','STRONG','SMALL','P','U','S','SUB','SUP','FONT','CENTER','LABEL']);
    const BACKUP_ALLOWED_ATTRS = new Set(['class','title','colspan','rowspan','href','src','alt','target','rel','width','height','align']);
    const BACKUP_TRUSTED_HOSTS = ['store.steampowered.com','steamcommunity.com','steamdb.info','steamstatic.com','akamai.steamstatic.com','cloudflare.steamstatic.com','steamcdn-a.akamaihd.net','raw.githubusercontent.com'];
    const BACKUP_DANGEROUS_TAGS = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','BASE','FORM','SVG','MATH','TEMPLATE','NOSCRIPT']);
    function isTrustedBackupUrl(v) {
        if (typeof v !== 'string') return false;
        if (/[\u0000-\u001f\u007f]/.test(v)) return false; // 拒绝控制字符伪协议绕过（如 java&#9;script:）
        let u;
        try { u = new URL(v, location.href); } catch (e) { return false; }
        if (u.protocol !== 'https:') return false;
        const host = u.hostname.toLowerCase();
        return BACKUP_TRUSTED_HOSTS.some(h => host === h || host.endsWith('.' + h));
    }
    function sanitizeBackupRows(rows) {
        const doc = new DOMParser().parseFromString(
            '<table><tbody>' + rows.map(r => r[1]).join('') + '</tbody></table>', 'text/html');
        const tb = doc.querySelector('tbody');
        if (!tb || tb.children.length !== rows.length) throw new Error('backup rows malformed');
        // 先移除危险节点（连同内容）
        tb.querySelectorAll([...BACKUP_DANGEROUS_TAGS].join(',')).forEach(el => el.remove());
        // 标签白名单：未知标签解包（保留子节点），仅允许安全标签存在
        for (const el of [...tb.querySelectorAll('*')]) {
            if (!el.isConnected) continue;
            if (!BACKUP_ALLOWED_TAGS.has(el.tagName)) {
                while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
                el.remove();
                continue;
            }
            for (const attr of [...el.attributes]) {
                const name = attr.name.toLowerCase();
                const keepData = /^data-[a-z0-9_-]+$/i.test(name);
                if (!keepData && !BACKUP_ALLOWED_ATTRS.has(name)) { el.removeAttribute(attr.name); continue; }
                if (name === 'href' || name === 'src') {
                    if ((name === 'href' && el.tagName !== 'A') || (name === 'src' && el.tagName !== 'IMG') || !isTrustedBackupUrl(attr.value)) {
                        el.removeAttribute(attr.name);
                    }
                }
            }
        }
        const out = [];
        for (let i = 0; i < rows.length; i++) {
            const row = tb.children[i];
            if (!row || row.tagName !== 'TR') throw new Error('backup rows malformed');
            out.push([rows[i][0], row.outerHTML]);
        }
        return out;
    }

    // 导入前完整校验：rows / covers / meta 任一非法直接拒绝，避免半写或脏数据入库
    function validateBackupPayload(payload) {
        if (!payload || payload.app !== 'steam-license-classifier' || payload.schema !== BACKUP_SCHEMA || payload.cacheVer !== CACHE_VERSION) return false;
        if (!Array.isArray(payload.rows)) return false;
        for (const r of payload.rows) {
            if (!Array.isArray(r) || r.length !== 2 || typeof r[0] !== 'string' || !r[0] || typeof r[1] !== 'string') return false;
        }
        const covers = payload.covers == null ? [] : payload.covers;
        if (!Array.isArray(covers)) return false;
        for (const c of covers) {
            if (!Array.isArray(c) || c.length !== 2) return false;
            const [k, v] = c;
            if (typeof k !== 'string' || !/^[gf]\d+$/.test(k)) return false;
            if (k[0] === 'g') { if (!isTrustedBackupUrl(v)) return false; }
            else if (typeof v !== 'number' || !Number.isFinite(v)) return false;
        }
        payload.covers = covers;
        const meta = payload.meta;
        if (meta != null) {
            if (typeof meta !== 'object' || Array.isArray(meta)) return false;
            const rec = meta[CACHE_META_KEY];
            if (rec != null) {
                if (typeof rec !== 'object' || Array.isArray(rec)) return false;
                if (!Array.isArray(rec.fps) || rec.fps.some(x => typeof x !== 'string')) return false;
                if (typeof rec.ts !== 'number' || !Number.isFinite(rec.ts)) return false;
                if (typeof rec.ver !== 'number' || !Number.isFinite(rec.ver)) return false;
                if (rec.total != null && (typeof rec.total !== 'number' || !Number.isFinite(rec.total))) return false;
            }
        }
        return true;
    }

    async function importBackup() {
        let reading = null;
        try {
            const file = await pickBackupFile();
            if (!file) return;
            reading = toast(t('backupReading'), 'info', 0);
            const buf = new Uint8Array(await file.arrayBuffer());
            let text;
            if (buf[0] === 0x1f && buf[1] === 0x8b) { // gzip 魔数
                const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
                text = await new Response(stream).text();
            } else {
                text = new TextDecoder().decode(buf);
            }
            const payload = JSON.parse(text);
            if (!validateBackupPayload(payload)) {
                reading.hide(); reading = null;
                toast(t('backupInvalid'), 'error', 5000);
                return;
            }
            const rows = sanitizeBackupRows(payload.rows); // 不可信来源的 HTML 白名单消毒后再入库
            payload.rows = rows;
            reading.hide(); reading = null;
            const ok = await showConfirm(state.isLoading
                ? t('backupImportDuringLoad').replace('{rows}', payload.rows.length)
                : t('backupImportConfirm').replace('{rows}', payload.rows.length));
            if (!ok) return;
            // 用户确认后再叫停后台加载：防止加载流程继续抓页/统计及其收尾保存覆盖刚导入的缓存
            state.cancelLoad = true;
            const db = await openRowDB();
            const tx = db.transaction([DB_STORE, DB_COVER_STORE, DB_META_STORE], 'readwrite');
            try {
                const rStore = tx.objectStore(DB_STORE);
                rStore.clear();
                for (const [fp, html] of payload.rows) rStore.put({ fp, html });
                const cStore = tx.objectStore(DB_COVER_STORE);
                cStore.clear();
                for (const [k, v] of payload.covers) cStore.put(v, k);
                const mStore = tx.objectStore(DB_META_STORE);
                mStore.clear();
                if (payload.meta && payload.meta[CACHE_META_KEY]) mStore.put(payload.meta[CACHE_META_KEY], CACHE_META_KEY);
                await new Promise((resolve, reject) => {
                    tx.oncomplete = resolve;
                    tx.onerror = () => reject(tx.error);
                    tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
                });
            } catch (txErr) {
                try { tx.abort(); } catch (e) { /* ignore */ }
                throw txErr;
            }
            state.stopLoad = true; // 导入已完成，阻止后台加载在刷新前继续抓页/写缓存
            toast(t('backupImportDone').replace('{rows}', payload.rows.length).replace('{covers}', payload.covers.length), 'success', 4000);
            setTimeout(() => location.reload(), 1500);
        } catch (e) {
            console.warn('[SLC] backup import failed:', e);
            if (reading) reading.hide();
            toast(t('backupFailed').replace('{msg}', (e && e.message) || String(e)), 'error', 5000);
        } finally {
            state.cancelLoad = false;
            if (reading) reading.hide();
        }
    }

    // ==================== 缓存信息面板（查看底层缓存状态） ====================
    async function showCacheInfo() {
        const fmtSize = b => b >= 1048576 ? `${(b / 1048576).toFixed(1)}MB` : b >= 1024 ? `${(b / 1024).toFixed(1)}KB` : `${b}B`;
        const info = [];
        const add = (k, v) => info.push([k, v]);
        try {
            add(t('ciScriptVer'), (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script.version : '—');
            // IndexedDB 统计
            const db = await openRowDB();
            const countOf = store => new Promise((res, rej) => {
                const tx = db.transaction(store, 'readonly');
                const q = tx.objectStore(store).count();
                q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
                tx.onabort = () => rej(tx.error || new Error('transaction aborted'));
            });
            const rowStat = () => new Promise((res, rej) => {
                const tx = db.transaction(DB_STORE, 'readonly');
                const q = tx.objectStore(DB_STORE).openCursor();
                let n = 0, bytes = 0;
                q.onsuccess = () => {
                    const c = q.result;
                    if (!c) return res({ n, bytes });
                    const v = c.value;
                    n++;
                    if (v && v.html) bytes += v.html.length;
                    c.continue();
                };
                q.onerror = () => rej(q.error);
                tx.onabort = () => rej(tx.error || new Error('transaction aborted'));
            });
            const [rs, coverCount, meta] = await Promise.all([
                rowStat(), countOf(DB_COVER_STORE).catch(() => 0), metaGet(CACHE_META_KEY).catch(() => null),
            ]);
            add(t('ciIdbDb'), `slc_cache_v1 (v${db.version})`);
            add(t('ciIdbRows'), `${rs.n} · ${fmtSize(rs.bytes)}`);
            add(t('ciIdbCovers'), `${coverCount}`);
            add(t('ciFps'), meta && Array.isArray(meta.fps)
                ? `${meta.fps.length} · ${new Date(meta.ts).toLocaleString()}`
                : '—');
            // localStorage 键占用
            const lsKeys = [DELISTED_CACHE_KEY, DELISTED_CACHE_TS_KEY, OWNED_IDS_KEY, OWNED_IDS_TS_KEY]
                .map(k => {
                    const v = localStorage.getItem(k);
                    return v === null ? null : `${k}（${fmtSize(v.length)}）`;
                }).filter(Boolean);
            add(t('ciLsKeys'), lsKeys.length ? lsKeys.join('\n') : '—');
            // 浏览器存储配额
            let quotaTxt = '—';
            try {
                if (navigator.storage && navigator.storage.estimate) {
                    const est = await navigator.storage.estimate();
                    quotaTxt = `${fmtSize(est.usage || 0)} / ${fmtSize(est.quota || 0)}`;
                }
            } catch (e) { /* ignore */ }
            add(t('ciQuota'), quotaTxt);
            // 页面实况
            add(t('ciDomRows'), `${dataRows().length}`);
            add(t('ciCounts'), `${state.counts.get('total') || 0}`);
        } catch (e) {
            console.warn('[SLC] cache info failed:', e);
            add('Error', (e && e.message) || String(e));
        }
        const rowsHtml = info.map(([k, v]) => `<div class="slc-ci-row"><span>${escHtml(k)}</span><b>${escHtml(String(v)).replace(/\n/g, '<br>')}</b></div>`).join('');
        // 窗口样式与许可分析/激活窗口统一（slc-win 标题栏 + 右上角关闭 + slc-mf 脚注）
        const modal = document.createElement('div');
        modal.id = 'slc-ci-modal'; modal.className = 'slc-modal';
        modal.innerHTML = `<div id="slc-ci-c" class="slc-mc slc-win"><div class="slc-win-header" style="background:linear-gradient(135deg,rgba(59,130,246,.15),rgba(15,23,42,.8));border-bottom-color:rgba(59,130,246,.25)"><div class="slc-win-title"><span class="slc-win-ico" style="color:#3b82f6">${ICONS.info}</span><span>${escHtml(t('cacheInfo'))}</span></div><div class="slc-win-actions"><button class="slc-win-close" id="slc-ci-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div></div><div class="slc-win-body" style="overflow:auto;padding:12px 14px"><div class="slc-ci-body">${rowsHtml}</div></div><div class="slc-mf" style="margin:0;padding:8px 14px 12px">${ICONS.info}<span class="slc-mf-t"><a class="slc-official-link" href="${OFFICIAL_SITE_URL}" target="_blank" rel="noopener noreferrer">${escHtml(t('officialSite'))}</a></span></div></div>`;
        document.body.appendChild(modal);
        requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('visible')));
        const onKey = e => { if (e.key === 'Escape') close(); };
        const close = () => {
            document.removeEventListener('keydown', onKey);
            modal.classList.remove('visible');
            setTimeout(() => modal.remove(), 250);
        };
        document.addEventListener('keydown', onKey);
        modal.querySelector('#slc-ci-close').addEventListener('click', close);
        modal.addEventListener('click', e => { if (e.target === modal) close(); });
    }

    function createLoadBar() {
        const hdr = document.querySelector(SEL.hdr);
        if (!hdr) return;
        // BFCache 恢复重跑时先移除上次残留的进度条，避免叠加
        document.getElementById('slc-load-bar')?.remove();
        document.getElementById('slc-load-status')?.remove();
        // 进度条
        const bar = document.createElement('div');
        bar.className = 'slc-load-bar';
        bar.id = 'slc-load-bar';
        bar.innerHTML = '<div class="slc-load-bar-fill" id="slc-load-bar-fill"></div>';
        hdr.after(bar);
        // 标题文字后方状态提示
        const status = h('span', { class:'slc-load-status', id:'slc-load-status', text:t('loadStatusInit') });
        const titleSpan = hdr.querySelector('.page-title-text');
        if (titleSpan) titleSpan.appendChild(status);
        else hdr.appendChild(status);
    }

    function updateLoadBar(percent, text) {
        const fill = document.getElementById('slc-load-bar-fill');
        // transform 过渡由合成器线程驱动：主线程忙于分块解析时进度条仍平滑滑动
        // （旧的 width 过渡跑在主线程，块工作期间帧被跳过，视觉上一顿一顿）
        if (fill) fill.style.transform = `scaleX(${Math.min(100, percent) / 100})`;
        const status = document.getElementById('slc-load-status');
        if (status && text != null) status.textContent = text;
    }

    function removeLoadBar() {
        const bar = document.getElementById('slc-load-bar');
        if (bar) {
            bar.classList.add('hidden');
            setTimeout(() => bar.remove(), 300);
        }
        const status = document.getElementById('slc-load-status');
        if (status) status.remove();
    }

    // ==================== 自动加载全部入库记录 ====================
    async function autoLoadAllPages() {
        const nextLink = document.querySelector('a.license_paginator_next');
        if (!nextLink) {
            const oldLoadMore = document.querySelector('#load_more_buttons, .load_more_buttons');
            if (oldLoadMore) { await autoLoadOldStyle(); }
            return;
        }

        const url = new URL(location.href);
        if (url.searchParams.has('continuationToken') || url.searchParams.has('offset')) {
            toast(t('autoLoadingRedirect'), 'info', 3000);
            url.searchParams.delete('continuationToken');
            url.searchParams.delete('offset');
            location.replace(url.toString());
            return;
        }

        const tb = getTb();
        if (!tb) return;

        const paginatorCtn = document.querySelector('.license_paginator_ctn');
        let totalCount = 0;
        if (paginatorCtn) {
            const spanText = paginatorCtn.querySelector('span')?.textContent || '';
            const m = spanText.match(/共\s*(\d+)\s*个/);
            if (m) totalCount = parseInt(m[1]);
        }

        const hasSteamDBColNow = () => !!document.querySelector('th.steamdb_license_id_col');
        // SteamDB 列结构双向对齐：缓存行 HTML 保留存储当时的列结构，而 SteamDB 扩展的注入状态
        // （活跃/停用/注入时机）在会话间会变化——表头有列时行可能缺格，表头没列时缓存行可能
        // 携带遗留空格。按当前 th 状态把所有行统一为同一种列结构，幂等可重复调用。
        const normalizeSteamDBCells = () => {
            const hasTh = hasSteamDBColNow();
            let add = 0, del = 0, move = 0;
            tb.querySelectorAll('tr').forEach(row => {
                const td = row.querySelector('td.steamdb_license_id_col');
                const methodCell = row.querySelector('td.license_acquisition_col');
                if (!hasTh) {
                    if (td) { td.remove(); del++; } // SteamDB 当前未注入列头：移除缓存行遗留的空格
                    return;
                }
                if (!td) {
                    if (!methodCell) return; // 无获取方式格的行（月份分隔头等）不处理
                    const c = document.createElement('td');
                    c.className = 'steamdb_license_id_col';
                    row.insertBefore(c, methodCell);
                    add++;
                } else if (methodCell && td.nextElementSibling !== methodCell) {
                    row.insertBefore(td, methodCell); // 位置纠偏
                    move++;
                }
            });
            if (add || del || move) console.log(`[SLC] SteamDB 列对齐: 补${add} 删${del} 移${move}`);
        };
        console.log(`[SLC] SteamDB 列结构对齐器就绪 (th=${hasSteamDBColNow()})`);
        // SteamDB 扩展可能晚于本脚本注入 th：观察列头，出现后防抖对齐一次
        if (!state.thObs) {
            const thead = tb.closest('table')?.tHead;
            if (thead) {
                state.thObs = new MutationObserver(() => {
                    clearTimeout(state.thObsTimer);
                    state.thObsTimer = setTimeout(() => { if (hasSteamDBColNow()) normalizeSteamDBCells(); }, 300);
                });
                state.thObs.observe(thead, { childList: true });
            }
        }
        const fallbackTimers = [
            setTimeout(normalizeSteamDBCells, 3000), // 兜底扫描：覆盖晚注入/晚恢复等残余时序
            setTimeout(normalizeSteamDBCells, 8000)
        ];
        const cleanupThWatch = () => {
            fallbackTimers.forEach(clearTimeout);
            clearTimeout(state.thObsTimer); state.thObsTimer = null;
            state.thObs?.disconnect(); state.thObs = null;
        };
        disposers.push(cleanupThWatch);

        // 加载本地缓存（指纹与 HTML 都在 IndexedDB）
        const cache = await loadLicenseCache();
        let hasCache = cache.fps.size > 0;
        state.stopLoad = false; // 新一轮加载开始，清除上次导入完成后的停止标记
        const halted = () => state.cancelLoad || state.stopLoad;
        console.log(`[SLC] cache: ${cache.fps.size} fingerprints, total: ${cache.total}, hasCache: ${hasCache}`);

        // 显示加载进度条（header 下方）
        // 整个加载流程包进 try/finally：任何异常都不能让 isLoading 卡在 true，否则界面永久"加载中"
        let crashed = false;
        try {
        createLoadBar();
        state.isLoading = true; // 加载期间抑制MutationObserver的applyPage，由 ingestRows 增量统计接管

        // BFCache 恢复等场景重跑时：移除上次由脚本追加的行（带 slcAppended 标记），
        // 只保留服务器渲染的首屏行，避免恢复缓存后在 DOM 中叠加出双份数据
        const staleAppended = tb.querySelectorAll('tr[data-slc-appended]');
        if (staleAppended.length) {
            staleAppended.forEach(r => r.remove());
            invalidateDataRows();
            console.log(`[SLC] re-run detected, removed ${staleAppended.length} previously appended rows`);
        }

        // 有缓存时：从 IndexedDB 恢复HTML到DOM，再增量抓取检查新增
        const allFingerprints = new Set(); // 本次加载收集的所有指纹（用于快速查重）
        const fpOrderList = []; // 有序指纹数组（新在前、旧在后，用于保存和恢复）
        const dbNewRows = []; // 新增行，保存到 IndexedDB
        const occMap = new Map(); // 基础指纹 → 已出现次数：生成带序号指纹，同日同名同类型的重复许可各自独立
        const crawlBases = new Set(); // 本轮已见过的基础指纹（检测分页器回绕重复投喂）

        // 服务器渲染的首屏行指纹计入查重集合：这些行已在 DOM 中，
        // 若 Steam 分页器与首屏重叠（或回绕重复投喂），不会被误判为新行重复插入。
        // 缓存失效重建时会重新调用（先移除追加的行，再从头分配序号）
        const serverBaseCount = new Map(); // 服务器首屏各基础指纹的行数（恢复去重用）
        const seedServerRows = () => {
            allFingerprints.clear();
            fpOrderList.length = 0;
            occMap.clear();
            crawlBases.clear();
            serverBaseCount.clear();
            for (const row of tb.rows) {
                if (isHdr(row)) continue;
                const fp = rowFingerprint(row, occMap);
                if (fp) {
                    const base = fp.slice(0, fp.lastIndexOf('#'));
                    allFingerprints.add(fp);
                    crawlBases.add(base);
                    serverBaseCount.set(base, (serverBaseCount.get(base) || 0) + 1);
                }
            }
        };
        seedServerRows();

        // 全量抓取剩余分页（无缓存首跑 / 缓存失效重建 共用；复用上方指纹上下文）
        const runFullLoad = async (logTag) => {
            invalidateDataRows();
            let loaded = dataRows().length;
            let nextUrl = nextLink.href;
            let pageCount = 0;
            const estPages = totalCount ? Math.ceil(totalCount / 100) : 0; // 根据许可总数估算总页数
            const dbRows = [];
            let complete = false, failed = false; // complete：正常走到无下一页/达到总数，才算抓取完整
            // 网络预取重叠：解析完当前页立即按节奏预取下一页（请求间隔仍 ≥ PAGE_DELAY），
            // 把指纹分配/DOM 插入/统计的时间藏进网络等待里。提前终止时 abort 掉未消费的预取，不浪费请求
            let pending = null, lastFetchStart = 0;
            const pacedFetch = (url, ac) => {
                const promise = (async () => {
                    await new Promise(r => setTimeout(r, Math.max(0, CFG.PAGE_DELAY - (Date.now() - lastFetchStart))));
                    lastFetchStart = Date.now();
                    const res = await fetch(url, { signal: ac.signal });
                    return { url, ok: res.ok, status: res.status, html: res.ok ? await res.text() : '' };
                })();
                promise.catch(() => {}); // 预取被 abort / 网络失败：静默，避免 unhandled rejection
                return { promise, ac };
            };
            const abortPending = () => { if (pending) { try { pending.ac.abort(); } catch (e) { /* ignore */ } pending = null; } };
            state.abortFetch = abortPending;
            try {
            while (nextUrl && pageCount < CFG.MAX_PAGES && !halted()) {
                try {
                    const cur = pending || pacedFetch(nextUrl, new AbortController());
                    pending = null;
                    const res = await cur.promise;
                    if (!res || !res.ok) { console.warn(`[SLC] fetch ${nextUrl} => ${res ? res.status : 'network error'}`); failed = true; break; }
                    const doc = new DOMParser().parseFromString(res.html, 'text/html');
                    const fetchedTb = doc.querySelector('table.account_table tbody');
                    if (!fetchedTb) { failed = true; break; }
                    const rows = Array.from(fetchedTb.rows).filter(r => !isHdr(r));
                    if (rows.length === 0) { console.log(`[SLC] ${logTag}: empty page, stopping`); complete = true; break; }
                    // 解析完成即预取下一页（下一页 URL 来自本页分页器）
                    const fetchedNextEarly = doc.querySelector('a.license_paginator_next');
                    const nextNext = fetchedNextEarly?.href || null;
                    if (nextNext && !(totalCount && loaded + rows.length >= totalCount) && pageCount + 1 < CFG.MAX_PAGES) {
                        pending = pacedFetch(nextNext, new AbortController());
                    } else if (!nextNext) abortPending();
                    // 先整页分配指纹（序号只消耗一次）并做回绕检测：
                    // 所有行的基础指纹本轮均已见过 → 分页器回绕重复投喂，整页丢弃
                    let pageWrap = true;
                    const pageFps = rows.map(row => {
                        if (hasSteamDBColNow() && !row.querySelector('td.steamdb_license_id_col')) {
                            const methodCell = row.querySelector('td.license_acquisition_col');
                            if (methodCell) {
                                const steamdbCell = document.createElement('td');
                                steamdbCell.className = 'steamdb_license_id_col';
                                row.insertBefore(steamdbCell, methodCell);
                            }
                        }
                        const fp = rowFingerprint(row, occMap);
                        const base = fp ? fp.slice(0, fp.lastIndexOf('#')) : '';
                        if (!fp || !crawlBases.has(base)) pageWrap = false;
                        if (base) crawlBases.add(base);
                        return fp;
                    });
                    if (pageWrap) {
                        console.warn(`[SLC] ${logTag}: page ${pageCount + 1} repeats seen content, stopping`);
                        complete = true; // 分页器已回绕，说明遍历完所有页
                        break;
                    }
                    const frag = document.createDocumentFragment();
                    rows.forEach((row, i) => {
                        const fp = pageFps[i];
                        frag.appendChild(row);
                        row.dataset.slcAppended = '1';
                        if (fp) {
                            // 带序号指纹在本轮内唯一，分页器回绕已由上方 pageWrap 拦截
                            allFingerprints.add(fp);
                            fpOrderList.push(fp); // 页面顺序即新→旧
                            dbRows.push({ fp, html: row.outerHTML });
                        }
                    });
                    tb.appendChild(frag); // 单次插入，仅触发一次重排
                    loaded += rows.length;
                    pageCount++;
                    ingestRows(rows); // 增量标记+统计本页行（替代每页全表扫描）
                    if (totalCount && loaded >= totalCount) { console.log(`[SLC] ${logTag}: reached total ${totalCount}, stopping`); complete = true; abortPending(); break; }
                    const pct = estPages ? Math.min(pageCount / estPages * 100, 100) : Math.min(pageCount * 5, 95);
                    updateLoadBar(pct, t('loadStatusFetch').replace('{loaded}', loaded).replace('{total}', totalCount || loaded).replace('{page}', pageCount));
                    nextUrl = nextNext; // 下一页 URL 已在解析后提前取出（预取也基于它）
                } catch (err) {
                    failed = true;
                    console.error(`[SLC] ${logTag} error:`, err);
                    toast(t('autoLoadingError').replace('{msg}', err.message), 'error', 5000);
                    break;
                }
            }
            } finally {
                abortPending();
                if (state.abortFetch === abortPending) state.abortFetch = null;
            }
            if (!failed && !nextUrl && !halted()) complete = true; // 正常走到无下一页
            normalizeSteamDBCells();
            // 只有完整抓取完成才写入缓存；被导入中断或异常中断时保留旧缓存不被不完整数据覆盖
            if (!halted() && complete) {
                if (fpOrderList.length > 0) {
                    saveLicenseCache(fpOrderList, loaded, true).catch(() => {}); // IDB 写入异步化，不阻塞加载收尾
                }
                if (dbRows.length > 0) {
                    await saveRowsToDB(dbRows);
                }
                // 修剪 IndexedDB：仅保留当前缓存中的指纹，清除版本升级/失效遗留的孤儿行
                if (fpOrderList.length > 0) {
                    await pruneRowsDB(new Set(fpOrderList));
                }
            } else if (!halted()) {
                console.warn(`[SLC] ${logTag}: incomplete crawl, skip saving cache`);
            }
            return loaded;
        };

        if (hasCache) {
            // 1. 从 IndexedDB 恢复全部缓存行到DOM（按指纹原始顺序）。
            // 逐指纹分块 get 代替一次性 getAll：恢复内存恒定 O(块)——2.5 万行 HTML ≈ 75MB、
            // 15 万行 ≈ 450MB，一次性载入内存会让大数据量账号在恢复起点就撞上内存墙；
            // 分块读取让任意规模账号的恢复内存都停留在单块大小（≤5000 行 ≈ 15MB）内
            updateLoadBar(5, t('loadStatusCache'));
            const rowDB = await openRowDB();
            // 指纹顺序来自 IndexedDB meta（保持页面加载顺序：新在前、旧在后）
            const fpOrder = cache.fpsOrder || [];
            let restored = 0;
            let skippedServer = 0; // 与服务器首屏重复而跳过的缓存行数（用于区分"恢复失败"与"全部命中首屏"）
            let firstCachedRow = null;
            // 分块恢复：一次性解析全部行HTML + 全量标记几万行会让主线程长时间阻塞
            // （表现为界面卡死、进度条长时间停在"正在恢复缓存"）。改为每块解析+插入+标记，
            // 块间让出主线程并刷新进度条，行随恢复逐块出现，界面保持响应
            // 自适应分块：按上一块实际耗时动态调整（目标 ~40ms 主线程切片）。
            // 上限 5000：块越大单次 join 出的 HTML 字符串越大（5000 行约 15MB），
            // innerHTML 解析耗时随行数超线性增长，2 万行的单块会阻塞主线程数秒——
            // 这正是 1.5 万行"开始卡"、2.5 万行"更卡"的主因；5000 行上限下单块解析 <100ms
            let RESTORE_CHUNK = 2000;
            const totalToRestore = fpOrder.length;
            for (let ci = 0; ci < totalToRestore;) {
                const step = RESTORE_CHUNK; // 本块步长快照：自适应用于下一块，绝不能影响当前 ci 推进
                const chunkT0 = performance.now();
                const fpsChunk = fpOrder.slice(ci, ci + step);
                // 单事务批量 get 本块指纹的行 HTML
                const htmls = await new Promise((resolve) => {
                    const out = new Array(fpsChunk.length).fill(null);
                    if (!fpsChunk.length) { resolve(out); return; }
                    const tx = rowDB.transaction(DB_STORE, 'readonly');
                    const store = tx.objectStore(DB_STORE);
                    let done = 0;
                    fpsChunk.forEach((fp, i) => {
                        const req = store.get(fp);
                        req.onsuccess = () => { out[i] = req.result ? req.result.html : null; if (++done === fpsChunk.length) resolve(out); };
                        req.onerror = () => { if (++done === fpsChunk.length) resolve(out); };
                    });
                    tx.onabort = () => resolve(out); // 事务中止时避免 Promise 永挂
                });
                const pairs = [];
                fpsChunk.forEach((fp, i) => { if (htmls[i]) pairs.push({ fp, html: htmls[i] }); });
                const tmp = document.createElement('tbody');
                tmp.innerHTML = pairs.map(p => p.html).join('');
                const rowsArr = Array.from(tmp.children);
                const frag = document.createDocumentFragment();
                const chunkRows = [];
                for (let i = 0; i < pairs.length && i < rowsArr.length; i++) {
                    const row = rowsArr[i];
                    if (!row) continue;
                    const fp = pairs[i].fp;
                    fpOrderList.push(fp); // 指纹列表保持与缓存完全一致（含服务器首屏行的指纹）
                    // 服务器首屏已渲染的同 base 行不重复插入。按基础指纹判重（免疫首屏播种与缓存
                    // 之间的序号漂移），并按名额消耗——同名同日多份许可各自独立，不会误删
                    const base = fp.slice(0, fp.lastIndexOf('#'));
                    const sbCount = serverBaseCount.get(base) || 0;
                    if (sbCount > 0) {
                        serverBaseCount.set(base, sbCount - 1);
                        skippedServer++;
                        continue;
                    }
                    frag.appendChild(row);
                    row.dataset.slcAppended = '1';
                    restored++;
                    allFingerprints.add(fp);
                    chunkRows.push(row);
                    if (!firstCachedRow) firstCachedRow = row;
                }
                tb.appendChild(frag); // 每块一次插入，仅触发一次重排
                ingestRows(chunkRows); // 增量标记+统计本块
                // 恢复进度映射到 5–90%：恢复是可见耗时最长的主阶段，应占据进度条主体。
                // 旧映射只到 40%——增量检查通常首页全命中即结束（不更新进度），随后
                // 100% 与淡出在半秒内闪过，观感就是"恢复完成时条只走到一半"
                updateLoadBar(totalToRestore ? Math.min(5 + restored / totalToRestore * 85, 90) : 90,
                    t('loadStatusCache') + ` (${restored}/${totalToRestore})`);
                if (ci + step < totalToRestore) await yieldToMain(); // 无钳制让出，接近一次性恢复的速度
                // 按本块实际耗时调整下一块大小（step 快照保证当前块推进不受影响）
                const chunkDt = performance.now() - chunkT0;
                if (chunkDt < 24 && RESTORE_CHUNK < 5000) RESTORE_CHUNK = Math.min(RESTORE_CHUNK * 2, 5000);
                else if (chunkDt > 60 && RESTORE_CHUNK > 500) RESTORE_CHUNK = Math.max(Math.floor(RESTORE_CHUNK / 2), 500);
                ci += step; // 用快照步长推进：此前 ci += RESTORE_CHUNK 会在翻倍后跳过整段数据（少行 bug）
            }
            normalizeSteamDBCells();
            // 恢复完成后按 DOM 实况重算统计（含服务器首屏行 + 恢复行），
            // 消除"加载中导入"等竞态残留的计数偏差，保证顶部数字 == 表格实际行数
            recalc();
            if (ui.statTotal) updateLoadingNums();
            console.log(`[SLC] restored ${restored} rows from IndexedDB (cache had ${cache.fps.size} fingerprints)`);
            if (restored === 0 && skippedServer === 0 && cache.fps.size > 0) {
                // IndexedDB恢复失败（有指纹但无HTML），清除失效缓存，走全量加载
                console.warn('[SLC] IndexedDB restore failed (0 rows despite having fingerprints), switching to full load');
                try {
                    await metaSet(CACHE_META_KEY, null); // 指纹缓存在 IndexedDB meta store，必须一并清除
                    await clearRowDB();
                } catch(e) { console.warn('[SLC] clear failed cache:', e); }
                // 跳过增量对比，直接走全量加载分支
                hasCache = false;
            } else if (fpOrderList.length < cache.fps.size) {
                // IndexedDB 部分行丢失（被浏览器清理等）：把缓存指纹裁剪为实际恢复的部分，
                // 否则缺失行会被增量对比误判为"缓存命中"——既不重抓也不入缓存，将永久丢失
                cache.fps = new Set(fpOrderList);
            }

            if (hasCache) {
            // 2. 从第一页开始抓取，对比指纹检查新增
            let nextUrl2 = nextLink.href;
            let pageCount2 = 0;
            let fetched2 = 0;
            let staleCachePages = 0; // 连续"整页全为新行"的页数，用于检测缓存失效
            let cacheStale = false; // 缓存是否被判定为失效
            let totalNewRows = 0; // 累计新增行数，用于判断是否真正缓存失效
            const newFps = []; // 本次增量新增指纹（按页序收集：新在前、旧在后）
            // 增量预取：与全量加载相同的网络重叠策略（提前终止时 abort 未消费的预取）
            let pending2 = null, lastFetchStart2 = 0;
            const pacedFetch2 = (url, ac) => {
                const promise = (async () => {
                    await new Promise(r => setTimeout(r, Math.max(0, CFG.PAGE_DELAY - (Date.now() - lastFetchStart2))));
                    lastFetchStart2 = Date.now();
                    const res = await fetch(url, { signal: ac.signal });
                    return { url, ok: res.ok, status: res.status, html: res.ok ? await res.text() : '' };
                })();
                promise.catch(() => {}); // 预取被 abort / 网络失败：静默
                return { promise, ac };
            };
            const abortPending2 = () => { if (pending2) { try { pending2.ac.abort(); } catch (e) { /* ignore */ } pending2 = null; } };
            state.abortFetch = abortPending2;
            let incComplete = false, incFailed = false; // 增量扫描是否完整结束（仅完整时允许写入缓存）

            try {
            while (nextUrl2 && pageCount2 < CFG.INCREMENTAL_MAX_PAGES && !halted()) {
                try {
                    const cur2 = pending2 || pacedFetch2(nextUrl2, new AbortController());
                    pending2 = null;
                    const res = await cur2.promise;
                    if (!res || !res.ok) { incFailed = true; break; }
                    const doc = new DOMParser().parseFromString(res.html, 'text/html');
                    const fetchedTb = doc.querySelector('table.account_table tbody');
                    if (!fetchedTb) { incFailed = true; break; }
                    const rows = Array.from(fetchedTb.rows).filter(r => !isHdr(r));
                    if (rows.length === 0) { console.log('[SLC] incremental: empty page, stopping'); incComplete = true; break; }
                    // 解析完成即预取下一页（条件与全量加载一致：达到总数或达到页数上限时不预取）
                    const fetchedNextEarly = doc.querySelector('a.license_paginator_next');
                    const nextNext2 = fetchedNextEarly?.href || null;
                    if (nextNext2 && !(totalCount && restored + fetched2 + rows.length >= totalCount) && pageCount2 + 1 < CFG.INCREMENTAL_MAX_PAGES) {
                        pending2 = pacedFetch2(nextNext2, new AbortController());
                    } else if (!nextNext2) abortPending2();
                    // 先整页分配指纹（序号只消耗一次）并做回绕检测：
                    // 所有行的基础指纹本轮均已见过 → 分页器回绕重复投喂，整页丢弃，
                    // 避免把重复投喂的行当成新行插入（带序号指纹与首轮不同，不能只靠指纹查重）
                    let pageWrap = true;
                    const pageFps = rows.map(row => {
                        if (hasSteamDBColNow() && !row.querySelector('td.steamdb_license_id_col')) {
                            const methodCell = row.querySelector('td.license_acquisition_col');
                            if (methodCell) {
                                const steamdbCell = document.createElement('td');
                                steamdbCell.className = 'steamdb_license_id_col';
                                row.insertBefore(steamdbCell, methodCell);
                            }
                        }
                        const fp = rowFingerprint(row, occMap);
                        const base = fp ? fp.slice(0, fp.lastIndexOf('#')) : '';
                        if (!fp || !crawlBases.has(base)) pageWrap = false;
                        if (base) crawlBases.add(base);
                        return fp;
                    });
                    if (pageWrap) {
                        console.warn(`[SLC] incremental: page ${pageCount2 + 1} repeats seen content, stopping`);
                        incComplete = true; // 分页器回绕，说明已遍历完所有页
                        abortPending2();
                        break;
                    }
                    let pageNewCount = 0;
                    const pageInserted = [];
                    rows.forEach((row, i) => {
                        const fp = pageFps[i];
                        // 查重：缓存命中或本批已出现过的相同指纹不重复插入
                        // （同日同名同类型的重复许可序号不同，会各自独立插入与缓存）
                        const isNew = !!fp && !cache.fps.has(fp) && !allFingerprints.has(fp);
                        if (fp) allFingerprints.add(fp);
                        if (isNew) {
                            // 新增行：插入到缓存行之前（新许可在前，旧许可在后）
                            row.dataset.slcAppended = '1';
                            tb.insertBefore(row, firstCachedRow);
                            dbNewRows.push({ fp, html: row.outerHTML });
                            newFps.push(fp); // 按页序收集，循环结束后整块插入，避免逐条 unshift 颠倒批内顺序
                            pageNewCount++;
                            totalNewRows++;
                            pageInserted.push(row);
                        }
                    });
                    fetched2 += rows.length;
                    pageCount2++;
                    // 整页无新增：仅当缓存标记为完整时才能认定已到缓存末尾；
                    // 不完整缓存（上次抓取被中断）继续扫描后续页，避免漏掉未缓存行
                    if (pageNewCount === 0) {
                        if (cache.complete) {
                            console.log(`[SLC] incremental: page ${pageCount2} all cache hits, stopping`);
                            incComplete = true;
                            abortPending2();
                            break;
                        }
                        console.log(`[SLC] incremental: page ${pageCount2} all cache hits but cache incomplete, continue scanning`);
                    }
                    // 兜底：连续多页全部为新行，说明缓存已失效（指纹全不匹配），提前终止避免卡死
                    if (pageNewCount === rows.length) {
                        staleCachePages++;
                        // 只有当累计新增行数超过缓存总量一定比例时才判定缓存失效
                        if (staleCachePages >= CFG.STALE_CACHE_THRESHOLD && cache.fps.size > 0 &&
                            totalNewRows / cache.fps.size > CFG.STALE_CACHE_RATIO) {
                            console.warn(`[SLC] incremental: ${staleCachePages} consecutive all-new pages, ${totalNewRows} new vs ${cache.fps.size} cached, cache likely stale, stopping`);
                            cacheStale = true;
                            abortPending2();
                            break;
                        }
                    } else {
                        staleCachePages = 0;
                    }
                    // 不低于恢复阶段已达的 90%，避免进度条回落
                    const pct = Math.max(totalCount ? Math.min((restored + fetched2) / totalCount * 100, 100) : Math.min(pageCount2 * 5, 95), 90);
                    updateLoadBar(pct, t('loadStatusCheck').replace('{count}', fetched2) + ` [${pageCount2}]`);
                    ingestRows(pageInserted); // 每页增量标记+统计新行（替代每页全表扫描）
                    nextUrl2 = nextNext2; // 下一页 URL 已在解析后提前取出（预取也基于它）
                } catch (err) {
                    incFailed = true;
                    console.warn('[SLC] incremental load error:', err);
                    break;
                }
            }
            } finally {
                abortPending2();
                if (state.abortFetch === abortPending2) state.abortFetch = null;
            }
            if (!incFailed && !nextUrl2 && !halted()) incComplete = true; // 正常走到无下一页
            normalizeSteamDBCells();
            // 新增指纹整块插入到有序数组最前面（保持批内页序：新在前、旧在后）
            // 不用 unshift(...newFps)：超大数组展开会抛 RangeError，异常逃逸会让加载流程卡死
            if (newFps.length > 0 && !cacheStale) {
                const merged = newFps.concat(fpOrderList);
                fpOrderList.length = 0;
                for (const fp of merged) fpOrderList.push(fp);
            }
            // 保存新增的指纹和HTML
            if (cacheStale) {
                // 缓存已失效，清除旧缓存（指纹缓存+行缓存在 IndexedDB），然后自动执行全量加载
                console.warn('[SLC] cache stale, clearing old cache and starting full reload');
                try {
                    await metaSet(CACHE_META_KEY, null); // 删除 meta 记录
                    await clearRowDB();
                } catch(e) { console.warn('[SLC] clear stale cache failed:', e); }
                // 只清除脚本追加的行（恢复的缓存行+增量新行），保留服务器渲染的首屏行，
                // 否则本次会话的表格与重建的缓存都会缺最新一页
                tb.querySelectorAll('tr[data-slc-appended]').forEach(r => r.remove());
                invalidateDataRows();
                toast(t('loadStatusDone') + ' (cache stale, full reload)', 'info', 3000);

                // 重新播种首屏行（指纹序号从头计数），再执行全量加载
                updateLoadBar(5, t('loadStatusFetch').replace('{loaded}', 0).replace('{total}', totalCount || 0).replace('{page}', 0));
                seedServerRows();
                await runFullLoad('full reload');
            } else if (!halted() && incComplete) {
                if (dbNewRows.length > 0) {
                    await saveRowsToDB(dbNewRows);
                }
                if (fpOrderList.length > 0) {
                    await saveLicenseCache(fpOrderList, fpOrderList.length, true);
                    await pruneRowsDB(new Set(fpOrderList));
                }
            } else if (!halted()) {
                console.warn('[SLC] incremental: incomplete scan, skip saving cache');
            }
            updateLoadBar(100, t('loadStatusDone'));
            } // end if (hasCache) for incremental path
        }

        if (!hasCache) {
            // 无缓存（或缓存失效已重建），全量加载剩余分页并保存到缓存
            await runFullLoad('full load');
        }

        } catch (err) {
            crashed = true;
            console.error('[SLC] autoLoadAllPages crashed:', err);
            toast(t('autoLoadingError').replace('{msg}', (err && err.message) || String(err)), 'error', 5000);
        } finally {
            state.isLoading = false; // 无论如何都要恢复，防止界面卡在"加载中"

            const paginator = document.querySelector('.license_paginator_ctn');
            if (paginator) paginator.style.display = 'none';

            // 隐藏进度条
            setTimeout(() => {
                updateLoadBar(100, t('loadStatusDone'));
                setTimeout(() => removeLoadBar(), 300);
            }, 300);

            const finalCount = dataRows().length;
            if (!crashed) toast(t('autoLoadingDone').replace('{count}', finalCount), 'success', 3000);
            console.log(`[SLC] autoLoadAllPages: loaded ${finalCount} licenses (cache fps: ${cache.fps.size}).`);
        }
    }

    // 旧版页面自动加载（load_more_buttons 机制）
    async function autoLoadOldStyle() {
        const tb = getTb();
        if (!tb) return;
        let lastCount = 0;
        let stableCount = 0;
        const progressToast = toast(t('autoLoadingLicenses'), 'info', 999999);
        while (stableCount < 3) {
            const currentCount = tb.rows.length;
            if (currentCount === lastCount) { stableCount++; }
            else { stableCount = 0; }
            lastCount = currentCount;

            const btn = document.querySelector('#load_more_buttons') ||
                document.querySelector('.load_more_buttons') ||
                [...document.querySelectorAll('a, button')].find(el => /load\s*more|加载更多|顯示更多|显示更多/i.test(el.textContent));
            if (btn) {
                btn.click();
                if (progressToast?.el) progressToast.el.textContent = `${t('autoLoadingLicenses')} (${currentCount})`;
                await new Promise(r => setTimeout(r, 500));
            } else {
                window.scrollTo(0, document.body.scrollHeight);
                await new Promise(r => setTimeout(r, 300));
                const newBtn = document.querySelector('#load_more_buttons') || document.querySelector('.load_more_buttons');
                if (!newBtn) break;
            }
        }
        if (progressToast?.hide) progressToast.hide();
        const finalCount = dataRows().length;
        toast(t('autoLoadingDone').replace('{count}', finalCount), 'success', 3000);
        console.log(`[SLC] autoLoadOldStyle: loaded ${finalCount} licenses.`);
    }

    // ==================== 绝版游戏检查 ====================
    // 懒加载：仅在用户点击按钮时才解析，避免阻塞启动
    let _delistedApps = null, _delistedRefreshed = false;
    // @resource 只随脚本更新刷新，绝版数据会滞后于仓库：
    // 运行时后台拉取一份写入 localStorage（1 天有效期），下次打开优先使用
    const DELISTED_URL = 'https://raw.githubusercontent.com/SmallFork/json/main/steam_delisted_apps.json';
    const DELISTED_CACHE_KEY = 'slc_delisted_cache';
    const DELISTED_CACHE_TS_KEY = 'slc_delisted_cache_ts';
    const DELISTED_TTL = 864e5;

    // 解析绝版 JSON，返回应用数组；格式非法或为空返回 null
    function parseDelistedRaw(text) {
        try {
            const db = JSON.parse(text || '{}');
            let rawApps = [];
            if (Array.isArray(db.data)) rawApps = db.data;
            else if (db.delisted && Array.isArray(db.delisted.apps)) rawApps = db.delisted.apps;
            return rawApps.length ? rawApps : null;
        } catch { return null; }
    }

    function getDelistedApps() {
        if (_delistedApps) return _delistedApps;
        let rawApps = null;
        // 优先运行时缓存（随仓库更新），无效再退回打包的 @resource
        try { rawApps = parseDelistedRaw(localStorage.getItem(DELISTED_CACHE_KEY)); } catch {}
        if (!rawApps) {
            try { rawApps = parseDelistedRaw(GM_getResourceText('delistedData')); }
            catch(e) { console.warn('[SLC] DELISTED_DB 加载失败:', e); }
        }
        _delistedApps = (rawApps || []).map(app => ({
            // appid 强制数字化：外部 JSON 数据不可信，防止拼入 onclick/URL 时注入
            appid: Number(app.appId || app.appid) || 0,
            name: app.name,
            type: app.delistType || app.type || 'Delisted',
            changed: app.delistedAt || app.changed,
            owners: app.ownerPercentage != null ? app.ownerPercentage + '%' : (app.owners || '-'),
            achievements: (app.achievementCount != null && app.achievementCount >= 0) ? app.achievementCount : (app.achievements > 0 ? app.achievements : null)
        }));
        refreshDelistedData();
        return _delistedApps;
    }

    // 后台刷新绝版数据：成功写入 localStorage，本次会话沿用已加载数据，下次打开生效
    function refreshDelistedData() {
        if (_delistedRefreshed) return;
        _delistedRefreshed = true;
        try {
            const ts = +localStorage.getItem(DELISTED_CACHE_TS_KEY) || 0;
            if (Date.now() - ts < DELISTED_TTL) return;
        } catch {}
        GM_xmlhttpRequest({
            method: 'GET', url: DELISTED_URL, timeout: 15000,
            onload(resp) {
                try {
                    if (resp.status !== 200 || !parseDelistedRaw(resp.responseText)) return;
                    localStorage.setItem(DELISTED_CACHE_KEY, resp.responseText);
                    localStorage.setItem(DELISTED_CACHE_TS_KEY, String(Date.now()));
                    console.log('[SLC] delisted data refreshed for next session');
                } catch (e) { console.warn('[SLC] delisted data refresh failed:', e); }
            }
        });
    }

    // 统一类型映射（消除 getDelistedTypeKey/getDelistedTypeLabel 中的重复映射）
    const _DELISTED_TYPE_MAP = {
        'Delisted':          { key: 'delisted',          labelKey: 'typeDelisted' },
        'Purchase disabled': { key: 'purchase_disabled', labelKey: 'typePurchaseDisabled' },
        'F2P (unavailable)': { key: 'f2p_unavailable',   labelKey: 'typeF2P' },
        'Retail only':       { key: 'retail_only',       labelKey: 'typeRetailOnly' },
        'Test app':          { key: 'test_app',          labelKey: 'typeTestApp' }
    };
    // 反向映射：key → 原始名
    const _KEY_TO_RAW = {};
    for (const [raw, v] of Object.entries(_DELISTED_TYPE_MAP)) _KEY_TO_RAW[v.key] = raw;

    function getDelistedTypeKey(type) {
        if (!type) return 'delisted';
        // 含下划线的视为已是 key：仅放行安全字符集，外部 JSON 的异常值回落到默认分类，
        // 防止其被拼进 class/data-type 属性时注入（与 appid 数字化同一威胁模型）
        if (type.includes('_')) return /^[a-z0-9_]+$/.test(type) ? type : 'delisted';
        return _DELISTED_TYPE_MAP[type]?.key || 'delisted';
    }
    function getDelistedTypeLabel(type) {
        if (!type) return t('typeDelisted');
        if (type.includes('_')) return t(_DELISTED_TYPE_MAP[_KEY_TO_RAW[type]]?.labelKey || 'typeDelisted');
        return t(_DELISTED_TYPE_MAP[type]?.labelKey || 'typeDelisted');
    }

    // 拥有状态辅助函数（消除 6 处重复表达式）
    const isOwned = (ids, app) => ids.has(Number(app.appid)) || ids.has(String(app.appid));

    // 类型颜色常量（模块级，避免每次渲染重建）
    const _TYPE_COLORS = { delisted:'#f44336', purchase_disabled:'#ff9800', f2p_unavailable:'#ce93d8', retail_only:'#64b5f6', test_app:'#26c6da' };

    const _dlst = { ownedIds: null, state: { search:'', typeFilter:'all', ownershipFilter:'all', page:1, pageSize:60, sortBy:'date', sortDir:'desc' } };

    // ===== 绝版海报加载（参考好友管理器：CDN 多路径回退 → appdetails API 兜底 → 成功持久化 + 失败负缓存 + 请求去重/限流）=====
    const DLST_CV_PATHS = [
        'https://cdn.akamai.steamstatic.com/steam/apps/{id}/header_292x136.jpg',
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{id}/header_292x136.jpg',
        'https://cdn.cloudflare.steamstatic.com/steam/apps/{id}/header.jpg',
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{id}/header.jpg'
    ];
    const DLST_CV_FAIL_TTL = 7 * 864e5; // 确定性失败负缓存 7 天（绝版/受限游戏 appdetails 必失败，避免每次渲染重试）
    const DLST_CV_TEMP_TTL = 10 * 60e3; // 瞬时失败（网络/超时/429）短 TTL，不写 7 天负缓存
    const DLST_CV_API_TIMEOUT = 12000; // appdetails 请求超时
    const DLST_CV_BROKEN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
    const _dlstCvGood = new Map();      // appid -> 已验证可用的封面 URL
    const _dlstCvFail = new Map();      // appid -> 确定性失败时间戳（7 天，持久化）
    const _dlstCvTemp = new Map();      // appid -> 瞬时失败时间戳（10 分钟，仅内存）
    const _dlstCvPending = new Map();   // appid -> 进行中的 API 请求（去重）
    let _dlstCvRestored = null;

    async function _cvDBSet(key, val) {
        try {
            const db = await openRowDB();
            const existing = await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_COVER_STORE, 'readonly');
                const rq = tx.objectStore(DB_COVER_STORE).get(key);
                rq.onsuccess = () => resolve(rq.result);
                rq.onerror = () => reject(rq.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
            if (existing === val) return; // 值未变化不写库
            await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_COVER_STORE, 'readwrite');
                tx.objectStore(DB_COVER_STORE).put(val, key);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
        } catch (e) { console.warn('[SLC] 封面缓存写入失败:', e); }
    }
    async function _cvDBDel(key) {
        try {
            const db = await openRowDB();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_COVER_STORE, 'readwrite');
                tx.objectStore(DB_COVER_STORE).delete(key);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
            });
        } catch (e) { console.warn('[SLC] 封面缓存删除失败:', e); }
    }

    // 启动恢复：g{appid} -> good，f{appid} -> 负缓存（TTL 内）
    function restoreDelistedCovers() {
        if (_dlstCvRestored) return _dlstCvRestored;
        _dlstCvRestored = (async () => {
            try {
                const db = await openRowDB();
                const tx = db.transaction(DB_COVER_STORE, 'readonly');
                const store = tx.objectStore(DB_COVER_STORE);
                const read = reqType => new Promise((res, rej) => {
                    const rq = store[reqType]();
                    rq.onsuccess = () => res(rq.result || []);
                    rq.onerror = () => rej(rq.error);
                    tx.addEventListener('abort', () => rej(tx.error || new Error('transaction aborted')));
                });
                const [keys, vals] = await Promise.all([read('getAllKeys'), read('getAll')]);
                const now = Date.now();
                keys.forEach((k, i) => {
                    if (typeof k !== 'string' || k.length < 2) return;
                    const appid = Number(k.slice(1));
                    if (!appid) return;
                    if (k[0] === 'g' && vals[i]) _dlstCvGood.set(appid, vals[i]);
                    else if (k[0] === 'f' && vals[i] && now - vals[i] < DLST_CV_FAIL_TTL) _dlstCvFail.set(appid, vals[i]);
                });
                if (_dlstCvGood.size) console.log(`[SLC] 绝版封面缓存已恢复 ${_dlstCvGood.size} 条`);
            } catch (e) { console.warn('[SLC] 封面缓存恢复失败:', e); }
        })();
        return _dlstCvRestored;
    }

    // appdetails 并发池（6 并发，防止一页 60 张图同时打 API 触发限流）
    let _dlstApiActive = 0;
    const _dlstApiQueue = [];
    function _dlstApiRun(task) {
        return new Promise(resolve => {
            _dlstApiQueue.push(() => Promise.resolve().then(task).then(resolve, resolve));
            _dlstApiDrain();
        });
    }
    function _dlstApiDrain() {
        while (_dlstApiActive < 6 && _dlstApiQueue.length) {
            _dlstApiActive++;
            _dlstApiQueue.shift()().finally(() => { _dlstApiActive--; _dlstApiDrain(); });
        }
    }

    function dlstFetchHeaderFromApi(appid) {
        if (_dlstCvPending.has(appid)) return _dlstCvPending.get(appid);
        const lang = locale === 'zh-CN' ? 'schinese' : (locale === 'zh-TW' ? 'tchinese' : 'english');
        const p = _dlstApiRun(() => {
            const ac = new AbortController();
            const timer = setTimeout(() => { try { ac.abort(); } catch (e) { /* ignore */ } }, DLST_CV_API_TIMEOUT);
            return fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=${lang}`, { signal: ac.signal })
                .then(r => {
                    if (r.status === 429 || r.status >= 500) throw Object.assign(new Error('transient ' + r.status), { transient: true });
                    if (!r.ok) throw Object.assign(new Error('http ' + r.status), { transient: true });
                    return r.json();
                })
                .then(json => {
                    const d = json && json[appid];
                    const url = (d && d.success && d.data && d.data.header_image) || '';
                    if (url) {
                        _dlstCvGood.set(appid, url); _dlstCvFail.delete(appid); _dlstCvTemp.delete(appid);
                        _cvDBSet('g' + appid, url);
                    } else if (d && d.success === false) {
                        // 确定性失败（HTTP 200 且 success:false）：写 7 天负缓存
                        const now = Date.now();
                        _dlstCvFail.set(appid, now); _dlstCvTemp.delete(appid);
                        _cvDBSet('f' + appid, now);
                    } else if (d && d.success) {
                        // HTTP 200、success:true 但无图：确定性失败
                        const now = Date.now();
                        _dlstCvFail.set(appid, now); _dlstCvTemp.delete(appid);
                        _cvDBSet('f' + appid, now);
                    } else {
                        // 响应异常（可能瞬时）：仅短 TTL，不写持久负缓存
                        _dlstCvTemp.set(appid, Date.now());
                    }
                    return url;
                })
                .catch(() => {
                    // 网络错误/超时/429 等瞬时失败：不写 7 天负缓存，仅内存短 TTL
                    _dlstCvTemp.set(appid, Date.now());
                    return '';
                })
                .finally(() => clearTimeout(timer));
        });
        _dlstCvPending.set(appid, p);
        p.finally(() => _dlstCvPending.delete(appid));
        return p;
    }

    // 为容器内所有封面骨架挂载加载链：缓存 → CDN 回退 → API 兜底 → broken 占位
    async function hydrateDelistedCovers(scope) {
        await restoreDelistedCovers();
        scope.querySelectorAll('.slc-dlst-cv:not([data-cv])').forEach(w => {
            w.dataset.cv = '1';
            const appid = Number(w.dataset.appid);
            const img = w.querySelector('img');
            if (!appid || !img) { _markCvBroken(w); return; }
            const markLoaded = url => {
                w.classList.add('loaded');
                if (url && _dlstCvGood.get(appid) !== url) { _dlstCvGood.set(appid, url); _cvDBSet('g' + appid, url); }
            };
            let idx = 0;
            const tryNext = () => {
                if (idx >= DLST_CV_PATHS.length) {
                    const failTs = _dlstCvFail.get(appid);
                    if (failTs && Date.now() - failTs < DLST_CV_FAIL_TTL) { _markCvBroken(w); return; }
                    const tempTs = _dlstCvTemp.get(appid);
                    if (tempTs && Date.now() - tempTs < DLST_CV_TEMP_TTL) { _markCvBroken(w); return; }
                    dlstFetchHeaderFromApi(appid).then(url => {
                        if (url) { img.onload = () => markLoaded(url); img.onerror = () => _markCvBroken(w); img.src = url; }
                        else _markCvBroken(w);
                    });
                    return;
                }
                const url = DLST_CV_PATHS[idx++].replace('{id}', appid);
                img.onload = () => markLoaded(url);
                img.onerror = tryNext;
                img.src = url;
            };
            const cached = _dlstCvGood.get(appid);
            if (cached) {
                // 已验证缓存 URL 加载失败：清除内存与 IndexedDB 记录并回退 CDN→API 链
                img.onload = () => markLoaded(cached);
                img.onerror = () => {
                    _dlstCvGood.delete(appid);
                    _cvDBDel('g' + appid);
                    tryNext();
                };
                img.src = cached;
                return;
            }
            tryNext();
        });
    }
    function _markCvBroken(w) {
        w.classList.add('broken');
        if (!w.querySelector('.slc-dlst-cv-broken')) {
            const d = document.createElement('div');
            d.className = 'slc-dlst-cv-broken';
            d.innerHTML = DLST_CV_BROKEN_SVG;
            w.appendChild(d);
        }
    }

    // 共享 DOM 解析缓存（消除 detectSteamId 等处的重复 getElementById）
    let _cachedAppConfig = null;
    function getAppConfig() {
        if (_cachedAppConfig) return _cachedAppConfig;
        try {
            const el = document.getElementById('application_config');
            if (el) {
                _cachedAppConfig = {
                    userinfo: JSON.parse(el.getAttribute('data-userinfo') || '{}'),
                    storeConfig: JSON.parse(el.getAttribute('data-store_user_config') || '{}')
                };
                return _cachedAppConfig;
            }
        } catch {}
        return null;
    }

    function detectSteamId() {
        try { if (unsafeWindow.g_steamID) return unsafeWindow.g_steamID; } catch {}
        const cfg = getAppConfig();
        if (cfg?.userinfo?.steamid) return String(cfg.userinfo.steamid);
        // 从页面内联脚本提取（兼容单双引号），避免序列化整个 documentElement.innerHTML
        for (const s of document.scripts) {
            const txt = s.textContent || '';
            if (!txt.includes('g_steamID')) continue;
            const m = txt.match(/g_steamID\s*=\s*['"](\d{17})['"]/);
            if (m) return m[1];
        }
        return '';
    }

    // ==================== /um/ 网关（商店同源，官方家庭管理页现行通道） ====================
    // 2026-12 Steam 改版后 webapi_token 已从全部页面移除，旧 Web API 鉴权链路整体废弃。
    // 本脚本运行于 store.steampowered.com，与 /um/ 同源，直接用页面原生 fetch（自动带
    // sec-fetch-site: same-origin 与登录 Cookie），无需任何令牌。字段定义来自 SteamKit proto。

    function umPageFetch(service, method, requestBytes) {
        const url = `/um/${service}/${method}/?input_protobuf_encoded=` + encodeURIComponent(btoa(String.fromCharCode.apply(null, requestBytes)));
        return fetch(url, { credentials: 'same-origin' }).then(r => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
        }).then(buf => new Uint8Array(buf));
    }

    const umPb = {
        varint(n, v) {
            const tag = [], out = [];
            let x = BigInt(n << 3);
            do { let b = Number(x & 0x7Fn); x >>= 7n; if (x > 0n) b |= 0x80; tag.push(b); } while (x > 0n);
            x = BigInt(v);
            do { let b = Number(x & 0x7Fn); x >>= 7n; if (x > 0n) b |= 0x80; out.push(b); } while (x > 0n);
            return [...tag, ...out];
        },
        fixed64(n, v) {
            const tag = [], out = [];
            let x = BigInt(n << 3 | 1);
            do { let b = Number(x & 0x7Fn); x >>= 7n; if (x > 0n) b |= 0x80; tag.push(b); } while (x > 0n);
            x = BigInt(v);
            for (let i = 0; i < 8; i++) { out.push(Number(x & 0xffn)); x >>= 8n; }
            return [...tag, ...out];
        }
    };
    // 通用 protobuf 解码：{ 字段号: [值...] }；变长/定长整数为 Number（超 2^53 降级为字符串），长度定界为 Uint8Array
    function umPbDecode(buf) {
        const out = {}; let i = 0;
        while (i < buf.length) {
            let field = 0, shift = 0, b;
            do { b = buf[i++]; field |= (b & 0x7f) << shift; shift += 7; } while (b & 0x80 && i < buf.length);
            const wt = field & 7; field >>= 3;
            let val;
            if (wt === 0) {
                let v = 0n, s = 0n;
                do { b = buf[i++]; v |= BigInt(b & 0x7f) << s; s += 7n; } while (b & 0x80 && i < buf.length);
                val = v <= 9007199254740991n ? Number(v) : v.toString();
            } else if (wt === 1) {
                let v = 0n;
                for (let k = 7; k >= 0; k--) v = (v << 8n) | BigInt(buf[i + k]);
                i += 8;
                val = v <= 9007199254740991n ? Number(v) : v.toString();
            } else if (wt === 2) {
                let len = 0, s2 = 0;
                do { b = buf[i++]; len |= (b & 0x7f) << s2; s2 += 7; } while (b & 0x80 && i < buf.length);
                val = buf.slice(i, i + len); i += len;
            } else if (wt === 5) { i += 4; continue; }
            else break;
            if (!out[field]) out[field] = [];
            out[field].push(val);
        }
        return out;
    }

    // 已拥有游戏 ID 持久化（localStorage，24h TTL + steamid 校验）：
    // 绝版检查每次打开页面都要重新拉一次游戏库，持久化后 24h 内秒开
    const OWNED_IDS_KEY = 'slc_owned_ids_cache';
    const OWNED_IDS_TS_KEY = 'slc_owned_ids_ts';
    function loadOwnedIdsCache(steamId) {
        try {
            const ts = +localStorage.getItem(OWNED_IDS_TS_KEY) || 0;
            if (Date.now() - ts > 24 * 3600e3) return null;
            const raw = JSON.parse(localStorage.getItem(OWNED_IDS_KEY) || 'null');
            if (!raw || raw.steamid !== String(steamId) || !Array.isArray(raw.appids)) return null;
            return new Set(raw.appids.filter(n => Number.isInteger(n) && n > 0));
        } catch (e) { return null; }
    }
    function saveOwnedIdsCache(steamId, ids) {
        try {
            localStorage.setItem(OWNED_IDS_KEY, JSON.stringify({ steamid: String(steamId), appids: [...ids] }));
            localStorage.setItem(OWNED_IDS_TS_KEY, String(Date.now()));
        } catch (e) { /* 配额满等写入失败不影响主流程 */ }
    }

    // 封装 GM_xmlhttpRequest 为 Promise
    function gmFetch(url, timeout = 15000) {
        return new Promise((res, rej) => {
            GM_xmlhttpRequest({
                method: 'GET', url, timeout,
                onload(r) {
                    try {
                        const text = r.responseText || '';
                        if (!text || text.trim().charAt(0) === '<') { rej(new Error('API 返回非 JSON')); return; }
                        res(JSON.parse(text));
                    } catch(e) { rej(e); }
                },
                onerror() { rej(new Error('网络错误')); },
                ontimeout() { rej(new Error('超时')); }
            });
        });
    }

    async function fetchOwnedAppIds() {
        const steamId = detectSteamId();
        if (!steamId) throw new Error('无法检测 SteamID');
        // 主路径：/um/Player/GetOwnedGames（商店同源 + 登录 Cookie，无需 access_token）
        // 请求编码与官方扩展实现逐字段一致：{1: steamid(varint), 2: include_appinfo, 3: include_played_free_games}
        // 注意 steamid 必须用 varint——用 fixed64 会因 wire type 不匹配被服务端丢弃整个字段
        // Response {1: game_count, 2: games[] {1: appid, 2: name, ...}}
        try {
            const buf = await umPageFetch('Player', 'GetOwnedGames',
                [...umPb.varint(1, BigInt(steamId)), ...umPb.varint(2, 1), ...umPb.varint(3, 1)]);
            const r = umPbDecode(buf);
            const ids = new Set((r[2] || []).map(sub => {
                const g = umPbDecode(sub);
                return g[1] ? Number(g[1][0]) : 0;
            }).filter(n => n > 0));
            if (ids.size > 0) {
                console.log(`[SLC] 绝版检查：/um/ 网关获取游戏库成功（${ids.size} 款）`);
                return ids;
            }
            // HTTP 200 但无 games 字段：响应可能是错误 protobuf 或 HTML，打印现场供诊断
            console.warn(`[SLC] /um/ 响应无 games 字段（field1=${r[1] ?? '无'}，头部字节=${[...buf.slice(0, 24)].map(b => b.toString(16).padStart(2, '0')).join(' ')}）`);
        } catch (e) {
            console.warn('[SLC] /um GetOwnedGames 获取失败:', e);
        }
        // 兜底1：从已加载的许可表行提取 appid（页面内 /app/ 链接，零网络请求）；表格不可用时扫描全文档
        try {
            const ids = new Set();
            const harvest = (root) => {
                root.querySelectorAll('a[href*="/app/"]').forEach(a => {
                    const m = (a.getAttribute('href') || '').match(/\/app\/(\d+)/);
                    const n = m ? Number(m[1]) : 0;
                    if (n > 0) ids.add(n);
                });
            };
            const rows = dataRows();
            if (rows.length) rows.forEach(row => harvest(row));
            else harvest(document.body);
            if (ids.size > 0) {
                console.log(`[SLC] 绝版检查：从许可表提取游戏库（${ids.size} 款）`);
                return ids;
            }
        } catch (e) {
            console.warn('[SLC] 许可表 appid 提取失败:', e);
        }
        // 兜底2：账户页旧接口（game_ids 形如 "app/570"）
        try {
            const data = await gmFetch(`https://store.steampowered.com/account/get_owned_games/?steamid=${steamId}&l=english`);
            const ids0 = data?.game_ids || data?.data?.game_ids || [];
            const ids = new Set(ids0.map(s => parseInt(String(s).replace(/^app\//, ''), 10)).filter(n => n > 0));
            if (ids.size > 0) return ids;
        } catch (e) {
            console.warn('[SLC] get_owned_games 兜底获取失败:', e);
        }
        throw new Error('无法获取游戏库，请确保已登录 Steam');
    }

    function getFilteredDelistedApps(allApps, ds, ownedIds) {
        let apps = allApps;
        if (ds.typeFilter !== 'all') apps = apps.filter(a => getDelistedTypeKey(a.type) === ds.typeFilter);
        if (ds.ownershipFilter === 'owned') apps = apps.filter(a => isOwned(ownedIds, a));
        else if (ds.ownershipFilter === 'missing') apps = apps.filter(a => !isOwned(ownedIds, a));
        if (ds.search) {
            const q = ds.search.toLowerCase();
            apps = apps.filter(a => (a.name||'').toLowerCase().includes(q) || String(a.appid).includes(q));
        }
        // 排序
        const dir = ds.sortDir === 'asc' ? 1 : -1;
        apps = [...apps].sort((a, b) => {
            if (ds.sortBy === 'name') {
                return dir * (a.name || '').localeCompare(b.name || '', 'zh-CN');
            } else if (ds.sortBy === 'date') {
                const da = a.changed || '', db = b.changed || '';
                return dir * da.localeCompare(db);
            } else if (ds.sortBy === 'rarity') {
                const pa = parseFloat(a.owners) || 0, pb = parseFloat(b.owners) || 0;
                return dir * (pa - pb);
            }
            return 0;
        });
        return apps;
    }

    function renderDelistedContent(bodyEl, allApps, ownedIds) {
        const ds = _dlst.state;
        const apps = getFilteredDelistedApps(allApps, ds, ownedIds);
        const totalDelisted = allApps.length;

        // Type distribution + 拥有统计（单次遍历）
        const typeCounts = {}, typeOwned = {};
        allApps.forEach(app => {
            const key = getDelistedTypeKey(app.type);
            typeCounts[key] = (typeCounts[key] || 0) + 1;
            if (isOwned(ownedIds, app)) typeOwned[key] = (typeOwned[key] || 0) + 1;
        });
        const ownedDelisted = Object.values(typeOwned).reduce((s, v) => s + v, 0);
        const missingDelisted = totalDelisted - ownedDelisted;
        const delistedPct = totalDelisted > 0 ? (ownedDelisted / totalDelisted * 100).toFixed(3) : '0.000';

        let html = '';

        // 固定头部区域：进度条 + （KPI 左 | 分界线 | 类型筛选 右）+ 搜索/排序/分页
        html += '<div class="slc-delisted-header">';
        // 1. 进度条（置于卡片上方）
        html += `<div class="slc-delisted-progress"><div class="slc-delisted-progress-fill" style="width:${delistedPct}%"></div></div>`;

        // 2. 左侧 KPI 卡片（2×2）| 中间分界线 | 右侧类型筛选按钮（3×2）
        const ofAll = ds.ownershipFilter === 'all';
        const ofOwned = ds.ownershipFilter === 'owned';
        const ofMissing = ds.ownershipFilter === 'missing';
        const totalPages = Math.max(1, Math.ceil(apps.length / ds.pageSize));
        if (ds.page > totalPages) ds.page = totalPages;
        // 固定 6 个按钮（全部+5 类型），保证 3×2 网格稳定
        const typeKeys = Object.keys(_KEY_TO_RAW);
        const typeButtons = [
            { key:'all', label: t('all'), color:'#66c0f4', count: totalDelisted, owned: ownedDelisted },
            ...typeKeys.map(key => ({
                key,
                label: getDelistedTypeLabel(key),
                color: _TYPE_COLORS[key] || '#8f98a0',
                count: typeCounts[key] || 0,
                owned: typeOwned[key] || 0
            }))
        ];
        html += `<div class="slc-delisted-top">
            <div class="slc-delisted-kpi-grid">
                <div class="slc-delisted-kpi-card${ofAll ? ' active' : ''}" data-ownership="all" style="border-color:rgba(244,67,54,.35)"><div class="slc-delisted-kpi-value" style="color:#f44336">${totalDelisted.toLocaleString()}</div><div class="slc-delisted-kpi-label">${t('delistedTotal')}</div></div>
                <div class="slc-delisted-kpi-card${ofOwned ? ' active' : ''}" data-ownership="owned" style="border-color:rgba(34,197,94,.35)"><div class="slc-delisted-kpi-value" style="color:#22c55e">${ownedDelisted.toLocaleString()}</div><div class="slc-delisted-kpi-label">${t('delistedOwned')}</div></div>
                <div class="slc-delisted-kpi-card${ofMissing ? ' active' : ''}" data-ownership="missing" style="border-color:rgba(255,152,0,.35)"><div class="slc-delisted-kpi-value" style="color:#ff9800">${missingDelisted.toLocaleString()}</div><div class="slc-delisted-kpi-label">${t('delistedMissing')}</div></div>
                <div class="slc-delisted-kpi-card"><div class="slc-delisted-kpi-value">${delistedPct}%</div><div class="slc-delisted-kpi-label">${t('delistedOwnership')}</div></div>
            </div>
            <div class="slc-delisted-divider"></div>
            <div class="slc-delisted-type-grid">${typeButtons.map(tb =>
                `<button class="slc-delisted-type-btn${ds.typeFilter === tb.key ? ' active' : ''}" data-type="${tb.key}" data-color="${tb.color}" style="background:${ds.typeFilter === tb.key ? tb.color+'33' : 'rgba(255,255,255,.05)'};color:${ds.typeFilter === tb.key ? tb.color : '#94a3b8'};border:1px solid ${ds.typeFilter === tb.key ? tb.color+'66' : 'rgba(255,255,255,.1)'};font-weight:${ds.typeFilter === tb.key ? '700' : '500'};box-shadow:${ds.typeFilter === tb.key ? '0 2px 6px rgba(0,0,0,.3)' : 'none'}" title="${escHtml(tb.label)}: ${tb.owned}/${tb.count}">${escHtml(tb.label)}: ${tb.owned}/${tb.count}</button>`
            ).join('')}</div>
        </div>`;

        // 3. Toolbar: 搜索 + 排序 + 分页
        const sortIcon = ds.sortDir === 'asc' ? '↑' : '↓';
        html += `<div class="slc-delisted-toolbar">
            <input type="text" id="slc-dlst-search" placeholder="${t('delistedSearch')}" value="${escHtml(ds.search)}">
            <div class="slc-dlst-sort-group">
                <button class="slc-dlst-sort-btn${ds.sortBy === 'date' ? ' active' : ''}" data-sort="date">${t('delistedDate')}${ds.sortBy === 'date' ? ' '+sortIcon : ''}</button>
                <button class="slc-dlst-sort-btn${ds.sortBy === 'name' ? ' active' : ''}" data-sort="name">${t('delistedCardName')}${ds.sortBy === 'name' ? ' '+sortIcon : ''}</button>
                <button class="slc-dlst-sort-btn${ds.sortBy === 'rarity' ? ' active' : ''}" data-sort="rarity">${t('delistedOwners')}${ds.sortBy === 'rarity' ? ' '+sortIcon : ''}</button>
            </div>
            <div class="slc-delisted-pagination" style="margin-left:auto">
                <button id="slc-dlst-prev" ${ds.page <= 1 ? 'disabled' : ''}>${t('prev')}</button>
                <span class="page-info">${ds.page}/${totalPages} (${apps.length})</span>
                <button id="slc-dlst-next" ${ds.page >= totalPages ? 'disabled' : ''}>${t('next')}</button>
            </div>
        </div>`;
        html += '</div>'; // end header

        // 可滚动内容区域
        html += '<div class="slc-delisted-scroll">' + buildDelistedScroll(apps, ds, ownedIds) + '</div>';

        bodyEl.innerHTML = html;
        hydrateDelistedCovers(bodyEl);

        // Event bindings
        const searchEl = bodyEl.querySelector('#slc-dlst-search');
        if (searchEl) {
            let searchTimer;
            searchEl.addEventListener('input', e => {
                ds.search = e.target.value;
                ds.page = 1;
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => updateDelistedScroll(bodyEl, allApps, ownedIds), 200);
            });
        }
        // 事件委托：统一处理所有点击事件
        // bodyEl 跨多次打开复用，只绑定一次；数据经全局取值（getDelistedApps/_dlst），不捕获本次渲染的闭包变量
        if (!bodyEl._dlstClickBound) {
            bodyEl._dlstClickBound = true;
            bodyEl.addEventListener('click', e => {
                const ds = _dlst.state;
                const refresh = () => updateDelistedScroll(bodyEl, getDelistedApps(), _dlst.ownedIds);
                const cardEl = e.target.closest('.slc-delisted-card');
                if (cardEl && bodyEl.contains(cardEl)) {
                    const appid = Number(cardEl.dataset.appid);
                    if (appid > 0) window.open(`https://steamdb.info/app/${appid}/`, '_blank', 'noopener');
                    return;
                }
                const target = e.target.closest('[data-ownership], .slc-delisted-type-btn, .slc-dlst-sort-btn, #slc-dlst-prev, #slc-dlst-next');
                if (!target || !bodyEl.contains(target)) return;
                // KPI 卡片：拥有状态筛选
                if (target.dataset.ownership) {
                    ds.ownershipFilter = target.dataset.ownership;
                    ds.page = 1;
                    refresh();
                    return;
                }
                // 类型筛选按钮
                if (target.classList.contains('slc-delisted-type-btn')) {
                    ds.typeFilter = target.dataset.type;
                    ds.page = 1;
                    bodyEl.querySelectorAll('.slc-delisted-type-btn').forEach(b => {
                        const c = b.dataset.color;
                        const isActive = b.dataset.type === ds.typeFilter;
                        b.classList.toggle('active', isActive);
                        b.style.background = isActive ? c+'33' : 'rgba(255,255,255,.05)';
                        b.style.color = isActive ? c : '#94a3b8';
                        b.style.border = `1px solid ${isActive ? c+'66' : 'rgba(255,255,255,.1)'}`;
                        b.style.fontWeight = isActive ? '700' : '500';
                        b.style.boxShadow = isActive ? '0 2px 6px rgba(0,0,0,.3)' : 'none';
                    });
                    refresh();
                    return;
                }
                // 分页按钮（走事件委托，首次渲染即可用；refresh 内部会校正越界页码）
                if (target.id === 'slc-dlst-prev') { ds.page = Math.max(1, ds.page - 1); refresh(); return; }
                if (target.id === 'slc-dlst-next') { ds.page++; refresh(); return; }
                // 排序按钮
                if (target.classList.contains('slc-dlst-sort-btn')) {
                    const sortBy = target.dataset.sort;
                    if (ds.sortBy === sortBy) {
                        ds.sortDir = ds.sortDir === 'asc' ? 'desc' : 'asc';
                    } else {
                        ds.sortBy = sortBy;
                        ds.sortDir = 'asc';
                    }
                    ds.page = 1;
                    refresh();
                }
            });
        }
        // KPI 卡片鼠标样式
        bodyEl.querySelectorAll('.slc-delisted-kpi-card[data-ownership]').forEach(card => { card.style.cursor = 'pointer'; });
    }

    // 构建游戏元数据 HTML（卡片/列表共用）
    function buildDelistedMeta(app, typeKey) {
        return `<span class="slc-delisted-badge type-${typeKey}">${getDelistedTypeLabel(app.type)}</span>
            <span class="slc-delisted-card-owners">${escHtml(app.owners || '-')}</span>
            ${app.changed ? `<span style="font-size:10px;color:#64748b">${escHtml(app.changed)}</span>` : ''}
            ${app.achievements ? `<span class="slc-delisted-card-achievements">🏆 ${escHtml(String(app.achievements))}</span>` : ''}`;
    }

    function buildDelistedScroll(apps, ds, ownedIds) {
        const totalPages = Math.max(1, Math.ceil(apps.length / ds.pageSize));
        if (ds.page > totalPages) ds.page = totalPages;
        const start = (ds.page - 1) * ds.pageSize;
        const pageApps = apps.slice(start, start + ds.pageSize);
        // 海报卡片视图：封面骨架（hydrateDelistedCovers 挂载 CDN 回退链+API 兜底） + 名称 + 元数据
        return `<div class="slc-delisted-grid">${pageApps.map(app => {
            const owned = isOwned(ownedIds, app);
            const typeKey = getDelistedTypeKey(app.type);
            return `<div class="slc-delisted-card${owned ? '' : ' missing'}" data-appid="${app.appid}">
                <div class="slc-dlst-cv" data-appid="${app.appid}"><img alt="" loading="lazy"></div>
                <div class="slc-delisted-card-body">
                    <div class="slc-delisted-card-name" title="${escHtml(app.name || '')}">${escHtml(app.name || 'AppID: '+app.appid)}</div>
                    <div class="slc-delisted-card-meta">${buildDelistedMeta(app, typeKey)}</div>
                </div>
            </div>`;
        }).join('')}</div>`;
    }

    // ===== 统计视图（点击"绝版拥有率"卡片进入）：下架月份热力图 + 年份柱状图 + 类别扇形图 =====
    function buildDelistedStatsHtml(allApps) {
        const ym = new Map(), yc = new Map(), tc = {}, ytc = new Map();
        let noDate = 0;
        allApps.forEach(a => {
            const tk = getDelistedTypeKey(a.type);
            tc[tk] = (tc[tk] || 0) + 1;
            const m = /^(\d{4})-(\d{2})/.exec(a.changed || '');
            if (!m) { noDate++; return; }
            const k = m[1] + '-' + m[2];
            ym.set(k, (ym.get(k) || 0) + 1);
            yc.set(m[1], (yc.get(m[1]) || 0) + 1);
            const per = ytc.get(m[1]) || {};
            per[tk] = (per[tk] || 0) + 1;
            ytc.set(m[1], per);
        });
        const dated = allApps.length - noDate;
        const years = [...yc.keys()].sort();
        const nodataHtml = `<div class="slc-dlst-nodata">${t('delistedNoDate')}</div>`;

        // ---- 1. 下架月份热力图（行=年，列=1-12月，色深=数量）----
        let heatHtml;
        if (dated) {
            const maxM = Math.max(...ym.values());
            const heatColor = n => {
                if (!n) return 'rgba(255,255,255,.04)';
                const r = n / maxM;
                if (r <= .25) return 'rgba(102,192,244,.25)';
                if (r <= .5) return 'rgba(102,192,244,.45)';
                if (r <= .75) return 'rgba(102,192,244,.7)';
                return '#66c0f4';
            };
            const mm = i => String(i + 1).padStart(2, '0');
            const head = '<span></span>' + Array.from({ length: 12 }, (_, i) => `<span class="slc-dlst-heat-m">${i + 1}</span>`).join('');
            const rows = years.map(y =>
                `<span class="slc-dlst-heat-y">${y}</span>` +
                Array.from({ length: 12 }, (_, i) => {
                    const n = ym.get(y + '-' + mm(i)) || 0;
                    return `<span class="slc-dlst-hc" style="background:${heatColor(n)}" title="${y}-${mm(i)} · ${n}"></span>`;
                }).join('')
            ).join('');
            heatHtml = `<div class="slc-dlst-heat">${head}${rows}</div>
            <div class="slc-dlst-heat-legend"><span>0</span>${['rgba(255,255,255,.04)','rgba(102,192,244,.25)','rgba(102,192,244,.45)','rgba(102,192,244,.7)','#66c0f4'].map(c => `<span style="background:${c}"></span>`).join('')}<span>${maxM}</span></div>`;
        } else heatHtml = nodataHtml;

        // ---- 2. 下架年份堆叠柱状图（按类别分色，与扇形图一致）----
        let barHtml;
        if (dated) {
            const maxY = Math.max(...yc.values());
            barHtml = `<div class="slc-dlst-bc">${years.map(y => {
                const n = yc.get(y);
                const per = ytc.get(y) || {};
                const used = Object.keys(_KEY_TO_RAW).filter(tk => per[tk]);
                const segs = used.map((tk, i) => {
                    const r = used.length === 1 ? '3px' : (i === 0 ? '3px 3px 0 0' : i === used.length - 1 ? '0 0 3px 3px' : '0');
                    return `<i style="height:${(per[tk] / maxY * 100).toFixed(2)}%;background:${_TYPE_COLORS[tk]};border-radius:${r}" title="${escHtml(getDelistedTypeLabel(tk))} · ${per[tk]}"></i>`;
                }).join('');
                return `<div class="slc-dlst-bc-col" title="${y} · ${n}">
                    <span class="slc-dlst-bc-v">${n}</span>
                    ${segs}
                    <span class="slc-dlst-bc-y">${y.slice(2)}</span>
                </div>`;
            }).join('')}</div>`;
        } else barHtml = nodataHtml;

        // ---- 3. 类别扇形图（5 种绝版类型分布）----
        const entries = Object.keys(_KEY_TO_RAW).map(k => ({ k, n: tc[k] || 0 })).filter(e => e.n);
        const total = entries.reduce((s, e) => s + e.n, 0) || 1;
        const R = 40, CIRC = 2 * Math.PI * R;
        let acc = 0;
        const segs = entries.map(e => {
            const len = e.n / total * CIRC;
            const gap = len > 8 ? 2 : 0;
            const seg = `<circle r="${R}" cx="55" cy="55" fill="none" stroke="${_TYPE_COLORS[e.k]}" stroke-width="15" stroke-dasharray="${Math.max(len - gap, .5)} ${CIRC - Math.max(len - gap, .5)}" stroke-dashoffset="${-acc}" class="slc-dlst-pie-seg"><title>${escHtml(getDelistedTypeLabel(e.k))} · ${e.n} (${(e.n / total * 100).toFixed(1)}%)</title></circle>`;
            acc += len;
            return seg;
        }).join('');
        const pieHtml = `<div class="slc-dlst-pie-wrap">
            <svg viewBox="0 0 110 110" class="slc-dlst-pie-svg"><g transform="rotate(-90 55 55)">${segs}</g><text x="55" y="52" text-anchor="middle" class="slc-dlst-pie-num">${allApps.length}</text><text x="55" y="66" text-anchor="middle" class="slc-dlst-pie-cap">${t('delistedTotal')}</text></svg>
            <div class="slc-dlst-pie-legend">${entries.map(e => `<div class="slc-dlst-pie-li"><span class="slc-dlst-pie-dot" style="background:${_TYPE_COLORS[e.k]}"></span><span class="slc-dlst-pie-name">${escHtml(getDelistedTypeLabel(e.k))}</span><span class="slc-dlst-pie-n">${e.n}<em>${(e.n / total * 100).toFixed(0)}%</em></span></div>`).join('')}</div>
        </div>`;

        return `<div class="slc-dlst-stats">
            <div class="slc-dlst-stats-sub">${dated}/${allApps.length} · ${t('delistedNoDate')}: ${noDate}</div>
            <div class="slc-dlst-stats-grid">
                <div class="slc-dlst-stats-card heat-card"><h4>${t('delistedStatsHeat')}</h4>${heatHtml}</div>
                <div class="slc-dlst-stats-card"><h4>${t('delistedStatsBar')}</h4>${barHtml}</div>
                <div class="slc-dlst-stats-card"><h4>${t('delistedStatsPie')}</h4>${pieHtml}</div>
            </div>
        </div>`;
    }

    // 仅更新滚动区域（不重建头部，避免搜索框闪烁）
    function updateDelistedScroll(bodyEl, allApps, ownedIds) {
        const ds = _dlst.state;
        const apps = getFilteredDelistedApps(allApps, ds, ownedIds);
        const totalPages = Math.max(1, Math.ceil(apps.length / ds.pageSize));
        if (ds.page > totalPages) ds.page = totalPages;
        const scrollEl = bodyEl.querySelector('.slc-delisted-scroll');
        if (scrollEl) { scrollEl.innerHTML = buildDelistedScroll(apps, ds, ownedIds); hydrateDelistedCovers(scrollEl); }
        // 更新分页按钮状态
        const prevBtn = bodyEl.querySelector('#slc-dlst-prev');
        const nextBtn = bodyEl.querySelector('#slc-dlst-next');
        const pageInfo = bodyEl.querySelector('.slc-delisted-pagination .page-info');
        if (prevBtn) prevBtn.disabled = ds.page <= 1;
        if (nextBtn) nextBtn.disabled = ds.page >= totalPages;
        if (pageInfo) pageInfo.textContent = `${ds.page}/${totalPages} (${apps.length})`;
        // 分页按钮点击统一由 bodyEl 上的事件委托处理（首次渲染即可用，也避免与委托重复触发）
        // 更新排序按钮高亮和箭头
        const sortIcon = ds.sortDir === 'asc' ? '↑' : '↓';
        const sortLabels = { name: t('delistedCardName'), date: t('delistedDate'), rarity: t('delistedOwners') };
        bodyEl.querySelectorAll('.slc-dlst-sort-btn').forEach(btn => {
            const sortBy = btn.dataset.sort;
            const isActive = sortBy === ds.sortBy;
            btn.classList.toggle('active', isActive);
            btn.textContent = sortLabels[sortBy] + (isActive ? ' ' + sortIcon : '');
        });
        // 更新 KPI 卡片高亮
        bodyEl.querySelectorAll('.slc-delisted-kpi-card[data-ownership]').forEach(card => {
            card.classList.toggle('active', card.dataset.ownership === ds.ownershipFilter);
        });
    }

    async function showDelisted() {
        const allApps = getDelistedApps();
        if (!allApps.length) { toast(t('delistedNoData'), 'error'); return; }

        let refs = ui.delistedRefs;
        if (!refs) {
            refs = ui.delistedRefs = createChartModal('delisted', t('delistedTitle'), '#f44336', 'dataNote');
        }
        const { modal, bodyEl } = refs;
        hideAllModals();

        if (_dlst.ownedIds) {
            renderDelistedContent(bodyEl, allApps, _dlst.ownedIds);
            modal.classList.add('visible');
            return;
        }

        // 持久化缓存命中（24h 内 + 同账号）→ 秒开，不发请求
        const cached = loadOwnedIdsCache(detectSteamId());
        if (cached && cached.size > 0) {
            _dlst.ownedIds = cached;
            renderDelistedContent(bodyEl, allApps, cached);
            modal.classList.add('visible');
            return;
        }

        // Loading state
        bodyEl.innerHTML = `<div class="slc-delisted-loading"><div class="spinner"></div><div>${t('delistedFetching')}</div></div>`;
        modal.classList.add('visible');

        try {
            _dlst.ownedIds = await fetchOwnedAppIds();
            saveOwnedIdsCache(detectSteamId(), _dlst.ownedIds);
            toast(t('delistedLoaded') + ` (${_dlst.ownedIds.size})`, 'success');
            renderDelistedContent(bodyEl, allApps, _dlst.ownedIds);
        } catch(e) {
            console.error('[SLC] 获取游戏库失败:', e);
            bodyEl.innerHTML = `<div class="slc-delisted-loading" style="color:#f44336">${escHtml(t('delistedFetchFail'))}: ${escHtml(e && e.message || String(e))}</div>`;
        }
    }

    // 绝版分析面板：下架月份热力图 / 年份柱状图 / 类别扇形图（只需绝版数据，无需游戏库）
    function showDelistedStats() {
        const allApps = getDelistedApps();
        if (!allApps.length) { toast(t('delistedNoData'), 'error'); return; }
        let refs = ui.delistedStatsRefs;
        if (!refs) {
            refs = ui.delistedStatsRefs = createChartModal('delistedStats', t('delistedStatsTitle'), '#66c0f4', 'dataNote');
        }
        const { modal, bodyEl } = refs;
        hideAllModals();
        bodyEl.innerHTML = buildDelistedStatsHtml(allApps);
        modal.classList.add('visible');
    }

    // ==================== 初始化 ====================
    // 防重入标记
    let _initialized = false;
    async function init(){
        if (_initialized) return;
        _initialized = true;
        locale=detectLang();
        console.log(`Steam License Classifier v${VER} | lang: ${locale}`);
        injectCSS('steam-license-styles', CSS_CRITICAL);
        updateTitle();addBreadcrumb();
        setTimeout(() => injectCSS('steam-license-styles-deferred', CSS_DEFERRED), 0);
        try{
            await waitEl(`${SEL.tb} tr td`);
            // 先显示主面板（含筛选按钮、搜索框等），用户立即可见
            addFilterBtns();
            // 再异步加载剩余页面，加载期间统计数字实时更新
            await autoLoadAllPages();
            // 加载完成后做最终分页渲染
            invalidateDataRows();
            state.isProcessing = true;
            try { markRows(); recalc(); lockWidths(); applyPage(); } finally { state.isProcessing = false; }
        }
        catch(err){console.warn('Steam License Classifier init failed:',err.message);}
        finally{state.isLoading=false;} // 确保无论如何都重置加载状态
    }

    if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',function onReady(){document.removeEventListener('DOMContentLoaded',onReady);init();});}
    else init();

    // BFCache 支持：页面恢复时重新初始化
    window.addEventListener('pageshow',e=>{if(e.persisted){_initialized=false;init();}});
    window.addEventListener('pagehide',e=>{
        if(!e.persisted){
            try{state.abortFetch?.();}catch(err){/* ignore */}
            disposers.forEach(d=>d());disposers.length=0;
            state.obs?.disconnect();state.obs=null;
            state.thObs?.disconnect();state.thObs=null;clearTimeout(state.thObsTimer);state.thObsTimer=null;
            clearTimeout(state.timers.search);clearTimeout(state.timers.obs);
        }
    });

    // ==================== ESC 关闭弹窗 ====================
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape')return;
        // 确认弹窗打开时交给其自身的 ESC 处理，避免连带关闭底层的分析/激活窗口
        if(document.querySelector('.slc-confirm-modal'))return;
        const tgt=e.target;
        // e.target 可能是 document（没有 matches 方法），先确认是元素节点
        if(tgt&&tgt.nodeType===1&&tgt.matches('input,select,textarea')){tgt.blur();return;}
        hideAllModals();
    });

    // ==================== 变动观察器 ====================
    function startObs(){
        if(state.obs){state.obs.disconnect();state.obs=null;}
        clearTimeout(state.timers.obs);state.timers.obs=null;
        const tb=getTb();if(!tb)return;
        state.obs=new MutationObserver(muts=>{
            const hasNew=muts.some(m=>Array.from(m.addedNodes).some(n=>n.nodeType===1&&n.nodeName==='TR'));
            if(hasNew){clearTimeout(state.timers.obs);state.timers.obs=setTimeout(()=>{
                if(state.isProcessing||state.isLoading)return; // 加载期间由 ingestRows 增量统计接管
                invalidateDataRows();
                markRows();recalc();lockWidths();applyPage();
            },CFG.OBS_DEBOUNCE);}
        });
        state.obs.observe(tb,{childList:true});
        disposers.push(()=>{state.obs?.disconnect();state.obs=null;clearTimeout(state.timers.obs);state.timers.obs=null;});
    }
})();
