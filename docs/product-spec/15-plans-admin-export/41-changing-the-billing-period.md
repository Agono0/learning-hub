# 15.41 Changing the billing period

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns switching between monthly and annual paying: what it costs, when it bites, and what the invoice says. Billing rules are `07-billing-hygiene-and-support.md` (BIL-001 to BIL-004); proration is BIL-002; the upgrade and downgrade flows are `03-upgrade-and-downgrade-flows.md`; the plan prices themselves are never written here (PLN-005's rule).

Read in the tree before writing:

- No billing or subscription table exists in `packages/db/src/schema.ts` at this reading; the period switch is a billing-provider operation, and every row here is `[ ]` new with a migration placeholder.
- BIL-002 owns proration arithmetic; this file quotes its outcomes and never recomputes them.
- `03-upgrade-and-downgrade-flows.md` owns plan changes; a period change is not a plan change, and the screens say so, because the two read alike and bill differently.

### BPR-001 The switch states the money before it happens, in both directions

- **Parent / sub-features:** root of 15.41. Children BPR-002 (when it takes effect), BPR-003 (the record).
- **What it does:** The billing screen offers the period switch; before confirming, the owner sees what changes: the new amount, the new renewal date, and the prorated credit or charge for the switch.
- **Rules and edge cases:**
  - 1. The pre-switch panel shows the current period, the target period, the target's price from the current price book (never a stored copy), the proration figure from BIL-002's path, and the date the new period starts.
  - 2. Monthly to annual shows the credit for unused monthly time and the annual charge beside it, as two lines, because one merged number hides the arithmetic the owner is agreeing to.
  - 3. Annual to monthly shows what happens to the unused annual remainder per BIL-002's rule, stated in words before the confirm, because that direction is where the regret lives.
  - 4. The panel says the plan itself is unchanged, in one line, so a period switch is never mistaken for an upgrade or a downgrade.
  - 5. The switch needs the same authority as any billing change (BIL-001's family), and the billing contact is told when someone else makes it.
  - 6. A test opens the panel and asserts every figure traces to the price book and BIL-002's path.
  - 7. A test asserts the two-line credit-and-charge display and the not-a-plan-change line.
- **Data:** the subscription's period field (`new` on the billing-provider mirror, `[ ]` new), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/billing/period` (`new`). Events `billing.period.changed`.
- **UI:** the period panel on the billing screen.
- **Repo placement:** core `packages/core/src/billing/period.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-002, PLN-120.
- **Acceptance:**
  - [ ] Every figure is live from the price book and proration path.
  - [ ] Monthly-to-annual shows credit and charge as two lines.
  - [ ] Annual-to-monthly states the remainder rule in words.
  - [ ] The not-a-plan-change line is present.
  - [ ] Authority and notification follow BIL-001.
- **Test plan:** a figure-tracing test; a display test per direction.
- **Sources:** our design.
- **Baseline:** `[ ]` no period switch exists.
- **Arabic and RTL:** The panel is translated; amounts use the workspace's currency (BIL-003).

### BPR-002 The change takes effect at a stated moment, and the in-between is honest

- **Parent / sub-features:** BPR-001. Children BPR-002.1 (effective timing), BPR-002.2 (the dunning interaction).
- **What it does:** The new period starts at the stated moment per direction, the invoice for the switch reads plainly, and a switch during a failed-payment state follows the dunning file's rules.
- **Rules and edge cases:**
  - 1. Monthly to annual takes effect at once, with the credit and charge on one invoice, because the owner just paid; making them wait for what they bought is indefensible.
  - 2. Annual to monthly takes effect at the end of the paid annual time, stated on the panel and the invoice, because the annual time is already bought and the product does not take it back.
  - 3. The invoice for a switch lists the period change as its own lines, separate from seats or plan lines, so a later "what was this charge" reads the answer off the document.
  - 4. A switch attempted while a payment is failing follows the dunning sequence (07's file): the panel says the switch waits until the payment state clears, and no period change is queued silently.
  - 5. A second switch while the first is pending is refused with the pending change named, because stacked period changes are an accounting maze no invoice can explain.
  - 6. A test asserts the immediate effect and the single invoice for monthly to annual.
  - 7. A test asserts the end-of-period effect for annual to monthly.
  - 8. A test switches during dunning and asserts the stated wait.
- **Data:** the period field and the pending-change record (`new`), migration number placeholder.
- **API and events:** part of BPR-001's route. Events `billing.period.applied`.
- **UI:** the effective-date note and the invoice lines.
- **Repo placement:** core `packages/core/src/billing/period.ts` (`new`), tests (`new`).
- **Dependencies:** BPR-001, BIL-002, BIL-001.
- **Acceptance:**
  - [ ] Monthly to annual is immediate with one invoice.
  - [ ] Annual to monthly waits for paid time, stated.
  - [ ] The invoice isolates the switch lines.
  - [ ] Dunning blocks the switch with the reason shown.
  - [ ] No stacked switches.
- **Test plan:** an immediate test; a deferred test; a dunning test; a stacking test.
- **Sources:** our design.
- **Baseline:** `[ ]` no period timing exists.
- **Arabic and RTL:** The notes and invoice lines are translated; dates use the locale's format.

### BPR-003 Every switch is on the record with the figures it showed

- **Parent / sub-features:** BPR-001. Children BPR-003.1 (the audit), BPR-003.2 (the history).
- **What it does:** Each requested and applied switch writes an audit row carrying the figures the owner saw; the billing history lists period changes beside plan changes, marked as their own kind.
- **Rules and edge cases:**
  - 1. The audit row (AUD-001) records the actor, the from and to periods, the price and proration figures shown, and the stated effective moment, so a dispute reads what was agreed, not what the price book later became.
  - 2. The billing history marks period changes distinctly from plan changes, because an auditor reading "changed, changed, changed" learns nothing.
  - 3. A refused or blocked switch (dunning, stacking) is recorded with its reason, because an unexplained nothing is the hardest billing bug to report.
  - 4. The record carries no payment instrument details, per the billing file's own hygiene; references to the provider's objects only.
  - 5. The period history feeds no analytics and no digest (RPT-002), like all billing events.
  - 6. A test switches and asserts the audit row's frozen figures.
  - 7. A test asserts the distinct marking and the recorded refusals.
- **Data:** the audit rows (BPR-001).
- **API and events:** part of BPR-001's route. No new events.
- **UI:** the billing history's period entries.
- **Repo placement:** core `packages/core/src/billing/period.ts` (`new`), tests (`new`).
- **Dependencies:** BPR-001, BPR-002, AUD-001, RPT-002.
- **Acceptance:**
  - [ ] Audit rows freeze the shown figures.
  - [ ] Period and plan changes are marked apart.
  - [ ] Refusals are recorded with reasons.
  - [ ] No instrument details in the record.
  - [ ] No analytics or digest carries it.
- **Test plan:** an audit test; a refusal-record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no period history exists.
- **Arabic and RTL:** The history is translated; amounts and dates use the locale's formats.
