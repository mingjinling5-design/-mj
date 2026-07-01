const contentSafetyService = require("./contentSafetyService");

const COMMENT_CARE_VERSION = "comment-care-v1";

function getBloomName(bloom) {
  if (!bloom) return "小花";
  if (bloom.identity && bloom.identity.name) return bloom.identity.name;
  return bloom.owner || "小花";
}

function hasReportedComment(bloom) {
  return !!(bloom && (bloom.comments || []).some((comment) => {
    return comment.status === contentSafetyService.STATUS.REPORTED || comment.status === contentSafetyService.STATUS.REJECTED;
  }));
}

function isCarefulContext(bloom, context) {
  const opts = context || {};
  if (opts.filterMode === "reported") return true;
  if (!bloom) return false;
  return bloom.status === contentSafetyService.STATUS.REPORTED
    || bloom.status === contentSafetyService.STATUS.REJECTED
    || hasReportedComment(bloom);
}

function buildChips(bloom, preview, state) {
  const currentPreview = preview || {};
  return [
    {
      key: "target",
      label: "回应对象",
      value: getBloomName(bloom),
      tone: bloom ? "target" : "empty"
    },
    {
      key: "check",
      label: "本地预检",
      value: currentPreview.canSend ? "可发送" : state === "blocked" ? "先修改" : "等待一句话",
      tone: currentPreview.canSend ? "ok" : state === "blocked" ? "warning" : "empty"
    },
    {
      key: "pressure",
      label: "互动压力",
      value: "短句也可以",
      tone: "soft"
    }
  ];
}

function buildCommentCareGuide(bloom, preview, context) {
  const currentPreview = preview || {};
  const text = currentPreview.text || "";
  const careful = isCarefulContext(bloom, context);
  let state = "empty";
  let tone = "empty";
  let badge = "低压力";
  let title = "先看见，再回应";
  let message = "不用写得很完整，夸一片叶子、一点颜色，或者留一句轻轻的陪伴就够了。";

  if (!bloom) {
    state = "idle";
    tone = "empty";
    badge = "未选择";
    title = "先选一朵想回应的小花";
    message = "点开评论后，这里会提示本地预检状态和适合的回应边界。";
  } else if (currentPreview.state === "blocked") {
    state = "blocked";
    tone = "warning";
    badge = "先停一下";
    title = "这句先别急着送出去";
    message = "当前只做本地轻量检查，已经发现不适合公开的片段。正式版仍需要微信内容安全和云端审核。";
  } else if (careful) {
    state = currentPreview.canSend ? "careful-ready" : "careful";
    tone = "careful";
    badge = "慢一点";
    title = "这朵小花正在复查边界里";
    message = currentPreview.canSend
      ? "可以发送，但建议只留下事实、感谢或温柔提醒。这里不是正式审核结果。"
      : "先读一下状态说明，再决定要不要回应；已标记内容在正式版应进入云端复查流程。";
  } else if (text && currentPreview.canSend) {
    state = currentPreview.remaining <= 10 ? "tight" : "ready";
    tone = currentPreview.remaining <= 10 ? "warm" : "ready";
    badge = currentPreview.remaining <= 10 ? "快满了" : "可发送";
    title = currentPreview.remaining <= 10 ? "这句已经够完整了" : "可以轻轻送出";
    message = currentPreview.remaining <= 10
      ? "字数接近上限，保留最想说的那一点就很好。"
      : "短短一句就能让对方知道：这朵小花被认真看见了。";
  }

  return {
    version: COMMENT_CARE_VERSION,
    state,
    tone,
    badge,
    title,
    message,
    chips: buildChips(bloom, currentPreview, state),
    note: "评论照看提示只基于当前本地输入和花园缓存生成，不代表真实推荐、真实审核或云端社区状态。"
  };
}

module.exports = {
  COMMENT_CARE_VERSION,
  buildCommentCareGuide
};
