---
name: 每日小花
description: 温柔可爱的每日小事植物记录小程序
colors:
  surface-warm: "#fffaf3"
  surface-card: "#ffffff"
  surface-soft: "#fbf7ef"
  primary-leaf: "#2f6b4f"
  primary-leaf-soft: "#edf4e8"
  soil: "#80601d"
  soil-soft: "#fff4df"
  warning: "#9c3b2f"
  border-warm: "#eadfcd"
  text-strong: "#27241f"
  text-muted: "#6f675e"
typography:
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "50rpx"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "0"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "30rpx"
    fontWeight: 900
    lineHeight: 1.3
    letterSpacing: "0"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "26rpx"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "22rpx"
    fontWeight: 900
    lineHeight: 1.3
    letterSpacing: "0"
rounded:
  pill: "999rpx"
  card: "24rpx"
  panel: "18rpx"
spacing:
  xs: "8rpx"
  sm: "14rpx"
  md: "22rpx"
  lg: "28rpx"
components:
  button-primary:
    backgroundColor: "{colors.primary-leaf}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.pill}"
    padding: "0 28rpx"
    height: "92rpx"
  chip-soft:
    backgroundColor: "{colors.soil-soft}"
    textColor: "{colors.soil}"
    rounded: "{rounded.pill}"
    padding: "8rpx 14rpx"
  card-default:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-strong}"
    rounded: "{rounded.card}"
    padding: "22rpx"
---

# Design System: 每日小花

## 1. Overview

**Creative North Star: "口袋里的小花盆"**

每日小花的界面像一个温暖、干净、可随手打开的小花盆工作台。它要帮助用户快速写下一件真实小事，而不是把记录变成任务管理。可爱感来自植物、轻文案、柔和色块和状态反馈，不来自过度装饰。

这是 product register：设计服务于写作、查看植物、公开前确认和数据管理。控件必须稳定、可读、可点。页面可以柔软，但不能像营销页，也不能像游戏活动页那样抢走输入框的注意力。

**Key Characteristics:**
- 暖色底、叶绿主行动、土壤色辅助状态。
- 大圆角和胶囊按钮用于降低压力，但卡片半径保持克制。
- 文案轻松可爱，状态说明清楚直接。
- 所有 AI、云端、审核能力在接入前必须写明边界。

### Reference Direction 2026-07-01

用户认可的界面方向是“奶油浅绿手机小花园”：浅奶油背景、圆角手机画布、顶部居中标题、植物大图居中、今日记录卡贴近底部、底部四 tab 常驻、发现页双列小花卡、详情页大植物加评论区、我的页用头像统计和小花收藏横排。植物可以偏水彩插画质感，页面信息保持轻、白、安静，核心状态用少量暖绿和土壤色表达。

该方向不是静态海报。空盆、记录后生长、三天未记录枯萎、补写恢复生机必须是同一套页面状态流转；每个状态都要有可操作入口、即时反馈和本地数据变化。

### Mini Program Home / Plant Preview

**Style:** 真实小程序首页优先呈现“打开就是小花园”的感觉：顶部标题居中、状态胶囊轻量贴边、植物大图不放在厚卡片里、花盆居中带柔和底光，今日记录卡可以轻微上浮贴近植物区底部。记录卡内部继续保留日期、草稿、灵感和预览等动态控件，但视觉上要比照看、公开、回声等陪伴卡更靠前。

**Rule:** 这只是视觉层级调整，不能把记录、补写、枯萎恢复、草稿预览或公开状态做成静态样张；植物组件继续读取现有 `plant`、`decoration` 和本地服务输出，不新增伪 AI 规则，不改变植物生成算法。

### Botanical Rendering

**Style:** 植物要像柔和的植物插画，而不是涂鸦色块。叶片需要有渐变、高光、中脉和轻微侧脉；花朵需要拆成独立花瓣、花心和萼片，成熟株可以更茂密但不能顶到页面标题或遮住记录入口。花盆保留陶土质感、土壤椭圆和轻阴影。

**Rule:** 真实感来自动态渲染结构和 CSS 质感，不来自替换为静态图片；文字情绪仍然通过 `utils/plant.js` 输出叶形、花形、颜色、花瓣和状态，不新增真实 AI 判断，不改变记录、补写、枯萎和公开流程。

### Mini Program Core Tabs

**Style:** 真实小程序的发现/花园页应使用双列小花卡，让公开小花像参考图里的轻量作品墙；每张卡先呈现主人、小花身份、植物预览和一句记录，再承载点赞、评论、标记和收回等真实动作。小花详情页进入后先看大植物，再看身份、花语、下次生长和基因解释。我的页第一屏像个人小花档案：居中标题、头像感圆形标识、关键统计和小花档案/图鉴收藏。

**Rule:** 双列花卡和个人档案只是信息层级，不改变 `gardenService`、`entryService`、`shareService`、设置、备份或本地审核规则；所有点赞、评论、筛选、收回公开快照、草稿续写和备份恢复仍必须通过现有事件绑定和服务层完成。

## 2. Colors

色彩是暖纸面加叶绿行动色，再用土壤色表达灵感、补写和低压力提示。

### Primary
- **叶脉绿**：用于主按钮、完成状态、当前选中和可继续动作。

### Secondary
- **土壤棕**：用于灵感、补写、预警说明和温柔提醒。

### Tertiary
- **恢复红棕**：只用于错误、举报、拒绝和枯萎风险，不做装饰色。

### Neutral
- **暖纸面**：全局页面背景。
- **白色卡片**：主要内容承载面。
- **奶油面板**：输入框、预览区、轻提示和二级面板。
- **暖边线**：卡片边框和分隔线。
- **墨色正文**：标题和正文。
- **灰棕说明**：辅助说明、日期和元信息。

### Named Rules

**The One Leaf Rule.** 叶脉绿只用于真正可行动、已完成或当前选中，不用来铺满页面。

**The No Fake Magic Rule.** 涉及 AI、云端、审核、订阅和海报能力时，颜色不能暗示已经接入真实能力，必须配合文案说明本地边界。

## 3. Typography

**Display Font:** 系统无衬线  
**Body Font:** 系统无衬线  
**Label/Mono Font:** 无独立等宽字体

**Character:** 字体保持微信小程序原生亲和感。层级靠字号、字重和间距建立，不使用花体或显示字体。

### Hierarchy
- **Headline** (900, 50rpx, 1.1): 页面标题和首屏主识别。
- **Title** (900, 30rpx, 1.3): 卡片标题、模块标题、重要状态。
- **Body** (700, 26rpx, 1.5): 说明文案、提示、记录摘要。
- **Label** (900, 22rpx, 1.3): eyebrow、徽章、chips、元信息。

### Named Rules

**The Small Thing Rule.** 记录入口附近的文字必须短，避免大段说明压住用户输入。

## 4. Elevation

系统以边框和暖色块分层为主，阴影只用于欢迎卡、照看卡等需要从背景抬起的重点区域。普通列表和输入控件不使用重阴影。

### Shadow Vocabulary
- **Ambient Card** (`0 14rpx 36rpx rgba(68, 54, 34, 0.07)`): 首次说明、重点照看卡。
- **Care Lift** (`0 14rpx 40rpx rgba(68, 54, 34, 0.08)`): 今日照看卡。

### Named Rules

**The Paper First Rule.** 默认使用纸面、边线和色块建立层级，阴影不是装饰。

## 5. Components

### Buttons
- **Shape:** 胶囊形，最小高度 92rpx。
- **Primary:** 叶脉绿背景、白色文字，用于保存、公开、关键继续动作。
- **Secondary / Ghost:** 浅绿或奶油底，用于导航和低风险动作。
- **Disabled:** 浅灰底和灰棕文字，必须保留足够可读性。

### Chips
- **Style:** 胶囊形，浅色底、粗体小字。
- **State:** 绿色代表完成或当前，土壤色代表灵感和补写，红棕色代表风险。

### Cards / Containers
- **Corner Style:** 24rpx 卡片，18rpx 内部面板。
- **Background:** 主卡白底，轻提示用奶油底、浅绿底或浅土壤底。
- **Shadow Strategy:** 默认无阴影，重点卡可用轻阴影。
- **Border:** 1rpx 暖边线。
- **Internal Padding:** 18rpx 到 24rpx。

### Inputs / Fields
- **Style:** 奶油底、暖边线、22rpx 圆角。
- **Focus:** 小程序原生输入反馈即可，不新增重描边。
- **Error / Disabled:** 错误使用红棕文案，不能只靠颜色。

### Navigation
- **Style:** 原生 tabBar，页面顶部使用日期 eyebrow、标题和状态胶囊。顶部不放复杂导航。

### Ambient Scene
- **Style:** 放在植物预览之后，用季节、照看状态和记录数生成轻量氛围。
- **Rule:** 氛围卡只提供陪伴感，不改变植物算法、不写入存储。

### Growth Moment
- **Style:** 放在植物预览附近，用紧凑反馈条解释本次记录带来的阶段、心情、叶形/花形和颜色变化。
- **Rule:** 只解释已有本地植物结果，不重新计算植物、不调用 AI、不作为情绪诊断。

### Next Growth
- **Style:** 放在小花基因页当前样子之后，用温柔提示、短句胶囊和三枚进度 chip 说明下一次记录可能推进的方向。
- **Rule:** 只基于当前阶段、图鉴和装饰进度做本地说明，不做 AI 预测，不制造连续打卡压力。

### Plant Language
- **Style:** 放在小花基因页当前样子之后、下次生长之前，用一句花语、短说明和三枚 chip 总结这株小花此刻的气质。
- **Rule:** 只基于本机植物状态、身份、记录统计和最近记录生成；枯萎态是恢复提示，不是惩罚，不调用 AI，不上传记录，不做情绪诊断。

### Pot Decoration
- **Style:** 小尺寸胶囊印记，挂在花盆附近，用文字或数字表达解锁来源。
- **Rule:** 装饰来自记录统计和主动公开状态，不改变植物基因，不作为付费装饰暗示。

### Garden Vibe
- **Style:** 花园筛选和安全摘要之间的轻量状态卡，用小花数量、主色心情、点赞和评论解释当前视图。
- **Rule:** 氛围摘要用于降低互动压力，不做热度排行榜，不代表真实社区热度。

### Theme Garden
- **Style:** 主题活动卡使用土壤暖色，放在花园氛围之后，展示今日主题、线索和命中的小花。
- **Rule:** 主题只做本地参与提示，不伪装成真实运营活动、推荐算法或跨用户统计。

### Profile Guide
- **Style:** 放在我的页统计之后，用一张轻量导引卡给出当前最合适的下一步和一个备用动作。
- **Rule:** 只基于本机记录、草稿、公开快照和提醒偏好生成，不代表云端推荐，不制造连续打卡压力。

### Privacy Nest
- **Style:** 放在我的页今日小路标之后，用四枚状态 chip 和一个轻动作解释记录、草稿、公开快照和云端预检的边界。
- **Rule:** 只汇总已有本地派生状态；动作只能展开备份面板、去花园或回首页，不暗示已开启云同步，不制造数据丢失焦虑。

### Monthly Letter
- **Style:** 放在记录页记忆胶囊之后，用短段落、可借开头和三枚 chip 把月度回看收束成下一步。
- **Rule:** 只基于本机月度小结、记录节奏和记忆胶囊生成；借用开头只写入今天草稿，不保存正式记录，不调用 AI，不上传记录，不制造补写压力。

### Browser Preview
- **Style:** `preview/` 的本地浏览器预览使用同一套暖纸面、叶绿行动色和土壤色提示，顶部必须明确标注“浏览器本地预览”。视觉上优先贴近“奶油浅绿手机小花园”：预览容器像一台柔和手机，底部 tab 像小程序原生导航，植物预览居中放大，今日记录、枯萎提醒和恢复反馈使用轻卡片承载。
- **Rule:** 只复用现有服务层和 `wx` 存储 mock 展示主流程，不伪装成真实微信小程序环境，不暗示云同步、真实 AI 或正式内容安全已经接入；枯萎演示必须是温柔恢复语气，不做惩罚；花园互动多排序只作浏览辅助，不做排行榜。

### Browser Home Preview
- **Style:** 浏览器预览的花盆页用两列轻面板展示本地小天气、照看计划、成长瞬间、小花回信、旧日回声和写作灵感；首访隐私说明使用暖色重点卡，写作入口仍保持清楚可见。
- **Rule:** 首访隐私说明只写入 `settings.welcomeAcknowledged`；灵感短句只写入本机草稿并刷新草稿预览，不保存正式记录；氛围、回信和回声都只读取本地派生服务，不代表云端推荐或 AI 情绪诊断。

### Browser Plant Detail
- **Style:** 浏览器预览的小花页按“当前样子、花语、下次生长、为什么这样长、成长时间线、分享预览”的顺序展示，用胶囊、短句、轻进度条和一张可检查的本地海报卡解释服务层结果。
- **Rule:** 只读取现有植物详情和分享服务输出，不重新计算植物、不新增业务规则、不把本地规则包装成 AI 情绪诊断；分享预览必须说明系统分享、canvas 海报和保存相册尚未在浏览器预览中接入。

### Browser History Preview
- **Style:** 浏览器预览的记录页按“记录土壤、月历/节奏、月度小结/记忆胶囊、月度小札/公开线索、搜索筛选、记录列表”的顺序组织，用稳定格子、胶囊筛选和轻进度条帮助用户找回小事。
- **Rule:** 月历、搜索、心情筛选、公开线索和删除确认都只复用现有本地服务；月度小札借开头只写入今天草稿，不保存正式记录；删除只影响浏览器本机记录，不暗示已收回公开花园快照。

### Browser Profile Preview
- **Style:** 浏览器预览的我的页先展示今日小路标、本周花束、成长徽章、图鉴/装饰进度和提醒预览，再进入安心小窝、草稿篮、公开快照、数据与隐私、云端预检、分享预览、设置和备份；本机设置使用标准表单、checkbox 和 time input，不发明新控件。
- **Rule:** 徽章和周回顾只作为本地回看，不做排行榜或强打卡；草稿删除只影响本机草稿，收回公开快照只移除自己的本地公开小花；温柔枯萎、小花回信、每日提醒和提醒时间只保存本机设置；提醒授权、云端预检和分享海报只做本地预检，不调用微信订阅消息、云端同步、系统分享或 canvas 海报。

### Browser Garden Preview
- **Style:** 浏览器预览的花园页展示花园氛围、主题花园、互动小纸条、心情颜色筛选、排序说明和社区守护摘要，评论短句以小按钮贴近评论框。
- **Rule:** 主题和互动短句只按本地视图生成，不代表推荐算法、真实热度或审核结论；互动多排序必须继续说明不是排行榜。

### Public Preview
- **Style:** 放在公开状态卡之前，用字段网格列出展示名、小花身份、记录日期、心情颜色和文字摘要，并配合本地检查 chip。
- **Rule:** 只解释公开快照会展示什么，不代表真实内容安全审核已经完成，不暗示全部历史记录会公开。

### Draft Preview
- **Style:** 放在写作输入框之后，用紧凑面板、色板和三枚 chip 提示可能心情颜色、字数和可保存状态。
- **Rule:** 只复用本地 `draftPreviewService` 的草稿反馈，不保存正式记录，不调用 AI，不做情绪诊断。

## 6. Do's and Don'ts

### Do:
- **Do** 保持主记录流程在首屏内清楚可见。
- **Do** 用叶脉绿表达行动和完成，用土壤色表达灵感和补写。
- **Do** 在所有本地模拟能力旁写清楚边界。
- **Do** 保证按钮触控区域不小于 44px 等效尺寸。

### Don't:
- **Don't** 使用强打卡、排行榜、连续失败惩罚和焦虑型成长系统。
- **Don't** 使用厚重深色科技风、紫蓝渐变、玻璃拟态或营销落地页式英雄区。
- **Don't** 把本地规则包装成真实 AI 情绪诊断。
- **Don't** 让可爱装饰遮挡文字、压缩输入框或降低可读性。
