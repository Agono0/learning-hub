# Web test contracts: task summary table, tracked indicator, tracking reminder, trash view, view customizer

Grounded in `apps/web/tests/{task-summary-table,task-tracking-indicator,task-tracking-reminder,task-trash-view,task-view-customizer}.test.ts` (read this session).

### PLAT-1173 Task summary table suite contract

- **What it does:** tests/task-summary-table.test.ts (97 lines) pins the task summary table (S3-46): per-project rollup math over leaf-only per-task totals (S3-88), plus SSR rendering of both tables and the honest empty state.
- **Repo placement:** `apps/web/tests/task-summary-table.test.ts` over `src/components/tasks/TaskSummaryTable` (`TaskSummaryTable`, `parentIdsOf`, `sumByProject`, `SummaryTask`).
- **Rules:**
  - Rollups count leaf tasks only: parent totals never double-count their subtasks.
  - `parentIdsOf` derives the parent id set from the task list; `sumByProject` folds session logs into per-project totals.
  - Both summary tables render SSR-safe; the empty state renders honestly when no logs exist.
- **Acceptance:**
  - [ ] Leaf-only rollup matches the pinned nested-task fixture.
- **Baseline:** [x] Implemented: `apps/web/tests/task-summary-table.test.ts` shipped.
- **Dependencies:** PLAT-1151, PLAT-1158.
- **Notes:** Leaf-only accounting is the S3-88 semantic; a parent with timed subtasks must not inflate project totals.

### PLAT-1174 Task tracking indicator suite contract

- **What it does:** tests/task-tracking-indicator.test.ts (54 lines) pins the tracked-task indicator chip (S3-77 UI): minute math and SSR rendering of the on-surface chip.
- **Repo placement:** `apps/web/tests/task-tracking-indicator.test.ts` over `src/components/tasks/TrackedTaskIndicator` (`TrackedTaskIndicator`, `spentTodayMs`, `wholeMinutes`).
- **Rules:**
  - `spentTodayMs` reads only today's entry from the per-day map; a missing day reads 0.
  - `wholeMinutes` rounds up: any tracked time counts as at least 1 minute (30s yields 1, 90s yields 2).
  - The chip renders SSR-safe; the tracked-title half ships separately as useTrackedTitle (S3-43).
- **Acceptance:**
  - [ ] Day-map reading and round-up minute math hold on the pinned values.
- **Baseline:** [x] Implemented: `apps/web/tests/task-tracking-indicator.test.ts` shipped.
- **Dependencies:** PLAT-1168.
- **Notes:** Rounding up is deliberate: a tracked task never shows 0m, which would read as untracked.

### PLAT-1175 Task tracking reminder suite contract

- **What it does:** tests/task-tracking-reminder.test.ts (80 lines) pins the tracking-reminder dialog (S3-51): untracked-set math (counters not logged today, metric keys missing from the day row) and SSR of rows, taps, and the all-clear state.
- **Repo placement:** `apps/web/tests/task-tracking-reminder.test.ts` over `src/components/tasks/TrackingReminderDialog` (`TrackingReminderDialog`, `filterUntracked`, `untrackedMetricKeys`).
- **Rules:**
  - `filterUntracked` returns counters with no log today against the fixed TODAY.
  - `untrackedMetricKeys` returns metric keys missing from the day row.
  - The dialog renders one row per untracked item with its tap action; the all-clear state renders when nothing is untracked.
  - The tap wire path is the counters increment handler contract (PLAT-1162).
- **Acceptance:**
  - [ ] Untracked filtering matches the pinned log and day-row fixtures.
- **Baseline:** [x] Implemented: `apps/web/tests/task-tracking-reminder.test.ts` shipped.
- **Dependencies:** PLAT-1153, PLAT-1162.
- **Notes:** The reminder is a nudge surface, not an enforcement one; all-clear is a first-class rendered state, not an absent dialog.

### PLAT-1176 Task trash view suite contract

- **What it does:** tests/task-trash-view.test.ts (77 lines) pins the trash store and view (S3-76): the window-guarded device-local round-trip contract, closed-clock honesty, empty state, and per-row days-left badges.
- **Repo placement:** `apps/web/tests/task-trash-view.test.ts` over `src/lib/task-trash` (`expiredTrashIds`, `listTrashEntries`, `purgeExpiredEntries`, `putTrashEntry`, `removeTrashEntry`, `restoreFromTrash`), `src/lib/task-view-settings` (`defaultTaskViewSettings`), and `src/components/tasks/TrashView` (`TrashView`, `expiryTone`).
- **Rules:**
  - Off-storage reads (SSR, private mode) return empty and never throw.
  - The store round-trips entries device-locally; expired ids compute from the TTL; purge removes exactly the expired set.
  - The view renders the closed-clock honesty (no render-time clock reads), the empty state, and per-row days-left badges via `expiryTone`.
  - TTL math itself is core-tested (tasks-trash.test.ts).
- **Acceptance:**
  - [ ] Off-storage behavior fails open to empty without throwing.
  - [ ] Purge touches only expired entries.
- **Baseline:** [x] Implemented: `apps/web/tests/task-trash-view.test.ts` shipped.
- **Dependencies:** PLAT-1159, PLAT-1150.
- **Notes:** Trash is device-local by design; restore moves an entry back through the same store API the archive route mirrors (PLAT-1159).

### PLAT-1177 Task view customizer suite contract

- **What it does:** tests/task-view-customizer.test.ts (94 lines) pins the task-view customizer (S3-44) and save-as-view bar (S3-85): SSR of the show/hide/sort/group panel and save capture bar, plus the device-local settings store contract.
- **Repo placement:** `apps/web/tests/task-view-customizer.test.ts` over `src/lib/task-view-settings` (`defaultTaskViewSettings`, `taskViewSettingsSchema`), `src/components/tasks/TaskViewCustomizer`, and `src/components/tasks/SaveViewBar`.
- **Rules:**
  - Defaults are pinned: estimate, priority, deadline, and tags shown; project hidden; manual order; flat list.
  - The store round-trips settings and falls back to defaults on corruption (window-guarded, so off-storage reads exercise the default path).
  - The customizer panel renders show/hide, sort, and group controls SSR-safe; the SaveViewBar renders the capture affordance.
  - Settings validate against taskViewSettingsSchema.
- **Acceptance:**
  - [ ] The defaults object matches its pinned shape exactly.
  - [ ] Corrupted storage reads as defaults.
- **Baseline:** [x] Implemented: `apps/web/tests/task-view-customizer.test.ts` shipped.
- **Dependencies:** PLAT-1150, PLAT-1176.
- **Notes:** Same local-store posture as bookmarks and trash: device-local, fail open to defaults, never crash on corruption.
