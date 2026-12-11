const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { hasSuite } = require("./support/suites");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-bloom-data-map-"));
process.env.PREVIEW_STATE_FILE = path.join(tempDir, "state.json");

const previewServer = require("../preview/server");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertDocContainsBacktick(doc, key, label) {
  assert.ok(doc.includes(`\`${key}\``), `${label} is missing \`${key}\``);
}

try {
  const snapshot = previewServer.buildSnapshot();
  const doc = read("docs/FRONTEND_DATA_MAP.md");
  const readme = read("README.md");
  const handoff = read("docs/FRONTEND_HANDOFF.md");
  const testPlan = read("docs/TEST_PLAN.md");
  const packageJson = JSON.parse(read("package.json"));

  Object.keys(snapshot).forEach((key) => {
    assertDocContainsBacktick(doc, key, "docs/FRONTEND_DATA_MAP.md");
  });

  Object.keys(snapshot.history).forEach((key) => {
    assertDocContainsBacktick(doc, key, "history section in docs/FRONTEND_DATA_MAP.md");
  });

  ["花盆页", "小花页", "记录页", "花园页", "我的页"].forEach((section) => {
    assert.ok(doc.includes(`## ${section}`), `data map is missing ${section}`);
  });

  [
    "/api/state",
    "/api/health",
    "/api/draft-preview",
    "/api/draft",
    "/api/entry",
    "/api/history",
    "/api/publish",
    "/api/unpublish",
    "/api/like",
    "/api/comment",
    "/api/settings",
    "/api/backup",
    "/api/backup/preview",
    "/api/backup/import",
    "/api/feedback",
    "/api/feedback/submit",
    "/api/feedback/export",
    "/api/feedback/clear",
    "/api/reset"
  ].forEach((apiPath) => {
    assert.ok(doc.includes(apiPath), `data map is missing ${apiPath}`);
  });

  [
    "不要从前端重新推理的内容",
    "不代表真实 AI",
    "不代表云端同步",
    "官方审核未接入",
    "不能暗示已经云同步"
  ].forEach((phrase) => {
    assert.ok(doc.includes(phrase), `data map is missing boundary phrase: ${phrase}`);
  });

  assert.ok(readme.includes("docs/FRONTEND_DATA_MAP.md"), "README should list the frontend data map");
  assert.ok(handoff.includes("docs/FRONTEND_DATA_MAP.md"), "handoff should point to the frontend data map");
  assert.ok(testPlan.includes("FRONTEND_DATA_MAP.md"), "test plan should mention the frontend data map");
  assert.strictEqual(packageJson.scripts["test:data-map"], "node tests/data-map-smoke.js");
  assert.ok(hasSuite("tests/data-map-smoke.js"), "test suites should include data map smoke");

  console.log("data map smoke ok");
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
