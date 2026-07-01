const backupService = require("./backupService");
const draftService = require("./draftService");
const gardenService = require("./gardenService");
const cloudModeService = require("./cloud/cloudModeService");

const DATA_STATUS_VERSION = "data-status-v1";

function normalizeEntries(entries) {
  return Array.isArray(entries) ? entries : [];
}

function normalizeSettings(settings) {
  return settings && typeof settings === "object" ? settings : {};
}

function countMineBlooms(blooms) {
  return (Array.isArray(blooms) ? blooms : []).filter((item) => item.id === "mine").length;
}

function buildModeCopy(runtime) {
  if (runtime.ready) {
    return {
      modeLabel: "云端可用",
      modeTone: "cloud",
      modeText: "检测到云能力可用，后续可以按迁移计划接入同步流程。"
    };
  }
  if (runtime.reason === "missing_env_id") {
    return {
      modeLabel: "缺少 envId",
      modeTone: "warning",
      modeText: "云模式已开启但还没有环境 ID，当前仍按本机原型运行。"
    };
  }
  if (runtime.reason === "missing_wx_cloud_api") {
    return {
      modeLabel: "缺少 wx.cloud",
      modeTone: "warning",
      modeText: "当前运行环境没有完整 wx.cloud API，数据不会上传。"
    };
  }
  return {
    modeLabel: "本机原型",
    modeTone: "local",
    modeText: "当前记录、草稿和花园缓存都保留在本机，没有上传到云端。"
  };
}

function buildDataStatus(entries, settings, options) {
  const sourceEntries = normalizeEntries(entries);
  const sourceSettings = normalizeSettings(settings);
  const opts = options || {};
  const draftCount = opts.draftCount === undefined ? draftService.getDraftCount() : Number(opts.draftCount) || 0;
  const blooms = opts.blooms === undefined ? gardenService.getStoredBlooms() : opts.blooms;
  const publicCount = countMineBlooms(blooms);
  const runtime = opts.runtime || cloudModeService.getRuntimeStatus();
  const modeCopy = buildModeCopy(runtime);
  const privacyDefault = sourceSettings.privacyDefault === "public" ? "public" : "private";
  const privacyText = privacyDefault === "public"
    ? "默认公开已开启，点击公开展示时会直接发布到本地花园。"
    : "默认私密已开启，公开展示前会再次确认。";
  const plantReplyText = sourceSettings.plantReplyEnabled === false
    ? "小花回信已关闭，首页不会展示本地陪伴反馈；未来 AI 回应也应尊重这个开关。"
    : "小花回信已开启，当前只使用本地规则生成陪伴反馈，不调用 AI 接口。";
  const displayName = sourceSettings.displayName || "我";

  return {
    version: DATA_STATUS_VERSION,
    backupVersion: backupService.BACKUP_VERSION,
    modeLabel: modeCopy.modeLabel,
    modeText: modeCopy.modeText,
    modeTone: modeCopy.modeTone,
    privacyDefault,
    privacyText,
    summaryText: `${sourceEntries.length} 条记录 · ${draftCount} 份草稿 · ${publicCount} 朵公开小花`,
    chips: [
      { key: "entries", label: "本机记录", value: `${sourceEntries.length} 条`, tone: sourceEntries.length ? "ok" : "empty" },
      { key: "drafts", label: "本机草稿", value: `${draftCount} 份`, tone: draftCount ? "warning" : "ok" },
      { key: "public", label: "公开小花", value: `${publicCount} 朵`, tone: publicCount ? "share" : "empty" },
      { key: "cloud", label: "云端状态", value: modeCopy.modeLabel, tone: modeCopy.modeTone }
    ],
    notes: [
      privacyText,
      `花园展示名：${displayName}。当前只保存在本机设置里，不是微信登录昵称。`,
      plantReplyText,
      draftCount ? `还有 ${draftCount} 份未保存草稿，只存在本机。` : "当前没有未保存草稿。",
      publicCount ? "你已经有公开小花，清空本机数据会移除本地花园里的自己小花。" : "还没有公开自己的小花。",
      `备份格式：${backupService.BACKUP_VERSION}`
    ]
  };
}

module.exports = {
  DATA_STATUS_VERSION,
  buildDataStatus
};
