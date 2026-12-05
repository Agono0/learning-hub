# 15.68 A credit balance on the account

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns money held on the account: a credit from a correction or an overpayment that the provider applies to future charges. The paper side of a credit is 20's file (CRN-001's family); the refund that returns money instead is 66's file; the ledger that refuses running balances is CEX-003; invoices are BIL-001's family.

Read in the tree before writing:

- CEX-003 refuses a running balance in our ledger export, deliberately: the number the provider holds is the provider's, and this file keeps it that way - we show the provider's figure, we never compute our own.
- CRN-001's credit note is a document that corrects an invoice; a credit balance is what the document's money becomes when it is not refunded. The two must point at each other, not blur.

### CRB-001 A credit balance is the provider's number, shown read-only with its sources named

- **Parent / sub-features:** root of 15.68. Children CRB-002 (applying the balance), CRB-003 (refunding or expiring a balance).
- **What it does:** When a correction or an overpayment leaves money on the account, the billing screen shows the held amount, its currency and the events that fed it, read straight from the provider.
- **Rules and edge cases:**
  - 1. The shown balance is fetched from the provider at view time and labeled with the fetch time, never cached into our own number, because per CEX-003's rule a balance we maintain will disagree with the provider on the worst possible day.
  - 2. Each source feeding the balance is listed: the credit note or the overpayment event, with its date and amount, because a bare figure invites the question "from what" and we already know the answer.
  - 3. The balance is read-only in our UI: no manual adjustment field, because a hand-editable money figure with no provider behind it is fiction with a text box (MKP-001's discipline covers the one stated exception, and it is settlement, not balance).
  - 4. A zero balance shows as zero, plainly, not hidden, because the owner who expects a credit and sees nothing will write to support; the owner who sees "0.00, no held credit" has their answer.
  - 5. A test shows a balance with two sources and asserts the figure, the fetch label and the source list.
  - 6. A test asserts no adjustment control exists on the screen.
- **Data:** no table; the provider read seam (`new`). Source events reference CRN-001's rows and the payment events.
- **API and events:** `GET /api/billing/credit-balance` (`new`), provider-backed.
- **UI:** the credit panel on the billing screen with amount, currency, fetch time and sources.
- **Repo placement:** core `packages/core/src/billing/credit-balance.ts` (`new`), the billing screen panel (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-003, CRN-001, CEX-003.
- **Acceptance:**
  - [ ] Provider-fetched, time-labeled.
  - [ ] Sources named.
  - [ ] Read-only, zero stated plainly.
- **Test plan:** a display test; a read-only test.
- **Sources:** our design.
- **Baseline:** `[ ]` no balance display exists.
- **Arabic and RTL:** The amount formats per BIL-003's currency rule, and the panel mirrors.

### CRB-002 The balance is applied by the provider at the next charge, and our invoice shows the application as its own lines

- **Parent / sub-features:** CRB-001. Children CRB-002.1 (the application), CRB-002.2 (the display).
- **What it does:** When the next invoice is issued, the provider draws the held credit down first; the invoice shows the charge, the credit applied and the remainder due as three stated figures.
- **Rules and edge cases:**
  - 1. Application order is the provider's: we never instruct which credit feeds which charge, because ordering rules are accounting policy and the provider already owns them; our job is faithful display (BIL-001).
  - 2. The invoice shows gross charge, credit applied and net due as three figures, matching PCM-002's discounted-invoice shape, because a net-only figure hides the credit's movement and the next question is "where did my credit go."
  - 3. An invoice fully covered by credit shows a net due of zero and is still a real invoice with its number and document, per INR-002's discipline, because a period with no paper is a period the books cannot close.
  - 4. The remaining balance after application updates on the credit panel at the same fetch-time discipline as CRB-001, because a stale "remaining" figure is a promise we cannot keep.
  - 5. The ledger carries the credit application as its own stated row kind, per CEX-001's event shape, so the export reconciles the charge, the credit and the payment without arithmetic.
  - 6. A test issues an invoice against a partial credit and asserts the three figures and the ledger rows.
  - 7. A test covers an invoice fully and asserts the zero-due document.
- **Data:** invoice line fields for credit applied (`new` columns, nullable, migration placeholder); the ledger row kind (`new`).
- **API and events:** the billing read path. Event `invoice.credit_applied`.
- **UI:** the invoice's credit lines and the updated credit panel.
- **Repo placement:** core `packages/core/src/billing/credit-balance.ts` (`new`), invoice shaping beside BIL-001's family, tests (`new`).
- **Dependencies:** CRB-001, BIL-001, INR-002, CEX-001, PCM-002.
- **Acceptance:**
  - [ ] Provider-owned application order.
  - [ ] Three figures on the invoice.
  - [ ] Zero-due invoices still issued.
- **Test plan:** a partial-credit test; a full-coverage test.
- **Sources:** our design.
- **Baseline:** `[ ]` no credit application display exists.
- **Arabic and RTL:** The three figures are labeled in the workspace language and formatted per BIL-003.

### CRB-003 Money held as credit can be refunded as money instead, and a balance never silently expires

- **Parent / sub-features:** CRB-001. Children CRB-003.1 (credit to refund), CRB-003.2 (no silent expiry).
- **What it does:** The owner can ask to turn a held credit into a refund through RFD-001's path; a credit that would expire under the provider's rules warns the owner before it does.
- **Rules and edge cases:**
  - 1. The credit-to-refund request is a refund request (RFD-001) with its source named as the balance, because the decision, the record and the audit trail are the same act and should not grow a second shape.
  - 2. A granted request refunds through the provider and reduces the balance by the same figure, shown on the credit panel, because a refund that leaves the displayed balance untouched is a double gift the books will catch later.
  - 3. If the provider's rules expire credit, the panel states the expiry date from the provider, and the billing contact is told one period ahead, per IDO-002's once-plainly discipline, because money vanishing without warning is the definition of a dark pattern.
  - 4. If the provider does not expire credit, the panel says so in one line, because "no expiry" stated beats "no expiry" assumed.
  - 5. A test converts part of a balance to a refund and asserts the provider call, the reduced balance and the linked request.
  - 6. A test asserts the expiry line in both the expiring and non-expiring cases.
- **Data:** no new tables; the refund request row (RFD-001) carries a balance source flag (`new` column).
- **API and events:** RFD-001's path. Events `refund.requested` with the balance source, `credit.expiry_warned`.
- **UI:** the refund action on the credit panel and the expiry line.
- **Repo placement:** core `packages/core/src/billing/credit-balance.ts` (`new`), tests (`new`).
- **Dependencies:** CRB-001, RFD-001, RFD-002, IDO-002, BCT-003.
- **Acceptance:**
  - [ ] Credit-to-refund rides the refund path.
  - [ ] Balance and refund figures agree.
  - [ ] Expiry stated or its absence stated.
- **Test plan:** a conversion test; an expiry-line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no credit refund or expiry handling exists.
- **Arabic and RTL:** The panel and its lines are translated and mirrored.
