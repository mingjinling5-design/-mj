const storage = require("./storage");

const DEFAULT_SETTINGS = {
  privacyDefault: "private",
  displayName: "我",
  gentleWilt: true,
  plantReplyEnabled: true,
  reminderEnabled: false,
  reminderTime: "21:30",
  welcomeAcknowledged: false
};

const DISPLAY_NAME_MAX_LENGTH = 12;

function normalizeDisplayName(name) {
  const value = String(name || "").replace(/\s+/g, " ").trim();
  if (!value) return DEFAULT_SETTINGS.displayName;
  return value.slice(0, DISPLAY_NAME_MAX_LENGTH);
}

function getSettings() {
  const stored = storage.read("settings", {});
  return Object.assign({}, DEFAULT_SETTINGS, stored, {
    displayName: normalizeDisplayName(stored.displayName || DEFAULT_SETTINGS.displayName)
  });
}

function updateSettings(patch) {
  const next = Object.assign({}, getSettings(), patch);
  if (Object.prototype.hasOwnProperty.call(next, "displayName")) {
    next.displayName = normalizeDisplayName(next.displayName);
  }
  return storage.write("settings", next);
}

function isPublicByDefault() {
  return getSettings().privacyDefault === "public";
}

function hasAcknowledgedWelcome() {
  return getSettings().welcomeAcknowledged === true;
}

function isPlantReplyEnabled(settings) {
  const source = settings || getSettings();
  return source.plantReplyEnabled !== false;
}

function getDisplayName(settings) {
  return normalizeDisplayName((settings || getSettings()).displayName);
}

function acknowledgeWelcome() {
  return updateSettings({ welcomeAcknowledged: true });
}

module.exports = {
  DISPLAY_NAME_MAX_LENGTH,
  DEFAULT_SETTINGS,
  acknowledgeWelcome,
  getDisplayName,
  getSettings,
  hasAcknowledgedWelcome,
  isPlantReplyEnabled,
  isPublicByDefault,
  normalizeDisplayName,
  updateSettings
};
