# 07.322 Design marketplace: a listing whose own price the publisher lowers for a day

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a publisher who changes a listing is MKT-26000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32200 A listing whose own price the publisher lowers for a day

- **Parent / sub-features:** child of MKT-25600, children MKT-32200.1 (the lower price), MKT-32200.2 (the publisher), MKT-32200.3 (limits)
- **What it does:** Lowers a listing's own price until a time the publisher sets, and never leaves the lower price in place after that time.
- **Rules and edge cases:**
  - 1. A publisher lowers a price until a time they pick, on the rule in MKT-25600.
  - 2. The app never leaves the lower price after that time, on the rule in MKT-32204.
  - 3. A publisher who lowers it sees both prices and the end time in plain words, on the rule in MKT-32200.
  - 4. The app never changes the price for a buyer who already paid, on the rule in MKT-32200.
  - 5. A reader sees the lower price and the time it ends, on the rule in MKT-32202.
  - 6. The app never counts a lower price as a new listing, on the rule in MKT-32204.
  - 7. A publisher who ends it early sees the old price back, on the rule in MKT-32201.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the publisher's own page; states: lowered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Lower price with an end.
  - [ ] Ends on time.
  - [ ] Both prices shown.
  - [ ] Old buyers kept.
  - [ ] Early end works.
- **Test plan:** unit (lower path), manual script (lower a price for a minute and wait).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a price lowered for a day.
- **Arabic and RTL:** The end time reads in the publisher's own direction.

### MKT-32201 A lower price that ends while a reader is paying

- **Parent / sub-features:** child of MKT-32200, children MKT-32201.1 (the payment), MKT-32201.2 (the publisher), MKT-32201.3 (limits)
- **What it does:** Honours the lower price for a reader who started paying before it ended, and never charges them the higher one.
- **Rules and edge cases:**
  - 1. A reader who started paying before the end keeps the lower price, on the rule in MKT-25600.
  - 2. The app never charges the higher price to a reader who saw the lower one, on the rule in MKT-32204.
  - 3. A reader who pays after the end sees the higher price before they pay, on the rule in MKT-32201.
  - 4. The app never changes a price mid payment, on the rule in MKT-32201.
  - 5. A publisher who sees the sale sees the price the buyer paid, on the rule in MKT-32200.
  - 6. The app never counts a late sale as a fault of the publisher, on the rule in MKT-32204.
  - 7. A reader who stops paying sees no charge at all, on the rule in MKT-32201.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the checkout; states: price ended mid payment.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32200.
- **Acceptance:**
  - [ ] Lower price honoured.
  - [ ] No higher charge.
  - [ ] Higher price shown first.
  - [ ] No mid payment change.
  - [ ] Stop means no charge.
- **Test plan:** unit (payment path), manual script (start paying as the price ends).
- **Sources:** our design.
- **Baseline:** no rule covers a lower price that ends while a reader is paying at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32202 A reader who sees the lower price and the old one

- **Parent / sub-features:** child of MKT-32200, children MKT-32202.1 (the reader), MKT-32202.2 (the publisher), MKT-32202.3 (limits)
- **What it does:** Shows a reader both prices with the old one struck out plainly, and never invents an old price that was never charged.
- **Rules and edge cases:**
  - 1. A reader sees the lower price with the old one struck out, on the rule in MKT-25600.
  - 2. The app never shows an old price the publisher never charged, on the rule in MKT-32204.
  - 3. A reader who sees it sees when the lower price ends, on the rule in MKT-32202.
  - 4. The app never changes the old price shown for a reader's own region, on the rule in MKT-32202.
  - 5. A publisher who reads the listing sees the same two prices, on the rule in MKT-32200.
  - 6. The app never counts a struck price as a claim about value, on the rule in MKT-32204.
  - 7. A reader who comes back after the end sees one price only, on the rule in MKT-32202.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the listing; states: lowered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32200.
- **Acceptance:**
  - [ ] Both prices shown.
  - [ ] Nothing invented.
  - [ ] End time shown.
  - [ ] Same for the publisher.
  - [ ] One price after.
- **Test plan:** unit (reader path), manual script (open a lowered listing and again after the end).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who sees both prices at commit 37105ab.
- **Arabic and RTL:** The struck price keeps the reader's own direction.

### MKT-32203 A publisher who lowers the price twice in a day

- **Parent / sub-features:** child of MKT-32200, children MKT-32203.1 (the second lower), MKT-32203.2 (the publisher), MKT-32203.3 (limits)
- **What it does:** Applies the second lower price from the moment the publisher sets it, and never stacks the two.
- **Rules and edge cases:**
  - 1. A second lower price replaces the first from the moment it is set, on the rule in MKT-25600.
  - 2. The app never stacks two lower prices into one, on the rule in MKT-32204.
  - 3. A publisher who lowers it twice sees one price and one end time, on the rule in MKT-32203.
  - 4. The app never keeps the first lower price as an old price for readers, on the rule in MKT-32203.
  - 5. A reader who saw the first price sees the second before they pay, on the rule in MKT-32200.
  - 6. The app never counts a second lowering as a new listing, on the rule in MKT-32204.
  - 7. A publisher who ends it sees the price from before both, on the rule in MKT-32203.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the publisher's own page; states: lowered twice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32200.
- **Acceptance:**
  - [ ] Second replaces first.
  - [ ] Nothing stacked.
  - [ ] One end time.
  - [ ] First not shown as old.
  - [ ] End returns the base price.
- **Test plan:** unit (repeat path), manual script (lower a price twice in one day).
- **Sources:** our design.
- **Baseline:** no rule covers a price lowered twice in a day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32204 What a lower price never changes

- **Parent / sub-features:** child of MKT-32200, children MKT-32204.1 (the limits), MKT-32204.2 (the publisher), MKT-32204.3 (limits)
- **What it does:** Keeps a lower price a price for a time, and never a change to a paid price, a licence or a reader's own record.
- **Rules and edge cases:**
  - 1. A lower price never changes a price a buyer already paid, on the rule in MKT-32204.
  - 2. A lower price never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A lower price never changes a buyer's own refund window, on the rule in MKT-22600.
  - 4. A lower price never changes the marketplace's own fee for past sales, on the rule in MKT-32204.
  - 5. A lower price never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A lower price never changes another publisher's own listing, on the rule in MKT-32204.
  - 7. A lower price never changes what the marketplace stores about a reader, on the rule in MKT-32204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any lower price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32200.
- **Acceptance:**
  - [ ] Paid prices kept.
  - [ ] Licence kept.
  - [ ] Refund window kept.
  - [ ] Fees kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (lower a price and compare past sales).
- **Sources:** our design.
- **Baseline:** no rule covers what a lower price never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
