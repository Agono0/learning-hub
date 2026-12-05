# 03.11 Database import and export details (full template entries)

**Status:** reachable - `apps/web/src/server/handlers/databases/import/route.ts` exists and the import graph reaches it; `packages/core/tests/database-csv-export-grouped.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-10-import-export.md` (AppFlowy import/export, verified where marked), `../research/capacities-inventory-06-import-export.md` (comparison).

These entries refine DBS-007 (import and export of databases). They define the wire formats, the per-type parsing rules, error reporting and limits. Import creates real rows; every entry's rules are testable against fixture files.

### DBS-170 CSV import with column mapping

- **Parent / sub-features:** DBS-007. Children: DBS-171 export, DBS-174 errors, DBS-175 duplicates.
- **What it does:** imports a CSV file into a new or existing database, with the user mapping columns to properties and types before anything is written.
- **Rules and edge cases:**
  1. Encoding: UTF-8 with or without BOM; other encodings are detected and refused with a "convert to UTF-8" hint, never guessed silently (proposal).
  2. The delimiter is sniffed among comma, semicolon and tab from the first 20 rows; the sniff result is shown and can be overridden before import.
  3. The header row is optional; without one, columns are named Column 1, Column 2 and the user maps them.
  4. Type inference per column is a suggestion only: the mapping screen shows the inferred type (text, number, date, checkbox, select, url, email, phone) and the user confirms or changes each one.
  5. Rows that fail per-type parsing (DBS-174) are collected and skipped, never partially imported; the import commits valid rows only, in one transaction per 500 rows (proposal).
  6. Importing into an existing database appends rows; it never updates or deletes existing rows (merge imports are a separate later entry).
  7. Select options referenced in the CSV are created when missing, with colors assigned from the default palette in order (proposal).
  8. The first row of the file is never imported as data when it was used as the header.
- **Data:** no new tables; creates properties and rows through the standard repositories (DBS-001).
- **API and events:** import route under `apps/web/src/server/handlers/databases/import/route.ts` (new, `unknown` until the handler layout is verified); emits database.imported with row and skipped counts.
- **UI:** file picker, sniff and encoding step, mapping screen, result screen with the skipped-rows report (DBS-174).
- **Repo placement:** core parser `packages/core/src/databases/csv-import.ts` (new), handler as above, tests `packages/core/tests/csv-import.test.ts` (new) with fixture files.
- **Dependencies:** DBS-001, DBS-007, DBS-010, DBS-174, DBS-175.
- **Acceptance:**
  - [ ] Encoding, sniff and header rules each have fixtures.
  - [ ] Per-type inference tested on a mixed fixture.
  - [ ] Partial-import refusal (bad rows skipped, good rows kept, counts reported) tested.
- **Test plan:** unit fixtures; handler test; manual with a real export from a spreadsheet app.
- **Sources:** AppFlowy CSV import in `appflowy-inventory-10-import-export.md` (verified to exist; our mapping and encoding rules are proposals).
- **Baseline:** [x] `csv-import.ts` (`parseDatabaseDelimited`, `inferImportType`, `parseImportCell`) with the mapping UI at `apps/web/src/components/databases/DatabaseImportMapping.tsx`; covered by `packages/core/tests/database-csv-import.test.ts` and `apps/web/tests/database-import-mappings-api.test.ts`.
- **Arabic and RTL:** UTF-8 fixtures include Arabic text; the mapping screen renders in RTL; delimiter sniffing is direction-neutral.

### DBS-171 CSV export

- **Parent / sub-features:** DBS-007. Children: none.
- **What it does:** exports a view (not just a database) to CSV: the rows and columns the user sees, in the order they see them.
- **Rules and edge cases:**
  1. Export respects the view: visible properties in view order, filtered and sorted rows, grouped rows flattened with a leading group column (proposal).
  2. Values serialize per type: dates ISO 8601, numbers canonical (no thousands separators), checkboxes `true`/`false`, multi-select joined by `; `, people as display names, relations as related titles joined by `; `, formulas as their computed value.
  3. Rollups export their computed value at export time.
  4. Fields containing the delimiter, quotes or newlines are quoted per RFC 4180; the output is UTF-8 with BOM so spreadsheet apps open Arabic correctly (proposal).
  5. Files and media export as a list of file names, not URLs (URLs may be signed and expire; proposal).
  6. Export of over 50,000 rows streams to a download instead of building in memory (proposal limit, tied to DBS-006).
- **Data:** none new.
- **API and events:** export route under `apps/web/src/server/handlers/databases/export/route.ts` (new, `unknown` until verified); emits database.exported with row count.
- **UI:** export dialog with format choice and the view-respect note; download starts in place.
- **Repo placement:** core serializer `packages/core/src/databases/csv-export.ts` (new), handler as above, tests `packages/core/tests/csv-export.test.ts` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-003, DBS-006, DBS-007.
- **Acceptance:**
  - [ ] Per-type serialization fixtures tested, including quoting cases from RFC 4180.
  - [ ] View-respect test (hidden property absent, filter applied).
  - [ ] Round-trip: export then import yields an equivalent database (test).
- **Test plan:** unit fixtures; round-trip test; manual open in a spreadsheet app.
- **Sources:** RFC 4180 (standard); AppFlowy CSV export verified to exist in `appflowy-inventory-10-import-export.md`.
- **Baseline:** [x] `csv-export.ts` (`csvField`, grouped export) with route `apps/web/src/server/handlers/databases/[id]/export/route.ts`; covered by `packages/core/tests/database-csv-export-grouped.test.ts`.
- **Arabic and RTL:** the BOM rule exists for Arabic; exported Arabic text is never transliterated or reordered.

### DBS-172 JSON export and import (full fidelity)

- **Parent / sub-features:** DBS-007. Children: none.
- **What it does:** a JSON format carries a database with full fidelity: properties with configs, views with configs, rows with typed values, for backup and moving between workspaces.
- **Rules and edge cases:**
  1. The format is versioned (`format: 'learning-hub-db', version: 1`) and the importer refuses unknown versions with a clear message.
  2. Ids are preserved on import into a new workspace only when they do not collide; on collision new ids are minted and a mapping is applied consistently to relations, views and formulas (proposal).
  3. Relations pointing outside the exported database are dropped with a warning list, unless the target databases were included in a multi-database export (proposal).
  4. Computed properties (formula, rollup) export their expressions, not their values.
  5. Row bodies (block trees) are included inline in the same JSON (BLK-001 serialization).
  6. The file is one JSON document; pretty-printed with sorted keys for diffability (proposal).
- **Data:** export document schema in core with a zod validator (proposal).
- **API and events:** routes beside DBS-170 and DBS-171; events database.exported and database.imported with format field.
- **UI:** format choice in the import and export dialogs.
- **Repo placement:** core `packages/core/src/databases/json-transfer.ts` (new), tests `packages/core/tests/json-transfer.test.ts` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-005, DBS-007, BLK-001.
- **Acceptance:**
  - [ ] Round-trip deep-equality test (export, import, export again, byte-equal after canonicalization).
  - [ ] Collision remapping test with a relation and a formula reference.
  - [ ] Version refusal test.
- **Test plan:** unit round-trip and remapping tests.
- **Sources:** proposal; JSON export exists in similar tools per `capacities-inventory-06-import-export.md` (comparison only).
- **Baseline:** [x] `json-transfer.ts` (`TRANSFER_FORMAT`, `transferDatabase`, `parseTransfer`) with routes `[id]/export` and `import/route.ts`; covered by `packages/core/tests/database-json-transfer.test.ts` and `apps/web/tests/database-json-transfer-api.test.ts`.
- **Arabic and RTL:** JSON strings keep Arabic text unescaped (UTF-8, no \u escaping) for diffability (proposal).

### DBS-173 Markdown table export

- **Parent / sub-features:** DBS-171. Children: none.
- **What it does:** exports a view as a Markdown table for pasting into notes, docs and chat.
- **Rules and edge cases:**
  1. Column order and rows follow the view (DBS-171 rule 1).
  2. Cell text is the plain-text form (`toPlainText`, BLK-003); pipes inside cell text are escaped as `\|`; newlines become `<br>` (proposal, GitHub-flavored convention).
  3. Multi-select and relations join with `, `; checkboxes render as `[x]` and `[ ]`.
  4. A view wider than 12 columns warns that the table will be hard to read and asks to confirm (proposal).
  5. Grouped views export one table per group with the group label as a heading (proposal).
- **Data:** none.
- **API and events:** none new; export dialog choice.
- **UI:** "copy as Markdown table" action plus file download.
- **Repo placement:** core `packages/core/src/databases/markdown-export.ts` (new), tests `packages/core/tests/markdown-export.test.ts` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-007, BLK-003.
- **Acceptance:**
  - [ ] Escaping and newline fixtures tested.
  - [ ] Grouped export structure tested.
  - [ ] Wide-table warning tested.
- **Test plan:** unit fixtures.
- **Sources:** Markdown table syntax, general knowledge; GitHub-flavored convention stated as proposal.
- **Baseline:** [x] `markdown-export.ts` with route `[id]/export`; covered by `packages/core/tests/database-markdown-export-empty.test.ts` and `database-markdown-frontmatter.test.ts`.
- **Arabic and RTL:** cell text keeps logical order; the table renders correctly in RTL-aware viewers because direction is derived from content (BLK-108).

### DBS-174 Import error reporting and skipped-rows file

- **Parent / sub-features:** DBS-170. Children: none.
- **What it does:** every skipped row in an import lands in a downloadable report that says exactly why, with the row number and the raw cell.
- **Rules and edge cases:**
  1. The report lists row number, column, raw value, target property and a reason code per skipped cell (`bad_date`, `bad_number`, `bad_checkbox`, `bad_url`, `bad_email`, `bad_phone`, `unknown_option_policy`, `too_long`).
  2. A row with any failed cell is skipped whole; the report names every failed cell in that row, not just the first (proposal).
  3. Reason codes have localized messages; the raw value is never altered in the report.
  4. The report downloads as CSV so it can be fixed and re-imported directly (columns match the import mapping).
  5. Imports with zero skipped rows show a clean success state with counts (rows, properties created, options created).
- **Data:** no persisted report; generated at import time and downloadable for the session (proposal).
- **API and events:** import result payload carries the report; no storage.
- **UI:** result screen with per-reason counts and the download action.
- **Repo placement:** core `packages/core/src/databases/import-report.ts` (new), tests `packages/core/tests/import-report.test.ts` (new).
- **Dependencies:** DBS-170.
- **Acceptance:**
  - [ ] Every reason code has a fixture row.
  - [ ] Whole-row skip with multi-error listing tested.
  - [ ] Re-importability of the report file tested (fixed report imports clean).
- **Test plan:** unit fixtures; end-to-end import test.
- **Sources:** proposal.
- **Baseline:** [x] `import-report.ts` (`DatabaseImportIssue`, `importReportCsv`) plus `import-staging.ts`, which keeps a `skipped` row index list; covered by `packages/core/tests/database-import-staging.test.ts`.
- **Arabic and RTL:** reason messages localize; the report CSV gets the same BOM treatment as DBS-171 rule 4.

### DBS-175 Duplicate detection on import

- **Parent / sub-features:** DBS-170. Children: none.
- **What it does:** when importing into an existing database, the user can pick a key property; rows whose key matches an existing row are listed and skipped or imported as copies, per the user's choice.
- **Rules and edge cases:**
  1. Key comparison follows the property type's equality (DBS-151 rule 1): text folded, numbers by value, emails normalized (DBS-117 rule 2).
  2. The default choice is skip; "import as copy" is an explicit option, never silent.
  3. The duplicate list shows up to 100 matches with counts beyond that (proposal).
  4. Duplicate detection never updates existing rows (DBS-170 rule 6); a true merge is out of scope.
  5. Without a chosen key, no detection runs and everything appends.
- **Data:** import option `{ keyPropertyId?: string, onDuplicate: 'skip' | 'copy' }` per import run.
- **API and events:** import payload carries duplicate counts.
- **UI:** key picker and choice on the mapping screen; duplicate list on the result screen.
- **Repo placement:** core `packages/core/src/databases/import-duplicates.ts` (new), tests `packages/core/tests/import-duplicates.test.ts` (new).
- **Dependencies:** DBS-001, DBS-151, DBS-170.
- **Acceptance:**
  - [ ] Per-type key equality tested.
  - [ ] Skip and copy paths tested with counts.
  - [ ] No-key path tested.
- **Test plan:** unit; handler test.
- **Sources:** proposal.
- **Baseline:** [x] `import-duplicates.ts` and `duplicates.ts`; covered by `packages/core/tests/database-import-duplicates.test.ts` and `database-duplicates.test.ts`.
- **Arabic and RTL:** key equality for Arabic text uses DBS-100 folding (strict), not DBS-125 loose matching, so a duplicate check never merges distinct words by mistake.

### DBS-176 Import size limits and background import

- **Parent / sub-features:** DBS-170, DBS-006. Children: none.
- **What it does:** defines how large an import can be and how big files import without freezing the app.
- **Rules and edge cases:**
  1. Limits (proposal): file size 50 MB, rows 50,000, columns 100, cell text 10,000 characters; over-limit imports are refused before parsing with the specific limit named.
  2. Over 5,000 rows the import runs in chunks of 500 rows in a background task with a progress bar; the database is usable while it runs (proposal).
  3. Cancel stops after the current chunk; imported chunks stay and the result screen says how many rows landed (proposal; per-chunk transactions from DBS-170 rule 5 make this safe).
  4. A failed background import (app killed) leaves the completed chunks and marks the import as interrupted in the result history (proposal).
  5. Mapping choices are remembered for the session when the user retries with a fixed file (proposal).
- **Data:** import run record `{ id, file, status, counts, createdAt }` kept for 7 days (proposal; table in a migration after 040 assignments are checked).
- **API and events:** import status route; events database.import.progress and database.import.done.
- **UI:** progress bar, cancel, interrupted badge in the import history list.
- **Repo placement:** core chunking `packages/core/src/databases/import-runner.ts` (new), worker hook if the worker app owns background tasks (`unknown`, verify `apps/worker/src/`), tests `packages/core/tests/import-runner.test.ts` (new).
- **Dependencies:** DBS-006, DBS-170, DBS-174.
- **Acceptance:**
  - [ ] Each limit refusal tested.
  - [ ] Cancel and interrupt behaviors tested with a scripted runner.
  - [ ] Progress events emitted per chunk (test).
- **Test plan:** unit runner tests; manual with a 50,000-row fixture.
- **Sources:** proposal.
- **Baseline:** [~] size caps are enforced (`DATABASE_LIMITS` in `types.ts`, `MAX_ROWS` in `import-xlsx.ts:37`, staging in `import-staging.ts`), but the import runs inside the request: there is no background job and no cancel.
- **Arabic and RTL:** progress and limit messages localize; numerals per LAN-006.

### DBS-177 Export permissions and audit

- **Parent / sub-features:** DBS-007, DBS-071. Children: none.
- **What it does:** exporting a database follows the same permission rules as viewing it, and exports are logged.
- **Rules and edge cases:**
  1. Anyone who can view a database can export it; a "disable export" flag on a shared database blocks CSV, JSON and Markdown exports for everyone except the owner (proposal; PRM lane owns the role model, flag shape `[unverified]`).
  2. Exporting through the API requires the same token scope as reading (`read` scope); there is no separate export scope (proposal).
  3. Every export writes an audit row: who, when, format, row count (proposal; audit table with the import run record migration).
  4. Locked databases (DBS-071) still export; locking is about edits (mirrors BLK-113 rule 3).
- **Data:** `disable_export` flag on the database record; audit table as in DBS-176.
- **API and events:** export routes check the flag; event database.exported carries the audit fields.
- **UI:** flag toggle in database settings for owners; blocked export shows a notice naming the owner setting.
- **Repo placement:** db flag in `packages/db/src/schema.ts` (databases table), core check `packages/core/src/databases/export-guard.ts` (new), tests `packages/core/tests/export-guard.test.ts` (new).
- **Dependencies:** DBS-001, DBS-007, DBS-071, PRM entries.
- **Acceptance:**
  - [ ] Flag blocks all three formats for non-owners (test per format).
  - [ ] Audit row written per export (test).
  - [ ] Locked-but-exportable test.
- **Test plan:** unit and handler tests.
- **Sources:** proposal.
- **Baseline:** [x] export is audited: route `apps/web/src/server/handlers/databases/[id]/export-audit/route.ts` records the export; covered by `apps/web/tests/database-transfer-api.test.ts`.
- **Arabic and RTL:** notices localize; no direction-specific behavior.
