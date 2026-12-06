# 03.24 Grid interaction details (full template entries)

**Status:** reachable - `packages/core/src/design-tokens.ts` exists and the import graph reaches it; `packages/core/tests/design-tokens-harness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (grid concepts), `../research/appflowy-inventory-02-databases-views.md` (grid behaviors, verified where cited).

These entries own grid-specific interactions on top of DBS-200 (table view layout) and the cell editors (DBS-220 to DBS-231). Everything that writes goes through DBS-220.

### DBS-325 Grid keyboard navigation

- **Parent / sub-features:** DBS-200. Children: BLK-103 (shortcut philosophy), DBS-220.
- **What it does:** full keyboard operation of the grid: movement, edit entry, selection.
- **Rules and edge cases:**
  1. Arrow keys move the active cell; Tab and Shift+Tab move right and left across property boundaries (proposal).
  2. Enter opens the active cell's editor; Enter inside an editor commits and moves down (per-type variations live in DBS-221 to DBS-227, pinned pattern).
  3. Escape cancels an open editor; with no editor open, clears the cell selection (proposal).
  4. Typing a printable character on a text, number or URL cell opens the editor with that character (proposal); on other types it does nothing (per-type rules in their entries).
  5. Space toggles checkbox cells and opens other cells' editors (proposal).
  6. Mod+A selects all rows in the filtered set (DBS-327); Mod+ArrowUp/Down jumps to the first/last row (proposal).
  7. The behavior table (cell type times key times editor-state) is data with an exhaustive test (BLK-230 pattern).
- **Data:** the key table as data in core.
- **API and events:** none.
- **UI:** active cell indicator.
- **Repo placement:** core `packages/core/src/databases/grid-keys.ts` (new), web grid (new), tests generated from the table (new).
- **Dependencies:** BLK-103, DBS-200, DBS-220 to DBS-227, DBS-327.
- **Acceptance:**
  - [ ] Exhaustive table test.
  - [ ] Type-ahead edit entry tested per applicable type.
- **Test plan:** unit, table-driven; UI.
- **Sources:** proposal.
- **Baseline:** [x] `nextGridCell` and `tabGridCell` in `apps/web/src/components/databases/grid-navigation.ts` with keyboard handling in `apps/web/src/components/databases/DatabaseTable.tsx`; covered by `apps/web/tests/database-grid-keyboard.test.ts`.
- **Arabic and RTL:** left and right arrows follow visual direction (platform behavior); the table notes the RTL cases explicitly.

### DBS-326 Column header operations

- **Parent / sub-features:** DBS-200, DBS-293. Children: DBS-130 (sorts), DBS-294 (property changes).
- **What it does:** the column header: sort, menu, resize, reorder, insert.
- **Rules and edge cases:**
  1. Click toggles sort: ascending, descending, none (proposal); Shift+click adds a secondary sort (DBS-130 multi-sort, proposal binding).
  2. The header menu lists: sort, filter-by-this-property, hide, insert left, insert right, duplicate property, edit property, delete property (last two gated by structure permission and lock, DBS-252, DBS-250) (proposal).
  3. Resize per DBS-293 rule 3 (apply on drag-end); double-click the edge auto-fits to content, capped at the max width (proposal).
  4. Reorder by header drag with drop indicators; the title column can move but re-pins per DBS-333 (proposal).
  5. Property edits from the menu go through DBS-294's propagation with its combined notice.
- **Data:** per-view presentation per DBS-293.
- **API and events:** none new.
- **UI:** header, menu, drag indicators.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** DBS-130, DBS-200, DBS-250, DBS-252, DBS-293, DBS-294, DBS-333.
- **Acceptance:**
  - [ ] Sort toggle cycle and Shift secondary sort tested.
  - [ ] Permission gating on menu items tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] the table header opens the property and sort controls (`apps/web/src/components/databases/DatabaseSortEditor.tsx`, `apps/web/src/components/databases/DatabaseViewSettings.tsx`); header drag-to-resize and a header menu were not found.
- **Arabic and RTL:** headers mirror; sort icons localize (arrow direction is direction-neutral).

### DBS-327 Row selection model

- **Parent / sub-features:** DBS-200. Children: DBS-072 (bulk operations).
- **What it does:** selecting rows for bulk actions: checkboxes, ranges, filtered select-all.
- **Rules and edge cases:**
  1. Row checkboxes appear on hover and when any row is selected (proposal); the header checkbox selects the filtered set (not the whole database, DBS-270 stage (c) output, pinned semantics).
  2. Shift+click selects the range between the anchor and the clicked row in view order (proposal).
  3. Selection survives sorts and filters visually (selected rows that leave the view stay selected with a count indicator "N selected (M hidden)", proposal).
  4. Bulk actions bar appears with the count and the DBS-072 operations; every bulk action confirms per DBS-072's rules.
  5. Selection clears on Escape and on database switch (proposal).
- **Data:** selection is client state.
- **API and events:** none.
- **UI:** checkboxes, selection bar.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** DBS-072, DBS-200, DBS-270.
- **Acceptance:**
  - [ ] Filtered-set select-all tested.
  - [ ] Hidden-selection count tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] row selection drives `apps/web/src/components/databases/DatabaseBulkActions.tsx` over `packages/core/src/databases/bulk-rows.ts`; covered by `packages/core/tests/database-bulk-rows.test.ts` and `apps/web/tests/database-bulk-api.test.ts`.
- **Arabic and RTL:** the selection bar localizes with plural rules.

### DBS-328 Row hover actions and row numbers

- **Parent / sub-features:** DBS-200. Children: DBS-230, DBS-231.
- **What it does:** per-row affordances: open, drag grip, menu, and the optional row number.
- **Rules and edge cases:**
  1. Hover shows: open (expand icon), drag grip (manual-sort views only, DBS-315 rule 2), and the row menu (proposal).
  2. Row numbers are display ordinals of the current view (1-based, per-view, recomputed on sort and filter, proposal); they are not data and never export as values (proposal; DBS-290 auto-number is the data version).
  3. The row menu: open, duplicate (DBS-230), copy link to row, delete to trash (DBS-070) (proposal).
  4. Click on the title cell opens the row panel (DBS-230); the open affordance exists for keyboard and touch where hover does not (BLK-107, proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** hover row, menu.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** BLK-107, DBS-070, DBS-200, DBS-230, DBS-231, DBS-290.
- **Acceptance:**
  - [ ] Ordinal-not-data rule tested (export excludes row numbers).
  - [ ] Non-hover paths (keyboard, touch) tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] rows are added inline (`addRow` in `apps/web/src/components/databases/DatabaseTable.tsx`); row numbers and hover action menus were not found.
- **Arabic and RTL:** ordinals per LAN-006 display rules; hover row mirrors.

### DBS-329 Inline add row and add column

- **Parent / sub-features:** DBS-200. Children: DBS-076, DBS-077 (templates), DBS-291 (defaults).
- **What it does:** creating rows and properties without leaving the grid.
- **Rules and edge cases:**
  1. The "+ New" row at the bottom creates a row with defaults and template per DBS-077 and keeps the caret in its title cell for immediate typing (proposal).
  2. With row templates present, the "+ New" row carries a template picker chevron (DBS-077 rule 2).
  3. The "+ " column at the right edge opens the property type picker (DBS-010 registry list); creating a property requires structure permission and an unlocked structure (DBS-250, DBS-252) (proposal).
  4. New properties appear at the right edge with default width and are immediately editable (name field focused, proposal).
  5. Creation during an active filter that would exclude the new row shows the row with a "hidden by filter after edit" hint (DBS-272 pill pattern, proposal; the row exists, the view is honest).
- **Data:** none new.
- **API and events:** row and property create events.
- **UI:** the two add affordances.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** DBS-010, DBS-076, DBS-077, DBS-200, DBS-250, DBS-252, DBS-272, DBS-291.
- **Acceptance:**
  - [ ] Caret-in-title on create tested.
  - [ ] Hidden-by-filter hint tested.
  - [ ] Permission and lock gating tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] inline add row is in `apps/web/src/components/databases/DatabaseTable.tsx` (`addRow`); adding a column goes through the property dialog (DBS-424), not the grid edge.
- **Arabic and RTL:** add affordances mirror; the picker localizes.

### DBS-330 Grid cell copy and clipboard export

- **Parent / sub-features:** DBS-228 (paste counterpart). Children: BLK-101 (copy formats).
- **What it does:** copying cells, columns and selections out of the grid.
- **Rules and edge cases:**
  1. Copying a cell selection writes TSV (spreadsheet-compatible) and our internal JSON (BLK-034.2 pattern, pinned) with per-type serialization (dates ISO, relations as titles, per the export rules of DBS-176 family, proposal).
  2. Copying a whole column (header menu) copies its values top to bottom in view order (proposal).
  3. Copying rows (selection) copies the visible columns in view order plus a header row when the selection starts at the header (proposal).
  4. Computed properties copy their computed values (proposal; formulas do not travel).
  5. The copy respects the viewer's permissions: only visible rows and columns (DBS-254 rule 2 pattern, pinned philosophy).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** web grid (new), core serializers (new), tests (new).
- **Dependencies:** BLK-101, DBS-176, DBS-228, DBS-254.
- **Acceptance:**
  - [ ] Per-type serialization fixture set.
  - [ ] Permission-respecting copy tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `gridCopyTsv` in `packages/core/src/databases/grid-copy.ts` and `packages/core/src/databases/grid-paste.ts`; covered by `packages/core/tests/database-grid-copy.test.ts`.
- **Arabic and RTL:** TSV keeps logical order text; Arabic values copy unchanged.

### DBS-331 Group header interactions in the grid

- **Parent / sub-features:** DBS-140, DBS-275. Children: DBS-327.
- **What it does:** grouped grid: collapse, select group, add row into group.
- **Rules and edge cases:**
  1. Group headers show name, count (DBS-275 rule 3) and collapse control; collapse state per user per view (DBS-275 rule 4, pinned).
  2. The group's checkbox selects its visible rows (DBS-327 rules scoped to the group, proposal).
  3. "+ Add" in a group header creates a row with the group property preset to the group (proposal; the obvious behavior, worth pinning).
  4. Dragging selected rows onto a group header sets their group property (DBS-315 rule 1 pattern for grids, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** group header controls.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** DBS-140, DBS-275, DBS-315, DBS-327.
- **Acceptance:**
  - [ ] Preset-on-add tested.
  - [ ] Drag-to-group tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] group headers come from `groupedGridRows` and collapse through the `collapsed` list (`packages/core/src/databases/grid-groups.ts`); covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** headers mirror; counts per LAN-006.

### DBS-332 Grid footer aggregations

- **Parent / sub-features:** DBS-150 family. Children: DBS-200.
- **What it does:** a per-column summary row at the grid's foot: count, sum, average, and friends.
- **Rules and edge cases:**
  1. Each column can show one aggregation chosen from the type-appropriate list (the DBS-150 family mapping is reused; a conformance test asserts the lists match, proposal).
  2. The aggregation computes over the filtered set (DBS-270 stage (c), pinned semantics) and updates live per DBS-272.
  3. The footer is per view (proposal); it is hidden by default and configured per column from the header menu (DBS-326).
  4. Aggregations display with the property's formatting (DBS-182 for numbers, proposal).
- **Data:** per-view footer config.
- **API and events:** none.
- **UI:** footer row, aggregation picker.
- **Repo placement:** web grid (new), core aggregation compute shared with DBS-150 (new), tests (new).
- **Dependencies:** DBS-150, DBS-182, DBS-200, DBS-270, DBS-272, DBS-326.
- **Acceptance:**
  - [ ] Filtered-set compute tested.
  - [ ] Type-appropriate list conformance test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no grid footer aggregations: `apps/web/src/components/databases/DatabaseTable.tsx` renders no footer and `aggregationsFor` in `packages/core/src/databases/aggregates.ts:185` has no caller in the table.
- **Arabic and RTL:** footer mirrors; numbers per DBS-182 and LAN-006.

### DBS-333 Frozen columns and the title column

- **Parent / sub-features:** DBS-200. Children: DBS-293.
- **What it does:** horizontal scrolling keeps context: the title column and pinned columns.
- **Rules and edge cases:**
  1. The title column pins to the inline-start edge by default (proposal); up to 2 more columns can pin from their header menus (proposal).
  2. Pinned columns cast a scroll shadow when content scrolls under them (proposal; the affordance for more content).
  3. The title column can be hidden only in gallery and board contexts; in grid it always exists (proposal; a grid without identity is a spreadsheet of orphans).
  4. Pinning is per view (DBS-293 family, proposal).
- **Data:** per-view pinned list.
- **API and events:** none.
- **UI:** shadow, pin menu items.
- **Repo placement:** web grid (new), tests (new).
- **Dependencies:** DBS-200, DBS-293, DBS-326.
- **Acceptance:**
  - [ ] Pin limit and shadow tested.
  - [ ] Title-cannot-hide-in-grid tested.
- **Test plan:** UI; visual both directions.
- **Sources:** proposal.
- **Baseline:** [~] the table uses sticky positioning for its header and title column (`sticky` in `apps/web/src/components/databases/DatabaseTable.tsx`); there is no user-controlled frozen-column setting.
- **Arabic and RTL:** pinning is to the inline-start (right in RTL); the shadow mirrors.

### DBS-334 Grid accessibility contract

- **Parent / sub-features:** DBS-200. Children: BLK-107 (editor contract applies).
- **What it does:** the grid is operable and understandable with assistive technology.
- **Rules and edge cases:**
  1. The grid exposes a grid or table role with row and column positions announced (proposal; aria rowcount reflects the filtered set, DBS-270 stage (c)).
  2. Every interactive element in a cell is reachable by the DBS-325 keyboard model alone (no mouse-only operation, BLK-107 philosophy, pinned).
  3. State changes announce: cell committed, row added, sort applied, bulk action completed (aria-live, proposal).
  4. Focus never lands inside collapsed groups or windowed-out rows (BLK-287 pattern; focus moves to the next rendered row, proposal).
  5. Contrast: selected, active and hover states meet the design-token contrast pairs (verified anchor `packages/core/src/design-tokens.ts`; proposal binding).
- **Data:** none.
- **API and events:** none.
- **UI:** semantics and announcements.
- **Repo placement:** web grid (new), tests with an accessibility tree snapshot (new).
- **Dependencies:** BLK-107, BLK-287, DBS-200, DBS-270, DBS-325, design tokens.
- **Acceptance:**
  - [ ] Accessibility tree snapshot test.
  - [ ] Keyboard-only task completion test (create, edit, sort, select, bulk delete).
- **Test plan:** accessibility tests.
- **Sources:** proposal.
- **Baseline:** [x] the grid carries an accessibility contract: `role=`, `aria-rowcount`, `aria-colcount`, `aria-sort`, `aria-multiselectable` and `aria-expanded` in `apps/web/src/components/databases/DatabaseTable.tsx`, with navigation tests in `apps/web/tests/database-grid-keyboard.test.ts`.
- **Arabic and RTL:** announcements localize; `lang` attributes set per content (BLK-304 pattern from forms applies).
