const assert = require("assert");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/preview-api.json"), "utf8"));
const client = require("../preview/api-client");

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-bloom-api-client-"));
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

async function run() {
  const server = http.createServer(previewServer.handleRequest);
  const baseUrl = await listen(server);

  try {
    const manifestPaths = manifest.endpoints.map((endpoint) => endpoint.path).sort();
    const clientPaths = Object.values(client.endpoints).sort();
    assert.deepStrictEqual(clientPaths, manifestPaths, "API client endpoints must match docs/preview-api.json");

    assert.strictEqual(client.resolvePath("health"), "/api/health");
    assert.strictEqual(client.resolvePath("state"), "/api/state");
    assert.strictEqual(client.resolvePath("/api/state"), "/api/state");
    assert.throws(() => client.resolvePath("missing"), /Unknown Daily Bloom API endpoint/);

    const health = await client.getHealth({ baseUrl });
    assert.strictEqual(health.service, "daily-bloom-browser-preview");
    assert.strictEqual(health.localOnly, true);
    assert.strictEqual(health.formalWechatReady, false);

    const initial = await client.getState({ baseUrl });
    assert.strictEqual(initial.ok, true);
    assert.strictEqual(initial.snapshot.version, "browser-preview-v1");
    assert.strictEqual(initial.snapshot.plant.state.label, "空花盆");
    const today = initial.snapshot.today;

    const feedback = await client.getFeedback({ baseUrl });
    assert.strictEqual(feedback.ok, true);
    assert.strictEqual(feedback.feedback.total, 0);

    const submittedFeedback = await client.submitFeedback({
      page: "home",
      severity: "suggestion",
      tester: "client smoke",
      message: "本地反馈盒子可以正常提交。"
    }, { baseUrl });
    assert.strictEqual(submittedFeedback.feedback.total, 1);
    assert.strictEqual(submittedFeedback.snapshot.feedbackCenter.total, 1);

    const feedbackExport = await client.exportFeedback({ baseUrl });
    assert.ok(feedbackExport.feedbackText.includes("daily-bloom-feedback-v1"));
    assert.strictEqual(feedbackExport.preview.total, 1);

    const clearedFeedback = await client.clearFeedback({}, { baseUrl });
    assert.strictEqual(clearedFeedback.feedback.total, 0);

    const draftPreview = await client.previewDraft({
      text: "今天买到一杯好喝的咖啡。"
    }, { baseUrl });
    assert.strictEqual(draftPreview.preview.canSave, true);

    const savedEntry = await client.saveEntry({
      date: today,
      text: "今天买到一杯好喝的咖啡。"
    }, { baseUrl });
    assert.strictEqual(savedEntry.snapshot.stats.totalEntries, 1);

    const history = await client.getHistory({
      month: today.slice(0, 7),
      viewMode: "all",
      query: "咖啡",
      moodLabel: "all"
    }, { baseUrl });
    assert.strictEqual(history.history.entries.length, 1);

    const invalid = await client.request("entry", { text: "" }, { baseUrl });
    assert.strictEqual(invalid.ok, false);
    assert.strictEqual(invalid.status, 422);
    assert.strictEqual(invalid.data.ok, false);

    let rejected = false;
    try {
      await client.requireOk("entry", { text: "" }, { baseUrl });
    } catch (error) {
      rejected = true;
      assert.strictEqual(error.result.status, 422);
      assert.ok(error.message);
    }
    assert.strictEqual(rejected, true, "requireOk should throw on failed API responses");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

run()
  .then(() => {
    console.log("api client smoke ok");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
