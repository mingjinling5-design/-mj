# 每日小花

一个微信小程序原型：用户每天记录一件小事，文字情绪会生成一株独一无二的植物；连续三天没有记录会枯萎，补写后重新恢复。公开花园、点赞和评论目前使用本地存储模拟。

当前包含：

- 花盆首页：首次本地隐私说明、记录小事、本地季节氛围、成长瞬间反馈、花盆装饰印记、今日照看计划、日期上下文写作提示、自动保存草稿、草稿情绪预览、生成植物、可关闭的小花回信、补写恢复、公开前预览摘要、本地公开状态和状态化公开入口。
- 小花基因页：查看植物名字、编号、稀有度、性格、植物预览、本地花语便签、下次生长提示、花盆装饰解锁、成长时间线、本地基因解释、情绪、叶形、花形、颜色、结构化分享卡片、海报能力预检和最近记录。
- 记录页：查看、删除历史记录，可切换月份的小花日历，查看本月记录节奏、月度土壤小结、本地记忆胶囊、可借开头的月度小札和可操作公开线索，并支持本月/全部记录视图、关键词搜索、心情筛选和无结果引导动作。
- 复用组件：`components/plant-preview` 统一渲染植物预览。
- 公开花园：展示小花身份、花园氛围摘要、本地温柔互动提示、本地主题花园、社区守护摘要、本地复查队列预览、最新/互动多排序、心情颜色筛选、筛选空状态引导、点赞/取消点赞、快捷评论、评论草稿预检、删除自己的本地评论、标记非本人评论、举报标记、收回自己的公开小花、过滤视图；已标记视图会同时包含被标记小花和含被标记评论的小花，互动多只是浏览辅助，不做排行榜。
- 我的页：小花档案、记录统计、连续天数、今日小路标、安心小窝、本周花束、小花图鉴、成长徽章、本机草稿篮、草稿续写/删除、本地花园展示名、小花回信开关、提醒预览、订阅授权预检、数据与隐私状态、公开快照状态、收回公开快照、云端预检、包含草稿和设置的本机备份/恢复、导入预览与覆盖确认、分享预览、本机内测反馈盒子。
- 本地浏览器预览：`preview/` 使用 Node 服务模拟 `wx` 本机存储，复用现有服务层展示花盆、小花、记录、花园、我的页、草稿即时反馈、草稿篮管理、公开前可见字段预览、公开快照收回、分享卡片/海报能力预检、枯萎恢复演示、花园低压力浏览/安全摘要、本机备份/恢复和内测反馈主流程；它只用于快速验收，不替代微信开发者工具。
- 前端接入辅助：`preview/api-client.js` 提供浏览器/Node 薄 client，`preview/api-client.d.ts` 提供轻量类型声明，方便后续换 React、Vue 或其他前端时减少接口猜测。
- 项目文档：PRD、技术方案、测试清单、AI 协作 SOP。

## 运行

### 浏览器本地预览

```powershell
npm run preview
```

启动后打开 `http://localhost:4173`。预览数据写入 `preview/.state.json`，该文件只属于本地调试，不进入版本管理。

快速探活可访问 `http://localhost:4173/api/health`，完整页面状态仍从 `http://localhost:4173/api/state` 读取。

浏览器预览的“花盆”tab 会展示首次本地隐私说明，并复用首页照看计划、本地小天气、成长瞬间、小花回信、旧日小回声和写作灵感服务；“小花”tab 会复用现有植物详情服务，展示本地花语、下次生长、图鉴/花盆装饰、成长时间线、“为什么这样长”的规则解释、分享卡片预览和海报能力预检；“我的”tab 会展示今日小路标、本周花束、成长徽章、提醒预览、小花档案、安心小窝、草稿篮、公开快照、云端预检、分享预览和本机备份，并支持修改花园展示名、公开默认值、温柔枯萎、小花回信和每日提醒偏好。这些说明只代表本地派生结果，不是正式 AI 情绪诊断，也不代表系统分享、canvas 海报、保存相册、微信订阅消息或云端同步已经接入。
“记录”tab 会复用历史页服务展示月历、月度节奏、月度土壤小结、记忆胶囊、月度小札、公开线索、关键词搜索、心情筛选、编辑回流和本地删除确认；删除只影响浏览器预览本机记录，不会自动收回公开花园快照。
“花园”tab 还会展示本地主题花园、互动小纸条、心情颜色筛选和快捷评论短句；互动多仍只是浏览辅助，不做排行榜。

### 微信小程序预览

1. 打开微信开发者工具。
2. 选择“导入项目”，目录选择本文件夹 `F:\VI`。
3. AppID 可选择测试号或使用游客模式。
4. 编译后打开“花盆”和“花园”两个 tab。

## 文档

- `docs/WORKFLOW.md`：AI 协作开发流程。
- `docs/PRD.md`：产品需求文档。
- `docs/TECH_PLAN.md`：技术方案。
- `docs/TEST_PLAN.md`：测试与验收清单。
- `docs/COMPLETION_AUDIT.md`：当前完成度、证据和真实阻塞审计。
- `docs/DYNAMIC_INTERACTION_AUDIT.md`：页面动态交互、状态变化和本地边界审计。
- `docs/PREVIEW_API.md`：浏览器本地预览 API，供换前端或联调时复用。
- `docs/preview-openapi.json`：浏览器本地预览 API 的 OpenAPI 3 规格。
- `docs/USAGE.md`：本地运行、接口接入、测试和微信工具导入方法。
- `docs/FRONTEND_HANDOFF.md`：给下一位前端模型或开发者的换皮交接说明。
- `docs/FRONTEND_DATA_MAP.md`：`snapshot` 字段到五个主页面的前端数据地图。
- `docs/INTERNAL_TESTING_GUIDE.md`：小范围内测脚本、反馈模板和问题分级。
- `docs/preview-api.json`：机器可读的本地预览接口清单。
- `docs/INTERFACE_CHECKLIST.md`：正式接口查询清单。
- `docs/IMPLEMENTATION_LOG.md`：实现记录。
- `docs/CLOUD_MIGRATION_PLAN.md`：云端迁移计划。
- `PRODUCT.md` / `DESIGN.md`：产品语气和视觉系统上下文。

## 后续可接入

- 用云开发数据库替换本地存储。
- 用真正的情绪分析模型替换关键词算法。
- 增加用户登录、公开权限、举报和评论审核。

## 测试

完整本地交付前验证：

```powershell
npm run verify
```

`verify` 会串联核心 smoke、浏览器预览 smoke、静态检查、真实浏览器 UI 点击检查、JS 语法检查和遗留标记扫描。它仍不替代微信开发者工具编译与真机预览。

交付前本地体检：

```powershell
npm run check:delivery
```

`check:delivery` 会在生成截图的同时运行完整本地验证，检查 `http://localhost:4173` 是否在线，并汇总微信开发者工具前置状态。它用于内测前确认本地原型是否能打开、能看、能验收，不宣称正式微信线上版已经完成。

轻量项目状态：

```powershell
npm run status
```

`status` 会快速检查关键文档、npm 脚本、`/api/health` 在线状态和微信开发者工具前置状态。它不运行完整测试，也不替代 `verify` 或 `check:delivery`。

微信开发者工具环境预检：

```powershell
npm run verify:wechat
```

该命令会检查 `project.config.json`、`app.json` 和本机常见微信开发者工具 CLI 路径；如果工具安装在非默认目录，可设置 `WECHAT_DEVTOOLS_CLI` 为完整 `cli.bat` 路径。它只输出环境报告，不宣称已完成真实编译。

```powershell
npm test
```

`npm test` 由 `tests/run-all.js` 统一驱动，依次运行核心小程序原型 smoke test、浏览器本地预览 smoke test、轻量静态检查、动态交互检查、接口契约检查和植物生成性能基准，最后给出每组耗时与通过数量的汇总；任意一组失败都会以非 0 退出码结束。需要连 UI 检查一起跑时用 `node tests/run-all.js --with-ui`，只跑某几组用 `node tests/run-all.js --only=core,preview`。

核心 smoke test 会把"今天"固定为 `tests/support/fixed-today.js` 里的日期（默认 `2026-07-01`），否则"补写 / 更新 / 枯萎"这类断言会随真实运行日期漂移。改动示例数据或断言时，请同步调整这个常量，而不是依赖当天日期。

预览测试使用临时状态文件，不会覆盖 `preview/.state.json`；静态检查会验证 JSON 可解析、WXML 标签与 `{{ }}` 成对、WXML 事件处理函数存在、`usingComponents` 路径和自定义组件标签一致、WXSS 注释和大括号成对，但不替代微信开发者工具编译。

推送后 GitHub Actions 会在 Node 20 / 22 上自动跑同一套测试（`.github/workflows/ci.yml`），无需 `npm install`。

```powershell
npm run test:api
```

`test:api` 会检查 `preview/server.js` 中的本地接口是否全部写入 `docs/PREVIEW_API.md` 和 `docs/preview-api.json`，确认使用方法和交接文档里保留“页面不能只静态展示数据”的验收口径，并启动临时预览服务逐个调用接口契约样例和浏览器 API client。

```powershell
npm run test:data-map
```

`test:data-map` 会检查 `docs/FRONTEND_DATA_MAP.md` 是否覆盖当前 `snapshot` 顶层字段、历史页字段、五个主页面和关键本地接口，防止换前端时漏掉重要数据来源。

```powershell
npm run test:internal-guide
```

`test:internal-guide` 会检查 `docs/INTERNAL_TESTING_GUIDE.md` 是否保留内测边界、7 个核心测试场景、反馈模板、问题分级和交付前命令。

```powershell
npm run test:status
```

`test:status` 会检查轻量状态报告脚本是否输出关键文档、脚本、预览健康、微信前置状态和推荐命令。

```powershell
npm run test:perf
```

`test:perf` 会运行植物生成性能基准，验证缓存命中、LRU 上限和 60 条记录下的冷/热构建耗时预算，用于防止本地植物推理在后续迭代中退化。
```powershell
npm run test:ui
```

`test:ui` 会启动临时预览服务和本机 Edge/Chrome，通过浏览器真实点击花盆、小花、记录、花园、我的 tab，保存一条记录，检查移动端无横向溢出并抓取非空截图。它依赖本机浏览器，因此不放进默认 `npm test`，也不替代微信开发者工具编译。
