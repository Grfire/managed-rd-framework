export interface ProductTestCase {
  id: string;
  priority?: "P0" | "P1" | "P2" | "P3" | string;
  verdict: "pass" | "fail" | "deferred";
  req_id?: string;
}

export interface ProductTestEvidenceDocument {
  schema?: string;
  gate_id?: string;
  milestone?: string;
  verdict?: "ready_for_release" | "blocked";
  cases?: ProductTestCase[];
  reason?: {
    p0_passed?: number;
    p0_total?: number;
    s0_s1_open?: number;
    blockers?: string[];
  };
}

export function validateProductTestEvidence(raw: unknown): string[] {
  const issues: string[] = [];
  if (!raw || typeof raw !== "object") {
    issues.push("product test evidence: not an object");
    return issues;
  }

  const doc = raw as ProductTestEvidenceDocument;
  if (doc.schema && doc.schema !== "product-test-v1") {
    issues.push(`product test evidence: unsupported schema ${doc.schema}`);
  }

  if (!doc.verdict) {
    issues.push("product test evidence: verdict missing");
  } else if (doc.verdict !== "ready_for_release") {
    issues.push(`product test evidence: verdict is ${doc.verdict}`);
  }

  if (!doc.cases?.length) {
    issues.push("product test evidence: cases array empty");
    return issues;
  }

  for (const testCase of doc.cases) {
    if (!testCase.id) {
      issues.push("product test evidence: case missing id");
      continue;
    }
    if (!testCase.verdict) {
      issues.push(`product test evidence: ${testCase.id} missing verdict`);
      continue;
    }
    if (testCase.priority === "P0" && testCase.verdict !== "pass") {
      issues.push(`product test evidence: P0 case ${testCase.id} is ${testCase.verdict}`);
    }
    if (testCase.verdict === "fail") {
      issues.push(`product test evidence: case ${testCase.id} failed`);
    }
  }

  const p0Cases = doc.cases.filter((c) => c.priority === "P0");
  if (p0Cases.length > 0 && !p0Cases.every((c) => c.verdict === "pass")) {
    issues.push("product test evidence: not all P0 cases pass");
  }

  if (typeof doc.reason?.s0_s1_open === "number" && doc.reason.s0_s1_open > 0) {
    issues.push(`product test evidence: ${doc.reason.s0_s1_open} S0/S1 bugs open`);
  }

  return issues;
}

export function productTestEvidencePasses(raw: unknown): boolean {
  return validateProductTestEvidence(raw).length === 0;
}
