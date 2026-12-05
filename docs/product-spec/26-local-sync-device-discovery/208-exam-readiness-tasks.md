# Device sync: exam prep, retention planner, tasks and readiness (exam prep studio, prep day, apply panel, multi select bar, readiness studio)

Grounded in `apps/web/src/components/{exam-prep/ExamPrepStudio,exam-prep/PrepDay,retention-planner/ApplyPanel,tasks/MultiSelectBar,readiness/ReadinessStudio}.tsx` (read this session).

### DISC-911 Exam prep studio contract

- **What it does:** ExamPrepStudio.tsx (221 lines) shows a day-by-day review schedule the memory model suggests for a picked exam or date.
- **Repo placement:** `apps/web/src/components/exam-prep/ExamPrepStudio.tsx`.
- **Rules:**
  - Read-only: nothing is scheduled or answered for the user; every number sits next to its assumptions (via `AssumptionsBlock`), and the baseline stays apart from the scenario.
  - Inputs: exam id or a date, per-day capacity (default 30), target retention (default 85), and rest days.
  - Data comes through the apiGet transport seam (PLAT-1375) with react-query; days render through `PrepDay` (DISC-912).
- **Acceptance:**
  - [ ] Picking an exam renders the suggested schedule with assumptions visible.
  - [ ] No write endpoint is called from this component.
- **Baseline:** [x] Implemented: `apps/web/src/components/exam-prep/ExamPrepStudio.tsx` shipped.
- **Dependencies:** exam-prep API route; AssumptionsBlock; PrepDay (DISC-912); transport seam (PLAT-1375).
- **Notes:** Read-only is the core honesty rule from the header.

### DISC-912 Prep day contract

- **What it does:** PrepDay.tsx (74 lines) renders one study day: how many reviews, and the cards in order; rest days say so.
- **Repo placement:** `apps/web/src/components/exam-prep/PrepDay.tsx`.
- **Rules:**
  - The day label is computed in UTC (`WEEKDAY` index over `dateT00:00:00Z`) so labels never shift with the viewer's timezone.
  - Each day is a collapsible details element with `data-testid="prep-day"`, a min-height-11 summary, and a today marker.
  - Card lists are capped by `MAX_LIST` from the shared exam-prep types, with review links built by `reviewHref`.
- **Acceptance:**
  - [ ] A rest day renders as a rest day.
  - [ ] The weekday label matches the date in UTC regardless of local timezone.
- **Baseline:** [x] Implemented: `apps/web/src/components/exam-prep/PrepDay.tsx` shipped.
- **Dependencies:** exam-prep shared types; Badge from the ui kit.
- **Notes:** Consumed by ExamPrepStudio (DISC-911).

### DISC-913 Retention apply panel contract

- **What it does:** ApplyPanel.tsx (227 lines) applies a candidate desired retention to the global setting after an explicit confirm.
- **Repo placement:** `apps/web/src/components/retention-planner/ApplyPanel.tsx`.
- **Rules:**
  - Applies through the existing settings endpoint only: no reschedule, no weights changes.
  - The current global value is read from `GET /api/settings` (`settings.desiredRetention`) before showing the change.
  - Applied records persist under the planner's `APPLIED_KEY`, typed as `AppliedRecord`.
  - Explicit confirm is required before the PUT; the header states this rule directly.
- **Acceptance:**
  - [ ] Applying without confirmation is impossible.
  - [ ] After applying, the global setting matches the candidate and the record is stored.
- **Baseline:** [x] Implemented: `apps/web/src/components/retention-planner/ApplyPanel.tsx` shipped.
- **Dependencies:** `/api/settings` route; apiGet/apiSend transport seam (PLAT-1375); `CardCoverage` from `@learning-hub/core`.
- **Notes:** Scope is deliberately narrow: retention value only.

### DISC-914 Tasks multi select bar contract

- **What it does:** MultiSelectBar.tsx (54 lines) is the bulk-action bar for selected tasks.
- **Repo placement:** `apps/web/src/components/tasks/MultiSelectBar.tsx`.
- **Rules:**
  - Appears fixed above the tab bar only when a selection exists, showing count, the two calm primaries (complete, won't-do), and clear.
  - Everything else (project and tag moves) stays in the detail panel: one primary action per state, per the repo's design-law note, recorded descriptively.
  - Bulk operations go through `/api/tasks/bulk`, the single batch path.
  - The header references the repo's S3-20 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] The bar is hidden with an empty selection.
  - [ ] Complete and won't-do each hit the bulk endpoint once for the whole selection.
- **Baseline:** [x] Implemented: `apps/web/src/components/tasks/MultiSelectBar.tsx` shipped.
- **Dependencies:** `/api/tasks/bulk` route; Button from the ui kit.
- **Notes:** Props are count, busy, and the three callbacks; no fetching inside.

### DISC-915 Readiness studio contract

- **What it does:** ReadinessStudio.tsx (223 lines) estimates how much of the user's card memory the model expects them to recall on exam day.
- **Repo placement:** `apps/web/src/components/readiness/ReadinessStudio.tsx`.
- **Rules:**
  - Read-only; figures are model estimates, and the page says so next to them via `AssumptionsBlock`.
  - Inputs: an exam or a date, plus a review scenario whose kind union is on-schedule (review every card the day it is due), capacity (review at most N cards a day), or none (stop reviewing today), labelled through a Record keyed on the union.
  - Renders through `ReadinessGauge` and `ReadinessTable` with the shared readiness types.
  - Data comes through the apiGet transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] Each scenario kind renders with its label and estimate.
  - [ ] The model-estimate caveat is visible beside the figures.
- **Baseline:** [x] Implemented: `apps/web/src/components/readiness/ReadinessStudio.tsx` shipped.
- **Dependencies:** readiness API route; AssumptionsBlock, ReadinessGauge, ReadinessTable; transport seam (PLAT-1375).
- **Notes:** Record-keyed-on-union labels per the family pattern (PLAT-1375).
