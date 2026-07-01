const draftService = require("./draftService");

const DRAFT_BASKET_VERSION = "draft-basket-v1";
const MAX_VISIBLE_DRAFTS = 4;

function truncateText(text, maxLength) {
  const value = (text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function formatUpdatedAt(updatedAt) {
  if (!updatedAt) return "刚刚";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${month}-${day} ${hour}:${minute}`;
}

function normalizeDrafts(drafts) {
  return Object.keys(drafts || {}).map((date) => {
    const draft = drafts[date] || {};
    const text = typeof draft.text === "string" ? draft.text : "";
    return {
      key: date,
      date,
      text,
      preview: truncateText(text, 34),
      length: text.trim().length,
      lengthText: `${text.trim().length}/120`,
      updatedAt: draft.updatedAt || "",
      updatedLabel: formatUpdatedAt(draft.updatedAt)
    };
  }).filter((item) => item.length > 0).sort((a, b) => {
    const timeA = Date.parse(a.updatedAt) || 0;
    const timeB = Date.parse(b.updatedAt) || 0;
    if (timeA !== timeB) return timeB - timeA;
    return b.date.localeCompare(a.date);
  });
}

function buildDraftBasket(drafts) {
  const source = drafts || draftService.getDrafts();
  const items = normalizeDrafts(source);
  const total = items.length;
  return {
    version: DRAFT_BASKET_VERSION,
    total,
    hasDrafts: total > 0,
    title: total ? "本机草稿篮" : "草稿篮是空的",
    message: total
      ? `还有 ${total} 份没写完的小事，只保存在这台设备上。`
      : "写到一半的内容会自动留在这里，方便之后继续。",
    visibleItems: items.slice(0, MAX_VISIBLE_DRAFTS),
    hiddenCount: Math.max(0, total - MAX_VISIBLE_DRAFTS)
  };
}

module.exports = {
  DRAFT_BASKET_VERSION,
  buildDraftBasket
};
