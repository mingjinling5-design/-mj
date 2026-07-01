const GARDEN_VIBE_VERSION = "garden-vibe-v1";

function getMoodLabel(bloom) {
  return bloom && bloom.plant && bloom.plant.traits && bloom.plant.traits.moodLabel
    ? bloom.plant.traits.moodLabel
    : "等待";
}

function getTopMood(blooms) {
  const counts = {};
  blooms.forEach((bloom) => {
    const label = getMoodLabel(bloom);
    counts[label] = (counts[label] || 0) + 1;
  });
  const labels = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return labels.length ? { label: labels[0], count: counts[labels[0]] } : { label: "等待", count: 0 };
}

function buildTone(total, reportedCount, commentCount) {
  if (!total) return "empty";
  if (reportedCount) return "warning";
  if (commentCount >= total) return "warm";
  return "calm";
}

function buildGardenVibe(blooms, context) {
  const source = Array.isArray(blooms) ? blooms : [];
  const opts = context || {};
  const topMood = getTopMood(source);
  const likeCount = source.reduce((sum, bloom) => sum + (Number(bloom.likes) || 0), 0);
  const commentCount = source.reduce((sum, bloom) => sum + ((bloom.comments || []).length), 0);
  const reportedCount = source.filter((bloom) => bloom.status === "reported").length;
  const tone = buildTone(source.length, reportedCount, commentCount);
  const filterLabel = opts.filterMode === "mine" ? "我的小花" : opts.filterMode === "reported" ? "已标记" : "公开花园";
  const title = source.length
    ? `${filterLabel}今天偏${topMood.label}`
    : `${filterLabel}还很安静`;
  const message = source.length
    ? "可以只点个赞，或者留一句很短的温柔评论；这里不做排行压力。"
    : "等有小花出现后，这里会显示当前花园的心情和互动温度。";
  const actionText = source.length
    ? (commentCount ? "继续轻轻逛" : "先给一朵小花点赞")
    : "去花盆写一件小事";

  return {
    version: GARDEN_VIBE_VERSION,
    tone,
    title,
    message,
    actionText,
    topMoodLabel: topMood.label,
    chips: [
      { key: "blooms", label: "小花", value: `${source.length} 朵`, tone: source.length ? "ok" : "empty" },
      { key: "mood", label: "主色", value: topMood.count ? `${topMood.label} ${topMood.count}` : "等待", tone: topMood.count ? "mood" : "empty" },
      { key: "likes", label: "点赞", value: `${likeCount} 个`, tone: likeCount ? "share" : "empty" },
      { key: "comments", label: "评论", value: `${commentCount} 条`, tone: commentCount ? "share" : "empty" }
    ],
    notes: [
      reportedCount ? "当前视图含本机标记内容，正式版仍需云端举报和审核后台。" : "当前只是本地花园氛围，不代表真实社区热度。",
      "点赞和评论都保存在本机模拟数据里。"
    ]
  };
}

module.exports = {
  GARDEN_VIBE_VERSION,
  buildGardenVibe
};
