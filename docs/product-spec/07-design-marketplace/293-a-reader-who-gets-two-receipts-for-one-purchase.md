# 07.293 Design marketplace: a reader who gets two receipts for one purchase

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who pays with a code is MKT-29000, a card that is refused is MKT-26600, and sale records live in `packages/db/src/repos/canvas.ts`.

### MKT-29300 A reader who gets two receipts for one purchase

- **Parent / sub-features:** child of MKT-29000, children MKT-29300.1 (the two receipts), MKT-29300.2 (the reader), MKT-29300.3 (limits)
- **What it does:** Shows a reader both receipts when one purchase produced two, and never hides the second one.
- **Rules and edge cases:**
  - 1. A purchase with two receipts shows both, each with its own time, on the rule in MKT-29000.
  - 2. The app never hides a second receipt behind the first, on the rule in MKT-29304.
  - 3. A reader who sees two receipts can tell which one was charged, on the rule in MKT-29300.
  - 4. The app never deletes a receipt a reader was charged for, on the rule in MKT-29304.
  - 5. A reader whose second receipt is void sees it marked as void, on the rule in MKT-29301.
  - 6. The app never counts two receipts as two licences, on the rule in MKT-29300.
  - 7. A reader who opens the item sees one licence for one purchase, on the rule in MKT-16200.
- **Data:** the reader's own receipts and licences.
- **API and events:** none.
- **UI:** the reader's own purchases; states: two receipts.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29000.
- **Acceptance:**
  - [ ] Both receipts shown.
  - [ ] Each with its own time.
  - [ ] Charged one marked.
  - [ ] Nothing deleted.
  - [ ] One licence.
- **Test plan:** unit (two receipt path), manual script (make a purchase that produces two receipts and read both).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the sale's own records at commit 37105ab and no rule covers two receipts for one purchase.
- **Arabic and RTL:** Amounts read in the reader's own direction.

### MKT-29301 A second receipt that is void

- **Parent / sub-features:** child of MKT-29300, children MKT-29301.1 (the void receipt), MKT-29301.2 (the reader), MKT-29301.3 (limits)
- **What it does:** Marks a receipt that was voided, and never leaves a reader wondering whether they paid twice.
- **Rules and edge cases:**
  - 1. A voided receipt is marked void in plain words, on the rule in MKT-29300.
  - 2. The app never leaves a reader unsure whether they paid twice, on the rule in MKT-29304.
  - 3. A reader who opens a voided receipt sees nothing was taken from them, on the rule in MKT-29301.
  - 4. The app never deletes a voided receipt, on the rule in MKT-29301.
  - 5. A reader whose money comes back sees it named on the receipt, on the rule in MKT-29300.
  - 6. The app never counts a voided receipt as a refund the reader asked for, on the rule in MKT-22600.
  - 7. A reader who opens the item sees the licence from the receipt that stands, on the rule in MKT-16200.
- **Data:** the reader's own receipts and licences.
- **API and events:** none.
- **UI:** the reader's own purchases; states: void receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29300.
- **Acceptance:**
  - [ ] Marked void.
  - [ ] Nothing taken named.
  - [ ] Receipt kept.
  - [ ] Money back named.
  - [ ] Licence from the standing receipt.
- **Test plan:** unit (void path), manual script (void a second receipt and read the reader's purchases).
- **Sources:** our design.
- **Baseline:** no rule covers a second receipt that is void at commit 37105ab.
- **Arabic and RTL:** Direction follows the receipt's own text.

### MKT-29302 A reader who asks about two receipts

- **Parent / sub-features:** child of MKT-29300, children MKT-29302.1 (the question), MKT-29302.2 (the reader), MKT-29302.3 (limits)
- **What it does:** Lets a reader ask about a purchase with two receipts, and never makes them explain it twice.
- **Rules and edge cases:**
  - 1. A question about a purchase carries both receipts with it, on the rule in MKT-29300.
  - 2. The app never makes a reader explain the same purchase twice, on the rule in MKT-29304.
  - 3. A reader who asks sees both receipts named in their own question, on the rule in MKT-29302.
  - 4. The app never sends the question to the publisher as well, on the rule in MKT-29302.
  - 5. A reader who gets an answer sees it on the purchase, on the rule in MKT-29300.
  - 6. The app never counts the question as a report against the publisher, on the rule in MKT-28600.
  - 7. A reader whose case closes sees both receipts as they stand, on the rule in MKT-29302.
- **Data:** the reader's own receipts.
- **API and events:** none.
- **UI:** the reader's own purchases; states: asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29300.
- **Acceptance:**
  - [ ] Both receipts attached.
  - [ ] Nothing asked twice.
  - [ ] Receipts named.
  - [ ] Not sent to the publisher.
  - [ ] Answer on the purchase.
- **Test plan:** unit (question path), manual script (ask about a purchase with two receipts).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks about two receipts at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-29303 A reader who buys the same item twice by mistake

- **Parent / sub-features:** child of MKT-29300, children MKT-29303.1 (the second buy), MKT-29303.2 (the reader), MKT-29303.3 (limits)
- **What it does:** Tells a reader they already own the item before a second purchase goes through, and never stops them if they go ahead.
- **Rules and edge cases:**
  - 1. A reader who already owns the item sees a plain line before buying again, on the rule in MKT-29300.
  - 2. The app never stops a reader who goes ahead, on the rule in MKT-29304.
  - 3. A reader who sees the line can stop before paying, on the rule in MKT-29303.
  - 4. The app never charges a reader who stopped at the line, on the rule in MKT-29303.
  - 5. A reader who buys anyway sees two licences with their own receipts, on the rule in MKT-29300.
  - 6. The app never counts a second buy as a mistake, on the rule in MKT-29304.
  - 7. A reader who asks for one of the two back sees it handled as a refund, on the rule in MKT-22600.
- **Data:** the reader's own licences and receipts.
- **API and events:** none.
- **UI:** the item page; states: already owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29300.
- **Acceptance:**
  - [ ] Line before buying.
  - [ ] Nothing stopped.
  - [ ] Nothing charged on stopping.
  - [ ] Two licences if they go ahead.
  - [ ] Refund path for one.
- **Test plan:** unit (owned path), manual script (buy an item the reader already owns).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who buys the same item twice by mistake at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29304 What a second receipt never changes

- **Parent / sub-features:** child of MKT-29300, children MKT-29304.1 (the limits), MKT-29304.2 (the reader), MKT-29304.3 (limits)
- **What it does:** Keeps a receipt a record of what was paid, and never a change to the item or to a licence the reader already has.
- **Rules and edge cases:**
  - 1. A second receipt never changes the first receipt's own amount, on the rule in MKT-29000.
  - 2. A second receipt never changes the item's own price, on the rule in MKT-6000.
  - 3. A second receipt never changes the reader's own first licence, on the rule in MKT-16200.
  - 4. A second receipt never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 5. A second receipt never changes the publisher's own earnings twice, on the rule in MKT-28700.
  - 6. A second receipt never changes the item's own install count twice, on the rule in MKT-13200.
  - 7. A second receipt never changes what a search finds for the item, on the rule in MKT-29304.
- **Data:** none.
- **API and events:** none.
- **UI:** the reader's own purchases; states: any second receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29300.
- **Acceptance:**
  - [ ] First receipt kept.
  - [ ] Price kept.
  - [ ] First licence kept.
  - [ ] Counts kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the receipt), manual script (make two receipts and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a second receipt never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
