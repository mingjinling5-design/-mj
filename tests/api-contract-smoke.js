const assert = require("assert");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/preview-api.json"), "utf8"));

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-bloom-api-contract-"));
process.env.PREVIEW_STATE_FILE = path.join(tempDir, "state.json");

const previewServer = require("../preview/server");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

async function request(baseUrl, method, pathname, payload, seen) {
  const options = { method };
  if (payload !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(payload);
  }
  const response = await fetch(`${baseUrl}${pathname}`, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();
  if (seen && pathname.startsWith("/api/")) seen.add(pathname);
  return { response, body };
}

async function post(baseUrl, pathname, payload, seen) {
  return request(baseUrl, "POST", pathname, payload || {}, seen);
}

async function get(baseUrl, pathname, seen) {
  return request(baseUrl, "GET", pathname, undefined, seen);
}

function assertOk(result, pathname) {
  assert.strictEqual(result.response.status, 200, `${pathname} should return 200`);
  assert.strictEqual(result.body.ok, true, `${pathname} should return ok=true`);
}

function assertSnapshot(result, pathname) {
  assertOk(result, pathname);
  assert.strictEqual(result.body.snapshot.version, "browser-preview-v1", `${pathname} should return preview snapshot`);
}

function assertManifestCoverage(seen) {
  const manifestPaths = manifest.endpoints.map((endpoint) => endpoint.path).sort();
  const seenPaths = Array.from(seen).sort();
  assert.deepStrictEqual(
    seenPaths,
    manifestPaths,
    `API contract smoke did not execute every manifest endpoint\nseen: ${seenPaths.join(", ")}\nmanifest: ${manifestPaths.join(", ")}`
  );
}

async function run() {
  const server = http.createServer(previewServer.handleRequest);
  const baseUrl = await listen(server);
  const seen = new Set();

  try {
    assert.strictEqual(manifest.scope, "browser-local-preview");
    assert.ok(manifest.endpoints.length >= 19, "manifest should include the local preview API surface");

    const health = await get(baseUrl, "/api/health", seen);
    assertOk(health, "/api/health");
    assert.strictEqual(health.body.service, "daily-bloom-browser-preview");
    assert.strictEqual(health.body.version, "browser-preview-v1");
    assert.strictEqual(health.body.scope, "browser-local-preview");
    assert.strictEqual(health.body.localOnly, true);
    assert.strictEqual(health.body.formalWechatReady, false);
    assert.strictEqual(health.body.counts.entries, 0);
    assert.strictEqual(health.body.counts.feedback, 0);
    assert.ok(health.body.boundary.includes("Local browser preview only"));

    const initial = await get(baseUrl, "/api/state", seen);
    assertSnapshot(initial, "/api/state");
    assert.strictEqual(initial.body.snapshot.plant.state.label, "空花盆");
    assert.strictEqual(initial.body.snapshot.feedbackCenter.version, "feedback-center-v1");
    assert.strictEqual(initial.body.snapshot.feedbackCenter.total, 0);
    const today = initial.body.snapshot.today;

    const initialFeedback = await get(baseUrl, "/api/feedback", seen);
    assertOk(initialFeedback, "/api/feedback");
    assert.strictEqual(initialFeedback.body.feedback.total, 0);

    const submittedFeedback = await post(baseUrl, "/api/feedback/submit", {
      page: "home",
      severity: "suggestion",
      tester: "接口测试",
      device: "contract smoke",
      message: "保存成功后的反馈可以再明显一点。",
      steps: "进入首页，写一句小事，点击保存。",
      expected: "看到更明显的成功反馈。",
      actual: "已经有提示，但还可以更醒目。",
      activeView: "home"
    }, seen);
    assertSnapshot(submittedFeedback, "/api/feedback/submit");
    assert.strictEqual(submittedFeedback.body.feedback.total, 1);
    assert.strictEqual(submittedFeedback.body.snapshot.feedbackCenter.total, 1);

    const feedbackExport = await get(baseUrl, "/api/feedback/export", seen);
    assertOk(feedbackExport, "/api/feedback/export");
    assert.ok(feedbackExport.body.feedbackText.includes("daily-bloom-feedback-v1"));
    assert.strictEqual(feedbackExport.body.preview.total, 1);

    const clearedFeedback = await post(baseUrl, "/api/feedback/clear", {}, seen);
    assertSnapshot(clearedFeedback, "/api/feedback/clear");
    assert.strictEqual(clearedFeedback.body.feedback.total, 0);
    assert.strictEqual(clearedFeedback.body.snapshot.feedbackCenter.total, 0);

    const draftPreview = await post(baseUrl, "/api/draft-preview", {
      text: "今天买到一杯好喝的咖啡，走路回家时风也很软。"
    }, seen);
    assertOk(draftPreview, "/api/draft-preview");
    assert.strictEqual(draftPreview.body.preview.canSave, true);

    const draft = await post(baseUrl, "/api/draft", {
      date: today,
      text: "这是一份接口契约草稿。"
    }, seen);
    assertOk(draft, "/api/draft");

    const draftState = await get(baseUrl, "/api/state");
    assert.strictEqual(draftState.body.snapshot.draftBasket.total, 1);

    const deletedDraft = await post(baseUrl, "/api/draft/delete", { date: today }, seen);
    assertSnapshot(deletedDraft, "/api/draft/delete");
    assert.strictEqual(deletedDraft.body.snapshot.draftBasket.total, 0);

    const entry = await post(baseUrl, "/api/entry", {
      date: today,
      text: "喝了一杯好喝的咖啡，看到窗台上有一点阳光。"
    }, seen);
    assertSnapshot(entry, "/api/entry");
    assert.strictEqual(entry.body.snapshot.stats.totalEntries, 1);
    assert.strictEqual(entry.body.snapshot.plant.state.isWilted, false);

    const history = await post(baseUrl, "/api/history", {
      month: today.slice(0, 7),
      viewMode: "all",
      query: "咖啡",
      moodLabel: "all"
    }, seen);
    assertOk(history, "/api/history");
    assert.strictEqual(history.body.history.version, "history-preview-v1");
    assert.strictEqual(history.body.history.entries.length, 1);

    const published = await post(baseUrl, "/api/publish", {}, seen);
    assertSnapshot(published, "/api/publish");
    assert.ok(published.body.snapshot.blooms.some((bloom) => bloom.id === "mine"));

    const liked = await post(baseUrl, "/api/like", { id: "mine" }, seen);
    assertSnapshot(liked, "/api/like");
    assert.strictEqual(liked.body.snapshot.blooms.find((bloom) => bloom.id === "mine").likedByMe, true);

    const commented = await post(baseUrl, "/api/comment", {
      id: "mine",
      text: "这朵小花很轻。"
    }, seen);
    assertSnapshot(commented, "/api/comment");
    assert.ok(commented.body.snapshot.blooms.find((bloom) => bloom.id === "mine").comments.length >= 1);

    const settings = await post(baseUrl, "/api/settings", {
      displayName: "接口花匠",
      privacyDefault: "private",
      plantReplyEnabled: true,
      gentleWilt: true,
      reminderEnabled: true,
      reminderTime: "20:40",
      welcomeAcknowledged: true
    }, seen);
    assertSnapshot(settings, "/api/settings");
    assert.strictEqual(settings.body.snapshot.settings.displayName, "接口花匠");
    assert.strictEqual(settings.body.snapshot.reminderPreview.enabled, true);

    const backup = await get(baseUrl, "/api/backup", seen);
    assertOk(backup, "/api/backup");
    assert.ok(backup.body.backupText.includes("daily-bloom-backup-v1"));

    const backupPreview = await post(baseUrl, "/api/backup/preview", {
      text: backup.body.backupText
    }, seen);
    assertOk(backupPreview, "/api/backup/preview");
    assert.strictEqual(backupPreview.body.preview.ok, true);

    const reset = await post(baseUrl, "/api/reset", {}, seen);
    assertSnapshot(reset, "/api/reset");
    assert.strictEqual(reset.body.snapshot.stats.totalEntries, 0);

    const imported = await post(baseUrl, "/api/backup/import", {
      text: backup.body.backupText
    }, seen);
    assertSnapshot(imported, "/api/backup/import");
    assert.strictEqual(imported.body.snapshot.stats.totalEntries, 1);
    assert.ok(imported.body.snapshot.blooms.some((bloom) => bloom.id === "mine"));

    const unpublished = await post(baseUrl, "/api/unpublish", {}, seen);
    assertSnapshot(unpublished, "/api/unpublish");
    assert.strictEqual(unpublished.body.snapshot.blooms.some((bloom) => bloom.id === "mine"), false);

    const entryId = unpublished.body.snapshot.entries[0].id;
    const deletedEntry = await post(baseUrl, "/api/entry/delete", { id: entryId }, seen);
    assertSnapshot(deletedEntry, "/api/entry/delete");
    assert.strictEqual(deletedEntry.body.snapshot.stats.totalEntries, 0);

    const seeded = await post(baseUrl, "/api/seed", {}, seen);
    assertSnapshot(seeded, "/api/seed");
    assert.strictEqual(seeded.body.snapshot.stats.totalEntries, 2);

    const wilted = await post(baseUrl, "/api/seed-wilted", {}, seen);
    assertSnapshot(wilted, "/api/seed-wilted");
    assert.strictEqual(wilted.body.snapshot.plant.state.isWilted, true);
    assert.strictEqual(wilted.body.snapshot.care.tone, "wilted");

    const wrongMethod = await get(baseUrl, "/api/entry");
    assert.strictEqual(wrongMethod.response.status, 405);
    assert.strictEqual(wrongMethod.body.ok, false);

    const unknown = await post(baseUrl, "/api/not-real", {});
    assert.strictEqual(unknown.response.status, 404);
    assert.strictEqual(unknown.body.ok, false);

    assertManifestCoverage(seen);
    assert.strictEqual(previewServer.stateFile, process.env.PREVIEW_STATE_FILE);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

run()
  .then(() => {
    console.log("api contract smoke ok");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
