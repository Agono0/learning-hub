# 06.279 Page designer: a block the user keeps out of search

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Searching the whole workspace is DSG-3300, find in page with a hidden block is DSG-16700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-27900 A block the user keeps out of search

- **Parent / sub-features:** child of DSG-3300, children DSG-27900.1 (the exclusion), DSG-27900.2 (the user), DSG-27900.3 (limits)
- **What it does:** Keeps one block's own words out of search results while the block still shows on the page, and never hides the block itself.
- **Rules and edge cases:**
  - 1. A block kept out of search still shows on its page, on the rule in DSG-3300.
  - 2. The app never hides the block from the page because it is out of search, on the rule in DSG-27904.
  - 3. A user who marks a block out of search sees it marked in the editor, on the rule in DSG-27900.
  - 4. The app never searches a block the user kept out, on the rule in DSG-27904.
  - 5. A user who searches for a word only that block holds finds nothing, on the rule in DSG-27900.
  - 6. The app never counts the block as deleted from search, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who turns the mark off finds the block again at once, on the rule in DSG-27901.
- **Data:** the block's own text and its search mark.
- **API and events:** none.
- **UI:** the block menu; states: out of search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-3300.
- **Acceptance:**
  - [ ] Block still shows.
  - [ ] Nothing hidden.
  - [ ] Mark visible.
  - [ ] Not searched.
  - [ ] Back in search at once.
- **Test plan:** unit (exclusion path), manual script (mark a block out of search and search for its words).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers keeping one out of search.
- **Arabic and RTL:** Direction independent.

### DSG-27901 A mark the user turns off later

- **Parent / sub-features:** child of DSG-27900, children DSG-27901.1 (the return), DSG-27901.2 (the user), DSG-27901.3 (limits)
- **What it does:** Puts a block back into search when the user turns its mark off, and never needs the page saved first.
- **Rules and edge cases:**
  - 1. Turning the mark off returns the block to search at once, on the rule in DSG-27900.
  - 2. The app never waits for a save to search the block again, on the rule in DSG-27904.
  - 3. A user who turns the mark off and searches sees the block in the results, on the rule in DSG-27901.
  - 4. The app never keeps an old result for a block that is out of search, on the rule in DSG-27901.
  - 5. A user who turns the mark off on a page another person is editing sees the same result there, on the rule in DSG-27900.
  - 6. The app never counts the mark as a change to the block's own words, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who turns the mark off and on again sees the same behaviour twice, on the rule in DSG-27901.
- **Data:** the block's own search mark.
- **API and events:** none.
- **UI:** the block menu; states: back in search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27900.
- **Acceptance:**
  - [ ] Back at once.
  - [ ] No save needed.
  - [ ] Found in results.
  - [ ] No stale result.
  - [ ] Same twice.
- **Test plan:** unit (return path), manual script (turn a mark off and search for the block's words).
- **Sources:** our design.
- **Baseline:** no rule covers a mark the user turns off later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27902 A block out of search in a page a guest reads

- **Parent / sub-features:** child of DSG-27900, children DSG-27902.1 (the guest), DSG-27902.2 (the user), DSG-27902.3 (limits)
- **What it does:** Keeps a marked block out of a guest's own search on a shared page, and never out of what the guest reads.
- **Rules and edge cases:**
  - 1. A guest reading a shared page sees a marked block, on the rule in DSG-27900.
  - 2. The app never shows a marked block in a guest's own search, on the rule in DSG-27904.
  - 3. A guest who uses find in page on a marked block sees it found, on the rule in DSG-16700.
  - 4. The app never tells a guest that a block was kept out of search, on the rule in DSG-27902.
  - 5. A guest who searches the workspace for the block's words finds nothing, on the rule in DSG-27902.
  - 6. The app never counts a guest's own find as a search of the workspace, on the rule in DSG-27902.
  - 7. A user who unmarks the block sees guests find it in search after that, on the rule in DSG-27900.
- **Data:** the block's own search mark.
- **API and events:** none.
- **UI:** the guest view; states: marked block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27900.
- **Acceptance:**
  - [ ] Block readable.
  - [ ] Not in a guest's search.
  - [ ] Find in page works.
  - [ ] Nothing said about the mark.
  - [ ] Found after unmarking.
- **Test plan:** unit (guest path), manual script (mark a block and search as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a block out of search in a page a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27903 A page whose every block is out of search

- **Parent / sub-features:** child of DSG-27900, children DSG-27903.1 (the whole page), DSG-27903.2 (the user), DSG-27903.3 (limits)
- **What it does:** Keeps a page whose blocks are all out of search out of the results too, and never leaves a result that opens an empty page.
- **Rules and edge cases:**
  - 1. A page whose blocks are all marked does not appear in results by its blocks' words, on the rule in DSG-27900.
  - 2. The app never leaves a result that opens a page with nothing to show, on the rule in DSG-27904.
  - 3. A user who marks every block sees the page still found by its own title, on the rule in DSG-27903.
  - 4. The app never marks a page's own title out of search through its blocks, on the rule in DSG-27903.
  - 5. A user who unmarks one block sees the page found by that block's words, on the rule in DSG-27900.
  - 6. The app never counts a page as deleted because its blocks are marked, on the rule in DSG-27903.
  - 7. A user who searches the workspace sees the page's own title result with no match inside, on the rule in DSG-27903.
- **Data:** the page's own blocks and their marks.
- **API and events:** none.
- **UI:** the search results; states: page with all blocks marked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-27900.
- **Acceptance:**
  - [ ] No results from the blocks.
  - [ ] No empty page opened.
  - [ ] Title still finds it.
  - [ ] Title not marked.
  - [ ] One unmarked block brings it back.
- **Test plan:** unit (whole page path), manual script (mark every block of a page and search).
- **Sources:** our design.
- **Baseline:** no rule covers a page whose every block is out of search at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27904 What keeping a block out of search never changes

- **Parent / sub-features:** child of DSG-27900, children DSG-27904.1 (the limits), DSG-27904.2 (the user), DSG-27904.3 (limits)
- **What it does:** Keeps the mark a search setting, and never a change to the block's own words, what a reader sees, or the page's own history.
- **Rules and edge cases:**
  - 1. The mark never changes the block's own words or its settings, on the rule in DSG-27900.
  - 2. The mark never changes what a reader sees on the page, on the rule in DSG-27902.
  - 3. The mark never changes the page's own order or layout, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. The mark never changes the page's own title's search result, on the rule in DSG-27903.
  - 5. The mark never changes another block's own search result, on the rule in DSG-27904.
  - 6. The mark never changes the page's own history beyond one entry, on the rule in DSG-27900.
  - 7. The mark never changes what a guest can find with find in page, on the rule in DSG-16700.
- **Data:** none.
- **API and events:** none.
- **UI:** the block menu; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27900.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Reader view kept.
  - [ ] Layout kept.
  - [ ] Title result kept.
  - [ ] Find in page kept.
- **Test plan:** unit (no stored change beyond the mark), manual script (mark a block and compare the page and the results).
- **Sources:** our design.
- **Baseline:** no rule covers what keeping a block out of search never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
