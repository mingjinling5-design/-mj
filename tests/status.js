const childProcess = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const root = path.resolve(__dirname, "..");
const healthUrl = process.env.STATUS_HEALTH_URL || "http://localhost:4173/api/health";

const requiredDocs = [
  "README.md",
  "PRODUCT.md",
  "DESIGN.md",
  "docs/PREVIEW_API.md",
  "docs/preview-openapi.json",
  "docs/USAGE.md",
  "docs/FRONTEND_HANDOFF.md",
  "docs/FRONTEND_DATA_MAP.md",
  "docs/INTERNAL_TESTING_GUIDE.md",
  "docs/COMPLETION_AUDIT.md",
  "docs/TEST_PLAN.md"
];

const requiredScripts = [
  "preview",
  "start",
  "status",
  "test",
  "test:api",
  "test:data-map",
  "test:internal-guide",
  "verify",
  "verify:wechat",
  "check:delivery"
];

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function runNodeScript(script) {
  const result = childProcess.spawnSync(process.execPath, [script], {
    cwd: root,
    encoding: "utf8"
  });
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: result.stdout || "",
    stderr: result.stderr || "",
    error: result.error ? result.error.message : ""
  };
}

function extractJson(output) {
  const start = output.indexOf("{");
  const end = output.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  return JSON.parse(output.slice(start, end + 1));
}

function checkDocs() {
  const items = requiredDocs.map((relativePath) => {
    const absolutePath = path.join(root, relativePath);
    const exists = fs.existsSync(absolutePath);
    return {
      path: relativePath,
      exists,
      size: exists ? fs.statSync(absolutePath).size : 0
    };
  });
  return {
    ok: items.every((item) => item.exists && item.size > 0),
    missing: items.filter((item) => !item.exists || item.size <= 0).map((item) => item.path),
    items
  };
}

function checkScripts() {
  const packageJson = readJson("package.json");
  const scripts = packageJson.scripts || {};
  const items = requiredScripts.map((name) => ({
    name,
    exists: typeof scripts[name] === "string" && scripts[name].length > 0,
    command: scripts[name] || ""
  }));
  return {
    ok: items.every((item) => item.exists),
    missing: items.filter((item) => !item.exists).map((item) => item.name),
    items
  };
}

function fetchHealth(url) {
  return new Promise((resolve) => {
    const request = http.get(url, { timeout: 1500 }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => {
        try {
          const data = JSON.parse(body);
          resolve({
            online: response.statusCode >= 200 && response.statusCode < 300 && data.ok === true,
            statusCode: response.statusCode,
            url,
            service: data.service || "",
            version: data.version || "",
            scope: data.scope || "",
            localOnly: data.localOnly === true,
            formalWechatReady: data.formalWechatReady === true,
            counts: data.counts || {},
            boundary: data.boundary || ""
          });
        } catch (error) {
          resolve({ online: false, statusCode: response.statusCode, url, error: error.message });
        }
      });
    });
    request.on("timeout", () => {
      request.destroy(new Error("preview health request timed out"));
    });
    request.on("error", (error) => {
      resolve({ online: false, url, error: error.message });
    });
  });
}

async function main() {
  const docs = checkDocs();
  const scripts = checkScripts();
  const health = await fetchHealth(healthUrl);
  const wechatRun = runNodeScript("tests/wechat-preflight.js");
  const wechat = wechatRun.ok ? extractJson(wechatRun.stdout) : null;
  const wechatOk = Boolean(wechat && wechat.ok);
  const formalWechatReady = Boolean(
    wechatOk &&
    wechat.status === "cli_found" &&
    wechat.projectConfig &&
    !wechat.projectConfig.isTouristAppId
  );

  const report = {
    ok: docs.ok && scripts.ok && wechatOk,
    generatedAt: new Date().toISOString(),
    projectRoot: root,
    docs,
    scripts,
    preview: {
      health,
      online: health.online === true,
      localPrototypeReady: health.online === true && health.localOnly === true && health.formalWechatReady === false,
      nextStep: health.online
        ? "Open http://localhost:4173 or run npm run check:delivery before sharing."
        : "Run npm run preview, then open http://localhost:4173."
    },
    wechat: wechat || {
      ok: false,
      status: "preflight_failed",
      error: wechatRun.error || wechatRun.stderr || "Unable to run tests/wechat-preflight.js"
    },
    formalWechatReady,
    recommendedCommands: [
      "npm run preview",
      "npm run status",
      "npm test",
      "npm run verify",
      "npm run check:delivery",
      "npm run verify:wechat"
    ],
    boundary: "Status is a lightweight local report. It does not replace npm run verify, npm run check:delivery, WeChat DevTools compile, phone preview, cloud integration, official content safety, subscription message, system share, canvas poster, save-album, or real AI verification."
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
