# 50.23 Tasks auxiliary handlers: time, worklog, finish-day, planner, schedule, reminders, repeats, views, attachments (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/tasks-{time,worklog,finish-day,planner,schedule,reminders,repeat-cfgs,views,attachments}/**` (route headers cite S3-10, S3-11, S3-17 to S3-29, S3-44, S3-47, S3-63, S3-75, S3-77, S3-88, S3-90, S3-92 and S3-95 from the planned tasks spec, cross-owner). Core task routes are in `21-tasks-handlers.md`, structure routes in `22-tasks-structure-handlers.md`; the same `_shared.ts` id check and error map applies. A recurring flag: several routes default "today" from the UTC clock, not the user's local day. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### TTM-101 Reading the time log

- **Parent / sub-features:** TTM (tasks auxiliary). Sibling of TSK and TSS.
- **What it does:** `GET /api/tasks-time` returns the append-only session history, newest first, plus the filtered total.
- **Rules and edge cases:**
  1. Filters: `taskId`, a single `day`, or a `from`/`to` window, all optional calendar days.
  2. The response is `{ logs, totalMs }`; the tick indicator (S3-77) and inline worklog corrections (S3-28) read it.
- **Data:** reads `task_time_logs`.
- **API and events:** `GET /api/tasks-time?taskId=&day=&from=&to=`. No events.
- **UI:** the metrics page reads it (`apps/web/app/metrics/page.tsx` line 137).
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/route.ts`; `listTimeLogs`, `sumTimeLogs` in `packages/db`.
- **Dependencies:** TTM-102..104 (the writers).
- **Acceptance:**
  - [ ] `totalMs` always equals the sum over the returned logs.
- **Test plan:** handler test over a seeded window.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-102 Ticking: appending a tracked session

- **Parent / sub-features:** TTM. Sibling TTM-101.
- **What it does:** `POST /api/tasks-time/tick` appends one session row and re-derives the task's per-day time map.
- **Rules and edge cases:**
  1. The body is `{ taskId, sessionMs, startedAt?, source? }`: positive integer milliseconds, an ISO start (default now; the day key derives from its first 10 chars), and a source of `manual`, `focus` or `idle` (default `manual`).
  2. Tracking a done or won't-do task is a 400 ("Completed and won't-do tasks are not trackable."): SP stops the clock on completion.
  3. Sub-second or over-cap sessions come back `{ skipped: true }`: a tick that quantizes to nothing is a no-op, not an error.
  4. The per-day map is RE-DERIVED after the insert (S3-10 merge rule): the response carries the fresh task so the client never hand-patches.
  5. Answers 201 `{ log, task }` on a recorded tick.
- **Data:** writes `task_time_logs`.
- **API and events:** `POST /api/tasks-time/tick`. No events.
- **UI:** the timer and focus surfaces.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/tick/route.ts`; `insertTimeLog`, `getTaskItem` in `packages/db`.
- **Dependencies:** TTM-103.
- **Acceptance:**
  - [ ] A 500 ms tick answers `skipped: true` and writes nothing.
- **Test plan:** handler tests for the done-task rejection and the skip path.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-103 Stopping the clock

- **Parent / sub-features:** TTM. Sibling TTM-102.
- **What it does:** `POST /api/tasks-time/stop` ends tracking for a task, optionally flushing a final buffer as one last session.
- **Rules and edge cases:**
  1. The body is `{ taskId, sessionMs?, startedAt?, source? }`: with `sessionMs` the remaining buffer flushes through the same append path as tick; without it the stop only summarizes.
  2. The same done/won't-do 400 guard as tick applies.
  3. The response ALWAYS carries the task's fresh per-day map (`{ flushed, task }`), so client state converges whether or not anything was flushed.
- **Data:** writes `task_time_logs` when flushing.
- **API and events:** `POST /api/tasks-time/stop`. No events.
- **UI:** the timer.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/stop/route.ts`; `insertTimeLog`, `getTaskItem` in `packages/db`.
- **Dependencies:** TTM-102.
- **Acceptance:**
  - [ ] A stop without `sessionMs` writes no row.
- **Test plan:** handler tests for both shapes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-104 Deleting a session row (inline correction)

- **Parent / sub-features:** TTM. Sibling TTM-101.
- **What it does:** `DELETE /api/tasks-time/[id]` removes one erroneous session row.
- **Rules and edge cases:**
  1. This is S3-28's inline correction path: the correction DELETES the offending row, which is how SP's worklog edits behave; the task's per-day map is recomputed, never patched by hand.
  2. Missing row: 404 `Time log not found`; success: `{ deleted: true }`.
- **Data:** deletes from `task_time_logs`.
- **API and events:** `DELETE /api/tasks-time/[id]`. No events.
- **UI:** the worklog page.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/[id]/route.ts`; `deleteTimeLog` in `packages/db`.
- **Dependencies:** TTM-101.
- **Acceptance:**
  - [ ] The task's map reflects the deletion on the next read.
- **Test plan:** handler test for the re-derivation.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-105 Worklog rollups

- **Parent / sub-features:** TTM. Sibling TTM-101.
- **What it does:** `GET /api/tasks-worklog` returns per-day and per-task tracked-time rollups over a window.
- **Rules and edge cases:**
  1. Defaults: the last 7 days ending today, computed from the UTC calendar (`daysAgo` over `Date.now()`; the local-day flag from the header applies).
  2. Computed from the append-only session log; S3-28's history view reads this, and the leaf-only/week-depth math upgrades in S3-88 without changing the response shape (per the header).
- **Data:** reads `task_time_logs` and tasks.
- **API and events:** `GET /api/tasks-worklog?from=&to=`. No events.
- **UI:** the worklog page.
- **Repo placement:** `apps/web/src/server/handlers/tasks-worklog/route.ts`; `listTimeLogs`, `getTaskItem` in `packages/db`.
- **Dependencies:** TTM-106 (same log source).
- **Acceptance:**
  - [ ] With no params the window is exactly 7 days.
- **Test plan:** handler test for the default window.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-106 Exporting the worklog as CSV

- **Parent / sub-features:** TTM. Sibling TTM-105.
- **What it does:** `GET /api/tasks-worklog/export` downloads the tracked sessions in a window as CSV.
- **Rules and edge cases:**
  1. One row per session: `task_id,title,day,minutes,source,started_at`; minutes are rounded from milliseconds.
  2. Titles get RFC 4180 quoting (quoted when they carry a comma, quote or newline; inner quotes doubled), so Arabic or comma-bearing titles survive.
  3. The response is `text/csv; charset=utf-8` with `content-disposition: attachment; filename="worklog-<from>-<to>.csv"` (`all` for an open end).
  4. A session whose task was deleted exports with an empty title (the lookup falls back to `''`; flagged).
- **Data:** reads `task_time_logs` and tasks.
- **API and events:** `GET /api/tasks-worklog/export?from=&to=`. No events.
- **UI:** the worklog page's export button.
- **Repo placement:** `apps/web/src/server/handlers/tasks-worklog/export/route.ts`; `listTimeLogs`, `getTaskItem` in `packages/db`.
- **Dependencies:** TTM-105.
- **Acceptance:**
  - [ ] A title with a comma parses back as one field.
- **Test plan:** handler test for the quoting and the header line.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the empty-title fallback is flagged.
- **Arabic and RTL:** titles pass through UTF-8 unchanged, Arabic included.

### TTM-107 Finish-day: the S3-29 data pass

- **Parent / sub-features:** TTM. Sibling of TSK-105.
- **What it does:** `POST /api/tasks-finish-day` runs the end-of-day pass and returns everything the finish-day flow needs in one response.
- **Rules and edge cases:**
  1. The body is `{ day? }`, defaulting to today IN UTC.
  2. `completedThatDay`: done tasks whose `doneAt` starts with the day (id and title only).
  3. `trackedMs`: the day's tracked total.
  4. `stillOpenForDay`: open tasks due that day WITHOUT a time component (id, title, due): the plan-tomorrow prompt.
  5. `archive`: the S3-11 auto-archive pass runs as part of the call (young/old tiers applied) and its result rides along.
  6. Won't-do tasks completed that day are included in `completedThatDay` (the filter passes `includeWontdo: true` but requires `isDone`; flagged for the owner).
- **Data:** reads tasks and logs; writes archive tier rows.
- **API and events:** `POST /api/tasks-finish-day`. No events.
- **UI:** the finish-day flow.
- **Repo placement:** `apps/web/src/server/handlers/tasks-finish-day/route.ts`; `listTaskItems`, `sumTimeLogs`, `runArchivePass` in `packages/db`.
- **Dependencies:** TSK-105, TSS-103 (both archive paths).
- **Acceptance:**
  - [ ] Calling twice in a row archives nothing new the second time.
- **Test plan:** handler test for the pass composition.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the UTC default day and the won't-do inclusion are flagged.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-108 The planner read

- **Parent / sub-features:** TTM. Sibling TTM-109.
- **What it does:** `GET /api/tasks-planner` returns the day-column data the planner renders.
- **Rules and edge cases:**
  1. `days` (1 to 60, default 7) and `from` (default today, UTC) set the horizon; open tasks group by the DATE PART of `due`, timed dues included.
  2. Each column carries per-day estimated and tracked totals plus its tasks (id, title, estimate, priority, projectId, due).
  3. `overdue` is SP's red "from previous days" bucket: open tasks due before today.
  4. `deadlines` lists tasks whose S3-63 hard deadline falls inside the horizon, separate from due.
- **Data:** reads tasks and logs.
- **API and events:** `GET /api/tasks-planner?days=&from=`. No events.
- **UI:** the planner page (S3-25).
- **Repo placement:** `apps/web/src/server/handlers/tasks-planner/route.ts`; `listTaskItems`, `sumTimeLogs` in `packages/db`.
- **Dependencies:** TTM-109.
- **Acceptance:**
  - [ ] A task due with a time still lands in its day column.
- **Test plan:** handler tests for the horizon math and the overdue bucket.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-109 The schedule read

- **Parent / sub-features:** TTM. Sibling TTM-108.
- **What it does:** `GET /api/tasks-schedule` returns the timeline data the schedule view renders.
- **Rules and edge cases:**
  1. `days` (1 to 90, default 30) sets the horizon from today (UTC).
  2. Open tasks anchor on their due day; a task with a deadline but no due surfaces on its DEADLINE day so the hard date shows (S3-63 semantics).
  3. Each day row carries blocks sized by estimate (`estimateMs`, falling back to tracked-so-far per the header comment), the day's tracked total, and per-block `deadlinePassed` flags.
  4. `overdue` summarizes open tasks due before today (S3-95).
- **Data:** reads tasks and logs.
- **API and events:** `GET /api/tasks-schedule?days=`. No events.
- **UI:** the schedule page (S3-26).
- **Repo placement:** `apps/web/src/server/handlers/tasks-schedule/route.ts`; `listTaskItems`, `sumTimeLogs` in `packages/db`.
- **Dependencies:** TTM-108.
- **Acceptance:**
  - [ ] A deadline-only task appears exactly on its deadline day.
- **Test plan:** handler test for the anchor rule.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-110 Listing and creating task reminders

- **Parent / sub-features:** TTM (S3-19 reminders).
- **What it does:** `GET /api/tasks-reminders` reads reminders by task or for the scheduler window; `POST` creates one.
- **Rules and edge cases:**
  1. GET takes `taskId` OR `before` (ISO): the scheduler view passes `before` and gets everything due up to that moment, with relative reminders decoded into core's remindAt/offsetMs shape.
  2. Create validates the core reminder input: `at_time` needs `remindAt`, `relative` needs `offsetMs` (the core schema refines this); `exactAlarm` is optional for both.
  3. Answers 201 with the decoded reminder.
- **Data:** reads and writes reminder rows.
- **API and events:** `GET` and `POST /api/tasks-reminders?taskId=&before=`. No events and no delivery (the client schedules locally, same pattern as HBT-105).
- **UI:** task detail and the scheduler.
- **Repo placement:** `apps/web/src/server/handlers/tasks-reminders/route.ts`; `listTaskReminders`, `createTaskReminderRow` in `packages/db`.
- **Dependencies:** TTM-111.
- **Acceptance:**
  - [ ] An `at_time` reminder without `remindAt` is 400.
- **Test plan:** handler tests for both types and the scheduler window.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-111 Editing and deleting a reminder

- **Parent / sub-features:** TTM. Sibling TTM-110.
- **What it does:** `PATCH /api/tasks-reminders/[id]` edits a reminder; `DELETE` removes it.
- **Rules and edge cases:**
  1. PATCH takes `{ remindAt? }` for at_time rows, `{ offsetMs? }` for relative rows, `exactAlarm?` for both; all nullable where the type allows.
  2. Missing reminder: 404 `Reminder not found` on both verbs; DELETE answers `{ deleted: true }`.
- **Data:** writes and deletes reminder rows.
- **API and events:** `PATCH` and `DELETE /api/tasks-reminders/[id]`. No events.
- **UI:** task detail.
- **Repo placement:** `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts`; `updateTaskReminderRow`, `deleteTaskReminderRow` in `packages/db`.
- **Dependencies:** TTM-110.
- **Acceptance:**
  - [ ] A relative reminder never carries a `remindAt` after patch.
- **Test plan:** handler tests per reminder type.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-112 Listing and creating repeat configs

- **Parent / sub-features:** TTM (S3-19 / S3-92 repeats).
- **What it does:** `GET /api/tasks-repeat-cfgs` lists all repeat configs; `POST` creates one.
- **Rules and edge cases:**
  1. S3-19's projections and S3-47's dialog read the list.
  2. Create takes the core repeat input: `cycle` (d, w, m or y), `interval` (1 to 999, default 1), `startDate` (required calendar day), optional `endDate`, `skipDates` (default empty) and `reAnchor` (scheduled, completion or postponed).
  3. The UI-side `title` is accepted; the header says it is dropped while the code passes it to the repo with a "title persisted, 034" comment (flagged contradiction; as built, the title IS passed to `createRepeatCfgRow`).
- **Data:** reads and writes repeat config rows.
- **API and events:** `GET` and `POST /api/tasks-repeat-cfgs`. No events.
- **UI:** the repeat dialog.
- **Repo placement:** `apps/web/src/server/handlers/tasks-repeat-cfgs/route.ts`; `listRepeatCfgs`, `createRepeatCfgRow` in `packages/db`.
- **Dependencies:** TTM-113; TSK-101 (tasks reference configs).
- **Acceptance:**
  - [ ] `interval: 0` is 400.
- **Test plan:** handler test over the schema bounds.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the header-vs-code title mismatch is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-113 One repeat config: read, patch, delete

- **Parent / sub-features:** TTM. Sibling TTM-112.
- **What it does:** `GET /api/tasks-repeat-cfgs/[id]` returns one config; `PATCH` applies a partial repeat-input patch; `DELETE` removes it.
- **Rules and edge cases:**
  1. PATCH takes any subset of the create fields (title, cycle, interval, dates, skipDates, reAnchor).
  2. DELETE makes referencing tasks one-off: their `repeatCfgId` is nulled, SP's "remove repeat" (per the header). The tasks themselves stay.
  3. Missing config: 404 `Repeat config not found` on all three.
- **Data:** reads, writes and deletes repeat config rows; nulls task references on delete.
- **API and events:** `GET`, `PATCH`, `DELETE /api/tasks-repeat-cfgs/[id]`. No events.
- **UI:** the repeat dialog.
- **Repo placement:** `apps/web/src/server/handlers/tasks-repeat-cfgs/[id]/route.ts`; `getRepeatCfg`, `updateRepeatCfgRow`, `deleteRepeatCfgRow` in `packages/db`.
- **Dependencies:** TTM-112.
- **Acceptance:**
  - [ ] After delete, previously repeating tasks keep their next instance only.
- **Test plan:** handler test for the unlink.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-114 Listing and creating saved task views

- **Parent / sub-features:** TTM (S3-17 views).
- **What it does:** `GET /api/tasks-views` lists user-defined views; `POST` creates one.
- **Rules and edge cases:**
  1. Built-in Kanban and Eisenhower boards live in core/boards and need no row; this list is user-defined views only.
  2. Create takes `{ name, kind?, filter?, sortBy?, groupBy? }`: kind defaults to `custom` (or `kanban`, `eisenhower`), rule chips ride in the free-form `filter` record (S3-24/S3-44), sortBy/groupBy up to 40 chars, nullable.
  3. Answers 201 with the row.
- **Data:** reads and writes view rows.
- **API and events:** `GET` and `POST /api/tasks-views`. No events.
- **UI:** the boards page (`apps/web/app/boards/page.tsx`).
- **Repo placement:** `apps/web/src/server/handlers/tasks-views/route.ts`; `listTaskViews`, `createTaskViewRow` in `packages/db`.
- **Dependencies:** TTM-115.
- **Acceptance:**
  - [ ] Built-in boards never appear as rows.
- **Test plan:** handler test for the list contents.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** names pass through unchanged, Arabic included.

### TTM-115 Editing and deleting a saved view

- **Parent / sub-features:** TTM. Sibling TTM-114.
- **What it does:** `PATCH /api/tasks-views/[id]` edits `{ name?, kind?, filter?, sortBy?, groupBy? }`; `DELETE` removes the view.
- **Rules and edge cases:**
  1. All patch fields optional with the create limits; `filter` replaces wholesale when present.
  2. Missing view: 404 `View not found` on both; DELETE answers `{ deleted: true }`.
- **Data:** writes and deletes view rows.
- **API and events:** `PATCH` and `DELETE /api/tasks-views/[id]`. No events.
- **UI:** the boards page.
- **Repo placement:** `apps/web/src/server/handlers/tasks-views/[id]/route.ts`; `updateTaskViewRow`, `deleteTaskViewRow` in `packages/db`.
- **Dependencies:** TTM-114.
- **Acceptance:**
  - [ ] Deleting a view touches no tasks.
- **Test plan:** handler tests for both verbs.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TTM-116 Deleting one attachment

- **Parent / sub-features:** TTM. Sibling of TSK-112.
- **What it does:** `DELETE /api/tasks-attachments/[id]` removes one attachment row.
- **Rules and edge cases:**
  1. Missing row: 404 `Attachment not found`; success: `{ deleted: true }`.
  2. Listing and creating attachments lives on the task route (TSK-112); this route only deletes.
- **Data:** deletes attachment rows.
- **API and events:** `DELETE /api/tasks-attachments/[id]`. No events.
- **UI:** the task detail panel.
- **Repo placement:** `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts`; `deleteTaskAttachment` in `packages/db`.
- **Dependencies:** TSK-112.
- **Acceptance:**
  - [ ] The task itself is untouched.
- **Test plan:** handler test for the 404 and success shapes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
