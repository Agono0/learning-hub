# 06.287 Page designer: a page whose own blocks the user drags with a finger on a tablet

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Moving a block with the arrow keys is DSG-11600, selecting text by touch is DSG-16400, and block order lives in `packages/db/src/repos/canvas.ts`.

### DSG-28700 A page whose own blocks the user drags with a finger on a tablet

- **Parent / sub-features:** child of DSG-11600, children DSG-28700.1 (the finger drag), DSG-28700.2 (the reader), DSG-28700.3 (limits)
- **What it does:** Moves a block with a finger held on its handle, and never scrolls the page instead of moving the block.
- **Rules and edge cases:**
  - 1. A finger held on a block's own handle picks the block up, on the rule in DSG-11600.
  - 2. The app never scrolls the page when the finger went down on a handle, on the rule in DSG-28704.
  - 3. A user who drags to the edge of the screen sees the page scroll and the block follow, on the rule in DSG-28700.
  - 4. The app never drops a block between two blocks it cannot fit between, on the rule in DSG-28704.
  - 5. A user who lifts the finger sees the block land where the gap was shown, on the rule in DSG-28700.
  - 6. The app never moves a block the user has locked, on the rule in DSG-15000.
  - 7. A user who drags a block out of the page sees it come back, on the rule in DSG-28701.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page on a tablet; states: dragging with a finger.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own block order.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Handle picks up the block.
  - [ ] No scroll while dragging.
  - [ ] Edge scroll works.
  - [ ] Lands in the shown gap.
  - [ ] Locked block stays.
- **Test plan:** unit (finger drag path), manual script (drag a block up and down a long page on a tablet).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own block order at commit 37105ab and no rule covers dragging a block with a finger.
- **Arabic and RTL:** The handle sits on the side the page's own direction starts from.

### DSG-28701 A block the user drags out of the page

- **Parent / sub-features:** child of DSG-28700, children DSG-28701.1 (the drop outside), DSG-28701.2 (the reader), DSG-28701.3 (limits)
- **What it does:** Brings a block back when the user's finger leaves the page with it, and never deletes a block by dragging it away.
- **Rules and edge cases:**
  - 1. A block dragged past the page's own edge comes back to where it was, on the rule in DSG-28700.
  - 2. The app never deletes a block because the finger left the page, on the rule in DSG-28704.
  - 3. A user who drags a block over the page's own edge sees it stop at the edge, on the rule in DSG-28701.
  - 4. The app never asks the user whether to delete the block after a drag, on the rule in DSG-28701.
  - 5. A reader sees the page unchanged after an abandoned drag, on the rule in DSG-28702.
  - 6. The app never counts an abandoned drag as a move, on the rule in DSG-28704.
  - 7. A user who wants a block gone deletes it from its own menu, on the rule in DSG-15400.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page on a tablet; states: dragged past the edge.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own block order.
- **Dependencies:** DSG-28700.
- **Acceptance:**
  - [ ] Block comes back.
  - [ ] Nothing deleted.
  - [ ] Stops at the edge.
  - [ ] No delete question.
  - [ ] Not counted as a move.
- **Test plan:** unit (outside drop path), manual script (drag a block past the page edge and lift).
- **Sources:** our design.
- **Baseline:** no rule covers a block the user drags out of the page at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28702 A drag the user's palm starts

- **Parent / sub-features:** child of DSG-28700, children DSG-28702.1 (the palm), DSG-28702.2 (the reader), DSG-28702.3 (limits)
- **What it does:** Ignores a touch the tablet reports as a palm, and never moves a block because the user rested a hand on the screen.
- **Rules and edge cases:**
  - 1. A touch the tablet reports as a palm never picks a block up, on the rule in DSG-28700.
  - 2. The app never moves a block because a hand rested on the page, on the rule in DSG-28704.
  - 3. A user who writes with a stylus sees a resting hand move nothing, on the rule in DSG-27200.
  - 4. The app never treats two touches as a drag when neither is on a handle, on the rule in DSG-28702.
  - 5. A reader sees no change from a palm touch, on the rule in DSG-28702.
  - 6. The app never counts a palm touch as a tap on a block, on the rule in DSG-28704.
  - 7. A user whose tablet does not report palms sees the drag work as any other, on the rule in DSG-28700.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page on a tablet; states: palm touch.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own block order.
- **Dependencies:** DSG-28700.
- **Acceptance:**
  - [ ] Palm never drags.
  - [ ] Resting hand moves nothing.
  - [ ] Two touches without a handle do nothing.
  - [ ] Not counted as a tap.
  - [ ] Drag works without palm data.
- **Test plan:** unit (palm path), manual script (rest a hand on the page while writing with a stylus).
- **Sources:** our design.
- **Baseline:** no rule covers a drag the user's palm starts at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28703 A drag of two blocks at once

- **Parent / sub-features:** child of DSG-28700, children DSG-28703.1 (the pair), DSG-28703.2 (the reader), DSG-28703.3 (limits)
- **What it does:** Moves two blocks the user has picked together with one finger drag, and never separates them on the way.
- **Rules and edge cases:**
  - 1. Two picked blocks move together and keep their own order, on the rule in DSG-28700.
  - 2. The app never separates two picked blocks through a drag, on the rule in DSG-28704.
  - 3. A user who picks two blocks far apart sees them land together, on the rule in DSG-28703.
  - 4. The app never leaves a gap where a picked block was, on the rule in DSG-28703.
  - 5. A reader sees the page close the gap at once, on the rule in DSG-28702.
  - 6. The app never counts a two block drag as two moves, on the rule in DSG-28704.
  - 7. A user who picks a block already inside a group sees the whole group move, on the rule in DSG-20700.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page on a tablet; states: two blocks picked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own block order.
- **Dependencies:** DSG-28700.
- **Acceptance:**
  - [ ] Both move together.
  - [ ] Order kept.
  - [ ] Land together.
  - [ ] No gap left.
  - [ ] One move recorded.
- **Test plan:** unit (multi pick path), manual script (pick two blocks and drag them with one finger).
- **Sources:** our design.
- **Baseline:** no rule covers a drag of two blocks at once at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28704 What a finger drag never changes

- **Parent / sub-features:** child of DSG-28700, children DSG-28704.1 (the limits), DSG-28704.2 (the reader), DSG-28704.3 (limits)
- **What it does:** Keeps a drag a matter of where blocks sit, and never a change to their own content or to the page's own settings.
- **Rules and edge cases:**
  - 1. A drag never changes a block's own words or data, on the rule in DSG-3400.
  - 2. A drag never changes a block's own settings, on the rule in DSG-8600.
  - 3. A drag never changes the page's own title or address, on the rule in DSG-28704.
  - 4. A drag never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A drag never changes a comment's own place on a block, on the rule in DSG-4400.
  - 6. A drag never changes the reading order a screen reader follows, on the rule in `packages/core/src/a11y.ts`.
  - 7. A drag never changes another editor's own cursor on the page, on the rule in DSG-6100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any drag.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own block order.
- **Dependencies:** DSG-28700.
- **Acceptance:**
  - [ ] Content kept.
  - [ ] Settings kept.
  - [ ] Title kept.
  - [ ] Search unchanged.
  - [ ] Reading order kept.
- **Test plan:** unit (no stored change beyond the order), manual script (drag a block and compare its fields).
- **Sources:** our design.
- **Baseline:** no rule covers what a finger drag never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.
