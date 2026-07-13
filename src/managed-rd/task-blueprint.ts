import type { ManagedTask, ProjectPhase } from "./types.js";

export interface BlueprintContext {
  projectName: string;
  brief: string;
}

type BlueprintTask = Omit<ManagedTask, "createdAt" | "updatedAt" | "retryCount"> & {
  retryCount?: number;
};

function task(
  partial: BlueprintTask,
  ctx: BlueprintContext,
  createdAt: string
): ManagedTask {
  const wwh = { ...partial.wwh };
  if (wwh.what.includes("{{projectName}}")) {
    wwh.what = wwh.what.replace(/\{\{projectName\}\}/g, ctx.projectName);
  }

  return {
    ...partial,
    wwh,
    retryCount: partial.retryCount ?? 0,
    createdAt,
    updatedAt: createdAt
  };
}

/** Full lifecycle task DAG from requirements through delivery. */
export function buildPipelineTaskGraph(ctx: BlueprintContext, createdAt: string): ManagedTask[] {
  const tasks: BlueprintTask[] = [
    {
      id: "TASK-REQ-001",
      title: "Analyze raw requirements",
      phase: "requirements",
      owner: "requirements-analyst",
      status: "ready",
      priority: "P0",
      dependencies: [],
      inputs: ["docs/02-product/raw-requirements.md"],
      outputs: ["docs/02-product/requirements-analysis.md"],
      acceptanceCriteria: [
        "Each requirement has source, description, priority, state, and acceptance criteria.",
        "Ambiguous or conflicting requirements are listed separately.",
        "Output is ready for G1 requirements review."
      ],
      constraints: [
        "Do not delete unclear user requirements.",
        "Mark unclear items as needs_clarification instead of inventing facts."
      ],
      wwh: {
        what: "Convert raw requirements for {{projectName}} into a structured requirements analysis document.",
        where: "Write to docs/02-product/requirements-analysis.md.",
        how: "Use docs/templates/product/requirements-analysis-template.md and requirements-analysis skill."
      },
      modelTier: "L",
      reactArtifact: "docs/02-product/req-coverage-matrix.md",
      retryLimit: 2
    },
    {
      id: "TASK-PRD-001",
      title: "Write product requirements document (PRD)",
      phase: "product_design",
      owner: "product-planner",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-REQ-001"],
      inputs: ["docs/02-product/requirements-analysis.md"],
      outputs: ["docs/02-product/prd.md"],
      acceptanceCriteria: [
        "PRD covers core requirements with priorities and acceptance criteria.",
        "Non-goals and assumptions are documented.",
        "Ready for G2 product review."
      ],
      constraints: ["Trace every feature to a requirement ID."],
      wwh: {
        what: "Produce a PRD for {{projectName}} from approved requirements.",
        where: "Write to docs/02-product/prd.md.",
        how: "Use docs/templates/product/prd-template.md and product-planning skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-ROADMAP-001",
      title: "Write product roadmap and milestones",
      phase: "product_design",
      owner: "product-planner",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-REQ-001"],
      inputs: ["docs/02-product/prd.md", "docs/02-product/requirements-analysis.md"],
      outputs: ["docs/02-product/roadmap.md"],
      acceptanceCriteria: [
        "Milestones map to PRD features with dates or phases.",
        "Dependencies and risks are noted.",
        "Ready for G2 product review."
      ],
      constraints: ["Align scope with PRD non-goals."],
      wwh: {
        what: "Create a roadmap for {{projectName}}.",
        where: "Write to docs/02-product/roadmap.md.",
        how: "Use docs/templates/product/roadmap-template.md and product-planning skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-PROTO-001",
      title: "Write prototype specification",
      phase: "product_design",
      owner: "prototype-designer",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-REQ-001"],
      inputs: ["docs/02-product/prd.md"],
      outputs: ["docs/02-product/prototype-spec.md"],
      acceptanceCriteria: [
        "Key user flows and page map are documented.",
        "UI states and edge cases are covered.",
        "Ready for G2 product review."
      ],
      constraints: ["Do not expand scope beyond PRD."],
      wwh: {
        what: "Define prototype specification for {{projectName}}.",
        where: "Write to docs/02-product/prototype-spec.md.",
        how: "Use docs/templates/product/prototype-spec-template.md and prototype-design skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-TECH-001",
      title: "Technical selection review",
      phase: "architecture",
      owner: "architect",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-PRD-001", "TASK-ROADMAP-001", "TASK-PROTO-001"],
      inputs: [
        "docs/02-product/prd.md",
        "docs/02-product/roadmap.md",
        "docs/02-product/prototype-spec.md"
      ],
      outputs: ["docs/03-architecture/tech-selection.md"],
      acceptanceCriteria: [
        "At least two options compared with rationale.",
        "Risks and trade-offs documented.",
        "Ready for G3 tech selection review."
      ],
      constraints: ["Fit team size and delivery timeline from roadmap."],
      wwh: {
        what: "Perform technical selection for {{projectName}}.",
        where: "Write to docs/03-architecture/tech-selection.md.",
        how: "Use docs/templates/architecture/tech-selection-template.md and tech-selection-review skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-MW-001",
      title: "Middleware and integration selection",
      phase: "architecture",
      owner: "architect",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-TECH-001"],
      inputs: ["docs/03-architecture/tech-selection.md", "docs/02-product/prd.md"],
      outputs: ["docs/03-architecture/middleware-selection.md"],
      acceptanceCriteria: [
        "Cache, queue, search, gateway, observability compared with at least two options each.",
        "Non-goals for middleware documented.",
        "Ready for G3 review with tech selection."
      ],
      constraints: ["Fit MVP scope; mark none with rationale where applicable."],
      wwh: {
        what: "Select middleware and integration stack for {{projectName}}.",
        where: "Write to docs/03-architecture/middleware-selection.md.",
        how: "Use docs/templates/architecture/middleware-selection-template.md and middleware-infrastructure-review skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-INFRA-001",
      title: "Infrastructure and deployment topology",
      phase: "architecture",
      owner: "architect",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-MW-001"],
      inputs: ["docs/03-architecture/middleware-selection.md", "docs/03-architecture/tech-selection.md"],
      outputs: ["docs/03-architecture/infrastructure-topology.md"],
      acceptanceCriteria: [
        "Local, staging, production topology documented.",
        "Service list and network boundaries clear.",
        "Ready for G4 architecture review."
      ],
      constraints: ["Align with middleware selection."],
      wwh: {
        what: "Define infrastructure topology for {{projectName}}.",
        where: "Write to docs/03-architecture/infrastructure-topology.md.",
        how: "Use docs/templates/architecture/infrastructure-topology-template.md and middleware-infrastructure-review skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-ARCH-001",
      title: "Architecture design",
      phase: "architecture",
      owner: "architect",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-INFRA-001"],
      inputs: [
        "docs/03-architecture/tech-selection.md",
        "docs/03-architecture/middleware-selection.md",
        "docs/03-architecture/infrastructure-topology.md",
        "docs/02-product/prd.md"
      ],
      outputs: ["docs/03-architecture/architecture-design.md", "docs/03-architecture/diagram-index.md"],
      acceptanceCriteria: [
        "Module boundaries and data flows are clear.",
        "Security, performance, and observability addressed.",
        "Ready for G4 architecture review."
      ],
      constraints: ["Align with selected tech stack."],
      wwh: {
        what: "Design system architecture for {{projectName}}.",
        where: "Write to docs/03-architecture/architecture-design.md and diagram-index.md.",
        how: "Use docs/templates/architecture/architecture-design-template.md and architecture-design skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-PLAN-001",
      title: "Development plan and Gantt",
      phase: "architecture",
      owner: "architect",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-ARCH-001"],
      inputs: ["docs/03-architecture/architecture-design.md", "docs/02-product/roadmap.md"],
      outputs: ["docs/03-architecture/development-plan.md", "docs/03-architecture/gantt.md"],
      acceptanceCriteria: [
        "Workstreams map to architecture modules.",
        "Schedule aligns with roadmap milestones.",
        "Ready for G4 architecture review."
      ],
      constraints: ["Include testing and release workstreams."],
      wwh: {
        what: "Create development plan and schedule for {{projectName}}.",
        where: "Write to docs/03-architecture/development-plan.md and gantt.md.",
        how: "Use development-plan and gantt templates with architecture-design skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-DB",
      title: "Database detailed design",
      phase: "detailed_design",
      owner: "backend",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-PLAN-001"],
      inputs: ["docs/03-architecture/architecture-design.md"],
      outputs: ["docs/04-engineering/database-design.md"],
      acceptanceCriteria: ["Schema, indexes, and migrations documented.", "Ready for G5 detailed design review."],
      constraints: ["Match architecture data model."],
      wwh: {
        what: "Design database schema for {{projectName}}.",
        where: "Write to docs/04-engineering/database-design.md.",
        how: "Use docs/templates/engineering/database-design-template.md and detailed-design-workshop skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-API",
      title: "API detailed design",
      phase: "detailed_design",
      owner: "backend",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-PLAN-001"],
      inputs: ["docs/03-architecture/architecture-design.md", "docs/02-product/prd.md"],
      outputs: ["docs/04-engineering/api-design.md"],
      acceptanceCriteria: ["Endpoints, payloads, errors, and auth documented.", "Ready for G5 review."],
      constraints: ["Consistent with architecture modules."],
      wwh: {
        what: "Design REST/GraphQL API for {{projectName}}.",
        where: "Write to docs/04-engineering/api-design.md.",
        how: "Use docs/templates/engineering/api-design-template.md and detailed-design-workshop skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-FE",
      title: "Frontend detailed design",
      phase: "detailed_design",
      owner: "frontend",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-PLAN-001"],
      inputs: ["docs/02-product/prototype-spec.md", "docs/04-engineering/api-design.md"],
      outputs: ["docs/04-engineering/frontend-plan.md"],
      acceptanceCriteria: ["Pages, components, state, and API integration documented.", "Ready for G5 review."],
      constraints: ["Follow prototype spec scope."],
      wwh: {
        what: "Design frontend implementation plan for {{projectName}}.",
        where: "Write to docs/04-engineering/frontend-plan.md.",
        how: "Use docs/templates/engineering/frontend-plan-template.md and engineering-execution skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-BE",
      title: "Backend detailed design",
      phase: "detailed_design",
      owner: "backend",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-DD-DB", "TASK-DD-API"],
      inputs: ["docs/04-engineering/database-design.md", "docs/04-engineering/api-design.md"],
      outputs: ["docs/04-engineering/backend-plan.md"],
      acceptanceCriteria: ["Services, modules, and integration points documented.", "Ready for G5 review."],
      constraints: ["Align with API and database designs."],
      wwh: {
        what: "Design backend implementation plan for {{projectName}}.",
        where: "Write to docs/04-engineering/backend-plan.md.",
        how: "Use docs/templates/engineering/backend-plan-template.md and engineering-execution skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-TEST",
      title: "Test plan",
      phase: "detailed_design",
      owner: "testing",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-DD-FE", "TASK-DD-BE"],
      inputs: ["docs/02-product/prd.md", "docs/04-engineering/frontend-plan.md", "docs/04-engineering/backend-plan.md"],
      outputs: ["docs/04-engineering/test-plan.md"],
      acceptanceCriteria: ["Critical paths and edge cases covered.", "Self-challenge scenarios included.", "Ready for G5 review."],
      constraints: ["Include regression strategy."],
      wwh: {
        what: "Create test plan for {{projectName}}.",
        where: "Write to docs/04-engineering/test-plan.md.",
        how: "Use docs/templates/engineering/test-plan-template.md and test-self-challenge skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DD-OPS",
      title: "DevOps and release plan",
      phase: "detailed_design",
      owner: "devops",
      status: "draft",
      priority: "P1",
      dependencies: ["TASK-INFRA-001"],
      inputs: ["docs/03-architecture/architecture-design.md", "docs/03-architecture/infrastructure-topology.md"],
      outputs: ["docs/04-engineering/devops-plan.md", "docs/04-engineering/release-plan.md"],
      acceptanceCriteria: ["CI/CD, environments, and release steps documented.", "Ready for G5 review."],
      constraints: ["Support docker-compose local run."],
      wwh: {
        what: "Define DevOps and release approach for {{projectName}}.",
        where: "Write to docs/04-engineering/devops-plan.md and release-plan.md.",
        how: "Use devops-plan and release-plan templates with release-packaging skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-ENG-BE",
      title: "Implement backend",
      phase: "engineering",
      owner: "backend",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-DD-BE", "TASK-DD-TEST", "TASK-DD-OPS"],
      inputs: ["docs/04-engineering/backend-plan.md", "docs/04-engineering/api-design.md"],
      outputs: ["src/backend/README.md"],
      acceptanceCriteria: [
        "Core backend modules implemented per design.",
        "Basic tests pass.",
        "Ready for G6 code review."
      ],
      constraints: ["Do not skip error handling on public APIs."],
      wwh: {
        what: "Implement backend for {{projectName}}.",
        where: "Write code under src/backend/ and document in src/backend/README.md.",
        how: "Use engineering-execution skill and backend-plan."
      },
      modelTier: "M",
      reactArtifact: "docs/04-engineering/engineering-verification-evidence.json",
      verificationCommands: ["pytest -q", "npm run build"],
      retryLimit: 2
    },
    {
      id: "TASK-ENG-FE",
      title: "Implement frontend",
      phase: "engineering",
      owner: "frontend",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-DD-FE", "TASK-DD-TEST"],
      inputs: ["docs/04-engineering/frontend-plan.md", "docs/02-product/prototype-spec.md"],
      outputs: ["src/frontend/README.md"],
      acceptanceCriteria: [
        "Core UI flows implemented per prototype.",
        "Integrates with backend API.",
        "Ready for G6 code review."
      ],
      constraints: ["Match prototype scope."],
      wwh: {
        what: "Implement frontend for {{projectName}}.",
        where: "Write code under src/frontend/ and document in src/frontend/README.md.",
        how: "Use engineering-execution skill and frontend-plan."
      },
      modelTier: "M",
      retryLimit: 2
    },
    {
      id: "TASK-TEST-001",
      title: "Execute tests and self-challenge review",
      phase: "testing",
      owner: "testing",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-ENG-BE", "TASK-ENG-FE"],
      inputs: ["docs/04-engineering/test-plan.md"],
      outputs: ["docs/04-engineering/test-report.md", "docs/04-engineering/bug-report.md"],
      acceptanceCriteria: [
        "Test plan executed with pass/fail summary.",
        "Self-challenge edge cases documented.",
        "Product test evidence and verification JSON written.",
        "Ready for G7 test release gate."
      ],
      constraints: ["File S0/S1 bugs as blockers.", "Browser product tests required for G7."],
      wwh: {
        what: "Run tests and produce test report for {{projectName}}.",
        where: "Write to docs/04-engineering/test-report.md and bug-report.md.",
        how: "Use test-self-challenge skill."
      },
      modelTier: "S",
      reactArtifact: "docs/04-engineering/verification-evidence.json",
      verificationCommands: ["pytest -q", "npm test", "python scripts/demo_e2e.py"],
      evidenceSchema: "product-test-v1",
      retryLimit: 2
    },
    {
      id: "TASK-REL-001",
      title: "Build release artifacts (Docker/compose)",
      phase: "release",
      owner: "devops",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-TEST-001"],
      inputs: ["docs/04-engineering/release-plan.md", "docs/04-engineering/devops-plan.md"],
      outputs: ["docker-compose.yml", "docs/04-engineering/release-note.md"],
      acceptanceCriteria: [
        "docker-compose.yml runs the application stack.",
        "Release note documents version and changes.",
        "Ready for G8 release review."
      ],
      constraints: ["Reproducible local deployment."],
      wwh: {
        what: "Package release for {{projectName}}.",
        where: "Write docker-compose.yml and docs/04-engineering/release-note.md.",
        how: "Use release-packaging skill."
      },
      retryLimit: 2
    },
    {
      id: "TASK-DEL-001",
      title: "Package delivery materials",
      phase: "delivery",
      owner: "delivery",
      status: "draft",
      priority: "P0",
      dependencies: ["TASK-REL-001"],
      inputs: [
        "docs/02-product/requirements-analysis.md",
        "docs/02-product/prd.md",
        "docs/03-architecture/architecture-design.md",
        "docs/04-engineering/test-report.md",
        "docs/04-engineering/release-note.md"
      ],
      outputs: [
        "docs/05-delivery/delivery-checklist-filled.md",
        "docs/05-delivery/docx-export-outline-filled.md",
        "docs/05-delivery/pdf-export-outline-filled.md",
        "docs/05-delivery/excel-export-outline-filled.md"
      ],
      acceptanceCriteria: [
        "Delivery checklist complete with artifact links.",
        "Export outlines filled for docx/pdf/excel.",
        "Ready for G8 delivery review."
      ],
      constraints: ["Only include approved upstream artifacts."],
      wwh: {
        what: "Prepare final delivery package for {{projectName}}.",
        where: "Write filled delivery docs under docs/05-delivery/.",
        how: "Use delivery-packaging skill and docs/templates/delivery/ templates."
      },
      retryLimit: 2
    }
  ];

  return tasks.map((entry) => task(entry, ctx, createdAt));
}

export function workTasksForPhase(tasks: ManagedTask[], phase: ProjectPhase): ManagedTask[] {
  return tasks.filter((task) => task.phase === phase);
}

export function initialReadyTaskIds(tasks: ManagedTask[]): string[] {
  const done = new Set(tasks.filter((t) => t.status === "done" || t.status === "approved").map((t) => t.id));
  return tasks
    .filter((t) => t.status === "draft" && t.dependencies.every((dep) => done.has(dep)))
    .map((t) => t.id);
}
