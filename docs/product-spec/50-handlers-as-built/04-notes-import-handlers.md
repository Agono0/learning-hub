# 50.4 Notes import handlers (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from the five handlers under `apps/web/src/server/handlers/notes/import/` (`route.ts`, `[id]/route.ts`, `[id]/confirm/route.ts`, `[id]/rollback/route.ts`, `mappings/route.ts`, plus `base64.ts`), the repo `packages/db/src/repos/notes-import.ts` and `planRepeatImport` in `packages/core/src/import/identity.ts`. The target import product is described in `15-plans-admin-export/06-import-and-migration.md` and the `IPT` rules the source comments cite; these entries state what the routes do today. Nothing here was run; every rule was read in code. The web test `apps/web/tests/notes-transfer-api.test.ts` was read for coverage only.

### IMJ-101 Dry run: one POST parses everything and writes no note

- **Parent / sub-features:** IMJ (notes import jobs). Children: IMJ-102..105.
- **What it does:** `POST /api/notes/import` takes the learner's files as base64 bytes, parses all of them, and stores a job that holds the report and the parsed pages. No note is created. The response is what the import wizard shows before the learner confirms.
- **Rules and edge cases:**
  1. `source` is required and is one of `markdown`, `obsidian`, `csv` or `archive`. Anything else fails validation with 400. `markdown` and `obsidian` run the same planner and differ only in the stored source name, which later keys repeat-import matching (IMJ-104).
  2. The body may be up to 32 MiB (`MAX_IMPORT_BODY_BYTES`); a larger body returns 413 before it is parsed. Inside it, each file is limited to 24,000,000 base64 characters, a Markdown import to 5000 files, a file path to 1024 characters, and a CSV mapping to 500 columns.
  3. A Markdown import needs at least one file, else 400 "a Markdown import needs at least one file". CSV needs `csvBase64`, archive needs `archiveBase64`, else 400. Fields for the other sources are ignored without a warning.
  4. Bytes are decoded with `atob`. Text that is not valid base64 returns 400 naming the file ("file \"x.md\" is not valid base64"), the CSV or the archive. Invalid UTF-8 in a CSV returns 400 "the CSV file is ..." with the decoder's reason; the bytes are checked server side, not assumed.
  5. For CSV, a file with no header row returns 400. The column mapping is the one in the body, or is inferred from the header and the first 20 rows. A column mapped to `content` becomes the note body and is removed from the properties. The note key is built from the file name (default `csv`) and an `id` column when present, else the row number.
  6. For Markdown, undecodable files are skipped and reported as warnings with code `encoding`, so a folder with a few bad files still produces a job. For an archive, the notes come from the verified archive reader; a bad archive returns 400 with the reader's message and a `code` detail. An archive note's key is `archive:` plus its lowercased title.
  7. The job is stored with status `dry_run`, the fingerprint of the input, the file name, the report, the CSV mapping (null for other sources), the parsed notes as its payload, and the counts. Every POST creates a new job: posting the same folder twice makes two jobs with the same fingerprint, and nothing is merged or reused.
  8. The response is `{ ok: true, job: { id, source, status, fingerprint, fileName, createdAt, counts }, report }`. The payload is not returned.
- **Data:** table `import_jobs` (source, status, fingerprint, file name, report JSON, mapping JSON, payload JSON, counts JSON, requested-by `local`, timestamps).
- **API and events:** `POST /api/notes/import`. No events.
- **UI:** no screen in `apps/web/app` or `apps/web/src` calls these routes; `rg "api/notes/import" apps` finds only the route files and re-exports. The wizard the comments describe is not wired to them.
- **Repo placement:** handler `route.ts` lines 77 to 247; `createImportJob` in `packages/db/src/repos/notes-import.ts` lines 68 to 89; core importers under `packages/core/src/import`.
- **Dependencies:** IMJ-102; IMJ-103 (confirm); the export side `GET /api/notes/export` is a separate route.
- **Acceptance:**
  - [ ] A Markdown dry run leaves the `notes` table unchanged and returns a job id.
  - [ ] Invalid base64 in one file returns 400 and creates no job.
  - [ ] A folder with an undecodable file still returns a job and reports the file under `encoding`.
  - [ ] Two identical POSTs create two jobs.
- **Test plan:** `apps/web/tests/notes-transfer-api.test.ts` covers the Markdown dry run, the CSV dry run and missing bytes or non-UTF-8 CSV; add cases for 413, the file limit, the archive error code and the duplicate POST.
- **Sources:** the files above (read).
- **Baseline:** [x] works as described and is tested for the main paths; no caller exists in the app.
- **Arabic and RTL:** names, titles and CSV text are kept as decoded UTF-8; the route does no normalization of Arabic text, so keys differ for spelling variants.

### IMJ-102 Reading jobs and saving mappings

- **Parent / sub-features:** IMJ. Parent IMJ-101.
- **What it does:** Two reads let a wizard re-open past work: a job list and a single job with its report. A third route stores named CSV mappings. Nothing in these routes applies a saved mapping to an import.
- **Rules and edge cases:**
  1. `GET /api/notes/import` returns the 20 newest jobs, newest id first, each with `id`, `source`, `status`, `fileName`, `counts`, `createdAt`, `completedAt` and `rolledBackAt`. There is no paging, filter or status argument, so job 21 and older cannot be listed.
  2. `GET /api/notes/import/:id` needs a positive integer id, else 400 `{ error: 'invalid import job id' }`; an unknown id returns 404 `{ error: 'not found' }`. The answer is the job fields (including `confirmedAt`, `failedReason` and the stored `mapping`) and the whole `report`. The parsed payload is left out on purpose because it can be megabytes.
  3. `failImportJob` exists in the repo and would set status `failed` with a reason, but no route or other caller invokes it. The status `failed` and the `failedReason` field are therefore never set by the app today.
  4. `POST /api/notes/import/mappings` takes `name` (trimmed, 1 to 80 characters), `sourceKind`, `sourceShape` (1 to 4000 characters) and a `mapping` object with any keys. Nothing inside the mapping is checked, so a mapping that the dry run would reject is still saved.
  5. Saving is an upsert by exact name. A second save with the same name replaces the kind, shape and mapping and moves `updatedAt`; names differing in case are separate rows.
  6. `GET /api/notes/import/mappings` returns every saved mapping, most recently updated first, with no limit.
  7. The source comment says a saved mapping is compared by shape before reuse so it is never applied to the wrong file. No route compares shapes: the handler stores and lists them, and the dry run takes its mapping from the request body only.
  8. The mappings `GET` and the jobs `GET` are plain exported functions, not wrapped by `withRoute`.
- **Data:** tables `import_jobs` and `import_mappings` (name, source kind, source shape, mapping JSON, created and updated time).
- **API and events:** `GET /api/notes/import`, `GET /api/notes/import/:id`, `GET` and `POST /api/notes/import/mappings`. No events.
- **UI:** none found.
- **Repo placement:** `listImportJobs`, `getImportJob`, `saveImportMapping`, `listImportMappings` in `packages/db/src/repos/notes-import.ts`; handlers `route.ts` lines 247 to 261, `[id]/route.ts`, `mappings/route.ts`.
- **Dependencies:** IMJ-101; the CSV mapping type in `packages/core/src/import`.
- **Acceptance:**
  - [ ] With 25 jobs the list returns the newest 20.
  - [ ] `/api/notes/import/abc` and `/0` return 400 and `/9999` returns 404.
  - [ ] Saving the same name twice leaves one row.
  - [ ] The single-job read never contains the payload.
- **Test plan:** the existing test reads a job back by list and id; add the 21-job case, the two invalid ids, and the mapping upsert. The mappings route has no test of its own in `apps/web/tests/notes-transfer-api.test.ts`.
- **Sources:** the files above (read); `apps/web/tests/notes-transfer-api.test.ts` lines 244 to 258 (read).
- **Baseline:** [~] reads work; mappings are storage only and `failed` is unreachable.
- **Arabic and RTL:** mapping names are stored as typed; no direction-specific behavior.

### IMJ-103 Confirm: the gates and the write

- **Parent / sub-features:** IMJ. Parent IMJ-101.
- **What it does:** `POST /api/notes/import/:id/confirm` writes the notes a dry run described. It runs the whole write in one transaction and answers with counts.
- **Rules and edge cases:**
  1. The id must be a positive integer, else 400. The body needs a non-empty `fingerprint` and may carry `choice` (`skip`, `update`, `copy`; default `skip`); a missing or empty fingerprint returns 400 "fingerprint required".
  2. An unknown job returns 404 "import job not found". A job whose stored payload has no notes returns 400 "this job has nothing to import; run the dry run again".
  3. A job whose status is not `dry_run` is refused with 400 "import job N is completed, not a dry run" (or `rolled_back`, `failed`). So a second confirm of the same job fails and cannot double-write.
  4. A fingerprint that differs from the job's returns 400 "the input changed since the dry run; run the dry run again before confirming". The check is on the fingerprint string only; the route does not re-read any file.
  5. Inside the transaction, new notes are inserted with status `inbox`, the dry-run content, and the job's properties plus reserved fields `source_path`, `source_folder` (when set), `source_kind` and `import_job_id`. A reserved field overwrites an imported property with the same name.
  6. Bullets are parsed from each note's content and inserted per note; the response `bullets` counts them.
  7. Links are added last so a page can link forward to a page created later in the same import. Titles resolve first-writer-wins across all existing notes and the new ones, links are of type `related`, a note never links to itself, and a link that already exists is not added twice. Only notes touched by this confirm get links; the response `links` counts new rows.
  8. Two notes in one import with the same title are both inserted with that title. Link resolution then maps the title to the first, so a link written in the second one is recorded from the first note's id. This was read in `confirmImportJob` lines 305 to 330 and not run.
  9. On success the job becomes `completed` with `confirmedAt` and `completedAt` set to the same instant, and its counts gain `created`, `copied`, `updated`, `skipped`, `links` and `bullets`. If anything throws inside the transaction nothing is written and the job stays `dry_run`.
- **Data:** inserts into `notes`, `note_bullets`, `note_links`, `imported_objects` (provenance); updates `import_jobs`.
- **API and events:** `POST /api/notes/import/:id/confirm` returns `{ ok, jobId, status, created, copied, updated, skipped, links, bullets }`. No events.
- **UI:** none found.
- **Repo placement:** handler `[id]/confirm/route.ts`; `confirmImportJob` in `packages/db/src/repos/notes-import.ts` lines 144 to 366.
- **Dependencies:** IMJ-101; IMJ-104 for the choice.
- **Acceptance:**
  - [ ] A wrong fingerprint returns 400 and writes nothing.
  - [ ] A second confirm of a completed job returns 400.
  - [ ] Imported notes arrive with status `inbox` and the four reserved fields.
  - [ ] A forward link inside the import is created.
- **Test plan:** `apps/web/tests/notes-transfer-api.test.ts` covers the wrong fingerprint and a confirm followed by a repeat import; add the double confirm, the empty payload, and the duplicate-title link case.
- **Sources:** the files above (read); the test file named above (read).
- **Baseline:** [x] works for the tested paths; duplicate titles inside one import are an open question.
- **Arabic and RTL:** titles resolve by exact string, so two spellings of one Arabic title do not link.

### IMJ-104 Repeat imports: matching, the three choices and what provenance records

- **Parent / sub-features:** IMJ. Parent IMJ-103.
- **What it does:** The same source imported again is matched to what an earlier import created, and `choice` decides whether to skip, update or copy. Matching uses a stored provenance row per created note.
- **Rules and edge cases:**
  1. A match is exact on source kind and source key. The key is lowercased: a Markdown page's key is its path, a CSV row's key is `file#id` or `file#row-N`, an archive note's key is `archive:title`. `markdown` and `obsidian` are different kinds, so the same folder imported once as each does not match.
  2. Two incoming notes with the same key are not both planned: the later one is dropped from the plan without being reported in the response. It does not count as skipped.
  3. With `skip` (default) a match is counted in `skipped` and nothing is written. With `copy` the note is inserted again with a unique title (`Title (2)` up to 99, then a timestamp suffix) and the field `import_copy` set to `true`. With `update` the matched note keeps its row and id and receives the new title and content.
  4. An update merges properties: imported keys overwrite, other keys on the note survive, and the reserved fields are rewritten including `import_job_id`. Bullets of the note are deleted and rebuilt from the new content.
  5. When provenance points to a note that no longer exists, an update creates the note again and counts it as `created`.
  6. Provenance rows are written only for notes inserted by this job (new and copied). An updated note gets no row for the updating job. Its older row keeps the older job id, so IMJ-105 cannot revert an update.
  7. If several provenance rows share a kind and key (a copy was made), the map used for matching keeps the last row read; the read has no ordering clause. Which row wins is therefore not defined by the code.
  8. After a rollback the job's provenance rows are deleted, so the same source imports as new again.
- **Data:** table `imported_objects` (job id, object type, object id, source kind, source key lowercased, imported time).
- **API and events:** the `choice` field of the confirm body (IMJ-103).
- **UI:** none found.
- **Repo placement:** `planRepeatImport` in `packages/core/src/import/identity.ts` lines 65 to 94; the update and copy loops in `packages/db/src/repos/notes-import.ts` lines 262 to 296; `uniqueTitle` lines 368 to 375.
- **Dependencies:** IMJ-103; IMJ-105.
- **Acceptance:**
  - [ ] `skip` on a second import writes no note and reports the count in `skipped`.
  - [ ] `copy` creates `Title (2)` with `import_copy` true.
  - [ ] `update` keeps the note id and drops no user-added property.
  - [ ] Importing one folder as `markdown` and again as `obsidian` creates both sets.
- **Test plan:** the existing test confirms and then skips a repeat; add `update`, `copy`, the duplicate key within one import, and the deleted-note update case at repo level.
- **Sources:** the files above (read).
- **Baseline:** [~] skip is tested; update, copy and the duplicate key behavior are not.
- **Arabic and RTL:** keys are lowercased with the default locale rules, which leave Arabic letters unchanged.

### IMJ-105 Rollback: what it removes, what it keeps and what it cannot undo

- **Parent / sub-features:** IMJ. Parent IMJ-103.
- **What it does:** `POST /api/notes/import/:id/rollback` removes the notes a completed job created, keeps any the learner changed since, and says which it kept.
- **Rules and edge cases:**
  1. The id must be a positive integer, else 400. A job that does not exist returns 400 "import job N not found", not 404, because the repo throws a validation error that the route maps to 400. This differs from the single-job read (IMJ-102), which returns 404.
  2. Only a job with status `completed` can be rolled back; any other status returns 400 "import job N is ..., only a completed import can be rolled back". A second rollback of the same job therefore fails.
  3. The candidates are the notes recorded in provenance for this job. A note whose `updatedAt` is later than the recorded import time is kept and listed with its id, title and the reason "edited after the import; kept to avoid losing your changes". A note equal to the import time (nothing touched it) is removed.
  4. A removed note takes its bullets and its links (both directions) with it. A candidate that is already gone is skipped quietly and not counted as removed.
  5. Updated notes (IMJ-104 rule 6) and notes of other jobs are not in this job's provenance, so a rollback never reverts an `update` and never touches them.
  6. Attachments are never removed; the repo states the media store does not exist yet.
  7. The provenance rows of the job are deleted whether or not every note was removed, and the job becomes `rolled_back` with `rolledBackAt` set. A kept note therefore loses its provenance row and matches no later repeat import.
  8. The response is `{ ok, jobId, status, removed, kept }`; `kept` is an array, so the UI can say what stayed.
  9. The whole rollback is one transaction.
- **Data:** deletes from `note_bullets`, `note_links`, `notes` and `imported_objects`; updates `import_jobs`.
- **API and events:** `POST /api/notes/import/:id/rollback`. No events.
- **UI:** none found.
- **Repo placement:** handler `[id]/rollback/route.ts`; `rollbackImportJob` in `packages/db/src/repos/notes-import.ts` lines 392 to 455; `isRollbackSafe` in `packages/core/src/import/identity.ts` lines 92 to 100 (defined there, with the same rule; the repo compares directly).
- **Dependencies:** IMJ-103; IMJ-104.
- **Acceptance:**
  - [ ] An untouched import is fully removed and `kept` is empty.
  - [ ] A note edited after the import is kept and listed with the reason.
  - [ ] A second rollback and a rollback of a dry run both return 400.
  - [ ] An unknown job id returns the same status as the other refusals (400, as built).
- **Test plan:** `apps/web/tests/notes-transfer-api.test.ts` already rolls back and checks it removes only what it created; add the edited-note case, the status refusals and the update-then-rollback case.
- **Sources:** the files above (read); the test file above (read).
- **Baseline:** [x] works; the missing-job status and the update gap are as built.
- **Arabic and RTL:** no direction-specific behavior.
