# Web test contracts: SP tasks handler batches A-D against isolated temp databases

Grounded in `apps/web/tests/{sp-tasks-handlers-integration,sp-tasks-batchb-integration,sp-tasks-batchc-integration,sp-tasks-batchd-integration}.test.ts` (read this session).

### PLAT-1159 SP tasks handlers batch A suite contract

- **What it does:** tests/sp-tasks-handlers-integration.test.ts (308 lines) pins the batch-A task routes end to end against an isolated temp SQLite database: CRUD, complete/reopen/duplicate/archive/restore, tags, bulk, and order.
- **Repo placement:** `apps/web/tests/sp-tasks-handlers-integration.test.ts` over `app/api/tasks/*` (tasks, [id], complete, reopen, duplicate, archive, restore, tags, bulk, order) and `@learning-hub/db`.
- **Rules:**
  - LEARNING_HUB_DB points at a mkdtemp database before any db import resolves; ensureSchema creates every table on first open; no dev data is touched.
  - Create echoes the core model; an empty title returns 400; an unknown project returns 404 (repo integrity).
  - List defaults to open top-level tasks in display order; projectId=inbox scopes to the inbox and done tasks are included only when asked.
  - PATCH updates fields and replaces tag links; a missing task 404s and unknown tag ids 400 without touching the old set.
  - Nesting is one level: a subtask-of-subtask returns 400.
  - Completing a parent sweeps open subtasks; reopen clears them; completing a will-not-do task is refused with the domain code.
  - Duplicate appends a copy suffix; archive returns a trash entry and removes the task; restore round-trips and a second restore 404s.
  - Bulk move reports not-found ids; bulk complete skips a will-not-do task instead of failing the batch.
  - Order moves one task and echoes the new dense order; a full order list persists.
- **Acceptance:**
  - [ ] Every route honors its pinned status codes on the failure fixtures.
  - [ ] Bulk partial failures skip rather than fail the batch.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tasks-handlers-integration.test.ts` shipped.
- **Dependencies:** PLAT-983, DISC-449, DISC-454.
- **Notes:** The temp-database pattern (env var before import) is the isolation contract every SP handler suite reuses; it is what makes these safe to run against a shared module registry.

### PLAT-1160 SP tasks handlers batch B suite contract

- **What it does:** tests/sp-tasks-batchb-integration.test.ts (291 lines) pins the batch-B routes end to end: projects, tags, sections, and views with their [id] subroutes, against an isolated temp database.
- **Repo placement:** `apps/web/tests/sp-tasks-batchb-integration.test.ts` over `app/api/{tasks-projects,tasks-tags,tasks-sections,tasks-views}` and their [id] subroutes including archive, restore, and duplicate.
- **Rules:**
  - Projects create, list, patch, and read one; empty title 400s; archive to restore round-trips; duplicate copies open tasks into the new project and archived projects refuse duplication.
  - Project DELETE moves its tasks to the inbox rather than deleting them.
  - Tags create normalized and unique, patch, and unlink on delete.
  - Sections create in order, patch, and delete; a blank name 400s.
  - Views create with rule chips, patch, and delete.
  - All of it runs against the same isolated temp-database pattern as batch A.
- **Acceptance:**
  - [ ] Project delete relocates tasks to the inbox, never drops them.
  - [ ] Tag normalization enforces uniqueness.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tasks-batchb-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, PLAT-1154, PLAT-1151.
- **Notes:** Move-to-inbox on project delete is the data-safety rule: deleting a container never deletes content.

### PLAT-1161 SP tasks handlers batch C suite contract

- **What it does:** tests/sp-tasks-batchc-integration.test.ts (266 lines) pins the batch-C routes end to end: time-tracking tick and stop, session-log reads and corrections, worklog rollups, CSV export, and finish-day.
- **Repo placement:** `apps/web/tests/sp-tasks-batchc-integration.test.ts` over `app/api/{tasks-time,tasks-worklog,tasks-finish-day}` plus tasks complete and bulk.
- **Rules:**
  - tasks-time tick and stop drive the tracking lifecycle against the isolated temp database.
  - Session-log reads and corrections round-trip through the [id] route.
  - Worklog rollups aggregate per the S3-18 shapes; the export route emits CSV.
  - finish-day closes the day: completed tasks, tracked time, still-open items, and the archive buckets the page maps into its celebration line (PLAT-1146).
  - Tasks complete and bulk routes participate in the same suite's flows.
- **Acceptance:**
  - [ ] Tick to stop to log to rollup forms a consistent chain.
  - [ ] CSV export matches the rollup content.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tasks-batchc-integration.test.ts` shipped.
- **Dependencies:** PLAT-1158, PLAT-1146, PLAT-1159.
- **Notes:** The finish-day response shape is shared with the page suite; changing one without the other fails both.

### PLAT-1162 SP tasks handlers batch D suite contract

- **What it does:** tests/sp-tasks-batchd-integration.test.ts (304 lines) pins the batch-D routes end to end: repeat configs, per-task reminders including the scheduler window, planner read, schedule read, metric days, and simple counters.
- **Repo placement:** `apps/web/tests/sp-tasks-batchd-integration.test.ts` over `app/api/{tasks-repeat-cfgs,tasks-reminders,tasks-planner,tasks-schedule,tasks-metrics,tasks-counters}` plus tasks-time tick.
- **Rules:**
  - Repeat configs create, read, update, and delete per task.
  - Reminders store per task and surface inside the scheduler window.
  - Planner and schedule reads return the shapes the planner board and schedule page consume (PLAT-1149, PLAT-1152).
  - tasks-metrics returns metric days in the shape the metrics page folds (PLAT-1148).
  - Counters create, read, and increment through the increment route; the increment body matches the tap payload the SimpleCounters section sends (PLAT-1153).
  - All routes run against the isolated temp-database pattern.
- **Acceptance:**
  - [ ] Reminder scheduler-window behavior matches the route's pinned fixtures.
  - [ ] Counter increment echoes the shape the section expects.
- **Baseline:** [x] Implemented: `apps/web/tests/sp-tasks-batchd-integration.test.ts` shipped.
- **Dependencies:** PLAT-1153, PLAT-1155, PLAT-1159.
- **Notes:** Batch D is where the read-model routes (planner, schedule, metrics) get their contract pinning; the page suites then reuse those shapes as fixtures.
