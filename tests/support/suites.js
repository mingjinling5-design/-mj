// 唯一的测试组清单：run-all.js 和各种 smoke 契约测试都读这里，
// 避免"package.json 里一条清单、文档里一条清单"的漂移。
const SUITES = [
  { name: "core", script: "tests/smoke.js" },
  { name: "preview", script: "tests/preview-smoke.js" },
  { name: "static", script: "tests/static-smoke.js" },
  { name: "interaction", script: "tests/interaction-smoke.js" },
  { name: "api-doc", script: "tests/api-doc-smoke.js" },
  { name: "openapi", script: "tests/openapi-smoke.js" },
  { name: "api-contract", script: "tests/api-contract-smoke.js" },
  { name: "api-client", script: "tests/api-client-smoke.js" },
  { name: "api-types", script: "tests/api-types-smoke.js" },
  { name: "data-map", script: "tests/data-map-smoke.js" },
  { name: "internal-guide", script: "tests/internal-guide-smoke.js" },
  { name: "status", script: "tests/status-smoke.js" },
  { name: "perf", script: "tests/plant-perf.js" }
];

const UI_SUITES = [{ name: "ui", script: "tests/preview-ui-smoke.js" }];

function hasSuite(script) {
  return SUITES.concat(UI_SUITES).some((suite) => suite.script === script);
}

module.exports = { SUITES, UI_SUITES, hasSuite };
