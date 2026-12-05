# 06.200 Page designer: the focus ring on a block

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The focus styles live in `apps/web/app/globals.css`, the block kinds are DSG-8800, and reaching every control by keyboard is DSG-7900.

### DSG-20000 The focus ring on a block

- **Parent / sub-features:** child of DSG-8800, children DSG-20000.1 (the ring), DSG-20000.2 (the reader), DSG-20000.3 (limits)
- **What it does:** Draws a ring around the block the user is working in, so a reader with a keyboard can tell where they are without hunting.
- **Rules and edge cases:**
  - 1. The ring is drawn on the block the keyboard is in and the app never draws it on a block that only holds the mouse.
  - 2. The ring is drawn outside the block's own border and the app never shrinks the block to make room for it.
  - 3. The ring's colour comes from the page's own tokens and the app never picks a colour of its own.
  - 4. The ring stays visible against the page's own background and the app never draws a ring the same colour as the page.
  - 5. The app never shows the ring in a guest's view, because a guest has nothing to focus, on the rule in DSG-4800.
  - 6. The ring is drawn once, even when a block holds another block, and the app never stacks two rings.
  - 7. The app never moves the ring on its own while the user types.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: focused block, no focus.
- **Repo placement:** `apps/web/app/globals.css` for the focus styles; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-8800.
- **Acceptance:**
  - [ ] Ring on the focused block.
  - [ ] Block not shrunk.
  - [ ] Page's own colour.
  - [ ] Never in a guest view.
  - [ ] One ring only.
- **Test plan:** unit (focus class applied), manual script (tab into a block and read the ring against two page colours).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the focus styles at commit 37105ab and no rule covers a ring on a block.
- **Arabic and RTL:** The ring surrounds the block whole and does not sit on one side of it.

### DSG-20001 A block focused while the page scrolls

- **Parent / sub-features:** child of DSG-20000, children DSG-20001.1 (the scroll), DSG-20001.2 (the reader), DSG-20001.3 (limits)
- **What it does:** Keeps the focused block on screen while the user moves through the page, and never scrolls a block the user is not in.
- **Rules and edge cases:**
  - 1. Moving focus to a block below the screen scrolls the page until the block is fully shown and the app never leaves it half cut.
  - 2. The app never scrolls the page when focus stays in the block the user is in.
  - 3. A block taller than the screen keeps its own top in view and the app never jumps to its bottom.
  - 4. The app never scrolls a page the user is reading while another block gains focus.
  - 5. A page scrolled by the user's own hand keeps its place and the app never pulls it back to the focused block.
  - 6. The scroll that follows focus is short and the app never animates it over a long distance.
  - 7. A guest's page never scrolls because of another person's focus, on the rule in DSG-4800.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: block in view, block out of view.
- **Repo placement:** `apps/web/src/components` for the editor surface; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20000.
- **Acceptance:**
  - [ ] Focused block shown whole.
  - [ ] No scroll without focus.
  - [ ] Tall block keeps its top.
  - [ ] User's place kept.
  - [ ] Guest page still.
- **Test plan:** unit (scroll into view), manual script (tab through a long page).
- **Sources:** our design.
- **Baseline:** no rule covers the page scrolling to a focused block at commit 37105ab; focus styles are in `apps/web/app/globals.css`.
- **Arabic and RTL:** Direction independent.

### DSG-20002 The focus ring on a block a guest cannot edit

- **Parent / sub-features:** child of DSG-20000, children DSG-20002.1 (the guest), DSG-20002.2 (the owner), DSG-20002.3 (limits)
- **What it does:** Keeps a guest's keyboard from landing inside a block they may not edit, and never shows them a ring that suggests they can.
- **Rules and edge cases:**
  - 1. A guest's keyboard moves over the page's own links and controls and the app never puts focus inside a block they may not edit.
  - 2. The app never draws the editing ring for a guest, on the rule in DSG-20000.
  - 3. A block that holds a link still takes a guest's focus on the link alone and the app never rings the whole block.
  - 4. The owner is never told where a guest's focus is, on the rule in DSG-4200.
  - 5. A guest who is given edit access sees the ring from their next load and the app never adds it to a page already open.
  - 6. The app never shows a guest a control that would edit the page and the ring never sits on one.
  - 7. A guest who uses only a keyboard can still reach every link on the page, in the page's own order.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest view; states: link focused, nothing focused.
- **Repo placement:** `apps/web/app/globals.css` for the focus styles; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20000, DSG-4200.
- **Acceptance:**
  - [ ] No focus inside a locked block.
  - [ ] No ring for a guest.
  - [ ] Links reachable.
  - [ ] Owner not told.
  - [ ] Access change applies on load.
- **Test plan:** unit (guest focus order), manual script (tab through a page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a guest's focus order at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** The guest's focus order follows the page's own reading order in either direction.

### DSG-20003 A focus ring a page's colour hides

- **Parent / sub-features:** child of DSG-20000, children DSG-20003.1 (the colour), DSG-20003.2 (the reader), DSG-20003.3 (limits)
- **What it does:** Keeps the focus ring visible on a page whose own colour sits close to the ring's colour, and never solves it by changing the page.
- **Rules and edge cases:**
  - 1. Where the page's own colour is close to the ring's, the app draws the ring in the page's own contrast colour and never changes the page's background.
  - 2. The app never drops the ring to avoid a clash and never leaves the reader without a mark of where they are.
  - 3. The ring keeps the app's own contrast floor on every page, on the rule in DSG-13100.
  - 4. A page with an image behind the block still shows the ring, and the app never relies on the image's own colours.
  - 5. The app never outlines a block with a shadow alone, because a shadow disappears on some backgrounds.
  - 6. The ring's own thickness does not change with the page's colours.
  - 7. The app draws the same ring in a printed page's preview and never leaves it out, on the rule in DSG-19503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: ring on a light page, ring on a dark page.
- **Repo placement:** `apps/web/app/globals.css` for the focus styles; `packages/core/src/design-tokens/index.ts` for the contrast colours.
- **Dependencies:** DSG-20000.
- **Acceptance:**
  - [ ] Ring visible on any page colour.
  - [ ] Page unchanged.
  - [ ] Contrast floor kept.
  - [ ] Works over an image.
  - [ ] Same thickness.
- **Test plan:** unit (ring colour choice), manual script (focus a block on a page with a near colour).
- **Sources:** our design.
- **Baseline:** `packages/core/src/design-tokens/index.ts` holds the contrast colours at commit 37105ab and no rule covers the focus ring against a page colour.
- **Arabic and RTL:** Direction independent.

### DSG-20004 Moving focus from one block to the next

- **Parent / sub-features:** child of DSG-20000, children DSG-20004.1 (the move), DSG-20004.2 (the reader), DSG-20004.3 (limits)
- **What it does:** Moves the keyboard's focus from block to block in the page's own order, and never skips a block the reader could edit.
- **Rules and edge cases:**
  - 1. Moving to the next block follows the page's own order and the app never follows the order the blocks were created in.
  - 2. The app never skips a block the reader may edit, and never lands in a block the user hid, on the rule in DSG-14100.
  - 3. Moving past the last block leaves the page and the app never wraps around to the first.
  - 4. The app keeps the reader's place in the block when they come back to it and never puts the cursor at the start.
  - 5. A block that holds a table takes the reader into its cells and the app never jumps over the table to the next block.
  - 6. The app never moves focus because a block was deleted under the reader, and it moves to the block above instead.
  - 7. The order is the same for a reader using a screen reader.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: block focused, page focused.
- **Repo placement:** `apps/web/src/components` for the editor surface; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20000.
- **Acceptance:**
  - [ ] Page order followed.
  - [ ] Hidden blocks skipped.
  - [ ] No wrap around.
  - [ ] Place kept.
  - [ ] Deleted block handled.
- **Test plan:** unit (next block order), manual script (tab through a page with a table and a hidden block).
- **Sources:** our design.
- **Baseline:** no rule covers moving focus between blocks at commit 37105ab; the blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The order follows the page's own reading order, right to left or left to right.
