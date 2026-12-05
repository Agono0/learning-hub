# Core test contracts: tasks C (subtasks, summary, time tracking, today, undo)

Grounded in `packages/core/tests/{tasks-subtasks,tasks-summary,tasks-time-tracking,tasks-today,tasks-undo}.test.ts` (read this session).

### DISC-713 Tasks subtasks contract

- **What it does:** tests/tasks-subtasks.test.ts (157 lines) pins core subtasks: the one-nesting-level invariant and parent aggregation (time maps merge, estimates sum, progress badge math) (S3-04).
- **Repo placement:** `packages/core/tests/tasks-subtasks.test.ts` over `src/tasks` (taskItemSchema, TaskDomainError) and the subtasks module (aggregateSubtasks, attachSubtask, canHaveSubtasks, detachSubtask).
- **Rules:**
  - Exactly one nesting level: canHaveSubtasks rejects grandchildren with TaskDomainError.
  - Aggregation merges per-day time maps, sums estimates, and computes the progress badge.
  - attach and detach keep parent and child consistent.
- **Acceptance:**
  - [ ] A second nesting level rejects with TaskDomainError.
  - [ ] Aggregates match pinned child sets.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-subtasks.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** One level is a product decision enforced in core, so no client can accidentally build a tree.

### DISC-714 Tasks daily summary contract

- **What it does:** tests/tasks-summary.test.ts (90 lines) pins the daily summary builder: deterministic share text from tasks, the day's logs, and the evaluation row (S3-79).
- **Repo placement:** `packages/core/tests/tasks-summary.test.ts` over `src/tasks/summary` (dailySummaryText) with TimeLog and TaskItem types, DAY pinned at 2026-11-22.
- **Rules:**
  - Output is deterministic for the same inputs.
  - The zero state is honest: no fake accomplishments.
  - Top tasks are leaf-aware; the evaluation line appears only when an evaluation row exists.
- **Acceptance:**
  - [ ] An empty day renders its pinned honest text.
  - [ ] No evaluation line renders without an evaluation row.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-summary.test.ts` shipped.
- **Dependencies:** DISC-715.
- **Notes:** The summary is shareable text, so determinism and honesty are the whole contract.

### DISC-715 Tasks time-tracking contract

- **What it does:** tests/tasks-time-tracking.test.ts (190 lines) pins the time-tracking core: session normalization, per-day map merges, the break guard, deterministic recomputation, and tick-indicator formatting (S3-10).
- **Repo placement:** `packages/core/tests/tasks-time-tracking.test.ts` over `src/tasks` and `src/tasks/time-tracking` (addTimeToDay, applyTick, dayKeyOf).
- **Rules:**
  - Sessions normalize into per-day maps keyed by dayKeyOf.
  - The break guard rejects overlapping or impossible sessions.
  - Recomputation from raw logs is deterministic; tick formatting pins the indicator display.
- **Acceptance:**
  - [ ] Recomputed totals equal incremental totals on pinned logs.
  - [ ] Break-guard violations reject.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-time-tracking.test.ts` shipped.
- **Dependencies:** DISC-705, PLAT-1156.
- **Notes:** Per-day maps are the sync-friendly shape: merges are associative, so two devices' logs combine without coordination.

### DISC-716 Tasks today contract

- **What it does:** tests/tasks-today.test.ts (114 lines) pins Today membership: the due-date-only rule, overdue semantics (done and won't-do exempt), and the view and count helpers (S3-65).
- **Repo placement:** `packages/core/tests/tasks-today.test.ts` over the today module (dueDayOf, isOverdueTask, isTodayTask, overdueTasks).
- **Rules:**
  - Today membership is due-date-only; no other field pulls a task into Today.
  - Overdue applies to open tasks only: done and won't-do are exempt.
  - View and count helpers agree with the membership predicates.
- **Acceptance:**
  - [ ] Done and won't-do tasks never appear overdue.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-today.test.ts` shipped.
- **Dependencies:** DISC-704.
- **Notes:** The due-date-only rule keeps Today meaningful: priorities and flags have their own views.

### DISC-717 Tasks undo contract

- **What it does:** tests/tasks-undo.test.ts (108 lines) pins the undo core: stack bounds and order, entry validation, and the stale-guarded update reversal (S3-13).
- **Repo placement:** `packages/core/tests/tasks-undo.test.ts` over the undo module (peekUndo, popUndo, pushUndo, reverseUpdateOp).
- **Rules:**
  - The stack is bounded; oldest entries drop past the bound.
  - Entries validate on push; pop order is last-in-first-out.
  - reverseUpdateOp undoes an update only when the task still matches the entry's stale guard (PLAT-1142).
- **Acceptance:**
  - [ ] A stale entry refuses to revert.
  - [ ] Stack overflow drops the oldest entry.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-undo.test.ts` shipped.
- **Dependencies:** PLAT-1142, PLAT-1156.
- **Notes:** The stale guard is what makes undo safe in a synced system: reverting a task another device changed would resurrect deleted state.
