# Device sync: API handlers T (tasks finish day, tasks metrics, tasks planner, tasks projects, tasks reminders)

**Status:** reachable - `apps/web/src/server/handlers/tasks-finish-day/route.ts` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{tasks-finish-day/route.ts,tasks-metrics/route.ts,tasks-planner/route.ts,tasks-projects/[id]/route.ts,tasks-reminders/[id]/route.ts}` (read this session).

### DISC-996 Tasks finish day route contract

- **What it does:** tasks-finish-day/route.ts (53 lines) is `POST /api/tasks-finish-day`: the finish-day flow's data pass in one response.
- **Repo placement:** `apps/web/src/server/handlers/tasks-finish-day/route.ts`.
- **Rules:**
  - Body takes an optional day (default today, UTC); the response carries `completedThatDay` (tasks whose doneAt falls on the day), `trackedMs` for the day, `stillOpenForDay` (open tasks due that day, the plan-tomorrow prompt), and `archive` (the auto-archive pass applied: young and old tiers).
  - The header references the repo's S3-11, S3-18, and S3-29 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] One POST returns all four sections.
  - [ ] The archive pass runs as part of the flow.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-finish-day/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` task repos and archive pass.
- **Notes:** Single-roundtrip by design.

### DISC-997 Tasks metrics route contract

- **What it does:** tasks-metrics/route.ts (48 lines) reads per-day metric records for charts and upserts one day.
- **Repo placement:** `apps/web/src/server/handlers/tasks-metrics/route.ts`.
- **Rules:**
  - GET takes from/to calendar days; POST upserts one day where `metrics` entries merge per key (per-key addition) while `impact` (1-4), `energy` (1-3), and `reflection` replace when given, per the header.
  - The header references the repo's S3-19, S3-30, and S3-50 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Repeated upserts add per metric key, never duplicate rows.
  - [ ] Impact and energy validate in range.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-metrics/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` metric days.
- **Notes:** The evaluation sheet writes here.

### DISC-998 Tasks planner route contract

- **What it does:** tasks-planner/route.ts (66 lines) is `GET /api/tasks-planner`: the day-column planner data.
- **Repo placement:** `apps/web/src/server/handlers/tasks-planner/route.ts`.
- **Rules:**
  - Query takes days and from (default 7 days from today); returns open tasks grouped by due day (date part of due, timed dues included), per-day estimated and tracked totals, plus the overdue row (open tasks due before today), per the header.
  - The header references the repo's S3-19 and S3-25 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Timed dues group by their date part.
  - [ ] Overdue work lands in the separate overdue row.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-planner/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` task and time-log repos.
- **Notes:** Read-only planner feed.

### DISC-999 Tasks project route contract

- **What it does:** tasks-projects/[id]/route.ts (51 lines) reads, patches, or deletes one project.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/route.ts`.
- **Rules:**
  - PATCH accepts title, notes, backlogFlag, color; DELETE follows the recorded semantics: tasks move to the inbox, the project row is removed, and their time logs and history stay.
  - The header references the repo's S3-17 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Deleting a project never deletes its tasks' logs.
  - [ ] Orphaned tasks land in the inbox.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-projects/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` project repos; tasks `_shared` helpers.
- **Notes:** Delete semantics are the load-bearing rule.

### DISC-1000 Tasks reminder route contract

- **What it does:** tasks-reminders/[id]/route.ts (39 lines) patches or deletes one task reminder.
- **Repo placement:** `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts`.
- **Rules:**
  - PATCH accepts `remindAt` for at_time rows, `offsetMs` for relative rows, and `exactAlarm` for both; DELETE removes the row.
  - The header references the repo's S3-19 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] remindAt and offsetMs apply to their respective row kinds.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` reminder repos; tasks `_shared` helpers.
- **Notes:** Two reminder kinds share one route.
