# 06.321 Page designer: a page the user folds into sections

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose lines the user reveals one at a time is DSG-29800, blocks the user groups so they move together is DSG-31600, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32100 A page the user folds into sections

- **Parent / sub-features:** child of DSG-29800, children DSG-32100.1 (the fold), DSG-32100.2 (the reader), DSG-32100.3 (limits)
- **What it does:** Folds a page's own blocks under a heading the user picks, and never hides the heading itself.
- **Rules and edge cases:**
  - 1. A folded section shows its own heading and hides its blocks, on the rule in DSG-29800.
  - 2. The app never hides a section's own heading from a reader, on the rule in DSG-32104.
  - 3. A user who folds blocks under a heading sees the fold in the editor, on the rule in DSG-32100.
  - 4. The app never folds a block the user left outside the heading, on the rule in DSG-32100.
  - 5. A reader who opens a section sees its blocks in the page's own order, on the rule in DSG-32102.
  - 6. The app never counts a fold as a hidden block, on the rule in DSG-32104.
  - 7. A user who unfolds sees the blocks as any other, on the rule in DSG-32101.
- **Data:** each section's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: folded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-29800.
- **Acceptance:**
  - [ ] Heading shown.
  - [ ] Blocks folded.
  - [ ] Mark in the editor.
  - [ ] Only picked blocks.
  - [ ] Unfold works.
- **Test plan:** unit (fold path), manual script (fold three blocks under a heading and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers folding a page into sections.
- **Arabic and RTL:** The fold's own mark sits on the side the reader's direction starts from.

### DSG-32101 A page whose sections a reader opens

- **Parent / sub-features:** child of DSG-32100, children DSG-32101.1 (the opening), DSG-32101.2 (the reader), DSG-32101.3 (limits)
- **What it does:** Remembers which sections a reader opened for their own visit, and never opens them for everyone.
- **Rules and edge cases:**
  - 1. A reader who opens a section sees it stay open for their own visit, on the rule in DSG-32100.
  - 2. The app never opens a section for other readers from one reader's own choice, on the rule in DSG-32104.
  - 3. A reader who reloads sees the same sections open, on the rule in DSG-32101.
  - 4. The app never tells the user which sections a reader opened, on the rule in DSG-32101.
  - 5. A user who opens their own page sees the sections as set, on the rule in DSG-32100.
  - 6. The app never counts an opened section as a page view, on the rule in DSG-32104.
  - 7. A reader who closes a section sees it fold again, on the rule in DSG-32101.
- **Data:** the reader's own visit.
- **API and events:** none.
- **UI:** the page for a reader; states: section open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32100.
- **Acceptance:**
  - [ ] Open state kept.
  - [ ] Other readers unaffected.
  - [ ] Same after reload.
  - [ ] User not told.
  - [ ] Closing works.
- **Test plan:** unit (opening path), manual script (open two sections and reload).
- **Sources:** our design.
- **Baseline:** no rule covers a page whose sections a reader opens at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### DSG-32102 A folded page printed

- **Parent / sub-features:** child of DSG-32100, children DSG-32102.1 (the print), DSG-32102.2 (the reader), DSG-32102.3 (limits)
- **What it does:** Prints every block of a folded page, and never leaves a section out because it was folded.
- **Rules and edge cases:**
  - 1. A printed folded page shows every section's own blocks, on the rule in DSG-32100.
  - 2. The app never leaves a folded section out of a print, on the rule in DSG-32104.
  - 3. A user who prints sees all the blocks in order, on the rule in DSG-9500.
  - 4. The app never prints the fold marks themselves, on the rule in DSG-32102.
  - 5. A reader who prints a shared page gets the same blocks, on the rule in DSG-32100.
  - 6. The app never counts a printed fold as an open section, on the rule in DSG-32104.
  - 7. A user who prints one section sees only its own blocks, on the rule in DSG-32102.
- **Data:** each section's own blocks.
- **API and events:** none.
- **UI:** the page; states: printing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32100.
- **Acceptance:**
  - [ ] Every section printed.
  - [ ] Nothing left out.
  - [ ] Order kept.
  - [ ] No fold marks on paper.
  - [ ] One section prints alone.
- **Test plan:** unit (print path), manual script (print a page with three folded sections).
- **Sources:** our design.
- **Baseline:** no rule covers a folded page printed at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-32103 A section whose heading has no blocks

- **Parent / sub-features:** child of DSG-32100, children DSG-32103.1 (the empty section), DSG-32103.2 (the reader), DSG-32103.3 (limits)
- **What it does:** Shows a heading with no blocks plainly, and never hides it or fills it.
- **Rules and edge cases:**
  - 1. A heading with no blocks shows one plain line to the user, on the rule in DSG-32100.
  - 2. The app never hides a heading because it has no blocks, on the rule in DSG-32104.
  - 3. A user who sees the line can add a block under it, on the rule in DSG-32103.
  - 4. The app never fills an empty section with a block, on the rule in DSG-32103.
  - 5. A reader sees the heading with no fold mark, on the rule in DSG-32100.
  - 6. The app never counts an empty section as a broken page, on the rule in DSG-32104.
  - 7. A user who adds a block sees the fold mark appear, on the rule in DSG-32103.
- **Data:** each section's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: empty section.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Heading kept.
  - [ ] Block can be added.
  - [ ] Nothing filled in.
  - [ ] Fold mark on the first block.
- **Test plan:** unit (empty path), manual script (make a heading with no blocks and add one).
- **Sources:** our design.
- **Baseline:** no rule covers a section whose heading has no blocks at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32104 What a fold never changes

- **Parent / sub-features:** child of DSG-32100, children DSG-32104.1 (the limits), DSG-32104.2 (the reader), DSG-32104.3 (limits)
- **What it does:** Keeps a fold a way to tidy a page for a reader, and never a change to the blocks, the page or a reader's own copy.
- **Rules and edge cases:**
  - 1. A fold never changes a block's own words, on the rule in DSG-32104.
  - 2. A fold never changes a block's own place in the page's own order, on the rule in DSG-32104.
  - 3. A fold never changes what a search finds in the page, on the rule in DSG-27900.
  - 4. A fold never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 5. A fold never changes a reader's own printed copy, on the rule in DSG-9500.
  - 6. A fold never changes another section's own blocks, on the rule in DSG-32104.
  - 7. A fold never changes what the app stores about a reader, on the rule in DSG-32104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any fold.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32100.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search kept.
  - [ ] Style kept.
  - [ ] Other sections kept.
- **Test plan:** unit (no stored change), manual script (fold and unfold and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a fold never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
