# 06.253 Page designer: a block the user frames with another

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that shows another page's block is DSG-20100, a block the user moves is DSG-24000, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25300 A block the user frames with another

- **Parent / sub-features:** child of DSG-24000, children DSG-25300.1 (the frame), DSG-25300.2 (the user), DSG-25300.3 (limits)
- **What it does:** Lets a user put a frame around a set of blocks so they move together, and never turns the frame into a block that holds its own words.
- **Rules and edge cases:**
  - 1. A frame holds the blocks the user puts inside it and moves them together, on the rule in DSG-24000.
  - 2. The app never gives a frame words of its own, on the rule in DSG-9200.
  - 3. A user who moves a frame keeps every block's own place inside it, on the rule in DSG-25301.
  - 4. The app never puts a block in a frame the user did not put there, on the rule in DSG-25304.
  - 5. A frame that holds one block shows as a frame all the same, on the rule in DSG-25300.
  - 6. The app never counts a frame as a block in the page's own count, on the rule in DSG-16104.
  - 7. A user who removes a frame keeps the blocks that were inside it, on the rule in DSG-25303.
- **Data:** the page's own blocks and their frames.
- **API and events:** none.
- **UI:** the page; states: framed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Blocks move together.
  - [ ] Frame has no words.
  - [ ] Inner places kept.
  - [ ] Nothing added.
  - [ ] Blocks kept on removal.
- **Test plan:** unit (frame stored), manual script (frame three blocks and move it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a frame.
- **Arabic and RTL:** The frame follows the page's own direction.

### DSG-25301 A block dragged out of a frame

- **Parent / sub-features:** child of DSG-25300, children DSG-25301.1 (the drag), DSG-25301.2 (the user), DSG-25301.3 (limits)
- **What it does:** Lets a user take one block out of a frame and never drags the rest of the frame with it.
- **Rules and edge cases:**
  - 1. A block dragged out of a frame lands where the user drops it, on the rule in DSG-24000.
  - 2. The app never moves the rest of the frame when one block leaves, on the rule in DSG-25300.
  - 3. A user who drags out the last block leaves an empty frame behind, on the rule in DSG-25303.
  - 4. The app never loses a block that was dragged out, on the rule in DSG-25304.
  - 5. A block dragged out keeps its own text and formatting, on the rule in DSG-9200.
  - 6. The app never counts the drag as two changes, on the rule in DSG-4300.
  - 7. A block dragged out of one frame into another belongs to the second only, on the rule in DSG-25300.
- **Data:** the page's own blocks and their frames.
- **API and events:** none.
- **UI:** the page; states: block out of frame.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25300.
- **Acceptance:**
  - [ ] Lands where dropped.
  - [ ] Rest stays.
  - [ ] Empty frame left.
  - [ ] Nothing lost.
  - [ ] One owner frame.
- **Test plan:** unit (drag path), manual script (drag a block out of a frame).
- **Sources:** our design.
- **Baseline:** no rule covers a block dragged out of a frame at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25302 A frame in a page a guest reads

- **Parent / sub-features:** child of DSG-25300, children DSG-25302.1 (the guest), DSG-25302.2 (the user), DSG-25302.3 (limits)
- **What it does:** Shows a guest the frame's own line around its blocks and never the editor's own handles.
- **Rules and edge cases:**
  - 1. A guest sees a frame's own line around its blocks, on the rule in DSG-25300.
  - 2. The app never shows a guest the frame's own handles or drag points, on the rule in DSG-21503.
  - 3. A user who shares a page with a frame sees the same line in the preview, on the rule in DSG-21304.
  - 4. The app never shows a guest an empty frame, on the rule in DSG-25303.
  - 5. A guest who prints a page with a frame prints the line only when the frame asks, on the rule in DSG-20104.
  - 6. The app never lets a guest move a frame, on the rule in DSG-21503.
  - 7. A guest link that expired shows no frame at all, on the rule in DSG-18100.
- **Data:** the page's own blocks and their frames.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Handles hidden.
  - [ ] Preview matches.
  - [ ] No empty frame.
  - [ ] Not movable.
- **Test plan:** unit (guest path), manual script (open a shared page with a frame).
- **Sources:** our design.
- **Baseline:** no rule covers a frame a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25303 A frame the user removes

- **Parent / sub-features:** child of DSG-25300, children DSG-25303.1 (the removal), DSG-25303.2 (the user), DSG-25303.3 (limits)
- **What it does:** Removes a frame's own line and keeps its blocks where they were, and never takes the blocks with it.
- **Rules and edge cases:**
  - 1. Removing a frame keeps every block inside it, on the rule in DSG-25300.
  - 2. The app never deletes a block because its frame went, on the rule in DSG-9200.
  - 3. A user who removes a frame finds the blocks in the same order, on the rule in DSG-21101.
  - 4. The app never keeps the frame's own line on the page, on the rule in DSG-25302.
  - 5. A removed frame leaves the page's own count of blocks as it was, on the rule in DSG-16104.
  - 6. The app never asks the user to confirm a removal they asked for, on the rule in DSG-25300.
  - 7. An empty frame removed leaves nothing on the page, on the rule in DSG-25301.
- **Data:** the page's own blocks and their frames.
- **API and events:** none.
- **UI:** the page; states: frame removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25300.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Order kept.
  - [ ] Line gone.
  - [ ] Count unchanged.
  - [ ] Empty frame gone.
- **Test plan:** unit (removal path), manual script (remove a frame with three blocks).
- **Sources:** our design.
- **Baseline:** no rule covers a frame the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25304 What a frame never changes

- **Parent / sub-features:** child of DSG-25300, children DSG-25304.1 (the limits), DSG-25304.2 (the user), DSG-25304.3 (limits)
- **What it does:** Keeps a frame a way to move blocks together, and never a change to what they say, where they sit in the page, or what a reader sees.
- **Rules and edge cases:**
  - 1. A frame never changes a block's own text, on the rule in DSG-9200.
  - 2. A frame never changes a block's own place in the page's own order, on the rule in DSG-21101.
  - 3. A frame never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A frame never changes the page's own outline, on the rule in DSG-14500.
  - 5. A frame never changes a block's own links, on the rule in DSG-6600.
  - 6. A frame never changes what a search inside the page finds, on the rule in DSG-21101.
  - 7. A frame never reaches another page with its blocks, on the rule in DSG-9400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any frame.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25300.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Order untouched.
  - [ ] Count unchanged.
  - [ ] Outline unchanged.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the frame), manual script (frame blocks and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a frame never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
