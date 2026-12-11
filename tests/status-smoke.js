const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { hasSuite } = require("./support/suites");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function extractJson(output) {
  const start = output.indexOf("{");
  const end = output.lastIndexOf("}");
  assert.ok(start >= 0 && end > start, "status output should contain JSON");
  return JSON.parse(output.slice(start, end + 1));
}

const result = childProcess.spawnSync(process.execPath, ["tests/status.js"], {
  cwd: root,
  encoding: "utf8"
});

assert.strictEqual(result.status, 0, `status script should pass\n${result.stdout}\n${result.stderr}`);
const report = extractJson(result.stdout);
assert.strictEqual(report.ok, true);
assert.strictEqual(report.projectRoot, root);
assert.strictEqual(report.docs.ok, true);
assert.strictEqual(report.scripts.ok, true);
assert.ok(report.recommendedCommands.includes("npm run status"));
assert.ok(report.recommendedCommands.includes("npm run check:delivery"));
assert.ok(report.boundary.includes("lightweight local report"));
assert.ok(Object.prototype.hasOwnProperty.call(report.preview, "online"));
assert.ok(Object.prototype.hasOwnProperty.call(report, "formalWechatReady"));

const packageJson = JSON.parse(read("package.json"));
assert.strictEqual(packageJson.scripts.status, "node tests/status.js");
assert.strictEqual(packageJson.scripts["test:status"], "node tests/status-smoke.js");
assert.ok(hasSuite("tests/status-smoke.js"));

["README.md", "docs/USAGE.md", "docs/TEST_PLAN.md", "docs/COMPLETION_AUDIT.md"].forEach((file) => {
  assert.ok(read(file).includes("npm run status"), `${file} should mention npm run status`);
});

console.log("status smoke ok");

