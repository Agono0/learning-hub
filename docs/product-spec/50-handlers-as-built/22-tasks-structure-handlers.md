# 50.22 Tasks structure handlers: projects, sections, tags, counters (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/tasks-{projects,sections,tags,counters}/**` (route headers cite S3-17, S3-19, S3-20, S3-23, S3-75, S3-90 and S3-91 from the planned tasks spec, cross-owner). Core task routes are in `21-tasks-handlers.md`; the same `_shared.ts` id check and error map applies here. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### TSS-101 Listing and creating projects

- **Parent / sub-features:** TSS (tasks structure). Sibling of TSK in `21-tasks-handlers.md`.
- **What it does:** `GET /api/tasks-projects` returns every project row; `POST` creates one.
- **Rules and edge cases:**
  1. The list is unfiltered: backlog and archived projects included, and core selectors sort the views (per the header).
  2. Create takes `{ title, notes?, backlogFlag?, color? }`: title trimmed, 1 to 200 chars; notes up to 10000 chars, nullable; color up to 40 chars, nullable.
  3. Answers 201 with the row.
- **Data:** reads and writes project rows.
- **API and events:** `GET` and `POST /api/tasks-projects`. No events.
- **UI:** the project list and task page sidebars.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/route.ts`; `listTaskProjects`, `createTaskProjectRow` in `packages/db`.
- **Dependencies:** TSK-101 (tasks scope by project).
- **Acceptance:**
  - [ ] An archived project still appears in the list.
- **Test plan:** handler test for the unfiltered list.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** titles and notes pass through unchanged, Arabic included.

### TSS-102 One project: read, patch, delete to inbox

- **Parent / sub-features:** TSS. Sibling TSS-101.
- **What it does:** `GET /api/tasks-projects/[id]` returns the row; `PATCH` edits it; `DELETE` removes the project SP-style.
- **Rules and edge cases:**
  1. PATCH accepts `{ title?, notes?, backlogFlag?, color? }` with the same limits as create.
  2. DELETE is SP semantics: the project's tasks move to the inbox, the project row is removed, and the tasks' time logs and history stay (per the header).
  3. Missing project answers 404 `Project not found` on all three.
- **Data:** reads, writes and deletes project rows; rewrites task project links on delete.
- **API and events:** `GET`, `PATCH`, `DELETE /api/tasks-projects/[id]`. No events.
- **UI:** project pages and menus.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/route.ts`; `getTaskProject`, `updateTaskProjectRow`, `deleteTaskProjectRow` in `packages/db`.
- **Dependencies:** TSS-103..105.
- **Acceptance:**
  - [ ] Deleting a project leaves its tasks open in the inbox.
- **Test plan:** handler test for the inbox move.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-103 Shelving a project

- **Parent / sub-features:** TSS. Sibling TSS-102.
- **What it does:** `POST /api/tasks-projects/[id]/archive` shelves a project.
- **Rules and edge cases:**
  1. Shelving is idempotent: re-archiving is fine, `archivedAt` just records when.
  2. Finish-day and the trophy-reopen flow (S3-75) read `archivedAt`.
  3. Missing project: 404.
- **Data:** writes the project row.
- **API and events:** `POST /api/tasks-projects/[id]/archive`. No events.
- **UI:** project menus.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/archive/route.ts`; `archiveTaskProjectRow` in `packages/db`.
- **Dependencies:** TSS-104 (an archived project cannot duplicate), TSS-105.
- **Acceptance:**
  - [ ] Archiving twice answers 200 both times.
- **Test plan:** handler test for idempotency.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-104 Duplicating a project

- **Parent / sub-features:** TSS. Sibling TSS-102.
- **What it does:** `POST /api/tasks-projects/[id]/duplicate` copies a project with its OPEN tasks only.
- **Rules and edge cases:**
  1. Done and won't-do tasks stay behind (per the header).
  2. Duplicating an archived project is a 400: restore it first.
  3. Answers 201; missing project: 404.
- **Data:** writes a project row and task copies.
- **API and events:** `POST /api/tasks-projects/[id]/duplicate`. No events.
- **UI:** project menus.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/duplicate/route.ts`; `duplicateTaskProjectRow` in `packages/db`.
- **Dependencies:** TSS-105.
- **Acceptance:**
  - [ ] The copy contains no done tasks.
- **Test plan:** handler tests for the open-only copy and the archived rejection.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-105 Restoring a shelved project

- **Parent / sub-features:** TSS. Sibling TSS-103.
- **What it does:** `POST /api/tasks-projects/[id]/restore` reactivates a shelved project (the trophy-reopen flow, S3-75).
- **Rules and edge cases:**
  1. `archivedAt` clears and the project is active again; tasks were never touched.
  2. Missing project: 404.
- **Data:** writes the project row.
- **API and events:** `POST /api/tasks-projects/[id]/restore`. No events.
- **UI:** the trophy case.
- **Repo placement:** `apps/web/src/server/handlers/tasks-projects/[id]/restore/route.ts`; `restoreTaskProjectRow` in `packages/db`.
- **Dependencies:** TSS-103.
- **Acceptance:**
  - [ ] A restored project shows its tasks as before.
- **Test plan:** handler test for the round trip.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-106 Listing and creating sections

- **Parent / sub-features:** TSS. Sibling of TSK-110.
- **What it does:** `GET /api/tasks-sections` lists sections in display order; `POST` creates one.
- **Rules and edge cases:**
  1. Create takes `{ name, sortOrder? }`: name trimmed, 1 to 200 chars; an omitted sortOrder appends to the end of the list.
  2. Answers 201 with the row.
- **Data:** reads and writes section rows.
- **API and events:** `GET` and `POST /api/tasks-sections`. No events.
- **UI:** the Today list's section headers.
- **Repo placement:** `apps/web/src/server/handlers/tasks-sections/route.ts`; `listSections`, `createSection` in `packages/db`.
- **Dependencies:** TSK-110 (tasks assign to these).
- **Acceptance:**
  - [ ] A section created without sortOrder lands last.
- **Test plan:** handler test for the default order.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** names pass through unchanged, Arabic included.

### TSS-107 Renaming, reordering and deleting a section

- **Parent / sub-features:** TSS. Sibling TSS-106.
- **What it does:** `PATCH /api/tasks-sections/[id]` edits `{ name?, sortOrder? }`; `DELETE` removes the section.
- **Rules and edge cases:**
  1. Sections have no dependents (per the header): delete does not cascade, and tasks pointing at a deleted section keep their `section_id` value until reassigned (the assignments map simply stops showing them under a live section; flagged for the owner).
  2. Missing section: 404 `Section not found` on both.
- **Data:** writes and deletes section rows.
- **API and events:** `PATCH` and `DELETE /api/tasks-sections/[id]`. No events.
- **UI:** section headers.
- **Repo placement:** `apps/web/src/server/handlers/tasks-sections/[id]/route.ts`; `updateSection`, `deleteSection` in `packages/db`.
- **Dependencies:** TSS-108.
- **Acceptance:**
  - [ ] Deleting a section leaves tasks visible, unsectioned in the UI.
- **Test plan:** handler tests for both verbs.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the orphaned `section_id` behavior is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-108 The task to section assignments map

- **Parent / sub-features:** TSS. Sibling TSS-106.
- **What it does:** `GET /api/tasks-sections/assignments` returns the task-to-section map for the Today list's inline section headers.
- **Rules and edge cases:**
  1. One row per SECTIONED task (migration 034's `task_items.section_id`); the page treats absent ids as unsectioned.
  2. Read-only, no params, not paginated.
- **Data:** reads `task_items`.
- **API and events:** `GET /api/tasks-sections/assignments`. No events.
- **UI:** the Today list.
- **Repo placement:** `apps/web/src/server/handlers/tasks-sections/assignments/route.ts`; `listTaskSectionAssignments` in `packages/db`.
- **Dependencies:** TSK-110 (the write path).
- **Acceptance:**
  - [ ] A task with `section_id` null never appears.
- **Test plan:** handler test for the filtered map.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-109 Listing and creating tags

- **Parent / sub-features:** TSS. Sibling of TSK-111.
- **What it does:** `GET /api/tasks-tags` lists every tag in creation order; `POST` creates one.
- **Rules and edge cases:**
  1. The S3-23 tag pages and filter chips read this list.
  2. Create takes `{ name, color? }`; names are normalized and unique: a duplicate is a 409 through the shared error map.
  3. Answers 201 with the row.
- **Data:** reads and writes tag rows.
- **API and events:** `GET` and `POST /api/tasks-tags`. No events.
- **UI:** tag pages and filter chips.
- **Repo placement:** `apps/web/src/server/handlers/tasks-tags/route.ts`; tag repos in `packages/db`.
- **Dependencies:** TSK-111.
- **Acceptance:**
  - [ ] Creating a tag with an existing normalized name is 409.
- **Test plan:** handler test for the normalization clash.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** names pass through unchanged, Arabic included; normalization rules live in the repo.

### TSS-110 Renaming, recoloring and deleting a tag

- **Parent / sub-features:** TSS. Sibling TSS-109.
- **What it does:** `PATCH /api/tasks-tags/[id]` edits `{ name?, color? }`; `DELETE` removes the tag.
- **Rules and edge cases:**
  1. Renames re-normalize: a clash with another tag is a 409.
  2. DELETE unlinks every task first, then removes the row.
  3. Missing tag: 404 `Tag not found` on both.
- **Data:** writes and deletes tag rows and link rows.
- **API and events:** `PATCH` and `DELETE /api/tasks-tags/[id]`. No events.
- **UI:** tag pages.
- **Repo placement:** `apps/web/src/server/handlers/tasks-tags/[id]/route.ts`; `updateTaskTag`, `deleteTaskTag` in `packages/db`.
- **Dependencies:** TSS-109.
- **Acceptance:**
  - [ ] Deleting a tag leaves every task intact.
- **Test plan:** handler tests for the rename clash and the unlink.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-111 Listing and creating simple counters

- **Parent / sub-features:** TSS (S3-19 / S3-91 counters).
- **What it does:** `GET /api/tasks-counters` lists active counters; `POST` creates one.
- **Rules and edge cases:**
  1. `all=1` includes archived counters; the default hides them.
  2. Create takes `{ label, color? }`: label trimmed, 1 to 200 chars ("A counter needs a label" on empty); color up to 40 chars, nullable.
  3. Answers 201 with the row.
- **Data:** reads and writes counter rows.
- **API and events:** `GET` and `POST /api/tasks-counters?all=`. No events.
- **UI:** the counters surface (S3-91).
- **Repo placement:** `apps/web/src/server/handlers/tasks-counters/route.ts`; `listCounters`, `createCounterRow` in `packages/db`.
- **Dependencies:** TSS-112, TSS-113.
- **Acceptance:**
  - [ ] An archived counter appears only with `all=1`.
- **Test plan:** handler test for the archive flag.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** labels pass through unchanged, Arabic included.

### TSS-112 One counter: read with logs, patch, delete

- **Parent / sub-features:** TSS. Sibling TSS-111.
- **What it does:** `GET /api/tasks-counters/[id]` returns the counter plus its daily log; `PATCH` edits `{ label?, color?, archived? }`; `DELETE` removes it.
- **Rules and edge cases:**
  1. The GET finds the counter in the full list (archived included), so an archived counter is still readable directly; missing id: 404 `Counter not found`.
  2. `from` and `to` bound the log window as calendar days (`YYYY-MM-DD`); omitted means unbounded.
  3. S3-90's streak math reads the per-day counts from this response.
  4. DELETE cascades the daily log and answers `{ deleted: true }`.
- **Data:** reads, writes and deletes counter rows and logs.
- **API and events:** `GET`, `PATCH`, `DELETE /api/tasks-counters/[id]?from=&to=`. No events.
- **UI:** the counters surface.
- **Repo placement:** `apps/web/src/server/handlers/tasks-counters/[id]/route.ts`; `listCounterLogs`, `updateCounterRow`, `deleteCounterRow` in `packages/db`.
- **Dependencies:** TSS-113 (the log writer).
- **Acceptance:**
  - [ ] Deleting a counter removes its logs too.
- **Test plan:** handler tests for the window params and the cascade.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### TSS-113 Tapping a counter

- **Parent / sub-features:** TSS. Sibling TSS-112.
- **What it does:** `POST /api/tasks-counters/[id]/increment` adds to the counter's count for a day.
- **Rules and edge cases:**
  1. The body is `{ day?, by? }`: `day` a calendar day defaulting to TODAY IN UTC (`new Date().toISOString().slice(0, 10)`, not the user's local day; flagged), `by` an integer 1 to 1000 defaulting to 1.
  2. The write upserts the (counter, day) row ADDING `by`: repeated taps accumulate rather than overwrite.
  3. The response is the updated log row.
- **Data:** writes counter logs.
- **API and events:** `POST /api/tasks-counters/[id]/increment`. No events.
- **UI:** counter tap buttons.
- **Repo placement:** `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts`; `incrementCounter` in `packages/db`.
- **Dependencies:** TSS-112.
- **Acceptance:**
  - [ ] Three taps of 1 and one tap of 3 give a day count of 6.
- **Test plan:** handler test for accumulation and the `by` cap.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the UTC default day is flagged.
- **Arabic and RTL:** no direction-specific behavior.
