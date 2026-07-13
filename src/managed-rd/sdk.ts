import { randomUUID } from "node:crypto";
import { getProjectRoot } from "./paths.js";
import { appendRunLog } from "./state.js";
import { resolveGateModelTier, resolveModelId, resolveTaskModelTier } from "./model-tier.js";
import type { ManagedRun, ManagedTask, ModelTier, OrchestratorConfig } from "./types.js";

export function requireApiKey(): string {
  const apiKey = process.env.CURSOR_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "CURSOR_API_KEY is required for --execute mode. Export it, then run: npm run rd:verify-execute"
    );
  }
  return apiKey;
}

export async function callMethod(target: unknown, method: string, ...args: unknown[]): Promise<unknown> {
  if (!target || typeof target !== "object" || !(method in target)) {
    throw new Error(`SDK object does not support ${method}().`);
  }

  const fn = (target as Record<string, unknown>)[method];
  if (typeof fn !== "function") throw new Error(`SDK member ${method} is not callable.`);
  return await fn.apply(target, args);
}

export async function disposeAgent(agent: unknown): Promise<void> {
  if (!agent || typeof agent !== "object") return;

  const asyncDispose = (agent as Record<symbol, unknown>)[Symbol.asyncDispose];
  if (typeof asyncDispose === "function") {
    await asyncDispose.call(agent);
    return;
  }

  const close = (agent as Record<string, unknown>).close;
  if (typeof close === "function") await close.call(agent);
}

export function readStringProperty(target: unknown, keys: string[]): string | undefined {
  if (!target || typeof target !== "object") return undefined;
  const record = target as Record<string, unknown>;
  for (const key of keys) {
    if (typeof record[key] === "string") return record[key];
  }
  return undefined;
}

export async function dispatchPromptWithSdk(
  prompt: string,
  config: OrchestratorConfig,
  meta: { label: string; owner: string; taskId?: string; modelTier?: ModelTier }
): Promise<ManagedRun> {
  const tier = meta.modelTier ?? "M";
  const modelId = resolveModelId(config, tier);

  const runRecord: ManagedRun = {
    id: `run-${randomUUID()}`,
    taskId: meta.taskId ?? meta.label,
    owner: meta.owner,
    mode: "execute",
    status: "started",
    modelTier: tier,
    modelId,
    startedAt: new Date().toISOString()
  };

  const apiKey = requireApiKey();

  try {
    const sdk = await import("@cursor/sdk");
    const Agent = (sdk as { Agent: unknown }).Agent as {
      create(options: unknown): Promise<unknown>;
    };

    const agent = await Agent.create({
      apiKey,
      model: { id: modelId },
      local: { cwd: getProjectRoot() }
    });

    runRecord.agentId = readStringProperty(agent, ["agentId", "id"]);

    try {
      const run = await callMethod(agent, "send", prompt);
      runRecord.runId = readStringProperty(run, ["id", "runId"]);
      appendRunLog(runRecord, { prompt, event: "started", label: meta.label });

      const result = await callMethod(run, "wait");
      runRecord.resultStatus = readStringProperty(result, ["status"]);
      runRecord.status = runRecord.resultStatus === "error" ? "error" : "finished";
      runRecord.finishedAt = new Date().toISOString();
      appendRunLog(runRecord, { result, label: meta.label });
      return runRecord;
    } finally {
      await disposeAgent(agent);
    }
  } catch (error) {
    return {
      ...runRecord,
      status: "error",
      error: error instanceof Error ? error.message : String(error),
      finishedAt: new Date().toISOString()
    };
  }
}

export async function dispatchTaskWithSdk(task: ManagedTask, config: OrchestratorConfig, prompt: string): Promise<ManagedRun> {
  const modelTier = resolveTaskModelTier(task, config);
  return dispatchPromptWithSdk(prompt, config, {
    label: task.id,
    owner: task.owner,
    taskId: task.id,
    modelTier
  });
}

export async function dispatchGateWithSdk(
  prompt: string,
  config: OrchestratorConfig,
  gateId: string
): Promise<ManagedRun> {
  const modelTier = resolveGateModelTier(gateId, config);
  return dispatchPromptWithSdk(prompt, config, {
    label: `GATE-${gateId}`,
    owner: "project-manager",
    taskId: `GATE-${gateId}`,
    modelTier
  });
}
