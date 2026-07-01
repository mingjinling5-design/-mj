const storage = require("./storage");

const FEEDBACK_VERSION = "feedback-center-v1";
const FEEDBACK_EXPORT_VERSION = "daily-bloom-feedback-v1";
const MAX_FEEDBACK_ITEMS = 80;
const MAX_TEXT_LENGTH = 500;

const SEVERITY_OPTIONS = [
  { value: "blocker", label: "阻塞", tone: "warning" },
  { value: "major", label: "明显", tone: "warning" },
  { value: "minor", label: "轻微", tone: "soft" },
  { value: "suggestion", label: "建议", tone: "ok" }
];

const PAGE_OPTIONS = [
  { value: "home", label: "花盆" },
  { value: "plant", label: "小花" },
  { value: "history", label: "记录" },
  { value: "garden", label: "花园" },
  { value: "profile", label: "我的" },
  { value: "overall", label: "整体体验" }
];

function trimText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function getOption(options, value, fallback) {
  return options.find((item) => item.value === value) || fallback;
}

function buildId(text) {
  const source = `${Date.now()}-${text || ""}`;
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(index);
    hash |= 0;
  }
  return `fb-${Date.now().toString(36)}-${Math.abs(hash).toString(36)}`;
}

function readItems() {
  const items = storage.read("feedback", []);
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item && typeof item === "object").map((item) => normalizeItem(item));
}

function writeItems(items) {
  const next = Array.isArray(items) ? items.slice(0, MAX_FEEDBACK_ITEMS) : [];
  storage.write("feedback", next);
  return next;
}

function normalizeItem(item) {
  const severity = getOption(SEVERITY_OPTIONS, item.severity, SEVERITY_OPTIONS[2]);
  const page = getOption(PAGE_OPTIONS, item.page, PAGE_OPTIONS[5]);
  return {
    id: trimText(item.id, 80) || buildId(item.message),
    createdAt: trimText(item.createdAt, 40) || new Date().toISOString(),
    source: "browser-local-preview",
    status: item.status === "resolved" ? "resolved" : "open",
    severity: severity.value,
    severityLabel: severity.label,
    severityTone: severity.tone,
    page: page.value,
    pageLabel: page.label,
    tester: trimText(item.tester, 24) || "内测同学",
    device: trimText(item.device, 60),
    message: trimText(item.message, MAX_TEXT_LENGTH),
    steps: trimText(item.steps, MAX_TEXT_LENGTH),
    expected: trimText(item.expected, MAX_TEXT_LENGTH),
    actual: trimText(item.actual, MAX_TEXT_LENGTH),
    contact: trimText(item.contact, 80),
    context: item.context && typeof item.context === "object" ? item.context : {}
  };
}

function validatePayload(payload) {
  const message = trimText(payload && payload.message, MAX_TEXT_LENGTH);
  if (message.length < 4) {
    return {
      ok: false,
      message: "反馈至少写 4 个字，方便之后真的定位问题。"
    };
  }
  return {
    ok: true,
    value: Object.assign({}, payload, { message })
  };
}

function buildContext(context) {
  const source = context && typeof context === "object" ? context : {};
  return {
    activeView: trimText(source.activeView, 30),
    totalEntries: Number(source.totalEntries) || 0,
    plantState: trimText(source.plantState, 30),
    localOnly: true,
    formalWechatReady: false
  };
}

function addFeedback(payload, context) {
  const validation = validatePayload(payload || {});
  if (!validation.ok) return validation;
  const value = validation.value;
  const severity = getOption(SEVERITY_OPTIONS, value.severity, SEVERITY_OPTIONS[2]);
  const page = getOption(PAGE_OPTIONS, value.page, PAGE_OPTIONS[5]);
  const item = normalizeItem({
    id: buildId(value.message),
    createdAt: new Date().toISOString(),
    severity: severity.value,
    page: page.value,
    tester: value.tester,
    device: value.device,
    message: value.message,
    steps: value.steps,
    expected: value.expected,
    actual: value.actual,
    contact: value.contact,
    context: buildContext(context)
  });
  const items = [item].concat(readItems());
  writeItems(items);
  return {
    ok: true,
    item,
    feedback: buildFeedbackCenter()
  };
}

function getSeverityCounts(items) {
  return SEVERITY_OPTIONS.reduce((result, option) => {
    result[option.value] = items.filter((item) => item.severity === option.value).length;
    return result;
  }, {});
}

function getPageCounts(items) {
  return PAGE_OPTIONS.reduce((result, option) => {
    result[option.value] = items.filter((item) => item.page === option.value).length;
    return result;
  }, {});
}

function buildFeedbackCenter(items) {
  const source = Array.isArray(items) ? items.map((item) => normalizeItem(item)) : readItems();
  const openItems = source.filter((item) => item.status !== "resolved");
  const severityCounts = getSeverityCounts(source);
  const pageCounts = getPageCounts(source);
  const latest = source[0] || null;
  return {
    version: FEEDBACK_VERSION,
    total: source.length,
    openCount: openItems.length,
    blockerCount: severityCounts.blocker,
    latestAt: latest ? latest.createdAt : "",
    summaryText: source.length
      ? `${source.length} 条内测反馈 · ${severityCounts.blocker} 条阻塞 · ${severityCounts.major} 条明显`
      : "还没有收到内测反馈",
    chips: [
      { key: "total", label: "反馈", value: `${source.length} 条`, tone: source.length ? "local" : "soft" },
      { key: "blocker", label: "阻塞", value: `${severityCounts.blocker} 条`, tone: severityCounts.blocker ? "warning" : "ok" },
      { key: "major", label: "明显", value: `${severityCounts.major} 条`, tone: severityCounts.major ? "warning" : "ok" },
      { key: "open", label: "待整理", value: `${openItems.length} 条`, tone: openItems.length ? "stage" : "ok" }
    ],
    severityOptions: SEVERITY_OPTIONS,
    pageOptions: PAGE_OPTIONS,
    severityCounts,
    pageCounts,
    items: source.slice(0, 12),
    exportHint: source.length
      ? "可以导出 JSON，发给下一轮修复会话或前端模型。"
      : "内测时可以直接在这里写反馈，暂时只保存在这台电脑。",
    boundary: "本反馈盒子只保存浏览器本地预览反馈，不会上传云端，也不代表正式微信反馈系统。"
  };
}

function exportFeedbackText() {
  const items = readItems();
  return JSON.stringify({
    version: FEEDBACK_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    total: items.length,
    items
  }, null, 2);
}

function clearFeedback() {
  return writeItems([]);
}

module.exports = {
  FEEDBACK_VERSION,
  FEEDBACK_EXPORT_VERSION,
  PAGE_OPTIONS,
  SEVERITY_OPTIONS,
  addFeedback,
  buildFeedbackCenter,
  clearFeedback,
  exportFeedbackText,
  getFeedbackItems: readItems
};
