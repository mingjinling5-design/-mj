const storage = require("./storage");
const plantTools = require("../utils/plant");

function sortEntries(entries) {
  return entries.slice().sort((a, b) => a.date.localeCompare(b.date));
}

function getUniqueDates(entries) {
  return entries
    .map((entry) => entry.date)
    .filter((date, index, arr) => arr.indexOf(date) === index)
    .sort();
}

function getStreakFromDates(dates, today) {
  let streak = 0;
  let cursor = today;
  while (dates.indexOf(cursor) >= 0) {
    streak += 1;
    const d = new Date(`${cursor}T00:00:00`);
    d.setDate(d.getDate() - 1);
    cursor = plantTools.todayString(d);
  }
  return streak;
}

function getEntries() {
  return sortEntries(storage.read("entries", []));
}

function saveEntry(text, date) {
  const entryDate = date || plantTools.todayString();
  const nextEntry = plantTools.formatEntry(text, entryDate);
  const entries = getEntries().filter((entry) => entry.date !== entryDate);
  entries.push(nextEntry);
  return storage.write("entries", sortEntries(entries));
}

function deleteEntry(id) {
  const entries = getEntries().filter((entry) => entry.id !== id);
  return storage.write("entries", entries);
}

function clearEntries() {
  return storage.write("entries", []);
}

function setPendingEditDate(date) {
  return storage.write("pendingEditDate", date);
}

function consumePendingEditDate() {
  const date = storage.read("pendingEditDate", "");
  storage.write("pendingEditDate", "");
  return date;
}

function getEntryByDate(date) {
  return getEntries().find((entry) => entry.date === date);
}

function getEntriesByMonth(monthText) {
  const month = monthText || plantTools.todayString().slice(0, 7);
  return getEntries().filter((entry) => entry.date.slice(0, 7) === month);
}

function normalizeSearchText(text) {
  return (text || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function searchEntries(entries, options) {
  const source = Array.isArray(entries) ? entries : getEntries();
  const opts = options || {};
  const month = opts.month || plantTools.todayString().slice(0, 7);
  const viewMode = opts.viewMode === "all" ? "all" : "month";
  const query = normalizeSearchText(opts.query);
  const moodLabel = opts.moodLabel && opts.moodLabel !== "all" ? opts.moodLabel : "";
  let results = sortEntries(source).slice().reverse();

  if (viewMode === "month") {
    results = results.filter((entry) => entry.date.slice(0, 7) === month);
  }
  if (moodLabel) {
    results = results.filter((entry) => entry.traits && entry.traits.moodLabel === moodLabel);
  }
  if (query) {
    results = results.filter((entry) => {
      const mood = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "";
      const haystack = normalizeSearchText(`${entry.date} ${entry.text} ${mood}`);
      return haystack.indexOf(query) >= 0;
    });
  }

  return {
    entries: results,
    query,
    moodLabel,
    month,
    viewMode,
    total: results.length,
    hasActiveFilters: !!query || !!moodLabel
  };
}

function getMoodFilters(entries) {
  const source = Array.isArray(entries) ? entries : getEntries();
  const counts = {};
  source.forEach((entry) => {
    const label = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "";
    if (label) counts[label] = (counts[label] || 0) + 1;
  });
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((label) => ({
    label,
    count: counts[label]
  }));
}

function getCalendarMonth(monthText) {
  const entries = getEntries();
  const entryMap = {};
  entries.forEach((entry) => {
    entryMap[entry.date] = entry;
  });

  const today = plantTools.todayString();
  const currentMonth = monthText || today.slice(0, 7);
  const firstDay = new Date(`${currentMonth}-01T00:00:00`);
  const year = firstDay.getFullYear();
  const month = firstDay.getMonth();
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < startWeekday; i += 1) {
    cells.push({
      key: `blank-${i}`,
      day: "",
      date: "",
      hasEntry: false,
      isToday: false,
      moodLabel: ""
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${currentMonth}-${String(day).padStart(2, "0")}`;
    const entry = entryMap[date];
    cells.push({
      key: date,
      day,
      date,
      hasEntry: !!entry,
      isToday: date === today,
      moodLabel: entry && entry.traits ? entry.traits.moodLabel : ""
    });
  }

  return {
    month: currentMonth,
    cells,
    entryDays: cells.filter((cell) => cell.hasEntry).length
  };
}

function shiftMonth(monthText, offset) {
  const base = monthText || plantTools.todayString().slice(0, 7);
  const date = new Date(`${base}-01T00:00:00`);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getStats(currentDate) {
  const entries = getEntries();
  const dates = getUniqueDates(entries);
  const today = currentDate || plantTools.todayString();
  const moodCounts = {};
  entries.forEach((entry) => {
    const label = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知";
    moodCounts[label] = (moodCounts[label] || 0) + 1;
  });
  const topMoodLabel = Object.keys(moodCounts).sort((a, b) => moodCounts[b] - moodCounts[a])[0] || "等待";
  const streak = getStreakFromDates(dates, today);
  const lastDate = dates.length ? dates[dates.length - 1] : "";
  return {
    totalEntries: entries.length,
    totalDays: dates.length,
    streak,
    lastDate,
    moodCounts,
    topMoodLabel,
    plant: plantTools.buildPlant(entries, today)
  };
}

function buildCareSummary(entries, currentDate) {
  const today = currentDate || plantTools.todayString();
  const ordered = sortEntries(entries);
  const dates = getUniqueDates(ordered);
  const plant = plantTools.buildPlant(ordered, today);
  const hasTodayEntry = dates.indexOf(today) >= 0;
  const streak = getStreakFromDates(dates, today);
  const lastDate = dates.length ? dates[dates.length - 1] : "";
  const gapDays = plant.state.gapDays;
  const daysUntilWilt = plant.state.isWilted ? 0 : Math.max(0, 3 - gapDays);
  const waterLevel = plant.state.isEmpty
    ? 0
    : Math.max(0, Math.min(100, Math.round((daysUntilWilt / 3) * 100)));
  let tone = "needsWater";
  let title = "今天还没浇水";
  let message = "写下一件小事，小花就会继续长。";
  let actionLabel = "写今天的小事";

  if (plant.state.isEmpty) {
    tone = "empty";
    title = "先种下第一颗种子";
    message = "第一条记录会决定小花最初的叶形、颜色和气质。";
    actionLabel = "开始记录";
  } else if (plant.state.isWilted) {
    tone = "wilted";
    title = "小花在等你回来";
    message = `已经 ${gapDays} 天没有记录，补写一件小事就会慢慢恢复。`;
    actionLabel = "补写复活";
  } else if (hasTodayEntry) {
    tone = "hydrated";
    title = "今天已浇水";
    message = streak >= 3 ? `连续 ${streak} 天照看中，小花状态很好。` : "明天再来，它会长出新的细节。";
    actionLabel = "更新今天";
  } else if (gapDays === 2) {
    tone = "warning";
    title = "再不来就要蔫啦";
    message = "已经两天没记录，今天写一点就能把它稳稳接住。";
    actionLabel = "马上浇水";
  }

  return {
    actionLabel,
    daysUntilWilt,
    gapDays,
    hasTodayEntry,
    lastDate,
    message,
    needsRecordToday: !hasTodayEntry,
    streak,
    title,
    tone,
    waterHint: plant.state.isWilted ? "补写可恢复" : `距枯萎 ${daysUntilWilt} 天`,
    waterLevel,
    steps: [
      {
        key: "seed",
        label: ordered.length ? "已经种下第一颗种子" : "写下第一件小事",
        done: ordered.length > 0
      },
      {
        key: "today",
        label: hasTodayEntry ? "今天已经浇过水" : "完成今天的浇水",
        done: hasTodayEntry
      },
      {
        key: "streak",
        label: `连续照看 ${Math.min(streak, 3)}/3 天`,
        done: streak >= 3
      }
    ]
  };
}

function getCareSummary(currentDate) {
  return buildCareSummary(getEntries(), currentDate);
}

module.exports = {
  buildCareSummary,
  clearEntries,
  consumePendingEditDate,
  deleteEntry,
  getCalendarMonth,
  getCareSummary,
  getEntries,
  getEntriesByMonth,
  getEntryByDate,
  getMoodFilters,
  getStats,
  saveEntry,
  searchEntries,
  shiftMonth,
  setPendingEditDate
};
