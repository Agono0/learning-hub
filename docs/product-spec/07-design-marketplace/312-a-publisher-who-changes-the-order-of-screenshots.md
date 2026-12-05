# 07.312 Design marketplace: a publisher who changes the order of screenshots

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who replaces a reported screenshot is MKT-27400, screenshots a reader saves are MKT-26400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31200 A publisher who changes the order of screenshots

- **Parent / sub-features:** child of MKT-27400, children MKT-31200.1 (the order), MKT-31200.2 (the publisher), MKT-31200.3 (limits)
- **What it does:** Lets a publisher reorder screenshots and pick which one a reader sees first, and never loses one in the move.
- **Rules and edge cases:**
  - 1. A publisher reorders screenshots by moving them, on the rule in MKT-27400.
  - 2. The app never loses a screenshot in a reorder, on the rule in MKT-31204.
  - 3. A publisher who reorders sees which one a reader will see first, on the rule in MKT-31200.
  - 4. The app never picks a first screenshot the publisher did not, on the rule in MKT-31200.
  - 5. A reader sees the screenshots in the publisher's own order, on the rule in MKT-31202.
  - 6. The app never counts a reorder as a new screenshot, on the rule in MKT-31204.
  - 7. A publisher who moves one back sees the old order again, on the rule in MKT-31201.
- **Data:** the listing's own screenshots and their order.
- **API and events:** none.
- **UI:** the publisher's own page; states: reordered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27400.
- **Acceptance:**
  - [ ] Reorder works.
  - [ ] Nothing lost.
  - [ ] First one shown.
  - [ ] Reader's order matches.
  - [ ] Move back works.
- **Test plan:** unit (order path), manual script (reorder four screenshots and open the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers reordering screenshots.
- **Arabic and RTL:** The screenshots keep their own order whatever the listing's direction is.

### MKT-31201 A screenshot a reader saved before a reorder

- **Parent / sub-features:** child of MKT-31200, children MKT-31201.1 (the saved copy), MKT-31201.2 (the publisher), MKT-31201.3 (limits)
- **What it does:** Leaves a reader's own saved copy of a screenshot as it was, and never reaches into their device on a reorder.
- **Rules and edge cases:**
  - 1. A reader's own saved screenshot stays as it was after a reorder, on the rule in MKT-26400.
  - 2. The app never reaches into a reader's own device on a reorder, on the rule in MKT-31204.
  - 3. A reader who saved one sees the listing's own new order, on the rule in MKT-31200.
  - 4. The app never tells a reader that a screenshot moved, on the rule in MKT-31201.
  - 5. A publisher who reorders sees no reader's own saved copies, on the rule in MKT-31201.
  - 6. The app never counts a saved copy as a listing screenshot, on the rule in MKT-31204.
  - 7. A reader who saves again sees the new first screenshot, on the rule in MKT-31201.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: reordered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31200.
- **Acceptance:**
  - [ ] Saved copy unchanged.
  - [ ] Device untouched.
  - [ ] New order shown.
  - [ ] No notice sent.
  - [ ] New save uses the new order.
- **Test plan:** unit (saved path), manual script (save a screenshot, reorder, check the saved copy).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot a reader saved before a reorder at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-31202 A listing whose first screenshot changes

- **Parent / sub-features:** child of MKT-31200, children MKT-31202.1 (the first), MKT-31202.2 (the publisher), MKT-31202.3 (limits)
- **What it does:** Shows a reader the publisher's own new first screenshot everywhere the listing appears, and never leaves an old one in a preview.
- **Rules and edge cases:**
  - 1. A listing's own first screenshot shows in search results and previews, on the rule in MKT-31200.
  - 2. The app never leaves an old first screenshot in a preview, on the rule in MKT-31204.
  - 3. A publisher who changes the first sees it in a plain preview, on the rule in MKT-31202.
  - 4. The app never picks a first screenshot from another item, on the rule in MKT-31202.
  - 5. A reader who opens a shared link sees the new first screenshot, on the rule in MKT-31200.
  - 6. The app never counts a preview as a page view, on the rule in MKT-31204.
  - 7. A publisher who changes it back sees the old one in the next preview, on the rule in MKT-31202.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: first changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31200.
- **Acceptance:**
  - [ ] New first everywhere.
  - [ ] No old preview.
  - [ ] Preview shown to the publisher.
  - [ ] Nothing borrowed.
  - [ ] Change back works.
- **Test plan:** unit (first path), manual script (change the first screenshot and open a shared link).
- **Sources:** our design.
- **Baseline:** no rule covers a listing whose first screenshot changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-31203 A screenshot order a reader finds confusing

- **Parent / sub-features:** child of MKT-31200, children MKT-31203.1 (the confusion), MKT-31203.2 (the publisher), MKT-31203.3 (limits)
- **What it does:** Lets a reader tell the publisher when screenshots do not follow the item's own steps, and never reorders them for the publisher.
- **Rules and edge cases:**
  - 1. A reader can tell the publisher that screenshots do not follow the item's own steps, on the rule in MKT-31200.
  - 2. The app never reorders screenshots for the publisher, on the rule in MKT-31204.
  - 3. A reader who tells sees their own words reach the publisher, on the rule in MKT-31203.
  - 4. The app never shows a reader another reader's own note, on the rule in MKT-31203.
  - 5. A publisher who reads it sees the reader's own words without a name, on the rule in MKT-31200.
  - 6. The app never counts a note as a report of the listing, on the rule in MKT-31204.
  - 7. A publisher who reorders sees the note go from the listing, on the rule in MKT-31203.
- **Data:** the listing's own screenshots and notes.
- **API and events:** none.
- **UI:** the listing; states: note sent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31200.
- **Acceptance:**
  - [ ] Note possible.
  - [ ] Nothing reordered for them.
  - [ ] Note reaches the publisher.
  - [ ] Other notes hidden.
  - [ ] Note gone after a reorder.
- **Test plan:** unit (note path), manual script (send a note and reorder as the publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot order a reader finds confusing at commit 37105ab.
- **Arabic and RTL:** The note reads in the reader's own direction.

### MKT-31204 What a screenshot order never changes

- **Parent / sub-features:** child of MKT-31200, children MKT-31204.1 (the limits), MKT-31204.2 (the publisher), MKT-31204.3 (limits)
- **What it does:** Keeps an order a way the publisher arranges pictures, and never a change to the pictures, the item or a reader's own record.
- **Rules and edge cases:**
  - 1. An order never changes a screenshot's own bytes, on the rule in MKT-31204.
  - 2. An order never changes the words a screenshot carries, on the rule in MKT-30100.
  - 3. An order never changes an item's own price, on the rule in MKT-25600.
  - 4. An order never changes a reader's own purchase, on the rule in MKT-31204.
  - 5. An order never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An order never changes another publisher's own listing, on the rule in MKT-31204.
  - 7. An order never changes what the marketplace stores about a reader, on the rule in MKT-31204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any order.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31200.
- **Acceptance:**
  - [ ] Bytes kept.
  - [ ] Words kept.
  - [ ] Price kept.
  - [ ] Purchases kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (reorder screenshots and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a screenshot order never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
