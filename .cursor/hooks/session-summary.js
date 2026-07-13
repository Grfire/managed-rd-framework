#!/usr/bin/env node
const { appendJsonl, parseInput, respond } = require("./lib/hook-utils");

const { data, parseError } = parseInput();

appendJsonl(".managed-rd/logs/session-stop.jsonl", {
  event: "stop",
  parseError,
  observedKeys: data && typeof data === "object" ? Object.keys(data).slice(0, 20) : []
});

respond({
  followup_message: "Managed R&D session stop recorded in `.managed-rd/logs/session-stop.jsonl`. If work changed docs, rules, skills, or hooks, summarize updated artifacts and remaining gates before finishing."
});
