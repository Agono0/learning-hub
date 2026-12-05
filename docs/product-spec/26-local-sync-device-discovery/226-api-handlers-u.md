# Device sync: API handlers U (repeat configs, schedule, sections, tags, worklog)

**Status:** reachable - `apps/web/src/server/handlers/tasks-repeat-cfgs/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{tasks-repeat-cfgs/[id]/route.ts,tasks-schedule/route.ts,tasks-sections/[id]/route.ts,tasks-tags/[id]/route.ts,tasks-time/[id]/route.ts}` (read this session).

### DISC-1001 Tasks repeat config route contract

- **What it does:** tasks-repeat-cfgs/[id]/route.ts (53 lines) patches or deletes one repeat config.
- **Repo placement:** `apps/web/src/server/handlers/tasks-repeat-cfgs/[id]/route.ts`.
- **Rules:**
  - PATCH takes a partial repeat-input patch (title capped at 200 chars per the schema); DELETE makes referencing tasks one-off: their repeatCfgId is nulled, the recorded "remove repeat" behavior.
  - The header references the repo's S3-19 and S3-92 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Deleting a repeat config never deletes its tasks; it converts them to one-off.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-repeat-cfgs/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` repeat-config repos; tasks `_shared` helpers.
- **Notes:** Config and its tasks are separate lifecycles.

### DISC-1002 Tasks schedule route contract

- **What it does:** tasks-schedule/route.ts (67 lines) is `GET /api/tasks-schedule`: the day-block timeline data (default 30 days).
- **Repo placement:** `apps/web/src/server/handlers/tasks-schedule/route.ts`.
- **Rules:**
  - Returns one row per day carrying blocks sized by estimate (`estimateMs` per block; tracked time for the day rides along) and deadline flags for tasks whose hard deadline lands that day; open tasks with a due date in the horizon become day blocks and overdue work is summarized separately, per the header.
  - The header references the repo's S3-19, S3-26, S3-63, and S3-95 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Blocks carry estimateMs for sizing.
  - [ ] Deadline flags appear on their day.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-schedule/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` task and time-log repos.
- **Notes:** Sizing lives server-side so clients stay thin.

### DISC-1003 Tasks section route contract

- **What it does:** tasks-sections/[id]/route.ts (37 lines) patches or deletes one task list section.
- **Repo placement:** `apps/web/src/server/handlers/tasks-sections/[id]/route.ts`.
- **Rules:**
  - PATCH accepts name (trimmed, 1-200 chars) and sortOrder; DELETE removes the row, and sections have no dependents per the header.
  - The header references the repo's S3-17 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Blank names are rejected.
  - [ ] Delete requires no cascade.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-sections/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` section repos; tasks `_shared` helpers.
- **Notes:** The lightest route in the tasks family.

### DISC-1004 Tasks tag route contract

- **What it does:** tasks-tags/[id]/route.ts (39 lines) patches or deletes one tag.
- **Repo placement:** `apps/web/src/server/handlers/tasks-tags/[id]/route.ts`.
- **Rules:**
  - PATCH accepts name (1-100 chars) and color; renames re-normalize and a name clash is a 409; DELETE unlinks every task, then removes the row.
  - The header references the repo's S3-17 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] A rename colliding with an existing tag returns 409.
  - [ ] Delete unlinks before removing.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-tags/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` tag repos; tasks `_shared` helpers.
- **Notes:** Normalization makes renames idempotent.

### DISC-1005 Tasks time correction route contract

- **What it does:** tasks-time/[id]/route.ts (21 lines) deletes one erroneous worklog session row.
- **Repo placement:** `apps/web/src/server/handlers/tasks-time/[id]/route.ts`.
- **Rules:**
  - DELETE removes the session row and re-derives the task's per-day map; the map is recomputed, never patched by hand, per the header.
  - The header references the repo's S3-18 and S3-28 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Deleting a row recomputes the per-day map.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-time/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` time-log repos; tasks `_shared` helpers.
- **Notes:** Inline correction is delete-plus-recompute, matching the recorded reference behavior.
