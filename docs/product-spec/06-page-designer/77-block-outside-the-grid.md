# 06.77 Page designer: a block placed outside the grid

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the designer shell and the layout save route. Everything below is our design unless a Sources line says otherwise. Grid position and size are DSG-200 and layout save is DSG-4900; this covers positions that do not fit.

### DSG-7700 A block dropped past the last column

- **Parent / sub-features:** child of DSG-200, children DSG-7700.1 (clamp), DSG-7700.2 (size), DSG-7700.3 (limits)
- **What it does:** Keeps a drag past the edge from storing a position nothing can draw.
- **Rules and edge cases:**
  - 1. A block dragged past the last column stops at the last column, and the position stored is the last valid one.
  - 2. A block wider than the remaining columns is narrowed to fit, and its width is stored narrowed.
  - 3. A drop outside the grid entirely is refused and the block returns to where it was.
  - 4. The app never stores a negative position or a position past the grid.
  - 5. A test asserts a drop past the edge stores the last valid column.
  - 6. A test asserts a too wide block is narrowed.
  - 7. A test asserts no out of bounds position is written.
- **Data:** block position, size.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] Clamped to the last column.
  - [ ] Width narrowed.
  - [ ] Outside drop refused.
  - [ ] Never stored out of bounds.
- **Test plan:** unit (clamp), integration (drag).
- **Sources:** our design.
- **Baseline:** `[ ]` clamping unstated.
- **Arabic and RTL:** Clamping mirrors with the grid.

### DSG-7701 A block that does not fit where it was saved

- **Parent / sub-features:** child of DSG-7700, children DSG-7701.1 (draw), DSG-7701.2 (keep), DSG-7701.3 (limits)
- **What it does:** Handles a stored position that no longer fits, since the grid can be narrower on a phone than on a laptop.
- **Rules and edge cases:**
  - 1. A block whose stored position does not fit the current grid is drawn at the nearest position that fits, and its stored position is not changed.
  - 2. The block's size is narrowed for drawing only, and the stored size stays as it was.
  - 3. On a wider grid the block returns to its stored position and size.
  - 4. The app never rewrites stored positions when a page is opened on a smaller screen.
  - 5. A test asserts the drawing position differs and the stored one does not.
  - 6. A test asserts the block returns on a wide screen.
  - 7. A test asserts no rewrite on open.
- **Data:** block position, size.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7700.
- **Acceptance:**
  - [ ] Drawn at a fitting spot.
  - [ ] Stored values unchanged.
  - [ ] Restored on a wide screen.
  - [ ] No rewrite on open.
- **Test plan:** unit (two widths), integration (open narrow).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a narrow grid.
- **Arabic and RTL:** Not applicable.

### DSG-7702 Two blocks saved in the same place

- **Parent / sub-features:** child of DSG-7700, children DSG-7702.1 (draw), DSG-7702.2 (message), DSG-7702.3 (limits)
- **What it does:** Keeps overlapping blocks visible rather than hiding one behind the other.
- **Rules and edge cases:**
  - 1. Where two blocks share a position, both draw, and the later one is drawn offset by one cell so both are reachable.
  - 2. The page states that two blocks share a place, naming neither, in one line at the top.
  - 3. The stored positions are not changed, and the user can move either block.
  - 4. The app never deletes one of two blocks to resolve the overlap.
  - 5. A test asserts both blocks are reachable.
  - 6. A test asserts the line appears.
  - 7. A test asserts nothing is deleted.
- **Data:** block position.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7700.
- **Acceptance:**
  - [ ] Both reachable.
  - [ ] Line states the overlap.
  - [ ] Stored positions kept.
  - [ ] Nothing deleted.
- **Test plan:** unit (overlap draw), integration (move one).
- **Sources:** our design.
- **Baseline:** `[ ]` no overlap rule.
- **Arabic and RTL:** The line is translated.

### DSG-7703 What a shared page shows for an out of bounds block

- **Parent / sub-features:** child of DSG-7700, children DSG-7703.1 (shared), DSG-7703.2 (no edit), DSG-7703.3 (limits)
- **What it does:** Keeps a visitor's view of the page from showing a block in a place the owner never saw.
- **Rules and edge cases:**
  - 1. A shared page draws blocks with the same clamping the owner's view uses, so the two views match.
  - 2. A visitor never sees the overlap line, since they cannot move anything.
  - 3. A block that cannot fit a visitor's narrow screen is drawn at the nearest fitting position and not hidden.
  - 4. The app never hides a block from a visitor because of its position.
  - 5. A test asserts the two views place blocks the same way.
  - 6. A test asserts no overlap line for a visitor.
  - 7. A test asserts no block is hidden.
- **Data:** block position.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-7700.
- **Acceptance:**
  - [ ] Views match.
  - [ ] No overlap line for visitors.
  - [ ] Narrow screen fits.
  - [ ] Nothing hidden.
- **Test plan:** integration (compare views), unit (clamp reuse).
- **Sources:** our design.
- **Baseline:** `[ ]` shared view rule unstated.
- **Arabic and RTL:** Not applicable.

### DSG-7704 What the grid does not promise

- **Parent / sub-features:** child of DSG-7700, children DSG-7704.1 (no snap back), DSG-7704.2 (wording), DSG-7704.3 (limits)
- **What it does:** Keeps the app from moving a block the user placed, beyond what drawing needs.
- **Rules and edge cases:**
  - 1. The app never moves a block to tidy a page, fill a gap or align a row.
  - 2. There is no auto layout, no arrange action and no snap to a tidy grid beyond the cell the block is dropped in.
  - 3. No copy calls a page messy, crowded or badly arranged.
  - 4. The help states that a block stays where it is dropped, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no auto layout path exists.
  - 7. A test asserts no tidying string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7700.
- **Acceptance:**
  - [ ] No auto move.
  - [ ] No arrange action.
  - [ ] No tidiness wording.
  - [ ] Placement stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
