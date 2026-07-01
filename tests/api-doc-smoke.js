const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function extractServerApiPaths() {
  const server = read("preview/server.js");
  const paths = new Set();
  const routePattern = /pathname\s*===\s*"([^"]+)"/g;
  let match;
  while ((match = routePattern.exec(server))) {
    if (match[1].startsWith("/api/")) paths.add(match[1]);
  }
  return Array.from(paths).sort();
}

function extractClientApiPaths() {
  const app = read("preview/app.js");
  const paths = new Set();
  const patterns = [
    /api\(\s*"([^"]+)"/g,
    /fetch\(\s*"([^"]+)"/g
  ];
  patterns.forEach((pattern) => {
    let match;
    while ((match = pattern.exec(app))) {
      if (match[1].startsWith("/api/")) paths.add(match[1]);
    }
  });
  return Array.from(paths).sort();
}

function assertSameSet(actual, expected, label) {
  assert.deepStrictEqual(
    actual,
    expected,
    `${label}\nactual: ${actual.join(", ")}\nexpected: ${expected.join(", ")}`
  );
}

const manifest = JSON.parse(read("docs/preview-api.json"));
const markdown = read("docs/PREVIEW_API.md");
const usage = read("docs/USAGE.md");
const handoff = read("docs/FRONTEND_HANDOFF.md");
const dynamicAudit = read("docs/DYNAMIC_INTERACTION_AUDIT.md");
const packageJson = JSON.parse(read("package.json"));

assert.strictEqual(manifest.version, "preview-api-v1");
assert.strictEqual(manifest.scope, "browser-local-preview");
assert.strictEqual(manifest.client, "preview/api-client.js");
assert.strictEqual(manifest.types, "preview/api-client.d.ts");
assert.strictEqual(manifest.openapi, "docs/preview-openapi.json");
assert.ok(Array.isArray(manifest.endpoints), "manifest endpoints must be an array");
assert.ok(manifest.endpoints.length > 0, "manifest must document endpoints");

const keys = manifest.endpoints.map((endpoint) => `${endpoint.method} ${endpoint.path}`);
assert.strictEqual(new Set(keys).size, keys.length, "manifest has duplicate endpoint keys");

manifest.endpoints.forEach((endpoint) => {
  assert.ok(endpoint.path.startsWith("/api/"), `${endpoint.path} must be an api path`);
  assert.ok(["GET", "POST"].includes(endpoint.method), `${endpoint.path} has unsupported method`);
  assert.ok(endpoint.category, `${endpoint.path} is missing category`);
  assert.ok(endpoint.summary && endpoint.summary.length >= 12, `${endpoint.path} is missing a useful summary`);
  assert.ok(
    ["read", "write", "derive"].includes(endpoint.stateChange),
    `${endpoint.path} must declare stateChange`
  );
  assert.ok(markdown.includes(`/${endpoint.path.split("/").slice(1).join("/")}`), `${endpoint.path} missing from docs/PREVIEW_API.md`);
});

const manifestPaths = manifest.endpoints.map((endpoint) => endpoint.path).sort();
assertSameSet(extractServerApiPaths(), manifestPaths, "preview server routes and API manifest differ");

extractClientApiPaths().forEach((clientPath) => {
  assert.ok(
    manifestPaths.includes(clientPath),
    `${clientPath} is called by preview/app.js but missing from docs/preview-api.json`
  );
  assert.ok(markdown.includes(clientPath), `${clientPath} is called by preview/app.js but missing from PREVIEW_API.md`);
});

const statefulEndpoints = manifest.endpoints.filter((endpoint) => endpoint.stateChange === "write");
assert.ok(statefulEndpoints.length >= 10, "preview API should expose enough write actions to keep pages dynamic");
assert.ok(dynamicAudit.includes("当前项目不是静态页面集合"), "dynamic interaction audit conclusion is missing");
assert.ok(dynamicAudit.includes("npm run test:interaction"), "dynamic interaction audit must keep the interaction check command");
assert.ok(usage.includes("页面验收口径：不能只静态展示数据"), "usage guide must state the non-static page acceptance rule");
assert.ok(markdown.includes("不是正式微信云端 API"), "API docs must state the local-only boundary");
assert.ok(handoff.includes("页面不能只静态展示数据"), "handoff must preserve the non-static page rule");
assert.ok(handoff.includes("给下一位前端的最短提示词"), "handoff must include a reusable prompt for the next frontend pass");
["花盆", "小花", "记录", "花园", "我的"].forEach((pageName) => {
  assert.ok(handoff.includes(`### ${pageName}`), `handoff is missing ${pageName} page requirements`);
});
["/api/health", "/api/state", "/api/entry", "/api/history", "/api/publish", "/api/settings", "/api/backup/import"].forEach((apiPath) => {
  assert.ok(handoff.includes(apiPath), `handoff is missing ${apiPath}`);
});
assert.ok(packageJson.scripts["test:api"].includes("tests/api-doc-smoke.js"));
assert.ok(packageJson.scripts["test:api"].includes("tests/openapi-smoke.js"));
assert.ok(packageJson.scripts["test:api"].includes("tests/api-contract-smoke.js"));
assert.ok(packageJson.scripts["test:api"].includes("tests/api-client-smoke.js"));
assert.ok(packageJson.scripts["test:api"].includes("tests/api-types-smoke.js"));
assert.strictEqual(packageJson.scripts["test:api-doc"], "node tests/api-doc-smoke.js");
assert.strictEqual(packageJson.scripts["test:openapi"], "node tests/openapi-smoke.js");
assert.strictEqual(packageJson.scripts["test:api-contract"], "node tests/api-contract-smoke.js");
assert.strictEqual(packageJson.scripts["test:api-client"], "node tests/api-client-smoke.js");
assert.strictEqual(packageJson.scripts["test:api-types"], "node tests/api-types-smoke.js");
assert.ok(packageJson.scripts.test.includes("tests/api-doc-smoke.js"), "npm test must include API doc smoke");
assert.ok(packageJson.scripts.test.includes("tests/openapi-smoke.js"), "npm test must include OpenAPI smoke");
assert.ok(packageJson.scripts.test.includes("tests/api-contract-smoke.js"), "npm test must include API contract smoke");
assert.ok(packageJson.scripts.test.includes("tests/api-client-smoke.js"), "npm test must include API client smoke");
assert.ok(packageJson.scripts.test.includes("tests/api-types-smoke.js"), "npm test must include API types smoke");

console.log("api doc smoke ok");
