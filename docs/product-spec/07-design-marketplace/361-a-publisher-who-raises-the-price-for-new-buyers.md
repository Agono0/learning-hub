# 07.361 Design marketplace: a publisher who raises the price for new buyers

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a listing a publisher lets a reader price is MKT-34100, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36100 A publisher who raises the price for new buyers

- **Parent / sub-features:** child of MKT-25600, children MKT-36100.1 (the raise), MKT-36100.2 (the publisher), MKT-36100.3 (limits)
- **What it does:** Raises a listing's price for new buyers, and never charges a buyer who paid before the raise a second time.
- **Rules and edge cases:**
  - 1. A publisher raises a listing's price for new buyers, on the rule in MKT-25600.
  - 2. The app never charges an earlier buyer again after a raise, on the rule in MKT-36104.
  - 3. A publisher who raises sees both prices in plain words, on the rule in MKT-36100.
  - 4. The app never changes what an earlier buyer paid, on the rule in MKT-36100.
  - 5. A buyer who looks after sees the new price, on the rule in MKT-36102.
  - 6. The app never counts the raise as a new listing, on the rule in MKT-36104.
  - 7. A publisher who raises again sees the second raise apply to new buyers only, on the rule in MKT-36101.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the publisher's own page; states: price raised.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] New price for new buyers.
  - [ ] Nobody charged twice.
  - [ ] Both prices shown.
  - [ ] Old payments kept.
  - [ ] Second raise works.
- **Test plan:** unit (raise path), manual script (raise a price and check an earlier buyer's record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a price raise for new buyers only.
- **Arabic and RTL:** Prices read in the buyer's own number format and direction.

### MKT-36101 A raise the publisher sets to start on a day

- **Parent / sub-features:** child of MKT-36100, children MKT-36101.1 (the day), MKT-36101.2 (the publisher), MKT-36101.3 (limits)
- **What it does:** Starts a raised price on the day the publisher picked, and never charges the new price a minute early.
- **Rules and edge cases:**
  - 1. A raise starts on the day the publisher picked, on the rule in MKT-25600.
  - 2. The app never charges the new price before that day, on the rule in MKT-36104.
  - 3. A publisher who sets a day sees it written out, on the rule in MKT-36101.
  - 4. The app never changes the listing's own words for the day, on the rule in MKT-36101.
  - 5. A buyer who buys before the day pays the old price, on the rule in MKT-36100.
  - 6. The app never counts the day as a sale, on the rule in MKT-36104.
  - 7. A publisher who ends the day early sees the old price again for new buyers, on the rule in MKT-36101.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the publisher's own page; states: raise scheduled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36100.
- **Acceptance:**
  - [ ] Starts on the day.
  - [ ] Nothing early.
  - [ ] Day shown.
  - [ ] Old price before.
  - [ ] Ending early works.
- **Test plan:** unit (day path), manual script (set a raise for tomorrow and buy today).
- **Sources:** our design.
- **Baseline:** no rule covers a raise set to start on a day at commit 37105ab.
- **Arabic and RTL:** The day reads in the publisher's own direction.

### MKT-36102 A buyer who had a listing in their basket before a raise

- **Parent / sub-features:** child of MKT-36100, children MKT-36102.1 (the basket), MKT-36102.2 (the buyer), MKT-36102.3 (limits)
- **What it does:** Says plainly which price a buyer pays when a raise lands while the item sits in their basket, and never charges more than the price they saw.
- **Rules and edge cases:**
  - 1. A buyer sees which price they pay after a raise, on the rule in MKT-25600.
  - 2. The app never charges more than the price the buyer saw, on the rule in MKT-36104.
  - 3. A buyer who looks sees both prices named, on the rule in MKT-36102.
  - 4. The app never changes the basket's own other items, on the rule in MKT-36102.
  - 5. A buyer who pays sees the amount they agreed, on the rule in MKT-34300.
  - 6. The app never counts the basket as a purchase, on the rule in MKT-36104.
  - 7. A buyer who waits past the day sees the new price before paying, on the rule in MKT-36102.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the basket; states: price changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36100.
- **Acceptance:**
  - [ ] Price named.
  - [ ] Nothing above what was seen.
  - [ ] Both shown.
  - [ ] Other items kept.
  - [ ] New price before paying.
- **Test plan:** unit (basket path), manual script (raise a price with the item in a basket).
- **Sources:** our design.
- **Baseline:** no rule covers a basket held through a price raise at commit 37105ab.
- **Arabic and RTL:** The prices read in the buyer's own number format.

### MKT-36103 A raise on a listing a team bought seats for

- **Parent / sub-features:** child of MKT-36100, children MKT-36103.1 (the seats), MKT-36103.2 (the publisher), MKT-36103.3 (limits)
- **What it does:** Keeps a team's seat price as it was when they bought, and never raises a seat already paid for.
- **Rules and edge cases:**
  - 1. A team keeps the seat price it paid, on the rule in MKT-25600.
  - 2. The app never raises a seat already paid for, on the rule in MKT-36104.
  - 3. A publisher who raises sees the team seats named, on the rule in MKT-36103.
  - 4. The app never changes the team's own seat count, on the rule in MKT-36103.
  - 5. A team that adds a seat sees the new price for the new seat, on the rule in MKT-34200.
  - 6. The app never counts a seat added as a new team, on the rule in MKT-36104.
  - 7. A team that renews sees the new price named before it pays, on the rule in MKT-36103.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the publisher's own page; states: seats at the old price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36100.
- **Acceptance:**
  - [ ] Paid seats kept.
  - [ ] No raise on them.
  - [ ] Seats named.
  - [ ] Seat count kept.
  - [ ] Renewal price shown.
- **Test plan:** unit (seat path), manual script (raise a price on a listing a team bought).
- **Sources:** our design.
- **Baseline:** no rule covers a raise on a listing a team bought seats for at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36104 What a raise never changes

- **Parent / sub-features:** child of MKT-36100, children MKT-36104.1 (the limits), MKT-36104.2 (the buyer), MKT-36104.3 (limits)
- **What it does:** Keeps a raise a change to what new buyers pay, and never a change to an earlier payment, a licence or a buyer's files.
- **Rules and edge cases:**
  - 1. A raise never changes what an earlier buyer paid, on the rule in MKT-36104.
  - 2. A raise never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A raise never changes a buyer's own files, on the rule in MKT-36104.
  - 4. A raise never changes the support period, on the rule in MKT-33300.
  - 5. A raise never changes a bundle's own price, on the rule in MKT-34400.
  - 6. A raise never changes the listing's own reviews, on the rule in MKT-36104.
  - 7. A raise never changes another listing's own price, on the rule in MKT-36104.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any raise.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36100.
- **Acceptance:**
  - [ ] Paid amounts kept.
  - [ ] Licence kept.
  - [ ] Files kept.
  - [ ] Bundles kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (raise a price and compare an earlier buyer's record).
- **Sources:** our design.
- **Baseline:** no rule covers what a raise never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
