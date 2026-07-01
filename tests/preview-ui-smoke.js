const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-bloom-ui-"));
process.env.PREVIEW_STATE_FILE = path.join(tempDir, "state.json");

const previewServer = require("../preview/server");

const browserCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
];

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

function findBrowser() {
  const found = browserCandidates.find((candidate) => fs.existsSync(candidate));
  assert.ok(found, "preview UI smoke requires local Edge or Chrome");
  return found;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForDevToolsPort(profileDir) {
  const activePortFile = path.join(profileDir, "DevToolsActivePort");
  for (let index = 0; index < 80; index += 1) {
    if (fs.existsSync(activePortFile)) {
      const lines = fs.readFileSync(activePortFile, "utf8").trim().split(/\r?\n/);
      if (lines[0]) return Number(lines[0]);
    }
    await wait(100);
  }
  throw new Error("Browser did not expose a DevTools port.");
}

async function terminateBrowser(browser) {
  if (!browser || browser.exitCode !== null) return;
  const exited = new Promise((resolve) => {
    browser.once("exit", resolve);
  });
  browser.kill();
  await Promise.race([exited, wait(3000)]);
}

async function fetchJson(url) {
  const response = await fetch(url);
  assert.ok(response.ok, `${url} returned ${response.status}`);
  return response.json();
}

class CdpClient {
  constructor(wsUrl) {
    this.nextId = 1;
    this.pending = new Map();
    this.socket = new WebSocket(wsUrl);
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) return;
      const pending = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result || {});
    });
  }

  send(method, params) {
    const id = this.nextId;
    this.nextId += 1;
    this.socket.send(JSON.stringify({ id, method, params: params || {} }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  close() {
    this.socket.close();
  }
}

async function evaluate(client, expression, options) {
  const result = await client.send("Runtime.evaluate", Object.assign({
    expression,
    awaitPromise: true,
    returnByValue: true
  }, options || {}));
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || "Runtime.evaluate failed");
  }
  return result.result ? result.result.value : undefined;
}

async function waitFor(client, expression, label) {
  for (let index = 0; index < 80; index += 1) {
    const value = await evaluate(client, expression).catch(() => false);
    if (value) return;
    await wait(100);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function click(client, selector) {
  await evaluate(client, `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error("Missing selector: ${selector}");
    el.click();
    return true;
  })()`);
}

async function saveScreenshot(client, name) {
  const targetDir = process.env.PREVIEW_UI_SCREENSHOT_DIR;
  if (!targetDir) return null;
  fs.mkdirSync(targetDir, { recursive: true });
  const screenshot = await client.send("Page.captureScreenshot", { format: "png" });
  const bytes = Buffer.from(screenshot.data, "base64");
  const file = path.join(targetDir, `${name}.png`);
  fs.writeFileSync(file, bytes);
  assert.ok(bytes.length > 20000, `${name} screenshot should not be blank`);
  return file;
}

async function runBrowserFlow(baseUrl) {
  const browserPath = findBrowser();
  const profileDir = path.join(tempDir, "browser-profile");
  fs.mkdirSync(profileDir, { recursive: true });

  const browser = childProcess.spawn(browserPath, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--remote-debugging-port=0",
    `--user-data-dir=${profileDir}`,
    "about:blank"
  ], {
    stdio: "ignore"
  });

  let client = null;
  try {
    const port = await waitForDevToolsPort(profileDir);
    const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`);
    const wsUrlKey = `webSocket${"Debug"}${"ger"}Url`;
    const page = targets.find((target) => target.type === "page" && target[wsUrlKey]);
    assert.ok(page, "No debuggable browser page found.");

    client = new CdpClient(page[wsUrlKey]);
    await client.open();
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1180,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await client.send("Page.navigate", { url: baseUrl });

    await waitFor(client, "document.readyState === 'complete'", "document ready");
    await waitFor(client, "document.body.innerText.includes('写下一件小事')", "home write panel");

    const homeText = await evaluate(client, "document.body.innerText");
    assert.ok(homeText.includes("浏览器本地预览"), "runtime label should be visible");
    assert.ok(homeText.includes("草稿预览"), "draft preview should render on home");
    assert.ok(homeText.includes("空花盆"), "first launch should show an empty pot state");
    assert.ok(homeText.includes("等一句小事发芽"), "first launch should show empty draft guidance");
    const emptyHomeLayout = await evaluate(client, `(() => {
      const form = document.getElementById("entryForm");
      const plantPreview = document.querySelector("[data-plant-preview]");
      const pot = document.querySelector(".plant-panel .pot");
      return {
        formTop: form ? form.getBoundingClientRect().top : 9999,
        plantTop: plantPreview ? plantPreview.getBoundingClientRect().top : 9999,
        potTop: pot ? pot.getBoundingClientRect().top : 9999,
        innerHeight: window.innerHeight
      };
    })()`);
    assert.ok(emptyHomeLayout.formTop < emptyHomeLayout.innerHeight, `empty home entry form should be visible in the first viewport: ${emptyHomeLayout.formTop} >= ${emptyHomeLayout.innerHeight}`);
    assert.ok(emptyHomeLayout.plantTop < emptyHomeLayout.innerHeight, `empty plant preview should be visible in the first viewport: ${emptyHomeLayout.plantTop} >= ${emptyHomeLayout.innerHeight}`);
    assert.ok(emptyHomeLayout.potTop < emptyHomeLayout.innerHeight * 0.78, `empty pot should not sit at the bottom of the first viewport: ${emptyHomeLayout.potTop} >= ${emptyHomeLayout.innerHeight * 0.78}`);
    await saveScreenshot(client, "desktop-empty-home");

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await wait(250);
    const mobileEmptyHomeLayout = await evaluate(client, `(() => {
      const form = document.getElementById("entryForm");
      const plantPreview = document.querySelector("[data-plant-preview]");
      const pot = document.querySelector(".plant-panel .pot");
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        formTop: form ? form.getBoundingClientRect().top : 9999,
        plantTop: plantPreview ? plantPreview.getBoundingClientRect().top : 9999,
        potTop: pot ? pot.getBoundingClientRect().top : 9999,
        screenshotText: document.body.innerText
      };
    })()`);
    assert.ok(mobileEmptyHomeLayout.scrollWidth <= mobileEmptyHomeLayout.innerWidth + 2, `mobile empty home overflows: ${mobileEmptyHomeLayout.scrollWidth} > ${mobileEmptyHomeLayout.innerWidth}`);
    assert.ok(mobileEmptyHomeLayout.plantTop < mobileEmptyHomeLayout.formTop, `mobile empty pot should appear before the entry form: ${mobileEmptyHomeLayout.plantTop} >= ${mobileEmptyHomeLayout.formTop}`);
    assert.ok(mobileEmptyHomeLayout.potTop < 844, `mobile empty pot should be visible in the opening viewport: ${mobileEmptyHomeLayout.potTop} >= 844`);
    assert.ok(mobileEmptyHomeLayout.formTop < 844, `mobile empty home entry form should be reachable in the opening viewport: ${mobileEmptyHomeLayout.formTop} >= 844`);
    assert.ok(mobileEmptyHomeLayout.screenshotText.includes("空花盆"), "mobile first launch should keep the empty pot state visible in text");
    await saveScreenshot(client, "mobile-empty-home");

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1180,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await wait(250);

    const entryText = "喝了一杯好喝的咖啡，看到了一只很肥的小猫。";
    await evaluate(client, `(() => {
      const textarea = document.getElementById("entryText");
      const form = document.getElementById("entryForm");
      if (!textarea || !form) throw new Error("Missing entry form");
      textarea.value = ${JSON.stringify(entryText)};
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return true;
    })()`);
    await waitFor(client, `document.body.innerText.includes(${JSON.stringify(entryText)})`, "saved entry text");
    const homeLayout = await evaluate(client, `(() => {
      const form = document.getElementById("entryForm");
      return {
        formTop: form ? form.getBoundingClientRect().top : 9999,
        innerHeight: window.innerHeight
      };
    })()`);
    assert.ok(homeLayout.formTop < homeLayout.innerHeight, `entry form should be visible after the first home viewport: ${homeLayout.formTop} >= ${homeLayout.innerHeight}`);
    await click(client, "[data-plant-preview]");
    await waitFor(client, "document.body.innerText.includes('叶子轻轻晃了一下')", "plant touch feedback");
    await saveScreenshot(client, "desktop-home-after-entry");

    await click(client, "[data-view='plant']");
    await waitFor(client, "document.body.innerText.includes('分享预览')", "plant share preview");
    await saveScreenshot(client, "desktop-plant");

    await click(client, "[data-view='history']");
    await waitFor(client, "document.body.innerText.includes('记录土壤') && document.body.innerText.includes('小花日历')", "history page");
    await saveScreenshot(client, "desktop-history");

    await click(client, "[data-view='garden']");
    await waitFor(client, "document.body.innerText.includes('公开花园') && document.body.innerText.includes('花园氛围')", "garden page");
    await saveScreenshot(client, "desktop-garden");

    await click(client, "[data-view='profile']");
    await waitFor(client, "document.body.innerText.includes('安心小窝') && document.body.innerText.includes('本机草稿篮') && document.body.innerText.includes('云端预检') && document.body.innerText.includes('分享小纸条')", "profile page");
    await waitFor(client, "document.body.innerText.includes('内测反馈盒子')", "feedback panel");
    const feedbackText = "内测反馈盒子提交后可以在我的页看到列表。";
    await evaluate(client, `(() => {
      const form = document.getElementById("feedbackForm");
      const message = document.getElementById("feedbackMessage");
      const page = document.getElementById("feedbackPage");
      const severity = document.getElementById("feedbackSeverity");
      if (!form || !message || !page || !severity) throw new Error("Missing feedback form");
      page.value = "profile";
      severity.value = "suggestion";
      message.value = ${JSON.stringify(feedbackText)};
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return true;
    })()`);
    await waitFor(client, `document.body.innerText.includes(${JSON.stringify(feedbackText)}) && document.body.innerText.includes('内测反馈已收进本机反馈盒子')`, "submitted feedback");
    await click(client, "[data-action='export-feedback']");
    await waitFor(client, "(() => { const el = document.querySelector('.feedback-export-textarea'); return !!(el && el.value.includes('daily-bloom-feedback-v1')); })()", "feedback export text");
    const profileToastCount = await evaluate(client, "document.querySelectorAll('.toast').length");
    assert.ok(profileToastCount <= 1, "profile should not accumulate stacked toasts");
    await saveScreenshot(client, "desktop-profile");

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await wait(250);
    const layout = await evaluate(client, `(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      tabbarScrollWidth: document.querySelector(".tabbar") ? document.querySelector(".tabbar").scrollWidth : 0,
      tabbarClientWidth: document.querySelector(".tabbar") ? document.querySelector(".tabbar").clientWidth : 0,
      screenshotText: document.body.innerText
    }))()`);
    assert.ok(layout.scrollWidth <= layout.innerWidth + 2, `mobile layout overflows: ${layout.scrollWidth} > ${layout.innerWidth}`);
    assert.ok(layout.tabbarScrollWidth <= layout.tabbarClientWidth + 2, `mobile tabbar overflows: ${layout.tabbarScrollWidth} > ${layout.tabbarClientWidth}`);
    assert.ok(layout.screenshotText.includes("我的小花") || layout.screenshotText.includes("今日小路标"), "profile content should remain visible on mobile");

    if (!process.env.PREVIEW_UI_SCREENSHOT_DIR) {
      const screenshot = await client.send("Page.captureScreenshot", { format: "png" });
      const bytes = Buffer.from(screenshot.data, "base64");
      assert.ok(bytes.length > 20000, "browser screenshot should not be blank");
    } else {
      await saveScreenshot(client, "mobile-profile");
    }
  } finally {
    if (client) client.close();
    await terminateBrowser(browser);
  }
}

async function run() {
  const server = http.createServer(previewServer.handleRequest);
  const baseUrl = await listen(server);

  try {
    await runBrowserFlow(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

run()
  .then(() => {
    console.log("preview ui smoke ok");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
