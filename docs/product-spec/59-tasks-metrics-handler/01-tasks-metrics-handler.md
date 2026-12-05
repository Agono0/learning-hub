# 59.1 Tasks metrics handler

**Status:** reachable - `apps/web/app/metrics/page.tsx` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/tasks-metrics/route.ts` (47 lines, read in full), `apps/web/src/components/tasks/EvaluationSheet.tsx` (163 lines, read in full) and the consumption site in `apps/web/app/metrics/page.tsx`. Task core is owned by folder 12 and the metrics page surface by its folder 25 test entries; this file covers the /api/tasks-metrics handler and its two consumers, which no existing entry describes.

### TKM-101 /api/tasks-metrics: range reads and the merge-vs-replace upsert

- **Parent / sub-features:** area 59 tasks metrics handler. Children TKM-102.
- **What it does:** One per-day record store for the charts and the daily evaluation: GET returns metric days over a date range, POST upserts a single day, merging numeric metric keys while replacing the qualitative fields.
- **Rules and edge cases:**
  1. GET validates `from` and `to` as optional `calendarDay` query params and answers `{ days }` from `listMetricDays({ from, to })`; with neither param it returns every recorded day.
  2. POST validates `day` (required calendarDay), `metrics` (a string-to-number record), `impact` (integer 1 to 4, nullable), `energy` (integer 1 to 3, nullable) and `reflection` (max 2000 chars, nullable).
  3. The upsert is asymmetric by design: `metrics` entries MERGE per key with per-key addition (repeated writes accumulate a counter), while `impact`, `energy` and `reflection` REPLACE when given. This is the handler's documented contract (S3-19, S3-30, S3-50) and the reason counter-style clients and the evaluation sheet can share one endpoint.
  4. Errors go through `taskErrorResponse`, the shared tasks-handler error mapping.
  5. The store lives in `@learning-hub/db` (`listMetricDays`, `upsertMetricDay`); the handler is a thin validated shell with no computation of its own.
  6. A POST may carry any subset of the optional fields; omitted fields leave the stored day untouched within the upsert's merge/replace rules.
- **Data:** the metric-day row (day, metrics record, impact, energy, reflection).
- **API and events:** `GET` and `POST /api/tasks-metrics`.
- **UI:** none directly; consumed by the EvaluationSheet and the /metrics page (TKM-102).
- **Repo placement:** `apps/web/src/server/handlers/tasks-metrics/route.ts` (GET lines 20 to 24, POST lines 38 to 47, schemas lines 16 to 18 and 27 to 33).
- **Dependencies:** TKM-102; folder 12 task core; `@learning-hub/db`.
- **Acceptance:**
  - [ ] Two POSTs with the same metric key add their values.
  - [ ] A second POST with a new impact replaces the stored one.
  - [ ] An impact of 0 or 5 is a validation 400.
- **Test plan:** handler tests for the merge-vs-replace asymmetry and the bounds.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/tasks-metrics/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** reflection text keeps its own script; the contract is script-neutral.

### TKM-102 The consumers: daily evaluation sheet and the impact-star strip

- **Parent / sub-features:** TKM-101. Children: none.
- **What it does:** The EvaluationSheet is the daily reflection editor (impact and energy pickers plus a note), and the /metrics page renders the last seven days' impact as a star strip; both read and write through this handler.
- **Rules and edge cases:**
  1. The sheet loads the persisted row with `GET /api/tasks-metrics?from={day}&to={day}` and seeds the local state once, only while the field is untouched (null pickers and an empty note), so a late load never overwrites an in-progress edit.
  2. The impact scale is SP parity (1 Drifted, 2 Some progress, 3 Good progress, 4 Deep work landed) and energy 1 to 3 (Running low, Steady, Charged); `energyTone` maps low energy to warning, never danger: tiredness is information, not failure.
  3. Save POSTs `{ day, impact, energy, reflection }` with a blank note sent as null; the button is disabled while saving or while all three fields are empty, and success and failure land in `role="status"` / `role="alert"` lines.
  4. The pickers are real `radiogroup` / `radio` controls with `aria-checked`, not styled checkboxes.
  5. The /metrics page fetches the same range as its chart window (`['tasks-metrics', 'strip', rangeStart, today]`) and renders the last 7 rows as `MM-DD` plus `ImpactStars`; the empty state invites the first rating. A save invalidates the `tasks-metrics` query key so the strip refreshes.
  6. The page's header comment still says the metrics handler can feed additional series "when it lands"; it has landed (this file), so that comment is stale and only the impact strip consumes it today.
- **Data:** `MetricDayRow` (day, metrics, impact, energy, reflection).
- **API and events:** `GET` and `POST /api/tasks-metrics` (TKM-101).
- **UI:** the evaluation panel (Sparkles header "How did {day} land?", two fieldsets, TextArea with maxLength 2000) and the star strip.
- **Repo placement:** `apps/web/src/components/tasks/EvaluationSheet.tsx` (read in full); `apps/web/app/metrics/page.tsx` (query lines 146 to 155, strip and sheet lines 364 to 386).
- **Dependencies:** TKM-101; folder 12 task core.
- **Acceptance:**
  - [ ] A late-loading row never overwrites an edit in progress.
  - [ ] Save is disabled with all fields empty.
  - [ ] A save refreshes the star strip via query invalidation.
- **Test plan:** component tests for the seed-once effect and the disabled logic (pure helpers IMPACT_SCALE, ENERGY_SCALE, energyTone are exported for tests).
- **Sources:** repo verified at 6324989: `apps/web/src/components/tasks/EvaluationSheet.tsx`, `apps/web/app/metrics/page.tsx`.
- **Baseline:** [x] implemented: both consumers ship.
- **Arabic and RTL:** the reflection note and scale labels keep their own script; labels are English literals.
