const fs = require("fs");
const path = require("path");

function readStdin() {
  return fs.readFileSync(0, "utf8");
}

function parseInput() {
  const raw = readStdin();
  if (!raw.trim()) return { raw, data: {} };

  try {
    return { raw, data: JSON.parse(raw) };
  } catch (error) {
    return { raw, data: {}, parseError: String(error && error.message ? error.message : error) };
  }
}

function respond(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function findManagedRoot(startDir) {
  let dir = path.resolve(startDir);
  for (let depth = 0; depth < 12; depth += 1) {
    if (fs.existsSync(path.join(dir, ".managed-rd/project.json"))) return dir;
    if (fs.existsSync(path.join(dir, ".managed-rd/state.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

function appendJsonl(relativePath, entry) {
  const root = findManagedRoot(process.cwd());
  const fullPath = path.resolve(root, relativePath);
  ensureDir(path.dirname(fullPath));
  fs.appendFileSync(fullPath, `${JSON.stringify({ ts: new Date().toISOString(), ...entry })}\n`);
}

function getByPath(value, selectors) {
  for (const selector of selectors) {
    const parts = selector.split(".");
    let current = value;
    let found = true;

    for (const part of parts) {
      if (!current || typeof current !== "object" || !(part in current)) {
        found = false;
        break;
      }
      current = current[part];
    }

    if (found && current !== undefined && current !== null && current !== "") {
      return current;
    }
  }
  return undefined;
}

function collectStrings(value, limit = 200) {
  const strings = [];
  const seen = new Set();

  function walk(node) {
    if (strings.length >= limit) return;
    if (node === null || node === undefined) return;

    if (typeof node === "string") {
      strings.push(node);
      return;
    }

    if (typeof node !== "object") return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }

    for (const key of Object.keys(node)) {
      strings.push(key);
      walk(node[key]);
    }
  }

  walk(value);
  return strings;
}

function textBlob(value) {
  return collectStrings(value).join("\n").toLowerCase();
}

function hasAny(text, terms) {
  return terms.some((term) => text.includes(term.toLowerCase()));
}

function extractCommand(data) {
  const direct = getByPath(data, [
    "command",
    "input.command",
    "tool_input.command",
    "toolInput.command",
    "args.command",
    "arguments.command"
  ]);

  return typeof direct === "string" ? direct : "";
}

function extractPath(data) {
  const direct = getByPath(data, [
    "path",
    "file",
    "filepath",
    "file_path",
    "input.path",
    "input.file",
    "tool_input.path",
    "toolInput.path",
    "args.path",
    "arguments.path"
  ]);

  return typeof direct === "string" ? direct : "";
}

module.exports = {
  appendJsonl,
  extractCommand,
  extractPath,
  findManagedRoot,
  getByPath,
  hasAny,
  parseInput,
  respond,
  textBlob
};
