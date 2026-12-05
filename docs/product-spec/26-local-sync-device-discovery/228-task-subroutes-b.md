# Device sync: task sub-routes B (restore, section, tags, bulk, order)

Grounded in `apps/web/src/server/handlers/tasks/{[id]/restore,[id]/section,[id]/tags,bulk,order}/route.ts` (read this session).

### DISC-1011 Task restore route contract

- **What it does:** tasks/[id]/restore/route.ts (19 lines) is `POST /api/tasks/[id]/restore`: returns an archived task to the active lists.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/restore/route.ts`.
- **Rules:**
  - The tier row is removed and the task keeps its original done/open state and timestamps.
  - The header references the repo's S3-11 and S3-16 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Restore removes only the tier row.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/restore/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** Inverse of DISC-1006.

### DISC-1012 Task section route contract

- **What it does:** tasks/[id]/section/route.ts (28 lines) is `PUT /api/tasks/[id]/section`: the drag-into-section write path.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/section/route.ts`.
- **Rules:**
  - Body is `{ sectionId: number | null }` to assign or unassign; backed by migration 034's `task_items.section_id` column. Unknown sections and unknown tasks are 404 via the repo's integrity error mapping.
  - The header references the repo's S3-20 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Null sectionId unassigns.
  - [ ] Unknown section ids 404.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/section/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** Migration numbers are shipped and described as-is.

### DISC-1013 Task tags replace route contract

- **What it does:** tasks/[id]/tags/route.ts (29 lines) is `PUT /api/tasks/[id]/tags`: wholesale tag-set replacement on one task (the multi-select edit-tags flow).
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/tags/route.ts`.
- **Rules:**
  - Every tag id must exist: unknown ids are a 400 and the previous set is left untouched, because the repo checks before writing.
  - The header references the repo's S3-16 and S3-70 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] A bad tag id changes nothing.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/[id]/tags/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; tasks `_shared` helpers.
- **Notes:** Check-before-write keeps replacement atomic.

### DISC-1014 Task bulk route contract

- **What it does:** tasks/bulk/route.ts (29 lines) is `POST /api/tasks/bulk`: the single batch path behind the multi-select bar.
- **Repo placement:** `apps/web/src/server/handlers/tasks/bulk/route.ts`.
- **Rules:**
  - One core `bulkOp` over a selection, persisted transactionally; per-task failures never abort the batch: they land in `skipped` with the reason, and unknown ids come back as `{ id, reason: 'not found' }` so the UI can point at the rows.
  - The header references the repo's S3-16 and S3-70 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] A partial failure still reports successes and skipped rows.
  - [ ] The op schema comes from core.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/bulk/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` bulk apply; `@learning-hub/core` bulk schema.
- **Notes:** Feeds the bulk bar in DISC-914.

### DISC-1015 Task order route contract

- **What it does:** tasks/order/route.ts (38 lines) is `POST /api/tasks/order`: persists display order.
- **Repo placement:** `apps/web/src/server/handlers/tasks/order/route.ts`.
- **Rules:**
  - Two body shapes, zod-discriminated on the presence of `ids`: `{ ids: [...] }` persists dense ordinals 0..n-1 (ids outside the list untouched); `{ id, targetIndex, listIds }` is a single drag where core `moveTo` computes the new order and the response echoes it so client state converges after optimistic updates.
  - The header references the repo's S3-16 and S3-60 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Full-list writes produce dense ordinals.
  - [ ] Drag responses echo the authoritative order.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks/order/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` moveTo; `@learning-hub/db`.
- **Notes:** Echoing the order defeats optimistic-update drift.
