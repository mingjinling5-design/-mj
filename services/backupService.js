const entryService = require("./entryService");
const gardenService = require("./gardenService");
const settingsService = require("./settingsService");
const draftService = require("./draftService");
const storage = require("./storage");

const BACKUP_VERSION = "daily-bloom-backup-v1";

function createBackup() {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    entries: entryService.getEntries(),
    garden: gardenService.getStoredBlooms(),
    drafts: draftService.getDrafts(),
    settings: settingsService.getSettings()
  };
}

function exportBackupText() {
  return JSON.stringify(createBackup(), null, 2);
}

function parseBackupText(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return {
      ok: false,
      message: "备份文本不是有效的 JSON。"
    };
  }

  if (!data || data.version !== BACKUP_VERSION) {
    return {
      ok: false,
      message: "备份版本不匹配。"
    };
  }
  if (!Array.isArray(data.entries) || !Array.isArray(data.garden) || !data.settings) {
    return {
      ok: false,
      message: "备份内容不完整。"
    };
  }
  if (data.drafts !== undefined && (!data.drafts || typeof data.drafts !== "object" || Array.isArray(data.drafts))) {
    return {
      ok: false,
      message: "备份里的草稿内容不完整。"
    };
  }
  return {
    ok: true,
    data
  };
}

function normalizeDrafts(drafts) {
  const source = drafts && typeof drafts === "object" && !Array.isArray(drafts) ? drafts : {};
  return Object.keys(source).reduce((result, date) => {
    const draft = source[date] || {};
    const text = typeof draft.text === "string" ? draft.text : "";
    if (!date || !text.trim()) return result;
    result[date] = {
      date: draft.date || date,
      text,
      updatedAt: draft.updatedAt || ""
    };
    return result;
  }, {});
}

function buildBackupPreview(text) {
  const parsed = parseBackupText(text);
  if (!parsed.ok) {
    return {
      ok: false,
      message: parsed.message,
      summaryText: "",
      chips: []
    };
  }
  const data = parsed.data;
  const settings = data.settings || {};
  const privacyDefault = settings.privacyDefault === "public" ? "默认公开" : "默认私密";
  const reminderText = settings.reminderEnabled ? `提醒 ${settings.reminderTime || "21:30"}` : "提醒关闭";
  const displayName = settings.displayName || "我";
  const mineCount = data.garden.filter((item) => item.id === "mine").length;
  const draftCount = Object.keys(normalizeDrafts(data.drafts)).length;
  return {
    ok: true,
    message: "备份可以恢复。恢复会覆盖当前本机记录、草稿、花园缓存和设置。",
    summaryText: `${data.entries.length} 条记录 · ${draftCount} 份草稿 · ${data.garden.length} 朵花园缓存 · ${mineCount} 朵自己的公开小花`,
    exportedAt: data.exportedAt || "",
    chips: [
      { key: "entries", label: "记录", value: `${data.entries.length} 条` },
      { key: "drafts", label: "草稿", value: `${draftCount} 份` },
      { key: "garden", label: "花园", value: `${data.garden.length} 朵` },
      { key: "displayName", label: "展示名", value: displayName },
      { key: "privacy", label: "隐私", value: privacyDefault },
      { key: "reminder", label: "提醒", value: reminderText }
    ]
  };
}

function importBackupText(text) {
  const parsed = parseBackupText(text);
  if (!parsed.ok) return parsed;
  storage.write("entries", parsed.data.entries);
  storage.write("garden", parsed.data.garden);
  storage.write("drafts", normalizeDrafts(parsed.data.drafts));
  storage.write("settings", parsed.data.settings);
  return {
    ok: true,
    message: "已恢复本机备份。"
  };
}

module.exports = {
  BACKUP_VERSION,
  createBackup,
  buildBackupPreview,
  exportBackupText,
  importBackupText,
  parseBackupText
};
