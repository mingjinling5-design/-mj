const childProcess = require("child_process");
const path = require("path");

const { SUITES, UI_SUITES } = require("./support/suites");

const root = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const options = { only: null, withUi: false, list: false };

  argv.forEach((arg) => {
    if (arg === "--with-ui") options.withUi = true;
    else if (arg === "--list") options.list = true;
    else if (arg.startsWith("--only=")) {
      options.only = arg
        .slice("--only=".length)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  });

  return options;
}

function selectSuites(options) {
  let suites = options.withUi ? SUITES.concat(UI_SUITES) : SUITES;
  if (!options.only) return suites;

  const unknown = options.only.filter(
    (name) => !suites.some((suite) => suite.name === name)
  );
  if (unknown.length) {
    throw new Error(`未知的测试组：${unknown.join(", ")}`);
  }

  return suites.filter((suite) => options.only.includes(suite.name));
}

function formatMs(ms) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

function runSuite(suite) {
  const startedAt = Date.now();
  const result = childProcess.spawnSync(process.execPath, [suite.script], {
    cwd: root,
    stdio: "inherit"
  });

  const duration = Date.now() - startedAt;

  if (result.error) {
    return { suite, ok: false, duration, reason: result.error.message };
  }

  if (result.status !== 0) {
    return { suite, ok: false, duration, reason: `exit ${result.status}` };
  }

  return { suite, ok: true, duration };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const suites = selectSuites(options);

  if (options.list) {
    suites.forEach((suite) => console.log(`${suite.name}\t${suite.script}`));
    return;
  }

  console.log(`运行 ${suites.length} 组测试（node ${process.version}）\n`);

  const results = [];
  suites.forEach((suite, index) => {
    console.log(`[${index + 1}/${suites.length}] ${suite.name} -> ${suite.script}`);
    const result = runSuite(suite);
    results.push(result);
    console.log(
      result.ok
        ? `[ok] ${suite.name} (${formatMs(result.duration)})\n`
        : `[fail] ${suite.name} (${formatMs(result.duration)}, ${result.reason})\n`
    );
  });

  const failed = results.filter((result) => !result.ok);
  const totalMs = results.reduce((sum, result) => sum + result.duration, 0);

  console.log("----------------------------------------");
  results.forEach((result) => {
    console.log(
      `${result.ok ? "ok  " : "FAIL"}  ${result.suite.name.padEnd(16)} ${formatMs(result.duration)}`
    );
  });
  console.log("----------------------------------------");
  console.log(
    `${results.length - failed.length}/${results.length} 通过，总耗时 ${formatMs(totalMs)}`
  );

  if (failed.length) {
    console.error(`\n失败的测试组：${failed.map((result) => result.suite.name).join(", ")}`);
    process.exitCode = 1;
  }
}

main();
