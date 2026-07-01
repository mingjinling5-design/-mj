# 动态交互审计

## 结论

当前项目不是静态页面集合。核心页面都有可操作入口、即时反馈和本地状态变化；浏览器预览和微信小程序页面都保留了这些互动。所有动态能力都限定在本地原型范围内，不伪装成真实云端、真实 AI、真实审核或微信系统能力。

## 页面交互地图

| 页面 | 用户动作 | 反馈/状态变化 | 证据 | 验证 |
| --- | --- | --- | --- | --- |
| 花盆首页 | 输入文字 | 本机草稿保存、字数变化、草稿情绪预览变化 | `pages/home/home.js`、`draftService`、`draftPreviewService` | `npm test`、`npm run test:preview` |
| 花盆首页 | 切换日期 | 回填已有记录或草稿，提示变成补写/编辑/继续草稿 | `entryDateContextService`、`writingPromptService` | `npm test` |
| 花盆首页 | 点击灵感短句或旧日回声 | 写入当前日期草稿，不保存正式记录 | `applyPrompt`、`applyMemoryEchoPrompt` | `npm test`、`npm run test:preview` |
| 花盆首页 | 保存记录 | 植物阶段、颜色、成长瞬间、回信、公开预览、历史记录同步变化 | `entryService.saveEntry()`、`growthMomentService`、`plantReplyService` | `npm test`、`npm run test:ui` |
| 共用小花预览 | 轻触小花 | 小花轻晃并显示本地回应气泡，不写入存储 | `components/plant-preview/*`、`preview/app.js` | `npm run test:static`、`npm run test:ui` |
| 小花页 | 查看小花基因 | 根据本机记录展示身份、花语、下次生长、图鉴、时间线和分享预检 | `pages/plant/*`、植物详情服务组 | `npm test`、`npm run test:preview` |
| 记录页 | 翻月、筛选、搜索 | 月历、列表、月度复盘、空状态和公开线索联动变化 | `pages/history/*`、历史/月度服务组 | `npm test`、`npm run test:preview` |
| 记录页 | 编辑或删除记录 | 编辑回流首页；删除后重算植物、统计和历史列表 | `entryService.setPendingEditDate()`、`historyActionService` | `npm test`、`npm run test:preview` |
| 花园页 | 切换视图、心情筛选、排序 | 可见小花、氛围摘要、互动提示、空状态同步变化 | `pages/garden/*`、花园服务组 | `npm test`、`npm run test:preview` |
| 花园页 | 点赞、取消点赞、评论、快捷评论 | 点赞数、评论列表、评论预检和评论照看提示变化 | `gardenService`、`commentPreviewService`、`commentCareService` | `npm test`、`npm run test:preview` |
| 花园页 | 举报/标记/收回 | 本地复查队列、已标记视图、公开快照状态同步变化 | `communitySafetyService`、`publicStatusService` | `npm test`、`npm run test:preview` |
| 我的页 | 修改设置 | 展示名、公开默认值、小花回信、温柔枯萎、提醒预览同步变化 | `pages/profile/*`、`settingsService` | `npm test`、`npm run test:preview` |
| 我的页 | 草稿续写/删除、公开快照收回、备份恢复 | 草稿篮、公开状态、数据状态和安心小窝同步变化 | `draftBasketService`、`backupService`、`privacyNestService` | `npm test`、`npm run test:preview` |
| 浏览器预览 | 点击五个 tab 并保存记录 | 真实浏览器中页面切换、保存和移动端布局都被验证 | `tests/preview-ui-smoke.js` | `npm run test:ui` |

## 动态边界

- 动态交互可以改变本机记录、草稿、设置、花园缓存和预览状态。
- 轻触小花只产生即时 UI 反馈，不改变植物基因、记录或统计。
- 公开花园互动仍是本地模拟，不代表真实跨用户社区。
- 小花回信、花语、回声、主题花园和互动短句都来自本地规则，不代表真实 AI。
- 提醒、云端、内容安全、系统分享和海报能力只做预检，正式接入前不得改成“已完成”。

## 验收命令

```powershell
npm run test:interaction
```

`test:interaction` 是语义层交互 smoke，检查页面是否保留输入、筛选、点赞、评论、编辑、删除、设置、备份、草稿回流、公开状态和轻触小花等动态入口，防止后续迭代把功能退化成静态展示。

```powershell
npm run verify
```

`verify` 会覆盖核心服务、浏览器预览、静态结构、真实浏览器 UI 点击、JS 语法和遗留标记扫描。动态体验里最关键的浏览器路径会真实点击小花并检查回应文案出现。

```powershell
npm run verify:wechat
```

该命令只检查微信开发者工具前置环境。真实小程序编译和真机动态验收仍需要微信开发者工具、AppID 和设备。
