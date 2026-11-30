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

Dependency: transfer slice #256 merged as 712855e531ee42e0d8d1089de9c22f164e4819f3. This slice was rebased onto that verified main and retargeted to main, preserving its serializers and registration additions. This slice adds one runtime-neutral `databases/[id]/bulk/route` registration and matching Next shim, with additive core and DB barrel exports. It reuses typed query, page tree, lock, trash/restore and transfer serializers. No migration, new dependency, sync, provider or tracker change is included.

Selection is an explicit snapshot of at most 100 unique row IDs, never a matching-filter wildcard. Table and board checkboxes support current-window selection, Shift range within the mounted response order, Escape and clear-selection. A localized live count includes selected IDs outside the current result window. View, collection and workspace switches clear selection; filter and pagination changes retain IDs and expose the hidden count. Selection is not saved across reload.

Supported actions are shared-cell-editor set/clear, multi-select add/remove, page-operation trash/restore, and selected CSV/Markdown export. Computed cells cannot be edited. Bulk mutations require a preview fingerprint and an explicit second confirmation. Preflight reports each known invalid/locked/missing row separately, commits only permitted rows, and reports affected page counts. All accepted changes in the bounded batch share one transaction. Unexpected storage errors roll back the entire accepted subset. A stale fingerprint requires another preview. Scope is still local partitioning, not multi-user authorization.

The trash panel lists the first 100 trashed rows and supports explicit selection and restore. Page deletion identities, descendants, missing-parent restore behavior and locks remain owned by the existing page operations. There is no automatic 30-day purge. Deleted rows keep typed values and page bodies. Bulk cell clear removes the SQL value entry rather than writing SQL NULL; numeric zero and checkbox false remain real values. Title changes update page metadata only.

Undo tokens are one-use and local to the running server session and database handle. At most 50 actions per collection and 200 globally are retained, with seven-day expiry. Restart or expiry drops undo. UI navigation/reload can also lose its in-memory token list. Undo compares the original post-action page/subtree and cell state, refuses later edits, and reports conflicts instead of overwriting them. Undo of restore also refuses a newly created live descendant that would otherwise be trashed. This is not durable activity history, cross-device undo or a redo stack.

This is a partial DBS-327/404-406/409-411 contract. Deferred work includes whole-grid keyboard navigation and clipboard ranges, full plural-category announcements, filter-dependent clear warnings with view names, drag-to-group, duplicate/move across collections, relation effects, activity history, retry-failed controls, large jobs, cancellation and persistent progress. Batch size is capped at 100, so no background-job threshold is claimed. The shared cell editor appears in an inline panel rather than a finished bulk dialog. Trash is a bounded first window, not paginated inventory.

Verification: five pure planner tests, four DB transaction/undo tests and API/selection/transport tests cover partial refusal, snapshot cap, stale preview, SQL rollback, zero/false/clear, deletion identity and undo conflicts. The committed browser regression runs real components and handlers through a temporary transport adapter: typed set, clear, undo, hidden-selection count, destructive confirmation, trash restore and reload. Its narrow RTL light/dark captures are visually inspected separately. This preview does not prove the Next global shell or native runtime. Exact-head CI and CI screenshot readback remain required before Ready.

## Calendar layout (3f)

WRITES DEPENDENCY: PR #261 (`feat/3-database-bulk`) integrated as 78dab305798415a78fc5a07ca881624fe9b32083; this slice is rebased onto that main before push. Calendar movement and resize call its existing bulk preflight/fingerprint confirmation, atomic write and session undo routes. No bulk implementation is copied here. Tracker files remain unchanged.

Calendar views store only `{ datePropertyId, mode }` in existing JSON view config and use the existing text layout column. There is no migration or new table. Switching to calendar starts with a visible, explicit date-property setup; it never guesses a date property. The supported modes are a six-week month grid and a bounded 30-day agenda. Date-property and mode edits use the same device-local draft, explicit Save and Reset controls as other view settings. Trashing the selected date property clears the pointer and returns to setup.

The viewer chooses an IANA timezone; timed events are bucketed in that zone, while all-day dates stay civil dates. Today uses the viewer's zone. The Gregorian grid can show a secondary Hijri month label when the existing calendar preference selects Hijri. Saturday, Sunday or Monday week starts are a local display control, reset on remount, not the shared CAL-003 workspace preference. Month ranges are continuous bars once per intersecting week; four lanes are visible, with exact hidden counts opening complete day details. The grid scrolls internally on narrow screens. Undated matching rows have a separate tray capped at 100 with the full count.

The read-only POST calendar route validates workspace, saved calendar view, complete temporary config, timezone and a 1-to-62-day half-open window. Filters and search apply to dated and undated rows alike. Events order by start civil day, all-day first, timed instant and locale-aware title. This is a foreground query capped at 50000 source rows and 1000 returned dated events; totals and truncation are explicit. Existing repositories still load the collection into memory. No background or infinite-loading performance claim is made.

Create on day uses the existing row creation route. Move and start/end resize are explicit accessible controls, not pointer dragging. Move keeps viewer-local wall clock and civil range span. Ambiguous or missing local times at DST transitions are refused instead of guessed. End-before-start is refused by the shared date validator. Each edit needs bulk preflight and confirmation; undo is conflict-aware, session-only and subject to the bulk store's expiry/restart limits. No durable calendar edit history is added.

Out of scope: week/day time slots, pointer drag, recurrence, templates, external calendar or ICS overlays, background reminders, shared week-start preferences, and infinite agenda. No migration, dependency, account change, merge or deploy is part of this slice.

Verification so far: core query/date/DST/grid tests, DB persistence tests, read-only API and registry tests, and scoped web types. The isolated Chromium harness uses real components, CSS and handlers with temporary HTTP transport and locale adapters. It exercises setup, create, local draft reload/save, range segments across weeks, filtered overflow day details and undated rows. Narrow RTL light/dark captures were inspected: controls remain within the page, timezone is readable, and the wide calendar scrolls internally. This does not prove full Next-shell or native integration. After #261 integration, the same browser flow also executed undated scheduling, civil-range move, end resize, invalid resize refusal and session undo through the real bulk route. Exact-head CI remains required before Ready.

## Bounded timeline layout (3g)

Dependencies: PR #265 supplies the shared civil-day, IANA-zone and DST-safe date helpers. PR #261 supplies bulk preflight, explicit confirmation, atomic writes and conflict-aware session undo. PR #265 integrated as bc1a8b9378799d86c827f0858e126be2994fa4c7; this branch rebased onto that fresh main before push. Existing additive registry, catalogs, schema typing and barrel exports must survive integration. No migration or tracker edit.

Approved spec rulings: the chronological axis stays fixed left to right in every language, with localized labels and a localized list twin; single dates with no end are milestone diamonds, while ranges are bars; timezone is an explicit viewer-local control, not shared workspace CAL-004 or complete DBS-486 behavior. These rulings settle conflicts between DBS-205 and later timeline detail proposals. No dependency graph or relation storage is introduced.

One chosen date/range property drives placement. Setup is explicit and returns when the property is trashed. View-local date property, day/week/month/quarter scale and Today-marker setting share the existing device-local draft, explicit Save and Reset. The list twin is the default on narrow screens and offers the same row links, date review and undo controls. Chart lanes reuse saved query grouping, including multi-select membership and the last no-value lane. Lanes collapse and scroll internally. Labels and dates localize; chronology does not mirror.

Range intersection, filters, search, undated counts and result limits are evaluated by a read-only scoped POST handler with a Next shim and native registry entry. Foreground limits: 50000 source rows, 1000 dated results, 1096 visible days, first100 undated rows plus total. Source collections are still loaded and sorted in memory; no 60fps, SQL pushdown, incremental update or 2000-bar claim is made. Day/week/month/quarter scales show bounded 14-day, 56-day, 6-month and 24-month windows. Month shifts clamp dates rather than overflow. Zoom preserves the focus date, not an arbitrary pointer position.

Single-date milestones cannot resize. Range movement keeps viewer-local wall clocks and civil span; edge resize keeps the opposite edge. Missing/repeated DST times and invalid ranges refuse. Undated rows can be scheduled with an explicit reviewed date. All writes use existing bulk preflight/fingerprint, confirmation and session undo; no copied write engine or persistent history. A stale selection outside the current result cannot silently overwrite a range as a new single date.

Excluded: start/end property pairs, relation/dependency links, dependency warning claims, pointer drag, arrow-grid navigation, pinch zoom, shared workspace zone/week-start, print/PDF export, background/infinite pan, durable undo and hosted multi-user roles. The existing local page locks and scope remain authoritative. No merge/deploy is included.

Pre-integration verification uses a temporary, unstaged copy of only #265 date helpers to run pure/query/repository/API tests and the isolated real-handler browser preview; this is not proof of the merged final tree. A fresh rebase and full checks remain required. Narrow RTL light/dark chart captures were inspected after fixing wrapped milestone labels: diamonds and range bars are distinct, labels stay on one line, controls remain within the page and chronology stays LTR inside the chart. Full Next/native and exact-head CI remain pending.

3g pre-integration executed evidence: 74 core database tests before the additional period-clamp test (the seven-test timeline file also passed after that addition), 21 DB database tests, 22 web/API/registry tests, full core and DB types, scoped web types, full repository format and lint (0 errors/33 base warnings). The isolated browser flow covers explicit setup, local draft Save/reload, all four scales, zone-boundary inclusion, milestone no-resize refusal, undated scheduling/undo, range move/undo, resize/undo/refusal, group lanes and narrow fixed-LTR chart captures. Final merged-tree counts and CI must be refreshed after #265 integrates.

Final post-integration local evidence: 83 core database tests, 23 DB database tests, 24 web database/API/registry tests; full core and DB types and scoped web types pass. The actual merged calendar helpers are now used, with no temporary dependency files. Both the timeline and preserved calendar isolated real-handler browser flows pass. Full-repository format/lint and exact-head CI are separate final gates.

### Foreground chart subset (3h)

Chart views persist their layout and `chart` config in existing view JSON/text columns. No migration. Bar, ordered line, donut and number use one read-only series with count, sum, average, min or max. Choose properties explicitly. Draft settings stay local until Save view; filters and collection search are reused. Rows are never written by this query.

Approved bounded contract: at most 50,000 source rows and 1,000 distinct groups, refusing excess rather than silently sampling. The plot shows the top 12 groups plus Other. The accessible HTML data table lists every bounded group, including empty numeric cells as a dash distinct from zero. Overflow outside safe finite range refuses the query. Numeric property currency/percent/decimal formatting applies.

Approved rendering contract: native SVG/CSS uses existing theme tokens and stable group-key colors, with labels and the table carrying meaning independently of color. Axes remain left-to-right while labels and controls follow locale. Line accepts date, number and select-option order only, leaves null gaps disconnected and does not connect across groups omitted from the top 12. It has no interpolation or multi-series. Donut refuses negative values and shows an empty ring for all-zero values.

Approved zone contract: date buckets use the explicitly shown viewer-local IANA zone, never a claimed shared reporting zone. Date-only values keep their civil day; weeks begin Monday. Day/week/month/year grouping is supported.

Approved Other contract: count and numeric aggregates are recomputed from unique underlying rows, including average/min/max, never summed from group aggregates. Multi-select rows can appear in multiple ordinary groups; the UI discloses membership double counting. The overall total counts each row once. Expand Other to inspect its members.

This does not claim background/incremental aggregation, 60fps, export drilldown, click-to-filter, stacking, logarithmic scales, previous-period comparisons, formulas, relations or multiple series, nor complete DBS354-359 coverage.

## Bounded list and table presentation

List views share the existing query/filter/sort/group engine and 100-row page.
Title is always shown; choose zero to three inline properties and compact/default
spacing. Group sections collapse locally. Multi-select rows repeat across their
groups; bulk selection remains keyed by unique row ID. Inline editing reuses the
cell PATCH path, validation and page locks, not a separate write engine.

Optional `config.table` stores integer `columnWidths` from60 to600 pixels,
`pinnedPropertyIds` (at most two visible non-title properties), `rowHeight`
(compact/default/tall) and `wrapCells`. The title is always visible. At desktop
width, title and chosen columns pin at logical inline-start in both directions;
narrow screens scroll every column to avoid pins covering the viewport. Rows use
fixed112/160/224pixel heights. Wrap requires tall. Each cell has a bounded,
scrollable editor; full row content is also reachable through its page link.
One pure helper computes10rendered rows, two-row leading overscan and spacer
heights within the100-row query page. This is not SQL pagination, infinite
scrolling, a spreadsheet keyboard model or a frame-rate guarantee.

Optional `config.list` stores `showPropertyIds` (up to three distinct non-title
active properties) and `density`. Legacy configs use defaults without a migration.
Settings are local drafts until Save view; discard restores the saved config.
Duplicates and layout conversions retain independent nested configs. Property
trash removes widths, pins and inline list references. Existing board, calendar,
timeline, chart and transfer paths remain separate. No new routes or dependencies.
