# 15.97 A disputed charge

Header: repo read at branch head `68ab76f2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when a buyer disputes a charge with their bank: the provider's dispute event, the workspace's state while it is open, and what the record looks like however it ends. Failed payments are BIL-004; refunds we choose are `66-requesting-a-refund.md`; the deletion pause during a dispute is RET-005.2.

Read in the tree before writing:

- `packages/db/migrations/` for the migration placeholder
- `07-billing-hygiene-and-support.md` (BIL-001, BIL-004) for the billing state machine this joins

### CBK-001 A dispute opens a stated state: service continues, the amount is flagged, and the owner is told once with what happens next

- **Parent / sub-features:** BIL-001. Children CBK-001.1 (opening), CBK-001.2 (evidence).
- **What it does:** When the provider reports a dispute, the charge is marked disputed, the workspace keeps its paid state while the dispute is open, and the owner gets one clear notice with the amount, the invoice and the deadline.
- **Rules and edge cases:**
  - 1. A dispute is opened only by the provider's event, never by support's say-so, because the bank's record is the only one that counts (BIL-004 rule 10's discipline).
  - 2. While a dispute is open the workspace keeps its entitlements; the disputed amount is flagged, not clawed back, because a dispute is a claim, not a verdict.
  - 3. The owner is notified once at opening with the amount, the invoice link, the provider's stated reason category, and the response deadline, and not again unless the state changes, because a daily alarm helps no one.
  - 4. The dispute row records the provider's evidence deadline, and the billing screen shows it, because missing that deadline loses by default.
  - 5. Evidence submission is our operations' job with the invoice and acceptance records (57's family); the workspace owner is asked for nothing they already gave us.
  - 6. A dispute on a charge that also has a credit note or refund in flight is reconciled before evidence is sent, because contradicting our own refund is how winnable disputes are lost.
  - 7. The invoice list (IVL-001) marks the disputed invoice, and the charge stays on the ledger (60's family) with its dispute state, never removed.
  - 8. A second dispute on the same member's charges while one is open is recorded and flagged for review, because repeat disputes are a fraud signal, not a coincidence.
  - 9. The retention pause for billing records during a dispute is RET-005.2's; this file only opens and closes the state that pause reads.
- **Data:** `billing_disputes(id, workspace_id, charge_reference, amount, currency, reason_category, state, opened_at, deadline_at, closed_at, outcome)` (`new`, migration placeholder 082).
- **API and events:** the provider webhook handler (`new`); events `billing.dispute.opened`, `billing.dispute.closed` for audit (PRM-040).
- **UI:** the billing screen's dispute banner with the deadline; the invoice list mark.
- **Repo placement:** the dispute state machine next to `packages/core/src/billing/dunning.ts` (`new` module); the webhook handler next to the provider's others.
- **Dependencies:** BIL-001, BIL-004, RET-005.2, IVL-001, PRM-040.
- **Acceptance:**
  - [ ] Only the provider event opens a dispute, and entitlements continue while it is open.
  - [ ] The owner notice carries amount, invoice, reason category and deadline, once.
  - [ ] The ledger keeps the charge with its dispute state.
- **Test plan:** a webhook-opened state test; an entitlement-continuity test; a repeat-dispute flag test.
- **Sources:** our design; provider dispute flows (Stripe-style evidence deadlines) as general practice, `[unverified]` against our actual provider integration.
- **Baseline:** [ ] verify the provider webhook surface exists and where dispute events land before writing the handler.
- **Arabic and RTL:** the dispute notice is a full Arabic message with the deadline in the workspace's billing timezone, stated per BIL-003.

### CBK-002 Closing a dispute records the outcome and settles the money honestly

- **Parent / sub-features:** CBK-001.
- **What it does:** When the provider closes the dispute, the outcome is recorded, a loss moves the amount to a stated place, and the owner is told the result once.
- **Rules and edge cases:**
  - 1. A won dispute clears the flag and the charge stands; the owner is told and the audit entry names the outcome.
  - 2. A lost dispute reverses the charge on the ledger as a dispute loss, distinct from a refund, because the two have different tax and reporting stories (20's corrections family).
  - 3. A lost dispute does not by itself suspend the workspace; the amount moves to the balance per the standing rules, and repeated losses follow the fraud-review path, never an automatic punishment.
  - 4. A dispute closed as withdrawn by the buyer is recorded as withdrawn, not won, because the distinction matters in a pattern review.
  - 5. The closing notice to the owner states the outcome, the amount, and what happens to their balance, in one message.
  - 6. Every state change is audited with the provider's reference, so our record can be reconciled against the provider's dashboard line by line.
- **Data:** the dispute row's state and outcome fields (within migration placeholder 082); the ledger entry on loss.
- **API and events:** `billing.dispute.closed` carries the outcome.
- **UI:** the dispute banner clears on close; the billing history shows the outcome.
- **Repo placement:** the closing path in the dispute module (`new`).
- **Dependencies:** CBK-001; the ledger of 60; the corrections family of 20; PRM-040.
- **Acceptance:**
  - [ ] A loss is a dispute-loss ledger entry, never a refund.
  - [ ] The closing notice states outcome, amount and balance effect.
- **Test plan:** a won-path test; a lost-path ledger test; a withdrawn-outcome test.
- **Sources:** our design.
- **Baseline:** [ ] verify the ledger entry types can carry a dispute-loss kind without a second migration.
- **Arabic and RTL:** outcome names are localized words, not status codes.
