# 06.207 Page designer: blocks the user groups together

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block kinds are DSG-8800 and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-20700 Blocks the user groups together

- **Parent / sub-features:** child of DSG-8800, children DSG-20700.1 (the group), DSG-20700.2 (the reader), DSG-20700.3 (limits)
- **What it does:** Lets a user put several blocks into one group so they move together, without changing any block's own content.
- **Rules and edge cases:**
  - 1. The user puts blocks in a group and the app never changes the text, image or settings of any block in it.
  - 2. The group keeps the blocks in the page's own order and the app never reorders them by when they were added.
  - 3. The app never puts a block in two groups.
  - 4. A group of one block is allowed and the app never merges it with a group beside it.
  - 5. The app never shows the group to a guest as a group, on the rule in DSG-20702.
  - 6. The app never counts a group as a block in the page's own word count, on the rule in DSG-16100.
  - 7. The app never writes a group into the page's history as a change to each block, on the rule in DSG-2200.
- **Data:** the group and the blocks in it.
- **API and events:** none.
- **UI:** the page; states: loose blocks, one group.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks and their groups.
- **Dependencies:** DSG-8800.
- **Acceptance:**
  - [ ] Content unchanged.
  - [ ] Page order kept.
  - [ ] One group per block.
  - [ ] Group of one allowed.
  - [ ] Nothing in the history.
- **Test plan:** unit (group membership), manual script (group three blocks and read them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks at commit 37105ab and no rule covers grouping them.
- **Arabic and RTL:** The group keeps the page's own reading order in either direction.

### DSG-20701 A group the user moves

- **Parent / sub-features:** child of DSG-20700, children DSG-20701.1 (the move), DSG-20701.2 (the page), DSG-20701.3 (limits)
- **What it does:** Moves a group as one thing, and keeps every block inside it where it sat relative to the others.
- **Rules and edge cases:**
  - 1. Moving a group moves every block in it and the app never leaves one behind.
  - 2. The blocks keep their own places inside the group and the app never re-lays them out.
  - 3. The app never lets a group overlap another group and pushes the page's own layout apart instead.
  - 4. A group dragged past the page's edge stops at the edge and the app never drops a block outside it.
  - 5. The app never resizes a block to fit the group's new place.
  - 6. Moving a group is one step the user can undo, and the app puts every block back with it.
  - 7. A group moved on a page two people edit follows the order of the moves and the app never applies both, on the rule in DSG-7000.
- **Data:** the group and the blocks in it.
- **API and events:** none.
- **UI:** the page; states: before the move, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks and their groups.
- **Dependencies:** DSG-20700.
- **Acceptance:**
  - [ ] Every block moves.
  - [ ] Places kept.
  - [ ] No overlap.
  - [ ] Edge respected.
  - [ ] Undo restores.
- **Test plan:** unit (group move), manual script (drag a group across the page).
- **Sources:** our design.
- **Baseline:** no rule covers moving a group at commit 37105ab; groups are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The move follows the page's own direction.

### DSG-20702 A group a guest reads

- **Parent / sub-features:** child of DSG-20700, children DSG-20702.1 (the guest), DSG-20702.2 (the group), DSG-20702.3 (limits)
- **What it does:** Draws a group for a guest as its blocks were laid out, and never shows them a group control.
- **Rules and edge cases:**
  - 1. A guest sees the blocks where the group put them and the app never draws an outline round them.
  - 2. The app never shows a guest a group control, on the rule in DSG-4200.
  - 3. The app never tells a guest that blocks belong together.
  - 4. A group the owner hides from the page is hidden for a guest too, on the rule in DSG-14100.
  - 5. A guest who prints the page prints the blocks where they sat, on the rule in DSG-19503.
  - 6. The app never sends a guest the group's own settings.
  - 7. The app never tells the owner that a guest read a group.
- **Data:** the group and the blocks in it.
- **API and events:** none.
- **UI:** the guest view; states: blocks drawn.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the groups; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20700, DSG-4200.
- **Acceptance:**
  - [ ] No outline.
  - [ ] No control.
  - [ ] Hidden group hidden.
  - [ ] Print matches.
  - [ ] Nothing reported.
- **Test plan:** unit (guest render), manual script (open a guest link to a page with a group).
- **Sources:** our design.
- **Baseline:** no rule covers a group in a guest view at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** Direction independent.

### DSG-20703 A block that leaves a group

- **Parent / sub-features:** child of DSG-20700, children DSG-20703.1 (the leaving), DSG-20703.2 (the page), DSG-20703.3 (limits)
- **What it does:** Takes one block out of a group and leaves the rest of the group as it was.
- **Rules and edge cases:**
  - 1. A block taken out of a group stays where it is on the page and the app never moves it to the end.
  - 2. The rest of the group keeps its own places and the app never re-lays it out.
  - 3. The app never deletes the block when it leaves the group.
  - 4. A group left with one block stays a group and the app never dissolves it on its own.
  - 5. A group left with no blocks is removed and the app says nothing about it.
  - 6. The app never keeps the block's own membership in its settings after it leaves.
  - 7. Taking a block out is one step the user can undo, and the app puts it back in the group where it was.
- **Data:** the group and the blocks in it.
- **API and events:** none.
- **UI:** the page; states: in the group, out.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the groups.
- **Dependencies:** DSG-20700.
- **Acceptance:**
  - [ ] Block stays in place.
  - [ ] Group kept.
  - [ ] Block kept.
  - [ ] Empty group removed.
  - [ ] Undo restores.
- **Test plan:** unit (membership after leaving), manual script (take a block out of a group and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a block leaving a group at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-20704 A group printed

- **Parent / sub-features:** child of DSG-20700, children DSG-20704.1 (the print), DSG-20704.2 (the paper), DSG-20704.3 (limits)
- **What it does:** Prints a group's blocks together on one sheet where the paper allows, and never splits them without a mark.
- **Rules and edge cases:**
  - 1. The printed page keeps a group's blocks together and the app never prints the outline round them.
  - 2. Where the paper forces a split, the app breaks the group at a block's own edge and never through a block.
  - 3. The app never shrinks the group to fit one sheet, on the rule in DSG-17700.
  - 4. The blocks keep their own order on paper and the app never reorders them to fill the sheet.
  - 5. A group the owner hid is not printed.
  - 6. The app prints a group the same way twice.
  - 7. The app never prints a group's own settings or its name.
- **Data:** none beyond the page.
- **API and events:** none.
- **UI:** the print output; states: one sheet, split.
- **Repo placement:** `apps/web/app/globals.css` for the print rules; db repo `packages/db/src/repos/canvas.ts` for the groups.
- **Dependencies:** DSG-20700.
- **Acceptance:**
  - [ ] Blocks together.
  - [ ] No outline.
  - [ ] Split at a block edge.
  - [ ] Order kept.
  - [ ] Same twice.
- **Test plan:** manual script (print a page with a tall group), unit (split point).
- **Sources:** our design.
- **Baseline:** `apps/web/app/globals.css` holds the print rules at commit 37105ab and no rule covers a group.
- **Arabic and RTL:** Direction independent.
