# 06.230 Page designer: a block that holds a footnote

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A note the user adds beside a block is DSG-20400, a block's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23000 A block that holds a footnote

- **Parent / sub-features:** child of DSG-9200, children DSG-23000.1 (the footnote), DSG-23000.2 (the reader), DSG-23000.3 (limits)
- **What it does:** Lets a user put a small note at the foot of a page and point to it from a word in a block, and never makes the note part of the block's own sentence.
- **Rules and edge cases:**
  - 1. A footnote shows at the page's foot with its own number and the app never puts its text inside the block that points to it, on the rule in DSG-9200.
  - 2. The app never numbers a footnote the user did not add.
  - 3. A reader who presses a footnote's own mark reaches the note at the page's foot.
  - 4. The app never counts a footnote's own words in the block's own count, on the rule in DSG-16104.
  - 5. A block the user deletes takes its own mark with it and leaves the footnote, on the rule in DSG-23004.
  - 6. The app never renumbers footnotes when the user adds one in the middle without saying so, on the rule in DSG-23001.
  - 7. A page printed with footnotes prints them at the foot of the page they belong to, on the rule in DSG-20104.
- **Data:** the page's own footnotes and the marks in its blocks.
- **API and events:** none.
- **UI:** the page; states: with footnotes.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks and its footnotes.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Note at the foot.
  - [ ] Mark in the block.
  - [ ] Press reaches it.
  - [ ] Not counted in the block.
  - [ ] Printed at the foot.
- **Test plan:** unit (footnote stored), manual script (add a footnote and press its mark).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a footnote.
- **Arabic and RTL:** The mark and the note follow the page's own direction.

### DSG-23001 A footnote the user adds in the middle

- **Parent / sub-features:** child of DSG-23000, children DSG-23001.1 (the numbering), DSG-23001.2 (the reader), DSG-23001.3 (limits)
- **What it does:** Keeps a page's footnotes numbered in the order they appear when a user adds one in the middle, and never renumbers the marks a reader already saw.
- **Rules and edge cases:**
  - 1. A footnote added between two others takes the next number in reading order and the app never reuses a number, on the rule in DSG-23000.
  - 2. The app never moves an existing footnote's own mark to a new number without the page's own history showing it, on the rule in DSG-4300.
  - 3. A reader who had the page open sees the numbers as they were until they reload, on the rule in DSG-5700.
  - 4. The app never shows two footnotes with the same number.
  - 5. A footnote the user deletes leaves its number unused and the app never shifts the rest.
  - 6. The app never numbers a footnote in a block the reader cannot see, on the rule in DSG-21101.
  - 7. A page whose footnotes were reordered by the user shows them in the new order.
- **Data:** the page's own footnotes.
- **API and events:** none.
- **UI:** the page; states: footnote added in the middle.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's footnotes.
- **Dependencies:** DSG-23000.
- **Acceptance:**
  - [ ] Reading order numbers.
  - [ ] No reuse.
  - [ ] History shows a move.
  - [ ] No duplicate numbers.
  - [ ] Deleted number unused.
- **Test plan:** unit (numbering), manual script (add a footnote between two others).
- **Sources:** our design.
- **Baseline:** no rule covers a footnote added in the middle at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23002 A footnote in a page a guest reads

- **Parent / sub-features:** child of DSG-23000, children DSG-23002.1 (the guest), DSG-23002.2 (the reader), DSG-23002.3 (limits)
- **What it does:** Shows a guest the footnotes and their marks, and never lets them change either.
- **Rules and edge cases:**
  - 1. A guest sees every footnote and every mark, on the rule in DSG-21503.
  - 2. The app never shows a guest a control to add or remove a footnote.
  - 3. A guest who presses a mark reaches the note the same way a signed in reader does, on the rule in DSG-23000.
  - 4. The app never shows a footnote from a block the guest cannot see, on the rule in DSG-21101.
  - 5. A guest who copies the page copies the footnotes as text, on the rule in DSG-21304.
  - 6. The app never shows the guest the page's own history of footnotes, on the rule in DSG-4300.
  - 7. A page whose guest link expired shows no footnotes at all, on the rule in DSG-18100.
- **Data:** the page's own footnotes.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's footnotes.
- **Dependencies:** DSG-23000.
- **Acceptance:**
  - [ ] Notes shown.
  - [ ] No control.
  - [ ] Press works.
  - [ ] Copy holds them.
  - [ ] Expired link shows nothing.
- **Test plan:** unit (guest view), manual script (open a guest link and press a mark).
- **Sources:** our design.
- **Baseline:** no rule covers a footnote a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23003 A footnote whose block moves

- **Parent / sub-features:** child of DSG-23000, children DSG-23003.1 (the move), DSG-23003.2 (the reader), DSG-23003.3 (limits)
- **What it does:** Keeps a footnote pointing at the same block when the user moves that block, and never leaves the mark on a block it does not belong to.
- **Rules and edge cases:**
  - 1. A block moved within the page takes its own footnote mark with it, on the rule in DSG-23000.
  - 2. The app never leaves a mark on the block that moved into its place.
  - 3. A footnote's own number stays with its note and the app never renumbers it because a block moved, on the rule in DSG-23001.
  - 4. A block moved to another page takes its mark and leaves the footnote behind, on the rule in DSG-9400.
  - 5. The app never shows the note at the foot before the block that points to it.
  - 6. A block the user splits keeps the mark on its first half, on the rule in DSG-14800.
  - 7. A page whose blocks the user reorders shows the footnotes in the new reading order.
- **Data:** the page's own footnotes and their marks.
- **API and events:** none.
- **UI:** the page; states: block moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks and footnotes.
- **Dependencies:** DSG-23000.
- **Acceptance:**
  - [ ] Mark moves.
  - [ ] No stray mark.
  - [ ] Number kept.
  - [ ] Cross page handled.
  - [ ] Order follows reading.
- **Test plan:** unit (mark follows the block), manual script (move a block that holds a mark).
- **Sources:** our design.
- **Baseline:** no rule covers a footnote whose block moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23004 What a footnote never changes

- **Parent / sub-features:** child of DSG-23000, children DSG-23004.1 (the limits), DSG-23004.2 (the reader), DSG-23004.3 (limits)
- **What it does:** Keeps a footnote a note at the page's foot, and never a change to the block that points to it or to the page's own record.
- **Rules and edge cases:**
  - 1. A footnote never changes the words of the block that points to it, on the rule in DSG-9200.
  - 2. A footnote never changes the block's own count of words, on the rule in DSG-16104.
  - 3. A footnote never changes the page's own history except as its own change, on the rule in DSG-4300.
  - 4. A footnote never reaches another page, on the rule in DSG-9400.
  - 5. A footnote never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A footnote never changes the page's own width or its own blocks' place, on the rule in DSG-14500.
  - 7. A footnote never survives a page the user deletes, on the rule in DSG-4400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any footnote.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's footnotes.
- **Dependencies:** DSG-23000.
- **Acceptance:**
  - [ ] Block words untouched.
  - [ ] Count unchanged.
  - [ ] History honest.
  - [ ] Nothing crosses pages.
  - [ ] Layout unchanged.
- **Test plan:** unit (no stored change to the block), manual script (add a footnote and read the block's own text).
- **Sources:** our design.
- **Baseline:** no rule covers what a footnote never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
