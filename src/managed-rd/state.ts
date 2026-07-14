import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { projectPath } from "./paths.js";
import type { ManagedRun, ManagedState, OrchestratorConfig } from "./types.js";
import { STATE_SCHEMA_VERSION } from "./types.js";
import { withStateLock } from "./state-lock.js";

export const defaultConfig: OrchestratorConfig = {
  model: "composer-2.5",
  modelTiers: {
    S: "claude-opus-4-8-thinking-high",
    M: "composer-2.5",
    L: "composer-2.5-fast"
  },
  sessionTaskModels: {
    S: "claude-opus-4-8-thinking-high",
    M: "gemini-3.1-pro",
    L: "composer-2.5-fast"
  },
  sessionTaskAlternates: {
    S: ["gpt-5.6-sol-medium"],
    M: ["cursor-grok-4.5-high-fast"],
    L: []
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
    schemaVersion: STATE_SCHEMA_VERSION,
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
    decisions: [],
    iterations: [],
    gateStatus: {}
  };
}

function migrateState(raw: ManagedState): ManagedState {
  if (!raw.schemaVersion || raw.schemaVersion < 2) {
    raw.schemaVersion = STATE_SCHEMA_VERSION;
    raw.iterations = raw.iterations ?? [];
    raw.gateStatus = raw.gateStatus ?? {};
    for (const decision of raw.decisions) {
      if (decision.active === undefined) decision.active = true;
    }
  }
  return raw;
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

  return withStateLock(() => {
    const parsed = JSON.parse(readFileSync(statePath, "utf8")) as ManagedState;
    return migrateState(parsed);
  });
}

export function saveState(state: ManagedState, config = defaultConfig): void {
  withStateLock(() => {
    state.schemaVersion = STATE_SCHEMA_VERSION;
    state.project.updatedAt = nowIso();
    ensureDirForFile(config.statePath);

    const absolute = projectPath(config.statePath);
    const tmp = `${absolute}.tmp`;
    const payload = `${JSON.stringify(state, null, 2)}\n`;
    writeFileSync(tmp, payload);
    renameSync(tmp, absolute);
  });
}

export function backupStateIfExists(config = defaultConfig): string | undefined {
  const absolute = projectPath(config.statePath);
  if (!existsSync(absolute)) return undefined;

  const backupPath = `${absolute}.bak-${Date.now()}`;
  copyFileSync(absolute, backupPath);
  return backupPath;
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
