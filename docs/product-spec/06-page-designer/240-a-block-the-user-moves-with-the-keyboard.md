# 06.240 Page designer: a block the user moves with the keyboard

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block dragged over another is DSG-14900, the block order is DSG-21101, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24000 A block the user moves with the keyboard

- **Parent / sub-features:** child of DSG-21101, children DSG-24000.1 (the move), DSG-24000.2 (the user), DSG-24000.3 (limits)
- **What it does:** Lets a user move a block up or down the page without a mouse, and never moves a block the user did not pick.
- **Rules and edge cases:**
  - 1. A move takes the block the user picked and puts it one place up or down, on the rule in DSG-21101.
  - 2. The app never moves a block the user did not pick, on the rule in DSG-24001.
  - 3. A user who moves a block to the top or the bottom of the page finds it there, on the rule in DSG-21101.
  - 4. The app never leaves the keyboard's own place on a block that moved away.
  - 5. A move shows on the page at once and the app never makes the user save it, on the rule in DSG-4300.
  - 6. The app never moves a block into another block's own text.
  - 7. A block the user moves keeps its own text, its own title, and its own comments, on the rule in DSG-20800.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: moving with keys.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-21101.
- **Acceptance:**
  - [ ] Picked block moves.
  - [ ] One place at a time.
  - [ ] Top and bottom work.
  - [ ] Nothing else moves.
  - [ ] Comments kept.
- **Test plan:** unit (order after a move), manual script (move a block with the keyboard only).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's blocks at commit 37105ab and no rule covers a move by keyboard.
- **Arabic and RTL:** The up and down keys follow the page's own reading order.

### DSG-24001 A move the user cancels

- **Parent / sub-features:** child of DSG-24000, children DSG-24001.1 (the cancel), DSG-24001.2 (the user), DSG-24001.3 (limits)
- **What it does:** Puts a block back where it was when a user cancels a move, and never leaves the page half moved.
- **Rules and edge cases:**
  - 1. A cancelled move leaves the page as it was before the user started, on the rule in DSG-24000.
  - 2. The app never keeps a block between two places.
  - 3. A user who cancels sees the keyboard's own place back on the block they picked.
  - 4. The app never writes a cancelled move into the page's own history, on the rule in DSG-4300.
  - 5. A move cancelled after several steps returns to the place the block started, not the last step.
  - 6. The app never shows a line about the cancel.
  - 7. A cancelled move leaves the page's own count of blocks alone, on the rule in DSG-16104.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: move cancelled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Page as before.
  - [ ] Nothing between places.
  - [ ] Place back.
  - [ ] History clean.
  - [ ] Nothing said.
- **Test plan:** unit (cancel restores), manual script (move a block three steps and cancel).
- **Sources:** our design.
- **Baseline:** no rule covers a move the user cancels at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24002 A move across a tab

- **Parent / sub-features:** child of DSG-24000, children DSG-24002.1 (the tabs), DSG-24002.2 (the user), DSG-24002.3 (limits)
- **What it does:** Lets a user move a block from one tab of a page into another, and never leaves it in both.
- **Rules and edge cases:**
  - 1. A block moved into another tab leaves the tab it came from, on the rule in DSG-23600.
  - 2. The app never keeps the block in two tabs at once.
  - 3. A user who moves a block to a tab they cannot see finds it there when they open it.
  - 4. The app never reorders the tab it moved into beyond the block's own place.
  - 5. A move into a tab keeps the block's own title, on the rule in DSG-23900.
  - 6. The app never moves a block into a tab the user cannot change, on the rule in DSG-21503.
  - 7. A move across tabs shows in the page's own history as one change, on the rule in DSG-4300.
- **Data:** the page's own blocks and their tabs.
- **API and events:** none.
- **UI:** the page; states: moved across tabs.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Gone from the old tab.
  - [ ] In the new one.
  - [ ] Title kept.
  - [ ] One change recorded.
  - [ ] No copy left.
- **Test plan:** unit (tab of a block), manual script (move a block from one tab to another).
- **Sources:** our design.
- **Baseline:** no rule covers a move across a tab at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24003 A move on a page two people change

- **Parent / sub-features:** child of DSG-24000, children DSG-24003.1 (the other person), DSG-24003.2 (the user), DSG-24003.3 (limits)
- **What it does:** Keeps one person's move from overwriting another person's edit, and never drops either one silently.
- **Rules and edge cases:**
  - 1. A move made while another person edits a different block keeps both changes, on the rule in DSG-7000.
  - 2. A move made while another person moves the same block leaves one order and the app never keeps both, on the rule in DSG-21101.
  - 3. The user sees the order that stands and the app never hides which one won.
  - 4. The app never merges two orders into one that neither person asked for.
  - 5. A person whose move lost can move the block again.
  - 6. The app never shows a line about the conflict on the page's own text.
  - 7. A move and an edit on the same block both stand if they touch different parts, on the rule in DSG-7000.
- **Data:** the page's own blocks and their order.
- **API and events:** none.
- **UI:** the page; states: two people moving.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Both changes kept.
  - [ ] One order only.
  - [ ] Winner shown.
  - [ ] No invented order.
  - [ ] Retry possible.
- **Test plan:** unit (order conflict), manual script (move the same block from two windows).
- **Sources:** our design.
- **Baseline:** no rule covers a move while another person edits at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24004 What a keyboard move never changes

- **Parent / sub-features:** child of DSG-24000, children DSG-24004.1 (the limits), DSG-24004.2 (the user), DSG-24004.3 (limits)
- **What it does:** Keeps a move a change to where a block sits, and never a change to what it says or to another reader's own view.
- **Rules and edge cases:**
  - 1. A move never changes a block's own text, on the rule in DSG-9200.
  - 2. A move never changes a block's own comments, on the rule in DSG-20800.
  - 3. A move never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A move never changes what a copy or a printout holds beyond the new order, on the rule in DSG-20104.
  - 5. A move never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 6. A move never changes what a search inside the page finds, on the rule in DSG-21101.
  - 7. A move never changes the page's own outline unless a heading moved with it, on the rule in DSG-14500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-24000.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Comments untouched.
  - [ ] Count unchanged.
  - [ ] Print shows the new order.
  - [ ] Outline honest.
- **Test plan:** unit (no stored change beyond order), manual script (move a block and read its own text).
- **Sources:** our design.
- **Baseline:** no rule covers what a keyboard move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
