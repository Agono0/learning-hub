# 06.62 Page designer: reading order and the block list

Repo checked at commit 74165639. Template: `../00-entry-template.md`. Baseline read from the board renderer, the page tree and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Tab order at render time is DSG-003 in file 01; this covers the list a designer uses to see and set order.

### DSG-6200 The list view of a page's blocks

- **Parent / sub-features:** child of DSG-4900, children DSG-6200.1 (list), DSG-6200.2 (order), DSG-6200.3 (limits)
- **What it does:** Shows every block on a page in reading order, since position on a grid does not tell a designer what a screen reader will meet first.
- **Rules and edge cases:**
  - 1. The list shows every block on the page in the order a reader meets it: top to bottom, then start to end within a row.
  - 2. In right to left pages the list follows the mirrored order, so start means the right edge.
  - 3. Each row shows the block's name, its kind and its position on the grid.
  - 4. The list is a view of the page and is never a separate copy, so a change in the list is a change to the page.
  - 5. The list shows a block that is hidden at some screen sizes with a mark naming which sizes, since order still matters there.
  - 6. A test asserts the list order matches the rendered order in both directions.
  - 7. A test asserts a hidden block appears with its sizes named.
- **Data:** block positions per page.
- **API and events:** none.
- **UI:** a list panel in the designer.
- **Repo placement:** designer, page tree.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] Reading order, not insertion order.
  - [ ] Mirrored in right to left.
  - [ ] Hidden blocks marked with their sizes.
  - [ ] A view of the page, not a copy.
- **Test plan:** unit (order derivation), integration (compare with the rendered tab order).
- **Sources:** our design.
- **Baseline:** `[ ]` reading order exists at render time, no list view.
- **Arabic and RTL:** Covered by rule 2.

### DSG-6201 Reordering from the list

- **Parent / sub-features:** child of DSG-6200, children DSG-6201.1 (move), DSG-6201.2 (effect), DSG-6201.3 (limits)
- **What it does:** Lets a designer change the order without dragging blocks around a grid, since order and position are separate things.
- **Rules and edge cases:**
  - 1. A row can be moved up or down in the list, and the change applies at once.
  - 2. Moving a row changes the block's position on the grid so the new order holds, and the designer sees the grid update.
  - 3. Where a move would push another block off the page, the move is refused with the reason stated.
  - 4. A move is a normal page change: it can be undone (DSG-4300) and it marks the page unsaved.
  - 5. The list never reorders by name, kind or size, since the order is the point.
  - 6. A test asserts a move updates the grid and can be undone.
  - 7. A test asserts a refused move changes nothing.
- **Data:** block positions.
- **API and events:** none.
- **UI:** move actions per row.
- **Repo placement:** designer, page tree.
- **Dependencies:** DSG-6200.
- **Acceptance:**
  - [ ] Move up and down.
  - [ ] Grid updated to match.
  - [ ] Undoable and marks unsaved.
  - [ ] No other ordering.
- **Test plan:** unit (move and undo), integration (move at a full page).
- **Sources:** our design.
- **Baseline:** `[ ]` no reorder path.
- **Arabic and RTL:** Move labels are translated; direction follows the page.

### DSG-6202 A block that cannot be reordered

- **Parent / sub-features:** child of DSG-6200, children DSG-6202.1 (fixed), DSG-6202.2 (reason), DSG-6202.3 (limits)
- **What it does:** Explains a block that stays where it is, since a designer will otherwise assume the list is broken.
- **Rules and edge cases:**
  - 1. A block that spans the full width of a row cannot be moved past another full width block, and its row states why.
  - 2. A block pinned to a corner or a fixed header stays first or last and is marked as fixed.
  - 3. A block that is a caption for a neighbouring block stays next to it, and moving it moves both.
  - 4. A fixed block's row cannot be dragged, and the reason is in words on the row.
  - 5. The list never silently ignores a move, and never moves a fixed block to make room.
  - 6. A test asserts a fixed block cannot be moved and that a caption moves with its block.
  - 7. A test asserts the reason is shown on the row.
- **Data:** block flags.
- **API and events:** none.
- **UI:** marked rows.
- **Repo placement:** designer, page tree.
- **Dependencies:** DSG-6200.
- **Acceptance:**
  - [ ] Fixed blocks marked.
  - [ ] Reason in words.
  - [ ] Caption moves with its block.
  - [ ] No silent ignore.
- **Test plan:** unit (flags), integration (move a caption).
- **Sources:** our design.
- **Baseline:** `[ ]` no fixed block rule.
- **Arabic and RTL:** Reasons are translated.

### DSG-6203 The list on a page with many blocks

- **Parent / sub-features:** child of DSG-6200, children DSG-6203.1 (length), DSG-6203.2 (find), DSG-6203.3 (limits)
- **What it does:** Keeps the list usable at a page's block limit, since a hundred rows is not a list anyone reads top to bottom.
- **Rules and edge cases:**
  - 1. The list renders in pages of fifty rows and states the total at the top.
  - 2. A search field filters the list by block name and states how many rows matched.
  - 3. Filtering hides rows without changing order, and a move inside a filtered list moves within the full order.
  - 4. Selecting a row in the list selects the block on the grid and scrolls it into view.
  - 5. The list never truncates a block name without a way to see it in full.
  - 6. A test asserts a move inside a filtered list keeps the full order.
  - 7. A test asserts selecting a row selects the block.
- **Data:** block list.
- **API and events:** none.
- **UI:** a paged list with a filter.
- **Repo placement:** designer, page tree.
- **Dependencies:** DSG-6200.
- **Acceptance:**
  - [ ] Fifty rows per page with a total.
  - [ ] Filter by name.
  - [ ] Move keeps the full order.
  - [ ] Selection syncs both ways.
- **Test plan:** unit (paging and filter), integration (select from the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no paging rule.
- **Arabic and RTL:** Filtering uses the same normalisation as search.

### DSG-6204 What the list does not do

- **Parent / sub-features:** child of DSG-6200, children DSG-6204.1 (no auto order), DSG-6204.2 (wording), DSG-6204.3 (limits)
- **What it does:** States that the app never decides reading order for a designer.
- **Rules and edge cases:**
  - 1. The app never sorts blocks by size, by kind or by importance to produce an order, and there is no tidy reading order action.
  - 2. The list never changes order by itself when a block is moved on the grid, beyond keeping the derived order correct.
  - 3. There is no heading level assigned from the list, since heading levels are a block setting.
  - 4. No copy says the list fixes accessibility or makes a page conformant (DSG-5504).
  - 5. The help states that the list shows the order a reader meets blocks in, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no automatic ordering action exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6200.
- **Acceptance:**
  - [ ] No automatic order.
  - [ ] No heading level control.
  - [ ] No accessibility claim.
  - [ ] Order shown, stated.
- **Test plan:** copy review, unit (no action).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
