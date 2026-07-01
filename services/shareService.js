const entryService = require("./entryService");
const plantIdentityService = require("./plantIdentityService");

const POSTER_READINESS_VERSION = "poster-readiness-v1";

function buildShareText() {
  const stats = entryService.getStats();
  if (!stats.totalEntries) {
    return "我在每日小花准备种下第一件小事，等它发芽。";
  }
  if (stats.streak >= 3) {
    return `我在每日小花连续照顾了 ${stats.streak} 天，小花最近的心情是「${stats.topMoodLabel}」。`;
  }
  return `我在每日小花记录了 ${stats.totalDays} 天生活小事，最近的心情是「${stats.topMoodLabel}」。`;
}

function buildShareCard() {
  const stats = entryService.getStats();
  const text = buildShareText();
  const identity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
  return {
    title: stats.totalEntries ? `我的「${identity.name}」长出来了` : "我准备种下第一朵小花",
    subtitle: text,
    tags: [
      `${stats.totalDays} 天记录`,
      `${stats.streak} 天连续`,
      `常见心情 ${stats.topMoodLabel}`,
      identity.rarityLabel
    ],
    identity,
    text
  };
}

function buildSharePosterCard() {
  const stats = entryService.getStats();
  const plant = stats.plant;
  const colors = plant.traits.colors;
  const isEmpty = !stats.totalEntries;
  const isWilted = plant.state.isWilted;
  const identity = plantIdentityService.buildPlantIdentity(plant, stats);
  return {
    title: isEmpty ? "第一朵小花还在等风来" : identity.name,
    subtitle: buildShareText(),
    identity,
    moodLabel: plant.traits.moodLabel,
    statusLabel: plant.state.label,
    footer: isEmpty ? "每日小花 · 把生活小事养成一株植物" : `每日小花 · ${identity.rarityLabel} · ${identity.code}`,
    palette: {
      primary: colors[0],
      secondary: colors[1],
      accent: colors[2],
      bloom: colors[3],
      surface: isWilted ? "#fff2df" : "#f1f8ed",
      ink: "#2b2925"
    },
    metrics: [
      { label: "记录", value: `${stats.totalDays}天` },
      { label: "连续", value: `${stats.streak}天` },
      { label: "心情", value: plant.traits.moodLabel }
    ],
    state: {
      isEmpty,
      isWilted,
      stage: plant.stage,
      text: isEmpty ? identity.discoveryText : isWilted ? "补写一件小事，它就会慢慢恢复。" : identity.personality
    },
    sharePath: "/pages/plant/plant",
    imageAlt: `每日小花分享卡片，${identity.name}，当前状态：${plant.state.label}`
  };
}

function buildPosterReadiness(runtime, config) {
  const posterCard = buildSharePosterCard();
  const options = config || {};
  const hasShareMenu = !!(runtime && typeof runtime.showShareMenu === "function");
  const hasSaveImage = !!(runtime && typeof runtime.saveImageToPhotosAlbum === "function");
  const canvasReady = !!options.canvasReady;
  const dataReady = !!(posterCard && posterCard.title && posterCard.metrics && posterCard.metrics.length);
  const ready = dataReady && hasShareMenu && hasSaveImage && canvasReady;
  let reason = "ready";
  let tone = "ready";
  let title = "分享海报链路已就绪";
  let message = "海报数据、分享菜单、保存图片和 canvas 生成链路都已满足，可以进入真机验证。";

  if (!dataReady) {
    reason = "missing_data";
    tone = "warning";
    title = "还缺分享海报数据";
    message = "需要先生成分享卡片数据，再进入图片绘制和保存流程。";
  } else if (!hasShareMenu) {
    reason = "missing_share_menu";
    tone = "local";
    title = "当前只展示本地分享预览";
    message = "未检测到 wx.showShareMenu，本地原型不会发起真实系统分享。";
  } else if (!canvasReady) {
    reason = "canvas_unconfirmed";
    tone = "warning";
    title = "还需要确认 canvas 生成方案";
    message = "正式海报需要先查询并确认 canvas 绘制、临时文件导出和失败降级流程。";
  } else if (!hasSaveImage) {
    reason = "missing_save_image";
    tone = "warning";
    title = "还缺保存到相册能力";
    message = "检测不到 wx.saveImageToPhotosAlbum，正式保存前需要补齐授权和失败提示。";
  }

  return {
    version: POSTER_READINESS_VERSION,
    ready,
    reason,
    tone,
    title,
    message,
    chips: [
      {
        key: "data",
        label: "海报数据",
        value: dataReady ? "已生成" : "缺失",
        tone: dataReady ? "ok" : "warning"
      },
      {
        key: "share",
        label: "分享菜单",
        value: hasShareMenu ? "已检测" : "未检测",
        tone: hasShareMenu ? "ok" : "warning"
      },
      {
        key: "canvas",
        label: "图片生成",
        value: canvasReady ? "已确认" : "待确认",
        tone: canvasReady ? "ok" : "warning"
      },
      {
        key: "album",
        label: "保存相册",
        value: hasSaveImage ? "已检测" : "未检测",
        tone: hasSaveImage ? "ok" : "warning"
      }
    ],
    steps: [
      {
        key: "data",
        label: "复用结构化分享卡片数据",
        done: dataReady
      },
      {
        key: "official-canvas",
        label: "查询并确认 canvas 生成接口",
        done: canvasReady
      },
      {
        key: "system-share",
        label: "在页面启用系统分享菜单",
        done: hasShareMenu
      },
      {
        key: "save-album",
        label: "确认保存相册授权和失败提示",
        done: hasSaveImage
      }
    ]
  };
}

module.exports = {
  POSTER_READINESS_VERSION,
  buildPosterReadiness,
  buildShareCard,
  buildSharePosterCard,
  buildShareText
};
