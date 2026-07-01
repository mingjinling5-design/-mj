const MONTHLY_LETTER_VERSION = "monthly-letter-v1";

function pickAction(completedDays, currentMonth, month) {
  if (!completedDays) {
    return {
      label: currentMonth === month ? "写本月第一件小事" : "回到本月再写",
      action: currentMonth === month ? "goHome" : "currentMonth"
    };
  }
  if (completedDays < 4) {
    return {
      label: "再写一句小事",
      action: "goHome"
    };
  }
  return {
    label: "继续看这个月",
    action: "viewMonth"
  };
}

function buildOpening(completedDays, topMoodLabel, keywordTags) {
  if (!completedDays) return "这个月还没被写下，但空白也可以慢慢开始。";
  if (completedDays >= 10) return `这个月有 ${completedDays} 天被小花接住，${topMoodLabel} 是最常出现的颜色。`;
  if (keywordTags && keywordTags.length) return `这个月常常出现「${keywordTags[0]}」，像一枚贴在花盆边的小标签。`;
  return `这个月有 ${completedDays} 天亮过，小小几句也留下了形状。`;
}

function buildStarter(completedDays, topMoodLabel, keywordTags) {
  if (!completedDays) return "这个月，我想先记住";
  if (keywordTags && keywordTags.length) return `关于${keywordTags[0]}，我还想记下`;
  if (topMoodLabel && topMoodLabel !== "等待") return `这点${topMoodLabel}让我想到`;
  return "翻到这个月，我想补上一句";
}

function buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, context) {
  const review = monthlyReview || {};
  const rhythm = monthlyRhythm || {};
  const capsule = memoryCapsule || {};
  const opts = context || {};
  const completedDays = Number(review.completedDays || capsule.completedDays) || 0;
  const topMoodLabel = review.topMoodLabel || capsule.topMoodLabel || "等待";
  const keywordTags = capsule.keywordTags || [];
  const month = review.month || capsule.month || rhythm.month || "";
  const currentMonth = opts.currentMonth || month;
  const quietDays = Number(rhythm.quietDays) || 0;
  const action = pickAction(completedDays, currentMonth, month);
  const state = completedDays ? "ready" : "empty";
  const tone = completedDays >= 10 ? "full" : completedDays ? "warm" : "empty";
  const title = completedDays ? "给这个月的一封小札" : "给空白月份留一个入口";
  const message = completedDays
    ? `${buildOpening(completedDays, topMoodLabel, keywordTags)}还有 ${quietDays} 天保持安静，它们不用被追赶。`
    : "这一页暂时空着。可以从一句很小的话开始，不需要补成完整作业。";

  return {
    version: MONTHLY_LETTER_VERSION,
    state,
    tone,
    title,
    message,
    starterText: buildStarter(completedDays, topMoodLabel, keywordTags),
    starterActionLabel: "借到今天写",
    actionLabel: action.label,
    action: action.action,
    chips: [
      { key: "days", label: "亮起", value: `${completedDays} 天`, tone: completedDays ? "ok" : "empty" },
      { key: "mood", label: "主色", value: topMoodLabel, tone: topMoodLabel === "等待" ? "empty" : "mood" },
      { key: "quiet", label: "安静", value: `${quietDays} 天`, tone: "soft" }
    ],
    note: "月度小札只基于本机记录节奏、心情标签和记忆胶囊生成，不调用 AI，也不会上传记录。"
  };
}

module.exports = {
  MONTHLY_LETTER_VERSION,
  buildMonthlyLetter
};
