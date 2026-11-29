# 15.66 Requesting a refund

Header: repo read at branch head `0f17ddb2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the refund path that CNL-001 names and deliberately does not take: money going back. Cancellation is 61's file; corrections on paper are 20's file; hand settlement is 64's file; the audit view is PRM-040.

Read in the tree before writing:

- CNL-001 rule 1 states a mid-period early end is "a refund conversation (its own path), not a cancellation": this file is that path, and nothing in it weakens cancellation's clean edges.
- BIL-001's same-numbers rule binds: whatever the refund decision is, the invoice, the ledger and the screen show the same figures.
- There is no billing provider integration in the tree, so the provider-side refund is a stated integration step, never an implied one.

### RFD-001 The owner can request a refund on a paid invoice, stating the reason, and the request is a recorded act

- **Parent / sub-features:** root of 15.66. Children RFD-002 (an approved refund), RFD-003 (a refused one).
- **What it does:** The owner opens a refund request against a paid invoice with a stated reason and optional amount note; the request enters a recorded state visible to both the owner and the team.
- **Rules and edge cases:**
  - 1. The request names the invoice, carries a free-text reason, and optionally names a partial amount, because "refund" without which charge and why is a shout into the void, and the reason is what a fair decision is made from.
  - 2. Only a paid or hand-settled invoice can carry a request, one open request per invoice, because a refund against money never received is fiction and parallel requests on one charge race each other.
  - 3. Filing the request writes the audit view (PRM-040) with actor and time, and the invoice shows the open request on its screen, because a money conversation happening off the record is exactly what the record exists for.
  - 4. The request changes no state on its own: the subscription runs, the invoice stays paid, dunning stays off, because an ask is not an outcome and nothing degrades while a human decides.
  - 5. The policy line (when refunds are granted at all) is a stated document the request screen links, never invented per request, because a decision made against an unwritten policy is a coin flip with extra steps (`proposal`).
  - 6. A test files a request and asserts the recorded state, the audit row and the invoice screen.
  - 7. A second request on the same invoice is refused with the open one named.
  - 8. A request on an unpaid invoice is refused with the reason stated.
- **Data:** `refund_requests(id, invoice_id, workspace_id, actor, reason, amount_note, state, created_at, decided_at, decided_by, decision_note)` (`new` table, migration number placeholder).
- **API and events:** the billing write path. Events `refund.requested`.
- **UI:** the request action and form on a paid invoice, the request state on the invoice screen.
- **Repo placement:** core `packages/core/src/billing/refunds.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, PRM-040, MKP-001.
- **Acceptance:**
  - [ ] Invoice, reason and optional amount required-shaped.
  - [ ] One open request per invoice.
  - [ ] No state changes on filing.
  - [ ] The policy is a linked document.
- **Test plan:** a filing test; a duplicate test; an unpaid-invoice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no refund request path exists; 61's file names it and stops.
- **Arabic and RTL:** The form, the state words and the policy link are translated, and the reason text keeps the owner's script.

### RFD-002 An approved refund returns money through the provider once, reverses the ledger by appending, and touches nothing else

- **Parent / sub-features:** RFD-001. Children RFD-002.1 (the provider step), RFD-002.2 (the books).
- **What it does:** A team decision approves the request in full or in a stated part; the provider refund runs once against the original charge, and the invoice and ledger reflect the outcome as appended facts.
- **Rules and edge cases:**
  - 1. The approval states full or a stated partial amount, never more than the charge, because a refund larger than its payment is not a refund, and the field refuses it.
  - 2. The provider refund runs exactly once against the original charge with an idempotency key, retried only on stated transient failures, because a doubled refund is money out the door that no screen can wish back.
  - 3. The invoice's state becomes refunded or partially refunded with the amount and date, and the document itself never changes, per INR-002's byte-identical rule, because the paper that went out is history and the state is the present.
  - 4. The ledger appends a refund row of its stated kind per CEX-002's append-never-erase rule, so the books show charge and refund as two facts, not a silently shrunk charge.
  - 5. The plan and the subscription are untouched: a refund does not cancel, downgrade or shorten anything, because money back and access changes are separate conversations (61's file, 36's file), and bundling them ambushes the user.
  - 6. A hand-settled invoice (MKP-001) can be approved with no provider step, stated on the decision, because there is nothing to return through a provider that was never charged.
  - 7. A test approves and asserts one provider call, the invoice state and the ledger row.
  - 8. A test retries a transient failure and asserts one refund still.
- **Data:** the request row's state and decision fields (RFD-001); the ledger row kind (`new`).
- **API and events:** the billing write path and the provider integration seam. Events `refund.approved`, `refund.completed`, `refund.failed`.
- **UI:** the decision on the request, the refunded state on the invoice and the ledger.
- **Repo placement:** core `packages/core/src/billing/refunds.ts` (`new`), provider seam beside BIL-001's family, tests (`new`).
- **Dependencies:** RFD-001, BIL-001, INR-002, CEX-001, CEX-002, MKP-001, PRM-040.
- **Acceptance:**
  - [ ] One idempotent provider refund.
  - [ ] Amount never exceeds the charge.
  - [ ] The document never changes; the ledger appends.
  - [ ] The plan is untouched.
- **Test plan:** an approval test; an idempotency test; a hand-settled test.
- **Sources:** our design.
- **Baseline:** `[ ]` no refund execution exists.
- **Arabic and RTL:** The state words and amounts are translated and formatted per BIL-003's currency and timezone rule.

### RFD-003 A refused refund says why, stays on the record, and closes the conversation cleanly

- **Parent / sub-features:** RFD-001. Children RFD-003.1 (the refusal), RFD-003.2 (the record after).
- **What it does:** A team decision refuses the request with a stated reason; the owner sees the refusal and its reason, and the request closes with both states and notes preserved.
- **Rules and edge cases:**
  - 1. A refusal requires a reason written for the owner, because "denied" with no reason is an insult to a paying customer and the first thing any escalation asks for.
  - 2. The refusal writes the audit view with decider and time, and the owner is notified through the billing contact's channel (BCT-003's family), because a decision about their money must reach them, not wait for them to log in.
  - 3. The invoice keeps its paid state and its document, unchanged, because nothing happened to the money and the screens must say so.
  - 4. A closed request, approved or refused, is never deleted; a new request on the same invoice is allowed after a refusal only with a stated new reason, because re-asking the identical question forever is noise, and barring it forever is a wall.
  - 5. Support staff see the request and its states without seeing card or bank details, per SUP-001's state-never-content discipline.
  - 6. A test refuses and asserts the reason, the notification, the audit row and the unchanged invoice.
  - 7. A test re-requests after refusal with and without a new reason.
- **Data:** the request row's decision fields (RFD-001).
- **API and events:** the billing write path. Events `refund.refused`.
- **UI:** the refusal with its reason on the request and the invoice screen.
- **Repo placement:** core `packages/core/src/billing/refunds.ts` (`new`), tests (`new`).
- **Dependencies:** RFD-001, BCT-003, SUP-001, PRM-040.
- **Acceptance:**
  - [ ] Reason required and delivered.
  - [ ] The invoice is untouched.
  - [ ] Closed requests persist; re-asking needs a new reason.
- **Test plan:** a refusal test; a re-request test.
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal path exists.
- **Arabic and RTL:** The reason is the decider's own words, delivered untranslated, with the surrounding chrome mirrored.
