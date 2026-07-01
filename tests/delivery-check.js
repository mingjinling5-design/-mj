const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const root = path.resolve(__dirname, "..");
const screenshotDir = process.env.DELIVERY_SCREENSHOT_DIR
  ? path.resolve(process.env.DELIVERY_SCREENSHOT_DIR)
  : path.join(root, "preview-screenshots");
const previewUrl = process.env.DELIVERY_PREVIEW_URL || "http://localhost:4173/api/state";
const healthUrl = process.env.DELIVERY_HEALTH_URL || "http://localhost:4173/api/health";
const requiredScreenshots = [
  "desktop-empty-home.png",
  "mobile-empty-home.png",
  "desktop-home-after-entry.png",
  "desktop-plant.png",
  "desktop-history.png",
  "desktop-garden.png",
  "desktop-profile.png",
  "mobile-profile.png"
];

function runNodeScript(script, options) {
  const startedAt = Date.now();
  const result = childProcess.spawnSync(process.execPath, [script], {
    cwd: root,
    env: Object.assign({}, process.env, options && options.env ? options.env : {}),
    encoding: "utf8"
  });
  return {
    command: `node ${script}`,
    ok: result.status === 0,
    status: result.status,
    durationMs: Date.now() - startedAt,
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

function checkScreenshots(startedAt) {
  const items = requiredScreenshots.map((name) => {
    const file = path.join(screenshotDir, name);
    if (!fs.existsSync(file)) {
      return { name, exists: false, ok: false, size: 0, fresh: false, path: file };
    }
    const stat = fs.statSync(file);
    return {
      name,
      exists: true,
      ok: stat.size > 20000 && stat.mtimeMs >= startedAt - 2000,
      size: stat.size,
      fresh: stat.mtimeMs >= startedAt - 2000,
      modifiedAt: stat.mtime.toISOString(),
      path: file
    };
  });
  return {
    dir: screenshotDir,
    ok: items.every((item) => item.ok),
    count: items.length,
    items
  };
}

function fetchPreviewState(url) {
  return new Promise((resolve) => {
    const request = http.get(url, { timeout: 3000 }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => {
        try {
          const data = JSON.parse(body);
          resolve({
            ok: response.statusCode >= 200 && response.statusCode < 300 && data.ok === true,
            statusCode: response.statusCode,
            url,
            title: data.snapshot && data.snapshot.runtime ? data.snapshot.runtime.title : "",
            version: data.snapshot ? data.snapshot.version : "",
            entries: data.snapshot && Array.isArray(data.snapshot.entries) ? data.snapshot.entries.length : 0,
            plantState: data.snapshot && data.snapshot.plant && data.snapshot.plant.state
              ? data.snapshot.plant.state.label
              : ""
          });
        } catch (error) {
          resolve({ ok: false, statusCode: response.statusCode, url, error: error.message });
        }
      });
    });
    request.on("timeout", () => {
      request.destroy(new Error("preview request timed out"));
    });
    request.on("error", (error) => {
      resolve({ ok: false, url, error: error.message });
    });
  });
}

function fetchPreviewHealth(url) {
  return new Promise((resolve) => {
    const request = http.get(url, { timeout: 3000 }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
      });
      response.on("end", () => {
        try {
          const data = JSON.parse(body);
          resolve({
            ok: response.statusCode >= 200 && response.statusCode < 300 && data.ok === true,
            statusCode: response.statusCode,
            url,
            service: data.service || "",
            version: data.version || "",
            scope: data.scope || "",
            localOnly: data.localOnly === true,
            formalWechatReady: data.formalWechatReady === true,
            counts: data.counts || {}
          });
        } catch (error) {
          resolve({ ok: false, statusCode: response.statusCode, url, error: error.message });
        }
      });
    });
    request.on("timeout", () => {
      request.destroy(new Error("preview health request timed out"));
    });
    request.on("error", (error) => {
      resolve({ ok: false, url, error: error.message });
    });
  });
}

async function main() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const startedAt = Date.now();

  const verify = runNodeScript("tests/verify.js", {
    env: {
      PREVIEW_UI_SCREENSHOT_DIR: screenshotDir
    }
  });
  assert.ok(verify.ok, `local verify failed\n${verify.stdout}\n${verify.stderr}`);

  const screenshots = checkScreenshots(startedAt);
  assert.ok(
    screenshots.ok,
    `delivery screenshots missing or stale: ${
      screenshots.items.filter((item) => !item.ok).map((item) => item.name).join(", ")
    }`
  );

  const wechatRun = runNodeScript("tests/wechat-preflight.js");
  assert.ok(wechatRun.ok, `wechat preflight failed\n${wechatRun.stdout}\n${wechatRun.stderr}`);
  const wechat = extractJson(wechatRun.stdout);
  assert.ok(wechat && wechat.ok, "wechat preflight should emit a valid ok report");

  const health = await fetchPreviewHealth(healthUrl);
  assert.ok(health.ok, `live browser preview health is not reachable at ${healthUrl}`);
  assert.strictEqual(health.localOnly, true, "health endpoint must report local-only boundary");
  assert.strictEqual(health.formalWechatReady, false, "health endpoint must not claim formal WeChat readiness");

  const preview = await fetchPreviewState(previewUrl);
  assert.ok(preview.ok, `live browser preview is not reachable at ${previewUrl}`);

  const report = {
    ok: true,
    generatedAt: new Date().toISOString(),
    projectRoot: root,
    localPrototypeReady: true,
    formalWechatReady: wechat.status === "cli_found" && !wechat.projectConfig.isTouristAppId,
    verification: {
      command: verify.command,
      durationMs: verify.durationMs,
      status: "passed"
    },
    screenshots,
    health,
    preview,
    wechat,
    nextSteps: wechat.status === "cli_missing" || wechat.projectConfig.isTouristAppId
      ? [
        "Current local prototype is runnable and screenshot-verified.",
        "Formal WeChat readiness still needs WeChat DevTools CLI, real AppID, cloud envId, template IDs, and content safety config.",
        "Keep using npm run verify and npm run check:delivery before internal testing."
      ]
      : [
        "Run an actual WeChat DevTools compile and phone preview.",
        "Verify cloud login, content safety, subscription message, share, canvas poster, and save-album flows before calling the online version complete."
      ]
  };

  console.log(JSON.stringify(report, null, 2));
  console.log("delivery check ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
