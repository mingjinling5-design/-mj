(function initDailyBloomApi(root) {
  const endpoints = {
    health: "/api/health",
    state: "/api/state",
    backup: "/api/backup",
    feedback: "/api/feedback",
    feedbackExport: "/api/feedback/export",
    feedbackSubmit: "/api/feedback/submit",
    entry: "/api/entry",
    deleteEntry: "/api/entry/delete",
    draft: "/api/draft",
    draftPreview: "/api/draft-preview",
    deleteDraft: "/api/draft/delete",
    history: "/api/history",
    publish: "/api/publish",
    unpublish: "/api/unpublish",
    like: "/api/like",
    comment: "/api/comment",
    settings: "/api/settings",
    backupPreview: "/api/backup/preview",
    backupImport: "/api/backup/import",
    feedbackClear: "/api/feedback/clear",
    seed: "/api/seed",
    seedWilted: "/api/seed-wilted",
    reset: "/api/reset"
  };

  function resolvePath(pathOrKey) {
    const value = String(pathOrKey || "");
    if (value.startsWith("/api/")) return value;
    if (endpoints[value]) return endpoints[value];
    throw new Error(`Unknown Daily Bloom API endpoint: ${value}`);
  }

  function buildUrl(path, baseUrl) {
    const base = String(baseUrl || "").replace(/\/$/, "");
    return base ? `${base}${path}` : path;
  }

  async function request(pathOrKey, payload, options) {
    const opts = options || {};
    const path = resolvePath(pathOrKey);
    const method = opts.method || (payload === undefined ? "GET" : "POST");
    const init = { method };

    if (payload !== undefined) {
      init.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
      init.body = JSON.stringify(payload || {});
    } else if (opts.headers) {
      init.headers = opts.headers;
    }

    const response = await fetch(buildUrl(path, opts.baseUrl), init);
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
    const bodyOk = !data || typeof data !== "object" || data.ok !== false;
    return {
      ok: response.ok && bodyOk,
      status: response.status,
      path,
      data,
      response
    };
  }

  async function requireOk(pathOrKey, payload, options) {
    const result = await request(pathOrKey, payload, options);
    if (!result.ok) {
      const message = result.data && result.data.message
        ? result.data.message
        : `Daily Bloom API request failed: ${result.path}`;
      const error = new Error(message);
      error.result = result;
      throw error;
    }
    return result.data;
  }

  const api = {
    endpoints,
    resolvePath,
    request,
    requireOk,
    getHealth: (options) => requireOk("health", undefined, options),
    getState: (options) => requireOk("state", undefined, options),
    getBackup: (options) => requireOk("backup", undefined, options),
    getFeedback: (options) => requireOk("feedback", undefined, options),
    exportFeedback: (options) => requireOk("feedbackExport", undefined, options),
    saveEntry: (payload, options) => requireOk("entry", payload, options),
    deleteEntry: (payload, options) => requireOk("deleteEntry", payload, options),
    saveDraft: (payload, options) => requireOk("draft", payload, options),
    previewDraft: (payload, options) => requireOk("draftPreview", payload, options),
    deleteDraft: (payload, options) => requireOk("deleteDraft", payload, options),
    getHistory: (payload, options) => requireOk("history", payload, options),
    publish: (payload, options) => requireOk("publish", payload || {}, options),
    unpublish: (payload, options) => requireOk("unpublish", payload || {}, options),
    like: (payload, options) => requireOk("like", payload, options),
    comment: (payload, options) => requireOk("comment", payload, options),
    updateSettings: (payload, options) => requireOk("settings", payload, options),
    previewBackup: (payload, options) => requireOk("backupPreview", payload, options),
    importBackup: (payload, options) => requireOk("backupImport", payload, options),
    submitFeedback: (payload, options) => requireOk("feedbackSubmit", payload, options),
    clearFeedback: (payload, options) => requireOk("feedbackClear", payload || {}, options),
    seed: (payload, options) => requireOk("seed", payload || {}, options),
    seedWilted: (payload, options) => requireOk("seedWilted", payload || {}, options),
    reset: (payload, options) => requireOk("reset", payload || {}, options)
  };

  root.DailyBloomApi = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
