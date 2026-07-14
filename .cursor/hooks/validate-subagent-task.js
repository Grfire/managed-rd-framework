#!/usr/bin/env node
const { appendJsonl, hasAny, parseInput, respond, textBlob } = require("./lib/hook-utils");

const { data, parseError } = parseInput();
const text = textBlob(data);

const managedSignal = hasAny(text, [
  "managed r&d",
  "托管研发",
  "项目经理",
  "product group",
  "architecture group",
  "engineering group",
  "delivery group",
  "testing agent",
  "test-self-challenge"
]);
const hasWwh = hasAny(text, ["wwh", "what", "where", "how"]);
const hasInputs = hasAny(text, ["inputs", "输入", "上游输入"]);
const hasOutputs = hasAny(text, ["outputs", "输出", "产物"]);
const hasAcceptance = hasAny(text, ["acceptance", "验收", "review gate", "评审"]);
const hasModelTier = hasAny(text, ["model_tier", "model tier", "modelTier"]);
const hasModelId = hasAny(text, [
  "model_id",
  "model id",
  "modelId",
  "claude-opus-4-8-thinking-high",
  "gpt-5.6-sol-medium",
  "gemini-3.1-pro",
  "cursor-grok-4.5-high-fast",
  "composer-2.5-fast"
]);
const hasReactArtifact = hasAny(text, ["react_artifact", "react artifact", "reactArtifact", "react_evidence"]);
const needsEvidence = hasAny(text, ["engineering", "testing", "test-self-challenge", "TASK-ENG", "TASK-TEST", "G7", "verification"]);

appendJsonl(".managed-rd/logs/subagent-start.jsonl", {
  event: "subagentStart",
  parseError,
  hasManagedRdSignal: managedSignal || hasWwh,
  hasModelTier,
  hasModelId,
  hasReactArtifact,
  needsEvidence
});

if (parseError) {
  respond({ permission: "allow" });
  process.exit(0);
}

if (managedSignal && (!hasWwh || !hasInputs || !hasOutputs || !hasAcceptance)) {
  respond({
    permission: "ask",
    user_message: "这个托管研发子 Agent 任务缺少 WWH、输入、输出或验收标准。是否仍要启动？",
    agent_message: "Managed R&D subagent tasks should include WWH, inputs, outputs, and acceptance criteria before dispatch."
  });
  process.exit(0);
}

if (managedSignal && needsEvidence && (!hasModelTier || !hasReactArtifact)) {
  respond({
    permission: "ask",
    user_message: "工程/测试类托管研发任务建议包含 model_tier 与 react_artifact（ReAct 证据路径）。是否仍要启动？",
    agent_message: "Per production-sop-chain.md and react-evidence-protocol.md, engineering/testing dispatches should include model_tier and react_artifact."
  });
  process.exit(0);
}

if (managedSignal && hasModelTier && !hasModelId) {
  respond({
    permission: "ask",
    user_message: "托管研发任务含 model_tier 但未见 model_id / Task model slug。会话分派应把 S/M/L 映射后传入 Task 的 model。是否仍要启动？",
    agent_message: "Per model-tier-policy.md session mode, PM must map model_tier to sessionTaskModels slug and pass it as Task model (also echo model_id in the prompt)."
  });
  process.exit(0);
}

respond({ permission: "allow" });
