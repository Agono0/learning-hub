# 03.22 Import source and export surface details (full template entries)

**Status:** reachable - `packages/core/src/databases/import-markdown.ts` exists and the import graph reaches it; `packages/core/tests/database-import-notion-guards.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-10-import-export.md` (import source concepts, verified where cited), `../research/capacities-inventory-06-import-export.md` (import concepts), `../research/notion-inventory-01-databases.md` (CSV import exists as a concept).

These entries expand the DBS-170 to DBS-177 import-export core with per-source and per-surface rules. The mapping UI, error reporting (DBS-174), duplicate detection (DBS-175), size limits and background jobs (DBS-176) apply to every source here.

### DBS-305 TSV paste import into the grid

- **Parent / sub-features:** DBS-170. Children: BLK-212 (editor paste cousin), DBS-228 (grid paste).
- **What it does:** pasting a spreadsheet range directly onto a database grid creates rows (or fills cells when the shapes match).
- **Rules and edge cases:**
  1. Pasting onto the grid's empty "new rows" area opens the import-mapping mini flow: detected columns to properties, with a create-properties option (proposal; full DBS-170 mapping UI in compact form).
  2. Pasting onto selected cells fills per DBS-228's rules (that entry owns the fill semantics; this entry owns the create-rows path).
  3. Type inference per column follows the DBS-170 inference rules; ambiguous columns default to text (proposal).
  4. Over 1,000 pasted rows the flow switches to file import (the paste is offered as a downloadable CSV for the background importer, DBS-176, proposal).
- **Data:** none new.
- **API and events:** same import pipeline as DBS-170.
- **UI:** mini mapping flow.
- **Repo placement:** web grid paste handler (new) feeding the DBS-170 pipeline; tests (new).
- **Dependencies:** BLK-212, DBS-170, DBS-176, DBS-228.
- **Acceptance:**
  - [ ] Create-rows and fill-cells paths both tested.
  - [ ] 1,000-row switch tested.
- **Test plan:** UI; integration.
- **Sources:** paste-import concepts per `appflowy-inventory-10-import-export.md` (verified where cited); flow proposal.
- **Baseline:** [x] TSV paste into the grid: `tsvField` and `gridCopyTsv` in `packages/core/src/databases/grid-copy.ts` with `packages/core/src/databases/grid-paste.ts`; covered by `packages/core/tests/database-grid-copy.test.ts` and `apps/web/tests/database-grid-copy.test.ts`.
- **Arabic and RTL:** Arabic TSV content imports with correct direction and folding (DBS-100).

### DBS-306 Markdown files import as row pages

- **Parent / sub-features:** DBS-170. Children: BLK-160 (Markdown mapping).
- **What it does:** importing a zip or folder of Markdown files as database rows, one row per file, file content as the row page body.
- **Rules and edge cases:**
  1. File name becomes the title property (extension stripped); the content converts per BLK-160's import mapping (pinned).
  2. Frontmatter maps to properties: known keys map by name with type coercion, unknown keys collect into a "Frontmatter" text property (proposal; nothing silently dropped).
  3. Wiki-links between files (`[[Name]]`) resolve to relations when a relation property is configured for them, else become page mentions after the pages exist (proposal; two-pass import: rows first, links second).
  4. Local images referenced by the files upload as assets (BLK-265 pipeline) and rewrite to asset references (proposal).
  5. A file that fails parsing imports as a row with the raw text in the body and an import-warning chip (DBS-174 report lists it, proposal).
- **Data:** none new.
- **API and events:** DBS-170 pipeline with the two-pass extension.
- **UI:** mapping step with the frontmatter report.
- **Repo placement:** core importer `packages/core/src/databases/import-markdown.ts` (new), tests with an Obsidian-style vault fixture (new).
- **Dependencies:** BLK-160, BLK-265, DBS-170, DBS-174.
- **Acceptance:**
  - [ ] Two-pass link resolution tested on a linked-vault fixture.
  - [ ] Frontmatter mapping and unknown-key collection tested.
  - [ ] Image upload and rewrite tested.
- **Test plan:** fixtures; integration.
- **Sources:** Markdown import per `appflowy-inventory-10-import-export.md` and `capacities-inventory-06-import-export.md` (verified as concepts); two-pass design proposal.
- **Baseline:** [x] `import-markdown.ts` turns Markdown files into rows with pages; covered by `packages/core/tests/database-markdown-import.test.ts` and `database-markdown-import-limits.test.ts`.
- **Arabic and RTL:** Arabic file names and content import unchanged; fixtures included.

### DBS-307 Notion export import

- **Parent / sub-features:** DBS-170. Children: none.
- **What it does:** importing a Notion workspace export (zip of Markdown plus CSVs) with its quirks handled.
- **Rules and edge cases:**
  1. Notion exports name files with trailing ids (`Name abc123.md`); the importer strips the id pattern from titles (proposal; regex per locale-safe rules, fixture-tested).
  2. Notion CSVs (database exports) import through the DBS-170 CSV path with Notion's multi-select format (comma-separated in one column) mapped to multi-select (proposal; the mapping detects it).
  3. Notion's internal links (`[text](Name%20abc123.md)`) resolve in the two-pass style of DBS-306 rule 3 (proposal).
  4. Notion property types map per a fixed table (their types to DBS-010 types; the table is data with a test; unmappable types become text with a warning, proposal).
  5. The importer reports what could not map in the DBS-174 report, per row where applicable.
- **Data:** the type-mapping table as data in core.
- **API and events:** DBS-170 pipeline.
- **UI:** mapping step with the Notion-specific report.
- **Repo placement:** core importer `packages/core/src/databases/import-notion.ts` (new), tests with a Notion export fixture (new).
- **Dependencies:** DBS-010, DBS-170, DBS-174, DBS-306.
- **Acceptance:**
  - [ ] Id-stripping, multi-select detection and link resolution tested on the fixture.
  - [ ] Type table completeness test.
- **Test plan:** fixtures.
- **Sources:** Notion export structure per `notion-inventory-01-databases.md` and team knowledge captured in `appflowy-inventory-10-import-export.md` (verified where cited); mapping design proposal.
- **Baseline:** [x] `import-notion.ts` reads a Notion export; covered by `packages/core/tests/database-import-notion.test.ts`, `database-import-notion-guards.test.ts` and `database-import-notion-links.test.ts`.
- **Arabic and RTL:** Notion exports with Arabic content import unchanged.

### DBS-308 Trello JSON import

- **Parent / sub-features:** DBS-170. Children: DBS-201 (board view target).
- **What it does:** importing a Trello board export (JSON) as a database with a board view.
- **Rules and edge cases:**
  1. Cards become rows; lists become a select property used as the board's group-by (proposal; the standard mapping, verified as the common approach in `appflowy-inventory-10-import-export.md`).
  2. Labels become a multi-select; members become people where emails match workspace members, else a text property "Trello members" (proposal; no ghost accounts created).
  3. Due dates map to the date property; checklists map to checklist properties (DBS-286); attachments download as assets (BLK-265) or link when download fails (proposal).
  4. Card descriptions import as the row page body (Markdown per BLK-160).
  5. Archived cards import into a "Trello archived" select option, not the trash (proposal; the user decides their fate).
- **Data:** none new.
- **API and events:** DBS-170 pipeline.
- **UI:** mapping preview with the member-matching report.
- **Repo placement:** core importer `packages/core/src/databases/import-trello.ts` (new), tests with a Trello export fixture (new).
- **Dependencies:** BLK-160, BLK-265, DBS-170, DBS-201, DBS-286.
- **Acceptance:**
  - [ ] Full fixture import with per-mapping assertions.
  - [ ] Member fallback to text tested.
- **Test plan:** fixtures.
- **Sources:** Trello import per `appflowy-inventory-10-import-export.md` (verified as a concept); mapping details proposal.
- **Baseline:** [x] `parseTrelloBoard` in `packages/core/src/databases/json-transfer.ts` turns a Trello board JSON into a transfer document.
- **Arabic and RTL:** Arabic card content imports unchanged.

### DBS-309 Excel xlsx import

- **Parent / sub-features:** DBS-170. Children: BLK-212 (spreadsheet paste cousin).
- **What it does:** importing .xlsx files: sheet selection, header detection, typed values.
- **Rules and edge cases:**
  1. Multi-sheet files ask which sheets to import (one database per sheet, proposal).
  2. Header detection per the DBS-170 header heuristics plus the sheet's own table definitions when present (proposal).
  3. Cell values import typed: numbers, dates (with the file's date system, 1900 versus 1904, detected and converted, proposal), booleans, and formula results as values (never formulas, BLK-212 rule 4 pattern, pinned).
  4. Merged cells unmerge per BLK-212 rule 5 (pinned pattern).
  5. Cell comments and formatting do not import (proposal; data only).
- **Data:** none new.
- **API and events:** DBS-170 pipeline.
- **UI:** sheet picker, mapping step.
- **Repo placement:** core importer `packages/core/src/databases/import-xlsx.ts` (new), tests with fixtures covering both date systems (new).
- **Dependencies:** BLK-212, DBS-170.
- **Acceptance:**
  - [ ] Date-system fixtures tested (1900 and 1904).
  - [ ] Sheet selection and typed values tested.
- **Test plan:** fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `import-xlsx.ts` with `apps/web/src/components/databases/DatabaseXlsxPicker.tsx`; covered by `packages/core/tests/database-import-xlsx.test.ts`, `database-import-xlsx-cells.test.ts`, `database-import-xlsx-style.test.ts` and `database-import-xlsx-limits.test.ts`.
- **Arabic and RTL:** Arabic sheets import unchanged; Hijri-formatted cells arrive as text with a warning (the type table notes it, proposal).

### DBS-310 Locale-aware date and number parsing on import

- **Parent / sub-features:** DBS-170. Children: DBS-222 (number parsing rules shared), DBS-224 (date parsing).
- **What it does:** CSV and spreadsheet text like "1.234,56" or "31/12/2026" parses per a chosen locale, explicitly.
- **Rules and edge cases:**
  1. The mapping step includes a locale choice (decimal comma versus point, date order) defaulting to the workspace locale, with a live preview of parsed values (proposal; silent guessing is how dates flip).
  2. Ambiguous dates (01/02/2026) parse per the chosen locale and the preview shows the parsed result for the first 5 rows (proposal).
  3. Unparsable values under the chosen locale import as text with a per-row warning (DBS-174 report), never as a guessed date (proposal).
  4. The same parser serves CSV, xlsx and paste import (one module, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** locale picker with preview.
- **Repo placement:** core `packages/core/src/databases/import-parse.ts` (new), tests with a locale fixture matrix (new).
- **Dependencies:** DBS-170, DBS-174, DBS-222, DBS-224.
- **Acceptance:**
  - [ ] Fixture matrix (decimal styles, date orders, Arabic-Indic digits) passes.
  - [ ] No-guess rule tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `ImportLocale` with `parseImportNumber`, `parseImportDate` and `inferImportType` in `packages/core/src/databases/csv-import.ts:130-171`; covered by `packages/core/tests/database-csv-import.test.ts`.
- **Arabic and RTL:** Arabic-Indic digit input (١٢٣) parses to numbers; the fixture matrix covers it.

### DBS-311 Option and relation creation during import

- **Parent / sub-features:** DBS-170. Children: DBS-260 (relation picker counterpart).
- **What it does:** importing values that do not exist yet: select options and relation targets.
- **Rules and edge cases:**
  1. Select and multi-select: new options create automatically with auto-assigned colors (DBS-013 rules), listed in the import report (proposal).
  2. Relations: values match target rows by the target's title (DBS-100 folding); unmatched values create new rows in the target only when the mapping explicitly enables "create missing" (default off, proposal; accidental row creation at import scale is a mess).
  3. Ambiguous title matches (two target rows with the same title) link to none and list in the report for manual fixing (proposal; never guess between duplicates).
  4. People values match by email, then exact name; unmatched stay as a text fallback property per the mapping's choice (proposal; same philosophy as DBS-308 rule 2).
- **Data:** none new.
- **API and events:** DBS-170 pipeline.
- **UI:** mapping step toggles and the report.
- **Repo placement:** core in the DBS-170 importer; tests (new).
- **Dependencies:** DBS-013, DBS-100, DBS-170, DBS-174, DBS-260.
- **Acceptance:**
  - [ ] Create-missing default-off tested.
  - [ ] Ambiguous-match report tested.
- **Test plan:** unit; fixtures.
- **Sources:** proposal.
- **Baseline:** [~] import creates select options from the values it sees (`csv-import.ts` and `database-import-select-config.test.ts` cover the select case); creating relations during import was not found.
- **Arabic and RTL:** title matching folds Arabic per DBS-100.

### DBS-312 Import mapping memory

- **Parent / sub-features:** DBS-170. Children: none.
- **What it does:** repeated imports from the same source skip re-mapping.
- **Rules and edge cases:**
  1. The last mapping per (database, source signature) is remembered, where the signature is the source kind plus column names (proposal).
  2. A remembered mapping applies only when every mapped property still exists and types still match; otherwise it falls back to the mapping step with the differences highlighted (proposal; stale mappings must not silently mis-file data).
  3. Remembered mappings are per database, visible and clearable in import settings (proposal).
- **Data:** mapping memory records (new migration, number assigned at implementation).
- **API and events:** none.
- **UI:** "mapping remembered" indicator, clear action.
- **Repo placement:** as DBS-170.
- **Dependencies:** DBS-170, DBS-273 (property change interplay).
- **Acceptance:**
  - [ ] Stale-mapping fallback with highlighted differences tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/import-mapping-memory.ts` (`MAPPING_MEMORY_LIMIT`, `RememberedColumn`, `MappingDifferenceReason`) with `apps/web/src/components/databases/DatabaseMappingMemory.tsx`; covered by `packages/core/tests/database-import-mapping-memory.test.ts`.
- **Arabic and RTL:** indicator text localizes.

### DBS-313 Print and PDF export of views

- **Parent / sub-features:** DBS-176 family. Children: BLK-114 (print stylesheet).
- **What it does:** exporting a view as a printable document (PDF via print).
- **Rules and edge cases:**
  1. Print uses the current view: its filter, sort, group and visible columns (DBS-293) exactly as shown (proposal; print what you see).
  2. Grid prints as a table with repeating header rows and the group headers (proposal).
  3. Board prints one section per group with cards as compact rows (proposal); gallery prints as a grid of cards, image and title (proposal).
  4. Row content beyond the first 200 characters per cell truncates with an ellipsis in print (proposal; the full data is in the CSV export, cross-referenced in the print footer).
  5. Page setup: A4 and Letter, margins per BLK-114, RTL page direction when the workspace language is Arabic (LAN family).
- **Data:** none.
- **API and events:** none.
- **UI:** print dialog options.
- **Repo placement:** BLK-114 stylesheet plus view print components (new), visual tests (new).
- **Dependencies:** BLK-114, DBS-176, DBS-200, DBS-201, DBS-203, DBS-293.
- **Acceptance:**
  - [ ] Print-what-you-see test (config applied).
  - [ ] Visual check both directions and both paper sizes.
- **Test plan:** visual print tests.
- **Sources:** proposal.
- **Baseline:** [ ] no print or PDF export of a view: nothing under `apps/web/src/server/handlers/databases` produces a printable document, and the export routes produce CSV, JSON and Markdown only.
- **Arabic and RTL:** RTL page direction tested in the visual matrix.

### DBS-314 Import rollback

- **Parent / sub-features:** DBS-170. Children: DBS-072 (history), DBS-070 (trash).
- **What it does:** an import is one undoable unit.
- **Rules and edge cases:**
  1. Every import run records its created rows, created properties and created options as one history entry (proposal; "undo import" removes exactly those).
  2. Rollback moves created rows to trash (DBS-070) and removes created properties and options, restoring pre-import schema (proposal).
  3. Rollback is available for 7 days after the import (proposal; beyond that the rows are ordinary data and normal tools apply).
  4. A rollback refuses when an imported row was edited after import, listing the edited rows and offering to skip them (proposal; rolling back other people's work is not default behavior).
  5. The import report (DBS-174) links the rollback action while available.
- **Data:** import run records (new migration, number assigned at implementation).
- **API and events:** `db.import.rollback` (proposal).
- **UI:** rollback action on the import report with the refusal dialog.
- **Repo placement:** db repo (new), core orchestration (new), tests (new).
- **Dependencies:** DBS-070, DBS-072, DBS-170, DBS-174.
- **Acceptance:**
  - [ ] Exact-removal rollback tested.
  - [ ] Edited-row refusal and skip tested.
  - [ ] Expiry tested with a fake clock.
- **Test plan:** integration.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/import-rollback.ts` with route `[id]/import/rollback`; covered by `packages/core/tests/database-import-rollback.test.ts` and `apps/web/tests/database-import-rollback-api.test.ts`.
- **Arabic and RTL:** dialogs localize and mirror.
