#!/usr/bin/env node
const { appendJsonl, extractCommand, parseInput, respond } = require("./lib/hook-utils");
const fs = require("fs");
const path = require("path");

const FAIL_CLOSED = process.env.MANAGED_RD_SHELL_FAIL_CLOSED !== "0";

const destructivePatterns = [
  /\brm\s+-rf\b/,
  /\brm\s+-fr\b/,
  /\bgit\s+reset\s+--hard\b/,
  /\bgit\s+clean\s+-fd/,
  /\bgit\s+push\s+--force\b/,
  /\bmkfs\b/,
  /\bdd\s+if=/,
  /\bchmod\s+-r\s+777\b/,
  /\bchown\s+-r\b/,
  /\bfind\s+[^\n]*(-delete|exec\s+rm)\b/,
  /\bpython\d*\s+-c\s+[^\n]*rmtree\b/,
  /\brsync\s+[^\n]*--delete\b/
];

const sensitiveReadPatterns = [
  /\bcat\s+[^\n]*\.env\b/,
  /\bless\s+[^\n]*\.env\b/,
  /\bmore\s+[^\n]*\.env\b/,
  /\bhead\s+[^\n]*\.env\b/,
  /\btail\s+[^\n]*\.env\b/,
  /\btype\s+[^\n]*\.env\b/,
  /\bcredentials\.json\b/,
  /\bid_rsa\b/,
  /\b\.pem\b/
];

const riskyPatterns = [
  /\bcurl\b.*\|\s*(sh|bash)\b/,
  /\bwget\b.*\|\s*(sh|bash)\b/,
  /\bsudo\b/,
  /\bdocker\s+system\s+prune\b/,
  /\bdocker\s+compose\s+down\s+(-v|--volumes)\b/
];

function loadAllowlist() {
  const allowlistPath = path.resolve(process.cwd(), ".managed-rd/shell-allowlist.txt");
  if (!fs.existsSync(allowlistPath)) return [];
  return fs
    .readFileSync(allowlistPath, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

function matchesAllowlist(command, allowlist) {
  const normalized = command.trim().toLowerCase();
  return allowlist.some((entry) => normalized.includes(entry.toLowerCase()));
}

const { data, parseError } = parseInput();
const command = extractCommand(data);
const normalized = command.trim().toLowerCase();
const allowlist = loadAllowlist();
const allowlisted = matchesAllowlist(command, allowlist);

const destructive = !allowlisted && destructivePatterns.some((pattern) => pattern.test(normalized));
const sensitive = !allowlisted && sensitiveReadPatterns.some((pattern) => pattern.test(normalized));
const risky = riskyPatterns.some((pattern) => pattern.test(normalized));

appendJsonl(".managed-rd/logs/shell-guard.jsonl", {
  event: "beforeShellExecution",
  parseError,
  command,
  destructive,
  sensitive,
  risky,
  failClosed: FAIL_CLOSED,
  allowlisted
});

if (parseError && FAIL_CLOSED) {
  respond({
    permission: "deny",
    user_message: "Shell 守卫解析失败，已 fail-closed 阻止执行。请检查 Hook 输入或设置 MANAGED_RD_SHELL_FAIL_CLOSED=0。",
    agent_message: "Managed R&D shell guard denied command due to parse error (fail-closed)."
  });
  process.exit(0);
}

if (parseError || !command) {
  respond({ permission: "allow" });
  process.exit(0);
}

if (destructive || sensitive) {
  respond({
    permission: "deny",
    user_message: sensitive
      ? "已阻止读取敏感文件/凭证的命令。请通过环境变量引用或 PM 明确授权。"
      : "已阻止高风险 Shell 命令。若确实需要执行，请说明目的、影响范围和回滚方式，并加入 .managed-rd/shell-allowlist.txt。",
    agent_message: "Managed R&D shell guard denied a destructive or sensitive command."
  });
  process.exit(0);
}

if (risky) {
  appendJsonl(".managed-rd/logs/shell-guard.jsonl", {
    event: "beforeShellExecution",
    parseError,
    command,
    destructive,
    sensitive,
    risky,
    note: "risky_allowed"
  });
}

respond({ permission: "allow" });
