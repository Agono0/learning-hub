# 15.61 Cancelling the subscription

Header: repo read at branch head `1476745b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner's exit from paid renewal: what cancelling means, when it bites, and what never happens. Entitlements are `02-entitlements-and-plan-limits.md`; downgrade over the limit is `15-downgrade-over-limit.md`; a failed payment never locks data (BIL-004); offboarding an organization is `33-offboarding-an-organization.md`, the bigger door.

Read in the tree before writing:

- Cancellation stops renewal; it is not workspace deletion (08's file) and not offboarding (33's file), and the screen keeps the three apart with their consequences named.
- BIL-004's rule is the floor: cancelling locks nothing, deletes nothing, and the data stays reachable on the free terms, stated exactly.
- The audit view (AUD-001) records the act; the confirmation mail (MLG-001's discipline) states what happens and when.

### CNL-001 The owner can cancel renewal at any time, effective at the period's end, with the consequences on the confirm

- **Parent / sub-features:** root of 15.61. Children CNL-002 (the period's tail), CNL-003 (coming back).
- **What it does:** The owner cancels the subscription's renewal; the paid plan runs to the end of the current period, then the workspace moves to the free terms, with every consequence named before the confirm.
- **Rules and edge cases:**
  - 1. Cancellation is effective at the period's end, never mid-period, stated on the confirm, because the period was paid for and ending it early is a refund conversation (its own path), not a cancellation.
  - 2. The confirm names the exact date the paid terms end, what the free terms include and exclude (02's file), and the three things that never happen: no lockout, no deletion, no data loss, per BIL-004, because a cancel button that hides its consequences is a dark pattern with a form.
  - 3. Cancellation is owner-only, re-asks the owner's sign-in like other billing changes (BIL-002's discipline), and writes the audit view with actor and time, because the person who can end the money must be provably the owner.
  - 4. The confirm is one action with no retention maze: no survey required to proceed, no "are you sure" chain beyond the single stated confirm, because an exit that argues is an exit that advertises how much it fears the customer.
  - 5. A cancellation while a plan change is pending (36's file) states what happens to the pending change, on the confirm, because two money decisions in flight at once is exactly when surprises breed.
  - 6. A test cancels and asserts the effective date, the named consequences and the audit entry.
  - 7. A test cancels with a pending change and asserts the stated handling.
  - 8. A test asserts no survey or chain blocks the act.
- **Data:** `subscriptions.cancel_at_period_end, subscriptions.cancelled_at, subscriptions.cancelled_by` (`new` columns), migration number placeholder.
- **API and events:** the billing write path. Events `subscription.cancelled`.
- **UI:** the cancel action on the billing screen with its consequence confirm.
- **Repo placement:** core `packages/core/src/billing/cancel.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-002, BIL-004, AUD-001.
- **Acceptance:**
  - [ ] End-of-period effect, stated.
  - [ ] The confirm names date, free terms and the three nevers.
  - [ ] Owner-only, re-authenticated, audited.
  - [ ] No retention maze.
- **Test plan:** a cancel test; a pending-change test; a maze test.
- **Sources:** our design.
- **Baseline:** `[ ]` no in-app cancellation exists.
- **Arabic and RTL:** The confirm is translated.

### CNL-002 The period's tail runs in full, with the end date visible everywhere, and the free terms arrive named

- **Parent / sub-features:** CNL-001. Children CNL-002.1 (the visible tail), CNL-002.2 (the transition).
- **What it does:** Between cancellation and the period's end, the workspace keeps full paid function with the end date shown on the billing screen; at the end, the free terms apply with the limit consequences of 15's file, announced in advance.
- **Rules and edge cases:**
  - 1. The tail runs in full: every paid feature works to the stated end, because a cancelled subscription that degrades early is a refund we never issued.
  - 2. The billing screen shows the cancelled state and the exact end date from the moment of cancellation, per the announce-before-enforce pattern (TWN-001's family), because a workspace that discovers its end date on the day is a workspace we surprised.
  - 3. Before the end, the owner sees what the free terms will do to their current usage, per 15's file's over-limit discipline, with the stated window to act, because the limit conversation belongs before the limit, not after.
  - 4. At the end, the transition to free terms happens once, recorded, with the confirmation mail stating what changed (MLG-001's discipline), because a silent plan change is a billing event without a receipt.
  - 5. A workspace over the free limits at transition follows 15's file exactly: the stated grace, the named limits, never a surprise deletion, because cancellation's consequences were named at the confirm and the naming was the deal.
  - 6. A test cancels and asserts full function to the end with the date visible.
  - 7. A test reaches the end over-limit and asserts 15's file's exact behavior.
  - 8. A test asserts the transition mail and its record.
- **Data:** the cancellation columns (CNL-001).
- **API and events:** the provider's period-end event drives the transition. Events `subscription.period_ended`.
- **UI:** the cancelled state with the end date and the usage preview.
- **Repo placement:** core `packages/core/src/billing/cancel.ts` (`new`), tests (`new`).
- **Dependencies:** CNL-001, TWN-001, MLG-001.
- **Acceptance:**
  - [ ] Full function to the end.
  - [ ] The end date is always visible.
  - [ ] The over-limit path is 15's file, announced early.
  - [ ] The transition is recorded and mailed.
- **Test plan:** a tail test; an over-limit test; a transition test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tail behavior exists.
- **Arabic and RTL:** The states and the mail are translated.

### CNL-003 Uncancelling is one action while the period runs, and a later return is a new subscription with no tricks

- **Parent / sub-features:** CNL-001. Children CNL-003.1 (the uncancel), CNL-003.2 (the honest return).
- **What it does:** While the paid period still runs, the owner can undo the cancellation in one action; after the period ends, returning means a new subscription at the then-current terms, stated plainly.
- **Rules and edge cases:**
  - 1. The uncancel is one action, available to the period's end, audited like the cancellation, because a decision that takes one click to make should take one click to unmake while nothing has happened yet.
  - 2. Uncancelling restores the ordinary renewal exactly: no re-entry of the payment method when it still stands (PMT-001's family), no change of terms, because the cancellation never took effect and nothing needs rebuilding.
  - 3. After the period ends, returning is a new subscription at the current terms and price (PLN-005's rule: prices live in the billing system), stated on the resubscribe screen, because grandfathering a canceller silently is a pricing decision, not a default (10's file owns any stated grandfathering).
  - 4. The return path never darkens the screen with loss framing: the free workspace's state is stated factually with the resubscribe action available, per the no-dark-patterns rule of the cancel confirm, applied symmetrically.
  - 5. A test uncancels and asserts the ordinary renewal resumes with one audited action.
  - 6. A test returns after the end and asserts current terms with the statement.
- **Data:** the cancellation columns (CNL-001).
- **API and events:** the billing write path. Events `subscription.uncancelled`, `subscription.resumed`.
- **UI:** the uncancel action and the resubscribe screen.
- **Repo placement:** core `packages/core/src/billing/cancel.ts` (`new`), tests (`new`).
- **Dependencies:** CNL-001, PMT-001, PLN-005, AUD-001.
- **Acceptance:**
  - [ ] One-action uncancel, audited.
  - [ ] No method re-entry when it stands.
  - [ ] Returns are at current terms, stated.
  - [ ] No loss framing on the return.
- **Test plan:** an uncancel test; a return test.
- **Sources:** our design.
- **Baseline:** `[ ]` no uncancel or return path exists.
- **Arabic and RTL:** The actions are translated.
