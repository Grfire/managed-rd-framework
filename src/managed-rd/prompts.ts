import { buildContextBundle, formatContextForPrompt } from "./context-bundle.js";
import { resolveSessionTaskModelId, resolveTaskModelTier } from "./model-tier.js";
import { defaultConfig } from "./state.js";
import type { ManagedState, ManagedTask, OrchestratorConfig, PhaseGateDefinition } from "./types.js";

const roleSkillHints: Record<string, string[]> = {
  "project-manager": ["managed-rd-orchestrator", "wwh-governance", "agent-dispatch-protocol", "change-impact-rework"],
  "requirements-analyst": ["requirements-analysis", "wwh-governance"],
  "product-planner": ["product-planning", "wwh-governance"],
  "prototype-designer": ["prototype-design", "wwh-governance"],
  architect: ["tech-selection-review", "middleware-infrastructure-review", "architecture-design", "wwh-governance"],
  frontend: ["engineering-execution", "detailed-design-workshop"],
  backend: ["engineering-execution", "detailed-design-workshop"],
  devops: ["release-packaging", "engineering-execution"],
  testing: ["test-self-challenge", "engineering-execution", "change-impact-rework"],
  delivery: ["delivery-packaging", "wwh-governance"]
};

export function skillsForOwner(owner: string): string[] {
  const normalized = owner.toLowerCase();
  const direct = roleSkillHints[normalized];
  if (direct) return direct;

  for (const [key, skills] of Object.entries(roleSkillHints)) {
    if (normalized.includes(key)) return skills;
  }

  return ["wwh-governance", "agent-dispatch-protocol"];
}

export function buildTaskPrompt(
  task: ManagedTask,
  state?: ManagedState,
  config: OrchestratorConfig = defaultConfig
): string {
  const skills = skillsForOwner(task.owner);
  const tier = resolveTaskModelTier(task, config);
  const sessionModelId = resolveSessionTaskModelId(config, tier);

  const lines = [
    "You are a managed R&D subagent. Execute only the assigned task scope.",
    "",
    "## Required Skills",
    ...skills.map((skill) => `- ${skill}`),
    "",
    "## Task",
    `- id: ${task.id}`,
    `- title: ${task.title}`,
    `- phase: ${task.phase}`,
    `- owner: ${task.owner}`,
    `- priority: ${task.priority}`,
    `- model_tier: ${tier}`,
    `- model_id: ${sessionModelId}`,
    `- session_note: Cursor Task must set model=${sessionModelId}`,
    "",
    "## WWH",
    `- What: ${task.wwh.what}`,
    `- Where: ${task.wwh.where}`,
    `- How: ${task.wwh.how}`,
    "",
    "## Inputs",
    ...task.inputs.map((input) => `- ${input}`),
    "",
    "## Expected Outputs",
    ...task.outputs.map((output) => `- ${output}`)
  ];

  if (task.reactArtifact) {
    lines.push("", "## ReAct Artifact (required)", `- Write evidence to: ${task.reactArtifact}`);
  }

  if (task.verificationCommands?.length) {
    lines.push("", "## Verification Commands", ...task.verificationCommands.map((cmd) => `- ${cmd}`));
  }

  lines.push(
    "",
    "## Acceptance Criteria",
    ...task.acceptanceCriteria.map((criterion) => `- ${criterion}`),
    "",
    "## Constraints",
    ...task.constraints.map((constraint) => `- ${constraint}`),
    "",
    "## Response Format (task-response-v2)",
    "Return JSON or structured markdown with:",
    "- schema: task-response-v2",
    "- status: done | ready_for_review | blocked | failed",
    "- summary",
    "- artifacts (paths)",
    "- react_evidence: { observe[], act[{command, exit_code, summary}], reason{verdict, gaps, blockers}, traceability? }",
    "- risks, blockers, next_recommendations",
    "",
    "Protocol: docs/00-governance/react-evidence-protocol.md",
    "Do not claim pass without fresh command output in react_evidence.act."
  );

  if (state) {
    lines.push("", formatContextForPrompt(buildContextBundle(state)));
  }

  return lines.join("\n");
}

export function buildGatePrompt(gate: PhaseGateDefinition, phaseTasks: ManagedTask[], state: ManagedState): string {
  const artifacts = [...new Set(phaseTasks.flatMap((task) => task.outputs))];
  const skills = skillsForOwner("project-manager");

  return [
    "You are the managed R&D project-manager agent performing an automated review gate.",
    "",
    "## Required Skills",
    ...skills.map((skill) => `- ${skill}`),
    "",
    `## Gate: ${gate.id} — ${gate.title}`,
    `- Phase: ${gate.phase}`,
    `- Project: ${state.project.name}`,
    `- Checklist: ${gate.checklistPath}`,
    "",
    "## Review These Artifacts",
    ...artifacts.map((path) => `- ${path}`),
    "",
    "## Tasks Completed This Phase",
    ...phaseTasks.map((task) => `- ${task.id}: ${task.title} (${task.status})`),
    "",
    "## Instructions",
    "1. Read each artifact and evaluate against the gate checklist in review-gates.md.",
    "2. Write a review record to:",
    `   ${gate.reviewRecordPath}`,
    "3. Verdict MUST be exactly one of: approved | approved_with_changes | rejected | needs_user",
    "4. Include rationale, checklist table, risks, and conditions if approved_with_changes.",
    "5. If needs_user, list specific decisions required from the user.",
    "",
    formatContextForPrompt(buildContextBundle(state)),
    "",
    "## Response Format",
    "Return status: done, summary, verdict, artifacts written, blockers."
  ].join("\n");
}
