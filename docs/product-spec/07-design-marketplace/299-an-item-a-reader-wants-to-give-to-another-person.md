# 07.299 Design marketplace: an item a reader wants to give to another person

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a publisher hands to another person is MKT-28000, an item set up for a family member is MKT-27600, and purchase records live in `packages/db/src/repos/canvas.ts`.

### MKT-29900 An item a reader wants to give to another person

- **Parent / sub-features:** child of MKT-27600, children MKT-29900.1 (the gift), MKT-29900.2 (the publisher), MKT-29900.3 (limits)
- **What it does:** Lets a reader buy an item for someone else, and never gives the other person's own details to the publisher.
- **Rules and edge cases:**
  - 1. A reader buys an item as a gift in one step from the item's own page, on the rule in MKT-27600.
  - 2. The app never gives the other person's own details to the publisher, on the rule in MKT-29904.
  - 3. A reader who buys a gift sees the item's own licence pass to the other person, on the rule in MKT-29900.
  - 4. The app never keeps a copy of the item for the buyer after a gift, on the rule in MKT-29904.
  - 5. A publisher who sees a gift sees one sale and no name, on the rule in MKT-29901.
  - 6. The app never counts a gift as two sales, on the rule in MKT-29904.
  - 7. A reader who changes their mind before the other person opens it can take it back, on the rule in MKT-29900.
- **Data:** the reader's own purchase and the other person's own address for the gift.
- **API and events:** none.
- **UI:** the item page; states: gift bought.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] One step to buy.
  - [ ] No details to the publisher.
  - [ ] Licence passes over.
  - [ ] No copy kept.
  - [ ] Take back before opening.
- **Test plan:** unit (gift path), manual script (buy an item as a gift and open it as the other person).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds purchase records at commit 37105ab and no rule covers buying an item for another person.
- **Arabic and RTL:** The gift's own message reads in the buyer's direction.

### MKT-29901 A publisher who learns an item was a gift

- **Parent / sub-features:** child of MKT-29900, children MKT-29901.1 (what is shown), MKT-29901.2 (the publisher), MKT-29901.3 (limits)
- **What it does:** Shows a publisher one sale with no buyer name and no gift message, and never a way to reach the other person.
- **Rules and edge cases:**
  - 1. A publisher sees a gift as one sale with no name, on the rule in MKT-29900.
  - 2. The app never shows a publisher the gift's own message, on the rule in MKT-29904.
  - 3. A publisher who sees the sale can answer questions from the person who now owns it, on the rule in MKT-29901.
  - 4. The app never gives a publisher a way to reach the buyer through the gift, on the rule in MKT-29901.
  - 5. A person who receives a gift can ask the publisher a question, on the rule in MKT-29900.
  - 6. The app never counts a gift's own question as the buyer's, on the rule in MKT-29904.
  - 7. A publisher who sees two gifts to one person sees two sales, on the rule in MKT-29901.
- **Data:** the sale's own record.
- **API and events:** none.
- **UI:** the publisher's own page; states: gift sale.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29900.
- **Acceptance:**
  - [ ] One sale, no name.
  - [ ] Message hidden.
  - [ ] Questions from the owner.
  - [ ] No contact route.
  - [ ] Two gifts, two sales.
- **Test plan:** unit (gift record path), manual script (view a gift sale on the publisher's own page).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who learns an item was a gift at commit 37105ab.
- **Arabic and RTL:** The sale's own words read in the publisher's direction.

### MKT-29902 A gift nobody opens

- **Parent / sub-features:** child of MKT-29900, children MKT-29902.1 (the unopened gift), MKT-29902.2 (the publisher), MKT-29902.3 (limits)
- **What it does:** Says plainly that a gift is waiting, and never hands the item to anyone else while it waits.
- **Rules and edge cases:**
  - 1. A gift that is not opened says so plainly to the buyer, on the rule in MKT-29900.
  - 2. The app never hands an unopened gift to anyone but the person it was bought for, on the rule in MKT-29904.
  - 3. A buyer who sees it waiting can send the same gift again, on the rule in MKT-29902.
  - 4. The app never sends the gift's own message more than once on its own, on the rule in MKT-29902.
  - 5. A publisher sees an unopened gift as a sale like any other, on the rule in MKT-29901.
  - 6. The app never counts an unopened gift as a lost sale, on the rule in MKT-29904.
  - 7. A person who opens it later sees the buyer's own message with it, on the rule in MKT-29902.
- **Data:** the reader's own purchase and the gift's state.
- **API and events:** none.
- **UI:** the item page; states: waiting to open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29900.
- **Acceptance:**
  - [ ] Waiting stated.
  - [ ] Only the named person gets it.
  - [ ] Resend possible.
  - [ ] Message once on its own.
  - [ ] Message on opening.
- **Test plan:** unit (unopened path), manual script (buy a gift and leave it unopened for a day).
- **Sources:** our design.
- **Baseline:** no rule covers a gift nobody opens at commit 37105ab.
- **Arabic and RTL:** The message reads in the buyer's own direction.

### MKT-29903 A gift returned to the buyer

- **Parent / sub-features:** child of MKT-29900, children MKT-29903.1 (the return), MKT-29903.2 (the publisher), MKT-29903.3 (limits)
- **What it does:** Brings a gift back to the buyer when the person it was bought for hands it back, and never leaves the item owned by nobody.
- **Rules and edge cases:**
  - 1. A person who was given an item can hand it back to the buyer in one step, on the rule in MKT-29900.
  - 2. The app never leaves a returned gift owned by nobody, on the rule in MKT-29904.
  - 3. A buyer who gets it back sees the item on their own list again, on the rule in MKT-29903.
  - 4. The app never tells the publisher who handed a gift back, on the rule in MKT-29903.
  - 5. A publisher who sees the return sees the sale unchanged, on the rule in MKT-29901.
  - 6. The app never counts a return as a refund, on the rule in MKT-29904.
  - 7. A person who hands it back loses their own copy at once, on the rule in MKT-29903.
- **Data:** the sale's own owner.
- **API and events:** none.
- **UI:** both sides' own pages; states: handed back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29900.
- **Acceptance:**
  - [ ] One step back.
  - [ ] Nobody left owning it.
  - [ ] Buyer sees it again.
  - [ ] Publisher told nothing.
  - [ ] Copy lost at once.
- **Test plan:** unit (return path), manual script (hand a gift back and check both sides' own lists).
- **Sources:** our design.
- **Baseline:** no rule covers a gift returned to the buyer at commit 37105ab.
- **Arabic and RTL:** Direction follows each side's own text.

### MKT-29904 What a gift never changes

- **Parent / sub-features:** child of MKT-29900, children MKT-29904.1 (the limits), MKT-29904.2 (the publisher), MKT-29904.3 (limits)
- **What it does:** Keeps a gift one sale that changes hands, and never a change to the item, its price or anyone else's own record.
- **Rules and edge cases:**
  - 1. A gift never changes the item's own price, on the rule in MKT-25600.
  - 2. A gift never changes the item's own licence for other readers, on the rule in MKT-27800.
  - 3. A gift never changes the item's own words, on the rule in MKT-29904.
  - 4. A gift never changes another reader's own purchase, on the rule in MKT-29904.
  - 5. A gift never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A gift never changes a publisher's own record beyond one sale, on the rule in MKT-28700.
  - 7. A gift never changes what the marketplace stores about the person who receives it beyond the item, on the rule in MKT-29904.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any gift.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29900.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Words kept.
  - [ ] Other purchases kept.
  - [ ] One sale recorded.
- **Test plan:** unit (no stored change), manual script (buy a gift and compare the item's own page and the publisher's own record).
- **Sources:** our design.
- **Baseline:** no rule covers what a gift never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
