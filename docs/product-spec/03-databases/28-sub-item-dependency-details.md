# 03.28 Sub-items and dependencies expansion (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (sub-item and dependency concepts, verified where cited).

These entries expand DBS-074 (sub-items and dependencies, short entry) and DBS-263 (parent property basics) into the dependency side and the display details. DBS-263 owns the parent property mechanics; this file owns blocked-by semantics, nesting display and parent lifecycle.

### DBS-364 Blocked-by relation semantics

- **Parent / sub-features:** DBS-074. Children: DBS-365, DBS-366.
- **What it does:** a built-in self-relation marking that a row cannot proceed until its blockers complete.
- **Rules and edge cases:**
  1. `blockedBy` is a built-in self-relation property pair (blocked-by and blocking, DBS-261 pairing rules apply) available on databases that enable it in settings (proposal; off by default, opt-in per DBS-074's P2 posture).
  2. The relation is unordered, multi-value and allows any row in the same database as a blocker, including ancestors and descendants (proposal; cycle handling lives in DBS-366, not in pick restrictions).
  3. A blocker counts as resolved when its status property reaches a done-state value (the DBS-066 status groups, pinned); databases without a status property treat a checkbox property named per convention as fallback, else the feature stays disabled with a hint (proposal).
  4. Deleting a blocker row removes it from all blocked-by lists (DBS-267 cleanup, pinned).
  5. Blocking is informational, not enforcement: a blocked row can still be edited and even marked done, with the DBS-366 warning (proposal; matches the spec-wide soft-warning posture).
- **Data:** the relation property per DBS-020 family rules.
- **API and events:** relation changes flow through the standard change events.
- **UI:** the relation picker with the blocked-by label.
- **Repo placement:** core in the databases module (new), web picker (new), tests (new).
- **Dependencies:** DBS-020, DBS-066, DBS-074, DBS-261, DBS-263, DBS-267.
- **Acceptance:**
  - [ ] Done-state resolution per status group tested.
  - [ ] No-status database fallback path tested.
  - [ ] Soft-warning posture test (blocked row can complete with warning).
- **Test plan:** unit; UI.
- **Sources:** dependency concepts per `notion-inventory-01-databases.md` (verified); rules proposal.
- **Baseline:** [ ] no blocked-by relation: `packages/core/src/databases/relation.ts` is one generic relation and nothing names a dependency.
- **Arabic and RTL:** labels localize ("محظور بواسطة" family, final wording at localization).

### DBS-365 Blocked and unblocked status derivation

- **Parent / sub-features:** DBS-364. Children: DBS-369.
- **What it does:** the computed "blocked" badge on rows.
- **Rules and edge cases:**
  1. A row is blocked when at least one blocker is unresolved (proposal; derived, never stored).
  2. The badge shows in table, board, calendar and row page (a small link icon with count, proposal); the tooltip lists unresolved blockers by title.
  3. Completing the last blocker clears badges on dependents within one recompute cycle (DBS-265's dependency graph, pinned).
  4. The badge is filterable and sortable (a derived boolean, exposed to filters as "Is blocked", proposal).
  5. Rows blocking others show a mirror indicator ("blocks 3") with the same tooltip pattern (proposal).
- **Data:** none (derived).
- **API and events:** the derived flag rides the aggregation payload and row payloads (proposal).
- **UI:** badges, tooltips, filter operator.
- **Repo placement:** core derivation (new), web badges (new), tests (new).
- **Dependencies:** DBS-074, DBS-265, DBS-364.
- **Acceptance:**
  - [ ] Derivation timing test (badge clears in one cycle).
  - [ ] Filter and sort on the derived flag tested.
  - [ ] Mirror indicator test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no blocked or unblocked derivation: there is no dependency model.
- **Arabic and RTL:** badges mirror; tooltips localize.

### DBS-366 Dependency warnings and cycle detection

- **Parent / sub-features:** DBS-364. Children: none.
- **What it does:** warnings when dependencies conflict or loop.
- **Rules and edge cases:**
  1. Completing a blocked row shows a non-blocking warning naming the unresolved blockers (proposal; confirm proceeds, cancel returns).
  2. Creating a dependency cycle (A blocked by B, B blocked by A) is allowed but flagged: both rows get a cycle badge and the tooltip names the cycle path (proposal; cycles happen in real projects, flagging beats forbidding).
  3. Cycle detection runs on the dependency graph (DBS-265) at edit time, depth-capped at 100 edges with an "and more" ellipsis (proposal; pinned cap).
  4. A row blocked by itself (directly or through a cycle) is always flagged, never auto-resolved (proposal).
  5. Warnings never block sync, import or API writes (proposal; they are UI-layer, consistent with DBS-364 rule 5).
- **Data:** none.
- **API and events:** none.
- **UI:** warning dialog, cycle badge and tooltip.
- **Repo placement:** core cycle detection (new), web warnings (new), tests (new).
- **Dependencies:** DBS-074, DBS-265, DBS-364, DBS-365.
- **Acceptance:**
  - [ ] Cycle flag test including the self-loop.
  - [ ] Depth cap test.
  - [ ] Non-blocking posture test on API writes.
- **Test plan:** unit graph tests; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no dependency warnings or cycle detection over relations: `packages/core/src/databases/formula/deps.ts` guards formula references only.
- **Arabic and RTL:** warning text localizes and mirrors.

### DBS-367 Sub-item nesting display in table view

- **Parent / sub-features:** DBS-074, DBS-263. Children: DBS-368.
- **What it does:** table rows nest under their parents.
- **Rules and edge cases:**
  1. A `showSubItems: boolean` view setting toggles nesting (proposal; default on for new views when the database has the parent property).
  2. Nested rendering: children indent one level (16 px per level, max 5 visible levels, deeper ones flatten with a "+N deeper" affordance, proposal; pinned constants).
  3. Sort and filter apply within each nesting level (children sort among siblings, proposal; pinned, matching DBS-140's per-group sorting philosophy).
  4. A filter that hides a parent but matches a child renders the child with a breadcrumb of hidden ancestors (proposal; the DBS-339 family breadcrumb pattern).
  5. Expanding and collapsing parents is view-local UI state, not row data, and does not sync (proposal; the opposite of BLK-313's document-collapse rule, deliberate).
- **Data:** the view setting in view config; expansion state ephemeral.
- **API and events:** none.
- **UI:** indent guides, expand chevrons, breadcrumb affordance.
- **Repo placement:** web table view (new), tests (new).
- **Dependencies:** DBS-003, DBS-074, DBS-140, DBS-263, DBS-339, BLK-313.
- **Acceptance:**
  - [ ] Per-level sorting test.
  - [ ] Hidden-parent breadcrumb test.
  - [ ] Depth cap and "+N deeper" test.
- **Test plan:** UI tests.
- **Sources:** nested display per `notion-inventory-01-databases.md` (verified as concept); rules proposal.
- **Baseline:** [ ] no sub-item nesting in the table: `apps/web/src/components/databases/DatabaseTable.tsx` renders a flat list of rows.
- **Arabic and RTL:** indentation mirrors to the right in RTL.

### DBS-368 Sub-item display in board and calendar views

- **Parent / sub-features:** DBS-367. Children: DBS-296, DBS-298 (board and calendar lanes).
- **What it does:** how sub-items appear on board cards and calendar cells.
- **Rules and edge cases:**
  1. Board: cards show a sub-item count chip ("2/5 sub-items") when the parent property exists; clicking expands an inline list of child titles with status dots (proposal).
  2. Sub-items do not render as separate board cards when a parent exists in the same grouping column (proposal; avoids double representation). They render separately only when grouped into a different column than the parent.
  3. Calendar: only rows matching the date property render (DBS-298 rules, pinned); sub-item status never moves a parent's date (proposal).
  4. The progress chip reflects the DBS-369 rollup when enabled (proposal).
  5. Dragging a sub-item card between board columns moves only that row (proposal; no implicit family moves).
- **Data:** none.
- **API and events:** none.
- **UI:** card chips, inline child lists.
- **Repo placement:** web board and calendar views (new), tests (new).
- **Dependencies:** DBS-074, DBS-263, DBS-296, DBS-298, DBS-369.
- **Acceptance:**
  - [ ] Double-representation avoidance test.
  - [ ] Inline child list test.
  - [ ] Single-row drag test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no sub-item display in board or calendar: there is no sub-item model.
- **Arabic and RTL:** chips and lists mirror.

### DBS-369 Parent progress rollup

- **Parent / sub-features:** DBS-074, DBS-365. Children: DBS-150 to DBS-162 (aggregation semantics).
- **What it does:** a parent's progress derived from its sub-items.
- **Rules and edge cases:**
  1. An optional `progressRollup: 'percent-done' | 'average' | 'none'` setting on the parent property (proposal; percent-done counts sub-items in done status groups, average averages their numeric progress property when one exists).
  2. The rollup is recursive: a parent of parents aggregates its whole subtree (proposal; depth-capped at the DBS-366 family 100-edge cap).
  3. Display: a progress bar in the parent's title cell (table) and card chip (board), tooltip with the exact counts ("3 of 5 done", proposal).
  4. Empty subtrees (a parent with no sub-items) show no bar, not 0 percent (proposal; DBS-357 rule 4's dash-not-zero cousin).
  5. Circular sub-item chains (a row its own ancestor) are structurally impossible: reparenting that would create a cycle is refused (DBS-371, pinned there).
- **Data:** the setting on the property.
- **API and events:** the rollup rides the aggregation payload.
- **UI:** progress bars, chips, tooltips.
- **Repo placement:** core rollup (new), web display (new), tests (new).
- **Dependencies:** DBS-066, DBS-074, DBS-150, DBS-263, DBS-364, DBS-371.
- **Acceptance:**
  - [ ] Recursive rollup test over a 3-level tree.
  - [ ] Empty-subtree no-bar test.
  - [ ] Mode switching test (percent-done versus average).
- **Test plan:** unit; UI.
- **Sources:** progress rollup per `notion-inventory-01-databases.md` (verified as concept); rules proposal.
- **Baseline:** [ ] no parent progress rollup: rollups aggregate over a relation, not over children of a parent.
- **Arabic and RTL:** bars mirror direction in RTL.

### DBS-370 Sub-item creation paths

- **Parent / sub-features:** DBS-074, DBS-263. Children: DBS-367.
- **What it does:** every way a sub-item comes into existence.
- **Rules and edge cases:**
  1. Paths: the "+ New sub-item" button on a parent row, indenting an existing row (drag or row menu), the row page sub-items section (DBS-346 family), duplication of a parent (children duplicate per DBS-078 rule family) and import (proposal; each path sets only the parent property, no side effects).
  2. Creation inside a filtered view inherits the filter's forced values like any new row (DBS-223 family, pinned) plus the parent property.
  3. The new sub-item opens in the DBS-340 quick-add row or the row page per the same rules as any new row (proposal; no special editor).
  4. Creating a sub-item under a row in a different database is impossible by construction (self-relation, DBS-263, pinned).
  5. Sub-item creation respects row-level permissions; a read-only parent refuses new sub-items with the locked hint (DBS-191 family, proposal).
- **Data:** none.
- **API and events:** standard row creation events.
- **UI:** buttons, menus, drag affordance.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-074, DBS-078, DBS-191, DBS-223, DBS-263, DBS-340, DBS-346.
- **Acceptance:**
  - [ ] Each creation path tested.
  - [ ] Filtered-view inheritance test.
  - [ ] Permission refusal test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no sub-item creation path: there is no parent property to create against.
- **Arabic and RTL:** affordances mirror.

### DBS-371 Moving sub-items between parents

- **Parent / sub-features:** DBS-370. Children: DBS-369 (cycle refusal).
- **What it does:** reparenting a row, by drag, menu or edit.
- **Rules and edge cases:**
  1. Reparenting sets the parent property; the row keeps its id, history and other property values (proposal; move is cheap, not copy-delete).
  2. Cycle refusal: moving a row under its own descendant is refused with a naming explanation (proposal; the only hard block in the sub-item system).
  3. Drag-reparenting in the table drops onto a parent row; dropping between rows at an indent level sets that level's parent (proposal; the drop indicator shows which).
  4. Reparenting into a collapsed or filtered-out parent succeeds and shows the breadcrumb affordance (DBS-367 rule 4, pinned).
  5. Undo restores the previous parent (one undo step, proposal).
- **Data:** none.
- **API and events:** standard property change events.
- **UI:** drop indicators, the refusal message.
- **Repo placement:** web (new), core validation (new), tests (new).
- **Dependencies:** DBS-074, DBS-263, DBS-367, DBS-369.
- **Acceptance:**
  - [ ] Cycle refusal test with a naming message.
  - [ ] Identity preservation test (id and history unchanged).
  - [ ] Undo test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no moving sub-items between parents: there is no sub-item model.
- **Arabic and RTL:** indicators mirror.

### DBS-372 Deleting parents with sub-items

- **Parent / sub-features:** DBS-074. Children: DBS-267 (relation cleanup cousin), DBS-226 (trash).
- **What it does:** what happens to children when a parent goes to trash.
- **Rules and edge cases:**
  1. Deleting a parent moves the parent only; sub-items lose the parent value and become top-level rows (proposal; the delete dialog states the count: "3 sub-items will move to top level").
  2. The dialog offers a second choice: delete the subtree (parent and all descendants, proposal; each lands in trash, restorable per DBS-226).
  3. Restoring a parent restores its sub-item links only if the children were not separately modified since deletion (proposal; otherwise they stay top-level, documented in the restore notice).
  4. Blocked-by relations to a deleted row clean up per DBS-364 rule 4 (pinned).
  5. Bulk delete applies the same rules per parent, with a combined count in one dialog (proposal).
- **Data:** none.
- **API and events:** trash events.
- **UI:** the delete dialog variants.
- **Repo placement:** web dialog (new), core rules (new), tests (new).
- **Dependencies:** DBS-074, DBS-226, DBS-267, DBS-364.
- **Acceptance:**
  - [ ] Both dialog choices tested.
  - [ ] Restore semantics test including the modified-child case.
  - [ ] Bulk count accuracy test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no parent deletion rules for sub-items: there is no sub-item model.
- **Arabic and RTL:** dialog text localizes and mirrors.

### DBS-373 Sub-item and dependency performance

- **Parent / sub-features:** DBS-074. Children: DBS-181, DBS-269 (fan-out cousin).
- **What it does:** deep trees and long dependency chains stay fast.
- **Rules and edge cases:**
  1. Nested table rendering virtualizes per BLK-287's windowing rules (pinned); expansion state never forces a full tree render.
  2. The progress rollup (DBS-369) and blocked badges (DBS-365) compute through the DBS-265 dependency graph incrementally; editing one leaf never recomputes the whole database (proposal).
  3. Budget: badge and rollup recompute under 50 ms for a 10,000-row tree of depth 10 (proposal; CI-measured per BLK-115's philosophy).
  4. Cycle checks (DBS-366) memoize per edit session (proposal).
  5. Fan-out: a parent with over 1,000 direct sub-items paginates the inline child lists (DBS-368 rule 1) with a "show more" (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the "show more" affordance.
- **Repo placement:** core computation (new), web rendering (new), performance tests (new).
- **Dependencies:** BLK-115, BLK-287, DBS-074, DBS-181, DBS-265, DBS-269, DBS-365, DBS-366, DBS-369.
- **Acceptance:**
  - [ ] CI budget test on the 10,000-row fixture.
  - [ ] Incremental recompute test (leaf edit, measured).
  - [ ] Pagination test at 1,001 children.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] no sub-item performance budget: there is no sub-item model.
- **Arabic and RTL:** none.
