# 07.219 Design marketplace: a listing that shows what changed since the reader last looked

**Status:** reachable - `packages/core/src/archive-limits.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with a changelog is MKT-20700, a count that changes while the reader looks is MKT-15901, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-21900 A listing that shows what changed since the reader last looked

- **Parent / sub-features:** child of MKT-20700, children MKT-21900.1 (the marker), MKT-21900.2 (the reader), MKT-21900.3 (limits)
- **What it does:** Marks the parts of a listing that changed since a reader last opened it, and never marks anything the reader did not see before.
- **Rules and edge cases:**
  - 1. A part of a listing that changed since the reader's last visit carries a quiet mark and the app never marks the whole listing.
  - 2. The app never marks a change the reader made themselves, on the rule in MKT-20702.
  - 3. A reader who reads the change loses its mark and the app never keeps it, on the rule in MKT-21901.
  - 4. The app never shows the mark as a number of changes.
  - 5. The app never marks a part the reader has never seen as changed.
  - 6. A reader who has never opened the listing sees it with no marks at all.
  - 7. The app never shows the marks to another reader, on the rule in MKT-21902.
- **Data:** the reader's own last visit to the listing.
- **API and events:** none.
- **UI:** the listing; states: unread changes, read.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record; `packages/db/src/repos/` for the reader's own visits.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] Only changed parts marked.
  - [ ] Own changes unmarked.
  - [ ] Mark clears.
  - [ ] No count.
  - [ ] Nothing for a new reader.
- **Test plan:** unit (marks from a stored visit), manual script (change a listing and open it as a reader who saw it before).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's record at commit 37105ab and no rule covers a marker for changes since a visit.
- **Arabic and RTL:** The mark sits on the edge the page's direction begins at.

### MKT-21901 A marker on a change the reader already read

- **Parent / sub-features:** child of MKT-21900, children MKT-21901.1 (the mark), MKT-21901.2 (the reader), MKT-21901.3 (limits)
- **What it does:** Clears a change's mark once a reader has read it, and never leaves a mark on something they have seen.
- **Rules and edge cases:**
  - 1. A change's mark goes when the reader has read that part and the app never waits for them to close the listing, on the rule in MKT-21900.
  - 2. The app never marks the same change again on the reader's next visit.
  - 3. A change the reader scrolls past without reading keeps its mark.
  - 4. The app never clears a mark on a part the reader never saw.
  - 5. A reader who clears one mark by hand loses only that one.
  - 6. The app never shows the reader a list of changes they have read.
  - 7. The app never keeps a mark for a change that was undone, on the rule in MKT-20702.
- **Data:** the reader's own last visit.
- **API and events:** none.
- **UI:** the listing; states: mark cleared.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record; `packages/db/src/repos/` for the reader's own visits.
- **Dependencies:** MKT-21900.
- **Acceptance:**
  - [ ] Mark clears on reading.
  - [ ] Never back.
  - [ ] Unread keeps it.
  - [ ] One at a time.
  - [ ] Undone change unmarked.
- **Test plan:** unit (mark cleared), manual script (read a marked change and reopen the listing).
- **Sources:** our design.
- **Baseline:** no rule covers clearing a change's mark at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21902 A change the reader never sees marked

- **Parent / sub-features:** child of MKT-21900, children MKT-21902.1 (the change), MKT-21902.2 (the reader), MKT-21902.3 (limits)
- **What it does:** Keeps a mark off the things a reader could not have seen before, and never marks an item that is new to them.
- **Rules and edge cases:**
  - 1. A part of a listing that did not exist on the reader's last visit carries no mark, on the rule in MKT-21900.
  - 2. The app never marks a listing's first version as changed, on the rule in MKT-21600.
  - 3. The app never marks a new screenshot as a changed one, on the rule in MKT-21700.
  - 4. The app never marks a change that only the publisher can see.
  - 5. A reader who follows the publisher sees no marks on items they have never opened, on the rule in MKT-16700.
  - 6. The app never shows a mark in a search result, on the rule in MKT-21701.
  - 7. The app never marks a part of a listing that was hidden and came back, on the rule in MKT-20504.
- **Data:** the reader's own last visit.
- **API and events:** none.
- **UI:** the listing; states: new part, changed part.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21900.
- **Acceptance:**
  - [ ] New parts unmarked.
  - [ ] First version unmarked.
  - [ ] New screenshots unmarked.
  - [ ] Nothing in results.
  - [ ] Followers see none.
- **Test plan:** unit (marks only on changed parts), manual script (add a screenshot and open the listing as an earlier reader).
- **Sources:** our design.
- **Baseline:** no rule covers what a reader never sees marked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21903 A marker that lasts too long

- **Parent / sub-features:** child of MKT-21900, children MKT-21903.1 (the time), MKT-21903.2 (the reader), MKT-21903.3 (limits)
- **What it does:** Keeps an old mark from piling up on a listing a reader has not opened in months, and never shows them a wall of marks.
- **Rules and edge cases:**
  - 1. A reader who returns after a long time sees the listing without marks and the app never shows every change since their last visit, on the rule in MKT-21900.
  - 2. The app never counts the marks it did not show.
  - 3. The app never tells the reader that marks were left out.
  - 4. A reader who returns after a short time sees the marks as any other.
  - 5. The app never keeps a stored visit older than the time it keeps visits.
  - 6. The app never shows marks for changes the publisher made before the reader's own first visit.
  - 7. The app never shows a mark on a listing the reader has never opened, on the rule in MKT-21902.
- **Data:** the reader's own last visit.
- **API and events:** none.
- **UI:** the listing; states: long absence, short absence.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record; `packages/core/src/archive-limits.ts` for what the app keeps.
- **Dependencies:** MKT-21900.
- **Acceptance:**
  - [ ] No wall of marks.
  - [ ] Nothing counted.
  - [ ] Nothing said.
  - [ ] Short absence marked.
  - [ ] Old visits dropped.
- **Test plan:** unit (marks after a long gap), manual script (open a listing changed many times).
- **Sources:** our design.
- **Baseline:** no rule covers a mark that outlasts a long absence at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21904 What a marker never changes

- **Parent / sub-features:** child of MKT-21900, children MKT-21904.1 (the limits), MKT-21904.2 (the reader), MKT-21904.3 (limits)
- **What it does:** Keeps a mark a reader's own note about what they have read, and never a change to the listing or to what others see.
- **Rules and edge cases:**
  - 1. A mark never changes the listing's own words, screenshots, or price, on the rule in MKT-5000.
  - 2. A mark never reaches another reader, on the rule in MKT-21900.
  - 3. A mark never appears in the listing's own record of who looked, on the rule in MKT-13200.
  - 4. A mark never changes the item's own version, on the rule in MKT-11000.
  - 5. A mark never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 6. A mark never survives the listing being withdrawn, on the rule in MKT-9900.
  - 7. A mark never reaches the publisher as a count of readers who saw a change.
- **Data:** the reader's own last visit.
- **API and events:** none.
- **UI:** the listing; states: any mark.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21900.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Nothing shared.
  - [ ] Version untouched.
  - [ ] Not in reviews.
  - [ ] Nothing told to the publisher.
- **Test plan:** unit (mark has no other effect), manual script (read a marked listing in two accounts).
- **Sources:** our design.
- **Baseline:** no rule covers what a marker never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
