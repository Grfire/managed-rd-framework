#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { projectPath, resolveProjectRoot, setProjectRoot } from "./paths.js";
import { DASHBOARD_GATES } from "./gate-registry.js";
import { resolveGateDecisionStatus } from "./gates.js";
import { readSessionTelemetry, summarizeRunTelemetry } from "./iteration-gates.js";
import { loadConfig, loadState, nowIso } from "./state.js";
import type { ManagedRun, ManagedState, ManagedTask } from "./types.js";

interface LogEntry {
  ts?: string;
  event?: string;
  [key: string]: unknown;
}

const PHASES = [
  "initialized",
  "requirements",
  "product_design",
  "architecture",
  "detailed_design",
  "engineering",
  "testing",
  "release",
  "delivery",
  "completed"
];

function readJsonl(filePath: string): LogEntry[] {
  if (!existsSync(filePath)) return [];
  return readFileSync(filePath, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as LogEntry);
}

function loadHookLogs(): Record<string, LogEntry[]> {
  const logsDir = projectPath(".managed-rd/logs");
  if (!existsSync(logsDir)) return {};

  const result: Record<string, LogEntry[]> = {};
  for (const file of readdirSync(logsDir).filter((name) => name.endsWith(".jsonl"))) {
    result[file.replace(".jsonl", "")] = readJsonl(resolve(logsDir, file));
  }
  return result;
}

function countBy<T>(items: T[], keyFn: (item: T) => string): Record<string, number> {
  return items.reduce<Record<string, number>>((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusClass(status: string): string {
  const map: Record<string, string> = {
    ready: "badge-ready",
    in_progress: "badge-progress",
    ready_for_review: "badge-review",
    approved: "badge-approved",
    done: "badge-done",
    failed: "badge-error",
    error: "badge-error",
    blocked: "badge-error",
    finished: "badge-done",
    planned: "badge-ready"
  };
  return map[status] ?? "badge-default";
}

function renderPhaseBar(currentPhase: string): string {
  const currentIndex = PHASES.indexOf(currentPhase as (typeof PHASES)[number]);
  return PHASES.map((phase, index) => {
    let cls = "phase-step";
    if (index < currentIndex) cls += " phase-done";
    else if (index === currentIndex) cls += " phase-current";
    return `<div class="${cls}"><span>${phase}</span></div>`;
  }).join("");
}

function renderTasks(tasks: ManagedTask[]): string {
  if (tasks.length === 0) return "<p class=\"muted\">No tasks registered.</p>";
  const rows = tasks
    .map(
      (task) => `<tr>
        <td><code>${escapeHtml(task.id)}</code></td>
        <td>${escapeHtml(task.title)}</td>
        <td>${escapeHtml(task.phase)}</td>
        <td>${escapeHtml(task.owner)}</td>
        <td><span class="badge ${statusClass(task.status)}">${escapeHtml(task.status)}</span></td>
        <td>${escapeHtml(task.priority)}</td>
        <td>${task.retryCount}/${task.retryLimit}</td>
      </tr>`
    )
    .join("");
  return `<table><thead><tr><th>ID</th><th>Title</th><th>Phase</th><th>Owner</th><th>Status</th><th>Priority</th><th>Retries</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderRuns(runs: ManagedRun[]): string {
  if (runs.length === 0) return "<p class=\"muted\">No runs recorded.</p>";
  const sorted = [...runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const rows = sorted
    .map(
      (run) => `<tr>
        <td><code>${escapeHtml(run.id.slice(0, 18))}…</code></td>
        <td>${escapeHtml(run.taskId)}</td>
        <td>${escapeHtml(run.mode)}</td>
        <td><span class="badge ${statusClass(run.status)}">${escapeHtml(run.status)}</span></td>
        <td>${run.agentId ? `<code>${escapeHtml(run.agentId.slice(0, 12))}…</code>` : "—"}</td>
        <td>${run.runId ? `<code>${escapeHtml(run.runId.slice(0, 12))}…</code>` : "—"}</td>
        <td>${escapeHtml(run.startedAt)}</td>
        <td>${run.error ? escapeHtml(run.error) : "—"}</td>
      </tr>`
    )
    .join("");
  return `<table><thead><tr><th>Run</th><th>Task</th><th>Mode</th><th>Status</th><th>Agent</th><th>SDK Run</th><th>Started</th><th>Error</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderHookSummary(hookLogs: Record<string, LogEntry[]>): string {
  const cards = Object.entries(hookLogs)
    .map(([name, entries]) => {
      const last = entries[entries.length - 1];
      return `<div class="card"><h3>${escapeHtml(name)}</h3><p class="metric">${entries.length}</p><p class="muted">events · last ${escapeHtml(last?.ts ?? "n/a")}</p></div>`;
    })
    .join("");
  return cards || "<p class=\"muted\">No hook logs found.</p>";
}

function resolveDashboardGateStatus(state: ManagedState, row: (typeof DASHBOARD_GATES)[number]): string {
  const statuses = row.resolveFrom.map(({ gateId, phase }) => resolveGateDecisionStatus(state, gateId, phase));
  if (statuses.every((s) => s === "pending")) return "pending";
  if (statuses.some((s) => s === "rejected" || s === "needs_user")) {
    return statuses.find((s) => s === "rejected" || s === "needs_user") ?? "rejected";
  }
  if (statuses.some((s) => s === "approved_with_changes")) return "approved_with_changes";
  if (statuses.every((s) => s === "approved")) return "approved";
  return statuses.find((s) => s !== "pending") ?? "pending";
}

function renderReviewGates(state: ManagedState): string {
  return DASHBOARD_GATES.map((gate) => {
    const status = resolveDashboardGateStatus(state, gate);
    const badge = status === "pending" ? "ready" : status === "approved_with_changes" ? "ready_for_review" : status === "approved" ? "done" : "badge-error";
    return `<div class="gate"><span class="gate-id">${gate.docGateId}</span><span>${gate.displayName}</span><span class="badge ${statusClass(badge)}">${status}</span></div>`;
  }).join("");
}

function renderIterationGates(state: ManagedState): string {
  const entries = Object.entries(state.gateStatus ?? {}).filter(([id]) => id.includes("_M"));
  if (entries.length === 0) return "<p class=\"muted\">No iteration gates registered.</p>";
  return entries
    .map(
      ([id, status]) =>
        `<div class="gate"><span class="gate-id">${escapeHtml(id)}</span><span>Iteration gate</span><span class="badge ${statusClass(status === "pending" ? "ready" : status)}">${escapeHtml(status)}</span></div>`
    )
    .join("");
}

function renderIterations(state: ManagedState): string {
  if (!state.iterations?.length) return "<p class=\"muted\">No iterations.</p>";
  const rows = state.iterations
    .map(
      (it) => `<tr><td>${escapeHtml(it.id)}</td><td>${escapeHtml(it.status)}</td><td>${it.taskIds.length}</td><td>${escapeHtml(it.createdAt)}</td></tr>`
    )
    .join("");
  return `<table><thead><tr><th>ID</th><th>Status</th><th>Tasks</th><th>Created</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderTelemetry(state: ManagedState): string {
  const runs = summarizeRunTelemetry(state);
  const sessions = readSessionTelemetry();
  return `<div class="grid">
    <div class="card"><h3>SDK Runs</h3><p class="metric">${runs.totalRuns}</p><p class="muted">finished ${runs.finishedRuns} · errors ${runs.errorRuns}</p></div>
    <div class="card"><h3>Cursor Sessions</h3><p class="metric">${sessions.sessions}</p><p class="muted">tokens in ${sessions.inputTokens} · out ${sessions.outputTokens}</p></div>
  </div>`;
}

function buildDashboardHtml(state: ManagedState, hookLogs: Record<string, LogEntry[]>): string {
  const taskCounts = countBy(state.tasks, (t) => t.status);
  const runCounts = countBy(state.runs, (r) => r.status);
  const generatedAt = nowIso();

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="refresh" content="60" />
  <title>Managed R&D Dashboard</title>
  <style>
    :root { --bg:#0f1419; --panel:#1a2332; --text:#e6edf3; --muted:#8b949e; --accent:#58a6ff; --border:#30363d; --ok:#3fb950; --warn:#d29922; --err:#f85149; }
    * { box-sizing:border-box; }
    body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background:var(--bg); color:var(--text); line-height:1.5; }
    header { padding:24px 32px; border-bottom:1px solid var(--border); background:linear-gradient(180deg,#161b22,#0f1419); }
    h1 { margin:0 0 8px; font-size:1.5rem; }
    .subtitle { color:var(--muted); font-size:0.9rem; }
    main { padding:24px 32px 48px; max-width:1400px; margin:0 auto; }
    section { margin-bottom:32px; }
    h2 { font-size:1.1rem; margin:0 0 16px; color:var(--accent); }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:16px; }
    .card { background:var(--panel); border:1px solid var(--border); border-radius:8px; padding:16px; }
    .card h3 { margin:0 0 8px; font-size:0.85rem; color:var(--muted); font-weight:500; }
    .metric { font-size:2rem; font-weight:600; margin:0; }
    .phase-bar { display:flex; flex-wrap:wrap; gap:8px; }
    .phase-step { padding:6px 10px; border-radius:6px; background:var(--panel); border:1px solid var(--border); font-size:0.75rem; color:var(--muted); }
    .phase-done { border-color:var(--ok); color:var(--ok); }
    .phase-current { border-color:var(--accent); color:var(--accent); background:#1f2937; }
    table { width:100%; border-collapse:collapse; font-size:0.85rem; background:var(--panel); border:1px solid var(--border); border-radius:8px; overflow:hidden; }
    th, td { padding:10px 12px; text-align:left; border-bottom:1px solid var(--border); }
    th { background:#21262d; color:var(--muted); font-weight:600; }
    tr:last-child td { border-bottom:none; }
    code { font-size:0.8rem; color:#79c0ff; }
    .badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:0.75rem; font-weight:600; }
    .badge-ready { background:#1f3d2a; color:var(--ok); }
    .badge-progress { background:#1a3050; color:var(--accent); }
    .badge-review { background:#3d2e1f; color:var(--warn); }
    .badge-approved, .badge-done, .badge-finished { background:#1f3d2a; color:var(--ok); }
    .badge-error, .badge-failed { background:#3d1f1f; color:var(--err); }
    .badge-default { background:#30363d; color:var(--muted); }
    .gates { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; }
    .gate { display:flex; align-items:center; gap:12px; background:var(--panel); border:1px solid var(--border); border-radius:8px; padding:12px 16px; }
    .gate-id { font-weight:700; color:var(--accent); min-width:28px; }
    .muted { color:var(--muted); font-size:0.85rem; }
    footer { padding:16px 32px; border-top:1px solid var(--border); color:var(--muted); font-size:0.8rem; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(state.project.name)}</h1>
    <p class="subtitle">Managed R&D Status Dashboard · phase <strong>${escapeHtml(state.project.phase)}</strong> · v${escapeHtml(state.project.version)} · updated ${escapeHtml(state.project.updatedAt)}</p>
  </header>
  <main>
    <section>
      <h2>Lifecycle Phase</h2>
      <div class="phase-bar">${renderPhaseBar(state.project.phase)}</div>
    </section>

    <section>
      <h2>Summary</h2>
      <div class="grid">
        <div class="card"><h3>Tasks</h3><p class="metric">${state.tasks.length}</p><p class="muted">${Object.entries(taskCounts).map(([k,v]) => `${k}: ${v}`).join(" · ") || "none"}</p></div>
        <div class="card"><h3>Runs</h3><p class="metric">${state.runs.length}</p><p class="muted">${Object.entries(runCounts).map(([k,v]) => `${k}: ${v}`).join(" · ") || "none"}</p></div>
        <div class="card"><h3>Artifacts</h3><p class="metric">${state.artifacts.length}</p></div>
        <div class="card"><h3>Risks</h3><p class="metric">${state.risks.length}</p></div>
        <div class="card"><h3>Decisions</h3><p class="metric">${state.decisions.length}</p></div>
      </div>
    </section>

    <section>
      <h2>Iterations</h2>
      ${renderIterations(state)}
      <div class="gates" style="margin-top:16px">${renderIterationGates(state)}</div>
    </section>

    <section>
      <h2>Telemetry</h2>
      ${renderTelemetry(state)}
    </section>

    <section>
      <h2>Review Gates</h2>
      <div class="gates">${renderReviewGates(state)}</div>
    </section>

    <section>
      <h2>Tasks</h2>
      ${renderTasks(state.tasks)}
    </section>

    <section>
      <h2>Runs</h2>
      ${renderRuns(state.runs)}
    </section>

    <section>
      <h2>Hook Audit Logs</h2>
      <div class="grid">${renderHookSummary(hookLogs)}</div>
    </section>
  </main>
  <footer>Generated at ${escapeHtml(generatedAt)} · auto-refresh 60s · Regenerate with <code>npm run rd:dashboard</code></footer>
</body>
</html>`;
}

function parseDashboardArgs(argv: string[]): { project?: string; dir?: string; watch: boolean } {
  const options: { project?: string; dir?: string; watch: boolean } = { watch: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--project" && argv[i + 1]) options.project = argv[i + 1];
    if (argv[i] === "--dir" && argv[i + 1]) options.dir = argv[i + 1];
    if (argv[i] === "--watch") options.watch = true;
  }
  return options;
}

export function writeDashboard(config = loadConfig()): string {
  const state = loadState(config);
  const hookLogs = loadHookLogs();
  const html = buildDashboardHtml(state, hookLogs);

  const outDir = projectPath(".managed-rd/dashboard");
  const outPath = resolve(outDir, "index.html");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, html);
  return outPath;
}

function watchAndRegenerate(config: ReturnType<typeof loadConfig>): void {
  const statePath = projectPath(config.statePath);
  const logsDir = projectPath(".managed-rd/logs");
  mkdirSync(logsDir, { recursive: true });

  let debounce: ReturnType<typeof setTimeout> | undefined;
  const regenerate = (): void => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => {
      const outPath = writeDashboard(config);
      console.log(`[${nowIso()}] Dashboard refreshed → ${outPath}`);
    }, 300);
  };

  regenerate();
  console.log(`Watching ${statePath} and ${logsDir} (Ctrl+C to stop)...`);

  if (existsSync(statePath)) {
    watch(statePath, regenerate);
  }
  watch(logsDir, regenerate);
}

function main(): void {
  const cli = parseDashboardArgs(process.argv.slice(2));
  setProjectRoot(resolveProjectRoot(cli));
  const config = loadConfig();

  if (cli.watch) {
    watchAndRegenerate(config);
    return;
  }

  const outPath = writeDashboard(config);
  console.log(`Dashboard written to ${outPath}`);
}

main();
