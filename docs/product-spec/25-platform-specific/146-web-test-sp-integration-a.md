# Web test contracts: SP boards, finish-day, impact stars, metrics, planner board

Grounded in `apps/web/tests/{sp-boards-integration,sp-finish-day-integration,sp-impact-stars,sp-metrics-integration,sp-planner-board-integration}.test.ts` (read this session).

### PLAT-1145 SP boards integration suite contract

- **What it does:** tests/sp-boards-integration.test.ts pins the Boards page end to end: SSR-safe render of the shell, the device-local custom-view store, and core board glue over real handler data shapes including the drag-to-PATCH payload contract.
- **Repo placement:** `apps/web/tests/sp-boards-integration.test.ts` over `app/boards/page`, `src/lib/board-views`, and `@learning-hub/core/boards` (`applyChip`, `buildBoard`, `eisenhowerBoardView`, `kanbanBoardView`).
- **Rules:**
  - SSR render with a never-resolving fetch produces the loading shell: header, rule-chip contract, and the three view tabs, with no data-only regions while queries are pending and no storage or clock reads at render time.
  - The board-views store roundtrips saved views, degrades gracefully on corrupted storage, and enforces its cap.
  - `buildBoard` folds a task list in the GET /api/tasks shape (repo rows parsed through `taskItemSchema`) into both the built-in Kanban and Eisenhower boards.
  - A drag's `applyChip` result is exactly the PATCH payload the tasks handler accepts (the S3-16 handler contract).
  - The suite is part of the repo's renderToString sweep over the SP pages (recorded as the S3-42 sweep) and asserts static strings directly because renderToString splits interpolated JSX text with comment markers.
- **Acceptance:**
  - [ ] SSR shell renders with queries pending and hydration matches.
  - [ ] A chip application from a drag equals the handler's PATCH body shape.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-boards-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, PLAT-983, PLAT-1144.
- **Notes:** The sweep tests double as hydration-safety guards: anything read at render time that differs server to client fails here first.

### PLAT-1146 SP finish-day integration suite contract

- **What it does:** tests/sp-finish-day-integration.test.ts pins the finish-day flow (S3-29): SSR-safe render of /tasks/finish-day, tomorrow-key math, the reschedule PATCH contract, and the celebration line mapping from the handler response.
- **Repo placement:** `apps/web/tests/sp-finish-day-integration.test.ts` over `app/tasks/finish-day/page` (`tomorrowOf`, `FinishDayResponse`).
- **Rules:**
  - SSR render with pending queries shows the close button and the skeleton branch shaped like the summary cards (animate-pulse), with no clock reads at render.
  - `tomorrowOf` is exactly plus one calendar day, including month rollover (2026-03-31 to 2026-04-01).
  - The celebration line maps the handler response: completedThatDay length into the tasks-done count and trackedMs into hours tracked; archive buckets (archived, promoted, restored) come through as arrays.
  - The reschedule payload is a due-only PATCH with dueWithTime false, pinning the exclusivity rule that tomorrow-due tasks are structurally absent from Today.
  - PlanTomorrow's create body posts `due` as the tomorrow date in the same short date grammar the Today bar uses (YYYY-MM-DD).
- **Acceptance:**
  - [ ] Month-rollover tomorrow math holds.
  - [ ] Reschedule and create payloads match the handler grammar.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-finish-day-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-987.
- **Notes:** dueWithTime false on reschedule is the mechanism behind the Today view's invariant; the suite pins it as a literal payload shape.

### PLAT-1147 SP impact stars suite contract

- **What it does:** tests/sp-impact-stars.test.ts pins ImpactStars (S3-96): the fill matrix across the 1-4 scale and unrated states, clamping, and the SSR render carrying the rating in its accessible name.
- **Repo placement:** `apps/web/tests/sp-impact-stars.test.ts` over `src/components/tasks/ImpactStars` (`ImpactStars`, `starFill`).
- **Rules:**
  - On the 1-4 scale exactly `impact` stars fill: impact 3 yields filled, filled, filled, hollow; impact 1 yields one filled; impact 4 yields all filled.
  - Unrated (null or below 1) renders all four hollow.
  - Over-range impact clamps to the scale (impact 5 still fills star 4).
  - The SSR render carries the rating in the a11y name and decorates filled stars with the accent token.
- **Acceptance:**
  - [ ] The fill matrix holds for every (impact, position) pair including null and over-range.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-impact-stars.test.ts` shipped.
- **Dependencies:** PLAT-1145.
- **Notes:** A pure-function matrix plus one SSR assertion; the a11y name is the part sighted users never see and tests must keep.

### PLAT-1148 SP metrics integration suite contract

- **What it does:** tests/sp-metrics-integration.test.ts pins the Metrics page (S3-30): SSR-safe render of the shell with no clock reads, and the chart-input glue from handler payload shapes into per-day records.
- **Repo placement:** `apps/web/tests/sp-metrics-integration.test.ts` over `app/metrics/page` and `@learning-hub/core/metrics` (`metricDaysFromSessions`).
- **Rules:**
  - SSR render with a never-resolving fetch produces the shell with both series sections (Tracked time, Reviews) and the honest empty-state copy while queries are pending.
  - Ranges and `today` are effect-set: a spy on Date.prototype.toISOString is never called during render (hydration-safe).
  - Session-log rows in the S3-18 shape fold through `metricDaysFromSessions` into the per-day records the charts consume.
  - The /api/analytics `heatmap` point shape maps onto MetricDay records, pinning the contract the page and the future metrics handler share.
- **Acceptance:**
  - [ ] No clock call happens during SSR render.
  - [ ] Session-log rows fold into MetricDay records without shape drift.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-metrics-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-987, DISC-338.
- **Notes:** The toISOString spy is the strongest hydration guard in the file: it fails on any accidental render-time clock read, even ones that produce matching output.

### PLAT-1149 SP planner board integration suite contract

- **What it does:** tests/sp-planner-board-integration.test.ts pins TaskPlannerBoard (S3-25): SSR-safe render of the planner section on /planner, capacity percent math, calendar-event day filtering over visible subscriptions only, day labels, and the drag-to-schedule PATCH contract.
- **Repo placement:** `apps/web/tests/sp-planner-board-integration.test.ts` over `src/components/tasks/TaskPlannerBoard` (`capacityPct`, `dayLabel`, `eventsForDay`), `src/lib/calendar-feeds` (`CalendarFeedCache`), and `app/planner/page`.
- **Rules:**
  - SSR render with pending queries shows the planner shell: the Study planner matrix and the Task planner section, with skeleton-shaped loading columns.
  - `capacityPct` maps estimated workload onto daily capacity: 4h of an 8h day is 50, 9h is 113 (over budget shows real overflow), zero workload is 0, absurd values clamp to a 999 display cap, and no configured capacity yields 0.
  - `eventsForDay` filters calendar events to the day and to visible subscriptions only, from the CalendarFeedCache shape.
  - Day labels and the drag-to-schedule payload (PATCH due) match the shared planner and schedule contract.
- **Acceptance:**
  - [ ] The capacity percent table holds at each pinned boundary including the 999 clamp and zero capacity.
  - [ ] Hidden subscriptions contribute no events to a day.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-planner-board-integration.test.ts` shipped.
- **Dependencies:** PLAT-1145, PLAT-1146.
- **Notes:** The 999 clamp is a display decision, not a math cap: 113 percent overflow is shown honestly while pathological inputs stop at the cap.
