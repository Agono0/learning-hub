# 15.59 The payment method on file

**Status:** reachable - `packages/core/src/billing/payment-method.ts` exists and the import graph reaches it; `packages/core/tests/billing-payment-method.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `5d3fef7d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what the app knows and does about the card or account the provider charges: showing it, changing it, and the failed-payment boundary. Billing content is BIL-001's family; a failed payment never locks data (BIL-004); support sees state, never content (SUP-001).

Read in the tree before writing:

- The card lives at the provider; the app holds a reference and the provider's description (brand, last digits, expiry). Nothing in this file ever touches a full number, and the data rules say so.
- BIL-004 bounds everything here: a failed or expiring method is a banner and a mail, never a lock.
- The audit view (PRM-040) records changes to the billing profile; a method change is a billing-profile change with actor and time.

### PMT-001 The billing screen shows the method's provider description, never a number, and changing it happens at the provider

- **Parent / sub-features:** root of 15.59. Children PMT-002 (expiry and failure), PMT-003 (the honesty rules).
- **What it does:** The billing screen shows the current method as the provider describes it (brand, last digits, expiry); changing it opens the provider's own flow, and the app records only that the change happened.
- **Rules and edge cases:**
  - 1. The app displays brand, last digits and expiry exactly as the provider reports them, and never asks for, stores or displays a full number, because the card is the provider's secret to keep, and our screens should make that visible by what they never show.
  - 2. Changing the method happens in the provider's flow, opened from the billing screen, and the app learns the result from the provider's events, because a card form we host is a card form we must never host.
  - 3. A completed change writes the audit view with actor and time, and the billing contact gets one plain confirmation mail (MLG-001's state discipline), because a changed card is the billing event most worth a second pair of eyes.
  - 4. A change that starts but never completes leaves the old method in place, stated on the screen, because a half-changed card is how renewals fail in silence.
  - 5. The method's display never shows a full expiry guess, a CVC or anything the provider did not say, per SUP-001's state-not-content rule, applied to ourselves first.
  - 6. A test asserts the display carries only the provider's description.
  - 7. A test completes a change and asserts the audit entry and the one confirmation.
  - 8. A test abandons the provider flow and asserts the old method stands with its note.
- **Data:** `billing_profile.payment_method_ref, billing_profile.payment_method_desc` (`new` columns holding the provider's reference and description), migration number placeholder.
- **API and events:** the provider's webhook updates the record. Events `billing.payment_method.changed`.
- **UI:** the method row on the billing screen with the change action.
- **Repo placement:** core `packages/core/src/billing/payment-method.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, PRM-040, MLG-001, SUP-001.
- **Acceptance:**
  - [ ] Provider's description only, never a number.
  - [ ] Changes run at the provider.
  - [ ] Completed changes are audited and confirmed once.
  - [ ] Abandoned changes leave the old method, stated.
- **Test plan:** a display test; a change test; an abandonment test.
- **Sources:** our design.
- **Baseline:** `[ ]` no method display or change path exists.
- **Arabic and RTL:** The row and the mail are translated.

### PMT-002 An expiring or failing method raises a stated banner and one mail per event, and nothing locks

- **Parent / sub-features:** PMT-001. Children PMT-002.1 (the warnings), PMT-002.2 (the failure path).
- **What it does:** Before the method's expiry and after a failed charge, the billing screen carries a banner and the billing contact gets one mail per event, each naming the fix; per BIL-004, nothing ever locks.
- **Rules and edge cases:**
  - 1. An expiring method warns at a stated interval before its month, on the screen and by one mail, because a card that quietly expires is the most common way a healthy workspace discovers it has a billing problem.
  - 2. A failed charge (BIL-004's event) shows the banner with what the provider said in plain words and the change-method path, with one mail to the billing contact, because the owner should hear it from us before they hear it from a declined renewal.
  - 3. Each event mails once: a failure retried by the provider does not re-mail per retry, per the warn-once discipline of 24's file, because a failure alarm that repeats daily teaches ignoring before the week is out.
  - 4. The banners dismiss but return while the state holds, stated, because a dismissed banner that never returns is a banner that was never about safety.
  - 5. Nothing locks at any point: workspace, data and exports keep working per BIL-004, and the banner says so, because the banner's job is a fix, not a threat.
  - 6. A test expires a method with a fixed clock and asserts the banner and the one mail.
  - 7. A test fails a charge and asserts the banner, the plain words and one mail across retries.
  - 8. A test asserts full function throughout.
- **Data:** `billing_profile.payment_warned_at` (`new` column, period-keyed), migration number placeholder.
- **API and events:** the provider's events drive the state. Events `billing.payment_method.expiring`, `billing.payment.failed` (already BIL-004's).
- **UI:** the banner with its fix path and no-lockout note.
- **Repo placement:** core `packages/core/src/billing/payment-method.ts` (`new`), mail templates (`new`), tests (`new`).
- **Dependencies:** PMT-001, BIL-004, MLG-001.
- **Acceptance:**
  - [ ] Expiry warns early, once.
  - [ ] Failure warns in the provider's plain words, once.
  - [ ] Banners return while the state holds.
  - [ ] Nothing ever locks.
- **Test plan:** an expiry test; a failure test; a function test.
- **Sources:** our design.
- **Baseline:** `[ ]` no expiry or failure surfaces exist.
- **Arabic and RTL:** The banner and mails are translated.

### PMT-003 The app never invents payment facts, and every surface says whose word it repeats

- **Parent / sub-features:** PMT-001. Children PMT-003.1 (the provenance rule), PMT-003.2 (the support boundary).
- **What it does:** Every payment-method surface states that the details come from the provider; support sees the same state and nothing more, per SUP-001.
- **Rules and edge cases:**
  - 1. The method row states the details are the provider's report, because when the provider's record and the owner's memory disagree, the owner should know whose word the screen repeats (the same provenance discipline as FAN-002's honesty notes).
  - 2. The app never predicts whether a charge will succeed: no "card looks fine" claims, no balance guesses, because a payment prediction is a promise only the provider can make, and a wrong one costs real money.
  - 3. Support sees the same state (brand, last digits, expiry, failure flags) and nothing more, per SUP-001's state-not-content rule, because the method row is exactly the line between helpful and dangerous.
  - 4. Removing a method with no replacement is allowed only when no active subscription needs it, with the consequence stated, because a workspace that removes its only method and forgets has scheduled its own failed renewal.
  - 5. A test asserts the provenance note on the method row.
  - 6. A test asserts no success predictions appear anywhere.
  - 7. A test removes a method with an active subscription and asserts the refusal with its reason.
- **Data:** none.
- **API and events:** none.
- **UI:** the provenance note and the removal rule.
- **Repo placement:** core `packages/core/src/billing/payment-method.ts` (`new`), tests (`new`).
- **Dependencies:** PMT-001, SUP-001.
- **Acceptance:**
  - [ ] Provenance is stated on the row.
  - [ ] No charge-success predictions.
  - [ ] Support sees state only.
  - [ ] Removal requires no active need.
- **Test plan:** a note test; a no-prediction test; a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no provenance rules exist.
- **Arabic and RTL:** The notes are translated.
