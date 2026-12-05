# Device sync: task sub-routes C (counter increment, project lifecycle, section assignments)

Grounded in `apps/web/src/server/handlers/{tasks-counters/[id]/increment,tasks-projects/[id]/archive,tasks-projects/[id]/duplicate,tasks-projects/[id]/restore,tasks-sections/assignments}/route.ts` (read this session).

### DISC-1016 Counter increment route contract

- **What it does:** tasks-counters/[id]/increment/route.ts (28 lines) is `POST /api/tasks-counters/[id]/increment`: counter taps.
- **Repo placement:** `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts`.
- **Rules:**
  - Body takes optional day and `by` (default 1); upserts the (counter, day) row ADDING by, so repeated taps accumulate.
  - The header references the repo's S3-19 and S3-91 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Repeated taps sum into one daily row.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` counter repos; tasks `_shared` helpers.
- **Notes:** The daily log in DISC-995 reads these rows.

### DISC-1017 Project archive route contract

- **What it does:** tasks-projects/[id]/archive/route.ts (17 lines) is `POST /api/tasks-projects/[id]/archive`: shelves a project.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/archive/route.ts`.
- **Rules:**
  - Shelving is idempotent; `archivedAt` records when, and finish-day plus the trophy-reopen flow read it.
  - The header references the repo's S3-17 and S3-75 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Re-archiving is a no-op.
  - [ ] archivedAt is set on archive.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-projects/[id]/archive/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` project repos; tasks `_shared` helpers.
- **Notes:** Inverse is DISC-1019.

### DISC-1018 Project duplicate route contract

- **What it does:** tasks-projects/[id]/duplicate/route.ts (20 lines) is `POST /api/tasks-projects/[id]/duplicate`: copies the project with its open tasks.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/duplicate/route.ts`.
- **Rules:**
  - Done and won't-do tasks stay behind; duplicating an archived project is a 400 (restore it first).
  - The header references the repo's S3-17 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Only open tasks copy.
  - [ ] Archived projects reject with 400.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-projects/[id]/duplicate/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` project repos; tasks `_shared` helpers.
- **Notes:** Differs from task duplicate (DISC-1009): filtered by state.

### DISC-1019 Project restore route contract

- **What it does:** tasks-projects/[id]/restore/route.ts (15 lines) is `POST /api/tasks-projects/[id]/restore`: the trophy-reopen flow.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/restore/route.ts`.
- **Rules:**
  - archivedAt clears and the project is active again; invalid ids are 400 via `routeId`.
  - The header references the repo's S3-17 and S3-75 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Restore clears archivedAt.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-projects/[id]/restore/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` project repos; tasks `_shared` helpers.
- **Notes:** Inverse of DISC-1017.

### DISC-1020 Section assignments route contract

- **What it does:** tasks-sections/assignments/route.ts (13 lines) is `GET /api/tasks-sections/assignments`: the task-to-section map for the Today list's inline section headers.
- **Repo placement:** `apps/web/src/server/handlers/tasks-sections/assignments/route.ts`.
- **Rules:**
  - One row per sectioned task, from migration 034's `task_items.section_id`; the page treats absent ids as unsectioned.
  - The header references the repo's S3-20 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Only sectioned tasks appear.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-sections/assignments/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` section repos.
- **Notes:** Absence means unsectioned, so clients need no default rows.
