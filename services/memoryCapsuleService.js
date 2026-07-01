const CAPSULE_VERSION = "memory-capsule-v1";

const KEYWORD_RULES = [
  { label: "咖啡", words: ["咖啡", "拿铁", "奶茶", "茶"] },
  { label: "小猫", words: ["猫", "小猫", "猫咪"] },
  { label: "朋友", words: ["朋友", "同学", "同事", "家人"] },
  { label: "天气", words: ["雨", "下雨", "阳光", "太阳", "风", "雪"] },
  { label: "散步", words: ["散步", "走路", "路边", "公园"] },
  { label: "好吃", words: ["吃", "饭", "面包", "蛋糕", "甜", "好吃"] },
  { label: "完成", words: ["完成", "顺利", "搞定", "做完"] },
  { label: "花草", words: ["花", "树", "叶子", "绿色"] }
];

function formatMonthLabel(monthText) {
  if (!monthText) return "这个月";
  const [year, month] = monthText.split("-");
  return `${year} 年 ${Number(month)} 月`;
}

function getMonthEntries(entries, monthText) {
  return (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry.date && entry.date.slice(0, 7) === monthText)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
}

function truncateText(text, maxLength) {
  const value = (text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function getUniqueDates(entries) {
  const seen = {};
  entries.forEach((entry) => {
    seen[entry.date] = true;
  });
  return Object.keys(seen).sort();
}

function buildMoodCounts(entries) {
  const counts = {};
  entries.forEach((entry) => {
    const label = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知";
    counts[label] = (counts[label] || 0) + 1;
  });
  return counts;
}

function getTopMoodLabel(entries) {
  const counts = buildMoodCounts(entries);
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b))[0] || "等待";
}

function buildKeywordTags(entries) {
  const text = entries.map((entry) => entry.text || "").join(" ");
  const tags = KEYWORD_RULES.map((rule) => {
    const count = rule.words.reduce((sum, word) => sum + (text.indexOf(word) >= 0 ? 1 : 0), 0);
    return { label: rule.label, count };
  }).filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 4);

  if (tags.length) return tags.map((item) => item.label);
  return entries.length ? ["生活碎片", "一点点绿色"] : [];
}

function pickFeaturedEntry(entries) {
  if (!entries.length) return null;
  return entries.slice().sort((a, b) => {
    const moodA = a.traits && a.traits.moodLabel ? a.traits.moodLabel.length : 0;
    const moodB = b.traits && b.traits.moodLabel ? b.traits.moodLabel.length : 0;
    const scoreA = (a.text || "").length + moodA * 2;
    const scoreB = (b.text || "").length + moodB * 2;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return b.date.localeCompare(a.date);
  })[0];
}

function buildMessage(monthLabel, completedDays, topMoodLabel, keywordTags) {
  if (!completedDays) return `${monthLabel} 的记忆胶囊还空着。写下一件小事，它就会开始收集这个月的气味和颜色。`;
  if (completedDays >= 10) return `${monthLabel} 已经装进 ${completedDays} 天小事，${topMoodLabel} 是这只胶囊最明显的颜色。`;
  if (completedDays >= 4) return `${monthLabel} 有 ${completedDays} 天被留住了，${keywordTags[0] || topMoodLabel} 像这个月的小标签。`;
  return `${monthLabel} 有 ${completedDays} 天发过光，少少几句也能变成一颗小胶囊。`;
}

function buildMemoryCapsule(entries, monthText) {
  const month = monthText;
  const monthEntries = getMonthEntries(entries, month);
  const dates = getUniqueDates(monthEntries);
  const completedDays = dates.length;
  const monthLabel = formatMonthLabel(month);
  const keywordTags = buildKeywordTags(monthEntries);
  const topMoodLabel = getTopMoodLabel(monthEntries);
  const featuredEntry = pickFeaturedEntry(monthEntries);
  const hasEntries = monthEntries.length > 0;

  return {
    version: CAPSULE_VERSION,
    month,
    monthLabel,
    hasEntries,
    title: hasEntries ? "本月记忆胶囊" : "记忆胶囊等第一件小事",
    message: buildMessage(monthLabel, completedDays, topMoodLabel, keywordTags),
    tone: hasEntries ? "active" : "empty",
    completedDays,
    totalEntries: monthEntries.length,
    topMoodLabel,
    keywordTags,
    featuredEntry: featuredEntry ? {
      date: featuredEntry.date,
      moodLabel: featuredEntry.traits && featuredEntry.traits.moodLabel ? featuredEntry.traits.moodLabel : "未知",
      text: truncateText(featuredEntry.text, 48)
    } : null,
    chips: [
      { key: "days", label: "亮起", value: `${completedDays} 天` },
      { key: "mood", label: "主色", value: topMoodLabel },
      { key: "tags", label: "摘到", value: keywordTags.length ? keywordTags.join(" · ") : "等待" },
      { key: "source", label: "来源", value: "本地规则" }
    ],
    note: "只根据本机记录文本和心情标签生成，不调用 AI，也不会上传。"
  };
}

module.exports = {
  CAPSULE_VERSION,
  buildMemoryCapsule
};
