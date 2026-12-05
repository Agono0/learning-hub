# Platform: task sub-routes D (time stop/tick, views, worklog)

**Status:** reachable - `apps/web/src/server/handlers/tasks-time/stop/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{tasks-time/stop,tasks-time/tick,tasks-views,tasks-views/[id],tasks-worklog}/route.ts` (read this session).

### PLAT-1525 Tasks time stop route contract

- **What it does:** tasks-time/stop/route.ts (49 lines) is `POST /api/tasks-time/stop`: the clock-stops endpoint.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/stop/route.ts`.
- **Rules:**
  - When `sessionMs` is present the remaining buffer flushes as one final session row through the same append path as tick; the response always carries the task's authoritative per-day map, which is server-derived, never client-computed.
  - The header references the repo's S3-18 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] The response carries the server-derived per-day map.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-time/stop/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` time-log repos.
- **Notes:** Map authority sits server-side by design.

### PLAT-1526 Tasks time tick route contract

- **What it does:** tasks-time/tick/route.ts (48 lines) is `POST /api/tasks-time/tick`: appends one tracked session.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/tick/route.ts`.
- **Rules:**
  - Appends to the append-only `task_time_logs` and re-derives the per-day map (the map is never hand-patched); tracking a done or won't-do task is a 400; sub-second or over-cap sessions return `{ skipped: true }` since a tick that quantizes to nothing is a no-op.
  - The header references the repo's S3-10 and S3-18 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Done tasks reject tracking with 400.
  - [ ] No-op ticks return skipped true.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-time/tick/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` time-log repos.
- **Notes:** Same append-only discipline as the review ledger.

### PLAT-1527 Tasks views list route contract

- **What it does:** tasks-views/route.ts (36 lines) lists and creates saved task views/boards.
- **Repo placement:** `apps/web/src/server/handlers/tasks-views/route.ts`.
- **Rules:**
  - Built-in Kanban and Eisenhower boards live in core/boards and need no row; POST creates with name plus optional kind, filter, sortBy, groupBy, and rule chips ride in `filter`.
  - The header references the repo's S3-17, S3-24, and S3-44 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Built-ins never require database rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-views/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` view repos; core/boards.
- **Notes:** User views persist; built-ins stay code.

### PLAT-1528 Tasks view by id route contract

- **What it does:** tasks-views/[id]/route.ts (40 lines) patches or deletes one saved view.
- **Repo placement:** `apps/web/src/server/handlers/tasks-views/[id]/route.ts`.
- **Rules:**
  - PATCH accepts name, kind, filter, sortBy, groupBy; DELETE removes the row; ids resolve through the shared `routeId` helper.
  - The header references the repo's S3-17 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Invalid ids are 400; missing rows 404.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-views/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` view repos; tasks `_shared` helpers.
- **Notes:** Companion to PLAT-1527.

### PLAT-1529 Tasks worklog route contract

- **What it does:** tasks-worklog/route.ts (52 lines) is `GET /api/tasks-worklog?from=&to=`: per-day and per-task tracked-time rollups.
- **Repo placement:** `apps/web/src/server/handlers/tasks-worklog/route.ts`.
- **Rules:**
  - Defaults to the last 7 days ending today; rollups compute from the append-only session log; the response shape stays stable through the recorded leaf-only and week-depth math upgrades.
  - The header references the repo's S3-18, S3-28, and S3-88 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Default window is 7 days ending today.
  - [ ] Rollups derive from the session log only.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-worklog/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` time-log repos.
- **Notes:** The history view reads this.
