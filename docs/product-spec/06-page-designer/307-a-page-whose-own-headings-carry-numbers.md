# 06.307 Page designer: a page whose own headings carry numbers

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A numbered list inside a block is DSG-29600, a block whose words link to a heading is DSG-30400, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30700 A page whose own headings carry numbers

- **Parent / sub-features:** child of DSG-30400, children DSG-30700.1 (the numbers), DSG-30700.2 (the reader), DSG-30700.3 (limits)
- **What it does:** Puts a number in front of each heading the user marked, and never puts one on a heading the user left out.
- **Rules and edge cases:**
  - 1. A marked heading shows its own number in front of its words, on the rule in DSG-30400.
  - 2. The app never numbers a heading the user left out, on the rule in DSG-30704.
  - 3. A user who marks a heading sees its number at once in the editor, on the rule in DSG-30700.
  - 4. The app never changes the heading's own words for a number, on the rule in DSG-30700.
  - 5. A reader sees the same numbers in the page's own order, on the rule in DSG-30702.
  - 6. The app never counts a number as part of the heading's own title, on the rule in DSG-30704.
  - 7. A user who unmarks a heading sees its number go, on the rule in DSG-30701.
- **Data:** each heading's own number.
- **API and events:** none.
- **UI:** the block editor; states: numbers on.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the headings' own data.
- **Dependencies:** DSG-30400.
- **Acceptance:**
  - [ ] Numbers shown.
  - [ ] Unmarked headings plain.
  - [ ] Words unchanged.
  - [ ] Same numbers for readers.
  - [ ] Number removed on unmark.
- **Test plan:** unit (number path), manual script (mark three headings and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds heading data at commit 37105ab and no rule covers numbered headings.
- **Arabic and RTL:** The number sits on the side the reader's own direction starts from.

### DSG-30701 A number the user skips

- **Parent / sub-features:** child of DSG-30700, children DSG-30701.1 (the skip), DSG-30701.2 (the reader), DSG-30701.3 (limits)
- **What it does:** Leaves the user's own number alone when they skip one, and never renumbers the headings after it.
- **Rules and edge cases:**
  - 1. A skipped number stays skipped in the page, on the rule in DSG-30700.
  - 2. The app never renumbers the headings after a skip, on the rule in DSG-30704.
  - 3. A user who sets a number by hand sees it kept, on the rule in DSG-30701.
  - 4. The app never fills a skipped number with a heading the user did not write, on the rule in DSG-30701.
  - 5. A reader sees the same gap the user made, on the rule in DSG-30700.
  - 6. The app never counts a skip as a missing heading, on the rule in DSG-30704.
  - 7. A user who removes a heading sees the numbers after it stay as they were, on the rule in DSG-30701.
- **Data:** each heading's own number.
- **API and events:** none.
- **UI:** the block editor; states: number skipped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the headings' own data.
- **Dependencies:** DSG-30700.
- **Acceptance:**
  - [ ] Gap kept.
  - [ ] Nothing renumbered.
  - [ ] Hand number kept.
  - [ ] Reader sees the gap.
  - [ ] Removal leaves numbers alone.
- **Test plan:** unit (skip path), manual script (skip a number and remove a heading).
- **Sources:** our design.
- **Baseline:** no rule covers a number the user skips at commit 37105ab.
- **Arabic and RTL:** Direction follows the heading's own words.

### DSG-30702 A reader who jumps to a numbered heading

- **Parent / sub-features:** child of DSG-30700, children DSG-30702.1 (the jump), DSG-30702.2 (the reader), DSG-30702.3 (limits)
- **What it does:** Lets a reader jump to a heading by its own number, and never takes them to a different section.
- **Rules and edge cases:**
  - 1. A reader who types a number in the page's own find jumps to that heading, on the rule in DSG-30700.
  - 2. The app never takes a reader to a heading with another number, on the rule in DSG-30704.
  - 3. A reader who jumps sees the heading at the top of the screen, on the rule in DSG-30402.
  - 4. The app never counts a jump as a page view, on the rule in DSG-30702.
  - 5. A user who tests a number sees the same heading a reader would, on the rule in DSG-30700.
  - 6. The app never changes the numbers to make a search easier, on the rule in DSG-30704.
  - 7. A reader who jumps to a skipped number sees one plain line, on the rule in DSG-30702.
- **Data:** each heading's own number.
- **API and events:** none.
- **UI:** the page for a reader; states: jumped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the headings' own data.
- **Dependencies:** DSG-30700.
- **Acceptance:**
  - [ ] Number jumps work.
  - [ ] Right section.
  - [ ] Heading at the top.
  - [ ] Skipped number stated.
  - [ ] Numbers unchanged.
- **Test plan:** unit (jump path), manual script (jump by number and by a skipped number).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who jumps to a numbered heading at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-30703 Numbers after the user inserts a heading

- **Parent / sub-features:** child of DSG-30700, children DSG-30703.1 (the insert), DSG-30703.2 (the reader), DSG-30703.3 (limits)
- **What it does:** Numbers an inserted heading in its place, and never changes the numbers the user set by hand.
- **Rules and edge cases:**
  - 1. An inserted heading takes the number of its own place in the page, on the rule in DSG-30700.
  - 2. The app never changes a number the user set by hand, on the rule in DSG-30704.
  - 3. A user who inserts a heading sees the numbers after it shift by one, on the rule in DSG-30703.
  - 4. The app never leaves two headings with one number, on the rule in DSG-30703.
  - 5. A reader who had the page open sees the new numbers on reload, on the rule in DSG-30700.
  - 6. The app never counts an insert as a new page, on the rule in DSG-30704.
  - 7. A user who moves a heading sees the numbers follow its own place, on the rule in DSG-30703.
- **Data:** each heading's own number.
- **API and events:** none.
- **UI:** the block editor; states: heading inserted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the headings' own data.
- **Dependencies:** DSG-30700.
- **Acceptance:**
  - [ ] Insert numbered in place.
  - [ ] Hand numbers kept.
  - [ ] Later numbers shift.
  - [ ] No duplicate number.
  - [ ] Numbers follow a move.
- **Test plan:** unit (insert path), manual script (insert and move a heading among numbered ones).
- **Sources:** our design.
- **Baseline:** no rule covers numbers after the user inserts a heading at commit 37105ab.
- **Arabic and RTL:** Direction follows the heading's own words.

### DSG-30704 What a heading number never changes

- **Parent / sub-features:** child of DSG-30700, children DSG-30704.1 (the limits), DSG-30704.2 (the reader), DSG-30704.3 (limits)
- **What it does:** Keeps a number a mark in front of a heading, and never a change to its words, the page's own links or a reader's view.
- **Rules and edge cases:**
  - 1. A number never changes a heading's own words, on the rule in DSG-30704.
  - 2. A number never changes a link that points at the heading, on the rule in DSG-30400.
  - 3. A number never changes the heading's own place in the page, on the rule in DSG-30704.
  - 4. A number never changes what a search finds in the page beyond the heading's own words, on the rule in DSG-27900.
  - 5. A number never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A number never changes the order of the page's own blocks, on the rule in DSG-30704.
  - 7. A number never changes what the app stores about a reader, on the rule in DSG-30704.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any numbers.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the headings' own data.
- **Dependencies:** DSG-30700.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Links kept.
  - [ ] Place kept.
  - [ ] Search kept.
  - [ ] Block order kept.
- **Test plan:** unit (no stored change), manual script (turn numbers on and off and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a heading number never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
