# 03.01 Database core

A database is a user-defined collection: rows with typed properties, shown through views. It generalizes what the repo has today (fixed-schema tasks, boards bound to tasks, see `../01-existing-baseline.md`) and becomes the foundation for reading lists, flashcard sources, habit trackers, project plans and the dashboards in `../06-page-designer/`.

Research labels (verified, proposal, unknown) refer to `../research/appflowy-inventory-02-databases-views.md` and its delta chunks. Those files cite AppFlowy's public guides and docs only. Their "Proposed test" items are not observed behavior. Learning HUB acceptance criteria are our own requirements.

Existing tasks stay as they are. A later step (DBS-095) exposes tasks as a built-in database so views and formulas work on them without a second storage system.

### DBS-001 [x] Database, property and row model

Source: Notion (databases), AppFlowy (Database with Fields and Rows; each field has a type and a type option; a row is a set of cells; verified as documented architecture), Obsidian (Bases over note properties)
Priority: P0 Effort: L Depends on: BLK-001
Existing code: none. `packages/core/src/boards` and `tasks` are task-specific.
Summary: `Database { id, title, icon, properties[], defaultViewId }`. A row is a page (PGS) whose properties live in `row_values`. Every property has a stable id, so renaming a property never breaks views, filters or formulas.
Data model:

- `databases(id, page_id, title, icon, created_at)`.
- `db_properties(id, database_id, name, type, config JSON, position, deleted_at)`. `config` holds the type option (select options, number format, date format, relation target).
- `db_rows(id, database_id, page_id, position, created_at, updated_at, created_by)`. The row's page body is a block tree (BLK-001).
- `db_values(row_id, property_id, value JSON)` with primary key `(row_id, property_id)`. Value shape per type is in `02-property-types.md`. Computed types (formula, rollup, created time, last edited time) are not stored, they are derived.
- Migration 043. Added to the encrypted sync set.
  UX: a database opens as a page with view tabs. Adding a property adds a column in every view that has "show new properties" on.
  Acceptance:
- Adding a property creates no row writes (absence of a value means empty).
- Deleting a property soft-deletes it for 30 days and restoring brings back its values.
- Renaming a property changes only `db_properties.name`.
- A database with 10,000 rows and 20 properties opens its first screen in under 300 ms (windowed reads).
  Sub-features:
- [ ] DBS-001.1 Schema, migration, repository (create, read, rename, reorder, delete properties and rows).
- [ ] DBS-001.2 Core types and validators in `packages/core/src/databases/`.
- [ ] DBS-001.3 Row is a page: creating a row creates its page, deleting moves it to trash (PGS area), restoring brings back values and content.
- [ ] DBS-001.4 Property id stability tests (rename, reorder, delete, restore).
- [ ] DBS-001.5 Windowed row loading API (`getRows(viewQuery, { cursor, limit })`).
- **Baseline:** [x] the tables exist: `databases`, `db_properties`, `db_rows`, `db_values`, `db_views` in `packages/db/src/migrations/047-databases.ts`, and `db_rows.page_id` makes every row a page. Repository `packages/db/src/repos/databases.ts`, value model `packages/core/src/databases/types.ts`. Tests `packages/db/tests/database-migration.test.ts` and `packages/core/tests/database-properties.test.ts`.

### DBS-002 [x] Views are separate from data

Source: Notion (views), AppFlowy (many views share one database; per-view layout, properties, filters, sorts, groups; layouts convertible; view tabs reorderable with custom icons; verified)
Priority: P0 Effort: M Depends on: DBS-001
Existing code: `apps/web/src/lib/board-views.ts`, `components/tasks/SaveViewBar.tsx` (saved task views, a pattern to generalize)
Summary: A view stores how to look at a database: layout, visible properties and their order and widths, filters, sorts, grouping, layout options. Two views of one database never affect each other.
Data model: `db_views(id, database_id, name, icon, layout, config JSON, position, deleted_at)`. `config` is a versioned document validated per layout (see BLK-005 approach).
UX: tabs above the database; "+" adds a view; right-click renames, duplicates, deletes; drag reorders; changing layout keeps compatible settings (filters and sorts survive, grouping survives between board and table).
Acceptance:

- A filter on view A does not change view B.
- Duplicating a view copies config, not rows.
- Converting grid to board keeps filters and sorts, and asks for a grouping property if none is set.
- Deleting the last view is refused.
  Sub-features:
- [ ] DBS-002.1 View schema and repository.
- [ ] DBS-002.2 View tabs UI with add, rename, duplicate, reorder, delete, icon.
- [ ] DBS-002.3 Layout conversion rules and tests.
- [ ] DBS-002.4 Per-user local view state (scroll position, collapsed groups) separate from shared config.
- **Baseline:** [x] view config is data, not schema: `db_views` in `packages/db/src/migrations/047-databases.ts`, `packages/core/src/databases/views.ts` and `view-config.ts`, repository `packages/db/src/repos/database-views.ts`, tabs and the add/rename/delete controls in `apps/web/src/components/databases/DatabaseWorkspace.tsx` and `DatabaseViewSettings.tsx`. Tests `packages/core/tests/database-views.test.ts` and `database-view-config.test.ts`.

### DBS-003 [~] Query engine

Source: Notion (filter, sort, group), AppFlowy (filters with AND/OR, sorts, groups, incremental sort for speed, verified)
Priority: P0 Effort: L Depends on: DBS-001, DBS-002
Existing code: `packages/core/src/boards` has rule chips for task filters.
Summary: One pure function turns `(rows, properties, viewConfig)` into an ordered, grouped, filtered result. It runs in core, is used by the UI and by the server handlers, and powers both table and board and the page designer's widgets.
Data model: `ViewQuery { filter: FilterGroup, sorts: Sort[], group?: GroupSpec, limit?, search? }`. `FilterGroup = { op: 'and' | 'or', items: (Filter | FilterGroup)[] }`.
UX: invisible, but changes feel instant: editing one cell re-sorts that row only.
Acceptance:

- 100,000 rows with 3 filters and 2 sorts query in under 150 ms on the reference laptop (indexes on the SQLite side for simple filters, in-memory for computed ones).
- Editing one cell updates the visible result incrementally without a full re-sort (benchmark test).
- Sorting is stable and locale-aware (Arabic and accented text sort by locale, not by code unit).
- A row edited in a sorted view does not jump to the end (stays at its computed position, reported as a bug in a similar product's changelog, verified in the research).
  Sub-features:
- [ ] DBS-003.1 Filter evaluator per property type.
- [ ] DBS-003.2 Multi-level sort with stable tie-break by row position.
- [ ] DBS-003.3 Grouping with derived group keys.
- [ ] DBS-003.4 SQL pushdown for simple filters and sorts, with a test that SQL and in-memory results agree on random data.
- [ ] DBS-003.5 Incremental update path and benchmark.
- [ ] DBS-003.6 Full-text search inside a database over titles, formatted values and row page text.
- **Baseline:** [~] `queryDatabase` in `packages/core/src/databases/query.ts` filters, sorts, groups and windows in memory using `filters.ts`, `sort.ts` and `grid-groups.ts`; tests `packages/core/tests/database-query.test.ts`. The file states it does not claim SQL pushdown or incremental work, so DBS-003.4 and DBS-003.5 are not built.

### DBS-004 [ ] Row detail page

Source: Notion (open as page), AppFlowy (each row is a page; properties on top, free content below; mention, favorite and share like any page; verified)
Priority: P1 Effort: M Depends on: DBS-001, BLK-001
Existing code: none
Summary: Opening a row shows a side peek or a full page with a properties panel and the row's block editor. Properties can be hidden when empty or all at once.
UX: modes: side peek (default), center modal, full page, chosen per database. `Esc` closes, arrows move to the previous or next row of the current view.
Acceptance:

- Peek, modal and full page show the same data and edits sync instantly.
- "Hide when empty" hides a blank property and shows it again when a value is added.
- Previous and next follow the current view's order and filters.
  Sub-features:
- [ ] DBS-004.1 Peek, modal and page modes.
- [ ] DBS-004.2 Property panel with hide-empty and hide-all.
- [ ] DBS-004.3 Row cover image (upload, URL, built-in gallery).
- [ ] DBS-004.4 Previous and next navigation.
- [ ] DBS-004.5 Row comments (COL area).
- **Baseline:** [ ] no row peek, modal or row page exists: `apps/web/src/components/databases/DatabaseCellEditor.tsx` edits cells in place, and there is no row route under `apps/web/app/databases` beyond the workspace page. Rows carry a page id in the schema but nothing opens it from a database.

### DBS-005 [ ] Database templates and new-row templates

Source: Notion (database templates, repeating templates), AppFlowy (template gallery with category pages, "use this template" copies; verified for the web gallery, import and export ZIP format is only a 2022 design document and is not claimed as shipped)
Priority: P2 Effort: M Depends on: DBS-001, PGS templates
Existing code: none
Summary: A database can hold row templates (default values plus a page body). A "New" button can create from a template. Templates can repeat (daily, weekly) for habit and journal databases.
Data model: `db_row_templates(id, database_id, name, values JSON, body_page_id, repeat JSON?)`.
Acceptance:

- Creating from a template fills values and copies the body with new ids.
- A daily template creates one row per day even if the app was closed for a week (backfill is optional and off by default, setting per template).
  Sub-features:
- [ ] DBS-005.1 Template CRUD and picker on the New button.
- [ ] DBS-005.2 Repeat schedule and creation job.
- [ ] DBS-005.3 Set a default template per view.
- **Baseline:** [ ] no row templates: there is no `db_row_templates` table in `packages/db/src/migrations/047-databases.ts` and no template code in `packages/core/src/databases`. Page templates are a different feature (`packages/db/src/migrations/160-page-templates.ts`).

### DBS-006 [x] Database limits and safety

Source: general engineering
Priority: P1 Effort: S Depends on: DBS-001
Existing code: `packages/db/src/limits.ts`
Summary: Caps that stop runaway data: 100 properties per database, 200,000 rows, 50 views, 1,000 select options per property, 100 KB per text value.
Acceptance: each cap returns a typed error with a clear user message; a test per cap.
Sub-features:

- [ ] DBS-006.1 Limits constants and enforcement.
- [ ] DBS-006.2 Messages and "archive old rows" suggestion.
- **Baseline:** [x] `DATABASE_LIMITS` in `packages/core/src/databases/types.ts:7` holds every cap this entry names (100 properties, 200000 rows, 50 views, 1000 options, 100000 text bytes) and it is enforced in `properties.ts`, `views.ts`, `filters.ts`, `relation.ts`, `integrity.ts` and `csv-import.ts`; tests `packages/core/tests/database-integrity-caps.test.ts` and `database-select-option-cap.test.ts`.

### DBS-007 [x] Import and export of databases

Source: Notion (CSV import and export), Obsidian (Bases are files over properties), AppFlowy (export formats exist, details in the import/export chunk)
Priority: P1 Effort: M Depends on: DBS-001
Existing code: none
Summary: Import CSV, TSV and JSON with a mapping step (column to property, type guess). Export CSV and JSON including relations by row title and id.
Acceptance:

- Importing a 50,000 row CSV completes with a progress bar and can be cancelled, leaving no partial database.
- Type guessing proposes number, date, checkbox, select and URL, and never silently drops a value that fails to parse (it goes to a text property or a report).
- Export then import returns the same data for supported types.
- Arabic text and right-to-left content survive UTF-8 with and without BOM.
  Sub-features:
- [ ] DBS-007.1 CSV and TSV parser with quoted newlines and encoding detection.
- [ ] DBS-007.2 Mapping UI with type guesses and preview of the first 20 rows.
- [ ] DBS-007.3 Export with relation handling.
- [ ] DBS-007.4 Import from the Notion export format (CSV plus Markdown folders), COL area for details.

## Research input

`../research/notion-inventory-01-databases.md` (Notion databases, views, properties, relations, API) is the detailed source for the DBS area. Its unknowns 1 and 4 stay open: who may move a data source between pages, and how relation and formula properties group. They are not requirements until decided in an ADR with a test.

`../research/anytype-inventory-01-objects-types-properties.md` and `../research/anytype-inventory-02-queries-collections-views-graph.md` (Anytype objects, types, properties, collections, queries, views) are additional input for DBS-001 to DBS-049: a type-first model where every page is an object with a type and typed properties. Equivalence with older Relations and Sets is inferred only.
- **Baseline:** [x] import and export are built: `csv-import.ts`, `csv-export.ts`, `json-transfer.ts`, `import-notion.ts`, `import-xlsx.ts`, `markdown-export.ts`, `import-staging.ts`, `import-report.ts` and `import-rollback.ts` in `packages/core/src/databases`, with routes under `apps/web/src/server/handlers/databases/[id]/import` and `/export`. Tests `packages/core/tests/database-csv-import.test.ts`, `database-import-xlsx.test.ts`, `database-import-notion.test.ts`, `database-json-transfer.test.ts`.
