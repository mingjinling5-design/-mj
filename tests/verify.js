const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function run(command, args) {
  const printable = [command].concat(args).join(" ");
  console.log(`\n> ${printable}`);
  const result = process.platform === "win32"
    ? childProcess.spawnSync(`"${command}" ${args.join(" ")}`, {
      cwd: root,
      stdio: "inherit",
      shell: true
    })
    : childProcess.spawnSync(command, args, {
      cwd: root,
      stdio: "inherit"
    });
  if (result.error) {
    throw result.error;
  }
  assert.strictEqual(result.status, 0, `${command} ${args.join(" ")} failed`);
}

function walk(target, files) {
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    files.push(target);
    return files;
  }

  fs.readdirSync(target, { withFileTypes: true }).forEach((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return;
    walk(path.join(target, entry.name), files);
  });
  return files;
}

function collectTargets(targets, predicate) {
  return targets.flatMap((target) => {
    const absolute = path.join(root, target);
    if (!fs.existsSync(absolute)) return [];
    return walk(absolute, []).filter(predicate);
  });
}

function relative(file) {
  return path.relative(root, file).replace(/\\/g, "/");
}

function checkJavaScriptSyntax() {
  const files = collectTargets([
    "app.js",
    "components",
    "pages",
    "preview",
    "services",
    "tests",
    "utils"
  ], (file) => file.endsWith(".js"));

  files.forEach((file) => {
    const result = childProcess.spawnSync(process.execPath, ["--check", file], {
      cwd: root,
      encoding: "utf8"
    });
    assert.strictEqual(
      result.status,
      0,
      `${relative(file)} failed node --check\n${result.stderr || result.stdout}`
    );
  });
  console.log(`js syntax ok (${files.length} files)`);
}

function scanMarkers() {
  const allowedExtensions = new Set([
    ".css",
    ".html",
    ".js",
    ".json",
    ".md",
    ".wxml",
    ".wxss"
  ]);
  const markerParts = [
    ["TO", "DO"],
    ["FIX", "ME"],
    ["de", "bug", "ger"],
    ["<<<<<", "<<"],
    ["====", "==="],
    [">>>>", ">>"]
  ];
  const markers = markerParts.map((parts) => parts.join(""));
  const files = collectTargets([
    "app.js",
    "app.json",
    "app.wxss",
    "components",
    "DESIGN.md",
    "docs",
    "package.json",
    "pages",
    "preview",
    "PRODUCT.md",
    "project.config.json",
    "README.md",
    "services",
    "sitemap.json",
    "tests",
    "utils"
  ], (file) => {
    if (relative(file) === "preview/.state.json") return false;
    return allowedExtensions.has(path.extname(file));
  });

  const hits = [];
  files.forEach((file) => {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      const marker = markers.find((item) => line.includes(item));
      if (marker) hits.push(`${relative(file)}:${index + 1}: ${marker}`);
    });
  });

  assert.strictEqual(hits.length, 0, `marker scan failed:\n${hits.join("\n")}`);
  console.log(`marker scan ok (${files.length} files)`);
}

// 直接用当前 node 可执行文件跑测试，不再依赖 npm 在 PATH 上。
run(process.execPath, ["tests/run-all.js"]);
run(process.execPath, ["tests/preview-ui-smoke.js"]);
checkJavaScriptSyntax();
scanMarkers();
console.log("\nverify ok");
