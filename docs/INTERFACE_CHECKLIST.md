# 接口查询清单

查询日期：2026-07-01  
查询来源：微信开放文档官方站 `developers.weixin.qq.com`

本清单用于正式接入前核对接口。未完成真机/开发者工具验证前，不得把云端能力视为已上线。

## 0. 接入总原则

- 不凭记忆写微信接口名、字段名或错误码。
- 页面层不直接调用云接口，优先通过 `services/` 或后续 `services/cloud/` 适配。
- 本地原型继续作为降级路径；云端失败时不得丢失用户本地记录。
- 公开花园上线前必须接入内容安全、举报状态和审核状态。
- 订阅消息必须先获得用户授权，不做默认打扰。

## 1. 微信登录

- 官方文档链接：<https://developers.weixin.qq.com/miniprogram/dev/api/open-api/login/wx.login.html>
- 接口名：`wx.login(Object object)`
- 关键入参：
  - `timeout`：超时时间，单位 ms。
  - `success` / `fail` / `complete`：回调。
- 关键出参：
  - `code`：用户登录凭证，需要发到开发者服务器或云函数换取用户身份。
  - `errMsg`：调用结果信息。
- 本项目用途：
  - 在云端版中建立用户身份，用于 entries、settings、plants、likes、comments 的归属。
- 权限/边界：
  - 前端只获取 `code`，不得把 `openid` 生成逻辑放在小程序本地。
  - `openid` 获取方式需在云函数或服务端按官方流程实现。
- 降级策略：
  - 登录失败时保持本地模式，可继续记录、查看历史、导出备份。
- 测试方式：
  - 微信开发者工具：登录成功、登录失败、弱网超时。
  - 真机：新用户、老用户、清缓存后重新登录。

## 2. 云开发初始化与云数据库

- 小程序端初始化官方文档：<https://developers.weixin.qq.com/miniprogram/dev/wxcloudservice/wxcloud/reference-sdk-api/init/client.init.html>
- 集合查询官方文档：<https://developers.weixin.qq.com/miniprogram/dev/wxcloudservice/wxcloud/reference-sdk-api/database/collection/Collection.get.html>
- 集合新增官方文档：<https://developers.weixin.qq.com/miniprogram/dev/wxcloudservice/wxcloud/reference-sdk-api/database/collection/Collection.add.html>
- 初始化方式：
  - `wx.cloud.init`：全局初始化云环境。
  - 官方文档说明：调用云函数、数据库、存储、云托管等 API 时需要指定云环境 ID；默认实例可使用 `wx.cloud.init` 传入的 `env`。
- 数据库调用：
  - `wx.cloud.database()`
  - `db.collection(collectionName).get()`
  - `db.collection(collectionName).add({ data })`
- 关键入参：
  - `.add({ data })`：`data` 为新增记录对象。
  - `.get()`：可结合 `where`、`skip`、`limit` 做查询和分页。
- 关键出参：
  - `.get()`：返回 `data: Array<Object>`。
  - `.add()`：返回新增记录 `_id`。
- 查询限制：
  - 官方文档说明：小程序端未指定 `limit` 时默认且最多取 20 条记录。
  - 官方文档说明：云函数端未指定 `limit` 时默认且最多取 100 条记录。
- 本项目用途：
  - entries：按用户和日期读写日记。
  - settings：同步隐私、提醒和温柔枯萎设置。
  - publicBlooms / comments / likes：公开花园、评论、点赞。
- 降级策略：
  - 云数据库不可用时继续使用 `services/storage.js` 本地存储。
  - 本地与云端同一天记录冲突时，后续按 `updatedAt` 较新者胜出。
- 测试方式：
  - 分页边界：0 条、1 条、20 条、21 条。
  - 权限边界：只能读写自己的 entries/settings/plants。
  - 弱网和失败：写入失败时本地记录不丢失。

## 3. 云函数

- 官方文档链接：<https://developers.weixin.qq.com/miniprogram/dev/wxcloudservice/wxcloud/reference-sdk-api/functions/Cloud.callFunction.html>
- 接口名：`wx.cloud.callFunction(object)`
- 关键入参：
  - `name`：云函数名，必填。
  - `data`：传给云函数的参数，可在云函数 `event` 中获取。
  - `config.env`：环境 ID，填写后会忽略 `init` 时指定的环境 ID。
- 关键出参：
  - `result`：云函数返回结果。
  - `requestID`：云函数执行 ID，可用于日志查询。
- 本项目用途：
  - 获取用户身份。
  - 写入/同步 entries。
  - 发布公开小花。
  - 点赞、评论、举报。
  - 调用内容安全服务。
- 权限边界：
  - 需要鉴权的写操作放在云函数中校验 `openid`。
  - 审核状态、举报状态不允许普通用户任意修改。
- 降级策略：
  - 云函数失败时返回结构化错误，页面提示可稍后重试；记录仍保存在本地。
- 测试方式：
  - 成功返回、业务失败、超时、云函数不存在、权限不足。
  - 使用 `requestID` 对照云开发日志。

## 4. 内容安全

- 内容安全列表官方文档：<https://developers.weixin.qq.com/miniprogram/dev/server/API/sec-center/>
- 文本内容安全识别：<https://developers.weixin.qq.com/miniprogram/dev/server/API/sec-center/sec-check/api_msgseccheck.html>
- 多媒体内容安全识别：<https://developers.weixin.qq.com/miniprogram/dev/server/API/sec-center/sec-check/api_mediacheckasync.html>
- 文本接口：
  - 接口名称：文本内容安全识别。
  - 请求路径：`/wxa/msg_sec_check`。
  - 官方描述：用于检查一段文本是否含有违法违规内容。
  - 关键字段：`access_token`、`openid`、`content`、`errcode`、`errmsg`。
- 多媒体接口：
  - 接口名称：多媒体内容安全识别。
  - 请求路径：`/wxa/media_check_async`。
  - 官方描述：用于异步校验图片/音频是否含有违法违规内容。
  - 关键字段：`access_token`、`openid`、`media_url`、`media_type`、`errcode`、`errmsg`。
- 本项目用途：
  - 记录公开前审核文本。
  - 评论发送前审核文本。
  - 后续分享图/小花图公开前审核图片。
- 降级策略：
  - 未接入或审核失败时，不开放真实公开社区，只允许本地模拟花园。
  - 审核接口异常时内容进入 `pending` 或阻止公开，不直接展示。
- 测试方式：
  - 正常文本、空文本、超长文本、违规样例、接口超时、异步图片回调未返回。

## 5. 订阅消息

- 用户授权官方文档：<https://developers.weixin.qq.com/miniprogram/dev/api/open-api/subscribe-message/wx.requestSubscribeMessage.html>
- 发送订阅消息官方文档：<https://developers.weixin.qq.com/miniprogram/dev/server/API/mp-message-management/subscribe-message/api_sendmessage.html>
- 模板选用官方文档：<https://developers.weixin.qq.com/miniprogram/dev/server/API/mp-message-management/subscribe-message/api_addwxanewtemplate.html>
- 已有模板列表官方文档：<https://developers.weixin.qq.com/miniprogram/dev/server/API/mp-message-management/subscribe-message/api_getwxapubnewtemplate.html>
- 用户授权接口：
  - 接口名：`wx.requestSubscribeMessage(Object object)`
  - 关键入参：`tmplIds`
  - 回调：`success` / `fail` / `complete`
- 服务端发送接口：
  - 接口名称：发送订阅消息。
  - 关键字段：`access_token`、`touser`、`template_id`、`page`、`data`、`miniprogram_state`、`lang`、`errcode`、`errmsg`。
- 本项目用途：
  - 用户开启提醒后，发送温柔的每日记录提醒。
  - 连续两天未记录时，可在用户授权范围内提醒一次。
- 权限/频率：
  - 必须由用户主动授权模板。
  - 不做强推，不把提醒作为打开 App 的必要条件。
- 降级策略：
  - 未授权或发送失败时，仅保留本地提醒偏好，不影响记录功能。
- 测试方式：
  - 授权接受、拒绝、模板不存在、发送失败、跳转 `page` 正确。

## 6. 分享能力

- 页面分享官方文档：<https://developers.weixin.qq.com/miniprogram/dev/reference/api/Page.html>
- 分享菜单官方文档：<https://developers.weixin.qq.com/miniprogram/dev/api/share/wx.showShareMenu.html>
- 保存图片官方文档：<https://developers.weixin.qq.com/miniprogram/dev/api/media/image/wx.saveImageToPhotosAlbum.html>
- 分享给好友：
  - 页面生命周期能力：`onShareAppMessage`
  - 常用返回字段：`title`、`path`、`imageUrl`
- 分享菜单：
  - 接口名：`wx.showShareMenu(Object object)`
  - 关键字段：`withShareTicket`、`success`、`fail`、`complete`
- 保存图片：
  - 接口名：`wx.saveImageToPhotosAlbum(Object object)`
  - 关键字段：`filePath`、`success`、`fail`、`complete`
- 本项目用途：
  - 分享小花详情页。
  - 后续生成图片海报后保存到相册。
- 降级策略：
  - 系统分享不可用时，仍可生成本地分享文案。
  - 保存相册失败时提示用户检查授权，不影响日记数据。
- 测试方式：
  - 好友分享 path 是否可打开。
  - 分享图缺失时是否使用默认图。
  - 相册授权拒绝、再次授权、保存成功。
