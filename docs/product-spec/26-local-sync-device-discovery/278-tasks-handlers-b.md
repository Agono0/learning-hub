# Local Sync Spec Entries - Tasks Handlers B

Local-sync and device-discovery entries for the local-sync lane. Batch 163, file 2 of 3: reminder by-id, repeat configs, and task list sections with their assignment map. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1281 Tasks reminder by id route contract

What it does: One task reminder. PATCH /api/tasks-reminders/[id] takes `{ remindAt? }` for at_time rows, `{ offsetMs? }` for relative rows, `exactAlarm?` for both; DELETE removes the reminder.

Repo placement: `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts` (39 lines).

Rules:

- Patch fields are kind-specific: remindAt for at_time, offsetMs for relative, exactAlarm for both.
- DELETE is a plain row removal.

Acceptance:

- [x] Kind-specific partial patch
- [x] Reminder delete

Baseline: Implemented. Tasks reminder by-id route shipped.

Dependencies: DISC-1280 (the collection); tasks/_shared routeId and IdContext.

Notes: exactAlarm rides both kinds because alarm exactness is orthogonal to how the time is expressed.

### DISC-1282 Tasks repeat configs collection route contract

What it does: Repeat configs collection (the file cites S3-19 / S3-92, recorded descriptively). GET /api/tasks-repeat-cfgs returns all configs (the file records that S3-19's projections and S3-47's dialog read these); POST creates from the core repeat input - the UI-side `title` is accepted and dropped because there is no DB column for it.

Repo placement: `apps/web/src/server/handlers/tasks-repeat-cfgs/route.ts` (47 lines).

Rules:

- GET returns every config unfiltered.
- POST validates against the core repeat input; `title` is accepted and silently dropped.

Acceptance:

- [x] Unfiltered config list
- [x] Core-input create with the recorded title drop

Baseline: Implemented. Tasks repeat configs collection route shipped.

Dependencies: DISC-530 (createRepeatCfgRow, listRepeatCfgs); PLAT-1705.

Notes: Accepting and dropping title keeps older UI payloads working without a schema break.

### DISC-1283 Tasks repeat config by id route contract

What it does: One repeat config. PATCH /api/tasks-repeat-cfgs/[id] is a partial repeat-input patch; DELETE makes referencing tasks one-off (repeatCfgId nulled; the file records this as SP's "remove repeat").

Repo placement: `apps/web/src/server/handlers/tasks-repeat-cfgs/[id]/route.ts` (53 lines).

Rules:

- PATCH is partial over the repeat input.
- DELETE nulls repeatCfgId on referencing tasks instead of deleting them.

Acceptance:

- [x] Partial repeat patch
- [x] One-off conversion on delete

Baseline: Implemented. Tasks repeat config by-id route shipped.

Dependencies: DISC-1282 (the collection); DISC-530 (deleteRepeatCfgRow, getRepeatCfg, updateRepeatCfgRow).

Notes: Removing a repeat schedule never deletes the tasks it generated.

### DISC-1284 Tasks sections collection route contract

What it does: Task list sections collection (the file cites S3-17, recorded descriptively). GET /api/tasks-sections returns sections in display order; POST creates from `{ name, sortOrder? }` with sortOrder defaulting to the end of the list.

Repo placement: `apps/web/src/server/handlers/tasks-sections/route.ts` (32 lines).

Rules:

- GET returns sections already in display order.
- POST defaults sortOrder to the end of the list.

Acceptance:

- [x] Display-ordered list
- [x] End-of-list sortOrder default

Baseline: Implemented. Tasks sections collection route shipped.

Dependencies: DISC-529 (createSection, listSections); PLAT-1705.

Notes: Unlike projects, sections are presentation order, so the route returns them sorted.

### DISC-1285 Tasks section by id and assignments route contract

What it does: Two routes. PATCH /api/tasks-sections/[id] takes `{ name?, sortOrder? }`; DELETE removes the section (sections have no dependents). Separately, GET /api/tasks-sections/assignments (the file cites the S3-20 upgrade, recorded descriptively) returns the task-to-section map from migration 034's `task_items.section_id` for the Today list's inline section headers: one row per SECTIONED task, and the page treats absent ids as unsectioned.

Repo placement: `apps/web/src/server/handlers/tasks-sections/[id]/route.ts` (37 lines) and `apps/web/src/server/handlers/tasks-sections/assignments/route.ts`.

Rules:

- Section delete has no dependents to re-home.
- The assignments map lists only sectioned tasks; absent ids mean unsectioned.
- Assignments read is a single GET returning `{ assignments }`.

Acceptance:

- [x] Section patch and dependent-free delete
- [x] Sparse assignments map with unsectioned-by-absence semantics

Baseline: Implemented. Tasks section by-id and assignments routes shipped.

Dependencies: DISC-1284 (the collection); DISC-529 (listTaskSectionAssignments, updateSection, deleteSection).

Notes: The sparse map keeps the Today page's payload proportional to sectioned tasks, not all tasks.

---

_Batch 163, file 2 of 3. Entries DISC-1281 through DISC-1285. Sources: apps/web/src/server/handlers/tasks-reminders/[id], tasks-repeat-cfgs, tasks-sections route heads, 2026-11-29._
