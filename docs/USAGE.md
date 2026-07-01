# 使用方法

这份说明面向本地跑项目、交给其他前端继续优化、以及内测前自检。当前项目可以跑出本地完整闭环，但还不是正式微信线上版。

## 1. 本地浏览器跑起来

在项目根目录执行：

```powershell
npm run preview
```

打开：

```text
http://localhost:4173
```

可以直接试这些动作：

- 花盆页：输入一件小事，保存后看植物、成长瞬间、回信和历史同步变化。
- 花盆页：点“等你回来示例”，再保存今天记录，看枯萎恢复。
- 记录页：切月份、搜索、筛选、编辑回流、删除记录。
- 花园页：公开自己的小花、点赞、评论、筛选、排序、收回公开快照。
- 我的页：改展示名、提醒时间、隐私默认值，生成备份，预览导入，再确认恢复。

快速确认预览服务是否在线：

```powershell
Invoke-RestMethod -Uri http://localhost:4173/api/health
```

浏览器预览数据写在 `preview/.state.json`。想从干净状态开始，可以在页面里点“清空预览数据”，或调用：

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4173/api/reset -ContentType "application/json" -Body "{}"
```

## 2. 给其他前端复用接口

本地预览接口文档在 `docs/PREVIEW_API.md`，OpenAPI 规格在 `docs/preview-openapi.json`，机器可读清单在 `docs/preview-api.json`，浏览器端薄 client 在 `preview/api-client.js`，类型声明在 `preview/api-client.d.ts`，页面字段地图在 `docs/FRONTEND_DATA_MAP.md`。

推荐接入顺序：

1. 先接 `GET /api/state` 渲染页面。
2. 输入框接 `POST /api/draft-preview` 和 `POST /api/draft`。
3. 保存记录接 `POST /api/entry`。
4. 历史筛选接 `POST /api/history`。
5. 花园互动接 `POST /api/publish`、`/api/unpublish`、`/api/like`、`/api/comment`。
6. 我的页接 `POST /api/settings`、`GET /api/backup`、`POST /api/backup/preview`、`POST /api/backup/import`。

页面验收口径：不能只静态展示数据。每个主页面至少要有一个真实动作改变状态，并给用户反馈。

新前端可以直接加载：

```html
<script src="/api-client.js"></script>
```

然后调用：

```js
const state = await window.DailyBloomApi.getState();
await window.DailyBloomApi.saveEntry({
  date: state.snapshot.today,
  text: "今天买到一杯好喝的咖啡。"
});
```

## 3. 本地测试

小范围找人试用前，可以先读 `docs/INTERNAL_TESTING_GUIDE.md`，里面有 15 分钟内测脚本、我的页内测反馈盒子、反馈模板和问题分级。

日常改完先跑：

```powershell
npm test
```

内测或交付前跑：

```powershell
npm run verify
```

如果预览服务已经在 `http://localhost:4173` 跑着，再跑交付体检：

```powershell
npm run check:delivery
```

想先快速看项目状态，不跑完整测试：

```powershell
npm run status
```

单独检查接口文档、接口契约和 API client：

```powershell
npm run test:api
```

单独检查前端数据地图：

```powershell
npm run test:data-map
```

单独检查内测指南：

```powershell
npm run test:internal-guide
```

单独检查轻量状态报告：

```powershell
npm run test:status
```

单独跑真实浏览器点击和截图检查：

```powershell
npm run test:ui
```

## 4. 微信开发者工具

1. 打开微信开发者工具。
2. 导入项目目录 `F:\VI`。
3. AppID 使用测试号、游客模式，或换成你的真实 AppID。
4. 编译后依次检查花盆、小花、记录、花园、我的五个 tab。

本机可先做环境预检：

```powershell
npm run verify:wechat
```

如果输出 `cli_missing`，只表示当前机器没有找到可调用的微信开发者工具 CLI，不等于小程序代码一定坏了。真实编译和真机预览仍需要在微信开发者工具里完成。

## 5. 当前边界

已完成本地原型：

- 每日记录、同日更新、补写。
- 空花盆、植物生成、三天未记录枯萎、补写恢复。
- 历史、搜索、筛选、月度回看。
- 本地公开花园、点赞、评论、举报标记、收回。
- 设置、提醒预览、草稿篮、备份恢复。
- 浏览器预览和自动化测试。

还未接入正式能力：

- 微信登录和真实用户身份。
- 云数据库、云函数、跨设备同步。
- 官方内容安全。
- 微信订阅消息。
- 系统分享、canvas 海报、保存相册。
- 真实 AI 情绪分析。
- 跨用户真实公开社区。
