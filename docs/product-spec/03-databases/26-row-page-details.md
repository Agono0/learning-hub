# 03.26 Row page and panel details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (row page concepts, verified as concepts).

These entries deepen DBS-230 (row duplication and panel) and DBS-231 (row detail page editing): the panel chrome, property sections, navigation, activity, backlinks and deep links.

### DBS-344 Row panel layout and resizing

- **Parent / sub-features:** DBS-230. Children: DBS-231.
- **What it does:** the side panel that opens a row without leaving the view.
- **Rules and edge cases:**
  1. The panel docks inline-end (right in LTR, left in RTL) at 480 px default, resizable by edge drag between 360 and 720 px, per user remembered (proposal).
  2. Escape closes it; clicking the dimmed view behind it closes it (proposal); open state survives navigation within the same view session (proposal).
  3. The panel header shows the row's title (editable per DBS-221 rules), the database name linking to it, and the actions (DBS-352) (proposal).
  4. On narrow screens (under 768 px) the panel becomes a full-screen sheet (BLK-239 pattern, proposal).
  5. "Open as page" (DBS-353) is always available in the header (proposal).
- **Data:** panel width per user (local state).
- **API and events:** none.
- **UI:** panel, sheet variant.
- **Repo placement:** web `apps/web/src/components/database/RowPanel.tsx` (new), tests (new).
- **Dependencies:** BLK-239, DBS-221, DBS-230, DBS-231, DBS-352, DBS-353.
- **Acceptance:**
  - [ ] Resize bounds and persistence tested.
  - [ ] Sheet switch at narrow width tested (visual).
- **Test plan:** UI; visual both directions.
- **Sources:** proposal.
- **Baseline:** [x] core `packages/core/src/databases/row-page.ts` (`PANEL` bounds 480/360/720/768, `panelPlacement` inline-end versus sheet, `clampPanelWidth`, `rememberedPanelWidth`) and `apps/web/src/components/databases/RowPanel.tsx` (drag resize with a remembered width, sheet under 768, tabs, Escape to close). Resize bounds tested; the sheet switch is not visually verified, there is no running app in this environment.
- **Arabic and RTL:** the panel docks inline-end (left in RTL); the resize edge mirrors.

### DBS-345 Property section in the panel and page

- **Parent / sub-features:** DBS-230, DBS-231. Children: DBS-292 (descriptions), DBS-293 (order).
- **What it does:** all properties editable in one consistent section, in both panel and page.
- **Rules and edge cases:**
  1. The section lists properties in database order (DBS-293 rule 2, pinned); empty properties show by default in the panel and page (proposal; the grid's hidden columns are a view concern, not the row's).
  2. Each property row: label (with the DBS-292 info icon when a description exists), the per-type editor (DBS-220 family), in the same component for panel and page (proposal; one implementation).
  3. Computed properties (formula, rollup, stamps) render read-only with their computed value and a tooltip explaining the source (proposal).
  4. Adding a property to the database appends it to the section live (DBS-272 events, proposal).
  5. Property edits from the section are normal writes (DBS-220) with undo (DBS-072 family).
- **Data:** none new.
- **API and events:** none.
- **UI:** the property section component.
- **Repo placement:** web `apps/web/src/components/database/RowProperties.tsx` (new), tests (new).
- **Dependencies:** DBS-072, DBS-220, DBS-230, DBS-231, DBS-272, DBS-292, DBS-293.
- **Acceptance:**
  - [ ] Component-identity test (panel and page share it).
  - [ ] Read-only computed rendering tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `propertySection` and `propertySummary` in core; one component `apps/web/src/components/databases/RowProperties.tsx` renders the section for both the panel and the page, and computed properties render read-only. Tested.
- **Arabic and RTL:** the section mirrors; labels and values follow per-content direction.

### DBS-346 Property header customization on the row page

- **Parent / sub-features:** DBS-231. Children: DBS-345.
- **What it does:** the row page can pin key properties into its header area.
- **Rules and edge cases:**
  1. Up to 4 properties pin to the header under the title (proposal); pinned properties also stay in the property section (proposal; the header is a lens, not a move).
  2. Pinning is per database (all rows of the database show the same header, proposal; per-row pinning is v2, recorded).
  3. Relation and people properties pinned to the header render as chips (DBS-268 rules); others render compact (proposal).
  4. Header edits are the same writes as the section (DBS-345 rule 5).
- **Data:** pinned list on the database config (proposal).
- **API and events:** none.
- **UI:** pin actions in property settings; header rendering.
- **Repo placement:** web row page (new), tests (new).
- **Dependencies:** DBS-230, DBS-231, DBS-268, DBS-345.
- **Acceptance:**
  - [ ] Pin cap and shared-header rule tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `headerPinnedProperties` (per database, capped at four, and a pinned property stays in the section because the header is a lens not a move) and `pinnedRender` (chips for relation and multi-select, compact otherwise). Tested.
- **Arabic and RTL:** the header mirrors.

### DBS-347 Body and properties split on the row page

- **Parent / sub-features:** DBS-231. Children: 02 lane (body editing).
- **What it does:** the row page is properties on top, then a full page body of blocks.
- **Rules and edge cases:**
  1. The body is a normal block document (02 lane rules all apply, DBS-231 rule 6 family, pinned); its editor is the same component as page editing (proposal).
  2. The property section collapses to a summary line ("7 properties, 3 empty") for body-focused work (proposal; collapse state per user per database).
  3. Comments anchor to the body or to properties (BLK-208 anchors; property-level comments anchor to the property id, proposal, coordinate 09 lane).
  4. The body is included in exports of the row (DBS-176 family; row page export equals page export, proposal).
- **Data:** body document per BLK-001 on the row record.
- **API and events:** none.
- **UI:** the split layout, collapse control.
- **Repo placement:** web row page (new), tests (new).
- **Dependencies:** BLK-001, BLK-208, DBS-176, DBS-230, DBS-231, DBS-345.
- **Acceptance:**
  - [ ] Same-editor-component test.
  - [ ] Collapse summary accuracy tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] the split is `propertySection` above the body with `propertySummary` for the collapsed line; the body editor is the existing block editor (BLK-001), so same-component reuse is by reference rather than new code. Summary counts tested.
- **Arabic and RTL:** body per BLK-108; the summary line localizes.

### DBS-348 Row navigation (previous and next)

- **Parent / sub-features:** DBS-230. Children: DBS-271 (stable order).
- **What it does:** moving between rows of the view from the panel or page.
- **Rules and edge cases:**
  1. Previous and next follow the view's sort and filter at open time (the snapshot order, DBS-271 rule 4 philosophy, proposal; live re-sorting does not yank the navigation target).
  2. Keyboard: `Alt+ArrowUp` and `Alt+ArrowDown` in the panel (proposal, registered in BLK-297).
  3. At the ends, the buttons disable (no wrap, proposal).
  4. Navigating keeps the panel open and scrolls the view to keep the current row visible (proposal).
  5. Rows deleted during navigation skip (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** nav buttons.
- **Repo placement:** web panel (new), tests (new).
- **Dependencies:** DBS-230, DBS-271, BLK-297.
- **Acceptance:**
  - [ ] Snapshot-order navigation tested with a mid-session re-sort.
  - [ ] Deleted-row skip tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `rowNavigation` follows the order captured when the panel opened, skips rows that are gone and does not wrap; `navigationShortcut` maps Alt+ArrowUp and Alt+ArrowDown. Tested with a mid-session re-sort and a deleted row.
- **Arabic and RTL:** previous and next are logical (previous is toward the top); icons mirror.

### DBS-349 The panel in board, calendar and gallery contexts

- **Parent / sub-features:** DBS-344. Children: DBS-316, DBS-318, DBS-323.
- **What it does:** the same panel opens from every view; context affects only what happens around it.
- **Rules and edge cases:**
  1. The panel is the same component everywhere (DBS-345 rule 2 philosophy, proposal).
  2. Opening from a board card, calendar event or gallery card keeps the view's scroll and layout untouched (proposal; the panel overlays, it does not reflow).
  3. Edits in the panel reflect in the card immediately (title, chips, cover per DBS-316, DBS-323 configs; the live-update path is DBS-272's own-row update, proposal).
  4. Closing the panel returns focus to the card it came from (BLK-107 requirement, proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** per DBS-344.
- **Repo placement:** as DBS-344.
- **Dependencies:** DBS-272, DBS-316, DBS-318, DBS-323, DBS-344, BLK-107.
- **Acceptance:**
  - [ ] No-reflow and focus-return tested per view type.
  - [ ] Live card update tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] `panelPlacement` is view-agnostic so board, calendar and gallery get the same panel, but no board, calendar or gallery component was changed to open it, and focus-return is untested.
- **Arabic and RTL:** per DBS-344.

### DBS-350 Row activity and comments tab

- **Parent / sub-features:** DBS-230. Children: DBS-072 (history), BLK-317 (comments), 09 lane.
- **What it does:** the panel's second tab: the row's history and its comment threads.
- **Rules and edge cases:**
  1. The tab merges history entries (DBS-072) and comment threads (BLK-317) in one reverse-chronological list (proposal; one place for "what happened here").
  2. History entries show actor, time, property, old to new (DBS-072's record shape); automation actors show per DBS-289 rule 3.
  3. The list paginates at 50 entries (proposal).
  4. Filtering the list (comments only, history only) is a toggle (proposal).
- **Data:** none new.
- **API and events:** history query (DBS-072 family), comment events (09 lane).
- **UI:** the tab and filters.
- **Repo placement:** web panel (new), tests (new).
- **Dependencies:** BLK-317, DBS-072, DBS-230, DBS-289, 09-lane comments.
- **Acceptance:**
  - [ ] Merge ordering tested with a mixed fixture.
  - [ ] Filters tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `rowActivity` merges history and comments, filters by all/comments/history, pages at 50 and puts a comment first on a timestamp tie. Tested with a mixed fixture.
- **Arabic and RTL:** the list localizes, mirrors, and formats times per CAL-004.

### DBS-351 Row backlinks section

- **Parent / sub-features:** DBS-230. Children: BLK-310 (block backlinks), DBS-264 (relation filters).
- **What it does:** the row page shows what points at this row: relation backlinks and block references.
- **Rules and edge cases:**
  1. Two groups: relation backlinks (rows of other databases linking via relation properties, from the DBS-261 pairing data) and mentions in pages (BLK-310's index) (proposal).
  2. Each entry links to the source row or block with context (proposal).
  3. Unreadable sources show per BLK-310 rule 3 (count without content, coordinate PRM).
  4. The section sits below the property section, collapsible, collapsed when empty (proposal).
- **Data:** none new (derived from pairing and the reference index).
- **API and events:** none.
- **UI:** the backlinks section.
- **Repo placement:** web row page (new), tests (new).
- **Dependencies:** BLK-310, DBS-230, DBS-261, DBS-264, PRM entries.
- **Acceptance:**
  - [ ] Both groups list correctly with fixtures.
  - [ ] Unreadable-source presentation tested.
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [x] `rowBacklinks` keeps relation backlinks and mentions in two groups, counts unreadable sources instead of listing them, and collapses when both groups are empty. Tested.
- **Arabic and RTL:** the section mirrors; entries follow per-content direction.

### DBS-352 Row menu actions

- **Parent / sub-features:** DBS-230. Children: DBS-070 (trash), DBS-230 (duplicate).
- **What it does:** the row's action menu, consistent across panel, page and grid.
- **Rules and edge cases:**
  1. Actions: open as page (DBS-353), duplicate (DBS-230), apply template (DBS-076), copy link (row permalink, DBS-353), move to another database (rejected in v1: schemas differ, decision recorded; copy-and-adapt is v2), delete to trash (DBS-070) (proposal set).
  2. The menu is the same everywhere (grid row menu DBS-328 rule 3, panel header, page header; one component, proposal).
  3. Destructive actions confirm per DBS-070's rules; all actions are undoable where the underlying operation supports it (DBS-072 family).
  4. Menu items hide per permission and lock state (DBS-252 rule 4: hidden, not just disabled).
- **Data:** none.
- **API and events:** none.
- **UI:** the menu.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-070, DBS-072, DBS-076, DBS-230, DBS-252, DBS-328, DBS-353.
- **Acceptance:**
  - [ ] Menu-component identity across surfaces tested.
  - [ ] Permission hiding tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `rowMenuActions` is one list for grid, panel and page; items hide rather than disable (edit right, lock, delete right, templates present) and move-to-another-database is not offered because schemas differ. `apps/web/src/components/databases/RowMenu.tsx` renders it. Tested.
- **Arabic and RTL:** the menu mirrors and localizes.

### DBS-353 Row deep links and open-as-page

- **Parent / sub-features:** DBS-231. Children: DBS-352.
- **What it does:** every row has a URL: the full-page form; panel openings derive from it.
- **Rules and edge cases:**
  1. The row URL: the database's URL plus `?row=<rowId>` (proposal; stable across view changes since it names no view).
  2. Opening the URL cold renders the row page (DBS-231); opening it from within a view renders the panel over that view (proposal).
  3. "Open as page" from the panel navigates to the URL (proposal).
  4. "Copy link" writes the row URL (proposal).
  5. A URL with a deleted row id shows the row's trash state with restore (DBS-070) or the gone state (BLK-201 rule 6 pattern) (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the two open modes.
- **Repo placement:** web routing (new), tests (new).
- **Dependencies:** DBS-070, DBS-230, DBS-231, DBS-352.
- **Acceptance:**
  - [ ] Cold-open versus in-view-open tested.
  - [ ] Deleted-row states tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] `rowUrl` and `parseRowUrl` (`?row=`), `rowOpenMode` (page versus panel), `rowUrlState` (live, deleted, missing). Round-trip and deleted-row states tested.
- **Arabic and RTL:** per DBS-344.
