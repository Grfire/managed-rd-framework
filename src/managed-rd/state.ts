import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { projectPath } from "./paths.js";
import type { ManagedRun, ManagedState, OrchestratorConfig } from "./types.js";

export const defaultConfig: OrchestratorConfig = {
  model: "composer-2.5",
  modelTiers: {
    S: "claude-sonnet-5-thinking-high",
    M: "composer-2.5",
    L: "composer-2.5-fast"
  },
  defaultTierByOwner: {
    "project-manager": "S",
    "requirements-analyst": "L",
    "product-planner": "M",
    "prototype-designer": "M",
    architect: "S",
    frontend: "M",
    backend: "M",
    devops: "M",
    testing: "S",
    delivery: "L"
  },
  gateModelTier: {
    G1: "S",
    G2: "S",
    G3: "S",
    G4: "S",
    G5: "S",
    G6: "S",
    G7: "S",
    G8: "S"
  },
  requireReactEvidence: true,
  runtime: "local",
  maxConcurrentTasks: 2,
  statePath: ".managed-rd/state.json",
  logsDir: ".managed-rd/runs",
  pipelineMaxIterations: 100,
  autoGateOnExecute: true
};

export function nowIso(): string {
  return new Date().toISOString();
}

export function createInitialState(projectName = "managed-rd-project"): ManagedState {
  return {
    project: {
      name: projectName,
      phase: "initialized",
      version: "0.1.0",
      updatedAt: nowIso()
    },
    tasks: [],
    artifacts: [],
    runs: [],
    risks: [],
    decisions: []
  };
}

export function ensureDirForFile(filePath: string): void {
  mkdirSync(dirname(projectPath(filePath)), { recursive: true });
}

export function ensureManagedDirs(config = defaultConfig): void {
  mkdirSync(projectPath(".managed-rd"), { recursive: true });
  mkdirSync(projectPath(config.logsDir), { recursive: true });
  mkdirSync(projectPath(".managed-rd/logs"), { recursive: true });
}

export function loadState(config = defaultConfig): ManagedState {
  ensureManagedDirs(config);
  const statePath = projectPath(config.statePath);

  if (!existsSync(statePath)) {
    const state = createInitialState();
    saveState(state, config);
    return state;
  }

  return JSON.parse(readFileSync(statePath, "utf8")) as ManagedState;
}

export function saveState(state: ManagedState, config = defaultConfig): void {
  state.project.updatedAt = nowIso();
  ensureDirForFile(config.statePath);
  writeFileSync(projectPath(config.statePath), `${JSON.stringify(state, null, 2)}\n`);
}

export function appendRunLog(run: ManagedRun, payload: unknown, config = defaultConfig): void {
  ensureManagedDirs(config);
  const path = projectPath(config.logsDir, `${run.id}.json`);
  writeFileSync(path, `${JSON.stringify({ run, payload }, null, 2)}\n`);
}

export function loadConfig(): OrchestratorConfig {
  const configPath = projectPath(".managed-rd/orchestrator.config.json");
  if (!existsSync(configPath)) return defaultConfig;

  const parsed = JSON.parse(readFileSync(configPath, "utf8")) as Partial<OrchestratorConfig>;
  return { ...defaultConfig, ...parsed };
}

export function saveDefaultConfig(): void {
  const configPath = ".managed-rd/orchestrator.config.json";
  ensureDirForFile(configPath);
  const full = projectPath(configPath);
  if (!existsSync(full)) {
    writeFileSync(full, `${JSON.stringify(defaultConfig, null, 2)}\n`);
  }
}
