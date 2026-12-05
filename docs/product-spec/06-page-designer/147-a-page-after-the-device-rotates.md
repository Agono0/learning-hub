# 06.147 Page designer: a page after the device rotates

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's width is DSG-13500 and a page on a small screen is DSG-12800. Page rows are read and written in `packages/db/src/repos/canvas.ts`.

### DSG-14700 A page turned from upright to sideways

- **Parent / sub-features:** child of DSG-12800, children DSG-14700.1 (the layout), DSG-14700.2 (the reader), DSG-14700.3 (limits)
- **What it does:** Lays a page out again when the device turns, without losing the reader's place or their edits.
- **Rules and edge cases:**
  - 1. A page turned sideways lays its blocks out at the new width and the app never keeps the old layout.
  - 2. The app keeps the reader at the block they were reading and the app never sends them to the top.
  - 3. The app never reorders the blocks on a turn and never moves one to another page.
  - 4. A block being edited keeps its cursor and the app never closes the editor on a turn.
  - 5. The app never saves a width from the device and never changes the page's own width, on the rule in DSG-13500.
  - 6. The app never shows a line about the device turning.
  - 7. A page turned twice in a moment lays out once and the app never draws a half finished layout.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: upright, sideways, editor open.
- **Repo placement:** core page module `packages/core/src/canvas/` (new), web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-12800, DSG-13500.
- **Acceptance:**
  - [ ] New layout at once.
  - [ ] Reader place kept.
  - [ ] Order kept.
  - [ ] Editor stays open.
  - [ ] Page width unchanged.
- **Test plan:** UI (turn the device), manual script (edit a block and turn the device), visual check of a wide block after a turn.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page rows at commit 37105ab and carries no rule for a device turning.
- **Arabic and RTL:** The page's margin moves to the right after a turn in a right to left page and the app never keeps a left margin there.

### DSG-14701 A block that does not fit after a turn

- **Parent / sub-features:** child of DSG-14700, children DSG-14701.1 (the block), DSG-14701.2 (the words), DSG-14701.3 (limits)
- **What it does:** Keeps a wide block readable when the device turns and the page's own column gets narrower.
- **Rules and edge cases:**
  - 1. A block wider than the new column is cut at the page edge and the app never scales it down.
  - 2. The app never adds a sideways scroll to the page body after a turn.
  - 3. A table block that no longer fits keeps its columns and the app never drops a column, on the rule in DSG-13602.
  - 4. The app never shows a line about a block not fitting.
  - 5. The app never changes a block's own width because the device turned.
  - 6. A block that fits after the next turn draws whole again with no action from the user.
  - 7. The app never hides a block to make the page fit after a turn.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: block fits, block cut.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14700, DSG-13602.
- **Acceptance:**
  - [ ] Cut at the page edge.
  - [ ] No sideways scroll.
  - [ ] No column dropped.
  - [ ] Block width unchanged.
  - [ ] Whole again on the next turn.
- **Test plan:** UI (turn with a wide block), visual check, manual script (turn back and forth).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a device turning exists at commit 37105ab.
- **Arabic and RTL:** The cut falls on the left edge in a right to left page after a turn.

### DSG-14702 A page turned while a block is being dragged

- **Parent / sub-features:** child of DSG-14700, children DSG-14702.1 (the drag), DSG-14702.2 (the page), DSG-14702.3 (limits)
- **What it does:** Keeps a turn in the middle of a move from dropping a block in the wrong place.
- **Rules and edge cases:**
  - 1. A turn during a drag ends the drag and the app never drops the block at a guessed place, on the rule in DSG-14900.
  - 2. The app leaves the block where it stood and the app never moves it to the nearest place.
  - 3. The app never shows a line about the drag ending.
  - 4. The user starts the move again after the turn and the app never resumes it on its own.
  - 5. The app never changes a block's place because the device turned.
  - 6. The app never keeps a half finished drag after the turn.
  - 7. A turn during a drag on a locked page changes nothing, on the rule in DSG-13801.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: drag ended, block in place.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14700, DSG-14900, DSG-13801.
- **Acceptance:**
  - [ ] Drag ends.
  - [ ] Block stays put.
  - [ ] No line shown.
  - [ ] No resume on its own.
  - [ ] Locked page unchanged.
- **Test plan:** UI (turn during a drag), manual script (drag a block, turn the device).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag and no turn rule exist at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14703 A page turned with the keyboard open

- **Parent / sub-features:** child of DSG-14700, children DSG-14703.1 (the keyboard), DSG-14703.2 (the block), DSG-14703.3 (limits)
- **What it does:** Keeps a page usable when the keyboard takes half the screen and the device turns.
- **Rules and edge cases:**
  - 1. A page turned with the keyboard open lays out in the room that is left and the app never draws under the keyboard.
  - 2. The block being edited stays above the keyboard and the app never scrolls the cursor out of sight.
  - 3. The app never closes the keyboard on a turn and the app never opens it again on its own.
  - 4. The app never changes a block's text on a turn.
  - 5. A turn with the keyboard open keeps the reader's place in the block.
  - 6. The app never shows a line about the keyboard.
  - 7. The app never resizes the page's own width to the room left by the keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: keyboard open, turned, cursor visible.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14700, DSG-14701.
- **Acceptance:**
  - [ ] Layout fits the room left.
  - [ ] Cursor stays visible.
  - [ ] Keyboard not closed.
  - [ ] Text unchanged.
  - [ ] Page width unchanged.
- **Test plan:** device check (keyboard open, turn), manual script (type, turn, keep typing).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a turn with the keyboard exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14704 What a turn never does

- **Parent / sub-features:** child of DSG-14700, children DSG-14704.1 (no save), DSG-14704.2 (no report), DSG-14704.3 (limits)
- **What it does:** Keeps a turn from writing to the page, reporting to anyone or changing what the user saved.
- **Rules and edge cases:**
  - 1. A turn never saves a page and the app never writes to a page because the device turned.
  - 2. The app never marks a page as changed on a turn.
  - 3. The app never reports a turn and never counts turns.
  - 4. The app never changes a page's width or a block's appearance on a turn.
  - 5. The app never tells another person about a turn.
  - 6. The app never keeps a reader's place after the page is closed, whatever turns happened.
  - 7. The help states in one sentence that a page lays out again when the device turns.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14700.
- **Acceptance:**
  - [ ] No save on a turn.
  - [ ] Page not marked changed.
  - [ ] Nothing reported.
  - [ ] Nothing else changed.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (turn the device and check the page's saved state).
- **Sources:** our design.
- **Baseline:** `[ ]` no turn rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
