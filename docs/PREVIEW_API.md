# 浏览器本地预览 API

这份文档只描述 `preview/server.js` 暴露的本地预览接口。它服务于快速跑通项目、给其他前端页面复用数据和交互，不是正式微信云端 API，也不代表登录、云数据库、内容安全、订阅消息、系统分享或真实 AI 已接入。

标准接口规格在 `docs/preview-openapi.json`，机器可读清单在 `docs/preview-api.json`。两份文件都只描述浏览器本地预览，不是线上云端合同。

本地预览服务启动后，默认地址是：

```powershell
npm run preview
```

```text
http://localhost:4173
```

数据默认写入 `preview/.state.json`。接口会复用现有小程序服务层和 `wx` 存储 mock，因此页面不是静态展示：保存记录、草稿、公开、点赞、评论、设置、备份恢复都会改变本机预览状态。

## 通用约定

- 请求体统一使用 JSON。
- 成功响应通常包含 `ok: true`。
- 失败响应通常包含 `ok: false`、`message`，部分失败会同时返回最新 `snapshot`。
- `snapshot.version` 当前为 `browser-preview-v1`。
- 日期使用 `YYYY-MM-DD`，月份使用 `YYYY-MM`。
- 没传日期时，服务端会使用本机今天日期。

最小请求封装示例：

```js
async function api(path, body) {
  const options = body === undefined
    ? {}
    : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    };
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok || data.ok === false) throw new Error(data.message || "Request failed");
  return data;
}
```

## 快照与备份

### `GET /api/health`

读取轻量本地预览健康状态。这个接口适合脚本、外部前端或交付检查先判断服务是否在线；它不会构建完整页面快照，也不代表正式微信或云端能力可用。

响应重点字段：

```json
{
  "ok": true,
  "service": "daily-bloom-browser-preview",
  "version": "browser-preview-v1",
  "scope": "browser-local-preview",
  "localOnly": true,
  "formalWechatReady": false,
  "counts": {
    "entries": 1,
    "drafts": 0,
    "storedBlooms": 0,
    "ownPublicBlooms": 0
  }
}
```

### `GET /api/state`

读取完整本地预览快照。前端换皮时建议先接这个接口完成首屏数据映射。

响应重点字段：

```json
{
  "ok": true,
  "snapshot": {
    "version": "browser-preview-v1",
    "today": "2026-07-01",
    "stats": {},
    "plant": {},
    "entries": [],
    "history": {},
    "blooms": [],
    "settings": {},
    "draftBasket": {},
    "publicStatus": {}
  }
}
```

### `GET /api/backup`

导出当前本机预览备份文本，并给出导出摘要。

响应重点字段：

```json
{
  "ok": true,
  "backupText": "{\"version\":\"daily-bloom-backup-v1\"}",
  "preview": {
    "ok": true,
    "summaryText": "2 条记录"
  }
}
```

## 记录和草稿

### `POST /api/entry`

保存或更新某天记录。保存后会清理该日期草稿，并重新计算植物、历史、公开预览、我的页统计等状态。

请求：

```json
{
  "date": "2026-07-01",
  "text": "喝了一杯好喝的咖啡，看到一只很肥的小猫。"
}
```

成功响应：

```json
{
  "ok": true,
  "snapshot": {}
}
```

常见失败：文本为空、过短、过长或命中本地拦截词时返回 `422`。

### `POST /api/entry/delete`

删除一条本机记录，并按剩余记录重新计算植物。删除公开快照来源记录不会自动收回花园里的公开快照。

请求：

```json
{
  "id": "entry-id"
}
```

记录不存在时返回 `404`。

### `POST /api/draft`

保存某天草稿，只改变本机草稿状态，不生成正式记录。

请求：

```json
{
  "date": "2026-07-01",
  "text": "这一句还没想好，先放在花盆边。"
}
```

响应：

```json
{
  "ok": true
}
```

### `POST /api/draft-preview`

根据输入文字生成草稿预览，包括字数状态、可能心情颜色和能否保存。它只用本地规则，不调用 AI。

请求：

```json
{
  "text": "今天风很软，买到一杯好喝的咖啡。"
}
```

响应重点字段：

```json
{
  "ok": true,
  "preview": {
    "state": "ready",
    "canSave": true
  }
}
```

### `POST /api/draft/delete`

删除某天草稿，不影响正式记录。

请求：

```json
{
  "date": "2026-07-01"
}
```

草稿不存在时返回 `404`。

## 历史

### `POST /api/history`

按月份、视图、关键词和心情筛选历史页快照。

请求：

```json
{
  "month": "2026-07",
  "viewMode": "month",
  "query": "咖啡",
  "moodLabel": "all"
}
```

`viewMode` 可选 `month` 或 `all`。`moodLabel` 传 `all` 表示不过滤心情。

响应：

```json
{
  "ok": true,
  "history": {
    "version": "history-preview-v1",
    "entries": [],
    "calendar": {},
    "monthlyReview": {}
  }
}
```

## 公开花园

### `POST /api/publish`

把当前小花发布为本地公开快照。它只发布快照，不上传云端，也不是跨用户真实社区。

请求：

```json
{}
```

没有可发布记录或本地预检不通过时返回 `422`。

### `POST /api/unpublish`

收回自己的本地公开小花，不删除私密记录、草稿或植物成长数据。

请求：

```json
{}
```

当前没有自己的公开快照时返回 `404`。

### `POST /api/like`

点赞或取消点赞某朵本地公开小花。

请求：

```json
{
  "id": "mine"
}
```

### `POST /api/comment`

给某朵本地公开小花添加评论。

请求：

```json
{
  "id": "mine",
  "text": "这朵好温柔"
}
```

评论为空、过长或命中本地拦截词时返回 `422`。正式版仍需要官方内容安全和审核后台。

## 设置

### `POST /api/settings`

更新本机设置。只提交需要修改的字段即可。

请求：

```json
{
  "displayName": "夜里浇水",
  "privacyDefault": "private",
  "plantReplyEnabled": true,
  "gentleWilt": true,
  "reminderEnabled": true,
  "reminderTime": "22:10",
  "welcomeAcknowledged": true
}
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `displayName` | string | 本地花园展示名 |
| `privacyDefault` | string | `private` 或 `public` |
| `plantReplyEnabled` | boolean | 是否展示本地小花回信 |
| `gentleWilt` | boolean | 是否使用温柔枯萎文案 |
| `reminderEnabled` | boolean | 是否开启本地提醒预览 |
| `reminderTime` | string | `HH:mm`，无效时会归一化 |
| `welcomeAcknowledged` | boolean | 是否隐藏首次本地隐私说明 |

## 内测反馈

这些接口只服务浏览器本地预览的内测反馈盒子，反馈保存在 `preview/.state.json` 对应的本机状态里，不会上传云端，也不是正式微信反馈系统。

### `GET /api/feedback`

读取本机内测反馈摘要、分级选项、页面选项和最近反馈列表。

响应重点字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `feedback.summaryText` | string | 反馈总览 |
| `feedback.chips` | array | 总数、阻塞、明显、待整理等统计 |
| `feedback.items` | array | 最近 12 条反馈 |
| `feedback.boundary` | string | 本地反馈边界说明 |

### `POST /api/feedback/submit`

提交一条本机内测反馈，并返回新的 `snapshot`。

请求：

```json
{
  "page": "garden",
  "severity": "major",
  "tester": "小明",
  "device": "Edge / Windows",
  "message": "花园页评论后我不确定是否成功。",
  "steps": "进入花园，输入评论，点击发送。",
  "expected": "发送后评论列表马上出现新内容。",
  "actual": "评论出现了，但我没注意到成功提示。",
  "contact": "可选备注",
  "activeView": "garden"
}
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `page` | string | `home`、`plant`、`history`、`garden`、`profile`、`overall` |
| `severity` | string | `blocker`、`major`、`minor`、`suggestion` |
| `message` | string | 必填，4 到 500 字 |
| `steps` / `expected` / `actual` | string | 可选，帮助复现和判断 |
| `tester` / `device` / `contact` | string | 可选，便于回访 |

`message` 太短时返回 `422`，并附带当前 `snapshot` 方便页面恢复。

### `GET /api/feedback/export`

导出独立的本机反馈 JSON 文本。导出结果不包含完整日记内容，只包含反馈条目和轻量上下文。

### `POST /api/feedback/clear`

清空本机内测反馈，不会删除记录、草稿、花园缓存或设置。

## 备份恢复

### `POST /api/backup/preview`

预览备份文本是否可导入，以及会覆盖哪些本机状态。

请求：

```json
{
  "text": "{\"version\":\"daily-bloom-backup-v1\"}"
}
```

响应始终为 `200`，通过 `preview.ok` 表达是否有效。

### `POST /api/backup/import`

导入有效备份文本，会覆盖当前浏览器预览里的记录、草稿、花园缓存和设置。

请求：

```json
{
  "text": "{\"version\":\"daily-bloom-backup-v1\"}"
}
```

备份无效时返回 `422`。

## 调试辅助

这些接口用于快速演示和测试，不应作为正式产品功能直接暴露。

### `POST /api/seed`

写入两条示例记录，并清理今天草稿。

### `POST /api/seed-wilted`

清空记录、草稿、花园缓存，写入一条四天前记录，用于演示温柔枯萎和补写恢复。

### `POST /api/reset`

清空本地预览记录、草稿和花园缓存。不会影响微信开发者工具里的小程序本机存储。

## 给新前端的接入顺序

1. 先用 `GET /api/state` 渲染五个主 tab：花盆、小花、记录、花园、我的。
2. 花盆页接 `POST /api/draft-preview` 做输入即时反馈，再接 `POST /api/draft` 做草稿保存。
3. 保存正式记录接 `POST /api/entry`，成功后用返回的 `snapshot` 直接刷新页面状态。
4. 记录页筛选接 `POST /api/history`，删除接 `POST /api/entry/delete`。
5. 花园页接 `POST /api/publish`、`/api/unpublish`、`/api/like`、`/api/comment`。
6. 我的页设置接 `POST /api/settings`，备份恢复接 `/api/backup`、`/api/backup/preview`、`/api/backup/import`。
7. 内测反馈接 `GET /api/feedback`、`POST /api/feedback/submit`、`GET /api/feedback/export`、`POST /api/feedback/clear`。
8. 每个可点击动作都要有加载、成功、失败反馈，不能只做静态页面跳转。

## 浏览器 API Client

浏览器预览内置了一个很薄的 client：

```html
<script src="/api-client.js"></script>
```

它会暴露 `window.DailyBloomApi`，也可以在 Node 测试中通过 `require("./preview/api-client")` 使用。类型声明在 `preview/api-client.d.ts`，给 TypeScript、React、Vue 或其他前端重写时参考。

示例：

```js
const health = await window.DailyBloomApi.getHealth();
const state = await window.DailyBloomApi.getState();
const saved = await window.DailyBloomApi.saveEntry({
  date: state.snapshot.today,
  text: "今天买到一杯好喝的咖啡。"
});
await window.DailyBloomApi.submitFeedback({
  page: "home",
  severity: "suggestion",
  message: "保存成功后的反馈很可爱，可以再明显一点。"
});
```

如果需要自己处理失败响应，用 `request`：

```js
const result = await window.DailyBloomApi.request("entry", { text: "" });
if (!result.ok) {
  console.log(result.status, result.data.message);
}
```

如果希望失败时直接抛错，用 `requireOk` 或各个便捷方法。

## 契约验证

接口文档和机器可读清单的覆盖情况由 `npm run test:api-doc` 检查；接口本身的可执行契约由 `npm run test:api-contract` 检查；浏览器 API client 由 `npm run test:api-client` 检查；类型声明由 `npm run test:api-types` 检查。日常可以直接跑：

```powershell
npm run test:api
```

该命令会启动临时预览服务，逐个调用 `docs/preview-api.json` 中列出的端点，验证关键响应形态、状态变化、client 端点映射和 `preview/api-client.d.ts` 类型声明，不会覆盖 `preview/.state.json`。
