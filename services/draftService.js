const storage = require("./storage");

function getDrafts() {
  const drafts = storage.read("drafts", {});
  return drafts && typeof drafts === "object" && !Array.isArray(drafts) ? drafts : {};
}

function getDraft(date) {
  const draft = getDrafts()[date];
  if (!draft || typeof draft.text !== "string") return null;
  return draft;
}

function getDraftText(date) {
  const draft = getDraft(date);
  return draft ? draft.text : "";
}

function saveDraft(date, text) {
  const value = typeof text === "string" ? text : "";
  if (!date) return getDrafts();
  if (!value.trim()) return clearDraft(date);
  const drafts = getDrafts();
  drafts[date] = {
    date,
    text: value,
    updatedAt: new Date().toISOString()
  };
  return storage.write("drafts", drafts);
}

function clearDraft(date) {
  const drafts = getDrafts();
  if (!date || !drafts[date]) return drafts;
  delete drafts[date];
  return storage.write("drafts", drafts);
}

function clearAllDrafts() {
  return storage.write("drafts", {});
}

function getDraftCount() {
  return Object.keys(getDrafts()).length;
}

module.exports = {
  clearAllDrafts,
  clearDraft,
  getDraft,
  getDraftCount,
  getDraftText,
  getDrafts,
  saveDraft
};
