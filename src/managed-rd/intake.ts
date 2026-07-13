import { existsSync } from "node:fs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { projectPath, readProjectMetaFromRoot, getProjectRoot } from "./paths.js";
import { buildPipelineTaskGraph, initialReadyTaskIds } from "./task-blueprint.js";
import { backupStateIfExists, createInitialState, nowIso, saveState, loadState } from "./state.js";
import type { ManagedState, OrchestratorConfig } from "./types.js";

export interface IntakeOptions {
  brief?: string;
  file?: string;
  projectName?: string;
  reset?: boolean;
}

function readBrief(options: IntakeOptions): string {
  if (options.brief?.trim()) return options.brief.trim();
  if (options.file) {
    return readFileSync(projectPath(options.file), "utf8").trim();
  }
  throw new Error("intake requires --brief \"...\" or --file <path>.");
}

function writeBriefArtifacts(brief: string, projectName: string): void {
  const intakeDir = projectPath(".managed-rd/intake");
  mkdirSync(intakeDir, { recursive: true });
  writeFileSync(projectPath(".managed-rd/intake/brief.md"), `# Project Brief\n\n**Project:** ${projectName}\n\n${brief}\n`);

  const rawRequirements = [
    "# Raw Requirements",
    "",
    `- **Project:** ${projectName}`,
    `- **Captured:** ${nowIso().slice(0, 10)}`,
    `- **Source:** rd:intake user brief`,
    "",
    "## Business Goal",
    "",
    brief,
    "",
    "## Constraints",
    "",
    "- Follow managed R&D WWH governance.",
    "- MVP scope; defer unclear items as needs_clarification.",
    "",
    "## Non-Goals",
    "",
    "- Out of scope items to be refined during requirements analysis.",
    ""
  ].join("\n");

  const rawPath = projectPath("docs/02-product/raw-requirements.md");
  mkdirSync(projectPath("docs/02-product"), { recursive: true });
  writeFileSync(rawPath, `${rawRequirements}\n`);
}

export function runIntake(config: OrchestratorConfig, options: IntakeOptions): ManagedState {
  const brief = readBrief(options);
  const meta = readProjectMetaFromRoot(getProjectRoot());
  const projectName = options.projectName?.trim() || meta?.name || "Managed R&D Project";
  const createdAt = nowIso();
  const statePath = projectPath(config.statePath);
  const hasExisting = existsSync(statePath);

  if (hasExisting && !options.reset) {
    const existing = loadState(config);
    if (existing.tasks.length > 0) {
      throw new Error(
        "State already has tasks. Pass --reset to replace the task DAG and clear pipeline history (existing state will be backed up)."
      );
    }
  }

  let backupPath: string | undefined;
  if (options.reset && hasExisting) {
    backupPath = backupStateIfExists(config);
  }

  writeBriefArtifacts(brief, projectName);

  const ctx = { projectName, brief };
  const tasks = buildPipelineTaskGraph(ctx, createdAt);

  const readyIds = new Set(initialReadyTaskIds(tasks));
  for (const task of tasks) {
    if (readyIds.has(task.id)) task.status = "ready";
  }

  const state = createInitialState(projectName);
  state.project.name = projectName;
  state.project.phase = "requirements";
  state.tasks = tasks;
  state.artifacts = [];
  state.runs = [];
  state.risks = [];
  state.decisions = [];
  state.pipeline = {
    status: "idle",
    brief,
    iterationCount: 0
  };

  saveState(state, config);

  console.log(`Intake complete for "${projectName}".`);
  if (backupPath) console.log(`  backup: ${backupPath}`);
  console.log(`  brief: .managed-rd/intake/brief.md`);
  console.log(`  raw requirements: docs/02-product/raw-requirements.md`);
  console.log(`  tasks: ${tasks.length} (${tasks.filter((t) => t.status === "ready").length} ready)`);
  console.log(`  next: npm run rd:pipeline [--execute]`);

  return state;
}
