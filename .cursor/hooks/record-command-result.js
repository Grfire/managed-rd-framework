#!/usr/bin/env node
const { appendJsonl, extractCommand, getByPath, hasAny, parseInput, respond, textBlob } = require("./lib/hook-utils");

const { data, parseError } = parseInput();
const command = extractCommand(data);
const exitCode = getByPath(data, ["exit_code", "exitCode", "result.exit_code", "result.exitCode", "output.exit_code"]);
const text = textBlob(data);
const looksLikeVerification = hasAny(command.toLowerCase(), ["test", "pytest", "npm run", "pnpm", "yarn", "go test", "cargo test", "docker compose"]);
const failed = exitCode !== undefined && Number(exitCode) !== 0;

appendJsonl(".managed-rd/logs/shell-results.jsonl", {
  event: "afterShellExecution",
  parseError,
  command,
  exitCode,
  looksLikeVerification,
  failed
});

if (looksLikeVerification && exitCode !== undefined) {
  appendJsonl(".managed-rd/logs/verification-evidence.jsonl", {
    event: "verificationCommand",
    command,
    exit_code: Number(exitCode),
    failed: Number(exitCode) !== 0,
    ts: new Date().toISOString()
  });
}

if (looksLikeVerification || failed || hasAny(text, ["failed", "error", "exception"])) {
  respond({
    additional_context: "Managed R&D recorded this command result in `.managed-rd/logs/shell-results.jsonl`. If it was verification, cite the result before claiming completion."
  });
  process.exit(0);
}

respond({});
