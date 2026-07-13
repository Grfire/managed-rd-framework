#!/usr/bin/env node
const { appendJsonl, extractCommand, parseInput, respond } = require("./lib/hook-utils");

const { data, parseError } = parseInput();
const command = extractCommand(data);
const normalized = command.trim().toLowerCase();

const destructivePatterns = [
  /\brm\s+-rf\s+(\/|\$home|~|\.)/,
  /\bgit\s+reset\s+--hard\b/,
  /\bgit\s+clean\s+-fd/,
  /\bgit\s+push\s+--force\b/,
  /\bmkfs\b/,
  /\bdd\s+if=/,
  /\bchmod\s+-r\s+777\b/,
  /\bchown\s+-r\b/
];

const riskyPatterns = [
  /\bcurl\b.*\|\s*(sh|bash)\b/,
  /\bwget\b.*\|\s*(sh|bash)\b/,
  /\bsudo\b/,
  /\bdocker\s+system\s+prune\b/,
  /\bdocker\s+compose\s+down\s+(-v|--volumes)\b/
];

const destructive = destructivePatterns.some((pattern) => pattern.test(normalized));
const risky = riskyPatterns.some((pattern) => pattern.test(normalized));

appendJsonl(".managed-rd/logs/shell-guard.jsonl", {
  event: "beforeShellExecution",
  parseError,
  command,
  destructive,
  risky
});

if (parseError || !command) {
  respond({ permission: "allow" });
  process.exit(0);
}

if (destructive) {
  respond({
    permission: "deny",
    user_message: "已阻止高风险 Shell 命令。若确实需要执行，请明确说明目的、影响范围和回滚方式后再单独授权。",
    agent_message: "Managed R&D shell guard denied a destructive command."
  });
  process.exit(0);
}

if (risky) {
  appendJsonl(".managed-rd/logs/shell-guard.jsonl", {
    event: "beforeShellExecution",
    parseError,
    command,
    destructive,
    risky,
    note: "risky_allowed"
  });
}

respond({ permission: "allow" });
