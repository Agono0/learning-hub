# 50.21 Tasks handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/tasks/**` (route headers cite S3-09, S3-11, S3-12, S3-16, S3-18, S3-20, S3-21, S3-23, S3-37, S3-60 and S3-70 from the planned tasks spec, cross-owner). This file covers the core task routes; the sibling families (tasks-projects, tasks-sections, tasks-tags, tasks-counters, tasks-time, tasks-reminders, tasks-repeat-cfgs, tasks-views, tasks-worklog, tasks-planner, tasks-schedule, tasks-finish-day, tasks-attachments) get their own as-built files. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

Every tasks route shares `_shared.ts`: the path id must be a positive integer (400 `Invalid id` otherwise), and `taskErrorResponse` maps errors once for all of them: `TaskDomainError` to 400 with the stable domain code, Zod failures to 400 with per-field detail, a repo message ending "not found" to 404, "already exists" to 409, "Unknown tag ids" to 400, anything else rethrown into `withRoute`'s 500. SQLite FKs are off; the repos own referential integrity.

### TSK-101 The task list and task creation

- **Parent / sub-features:** TSK (tasks handlers). Children: TSK-102..112.
- **What it does:** `GET /api/tasks` lists tasks with SP list semantics; `POST /api/tasks` creates one task.
- **Rules and edge cases:**
  1. Defaults return OPEN top-level tasks across all projects in display order (`order`, then id): the shape the Today/Inbox page and tag filters read.
  2. `projectId` scopes: `all` (default) every project, `inbox` no project, or a positive id for one project.
  3. `parentId` scopes: `top` (default) top-level only, `all` or its alias `any` (six task pages already send `any`, per the code comment) any level, or an id for that task's subtasks.
  4. `includeDone` and `includeWontdo` are literal `'0'`/`'1'` strings, defaulting to `'0'`; `limit` is a positive integer capped at 1000.
  5. Create validates the core `createTaskInputSchema` (title required); project, tags and repeat-config existence is enforced by the repo and surfaces through the shared error map. Short-syntax parsing happens client-side (S3-09) and arrives as structured fields.
  6. Create answers 201 with the persisted core model.
- **Data:** reads and writes `task_items` and link rows.
- **API and events:** `GET` and `POST /api/tasks`. No events.
- **UI:** Today/Inbox page; the boards page reads with `includeDone=1&includeWontdo=1` (`apps/web/app/boards/page.tsx` line 163).
- **Repo placement:** `apps/web/src/server/handlers/tasks/route.ts`; `listTaskItems`, `createTaskItem` in `packages/db`; `createTaskInputSchema` in `packages/core`.
- **Dependencies:** TSK-102..112 all operate on what this creates.
- **Acceptance:**
  - [ ] Default GET never returns done or won't-do tasks.
  - [ ] `parentId=any` behaves exactly like `parentId=all`.
- **Test plan:** handler tests for each scope combination and the defaults.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** titles pass through unchanged, Arabic included.

### TSK-102 One task: read, patch, delete with a trash entry

- **Parent / sub-features:** TSK. Parent TSK-101.
- **What it does:** `GET /api/tasks/[id]` returns the task with tags joined; `PATCH` applies a validated update; `DELETE` removes the task and returns the trash entry the client stores for undo.
- **Rules and edge cases:**
  1. GET answers 404 `Task not found` for a missing id.
  2. PATCH validates `updateTaskInputSchema`: tag ids in the body REPLACE the link rows; the repo enforces integrity (no self-parent, no deeper nesting, referenced rows must exist), mapped by the shared error helper.
  3. PATCH checks existence before reading the body, and again after the update (a concurrent delete between the two still answers 404).
  4. DELETE takes a `via` query (`task-row` default, or `bulk`, `context-menu`, `finish-day`) recorded in the trash entry; it builds the trash entry FIRST (S3-12), then deletes. The delete cascades to subtasks, links, reminders, attachments, time logs and archive tiers.
  5. The DELETE response is `{ deleted, trash }`: the client keeps `trash` to restore later.
- **Data:** reads, writes and deletes tasks and all dependent rows.
- **API and events:** `GET`, `PATCH`, `DELETE /api/tasks/[id]?via=`. No events.
- **UI:** task rows across the tasks pages; boards PATCH through `apps/web/app/boards/page.tsx` line 187.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/route.ts`; `getTaskItem`, `updateTaskItem`, `deleteTaskItem`, `buildTrashEntry` in `packages/db`.
- **Dependencies:** TSK-111 (the tag replacement PATCH mirrors).
- **Acceptance:**
  - [ ] The trash entry exists even though the task row is gone.
  - [ ] Deleting a parent removes its subtasks.
- **Test plan:** handler tests for the delete response shape and the cascade; PATCH integrity cases.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-103 Completing a task

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `POST /api/tasks/[id]/complete` marks a task done.
- **Rules and edge cases:**
  1. SP parent completion sweeps its open subtasks (per the header; the repo owns the sweep).
  2. Completing a won't-do task is a domain error: 400 with code `wontdo-cannot-complete`. The fix is reopen first.
  3. Missing task: 404 `Task not found`.
- **Data:** writes task state.
- **API and events:** `POST /api/tasks/[id]/complete`. No events.
- **UI:** task rows and the multi-select bar (TSK-108 for batches).
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/complete/route.ts`; `completeTaskItem` in `packages/db`.
- **Dependencies:** TSK-104 (reopen is the reverse).
- **Acceptance:**
  - [ ] Completing a parent completes its open subtasks.
  - [ ] A won't-do task answers 400 `wontdo-cannot-complete`.
- **Test plan:** handler tests for the sweep and the won't-do rejection.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-104 Reopening a task

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `POST /api/tasks/[id]/reopen` returns a done task to open, or un-marks a won't-do task.
- **Rules and edge cases:**
  1. Reopening also clears any archive tier row: the task is fully back on the active lists in one call (no separate TSK-106 needed).
  2. Missing task: 404.
  3. Domain errors (an illegal transition from core) map to 400 with the stable code.
- **Data:** writes task state; deletes the archive tier row.
- **API and events:** `POST /api/tasks/[id]/reopen`. No events.
- **UI:** done lists and won't-do lists.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/reopen/route.ts`; `reopenTaskItem` in `packages/db`.
- **Dependencies:** TSK-103, TSK-105.
- **Acceptance:**
  - [ ] Reopening an archived done task clears the tier and the done flag together.
- **Test plan:** handler test for the combined reopen.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-105 Archive tiers: young and old

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `POST /api/tasks/[id]/archive` moves a task into an archive tier without touching its done/open state.
- **Rules and edge cases:**
  1. Two tiers: `young` (default) and `old` (deep storage, S3-11). Re-archiving UPSERTS: it moves the task between tiers rather than failing.
  2. An optional `archivedAt` string overrides the timestamp; finish-day passes its own clock so a late-night run dates the archive correctly.
  3. The task row keeps its state and timestamps; TSK-106 brings it back unchanged.
- **Data:** writes the archive tier row.
- **API and events:** `POST /api/tasks/[id]/archive`. No events.
- **UI:** the archive surfaces (S3-11).
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/archive/route.ts`; `archiveTaskItem` in `packages/db`.
- **Dependencies:** TSK-106; the finish-day route (separate family file).
- **Acceptance:**
  - [ ] Archiving twice with different tiers leaves exactly one tier row.
- **Test plan:** handler test for the tier move.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-106 Restoring an archived task

- **Parent / sub-features:** TSK. Parent TSK-105.
- **What it does:** `POST /api/tasks/[id]/restore` returns an archived task to the active lists.
- **Rules and edge cases:**
  1. Only the tier row is removed: the task keeps its original done/open state and timestamps (S3-11 parity).
  2. A task that is not archived answers 404 with `{ error: 'Task is not archived', restored: false }`; success is `{ restored: true }`.
  3. This is archive restore only; undoing a DELETE uses the trash entry from TSK-102, not this route.
- **Data:** deletes the archive tier row.
- **API and events:** `POST /api/tasks/[id]/restore`. No events.
- **UI:** the archive surfaces.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/restore/route.ts`; `restoreTaskItem` in `packages/db`.
- **Dependencies:** TSK-105.
- **Acceptance:**
  - [ ] A done archived task comes back done.
- **Test plan:** handler tests for both response shapes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-107 Duplicating a task

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `POST /api/tasks/[id]/duplicate` copies a task SP-style.
- **Rules and edge cases:**
  1. The copy gets a `(copy)` suffix, fresh ids, open state and an empty time map.
  2. Subtasks and tag links are copied with it.
  3. Answers 201 with the new task; missing source: 404.
- **Data:** writes tasks and link rows.
- **API and events:** `POST /api/tasks/[id]/duplicate`. No events.
- **UI:** task row menus.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/duplicate/route.ts`; `duplicateTaskItem` in `packages/db`.
- **Dependencies:** TSK-101.
- **Acceptance:**
  - [ ] The copy shares no ids with the source, including subtasks.
- **Test plan:** handler test for the copy shape.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the `(copy)` suffix is literal ASCII on any title, Arabic included.

### TSK-108 Bulk operations over a selection

- **Parent / sub-features:** TSK. Parent TSK-101.
- **What it does:** `POST /api/tasks/bulk` applies one core `bulkOp` to a selection of up to 200 tasks, the single batch path behind the multi-select bar (S3-70).
- **Rules and edge cases:**
  1. The body is `{ ids: 1..200 positive ints, op }` where `op` is the core `bulkOpSchema`; the batch persists transactionally.
  2. Per-task failures never abort the batch: they land in `skipped` with the reason, and unknown ids come back as `{ id, reason: 'not found' }` so the UI can point at the exact rows.
  3. The response is `{ applied, skipped }`.
- **Data:** writes tasks in one transaction.
- **API and events:** `POST /api/tasks/bulk`. No events.
- **UI:** the multi-select bar.
- **Repo placement:** `apps/web/src/server/handlers/tasks/bulk/route.ts`; `bulkApplyTaskItems` in `packages/db`; `bulkOpSchema` in `packages/core`.
- **Dependencies:** TSK-102 (single-task equivalents).
- **Acceptance:**
  - [ ] A batch with one bad id applies the rest and reports the bad one.
- **Test plan:** handler test mixing valid and unknown ids.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-109 Display order: dense renumber or a single drag

- **Parent / sub-features:** TSK. Parent TSK-101.
- **What it does:** `POST /api/tasks/order` persists display order, either as a full list or as one drag.
- **Rules and edge cases:**
  1. `{ ids: [...] }` (1 to 500) persists dense ordinals 0..n-1, S3-60's simplest-correct strategy; ids outside the list keep their order values.
  2. `{ id, targetIndex, listIds }` is a single drag: core `moveTo` computes the new order, the repo persists it, and the response echoes the full new order so client state converges even after optimistic updates.
  3. The two shapes are a zod union discriminated on the presence of `ids`.
- **Data:** writes task order values.
- **API and events:** `POST /api/tasks/order`. No events.
- **UI:** drag-and-drop lists.
- **Repo placement:** `apps/web/src/server/handlers/tasks/order/route.ts`; `setTaskOrder`, `moveTaskItem` in `packages/db`; `moveTo` in `packages/core`.
- **Dependencies:** TSK-101 (the list reads this order).
- **Acceptance:**
  - [ ] A drag response order matches what GET returns next.
- **Test plan:** handler tests for both body shapes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-110 Assigning a section

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `PUT /api/tasks/[id]/section` assigns a task to a section or unassigns it (the drag-into-section write path).
- **Rules and edge cases:**
  1. The body is `{ sectionId: number | null }`: null unassigns.
  2. An unknown section surfaces through the repo's integrity error as 404 (S3-20 upgrade, migration 034's `task_items.section_id`); an unknown task is 404 `Task not found` before the body is read.
  3. The response echoes `{ taskId, sectionId }`.
- **Data:** writes `task_items.section_id`.
- **API and events:** `PUT /api/tasks/[id]/section`. No events.
- **UI:** section boards.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/section/route.ts`; `setTaskItemSection` in `packages/db`.
- **Dependencies:** the tasks-sections routes (separate family file).
- **Acceptance:**
  - [ ] `sectionId: null` clears the assignment.
- **Test plan:** handler tests for assign, unassign and unknown section.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-111 Replacing a task's tag set

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `PUT /api/tasks/[id]/tags` replaces the task's whole tag set (the multi-select "edit tags" flow, S3-70).
- **Rules and edge cases:**
  1. The body is `{ tagIds: up to 50 positive ints }`; this is wholesale replacement, not add/remove.
  2. Every tag id must exist: unknown ids are a 400 and the previous set is left untouched (the repo checks before writing).
  3. The response re-reads the task and answers `{ tagIds }` as persisted.
- **Data:** writes tag link rows.
- **API and events:** `PUT /api/tasks/[id]/tags`. No events.
- **UI:** the tag editor.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/tags/route.ts`; `setTaskItemTags` in `packages/db`.
- **Dependencies:** the tasks-tags routes (separate family file).
- **Acceptance:**
  - [ ] One unknown id in the list changes nothing.
- **Test plan:** handler tests for the atomic rejection and the empty set.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSK-112 Task attachments: files, URLs and commands

- **Parent / sub-features:** TSK. Parent TSK-102.
- **What it does:** `GET /api/tasks/[id]/attachments` lists a task's attachments; `POST` adds one (S3-21/S3-37).
- **Rules and edge cases:**
  1. Three types: `file`, `url`, `command`. The `value` is a trimmed string of 1 to 2000 characters; `title` is optional, trimmed, max 200, nullable.
  2. Both routes check the task exists first (404 `Task not found`).
  3. Create answers 201 with the row. Deleting one attachment lives on the separate `tasks-attachments/[id]` route (separate family file).
  4. No content upload happens here: a `file` attachment stores a reference string, not bytes.
- **Data:** reads and writes attachment rows.
- **API and events:** `GET` and `POST /api/tasks/[id]/attachments`. No events.
- **UI:** the task detail panel.
- **Repo placement:** `apps/web/src/server/handlers/tasks/[id]/attachments/route.ts`; `listTaskAttachments`, `createTaskAttachment` in `packages/db`.
- **Dependencies:** TSK-102 (delete cascades with the task).
- **Acceptance:**
  - [ ] An empty `value` is 400.
- **Test plan:** handler tests per type and the trim rules.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** values and titles pass through unchanged, Arabic included.
