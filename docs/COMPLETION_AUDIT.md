# 完成度审计

## 结论

本地原型已完成：当前项目已经跑通“每日记录 -> 生成小花 -> 三天未记录枯萎 -> 补写恢复 -> 公开花园展示/点赞/评论 -> 历史回看 -> 我的页设置/备份”的完整闭环，并提供微信小程序页面结构与浏览器本地预览。

当前不能宣称完成正式线上版：微信开发者工具编译、真机预览、微信登录、云开发数据库、官方内容安全、订阅消息、canvas 海报、系统分享和真实 AI 情绪分析仍未接入。这些能力需要 AppID、云环境、模板 ID、内容安全策略、官方接口确认和真机验收，不能用本地模拟冒充。

## 审计范围

- 产品范围：`docs/PRD.md` 中的 MVP、当前补充范围和 V1 接入边界。
- 技术范围：小程序页面、服务层、复用组件、浏览器预览、测试脚本和接口文档。
- 验证范围：自动化 smoke、静态检查、浏览器 UI 点击检查、JS 语法检查和标记扫描。

## 功能对齐

| 模块 | PRD 要求 | 当前状态 | 主要证据 | 验证方式 |
| --- | --- | --- | --- | --- |
| 花盆首页 | 首次打开空花盆、记录当天小事、同日更新、补写日期 | 本地原型已完成 | `pages/home/*`、`services/entryService.js`、`services/draftService.js` | `npm test`、`npm run test:ui` |
| 植物生成 | 文字情绪决定叶形、颜色、花形和阶段 | 本地规则已完成 | `utils/plant.js`、`components/plant-preview/*` | `tests/smoke.js` |
| 独一无二感 | 稳定名字、编号、稀有度、性格和收藏进度 | 本地派生已完成 | `plantIdentityService`、`plantAlbumService`、`milestoneService` | `tests/smoke.js`、`tests/preview-smoke.js` |
| 枯萎恢复 | 连续三天未记录枯萎，补写或新增后恢复 | 本地闭环已完成 | `entryService.buildCareSummary()`、`utils/plant.js`、预览枯萎演示接口 | `tests/smoke.js`、`tests/preview-smoke.js`、`test:ui` |
| 草稿 | 未保存输入按日期保留，并有本地情绪预览 | 已完成 | `draftPreviewService`、`draftBasketService`、首页与我的页 | `tests/smoke.js`、`tests/preview-smoke.js` |
| 小花基因页 | 花语、下次生长、成长时间线、基因解释、分享预览 | 已完成 | `pages/plant/*`、植物详情服务组、`shareService` | `tests/smoke.js`、`tests/preview-smoke.js` |
| 记录页 | 历史列表、月历、月度复盘、搜索筛选、编辑回流、删除确认 | 已完成 | `pages/history/*`、月度服务组、`historyActionService` | `tests/smoke.js`、`tests/preview-smoke.js` |
| 公开前透明 | 发布前展示可公开字段、隐私默认值和本地审核提示 | 已完成 | `publicPreviewService`、`publicStatusService` | `tests/smoke.js`、`tests/preview-smoke.js` |
| 公开花园 | 展示公开小花、点赞、取消点赞、评论、删除自己的评论、标记、收回 | 本地模拟已完成 | `pages/garden/*`、`gardenService`、社区服务组 | `tests/smoke.js`、`tests/preview-smoke.js`、`test:ui` |
| 我的页 | 统计、设置、提醒预览、草稿篮、备份恢复、数据隐私、公开快照 | 已完成 | `pages/profile/*`、资料页服务组、`backupService` | `tests/smoke.js`、`tests/preview-smoke.js` |
| 浏览器预览 | 不依赖微信工具即可跑主流程 | 已完成 | `preview/server.js`、`preview/app.js`、`preview/styles.css` | `npm run preview`、`npm run test:preview`、`npm run test:ui` |
| 动态交互 | 页面不能只是静态展示，必须有动作、反馈和状态变化 | 已完成本地交互闭环 | `docs/DYNAMIC_INTERACTION_AUDIT.md`、`components/plant-preview/*`、页面事件处理 | `npm test`、`npm run test:preview`、`npm run test:ui` |
| 本地接口文档 | 换前端或联调时需要清晰接口、标准规格、使用方法、字段地图、可执行契约、可复用调用层和类型声明 | 已完成本地预览 API 文档、OpenAPI 规格、前端交接说明、数据地图、接口契约测试、浏览器 API client 和类型声明 | `docs/PREVIEW_API.md`、`docs/preview-api.json`、`docs/preview-openapi.json`、`docs/USAGE.md`、`docs/FRONTEND_HANDOFF.md`、`docs/FRONTEND_DATA_MAP.md`、`preview/api-client.js`、`preview/api-client.d.ts`、`tests/openapi-smoke.js`、`tests/api-contract-smoke.js`、`tests/api-client-smoke.js`、`tests/api-types-smoke.js`、`tests/data-map-smoke.js` | `npm run test:api`、`npm run test:data-map` |
| 本地健康检查 | 外部前端和交付脚本需要轻量判断预览服务是否在线 | 已完成本地 `/api/health`、client 方法和交付体检探测 | `preview/server.js`、`preview/api-client.js`、`docs/PREVIEW_API.md`、`tests/api-contract-smoke.js`、`tests/delivery-check.js` | `npm run test:api`、`npm run check:delivery` |
| 轻量状态报告 | 接手前需要快速判断文档、脚本、预览健康和微信边界 | 已完成只读 `npm run status` 和覆盖检查 | `tests/status.js`、`tests/status-smoke.js` | `npm run status`、`npm run test:status` |
| 内测交付 | 小范围试用需要测试脚本、反馈入口、反馈模板和问题分级 | 已完成内测指南、本机内测反馈盒子、导出接口和覆盖检查 | `docs/INTERNAL_TESTING_GUIDE.md`、`services/feedbackService.js`、`preview/app.js`、`preview/server.js`、`tests/internal-guide-smoke.js`、`tests/api-contract-smoke.js` | `npm run test:internal-guide`、`npm run test:api` |
| 小程序结构 | 页面、tab、组件声明和静态结构正确 | 静态检查已覆盖 | `app.json`、页面四件套、组件四件套 | `npm run test:static` |
| 微信工具环境 | 检查真实小程序编译前置条件 | 已有预检入口，未替代真实编译 | `project.config.json`、`app.json`、`tests/wechat-preflight.js` | `npm run verify:wechat` |
| 云端/登录 | 用户身份、跨设备同步、云数据库 | 未接入，已有迁移计划 | `docs/CLOUD_MIGRATION_PLAN.md`、`cloudModeService` | 需 AppID、envId、官方接口和真机验证 |
| 内容安全 | 正式公开社区审核 | 未接入官方接口，本地轻量检查已完成 | `contentSafetyService`、`communitySafetyService`、接口清单 | 需官方内容安全接口和审核后台 |
| 订阅提醒 | 微信订阅消息 | 未实际请求授权，仅做预检 | `reminderPreviewService`、接口清单 | 需模板 ID 和授权触发方案 |
| 分享/海报 | 系统分享、canvas 图片、保存相册 | 未实际接入，仅做结构化预览和能力预检 | `shareService`、接口清单 | 需微信开发者工具与真机验证 |
| AI 情绪分析 | 真实模型理解文本情绪 | 未接入，当前明确为本地规则 | `utils/plant.js`、各说明文案 | 需模型选型、隐私策略、失败降级和成本评估 |

## 自动化证据

当前交付前建议运行：

```powershell
npm run verify
```

`npm run verify` 会依次执行：

- `npm test`：核心服务 smoke、浏览器预览 smoke、静态结构检查、动态交互检查、本地预览 API 文档检查、OpenAPI 规格检查、接口契约检查、API client 检查、类型声明检查、前端数据地图检查、内测指南检查、轻量状态报告检查和植物生成性能基准。
- `npm run test:ui`：启动临时预览服务，用本机 Edge/Chrome 真实点击五个 tab，保存记录，检查首次空盆、切 tab 后无残留 toast、移动端无横向溢出和非空截图。
- `npm run check:delivery`：带截图目录运行完整本地验证，确认 8 张验收截图新鲜非空、浏览器预览在线，并汇总微信开发者工具前置状态。
- JS 语法检查：对页面、服务、预览、测试和工具层执行 `node --check`。
- 标记扫描：检查常见遗留标记、冲突标记和调试语句。

另有微信开发者工具环境预检：

```powershell
npm run verify:wechat
```

它会检查项目配置和本机常见 CLI 路径，输出 `cli_found` 或 `cli_missing`。该命令只证明“当前机器是否具备进一步跑微信工具验收的前置条件”，不证明小程序已经真实编译或真机通过。

## 真实阻塞

- 若 `npm run verify:wechat` 输出 `cli_missing`，说明当前机器没有找到可调用的微信开发者工具 CLI，因此不能自动证明微信小程序真实编译通过。
- 当前没有正式 AppID、云开发 envId、数据库集合、云函数、模板 ID 和内容安全配置。
- 公开花园是浏览器/小程序本地存储模拟，不是跨用户真实社区。
- “AI”相关体验均为本地规则派生，不是模型接口结果。

## 下一步进入正式版前必须补齐

1. 用微信开发者工具导入 `F:\VI`，完成编译、预览和真机基础验收。
2. 按 `docs/INTERFACE_CHECKLIST.md` 再次核对官方接口，确认入参、出参、授权、错误处理和降级。
3. 按 `docs/CLOUD_MIGRATION_PLAN.md` 建立云数据库和云函数，迁移登录、记录、公开花园、点赞、评论和举报。
4. 接入官方内容安全后，才开放真实公开社区。
5. 接入订阅消息、canvas 海报、系统分享和保存相册后，再把预检文案改成真实能力状态。
