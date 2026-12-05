# 06.158 Page designer: two blocks of the same kind side by side

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The grid is DSG-2500 and a block dragged over another is DSG-14900. Block positions are written through `packages/db/src/repos/canvas.ts`.

### DSG-15800 Two blocks of the same kind side by side

- **Parent / sub-features:** child of DSG-2500, children DSG-15800.1 (the pair), DSG-15800.2 (each block), DSG-15800.3 (limits)
- **What it does:** Keeps two blocks of one kind apart when they sit beside each other, so neither edits the other.
- **Rules and edge cases:**
  - 1. Two blocks of the same kind side by side keep their own settings and the app never copies one's settings to the other.
  - 2. Typing in one block changes only that block and the app never shows the text in the other.
  - 3. The app keeps each block's own id and the app never swaps them when the user edits.
  - 4. The app never merges the two blocks into one when they are dragged together.
  - 5. The app shows both at the same height on the grid and the app never stretches one to match the other.
  - 6. The app never hides the second block when the first is hidden, on the rule in DSG-14100.
  - 7. The app keeps the reading order left block then right block in a left to right page, on the rule in DSG-6200.
- **Data:** blocks.position on the grid per block.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` per block.
- **UI:** the page body; states: two blocks side by side, one edited.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, grid layout (path unknown at 37105ab).
- **Dependencies:** DSG-2500, DSG-14900, DSG-6200.
- **Acceptance:**
  - [ ] Settings separate.
  - [ ] Text separate.
  - [ ] Ids kept.
  - [ ] No merge.
  - [ ] Reading order kept.
- **Test plan:** unit (two blocks on one row), manual script (edit one of two side by side blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds one position per block at commit 37105ab and no rule covers two blocks on one row.
- **Arabic and RTL:** In a right to left page the reading order is right block then left and the app never keeps the left to right order.

### DSG-15801 A third block that does not fit beside the two

- **Parent / sub-features:** child of DSG-15800, children DSG-15801.1 (the third block), DSG-15801.2 (the pair), DSG-15801.3 (limits)
- **What it does:** Puts a block that will not fit beside two others under them instead of squeezing it.
- **Rules and edge cases:**
  - 1. A third block that does not fit goes under the pair and the app never squeezes it into a narrow column.
  - 2. The app never shrinks the pair to make room and never changes their width.
  - 3. The app never stacks the third block on top of one of the pair.
  - 4. The app keeps the third block's own width and the app never makes it narrower than the grid allows, on the rule in DSG-7700.
  - 5. The app shows the third block at the next free row and the app never leaves a gap above it.
  - 6. The app never shows a line about a block that did not fit.
  - 7. The app keeps the order of all three blocks when the page is read aloud, on the rule in DSG-6200.
- **Data:** blocks.position on the grid.
- **API and events:** none.
- **UI:** the page body; states: pair plus a third block below.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, grid layout (path unknown).
- **Dependencies:** DSG-15800, DSG-7700, DSG-6200.
- **Acceptance:**
  - [ ] Third block goes below.
  - [ ] Pair's width unchanged.
  - [ ] No overlap.
  - [ ] Next free row.
  - [ ] Reading order kept.
- **Test plan:** unit (three blocks on one row), manual script (drag a third block beside two).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a third block on an occupied row at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15802 The same two blocks on a narrow screen

- **Parent / sub-features:** child of DSG-15800, children DSG-15802.1 (the screen), DSG-15802.2 (the blocks), DSG-15802.3 (limits)
- **What it does:** Stacks a side by side pair on a screen too narrow for both, without losing either.
- **Rules and edge cases:**
  - 1. A pair that does not fit on a narrow screen stacks one above the other and the app never clips either block.
  - 2. The app keeps each block's own width within the screen and the app never makes either scroll sideways.
  - 3. The app keeps the reading order when the pair stacks, on the rule in DSG-6200.
  - 4. The app never hides one of the pair to save room.
  - 5. The app keeps the pair side by side in the editor even on a narrow screen and the app never stacks them there, on the rule in DSG-5400.
  - 6. The app never shows a line about a layout change.
  - 7. The app keeps the pair side by side again when the screen widens, on the rule in DSG-14700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page on a narrow screen; states: side by side, stacked.
- **Repo placement:** web page body, grid layout (path unknown).
- **Dependencies:** DSG-15800, DSG-6200, DSG-5400.
- **Acceptance:**
  - [ ] Pair stacks.
  - [ ] Nothing clipped.
  - [ ] Reading order kept.
  - [ ] Editor keeps them side by side.
  - [ ] Side by side again when wide.
- **Test plan:** UI (narrow viewport), manual script (rotate the device with a pair on the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pair on a narrow screen at commit 37105ab.
- **Arabic and RTL:** The stacked order follows the page's direction.

### DSG-15803 One of the two blocks deleted

- **Parent / sub-features:** child of DSG-15800, children DSG-15803.1 (the delete), DSG-15803.2 (the other block), DSG-15803.3 (limits)
- **What it does:** Keeps the other block where it is when one of a pair is deleted, instead of stretching it.
- **Rules and edge cases:**
  - 1. Deleting one of a pair leaves the other at its own width and the app never stretches it across the row.
  - 2. The app never moves the other block to the deleted block's place.
  - 3. The app keeps the other block's settings and its text through the delete.
  - 4. The app never asks the user whether to stretch the remaining block.
  - 5. The app never shows a line after a delete.
  - 6. Undoing the delete brings the pair back side by side, on the rule in DSG-11100.
  - 7. The app never reorders the blocks below the pair when one is deleted.
- **Data:** blocks row removed for one block.
- **API and events:** DELETE `/api/pages/:id/blocks/:blockId`.
- **UI:** the page body; states: pair, one block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15800, DSG-11100.
- **Acceptance:**
  - [ ] Other block keeps its width.
  - [ ] Not moved.
  - [ ] Settings kept.
  - [ ] No question asked.
  - [ ] Undo restores the pair.
- **Test plan:** unit (delete one of two), manual script (delete a block and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers deleting one of a pair at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15804 What two blocks side by side never do

- **Parent / sub-features:** child of DSG-15800, children DSG-15804.1 (no merge), DSG-15804.2 (no report), DSG-15804.3 (limits)
- **What it does:** Keeps a pair two blocks, and keeps them out of counts, reports and links.
- **Rules and edge cases:**
  - 1. Two blocks side by side never become one block and the app never offers to join them.
  - 2. The app never links one block's text to the other and never shows one's settings in the other's panel.
  - 3. The app never counts a pair as one block, on the rule in DSG-4900.
  - 4. The app never reports a pair and never counts how often blocks sit side by side.
  - 5. The app never copies a pair as one block when the user copies them, on the rule in DSG-8100.
  - 6. The app never shows a line suggesting the user put blocks side by side.
  - 7. The help states in one sentence that blocks side by side keep their own settings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15800, DSG-8100.
- **Acceptance:**
  - [ ] No merge.
  - [ ] No shared settings.
  - [ ] Counted as two blocks.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (copy a pair and paste it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a pair may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
