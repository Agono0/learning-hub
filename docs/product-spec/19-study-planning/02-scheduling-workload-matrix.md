# 19. Study planning: scheduling, auto-rescheduling, workload and matrix

**Status:** reachable - `apps/web/app/planner/page.tsx` exists and the import graph reaches it; `apps/web/tests/sp-schedule-page-integration.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Sources are research files (official help, docs only, nothing run). Vendor defaults and plan limits are not adopted. Builds on PLN-101..104 in `01-recurrence-natural-dates-deadlines.md`.

### PLN-110 Study-hours availability and auto-placement of study blocks

- **Parent / sub-features:** area 19 planning. Children: PLN-111 overcommit, PLN-112 reschedule.
- **What it does:** The user sets study hours per weekday (or unavailable). The planner places a task's estimated time into free gaps of the chosen day, never in the past and never outside study hours unless the user allows it.
- **Rules and edge cases:**
  1. Study hours: a start and end per weekday, or unavailable. The default is a product decision (not copied from any product).
  2. Blocking inputs: calendar events that block time and the user's other study blocks. Declined events, events marked free and all-day events do not block (our choice, testable).
  3. A gap setting (none, 5, 10, 15 minutes) after each event and block.
  4. A task of one hour or less is split only if it has to be. A longer task may be split into at most three blocks. A 'keep in one block' action overrides this.
  5. Per-course or per-project hours can replace the default hours (for example evenings for a night course).
  6. The day being scheduled is the only day considered.
  7. Prayer or rest windows are never inferred. They exist only if the user adds them as blocking events or as an opt-in profile.
- **Data:** `study_hours` per weekday and `schedule_gap_min` in `user_settings` JSON (`unknown`: confirm shape), `planned_blocks` table (`new`): taskId, start, end, source. Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** `POST /api/planner/place` returns proposed blocks, `POST /api/planner/blocks` commits.
- **UI:** Day view with dotted proposed blocks that become real when pinned.
- **Repo placement:** Pure function `placeTask(task, day, busy, hours, opts)` in `packages/core/src/planner/place.ts` (`new`); existing pieces: `packages/core/src/tasks/estimates.ts`, `today.ts`, `work-context.ts`, `packages/core/src/exam-prep/plan.ts`; UI `apps/web/app/planner/page.tsx` and `apps/web/app/schedule/page.tsx` (existing).
- **Dependencies:** PLN-104 estimates, CAL-001 week start, CAL-004 day boundary, CAL-030 calendar import.
- **Acceptance:**
  - [ ] A 45 minute task fits a 50 minute gap in one block.
  - [ ] A 3 hour task with two 1 hour gaps and one 2 hour gap is split into at most 3 blocks.
  - [ ] Nothing is placed before the current time on today.
  - [ ] A declined event does not block, an accepted one does.
  - [ ] Study hours of 'unavailable' on a weekday yield no placement and a message.
- **Test plan:** Pure function table tests with fixed day keys and busy intervals; e2e on the planner page.
- **Sources:** Sunsama auto-scheduling rules, see `../research/sunsama-inventory-01-planning.md` (official help only, license not inferred, terms https://www.sunsama.com/terms limited-use and IP only) (official help, not tested; its default hours are a vendor value and are not adopted). Dedup against `planForTomorrow` in `today.ts` which only selects tasks, not time.
- **Baseline:** [~] estimates, today and planner pages exist. No block placement logic found in `packages/core/src/tasks` (`[unverified]` for the planner page itself).
- **Arabic and RTL:** Times display with the user's numerals and 12 or 24 hour format. Week start follows CAL-001, so Saturday-start users see their own week.

### PLN-111 Overcommitted day dialog

- **Parent / sub-features:** PLN-110.
- **What it does:** When a task does not fit today, the planner asks what to do: schedule anyway outside study hours, move to the next day with room, defer without scheduling, or cancel.
- **Rules and edge cases:**
  1. Next day with room is searched up to 31 days ahead (our limit, a decision).
  2. Defer moves the task to tomorrow with no block.
  3. Schedule anyway marks the block as outside hours.
  4. The choice is never made silently.
- **Data:** No new data beyond PLN-110.
- **API and events:** None.
- **UI:** Dialog with four actions and the reason.
- **Repo placement:** `packages/core/src/planner/overcommit.ts` (`new`).
- **Dependencies:** PLN-110.
- **Acceptance:**
  - [x] With no gap today, the dialog appears with four actions.
  - [x] Next-day search stops at the 31 day limit and says so.
  - [x] Cancel leaves the task unchanged.
- **Test plan:** Unit and e2e tests.
- **Sources:** Overcommitted path in `../research/sunsama-inventory-01-planning.md` (official help only, license not inferred, terms https://www.sunsama.com/terms limited-use and IP only).
- **Baseline:** [~] Landed: the pure rules in `packages/core/src/planner/overcommit.ts`, the dialog and its view model in `apps/web/src/lib/overcommit-view.ts` and `apps/web/src/components/planner/OvercommitDialog.tsx`, wired to the task planner board's drop path (a drop the day cannot hold opens the dialog; Schedule anyway keeps the day, Move to the next day and Defer reschedule the task, Cancel and dismissing change nothing). Unit tests cover the three acceptance items in `apps/web/tests/planner-overcommit-dialog.test.ts`. Not done: an e2e run of the dialog, and persisting the outside-hours mark on a block, which needs storage.
- **Arabic and RTL:** Dialog text and plural day counts follow I18N-005.

### PLN-112 Auto-rescheduling of own study blocks, with undo

- **Parent / sub-features:** PLN-110.
- **What it does:** When the user moves a block so it overlaps another, or finishes a task early, other study blocks shift to the next free time. Meetings and past days never move.
- **Rules and edge cases:**
  1. Only the user's own study blocks move.
  2. Conflict: other blocks move to the next free time, splitting if needed. A block that cannot fit leaves the calendar and stays on the task list.
  3. Finished early: following back-to-back blocks move forward and stop at the first gap of 30 minutes or more (our value, a decision).
  4. A message lists what moved with Undo. Undo reverts only the other blocks, the user's own change stays.
  5. Two settings turn each trigger off. A modifier key skips it once.
  6. It does not run when the user pinned a block to a chosen time.
- **Data:** `planned_blocks.pinned` flag, `reschedule_events` log (`new`). Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** Computed client-side and saved as one batch: `POST /api/planner/blocks/batch`.
- **UI:** Toast with list and Undo.
- **Repo placement:** `packages/core/src/planner/reschedule.ts` (`new`); undo reuses the pattern in `packages/core/src/tasks/undo.ts` (existing).
- **Dependencies:** PLN-110, HIS-001.
- **Acceptance:**
  - [ ] Overlapping a block moves the other block and shows a message.
  - [ ] A block that cannot fit is unscheduled, not deleted.
  - [ ] Undo restores the other blocks and keeps the user's move.
  - [ ] A pinned block never moves.
- **Test plan:** Pure function tests with fixtures; e2e for the toast and undo.
- **Sources:** Auto-rescheduling in `../research/sunsama-inventory-01-planning.md` (official help only, license not inferred, terms https://www.sunsama.com/terms limited-use and IP only) (official help, not tested).
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Message lists use `dir=auto` per item.

### PLN-113 Planned versus actual study time and workload

- **Parent / sub-features:** PLN-110. Related: time tracking.
- **What it does:** Each task shows planned time and tracked time. The day header shows total planned versus available study hours, and warns when planned exceeds available.
- **Rules and edge cases:**
  1. Planned is the sum of estimates. Actual comes from tracked sessions.
  2. Tracking two tasks at the same time is allowed only if the user chose parallel work, and the overlap is shown.
  3. The workload warning is visible and does not block.
  4. Weekly totals use the week start from CAL-001, and a named time zone, not a fixed minute offset (the weekly report today uses an offset, see `apps/web/src/lib/weekly.ts`).
- **Data:** Uses existing time-tracking data. No new table expected, `unknown`.
- **API and events:** `GET /api/planner/workload?day=`.
- **UI:** Day header bar, task chip with planned and actual.
- **Repo placement:** `packages/core/src/tasks/time-tracking.ts` (existing), `packages/core/src/tasks/summary.ts` (existing), `apps/web/src/lib/weekly.ts`.
- **Dependencies:** PLN-110, CAL-004.
- **Acceptance:**
  - [ ] Planned over available shows a warning.
  - [ ] Parallel tracking is refused unless enabled.
  - [ ] Weekly totals do not shift across a daylight saving change (test with a zone that has DST).
- **Test plan:** Unit tests including a DST fixture.
- **Sources:** Planned and actual time in `../research/sunsama-inventory-01-planning.md` (official help only, license not inferred, terms https://www.sunsama.com/terms limited-use and IP only).
- **Baseline:** [~] time tracking and summaries exist. Workload bar is [ ].
- **Arabic and RTL:** Durations formatted in the user's numerals.

### PLN-114 Priority matrix as a derived view

- **Parent / sub-features:** area 19 planning.
- **What it does:** A 2 by 2 view (urgent and important) places tasks by rules. It is a view: tasks stay in their lists. Creating or dragging in a quadrant sets the attributes of that quadrant.
- **Rules and edge cases:**
  1. Placement is derived from priority and date rules, never stored.
  2. Rules per quadrant are editable. A task matching several quadrants appears in each.
  3. Dragging rewrites the task to the target quadrant's rules and tells the user which fields changed.
  4. Completed tasks are hidden by default with a toggle.
  5. The user's own meaning of urgent (due soon) uses the deadline constant in PLN-103.
- **Data:** Rules stored in `user_settings` JSON.
- **API and events:** Uses the filter engine, no new endpoint.
- **UI:** Four-quadrant view and rule editor.
- **Repo placement:** `packages/core/src/tasks/priority.ts`, `deadlines.ts`, `search.ts` (existing), new `packages/core/src/tasks/matrix.ts` (`new`), page under `apps/web/app/tasks` (existing).
- **Dependencies:** PLN-103.
- **Acceptance:**
  - [x] A task with high priority and today's date lands in Urgent and Important.
  - [x] A task matching two rules shows in both.
  - [x] Dragging between quadrants rewrites priority and date as stated and lists the change.
- **Test plan:** Unit tests on rule evaluation; e2e drag.
- **Sources:** Eisenhower Matrix in `../research/ticktick-inventory-01-task-workflow.md` (official docs, Arabic UI and RTL unverified, terms https://ticktick.com/about/tos restricted-use only) (official docs, not tested, Arabic UI unverified). Dedup against `priority.ts`.
- **Baseline:** [~] The rules landed as `packages/core/src/tasks/matrix.ts`: `quadrantsOf` places a task from its priority and deadline, per-quadrant rules let one task appear in several quadrants, `priorityMatrix` returns the four quadrants in reading order with done tasks hidden and counted, and `rewriteForQuadrant` returns the patch plus the list of fields that changed. Tests in `packages/core/tests/tasks-matrix.test.ts` cover the three acceptance items. Not done: the four-quadrant view and the rule editor, because the task read the page uses (`/api/tasks?parentId=top`) carries no `isDone`, so the done toggle and the drag rewrite would have nothing truthful to act on, and the editable rules need the `user_settings` column the spec names, which is a migration.
- **Arabic and RTL:** Quadrant titles from the catalog, grid order mirrors in RTL.
