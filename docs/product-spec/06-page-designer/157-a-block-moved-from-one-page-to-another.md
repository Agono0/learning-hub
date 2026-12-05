# 06.157 Page designer: a block moved from one page to another

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Copying a block to another page is DSG-9400 and undoing an edit across two pages is DSG-13700. Blocks are written through `packages/db/src/repos/canvas.ts`.

### DSG-15700 A block moved from one page to another

- **Parent / sub-features:** child of DSG-9400, children DSG-15700.1 (the move), DSG-15700.2 (the two pages), DSG-15700.3 (limits)
- **What it does:** Takes a block out of one page and puts it in another as one action, so it is never in two places or none.
- **Rules and edge cases:**
  - 1. A move takes the block out of the page it was in and the app never leaves a copy behind.
  - 2. The app never shows the block in both pages at any point.
  - 3. The app keeps the block's own settings and its id through the move.
  - 4. The app puts the block where the user dropped it in the second page and the app never appends it at the end.
  - 5. The app never counts the move as a new block in the page's count, on the rule in DSG-4900.
  - 6. A move that fails leaves the block in its first page and the app says in one line that it did not move.
  - 7. The app never moves a block into a page the user cannot edit, on the rule in DSG-2000.
- **Data:** blocks.page_id changed in one write with the block's position.
- **API and events:** POST `/api/pages/:toId/blocks/move` with the block id; emits `block.moved`.
- **UI:** the block menu and the second page; states: moved, move failed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, block menu (path unknown at 37105ab).
- **Dependencies:** DSG-9400, DSG-2000, DSG-8000.
- **Acceptance:**
  - [ ] Block leaves the first page.
  - [ ] Never in two pages.
  - [ ] Settings and id kept.
  - [ ] Lands where dropped.
  - [ ] One line when it fails.
- **Test plan:** unit (move a block), handler test (move fails), manual script (move a block to a second page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks by page at commit 37105ab and no rule covers moving one between pages.
- **Arabic and RTL:** The block keeps its own text direction in the second page and the app never flips it to match.

### DSG-15701 A block moved out of a page that is locked

- **Parent / sub-features:** child of DSG-15700, children DSG-15701.1 (the lock), DSG-15701.2 (the block), DSG-15701.3 (limits)
- **What it does:** Stops a block leaving a page whose owner locked it against edits.
- **Rules and edge cases:**
  - 1. A block in a locked page cannot be moved out and the app never moves it.
  - 2. The app shows the move as unavailable in the block menu and the app never shows an error after a tap.
  - 3. The app never offers to unlock the page from the block menu.
  - 4. A move started before the page was locked still finishes and the app never blocks a move already under way.
  - 5. The app never moves a block out of a page another person owns, on the rule in DSG-14300.
  - 6. The app never tells the page's owner that someone tried to move a block.
  - 7. A block the user hides in a locked page cannot be moved either, on the rule in DSG-14100.
- **Data:** pages.locked read before the move.
- **API and events:** the move endpoint refuses a locked page.
- **UI:** the block menu; states: move available, move unavailable.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15700, DSG-13800, DSG-14300.
- **Acceptance:**
  - [ ] Move refused in a locked page.
  - [ ] Shown as unavailable.
  - [ ] No unlock offered.
  - [ ] Move under way finishes.
  - [ ] Owner not told.
- **Test plan:** unit (locked page), manual script (lock a page, open the block menu).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page row at commit 37105ab and no rule covers a move out of a locked page.
- **Arabic and RTL:** Direction independent.

### DSG-15702 A move the user takes back

- **Parent / sub-features:** child of DSG-15700, children DSG-15702.1 (the undo), DSG-15702.2 (both pages), DSG-15702.3 (limits)
- **What it does:** Puts a moved block back where it was, in one step, on both pages.
- **Rules and edge cases:**
  - 1. Taking back a move returns the block to its first page at its old place and the app never leaves it in the second.
  - 2. The app never asks the user which page to keep the block in.
  - 3. The app keeps the block's settings through the undo and never resets them.
  - 4. The app takes the move back from either page and the app never needs the first page open.
  - 5. The app never keeps the undo for a move older than the page's own history allows, on the rule in DSG-11100.
  - 6. A block edited after the move goes back with its edit and the app never restores an older version.
  - 7. The app never shows a line after the undo.
- **Data:** the page's own history holds both writes.
- **API and events:** the undo endpoint restores the earlier block row.
- **UI:** both pages; states: moved, taken back.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page history (path unknown).
- **Dependencies:** DSG-15700, DSG-11100, DSG-13700.
- **Acceptance:**
  - [ ] Block back in its page.
  - [ ] Old place restored.
  - [ ] Settings kept.
  - [ ] Undo from either page.
  - [ ] No line shown.
- **Test plan:** unit (undo a move), manual script (move a block, take it back, check both pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers taking back a move at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15703 A move while the other page is being edited

- **Parent / sub-features:** child of DSG-15700, children DSG-15703.1 (the other editor), DSG-15703.2 (the block), DSG-15703.3 (limits)
- **What it does:** Keeps both editors' work when a block lands in a page someone else is editing.
- **Rules and edge cases:**
  - 1. A block moved into a page another person is editing shows for them without a reload and the app never drops their own change.
  - 2. The app never moves the other editor's cursor or their place in the page.
  - 3. The app shows the block's place to both editors and the app never shows it in two places.
  - 4. A block moved in while the other editor deletes blocks keeps both results and the app never loses the moved block.
  - 5. The app never tells the other editor who moved the block.
  - 6. The app keeps the moved block's own settings and the other editor's page settings and never merges them.
  - 7. The app never shows a line to the other editor about a block arriving.
- **Data:** none beyond blocks.
- **API and events:** `block.moved` sent to the page's other editor.
- **UI:** the second page; states: block arriving, block placed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, live page channel (path unknown).
- **Dependencies:** DSG-15700, DSG-10200, DSG-7000.
- **Acceptance:**
  - [ ] Block shows without a reload.
  - [ ] Other editor's change kept.
  - [ ] Cursor not moved.
  - [ ] One place only.
  - [ ] No line shown.
- **Test plan:** unit (move into an edited page), manual script (two editors, move a block in).
- **Sources:** our design.
- **Baseline:** `[ ]` no live page channel rule covers a move at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15704 What a move never does

- **Parent / sub-features:** child of DSG-15700, children DSG-15704.1 (no copy), DSG-15704.2 (no report), DSG-15704.3 (limits)
- **What it does:** Keeps a move from becoming a copy, a link or a report about the two pages.
- **Rules and edge cases:**
  - 1. A move never leaves a copy behind and the app never offers to keep one.
  - 2. The app never links the block to its old page and never shows a placeholder where it was.
  - 3. The app never moves a block into more than one page at a time.
  - 4. The app never reports a move and never counts moves between pages.
  - 5. The app never tells the first page's owner that a block left, on the rule in DSG-14300.
  - 6. The app never moves a block that is part of a template, on the rule in DSG-3900.
  - 7. The help states in one sentence that moving a block takes it out of its page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15700, DSG-3900.
- **Acceptance:**
  - [ ] No copy left.
  - [ ] No placeholder.
  - [ ] Nothing reported.
  - [ ] Owner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (move a block, check the first page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a move may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
