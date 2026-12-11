const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { hasSuite } = require("./support/suites");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

const guide = read("docs/INTERNAL_TESTING_GUIDE.md");
const readme = read("README.md");
const usage = read("docs/USAGE.md");
const testPlan = read("docs/TEST_PLAN.md");
const completionAudit = read("docs/COMPLETION_AUDIT.md");
const packageJson = JSON.parse(read("package.json"));

[
  "当前内测边界",
  "内测前准备",
  "15 分钟内测脚本",
  "反馈模板",
  "问题分级",
  "内测后整理"
].forEach((heading) => {
  assert.ok(guide.includes(heading), `internal guide is missing ${heading}`);
});

[
  "首次打开",
  "写一件小事",
  "枯萎和恢复",
  "小花详情",
  "记录页",
  "公开花园",
  "我的页"
].forEach((scenario) => {
  assert.ok(guide.includes(scenario), `internal guide is missing scenario ${scenario}`);
});

[
  "npm run preview",
  "npm run verify",
  "npm run check:delivery",
  "http://localhost:4173",
  "/api/health",
  "/api/reset",
  "/api/feedback/export"
].forEach((command) => {
  assert.ok(guide.includes(command), `internal guide is missing command ${command}`);
});

[
  "不是真实 AI",
  "尚未正式接入",
  "真实 AppID",
  "内测反馈盒子",
  "阻塞 / 明显 / 轻微 / 建议"
].forEach((boundary) => {
  assert.ok(guide.includes(boundary), `internal guide is missing boundary ${boundary}`);
});

assert.ok(readme.includes("docs/INTERNAL_TESTING_GUIDE.md"), "README should list internal testing guide");
assert.ok(usage.includes("docs/INTERNAL_TESTING_GUIDE.md"), "USAGE should mention internal testing guide");
assert.ok(testPlan.includes("INTERNAL_TESTING_GUIDE.md"), "TEST_PLAN should mention internal testing guide");
assert.ok(completionAudit.includes("INTERNAL_TESTING_GUIDE.md"), "COMPLETION_AUDIT should mention internal testing guide");
assert.strictEqual(packageJson.scripts["test:internal-guide"], "node tests/internal-guide-smoke.js");
assert.ok(hasSuite("tests/internal-guide-smoke.js"), "test suites should include internal guide smoke");

console.log("internal guide smoke ok");
