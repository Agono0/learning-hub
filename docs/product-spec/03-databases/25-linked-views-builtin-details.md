# 03.25 Linked views, table conversion and built-in database details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (linked view behaviors, verified where cited). Repo anchors: `apps/web/app/tasks`, `apps/web/app/boards` (verified existing surfaces for the built-in databases), `packages/db/src/repos` (verified dir).

These entries expand DBS-070 (linked views), DBS-090 (convert table to database) and DBS-095 (built-in databases).

### DBS-335 Linked view records

- **Parent / sub-features:** DBS-070, DBS-070.1. Children: BLK-074 (the host block).
- **What it does:** a linked view is a block on a host page plus a view config, bound to a source database.
- **Rules and edge cases:**
  1. The linked view record: `{ blockId, sourceDatabaseId, viewConfig }` (proposal; the view config is a full DBS-040 config owned by the block, not the source).
  2. The linked view never appears in the source database's tabs (DBS-070 acceptance, pinned).
  3. Editing data in a linked view edits the source's rows (one data, many views, DBS-070 summary); structure edits are refused in linked views with a pointer to the source (proposal; schema edits happen at home).
  4. The linked view's config validates and repairs per DBS-278 like any view (proposal).
  5. The linked view respects the viewer's permissions on the source database (DBS-252 matrix; a linked view on a public page of a private database shows nothing and explains, proposal, coordinate 05-lane sharing).
- **Data:** linked view config on the block record.
- **API and events:** standard view events.
- **UI:** the block renders the full view chrome (per DBS-200 family) in a framed container.
- **Repo placement:** core `packages/core/src/databases/linked-view.ts` (new), web block (new), tests (new).
- **Dependencies:** BLK-074, DBS-040, DBS-070, DBS-252, DBS-278.
- **Acceptance:**
  - [ ] No-tab-on-source tested.
  - [ ] Structure-edit refusal with pointer tested.
  - [ ] Permission-respecting render tested.
- **Test plan:** unit; UI.
- **Sources:** linked views per `appflowy-inventory-02-databases-views.md` (verified as a concept); rules proposal.
- **Baseline:** [ ] no linked view records: `db_views` rows in `packages/db/src/migrations/047-databases.ts` belong to one database and nothing binds a view to a host page.
- **Arabic and RTL:** the framed view follows the host page's direction.

### DBS-336 Source-deleted banner and restore

- **Parent / sub-features:** DBS-070, DBS-070.2. Children: DBS-267 (delete semantics).
- **What it does:** when a source database is deleted, every linked view shows the way back.
- **Rules and edge cases:**
  1. The banner offers restore (if the source is in trash, DBS-267) or delete-the-block (DBS-070 acceptance, pinned).
  2. Restoring the source brings all linked views back with their configs intact (DBS-070 acceptance, pinned).
  3. A permanently deleted source leaves the banner with only the delete-block action; the banner names the source by its last known title (proposal).
  4. The banner renders in place of the view, not above a broken one (proposal; no half-rendered grids).
- **Data:** last-known title on the linked view record (proposal).
- **API and events:** trash and restore events per DBS-267.
- **UI:** the banner.
- **Repo placement:** as DBS-335.
- **Dependencies:** DBS-070, DBS-267, DBS-335.
- **Acceptance:**
  - [ ] Restore-intact tested (config diff before and after).
  - [ ] Permanent-delete state tested.
- **Test plan:** UI; integration.
- **Sources:** delete banner per `appflowy-inventory-02-databases-views.md` (verified as a concept); details proposal.
- **Baseline:** [ ] no source-deleted banner: there is no linked view to show it in.
- **Arabic and RTL:** the banner localizes and mirrors.

### DBS-337 Creating linked views

- **Parent / sub-features:** DBS-070, DBS-070.3. Children: BLK-235 (slash menu).
- **What it does:** the two creation paths: slash menu on a page, and the source database's menu.
- **Rules and edge cases:**
  1. Slash menu: "Linked view" opens a database picker (search, recent, DBS-260 pattern) then inserts the block with a default grid view config (proposal).
  2. Database menu: "Create linked view" copies the current view's config as the starting point (proposal; the common case is "this view, on that page").
  3. Creation requires read access to the source (DBS-252); the picker excludes unreadable databases (DBS-260 rule 2 pattern).
  4. The new linked view focuses its title column for immediate filtering or renaming (proposal).
- **Data:** per DBS-335.
- **API and events:** none.
- **UI:** picker, insert flow.
- **Repo placement:** as DBS-335; slash menu registration (BLK-237).
- **Dependencies:** BLK-235, BLK-237, DBS-070, DBS-252, DBS-260, DBS-335.
- **Acceptance:**
  - [ ] Both paths tested; config copy correctness tested.
- **Test plan:** UI.
- **Sources:** creation paths per DBS-070.3 (short entry, authority LANES and parent); details proposal.
- **Baseline:** [ ] no create-linked-view path: the slash menu and the database menu have no such action.
- **Arabic and RTL:** the picker mirrors and localizes.

### DBS-338 Convert in-page table to database

- **Parent / sub-features:** DBS-090, DBS-090.1. Children: BLK-049 (table block), DBS-170 (type inference).
- **What it does:** one action turns a simple table block into a database.
- **Rules and edge cases:**
  1. The header row becomes properties with guessed types (DBS-090 summary, pinned; inference reuses DBS-170's, one implementation, proposal).
  2. The first column becomes the title property (DBS-090 acceptance, pinned).
  3. The new database replaces the table block with a linked view to it (DBS-335; the page keeps showing a grid in place, proposal).
  4. Conversion is one undoable step; the original table is kept in trash for 30 days (DBS-090 acceptance, pinned).
  5. Cells with mixed content in a guessed-typed column convert per the import coercion rules; unconvertible values move to a "Conversion notes" text property with the original text (proposal; nothing lost, per the AppFlowy data-loss lesson cited in DBS-090).
- **Data:** new database per DBS-001; trash record per DBS-267.
- **API and events:** `db.create` from the conversion path.
- **UI:** convert action in the table block menu; post-conversion notice with the notes-property explanation.
- **Repo placement:** core `packages/core/src/databases/convert-table.ts` (new), tests with a mixed-content fixture (new).
- **Dependencies:** BLK-049, DBS-001, DBS-090, DBS-170, DBS-267, DBS-335.
- **Acceptance:**
  - [ ] One-undo tested; trash retention tested.
  - [ ] Mixed-content fixture converts with zero data loss (assertion per cell).
- **Test plan:** unit fixtures; integration.
- **Sources:** conversion per `appflowy-inventory-02-databases-views.md` and the data-loss lesson noted in DBS-090 (verified as cited); notes-property design proposal.
- **Baseline:** [ ] no table-to-database conversion: `packages/core/src/databases/convert.ts` converts a property type, not an in-page table.
- **Arabic and RTL:** Arabic table content converts unchanged.

### DBS-339 Database view to table snapshot (reverse conversion)

- **Parent / sub-features:** DBS-090, DBS-090.2. Children: BLK-049.
- **What it does:** freezing a database view into a simple table block (a snapshot, not a live link).
- **Rules and edge cases:**
  1. The snapshot copies the current view's visible columns and filtered, sorted rows into a table block (proposal; a point-in-time picture for reports).
  2. Cell values serialize as text per the export rules (DBS-176 family; relations as titles, dates formatted, proposal).
  3. The snapshot carries a caption line "snapshot of <view> on <date>" (localized, proposal) with a link to the live view.
  4. Snapshots over 200 rows refuse with a suggestion to export instead (proposal; table blocks are not for bulk data, BLK-049).
- **Data:** the table block; the caption line.
- **API and events:** none.
- **UI:** snapshot action in the view menu.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-049, DBS-090, DBS-176, DBS-270.
- **Acceptance:**
  - [ ] Snapshot content matches the view at capture (fixture).
  - [ ] Size refusal tested.
- **Test plan:** unit fixtures.
- **Sources:** reverse conversion per DBS-090.2 (short entry, authority LANES and parent); details proposal.
- **Baseline:** [ ] no database-to-table snapshot: nothing renders a database as a simple table block.
- **Arabic and RTL:** the caption localizes; table direction per BLK-108.

### DBS-340 Built-in database adapter interface

- **Parent / sub-features:** DBS-095, DBS-095.1. Children: DBS-341, DBS-342.
- **What it does:** the `DatabaseSource` adapter: the database layer reads and writes existing product tables through one interface.
- **Rules and edge cases:**
  1. The adapter contract: list rows (with the DBS-270 pipeline inputs), get row, write property, create row, delete row, list schema (proposal; the pipeline runs unchanged over adapted sources).
  2. System properties: the adapter declares which properties are writable; read-only system properties refuse writes with a coded reason (proposal).
  3. Adapter writes go through the owning service (the tasks service for tasks, the cards service for cards per DBS-095.3), never direct table writes (proposal; business invariants live in the services).
  4. The adapter exposes change events for live view updates (DBS-272, proposal).
  5. Storage stays in the current tables (DBS-095 summary, pinned); the adapter holds no copied data.
- **Data:** none new (adapter maps existing tables).
- **API and events:** adapter events per rule 4.
- **UI:** none.
- **Repo placement:** core `packages/core/src/databases/source.ts` (new), adapters in `packages/db/src/repos/adapters/` (new), tests with a fake source (new).
- **Dependencies:** DBS-095, DBS-270, DBS-272, `packages/db/src/repos` (verified dir).
- **Acceptance:**
  - [ ] Contract test suite runs against the fake source and each real adapter.
- **Test plan:** contract tests.
- **Sources:** adapter design per DBS-095.1 (short entry, authority LANES and parent); contract details proposal.
- **Baseline:** [ ] no `DatabaseSource` adapter interface anywhere in the tree.
- **Arabic and RTL:** none.

### DBS-341 Tasks as a built-in database

- **Parent / sub-features:** DBS-095, DBS-095.2. Children: DBS-340.
- **What it does:** the existing tasks surface (`apps/web/app/tasks`, verified anchor) as a read-write database.
- **Rules and edge cases:**
  1. System properties: title, status (select), due date, assignee (people), priority (select), created and edited stamps (DBS-289) (proposal mapping; the exact field list comes from the tasks schema, `unknown` until mapped at implementation).
  2. Editing in a database view changes the task row and the reverse (DBS-095 acceptance, pinned); the test drives both directions.
  3. Existing task pages keep working during and after, behind a feature flag (DBS-095 acceptance, pinned).
  4. Existing saved task views import into the view format without loss (DBS-095 acceptance, pinned); the migration runs once per saved view with a report (proposal).
  5. Task-specific behavior not expressible as properties (recurrence, if any, `unknown` until the tasks domain is mapped) stays on the task pages; the database shows what the adapter exposes (proposal).
- **Data:** per the tasks tables (existing, verified anchor directory).
- **API and events:** tasks service events.
- **UI:** tasks render in any view type.
- **Repo placement:** `taskViews` and `taskViewKindSchema` in `packages/db/src/repos/tasks.ts`, with `packages/db/src/repos/database-views.ts`. `packages/db/src/repos/adapters/tasks.ts` never existed.
- **Dependencies:** DBS-095, DBS-289, DBS-340, existing tasks surface.
- **Acceptance:**
  - [ ] Both-direction edit test.
  - [ ] Saved-view migration report tested.
  - [ ] Feature flag behavior tested.
- **Test plan:** contract tests; integration.
- **Sources:** per DBS-095.2 (short entry, authority LANES and parent); property mapping `unknown` until implementation.
- **Baseline:** [ ] tasks are not exposed as a database: `apps/web/app/tasks` reads its own tables and no adapter exists.
- **Arabic and RTL:** task content renders per the view rules.

### DBS-342 Decks and cards as built-in databases

- **Parent / sub-features:** DBS-095, DBS-095.3. Children: DBS-340, LRN lane.
- **What it does:** decks and cards (`apps/web/app/decks` surface area, verified anchor) as databases, read-mostly.
- **Rules and edge cases:**
  1. Decks database: title, card count (computed), created stamps; cards database per deck: front, back, due state from the LRN lane (proposal mapping; LRN owns the scheduling fields, coordinate).
  2. Edits go through the cards service (DBS-095.3, pinned); scheduling fields are read-only in database views (proposal; grading is a review action, not a cell edit).
  3. Review actions are not database operations; the board or grid views of cards are for organization and editing content (proposal; the LRN lane's review UI stays the place to review).
- **Data:** per the cards tables and LRN lane.
- **API and events:** cards service events.
- **UI:** card decks in any view type.
- **Repo placement:** the deck and card reads are in `packages/db/src/repos/cards.ts`, with `packages/db/src/repos/deck-daily-goal.ts`, `deck-pause.ts` and `card-versions.ts` alongside. No `packages/db/src/repos/adapters/cards.ts` exists.
- **Dependencies:** DBS-095, DBS-340, LRN entries.
- **Acceptance:**
  - [ ] Read-only scheduling fields refuse writes with the coded reason.
  - [ ] Content edits flow through the service (spy test).
- **Test plan:** contract tests; integration.
- **Sources:** per DBS-095.3 (short entry, authority LANES and parent); details proposal.
- **Baseline:** [ ] decks and cards are not exposed as databases: `apps/web/app/decks` reads its own tables and no adapter exists.
- **Arabic and RTL:** card content renders per the view rules.

### DBS-343 Built-in databases in formulas, rollups and dashboards

- **Parent / sub-features:** DBS-095. Children: DBS-340.
- **What it does:** adapted sources work everywhere a normal database works.
- **Rules and edge cases:**
  1. Formulas over built-in databases read through the adapter (DBS-340) with the same result types (DBS-063 family, proposal).
  2. Relations can target a built-in database (a normal database row links to a task, proposal); the relation picker (DBS-260) searches through the adapter.
  3. Rollups over such relations compute normally (DBS-150 family); performance budgets (DBS-276) apply and the adapter must meet them (proposal).
  4. Dashboard widgets (04 or 14 lane, `unknown` owner) read built-in databases like any source (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** as DBS-340.
- **Dependencies:** DBS-063, DBS-150, DBS-260, DBS-276, DBS-340.
- **Acceptance:**
  - [ ] Formula, relation, rollup over the fake source tested.
- **Test plan:** contract tests.
- **Sources:** proposal; grounded on DBS-095's goal ("every view, formula and dashboard widget works on them", pinned from the short entry).
- **Baseline:** [ ] no built-in database in formulas, rollups or dashboards: without an adapter there is nothing to reference.
- **Arabic and RTL:** none.
