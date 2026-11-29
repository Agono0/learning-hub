# 15.64 Marking an invoice paid by hand

Header: repo read at branch head `49ec9bc5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the invoice that was settled outside the provider: a bank transfer, cash, a barter the accountants blessed. The payment state's derivation rule is `58-an-invoices-due-date-and-overdue-state.md` (IDO-001's family); invoice content is BIL-001's family; corrections are 20's file; the audit view is PRM-040.

Read in the tree before writing:

- IDO-001's rule is that the payment state derives from facts, never a hand; this file is the stated exception: a hand-marked payment is a fact the owner asserts, and the record must say who asserted it, because that is the difference between reconciliation and fiction.
- BIL-001's rule that the app and the invoice show the same numbers applies: a hand-marked invoice keeps its document unchanged and changes only its state, per INR-002's byte-identical document rule.
- The provider still does not know: the hand-mark reconciles our books, never the provider's, and every surface says so.

### MKP-001 The owner can mark an unpaid invoice as settled by hand, with the method, the date and the actor on the record

- **Parent / sub-features:** root of 15.64. Children MKP-002 (what the mark changes and never changes), MKP-003 (unmarking).
- **What it does:** The owner marks an open invoice as settled outside the provider, choosing the method (transfer, cash, other with a stated note) and the settlement date; the invoice's state becomes settled-by-hand with the actor recorded.
- **Rules and edge cases:**
  - 1. The mark requires the method, the settlement date and an optional reference note, because "settled" without how and when is a rumor, and the auditor's first two questions are how and when.
  - 2. The mark is owner-only, re-authenticated like other billing acts (BIL-002's discipline), and writes the audit view with actor, time, method and date, because a hand that can declare money received must be provably the owner's.
  - 3. The invoice's state becomes a stated settled-by-hand, visually distinct from provider-paid on every surface, per IDO-001's derived-state honesty, because the two states have different evidence and the screens must not launder one into the other.
  - 4. The invoice document itself never changes: the mark rides the state, per INR-002's rule, and a reissued document with "paid" stamped is a correction's job (20's file), not this action's.
  - 5. An invoice the provider later reports as paid shows both facts with a stated reconciliation note, because a double-recorded payment is a refund conversation, and the screen must start it honestly.
  - 6. A test marks an invoice and asserts the state, the record and the audit entry.
  - 7. A test marks with each method and asserts the note requirement on "other."
  - 8. A test has the provider report payment after the mark and asserts the reconciliation note.
- **Data:** `invoices.settled_by_hand, invoices.settled_method, invoices.settled_at, invoices.settled_by, invoices.settled_note` (`new` columns, nullable), migration number placeholder.
- **API and events:** the billing write path. Events `invoice.settled_by_hand`, `invoice.settlement_reconciled`.
- **UI:** the settle-by-hand action on the open invoice with its form.
- **Repo placement:** core `packages/core/src/billing/manual-settlement.ts` (`new`), tests (`new`).
- **Dependencies:** IDO-001, BIL-001, BIL-002, INR-002, PRM-040.
- **Acceptance:**
  - [ ] Method, date and reference are required-shaped.
  - [ ] Owner-only, re-authenticated, audited.
  - [ ] Visually distinct from provider-paid everywhere.
  - [ ] The document never changes.
- **Test plan:** a mark test; a method test; a reconciliation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hand settlement exists.
- **Arabic and RTL:** The form and the state words are translated.

### MKP-002 The mark ends dunning and overdue counting for that invoice, and never touches the provider or the plan

- **Parent / sub-features:** MKP-001. Children MKP-002.1 (what stops), MKP-002.2 (what continues).
- **What it does:** A hand-settled invoice leaves the overdue state, its overdue notice cycle ends, and the ledger (CEX-001's family) carries the settlement as its own row kind; the provider's records and the plan's state are untouched.
- **Rules and edge cases:**
  - 1. The overdue state and its day count end at the settlement date, per IDO-001's state derivation reading the mark as a fact, because the state machine must treat an asserted fact exactly like a reported one, with the provenance visible.
  - 2. The ledger export carries the settlement as its own stated row kind with the method, per CEX-001's family, because the books need the money event, and its kind tells them the evidence class.
  - 3. The provider is never told: no charge, no refund, no void flows from the mark, stated on the action, because the provider's records are the provider's, and a button that pretends to reconcile both systems reconciles neither.
  - 4. The plan and the subscription continue exactly as before: a hand-settled renewal invoice does not extend or change the subscription, because the provider drives the plan's clock (BIL-001's family) and the mark is not a charge.
  - 5. The overdue notice (IDO-002's family) already sent is history; no retraction mail goes out, per the mail-is-history rule, because the settled state on the invoice is the correction.
  - 6. A test marks an overdue invoice and asserts the state ends at the settlement date.
  - 7. A test exports the ledger and asserts the settlement row kind.
  - 8. A test asserts no provider call and no plan change.
- **Data:** the settlement columns (MKP-001).
- **API and events:** covered by MKP-001's events.
- **UI:** the settled state across the list, the invoice screen and the ledger.
- **Repo placement:** core `packages/core/src/billing/manual-settlement.ts` (`new`), tests (`new`).
- **Dependencies:** MKP-001, IDO-001, IDO-002, CEX-001, BIL-001.
- **Acceptance:**
  - [ ] Overdue ends at the settlement date.
  - [ ] The ledger carries the kind.
  - [ ] The provider is never called.
  - [ ] The plan's clock is untouched.
- **Test plan:** a state test; a ledger test; a no-call test.
- **Sources:** our design.
- **Baseline:** `[ ]` no settlement effects exist.
- **Arabic and RTL:** The state words are translated.

### MKP-003 Unmarking is the same class of act: owner-only, audited, and the state returns to what the facts say

- **Parent / sub-features:** MKP-001. Children MKP-003.1 (the unmark), MKP-003.2 (the record's shape after).
- **What it does:** The owner can remove a hand settlement; the invoice returns to the state its remaining facts derive (open, overdue), and both the mark and its removal stay on the record.
- **Rules and edge cases:**
  - 1. Unmarking is owner-only, re-authenticated and audited with a stated reason field, per MKP-001's act class, because removing a payment assertion is the same power as making one, with the same abuse shape.
  - 2. After the unmark, the state derives from the remaining facts per IDO-001: an invoice past its due date is overdue again with its true day count, because the mark was the only fact holding that state up.
  - 3. The record keeps both events forever: the invoice's history shows the mark and its removal with actors and times, per the audit discipline, because a settlement that vanishes from history is exactly the edit an auditor exists to catch.
  - 4. The ledger's settlement row is never deleted: the unmark appends a reversing row of its stated kind, per CEX-002's event-rows-not-balances rule, because ledgers correct by appending, never by erasing.
  - 5. A test unmarks and asserts the derived state, the history's two rows and the reversing ledger row.
  - 6. A test asserts the audit entries for both acts.
- **Data:** the settlement columns plus the reversing event (`new` ledger row kind).
- **API and events:** the billing write path. Events `invoice.settlement_removed`.
- **UI:** the unmark action with its reason field on the settled invoice.
- **Repo placement:** core `packages/core/src/billing/manual-settlement.ts` (`new`), tests (`new`).
- **Dependencies:** MKP-001, MKP-002, IDO-001, CEX-002, PRM-040.
- **Acceptance:**
  - [ ] Same act class as marking.
  - [ ] The state re-derives from facts.
  - [ ] History keeps both events.
  - [ ] The ledger corrects by appending.
- **Test plan:** an unmark test; a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no unmark path exists.
- **Arabic and RTL:** The action and reasons are translated.
