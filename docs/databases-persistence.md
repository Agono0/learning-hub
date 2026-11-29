# Local database persistence, bundle 3b

Partial DBS-001.1/.3/.5, DBS-002.1 and selected basic table/board controls. This is not a complete database product or complete bundle 3. It builds on the merged pure core (#244) and page storage (#242), with the shared pages.ts kind-on-create change applied after merged 2c (#245).

## Storage and page identity

Five additive tables store collections, properties, row/page relationships, cell JSON and view configurations. Migration 047 is provisional until integration order is confirmed. Existing tasks, task boards and notes remain unchanged. A collection and each row reference separate page IDs. Page metadata is authoritative for titles, timestamps and trash; the database adapter does not keep a competing title column. Editing a row title through either API is visible on the other surface.

Row creation and its page/body are one transaction. Invalid values roll back the page and row together. Cell edits check row and ancestor locks before writing, and update the page timestamp. Trash and restore use the page tree's operation-scoped rules, retaining cell values and body content. Properties soft-delete without deleting values. No automatic 30-day purge is implemented.

Property names, ordering, options and view configurations are validated by the pure core. Rename and reorder write only changed properties, not cells. Option IDs remain stable; removing an option still referenced by any row is refused, not silently cleared. Views are independent; duplicate copies configuration without copying rows, and deleting the final view is refused.

## Scope and local sync boundaries

Every request requires an explicit workspace ULID. This is local data partitioning, not user authentication or a multi-user permission system. Cross-workspace and cross-collection row requests fail closed. Database tables stay in ordinary local backups. Incoming merge snapshots skip all five tables, and outgoing cloud snapshots strip them before upload. This local-only boundary deliberately defers the spec's future encrypted database synchronization. No provider, encryption or credential changes are made.

## API and native transport

- GET/POST `/api/databases`
- GET/PATCH `/api/databases/[id]`
- POST `/api/databases/[id]/properties` for add/rename/configure/reorder/trash/restore
- GET/POST `/api/databases/[id]/rows`
- PATCH/DELETE `/api/databases/[id]/rows/[rowId]` for cell edits, restore and trash
- POST `/api/databases/[id]/views` for add/update/duplicate/default/delete/convert

All six route modules are registered in the runtime-neutral hub registry and have matching Next route shims. UI requests use the shared transport seam for web/native. Metadata responses omit rows. Query responses use validated offset windows (default 100, maximum 1000) with total and nextOffset. Storage currently loads the full collection before the pure query runs. These are bounded response windows, not cursor pagination, SQL pushdown, incremental queries, page-body full-text search or proof of the spec's large-data latency targets.

## UI contract and limits

`/databases` provides local workspace/collection creation and selection, row creation, table cell edits, search, 100-row response windows, table/board conversion, separate view tabs, duplicate/rename/delete views and stable links to row pages. The table reduces mounted rows using a fixed-height window. Board groups contain only the current response window. A board does not support dragging cards. Search uses formatted database values and titles, not page bodies.

Text/title, number, checkbox, select and multi-select have basic editors. Date/range input is a validated JSON object, not a finished calendar picker. Select/number configuration and advanced view filters/sorts/visibility/grouping use explicit JSON controls with Save and Reset. These are developer-oriented controls, not a finished visual filter builder. Property rename/trash/restore and configuration are available. API property reorder and default-view changes do not yet have dedicated UI controls. Restoring a trashed row is available through its page or the API, not a database trash panel.

No formula/relation/rollup/file/person properties, calendars, timeline, charts, forms, rich text cells, row peek modal, bulk edits, drag reorder, view icons, shared collaboration or task migration is included. No benchmark, visual polish or complete keyboard-grid contract is claimed without executed evidence. New UI screenshots must be inspected before a visual completion claim.

## Verification evidence

Scoped DB/web types and repository/API/registry tests were run locally. A lightweight preview bundled the real database components with the app CSS and called the real handlers against a throwaway database through a temporary HTTP adapter. Chromium created a workspace, collection and row, added a number property, saved a typed cell and switched table to board. Inspected 390px RTL light/dark table captures and a dark board capture: labels and controls are readable, the page stays 390px wide, and the table scrolls internally. This preview omits the Next layout/global shell and substitutes the shared transport implementation, so it is not a production/native integration pass. The committed browser flow, full layout integration and native export remain exact-head CI gates. No local full Next browser pass is claimed.
