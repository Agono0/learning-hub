# Device sync: task sub-routes A (archive, attachments, complete, duplicate, reopen)

Grounded in `apps/web/src/server/handlers/tasks/[id]/{archive,attachments,complete,duplicate,reopen}/route.ts` (read this session).

### DISC-1006 Task archive route contract

- **What it does:** tasks/[id]/archive/route.ts (29 lines) is `POST /api/tasks/[id]/archive`: moves a task into an archive tier.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/archive/route.ts`.
- **Rules:**
  - Tier `young` is the default; `old` is deep storage. Upsert semantics: re-archiving moves the tier. The task row keeps its state and timestamps, so restore brings it back unchanged.
  - The header references the repo's S3-11 and S3-16 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Re-archiving moves tiers instead of duplicating rows.
  - [ ] Archive never mutates done state or timestamps.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/archive/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` archive repo; tasks `_shared` helpers.
- **Notes:** Pairs with restore in DISC-1011.

### DISC-1007 Task attachments list route contract

- **What it does:** tasks/[id]/attachments/route.ts (38 lines) lists and creates one task's attachments.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/attachments/route.ts`.
- **Rules:**
  - GET returns the task's files, URLs, and commands; POST takes a typed body: `type` file, url, or command, plus value and optional title.
  - The header references the repo's S3-21 and S3-37 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] The three attachment kinds validate distinctly.
  - [ ] Missing tasks 404.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/attachments/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` attachment repos; tasks `_shared` helpers.
- **Notes:** Delete lives in DISC-994.

### DISC-1008 Task complete route contract

- **What it does:** tasks/[id]/complete/route.ts (22 lines) is `POST /api/tasks/[id]/complete`: marks the task done.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/complete/route.ts`.
- **Rules:**
  - Parent completion sweeps its open subtasks, per the recorded reference behavior.
  - Completing a won't-do task is a domain error: 400 with code `wontdo-cannot-complete`; reopen it first.
  - The header references the repo's S3-16 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Completing a parent completes open subtasks.
  - [ ] Won't-do completion returns 400 with the wontdo code.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/complete/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** The error code is part of the client contract.

### DISC-1009 Task duplicate route contract

- **What it does:** tasks/[id]/duplicate/route.ts (21 lines) is `POST /api/tasks/[id]/duplicate`: copies the task.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/duplicate/route.ts`.
- **Rules:**
  - The copy gets a `(copy)` suffix, fresh ids, not-done state, and an empty time map; subtasks and tag links are copied; returns 201 with the new task.
  - The header references the repo's S3-16 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] The duplicate carries no time logs.
  - [ ] Subtasks and tags copy across.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/duplicate/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** Fresh ids keep the copy independent.

### DISC-1010 Task reopen route contract

- **What it does:** tasks/[id]/reopen/route.ts (21 lines) is `POST /api/tasks/[id]/reopen`: reopens a done task or un-marks a won't-do task.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/reopen/route.ts`.
- **Rules:**
  - Reopening also clears any archive tier row, so the task is fully back on the active lists.
  - The header references the repo's S3-16 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Reopen clears the archive tier.
  - [ ] Both done and won't-do states reopen.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/reopen/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** The won't-do escape hatch for DISC-1008's domain error.
