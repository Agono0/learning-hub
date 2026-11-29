# 17.66 Capture import and merge

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover importing a backup into the device with the existing merge, grounded in `packages/db/src/sync.ts` (read). Export is 17.47.

### IMQ-001 Importing a capture backup with merge
- **Parent / sub-features:** IMQ-000 capture import. Children IMQ-002, IMQ-003.
- **What it does:** Importing a backup of captures uses the existing non destructive merge, so nothing local is lost and nothing is imported twice.
- **Rules and edge cases:**
  1. Verified in `packages/db/src/sync.ts`: `mergeBackup(data, database)` validates the envelope with `backupFileSchema`; a bad file throws a `ValidationError` naming the first bad path (for example 'invalid backup file at "tables.x"').
  2. Verified: unknown table names in the file throw `backup contains unknown table(s): <names>` before any write.
  3. Verified: the merge runs in one transaction with `defer_foreign_keys = ON`, so a failure rolls back every table.
  4. Verified: tombstones are merged first by taking the later `deleted_at`; rows with a later tombstone are pruned locally and counted in `tombstoned`.
  5. Verified: append only tables (revlog, xp_events and others in `APPEND_ONLY_TABLES`) are union merged; mutable rows resolve by later `updated_at`.
  6. Verified result: `MergeResult {tablesProcessed, inserted, updated, tombstoned, rescheduledCards}`; the import screen shows these numbers in words.
  7. Rule: the screen says 'Nothing was removed from this device' only when `tombstoned` is 0; otherwise it states the count of removed items.
- **Data:** Reads `BackupFile` envelope; writes through `mergeBackup`; result `MergeResult` (verified).
- **API and events:** Function `mergeBackup`; events `import.started`, `import.finished {inserted, updated, tombstoned}`.
- **UI:** File chooser, a confirm step showing the file name and size, a progress state and a result summary with the five counts.
- **Repo placement:** `packages/core/src/packages/db/src/sync.ts (exists), capture import screen (new).ts` (new), tests `packages/core/tests/sync.ts (exists), capture import screen (new).test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] A file with an unknown table is refused before any write with the table named.
  - [ ] A file importing twice gives `inserted` 0 on the second run.
  - [ ] A failure midway leaves the database unchanged.
  - [ ] The result screen shows all five counts.
- **Test plan:** Existing: `packages/db/tests/sync.test.ts` and `packages/db/tests/sync-delete-tombstones.test.ts` (names read). New: `import_unknown_table_refused`, `import_twice_inserted_zero`, `import_failure_rolls_back_all`, `result_screen_lists_five_counts`.
- **Sources:** `packages/db/src/sync.ts` lines 36 to 60 and 470 to 560 (read).
- **Baseline:** `[x]` merge logic exists (`packages/db/src/sync.ts`, verified). The capture import screen and result wording are `[ ]`.
- **Arabic and RTL:** Result wording exists in Arabic; counts use the same digits as the rest of the UI.

### IMQ-002 Import preview before writing
- **Parent / sub-features:** IMQ-001.
- **What it does:** Before merging, the user sees what the file contains and what it will touch, without any write.
- **Rules and edge cases:**
  1. Rule: the preview reads the file and validates it against `backupFileSchema` only; it writes nothing.
  2. Rule: the preview shows the number of rows per known table for the capture related tables and the file date.
  3. Rule: if the file is larger than 50 MB the preview warns that import may take a while (proposal limit); it never blocks.
  4. Rule: the Import button is disabled until the preview has finished validating.
  5. Rule: a failed validation shows the plain message from the `ValidationError` and a Choose another file action.
  6. Rule: nothing from the file is displayed as HTML; titles are shown as text.
- **Data:** No table. In memory preview `{tables: {name, rowCount}[], fileDate}`.
- **API and events:** Function `previewBackup(file)` (new) using the same schema.
- **UI:** A summary list, a warning line, Import and Cancel buttons.
- **Repo placement:** `packages/core/src/packages/db/src/backup.ts (exists), capture import screen (new).ts` (new), tests `packages/core/tests/backup.ts (exists), capture import screen (new).test.ts` (new)
- **Dependencies:** IMQ-001
- **Acceptance:**
  - [ ] The preview of a valid file lists row counts and writes nothing (row counts in the database unchanged).
  - [ ] An invalid file shows the error and keeps Import disabled.
  - [ ] A 60 MB file shows the warning.
- **Test plan:** Vitest: `preview_valid_file_counts`, `preview_writes_nothing`, `preview_invalid_shows_error`, `large_file_warning_over_50mb`, `titles_rendered_as_text`.
- **Sources:** `packages/db/src/sync.ts` (`backupFileSchema` import, read).
- **Baseline:** `[ ]` preview is a design; the schema it uses exists (`packages/db/src/sync.ts`, verified).
- **Arabic and RTL:** Table names are shown with Arabic labels when the UI is Arabic.

### IMQ-003 Import conflicts shown in words
- **Parent / sub-features:** IMQ-001.
- **What it does:** When local and incoming copies of the same capture differ, the rule is stated plainly, and the user can see what was kept.
- **Rules and edge cases:**
  1. Verified rule: for mutable rows the copy with the later `updated_at` wins; singletons such as settings never overwrite local secrets with null (`packages/db/src/sync.ts`).
  2. Rule: the result screen explains in one sentence 'When both devices changed an item, the newer change was kept'.
  3. Rule: the screen offers a list of changed items limited to 50 rows with Show more, each row showing title, which copy won and its time.
  4. Rule: items deleted by a newer tombstone are listed separately with the date of deletion.
  5. Rule: no item is shown with a score, rank or comparison between devices.
  6. Rule: the list is exportable as a text file for the user's own record.
- **Data:** Reads `MergeResult` plus a per row log `{table, key, outcome: inserted|updated|kept_local|tombstoned, at}` (new, in memory).
- **API and events:** Event `import.conflicts_listed {count}`.
- **UI:** A summary sentence, a list with Show more, and a text export button.
- **Repo placement:** `packages/core/src/packages/db/src/sync.ts (exists), capture import screen (new).ts` (new), tests `packages/core/tests/sync.ts (exists), capture import screen (new).test.ts` (new)
- **Dependencies:** IMQ-001
- **Acceptance:**
  - [ ] With 3 changed items the list has 3 rows each with outcome and time.
  - [ ] With 120 changed items 50 show first and Show more shows the next 50.
  - [ ] Tombstoned items appear in their own section.
- **Test plan:** Vitest: `conflict_list_three_rows`, `conflict_list_paged_50`, `tombstoned_section_separate`, `newer_change_kept_sentence_present`.
- **Sources:** `packages/db/src/sync.ts` (LWW and tombstone behavior, read).
- **Baseline:** `[~]` the later wins and tombstone rules exist (`packages/db/src/sync.ts`, verified). The per row log and list are `[ ]`.
- **Arabic and RTL:** Outcome words exist in both languages.
