const contentSafetyService = require("./contentSafetyService");

const SAFETY_VERSION = "community-safety-v1";
const QUEUE_VERSION = "moderation-queue-v1";
const MAX_QUEUE_ITEMS = 3;

function normalizeBlooms(blooms) {
  return Array.isArray(blooms) ? blooms : [];
}

function getStatus(item) {
  return item && item.status ? item.status : contentSafetyService.STATUS.VISIBLE;
}

function buildCommunitySafetySummary(blooms) {
  const source = normalizeBlooms(blooms);
  const counts = source.reduce((acc, bloom) => {
    const status = getStatus(bloom);
    const comments = Array.isArray(bloom.comments) ? bloom.comments : [];
    acc.total += 1;
    acc.commentCount += comments.length;
    if (status === contentSafetyService.STATUS.REPORTED) acc.reported += 1;
    if (status === contentSafetyService.STATUS.REJECTED) acc.rejected += 1;
    if (status === contentSafetyService.STATUS.VISIBLE) acc.visible += 1;
    if (bloom.moderation && bloom.moderation.needsOfficialCheck) acc.needsOfficialCheck += 1;
    comments.forEach((comment) => {
      const commentStatus = getStatus(comment);
      if (commentStatus === contentSafetyService.STATUS.REPORTED) acc.reportedComments += 1;
      if (commentStatus === contentSafetyService.STATUS.REJECTED) acc.rejectedComments += 1;
      if (comment.moderation && comment.moderation.needsOfficialCheck) acc.needsOfficialCheck += 1;
    });
    return acc;
  }, {
    total: 0,
    visible: 0,
    reported: 0,
    rejected: 0,
    commentCount: 0,
    reportedComments: 0,
    rejectedComments: 0,
    needsOfficialCheck: 0
  });
  const hasRisk = counts.reported > 0 || counts.rejected > 0 || counts.reportedComments > 0 || counts.rejectedComments > 0;
  const title = hasRisk ? "花园里有待复查内容" : "花园暂时很安静";
  const message = hasRisk
    ? "当前只做本机标记，正式公开社区必须接入微信内容安全、举报队列和审核后台。"
    : "当前内容通过本地轻量检查；正式上线前仍需要微信内容安全复核。";
  return {
    version: SAFETY_VERSION,
    source: contentSafetyService.REVIEW_SOURCE,
    title,
    message,
    tone: hasRisk ? "warning" : "calm",
    officialReady: false,
    counts,
    chips: [
      { key: "visible", label: "可见小花", value: `${counts.visible} 朵`, tone: counts.visible ? "ok" : "empty" },
      { key: "reported", label: "已标记", value: `${counts.reported} 朵`, tone: counts.reported ? "warning" : "ok" },
      { key: "comments", label: "评论", value: `${counts.commentCount} 条`, tone: counts.commentCount ? "share" : "empty" },
      { key: "official", label: "官方审核", value: "未接入", tone: "warning" }
    ],
    notes: [
      `本地检查来源：${contentSafetyService.REVIEW_SOURCE}`,
      "本地检查只能用于原型体验，不能替代微信内容安全。",
      hasRisk ? "已标记内容会留在“已标记”筛选中，方便内测复查。" : "当前没有本机标记内容。"
    ]
  };
}

function truncateText(text, maxLength) {
  const value = (text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function isQueueStatus(status) {
  return status === contentSafetyService.STATUS.REPORTED || status === contentSafetyService.STATUS.REJECTED;
}

function buildModerationQueuePreview(blooms) {
  const source = normalizeBlooms(blooms);
  const items = [];
  source.forEach((bloom) => {
    const bloomStatus = getStatus(bloom);
    if (isQueueStatus(bloomStatus)) {
      items.push({
        key: `bloom-${bloom.id}`,
        type: "bloom",
        typeLabel: "小花",
        owner: bloom.owner || "匿名花盆",
        status: bloomStatus,
        label: bloom.moderation && bloom.moderation.label ? bloom.moderation.label : "本地标记",
        text: truncateText(bloom.note || "", 32),
        updatedAt: Number(bloom.updatedAt) || 0
      });
    }
    (bloom.comments || []).forEach((comment) => {
      const commentStatus = getStatus(comment);
      if (!isQueueStatus(commentStatus)) return;
      items.push({
        key: `comment-${bloom.id}-${comment.id}`,
        type: "comment",
        typeLabel: "评论",
        owner: bloom.owner || "匿名花盆",
        status: commentStatus,
        label: comment.moderation && comment.moderation.label ? comment.moderation.label : "本地标记",
        text: truncateText(comment.text || "", 32),
        updatedAt: Number(comment.createdAt || bloom.updatedAt) || 0
      });
    });
  });

  items.sort((a, b) => b.updatedAt - a.updatedAt);
  const hasItems = items.length > 0;
  return {
    version: QUEUE_VERSION,
    hasItems,
    total: items.length,
    visibleItems: items.slice(0, MAX_QUEUE_ITEMS),
    title: hasItems ? "本地复查队列" : "没有待复查内容",
    message: hasItems
      ? "这些内容只是在本机被标记，正式版需要进入云端举报队列和审核后台。"
      : "当前花园没有 reported/rejected 内容，仍需在正式版接入官方内容安全。",
    actionHint: hasItems && items.length > MAX_QUEUE_ITEMS ? `还有 ${items.length - MAX_QUEUE_ITEMS} 条未展示` : ""
  };
}

module.exports = {
  QUEUE_VERSION,
  SAFETY_VERSION,
  buildCommunitySafetySummary,
  buildModerationQueuePreview
};
