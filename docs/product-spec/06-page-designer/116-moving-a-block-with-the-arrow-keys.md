# 06.116 Page designer: moving a block with the arrow keys

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Keyboard handling exists in the app (`apps/web/src/components/tasks/TaskRow.tsx` carries a key handler) and the shortcut list is `apps/web/src/lib/shortcut-overrides.ts`. Nothing moves a page block with a key today.

### DSG-11700 One step with an arrow key

- **Parent / sub-features:** child of DSG-2000, children DSG-11700.1 (the step), DSG-11700.2 (the ends), DSG-11700.3 (limits)
- **What it does:** Moves the block at the cursor one place in the page's order with one key press.
- **Rules and edge cases:**
  - 1. One press moves the block one place, and the app never moves it two places for a held key.
  - 2. A press on the page's first block upwards does nothing and the app never wraps it to the end.
  - 3. A press on the page's last block downwards does nothing and the app never wraps it to the start.
  - 4. The app never moves a block across a page boundary and never moves it into another page.
  - 5. A moved block keeps its content, its settings and its own direction.
  - 6. The app never moves a block the user has not selected and never moves one while a text field has the cursor.
  - 7. The app never renumbers a page's blocks after a move and never shows a block number.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, keyboard.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] One place per press.
  - [ ] No wrap at the top.
  - [ ] No wrap at the bottom.
  - [ ] Content kept.
  - [ ] Text fields unaffected.
- **Test plan:** keyboard pass on a page of five blocks, unit (block order after a move).
- **Sources:** our design.
- **Baseline:** `[ ]` no key moves a page block at commit 37105ab; the rule is new.
- **Arabic and RTL:** The keys follow the page's direction, so the up key stays up.

### DSG-11701 A moved block and the page's scroll

- **Parent / sub-features:** child of DSG-11700, children DSG-11701.1 (the view), DSG-11701.2 (focus), DSG-11701.3 (limits)
- **What it does:** Keeps the moved block on screen so a user sees where it went.
- **Rules and edge cases:**
  - 1. A moved block stays on screen and the app never scrolls it out of view.
  - 2. The app never jumps the page to the top after a move and never resets the scroll.
  - 3. The cursor stays on the moved block and the app never moves it to the block that took its place.
  - 4. A move at the edge of the screen scrolls the page by one block and the app never scrolls by a whole screen.
  - 5. The app never animates a move longer than a moment and never keeps a moving block in flight.
  - 6. A user who moves a block past the screen's edge keeps the cursor on it, on the rule in DSG-11700.
  - 7. The app never scrolls a second page or another pane while a block moves.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, keyboard.
- **Repo placement:** page view.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Block stays visible.
  - [ ] Scroll kept.
  - [ ] Cursor follows the block.
  - [ ] One block of scroll at the edge.
  - [ ] Nothing else scrolls.
- **Test plan:** keyboard pass on a long page, visual check of the scroll after a move.
- **Sources:** our design.
- **Baseline:** `[ ]` no key moves a page block at commit 37105ab; the rule is new.
- **Arabic and RTL:** Scroll direction follows the page.

### DSG-11702 A move that changes nothing else

- **Parent / sub-features:** child of DSG-11700, children DSG-11702.1 (no other block), DSG-11702.2 (page values), DSG-11702.3 (limits)
- **What it does:** Keeps every block other than the moved one exactly as it was.
- **Rules and edge cases:**
  - 1. A block that shifts down keeps its own content and settings, and the app never re-saves it.
  - 2. The page's own name, cover and settings stay as they were.
  - 3. The app never changes a block's text because its place changed.
  - 4. A move never touches a link or a reference a block holds, and the app never rewrites an address.
  - 5. The app never merges two blocks that end up next to each other.
  - 6. A move never changes a block's spacing, on the rule in DSG-3200.
  - 7. The app never keeps a copy of a block after a move and never leaves a gap where it was.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Other blocks untouched.
  - [ ] Page settings untouched.
  - [ ] Links kept.
  - [ ] No merging.
  - [ ] No gap left.
- **Test plan:** unit (page values before and after a move), visual check of spacing.
- **Sources:** our design.
- **Baseline:** `[ ]` no key moves a page block at commit 37105ab; the rule is new.
- **Arabic and RTL:** Spacing follows the page's direction.

### DSG-11703 A block moved while a save is waiting

- **Parent / sub-features:** child of DSG-11700, children DSG-11703.1 (the order), DSG-11703.2 (a failed save), DSG-11703.3 (limits)
- **What it does:** Keeps the page's order whole when a save is slow or fails.
- **Rules and edge cases:**
  - 1. Moves made while a save is waiting join that save and the app never sends them one at a time.
  - 2. A save that fails keeps the page's order on screen and the app never puts the blocks back.
  - 3. The app never shows a saved mark until the save lands, on the rule in DSG-8400.
  - 4. A reload after a failed save shows the order the app last stored, and the app says nothing about the moves it lost.
  - 5. The app never keeps a second copy of the page's order in memory and never shows one of the two.
  - 6. A move made while the app is offline waits with the page's other changes, on the rule in DSG-8800.
  - 7. The app never blocks a move on a save and never shows a spinner over the page.
- **Data:** page blocks.
- **API and events:** page save.
- **UI:** the page view.
- **Repo placement:** page save.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Moves join the waiting save.
  - [ ] Failed save keeps the screen order.
  - [ ] No early saved mark.
  - [ ] Offline moves wait.
  - [ ] No spinner.
- **Test plan:** unit (order after a failed save), check the saved mark timing.
- **Sources:** our design.
- **Baseline:** `[ ]` no key moves a page block at commit 37105ab; the rule is new.
- **Arabic and RTL:** Direction independent.

### DSG-11704 What the keys never do

- **Parent / sub-features:** child of DSG-11700, children DSG-11704.1 (no copy), DSG-11704.2 (no delete), DSG-11704.3 (limits)
- **What it does:** Keeps the move keys to moving, so a user cannot change a page by accident.
- **Rules and edge cases:**
  - 1. A move key never copies a block and the app never duplicates one from a move.
  - 2. A move key never deletes a block and never asks whether to delete it.
  - 3. A move key never opens a block's settings.
  - 4. The app never binds a move to a key that also types, and never takes a key from a text field.
  - 5. A move key held with another key does nothing, and the app never guesses which block to move.
  - 6. The app never changes the page's own order in the list from a move key.
  - 7. The help states in one sentence that the arrow keys move a block one place and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] No copy.
  - [ ] No delete.
  - [ ] No settings opened.
  - [ ] Typing unaffected.
  - [ ] Behaviour stated.
- **Test plan:** copy review, keyboard pass over a text block.
- **Sources:** our design.
- **Baseline:** `[ ]` the shortcut list in `apps/web/src/lib/shortcut-overrides.ts` carries no block move at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
