# 06.341 Page designer: a page whose own blocks a reader opens one at a time

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose own sections the user folds is DSG-32100, the page's own outline is DSG-14500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34100 A page whose own blocks a reader opens one at a time

- **Parent / sub-features:** child of DSG-32100, children DSG-34100.1 (the stack), DSG-34100.2 (the reader), DSG-34100.3 (limits)
- **What it does:** Shows the page's own blocks as a stack a reader opens one at a time, and never opens one for them.
- **Rules and edge cases:**
  - 1. A user sets blocks as a stack a reader opens one at a time, on the rule in DSG-32100.
  - 2. The app never opens a block for a reader, on the rule in DSG-34104.
  - 3. A user who sets it sees each block's own first line as its label, on the rule in DSG-34100.
  - 4. The app never changes a block's own words for a label, on the rule in DSG-34100.
  - 5. A reader who opens one sees the rest stay closed, on the rule in DSG-34102.
  - 6. The app never counts a closed block as a hidden one, on the rule in DSG-34104.
  - 7. A user who sets it back sees the blocks all open, on the rule in DSG-34101.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: stack.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32100.
- **Acceptance:**
  - [ ] Stack shown.
  - [ ] Nothing opens itself.
  - [ ] Labels from the blocks.
  - [ ] Words kept.
  - [ ] All open option.
- **Test plan:** unit (stack path), manual script (set three blocks as a stack and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers a stack a reader opens.
- **Arabic and RTL:** Each label keeps its own block's direction.

### DSG-34101 A reader who opens two at once

- **Parent / sub-features:** child of DSG-34100, children DSG-34101.1 (the second), DSG-34101.2 (the reader), DSG-34101.3 (limits)
- **What it does:** Lets a reader keep more than one block open when the user allows it, and never closes the first under them.
- **Rules and edge cases:**
  - 1. A user allows more than one block open at once, on the rule in DSG-32100.
  - 2. The app never closes a block a reader opened, on the rule in DSG-34104.
  - 3. A reader who opens a second sees both open, on the rule in DSG-34101.
  - 4. The app never changes a block's own words for a second open, on the rule in DSG-34101.
  - 5. A user who reads as a reader sees the same two open, on the rule in DSG-34100.
  - 6. The app never counts an open block as a visit, on the rule in DSG-34104.
  - 7. A reader who closes one sees the other stay open, on the rule in DSG-34101.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: two open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34100.
- **Acceptance:**
  - [ ] Two open at once.
  - [ ] Nothing closed under them.
  - [ ] Both shown.
  - [ ] Words kept.
  - [ ] Closing one keeps the other.
- **Test plan:** unit (two open path), manual script (open two blocks in a stack).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who opens two blocks at once at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-34102 A stack a reader searches

- **Parent / sub-features:** child of DSG-34100, children DSG-34102.1 (the search), DSG-34102.2 (the reader), DSG-34102.3 (limits)
- **What it does:** Finds words inside a closed block when a reader searches the page, and opens that block to show them.
- **Rules and edge cases:**
  - 1. A reader's own search finds words inside a closed block, on the rule in DSG-32100.
  - 2. The app never leaves a match hidden in a closed block, on the rule in DSG-34104.
  - 3. A reader who searches sees the block open at the match, on the rule in DSG-34102.
  - 4. The app never changes a block's own words for a search, on the rule in DSG-34102.
  - 5. A user who reads as a reader sees the same block open, on the rule in DSG-34100.
  - 6. The app never counts a search as a block the reader opened, on the rule in DSG-34104.
  - 7. A reader who clears the search sees the blocks as they were, on the rule in DSG-34102.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: found in a closed block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34100.
- **Acceptance:**
  - [ ] Match found inside.
  - [ ] Nothing hidden.
  - [ ] Opens at the match.
  - [ ] Words kept.
  - [ ] Clearing restores.
- **Test plan:** unit (search path), manual script (search for a word in a closed block).
- **Sources:** our design.
- **Baseline:** no rule covers a search inside a closed block at commit 37105ab.
- **Arabic and RTL:** The match keeps its own block's direction.

### DSG-34103 A stack printed on paper

- **Parent / sub-features:** child of DSG-34100, children DSG-34103.1 (the print), DSG-34103.2 (the reader), DSG-34103.3 (limits)
- **What it does:** Prints every block of a stack open on paper, and never prints only the ones a reader happened to open.
- **Rules and edge cases:**
  - 1. A printed stack shows every block open, on the rule in DSG-32100.
  - 2. The app never prints only the blocks a reader opened, on the rule in DSG-34104.
  - 3. A user who prints sees one plain line that all blocks are printed, on the rule in DSG-34103.
  - 4. The app never changes a block's own words for a print, on the rule in DSG-34103.
  - 5. A reader who reads the sheets sees every block, on the rule in DSG-34100.
  - 6. The app never counts a printed block as opened, on the rule in DSG-34104.
  - 7. A user who prints after an edit sees the new words, on the rule in DSG-34103.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: all open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34100.
- **Acceptance:**
  - [ ] All blocks printed.
  - [ ] Nothing left out.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Edit reaches the print.
- **Test plan:** unit (print path), manual script (print a stack with one block open).
- **Sources:** our design.
- **Baseline:** no rule covers printing a stack at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-34104 What a stack never changes

- **Parent / sub-features:** child of DSG-34100, children DSG-34104.1 (the limits), DSG-34104.2 (the reader), DSG-34104.3 (limits)
- **What it does:** Keeps a stack a way to show blocks, and never a change to the blocks, the page's outline or a reader's own view.
- **Rules and edge cases:**
  - 1. A stack never changes a block's own words, on the rule in DSG-34104.
  - 2. A stack never changes the page's own block order, on the rule in DSG-34104.
  - 3. A stack never changes the page's own outline, on the rule in DSG-14500.
  - 4. A stack never changes who can read the page, on the rule in DSG-34104.
  - 5. A stack never changes what a search finds in the page, on the rule in DSG-27900.
  - 6. A stack never changes a reader's own notes or ticks, on the rule in DSG-34104.
  - 7. A stack never changes what the app stores about a reader, on the rule in DSG-34104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any stack.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34100.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Outline kept.
  - [ ] Readers kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (set a stack and read the page twice).
- **Sources:** our design.
- **Baseline:** no rule covers what a stack never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
