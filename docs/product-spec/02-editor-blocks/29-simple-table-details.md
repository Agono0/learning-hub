# 02.29 Simple table block details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-01-editor-blocks.md` (table block concepts, ideas), `../research/obsidian-inventory-11-editing-syntax.md` (Markdown table syntax, verified where cited).

These entries expand BLK-048 (simple in-page table, short entry). Spreadsheet paste lives in BLK-212, Markdown mapping in BLK-167, database conversion in DBS-338 (all pinned); this file owns the table as an editor block.

### BLK-398 Simple table structure and data model

- **Parent / sub-features:** BLK-048. Children: BLK-399 to BLK-407.
- **What it does:** a grid of text cells inside the document, intentionally not a database.
- **Rules and edge cases:**
  1. Model: the table block holds `rows: [[cellId]]`, each cell a mini-document of inline content (BLK-020 runs, no nested blocks) (proposal; pinned: cells hold rich text, never blocks).
  2. Props: `{ headerRow: bool, headerCol: bool, colWidths: number[] }` (proposal; widths as proportions summing to 1, BLK-402 owns the interaction).
  3. Cell content limits: 2,000 characters per cell, 200 rows, 20 columns (proposal; beyond that the DBS-338 conversion hint appears, pinned thresholds).
  4. The table is one block for selection, deletion, undo and sync purposes (proposal; no per-cell history, no per-cell comments; comment on the table per BLK-348's block anchor).
  5. Empty table (zero rows after deletions) shows the empty state with an add-row affordance, never a zero-row render (proposal).
- **Data:** the block props and cell map.
- **API and events:** standard block changes.
- **UI:** the grid.
- **Repo placement:** core table model (new), web component (new), tests (new).
- **Dependencies:** BLK-020, BLK-048, BLK-348, DBS-338.
- **Acceptance:**
  - [ ] Cell content limit tests.
  - [ ] One-block atomicity test (undo removes the whole table as one step).
  - [ ] Empty-state test.
- **Test plan:** unit; UI.
- **Sources:** table block concepts per `appflowy-inventory-01-editor-blocks.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the grid mirrors; column order follows direction (first column rightmost in RTL).

### BLK-399 Table cell editing

- **Parent / sub-features:** BLK-398. Children: BLK-404.
- **What it does:** typing inside a cell.
- **Rules and edge cases:**
  1. Cells support the inline subset: marks, links, mentions, inline code, inline equation (proposal; the BLK-020 registry filtered, no colors proposal-decision: colors allowed, highlight allowed, both pinned as allowed).
  2. Enter commits the cell and moves down; Shift+Enter inserts a soft break (proposal; pinned, because Enter-as-newline trapped users, the BLK-031 family's hard call).
  3. Tab moves to the next cell, Shift+Tab back; Tab in the last cell appends a row (proposal; spreadsheet convention).
  4. Escape commits and selects the table block (proposal; one key out).
  5. Cell editing reuses the inline editor machinery (BLK-030 transactions, pinned); IME composition per BLK-283 (pinned; Arabic and Japanese fixtures).
- **Data:** none.
- **API and events:** none.
- **UI:** the cell editor.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-020, BLK-030, BLK-031, BLK-283, BLK-398, BLK-404.
- **Acceptance:**
  - [ ] Key map test (Enter, Shift+Enter, Tab, Shift+Tab, Escape).
  - [ ] IME fixture in a cell.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] partial. A table in the live preview is editable cell by cell, written back as GFM on blur or Enter (`renderers/TableEditor.tsx`, `blocks/table-edit.ts`). Cells hold plain text only. No acceptance box ticked; not run in a browser.
- **Arabic and RTL:** cell direction resolves per BLK-108 per cell.

### BLK-400 Adding, moving and deleting rows and columns

- **Parent / sub-features:** BLK-398. Children: BLK-402.
- **Rules and edge cases:**
  1. Add row: the bottom add-affordance, Tab in the last cell (BLK-399 rule 3), or the row handle menu (insert above and below) (proposal; three paths).
  2. Add column: the right-edge affordance or the column handle menu (insert left and right) (proposal).
  3. Move: drag the row or column handle with the BLK-033 family indicators (pinned); keyboard alternative via the handle menu's move actions (BLK-107 posture).
  4. Delete: the handle menu, with no confirm for empty rows or columns and a one-click confirm for non-empty (proposal; the DBS-406 friction philosophy at table scale).
  5. The last column or row cannot delete (proposal; delete the table instead, the hint says so).
- **Data:** none.
- **API and events:** none.
- **UI:** handles, affordances, indicators.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-033, BLK-107, BLK-398.
- **Acceptance:**
  - [ ] All add paths tested.
  - [ ] Friction ladder test.
  - [ ] Last-row-or-column refusal test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] partial. Add row below, add column after, delete row, delete column, with alignment kept on its column and the header row protected; move row and column exist in `editGfmTable` but have no control. No acceptance box ticked.
- **Arabic and RTL:** handles mirror to the reading side.

### BLK-401 Header row and header column

- **Parent / sub-features:** BLK-398. Children: BLK-167 (Markdown mapping).
- **Rules and edge cases:**
  1. Both toggles live in the table menu and the first-row and first-column context menus (proposal; two affordance paths, one prop each per BLK-398 rule 2).
  2. Header cells render bold with the theme's header background token (proposal; not a content change: toggling re-renders, never rewrites cell text).
  3. Toggling a header off never alters content (proposal; pure presentation, tested).
  4. Markdown export: header row maps per BLK-167 (pinned); a header COLUMN has no Markdown form and exports as normal cells, listed in the BLK-322 report (proposal).
  5. Sorting is NOT a simple-table feature (proposal; the table keeps manual order, the conversion hint points at databases for sorting).
- **Data:** the two props.
- **API and events:** none.
- **UI:** toggles, header styling.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-048, BLK-167, BLK-322, BLK-398, DBS-338.
- **Acceptance:**
  - [ ] Presentation-only toggle test.
  - [ ] Header-column export report entry test.
- **Test plan:** unit; visual.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** header background tokens work in both themes and directions.

### BLK-402 Column resizing

- **Parent / sub-features:** BLK-398. Children: BLK-276 (narrow screens).
- **What it does:** dragging column borders.
- **Rules and edge cases:**
  1. Drag a column border; adjacent columns compensate so widths keep summing to 1 (BLK-398 rule 2, pinned).
  2. Minimum column width 80 px; the drag clamps (proposal; pinned floor).
  3. Double-click a border fits the column to its content, capped at 50 percent of the table width (proposal).
  4. Resize keyboard alternative: the column menu's grow and shrink actions in 5 percent steps (proposal; BLK-107 posture).
  5. Below the BLK-276 narrow breakpoint, widths become hints only: columns share the visible width equally and scroll horizontally per BLK-347 rule 3 (proposal).
- **Data:** colWidths prop.
- **API and events:** none.
- **UI:** the drag borders.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-276, BLK-347, BLK-398.
- **Acceptance:**
  - [ ] Sum-preservation test.
  - [ ] Fit-to-content cap test.
  - [ ] Narrow-breakpoint behavior test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** resize direction mirrors (growing a column extends it toward the reading end).

### BLK-403 Table selection model

- **Parent / sub-features:** BLK-398. Children: BLK-034 (multi-block cousin).
- **What it does:** selecting cells, rows, columns and the whole table.
- **Rules and edge cases:**
  1. Cell range selection: click-drag or Shift+click from the anchor cell (proposal; the range renders with the selection token).
  2. Row and column selection: click the row or column handle (proposal; the BLK-339 gutter-family on touch).
  3. Whole-table: the table menu's select-all or Escape from a cell then selecting the block (proposal; BLK-399 rule 4's path).
  4. A cell range copies as TSV per BLK-330's clipboard family (proposal; pasting TSV into a table fills per BLK-405).
  5. Cell range selection never spans tables (proposal; the range clamps to the host table).
- **Data:** none.
- **API and events:** none.
- **UI:** selection rendering.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-034, BLK-330, BLK-339, BLK-398, BLK-399, BLK-405.
- **Acceptance:**
  - [ ] Range mechanics test.
  - [ ] TSV copy format test.
  - [ ] Clamp test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** ranges mirror naturally.

### BLK-404 Table keyboard navigation

- **Parent / sub-features:** BLK-399. Children: BLK-360 (matrix rows).
- **What it does:** full keyboard coverage of the grid.
- **Rules and edge cases:**
  1. Arrows move between cells when the caret is at a cell edge, else move within text (proposal; the edge-detection rule is pinned, tested with Arabic and Latin text).
  2. The table is one stop in the page's block navigation: arrow into the table lands in the nearest cell, arrow out exits (proposal; the grid pattern per BLK-422's family posture).
  3. Home and End go to the cell's text edges; Ctrl/Cmd+Home exits to the document start (proposal; pinned levels).
  4. Cell navigation announces position: "row 2, column 3, header cell" (proposal; BLK-365's generator family).
  5. All BLK-399 and BLK-400 operations exist on the keyboard (proposal; the matrix rows live here).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-360, BLK-365, BLK-398, BLK-399, BLK-400.
- **Acceptance:**
  - [ ] Edge-detection fixture set (bidi included).
  - [ ] Announcement test.
  - [ ] Full-operation keyboard coverage test.
- **Test plan:** UI tests.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [~] partial. Tab, Shift+Tab and Enter move between cells using `nextCell`; Tab out of the last cell adds a row. Arrow keys are not captured, so they move the caret inside the field. No acceptance box ticked.
- **Arabic and RTL:** edge detection mirrors; the bidi fixture is required.

### BLK-405 Paste into tables

- **Parent / sub-features:** BLK-398. Children: BLK-212 (spreadsheet source parsing, owns the parse).
- **What it does:** pasting cells into a table.
- **Rules and edge cases:**
  1. TSV or spreadsheet clipboard data pastes starting at the focused cell, extending the table with rows and columns as needed (proposal; the BLK-212 parse, the table's fill).
  2. Pasting over existing cells overwrites them (proposal; one undo step restores, BLK-039 family).
  3. A paste overflowing the BLK-398 rule 3 limits refuses whole with the conversion hint (proposal; no partial grid surgery).
  4. Rich content in pasted cells degrades to the BLK-399 rule 1 inline subset with the BLK-322 family report (proposal).
  5. Pasting into a header cell keeps header styling (proposal; style is positional per BLK-401 rule 2).
- **Data:** none.
- **API and events:** none.
- **UI:** the overflow refusal.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-039, BLK-212, BLK-322, BLK-398, BLK-399, BLK-401.
- **Acceptance:**
  - [ ] Extend-on-paste test.
  - [ ] Overwrite-undo test.
  - [ ] Overflow refusal test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic TSV fixture (tabs and newlines inside quoted cells).

### BLK-406 Tables on mobile

- **Parent / sub-features:** BLK-398. Children: BLK-347, BLK-276.
- **What it does:** the table under touch and narrow screens.
- **Rules and edge cases:**
  1. Tables scroll horizontally per BLK-347 rule 3 with the fit-to-width toggle (pinned).
  2. Cell editing uses the mobile toolbar (BLK-340) with the table context actions (proposal; row and column operations listed).
  3. Handles become tap targets of 44 px per BLK-343's rule (proposal; hover handles replaced by tap-selected row and column bars).
  4. The BLK-339 selection family extends to cell ranges by handle drag (proposal).
  5. Add-row and add-column affordances pin to the table's end edges while scrolling (proposal; the table never loses its growth points).
- **Data:** none.
- **API and events:** none.
- **UI:** the mobile table chrome.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-276, BLK-339, BLK-340, BLK-343, BLK-347, BLK-398.
- **Acceptance:**
  - [ ] Pinned affordance test while scrolled.
  - [ ] Touch range selection test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** scrolling and affordances mirror.

### BLK-407 Simple table versus database: the guidance

- **Parent / sub-features:** BLK-398. Children: DBS-338 (conversion), DBS-376 (snapshot back).
- **What it does:** when the spec says use which, and how the UI nudges.
- **Rules and edge cases:**
  1. The simple table is for presentation grids; the database is for data (proposal; the distinction is pinned: no sorting, no filtering, no formulas in simple tables, by design).
  2. The nudge: at 50 rows, or when a user tries to sort, a one-time hint offers conversion (DBS-338) and never shows again after dismissal (proposal; the DBS-393 hint registry).
  3. The reverse path exists for reports and print layouts (DBS-376, pinned).
  4. Both directions preserve content per their entries' rules (pinned); guidance never forces a direction.
  5. The help page (BLK-307) carries the comparison (proposal; one table comparing capabilities, localized).
- **Data:** the dismissed hint (per user, 13 lane storage coordinate).
- **API and events:** none.
- **UI:** the hint, the help section.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-048, BLK-307, DBS-338, DBS-376, DBS-393.
- **Acceptance:**
  - [ ] One-time hint trigger and dismissal test.
  - [ ] Sort-attempt nudge test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the hint and help localize.
