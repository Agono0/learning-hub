# 03.05 Database extras

### DBS-070 [ ] Linked database views on any page

Source: Notion (linked views), AppFlowy (linked views show only on the pages where they are added; a delete banner for databases; verified)
Priority: P1 Effort: M Depends on: DBS-002, BLK-074
Existing code: none
Summary: Any page can show a view of any database. A linked view has its own filters, sorts and layout and is not listed among the source database's tabs. A banner offers restore or delete when the source was deleted.
Acceptance: adding a linked view does not add a tab to the source; deleting the source shows the banner in every linked view; restoring brings all linked views back.
Sub-features:

- [ ] DBS-070.1 Linked view records bound to a host page.
- [ ] DBS-070.2 Source deleted banner and restore.
- [ ] DBS-070.3 "Create linked view" from the slash menu and from the database menu.
- **Baseline:** [ ] no linked views: `db_views` rows in `packages/db/src/migrations/047-databases.ts` belong to one database and nothing binds a view to a host page, so no view can appear on a page outside its database.

### DBS-071 [x] Database locking and permissions

Source: Notion (lock database), AppFlowy (page locking exists; scope for databases unknown)
Priority: P2 Effort: S Depends on: DBS-001
Existing code: none
Summary: Lock the structure (properties and views) while still allowing row edits. Lock all edits for finished archives.
Acceptance: locked structure refuses property add, delete, rename and type change from every path (UI, import, API, plugins).
Sub-features:

- [ ] DBS-071.1 Structure lock.
- [ ] DBS-071.2 Full lock.
- **Baseline:** [x] `packages/core/src/databases/structure-lock.ts` (`DatabaseLockLevel`, `checkStructureChange`, `checkRowEdit`, `assertRowEdit`) with the control at `apps/web/src/components/databases/DatabaseLockControl.tsx` and route `apps/web/src/server/handlers/databases/[id]/lock/route.ts`. Tests `packages/core/tests/database-structure-lock.test.ts` and `apps/web/tests/database-lock-api.test.ts`.

### DBS-072 [~] Database history and undo

Source: Notion (page history). The research states document version history is not database history.
Priority: P2 Effort: L Depends on: DBS-001
Existing code: none
Summary: Per-row change log (who, when, which properties) and database-level undo for bulk operations. Not a full snapshot system.
Acceptance: the last 50 bulk operations can be undone for 7 days; row history lists value changes with old and new values.
Sub-features:

- [ ] DBS-072.1 Row change log table.
- [ ] DBS-072.2 Bulk operation undo records.
- [ ] DBS-072.3 History panel UI.
- **Baseline:** [~] bulk undo exists: `undoToken` and `undo_conflict` in `packages/db/src/repos/database-bulk.ts` and `packages/core/src/databases/bulk-rows.ts`, but the file records that undo is process/session only ("Restart drops undo"), and there is no row change log and no history panel.

### DBS-073 [ ] Automations (rules)

Source: Notion (database automations), Learning HUB
Priority: P3 Effort: L Depends on: DBS-023
Existing code: plugin event bus
Summary: When a trigger fires (row added, property changed, date reached), run a declarative action list.
Acceptance: rules are validated, rate limited (60 runs per minute), and write an audit entry; loops are prevented by a per-run depth limit.
Sub-features:

- [ ] DBS-073.1 Triggers.
- [ ] DBS-073.2 Actions registry.
- [ ] DBS-073.3 Run log and disable-on-error.
- **Baseline:** [ ] no rule engine over database rows: `packages/db/src/automation-engine.ts` and `automation-executors.ts` do not read `db_rows`, and `packages/core/src/databases/button.ts` only names `run_automation` as an action id.

### DBS-074 [ ] Sub-items and dependencies

Source: Notion (sub-items, dependencies)
Priority: P2 Effort: M Depends on: DBS-020
Existing code: tasks have repeat config and planner board
Summary: A built-in self relation pair (parent and sub-items) with optional progress rollup and a blocked-by relation.
Acceptance: sub-items show nested in table and board; a parent's progress rolls up; completing a blocker un-blocks dependents.
Sub-features:

- [ ] DBS-074.1 Parent and sub-item properties.
- [ ] DBS-074.2 Nested display in table.
- [ ] DBS-074.3 Blocked-by relation and warnings.
- **Baseline:** [ ] no parent/sub-item pair and no blocked-by relation: `packages/core/src/databases/relation.ts` is a single generic relation, and nothing in `packages/core/src/databases` names a sub-item, parent or dependency property.

### DBS-090 [ ] Convert in-page table to database

Source: AppFlowy (table to page conversion exists; a data-loss bug was fixed in 0.13.0, verified), Notion (turn into database)
Priority: P2 Effort: S Depends on: BLK-048, DBS-001
Existing code: none
Summary: Turn a simple table into a database: header row becomes properties, types are guessed.
Acceptance: conversion is one undoable step and the original table is kept in trash for 30 days; the first column becomes the title.
Sub-features:

- [ ] DBS-090.1 Conversion with type guessing.
- [ ] DBS-090.2 Reverse: database view to simple table snapshot.
- **Baseline:** [ ] `packages/core/src/databases/convert.ts` converts a property to another type (`planConversion`, `convertProperty`, `undoConversion`), which is DBS-16x, not a table-to-database conversion; no path turns an in-page table into a database.

### DBS-095 [ ] Tasks, cards and decks as built-in databases

Source: Learning HUB
Priority: P1 Effort: L Depends on: DBS-001, DBS-003
Existing code: `apps/web/app/tasks`, `app/boards`, `app/decks`, `app/worklog`
Summary: Expose existing tasks, decks and cards as read-write built-in databases with system properties, so every view, formula and dashboard widget works on them. Storage stays in the current tables; the database layer is an adapter.
Acceptance:

- Existing task pages keep working during and after (feature flag).
- Editing a task in a database view changes the task row, and the reverse.
- Existing saved task views import into the new view format without loss.
  Sub-features:
- [ ] DBS-095.1 Adapter interface (`DatabaseSource`) with a table-backed implementation.
- [ ] DBS-095.2 Tasks adapter and saved view migration.
- [ ] DBS-095.3 Decks and cards adapter (read-mostly, edits through the cards service).
- [ ] DBS-095.4 Worklog adapter.
- **Baseline:** [ ] no adapter: there is no `DatabaseSource` interface anywhere in the tree, and tasks, cards and decks are served by their own pages and repositories rather than as databases.
