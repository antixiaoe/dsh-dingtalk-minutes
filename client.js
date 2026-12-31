window.__ModuleLoader__.load({
  id: 'dsh-dingtalk-minutes',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NAMESPACE = 'dingtalk.minutes';
    const CURRENT_VERSION = '0.4.4';
    const PAGE_SIZE = 25;
    const POLL_MS = 15000;

    const dictionaries = {
      zh: {
        'title': '钉钉听记',
        'subtitle': '同步到本机的录音、转写与 AI 纪要',
        'sidebarLabel': '钉钉听记',
        'syncNow': '立即同步',
        'syncing': '正在同步',
        'syncProgress': '同步进行中，仍可浏览已同步记录。',
        'refresh': '刷新',
        'refreshing': '正在刷新',
        'settings': '设置',
        'dateRange': '时间范围',
        'rangeToday': '今天',
        'range7d': '近 7 天',
        'range30d': '近 30 天（默认）',
        'rangeStart': '开始日期',
        'rangeEnd': '结束日期',
        'rangeClose': '关闭日期选择',
        'previousMonth': '上个月',
        'nextMonth': '下个月',
        'applyRange': '应用日期范围',
        'rangeIncomplete': '请选择起止日期',
        'weekdays': ['一', '二', '三', '四', '五', '六', '日'],
        'updateAvailable': '发现新版本',
        'closeSettings': '收起连接卡片',
        'settingsTitle': '连接个人钉钉',
        'settingsDescription': '使用个人钉钉账号扫码授权，即可将听记同步到本机。',
        'connectDingTalk': '连接钉钉',
        'reloginDingTalk': '重新登录钉钉',
        'startingLogin': '正在发起登录',
        'waitingForQr': '请使用钉钉扫描二维码完成登录。',
        'validatingLogin': '正在验证登录状态…',
        'cancelLogin': '取消登录',
        'cancellingLogin': '正在取消',
        'disconnectDingTalk': '断开连接',
        'disconnecting': '正在断开',
        'loginCancelled': '登录已取消，可重新发起。',
        'loginReady': '个人钉钉已连接。',
        'connectionError': '钉钉连接失败',
        'authMissing': '尚未连接个人钉钉账号。',
        'authValid': '个人钉钉账号已连接。',
        'authExpired': '登录已过期，请重新登录。',
        'authError': '钉钉连接异常。',
        'authExpiresAt': '登录有效期至',
        'authCheckedAt': '最近检查',
        'noticeDisconnected': '已断开个人钉钉连接，本地档案仍可浏览。',
        'dataDir': '本机数据目录',
        'automaticSync': '后台自动同步间隔',
        'automaticSyncDisabled': '后台自动同步已关闭',
        'minutesShort': '分钟',
        'statsAll': '全部',
        'statsAudio': '已存音频',
        'statsTranscript': '已有转写',
        'statsSummary': '已有总结',
        'statsDuration': '总时长',
        'hoursShort': '小时',
        'minutesUnit': '分钟',
        'secondsShort': '秒',
        'searchLabel': '全文搜索',
        'searchPlaceholder': '搜索标题、备注、标签、转写或总结',
        'categoryLabel': '分类',
        'allCategories': '全部分类',
        'monthLabel': '月份',
        'allMonths': '全部月份',
        'clearFilters': '清除筛选',
        'recordsTitle': '听记记录',
        'recordCount': '条记录',
        'previousPage': '上一页',
        'nextPage': '下一页',
        'pageStatus': '分页',
        'loading': '正在加载听记…',
        'loadingDetail': '正在加载听记详情…',
        'retry': '重试',
        'dismiss': '关闭提示',
        'emptyTitle': '还没有同步到本机的听记',
        'emptyDescription': '连接个人钉钉并点击“立即同步”，录音、转写与 AI 纪要会显示在这里。',
        'noResultsTitle': '没有匹配的听记',
        'noResultsDescription': '请调整搜索词、分类或月份筛选。',
        'selectTitle': '选择一条听记',
        'selectDescription': '从左侧列表选择记录，查看本地音频、转写和 AI 总结。',
        'untitled': '未命名听记',
        'uncategorized': '未分类',
        'audioReady': '音频已存',
        'audioMissing': '无音频',
        'audioWhitelist': '音频权限受限',
        'transcriptReady': '完整转写',
        'transcriptSummaryOnly': '转写概要',
        'transcriptNone': '无转写',
        'summaryReady': '总结已存',
        'summaryNone': '无总结',
        'syncError': '同步异常',
        'lastSync': '上次同步完成',
        'lastSyncNever': '尚未完成同步',
        'lastSyncError': '上次同步错误',
        'capabilityTranscriptUnavailable': '当前服务不提供完整 ASR 转写。转写概要仅是摘要，界面不会将它当作完整逐字稿。',
        'capabilitySummaryUnavailable': '当前设备或服务不提供 AI 总结，已有其他内容仍可正常查看。',
        'audioSection': '本地音频',
        'audioUnavailable': '记录显示已有音频，但暂时未提供可播放的本地地址。请刷新或重新同步后重试。',
        'audioMissingDefault': '尚无本地音频。',
        'audioPending': '音频尚未同步完成，可稍后刷新或再次同步。',
        'audioFailed': '音频同步失败，请查看同步错误并重试。',
        'audioNeedsWhitelist': '音频下载权限或组织白名单未满足，当前无法下载。',
        'tabSummary': 'AI 总结原文',
        'tabChapters': '章节',
        'chaptersMissing': '暂无章节。钉钉生成章节后，下次同步会显示在这里。',
        'tabTranscript': '完整 ASR',
        'tabTranscriptSummary': '转写概要',
        'summaryMissing': '暂无 AI 总结。',
        'summaryPending': 'AI 总结尚未生成或同步，可稍后刷新查看。',
        'summaryFailed': 'AI 总结同步失败，请查看同步错误并重试。',
        'summaryUnavailable': '当前设备或服务不支持 AI 总结。',
        'transcriptMissing': '暂无完整 ASR 逐字稿。',
        'transcriptPending': '完整 ASR 尚未生成或同步，可稍后刷新查看。',
        'transcriptFailed': '完整 ASR 同步失败，请查看同步错误并重试。',
        'transcriptRequiresUnionId': '此记录需要操作者 UnionId 才能请求完整 ASR。请在设置中填写有权限的操作者 UnionId；转写概要不是完整逐字稿。',
        'transcriptUnknown': '此记录尚未返回完整 ASR，UnionId 对应接口的权限与适用性仍待实际验证。请稍后同步并查看记录状态。',
        'transcriptPermissionDenied': '此记录的完整 ASR 请求被钉钉拒绝。请检查操作者 UnionId 及其访问权限。',
        'transcriptUnavailable': '当前服务不提供完整 ASR；其他标签页中的转写概要不是完整逐字稿。',
        'transcriptOnlySummary': '当前只有转写概要，不能视为完整 ASR。请切换到“转写概要”标签查看已有内容。',
        'transcriptSummaryMissing': '暂无转写概要。',
        'transcriptSummaryPending': '转写概要尚未生成或同步，可稍后刷新查看。',
        'transcriptSummaryFailed': '转写概要同步失败，请查看同步错误并重试。',
        'transcriptSummaryUnavailable': '当前服务不提供转写概要。',
        'detailsSection': '记录信息',
        'startedAt': '开始时间',
        'duration': '时长',
        'category': '分类',
        'categoryMeeting': '会议',
        'categoryInterview': '访谈',
        'categoryCourse': '课程',
        'categoryInspiration': '灵感',
        'categoryOther': '其他',
        'legacyCategory': '旧分类',
        'quickCategory': '快捷选择分类',
        'note': '备注',
        'addNote': '添加备注',
        'editNote': '编辑备注',
        'notePlaceholder': '显示在卡片上的本地备注',
        'addTags': '添加标签',
        'editTags': '编辑标签',
        'openRecord': '打开听记详情',
        'save': '保存',
        'cancel': '取消',
        'tags': '标签',
        'speakers': '说话人',
        'tagsPlaceholder': '用逗号分隔多个标签',
        'saveMetadata': '保存本地整理',
        'savingMetadata': '正在保存',
        'localFiles': '本机文件路径',
        'localFilesDescription': '以下为本机存储位置，仅供参考，不能从此处直接打开。',
        'fileAudio': '音频',
        'fileTranscript': '完整转写',
        'fileTranscriptSummary': '转写概要',
        'fileSummary': 'AI 总结原文',
        'fileSummaryJson': '章节数据',
        'fileMetadata': '元数据',
        'localFilesEmpty': '未提供本机文件路径。',
        'statusLoadFailed': '状态加载失败',
        'listLoadFailed': '记录加载失败',
        'detailLoadFailed': '详情加载失败',
        'refreshFailed': '刷新失败，请重试。',
        'configureFirst': '请先连接个人钉钉账号。',
        'noticeSyncFinished': '同步请求已完成，状态与记录已刷新。',
        'noticeSyncPartial': '同步已结束，但仍有项目失败；请查看记录状态和上次同步错误。',
        'backToList': '返回听记列表',
        'noticeMetadataSaved': '本地分类、标签和备注已保存。',
        'noticeRefreshFinished': '已刷新。',
        'statsGenerated': '重新总结',
        'statsActiveDays': '活跃天数',
        'recordingBars': '近期录音时长',
        'recordingBarsDescription': '按录音开始日期聚合，显示当前筛选下最近 14 个活跃日。',
        'activityHeatmap': '录音活跃热力图',
        'activityHeatmapDescription': '每格代表一天，格内数字为录音条数；完整日期和时长见辅助说明。',
        'noChartData': '当前筛选下暂无录音活动。',
        'recordingsUnit': '条',
        'tabGeneratedSummary': '重新总结',
        'tabVisualSummary': '图文总结',
        'resummarize': '重新总结',
        'startingSummary': '正在新建会话',
        'summaryPending': '总结会话已受理，正在等待工具保存结果；这不代表总结已完成。',
        'summaryWaiting': '等待保存',
        'summaryAccepted': '已在 DINGTALK 工作区新建会话并提交提示词，正在等待总结保存。',
        'summarySaved': 'AI 总结和图文总结已保存到本机。',
        'summarySource': '本次总结来源',
        'summarySourceFallback': '当前没有完整 ASR，将只依据现有概要或钉钉摘要重新整理，不能视为完整录音理解。',
        'summarySourceMissing': '该记录没有可用于总结的文本，请先同步转写或摘要。',
        'summarySessionUnavailable': '当前 DSH 版本不支持自动新建总结会话，请升级后再试。',
        'workspaceUnavailable': '无法读取 DSH 工作区，请升级或重新加载后再试。',
        'workspaceMissing': '未找到唯一的 DINGTALK 工作区，请先创建后再试。',
        'workspaceMultiple': '找到多个名为 DINGTALK 的工作区，为避免写入错误位置，已取消操作。',
        'generatedSummaryMissing': '尚无重新总结结果。点击上方“重新总结”后，结果会保存在本机。',
        'visualSummaryMissing': '尚无图文总结。',
        'fileGeneratedSummary': '重新总结 Markdown',
        'fileGeneratedSummaryJson': '重新总结 JSON',
        'fileVisualSummary': '图文总结 SVG',
        'unknownValue': '—',
      },
      en: {
        'title': 'DingTalk Minutes',
        'subtitle': 'Recordings, transcripts, and AI minutes synced to this computer',
        'sidebarLabel': 'DingTalk Minutes',
        'syncNow': 'Sync now',
        'syncing': 'Syncing',
        'syncProgress': 'Sync is running. You can keep browsing records already on this computer.',
        'refresh': 'Refresh',
        'refreshing': 'Refreshing',
        'settings': 'Settings',
        'dateRange': 'Date range',
        'rangeToday': 'Today',
        'range7d': 'Last 7 days',
        'range30d': 'Last 30 days (default)',
        'rangeStart': 'Start date',
        'rangeEnd': 'End date',
        'rangeClose': 'Close date picker',
        'previousMonth': 'Previous month',
        'nextMonth': 'Next month',
        'applyRange': 'Apply range',
        'rangeIncomplete': 'Select a start and end date',
        'weekdays': ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
        'updateAvailable': 'New version available',
        'closeSettings': 'Hide connection card',
        'settingsTitle': 'Connect your personal DingTalk',
        'settingsDescription': 'Scan a QR code with your personal DingTalk account to authorize syncing minutes to this computer.',
        'connectDingTalk': 'Connect DingTalk',
        'reloginDingTalk': 'Relogin with DingTalk',
        'startingLogin': 'Starting login',
        'waitingForQr': 'Scan the QR code with DingTalk to finish logging in.',
        'validatingLogin': 'Validating your login…',
        'cancelLogin': 'Cancel login',
        'cancellingLogin': 'Cancelling',
        'disconnectDingTalk': 'Disconnect',
        'disconnecting': 'Disconnecting',
        'loginCancelled': 'Login was cancelled. You can start again.',
        'loginReady': 'Your personal DingTalk is connected.',
        'connectionError': 'DingTalk connection failed',
        'authMissing': 'No personal DingTalk account is connected.',
        'authValid': 'Your personal DingTalk account is connected.',
        'authExpired': 'Your login has expired. Relogin to continue syncing.',
        'authError': 'There is a problem with the DingTalk connection.',
        'authExpiresAt': 'Login expires',
        'authCheckedAt': 'Last checked',
        'noticeDisconnected': 'Personal DingTalk disconnected. Your local archive is still available.',
        'dataDir': 'Local data directory',
        'automaticSync': 'Background sync interval',
        'automaticSyncDisabled': 'Background automatic sync is off',
        'minutesShort': 'min',
        'statsAll': 'All minutes',
        'statsAudio': 'Audio saved',
        'statsTranscript': 'Transcripts',
        'statsSummary': 'AI summaries',
        'statsDuration': 'Total duration',
        'hoursShort': 'hr',
        'minutesUnit': 'min',
        'secondsShort': 'sec',
        'searchLabel': 'Full-text search',
        'searchPlaceholder': 'Search titles, notes, tags, transcripts, or summaries',
        'categoryLabel': 'Category',
        'allCategories': 'All categories',
        'monthLabel': 'Month',
        'allMonths': 'All months',
        'clearFilters': 'Clear filters',
        'recordsTitle': 'Minutes',
        'recordCount': 'records',
        'previousPage': 'Previous',
        'nextPage': 'Next',
        'pageStatus': 'Pagination',
        'loading': 'Loading minutes…',
        'loadingDetail': 'Loading minute details…',
        'retry': 'Retry',
        'dismiss': 'Dismiss notification',
        'emptyTitle': 'No minutes synced to this computer yet',
        'emptyDescription': 'Connect your personal DingTalk and select “Sync now”. Recordings, transcripts, and AI minutes will appear here.',
        'noResultsTitle': 'No matching minutes',
        'noResultsDescription': 'Try a different search, category, or month filter.',
        'selectTitle': 'Select a minute',
        'selectDescription': 'Choose a record to view its local audio, transcripts, and AI summary.',
        'untitled': 'Untitled minute',
        'uncategorized': 'Uncategorized',
        'audioReady': 'Audio saved',
        'audioMissing': 'No audio',
        'audioWhitelist': 'Audio access restricted',
        'transcriptReady': 'Full transcript',
        'transcriptSummaryOnly': 'Transcript summary',
        'transcriptNone': 'No transcript',
        'summaryReady': 'Summary saved',
        'summaryNone': 'No summary',
        'syncError': 'Sync issue',
        'lastSync': 'Last sync completed',
        'lastSyncNever': 'No sync has completed yet',
        'lastSyncError': 'Last sync error',
        'capabilityTranscriptUnavailable': 'The current service does not provide full ASR transcripts. A transcript summary is only an abstract and is never presented as a full transcript.',
        'capabilitySummaryUnavailable': 'The current device or service does not provide AI summaries. Other available content remains accessible.',
        'audioSection': 'Local audio',
        'audioUnavailable': 'This record has audio, but no playable local URL is available yet. Refresh or sync again.',
        'audioMissingDefault': 'No local audio is available.',
        'audioPending': 'Audio has not finished syncing. Refresh or sync again later.',
        'audioFailed': 'Audio sync failed. Check the sync error and try again.',
        'audioNeedsWhitelist': 'Audio download permission or the organization allowlist is not satisfied, so audio cannot be downloaded.',
        'tabSummary': 'Original AI minutes',
        'tabChapters': 'Chapters',
        'chaptersMissing': 'No chapters are available. Chapters appear after DingTalk generates them and the next sync completes.',
        'tabTranscript': 'Full ASR',
        'tabTranscriptSummary': 'Transcript summary',
        'summaryMissing': 'No AI summary is available.',
        'summaryPending': 'The AI summary has not been generated or synced yet. Refresh later.',
        'summaryFailed': 'AI summary sync failed. Check the sync error and try again.',
        'summaryUnavailable': 'The current device or service does not support AI summaries.',
        'transcriptMissing': 'No full ASR transcript is available.',
        'transcriptPending': 'The full ASR transcript has not been generated or synced yet. Refresh later.',
        'transcriptFailed': 'Full ASR sync failed. Check the sync error and try again.',
        'transcriptRequiresUnionId': 'This record requires an operator UnionId for full ASR. Add an authorized UnionId in Settings. A transcript summary is not a verbatim transcript.',
        'transcriptUnknown': 'This record has not returned full ASR. Permission and applicability for the UnionId endpoint remain unverified. Sync later and check the record state.',
        'transcriptPermissionDenied': 'DingTalk denied this record’s full ASR request. Check the operator UnionId and its access permission.',
        'transcriptUnavailable': 'Full ASR is unavailable. The transcript summary in the other tab is not a verbatim transcript.',
        'transcriptOnlySummary': 'Only a transcript summary is available; it is not a full ASR transcript. Open the “Transcript summary” tab to view it.',
        'transcriptSummaryMissing': 'No transcript summary is available.',
        'transcriptSummaryPending': 'The transcript summary has not been generated or synced yet. Refresh later.',
        'transcriptSummaryFailed': 'Transcript summary sync failed. Check the sync error and try again.',
        'transcriptSummaryUnavailable': 'The current service does not provide transcript summaries.',
        'detailsSection': 'Minute details',
        'startedAt': 'Started',
        'duration': 'Duration',
        'category': 'Category',
        'categoryMeeting': 'Meeting',
        'categoryInterview': 'Interview',
        'categoryCourse': 'Course',
        'categoryInspiration': 'Inspiration',
        'categoryOther': 'Other',
        'legacyCategory': 'Legacy category',
        'quickCategory': 'Quick category selection',
        'note': 'Note',
        'addNote': 'Add note',
        'editNote': 'Edit note',
        'notePlaceholder': 'Local note shown on the card',
        'addTags': 'Add tags',
        'editTags': 'Edit tags',
        'openRecord': 'Open minute details',
        'save': 'Save',
        'cancel': 'Cancel',
        'tags': 'Tags',
        'speakers': 'Speakers',
        'tagsPlaceholder': 'Separate multiple tags with commas',
        'saveMetadata': 'Save local organization',
        'savingMetadata': 'Saving',
        'localFiles': 'Local file paths',
        'localFilesDescription': 'These local paths are informational and cannot be opened directly from this panel.',
        'fileAudio': 'Audio',
        'fileTranscript': 'Full transcript',
        'fileTranscriptSummary': 'Transcript summary',
        'fileSummary': 'Original AI minutes',
        'fileSummaryJson': 'Chapter data',
        'fileMetadata': 'Metadata',
        'localFilesEmpty': 'No local file paths were provided.',
        'statusLoadFailed': 'Could not load status',
        'listLoadFailed': 'Could not load minutes',
        'detailLoadFailed': 'Could not load minute details',
        'refreshFailed': 'Refresh failed. Try again.',
        'configureFirst': 'Connect your personal DingTalk account first.',
        'noticeSyncFinished': 'The sync request finished. Status and records have been refreshed.',
        'noticeSyncPartial': 'Sync finished with incomplete items. Check record states and the latest sync error.',
        'backToList': 'Back to minutes list',
        'noticeMetadataSaved': 'Local category, tags, and note saved.',
        'noticeRefreshFinished': 'Refreshed.',
        'statsGenerated': 'Regenerated',
        'statsActiveDays': 'Active days',
        'recordingBars': 'Recent recording duration',
        'recordingBarsDescription': 'Grouped by recording start date, showing the latest 14 active days in the current filters.',
        'activityHeatmap': 'Recording activity',
        'activityHeatmapDescription': 'Each cell is one day. Numbers show recording counts; full dates and durations are available as accessible labels.',
        'noChartData': 'No recording activity matches the current filters.',
        'recordingsUnit': 'recordings',
        'tabGeneratedSummary': 'Regenerated',
        'tabVisualSummary': 'Visual summary',
        'resummarize': 'Regenerate summary',
        'startingSummary': 'Creating session',
        'summaryPending': 'The session accepted the prompt. Waiting for the tool to save results; this does not mean generation is complete.',
        'summaryWaiting': 'Waiting to save',
        'summaryAccepted': 'A new DINGTALK workspace session accepted the prompt. Waiting for the summary to be saved.',
        'summarySaved': 'The AI summary and visual summary have been saved locally.',
        'summarySource': 'Summary source',
        'summarySourceFallback': 'Full ASR is unavailable. This will reorganize only the existing abstract or DingTalk summary, not provide a full understanding of the recording.',
        'summarySourceMissing': 'This record has no text available for summarization. Sync a transcript or summary first.',
        'summarySessionUnavailable': 'This DSH version cannot create summary sessions automatically. Upgrade and try again.',
        'workspaceUnavailable': 'Could not read DSH workspaces. Upgrade or reload and try again.',
        'workspaceMissing': 'No unique DINGTALK workspace was found. Create one and try again.',
        'workspaceMultiple': 'Multiple workspaces are named DINGTALK. The operation was cancelled to avoid using the wrong one.',
        'generatedSummaryMissing': 'No regenerated summary yet. Select “Regenerate summary” above to save one locally.',
        'visualSummaryMissing': 'No visual summary is available.',
        'fileGeneratedSummary': 'Regenerated Markdown',
        'fileGeneratedSummaryJson': 'Regenerated JSON',
        'fileVisualSummary': 'Visual summary SVG',
        'unknownValue': '—',
      },
    };

    const cssText = `
      .dtm-root, .dtm-root * { box-sizing: border-box; }
      .dtm-root {
        min-height: 100%;
        height: 100%;
        overflow: auto;
        padding: 24px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-base);
        font: inherit;
        line-height: 1.5;
      }
      .dtm-container { width: 100%; max-width: 1500px; margin: 0 auto; }
      .dtm-root button, .dtm-root input, .dtm-root select { font-family: inherit; }
      .dtm-root button, .dtm-root input, .dtm-root select, .dtm-root audio { max-width: 100%; }
      .dtm-root button { cursor: pointer; }
      .dtm-root button:disabled { cursor: not-allowed; opacity: 0.55; }
      .dtm-root button:focus-visible, .dtm-root input:focus-visible,
      .dtm-root select:focus-visible, .dtm-root audio:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dtm-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 20px;
      }
      .dtm-heading { display: flex; align-items: center; gap: 14px; min-width: 0; }
      .dtm-title-line { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .dtm-version-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 7px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 999px;
        color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-2);
        font-size: 11px;
        font-weight: 500;
        line-height: 16px;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .dtm-range-select {
        appearance: none;
        padding: 3px 10px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 999px;
        color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-2);
        font: inherit;
        font-size: 11px;
        line-height: 18px;
        cursor: pointer;
      }
      .dtm-range-select:hover { border-color: var(--dsw-alias-label-secondary); color: var(--dsw-alias-label-primary); }
      .dtm-range-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .dtm-update-pill {
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, transparent);
        color: var(--dsw-alias-state-warn-primary);
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1));
        text-decoration: none;
      }
      .dtm-brand {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
        color: var(--dsw-alias-brand-primary);
        background: var(--dsw-alias-bg-layer-1);
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
      }
      .dtm-title { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; }
      .dtm-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .dtm-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .dtm-button {
        min-height: 36px;
        padding: 7px 14px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1);
        font-weight: 550;
      }
      .dtm-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .dtm-button-primary {
        border-color: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-bg-base);
        background: var(--dsw-alias-brand-primary);
      }
      .dtm-button-primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); opacity: 0.9; }
      .dtm-button-small { min-height: 30px; padding: 4px 10px; font-size: 12px; }
      .dtm-progress-wrap { margin: -8px 0 18px; }
      .dtm-progress-label { margin-bottom: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-progress {
        height: 4px;
        overflow: hidden;
        border-radius: 4px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .dtm-progress::after {
        content: '';
        display: block;
        width: 35%;
        height: 100%;
        border-radius: inherit;
        background: var(--dsw-alias-brand-primary);
        animation: dtm-progress 1.25s ease-in-out infinite;
      }
      @keyframes dtm-progress { from { transform: translateX(-110%); } to { transform: translateX(300%); } }
      .dtm-card {
        background: var(--dsw-alias-bg-layer-1);
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        box-shadow: 0 1px 2px var(--dsw-alias-border-l1);
      }
      .dtm-alert {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
        padding: 11px 13px;
        border: 1px solid var(--dsw-alias-state-warn-primary);
        border-radius: 10px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1);
        font-size: 13px;
      }
      .dtm-alert-error { border-color: var(--dsw-alias-state-error-primary); }
      .dtm-alert-success { border-color: var(--dsw-alias-state-success-primary); }
      .dtm-alert-title { display: block; margin-bottom: 2px; font-weight: 650; }
      .dtm-alert-message { overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); }
      .dtm-alert-actions { display: flex; gap: 6px; flex: 0 0 auto; }
      .dtm-settings { margin-bottom: 18px; padding: 18px; }
      .dtm-section-title { margin: 0 0 5px; font-size: 16px; font-weight: 650; }
      .dtm-section-description { margin: 0 0 15px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .dtm-settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .dtm-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .dtm-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 550; }
      .dtm-input, .dtm-select {
        width: 100%;
        min-height: 36px;
        padding: 7px 10px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-base);
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        caret-color: var(--dsw-alias-brand-primary);
      }
      .dtm-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.75; }
      .dtm-input:hover, .dtm-select:hover { border-color: var(--dsw-alias-brand-primary); }
      .dtm-settings-footer { display: flex; align-items: center; gap: 14px; margin-top: 15px; flex-wrap: wrap; }
      .dtm-security-note { flex: 1 1 320px; margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-path-note { margin: 12px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; overflow-wrap: anywhere; }
      .dtm-code {
        padding: 1px 4px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-2);
        border-radius: 4px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 0.92em;
        overflow-wrap: anywhere;
        word-break: break-all;
      }
      .dtm-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
      .dtm-stat { padding: 13px 15px; min-width: 0; }
      .dtm-stat-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-stat-value { margin-top: 3px; font-size: 21px; line-height: 1.3; font-weight: 650; font-variant-numeric: tabular-nums; }
      .dtm-capabilities { margin-bottom: 16px; }
      .dtm-capabilities .dtm-alert { margin-bottom: 8px; }
      .dtm-toolbar {
        display: grid;
        grid-template-columns: minmax(220px, 1fr) minmax(150px, 0.35fr) minmax(140px, 0.3fr) auto;
        align-items: end;
        gap: 10px;
        margin-bottom: 14px;
        padding: 13px;
      }
      .dtm-clear-button { white-space: nowrap; }
      .dtm-sync-meta { display: flex; gap: 12px; flex-wrap: wrap; margin: 0 0 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-sync-error { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
      .dtm-workspace { display: grid; grid-template-columns: minmax(310px, 0.9fr) minmax(0, 1.35fr); gap: 14px; align-items: start; }
      .dtm-list-panel, .dtm-detail-panel { min-width: 0; overflow: hidden; }
      .dtm-panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 51px;
        padding: 12px 15px;
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .dtm-panel-title { margin: 0; font-size: 14px; font-weight: 650; }
      .dtm-muted { color: var(--dsw-alias-label-secondary); }
      .dtm-count { font-size: 12px; font-variant-numeric: tabular-nums; }
      .dtm-list { margin: 0; padding: 0; list-style: none; }
      .dtm-list-item { border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dtm-list-item:last-child { border-bottom: 0; }
      .dtm-record {
        position: relative;
        display: block;
        width: 100%;
        padding: 14px 15px;
        text-align: left;
        color: var(--dsw-alias-label-primary);
        background: transparent;
        border: 0;
        border-left: 3px solid transparent;
        border-radius: 0;
      }
      .dtm-record:hover { background: var(--dsw-alias-bg-layer-2); }
      .dtm-record-selected {
        border-left-color: var(--dsw-alias-brand-primary);
        background: var(--dsw-alias-bg-layer-2);
      }
      .dtm-record-open {
        position: absolute;
        z-index: 0;
        inset: 0;
        width: 100%;
        height: 100%;
        padding: 0;
        border: 0;
        border-radius: inherit;
        background: transparent;
      }
      .dtm-record-content { position: relative; z-index: 1; pointer-events: none; }
      .dtm-record-content button, .dtm-record-content input,
      .dtm-record-content select, .dtm-record-content form { pointer-events: auto; }
      .dtm-record-title-row { display: flex; align-items: flex-start; gap: 6px; min-width: 0; margin-bottom: 5px; }
      .dtm-record-title-row .dtm-record-title { flex: 1 1 auto; min-width: 0; margin-bottom: 0; }
      .dtm-note-button { flex: 0 0 auto; }
      .dtm-inline-editor { display: flex; align-items: center; flex: 1 1 100%; gap: 6px; width: 100%; min-width: 0; margin: 3px 0 6px; }
      .dtm-inline-editor .dtm-input { flex: 1 1 160px; min-width: 0; }
      .dtm-inline-editor-actions { display: flex; flex: 0 0 auto; gap: 4px; }
      .dtm-record-title { display: block; margin-bottom: 5px; font-weight: 600; overflow-wrap: anywhere; }
      .dtm-record-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; margin-bottom: 7px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-category { color: var(--dsw-alias-brand-primary); }
      .dtm-category-select { width: auto; min-height: 22px; padding: 0 4px; border: 0; color: var(--dsw-alias-brand-primary); background: transparent; font-size: 11px; cursor: pointer; }
      .dtm-tags-trigger { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; min-height: 24px; margin: 3px 0; padding: 0; border: 0; color: var(--dsw-alias-label-secondary); background: transparent; text-align: left; }
      .dtm-tag { display: inline-flex; max-width: 100%; padding: 1px 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); font-size: 10px; overflow-wrap: anywhere; }
      .dtm-tags-empty { color: var(--dsw-alias-brand-primary); font-size: 11px; }
      .dtm-preview {
        display: -webkit-box;
        margin: 7px 0 0;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      .dtm-badges { display: flex; flex-wrap: wrap; gap: 5px; }
      .dtm-badge {
        display: inline-flex;
        align-items: center;
        min-height: 20px;
        padding: 1px 6px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 5px;
        color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-1);
        font-size: 10px;
        line-height: 1.4;
        white-space: nowrap;
      }
      .dtm-badge-success { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
      .dtm-badge-warn { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
      .dtm-badge-error { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
      .dtm-row-error { margin: 7px 0 0; color: var(--dsw-alias-state-error-primary); font-size: 11px; overflow-wrap: anywhere; }
      .dtm-pagination { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 13px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dtm-pagination-status { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
      .dtm-pagination-buttons { display: flex; gap: 6px; }
      .dtm-detail-content { padding: 17px; }
      .dtm-back-button { display: none; margin: 12px 12px 0; }
      .dtm-detail-heading { margin: 0 0 5px; font-size: 19px; line-height: 1.35; overflow-wrap: anywhere; }
      .dtm-detail-subheading { margin: 0 0 16px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-detail-section { margin-top: 20px; }
      .dtm-detail-section:first-child { margin-top: 0; }
      .dtm-audio { display: block; width: 100%; margin-top: 10px; accent-color: var(--dsw-alias-brand-primary); }
      .dtm-audio-meta { display: flex; justify-content: flex-end; margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-variant-numeric: tabular-nums; }
      .dtm-tabs { display: flex; gap: 2px; overflow-x: auto; border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .dtm-tab {
        flex: 0 0 auto;
        padding: 9px 12px;
        color: var(--dsw-alias-label-secondary);
        background: transparent;
        border: 0;
        border-bottom: 2px solid transparent;
        border-radius: 0;
        font-weight: 550;
      }
      .dtm-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .dtm-tab-active { color: var(--dsw-alias-brand-primary); border-bottom-color: var(--dsw-alias-brand-primary); }
      .dtm-transcript {
        min-height: 130px;
        max-height: 560px;
        overflow: auto;
        margin: 0;
        padding: 14px 2px;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        line-height: 1.75;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .dtm-missing { margin: 0; padding: 20px 2px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .dtm-info-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 12px 0 0; }
      .dtm-info-term { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dtm-info-value { margin: 3px 0 0; font-size: 13px; overflow-wrap: anywhere; }
      .dtm-edit-grid { display: grid; grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr); gap: 10px; margin-top: 12px; }
      .dtm-edit-note { grid-column: 1 / -1; }
      .dtm-edit-button { margin-top: 12px; }
      .dtm-file-list { margin: 10px 0 0; padding: 0; list-style: none; }
      .dtm-file-row { display: grid; grid-template-columns: minmax(90px, 0.28fr) minmax(0, 1fr); gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12px; }
      .dtm-file-row:last-child { border-bottom: 0; }
      .dtm-file-label { color: var(--dsw-alias-label-secondary); }
      .dtm-empty { display: grid; place-items: center; min-height: 250px; padding: 35px 22px; text-align: center; }
      .dtm-empty-title { margin: 0 0 6px; font-size: 15px; font-weight: 650; }
      .dtm-empty-description { max-width: 420px; margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .dtm-empty .dtm-button { margin-top: 14px; }
      .dtm-spinner {
        display: inline-block;
        width: 22px;
        height: 22px;
        margin-bottom: 12px;
        border: 2px solid var(--dsw-alias-border-l2);
        border-top-color: var(--dsw-alias-brand-primary);
        border-radius: 50%;
        animation: dtm-spin 0.8s linear infinite;
      }
      @keyframes dtm-spin { to { transform: rotate(360deg); } }
      .dtm-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      .dtm-overview { display: grid; grid-template-columns: minmax(230px, 0.78fr) minmax(280px, 1.05fr) minmax(320px, 1.17fr); gap: 10px; margin-bottom: 14px; }
      .dtm-metric-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .dtm-chart { min-width: 0; padding: 14px; }
      .dtm-chart-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
      .dtm-chart-title { margin: 0; font-size: 13px; font-weight: 650; }
      .dtm-chart-meta { color: var(--dsw-alias-label-secondary); font-size: 10px; white-space: nowrap; }
      .dtm-chart-empty { min-height: 120px; margin: 0; display: grid; place-items: center; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: center; }
      .dtm-bars { display: grid; grid-template-columns: repeat(14, minmax(0, 1fr)); align-items: end; gap: 3px; min-height: 150px; }
      .dtm-bar-column { display: grid; grid-template-rows: 18px 104px 18px; align-items: end; min-width: 0; text-align: center; }
      .dtm-bar-value { overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 9px; line-height: 14px; white-space: nowrap; }
      .dtm-bar-track { display: flex; align-items: flex-end; justify-content: center; height: 104px; }
      .dtm-bar-fill { display: block; width: min(16px, 72%); min-height: 5px; border-radius: 4px 4px 2px 2px; background: var(--dsw-alias-brand-primary); }
      .dtm-bar-day { overflow: hidden; color: var(--dsw-alias-label-tertiary); font-size: 8px; line-height: 14px; white-space: nowrap; }
      .dtm-heatmap { display: grid; grid-template-rows: repeat(7, 14px); grid-auto-flow: column; grid-auto-columns: 14px; justify-content: start; gap: 4px; min-height: 122px; }
      .dtm-heat-cell { display: grid; place-items: center; min-width: 0; border-radius: 3px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); font-size: 8px; line-height: 1; font-variant-numeric: tabular-nums; }
      .dtm-heat-0 { background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 10%, var(--dsw-alias-bg-layer-2)); box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1); }
      .dtm-heat-1 { color: var(--dsw-alias-label-primary-foreground); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-bg-layer-2)); }
      .dtm-heat-2 { color: var(--dsw-alias-label-primary-foreground); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-bg-layer-2)); }
      .dtm-heat-3 { color: var(--dsw-alias-label-primary-foreground); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 75%, var(--dsw-alias-bg-layer-2)); }
      .dtm-heat-4 { color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-brand-primary); }
      .dtm-heat-legend { display: flex; align-items: center; justify-content: flex-end; gap: 4px; margin-top: 8px; color: var(--dsw-alias-label-tertiary); font-size: 9px; }
      .dtm-heat-legend .dtm-heat-cell { width: 12px; height: 12px; }
      .dtm-list-filters { display: grid; gap: 10px; padding: 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dtm-category-chips { display: flex; flex-wrap: wrap; gap: 5px; }
      .dtm-category-chip { min-height: 25px; padding: 2px 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); font-size: 11px; }
      .dtm-category-chip-active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-button-primary-fill); }
      .dtm-filter-row { display: flex; align-items: center; gap: 7px; min-width: 0; }
      .dtm-filter-row > .dtm-select { flex: 1 1 45%; min-width: 0; }
      .dtm-filter-row .dtm-dp { flex: 1 1 55%; min-width: 0; }
      .dtm-filter-row .dtm-dp-trigger { width: 100%; min-width: 0; }
      .dtm-filter-row .dtm-dp-half { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
      .dtm-detail-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .dtm-detail-title-row .dtm-detail-heading { min-width: 0; }
      .dtm-summary-button { flex: 0 0 auto; }
      .dtm-summary-status { padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
      .dtm-summary-source, .dtm-summary-fallback, .dtm-summary-pending, .dtm-summary-saved { margin: 0; font-size: 12px; overflow-wrap: anywhere; }
      .dtm-summary-fallback, .dtm-summary-pending { margin-top: 4px; color: var(--dsw-alias-label-secondary); }
      .dtm-summary-saved { margin-top: 4px; color: var(--dsw-alias-state-success-primary); }
      .dtm-summary-status .dtm-alert { margin: 8px 0 0; }
      .dtm-visual-summary { display: block; width: 100%; height: auto; margin-top: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: #f4f5f2; }
      @media (max-width: 1100px) {
        .dtm-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dtm-settings-grid { grid-template-columns: 1fr; }
        .dtm-toolbar { grid-template-columns: minmax(200px, 1fr) repeat(2, minmax(130px, 0.45fr)); }
        .dtm-clear-button { grid-column: 1 / -1; justify-self: start; }
      }
      @media (max-width: 899px) {
        .dtm-overview { grid-template-columns: minmax(0, 1fr); }
        .dtm-metric-grid { grid-column: auto; grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dtm-workspace { grid-template-columns: minmax(0, 1fr); }
        .dtm-detail-panel { min-height: 250px; }
        .dtm-workspace.dtm-has-detail .dtm-list-panel { display: none; }
        .dtm-workspace:not(.dtm-has-detail) .dtm-detail-panel { display: none; }
        .dtm-back-button { display: inline-flex; }
      }
      @media (max-width: 620px) {
        .dtm-root { padding: 16px 12px; }
        .dtm-header { align-items: flex-start; flex-direction: column; gap: 14px; }
        .dtm-actions { width: 100%; }
        .dtm-actions .dtm-button-primary { flex: 1; }
        .dtm-title { font-size: 21px; }
        .dtm-metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dtm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dtm-toolbar { grid-template-columns: minmax(0, 1fr); }
        .dtm-clear-button { grid-column: auto; }
        .dtm-info-grid, .dtm-edit-grid { grid-template-columns: minmax(0, 1fr); }
        .dtm-inline-editor { align-items: stretch; flex-wrap: wrap; }
        .dtm-inline-editor .dtm-input { flex-basis: 100%; }
        .dtm-inline-editor-actions { width: 100%; }
        .dtm-file-row { grid-template-columns: minmax(0, 1fr); gap: 3px; }
        .dtm-alert { flex-direction: column; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dtm-progress::after, .dtm-spinner { animation: none; }
        .dtm-progress::after { width: 100%; }
      }
    `;

    // Visual language adapted from the compact, token-driven dsh-context dashboards.
    const visualCssText = `
      .dtm-root {
        padding: 12px 14px 18px;
        background: var(--dsw-alias-bg-base);
        font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
        font-size: 13px;
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
      }
      body:not([data-ds-dark-theme]) .dtm-root {
        background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, var(--dsw-alias-bg-base));
      }
      .dtm-container { max-width: none; container: dtm / inline-size; }
      .dtm-header { gap: 16px; margin-bottom: 16px; padding: 10px 2px 0; }
      .dtm-heading { gap: 10px; }
      .dtm-brand {
        width: 34px;
        height: 34px;
        flex-basis: 34px;
        border-radius: 10px;
        border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-border-l1));
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1));
      }
      .dtm-title { font-size: 20px; line-height: 28px; font-weight: 500; letter-spacing: -0.01em; }
      .dtm-subtitle { margin-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .dtm-actions { gap: 6px; }
      .dtm-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 28px;
        padding: 3px 11px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 999px;
        color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-2);
        font-size: 12px;
        font-weight: 500;
        line-height: 18px;
        transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease, box-shadow 160ms ease;
      }
      .dtm-button:hover:not(:disabled) {
        border-color: var(--dsw-alias-label-secondary);
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-interactive-bg-hover);
      }
      .dtm-button-primary {
        border-color: transparent;
        color: var(--dsw-alias-label-primary-foreground);
        background: var(--dsw-alias-button-primary-fill);
      }
      .dtm-button-primary:hover:not(:disabled) {
        border-color: transparent;
        color: var(--dsw-alias-label-primary-foreground);
        background: var(--dsw-alias-button-primary-hover);
        opacity: 1;
      }
      .dtm-button-small { min-height: 24px; padding: 2px 9px; font-size: 11px; }
      .dtm-card {
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        box-shadow: none;
      }
      body:not([data-ds-dark-theme]) .dtm-card {
        border-radius: 12px;
        box-shadow: var(--dsw-shadow-lv1, none), var(--dsw-shadow-lv1-blur, none);
      }
      .dtm-stats { gap: 8px; margin-bottom: 10px; }
      .dtm-stat {
        padding: 9px 12px;
        border-color: transparent;
        border-radius: 8px;
        background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 84%, var(--dsw-alias-bg-layer-2));
      }
      body:not([data-ds-dark-theme]) .dtm-stat { border-radius: 8px; box-shadow: var(--dsw-shadow-lv1, none); }
      .dtm-stat-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 600; }
      .dtm-stat-value { margin-top: 0; font-size: 20px; line-height: 26px; font-weight: 600; }
      .dtm-stat-duration { font-size: 16px; letter-spacing: -0.2px; white-space: nowrap; }
      .dtm-toolbar { align-items: center; gap: 8px; margin-bottom: 10px; padding: 10px 12px; }
      .dtm-toolbar .dtm-field { gap: 0; }
      .dtm-toolbar .dtm-label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
      }
      .dtm-input, .dtm-select {
        min-height: 30px;
        padding: 4px 9px;
        border-radius: 6px;
        border-color: var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-2);
        font-size: 12px;
        line-height: 18px;
      }
      .dtm-input:focus, .dtm-select:focus { border-color: var(--dsw-alias-state-business-primary); }
      .dtm-settings { margin-bottom: 10px; padding: 14px 16px; }
      .dtm-section-title { margin-bottom: 4px; font-size: 13px; font-weight: 600; }
      .dtm-section-description { margin-bottom: 12px; font-size: 12px; }
      .dtm-settings-grid { gap: 10px 12px; }
      .dtm-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 500; }
      .dtm-alert {
        margin-bottom: 8px;
        padding: 9px 12px;
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 32%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 6%, var(--dsw-alias-bg-layer-1));
        font-size: 12px;
      }
      .dtm-alert-error {
        border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1));
      }
      .dtm-alert-success {
        border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 32%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 6%, var(--dsw-alias-bg-layer-1));
      }
      .dtm-alert-title { font-weight: 600; }
      .dtm-progress-wrap { margin: -4px 0 12px; }
      .dtm-progress-label { font-size: 11px; }
      .dtm-progress { height: 3px; }
      .dtm-sync-meta { gap: 5px 12px; margin-bottom: 10px; font-size: 11px; }
      .dtm-workspace { grid-template-columns: minmax(300px, 0.78fr) minmax(0, 1.4fr); gap: 10px; }
      .dtm-panel-header { min-height: 42px; padding: 9px 12px; }
      .dtm-panel-title { font-size: 13px; font-weight: 600; }
      .dtm-count { padding: 1px 7px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); font-size: 10px; }
      .dtm-list { padding: 5px; }
      .dtm-list-item { border: 0; }
      .dtm-record {
        margin-bottom: 2px;
        padding: 10px;
        border: 1px solid transparent;
        border-radius: 8px;
        transition: border-color 150ms ease, background-color 150ms ease;
      }
      .dtm-record:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-interactive-bg-hover); }
      .dtm-record-selected, .dtm-record-selected:hover {
        border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1));
      }
      .dtm-record-title-row { margin-bottom: 4px; }
      .dtm-record-title { margin-bottom: 4px; font-size: 13px; line-height: 1.45; font-weight: 600; }
      .dtm-record-title-row .dtm-record-title { margin-bottom: 0; }
      .dtm-note-button { min-height: 22px; padding: 1px 7px; font-size: 10px; }
      .dtm-inline-editor .dtm-input { min-height: 26px; padding: 3px 7px; font-size: 11px; }
      .dtm-inline-editor-actions .dtm-button { min-height: 24px; }
      .dtm-record-meta { gap: 3px 8px; margin-bottom: 5px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
      .dtm-category {
        display: inline-flex;
        padding: 0 6px;
        border-radius: 999px;
        color: var(--dsw-alias-brand-text);
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent);
        font-size: 10px;
      }
      .dtm-category-select { min-height: 20px; padding: 0 5px; line-height: 18px; }
      .dtm-tags-trigger { margin: 4px 0 2px; }
      .dtm-tag { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
      .dtm-tags-empty { color: var(--dsw-alias-brand-text); }
      .dtm-preview { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
      .dtm-badges { gap: 8px; margin-top: 6px; }
      .dtm-badge {
        min-height: 0;
        padding: 0;
        gap: 4px;
        border: 0;
        border-radius: 0;
        color: var(--dsw-alias-label-tertiary);
        background: transparent;
        font-size: 10px;
      }
      .dtm-badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: 0.75; }
      .dtm-badge-success { border: 0; color: var(--dsw-alias-state-success-primary); background: transparent; }
      .dtm-badge-warn { border: 0; color: var(--dsw-alias-state-warn-primary); background: transparent; }
      .dtm-badge-error { border: 0; color: var(--dsw-alias-state-error-primary); background: transparent; }
      .dtm-row-error { font-size: 11px; }
      .dtm-pagination { padding: 8px 10px; }
      .dtm-detail-content { padding: 16px 18px; }
      .dtm-detail-heading { font-size: 18px; line-height: 26px; font-weight: 600; }
      .dtm-detail-subheading { margin-bottom: 12px; font-size: 11px; }
      .dtm-detail-section { margin-top: 16px; padding-top: 14px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
      .dtm-detail-section:first-child { padding-top: 0; border-top: 0; }
      .dtm-tabs {
        display: inline-flex;
        max-width: 100%;
        gap: 2px;
        padding: 1px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 6px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .dtm-tab {
        padding: 3px 8px;
        border: 0;
        border-radius: 5px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 14px;
        font-weight: 500;
      }
      .dtm-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .dtm-tab-active, .dtm-tab-active:hover { border: 0; color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-button-primary-fill); }
      .dtm-transcript {
        max-height: min(560px, 60vh);
        margin-top: 10px;
        padding: 12px 14px;
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        font-size: 13px;
        line-height: 1.55;
        white-space: normal;
      }
      .dtm-markdown { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .dtm-markdown > :first-child { margin-top: 0; }
      .dtm-markdown > :last-child { margin-bottom: 0; }
      .dtm-markdown h1, .dtm-markdown h2, .dtm-markdown h3, .dtm-markdown h4, .dtm-markdown h5, .dtm-markdown h6 {
        margin: 20px 0 9px;
        color: var(--dsw-alias-label-primary);
        font-weight: 650;
        line-height: 1.4;
      }
      .dtm-markdown h1 { font-size: 20px; }
      .dtm-markdown h2 { padding-bottom: 6px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 17px; }
      .dtm-markdown h3 { font-size: 15px; }
      .dtm-markdown h4, .dtm-markdown h5, .dtm-markdown h6 { font-size: 13px; }
      .dtm-markdown p { margin: 0 0 12px; line-height: 1.8; }
      .dtm-markdown strong { color: var(--dsw-alias-label-primary); font-weight: 650; }
      .dtm-markdown ul, .dtm-markdown ol { margin: 0 0 14px; padding-left: 23px; }
      .dtm-markdown li { margin: 5px 0; padding-left: 2px; line-height: 1.7; }
      .dtm-markdown li::marker { color: var(--dsw-alias-brand-primary); }
      .dtm-markdown blockquote { margin: 0 0 14px; padding: 8px 12px; border-left: 3px solid var(--dsw-alias-brand-primary); border-radius: 0 7px 7px 0; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
      .dtm-markdown blockquote p { margin: 0; }
      .dtm-markdown a { color: var(--dsw-alias-brand-primary); text-decoration: underline; text-underline-offset: 2px; }
      .dtm-markdown code { padding: 1px 5px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); font-family: var(--dsw-font-family-mono, ui-monospace, monospace); font-size: 0.92em; }
      .dtm-markdown-code { margin: 0 0 14px; padding: 12px; overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; background: var(--dsw-alias-bg-layer-1); white-space: pre-wrap; }
      .dtm-markdown-code code { padding: 0; background: transparent; }
      .dtm-markdown hr { margin: 18px 0; border: 0; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dtm-markdown-table-wrap { margin: 0 0 14px; overflow-x: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; }
      .dtm-markdown table { width: 100%; border-collapse: collapse; font-size: 12px; line-height: 1.55; }
      .dtm-markdown th, .dtm-markdown td { min-width: 90px; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); text-align: left; vertical-align: top; }
      .dtm-markdown th { background: var(--dsw-alias-bg-layer-1); font-weight: 650; }
      .dtm-markdown tr:last-child td { border-bottom: 0; }
      .dtm-missing { padding: 16px 0; font-size: 12px; }
      .dtm-info-grid { gap: 8px 16px; margin-top: 8px; }
      .dtm-info-term { font-size: 11px; }
      .dtm-info-value { font-size: 12px; }
      .dtm-edit-grid { gap: 8px; margin-top: 10px; }
      .dtm-file-row { padding: 6px 0; font-size: 11px; }
      .dtm-files-summary { display: flex; align-items: center; gap: 6px; cursor: pointer; list-style: none; }
      .dtm-files-summary::-webkit-details-marker { display: none; }
      .dtm-files-summary::before { content: '›'; color: var(--dsw-alias-label-secondary); transition: transform 150ms ease; }
      .dtm-files[open] .dtm-files-summary::before { transform: rotate(90deg); }
      .dtm-files-body { padding-top: 8px; }
      .dtm-empty { min-height: 220px; padding: 28px 20px; }
      .dtm-empty-title { font-size: 14px; font-weight: 600; }
      .dtm-empty-description { font-size: 12px; line-height: 1.6; }
      .dtm-dp { position: relative; flex: none; }
      .dtm-dp-trigger { gap: 6px; padding: 3px 12px; font-size: 12px; line-height: 18px; white-space: nowrap; }
      .dtm-dp-trigger-on { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); color: var(--dsw-alias-brand-primary); }
      .dtm-dp-half { flex: none; font-variant-numeric: tabular-nums; }
      .dtm-dp-half-empty, .dtm-dp-sep { color: var(--dsw-alias-label-tertiary); }
      .dtm-dp-backdrop {
        position: fixed;
        z-index: 200;
        inset: 0;
        width: 100%;
        height: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: default;
      }
      .dtm-dp-popover {
        position: absolute;
        z-index: 300;
        top: calc(100% + 6px);
        right: 0;
        width: 276px;
        max-width: calc(100vw - 16px);
        padding: 10px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1);
        box-shadow: var(--dsw-shadow-lv2, none);
        outline: none;
      }
      .dtm-dp-nav { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
      .dtm-dp-month { flex: 1 1 auto; text-align: center; font-size: 12px; line-height: 20px; font-weight: 500; font-variant-numeric: tabular-nums; }
      .dtm-dp-navbtn {
        flex: none;
        width: 22px;
        height: 22px;
        padding: 0;
        border: 0;
        border-radius: 5px;
        color: var(--dsw-alias-label-secondary);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }
      .dtm-dp-navbtn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .dtm-dp-navbtn:disabled { opacity: 0.35; cursor: not-allowed; }
      .dtm-dp-wds, .dtm-dp-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
      .dtm-dp-wd { padding: 2px 0; text-align: center; color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 18px; }
      .dtm-dp-grid { row-gap: 2px; }
      .dtm-dp-cell {
        width: 28px;
        height: 26px;
        padding: 0;
        border: 0;
        border-radius: 5px;
        color: var(--dsw-alias-label-primary);
        background: transparent;
        font: inherit;
        font-size: 11px;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }
      .dtm-dp-cell:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .dtm-dp-cell:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .dtm-dp-outside { opacity: 0.45; }
      .dtm-dp-in { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
      .dtm-dp-in:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
      .dtm-dp-edge, .dtm-dp-edge:hover { color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-button-primary-fill); font-weight: 500; }
      .dtm-dp-today { box-shadow: inset 0 0 0 1px var(--dsw-alias-label-secondary); }
      .dtm-dp-future, .dtm-dp-future:hover { opacity: 0.4; cursor: not-allowed; background: transparent; }
      .dtm-dp-quick { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; padding-top: 8px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
      .dtm-dp-foot { display: flex; align-items: center; gap: 8px; margin-top: 6px; padding-top: 6px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
      .dtm-dp-hint { flex: 1 1 auto; min-width: 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      @media (max-width: 1100px) {
        .dtm-toolbar { grid-template-columns: minmax(180px, 1fr) repeat(2, minmax(120px, 0.45fr)); }
      }
      @media (max-width: 899px) {
        .dtm-overview { grid-template-columns: minmax(0, 1fr); }
        .dtm-metric-grid { grid-column: auto; grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dtm-workspace { grid-template-columns: minmax(0, 1fr); }
      }
      @media (max-width: 620px) {
        .dtm-root { padding: 8px 8px 14px; }
        .dtm-header { padding-top: 6px; }
        .dtm-title { font-size: 19px; }
        .dtm-toolbar { grid-template-columns: minmax(0, 1fr); }
        .dtm-detail-content { padding: 14px; }
      }
      @container dtm (max-width: 1100px) {
        .dtm-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dtm-settings-grid { grid-template-columns: 1fr; }
        .dtm-toolbar { grid-template-columns: minmax(180px, 1fr) repeat(2, minmax(120px, 0.45fr)); }
        .dtm-clear-button { grid-column: 1 / -1; justify-self: start; }
      }
      @container dtm (max-width: 899px) {
        .dtm-overview { grid-template-columns: minmax(0, 1fr); }
        .dtm-metric-grid { grid-column: auto; grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dtm-workspace { grid-template-columns: minmax(0, 1fr); }
        .dtm-detail-panel { min-height: 250px; }
        .dtm-workspace.dtm-has-detail .dtm-list-panel { display: none; }
        .dtm-workspace:not(.dtm-has-detail) .dtm-detail-panel { display: none; }
        .dtm-back-button { display: inline-flex; }
      }
      @container dtm (max-width: 620px) {
        .dtm-header { align-items: flex-start; flex-direction: column; gap: 12px; }
        .dtm-actions { width: 100%; }
        .dtm-actions .dtm-button-primary { flex: 1; }
        .dtm-title { font-size: 19px; }
        .dtm-metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dtm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dtm-toolbar { grid-template-columns: minmax(0, 1fr); }
        .dtm-clear-button { grid-column: auto; }
        .dtm-info-grid, .dtm-edit-grid { grid-template-columns: minmax(0, 1fr); }
        .dtm-inline-editor { align-items: stretch; flex-wrap: wrap; }
        .dtm-inline-editor .dtm-input { flex-basis: 100%; }
        .dtm-inline-editor-actions { width: 100%; }
        .dtm-file-row { grid-template-columns: minmax(0, 1fr); gap: 3px; }
        .dtm-alert { flex-direction: column; }
        .dtm-detail-content { padding: 14px; }
      }
    `;

    function MinutesIcon(props) {
      const size = props && props.size ? props.size : 24;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        xmlns: 'http://www.w3.org/2000/svg',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', {
          d: 'M6.75 3.25h7.1l4.4 4.4v12.1a1 1 0 0 1-1 1h-10.5a1 1 0 0 1-1-1V4.25a1 1 0 0 1 1-1Z',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M13.75 3.5v4.25h4.25',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M8.5 11.25v4.5M11.25 9v9M14 10.25v6.5M16.75 12v3',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
        }),
      );
    }

    function PanelIcon(props) {
      return h(MinutesIcon, { size: props && props.size ? props.size : 20 });
    }

    function asArray(value) {
      return Array.isArray(value) ? value : [];
    }

    function sanitizeError(error) {
      const raw = error && typeof error.message === 'string' && error.message
        ? error.message
        : String(error || 'Unknown error');
      return raw
        .replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '')
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 500) || 'Unknown error';
    }

    function messageOf(error) {
      return sanitizeError(error);
    }

    function validDate(value) {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(value, language, fallback) {
      const date = validDate(value);
      if (!date) return fallback;
      try {
        return new Intl.DateTimeFormat(language || undefined, {
          year: 'numeric', month: 'short', day: '2-digit',
          hour: '2-digit', minute: '2-digit',
        }).format(date);
      } catch (_) {
        return date.toLocaleString();
      }
    }

    function formatClockDuration(value) {
      const totalSeconds = Math.max(0, Math.round((Number(value) || 0) / 1000));
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      const mm = String(minutes).padStart(2, '0');
      const ss = String(seconds).padStart(2, '0');
      return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
    }

    function plainTextPreview(value) {
      return String(value || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/!\[([^\[\]]*)\]\([^\[\]\(\)\s]+\)/g, '$1')
        .replace(/\[([^\[\]]+)\]\([^\[\]\(\)\s]+\)/g, '$1')
        .replace(/^\s*#{1,6}\s+/gm, '')
        .replace(/^\s*>\s?/gm, '')
        .replace(/^\s*(?:[-+*]|\d+[.)])\s+/gm, '')
        .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, ' ')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\|/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 240);
    }

    function markdownInline(text) {
      const nodes = [];
      const pattern = /(!?\[[^\[\]]*\]\([^\[\]\(\)\s]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g;
      let offset = 0;
      for (const match of text.matchAll(pattern)) {
        if (match.index > offset) nodes.push(text.slice(offset, match.index));
        const token = match[0];
        const key = `inline-${match.index}`;
        if (token.startsWith('**') || token.startsWith('__')) {
          nodes.push(h('strong', { key }, token.slice(2, -2)));
        } else if (token.startsWith('~~')) {
          nodes.push(h('del', { key }, token.slice(2, -2)));
        } else if (token.startsWith('`')) {
          nodes.push(h('code', { key }, token.slice(1, -1)));
        } else if (token.startsWith('*') || token.startsWith('_')) {
          nodes.push(h('em', { key }, token.slice(1, -1)));
        } else {
          const link = /^(!?)\[([^\[\]]*)\]\(([^\[\]\(\)\s]+)\)$/.exec(token);
          const label = link?.[2] || token;
          if (link?.[1] === '!') {
            nodes.push(label);
          } else if (link && /^https?:\/\//i.test(link[3])) {
            nodes.push(h('a', { key, href: link[3], target: '_blank', rel: 'noreferrer noopener' }, label));
          } else {
            nodes.push(label);
          }
        }
        offset = match.index + token.length;
      }
      if (offset < text.length) nodes.push(text.slice(offset));
      return nodes;
    }

    function markdownTableCells(line) {
      const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
      return trimmed.split('|').map((cell) => cell.trim());
    }

    function isMarkdownTableSeparator(line) {
      const cells = markdownTableCells(line);
      return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
    }

    function MarkdownView(props) {
      const lines = String(props.text || '').replace(/\r\n?/g, '\n').split('\n');
      const blocks = [];
      let paragraph = [];
      let index = 0;
      let key = 0;
      const flushParagraph = () => {
        if (!paragraph.length) return;
        blocks.push(h('p', { key: `p-${key++}` }, markdownInline(paragraph.join(' '))));
        paragraph = [];
      };
      while (index < lines.length) {
        const line = lines[index];
        const trimmed = line.trim();
        if (!trimmed) {
          flushParagraph();
          index += 1;
          continue;
        }
        if (/^\s*```/.test(line)) {
          flushParagraph();
          const code = [];
          index += 1;
          while (index < lines.length && !/^\s*```/.test(lines[index])) {
            code.push(lines[index]);
            index += 1;
          }
          if (index < lines.length) index += 1;
          blocks.push(h('pre', { className: 'dtm-markdown-code', key: `code-${key++}` }, h('code', null, code.join('\n'))));
          continue;
        }
        const heading = /^\s*(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
        if (heading) {
          flushParagraph();
          blocks.push(h(`h${heading[1].length}`, { key: `heading-${key++}` }, markdownInline(heading[2])));
          index += 1;
          continue;
        }
        if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
          flushParagraph();
          blocks.push(h('hr', { key: `hr-${key++}` }));
          index += 1;
          continue;
        }
        if (/^\s*>/.test(line)) {
          flushParagraph();
          const quote = [];
          while (index < lines.length && /^\s*>/.test(lines[index])) {
            quote.push(lines[index].replace(/^\s*>\s?/, ''));
            index += 1;
          }
          blocks.push(h('blockquote', { key: `quote-${key++}` }, h('p', null, markdownInline(quote.join(' ')))));
          continue;
        }
        const list = /^\s*([-+*]|\d+[.)])\s+(.+)$/.exec(line);
        if (list) {
          flushParagraph();
          const ordered = /^\d/.test(list[1]);
          const items = [];
          while (index < lines.length) {
            const item = /^\s*([-+*]|\d+[.)])\s+(.+)$/.exec(lines[index]);
            if (!item || /^\d/.test(item[1]) !== ordered) break;
            items.push(item[2]);
            index += 1;
          }
          blocks.push(h(ordered ? 'ol' : 'ul', { key: `list-${key++}` }, items.map((item, itemIndex) => h('li', { key: `item-${itemIndex}` }, markdownInline(item)))));
          continue;
        }
        if (line.includes('|') && index + 1 < lines.length && isMarkdownTableSeparator(lines[index + 1])) {
          flushParagraph();
          const headers = markdownTableCells(line);
          const rows = [];
          index += 2;
          while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
            rows.push(markdownTableCells(lines[index]));
            index += 1;
          }
          blocks.push(h('div', { className: 'dtm-markdown-table-wrap', key: `table-${key++}` },
            h('table', null,
              h('thead', null, h('tr', null, headers.map((cell, cellIndex) => h('th', { key: `th-${cellIndex}` }, markdownInline(cell))))),
              h('tbody', null, rows.map((row, rowIndex) => h('tr', { key: `row-${rowIndex}` }, row.map((cell, cellIndex) => h('td', { key: `td-${cellIndex}` }, markdownInline(cell)))))),
            ),
          ));
          continue;
        }
        paragraph.push(trimmed);
        index += 1;
      }
      flushParagraph();
      return h('div', { className: `dtm-markdown${props.className ? ` ${props.className}` : ''}` }, blocks);
    }

    function formatLongDuration(value, t) {
      const totalSeconds = Math.max(0, Math.round((Number(value) || 0) / 1000));
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      const parts = [];
      if (hours > 0) parts.push(`${hours} ${t('hoursShort')}`);
      if (minutes > 0 || hours > 0) parts.push(`${minutes} ${t('minutesUnit')}`);
      if (seconds > 0 || parts.length === 0) parts.push(`${seconds} ${t('secondsShort')}`);
      return parts.join(' ');
    }

    function formatNumber(value, language, fallback, hasStatus) {
      if (!hasStatus) return fallback;
      const number = Number(value) || 0;
      try {
        return new Intl.NumberFormat(language || undefined).format(number);
      } catch (_) {
        return String(number);
      }
    }

    function normalizeState(value) {
      return String(value || '').trim().toLowerCase();
    }

    function dateRangeStart(range) {
      if (range === 'custom') return null;
      const now = new Date();
      if (range === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const days = range === '7d' ? 7 : 30;
      return now.getTime() - days * 86400000;
    }

    function dateRangeEnd(range, customRange) {
      if (range === 'custom') return customRangeEnd(customRange);
      if (range === 'today') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.getTime();
      }
      return null;
    }

    function dateInputValue(value) {
      const date = value instanceof Date ? value : new Date(value);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    function customRangeStart(range) {
      return new Date(`${range.start}T00:00:00`).getTime();
    }

    function customRangeEnd(range) {
      const end = new Date(`${range.end}T00:00:00`);
      end.setDate(end.getDate() + 1);
      return end.getTime();
    }

    function isNewerVersion(candidate, current) {
      const parse = (value) => {
        if (typeof value !== 'string' || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(value)) return null;
        const separator = value.indexOf('-');
        const main = separator < 0 ? value : value.slice(0, separator);
        const pre = separator < 0 ? '' : value.slice(separator + 1);
        return { numbers: main.split('.').map(Number), pre };
      };
      const left = parse(candidate);
      const right = parse(current);
      if (!left || !right) return false;
      for (let index = 0; index < 3; index += 1) {
        if (left.numbers[index] !== right.numbers[index]) return left.numbers[index] > right.numbers[index];
      }
      if (left.pre === right.pre) return false;
      if (!left.pre) return Boolean(right.pre);
      if (!right.pre) return false;
      return left.pre > right.pre;
    }

    function stateKind(value) {
      const state = normalizeState(value);
      if (state.includes('whitelist') || state.includes('allowlist')) return 'whitelist';
      if (state.includes('requires-union-id') || state.includes('union-id-required')) return 'requires-union-id';
      if (state.includes('permission-denied') || state.includes('forbidden') || state.includes('denied')) return 'permission-denied';
      if (state === 'unknown') return 'unknown';
      if (state.includes('unavailable') || state.includes('unsupported') || state.includes('disabled')) return 'unavailable';
      if (state.includes('error') || state.includes('fail')) return 'error';
      if (state.includes('pending') || state.includes('processing') || state.includes('running') || state.includes('download') || state.includes('sync')) return 'pending';
      return 'missing';
    }

    function stringList(value) {
      return asArray(value).map((item) => {
        if (typeof item === 'string' || typeof item === 'number') return String(item);
        if (item && typeof item.name === 'string') return item.name;
        return '';
      }).filter(Boolean);
    }

    function parseTags(value) {
      const seen = new Set();
      const tags = [];
      String(value || '').split(/[,，]/).forEach((part) => {
        const tag = part.trim();
        if (tag && !seen.has(tag)) {
          seen.add(tag);
          tags.push(tag);
        }
      });
      return tags;
    }

    function Alert(props) {
      const type = props.type || 'warning';
      return h('div', {
        className: `dtm-alert${type === 'error' ? ' dtm-alert-error' : ''}${type === 'success' ? ' dtm-alert-success' : ''}`,
        role: type === 'error' ? 'alert' : 'status',
      },
        h('div', null,
          props.title ? h('strong', { className: 'dtm-alert-title' }, props.title) : null,
          h('div', { className: 'dtm-alert-message' }, props.children),
        ),
        props.onRetry || props.onDismiss ? h('div', { className: 'dtm-alert-actions' },
          props.onRetry ? h('button', { type: 'button', className: 'dtm-button dtm-button-small', onClick: props.onRetry }, props.retryLabel) : null,
          props.onDismiss ? h('button', { type: 'button', className: 'dtm-button dtm-button-small', onClick: props.onDismiss, 'aria-label': props.dismissLabel }, '×') : null,
        ) : null,
      );
    }

    function EmptyState(props) {
      return h('div', { className: 'dtm-empty' },
        h('div', null,
          props.loading ? h('span', { className: 'dtm-spinner', 'aria-hidden': 'true' }) : null,
          h('h3', { className: 'dtm-empty-title' }, props.title),
          h('p', { className: 'dtm-empty-description' }, props.description),
          props.actionLabel ? h('button', { type: 'button', className: 'dtm-button', onClick: props.onAction }, props.actionLabel) : null,
        ),
      );
    }

    function Badge(props) {
      return h('span', { className: `dtm-badge${props.tone ? ` dtm-badge-${props.tone}` : ''}` }, props.label);
    }

    const CATEGORY_TRANSLATION_KEYS = {
      '未分类': 'uncategorized',
      '会议': 'categoryMeeting',
      '访谈': 'categoryInterview',
      '课程': 'categoryCourse',
      '灵感': 'categoryInspiration',
      '其他': 'categoryOther',
    };

    function categoryText(value, t) {
      const key = CATEGORY_TRANSLATION_KEYS[value];
      return key ? t(key) : value || t('uncategorized');
    }

    function categoryOptions(fixedCategories, current, t) {
      const fixed = asArray(fixedCategories).filter((item) => typeof item === 'string');
      const options = fixed.map((value) => h('option', { key: value, value }, categoryText(value, t)));
      if (current && !fixed.includes(current)) {
        options.push(h('option', { key: current, value: current, disabled: true }, `${t('legacyCategory')}: ${current}`));
      }
      return options;
    }

    function InlineMetadataEditor(props) {
      const [draft, setDraft] = React.useState(props.initialValue);
      const [submitting, setSubmitting] = React.useState(false);
      const inputRef = React.useRef(null);
      const busy = submitting || props.pending;
      const inputId = `${props.id}-input`;
      React.useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, []);

      async function submit(event) {
        event.preventDefault();
        if (busy) return;
        setSubmitting(true);
        const succeeded = await props.onSave(draft);
        setSubmitting(false);
        if (succeeded) props.onDone();
      }

      return h('form', {
        className: 'dtm-inline-editor',
        onSubmit: submit,
        'aria-busy': busy,
        onKeyDown: (event) => {
          if (event.key === 'Escape' && !busy) {
            event.preventDefault();
            props.onCancel();
          }
        },
      },
        h('label', { className: 'dtm-sr-only', htmlFor: inputId }, props.label),
        h('input', {
          ref: inputRef,
          id: inputId,
          className: 'dtm-input',
          type: 'text',
          value: draft,
          maxLength: props.maxLength,
          placeholder: props.placeholder,
          disabled: busy,
          onChange: (event) => setDraft(event.target.value),
        }),
        h('div', { className: 'dtm-inline-editor-actions' },
          h('button', { type: 'submit', className: 'dtm-button dtm-button-small', disabled: busy }, busy ? props.t('savingMetadata') : props.t('save')),
          h('button', { type: 'button', className: 'dtm-button dtm-button-small', disabled: busy, onClick: props.onCancel }, props.t('cancel')),
        ),
      );
    }

    function RecordRow(props) {
      const record = props.record;
      const t = props.t;
      const selected = props.selected;
      const [editor, setEditor] = React.useState(null);
      const noteTriggerRef = React.useRef(null);
      const tagsTriggerRef = React.useRef(null);
      const audioKind = stateKind(record.audioState);
      const titleId = `dtm-${record.id}-title`;
      const metaId = `dtm-${record.id}-meta`;
      const statusId = `dtm-${record.id}-status`;
      const previewId = `dtm-${record.id}-preview`;
      const audioTone = record.hasAudio ? 'success' : audioKind === 'whitelist' ? 'warn' : audioKind === 'error' ? 'error' : '';
      const audioLabel = record.hasAudio ? t('audioReady') : audioKind === 'whitelist' ? t('audioWhitelist') : t('audioMissing');
      const transcriptLabel = record.hasTranscript ? t('transcriptReady') : record.hasTranscriptSummary ? t('transcriptSummaryOnly') : t('transcriptNone');
      const showAudio = record.hasAudio || audioKind === 'whitelist' || audioKind === 'error';
      const showTranscript = record.hasTranscript || record.hasTranscriptSummary;
      const showSummary = record.hasSummary;
      const displayTitle = record.note || record.title || t('untitled');
      const tags = stringList(record.tags);
      const currentCategory = record.category || '未分类';
      const statusText = [
        record.hasAudio ? t('audioReady') : audioKind === 'whitelist' ? t('audioWhitelist') : t('audioMissing'),
        record.hasTranscript ? t('transcriptReady') : record.hasTranscriptSummary ? t('transcriptSummaryOnly') : t('transcriptNone'),
        record.hasSummary ? t('summaryReady') : t('summaryNone'),
        record.syncError ? `${t('syncError')}: ${record.syncError}` : '',
      ].filter(Boolean).join(', ');
      const describedBy = [metaId, statusId, ...(record.preview ? [previewId] : [])].join(' ');

      function closeEditor(kind) {
        setEditor(null);
        setTimeout(() => {
          const ref = kind === 'note' ? noteTriggerRef : tagsTriggerRef;
          ref.current?.focus();
        }, 0);
      }

      async function saveNote(value) {
        return props.onSaveMetadata(record.id, { note: value });
      }

      async function saveTags(value) {
        return props.onSaveMetadata(record.id, { tags: parseTags(value) });
      }

      return h('li', { className: 'dtm-list-item' },
        h('article', { className: `dtm-record${selected ? ' dtm-record-selected' : ''}`, 'aria-busy': props.pending },
          h('button', {
            type: 'button',
            className: 'dtm-record-open',
            onClick: () => props.onSelect(record.id),
            'aria-current': selected ? 'true' : undefined,
            'aria-labelledby': titleId,
            'aria-describedby': describedBy,
          }),
          h('div', { className: 'dtm-record-content' },
            h('div', { className: 'dtm-record-title-row' },
              h('span', { className: editor === 'note' ? 'dtm-sr-only' : 'dtm-record-title', id: titleId }, displayTitle),
              editor === 'note' ? h(InlineMetadataEditor, {
                id: `dtm-${record.id}-note`,
                label: t('editNote'),
                initialValue: record.note || '',
                maxLength: 120,
                placeholder: t('notePlaceholder'),
                pending: props.pending,
                onSave: saveNote,
                onDone: () => closeEditor('note'),
                onCancel: () => closeEditor('note'),
                t,
              }) : h('button', {
                ref: noteTriggerRef,
                type: 'button',
                className: 'dtm-button dtm-button-small dtm-note-button',
                disabled: props.pending,
                onClick: () => setEditor('note'),
              }, record.note ? t('editNote') : t('addNote')),
            ),
            h('span', { className: 'dtm-record-meta', id: metaId },
              h('time', { dateTime: record.startedAt || undefined }, formatDate(record.startedAt, props.language, t('unknownValue'))),
              h('span', null, formatClockDuration(record.durationMs)),
              h('select', {
                className: 'dtm-category dtm-category-select',
                value: currentCategory,
                disabled: props.pending,
                'aria-label': `${t('quickCategory')}: ${displayTitle}`,
                onChange: (event) => { void props.onSaveMetadata(record.id, { category: event.target.value }); },
              }, categoryOptions(props.fixedCategories, currentCategory, t)),
            ),
            h('span', { className: 'dtm-sr-only', id: statusId }, statusText),
            editor === 'tags' ? h(InlineMetadataEditor, {
              id: `dtm-${record.id}-tags`,
              label: t('editTags'),
              initialValue: tags.join(', '),
              placeholder: t('tagsPlaceholder'),
              pending: props.pending,
              onSave: saveTags,
              onDone: () => closeEditor('tags'),
              onCancel: () => closeEditor('tags'),
              t,
            }) : h('button', {
              ref: tagsTriggerRef,
              type: 'button',
              className: 'dtm-tags-trigger',
              disabled: props.pending,
              'aria-label': `${t('editTags')}: ${displayTitle}`,
              onClick: () => setEditor('tags'),
            },
              tags.length ? tags.map((tag) => h('span', { className: 'dtm-tag', key: tag }, tag)) : h('span', { className: 'dtm-tags-empty' }, `+ ${t('addTags')}`),
            ),
            showAudio || showTranscript || showSummary ? h('span', { className: 'dtm-badges' },
              showAudio ? h(Badge, { tone: audioTone, label: audioLabel }) : null,
              showTranscript ? h(Badge, { tone: record.hasTranscript ? 'success' : 'warn', label: transcriptLabel }) : null,
              showSummary ? h(Badge, { tone: 'success', label: t('summaryReady') }) : null,
            ) : null,
            record.preview ? h('span', { className: 'dtm-preview', id: previewId }, plainTextPreview(record.preview)) : null,
            record.syncError ? h('span', { className: 'dtm-row-error' }, `${t('syncError')}: ${record.syncError}`) : null,
          ),
        ),
      );
    }

    function missingText(record, tab, capabilities, t) {
      const state = tab === 'summary' || tab === 'chapters' ? record.summaryState : tab === 'transcript' ? record.transcriptState : record.transcriptSummaryState;
      const kind = stateKind(state);
      if (tab === 'chapters') {
        if (kind === 'error' || kind === 'permission-denied') return t('summaryFailed');
        if (kind === 'pending') return t('summaryPending');
        return t('chaptersMissing');
      }
      if (tab === 'summary') {
        if (capabilities.aiSummary === 'unavailable' || kind === 'unavailable') return t('summaryUnavailable');
        if (kind === 'error' || kind === 'permission-denied') return t('summaryFailed');
        if (kind === 'pending') return t('summaryPending');
        return t('summaryMissing');
      }
      if (tab === 'transcript') {
        const actualKind = stateKind(record.transcriptState);
        const effectiveKind = normalizeState(record.transcriptState) ? actualKind : stateKind(capabilities.fullTranscript);
        if (effectiveKind === 'requires-union-id') return t('transcriptRequiresUnionId');
        if (effectiveKind === 'permission-denied') return t('transcriptPermissionDenied');
        if (effectiveKind === 'unknown') return t('transcriptUnknown');
        if (effectiveKind === 'unavailable') return t('transcriptUnavailable');
        if (kind === 'error') return t('transcriptFailed');
        if (kind === 'pending') return t('transcriptPending');
        if (record.hasTranscriptSummary) return t('transcriptOnlySummary');
        return t('transcriptMissing');
      }
      if (kind === 'unavailable') return t('transcriptSummaryUnavailable');
      if (kind === 'error' || kind === 'permission-denied') return t('transcriptSummaryFailed');
      if (kind === 'pending') return t('transcriptSummaryPending');
      return t('transcriptSummaryMissing');
    }

    function LocalAudio(props) {
      const [blobUrl, setBlobUrl] = React.useState('');
      const [streamFallback, setStreamFallback] = React.useState(false);
      const canUseBlob = /^\/dingtalk-minutes\/audio\//.test(props.src || '')
        && Number.isFinite(props.sizeBytes) && props.sizeBytes > 0 && props.sizeBytes <= 32 * 1024 * 1024;

      React.useEffect(() => {
        if (!canUseBlob) return undefined;
        let active = true;
        let objectUrl = '';
        const controller = new AbortController();
        setBlobUrl('');
        setStreamFallback(false);
        fetch(props.src, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
          .then((response) => {
            if (!response.ok) throw new Error(`Audio HTTP ${response.status}`);
            return response.blob();
          })
          .then((blob) => {
            if (!blob.size) throw new Error('Empty audio');
            objectUrl = URL.createObjectURL(blob);
            if (active) setBlobUrl(objectUrl);
            else {
              URL.revokeObjectURL(objectUrl);
              objectUrl = '';
            }
          })
          .catch(() => {
            if (active) setStreamFallback(true);
          });
        return () => {
          active = false;
          controller.abort();
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
      }, [props.src, canUseBlob]);

      const source = blobUrl || (!canUseBlob || streamFallback ? props.src : undefined);
      return h('div', { className: 'dtm-audio-wrap' },
        h('audio', {
          className: 'dtm-audio',
          controls: true,
          preload: 'metadata',
          src: source,
          'aria-label': props.label,
        }),
        h('div', { className: 'dtm-audio-meta' }, `${props.durationLabel}: ${formatClockDuration(props.durationMs)}`),
      );
    }

    function initialDetailTab(record) {
      return record?.hasGeneratedSummary && record.summaryJob?.state !== 'pending' ? 'generatedSummary' : 'summary';
    }

    function DetailContent(props) {
      const record = props.record;
      const t = props.t;
      const uid = props.uid;
      const tabButtons = React.useRef({});
      const tabs = [
        { id: 'summary', label: t('tabSummary'), text: record.summaryText },
        { id: 'chapters', label: t('tabChapters'), text: record.chaptersText },
        { id: 'transcript', label: t('tabTranscript'), text: record.transcriptText },
        { id: 'transcriptSummary', label: t('tabTranscriptSummary'), text: record.transcriptSummaryText },
        ...(record.hasGeneratedSummary ? [
          { id: 'generatedSummary', label: t('tabGeneratedSummary'), text: record.generatedSummaryText },
          { id: 'visualSummary', label: t('tabVisualSummary'), text: '' },
        ] : []),
      ];
      const active = tabs.find((tab) => tab.id === props.activeTab) || tabs[0];
      const files = record.localFiles || {};
      const fileRows = [
        ['fileAudio', files.audio],
        ['fileTranscript', files.transcript],
        ['fileTranscriptSummary', files.transcriptSummary],
        ['fileSummary', files.summary],
        ['fileSummaryJson', files.summaryJson],
        ['fileGeneratedSummary', files.aiSummary],
        ['fileGeneratedSummaryJson', files.aiSummaryJson],
        ['fileVisualSummary', files.visualSummary],
        ['fileMetadata', files.metadata],
      ].filter((row) => typeof row[1] === 'string' && row[1]);
      const speakers = stringList(record.speakers);
      const audioKind = stateKind(record.audioState);
      const summaryPending = record.summaryJob?.state === 'pending';
      const summaryUnavailable = !props.capabilities.summarySession;
      const summaryDisabled = props.summaryLaunching || summaryPending || summaryUnavailable || !record.summarySourceKind;
      let summaryButtonTitle = '';
      if (summaryUnavailable) summaryButtonTitle = t('summarySessionUnavailable');
      else if (!record.summarySourceKind) summaryButtonTitle = t('summarySourceMissing');
      let audioMissing = t('audioMissingDefault');
      if (props.capabilities.audioDownload === 'whitelist-required' || audioKind === 'whitelist') audioMissing = t('audioNeedsWhitelist');
      else if (audioKind === 'error') audioMissing = t('audioFailed');
      else if (audioKind === 'pending') audioMissing = t('audioPending');

      function onTabKeyDown(event) {
        let index = tabs.findIndex((tab) => tab.id === props.activeTab);
        if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') index = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = tabs.length - 1;
        else return;
        event.preventDefault();
        props.onTabChange(tabs[index].id);
        tabButtons.current[tabs[index].id]?.focus();
      }

      return h('div', { className: 'dtm-detail-content' },
        h('div', { className: 'dtm-detail-title-row' },
          h('h2', { className: 'dtm-detail-heading' }, record.title || t('untitled')),
          h('button', {
            type: 'button',
            className: 'dtm-button dtm-button-primary dtm-summary-button',
            disabled: summaryDisabled,
            title: summaryButtonTitle || undefined,
            onClick: props.onResummarize,
          }, props.summaryLaunching ? t('startingSummary') : summaryPending ? t('summaryWaiting') : t('resummarize')),
        ),
        h('p', { className: 'dtm-detail-subheading' },
          `${formatDate(record.startedAt, props.language, t('unknownValue'))} · ${formatClockDuration(record.durationMs)} · ${record.category || t('uncategorized')}`,
        ),
        record.syncError ? h(Alert, { type: 'error', title: t('syncError') }, record.syncError) : null,
        h('section', { className: 'dtm-summary-status', 'aria-live': 'polite' },
          h('p', { className: 'dtm-summary-source' }, `${t('summarySource')}: ${record.summarySourceKind || t('unknownValue')}`),
          record.summarySourceKind && record.summarySourceKind !== '完整 ASR' ? h('p', { className: 'dtm-summary-fallback' }, t('summarySourceFallback')) : null,
          !record.summarySourceKind ? h('p', { className: 'dtm-summary-fallback' }, t('summarySourceMissing')) : null,
          summaryUnavailable ? h('p', { className: 'dtm-summary-fallback' }, t('summarySessionUnavailable')) : null,
          summaryPending ? h('p', { className: 'dtm-summary-pending', role: 'status' }, t('summaryPending')) : null,
          record.summaryJob?.state === 'error' ? h(Alert, { type: 'error', title: t('resummarize') }, record.summaryJob.error || t('summarySessionUnavailable')) : null,
          record.hasGeneratedSummary && !summaryPending ? h('p', { className: 'dtm-summary-saved' }, `${t('summarySaved')} ${formatDate(record.generatedSummaryUpdatedAt, props.language, '')}`) : null,
        ),
        h('section', { className: 'dtm-detail-section', 'aria-labelledby': `${uid}-audio-title` },
          h('h3', { className: 'dtm-section-title', id: `${uid}-audio-title` }, t('audioSection')),
          record.hasAudio ? record.audioUrl ? h(LocalAudio, {
            key: `${record.id}:${record.audioUrl}`,
            src: record.audioUrl,
            sizeBytes: record.audioSizeBytes,
            durationMs: record.durationMs,
            durationLabel: t('statsDuration'),
            label: t('audioSection'),
          }) : h('p', { className: 'dtm-missing' }, t('audioUnavailable')) : h('p', { className: 'dtm-missing' }, audioMissing),
        ),
        h('section', { className: 'dtm-detail-section' },
          h('div', { className: 'dtm-tabs', role: 'tablist', 'aria-label': t('detailsSection'), onKeyDown: onTabKeyDown },
            tabs.map((tab) => h('button', {
              key: tab.id,
              type: 'button',
              role: 'tab',
              id: `${uid}-tab-${tab.id}`,
              className: `dtm-tab${active.id === tab.id ? ' dtm-tab-active' : ''}`,
              'aria-selected': active.id === tab.id,
              'aria-controls': `${uid}-panel-${tab.id}`,
              tabIndex: active.id === tab.id ? 0 : -1,
              ref: (button) => { tabButtons.current[tab.id] = button; },
              onClick: () => props.onTabChange(tab.id),
            }, tab.label)),
          ),
          h('div', {
            role: 'tabpanel',
            id: `${uid}-panel-${active.id}`,
            'aria-labelledby': `${uid}-tab-${active.id}`,
            tabIndex: 0,
          },
            active.id === 'visualSummary'
              ? record.visualSummaryUrl
                ? h('img', { className: 'dtm-visual-summary', src: record.visualSummaryUrl, alt: `${record.title || t('untitled')} · ${t('tabVisualSummary')}` })
                : h('p', { className: 'dtm-missing' }, t('visualSummaryMissing'))
              : active.text
                ? h(MarkdownView, { className: 'dtm-transcript', text: active.text })
                : h('p', { className: 'dtm-missing' }, active.id === 'generatedSummary' ? t('generatedSummaryMissing') : missingText(record, active.id, props.capabilities, t)),
          ),
        ),
        h('section', { className: 'dtm-detail-section', 'aria-labelledby': `${uid}-info-title` },
          h('h3', { className: 'dtm-section-title', id: `${uid}-info-title` }, t('detailsSection')),
          h('dl', { className: 'dtm-info-grid' },
            h('div', null, h('dt', { className: 'dtm-info-term' }, t('startedAt')), h('dd', { className: 'dtm-info-value' }, formatDate(record.startedAt, props.language, t('unknownValue')))),
            h('div', null, h('dt', { className: 'dtm-info-term' }, t('duration')), h('dd', { className: 'dtm-info-value' }, formatLongDuration(record.durationMs, t))),
            h('div', null, h('dt', { className: 'dtm-info-term' }, t('speakers')), h('dd', { className: 'dtm-info-value' }, speakers.length ? speakers.join(', ') : t('unknownValue'))),
          ),
          h('form', { onSubmit: props.onSaveMetadata },
            h('div', { className: 'dtm-edit-grid' },
              h('div', { className: 'dtm-field' },
                h('label', { className: 'dtm-label', htmlFor: `${uid}-edit-category` }, t('category')),
                h('select', {
                  id: `${uid}-edit-category`,
                  className: 'dtm-select',
                  value: props.editCategory,
                  onChange: (event) => props.onEditCategory(event.target.value),
                }, categoryOptions(props.fixedCategories, props.editCategory, t)),
              ),
              h('div', { className: 'dtm-field' },
                h('label', { className: 'dtm-label', htmlFor: `${uid}-edit-tags` }, t('tags')),
                h('input', {
                  id: `${uid}-edit-tags`,
                  className: 'dtm-input',
                  type: 'text',
                  value: props.editTags,
                  placeholder: t('tagsPlaceholder'),
                  onChange: (event) => props.onEditTags(event.target.value),
                }),
              ),
              h('div', { className: 'dtm-field dtm-edit-note' },
                h('label', { className: 'dtm-label', htmlFor: `${uid}-edit-note` }, t('note')),
                h('input', {
                  id: `${uid}-edit-note`,
                  className: 'dtm-input',
                  type: 'text',
                  maxLength: 120,
                  value: props.editNote,
                  placeholder: t('notePlaceholder'),
                  onChange: (event) => props.onEditNote(event.target.value),
                }),
              ),
            ),
            h('button', { type: 'submit', className: 'dtm-button dtm-edit-button', disabled: props.savingMetadata }, props.savingMetadata ? t('savingMetadata') : t('saveMetadata')),
          ),
        ),
        h('section', { className: 'dtm-detail-section' },
          h('details', { className: 'dtm-files' },
            h('summary', { className: 'dtm-files-summary' }, h('span', { className: 'dtm-section-title' }, t('localFiles'))),
            h('div', { className: 'dtm-files-body' },
              h('p', { className: 'dtm-section-description' }, t('localFilesDescription')),
              fileRows.length ? h('ul', { className: 'dtm-file-list' }, fileRows.map((row) => h('li', { className: 'dtm-file-row', key: row[0] },
                h('span', { className: 'dtm-file-label' }, t(row[0])),
                h('code', { className: 'dtm-code' }, row[1]),
              ))) : h('p', { className: 'dtm-missing' }, t('localFilesEmpty')),
            ),
          ),
        ),
      );
    }

    function DateRangePicker(props) {
      const [open, setOpen] = React.useState(false);
      const [month, setMonth] = React.useState(() => new Date(`${props.customRange.start.slice(0, 7)}-01T00:00:00`));
      const [draftStart, setDraftStart] = React.useState(props.customRange.start);
      const [draftEnd, setDraftEnd] = React.useState(props.customRange.end);
      const triggerRef = React.useRef(null);
      const popoverRef = React.useRef(null);
      const t = props.t;
      const today = dateInputValue(new Date());

      function openPicker() {
        setDraftStart(props.customRange.start);
        setDraftEnd(props.customRange.end);
        setMonth(new Date(`${props.customRange.start.slice(0, 7)}-01T00:00:00`));
        setOpen(true);
      }

      function closePicker() {
        setOpen(false);
        triggerRef.current?.focus();
      }

      React.useEffect(() => {
        if (open) popoverRef.current?.focus();
      }, [open]);

      function shiftMonth(amount) {
        setMonth(current => new Date(current.getFullYear(), current.getMonth() + amount, 1));
      }

      function selectDay(value) {
        if (!draftStart || (draftStart && draftEnd) || value < draftStart) {
          setDraftStart(value);
          setDraftEnd('');
        } else {
          setDraftEnd(value);
        }
      }

      const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
      const leading = (firstDay.getDay() + 6) % 7;
      const gridStart = new Date(firstDay);
      gridStart.setDate(gridStart.getDate() - leading);
      const days = Array.from({ length: 42 }, (_, index) => {
        const date = new Date(gridStart);
        date.setDate(date.getDate() + index);
        return { value: dateInputValue(date), day: date.getDate(), currentMonth: date.getMonth() === month.getMonth() };
      });
      const inRange = value => draftStart && draftEnd && value >= draftStart && value <= draftEnd;
      const isEdge = value => value === draftStart || value === draftEnd;
      const isComplete = Boolean(draftStart && draftEnd);
      const currentMonthIndex = month.getFullYear() * 12 + month.getMonth();
      const todayMonthIndex = new Date().getFullYear() * 12 + new Date().getMonth();
      const custom = props.range === 'custom';
      const quickLabel = t(props.range === 'today' ? 'rangeToday' : props.range === '7d' ? 'range7d' : 'range30d');

      return h('div', { className: 'dtm-dp' },
        h('button', {
          type: 'button', ref: triggerRef, className: `dtm-button dtm-dp-trigger${open ? ' dtm-dp-trigger-on' : ''}`,
          onClick: () => open ? closePicker() : openPicker(),
          'aria-expanded': open, 'aria-haspopup': 'dialog', 'aria-label': t('dateRange'),
        },
          h('span', { className: `dtm-dp-half${custom && props.customRange.start ? '' : ' dtm-dp-half-empty'}` }, custom ? props.customRange.start || t('rangeStart') : quickLabel),
          custom ? h('span', { className: 'dtm-dp-sep', 'aria-hidden': 'true' }, '→') : null,
          custom ? h('span', { className: `dtm-dp-half${props.customRange.end ? '' : ' dtm-dp-half-empty'}` }, props.customRange.end || t('rangeEnd')) : null,
          h('span', { 'aria-hidden': 'true' }, '⌄'),
        ),
        open ? h('button', { type: 'button', className: 'dtm-dp-backdrop', 'aria-label': t('rangeClose'), onClick: closePicker }) : null,
        open ? h('div', {
          className: 'dtm-dp-popover', role: 'dialog', 'aria-modal': 'false', 'aria-label': t('dateRange'),
          ref: popoverRef, tabIndex: -1, onKeyDown: event => { if (event.key === 'Escape') closePicker(); },
        },
          h('div', { className: 'dtm-dp-nav' },
            h('button', { type: 'button', className: 'dtm-dp-navbtn', onClick: () => shiftMonth(-1), 'aria-label': t('previousMonth') }, '‹'),
            h('div', { className: 'dtm-dp-month' }, `${month.getFullYear()}/${String(month.getMonth() + 1).padStart(2, '0')}`),
            h('button', { type: 'button', className: 'dtm-dp-navbtn', onClick: () => shiftMonth(1), disabled: currentMonthIndex >= todayMonthIndex, 'aria-label': t('nextMonth') }, '›'),
          ),
          h('div', { className: 'dtm-dp-wds', 'aria-hidden': 'true' }, t('weekdays').map(day => h('span', { className: 'dtm-dp-wd', key: day }, day))),
          h('div', { className: 'dtm-dp-grid' }, days.map(day => {
            const future = day.value > today;
            const edge = isEdge(day.value);
            return h('button', {
              key: day.value, type: 'button', disabled: future,
              className: `dtm-dp-cell${day.currentMonth ? '' : ' dtm-dp-outside'}${future ? ' dtm-dp-future' : ''}${inRange(day.value) ? ' dtm-dp-in' : ''}${edge ? ' dtm-dp-edge' : ''}${day.value === today ? ' dtm-dp-today' : ''}`,
              onClick: () => selectDay(day.value),
              'aria-label': day.value, 'aria-pressed': edge,
            }, day.day);
          })),
          h('div', { className: 'dtm-dp-quick' },
            ['today', '7d', '30d'].map(value => h('button', {
              key: value, type: 'button', className: `dtm-button dtm-button-small${props.range === value ? ' dtm-button-primary' : ''}`,
              onClick: () => { props.onQuickRange(value); closePicker(); },
            }, t(`range${value === 'today' ? 'Today' : value === '7d' ? '7d' : '30d'}`))),
          ),
          h('div', { className: 'dtm-dp-foot' },
            h('span', { className: 'dtm-dp-hint' }, isComplete ? `${draftStart} → ${draftEnd}` : t('rangeIncomplete')),
            h('button', { type: 'button', className: 'dtm-button dtm-button-small', disabled: !isComplete, onClick: () => { props.onCustomRange({ start: draftStart, end: draftEnd }); closePicker(); } }, t('applyRange')),
          ),
        ) : null,
      );
    }

    function RecordingBars(props) {
      const daily = asArray(props.daily).slice(-14);
      const maximum = Math.max(0, ...daily.map((day) => Number(day.durationMs) || 0));
      return h('section', { className: 'dtm-card dtm-chart dtm-bars-card', 'aria-labelledby': `${props.uid}-bars` },
        h('div', { className: 'dtm-chart-heading' },
          h('h2', { className: 'dtm-chart-title', id: `${props.uid}-bars` }, props.t('recordingBars')),
          h('span', { className: 'dtm-chart-meta' }, `${daily.length} / 14 ${props.t('statsActiveDays')}`),
        ),
        h('p', { className: 'dtm-sr-only' }, props.t('recordingBarsDescription')),
        daily.length ? h('div', { className: 'dtm-bars', role: 'img', 'aria-label': daily.map((day) => `${day.day}: ${formatLongDuration(day.durationMs, props.t)}, ${day.count} ${props.t('recordingsUnit')}`).join('; ') },
          daily.map((day) => {
            const duration = Math.max(0, Number(day.durationMs) || 0);
            const height = maximum > 0 ? Math.max(5, Math.round(duration / maximum * 100)) : 5;
            return h('div', { className: 'dtm-bar-column', key: day.day, title: `${day.day} · ${formatLongDuration(duration, props.t)} · ${day.count} ${props.t('recordingsUnit')}` },
              h('span', { className: 'dtm-bar-value' }, duration >= 3600000 ? `${Math.round(duration / 360000) / 10}h` : `${Math.round(duration / 60000)}m`),
              h('span', { className: 'dtm-bar-track', 'aria-hidden': 'true' }, h('span', { className: 'dtm-bar-fill', style: { height: `${height}%` } })),
              h('span', { className: 'dtm-bar-day' }, day.day.slice(5)),
            );
          }),
        ) : h('p', { className: 'dtm-chart-empty' }, props.t('noChartData')),
      );
    }

    function ActivityHeatmap(props) {
      const daily = asArray(props.daily);
      const byDay = new Map(daily.map((day) => [day.day, day]));
      const latest = daily.length ? daily[daily.length - 1].day : dateInputValue(new Date());
      const latestDate = new Date(`${latest}T12:00:00`);
      const mondayOffset = (latestDate.getDay() + 6) % 7;
      const start = new Date(latestDate);
      start.setDate(latestDate.getDate() - mondayOffset - 63);
      const days = Array.from({ length: 70 }, (_, index) => {
        const date = new Date(start);
        date.setDate(start.getDate() + index);
        const key = dateInputValue(date);
        return { day: key, ...(byDay.get(key) || { count: 0, durationMs: 0 }) };
      });
      return h('section', { className: 'dtm-card dtm-chart dtm-heatmap-card', 'aria-labelledby': `${props.uid}-heatmap` },
        h('div', { className: 'dtm-chart-heading' },
          h('h2', { className: 'dtm-chart-title', id: `${props.uid}-heatmap` }, props.t('activityHeatmap')),
          h('span', { className: 'dtm-chart-meta' }, `${props.activeDays || 0} ${props.t('statsActiveDays')}`),
        ),
        h('p', { className: 'dtm-sr-only' }, props.t('activityHeatmapDescription')),
        h('div', { className: 'dtm-heatmap', role: 'img', 'aria-label': daily.length ? daily.map((day) => `${day.day}: ${day.count} ${props.t('recordingsUnit')}, ${formatLongDuration(day.durationMs, props.t)}`).join('; ') : props.t('noChartData') },
          days.map((day) => h('span', {
            key: day.day,
            className: `dtm-heat-cell dtm-heat-${Math.min(4, Number(day.count) || 0)}`,
            title: `${day.day} · ${day.count} ${props.t('recordingsUnit')} · ${formatLongDuration(day.durationMs, props.t)}`,
          }, day.count > 0 ? day.count : '')),
        ),
        h('div', { className: 'dtm-heat-legend', 'aria-hidden': 'true' }, h('span', null, '0'), [0, 1, 2, 3, 4].map((level) => h('span', { className: `dtm-heat-cell dtm-heat-${level}`, key: level })), h('span', null, '4+')),
      );
    }

    function Overview(props) {
      const analytics = props.analytics || {};
      const metrics = [
        ['statsAll', formatNumber(analytics.total, props.language, props.t('unknownValue'), props.ready)],
        ['statsAudio', formatNumber(analytics.withAudio, props.language, props.t('unknownValue'), props.ready)],
        ['statsTranscript', formatNumber(analytics.withTranscript, props.language, props.t('unknownValue'), props.ready)],
        ['statsSummary', formatNumber(analytics.withSummary, props.language, props.t('unknownValue'), props.ready)],
        ['statsGenerated', formatNumber(analytics.withGeneratedSummary, props.language, props.t('unknownValue'), props.ready)],
        ['statsDuration', props.ready ? formatClockDuration(analytics.totalDurationMs) : props.t('unknownValue'), true],
      ];
      return h('section', { className: 'dtm-overview', 'aria-label': props.t('statsAll') },
        h('div', { className: 'dtm-metric-grid' }, metrics.map((item) => h('div', { className: 'dtm-card dtm-stat', key: item[0] },
          h('div', { className: `dtm-stat-value${item[2] ? ' dtm-stat-duration' : ''}`, title: item[2] && props.ready ? formatLongDuration(analytics.totalDurationMs, props.t) : undefined }, item[1]),
          h('div', { className: 'dtm-stat-label' }, props.t(item[0])),
        ))),
        h(RecordingBars, { daily: analytics.daily, t: props.t, uid: props.uid }),
        h(ActivityHeatmap, { daily: analytics.daily, activeDays: analytics.activeDays, t: props.t, uid: props.uid }),
      );
    }

    function DashboardView(props) {
      const rpc = props.rpc;
      const locale = props.locale;
      const subscribe = React.useCallback((listener) => locale.subscribe(listener), [locale]);
      const getSnapshot = React.useCallback(() => locale.getSnapshot(), [locale]);
      const localeSnapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
      const language = localeSnapshot.active || 'zh';
      const t = React.useMemo(() => locale.bind(NAMESPACE), [locale]);
      const uid = `dtm-${React.useId().replace(/:/g, '')}`;
      const viewportNarrow = props.useMediaQuery('(max-width: 899px)');
      const [containerElement, setContainerElement] = React.useState(null);
      const [containerWidth, setContainerWidth] = React.useState(null);
      const narrow = containerWidth === null ? viewportNarrow : containerWidth < 900;

      const [status, setStatus] = React.useState(null);
      const [statusError, setStatusError] = React.useState('');
      const [statusLoading, setStatusLoading] = React.useState(true);
      const [records, setRecords] = React.useState([]);
      const [total, setTotal] = React.useState(0);
      const [facets, setFacets] = React.useState({ categories: [], fixedCategories: [], months: [] });
      const [analytics, setAnalytics] = React.useState(null);
      const [listError, setListError] = React.useState('');
      const [listLoading, setListLoading] = React.useState(true);
      const [searchInput, setSearchInput] = React.useState('');
      const [query, setQuery] = React.useState('');
      const [category, setCategory] = React.useState('');
      const [month, setMonth] = React.useState('');
      const [dateRange, setDateRange] = React.useState('30d');
      const [customRange, setCustomRange] = React.useState(() => ({
        start: dateInputValue(Date.now() - 30 * 86400000), end: dateInputValue(new Date()),
      }));
      const [updateInfo, setUpdateInfo] = React.useState(null);
      const [offset, setOffset] = React.useState(0);
      const [selectedId, setSelectedId] = React.useState(null);
      const [detail, setDetail] = React.useState(null);
      const [detailError, setDetailError] = React.useState('');
      const [detailLoading, setDetailLoading] = React.useState(false);
      const [detailReload, setDetailReload] = React.useState(0);
      const [activeTab, setActiveTab] = React.useState('summary');
      const [syncing, setSyncing] = React.useState(false);
      const [showSettings, setShowSettings] = React.useState(false);
      const [loginAction, setLoginAction] = React.useState('');
      const [connectionError, setConnectionError] = React.useState('');
      const [editCategory, setEditCategory] = React.useState('');
      const [editTags, setEditTags] = React.useState('');
      const [editNote, setEditNote] = React.useState('');
      const [metadataPending, setMetadataPending] = React.useState({});
      const [notice, setNotice] = React.useState(null);
      const [summaryLaunching, setSummaryLaunching] = React.useState(false);
      const summaryPollInFlight = React.useRef(false);

      const mounted = React.useRef(false);
      const selectedIdRef = React.useRef(null);
      const statusSequence = React.useRef(0);
      const loginPollInFlight = React.useRef(false);
      const listSequence = React.useRef(0);
      const detailSequence = React.useRef(0);
      const metadataSaves = React.useRef(new Set());
      const statusInFlight = React.useRef(0);
      const listInFlight = React.useRef(0);
      const listPanelRef = React.useRef(null);
      const detailPanelRef = React.useRef(null);
      const narrowDetailWasOpen = React.useRef(false);

      React.useEffect(() => {
        mounted.current = true;
        return () => {
          mounted.current = false;
          statusSequence.current += 1;
          listSequence.current += 1;
          detailSequence.current += 1;
          statusInFlight.current = 0;
          listInFlight.current = 0;
        };
      }, []);

      React.useEffect(() => {
        if (!containerElement || typeof ResizeObserver === 'undefined') return undefined;
        const updateWidth = () => setContainerWidth(Math.round(containerElement.getBoundingClientRect().width));
        updateWidth();
        const observer = new ResizeObserver((entries) => {
          const width = entries[0]?.contentRect.width;
          if (Number.isFinite(width)) setContainerWidth(Math.round(width));
        });
        observer.observe(containerElement);
        return () => observer.disconnect();
      }, [containerElement]);

      React.useEffect(() => {
        selectedIdRef.current = selectedId;
      }, [selectedId]);

      React.useEffect(() => {
        let cancelled = false;
        async function checkLatestVersion() {
          try {
            const response = await fetch('https://registry.npmjs.org/dsh-dingtalk-minutes/latest', {
              headers: { accept: 'application/vnd.npm.install-v1+json' },
              signal: AbortSignal.timeout(10000),
            });
            if (response.status === 404 || !response.ok) return;
            const data = await response.json();
            if (!cancelled && data && isNewerVersion(data.version, CURRENT_VERSION)) {
              setUpdateInfo({ version: data.version, url: `https://www.npmjs.com/package/dsh-dingtalk-minutes/v/${encodeURIComponent(data.version)}` });
            }
          } catch { /* Offline checks leave the update affordance hidden. */ }
        }
        void checkLatestVersion();
        return () => { cancelled = true; };
      }, []);

      React.useEffect(() => {
        const open = narrow && Boolean(selectedId);
        if (open) detailPanelRef.current?.focus();
        else if (narrow && narrowDetailWasOpen.current) listPanelRef.current?.focus();
        narrowDetailWasOpen.current = open;
      }, [narrow, selectedId]);

      const applyConnectionState = React.useCallback((value) => {
        if (!mounted.current || !value || typeof value !== 'object' || Array.isArray(value)) return;
        setStatus((current) => {
          const base = current || {};
          const next = { ...base, ...value };
          if (value.auth && typeof value.auth === 'object' && !Array.isArray(value.auth)) {
            next.auth = value.auth;
          } else if (base.auth) next.auth = base.auth;
          if (value.login && typeof value.login === 'object' && !Array.isArray(value.login)) {
            next.login = value.login;
          } else if (base.login) next.login = base.login;
          return next;
        });
        setConnectionError('');
      }, []);

      const refreshStatus = React.useCallback(async (silent) => {
        if (silent && statusInFlight.current) return null;
        const sequence = ++statusSequence.current;
        statusInFlight.current = sequence;
        if (!silent) setStatusLoading(true);
        try {
          const value = await rpc('status', { request: {} });
          if (!mounted.current || sequence !== statusSequence.current) return null;
          setStatus(value || {});
          setStatusError('');
          return value;
        } catch (error) {
          if (mounted.current && sequence === statusSequence.current) setStatusError(messageOf(error));
          return null;
        } finally {
          if (statusInFlight.current === sequence) statusInFlight.current = 0;
          if (mounted.current && sequence === statusSequence.current) setStatusLoading(false);
        }
      }, [rpc]);

      const refreshList = React.useCallback(async (options) => {
        const settings = options || {};
        if (settings.silent && listInFlight.current) return null;
        const sequence = ++listSequence.current;
        listInFlight.current = sequence;
        if (!settings.silent) setListLoading(true);
        try {
          const value = await rpc('list', {
            request: {
              query, category, month,
              fromTimestamp: dateRange === 'custom' ? customRangeStart(customRange) : dateRangeStart(dateRange),
              toTimestamp: dateRangeEnd(dateRange, customRange),
              offset, limit: PAGE_SIZE,
            },
          });
          if (!mounted.current || sequence !== listSequence.current) return null;
          const nextRecords = asArray(value && value.records);
          const nextFacets = value && value.facets ? value.facets : {};
          setRecords(nextRecords);
          setTotal(Math.max(0, Number(value && value.total) || 0));
          setFacets({
            categories: asArray(nextFacets.categories).filter((item) => typeof item === 'string'),
            fixedCategories: asArray(nextFacets.fixedCategories).filter((item) => typeof item === 'string'),
            months: asArray(nextFacets.months).filter((item) => typeof item === 'string'),
          });
          setAnalytics(value && value.analytics && typeof value.analytics === 'object' ? value.analytics : null);
          setListError('');
          const currentId = selectedIdRef.current;
          if (!nextRecords.length) {
            if (!settings.silent) {
              setSelectedId(null);
              setDetail(null);
            }
          } else {
            const currentExists = nextRecords.some((record) => record.id === currentId);
            if (currentId && !currentExists && !settings.silent) {
              setSelectedId(null);
              setDetail(null);
            } else if (!currentId && settings.selectFirst && !narrow) setSelectedId(nextRecords[0].id);
          }
          return value;
        } catch (error) {
          if (mounted.current && sequence === listSequence.current) setListError(messageOf(error));
          return null;
        } finally {
          if (listInFlight.current === sequence) listInFlight.current = 0;
          if (mounted.current && sequence === listSequence.current) setListLoading(false);
        }
      }, [rpc, query, category, month, offset, narrow, dateRange, customRange]);

      React.useEffect(() => {
        const timer = setTimeout(() => {
          const nextQuery = searchInput.trim();
          if (nextQuery !== query) {
            setSelectedId(null);
            setDetail(null);
            setOffset(0);
            setQuery(nextQuery);
          }
        }, 350);
        return () => clearTimeout(timer);
      }, [searchInput, query]);

      React.useEffect(() => {
        refreshStatus(false);
      }, [refreshStatus]);

      React.useEffect(() => {
        refreshList({ selectFirst: true });
      }, [refreshList]);

      React.useEffect(() => {
        const timer = setInterval(() => {
          refreshStatus(true);
          refreshList({ silent: true });
        }, POLL_MS);
        return () => clearInterval(timer);
      }, [refreshStatus, refreshList]);

      const loginState = normalizeState(status && status.login && status.login.loginState);
      React.useEffect(() => {
        if (loginState !== 'waiting' && loginState !== 'validating') {
          loginPollInFlight.current = false;
          return undefined;
        }
        let cancelled = false;
        async function pollLogin() {
          if (cancelled || loginPollInFlight.current) return;
          loginPollInFlight.current = true;
          try {
            const value = await rpc('loginStatus', {});
            if (cancelled || !mounted.current) return;
            applyConnectionState(value);
            const nextState = normalizeState(value && value.login && value.login.loginState);
            if (nextState === 'ready') {
              await Promise.all([refreshStatus(false), refreshList({})]);
              if (!cancelled && mounted.current && selectedIdRef.current) setDetailReload((current) => current + 1);
            }
          } catch (error) {
            if (!cancelled && mounted.current) setConnectionError(messageOf(error));
          } finally {
            loginPollInFlight.current = false;
          }
        }
        const timer = setInterval(() => { void pollLogin(); }, 2000);
        return () => {
          cancelled = true;
          clearInterval(timer);
        };
      }, [loginState, rpc, applyConnectionState, refreshStatus, refreshList]);

      React.useEffect(() => {
        setActiveTab('summary');
        setDetail((current) => current && current.id === selectedId ? current : null);
        setDetailError('');
        if (!selectedId) {
          setDetailLoading(false);
          return undefined;
        }
        let cancelled = false;
        const sequence = ++detailSequence.current;
        setDetailLoading(true);
        rpc('get', { id: selectedId }).then((record) => {
          if (cancelled || !mounted.current || sequence !== detailSequence.current) return;
          setDetail(record || null);
          setActiveTab(initialDetailTab(record));
          setEditCategory(record && record.category ? record.category : '未分类');
          setEditTags(stringList(record && record.tags).join(', '));
          setEditNote(record && record.note ? record.note : '');
          setDetailError('');
        }).catch((error) => {
          if (!cancelled && mounted.current && sequence === detailSequence.current) setDetailError(messageOf(error));
        }).finally(() => {
          if (!cancelled && mounted.current && sequence === detailSequence.current) setDetailLoading(false);
        });
        return () => {
          cancelled = true;
        };
      }, [selectedId, detailReload, rpc]);

      const selectedSummaryState = detail && detail.id === selectedId ? detail.summaryJob?.state : null;
      React.useEffect(() => {
        if (!selectedId || selectedSummaryState !== 'pending') return undefined;
        let cancelled = false;
        summaryPollInFlight.current = false;
        async function pollSummary() {
          if (cancelled || summaryPollInFlight.current || selectedIdRef.current !== selectedId) return;
          summaryPollInFlight.current = true;
          try {
            const record = await rpc('get', { id: selectedId });
            if (cancelled || !mounted.current || selectedIdRef.current !== selectedId) return;
            setDetail(record || null);
            if (record) setRecords((current) => current.map((item) => item.id === record.id ? { ...item, ...record } : item));
            if (record?.summaryJob?.state === 'ready') {
              setActiveTab('generatedSummary');
              setNotice({ type: 'success', message: t('summarySaved') });
            }
            await refreshList({ silent: true });
          } catch (error) {
            if (!cancelled && mounted.current) setDetailError(messageOf(error));
          } finally {
            summaryPollInFlight.current = false;
          }
        }
        const timer = setInterval(() => { void pollSummary(); }, 2500);
        return () => {
          cancelled = true;
          clearInterval(timer);
          summaryPollInFlight.current = false;
        };
      }, [selectedId, selectedSummaryState, rpc, refreshList, t]);

      const needsConfiguration = Boolean(status && !status.configured);
      const authState = normalizeState(status && status.auth && status.auth.state);
      const needsConnection = needsConfiguration || ['missing', 'unauthenticated', 'expired', 'invalid', 'error'].includes(authState);
      React.useEffect(() => {
        if (needsConnection) setShowSettings(true);
      }, [needsConnection]);

      const syncRunning = syncing || Boolean(status && status.sync && status.sync.running);
      const loginActive = loginState === 'waiting' || loginState === 'validating';
      const capabilities = status && status.capabilities ? status.capabilities : {};
      const hasFilters = Boolean(query || category || month || dateRange !== '30d');
      const settingsVisible = showSettings || Boolean(statusError && !status);

      function changeCategory(value) {
        setCategory(value);
        setOffset(0);
        setSelectedId(null);
        setDetail(null);
      }

      function changeMonth(value) {
        setMonth(value);
        setOffset(0);
        setSelectedId(null);
        setDetail(null);
      }

      function changeDateRange(value) {
        setDateRange(value);
        setOffset(0);
        setSelectedId(null);
        setDetail(null);
      }

      function applyCustomRange(value) {
        setCustomRange(value);
        changeDateRange('custom');
      }

      function clearFilters() {
        setSearchInput('');
        setQuery('');
        setCategory('');
        setMonth('');
        setDateRange('30d');
        setCustomRange({ start: dateInputValue(Date.now() - 30 * 86400000), end: dateInputValue(new Date()) });
        setOffset(0);
        setSelectedId(null);
        setDetail(null);
      }

      async function handleSync() {
        if (syncRunning) return;
        if (!status || !status.configured) {
          setShowSettings(true);
          setNotice({ type: 'error', message: t('configureFirst') });
          return;
        }
        setSyncing(true);
        setNotice(null);
        try {
          const result = await rpc('sync', { request: {} });
          if (!mounted.current) return;
          setNotice(Number(result && result.errors) > 0
            ? { type: 'warning', message: t('noticeSyncPartial') }
            : { type: 'success', message: t('noticeSyncFinished') });
          await Promise.all([refreshStatus(false), refreshList({ silent: true })]);
          if (mounted.current && selectedIdRef.current) setDetailReload((value) => value + 1);
        } catch (error) {
          if (mounted.current) setNotice({ type: 'error', message: messageOf(error) });
        } finally {
          if (mounted.current) setSyncing(false);
        }
      }

      async function handleRefresh() {
        setNotice(null);
        const results = await Promise.all([refreshStatus(false), refreshList({})]);
        if (!mounted.current) return;
        if (selectedIdRef.current) setDetailReload((value) => value + 1);
        if (results[0] && results[1]) setNotice({ type: 'success', message: t('noticeRefreshFinished') });
        else setNotice({ type: 'error', message: t('refreshFailed') });
      }

      async function handleStartLogin() {
        if (loginAction || loginActive) return;
        setLoginAction('start');
        setNotice(null);
        setConnectionError('');
        setShowSettings(true);
        try {
          const value = await rpc('startLogin', {});
          if (!mounted.current) return;
          applyConnectionState(value);
          const nextState = normalizeState(value && value.login && value.login.loginState);
          if (nextState === 'ready') {
            await Promise.all([refreshStatus(false), refreshList({})]);
            if (mounted.current && selectedIdRef.current) setDetailReload((current) => current + 1);
          } else if (!value || !value.login) {
            await refreshStatus(false);
          }
        } catch (error) {
          if (mounted.current) setConnectionError(messageOf(error));
        } finally {
          if (mounted.current) setLoginAction('');
        }
      }

      async function handleCancelLogin() {
        if (loginAction || !loginActive) return;
        setLoginAction('cancel');
        setConnectionError('');
        try {
          const value = await rpc('cancelLogin', {});
          if (!mounted.current) return;
          applyConnectionState(value);
          if (!value || !value.login) await refreshStatus(false);
        } catch (error) {
          if (mounted.current) setConnectionError(messageOf(error));
        } finally {
          if (mounted.current) setLoginAction('');
        }
      }

      async function handleDisconnect() {
        if (loginAction) return;
        setLoginAction('disconnect');
        setNotice(null);
        setConnectionError('');
        try {
          const value = await rpc('disconnect', {});
          if (!mounted.current) return;
          applyConnectionState(value);
          setNotice({ type: 'success', message: t('noticeDisconnected') });
          await Promise.all([refreshStatus(false), refreshList({ silent: true })]);
        } catch (error) {
          if (mounted.current) setConnectionError(messageOf(error));
        } finally {
          if (mounted.current) setLoginAction('');
        }
      }

      async function handleResummarize() {
        if (!detail || summaryLaunching || detail.summaryJob?.state === 'pending') return;
        if (!capabilities.summarySession) {
          setNotice({ type: 'error', message: t('summarySessionUnavailable') });
          return;
        }
        if (!detail.summarySourceKind) {
          setNotice({ type: 'error', message: t('summarySourceMissing') });
          return;
        }
        setSummaryLaunching(true);
        setNotice(null);
        try {
          const getSnapshot = props.workspaces?.list?.getSnapshot;
          if (typeof getSnapshot !== 'function') throw new Error(t('workspaceUnavailable'));
          const snapshot = getSnapshot.call(props.workspaces.list);
          const workspaces = asArray(snapshot?.items);
          const matches = workspaces.filter((workspace) => workspace?.title === 'DINGTALK' && typeof workspace?.workspaceId === 'string');
          if (!matches.length) throw new Error(t('workspaceMissing'));
          if (matches.length !== 1) throw new Error(t('workspaceMultiple'));
          const result = await rpc('startSummary', {
            request: {
              id: detail.id,
              workspaceId: matches[0].workspaceId,
              clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
          });
          if (!mounted.current) return;
          const summaryJob = result?.record?.summaryJob || { state: 'pending', startedAt: new Date().toISOString(), error: null };
          setDetail((current) => current && current.id === detail.id ? { ...current, summaryJob } : current);
          setRecords((current) => current.map((record) => record.id === detail.id ? { ...record, summaryJob } : record));
          setNotice({ type: 'success', message: t('summaryAccepted') });
          if (typeof props.uiWorkspace?.openSession !== 'function') throw new Error(t('workspaceUnavailable'));
          await props.uiWorkspace.openSession(result.sessionId);
        } catch (error) {
          if (mounted.current) setNotice({ type: 'error', message: messageOf(error) });
        } finally {
          if (mounted.current) setSummaryLaunching(false);
        }
      }

      async function saveMetadata(id, patch) {
        if (!id || metadataSaves.current.has(id)) return false;
        metadataSaves.current.add(id);
        setMetadataPending((current) => ({ ...current, [id]: true }));
        setNotice(null);
        try {
          const updated = await rpc('update', { request: { id, ...patch } });
          if (!mounted.current) return false;
          if (updated) {
            setRecords((current) => current.map((record) => record.id === id ? { ...record, ...updated } : record));
            setDetail((current) => current && current.id === id ? { ...current, ...updated } : current);
          }
          setNotice({ type: 'success', message: t('noticeMetadataSaved') });
          const refreshed = await refreshList({});
          const remainsVisible = asArray(refreshed && refreshed.records).some((record) => record.id === id);
          if (mounted.current && selectedIdRef.current === id && remainsVisible) setDetailReload((value) => value + 1);
          return true;
        } catch (error) {
          if (mounted.current) setNotice({ type: 'error', message: messageOf(error) });
          return false;
        } finally {
          metadataSaves.current.delete(id);
          if (mounted.current) {
            setMetadataPending((current) => {
              const next = { ...current };
              delete next[id];
              return next;
            });
          }
        }
      }

      async function handleSaveMetadata(event) {
        event.preventDefault();
        if (!detail) return;
        const patch = {};
        const nextCategory = editCategory.trim() || '未分类';
        const nextTags = parseTags(editTags);
        if (nextCategory !== (detail.category || '未分类')) patch.category = nextCategory;
        if (JSON.stringify(nextTags) !== JSON.stringify(stringList(detail.tags))) patch.tags = nextTags;
        if (editNote !== (detail.note || '')) patch.note = editNote;
        if (Object.keys(patch).length) await saveMetadata(detail.id, patch);
      }

      const pageStart = total > 0 && records.length ? offset + 1 : 0;
      const pageEnd = offset + records.length;
      const categoryCounts = analytics && analytics.categoryCounts && typeof analytics.categoryCounts === 'object' ? analytics.categoryCounts : {};
      const allCategoryCount = Object.values(categoryCounts).reduce((sum, value) => sum + (Number(value) || 0), 0);
      const initialLoading = !status && !records.length && statusLoading && listLoading;

      return h('div', { className: 'dtm-root' },
        h('style', null, cssText + visualCssText),
        h('div', { className: 'dtm-container', ref: setContainerElement },
          h('header', { className: 'dtm-header' },
            h('div', { className: 'dtm-heading' },
              h('div', { className: 'dtm-brand' }, h(MinutesIcon, { size: 21 })),
              h('div', null,
                h('div', { className: 'dtm-title-line' },
                  h('h1', { className: 'dtm-title' }, t('title')),
                  h('span', { className: 'dtm-version-badge', 'aria-label': `v${CURRENT_VERSION}` }, `v${CURRENT_VERSION}`),
                ),
                h('p', { className: 'dtm-subtitle' }, t('subtitle')),
              ),
            ),
            h('div', { className: 'dtm-actions' },
              updateInfo ? h('a', {
                className: 'dtm-button dtm-update-pill', href: updateInfo.url, target: '_blank', rel: 'noreferrer',
              }, `${t('updateAvailable')} v${updateInfo.version}`) : null,
              status ? h('button', {
                type: 'button', className: 'dtm-button', onClick: () => setShowSettings((value) => !value),
                'aria-expanded': settingsVisible, 'aria-controls': `${uid}-settings`,
              }, settingsVisible ? t('closeSettings') : t('settings')) : null,
              h('button', {
                type: 'button', className: 'dtm-button', onClick: handleRefresh,
                disabled: statusLoading && !status || listLoading && !records.length,
              }, statusLoading || listLoading ? t('refreshing') : t('refresh')),
              h('button', {
                type: 'button', className: 'dtm-button dtm-button-primary', onClick: handleSync,
                disabled: syncRunning || !status && statusLoading,
              }, syncRunning ? t('syncing') : t('syncNow')),
            ),
          ),
          syncRunning ? h('div', { className: 'dtm-progress-wrap', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'dtm-progress-label' }, status && status.sync && status.sync.progress ? status.sync.progress : t('syncProgress')),
            h('div', { className: 'dtm-progress', role: 'progressbar', 'aria-label': t('syncing'), 'aria-valuetext': t('syncing') }),
          ) : null,
          notice ? h(Alert, {
            type: notice.type,
            title: notice.type === 'error' ? t('syncError') : undefined,
            onDismiss: () => setNotice(null),
            dismissLabel: t('dismiss'),
          }, notice.message) : null,
          statusError ? h(Alert, {
            type: 'error', title: t('statusLoadFailed'), onRetry: () => refreshStatus(false), retryLabel: t('retry'),
          }, statusError) : null,
          listError ? h(Alert, {
            type: 'error', title: t('listLoadFailed'), onRetry: () => refreshList({ selectFirst: true }), retryLabel: t('retry'),
          }, listError) : null,
          settingsVisible ? h('section', {
            id: `${uid}-settings`,
            className: 'dtm-card dtm-settings',
            'aria-labelledby': `${uid}-settings-title`,
            'aria-busy': Boolean(loginAction),
          },
            h('h2', { className: 'dtm-section-title', id: `${uid}-settings-title` }, t('settingsTitle')),
            h('p', { className: 'dtm-section-description' }, t('settingsDescription')),
            h('p', { className: 'dtm-section-description', role: 'status', 'aria-live': 'polite' },
              loginState === 'waiting' ? t('waitingForQr')
                : loginState === 'validating' ? t('validatingLogin')
                  : authState === 'expired' ? t('authExpired')
                    : ['invalid', 'error'].includes(authState) ? t('authError')
                      : loginState === 'ready' ? t('loginReady')
                        : loginState === 'cancelled' ? t('loginCancelled')
                          : ['valid', 'authenticated'].includes(authState) ? t('authValid') : t('authMissing'),
            ),
            connectionError ? h(Alert, { type: 'error', title: t('connectionError') }, connectionError) : null,
            status && status.auth && status.auth.error ? h(Alert, { type: 'error', title: t('authError') }, sanitizeError(status.auth.error)) : null,
            status && status.login && status.login.error ? h(Alert, { type: 'error', title: t('connectionError') }, sanitizeError(status.login.error)) : null,
            h('div', { className: 'dtm-settings-footer' },
              loginActive ? h('button', {
                type: 'button', className: 'dtm-button', onClick: handleCancelLogin,
                disabled: Boolean(loginAction),
              }, loginAction === 'cancel' ? t('cancellingLogin') : t('cancelLogin')) : h('button', {
                type: 'button', className: 'dtm-button dtm-button-primary', onClick: handleStartLogin,
                disabled: Boolean(loginAction),
              }, loginAction === 'start' ? t('startingLogin') : status && status.configured ? t('reloginDingTalk') : t('connectDingTalk')),
              status && status.configured ? h('button', {
                type: 'button', className: 'dtm-button', onClick: handleDisconnect,
                disabled: Boolean(loginAction),
              }, loginAction === 'disconnect' ? t('disconnecting') : t('disconnectDingTalk')) : null,
            ),
            status && status.auth && (status.auth.expiresAt || status.auth.checkedAt) ? h('dl', { className: 'dtm-info-grid' },
              status.auth.expiresAt ? h('div', null,
                h('dt', { className: 'dtm-info-term' }, t('authExpiresAt')),
                h('dd', { className: 'dtm-info-value' }, formatDate(status.auth.expiresAt, language, t('unknownValue'))),
              ) : null,
              status.auth.checkedAt ? h('div', null,
                h('dt', { className: 'dtm-info-term' }, t('authCheckedAt')),
                h('dd', { className: 'dtm-info-value' }, formatDate(status.auth.checkedAt, language, t('unknownValue'))),
              ) : null,
            ) : null,
            status && status.dataDir ? h('p', { className: 'dtm-path-note' }, `${t('dataDir')}: `, h('code', { className: 'dtm-code' }, status.dataDir)) : null,
          ) : null,
          h(Overview, { analytics, language, ready: Boolean(analytics), t, uid }),
          h('div', { className: 'dtm-capabilities' },
            capabilities.fullTranscript === 'unavailable' ? h(Alert, { type: 'warning' }, t('capabilityTranscriptUnavailable')) : null,
            capabilities.aiSummary === 'unavailable' ? h(Alert, { type: 'warning' }, t('capabilitySummaryUnavailable')) : null,
          ),
          h('div', { className: 'dtm-sync-meta', 'aria-live': 'polite' },
            h('span', null, `${t('lastSync')}: ${status && status.sync && status.sync.lastFinishedAt ? formatDate(status.sync.lastFinishedAt, language, t('unknownValue')) : t('lastSyncNever')}`),
            status && status.autoSync === false ? h('span', null, t('automaticSyncDisabled')) : status && Number(status.pollIntervalMinutes) > 0 ? h('span', null, `${t('automaticSync')}: ${status.pollIntervalMinutes} ${t('minutesShort')}`) : null,
            status && status.sync && status.sync.lastError ? h('span', { className: 'dtm-sync-error' }, `${t('lastSyncError')}: ${status.sync.lastError}`) : null,
          ),
          initialLoading ? h('div', { className: 'dtm-card' }, h(EmptyState, { loading: true, title: t('loading'), description: t('subtitle') })) : h('div', { className: `dtm-workspace${narrow && selectedId ? ' dtm-has-detail' : ''}` },
            h('section', { ref: listPanelRef, tabIndex: -1, className: 'dtm-card dtm-list-panel', 'aria-labelledby': `${uid}-records-title` },
              h('div', { className: 'dtm-list-filters', role: 'search' },
                h('div', { className: 'dtm-field' },
                  h('label', { className: 'dtm-label', htmlFor: `${uid}-search` }, t('searchLabel')),
                  h('input', {
                    id: `${uid}-search`, className: 'dtm-input', type: 'search', value: searchInput,
                    placeholder: t('searchPlaceholder'), onChange: (event) => setSearchInput(event.target.value),
                  }),
                ),
                h('div', { className: 'dtm-category-chips', role: 'group', 'aria-label': t('categoryLabel') },
                  h('button', {
                    type: 'button', className: `dtm-category-chip${!category ? ' dtm-category-chip-active' : ''}`,
                    'aria-pressed': !category, onClick: () => changeCategory(''),
                  }, `${t('allCategories')} ${allCategoryCount}`),
                  facets.categories.map((item) => h('button', {
                    key: item, type: 'button',
                    className: `dtm-category-chip${category === item ? ' dtm-category-chip-active' : ''}`,
                    'aria-pressed': category === item, onClick: () => changeCategory(item),
                  }, `${categoryText(item, t)} ${Number(categoryCounts[item]) || 0}`)),
                ),
                h('div', { className: 'dtm-filter-row' },
                  h('select', { className: 'dtm-select', value: month, onChange: (event) => changeMonth(event.target.value), 'aria-label': t('monthLabel') },
                    h('option', { value: '' }, t('allMonths')),
                    facets.months.map((item) => h('option', { key: item, value: item }, item)),
                  ),
                  h(DateRangePicker, {
                    range: dateRange, customRange,
                    onQuickRange: changeDateRange, onCustomRange: applyCustomRange, t,
                  }),
                ),
                hasFilters || searchInput ? h('button', { type: 'button', className: 'dtm-button dtm-button-small dtm-clear-button', onClick: clearFilters }, t('clearFilters')) : null,
              ),
              h('div', { className: 'dtm-panel-header' },
                h('h2', { className: 'dtm-panel-title', id: `${uid}-records-title` }, t('recordsTitle')),
                h('span', { className: 'dtm-muted dtm-count' }, `${formatNumber(total, language, t('unknownValue'), true)} ${t('recordCount')}`),
              ),
              records.length ? h('ul', { className: 'dtm-list' }, records.map((record) => h(RecordRow, {
                key: record.id,
                record,
                selected: record.id === selectedId,
                onSelect: setSelectedId,
                fixedCategories: facets.fixedCategories,
                pending: Boolean(metadataPending[record.id]),
                onSaveMetadata: saveMetadata,
                language,
                t,
              }))) : listLoading ? h(EmptyState, { loading: true, title: t('loading'), description: t('subtitle') }) : h(EmptyState, {
                title: hasFilters ? t('noResultsTitle') : t('emptyTitle'),
                description: hasFilters ? t('noResultsDescription') : t('emptyDescription'),
                actionLabel: hasFilters ? t('clearFilters') : undefined,
                onAction: hasFilters ? clearFilters : undefined,
              }),
              total > 0 ? h('nav', { className: 'dtm-pagination', 'aria-label': t('pageStatus') },
                h('span', { className: 'dtm-pagination-status' }, `${pageStart}–${pageEnd} / ${formatNumber(total, language, String(total), true)}`),
                h('div', { className: 'dtm-pagination-buttons' },
                  h('button', {
                    type: 'button', className: 'dtm-button dtm-button-small', disabled: offset === 0 || listLoading,
                    onClick: () => { setSelectedId(null); setDetail(null); setOffset(Math.max(0, offset - PAGE_SIZE)); },
                  }, t('previousPage')),
                  h('button', {
                    type: 'button', className: 'dtm-button dtm-button-small', disabled: offset + PAGE_SIZE >= total || listLoading,
                    onClick: () => { setSelectedId(null); setDetail(null); setOffset(offset + PAGE_SIZE); },
                  }, t('nextPage')),
                ),
              ) : null,
            ),
            h('section', { ref: detailPanelRef, tabIndex: -1, className: 'dtm-card dtm-detail-panel', 'aria-label': t('detailsSection'), 'aria-busy': detailLoading },
              selectedId ? h('button', {
                type: 'button', className: 'dtm-button dtm-button-small dtm-back-button',
                onClick: () => { setSelectedId(null); setDetail(null); },
              }, t('backToList')) : null,
              detailLoading && !detail ? h(EmptyState, { loading: true, title: t('loadingDetail'), description: detail && detail.title || t('selectDescription') }) :
                detailError && !detail ? h('div', null,
                  h(Alert, { type: 'error', title: t('detailLoadFailed'), onRetry: () => setDetailReload((value) => value + 1), retryLabel: t('retry') }, detailError),
                  h(EmptyState, { title: t('detailLoadFailed'), description: t('selectDescription') }),
                ) :
                  detail ? h('div', null,
                    detailError ? h(Alert, { type: 'error', title: t('detailLoadFailed'), onRetry: () => setDetailReload((value) => value + 1), retryLabel: t('retry') }, detailError) : null,
                    h(DetailContent, {
                      record: detail,
                      capabilities,
                      activeTab,
                      onTabChange: setActiveTab,
                      editCategory,
                      editTags,
                      editNote,
                      fixedCategories: facets.fixedCategories,
                      onEditCategory: setEditCategory,
                      onEditTags: setEditTags,
                      onEditNote: setEditNote,
                      savingMetadata: Boolean(metadataPending[detail.id]),
                      summaryLaunching,
                      onResummarize: handleResummarize,
                      onSaveMetadata: handleSaveMetadata,
                      language,
                      t,
                      uid,
                    }),
                  ) : h(EmptyState, { title: t('selectTitle'), description: t('selectDescription') }),
            ),
          ),
        ),
      );
    }

    async function callHost(ctx, endpoint, payload) {
      const result = await ctx.connection.rpc.call('/api', `dingtalkMinutes/${endpoint}`, { args: payload });
      if (!result || result.ok !== true) {
        const hostError = result && result.error ? result.error : {};
        const error = new Error(hostError.message || `DingTalk Minutes ${endpoint} request failed`);
        if (hostError.code) error.code = hostError.code;
        if (hostError.details !== undefined) error.details = hostError.details;
        throw error;
      }
      return result.value;
    }

    return {
      inject: ['slots', 'locale', 'connection', 'uiResponsive', 'workspaces', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NAMESPACE, {
          zh: dictionaries.zh,
          en: dictionaries.en,
        }));

        const rpc = (endpoint, payload) => callHost(ctx, endpoint, payload);
        const Dashboard = (ownerProps) => h(DashboardView, {
          ...ownerProps, rpc, locale: ctx.locale, workspaces: ctx.workspaces, uiWorkspace: ctx.uiWorkspace,
        });

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'dingtalk-minutes',
          locale: NAMESPACE,
        }, Dashboard));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'dingtalk-minutes',
          order: 12,
          locale: NAMESPACE,
          label: () => ctx.locale.bind(NAMESPACE)('sidebarLabel'),
        }, PanelIcon));
      },
    };
  },
});
