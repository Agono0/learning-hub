# Device sync: API handlers S (sync, system dynamics, task by id, task attachments, task counters)

**Status:** reachable - `apps/web/src/server/handlers/sync/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{sync/route.ts,system-dynamics/route.ts,tasks/[id]/route.ts,tasks-attachments/[id]/route.ts,tasks-counters/[id]/route.ts}` (read this session).

### DISC-991 Sync route contract

- **What it does:** sync/route.ts (80 lines) is `/api/sync`: serverless free cloud sync (Dropbox, GitHub secret gist or private repo, Google Drive, WebDAV) plus optional AES-256-GCM end-to-end encryption configuration and execution.
- **Repo placement:** `apps/web/src/server/handlers/sync/route.ts`.
- **Rules:**
  - Runtime-neutral: outbound HTTP goes exclusively through `networkFetch` from `@learning-hub/ai-adapters` (Node fetch on web, the Tauri http plugin in the Windows/Android web worker), per the header.
  - Sync credentials stay strictly device-local in `sync_configs` and are masked on GET.
  - Execution goes through `executeCloudSync`, `getSyncConfig`, `listSyncDevices`, `saveSyncConfig` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] GET never returns unmasked credentials.
  - [ ] All outbound sync HTTP uses `networkFetch`.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/sync/route.ts` shipped.
- **Dependencies:** `@learning-hub/ai-adapters`; `@learning-hub/db` sync repos.
- **Notes:** This is the folder's namesake surface; E2EE is optional per config.

### DISC-992 System dynamics route contract

- **What it does:** system-dynamics/route.ts (102 lines) is the runtime-neutral handler for the system dynamics and feedback loop modeling studio.
- **Repo placement:** `apps/web/src/server/handlers/system-dynamics/route.ts`.
- **Rules:**
  - Compute delegates to core: `CANONICAL_SYSTEM_DYNAMICS_SCENARIOS`, `evaluateLearnerModel`, `generateSystemDynamicsFSRSDeck`, with zod at the boundary.
  - The header cites Forrester 1968 and 1971, Sterman 2000, and Meadows 2008 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Learner models evaluate and decks export through core.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/system-dynamics/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/system-dynamics`.
- **Notes:** Server side of the studio in PLAT-1443.

### DISC-993 Task by id route contract

- **What it does:** tasks/[id]/route.ts (62 lines) reads, patches, or deletes one task.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/route.ts`.
- **Rules:**
  - GET returns the task with tags joined (404 when missing); PATCH takes a validated UpdateTaskInput where tag ids replace the link rows, and integrity rules apply: no self-parent, no deeper nesting, referenced rows must exist.
  - DELETE takes a `via` enum (task-row, bulk, context-menu, finish-day), cascades to subtasks, links, reminders, attachments, time logs, and archive tiers, and returns the trash entry the client stores for undo/restore.
  - The header references the repo's S3-12 and S3-16 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] A delete returns the trash entry for undo.
  - [ ] Integrity violations are rejected.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` task repos.
- **Notes:** Client bulk bar is DISC-914.

### DISC-994 Task attachment route contract

- **What it does:** tasks-attachments/[id]/route.ts (17 lines) deletes one task attachment.
- **Repo placement:** `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts`.
- **Rules:**
  - DELETE resolves the id through the shared `routeId` helper (400 on invalid), deletes through `deleteTaskAttachment`, and 404s when the attachment is missing.
  - The header references the repo's S3-21 and S3-37 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Invalid ids are 400; missing rows are 404.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** Shared helpers centralize id parsing and error shapes.

### DISC-995 Task counter route contract

- **What it does:** tasks-counters/[id]/route.ts (61 lines) reads (with daily log), patches, or deletes one simple counter.
- **Repo placement:** `apps/web/src/server/handlers/tasks-counters/[id]/route.ts`.
- **Rules:**
  - GET takes from/to calendar days and returns the counter plus its daily log; the streak math reads per-day counts from here, per the header.
  - PATCH accepts label, color, archived; DELETE cascades the daily log.
  - The header references the repo's S3-19, S3-90, and S3-91 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] The daily log respects the from/to window.
  - [ ] Deleting cascades the log.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-counters/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` counter repos; tasks `_shared` helpers.
- **Notes:** Counter streaks derive from the log, never stored separately.
