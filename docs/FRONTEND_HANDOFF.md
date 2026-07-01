# 前端换皮交接说明

这份文档给后续前端模型、设计师或开发者使用。当前前端可以继续优化视觉，但业务骨架、动态交互、本地边界和测试入口要保留。

## 一句话目标

每日小花是一个温柔、可爱、低压力的生活记录小程序。用户每天写一件小事，小花会根据文字情绪用本地规则长出不同叶形、颜色和花形；三天没记录会温柔枯萎，补写或新增记录后恢复。

## 当前可运行入口

```powershell
npm run preview
```

打开：

```text
http://localhost:4173
```

本地接口文档：

- `docs/PREVIEW_API.md`
- `docs/preview-openapi.json`
- `docs/preview-api.json`
- `docs/FRONTEND_DATA_MAP.md`
- `preview/api-client.js`
- `preview/api-client.d.ts`

使用方法：

- `docs/USAGE.md`

字段地图：

- `docs/FRONTEND_DATA_MAP.md`

## 设计语气

- 可爱但不幼稚。
- 温柔但不制造打卡焦虑。
- 年轻用户友好，文案要像轻轻陪伴，不像任务系统。
- 私密默认，公开前要说清楚会展示什么。
- 任何 AI、云端、审核、订阅、分享、海报能力，在真实接入前都必须写成“本地预览”或“能力预检”。
- 当前认可的视觉方向是奶油浅绿手机小花园：圆角手机画布、植物居中放大、今日记录轻卡片、底部 tab 常驻、发现页双列小花卡、详情页大植物加评论区、我的页头像统计和小花收藏横排。

## 必须保留的五个页面

### 花盆

核心任务：让用户几十秒内写下一件小事。

必须保留：

- 首访空花盆。
- 输入记录。
- 草稿自动保存。
- 草稿情绪预览。
- 日期切换和补写。
- 保存记录后刷新植物、成长瞬间、回信、历史和公开预览。
- 枯萎演示和补写恢复。
- 公开前可见字段预览。

主要接口：

- `GET /api/state`
- `POST /api/draft-preview`
- `POST /api/draft`
- `POST /api/entry`
- `POST /api/publish`
- `POST /api/settings`
- `POST /api/seed`
- `POST /api/seed-wilted`

### 小花

核心任务：解释这株小花为什么独一无二。

必须保留：

- 小花身份、编号、稀有度和性格。
- 植物预览。
- 本地花语。
- 下次生长提示。
- 图鉴和花盆装饰进度。
- 成长时间线。
- 本地基因解释。
- 分享文案和海报能力预检。

主要数据来自：

- `GET /api/state` 中的 `plant`、`identity`、`plantLanguage`、`nextGrowth`、`plantAlbum`、`potDecoration`、`growthTimeline`、`geneInsight`、`shareCard`、`posterReadiness`。

### 记录

核心任务：找回和整理过去的小事。

必须保留：

- 月历。
- 月份切换。
- 本月和全部视图。
- 搜索。
- 心情筛选。
- 月度小结、节奏、记忆胶囊和月度小札。
- 编辑回流首页。
- 删除确认，尤其是公开快照来源记录的边界说明。

主要接口：

- `POST /api/history`
- `POST /api/entry/delete`
- `POST /api/draft`
- `POST /api/draft-preview`

### 花园

核心任务：低压力浏览公开小花，不做排行焦虑。

必须保留：

- 公开自己的小花。
- 收回自己的公开快照。
- 点赞和取消点赞。
- 评论和评论预检。
- 快捷评论短句。
- 全部、我的、已标记视图。
- 心情颜色筛选。
- 最新和互动多排序，必须说明互动多不是排行榜。
- 本地社区守护摘要和复查队列。

主要接口：

- `POST /api/publish`
- `POST /api/unpublish`
- `POST /api/like`
- `POST /api/comment`

### 我的

核心任务：让用户知道自己的数据、设置和公开状态。

必须保留：

- 记录统计。
- 今日小路标。
- 本周花束。
- 成长徽章。
- 草稿篮。
- 展示名设置。
- 隐私默认值。
- 小花回信、温柔枯萎、提醒偏好和提醒时间设置。
- 提醒授权预检。
- 公开快照状态和收回入口。
- 数据与隐私状态。
- 云端预检。
- 本机备份导出、导入预览和确认恢复。

主要接口：

- `POST /api/settings`
- `GET /api/backup`
- `POST /api/backup/preview`
- `POST /api/backup/import`
- `POST /api/draft/delete`
- `POST /api/unpublish`
- `POST /api/reset`

## 动态交互底线

页面不能只静态展示数据。每个主页面都要至少保留一个会改变本机状态的动作，并有成功或失败反馈。

最低动态要求：

| 页面 | 最低动作 | 状态变化 |
| --- | --- | --- |
| 花盆 | 保存记录 | 植物、历史、统计、公开预览刷新 |
| 小花 | 轻触植物或查看派生详情 | 有即时反馈或派生内容更新 |
| 记录 | 搜索、筛选、翻月、删除 | 列表、月历或统计刷新 |
| 花园 | 点赞、评论、公开、收回 | 花园卡片和公开状态刷新 |
| 我的 | 修改设置、草稿操作、备份恢复 | 设置、草稿篮、数据状态刷新 |

## 接口接入建议

1. 需要快速判断服务是否在线时，先调 `GET /api/health`。
2. 页面启动再调 `GET /api/state`。
3. 用户输入时调 `POST /api/draft-preview` 做即时预览。
4. 用户停止输入或切换日期时调 `POST /api/draft` 保存草稿。
5. 正式保存调 `POST /api/entry`，成功后直接使用返回的 `snapshot` 刷新页面。
6. 历史页筛选调 `POST /api/history`。
7. 花园互动调 `/api/publish`、`/api/unpublish`、`/api/like`、`/api/comment`。
8. 我的页设置调 `/api/settings`，备份恢复调 `/api/backup`、`/api/backup/preview`、`/api/backup/import`。

可以直接加载 `/api-client.js`，使用 `window.DailyBloomApi.getHealth()`、`getState()`、`saveEntry()`、`getHistory()`、`publish()`、`comment()`、`updateSettings()` 等方法；也可以用 `window.DailyBloomApi.request(pathOrKey, payload)` 自己处理失败状态。

## 不要改丢的边界

- 不要把本地规则写成真实 AI 情绪分析。
- 不要把本地公开花园写成真实跨用户社区。
- 不要把本地轻量内容检查写成官方内容安全。
- 不要把提醒预览写成已经接入微信订阅消息。
- 不要把分享预览写成已经接入系统分享、canvas 海报或保存相册。
- 不要加入排行榜、强连续打卡、惩罚式枯萎或陌生人私信。

## 换前端后的验收命令

日常：

```powershell
npm test
```

交付前：

```powershell
npm run verify
```

预览服务已启动时：

```powershell
npm run check:delivery
```

只查接口文档、交接文档、接口契约和 API client：

```powershell
npm run test:api
```

真实浏览器点击和截图：

```powershell
npm run test:ui
```

微信工具前置环境：

```powershell
npm run verify:wechat
```

## 给下一位前端的最短提示词

```text
请基于 F:\VI 项目继续优化每日小花前端。先阅读 PRODUCT.md、DESIGN.md、docs/FRONTEND_HANDOFF.md、docs/PREVIEW_API.md 和 docs/USAGE.md。视觉方向参考 DESIGN.md 的 Reference Direction 2026-07-01：奶油浅绿手机小花园、植物居中放大、今日记录轻卡片、底部 tab、低压力公开花园。不要改业务接口，不要把本地预览包装成真实云端、真实 AI 或真实微信能力。页面必须保留动态交互：记录、草稿、历史筛选、公开、点赞、评论、设置、备份恢复、内测反馈。改完运行 npm test 和 npm run verify，并说明任何没法验证的微信开发者工具或真机部分。
```
