const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { hasSuite } = require("./support/suites");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function extractEndpointKeysFromClient() {
  const content = read("preview/api-client.js");
  const block = content.match(/const endpoints = \{([\s\S]*?)\n  \};/);
  assert.ok(block, "api-client.js should declare endpoints");
  const keys = [];
  const pattern = /^\s{4}([A-Za-z][A-Za-z0-9]*):\s*"\/api\//gm;
  let match;
  while ((match = pattern.exec(block[1]))) keys.push(match[1]);
  return keys.sort();
}

function extractEndpointKeysFromTypes() {
  const content = read("preview/api-client.d.ts");
  const block = content.match(/type EndpointKey =([\s\S]*?);/);
  assert.ok(block, "api-client.d.ts should declare EndpointKey");
  const keys = [];
  const pattern = /\|\s*"([^"]+)"/g;
  let match;
  while ((match = pattern.exec(block[1]))) keys.push(match[1]);
  return keys.sort();
}

function extractApiPathsFromManifest() {
  const manifest = JSON.parse(read("docs/preview-api.json"));
  return manifest.endpoints.map((endpoint) => endpoint.path).sort();
}

function extractApiPathsFromTypes() {
  const content = read("preview/api-client.d.ts");
  const block = content.match(/type ApiPath =([\s\S]*?);/);
  assert.ok(block, "api-client.d.ts should declare ApiPath");
  const paths = [];
  const pattern = /\|\s*"([^"]+)"/g;
  let match;
  while ((match = pattern.exec(block[1]))) paths.push(match[1]);
  return paths.sort();
}

const typeFile = read("preview/api-client.d.ts");
const packageJson = JSON.parse(read("package.json"));

assert.deepStrictEqual(extractEndpointKeysFromTypes(), extractEndpointKeysFromClient());
assert.deepStrictEqual(extractApiPathsFromTypes(), extractApiPathsFromManifest());

[
  "DailyBloomPreview.Client",
  "HealthResponse",
  "SnapshotResponse",
  "RequestResult",
  "getHealth",
  "getState",
  "getFeedback",
  "submitFeedback",
  "exportFeedback",
  "saveEntry",
  "getHistory",
  "updateSettings",
  "Window",
  "export as namespace DailyBloomApi"
].forEach((token) => {
  assert.ok(typeFile.includes(token), `api-client.d.ts is missing ${token}`);
});

assert.strictEqual(packageJson.scripts["test:api-types"], "node tests/api-types-smoke.js");
assert.ok(packageJson.scripts["test:api"].includes("tests/api-types-smoke.js"));
assert.ok(hasSuite("tests/api-types-smoke.js"));

["README.md", "docs/PREVIEW_API.md", "docs/USAGE.md", "docs/FRONTEND_HANDOFF.md"].forEach((file) => {
  assert.ok(read(file).includes("preview/api-client.d.ts"), `${file} should mention preview/api-client.d.ts`);
});

console.log("api types smoke ok");
