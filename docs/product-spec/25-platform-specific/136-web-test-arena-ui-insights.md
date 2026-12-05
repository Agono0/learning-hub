# Web test-encoded contracts: arena UI helpers and insights untested API

Grounded in `apps/web/tests/{arena-card-timeline,arena-export-buttons,arena-progress-panel,arena-run-estimate,insights-untested}.test.ts` (read this session).

### PLAT-1095 Arena card timeline contract

- **What it does:** tests/arena-card-timeline.test.ts (42 lines) pins the CardTimeline component helpers: `attemptTitle` and `speedTrendLabel` over the `CardTimelinePayload` shape.
- **Repo placement:** `apps/web/tests/arena-card-timeline.test.ts` over `src/components/arena/CardTimeline.tsx`.
- **Rules:**
  - `attemptTitle` words each attempt consistently from its payload fields; the wording is pinned.
  - `speedTrendLabel` derives the trend label from attempt timings; the thresholds are pinned.
  - The payload type is the contract with the arena API (PLAT-1040); helper behavior is pinned against realistic attempt objects.
  - Labels are deterministic; the same attempts word the same way every render.
- **Acceptance:**
  - [ ] Attempt titles match the pinned wording.
  - [ ] Trend labels match the pinned thresholds.
- **Baseline:** [x] Implemented: `apps/web/tests/arena-card-timeline.test.ts` shipped.
- **Dependencies:** PLAT-1040.
- **Notes:** Small display helpers get tests because they carry the arena's feedback voice; drift here confuses players.

### PLAT-1096 Arena export helpers contract

- **What it does:** tests/arena-export-buttons.test.ts (14 lines) pins the arena export helpers: endpoint paths per format and UTC-date file naming.
- **Repo placement:** `apps/web/tests/arena-export-buttons.test.ts` over the arena export helpers.
- **Rules:**
  - `arenaExportPath('csv')` and `arenaExportPath('json')` build the documented endpoint paths with the format query.
  - Export file names use the UTC date, so a download late in a local day still names the day the data belongs to.
  - Naming is deterministic: the same instant yields the same file name.
  - The paths are pinned literals; a route rename must update both sides together.
- **Acceptance:**
  - [ ] Both formats produce their documented paths.
  - [ ] A timestamp near midnight UTC names the UTC date.
- **Baseline:** [x] Implemented: `apps/web/tests/arena-export-buttons.test.ts` shipped.
- **Dependencies:** PLAT-1040.
- **Notes:** UTC naming avoids the "yesterday's export labeled today" confusion across timezones.

### PLAT-1097 Arena progress panel contract

- **What it does:** tests/arena-progress-panel.test.ts (83 lines) pins the ArenaProgressPanel helpers: `bestsLines`, `heatmapWeeks`, and `rankCaption` over the `ProgressPayload` shape.
- **Repo placement:** `apps/web/tests/arena-progress-panel.test.ts` over `src/components/arena/ArenaProgressPanel.tsx`.
- **Rules:**
  - `bestsLines` renders the player's personal bests from the payload; the lines are pinned against a realistic rank object.
  - `heatmapWeeks` builds the activity heatmap weeks from run history; week bucketing follows the shared day semantics.
  - `rankCaption` words the current rank from points; the wording ladder is pinned.
  - All helpers are pure over the payload; the panel holds no fetch logic.
- **Acceptance:**
  - [ ] Bests lines match the payload's bests.
  - [ ] Heatmap weeks bucket correctly.
  - [ ] Rank captions match the points ladder.
- **Baseline:** [x] Implemented: `apps/web/tests/arena-progress-panel.test.ts` shipped.
- **Dependencies:** PLAT-1040; core arena progression engine.
- **Notes:** Pure helpers over a typed payload keep the panel testable in node, no DOM needed.

### PLAT-1098 Arena run estimate contract

- **What it does:** tests/arena-run-estimate.test.ts (18 lines) pins `runEstimateText`: honest run-time estimates with and without personal history.
- **Repo placement:** `apps/web/tests/arena-run-estimate.test.ts` over the run estimate helper.
- **Rules:**
  - With no history (`sampleRuns: 0`, no median), the text says "typical pace": the estimate is generic and says so.
  - With history, the text names the sample size: "your pace over 7 runs" for a 7-run median.
  - The estimate never presents a generic figure as personal; the wording distinguishes the two cases.
  - The median pace comes from the player's own recorded runs only.
- **Acceptance:**
  - [ ] No-history text says typical pace.
  - [ ] History text names the sample size.
- **Baseline:** [x] Implemented: `apps/web/tests/arena-run-estimate.test.ts` shipped.
- **Dependencies:** PLAT-1040.
- **Notes:** Naming the sample size is calibrated honesty: a 3-run average is not a baseline, and the UI says how much it knows.

### PLAT-1099 Insights untested API contract

- **What it does:** tests/insights-untested.test.ts (96 lines) pins GET /api/insights/untested end-to-end: the "Read but never tested" panel over an isolated temp database.
- **Repo placement:** `apps/web/tests/insights-untested.test.ts` over the insights untested route.
- **Rules:**
  - The response shape is zod-validated; the contract is the documented schema, not a snapshot.
  - The zero-card filter works: creating a SQ3R card for a source removes that source from the panel.
  - Ordering is most-recently-opened first, and the list caps at 20 rows.
  - The isolated database comes from an empty temp file: `ensureSchema()` creates every table and runs migrations on first open.
- **Acceptance:**
  - [ ] A source with a new SQ3R card leaves the panel.
  - [ ] The list caps at 20.
  - [ ] The response validates against its schema.
- **Baseline:** [x] Implemented: `apps/web/tests/insights-untested.test.ts` shipped.
- **Dependencies:** DISC-527 (repo contract), DISC-524.
- **Notes:** API-level coverage of the same coverage repo; repo and route each pin their half.
