#!/usr/bin/env node
const { appendJsonl, extractPath, parseInput, respond } = require("./lib/hook-utils");

const SENSITIVE_WRITE_PATTERNS = [
  /\.env$/i,
  /credentials\.json$/i,
  /secrets?\./i,
  /\.pem$/i,
  /id_rsa$/i
];

const { data, parseError } = parseInput();
const filePath = extractPath(data);

appendJsonl(".managed-rd/logs/sensitive-path.jsonl", {
  event: "afterFileEdit",
  parseError,
  filePath
});

if (!filePath) {
  respond({});
  process.exit(0);
}

const sensitive = SENSITIVE_WRITE_PATTERNS.some((pattern) => pattern.test(filePath));
if (sensitive) {
  respond({
    additional_context:
      "Managed R&D sensitive-path guard: this file may contain secrets. Do not commit credentials; ensure .gitignore covers it and never paste values into chat logs."
  });
  process.exit(0);
}

respond({});
