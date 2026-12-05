# 15.7 Billing hygiene and support access

**Status:** reachable - `packages/core/src/support/session.ts` exists and the import graph reaches it; `packages/core/tests/support-session.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `faae3c10` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the money-adjacent and support-adjacent behavior that the other 15 files assume: invoices, a failed payment, cancellation and refund, the billing timezone and currency, and what support can see without being handed a key to the user's data. No price is written here (PLN-005); the plan rules are `02-entitlements-and-plan-limits.md`.

Read in the tree before writing:

- `packages/db/src/schema.ts` has no invoice, payment, refund or support-access table. There is no billing provider integration in the tree.
- `packages/db/src/backup.ts` is the only whole-data path and it runs locally; it is not a support tool.
- `../research/gap9-plan-limits-admin-export.md` covers vendor billing and admin surfaces as comparisons only, and no vendor behavior is adopted.

### BIL-001 An invoice states what it charges for, and the app shows the same numbers

- **Parent / sub-features:** root of 15.7. Children BIL-002 (proration), BIL-004 (failed payment). Related ENT-004.
- **What it does:** Every invoice line names the seat count, the period and the plan, and the usage screen shows the same seat count the invoice used, so a disagreement is visible before it is billed.
- **Rules and edge cases:**
  - 1. A line item is `{ description, quantity, unit, period, amount }` and the quantity is the seat count from ENT-004's function, not a separately computed number.
  - 2. The invoice names the billing timezone and the currency, and the period start and end are explicit dates.
  - 3. Tax is a separate line and its rate is never computed in the spec; the provider supplies it.
  - 4. The app shows the next invoice date and the current seat count, so a user can predict the charge.
  - 5. A seat count that changed mid-period appears as two lines with their dates, not as one averaged number.
  - 6. A credit or a grant that reduces the charge appears as its own line with its reason.
  - 7. An invoice is retrievable after the fact and is not edited in place; a correction is a new document.
  - 8. The invoice id in our system and the provider's id are both stored, so a support question can be traced in either direction.
  - 9. A failed invoice never changes what the user can read (BIL-004).
  - 10. A test compares the invoice's seat quantity with the usage screen's count for the same day.
- **Data:** `invoices(id, workspace_id, provider_id, period_start, period_end, currency, total, status, issued_at)`, `invoice_lines(invoice_id, description, quantity, unit, amount)` (`new`), migration number placeholder.
- **API and events:** `GET /api/billing/invoices` (`new`). Events `invoice.issued`, `invoice.paid`, `invoice.failed`.
- **UI:** a billing screen with the next date, the seat count and the invoice list.
- **Repo placement:** core `packages/core/src/billing/invoice.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-004, PLN-005, BIL-003.
- **Acceptance:**
  - [ ] The invoice quantity equals the usage screen's count for the same day.
  - [ ] A mid-period change appears as two dated lines.
  - [ ] Tax is a separate line.
  - [ ] A correction is a new document.
  - [ ] Both ids are stored.
- **Test plan:** a quantity-parity test; a mid-period test; a correction test; an id-storage test.
- **Sources:** our design; PLN-005 keeps prices out of the spec.
- **Baseline:** `[ ]` no billing exists in the tree.
- **Arabic and RTL:** The billing screen mirrors; amounts use the reader's locale formatting with the currency named, and the stored value stays minor units.

### BIL-002 A mid-period change is prorated by the provider, and the app says so

- **Parent / sub-features:** BIL-001. Children BIL-002.1 (upgrade), BIL-002.2 (downgrade).
- **What it does:** An upgrade or downgrade mid-period is charged or credited for the remaining days, the app states the rule before the change, and the resulting line appears on the next invoice.
- **Rules and edge cases:**
  - 1. The proration rule is stated in the app before the user confirms a plan change, in days, not in a formula.
  - 2. The rule is the provider's and is not reimplemented; the app shows the provider's computed amount when it is available before confirmation.
  - 3. An upgrade takes effect immediately for features and for the charge; a downgrade takes effect at the period end for features, with the credit on the next invoice.
  - 4. A downgrade never removes data and never blocks reading (PLN-001, PLN-004).
  - 5. A downgrade that would put usage over a new limit warns before confirmation and states what becomes read-only.
  - 6. A change in the middle of a trial ends the trial's grant rather than stacking two entitlements (ENT-005).
  - 7. A change is audited with the old plan, the new plan and the effective date.
  - 8. A failed payment for the prorated amount does not reverse the plan change immediately (BIL-004).
  - 9. A change requested twice in one day is applied once, and the second request returns the first result.
  - 10. The confirmation shows the next invoice date and the expected amount or a stated "calculated by the payment provider" when it cannot be known yet.
- **Data:** `plan_changes(workspace_id, from_plan, to_plan, effective_at, proration_amount, requested_by)` (`new`).
- **API and events:** `POST /api/billing/plan-change` (`new`). Events `plan.change.scheduled`, `plan.change.applied`.
- **UI:** the plan change dialog with the proration statement.
- **Repo placement:** core `packages/core/src/billing/proration.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, ENT-002, ENT-005, PLN-004.
- **Acceptance:**
  - [ ] The rule is stated before confirmation in days.
  - [ ] A downgrade applies at period end and keeps data readable.
  - [ ] A downgrade over a limit warns before confirmation.
  - [ ] A duplicate request in one day applies once.
  - [ ] The change is audited with both plans.
- **Test plan:** a dialog-copy test; a downgrade-limit warning test; a duplicate-request test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no plan change path exists.
- **Arabic and RTL:** The dialog mirrors; amounts and dates use the reader's locale.

### BIL-003 One currency and one billing timezone per workspace, stated in the UI

- **Parent / sub-features:** BIL-001. Children BIL-003.1 (currency), BIL-003.2 (timezone).
- **What it does:** A workspace has one billing currency and one billing timezone, both shown in the billing screen, and changing the timezone does not rewrite past invoices or move past usage.
- **Rules and edge cases:**
  - 1. The currency is set when the workspace starts billing and is not changed silently; a change requires support and is a new billing relationship.
  - 2. An amount is stored in minor units with its currency, never as a float.
  - 3. The billing timezone decides the month boundary for usage windows (USE-002) and the invoice period, and the two always use the same value.
  - 4. A timezone change applies to future periods and is audited; existing windows and invoices keep their stored end dates.
  - 5. The UI shows the currency on every amount and never shows a bare number.
  - 6. A display in another currency is labeled as an estimate and is never used for a charge.
  - 7. A user in a different timezone from the workspace sees the workspace's billing date with its timezone named, so the date is not misread by a day.
  - 8. An invoice rendered in Arabic keeps Latin digits for the invoice number and the amount's minor units, so it matches the provider's record.
  - 9. A currency with no minor unit is handled as a stated special case, not as a divide by 100.
  - 10. A test asserts the usage window and the invoice period use the same timezone value.
- **Data:** `workspace_settings` keys for billing currency and timezone (`new` via ADX-005).
- **API and events:** part of `GET /api/billing/invoices`. Events `billing.settings.changed`.
- **UI:** the billing screen header with currency and timezone.
- **Repo placement:** core `packages/core/src/billing/currency.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-005, USE-002, BIL-001.
- **Acceptance:**
  - [ ] Amounts are stored in minor units with a currency.
  - [ ] No amount renders without a currency.
  - [ ] A timezone change does not move past usage or past invoices.
  - [ ] The usage window and the invoice period use the same timezone.
  - [ ] A zero-decimal currency is handled.
- **Test plan:** a minor-unit round-trip test; a bare-amount render test; a timezone-change test; a zero-decimal currency test.
- **Sources:** our design; USE-002 depends on this value.
- **Baseline:** `[ ]` no billing settings exist.
- **Arabic and RTL:** Invoice numbers stay Latin; the layout mirrors; the timezone name stays an identifier.

### BIL-004 A failed payment never locks a user out of their own data

- **Parent / sub-features:** BIL-001. Children BIL-004.1 (retry), BIL-004.2 (state), BIL-004.3 (recovery).
- **What it does:** When a payment fails, the workspace goes to a stated state that keeps local data and reading intact, hosted writes stop at a stated point, and the user is told what to do with a direct link.
- **Rules and edge cases:**
  - 1. The state sequence is: payment failed (nothing changes yet), retry window, hosted read-only, then free plan. Each step has a stated length in the limit table.
  - 2. Nothing is deleted at any step, and reading is never refused (PLN-001).
  - 3. The user is told at the first failure with the amount, the date and a link to the payment method, through the workspace's notification channel and once per retry, not daily.
  - 4. An admin can update the payment method and retry immediately, and the state clears on success without support.
  - 5. A failure caused by an expired card is distinguished in the message from a failure caused by a declined charge, where the provider tells us which.
  - 6. Hosted publishing keeps serving existing published pages during the retry window, because taking them down would break links other people rely on; new publishes stop.
  - 7. Members who are not admins see a short banner and no payment detail.
  - 8. A recovery after the free-plan step restores the hosted extras without a re-import, because nothing was deleted.
  - 9. The state transitions are audited with the trigger, and a test walks the whole sequence with a fixed clock.
  - 10. Support cannot mark an invoice paid; only the provider's result does that.
- **Data:** `billing_states(workspace_id, state, since, retry_count, last_failure_reason)` (`new`).
- **API and events:** `POST /api/billing/retry` (`new`). Events `billing.payment.failed`, `billing.state.changed`.
- **UI:** the billing banner per role and the payment method screen.
- **Repo placement:** core `packages/core/src/billing/dunning.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, ENT-002, ENT-006, PLN-001.
- **Acceptance:**
  - [ ] No step deletes data or refuses a read.
  - [ ] The first failure message names the amount and the date with a link.
  - [ ] A retry from the app clears the state on success.
  - [ ] Existing published pages stay up during the retry window.
  - [ ] A non-admin sees no payment detail.
  - [ ] Support cannot mark an invoice paid.
- **Test plan:** a full-sequence clock test; a retry test; a publish-continuity test; a role-visibility test.
- **Sources:** our design; PLN-001 and PLN-004 constrain the behavior.
- **Baseline:** `[ ]` no billing state exists.
- **Arabic and RTL:** The banner is translated and mirrors; the amount uses the reader's locale.

### SUP-001 Support sees state, never content, and every look is recorded

- **Parent / sub-features:** root of 15.7 support. No children; grants are in ENT-002.
- **What it does:** A support view shows a workspace's plan, limits, usage, error codes and audit trail, and never page or card content; every look at a workspace is recorded and visible to its owner.
- **Rules and edge cases:**
  - 1. The view shows identifiers, plan state, meters, recent error codes with request ids, and the audit trail. It does not show page text, card text, attachments or answers.
  - 2. A support session is opened with a reason and closes on its own after a stated period.
  - 3. Every support view writes an entry the workspace owner can see, with the support identity, the time and the reason.
  - 4. A support view cannot change anything: no plan change, no role change, no delete. Those are separate actions with their own audit (ADX-001, BIL-002).
  - 5. A diagnostic export contains identifiers and counts, never content, and it is hashed so it can be attached to a ticket without ambiguity.
  - 6. A user can ask what was seen about them and get the list from their own audit trail.
  - 7. A support identity is a distinct account kind, not a workspace member, so it cannot read a page by accident.
  - 8. An error code shown in the support view matches what the user saw, because both come from the same code list (PAPI-005).
  - 9. A request id from a user's screenshot is enough to find the log line, and the log line does not contain content.
  - 10. A support view over a workspace whose owner has restricted it is refused, and the refusal is recorded.
- **Data:** `support_sessions(id, workspace_id, reason, opened_by, opened_at, closed_at)` (`new`).
- **API and events:** internal only; `GET /api/support/workspace/:id` (`new`). Events `support.session.opened`, `support.session.closed`.
- **UI:** the support console and the owner's "who looked" list.
- **Repo placement:** core `packages/core/src/support/session.ts` (`new`), tests (`new`).
- **Dependencies:** PAPI-005, PRM-040, ADX-001, USE-004.
- **Acceptance:**
  - [ ] The view contains no page or card text, proven by a fixture whose content would appear if it leaked.
  - [ ] A session closes after its period.
  - [ ] The owner sees every look with a reason.
  - [ ] Support cannot change state from the view.
  - [ ] A restricted workspace refuses the view and records the refusal.
- **Test plan:** a content-leak test over a fixture; a session-expiry test; an owner-visibility test; a restriction test.
- **Sources:** our design; the audit entry and error code list are the existing pieces.
- **Baseline:** `[ ]` no support view exists.
- **Arabic and RTL:** The support console is left to right with Latin ids; the owner's list mirrors.

### PRT-001 Portability is a stated promise with a test, not a marketing line

- **Parent / sub-features:** root of 15.7. Children PRT-001.1 (what), PRT-001.2 (when).
- **What it does:** The product states exactly what a user can take out, in what format, and by when, and a test proves each promise against a fixture.
- **Rules and edge cases:**
  - 1. The promise lists: pages, databases and rows, cards and review history, attachments, settings without secrets, and the audit entries about the user.
  - 2. Each item names its format and the entry that implements it (XAR-002, XAR-005).
  - 3. A promise item without a passing test is removed from the promise, not left as a claim.
  - 4. The promise states the time to produce an export for a stated workspace size, and the job's measured time is compared with it (XAR-003).
  - 5. The promise survives a lapsed plan: export is available on the free plan (PLN-001).
  - 6. A user leaving can take their data without asking support, and the path is linked from the account screen.
  - 7. The promise does not claim portability of another person's private pages, and says why.
  - 8. A change that weakens the promise is a release-note item, not a silent change.
  - 9. The promise is shown in the app in the user's language, not only in a policy page.
  - 10. A test fails when an item in the promise has no fixture.
- **Data:** no table.
- **API and events:** none.
- **UI:** the account screen with the promise and a link to start an export.
- **Repo placement:** docs and a test that maps each promise item to a fixture (`new`).
- **Dependencies:** XAR-002, XAR-005, XAR-003, PLN-001.
- **Acceptance:**
  - [ ] Every promise item names a format and has a fixture test.
  - [ ] The measured export time is compared with the stated time.
  - [ ] Export works on the free plan.
  - [ ] A weakened promise is a release-note item.
  - [ ] The promise appears in the app in the user's language.
- **Test plan:** a promise-to-fixture map test; a free-plan export test; a measured-time test.
- **Sources:** our design; EXP-001 and EXP-002 are the underlying entries.
- **Baseline:** `[ ]` no promise or test exists.
- **Arabic and RTL:** The promise text is translated; the formats and file names follow XAR-004.
