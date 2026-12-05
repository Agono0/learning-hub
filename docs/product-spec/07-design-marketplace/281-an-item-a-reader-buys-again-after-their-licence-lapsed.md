# 07.281 Design marketplace: an item a reader buys again after their licence lapsed

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose licence changes for new buyers is MKT-27800, a licence is MKT-16200, and item records live in `packages/db/src/repos/canvas.ts`.

### MKT-28100 An item a reader buys again after their licence lapsed

- **Parent / sub-features:** child of MKT-16200, children MKT-28100.1 (the second buy), MKT-28100.2 (the reader), MKT-28100.3 (limits)
- **What it does:** Sells a reader the item again after their licence ran out, and never treats the second buy as a first one.
- **Rules and edge cases:**
  - 1. A reader whose licence ran out buys the item again at the price shown, on the rule in MKT-16200.
  - 2. The app never charges a reader for a licence that still runs, on the rule in MKT-28104.
  - 3. A reader who buys again sees their earlier receipt kept beside the new one, on the rule in MKT-28100.
  - 4. The app never deletes the earlier receipt when a licence lapses, on the rule in MKT-28102.
  - 5. A reader who buys again sees the item open with the new licence, on the rule in MKT-28100.
  - 6. The app never counts the second buy as a first purchase in the item's own count, on the rule in MKT-28104.
  - 7. A reader who buys again while the old licence still runs sees no second charge, on the rule in MKT-28101.
- **Data:** the reader's own licences and receipts.
- **API and events:** none.
- **UI:** the item page; states: licence lapsed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-16200.
- **Acceptance:**
  - [ ] Second buy at the shown price.
  - [ ] Nothing charged while it runs.
  - [ ] Both receipts kept.
  - [ ] Item opens on the new licence.
  - [ ] No charge twice.
- **Test plan:** unit (second buy path), manual script (let a licence lapse and buy the item again).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own licence records at commit 37105ab and no rule covers buying again after a lapse.
- **Arabic and RTL:** The receipt's own dates read in the user's own direction, and the item's own name in its own.

### MKT-28101 A reader who buys again before their licence runs out

- **Parent / sub-features:** child of MKT-28100, children MKT-28101.1 (the early buy), MKT-28101.2 (the reader), MKT-28101.3 (limits)
- **What it does:** Tells a reader their licence still runs before they buy the item a second time, and never takes a second payment for the same stretch.
- **Rules and edge cases:**
  - 1. A reader with a running licence sees when it ends before buying, on the rule in MKT-28100.
  - 2. The app never takes a second payment for a stretch the reader already has, on the rule in MKT-28104.
  - 3. A reader who goes ahead sees the new licence start when the old one ends, on the rule in MKT-28101.
  - 4. The app never runs two licences for the same item side by side, on the rule in MKT-28101.
  - 5. A reader who stops at the line keeps the licence they had, on the rule in MKT-16200.
  - 6. The app never counts the line as a refused sale, on the rule in MKT-28104.
  - 7. A reader whose licence ends the next day sees the new one take over without a gap, on the rule in MKT-28100.
- **Data:** the reader's own licences.
- **API and events:** none.
- **UI:** the item page; states: licence still running.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28100.
- **Acceptance:**
  - [ ] End date shown.
  - [ ] No double payment.
  - [ ] New licence follows the old.
  - [ ] No side by side licences.
  - [ ] No gap.
- **Test plan:** unit (early buy path), manual script (buy an item with a licence still running).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who buys again before their licence runs out at commit 37105ab.
- **Arabic and RTL:** The end date reads in the reader's own direction.

### MKT-28102 A lapsed licence the reader wants back

- **Parent / sub-features:** child of MKT-28100, children MKT-28102.1 (the restore), MKT-28102.2 (the reader), MKT-28102.3 (limits)
- **What it does:** Keeps a lapsed reader's own item and their files on their device, and never deletes work they made with it.
- **Rules and edge cases:**
  - 1. A lapsed licence leaves the item's own files on the reader's device, on the rule in MKT-28100.
  - 2. The app never deletes a reader's own work because a licence lapsed, on the rule in MKT-28104.
  - 3. A reader whose licence lapsed sees what still works and what does not, on the rule in MKT-28102.
  - 4. The app never hides a reader's own saved items when a licence lapses, on the rule in MKT-28102.
  - 5. A reader who buys again sees their old work open as before, on the rule in MKT-28100.
  - 6. The app never counts a lapsed licence as a refund, on the rule in MKT-28104.
  - 7. A reader whose licence lapsed keeps their own receipt for as long as they have an account, on the rule in MKT-28102.
- **Data:** the reader's own licences, receipts and files.
- **API and events:** none.
- **UI:** the item page; states: lapsed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28100.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Work kept.
  - [ ] What still works is named.
  - [ ] Saved items kept.
  - [ ] Receipt kept.
- **Test plan:** unit (lapse path), manual script (let a licence lapse and open the item).
- **Sources:** our design.
- **Baseline:** no rule covers a lapsed licence the reader wants back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28103 A reader who buys again on a different account

- **Parent / sub-features:** child of MKT-28100, children MKT-28103.1 (the other account), MKT-28103.2 (the reader), MKT-28103.3 (limits)
- **What it does:** Keeps a second buy on another account apart from the first, and never joins two accounts through an item.
- **Rules and edge cases:**
  - 1. A second buy on another account stays under that account, on the rule in MKT-28100.
  - 2. The app never joins two accounts because the same person bought the item, on the rule in MKT-28104.
  - 3. A reader who buys on another account sees only that account's own receipts there, on the rule in MKT-28103.
  - 4. The app never moves a licence from one account to another, on the rule in MKT-28103.
  - 5. A reader who signs in to the first account sees the first licence as it was, on the rule in MKT-28100.
  - 6. The app never counts two accounts as one buyer in the item's own count, on the rule in MKT-28104.
  - 7. A reader who wants one licence moved asks the publisher, on the rule in MKT-26100.
- **Data:** each account's own licences.
- **API and events:** none.
- **UI:** the item page; states: second account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28100.
- **Acceptance:**
  - [ ] Licences stay per account.
  - [ ] No joining.
  - [ ] Own receipts per account.
  - [ ] Nothing moved.
  - [ ] Counts per buyer kept.
- **Test plan:** unit (second account path), manual script (buy the same item on two accounts).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who buys again on a different account at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28104 What a second buy never changes

- **Parent / sub-features:** child of MKT-28100, children MKT-28104.1 (the limits), MKT-28104.2 (the reader), MKT-28104.3 (limits)
- **What it does:** Keeps a second buy a new licence for the same item, and never a change to the item itself or to the reader's first receipt.
- **Rules and edge cases:**
  - 1. A second buy never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A second buy never changes the item's own price for other readers, on the rule in MKT-6000.
  - 3. A second buy never changes the reader's own first receipt, on the rule in MKT-28100.
  - 4. A second buy never changes the item's own reviews, on the rule in MKT-25800.
  - 5. A second buy never changes the reader's own saved items, on the rule in MKT-28104.
  - 6. A second buy never changes another reader's own licence, on the rule in MKT-16200.
  - 7. A second buy never changes the publisher's own word about the item, on the rule in MKT-28104.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any second buy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28100.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] First receipt kept.
  - [ ] Reviews kept.
  - [ ] Other licences kept.
- **Test plan:** unit (no stored change beyond the new licence), manual script (buy twice and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a second buy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
