# 06.241 Page designer: a page whose blocks the user marks as reviewed

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A comment a user resolves is DSG-18000, a person who may comment but not edit is DSG-18700, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24100 A page whose blocks the user marks as reviewed

- **Parent / sub-features:** child of DSG-18000, children DSG-24100.1 (the mark), DSG-24100.2 (the reader), DSG-24100.3 (limits)
- **What it does:** Lets a reviewer mark a block as looked over, and never changes the block's own text or its comments.
- **Rules and edge cases:**
  - 1. A mark sits beside the block and the app never puts it inside the block's own text, on the rule in DSG-18000.
  - 2. The app never marks a block the user did not look at, on the rule in DSG-24103.
  - 3. A person who may comment but not edit can mark a block, on the rule in DSG-18700.
  - 4. The app never resolves a comment through a mark, on the rule in DSG-18000.
  - 5. A mark shows who made it and when, on the rule in DSG-19600.
  - 6. The app never counts a mark as a change to the page's own text, on the rule in DSG-4300.
  - 7. A page printed with marks prints them beside their blocks, on the rule in DSG-20104.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: marked, unmarked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-18000.
- **Acceptance:**
  - [ ] Mark beside the block.
  - [ ] Nothing inside the text.
  - [ ] Commenter can mark.
  - [ ] Comments untouched.
  - [ ] Who and when shown.
- **Test plan:** unit (mark stored), manual script (mark a block and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's blocks at commit 37105ab and no rule covers a mark as reviewed.
- **Arabic and RTL:** The mark sits on the side the app's direction puts it.

### DSG-24101 A mark the user takes back

- **Parent / sub-features:** child of DSG-24100, children DSG-24101.1 (the undo), DSG-24101.2 (the reader), DSG-24101.3 (limits)
- **What it does:** Lets a reviewer take their own mark back, and never lets them take another person's.
- **Rules and edge cases:**
  - 1. A user who takes their own mark back leaves the block unmarked, on the rule in DSG-24100.
  - 2. The app never takes back a mark another person made.
  - 3. A person whose mark was taken back sees it gone when they look again.
  - 4. The app never shows a line about a mark taken back.
  - 5. A mark taken back can be made again by the same person.
  - 6. The app never keeps a taken back mark in the page's own history as a mark, on the rule in DSG-4300.
  - 7. A block whose mark was taken back shows its comments as they were, on the rule in DSG-18000.
- **Data:** the block's own mark.
- **API and events:** none.
- **UI:** the page; states: mark taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-24100.
- **Acceptance:**
  - [ ] Own mark only.
  - [ ] Others kept.
  - [ ] Can mark again.
  - [ ] Nothing said.
  - [ ] Comments as they were.
- **Test plan:** unit (mark removed), manual script (mark a block, take it back, mark again).
- **Sources:** our design.
- **Baseline:** no rule covers a mark the user takes back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24102 A page whose blocks are all marked

- **Parent / sub-features:** child of DSG-24100, children DSG-24102.1 (the count), DSG-24102.2 (the reader), DSG-24102.3 (limits)
- **What it does:** Shows how much of a page is marked, and never says the page is finished because of it.
- **Rules and edge cases:**
  - 1. A page whose blocks are all marked shows that count and the app never says the page is approved, on the rule in DSG-24100.
  - 2. The app never hides the page's own comments because every block is marked, on the rule in DSG-18000.
  - 3. A block the user adds after a page was fully marked leaves the page not fully marked, on the rule in DSG-24103.
  - 4. The app never marks a new block on its own.
  - 5. A person who marks the last block sees the count change at once.
  - 6. The app never counts a taken back mark, on the rule in DSG-24101.
  - 7. A page printed with every block marked prints the marks, on the rule in DSG-20104.
- **Data:** the page's own blocks and their marks.
- **API and events:** none.
- **UI:** the page; states: fully marked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-24100.
- **Acceptance:**
  - [ ] Count shown.
  - [ ] No approval claim.
  - [ ] Comments still shown.
  - [ ] New block unmarked.
  - [ ] Taken back not counted.
- **Test plan:** unit (count), manual script (mark every block and add one).
- **Sources:** our design.
- **Baseline:** no rule covers a page whose blocks are all marked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24103 A mark on a block that changed after it

- **Parent / sub-features:** child of DSG-24100, children DSG-24103.1 (the change), DSG-24103.2 (the reader), DSG-24103.3 (limits)
- **What it does:** Keeps a mark from standing on a block whose own text changed after the mark, and never drops the mark on its own.
- **Rules and edge cases:**
  - 1. A block whose own text changed after a mark shows the mark with the time it was made, on the rule in DSG-24100.
  - 2. The app never shows a mark as covering words that came after it, on the rule in DSG-4300.
  - 3. A reviewer sees that the block changed and the app never re-marks it.
  - 4. The app never removes a mark because the block changed.
  - 5. A block whose comments changed but whose text did not keeps its own mark as it was, on the rule in DSG-18000.
  - 6. The app never counts a changed block as unmarked, on the rule in DSG-24102.
  - 7. A mark made after the change covers the block as it stands.
- **Data:** the block's own mark and its own history.
- **API and events:** none.
- **UI:** the page; states: marked then changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-24100.
- **Acceptance:**
  - [ ] Mark with its time.
  - [ ] Nothing overclaimed.
  - [ ] Nothing re-marked.
  - [ ] Mark kept.
  - [ ] New mark covers the block.
- **Test plan:** unit (mark and block time), manual script (mark a block, change it, read the mark).
- **Sources:** our design.
- **Baseline:** no rule covers a mark on a block that changed after it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24104 What a mark never changes

- **Parent / sub-features:** child of DSG-24100, children DSG-24104.1 (the limits), DSG-24104.2 (the reader), DSG-24104.3 (limits)
- **What it does:** Keeps a mark a reviewer's own note about a block, and never a change to the page or to what a guest sees.
- **Rules and edge cases:**
  - 1. A mark never changes a block's own text, on the rule in DSG-9200.
  - 2. A mark never resolves or removes a comment, on the rule in DSG-18000.
  - 3. A mark never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A mark never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A mark never reaches a guest, on the rule in DSG-21503.
  - 6. A mark never changes what a search inside the page finds, on the rule in DSG-21101.
  - 7. A mark never changes the page's own outline, on the rule in DSG-14500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's mark.
- **Dependencies:** DSG-24100.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Comments untouched.
  - [ ] Count unchanged.
  - [ ] Guest sees nothing.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the mark), manual script (mark a block and open the guest link).
- **Sources:** our design.
- **Baseline:** no rule covers what a mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
