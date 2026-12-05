# 07.317 Design marketplace: a publisher who offers a listing in two currencies

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a buyer's own currency at checkout is MKT-26200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31700 A publisher who offers a listing in two currencies

- **Parent / sub-features:** child of MKT-25600, children MKT-31700.1 (the currencies), MKT-31700.2 (the publisher), MKT-31700.3 (limits)
- **What it does:** Lets a publisher set a listing's own price in two currencies, and never converts one into the other for them.
- **Rules and edge cases:**
  - 1. A publisher sets a price in two currencies of their own choosing, on the rule in MKT-25600.
  - 2. The app never converts one price into the other for the publisher, on the rule in MKT-31704.
  - 3. A publisher who sets both sees each price in its own currency, on the rule in MKT-31700.
  - 4. The app never changes a price the publisher typed, on the rule in MKT-31700.
  - 5. A reader sees the price in the currency their own region uses, on the rule in MKT-31702.
  - 6. The app never counts two prices as two listings, on the rule in MKT-31704.
  - 7. A publisher who removes one currency sees the other kept, on the rule in MKT-31701.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the publisher's own page; states: two prices.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Two currencies.
  - [ ] Nothing converted.
  - [ ] Each price shown.
  - [ ] Typed price kept.
  - [ ] One removal works.
- **Test plan:** unit (two-currency path), manual script (set two prices and open the listing from two regions).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a price in two currencies.
- **Arabic and RTL:** Each price keeps the direction of its own currency.

### MKT-31701 A currency a publisher cannot price in

- **Parent / sub-features:** child of MKT-31700, children MKT-31701.1 (the refusal), MKT-31701.2 (the publisher), MKT-31701.3 (limits)
- **What it does:** Refuses a currency the marketplace cannot charge in, in one line, and never keeps a price no reader can pay.
- **Rules and edge cases:**
  - 1. A currency the marketplace cannot charge in is refused in one plain line, on the rule in MKT-31700.
  - 2. The app never keeps a price in a currency nobody can pay, on the rule in MKT-31704.
  - 3. A publisher who sees the line sees which currencies the marketplace takes, on the rule in MKT-31701.
  - 4. The app never changes the publisher's other price for the refusal, on the rule in MKT-31701.
  - 5. A reader sees no price in a refused currency, on the rule in MKT-31700.
  - 6. The app never counts a refused currency as a missing price, on the rule in MKT-31704.
  - 7. A publisher who picks a currency the marketplace takes sees it accepted, on the rule in MKT-31701.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the publisher's own page; states: currency refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31700.
- **Acceptance:**
  - [ ] Refusal stated.
  - [ ] Currencies listed.
  - [ ] Other price kept.
  - [ ] No unpayable price.
  - [ ] Allowed currency works.
- **Test plan:** unit (refusal path), manual script (try a currency the marketplace does not take).
- **Sources:** our design.
- **Baseline:** no rule covers a currency a publisher cannot price in at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-31702 A reader whose own region has no price

- **Parent / sub-features:** child of MKT-31700, children MKT-31702.1 (the reader), MKT-31702.2 (the publisher), MKT-31702.3 (limits)
- **What it does:** Shows a reader whose region has no price the nearest set price plainly marked as another currency, and never converts it silently.
- **Rules and edge cases:**
  - 1. A reader whose region has no price sees the publisher's other price with its currency named, on the rule in MKT-31700.
  - 2. The app never converts a price into the reader's own currency for them, on the rule in MKT-31704.
  - 3. A reader who sees another currency sees a plain line that it is not theirs, on the rule in MKT-31702.
  - 4. The app never charges a reader in a currency they did not see, on the rule in MKT-31702.
  - 5. A publisher who sees the reader's view sees the same line, on the rule in MKT-31700.
  - 6. The app never counts a region without a price as sold out, on the rule in MKT-31704.
  - 7. A reader who checks out sees the currency they saw confirmed, on the rule in MKT-31702.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the listing; states: another currency.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31700.
- **Acceptance:**
  - [ ] Other price shown.
  - [ ] Currency named.
  - [ ] Line shown.
  - [ ] No silent conversion.
  - [ ] Checkout currency confirmed.
- **Test plan:** unit (region path), manual script (open the listing from a region with no price).
- **Sources:** our design.
- **Baseline:** no rule covers a reader whose own region has no price at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-31703 A publisher who changes one price and not the other

- **Parent / sub-features:** child of MKT-31700, children MKT-31703.1 (the change), MKT-31703.2 (the publisher), MKT-31703.3 (limits)
- **What it does:** Changes only the price the publisher edited, and never adjusts the other to match.
- **Rules and edge cases:**
  - 1. A publisher who edits one price changes only that one, on the rule in MKT-31700.
  - 2. The app never adjusts the other price to match, on the rule in MKT-31704.
  - 3. A publisher who saves sees both prices as they now stand, on the rule in MKT-31703.
  - 4. The app never keeps a reader's old price after a change, on the rule in MKT-31703.
  - 5. A reader who bought before the change keeps their own price, on the rule in MKT-31700.
  - 6. The app never counts a changed price as a new listing, on the rule in MKT-31704.
  - 7. A publisher who edits the other price later sees both changed, on the rule in MKT-31703.
- **Data:** the listing's own prices.
- **API and events:** none.
- **UI:** the publisher's own page; states: one price changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31700.
- **Acceptance:**
  - [ ] Only one price changed.
  - [ ] No matching adjustment.
  - [ ] Both shown.
  - [ ] Old purchases kept.
  - [ ] Second edit works.
- **Test plan:** unit (one-price path), manual script (change one price and check the other).
- **Sources:** our design.
- **Baseline:** no rule covers changing one price and not the other at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-31704 What two currencies never change

- **Parent / sub-features:** child of MKT-31700, children MKT-31704.1 (the limits), MKT-31704.2 (the publisher), MKT-31704.3 (limits)
- **What it does:** Keeps two prices two ways to pay for one item, and never a conversion, a discount or a change to a reader's own record.
- **Rules and edge cases:**
  - 1. Two prices never convert into each other, on the rule in MKT-31704.
  - 2. Two prices never change the listing's own licence, on the rule in MKT-27800.
  - 3. Two prices never change a reader's own purchase, on the rule in MKT-31704.
  - 4. Two prices never change the marketplace's own fee, on the rule in MKT-31704.
  - 5. Two prices never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Two prices never change another publisher's own listing, on the rule in MKT-31704.
  - 7. Two prices never change what the marketplace stores about a reader, on the rule in MKT-31704.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31700.
- **Acceptance:**
  - [ ] No conversion.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Fee kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (set two prices and check both stay as typed).
- **Sources:** our design.
- **Baseline:** no rule covers what two currencies never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
