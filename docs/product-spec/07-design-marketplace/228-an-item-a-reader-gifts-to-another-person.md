# 07.228 Design marketplace: an item a reader gifts to another person

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader buys is MKT-20200, an item installed into a page is MKT-9300, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-22800 An item a reader gifts to another person

- **Parent / sub-features:** child of MKT-20200, children MKT-22800.1 (the gift), MKT-22800.2 (the reader), MKT-22800.3 (limits)
- **What it does:** Lets a buyer pass an item they paid for to one other person, and never passes it on to a second person.
- **Rules and edge cases:**
  - 1. A gift names one receiver and the app never sends the item to more than one, on the rule in MKT-20200.
  - 2. The app never tells the receiver the buyer's own name unless the buyer asks, on the rule in MKT-22801.
  - 3. A receiver who takes the gift owns the item and the app never keeps it with the buyer, on the rule in MKT-22804.
  - 4. The app never gifts an item the buyer does not own.
  - 5. A gift the receiver does not take within its own time returns to the buyer, on the rule in MKT-22802.
  - 6. The app never counts a gift as a second sale, on the rule in MKT-13200.
  - 7. A gift of an item whose licence forbids passing it on is refused, on the rule in MKT-9100.
- **Data:** the buyer's own purchase and the gift.
- **API and events:** none.
- **UI:** the listing; states: gifted.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's licence line and the purchase.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] One receiver.
  - [ ] Name only if asked.
  - [ ] Receiver owns it.
  - [ ] Only what the buyer owns.
  - [ ] Returns when untaken.
- **Test plan:** unit (gift recorded), manual script (gift an owned item to another account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's licence line at commit 37105ab and no rule covers a gift.
- **Arabic and RTL:** Direction independent.

### MKT-22801 A gift the receiver already owns

- **Parent / sub-features:** child of MKT-22800, children MKT-22801.1 (the receiver), MKT-22801.2 (the reader), MKT-22801.3 (limits)
- **What it does:** Keeps a gift to someone who already owns the item from taking their money's worth twice, and never leaves the buyer without a way to use it.
- **Rules and edge cases:**
  - 1. A gift to a receiver who owns the item stays with the buyer and the app never takes the receiver's own copy, on the rule in MKT-22800.
  - 2. The receiver sees a plain line saying they own it already.
  - 3. The app never tells the buyer the receiver already owned it, on the rule in MKT-22804.
  - 4. A buyer who wants the item back finds it in their own items, on the rule in MKT-20200.
  - 5. The app never counts the gift as taken.
  - 6. A receiver who owns a different version of the item still takes the gift, on the rule in MKT-11000.
  - 7. The app never swaps the gift for another item.
- **Data:** the buyer's own purchase and the receiver's own items.
- **API and events:** none.
- **UI:** the listing; states: receiver owns it.
- **Repo placement:** `packages/core/src/plugin.ts` for the purchase.
- **Dependencies:** MKT-22800.
- **Acceptance:**
  - [ ] Stays with the buyer.
  - [ ] Receiver's copy untouched.
  - [ ] Plain line.
  - [ ] Buyer not told.
  - [ ] Other version still taken.
- **Test plan:** unit (gift refused), manual script (gift an item to an account that owns it).
- **Sources:** our design.
- **Baseline:** no rule covers a gift the receiver already owns at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22802 A gift that waits for the receiver

- **Parent / sub-features:** child of MKT-22800, children MKT-22802.1 (the wait), MKT-22802.2 (the reader), MKT-22802.3 (limits)
- **What it does:** Keeps a gift waiting a set time for the receiver, and never leaves it waiting with no end.
- **Rules and edge cases:**
  - 1. A gift waits for its own time and then returns to the buyer, on the rule in MKT-22800.
  - 2. The app never keeps a gift open past its time, on the rule in MKT-22803.
  - 3. A receiver who takes the gift at the last hour keeps it.
  - 4. The app never tells the buyer a gift is waiting more than once, on the rule in MKT-22804.
  - 5. A gift whose receiver never had an account returns without the app making one, on the rule in MKT-22800.
  - 6. The app never extends a gift's own time on its own.
  - 7. A buyer who takes a waiting gift back ends it, on the rule in MKT-22803.
- **Data:** the buyer's own purchase and the gift.
- **API and events:** none.
- **UI:** the listing; states: waiting.
- **Repo placement:** `packages/core/src/plugin.ts` for the purchase.
- **Dependencies:** MKT-22800.
- **Acceptance:**
  - [ ] Waits its time.
  - [ ] Returns after.
  - [ ] Last hour works.
  - [ ] No account made.
  - [ ] Not extended.
- **Test plan:** unit (gift expiry), manual script (leave a gift untaken and read the buyer's items).
- **Sources:** our design.
- **Baseline:** no rule covers a gift waiting for its receiver at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22803 A gift the reader takes back

- **Parent / sub-features:** child of MKT-22800, children MKT-22803.1 (the end), MKT-22803.2 (the reader), MKT-22803.3 (limits)
- **What it does:** Lets a buyer take a waiting gift back, and never takes one a receiver already has.
- **Rules and edge cases:**
  - 1. A buyer who takes a waiting gift back owns the item again and the app never keeps the gift open, on the rule in MKT-22802.
  - 2. The app never takes an item back from a receiver who already took it, on the rule in MKT-22800.
  - 3. A receiver who opens the gift after it was taken back sees a plain line.
  - 4. The app never tells the receiver the buyer took it back by name.
  - 5. A buyer who takes a gift back can gift the item again, on the rule in MKT-22800.
  - 6. The app never counts a taken back gift as a sale.
  - 7. A buyer who takes a gift back near its own end still owns the item, on the rule in MKT-22802.
- **Data:** the buyer's own purchase and the gift.
- **API and events:** none.
- **UI:** the listing; states: taken back.
- **Repo placement:** `packages/core/src/plugin.ts` for the purchase.
- **Dependencies:** MKT-22800.
- **Acceptance:**
  - [ ] Buyer owns it again.
  - [ ] Taken gifts stay.
  - [ ] Plain line.
  - [ ] No name.
  - [ ] Can gift again.
- **Test plan:** unit (gift ended), manual script (take a waiting gift back and open it as the receiver).
- **Sources:** our design.
- **Baseline:** no rule covers a gift taken back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22804 What a gift never changes

- **Parent / sub-features:** child of MKT-22800, children MKT-22804.1 (the limits), MKT-22804.2 (the reader), MKT-22804.3 (limits)
- **What it does:** Keeps a gift a change of who owns one copy, and never a change to the item or to the publisher's own record.
- **Rules and edge cases:**
  - 1. A gift never changes the item's own price, version, or licence line, on the rule in MKT-11000.
  - 2. A gift never changes the item's own install count beyond the receiver's own install, on the rule in MKT-13200.
  - 3. A gift never appears in the publisher's own record as a sale, on the rule in MKT-18702.
  - 4. A gift never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 5. A gift never reaches a third person, on the rule in MKT-22800.
  - 6. A gift never changes what a search result shows, on the rule in MKT-19900.
  - 7. A gift never changes the buyer's own refund window, on the rule in MKT-22600.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any gift.
- **Repo placement:** `packages/core/src/plugin.ts` for the purchase.
- **Dependencies:** MKT-22800.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Counts honest.
  - [ ] Not a publisher sale.
  - [ ] Nothing shared wider.
  - [ ] Window kept.
- **Test plan:** unit (no stored change to the item), manual script (gift an item and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a gift never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
