# 07.262 Design marketplace: a listing whose own price the publisher shows as a range

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price a reader sees before paying is MKT-6000, a price the publisher changes after a sale is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-26200 A listing whose own price the publisher shows as a range

- **Parent / sub-features:** child of MKT-6000, children MKT-26200.1 (the range), MKT-26200.2 (the user), MKT-26200.3 (limits)
- **What it does:** Shows a listing's price as the range the publisher set, and never shows a single figure in place of it.
- **Rules and edge cases:**
  - 1. A listing priced as a range shows both ends, on the rule in MKT-6000.
  - 2. The app never shows the lower end alone as if it were the price, on the rule in MKT-26204.
  - 3. A reader who opens such a listing sees what sets the price inside the range, on the rule in MKT-26200.
  - 4. The app never picks a price inside the range for the reader, on the rule in MKT-26204.
  - 5. A reader who pays sees the exact figure at the point of paying, on the rule in MKT-26201.
  - 6. The app never counts a range as a discount, on the rule in MKT-26200.
  - 7. A publisher who narrows the range sees the new ends on the listing at once, on the rule in MKT-26202.
- **Data:** the listing's own price range.
- **API and events:** none.
- **UI:** the item page; states: range shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Both ends shown.
  - [ ] Nothing shown as a single price.
  - [ ] What sets the price explained.
  - [ ] Exact figure at paying.
  - [ ] New ends at once.
- **Test plan:** unit (range path), manual script (open a listing priced as a range and read the price line).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a listing's own price at commit 37105ab and no rule covers a price shown as a range.
- **Arabic and RTL:** The range reads in the reader's own direction, and its numbers keep their own order inside either direction.

### MKT-26201 A range where the reader's own choice sets the price

- **Parent / sub-features:** child of MKT-26200, children MKT-26201.1 (the choice), MKT-26201.2 (the user), MKT-26201.3 (limits)
- **What it does:** Shows the exact figure a reader's own choice produces inside a range before they pay, and never charges a figure they did not see.
- **Rules and edge cases:**
  - 1. A reader's own choice inside a range produces one figure before paying, on the rule in MKT-26200.
  - 2. The app never charges a figure the reader did not see on screen, on the rule in MKT-26204.
  - 3. A reader who changes their choice sees the figure change with it, on the rule in MKT-26201.
  - 4. The app never keeps the first figure after a choice changes, on the rule in MKT-26201.
  - 5. A reader who pays sees the figure and the choice together in the receipt, on the rule in MKT-26200.
  - 6. The app never adds a fee inside the range without showing it, on the rule in MKT-26204.
  - 7. A reader who cancels before paying sees the range again, on the rule in MKT-26201.
- **Data:** the listing's own price range and the reader's choice.
- **API and events:** none.
- **UI:** the item page; states: choice made.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-26200.
- **Acceptance:**
  - [ ] One figure shown.
  - [ ] Nothing charged unseen.
  - [ ] Figure follows the choice.
  - [ ] Receipt holds both.
  - [ ] Range back on cancel.
- **Test plan:** unit (choice path), manual script (change the choice twice and read the figure each time).
- **Sources:** our design.
- **Baseline:** no rule covers a range where the reader's own choice sets the price at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26202 A range the publisher narrows after a sale

- **Parent / sub-features:** child of MKT-26200, children MKT-26202.1 (the narrowing), MKT-26202.2 (the user), MKT-26202.3 (limits)
- **What it does:** Keeps a sale at the figure the reader paid when the publisher narrows the range later, and never restates the sale at the new ends.
- **Rules and edge cases:**
  - 1. A sale keeps the figure the reader paid, on the rule in MKT-25600.
  - 2. The app never restates a past sale at the new range's own ends, on the rule in MKT-26204.
  - 3. A reader who opens their own receipt after the change sees the figure they paid, on the rule in MKT-26202.
  - 4. The app never changes a licence's own terms through a narrowed range, on the rule in MKT-16200.
  - 5. A publisher who narrows the range to one figure leaves the listing priced plainly, on the rule in MKT-26200.
  - 6. The app never tells a past buyer that the price went up, on the rule in MKT-26202.
  - 7. A reader who buys after the narrowing pays inside the new ends, on the rule in MKT-26201.
- **Data:** the listing's own price range and past sales.
- **API and events:** none.
- **UI:** the item page; states: range narrowed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-26200.
- **Acceptance:**
  - [ ] Paid figure kept.
  - [ ] Nothing restated.
  - [ ] Receipt unchanged.
  - [ ] Licence kept.
  - [ ] New buyers inside new ends.
- **Test plan:** unit (narrow path), manual script (buy inside a range, then narrow it).
- **Sources:** our design.
- **Baseline:** no rule covers a range the publisher narrows after a sale at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26203 A range with no upper end

- **Parent / sub-features:** child of MKT-26200, children MKT-26203.1 (the open end), MKT-26203.2 (the user), MKT-26203.3 (limits)
- **What it does:** Shows a range that starts at a figure and has no upper end, and never invents one.
- **Rules and edge cases:**
  - 1. A range with no upper end shows the starting figure and that it starts there, on the rule in MKT-26200.
  - 2. The app never invents an upper end for such a range, on the rule in MKT-26204.
  - 3. A reader who opens such a listing sees what the price depends on, on the rule in MKT-26203.
  - 4. The app never shows such a range as a single price, on the rule in MKT-26200.
  - 5. A reader who asks for a figure sees one before paying, on the rule in MKT-26201.
  - 6. The app never sorts such a listing as the most expensive, on the rule in MKT-26203.
  - 7. A publisher who sets an upper end later sees it on the listing at once, on the rule in MKT-26202.
- **Data:** the listing's own price range.
- **API and events:** none.
- **UI:** the item page; states: open ended range.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-26200.
- **Acceptance:**
  - [ ] Starting figure shown.
  - [ ] Nothing invented.
  - [ ] Dependency explained.
  - [ ] Figure before paying.
  - [ ] Sorting honest.
- **Test plan:** unit (open end path), manual script (open a listing with a starting figure and no upper end).
- **Sources:** our design.
- **Baseline:** no rule covers a range with no upper end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26204 What a price range never changes

- **Parent / sub-features:** child of MKT-26200, children MKT-26204.1 (the limits), MKT-26204.2 (the user), MKT-26204.3 (limits)
- **What it does:** Keeps a range a way of showing a price, and never a change to the figure charged, the licence, or the reader's own list.
- **Rules and edge cases:**
  - 1. A range never changes the figure a reader is charged for their own choice, on the rule in MKT-26201.
  - 2. A range never changes the licence a reader accepts, on the rule in MKT-16200.
  - 3. A range never changes the item's own install count, on the rule in MKT-13200.
  - 4. A range never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 5. A range never changes the order a reader's own search puts the item in beyond its price, on the rule in MKT-26203.
  - 6. A range never changes another listing's own price, on the rule in MKT-26200.
  - 7. A range never changes what a past buyer paid, on the rule in MKT-26202.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any range.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-26200.
- **Acceptance:**
  - [ ] Charged figure kept.
  - [ ] Licence kept.
  - [ ] Counts kept.
  - [ ] Other listings kept.
  - [ ] Past sales kept.
- **Test plan:** unit (no stored change), manual script (read a range listing and compare its price line before and after a reload).
- **Sources:** our design.
- **Baseline:** no rule covers what a price range never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
