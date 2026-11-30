# 65.3 Database repositories: databases, rows, views and import (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from the twelve modules under `packages/db/src/repos/` named in each entry (headers and the bodies cited), `packages/db/src/migrations/{047,055,059}-*.ts` and `packages/db/src/sync.ts` (`SKIP_TABLES`). No entry in the spec describes these modules: folder 03 describes the database product and `50-handlers-as-built/09-database-cells-handler.md` covers one route over `database-grid.ts`, but the storage rules below are stated nowhere. Every database table is device-local in this build, so a database does not sync; the product entries in folder 03 assume it does. Nothing here was executed; every rule was read in code.

### DBR-111 `repos/databases.ts`: the assembled database state and the one mutation path

- **Parent / sub-features:** DBR. Parent DBR-101. Siblings DBR-112 to DBR-122.
- **What it does:** Reads a database as one `DatabaseState` object (properties, rows joined to their pages, cells, views, default view) and writes every change through one function that diffs the state.
- **Rules and edge cases:**
  1. `getStoredDatabase` refuses an id that fails the core `databaseId` check, asserts the workspace exists, and reads the database only inside that workspace. A missing database or a deleted root page is `database_not_found`, not an empty state.
  2. Rows are joined to their pages: a row whose page is missing is `row_page_missing`. A row's title, dates and trash state come from the page, never from a copy in `db_rows`.
  3. Every mutation goes through `mutateStoredDatabase`: one transaction, an editability check first, the change applied to the in-memory state, `validateDatabase` on the result, and an assertion that id, page id and workspace id did not change (`immutable_identity`).
  4. The write is a diff: only changed properties and views are written, a view that disappeared is deleted, a changed default view is written, and a changed title is mirrored into the root page through `updateStoredPage`.
  5. `assertDatabaseEditable` runs the page lock check by calling `patchPage` with an empty patch, so a locked page blocks every database write, not just a title change.
- **Data:** `databases`, `db_properties`, `db_rows`, `db_values`, `db_views`, plus the row and root pages in `workspace_pages`.
- **API and events:** `apps/web/src/server/handlers/databases/route.ts` (`createStoredDatabase`) and `databases/[id]/route.ts` (`getStoredDatabase`) (verified).
- **UI:** `apps/web/app/databases/page.tsx` renders `apps/web/src/components/databases/DatabaseWorkspace.tsx`, whose client is `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `packages/db/src/repos/databases.ts` (257 lines).
- **Dependencies:** DBR-101 (pages), core `@learning-hub/core/databases`.
- **Acceptance:**
  - [ ] Reading a database in another workspace answers `database_not_found`.
  - [ ] A mutation that changes the database id throws `immutable_identity`.
  - [ ] A title change on a database appears on its root page.
  - [ ] A locked root page blocks a property change.
- **Test plan:** `packages/db/tests/databases-repo.test.ts`.
- **Sources:** `repos/databases.ts` (`getStoredDatabase`, `assertDatabaseEditable`, `mutateStoredDatabase` read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** names and values are stored as given; ordering uses `position` strings, which are direction-neutral.

### DBR-112 `repos/database-rows.ts`: rows are pages, cells are rows in `db_values`

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-113.
- **What it does:** Queries a stored view, creates a row, writes one cell, deletes or restores a row, and runs a draft query against an unsaved view configuration.
- **Rules and edge cases:**
  1. Creating a row creates a page first (`kind: 'row'`, child of the database's root page) and then the row that points at it. A row without its page cannot exist.
  2. Empty cells are absent rows in `db_values`, not SQL NULL: the value column is NOT NULL, so a cleared cell is a delete.
  3. A write to the title property goes to the page title and never to `db_values`.
  4. Every cell write first calls `updateStoredPage` with an empty patch, which is what makes the page layer check the row and all its ancestor locks before the value is written.
  5. Deleting or restoring a row is a page trash or restore (`changeStoredPageTree`), so a deleted row is recoverable through the page trash like any page.
  6. `queryStoredDatabaseDraft` applies an unsaved view config and never writes it; a draft preview cannot change the stored view.
- **Data:** `db_rows`, `db_values`, `workspace_pages`.
- **API and events:** `databases/[id]/rows/route.ts` (`createStoredDatabaseRow`) (verified).
- **UI:** `apps/web/src/components/databases/DatabaseWorkspace.tsx` (row create and cell edit) and `DatabaseCalendar.tsx` for reads.
- **Repo placement:** `packages/db/src/repos/database-rows.ts` (146 lines).
- **Dependencies:** DBR-111, DBR-101, core `addRow`, `setCell`, `setRowDeleted`, `queryDatabase`.
- **Acceptance:**
  - [ ] Clearing a cell deletes its `db_values` row.
  - [ ] A title cell write changes the row page title and writes no `db_values` row.
  - [ ] Trashing a row puts its page in the trash.
- **Test plan:** `packages/db/tests/database-rows.test.ts`.
- **Sources:** `repos/database-rows.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** cell values are stored as JSON; text search and sorting rules live in core.

### DBR-113 `repos/database-views.ts`: six view actions, all through the state diff

- **Parent / sub-features:** DBR. Parent DBR-111. Siblings DBR-112 and DBR-114.
- **What it does:** Adds, updates, duplicates, deletes, converts and sets the default view, by delegating the rule to core and the write to `mutateStoredDatabase`.
- **Rules and edge cases:**
  1. The action union is `add`, `update`, `duplicate`, `delete`, `convert`, `default`. There is no rename-only action: a rename is an `update` with a full view object.
  2. A new view is positioned after the last view with the core `between` helper, and its config is seeded per layout: `list` and `table` get presentation defaults, `timeline`, `chart` and `calendar` get their own empty-but-valid config blocks.
  3. `update`, `delete` and `default` assert the view exists (`view_not_found`) before touching state. Core `deleteView` refuses to delete the last view (`last_view`) and, when the default view is deleted, reassigns the default to the first remaining view.
  4. The function returns the whole refreshed database state, not just the view.
- **Data:** `db_views`, `databases.default_view_id`.
- **API and events:** `databases/[id]/views/route.ts` (`changeStoredView`) (verified).
- **UI:** The view switcher inside `apps/web/src/components/databases/DatabaseWorkspace.tsx`.
- **Repo placement:** `packages/db/src/repos/database-views.ts` (93 lines).
- **Dependencies:** DBR-111, core `putView`, `deleteView`, `duplicateView`, `convertView`.
- **Acceptance:**
  - [ ] A new chart view carries a chart config with `chartType` `bar`.
  - [ ] Deleting the only view is refused with `last_view`.
  - [ ] Deleting the default view leaves another view as the default.
- **Test plan:** `packages/db/tests/databases-repo.test.ts` covers the view actions.
- **Sources:** `repos/database-views.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** view names are free text; layout configs carry no direction.

### DBR-114 `repos/database-grid.ts`: multi-cell paste and fill as one undo step

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-115.
- **What it does:** Applies a planned grid write (paste or fill over many cells) and undoes it as one unit.
- **Rules and edge cases:**
  1. One call is one undo step however many cells it touched: the whole plan commits in a single transaction and leaves one receipt (header, DBS-228).
  2. Undo refuses unless every cell still holds the value this call wrote. It never overwrites a later edit.
  3. The plan itself is computed in core (`planGridWrite`); this module only applies and stores it.
- **Data:** `db_rows`, `db_values`, row pages.
- **API and events:** `databases/[id]/cells/route.ts` (`gridWriteStored`) (verified); the route and its dry-run step are in `50-handlers-as-built/09-database-cells-handler.md`.
- **UI:** The grid surface in `apps/web/src/components/databases/DatabaseWorkspace.tsx`; `apps/web/tests/database-grid-ui.test.ts` covers the paste and fill flow.
- **Repo placement:** `packages/db/src/repos/database-grid.ts` (210 lines).
- **Dependencies:** DBR-112 (cells), DBR-111 (the state read), core `planGridWrite`.
- **Acceptance:**
  - [ ] A paste over 10 cells produces one undo receipt.
  - [ ] Undo after editing one of those cells is refused.
- **Test plan:** `apps/web/tests/database-grid-api.test.ts`; no package-level file.
- **Sources:** `repos/database-grid.ts` header (read); exports.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** values are stored as given.

### DBR-115 `repos/database-bulk.ts`: bulk row create, undo and the trash list

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-114.
- **What it does:** Creates many rows from one input, undoes that batch, and lists the database's trash.
- **Rules and edge cases:**
  1. The plan comes from core (`planBulkRows`, `planBulkUndo`); the repo applies it in one transaction and keeps a receipt so undo removes exactly what the batch created.
  2. Every bulk write asserts the database is editable first, so a locked database blocks the batch before any row is written.
  3. The page link index is rebuilt inside the same transaction, because a bulk create adds pages.
- **Data:** `db_rows`, `db_values`, `workspace_pages`, `workspace_page_links`.
- **API and events:** `databases/[id]/bulk/route.ts` (`bulkStoredRows`) (verified).
- **UI:** The bulk actions in `apps/web/src/components/databases/DatabaseWorkspace.tsx`.
- **Repo placement:** `packages/db/src/repos/database-bulk.ts` (163 lines).
- **Dependencies:** DBR-112, DBR-101 (the page trash a deleted row uses), core `planBulkRows` and `planBulkUndo`.
- **Acceptance:**
  - [ ] Undo of a bulk create removes exactly the created rows.
  - [ ] A bulk create on a locked database writes nothing.
- **Test plan:** `packages/db/tests/database-bulk.test.ts`.
- **Sources:** `repos/database-bulk.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** row titles come from the input.

### DBR-116 `repos/database-calendar.ts`: the calendar view query

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-117.
- **What it does:** Answers a calendar window for one stored view, optionally with an unsaved draft config.
- **Rules and edge cases:**
  1. Scope is checked before configuration: the database is read in the caller's workspace first, then the view must exist and have layout `calendar`, otherwise `view_not_found` with the message "Calendar view is unavailable".
  2. A draft config replaces the saved one for the query only; nothing is written.
  3. The query itself is core `queryCalendar`, a read-only bounded foreground query.
- **Data:** reads only.
- **API and events:** `databases/[id]/calendar/route.ts` (`queryStoredCalendar`) (verified).
- **UI:** `apps/web/src/components/databases/DatabaseCalendar.tsx`.
- **Repo placement:** `packages/db/src/repos/database-calendar.ts` (21 lines).
- **Dependencies:** DBR-111, core `queryCalendar`.
- **Acceptance:**
  - [ ] Asking the calendar endpoint for a table view answers `view_not_found`.
- **Test plan:** `packages/db/tests/database-calendar.test.ts`.
- **Sources:** `repos/database-calendar.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** dates are formatted by core with the caller's locale.

### DBR-117 `repos/database-chart.ts`: the chart view query

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-116.
- **What it does:** Answers a chart window for one stored view, optionally with a draft config.
- **Rules and edge cases:**
  1. Same order as the calendar: workspace scope, then view existence, then layout `chart`, then `validateView`, then core `queryChart`.
  2. Read-only; a draft config is never stored.
- **Data:** reads only.
- **API and events:** `databases/[id]/chart/route.ts` (`queryStoredChart`) (verified).
- **UI:** The chart layout inside `apps/web/src/components/databases/DatabaseWorkspace.tsx`.
- **Repo placement:** `packages/db/src/repos/database-chart.ts` (19 lines).
- **Dependencies:** DBR-111, core `queryChart` and `validateView`.
- **Acceptance:**
  - [ ] Asking the chart endpoint for a calendar view answers `view_not_found`.
- **Test plan:** `packages/db/tests/database-chart.test.ts`.
- **Sources:** `repos/database-chart.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** numbers and labels come from core; no direction logic here.

### DBR-118 `repos/database-timeline.ts`: the timeline view query

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-119.
- **What it does:** Answers a timeline window for one stored view, optionally with a draft config.
- **Rules and edge cases:**
  1. Same four steps as the other two view queries, with layout `timeline`.
  2. Read-only, and the header states the order explicitly: scope is validated before the draft configuration is trusted.
- **Data:** reads only.
- **API and events:** `databases/[id]/timeline/route.ts` (`queryStoredTimeline`) (verified).
- **UI:** The timeline layout inside `apps/web/src/components/databases/DatabaseWorkspace.tsx`.
- **Repo placement:** `packages/db/src/repos/database-timeline.ts` (20 lines).
- **Dependencies:** DBR-111, core `queryTimeline`.
- **Acceptance:**
  - [ ] Asking the timeline endpoint for a chart view answers `view_not_found`.
- **Test plan:** `packages/db/tests/database-timeline.test.ts`.
- **Sources:** `repos/database-timeline.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the timeline renders dates and labels from core.

### DBR-119 `repos/database-transfer.ts`: CSV, Markdown and transfer-document import and export

- **Parent / sub-features:** DBR. Parent DBR-111. Siblings DBR-120 to DBR-122.
- **What it does:** Imports a delimited file or a transfer document into a database and exports a database as CSV or Markdown, recording an import run or an export audit row each time.
- **Rules and edge cases:**
  1. An import is one transaction: pages, rows, values, link index, the remembered mapping and the `database_import_runs` row commit together. The run stores `stamp`, the import time its row pages were created with.
  2. The call is a dry run unless a fingerprint is passed: without one it returns `{ committed: false, plan }` and writes nothing. A fingerprint that no longer matches the plan throws `stale_import` with the message "Database or mapping changed. Preview again before importing."
  3. The import plan comes from core (`planDatabaseImport`, `parseDatabaseDelimited`); the repo applies it, and the select options the plan adds are written onto the existing properties in the same transaction.
  4. An export writes one `database_export_audit` row with database, format, row count and time (DBS-177 rule 3).
  5. Imported block ids are kept in the transfer path and re-stamped with the new row page id, because block ids are only unique per page.
  6. Imports made here are not snapshotted into page history: `page-history.ts` names this writer as one of the four that bypasses versioning.
- **Data:** `databases`, `db_rows`, `db_values`, `workspace_pages`, `workspace_page_links`, `database_import_runs`, `database_export_audit`.
- **API and events:** `databases/[id]/import/route.ts`, `databases/[id]/export/route.ts` (verified).
- **UI:** `apps/web/src/components/databases/DatabaseImportNew.tsx` for import, `DatabaseTransferHistory.tsx` for the runs and audits.
- **Repo placement:** `packages/db/src/repos/database-transfer.ts` (324 lines).
- **Dependencies:** DBR-120 (the run row), DBR-121 (the remembered mapping), DBR-101, core `planDatabaseImport` and `parseDatabaseDelimited`.
- **Acceptance:**
  - [ ] An import without a fingerprint writes nothing.
  - [ ] A stale fingerprint throws `stale_import`.
  - [ ] A failed import leaves no rows, no values and no run row.
  - [ ] An export writes exactly one audit row.
  - [ ] Undo of an import removes the rows the run recorded.
- **Test plan:** `packages/db/tests/database-transfer.test.ts`, `database-migration.test.ts`.
- **Sources:** `repos/database-transfer.ts` (`importStoredDatabase`, `exportStoredDatabase` read); header of `page-history.ts`.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** CSV delimiters and encoding are core's concern; the repo stores what the parser produced.

### DBR-120 `repos/database-import-runs.ts`: the run, its undo window and the export audit

- **Parent / sub-features:** DBR. Parent DBR-119. Sibling DBR-121.
- **What it does:** Records an import run, lists runs, rolls one back, and records and lists export audits.
- **Rules and edge cases:**
  1. Undo is offered for 7 days: `rollbackStatus` answers `expired` past that and the call throws `rollback_expired`. A second undo throws `already_rolled_back`.
  2. A run whose rows were edited after the import refuses to roll back unless `skipEdited` is set, and then reports the edited row ids it kept.
  3. When the run created the whole database, rollback trashes the database page instead of deleting rows one by one.
  4. Rollback also removes the select options the import added to existing properties, which is why the run stores `options`.
  5. The run row is written in the same transaction as the import (DBR-119).
- **Data:** `database_import_runs`, `database_export_audit` (both device-local).
- **API and events:** `apps/web/src/server/handlers/databases/[id]/import/rollback/route.ts` (`listImportRuns`, `rollbackImportRun`) and `databases/[id]/export-audit/route.ts` (`listExportAudit`) (verified).
- **UI:** `apps/web/src/components/databases/DatabaseTransferHistory.tsx`.
- **Repo placement:** `packages/db/src/repos/database-import-runs.ts` (184 lines).
- **Dependencies:** DBR-119 (the import that writes the run), DBR-101 (the page trash a database-creating rollback uses).
- **Acceptance:**
  - [ ] Undo on day 8 answers `rollback_expired`.
  - [ ] Undo with one edited row answers `rolledBack: false` and names the row.
  - [ ] Undo of a database-creating import trashes the database.
- **Test plan:** covered through `database-transfer.test.ts` and the import routes; no dedicated file.
- **Sources:** `repos/database-import-runs.ts` (`rollbackImportRun` read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none.

### DBR-121 `repos/database-import-mappings.ts`: remembered column mappings

- **Parent / sub-features:** DBR. Parent DBR-119. Sibling DBR-120.
- **What it does:** Saves, recalls, lists and clears the remembered mapping for a database and source signature.
- **Rules and edge cases:**
  1. The key is `(database_id, signature)`: one remembered mapping per database and set of column names (DBS-312).
  2. The mapping stores the property name and type at save time, so a later property change is detected rather than mis-filing data.
  3. Recall is a pure core function (`recallMapping`); this file only reads, writes and clears.
  4. `MAPPING_MEMORY_LIMIT` in core bounds how many mappings are kept.
- **Data:** `database_import_mappings` (device-local).
- **API and events:** `apps/web/src/server/handlers/databases/[id]/import/mappings/route.ts` (`recallStoredMapping`, `listDatabaseImportMappings`, `clearDatabaseImportMappings`) (verified).
- **UI:** `apps/web/src/components/databases/DatabaseImportNew.tsx`, which offers the remembered mapping before an import.
- **Repo placement:** `packages/db/src/repos/database-import-mappings.ts` (127 lines).
- **Dependencies:** DBR-119, core `recallMapping` and `MAPPING_MEMORY_LIMIT`.
- **Acceptance:**
  - [ ] Saving twice for the same signature leaves one row.
  - [ ] A property renamed after the save makes recall report a mismatch instead of applying the old mapping.
- **Test plan:** no dedicated package test; exercised through the import routes.
- **Sources:** `repos/database-import-mappings.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** column names are matched as strings; Arabic headers work the same way.

### DBR-122 `repos/database-markdown-import.ts`: Markdown files become rows

- **Parent / sub-features:** DBR. Parent DBR-111. Sibling DBR-119.
- **What it does:** Imports a set of Markdown files into a database as row pages in two passes: rows and bodies first, then a link-index rebuild.
- **Rules and edge cases:**
  1. Two passes exist because `[[Name]]` mentions may point at a file imported later in the same batch. The rebuild in pass two resolves them.
  2. The whole import is one import run, so Undo import removes it like any other (DBS-314).
  3. Like the CSV path, it bypasses page history: `page-history.ts` names this writer as one that is not snapshotted.
- **Data:** `db_rows`, `workspace_pages`, `workspace_page_bodies`, `workspace_page_links`, `database_import_runs`.
- **API and events:** `databases/[id]/import/markdown/route.ts` (`importStoredMarkdown`) (verified).
- **UI:** `apps/web/src/components/databases/DatabaseImportNew.tsx`, Markdown path.
- **Repo placement:** `packages/db/src/repos/database-markdown-import.ts` (139 lines).
- **Dependencies:** DBR-119, DBR-120, DBR-101.
- **Acceptance:**
  - [ ] A file that links to a file later in the same batch resolves after the import.
  - [ ] Undo import removes the rows the batch created.
- **Test plan:** `apps/web/tests/database-markdown-api.test.ts` (verified by name in the repo).
- **Sources:** `repos/database-markdown-import.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** file names and titles keep their script; link resolution matches titles exactly.
