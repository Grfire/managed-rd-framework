export type ProjectPhase =
  | "initialized"
  | "requirements"
  | "product_design"
  | "architecture"
  | "detailed_design"
  | "engineering"
  | "testing"
  | "release"
  | "delivery"
  | "completed";

export type TaskStatus =
  | "draft"
  | "ready"
  | "in_progress"
  | "ready_for_review"
  | "approved"
  | "done"
  | "blocked"
  | "rejected"
  | "rework"
  | "failed"
  | "cancelled";

export type ArtifactStatus = "draft" | "ready_for_review" | "approved" | "rejected" | "deprecated";
export type TaskPriority = "P0" | "P1" | "P2" | "P3";
export type ModelTier = "S" | "M" | "L";
export type EvidenceSchema = "task-response-v2" | "gate-evidence-v1" | "product-test-v1";

export interface WwhBlock {
  what: string;
  where: string;
  how: string;
}

export interface ManagedTask {
  id: string;
  title: string;
  phase: ProjectPhase;
  owner: string;
  status: TaskStatus;
  priority: TaskPriority;
  dependencies: string[];
  inputs: string[];
  outputs: string[];
  acceptanceCriteria: string[];
  constraints: string[];
  wwh: WwhBlock;
  modelTier?: ModelTier;
  verificationCommands?: string[];
  reactArtifact?: string;
  evidenceSchema?: EvidenceSchema;
  retryCount: number;
  retryLimit: number;
  createdAt: string;
  updatedAt: string;
  /** Increment round id, e.g. M2.5 */
  iterationId?: string;
  /** R1–R4 from change-and-rework.md */
  reworkType?: ReworkType;
  /** Source gate id or change id */
  reworkSource?: string;
}

export type ReworkType = "R1" | "R2" | "R3" | "R4";

export interface ManagedArtifact {
  id: string;
  path: string;
  phase: ProjectPhase;
  owner: string;
  status: ArtifactStatus;
  sourceTaskId?: string;
  updatedAt: string;
}

export interface ManagedRun {
  id: string;
  taskId: string;
  owner: string;
  mode: "dry-run" | "execute";
  status: "planned" | "started" | "finished" | "error" | "cancelled";
  modelTier?: ModelTier;
  modelId?: string;
  agentId?: string;
  runId?: string;
  resultStatus?: string;
  error?: string;
  startedAt: string;
  finishedAt?: string;
}

export interface ManagedRisk {
  id: string;
  phase: ProjectPhase;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  owner: string;
  status: "open" | "mitigated" | "accepted" | "closed";
  updatedAt: string;
}

export interface ManagedDecision {
  id: string;
  phase: ProjectPhase;
  title: string;
  decision: string;
  rationale: string;
  owner: string;
  createdAt: string;
  /** false when invalidated by rework */
  active?: boolean;
}

export interface IterationRound {
  id: string;
  status: "planned" | "active" | "completed";
  taskIds: string[];
  gateIds: string[];
  createdAt: string;
}

export interface ChangeImpactAssessment {
  changeId: string;
  reworkType: ReworkType;
  gatesToReopen: string[];
  taskIdsToReopen: string[];
  needsUser?: boolean;
  affectedArtifacts?: string[];
}

export type GateVerdict = "approved" | "approved_with_changes" | "rejected" | "needs_user";

export type PipelineStatus = "idle" | "running" | "blocked" | "completed";

export interface PipelineState {
  status: PipelineStatus;
  brief?: string;
  startedAt?: string;
  lastIterationAt?: string;
  iterationCount: number;
  blockedReason?: string;
}

export const STATE_SCHEMA_VERSION = 2;

export interface ManagedState {
  schemaVersion?: number;
  project: {
    name: string;
    phase: ProjectPhase;
    version: string;
    updatedAt: string;
  };
  tasks: ManagedTask[];
  artifacts: ManagedArtifact[];
  runs: ManagedRun[];
  risks: ManagedRisk[];
  decisions: ManagedDecision[];
  pipeline?: PipelineState;
  /** M2.x incremental rounds */
  iterations?: IterationRound[];
  /** Gate verdict map including iteration gates (G6_M2_5, etc.) */
  gateStatus?: Record<string, string>;
}

export interface PhaseGateDefinition {
  id: string;
  phase: ProjectPhase;
  title: string;
  reviewRecordPath: string;
  checklistPath: string;
  nextPhase: ProjectPhase;
}

export interface GateReviewResult {
  gateId: string;
  verdict: GateVerdict;
  rationale: string;
  reviewRecordPath: string;
  conditions?: string[];
}

export interface OrchestratorConfig {
  model: string;
  /** SDK / CLI execute path model ids by tier */
  modelTiers?: Partial<Record<ModelTier, string>>;
  /** Cursor session Task tool model slugs by tier (must be Task-allowlisted) */
  sessionTaskModels?: Partial<Record<ModelTier, string>>;
  /** Optional alternate Task slugs per tier when primary cannot be used */
  sessionTaskAlternates?: Partial<Record<ModelTier, string[]>>;
  defaultTierByOwner?: Partial<Record<string, ModelTier>>;
  gateModelTier?: Partial<Record<string, ModelTier>>;
  requireReactEvidence?: boolean;
  runtime: "local" | "cloud";
  maxConcurrentTasks: number;
  statePath: string;
  logsDir: string;
  pipelineMaxIterations: number;
  autoGateOnExecute: boolean;
}
