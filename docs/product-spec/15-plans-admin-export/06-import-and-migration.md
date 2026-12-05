# 15.6 Import and migration

**Status:** reachable - `packages/core/src/curriculum/lhcf/parse.ts` exists and the import graph reaches it; `packages/core/tests/notes-markdown-roundtrip.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4a2757ae` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns bringing data in: from our own archive, from Markdown folders, from a CSV or spreadsheet, and from a competitor's export, plus the migration rules that keep a schema change from losing data. The export side is `05-export-and-archive.md`; the importer research is `../research/obsidian-inventory-15-importer.md` (docs only, nothing tested).

Read in the tree before writing:

- `packages/core/src/curriculum/lhcf/parse.ts` is the only parser in the tree that turns an external document into our objects; it is the model for a dry run that reports before it writes.
- `packages/db/src/schema.ts` has 136 tables and no import job, staging or migration-log table. Schema changes are applied by numbered migration files under `packages/db/src/migrations/` (`001-baseline.ts` through `037-arena-session-drill-of.ts`, 39 files including `index.ts` and `runner.ts`); there is no migration-run record and no fixture test over an old shape.
- `../research/obsidian-inventory-15-importer.md` covers Obsidian, Notion, Evernote and Apple Notes imports; `../research/logseq-inventory-06-publishing-export.md` covers Logseq export formats. Both are docs only and neither was tested, so every claim taken from them is `[unverified]` here.

### IPT-001 A dry run reports before a single row is written

- **Parent / sub-features:** root of 15.6. Children IPT-002 (sources), IPT-003 (mapping), IPT-004 (conflicts).
- **What it does:** Every import starts with a dry run that reads the input and reports what it would create, what it would skip and what it cannot represent, and nothing is written until the user confirms that report.
- **Rules and edge cases:**
  - 1. The dry run parses the whole input and writes nothing, not even a staging row in the live tables.
  - 2. The report counts new pages, new cards, new attachments, skipped items and unrepresentable items, per source type.
  - 3. An unrepresentable item is listed with the reason and the item's location in the input, so the user can fix it in the source or accept the loss.
  - 4. The report states the total size and the attachment count before the import, because attachments are the expensive part.
  - 5. A dry run over a large input runs as a job with progress (XAR-003), and its report is attached to the job.
  - 6. The confirm step references the dry-run id, so a confirmed import cannot run against an input that changed after the report.
  - 7. A dry run that fails partway still reports what it read before the failure, with the failure named.
  - 8. The report is downloadable, so a user can review it outside the app.
  - 9. A dry run never touches an existing page; conflict handling is decided at confirm time (IPT-004).
  - 10. The report's numbers are checked against the actual import result, and a mismatch beyond a stated tolerance is a defect the import records.
- **Data:** `import_jobs(id, workspace_id, requested_by, source, dry_run, report JSON, created_at, confirmed_at, completed_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/import/dry-run`, `POST /api/import/:jobId/confirm` (`new`). Events `import.dryrun.completed`, `import.completed`.
- **UI:** the import screen with the report and a confirm button.
- **Repo placement:** core `packages/core/src/import/dryrun.ts` (`new`), worker job (`new`), tests (`new`).
- **Dependencies:** XAR-003, XAR-005, IPT-003.
- **Acceptance:**
  - [ ] A dry run writes no row to a live table.
  - [ ] The report counts every category and lists unrepresentable items with locations.
  - [ ] Confirm requires a dry-run id and refuses a changed input.
  - [ ] A failed dry run still reports what it read.
  - [ ] Report numbers are compared with the import result.
- **Test plan:** a no-write test by counting rows before and after; a changed-input test by mutating the file; a report-versus-result test.
- **Sources:** our design; the dry-run idea is the same shape as the LHCF parser's validate-then-write path, read in `packages/core/src/curriculum/lhcf/parse.ts`.
- **Baseline:** `[ ]` no import exists.
- **Arabic and RTL:** The report is translated and keeps Arabic item titles as authored; the input's text direction is preserved on import.

### IPT-002 Markdown folders, CSV and our own archive are the first three sources

- **Parent / sub-features:** IPT-001. Children IPT-002.1 (Markdown), IPT-002.2 (CSV), IPT-002.3 (archive).
- **What it does:** The first release imports a folder of Markdown files, a CSV into a database, and our own archive, and each source has a stated mapping and a stated loss.
- **Rules and edge cases:**
  - 1. Markdown import reads a folder tree, turns each file into a page, keeps the folder path as the page tree, and keeps frontmatter as page properties.
  - 2. Wikilinks in Markdown become our links where the target resolves inside the imported set, and become plain text with the original target preserved where it does not.
  - 3. An embedded image path resolves to an attachment when the file is inside the imported folder, and is left as a broken reference with a report line when it is not.
  - 4. CSV import needs a header row and a chosen target database, and the mapping step names each column and its type (IPT-003).
  - 5. A CSV cell that cannot be typed as chosen is reported and the row is skipped, not silently coerced.
  - 6. Our own archive import is the restore path and follows XAR-005, including the version refusal for a newer archive.
  - 7. A competitor export is not claimed as supported until a fixture proves it; the screen lists only sources with a passing fixture.
  - 8. Encoding is detected as UTF-8 first and a BOM is stripped; a file that is not valid UTF-8 is reported and skipped, not guessed.
  - 9. File names are kept as page titles with their script intact (XAR-004 rule 2), including Arabic.
  - 10. A folder with a name collision after sanitizing gets a distinct title and a report line, never an overwrite.
- **Data:** reads the input; writes pages, attachments and database rows through the normal handlers.
- **API and events:** the import routes in IPT-001. Events as in IPT-001.
- **UI:** the source picker with the supported list and the per-source note on loss.
- **Repo placement:** core `packages/core/src/import/markdown.ts`, `csv.ts`, `archive.ts` (`new`), tests with fixtures (`new`).
- **Dependencies:** IPT-001, XAR-005, XAR-004.
- **Acceptance:**
  - [ ] A Markdown folder becomes a page tree with properties.
  - [ ] An unresolved wikilink keeps its target as text.
  - [ ] A broken image is reported and does not fail the import.
  - [ ] A CSV row with a bad type is skipped and reported.
  - [ ] A non-UTF-8 file is skipped with a reason.
  - [ ] An Arabic file name becomes an Arabic title.
- **Test plan:** a fixture folder with links, images and Arabic names; a CSV with mixed types; an encoding fixture; a collision fixture.
- **Sources:** our design; the source list follows what the research covers, and no competitor export is claimed as working without a fixture.
- **Baseline:** `[ ]` no import of any kind exists.
- **Arabic and RTL:** This is a first-class case: Arabic file names, Arabic frontmatter and mixed-direction paragraphs are in the fixture, not an afterthought.

### IPT-003 A mapping step the user can see and correct

- **Parent / sub-features:** IPT-001. Children IPT-003.1 (columns), IPT-003.2 (properties), IPT-003.3 (saved mapping).
- **What it does:** Before an import, the user sees how each source field maps to a target field and can change the mapping, and the mapping is saved so a repeat import uses it.
- **Rules and edge cases:**
  - 1. For CSV, the mapping is per column: target property name and type, with a default inferred from the header and the sample values.
  - 2. For Markdown, the mapping is per frontmatter key, with an option to keep unknown keys as page properties.
  - 3. For the archive, the mapping is fixed and shown read-only, so a user knows the restore is not configurable.
  - 4. An inferred type that disagrees with the sample values is flagged, not applied silently.
  - 5. A mapping can be saved under a name and reused for the same source shape, and a shape mismatch is detected by header comparison.
  - 6. The mapping preview shows the first few rows after mapping, so the user sees the result before confirming.
  - 7. A target property that does not exist is created with the mapped type, and the report says so.
  - 8. A target property of a conflicting type is refused with the two types named, rather than converted.
  - 9. A saved mapping that no longer matches the target database is shown as stale and requires review.
  - 10. The mapping is stored with the import job, so a later question about what an import did can be answered.
- **Data:** `import_mappings(id, workspace_id, name, source_shape, mapping JSON, created_at)` (`new`); the mapping is also copied onto the job.
- **API and events:** `GET/POST /api/import/mappings` (`new`). Events `import.mapping.saved`.
- **UI:** the mapping table with a preview pane.
- **Repo placement:** core `packages/core/src/import/mapping.ts` (`new`), tests (`new`).
- **Dependencies:** IPT-002, DBS-001 (database properties).
- **Acceptance:**
  - [ ] A header and sample infer a type, and a disagreement is flagged.
  - [ ] The preview shows mapped rows before confirm.
  - [ ] A conflicting target type is refused with both types named.
  - [ ] A stale saved mapping requires review.
  - [ ] The mapping is stored with the job.
- **Test plan:** an inference test; a preview test; a conflict test; a stale-mapping test.
- **Sources:** our design; database properties are area 03's model.
- **Baseline:** `[ ]` no mapping step exists.
- **Arabic and RTL:** Header and value text keep their direction; the mapping table mirrors.

### IPT-004 A repeat import does not duplicate what is already there

- **Parent / sub-features:** IPT-001. Children IPT-004.1 (identity), IPT-004.2 (choice), IPT-004.3 (rollback).
- **What it does:** A second import of the same source either updates what it created before or creates a copy, and the user chooses, with the choice stated in the report.
- **Rules and edge cases:**
  - 1. Each imported object records its source identity (source kind, path or row key, and the job that created it) so a repeat import can match it.
  - 2. The three choices are: skip existing, update existing, or create a copy, and the default is skip.
  - 3. An update touches only fields the source provides and leaves fields the user edited after the import, which the report lists as conflicts.
  - 4. A conflict is shown with the imported value and the current value before the update runs, and the user can keep either.
  - 5. A create-a-copy import marks the copies as copies in their properties, so they are not mistaken for originals.
  - 6. A source object that disappeared since the last import is not deleted, and the report says it was not found rather than removing it.
  - 7. A rollback removes exactly what one job created, using the job id on every created row, and refuses if a created row has been edited since, listing the edited rows.
  - 8. A rollback never removes an attachment that another page now uses.
  - 9. Two imports of the same source running at once are refused, because the identity match would race.
  - 10. The report for a repeat import states which of the three choices ran and how many objects fell into each branch.
- **Data:** `imported_objects(job_id, object_type, object_id, source_kind, source_key, imported_at)` (`new`).
- **API and events:** `POST /api/import/:jobId/rollback` (`new`). Events `import.rolledback`.
- **UI:** the choice at confirm time, the conflict list, and a rollback action on the job.
- **Repo placement:** core `packages/core/src/import/identity.ts`, `rollback.ts` (`new`), tests (`new`).
- **Dependencies:** IPT-001, XAR-003, IPT-003.
- **Acceptance:**
  - [ ] A repeat import with skip creates nothing new.
  - [ ] An update leaves a user-edited field alone and reports the conflict.
  - [ ] A vanished source object is not deleted.
  - [ ] A rollback removes only that job's rows and lists edited ones.
  - [ ] A concurrent repeat import is refused.
- **Test plan:** a repeat-import test per branch; a conflict test; a rollback test with an edited row; a concurrency test.
- **Sources:** our design.
- **Baseline:** `[ ]` no identity or rollback path exists.
- **Arabic and RTL:** Source keys are ASCII paths; titles and text keep their direction.

### MIG-001 A content schema change states its migration and its reversibility

- **Parent / sub-features:** root of 15.6 migration. Children MIG-002 (data), MIG-003 (version gate).
- **What it does:** Any change to stored content shape ships with a written migration, a stated reversibility, and a test that runs the migration over a fixture of the old shape.
- **Rules and edge cases:**
  - 1. The migration is a numbered file with a comment stating what it does, whether it is reversible, and what data it cannot recover.
  - 2. A reversible migration has a tested down step; an irreversible one says why and what is lost.
  - 3. The migration runs over a fixture captured from the old shape, not over an empty database, because an empty database proves nothing.
  - 4. A migration that rewrites text preserves the text's bytes, including Arabic and any combining marks.
  - 5. A migration over a large table runs in batches with a stated batch size, so a lock is short.
  - 6. A migration is idempotent or guarded by a recorded version, so a re-run does not double-apply.
  - 7. The app refuses to start against a database whose schema version is newer than the code, and says so plainly (MIG-003).
  - 8. A migration that fails partway leaves a record naming the batch it stopped at, so a resume knows where to continue.
  - 9. Data created by a migration is marked with the migration version, so a rollback can find it.
  - 10. The migration list is part of the release notes, with the number and one line each.
- **Data:** the existing drizzle migration files; `migration_runs(version, started_at, finished_at, batch, status)` (`new`).
- **API and events:** none public; a startup check.
- **UI:** a version line in the about screen.
- **Repo placement:** `packages/db/src/migrations/` (`[~]` exists, numbered files plus `runner.ts`), tests (`new`).
- **Dependencies:** MIG-002, HIS-051.
- **Acceptance:**
  - [ ] Every migration states reversibility.
  - [ ] A migration runs over a captured fixture.
  - [ ] Text bytes are preserved, proven with an Arabic fixture.
  - [ ] A re-run does not double-apply.
  - [ ] A failed migration records its batch.
- **Test plan:** a fixture-migration test per migration; a byte-preservation test; a re-run test; a forced-failure resume test.
- **Sources:** our design; the migration numbers in this spec are placeholders because the last existing number is 037.
- **Baseline:** `[~]` 37 numbered migrations exist with a runner; there is no migration-run record, no version gate and no fixture test.
- **Arabic and RTL:** The byte-preservation test uses Arabic and a combining mark, because a normalization bug here would be invisible in English.

### MIG-002 A schema change never leaves a row the app cannot read

- **Parent / sub-features:** MIG-001. Children MIG-002.1 (expand), MIG-002.2 (backfill), MIG-002.3 (contract).
- **What it does:** A breaking schema change happens in three steps (add the new shape, backfill and dual-write, then remove the old shape), so no version of the app meets a row it cannot read.
- **Rules and edge cases:**
  - 1. Step one adds the new column or table and leaves the old one, and the app writes both.
  - 2. Step two backfills in batches and records progress, so a restart continues rather than starting over.
  - 3. A read during the backfill falls back to the old shape when the new one is empty, so a half-migrated row is readable.
  - 4. Step three removes the old shape only after a release in which nothing read it, and the release note says which release that was.
  - 5. A row written by an older client after step three is not possible, because the older client refuses to start against the newer schema (MIG-003).
  - 6. A backfill that finds a value it cannot convert records the row and continues, and the record is the list to fix.
  - 7. A dual-write disagreement (the two shapes differ after a write) is logged as a defect with the row id, not repaired silently.
  - 8. A migration touching more than one table states its order, because a partial apply across tables can leave an inconsistent pair.
  - 9. The three steps are separate releases, so a rollback of the app does not need a rollback of the data.
  - 10. The pattern is written down once and referenced by every migration that needs it, rather than re-decided each time.
- **Data:** per migration.
- **API and events:** none public.
- **UI:** none.
- **Repo placement:** `packages/db/src/migrations/` (`[~]`), tests (`new`).
- **Dependencies:** MIG-001, MIG-003.
- **Acceptance:**
  - [ ] A read during backfill works from either shape.
  - [ ] A restart continues the backfill.
  - [ ] An unconvertible value is recorded and skipped.
  - [ ] A dual-write disagreement is logged with the row id.
  - [ ] The three steps ship as separate releases.
- **Test plan:** a half-backfilled read test; a restart test; an unconvertible-value test; a dual-write mismatch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no expand/backfill/contract discipline is recorded.
- **Arabic and RTL:** No direction-specific behavior; the byte-preservation rule in MIG-001 covers text.

### MIG-003 A version gate, and a message a person can act on

- **Parent / sub-features:** MIG-001. Children MIG-003.1 (startup), MIG-003.2 (message), MIG-003.3 (downgrade).
- **What it does:** The app compares its own version and the database schema version at startup and refuses to run against an incompatible pair, with a message that names both versions and the fix.
- **Rules and edge cases:**
  - 1. The check runs before any request is served and before any background job starts.
  - 2. A database newer than the code refuses to start; it does not attempt to run with unknown columns.
  - 3. A database older than the code runs the pending migrations, then starts, and the log names each one.
  - 4. The refusal message names the app version, the schema version and the command that fixes it, and it is shown in the UI when the app can serve a page.
  - 5. A downgrade of the app against a newer database is refused, not attempted, because the older code cannot know the new shape.
  - 6. A pending migration that is irreversible requires an explicit flag to run in a non-interactive start, so a container restart cannot silently run it.
  - 7. The check is cheap and does not query every table; it reads one version row.
  - 8. A missing version row is treated as the oldest known version and migrated, not as an error.
  - 9. The about screen shows both versions, so a support conversation starts with facts.
  - 10. The gate is tested with a newer, an older and a matching database.
- **Data:** `schema_version(version, applied_at)` (`new`).
- **API and events:** none public.
- **UI:** the about screen version line and the refusal page.
- **Repo placement:** migration runner `packages/db/src/migrations/runner.ts` (`[~]`), startup in `apps/web/src/server/` (`[~]`), tests (`new`).
- **Dependencies:** MIG-001, MIG-002.
- **Acceptance:**
  - [ ] A newer database refuses to start with a message naming both versions.
  - [ ] An older database migrates and logs each migration.
  - [ ] A downgrade is refused.
  - [ ] An irreversible pending migration needs a flag.
  - [ ] The about screen shows both versions.
- **Test plan:** three startup tests; a flag test; an about-screen test.
- **Sources:** our design; the startup path was read in `apps/web/src/server/`.
- **Baseline:** `[ ]` no version gate exists.
- **Arabic and RTL:** The refusal page is translated and mirrors; the version numbers are ASCII.
