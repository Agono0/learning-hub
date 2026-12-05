# 07.344 Design marketplace: two listings a publisher bundles

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item that needs another item is MKT-28200, a reader who buys the same item twice is MKT-30700, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34400 Two listings a publisher bundles

- **Parent / sub-features:** child of MKT-28200, children MKT-34400.1 (the bundle), MKT-34400.2 (the publisher), MKT-34400.3 (limits)
- **What it does:** Sells two listings together at one price, and never takes either listing away from someone who bought it alone.
- **Rules and edge cases:**
  - 1. A publisher sells two listings together at one price, on the rule in MKT-25600.
  - 2. The app never takes a listing away from someone who bought it alone, on the rule in MKT-34404.
  - 3. A publisher who bundles sees both listings and the price in plain words, on the rule in MKT-34400.
  - 4. The app never changes either listing's own price, on the rule in MKT-34400.
  - 5. A reader who buys sees both items in their library, on the rule in MKT-34402.
  - 6. The app never counts a bundle as one item, on the rule in MKT-34404.
  - 7. A publisher who ends the bundle sees buyers keep both items, on the rule in MKT-34401.
- **Data:** the bundle's own listings.
- **API and events:** none.
- **UI:** the publisher's own page; states: bundle set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] Bundle price set.
  - [ ] Single buyers keep theirs.
  - [ ] Both shown.
  - [ ] Prices kept.
  - [ ] Both in library.
- **Test plan:** unit (bundle path), manual script (bundle two listings and buy it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers two listings sold together.
- **Arabic and RTL:** Direction independent.

### MKT-34401 A reader who already owns one of the two

- **Parent / sub-features:** child of MKT-34400, children MKT-34401.1 (the owned one), MKT-34401.2 (the reader), MKT-34401.3 (limits)
- **What it does:** Says plainly to a reader who owns one of the two, and never charges them twice for it.
- **Rules and edge cases:**
  - 1. A reader who owns one of the two sees one plain line, on the rule in MKT-30700.
  - 2. The app never charges twice for an item already owned, on the rule in MKT-34404.
  - 3. A reader who looks sees what the bundle adds for them, on the rule in MKT-34401.
  - 4. The app never changes the price of the item they own, on the rule in MKT-34401.
  - 5. A reader who buys sees the missing item added, on the rule in MKT-34400.
  - 6. The app never counts the owned item as a second purchase, on the rule in MKT-34404.
  - 7. A reader who owns both sees the bundle closed to them, on the rule in MKT-34401.
- **Data:** the bundle's own listings.
- **API and events:** none.
- **UI:** the listing; states: one already owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing charged twice.
  - [ ] What it adds stated.
  - [ ] Owned price kept.
  - [ ] Both owned closes it.
- **Test plan:** unit (owned path), manual script (buy a bundle holding an owned item).
- **Sources:** our design.
- **Baseline:** no rule covers a bundle where the reader owns one item at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34402 A bundle where one listing is retired

- **Parent / sub-features:** child of MKT-34400, children MKT-34402.1 (the retirement), MKT-34402.2 (the buyer), MKT-34402.3 (limits)
- **What it does:** Keeps a bundle working for buyers when one of its listings retires, and never sells a bundle that is missing a listing.
- **Rules and edge cases:**
  - 1. A buyer keeps both items when one listing retires, on the rule in MKT-34000.
  - 2. The app never sells a bundle missing one of its listings, on the rule in MKT-34404.
  - 3. A publisher who looks sees the bundle marked as incomplete, on the rule in MKT-34402.
  - 4. The app never changes the retired listing's own files, on the rule in MKT-34402.
  - 5. A reader who opens it sees the remaining listing alone, on the rule in MKT-34400.
  - 6. The app never counts an incomplete bundle as a sale, on the rule in MKT-34404.
  - 7. A publisher who replaces the listing sees the bundle sell again, on the rule in MKT-34402.
- **Data:** the bundle's own listings.
- **API and events:** none.
- **UI:** the publisher's own page; states: bundle incomplete.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34400.
- **Acceptance:**
  - [ ] Buyers keep both.
  - [ ] Incomplete bundle not sold.
  - [ ] Marked for the publisher.
  - [ ] Files kept.
  - [ ] Replacement sells.
- **Test plan:** unit (retired path), manual script (retire one listing of a bundle).
- **Sources:** our design.
- **Baseline:** no rule covers a bundle with a retired listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-34403 A bundle a reader wants to split

- **Parent / sub-features:** child of MKT-34400, children MKT-34403.1 (the split), MKT-34403.2 (the reader), MKT-34403.3 (limits)
- **What it does:** Says plainly that a bundle is bought whole, and never lets a reader take one item out of it at part of the price.
- **Rules and edge cases:**
  - 1. A reader who asks to split sees one plain line that it is whole, on the rule in MKT-25600.
  - 2. The app never sells part of a bundle at part of the price, on the rule in MKT-34404.
  - 3. A reader who looks sees each listing's own price apart, on the rule in MKT-34403.
  - 4. The app never changes a listing's own price to split it, on the rule in MKT-34403.
  - 5. A reader who buys one listing alone sees it as any other, on the rule in MKT-34400.
  - 6. The app never counts a split ask as a bundle sale, on the rule in MKT-34404.
  - 7. A reader who asks again sees the same plain line, on the rule in MKT-34403.
- **Data:** the bundle's own listings.
- **API and events:** none.
- **UI:** the listing; states: split asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing split.
  - [ ] Separate prices shown.
  - [ ] Prices kept.
  - [ ] Single listing works.
- **Test plan:** unit (split path), manual script (ask to buy one item of a bundle).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks to split a bundle at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34404 What a bundle never changes

- **Parent / sub-features:** child of MKT-34400, children MKT-34404.1 (the limits), MKT-34404.2 (the buyer), MKT-34404.3 (limits)
- **What it does:** Keeps a bundle a way to buy two listings, and never a change to either listing or to a buyer's own record.
- **Rules and edge cases:**
  - 1. A bundle never changes either listing's own price, on the rule in MKT-25600.
  - 2. A bundle never changes either listing's own licence, on the rule in MKT-26200.
  - 3. A bundle never changes either listing's own support period, on the rule in MKT-33300.
  - 4. A bundle never changes a buyer's own record of what they paid, on the rule in MKT-34404.
  - 5. A bundle never changes what a search finds about either item, on the rule in MKT-28900.
  - 6. A bundle never changes another publisher's own listings, on the rule in MKT-34404.
  - 7. A bundle never changes the refund window of either listing, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any bundle.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34400.
- **Acceptance:**
  - [ ] Prices kept.
  - [ ] Licences kept.
  - [ ] Support kept.
  - [ ] Paid amounts kept.
  - [ ] Refund windows kept.
- **Test plan:** unit (no stored change), manual script (buy a bundle and compare both listings).
- **Sources:** our design.
- **Baseline:** no rule covers what a bundle never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
