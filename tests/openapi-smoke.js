const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { hasSuite } = require("./support/suites");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

const manifest = JSON.parse(read("docs/preview-api.json"));
const openapi = JSON.parse(read("docs/preview-openapi.json"));
const packageJson = JSON.parse(read("package.json"));

assert.strictEqual(manifest.openapi, "docs/preview-openapi.json");
assert.strictEqual(openapi.openapi, "3.0.3");
assert.strictEqual(openapi.info.version, manifest.version);
assert.strictEqual(openapi.servers[0].url, manifest.baseUrl);
assert.strictEqual(openapi["x-scope"], manifest.scope);
assert.strictEqual(openapi["x-local-only"], true);
assert.ok(openapi["x-boundary"].includes("local browser preview"));
assert.ok(openapi.info.description.includes("not a production WeChat cloud API"));

const manifestPaths = manifest.endpoints.map((endpoint) => endpoint.path).sort();
const openapiPaths = Object.keys(openapi.paths).sort();
assert.deepStrictEqual(openapiPaths, manifestPaths, "OpenAPI paths must match preview-api.json");

manifest.endpoints.forEach((endpoint) => {
  const pathItem = openapi.paths[endpoint.path];
  assert.ok(pathItem, `OpenAPI missing ${endpoint.path}`);
  const method = endpoint.method.toLowerCase();
  const operation = pathItem[method];
  assert.ok(operation, `OpenAPI missing ${endpoint.method} ${endpoint.path}`);
  assert.strictEqual(operation.summary, endpoint.summary);
  assert.ok((operation.tags || []).includes(endpoint.category), `${endpoint.path} missing category tag`);
  assert.strictEqual(operation["x-stateChange"], endpoint.stateChange);
  assert.ok(operation.operationId, `${endpoint.path} missing operationId`);
  assert.ok(operation.responses && operation.responses["200"], `${endpoint.path} missing 200 response`);
  if (endpoint.method === "POST") {
    assert.ok(operation.requestBody, `${endpoint.path} missing requestBody`);
  }
});

[
  "GenericObject",
  "HealthResponse",
  "SnapshotResponse",
  "BackupResponse",
  "PreviewResponse",
  "HistoryResponse",
  "FeedbackResponse",
  "FeedbackExportResponse",
  "FeedbackSnapshotResponse",
  "ErrorResponse"
].forEach((schemaName) => {
  assert.ok(openapi.components.schemas[schemaName], `OpenAPI missing schema ${schemaName}`);
});

assert.strictEqual(packageJson.scripts["test:openapi"], "node tests/openapi-smoke.js");
assert.ok(packageJson.scripts["test:api"].includes("tests/openapi-smoke.js"));
assert.ok(hasSuite("tests/openapi-smoke.js"));

["README.md", "docs/PREVIEW_API.md", "docs/USAGE.md", "docs/FRONTEND_HANDOFF.md"].forEach((file) => {
  assert.ok(read(file).includes("docs/preview-openapi.json"), `${file} should mention docs/preview-openapi.json`);
});

console.log("openapi smoke ok");
