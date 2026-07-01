# 实现记录

## 2026-07-01

### 已完成

- 真实微信小程序首页视觉继续向参考图靠拢：`app.wxss` / `app.json` 改为浅绿奶油背景和导航底色，`pages/home/home.wxss` 改为居中标题、轻量状态胶囊、植物后今日记录卡上浮，`components/plant-preview/plant-preview.wxss` 取消大图模式厚卡片边界并加入柔和底光、地面阴影和陶盆质感；本轮只改视觉层，记录、草稿、补写、枯萎恢复、公开状态和植物算法均复用原逻辑。
- 真实微信小程序核心 tab 继续贴近参考图：`pages/garden/garden.wxss` 改为居中页头和双列公开小花卡，卡片内保留点赞、评论、标记、收回等真实动作；`pages/plant/plant.wxml` 将当前样子提前并切换为大植物预览，`pages/plant/plant.wxss` 调整为先看花再看基因解释；`pages/profile/profile.wxss` 改为头像感圆形标识加四项统计的个人档案首屏；`pages/history/history.wxss` 轻量统一顶部结构。所有改动均复用现有服务层与事件绑定。
- 根据用户提供的参考图确定 `Reference Direction 2026-07-01`：奶油浅绿手机小花园、植物居中放大、今日记录轻卡片、底部 tab、发现页双列小花卡、详情页大植物加评论区、我的页头像统计和小花收藏横排。已写入 `DESIGN.md` 与前端交接提示词。
- 浏览器预览外壳向参考图靠拢：`preview/styles.css` 改为居中手机画布、固定底部 tab、首页植物优先、柔光植物背景和小星点装饰；保留现有服务层和动态交互，不把页面改成静态展示。
- 植物渲染从涂鸦色块升级为分层植物插画：`utils/plant.js` 为花朵输出动态花瓣、花心和萼片数据，并收紧成熟株高度；`components/plant-preview/plant-preview.wxml`、`components/plant-preview/plant-preview.wxss`、`preview/app.js` 和 `preview/styles.css` 同步渲染多片花瓣、叶脉高光、花心、萼片和陶盆纹理。该改动只增强视觉表现，仍复用本地文字情绪规则和原有记录/补写/枯萎/公开流程。
- 新增 `services/feedbackService.js`：提供本机内测反馈盒子，支持页面、严重程度、测试人、设备、复现操作、期望、实际结果和导出 JSON；反馈只保存浏览器本地预览状态，不上传云端。
- 新增本地反馈 API：`GET /api/feedback`、`POST /api/feedback/submit`、`GET /api/feedback/export`、`POST /api/feedback/clear`，并同步 `preview/api-client.js`、`preview/api-client.d.ts`、`docs/PREVIEW_API.md`、`docs/preview-api.json` 和 `docs/preview-openapi.json`。
- 我的页新增“内测反馈盒子”面板，内测同学可直接提交反馈、查看最近反馈、导出反馈 JSON 或清空反馈；`tests/preview-ui-smoke.js` 会真实提交并导出一条反馈，防止该入口退化成静态表单。
- 新增 `docs/COMPLETION_AUDIT.md`：按 PRD 模块对齐当前实现、主要证据、自动化覆盖和真实阻塞，明确本地原型已完成，但微信开发者工具编译、真机预览、云端、内容安全、订阅消息、canvas 海报、系统分享和真实 AI 仍未接入。
- 新增 `npm run verify` 与 `tests/verify.js`：串联 `npm test`、`npm run test:ui`、JS 语法检查和遗留标记扫描，作为每次大改、内测前或交付前的完整本地基准验证入口。
- 新增 `npm run verify:wechat` 与 `tests/wechat-preflight.js`：检查 `project.config.json`、`app.json` 和本机微信开发者工具 CLI 前置条件；仅输出环境报告，不替代真实编译、真机预览、登录、云端或订阅授权验证。
- 更新 README 和测试计划，补充 `verify` 使用方式和边界说明。
- 扩展核心 smoke test，检查完成度审计文档和 `verify` 脚本入口存在，避免后续迭代丢失交付证据链。
- 浏览器预览首页重排为“写作表单 + 植物预览”首屏工作台，让保存后仍能在首屏范围看到记录入口；天气、照看计划、成长瞬间、回信和旧日回声下移为陪伴信息。
- `tests/preview-ui-smoke.js` 新增可选截图输出 `PREVIEW_UI_SCREENSHOT_DIR`，并自动检查桌面首屏写作表单可见、移动端 tabbar 无内部横向溢出；`docs/TEST_PLAN.md` 补充人工视觉复核命令。
- `preview/styles.css` 补齐按钮和表单的 focus-visible 状态，并在移动端把五个预览 tab 固定为等宽网格，避免内部横向滚动条。
- 小程序首页 `pages/home/home.wxml` 同步“小事优先”顺序：保留顶部花盆预览，但把记录输入面板提前到植物之后、成长瞬间和天气等陪伴卡之前；核心 smoke test 新增首页顺序断言，防止真实小程序页退回到输入框过深的位置。
- 共用 `components/plant-preview` 从纯展示升级为可轻触互动组件：轻触小花会显示本地回应并触发叶片轻晃，不写入存储、不改变植物基因；浏览器预览 `renderPlant()` 也接入同款点击/键盘反馈，`test:ui` 会真实点击并验证反馈文案。
- 新增 `docs/DYNAMIC_INTERACTION_AUDIT.md`：逐页列出输入、筛选、点赞、评论、设置、备份、草稿回流、轻触小花等动态交互，以及每个动作改变的本地状态和验证方式。
- 新增 `tests/interaction-smoke.js` 与 `npm run test:interaction`：把“页面不能全是静态页面”固化为语义层回归检查，覆盖五个主页面、共用 `plant-preview` 组件和浏览器预览中的可操作入口、反馈文案与本地状态边界。
- 浏览器预览移动端 polish：`showToast()` 改为单实例短生命周期，切换预览 tab 时自动清理，避免保存成功提示残留到其他页面遮挡内容；移动端面板标题和内边距收紧，让“我的”等信息页更像可反复使用的小工具。`tests/preview-ui-smoke.js` 新增切 tab 后无残留 toast 的真实浏览器断言。
- `tests/preview-ui-smoke.js` 的截图模式扩展为五个桌面主 tab 加移动端我的页：指定 `PREVIEW_UI_SCREENSHOT_DIR` 后会生成首页、小花、记录、花园、我的和移动端我的页截图，方便内测前做人工视觉复核。
- 首访空盆体验补强：浏览器预览移动端首页改为先展示紧凑空花盆，再进入记录表单；桌面空盆态花盆上移，避免第一眼像空白面板。`tests/preview-ui-smoke.js` 新增桌面/移动端首次空盆截图和位置断言，确保打开时空花盆与记录入口都在可见范围内。
- 新增 `tests/plant-perf.js` 与 `npm run test:perf`：用 60 条本机记录验证 `utils/plant.js` 的缓存命中、LRU 上限、成熟阶段和冷/热构建耗时预算；`npm test` 已串联该检查，作为底层植物推理性能退化的早期预警。
- 真实小程序 `components/plant-preview` 首访空盆对齐：根节点新增 `is-empty` 状态 class，花盆改为绝对定位居中，空盆种子单独贴近土壤；`tests/smoke.js` 新增组件空盆态与居中定位断言，避免浏览器预览和小程序组件体验分叉。
- 真实小程序空盆可读性补强：`plant-preview` 的空盆态新增「等第一句话」短标签并补齐样式，保证首次打开不是只有一个种子点；核心 smoke 会检查该可见空状态标签存在。
- 新增 `tests/delivery-check.js` 与 `npm run check:delivery`：带截图目录运行完整本地验证，检查 8 张验收截图是否新鲜非空、浏览器预览 `http://localhost:4173/api/state` 是否在线，并汇总微信开发者工具前置状态，作为内测前本地交付体检入口。
- 新增 `docs/PREVIEW_API.md`、`docs/USAGE.md` 和 `docs/preview-api.json`：整理浏览器本地预览接口、运行方法、换前端接入顺序和“页面不能只静态展示数据”的验收口径。
- 新增 `tests/api-doc-smoke.js` 与 `npm run test:api`：比对 `preview/server.js`、`preview/app.js`、接口文档和机器可读清单，防止后续新增接口时漏文档或把动态页面退回静态展示。
- 新增 `docs/FRONTEND_HANDOFF.md`：把五个主页面的必留动作、接口接入建议、本地能力边界、换前端验收命令和可复用提示词整理成交接说明；`test:api` 同步检查该文档存在核心页面和关键接口要求。
- 新增 `tests/api-contract-smoke.js`、`npm run test:api-doc` 和 `npm run test:api-contract`：在文档覆盖检查之外，启动临时预览服务逐个调用 `docs/preview-api.json` 中的端点，验证记录、草稿、历史、公开、点赞、评论、设置、备份、调试种子、错误方法和未知接口等契约样例；`npm test` 已纳入该检查。
- 新增 `preview/api-client.js` 与 `tests/api-client-smoke.js`：提供可复用的浏览器/Node 薄 API client，暴露 `window.DailyBloomApi` 及 `getState()`、`saveEntry()`、`getHistory()` 等便捷方法；浏览器预览页已改为复用该 client，`test:api` 会校验 client 端点映射与 `docs/preview-api.json` 一致。
- 新增 `docs/FRONTEND_DATA_MAP.md`、`tests/data-map-smoke.js` 与 `npm run test:data-map`：把 `snapshot` 顶层字段、历史页字段、五个主页面的数据来源、刷新策略和不要在前端重新推理的内容整理成数据地图；测试会用当前 `buildSnapshot()` 校验文档没有漏掉字段。
- 新增 `docs/INTERNAL_TESTING_GUIDE.md`、`tests/internal-guide-smoke.js` 与 `npm run test:internal-guide`：整理 15 分钟内测脚本、反馈模板、问题分级、内测边界和交付前命令，方便小范围试用时按同一口径收集问题。
- 新增浏览器本地预览 `GET /api/health`：返回轻量健康报告、计数和本地边界，不构建完整 `snapshot`，不宣称正式微信就绪；`preview/api-client.js` 增加 `getHealth()`，契约测试和交付体检会同时探测该接口。
- 新增 `tests/status.js`、`tests/status-smoke.js`、`npm run status` 与 `npm run test:status`：提供只读轻量项目状态报告，快速汇总关键文档、npm 脚本、`/api/health` 在线状态、微信开发者工具前置状态和下一步命令；默认测试链会检查该报告结构。
- 新增 `preview/api-client.d.ts`、`tests/api-types-smoke.js` 与 `npm run test:api-types`：为 `window.DailyBloomApi` 和 Node `require("./preview/api-client")` 提供轻量类型声明，测试会校验端点 key、API path 和文档引用与实际 client/manifest 一致。
- 新增 `docs/preview-openapi.json`、`tests/openapi-smoke.js` 与 `npm run test:openapi`：提供 OpenAPI 3 本地预览接口规格，测试会校验 paths、method、summary、tag 和 `x-stateChange` 与 `docs/preview-api.json` 完全对齐；该规格明确只用于浏览器本地预览，不是正式微信云端 API。

## 2026-06-30

### 已完成

- 搭建微信小程序原型。
- 实现花盆首页：每日记录、日期补写、植物生成、枯萎恢复。
- 实现公开花园：展示、点赞、评论。
- 新增记录页：查看历史记录、删除记录、编辑回流到首页。
- 新增我的页：统计记录天数、连续天数、公开数量。
- 新增设置：默认公开展示、温柔枯萎提醒、每日提醒偏好、提醒时间。
- 新增服务层：`storage`、`entryService`、`gardenService`、`settingsService`。
- 新增轻量内容校验：记录和评论基础校验。
- 植物生成结果增加 `algorithmVersion` 和 `textHash`，为后续推理缓存与算法升级做准备。
- 新增社区控制：评论删除、本地举报标记、清空本机记录与花园缓存。
- 新增 `services/contentSafetyService.js`：统一本地轻量内容检查、审核状态、举报状态和未来官方内容安全接入边界。
- 我的页新增常见心情统计。
- 我的页新增最近心情标签分布。
- 我的页新增本周花束：按自然周展示记录天数、主要心情、心情颜色和本周精选记录。
- 新增 `services/weeklyReviewService.js`：封装自然周范围、本周记录过滤、心情花束和复盘文案计算。
- `utils/plant.js` 新增植物生成 LRU 缓存，同一批记录和同一日期重复打开页面时复用渲染结果；不同日期仍会重新计算枯萎状态。
- 记录页新增本月小花日历，可从有记录日期回到首页编辑。
- 新增小花基因详情页，展示植物情绪、叶形、花形、颜色和最近记录。
- 记录页小花日历新增上月、本月、下月切换。
- 记录页新增月度土壤小结：展示当月记录天数、心情分布、完成比例、本月精选小事和总结文案。
- 新增 `services/monthlyReviewService.js`：封装本地月度记录过滤、心情统计、精选记录和总结文案。
- 记录页新增本月记录节奏：展示亮起天数、最长连续片段、安静天数和每日点阵。
- 新增 `services/monthlyRhythmService.js`：封装本地月度记录节奏派生逻辑，不新增存储字段。
- 小花基因详情页新增植物预览和分享卡片文案。
- 历史记录列表新增本月/全部切换，并和当前日历月份联动。
- 历史记录新增关键词搜索、心情筛选和结果摘要，支持按月份范围找回生活小事。
- 记录页搜索、心情或月份筛选无结果时，新增清空筛选、看全部记录和回到本月等引导动作，状态由页面层派生，不新增本地存储字段。
- 首页新增写作灵感提示。
- 首页新增按日期本机草稿自动保存：输入和灵感提示会保存为草稿，切换日期可恢复，保存正式记录后清理对应草稿。
- 新增 `services/draftService.js`，统一管理本机草稿读写、按日期清理和全部清理。
- 首页新增草稿情绪预览：输入和灵感提示会即时展示可能生成的心情颜色、提示文案和本地规则说明，保存后才写入正式记录。
- 新增 `services/draftPreviewService.js`：复用本地内容校验和植物情绪规则生成草稿预览，不调用 AI 接口。
- 我的页新增本机草稿篮：展示最近未保存草稿，支持继续写回首页对应日期或删除单份草稿。
- 新增 `services/draftBasketService.js`：封装本机草稿列表派生逻辑，不新增存储字段。
- 首页新增今日照看卡片：展示浇水状态、连续照看天数、距枯萎天数、三步养护任务和补写提示。
- 服务层新增 `buildCareSummary` / `getCareSummary`，统一计算空花盆、今日已浇水、两天预警、三天枯萎和补写恢复入口。
- 首页新增今日照看计划：根据空盆、已浇水、预警和枯萎状态展示 3 个轻任务和下一步动作。
- 新增 `services/carePlanService.js`：封装本地照看计划派生逻辑，不新增存储字段，不调用订阅提醒接口。
- 首页新增成长瞬间反馈：基于当前选中记录或最近记录解释小花这次长出的阶段、心情、叶形/花形和颜色变化；保存成功后区分普通生长、更新、补写和枯萎恢复。
- 新增 `services/growthMomentService.js`：封装成长瞬间派生逻辑，只读取已有 entry traits 和 plant 阶段，不重新定义植物算法、不写入存储、不调用 AI。
- 首页新增日期上下文提示：切换日期时区分今日记录、更新已有记录、继续草稿和补写恢复。
- 新增 `services/entryDateContextService.js`：封装首页日期状态派生逻辑，不改变保存规则，不新增存储字段。
- 首页写作灵感升级为情境化卡组：根据照看状态和日期上下文切换空盆、预警、枯萎、已浇水、编辑、草稿和补写提示。
- 新增 `services/writingPromptService.js`：封装首页写作提示派生逻辑，日期上下文优先于照看状态，不新增存储字段，不调用 AI 接口。
- 新增 `services/plantReplyService.js`：根据记录情绪、植物状态和小花身份生成本地小花回信；首页展示最近回信，保存/补写后展示本次回信。
- 首页新增本地季节氛围卡：根据当前日期季节、照看状态和记录数展示陪伴式环境提示，让首页更有年轻用户喜欢的生活感。
- 新增 `services/ambientSceneService.js`：封装季节氛围派生逻辑，不改变植物算法，不新增存储字段，不调用真实天气接口。
- 新增 `PRODUCT.md`、`DESIGN.md` 和 `.impeccable/design.json`：沉淀产品语气、视觉系统、组件边界和后续设计协作上下文。
- 植物预览新增花盆装饰层：已解锁装饰会显示在花盆附近，增强养成感但不改变植物基因。
- 新增 `services/potDecorationService.js`：基于本机记录统计和公开次数生成第一滴水、三日缎带、五片小石子、花园小章等装饰解锁状态；不新增存储字段。
- 小花基因页新增花盆装饰卡：展示已解锁数量、下一枚装饰进度和全部装饰列表。
- 补齐 `docs/INTERFACE_CHECKLIST.md` 官方接口查询结果，覆盖登录、云初始化、云数据库、云函数、内容安全、订阅消息和分享能力。
- 新增 `services/cloud/cloudModeService.js`，默认保持本地模式，仅在显式开启、配置 envId 且存在 `wx.cloud` API 时才判定云模式 ready。
- 分享服务新增结构化分享卡片：标题、文案和标签。
- 分享服务新增本地视觉分享卡片数据：配色、状态、指标、分享路径和可访问描述；小花基因页与我的页新增分享预览。
- 分享服务新增海报能力预检：基于结构化海报数据、已确认分享菜单/保存相册能力和待确认 canvas 链路展示接入状态；当前不调用真实图片生成或保存接口。
- 新增 `services/plantIdentityService.js`：基于本地植物结果和统计数据生成稳定的小花名字、编号、稀有度、性格和发现文案。
- 小花基因页新增身份展示：名字、编号、稀有度和性格会随记录稳定生成，并被分享卡片复用。
- 小花基因页新增成长时间线：基于最近记录展示阶段、心情、叶形、花形和文字摘要，帮助用户看到小花如何一步步长出来。
- 新增 `services/plantTimelineService.js`：封装本地成长时间线派生逻辑，复用 entry traits，不新增存储字段。
- 小花基因页新增本地基因解释：说明当前心情、叶形、花形和颜色如何由记录派生，并标注当前不是 AI 情绪诊断。
- 新增 `services/plantGeneInsightService.js`：封装本地规则解释卡片，复用 plant traits 和最近记录，不调用 AI 接口。
- 小花基因页新增花语便签：基于当前植物状态、小花身份、统计和最近记录生成陪伴式小总结；枯萎态强调可恢复，不新增存储、不调用 AI、不替代情绪诊断。
- 新增 `services/plantLanguageService.js`：封装花语便签派生逻辑，供小花基因页展示空盆、有记录和枯萎状态。
- 小花基因页新增下次生长提示：展示下一阶段、图鉴下一页、花盆装饰和低压力写作方向，帮助用户理解继续记录会带来什么变化。
- 新增 `services/plantNextGrowthService.js`：封装本地下次生长提示，不重新定义植物算法、不写入存储、不调用 AI、不把记录变成强任务。
- 公开花园卡片新增小花身份展示；发布自己的小花和示例小花都会写入身份，旧本地缓存会在读取时自动补齐身份。
- 我的页新增小花档案卡：展示当前小花名字、编号、稀有度、性格、状态和复用植物预览。
- 我的页新增小花图鉴：基于已有记录情绪、植物阶段和公开次数计算解锁进度、下一目标和标本列表，不新增本地存储字段。
- 新增 `services/plantAlbumService.js`：封装本地图鉴派生逻辑，覆盖首片叶、五种情绪标本、花苞阶段、三色情绪谱、公开花影和完整植株。
- 我的页新增今日小路标：根据草稿、空盆、枯萎恢复、公开快照状态和提醒偏好生成下一步建议，帮助用户从功能较多的我的页快速回到可执行动作。
- 新增 `services/profileGuideService.js`：封装我的页下一步导引派生逻辑，不新增存储，不代表云端推荐；页面动作复用首页跳转、记录页、花园页、基因页和草稿继续写逻辑。
- 我的页新增安心小窝：聚合数据与隐私状态、公开快照、云端预检和草稿篮，用更轻的文案提示备份、查看公开小花或开始记录；动作只展开备份面板、跳花园或回首页。
- 新增 `services/privacyNestService.js`：封装安心小窝派生逻辑，只复用已有本地派生服务输出，不读写存储、不调用云端。
- 我的页新增每日提醒预览：根据提醒开关、提醒时间和今日照看状态展示下一次提醒，不调用订阅消息接口。
- 我的页新增订阅授权预检：展示提醒偏好、本机时间、订阅 API 和模板 ID 状态，当前只做本地状态说明，不调用授权接口。
- 新增 `services/reminderPreviewService.js`：封装本地提醒预览文案、时间规范化、已浇水后顺延到明天的计算和订阅授权预检。
- 首页新增公开前预览摘要：展示即将公开的小花身份、记录日期、心情颜色和文字摘要，发布确认弹窗复用同一份摘要。
- 首页新增首次本地隐私说明：说明记录和草稿保存在本机、公开展示需主动触发、云同步尚未启用，确认后写入本机设置不再重复展示。
- 新增 `services/publicPreviewService.js`：封装公开前摘要、文字截断、本地审核提示和隐私确认文案；正式版仍需接入微信内容安全审核。
- 我的页新增数据与隐私状态面板：展示本机记录、草稿、公开小花、云端状态、隐私默认值和备份格式。
- 我的页新增云端预检面板：展示当前模式、envId、wx.cloud API、官方文档版本和迁移步骤；当前只读状态，不触发真实云调用。
- 新增 `services/dataStatusService.js`：聚合现有本地服务状态，不新增存储字段，不代表真实云同步已接入。
- 新增 `components/plant-preview` 复用组件，首页、花园页、小花基因页、我的页共用同一套植物渲染结构。
- 新增云端迁移计划，明确服务层边界、数据集合草案和正式接口查询要求。
- 我的页新增备份与恢复面板。
- 我的页备份恢复新增导入预览：粘贴有效备份后展示记录数、花园缓存、自己的公开小花、隐私和提醒设置，再执行覆盖恢复。
- 我的页备份恢复新增覆盖确认：只有有效备份可点击恢复，恢复前弹窗展示备份摘要，取消时不会覆盖当前本机数据。
- `services/backupService.js` 新增 `buildBackupPreview()`，统一解析恢复前摘要，页面层不直接理解备份 JSON 结构。
- 本机备份新增草稿覆盖：导出时包含本机草稿，恢复前预览展示草稿数，恢复时同步覆盖草稿；旧备份没有草稿字段时恢复为空草稿。
- 我的页新增本地分享文案生成。
- 我的页新增成长徽章：展示已点亮数量、下一枚徽章进度和基础成长目标。
- 新增 `services/milestoneService.js`：基于记录天数、连续天数、心情种类和公开次数计算徽章，不新增本地存储字段。
- 花园新增全部、我的、已标记过滤。
- 花园新增最新/互动多排序、互动摘要和快捷温柔评论短句，降低用户评论成本；互动多只是浏览辅助，不做排行榜。
- 花园新增评论草稿预检：输入和快捷短句会即时展示能否发送、字数状态和本地检查提示，发送时仍走原评论审核链路。
- 花园新增本地氛围摘要：基于当前可见小花生成主色心情、点赞、评论和低压力下一步提示，降低轻社交压力。
- 新增 `services/gardenVibeService.js`：封装花园氛围派生逻辑，不新增存储字段，不代表真实社区热度。
- 花园新增本地主题花园卡：按日期给出轻主题，展示当前视图中命中主题的小花，作为主题活动花园原型。
- 新增 `services/themeGardenService.js`：基于主题关键词和心情标签匹配当前可见小花，不新增存储字段，不接运营后台或推荐系统。
- 花园新增心情颜色筛选：基于公开小花的 plant traits 派生筛选项，可与全部/我的/已标记视图和最新/互动多排序叠加。
- 花园排序文案低压力化：新增 `services/gardenSortService.js` 统一输出“最新 / 互动多”文案和“不做排行榜”说明，保留原排序逻辑。
- 花园新增筛选空状态引导：根据全部、我的、已标记和心情筛选展示不同原因与下一步动作，不新增存储结构。
- 花园新增社区守护摘要：聚合可见小花、已标记内容、评论数和官方审核状态，明确当前仍是本地轻量检查。
- 花园新增本地复查队列预览：展示最近 reported/rejected 的小花或评论，帮助内测核查，正式版仍需云端举报队列和审核后台。
- 新增 `services/communitySafetyService.js`：封装本地社区安全摘要和复查队列预览派生逻辑，不调用真实内容安全接口。
- 花园点赞改为本地切换状态：保留 `likedByMe`，支持点赞和取消点赞，避免重复点击无限加赞。
- 花园卡片新增审核状态说明，评论新增本地审核标签；被拒绝内容不会出现在公开“全部”列表。
- 花园新增收回公开小花：用户可从自己的公开卡片撤回本地公开快照，不删除私密记录，后续可再次公开。
- 花园评论新增本地所有权：新发评论标记为自己的评论，只对自己的评论显示删除入口；示例评论和旧评论默认不可删除。
- 花园评论新增本地标记：非本人评论可被标记并进入本地复查队列；自己的评论继续通过删除处理，当前不接云端举报流程。
- 花园“已标记内容”筛选补齐评论维度：小花本身被标记或含 reported/rejected 评论时都会进入该视图，空状态文案同步改为内容级别。
- 记录页新增本地记忆胶囊：按当前月份从本机记录派生关键词、摘签、主色心情和温柔总结，并说明不调用 AI、不上传记录。
- 记录页新增月度小札：`monthlyLetterService` 复用月度土壤小结、记录节奏和记忆胶囊，生成温柔回看、可借开头和下一步动作；借开头只写入今天本机草稿并跳回首页，主动作只跳首页、回本月或切回本月视图，不新增正式记录、不调用 AI。
- 首页旧日小回声升级为可借用开头：`memoryEchoService` 会返回 `starterText` 和动作文案，首页可一键填入当前日期草稿并刷新草稿预览；切换日期时同步重新计算回声。该能力仅作本地派生，不调用 AI、不保存正式记录、不代表云端推荐。
- 花园新增本地温柔互动提示：根据当前可见小花和筛选上下文生成“互动小纸条”和快捷评论短句，已标记视图使用谨慎文案，并说明不代表真实推荐或热度。
- 花园新增评论照看提示：`commentCareService` 根据当前评论对象、评论预检和筛选上下文生成回应对象、本地预检、低压力边界和正式审核缺口说明；聚焦评论、输入、快捷短句和发送重置都会同步更新，不写入存储、不替代微信内容安全。
- 我的页新增本地花园展示名设置：默认“我”，最长 12 个字；公开前预览、公开花园 owner、数据与隐私说明和备份恢复预览同步展示该名称，当前不接微信登录昵称。
- 首页新增本地公开状态卡：基于本机花园缓存判断未公开、已同步、需更新或本机标记状态；重新公开会更新快照并保留已有点赞评论。
- 首页公开入口改为跟随公开状态：未公开或需更新时继续走公开流程，已同步或被本机标记时直接进入公开花园查看。
- 首页公开前预览新增本地拦截态：`publicPreviewService` 输出 `state/tone`，页面在本地轻量检查不通过时直接展示原因，但仍明确不代表正式微信内容安全审核。
- 首页公开入口新增禁用态派生：需要发布或更新快照时若本地预检不通过会禁用按钮；已同步或已标记等查看花园动作仍可进入公开花园。
- 我的页新增公开快照状态卡：复用 `publicStatusService` 展示本机公开快照是否未公开、已同步、需更新或被本地标记；读取使用 `gardenService.getStoredBlooms()`，不会因查看状态自动生成示例花园。
- 我的页公开快照卡新增收回入口：用户可直接从我的页移除自己的本地公开快照，不删除本机记录、草稿或植物成长数据。
- 收紧只读花园边界：数据与隐私状态、备份导出、我的页公开计数和收回公开快照改用 `gardenService.getStoredBlooms()`，不会因为查看状态或管理快照而自动生成示例小花；示例播种仍保留在花园浏览流程。
- 记录页新增公开线索：`publicTraceService` 基于本机花园快照精确匹配日期和文字摘要，标出当前哪条私密记录正在代表公开快照；不猜测相似记录，不调用云端。
- 记录页公开线索新增动作：未公开时可回首页公开，已匹配或已标记时可去公开花园查看，快照失配时同时提供更新快照和查看旧快照入口。
- 记录页删除确认新增公开快照提醒：`historyActionService` 会在删除公开快照来源记录时提示“不会自动收回公开花园”，避免把本机删除误解为公开撤回。
- 我的页新增小花回信开关：默认开启，关闭后首页不再生成或展示本地回信；未来 AI 温柔回应应复用该用户控制边界。
- 新增浏览器本地预览入口：`preview/server.js` 提供 `npm run preview`，通过 Node HTTP 服务和 `wx` 存储 mock 复用现有 `services/` 与 `utils/plant.js`，展示花盆、小花、记录、花园和我的页主流程。
- 新增 `preview/app.js` 与 `preview/styles.css`：以“浏览器本地预览”身份展示记录保存、植物生成、月度小札、公开快照、点赞评论和安心小窝；预览状态写入 `preview/.state.json`，不接真实微信接口、不接云端、不替代微信开发者工具。
- `package.json` 新增 `preview` / `start` / `test:preview` 脚本，`tests/smoke.js` 新增预览入口文件和脚本存在性检查。
- 新增 `tests/preview-smoke.js`：使用临时状态文件启动预览 handler，自动覆盖页面返回、空花盆、保存记录、公开、点赞、评论、设置和重置，不污染 `preview/.state.json`。
- `preview/server.js` 支持 `PREVIEW_STATE_FILE`，便于自动化测试隔离预览状态。
- 浏览器预览新增本机备份/恢复入口：复用 `backupService.exportBackupText()`、`buildBackupPreview()` 和 `importBackupText()`，支持导出 JSON、预览有效/无效备份、确认后恢复预览状态；不代表云同步。
- `tests/preview-smoke.js` 扩展覆盖备份导出、无效备份预览和备份导入恢复。
- 浏览器预览首页新增草稿即时反馈：服务端复用 `draftPreviewService.buildDraftPreview()`，前端在输入时展示可能心情颜色、字数、可保存状态和本地规则说明；不调用 AI、不写入正式记录。
- `tests/preview-smoke.js` 扩展覆盖草稿预览空状态、过短状态和可保存状态。
- 浏览器预览首页补齐本地派生陪伴信息：复用 `carePlanService`、`ambientSceneService`、`growthMomentService`、`plantReplyService`、`memoryEchoService`、`entryDateContextService` 和 `writingPromptService`，展示照看计划、本地小天气、成长瞬间、小花回信、旧日回声、写作状态和灵感短句。
- 浏览器预览首页补齐首次本地隐私说明：复用 `settings.welcomeAcknowledged`，关闭后通过预览设置写入确认状态；说明记录、草稿和花园互动保存在本机，公开需要主动触发，云同步尚未启用。
- 浏览器预览灵感短句点击后写入本机草稿并刷新草稿预览，不直接保存正式记录。
- `tests/preview-smoke.js` 扩展覆盖首页照看、氛围、成长、回信、旧日回声、日期上下文和写作提示派生字段版本。
- 浏览器预览新增“等你回来示例”：服务端播种一条 4 天前的本机记录，让预览直接进入温柔枯萎状态；保存今天记录后恢复生长，用于演示核心枯萎/恢复闭环。
- `tests/preview-smoke.js` 扩展覆盖枯萎演示和补写恢复状态。
- 浏览器预览首页新增公开前可见字段预览：复用 `publicPreviewService` 输出展示名、小花身份、记录日期、心情颜色、文字摘要和本地检查结果，帮助用户在公开前理解边界；不代表正式内容安全已接入。
- `tests/preview-smoke.js` 扩展覆盖公开前预览字段数量、可发布状态和不会公开全部历史记录的提示。
- 浏览器预览花园页新增低压力浏览信息：复用 `gardenVibeService`、`gardenSortService` 和 `communitySafetyService` 展示花园氛围、最新/互动多排序说明、社区守护摘要和本地复查队列；页面支持全部/我的/已标记筛选，互动多只作浏览辅助，不做排行榜。
- `tests/preview-smoke.js` 扩展覆盖花园氛围、安全摘要、排序说明和复查队列版本。
- 浏览器预览花园页补齐主题与互动能力：复用 `themeGardenService`、`gardenInteractionService`、`commentPreviewService` 和 `commentCareService`，展示本地主题花园、互动小纸条、评论预检/照看结构，并新增心情颜色筛选和快捷评论短句。
- `tests/preview-smoke.js` 扩展覆盖主题花园、互动小纸条、评论预检和评论照看版本，以及评论后的互动摘要变化。
- 浏览器预览小花页补齐植物详情信息：复用 `plantLanguageService`、`plantNextGrowthService`、`plantGeneInsightService`、`plantTimelineService`、`plantAlbumService` 和 `potDecorationService`，展示花语、下次生长、图鉴/装饰、成长时间线和本地规则解释。
- `tests/preview-smoke.js` 扩展覆盖小花详情派生字段版本、保存后的成长时间线、基因解释和公开后的图鉴/花盆装饰解锁。
- 浏览器预览小花页新增分享预览：复用 `shareService` 输出分享文案、结构化分享卡片、视觉海报卡片和海报能力预检；当前只展示本地预览，不调用系统分享、canvas 海报或保存相册接口。
- `tests/preview-smoke.js` 扩展覆盖分享文案、分享身份、海报指标、分享路径和 `poster-readiness-v1` 本地预检状态。
- 浏览器预览我的页补齐本地派生面板：复用 `profileGuideService`、`weeklyReviewService`、`milestoneService`、`reminderPreviewService`、`plantAlbumService`、`potDecorationService` 和 `plantIdentityService`，展示今日小路标、本周花束、成长徽章、提醒预览、小花档案和图鉴/花盆装饰进度。
- `tests/preview-smoke.js` 扩展覆盖我的页小路标、提醒授权、周回顾、成长徽章初始结构，以及保存/公开后的徽章点亮状态。
- 浏览器预览我的页设置补齐温柔枯萎、每日提醒和提醒时间：`/api/settings` 复用 `settingsService` 写入已有字段，提醒时间复用 `reminderPreviewService.normalizeTime()`；页面保存后刷新提醒预览和订阅授权预检，不调用微信订阅消息。
- `tests/preview-smoke.js` 扩展覆盖温柔枯萎关闭、提醒开启、提醒时间保存、提醒预览时间和订阅 API 未接入状态。
- 浏览器预览记录页补齐历史工作台：服务端新增 `buildHistorySnapshot()`，复用历史搜索、月历、月度复盘、记录节奏、记忆胶囊、月度小札、公开线索和删除确认服务；前端展示月历翻月、搜索、心情筛选、本月/全部视图、编辑回流、月度小札借开头和本地删除确认。
- `tests/preview-smoke.js` 扩展覆盖历史预览版本、记忆胶囊、月度小札、公开线索、历史搜索、删除确认结构和删除后记录重算；新增的 `/api/history` 与 `/api/entry/delete` 仅用于浏览器本地预览，不代表正式业务接口。
- 浏览器预览我的页补齐草稿篮、安心小窝、公开快照、数据与隐私、云端预检、常用动作和分享预览：页面直接渲染现有服务层输出，继续草稿回到首页并刷新草稿预览，隐私动作可定位到备份或分享区域。
- `preview/server.js` 新增 `/api/draft/delete` 与 `/api/unpublish`，分别复用 `draftService.clearDraft()` 和 `gardenService.unpublishMine()`；`tests/preview-smoke.js` 扩展覆盖草稿保存/删除、公开后安心小窝状态、收回公开快照和重复收回的本地错误态。
- 新增 `tests/static-smoke.js` 和 `npm run test:static`：轻量检查项目 JSON 可解析、WXML 标签闭合和 `{{ }}` 成对、WXSS 注释与大括号成对；`npm test` 已串联核心 smoke、预览 smoke 和静态 smoke，但该检查不替代微信开发者工具编译。
- `tests/static-smoke.js` 扩展检查 WXML 事件绑定和组件声明：`bind*` / `catch*` / `capture-*` / `mut-bind` 指向的处理函数必须存在于同名页面或组件 JS，WXML 自定义组件标签必须在对应 JSON 的 `usingComponents` 中声明，声明路径也必须存在。
- 新增 `tests/preview-ui-smoke.js` 和 `npm run test:ui`：使用本机 Edge/Chrome 的 DevTools Protocol 启动真实浏览器，打开临时预览服务，保存记录、切换五个预览 tab、检查我的页关键模块、移动端横向溢出和非空截图；该检查依赖本机浏览器，按需单独运行，不替代微信开发者工具编译。
- 新增 `npm test` smoke test，覆盖项目结构和核心服务层行为。
- 新增项目文档：PRD、技术方案、测试清单、AI 协作流程。

### 当前仍是本地原型

- 未接微信登录。
- 未接云开发数据库。
- 未接内容安全接口。
- 未接订阅消息提醒。
- 未做真机视觉验收。

### 下一步建议

1. 查询微信云开发、登录、内容安全、订阅消息官方文档。
2. 设计云数据库集合和云函数。
3. 接入用户身份和云端同步。
4. 做真实公开花园分页。
5. 接入正式内容安全接口、云端举报队列和审核后台。
6. 接入 canvas/图片生成与保存相册能力。
7. 使用微信开发者工具跑编译和真机预览。
