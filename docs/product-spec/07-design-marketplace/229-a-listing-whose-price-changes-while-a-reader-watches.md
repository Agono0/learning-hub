# 07.229 Design marketplace: a listing whose price changes while a reader watches

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item's own price is MKT-6000, a price in the reader's own currency is MKT-20900, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22900 A listing whose price changes while a reader watches

- **Parent / sub-features:** child of MKT-6000, children MKT-22900.1 (the change), MKT-22900.2 (the reader), MKT-22900.3 (limits)
- **What it does:** Shows a reader the price that is current when they buy, and never the one they saw a while ago without saying it changed.
- **Rules and edge cases:**
  - 1. A price that changes while a reader has the listing open shows the new one and the app never charges the old one, on the rule in MKT-6000.
  - 2. The app never changes a price without saying it changed to a reader who is looking at it, on the rule in MKT-22902.
  - 3. A reader who presses buy sees the price they will pay before they pay it, on the rule in MKT-20200.
  - 4. The app never raises a price while a reader is in the middle of paying, on the rule in MKT-22901.
  - 5. A change the publisher makes shows in the listing's own history, on the rule in MKT-11000.
  - 6. The app never shows a price in the reader's own currency if the publisher set another, on the rule in MKT-20900.
  - 7. A price that changes twice in a minute shows the last one.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: price changed while open.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's price.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] New price shown.
  - [ ] Change said.
  - [ ] Price before pay.
  - [ ] No change mid payment.
  - [ ] History shows it.
- **Test plan:** unit (price read), manual script (change a price while a listing is open).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own price at commit 37105ab and no rule covers a change while a reader watches.
- **Arabic and RTL:** The price follows the page's own direction.

### MKT-22901 A price that rises before the reader buys

- **Parent / sub-features:** child of MKT-22900, children MKT-22901.1 (the rise), MKT-22901.2 (the reader), MKT-22901.3 (limits)
- **What it does:** Keeps a rise from surprising a reader who already started paying, and never lets them pay more than they agreed to.
- **Rules and edge cases:**
  - 1. A rise that lands while a reader is paying stops the payment and the app never takes the higher amount, on the rule in MKT-22900.
  - 2. The reader sees the new price and the app never charges them without their own press again, on the rule in MKT-20200.
  - 3. The app never keeps a payment open across a price change.
  - 4. A rise the publisher sets for a future day applies from that day, on the rule in MKT-22903.
  - 5. The app never tells a reader the price will rise unless the publisher said so on the listing.
  - 6. A buyer who paid before the rise keeps the item at the price they paid.
  - 7. The app never raises a price for one reader over another, on the rule in MKT-6000.
- **Data:** the listing's own price and the payment.
- **API and events:** none.
- **UI:** the listing; states: rise during payment.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's price.
- **Dependencies:** MKT-22900.
- **Acceptance:**
  - [ ] Payment stopped.
  - [ ] New price shown.
  - [ ] Second press needed.
  - [ ] Paid price kept.
  - [ ] Same for all readers.
- **Test plan:** unit (payment against a changed price), manual script (raise a price while paying).
- **Sources:** our design.
- **Baseline:** no rule covers a price that rises before the reader buys at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22902 A price the reader saw earlier

- **Parent / sub-features:** child of MKT-22900, children MKT-22902.1 (the memory), MKT-22902.2 (the reader), MKT-22902.3 (limits)
- **What it does:** Keeps a reader from being told a price they saw earlier is still the price, and never shows them a stale number without a word.
- **Rules and edge cases:**
  - 1. A listing a reader comes back to shows its current price and the app never shows the one from their last visit, on the rule in MKT-22900.
  - 2. The app never marks an old price as a saving or a discount.
  - 3. A reader who saw a lower price earlier is not told they missed it.
  - 4. The app never keeps a price in the reader's own saved items that differs from the listing, on the rule in MKT-19200.
  - 5. A price a reader saw in a search result is refreshed when they open the listing, on the rule in MKT-19900.
  - 6. The app never shows a price from another item in place of this one, on the rule in MKT-13204.
  - 7. A reader who follows the listing hears about the change, on the rule in MKT-22701.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: returning reader.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's price.
- **Dependencies:** MKT-22900.
- **Acceptance:**
  - [ ] Current price shown.
  - [ ] No discount claim.
  - [ ] Nothing said about missing it.
  - [ ] Saved items match.
  - [ ] Search result refreshed.
- **Test plan:** unit (price read on open), manual script (change a price and return to the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a price the reader saw earlier at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22903 A price and a trial together

- **Parent / sub-features:** child of MKT-22900, children MKT-22903.1 (the trial), MKT-22903.2 (the reader), MKT-22903.3 (limits)
- **What it does:** Keeps a trial running at the price it started under, and never charges the new price at the end without saying so.
- **Rules and edge cases:**
  - 1. A trial that started before a price change ends at the price the reader was shown, on the rule in MKT-15300.
  - 2. The app never charges a new price at a trial's end without the reader's own press, on the rule in MKT-22900.
  - 3. A reader whose trial ends after a rise sees the new price in the listing and the old one on their own trial, on the rule in MKT-22902.
  - 4. The app never shortens a trial to land before a price change, on the rule in MKT-22500.
  - 5. A publisher who removes the trial leaves a running one as it was, on the rule in MKT-22501.
  - 6. The app never counts a trial's own end as a sale before the reader pays.
  - 7. A trial and a refund window never disagree about the day a reader's own money starts, on the rule in MKT-22600.
- **Data:** the listing's own price and the reader's own trial.
- **API and events:** none.
- **UI:** the listing; states: trial across a price change.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's price.
- **Dependencies:** MKT-22900.
- **Acceptance:**
  - [ ] Old price at the end.
  - [ ] No charge without a press.
  - [ ] Trial length kept.
  - [ ] Removal leaves it.
  - [ ] Window agrees.
- **Test plan:** unit (trial price fixed at start), manual script (raise a price during a trial).
- **Sources:** our design.
- **Baseline:** no rule covers a price change during a trial at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22904 What a price change never changes

- **Parent / sub-features:** child of MKT-22900, children MKT-22904.1 (the limits), MKT-22904.2 (the reader), MKT-22904.3 (limits)
- **What it does:** Keeps a price change a change to one number, and never a change to the item, its licence, or what a buyer already has.
- **Rules and edge cases:**
  - 1. A price change never changes the item's own version, on the rule in MKT-11000.
  - 2. A price change never changes the licence line, on the rule in MKT-9100.
  - 3. A price change never changes a buyer's own copy or their own right to use it.
  - 4. A price change never changes the item's own install count, on the rule in MKT-13200.
  - 5. A price change never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 6. A price change never reaches a reader who has not opened the listing, on the rule in MKT-22900.
  - 7. A price change never changes what a search result shows beyond the number, on the rule in MKT-19900.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: any price.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's price.
- **Dependencies:** MKT-22900.
- **Acceptance:**
  - [ ] Version untouched.
  - [ ] Licence untouched.
  - [ ] Buyer's copy kept.
  - [ ] Counts untouched.
  - [ ] Search shows only the number.
- **Test plan:** unit (price change has no other effect), manual script (change a price and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a price change never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
