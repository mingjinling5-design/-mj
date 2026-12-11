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

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isTraits(value) {
  return isRecord(value) && Number.isFinite(value.seed) && value.seed >= 0 &&
    ["mood", "moodLabel", "leafShape", "flowerShape"].every((key) => typeof value[key] === "string") &&
    Array.isArray(value.colors) && value.colors.length >= 4 &&
    value.colors.every((color) => typeof color === "string");
}

function isEntry(value) {
  return isRecord(value) && typeof value.id === "string" && isDate(value.date) &&
    typeof value.text === "string" && isTraits(value.traits);
}

function isOptionalArray(value, validate) {
  return value === undefined || (Array.isArray(value) && value.every(validate));
}

function isStem(value) {
  return isRecord(value) && isOptionalArray(value.leaves, isRecord) &&
    isOptionalArray(value.flowers, (flower) => isRecord(flower) &&
      isOptionalArray(flower.petals, isRecord));
}

function isBloom(value) {
  return isRecord(value) && typeof value.id === "string" &&
    isOptionalArray(value.comments, isRecord) &&
    (value.plant === undefined || (isRecord(value.plant) && isTraits(value.plant.traits) &&
      isRecord(value.plant.state) && Array.isArray(value.plant.stems) && value.plant.stems.every(isStem)));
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
  if (!Array.isArray(data.entries) || !Array.isArray(data.garden) || !isRecord(data.settings)) {
    return {
      ok: false,
      message: "备份内容不完整。"
    };
  }
  const dates = data.entries.filter(isEntry).map((entry) => entry.date);
  if (!data.entries.every(isEntry) || new Set(dates).size !== data.entries.length || !data.garden.every(isBloom)) {
    return {
      ok: false,
      message: "备份里的记录或花园缓存已损坏。"
    };
  }
  if (data.drafts !== undefined && (!isRecord(data.drafts) || !Object.keys(data.drafts).every((date) => {
    const draft = data.drafts[date];
    return isDate(date) && isRecord(draft) && typeof draft.text === "string" &&
      (draft.date === undefined || draft.date === date);
  }))) {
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
