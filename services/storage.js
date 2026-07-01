const FALLBACK_KEYS = {
  entries: "daily-bloom.entries",
  garden: "daily-bloom.garden",
  settings: "daily-bloom.settings",
  pendingEditDate: "daily-bloom.pending-edit-date",
  drafts: "daily-bloom.drafts",
  cloudConfig: "daily-bloom.cloud-config",
  feedback: "daily-bloom.feedback"
};

function getKey(name) {
  const app = typeof getApp === "function" ? getApp() : null;
  if (app && app.globalData && app.globalData.storageKeys && app.globalData.storageKeys[name]) {
    return app.globalData.storageKeys[name];
  }
  return FALLBACK_KEYS[name];
}

function read(name, fallback) {
  const value = wx.getStorageSync(getKey(name));
  if (value === "" || value === undefined || value === null) return fallback;
  return value;
}

function write(name, value) {
  wx.setStorageSync(getKey(name), value);
  return value;
}

function remove(name) {
  wx.removeStorageSync(getKey(name));
}

module.exports = {
  remove,
  read,
  write
};
