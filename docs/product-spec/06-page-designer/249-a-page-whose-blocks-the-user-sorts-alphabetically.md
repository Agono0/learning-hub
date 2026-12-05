# 06.249 Page designer: a page whose blocks the user sorts alphabetically

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block order is DSG-21101, a block the user moves with the keyboard is DSG-24000, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24900 A page whose blocks the user sorts alphabetically

- **Parent / sub-features:** child of DSG-21101, children DSG-24900.1 (the sort), DSG-24900.2 (the user), DSG-24900.3 (limits)
- **What it does:** Lets a user put a page's blocks in the order of their own first words, and never changes a block's own text.
- **Rules and edge cases:**
  - 1. A sort puts the blocks in the order of their own first words, on the rule in DSG-21101.
  - 2. The app never changes a block's own text through a sort, on the rule in DSG-9200.
  - 3. A user who sorts sees the new order at once and the app never makes them save it, on the rule in DSG-4300.
  - 4. The app never sorts blocks by anything but their own first words, on the rule in DSG-24901.
  - 5. A block whose own first word is a number sorts by the number's own value.
  - 6. The app never sorts a block into a tab it does not belong to, on the rule in DSG-23600.
  - 7. A sort the user undoes puts every block back, on the rule in DSG-24902.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: sorted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-21101.
- **Acceptance:**
  - [ ] Sorted by first words.
  - [ ] Text untouched.
  - [ ] New order at once.
  - [ ] Tabs respected.
  - [ ] Undo restores.
- **Test plan:** unit (sort order), manual script (sort a page of ten blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's blocks at commit 37105ab and no rule covers a sort.
- **Arabic and RTL:** The order follows the page's own direction.

### DSG-24901 A sort that puts a block in a new place

- **Parent / sub-features:** child of DSG-24900, children DSG-24901.1 (the place), DSG-24901.2 (the user), DSG-24901.3 (limits)
- **What it does:** Keeps a sorted block's own title and comments with it, and never leaves either behind in the old place.
- **Rules and edge cases:**
  - 1. A sorted block takes its own title with it, on the rule in DSG-23900.
  - 2. The app never leaves a comment pointing at the place the block used to hold, on the rule in DSG-18000.
  - 3. A block sorted to the page's own top keeps its own text, on the rule in DSG-24900.
  - 4. The app never changes a block's own kind through a sort.
  - 5. A block whose own mark as reviewed sorts with the block, on the rule in DSG-24100.
  - 6. The app never moves a block's own file to another block, on the rule in DSG-15000.
  - 7. A sorted block keeps its own links pointing where they pointed, on the rule in DSG-6600.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: block sorted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24900.
- **Acceptance:**
  - [ ] Title moves.
  - [ ] Comments follow.
  - [ ] Mark follows.
  - [ ] Files stay with it.
  - [ ] Links kept.
- **Test plan:** unit (block parts after a sort), manual script (sort a page with titled and commented blocks).
- **Sources:** our design.
- **Baseline:** no rule covers a sort that moves a block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24902 A sort the user undoes

- **Parent / sub-features:** child of DSG-24900, children DSG-24902.1 (the undo), DSG-24902.2 (the user), DSG-24902.3 (limits)
- **What it does:** Puts a page's blocks back in the order they held before a sort, and never leaves half of it sorted.
- **Rules and edge cases:**
  - 1. An undone sort restores the order every block held before it, on the rule in DSG-24900.
  - 2. The app never leaves some blocks sorted and some not.
  - 3. A user who undoes a sort after adding a block finds the new block where they put it.
  - 4. The app never writes a sort the user undid into the page's own history, on the rule in DSG-4300.
  - 5. A sort undone after two sorts restores the order before the first one.
  - 6. The app never shows a line about the undo.
  - 7. An undone sort leaves the page's own count of blocks alone, on the rule in DSG-16104.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: sort undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24900.
- **Acceptance:**
  - [ ] Every block back.
  - [ ] Nothing half sorted.
  - [ ] New block kept.
  - [ ] History clean.
  - [ ] Two sorts undone.
- **Test plan:** unit (undo order), manual script (sort a page and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a sort the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24903 A sort and the page's own outline

- **Parent / sub-features:** child of DSG-24900, children DSG-24903.1 (the outline), DSG-24903.2 (the user), DSG-24903.3 (limits)
- **What it does:** Keeps a page's outline in the sorted order, and never leaves a heading pointing at the wrong place.
- **Rules and edge cases:**
  - 1. A sorted page shows its outline in the new order, on the rule in DSG-14500.
  - 2. The app never keeps a heading in the outline's own old place, on the rule in DSG-24900.
  - 3. A user who picks a heading after a sort reaches the block in its new place.
  - 4. The app never changes a heading's own level through a sort, on the rule in DSG-23901.
  - 5. A block sorted above a heading keeps its own level, on the rule in DSG-23901.
  - 6. The app never adds a heading to the outline that the user did not mark, on the rule in DSG-23900.
  - 7. A page whose outline is closed keeps its sorted order when it opens, on the rule in DSG-22800.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: sorted with headings.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24900.
- **Acceptance:**
  - [ ] Outline in the new order.
  - [ ] Nothing stale.
  - [ ] Picks reach blocks.
  - [ ] Levels kept.
  - [ ] Nothing added.
- **Test plan:** unit (outline after a sort), manual script (sort a page with headings and open the outline).
- **Sources:** our design.
- **Baseline:** no rule covers a sort and the page's outline at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24904 What a sort never changes

- **Parent / sub-features:** child of DSG-24900, children DSG-24904.1 (the limits), DSG-24904.2 (the user), DSG-24904.3 (limits)
- **What it does:** Keeps a sort a change to where blocks sit, and never a change to what they say or to what a guest sees beyond the order.
- **Rules and edge cases:**
  - 1. A sort never changes a block's own text, on the rule in DSG-9200.
  - 2. A sort never changes a block's own comments, on the rule in DSG-18000.
  - 3. A sort never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A sort never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A sort never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A sort never changes what a copy or a printout holds beyond the new order, on the rule in DSG-20104.
  - 7. A sort never changes a tab's own name, on the rule in DSG-23601.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any sort.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24900.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Comments untouched.
  - [ ] Count unchanged.
  - [ ] Search unchanged.
  - [ ] Tab names kept.
- **Test plan:** unit (no stored change beyond the order), manual script (sort a page and read its blocks).
- **Sources:** our design.
- **Baseline:** no rule covers what a sort never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
