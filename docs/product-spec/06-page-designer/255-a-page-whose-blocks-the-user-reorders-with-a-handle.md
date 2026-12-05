# 06.255 Page designer: a page whose own blocks the user reorders with a handle

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user moves with the keyboard is DSG-24000, the block order is DSG-21101, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25500 A page whose own blocks the user reorders with a handle

- **Parent / sub-features:** child of DSG-24000, children DSG-25500.1 (the handle), DSG-25500.2 (the user), DSG-25500.3 (limits)
- **What it does:** Lets a user drag a block by its own handle to a new place in the page, and never moves a block the user did not take hold of.
- **Rules and edge cases:**
  - 1. A handle drag puts the block where the user lets go, on the rule in DSG-24000.
  - 2. The app never moves a block whose handle the user did not take, on the rule in DSG-21101.
  - 3. A user who drags a block sees the gap it will land in before they let go, on the rule in DSG-25501.
  - 4. The app never changes the block's own text through a drag, on the rule in DSG-9200.
  - 5. A page whose own blocks the user drags keeps its own count of blocks, on the rule in DSG-16104.
  - 6. The app never counts a drag as two changes, on the rule in DSG-4300.
  - 7. A drag the user undoes puts the block back where it was, on the rule in DSG-25502.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: dragging.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Lands where let go.
  - [ ] Only the held block moves.
  - [ ] Gap shown.
  - [ ] Text untouched.
  - [ ] Undo restores.
- **Test plan:** unit (drag order), manual script (drag a block by its handle).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a handle drag.
- **Arabic and RTL:** The handle sits on the side the page's direction puts it.

### DSG-25501 A handle drag that lands between two blocks

- **Parent / sub-features:** child of DSG-25500, children DSG-25501.1 (the landing), DSG-25501.2 (the user), DSG-25501.3 (limits)
- **What it does:** Puts a dragged block exactly between the two blocks the user aimed at, and never at the end of the page by accident.
- **Rules and edge cases:**
  - 1. A block let go between two blocks lands between them, on the rule in DSG-25500.
  - 2. The app never drops a dragged block at the page's own end when the user aimed between two, on the rule in DSG-21101.
  - 3. A user who drags to the very top of the page puts the block first, on the rule in DSG-25501.
  - 4. The app never reorders the blocks around the dragged one, on the rule in DSG-21101.
  - 5. A drag that ends on a block rather than a gap puts the block beside it, on the rule in DSG-25501.
  - 6. The app never needs the user to aim at a gap smaller than the block itself.
  - 7. A drag that ends where it started leaves the page as it was, on the rule in DSG-25500.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: landing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Lands between.
  - [ ] Never at the end by accident.
  - [ ] Top works.
  - [ ] Neighbours keep order.
  - [ ] Same place is a no op.
- **Test plan:** unit (landing rules), manual script (drag a block into a narrow gap).
- **Sources:** our design.
- **Baseline:** no rule covers a drag that lands between two blocks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25502 A reorder the user undoes

- **Parent / sub-features:** child of DSG-25500, children DSG-25502.1 (the undo), DSG-25502.2 (the user), DSG-25502.3 (limits)
- **What it does:** Puts a dragged block back where it started and never leaves the page half reordered.
- **Rules and edge cases:**
  - 1. An undone drag restores the order every block held before it, on the rule in DSG-25500.
  - 2. The app never leaves the dragged block in a third place.
  - 3. A user who undoes a drag after typing in a block keeps what they typed, on the rule in DSG-9200.
  - 4. The app never writes an undone drag into the page's own history, on the rule in DSG-4300.
  - 5. A user who undoes two drags restores the order before the first one.
  - 6. The app never shows a line about the undo, on the rule in DSG-25500.
  - 7. An undone drag leaves the page's own count of blocks alone, on the rule in DSG-16104.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: drag undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Order restored.
  - [ ] Nothing in a third place.
  - [ ] Typing kept.
  - [ ] History clean.
  - [ ] Two drags undone.
- **Test plan:** unit (undo path), manual script (drag a block and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a reorder the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25503 A reorder on a page a guest reads

- **Parent / sub-features:** child of DSG-25500, children DSG-25503.1 (the guest), DSG-25503.2 (the user), DSG-25503.3 (limits)
- **What it does:** Shows a guest the order the user left the page in and never the order a drag passed through.
- **Rules and edge cases:**
  - 1. A guest sees the order the user left the page in, on the rule in DSG-21503.
  - 2. The app never shows a guest an order from the middle of a drag, on the rule in DSG-25500.
  - 3. A user who shares a page after a drag sees the new order in the preview, on the rule in DSG-21304.
  - 4. The app never lets a guest drag a block, on the rule in DSG-21503.
  - 5. A guest who prints a page after a drag prints the new order, on the rule in DSG-20104.
  - 6. The app never sends a guest the page's own order from before the drag, on the rule in DSG-25500.
  - 7. A guest link that expired shows no order at all, on the rule in DSG-18100.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Left order shown.
  - [ ] Nothing mid drag.
  - [ ] Preview matches.
  - [ ] Not draggable.
  - [ ] Print matches.
- **Test plan:** unit (guest path), manual script (drag a block and open the guest link).
- **Sources:** our design.
- **Baseline:** no rule covers a reorder a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25504 What a reorder never changes

- **Parent / sub-features:** child of DSG-25500, children DSG-25504.1 (the limits), DSG-25504.2 (the user), DSG-25504.3 (limits)
- **What it does:** Keeps a reorder a change to where blocks sit, and never a change to what they say or to what a reader sees beyond the order.
- **Rules and edge cases:**
  - 1. A reorder never changes a block's own text, on the rule in DSG-9200.
  - 2. A reorder never changes a block's own comments, on the rule in DSG-18000.
  - 3. A reorder never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A reorder never changes the page's own outline beyond its own order, on the rule in DSG-14500.
  - 5. A reorder never changes a block's own links, on the rule in DSG-6600.
  - 6. A reorder never changes a block's own mark as reviewed, on the rule in DSG-24100.
  - 7. A reorder never changes what a search inside the page finds, on the rule in DSG-21101.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any reorder.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25500.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Comments untouched.
  - [ ] Count unchanged.
  - [ ] Links kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the order), manual script (drag a block and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a reorder never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
