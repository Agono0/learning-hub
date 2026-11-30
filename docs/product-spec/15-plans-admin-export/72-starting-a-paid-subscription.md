# 15.72 Starting a paid subscription

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the moment a free workspace goes paid: choosing the plan, paying, and the first invoice. Plan rules are `02-entitlements-and-plan-limits.md` (ENT-001's family); the free tier's promise is PLN-001; the payment method is 59's file (PMT-001's family); the quote path for larger deals is 65's file; cancelling is 61's file.

Read in the tree before writing:

- PLN-001: the free tier keeps every local feature; paying buys hosted services. The upgrade screen must say that, because a user who thinks they are paying to keep what they have has been mis-sold.
- There is no billing provider integration in the tree; the payment step is a stated provider seam, and PMT-001 already owns how a stored method is shown.

### PDS-001 The upgrade screen states what changes, what it costs and when the first charge lands, before any payment step

- **Parent / sub-features:** root of 15.72. Children PDS-002 (the first charge), PDS-003 (an abandoned or failed start).
- **What it does:** From any upgrade prompt (ENT-003's refusals name it), the owner reaches a screen that names the plan, the hosted features it adds, the price and the billing period, and the date of the first charge.
- **Rules and edge cases:**
  - 1. The screen lists what the paid plan adds as hosted services, per PLN-001's promise, and never implies local features were at stake, because the honest pitch is the only one that survives the first renewal.
  - 2. The price shown is the full first charge including stated tax handling, with the per-period figure and the period length, per BIL-001's same-numbers rule, because a number that grows between the screen and the charge is a dark pattern with a receipt.
  - 3. The seat count (ENT-004's family) and its effect on the price are shown before the payment step, because "per seat" discovered on the invoice is the oldest complaint in SaaS.
  - 4. The screen names the cancellation terms in one line (cancel any time, effective at the period's end, CNL-001), because the way out stated up front is what makes the way in trustworthy.
  - 5. Only the owner reaches the payment step; members see the screen without it, per ENT-004's role rules, because spending the workspace's money is the owner's act.
  - 6. A test renders the screen and asserts every stated element: features, price, seats, date, cancellation line.
  - 7. A test opens it as a member and asserts the payment step is absent.
- **Data:** no new tables; reads ENT-001's limit table and the plan catalog.
- **API and events:** `GET /api/billing/upgrade-preview` (`new`). Event none at this step.
- **UI:** the upgrade screen.
- **Repo placement:** the billing screens (`new`), the preview handler (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-003, ENT-004, PLN-001, BIL-001, CNL-001.
- **Acceptance:**
  - [ ] Hosted-services framing per PLN-001.
  - [ ] Full first charge with tax handling, seats and date.
  - [ ] Cancellation terms in one line.
  - [ ] Owner-only payment step.
- **Test plan:** a render test; a member test.
- **Sources:** our design.
- **Baseline:** `[ ]` no upgrade screen exists.
- **Arabic and RTL:** The screen is translated, figures format per BIL-003, and the layout mirrors.

### PDS-002 The first charge runs once through the provider, the subscription activates on its confirmation, and the first invoice is ordinary in every way

- **Parent / sub-features:** PDS-001. Children PDS-002.1 (the charge), PDS-002.2 (activation).
- **What it does:** Confirming starts the provider checkout; on the provider's confirmation the subscription activates, the entitlement set switches, and a normal first invoice issues.
- **Rules and edge cases:**
  - 1. The payment step happens at the provider, per PMT-001's rule that card handling lives there, because we never touch card numbers, at signup least of all.
  - 2. Activation waits for the provider's confirmed charge, idempotent on the provider's event, because activating on a pending charge gives away service and double-activating on a retried event bills twice.
  - 3. The entitlement set switches in one transaction with the audit row, per ENT-002's resolution and PRM-040's discipline, because a half-switched plan is the worst state in the system.
  - 4. The first invoice is an ordinary invoice by every rule of BIL-001's family: numbered, documented, delivered to the billing contact (BCT-003's family), because a special first invoice is a special case forever.
  - 5. The period's start and renewal date are shown on the billing screen immediately, per CNL-002's visible-dates discipline.
  - 6. A test confirms and asserts one activation, the switched set and the ordinary first invoice.
  - 7. A test delivers the provider event twice and asserts one activation.
- **Data:** the subscription row (`new`, migration placeholder) and the invoice rows of BIL-001's family.
- **API and events:** the provider webhook seam. Events `subscription.activated`, `invoice.issued`.
- **UI:** the post-payment confirmation and the billing screen's new state.
- **Repo placement:** core `packages/core/src/billing/subscription.ts` (`new`), the webhook seam, tests (`new`).
- **Dependencies:** PDS-001, PMT-001, ENT-002, BIL-001, BCT-003, CNL-002, PRM-040.
- **Acceptance:**
  - [ ] Provider-side payment only.
  - [ ] Idempotent activation on confirmation.
  - [ ] Atomic entitlement switch, audited.
  - [ ] Ordinary first invoice.
- **Test plan:** an activation test; a duplicate-event test.
- **Sources:** our design.
- **Baseline:** `[ ]` no subscription start exists.
- **Arabic and RTL:** The confirmation is translated and mirrored.

### PDS-003 An abandoned or failed start changes nothing, says so, and leaves the way back open

- **Parent / sub-features:** PDS-001. Children PDS-003.1 (abandonment), PDS-003.2 (failure).
- **What it does:** Closing the checkout or a failed charge leaves the workspace exactly on the free plan; the billing screen says nothing happened, and the upgrade screen is reachable again without a reset.
- **Rules and edge cases:**
  - 1. No pending or half state is stored: until the provider confirms, the workspace is on the free plan by every rule, because a "subscribing..." limbo that survives a closed tab is a bug with a billing address.
  - 2. A failed charge shows the provider's stated reason on the billing screen, per PMT-003's never-invent rule, because "payment failed, try again" with no reason is how users churn in frustration.
  - 3. Nothing is retried on its own: a start that failed stays failed until the owner starts again, because the first charge is the one charge nobody has agreed to repeat.
  - 4. The upgrade prompt that led here (ENT-003's refusal) stays accurate afterwards: the limit still bites, the way forward still reads the same, because the only thing worse than a failed payment is a product that pretends it succeeded.
  - 5. A test abandons at the provider step and asserts the free state and the honest billing screen.
  - 6. A test fails a charge and asserts the stated reason and no retry.
- **Data:** no state written before confirmation (PDS-002).
- **API and events:** the provider webhook seam. Event `subscription.start_failed` with the provider's reason.
- **UI:** the billing screen's failed-start line.
- **Repo placement:** core `packages/core/src/billing/subscription.ts` (`new`), tests (`new`).
- **Dependencies:** PDS-001, PDS-002, PMT-003, ENT-003, PLN-001.
- **Acceptance:**
  - [ ] No limbo state.
  - [ ] The provider's reason shown.
  - [ ] No automatic retry.
  - [ ] The free plan continues untouched.
- **Test plan:** an abandonment test; a failure test.
- **Sources:** our design.
- **Baseline:** `[ ]` no start-failure handling exists.
- **Arabic and RTL:** The failure line is translated, with the provider's reason shown as received.
