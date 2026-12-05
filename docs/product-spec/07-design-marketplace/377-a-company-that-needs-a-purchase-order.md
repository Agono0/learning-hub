# 07.377 Design marketplace: a company that needs a purchase order

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher offers to a team is MKT-34200, a reader who needs a receipt is MKT-34500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37700 A company that needs a purchase order

- **Parent / sub-features:** child of MKT-34200, children MKT-37700.1 (the order), MKT-37700.2 (the buyer), MKT-37700.3 (limits)
- **What it does:** Lets a company buy with its own purchase order number, and never hands over the files before the order is approved.
- **Rules and edge cases:**
  - 1. A company buys with its own order number, on the rule in MKT-34200.
  - 2. The app never hands over files before an order is approved, on the rule in MKT-37704.
  - 3. A buyer who sets it sees the number in plain words, on the rule in MKT-37700.
  - 4. The app never changes the listing's own price for the order, on the rule in MKT-25600.
  - 5. A buyer who looks sees the order named in the library, on the rule in MKT-37702.
  - 6. The app never counts an unapproved order as a sale, on the rule in MKT-37704.
  - 7. A buyer whose order is approved sees the files appear, on the rule in MKT-37701.
- **Data:** the company's own order.
- **API and events:** none.
- **UI:** the listing; states: order number set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Number kept.
  - [ ] No files early.
  - [ ] Number shown.
  - [ ] Price kept.
  - [ ] Files on approval.
- **Test plan:** unit (order path), manual script (buy with an order number and check the library).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a purchase order.
- **Arabic and RTL:** The number reads in the buyer's own direction.

### MKT-37701 An order that is never approved

- **Parent / sub-features:** child of MKT-37700, children MKT-37701.1 (the wait), MKT-37701.2 (the buyer), MKT-37701.3 (limits)
- **What it does:** Says plainly when an order sits unapproved, and never leaves a buyer waiting with no word.
- **Rules and edge cases:**
  - 1. An order that sits unapproved says so plainly, on the rule in MKT-34200.
  - 2. The app never leaves a buyer waiting with no word, on the rule in MKT-37704.
  - 3. A buyer who looks sees how long it has waited, on the rule in MKT-37701.
  - 4. The app never changes the order's own number for the line, on the rule in MKT-37701.
  - 5. A buyer who asks sees a plain way to reach the publisher, on the rule in MKT-37700.
  - 6. The app never counts the wait as a refusal, on the rule in MKT-37704.
  - 7. A buyer who cancels sees nothing owed, on the rule in MKT-37701.
- **Data:** the company's own order.
- **API and events:** none.
- **UI:** the library; states: waiting for approval.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37700.
- **Acceptance:**
  - [ ] Wait named.
  - [ ] Nothing silent.
  - [ ] Time shown.
  - [ ] Publisher reachable.
  - [ ] Cancelling works.
- **Test plan:** unit (wait path), manual script (leave an order unapproved for a week).
- **Sources:** our design.
- **Baseline:** no rule covers an order that is never approved at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37702 An invoice a company's own finance team needs

- **Parent / sub-features:** child of MKT-37700, children MKT-37702.1 (the invoice), MKT-37702.2 (the buyer), MKT-37702.3 (limits)
- **What it does:** Gives a company an invoice with its own order number on it, and never leaves the number off.
- **Rules and edge cases:**
  - 1. An invoice carries the company's own order number, on the rule in MKT-34500.
  - 2. The app never leaves the order number off an invoice, on the rule in MKT-37704.
  - 3. A buyer who looks sees the number and the amount, on the rule in MKT-37702.
  - 4. The app never changes what the company paid, on the rule in MKT-37702.
  - 5. A buyer who keeps it sees it in their library, on the rule in MKT-31000.
  - 6. The app never counts the invoice as a new order, on the rule in MKT-37704.
  - 7. A buyer who needs a corrected one sees a plain way to ask, on the rule in MKT-37702.
- **Data:** the company's own order.
- **API and events:** none.
- **UI:** the library; states: invoice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37700.
- **Acceptance:**
  - [ ] Number present.
  - [ ] Amount shown.
  - [ ] Paid amount kept.
  - [ ] Stored in the library.
  - [ ] Correction offered.
- **Test plan:** unit (invoice path), manual script (open an invoice for a company order).
- **Sources:** our design.
- **Baseline:** no rule covers an invoice carrying an order number at commit 37105ab.
- **Arabic and RTL:** The invoice reads in the buyer's own direction.

### MKT-37703 An order that covers more seats later

- **Parent / sub-features:** child of MKT-37700, children MKT-37703.1 (the extra seats), MKT-37703.2 (the buyer), MKT-37703.3 (limits)
- **What it does:** Adds seats to an approved order, and never hands them out before the added part is approved.
- **Rules and edge cases:**
  - 1. A company adds seats to an approved order, on the rule in MKT-34200.
  - 2. The app never hands out seats before the added part is approved, on the rule in MKT-37704.
  - 3. A buyer who adds seats sees the new number named, on the rule in MKT-37703.
  - 4. The app never changes the seats already in use, on the rule in MKT-37703.
  - 5. A buyer who looks sees which seats wait, on the rule in MKT-37700.
  - 6. The app never counts the added part as a new order, on the rule in MKT-37704.
  - 7. A buyer whose added part is approved sees the seats open, on the rule in MKT-37703.
- **Data:** the company's own order.
- **API and events:** none.
- **UI:** the company's own page; states: seats added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37700.
- **Acceptance:**
  - [ ] Seats added.
  - [ ] Nothing handed out early.
  - [ ] Number named.
  - [ ] Used seats kept.
  - [ ] Approval opens them.
- **Test plan:** unit (seat path), manual script (add seats to an approved order).
- **Sources:** our design.
- **Baseline:** no rule covers an order that covers more seats later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37704 What an order never changes

- **Parent / sub-features:** child of MKT-37700, children MKT-37704.1 (the limits), MKT-37704.2 (the buyer), MKT-37704.3 (limits)
- **What it does:** Keeps an order a way a company pays, and never a change to the listing, its licence or the files a seat holder gets.
- **Rules and edge cases:**
  - 1. An order never changes the listing's own price, on the rule in MKT-25600.
  - 2. An order never changes the listing's own licence, on the rule in MKT-26200.
  - 3. An order never changes the files a seat holder gets, on the rule in MKT-37704.
  - 4. An order never changes another company's own order, on the rule in MKT-37704.
  - 5. An order never changes the support period, on the rule in MKT-33300.
  - 6. An order never changes the publisher's own earnings record, on the rule in MKT-37704.
  - 7. An order never changes a buyer's own personal purchase, on the rule in MKT-37704.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any order.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Seat files kept.
  - [ ] Other orders kept.
  - [ ] Personal buys kept.
- **Test plan:** unit (no stored change), manual script (buy with an order and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what an order never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
