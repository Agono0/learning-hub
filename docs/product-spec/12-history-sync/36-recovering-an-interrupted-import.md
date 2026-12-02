# 12.36 Recovering an interrupted import

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `importJobs` (`packages/db/src/schema.ts:3055`, with `ImportJobStatus` at :3047: dry_run, completed, failed, rolled_back; counts, confirmedAt, completedAt, rolledBackAt and failedReason) and `importedObjects` (`:3110`: jobId, objectType, objectId, sourceKind, sourceKey, importedAt, with a non-unique index on sourceKind and sourceKey), the repo in `packages/db/src/repos/notes-import.ts` (`createImportJob` at :68, `getImportJob` at :91, `listImportJobs` at :98, `failImportJob` at :104, `confirmImportJob` at :144, `rollbackImportJob` at :392, `listImportedObjects` at :457, `saveImportMapping` at :479), `packages/db/src/migrations/runner.ts` (`runMigrations` at :119, one transaction per migration, `MigrationReport` at :52), HIS-180 (import history), HIS-181 (import error reporting), HIS-131 (a migration that fails), HIS-260 (conflict records), COL-050 (import from Notion). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An import runs for minutes and can be interrupted by a closed tab, a lost connection or a full disk. Nothing states whether the imported half is kept, whether a retry duplicates it, or how a member cleans up. These entries state the recovery path.

### HIS-420 An import is resumable

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-420.1 to HIS-420.3
- **What it does:** Records import progress per item, so an interrupted import resumes rather than starting over.
- **Rules and edge cases:**
  1. Progress is recorded per source item with a state: `pending`, `written`, `skipped`, `failed`.
  2. A resumed import processes only items not in `written` state.
  3. An item that was written before the interruption is not written again, because its source id is stored.
  4. A resumed import keeps the same import id, so the record reads as one import.
  5. A resume after 7 days starts a new import and states that the earlier one is closed (proposal).
  6. A test asserts no duplicate writes on resume and the same import id.
- **Data:** `import_items` (import_id, source_id, state, error_code); migration: `import_items` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/imports/:id/resume`; event `import.resumed`.
- **UI:** an import row showing progress as written of total.
- **Repo placement:** `packages/core/src/imports/resume.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** HIS-180, HIS-181, COL-050.
- **Acceptance:**
  - [ ] Progress is recorded per item.
  - [ ] A resume writes no duplicate.
  - [ ] The import id is unchanged.
  - [ ] A resume after 7 days starts a new import.
- **Test plan:** resume tests with a seeded partial import; a duplicate test; a window test.
- **Sources:** none external; the 7-day window is our proposal.
- **Baseline:** [~] Imports record a job row and no per-item progress: `importJobs` (`packages/db/src/schema.ts:3055`) holds the status, the counts and the timestamps, written by `createImportJob` (`packages/db/src/repos/notes-import.ts:68`), `confirmImportJob` (`:144`), `failImportJob` (`:104`) and `rollbackImportJob` (`:392`); nothing records progress item by item, and nothing resumes a job.
- **Arabic and RTL:** Counts use Western digits; imported page titles keep their own direction.

### HIS-421 What an interrupted import left in the workspace

- **Parent / sub-features:** parent HIS-420, children HIS-421.1 to HIS-421.2
- **What it does:** States that written items stay and how a member finds them as a group.
- **Rules and edge cases:**
  1. Items written before the interruption stay in the workspace and are not hidden.
  2. They carry the import id, so the workspace can list everything from one import.
  3. The import row links to that filtered list.
  4. A member can delete the whole set in one action, which moves the pages to trash (HIS-001).
  5. A partial import never marks the workspace as imported or complete.
  6. A test asserts the filtered list and the one-action delete.
- **Data:** import id on imported pages; no new table.
- **API and events:** `GET /api/imports/:id/pages`.
- **UI:** a link from the import row to the imported pages.
- **Repo placement:** `packages/core/src/imports/residue.ts` (new).
- **Dependencies:** HIS-420, HIS-001, HIS-180.
- **Acceptance:**
  - [ ] Written items stay and are listed.
  - [ ] The list is filterable by import id.
  - [ ] One action moves the set to trash.
  - [ ] A partial import is never marked complete.
- **Test plan:** unit tests over the list; a delete test; a state test.
- **Sources:** none external.
- **Baseline:** [~] Imported items do carry a group id, and nothing reads them as one: `imported_objects` (`packages/db/src/schema.ts:3110`) has `jobId`, `objectType`, `objectId`, `sourceKind` and `sourceKey`, and `listImportedObjects` (`packages/db/src/repos/notes-import.ts:457`) filters by `sourceKind` rather than by `jobId`, so a partial import can be found as a set by the column but no function does it.
- **Arabic and RTL:** Titles keep their own direction.

### HIS-422 A retry that would duplicate

- **Parent / sub-features:** parent HIS-420, children HIS-422.1 to HIS-422.2
- **What it does:** Detects a second import of the same source and offers to continue, replace or copy, instead of duplicating silently.
- **Rules and edge cases:**
  1. A new import whose source id matches an earlier one offers three choices: continue the earlier import, replace its content, or import as a copy.
  2. Continue resumes the earlier import (HIS-420).
  3. Replace moves the earlier content to trash and writes new pages, with the count stated.
  4. Import as a copy adds a suffix to titles and records a provenance link (COL-145).
  5. The choice is required; no default is applied.
  6. A test asserts the three choices and that no default runs.
- **Data:** source id on imports; no new table.
- **API and events:** `POST /api/imports` with a mode; event `import.mode_chosen`.
- **UI:** a choice screen with the three options and counts.
- **Repo placement:** `packages/core/src/imports/retry.ts` (new).
- **Dependencies:** HIS-420, HIS-422, COL-145, HIS-001.
- **Acceptance:**
  - [ ] Three choices are offered.
  - [ ] Replace states the count.
  - [ ] A copy adds a suffix and a provenance link.
  - [ ] No default is applied.
- **Test plan:** unit tests per mode; a count test; a suffix test.
- **Sources:** none external.
- **Baseline:** [ ] A repeated import duplicates content with no detection: the index on `imported_objects` (`packages/db/src/schema.ts:3126`) over sourceKind and sourceKey is not unique, and nothing reads `sourceKey` before inserting. `saveImportMapping` (`packages/db/src/repos/notes-import.ts:479`) stores a column mapping by name, not imported keys.
- **Arabic and RTL:** The choice labels are Arabic-ready; the suffix is appended without changing the title's direction.

### HIS-423 An import that failed on one item

- **Parent / sub-features:** parent HIS-420, children HIS-423.1 to HIS-423.2
- **What it does:** Keeps the failed items with their reasons and offers a retry per item or for the group.
- **Rules and edge cases:**
  1. A failed item records a reason from a closed list: unsupported type, too large, empty content, name conflict, permission.
  2. The import row states the failed count and links to the list.
  3. Retry applies to one item or to every failed item, never to written items.
  4. A retry that fails twice marks the item as needing a manual fix, with one sentence.
  5. A manual fix is a member creating the page and marking the item resolved, which is recorded.
  6. A test asserts the closed reason list and the two-retry limit.
- **Data:** `import_items.error_code`, `attempts`; no new table.
- **API and events:** `POST /api/imports/:id/items/:itemId/retry`.
- **UI:** a failed list with per-item retry and a group retry.
- **Repo placement:** `packages/core/src/imports/failures.ts` (new).
- **Dependencies:** HIS-420, HIS-181, HIS-421.
- **Acceptance:**
  - [ ] Reasons come from the closed list.
  - [ ] Written items are never retried.
  - [ ] Two failures mark the item for a manual fix.
  - [ ] A manual fix is recorded.
- **Test plan:** unit tests per reason; a retry-limit test; a manual-fix test.
- **Sources:** none external.
- **Baseline:** [~] Import errors are reported and nothing retries an item: `failImportJob` (`packages/db/src/repos/notes-import.ts:104`) writes `failedReason` on the job, and `importJobs` (`packages/db/src/schema.ts:3055`) has no attempt column, so there is no per-item retry and no count of tries.
- **Arabic and RTL:** Reason sentences are Arabic-ready.

### HIS-424 Import history and its record

- **Parent / sub-features:** parent HIS-420, children HIS-424.1 to HIS-424.2
- **What it does:** States what the import record holds after it closes, and how long it is kept.
- **Rules and edge cases:**
  1. A closed import record holds the source, the counts per state, the start and end time and the mode chosen.
  2. It holds no source content and no file names from the source.
  3. It is kept for 180 days and then reduced to a single line with counts (proposal).
  4. A member can delete the record before then, which does not touch the imported pages.
  5. The record appears in the member's export (HIS-203).
  6. A test asserts no source content is stored and that deleting the record keeps the pages.
- **Data:** retention key `imports`.
- **API and events:** `DELETE /api/imports/:id`.
- **UI:** an import history list with a delete action per row.
- **Repo placement:** `packages/core/src/imports/history.ts` (new).
- **Dependencies:** HIS-420, HIS-180, HIS-203.
- **Acceptance:**
  - [ ] The record holds counts, not content.
  - [ ] It is reduced after 180 days.
  - [ ] Deleting it keeps the pages.
  - [ ] It appears in the member's export.
- **Test plan:** unit tests over the record; a delete test; an export test.
- **Sources:** none external; the 180-day window is our proposal.
- **Baseline:** [~] An import row exists with headline counts and timestamps, and no per-state counts or retention rule: `importJobs` (`packages/db/src/schema.ts:3055`) stores `counts` as a single map plus `confirmedAt`, `completedAt` and `rolledBackAt`, and no function in `packages/db/src/repos/notes-import.ts` prunes or ages a job row.
- **Arabic and RTL:** Counts use Western digits.

### HIS-425 An import that never finishes

- **Parent / sub-features:** parent HIS-420, children HIS-425.1 to HIS-425.2
- **What it does:** Closes an abandoned import after 7 days and states what the member sees then.
- **Rules and edge cases:**
  1. An import with no progress for 7 days is marked abandoned, not failed.
  2. The member is told once, with the counts and the two actions: resume or delete the record.
  3. Written items stay and are still listed by import id.
  4. An abandoned import cannot be resumed after 30 days; a new import is the path then.
  5. The abandoned state appears in the import history list.
  6. A test asserts the 7-day mark and the 30-day resume cutoff.
- **Data:** `state` on the import row.
- **API and events:** abandonment job in `apps/worker/src/import-abandon.ts` (new).
- **UI:** an abandoned label with the two actions.
- **Repo placement:** `apps/worker/src/import-abandon.ts` (new); `packages/core/src/imports/resume.ts`.
- **Dependencies:** HIS-420, HIS-421, HIS-205.
- **Acceptance:**
  - [ ] Seven days without progress marks it abandoned.
  - [ ] The member is told once with counts.
  - [ ] Written items stay.
  - [ ] Resume is refused after 30 days.
- **Test plan:** unit tests with fixed clocks; a notice test; a resume-refusal test.
- **Sources:** none external; the 7 and 30 day windows are our proposals.
- **Baseline:** [ ] An interrupted import has no state beyond its error report: `ImportJobStatus` (`packages/db/src/schema.ts:3047`) is dry_run, completed, failed or rolled_back, so a job interrupted mid-confirm is still `dry_run` and nothing distinguishes it from one never confirmed.
- **Arabic and RTL:** Counts use Western digits; labels are Arabic-ready.
