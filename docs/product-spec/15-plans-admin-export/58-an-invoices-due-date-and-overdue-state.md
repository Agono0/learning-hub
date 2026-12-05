# 15.58 An invoice's due date and overdue state

**Status:** reachable - `packages/core/src/billing/invoice-state.ts` exists and the import graph reaches it; `packages/core/tests/invoice-state.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `5d3fef7d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the invoice's own clock: when payment is due, when it is late, and what the owner sees at each point. Issuing is BIL-001's family in `07-billing-hygiene-and-support.md`; BIL-004 is the rule that a failed payment never locks anyone out of their data; the mail discipline is MLG-001's family; dunning retries ride the provider, with BIL-004 bounding what we do ourselves.

Read in the tree before writing:

- BIL-001 owns what the invoice states; this file adds the due date to that content and the overdue state to the invoice's life, under the same show-the-same-numbers rule.
- BIL-004 is the boundary: overdue is a state we name and show, never a lock we turn, and this file repeats that rule everywhere the state appears.
- The invoice list (INR-001's family) shows mail state; this file's payment state is a separate column with its own words, because "sent" and "paid" answer different questions.

### IDO-001 Every invoice carries a stated due date, and the invoice list shows paid, due or overdue in plain words

- **Parent / sub-features:** root of 15.58. Children IDO-002 (the overdue state and its notices), IDO-003 (the honesty rules).
- **What it does:** Each issued invoice carries a due date in the workspace's billing timezone (BIL-003); the invoice list shows each invoice's payment state - paid, due, or overdue with the days - in plain words.
- **Rules and edge cases:**
  - 1. The due date is stated at issue, in the billing timezone, and printed on the invoice itself, per BIL-003's one-currency-one-timezone rule, because a due date without a zone is a different deadline in every chair.
  - 2. The payment state is derived from facts, never set by hand: paid when the provider says paid, due until the date passes, overdue after, because a hand-set "paid" is how books stop matching the bank (SUP-001's support rules keep even support hands off this).
  - 3. Overdue shows the count of days, in words, on the list and on the invoice's own screen, because "overdue" alone makes the owner open the invoice to learn what the list could have said.
  - 4. The state column is separate from the mail state (INR-001's family) and the two are never merged into one badge, because a delivered invoice and a paid invoice are different facts and conflating them is how "did they get it?" gets answered with "yes" when the truth is "yes, and they have not paid."
  - 5. A test issues an invoice and asserts the due date on the document and the state words on the list.
  - 6. A test crosses the due date with a fixed clock and asserts the overdue words and day count.
  - 7. A test pays and asserts the state derives from the provider's fact.
- **Data:** `invoices.due_at` (`new` column), migration number placeholder; the state is computed.
- **API and events:** the billing read path. Events `invoice.overdue` (once per invoice).
- **UI:** the invoice list's payment-state column.
- **Repo placement:** core `packages/core/src/billing/invoice-state.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-003, INR-001, SUP-001.
- **Acceptance:**
  - [ ] A stated due date in the billing timezone, on the document.
  - [ ] States derived from facts, never set by hand.
  - [ ] Overdue carries the day count in words.
  - [ ] Payment state and mail state stay separate.
- **Test plan:** a document test; a clock test; a derivation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no due date or payment state exists on invoices.
- **Arabic and RTL:** The state words are translated; dates use the locale's formats.

### IDO-002 Overdue tells the billing contact once, plainly, and names what does not happen

- **Parent / sub-features:** IDO-001. Children IDO-002.1 (the notice), IDO-002.2 (the BIL-004 boundary).
- **What it does:** When an invoice passes its due date unpaid, the billing contact gets one plain notice naming the invoice, the amount, the days late and the payment path; the notice also names what does not happen.
- **Rules and edge cases:**
  - 1. The notice goes once per invoice, through the ordinary mail path with MLG-001's state discipline, because an overdue alarm that repeats is a dunning campaign, and the provider's retry schedule owns that role.
  - 2. The notice names the invoice, the amount with its currency, the days late and the payment path, and it names what does not happen: no lockout, no data loss, per BIL-004, because the first fear an overdue notice creates is the one our own rule forbids, and the notice should kill it in the same breath.
  - 3. The notice never goes to members who are not the billing contact, per ANC-001's audience discipline, because a workspace's money state is the owner's business, stated as such.
  - 4. A payment that arrives after the notice sends a follow-up only in the receipt sense (the ordinary paid state and its documents), never a "sorry for the alarm" mail, because the paid state on the invoice list is the apology.
  - 5. A test crosses overdue with a fixed clock and asserts the one notice, its contents and its audience.
  - 6. A test pays after the notice and asserts no second mail.
- **Data:** `invoices.overdue_noticed_at` (`new` column, nullable), migration number placeholder.
- **API and events:** the overdue event triggers the notice. Events covered by `invoice.overdue`.
- **UI:** the invoice screen's overdue banner with the payment path.
- **Repo placement:** core `packages/core/src/billing/invoice-state.ts` (`new`), mail templates (`new`), tests (`new`).
- **Dependencies:** IDO-001, BIL-004, MLG-001, ANC-001.
- **Acceptance:**
  - [ ] One notice per invoice.
  - [ ] It names the no-lockout rule.
  - [ ] Billing contact only.
  - [ ] No apology mail after payment.
- **Test plan:** a notice test; a payment-after test.
- **Sources:** our design.
- **Baseline:** `[ ]` no overdue notice exists.
- **Arabic and RTL:** The notice is translated; amounts keep their currency marks.

### IDO-003 The overdue state never punishes: no fees we invent, no lockouts, and the documents stay reachable

- **Parent / sub-features:** IDO-001. Children IDO-003.1 (the no-punishment rules), IDO-003.2 (the long-overdue path).
- **What it does:** The overdue state is informational: the app invents no late fees, locks no features and keeps every document reachable; a long-overdue workspace follows the provider's and the suspension lane's own rules, stated here as boundaries.
- **Rules and edge cases:**
  - 1. The app adds no late fee of its own: if any late charge exists it comes from the provider and appears as its own invoice line per BIL-001's stated-content rule, because a fee we invent and hide in a total is a fee the owner cannot audit.
  - 2. Overdue locks nothing: the workspace works, data stays reachable, exports run, per BIL-004, because a payment dispute is between the owner and the provider, and the data is not a hostage.
  - 3. Invoice documents (INR-003's download) stay downloadable in every payment state, per INR-003's suspension rule, because the document is the record of the debt itself.
  - 4. When the provider's own process escalates to suspension, that is 19's file's territory, with its own notices and discipline; this file's state never silently becomes that state, and the boundary is stated on the invoice screen, because an overdue badge that one day means "suspended" is a badge that lied for weeks.
  - 5. A test asserts no fee lines appear that the provider did not send.
  - 6. A test asserts full function and downloads in the overdue state.
  - 7. A test asserts the suspension boundary note on the invoice screen.
- **Data:** none.
- **API and events:** none.
- **UI:** the boundary note under the payment state.
- **Repo placement:** core `packages/core/src/billing/invoice-state.ts` (`new`), tests (`new`).
- **Dependencies:** IDO-001, BIL-001, BIL-004, INR-003.
- **Acceptance:**
  - [ ] No invented fees.
  - [ ] Nothing locks.
  - [ ] Documents stay reachable.
  - [ ] The suspension boundary is stated.
- **Test plan:** a no-fee test; a function test; a boundary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no overdue boundaries exist.
- **Arabic and RTL:** The note is translated.
