const GARDEN_INTERACTION_VERSION = "garden-interaction-v1";

const MOOD_PROMPTS = {
  轻快: ["这朵像晒过太阳", "叶子有一点轻快", "今天也被带亮了"],
  温柔: ["这朵好温柔", "像被轻轻抱了一下", "谢谢你留下这点柔软"],
  平静: ["这朵很安静", "叶子像慢慢呼吸", "路过也觉得安心"],
  疲惫: ["辛苦的一天也长叶了", "慢慢来也很好", "这朵被好好接住了"],
  低落: ["愿它慢慢舒展开", "今天先轻轻陪着", "这点颜色很珍贵"],
  明亮: ["这朵很有光", "花瓣像小小庆祝", "被这点亮光照到了"],
  等待: ["这朵好温柔", "叶子颜色真好看", "今天也被治愈了"]
};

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
  const labels = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  return labels.length ? { label: labels[0], count: counts[labels[0]] } : { label: "等待", count: 0 };
}

function getCommentCount(blooms) {
  return blooms.reduce((sum, bloom) => sum + ((bloom.comments || []).length), 0);
}

function getPromptSet(moodLabel, context) {
  const opts = context || {};
  if (opts.filterMode === "reported") {
    return ["希望这里被好好照看", "谢谢你提醒", "先轻轻放在这里"];
  }
  if (opts.filterMode === "mine") {
    return ["谢谢你来看我的小花", "今天也在慢慢长", "它收到啦"];
  }
  return MOOD_PROMPTS[moodLabel] || MOOD_PROMPTS["等待"];
}

function buildGardenInteractionGuide(blooms, context) {
  const source = Array.isArray(blooms) ? blooms : [];
  const opts = context || {};
  const topMood = getTopMood(source);
  const commentCount = getCommentCount(source);
  const promptSet = getPromptSet(topMood.label, opts);
  const isReportedView = opts.filterMode === "reported";
  const tone = !source.length ? "empty" : isReportedView ? "careful" : commentCount ? "warm" : "ready";
  const title = !source.length
    ? "等第一句温柔的话"
    : isReportedView
      ? "先轻轻复查，再决定回应"
      : "不知道说什么时，可以借一张小纸条";
  const message = !source.length
    ? "花园有小花之后，这里会给出几句低压力评论短句。"
    : isReportedView
      ? "当前视图含本机标记内容，评论前先看状态说明；正式版仍需要云端审核流程。"
      : `当前花园偏${topMood.label}，可以只点个赞，也可以用一句短短的话回应。`;

  return {
    version: GARDEN_INTERACTION_VERSION,
    tone,
    title,
    message,
    prompts: promptSet,
    chips: [
      { key: "mood", label: "主色", value: topMood.count ? topMood.label : "等待", tone: topMood.count ? "mood" : "empty" },
      { key: "comments", label: "评论", value: `${commentCount} 条`, tone: commentCount ? "share" : "empty" },
      { key: "pressure", label: "氛围", value: "不排行", tone: "soft" }
    ],
    note: "这些短句只按当前本地花园视图生成，不代表真实推荐或社交热度。"
  };
}

module.exports = {
  GARDEN_INTERACTION_VERSION,
  buildGardenInteractionGuide
};
