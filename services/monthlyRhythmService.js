const plantTools = require("../utils/plant");

const RHYTHM_VERSION = "monthly-rhythm-v1";

function normalizeEntries(entries) {
  return Array.isArray(entries) ? entries : [];
}

function getDaysInMonth(monthText) {
  const month = monthText || plantTools.todayString().slice(0, 7);
  const date = new Date(`${month}-01T00:00:00`);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function buildDate(month, day) {
  return `${month}-${String(day).padStart(2, "0")}`;
}

function getMonthDates(entries, month) {
  const seen = {};
  normalizeEntries(entries).forEach((entry) => {
    if (entry && entry.date && entry.date.slice(0, 7) === month) {
      seen[entry.date] = true;
    }
  });
  return Object.keys(seen).sort();
}

function buildRuns(activeDays) {
  const runs = [];
  let current = null;
  activeDays.forEach((day) => {
    if (!current || day !== current.end + 1) {
      current = { start: day, end: day, length: 1 };
      runs.push(current);
      return;
    }
    current.end = day;
    current.length += 1;
  });
  return runs;
}

function formatRun(run) {
  if (!run) return "还没有连续片段";
  if (run.start === run.end) return `${run.start} 日`;
  return `${run.start}-${run.end} 日`;
}

function buildMessage(activeCount, daysInMonth, longestRun) {
  if (!activeCount) return "这个月还没留下脚印。写下一件小事，土壤就会亮起第一点颜色。";
  if (longestRun >= 5) return `这个月最长连续 ${longestRun} 天，已经是一小片很稳的绿意。`;
  if (longestRun >= 3) return `已经有连续 ${longestRun} 天的小节奏，小花正在记住你的生活频率。`;
  const remaining = Math.max(1, 3 - longestRun);
  return `本月已经点亮 ${activeCount}/${daysInMonth} 天，再连着记录 ${remaining} 天就能形成三日新芽。`;
}

function buildMonthlyRhythm(entries, monthText, currentDate) {
  const today = currentDate || plantTools.todayString();
  const month = monthText || today.slice(0, 7);
  const daysInMonth = getDaysInMonth(month);
  const activeDates = getMonthDates(entries, month);
  const activeDays = activeDates.map((date) => Number(date.slice(8, 10)));
  const runs = buildRuns(activeDays);
  const longestRun = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const featuredRun = runs.slice().sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return b.end - a.end;
  })[0] || null;
  const activeMap = {};
  activeDates.forEach((date) => {
    activeMap[date] = true;
  });
  const days = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = buildDate(month, day);
    days.push({
      key: date,
      date,
      day,
      hasEntry: !!activeMap[date],
      isToday: date === today
    });
  }
  const activeCount = activeDates.length;
  const quietDays = daysInMonth - activeCount;
  return {
    version: RHYTHM_VERSION,
    month,
    activeCount,
    quietDays,
    daysInMonth,
    completionText: `${activeCount}/${daysInMonth}`,
    completionPercent: daysInMonth ? Math.round((activeCount / daysInMonth) * 100) : 0,
    longestRun,
    longestRunText: longestRun ? `${longestRun} 天` : "等待",
    featuredRunText: formatRun(featuredRun),
    message: buildMessage(activeCount, daysInMonth, longestRun),
    days,
    runs: runs.map((run) => ({
      start: run.start,
      end: run.end,
      length: run.length,
      text: `${formatRun(run)} · ${run.length} 天`
    }))
  };
}

module.exports = {
  RHYTHM_VERSION,
  buildMonthlyRhythm
};
