# 云端迁移计划

当前项目是本地原型。正式接入微信云开发前，必须先查询官方文档并补齐 `docs/INTERFACE_CHECKLIST.md`，不得凭记忆写接口。

## 1. 当前可迁移边界

已经集中在服务层的能力：

- `services/storage.js`：本地存储封装。
- `services/entryService.js`：记录保存、删除、统计、日历。
- `services/gardenService.js`：公开花园、点赞、评论、举报标记。
- `services/settingsService.js`：本地设置。
- `services/backupService.js`：本机备份。
- `services/shareService.js`：分享文案。
- `services/cloud/cloudModeService.js`：默认本地模式的云适配状态判断和资料页云端预检摘要；不发起真实云调用。

后续接云端时，优先新增云端服务适配，不直接改页面。

## 2. 建议迁移顺序

1. 查询微信登录、云开发初始化、云数据库、云函数官方文档。（已补齐到 `docs/INTERFACE_CHECKLIST.md`）
2. 新增 `services/cloud/`，先实现云模式状态判断和只读预检展示，再实现只读/写入适配。
3. 接入登录身份，确认 `openid` 获取方式。
4. 迁移 entries：保存记录、读取记录、删除记录。
5. 迁移 settings：保存隐私和提醒偏好。
6. 迁移 garden：公开小花、点赞、评论。
7. 接入内容安全：记录公开前审核、评论发送前审核。
8. 接入订阅消息：只在用户授权后提醒。
9. 做本地缓存和云端同步冲突处理。
10. 小范围内测，保留本机备份恢复入口。

## 3. 数据集合草案

集合名只是设计草案，正式建集合前仍需确认云开发权限模型。

### users

- `openid`
- `nickname`
- `avatar`
- `createdAt`
- `lastActiveAt`

### entries

- `openid`
- `date`
- `text`
- `textHash`
- `algorithmVersion`
- `traits`
- `visibility`
- `createdAt`
- `updatedAt`

### plants

- `openid`
- `stage`
- `state`
- `traits`
- `renderData`
- `algorithmVersion`
- `updatedAt`

### publicBlooms

- `openid`
- `owner`
- `note`
- `date`
- `plant`
- `likes`
- `commentsCount`
- `reported`
- `status`
- `updatedAt`

### comments

- `bloomId`
- `openid`
- `text`
- `status`
- `createdAt`

### likes

- `bloomId`
- `openid`
- `createdAt`

## 4. 权限原则

- 用户只能改自己的 entries、settings、plants。
- 公开花园可读范围需要根据产品阶段控制。
- 评论和点赞需要防重复、限频。
- 举报和审核状态不能由普通用户任意修改。
- 内容安全未接入前，不开放真实公开社区。

## 5. 冲突处理

- 本地和云端都有同一天记录时，以 `updatedAt` 较新的为准。
- 同一天只保留一条记录。
- 植物基因使用记录中的 `algorithmVersion`，不要静默重算旧数据。
- 公开小花重复发布时保留原点赞和评论。

## 6. 验收门槛

云端迁移完成前必须通过：

- 本地 smoke test。
- 微信开发者工具编译。
- 真机预览。
- 登录失败降级测试。
- 弱网保存失败提示。
- 云数据库读写权限测试。
- 内容安全失败和不确定状态测试。
- 旧本地数据导入云端测试。
