#!/usr/bin/env node
const { appendJsonl, extractPath, hasAny, parseInput, respond, textBlob } = require("./lib/hook-utils");

const { data, parseError } = parseInput();
const filePath = extractPath(data);
const text = textBlob(data);

const isDoc = filePath.startsWith("docs/") || filePath.includes("/docs/");
const isCursorAsset = filePath.startsWith(".cursor/") || filePath.includes("/.cursor/");
const touchesSkill = filePath.includes(".cursor/skills/");
const touchesRule = filePath.includes(".cursor/rules/");
const touchesHook = filePath.includes(".cursor/hooks");

appendJsonl(".managed-rd/logs/file-edits.jsonl", {
  event: "afterFileEdit",
  parseError,
  filePath,
  isDoc,
  isCursorAsset,
  touchesSkill,
  touchesRule,
  touchesHook
});

if (touchesSkill) {
  respond({
    additional_context: "Managed R&D reminder: if this skill changes role ownership or priority, update `docs/06-cursor-mvp/skill-registry.md`."
  });
  process.exit(0);
}

if (touchesRule) {
  respond({
    additional_context: "Managed R&D reminder: rules should encode hard constraints only. If the source process changed, update the relevant `docs/` source first."
  });
  process.exit(0);
}

if (touchesHook) {
  respond({
    additional_context: "Managed R&D reminder: document hook trigger, behavior, failure mode, and safety boundary in `docs/06-cursor-mvp/cursor-hooks-design.md`."
  });
  process.exit(0);
}

if (isDoc && hasAny(text, ["review gate", "评审", "requirements", "architecture", "release"])) {
  respond({
    additional_context: "Managed R&D recorded this documentation edit in `.managed-rd/logs/file-edits.jsonl`. Check whether related templates, skills, or rules need syncing."
  });
  process.exit(0);
}

respond({});
