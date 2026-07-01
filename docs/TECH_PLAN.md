# 技术方案

## 1. 当前状态

当前项目是微信小程序原型，主要文件：

- `app.json`：页面和 tab 配置。
- `pages/home/*`：花盆首页。
- `pages/garden/*`：公开花园。
- `preview/*`：Node + 浏览器本地预览壳，用 `wx` 存储 mock 复用服务层，帮助在没有微信开发者工具 CLI 时快速跑通主流程。
- `utils/plant.js`：文字情绪分析和植物生成。
- 本地存储 key 位于 `app.js`。

当前数据通过 `services/storage.js` 封装到本地存储。没有接入云开发、登录、内容安全或真实接口。

## 2. 推荐架构

### 2.1 前端层

- 页面层：负责展示、输入、导航。
- 本地预览层：`preview/server.js` 只模拟 `wx.getStorageSync` / `setStorageSync` 等本机存储能力，聚合已有服务层输出给浏览器界面；不新增业务规则，不伪装成真实微信运行环境。
- 领域工具层：`utils/plant.js` 负责植物基因和渲染数据。
- 数据访问层：`services/` 统一封装本地存储，后续可替换为云端接口。
- 派生服务层：`services/plantIdentityService.js` 基于植物渲染数据和统计数据生成稳定身份，不新增本地存储字段。
- 装饰派生层：`services/potDecorationService.js` 基于本机记录统计和公开次数生成花盆装饰解锁状态，不写入存储，不改变植物算法。
- 反馈服务层：`services/plantReplyService.js` 基于记录情绪、本地植物状态和身份生成轻量回信，不调用真实 AI 接口；首页通过 `settings.plantReplyEnabled` 控制是否生成和展示。
- 复盘服务层：`services/weeklyReviewService.js` / `services/monthlyReviewService.js` 基于本地记录生成周/月总结，后续可迁移为云端统计接口。
- 节奏派生层：`services/monthlyRhythmService.js` 基于本地记录生成本月记录点阵、最长连续片段和安静天数，不写入存储。
- 记忆胶囊层：`services/memoryCapsuleService.js` 基于本月记录文本和心情标签生成关键词、摘签和回看文案，不写入存储、不调用 AI。
- 月度小札层：`services/monthlyLetterService.js` 基于月度小结、记录节奏和记忆胶囊生成回看短札、开头提示和下一步动作，不写入存储、不调用 AI、不代表云端推荐；页面借用开头时复用 `draftService.saveDraft()` 写入今天草稿，不保存正式记录。
- 旧日回声层：`services/memoryEchoService.js` 基于本机历史记录为首页派生一条轻量回看提示和可借用开头，帮助用户从旧记录里找到今天的记录入口；点击借用只写入当前日期草稿，不保存正式记录、不调用 AI、不代表云端推荐。
- 收藏派生层：`services/plantAlbumService.js` 基于本地记录、情绪、植物阶段和公开次数生成小花图鉴解锁状态，不新增本地存储字段。
- 成长时间线层：`services/plantTimelineService.js` 基于本地记录和 entry traits 生成植物成长时间线，不重新定义植物算法，不写入存储。
- 基因解释层：`services/plantGeneInsightService.js` 基于当前 plant traits 和 entries 生成本地规则解释，不调用 AI 接口，不替代情绪诊断。
- 花语便签层：`services/plantLanguageService.js` 基于当前植物状态、身份、统计和最近记录生成陪伴式小总结，不写入存储、不调用 AI、不替代情绪诊断。
- 成长瞬间层：`services/growthMomentService.js` 基于当前记录、plant traits 和阶段生成保存后的即时成长反馈，不重新计算植物、不写入存储、不调用 AI。
- 下次生长层：`services/plantNextGrowthService.js` 基于当前 stats、图鉴和花盆装饰进度生成小花基因页下一步提示，不预测情绪、不写入存储、不制造打卡压力。
- 氛围派生层：`services/ambientSceneService.js` 基于本地日期、季节、照看状态和记录数生成首页氛围卡，不写入存储，不调用真实天气接口。
- 照看计划层：`services/carePlanService.js` 基于今日照看状态生成首页轻任务，不写入存储。
- 日期上下文层：`services/entryDateContextService.js` 基于所选日期、已有记录、草稿和照看状态生成首页提示，不写入存储。
- 写作提示层：`services/writingPromptService.js` 基于照看状态和日期上下文生成首页灵感卡组，不写入存储，不调用 AI 接口。
- 提醒预览层：`services/reminderPreviewService.js` 基于设置和今日照看状态生成本地提醒预览，不调用订阅消息接口。
- 公开预览层：`services/publicPreviewService.js` 基于当前记录、设置和本地审核结果生成公开前摘要，首页和确认弹窗复用同一份文案。
- 公开状态层：`services/publicStatusService.js` 基于本机记录、花园缓存和设置生成未公开、已同步、需更新或本机标记状态，不写入存储、不调用云端。
- 公开线索层：`services/publicTraceService.js` 基于本机记录和 `gardenService.getStoredBlooms()` 精确匹配公开快照来源，并输出去首页公开、去花园查看等轻量动作，供记录页解释和处理私密记录与公开摘要的关系。
- 记录操作文案层：`services/historyActionService.js` 基于记录是否带有公开快照线索生成删除确认文案；只提示本机删除与公开快照的关系，不直接修改花园缓存。
- 草稿预览层：`services/draftPreviewService.js` 基于输入文本、本地校验和植物情绪规则生成未保存草稿的预览反馈，不写入记录。
- 草稿篮层：`services/draftBasketService.js` 基于 `draftService` 派生可展示草稿列表，不新增存储字段。
- 评论预览层：`services/commentPreviewService.js` 基于评论输入和 `contentGuard` 生成能否发送、字数状态和本地提示，不写入花园存储。
- 评论照看层：`services/commentCareService.js` 基于当前被评论小花、评论预检和筛选上下文生成低压力评论边界提示；只解释本地输入状态、已标记视图和正式审核缺口，不写入花园存储，不代表真实审核。
- 花园氛围层：`services/gardenVibeService.js` 基于当前可见 bloom 列表生成低压力互动摘要，不写入花园存储。
- 花园排序说明层：`services/gardenSortService.js` 统一输出最新/互动多排序文案和低压力说明；`popular` 仍是内部排序模式，不作为排行榜展示。
- 花园互动提示层：`services/gardenInteractionService.js` 基于当前可见 bloom 列表和筛选上下文生成评论短句、低压力互动提示和本地来源说明，不写入花园存储，不代表真实推荐。
- 主题花园层：`services/themeGardenService.js` 基于本地日期主题、bloom 文本和心情标签生成主题活动原型，不写入存储，不代表真实运营活动。
- 数据状态层：`services/dataStatusService.js` 聚合本机记录、草稿、公开小花、云模式和备份格式，供我的页展示隐私透明状态。
- 我的页导引层：`services/profileGuideService.js` 基于本机记录、草稿篮、公开快照和提醒偏好生成下一步小路标，不写入存储，不代表云端推荐。
- 安心小窝层：`services/privacyNestService.js` 聚合数据与隐私状态、公开快照、云端预检和草稿篮，输出更行动化的隐私/备份提示；只复用已有派生结果，不读写存储、不调用云端。
- 社区安全摘要层：`services/communitySafetyService.js` 基于本地花园缓存聚合可见、标记、评论、复查队列预览和官方审核缺口，不调用真实内容安全接口。
- 配置层：后续新增 `config/`，存放算法版本、社区开关、环境配置。

### 2.2 云端层 V1

优先使用微信云开发：

- 云数据库：用户、记录、植物、公开花园、点赞、评论。
- 云函数：登录初始化、保存记录、公开植物、点赞、评论、内容审核。
- 云存储：分享图、头像缓存。

接入前必须查询微信官方文档，不凭记忆写接口。

## 3. 数据模型

### 3.1 Entry

```js
{
  id: string,
  openid: string,
  date: "YYYY-MM-DD",
  text: string,
  mood: string,
  plantGene: object,
  visibility: "private" | "public",
  createdAt: string,
  updatedAt: string
}
```

### 3.2 Plant

```js
{
  id: string,
  openid: string,
  stage: number,
  healthStatus: "empty" | "growing" | "wilted",
  gene: object,
  renderData: object,
  algorithmVersion: string,
  lastWateredAt: string,
  updatedAt: string
}
```

### 3.3 PublicBloom

```js
{
  id: string,
  openid: string,
  plantId: string,
  entryId: string,
  ownerName: string,
  notePreview: string,
  renderData: object,
  likeCount: number,
  commentCount: number,
  status: "pending" | "visible" | "hidden",
  createdAt: string
}
```

### 3.4 Comment

```js
{
  id: string,
  bloomId: string,
  openid: string,
  text: string,
  status: "pending" | "visible" | "hidden",
  createdAt: string
}
```

## 4. 推理与性能优化

### 4.1 分层推理

1. 本地规则：关键词、标点、文本长度、hash，保证离线可用。
2. 云端轻推理：正式版在云函数生成结构化情绪和植物基因。
3. AI 增强：仅用于更丰富植物或温柔回应，异步生成，失败可降级。

### 4.2 缓存策略

- 对文本生成 `textHash`。
- 保存 `plantGene`，避免每次打开重新分析全部文本。
- 公开花园存储 `renderData`，列表滚动时不实时推理。
- 推理结果使用 `textHash + algorithmVersion` 缓存。
- 算法升级时不强制重写旧植物。
- 当前本地原型已在 `utils/plant.js` 增加小型 LRU 缓存；缓存键包含 `algorithmVersion`、当前日期、记录日期、文本 hash 和植物 trait，避免重复打开页面时反复生成同一株植物，同时保证跨日期枯萎状态不会误用旧结果。
- 当前提供 `npm run test:perf` 作为植物生成性能基准：验证同一批记录和日期会复用缓存对象、缓存大小不超过 LRU 上限，并用宽松预算监控 60 条记录下的冷构建和缓存命中构建耗时，避免后续迭代让本地推理无声退化。

### 4.3 渲染策略

- 首页只渲染当前用户植物。
- 花园列表使用分页。
- 长列表后续使用分页加载和骨架屏。
- 点赞评论不触发植物重算。

## 5. 目录演进

建议后续扩展为：

```text
config/
  app.js
docs/
  PRD.md
  TECH_PLAN.md
  TEST_PLAN.md
  WORKFLOW.md
pages/
  home/
  garden/
  history/
  profile/
services/
  cloud/
    cloudModeService.js
  contentSafetyService.js
  entryService.js
  gardenService.js
  storage.js
utils/
  plant.js
  date.js
  validator.js
```

## 6. 风险点

- 未接内容审核前不能开放真实公开社区。
- 未登录前无法做跨设备同步。
- 纯本地存储会丢失数据。
- 大模型推理不能阻塞主流程。
- 植物算法变更会影响用户收藏感，需要版本化。
- 评论区需要举报和审核，否则社区风险高。

## 7. 接口接入原则

- 所有微信接口、云开发 API、内容安全接口必须查官方文档。
- 所有接口必须列出入参、出参、错误处理。
- 不创造不存在的字段。
- 不绕过已有服务层。
- 每个云函数都要有本地调用示例和失败降级策略。

## 8. 当前实现补充

- `preview/server.js`：提供 `npm run preview` 浏览器本地预览入口，启动 Node HTTP 服务并用 `preview/.state.json` 持久化预览状态；测试时可通过 `PREVIEW_STATE_FILE` 指向临时状态文件；接口只调用现有服务层，不接微信真实接口、不接云端、不替代微信开发者工具编译。
- `preview/server.js`：预览草稿反馈接口复用 `draftPreviewService.buildDraftPreview()`，只返回本地规则下的心情颜色、字数和可保存状态，不调用 AI。
- `preview/server.js`：预览枯萎演示接口只播种一条 4 天前的本机记录，用于验证“三天未记录会枯萎、补写今天会恢复”的核心逻辑，不新增正式存储结构。
- `preview/server.js`：预览备份接口复用 `backupService` 导出、预览和恢复本机 JSON，只覆盖浏览器预览状态，不代表云同步或跨设备能力。
- `preview/app.js` / `preview/styles.css`：展示花盆、小花、记录、花园和我的页主流程，用浏览器 DOM 渲染现有 plant 数据，帮助快速验收服务层行为和视觉方向。
- `preview/server.js` / `preview/app.js`：记录页预览通过 `buildHistorySnapshot()` 复用 `entryService.searchEntries()`、`getCalendarMonth()`、`monthlyReviewService`、`monthlyRhythmService`、`memoryCapsuleService`、`monthlyLetterService`、`publicTraceService` 和 `historyActionService`，展示月历、月度复盘、记忆胶囊、公开线索、搜索筛选、编辑回流和删除确认；`/api/history` 与 `/api/entry/delete` 只属于浏览器本地预览，不代表正式业务接口。
- `preview/server.js` / `preview/app.js`：花盆首页复用 `carePlanService`、`ambientSceneService`、`growthMomentService`、`plantReplyService`、`memoryEchoService`、`entryDateContextService` 和 `writingPromptService`，展示照看计划、本地小天气、成长瞬间、小花回信、旧日回声、写作状态和灵感短句；点击灵感短句只写入本机草稿并刷新草稿预览。
- `preview/app.js`：公开前预览卡直接展示 `publicPreviewService` 输出的可见字段、展示名、默认公开状态和本地检查结果，帮助内测用户理解公开边界；正式内容安全仍未接入。
- `preview/app.js`：花盆页首访隐私说明复用 `settings.welcomeAcknowledged`，通过预览设置接口写入确认状态；说明记录、草稿和花园互动只在浏览器本机预览中保存，公开展示需要主动触发，云同步尚未启用。
- `preview/server.js` / `preview/app.js`：花园页复用 `gardenVibeService`、`gardenSortService`、`themeGardenService`、`gardenInteractionService`、`commentPreviewService`、`commentCareService` 和 `communitySafetyService` 输出氛围摘要、排序说明、主题花园、互动小纸条、评论预检、评论照看、社区守护摘要和本地复查队列；浏览器端只做全部/我的/已标记、心情颜色筛选和本地排序展示，不做真实推荐或审核。
- `preview/server.js` / `preview/app.js`：小花页复用 `plantLanguageService`、`plantNextGrowthService`、`plantGeneInsightService`、`plantTimelineService`、`plantAlbumService`、`potDecorationService` 和 `shareService`，展示本地花语、下次生长、图鉴/装饰进度、成长时间线、基因解释、分享卡片和海报能力预检；浏览器预览只做服务层接线和展示，不重新定义植物算法，不调用真实系统分享、canvas 海报或保存相册接口。
- `preview/server.js` / `preview/app.js`：我的页复用 `profileGuideService`、`weeklyReviewService`、`milestoneService`、`reminderPreviewService`、`plantAlbumService`、`potDecorationService`、`plantIdentityService`、`draftBasketService`、`privacyNestService`、`publicStatusService`、`dataStatusService`、`cloudModeService` 和 `shareService`，展示今日小路标、本周花束、成长徽章、提醒预览、小花档案、图鉴/装饰进度、安心小窝、草稿篮、公开快照、数据与隐私、云端预检和分享预览；浏览器设置面板可写入花园展示名、公开默认值、温柔枯萎、小花回信、每日提醒和提醒时间，但提醒授权只做本地预检，不调用微信订阅消息。
- `preview/server.js` / `preview/app.js`：我的页草稿篮和公开快照管理复用已有服务，`/api/draft/delete` 只调用 `draftService.clearDraft()` 删除指定本机草稿，`/api/unpublish` 只调用 `gardenService.unpublishMine()` 收回自己的本地公开快照；两者都只属于浏览器本地预览，不代表正式业务接口。
- `services/settingsService.js`：保存默认公开、温柔枯萎、小花回信、提醒偏好和首次本地隐私说明确认状态。
- `services/settingsService.js`：保存并归一化本地花园展示名，默认“我”，最长 12 个字；当前不调用微信登录或用户资料接口。
- `services/contentSafetyService.js`：封装本地轻量内容检查、审核状态和举报状态；不能替代正式微信内容安全接口。
- `services/cloud/cloudModeService.js`：封装云模式可用性判断和云端预检摘要，默认保持本地模式，不发起真实云调用。
- `entryService.setPendingEditDate()` / `consumePendingEditDate()`：支持记录页编辑回流到首页。
- `services/draftService.js`：按日期保存首页本机草稿，保存正式记录后清理对应草稿；草稿会随用户主动生成的本机备份导出和恢复，后续云同步前仍需单独确认隐私策略。
- `services/draftPreviewService.js`：基于当前输入生成草稿情绪预览，复用 `contentGuard` 与 `utils/plant.analyzeText()`；预览不代表正式保存结果已写入。
- `services/draftBasketService.js`：基于本机草稿派生我的页草稿篮；继续写复用 `entryService.setPendingEditDate()` 跳回首页对应日期，删除只清理本机草稿。
- `services/commentPreviewService.js`：基于当前评论输入生成本地预检，复用 `contentGuard.validateCommentText()` 和评论最大长度；发送时仍由原评论审核链路再次校验。
- `services/commentCareService.js`：基于当前评论对象、评论预检和已标记视图生成“评论照看”提示；页面聚焦评论、输入、快捷短句和发送重置时同步刷新，只做本地派生，不替代微信内容安全或云端复查。
- `entryService.searchEntries()` / `getMoodFilters()`：支持本地历史记录关键词搜索、月份范围过滤和心情筛选；云端版需要迁移为分页查询。
- `pages/history/*`：历史页筛选空状态和月度小札动作由页面层根据 `entryService.searchEntries()` 与月度派生服务结果处理，不新增存储字段；按钮动作只调整本地视图、关键词、心情和月份状态，或复用首页跳转。
- `services/plantIdentityService.js`：基于当前植物和统计数据派生小花名字、编号、稀有度、性格和发现文案；同一批记录结果稳定，正式云端版可选择服务端生成后随植物快照保存。
- `services/potDecorationService.js`：基于 `entryService.getStats()` 和公开次数生成花盆装饰解锁状态；当前只影响 `plant-preview` 展示和小花基因页说明，不改变 `utils/plant.js` 算法、不写入本地存储。
- `services/plantGeneInsightService.js`：基于当前 plant traits 和最近记录生成“为什么长成这样”的解释卡；只说明本地规则和隐私边界，不调用 AI 分析接口。
- `services/plantLanguageService.js`：基于 plant state、identity、stats 和最近记录生成“小花花语便签”；枯萎态使用恢复文案而非惩罚文案，所有输出只读本机数据，不写入记录或设置。
- `services/plantNextGrowthService.js`：基于当前阶段、`plantAlbumService` 的下一页图鉴和 `potDecorationService` 的下一枚装饰生成“下次生长”提示；只做本地规则说明，不代表 AI 预测或任务系统。
- `services/plantTimelineService.js`：基于 entries 派生成长时间线，展示最近记录对应的阶段、心情、叶形、花形和文字摘要；当前只读，不新增存储字段。
- `services/plantReplyService.js`：基于单条记录、植物状态和身份生成本地小花回信；`settings.plantReplyEnabled` 为关闭时首页不生成新回信，正式 AI 温柔回应接入前仍需查询接口、隐私和失败降级策略，并复用该用户控制边界。
- `services/growthMomentService.js`：基于当前选中记录或最近记录生成首页“成长瞬间”反馈，解释阶段、心情、叶形/花形和颜色变化；保存成功后会区分普通生长、更新、补写和枯萎恢复，但只使用已有本地植物结果。
- `services/ambientSceneService.js`：基于当前日期季节、首页照看状态和记录数生成本地氛围卡；只用于陪伴感和季节感，不改变植物算法，不新增存储字段，不代表真实天气已接入。
- `services/carePlanService.js`：基于 `entryService.buildCareSummary()` 结果生成首页今日照看计划；只做本地任务提示，不代表订阅提醒或服务端任务系统。
- `services/entryDateContextService.js`：基于首页当前日期选择生成今日、更新、草稿、补写上下文提示；保存逻辑仍由 `entryService.saveEntry()` 的按日期覆盖规则负责。
- `services/writingPromptService.js`：基于首页照看状态和日期上下文生成写作灵感卡组；日期上下文优先于照看状态，继续草稿、补写和编辑会覆盖普通浇水提示；当前只用本地固定文案，不调用 AI 或新增存储。
- `pages/profile/*`：我的页通过 `plantIdentityService` 和 `plant-preview` 展示小花档案，身份为派生数据，不单独写入本地存储；草稿篮只读取/删除 `draftService` 中的本机草稿。
- `services/profileGuideService.js`：基于我的页已有派生结果生成“今日小路标”，优先提示继续草稿、补写恢复、公开/更新快照、去花园或查看记录；页面点击只调用已有跳转和草稿回流方法。
- `services/privacyNestService.js`：基于 `dataStatusService`、`publicStatusService`、`cloudModeService` 和 `draftBasketService` 的输出生成“安心小窝”；页面动作只打开备份面板、去花园或回首页，不新建存储结构。
- `gardenService`：公开花园发布快照会携带小花身份；读取旧缓存时通过 `normalizeBloom()` 补齐身份，避免本机旧数据缺字段导致页面空白。
- `pages/garden/*`：公开花园页面层支持全部/我的/已标记过滤、心情颜色筛选、最新/互动多排序、筛选空状态引导、快捷评论和评论草稿预检；已标记过滤会同时匹配 bloom 状态和评论 reported/rejected 状态；排序、筛选与空状态均使用已有 bloom、plant traits、点赞、评论和更新时间字段，不新增存储结构。
- `gardenService.addComment()` / `deleteComment()`：本地新发评论会标记 `isMine: true`；删除评论只移除自己的本地评论，旧缓存和示例评论默认 `isMine: false`，云端版需要按真实用户身份校验。
- `gardenService.reportComment()`：非本人评论可被本地标记为 reported，并进入 `communitySafetyService` 的复查队列；页面层“已标记内容”视图会展示含该评论的小花；自己的评论不走标记流程，可直接删除。
- `services/gardenVibeService.js`：基于当前可见公开小花生成花园氛围摘要，包括主色心情、互动数量和低压力下一步提示；不持久化、不代表真实社区热度。
- `services/gardenInteractionService.js`：基于当前花园视图生成“互动小纸条”和评论快捷短句；已标记视图会使用更谨慎文案；只做本地派生，不代表真实推荐、社交热度或审核结论。
- `services/themeGardenService.js`：基于本地日期选择主题，并用关键词和心情标签匹配当前可见小花；当前只用于主题活动花园原型，不接运营后台、推荐系统或真实跨用户统计。
- `services/communitySafetyService.js`：基于本地 bloom 与评论状态生成社区守护摘要和本地复查队列预览；只用于内测透明提示，不能替代微信内容安全审核、云端举报队列或审核后台。
- `services/weeklyReviewService.js`：基于本地记录计算自然周复盘、本周心情花束和精选记录；云端版可迁移为用户周统计查询。
- `services/monthlyReviewService.js`：基于本地记录计算月度土壤小结、心情分布、完成比例和精选记录；历史页按当前月份展示。
- `services/monthlyRhythmService.js`：基于本地记录计算月度记录节奏、最长连续片段、安静天数和每日点阵；历史页按当前月份展示，当前为派生数据。
- `services/memoryCapsuleService.js`：基于本月记录生成本地记忆胶囊，包括关键词、摘签、主色心情和透明来源说明；只读本机记录，不新增存储、不调用 AI、不代表真实情绪诊断。
- `services/plantAlbumService.js`：基于已有 entries、stats 和 publicCount 计算小花图鉴、下一解锁项和收藏进度；当前为派生数据，不写入本地存储，云端版可迁移为用户统计接口。
- `services/reminderPreviewService.js`：基于 `settings.reminderEnabled`、`settings.reminderTime` 和照看状态生成提醒预览，并派生订阅授权预检状态；当前不请求 `wx.requestSubscribeMessage`，正式版必须先完成模板 ID、授权触发和服务端发送方案。
- `services/publicPreviewService.js`：基于当前 entries、隐私设置、花园展示名和本地内容检查生成公开前预览摘要与本地拦截态；只说明本地将展示哪些字段，不替代正式内容安全审核。
- `services/publicStatusService.js`：基于当前 entries、`gardenService.getStoredBlooms()` 和 settings 生成首页与我的页公开状态卡；不会触发花园示例播种，只提示公开快照是否已同步或需要更新。
- `pages/home/home.js`：公开入口禁用态由 `publicPreview`、`publicStatus` 和植物阶段共同派生；发布/更新动作受本地预检限制，查看公开花园动作不被本地预检禁用。
- `services/dataStatusService.js`：基于已有服务读取数据状态，生成我的页“数据与隐私”摘要，并说明小花回信开关；不写入新存储，不代表真实云同步已经接入。
- `utils/contentGuard.js`：MVP 本地内容校验，不能替代正式内容安全接口。
- `utils/plant.js`：导出 `ALGORITHM_VERSION`，每条记录写入 `algorithmVersion` 和 `textHash`。
- 公开花园重新发布自己的植物时保留已有点赞和评论，避免更新植物后清空互动；自己的公开卡片 owner 使用当前本地花园展示名。
- `gardenService.getStoredBlooms()`：只读取本地花园缓存并归一化，不自动生成示例小花，供首页公开状态、我的页数据状态、备份导出、公开计数和收回公开快照等只读/管理场景使用；`gardenService.getBlooms()` 保留给花园浏览和互动流程，用于原型中的示例小花播种。
- `gardenService.likeBloom()` / `toggleLikeBloom()`：当前以 `likedByMe` 模拟本机用户点赞状态，支持点赞和取消点赞；云端版需要按用户身份记录点赞关系。
- `gardenService.unpublishMine()`：本地撤回自己的公开小花，只移除 `id === "mine"` 的公开快照，不删除私密记录；正式云端版需要按用户身份校验撤回权限并同步删除公开索引。
- `pages/profile/profile.js`：我的页公开快照卡复用 `gardenService.unpublishMine()` 提供收回入口，收回后刷新公开数量、成就、图鉴、花盆装饰、数据状态和公开状态。
- `services/backupService.js`：本地备份导出、导入和恢复前预览，不依赖云端接口；备份包含记录、草稿、花园缓存和设置，恢复前预览展示本地花园展示名；旧备份没有草稿字段时恢复为空草稿；页面层不直接解析备份结构，资料页在覆盖本机数据前追加确认弹窗。
- `services/shareService.js`：本地分享文案、结构化分享卡片和海报能力预检生成；正式系统分享能力接入前必须查询官方文档。
- `services/milestoneService.js`：基于已有统计和公开数量计算成长徽章、下一目标和进度，不持久化额外状态；云端版可在用户统计接口中复用。
- `shareService.buildSharePosterCard()` / `buildPosterReadiness()`：生成本地分享预览卡片数据，并基于已确认的分享菜单、保存相册能力和待确认 canvas 链路展示预检；正式图片海报仍需接入 canvas、保存相册和系统分享能力。
- `components/plant-preview`：植物预览复用组件，统一叶片、花朵、花盆和枯萎状态渲染。
