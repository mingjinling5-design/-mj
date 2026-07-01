const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function unique(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

function existingFile(candidate) {
  if (!candidate) return "";
  try {
    const stat = fs.statSync(candidate);
    return stat.isFile() ? candidate : "";
  } catch (error) {
    return "";
  }
}

function findCliCandidates() {
  const envCandidates = [
    process.env.WECHAT_DEVTOOLS_CLI,
    process.env.WECHAT_IDE_CLI,
    process.env.WX_DEVTOOLS_CLI
  ];

  const commonBases = unique([
    process.env.ProgramFiles,
    process.env["ProgramFiles(x86)"],
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs"),
    process.env.LOCALAPPDATA,
    process.env.APPDATA,
    os.homedir() && path.join(os.homedir(), "AppData", "Local", "Programs")
  ]);

  const commonRelativeCliPaths = [
    ["Tencent", "微信开发者工具", "cli.bat"],
    ["Tencent", "微信web开发者工具", "cli.bat"],
    ["微信开发者工具", "cli.bat"],
    ["微信web开发者工具", "cli.bat"],
    ["wechat-devtools", "cli.bat"],
    ["WeChat DevTools", "cli.bat"]
  ];

  const commonCandidates = commonBases.flatMap((base) => (
    commonRelativeCliPaths.map((parts) => path.join(base, ...parts))
  ));

  return unique(envCandidates.concat(commonCandidates))
    .map((candidate) => ({
      path: candidate,
      exists: Boolean(existingFile(candidate)),
      source: envCandidates.includes(candidate) ? "env" : "common-path"
    }));
}

function validateProjectConfig(config) {
  const checks = [];
  checks.push({
    key: "compileType",
    ok: config.compileType === "miniprogram",
    value: config.compileType,
    expect: "miniprogram"
  });
  checks.push({
    key: "miniprogramRoot",
    ok: config.miniprogramRoot === "./" || config.miniprogramRoot === ".",
    value: config.miniprogramRoot,
    expect: "./"
  });
  checks.push({
    key: "appid",
    ok: typeof config.appid === "string" && config.appid.trim().length > 0,
    value: config.appid || "",
    expect: "touristappid or real AppID"
  });
  checks.push({
    key: "projectname",
    ok: typeof config.projectname === "string" && config.projectname.trim().length > 0,
    value: config.projectname || "",
    expect: "non-empty"
  });
  return checks;
}

function main() {
  const config = readJson("project.config.json");
  const app = readJson("app.json");
  const cliCandidates = findCliCandidates();
  const foundCli = cliCandidates.find((candidate) => candidate.exists);
  const configChecks = validateProjectConfig(config);

  assert.ok(Array.isArray(app.pages) && app.pages.length > 0, "app.json must declare pages");
  assert.ok(Array.isArray(app.tabBar && app.tabBar.list), "app.json must declare tabBar.list");
  assert.ok(configChecks.every((item) => item.ok), `project.config.json check failed: ${
    configChecks.filter((item) => !item.ok).map((item) => item.key).join(", ")
  }`);

  const report = {
    ok: true,
    status: foundCli ? "cli_found" : "cli_missing",
    projectRoot: root,
    projectConfig: {
      appid: config.appid,
      compileType: config.compileType,
      miniprogramRoot: config.miniprogramRoot,
      projectname: config.projectname,
      isTouristAppId: config.appid === "touristappid"
    },
    app: {
      pages: app.pages.length,
      tabs: app.tabBar.list.length
    },
    cli: {
      found: Boolean(foundCli),
      path: foundCli ? foundCli.path : "",
      checked: cliCandidates.length,
      envHint: "Set WECHAT_DEVTOOLS_CLI to the full cli.bat path if DevTools is installed elsewhere."
    },
    nextSteps: foundCli
      ? [
        "Open WeChat DevTools and import this project root.",
        "Use the detected CLI only after confirming the local DevTools command syntax in the installed version.",
        "Run a real compile and phone preview before calling the mini program runtime verified."
      ]
      : [
        "Install WeChat DevTools or set WECHAT_DEVTOOLS_CLI to the full cli.bat path.",
        "Import this project root manually in WeChat DevTools for compile checks.",
        "Use a real AppID, cloud envId, template IDs, and content safety config before verifying formal cloud features."
      ]
  };

  console.log(JSON.stringify(report, null, 2));
}

main();
