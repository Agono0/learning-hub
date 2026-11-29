# Local Sync Spec Entries - Tasks Handlers A

Local-sync and device-discovery entries for the local-sync lane. Batch 163, file 1 of 3: tasks handler second pass - counters and projects collections and their by-id routes, plus the reminders collection. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1276 Tasks counters collection route contract

What it does: Simple counters REST collection (the file cites S3-19 / S3-91, recorded descriptively). GET /api/tasks-counters?all=1 returns active counters (archived included with all=1); POST /api/tasks-counters creates from `{ label, color? }`.

Repo placement: `apps/web/src/server/handlers/tasks-counters/route.ts` (32 lines).

Rules:

- GET query: `all` enum '0'|'1', default '0'; archived rows only with all=1.
- POST body: label required, color optional.
- Errors funnel through taskErrorResponse from tasks/_shared.

Acceptance:

- [x] List with archived gate
- [x] Create with the recorded body shape
- [x] Shared tasks error funnel

Baseline: Implemented. Tasks counters collection route shipped.

Dependencies: PLAT-1705 Web API helpers contract (readJson, readQuery, withRoute); DISC-530 SP tasks extras repository contract (createCounterRow, listCounters).

Notes: A counter is a label plus a daily log; streak math lives on the by-id route.

### DISC-1277 Tasks counter by id route contract

What it does: One simple counter. GET /api/tasks-counters/[id]?from=&to= returns the counter plus its daily log (the file records that S3-90's streak math reads per-day counts from here); PATCH updates `{ label?, color?, archived? }`; DELETE cascades the daily log.

Repo placement: `apps/web/src/server/handlers/tasks-counters/[id]/route.ts` (61 lines).

Rules:

- GET accepts from/to calendar-day bounds and returns counter plus daily log.
- PATCH is partial over label, color, archived.
- DELETE cascades the counter's daily log.

Acceptance:

- [x] Bounded daily-log read
- [x] Partial patch and cascading delete

Baseline: Implemented. Tasks counter by-id route shipped.

Dependencies: DISC-1276 (the collection); calendarDay from lib/query-params.

Notes: The daily log is the streak input; deleting the counter deletes its history.

### DISC-1278 Tasks projects collection route contract

What it does: Projects collection (the file cites S3-17, recorded descriptively). GET /api/tasks-projects returns every project row (backlog plus archived; core selectors sort the views); POST creates from `{ title, notes?, backlogFlag?, color? }`.

Repo placement: `apps/web/src/server/handlers/tasks-projects/route.ts` (34 lines).

Rules:

- GET returns all projects unfiltered; view sorting is the core selectors' job.
- POST body: title required; notes, backlogFlag, color optional.

Acceptance:

- [x] Unfiltered list with selector-side sorting
- [x] Create with the recorded body shape

Baseline: Implemented. Tasks projects collection route shipped.

Dependencies: DISC-529 SP tasks core repository contract (createTaskProjectRow, listTaskProjects); PLAT-1705 (readJson, withRoute).

Notes: Routes stay dumb; presentation order is computed in core.

### DISC-1279 Tasks project by id route contract

What it does: One project. GET /api/tasks-projects/[id] returns the row (404 when missing); PATCH updates `{ title?, notes?, backlogFlag?, color? }`; DELETE follows SP semantics: tasks move to the inbox, the project row is removed, and their time logs and history stay.

Repo placement: `apps/web/src/server/handlers/tasks-projects/[id]/route.ts` (51 lines).

Rules:

- GET is 404 on a missing project.
- DELETE re-homes tasks to the inbox and preserves time logs and history.

Acceptance:

- [x] 404 semantics on missing rows
- [x] Inbox re-homing delete with preserved logs

Baseline: Implemented. Tasks project by-id route shipped.

Dependencies: DISC-1278 (the collection); DISC-529 (deleteTaskProjectRow, getTaskProject, updateTaskProjectRow).

Notes: Project deletion never destroys work records; only the grouping row goes away.

### DISC-1280 Tasks reminders collection route contract

What it does: Per-task reminders collection (the file cites S3-19, recorded descriptively). GET /api/tasks-reminders?taskId=&before=ISO reads reminders by task, or the SCHEDULE view: `before` arms the scheduler with everything due up to that moment; relative reminders come back decoded into core's remindAt/offsetMs shape. POST creates from the core reminder input (`at_time` needs remindAt; `relative` needs offsetMs; the core schema refines this).

Repo placement: `apps/web/src/server/handlers/tasks-reminders/route.ts` (45 lines).

Rules:

- Two read modes: by taskId, or schedule view bounded by `before`.
- Relative reminders decode to remindAt/offsetMs on the way out.
- Create validation is the core reminder schema's refinement.

Acceptance:

- [x] Dual read modes with schedule arming
- [x] Core-schema create validation

Baseline: Implemented. Tasks reminders collection route shipped.

Dependencies: DISC-530 (createTaskReminderRow, listTaskReminders); PLAT-1705 (readJson, readQuery, withRoute).

Notes: The `before` view is what lets the scheduler fetch its whole due window in one call.

---

_Batch 163, file 1 of 3. Entries DISC-1276 through DISC-1280. Sources: apps/web/src/server/handlers/tasks-counters, tasks-projects, tasks-reminders route heads, 2026-11-29._
