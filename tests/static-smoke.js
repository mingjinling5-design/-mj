const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function walk(dir, predicate, output) {
  const items = fs.readdirSync(dir, { withFileTypes: true });
  items.forEach((item) => {
    if (item.name === "node_modules" || item.name === ".git") return;
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      walk(fullPath, predicate, output);
      return;
    }
    if (predicate(fullPath)) output.push(fullPath);
  });
}

function getFiles(ext) {
  const files = [];
  walk(root, (file) => file.endsWith(ext), files);
  return files.sort();
}

function relative(file) {
  return path.relative(root, file).replace(/\\/g, "/");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function siblingFile(file, ext) {
  return file.slice(0, -path.extname(file).length) + ext;
}

function assertNoUnclosedComments(content, file, open, close) {
  let index = 0;
  while (index < content.length) {
    const start = content.indexOf(open, index);
    if (start < 0) return;
    const end = content.indexOf(close, start + open.length);
    assert.ok(end >= 0, `${relative(file)} has an unclosed comment`);
    index = end + close.length;
  }
}

function stripBlockComments(content) {
  return content.replace(/\/\*[\s\S]*?\*\//g, "");
}

function stripWxmlComments(content) {
  return content.replace(/<!--[\s\S]*?-->/g, "");
}

function assertBalancedMustache(content, file) {
  let depth = 0;
  for (let index = 0; index < content.length; index += 1) {
    const pair = content.slice(index, index + 2);
    if (pair === "{{") {
      depth += 1;
      index += 1;
    } else if (pair === "}}") {
      depth -= 1;
      assert.ok(depth >= 0, `${relative(file)} has an extra }}`);
      index += 1;
    }
  }
  assert.strictEqual(depth, 0, `${relative(file)} has an unclosed {{ expression`);
}

function assertBalancedCssBraces(content, file) {
  const source = stripBlockComments(content);
  const stack = [];
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") stack.push(index);
    if (char === "}") {
      assert.ok(stack.length, `${relative(file)} has an extra }`);
      stack.pop();
    }
  }
  assert.strictEqual(stack.length, 0, `${relative(file)} has an unclosed {`);
}

function assertWxmlTags(content, file) {
  assertNoUnclosedComments(content, file, "<!--", "-->");
  assertBalancedMustache(content, file);

  const source = stripWxmlComments(content).replace(/{{[\s\S]*?}}/g, "");
  const tagPattern = /<\s*(\/?)([A-Za-z][\w:-]*)([^>]*)>/g;
  const stack = [];
  let match;

  while ((match = tagPattern.exec(source))) {
    const raw = match[0];
    const closing = match[1] === "/";
    const name = match[2];
    const tail = match[3] || "";

    if (raw.startsWith("<!--")) continue;
    if (!closing && /\/\s*$/.test(tail)) continue;

    if (closing) {
      const last = stack.pop();
      assert.ok(last, `${relative(file)} closes </${name}> without an opening tag`);
      assert.strictEqual(last.name, name, `${relative(file)} closes </${name}> but expected </${last.name}>`);
      continue;
    }

    stack.push({ name, index: match.index });
  }

  assert.strictEqual(
    stack.length,
    0,
    `${relative(file)} has unclosed tag(s): ${stack.map((item) => `<${item.name}>`).join(", ")}`
  );
}

function assertJsonFiles() {
  getFiles(".json")
    .filter((file) => relative(file) !== "preview/.state.json")
    .forEach((file) => {
      readJson(file);
    });
}

function assertWxmlFiles() {
  getFiles(".wxml").forEach((file) => {
    assertWxmlTags(fs.readFileSync(file, "utf8"), file);
  });
}

function assertWxssFiles() {
  getFiles(".wxss").forEach((file) => {
    const content = fs.readFileSync(file, "utf8");
    assertNoUnclosedComments(content, file, "/*", "*/");
    assertBalancedCssBraces(content, file);
  });
}

function extractWxmlEventHandlers(content) {
  const handlers = [];
  const source = stripWxmlComments(content);
  const attrPattern = /\b(?:bind|catch|capture-bind|capture-catch|mut-bind)[\w:-]*\s*=\s*"([^"]*)"/g;
  let match;
  while ((match = attrPattern.exec(source))) {
    const handler = match[1].trim();
    if (!handler || handler.includes("{{")) continue;
    handlers.push(handler);
  }
  return Array.from(new Set(handlers)).sort();
}

function hasJsMethod(jsContent, methodName) {
  const name = escapeRegExp(methodName);
  const shorthand = new RegExp(`(?:^|[\\s,{])(?:async\\s+)?${name}\\s*\\(`, "m");
  const property = new RegExp(`(?:^|[\\s,{])${name}\\s*:`, "m");
  return shorthand.test(jsContent) || property.test(jsContent);
}

function assertWxmlHandlers() {
  getFiles(".wxml").forEach((file) => {
    const jsFile = siblingFile(file, ".js");
    const handlers = extractWxmlEventHandlers(fs.readFileSync(file, "utf8"));
    if (!handlers.length) return;
    assert.ok(fs.existsSync(jsFile), `${relative(file)} has event bindings but ${relative(jsFile)} is missing`);
    const jsContent = fs.readFileSync(jsFile, "utf8");
    handlers.forEach((handler) => {
      assert.ok(
        hasJsMethod(jsContent, handler),
        `${relative(file)} binds ${handler}, but ${relative(jsFile)} does not define it`
      );
    });
  });
}

function resolveComponentPath(ownerFile, componentPath) {
  const base = componentPath.startsWith("/")
    ? path.join(root, componentPath.slice(1))
    : path.resolve(path.dirname(ownerFile), componentPath);
  return `${base}.json`;
}

function extractCustomTags(content) {
  const tags = new Set();
  const source = stripWxmlComments(content).replace(/{{[\s\S]*?}}/g, "");
  const tagPattern = /<\s*\/?\s*([A-Za-z][\w:-]*)\b/g;
  let match;
  while ((match = tagPattern.exec(source))) {
    const name = match[1];
    if (name.includes("-")) tags.add(name);
  }
  return Array.from(tags).sort();
}

function assertUsingComponents() {
  getFiles(".json")
    .filter((file) => relative(file) !== "preview/.state.json")
    .forEach((file) => {
      const json = readJson(file);
      const usingComponents = json.usingComponents || {};
      Object.keys(usingComponents).forEach((name) => {
        const componentJson = resolveComponentPath(file, usingComponents[name]);
        assert.ok(
          fs.existsSync(componentJson),
          `${relative(file)} uses ${name}, but ${relative(componentJson)} is missing`
        );
      });

      const wxmlFile = siblingFile(file, ".wxml");
      if (!fs.existsSync(wxmlFile)) return;
      const customTags = extractCustomTags(fs.readFileSync(wxmlFile, "utf8"));
      customTags.forEach((tag) => {
        assert.ok(
          Object.prototype.hasOwnProperty.call(usingComponents, tag),
          `${relative(wxmlFile)} uses <${tag}> but ${relative(file)} does not declare it in usingComponents`
        );
      });
    });
}

assertJsonFiles();
assertWxmlFiles();
assertWxssFiles();
assertWxmlHandlers();
assertUsingComponents();

console.log("static smoke ok");
