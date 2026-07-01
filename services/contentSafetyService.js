const contentGuard = require("../utils/contentGuard");

const REVIEW_SOURCE = "local-mvp";
const STATUS = {
  VISIBLE: "visible",
  PENDING: "pending",
  REJECTED: "rejected",
  REPORTED: "reported"
};

function buildResult(validation, type) {
  if (!validation.ok) {
    return {
      ok: false,
      type,
      status: STATUS.REJECTED,
      source: REVIEW_SOURCE,
      text: "",
      label: "未通过",
      message: validation.message,
      needsOfficialCheck: true
    };
  }
  return {
    ok: true,
    type,
    status: STATUS.VISIBLE,
    source: REVIEW_SOURCE,
    text: validation.text,
    label: "已通过本地检查",
    message: "当前为本地轻量检查，正式公开前仍需接入微信内容安全。",
    needsOfficialCheck: true
  };
}

function reviewPublicNote(text) {
  return buildResult(contentGuard.validateEntryText(text), "public_note");
}

function reviewComment(text) {
  return buildResult(contentGuard.validateCommentText(text), "comment");
}

function markReported(item) {
  return Object.assign({}, item, {
    reported: true,
    reportCount: (item.reportCount || 0) + 1,
    status: STATUS.REPORTED,
    moderation: {
      status: STATUS.REPORTED,
      source: REVIEW_SOURCE,
      label: "已标记",
      message: "当前为本地标记，正式版会进入云端举报与审核流程。",
      needsOfficialCheck: true
    }
  });
}

function normalizeModeration(item) {
  if (item && item.moderation && item.status) return item;
  const status = item && item.reported ? STATUS.REPORTED : STATUS.VISIBLE;
  return Object.assign({}, item, {
    status,
    moderation: {
      status,
      source: REVIEW_SOURCE,
      label: status === STATUS.REPORTED ? "已标记" : "本地可见",
      message: "历史本地数据已补齐审核状态。",
      needsOfficialCheck: true
    }
  });
}

function normalizeComment(comment) {
  const source = comment || {};
  const status = source.status || STATUS.VISIBLE;
  return Object.assign({}, source, {
    isMine: source.isMine === true,
    status,
    moderation: source.moderation || {
      status,
      source: REVIEW_SOURCE,
      label: "本地可见",
      message: "历史评论已补齐审核状态。",
      needsOfficialCheck: true
    }
  });
}

module.exports = {
  REVIEW_SOURCE,
  STATUS,
  markReported,
  normalizeComment,
  normalizeModeration,
  reviewComment,
  reviewPublicNote
};
