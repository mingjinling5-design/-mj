# 前端数据地图

这份文档给重做前端、换 UI 模型或拆页面组件时使用。它只描述浏览器本地预览的 `snapshot` 数据，不是正式云端数据库 schema。

数据来源：

```js
const health = await window.DailyBloomApi.getHealth();
const state = await window.DailyBloomApi.getState();
const snapshot = state.snapshot;
```

对应原始接口是 `GET /api/health` 和 `GET /api/state`。

更新原则：

- 保存记录、删除记录、公开、收回、点赞、评论、设置、内测反馈、备份恢复等写操作通常会返回新的 `snapshot`。
- 草稿保存 `/api/draft` 只返回 `ok: true`，需要继续调用 `/api/state` 或用本地输入状态更新界面。
- 草稿预览 `/api/draft-preview` 返回 `preview`，不写入正式记录。
- 历史筛选 `/api/history` 返回 `history`，适合局部刷新记录页。
- 内测反馈 `/api/feedback` 和 `/api/feedback/export` 是本地读接口，`/api/feedback/submit` 与 `/api/feedback/clear` 会返回新的 `snapshot`。
- 所有本地派生字段都只代表浏览器预览，不代表真实 AI、云端同步、官方审核、订阅消息或系统分享。

## 顶层字段总表

当前 `snapshot` 顶层字段：

| 字段 | 用途 |
| --- | --- |
| `version` | 快照版本，当前为 `browser-preview-v1` |
| `runtime` | 浏览器本地预览说明 |
| `today` | 今日日期 |
| `month` | 当前月份 |
| `currentDraft` | 今天草稿文本 |
| `draftPreview` | 今天草稿预览 |
| `entries` | 所有正式记录，倒序 |
| `recentEntries` | 最近记录 |
| `settings` | 本机设置 |
| `stats` | 记录统计和植物统计 |
| `plant` | 当前植物渲染数据 |
| `identity` | 小花身份 |
| `care` | 今日照看状态 |
| `carePlan` | 今日照看计划 |
| `ambientScene` | 本地季节氛围 |
| `growthMoment` | 成长瞬间 |
| `memoryEcho` | 旧日小回声 |
| `dateContext` | 当前日期上下文 |
| `promptDeck` | 写作灵感卡组 |
| `plantReply` | 本地小花回信 |
| `plantLanguage` | 小花花语 |
| `geneInsight` | 为什么这样长 |
| `potDecoration` | 花盆装饰进度 |
| `plantAlbum` | 小花图鉴进度 |
| `nextGrowth` | 下次生长提示 |
| `growthTimeline` | 成长时间线 |
| `shareText` | 分享文案 |
| `shareCard` | 分享卡片数据 |
| `sharePosterCard` | 海报预览卡数据 |
| `posterReadiness` | 海报能力预检 |
| `monthlyReview` | 当前月土壤小结 |
| `monthlyRhythm` | 当前月记录节奏 |
| `memoryCapsule` | 当前月记忆胶囊 |
| `monthlyLetter` | 当前月小札 |
| `history` | 记录页默认历史快照 |
| `weeklyReview` | 本周花束 |
| `milestones` | 成长徽章 |
| `profileGuide` | 我的页导引 |
| `reminderPreview` | 本地提醒预览 |
| `reminderAuth` | 订阅授权预检 |
| `publicPreview` | 公开前字段预览 |
| `publicStatus` | 自己的公开快照状态 |
| `blooms` | 本地公开花园小花 |
| `gardenVibe` | 花园氛围摘要 |
| `themeGarden` | 本地主题花园 |
| `interactionGuide` | 互动短句提示 |
| `commentPreview` | 评论草稿预览 |
| `commentCare` | 评论照看提示 |
| `sortGuide` | 花园排序说明 |
| `safetySummary` | 本地社区守护摘要 |
| `moderationQueue` | 本地复查队列预览 |
| `dataStatus` | 数据与隐私状态 |
| `cloudReadiness` | 云端预检 |
| `draftBasket` | 本机草稿篮 |
| `privacyNest` | 安心小窝 |
| `feedbackCenter` | 本机内测反馈盒子 |
| `meta` | 最近一次操作提示 |

## 花盆页

核心字段：

- `today`
- `currentDraft`
- `draftPreview`
- `plant`
- `identity`
- `care`
- `carePlan`
- `ambientScene`
- `growthMoment`
- `memoryEcho`
- `dateContext`
- `promptDeck`
- `plantReply`
- `publicPreview`
- `publicStatus`
- `recentEntries`

主要动作：

| 动作 | 接口 | 前端刷新 |
| --- | --- | --- |
| 输入文本预览 | `POST /api/draft-preview` | 局部刷新草稿预览 |
| 保存草稿 | `POST /api/draft` | 更新输入框状态，不生成正式记录 |
| 保存记录 | `POST /api/entry` | 使用返回 `snapshot` 全量刷新 |
| 公开小花 | `POST /api/publish` | 使用返回 `snapshot` 全量刷新 |
| 关闭首访说明 | `POST /api/settings` | 使用返回 `snapshot` 全量刷新 |
| 示例记录 | `POST /api/seed` | 使用返回 `snapshot` 全量刷新 |
| 枯萎演示 | `POST /api/seed-wilted` | 使用返回 `snapshot` 全量刷新 |

设计注意：

- `plant.state.isEmpty` 决定首访空盆。
- `plant.state.isWilted` 只做温柔恢复提醒，不做惩罚。
- `publicPreview.visibleFields` 是公开前说明的核心，不要跳过。
- `growthMoment.note`、`draftPreview.helperText`、`plantReply` 都要保持本地规则边界。

## 小花页

核心字段：

- `plant`
- `identity`
- `plantLanguage`
- `nextGrowth`
- `plantAlbum`
- `potDecoration`
- `growthTimeline`
- `geneInsight`
- `shareText`
- `shareCard`
- `sharePosterCard`
- `posterReadiness`
- `feedbackCenter`

设计注意：

- 小花页主要是只读派生页，重做前端时不要在这里重新计算植物。
- `plant` 负责可视化，`identity` 负责名字、编号、稀有度和性格。
- `geneInsight` 用于解释本地规则，不能写成真实 AI 诊断。
- `posterReadiness.ready === false` 时必须写明系统分享、canvas 海报、保存相册尚未接入。

## 记录页

默认字段：

- `history`
- `monthlyReview`
- `monthlyRhythm`
- `memoryCapsule`
- `monthlyLetter`

`history` 内部字段：

- `version`
- `month`
- `currentMonth`
- `filter`
- `totalEntries`
- `resultSummary`
- `historyEmpty`
- `calendar`
- `monthNav`
- `moodFilters`
- `monthlyReview`
- `monthlyRhythm`
- `memoryCapsule`
- `monthlyLetter`
- `publicTrace`
- `entries`
- `note`

主要动作：

| 动作 | 接口 | 前端刷新 |
| --- | --- | --- |
| 翻月 | `POST /api/history` | 局部刷新 `history` |
| 本月/全部 | `POST /api/history` | 局部刷新 `history` |
| 关键词搜索 | `POST /api/history` | 局部刷新 `history` |
| 心情筛选 | `POST /api/history` | 局部刷新 `history` |
| 删除记录 | `POST /api/entry/delete` | 使用返回 `snapshot` 后再刷新 `history` |
| 借月度小札开头 | `POST /api/draft` 和 `POST /api/draft-preview` | 写入今天草稿，不保存正式记录 |

设计注意：

- `history.entries[].deleteCopy` 是删除确认文案来源。
- 删除公开快照来源记录时，要保留“只删本机记录，不自动收回公开花园快照”的说明。
- `history.publicTrace` 用于展示公开线索，不代表云端同步。

## 花园页

核心字段：

- `blooms`
- `gardenVibe`
- `themeGarden`
- `interactionGuide`
- `commentPreview`
- `commentCare`
- `sortGuide`
- `safetySummary`
- `moderationQueue`

主要动作：

| 动作 | 接口 | 前端刷新 |
| --- | --- | --- |
| 公开自己的小花 | `POST /api/publish` | 使用返回 `snapshot` 全量刷新 |
| 收回公开快照 | `POST /api/unpublish` | 使用返回 `snapshot` 全量刷新 |
| 点赞/取消点赞 | `POST /api/like` | 使用返回 `snapshot` 全量刷新 |
| 评论 | `POST /api/comment` | 使用返回 `snapshot` 全量刷新 |

设计注意：

- `blooms` 是本地花园缓存，不是跨用户真实社区。
- `sortGuide.mode === "popular"` 也只能写“互动多”，不能写排行榜。
- `safetySummary.officialReady === false` 时必须说明官方审核未接入。
- `moderationQueue` 是本地复查预览，正式版仍需要云端审核后台。

## 我的页

核心字段：

- `settings`
- `stats`
- `identity`
- `weeklyReview`
- `milestones`
- `profileGuide`
- `reminderPreview`
- `reminderAuth`
- `draftBasket`
- `publicStatus`
- `dataStatus`
- `privacyNest`
- `cloudReadiness`
- `plantAlbum`
- `potDecoration`
- `shareText`
- `shareCard`
- `sharePosterCard`
- `posterReadiness`

主要动作：

| 动作 | 接口 | 前端刷新 |
| --- | --- | --- |
| 修改展示名/隐私/提醒 | `POST /api/settings` | 使用返回 `snapshot` 全量刷新 |
| 删除草稿 | `POST /api/draft/delete` | 使用返回 `snapshot` 全量刷新 |
| 生成备份 | `GET /api/backup` | 展示 `backupText` 和 `preview` |
| 预览导入 | `POST /api/backup/preview` | 局部展示导入摘要 |
| 确认恢复 | `POST /api/backup/import` | 使用返回 `snapshot` 全量刷新 |
| 读取内测反馈 | `GET /api/feedback` | 展示 `feedback` 摘要和最近列表 |
| 提交内测反馈 | `POST /api/feedback/submit` | 使用返回 `snapshot` 全量刷新 |
| 导出内测反馈 | `GET /api/feedback/export` | 展示 `feedbackText` |
| 清空内测反馈 | `POST /api/feedback/clear` | 使用返回 `snapshot` 全量刷新 |
| 收回公开快照 | `POST /api/unpublish` | 使用返回 `snapshot` 全量刷新 |
| 清空预览数据 | `POST /api/reset` | 使用返回 `snapshot` 全量刷新 |

设计注意：

- `dataStatus` 和 `privacyNest` 是隐私说明的核心，不要只保留统计数字。
- `cloudReadiness.ready === false` 时不能暗示已经云同步。
- `reminderAuth.reason` 常见是 `missing_api`，不能暗示已请求微信订阅授权。
- `feedbackCenter.boundary` 必须保留，本反馈盒子只是本机内测辅助，不是正式线上客服或云端反馈。

## 状态刷新建议

1. 需要快速探活时先 `getHealth()`。
2. 进入页面再 `getState()`。
3. 写操作优先使用接口返回的 `snapshot`。
4. 历史搜索、筛选、翻月可以只替换页面内的 `history`。
5. 草稿输入可以先更新本地输入框，再异步保存草稿和刷新预览。
6. 错误响应如果带 `snapshot`，也可以用它恢复界面状态。

## 不要从前端重新推理的内容

- 植物基因：用 `plant` 和 `entries[].traits`。
- 小花身份：用 `identity`。
- 花语和下次生长：用 `plantLanguage` 和 `nextGrowth`。
- 图鉴和装饰：用 `plantAlbum` 和 `potDecoration`。
- 历史月度总结：用 `history.monthlyReview`、`history.monthlyRhythm`、`history.memoryCapsule`、`history.monthlyLetter`。
- 公开前审核和字段说明：用 `publicPreview`。
- 花园安全和复查：用 `safetySummary` 和 `moderationQueue`。
- 数据隐私和云端状态：用 `dataStatus`、`privacyNest`、`cloudReadiness`。
