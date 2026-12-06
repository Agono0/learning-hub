# 03.18 Query execution details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (view concepts), `../research/appflowy-inventory-02-databases-views.md` (view behaviors).

These entries define how a view's filter, sort and group config becomes rows on screen: one pipeline, pagination, live updates, validation and performance. Operator semantics live in 07 and 08 (DBS-100 to DBS-125); sort and group semantics live in 09 (DBS-130 to DBS-148); this file owns execution.

### DBS-270 Query pipeline order

- **Parent / sub-features:** DBS-031 (filters), DBS-040 (views). Children: DBS-271 to DBS-279.
- **What it does:** every view read runs one pipeline: permission filter, then view filter, then search text, then sort, then group, then paginate.
- **Rules and edge cases:**
  1. Stage order is fixed and pinned: (a) permission scope (PRM; rows the viewer cannot read never enter the pipeline), (b) view filter groups (DBS-101), (c) quick-filter search text (DBS-277), (d) sorts (DBS-130 family), (e) grouping (DBS-140 family), (f) pagination (DBS-271). Reordering stages is a spec change, not an implementation choice.
  2. The pipeline runs server-side (or in the local database for offline, 08-sync lane; same code path, proposal).
  3. A stage's output is the next stage's input; no stage re-filters earlier stages' concerns (search never re-applies permission, proposal).
  4. Pipeline steps are pure functions over the row set, unit-tested per stage and composed (proposal; this is what makes the per-stage test plans in this file cheap).
  5. Total counts shown in the UI (group counts, footer aggregations DBS-150) compute at stage (c) output: they reflect filter and search, not pagination (proposal).
- **Data:** none new; the pipeline consumes view config.
- **API and events:** `db.rows.query` (proposal) with the view config id or an inline config.
- **UI:** none directly.
- **Repo placement:** core `packages/core/src/databases/query.ts` (new), db execution in `packages/db/src/repos/rows.ts` (new), tests `packages/core/tests/query.test.ts` (new).
- **Dependencies:** DBS-031, DBS-040, DBS-101, DBS-130, DBS-140, DBS-150, PRM entries.
- **Acceptance:**
  - [ ] Stage order pinned by a test that would fail on reorder.
  - [ ] Counts-at-stage-c tested.
  - [ ] Offline same-path check (coordinate 08 lane).
- **Test plan:** unit per stage; composition tests.
- **Sources:** proposal; grounded on the operator and sort entries.
- **Baseline:** [x] `queryDatabase` in `packages/core/src/databases/query.ts` runs validate, filter, sort, group, window in that order; covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** none.

### DBS-271 Pagination and cursors

- **Parent / sub-features:** DBS-270. Children: none.
- **What it does:** views page stably while data changes under them.
- **Rules and edge cases:**
  1. Cursor pagination keyed on the full sort tuple plus row id (proposal; stable under concurrent inserts and renames, unlike offsets).
  2. Page size 100 rows per fetch for grid, 50 for gallery and board columns (proposal); the client prefetches one page ahead.
  3. A row edited to leave the filter set disappears from open pages without shifting other rows (the row animates out, no reflow jump, proposal).
  4. A row edited to change its sort position moves only when the user re-queries (scroll, refresh, or the DBS-272 refresh pill); live reordering under the caret is forbidden (proposal; stable reading beats live shuffling).
  5. Group pagination: each group pages independently in board and grouped grid (proposal).
- **Data:** cursor = encoded sort tuple + row id (opaque to clients).
- **API and events:** cursor in and out of `db.rows.query`.
- **UI:** animate-out, prefetch, per-group pagers.
- **Repo placement:** as DBS-270; web list components (new).
- **Dependencies:** DBS-130, DBS-140, DBS-270, DBS-272.
- **Acceptance:**
  - [ ] Cursor stability test with concurrent inserts mid-pagination (no duplicates, no skips).
  - [ ] No-live-reorder rule tested.
- **Test plan:** unit; integration with a concurrent-writer fixture.
- **Sources:** proposal.
- **Baseline:** [~] windowed reads take `offset` and `limit` (`queryDatabase` in `packages/core/src/databases/query.ts`) with `DATABASE_LIMITS.queryLimit` of 1000; there is no cursor.
- **Arabic and RTL:** animations direction-neutral; pagers mirror.

### DBS-272 Live view updates

- **Parent / sub-features:** DBS-270. Children: 09-collab-sync-ai lane (transport), DBS-271 rule 4.
- **What it does:** other users' (and automations') changes reach an open view without a manual refresh, without scrambling what the viewer is doing.
- **Rules and edge cases:**
  1. New rows matching the view arrive as a "N new rows" pill at the top; clicking it inserts them in sort position (proposal; the pill pattern keeps scroll position).
  2. Rows that stop matching animate out (DBS-271 rule 3).
  3. Cell edits from others apply in place when the cell is not being edited locally; a locally-edited cell shows a conflict badge on save per the sync lane's rules (09 lane owns conflict resolution, coordinate).
  4. Deletes of visible rows mark the row "deleted" in place until the next page fetch (proposal; a vanishing row under the cursor is a misclick factory).
  5. Update bursts (import, bulk edit) collapse into one pill per second (proposal; no pill spam during DBS-072 bulk operations).
- **Data:** none new.
- **API and events:** row change events from the sync transport (09 lane, `unknown` event names until that lane lands).
- **UI:** new-rows pill, animate-out, deleted marker, conflict badge.
- **Repo placement:** web subscription layer `apps/web/src/components/database/useLiveRows.ts` (new), tests (new).
- **Dependencies:** DBS-072, DBS-270, DBS-271, 09-lane sync entries.
- **Acceptance:**
  - [ ] Pill insertion in sort position tested.
  - [ ] Deleted-marker and burst-collapse tested.
- **Test plan:** UI tests with a fake event stream.
- **Sources:** proposal.
- **Baseline:** [~] a view re-runs `queryDatabase` on every read (`packages/db/src/repos/database-grid.ts`); there is no incremental path, so a live update is a full re-query.
- **Arabic and RTL:** pill text localizes with plural rules (Arabic plural forms, LAN family).

### DBS-273 Filter migration on property changes

- **Parent / sub-features:** DBS-031, DBS-101. Children: DBS-250 (structure lock gates changes).
- **What it does:** when a property is retyped, renamed or deleted, saved filters and sorts referencing it are migrated or flagged.
- **Rules and edge cases:**
  1. Rename: references are by property id, so renames need no migration (pinned, same principle as DBS-118 rule 1).
  2. Retype: clauses whose operator exists for the new type migrate (text contains to select: refused, no operator); unmigratable clauses are dropped from the saved view with a migration notice listing them (proposal; the notice names the view, the property and the dropped clause).
  3. Property delete: clauses on it drop with the same notice; sorts on it fall back to the next sort or default (DBS-130 family fallback rules).
  4. A view left with zero clauses after migration is valid (matches all) and the notice says so (proposal).
  5. Migrations write to the view's history (DBS-072 family) so undo of the property change restores the view config (proposal).
- **Data:** migration records in the view history.
- **API and events:** `view.migrated` event with the dropped-clause list.
- **UI:** migration notice with undo path.
- **Repo placement:** core `packages/core/src/databases/filter-migration.ts` (new), tests with a retype/delete fixture matrix (new).
- **Dependencies:** DBS-031, DBS-072, DBS-101, DBS-130, DBS-250.
- **Acceptance:**
  - [ ] Migration matrix test (each type pair, each operator).
  - [ ] Notice contents and undo tested.
- **Test plan:** unit matrix.
- **Sources:** proposal.
- **Baseline:** [~] a stored clause is re-validated on load and unknown operators are mapped by `canonicalOperator` (`packages/core/src/databases/operators.ts:772`); a property type change does not rewrite the clause's operand.
- **Arabic and RTL:** notices localize.

### DBS-274 Filter error surfaces

- **Parent / sub-features:** DBS-031. Children: DBS-273.
- **What it does:** invalid filter states produce specific, fixable errors, never silent wrong results.
- **Rules and edge cases:**
  1. Error kinds: `missing_property` (deleted), `type_mismatch` (retyped past migration), `invalid_value` (option removed from select), `invalid_date` (unparsable custom date), `permission_lost` (clause references an unreadable relation target, DBS-264 rule 4) (proposal set).
  2. Each error renders inline in the filter bar on the offending clause with a fix action (remove clause, pick new value) (proposal).
  3. A view with clause errors still runs: errored clauses are excluded from matching and marked, so the view shows a superset with a warning, never wrong narrowed results (proposal; fail-open with a banner beats fail-closed confusion; decision recorded).
  4. API queries with invalid clauses fail the whole request with 400 and the clause errors listed (proposal; API is explicit, UI is forgiving).
- **Data:** none new.
- **API and events:** clause error details in API 400 bodies.
- **UI:** inline clause errors, banner.
- **Repo placement:** core validation in `packages/core/src/databases/filters.ts` (new), tests there.
- **Dependencies:** DBS-031, DBS-101, DBS-264, DBS-273.
- **Acceptance:**
  - [ ] Each error kind rendered and fixable in UI tests.
  - [ ] Fail-open banner versus API 400 status split tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] filter errors are typed: `DatabaseError('invalid_filter')` and `('invalid_operator')` in `packages/core/src/databases/operators.ts` with `validateClause`; covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** error text localizes; clause chips mirror.

### DBS-275 Grouping edge cases

- **Parent / sub-features:** DBS-140 family. Children: DBS-271 rule 5.
- **What it does:** the grouping rules that the 09-sorts file left open: empty groups, hidden groups, counts and collapse state.
- **Rules and edge cases:**
  1. Empty groups (no matching rows) show when the group set is enumerable (select options) and the view setting "show empty groups" is on (default off, proposal); computed group sets (date ranges) never show empty groups.
  2. The "no value" group always exists when rows match it, sorts last by default (movable, proposal), and is named "No <property>" localized.
  3. Group counts reflect stage (c) of the pipeline (DBS-270 rule 5): filtered counts, not database totals.
  4. Collapse state is per user per view (local state, BLK-227 rule 1 pattern); "collapse all" and "expand all" actions exist (proposal).
  5. Hidden groups (per-view hidden select options) exclude their rows from the view entirely with a "N rows hidden" footer note (proposal; hidden is a filter, not a visual fold; decision recorded).
- **Data:** view config additions `showEmptyGroups`, `hiddenGroups` (new fields on view config).
- **API and events:** none.
- **UI:** group headers with counts, collapse controls, hidden footer note.
- **Repo placement:** core grouping in `packages/core/src/databases/grouping.ts` (new), tests there.
- **Dependencies:** DBS-140, DBS-141, DBS-270, DBS-271.
- **Acceptance:**
  - [ ] Empty-group setting per group-set kind tested.
  - [ ] Hidden-groups exclusion and footer tested.
  - [ ] Count semantics tested against the pipeline stage.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] grouping edge cases (no-value group, deleted option, multi-value rows appearing in several groups) are handled in `query.ts:178-212`; covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** group headers `dir="auto"`; counts per LAN-006.

### DBS-276 Query performance budgets and indexes

- **Parent / sub-features:** DBS-270. Children: BLK-115 (editor budget philosophy).
- **What it does:** view queries stay fast at scale, and slow paths are known and measured.
- **Rules and edge cases:**
  1. Budget: p95 under 300 ms for a 10,000-row database with 5 filter clauses and 3 sorts on the reference server (proposal; CI runs the fixture).
  2. Indexes: property-type-appropriate indexes on filterable and sortable properties (btree for scalars and dates, gin or equivalent for arrays and text search, proposal; exact index set is implementation detail, the budget is the contract).
  3. Relation chained filters (DBS-264) budget: one hop adds at most 100 ms p95 (proposal); deeper chains are refused (DBS-264 rule 2).
  4. A query exceeding 5 seconds times out with a specific error and a suggestion to narrow filters (proposal).
  5. Full-table scans on databases under 1,000 rows are acceptable and not optimized (proposal; measure first).
- **Data:** none new.
- **API and events:** slow-query log event (internal).
- **UI:** timeout error with the narrow suggestion.
- **Repo placement:** db indexes (new migration, number assigned at implementation), tests in `packages/db/tests/query-perf.test.ts` (new).
- **Dependencies:** DBS-264, DBS-270.
- **Acceptance:**
  - [ ] CI performance fixture meets the budget.
  - [ ] Timeout error tested.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] no performance budget and no index work: `query.ts:4` disclaims pushdown and no test asserts a query time.
- **Arabic and RTL:** none.

### DBS-277 Quick-filter search within a database

- **Parent / sub-features:** DBS-270 stage (c). Children: 04-lane global search.
- **What it does:** the search box inside a database view narrows the current view by text.
- **Rules and edge cases:**
  1. The quick filter matches title and text properties only (proposal; numbers and dates are filter-clause jobs, not search).
  2. Matching uses DBS-100 folding; Arabic and Latin queries both fold per its rules.
  3. The quick filter composes with view filters (AND), and the filter bar shows it as a removable pseudo-clause (proposal; visible state beats hidden narrowing).
  4. It is per-session and unsaved (proposal; saved narrowing is a filter clause).
  5. Result counts update per DBS-270 rule 5.
- **Data:** none.
- **API and events:** passed as the query's `searchText` (stage c input).
- **UI:** search box in the view toolbar; pseudo-clause chip.
- **Repo placement:** core in `packages/core/src/databases/query.ts` (new), web toolbar (new), tests (new).
- **Dependencies:** DBS-100, DBS-270.
- **Acceptance:**
  - [ ] Folding test with Arabic text.
  - [ ] Pseudo-clause AND-composition tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] `queryDatabase` accepts a `search` string up to 4096 characters (`packages/core/src/databases/query.ts:32-130`); no quick-filter UI was found that sets it.
- **Arabic and RTL:** the search box mirrors; matching is folding-correct for Arabic (DBS-100).

### DBS-278 View config validation and repair on load

- **Parent / sub-features:** DBS-040. Children: DBS-273, DBS-274.
- **What it does:** every view config is validated when loaded; repairable problems self-heal, the rest surface.
- **Rules and edge cases:**
  1. On load: unknown property references drop with a migration notice (DBS-273); unknown operators drop their clause (DBS-274 rule 3); unknown view fields from a newer app version are preserved untouched on save (forward compatibility, same principle as BLK-100 rule 2, proposal).
  2. A config that fails schema validation entirely falls back to the default grid view with all rows and shows "view config reset" with the raw config downloadable for support (proposal).
  3. Validation runs in core (shared by web, mobile, API), not per-client (proposal).
  4. Repaired configs are not written back silently: the repair saves with a history entry (DBS-072 family) naming the repairs (proposal).
- **Data:** view config schema version on each view (proposal).
- **API and events:** `view.repaired` event with the repair list.
- **UI:** repair notice; reset notice with the download.
- **Repo placement:** core `packages/core/src/databases/view-config.ts` (new), tests with a corrupted-config fixture set (new).
- **Dependencies:** DBS-040, DBS-072, DBS-273, DBS-274.
- **Acceptance:**
  - [ ] Forward-compatibility preservation tested (unknown fields survive a save).
  - [ ] Full-reset fallback and download tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `validateView` in `packages/core/src/databases/views.ts:65` and the fallback in `packages/core/src/databases/view-config.ts` (a config that cannot be read falls back to the default grid and flags it); covered by `packages/core/tests/database-view-config.test.ts`.
- **Arabic and RTL:** notices localize.

### DBS-279 Query inspection for support

- **Parent / sub-features:** DBS-270. Children: none.
- **What it does:** a way to see what a view query did, for debugging and support.
- **Rules and edge cases:**
  1. "Inspect query" (view menu, structure admins only) shows the pipeline stages with row counts in and out of each stage, plus timing (proposal).
  2. The inspection is computed on demand, not logged per query (proposal; no query logging of user data).
  3. The output copies to clipboard as text for support reports, with row contents excluded (counts and config only, proposal).
- **Data:** none.
- **API and events:** `db.rows.explain` (proposal).
- **UI:** inspection panel.
- **Repo placement:** as DBS-270; UI `apps/web/src/components/database/QueryInspector.tsx` (new).
- **Dependencies:** DBS-252, DBS-270.
- **Acceptance:**
  - [ ] Stage counts match the pipeline definition.
  - [ ] Clipboard output excludes row data (test).
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no query inspection: nothing exposes the filter, sort and group plan of a view for support.
- **Arabic and RTL:** the panel localizes and mirrors.
