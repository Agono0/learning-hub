# 12.12 History of imports and exports

**Status:** reachable - `apps/web/src/server/handlers/export/route.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 2a364163 against `packages/db/src/schema.ts` (`import_jobs` :3052, `import_mappings` :3084, `imported_objects` :3108, `database_import_runs` :4354, `database_export_audit` :4385, `export_bundles` :5146, `export_schedules` :5166, `export_schedule_runs` :5184), `packages/core/src/import/`, `apps/web/src/server/handlers/import/` and `apps/web/src/server/handlers/export/`. The earlier pass at 37105ab recorded no import or export tables; that is corrected below. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An import is the largest write a learner ever makes by accident, and an export is the one they cannot check afterwards. These entries state what is recorded about both, so a wrong import can be found and undone.

### HIS-180 An import leaves a receipt

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-180.1 to HIS-180.3
- **What it does:** Makes every import produce one record that names what came in, from where, and how to undo it, so a bad import is a known quantity rather than a mystery.
- **Rules and edge cases:**
  1. An import writes one `import_runs` row with source kind, file name, byte size, started and finished times, counts per object kind, and the outcome.
  2. The receipt stores the ids created by the import, in batches, so an undo can target exactly those rows.
  3. A receipt for more than 10 000 created objects stores a run id on each created row instead of listing ids, which keeps the receipt small (proposal).
  4. The receipt states skipped items with reasons: duplicate, unsupported type, too large, parse error.
  5. A receipt is written even when the import failed, with the partial counts and the failure reason, because a failed import may still have created rows before the rollback point.
  6. The receipt is shown to the learner once on completion with the counts and one action: undo this import.
  7. Undo of an import is one action that removes exactly the rows the receipt names, within the trash retention window, and is itself recorded.
  8. A receipt older than the retention window keeps its counts and loses its id list, so the history is answerable but the undo is gone, and the UI says which state it is in.
  9. Receipts are local and never synced, because they describe this device's file.
  10. A receipt never contains the file's content, only names and counts.
- **Data:** `import_runs` (id, source_kind, file_name, byte_size, started_at, finished_at, outcome, counts json, ids_ref, failure_reason).
- **API and events:** import path in `packages/core/src/` (new), route in `apps/web/src/server/handlers/`, event `import.finished`.
- **UI:** completion summary with counts and the undo action; a receipt list in settings.
- **Repo placement:** import module in `packages/core/src/` marked `new`, `packages/db/src/schema.ts`.
- **Dependencies:** COL-050, COL-071, HIS-001, HIS-005.
- **Acceptance:**
  - [ ] A successful import writes one receipt with counts per kind.
  - [ ] Undo removes exactly the created rows and nothing else.
  - [ ] A failed import writes a receipt with partial counts.
  - [ ] A receipt past the window keeps counts and loses ids.
- **Test plan:** import tests with fixture files; an undo test asserting row counts before and after; a failure test.
- **Sources:** none external. The 10 000 object threshold is a proposal.
- **Baseline:** [~] The receipt exists. `import_jobs` holds source, status (defaulting to `dry_run`), a fingerprint of the exact input, file name, the report and counts as json, the parsed payload so the confirm step never re-uploads, `requestedBy` (default `local`), and `createdAt`, `confirmedAt`, `completedAt`, `rolledBackAt` and `failedReason`; the write path is `apps/web/src/server/handlers/import/route.ts`. The id list rule 2 wants is `imported_objects`: one row per created object with `jobId`, `objectType`, `objectId`, `sourceKind`, `sourceKey` and `importedAt`. [ ] Missing: a byte size, the 10 000-object threshold, a receipt list in settings, the retention rule, and an undo driven by the receipt (HIS-183). Whether the skipped-with-reasons list is carried inside the stored report cannot be read from the schema, so this entry does not claim it either way.
- **Arabic and RTL:** Counts use locale digits; the file name follows `dir="auto"` and the receipt rows are plain label and value pairs.

### HIS-181 Duplicate detection on import

- **Parent / sub-features:** parent HIS-180, children HIS-181.1 to HIS-181.3
- **What it does:** States how an import decides that something is already there, so re-importing the same file does not double a learner's library.
- **Rules and edge cases:**
  1. A page is treated as a duplicate when its normalized title and its content hash both match an existing page, and the import then skips it with reason `duplicate`.
  2. Normalization for the title comparison trims whitespace, folds case and folds Arabic alef and yeh variants, so an imported Arabic title is not treated as new because of a diacritic.
  3. A deck is a duplicate when its name matches after the same normalization; cards inside it are matched by front text within that deck.
  4. A note with the same title but different content is not a duplicate; it is imported with a numeric suffix and a `near-duplicate` note in the receipt.
  5. The learner can choose "import anyway" for a run, which imports duplicates with new ids and records that choice on the receipt.
  6. Content hash covers the block structure and text, not the timestamps, so a re-export of the same page matches.
  7. Attachments are deduplicated by `contentHash` (COL-110), so a re-import shares bytes and creates no second object.
  8. Duplicate detection runs before the write, in one pass over the file's items, so the counts in the receipt are known before anything is created.
  9. A file with 30 percent or more duplicates shows that figure before the learner confirms, so they can cancel.
  10. Detection never merges two existing pages; it only decides skip or import.
- **Data:** no new table. Duplicate checks read existing rows plus the file's items.
- **API and events:** preflight pass in the import module; event `import.preflight`.
- **UI:** preflight summary with counts of new and duplicate items and the import-anyway option.
- **Repo placement:** import module in `packages/core/src/`.
- **Dependencies:** HIS-180, COL-110, COL-050.
- **Acceptance:**
  - [ ] Re-importing the same file creates nothing and reports duplicates.
  - [ ] An Arabic title differing only in alef form is detected as a duplicate.
  - [ ] Import anyway creates new ids and is recorded on the receipt.
  - [ ] Attachments are shared, not duplicated, proven by an object count.
- **Test plan:** unit tests for normalization with Arabic fixtures; a re-import test; an object count test.
- **Sources:** none external.
- **Baseline:** [~] Duplicate detection exists, keyed on source identity rather than on title and content. `imported_objects` is matched on (`source_kind`, `source_key`), where the key is the lower-cased path inside the imported folder (`packages/core/src/import/identity.ts:43`), and `identity.ts` classifies each incoming item as update, copy or skip against an existing match. `import_mappings.sourceShape` remembers a source's column shape so a changed header is detected. [ ] Missing: title normalization with Arabic alef and yeh folding (normalization here is ASCII path lower-casing), the content hash, the near-duplicate suffix, import-anyway recorded on the receipt, and the 30 percent preflight figure.
- **Arabic and RTL:** Normalization is applied to the stored string without stripping bidi controls; the preflight counts use locale digits and the summary is a plain list.

### HIS-182 Export receipts and what they prove

- **Parent / sub-features:** parent HIS-180, children HIS-182.1 to HIS-182.3
- **What it does:** States what the app records about an export, because an export the learner cannot verify is an export they cannot rely on.
- **Rules and edge cases:**
  1. An export writes a receipt with format, object counts, byte size, a content hash of the produced file and the time.
  2. The receipt states what was left out: derived tables, cache, attachment bytes when links-only was chosen, and the personal activity list.
  3. A learner can verify an export later by comparing the stored hash with a hash of the file, and the settings screen offers that check for a file they select.
  4. A verification that fails says which of the two it is: the file changed since export, or the receipt is for a different file.
  5. A scheduled export (COL-072) writes one receipt per run and keeps the last 10 (proposal).
  6. Receipts never contain content, only counts and the hash.
  7. A receipt for a failed export states the failure and the counts reached before it.
  8. Export receipts are local and are not included in any export, to avoid a receipt chain growing without bound.
  9. A receipt is deleted when the learner deletes the export file from the app's own storage, if the app stored it.
  10. A receipt does not prove the file was delivered anywhere; it proves what the app produced.
- **Data:** `export_runs` (id, format, counts json, byte_size, content_hash, created_at, outcome, omitted json).
- **API and events:** export path; event `export.finished`.
- **UI:** receipt list with a verify action; a per-receipt omitted list.
- **Repo placement:** export module in `packages/core/src/`, `packages/db/src/schema.ts`, settings UI.
- **Dependencies:** COL-051, COL-072, HIS-136.
- **Acceptance:**
  - [ ] An export writes a receipt with a hash that matches the file.
  - [ ] Verification of a modified file reports a mismatch and names the reason.
  - [ ] The omitted list names each excluded category.
  - [ ] Receipts are excluded from exports, asserted on payload content.
- **Test plan:** export and verify tests with a fixture file; a tamper test.
- **Sources:** none external. The 10 receipt retention is a proposal.
- **Baseline:** [~] Receipts exist for bundles and schedules, not for the plain export route. `export_bundles` records `createdBy`, kind (manual or scheduled), `createdAt`, `expiresAt`/`expiredAt`, `pinned`, `sizeBytes` and a manifest json; `export_schedule_runs` records one row per handled slot with `slotAt`, `ranAt`, status, `attempts`, `bundleId` and `reasonClass`, which is rule 5's per-run receipt; `database_export_audit` records format and `rowCount` for database exports. The export route (`apps/web/src/server/handlers/export/route.ts`) writes no receipt of its own. [ ] Missing: a content hash column, the omitted list, the verify action, and a receipt for a plain export.
- **Arabic and RTL:** Hashes and sizes stay Latin and Western digits; labels are localized and the verify action sits at the inline-end.

### HIS-183 Undoing an import after a week

- **Parent / sub-features:** parent HIS-180, children HIS-183.1 to HIS-183.3
- **What it does:** States what undo can still do once the learner has worked on imported content, since a late undo must not delete work they did afterwards.
- **Rules and edge cases:**
  1. An import can be undone while its receipt holds ids and the retention window is open.
  2. Undo removes created rows only if they have not been edited since the import, judged by comparing the row's updated time with the import finish time.
  3. A row edited since the import is kept, and the receipt reports how many were kept for that reason.
  4. A row that has gained comments or review history is kept even if its text is unchanged, because deleting it would delete someone's comments.
  5. Undo of an import that included attachments removes attachment rows but leaves the stored objects to the reference-count sweep (COL-115).
  6. Undo is refused entirely when more than half the imported rows have been edited (proposal), and the message says to delete the pages individually instead.
  7. Undo is one action with one confirmation naming the counts that will be removed and the counts that will be kept.
  8. Undo is recorded as an activity entry and as a receipt state, so a second undo attempt says it was already undone.
  9. A page created by the import that the learner has since shared with a member is kept, and the receipt says so.
  10. Undo never touches rows created after the import, even if they look related by title.
- **Data:** `import_runs.state` (`applied`, `partially-undone`, `undone`); per-row run id where the receipt uses one.
- **API and events:** `POST /api/imports/:id/undo`; events `import.undone`.
- **UI:** undo action on the receipt with the two counts; a kept-reason breakdown after undo.
- **Repo placement:** import module, receipt view.
- **Dependencies:** HIS-180, HIS-181, COL-115, HIS-001.
- **Acceptance:**
  - [ ] An edited imported page survives undo and is counted as kept.
  - [ ] A page with comments survives undo.
  - [ ] Undo past the half-edited threshold is refused with the alternative stated.
  - [ ] A second undo attempt reports already undone.
- **Test plan:** unit tests with fixture imports and edits; a threshold test.
- **Sources:** none external. The half-edited threshold is a proposal.
- **Baseline:** [~] An import undo exists with the window and the edit rule. `apps/web/src/server/handlers/import/undo/route.ts` takes a deck id and a mode (`delete-all` or `keep-reviewed`), returns 409 when the 7-day window has closed or the deck is no longer an unchanged import, and moves reviewed cards to a deck named "Kept from import". `isRollbackSafe` in `packages/core/src/import/identity.ts:97` keeps any row whose `updatedAt` is later than its `importedAt` (IPT-004 rule 7), and `database_import_runs` records the created row and property ids with `rolledBackAt`. [ ] Missing: undo driven by a receipt's id list for pages and notes, the kept-reason breakdown, the comment check in rule 4, the half-edited refusal, and an `undone` state on the receipt.
- **Arabic and RTL:** The confirmation names counts with locale digits and page titles with `dir="auto"`; kept reasons are localized phrases.

### HIS-184 Importing over existing content

- **Parent / sub-features:** parent HIS-180, children HIS-184.1 to HIS-184.3
- **What it does:** States what happens when an import targets a page that already exists and the learner chooses to replace rather than skip.
- **Rules and edge cases:**
  1. Replace is offered only for a page the learner can edit, and never for a page another member owns.
  2. Replace applies the imported content as an edit, so it produces a history entry and is undoable by the ordinary undo of that entry (HIS-010).
  3. Replace never touches comments, attachments, history or members of the target page; only content blocks change.
  4. Before replacing, the app shows a diff summary: blocks added, changed and removed, and the count of comments on the page that will stay.
  5. A replace that would remove more than 50 blocks (proposal) asks for a second confirmation naming the count.
  6. Replace is per page, chosen in the preflight list, not a global mode, so a learner cannot replace 40 pages with one click.
  7. A replaced page's attachments from the old content are not deleted; they stay attached to nothing and appear in the page's unused attachments list.
  8. A replace that fails mid-way leaves the page at its previous content, because the replace is one transaction.
  9. Replace is recorded on the import receipt with the target page ids.
  10. There is no automatic replace, ever, including for a re-import of a file the learner exported themselves.
- **Data:** no new table. Replace is an edit operation; the receipt records target ids.
- **API and events:** import replace path; events `page.replaced-by-import`.
- **UI:** preflight list with per-page replace choice; diff summary before applying.
- **Repo placement:** import module, page edit path, preflight UI.
- **Dependencies:** HIS-180, HIS-181, HIS-010, COL-020.
- **Acceptance:**
  - [ ] Replace produces a history entry and can be undone.
  - [ ] Comments on the target page survive a replace.
  - [ ] A failed replace leaves the page unchanged.
  - [ ] Replace is never offered for a page the learner cannot edit.
- **Test plan:** integration tests for replace and undo; a failure test; a permission test.
- **Sources:** none external. The 50 block threshold is a proposal.
- **Baseline:** [~] Importing over existing content is a per-item decision: `identity.ts` classifies each incoming item as update, copy or skip against an existing match, so replace is chosen per page rather than as a global mode (rule 6). [ ] Missing: the diff summary, the 50-block second confirmation, replace applied as an edit that produces a history entry, the unused-attachment list, and target ids on the receipt.
- **Arabic and RTL:** The diff summary counts use locale digits; block text in the diff is shown per block with its own direction.

### HIS-185 What import and export history is kept

- **Parent / sub-features:** parent HIS-180, children HIS-185.1 to HIS-185.3
- **What it does:** States the retention and the privacy of import and export receipts, so the record is useful without becoming a log of everything the learner ever moved.
- **Rules and edge cases:**
  1. Import receipts are kept for 12 months (proposal) or until the learner deletes them, whichever comes first.
  2. Export receipts follow their own 10-run cap (HIS-182) and are not part of the 12 month rule.
  3. Receipts are excluded from exports and from sync, as derived local records.
  4. A receipt stores file names as given, which may contain a person's name; the settings screen says receipts are local and can be deleted.
  5. Deleting a receipt does not delete imported content; the confirmation says so.
  6. A receipt for a run whose rows were all deleted later stays, because the record of the attempt is still true.
  7. Receipts never appear in the activity log, because the activity log is about shared workspace changes.
  8. A learner can delete all receipts in one action, and the action is not undoable.
  9. Counts in a receipt are totals per kind, not per page, so a receipt cannot be used to enumerate titles.
  10. Nothing in a receipt is shared with a workspace owner.
- **Data:** `import_runs`, `export_runs` with retention pruning.
- **API and events:** prune on write; delete-all action.
- **UI:** receipt list with a delete action per row and a delete-all action.
- **Repo placement:** receipt views, prune in the import and export modules.
- **Dependencies:** HIS-180, HIS-182, HIS-136.
- **Acceptance:**
  - [ ] Import receipts older than the window are pruned on write.
  - [ ] Deleting a receipt leaves imported content intact.
  - [ ] Receipts are absent from exports and from the activity log.
  - [ ] Delete all clears receipts with no undo.
- **Test plan:** pruning test with a fake clock; an export content assertion.
- **Sources:** none external. The 12 month window is a proposal.
- **Arabic and RTL:** File names follow `dir="auto"` in the receipt list; the delete-all confirmation is one localized sentence.
- **Baseline:** [~] Receipts exist and are local. `import_jobs`, `import_mappings` and `imported_objects` are all listed in `SKIP_TABLES` in `packages/db/src/sync.ts:188-190`, so no receipt is synced (rule 3), and a receipt stores the file name as given. Import receipts write nothing to `workspace_audit_log`, so rule 7 holds as well. [ ] Missing: the 12-month retention, deletion of a receipt without its content, delete-all, and the settings statement that receipts are local.
