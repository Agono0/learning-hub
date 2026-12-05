# 06.345 Page designer: a block the user marks so a reader notices

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's appearance is DSG-28200, a block's own colours are DSG-32200, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34500 A block the user marks so a reader notices

- **Parent / sub-features:** child of DSG-28200, children DSG-34500.1 (the mark), DSG-34500.2 (the user), DSG-34500.3 (limits)
- **What it does:** Lets a user mark one block so a reader sees it first, and never changes the block's own words to do it.
- **Rules and edge cases:**
  - 1. A user marks one block so a reader notices it, on the rule in DSG-28200.
  - 2. The app never changes the block's own words for a mark, on the rule in DSG-34504.
  - 3. A user who marks a block sees the choice in plain words, on the rule in DSG-34500.
  - 4. The app never marks more than the user asked for, on the rule in DSG-34500.
  - 5. A reader who opens the page sees the marked block first, on the rule in DSG-34502.
  - 6. The app never counts a mark as a new block kind, on the rule in DSG-34504.
  - 7. A user who takes the mark off sees the block as any other, on the rule in DSG-34501.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block menu; states: marked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Mark set.
  - [ ] Words kept.
  - [ ] Choice shown.
  - [ ] Reader sees it first.
  - [ ] Mark removable.
- **Test plan:** unit (mark path), manual script (mark a block and open the page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers marking one block for a reader.
- **Arabic and RTL:** The mark sits at the reader's own starting edge, not the left edge.

### DSG-34501 A page where the user marks every block

- **Parent / sub-features:** child of DSG-34500, children DSG-34501.1 (the marks), DSG-34501.2 (the user), DSG-34501.3 (limits)
- **What it does:** Says plainly when every block is marked, and never makes a page where nothing stands out.
- **Rules and edge cases:**
  - 1. A page where every block is marked says so in plain words, on the rule in DSG-28200.
  - 2. The app never shows a page where nothing stands out, on the rule in DSG-34504.
  - 3. A user who marks the last block sees one plain line about it, on the rule in DSG-34501.
  - 4. The app never changes the page's own order for the marks, on the rule in DSG-34501.
  - 5. A reader who opens it sees the blocks in the page's own order, on the rule in DSG-34500.
  - 6. The app never counts the line as a page error, on the rule in DSG-34504.
  - 7. A user who unmarks one sees the rest stand out again, on the rule in DSG-34501.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: all marked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing pretending to stand out.
  - [ ] Order kept.
  - [ ] Reader sees the order.
  - [ ] Unmark works.
- **Test plan:** unit (all marked path), manual script (mark every block on a page).
- **Sources:** our design.
- **Baseline:** no rule covers a page where every block is marked at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34502 A reader who reads the marked block only

- **Parent / sub-features:** child of DSG-34500, children DSG-34502.1 (the skim), DSG-34502.2 (the reader), DSG-34502.3 (limits)
- **What it does:** Lets a reader jump between marked blocks, and never hides the rest of the page from them.
- **Rules and edge cases:**
  - 1. A reader jumps between marked blocks, on the rule in DSG-28200.
  - 2. The app never hides the unmarked blocks from a reader, on the rule in DSG-34504.
  - 3. A reader who jumps sees where they are in plain words, on the rule in DSG-34502.
  - 4. The app never changes the page's own text for a jump, on the rule in DSG-34502.
  - 5. A reader who scrolls by hand sees the whole page as usual, on the rule in DSG-34500.
  - 6. The app never counts a jump as reading the page, on the rule in DSG-34504.
  - 7. A reader on a small screen sees the jump control without covering text, on the rule in DSG-34502.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: jumping between marks.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Jump works.
  - [ ] Nothing hidden.
  - [ ] Position shown.
  - [ ] Text kept.
  - [ ] No overlap on a small screen.
- **Test plan:** unit (jump path), manual script (jump between marks on a long page).
- **Sources:** our design.
- **Baseline:** no rule covers jumping between marked blocks at commit 37105ab.
- **Arabic and RTL:** The jump control sits at the reader's own starting edge.

### DSG-34503 A mark the user sets on a block a guest can see

- **Parent / sub-features:** child of DSG-34500, children DSG-34503.1 (the guest), DSG-34503.2 (the user), DSG-34503.3 (limits)
- **What it does:** Keeps a mark working for a guest who can only read, and never lets a guest mark or unmark a block.
- **Rules and edge cases:**
  - 1. A mark shows to a guest who can only read, on the rule in DSG-28200.
  - 2. The app never lets a guest mark or unmark a block, on the rule in DSG-34504.
  - 3. A guest who looks sees the mark as the user set it, on the rule in DSG-34503.
  - 4. The app never changes the user's own mark for a guest, on the rule in DSG-34503.
  - 5. A user who unmarks it sees the guest lose the mark, on the rule in DSG-34500.
  - 6. The app never counts a guest's look as a change, on the rule in DSG-34504.
  - 7. A user who gives a guest edit rights sees marking open to them, on the rule in DSG-34503.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: guest reads a mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Mark shows to a guest.
  - [ ] Guest cannot change it.
  - [ ] User's mark kept.
  - [ ] Unmark shows.
  - [ ] Edit rights open it.
- **Test plan:** unit (guest path), manual script (open a marked page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a mark seen by a guest at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### DSG-34504 What a mark never changes

- **Parent / sub-features:** child of DSG-34500, children DSG-34504.1 (the limits), DSG-34504.2 (the user), DSG-34504.3 (limits)
- **What it does:** Keeps a mark a change to how one block is noticed, and never a change to its text, its colour or the page.
- **Rules and edge cases:**
  - 1. A mark never changes a block's own text, on the rule in DSG-34504.
  - 2. A mark never changes a block's own colours, on the rule in DSG-32200.
  - 3. A mark never changes the page's own order, on the rule in DSG-34504.
  - 4. A mark never changes the page's own name or address, on the rule in DSG-34504.
  - 5. A mark never changes another page's own blocks, on the rule in DSG-34504.
  - 6. A mark never changes what a reader's own search finds, on the rule in DSG-34504.
  - 7. A mark never changes the page's own tokens, on the rule in DSG-28200.
- **Data:** none.
- **API and events:** none.
- **UI:** the block menu; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Colours kept.
  - [ ] Order kept.
  - [ ] Other pages kept.
  - [ ] Tokens kept.
- **Test plan:** unit (no stored change), manual script (mark a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
