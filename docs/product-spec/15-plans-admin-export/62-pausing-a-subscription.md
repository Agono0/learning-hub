# 15.62 Pausing a subscription

**Status:** reachable - `packages/core/src/billing/pause.ts` exists and the import graph reaches it; `packages/core/tests/workspace-policy-and-pause.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `420ecfe8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the middle state of a subscription: not cancelled, not charging - a pause for the season the workspace is away. Cancellation is `61-cancelling-the-subscription.md` (CNL-001's family); a failed payment never locks data (BIL-004); the provider's capabilities bound what is possible and are marked where uncertain.

Read in the tree before writing:

- CNL-001's cancellation is the exit; a pause is a stay, and the screen keeps the two apart with their consequences named, because pausing when you meant to cancel (or the reverse) is a money mistake made of one word.
- Whether the provider supports pausing collection is `[unverified]`; this file states the app's own behavior for both cases and never promises a provider feature.
- BIL-004's floor applies in full: paused locks nothing, deletes nothing, and the data stays reachable under the stated access rules.

### PSB-001 The owner can pause renewal for a stated number of periods, with the resume date visible everywhere

- **Parent / sub-features:** root of 15.62. Children PSB-002 (access during the pause), PSB-003 (the resume and the honesty rules).
- **What it does:** The owner pauses the subscription for one, two or three periods; no charges happen during the pause; the resume date is stated at pause time and shown on the billing screen throughout.
- **Rules and edge cases:**
  - 1. The pause length is a stated choice of one, two or three periods, with the exact resume date computed and shown before the confirm, because an open-ended pause is a cancellation with extra steps, and a stated end is what makes it a pause.
  - 2. During the pause the provider is asked to suspend collection where it supports it; where the provider cannot, the app's own state records the pause and the next charge is skipped by our own scheduling, with the mechanism stated on the confirm (`[unverified]` which providers support which path), because the promise to the owner is the pause, not the plumbing.
  - 3. The pause is owner-only, re-authenticated and audited like cancellation (CNL-001's discipline), because stopping money is the same class of act as stopping renewal.
  - 4. A paused workspace shows the paused state and the resume date on the billing screen at all times, per the announce-before-enforce pattern (TWN-001's family), because a pause that is forgotten becomes a surprise charge on resume day.
  - 5. A pause cannot be stacked on a pause: extending means resuming first or waiting for the end, stated, because stacked pauses are how "two months off" quietly becomes a year.
  - 6. A test pauses and asserts the stated date, the provider-or-app mechanism note and the visible state.
  - 7. A test attempts a stacked pause and asserts the refusal with the stated paths.
  - 8. A test asserts the audit entry and the re-authentication.
- **Data:** `subscriptions.paused_until, subscriptions.pause_periods` (`new` columns, nullable), migration number placeholder.
- **API and events:** the billing write path. Events `subscription.paused`, `subscription.resumed`.
- **UI:** the pause action with its length choice and the paused banner.
- **Repo placement:** core `packages/core/src/billing/pause.ts` (`new`), tests (`new`).
- **Dependencies:** CNL-001, BIL-002, TWN-001, PRM-040.
- **Acceptance:**
  - [ ] A stated length with the exact resume date.
  - [ ] The mechanism is stated, provider support `[unverified]`.
  - [ ] Owner-only, re-authenticated, audited.
  - [ ] No stacking.
- **Test plan:** a pause test; a stacking test; an audit test.
- **Sources:** our design; provider pause support is `[unverified]`.
- **Baseline:** `[ ]` no pause exists; CNL-001's cancellation is the only stop.
- **Arabic and RTL:** The choice and the banner are translated.

### PSB-002 During the pause the workspace keeps reading and exporting, and paid-only writing stops with named exceptions

- **Parent / sub-features:** PSB-001. Children PSB-002.1 (the access rules), PSB-002.2 (the member-facing truth).
- **What it does:** During the pause, members keep reading everything and exporting their work; creating under paid-only entitlements stops, with each stopped action naming the pause and the resume date.
- **Rules and edge cases:**
  - 1. Reading and exporting never stop, per BIL-004's floor applied to a voluntary state, because a pause the owner chose should never hold the members' work hostage to it.
  - 2. Writing under free-tier entitlements continues; writing that needs paid entitlements stops with the action naming the pause and the resume date, per 02's file's entitlement rules, because a pause is not a downgrade (15's file owns that) and the difference is the date on the banner.
  - 3. Scheduled jobs that cost money stop (metered automations, per SCP-001's variable-charge family); jobs that only read keep running, stated per kind, because an automation that spends during a pause is a charge by another name.
  - 4. Members see one plain banner on paid-blocked actions only: the workspace is paused until the stated date, and nothing about money, per DAC-002's quiet discipline, because the workspace's billing is the owner's business.
  - 5. A test pauses and asserts reading, exporting, free-tier writing and the named paid blocks.
  - 6. A test asserts money-costing jobs stop and reading jobs run.
  - 7. A test asserts the member banner's wording.
- **Data:** no new tables; the pause state reads from PSB-001's columns.
- **API and events:** the entitlement checks read the pause state. No new events.
- **UI:** the action-level banners.
- **Repo placement:** core `packages/core/src/billing/pause.ts` (`new`), tests (`new`).
- **Dependencies:** PSB-001, SCP-001, DAC-002.
- **Acceptance:**
  - [ ] Reading and exporting never stop.
  - [ ] Paid-only writing names the pause and the date.
  - [ ] Money-costing jobs stop.
  - [ ] Members hear no money details.
- **Test plan:** an access test; a jobs test; a banner test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pause access rules exist.
- **Arabic and RTL:** The banners are translated.

### PSB-003 The resume happens on the stated date, announced in advance, and early resume is one action

- **Parent / sub-features:** PSB-001. Children PSB-003.1 (the resume), PSB-003.2 (the early resume).
- **What it does:** At the stated date the subscription resumes charging and paid entitlements return, announced to the billing contact in advance; the owner can resume early in one action.
- **Rules and edge cases:**
  - 1. The billing contact is told before the resume date, once, with the date and the amount basis (BIL-001's family), per MLG-001's mail discipline, because a charge that arrives unannounced after three quiet months reads as an error, not a resume.
  - 2. At the date, paid entitlements return and the resume is recorded, with the confirmation mail stating what happened, per CNL-002's transition discipline, because a money state change without a receipt is a dispute with a head start.
  - 3. An early resume is one action, audited, charging from the resume day per the provider's ordinary rules (BIL-002's proration family), stated on the confirm, because the owner who is back early should not wait for a date they set when they left.
  - 4. If the payment method fails at resume, the ordinary failure path applies (BIL-004 and PMT-002's family): the banner, the mail, no lockout, because a resume is a charge and the failure rules do not bend for it.
  - 5. A pause never auto-extends: the date arrives, the resume happens, and silence from the owner means the stated plan resumes, stated at pause time, because an auto-extending pause is a cancellation by procrastination wearing a helpful face.
  - 6. A test reaches the date and asserts the advance mail, the resume and the confirmation.
  - 7. A test resumes early and asserts the charge basis and the audit entry.
  - 8. A test fails the method at resume and asserts the ordinary failure path.
- **Data:** the pause columns (PSB-001).
- **API and events:** the billing scheduler. Events covered by `subscription.resumed` and `billing.payment.failed`.
- **UI:** the early-resume action on the paused banner.
- **Repo placement:** core `packages/core/src/billing/pause.ts` (`new`), tests (`new`).
- **Dependencies:** PSB-001, PSB-002, PMT-002, BIL-002, BIL-004.
- **Acceptance:**
  - [ ] An advance notice, once.
  - [ ] A recorded, confirmed resume.
  - [ ] One-action early resume.
  - [ ] No auto-extension, ever.
- **Test plan:** a resume test; an early test; a failure test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resume behavior exists.
- **Arabic and RTL:** The mails are translated.
