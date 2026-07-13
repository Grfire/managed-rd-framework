# 修复说明：阶段内依赖链导致 pipeline 死锁

> 状态：**已修复**（2026-07-13）
> 严重级别：**P0（阻断）** — 全生命周期 pipeline 无法推进到 `completed`
> 发现方式：端到端 dry-run（`rd:new` → `rd:intake` → `rd:pipeline`）
> 影响范围：`architecture`、`detailed_design`、`engineering` 三个阶段（任何存在阶段内依赖链的阶段）

---

## 1. 现象

跑完整链路 dry-run，产物齐全的情况下，pipeline 在 `architecture` 阶段永久 stall，无法到达 `completed`：

```
GATE G1: approved → phase product_design, unlocked 3 tasks.
GATE G2: approved → phase architecture, unlocked 1 tasks.
DRY-RUN TASK-TECH-001: prompt logged → simulated ready_for_review
Pipeline stalled: no ready tasks and no gate to run.
  phase: architecture
  pending: TASK-TECH-001(ready_for_review), TASK-MW-001(draft), TASK-INFRA-001(draft), ...
```

`TASK-TECH-001` 完成后变 `ready_for_review`，但依赖它的 `TASK-MW-001` 等任务一直停在 `draft`，永远不被解锁。

## 2. 根因

三个模型互相冲突，形成死循环：

1. **解锁条件过严** — `src/managed-rd/task-lifecycle.ts:58-70` 的 `unlockReadyTasks`
   只把「依赖任务全部为 `done`」的 `draft` 任务解锁为 `ready`：
   ```ts
   const done = new Set(state.tasks.filter((t) => t.status === "done").map((t) => t.id));
   // ...
   if (!task.dependencies.every((dep) => done.has(dep))) continue;
   ```
   同理 `isDependencySatisfied`（`:15-20`）只认 `done`/`approved`。

2. **同阶段任务只有过门禁后才变 `done`** — `src/managed-rd/pipeline.ts:86-96` 的 `markPhaseTasksDone`
   只在门禁通过后，把该阶段所有 `ready_for_review` 任务批量置 `done`。

3. **门禁要求整阶段就绪** — `src/managed-rd/gates.ts:201-205` 的 `phaseReadyForGate`
   要求该阶段**所有**任务都已 `ready_for_review` 或 `done` 才触发门禁。

**死循环**：
```
TASK-MW-001(draft) 依赖 TASK-TECH-001
  → TASK-TECH-001 是 ready_for_review，不是 done
  → unlockReadyTasks 不解锁 TASK-MW-001（永远 draft）
  → architecture 阶段无法全部 ready_for_review
  → G3 门禁永不触发
  → markPhaseTasksDone 永不执行
  → TASK-TECH-001 永不变 done
  → 回到第一步，死锁
```

## 3. 触发条件（阶段内依赖链）

`src/managed-rd/task-blueprint.ts` 中存在阶段内串行依赖：

| 阶段 | 依赖链 |
|---|---|
| architecture | TASK-TECH-001 → MW-001 → INFRA-001 → ARCH-001 → PLAN-001 |
| detailed_design | DD-DB/DD-API → DD-BE → DD-TEST；DD-OPS ← INFRA-001 |
| engineering | ENG-BE ← DD-BE/DD-TEST/DD-OPS；ENG-FE ← DD-FE/DD-TEST |

`product_design` 阶段之所以能过，是因为 PRD/ROADMAP/PROTO 三个任务**没有阶段内依赖**（都只依赖上游 requirements）。

## 4. 为什么现有单测没抓到

`src/managed-rd/task-lifecycle.test.ts` 的依赖相关用例（`:85-104`）只构造了「依赖任务已 `done`」或跨阶段场景，**没有一个用例覆盖「同阶段 + 依赖任务处于 `ready_for_review`」这一死锁触发条件**。单测都是局部构造，缺少跑完整 20 任务链路的端到端回归。

## 5. 建议修复

核心：解锁与依赖满足判定，应把「同阶段且已完工（`ready_for_review`）」的依赖也视为满足，同时**保持跨阶段依赖必须等门禁通过（`done`）的语义**。

在 `src/managed-rd/task-lifecycle.ts` 调整依赖满足判定，区分同阶段/跨阶段：

```ts
// 依赖已完工：跨阶段必须 done/approved（等门禁）；同阶段 ready_for_review 即可（尚未过门禁）
function isDepComplete(depTask: ManagedTask, forTask: ManagedTask): boolean {
  if (depTask.status === "done" || depTask.status === "approved") return true;
  // 同阶段内部依赖：上游任务已 ready_for_review 即视为完工，允许下游继续
  if (depTask.phase === forTask.phase && depTask.status === "ready_for_review") return true;
  return false;
}

export function unlockReadyTasks(state: ManagedState): number {
  const byId = new Map(state.tasks.map((t) => [t.id, t]));
  let unlocked = 0;
  for (const task of state.tasks) {
    if (task.status !== "draft") continue;
    const ok = task.dependencies.every((dep) => {
      const d = byId.get(dep);
      return d ? isDepComplete(d, task) : false;
    });
    if (!ok) continue;
    setTaskStatus(task, "ready");
    unlocked += 1;
  }
  return unlocked;
}
```

`isDependencySatisfied`（`selectReadyTasks` 使用）需做同样的区分，否则任务被解锁为 `ready` 后仍可能因依赖判定不通过而不被选中执行。

**注意保持的语义**：
- 跨阶段依赖（下游阶段任务依赖上游阶段任务）**仍必须**等上游任务 `done`（即上游阶段门禁已通过），不能放宽为 `ready_for_review`，否则会破坏"未过门禁产物不得作为下游输入"这条治理铁律。上面的 `depTask.phase === forTask.phase` 判断正是为此。
- `unlockReadyTasks` 需要在 pipeline 每轮迭代中（而不只是门禁通过后）调用，以便同阶段任务链条能逐步解锁。检查 `src/managed-rd/pipeline.ts` 的主循环，确保每轮 `runReadyWorkTasks` 之前或之后都调用了 `unlockReadyTasks`。

## 6. 必须补的回归测试

1. **单测**：在 `task-lifecycle.test.ts` 增加用例——同阶段两个任务 A→B，A 为 `ready_for_review`（未 done），断言 `unlockReadyTasks` 能把 B 解锁为 `ready`；同时断言跨阶段依赖时 A 为 `ready_for_review` **不**解锁 B（保持门禁语义）。

2. **端到端回归**（最重要）：新增一个测试，从 `buildPipelineTaskGraph` 生成完整 20 任务图，模拟每个任务产物落盘 + 门禁通过，断言 pipeline 最终推进到 `project.phase === "completed"` 且所有任务 `done`。这个用例能直接挡住本类死锁。

复现步骤（供验证修复）：
```bash
npm run rd:new -- --name "E2E Test" --slug e2e-test
npm run rd:intake -- --project e2e-test --brief "简单待办应用，TS + SQLite"
# 为所有 task.outputs + reactArtifact 生成占位内容（docs 用 >80 字节 md，.json 用合法 task-response-v2 证据）
# 再为 G7 生成 docs/04-engineering/product-test-evidence.json (product-test-v1, verdict: ready_for_release)
npm run rd:pipeline -- --project e2e-test
# 期望：推进到 completed，而非在 architecture 阶段 stall
```

## 7. 验证清单

- [x] `npm run typecheck` 通过
- [x] `npm test` 全绿（含新增的同阶段解锁单测 + 端到端回归）
- [x] 端到端 dry-run 从 intake 推进到 `completed`
- [x] 跨阶段依赖仍等门禁通过（未过门禁的上游产物不会解锁下游阶段任务）
