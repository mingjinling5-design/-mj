const ECHO_VERSION = "memory-echo-v1";

function sortEntries(entries) {
  return (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry && entry.date && entry.text)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
}

function truncateText(text, maxLength) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function getMoodLabel(entry) {
  return entry && entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知";
}

function getDaysBetween(fromDate, toDate) {
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  return Math.round((from.getTime() - to.getTime()) / 86400000);
}

function pickEchoEntry(entries, entryDate) {
  const candidates = sortEntries(entries).filter((entry) => entry.date !== entryDate);
  if (!candidates.length) return null;

  const month = entryDate ? entryDate.slice(5, 7) : "";
  const sameMonth = candidates.filter((entry) => month && entry.date.slice(5, 7) === month);
  const pool = sameMonth.length ? sameMonth : candidates;
  const beforeDate = pool.filter((entry) => entryDate && entry.date < entryDate);
  return (beforeDate.length ? beforeDate : pool).slice().sort((a, b) => b.date.localeCompare(a.date))[0];
}

function buildSubjectText(entryDate, echoDate) {
  const days = getDaysBetween(entryDate, echoDate);
  if (days === 1) return "昨天的你";
  if (days > 1) return `${days} 天前的你`;
  return `${echoDate} 的你`;
}

function buildPrompt(echo) {
  if (!echo) return "写下第一件小事之后，这里会轻轻捞起一条旧记录。";
  const text = truncateText(echo.text, 14);
  return `可以从「${text}」旁边，再找今天的一点点相似或不同。`;
}

function buildStarterText(echo) {
  if (!echo) return "";
  const text = truncateText(echo.text, 16);
  return `想起 ${echo.date} 的「${text}」，今天我想记下：`;
}

function buildMemoryEcho(entries, options) {
  const opts = options || {};
  const entryDate = opts.entryDate || opts.today || "";
  const sorted = sortEntries(entries);
  const echo = pickEchoEntry(sorted, entryDate);

  if (!echo) {
    return {
      version: ECHO_VERSION,
      state: "empty",
      tone: "empty",
      title: "旧日小回声",
      message: "等你多留下一两件小事，这里会从本机记录里轻轻捞起一条旧回忆。",
      prompt: buildPrompt(null),
      starterText: "",
      actionLabel: "等有记录再借用",
      echo: null,
      chips: [
        { key: "source", label: "来源", value: "本机记录" },
        { key: "privacy", label: "边界", value: "不上传" }
      ],
      note: "只读取本机记录，不调用 AI，也不写入新的存储。"
    };
  }

  const moodLabel = getMoodLabel(echo);
  const subjectText = entryDate ? buildSubjectText(entryDate, echo.date) : `${echo.date} 的你`;
  return {
    version: ECHO_VERSION,
    state: "ready",
    tone: "active",
    title: "旧日小回声",
    message: `${subjectText}留下过一点「${moodLabel}」颜色。`,
    prompt: buildPrompt(echo),
    starterText: buildStarterText(echo),
    actionLabel: "借这句开头",
    echo: {
      date: echo.date,
      moodLabel,
      text: truncateText(echo.text, 46)
    },
    chips: [
      { key: "date", label: "日期", value: echo.date },
      { key: "mood", label: "心情", value: moodLabel },
      { key: "source", label: "来源", value: "本机记录" }
    ],
    note: "本地规则只做回看提示，不代表 AI 记忆或云端推荐。"
  };
}

module.exports = {
  ECHO_VERSION,
  buildMemoryEcho
};
