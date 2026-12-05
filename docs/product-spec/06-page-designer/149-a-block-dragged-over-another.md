# 06.149 Page designer: a block dragged over another

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Moving a block with the arrow keys is DSG-12200 and a locked page is DSG-13800. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-14900 A block dragged to a new place

- **Parent / sub-features:** child of DSG-12200, children DSG-14900.1 (the drag), DSG-14900.2 (the place), DSG-14900.3 (limits)
- **What it does:** Lets the user move a block with a press and a drag, with the page showing where it will land.
- **Rules and edge cases:**
  - 1. A block dragged over another shows a line where it will land and the app never moves it before the press is released.
  - 2. The app puts the block at the place the line showed and the app never puts it one place off.
  - 3. The app never renumbers or renames a block on a move and keeps every block's own id.
  - 4. A drag that ends outside the page leaves the block where it stood.
  - 5. The app never moves a block to another page on a drag, on the rule in DSG-13100.
  - 6. The app never shows a line after a move.
  - 7. A drag on a locked page moves nothing, on the rule in DSG-13801.
- **Data:** blocks.position updated for the moved block and the blocks between it; migration 040.
- **API and events:** PATCH `/api/blocks/:id` with `position`; emits `block.moved`.
- **UI:** the page body; states: dragging, line shown, dropped.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-12200, DSG-13100, DSG-13801.
- **Acceptance:**
  - [ ] Line shows the place.
  - [ ] Block lands there.
  - [ ] Ids kept.
  - [ ] Outside drop changes nothing.
  - [ ] Locked page unaffected.
- **Test plan:** unit (position maths), UI (drag a block), manual script (drag a block to the top of a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` writes block rows at commit 37105ab and carries no drag rule.
- **Arabic and RTL:** The line follows the page's direction and the app never puts a dropped block on the other side of a block than the line showed.

### DSG-14901 A drag that passes over many blocks

- **Parent / sub-features:** child of DSG-14900, children DSG-14901.1 (the page), DSG-14901.2 (the scroll), DSG-14901.3 (limits)
- **What it does:** Keeps a long page usable while a block is dragged past the part of it on screen.
- **Rules and edge cases:**
  - 1. A drag past the edge of the window scrolls the page and the app never leaves the block stuck at the edge.
  - 2. The scroll keeps a steady pace and the app never jumps a screen at a time.
  - 3. The app keeps the line where the block will land as the page scrolls.
  - 4. A drag over a very tall block puts the block before or after it and the app never puts it inside.
  - 5. The app never scrolls a page the user is not dragging on.
  - 6. The app never shows a line about a long drag.
  - 7. A drag that ends while the page is scrolling stops the scroll and drops the block at the line.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body; states: scrolling drag, tall block, dropped.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14900.
- **Acceptance:**
  - [ ] Page scrolls on a drag.
  - [ ] Steady pace.
  - [ ] Line kept while scrolling.
  - [ ] No block inside a tall block.
  - [ ] Scroll stops on a drop.
- **Test plan:** UI (drag past the window edge), manual script (drag over a very tall block).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-14902 A drag on a small screen

- **Parent / sub-features:** child of DSG-14900, children DSG-14902.1 (the press), DSG-14902.2 (the page), DSG-14902.3 (limits)
- **What it does:** Keeps a page from moving a block when the user only meant to scroll it.
- **Rules and edge cases:**
  - 1. A drag on a small screen starts only from the block's own handle and the app never starts one from the block's text.
  - 2. A press on a block's text scrolls the page as usual and the app never moves the block.
  - 3. The app never starts a drag from a press that lands on a link inside a block.
  - 4. A drag that has not moved past the app's own threshold of a few points, proposal, ends where it started.
  - 5. The app never shows the handle on a page the user cannot edit.
  - 6. The app never shows a line about the handle.
  - 7. A drag started by mistake is taken back with undo, on the rule in DSG-13700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page body on a small screen; states: handle pressed, scroll, drag.
- **Repo placement:** core block module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-14900, DSG-13700.
- **Acceptance:**
  - [ ] Drag starts from the handle.
  - [ ] Text press scrolls.
  - [ ] No drag from a link.
  - [ ] Threshold respected.
  - [ ] Handle hidden on a page the user cannot edit.
- **Test plan:** device check (press and drag on a phone), manual script (press a block's text and scroll).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag rule exists at commit 37105ab.
- **Arabic and RTL:** The handle sits on the block's own side in each direction.

### DSG-14903 A drag that the app cannot save

- **Parent / sub-features:** child of DSG-14900, children DSG-14903.1 (the save), DSG-14903.2 (the page), DSG-14903.3 (limits)
- **What it does:** Keeps a moved block where the user put it when the page cannot be saved, and says so once.
- **Rules and edge cases:**
  - 1. A move the app cannot save stays on screen where the user put it and the app never moves it back without a word.
  - 2. The app shows one short line at the top of the page saying the change is not saved and the app never shows a code.
  - 3. The app keeps trying while the page is open and the app never asks the user to move the block again.
  - 4. A move made while offline is sent when the page is back online and the app never drops it.
  - 5. The app never marks the page as saved while a move is waiting.
  - 6. The app never shows a second line about the same move.
  - 7. A user who closes the page with a move waiting sees the block where it was saved and the app never pretends the move landed.
- **Data:** none beyond blocks.position.
- **API and events:** PATCH retried by the app's own save path.
- **UI:** the page body; states: saved, not saved, offline.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-14900.
- **Acceptance:**
  - [ ] Move stays on screen.
  - [ ] One short line.
  - [ ] No second ask.
  - [ ] Offline move sent later.
  - [ ] Page not marked saved.
- **Test plan:** unit (unsaved move), UI (block the save), manual script (move offline, close, reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag rule exists at commit 37105ab.
- **Arabic and RTL:** The line is translated and sits at the page's own edge.

### DSG-14904 What a drag never does

- **Parent / sub-features:** child of DSG-14900, children DSG-14904.1 (no copy), DSG-14904.2 (no report), DSG-14904.3 (limits)
- **What it does:** Keeps a drag a move inside one page and never a copy, a delete or a report.
- **Rules and edge cases:**
  - 1. A drag never copies a block and the app never leaves a copy where the block started.
  - 2. The app never deletes a block on a drag and never removes one that was dragged off the page.
  - 3. The app never moves a block to another page or into another app on a drag.
  - 4. The app never reports a move and never counts moves.
  - 5. The app never reorders a page on its own after a drag.
  - 6. The app never changes a block's text, kind or appearance on a move.
  - 7. The help states in one sentence that a drag moves a block inside its page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14900.
- **Acceptance:**
  - [ ] No copy left.
  - [ ] No block deleted.
  - [ ] No move across pages.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (drag a block off the page and let go).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
