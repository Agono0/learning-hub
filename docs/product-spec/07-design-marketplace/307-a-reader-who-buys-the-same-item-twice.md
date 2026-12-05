# 07.307 Design marketplace: a reader who buys the same item twice

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who gets two receipts is MKT-29300, a reader who buys again after a lapse is MKT-28100, and purchase records live in `packages/db/src/repos/canvas.ts`.

### MKT-30700 A reader who buys the same item twice

- **Parent / sub-features:** child of MKT-28100, children MKT-30700.1 (the second buy), MKT-30700.2 (the publisher), MKT-30700.3 (limits)
- **What it does:** Stops a reader from paying twice for an item they already own, and never blocks a buy the reader really wants.
- **Rules and edge cases:**
  - 1. A reader who already owns an item sees one plain line instead of a buy button, on the rule in MKT-28100.
  - 2. The app never takes a second payment for an item a reader already owns, on the rule in MKT-30704.
  - 3. A reader who sees the line can open the item they own, on the rule in MKT-30700.
  - 4. The app never hides the price from a reader who owns the item, on the rule in MKT-30700.
  - 5. A publisher who sees one reader sees one sale, on the rule in MKT-30701.
  - 6. The app never counts an owned item as a second sale, on the rule in MKT-30704.
  - 7. A reader who wants a second copy for someone else sees the gift route, on the rule in MKT-29900.
- **Data:** the reader's own purchases.
- **API and events:** none.
- **UI:** the item page; states: already owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-28100.
- **Acceptance:**
  - [ ] Line instead of a button.
  - [ ] No second payment.
  - [ ] Owned item reachable.
  - [ ] Price still shown.
  - [ ] Gift route offered.
- **Test plan:** unit (owned path), manual script (open an item already bought and try to buy it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds purchase records at commit 37105ab and no rule covers buying the same item twice.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30701 A second payment that went through by mistake

- **Parent / sub-features:** child of MKT-30700, children MKT-30701.1 (the mistake), MKT-30701.2 (the publisher), MKT-30701.3 (limits)
- **What it does:** Gives back a second payment that went through, and never makes the reader ask the publisher for it.
- **Rules and edge cases:**
  - 1. A second payment for an owned item is given back in one step, on the rule in MKT-30700.
  - 2. The app never makes a reader ask the publisher for a second payment, on the rule in MKT-30704.
  - 3. A reader who sees the second payment sees it named as a repeat, on the rule in MKT-30701.
  - 4. The app never keeps the second payment as a gift, on the rule in MKT-30701.
  - 5. A publisher who sees the return sees one sale unchanged, on the rule in MKT-30700.
  - 6. The app never counts the return as a refund request, on the rule in MKT-30704.
  - 7. A reader who is given back sees the money on their own method, on the rule in MKT-30701.
- **Data:** the reader's own purchases.
- **API and events:** none.
- **UI:** the reader's own receipts; states: repeat payment.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-30700.
- **Acceptance:**
  - [ ] Return in one step.
  - [ ] Publisher not asked.
  - [ ] Named as a repeat.
  - [ ] One sale kept.
  - [ ] Money back.
- **Test plan:** unit (repeat path), manual script (pay twice and ask for the second back).
- **Sources:** our design.
- **Baseline:** no rule covers a second payment that went through by mistake at commit 37105ab.
- **Arabic and RTL:** The receipt's own words read in the reader's direction.

### MKT-30702 A reader who owns an item on another account

- **Parent / sub-features:** child of MKT-30700, children MKT-30702.1 (the other account), MKT-30702.2 (the publisher), MKT-30702.3 (limits)
- **What it does:** Says plainly when an item is owned on another account the reader has, and never merges the two accounts.
- **Rules and edge cases:**
  - 1. A reader who owns an item on another of their own accounts sees one plain line, on the rule in MKT-30700.
  - 2. The app never merges two accounts into one, on the rule in MKT-30704.
  - 3. A reader who sees the line can sign in on the other account, on the rule in MKT-30702.
  - 4. The app never shows one account's own purchases on the other, on the rule in MKT-30702.
  - 5. A publisher who sees the two accounts sees two sales, on the rule in MKT-30701.
  - 6. The app never counts a second account as a repeat payment, on the rule in MKT-30704.
  - 7. A reader who buys again on the second account sees one item on each, on the rule in MKT-30702.
- **Data:** the reader's own accounts and purchases.
- **API and events:** none.
- **UI:** the item page; states: owned elsewhere.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-30700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No merge.
  - [ ] Sign-in offered.
  - [ ] Purchases kept apart.
  - [ ] Two sales to the publisher.
- **Test plan:** unit (two-account path), manual script (own an item on one account and open it on the other).
- **Sources:** our design.
- **Baseline:** no rule covers an item owned on another account at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30703 A publisher who sells the same item under two names

- **Parent / sub-features:** child of MKT-30700, children MKT-30703.1 (the two names), MKT-30703.2 (the publisher), MKT-30703.3 (limits)
- **What it does:** Tells a reader when two listings are the same item, and never merges the two sales records.
- **Rules and edge cases:**
  - 1. A reader who owns one of two listings of the same item sees a plain note on the other, on the rule in MKT-30700.
  - 2. The app never merges two listings' own sales records, on the rule in MKT-30704.
  - 3. A publisher who publishes the same item twice sees a plain note, on the rule in MKT-30703.
  - 4. The app never removes either listing on its own, on the rule in MKT-30703.
  - 5. A reader who buys the second listing anyway keeps both, on the rule in MKT-30700.
  - 6. The app never counts the note as a report of the publisher, on the rule in MKT-30704.
  - 7. A publisher who withdraws one sees the note go, on the rule in MKT-30703.
- **Data:** the listings' own records.
- **API and events:** none.
- **UI:** the item page; states: same item twice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-30700.
- **Acceptance:**
  - [ ] Note on the second listing.
  - [ ] Records kept apart.
  - [ ] Publisher told.
  - [ ] Nothing removed.
  - [ ] Note gone on withdrawal.
- **Test plan:** unit (two-listing path), manual script (publish one item twice and own both).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who sells the same item under two names at commit 37105ab.
- **Arabic and RTL:** Direction follows each listing's own name.

### MKT-30704 What a repeat check never changes

- **Parent / sub-features:** child of MKT-30700, children MKT-30704.1 (the limits), MKT-30704.2 (the publisher), MKT-30704.3 (limits)
- **What it does:** Keeps a repeat check a line before paying, and never a change to the item, its price or anyone's own record.
- **Rules and edge cases:**
  - 1. A repeat check never changes an item's own price, on the rule in MKT-25600.
  - 2. A repeat check never changes an item's own licence, on the rule in MKT-27800.
  - 3. A repeat check never changes a reader's own purchase, on the rule in MKT-30704.
  - 4. A repeat check never changes a publisher's own record of other sales, on the rule in MKT-30704.
  - 5. A repeat check never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A repeat check never changes another reader's own purchases, on the rule in MKT-30704.
  - 7. A repeat check never changes what the marketplace stores about a reader beyond their purchases, on the rule in MKT-30704.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any repeat check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-30700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Other sales kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (open an owned item and compare its own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a repeat check never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
