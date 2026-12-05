# Web test contracts: task counter stats, evaluation sheet, focus-mode picker, idle dialog, impact lazy chart

Grounded in `apps/web/tests/{task-counter-stats,task-evaluation-sheet,task-focus-mode-picker,task-idle-dialog,task-impact-lazy}.test.ts` (read this session).

### PLAT-1163 Task counter stats suite contract

- **What it does:** tests/task-counter-stats.test.ts (73 lines) pins the counter stats panel (S3-31 UI): sparkline window math, streak badges via core counterStreak, the tap affordance, and the honest empty state.
- **Repo placement:** `apps/web/tests/task-counter-stats.test.ts` over `src/components/tasks/CounterStatsPanel` (`CounterStatsPanel`, `sparkline`, `sparklineFrom`, `CounterRow`).
- **Rules:**
  - Sparkline math windows over days relative to a fixed TODAY (2026-11-22), so render is deterministic.
  - Streak badges come from core `counterStreak`, not reimplemented in the component (shared with PLAT-1153).
  - Archived counters stay out of the active panel; the tap affordance and the honest empty state render on their fixtures.
- **Acceptance:**
  - [ ] Sparkline windows pin against the fixed-TODAY fixture.
  - [ ] Archived rows never appear as tappable counters.
- **Baseline:** [x] Implemented: `apps/web/tests/task-counter-stats.test.ts` shipped.
- **Dependencies:** PLAT-1153.
- **Notes:** Counter fixtures include an archived row on purpose: the panel's filter is part of the contract, not an accident of the data.

### PLAT-1164 Task evaluation sheet suite contract

- **What it does:** tests/task-evaluation-sheet.test.ts (57 lines) pins the evaluation sheet (S3-50): energy and impact scale definitions, tone rules, SSR with picker chips, seeded values via the metrics GET, and the honest disabled save.
- **Repo placement:** `apps/web/tests/task-evaluation-sheet.test.ts` over `src/components/tasks/EvaluationSheet` (`EvaluationSheet`, `ENERGY_SCALE`, `IMPACT_SCALE`, `energyTone`).
- **Rules:**
  - ENERGY_SCALE and IMPACT_SCALE define the picker scales; `energyTone` maps values to tones deterministically.
  - SSR renders the picker chips; seeded values arrive through the metricDays handler contract (S3-19).
  - The save action renders honestly disabled when nothing can be saved.
- **Acceptance:**
  - [ ] Scale definitions and tone mapping match their pinned fixtures.
  - [ ] Disabled-save state renders without a value selected.
- **Baseline:** [x] Implemented: `apps/web/tests/task-evaluation-sheet.test.ts` shipped.
- **Dependencies:** PLAT-1147, PLAT-1162.
- **Notes:** Evaluation feeds the same metricDays read model the metrics page folds (PLAT-1148); one contract serves both.

### PLAT-1165 Task focus-mode picker suite contract

- **What it does:** tests/task-focus-mode-picker.test.ts (47 lines) pins the focus-mode picker (S3-32, S3-80, S3-34): strategy chips, flowtime and countdown guidance copy, the honest no-estimate hint, and strategyFocusMinutes.
- **Repo placement:** `apps/web/tests/task-focus-mode-picker.test.ts` over `src/components/tasks/FocusModePicker` (`FocusModePicker`, `strategyFocusMinutes`).
- **Rules:**
  - SSR renders the strategy chips plus flowtime and countdown guidance copy; interpolated JSX text is asserted after stripping renderToString comment markers.
  - With no estimate on the bound task, the picker shows the honest no-estimate hint instead of implying a computed duration.
  - `strategyFocusMinutes` pins the strategy-to-minutes mapping; the underlying strategy math is core-tested (tasks-focus-modes.test.ts).
- **Acceptance:**
  - [ ] The no-estimate hint renders for an estimate-less bound task.
- **Baseline:** [x] Implemented: `apps/web/tests/task-focus-mode-picker.test.ts` shipped.
- **Dependencies:** PLAT-1164, DISC-641.
- **Notes:** Guidance copy is part of the contract: flowtime versus countdown is a real behavioral choice, not decoration.

### PLAT-1166 Task idle dialog suite contract

- **What it does:** tests/task-idle-dialog.test.ts (83 lines) pins the idle-classify dialog (S3-78): the three verdicts (active never opens, break and discard render their actions), the suppression note, and gap-minutes math.
- **Repo placement:** `apps/web/tests/task-idle-dialog.test.ts` over `src/components/tasks/IdleClassifyDialog` (`IdleClassifyDialog`, `gapMinutes`, `shouldPrompt`) and `@learning-hub/core` (`IdleClassification`).
- **Rules:**
  - Verdict active never opens the dialog (idleMs 90s, subtractMs 0 fixture).
  - Verdicts suggest-break (5 minute idle) and discard render their respective actions.
  - A suppressed classification carries its suppression note.
  - `gapMinutes` converts idle milliseconds to whole gap minutes; `shouldPrompt` pins the prompt predicate; the gate math itself is core-tested (tasks-idle.test.ts).
- **Acceptance:**
  - [ ] Active verdicts produce no dialog markup.
  - [ ] Break and discard verdicts render distinct actions.
- **Baseline:** [x] Implemented: `apps/web/tests/task-idle-dialog.test.ts` shipped.
- **Dependencies:** PLAT-1165.
- **Notes:** Idle classification decides whether tracked time survives a gap; the dialog is where the user, not the timer, makes the call.

### PLAT-1167 Task impact lazy chart suite contract

- **What it does:** tests/task-impact-lazy.test.ts (56 lines) pins ImpactStars SSR against the existing fill matrix and the LazyChart toggle contract (deferred by default, ready-gated, expand and collapse in place).
- **Repo placement:** `apps/web/tests/task-impact-lazy.test.ts` over `src/components/tasks/{ImpactStars,LazyChart}`.
- **Rules:**
  - ImpactStars SSR matches the starFill matrix already pinned in PLAT-1147.
  - LazyChart defers by default: children do not render until opened.
  - The ready flag gates expansion; expand and collapse happen in place without unmounting the container.
  - SSR assertions strip renderToString comment markers before matching.
- **Acceptance:**
  - [ ] Default-closed charts render no chart probe in SSR.
  - [ ] The ready gate blocks expansion when not ready.
- **Baseline:** [x] Implemented: `apps/web/tests/task-impact-lazy.test.ts` shipped.
- **Dependencies:** PLAT-1147.
- **Notes:** Deferred charts keep long task pages cheap; the ready gate stops charts from mounting against unloaded data.
