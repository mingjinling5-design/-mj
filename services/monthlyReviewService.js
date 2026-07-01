function getDaysInMonth(monthText) {
  const [year, month] = monthText.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

function formatMonthLabel(monthText) {
  const [year, month] = monthText.split("-");
  return `${year} 年 ${Number(month)} 月`;
}

function getMonthEntries(entries, monthText) {
  return (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry.date && entry.date.slice(0, 7) === monthText)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
}

function uniqueDates(entries) {
  const seen = {};
  entries.forEach((entry) => {
    seen[entry.date] = true;
  });
  return Object.keys(seen).sort();
}

function buildMoodBars(entries) {
  const buckets = {};
  entries.forEach((entry) => {
    const traits = entry.traits || {};
    const label = traits.moodLabel || "未知";
    if (!buckets[label]) {
      buckets[label] = {
        label,
        count: 0,
        color: traits.colors && traits.colors[2] ? traits.colors[2] : "#d7b66b"
      };
    }
    buckets[label].count += 1;
  });
  return Object.keys(buckets)
    .map((label) => buckets[label])
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map((item) => Object.assign({}, item, {
      percent: entries.length ? Math.max(8, Math.round((item.count / entries.length) * 100)) : 0,
      text: `${item.label} ${item.count}`
    }));
}

function buildMessage(monthLabel, completedDays, topMoodLabel) {
  if (!completedDays) return `${monthLabel} 还没有被种下小事。挑一天写一句，日历就会亮起第一点颜色。`;
  if (completedDays >= 20) return `${monthLabel} 很认真地长成了一片小花田，${topMoodLabel} 是最常出现的颜色。`;
  if (completedDays >= 10) return `${monthLabel} 已经收集了 ${completedDays} 天生活碎片，小花有了很清楚的本月纹理。`;
  if (completedDays >= 4) return `${monthLabel}有 ${completedDays} 天被好好记住了，再多一点点就会更像完整花束。`;
  return `${monthLabel}有 ${completedDays} 天留下痕迹，小小的开始也值得被保存。`;
}

function buildHighlights(entries) {
  return entries
    .slice()
    .reverse()
    .slice(0, 3)
    .map((entry) => ({
      date: entry.date,
      moodLabel: entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知",
      text: entry.text
    }));
}

function buildMonthlyReview(entries, monthText) {
  const month = monthText;
  const monthEntries = getMonthEntries(entries, month);
  const dates = uniqueDates(monthEntries);
  const daysInMonth = getDaysInMonth(month);
  const completedDays = dates.length;
  const moodBars = buildMoodBars(monthEntries);
  const topMoodLabel = moodBars.length ? moodBars[0].label : "等待";
  const monthLabel = formatMonthLabel(month);
  return {
    month,
    monthLabel,
    hasEntries: monthEntries.length > 0,
    totalEntries: monthEntries.length,
    completedDays,
    daysInMonth,
    completionText: `${completedDays}/${daysInMonth}`,
    completionPercent: daysInMonth ? Math.round((completedDays / daysInMonth) * 100) : 0,
    topMoodLabel,
    moodBars,
    highlights: buildHighlights(monthEntries),
    message: buildMessage(monthLabel, completedDays, topMoodLabel)
  };
}

module.exports = {
  buildMonthlyReview,
  getMonthEntries
};
