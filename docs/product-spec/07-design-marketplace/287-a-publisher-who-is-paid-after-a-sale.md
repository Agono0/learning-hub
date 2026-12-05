# 07.287 Design marketplace: a publisher who is paid after a sale

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A price the publisher changes after a sale is MKT-25600, a reader who asks for a refund is MKT-25200, and sales records live in `packages/db/src/repos/canvas.ts`.

### MKT-28700 A publisher who is paid after a sale

- **Parent / sub-features:** child of MKT-25600, children MKT-28700.1 (the payment), MKT-28700.2 (the publisher), MKT-28700.3 (limits)
- **What it does:** Shows a publisher what a sale earned them after the marketplace's own share, and never changes the reader's own receipt.
- **Rules and edge cases:**
  - 1. A sale shows the publisher what it earned after the marketplace's own share, on the rule in MKT-25600.
  - 2. The app never changes a reader's own receipt through a payout, on the rule in MKT-28704.
  - 3. A publisher who opens a sale sees the reader's own currency and the amount they paid, on the rule in MKT-28700.
  - 4. The app never shows a publisher a reader's own name or address, on the rule in MKT-28704.
  - 5. A publisher who sells in another currency sees the amount converted once, on the rule in MKT-17000.
  - 6. The app never counts a refunded sale as earnings, on the rule in MKT-25200.
  - 7. A publisher whose sale is refunded sees the earning taken back, on the rule in MKT-28701.
- **Data:** the sale and its own earnings.
- **API and events:** none.
- **UI:** the publisher's own sales; states: one sale.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Share shown.
  - [ ] Receipt unchanged.
  - [ ] Currency and amount shown.
  - [ ] No buyer name shown.
  - [ ] Refunds not counted.
- **Test plan:** unit (earning path), manual script (make a sale and open it as the publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the sale's own records at commit 37105ab and no rule covers what a publisher is paid.
- **Arabic and RTL:** Amounts read in the publisher's own direction, and the reader's own currency keeps its own symbol.

### MKT-28701 A sale a reader gets back

- **Parent / sub-features:** child of MKT-28700, children MKT-28701.1 (the refund), MKT-28701.2 (the publisher), MKT-28701.3 (limits)
- **What it does:** Takes a refunded sale out of a publisher's own earnings, and never leaves a publisher paid for an item the reader no longer has.
- **Rules and edge cases:**
  - 1. A refunded sale shows a negative line in the publisher's own earnings, on the rule in MKT-28700.
  - 2. The app never leaves a publisher paid for an item the reader no longer has, on the rule in MKT-28704.
  - 3. A publisher who sees the line can read why in one plain sentence, on the rule in MKT-28701.
  - 4. The app never names the reader who asked for the refund, on the rule in MKT-25200.
  - 5. A publisher whose refund lands after a payout sees it taken from the next one, on the rule in MKT-28700.
  - 6. The app never counts a refund as a sale with a lower price, on the rule in MKT-28704.
  - 7. A publisher whose refund is refused sees the sale stand, on the rule in MKT-28701.
- **Data:** the sale and its own earnings.
- **API and events:** none.
- **UI:** the publisher's own sales; states: refunded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-28700.
- **Acceptance:**
  - [ ] Negative line shown.
  - [ ] Nothing paid for a lost item.
  - [ ] Reason in one sentence.
  - [ ] Reader not named.
  - [ ] Next payout adjusted.
- **Test plan:** unit (refund path), manual script (refund a sale and open the publisher's earnings).
- **Sources:** our design.
- **Baseline:** no rule covers a sale a reader gets back at commit 37105ab.
- **Arabic and RTL:** The reason reads in the publisher's own direction.

### MKT-28702 A publisher whose earnings are held

- **Parent / sub-features:** child of MKT-28700, children MKT-28702.1 (the hold), MKT-28702.2 (the publisher), MKT-28702.3 (limits)
- **What it does:** Holds a publisher's own earnings while a dispute about their sales is open, and never hides the hold from them.
- **Rules and edge cases:**
  - 1. A hold names the sales it covers and the reason, on the rule in MKT-28700.
  - 2. The app never hides a hold from the publisher, on the rule in MKT-28704.
  - 3. A publisher who sees the hold can read what would clear it, on the rule in MKT-28702.
  - 4. The app never keeps a hold on earnings the dispute does not touch, on the rule in MKT-28702.
  - 5. A publisher whose dispute closes sees the hold lift, on the rule in MKT-28700.
  - 6. The app never counts a held sale as a lost one, on the rule in MKT-28704.
  - 7. A publisher who sells during a hold sees the new sales earned as usual, on the rule in MKT-28702.
- **Data:** the sale and its own earnings.
- **API and events:** none.
- **UI:** the publisher's own sales; states: earnings held.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-28700.
- **Acceptance:**
  - [ ] Sales named.
  - [ ] Reason shown.
  - [ ] Clear path shown.
  - [ ] Other earnings free.
  - [ ] Hold lifts on close.
- **Test plan:** unit (hold path), manual script (open a dispute and read the publisher's earnings).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher whose earnings are held at commit 37105ab.
- **Arabic and RTL:** Direction follows the publisher's own text.

### MKT-28703 A publisher who sells the same item twice in a day

- **Parent / sub-features:** child of MKT-28700, children MKT-28703.1 (the second sale), MKT-28703.2 (the publisher), MKT-28703.3 (limits)
- **What it does:** Adds two sales of one item together, and never counts them as one sale with a doubled price.
- **Rules and edge cases:**
  - 1. Two sales of one item show as two lines with their own amounts, on the rule in MKT-28700.
  - 2. The app never counts two sales as one with a doubled price, on the rule in MKT-28704.
  - 3. A publisher who opens a day sees both sales and their total, on the rule in MKT-28703.
  - 4. The app never shows the readers' own names across the two sales, on the rule in MKT-28703.
  - 5. A publisher whose second sale is refunded sees one line go, on the rule in MKT-28701.
  - 6. The app never counts a second sale as a repeat of the first, on the rule in MKT-28704.
  - 7. A publisher who sells in two currencies sees each line in its own, on the rule in MKT-17000.
- **Data:** the sales and their own earnings.
- **API and events:** none.
- **UI:** the publisher's own sales; states: two sales in a day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-28700.
- **Acceptance:**
  - [ ] Two lines.
  - [ ] Not one doubled line.
  - [ ] Total shown.
  - [ ] No buyer names.
  - [ ] One line goes on refund.
- **Test plan:** unit (two sale path), manual script (sell an item twice in a day and read the earnings).
- **Sources:** our design.
- **Baseline:** no rule covers two sales of one item in a day at commit 37105ab.
- **Arabic and RTL:** Each amount reads in its own currency's direction.

### MKT-28704 What a payout never changes

- **Parent / sub-features:** child of MKT-28700, children MKT-28704.1 (the limits), MKT-28704.2 (the publisher), MKT-28704.3 (limits)
- **What it does:** Keeps a payout a matter of money owed, and never a change to the item, the reader's own receipt, or the publisher's own listing.
- **Rules and edge cases:**
  - 1. A payout never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A payout never changes the item's own price, on the rule in MKT-6000.
  - 3. A payout never changes a reader's own receipt or licence, on the rule in MKT-16200.
  - 4. A payout never changes the item's own install count, on the rule in MKT-13200.
  - 5. A payout never changes the publisher's own listing text, on the rule in MKT-28704.
  - 6. A payout never changes another publisher's own earnings, on the rule in MKT-28704.
  - 7. A payout never changes what a search finds for the item, on the rule in MKT-28704.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher's own sales; states: any payout.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-28700.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Receipts kept.
  - [ ] Counts kept.
  - [ ] Other publishers untouched.
- **Test plan:** unit (no stored change beyond the earnings), manual script (make a sale and compare the item, the receipt and the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a payout never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
