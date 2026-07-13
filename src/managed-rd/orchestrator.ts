#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { exportDelivery } from "./export-delivery.js";
import { runIntake } from "./intake.js";
import { spawnIterationRound } from "./iteration.js";
import { approveGate, listBlockedGates } from "./gate-approval.js";
import { applyChangeImpact, parseChangeImpactFile } from "./rework.js";
import { runPipeline } from "./pipeline.js";
import { buildTaskPrompt } from "./prompts.js";
import {
  findFrameworkRoot,
  getProjectRoot,
  projectPath,
  resolveProjectRoot,
  setActiveProject,
  setProjectRoot
} from "./paths.js";
import { createNewProject, printProjectList } from "./project-init.js";
import { dispatchTaskWithSdk, requireApiKey } from "./sdk.js";
import {
  appendRunLog,
  createInitialState,
  defaultConfig,
  loadConfig,
  loadState,
  nowIso,
  saveDefaultConfig,
  saveState
} from "./state.js";
import {
  prepareRunnableTasks,
  runWithConcurrency,
  selectReadyTasks,
  setTaskStatus
} from "./task-lifecycle.js";
import type { ManagedRun, ManagedState, ManagedTask, OrchestratorConfig } from "./types.js";

interface CliOptions {
  command:
    | "init"
    | "status"
    | "run"
    | "add-task"
    | "verify-execute"
    | "intake"
    | "pipeline"
    | "rework"
    | "spawn-iteration"
    | "approve-gate"
    | "blocked-gates"
    | "export-delivery"
    | "new"
    | "list"
    | "use"
    | "help";
  execute: boolean;
  reset: boolean;
  file?: string;
  brief?: string;
  limit?: number;
  maxIterations?: number;
  projectName?: string;
  project?: string;
  dir?: string;
  name?: string;
  slug?: string;
  iteration?: string;
  includeDesign?: boolean;
  gate?: string;
  phase?: string;
  verdict?: string;
  note?: string;
  dryRun: boolean;
  exportFormat?: string;
  outDir?: string;
}

function parseArgs(argv: string[]): CliOptions {
  const [command = "help", ...rest] = argv;
  const known = [
    "init",
    "status",
    "run",
    "add-task",
    "verify-execute",
    "intake",
    "pipeline",
    "rework",
    "spawn-iteration",
    "approve-gate",
    "blocked-gates",
    "export-delivery",
    "new",
    "list",
    "use"
  ] as const;
  const options: CliOptions = {
    command: known.includes(command as (typeof known)[number]) ? (command as CliOptions["command"]) : "help",
    execute: rest.includes("--execute"),
    reset: rest.includes("--reset"),
    dryRun: rest.includes("--dry-run")
  };

  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === "--limit" && rest[i + 1]) options.limit = Number(rest[i + 1]);
    if (rest[i] === "--max-iterations" && rest[i + 1]) options.maxIterations = Number(rest[i + 1]);
    if (rest[i] === "--project-name" && rest[i + 1]) options.projectName = rest[i + 1];
    if (rest[i] === "--project" && rest[i + 1]) options.project = rest[i + 1];
    if (rest[i] === "--dir" && rest[i + 1]) options.dir = rest[i + 1];
    if (rest[i] === "--name" && rest[i + 1]) options.name = rest[i + 1];
    if (rest[i] === "--slug" && rest[i + 1]) options.slug = rest[i + 1];
    if (rest[i] === "--file" && rest[i + 1]) options.file = rest[i + 1];
    if (rest[i] === "--brief" && rest[i + 1]) options.brief = rest[i + 1];
    if (rest[i] === "--iteration" && rest[i + 1]) options.iteration = rest[i + 1];
    if (rest[i] === "--include-design") options.includeDesign = true;
    if (rest[i] === "--gate" && rest[i + 1]) options.gate = rest[i + 1];
    if (rest[i] === "--phase" && rest[i + 1]) options.phase = rest[i + 1];
    if (rest[i] === "--verdict" && rest[i + 1]) options.verdict = rest[i + 1];
    if (rest[i] === "--note" && rest[i + 1]) options.note = rest[i + 1];
    if (rest[i] === "--format" && rest[i + 1]) options.exportFormat = rest[i + 1];
    if (rest[i] === "--out-dir" && rest[i + 1]) options.outDir = rest[i + 1];
  }

  return options;
}

function setupProjectContext(options: CliOptions): string {
  if (options.command === "new" || options.command === "list" || options.command === "use") {
    return findFrameworkRoot();
  }

  const root = resolveProjectRoot({ project: options.project, dir: options.dir });
  setProjectRoot(root);
  return root;
}

function printHelp(): void {
  console.log(`Managed R&D SDK Orchestrator

Multi-project usage:
  npm run rd:new -- --name "Team Wiki"
  npm run rd:list
  npm run rd:use -- --project team-wiki
  npm run rd:intake -- --project team-wiki --brief "..."
  npm run rd:pipeline -- --project team-wiki --execute

Or open projects/<slug>/ as Cursor workspace (no --project needed).

Usage:
  npm run rd:new -- --name "My Product" [--slug my-product] [--brief "..."]
  npm run rd:list
  npm run rd:use -- --project <slug>
  npm run rd:intake -- --project <slug> --brief "..."
  npm run rd:pipeline -- --project <slug> [--execute]
  npm run rd:rework -- --project <slug> --file docs/04-engineering/change-impact-assessment.md
  npm run rd:spawn-iteration -- --project <slug> --iteration M2.5 [--include-design]
  npm run rd:approve-gate -- --gate G7 --phase testing --verdict approved --note "manual sign-off"
  npm run rd:blocked-gates
  npm run rd:export-delivery [--project <slug>] [--format docx|pdf|all] [--out-dir path] [--dry-run]
  npm run rd:status [--project <slug>]
  npm run rd:dashboard [--project <slug>]
  npm run rd:verify-execute

Commands:
  new             Scaffold projects/<slug>/ with docs templates and .managed-rd/
  list            List registered projects and active default
  use             Set default project for commands without --project
  init            Create .managed-rd/state.json in current project
  intake          Capture brief, write raw requirements, generate task DAG
  pipeline        Loop: execute tasks → auto gates → advance phases
  rework          Apply change-impact assessment (R1–R4 rework)
  spawn-iteration Spawn M2.x incremental task chain
  approve-gate    Record manual gate verdict (unblock needs_user)
  blocked-gates   List gates awaiting user decision
  export-delivery Pandoc export of delivery filled markdown → docx/pdf + manifest
  status          Print project / pipeline / task summary
  add-task        Add a task from JSON
  verify-execute  Check CURSOR_API_KEY and SDK
  run             Single-batch task dispatch (legacy)
  dashboard       Generate HTML status board

Options:
  --project <slug>  Target project (from framework root)
  --dir <path>      Target project by directory path
  --name            Display name for rd:new
  --slug            URL-safe id for rd:new (default: derived from --name)
  --execute         Real Cursor SDK dispatch
  --reset           Replace state on intake
  --brief / --file  Intake input
  --limit / --max-iterations  Pipeline tuning
  --iteration         Iteration id for spawn-iteration (e.g. M2.5)
  --include-design    Include detailed-design task in iteration chain
  --gate / --phase / --verdict / --note   Manual gate approval
`);
}

function summarizeState(state: ManagedState): void {
  const tasksByStatus = countBy(state.tasks.map((task) => task.status));
  const artifactsByStatus = countBy(state.artifacts.map((artifact) => artifact.status));
  const runsByStatus = countBy(state.runs.map((run) => run.status));

  console.log(JSON.stringify({
    project: state.project,
    pipeline: state.pipeline,
    tasks: tasksByStatus,
    artifacts: artifactsByStatus,
    risks: countBy(state.risks.map((risk) => risk.status)),
    runs: runsByStatus
  }, null, 2));
}

function countBy(values: string[]): Record<string, number> {
  return values.reduce<Record<string, number>>((acc, value) => {
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

function addTaskFromFile(state: ManagedState, filePath: string): ManagedTask {
  const input = JSON.parse(readFileSync(filePath, "utf8")) as Partial<ManagedTask>;
  const createdAt = nowIso();

  if (!input.title || !input.phase || !input.owner || !input.wwh) {
    throw new Error("Task file must include title, phase, owner, and wwh.");
  }

  const task: ManagedTask = {
    id: input.id ?? `task-${randomUUID()}`,
    title: input.title,
    phase: input.phase,
    owner: input.owner,
    status: input.status ?? "ready",
    priority: input.priority ?? "P1",
    dependencies: input.dependencies ?? [],
    inputs: input.inputs ?? [],
    outputs: input.outputs ?? [],
    acceptanceCriteria: input.acceptanceCriteria ?? [],
    constraints: input.constraints ?? [],
    wwh: input.wwh,
    retryCount: input.retryCount ?? 0,
    retryLimit: input.retryLimit ?? 2,
    createdAt: input.createdAt ?? createdAt,
    updatedAt: createdAt
  };

  if (state.tasks.some((existing) => existing.id === task.id)) {
    throw new Error(`Task already exists: ${task.id}`);
  }

  state.tasks.push(task);
  return task;
}

async function dispatchDryRun(task: ManagedTask, state: ManagedState): Promise<ManagedRun> {
  const run: ManagedRun = {
    id: `run-${randomUUID()}`,
    taskId: task.id,
    owner: task.owner,
    mode: "dry-run",
    status: "planned",
    startedAt: nowIso(),
    finishedAt: nowIso()
  };

  appendRunLog(run, {
    prompt: buildTaskPrompt(task, state),
    note: "Dry-run only. No Cursor SDK run was created."
  });

  console.log(`DRY-RUN ${task.id}: ${task.title}`);
  console.log(`  owner: ${task.owner}`);
  console.log(`  prompt saved: .managed-rd/runs/${run.id}.json`);

  return run;
}

async function verifyExecuteEnvironment(config: OrchestratorConfig): Promise<void> {
  const checks: Array<{ name: string; ok: boolean; detail: string }> = [];

  try {
    requireApiKey();
    checks.push({ name: "api_key", ok: true, detail: "CURSOR_API_KEY is set" });
  } catch (error) {
    checks.push({
      name: "api_key",
      ok: false,
      detail: error instanceof Error ? error.message : String(error)
    });
    printVerifyReport(checks);
    process.exitCode = 1;
    return;
  }

  try {
    const sdk = await import("@cursor/sdk");
    checks.push({ name: "sdk_import", ok: true, detail: "@cursor/sdk loaded" });

    const Cursor = (sdk as { Cursor?: { models?: { list: (options: unknown) => Promise<unknown> } } }).Cursor;
    if (Cursor?.models?.list) {
      const models = await Cursor.models.list({ apiKey: process.env.CURSOR_API_KEY });
      const count = Array.isArray((models as { items?: unknown[] }).items)
        ? (models as { items: unknown[] }).items.length
        : Array.isArray(models)
          ? models.length
          : 0;
      checks.push({
        name: "model_access",
        ok: true,
        detail: `Cursor.models.list succeeded (${count} models visible)`
      });
    } else {
      checks.push({
        name: "model_access",
        ok: true,
        detail: "Cursor.models.list unavailable; SDK import is sufficient for local execute"
      });
    }
  } catch (error) {
    checks.push({
      name: "sdk_import",
      ok: false,
      detail: error instanceof Error ? error.message : String(error)
    });
  }

  checks.push({
    name: "runtime_config",
    ok: true,
    detail: `model=${config.model}, runtime=${config.runtime}, projectRoot=${getProjectRoot()}`
  });

  printVerifyReport(checks);

  if (checks.some((check) => !check.ok)) {
    process.exitCode = 1;
  }
}

function printVerifyReport(checks: Array<{ name: string; ok: boolean; detail: string }>): void {
  console.log("Managed R&D execute verification:");
  for (const check of checks) {
    console.log(`  [${check.ok ? "PASS" : "FAIL"}] ${check.name}: ${check.detail}`);
  }
}

async function runReadyTasks(state: ManagedState, config: OrchestratorConfig, options: CliOptions): Promise<void> {
  if (options.execute) {
    requireApiKey();
  }

  const { promoted, recovered } = prepareRunnableTasks(state);
  if (promoted > 0) console.log(`Recovered ${promoted} failed task(s) → ready.`);
  if (recovered > 0) console.log(`Recovered ${recovered} stale in_progress task(s) → ready.`);

  const tasks = selectReadyTasks(state, config, options.limit);

  if (tasks.length === 0) {
    console.log("No ready tasks with satisfied dependencies.");
    return;
  }

  await runWithConcurrency(tasks, options.limit ?? config.maxConcurrentTasks, async (task) => {
    setTaskStatus(task, "in_progress");

    const run = options.execute
      ? await dispatchTaskWithSdk(task, config, buildTaskPrompt(task, state))
      : await dispatchDryRun(task, state);
    state.runs.push(run);

    if (options.execute) {
      if (run.status === "finished") setTaskStatus(task, "ready_for_review");
      if (run.status === "error") {
        task.retryCount += 1;
        setTaskStatus(task, task.retryCount >= task.retryLimit ? "blocked" : "failed");
      }
    } else {
      setTaskStatus(task, "ready_for_review");
    }
  });

  saveState(state, config);
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  if (options.command === "help") {
    printHelp();
    return;
  }

  if (options.command === "new") {
    if (!options.name) throw new Error("rd:new requires --name \"Product Name\".");
    createNewProject({
      name: options.name,
      slug: options.slug,
      dir: options.dir,
      brief: options.brief
    });
    return;
  }

  if (options.command === "list") {
    printProjectList();
    return;
  }

  if (options.command === "use") {
    if (!options.project) throw new Error("rd:use requires --project <slug>.");
    setActiveProject(findFrameworkRoot(), options.project);
    console.log(`Active project set to: ${options.project}`);
    return;
  }

  const projectRoot = setupProjectContext(options);
  const config = loadConfig();

  console.log(`Project root: ${projectRoot}`);

  if (options.command === "init") {
    saveDefaultConfig();
    const state = createInitialState(options.projectName);
    saveState(state, config);
    console.log(`Initialized managed R&D state at ${projectRoot}/${config.statePath}`);
    return;
  }

  if (options.command === "intake") {
    runIntake(config, {
      brief: options.brief,
      file: options.file,
      projectName: options.projectName,
      reset: options.reset
    });
    return;
  }

  const state = loadState(config);

  if (options.command === "status") {
    summarizeState(state);
    return;
  }

  if (options.command === "add-task") {
    if (!options.file) throw new Error("add-task requires --file <path>.");
    const task = addTaskFromFile(state, options.file);
    saveState(state, config);
    console.log(`Added task ${task.id}: ${task.title}`);
    return;
  }

  if (options.command === "verify-execute") {
    await verifyExecuteEnvironment(config);
    return;
  }

  if (options.command === "pipeline") {
    await runPipeline(state, config, {
      execute: options.execute,
      limit: options.limit,
      maxIterations: options.maxIterations
    });
    return;
  }

  if (options.command === "rework") {
    if (!options.file) throw new Error("rework requires --file <change-impact-assessment.md>.");
    const assessment = parseChangeImpactFile(options.file);
    const result = applyChangeImpact(state, assessment);
    saveState(state, config);
    console.log(`Rework applied for ${assessment.changeId} (${assessment.reworkType}).`);
    console.log(`  invalidated gates: ${result.invalidatedGates}`);
    console.log(`  reopened tasks: ${result.reopenedTasks}`);
    console.log(`  deprecated artifacts: ${result.deprecatedArtifacts}`);
    return;
  }

  if (options.command === "spawn-iteration") {
    if (!options.iteration) throw new Error("spawn-iteration requires --iteration M2.x");
    const { tasks, round } = spawnIterationRound(
      state,
      { projectName: state.project.name, brief: state.pipeline?.brief ?? "" },
      { iterationId: options.iteration, includeDesign: options.includeDesign }
    );
    saveState(state, config);
    console.log(`Spawned iteration ${round.id}: ${tasks.length} tasks, gates ${round.gateIds.join(", ")}`);
    console.log(`  ready: ${tasks.filter((t) => t.status === "ready").map((t) => t.id).join(", ") || "none"}`);
    return;
  }

  if (options.command === "blocked-gates") {
    const blocked = listBlockedGates(state);
    console.log(JSON.stringify(blocked, null, 2));
    return;
  }

  if (options.command === "approve-gate") {
    if (!options.gate || !options.phase || !options.verdict) {
      throw new Error("approve-gate requires --gate, --phase, and --verdict.");
    }
    const decision = approveGate(state, {
      gateId: options.gate,
      phase: options.phase as ManagedState["project"]["phase"],
      verdict: options.verdict as "approved" | "approved_with_changes" | "rejected",
      rationale: options.note ?? "User approved via rd:approve-gate"
    });
    saveState(state, config);
    console.log(`Gate ${options.gate} (${options.phase}) → ${decision.decision}`);
    return;
  }

  if (options.command === "export-delivery") {
    const formatArg = options.exportFormat ?? "all";
    let formats: Array<"docx" | "pdf">;
    if (formatArg === "all") {
      formats = ["docx", "pdf"];
    } else if (formatArg === "docx" || formatArg === "pdf") {
      formats = [formatArg];
    } else {
      throw new Error("--format must be docx, pdf, or all");
    }

    const result = exportDelivery({
      formats: [...formats],
      outDir: options.outDir,
      dryRun: options.dryRun
    });

    console.log(`Export delivery ${options.dryRun ? "(dry-run)" : "complete"}.`);
    console.log(`  exported: ${result.exported.length} file(s)`);
    for (const file of result.exported) {
      console.log(`    ${file.format} ← ${file.source} → ${file.path}`);
    }
    if (result.skipped.length > 0) {
      console.log(`  skipped: ${result.skipped.join("; ")}`);
    }
    if (!options.dryRun && result.exported.length > 0) {
      console.log(`  manifest: ${projectPath(".managed-rd/delivery-export-manifest.json")}`);
    }
    return;
  }

  if (options.command === "run") {
    await runReadyTasks(state, config, options);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
