#!/usr/bin/env node
const { appendJsonl, hasAny, parseInput, respond, textBlob } = require("./lib/hook-utils");

const { data, parseError } = parseInput();
const text = textBlob(data);
const blocked = hasAny(text, ["blocked", "阻塞", "needs user", "需要用户", "failed", "失败", "rejected"]);
const reviewReady = hasAny(text, ["ready_for_review", "ready for review", "等待评审", "评审"]);
const hasReactEvidence = hasAny(text, ["react_evidence", "react evidence", "task-response-v2"]);

appendJsonl(".managed-rd/logs/subagent-stop.jsonl", {
  event: "subagentStop",
  parseError,
  blocked,
  reviewReady,
  hasReactEvidence,
  rawStatusHints: {
    hasDone: hasAny(text, ["done", "completed", "完成"]),
    hasArtifacts: hasAny(text, ["artifacts", "产物", "docs/", ".cursor/"])
  }
});

if (blocked) {
  respond({
    followup_message: "A managed R&D subagent appears blocked, failed, or rejected. Project manager should inspect `.managed-rd/logs/subagent-stop.jsonl`, update task status, and decide whether to rework, retry, or ask the user."
  });
  process.exit(0);
}

if (reviewReady) {
  const evidenceNote = hasReactEvidence
    ? "ReAct evidence present in response."
    : "WARNING: ready_for_review without react_evidence. Write task-response-v2 JSON per docs/00-governance/react-evidence-protocol.md before gate.";
  respond({
    followup_message: `A managed R&D subagent appears ready for review. ${evidenceNote} Project manager should verify react_artifact on disk, then run the relevant gate from docs/00-governance/review-gates.md.`
  });
  process.exit(0);
}

respond({});
