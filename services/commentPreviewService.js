const contentGuard = require("../utils/contentGuard");

const COMMENT_PREVIEW_VERSION = "comment-preview-v1";

function buildCommentPreview(text) {
  const normalized = contentGuard.normalizeText(text);
  const remaining = Math.max(0, contentGuard.COMMENT_MAX_LENGTH - normalized.length);

  if (!normalized) {
    return {
      version: COMMENT_PREVIEW_VERSION,
      state: "empty",
      canSend: false,
      tone: "empty",
      title: "写一句轻轻的回应",
      message: "可以夸夸颜色、叶子，或者留下一句今天也被治愈了。",
      remaining,
      lengthText: `0/${contentGuard.COMMENT_MAX_LENGTH}`,
      text: ""
    };
  }

  const validation = contentGuard.validateCommentText(normalized);
  if (!validation.ok) {
    return {
      version: COMMENT_PREVIEW_VERSION,
      state: "blocked",
      canSend: false,
      tone: "warning",
      title: "这句先别急着发",
      message: validation.message,
      remaining,
      lengthText: `${normalized.length}/${contentGuard.COMMENT_MAX_LENGTH}`,
      text: normalized
    };
  }

  return {
    version: COMMENT_PREVIEW_VERSION,
    state: "ready",
    canSend: true,
    tone: remaining <= 10 ? "tight" : "ready",
    title: remaining <= 10 ? "快写满啦" : "可以温柔发出",
    message: remaining <= 10 ? "字数快到上限了，现在这句已经可以发送。" : "这句会先经过本地轻量检查，正式版仍需接入微信内容安全。",
    remaining,
    lengthText: `${normalized.length}/${contentGuard.COMMENT_MAX_LENGTH}`,
    text: normalized
  };
}

module.exports = {
  COMMENT_PREVIEW_VERSION,
  buildCommentPreview
};
