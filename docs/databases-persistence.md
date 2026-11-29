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

## Bundle 3c: typed view controls and device-local drafts

Dependency: PR248 merged as 70e8bd87559c291a10f6a51a8174a623245919d2; this slice targets main from that verified base. The new view settings panel replaces raw view JSON with supported filter/operator/operand controls, sort priority buttons, property visibility/order, show-new-properties and grouping. Date operands remain explicit validated date objects, not a calendar picker. Numeric input is Latin-format; Arabic-Indic parsing remains deferred.

Filter edits, sorts and visibility changes create a device-local draft keyed by workspace, database and view. Drafts survive reload, never sync, and use a read-only POST query endpoint that validates the entire temporary view before evaluation. Save is explicit; Reset returns to the current saved config. If a refreshed saved config differs from the draft's base, the local draft remains and a compare notice appears. This is not collaborative live-update subscription or hosted role enforcement. Invalid operand text stays in the control and does not replace the last valid applied clause. Property changes reset operator/operand with a visible note. The UI offers up to three group levels; API/core retain existing bounded validation. No drag operations, filter chips, relative dates or full grid keyboard pattern are claimed.

Fresh views now start from default visible active properties and empty filters/sorts, rather than copying the default view. Duplicate still copies saved configuration. The row table resets its local scroll window on new query results to avoid a blank window after filtering.

3c verification includes an isolated Chromium preview using the actual components, CSS and handlers with temporary HTTP transport and locale-setting adapters. Built a title filter, applied a value producing an empty result, reloaded and recovered the local draft, then Reset restored the row. Inspected narrow RTL light/dark settings captures with no horizontal page overflow. This does not prove Next global-shell/native integration or live hosted permissions. Current exact-head CI must run the committed browser flow.

## Bounded database transfer (3d)

The database screen has a local CSV/TSV mapping and preview flow. It accepts strict UTF-8 (optional BOM), comma/semicolon/tab, optional headers, explicit decimal/date conventions and Arabic-Indic digits. Import only appends into existing writable properties. No existing row is updated. The preview lists invalid cells, whole skipped rows, duplicates and proposed select options before a separate confirmation. Repeating the commit after any database or input change requires a new fingerprint preview.

`POST /api/databases/[id]/import?workspaceId=...` previews without `fingerprint`; supplying that reviewed SHA256 commits one atomic transaction. Row pages, empty block bodies, typed cells and any approved select options land together or roll back together. Locked/deleted ancestors and workspace scope are checked through the existing core. Empty imported row pages introduce no backlink edges. A failure leaves no partial pages or cells. A duplicate key uses strict type-aware normalized values and preserves distinct Arabic letter forms; skip is the default, copy must be selected. Empty keys never match.

This is a bounded foreground tool: 512 KiB UTF-8 source, 5000 data rows, 100 columns, 10000 characters per cell (page titles keep their stricter 4096-character limit). The default 1 MiB JSON body guard remains and may reject escape-heavy source sooner. No background job, cancellation-after-chunk, persistent run history, rollback-after-commit or mapping memory is claimed. No new schema, migration, sync set, economy path or dependency. Invalid typed data is reported and skipped, never guessed into another property.

`GET /api/databases/[id]/export?workspaceId=...&viewId=...&format=csv|markdown&locale=en|ar` uses the **saved** view's columns/filter/sort/group, not local unsaved settings or the screen search box. It exports the complete matching saved view, not just the displayed window, with a foreground cap of 50000 source/output rows. Reads still load the collection in memory. CSV uses BOM, RFC4180 quoting, canonical numbers/dates, option labels and a leading group column. Multi-select labels use `; ` and date ranges use `start / end`; those separators are not an unambiguous full-fidelity format. CSV text beginning with spreadsheet formula characters (including leading whitespace) gets an apostrophe prefix; numeric negatives remain numbers. This safety prefix intentionally changes affected text on a round trip. Markdown escapes pipes/HTML, preserves logical Arabic order and emits one table per group; the UI requires acknowledgement over 12 columns. Shared transport handles downloads for web and native; local skipped-row reports are generated on the device with the same spreadsheet protection.

Partial DBS-170/171/173/174/175/310/311 only. Not JSON/block-tree backup, relation/formula transfer, Notion/xlsx, full50MB/50000-row import, hosted export roles/disable-export/audit, durable import history or undo. The existing note-import pipeline is separate and unchanged. New handler/shim pairs are statically registered for the native hub. New EN/AR keys are namespaced `database.transfer.*`; no tracker changes.

## Bundle 3e: bounded snapshot bulk actions

Dependency: this branch is explicitly stacked on the unmerged transfer slice (#256), targeting feat/3-database-transfer. Retarget main only after that dependency merges, preserving its serializers and registration additions. This slice adds one runtime-neutral `databases/[id]/bulk/route` registration and matching Next shim, with additive core and DB barrel exports. It reuses typed query, page tree, lock, trash/restore and transfer serializers. No migration, new dependency, sync, provider or tracker change is included.

Selection is an explicit snapshot of at most 100 unique row IDs, never a matching-filter wildcard. Table and board checkboxes support current-window selection, Shift range within the mounted response order, Escape and clear-selection. A localized live count includes selected IDs outside the current result window. View, collection and workspace switches clear selection; filter and pagination changes retain IDs and expose the hidden count. Selection is not saved across reload.

Supported actions are shared-cell-editor set/clear, multi-select add/remove, page-operation trash/restore, and selected CSV/Markdown export. Computed cells cannot be edited. Bulk mutations require a preview fingerprint and an explicit second confirmation. Preflight reports each known invalid/locked/missing row separately, commits only permitted rows, and reports affected page counts. All accepted changes in the bounded batch share one transaction. Unexpected storage errors roll back the entire accepted subset. A stale fingerprint requires another preview. Scope is still local partitioning, not multi-user authorization.

The trash panel lists the first 100 trashed rows and supports explicit selection and restore. Page deletion identities, descendants, missing-parent restore behavior and locks remain owned by the existing page operations. There is no automatic 30-day purge. Deleted rows keep typed values and page bodies. Bulk cell clear removes the SQL value entry rather than writing SQL NULL; numeric zero and checkbox false remain real values. Title changes update page metadata only.

Undo tokens are one-use and local to the running server session and database handle. At most 50 actions per collection and 200 globally are retained, with seven-day expiry. Restart or expiry drops undo. UI navigation/reload can also lose its in-memory token list. Undo compares the original post-action page/subtree and cell state, refuses later edits, and reports conflicts instead of overwriting them. Undo of restore also refuses a newly created live descendant that would otherwise be trashed. This is not durable activity history, cross-device undo or a redo stack.

This is a partial DBS-327/404-406/409-411 contract. Deferred work includes whole-grid keyboard navigation and clipboard ranges, full plural-category announcements, filter-dependent clear warnings with view names, drag-to-group, duplicate/move across collections, relation effects, activity history, retry-failed controls, large jobs, cancellation and persistent progress. Batch size is capped at 100, so no background-job threshold is claimed. The shared cell editor appears in an inline panel rather than a finished bulk dialog. Trash is a bounded first window, not paginated inventory.

Verification: five pure planner tests, four DB transaction/undo tests and API/selection/transport tests cover partial refusal, snapshot cap, stale preview, SQL rollback, zero/false/clear, deletion identity and undo conflicts. The committed browser regression runs real components and handlers through a temporary transport adapter: typed set, clear, undo, hidden-selection count, destructive confirmation, trash restore and reload. Its narrow RTL light/dark captures are visually inspected separately. This preview does not prove the Next global shell or native runtime. Exact-head CI and CI screenshot readback remain required before Ready.
