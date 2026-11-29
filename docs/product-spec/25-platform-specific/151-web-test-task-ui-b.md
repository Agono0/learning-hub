# Web test contracts: task indicators, plan tomorrow, reminders dialog, repeat dialog, shortcuts settings

Grounded in `apps/web/tests/{task-indicators,task-plan-tomorrow,task-reminders-dialog,task-repeat-dialog,task-shortcuts-settings}.test.ts` (read this session).

### PLAT-1168 Task indicators suite contract

- **What it does:** tests/task-indicators.test.ts (99 lines) pins the shared task badges (S3-45): pure budget and deadline math plus SSR rendering of the estimated-versus-spent, priority, and deadline badges used by every task surface.
- **Repo placement:** `apps/web/tests/task-indicators.test.ts` over `src/components/tasks/TaskIndicators` (`DeadlineBadge`, `EstimateSpentBadge`, `PriorityBadge`, `deadlineDaysLeft`, `deadlineUrgency`, `estimateBudgetTone`, `estimateProgressFraction`, `humanMs`, `spentTotal`).
- **Rules:**
  - `spentTotal` sums the per-day spent map; `estimateProgressFraction` and `estimateBudgetTone` pin the budget thresholds and tones.
  - `deadlineDaysLeft` and `deadlineUrgency` pin day math against the fixed TODAY (2026-11-22).
  - `humanMs` renders durations in the calm house style.
  - All three badges render SSR-safe with comment markers stripped before assertion.
- **Acceptance:**
  - [ ] Budget tones and deadline urgency match their pinned boundaries.
- **Baseline:** [x] Implemented: `apps/web/tests/task-indicators.test.ts` shipped.
- **Dependencies:** PLAT-1156, PLAT-1158.
- **Notes:** One badge module serves every task surface; pinning the math here is what keeps row, detail, and board indicators identical.

### PLAT-1169 Task plan tomorrow suite contract

- **What it does:** tests/task-plan-tomorrow.test.ts (82 lines) pins the plan-for-tomorrow panel (S3-49): SSR-safe pre-mount state, the planned list, the calm empty state, and the honest preview.
- **Repo placement:** `apps/web/tests/task-plan-tomorrow.test.ts` over `src/components/tasks/PlanTomorrow` and `@learning-hub/core` (`taskItemSchema`, `TaskItem`).
- **Rules:**
  - The panel renders SSR-safe before mount (queries pending).
  - The planned list renders schema-parsed TaskItem fixtures.
  - The empty state stays calm (no alarm copy) and the preview is honest about what planning changes.
  - Due math itself is core-tested (tasks-plan-tomorrow.test.ts); this suite pins the panel surface.
- **Acceptance:**
  - [ ] Empty and populated fixtures render their distinct states.
- **Baseline:** [x] Implemented: `apps/web/tests/task-plan-tomorrow.test.ts` shipped.
- **Dependencies:** PLAT-1146, PLAT-1156.
- **Notes:** PlanTomorrow create bodies reuse the capture short-syntax grammar (PLAT-1156); one grammar, three doors.

### PLAT-1170 Task reminders dialog suite contract

- **What it does:** tests/task-reminders-dialog.test.ts (74 lines) pins the per-task reminders dialog (S3-48): offset label math, add-form validation, and SSR of closed and open states.
- **Repo placement:** `apps/web/tests/task-reminders-dialog.test.ts` over `src/components/tasks/TaskRemindersDialog` (`TaskRemindersDialog`, `offsetLabel`, `validateReminderForm`).
- **Rules:**
  - `offsetLabel` renders reminder offsets as human labels on pinned values.
  - `validateReminderForm` rejects invalid add forms and accepts the pinned valid ones.
  - Closed and open dialog states render SSR-safe over the kit Sheet.
  - Wire paths (POST/PATCH/DELETE over /api/tasks-reminders, settings PUT) are covered by the handler integration suites (PLAT-1162), not re-tested here.
- **Acceptance:**
  - [ ] Form validation boundaries match the pinned cases.
- **Baseline:** [x] Implemented: `apps/web/tests/task-reminders-dialog.test.ts` shipped.
- **Dependencies:** PLAT-1162, PLAT-1155.
- **Notes:** The split of responsibilities is explicit in the suite header: dialogs pin UI math, handler suites pin wire paths.

### PLAT-1171 Task repeat dialog suite contract

- **What it does:** tests/task-repeat-dialog.test.ts (124 lines) pins the repeat-config dialog (S3-47): draft derivation from a config row, validation rules, skip-date handling, and SSR of closed and created states.
- **Repo placement:** `apps/web/tests/task-repeat-dialog.test.ts` over `src/components/tasks/RepeatConfigDialog` (`RepeatConfigDialog`, `draftFromCfg`, `validateRepeatDraft`, `RepeatCfgRow`).
- **Rules:**
  - `draftFromCfg` derives an editable draft from an existing config row (weekly review fixture: cycle w, interval 2, start 2026-11-01).
  - `validateRepeatDraft` enforces interval bounds, day-key shapes, and end-after-start.
  - Skip dates are handled as first-class draft state.
  - Closed and created states render SSR-safe over the kit Sheet.
- **Acceptance:**
  - [ ] Each validation rule rejects its pinned invalid draft.
- **Baseline:** [x] Implemented: `apps/web/tests/task-repeat-dialog.test.ts` shipped.
- **Dependencies:** PLAT-1170, PLAT-1162.
- **Notes:** Repeat configs are where scheduling bugs compound; validation at the draft layer keeps bad cycles out of the database.

### PLAT-1172 Task shortcuts settings suite contract

- **What it does:** tests/task-shortcuts-settings.test.ts (34 lines) pins the shortcuts settings section (S3-35): SSR of the binding map rows with defaults, the capture affordance without recording, and the device-local store smoke.
- **Repo placement:** `apps/web/tests/task-shortcuts-settings.test.ts` over `src/components/settings/ShortcutsSection`.
- **Rules:**
  - SSR renders every default binding with its combo under the this-device heading: cursor down (j), cursor up, and the cheat sheet binding (?).
  - The capture affordance shows without entering recording mode on SSR.
  - Bindings are device-local; the core resolver is unit-tested separately (tasks-shortcuts.test.ts).
  - Assertions strip renderToString comment markers.
- **Acceptance:**
  - [ ] Every default binding row renders its combo.
  - [ ] SSR never starts in recording state.
- **Baseline:** [x] Implemented: `apps/web/tests/task-shortcuts-settings.test.ts` shipped.
- **Dependencies:** PLAT-1150.
- **Notes:** Device-local is the point: shortcut remaps follow the keyboard in front of the user, not their account.
