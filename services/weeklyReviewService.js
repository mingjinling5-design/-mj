const plantTools = require("../utils/plant");

function toDate(dateText) {
  return new Date(`${dateText}T00:00:00`);
}

function addDays(dateText, offset) {
  const date = toDate(dateText);
  date.setDate(date.getDate() + offset);
  return plantTools.todayString(date);
}

function getWeekRange(currentDate) {
  const today = currentDate || plantTools.todayString();
  const date = toDate(today);
  const mondayOffset = (date.getDay() + 6) % 7;
  const start = addDays(today, -mondayOffset);
  const end = addDays(start, 6);
  return { start, end };
}

function formatShortDate(dateText) {
  return dateText.slice(5).replace("-", ".");
}

function getWeekEntries(entries, range) {
  return entries
    .filter((entry) => entry.date >= range.start && entry.date <= range.end)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
}

function buildMoodPetals(entries) {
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
      percent: entries.length ? Math.round((item.count / entries.length) * 100) : 0,
      text: `${item.label} ${item.count}`
    }));
}

function buildMessage(days, topMoodLabel) {
  if (!days) return "这周还没有小事被种下。写一句今天的生活，它会变成本周花束的第一片颜色。";
  if (days >= 5) return `这周有 ${days} 天被好好接住了，${topMoodLabel} 是花束里最明显的颜色。`;
  if (days >= 3) return `这周已经收集了 ${days} 天的小事，花束正在慢慢变厚。`;
  return `这周有 ${days} 天留下了痕迹，再多写一点，小花会更有本周的样子。`;
}

function buildWeeklyReview(entries, currentDate) {
  const range = getWeekRange(currentDate);
  const weekEntries = getWeekEntries(Array.isArray(entries) ? entries : [], range);
  const dates = weekEntries
    .map((entry) => entry.date)
    .filter((date, index, arr) => arr.indexOf(date) === index);
  const petals = buildMoodPetals(weekEntries);
  const topMoodLabel = petals.length ? petals[0].label : "等待";
  const completedDays = dates.length;
  return {
    completedDays,
    completionText: `${completedDays}/7`,
    endDate: range.end,
    hasEntries: weekEntries.length > 0,
    highlights: weekEntries.slice().reverse().slice(0, 3).map((entry) => ({
      date: entry.date,
      moodLabel: entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知",
      text: entry.text
    })),
    message: buildMessage(completedDays, topMoodLabel),
    petals,
    rangeText: `${formatShortDate(range.start)} - ${formatShortDate(range.end)}`,
    startDate: range.start,
    topMoodLabel,
    totalEntries: weekEntries.length
  };
}

module.exports = {
  buildWeeklyReview,
  getWeekRange
};
